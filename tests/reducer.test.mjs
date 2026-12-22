import test from "node:test";
import assert from "node:assert/strict";
import { applyOp, applyOps, createHistory } from "../lib/reducer.mjs";
import { repairProject, validateProject } from "../lib/schema.mjs";

function blank() {
  return repairProject({ title: "Test", stage: { aspect: "16:9" } }).project;
}

test("repair assigns a scene and beat when missing", () => {
  const { project } = repairProject({ title: "X" });
  assert.equal(project.schema, "assetrizz-short/1");
  assert.ok(project.scenes.length >= 1);
  assert.ok(project.scenes[0].beats.length >= 1);
  assert.equal(validateProject(project).ok, true);
});

test("surgical dialogue edit changes only the targeted line", () => {
  let p = blank();
  p = applyOp(p, { op: "add_cast", id: "mara", base: "rigchar_001_average_workwear", label: "Mara" }).project;
  p = applyOp(p, { op: "place_actor", id: "a_mara", scene: p.scenes[0].id, cast: "mara", x: 400, y: 900 }).project;
  const beat = p.scenes[0].beats[0].id;
  p = applyOp(p, { op: "add_dialogue", id: "d1", beat, speaker: "a_mara", text: "Hello" }).project;
  p = applyOp(p, { op: "add_dialogue", id: "d2", beat, speaker: "a_mara", text: "Wait" }).project;
  const next = applyOp(p, { op: "set_dialogue", id: "d1", text: "Hi there" }).project;
  const actions = next.scenes[0].beats[0].actions;
  assert.equal(actions.find((a) => a.id === "d1").text, "Hi there");
  assert.equal(actions.find((a) => a.id === "d2").text, "Wait");
});

test("grouped undo restores the previous project", () => {
  const h = createHistory(blank());
  const before = h.project.scenes[0].beats[0].duration;
  const r = h.apply([{ op: "update_beat", id: h.project.scenes[0].beats[0].id, duration: 5 }], { author: "agent:test" });
  assert.equal(r.ok, true);
  assert.equal(h.project.scenes[0].beats[0].duration, 5);
  h.undo();
  assert.equal(h.project.scenes[0].beats[0].duration, before);
});

test("unknown op fails atomically unless partial", () => {
  const p = blank();
  const bad = applyOps(p, [{ op: "set_title", title: "Nope" }, { op: "not_a_real_op" }]);
  assert.equal(bad.ok, false);
  assert.equal(bad.project.title, p.title);
});

test("aspect change updates stage size", () => {
  const p = applyOp(blank(), { op: "set_stage", aspect: "9:16" }).project;
  assert.equal(p.stage.width, 1080);
  assert.equal(p.stage.height, 1920);
});
