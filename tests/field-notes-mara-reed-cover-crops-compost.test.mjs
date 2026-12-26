import assert from 'node:assert/strict';
import test from 'node:test';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,defineFilm,makeCine} from '../lib/originals/cine.mjs';
import film from '../lib/originals/films/field-notes-mara-reed-cover-crops-compost.mjs';
import {beatSeconds,lessonEnd,lessons,lessonStart,linesPerLesson} from '../lib/originals/films/field-notes-mara-reed-cover-crops-compost-script.mjs';
import {lessons as originalLessons} from '../lib/originals/films/field-notes-mara-reed-script.mjs';

test('Cover Crops & Compost is a ten-minute fictional special with readable, non-overlapping subtitles',()=>{
  assert.equal(film.id,'field-notes-mara-reed-cover-crops-compost');
  assert.equal(film.title,'Field Notes with Mara Reed');
  assert.equal(film.seconds,600);
  assert.equal(film.format,'special');
  assert.equal(film.editorial.mode,'fiction');
  assert.deepEqual(film.cast,{mara:{name:'Mara Reed'}});
  assert.equal(lessonStart,14);
  assert.equal(beatSeconds,8);
  assert.equal(lessonEnd,574);
  assert.equal(lessons.length,10);
  assert.equal(linesPerLesson,7);
  for(const {board,speech,focus} of lessons){
    assert.equal(board.length,4);
    assert.equal(speech.length,linesPerLesson);
    assert.equal(focus.length,linesPerLesson);
  }
  const places=new Set(lessons.map(({place})=>place));
  assert.deepEqual(places,new Set(['hoop','bales','drill','roller','compost','spreader']));
  assert.ok(originalLessons.every(({place})=>!places.has(place)));
  assert.equal(film.lines.length,71);
  assert.equal(film.lines[0].from,1);
  assert.equal(film.lines[0].to,7.5);
  let previousEnd=0;
  for(const [i,line] of film.lines.entries()){
    assert.equal(line.who,'mara');
    assert.ok(line.text.trim());
    assert.ok(line.from>=previousEnd&&line.to<=film.seconds);
    assert.ok(line.to-line.from>=line.text.length/15,line.text);
    if(i){
      assert.equal(line.from,lessonStart+(i-1)*beatSeconds);
      assert.equal(line.to,line.from+7.6);
      assert.ok([null,0,1,2].includes(line.notebookRow));
    }
    previousEnd=line.to;
  }
  assert.throws(()=>defineFilm({...film,format:undefined}),/60 to 180 seconds/);
  assert.throws(()=>defineFilm({...film,seconds:601}),/60 to 600 seconds/);
});

test('the notebook only highlights the intended row while its caption is on screen',()=>{
  globalThis.Path2D??=Path2D;
  const ctx=createCanvas(320,180).getContext('2d');
  const k=makeCine(ctx,film,castEpisode(film));
  for(const [t,active] of [[71,0],[87,1],[93.8,null],[103,2],[119,null],[431,1],[447,2]]){
    ctx.setTransform(.25,0,0,.25,0,0);
    k.at(t);
    film.draw(k);
    for(let row=0;row<3;row++){
      const {data}=ctx.getImageData(197,Math.floor((185+42*row)/4),1,1);
      const expected=row===active?[228,212,168,255]:[251,239,211,255];
      assert.ok(data.every((value,i)=>Math.abs(value-expected[i])<=2),`${t}s, row ${row}: ${data}`);
    }
  }
});

test('the cold open, title, lessons and closing cards draw offline and scrub deterministically',()=>{
  globalThis.Path2D??=Path2D;
  const canvas=createCanvas(320,180),ctx=canvas.getContext('2d');
  const k=makeCine(ctx,film,castEpisode(film));
  const frame=t=>{
    ctx.setTransform(.25,0,0,.25,0,0);
    k.at(t);
    film.draw(k);
    k.captions();
    return canvas.toBuffer('image/png');
  };
  const times=[3,12,...lessons.map((_,i)=>lessonStart+(i*linesPerLesson+2)*beatSeconds+2),580,597];
  const frames=times.map(frame);
  assert.equal(new Set(frames.map(f=>f.toString('base64'))).size,times.length);
  for(const i of [4,0,times.length-1])assert.deepEqual(frame(times[i]),frames[i]);
});

test('the score covers the special and places a page turn on each lesson entrance',()=>{
  const beds=[],music=[],effects=[];
  film.sound({
    bed:(recipe,from,to)=>beds.push({recipe,from,to}),
    music:(tune,{from,to})=>music.push({tune,from,to}),
    q:(recipe,at)=>effects.push({recipe,at})
  });
  assert.deepEqual(beds,[{recipe:'wind_breeze',from:0,to:600}]);
  assert.deepEqual(effects,lessons.map((_,i)=>({recipe:'paper_rustle',at:lessonStart+i*linesPerLesson*beatSeconds})));
  assert.equal(music[0].from,0);
  assert.equal(music.at(-1).to,600);
  for(let i=1;i<music.length;i++)assert.equal(music[i].from,music[i-1].to);
  assert.equal(music[0].tune.melody[0].voice,'whistle');
});
