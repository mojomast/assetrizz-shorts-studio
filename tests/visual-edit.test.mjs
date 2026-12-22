import test from "node:test";
import assert from "node:assert/strict";
import { applyOp, createHistory } from "../lib/reducer.mjs";
import { repairProject } from "../lib/schema.mjs";

function staged() {
  let p = repairProject({ title: "Edit", stage: { aspect: "16:9" } }).project;
  p = applyOp(p, { op: "add_cast", id: "mara", base: "rigchar_001_average_workwear", label: "Mara" }).project;
  p = applyOp(p, { op: "place_actor", id: "a_mara", scene: p.scenes[0].id, cast: "mara", x: 400, y: 900 }).project;
  p = applyOp(p, { op: "add_sprite", id: "p_barrel", scene: p.scenes[0].id, slug: "cozy_cartoon/props/object/barrel_plain", x: 960, y: 980, scale: 0.55 }).project;
  const beat = p.scenes[0].beats[0].id;
  p = applyOp(p, { op: "add_dialogue", id: "d1", beat, speaker: "a_mara", text: "Hello" }).project;
  p = applyOp(p, { op: "actor_motion", id: "m1", beat, target: "a_mara", clip: "walk", to: [700, 900], start: 0.2, duration: 1.4, ease: "easeInOut" }).project;
  return p;
}

test("timeline clip retime and trim update start and duration", () => {
  let p = staged();
  p = applyOp(p, { op: "update_action", id: "m1", start: 0.8 }).project;
  assert.equal(p.scenes[0].beats[0].actions.find((a) => a.id === "m1").start, 0.8);
  p = applyOp(p, { op: "update_action", id: "m1", start: 0.5, duration: 0.9 }).project;
  const clip = p.scenes[0].beats[0].actions.find((a) => a.id === "m1");
  assert.equal(clip.start, 0.5);
  assert.equal(clip.duration, 0.9);
  p = applyOp(p, { op: "update_action", id: "d1", start: 1.1, duration: 1.6 }).project;
  const line = p.scenes[0].beats[0].actions.find((a) => a.id === "d1");
  assert.equal(line.start, 1.1);
  assert.equal(line.duration, 1.6);
});

test("bubble offset and inline text updates stay on the targeted line", () => {
  let p = staged();
  p = applyOp(p, { op: "set_dialogue", id: "d1", text: "Edited on stage", offsetX: 36, offsetY: -18 }).project;
  const line = p.scenes[0].beats[0].actions.find((a) => a.id === "d1");
  assert.equal(line.text, "Edited on stage");
  assert.equal(line.offsetX, 36);
  assert.equal(line.offsetY, -18);
  p = applyOp(p, { op: "update_action", id: "d1", offsetX: 12, offsetY: 4, bubble: "neon" }).project;
  const next = p.scenes[0].beats[0].actions.find((a) => a.id === "d1");
  assert.equal(next.offsetX, 12);
  assert.equal(next.bubble, "neon");
});

test("prop transform updates rotation, opacity, scale, and pose", () => {
  let p = staged();
  p = applyOp(p, { op: "update_actor", id: "p_barrel", x: 1000, y: 940, rotation: 0.4, opacity: 0.7 }).project;
  p = applyOp(p, { op: "scale_actor", id: "p_barrel", scale: 0.8 }).project;
  const prop = p.scenes[0].props.find((x) => x.id === "p_barrel");
  assert.equal(prop.x, 1000);
  assert.equal(prop.y, 940);
  assert.equal(prop.rotation, 0.4);
  assert.equal(prop.opacity, 0.7);
  assert.equal(prop.scale, 0.8);
});

test("grouped undo restores a multi-op canvas edit", () => {
  const h = createHistory(staged());
  const before = structuredClone(h.project.scenes[0]);
  const r = h.apply([
    { op: "move_actor", target: "a_mara", x: 520, y: 910 },
    { op: "set_dialogue", id: "d1", text: "Grouped", offsetX: 20, offsetY: 8 },
    { op: "update_action", id: "m1", start: 1.0, duration: 0.7, ease: "bounceOut" },
  ], { author: "agent:test", label: "canvas group" });
  assert.equal(r.ok, true);
  assert.equal(h.project.scenes[0].actors[0].x, 520);
  assert.equal(h.project.scenes[0].beats[0].actions.find((a) => a.id === "d1").text, "Grouped");
  h.undo();
  assert.equal(h.project.scenes[0].actors[0].x, before.actors[0].x);
  assert.equal(h.project.scenes[0].beats[0].actions.find((a) => a.id === "d1").text, "Hello");
  assert.equal(h.project.scenes[0].beats[0].actions.find((a) => a.id === "m1").start, 0.2);
  h.redo();
  assert.equal(h.project.scenes[0].actors[0].x, 520);
  assert.equal(h.project.scenes[0].beats[0].actions.find((a) => a.id === "m1").ease, "bounceOut");
});
