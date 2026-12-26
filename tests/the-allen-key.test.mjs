import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,mixAd} from '../lib/commercials/kit.mjs';
import {makeCine} from '../lib/originals/cine.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';
import film from '../lib/originals/films/the-allen-key.mjs';

globalThis.Path2D??=Path2D;

test('the-allen-key metadata and cast',()=>{
  assert.equal(film.id,'the-allen-key');
  assert.equal(film.title,'THE ALLEN KEY');
  assert.equal(film.tagline,'Forty-eight screws. One extra dowel.');
  assert.equal(film.seconds,98);
  assert.ok(film.cast.m?.rig,'Dr. Matthew rig is present');
  assert.ok(film.cast.k?.rig,'Kyle rig is present');
});

test('the-allen-key subtitles are ordered, non-overlapping, readable, and consistent',()=>{
  assert.ok(film.lines.length>=15,'has full documentary subtitle track');
  for(let i=0;i<film.lines.length;i++){
    const line=film.lines[i];
    const dur=line.to-line.from;
    const minDur=0.6+line.text.length/20+0.15;
    assert.ok(dur>=minDur-1e-6,`line "${line.text}" lasts ${dur.toFixed(2)}s, needs >= ${minDur.toFixed(2)}s`);
    assert.ok(line.from>=0&&line.to<=film.seconds,`line "${line.text}" stays within 0..${film.seconds}s`);
    if(i>0){
      const prev=film.lines[i-1];
      assert.ok(line.from>=prev.to,`line ${i} (${line.from}s) must not overlap previous (${prev.to}s)`);
    }
    if(line.who!==null){
      assert.ok(film.cast[line.who],`speaker "${line.who}" exists in cast`);
    }
  }
  const allText=film.lines.map(l=>l.text).join(' ');
  assert.match(allText,/FJÄLLBÖK/);
  assert.match(allText,/Forty-eight/i);
  assert.match(allText,/101350/);
  assert.match(allText,/extra dowel/i);
});

test('the-allen-key film and art modules use browser-safe imports only',()=>{
  for(const rel of ['../lib/originals/films/the-allen-key.mjs','../lib/originals/films/the-allen-key-art.mjs']){
    const src=readFileSync(new URL(rel,import.meta.url),'utf8');
    assert.doesNotMatch(src,/from\s+['"]node:/,`${rel} must not import node:*`);
    assert.doesNotMatch(src,/@napi-rs\/canvas/,`${rel} must not import @napi-rs/canvas`);
    assert.doesNotMatch(src,/Math\.random\s*\(/,`${rel} must not call Math.random()`);
  }
});

test('the-allen-key renders deterministically at 320x180 across all acts',async()=>{
  const episode=castEpisode(film);
  await prepareRenderCast(episode);
  const paint=t=>{
    const canvas=createCanvas(320,180);
    const ctx=canvas.getContext('2d');
    ctx.scale(0.25,0.25);
    ctx.fillStyle='#000';
    ctx.fillRect(0,0,1280,720);
    const k=makeCine(ctx,film,episode);
    k.at(t);
    k.captionStyle=null;
    film.draw(k);
    k.captions();
    return Buffer.from(ctx.getImageData(0,0,320,180).data.buffer);
  };
  const samples=[0.8,8.5,13.0,20.5,29.0,36.0,45.0,52.0,56.5,64.0,74.5,85.0,93.5];
  for(const t of samples){
    const buf=paint(t);
    assert.equal(buf.length,320*180*4);
  }
  // Determinism check inside bullet-time showstopper and earlier act
  for(const t of [29.0,64.0]){
    const first=paint(t);
    paint(13.0);
    const second=paint(t);
    assert.ok(first.equals(second),`frame at ${t}s must depend strictly on time`);
  }
});

test('the-allen-key mixAd produces full audio coverage',()=>{
  const mixed=mixAd(film);
  assert.equal(mixed.levels.length,film.seconds);
  const audible=mixed.levels.filter(db=>db>-45).length;
  assert.ok(audible>=film.seconds-3,`expected nearly full audio coverage, got ${audible}/${film.seconds}s`);
  assert.ok(mixed.left.length>0&&mixed.right.length===mixed.left.length);
  for(let i=0;i<mixed.left.length;i+=4800){
    assert.ok(Number.isFinite(mixed.left[i])&&Number.isFinite(mixed.right[i]),'audio samples are finite');
  }
});
