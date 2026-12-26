import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import mops from '../lib/commercials/ads/ad-sir-mops-a-lot.mjs';
import nap from '../lib/commercials/ads/ad-nap-pod-9000.mjs';
import {castEpisode,chip,makeKit,mixAd} from '../lib/commercials/kit.mjs';
import {setCanvasFactory} from '../lib/commercials/canvas.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';

globalThis.Path2D??=Path2D;
setCanvasFactory(createCanvas);

for(const [ad,id,times,punchline] of [
  [mops,'ad-sir-mops-a-lot',[.8,3.5,6.5,9,12],'Call him “Your Dryness.”'],
  [nap,'ad-nap-pod-9000',[.8,4.8,8.5,10,13],'You’re not out. You’re buffering.']
])test(`${id} draws its joke and disclosure, and plays a deterministic score`,async()=>{
  assert.equal(ad.id,id);
  assert.equal(ad.seconds,15);
  assert.equal(ad.editorial.mode,'fiction');
  const episode=castEpisode(ad);
  await prepareRenderCast(episode);
  assert.deepEqual(episode.lines,[],'no spoken dialogue');
  assert.deepEqual(episode.rigs,[],'no external rig assets needed');

  const canvas=createCanvas(320,180),ctx=canvas.getContext('2d');
  const text=[];
  const k=makeKit(ctx,ad,episode);
  const drawText=k.text;
  k.text=(copy,...args)=>{
    text.push(copy);
    return drawText(copy,...args);
  };
  const paint=t=>{
    text.length=0;
    ctx.resetTransform();
    ctx.clearRect(0,0,320,180);
    ctx.scale(.25,.25);
    k.at(t);
    ad.draw(k);
    chip(k);
    return Buffer.from(ctx.getImageData(0,0,320,180).data.buffer);
  };
  assert.doesNotThrow(()=>paint(0));
  assert.doesNotThrow(()=>paint(ad.seconds-.01));
  const frames=times.map(paint);
  for(let i=1;i<frames.length;i++)assert.notDeepEqual(frames[i],frames[i-1],'beats change the image');
  assert.ok(text.includes(punchline));
  assert.ok(text.includes('RizzTV · FAKE AD · NOT A REAL PRODUCT'));
  assert.deepEqual(paint(times[1]),frames[1],'seeking does not change the frame');

  const {left,right,levels}=mixAd(ad);
  assert.equal(levels.length,ad.seconds);
  assert.ok(levels.every(d=>d>-40),'sound is present in every second');
  assert.ok(left.every(v=>Number.isFinite(v)&&Math.abs(v)<1));
  assert.ok(right.every(v=>Number.isFinite(v)&&Math.abs(v)<1));
  assert.deepEqual(mixAd(ad).left,left);
});
