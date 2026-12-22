import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {starterItems} from '../lib/starter.mjs';
import {normalizeMotion,sampleMotion} from '../lib/motions.mjs';
import {createLibrary} from '../server/library.mjs';

const clips=starterItems.filter(i=>i.type==='motion').map(i=>i.data);
const pose=(id,phase)=>{
  const clip=clips.find(c=>c.id===id);
  return sampleMotion(clip,phase*clip.duration);
};

test('a new library publishes the complete starter pack and preserves its payloads',t=>{
  const dir=mkdtempSync(join(tmpdir(),'starter-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const library=createLibrary(dir);
  try{
    const {items}=library(new URLSearchParams('limit=500'));
    for(const original of starterItems){
      const saved=items.find(i=>i.id===original.id&&i.version==='1.0.0');
      assert.equal(saved?.status,'published',original.id);
      assert.equal(saved.license.name,'MIT');
      assert.ok(saved.provenance.source);
      assert.deepEqual(saved.data,original.data);
    }
    assert.equal(new Set(items.filter(i=>i.type==='prop').map(i=>i.data.kind)).size,23);
    assert.ok(items.filter(i=>i.type==='camera').length>=13);
    for(const type of ['motion','prop','camera','character','scene','graphics'])assert.ok(items.some(i=>i.type===type),type);
    assert.ok(items.filter(i=>i.type==='motion').length>=47);
    assert.equal(new Set(items.filter(i=>i.type==='prop').map(i=>i.data.kind)).size,starterItems.filter(i=>i.type==='prop').length);
  }finally{library.close()}
});

test('editable motions are normalized, distinct, and join continuously at loop boundaries',()=>{
  assert.ok(clips.length>=26);
  assert.equal(new Set(clips.map(c=>JSON.stringify(c.keys))).size,clips.length);
  for(const c of clips){
    assert.deepEqual(normalizeMotion(c),c);
    if(c.loop){
      const last=sampleMotion({...c,loop:false},c.duration);
      assert.deepEqual(last,sampleMotion(c,0),c.id);
    }
  }
});

test('cup stays level through alternating steps; sit holds its landing',()=>{
  const steps=Array.from({length:65},(_,i)=>pose('carry-cup',i/64));
  for(const side of ['left','right']){
    assert.ok(steps.some(p=>p[side+'_ankle'][1]<-55));
  }
  assert.ok(steps.every(p=>Math.abs(p.right_wrist[1]+222)<=4));
  const seated=pose('sit-down',1);
  assert.ok(seated.left_ankle[1]<-150&&seated.right_ankle[1]<-150);
  assert.deepEqual(pose('sit-down',2),seated);
});

test('tie tugs twice before release; double take holds before the snap',()=>{
  const [a,b,c,d,end]=[.31,.37,.46,.51,1].map(t=>pose('nervous-tie',t).right_wrist[1]);
  assert.ok(a+30<b&&b>c+30&&c+30<d&&end===0);
  assert.deepEqual(pose('double-take',.27),pose('double-take',.4));
  assert.ok(pose('double-take',.49).head_angle-pose('double-take',.4).head_angle>20);
});
