import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,mixAd} from '../lib/commercials/kit.mjs';
import {makeCine} from '../lib/originals/cine.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';
import film from '../lib/originals/films/antique-tupperware.mjs';

globalThis.Path2D??=Path2D;

test('antique-tupperware metadata, cast, and browser-safe modules',()=>{
  assert.equal(film.id,'antique-tupperware');
  assert.equal(film.title,'ANTIQUE TUPPERWARE');
  assert.equal(film.seconds,98);
  assert.equal(film.tagline,'Provenance: back of the fridge, third shelf.');
  assert.equal(film.cast.m.name,'Matthew');
  assert.equal(film.cast.k.name,'Kyle');
  assert.equal(film.cast.v.name,'Sterling Voss');

  for(const rel of ['../lib/originals/films/antique-tupperware.mjs','../lib/originals/films/antique-tupperware-art.mjs']){
    const src=readFileSync(new URL(rel,import.meta.url),'utf8');
    assert.doesNotMatch(src,/@napi-rs\/canvas/,`${rel} must stay browser-safe`);
    assert.doesNotMatch(src,/from\s+['"]node:/,`${rel} must not import node:* builtins`);
  }
});

test('antique-tupperware subtitles are non-overlapping and readable',()=>{
  assert.ok(film.lines.length>=15,'expected full dialogue script');
  for(let i=0;i<film.lines.length;i++){
    const l=film.lines[i];
    const dur=l.to-l.from;
    const minDur=0.6+l.text.length/20+0.15;
    assert.ok(dur>=minDur,`line "${l.text}" lasts ${dur.toFixed(2)}s, needs >= ${minDur.toFixed(2)}s`);
    assert.ok(l.from>=0&&l.to<=film.seconds,`line "${l.text}" outside runtime`);
    if(i>0){
      const prev=film.lines[i-1];
      assert.ok(l.from>=prev.to,`lines overlap at ${l.from}s ("${prev.text}" / "${l.text}")`);
    }
  }
});

test('antique-tupperware renders deterministically at 320x180 and has full audio coverage',async()=>{
  const episode=castEpisode(film);
  await prepareRenderCast(episode);
  const paint=t=>{
    const canvas=createCanvas(320,180),ctx=canvas.getContext('2d');
    ctx.scale(0.25,0.25);
    const k=makeCine(ctx,film,episode);
    k.at(t);
    film.draw(k);
    k.captions();
    return Buffer.from(ctx.getImageData(0,0,320,180).data.buffer);
  };
  for(const t of [1,7,13,19,24,29,34,38,44,49,54,61,67,73,79,84,90,96]){
    const buf=paint(t);
    assert.equal(buf.length,320*180*4);
  }
  const probe=67.2;
  const first=paint(probe);
  paint(13.5);
  assert.ok(first.equals(paint(probe)),'frame rendering must be deterministic for a given timestamp');

  const {levels}=mixAd(film);
  assert.equal(levels.length,film.seconds);
  assert.ok(levels.filter(d=>d>-40).length>=film.seconds-2,'audio should cover nearly every second');
});
