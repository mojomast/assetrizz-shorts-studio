import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createLibrary} from '../server/library.mjs';
import {starterItems} from '../lib/starter.mjs';

const ref={id:'qa-close',version:'1.0.0'};
const item={...ref,type:'camera',name:'QA close',tags:['Éclair'],data:{shot:'wide',zoom:2},
  provenance:{source:'On stage'},license:'studio'};
function setup(t){
  const dir=mkdtempSync(join(tmpdir(),'library-'));
  const api=createLibrary(dir);
  t.after(()=>{api.close();rmSync(dir,{recursive:true,force:true});});
  const read=q=>api(new URLSearchParams(q));
  let revision=0;
  function post(action,fields={},scopes=['edit']){
    const result=api(new URLSearchParams(),{action,revision,...fields},scopes);
    revision=result.revision;
    return result;
  }
  return {read,post,dir};
}

test('real starter pack, preview rollback, stale writers and durable immutable rows',t=>{
  const {dir,read,post}=setup(t);
  const before=read();
  assert.equal(before.total,starterItems.length);
  assert.ok(before.items.some(i=>i.type==='motion'&&i.data.keys.length));
  assert.throws(()=>post('save',{item,preview:true},['render']),{status:403});
  const preview=post('save',{item,preview:true});
  assert.equal(preview.items[0].status,'draft');
  assert.equal(preview.revision,0);
  assert.deepEqual(read('status=all'),before);
  const other=createLibrary(dir);
  try{
    post('save',{item});
    assert.throws(()=>other(null,{action:'publish',revision:0,...ref},['edit']),{status:409});
  }finally{other.close();}
  assert.equal(read().total,before.total);
  post('save',{item:{...item,status:'review',review:'Ready'}});
  assert.equal(read('status=review').items[0].review,'Ready');
  post('publish',ref);
  post('favorite',ref);
  post('use',ref);
  const saved=read('id=qa-close').items[0];
  assert.equal(saved.favorite,true);
  assert.equal(saved.uses,1);
  assert.deepEqual(saved.provenance,item.provenance);
  for(const action of ['delete','publish','save'])assert.throws(()=>post(action,action==='save'?{item}:ref),{status:409});
  post('deprecate',ref);
  assert.equal(read('id=qa-close').total,0);
  const db=new DatabaseSync(join(dir,'library.sqlite'));
  try{
    assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
    const row=db.prepare('SELECT * FROM resources WHERE id=?').get(ref.id);
    assert.equal(row.status,'deprecated');
    assert.deepEqual(JSON.parse(row.content).data,item.data);
    assert.throws(()=>db.prepare("UPDATE resources SET content='{}' WHERE id=?").run(ref.id),/Immutable/);
  }finally{db.close();}
  const reopened=createLibrary(dir);
  try{assert.deepEqual(reopened(new URLSearchParams('status=all')),read('status=all'));}finally{reopened.close();}
});

test('unordered imports, dependency pins, deduplication, search and atomic failures',t=>{
  const {read,post}=setup(t);
  const base={...item,status:'published'};
  const next={...base,version:'1.1.0',dependencies:[ref],data:{zoom:2,shot:'wide'}};
  post('import',{items:[next,base]});
  post('import',{items:[base]});
  const {items,total}=read('q=ÉCLAIR+stage&type=camera&limit=1&offset=1');
  assert.equal(total,2);assert.equal(items.length,1);
  assert.equal(items[0].hash,read('id=qa-close&version=1.0.0').items[0].hash);
  assert.equal(read('q=%25').total,0);
  const before=read('status=all');
  const extra={...base,id:'extra'};
  for(const broken of [{...base,name:'Conflict'},{...next,id:'bad',dependencies:[{...ref,id:'missing'}]},
    {...next,id:'bad',dependencies:[{...ref,id:'bad'}]}]){
    assert.throws(()=>post('import',{items:[extra,broken]}),{status:409});
    assert.deepEqual(read('status=all'),before);
  }
  post('deprecate',ref);
  assert.deepEqual(read('id=qa-close').items[0].dependencies,[ref]);
  assert.throws(()=>post('save',{item:{...next,id:'bad'}}),/dependency/);
});

test('requests deduplicate normalized open descriptions and preserve assignment through review',t=>{
  const {read,post}=setup(t);
  const request={type:'prop',description:'Blue coffee pot',priority:'high'};
  const [{id}]=post('request',{request}).requests;
  post('request',{request:{...request,description:' BLUE  COFFEE POT '}});
  assert.equal(read().requests.length,1);
  post('update',{request:{id,status:'review',assignee:'Pia'}});
  post('update',{request:{id,status:'done'}});
  assert.equal(read().requests[0].assignee,'Pia');
  assert.equal(post('request',{request}).requests.length,2);
});

test('typed validation rejects malformed payloads and projects episode pins into dependencies',t=>{
  const {read,post}=setup(t);
  for(const [type,data] of Object.entries({motion:{keys:[]},camera:{zoom:9},scene:{location:'moon'},
    prop:{kind:'cup',id:'cup',y:7},episode:{},graphics:{cues:[{}]},character:{id:'j',name:'Jay',rig:{base:'../bad'}}})){
    assert.throws(()=>post('save',{item:{...item,type,data}}),{status:400});
  }
  const data={id:'show',title:'Show',kind:'talk',cast:['A','B'],lines:[{speaker:0,text:'Test',duration:2}],resources:[ref]};
  const template={...item,id:'template',type:'episode',data};
  assert.throws(()=>post('save',{item:template}),/dependency/);
  assert.equal(read().revision,0);
  post('publish',{item});
  post('save',{item:template});
  assert.deepEqual(read('status=draft').items[0].dependencies,[ref]);
  post('delete',{id:template.id,version:template.version});
  assert.equal(read('status=draft').total,0);
});
