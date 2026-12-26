import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createCanvas, Path2D } from '@napi-rs/canvas';
import { assets } from '../lib/assets/index.mjs';
import { castEpisode, makeCine } from '../lib/originals/cine.mjs';
import film from '../lib/originals/films/elevator-pitch-heist.mjs';
import { catalog } from '../lib/sound-library.mjs';

test('Floor 42 is a standalone fiction Original', () => {
  assert.equal(film.id, 'elevator-pitch-heist');
  assert.equal(film.title, 'FLOOR 42');
  assert.ok(film.tagline.trim());
  assert.ok(film.seconds >= 120 && film.seconds <= 150);
  assert.equal(film.seconds, 132);
  assert.deepEqual(film.ads, []);
  assert.equal(film.editorial.mode, 'fiction');
});

test('the film source has no platform imports or nondeterministic clocks', () => {
  const source = readFileSync(new URL('../lib/originals/films/elevator-pitch-heist.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /@napi-rs\/canvas|node:|Math\.\s*random|Date\.\s*now/);
});

test('Matthew, Kyle, Maude and Ren use distinct published rigs', () => {
  assert.deepEqual(Object.keys(film.cast), ['m', 'k', 'a', 'g']);
  assert.equal(film.cast.m.name, 'Matthew');
  assert.equal(film.cast.k.name, 'Kyle');
  const libraryRigs = new Set(assets.filter(a => a.kind === 'character').map(a => a.rig));
  const bases = new Set();
  for (const { rig } of Object.values(film.cast)) {
    assert.ok(libraryRigs.has(rig), 'rig must resolve to a character asset');
    assert.match(rig.base, /^rigchar_.+/);
    assert.doesNotMatch(JSON.stringify(rig), /0487_petite_sports/);
    bases.add(rig.base);
  }
  assert.equal(bases.size, 4);
});

test('every subtitle has a valid speaker, nonoverlapping bounds and time to read', () => {
  assert.ok(film.lines.length > 0);
  let lastEnd = 0;
  for (const { from, to, who, text } of film.lines) {
    assert.ok(Object.hasOwn(film.cast, who), text);
    assert.ok(text.trim(), 'dialogue must not be blank');
    assert.ok(from >= lastEnd && to > from && to <= film.seconds, text);
    assert.ok(to - from >= 0.6 + text.length / 20, `too fast: ${text}`);
    lastEnd = to;
  }
  assert.equal(film.lines.some(({ from, to }) => from < 125 && to > 120), false, 'credits leave the caption lane clear');
  assert.ok(film.lines.at(-1).from >= 125, 'the tag plays after the credits');
});

test('the score, ambience and effects schedule real assets inside the film clock', () => {
  const tunes = new Set(assets.filter(a => a.kind === 'music').map(a => a.tune));
  const recipes = new Set(catalog().map(a => a.id));
  const music = [], beds = [], effects = [];
  function span(from, to, gain) {
    assert.ok(from >= 0 && to > from && to <= film.seconds);
    assert.ok(gain > 0);
  }
  film.sound({
    seconds: film.seconds,
    music(tune, { from, to, gain }) {
      assert.ok(tunes.has(tune));
      span(from, to, gain);
      music.push(tune);
    },
    bed(recipe, from, to, gain) {
      assert.ok(recipes.has(recipe), recipe);
      span(from, to, gain);
      beds.push([from, to]);
    },
    q(recipe, at, { gain }) {
      assert.ok(recipes.has(recipe), recipe);
      assert.ok(at >= 0 && at < film.seconds && gain > 0, recipe);
      effects.push(recipe);
    },
  });
  assert.ok(new Set(music).size >= 3);
  assert.ok(beds.some(([from, to]) => from === 0 && to === film.seconds));
  assert.ok(new Set(effects).size >= 5);
});

test('the on-screen disclosure is legible across story shots, including after the credits', () => {
  globalThis.Path2D ??= Path2D;
  const ctx = createCanvas(1280, 720).getContext('2d');
  let labels = [];
  const k = makeCine(ctx, film, castEpisode(film), { log: e => labels.push(e) });
  for (const t of [0, 4, 9, 13, 17, 20, 25, 31, 36, 42, 47, 53, 57, 65, 71, 73, 76, 80, 85, 90, 94, 98, 103, 108, 112, 117, 122, 127, 131]) {
    labels = [];
    k.at(t);
    film.draw(k);
    const badges = labels.filter(({ text }) => text === 'FICTION · SYNTHETIC');
    assert.equal(badges.length, 1, `one disclosure at ${t}s`);
    const [badge] = badges;
    assert.ok(badge.x1 >= 980 && badge.x2 <= 1256 && badge.y <= 65, `badge stays top-right at ${t}s`);
    assert.ok(badge.size >= 19 && badge.alpha === 1, `badge is legible at ${t}s`);
    assert.deepEqual([...ctx.getImageData(1010, 36, 1, 1).data], [16, 26, 35, 255], `badge backing was painted at ${t}s`);
  }
});
