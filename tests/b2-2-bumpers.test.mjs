import assert from 'node:assert/strict';
import test from 'node:test';
import {createCanvas} from '@napi-rs/canvas';
import {mixAd} from '../lib/commercials/kit.mjs';
import {castEpisode, defineFilm, makeCine} from '../lib/originals/cine.mjs';
import bigReveal from '../lib/originals/films/bumper-big-reveal.mjs';
import pixelArcade from '../lib/originals/films/bumper-pixel-arcade.mjs';

function sampler(film) {
  const ctx = createCanvas(1280, 720).getContext('2d');
  const k = makeCine(ctx, film, castEpisode(film));
  return (t, x, y, width = 1, height = 1) => {
    k.at(t);
    film.draw(k);
    return [...ctx.getImageData(x, y, width, height).data];
  };
}

for (const [id, film] of [['bumper-big-reveal', bigReveal], ['bumper-pixel-arcade', pixelArcade]]) {
  test(`${id} is a self-contained, scored fictional bumper`, () => {
    assert.equal(film.id, id);
    assert.equal(film.format, 'bumper');
    assert.equal(film.editorial.mode, 'fiction');
    assert.ok(Number.isInteger(film.seconds) && film.seconds >= 5 && film.seconds <= 10);
    assert.throws(() => defineFilm({...film, seconds: 11}), /5 to 10 seconds/);
    assert.deepEqual(film.cast, {});
    assert.deepEqual(film.ads, []);
    assert.deepEqual(film.lines, []);
    const cues = [];
    const music = [];
    film.sound({music: (...args) => music.push(args), q: (...args) => cues.push(args)});
    assert.ok(music.some(([tune]) => tune.melody.length > 0));
    assert.ok(cues.length > 1 && cues.every(([, t]) => t >= 0 && t < film.seconds));
    const {levels} = mixAd(film);
    assert.equal(levels.length, film.seconds);
    assert.ok(levels.every(db => db > -48 && db < 0), levels.join(', '));
  });
}

test('the theater curtain parts to expose the gold marquee', () => {
  const sample = sampler(bigReveal);
  const closed = sample(.2, 635, 225, 10, 30);
  const open = sample(4.5, 635, 225, 10, 30);
  const hasLitBulb = pixels => pixels.some((v, i) => i % 4 === 1 && v > 200);
  assert.equal(hasLitBulb(closed), false);
  assert.equal(hasLitBulb(open), true);
  assert.deepEqual(sample(.2, 635, 225, 10, 30), closed);
});

test('arcade sprites assemble the letters in sequence and hold the station lockup', () => {
  const sample = sampler(pixelArcade);
  const first = [128, 248, 206, 255];
  const last = [255, 171, 131, 255];
  assert.notDeepEqual(sample(0, 300, 280), first);
  assert.deepEqual(sample(2, 300, 280), first);
  assert.notDeepEqual(sample(2, 900, 280), last);
  assert.deepEqual(sample(7.75, 300, 280), first);
  assert.deepEqual(sample(7.75, 900, 280), last);
});
