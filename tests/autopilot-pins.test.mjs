import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp, rm} from 'node:fs/promises';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';

async function port(){
  const probe=createServer().listen(0,'127.0.0.1');
  await once(probe,'listening');
  const value=probe.address().port;
  probe.close();
  await once(probe,'close');
  return value;
}
async function boot(dir){
  const number=await port();
  const base=`http://127.0.0.1:${number}`;
  const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,DATA_DIR:dir,PORT:String(number),VIEWER_PORT:'',HOSTS:'127.0.0.1',TV_AGENT_PORT:'',ASSETRIZZ_SHA:''},stdio:['ignore','pipe','pipe']});
  let stderr='';
  child.stderr.on('data',chunk=>{stderr+=chunk;});
  let ready=false;
  child.stdout.on('data',chunk=>{if(String(chunk).includes('listening on 127.0.0.1'))ready=true;});
  for(let i=0;!ready&&child.exitCode===null&&i<240;i++)await delay(50);
  if(!ready)throw Error('server did not start: '+stderr);
  return {child,base};
}
async function stop(child){
  if(child.exitCode!==null)return;
  child.kill();
  await once(child,'exit');
}
async function json(base,path,body){
  const res=await fetch(base+path,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const data=await res.json();
  assert.ok(res.ok,`${res.status} ${JSON.stringify(data)}`);
  return data;
}

test('cold-start autopilot preview resolves published resource pins against SQLite',{timeout:30000},async t=>{
  const dir=await mkdtemp(join(tmpdir(),'autopilot-pin-'));
  let server;
  t.after(async()=>{if(server)await stop(server.child);await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});});
  server=await boot(dir);
  const network=await json(server.base,'/api/tv');
  const library=await json(server.base,'/api/tv/library?type=camera&limit=500');
  const camera=library.items[0];
  assert.ok(camera?.id&&camera.version);
  const stationId=network.stations.find(s=>s.kind===undefined&&s.enabled).id;
  const template={id:'pinned-template',title:'Pinned template',kind:'talk',cast:['Ari','Bea'],
    resources:[{id:camera.id,version:camera.version}],
    lines:[{speaker:0,text:'Pinned {{topic}}',duration:3}]};
  await json(server.base,'/api/tv',{revision:network.revision,preview:true,operations:[{type:'episode.save',episode:template}]});
  await json(server.base,'/api/tv',{revision:network.revision,operations:[{type:'episode.save',episode:template}]});
  await stop(server.child);
  // Fresh process: its first network operation is autopilot, before any library route opens SQLite.
  server=await boot(dir);
  const after=await json(server.base,'/api/tv');
  assert.equal(after.revision,1);
  const preview=await json(server.base,'/api/autopilot/preview',{templateId:'pinned-template',stationId,
    plan:{prefix:'pin',rows:[{vars:{topic:'One'}},{vars:{topic:'Two'}}]},revision:after.revision});
  assert.equal(preview.episodes.length,2);
  assert.deepEqual(preview.episodes[0].resources,[{id:camera.id,version:camera.version}]);
  assert.match(preview.episodes[1].lines[0].text,/Two/);
  // An unknown pin is still rejected without consuming a network revision.
  const broken={...template,id:'broken-pin',resources:[{id:'not-published',version:'1.0.0'}]};
  const denied=await fetch(server.base+'/api/tv',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision:after.revision,operations:[{type:'episode.save',episode:broken}]})});
  assert.equal(denied.status,400);
  assert.equal((await json(server.base,'/api/tv')).revision,after.revision);
});
