import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCanvas, Path2D} from '@napi-rs/canvas';
import {castEpisode, mixAd} from '../lib/commercials/kit.mjs';
import {setCanvasFactory} from '../lib/commercials/canvas.mjs';
import {makeCine} from '../lib/originals/cine.mjs';
import film from '../lib/originals/films/hungry-roommate.mjs';

globalThis.Path2D??=Path2D;
setCanvasFactory(createCanvas);

test('hungry-roommate identifies a 96-second fictional Original starring Matthew and Kyle',()=>{
  assert.equal(film.id,'hungry-roommate');
  assert.equal(film.title,'THE VERY HUNGRY ROOMMATE');
  assert.equal(film.tagline,'On Monday he ate one of your yogurts.');
  assert.ok(film.seconds>=60&&film.seconds<=180);
  assert.equal(film.seconds,96);
  assert.equal(film.cast.m.name,'Matthew');
  assert.equal(film.cast.k.name,'Kyle');
  assert.equal(film.editorial.mode,'fiction');
  assert.deepEqual(film.ads,[]);
});

test('hungry-roommate subtitles are in bounds, ordered and readable',()=>{
  assert.ok(film.lines.length>0);
  let last=0;
  for(const {from,to,text} of film.lines){
    assert.ok(from>=last&&to<=film.seconds,`Out of order or out of bounds: ${text}`);
    assert.ok(to-from>=.6+text.length/20+.15,`Too little reading time: ${text}`);
    last=to;
  }
});

test('watercolour art helpers can load without Node-only imports',async()=>{
  const module=new URL('../lib/originals/films/hungry-roommate-art.mjs',import.meta.url);
  assert.doesNotMatch(readFileSync(module,'utf8'),/node:|@napi-rs\/canvas|cine\.mjs/);
  const art=await import(module.href);
  for(const name of ['paperBg','wcBloom','pencilLine','pencilRect','pencilCircle','pageTurn',
    'wcCharacter','wcFridge','wcFood','wcCalendar','wcBookCover']){
    assert.equal(typeof art[name],'function',name);
  }
});

test('storybook frames are non-blank and independent of playback order',()=>{
  const canvas=createCanvas(320,180),ctx=canvas.getContext('2d');
  const k=makeCine(ctx,film,castEpisode(film));
  const paint=t=>{
    ctx.setTransform(.25,0,0,.25,0,0);
    ctx.clearRect(0,0,1280,720);
    k.at(t);
    film.draw(k);
    assert.equal(k.t,t,'the freeze must restore the live clock');
    k.captions();
    return Buffer.from(ctx.getImageData(0,0,320,180).data);
  };
  const times=[2,6,10,17,24,28,33,38,43,47,51.5,55,58.5,59.6,63.3,66.5,73,77,82,87,93,95.4];
  const frames=times.map(t=>{
    const buf=paint(t);
    const shades=new Set();
    for(let i=0;i<buf.length;i+=37*4){
      assert.equal(buf[i+3],255,`Unpainted pixel at ${t}s`);
      shades.add(buf.readUIntLE(i,3));
    }
    assert.ok(shades.size>40,`Blank or flat frame at ${t}s`);
    return buf;
  });
  for(let i=times.length-1;i>=0;i--)assert.ok(frames[i].equals(paint(times[i])),`Non-deterministic frame at ${times[i]}s`);
  assert.ok(!frames[13].equals(frames[14]),'the camera must keep moving during the frozen bite');
});

test('hungry-roommate has sustained stereo sound with finite samples and headroom',()=>{
  const {left,right,levels}=mixAd(film);
  assert.equal(levels.length,film.seconds);
  assert.equal(left.length,right.length);
  assert.ok(levels.filter(level=>level>-48).length>=film.seconds-1);
  let peak=0;
  for(const channel of [left,right]){
    let badSamples=0;
    for(const value of channel){
      if(Number.isFinite(value))peak=Math.max(peak,Math.abs(value));
      else badSamples++;
    }
    assert.equal(badSamples,0);
  }
  assert.ok(peak>.05&&peak<.90,`Unexpected peak: ${peak}`);
});
