import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,mixAd} from '../lib/commercials/kit.mjs';
import {makeCine} from '../lib/originals/cine.mjs';
import {setCanvasFactory} from '../lib/commercials/canvas.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';
import film from '../lib/originals/films/quiet-car.mjs';

globalThis.Path2D??=Path2D;
setCanvasFactory(createCanvas);

test('quiet-car metadata, cast and browser-safe modules',()=>{
  assert.equal(film.id,'quiet-car');
  assert.equal(film.title,'THE QUIET CAR');
  assert.equal(film.tagline,'Speak softly. Do not open the mint.');
  assert.equal(film.seconds,96);
  assert.deepEqual(Object.keys(film.cast).sort(),['i','k','m']);
  assert.equal(film.cast.m.name,'Matthew');
  assert.equal(film.cast.k.name,'Kyle');
  assert.equal(film.cast.i.name,'Inspector Bex');

  for(const rel of ['../lib/originals/films/quiet-car.mjs','../lib/originals/films/quiet-car-art.mjs']){
    const src=readFileSync(new URL(rel,import.meta.url),'utf8');
    assert.ok(!src.includes('@napi-rs/canvas'),`${rel} must not import @napi-rs/canvas`);
    assert.ok(!/from\s+['"]node:/.test(src),`${rel} must not import node:*`);
  }
});

test('quiet-car subtitles are ordered, non-overlapping and meet reading speed',()=>{
  assert.ok(film.lines.length>=20,'should have rich dialogue coverage');
  for(let idx=0;idx<film.lines.length;idx++){
    const l=film.lines[idx];
    assert.ok(l.from>=0&&l.to<=film.seconds,`line ${idx} within bounds`);
    const need=0.6+l.text.length/20+0.15;
    assert.ok(l.to-l.from>=need-1e-6,`line "${l.text}" lasts ${(l.to-l.from).toFixed(2)}s, needs ${need.toFixed(2)}s`);
    if(idx>0){
      const prev=film.lines[idx-1];
      assert.ok(l.from>=prev.to,`line ${idx} (${l.from}s) overlaps previous (${prev.to}s)`);
    }
  }
});

test('quiet-car renders deterministically at 320x180 and has full audio coverage',async()=>{
  const episode=castEpisode(film);
  await prepareRenderCast(episode);
  const paint=t=>{
    const canvas=createCanvas(320,180);
    const ctx=canvas.getContext('2d');
    ctx.scale(0.25,0.25);
    const k=makeCine(ctx,film,episode);
    k.at(t);
    film.draw(k);
    k.captions();
    return Buffer.from(ctx.getImageData(0,0,320,180).data.buffer);
  };

  for(let t=0;t<film.seconds;t+=4){
    const buf=paint(t);
    assert.equal(buf.length,320*180*4);
  }
  const sampleT=68.5;
  const first=paint(sampleT);
  paint(12.5);
  const second=paint(sampleT);
  assert.ok(first.equals(second),'frame rendering must depend only on k.t');

  const {levels}=mixAd(film);
  assert.equal(levels.length,film.seconds);
  const audible=levels.filter(d=>d>-45).length;
  assert.ok(audible>=film.seconds-2,`expected almost all seconds audible, got ${audible}/${film.seconds}`);
});
