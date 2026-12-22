// Controlled autonomous creative reuse demonstration.
// Phase A (fresh DATA_DIR, agent context "production-a") requests and generates two
// missing assets through Asset Forge, approves/publishes them, discovers them in the
// creative library and uses them in a saved production.
// Phase B (separate in-process "fresh" context with no asset IDs in its brief) searches
// the library by requirement text, reuses the exact published versions in a second
// production, and creates no new assets.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdir, mkdtemp, rm, writeFile} from 'node:fs/promises';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';

const keep=process.argv.includes('--keep');
const outDir=resolve('cache/reuse-demo');
await mkdir(outDir,{recursive:true});
const basePort=await new Promise((resolvePort,reject)=>{
  const probe=createServer().listen(0,'127.0.0.1');
  probe.once('listening',()=>{const number=probe.address().port;probe.close(()=>resolvePort(number));});
  probe.once('error',reject);
});
const dir=await mkdtemp(join(process.env.TMPDIR||tmpdir(),'reuse-demo-'));
const base=`http://127.0.0.1:${basePort}`;
const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,DATA_DIR:dir,PORT:String(basePort),VIEWER_PORT:'',HOSTS:'127.0.0.1',TV_AGENT_PORT:'',ASSETRIZZ_SHA:''},stdio:['ignore','pipe','pipe']});
let stderr='';child.stderr.on('data',chunk=>{stderr+=chunk;});
async function api(path,body){
  const res=await fetch(base+path,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const data=await res.json();
  if(!res.ok)throw Error(`${path}: ${res.status} ${JSON.stringify(data)}`);
  return data;
}
async function bytes(path){
  const res=await fetch(base+path);
  if(!res.ok)throw Error(`${path}: ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}
const report={startedAt:new Date().toISOString(),node:process.version,platform:process.platform};
let ready=false;child.stdout.on('data',chunk=>{if(String(chunk).includes(`listening on 127.0.0.1:${basePort}`))ready=true;});
try{
  for(let i=0;!ready&&child.exitCode===null&&i<300;i++)await delay(50);
  assert(ready,'server did not start: '+stderr);
  const network=await api('/api/tv');
  const station=network.stations.find(s=>s.enabled);
  // ---------------------------------------------------------------- Phase A
  const phaseA=performance.now();
  const libraryBefore=(await api('/api/tv/library?limit=1')).total;
  const propBrief={type:'prop',description:'A gold desk phone labelled TIP LINE for the late-night call-in set',requestedBy:'agent:production-a',
    spec:{kind:'phone',color:'#e0b34c',label:'TIP LINE',name:'Late-night tip-line phone',scale:1.15,tags:['late-night','call-in','phone']}};
  const motionBrief={type:'motion',description:'A nervous hang-up gesture for the late-night call-in host',requestedBy:'agent:production-a',
    spec:{clipId:'nervous-hangup',name:'Nervous hang-up',duration:2.2,loop:false,tags:['late-night','call-in','gesture'],
      keyframes:[{at:0},{at:.18,ease:'smooth',head_angle:-6,right_wrist:[38,-92],left_wrist:[-14,-24]},
        {at:.42,head_angle:7,right_wrist:[118,-168],left_wrist:[-32,-46]},
        {at:.61,head_angle:12,right_wrist:[104,-156],left_wrist:[-28,-40]},
        {at:.82,head_angle:2,right_wrist:[24,-52],left_wrist:[-8,-12]},{at:1}]}};
  const propDraft=await api('/api/tv/forge',{autoRun:true,request:propBrief});
  const motionDraft=await api('/api/tv/forge',{autoRun:true,request:motionBrief});
  assert.equal(propDraft.request.status,'review');
  assert.equal(motionDraft.request.status,'review');
  for(const draft of [propDraft,motionDraft]){
    assert.equal(draft.item.status,'review');
    assert.ok(draft.evidence?.validated?.includes('library:review-draft'));
  }
  const propDone=await api('/api/tv/forge/approve',{id:propDraft.request.id,actor:'editor:coordinator'});
  const motionDone=await api('/api/tv/forge/approve',{id:motionDraft.request.id,actor:'editor:coordinator'});
  for(const done of [propDone,motionDone]){
    assert.equal(done.request.status,'fulfilled');
    assert.equal(done.item.status,'published');
    assert.deepEqual(done.resource,{id:done.item.id,version:done.item.version});
  }
  // A fresh requirement-only lookup (no IDs supplied): production A's authoring step
  // must find what it just published through the same library search a human uses.
  const foundProp=await api('/api/tv/library?q='+encodeURIComponent('tip line phone')+'&type=prop');
  const foundMotion=await api('/api/tv/library?q='+encodeURIComponent('nervous hang-up')+'&type=motion');
  const propItem=foundProp.items.find(item=>item.id===propDone.item.id&&item.version===propDone.item.version);
  const motionItem=foundMotion.items.find(item=>item.id===motionDone.item.id&&item.version===motionDone.item.version);
  assert.ok(propItem&&motionItem,'published assets are discoverable through library search');
  const cast=['Marnie Bell','Milo Calloway'];
  function episodeFromAssets(id,title,prop,motion){
    const propData=structuredClone(prop.data); propData.id='tip-line-phone';
    Object.assign(propData,{x:640,y:452,z:680,scale:.95});
    const clip=structuredClone(motion.data);
    return {
      id,title,kind:'talk',editorial:{mode:'fiction'},cast,
      stage:{version:1,actors:[{id:'marnie',name:cast[0]},{id:'milo',name:cast[1]}],scenes:[{
        id:'callin-studio',name:'Late-night call-in studio',location:'studio',lighting:'night',
        placements:[{actorId:'marnie',x:430,y:560},{actorId:'milo',x:850,y:560}],
        props:[{id:'callin-desk',kind:'counter',x:640,y:625,scale:1.1,color:'#274e59'},propData]
      }]},
      motions:[clip],
      resources:[{id:prop.id,version:prop.version},{id:motion.id,version:motion.version}],
      lines:[
        {actorId:'marnie',speaker:0,sceneId:'callin-studio',text:'You are on the air with the late-night tip line.',duration:3,shot:'auto',focus:['marnie','tip-line-phone'],zoom:1.45,performances:{marnie:'idle',milo:'idle'}},
        {actorId:'milo',speaker:1,sceneId:'callin-studio',text:'Wait. They hung up.',duration:2.5,shot:'auto',focus:['milo','tip-line-phone'],zoom:1.7,performances:{marnie:'idle',milo:clip.id}}
      ]
    };
  }
  const first=episodeFromAssets('late-night-tip-a','Late-Night Tip Line (Production A)',propItem,motionItem);
  const firstSaved=await api('/api/tv',{revision:network.revision,preview:true,operations:[{type:'episode.save',episode:first}]});
  assert.ok(firstSaved.episodes.some(e=>e.id===first.id));
  const savedA=await api('/api/tv',{revision:network.revision,operations:[{type:'episode.save',episode:first}]});
  const revA=savedA.revision;
  async function markUsed(resources){
    for(const pin of resources){
      const current=await api('/api/tv/library?limit=1');
      await api('/api/tv/library',{revision:current.revision,action:'use',id:pin.id,version:pin.version});
    }
  }
  await markUsed(first.resources);
  const storyA=await bytes(`/api/tv/storyboard.png?episodeId=${first.id}&stationId=${station.id}`);
  await writeFile(join(outDir,'production-a-storyboard.png'),storyA);
  const frameA=await bytes(`/api/tv/frame.png?episodeId=${first.id}&stationId=${station.id}&t=4.2`);
  await writeFile(join(outDir,'production-a-phone.png'),frameA);
  const phaseAMs=Math.round(performance.now()-phaseA);

  // ---------------------------------------------------------------- Phase B (fresh process/context)
  // A separate Node process receives only a brief, server URL, station id, library
  // revision and output path. No asset IDs, versions, hashes or request handles cross
  // the boundary; it must discover the assets through the library HTTP API.
  const phaseB=performance.now();
  const agent=spawn(process.execPath,['scripts/reuse-second-agent.mjs','--base',base,'--station',station.id,'--revision',String(revA),'--out',join(outDir,'production-b-storyboard.png')],
    {env:{...process.env},stdio:['ignore','pipe','pipe']});
  let agentOut='',agentErr='';agent.stdout.on('data',chunk=>{agentOut+=chunk;});agent.stderr.on('data',chunk=>{agentErr+=chunk;});
  const [agentCode]=await once(agent,'exit');
  assert.equal(agentCode,0,'fresh-context reuse agent failed: '+agentErr);
  const second=JSON.parse(agentOut.trim().split(/\r?\n/).at(-1));
  const phaseBMs=Math.round(performance.now()-phaseB);
  const reuseProp=second.assets.find(a=>a.type==='prop'),reuseMotion=second.assets.find(a=>a.type==='motion');
  assert.equal(reuseProp.id,propItem.id);assert.equal(reuseProp.version,propItem.version);assert.equal(reuseProp.hash,propItem.hash);
  assert.equal(reuseMotion.id,motionItem.id);assert.equal(reuseMotion.version,motionItem.version);assert.equal(reuseMotion.hash,motionItem.hash);
  assert.equal(second.forgeRequests,0);assert.equal(second.newLibraryItems,0);
  const revB=second.revision;
  const totalAfterB=(await api('/api/tv/library?limit=1')).total;
  const forgeAfter=(await api('/api/tv/forge')).requests.length;
  const libraryAfter=await api('/api/tv/library?limit=500');
  report.finishedAt=new Date().toISOString();
  report.measurements={
    libraryBefore,libraryAfter:totalAfterB,libraryGrowth:totalAfterB-libraryBefore,
    newAssetsCreated:2,existingAssetsRetrieved:2,existingAssetsModified:0,
    duplicateGenerationCallsAvoidedInPhaseB:2,forgeRequestsTotal:forgeAfter,
    generationCalls:2,phaseAMs,phaseBMs,totalMs:Math.round(performance.now()-phaseA),
    phaseBSearchQueries:second.searchQueries.length,phaseBNewLibraryItems:second.newLibraryItems
  };
  report.assetA={requestId:propDraft.request.id,id:propDone.item.id,version:propDone.item.version,type:'prop',hash:propDone.item.hash,provenance:propDone.item.provenance,evidenceKeys:Object.keys(propDone.evidence||{})};
  report.assetB={requestId:motionDraft.request.id,id:motionDone.item.id,version:motionDone.item.version,type:'motion',hash:motionDone.item.hash,provenance:motionDone.item.provenance,evidenceKeys:Object.keys(motionDone.evidence||{})};
  report.productionA={episodeId:first.id,revision:revA,resources:first.resources,storyboardBytes:storyA.length,frameBytes:frameA.length,artifacts:['cache/reuse-demo/production-a-storyboard.png','cache/reuse-demo/production-a-phone.png']};
  report.productionB={...second,artifact:'cache/reuse-demo/production-b-storyboard.png'};
  report.station=station.id;
  report.libraryRevision=libraryAfter.revision;
  report.pinsResolved=libraryAfter.items.filter(i=>[propDone.item.id,motionDone.item.id].includes(i.id)).map(i=>({id:i.id,version:i.version,status:i.status,uses:i.uses,hash:i.hash}));
  await writeFile(join(outDir,'report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report,null,2));
  console.log('Reuse demonstration passed. Artifacts:',outDir);
}finally{
  if(child.exitCode===null){child.kill();await once(child,'exit');}
  if(!keep)await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:100});
  else console.log('Kept data directory:',dir);
}
