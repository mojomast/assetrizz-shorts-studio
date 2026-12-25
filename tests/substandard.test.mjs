import test from 'node:test';
import assert from 'node:assert/strict';
import {substandard,timeline} from '../lib/substandard.mjs';
import {substandard102,timeline as timeline102} from '../lib/substandard-102.mjs';
import {episode} from '../lib/network.mjs';
import {stageAt} from '../public/core/tv-stage.mjs';

const show=episode(substandard());
const starts=[];show.lines.reduce((t,l)=>(starts.push(t),t+l.duration),0);

test('the pilot runs five minutes and lands every act on its script beat',()=>{
  assert.ok(Math.abs(show.lines.reduce((s,l)=>s+l.duration,0)-300)<.01);
  const at=timeline();
  for(const [label,seconds] of [['bay',70],['hatch',140],['silence',215],['sonar',275]])assert.ok(Math.abs(at[label]-seconds)<.01,label);
});
test('only Matthew and Kyle ever look at Tanaka-san',()=>{
  for(const show of [episode(substandard()),episode(substandard102())])for(const line of show.lines){
    const here=show.stage.scenes.find(s=>s.id===line.sceneId).placements.map(p=>p.actorId);
    if(!here.includes('t'))continue;
    for(const crew of here.filter(a=>!['m','k','t'].includes(a))){
      const gaze=line.direction?.[crew]?.gaze;
      assert.ok(gaze&&!['auto','partner','speaker','listener','t'].includes(gaze),`${crew}: ${line.sceneId} "${line.text}"`);
    }
  }
});
test('the officer sees a mop bucket, and the sonar tag has no dialogue',()=>{
  const pov=show.stage.scenes.find(s=>s.id==='pov');
  assert.ok(pov.props.some(p=>p.id==='mop')&&!pov.placements.some(p=>p.actorId==='t'));
  assert.ok(show.lines.filter((l,i)=>starts[i]>=275).every(l=>l.silent));
  const i=show.lines.findIndex(l=>l.sceneId==='sonarClose');
  assert.equal(stageAt(show,show.lines[i],starts[i]+3).items.filter(x=>x.id.startsWith('contact')).length,5);
});
test('compact masthead keeps the disclosure flag available',()=>assert.equal(show.studio.masthead,'compact'));
test('episode two runs five minutes and leaves nine more geese for next time',()=>{
  const two=episode(substandard102()),at=timeline102();
  assert.ok(Math.abs(two.lines.reduce((s,l)=>s+l.duration,0)-300)<.01);
  for(const [label,seconds] of [['quarters',58],['dead',130],['knock',212],['scope',272]])assert.ok(Math.abs(at[label]-seconds)<.01,label);
  const line=two.lines.find(l=>l.sceneId==='sonarTag');
  assert.equal(stageAt(two,line,at.nineEnd-.1).items.filter(x=>x.id.startsWith('late')).length,9);
});
