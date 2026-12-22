import test from "node:test";
import assert from "node:assert/strict";
import { buildTemplate, listTemplates } from "../lib/templates.mjs";
import { validateProject } from "../lib/schema.mjs";
import { applyOp } from "../lib/reducer.mjs";

test("every starter template builds a valid project", () => {
  const ids = listTemplates().map((t) => t.id);
  assert.deepEqual(ids, ["blank", "dialogue", "monologue", "action", "vertical"]);
  for (const id of ids) {
    const project = buildTemplate(id);
    const check = validateProject(project);
    assert.equal(check.ok, true, id + " " + check.errors.join("; "));
    assert.ok(project.scenes.length >= 1);
    assert.equal(project.scenes[0].actors.length, 0);
  }
  const vertical = buildTemplate("vertical");
  assert.equal(vertical.stage.aspect, "9:16");
  assert.equal(vertical.stage.width, 1080);
  const dialogue = buildTemplate("dialogue");
  assert.equal(dialogue.scenes[0].beats.length, 4);
});

test("blank template plus new scene and beat stay valid", () => {
  let p = buildTemplate("blank", { title: "Fresh short" });
  assert.equal(p.title, "Fresh short");
  p = applyOp(p, { op: "add_scene", name: "Scene 2" }).project;
  p = applyOp(p, { op: "add_beat", scene: p.scenes[1].id, duration: 3 }).project;
  assert.equal(p.scenes.length, 2);
  assert.equal(p.scenes[1].beats.length, 2);
  assert.equal(validateProject(p).ok, true);
});
