import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createCanvas} from '@napi-rs/canvas';
import film from '../lib/originals/films/shadow-tax.mjs';
import {makeCine,castEpisode,W,H} from '../lib/originals/cine.mjs';
import {mixAd} from '../lib/commercials/kit.mjs';

function painter(){
  const canvas=createCanvas(320,180),ctx=canvas.getContext('2d');
  const k=makeCine(ctx,film,castEpisode(film));
  return {
    k,
    paint(t){
      ctx.setTransform(320/W,0,0,180/H,0,0);
      ctx.clearRect(0,0,W,H);
      ctx.save();k.at(t);k.captionStyle=null;film.draw(k);ctx.restore();
      k.captions();
      return canvas.data();
    }
  };
}

test('Shadow Puppet Tax Season is a 96-second Original starring Matthew and Kyle',()=>{
  assert.equal(film.id,'shadow-tax');
  assert.equal(film.title,'SHADOW PUPPET TAX SEASON');
  assert.equal(film.tagline,'Every receipt casts a shadow.');
  assert.equal(film.seconds,96);
  assert.equal(film.editorial.mode,'fiction');
  assert.deepEqual(Object.values(film.cast).map(c=>c.name),['Matthew','Kyle']);
});

test('subtitles are ordered, nonoverlapping and held for reading, with a silent title and credits',()=>{
  assert.ok(film.lines.length>0);
  for(const [i,l] of film.lines.entries()){
    assert.ok(l.from>=(film.lines[i-1]?.to??0),`"${l.text}" overlaps the preceding line`);
    assert.ok(l.to<=film.seconds);
    assert.ok(film.cast[l.who]);
    assert.ok(l.text.length&&l.text.length<=90);
    assert.ok(l.to-l.from>=.6+l.text.length/20+.15,`"${l.text}" is too quick`);
    assert.ok(l.to<=10||l.from>=16);
    assert.ok(l.to<=84||l.from>=91);
  }
});

test('the film and art sources do not import Node packages or read clocks or randomness',()=>{
  for(const file of ['shadow-tax.mjs','shadow-tax-art.mjs']){
    const source=readFileSync(new URL(`../lib/originals/films/${file}`,import.meta.url),'utf8');
    assert.doesNotMatch(source,/['"]node:|@napi-rs\/canvas|Math\.random|Date\.now|new Date|performance\.now/,file);
  }
});

test('320x180 render is deterministic across viewing order, including the frozen orbit',()=>{
  const {paint}=painter();
  const hash=t=>createHash('sha256').update(paint(t)).digest('hex');
  const times=[0,5,10,13,18,21,27,35.999,36,54,59.999,60,63.5,65,69,73.999,74,79,84,91,95.95];
  const first=times.map(hash);
  assert.deepEqual([...times].reverse().map(hash).reverse(),first);
  assert.equal(new Set(first).size,times.length);
});

test('the widescreen camera moves over the same frozen puppet time and restores the subtitle clock',()=>{
  const {k,paint}=painter(),freeze=[],cameras=[],ratios=[];
  const stage3d=k.stage3d,letterbox=k.letterbox;
  k.stage3d=(camera,...rest)=>{freeze.push(k.t);cameras.push(camera);stage3d(camera,...rest)};
  k.letterbox=ratio=>{ratios.push(ratio);letterbox(ratio)};
  paint(64);assert.equal(k.t,64);
  paint(70);assert.equal(k.t,70);
  paint(74);assert.equal(k.t,74);
  assert.deepEqual(freeze,[63.5,63.5]);
  assert.notDeepEqual(cameras[0],cameras[1]);
  assert.deepEqual(ratios,[2.39,2.39]);
});

test('mixAd has no silent seconds, including the freeze and final beat',()=>{
  const {levels}=mixAd(film);
  assert.equal(levels.length,film.seconds);
  levels.forEach((db,i)=>assert.ok(db>-49,`silence at ${i}s (${db} dB)`));
});
