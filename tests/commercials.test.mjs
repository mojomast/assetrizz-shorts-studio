import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,makeKit,mixAd} from '../lib/commercials/kit.mjs';
import {setCanvasFactory} from '../lib/commercials/canvas.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';

globalThis.Path2D??=Path2D;
setCanvasFactory(createCanvas);
const ids=readdirSync(new URL('../lib/commercials/ads',import.meta.url)).map(f=>f.replace('.mjs',''));
for(const id of ids)test(`commercial ${id} draws, sounds and repeats exactly`,async()=>{
  const {default:ad}=await import(`../lib/commercials/ads/${id}.mjs`);
  assert.equal(ad.id,id);assert.ok([15,30].includes(ad.seconds));
  const episode=castEpisode(ad);await prepareRenderCast(episode);
  const paint=t=>{const canvas=createCanvas(320,180),ctx=canvas.getContext('2d');ctx.scale(.25,.25);const k=makeKit(ctx,ad,episode);k.at(t);ad.draw(k);return Buffer.from(ctx.getImageData(0,0,320,180).data.buffer)};
  for(let t=0;t<ad.seconds;t+=1.5)paint(t);
  const t=ad.seconds*.4,first=paint(t);paint(1);assert.ok(first.equals(paint(t)),'a frame must depend only on its time');
  const {levels}=mixAd(ad);assert.equal(levels.length,ad.seconds);assert.ok(levels.filter(d=>d>-40).length>=ad.seconds-2,'mostly audible');
});
