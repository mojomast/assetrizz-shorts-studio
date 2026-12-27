import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,existsSync} from 'node:fs';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {castEpisode,makeCine} from '../lib/originals/cine.mjs';
import {normalizeVectorArt} from '../lib/vector-art.mjs';
import {find,asset,place} from '../lib/assets/index.mjs';
import {stageAssets,stageAsset} from '../lib/assets/stage-assets.mjs';
import {makeEpisode} from '../lib/shows/night-mail/ep1.mjs';

const catalog=JSON.parse(readFileSync(new URL('../lib/assets/episodes.json',import.meta.url)));
const cli=(...args)=>JSON.parse(execFileSync(process.execPath,['scripts/episode-assets.mjs',...args],{encoding:'utf8'}));
globalThis.Path2D??=Path2D;

test('Every release and alternate route has a pinned source and unique address',()=>{
  const names=new Set(),pinned=/^https:\/\/raw\.githubusercontent\.com\/mojomast\/assetrizz-shorts-studio\/[a-f0-9]{40}\//;
  for(const t of catalog.titles){
    assert.ok(t.chapters.length>0);assert.match(t.cover,pinned);assert.match(t.backdrop,pinned);
    for(const c of t.chapters){
      const key=t.id+'/'+c.key;assert.ok(!names.has(key),key);names.add(key);
      assert.match(c.url,pinned);
      if(c.local)assert.ok(existsSync(c.local),c.local);
      for(const ref of c.parts.library??[])assert.ok(asset(ref),ref);
    }
  }
  for(const route of ['night-mail/ep01/night-mail-low','mc-g-casino-night/ep01/mc-g-morning-fold','flagships-interactive/ep01/flagships-interactive-open','last-fry/ch01'])assert.ok(names.has(route),route);
});

test('Find, extract, and independently edit a prop from the low route',()=>{
  const ep=makeEpisode('low',false);
  const key='prop/whales/baby';
  const parts=[...stageAssets(ep)];assert.equal(new Set(parts.map(p=>p.key)).size,parts.length);
  const child=stageAsset(ep,key);child.items.length=0;
  assert.ok(stageAsset(ep,key).items.length>0);
  assert.throws(()=>stageAsset(makeEpisode(),key),/No stage asset/);
  const result=cli('--episode','night-mail','--chapter','ep01/night-mail-low','--get',key);
  assert.deepEqual(normalizeVectorArt(result),normalizeVectorArt(asset('creature.night-mail-whale').make()));
});

test('A fresh film can combine an animated set, fighter, prop and impact from separate episodes',()=>{
  const ctx=createCanvas(320,180).getContext('2d');ctx.scale(.25,.25);
  const film={id:'sample',seconds:60,cast:{},lines:[]};
  const k=makeCine(ctx,film,castEpisode(film));k.at(2.4);
  const before=ctx.getTransform().toString();
  assert.ok(find('train',{episode:'night-mail',kind:'prop'}).some(a=>a.id==='prop.night-mail-train'));
  place(k,'set.night-mail-sky',640,720,{mode:'aurora'});
  const snapshot=()=>ctx.canvas.toBuffer('image/png');
  const stage=snapshot();
  place(k,'prop.night-mail-train',680,435,{scale:.8});
  place(k,'creature.last-fry-kyle',920,610,{flip:true,pose:'guard',to:'kick',progress:.85});
  const action=snapshot();assert.notDeepEqual(stage,action);
  asset('shot.last-fry-burst').run(k,{x:710,y:340,at:2.34});
  assert.notDeepEqual(action,snapshot());assert.equal(ctx.getTransform().toString(),before);
  const events=[];asset('sound.last-fry-hit').cue({q:(...x)=>events.push(x)},2.4,{index:4});
  assert.equal(events.length,2);assert.ok(events[0][1]<2.4);assert.equal(events[1][1],2.4);
});

test('Code films link to the local module, illustrated key art and voice presets',()=>{
  const {assets,titles}=cli('--json','--episode','last-fry');
  assert.ok(assets.some(a=>a.poseNames?.includes('upper')));
  assert.deepEqual(titles[0].voice,{Kyle:'am_puck',Matthew:'am_michael'});
  assert.equal(titles[0].chapters[0].local,'lib/originals/films/last-fry.mjs');
  assert.ok(existsSync(titles[0].posterSource));
});
