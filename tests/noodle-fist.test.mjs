import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {makeCine,castEpisode} from '../lib/originals/cine.mjs';
import {mixAd} from '../lib/commercials/kit.mjs';
import {setCanvasFactory} from '../lib/commercials/canvas.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';
import film from '../lib/originals/films/noodle-fist.mjs';

globalThis.Path2D??=Path2D;
setCanvasFactory(createCanvas);

test('Noodle Fist runs for 180 seconds and its film modules have no direct Node imports',()=>{
  assert.equal(film.id,'noodle-fist');
  assert.equal(film.seconds,180);
  const forbiddenImport=/(?:\bfrom\s+|\bimport\s*(?:\(\s*)?)['"](?:@napi-rs\/canvas|node:[^'"]+)['"]/;
  for(const file of ['noodle-fist.mjs','noodle-fist-art.mjs']){
    const source=readFileSync(new URL(`../lib/originals/films/${file}`,import.meta.url),'utf8');
    assert.doesNotMatch(source,forbiddenImport,file);
  }
});

test('Noodle Fist draws distinct shots and repeats frames exactly out of order',async()=>{
  const episode=castEpisode(film);
  await prepareRenderCast(episode);
  const canvas=createCanvas(320,180);
  const ctx=canvas.getContext('2d');
  const k=makeCine(ctx,film,episode);
  const paint=t=>{
    ctx.setTransform(.25,0,0,.25,0,0);
    ctx.globalAlpha=1;
    ctx.clearRect(0,0,1280,720);
    k.at(t);
    k.captionStyle=null;
    ctx.save();
    film.draw(k);
    ctx.restore();
    k.captions();
    return Buffer.from(ctx.getImageData(0,0,320,180).data);
  };
  const shots=[
    ['cold open',.9],['opening title',23],['tournament',29],['knife impact',45],
    ['eyecatch',86],['Kyle’s turn',110],['cosmic birth',124.7],['cosmic kaleidoscope',134.08],
    ['ending credits',160],['next episode',175],['preview freeze',178]
  ];
  let previous;
  for(const [shot,t] of shots){
    const frame=paint(t);
    if(previous) assert.ok(!frame.equals(previous),`${shot} should draw a different frame`);
    paint(t<90?146:15);
    assert.ok(frame.equals(paint(t)),`${shot} at ${t}s should repeat exactly`);
    previous=frame;
  }
});

test('Noodle Fist soundtrack is mostly audible throughout the film',()=>{
  const {levels}=mixAd(film);
  assert.equal(levels.length,180);
  assert.ok(levels.filter(d=>d>-40).length>=175,'mostly audible');
});
