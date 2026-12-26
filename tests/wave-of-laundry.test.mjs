import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,mixAd} from '../lib/commercials/kit.mjs';
import {RATE} from '../lib/commercials/music.mjs';
import {makeCine} from '../lib/originals/cine.mjs';
import {cast} from '../lib/shows/dead-weight/world.mjs';
import film from '../lib/originals/films/wave-of-laundry.mjs';

globalThis.Path2D??=Path2D;

test('The Great Wave of Laundry identifies its runtime, story and cast',()=>{
  assert.equal(film.id,'wave-of-laundry');
  assert.equal(film.title,'THE GREAT WAVE OF LAUNDRY');
  assert.equal(film.tagline,'One sock went in. One sock came out. One sock is missing.');
  assert.equal(film.seconds,96);
  assert.deepEqual(film.editorial,{mode:'fiction'});
  assert.deepEqual(film.cast,{m:cast.m,k:cast.k});
});

test('subtitles are ordered, readable and contained in the film',()=>{
  assert.ok(film.lines.length>=15);
  let previousEnd=0;
  for(const {from,to,who,text} of film.lines){
    assert.ok(from>=previousEnd&&to<=film.seconds,text);
    assert.ok(text.length>0&&text.length<=90&&!text.includes('\n'),text);
    assert.ok(to-from>=.6+text.length/20+.15,text);
    assert.ok(who===null||Object.hasOwn(film.cast,who),text);
    previousEnd=to;
  }
});

test('film and art source avoid platform-specific imports and nondeterministic APIs',()=>{
  for(const name of ['wave-of-laundry','wave-of-laundry-art']){
    const source=readFileSync(new URL(`../lib/originals/films/${name}.mjs`,import.meta.url),'utf8');
    assert.doesNotMatch(source,/['"](?:node:|@napi-rs\/canvas)/,name);
    assert.doesNotMatch(source,/\b(?:Math\.random|Date\.now|new\s+Date|performance\.now)\b/,name);
  }
});

test('each print renders deterministically at 320x180, including the moving freeze',()=>{
  const canvas=createCanvas(320,180),ctx=canvas.getContext('2d');
  const k=makeCine(ctx,film,castEpisode(film));
  function paint(t){
    ctx.setTransform(.25,0,0,.25,0,0);
    ctx.clearRect(0,0,1280,720);
    k.at(t);
    k.captionStyle=null;
    film.draw(k);
    assert.equal(k.t,t,'the bullet-time shot must restore the real film clock');
    k.captions();
    const pixels=ctx.getImageData(0,0,320,180).data;
    assert.equal(pixels[3],255,'the frame background is opaque');
    return Buffer.from(pixels);
  }
  const times=[0,2,8,16,24,33.5,40,48,52.5,55.5,63,74,80,85,95,96];
  const frames=times.map(paint);
  for(let i=times.length-1;i>=0;i--)assert.ok(frames[i].equals(paint(times[i])),`frame at ${times[i]}s`);
  assert.ok(!frames[8].equals(frames[9]),'the camera keeps moving while the sock hangs');
  assert.deepEqual([...frames[8].subarray(0,4)],[0,0,0,255],'the freeze has widescreen bars');
});

test('mixAd supplies audible stereo for all 96 seconds',()=>{
  const {left,right,levels}=mixAd(film);
  assert.equal(left.length,film.seconds*RATE);
  assert.equal(right.length,left.length);
  assert.equal(levels.length,film.seconds);
  assert.ok(levels.every(db=>Number.isFinite(db)&&db>=-48),levels.join(' '));
  assert.notDeepEqual(left.subarray(0,RATE),right.subarray(0,RATE));
});
