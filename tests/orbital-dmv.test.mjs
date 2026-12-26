import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,mixAd,W,H} from '../lib/commercials/kit.mjs';
import {makeCine} from '../lib/originals/cine.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';
import film,{DISCLOSURE} from '../lib/originals/films/orbital-dmv.mjs';

globalThis.Path2D??=Path2D;
const episode=castEpisode(film);await prepareRenderCast(episode);

function painter(log){
  const canvas=createCanvas(W,H),ctx=canvas.getContext('2d'),k=makeCine(ctx,film,episode,{log});
  return t=>{ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);ctx.save();k.at(t);k.captionStyle=null;film.draw(k);ctx.restore();k.captions();return canvas.toBuffer('image/png')};
}

test('Orbital DMV is a complete original within its running time',()=>{
  assert.equal(film.id,'orbital-dmv');
  assert.equal(film.editorial.mode,'fiction');
  assert.ok(film.seconds>=120&&film.seconds<=150);
  for(const [i,l] of film.lines.entries()){
    assert.ok(l.from>=0&&l.to<=film.seconds,l.text);
    assert.ok(l.to-l.from>=.6+l.text.length/20-.05,`too fast: ${l.text}`);
    assert.ok(!l.who||film.cast[l.who],`unknown speaker ${l.who}`);
    if(i)assert.ok(l.from>=film.lines[i-1].to,`overlap: ${l.text}`);
  }
});

test('Orbital DMV sources stay browser-safe and deterministic',()=>{
  for(const name of ['orbital-dmv.mjs','orbital-dmv-art.mjs']){
    const source=readFileSync(new URL(`../lib/originals/films/${name}`,import.meta.url),'utf8');
    assert.doesNotMatch(source,/@napi-rs\/canvas|from\s*['"]node:|import\(\s*['"]node:|Math\.random|Date\.now|performance\.now/,name);
  }
});

test('Orbital DMV discloses fiction on every sampled frame',async()=>{
  let seen;
  const paint=painter(e=>{if(e.text===DISCLOSURE&&e.alpha>=.99&&e.x1>=24&&e.x2<=W-24&&e.y<H)seen=true});
  for(let t=0;t<film.seconds;t+=.5){
    seen=false;paint(t);assert.ok(seen,`no disclosure at ${t}s`);
    await new Promise(setImmediate);
  }
});

test('Orbital DMV frames depend only on time',()=>{
  const times=[2,40,74,81,87,106,112,129];
  const paint=painter(),first=times.map(paint);
  for(let i=times.length-1;i>=0;i--)assert.ok(paint(times[i]).equals(first[i]),`frame at ${times[i]}s changed`);
});

test('Orbital DMV has sound throughout',()=>{
  const {levels}=mixAd(film);
  levels.slice(0,film.seconds-1).forEach((db,i)=>assert.ok(db>-48,`silent at ${i}s`));
});
