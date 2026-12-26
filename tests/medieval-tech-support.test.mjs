import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import film from '../lib/originals/films/medieval-tech-support.mjs';
import {makeCine,castEpisode} from '../lib/originals/cine.mjs';
import {mixAd,W,H} from '../lib/commercials/kit.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';

globalThis.Path2D??=Path2D;
const episode=castEpisode(film);await prepareRenderCast(episode);

function painter(log){
  const canvas=createCanvas(W,H),ctx=canvas.getContext('2d'),k=makeCine(ctx,film,episode,{log});
  return t=>{ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);ctx.save();k.at(t);k.captionStyle=null;film.draw(k);ctx.restore();k.captions();return canvas};
}

test('Ye Olde Helpdesk is a 165-second RizzTV Original with its medieval cast',()=>{
  assert.equal(film.id,'medieval-tech-support');
  assert.equal(film.title,'Ye Olde Helpdesk');
  assert.equal(film.seconds,165);
  assert.deepEqual(Object.values(film.cast).map(c=>c.name),['Aldous','Sir Reginald','Lady Isolde','King Roderick']);
});

test('subtitles are in order, do not overlap, and satisfy reading speed',()=>{
  assert.ok(film.lines.length>=25);
  film.lines.forEach((l,i)=>{
    assert.ok(l.from>=(film.lines[i-1]?.to??0),`"${l.text}" overlaps the line before it`);
    assert.ok(l.to<=film.seconds,`"${l.text}" ends past film duration`);
    assert.ok(l.to-l.from>=.6+l.text.length/20-.05,`"${l.text}" is too quick`);
    assert.ok(l.text.length<=90,`"${l.text}" exceeds 90 chars`);
  });
});

test('film sources are browser-safe and deterministic with no clocks or randomness',()=>{
  for(const name of ['medieval-tech-support.mjs','medieval-tech-support-art.mjs']){
    const source=readFileSync(new URL(`../lib/originals/films/${name}`,import.meta.url),'utf8');
    assert.doesNotMatch(source,/@napi-rs|['"]node:|Math\.random|Date\.now|new Date|performance\.now/,name);
  }
});

test('every sampled frame and credits card carry FICTION · SYNTHETIC',()=>{
  let labelled=false;
  const paint=painter(e=>{if(e.text==='FICTION · SYNTHETIC'&&e.alpha>.9)labelled=true});
  for(const t of [2,12,24,42,64,76,96,115,132,142,155,162]){
    labelled=false;paint(t);
    assert.ok(labelled,`no disclosure at ${t.toFixed(2)}s`);
  }
});

test('rendering is deterministic and depends only on time',()=>{
  const paint=painter(),hash=t=>createHash('sha1').update(paint(t).data()).digest('hex');
  const times=[2,13,22,42,65,78,105,116,132,143,155,162],first=times.map(hash);
  assert.deepEqual([...times].reverse().map(hash).reverse(),first);
  assert.equal(new Set(first).size,times.length);
});

test('the soundtrack is continuous through 165.0s without silent gaps',()=>{
  const {levels}=mixAd(film);
  assert.equal(levels.length,film.seconds);
  levels.slice(0,-1).forEach((db,i)=>assert.ok(db>-48,`silence at ${i}s (${db} dB)`));
});
