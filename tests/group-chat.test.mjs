import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCanvas, Path2D } from '@napi-rs/canvas';
import { castEpisode, mixAd } from '../lib/commercials/kit.mjs';
import { setCanvasFactory } from '../lib/commercials/canvas.mjs';
import { makeCine } from '../lib/originals/cine.mjs';
import film from '../lib/originals/films/group-chat.mjs';
import { cast } from '../lib/shows/dead-weight/world.mjs';
import { prepareRenderCast } from '../server/rig-assets.mjs';

globalThis.Path2D ??= Path2D;
setCanvasFactory(createCanvas);

test('group-chat metadata and cast are valid', () => {
  assert.equal(film.id, 'group-chat');
  assert.equal(film.title, 'ANATOMY OF A GROUP CHAT');
  assert.equal(film.tagline, 'Seen by 4. Replied by 0.');
  assert.equal(film.seconds, 96);
  assert.deepEqual(film.cast, { m: cast.m, k: cast.k });
  assert.deepEqual(film.ads, []);
  assert.equal(film.editorial.mode, 'fiction');
});

test('group-chat subtitles are ordered, non-overlapping, and readable', () => {
  assert.ok(film.lines.length > 0);
  let previousEnd = 0;
  for (const { from, to, who, text } of film.lines) {
    assert.ok(from >= previousEnd && to <= film.seconds, `invalid timing for "${text}"`);
    assert.ok(to - from >= 0.6 + text.length / 20 + 0.15, `not enough time to read "${text}"`);
    assert.ok(who === null || film.cast[who], `unknown speaker "${who}"`);
    previousEnd = to;
  }
});

test('group-chat modules have no Node-only imports, random calls, or rig draws', () => {
  for (const name of ['group-chat', 'group-chat-art']) {
    const url = new URL(`../lib/originals/films/${name}.mjs`, import.meta.url);
    const source = readFileSync(url, 'utf8');
    assert.doesNotMatch(source, /['"]node:/, `${name} must not import node:*`);
    assert.doesNotMatch(source, /@napi-rs\/canvas/, `${name} must not import @napi-rs/canvas`);
    assert.doesNotMatch(source, /Math\.random\s*\(/, `${name} must be deterministic`);
    assert.doesNotMatch(source, /\bk\.actor\s*\(/, `${name} must only draw cut-paper characters`);
  }
});

test('group-chat renders deterministically at 320x180', async () => {
  const episode = castEpisode(film);
  await prepareRenderCast(episode);
  const paint = t => {
    const canvas = createCanvas(320, 180);
    const ctx = canvas.getContext('2d');
    ctx.scale(0.25, 0.25);
    const k = makeCine(ctx, film, episode);
    k.at(t);
    k.captionStyle = null;
    film.draw(k);
    assert.equal(k.t, t, 'the drawing must leave the frame clock intact');
    k.captions();
    return Buffer.from(ctx.getImageData(0, 0, 320, 180).data.buffer);
  };

  for (const t of [2, 7, 14, 22, 27, 34, 39, 43, 47, 51, 57, 61, 65, 72, 76.7, 79, 89, 93, 95.5]) {
    const first = paint(t);
    paint(53);
    assert.equal(first.length, 320 * 180 * 4);
    assert.ok(first.equals(paint(t)), `frame at ${t}s must depend strictly on time`);
  }

  assert.ok(!paint(65).equals(paint(72)), 'the camera must move during the freeze');
  assert.ok(!paint(93).equals(paint(95.5)), 'the stinger dots must vanish');
  assert.ok(paint(91.5).equals(paint(95.5)), 'the stinger must return to an empty frame');
});

test('group-chat mixAd covers the 96s soundtrack with a punchline drop-out', () => {
  const { left, right, levels } = mixAd(film);
  assert.equal(levels.length, film.seconds);
  assert.equal(left.length, right.length);
  const audible = levels.filter(dB => dB > -45).length;
  assert.ok(audible >= film.seconds - 2, `expected nearly full audio coverage, got ${audible}/${film.seconds}`);
  let peak = 0;
  for (let i = 0; i < left.length; i++) {
    peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  }
  assert.ok(peak > 0.1 && peak <= 1.0, `unexpected audio peak ${peak}`);
  const from = Math.round(left.length * 76.95 / film.seconds);
  const to = Math.round(left.length * 77.2 / film.seconds);
  assert.ok(left.subarray(from, to).every(sample => sample === 0));
  assert.ok(right.subarray(from, to).every(sample => sample === 0));
});
