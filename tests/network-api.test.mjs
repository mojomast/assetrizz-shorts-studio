import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { current } from '../lib/schedule.mjs';

test('private agent handoff → viewer branch → winning canon survives a process restart', {timeout:30000}, async t=>{
  const data=await mkdtemp(join(tmpdir(),'rizz-e2e-'));
  const port=21000+Math.floor(Math.random()*9000), viewer=port+1, agent=port+2;
  const token=randomUUID(),authorization=`Bearer ${token}`;
  const env={PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:tmpdir(),DATA_DIR:data,PORT:port,HOSTS:'127.0.0.1',VIEWER_PORT:viewer,TV_AGENT_PORT:agent,TV_AGENT_TOKEN:token,TV_AGENT_SCOPES:'edit,render'};
  let child;
  async function start(){
    child=spawn(process.execPath,['server.mjs'],{env,stdio:['ignore','pipe','inherit']});
    await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw new Error('server start failed')})]);
  }
  async function stop(){
    if(!child||child.exitCode!==null||child.signalCode) return;
    const exit=once(child,'exit');child.kill();await exit;
  }
  t.after(async()=>{await stop();await rm(data,{recursive:true,force:true})});
  await start();
  async function request(host,path,body,expected=200,headers={}){
    const res=await fetch(`http://127.0.0.1:${host}${path}`,{headers:{'Content-Type':'application/json',...headers},method:body?'POST':'GET',body:body?JSON.stringify(body):undefined});
    assert.equal(res.status,expected,`${path} on port ${host}`);
    return res;
  }
  const admin=async(path,body,code)=>(await request(port,'/api/'+path,body,code)).json();
  const bot=async(path,body,code)=>(await request(agent,'/api/'+path,body,code,{authorization})).json();
  await request(agent,'/api/tv',null,401);
  await request(viewer,'/api/settings',null,404);
  await request(viewer,'/api/universe/state',null,403);
  await request(viewer,'/api/tv',{},403);
  await request(viewer,'/api/audience/control',null,403);
  const n=await bot('tv');
  const move={id:'salute',name:'Salute',gesture:'celebrate',side:'left',duration:1};
  await request(viewer,'/api/tv/motion',move,403);
  const motion=await bot('tv/motion',move);
  assert.ok(motion.keys.some(k=>k.left_wrist[1]<-300));
  assert.equal(n.episodes.length,35);
  assert.ok(n.stations.filter(s=>current(n,s,Date.now())).length>=3);
  const stationId=n.stations[0].id;
  const episode={...n.episodes[0],id:'agent-pilot',title:'New program',lines:[{text:'Encore!',speaker:1,duration:1,shot:'right',acting:{action:'wave'}}]};
  episode.motions=[motion];
  episode.lines[0].clips=['auto',motion.id];
  const batch={revision:n.revision,operations:[{type:'episode.save',episode}]};
  await bot('tv',{...batch,preview:true});
  assert.equal((await admin('tv')).revision,n.revision);
  await bot('tv',{revision:n.revision,operations:[{type:'station.take',episodeId:n.episodes[0].id,stationId}]},403);
  const saved=await bot('tv',batch);
  const local=await admin('tv',{...batch,revision:saved.revision,operations:[{type:'episode.save',episode:{...episode,title:'Local edit'}}]});
  await bot('tv',{...batch,revision:saved.revision},409);
  const revised=(await bot('tv')).episodes.find(e=>e.id===episode.id);
  assert.equal(revised.title,'Local edit');
  assert.deepEqual(revised.motions,[motion]);
  assert.deepEqual(revised.lines[0].clips,['auto','salute']);
  revised.lines[0].shot='wide';
  await bot('tv',{revision:local.revision,operations:[{type:'episode.save',episode:revised}]});
  const query=`stationId=${stationId}&episodeId=${episode.id}`;
  const captions=await request(agent,'/api/tv/captions.srt?'+query,null,200,{authorization});
  assert.match(await captions.text(),/Encore!/);
  if(process.env.TV_VERIFY_EXPORT==='1') {
    const image=await request(agent,'/api/tv/storyboard.png?'+query,null,200,{authorization});
    assert.equal(Buffer.from(await image.arrayBuffer()).subarray(1,4).toString(),'PNG');
    const job=await bot('tv/jobs',{stationId,episodeId:episode.id},202);
    for(let i=0;i<100;i++) {
      const pending=(await bot('tv/jobs')).find(j=>j.id===job.id);
      if(pending.status==='done') break;
      assert.notEqual(pending.status,'failed',pending.error);
      await delay(100);
    }
    const video=await request(agent,'/api/tv/media/'+job.id,null,200,{authorization});
    assert.equal(Buffer.from(await video.arrayBuffer()).subarray(4,8).toString(),'ftyp');
  }
  const witness=episode.cast[0];
  const episodeIds=[n.episodes[0].id,episode.id];
  for(const episodeId of episodeIds) await admin('universe/events',{episodeId,witnesses:[witness],summary:'Seen '+episodeId});
  const {poll}=await admin('audience/poll',{stationId,episodeIds,seconds:60},201);
  const state=await request(viewer,'/api/audience/state?stationId='+stationId);
  const cookie=state.headers.get('set-cookie').split(';')[0];
  await request(viewer,'/api/audience/vote',{stationId,pollId:poll.id,episodeId:episode.id},200,{cookie});
  await admin('audience/close',{stationId,pollId:poll.id});
  const live=await (await request(viewer,'/api/tv')).json();
  assert.equal(current(live,live.stations[0],Date.now()).episode.id,episode.id);
  await stop();await start();
  assert.equal((await admin('tv')).stations[0].playlist[0],episode.id);
  assert.deepEqual((await admin('universe/knowledge?name='+encodeURIComponent(witness))).events.map(e=>e.summary),['Seen '+episode.id]);
  const target={kind:'episode',id:episode.id};
  const index=await admin('tv/revisions',{...target,revision:live.revision,action:'snapshot',name:'Premiere'});
  const locked=await admin('tv/revisions',{...target,revision:index.revision,action:'lock',track:'dialogue'});
  await bot('tv/revisions',{...target,revision:locked.revision,action:'unlock',track:'dialogue'},403);
  const proposal={revision:locked.revision,operations:[{type:'episode.save',episode:revised}]};
  revised.lines[0].text='Changed';
  await bot('tv',proposal,409);
  revised.lines[0].text='Encore!';revised.lines[0].shot='left';
  await bot('tv',proposal);
  const original=await admin('tv/revisions?key='+index.snapshots[0].key);
  assert.equal(original.value.lines[0].shot,'wide');
  assert.equal((await admin('tv')).episodes.find(e=>e.id===episode.id).lines[0].shot,'left');
});
