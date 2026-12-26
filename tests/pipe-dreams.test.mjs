import assert from 'node:assert/strict';
import test from 'node:test';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,defineFilm,makeCine} from '../lib/originals/cine.mjs';
import film from '../lib/originals/films/pipe-dreams.mjs';
import {beatSeconds,lessonEnd,lessons,lessonStart,linesPerLesson} from '../lib/originals/films/pipe-dreams-script.mjs';

test('Pipe Dreams is a 600-second fictional special with a readable, single-speaker lesson track',()=>{
  assert.equal(film.id,'pipe-dreams');
  assert.equal(film.title,'Pipe Dreams with Dale Kovacs');
  assert.equal(film.format,'special');
  assert.equal(film.editorial.mode,'fiction');
  assert.equal(film.seconds,600);
  assert.deepEqual(film.cast,{dale:{name:'Dale Kovacs'}});
  assert.equal(lessonStart,14);
  assert.equal(lessonEnd,574);
  assert.equal(lessons.length,10);
  assert.equal(film.lines.length,71);
  assert.deepEqual([...new Set(lessons.map(({place})=>place))],['yard','garage','shed','driveway','closet','van']);
  for(const [i,{board,speech,focus}] of lessons.entries()){
    assert.equal(board.length,4);
    assert.equal(speech.length,linesPerLesson);
    assert.deepEqual([...new Set(focus)].sort(),[0,1,2]);
    assert.equal(focus.length,speech.length);
    assert.equal(film.lines[1+i*linesPerLesson].from,lessonStart+i*56);
  }
  let previousEnd=0;
  for(const [i,line] of film.lines.entries()){
    assert.equal(line.who,'dale');
    assert.ok(line.from>=previousEnd&&line.to<=film.seconds);
    assert.ok(line.to-line.from>=line.text.length/15,line.text);
    if(i){
      assert.equal(line.from,lessonStart+(i-1)*beatSeconds);
      assert.ok([0,1,2].includes(line.notebookRow));
    }
    previousEnd=line.to;
  }
});

test('only a special can exceed 180 seconds, and it may not exceed 600',()=>{
  assert.throws(()=>defineFilm({...film,format:undefined}),/60 to 180 seconds/);
  assert.throws(()=>defineFilm({...film,seconds:601}),/60 to 600 seconds/);
});

function canvasKit(){
  globalThis.Path2D??=Path2D;
  const canvas=createCanvas(320,180),ctx=canvas.getContext('2d');
  const k=makeCine(ctx,film,castEpisode(film));
  function draw(t){
    ctx.setTransform(.25,0,0,.25,0,0);
    k.at(t);
    film.draw(k);
    k.captions();
  }
  return {canvas,ctx,draw};
}

test('the checklist tracks the current caption and clears during the silent gaps',()=>{
  const {ctx,draw}=canvasKit();
  for(const [t,active] of [[15,0],[39,1],[55,2],[61.8,null],[295,0],[319,1],[335,2],[349.8,null]]){
    draw(t);
    for(let row=0;row<3;row++){
      const {data}=ctx.getImageData(195,Math.floor((169+42*row)/4),1,1);
      const expected=row===active?[243,210,153,255]:[255,240,215,255];
      assert.ok(data.every((value,i)=>Math.abs(value-expected[i])<=2),`${t}s, row ${row}: ${data}`);
    }
  }
});

test('every lesson and each bookend draws offline and scrubs deterministically',()=>{
  const {canvas,draw}=canvasKit();
  const frame=t=>{
    draw(t);
    return canvas.toBuffer('image/png');
  };
  const times=[3,12,...lessons.map((_,i)=>lessonStart+(i*linesPerLesson+2)*beatSeconds+2),580,597];
  const frames=times.map(frame);
  assert.equal(new Set(frames.map(f=>f.toString('base64'))).size,times.length);
  assert.deepEqual(frame(times[4]),frames[4]);
});
