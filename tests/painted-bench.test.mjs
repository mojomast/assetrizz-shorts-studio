import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,mixAd} from '../lib/commercials/kit.mjs';
import {makeCine} from '../lib/originals/cine.mjs';
import {setCanvasFactory} from '../lib/commercials/canvas.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';

globalThis.Path2D??=Path2D;
setCanvasFactory(createCanvas);

const CHAPTERS=[
  'painted-bench-ch01',
  'painted-bench-ch02',
  'painted-bench-ch03',
  'painted-bench-ch04',
  'painted-bench-ch05'
];

test('Court of the Painted Bench totals 600s across 5 chapters',async()=>{
  let total=0;
  for(const id of CHAPTERS){
    const {default:film}=await import(`../lib/originals/films/${id}.mjs`);
    assert.equal(film.id,id);
    assert.equal(film.seconds,120);
    total+=film.seconds;
    // Subtitle ordering & non-overlap check
    for(let i=0;i<film.lines.length;i++){
      const l=film.lines[i];
      assert.ok(l.to>l.from,`${id} line ${i} has invalid span`);
      if(i>0)assert.ok(l.from>=film.lines[i-1].to-0.001,`${id} lines overlap at ${l.from}s`);
    }
    const episode=castEpisode(film);
    await prepareRenderCast(episode);
    const paint=t=>{
      const canvas=createCanvas(320,180),ctx=canvas.getContext('2d');
      ctx.scale(.25,.25);
      const k=makeCine(ctx,film,episode);
      k.at(t);film.draw(k);k.captions();
      return Buffer.from(ctx.getImageData(0,0,320,180).data.buffer);
    };
    for(const t of [0.5,30,60,90,119.5])paint(t);
    const first=paint(42);paint(10);
    assert.ok(first.equals(paint(42)),`${id} frame must be pure function of time`);
    const {levels}=mixAd(film);
    assert.equal(levels.length,120);
    assert.ok(levels.filter(d=>d>-45).length>=110,`${id} soundtrack mostly audible`);
  }
  assert.equal(total,600);
});
