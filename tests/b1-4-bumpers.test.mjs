import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {castEpisode,mixAd} from '../lib/commercials/kit.mjs';
import {defineFilm,makeCine} from '../lib/originals/cine.mjs';
import space from '../lib/originals/films/bumper-space-broadcast.mjs';
import farm from '../lib/originals/films/bumper-farm-fresh.mjs';

for(const [film,id,seconds,reveal] of [
  [space,'bumper-space-broadcast',7,3.5],
  [farm,'bumper-farm-fresh',8,6.2]
]){
  test(`${id} is a 5–10 second fiction bumper with no spoken lines`,()=>{
    assert.equal(film.id,id);
    assert.equal(film.format,'bumper');
    assert.equal(film.seconds,seconds);
    assert.equal(film.editorial.mode,'fiction');
    assert.deepEqual(film.lines,[]);
    for(const invalid of [4.9,10.1]){
      assert.throws(()=>defineFilm({...film,seconds:invalid}),/An Original runs 5 to 10 seconds/);
    }
  });

  test(`${id} holds a deterministic RizzTV reveal over a changing picture`,()=>{
    const canvas=createCanvas(320,180),ctx=canvas.getContext('2d'),text=[];
    ctx.scale(.25,.25);
    const k=makeCine(ctx,film,castEpisode(film),{log:entry=>text.push(entry.text)});
    function draw(t){
      text.length=0;
      ctx.save();
      try{
        k.at(t);
        film.draw(k);
        k.captions();
      }finally{ctx.restore()}
      return Buffer.from(ctx.getImageData(0,0,320,180).data);
    }
    const before=draw(.3);
    assert.ok(!text.includes('RizzTV'));
    assert.equal(before[3],255);
    const after=draw(reveal);
    assert.ok(text.includes('RizzTV'));
    assert.ok(!after.equals(before));
    draw(seconds-.05);
    assert.ok(text.includes('RizzTV'));
    assert.deepEqual(draw(reveal),after);
  });

  test(`${id} schedules an original score and in-bounds cues, with no silent seconds`,()=>{
    const music=[],effects=[];
    film.sound({music:(tune,opts)=>music.push([tune,opts]),q:(id,at)=>effects.push([id,at])});
    assert.ok(music.some(([tune,opts])=>tune.melody?.length&&opts.to===seconds));
    assert.ok(effects.length>=3);
    assert.ok(effects.every(([id,at])=>id&&at>=0&&at<seconds));
    const {left,right,levels}=mixAd(film);
    assert.equal(left.length,48000*seconds);
    assert.equal(right.length,left.length);
    assert.equal(levels.length,seconds);
    assert.ok(levels.every(level=>level>-48));
    assert.ok(left.every(v=>Number.isFinite(v)&&Math.abs(v)<1));
    assert.ok(right.every(v=>Number.isFinite(v)&&Math.abs(v)<1));
  });
}
