import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {setCanvasFactory} from '../lib/commercials/canvas.mjs';
import {mixAd} from '../lib/commercials/kit.mjs';
import {castEpisode,makeCine} from '../lib/originals/cine.mjs';
import neon,{LIT} from '../lib/originals/films/bumper-neon-city.mjs';
import vhs,{wobble} from '../lib/originals/films/bumper-retro-vhs.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';

globalThis.Path2D??=Path2D;
setCanvasFactory(createCanvas);

for(const [film,id] of [[neon,'bumper-neon-city'],[vhs,'bumper-retro-vhs']]){
  test(`${id} is a five-to-ten-second bumper that draws, sounds and repeats exactly`,async()=>{
    assert.equal(film.id,id);
    assert.equal(film.format,'bumper');
    assert.ok(film.seconds>=5&&film.seconds<=10);
    const episode=castEpisode(film);
    await prepareRenderCast(episode);
    const canvas=createCanvas(320,180),ctx=canvas.getContext('2d'),k=makeCine(ctx,film,episode);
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
    const first=paint(3);
    for(let t=0;t<film.seconds;t+=.5)assert.equal(paint(t)[(90*320+160)*4+3],255,`frame at ${t}s is painted`);
    assert.ok(first.equals(paint(3)),'a frame must depend only on its time');
    assert.ok(!first.equals(paint(7)),'the ident develops');
    const {levels}=mixAd(film);
    assert.equal(levels.length,film.seconds);
    assert.ok(levels.every(d=>d>-40),'audible throughout');
    let last=0;
    for(const {from,to,text} of film.lines){
      assert.ok(from>=last&&to<=film.seconds,`overlapping or late caption: ${text}`);
      assert.ok(to-from>=.6+text.length/20,`short caption: ${text}`);
      last=to;
    }
  });
}

test('neon letters catch one at a time, in order',()=>{
  assert.equal(LIT.length,'RizzTV'.length);
  LIT.slice(1).forEach((at,i)=>assert.ok(at>LIT[i]));
  assert.ok(LIT.at(-1)<neon.seconds-3,'the full name holds on screen');
});

test('the tape wobble settles and stays locked',()=>{
  assert.equal(wobble(.7),1);
  assert.ok(wobble(2)>wobble(3));
  for(const t of [4.4,6,8])assert.equal(wobble(t),0);
});
