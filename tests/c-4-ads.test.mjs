import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {castEpisode,makeKit,mixAd} from '../lib/commercials/kit.mjs';
import quackers from '../lib/commercials/ads/ad-quackers-snacks.mjs';
import gravel from '../lib/commercials/ads/ad-gravel-gourmet.mjs';

function frame(ad,t){
  const canvas=createCanvas(320,180),ctx=canvas.getContext('2d'),copy=[];
  ctx.scale(.25,.25);
  const k=makeKit(ctx,ad,castEpisode(ad),{log:entry=>{
    if(entry.alpha>=.55)copy.push(entry.text);
  }});
  k.at(t);
  ad.draw(k);
  return {copy,pixels:Buffer.from(ctx.getImageData(0,0,320,180).data.buffer)};
}

for(const [ad,id,punchline,leadIn,after] of [
  [quackers,'ad-quackers-snacks','Even the dip quacks.','IT QUACKS.',4.4],
  [gravel,'ad-gravel-gourmet','Serves one driveway.','Pair with',9.8]
]){
  test(`${ad.title} is a deterministic, scored 15-second spot with a late payoff`,()=>{
    assert.equal(ad.id,id);
    assert.equal(ad.seconds,15);
    assert.deepEqual(castEpisode(ad).lines,[]);
    const opening=frame(ad,.75),demo=frame(ad,after),logo=frame(ad,12),payoff=frame(ad,13.25),last=frame(ad,14.95);
    assert.notDeepEqual(opening.pixels,demo.pixels);
    assert.ok(demo.copy.includes(leadIn));
    assert.ok(logo.copy.includes(ad.tagline));
    assert.ok(!logo.copy.includes(punchline));
    assert.ok(payoff.copy.includes(punchline) && last.copy.includes(punchline));
    assert.deepEqual(frame(ad,13.25),payoff);
    const {levels}=mixAd(ad);
    assert.equal(levels.length,ad.seconds);
    assert.ok(levels.every(db=>db>-48),'no full second of dead air');
  });
}

test('Gravel Gourmet identifies the stones as decorative and not edible throughout',()=>{
  for(let t=0;t<gravel.seconds;t+=.5){
    assert.ok(frame(gravel,t).copy.includes('DECORATIVE STONE  /  DO NOT EAT'),`missing warning at ${t}s`);
  }
});
