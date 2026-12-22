import test from "node:test";
import assert from "node:assert/strict";
import { textToVisemeUnits, buildVisemeTrack, visemeAt, dialogueDuration, stripMarkup } from "../lib/visemes.mjs";

test("markup is stripped before viseme mapping", () => {
  assert.equal(stripMarkup("Tell me you did **not** eat"), "Tell me you did not eat");
});

test("digraphs and letters map onto the 12 delta visemes", () => {
  const units = textToVisemeUnits("she saw my fox");
  const vis = units.filter((u) => u.viseme).map((u) => u.viseme);
  assert.ok(vis.includes("talk_ch"), "sh -> talk_ch");
  assert.ok(vis.includes("talk_m"), "m -> talk_m");
  assert.ok(vis.includes("talk_f"), "f -> talk_f");
  assert.ok(vis.includes("talk_o") || vis.includes("talk_a"));
});

test("ee/ea map to talk_ee and oo maps to talk_u", () => {
  const ee = textToVisemeUnits("see").find((u) => u.viseme === "talk_ee");
  const oo = textToVisemeUnits("moon").find((u) => u.viseme === "talk_u");
  assert.ok(ee);
  assert.ok(oo);
});

test("visemeAt is deterministic and returns talk_blink during a blink window", () => {
  const track = buildVisemeTrack("Hello there, friend.", 2.4, "line_a");
  const a = visemeAt(track, 0.4);
  const b = visemeAt(track, 0.4);
  assert.equal(a, b);
  assert.equal(visemeAt(track, 99), "neutral");
  const blinkT = track.blinks[0] + 0.02;
  const v = visemeAt(track, blinkT);
  assert.ok(v === "blink" || v === "talk_blink");
});

test("dialogue duration has a floor and reading-speed growth", () => {
  assert.ok(dialogueDuration("Hi") >= 1.2);
  assert.ok(dialogueDuration("A much longer line of dialogue for timing.") > dialogueDuration("Hi"));
  assert.equal(dialogueDuration("x", 3.5), 3.5);
});
