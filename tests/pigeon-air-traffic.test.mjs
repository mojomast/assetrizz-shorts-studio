import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCanvas, Path2D } from '@napi-rs/canvas';
import { castEpisode, mixAd } from '../lib/commercials/kit.mjs';
import { makeCine } from '../lib/originals/cine.mjs';
import { setCanvasFactory } from '../lib/commercials/canvas.mjs';
import { prepareRenderCast } from '../server/rig-assets.mjs';
import { asset } from '../lib/assets/index.mjs';
import film, { USED_ASSETS } from '../lib/originals/films/pigeon-air-traffic.mjs';

globalThis.Path2D ??= Path2D;
setCanvasFactory(createCanvas);

test('pigeon-air-traffic metadata, cast, and verified lib/assets references are valid', () => {
  assert.equal(film.id, 'pigeon-air-traffic');
  assert.equal(film.title, 'TOWER CONTROL: PIGEON ONE');
  assert.equal(film.seconds, 165);

  for (const id of ['c', 'm', 'k', 'p']) {
    assert.ok(film.cast[id], `missing cast member ${id}`);
    assert.ok(film.cast[id].name, `cast member ${id} needs a name`);
    assert.ok(film.cast[id].rig, `cast member ${id} needs a rig`);
    assert.doesNotMatch(JSON.stringify(film.cast[id].rig), /0487_petite_sports/);
  }

  assert.ok(USED_ASSETS.length >= 25, 'expected rich verified asset library usage');
  for (const id of USED_ASSETS) {
    const resolved = asset(id);
    assert.equal(resolved.id, id);
  }
});

test('pigeon-air-traffic subtitles are ordered, non-overlapping, and readable', () => {
  assert.ok(film.lines.length >= 24, 'expected full 165s dialogue script');
  for (let i = 0; i < film.lines.length; i++) {
    const line = film.lines[i];
    const dur = line.to - line.from;
    const minDur = 0.6 + line.text.length / 20;
    assert.ok(line.from >= 0 && line.to <= film.seconds, `line ${i} out of film bounds`);
    assert.ok(
      dur >= minDur - 0.05,
      `line "${line.text}" lasts ${dur.toFixed(2)}s but needs >= ${minDur.toFixed(2)}s`
    );
    assert.ok(line.who === null || Boolean(film.cast[line.who]), `unknown speaker "${line.who}"`);
    if (i > 0) {
      assert.ok(
        line.from >= film.lines[i - 1].to - 1e-6,
        `lines ${i - 1} and ${i} overlap at ${line.from}s`
      );
    }
  }
});

test('pigeon-air-traffic modules use browser-safe ESM and pure deterministic logic', () => {
  for (const rel of [
    '../lib/originals/films/pigeon-air-traffic-art.mjs',
    '../lib/originals/films/pigeon-air-traffic.mjs'
  ]) {
    const src = readFileSync(new URL(rel, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /from\s+['"]node:/, `${rel} must not import node:*`);
    assert.doesNotMatch(src, /@napi-rs\/canvas/, `${rel} must not import @napi-rs/canvas`);
    assert.doesNotMatch(src, /Math\.random\s*\(/, `${rel} must not call Math.random()`);
  }

  const mainSrc = readFileSync(new URL('../lib/originals/films/pigeon-air-traffic.mjs', import.meta.url), 'utf8');
  assert.match(mainSrc, /FICTION · SYNTHETIC/, 'credits card must include FICTION · SYNTHETIC disclosure');
});

test('pigeon-air-traffic renders deterministically at 320x180 across all story beats', async () => {
  const episode = castEpisode(film);
  await prepareRenderCast(episode);

  const paint = t => {
    const canvas = createCanvas(320, 180);
    const ctx = canvas.getContext('2d');
    ctx.scale(0.25, 0.25);
    const k = makeCine(ctx, film, episode);
    k.at(t);
    film.draw(k);
    k.captions();
    return Buffer.from(ctx.getImageData(0, 0, 320, 180).data.buffer);
  };

  const sampleTimes = [
    1.8, 6.0, 9.2, 12.8, 18.0, 25.0, 31.4, 37.0, 44.5, 52.5,
    60.0, 67.5, 76.5, 85.0, 92.5, 99.5, 106.0, 114.0, 122.0,
    130.5, 138.5, 145.0, 152.5, 161.5, 163.1, 164.4
  ];
  for (const t of sampleTimes) {
    const buf = paint(t);
    assert.equal(buf.length, 320 * 180 * 4);
    let nonZero = 0;
    for (let i = 0; i < buf.length; i += 16) if (buf[i] !== 0) nonZero++;
    assert.ok(nonZero > 40, `frame at ${t}s should not be blank`);
  }

  // Determinism verification (including bullet-time k.atTime and ghosts)
  for (const t of [75.0, 130.5]) {
    const first = paint(t);
    paint(18.0);
    const second = paint(t);
    assert.ok(first.equals(second), `frame at ${t}s must depend only on time`);
  }
});

test('pigeon-air-traffic mixAd produces continuous audible stereo audio through 165.0s', () => {
  const mixed = mixAd(film);
  assert.equal(mixed.levels.length, film.seconds);
  assert.equal(mixed.left.length, mixed.right.length);
  assert.ok(mixed.left.length >= film.seconds * 44100);

  const audible = mixed.levels.filter(d => d > -48).length;
  assert.equal(audible, film.seconds, `expected all ${film.seconds}s audible, got ${audible}`);

  for (let i = 0; i < mixed.left.length; i += 997) {
    assert.ok(Number.isFinite(mixed.left[i]) && Number.isFinite(mixed.right[i]));
    assert.ok(Math.abs(mixed.left[i]) <= 1.0 && Math.abs(mixed.right[i]) <= 1.0);
  }
});
