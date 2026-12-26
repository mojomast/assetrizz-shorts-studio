import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,mixAd} from '../lib/commercials/kit.mjs';
import {makeCine} from '../lib/originals/cine.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';
import film from '../lib/originals/films/gym-bro-librarian.mjs';
import * as art from '../lib/originals/films/gym-bro-librarian-art.mjs';

globalThis.Path2D??=Path2D;

test('gym-bro-librarian metadata, cast, and exported art helpers',()=>{
  assert.equal(film.id,'gym-bro-librarian');
  assert.equal(film.title,'SHUSH & LIFT');
  assert.equal(film.seconds,165);
  for(const id of ['b','m','k','l','e']){
    assert.ok(film.cast[id]?.rig,`cast member "${id}" rig is present`);
  }
  assert.equal(film.cast.b.name,'Coach Brick');
  assert.equal(film.cast.e.name,'Ethel');
  for(const fn of ['decibelHud','shushSign','chalkCloud','encyclopediaStack','encyclopediaBarbell','stopwatchOverlay','whisperBubble','deweyRack','libraryCardBadge','resumeDoc']){
    assert.equal(typeof art[fn], 'function', `art helper ${fn} is exported`);
  }
});

test('gym-bro-librarian subtitles are ordered, non-overlapping, readable, and cover key beats',()=>{
  assert.ok(film.lines.length>=30,'has full 165s subtitle track');
  for(let i=0;i<film.lines.length;i++){
    const line=film.lines[i];
    const dur=line.to-line.from;
    const minDur=0.6+line.text.length/20;
    assert.ok(dur>=minDur-0.05,`line "${line.text}" lasts ${dur.toFixed(2)}s, needs >= ${minDur.toFixed(2)}s`);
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
  assert.match(allText,/DEWEY DECIMAL BURN/i);
  assert.match(allText,/Book-return sprint/i);
  assert.match(allText,/Unabridged Encyclopaedia/i);
  assert.match(allText,/thirty-five decibels/i);
});

test('gym-bro-librarian modules use browser-safe imports and include FICTION · SYNTHETIC',()=>{
  const filmSrc=readFileSync(new URL('../lib/originals/films/gym-bro-librarian.mjs',import.meta.url),'utf8');
  const artSrc=readFileSync(new URL('../lib/originals/films/gym-bro-librarian-art.mjs',import.meta.url),'utf8');
  assert.match(filmSrc,/FICTION · SYNTHETIC/,'credits include FICTION · SYNTHETIC disclosure');
  for(const [name,src] of [['film',filmSrc],['art',artSrc]]){
    assert.doesNotMatch(src,/from\s+['"]node:/,`${name} must not import node:*`);
    assert.doesNotMatch(src,/@napi-rs\/canvas/,`${name} must not import @napi-rs/canvas`);
    assert.doesNotMatch(src,/Math\.random\s*\(/,`${name} must not call Math.random()`);
  }
});

test('gym-bro-librarian renders deterministically at 320x180 across all acts',async()=>{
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
  const samples=[1.5,8.0,14.0,21.0,30.0,38.0,46.0,55.0,64.0,72.0,80.0,89.0,98.0,108.0,120.0,131.0,142.0,152.0,157.5,162.5];
  for(const t of samples){
    const buf=paint(t);
    assert.equal(buf.length,320*180*4);
  }
  for(const t of [30.0,72.0,131.0]){
    const first=paint(t);
    paint(14.0);
    const second=paint(t);
    assert.ok(first.equals(second),`frame at ${t}s must depend strictly on time`);
  }
});

test('gym-bro-librarian mixAd produces continuous audio across all 165 seconds',()=>{
  const mixed=mixAd(film);
  assert.equal(mixed.levels.length,film.seconds);
  for(let i=0;i<mixed.levels.length;i++){
    assert.ok(mixed.levels[i]>-45,`second ${i} is too quiet (${mixed.levels[i]} dB)`);
  }
  assert.ok(mixed.left.length>0&&mixed.right.length===mixed.left.length);
  for(let i=0;i<mixed.left.length;i+=4800){
    assert.ok(Number.isFinite(mixed.left[i])&&Number.isFinite(mixed.right[i]),'audio samples are finite');
  }
});
