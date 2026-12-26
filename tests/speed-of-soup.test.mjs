import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,mixAd} from '../lib/commercials/kit.mjs';
import {makeCine} from '../lib/originals/cine.mjs';
import {setCanvasFactory} from '../lib/commercials/canvas.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';
import film from '../lib/originals/films/speed-of-soup.mjs';

globalThis.Path2D??=Path2D;
setCanvasFactory(createCanvas);

test('speed-of-soup metadata, cast and browser safety',()=>{
  assert.equal(film.id,'speed-of-soup');
  assert.equal(film.title,'THE SPEED OF SOUP');
  assert.equal(film.tagline,'Three stars. Zero seconds to spare.');
  assert.equal(film.seconds,96);
  assert.ok(film.cast.m&&film.cast.k&&film.cast.c,'has Matthew, Kyle and Critic');
  for(const rel of ['../lib/originals/films/speed-of-soup.mjs','../lib/originals/films/speed-of-soup-art.mjs']){
    const src=readFileSync(new URL(rel,import.meta.url),'utf8');
    assert.ok(!/@napi-rs\/canvas/.test(src),`${rel} must not import @napi-rs/canvas`);
    assert.ok(!/['"]node:/.test(src),`${rel} must not import node:* modules`);
  }
});

test('speed-of-soup subtitles do not overlap and meet reading speed',()=>{
  assert.ok(film.lines.length>=15,'has full dialogue script');
  for(let i=0;i<film.lines.length;i++){
    const l=film.lines[i];
    const dur=l.to-l.from;
    const minDur=.6+l.text.length/20+.15;
    assert.ok(dur>=minDur-1e-6,`Line "${l.text}" lasts ${dur.toFixed(2)}s, needs >= ${minDur.toFixed(2)}s`);
    assert.ok(l.from>=0&&l.to<=film.seconds,`Line "${l.text}" stays within 0..${film.seconds}s`);
    if(i>0){
      const prev=film.lines[i-1];
      assert.ok(l.from>=prev.to,`Line ${i} overlaps previous line at ${l.from}s < ${prev.to}s`);
    }
  }
});

test('speed-of-soup renders deterministically at 320x180 and has full audio coverage',async()=>{
  const episode=castEpisode(film);
  await prepareRenderCast(episode);
  const paint=t=>{
    const canvas=createCanvas(320,180);
    const ctx=canvas.getContext('2d');
    ctx.scale(.25,.25);
    const k=makeCine(ctx,film,episode);
    k.at(t);
    film.draw(k);
    k.captions();
    return Buffer.from(ctx.getImageData(0,0,320,180).data.buffer);
  };
  for(const t of [1,5,13,20,25,35,41,46,52,60,68,74,79,84,90,94.5]){
    const buf=paint(t);
    assert.equal(buf.length,320*180*4);
  }
  const sampleT=61.5;
  const first=paint(sampleT);
  paint(12.5);
  assert.ok(first.equals(paint(sampleT)),'frame must depend only on k.t');

  const {levels}=mixAd(film);
  assert.equal(levels.length,film.seconds);
  const audible=levels.filter(d=>d>-48).length;
  assert.ok(audible>=film.seconds-1,`expected >= ${film.seconds-1} audible seconds, got ${audible}`);
});
