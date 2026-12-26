import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,mixAd} from '../lib/commercials/kit.mjs';
import {setCanvasFactory} from '../lib/commercials/canvas.mjs';
import {makeCine} from '../lib/originals/cine.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';
import film from '../lib/originals/films/hoa-space-station.mjs';
import * as hoaArt from '../lib/originals/films/hoa-space-station-art.mjs';

globalThis.Path2D??=Path2D;
setCanvasFactory(createCanvas);

test('hoa-space-station metadata and subtitle timing are valid and non-overlapping',()=>{
  assert.equal(film.id,'hoa-space-station');
  assert.equal(film.seconds,165);
  assert.ok(film.title.includes('ORBITAL HOA'));
  assert.ok(film.tagline.length>10);
  assert.ok(film.lines.length>=25,'expected a full 165s sitcom script');

  for(let i=0;i<film.lines.length;i++){
    const l=film.lines[i];
    assert.ok(l.from>=0&&l.to<=film.seconds,`line ${i} out of bounds: ${l.from}-${l.to}`);
    assert.ok(l.to>l.from,`line ${i} must have positive duration`);
    assert.ok(l.who===null||Boolean(film.cast[l.who]),`unknown speaker "${l.who}"`);
    const need=.6+l.text.length/20;
    assert.ok(l.to-l.from>=need-.05,`line "${l.text}" lasts ${(l.to-l.from).toFixed(2)}s, needs ${need.toFixed(2)}s`);
    const next=film.lines[i+1];
    if(next)assert.ok(next.from>=l.to-.001,`lines ${i} and ${i+1} overlap at ${next.from}s`);
  }
});

test('hoa-space-station renders deterministically across all acts',async()=>{
  const episode=castEpisode(film);
  await prepareRenderCast(episode);
  const paint=t=>{
    const canvas=createCanvas(320,180);
    const ctx=canvas.getContext('2d');
    ctx.scale(.25,.25);
    const k=makeCine(ctx,film,episode);
    k.at(t);
    k.captionStyle=null;
    film.draw(k);
    k.captions();
    return Buffer.from(ctx.getImageData(0,0,320,180).data.buffer);
  };

  for(const t of [1.5,7.0,14.0,20.0,34.0,44.0,50.0,65.0,82.0,92.0,103.0,111.0,120.0,128.0,139.0,151.0,158.0,162.5]){
    const buf=paint(t);
    assert.equal(buf.length,320*180*4);
  }

  const probe=139.0;
  const first=paint(probe);
  paint(20.0);
  const second=paint(probe);
  assert.ok(first.equals(second),'frame output must depend purely on timestamp k.t');
});

test('hoa-space-station has continuous audio through 165.0s with no silent tail',()=>{
  const {left,right,levels}=mixAd(film);
  assert.equal(left.length,right.length);
  assert.equal(levels.length,film.seconds);
  for(let sec=0;sec<levels.length;sec++){
    assert.ok(levels[sec]>-48,`unexpected silence (${levels[sec]} dB) at ${sec}s`);
  }
});

test('hoa-space-station-art exports draw cleanly',async()=>{
  const episode=castEpisode(film);
  const canvas=createCanvas(320,180);
  const ctx=canvas.getContext('2d');
  ctx.scale(.25,.25);
  const k=makeCine(ctx,film,episode);
  k.at(12.0);
  hoaArt.starfield(k,{count:20});
  hoaArt.suburbiaStation(k,640,360);
  hoaArt.hoaClipboard(k,300,300,{stamped:true});
  hoaArt.laserTapeMeasure(k,100,100,400,200);
  hoaArt.citationSlip(k,640,300,{at:0});
  hoaArt.zeroGFlamingo(k,500,300);
  hoaArt.escapePod(k,600,400,{boot:true});
  hoaArt.moonLawn(k,640,560);
  hoaArt.solarArray(k,640,240);
  hoaArt.asteroidRock(k,700,320,100,{cited:true,reversing:true});
  hoaArt.orbitalHud(k,{alert:true,countdown:'00:30'});
  hoaArt.form12B(k,640,360,{stamped:true});
  assert.ok(true);
});
