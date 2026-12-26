import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,mixAd} from '../lib/commercials/kit.mjs';
import {makeCine} from '../lib/originals/cine.mjs';
import {cast} from '../lib/shows/carry-on/world.mjs';
import {prepareCast} from '../public/core/tv-rigs.mjs';
import film from '../lib/originals/films/mall-walkers.mjs';

globalThis.Path2D??=Path2D;

test('mall-walkers metadata and cast',()=>{
  assert.equal(film.id,'mall-walkers');
  assert.equal(film.title,'MALL WALKERS 2099');
  assert.equal(film.tagline,'Three laps before the food court opens.');
  assert.equal(film.seconds,96);
  assert.equal(film.editorial.mode,'fiction');
  assert.deepEqual(film.cast,{m:cast.m,k:cast.k});
});

test('mall-walkers dialogue is ordered, readable, and consistent with the race',()=>{
  assert.ok(film.lines.length>=15);
  let end=0;
  for(const {from,to,who,text} of film.lines){
    assert.ok(from>=end&&to<=film.seconds,`time range for "${text}"`);
    assert.ok(to-from>=.6+text.length/20+.15,`reading time for "${text}"`);
    assert.ok(who===null||film.cast[who],`unknown speaker "${who}"`);
    end=to;
  }
  const dialogue=film.lines.map(l=>l.text).join(' ');
  assert.match(dialogue,/Orange Julius opens at 10:00 AM/);
  assert.match(dialogue,/Lap one.*Lap two.*Lap three.*A tie.*10:00 AM/);
  assert.ok(!film.lines.some(l=>l.from<72&&l.to>61),'finish replay lets picture and score carry the story');
});

test('mall-walkers content modules stay browser-safe and time-pure',()=>{
  for(const stem of ['mall-walkers','mall-walkers-art']){
    const source=readFileSync(new URL(`../lib/originals/films/${stem}.mjs`,import.meta.url),'utf8');
    assert.doesNotMatch(source,/['"]node:|@napi-rs\/canvas|Math\.random\s*\(/,stem);
  }
});

test('mall-walkers renders deterministic 320x180 frames with or without captions',async()=>{
  const episode=castEpisode(film);
  const joints={};
  for(const [side,x] of [['left',30],['right',70]]){
    ['shoulder','elbow','wrist','hip','knee','ankle'].forEach((name,i)=>{
      joints[`${side}_${name}`]=[x,60+i*25];
    });
  }
  const rig={canvas:[100,200],joints,sockets:{head_top:[50,0]},parts:{
    head:{path:'head.webp',pivot:[50,40],bounds:[30,0,70,40]},
    body:{path:'body.webp',pivot:[50,80],bounds:[20,40,80,140]}
  }};
  const sprite=(w,h)=>{
    const image=createCanvas(w,h),ctx=image.getContext('2d');
    ctx.fillStyle='#eee';
    ctx.fillRect(0,0,w,h);
    return image;
  };
  const head=sprite(40,40),body=sprite(60,100);
  const {errors}=await prepareCast(episode,{createCanvas,
    loadJson:async path=>path.endsWith('/rig.json')?rig:null,
    loadImage:async path=>path.endsWith('/head.webp')?head:path.endsWith('/body.webp')?body:null
  });
  assert.deepEqual(errors,[]);
  const canvas=createCanvas(320,180),ctx=canvas.getContext('2d'),k=makeCine(ctx,film,episode);
  const paint=t=>{
    ctx.setTransform(.25,0,0,.25,0,0);
    ctx.clearRect(0,0,1280,720);
    k.at(t);
    film.draw(k);
    assert.equal(k.t,t,'retimed pictures must restore the film clock');
    k.captions();
    return Buffer.from(ctx.getImageData(0,0,320,180).data);
  };
  const times=[1,5,10,15,19,24,29,32,36,40,45,50,55,59,63,67,70,74,79,86,90,94];
  const frames=times.map(paint);
  for(let i=times.length-1;i>=0;i--){
    assert.ok(frames[i].equals(paint(times[i])),`frame at ${times[i]}s depends on prior frames`);
    assert.ok(frames[i].some((v,j)=>j%4!==3&&v>90),`empty frame at ${times[i]}s`);
  }
  assert.notDeepEqual(frames[14],frames[16],'camera travels throughout the retimed finish');
});

test('mall-walkers music and effects cover every second of the film',()=>{
  const {left,right,levels}=mixAd(film);
  assert.equal(levels.length,film.seconds);
  assert.ok(levels.every(db=>db>-45),`quietest second measured ${Math.min(...levels)} dB`);
  assert.ok(left.length>0&&right.length===left.length);
  for(let i=0;i<left.length;i+=4800)assert.ok(Number.isFinite(left[i])&&Number.isFinite(right[i]));
});
