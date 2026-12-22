import test from "node:test";
import assert from "node:assert/strict";
import { applyOp } from "../lib/reducer.mjs";
import { repairProject } from "../lib/schema.mjs";
import { stageSnapshot } from "../lib/stage-context.mjs";
import { projectSummary } from "../lib/summary.mjs";

function staged() {
  let p = repairProject({ title: "Stage", stage: { aspect: "16:9" } }).project;
  p = applyOp(p, { op: "add_cast", id: "rio", base: "rigchar_010_average_techwear", label: "Rio" }).project;
  p = applyOp(p, { op: "add_cast", id: "bit", base: "rigchar_020_slim_techwear", label: "Bit" }).project;
  const scene = p.scenes[0].id;
  p = applyOp(p, { op: "place_actor", id: "a_rio", scene, cast: "rio", x: 420, y: 980, scale: 0.4 }).project;
  p = applyOp(p, { op: "place_actor", id: "a_bit", scene, cast: "bit", x: 1400, y: 980, scale: 0.42, flip: true }).project;
  p = applyOp(p, { op: "add_sprite", id: "p_crate", scene, slug: "cozy_cartoon/props/object/barrel_plain", x: 960, y: 900 }).project;
  return p;
}

test("direct placement and pose updates land on the active scene", () => {
  let p = staged();
  p = applyOp(p, { op: "move_actor", target: "a_rio", x: 640, y: 960 }).project;
  p = applyOp(p, { op: "scale_actor", id: "a_rio", scale: 0.5 }).project;
  p = applyOp(p, { op: "flip_actor", target: "a_bit", flip: false }).project;
  const rio = p.scenes[0].actors.find((a) => a.id === "a_rio");
  const bit = p.scenes[0].actors.find((a) => a.id === "a_bit");
  assert.equal(rio.x, 640);
  assert.equal(rio.y, 960);
  assert.equal(rio.scale, 0.5);
  assert.equal(bit.flip, false);
});

test("stage snapshot includes cast ids, positions, selection, and active beat", () => {
  const p = staged();
  const snap = stageSnapshot(p, {
    selectedActor: "a_rio",
    selectedIds: ["a_rio", p.scenes[0].beats[0].id],
    playheadBeat: p.scenes[0].beats[0].id,
    playheadTime: 0.4,
    sceneId: p.scenes[0].id,
  });
  assert.equal(snap.project.title, "Stage");
  assert.equal(snap.activeScene.id, p.scenes[0].id);
  assert.equal(snap.activeBeat.id, p.scenes[0].beats[0].id);
  assert.equal(snap.cast.length, 2);
  assert.equal(snap.cast[0].castId, "rio");
  assert.equal(snap.cast[0].name, "Rio");
  assert.equal(snap.cast[0].x, 420);
  assert.equal(snap.cast[1].facing, "L");
  assert.equal(snap.props[0].id, "p_crate");
  assert.equal(snap.selected.id, "a_rio");
  assert.equal(snap.selected.name, "Rio");
  const summary = projectSummary(p, { selectedActor: "a_rio", playheadBeat: p.scenes[0].beats[0].id, snapshot: snap });
  assert.match(summary, /Live stage snapshot/);
  assert.match(summary, /"castId": "rio"/);
  assert.match(summary, /Selected object: a_rio/);
});

test("duplicate scene remaps actor ids and keeps the original", () => {
  let p = staged();
  const original = p.scenes[0].id;
  p = applyOp(p, { op: "duplicate_scene", id: original }).project;
  assert.equal(p.scenes.length, 2);
  assert.equal(p.scenes[0].id, original);
  assert.notEqual(p.scenes[1].actors[0].id, p.scenes[0].actors[0].id);
  p = applyOp(p, { op: "remove_actor", id: "a_rio" }).project;
  assert.equal(p.scenes[0].actors.some((a) => a.id === "a_rio"), false);
});
