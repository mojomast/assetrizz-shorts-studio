import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCanvas, Path2D} from '@napi-rs/canvas';
import {castEpisode, mixAd} from '../lib/commercials/kit.mjs';
import {setCanvasFactory} from '../lib/commercials/canvas.mjs';
import {makeCine} from '../lib/originals/cine.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';
import film from '../lib/originals/films/tiny-mayor-big-pigeon.mjs';

globalThis.Path2D ??= Path2D;
setCanvasFactory(createCanvas);

test('tiny-mayor-big-pigeon metadata, browser safety, and disclosure', () => {
  assert.equal(film.id, 'tiny-mayor-big-pigeon');
  assert.equal(film.title, 'PIGEON CITY HALL');
  assert.ok(film.seconds >= 120 && film.seconds <= 150, `expected 120-150s, got ${film.seconds}`);
  assert.ok(Object.keys(film.cast).length >= 5);
  assert.ok(film.lines.length >= 20);

  const src = readFileSync(new URL('../lib/originals/films/tiny-mayor-big-pigeon.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /@napi-rs\/canvas/, 'film module must be browser-safe (no @napi-rs/canvas)');
  assert.doesNotMatch(src, /from\s+['"]node:/, 'film module must be browser-safe (no node: imports)');
  assert.doesNotMatch(src, /Math\.random\s*\(/, 'film module must not use Math.random()');
  assert.doesNotMatch(src, /Date\.now\s*\(/, 'film module must not use Date.now()');
  assert.match(src, /FICTION · SYNTHETIC/, 'film must display FICTION · SYNTHETIC disclosure on story frames');
});

test('tiny-mayor-big-pigeon subtitle pacing and speaker integrity', () => {
  film.lines.forEach((line, i) => {
    assert.ok(line.to > line.from, `line ${i} must have positive duration`);
    assert.ok(line.to <= film.seconds, `line ${i} ends after film duration`);
    if (line.who !== null) {
      assert.ok(film.cast[line.who], `line ${i} references unknown cast member "${line.who}"`);
    }
    const minDur = 0.6 + line.text.length / 20;
    assert.ok(
      line.to - line.from >= minDur - 0.05,
      `line "${line.text}" lasts ${(line.to - line.from).toFixed(2)}s, needs ${minDur.toFixed(2)}s`
    );
    const next = film.lines[i + 1];
    if (next) {
      assert.ok(next.from >= line.to - 0.001, `lines ${i} and ${i + 1} overlap at ${next.from}s`);
    }
  });
});

test('tiny-mayor-big-pigeon renders deterministically and has full audio coverage', async () => {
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

  for (let t = 0; t < film.seconds; t += 8) {
    paint(t);
  }

  const probe = 79.5;
  const first = paint(probe);
  paint(12.0);
  const second = paint(probe);
  assert.ok(first.equals(second), 'frame rendering must be a pure function of time');

  const {levels} = mixAd(film);
  assert.equal(levels.length, film.seconds);
  const silentSeconds = levels.slice(0, -1).filter(d => d < -48);
  assert.equal(silentSeconds.length, 0, `unexpected silent seconds: ${silentSeconds.length}`);
});
