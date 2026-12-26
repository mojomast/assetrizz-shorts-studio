import assert from 'node:assert/strict';
import test from 'node:test';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,makeCine} from '../lib/originals/cine.mjs';
import {mixAd} from '../lib/commercials/kit.mjs';
import weather from '../lib/originals/films/bumper-weather-report.mjs';
import beeLine from '../lib/originals/films/bumper-bee-line.mjs';

globalThis.Path2D??=Path2D;

function preview(film){
  const canvas=createCanvas(640,360),ctx=canvas.getContext('2d');
  const labels=[];
  const k=makeCine(ctx,film,castEpisode(film),{log:({text})=>labels.push(text)});
  return {
    paint(t){
      labels.length=0;
      ctx.setTransform(.5,0,0,.5,0,0);
      k.at(t);
      k.captionStyle=null;
      film.draw(k);
      k.captions();
      return canvas.data();
    },
    labels,
    goldPixels(x,y){
      const {data}=ctx.getImageData(Math.round(x/2)-5,Math.round(y/2)-4,10,8);
      let count=0;
      for(let i=0;i<data.length;i+=4)if(data[i]>220&&data[i+1]>145&&data[i+2]<145)count++;
      return count;
    }
  };
}

for(const [id,film] of [['bumper-weather-report',weather],['bumper-bee-line',beeLine]]){
  test(`${id} is a short fictional station ident with an original score and timed effects`,()=>{
    assert.equal(film.id,id);
    assert.equal(film.format,'bumper');
    assert.equal(film.editorial.mode,'fiction');
    assert.ok(film.seconds>=5&&film.seconds<=10);
    assert.deepEqual(film.ads,[]);
    const effects=[],music=[];
    film.sound({music:tune=>music.push(tune),q:(id,at)=>effects.push({id,at}),bed(){}});
    assert.ok(music.some(tune=>tune.melody?.length));
    assert.ok(effects.length>=2);
    assert.ok(effects.every(({at})=>at>=0&&at<film.seconds));
    const {levels}=mixAd(film);
    assert.equal(levels.length,Math.ceil(film.seconds));
    assert.ok(levels.every(db=>db>=-48),levels.join(' '));
  });
}

test('the weatherman delivers one readable forecast before the RizzTV signoff',()=>{
  assert.equal(weather.lines.length,1);
  const [line]=weather.lines;
  assert.equal(line.text,'100% chance of RizzTV.');
  assert.equal(weather.cast[line.who].name,'Milo Barometer');
  assert.ok(line.from>=0&&line.to<=weather.seconds);
  assert.ok(line.to-line.from>=line.text.length/15);
  const {paint,labels}=preview(weather);
  paint(line.from-.1);
  assert.ok(labels.includes('LOCAL RADAR'));
  assert.ok(!labels.includes(line.text));
  paint((line.from+line.to)/2);
  assert.ok(labels.includes(line.text));
  paint(weather.seconds-.2);
  assert.ok(labels.includes('RizzTV'));
  assert.ok(labels.includes('100% CHANCE'));
  assert.ok(!labels.includes(line.text));
});

test('the Hive Minded swarm forms visible, deterministic logo lettering without captions',()=>{
  assert.deepEqual(beeLine.lines,[]);
  const {paint,labels,goldPixels}=preview(beeLine);
  paint(.4);
  assert.ok(labels.includes('HIVE MINDED'));
  paint(2);
  assert.ok(!labels.includes('RizzTV  /  STATION IDENT'));
  assert.ok(goldPixels(248.5,271)<3);
  const end=Buffer.from(paint(6.25));
  assert.ok(labels.includes('RizzTV  /  STATION IDENT'));
  assert.ok(goldPixels(248.5,271)>=8,'The top of the R should contain a gold bee');
  assert.ok(goldPixels(329.5,271)<3,'The open cell at the top of the R should stay empty');
  paint(1.25);
  assert.deepEqual(paint(6.25),end);
});
