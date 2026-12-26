import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {castEpisode,mixAd} from '../lib/commercials/kit.mjs';
import {defineFilm,makeCine} from '../lib/originals/cine.mjs';
import comingUpNext from '../lib/originals/films/bumper-coming-up-next.mjs';
import stayTuned from '../lib/originals/films/bumper-stay-tuned.mjs';

const entries=[
  ['bumper-coming-up-next',comingUpNext,'commercial_pop'],
  ['bumper-stay-tuned',stayTuned,'goose_honk']
];

function painter(film){
  const ctx=createCanvas(320,180).getContext('2d');
  const k=makeCine(ctx,film,castEpisode(film));
  return (t,x=0,y=0,w=320,h=180)=>{
    ctx.setTransform(.25,0,0,.25,0,0);
    k.at(t);
    film.draw(k);
    k.captions();
    return Buffer.from(ctx.getImageData(x,y,w,h).data);
  };
}

for(const [id,film,signatureCue] of entries){
  test(`${id} is a 5–10 second ident with no rig or dialogue dependencies`,()=>{
    assert.equal(film.id,id);
    assert.equal(film.format,'bumper');
    assert.ok(film.seconds>=5&&film.seconds<=10);
    assert.equal(film.editorial.mode,'fiction');
    assert.deepEqual(film.cast,{});
    assert.deepEqual(film.ads,[]);
    assert.deepEqual(film.lines,[]);
  });

  test(`${id} has scored, in-range effects and a deterministic reveal`,()=>{
    const effects=[],scores=[];
    film.sound({music:(tune,opts)=>scores.push({tune,opts}),q:(name,time)=>effects.push({name,time})});
    assert.equal(scores.length,1);
    assert.ok(scores[0].tune.melody.length>=2);
    assert.ok(effects.every(({time})=>time>=0&&time<film.seconds));
    assert.ok(effects.some(({name})=>name===signatureCue));
    const {levels}=mixAd(film);
    assert.equal(levels.length,film.seconds);
    assert.ok(levels.slice(0,-1).every(db=>db>-48),'no unintended silent seconds');

    const paint=painter(film);
    const end=paint(film.seconds-.1);
    assert.notDeepEqual(paint(0,88,39,144,63),paint(4,88,39,144,63),'the logo region changes');
    assert.deepEqual(paint(film.seconds-.1),end,'frames are independent of draw order');
  });
}

test('the bumper duration limits reject films outside 5–10 seconds',()=>{
  for(const seconds of [4.99,10.01]){
    assert.throws(()=>defineFilm({...comingUpNext,seconds}),/5 to 10 seconds/);
  }
});
