import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import film from '../lib/originals/films/haunted-food-truck.mjs';
import {makeCine} from '../lib/originals/cine.mjs';
import {castEpisode,mixAd,W,H} from '../lib/commercials/kit.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';

globalThis.Path2D??=Path2D;
const episode=castEpisode(film);await prepareRenderCast(episode);

function painter(){
  const canvas=createCanvas(W/4,H/4),ctx=canvas.getContext('2d'),k=makeCine(ctx,film,episode),seen=[];
  const text=k.text;k.text=(s,...rest)=>{seen.push(s);return text(s,...rest)};
  return {seen,paint(t){seen.length=0;ctx.setTransform(.25,0,0,.25,0,0);ctx.globalAlpha=1;ctx.save();k.at(t);k.captionStyle=null;film.draw(k);ctx.restore();k.captions();return Buffer.from(canvas.data())}};
}

test('Ghost Tacos is a 120-150s original starring Matthew and Kyle',()=>{
  assert.equal(film.id,'haunted-food-truck');
  assert.equal(film.title,'GHOST TACOS');
  assert.ok(film.seconds>=120&&film.seconds<=150);
  assert.equal(film.cast.m.name,'Matthew');
  assert.equal(film.cast.k.name,'Kyle');
});

test('lines are in order, inside the film, long enough to read and spoken by the cast',()=>{
  assert.ok(film.lines.length>10);
  film.lines.forEach((l,i)=>{
    assert.ok(film.cast[l.who],`unknown speaker ${l.who}`);
    assert.ok(l.from>=0&&l.to<=film.seconds,l.text);
    assert.ok(l.to-l.from>=.6+l.text.length/20-.05,`too fast: ${l.text}`);
    if(i)assert.ok(l.from>=film.lines[i-1].to-.001,`overlap: ${l.text}`);
  });
});

test('the source stays browser-safe and deterministic',()=>{
  for(const file of ['haunted-food-truck.mjs','haunted-food-truck-art.mjs']){
    const source=readFileSync(new URL(`../lib/originals/films/${file}`,import.meta.url),'utf8');
    assert.doesNotMatch(source,/@napi-rs|node:|Math\.random|Date\.now|performance\.now/,file);
  }
});

test('every second draws with the fiction disclosure',async()=>{
  const p=painter();
  for(let t=0;t<film.seconds;t++){
    p.paint(t+.5);
    assert.ok(p.seen.includes('FICTION · SYNTHETIC'),`no disclosure at ${t+.5}s`);
    await new Promise(setImmediate);
  }
});

test('a frame depends only on its time',()=>{
  const a=painter(),b=painter();
  for(const t of [2,38.2,88,108,146.9]){
    const first=a.paint(t);b.paint((t+50)%film.seconds);
    assert.ok(first.equals(b.paint(t)),`frame at ${t}s depends on history`);
  }
});

test('the soundtrack mixes with no silent second',()=>{
  const {levels}=mixAd(film);
  levels.slice(0,-1).forEach((db,i)=>assert.ok(db>-48,`silence at ${i}s`));
});
