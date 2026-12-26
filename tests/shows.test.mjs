import test from 'node:test';
import assert from 'node:assert/strict';
import {episode} from '../lib/network.mjs';
import {drawStage} from '../public/core/tv-stage.mjs';
import {createCanvas,Path2D} from '@napi-rs/canvas';

globalThis.Path2D??=Path2D;

const SHOWS={'dead-weight':'fiction','nobody-asked':'fiction','carry-on':'fiction','human-in-the-loop':'satire'};
const shows=[];
for(const slug of Object.keys(SHOWS))for(const n of [1,2,3,4]){
  const {default:make}=await import(`../lib/shows/${slug}/ep${n}.mjs`);
  shows.push({slug,n,show:episode(make())});
}
test('every episode is valid, five minutes long and readable',()=>{
  assert.equal(new Set(shows.map(s=>s.show.id)).size,16);
  for(const {show} of shows){
    assert.ok(Math.abs(show.lines.reduce((s,l)=>s+l.duration,0)-300)<.05,show.id);
    for(const l of show.lines)if(!l.silent)assert.ok(l.text.length/l.duration<=19,`${show.id}: "${l.text}"`);
  }
});
test('the disclosure stays on screen and the OpenAI series says it is satire',()=>{
  for(const {slug,show} of shows){assert.equal(show.editorial.mode,SHOWS[slug],show.id);assert.equal(show.studio.masthead,'compact',show.id)}
});
test('Carry On never says what is in the package',()=>{
  for(const {slug,show} of shows)if(slug==='carry-on')assert.doesNotMatch(JSON.stringify(show),/cocaine|heroin|narcotic|\bdrugs?\b|\bpills?\b|\bgrams?\b|\bkilos?\b/i,show.id);
});
test('a worn or carried prop never casts a floor shadow on its owner',()=>{
  const {show}=shows.find(s=>s.show.id==='nobody-asked-101'),line=show.lines.find(l=>l.sceneId==='take');
  const paint=shadow=>{
    const copy=structuredClone(show),scene=copy.stage.scenes.find(s=>s.id==='take');
    assert.ok(scene.props.some(p=>p.ownerId));
    scene.props=scene.props.map(p=>p.ownerId?{...p,shadow}:p);
    const ctx=createCanvas(1280,720).getContext('2d');
    drawStage(ctx,copy,{line,progress:.5,t:90});
    return Buffer.from(ctx.getImageData(0,0,1280,720).data.buffer);
  };
  assert.ok(paint(true).equals(paint(false)));
});
