import test from "node:test";
import assert from "node:assert/strict";
import { createRegistry, topoSort } from "../lib/plugin-registry.mjs";
import { readFile } from "node:fs/promises";

test("topoSort honors depends and detects cycles", () => {
  const sorted = topoSort([
    { id: "b", depends: ["a"] },
    { id: "a" },
  ]);
  assert.deepEqual(sorted.map((m) => m.id), ["a", "b"]);
  assert.throws(() => topoSort([{ id: "a", depends: ["b"] }, { id: "b", depends: ["a"] }]));
});

test("registerPlugin API records actions, bubbles, and compiles a prompt", () => {
  const reg = createRegistry();
  const api = reg.makeApi({ id: "demo" }, {}, { side: "server" });
  api.registerBubbleStyle({ id: "neon", label: "Neon" });
  api.registerAgentAction({ name: "neon_line", description: "Neon dialogue", schema: { text: "string" }, examples: [{ op: "neon_line" }] });
  api.registerTag("custom_block");
  api.registerProvider({ id: "acme", name: "Acme", wire: "cc", models: [{ id: "acme-1", name: "Acme 1" }] });
  const prompt = reg.compileActionPrompt();
  assert.match(prompt, /neon_line/);
  assert.match(prompt, /neon/);
  assert.ok(reg.tags.has("custom_block"));
  assert.equal(reg.snapshot().agentActions[0].name, "neon_line");
  assert.equal(reg.snapshot().providers[0], "acme");
});

test("example plugin registers without touching core", async () => {
  const man = JSON.parse(await readFile(new URL("../plugins/example-neon/plugin.json", import.meta.url), "utf8"));
  const mod = await import("../plugins/example-neon/server.mjs");
  const reg = createRegistry();
  await mod.default(reg.makeApi(man, {}, { side: "server" }));
  assert.ok(reg.registries.agentActions.has("neon_line"));
});
