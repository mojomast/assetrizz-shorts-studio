import assert from 'node:assert/strict';
import test from 'node:test';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,defineFilm,makeCine} from '../lib/originals/cine.mjs';
import film from '../lib/originals/films/still-waters.mjs';
import {beatSeconds,lessonEnd,lessons,lessonStart,linesPerLesson} from '../lib/originals/films/still-waters-script.mjs';

function painter(){
  globalThis.Path2D??=Path2D;
  const canvas=createCanvas(320,180),ctx=canvas.getContext('2d');
  const k=makeCine(ctx,film,castEpisode(film));
  return {ctx,frame(t){
    ctx.setTransform(.25,0,0,.25,0,0);
    k.at(t);
    film.draw(k);
    k.captions();
    return canvas.toBuffer('image/png');
  }};
}

test('Still Waters is one fictional 600-second special with ten paced lessons at six sets',()=>{
  assert.equal(film.id,'still-waters');
  assert.equal(film.title,'Still Waters with Owen Halvorsen');
  assert.equal(film.format,'special');
  assert.equal(film.seconds,600);
  assert.equal(film.editorial.mode,'fiction');
  assert.deepEqual(film.cast,{owen:{name:'Owen Halvorsen'}});
  assert.equal(lessonStart,14);
  assert.equal(lessonEnd,574);
  assert.equal(lessons.length,10);
  assert.equal(beatSeconds,8);
  assert.equal(linesPerLesson,7);
  assert.equal(film.lines.length,71);
  assert.deepEqual([...new Set(lessons.map(({place})=>place))].sort(),['bench','boathouse','dock','paddleboat','pumphouse','windmill']);
  let previousEnd=0;
  for(const [i,line] of film.lines.entries()){
    assert.equal(line.who,'owen');
    assert.ok(line.from>=previousEnd&&line.to<=lessonEnd);
    assert.ok(line.to-line.from>=line.text.length/15,line.text);
    if(i>0){
      assert.equal(line.from,lessonStart+(i-1)*beatSeconds);
      assert.ok([0,1,2,null].includes(line.notebookRow));
    }
    previousEnd=line.to;
  }
  for(const {board,speech,focus} of lessons){
    assert.equal(board.length,4);
    assert.equal(speech.length,linesPerLesson);
    assert.equal(focus.length,linesPerLesson);
  }
});

test('Still Waters needs the existing long-format opt-in and cannot exceed it',()=>{
  assert.throws(()=>defineFilm({...film,format:undefined}),/60 to 180 seconds/);
  assert.throws(()=>defineFilm({...film,seconds:601}),/60 to 600 seconds/);
});

test('the sampling log highlights matching rows and rests between captions',()=>{
  const {ctx,frame}=painter();
  for(const [t,active] of [[463,0],[469.8,null],[479,null],[487,1],[495,2]]){
    frame(t);
    for(let i=0;i<3;i++){
      const y=Math.floor((86+89+i*41-11)/4);
      const pixel=[...ctx.getImageData(271,y,1,1).data];
      assert.deepEqual(pixel,i===active?[234,203,149,255]:[244,232,206,255],`${t}s: row ${i}`);
    }
  }
});

test('all lesson sets and interstitials draw offline and scrub deterministically',()=>{
  const {frame}=painter();
  const times=[3,10,...lessons.map((_,i)=>lessonStart+(i*linesPerLesson+2)*beatSeconds+2),581,596];
  const frames=times.map(frame);
  assert.equal(new Set(frames.map(f=>f.toString('base64'))).size,times.length);
  assert.deepEqual(frame(times[5]),frames[5]);
});
