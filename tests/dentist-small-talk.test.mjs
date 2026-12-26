import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,mixAd} from '../lib/commercials/kit.mjs';
import {makeCine} from '../lib/originals/cine.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';
import {asset} from '../lib/assets/index.mjs';
import film from '../lib/originals/films/dentist-small-talk.mjs';

globalThis.Path2D??=Path2D;

test('dentist-small-talk metadata, disclosure, and cast',()=>{
  assert.equal(film.id,'dentist-small-talk');
  assert.equal(film.title,'OPEN WIDE & EXPLAIN YOUR TAXES');
  assert.equal(film.tagline,'Zero consonants. Ten thousand insights.');
  assert.equal(film.seconds,165);
  assert.equal(film.editorial?.mode,'fiction');
  for(const id of ['nadine','milo','bot','hal']){
    assert.ok(film.cast[id]?.rig,`cast member "${id}" has a rig`);
  }
  const src=readFileSync(new URL('../lib/originals/films/dentist-small-talk.mjs',import.meta.url),'utf8');
  assert.match(src,/FICTION · SYNTHETIC/,'credits card includes FICTION · SYNTHETIC disclosure');
});

test('dentist-small-talk asset references all resolve cleanly',()=>{
  const files=[
    '../lib/originals/films/dentist-small-talk.mjs',
    '../lib/originals/films/dentist-small-talk-art.mjs'
  ];
  const ids=new Set();
  for(const rel of files){
    const src=readFileSync(new URL(rel,import.meta.url),'utf8');
    for(const m of src.matchAll(/['"]((?:set|prop|character|creature|shot|music|sound)\.[a-z0-9-]+)['"]/g)){
      ids.add(m[1]);
    }
  }
  assert.ok(ids.size>=25,`expected rich asset reuse (>=25), found ${ids.size}`);
  for(const id of ids){
    assert.doesNotThrow(()=>asset(id),`asset("${id}") must resolve`);
  }
});

test('dentist-small-talk subtitles are ordered, non-overlapping, and readable',()=>{
  assert.ok(film.lines.length>=25,'has full comedy subtitle track');
  for(let i=0;i<film.lines.length;i++){
    const line=film.lines[i];
    const dur=line.to-line.from;
    const minDur=0.6+line.text.length/20;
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
  assert.match(allText,/municipal bond/i);
  assert.match(allText,/free will/i);
  assert.match(allText,/AAAH-GUUH-MMMF/);
  assert.match(allText,/TED Talk/i);
});

test('dentist-small-talk film and art modules use browser-safe imports only',()=>{
  for(const rel of ['../lib/originals/films/dentist-small-talk.mjs','../lib/originals/films/dentist-small-talk-art.mjs']){
    const src=readFileSync(new URL(rel,import.meta.url),'utf8');
    assert.doesNotMatch(src,/from\s+['"]node:/,`${rel} must not import node:*`);
    assert.doesNotMatch(src,/@napi-rs\/canvas/,`${rel} must not import @napi-rs/canvas`);
    assert.doesNotMatch(src,/Math\.random\s*\(/,`${rel} must not call Math.random()`);
  }
});

test('dentist-small-talk renders deterministically at 320x180 across all acts',async()=>{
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
  const samples=[2.0,13.5,24.0,37.5,50.0,67.0,85.0,102.0,122.0,137.0,150.0,162.0];
  for(const t of samples){
    const buf=paint(t);
    assert.equal(buf.length,320*180*4);
  }
  // Determinism check across split-screen and vertigo showstopper
  for(const t of [67.0,102.0]){
    const first=paint(t);
    paint(13.5);
    const second=paint(t);
    assert.ok(first.equals(second),`frame at ${t}s must depend strictly on time`);
  }
});

test('dentist-small-talk mixAd produces continuous audio through 165s',()=>{
  const mixed=mixAd(film);
  assert.equal(mixed.levels.length,film.seconds);
  const silentSeconds=mixed.levels.filter((db,i)=>db<-48&&i<mixed.levels.length-1);
  assert.equal(silentSeconds.length,0,`expected continuous audio without silent gaps, got ${silentSeconds.length} silent seconds`);
  // Verify the final tail (last 5 seconds) has active audio
  const tail=mixed.levels.slice(-5);
  assert.ok(tail.every(db=>db>-45),`expected continuous audio through 165s tail, got ${tail.join(', ')}`);
  assert.ok(mixed.left.length>0&&mixed.right.length===mixed.left.length);
  for(let i=0;i<mixed.left.length;i+=4800){
    assert.ok(Number.isFinite(mixed.left[i])&&Number.isFinite(mixed.right[i]),'audio samples are finite');
  }
});
