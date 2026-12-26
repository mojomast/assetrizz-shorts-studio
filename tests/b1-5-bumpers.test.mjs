import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {castEpisode,defineFilm,makeCine,W,H} from '../lib/originals/cine.mjs';
import {mixAd} from '../lib/commercials/kit.mjs';
import {RATE} from '../lib/commercials/music.mjs';
import popcorn from '../lib/originals/films/bumper-popcorn-pop.mjs';
import afterDark from '../lib/originals/films/bumper-after-dark.mjs';

function painter(film){
  const c=createCanvas(W/4,H/4),ctx=c.getContext('2d'),labels=[];
  const k=makeCine(ctx,film,castEpisode(film),{log:({text})=>labels.push(text)});
  return t=>{
    labels.length=0;
    ctx.setTransform(.25,0,0,.25,0,0);
    k.at(t);
    film.draw(k);
    k.captions();
    return {pixels:Buffer.from(ctx.getImageData(0,0,c.width,c.height).data),labels:[...labels]};
  };
}

for(const [film,id] of [[popcorn,'bumper-popcorn-pop'],[afterDark,'bumper-after-dark']]){
  test(`${id} loads as a self-contained fictional bumper and enforces its duration window`,()=>{
    assert.equal(film.id,id);
    assert.equal(film.format,'bumper');
    assert.equal(film.editorial.mode,'fiction');
    assert.ok(film.seconds>=5&&film.seconds<=10);
    assert.deepEqual(film.lines,[]);
    assert.deepEqual(film.ads,[]);
    assert.deepEqual(castEpisode(film).stage.actors,[]);
    for(const seconds of [4.99,10.01])
      assert.throws(()=>defineFilm({...film,seconds}),/runs 5 to 10 seconds/);
  });

  test(`${id} draws changed and deterministic full frames, with a readable end card`,()=>{
    const paint=painter(film),start=paint(0),mid=paint(2.4),end=paint(film.seconds-.05);
    assert.deepEqual(start.labels,['FICTION · SYNTHETIC']);
    assert.deepEqual(end.labels,film===popcorn?['FICTION · SYNTHETIC','POPPED TO ORDER']:['FICTION · SYNTHETIC','RizzTV','AFTER DARK']);
    assert.notDeepEqual(start.pixels,mid.pixels);
    assert.notDeepEqual(mid.pixels,end.pixels);
    assert.deepEqual(paint(2.4),mid);
    for(const {pixels} of [start,mid,end]){
      for(let i=3;i<pixels.length;i+=4)assert.equal(pixels[i],255);
    }
    if(film===popcorn){
      for(let group=0;group<6;group++){
        const countPuffs=({pixels})=>{
          let visible=0;
          for(let y=60;y<108;y++)for(let x=53+group*36.5;x<85+group*36.5;x++){
            const i=(y*(W/4)+Math.floor(x))*4;
            if(pixels[i]>220&&pixels[i+1]>166)visible++;
          }
          return visible;
        };
        assert.equal(countPuffs(start),0);
        assert.ok(countPuffs(end)>80,`letter ${group+1} has settled popcorn`);
      }
    }
  });

  test(`${id} mixes original score and synchronized effects for its full runtime`,()=>{
    const music=[],effects=[];
    film.sound({music:(tune,timing)=>music.push({tune,...timing}),q:(name,at)=>effects.push({name,at})});
    assert.ok(music[0].tune.melody.length>=2);
    assert.equal(music[0].to,film.seconds);
    if(film===popcorn){
      const pops=effects.filter(e=>e.name==='cork_pop').map(e=>e.at);
      assert.equal(pops.length,6);
      assert.deepEqual(pops.slice(1).map((at,i)=>at-pops[i]),Array(5).fill(60/music[0].tune.bpm));
    }else{
      const hoots=music.slice(1);
      assert.equal(hoots.length,2);
      assert.ok(hoots.every(h=>h.tune.melody.some(m=>m.voice==='whistle')));
      assert.ok(effects.some(e=>e.name==='reverse_swell'&&e.at>hoots[1].from));
    }
    const {left,right,levels}=mixAd(film);
    assert.equal(left.length,film.seconds*RATE);
    assert.equal(right.length,left.length);
    assert.equal(levels.length,Math.ceil(film.seconds));
    assert.ok(levels.every(db=>db>-42));
    assert.ok(left.every(sample=>Number.isFinite(sample)&&Math.abs(sample)<1));
    assert.ok(right.every(sample=>Number.isFinite(sample)&&Math.abs(sample)<1));
  });
}
