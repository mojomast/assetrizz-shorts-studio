import assert from 'node:assert/strict';
import test from 'node:test';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,makeCine} from '../lib/originals/cine.mjs';
import {mixAd} from '../lib/commercials/kit.mjs';
import {RATE} from '../lib/commercials/music.mjs';
import rain from '../lib/originals/films/bumper-rizz-rain.mjs';
import truck from '../lib/originals/films/bumper-ice-cream-truck.mjs';

globalThis.Path2D??=Path2D;

for(const [id,film] of [['bumper-rizz-rain',rain],['bumper-ice-cream-truck',truck]]){
  test(`${id} is a self-contained station ident`,()=>{
    assert.equal(film.id,id);
    assert.equal(film.format,'bumper');
    assert.ok(film.seconds>=5&&film.seconds<=10);
    assert.equal(film.editorial.mode,'fiction');
    assert.deepEqual(film.cast,{});
    assert.deepEqual(film.ads,[]);
    assert.deepEqual(film.lines,[]);
  });

  test(`${id} changes over time and can paint frames out of order`,()=>{
    const canvas=createCanvas(320,180);
    const ctx=canvas.getContext('2d');
    const k=makeCine(ctx,film,castEpisode(film));
    function frame(t){
      ctx.setTransform(1,0,0,1,0,0);
      ctx.clearRect(0,0,320,180);
      ctx.save();
      ctx.scale(.25,.25);
      k.at(t);
      film.draw(k);
      ctx.restore();
      const {data}=ctx.getImageData(0,0,320,180);
      assert.equal(data[3],255);
      return data;
    }
    const end=frame(film.seconds-.05);
    const start=frame(0);
    const middle=frame(film.seconds/2);
    assert.notDeepEqual(start,middle);
    assert.notDeepEqual(middle,end);
    assert.deepEqual(frame(film.seconds-.05),end);
  });

  test(`${id} mixes a stereo score and effects for its full runtime`,()=>{
    const {left,right,levels}=mixAd(film);
    assert.equal(left.length,film.seconds*RATE);
    assert.equal(right.length,left.length);
    assert.equal(levels.length,Math.ceil(film.seconds));
    assert.ok(levels.every(level=>level>-48),`silent interval: ${levels}`);
    assert.ok(left.every(sample=>Number.isFinite(sample)&&Math.abs(sample)<1));
    assert.ok(right.every(sample=>Number.isFinite(sample)&&Math.abs(sample)<1));
    assert.ok(left.some((sample,i)=>sample!==right[i]),'expected stereo mix');
  });
}
