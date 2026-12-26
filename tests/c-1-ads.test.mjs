import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {setCanvasFactory} from '../lib/commercials/canvas.mjs';
import {castEpisode,chip,makeKit,mixAd} from '../lib/commercials/kit.mjs';
import crunchwood from '../lib/commercials/ads/ad-crunchwood-cereal.mjs';
import glowpaw from '../lib/commercials/ads/ad-glowpaw-pet-lamp.mjs';

globalThis.Path2D??=Path2D;
setCanvasFactory(createCanvas);

const cases=[
  [crunchwood,'ad-crunchwood-cereal','Crunchwood',[
    [1.6,'Oats too','soft?'],[4.8,'Artisanal','bark.'],[8.2,'Aged 80','winters.'],[10.7,'Breakfast with bite.'],[14,'Includes a tiny saw.']
  ]],
  [glowpaw,'ad-glowpaw-pet-lamp','GlowPaw',[
    [1.6,'Lost your','cat?'],[4.8,'Light the','pet.'],[8.2,'There goes the block.'],[10.3,'Orbit says hi.'],[14,'Satellite sold separately.']
  ]]
];

for(const [ad,id,title,beats] of cases){
  test(`${title} draws its story beats in order and repeats frames exactly`,()=>{
    assert.equal(ad.id,id);
    assert.equal(ad.title,title);
    assert.equal(ad.seconds,15);
    assert.equal(ad.editorial.mode,'fiction');
    const ctx=createCanvas(320,180).getContext('2d');
    const visible=new Set();
    const k=makeKit(ctx,ad,castEpisode(ad),{log:({text,alpha})=>{if(alpha>=.55)visible.add(text)}});
    const paint=t=>{
      visible.clear();
      ctx.setTransform(.25,0,0,.25,0,0);
      k.at(t);
      ad.draw(k);
      chip(k);
      return ctx.getImageData(0,0,320,180).data;
    };
    const punchline=beats.at(-1)[1];
    const first=paint(beats[0][0]);
    let previous=first;
    for(const [i,[t,...copy]] of beats.entries()){
      const image=paint(t);
      for(const line of copy)assert.ok(visible.has(line),`missing "${line}" at ${t}s (saw ${[...visible].join(', ')})`);
      assert.equal(visible.has(punchline),i===beats.length-1,'save the punchline for the end');
      if(i)assert.notDeepEqual(image,previous);
      previous=image;
    }
    assert.deepEqual(paint(beats[0][0]),first);
  });

  test(`${title} has audio through the end card`,()=>{
    const {levels}=mixAd(ad);
    assert.equal(levels.length,ad.seconds);
    assert.ok(levels.every(db=>Number.isFinite(db)&&db>-40),levels.join(' '));
  });
}
