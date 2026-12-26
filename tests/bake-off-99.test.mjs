import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {mixAd} from '../lib/commercials/kit.mjs';
import {setCanvasFactory} from '../lib/commercials/canvas.mjs';
import {castEpisode,makeCine} from '../lib/originals/cine.mjs';
import film from '../lib/originals/films/bake-off-99.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';

globalThis.Path2D??=Path2D;
setCanvasFactory(createCanvas);

test('bake-off-99 draws every beat and repeats a replay frame exactly',async()=>{
  assert.equal(film.id,'bake-off-99');
  assert.equal(film.title,"EXTREME BAKE-OFF '99");
  assert.equal(film.seconds,150);
  const episode=castEpisode(film);
  await prepareRenderCast(episode);
  const canvas=createCanvas(320,180),ctx=canvas.getContext('2d');
  let showsDisclosure=false;
  const k=makeCine(ctx,film,episode,{log:entry=>{
    if(entry.text==='FICTION · SYNTHETIC'&&entry.alpha===1)showsDisclosure=true;
  }});
  const paint=t=>{
    ctx.setTransform(.25,0,0,.25,0,0);
    ctx.clearRect(0,0,1280,720);
    k.at(t);
    k.captionStyle=null;
    showsDisclosure=false;
    film.draw(k);
    assert.ok(showsDisclosure,`the frame at ${t}s must show the fiction disclosure`);
    k.captions();
    assert.equal(k.t,t,'a replay must restore the live clock for captions');
    return Buffer.from(ctx.getImageData(0,0,320,180).data);
  };
  for(let t=.5;t<film.seconds;t+=2)paint(t);
  for(const t of [0,4,78,132,149.99])paint(t);
  const replay=paint(80.3);
  assert.ok(!replay.equals(paint(82.3)),'the slow-motion replay must advance');
  const finish=paint(134);
  paint(0);
  assert.deepEqual(paint(80.3),replay,'seeking must not change a replay frame');
  assert.deepEqual(paint(134),finish,'seeking must not change the photo finish');
});

test('bake-off-99 has audible music and effects through the timer finish',()=>{
  const {levels}=mixAd(film);
  assert.equal(levels.length,film.seconds);
  assert.ok(levels.filter(db=>db>-40).length>=film.seconds-8,'mostly audible');
  assert.ok(levels[128]>-30,'the timer rings are audible');
});
