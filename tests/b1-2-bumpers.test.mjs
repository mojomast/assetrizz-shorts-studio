import assert from 'node:assert/strict';
import test from 'node:test';
import {createCanvas} from '@napi-rs/canvas';
import {castEpisode,defineFilm,makeCine} from '../lib/originals/cine.mjs';
import {mixAd} from '../lib/commercials/kit.mjs';
import channelSurf from '../lib/originals/films/bumper-channel-surf.mjs';
import couchDive from '../lib/originals/films/bumper-couch-dive.mjs';

for(const [film,id,reveal,caption,cue,hit] of [
  [channelSurf,'bumper-channel-surf',4,'GOOD SIGNAL. QUESTIONABLE PROGRAMMING.','station_channel_switch',4],
  [couchDive,'bumper-couch-dive',2.75,'LAND ON SOMETHING GOOD.','impact_thud',2.5]
]){
  test(`${id} is a self-contained five-to-ten-second station ident`,()=>{
    assert.equal(film.id,id);
    assert.equal(film.format,'bumper');
    assert.equal(film.editorial.mode,'fiction');
    assert.ok(film.seconds>=5&&film.seconds<=10);
    assert.deepEqual(film.lines,[]);
    assert.deepEqual(film.ads,[]);
    assert.throws(()=>defineFilm({...film,seconds:11}),/5 to 10 seconds/);
  });

  test(`${id} reveals the station and holds a deterministic end card`,()=>{
    const canvas=createCanvas(320,180),ctx=canvas.getContext('2d');
    const visible=new Set();
    const k=makeCine(ctx,film,castEpisode(film),{log:e=>visible.add(e.text)});
    function frame(t){
      visible.clear();
      ctx.setTransform(.25,0,0,.25,0,0);
      k.at(t);
      film.draw(k);
      return canvas.toBuffer('image/png');
    }
    const first=frame(0);
    assert.ok(!visible.has('RizzTV'));
    frame(reveal);
    assert.ok(visible.has('RizzTV'));
    const last=frame(film.seconds-.05);
    assert.ok(visible.has('RizzTV'));
    assert.ok(visible.has(caption));
    assert.notDeepEqual(first,last);
    assert.deepEqual(frame(0),first);
  });

  test(`${id} has a scored reveal and timed sound effects`,()=>{
    const music=[],effects=[];
    film.sound({music:(tune,opts)=>music.push({tune,...opts}),q:(recipe,at)=>effects.push({recipe,at})});
    assert.ok(music.some(m=>m.from===reveal&&m.tune.melody.length>0));
    assert.ok(effects.some(e=>e.recipe===cue&&e.at===hit));
    assert.ok(effects.every(e=>e.at>=0&&e.at<film.seconds));
    const mix=mixAd(film);
    assert.equal(mix.levels.length,Math.ceil(film.seconds));
    assert.ok(mix.levels.slice(0,-1).every(level=>level>-48));
  });
}
