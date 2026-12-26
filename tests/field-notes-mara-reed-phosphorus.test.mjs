import assert from 'node:assert/strict';
import test from 'node:test';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,makeCine} from '../lib/originals/cine.mjs';
import film from '../lib/originals/films/field-notes-mara-reed-phosphorus.mjs';
import {beatSeconds,lessonEnd,lessons,lessonStart,linesPerLesson} from '../lib/originals/films/field-notes-mara-reed-phosphorus-script.mjs';

test('Field Notes Phosphorus is a ten-minute fictional special with readable captions',()=>{
  assert.equal(film.id,'field-notes-mara-reed-phosphorus');
  assert.equal(film.title,'Field Notes with Mara Reed: Phosphorus');
  assert.equal(film.seconds,600);
  assert.equal(film.editorial.mode,'fiction');
  assert.equal(film.cast.mara.name,'Mara Reed');
  assert.equal(lessons.length,10);
  assert.equal(lessonEnd,574);
  assert.equal(film.lines.length,1+lessons.length*linesPerLesson);
  assert.deepEqual([...new Set(lessons.map(({place})=>place))],['planter','lab','shed','tank','greenhouse','buffer']);
  let previousEnd=0;
  for(const [i,line] of film.lines.entries()){
    assert.equal(line.who,'mara');
    assert.ok(line.from>=previousEnd&&line.to<=film.seconds);
    assert.ok(line.to-line.from>=line.text.length/15,line.text);
    if(i){
      assert.equal(line.from,lessonStart+(i-1)*beatSeconds);
      assert.ok(line.notebookRow===null||[0,1,2].includes(line.notebookRow));
    }
    previousEnd=line.to;
  }
  const transcript=film.lines.map(l=>l.text).join(' ');
  for(const term of [/orthophosphate/i,/\bMAP\b/,/\bDAP\b/,/\bTSP\b/,/polyphosphate/i,/Bray P1/,/Olsen/,/Mehlich-3/,/mycorrhizal/i,/runoff/i,/Four-R/i]){
    assert.match(transcript,term);
  }
});

test('the phosphorus notebook highlights rows only during the matching captions',()=>{
  globalThis.Path2D??=Path2D;
  const ctx=createCanvas(320,180).getContext('2d');
  const k=makeCine(ctx,film,castEpisode(film));
  for(const [t,active] of [[128,0],[144,1],[160,null],[168,2],[173.8,null],[208,null],[360,0],[376,1],[384,2],[560,null]]){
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

test('each lesson, the title and the closing cards draw offline and scrub deterministically',()=>{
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
  assert.deepEqual(frame(times[4]),frames[4]);
});
