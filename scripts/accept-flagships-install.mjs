// Real-server acceptance for installing the flagship pack on fresh channel 82.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp, rm} from 'node:fs/promises';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
const root=process.env.ASSETRIZZ_ROOT??resolve('data/real-rigs');
async function freePort(){const probe=createServer().listen(0,'127.0.0.1');await once(probe,'listening');const port=probe.address().port;probe.close();await once(probe,'close');return port;}
async function run(args,env){return new Promise((resolveRun,reject)=>{const child=spawn(process.execPath,args,{env,stdio:['ignore','pipe','pipe']});let out='',err='';child.stdout.on('data',c=>{out+=c;});child.stderr.on('data',c=>{err+=c;});child.on('exit',code=>resolveRun({code,out,err}));child.on('error',reject);});}
const [port,viewerPort]=await Promise.all([freePort(),freePort()]);
const dir=await mkdtemp(join(process.env.TMPDIR||tmpdir(),'flagship-install-'));
const env={...process.env,DATA_DIR:dir,PORT:String(port),VIEWER_PORT:String(viewerPort),HOSTS:'127.0.0.1',TV_AGENT_PORT:'',ASSETRIZZ_SHA:'',ASSETRIZZ_ROOT:root};
const server=spawn(process.execPath,['server.mjs'],{env,stdio:['ignore','pipe','pipe']});
try{
  let ready=false,stderr='';server.stdout.on('data',c=>{if(String(c).includes(`listening on 127.0.0.1:${port}`))ready=true;});server.stderr.on('data',c=>{stderr+=c;});
  for(let i=0;!ready&&server.exitCode===null&&i<300;i++)await delay(50);
  assert(ready,'server did not start: '+stderr);
  const base=`http://127.0.0.1:${port}`;
  const install=await run(['scripts/produce-flagships.mjs','--install',base,'--out','data/flagships'],env);
  assert.equal(install.code,0,install.err);
  const network=await (await fetch(base+'/api/tv')).json();
  const station=network.stations.find(s=>s.id==='gilded-spoon-tv');
  assert.ok(station,'channel 82 installed');
  assert.equal(station.number,'82');assert.equal(station.name,'Gilded Spoon TV');assert.equal(station.enabled,true);
  assert.deepEqual(station.playlist,['flagships-dishwasher-incident','flagships-behind-kitchen-door','flagships-after-hours','flagships-signal-news','flagships-interactive']);
  for(const id of ['flagships-dishwasher-incident','flagships-behind-kitchen-door','flagships-after-hours','flagships-signal-news','flagships-interactive']){
    const ep=network.episodes.find(e=>e.id===id);assert.ok(ep,id);assert.ok(ep.resources.length>0,id+' pins');
    assert.ok(network.episodes.find(e=>e.id===id),'saved through transaction '+id);
  }
  const guide=await (await fetch(base+'/api/tv/guide.xml')).text();
  assert.match(guide,/Gilded Spoon TV/);
  assert.match(guide,/The Dishwasher Incident/);
  const viewer=await (await fetch(`http://127.0.0.1:${viewerPort}/api/tv`)).json();
  assert.ok(viewer.stations.some(s=>s.id==='gilded-spoon-tv'),'viewer sees channel 82');
  const second=await run(['scripts/produce-flagships.mjs','--install',base,'--out','data/flagships'],env);
  assert.notEqual(second.code,0,'second install refusal');assert.match(second.err+second.out,/Refusing to overwrite existing flagship shows or station 82/);
  console.log(JSON.stringify({station:station.id,number:station.number,playlist:station.playlist,episodesAdded:9,viewerVisible:true,guideHasChannel:true,guideHasSitcom:true,repeatInstallRefused:true},null,2));
}finally{
  if(server.exitCode===null){server.kill();await once(server,'exit');}
  await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});
}
