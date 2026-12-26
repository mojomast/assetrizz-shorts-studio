import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import test from 'node:test';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,makeCine} from '../lib/originals/cine.mjs';

globalThis.Path2D??=Path2D;

const films=new URL('../lib/originals/films/',import.meta.url);
for(const name of readdirSync(films).filter(name=>/^bumper-.*\.mjs$/.test(name))){
  test(`${name} displays its fiction disclosure throughout the film`,async()=>{
    const {default:film}=await import(new URL(name,films));
    const ctx=createCanvas(320,180).getContext('2d');
    let label;
    const k=makeCine(ctx,film,castEpisode(film),{log(entry){
      if(entry.text==='FICTION · SYNTHETIC')label=entry;
    }});
    for(let t=0;t<film.seconds;t+=.25){
      label=undefined;
      ctx.save();
      ctx.scale(.25,.25);
      k.at(t);
      film.draw(k);
      ctx.restore();
      assert.ok(label&&label.alpha>=.9,`missing readable fiction disclosure at ${t}s`);
    }
  });
}
