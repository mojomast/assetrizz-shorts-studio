import assert from 'node:assert/strict';
import test from 'node:test';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,defineFilm,makeCine} from '../lib/originals/cine.mjs';
import film from '../lib/originals/films/field-notes-mara-reed-soil-ph-lime.mjs';
import {beatSeconds,lessonEnd,lessons,lessonStart,linesPerLesson} from '../lib/originals/films/field-notes-mara-reed-soil-ph-lime-script.mjs';

test('the Soil pH & Liming special has ten lessons and one readable dialogue track',()=>{
  assert.equal(film.id,'field-notes-mara-reed-soil-ph-lime');
  assert.equal(film.title,'Field Notes with Mara Reed: Soil pH & Liming');
  assert.equal(film.seconds,600);
  assert.equal(film.format,'special');
  assert.equal(film.editorial.mode,'fiction');
  assert.equal(film.cast.mara.name,'Mara Reed');
  assert.equal(lessonStart,14);
  assert.equal(lessonEnd,574);
  assert.equal(lessons.length,10);
  assert.equal(film.lines.length,71);
  assert.deepEqual([...new Set(lessons.map(({place})=>place))],['spreader','bench','hopper','greenhouse','tank','shed']);
  for(const [i,{topic,board,focus,speech}] of lessons.entries()){
    assert.ok(topic.startsWith(String(i+1).padStart(2,'0')+' / '));
    assert.equal(board.length,4);
    assert.equal(speech.length,linesPerLesson);
    assert.equal(focus.length,linesPerLesson);
  }
  let previousEnd=0;
  for(const [i,line] of film.lines.entries()){
    assert.equal(line.who,'mara');
    assert.ok(line.from>=previousEnd&&line.to<=film.seconds);
    assert.ok(line.text.trim());
    assert.ok(line.to-line.from>=line.text.length/15,line.text);
    if(i){
      assert.equal(line.from,lessonStart+(i-1)*beatSeconds);
      assert.equal(line.to,line.from+7.6);
      assert.ok(line.notebookRow===null||[0,1,2].includes(line.notebookRow));
    }else{
      assert.equal(line.from,1);
      assert.equal(line.to,7.5);
    }
    previousEnd=line.to;
  }
});

test('the special uses the long runtime opt-in without changing its limits',()=>{
  assert.throws(()=>defineFilm({...film,format:undefined}),/60 to 180 seconds/);
  assert.throws(()=>defineFilm({...film,seconds:601}),/60 to 600 seconds/);
});

test('the notebook highlights rows only while the matching caption is on screen',()=>{
  globalThis.Path2D??=Path2D;
  const ctx=createCanvas(320,180).getContext('2d');
  const k=makeCine(ctx,film,castEpisode(film));
  for(const [t,active] of [[19.6,0],[21.8,null],[22.1,1],[55,null],[71,0],[79,1],[207,2],[543,1]]){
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

test('the lessons, title, takeaway and credits draw offline and scrub deterministically',()=>{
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
  const times=[3,8,...lessons.map((_,i)=>lessonStart+(i*linesPerLesson+2)*beatSeconds+2),574,588,599];
  const frames=times.map(frame);
  assert.equal(new Set(frames.map(f=>f.toString('base64'))).size,times.length);
  assert.deepEqual(frame(times[4]),frames[4]);
});
