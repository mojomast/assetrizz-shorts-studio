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
