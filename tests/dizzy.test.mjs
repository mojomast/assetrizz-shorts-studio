import test from 'node:test';
import assert from 'node:assert/strict';
import {dizzy} from '../lib/dizzy.mjs';
import {episode} from '../lib/network.mjs';
import {position} from '../lib/stage.mjs';

const ids=['a','b','c','d','e','f'];
test('both Dizzy cuts survive network serialization with live marks and readable captions',()=>{
  const pair=dizzy(ids).map(e=>episode(JSON.parse(JSON.stringify(e))));
  assert.deepEqual(pair.map(e=>e.kind),['comedy','documentary']);
  for(const e of pair){
    assert.deepEqual(e.rigs.map(r=>r.base),ids);
    let t=0;
    for(const l of e.lines){
      const scene=e.stage.scenes.find(s=>s.id===l.sceneId);
      const visibleAt=at=>new Set([...scene.placements,...scene.props]
        .filter(p=>position(p,at)).map(p=>p.actorId??p.id));
      const targets=[...Object.keys(l.performances??{}),...l.focus??[]];
      if(!l.silent){
        assert.equal(e.stage.actors[l.speaker].id,l.actorId);
        targets.push(l.actorId);
        assert.ok(l.text.length<=15*l.duration,l.text);
      }
      for(const at of [t,t+l.duration-.01]){
        const visible=visibleAt(at);
        for(const id of targets)assert.ok(visible.has(id),`${id} missing at ${at}`);
      }
      assert.equal(l.audio,undefined);
      t+=l.duration;
    }
    assert.equal(t,e.kind==='comedy'?300:83);
    for(const c of e.cues)assert.ok(c.start+c.duration<=t);
  }
});

test('relay reverses four times before the prize goes to Milo; documentary has independent blocking',()=>{
  const [show,doc]=dizzy(ids);
  const prize=(e,id)=>e.stage.scenes.find(s=>s.id===id).props.find(p=>p.kind==='cup');
  const relay=prize(show,'relay');
  const xs=[0,6,8,8.7,9.4,10].map(t=>position(relay,relay.start+t).x);
  assert.deepEqual(xs.slice(1).map((x,i)=>Math.sign(x-xs[i])),[1,-1,1,-1,1]);
  const pass=prize(show,'break');
  const start=show.markers.find(m=>m.label.startsWith('Lunch')).time;
  assert.ok(Math.abs(position(pass,start).x-900)<100 && Math.abs(position(pass,start+15).x-610)<100);
  const demo=prize(doc,'demo');
  for(const t of [0,1,1.7,2.4,3]){
    assert.equal(position(demo,53+t).x,position(relay,128+t).x);
  }
  for(const p of [relay,pass,demo,prize(doc,'test')]){
    assert.ok([p,...p.path??[]].every(k=>Math.abs(k.y-412)<2),'cup leaves counter lip');
  }
  assert.equal(prize(doc,'test').path,undefined);
  doc.stage.actors[0].rig.base='replacement';
  assert.equal(show.stage.actors[0].rig.base,ids[0]);
  assert.throws(()=>dizzy(ids.slice(1)),/six distinct/);
});
