import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {setCanvasFactory} from '../lib/commercials/canvas.mjs';
import {mixAd} from '../lib/commercials/kit.mjs';
import {castEpisode,makeCine} from '../lib/originals/cine.mjs';
import film from '../lib/originals/films/space-hoa.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';

globalThis.Path2D??=Path2D;
setCanvasFactory(createCanvas);

test('SPACE HOA draws, sounds and repeats exactly',async()=>{
  assert.equal(film.id,'space-hoa');
  assert.equal(film.title,'SPACE HOA');
  assert.equal(film.seconds,150);
  const episode=castEpisode(film);
  await prepareRenderCast(episode);
  const canvas=createCanvas(320,180),ctx=canvas.getContext('2d');
  const k=makeCine(ctx,film,episode);
  const paint=t=>{
    ctx.resetTransform();
    ctx.clearRect(0,0,320,180);
    ctx.scale(.25,.25);
    k.at(t);
    k.captionStyle=null;
    film.draw(k);
    k.captions();
    return Buffer.from(ctx.getImageData(0,0,320,180).data);
  };
  const first=paint(75);
  for(let t=0;t<film.seconds;t+=1.5){
    const pixels=paint(t);
    assert.equal(pixels[(90*320+160)*4+3],255,`frame at ${t}s is painted`);
  }
  assert.ok(first.equals(paint(75)),'a frame must depend only on its time');
  assert.ok(!first.equals(paint(124)),'the launch is distinct from the evidence shot');
  const {levels}=mixAd(film);
  assert.equal(levels.length,film.seconds);
  assert.ok(levels.filter(d=>d>-40).length>=film.seconds-4,'mostly audible');
});

test('SPACE HOA captions leave pauses, identify speakers and fit the reading budget',()=>{
  let last=0,pauses=0;
  for(const {from,to,who,text} of film.lines){
    assert.ok(from>=last,`overlapping or unordered caption: ${text}`);
    assert.ok(to<=film.seconds);
    assert.ok(who===null||Object.hasOwn(film.cast,who),`unknown speaker: ${who}`);
    assert.ok(text.trim()&&to-from>=.6+text.length/20,`short or empty caption: ${text}`);
    if(from>last)pauses++;
    last=to;
  }
  assert.ok(pauses>0&&last<film.seconds,'room for silent beats and credits');
});
