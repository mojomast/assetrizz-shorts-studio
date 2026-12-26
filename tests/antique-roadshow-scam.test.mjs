import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,mixAd,W,H} from '../lib/commercials/kit.mjs';
import {setCanvasFactory} from '../lib/commercials/canvas.mjs';
import {makeCine} from '../lib/originals/cine.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';
import film from '../lib/originals/films/antique-roadshow-scam.mjs';

globalThis.Path2D??=Path2D;
setCanvasFactory(createCanvas);

test('antique-roadshow-scam metadata, cast, and subtitle timing are valid',()=>{
  assert.equal(film.id,'antique-roadshow-scam');
  assert.equal(film.title,'APPRAISAL NIGHTMARE');
  assert.equal(film.seconds,165);
  assert.ok(film.tagline.length>0);

  const castIds=Object.keys(film.cast);
  assert.ok(castIds.length>=6,'expected Barnaby, four townsfolk, and floor director');
  for(const id of castIds){
    assert.ok(film.cast[id].name,'cast member needs a name');
    assert.ok(film.cast[id].rig,'cast member needs a rig');
  }

  assert.ok(film.lines.length>=35,'expected full dialogue script across 165s');
  film.lines.forEach((line,i)=>{
    assert.ok(line.from>=0&&line.to<=film.seconds,`line ${i} out of film bounds`);
    assert.ok(line.to>line.from,`line ${i} must have positive duration`);
    assert.ok(line.who===null||film.cast[line.who],`unknown speaker ${line.who}`);
    const minDur=0.6+line.text.length/20;
    assert.ok(line.to-line.from>=minDur-0.05,`line "${line.text}" too fast (${(line.to-line.from).toFixed(2)}s < ${minDur.toFixed(2)}s)`);
    const next=film.lines[i+1];
    if(next){
      assert.ok(next.from>=line.to-0.001,`lines ${i} and ${i+1} overlap at ${next.from}s`);
    }
  });
});

test('antique-roadshow-scam renders deterministically across all acts',async()=>{
  const episode=castEpisode(film);
  await prepareRenderCast(episode);

  const paint=t=>{
    const scale=0.25;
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

  for(const t of [1,8,14,20,28,35,42,50,58,64,72,80,86,96,105,114,122,131,138,146,154,162]){
    const frame=paint(t);
    assert.ok(frame.length>0,`frame at ${t}s should render`);
  }

  const probe=85.5;
  const first=paint(probe);
  paint(12.0);
  const second=paint(probe);
  assert.ok(first.equals(second),'frames must depend solely on timestamp t');
});

test('antique-roadshow-scam produces continuous audio through 165.0s',()=>{
  const mix=mixAd(film);
  assert.equal(mix.levels.length,165);
  for(let sec=0;sec<mix.levels.length;sec++){
    assert.ok(mix.levels[sec]>-48,`silent second at ${sec}s (${mix.levels[sec]} dB)`);
  }
  assert.ok(mix.levels[164]>-40,`ending tail at 164s should stay audible (${mix.levels[164]} dB)`);
});
