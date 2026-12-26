import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCanvas, Path2D } from '@napi-rs/canvas';
import { castEpisode, mixAd } from '../lib/commercials/kit.mjs';
import { makeCine } from '../lib/originals/cine.mjs';
import { setCanvasFactory } from '../lib/commercials/canvas.mjs';
import { prepareRenderCast } from '../server/rig-assets.mjs';
import film from '../lib/originals/films/lawn-order.mjs';

globalThis.Path2D ??= Path2D;
setCanvasFactory(createCanvas);

test('lawn-order metadata and cast are complete and valid', () => {
  assert.equal(film.id, 'lawn-order');
  assert.equal(film.title, 'HOA: LAWN ORDER');
  assert.equal(film.tagline, 'Three inches is the law. Three-point-two is anarchy.');
  assert.equal(film.seconds, 96);

  for (const id of ['m', 'k', 'j', 'b']) {
    assert.ok(film.cast[id], `missing cast member ${id}`);
    assert.ok(film.cast[id].name, `cast member ${id} needs a name`);
    assert.ok(film.cast[id].rig, `cast member ${id} needs a rig`);
    assert.doesNotMatch(JSON.stringify(film.cast[id].rig), /0487_petite_sports/);
  }
});

test('lawn-order subtitles are ordered, non-overlapping, readable, and match measurements', () => {
  assert.ok(film.lines.length >= 14, 'expected full story dialogue');
  for (let i = 0; i < film.lines.length; i++) {
    const line = film.lines[i];
    const dur = line.to - line.from;
    const minDur = 0.6 + line.text.length / 20 + 0.15;
    assert.ok(line.from >= 0 && line.to <= film.seconds, `line ${i} out of film bounds`);
    assert.ok(
      dur >= minDur - 1e-6,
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

  const allText = film.lines.map(l => l.text).join(' ');
  for (const token of ['3.00', '3.18', '0.18', '$25.00', '3.20']) {
    assert.ok(allText.includes(token), `dialogue must include measurement "${token}"`);
  }
});

test('lawn-order and lawn-order-art use browser-safe ESM imports and pure deterministic logic', () => {
  for (const rel of [
    '../lib/originals/films/lawn-order-art.mjs',
    '../lib/originals/films/lawn-order.mjs'
  ]) {
    const src = readFileSync(new URL(rel, import.meta.url), 'utf8');
    assert.doesNotMatch(src, /from\s+['"]node:/, `${rel} must not import node:*`);
    assert.doesNotMatch(src, /@napi-rs\/canvas/, `${rel} must not import @napi-rs/canvas`);
    assert.doesNotMatch(src, /Math\.random\s*\(/, `${rel} must not call Math.random()`);
  }
});

test('lawn-order renders deterministically at 320x180 across all story beats', async () => {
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

  // Sample every major story beat including 2.39 bullet-time showstopper and stinger
  const sampleTimes = [2.0, 7.5, 10.5, 14.5, 25.0, 36.0, 44.0, 54.0, 59.0, 68.5, 80.0, 87.0, 93.0, 95.0];
  for (const t of sampleTimes) {
    const buf = paint(t);
    assert.equal(buf.length, 320 * 180 * 4);
    let nonZero = 0;
    for (let i = 0; i < buf.length; i += 64) if (buf[i] !== 0) nonZero++;
    assert.ok(nonZero > 100, `frame at ${t}s should not be blank`);
  }

  // Determinism check (including inside bullet-time k.atTime)
  for (const t of [26.4, 68.5]) {
    const first = paint(t);
    paint(14.0);
    const second = paint(t);
    assert.ok(first.equals(second), `frame at ${t}s must depend only on time`);
  }
});

test('lawn-order mixAd produces full-length audible stereo audio without silence gaps', () => {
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
