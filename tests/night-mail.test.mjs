import test from 'node:test';
import assert from 'node:assert/strict';
import {episode,transact} from '../lib/network.mjs';
import {makeEpisode} from '../lib/shows/night-mail/ep1.mjs';
import {clock,routes} from '../lib/shows/night-mail/script.mjs';
import {catalog} from '../lib/sound-library.mjs';

const show=episode(makeEpisode());
const branches=routes.map(route=>episode(makeEpisode(route,false)));
const start=(ep,n)=>Math.round(100*ep.lines.slice(0,n).reduce((s,l)=>s+l.duration,0))/100;
test('An editable three-episode import resolves both route references',()=>{
  const operations=[...branches,show].map(episode=>({type:'episode.save',episode}));
  const db={revision:0,episodes:[],stations:[]};
  const saved=transact(db,{revision:0,operations:JSON.parse(JSON.stringify(operations))},['edit']);
  assert.equal(saved.episodes.length,3);
  assert.throws(()=>transact(db,{revision:0,operations:operations.slice(1)},['edit']),/missing episode/);
});
test('Night Mail: routes replace exactly the storm crossing and rejoin on the same frame',()=>{
  const [poll]=show.decisions;
  assert.equal(start(show,poll.at.line),clock.open);
  assert.equal(poll.openSeconds+clock.open,clock.resolve);
  assert.deepEqual(poll.options.map(o=>o.episodeId),branches.map(b=>b.id));
  assert.ok(poll.options.every(o=>o.offset===clock.resolve));
  const cut=show.lines.findIndex((_,i)=>start(show,i)===clock.resolve);
  const join=show.lines.findIndex((_,i)=>start(show,i)===clock.join);
  assert.ok(cut>0&&join>cut);
  const [a,b]=branches;
  assert.deepEqual(a.lines,show.lines);
  assert.deepEqual(a.lines.slice(0,cut),b.lines.slice(0,cut));
  assert.notDeepEqual(a.lines.slice(cut,join),b.lines.slice(cut,join));
  assert.deepEqual(a.lines.slice(join),b.lines.slice(join));
  assert.ok(b.lines.some(l=>l.sceneId==='whales'));
  assert.ok(a.lines.some(l=>l.sceneId==='bolt'));
});
for(const ep of branches)test(ep.id+': production clock, caption pace, performances and audio',()=>{
  assert.equal(ep.editorial.mode,'fiction');
  assert.equal(start(ep,ep.lines.length),300);
  const recipes=new Set(catalog().map(item=>item.id));
  assert.ok(ep.soundCues.length>50 && ep.soundCues.length<=100);
  for(const cue of ep.soundCues){
    assert.ok(recipes.has(cue.recipe),cue.recipe);
    assert.ok(cue.start>=0&&cue.start+cue.duration<=300.001,cue.id);
  }
  for(const row of ep.lines){
    assert.ok(row.text.length<=15*row.duration,row.text);
    assert.equal(Boolean(row.silent),row.speaker===-1);
    const set=ep.stage.scenes.find(s=>s.id===row.sceneId);
    assert.ok(set,row.sceneId);
    const onStage=new Set(set.placements.map(p=>p.actorId));
    for(const [actor,d] of Object.entries(row.direction)){
      assert.ok(onStage.has(actor),actor);
      if(d.handTarget?.prop)assert.ok(set.props.some(p=>p.id===d.handTarget.prop));
      if(d.gaze)assert.ok(d.gaze==='camera'||onStage.has(d.gaze)||set.props.some(p=>p.id===d.gaze),d.gaze);
    }
    for(const [actor,clip] of Object.entries(row.performances)){
      assert.ok(onStage.has(actor));assert.ok(ep.motions.some(m=>m.id===clip));
    }
  }
});
