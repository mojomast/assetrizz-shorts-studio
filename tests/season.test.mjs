import test from 'node:test';
import assert from 'node:assert/strict';
import {expandSeason} from '../lib/season.mjs';
import {seed,transact} from '../lib/network.mjs';

const source={id:'pilot',kind:'talk',title:'Pilot',cast:['Jay','Kay'],lines:[
  {speaker:0,text:'Welcome.',duration:5,shot:'auto'},
  {speaker:1,text:'Glad to be here.',duration:4,shot:'wide'}
]};
const plan={prefix:'spring',seed:22,shared:{title:'{{number}}: {{topic}}',lines:{1:{text:'{{Hi|Hello}}! {{topic}}'}}},
  rows:[{vars:{topic:'Trees'}},{vars:{topic:'Ferns'},overrides:{kind:'news',cast:['Bee','{{topic}}'],lines:{1:{duration:3},2:{text:'OK',speaker:0}}}}]};

test('pure, deterministic expansion merges typed patches before timing and substitution',()=>{
  const inputs=structuredClone([source,plan]);
  const result=expandSeason(source,plan);
  assert.deepEqual([source,plan],inputs);
  assert.deepEqual(result,expandSeason(source,plan));
  const e=result.episodes[1];
  assert.equal(e.kind,'news');
  assert.equal(e.title,'002: Ferns');
  assert.deepEqual(e.cast,['Bee','Ferns']);
  assert.match(e.lines[0].text,/^(Hi|Hello)! Ferns$/);
  assert.equal(e.lines[0].duration,3);
  assert.deepEqual(e.lines[1],{speaker:0,text:'OK',duration:1,shot:'wide'});
  assert.equal(result.qa[1].seconds,4);
});

test('100 episodes fit one optimistic transaction; IDs and revision protect old scripts',()=>{
  const network=seed([source],0);
  const full={...plan,rows:Array.from({length:100},(_,topic)=>({vars:{topic}}))};
  const result=expandSeason(source,full,network.episodes);
  assert.notDeepEqual(result.episodes,expandSeason(source,{...full,seed:'new'}).episodes);
  const request={revision:0,operations:result.operations};
  const saved=transact(network,request,['edit']);
  assert.equal(saved.episodes.at(-1).id,'spring-100');
  assert.equal(saved.revision,1);
  assert.throws(()=>transact(saved,request,['edit']),{status:409});
  assert.throws(()=>expandSeason(source,full,saved.episodes),/already exists/);
});

test('QA compares normalized dialogue with inventory and earlier rows, checks timing',()=>{
  const result=expandSeason(source,{prefix:'s',varyShots:false,autoTiming:false,rows:[{},...Array(2).fill({overrides:{lines:{1:{text:'A long line. '.repeat(12),duration:1}}}})]});
  assert.deepEqual(result.episodes[0].lines,source.lines);
  assert.match(result.qa[0].warnings.join(),/Dialogue repeats pilot/);
  assert.match(result.qa[1].warnings.join(),/allow about/);
  assert.match(result.qa[2].warnings.join(),/Dialogue repeats s-002/);
});

test('bad rows block expansion instead of producing partial operations',()=>{
  for(const row of [{},{vars:{topic:[]}},...[
    {id:'pilot'},{kind:'oops'},{lines:{3:{}}},{lines:{1:{speaker:'1'}}},
    {lines:{1:{duration:'5'}}},{lines:{1:{shot:'oops'}}},{lines:{1:{txt:'oops'}}}
  ].map(overrides=>({vars:{topic:'ok'},overrides}))]) {
    assert.throws(()=>expandSeason(source,{...plan,rows:[...plan.rows,row]}),/Episode 3:/);
  }
  assert.throws(()=>expandSeason(source,{...plan,rows:Array(101).fill({})}),/100/);
});

test('stage recipes keep stable identities and serialize per-row assignments',()=>{
  const template={...source,resources:[{id:'costume',version:'1.0.0'}],stage:{version:1,
    actors:[{id:'host',name:'Host'},{id:'guest',name:'Guest'},{id:'band',name:'Band',rig:{base:'drummer'}}],
    scenes:[{id:'gig',name:'Gig',location:'street',placements:[{actorId:'band',x:20,y:500,path:[{at:4,x:90,y:500}]}],
      props:[{id:'hat',kind:'box',x:100,y:500,ownerId:'band'}]}]},
    lines:[{text:'Hi',actorId:'band',duration:3,focus:['hat','band'],zoom:2,clips:['idle','wave','walk']},
      {text:'',actorId:null,silent:true,duration:8}]};
  const network=seed([template],0),base=network.episodes[0];
  const {operations}=expandSeason(base,{prefix:'gig',shared:{cast:['Host','{{guest}}','Band'],lines:{1:{actorId:'guest'}}},
    rows:[{vars:{guest:'May'}},{vars:{guest:'Kay'},overrides:{lines:{1:{speaker:2,performances:{guest:'wave'}}}}}]});
  const saved=transact(network,JSON.parse(JSON.stringify({revision:0,operations})),['edit']);
  const [,may,kay]=JSON.parse(JSON.stringify(saved.episodes));
  assert.deepEqual(may.cast,['Host','May','Band']);
  assert.equal(may.stage.actors[1].name,'May');
  assert.equal(kay.stage.actors[1].name,'Kay');
  assert.deepEqual(may.stage.scenes,base.stage.scenes);
  assert.deepEqual(may.rigs,base.rigs);
  assert.deepEqual(may.resources,base.resources);
  assert.deepEqual(may.lines[0],{...base.lines[0],speaker:1,actorId:'guest',duration:1});
  assert.deepEqual(kay.lines[0].clips,['auto','wave','auto']);
  assert.equal(kay.lines[0].actorId,'band');
  assert.equal(may.lines[1].duration,8);
  assert.equal(may.lines[1].speaker,-1);
  assert.equal(base.stage.actors[1].name,'Guest');
  for(const overrides of [{cast:['A','B']},{lines:{1:{actorId:'missing'}}},{lines:{1:{speaker:3}}}])
    assert.throws(()=>expandSeason(base,{prefix:'err',rows:[{overrides}]}),/Episode 1/);
});

test('an empty stage can carry a silent sequence',()=>{
  const {episodes:[e],qa}=expandSeason({...source,cast:[],lines:[{speaker:-1,silent:true,text:'',duration:7}]},{prefix:'empty',rows:[{}]});
  assert.deepEqual(e.stage.actors,[]);
  assert.equal(e.lines[0].actorId,null);
  assert.equal(qa[0].seconds,7);
  assert.doesNotMatch(qa[0].warnings.join(),/performer speaks/);
});
