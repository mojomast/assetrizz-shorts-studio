import test from 'node:test';
import assert from 'node:assert/strict';
import {substandard,timeline} from '../lib/substandard.mjs';
import {substandard102,timeline as timeline102} from '../lib/substandard-102.mjs';
import {substandard103,timeline as timeline103} from '../lib/substandard-103.mjs';
import {substandard104,timeline as timeline104} from '../lib/substandard-104.mjs';
import {mixEpisode} from '../lib/sound-mix.mjs';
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
  for(const show of [episode(substandard()),episode(substandard102()),episode(substandard103()),episode(substandard104())])for(const line of show.lines){
    const here=show.stage.scenes.find(s=>s.id===line.sceneId).placements.map(p=>p.actorId);
    if(!here.includes('t'))continue;
    for(const crew of here.filter(a=>!['m','k','t','p','n'].includes(a))){
      const gaze=line.direction?.[crew]?.gaze;
      assert.ok(gaze&&!['auto','partner','speaker','listener','t','p','n'].includes(gaze),`${crew}: ${line.sceneId} "${line.text}"`);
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
test('episodes three and four run five minutes on their beats',()=>{
  for(const [make,times,beats] of [[substandard103,timeline103,{quarters:57,room:119,spill:202,scope:274}],[substandard104,timeline104,{tour:55,review:115,wish:191,trap:274}]]){
    const show=episode(make()),at=times();
    assert.ok(Math.abs(show.lines.reduce((s,l)=>s+l.duration,0)-300)<.01);
    for(const [label,seconds] of Object.entries(beats))assert.ok(Math.abs(at[label]-seconds)<.01,`${show.id} ${label}`);
  }
});
test('Director Pryce is just another mop to the crew',()=>{
  const four=episode(substandard104()),mops=four.stage.scenes.find(s=>s.id==='mops');
  assert.equal(mops.props.filter(p=>/^mop2?$/.test(p.id)).length,2);
  assert.ok(!mops.placements.some(p=>['t','p'].includes(p.actorId)));
});
test('a looping bed keeps playing for its whole length',()=>{
  const line={speaker:-1,text:'',silent:true,duration:30};
  const mix=mixEpisode({cast:[],lines:[line],soundCues:[{id:'bed',kind:'ambience',label:'bed',recipe:'sub_hull_hum',start:0,duration:30,gain:1,loop:true}]},{normalize:false});
  const data=new DataView(mix.wav.buffer,mix.wav.byteOffset+44),bytes=mix.frames*mix.channels*2;
  for(let second=0;second<29;second++){
    let peak=0;for(let i=0;i<4000;i++)peak=Math.max(peak,Math.abs(data.getInt16(Math.min(bytes-2,(Math.floor((second+.5)*mix.sampleRate)+i)*mix.channels*2),true)));
    assert.ok(peak>50,`silent at ${second}s`);
  }
});
