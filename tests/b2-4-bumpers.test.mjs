import assert from 'node:assert/strict';
import test from 'node:test';
import {createCanvas} from '@napi-rs/canvas';
import {mixAd} from '../lib/commercials/kit.mjs';
import {castEpisode,defineFilm,makeCine} from '../lib/originals/cine.mjs';
import sourdough from '../lib/originals/films/bumper-sourdough-rise.mjs';
import pipe from '../lib/originals/films/bumper-pipe-burst.mjs';

const bumpers=[
  {film:sourdough,id:'bumper-sourdough-rise',seconds:7.5,impact:'cork_pop',color:(r,g,b)=>r>225&&g>160&&r>b+25},
  {film:pipe,id:'bumper-pipe-burst',seconds:8,impact:'water_blast',color:(r,g,b)=>g>180&&b>190&&b>r+16}
];

function painter(film){
  const ctx=createCanvas(1280,720).getContext('2d');
  const k=makeCine(ctx,film,castEpisode(film));
  return (t)=>{
    ctx.clearRect(0,0,1280,720);
    k.at(t);
    film.draw(k);
    k.captions();
    return ctx.getImageData(326,211,628,161).data;
  };
}

function brightPixels(data,match){
  let count=0;
  for(let i=0;i<data.length;i+=4)if(match(data[i],data[i+1],data[i+2]))count++;
  return count;
}

for(const {film,id,seconds,impact,color} of bumpers){
  test(`${id} uses the bumper runtime and needs no dialogue or prepared cast`,()=>{
    assert.equal(film.id,id);
    assert.equal(film.format,'bumper');
    assert.equal(film.seconds,seconds);
    assert.deepEqual(film.cast,{});
    assert.deepEqual(film.ads,[]);
    assert.deepEqual(film.lines,[]);
    assert.throws(()=>defineFilm({...film,format:undefined}),/60 to 180 seconds/);
  });

  test(`${id} reveals and holds a bright station mark, independent of frame order`,()=>{
    const paint=painter(film),end=seconds-1/24;
    const settled=paint(end),opening=paint(0);
    assert.ok(brightPixels(opening,color)<300);
    assert.ok(brightPixels(settled,color)>2000);
    assert.ok(brightPixels(paint(end-1.25),color)>2000);
    assert.deepEqual(paint(end),settled);
  });

  test(`${id} mixes an original score and an impact cue without an empty or clipped second`,()=>{
    const music=[],effects=[];
    film.sound({music:(tune)=>music.push(tune),q:(recipe,at)=>effects.push({recipe,at}),bed(){}});
    assert.equal(music.length,1);
    assert.ok(music[0].melody.length>1);
    assert.ok(effects.some(({recipe})=>recipe===impact));
    assert.ok(effects.every(({at})=>at>=0&&at<seconds));
    const {levels,left,right}=mixAd(film);
    assert.equal(levels.length,Math.ceil(seconds));
    assert.ok(levels.every(db=>db>-48));
    for(const channel of [left,right]){
      assert.equal(channel.length,seconds*48000);
      assert.ok(channel.every(sample=>Math.abs(sample)<1));
    }
  });
}
