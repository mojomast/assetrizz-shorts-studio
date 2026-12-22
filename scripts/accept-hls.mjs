// Real-process HLS restart/supervisor acceptance. Requires FFmpeg + canvas.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp, rm} from 'node:fs/promises';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';

async function freePort(){
  const probe=createServer().listen(0,'127.0.0.1');await once(probe,'listening');
  const port=probe.address().port;probe.close();await once(probe,'close');return port;
}
async function boot(dataDir){
  const port=await freePort(),base=`http://127.0.0.1:${port}`;
  const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,DATA_DIR:dataDir,PORT:String(port),VIEWER_PORT:'',HOSTS:'127.0.0.1',TV_AGENT_PORT:'',ASSETRIZZ_SHA:''},stdio:['ignore','pipe','pipe']});
  let ready=false,stderr='';child.stdout.on('data',c=>{if(String(c).includes(`listening on 127.0.0.1:${port}`))ready=true;});child.stderr.on('data',c=>{stderr+=c;});
  for(let i=0;!ready&&child.exitCode===null&&i<300;i++)await delay(50);
  if(!ready)throw Error('server failed to start: '+stderr);
  return {child,base};
}
async function stop(server){
  if(server.child.exitCode===null){server.child.kill();await once(server.child,'exit');}
}
async function call(base,path,body){
  const res=await fetch(base+path,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const data=await res.json();assert.ok(res.ok,`${res.status} ${JSON.stringify(data)}`);return data;
}
async function until(check,ms=15000){
  const end=Date.now()+ms;
  while(Date.now()<end){const value=await check();if(value)return value;await delay(100);}
  throw Error('timed out');
}
const dir=await mkdtemp(join(process.env.TMPDIR||tmpdir(),'accept-hls-'));
let server;
try{
  server=await boot(dir);
  const started=await call(server.base,'/api/hls/start',{stationId:'ch1'});
  assert.equal(started.stations[0].running,true);
  assert.equal(started.stations[0].autoStart,true);
  const first=await until(async()=>{
    const row=(await call(server.base,'/api/hls/status')).stations[0];
    return row.running&&row.playlist&&row.sequence!==undefined&&row;
  });
  const index1=await fetch(server.base+first.playlist).then(r=>r.text());
  assert.match(index1,/^#EXTM3U/);
  const firstSequence=first.sequence;
  await stop(server);
  // Fresh process: no POST /api/hls/start is made.
  server=await boot(dir);
  const resumed=await until(async()=>{
    const row=(await call(server.base,'/api/hls/status')).stations[0];
    return row.running&&row.autoStart&&row.playlist&&row.sequence>firstSequence&&row.restarts>=0&&row;
  });
  const index2=await fetch(server.base+resumed.playlist).then(r=>r.text());
  assert.match(index2,/^#EXTM3U/);
  const segment=await fetch(server.base+`/api/hls/ch1/${resumed.sequence}.ts`);
  assert.equal(segment.status,200);assert.equal(segment.headers.get('content-type'),'video/mp2t');
  const bytes=Buffer.from(await segment.arrayBuffer());
  assert.ok(bytes.length>188&&bytes.length%188===0);
  const stopped=await call(server.base,'/api/hls/stop',{stationId:'ch1'});
  assert.equal(stopped.stations[0].running,false);
  assert.equal(stopped.stations[0].autoStart,false);
  console.log(JSON.stringify({firstSequence,resumedSequence:resumed.sequence,resumedWithoutPost:true,restarts:resumed.restarts,segmentBytes:bytes.length,source:resumed.source,episodeId:resumed.episodeId},null,2));
}finally{
  if(server)await stop(server);
  await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});
}
