import test from 'node:test';
import assert from 'node:assert/strict';
import {studioToEpisode,episodeToStudio} from '../lib/bridge.mjs';
import {validateProject,projectDuration} from '../lib/schema.mjs';
import {transact} from '../lib/network.mjs';
import {shotPlan} from '../public/core/tv-frame.mjs';
import {evaluate} from '../public/core/evaluate.mjs';
import {generateMotion,sampleMotion} from '../lib/motions.mjs';

const source = {id:'demo',title:'Guest',kind:'talk',cast:['Jo','Lee'],lines:[
  {speaker:1,text:'Welcome!',duration:2.5,shot:'right',acting:{reaction:'wave',action:'think'}},
  {speaker:0,text:'Hello',duration:4,shot:'auto',camera:{framing:'speaker',motion:'pulse'}}
]};
const options = {sceneId:'scene_tv',actorIds:['actor_left','actor_right'],id:'copy'};

test('empty stage preserves narration and silent holds without a synthetic performer',()=>{
  const {project} = episodeToStudio({...source,cast:[],lines:[
    {speaker:-1,text:'Later...',duration:2},{speaker:-1,silent:true,text:'',duration:3}
  ]},{shotPlan});
  assert.deepEqual(project.scenes[0].actors,[]);
  assert.equal(evaluate(project,3).dialogues.length,0);
  const {episode,diagnostics} = studioToEpisode(project,{...options,actorIds:[]});
  assert.deepEqual(episode.cast,[]);
  assert.deepEqual(episode.lines.map(l=>[l.actorId,l.speaker,l.text,l.duration]),[[null,-1,'Later...',2],[null,-1,'',3]]);
  assert.ok(episode.lines[1].silent);
  assert.ok(diagnostics.some(d=>d.includes('silent hold')));
});

test('static stage blocking, identities, rigs and performances survive reorder and scene changes',()=>{
  const rig = {base:'rig_a',flip:true,scale:1.25,fullBody:true,clothing:{top:'shirt'}};
  const motion = generateMotion({id:'bow1',name:'Bow',gesture:'bow'});
  const placement = {actorId:'beat_1',x:943,y:545,scale:1.35,z:8,rotation:5,flip:false};
  const input = {...source,motions:[motion],stage:{version:1,actors:[{id:'a',name:'Lee'},
    {id:'b',name:'Lee',hidden:true},{id:'beat_1',name:'Jo',characterId:'guest',role:'Host',rig}],scenes:[
    {id:'set1',name:'Opening',location:'park',placements:[placement,{actorId:'b',x:60,y:500}]},
    {id:'set2',name:'End',location:'street',placements:[{...placement,x:200}]}
  ]},lines:[{actorId:'beat_1',performances:{a:'idle',beat_1:'bow1'},text:'Hello',duration:3},
    {actorId:'beat_1',sceneId:'set2',text:'Bye',duration:2}]};
  const {project,diagnostics} = episodeToStudio(input);
  assert.deepEqual(validateProject(project),{ok:true,errors:[],warnings:[]});
  assert.ok(diagnostics.some(d=>d.includes('rotation')));
  assert.equal(project.scenes.length,2);
  const [first,last] = project.scenes;
  assert.equal(evaluate(project,3.5).actors[2].talking,true);
  assert.equal(first.actors[2].x,943);
  assert.equal(last.actors[2].x,200);
  assert.equal(first.actors[2].flip,false);
  const {episode} = studioToEpisode(JSON.parse(JSON.stringify(project)),{...options,actorIds:first.actors.map(a=>a.id).reverse()});
  assert.deepEqual(episode.stage.actors[0],input.stage.actors[2]);
  assert.deepEqual(episode.stage.scenes[0].placements[0],placement);
  assert.equal(episode.stage.scenes[0].placements[1].y,500);
  assert.equal(episode.stage.scenes[0].placements.length,2);
  assert.equal(episode.lines[0].actorId,'beat_1');
  assert.equal(episode.lines[0].speaker,0);
  assert.deepEqual(episode.lines[0].clips,['bow1','auto','idle']);
  assert.deepEqual(episode.motions,[motion]);
  assert.equal(studioToEpisode(project,{id:'again',sceneId:last.id}).episode.lines[0].actorId,'beat_1');
});

test('native Studio coordinates normalize to stage dimensions and selection supports zero or one',()=>{
  const project = {stage:{width:1920,height:1080},cast:{person:{base:'rig_a',label:'Solo',flip:true}},
    scenes:[{id:'studio',actors:[{id:'person1',cast:'person',x:600,y:900,scale:.3}],beats:[{duration:2,
      actions:[{type:'dialogue',speaker:'person1',text:'Here',duration:2},{type:'motion',clip:'wave',target:'person1'}]}]}]};
  const opts = {sceneId:'studio',id:'solo'};
  const {episode} = studioToEpisode(project,opts);
  const [placement] = episode.stage.scenes[0].placements;
  assert.deepEqual([placement.x,placement.y,placement.flip],[400,600,true]);
  assert.equal(episode.lines[0].performances.person1,'wave');
  assert.equal(episodeToStudio(episode).project.scenes[0].actors[0].id,'person1');
  const empty = studioToEpisode(project,{...opts,actorIds:[]});
  assert.ok(empty.episode.lines[0].silent);
  assert.ok(empty.diagnostics.some(d=>d.includes('unselected')));
});

test('mixed seats retain rig wardrobe, flip, scale and motion IDs through repair and seat reversal',()=>{
  const rig = {base:'rig_a',parts:{head:'rig_b'},flip:true,scale:1.25,
    accessories:{eyes:{id:'specs',x:3,y:-4,scale:.9}},clothing:{top:'shirt'}};
  const motion = generateMotion({id:'bow1',name:'Bow',gesture:'bow'});
  const {project} = episodeToStudio({...source,rigs:[null,rig],motions:[motion],lines:[
    {...source.lines[0],clips:['typing','bow1']},source.lines[1]
  ]});
  assert.equal(project.cast.right.base,rig.base);
  assert.equal(project.scenes[0].actors[1].flip,true);
  assert.deepEqual(project.cast.right.accessories,rig.accessories);
  const {episode} = studioToEpisode(JSON.parse(JSON.stringify(project)),{...options,actorIds:[...options.actorIds].reverse()});
  assert.deepEqual(episode.rigs,[rig,null]);
  assert.deepEqual(episode.motions,[motion]);
  assert.deepEqual(episode.lines[0].clips,['bow1','typing']);
  assert.equal(episode.lines[0].acting,undefined);
  assert.equal(episode.lines[1].clips,undefined);
});

test('Studio samples custom poses and explicit idle on line-local clocks, then restores automatic clips',()=>{
  const motion = generateMotion({id:'point1',name:'Point',gesture:'point',duration:2,loop:true});
  const {project} = episodeToStudio({...source,motions:[motion],lines:[
    source.lines[0],{...source.lines[1],clips:['idle','point1']},source.lines[1]
  ]});
  const [speaker,listener] = evaluate(project,5.5).actors;
  assert.equal(speaker.clip,'idle');
  assert.equal(listener.clip,'apose');
  assert.deepEqual(listener.poseDelta,sampleMotion(motion,1));
  const next = evaluate(project,7).actors;
  assert.deepEqual(next.map(a=>a.clip),['speaking','idle']);
  assert.equal(next[1].poseDelta,undefined);
});

test('Studio rig flip and stock clips map independently of the speaker; invalid assets fall back',()=>{
  const {project} = episodeToStudio(source);
  project.cast.left = {base:'rig_a',flip:true,clothing:{top:{id:'jacket',x:-4}},parts:{head:'rig_c'}};
  project.cast.right = {base:'../invalid'};
  project.scenes[0].beats[1].actions.push({type:'motion',target:'actor_right',clip:'walk',start:1,duration:2},
    {type:'motion',target:'actor_left',clip:'unknown',start:1});
  const {episode,diagnostics} = studioToEpisode(project,options);
  assert.deepEqual(episode.rigs,[project.cast.left,null]);
  assert.deepEqual(episode.lines[1].clips,['auto','walk']);
  assert.ok(diagnostics.some(d=>d.includes('unknown clip')));
  assert.ok(diagnostics.some(d=>d.includes('invalid asset ID')));
});

test('TV makes an editable, independent short with timed camera and listener gestures',()=>{
  const {project,diagnostics} = episodeToStudio(source,{shotPlan});
  assert.deepEqual(validateProject(project),{ok:true,errors:[],warnings:[]});
  assert.equal(projectDuration(project),6.5);
  const {actors,beats} = project.scenes[0];
  assert.deepEqual(actors.map(a=>a.x),[420,860]);
  assert.equal(beats[0].actions.find(a=>a.type==='motion').target,actors[0].id);
  assert.ok(diagnostics.some(s=>s.includes('think')));
  const cameras = beats[1].actions.filter(a=>a.type==='camera');
  assert.equal(cameras[2].start,2);
  assert.ok(cameras[1].to.zoom > cameras[2].to.zoom);
  beats[0].actions[0].text = 'Edited';
  assert.equal(source.lines[0].text,'Welcome!');
  const {episode} = studioToEpisode(project,options);
  assert.equal(episode.lines[0].text,'Edited');
  assert.equal(episode.lines[0].acting.reaction,'wave');
  assert.equal(episode.lines[0].shot,'right');
  assert.deepEqual(episode.lines.map(l=>l.duration),[2.5,4]);
  const result = transact({revision:0,stations:[],episodes:[]},{revision:0,operations:[{type:'episode.save',episode}]},['edit']);
  assert.deepEqual(result.episodes,[episode]);
});

test('scene selection, reordered seats, overlapping actions and timing limits',()=>{
  const {project} = episodeToStudio(source);
  project.scenes.unshift({id:'skip',beats:[{duration:3,actions:[]}]});
  const actions = project.scenes[1].beats[0].actions;
  actions[0].start = .5;
  actions.push({type:'dialogue',speaker:'extra',text:'Skip me'},
    {type:'dialogue',speaker:'actor_left',text:'**First**',duration:.8});
  const before = structuredClone(project);
  const {episode,diagnostics} = studioToEpisode(project,{...options,actorIds:[...options.actorIds].reverse()});
  assert.deepEqual(episode.cast,['Lee','Jo']);
  assert.deepEqual(episode.lines.map(l=>l.text),['First','Welcome!','Hello']);
  assert.equal(episode.lines[0].duration,1);
  assert.equal(episode.lines[0].speaker,1);
  for (const word of ['extra','adjusted','overlap','markup']) assert.ok(diagnostics.some(d=>d.includes(word)));
  assert.deepEqual(project,before);
});

test('rejects invalid selections, silent scenes and oversized dialogue',()=>{
  const {project} = episodeToStudio(source);
  assert.throws(()=>studioToEpisode(project,{...options,sceneId:'missing'}),/scene/);
  assert.throws(()=>studioToEpisode(project,{...options,actorIds:['actor_left','actor_left']}),/different/);
  project.scenes[0].beats[0].actions[0].text = 'x'.repeat(241);
  assert.throws(()=>studioToEpisode(project,options),/240/);
  project.scenes[0].beats = [];
  assert.throws(()=>studioToEpisode(project,options),/No spoken/);
});
