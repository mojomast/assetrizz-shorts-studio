import test from "node:test";
import assert from "node:assert/strict";
import { makeTagFilter } from "../lib/tag-filter.mjs";

test("holds partial tags across chunks and hides blocks from visible text", () => {
  const visible = [];
  const blocks = [];
  const f = makeTagFilter(["stage_action", "memory_update"], (t) => visible.push(t), (b) => blocks.push(b));
  f.push("Hello <sta");
  f.push('ge_action>{"op":"set_title","title":"Hi"}</stage_action> world');
  const done = f.finish();
  assert.equal(visible.join(""), "Hello  world");
  assert.equal(done.length, 1);
  assert.equal(done[0].tag, "stage_action");
  assert.equal(JSON.parse(done[0].body).op, "set_title");
  assert.equal(blocks.length, 1);
});

test("supports multiple blocks and attributes", () => {
  const visible = [];
  const f = makeTagFilter(["stage_script", "stage_query"], (t) => visible.push(t));
  f.push('<stage_script mode="replace">{"title":"A"}</stage_script> and <stage_query>{"op":"search_assets","q":"forest"}</stage_query>');
  const blocks = f.finish();
  assert.equal(blocks.length, 2);
  assert.equal(blocks[0].attrs.mode, "replace");
  assert.equal(blocks[1].tag, "stage_query");
  assert.equal(visible.join(""), " and ");
});

test("unterminated blocks are still captured", () => {
  const f = makeTagFilter(["memory_update"], () => {});
  f.push('<memory_update mode="append">remember the pastry');
  const blocks = f.finish();
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].unterminated, true);
  assert.match(blocks[0].body, /pastry/);
});

test("emits a completed block as soon as it closes", () => {
  const seen = [];
  const f = makeTagFilter(["stage_action"], () => {}, (b) => seen.push(b.tag));
  f.push('<stage_action>{"op":"set_title","title":"X"}</stage_action> more');
  assert.deepEqual(seen, ["stage_action"]);
});
