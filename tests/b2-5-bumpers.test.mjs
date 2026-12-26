import assert from 'node:assert/strict';
import test from 'node:test';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {makeCine,W,H} from '../lib/originals/cine.mjs';
import {castEpisode,mixAd} from '../lib/commercials/kit.mjs';
import orchard from '../lib/originals/films/bumper-orchard-drop.mjs';
import pond from '../lib/originals/films/bumper-pond-ripple.mjs';

globalThis.Path2D??=Path2D;

function preview(film){
  const canvas=createCanvas(W,H),ctx=canvas.getContext('2d'),words=[];
  const k=makeCine(ctx,film,castEpisode(film),{log:({text})=>words.push(text)});
  return t=>{
    words.length=0;
    ctx.clearRect(0,0,W,H);
    k.at(t);
    film.draw(k);
    return {bytes:canvas.toBuffer('image/png'),words:[...words],ctx};
  };
}

for(const {film,id,tagline,cues} of [
  {film:orchard,id:'bumper-orchard-drop',tagline:'FRESH OFF THE BRANCH',cues:['paper_rustle','impact_thud']},
  {film:pond,id:'bumper-pond-ripple',tagline:'STILL WATERS RUN DEEP',cues:['water_splash','commercial_sparkle']}
]){
  test(`${id} builds a silent-fiction ident with a progressing reveal`,()=>{
    assert.equal(film.id,id);
    assert.equal(film.format,'bumper');
    assert.ok(film.seconds>=5&&film.seconds<=10);
    assert.equal(film.editorial.mode,'fiction');
    assert.deepEqual(film.cast,{});
    assert.deepEqual(film.lines,[]);
    assert.deepEqual(film.ads,[]);
    const frame=preview(film);
    const first=frame(.5),middle=frame(3),last=frame(film.seconds-.1);
    assert.deepEqual(first.words,['FICTION · SYNTHETIC']);
    assert.ok(last.words.includes(tagline));
    assert.notDeepEqual(first.bytes,middle.bytes);
    assert.notDeepEqual(middle.bytes,last.bytes);
    assert.deepEqual(frame(.5).bytes,first.bytes);
  });

  test(`${id} has a score and in-range Foley with no silent gaps or clipping`,()=>{
    const effects=[],scores=[];
    film.sound({
      bed(){},q:(name,at)=>effects.push({name,at}),music:tune=>scores.push(tune)
    });
    assert.ok(cues.every(cue=>effects.some(({name})=>name===cue)));
    assert.ok(effects.every(({at})=>at>=0&&at<film.seconds));
    assert.ok(scores.some(tune=>tune.melody.some(part=>part.notes)));
    const {left,right,levels}=mixAd(film);
    assert.equal(levels.length,Math.ceil(film.seconds));
    assert.ok(levels.every(dB=>dB>-48));
    assert.ok(left.every(v=>Math.abs(v)<1)&&right.every(v=>Math.abs(v)<1));
  });
}

test('the orchard wordmark is fruit, not overlaid type',()=>{
  const {ctx,words}=preview(orchard)(7);
  assert.ok(!words.includes('RizzTV'));
  for(const [x,y] of [[312,336],[458,312],[515,336],[661,336],[807,289],[953,336]]){
    const [r,g,b,a]=ctx.getImageData(x,y,1,1).data;
    assert.ok(a===255&&r>g*1.4&&r>b*1.5,`expected a red apple at x=${x}`);
  }
});

test('the pond wordmark only appears after the waves expand',()=>{
  const frame=preview(pond);
  assert.ok(!frame(3).words.includes('RizzTV'));
  assert.ok(frame(5.5).words.includes('RizzTV'));
  assert.ok(frame(7.9).words.includes('RizzTV'));
});
