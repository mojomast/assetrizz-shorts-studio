import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import film from '../lib/originals/films/dino-real-estate.mjs';
import {makeCine,castEpisode} from '../lib/originals/cine.mjs';
import {mixAd,W,H} from '../lib/commercials/kit.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';

globalThis.Path2D??=Path2D;
const episode=castEpisode(film);await prepareRenderCast(episode);

function painter(log){
  const canvas=createCanvas(W,H),ctx=canvas.getContext('2d'),k=makeCine(ctx,film,episode,{log});
  return t=>{ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);ctx.save();k.at(t);k.captionStyle=null;film.draw(k);ctx.restore();k.captions();return canvas};
}

test('Jurassic Open House is a 120 to 150 second film starring Matthew and Kyle',()=>{
  assert.equal(film.id,'dino-real-estate');
  assert.equal(film.title,'Jurassic Open House');
  assert.ok(film.seconds>=120&&film.seconds<=150);
  assert.deepEqual(Object.values(film.cast).map(c=>c.name),['Matthew','Kyle']);
});

test('subtitles are in order, do not overlap and can be read',()=>{
  assert.ok(film.lines.length>=20);
  film.lines.forEach((l,i)=>{
    assert.ok(l.from>=(film.lines[i-1]?.to??0),`"${l.text}" overlaps the line before it`);
    assert.ok(l.to<=film.seconds);
    assert.ok(l.to-l.from>=.6+l.text.length/20-.05,`"${l.text}" is too quick`);
    assert.ok(l.text.length<=90);
  });
});

test('the film sources are browser-safe and have no clocks or randomness',()=>{
  for(const name of ['dino-real-estate.mjs','dino-real-estate-art.mjs']){
    const source=readFileSync(new URL(`../lib/originals/films/${name}`,import.meta.url),'utf8');
    assert.doesNotMatch(source,/@napi-rs|['"]node:|Math\.random|Date\.now|new Date|performance\.now/,name);
  }
});

test('every sampled frame carries the FICTION · SYNTHETIC disclosure',()=>{
  let labelled=false;
  const paint=painter(e=>{if(e.text==='FICTION · SYNTHETIC'&&e.alpha>.9)labelled=true});
  for(let t=.45;t<film.seconds-.6;t+=.7){
    labelled=false;paint(t);
    assert.ok(labelled,`no disclosure at ${t.toFixed(2)}s`);
  }
});

test('a frame depends only on its time',()=>{
  const paint=painter(),hash=t=>createHash('sha1').update(paint(t).data()).digest('hex');
  const times=[2,10,32,56,74,103,110,117,130],first=times.map(hash);
  assert.deepEqual([...times].reverse().map(hash).reverse(),first);
  assert.equal(new Set(first).size,times.length);
});

test('the soundtrack fills the film without leaving it silent',()=>{
  const {levels}=mixAd(film);
  assert.equal(levels.length,film.seconds);
  levels.slice(0,-1).forEach((db,i)=>assert.ok(db>-49,`silence at ${i}s`));
});
