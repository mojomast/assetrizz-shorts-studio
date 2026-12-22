import test from 'node:test';
import assert from 'node:assert/strict';
import {applyItem,stageCopyId} from '../lib/apply-item.mjs';
import {episode,transact} from '../lib/network.mjs';
import {toStage} from '../lib/stage.mjs';
import {starterItems} from '../lib/starter.mjs';

const desk = episode({id:'desk',title:'The Desk',kind:'talk',cast:['A','B'],lines:[
  {speaker:1,text:'Hello',duration:2,clips:['idle','auto']},
  {speaker:0,text:'Hi',duration:2}
]});
const record = (type,data) => ({type,data,id:`library-${type}`,version:'1.0.0',status:'published'});
const cup = (id,ownerId) => ({kind:'cup',id,x:30,y:40,ownerId});
const motion = starterItems.find(item => item.type === 'motion');

test('starter applications are deterministic, nonmutating and valid for episode.save', () => {
  const original = structuredClone({desk,starterItems});
  for (const item of starterItems) {
    const applied = applyItem(item,desk);
    assert.deepEqual(applied,applyItem(item,desk));
    assert.deepEqual(episode(applied).resources.at(-1),{id:item.id,version:item.version});
  }
  assert.deepEqual({desk,starterItems},original);
});

test('motion defaults to speaker, assigns explicit targets, and supports clip-only reuse without duplicate pins', () => {
  const first = applyItem(motion,desk);
  assert.deepEqual(first.lines[0].clips,['idle',motion.data.id]);
  const next = applyItem(motion,first,{lineIndex:1,actorId:'actor-2'});
  assert.deepEqual(next.lines[1].clips,['auto',`${motion.data.id}-2`]);
  assert.deepEqual(next.lines[0],first.lines[0]);
  const third = applyItem(motion,next,{actorId:null});
  assert.deepEqual(third.lines,next.lines);
  assert.equal(third.motions.length,3);
  assert.equal(episode(third).resources.length,1);
});

test('scene collisions preserve incoming IDs, filter references and switch only the requested line', () => {
  const target = toStage(desk);
  target.stage.scenes[0].props.push(cup('old'));
  target.lines[1].focus = ['actor-1','old'];
  const scene = record('scene',{id:'main',name:'Garden',location:'park',
    placements:[{actorId:'missing',x:0,y:0},{actorId:'actor-1',x:1,y:2}],
    props:[cup('actor-2','missing'),cup('actor-2-2','actor-1')]});
  const applied = episode(applyItem(scene,target,{lineIndex:1}));
  const added = applied.stage.scenes[1];
  assert.equal(added.id,'main-2');
  assert.deepEqual(added.props.map(p => p.id),['actor-2-3','actor-2-2']);
  assert.deepEqual(added.props.map(p => p.ownerId),[undefined,'actor-1']);
  assert.deepEqual(added.placements.map(p => p.actorId),['actor-1']);
  assert.deepEqual(applied.lines.map(l => l.sceneId),['main','main-2']);
  assert.deepEqual(applied.lines[1].focus,['actor-1']);
  const prop = applyItem(record('prop',cup('actor-2','nobody')),applied,{lineIndex:1});
  assert.equal(prop.stage.scenes[1].props.at(-1).id,'actor-2-4');
  assert.equal(prop.stage.scenes[1].props.at(-1).ownerId,undefined);
  const character = episode(applyItem(record('character',{id:'actor-2-4',name:'New'}),prop));
  assert.equal(character.stage.actors.at(-1).id,'actor-2-4-2');
  assert.deepEqual(character.lines[0].clips,['idle','auto','auto']);
});

test('camera and graphics replace their fields; whole episodes retain the destination ID', () => {
  const target = toStage(desk);
  target.lines[0].camera = {};
  target.cues = [{id:'old'}];
  const camera = applyItem(record('camera',{zoom:2,shot:'left',focus:['actor-1','unknown']}),target);
  assert.equal(camera.lines[0].camera,undefined);
  assert.deepEqual(camera.lines[0].focus,['actor-1']);
  const graphics = episode(applyItem(record('graphics',{cues:[]}),camera));
  assert.deepEqual(graphics.cues,[]);
  const replacement = episode(applyItem(record('episode',graphics),{...desk,id:'other'}));
  assert.equal(replacement.id,'other');
  assert.equal(replacement.resources.length,3);
  assert.equal(replacement.lines[0].zoom,2);
});

test('rejects stale selections, unsupported types and unpublished or floating versions', () => {
  assert.throws(() => applyItem(motion,desk,{actorId:'missing'}),/Unknown actor/);
  assert.throws(() => applyItem(motion,desk,{lineIndex:2}),/line index/);
  assert.throws(() => applyItem(record('prop',cup('x')),desk,{sceneId:'stale'}),/Unknown scene/);
  assert.throws(() => applyItem(record('other',{}),desk),/Unsupported/);
  assert.throws(() => applyItem({...motion,status:'draft'},desk),/published/);
  assert.throws(() => applyItem({...motion,version:'latest'},desk),/version/);
});

test('default migration copy avoids long ID collisions and preserves the scheduled desk', () => {
  const original = {...desk,id:'d'.repeat(96)};
  const previous = {...desk,id:stageCopyId(original,[original])};
  const network = {revision:1,episodes:[original,previous],stations:[{enabled:false,playlist:[original.id]}]};
  const updated = applyItem(motion,original);
  updated.id = stageCopyId(original,network.episodes);
  const saved = transact(network,{revision:1,operations:[{type:'episode.save',episode:updated}]},['edit']);
  assert.equal(saved.episodes.length,3);
  assert.deepEqual(saved.episodes.slice(0,2),network.episodes);
  assert.deepEqual(saved.stations,network.stations);
  assert.ok(saved.episodes[2].stage);
});
