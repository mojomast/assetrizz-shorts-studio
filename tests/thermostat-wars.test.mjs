import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCanvas, Path2D} from '@napi-rs/canvas';
import {castEpisode, mixAd} from '../lib/commercials/kit.mjs';
import {makeCine} from '../lib/originals/cine.mjs';
import {setCanvasFactory} from '../lib/commercials/canvas.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';
import film from '../lib/originals/films/thermostat-wars.mjs';

globalThis.Path2D ??= Path2D;
setCanvasFactory(createCanvas);

test('thermostat-wars metadata and cast are valid', () => {
  assert.equal(film.id, 'thermostat-wars');
  assert.equal(film.title, 'THE THERMOSTAT WARS');
  assert.equal(film.tagline, 'Sixty-eight is winter. Seventy-two is treason.');
  assert.equal(film.seconds, 98);
  assert.ok(film.cast.m?.rig, 'Matthew cast rig present');
  assert.ok(film.cast.k?.rig, 'Kyle cast rig present');
  assert.equal(typeof film.draw, 'function');
  assert.equal(typeof film.sound, 'function');
});

test('thermostat-wars subtitles are strictly ordered, non-overlapping, and readable', () => {
  assert.ok(film.lines.length >= 12, 'expected full documentary dialogue');
  for (let i = 0; i < film.lines.length; i++) {
    const line = film.lines[i];
    assert.ok(line.from >= 0 && line.to <= film.seconds, `line ${i} in bounds`);
    assert.ok(line.to > line.from, `line ${i} positive duration`);
    const minDur = 0.6 + line.text.length / 20 + 0.15;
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

test('thermostat-wars modules use browser-safe imports and pure time', () => {
  const filmSrc = readFileSync(new URL('../lib/originals/films/thermostat-wars.mjs', import.meta.url), 'utf8');
  const artSrc = readFileSync(new URL('../lib/originals/films/thermostat-wars-art.mjs', import.meta.url), 'utf8');
  for (const [name, src] of [['thermostat-wars.mjs', filmSrc], ['thermostat-wars-art.mjs', artSrc]]) {
    assert.doesNotMatch(src, /from\s+['"]node:/, `${name} must not import node:*`);
    assert.doesNotMatch(src, /from\s+['"]@napi-rs\/canvas['"]/, `${name} must not import @napi-rs/canvas`);
    assert.doesNotMatch(src, /Math\.random\s*\(/, `${name} must not use Math.random()`);
  }
});

test('thermostat-wars renders deterministically at 320x180', async () => {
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

  for (const t of [1.5, 10.5, 17, 22, 28, 35, 42, 48, 54, 62, 68, 74, 79, 87, 94.5]) {
    const buf = paint(t);
    assert.equal(buf.length, 320 * 180 * 4);
  }

  // Verify strict determinism on bullet-time showstopper and cold open
  for (const t of [3.0, 68.5, 94.2]) {
    const first = paint(t);
    paint(20.0);
    const second = paint(t);
    assert.ok(first.equals(second), `frame at ${t}s must depend only on time`);
  }
});

test('thermostat-wars mixAd produces full audio coverage', () => {
  const mixed = mixAd(film);
  assert.equal(mixed.levels.length, film.seconds);
  const audible = mixed.levels.filter(db => db > -48).length;
  assert.ok(audible >= film.seconds - 2, `expected >= ${film.seconds - 2} audible seconds, got ${audible}`);
  assert.ok(mixed.left.length > 0 && mixed.right.length === mixed.left.length);
});
