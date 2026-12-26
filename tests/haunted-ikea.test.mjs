import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,mixAd,W,H} from '../lib/commercials/kit.mjs';
import {makeCine} from '../lib/originals/cine.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';
import film from '../lib/originals/films/haunted-ikea.mjs';

globalThis.Path2D??=Path2D;

test('haunted-ikea metadata, duration and subtitle timing',()=>{
  assert.equal(film.id,'haunted-ikea');
  assert.equal(film.title,'FLAT-PACK PHANTOM');
  assert.equal(film.seconds,165);
  assert.ok(Array.isArray(film.lines)&&film.lines.length>=25,'has full comedy script');

  for(let i=0;i<film.lines.length;i++){
    const l=film.lines[i];
    assert.ok(l.from>=0&&l.to<=film.seconds,`line ${i} within film bounds`);
    assert.ok(l.to>l.from,`line ${i} has positive duration`);
    assert.ok(film.cast[l.who],`line ${i} speaker "${l.who}" exists in cast`);
    const minDur=0.6+l.text.length/20;
    assert.ok(l.to-l.from>=minDur-0.05,`line "${l.text}" has enough reading time`);
    if(i>0){
      const prev=film.lines[i-1];
      assert.ok(l.from>=prev.to-0.001,`line ${i} does not overlap previous line`);
    }
  }
});

test('haunted-ikea renders deterministically across all acts',async()=>{
  const episode=castEpisode(film);
  await prepareRenderCast(episode);

  const paint=t=>{
    const canvas=createCanvas(320,180);
    const ctx=canvas.getContext('2d');
    ctx.setTransform(0.25,0,0,0.25,0,0);
    ctx.fillStyle='#000';
    ctx.fillRect(0,0,W,H);
    const k=makeCine(ctx,film,episode);
    k.at(t);
    film.draw(k);
    k.captions();
    return Buffer.from(ctx.getImageData(0,0,320,180).data.buffer);
  };

  for(const t of [1.5,8.0,15.5,26.0,34.0,40.0,50.0,60.0,74.0,78.5,86.0,100.0,111.0,116.5,125.0,136.0,147.0,156.0,162.5]){
    const frame=paint(t);
    assert.ok(frame.length>0,`rendered frame at ${t}s`);
  }

  const probe=84.5;
  const first=paint(probe);
  paint(14.0);
  const second=paint(probe);
  assert.ok(first.equals(second),'frame output depends purely on time');
});

test('haunted-ikea has continuous audible sound through 165.0s',()=>{
  const {left,right,levels}=mixAd(film);
  assert.equal(levels.length,film.seconds);
  assert.equal(left.length,right.length);
  const silentSeconds=levels.map((db,i)=>({db,i})).filter(x=>x.db<=-48);
  assert.deepEqual(silentSeconds,[],'no silent seconds or silent tail');
  for(let i=0;i<left.length;i+=256){
    assert.ok(Math.abs(left[i])<=1&&Math.abs(right[i])<=1,'no clipped samples');
  }
});
