import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {DatabaseSync} from 'node:sqlite';
import {starterItems} from '../lib/starter.mjs';
import {createLibrary} from '../server/library.mjs';
import {locations,propKinds,drawLocation,drawProp,propCatalog} from '../public/core/scenery.mjs';
import * as vocabulary from '../lib/scenery-vocabulary.mjs';
import {normalizeStage,position} from '../lib/stage.mjs';
import {commands} from '../lib/network.mjs';

const canvas=await import('@napi-rs/canvas').catch(()=>null);
const previousPath2D=globalThis.Path2D;
if(canvas) globalThis.Path2D=canvas.Path2D;

test('expanded scenery vocabulary is shared and every location or prop renders',{skip:!canvas},t=>{
  t.after(()=>{if(previousPath2D===undefined)delete globalThis.Path2D;else globalThis.Path2D=previousPath2D;});
  for(const id of ['street','restaurant','studio','cafe','park','apartment','kitchen','banquet','classroom','library'])assert.ok(locations.includes(id),id);
  for(const id of ['cake','dishwasher','fridge','carton','tray','bouquet','balloons','podium','clipboard','pot','ladle','bowl','phone'])assert.ok(propKinds.includes(id),id);
  assert.deepEqual([...vocabulary.locations],locations);
  assert.deepEqual([...vocabulary.propKinds],propKinds);
  assert.deepEqual(vocabulary.propCatalog,propCatalog);
  const seen=new Set();
  for(const id of locations){
    const frame=canvas.createCanvas(320,180),ctx=frame.getContext('2d');
    ctx.scale(.25,.25);
    drawLocation(ctx,id,'day',.4);
    const {data}=ctx.getImageData(0,0,320,180);
    for(let i=3;i<data.length;i+=4)if(data[i]!==255)assert.fail(`${id} left a transparent pixel`);
    const hash=createHash('sha256').update(data).digest('hex');
    assert.ok(!seen.has(hash),`${id} duplicates another location`);seen.add(hash);
  }
  const props=new Set();
  for(const kind of propKinds){
    const frame=canvas.createCanvas(180,180),ctx=frame.getContext('2d');
    ctx.translate(90,165);ctx.scale(.6,.6);
    drawProp(ctx,{kind,x:0,y:0,color:'#cc6655',label:'TEST'},.4);
    const {data}=ctx.getImageData(0,0,180,180);
    let ink=0;for(let i=3;i<data.length;i+=4)if(data[i])ink++;
    assert.ok(ink>300,`${kind} rendered too little ink`);props.add(ink);
  }
  assert.ok(props.size>8);
});

test('stage validation uses the renderer vocabulary and documents pre-roll trajectories',()=>{
  const base={version:1,actors:[{id:'a',name:'A'}],scenes:[{id:'s',name:'Set',location:'kitchen',placements:[{actorId:'a',x:10,y:500}],props:[{id:'p',kind:'cake',x:100,y:500}]}]};
  assert.equal(normalizeStage(base).scenes[0].location,'kitchen');
  for(const bad of [{...base,scenes:[{...base.scenes[0],location:'moon'}]},
    {...base,scenes:[{...base.scenes[0],lighting:'noon'}]},
    {...base,scenes:[{...base.scenes[0],props:[{id:'x',kind:'spaceship',x:0,y:0}]}]}]){
    assert.throws(()=>normalizeStage(bad),/unknown (location|lighting|prop kind)/);
  }
  // Keys before start define an incoming pre-roll trajectory; only keys inside
  // [start,end) create visible positions. This is now part of the contract.
  const item={x:0,y:0,start:5,path:[{at:2,x:20,y:0},{at:8,x:80,y:0}]};
  assert.equal(position(item,4),null);
  assert.equal(position(item,5).x,50);
  assert.equal(position(item,8).x,80);
  assert.equal(position({...item,start:0},2).x,20);
});

test('agent command discovery covers staged screenplay fields and precedence',()=>{
  const save=commands.find(c=>c.type==='episode.save');
  const line=save.fields.episode.lines[0];
  for(const key of ['speaker','actorId','sceneId','performances','silent','focus','zoom','shot'])assert.ok(key in line,key);
  assert.ok('resources' in save.fields.episode);
  assert.ok(save.notes.some(n=>n.includes('actorId wins')));
});

test('starter pack upgrades are additive and preserve existing user drafts and revision history',t=>{
  const dir=mkdtempSync(join(tmpdir(),'starter-upgrade-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  let api=createLibrary(dir);
  const initial=api(new URLSearchParams('limit=500'));
  const extra={id:'user-prop',version:'1.0.0',type:'prop',name:'User prop',tags:['mine'],data:{id:'user-prop',kind:'cake',x:10,y:20},status:'draft'};
  let saved=api(new URLSearchParams(),{action:'save',revision:initial.revision,item:extra},['edit']);
  const userRevision=saved.revision;
  api.close();
  // Simulate a library created before the expanded starter pack.
  const db=new DatabaseSync(join(dir,'library.sqlite'));
  db.exec('DROP TRIGGER frozen; DROP TRIGGER permanent;');
  db.prepare("DELETE FROM resources WHERE id IN ('handshake-offer','breaking-news-banner','gilded-kitchen')").run();
  db.prepare("DELETE FROM library_packs WHERE name='starter'").run();
  db.close();
  api=createLibrary(dir);
  let upgradedRevision;
  try{
    const all=api(new URLSearchParams('status=all&limit=500'));
    upgradedRevision=all.revision;
    assert.ok(all.revision>userRevision,'additive seeding advances the library revision once');
    assert.equal(all.total,starterItems.length+1);
    assert.ok(all.items.some(i=>i.id==='user-prop'&&i.status==='draft'));
    assert.ok(all.items.some(i=>i.id==='handshake-offer'&&i.status==='published'));
    assert.ok(all.items.some(i=>i.id==='breaking-news-banner'&&i.status==='published'));
  }finally{api.close()}
  const reopened=createLibrary(dir);
  try{
    const again=reopened(new URLSearchParams('status=all&limit=500'));
    assert.equal(again.revision,upgradedRevision,'reopening does not reseed or bump revision');
    assert.equal(again.total,starterItems.length+1);
  }finally{reopened.close()}
});
