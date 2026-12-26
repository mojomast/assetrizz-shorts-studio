import assert from 'node:assert/strict';
import test from 'node:test';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,defineFilm,makeCine} from '../lib/originals/cine.mjs';
import film from '../lib/originals/films/grafted.mjs';
import {beatSeconds,lessonEnd,lessons,lessonStart,linesPerLesson} from '../lib/originals/films/grafted-script.mjs';

test('Grafted opts in to a 600-second fictional special with ten readable orchard lessons',()=>{
  assert.equal(film.id,'grafted');
  assert.equal(film.title,'Grafted with Silas Vance');
  assert.equal(film.seconds,600);
  assert.equal(film.format,'special');
  assert.equal(film.editorial.mode,'fiction');
  assert.equal(film.cast.silas.name,'Silas Vance');
  assert.equal(lessonStart,14);
  assert.equal(beatSeconds,8);
  assert.equal(linesPerLesson,7);
  assert.equal(lessons.length,10);
  assert.equal(lessonEnd,574);
  assert.equal(film.lines.length,71);
  assert.deepEqual([...new Set(lessons.map(({place})=>place))].sort(),
    ['barn','bench','orchard','shed','sprayer','tractor']);
  assert.deepEqual([film.lines[0].from,film.lines[0].to],[1,7.5]);
  let previousEnd=0;
  for(const [i,line] of film.lines.entries()){
    assert.equal(line.who,'silas');
    assert.ok(line.from>=previousEnd&&line.to<=film.seconds);
    assert.ok(line.text.length>0&&line.text.length<=110);
    assert.ok(line.to-line.from>=line.text.length/15,line.text);
    assert.ok(line.notebookRow===null||[0,1,2].includes(line.notebookRow));
    if(i){
      const lesson=lessons[Math.floor((i-1)/linesPerLesson)];
      const beat=(i-1)%linesPerLesson;
      assert.equal(line.from,lessonStart+(i-1)*beatSeconds);
      assert.equal(line.to,line.from+7.6);
      assert.equal(line.notebookRow,lesson.focus[beat]);
      assert.equal(lesson.board.length,4);
    }
    previousEnd=line.to;
  }
});

test('Grafted cannot use the standard duration limit or exceed the special cap',()=>{
  assert.throws(()=>defineFilm({...film,format:undefined}),/60 to 180 seconds/);
  assert.throws(()=>defineFilm({...film,seconds:601}),/60 to 600 seconds/);
});

function painter(){
  globalThis.Path2D??=Path2D;
  const canvas=createCanvas(320,180),ctx=canvas.getContext('2d');
  const k=makeCine(ctx,film,castEpisode(film));
  return {canvas,ctx,paint(t){
    ctx.setTransform(.25,0,0,.25,0,0);
    k.at(t);
    film.draw(k);
    k.captions();
  }};
}

test('Grafted highlights only the matching notebook row, not a caption gap or unassigned line',()=>{
  const {ctx,paint}=painter();
  for(const [t,active] of [[16,0],[32,1],[48,2],[53.8,null],[64,null]]){
    paint(t);
    for(let row=0;row<3;row++){
      const {data}=ctx.getImageData(198,Math.floor((156+41*row)/4),1,1);
      const expected=row===active?[230,211,168,255]:[250,240,220,255];
      assert.ok(data.every((value,i)=>Math.abs(value-expected[i])<=2),`${t}s, row ${row}: ${data}`);
    }
  }
});

test('the cold open, every lesson, and all Grafted cards render and scrub deterministically offline',()=>{
  const {canvas,paint}=painter();
  const frame=t=>{paint(t);return canvas.toBuffer('image/png');};
  const times=[3,11,...lessons.map((_,i)=>lessonStart+(i*linesPerLesson+2)*beatSeconds+2),581,596];
  const frames=times.map(frame);
  assert.equal(new Set(frames.map(f=>f.toString('base64'))).size,times.length);
  for(let i=times.length-1;i>=0;i--)assert.deepEqual(frame(times[i]),frames[i],`${times[i]}s`);
});
