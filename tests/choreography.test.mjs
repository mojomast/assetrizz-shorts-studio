import test from 'node:test';
import assert from 'node:assert/strict';
import { choreograph, recipes } from '../lib/choreography.mjs';
import { toStage, position } from '../lib/stage.mjs';
import { episode } from '../lib/network.mjs';
import { sampleMotion } from '../lib/motions.mjs';
import { stageAt } from '../public/core/tv-stage.mjs';

const input = {id:'rehearsal',kind:'comedy',title:'The reception',cast:['Al','Bea'],lines:[
  {speaker:1,text:'Here we go!',duration:3},{speaker:0,text:'Tea?',duration:4,clips:['idle','wave']}
]};

test('legacy conversion is deterministic, serializable and preserves the script',()=>{
  const original=structuredClone(input);
  for (const recipe of recipes) {
    const options={recipe,lineIndex:1};
    const next=choreograph(input,options);
    assert.deepEqual(next,choreograph(input,options));
    const saved=episode(JSON.parse(JSON.stringify(next)));
    assert.equal(saved.lines[1].actorId,'actor-1');
    assert.deepEqual(saved.lines.map(l=>l.duration),[3,4]);
    assert.deepEqual(saved.lines[1].clips,saved.motions.map(m=>m.id));
    assert.deepEqual(saved.lines[1].performances,next.lines[1].performances);
    assert.equal(saved.motions.length,2);
    assert.ok(saved.motions.every(m=>m.keys.length>1 && m.duration===4));
  }
  assert.deepEqual(input,original);
});

test('a single cup is visible across the transfer, including an earlier independent path',()=>{
  const src=toStage(input);
  const scene=src.stage.scenes[0];
  const cup={id:'teacup',kind:'cup',x:80,y:500,color:'#fa1040',path:[{at:4,x:120,y:500}],end:12};
  scene.props.push(cup);
  const out=episode(choreograph(src,{recipe:'pass-cup',lineIndex:1,beat:.75,actorIds:['actor-2','actor-1'],propId:'teacup'}));
  const props=out.stage.scenes[0].props;
  function at(t) {
    const active=props.map(p=>position(p,t)).filter(Boolean);
    assert.equal(active.length,1);
    assert.equal(active[0].color,cup.color);
    return active[0];
  }
  assert.equal(at(2).x,position(cup,2).x);
  assert.equal(at(3).ownerId,'actor-2');
  assert.equal(at(5.9999).ownerId,'actor-2');
  assert.equal(at(6).ownerId,'actor-1');
  assert.equal(at(11).ownerId,'actor-1');
  assert.ok(props.every(p=>!position(p,12)));
});

test('world-space handoff is continuous for mirrored and scaled rigs',()=>{
  const src=toStage(input);
  src.stage.actors[0].rig={base:'fixture',flip:true,scale:1.2};
  Object.assign(src.stage.scenes[0].placements[1],{rotation:-8,scale:.85});
  const result=episode(choreograph(src,{recipe:'pass-cup'}));
  const cupAt=t=>stageAt(result,result.lines[0],t).items.find(i=>i.prop);
  const before=cupAt(1.499999),after=cupAt(1.5);
  assert.ok(Math.hypot(before.x-after.x,before.y-after.y)<.001);
  assert.equal(before.flip,after.flip);
  assert.ok(Math.abs(before.scale-after.scale)<.001);
  assert.ok(Math.abs(before.rotation-after.rotation)<.001);
});

test('walk uses the selected scene and absolute time; unrelated performances and later destinations survive',()=>{
  const src=toStage(input);
  const scene=structuredClone(src.stage.scenes[0]);
  scene.id='garden';
  scene.props.push({id:'brunch',kind:'table',x:340,y:560});
  src.stage.scenes.push(scene);
  src.stage.actors.push({id:'waiter',name:'C'});
  scene.placements.push({actorId:'waiter',x:730,y:540});
  src.lines[1].sceneId=scene.id;
  const future={at:10,x:100,y:580};
  scene.placements[0].path=[future];
  const result=episode(choreograph(src,{recipe:'walk-to-table',lineIndex:1,actorIds:['actor-1','waiter']}));
  const [a,b,c]=result.stage.scenes[1].placements;
  assert.deepEqual(result.stage.scenes[0],src.stage.scenes[0]);
  assert.ok(Math.abs(position(a,1).x-position(scene.placements[0],1).x)<1e-6);
  assert.deepEqual(a.path.at(-1),future);
  assert.equal((position(a,5).x+position(c,5).x)/2,340);
  assert.equal(position(a,7).x,position(a,5).x);
  assert.deepEqual(b,scene.placements[1]);
  assert.equal(result.lines[1].clips[1],'wave');
});

test('missed handshake reaches do not overlap; group gestures are staggered',()=>{
  const {motions:[a,b]}=choreograph(input,{recipe:'missed-handshake'});
  assert.ok(sampleMotion(a,.75).right_wrist[0]>200);
  assert.equal(sampleMotion(b,.75).left_wrist[0],0);
  assert.ok(sampleMotion(b,2.25).left_wrist[0]<-200);
  for (const recipe of ['celebration','greeting']) {
    const {motions:[first,last]}=choreograph(input,{recipe});
    assert.notEqual(sampleMotion(first,.45).head_angle,0);
    assert.equal(Math.abs(sampleMotion(last,.45).head_angle),0);
  }
});

test('handshake, high-five and hug close the distance on the beat with distinct contact motion',()=>{
  const distance=(recipe,at=5)=>{
    const out=choreograph(input,{recipe,lineIndex:1,beat:.5});
    const xs=out.stage.scenes[0].placements.map(p=>position(p,at).x);
    return Math.abs(xs[0]-xs[1]);
  };
  assert.ok(distance('hug')<distance('handshake'),'hug stands closer than handshake');
  assert.ok(distance('handshake')<distance('missed-handshake',0));
  for(const recipe of ['handshake','high-five','hug']){
    const out=episode(choreograph(input,{recipe,lineIndex:1,beat:.5}));
    assert.equal(out.motions.length,2);
    assert.ok(out.motions.every(m=>m.keys.length>=6 && m.keys.every(k=>k.at>=0&&k.at<=1)));
    const [a,b]=out.motions.map(m=>sampleMotion(m,2));
    assert.ok(a.right_wrist[1]<-150||a.left_wrist[1]<-150,recipe+' raises a hand at the beat');
    assert.ok(b.right_wrist[1]<-150||b.left_wrist[1]<-150,recipe+' raises a hand at the beat');
  }
  const hand=choreograph(input,{recipe:'handshake',lineIndex:1,beat:.5}).motions;
  assert.ok(Math.abs(sampleMotion(hand[0],2).right_wrist[1]-sampleMotion(hand[1],2).left_wrist[1])<75);
  assert.equal(recipes.length>=8,true);
});

test('rejects impossible selections, bad timing and performers absent during a line',()=>{
  const src=toStage(input);
  for(const options of [{recipe:'invalid'},{lineIndex:-1},{actorIds:[]},{actorIds:['actor-1','actor-1']},
    {actorIds:['actor-1','fake']},{propId:'fake'},{intensity:1.1},{beat:NaN},{beat:.1}]) {
    assert.throws(()=>choreograph(src,{recipe:'pass-cup',...options}),/Choreography/);
  }
  src.stage.scenes[0].placements[1].end=1;
  assert.throws(()=>choreograph(src,{recipe:'pass-cup'}),/two performers/);
});
