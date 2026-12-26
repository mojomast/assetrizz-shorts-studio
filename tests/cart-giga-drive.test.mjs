import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {setCanvasFactory} from '../lib/commercials/canvas.mjs';
import {mixAd} from '../lib/commercials/kit.mjs';
import {castEpisode,makeCine} from '../lib/originals/cine.mjs';
import film from '../lib/originals/films/cart-giga-drive.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';

globalThis.Path2D??=Path2D;
setCanvasFactory(createCanvas);

test('Cart Giga-Drive identifies itself as a three-minute Original and times every line',()=>{
  assert.equal(film.id,'cart-giga-drive');
  assert.equal(film.title,'CART GIGA-DRIVE');
  assert.equal(film.seconds,180);
  assert.equal(film.editorial.mode,'fiction');
  let last=0;
  for(const {from,to,who,text} of film.lines){
    assert.ok(from>=last&&to<=film.seconds&&to-from>=.6+text.length/20);
    assert.ok(film.cast[who]);
    last=to;
  }
});

test('Cart Giga-Drive draws each phase and remains seekable on one canvas',async()=>{
  const episode=castEpisode(film);
  await prepareRenderCast(episode);
  const canvas=createCanvas(320,180),ctx=canvas.getContext('2d'),k=makeCine(ctx,film,episode);
  ctx.scale(.25,.25);
  const paint=t=>{
    ctx.clearRect(0,0,1280,720);
    k.at(t);
    film.draw(k);
    k.captions();
    return Buffer.from(ctx.getImageData(0,0,320,180).data);
  };
  const times=[0,2,3,5.9,12,15,24,27,32,37,41,51,57,61,65,71,83,85.84,88,91,94,98,100.04,103,107,111,118,124,128,131,135,136.6,137.8,139,143,145,157,170,175,179.95];
  const frames=times.map(paint);
  assert.equal(frames[0][3],255,'cold open paints an opaque picture');
  assert.equal(new Set(frames.map(b=>b.toString('base64'))).size,times.length);
  for(const i of [3,12,17,24,27,34,36])assert.deepEqual(paint(times[i]),frames[i],`frame at ${times[i]}s must depend only on time`);
});

test('Cart Giga-Drive schedules supported cues and scores the full episode',()=>{
  const options=new Set(['gain','pan','rate','to','fadeOut']);
  film.sound({
    bed(){},music(){},q(id,at,opts){
      assert.ok(Object.keys(opts).every(key=>options.has(key)),id);
      assert.ok(opts.to==null||(opts.to>at&&opts.to<=film.seconds),id);
    },
  });
  const {levels}=mixAd(film);
  assert.equal(levels.length,film.seconds);
  assert.ok(levels.filter(db=>db>-40).length>=film.seconds-2,'mostly audible');
});
