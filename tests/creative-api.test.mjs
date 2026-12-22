import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import { createCanvas, loadImage } from '@napi-rs/canvas';

async function freePort(){
  const probe=createServer().listen(0,'127.0.0.1');await once(probe,'listening');
  const value=probe.address().port;probe.close();await once(probe,'close');return value;
}

test('scoped agent migrates a desk show, publishes a prop and stages a six-actor handoff', {timeout:30000}, async t=>{
  const data=await mkdtemp(join(tmpdir(),'creative-api-'));
  const [port,agent,viewer]=await Promise.all([freePort(),freePort(),freePort()]);
  const token=randomUUID();
  const env={PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:process.env.TMPDIR||tmpdir(),DATA_DIR:data,HOSTS:'127.0.0.1',
    PORT:port,VIEWER_PORT:viewer,TV_AGENT_PORT:agent,TV_AGENT_TOKEN:token,TV_AGENT_SCOPES:'edit,render'};
  let child,startError='';
  async function start(){
    startError='';
    child=spawn(process.execPath,['server.mjs'],{env,stdio:['ignore','pipe','pipe']});
    child.stderr.on('data',chunk=>{startError=(startError+chunk).slice(-1000);});
    const ready=new Promise((resolve,reject)=>{
      child.stdout.on('data',chunk=>{if(String(chunk).includes(`listening on 127.0.0.1:${port}`))resolve();});
      child.once('exit',code=>reject(Error(`Server startup failed (exit ${code}): ${startError}`)));
    });
    await ready;
  }
  async function stop(){
    if(!child||child.exitCode!==null||child.signalCode)return;
    const exit=once(child,'exit');child.kill();await exit;
  }
  t.after(async()=>{await stop();await rm(data,{recursive:true,force:true})});
  await start();
  async function api(path='',body,expected=200,host=agent,auth=host===agent){
    // A restart must use a fresh connection even if undici still owns the previous socket.
    const headers={'Content-Type':'application/json',Connection:'close'};
    if(auth)headers.authorization=`Bearer ${token}`;
    const res=await fetch(`http://127.0.0.1:${host}/api/tv${path}`,{
      method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined
    });
    if(res.status!==expected)assert.fail(`${path}: expected ${expected}, got ${res.status}: ${(await res.text()).slice(0,300)}`);
    return res.headers.get('content-type')==='image/png'?res:res.json();
  }
  await api('/library',null,401,agent,false);
  await api('/library',null,403,viewer);
  const commands=await api('/commands');
  assert.deepEqual(commands.scopes,['edit','render']);
  assert.ok(commands.stage.interactions.includes('pass-cup'));

  const initial=await api();
  const save=(revision,episode,code)=>api('',{revision,operations:[{type:'episode.save',episode}]},code);
  const desk={id:'desk-demo',title:'Tea break',kind:'talk',cast:['Ari','Bea'],
    lines:[{speaker:1,text:'Pass it on.',duration:4,shot:'wide'}]};
  const saved=await save(initial.revision,desk);
  const migrated=await api('/stage',{episodeId:desk.id});
  assert.notEqual(migrated.episode.id,desk.id);
  const selected=await api('/apply',{episodeId:desk.id,selections:[{id:'follow-dialogue',version:'1.0.0'}]});
  assert.equal(selected.episode.lines[0].zoom,1.25);
  const planned=await api('/coverage',{episode:selected.episode,options:{strategy:'ensemble'}});
  assert.equal(planned.episode.stage.actors.length,2);
  await save(saved.revision,{...planned.episode,resources:[{id:'missing',version:'1.0.0'}]},400);
  assert.equal(migrated.report.from,'presenter');
  assert.equal(migrated.report.to,1);
  assert.ok(migrated.report.warnings.length);
  assert.equal(migrated.episode.lines[0].actorId,migrated.episode.stage.actors[1].id);
  const draft=migrated.episode;
  draft.id='tea-ensemble';
  const {actors,scenes}=draft.stage;
  for(const name of ['Cam','Dee','Eli','Flo'])actors.push({id:name.toLowerCase(),name});
  scenes[0].placements=actors.map(({id},i)=>({actorId:id,x:140+200*i,y:570,scale:.8}));

  const pin={id:'ensemble-cup',version:'1.0.0'};
  const request={id:'tea-order',description:'A blue cup for the ensemble',type:'prop'};
  const item={...pin,type:'prop',name:'Tea cup',data:{id:'tea',kind:'cup',x:950,y:510,color:'#2299ee'}};
  const lookup='/library?id='+pin.id+'&version='+pin.version;
  const library=(revision,action,fields,code)=>api('/library',{revision,action,...fields},code);
  const base=await api(lookup);
  const queued=await library(base.revision,'request',{request});
  assert.equal(queued.requests.find(r=>r.id===request.id).status,'open');
  await library(base.revision,'save',{item},409);
  await library(queued.revision,'save',{item:{...item,data:{...item.data,kind:'unknown'}}},400);
  const checked=await library(queued.revision,'save',{item,preview:true});
  assert.equal(checked.items.find(i=>i.id===pin.id).status,'draft');
  assert.equal((await api(lookup+'&status=all')).total,0);
  const created=await library(queued.revision,'save',{item});
  assert.equal((await api(lookup)).total,0);
  await library(created.revision,'use',pin,409);
  const published=await library(created.revision,'publish',pin);
  await library(published.revision,'save',{item:{...item,name:'Overwrite'}},409);
  const closed=await library(published.revision,'update',{request:{id:request.id,status:'fulfilled',resource:pin}});
  const used=await library(closed.revision,'use',pin);
  const [cup]=(await api(lookup)).items;
  assert.equal(cup.status,'published');
  assert.equal(cup.uses,1);
  scenes[0].props.push(cup.data);
  draft.resources=[pin];

  const actorIds=['eli','flo'];
  const options={recipe:'pass-cup',actorIds,propId:cup.data.id,lineIndex:0,beat:.5};
  const {episode,report}=await api('/choreograph',{episode:draft,options});
  assert.equal(report.actors,6);
  assert.deepEqual(episode.cast,actors.map(a=>a.name));
  const props=episode.stage.scenes[0].props;
  assert.deepEqual(props.map(p=>p.ownerId),actorIds);
  assert.equal(props[0].end,2);
  assert.equal(props[1].start,2);
  for(const id of actorIds){
    const clip=episode.lines[0].performances[id];
    assert.ok(episode.motions.some(m=>m.id===clip));
    assert.equal(episode.lines[0].clips[episode.stage.actors.findIndex(a=>a.id===id)],clip);
  }
  const before=await api();
  assert.equal(before.revision,saved.revision);
  assert.equal(before.episodes.find(e=>e.id===desk.id).stage,undefined);
  assert.ok(!before.episodes.some(e=>e.id===draft.id));
  const staged=await save(saved.revision,episode);
  await save(saved.revision,episode,409);
  const track={kind:'episode',id:episode.id,track:'set'};
  const locked=await api('/revisions',{...track,action:'lock',revision:staged.revision},200,port);
  await api('/revisions',{...track,action:'unlock',revision:locked.revision},403);
  const changed=structuredClone(episode);
  changed.stage.scenes[0].props[0].color='#ff0000';
  assert.match((await save(locked.revision,changed,409)).error,/set locked/i);
  episode.lines[0].text='Tea for six!';
  const final=await save(locked.revision,episode);

  await stop();await start();
  const restored=await api();
  const pack=await api('/harvest',{episodeIds:[episode.id]});
  assert.ok(pack.items.some(i=>i.type==='prop'));
  assert.ok(pack.items.every(i=>i.status==='draft'&&i.provenance.episodes.includes(episode.id)));
  await library(used.revision,'import',{items:pack.items,preview:true});
  assert.equal(restored.revision,final.revision);
  assert.deepEqual(restored.episodes.find(e=>e.id===episode.id),episode);
  assert.match((await save(restored.revision,changed,409)).error,/set locked/i);
  const catalog=await api(lookup);
  assert.equal(catalog.revision,used.revision);
  assert.deepEqual(catalog.items,[cup]);
  const order=catalog.requests.find(r=>r.id===request.id);
  assert.equal(order.status,'fulfilled');
  assert.deepEqual(order.resource,pin);

  const query=new URLSearchParams({stationId:restored.stations[0].id,episodeId:episode.id,t:2});
  const frame=await api('/frame.png?'+query);
  const bytes=Buffer.from(await frame.arrayBuffer());
  assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  const image=await loadImage(bytes);
  assert.deepEqual([image.width,image.height],[1280,720]);
  const ctx=createCanvas(64,36).getContext('2d');
  ctx.drawImage(image,0,0,64,36);
  const pixels=ctx.getImageData(0,0,64,36).data;
  assert.ok(new Set(new Uint32Array(pixels.buffer)).size>32,'Expected a nonblank preview');
});
