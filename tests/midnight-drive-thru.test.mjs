import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,makeCine} from '../lib/originals/cine.mjs';
import {mixAd,W,H} from '../lib/commercials/kit.mjs';
import {setCanvasFactory} from '../lib/commercials/canvas.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';
import film from '../lib/originals/films/midnight-drive-thru.mjs';

globalThis.Path2D??=Path2D;
setCanvasFactory(createCanvas);

test('midnight-drive-thru metadata and subtitle timing are valid and non-overlapping',()=>{
  assert.equal(film.id,'midnight-drive-thru');
  assert.equal(film.title,'THE 2 A.M. DRIVE-THRU OF DOOM');
  assert.equal(film.seconds,165);
  assert.ok(film.lines.length>=30,'expected a full comedy script of timed lines');

  for(let i=0;i<film.lines.length;i++){
    const l=film.lines[i];
    assert.ok(l.from>=0&&l.to<=film.seconds,`line ${i} out of bounds: ${l.from}..${l.to}`);
    assert.ok(l.to>l.from,`line ${i} has non-positive duration`);
    const need=0.6+l.text.length/20;
    assert.ok(l.to-l.from>=need-0.05,`line "${l.text}" lasts ${(l.to-l.from).toFixed(2)}s, needs ${need.toFixed(2)}s`);
    if(i>0){
      const prev=film.lines[i-1];
      assert.ok(l.from>=prev.to-0.001,`lines ${i-1} and ${i} overlap at ${l.from}s`);
    }
  }
});

test('midnight-drive-thru renders deterministically across acts',async()=>{
  const episode=castEpisode(film);
  await prepareRenderCast(episode);

  const scale=0.25;
  const paint=t=>{
    const canvas=createCanvas(Math.round(W*scale),Math.round(H*scale));
    const ctx=canvas.getContext('2d');
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.fillStyle='#000';
    ctx.fillRect(0,0,W,H);
    const k=makeCine(ctx,film,episode);
    k.at(t);
    k.captionStyle=null;
    film.draw(k);
    k.captions();
    return Buffer.from(ctx.getImageData(0,0,canvas.width,canvas.height).data.buffer);
  };

  const samples=[2.5,8.5,14.0,25.0,39.0,50.5,64.2,74.5,89.0,96.0,102.0,116.0,120.0,127.0,136.5,145.0,156.0,162.0];
  for(const t of samples){
    const frame=paint(t);
    assert.ok(frame.some(b=>b!==0),`expected non-black frame at ${t}s`);
  }

  const probe=paint(127.0);
  paint(14.0);
  assert.ok(probe.equals(paint(127.0)),'frame rendering must be deterministic and pure in time');
});

test('midnight-drive-thru maintains continuous unclipped audio through 165.0s',()=>{
  const mix=mixAd(film);
  assert.equal(mix.levels.length,film.seconds);

  for(let s=0;s<film.seconds;s++){
    assert.ok(mix.levels[s]>-48,`unexpected silence at ${s}s (${mix.levels[s]} dB)`);
  }

  let peak=0;
  for(let i=0;i<mix.left.length;i++){
    peak=Math.max(peak,Math.abs(mix.left[i]),Math.abs(mix.right[i]));
  }
  assert.ok(peak<=1.0,`audio clipped with peak ${peak}`);
});
