import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,mixAd} from '../lib/commercials/kit.mjs';
import {makeCine,defineFilm} from '../lib/originals/cine.mjs';
import * as A from '../lib/originals/films/outrun-the-pack-art.mjs';

globalThis.Path2D??=Path2D;
const names=Object.keys(A.KIDS),packs=Object.keys(A.PACKS);
const paint=draw=>{
  const film=defineFilm({id:'t',title:'t',tagline:'t',seconds:60,draw,sound(){}}),k=makeCine(createCanvas(1280,720).getContext('2d'),film,castEpisode(film));
  for(const t of [0,1.3,4,9]){k.at(t);film.draw(k)}
};

test('the shared art module stays browser-safe',()=>{
  const source=readFileSync(new URL('../lib/originals/films/outrun-the-pack-art.mjs',import.meta.url),'utf8');
  assert.doesNotMatch(source,/from '(node:|@napi-rs)/);
});

test('every kid pose, pack and arena draws',()=>{
  paint(k=>{
    A.studio(k);
    for(const pose of ['stand','run','jump','cheer','cower','climb','point','sneak'])A.team(k,names,640,620,{pose,talk:true});
    for(const id of packs){A.arena(k,A.PACKS[id].arena,{scroll:k.t*200});A.pack(k,id,500,620,{run:1});A.packCard(k,id,0,10)}
    A.croc(k,400,560,{swim:true});A.eyes(k,[[100,100]]);
  });
});

test('every piece of show furniture draws',()=>{
  paint(k=>{
    A.titleCard(k,0,3,{number:1,title:'Wolves'});
    A.wheel(k,{from:0,land:3,pick:'crocs'});
    A.clock(k,0,8);A.hud(k,['Pip','Juno'],{Pip:'safe'});A.exitGate(k,900,600,{open:.5});
    A.stamp(k,'ESCAPED!',1);A.podium(k,['Pip','Juno','Mo']);A.endCard(k,3,{prize:'A Trophy',next:'Next time'});
  });
});

test('every sound helper uses a real recipe and stays inside the film',()=>{
  const film=defineFilm({id:'t',title:'t',tagline:'t',seconds:60,draw(){},sound(s){
    A.theme(s,0,6);
    for(const mood of ['thinking','villain','chase','bonus','winner'])A.music(s,mood,6,12);
    A.wheelSound(s,12,16);A.countdown(s,24);A.escaped(s,30);A.footsteps(s,32,34);
    packs.forEach((id,i)=>A.call(s,id,40+i*2));
  }});
  assert.ok(mixAd(film).levels.length>0);
});

test('unknown names are rejected',()=>{
  assert.throws(()=>paint(k=>A.kid(k,'Zed',0,0)),/Unknown kid/);
  assert.throws(()=>paint(k=>A.kid(k,'Pip',0,0,{pose:'fly'})),/Unknown pose/);
  assert.throws(()=>paint(k=>A.animal(k,'bears',0,0)),/Unknown pack/);
});

for(const pack of ['wolves','lions','crocs','hyenas']){
  const id=`outrun-the-pack-${pack}`;
  test(`episode ${id} is a complete, browser-safe 150 second film`,async()=>{
    const url=new URL(`../lib/originals/films/${id}.mjs`,import.meta.url),film=(await import(url)).default;
    assert.equal(film.id,id);
    assert.ok(film.title&&film.tagline);
    assert.equal(film.seconds,150);
    assert.ok(film.lines.length>0);
    assert.equal(typeof film.draw,'function');
    assert.equal(typeof film.sound,'function');
    assert.doesNotMatch(readFileSync(url,'utf8'),/(from\s*|import\s*\(?\s*)['"](node:|@napi-rs\/canvas)/);
  });
}
