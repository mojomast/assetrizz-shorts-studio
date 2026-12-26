import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import film from '../lib/originals/films/magical-tax-season.mjs';
import {castEpisode,mixAd} from '../lib/commercials/kit.mjs';
import {makeCine} from '../lib/originals/cine.mjs';
import {renderRecipe,SOUND_SAMPLE_RATE} from '../lib/sound-library.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';

globalThis.Path2D??=Path2D;

test('Magical Tax Season draws its whole cut without depending on previous frames',async()=>{
  assert.equal(film.id,'magical-tax-season');
  assert.equal(film.title,'MAGICAL TAX SEASON');
  assert.equal(film.seconds,180);
  assert.equal(film.editorial.mode,'fiction');
  const episode=castEpisode(film);
  await prepareRenderCast(episode);
  const canvas=createCanvas(320,180),ctx=canvas.getContext('2d'),k=makeCine(ctx,film,episode);
  const paint=t=>{
    ctx.setTransform(.25,0,0,.25,0,0);
    ctx.clearRect(0,0,1280,720);
    k.at(t);film.draw(k);k.captions();
    const frame=ctx.getImageData(0,0,320,180).data;
    assert.ok(frame.some((v,i)=>i%4===3&&v===255),`blank frame at ${t}s`);
    return Buffer.from(frame);
  };
  for(let t=0;t<film.seconds;t+=1.5)paint(t);
  for(const t of [1.33,24,86,102,114.55,115.4,138.05,141,165,179.95]){
    const first=paint(t);
    assert.ok(!first.equals(paint(t<90?170:5)),`shot missing at ${t}s`);
    assert.ok(first.equals(paint(t)),`frame changed on repeat at ${t}s`);
  }
});

test('dialogue fits its cues and leaves the opening to the theme',()=>{
  for(const [i,{from,to,who,text}] of film.lines.entries()){
    assert.ok(from>=26 && to<=film.seconds);
    assert.ok(to-from>=.6+text.length/20-.05,text);
    assert.ok(!who||film.cast[who],`unknown speaker: ${who}`);
    assert.ok(i===0||from>=film.lines[i-1].to,`overlapping caption: ${text}`);
  }
});

test('Magical Tax Season is scored throughout and ends with a fade',()=>{
  const {levels}=mixAd(film);
  assert.equal(levels.length,180);
  assert.ok(levels.filter(d=>d>-40).length>=film.seconds-2,'score is mostly audible');
  assert.ok(levels[179]<levels[178],'theme fades on the teaser');
});

test('the eyecatch and beam effects have enough source audio to reach their cuts',()=>{
  const cues=new Map();
  film.sound({bed(){},music(){},q(id,start,options){cues.set(id,{start,...options})}});
  for(const [id,expectedEnd] of [['riser_short',84],['reverse_swell',138],['whoosh_slow',141.9]]){
    const cue=cues.get(id);
    assert.ok(cue,`missing ${id}`);
    const {start,rate=1,to=Infinity}=cue;
    const sourceSeconds=renderRecipe(id).left.length/SOUND_SAMPLE_RATE;
    const end=Math.min(start+sourceSeconds/rate,to);
    assert.ok(Math.abs(end-expectedEnd)<1/24,`${id} ends at ${end}s, expected ${expectedEnd}s`);
  }
  assert.equal(cues.get('whoosh_slow').start,138+3/24,'whoosh starts on the first frame after the impact');
});
