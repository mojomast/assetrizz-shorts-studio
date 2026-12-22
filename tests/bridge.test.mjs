import test from 'node:test';
import assert from 'node:assert/strict';
import {studioToEpisode,episodeToStudio} from '../lib/bridge.mjs';
import {validateProject,projectDuration} from '../lib/schema.mjs';
import {transact} from '../lib/network.mjs';
import {shotPlan} from '../public/core/tv-frame.mjs';

const source = {id:'demo',title:'Guest',kind:'talk',cast:['Jo','Lee'],lines:[
  {speaker:1,text:'Welcome!',duration:2.5,shot:'right',acting:{reaction:'wave',action:'think'}},
  {speaker:0,text:'Hello',duration:4,shot:'auto',camera:{framing:'speaker',motion:'pulse'}}
]};
const options = {sceneId:'scene_tv',actorIds:['actor_left','actor_right'],id:'copy'};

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
