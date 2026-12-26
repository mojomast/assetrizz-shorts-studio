import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas, Path2D} from '@napi-rs/canvas';
import {castEpisode, makeCine} from '../lib/originals/cine.mjs';
import {catalog} from '../lib/sound-library.mjs';
import film from '../lib/originals/films/midnight-laundromat-detective.mjs';

globalThis.Path2D ??= Path2D;

test('Spin Cycle Noir is a captioned fiction Original with a readable, non-overlapping line clock', () => {
  assert.equal(film.id, 'midnight-laundromat-detective');
  assert.equal(film.title, 'Spin Cycle Noir');
  assert.equal(film.editorial.mode, 'fiction');
  assert.ok(film.seconds >= 120 && film.seconds <= 150);
  assert.ok(film.lines.length > 0);
  let end = 0;
  for (const {from, to, who, text} of film.lines) {
    assert.ok(from >= end && to <= film.seconds, text);
    assert.ok(text.length > 0 && (text.length / (to - from)) <= 15, text);
    if (who !== null) assert.ok(Object.hasOwn(film.cast, who), who);
    end = to;
  }
});

test('story, replay, reveal and tag frames are deterministic and carry the fiction disclosure', () => {
  const canvas = createCanvas(640, 360);
  const ctx = canvas.getContext('2d');
  const text = [];
  const k = makeCine(ctx, film, castEpisode(film), {log: event => text.push(event.text)});
  function paint(t) {
    ctx.setTransform(.5, 0, 0, .5, 0, 0);
    ctx.clearRect(0, 0, 1280, 720);
    text.length = 0;
    k.captionStyle = null;
    k.at(t);
    film.draw(k);
    k.captions();
    return Buffer.from(canvas.data());
  }

  const opening = paint(1.4);
  assert.ok(text.includes('FICTION · SYNTHETIC'));
  for (const t of [7, 13.4, 18, 23, 29, 33, 38, 42, 45, 49, 52, 58, 63, 69, 74, 80, 82.5,
    87.5, 93, 98, 104, 108, 114, 120, 128, 133, film.seconds - 1 / 24]) {
    const frame = paint(t);
    assert.ok(text.includes('FICTION · SYNTHETIC'), `Missing disclosure at ${t}s`);
    assert.notDeepEqual(frame, opening, `Unexpectedly repeated the opening at ${t}s`);
  }
  paint(82.5);
  const silentText = [...text];
  k.captions();
  assert.deepEqual(text, silentText, 'the portal reveal has no caption');
  assert.deepEqual(paint(1.4), opening);
  for (const t of [-1, film.seconds]) {
    assert.ok(paint(t).every(value => value === 0), `Out-of-range frame at ${t}s should be empty`);
  }
});

function traceFrame(t, method, select) {
  const ctx = createCanvas(320, 180).getContext('2d');
  ctx.scale(.25, .25);
  const k = makeCine(ctx, film, castEpisode(film));
  const samples = [];
  const draw = k[method];
  k[method] = (...args) => {
    if (select(...args)) samples.push(args[0]);
    return draw(...args);
  };
  k.at(t);
  film.draw(k);
  assert.equal(k.t, t);
  return samples;
}

test('the same instant in the security footage has the same drum position at either playback speed', () => {
  const drum = t => traceFrame(t, 'ellipse', (x, y, rx, ry) => rx === 28 && ry === 16);
  const normal = drum(57);
  assert.equal(normal.length, 6);
  const slow = drum(60 + 6 * (.4 - .24) / (.65 - .24));
  assert.equal(slow.length, normal.length);
  assert.ok(slow.every((x, i) => Math.abs(x - normal[i]) < 1e-9));
  assert.deepEqual(drum(59), []);
});

test('the opening sock keeps moving after the dryer stops', () => {
  const sock = t => traceFrame(t, 'layer', ({x, y, sy}) => x > 580 && x < 700 && y > 290 && y <= 366 && sy > 0 && sy <= .45);
  const stopped = sock(2.5);
  const airborne = sock(3.4);
  assert.equal(stopped.length, 1);
  assert.equal(airborne.length, 1);
  assert.ok(airborne[0].y < stopped[0].y);
  assert.notEqual(airborne[0].rot, stopped[0].rot);
  assert.deepEqual(sock(4.4), []);
});

test('the sheet rotates forward, decelerates, and holds as it unrolls', () => {
  const angles = [84, 85, 86, 87, 88, 89, 89.3, 89.7].map(t => {
    const layers = traceFrame(t, 'layer', ({x, y}) => x === 640 && y === 333);
    assert.equal(layers.length, 1);
    return layers[0].rot;
  });
  const steps = angles.slice(1, 6).map((angle, i) => angle - angles[i]);
  assert.ok(steps.every((step, i) => step > 0 && (!i || step < steps[i - 1])));
  assert.equal(angles[6], angles[7]);
});

test('score and effects resolve and stay on the film clock', () => {
  const recipes = new Set(catalog().map(({id}) => id));
  const music = [];
  const effects = new Set();
  function span(from, to) {
    assert.ok(from >= 0 && from < to && to <= film.seconds, `${from}–${to}`);
  }
  film.sound({
    music(tune, {from, to}) {
      assert.ok(tune.bpm > 0);
      span(from, to);
      music.push(tune);
    },
    q(recipe, at, {to} = {}) {
      assert.ok(recipes.has(recipe), recipe);
      assert.ok(at >= 0 && at < film.seconds, at);
      if (to !== undefined) span(at, to);
      effects.add(recipe);
    },
    bed(recipe, from, to) {
      assert.ok(recipes.has(recipe), recipe);
      span(from, to);
    },
  });
  assert.ok(new Set(music).size >= 3);
  assert.ok(effects.has('microwave_ding') && effects.has('fabric_rustle'));
});
