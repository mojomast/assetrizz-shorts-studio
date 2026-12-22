// Real-server demonstration of flagship Production E's key audience decision.
// Installs all flagship episodes on channel 82, attaches the aligned "topper"
// decision (hold / open / nana, each starting at shared-prefix local 60 s), lets
// the scheduled poll activate on air, votes, waits for auto-close, verifies the
// bounded branch overlay + parent resume + guide + winner-only canon, and saves
// a report and frame under cache/flagship-interactive/.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {copyFile,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {flagships,flagshipStation,interactive,FLAGSHIP_IDS} from '../lib/flagships.mjs';
import {episode} from '../lib/network.mjs';
import {schedule,xmltv} from '../lib/schedule.mjs';

const outDir=resolve('cache/flagship-interactive'); await mkdir(outDir,{recursive:true});
const root=process.env.ASSETRIZZ_ROOT??resolve('data/real-rigs');
const ids=JSON.parse(await readFile(join(root,'selection.json'),'utf8'));
async function freePort(){const probe=createServer().listen(0,'127.0.0.1');await once(probe,'listening');const port=probe.address().port;probe.close();await once(probe,'close');return port;}
const [port,viewerPort]=await Promise.all([freePort(),freePort()]);
const editor=`http://127.0.0.1:${port}`, viewer=`http://127.0.0.1:${viewerPort}`;
const dataDir=await mkdtemp(join(process.env.TMPDIR||tmpdir(),'flagship-interactive-'));
const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,DATA_DIR:dataDir,PORT:String(port),VIEWER_PORT:String(viewerPort),HOSTS:'127.0.0.1',TV_AGENT_PORT:'',ASSETRIZZ_SHA:''},stdio:['ignore','pipe','pipe']});
let stderr='';child.stderr.on('data',chunk=>{stderr+=chunk;});
async function http(base,path,body,cookie=''){
  const headers={...(body!==undefined?{'Content-Type':'application/json'}:{}),...(cookie?{cookie}:{})};
  const res=await fetch(base+path,body===undefined?{headers}:{method:'POST',headers,body:JSON.stringify(body)});
  const data=await res.json();
  if(!res.ok)throw Error(`${path}: ${res.status} ${JSON.stringify(data)}`);
  return {data,res};
}
const api=(path,body)=>http(editor,path,body).then(r=>r.data);
const viewerApi=(path,body,cookie)=>http(viewer,path,body,cookie);
function locate(ep,seconds){
  let start=0;
  for(let i=0;i<ep.lines.length;i++){
    const duration=ep.lines[i].duration;
    if(seconds>=start&&seconds<start+duration-1e-9)return {line:i,offset:Math.round((seconds-start)*1000)/1000};
    start+=duration;
  }
  throw Error(`No line covers ${seconds}s in ${ep.id}`);
}
const report={startedAt:new Date().toISOString()};
try{
  let ready=false;child.stdout.on('data',chunk=>{if(String(chunk).includes(`listening on 127.0.0.1:${port}`))ready=true;});
  for(let i=0;!ready&&child.exitCode===null&&i<300;i++)await delay(50);
  assert(ready,'server did not start: '+stderr);

  // Build flagship documents and attach the key decision using aligned offsets.
  const raw=flagships(ids);
  const entryRaw=raw.find(ep=>ep.id===FLAGSHIP_IDS.interactive);
  const holdRaw=structuredClone(entryRaw);
  holdRaw.id='flagships-interactive-hold'; holdRaw.title='The Missing Topper: Hold the Doors'; delete holdRaw.decisions;
  const decisionAt=locate(entryRaw,48);
  const branches={hold:'flagships-interactive-hold',open:FLAGSHIP_IDS.interactiveOpen,nana:FLAGSHIP_IDS.interactiveNana};
  entryRaw.decisions=[{
    id:'topper',title:'The Missing Topper',detail:'Hold the doors, open the kitchen, or ask Nana?',
    at:decisionAt,openSeconds:12,default:'hold',
    options:[
      {id:'hold',label:'Hold the doors',episodeId:branches.hold,offset:60},
      {id:'open',label:'Open the kitchen',episodeId:branches.open,offset:60},
      {id:'nana',label:'Ask Nana',episodeId:branches.nana,offset:60}
    ]
  }];
  const episodes=raw.map(ep=>episode(JSON.parse(JSON.stringify(ep))));
  const holdEpisode=episode(JSON.parse(JSON.stringify(holdRaw)));
  // Future start: install, stage canon proposals and prepare viewer cookies first.
  const startFuture=Date.now()+600_000;
  const station={...flagshipStation(startFuture),start:startFuture,
    playlist:[FLAGSHIP_IDS.interactive,FLAGSHIP_IDS.sitcom,FLAGSHIP_IDS.documentary,FLAGSHIP_IDS.talk,FLAGSHIP_IDS.news]};
  let network=await api('/api/tv');
  const episodeCountBefore=network.episodes.length;
  const operations=[...episodes.map(ep=>({type:'episode.save',episode:ep})),{type:'episode.save',episode:holdEpisode},{type:'station.save',station}];
  await api('/api/tv',{revision:network.revision,preview:true,operations});
  network=await api('/api/tv',{revision:network.revision,operations});
  assert.equal(network.episodes.length,episodeCountBefore+10);
  assert.equal(network.stations.find(s=>s.id==='gilded-spoon-tv').number,'82');

  // Continuity proposals: only the winning branch's proposal should publish.
  const openEvent=await api('/api/universe/events',{episodeId:branches.open,witnesses:['Marnie Bell','Theo Park','Priya Nair'],
    summary:'Theo and Milo crowned the anniversary cake with a silver ladle from the night kitchen.',
    reaction:{name:'Marnie Bell',emotion:'Relieved and proud of the improvised topper'}});
  const nanaEvent=await api('/api/universe/events',{episodeId:branches.nana,witnesses:['Nana Saffron','Marnie Bell'],
    summary:'Nana admitted she hid the gilded spoon topper in the bouquet so everyone would slow down.',
    reaction:{name:'Nana Saffron',emotion:'Pleased that the family took a breath together'}});
  const holdEvent=await api('/api/universe/events',{episodeId:branches.hold,witnesses:['Milo Calloway','Priya Nair'],
    summary:'Milo found the gilded spoon topper hidden in the bouquet.'});

  // Three fresh viewer cookies, then put channel 82 on air 47 s into the entry episode.
  const cookies=[];
  for(let i=0;i<3;i++){const {res}=await http(viewer,'/api/audience/state?stationId=gilded-spoon-tv');cookies.push(res.headers.get('set-cookie').split(';')[0]);}
  network=await api('/api/tv');
  const liveStation={...network.stations.find(s=>s.id==='gilded-spoon-tv'),start:Date.now()-47_000};
  network=await api('/api/tv',{revision:network.revision,operations:[{type:'station.save',station:liveStation}]});
  const armedAt=Date.now();

  // Scheduled decision must open automatically at entry time 0:48 without /arm.
  let poll=null;
  const openDeadline=Date.now()+8000;
  while(Date.now()<openDeadline&&!poll){
    const {data}=await http(viewer,'/api/audience/state?stationId=gilded-spoon-tv');
    if(data.poll?.status==='open'&&data.poll.kind==='decision')poll=data.poll;
    else await delay(100);
  }
  if(!poll){
    const latest=await api('/api/tv');const status=await api('/api/audience/status?stationId=gilded-spoon-tv');
    console.error('DEBUG',JSON.stringify({station:latest.stations.find(s=>s.id==='gilded-spoon-tv'),status,entryDecisions:latest.episodes.find(e=>e.id==='flagships-interactive').decisions,now:Date.now()},null,2));
  }
  assert.ok(poll,'scheduled topper poll opened automatically');
  assert.equal(poll.options.length,3);
  assert.deepEqual(poll.options.map(o=>o.id).sort(),['hold','nana','open']);
  assert.equal(poll.options.find(o=>o.id==='open').offset,60);
  const stateAt=Date.now();
  const vote=async(cookie,optionId)=>{const {data}=await viewerApi('/api/audience/vote',{stationId:'gilded-spoon-tv',pollId:poll.id,optionId},cookie);return data;};
  // 2 votes for "open", 1 vote for "nana": "open" wins; "nana" and "hold" lose.
  const v1=await vote(cookies[0],'open');const v2=await vote(cookies[1],'open');const v3=await vote(cookies[2],'nana');
  assert.equal(v1.pollId??poll.id,poll.id);

  // Wait for auto-close and branch window.
  let closed=null;
  const closeDeadline=Date.now()+22000;
  while(Date.now()<closeDeadline&&!closed){
    const {data}=await http(viewer,'/api/audience/state?stationId=gilded-spoon-tv');
    if(data.poll?.status==='closed'&&data.poll.committed&&data.branch)closed=data;
    else await delay(150);
  }
  assert.ok(closed,'poll auto-closed and branch committed');
  assert.equal(closed.poll.winner,'open');
  assert.equal(closed.poll.effective,'open');
  assert.equal(closed.poll.basis,'votes');
  const branch=closed.branch;
  assert.equal(branch.episodeId,branches.open);
  assert.equal(branch.offsetMs,60000);
  assert.equal(Math.round(branch.end-branch.start),120000,'remaining 2:00 of the 3:00 branch episode');
  assert.equal(closed.poll.options.find(o=>o.id==='open').count,2);
  assert.equal(closed.poll.options.find(o=>o.id==='nana').count,1);
  assert.equal('votes' in closed.poll,false);

  // Canon: winner published, both losing proposals remain proposed and relationships untouched.
  const universe=await api('/api/universe/state');
  const status=id=>universe.events.find(e=>e.id===id)?.status;
  assert.equal(status(openEvent.id),'published');
  assert.equal(status(nanaEvent.id),'proposed');
  assert.equal(status(holdEvent.id),'proposed');
  assert.equal(universe.events.find(e=>e.id===openEvent.id).pollId,closed.poll.id);
  const marnie=await api('/api/universe/knowledge?name='+encodeURIComponent('Marnie Bell'));
  const knownIds=new Set(marnie.events.map(event=>event.id));
  assert.ok(knownIds.has(openEvent.id),'winner canon appears in witness knowledge');
  assert.ok(!knownIds.has(nanaEvent.id)&&!knownIds.has(holdEvent.id),'losing proposals never enter knowledge');

  // Schedule: branch plays from local 60 s, losers never air, parent loop resumes with A on time.
  network=await api('/api/tv');
  const live=network.stations.find(s=>s.id==='gilded-spoon-tv');
  const atSlot=schedule(network,live);
  const during=atSlot(branch.start+1000);
  assert.equal(during.episode.id,branches.open);
  assert.equal(during.start,branch.start-60000,'viewer local time begins at the shared-prefix divergence');
  assert.equal(Math.round((branch.start+1000-during.start)/1000),61);
  assert.equal(during.branch.optionId,'open');
  const allIds=[];
  for(let t=branch.start+1000;t<branch.end;t+=10000)allIds.push(atSlot(t).episode.id);
  assert.ok(allIds.every(id=>id===branches.open));
  assert.ok(!allIds.includes(branches.nana)&&!allIds.includes('flagships-interactive-hold'));
  const after=atSlot(branch.end+1000);
  assert.equal(after.episode.id,FLAGSHIP_IDS.sitcom,'parent playlist loop resumes at the next show');
  assert.equal(after.start,live.start+180000,'resumed parent slot is aligned to the original station clock');
  const guide=xmltv(network,branch.start-2000,branch.end+5000);
  assert.match(guide,/The Missing Topper: Open the Kitchen/);
  assert.match(guide,/The Dishwasher Incident/);

  // Persist frame + report evidence.
  const frameRes=await fetch(`${editor}/api/tv/frame.png?episodeId=${branches.open}&stationId=gilded-spoon-tv&t=90`);
  assert.ok(frameRes.ok);const frame=Buffer.from(await frameRes.arrayBuffer());await writeFile(join(outDir,'open-branch-frame.png'),frame);
  report.finishedAt=new Date().toISOString();
  report.manifest=interactive;
  report.decision={attachedAt:decisionAt,activationAt:new Date(poll.openedAt).toISOString(),
    expiresAt:new Date(poll.expiresAt).toISOString(),openedAfterMs:poll.openedAt-armedAt,openSeconds:poll.expiresAt-poll.openedAt,
    pollId:poll.id};
  report.votes={open:2,nana:1,hold:0};
  report.winner={winner:closed.poll.winner,effective:closed.poll.effective,basis:closed.poll.basis,
    episodeId:branch.episodeId,offsetMs:branch.offsetMs,branchWindowMs:branch.end-branch.start,start:branch.start,end:branch.end};
  report.during={episodeId:during.episode.id,slotStart:during.start,localSecondsAtPlus1s:Math.round((branch.start+1000-during.start)/1000)};
  report.after={episodeId:after.episode.id,slotStart:after.start,expectedParentSlotStart:live.start+180000};
  report.canon={open:status(openEvent.id),nana:status(nanaEvent.id),hold:status(holdEvent.id),
    winnerVisibleToWitness:true,losersInvisibleToKnowledge:true};
  report.guideContainsBranch=true;report.guideContainsResumedShow=true;
  report.frame={path:'cache/flagship-interactive/open-branch-frame.png',bytes:frame.length};
  report.allFlagshipEpisodesInstalled=network.episodes.length;
  await writeFile(join(outDir,'report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify({decision:report.decision,winner:report.winner,during:report.during,after:report.after,canon:report.canon,frame:report.frame},null,2));
  console.log('Flagship interactive demonstration passed. Artifacts:',outDir);
}finally{
  if(child.exitCode===null){child.kill();await once(child,'exit');}
  await rm(dataDir,{recursive:true,force:true,maxRetries:5,retryDelay:100});
}
