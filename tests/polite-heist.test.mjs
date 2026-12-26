import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {setCanvasFactory} from '../lib/commercials/canvas.mjs';
import {castEpisode,mixAd} from '../lib/commercials/kit.mjs';
import {makeCine} from '../lib/originals/cine.mjs';
import film from '../lib/originals/films/polite-heist.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';

globalThis.Path2D??=Path2D;
setCanvasFactory(createCanvas);

test('Polite Heist has a 150-second clock and readable, non-overlapping dialogue',()=>{
  assert.equal(film.id,'polite-heist');
  assert.equal(film.title,'THE POLITE HEIST');
  assert.equal(film.seconds,150);
  assert.equal(film.editorial.mode,'fiction');
  assert.deepEqual([film.cast.m.name,film.cast.k.name],['Matthew','Kyle']);
  let previousEnd=0;
  for(const {from,to,who,text} of film.lines){
    assert.ok(from>=previousEnd&&to<=film.seconds,text);
    assert.ok(to-from>=.6+text.length/20,text);
    assert.ok(film.cast[who],who);
    previousEnd=to;
  }
});

test('Polite Heist draws distinct shots and captions deterministically out of order',async()=>{
  const episode=castEpisode(film);
  await prepareRenderCast(episode);
  const canvas=createCanvas(320,180),ctx=canvas.getContext('2d'),k=makeCine(ctx,film,episode);
  const paint=t=>{
    ctx.setTransform(.25,0,0,.25,0,0);
    ctx.clearRect(0,0,1280,720);
    k.at(t);
    k.captionStyle=null;
    ctx.save();
    film.draw(k);
    ctx.restore();
    k.captions();
    return Buffer.from(ctx.getImageData(0,0,320,180).data);
  };
  const times=[0,5,11,21,36,46,52,64,74,80,90,93.5,99,103,111,122,128,134,140,148.5];
  const frames=times.map(paint);
  for(let i=1;i<frames.length;i++)assert.ok(!frames[i].equals(frames[i-1]),`a new shot at ${times[i]}s`);
  for(const i of [18,12,7,0,19,3])assert.deepEqual(paint(times[i]),frames[i],`repeat at ${times[i]}s`);
  assert.equal(film.lines.some(({from,to})=>11>=from&&11<to),false,'the title has no dialogue');
});

test('Polite Heist soundtrack is mostly audible for the full runtime',()=>{
  const {levels}=mixAd(film);
  assert.equal(levels.length,film.seconds);
  assert.ok(levels.filter(d=>d>-40).length>=film.seconds-5,'mostly audible');
});
