import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,mixAd} from '../lib/commercials/kit.mjs';
import {setCanvasFactory} from '../lib/commercials/canvas.mjs';
import {makeCine} from '../lib/originals/cine.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';

globalThis.Path2D??=Path2D;
setCanvasFactory(createCanvas);

const filmUrl=new URL('../lib/originals/films/parallel-park-99.mjs',import.meta.url);
const artUrl=new URL('../lib/originals/films/parallel-park-99-art.mjs',import.meta.url);

test('parallel-park-99 metadata, subtitles and browser safety',async()=>{
  const {default:film}=await import(filmUrl);
  assert.equal(film.id,'parallel-park-99');
  assert.equal(film.title,"PARALLEL PARK '99");
  assert.equal(film.tagline,'Four centimetres of clearance. Zero spatial awareness.');
  assert.equal(film.seconds,98);
  assert.ok(film.cast.m&&film.cast.k&&film.cast.j,'cast includes m, k, j');
  assert.ok(film.lines.length>=15,'has substantial subtitle script');

  for(let i=0;i<film.lines.length;i++){
    const l=film.lines[i];
    const minDur=0.6+l.text.length/20+0.15;
    assert.ok(l.to-l.from>=minDur-1e-6,`line "${l.text}" lasts ${(l.to-l.from).toFixed(2)}s, needs >= ${minDur.toFixed(2)}s`);
    assert.ok(l.from>=0&&l.to<=film.seconds,`line "${l.text}" fits within 0..${film.seconds}s`);
    if(i>0){
      assert.ok(l.from>=film.lines[i-1].to-1e-6,`lines ${i-1} and ${i} must not overlap`);
    }
  }

  for(const url of [filmUrl,artUrl]){
    const src=readFileSync(url,'utf8');
    assert.doesNotMatch(src,/from\s+['"]@napi-rs\/canvas['"]/,`${url.pathname} must not import @napi-rs/canvas`);
    assert.doesNotMatch(src,/from\s+['"]node:/,`${url.pathname} must not import node:*`);
  }
});

test('parallel-park-99 renders deterministically at 320x180 and mixes audio',async()=>{
  const {default:film}=await import(filmUrl);
  const episode=castEpisode(film);
  await prepareRenderCast(episode);

  const paint=t=>{
    const canvas=createCanvas(320,180),ctx=canvas.getContext('2d');
    ctx.setTransform(.25,0,0,.25,0,0);
    ctx.fillStyle='#000';
    ctx.fillRect(0,0,1280,720);
    const k=makeCine(ctx,film,episode);
    k.at(t);
    k.captionStyle=null;
    film.draw(k);
    k.captions();
    return Buffer.from(ctx.getImageData(0,0,320,180).data.buffer);
  };

  for(let t=0;t<film.seconds;t+=4)paint(t);
  for(const sample of [12.5,39.2,71.0]){
    const first=paint(sample);
    paint(2.0);
    assert.ok(first.equals(paint(sample)),`frame at ${sample}s must be deterministic`);
  }

  const {levels}=mixAd(film);
  assert.equal(levels.length,film.seconds);
  const audible=levels.filter(d=>d>-48).length;
  assert.ok(audible>=film.seconds-2,`expected almost all seconds audible, got ${audible}/${film.seconds}`);
});
