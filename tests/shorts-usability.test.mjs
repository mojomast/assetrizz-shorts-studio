import test from "node:test";
import assert from "node:assert/strict";
import { applyOp, applyOps } from "../lib/reducer.mjs";
import { repairProject, validateProject } from "../lib/schema.mjs";
import { applyValidatedOps, nativeTools, toolCallToOp } from "../lib/capabilities.mjs";
import { actingPresets, normalizeActing } from "../lib/acting.mjs";
import { evaluate } from "../public/core/evaluate.mjs";

function staged() {
  let p = repairProject({ id: "studio_film", title: "Studio Test", stage: { aspect: "16:9" } }).project;
  p = applyOp(p, { op: "add_cast", id: "mara", base: "rigchar_001_average_workwear", label: "Mara" }).project;
  p = applyOp(p, { op: "add_cast", id: "dex", base: "rigchar_002_athletic_tailored", label: "Dex" }).project;
  const scene = p.scenes[0].id;
  p = applyOp(p, { op: "place_actor", id: "a_mara", scene, cast: "mara", x: 420, y: 1000 }).project;
  p = applyOp(p, { op: "place_actor", id: "a_dex", scene, cast: "dex", x: 1280, y: 1000, flip: true }).project;
  return p;
}

const beatOf = (p) => p.scenes[0].beats[0].id;
const actionOf = (p, id) => p.scenes[0].beats.flatMap((b) => b.actions || []).find((a) => a.id === id);
const camerasOf = (p) => p.scenes[0].beats.flatMap((b) => b.actions || []).filter((a) => a.type === "camera");

test("saved project content survives a JSON round trip and repair", () => {
  let p = staged();
  const beat = beatOf(p);
  p = applyOp(p, { op: "set_title", title: "Harbor Rehearsal" }).project;
  p = applyOp(p, { op: "add_beat", scene: p.scenes[0].id, duration: 2.5 }).project;
  p = applyOp(p, { op: "add_dialogue", id: "d1", beat, speaker: "a_mara", text: "All aboard!" }).project;
  const reopened = repairProject(JSON.parse(JSON.stringify(p))).project;
  assert.equal(reopened.id, "studio_film");
  assert.equal(reopened.title, "Harbor Rehearsal");
  assert.equal(reopened.scenes[0].actors.length, 2);
  assert.equal(reopened.scenes[0].beats.length, 2);
  assert.equal(reopened.scenes[0].beats[0].actions[0].text, "All aboard!");
  assert.equal(validateProject(reopened).ok, true);
  // The switcher reads titles from the same set_title op; blank titles are rejected.
  const blank = applyValidatedOps(p, [{ op: "set_title", title: "   " }]);
  assert.equal(blank.ok, false);
  assert.match(blank.error, /missing title/);
});

test("dialogue acting reuses the shared presets and rejects malformed cues atomically", () => {
  let p = staged();
  const beat = beatOf(p);
  p = applyOp(p, { op: "add_dialogue", id: "d1", beat, speaker: "a_mara", text: "Hello", acting: { action: "wave" } }).project;
  assert.deepEqual(actionOf(p, "d1").acting, { action: "wave", reaction: "auto", intensity: 1 });
  p = applyOp(p, { op: "set_dialogue", id: "d1", acting: { action: "point", reaction: "surprised", intensity: 0.7 } }).project;
  assert.deepEqual(actionOf(p, "d1").acting, { action: "point", reaction: "surprised", intensity: 0.7 });
  p = applyOp(p, { op: "update_action", id: "d1", acting: { reaction: "nod", intensity: 0 } }).project;
  assert.deepEqual(actionOf(p, "d1").acting, { action: "auto", reaction: "nod", intensity: 0 });
  for (const preset of actingPresets) {
    p = applyOp(p, { op: "set_dialogue", id: "d1", acting: { action: preset, reaction: "auto", intensity: 1 } }).project;
    assert.deepEqual(actionOf(p, "d1").acting, normalizeActing({ action: preset }));
  }
  const cleared = applyOp(p, { op: "set_dialogue", id: "d1", acting: null }).project;
  assert.equal("acting" in actionOf(cleared, "d1"), false);
  for (const acting of [{ action: "moonwalk" }, { reaction: "constructor" }, { intensity: 2 }, { intensity: -0.1 }, "wave", []]) {
    const bad = applyOps(cleared, [{ op: "set_title", title: "Should roll back" }, { op: "set_dialogue", id: "d1", acting }]);
    assert.equal(bad.ok, false);
    assert.equal(bad.project, cleared);
  }
  let motion = applyOp(cleared, { op: "actor_motion", id: "m1", beat, target: "a_mara", clip: "idle" }).project;
  assert.throws(() => applyOp(motion, { op: "update_action", id: "m1", acting: { action: "wave" } }), /dialogue/);
  assert.throws(() => applyOp(cleared, { op: "add_dialogue", id: "d2", beat, speaker: "a_mara", text: "x", acting: { intensity: 1.5 } }), /intensity/);
});

test("capabilities expose acting on dialogue edits and native tools", () => {
  const p = staged();
  const beat = beatOf(p);
  const added = applyValidatedOps(p, [{ op: "add_dialogue", id: "d1", beat, speaker: "a_mara", text: "Hi", acting: { action: "cheer", reaction: "laugh", intensity: 0.5 } }]);
  assert.equal(added.ok, true);
  assert.deepEqual(actionOf(added.project, "d1").acting, { action: "cheer", reaction: "laugh", intensity: 0.5 });
  const edited = applyValidatedOps(added.project, [{ op: "set_dialogue", id: "d1", acting: { action: "think" } }]);
  assert.equal(edited.ok, true);
  assert.deepEqual(actionOf(edited.project, "d1").acting, { action: "think", reaction: "auto", intensity: 1 });
  for (const acting of [{ action: "bad" }, { intensity: 3 }, "wave", []]) {
    assert.equal(applyValidatedOps(edited.project, [{ op: "set_dialogue", id: "d1", acting }]).ok, false);
    assert.equal(applyValidatedOps(edited.project, [{ op: "update_action", id: "d1", acting }]).ok, false);
  }
  const tools = nativeTools();
  for (const name of ["add_dialogue", "set_dialogue", "update_action"]) {
    assert.ok(tools.find((t) => t.function.name === name).function.parameters.properties.acting, name);
  }
  assert.equal(toolCallToOp({ name: "set_dialogue", arguments: { id: "d1", acting: { action: "wave" } } }).acting.action, "wave");
  assert.throws(() => toolCallToOp({ name: "set_dialogue", arguments: { id: "d1", acting: "wave" } }));
});

test("camera edits update one action: move type, clearable follow, single shake and easing", () => {
  let p = staged();
  const beat = beatOf(p);
  p = applyOp(p, { op: "camera_move", beat, move: "push_in", to: { x: 960, y: 540, zoom: 1.2 }, ease: "easeOut" }).project;
  assert.equal(camerasOf(p).length, 1);
  const c1 = camerasOf(p)[0].id;
  assert.equal(actionOf(p, c1).move, "push_in");
  // Follow target round trip, then clearing via validated update_action.
  p = applyOp(p, { op: "update_action", id: c1, move: "follow", target: "a_mara" }).project;
  assert.equal(actionOf(p, c1).move, "follow");
  assert.equal(actionOf(p, c1).target, "a_mara");
  let checked = applyValidatedOps(p, [{ op: "update_action", id: c1, move: "static", target: null }]);
  assert.equal(checked.ok, true);
  assert.equal(actionOf(checked.project, c1).move, "static");
  assert.equal("target" in actionOf(checked.project, c1), false);
  // Shake creation and repeated intensity edits keep a single camera action.
  let follow = applyValidatedOps(staged(), [{ op: "camera_follow", beat, target: "a_dex", ease: "spring" }]);
  assert.equal(follow.ok, true);
  const c2 = camerasOf(follow.project)[0].id;
  assert.equal(actionOf(follow.project, c2).move, "follow");
  assert.equal(actionOf(follow.project, c2).target, "a_dex");
  assert.equal(actionOf(follow.project, c2).ease, "spring");
  let shaken = applyValidatedOps(follow.project, [{ op: "update_action", id: c2, move: "shake", trauma: 0.7, target: null }]);
  assert.equal(shaken.ok, true);
  shaken = applyValidatedOps(shaken.project, [{ op: "update_action", id: c2, trauma: 1.1, ease: "bounceOut" }]);
  assert.equal(shaken.ok, true);
  assert.equal(camerasOf(shaken.project).length, 1);
  assert.equal(actionOf(shaken.project, c2).move, "shake");
  assert.equal(actionOf(shaken.project, c2).trauma, 1.1);
  assert.equal(actionOf(shaken.project, c2).ease, "bounceOut");
  assert.equal("target" in actionOf(shaken.project, c2), false);
  // Creation through camera_shake sets trauma; easing/zoom updates mutate the same clip.
  let fresh = applyOp(staged(), { op: "camera_shake", beat, trauma: 0.8 }).project;
  assert.equal(camerasOf(fresh).length, 1);
  const c3 = camerasOf(fresh)[0].id;
  assert.equal(actionOf(fresh, c3).trauma, 0.8);
  fresh = applyOp(fresh, { op: "update_action", id: c3, move: "push_in", ease: "spring", to: { x: 960, y: 540, zoom: 1.5, rotation: 0 } }).project;
  assert.equal(camerasOf(fresh).length, 1);
  assert.equal(actionOf(fresh, c3).ease, "spring");
  assert.equal(actionOf(fresh, c3).to.zoom, 1.5);
});

test("studio playback applies acting presets to speaker and listeners", () => {
  let p = staged();
  const beat = beatOf(p);
  p = applyOp(p, { op: "update_beat", id: beat, duration: 2, durationLocked: true }).project;
  p = applyOp(p, { op: "add_dialogue", id: "d1", beat, speaker: "a_mara", text: "Look!", start: 0, duration: 2, acting: { action: "wave", reaction: "nod", intensity: 1 } }).project;
  const mid = evaluate(p, 1);
  const speaker = mid.actors.find((a) => a.id === "a_mara");
  const listener = mid.actors.find((a) => a.id === "a_dex");
  assert.ok(speaker.poseDelta, "speaker gesture should be sampled");
  assert.ok(listener.poseDelta, "listener reaction should be sampled");
  assert.notDeepEqual(speaker.poseDelta, listener.poseDelta);
  // Intensity 0 leaves both roles at their ordinary idle/speaking animation.
  const quiet = evaluate(applyOp(p, { op: "set_dialogue", id: "d1", acting: { action: "wave", reaction: "nod", intensity: 0 } }).project, 1);
  assert.equal(quiet.actors.find((a) => a.id === "a_mara").poseDelta, undefined);
  assert.equal(quiet.actors.find((a) => a.id === "a_dex").poseDelta, undefined);
  // deadpan holds the speaker in the rest pose; auto listeners are untouched.
  const deadpan = evaluate(applyOp(p, { op: "set_dialogue", id: "d1", acting: { action: "deadpan", reaction: "auto" } }).project, 1);
  assert.equal(deadpan.actors.find((a) => a.id === "a_mara").clip, "apose");
  assert.equal(deadpan.actors.find((a) => a.id === "a_dex").poseDelta, undefined);
  // A cue bound to a later start time must not animate earlier frames.
  const later = applyOp(p, { op: "set_dialogue", id: "d1", start: 1 }).project;
  assert.equal(evaluate(later, 0.4).actors.find((a) => a.id === "a_mara").poseDelta, undefined);
  assert.ok(evaluate(later, 1.5).actors.find((a) => a.id === "a_mara").poseDelta);
});
