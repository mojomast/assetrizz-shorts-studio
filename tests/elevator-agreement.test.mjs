import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCanvas, Path2D } from '@napi-rs/canvas';
import { castEpisode, mixAd } from '../lib/commercials/kit.mjs';
import { setCanvasFactory } from '../lib/commercials/canvas.mjs';
import { makeCine } from '../lib/originals/cine.mjs';
import { prepareRenderCast } from '../server/rig-assets.mjs';
import film from '../lib/originals/films/elevator-agreement.mjs';

globalThis.Path2D ??= Path2D;
setCanvasFactory(createCanvas);

test('elevator-agreement metadata and cast are valid', () => {
  assert.equal(film.id, 'elevator-agreement');
  assert.equal(film.title, 'THE ELEVATOR AGREEMENT');
  assert.equal(film.tagline, 'Fourteen floors. Zero eye contact.');
  assert.equal(film.seconds, 96);
  assert.ok(film.cast.m && film.cast.k && film.cast.j, 'expected Matthew, Kyle, and Jogger in cast');
  for (const [id, member] of Object.entries(film.cast)) {
    assert.ok(member.name, `cast.${id} needs a name`);
    assert.ok(member.rig, `cast.${id} needs a rig`);
    assert.doesNotMatch(JSON.stringify(member.rig), /0487_petite_sports/, 'avoid 0487_petite_sports');
  }
});

test('elevator-agreement subtitles are strictly ordered, non-overlapping, and readable', () => {
  assert.ok(film.lines.length >= 15, 'expected full dialogue script');
  for (let i = 0; i < film.lines.length; i++) {
    const line = film.lines[i];
    const dur = line.to - line.from;
    const minDur = 0.6 + line.text.length / 20 + 0.15;
    assert.ok(line.from >= 0 && line.to <= film.seconds, `line ${i} within film bounds`);
    assert.ok(
      dur >= minDur - 1e-6,
      `line "${line.text}" lasts ${dur.toFixed(2)}s but needs >= ${minDur.toFixed(2)}s`
    );
    if (line.who !== null) {
      assert.ok(film.cast[line.who], `unknown speaker "${line.who}"`);
    }
    if (i > 0) {
      const prev = film.lines[i - 1];
      assert.ok(line.from >= prev.to, `line ${i} overlaps previous line (${line.from} < ${prev.to})`);
    }
  }
});

test('elevator-agreement modules are browser-safe and free of Math.random', () => {
  const files = [
    new URL('../lib/originals/films/elevator-agreement.mjs', import.meta.url),
    new URL('../lib/originals/films/elevator-agreement-art.mjs', import.meta.url)
  ];
  for (const url of files) {
    const src = readFileSync(url, 'utf8');
    assert.doesNotMatch(src, /from\s+['"]node:/, `${url.pathname} must not import node:*`);
    assert.doesNotMatch(src, /@napi-rs\/canvas/, `${url.pathname} must not import @napi-rs/canvas`);
    assert.doesNotMatch(src, /Math\.random\s*\(/, `${url.pathname} must be deterministic (no Math.random)`);
  }
});

test('elevator-agreement renders deterministically at 320x180', async () => {
  const episode = castEpisode(film);
  await prepareRenderCast(episode);
  const paint = (t) => {
    const canvas = createCanvas(320, 180);
    const ctx = canvas.getContext('2d');
    ctx.scale(0.25, 0.25);
    const k = makeCine(ctx, film, episode);
    k.at(t);
    k.captionStyle = null;
    film.draw(k);
    k.captions();
    return Buffer.from(ctx.getImageData(0, 0, 320, 180).data.buffer);
  };

  // Sample across every act including cold open, title, neutral zone, crisis, bullet-time, resolution, stinger
  const samples = [1.5, 11.5, 17.0, 28.0, 39.5, 43.5, 57.5, 63.0, 67.5, 76.5, 85.0, 92.0];
  for (const t of samples) {
    const buf = paint(t);
    assert.equal(buf.length, 320 * 180 * 4);
  }

  // Exact repeatability check (including inside bullet-time k.atTime())
  for (const t of [28.0, 59.5]) {
    const first = paint(t);
    paint(42.0);
    const second = paint(t);
    assert.ok(first.equals(second), `frame at ${t}s must depend strictly on time`);
  }
});

test('elevator-agreement mixAd covers full 96s audio cleanly', () => {
  const { left, right, levels } = mixAd(film);
  assert.equal(levels.length, film.seconds);
  assert.equal(left.length, right.length);
  const audible = levels.filter((d) => d > -45).length;
  assert.ok(audible >= film.seconds - 2, `expected nearly full audio coverage, got ${audible}/${film.seconds}`);
  let peak = 0;
  for (let i = 0; i < left.length; i++) {
    const a = Math.abs(left[i]);
    const b = Math.abs(right[i]);
    if (a > peak) peak = a;
    if (b > peak) peak = b;
  }
  assert.ok(peak > 0.1 && peak <= 1.0, `unexpected audio peak ${peak}`);
});
