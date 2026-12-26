import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,makeCine} from '../lib/originals/cine.mjs';
import {mixAd} from '../lib/commercials/kit.mjs';
import {setCanvasFactory} from '../lib/commercials/canvas.mjs';
import film from '../lib/originals/films/ping-pong-heart.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';

globalThis.Path2D??=Path2D;
setCanvasFactory(createCanvas);

test('Ping Pong Heart runs for three minutes with readable, non-overlapping dialogue',()=>{
  assert.equal(film.id,'ping-pong-heart');
  assert.equal(film.title,'PING PONG HEART');
  assert.equal(film.seconds,180);
  let end=0;
  for(const {from,to,text,who} of film.lines){
    assert.ok(from>=end&&to<=film.seconds,text);
    assert.ok(to-from>=.6+text.length/20,text);
    assert.ok(who===null||Object.hasOwn(film.cast,who),text);
    end=to;
  }
});

test('the film draws distinct scenes and repeats frames after seeking',async()=>{
  const ep=castEpisode(film);
  await prepareRenderCast(ep);
  const ctx=createCanvas(320,180).getContext('2d');
  ctx.scale(.25,.25);
  const k=makeCine(ctx,film,ep);
  const paint=t=>{
    ctx.clearRect(0,0,1280,720);
    k.at(t);
    film.draw(k);
    k.captions();
    return Buffer.from(ctx.getImageData(0,0,320,180).data);
  };
  let before=paint(0);
  for(const t of [1.04,4,15,26,29,38,46,57,69,75.04,80,84,90,99,105,113,121,127,131,136,145,153,163,171,176,179.95]){
    const frame=paint(t);
    assert.ok(!before.equals(frame),`distinct picture at ${t}s`);
    assert.equal(frame[3],255,`opaque picture at ${t}s`);
    before=frame;
  }
  for(const t of [14,48,82,106.3,126.6,159,179.95]){
    const first=paint(t);
    paint(1);
    paint(170);
    assert.deepEqual(paint(t),first,`frame must depend only on time at ${t}s`);
  }
});

test('opening, battle, eyecatch, ending and preview all have audible score',()=>{
  const {levels}=mixAd(film);
  assert.equal(levels.length,180);
  assert.ok(levels.filter(db=>db>-40).length>=178,'mostly audible');
  for(const [from,to] of [[4,27],[62,81],[82,87],[97,123],[148,169],[169,180]]){
    assert.ok(levels.slice(from,to).filter(db=>db>-40).length>=to-from-1,`audible at ${from}–${to}s`);
  }
});
