import assert from 'node:assert/strict';
import test from 'node:test';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,defineFilm,makeCine} from '../lib/originals/cine.mjs';
import film from '../lib/originals/films/rise-and-grind.mjs';
import {beatSeconds,lessonEnd,lessons,lessonStart,linesPerLesson} from '../lib/originals/films/rise-and-grind-script.mjs';

globalThis.Path2D??=Path2D;

test('Rise & Grind is a captioned ten-minute special across six bakery sets',()=>{
  assert.equal(film.id,'rise-and-grind');
  assert.equal(film.title,'Rise & Grind with Tomas Vega');
  assert.equal(film.seconds,600);
  assert.equal(film.format,'special');
  assert.equal(film.editorial.mode,'fiction');
  assert.equal(film.cast.tomas.name,'Tomas Vega');
  assert.deepEqual([lessonStart,lessonEnd,beatSeconds,linesPerLesson],[14,574,8,7]);
  assert.equal(lessons.length,10);
  assert.deepEqual([...new Set(lessons.map(({place})=>place))],['silo','mixer','yard','dock','courtyard','oven']);
  assert.equal(film.lines.length,1+lessons.length*linesPerLesson);
  let previousEnd=0;
  for(const [i,line] of film.lines.entries()){
    assert.equal(line.who,'tomas');
    assert.ok(line.from>=previousEnd&&line.to<=film.seconds);
    assert.ok(line.to-line.from>=Math.max(line.text.length/15,.6+line.text.length/20),line.text);
    if(i){
      const start=lessonStart+(i-1)*beatSeconds;
      assert.equal(line.from,start);
      assert.equal(line.to,start+7.6);
      assert.ok([null,0,1,2].includes(line.notebookRow));
    }else{
      assert.deepEqual([line.from,line.to],[1,7.5]);
    }
    previousEnd=line.to;
  }
});

test('the 600-second special opt-in does not relax the standard film cap',()=>{
  assert.throws(()=>defineFilm({...film,format:undefined}),/60 to 180 seconds/);
  assert.throws(()=>defineFilm({...film,seconds:601}),/60 to 600 seconds/);
});

function framePainter(){
  const canvas=createCanvas(320,180),ctx=canvas.getContext('2d');
  const k=makeCine(ctx,film,castEpisode(film));
  return {canvas,ctx,paint(t){
    ctx.setTransform(.25,0,0,.25,0,0);
    k.at(t);
    film.draw(k);
    k.captions();
    return canvas.toBuffer('image/png');
  }};
}

test('notebook highlights the current row and clears between captions or when no row applies',()=>{
  const {ctx,paint}=framePainter();
  for(const [time,row] of [[15,0],[21.8,null],[31,2],[39,1],[143,1],[167,null],[175,null]]){
    paint(time);
    for(let i=0;i<3;i++){
      const {data}=ctx.getImageData(190,Math.floor((82+66+15+i*37)/4),1,1);
      assert.deepEqual([...data],i===row?[237,199,142,255]:[255,240,207,255],`${time}s row ${i}`);
    }
  }
});

test('the open, title, all ten lesson frames, and closing cards draw offline and scrub deterministically',()=>{
  const {paint}=framePainter();
  const times=[3,11,...lessons.map((_,i)=>lessonStart+(i*linesPerLesson+2)*beatSeconds+2),580,594];
  const frames=times.map(paint);
  assert.equal(new Set(frames.map(frame=>frame.toString('base64'))).size,times.length);
  assert.deepEqual(paint(times[4]),frames[4]);
});
