import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas, Path2D} from '@napi-rs/canvas';
import film from '../lib/originals/films/underwater-cooking-show.mjs';
import {castEpisode, makeCine} from '../lib/originals/cine.mjs';
import {mixAd} from '../lib/commercials/kit.mjs';

globalThis.Path2D ??= Path2D;

test('Abyssal Bake-Off is a captioned 120–150 second fiction Original', () => {
  assert.equal(film.id, 'underwater-cooking-show');
  assert.equal(film.title, 'Abyssal Bake-Off');
  assert.equal(film.editorial.mode, 'fiction');
  assert.ok(film.seconds >= 120 && film.seconds <= 150);
  assert.deepEqual(film.ads, []);
  assert.deepEqual(castEpisode(film).cast, ['Matthew', 'Kyle']);
  const speakers = new Set(['m', 'k', 'PINCER', 'INKWELL', 'TRENCH']);
  let end = 0;
  for (const line of film.lines) {
    assert.ok(speakers.has(line.who), line.who);
    assert.ok(line.from >= end && line.to <= film.seconds, line.text);
    assert.ok(line.to - line.from >= .6 + line.text.length / 20, line.text);
    end = line.to;
  }
  assert.deepEqual(new Set(film.lines.map(line => line.who)), speakers);
});

test('the 10,000-foot contest, frozen handoff and finale paint out of order with disclosure', () => {
  const canvas = createCanvas(1280, 720);
  const ctx = canvas.getContext('2d');
  const captions = [];
  const k = makeCine(ctx, film, castEpisode(film), {log: entry => captions.push(entry.text)});
  const frame = t => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    captions.length = 0;
    k.at(t);
    film.draw(k);
    k.captions();
    assert.ok(captions.includes('FICTION · SYNTHETIC'), `undisclosed frame at ${t}`);
    return canvas.data();
  };

  frame(2);
  assert.ok(captions.includes('10,000 FT BELOW'));
  const frozen = frame(80.8);
  assert.ok(captions.includes('ONE SERVING'));
  assert.ok(!captions.includes('I caught it! Somebody take my ninth arm.'));
  const caught = frame(88);
  assert.ok(captions.includes('I caught it! Somebody take my ninth arm.'));
  assert.notDeepEqual(caught, frozen);
  frame(102);
  assert.ok(captions.includes('+1 cm'));
  frame(131.95);
  assert.ok(captions.includes('Can a meringue survive low tide?'));
  assert.deepEqual(frame(80.8), frozen);
});

test('the airborne ramekin keeps its screen-space pose across both freeze cuts', () => {
  const ctx = createCanvas(1280, 720).getContext('2d');
  const k = makeCine(ctx, film, castEpisode(film));
  const poly = k.poly;
  let ramekin;
  k.poly = (points, fill, opts) => {
    if (fill === '#c5e5df') {
      const {a, b, c, d, e, f} = k.ctx.getTransform();
      ramekin = [a, b, c, d, e, f];
    }
    poly(points, fill, opts);
  };
  const pose = t => {
    ramekin = undefined;
    k.at(t);
    film.draw(k);
    assert.ok(ramekin, `no airborne ramekin at ${t}s`);
    return ramekin;
  };

  for (const cut of [79, 85]) {
    const before = pose(cut - .00001);
    const after = pose(cut);
    assert.ok(before.every((v, i) => Math.abs(v - after[i]) < .05),
      `ramekin jumps at ${cut}s: ${before} → ${after}`);
  }
});

test('the score and underwater bed cover the full runtime without silence', () => {
  const {levels} = mixAd(film);
  assert.equal(levels.length, film.seconds);
  assert.ok(levels.every(db => db >= -48), levels.join(' '));
});
