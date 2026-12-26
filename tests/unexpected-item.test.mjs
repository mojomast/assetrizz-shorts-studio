import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,mixAd} from '../lib/commercials/kit.mjs';
import {makeCine} from '../lib/originals/cine.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';
import film from '../lib/originals/films/unexpected-item.mjs';
import * as artHelpers from '../lib/originals/films/unexpected-item-art.mjs';

globalThis.Path2D??=Path2D;

test('unexpected-item metadata and cast are complete',()=>{
  assert.equal(film.id,'unexpected-item');
  assert.equal(film.title,'SELF-CHECKOUT: UNEXPECTED ITEM');
  assert.equal(film.tagline,'Please remove the item. There is no item.');
  assert.equal(film.seconds,96);
  assert.ok(film.cast.k?.rig&&film.cast.k.name==='Kyle','Kyle cast present');
  assert.ok(film.cast.m?.rig&&film.cast.m.name==='Matthew','Matthew cast present');
  assert.ok(film.cast.u?.rig&&film.cast.u.name==='UNIT-9000','UNIT-9000 cast present');
});

test('unexpected-item subtitles are ordered, non-overlapping, readable, and numerically consistent',()=>{
  assert.ok(Array.isArray(film.lines)&&film.lines.length>=15);
  let prevTo=0;
  for(const l of film.lines){
    assert.ok(l.from>=prevTo,'subtitles must not overlap or go backwards');
    const dur=l.to-l.from;
    const minDur=0.6+l.text.length/20+0.15;
    assert.ok(dur>=minDur-1e-6,`line "${l.text}" lasts ${dur.toFixed(2)}s, needs >= ${minDur.toFixed(2)}s`);
    assert.ok(l.who===null||l.who in film.cast,`unknown speaker "${l.who}"`);
    prevTo=l.to;
  }
  const allText=film.lines.map(l=>l.text).join(' ');
  assert.match(allText,/94011/,'dialogue references PLU 94011');
  assert.match(allText,/\$1\.49/,'dialogue references $1.49');
  assert.match(allText,/14\.0 g/,'dialogue references 14.0 g');
  assert.match(allText,/Robot Rights/i,'stinger references Robot Rights');
});

test('unexpected-item modules use browser-safe imports and pure deterministic art',()=>{
  const artSrc=readFileSync(new URL('../lib/originals/films/unexpected-item-art.mjs',import.meta.url),'utf8');
  const filmSrc=readFileSync(new URL('../lib/originals/films/unexpected-item.mjs',import.meta.url),'utf8');
  for(const [name,src] of [['unexpected-item-art.mjs',artSrc],['unexpected-item.mjs',filmSrc]]){
    assert.doesNotMatch(src,/from\s+['"]node:/,`${name} must not import node:*`);
    assert.doesNotMatch(src,/from\s+['"]@napi-rs\/canvas['"]/,`${name} must not import @napi-rs/canvas`);
    assert.doesNotMatch(src,/Math\.random\s*\(/,`${name} must not call Math.random()`);
  }
  const exported=Object.entries(artHelpers).filter(([,v])=>typeof v==='function');
  assert.ok(exported.length>=8,'unexpected-item-art exports reusable vector helpers');
});

test('unexpected-item renders deterministically at 320x180',async()=>{
  const episode=castEpisode(film);
  await prepareRenderCast(episode);
  const paint=t=>{
    const canvas=createCanvas(320,180);
    const ctx=canvas.getContext('2d');
    ctx.scale(0.25,0.25);
    const k=makeCine(ctx,film,episode);
    k.at(t);
    k.captionStyle=null;
    film.draw(k);
    k.captions();
    return Buffer.from(ctx.getImageData(0,0,320,180).data.buffer);
  };
  for(const t of [1.5,5.5,11,16,21.5,25,30,36,42,47,51.5,59,68,75,85,92]){
    const buf=paint(t);
    assert.equal(buf.length,320*180*4);
  }
  const first=paint(59.2);
  paint(12.0);
  assert.ok(first.equals(paint(59.2)),'frame rendering must be strictly deterministic in k.t');
});

test('unexpected-item mixAd audio covers the full runtime',()=>{
  const {levels,left,right}=mixAd(film);
  assert.equal(levels.length,film.seconds);
  assert.equal(left.length,right.length);
  const audible=levels.filter(d=>d>-48).length;
  assert.ok(audible>=film.seconds-2,`expected >= ${film.seconds-2} audible seconds, got ${audible}`);
});
