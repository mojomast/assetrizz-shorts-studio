import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas, Path2D} from '@napi-rs/canvas';
import {castEpisode, makeCine} from '../lib/originals/cine.mjs';
import {mixAd} from '../lib/commercials/kit.mjs';
import film from '../lib/originals/films/suburban-kaiju-hoa.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';

globalThis.Path2D ??= Path2D;

test('Kaiju HOA is disclosed fiction with a readable, silent caption track', () => {
  assert.equal(film.id, 'suburban-kaiju-hoa');
  assert.equal(film.title, 'Kaiju HOA');
  assert.ok(film.seconds >= 120 && film.seconds <= 150);
  assert.equal(film.editorial.mode, 'fiction');
  assert.equal(film.voiceEnabled, false);
  assert.ok(film.lines.length > 0);
  let end = 0;
  for (const {from, to, who, text} of film.lines) {
    assert.ok(from >= end && to > from && to <= film.seconds, text);
    assert.ok(Object.hasOwn(film.cast, who), who);
    assert.ok(text.length / (to - from) <= 15, text);
    end = to;
  }
});

test('Kaiju HOA draws reproducibly across cuts, with and without captions', async () => {
  const episode = castEpisode(film);
  await prepareRenderCast(episode);
  const canvas = createCanvas(320, 180);
  const ctx = canvas.getContext('2d');
  const visible = [];
  const k = makeCine(ctx, film, episode, {log:({text, alpha})=>{
    if (alpha >= .55) visible.push(text);
  }});
  const paint = t => {
    ctx.setTransform(.25, 0, 0, .25, 0, 0);
    ctx.clearRect(0, 0, k.W, k.H);
    visible.length = 0;
    k.at(t);
    film.draw(k);
    k.captions();
    assert.ok(visible.includes('FICTION · SYNTHETIC'), `Disclosure missing at ${t}s`);
    return Buffer.from(ctx.getImageData(0, 0, 320, 180).data);
  };
  const first = paint(74);
  for (let t = 0; t < film.seconds; t += 2.5) paint(t);
  assert.deepEqual(paint(74), first);
  paint(45);
  assert.ok(visible.includes('The lawn is eating the pull cord.'));
  paint(46.5);
  assert.ok(!visible.includes('The lawn is eating the pull cord.'));

  const flooded = paint(126.95);
  const pixel = (frame,x,y) => frame.subarray((y*canvas.width+x)*4,(y*canvas.width+x+1)*4);
  const water = pixel(flooded,100,134);
  assert.deepEqual(pixel(paint(127),100,134),water,'The iris starts on the flooded shot');
  const closing = paint(127.77);
  assert.deepEqual(pixel(closing,100,134),water,'Water stays visible inside the iris');
  assert.notDeepEqual(pixel(closing,250,134),pixel(flooded,250,134),'The iris covers the rest of the frame');
  paint(129.4);
  assert.ok(visible.includes('Next meeting: at low tide.'));
});

test('Kaiju HOA has an audible score and effects through the end card', () => {
  const {levels} = mixAd(film);
  assert.equal(levels.length, film.seconds);
  assert.ok(levels.every(d => d >= -48), 'The ambience should carry the score breaks');
});
