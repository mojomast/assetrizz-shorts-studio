import test from 'node:test';
import assert from 'node:assert/strict';
import { studioToEpisode, episodeToStudio } from '../lib/bridge.mjs';
import { episode, transact } from '../lib/network.mjs';
import { mockWav } from '../lib/audio.mjs';
import { repairProject, validateProject } from '../lib/schema.mjs';
import { shotPlan } from '../public/core/tv-frame.mjs';

const wire = data => JSON.parse(JSON.stringify(data));
function saveTV(input) {
  return transact({revision:0,stations:[],episodes:[]},{revision:0,
    operations:[{type:'episode.save',episode:wire(input)}]},['edit']).episodes[0];
}
function saveStudio(input) {
  const {project} = repairProject(wire(input));
  assert.deepEqual(validateProject(project).errors,[]);
  return project;
}
function broadcast() {
  const path = [{at:1,x:420,y:601,scale:1.3},{at:2,x:600,y:510}];
  const prop = {id:'drink',kind:'cup',ownerId:'bea',label:'Tea',color:'#ea6412',x:23,y:22,path,start:0,end:4};
  return episode({id:'show',title:'Two stops',kind:'comedy',
    stage:{version:1,actors:[{id:'ada',name:'Ada',emotion:'impatient',rig:{base:'rig_a',scale:1.2}},
      {id:'bea',name:'Bea'}],scenes:[
      {id:'cafe',name:'Cafe',location:'cafe',lighting:'dusk',props:[prop],placements:[
        {actorId:'ada',x:200,y:500,path,start:.1,end:6,rotation:9,scale:1.23456789},
        {actorId:'bea',x:700,y:501}]},
      {id:'park',name:'Park',location:'park',placements:[{actorId:'bea',x:581,y:440}]}]},
    lines:[{actorId:'ada',text:'**Really?**',duration:3,shot:'wide',focus:['bea','drink'],zoom:2,
      direction:{ada:{emotion:'impatient',gaze:'speaker'},bea:{listening:'nod'}},
      performances:{bea:'typing'},camera:{framing:'speaker',motion:'pulse'}},
      {actorId:'bea',text:'Yes.',duration:2,parallel:{after:0,at:.75}},
      {actorId:'bea',text:'Walking.',duration:3,sceneId:'park'},
      {actorId:null,text:'',duration:1,silent:true,sceneId:'cafe'}],
    soundCues:[{id:'m',kind:'ambience',label:'Outside',start:3,duration:2,gain:.4}],
    resources:[{id:'host',version:'1.0.0'}],markers:[{time:1,label:'Look'}],
    transitions:[{sceneId:'park',type:'fade',duration:.4}],studio:{version:1,note:'unrelated'}});
}

test('multi-run stage survives JSON, Studio repair and TV transaction twice with no drift',()=>{
  const original = broadcast();
  let current = structuredClone(original);
  for (let n=0;n<2;n++) {
    const {project,diagnostics} = episodeToStudio(current,{shotPlan});
    assert.ok(diagnostics.some(d=>/parallel/i.test(d)));
    assert.equal(project.tv.version,1);
    const [first,second,last] = project.scenes;
    assert.deepEqual(first.actors[0].tvPath,original.stage.scenes[0].placements[0].path);
    assert.deepEqual(first.props[0].path,last.props[0].path);
    assert.notEqual(first.props[0].id,last.props[0].id);
    assert.equal(second.transitionIn.type,'fade');
    current = saveTV(studioToEpisode(saveStudio(project),{id:'show'}).episode);
    assert.deepEqual(current,original);
  }
});

test('stage library order and unused sets survive a full copy without appearing in a scene export',()=>{
  const original = broadcast();
  original.stage.scenes[0].placements.reverse();
  original.stage.scenes.reverse();
  original.stage.scenes.unshift({id:'spare',name:'Spare',location:'street',placements:[],props:[]});
  original.transitions.unshift({sceneId:'spare',type:'wipe',duration:.8});
  const project = saveStudio(episodeToStudio(original).project);
  assert.deepEqual(saveTV(studioToEpisode(project,{id:original.id}).episode),original);
  const partial = studioToEpisode(project,{id:'first',sceneId:'scene_tv'}).episode;
  assert.deepEqual(partial.stage.scenes.map(s=>s.id),['cafe']);
  assert.ok(!JSON.stringify(partial).includes('spare'));
});

test('native edits to placements, paths, props, motion and camera win over imported TV data',()=>{
  const original = broadcast();
  const {project} = episodeToStudio(original);
  const first = project.scenes[0];
  first.props[0].path[1].x = 999;
  first.actors[0].tvPath[1].x = 801;
  first.actors[0].x = 231;
  const actions = first.beats[0].actions;
  actions.find(a=>a.type==='motion').clip='walk';
  actions.find(a=>a.type==='camera').shot='wide';
  actions[0].text = 'Revised';
  const {episode:copy,diagnostics} = studioToEpisode(saveStudio(project),{id:'copy',sceneId:first.id});
  assert.equal(copy.stage.scenes.length,1);
  assert.equal(copy.stage.scenes[0].props[0].path[1].x,999);
  assert.equal(copy.stage.scenes[0].placements[0].path[1].x,801);
  assert.equal(copy.stage.scenes[0].placements[0].x,231);
  assert.equal(copy.lines[0].text,'Revised');
  assert.equal(copy.lines[0].camera,undefined);
  assert.equal(copy.lines[0].performances.bea,'walk');
  assert.equal(copy.soundCues,undefined);
  assert.ok(diagnostics.some(d=>d.includes('soundCues')));
  assert.deepEqual(original,broadcast());
  assert.throws(()=>studioToEpisode(project,{id:'conflict'}),/Conflicting edits/);
});

test('selection detaches missing owners, removes orphan direction and never revives excluded speakers',()=>{
  const {project} = episodeToStudio(broadcast());
  const {episode:copy,diagnostics} = studioToEpisode(project,{id:'one',sceneId:'scene_tv',actorIds:['ada']});
  assert.equal(copy.stage.scenes[0].props[0].ownerId,undefined);
  assert.equal(copy.lines[0].direction.bea,undefined);
  assert.deepEqual(copy.cast,['Ada']);
  assert.equal(copy.lines[1].silent,true);
  assert.ok(diagnostics.some(d=>d.includes('owner')));
});

test('parallel anchors follow inserted beats and fail visibly when deleted',()=>{
  const {project} = episodeToStudio(broadcast());
  const beats = project.scenes[0].beats;
  beats.unshift({id:'extra',duration:2,actions:[]});
  const options = {id:'again',sceneId:'scene_tv'};
  assert.deepEqual(studioToEpisode(project,options).episode.lines[2].parallel,{after:1,at:.75});
  beats.splice(1,1);
  const {episode:copy,diagnostics} = studioToEpisode(project,options);
  assert.equal(copy.lines[1].parallel,undefined);
  assert.ok(diagnostics.some(d=>d.includes('missing parallel anchor')));
});

test('legacy camera, acting and recorded WAV survive; stale voice is dropped on text edit',()=>{
  const line = {speaker:0,text:'Hello',duration:2,camera:{framing:'wide',motion:'pulse'},
    acting:{action:'think',reaction:'wave',intensity:.5}};
  const audio = `data:audio/wav;base64,${Buffer.from(mockWav(line)).toString('base64')}`;
  const original = episode({id:'clip',title:'Talk',kind:'talk',cast:['A','B'],rigs:[{base:'rig_a'},null],
    lines:[{...line,audio},{speaker:-1,text:'',silent:true,duration:1}]});
  const project = saveStudio(episodeToStudio(original).project);
  const copy = saveTV(studioToEpisode(project,{id:'clip'}).episode);
  assert.equal(copy.lines[0].audio,audio);
  assert.deepEqual({...copy,lines:undefined},{...original,lines:undefined});
  assert.deepEqual(copy.lines,original.lines);
  project.scenes[0].beats[0].actions[0].text='New dialogue';
  const result = studioToEpisode(project,{id:'changed'});
  assert.equal(result.episode.lines[0].audio,undefined);
  assert.ok(result.diagnostics.some(d=>d.includes('voice')));
});

function short() {
  return saveStudio({id:'short',title:'Vertical',stage:{aspect:'9:16',fps:60},cast:{host:{label:'Host',base:'rig_a'}},
    audio:[{id:'bed',start:1,duration:2}],scenes:[{id:'room',actors:[{id:'a',cast:'host'}],
      props:[{id:'hat',asset:'hat',rotation:11}],background:{layers:[{id:'bg',asset:'sun'}]},
      beats:[{id:'opening',duration:5,actions:[{id:'fx',type:'effect',start:1,duration:2},
        {id:'words',type:'dialogue',speaker:'a',start:1.5,duration:2,bubble:'thought',text:'**First**'},
        {id:'reply',type:'dialogue',speaker:'a',start:2,duration:2,text:'Second'}]}]}]});
}

test('vertical Studio round trip restores props, layers, effects, overlapping dialogue, audio and markup',()=>{
  const original = short();
  const tv = saveTV(studioToEpisode(original,{id:'on_air',sceneId:'room'}).episode);
  assert.deepEqual(tv.lines.map(l=>l.text),['First','Second']);
  assert.deepEqual(tv.lines[1].parallel,{after:0,at:.5});
  assert.equal(tv.studio.version,1);
  const restored = episodeToStudio(tv,{id:'copy'}).project;
  assert.deepEqual(restored,{...original,id:'copy'});
  tv.lines[1].text = 'Replacement';
  const changed = episodeToStudio(tv,{id:'new',title:'New title'}).project;
  assert.equal(changed.title,'New title');
  assert.equal(changed.scenes[0].beats[0].actions[2].text,'Replacement');
  assert.deepEqual(changed.audio,original.audio);
  assert.deepEqual(original,short());
});

test('TV structural edits cannot be replaced by stale Studio snapshot; partial exports do not leak it',()=>{
  const project = short();
  const tv = studioToEpisode(project,{id:'on_air'}).episode;
  tv.stage.scenes[0].placements[0].x=413;
  const result = episodeToStudio(saveTV(tv));
  assert.equal(result.project.scenes[0].actors[0].x,413);
  assert.ok(result.diagnostics.some(d=>d.includes('stale')));
  const partial = studioToEpisode(project,{id:'partial',actorIds:[]}).episode;
  assert.equal(partial.studio,undefined);
  assert.ok(!JSON.stringify(partial).includes('First'));
});
