import assert from 'node:assert/strict';
import test from 'node:test';
import {createCanvas} from '@napi-rs/canvas';
import film,{contact,render} from '../lib/originals/films/last-fry.mjs';
import {lines,combos,cues} from '../lib/originals/films/last-fry-clock.mjs';
test('The Last Fry: sync every contact with the guard and impact sound',()=>{
 for(const [from,to] of [[12,22],[28.85,41.42],[59.6,64.8]])for(const [t] of combos.filter(([t])=>t>from&&t<to)){
  const q=contact(t,from,to);
  assert.deepEqual(q.impact,q.guard);
  assert.deepEqual(q.impact,contact(t+.06,from,to).impact,'Hold the point of impact for at least three animation ticks');
  assert.ok(cues.some(([at,fx])=>at===t&&fx.startsWith('impact')));
 }
});
test('The Last Fry: captions fit the two-minute action clock',()=>{
 let end=0;
 for(const row of lines){assert.ok(row.from>=end&&row.to<=film.seconds);assert.ok(row.text.length<=15*(row.to-row.from));assert.ok(film.cast[row.who]);end=row.to}
 for(const [at] of cues)assert.ok(at>=0&&at<120);
});
test('Scrubbing does not change poses, particle paths or the camera',()=>{
 const cv=createCanvas(320,180),ctx=cv.getContext('2d');ctx.scale(.25,.25);
 const draw=t=>{render(ctx,t);return cv.toBuffer('image/png')};
 for(const t of [1,5,9.6,12.4,19,29,31.8,44,47.3,50,52,56,60,69,73,76,85,93,96,101,108,113,118]){
   const img=draw(t);assert.ok(img.length>2000);draw(0);assert.deepEqual(draw(t),img);
 }
});
