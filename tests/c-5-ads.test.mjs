import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,makeKit,mixAd} from '../lib/commercials/kit.mjs';
import {setCanvasFactory} from '../lib/commercials/canvas.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';

globalThis.Path2D??=Path2D;
setCanvasFactory(createCanvas);

const spots=[
  {id:'ad-tumbletown-insurance',seconds:30,title:'Tumbletown Insurance',copy:['Slipped on a banana?','that was driving?','NOT COVERED','TUMBLETOWN','Signs fall all the time.']},
  {id:'ad-spud-buds-earbuds',seconds:15,title:'SpudBuds',copy:['EARBUDS.','ACTIVE NOISE BLOCKING','(IT IS A POTATO)','SpudBuds','REMOVE BEFORE SPRING.']}
];

for(const spot of spots)test(`${spot.id} shows its copy clear of the disclosure, repeats exactly and stays audible`,async()=>{
  const {default:ad}=await import(`../lib/commercials/ads/${spot.id}.mjs`);
  assert.deepEqual([ad.id,ad.title,ad.seconds],[spot.id,spot.title,spot.seconds]);
  assert.ok(ad.tagline);
  const episode=castEpisode(ad);await prepareRenderCast(episode);
  const seen=new Set(),underChip=new Set();
  const paint=t=>{
    const canvas=createCanvas(320,180),ctx=canvas.getContext('2d');ctx.scale(.25,.25);
    const k=makeKit(ctx,ad,episode,{log:e=>{
      if(e.alpha<.55)return;
      seen.add(e.text);
      // Logged positions are device pixels of the quarter-size canvas.
      if(e.x1*4<308&&e.x2*4>16&&e.y*4>12&&(e.y-e.size*.7)*4<40)underChip.add(e.text);
    }});
    k.at(t);ad.draw(k);return Buffer.from(ctx.getImageData(0,0,320,180).data.buffer);
  };
  for(let t=0;t<ad.seconds;t+=.5)paint(t);
  for(const line of spot.copy)assert.ok([...seen].some(text=>text.includes(line)),`missing "${line}"`);
  assert.deepEqual([...underChip],[],'text under the fake-ad chip');
  for(const t of [ad.seconds*.25,ad.seconds*.55,ad.seconds-.5]){
    const first=paint(t);paint(1);assert.ok(first.equals(paint(t)),`frame at ${t}s must depend only on its time`);
  }
  const {levels}=mixAd(ad);assert.equal(levels.length,ad.seconds);assert.ok(levels.every(d=>d>-40),'audible throughout');
});
