import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createCanvas, Path2D } from '@napi-rs/canvas';
import { castEpisode, mixAd, W, H } from '../lib/commercials/kit.mjs';
import { setCanvasFactory } from '../lib/commercials/canvas.mjs';
import { makeCine, makeKit } from '../lib/originals/cine.mjs';
import { prepareRenderCast } from '../server/rig-assets.mjs';

globalThis.Path2D ??= Path2D;
setCanvasFactory(createCanvas);

const FILM_URL = new URL('../lib/originals/films/range-of-motion.mjs', import.meta.url);
const ART_URL = new URL('../lib/originals/films/range-of-motion-art.mjs', import.meta.url);

const REQUIRED_ART_EXPORTS = [
  'labBench',
  'protractor',
  'spineMonitor',
  'chalkboard',
  'frostedBooth',
  'scienceTitle',
  'chyron',
  'plumbBob',
  'certificate',
];

async function loadFilm() {
  const { default: film } = await import(FILM_URL);
  return film;
}

test('range-of-motion film module exports a valid defineFilm object', async () => {
  const film = await loadFilm();
  assert.equal(film.id, 'range-of-motion');
  assert.equal(typeof film.title, 'string');
  assert.ok(film.title.trim().length > 0, 'film.title must be a non-empty string');
  assert.equal(typeof film.tagline, 'string');
  assert.ok(film.tagline.trim().length > 0, 'film.tagline must be a non-empty string');
  assert.equal(typeof film.seconds, 'number');
  assert.ok(film.seconds >= 60 && film.seconds <= 180, `film.seconds (${film.seconds}) must be between 60 and 180`);
  assert.equal(typeof film.draw, 'function', 'film.draw must be a function');
  assert.equal(typeof film.sound, 'function', 'film.sound must be a function');
  assert.ok(film.cast && typeof film.cast === 'object', 'film.cast must be an object');
  assert.ok(film.cast.m, 'film.cast must include Matthew (m)');
  assert.ok(film.cast.k, 'film.cast must include Kyle (k)');
});

test('range-of-motion subtitle and line contract', async () => {
  const film = await loadFilm();
  assert.ok(Array.isArray(film.lines), 'film.lines must be an array');
  assert.ok(film.lines.length >= 15, `expected at least 15 lines, got ${film.lines.length}`);

  for (let i = 0; i < film.lines.length; i++) {
    const l = film.lines[i];
    assert.equal(typeof l.from, 'number', `line[${i}].from must be a number`);
    assert.equal(typeof l.to, 'number', `line[${i}].to must be a number`);
    assert.ok(l.from >= 0, `line[${i}].from (${l.from}) must be >= 0`);
    assert.ok(l.to > l.from, `line[${i}].to (${l.to}) must be > from (${l.from})`);
    assert.ok(l.to <= film.seconds, `line[${i}].to (${l.to}) must be <= film.seconds (${film.seconds})`);
    assert.equal(typeof l.text, 'string', `line[${i}].text must be a string`);
    assert.ok(l.text.trim().length > 0, `line[${i}].text must be non-empty`);

    if (i > 0) {
      const prev = film.lines[i - 1];
      assert.ok(
        l.from >= prev.to - 0.001,
        `line[${i}] starts at ${l.from}s before previous line ends at ${prev.to}s`,
      );
    }

    const need = 0.6 + l.text.length / 20;
    const dur = l.to - l.from;
    assert.ok(
      dur >= need - 0.05,
      `line[${i}] "${l.text}" lasts ${dur.toFixed(2)}s but needs at least ${(need - 0.05).toFixed(2)}s`,
    );
  }
});

test('range-of-motion-art exports all required drawing helpers', async () => {
  const art = await import(ART_URL);
  for (const name of REQUIRED_ART_EXPORTS) {
    assert.equal(typeof art[name], 'function', `expected art module to export function ${name}`);
  }
});

test('range-of-motion modules are browser-safe (no @napi-rs/canvas or node: imports)', () => {
  for (const [label, url] of [
    ['range-of-motion.mjs', FILM_URL],
    ['range-of-motion-art.mjs', ART_URL],
  ]) {
    const src = readFileSync(url, 'utf8');
    assert.doesNotMatch(src, /@napi-rs\/canvas/, `${label} must not import @napi-rs/canvas`);
    assert.doesNotMatch(src, /['"]node:[a-z0-9/_-]+['"]/i, `${label} must not import node: modules`);
  }
});

test('range-of-motion renders cleanly across sampled timestamps and is deterministic', async () => {
  const film = await loadFilm();
  const episode = castEpisode(film);
  await prepareRenderCast(episode);

  const ads = {};
  for (const id of film.ads ?? []) {
    const ad = (await import(`../lib/commercials/ads/${id}.mjs`)).default;
    const ep = castEpisode(ad);
    await prepareRenderCast(ep);
    ads[id] = { ad, kit: makeKit(createCanvas(2, 2).getContext('2d'), ad, ep) };
  }

  const paint = (t) => {
    const canvas = createCanvas(320, 180);
    const ctx = canvas.getContext('2d');
    ctx.scale(0.25, 0.25);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    const k = makeCine(ctx, film, episode, { ads });
    ctx.save();
    k.at(t);
    k.captionStyle = null;
    film.draw(k);
    ctx.restore();
    k.captions();
    return Buffer.from(ctx.getImageData(0, 0, 320, 180).data.buffer);
  };

  const samples = [0];
  for (let t = 5; t < film.seconds; t += 5) samples.push(t);
  samples.push(Math.max(0, film.seconds - 0.1));

  for (const t of samples) {
    const buf = paint(t);
    assert.equal(buf.length, 320 * 180 * 4, `expected RGBA buffer at t=${t}`);
  }

  const t = film.seconds * 0.4;
  const first = paint(t);
  paint(Math.min(1, film.seconds * 0.1));
  assert.ok(first.equals(paint(t)), 'a frame must depend only on its time');
});

test('range-of-motion sound mix covers the film and is mostly audible', async () => {
  const film = await loadFilm();
  const { levels } = mixAd(film);
  assert.equal(levels.length, film.seconds);
  const audible = levels.filter((d) => d > -48).length;
  assert.ok(
    audible >= film.seconds - 5,
    `expected at least ${film.seconds - 5} audible seconds (> -48 dB), got ${audible}`,
  );
});
