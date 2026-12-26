import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {makeCine,castEpisode} from '../lib/originals/cine.mjs';
import {mixAd} from '../lib/commercials/kit.mjs';
import {setCanvasFactory} from '../lib/commercials/canvas.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';
import film from '../lib/originals/films/antique-road-rage.mjs';

globalThis.Path2D??=Path2D;
setCanvasFactory(createCanvas);

test('film antique-road-rage draws, sounds and repeats exactly',async()=>{
  assert.equal(film.id,'antique-road-rage');assert.equal(film.seconds,150);
  const episode=castEpisode(film);await prepareRenderCast(episode);
  const canvas=createCanvas(320,180),ctx=canvas.getContext('2d'),k=makeCine(ctx,film,episode);
  const paint=t=>{ctx.setTransform(.25,0,0,.25,0,0);ctx.globalAlpha=1;ctx.fillStyle='#000';ctx.fillRect(0,0,1280,720);ctx.save();k.at(t);k.captionStyle=null;film.draw(k);ctx.restore();k.captions();return Buffer.from(ctx.getImageData(0,0,320,180).data)};
  for(let t=0;t<film.seconds;t+=1.5){paint(t);await new Promise(setImmediate)}
  for(const t of [1,9,40,62.5,104,131,148]){const first=paint(t);paint(5);assert.ok(first.equals(paint(t)),`the frame at ${t}s must depend only on its time`)}
  const {levels}=mixAd(film);assert.equal(levels.length,film.seconds);assert.ok(levels.filter(d=>d>-40).length>=film.seconds-2,'mostly audible');
});
