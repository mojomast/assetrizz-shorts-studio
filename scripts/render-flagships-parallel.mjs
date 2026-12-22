// Render flagship MP4s in parallel child processes using the shared render CLI.
// Usage: node scripts/render-flagships-parallel.mjs [--fps 12] [--concurrency 4]
//        [--out data/flagships] [--only id,id]
import {spawn} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {parseArgs} from 'node:util';

const {values}=parseArgs({options:{fps:{type:'string',default:'12'},concurrency:{type:'string',default:'4'},
  out:{type:'string',default:'data/flagships'},only:{type:'string',default:''}}});
const dir=resolve(values.out);
const fps=Number(values.fps), concurrency=Math.max(1,Math.min(8,Number(values.concurrency)||4));
if(![12,24,25,30].includes(fps))throw Error('fps must be 12, 24, 25 or 30');
const operations=JSON.parse(readFileSync(join(dir,'operations.json'),'utf8'));
const episodes=operations.filter(op=>op.type==='episode.save').map(op=>op.episode);
const station=operations.find(op=>op.type==='station.save').station;
const wanted=new Set(values.only.split(',').map(s=>s.trim()).filter(Boolean));
const queue=episodes.filter(ep=>!wanted.size||wanted.has(ep.id));
const inputDir=join(dir,'inputs');mkdirSync(inputDir,{recursive:true});
mkdirSync('cache',{recursive:true});
const results=[];let active=0,index=0;const started=Date.now();
function runOne(ep){
  return new Promise((resolvePromise,reject)=>{
    const input=join(inputDir,`${ep.id}.json`);
    writeFileSync(input,JSON.stringify({episode:ep,station},null,2));
    const output=join(dir,`${ep.id}.mp4`),manifest=join(dir,`${ep.id}.manifest.json`);
    const begin=Date.now();
    const child=spawn(process.execPath,['scripts/render.mjs',input,output,'--fps',String(fps),'--preset','720p','--manifest',manifest],{stdio:['ignore','ignore','pipe']});
    let err='';child.stderr.on('data',chunk=>{err=(err+chunk).slice(-2000);});
    child.on('exit',code=>{
      if(code!==0)return reject(Error(`${ep.id}: render failed (${code}) ${err}`));
      const result={episodeId:ep.id,fps,seconds:Math.round((Date.now()-begin)/100)/10,
        bytes:statSync(output).size,manifest:JSON.parse(readFileSync(manifest,'utf8'))};
      results.push(result);resolvePromise(result);
    });
    child.on('error',reject);
  });
}
function next(){
  if(index>=queue.length)return;
  const ep=queue[index++];active++;
  runOne(ep).then(result=>{
    console.log(`rendered ${result.episodeId} ${result.fps}fps ${result.seconds}s ${(result.bytes/1048576).toFixed(1)}MB sha256=${result.manifest.sha256.slice(0,12)}`);
  }).catch(error=>{
    console.error(error.message);process.exitCode=1;
  }).finally(()=>{
    active--;
    if(index<queue.length)next();
    else if(active===0)finish();
  });
}
function finish(){
  const summaryPath=join(dir,`render-summary-${fps}fps.json`);
  let previous=[];
  try{previous=JSON.parse(readFileSync(summaryPath,'utf8')).rendered??[];}catch{}
  const merged=new Map(previous.filter(r=>queue.some(ep=>ep.id===r.episodeId)).map(r=>[r.episodeId,r]));
  for(const r of results)merged.set(r.episodeId,r);
  const summary={fps,concurrency,totalSeconds:Math.round((Date.now()-started)/100)/10,
    rendered:[...merged.values()].sort((a,b)=>a.episodeId.localeCompare(b.episodeId))};
  writeFileSync(summaryPath,JSON.stringify(summary,null,2));
  console.log(`done: ${results.length}/${queue.length} in ${summary.totalSeconds}s`);
  for(const ep of queue)if(!existsSync(join(dir,`${ep.id}.mp4`))){console.error('missing',ep.id);process.exitCode=1;}
}
for(let i=0;i<Math.min(concurrency,queue.length);i++)next();
