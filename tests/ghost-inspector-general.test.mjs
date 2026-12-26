import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,makeCine} from '../lib/originals/cine.mjs';
import {mixAd} from '../lib/commercials/kit.mjs';
import film from '../lib/originals/films/ghost-inspector-general.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';

globalThis.Path2D??=Path2D;

test('Ghost Inspector General draws a deterministic, captioned 150-second film',async()=>{
  assert.equal(film.id,'ghost-inspector-general');
  assert.equal(film.title,'GHOST INSPECTOR GENERAL');
  assert.equal(film.seconds,150);
  assert.equal(film.editorial.mode,'fiction');
  const episode=castEpisode(film);
  await prepareRenderCast(episode);
  const ctx=createCanvas(320,180).getContext('2d');
  ctx.scale(.25,.25);
  const k=makeCine(ctx,film,episode);
  const paint=(t,{captions=true}={})=>{
    ctx.clearRect(0,0,1280,720);
    k.at(t);
    k.captionStyle=null;
    film.draw(k);
    if(captions)k.captions();
    return Buffer.from(ctx.getImageData(0,0,320,180).data);
  };
  for(let t=0;t<film.seconds;t+=1.5)paint(t);
  const reveal=paint(47.6),impact=paint(92.35);
  assert.ok(!reveal.equals(impact),'distinct shots must not produce the same frame');
  paint(145);
  assert.deepEqual(paint(47.6),reveal,'a frame must depend only on its time');
  assert.deepEqual(paint(92.35),impact);
  assert.deepEqual(paint(145),paint(145,{captions:false}),'no caption between lines');
  assert.ok(!paint(53).equals(paint(53,{captions:false})),'the apparition has a readable caption');
  assert.throws(()=>k.actor('unregistered',640,700),/not in this ad's cast/);
});

test('Ghost Inspector General has a mostly audible music and effects track',()=>{
  const {levels}=mixAd(film);
  assert.equal(levels.length,film.seconds);
  assert.ok(levels.filter(d=>d>-40).length>=film.seconds-2,'mostly audible');
});

test('Matthew flinches only once the chandelier hits',()=>{
  const ctx=createCanvas(320,180).getContext('2d');
  ctx.scale(.25,.25);
  const k=makeCine(ctx,film,castEpisode(film));
  let matthew;
  k.actor=(id,x,y,scale,{motion,from})=>{if(id==='m')matthew={motion,from}};
  const gestureAt=time=>{
    matthew=undefined;
    k.at(time);
    film.draw(k);
    return matthew;
  };
  assert.equal(gestureAt(92.34).motion,'hold-low');
  assert.deepEqual(gestureAt(92.35),{motion:'surprised',from:92.35});
  assert.deepEqual(gestureAt(92.85),{motion:'surprised',from:92.35});
  assert.equal(gestureAt(96).motion,'hold-low');
});
