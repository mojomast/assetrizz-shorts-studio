import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {castEpisode,chip,makeKit,mixAd} from '../lib/commercials/kit.mjs';
import megaSock from '../lib/commercials/ads/ad-mega-sock.mjs';
import thunderBrew from '../lib/commercials/ads/ad-thunderbrew-cola.mjs';

for(const [ad,id,beats] of [
  [megaSock,'ad-mega-sock',[[1.2,'Sock math.'],[3,'One sock.'],[6.5,'Whole family.'],[8.5,'Take turns walking.'],[14,'Dryer sold as real estate.']]],
  [thunderBrew,'ad-thunderbrew-cola',[[1.5,'cola.'],[4,'Thunder.'],[7.3,'Still sealed.'],[9.4,'psst.'],[14,'Six-pack. Whole zip code.']]],
])test(`${id} draws its story beats deterministically and has a full-length score`,()=>{
  assert.equal(ad.id,id);
  assert.equal(ad.seconds,15);
  const episode=castEpisode(ad);
  assert.deepEqual(episode.stage.actors,[],'vector spots need no external characters');
  assert.deepEqual(episode.lines,[],'no spoken dialogue');
  const canvas=createCanvas(320,180),ctx=canvas.getContext('2d');
  const copy=[];
  const k=makeKit(ctx,ad,episode,{log:e=>{if(e.alpha>.55&&!e.small)copy.push(e.text)}});
  const paint=t=>{
    ctx.resetTransform();
    ctx.clearRect(0,0,320,180);
    ctx.scale(.25,.25);
    copy.length=0;
    ctx.save();k.at(t);ad.draw(k);ctx.restore();
    chip(k);
    return canvas.toBuffer('image/png');
  };
  const start=paint(0),end=paint(14.99);
  assert.notDeepEqual(start,end);
  for(const [t,line] of beats){
    const frame=paint(t);
    assert.ok(copy.includes(line),`missing "${line}" at ${t}s`);
    paint(14.5);
    assert.deepEqual(paint(t),frame);
  }
  const {levels,left,right}=mixAd(ad);
  assert.equal(levels.length,ad.seconds);
  assert.ok(levels.every(db=>db>-48),'no silent seconds');
  assert.ok(left.every(sample=>Number.isFinite(sample)&&Math.abs(sample)<.9));
  assert.ok(right.every(sample=>Number.isFinite(sample)&&Math.abs(sample)<.9));
});

test('ThunderBrew rumbles before its pull-tab pop',()=>{
  const events=[];
  thunderBrew.sound({music(){},bed(){},q:(id,time)=>events.push({id,time})});
  const pop=events.find(event=>event.id==='commercial_pop');
  assert.ok(pop);
  assert.ok(events.some(event=>event.id==='thunder_roll'&&event.time<pop.time));
});
