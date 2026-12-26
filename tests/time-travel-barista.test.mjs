import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas, Path2D} from '@napi-rs/canvas';
import {mixAd} from '../lib/commercials/kit.mjs';
import {castEpisode, makeCine} from '../lib/originals/cine.mjs';
import film from '../lib/originals/films/time-travel-barista.mjs';

globalThis.Path2D ??= Path2D;

test('Decaf Paradox is a captioned Original with three distinct oat milk orders', () => {
  assert.equal(film.id, 'time-travel-barista');
  assert.equal(film.title, 'Decaf Paradox');
  assert.ok(film.seconds >= 120 && film.seconds <= 150);
  assert.equal(film.editorial.mode, 'fiction');
  let end = 0;
  for (const {from, to, who, text} of film.lines) {
    assert.ok(who === null || film.cast[who]?.rig, String(who));
    assert.ok(from >= end && to <= film.seconds, text);
    assert.ok(to - from >= .6 + text.length / 20, text);
    end = to;
  }
  assert.deepEqual(film.lines.filter(({text}) => /oat milk/i.test(text)).slice(0, 3).map(({who}) => who),
    ['fen', 'quill', 'plumb']);
});

test('frame seeking is deterministic and the fiction label survives the title, silent beats and stinger', () => {
  const canvas = createCanvas(320, 180);
  const ctx = canvas.getContext('2d');
  let text;
  const k = makeCine(ctx, film, castEpisode(film), {log: entry => text.push(entry.text)});
  function frame(t) {
    text = [];
    k.at(t);
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.scale(.25, .25);
    film.draw(k);
    k.captions();
    assert.ok(text.includes('FICTION · SYNTHETIC'), `missing disclosure at ${t}s`);
    return canvas.toBuffer('image/png');
  }

  const freeze = frame(76);
  assert.ok(!text.includes(film.lines[10].text));
  for (const t of [0, 9.6, 14.5, 28, 44, 48.8, 62, 86, 93, 98, 103, 112, 118, film.seconds]) {
    assert.notDeepEqual(frame(t), freeze, `unexpected repeat at ${t}s`);
  }
  assert.deepEqual(frame(76), freeze);
  frame(118);
  assert.ok(text.includes(film.lines.at(-1).text));
});

test('library score and cues mix through the full running time without silence or clipping', () => {
  const {levels, left, right} = mixAd(film);
  assert.equal(levels.length, film.seconds);
  assert.ok(levels.every(db => db >= -48));
  for (const channel of [left, right]) {
    assert.ok(channel.every(sample => Number.isFinite(sample) && Math.abs(sample) < 1));
  }
});
