import test from 'node:test';
import assert from 'node:assert/strict';
import {generateMotion,gestures,normalizeMotion,sampleMotion} from '../lib/motions.mjs';
import {episode} from '../lib/network.mjs';
import {capturePreset,presetOperation} from '../lib/presets.mjs';
import {expandSeason} from '../lib/season.mjs';

const salute=generateMotion({id:'salute',name:'Victory',gesture:'celebrate',duration:2,loop:true});
const program={id:'pilot',kind:'game',title:'Last round',cast:['Violet','Milo'],rigs:[{base:'fixture',fullBody:true},null],motions:[salute],lines:[{text:'Go!',duration:2,speaker:0,shot:'wide',clips:['salute','idle']}]};

test('custom clips survive repeated seeks, loops, interpolation, mirroring and holds',()=>{
  for(const gesture of gestures){
    const clip=generateMotion({id:'x',name:'Test',gesture,loop:true});
    assert.deepEqual(sampleMotion(clip,.5),sampleMotion(clip,2.5));
    assert.notDeepEqual(sampleMotion(clip,.5),sampleMotion(clip,0));
  }
  const mirrored=generateMotion({id:'x',name:'Test',gesture:'point',side:'left'});
  assert.ok(sampleMotion(mirrored,1).left_wrist[0]<-290);
  const clip=normalizeMotion({...salute,loop:false,keys:[{at:0,ease:'hold'},{at:.5,head_angle:30,ease:'linear'},{at:1,head_angle:0}]});
  assert.equal(sampleMotion(clip,.99).head_angle,0);
  assert.equal(sampleMotion(clip,1.5).head_angle,15);
  assert.equal(sampleMotion(clip,3).head_angle,0);
});
test('expanded acting gestures are distinct mid-motion poses and stay bounded',()=>{
  const acting=['present','skeptical','surprised','laugh','think','concerned','deadpan'];
  const poses=new Set();
  for(const gesture of acting){
    const clip=generateMotion({id:'x',name:gesture,gesture,duration:2});
    const mid=sampleMotion(clip,.9);
    poses.add(JSON.stringify(mid));
    for(const joint of ['left_wrist','right_wrist','left_ankle','right_ankle']){
      assert.ok(Array.isArray(mid[joint])&&mid[joint].every(n=>Number.isFinite(n)),`${gesture} ${joint}`);
    }
    assert.ok(Math.abs(mid.head_angle)<=60);
    assert.notDeepEqual(mid,sampleMotion(clip,0),gesture);
  }
  assert.equal(poses.size,acting.length);
  const mirror=generateMotion({id:'x',name:'Think left',gesture:'think',side:'left',duration:2});
  const right=generateMotion({id:'x',name:'Think right',gesture:'think',side:'right',duration:2});
  const a=sampleMotion(mirror,.9),b=sampleMotion(right,.9);
  assert.ok(Math.abs(a.head_angle+b.head_angle)<1e-6);
  assert.ok(Math.abs(a.left_wrist[0]+b.right_wrist[0])<1e-6);
});

test('reject broken motion references, impossible coordinates and asset traversal',()=>{
  assert.throws(()=>episode({...program,motions:[]}),/Unknown animation/);
  assert.throws(()=>episode({...program,rigs:[{base:'../not-a-character'},null]}),/asset ID/);
  assert.throws(()=>episode({...program,motions:[{...salute,keys:[{at:0,left_wrist:[9999,0]}]}]}),/expected/);
});
test('season expansion and excerpt insertion keep motion dependencies intact',()=>{
  const batch=expandSeason(program,{prefix:'quiz',rows:[{overrides:{title:'Second round',lines:{1:{text:'Again!'}}}}]});
  const next=batch.episodes[0];
  assert.deepEqual(next.rigs,program.rigs);
  assert.deepEqual(next.motions,program.motions);
  const data=capturePreset('lines',{program});
  const target=episode({...program,motions:[],lines:[{text:'Ready?',speaker:1,duration:2}]});
  const op=presetOperation({id:'sample',name:'Cheer',kind:'lines',version:1,data},{program:target});
  assert.equal(episode(op.episode).motions[0].id,'salute');
});
