import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,mixAd} from '../lib/commercials/kit.mjs';
import {makeCine,defineFilm} from '../lib/originals/cine.mjs';
import * as B from '../lib/originals/films/brick-and-shorty-art.mjs';

globalThis.Path2D??=Path2D;
const lines=[{from:1,to:5,who:'brick',text:'Portal time.'},{from:6,to:8,who:'shorty',text:'Okay!'}];
const paint=draw=>{
  const film=defineFilm({id:'t',title:'t',tagline:'t',seconds:60,draw,sound(){}}),k=makeCine(createCanvas(1280,720).getContext('2d'),film,castEpisode(film));
  for(const t of [0,1.3,4,9]){k.at(t);film.draw(k)}
};

test('the shared art module stays browser-safe',()=>{
  const source=readFileSync(new URL('../lib/originals/films/brick-and-shorty-art.mjs',import.meta.url),'utf8');
  assert.doesNotMatch(source,/from '(node:|@napi-rs)/);
});

test('both leads draw in every pose',()=>{
  paint(k=>{
    for(const pose of ['stand','walk','run','point','shoot','drink','panic','cheer','shrug','slump'])for(const draw of [B.brick,B.shorty])draw(k,640,660,{pose,talk:true,hold:'flask'});
  });
});

test('places, saucer, portals, gas and titles draw',()=>{
  paint(k=>{
    B.garage(k,{alarm:true});B.house(k);
    for(const name of B.WORLD_NAMES)B.world(k,name,{scroll:k.t*200});
    B.saucer(k,600,300,{talk:'shorty',beam:1});B.ufo(k,200,200);
    B.portal(k,900,400,{inside:q=>B.world(q,'candy')});B.portalShot(k,1,8,{x:100,y:500,tx:900,ty:400});B.portalWipe(k,4);
    B.gas(k,lines,300,500);B.titleCard(k,0,5,{number:1,title:'Test'});B.endCard(k,3);
  });
});

test('gas follows only Brick',()=>{
  assert.deepEqual(B.gasTimes(lines),[1.15,3]);
});

test('every sound helper uses a real recipe and stays inside the film',()=>{
  const film=defineFilm({id:'t',title:'t',tagline:'t',seconds:60,draw(){},sound(s){
    B.theme(s,0,6);
    ['garage','space','wonder','chase','danger','sneak','sad','triumph'].forEach((mood,i)=>B.music(s,mood,6+i*4,10+i*4));
    B.gasSounds(s,lines);B.portalSound(s,40);B.saucerSound(s,42,46);B.burp(s,48);B.gulp(s,50);
  }});
  assert.ok(mixAd(film).levels.length>0);
});

test('unknown names are rejected',()=>{
  assert.throws(()=>paint(k=>B.brick(k,0,0,{pose:'fly'})),/Unknown pose/);
  assert.throws(()=>paint(k=>B.shorty(k,0,0,{face:'blue'})),/Unknown face/);
  assert.throws(()=>paint(k=>B.world(k,'nowhere')),/Unknown world/);
  assert.throws(()=>B.alienCast('dragon'),/Unknown alien/);
});

for(const slug of ['sock-dimension','crystal-detention','mushroom-court','goo-zoo']){
  const id=`brick-and-shorty-${slug}`;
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
