import assert from 'node:assert/strict';
import test from 'node:test';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,makeCine} from '../lib/originals/cine.mjs';
import film from '../lib/originals/films/hive-minded.mjs';
import {visitor,visitPeriod} from '../lib/originals/films/hive-minded-art.mjs';
import {beatSeconds,lessonEnd,lessons,lessonStart,linesPerLesson} from '../lib/originals/films/hive-minded-script.mjs';

const places=['apiary','inspect','mites','truck','shed','forage','honeyhouse'];
function screen(){
  globalThis.Path2D??=Path2D;
  const canvas=createCanvas(320,180),ctx=canvas.getContext('2d');
  const k=makeCine(ctx,film,castEpisode(film));
  const paint=t=>{ctx.setTransform(.25,0,0,.25,0,0);k.at(t);film.draw(k)};
  return {canvas,ctx,k,paint};
}

test('Hive Minded is a ten-minute fictional special with a single readable dialogue track',()=>{
  assert.equal(film.id,'hive-minded');
  assert.equal(film.seconds,600);
  assert.equal(film.format,'special');
  assert.equal(film.editorial.mode,'fiction');
  assert.equal(film.cast.augie.name,'Augie Penrose');
  assert.equal(lessons.length,10);
  assert.equal(lessonEnd,574);
  assert.equal(film.lines.length,1+lessons.length*linesPerLesson);
  assert.deepEqual([...new Set(lessons.map(({place})=>place))].sort(),[...places].sort());
  let previousEnd=0;
  for(const [i,line] of film.lines.entries()){
    assert.equal(line.who,'augie');
    assert.ok(line.from>=previousEnd&&line.to<=film.seconds);
    assert.ok(line.to-line.from>=line.text.length/15,line.text);
    assert.doesNotMatch(line.text,/naked|nude|streaker|behind me|that (man|guy)/i);
    if(i){
      assert.equal(line.from,lessonStart+(i-1)*beatSeconds);
      assert.ok(line.cardRow===null||[0,1,2].includes(line.cardRow));
    }
    previousEnd=line.to;
  }
});

test('the distant visitor attaches to two things in every yard and stays in the clear action lane',()=>{
  for(const place of places){
    const touched=new Set();
    for(let t=0;t<visitPeriod;t+=.25){
      const man=visitor(place,t);
      assert.ok(man.x>620&&man.x<1240&&man.y>430&&man.y<540,`${place} ${t}s: ${man.x},${man.y}`);
      assert.ok([-1,1].includes(man.face));
      if(man.pressed)touched.add(`${man.x},${man.y}`);
    }
    assert.equal(touched.size,2,place);
  }
});

test('the lesson card highlights the row that matches the current caption',()=>{
  const {ctx,paint}=screen();
  for(const [i,line] of film.lines.entries()){
    if(!i)continue;
    paint(line.from+2);
    for(let row=0;row<3;row++){
      const {data}=ctx.getImageData(Math.floor(1065/4),Math.floor((174+42*row)/4),1,1);
      const expected=row===line.cardRow?[255,217,120]:[255,246,220];
      assert.ok(expected.every((value,c)=>Math.abs(data[c]-value)<=3),`${line.from}s, row ${row}: ${data}`);
    }
  }
});

test('the lessons, title and closing cards draw offline and scrub deterministically',()=>{
  const {canvas,k,paint}=screen();
  const frame=t=>{paint(t);k.captions();return canvas.toBuffer('image/png')};
  const times=[3,12,...lessons.map((_,i)=>lessonStart+(i*linesPerLesson+2)*beatSeconds+2),580,597];
  const frames=times.map(frame);
  assert.equal(new Set(frames.map(f=>f.toString('base64'))).size,times.length);
  assert.deepEqual(frame(times[4]),frames[4]);
});
