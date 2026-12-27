import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {makeCine,castEpisode} from '../lib/originals/cine.mjs';
import {asset} from '../lib/assets/index.mjs';
import {catalog} from '../lib/sound-library.mjs';
import film from '../lib/originals/films/the-moon-job.mjs';
import {voices,music} from '../lib/originals/films/the-moon-job-clock.mjs';
globalThis.Path2D??=Path2D;
test('Dialogue fits the picture and all cast, effect and score references resolve',()=>{
  const sounds=new Set(catalog().map(c=>c.id));let prev=0;
  for(const l of film.lines){
    assert.ok(l.from>=prev&&l.to<=film.seconds);prev=l.to;
    assert.ok(l.text.length<=15*(l.to-l.from),l.text);assert.ok(film.cast[l.who]&&voices[l.who]);
  }
  const check=(id,t)=>{assert.ok(sounds.has(id),id);assert.ok(t>=0&&t<film.seconds)};
  let n=0;
  film.sound({bed:check,q:check,music(tune,o){assert.ok(tune&&o.from<o.to&&o.to<=film.seconds);n++}});
  assert.equal(n,music.length);assert.ok(new Set(music.map(([id])=>asset(id).source)).size>=4);
});
test('All cuts render, and jumping backward across the swap and hatch preserves the frame',()=>{
  const canvas=createCanvas(400,225),ctx=canvas.getContext('2d');ctx.scale(400/1280,400/1280);
  const k=makeCine(ctx,film,castEpisode(film));
  function paint(t){ctx.save();k.at(t);film.draw(k);k.captions();ctx.restore();return canvas.toBuffer('image/png')}
  const shots=film.cuts.slice(1).map((end,i)=>{const t=(film.cuts[i]+end)/2,img=paint(t);assert.ok(img.length>1500,`Empty shot at ${t}`);return [t,img]});
  for(const [t,img] of shots.reverse())assert.deepEqual(paint(t),img,`Non-deterministic shot at ${t}`);
  for(const t of [0,2.43,14.5,29.12,45.12,52.3,77.22,98.36,119.97])paint(t);
});
