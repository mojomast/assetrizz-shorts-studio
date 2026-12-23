import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {drawFrame} from '../public/core/tv-frame.mjs';
import {stageAt,stageCamera} from '../public/core/tv-stage.mjs';
import {prepareCast,rigGeometry} from '../public/core/tv-rigs.mjs';
import {ensureRealRigsRoot} from './helpers/real-rigs.mjs';

const canvas=await import('@napi-rs/canvas').catch(()=>null);
const station={name:'Studio',logo:'TV',number:8,accent:'#fca'};
function fixture(){
  const actors=['May','Bo','Tim','Lee'].map(name=>({id:name,name}));
  const scene={id:'one',location:'park',placements:[
    {actorId:'May',x:800,y:510},
    {actorId:'Bo',x:300,y:480,end:3,path:[{at:2,x:700,y:560}]},
    {actorId:'Tim',x:600,y:530,start:2,z:1}
  ],props:[{id:'tea',kind:'cup',ownerId:'Bo',x:50,y:-150,scale:.6}]};
  return {id:'show',kind:'talk',title:'Time',stage:{version:1,actors,scenes:[scene,
    {id:'two',location:'studio',placements:[],props:[]}]},
    lines:[{duration:4,text:'A toast!',actorId:'Bo',speaker:0,performances:{May:'wave'},clips:['idle']}]};
}

test('depth crossings, visibility windows, attachments and identity survive seeking',()=>{
  const ep=fixture(),line=ep.lines[0],prior=structuredClone(ep);
  const at=t=>stageAt(ep,line,t).items;
  const ids=t=>at(t).map(i=>i.id);
  assert.deepEqual(ids(0),['Bo','tea','May']);
  assert.deepEqual(ids(2),['Tim','May','Bo','tea']);
  assert.deepEqual(ids(3),['Tim','May']);
  const [may,bo,tea]=at(1);
  assert.equal(may.selected,'wave');
  assert.ok(bo.active&&bo.moving&&!at(2)[2].moving);
  assert.deepEqual([tea.x,tea.y,tea.z],[550,370,520]);
  assert.deepEqual(ep,prior);
  Object.assign(ep.stage.scenes[0].placements[1],{rotation:90,flip:true,scale:2});
  const rotated=at(1)[2];
  assert.deepEqual([rotated.x,rotated.y,rotated.scale,rotated.flip],[800,420,1.2,true]);
  ep.stage.actors[1].hidden=true;
  assert.deepEqual(ids(1),['May']);
  assert.equal(stageAt(ep,line,1).speaker.name,'Bo');
  line.sceneId='two';
  assert.deepEqual(ids(2),[]);
});

test('auto tracks current position, group includes props, explicit camera wins',()=>{
  const ep=fixture(),line=ep.lines[0];
  const camera=(t,params={})=>stageCamera(stageAt(ep,line,t).items,{...line,...params},.5);
  assert.ok(camera(0).x<camera(1).x);
  const group=camera(0,{focus:['tea','May']});
  assert.ok(group.x>350&&group.x<800&&group.zoom<camera(0).zoom);
  assert.equal(camera(1,{focus:['tea'],zoom:3}).x,550);
  assert.equal(camera(1,{shot:'right'}).x,800);
  assert.equal(camera(1,{shot:'left'}).x,500);
  assert.deepEqual(camera(3),{x:640,y:360,zoom:1});
  assert.equal(camera(1,{shot:'wide',zoom:.5}).zoom,.5);
  assert.deepEqual(camera(1,{focus:['May'],zoom:5,camera:{keyframes:[{at:0,x:400,y:240,zoom:2}]}}),
    {x:400,y:240,zoom:2});
});

function pixels(ep,t){
  globalThis.Path2D=canvas.Path2D;
  const ctx=canvas.createCanvas(480,270).getContext('2d');
  drawFrame(ctx,ep,station,t);
  return Buffer.from(ctx.getImageData(0,0,480,270).data);
}

test('silent gestures change pixels without captions, empty scene can carry narration', {skip:!canvas},()=>{
  const ep=fixture(),line=ep.lines[0];
  Object.assign(line,{silent:true,shot:'wide'});
  const wave=pixels(ep,1.5);
  line.text='Different text';
  assert.ok(wave.equals(pixels(ep,1.5)));
  line.performances.May='idle';
  assert.ok(!wave.equals(pixels(ep,1.5)));
  line.sceneId='two';
  const hold=pixels(ep,1.5);
  ep.stage.actors=[];
  line.actorId=null;
  assert.ok(hold.equals(pixels(ep,1.5)));
  line.silent=false;
  assert.ok(!hold.equals(pixels(ep,1.5)));
});

const root=await ensureRealRigsRoot({images:true});
test('local rig snapshot: one skeleton across transforms, automatic walking and gesture layers',
  {skip:!canvas||!root},async()=>{
    const ep=fixture(),line=ep.lines[0];
    const base='rigchar_001_average_workwear';
    ep.stage.actors[0].rig={base,flip:true};
    ep.stage.actors[1].rig={base};
    const io={createCanvas:canvas.createCanvas,
      async loadJson(rel){try{return JSON.parse(await readFile(join(root,rel)))}catch{return null}},
      async loadImage(rel){try{return await canvas.loadImage(await readFile(join(root,rel)))}catch{return null}}};
    const loading=prepareCast(ep,io);
    assert.equal(prepareCast(ep,io),loading);
    assert.deepEqual((await loading).errors,[]);
    const geo=rigGeometry(ep,1);
    assert.ok(geo.faceY< -280&&geo.faceY> -390&&geo.scale>0);
    assert.equal(geo,rigGeometry(ep,0));
    line.shot='wide';
    const walk=pixels(ep,1.25);
    line.acting={action:'wave'};
    assert.ok(!walk.equals(pixels(ep,1.25)));
    delete line.acting;
    line.performances.Bo='idle';
    assert.ok(!walk.equals(pixels(ep,1.25)));
  });
