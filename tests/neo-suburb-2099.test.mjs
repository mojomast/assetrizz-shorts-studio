import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,mixAd} from '../lib/commercials/kit.mjs';
import {makeCine} from '../lib/originals/cine.mjs';
import film from '../lib/originals/films/neo-suburb-2099.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';

globalThis.Path2D??=Path2D;

test('Neo-Suburb 2099 runs 180 seconds with nonoverlapping, readable dialogue',()=>{
  assert.equal(film.id,'neo-suburb-2099');
  assert.equal(film.title,'NEO-SUBURB 2099');
  assert.equal(film.seconds,180);
  let end=0;
  for(const {from,to,text,who} of film.lines){
    assert.ok(from>=end && to<=film.seconds,`Caption is out of order or out of bounds: ${text}`);
    assert.ok(to-from>=.6+text.length/20,`Caption is too short: ${text}`);
    if(who)assert.ok(film.cast[who],`Unknown speaker: ${who}`);
    end=to;
  }
});

test('Neo-Suburb 2099 draws every act, and frames do not depend on prior draws',async()=>{
  const episode=castEpisode(film);
  await prepareRenderCast(episode);
  const canvas=createCanvas(320,180),ctx=canvas.getContext('2d'),k=makeCine(ctx,film,episode);
  const paint=t=>{
    ctx.resetTransform();
    ctx.clearRect(0,0,320,180);
    ctx.scale(.25,.25);
    k.at(t);
    film.draw(k);
    assert.equal(k.t,t,'held or ghosted cels must restore the shot time');
    return Buffer.from(ctx.getImageData(0,0,320,180).data);
  };
  const times=[.35,1.7,3.25,7.4,13,18,22,28,36,45,49,54,58,62,70.32,75,81,86,96,105,109.52,112,119,124.9,131,136,141,147,151,160,171,175,179.9];
  const first=times.map(paint);
  for(let i=times.length-1;i>=0;i--){
    assert.ok(first[i].equals(paint(times[i])),`Different result on replay at ${times[i]}s`);
    if(i)assert.notDeepEqual(first[i],first[i-1],`Unchanged frame at ${times[i]}s`);
  }
});

test('Neo-Suburb 2099 stays audible, including ambient sound under the unscored punchline',()=>{
  const {levels}=mixAd(film);
  assert.equal(levels.length,film.seconds);
  assert.ok(levels.every(db=>db>-48));
  assert.ok(levels.filter(db=>db>-40).length>=film.seconds-7);
  assert.ok(Math.max(...levels.slice(146,150))<levels[144]-10,'the score should drop away at the punchline');
});
