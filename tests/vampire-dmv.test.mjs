import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCanvas, Path2D} from '@napi-rs/canvas';
import {castEpisode, mixAd} from '../lib/commercials/kit.mjs';
import {makeCine} from '../lib/originals/cine.mjs';
import {setCanvasFactory} from '../lib/commercials/canvas.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';
import film from '../lib/originals/films/vampire-dmv.mjs';
import * as A from '../lib/originals/films/vampire-dmv-art.mjs';

globalThis.Path2D ??= Path2D;
setCanvasFactory(createCanvas);

test('vampire-dmv metadata and cast are valid', () => {
  assert.equal(film.id, 'vampire-dmv');
  assert.equal(film.title, 'NIGHT SHIFT AT THE DMV');
  assert.equal(film.seconds, 165);
  assert.ok(film.cast.vlad?.rig, 'Count Vladislav rig present');
  assert.ok(film.cast.sharon?.rig, 'Sharon rig present');
  assert.ok(film.cast.m?.rig, 'Matthew rig present');
  assert.ok(film.cast.k?.rig, 'Kyle rig present');
  assert.ok(film.cast.next?.rig, 'Ticket B-667 rig present');
  assert.equal(typeof film.draw, 'function');
  assert.equal(typeof film.sound, 'function');
});

test('vampire-dmv subtitles are strictly ordered, non-overlapping, and readable', () => {
  assert.ok(film.lines.length >= 20, 'expected full comedy dialogue');
  for (let i = 0; i < film.lines.length; i++) {
    const line = film.lines[i];
    assert.ok(line.from >= 0 && line.to <= film.seconds, `line ${i} in bounds`);
    assert.ok(line.to > line.from, `line ${i} positive duration`);
    const minDur = 0.6 + line.text.length / 20;
    assert.ok(
      line.to - line.from >= minDur - 1e-6,
      `line "${line.text}" lasts ${(line.to - line.from).toFixed(2)}s, needs >= ${minDur.toFixed(2)}s`
    );
    if (i > 0) {
      const prev = film.lines[i - 1];
      assert.ok(line.from >= prev.to, `line ${i} overlaps previous line at ${line.from}s`);
    }
  }
});

test('vampire-dmv modules use browser-safe imports, pure time, and include FICTION · SYNTHETIC', () => {
  const filmSrc = readFileSync(new URL('../lib/originals/films/vampire-dmv.mjs', import.meta.url), 'utf8');
  const artSrc = readFileSync(new URL('../lib/originals/films/vampire-dmv-art.mjs', import.meta.url), 'utf8');
  for (const [name, src] of [['vampire-dmv.mjs', filmSrc], ['vampire-dmv-art.mjs', artSrc]]) {
    assert.doesNotMatch(src, /from\s+['"]node:/, `${name} must not import node:*`);
    assert.doesNotMatch(src, /from\s+['"]@napi-rs\/canvas['"]/, `${name} must not import @napi-rs/canvas`);
    assert.doesNotMatch(src, /Math\.random\s*\(/, `${name} must not use Math.random()`);
  }
  assert.match(artSrc, /FICTION · SYNTHETIC/, 'credits card must include FICTION · SYNTHETIC disclosure');
  assert.equal(typeof A.vampireBat, 'function');
  assert.equal(typeof A.vampireMirror, 'function');
  assert.equal(typeof A.vampireLicenseCard, 'function');
});

test('vampire-dmv renders deterministically across acts at 320x180', async () => {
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

  for (const t of [2.0, 8.0, 14.0, 21.5, 28.0, 36.0, 45.0, 53.0, 61.5, 71.0, 79.0, 89.5, 97.0, 106.0, 115.5, 130.5, 139.5, 146.5, 155.0, 161.5]) {
    const buf = paint(t);
    assert.equal(buf.length, 320 * 180 * 4);
  }

  for (const t of [2.5, 89.5, 115.5, 155.0]) {
    const first = paint(t);
    paint(40.0);
    const second = paint(t);
    assert.ok(first.equals(second), `frame at ${t}s must depend only on time`);
  }
});

test('vampire-dmv mixAd produces continuous audio through 165.0s', () => {
  const mixed = mixAd(film);
  assert.equal(mixed.levels.length, film.seconds);
  const silent = mixed.levels.filter(db => db <= -48);
  assert.equal(silent.length, 0, `expected zero silent seconds, got ${silent.length}`);
  assert.ok(mixed.left.length > 0 && mixed.right.length === mixed.left.length);
});
