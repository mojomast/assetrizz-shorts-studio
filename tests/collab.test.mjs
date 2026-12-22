import test from "node:test";
import assert from "node:assert/strict";
import { createRoomHub } from "../server/rooms.mjs";
import { repairProject } from "../lib/schema.mjs";
import { applyOps } from "../lib/reducer.mjs";
import { applyValidatedOps, capabilities, nativeTools, toolCallToOp } from "../lib/capabilities.mjs";

const initial = () => repairProject({ id: "film", title: "Original", scenes: [
  { id: "s1", actors: [{ id: "alice" }], beats: [{ id: "b1" }, { id: "b2" }] },
  { id: "s2", actors: [{ id: "bob" }], beats: [{ id: "b3" }] },
] }).project;
const title = value => ({ op: "set_title", title: value });
const peer = id => ({ id, name: id, events: [], send(text) { this.events.push(JSON.parse(text)); } });
function setup() {
  const store = { project: initial(), writes: [], fail: false };
  const hub = createRoomHub({ applyOps, loadProject: async () => structuredClone(store.project),
    async saveProject(id, project, meta) {
      if (store.fail) throw new Error("disk unavailable");
      store.writes.push(meta);
      store.project = structuredClone(project);
    } });
  return { hub, store, commit: msg => hub.commit("film", msg) };
}

test("a checked room batch and HTTP writer race; only one commit is visible", async () => {
  const { hub, store, commit } = setup();
  const a = peer("a"), b = peer("b");
  await hub.join("film", a);
  await hub.join("film", b);
  assert.equal(a.events[0].revision, 1);
  const [ok, conflict] = await Promise.all([
    commit({ ops: [title("One"), { op: "add_scene" }], baseRevision: 1, requestId: "x" }),
    hub.handle("film", b, { type: "ops", baseRevision: 1, ops: [title("Two")] }),
  ]);
  assert.equal(ok.revision, 3);
  assert.equal(conflict.status, 409);
  assert.equal(conflict.project.title, "One");
  assert.equal(store.writes.length, 1);
  assert.equal(a.events.at(-1).requestId, "x");
  assert.equal(b.events.at(-1).type, "op_error");
  assert.equal(b.events.at(-1).code, "revision_conflict");
  assert.equal(b.events.filter(e => e.type === "ops").length, 1);
});

test("leaving during a write does not fork the queue; reconnect gets the committed revision", async () => {
  const { hub, commit } = setup();
  const a = peer("a"), b = peer("b");
  await hub.join("film", a);
  const change = commit({ ops: [title("New")] });
  hub.leave("film", "a");
  await hub.join("film", b);
  await change;
  assert.equal(b.events[0].type, "welcome");
  assert.equal(b.events[0].project.title, "New");
  assert.equal(b.events[0].revision, 2);
});

test("errors do not save, broadcast a prefix or poison the queue", async () => {
  const { hub, store, commit } = setup();
  const a = peer("a");
  await hub.join("film", a);
  for (const msg of [{ ops: [] }, { baseRevision: "1", ops: [title("bad")] },
    { ops: [title("bad"), { op: "update_actor", id: "missing" }], partial: true }]) {
    assert.equal((await commit(msg)).ok, false);
  }
  store.fail = true;
  await assert.rejects(commit({ ops: [title("bad")] }), /disk unavailable/);
  assert.equal(store.writes.length, 0);
  assert.equal(a.events.some(e => e.type === "ops"), false);
  store.fail = false;
  const result = await hub.handle("film", a, { type: "ops", peerId: "b", ops: [title("legacy")] });
  assert.equal(result.peerId, "a");
  assert.equal(result.revision, 2);
});

test("history never restores a stale snapshot over another peer's work", async () => {
  const { store, commit } = setup();
  const change = (peerId, type, baseRevision) => commit({ peerId, type, baseRevision, ops: [title(peerId)] });
  await change("a", "ops", 1);
  await change("b", "ops", 2);
  assert.equal((await change("a", "undo", 2)).code, "revision_conflict");
  assert.equal((await change("a", "undo", 3)).code, "history_conflict");
  assert.equal((await change("b", "undo")).status, 400);
  assert.equal(store.project.title, "b");
  assert.equal((await change("b", "undo", 3)).project.title, "a");
  assert.equal((await change("b", "redo", 4)).project.title, "b");
  await change("b", "undo", 5);
  await change("a", "ops", 6);
  assert.equal((await change("b", "redo", 7)).code, "history_conflict");
  assert.equal(store.project.meta.revision, 7);
});

test("scope includes implicit edits; validated batches resolve IDs in order", () => {
  const p = initial();
  const scope = { sceneId: "s1", beatId: "b1" };
  const add = { op: "add_dialogue", id: "d1", beat: "b1", speaker: "alice", text: "Hi" };
  const result = applyValidatedOps(p, [add, { op: "set_dialogue", id: "d1", text: "Hello" }], { scope });
  assert.equal(result.project.scenes[0].beats[0].actions[0].text, "Hello");
  for (const op of [{ ...add, speaker: "bob" }, { ...add, beat: "b2" }, title("no"),
    { op: "add_beat", scene: "missing" }, { op: "update_actor", id: "alice", x: Infinity }]) {
    const failed = applyValidatedOps(p, [add, op], { scope });
    assert.equal(failed.ok, false);
    assert.equal(failed.project, p);
  }
  assert.equal(applyValidatedOps(p, [{ op: "set_background", scene: "s1", color: "red" }], { scope: { sceneId: "s1" } }).ok, false);
  assert.equal(p.scenes[0].beats[0].actions.length, 0);
});

test("patch paths protect identity, metadata, inherited values and scope", () => {
  const patch = path => ({ op: "patch", patch: [{ op: "replace", path, value: "Updated" }] });
  for (const path of ["/id", "/meta/revision", "/cast/__proto__/bad", "/stage/constructor/prototype/test", "/scenes/1/name"]) {
    assert.equal(applyValidatedOps(initial(), [patch(path)], { scope: { sceneId: "s1" } }).ok, false);
  }
  assert.equal(applyValidatedOps(initial(), [patch("/scenes/0/name")]).project.scenes[0].name, "Updated");
});

test("native tools use closed argument schemas and cannot smuggle a different op", () => {
  const tools = nativeTools();
  assert.ok(capabilities.some(c => c.name === "patch" && !c.native));
  const tool = tools.find(t => t.function.name === "update_actor");
  assert.equal(tool.function.parameters.properties.x.type, "number");
  assert.deepEqual(toolCallToOp({ function: { name: "update_actor", arguments: '{"id":"alice","x":15}' } }), { op: "update_actor", id: "alice", x: 15 });
  assert.deepEqual(toolCallToOp({ name: "set_title", input: { title: "Film" } }), title("Film"));
  for (const args of [{ x: 15 }, { id: "a", x: "bad" }, { id: "a", op: "patch" }]) {
    assert.throws(() => toolCallToOp({ name: "update_actor", arguments: args }));
  }
  assert.throws(() => toolCallToOp({ name: "replace_project", arguments: {} }));
});
