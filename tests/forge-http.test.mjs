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
async function call(base,path,body,expected=200){
  const res=await fetch(base+path,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const data=await res.json();
  assert.equal(res.status,expected,`${path}: ${JSON.stringify(data)}`);
  return data;
}

test('Asset Forge is reachable through the local network API and produces a usable published pin',{timeout:30000},async t=>{
  const dir=await mkdtemp(join(tmpdir(),'forge-http-'));
  const number=await port(), base=`http://127.0.0.1:${number}`;
  const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,DATA_DIR:dir,PORT:String(number),VIEWER_PORT:'',HOSTS:'127.0.0.1',TV_AGENT_PORT:'',ASSETRIZZ_SHA:''},stdio:['ignore','pipe','pipe']});
  t.after(async()=>{if(child.exitCode===null){child.kill();await once(child,'exit');}await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});});
  let ready=false; child.stdout.on('data',c=>{if(String(c).includes('listening on 127.0.0.1'))ready=true;});
  for(let i=0;!ready&&child.exitCode===null&&i<240;i++)await delay(50);
  assert(ready,'server did not start');
  const commands=await call(base,'/api/tv/commands');
  assert.equal(commands.forge.endpoint,'/api/tv/forge');
  const submitted=await call(base,'/api/tv/forge',{autoRun:true,request:{
    type:'prop',description:'A neon birthday cake for the banquet finale',requestedBy:'http-test',
    spec:{kind:'cake',color:'#ff66aa',label:'HAPPY BIRTHDAY',name:'Neon banquet cake',scale:1.12}
  }});
  assert.equal(submitted.request.status,'review');
  assert.equal(submitted.item.status,'review');
  assert.equal(submitted.resource,null);
  assert.ok(submitted.evidence&&submitted.candidate.id);
  const approved=await call(base,'/api/tv/forge/approve',{id:submitted.request.id,actor:'pia'});
  assert.equal(approved.request.status,'fulfilled');
  assert.equal(approved.item.status,'published');
  assert.deepEqual(approved.resource,{id:approved.item.id,version:approved.item.version});
  const library=await call(base,`/api/tv/library?id=${encodeURIComponent(approved.resource.id)}&version=${approved.resource.version}`);
  assert.equal(library.total,1);
  assert.equal(library.items[0].status,'published');
  const network=await call(base,'/api/tv');
  const episode={id:'forge-use',title:'Forge use',kind:'talk',cast:['Ari','Bea'],resources:[approved.resource],
    lines:[{speaker:0,text:'Bring the cake.',duration:2}]};
  const saved=await call(base,'/api/tv',{revision:network.revision,operations:[{type:'episode.save',episode}]});
  assert.ok(saved.episodes.some(e=>e.id==='forge-use'&&e.resources[0].id===approved.resource.id));
  const listed=await call(base,'/api/tv/forge');
  assert.ok(listed.requests.some(r=>r.id===submitted.request.id&&r.status==='fulfilled'));
});
