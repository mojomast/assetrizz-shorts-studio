import assert from 'node:assert/strict';
import test from 'node:test';
import {defineFilm} from '../lib/originals/cine.mjs';

function film(seconds,format){
  return defineFilm({id:'test-film',title:'Test film',tagline:'A duration fixture.',seconds,format});
}

test('bumper films opt in to the five-to-ten-second range',()=>{
  for(const seconds of [5,10])assert.equal(film(seconds,'bumper').seconds,seconds);
  for(const seconds of [4,11])assert.throws(()=>film(seconds,'bumper'),/5 to 10 seconds/);
});

test('regular and special films retain their duration limits',()=>{
  for(const [format,max] of [[undefined,180],['special',600]]){
    for(const seconds of [60,max])assert.equal(film(seconds,format).seconds,seconds);
    for(const seconds of [59,max+1])assert.throws(()=>film(seconds,format),new RegExp(`60 to ${max} seconds`));
  }
});
