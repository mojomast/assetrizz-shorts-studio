import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,mixAd,W,H} from '../lib/commercials/kit.mjs';
import {makeCine} from '../lib/originals/cine.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';
import film,{shotStarts} from '../lib/originals/films/grandma-esports-pro.mjs';

globalThis.Path2D??=Path2D;
const episode=castEpisode(film);
await prepareRenderCast(episode);

function paint(t,log){
  const canvas=createCanvas(W,H),ctx=canvas.getContext('2d'),k=makeCine(ctx,film,episode,{log:log&&(entry=>log.push(entry))});
  ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
  ctx.save();k.at(t);k.captionStyle=null;film.draw(k);ctx.restore();k.captions();
  return canvas.data();
}
const midShots=shotStarts.map((from,i)=>(from+(shotStarts[i+1]??film.seconds))/2);

test("Nana's Clutch is a 120-150 second Original with an ordered, readable script",()=>{
  assert.equal(film.id,'grandma-esports-pro');
  assert.ok(film.seconds>=120&&film.seconds<=150);
  assert.ok(shotStarts.every((t,i)=>i?t>shotStarts[i-1]&&t<film.seconds:t===0));
  let end=0;
  for(const line of film.lines){
    assert.ok(line.from>=end,`overlap at ${line.from}`);
    assert.ok(line.to-line.from>=.6+line.text.length/20,`too fast: ${line.text}`);
    assert.ok(line.who===null||film.cast[line.who],`unknown speaker ${line.who}`);
    end=line.to;
  }
  assert.ok(end<=film.seconds);
});

test("Nana's Clutch stays a browser-safe pure function of time",async()=>{
  const source=await readFile(new URL('../lib/originals/films/grandma-esports-pro.mjs',import.meta.url),'utf8');
  assert.doesNotMatch(source,/Math\.random|Date\.now|performance\.now|@napi-rs|from\s*['"]node:/);
  for(const t of midShots){
    const first=paint(t);paint((t+47)%film.seconds);
    assert.ok(first.equals(paint(t)),`frame at ${t}s depends on what was drawn before`);
  }
});

test("Nana's Clutch discloses fiction on every shot",()=>{
  for(const t of [...shotStarts,...midShots,film.seconds-.1]){
    const log=[];paint(t,log);
    assert.ok(log.some(entry=>entry.text==='FICTION · SYNTHETIC'&&entry.alpha>0),`no disclosure at ${t}s`);
  }
});

test("Nana's Clutch has sound in every second",()=>{
  const {levels}=mixAd(film);
  assert.equal(levels.length,film.seconds);
  assert.ok(levels.every(db=>db>-48),`quietest second ${Math.min(...levels)} dB`);
});
