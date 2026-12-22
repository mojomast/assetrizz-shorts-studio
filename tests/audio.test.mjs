import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { estimateTiming, mockWav } from "../lib/audio.mjs";
import { createVoice } from "../server/voice.mjs";
import { transact } from "../lib/network.mjs";
import { syncAudio } from "../public/core/tv-audio.mjs";

const line = { text: "Moon is up", speaker: 0, duration: 2 };

test("episode.save retains and clears WAV, rejects remote audio and enforces decoded byte budgets", () => {
  const base = { revision: 0, stations: [], episodes: [] };
  const episode = { id: "one", kind: "talk", title: "Test", cast: ["A", "B"] };
  const save = (state, lines) => transact(state, { revision: state.revision,
    operations: [{ type: "episode.save", episode: { ...episode, lines } }] }, ["edit"]);
  const wav = Buffer.from(mockWav(line));
  const clip = bytes => ({ ...line, audio: `data:audio/wav;base64,${bytes.toString("base64")}` });
  const saved = save(base, [clip(wav)]);
  assert.equal(saved.episodes[0].lines[0].audio, clip(wav).audio);
  assert.ok(!("audio" in save(saved, [line]).episodes[0].lines[0]));
  assert.throws(() => save(base, [{ ...line, audio: "https://invalid.example" }]), /WAV/);
  const max = Buffer.concat([wav], 1024 * 1024);
  assert.throws(() => save(base, [clip(Buffer.concat([max, Buffer.alloc(1)]))]), /line/);
  const full = Array(4).fill(clip(max));
  assert.equal(save(base, full).episodes[0].lines.length, 4);
  assert.throws(() => save(base, [...full, clip(wav)]), /episode/);
});

test("shared player follows line boundaries, seeks silently and releases audio on gaps", t => {
  let player;
  globalThis.Audio = class {
    constructor() { player = this; }
    pause() { this.paused = true; }
    play() { this.paused = false; return Promise.resolve(); }
    removeAttribute() { this.src = null; }
    load() {}
  };
  t.after(() => { delete globalThis.Audio; });
  const clip = { ...line, audio: `data:audio/wav;base64,${Buffer.from(mockWav(line)).toString("base64")}` };
  const ep = { lines: [line, clip, { ...clip }] };
  syncAudio(ep, 3.5, true);
  assert.equal(player.currentTime, 1.5);
  assert.equal(player.paused, false);
  syncAudio(ep, 4, true);
  assert.equal(player.currentTime, 0);
  syncAudio(ep, 2.25, false);
  assert.equal(player.currentTime, 0.25);
  assert.equal(player.paused, true);
  syncAudio(ep, 0, true);
  assert.equal(player.src, null);
});

async function temp(t) {
  const dir = await mkdtemp(join(tmpdir(), "voice-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return dir;
}

async function call(handler, body) {
  const req = { method: body ? "POST" : "GET", headers: { "content-type": "application/json" } };
  const url = new URL(`/api/voice/${body ? "render" : "status"}`, "http://localhost");
  const response = {};
  await handler(req, {
    writeHead(status) { response.status = status; },
    end(data) { response.body = JSON.parse(data); },
  }, url, body);
  return response;
}

test("word timing spans the script and mouth rests between words", () => {
  const { words, visemes, estimated } = estimateTiming(line);
  assert.ok(estimated);
  assert.equal(words[0].start, 0);
  assert.equal(words.at(-1).end, line.duration);
  assert.equal(visemes[0].shape, "round");
  words.forEach(({ start, end }, i) => {
    const [open, close] = visemes.slice(i * 2);
    assert.equal(open.at, start);
    assert.equal(close.shape, "closed");
    assert.ok(close.at > start && close.at < end);
  });
});

test("the default configuration cannot call a provider, even with confirmation", async t => {
  const dir = await temp(t);
  let calls = 0;
  const handler = createVoice(dir, { env: {}, fetcher: () => calls++ });
  const status = await call(handler);
  assert.equal(status.body.mode, "disabled");
  assert.equal(status.body.openrouter, false);
  assert.equal((await call(handler, { mode: "openrouter", confirmPaid: true, line })).status, 403);
  assert.equal((await call(handler, { line })).status, 400);
  for (const invalid of [{ duration: 61 }, { text: "" }, { speaker: -1 }]) {
    assert.equal((await call(handler, { mode: "mock", line: { ...line, ...invalid } })).status, 400);
  }
  assert.equal(calls, 0);
  assert.deepEqual(await readdir(dir), []);
});

test("mock WAV is audible, speaker-specific and cached with timing across restarts", async t => {
  const dir = await temp(t);
  const options = { env: {}, fetcher: () => assert.fail("network access") };
  const body = { line, mode: "mock" };
  const first = (await call(createVoice(dir, options), body)).body;
  const wav = Buffer.from(first.audio, "base64");
  assert.equal(wav.toString("ascii", 0, 4), "RIFF");
  assert.equal(wav.toString("ascii", 8, 12), "WAVE");
  assert.equal(wav.readUInt32LE(40), wav.length - 44);
  assert.equal((wav.length - 44) / wav.readUInt32LE(28), line.duration);
  assert.ok(wav.subarray(44).some(Boolean));
  assert.ok(!wav.equals(mockWav({ ...line, speaker: 1 })));
  assert.equal(first.cached, false);
  const next = await call(createVoice(dir, options), body);
  assert.deepEqual(next.body, { ...first, cached: true });
  assert.deepEqual(next.body.timing, estimateTiming(line));
});

test("guarded adapter requires fresh model confirmation, coalesces calls and hides errors", async t => {
  const dir = await temp(t);
  const env = { VOICE_ALLOW_PAID: "1", VOICE_OPENROUTER_KEY: "test-only", VOICE_MODEL: "test/model", VOICE_A: "a", VOICE_B: "b" };
  const calls = [];
  const handler = createVoice(dir, { env, fetcher: async (url, init) => {
    calls.push([url, JSON.parse(init.body)]);
    return calls.length === 1 ? new Response(new Uint8Array([1, 2]), { headers: { "Content-Type": "audio/mpeg" } })
      : new Response("private failure", { status: 500 });
  } });
  const body = { mode: "openrouter", line, model: env.VOICE_MODEL, confirmPaid: true };
  assert.equal((await call(handler, { ...body, confirmPaid: false })).status, 403);
  assert.equal((await call(handler, { ...body, model: "other" })).status, 403);
  assert.equal(calls.length, 0);
  const results = await Promise.all([call(handler, body), call(handler, body)]);
  assert.equal(results[0].status, 200);
  assert.deepEqual(results[0], results[1]);
  assert.deepEqual(calls, [["https://openrouter.ai/api/v1/audio/speech", {
    model: env.VOICE_MODEL, input: line.text, voice: "a", response_format: "mp3",
  }]]);
  const failure = await call(handler, { ...body, line: { ...line, speaker: 1 } });
  assert.equal(failure.status, 502);
  assert.doesNotMatch(JSON.stringify([failure, await call(handler)]), /private failure|test-only/);
});
