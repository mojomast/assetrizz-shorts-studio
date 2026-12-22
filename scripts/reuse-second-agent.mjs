// Fresh-context second production agent for scripts/demo-reuse.mjs.
// It receives only a brief, a server URL, station id, network revision and output path.
// It discovers every reusable asset through the published creative-library HTTP API.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
const arg=name=>process.argv[process.argv.indexOf('--'+name)+1];
const base=arg('base'), stationId=arg('station'), revision=Number(arg('revision')), out=resolve(arg('out'));
const started=performance.now();
async function api(path,body){
  const res=await fetch(base+path,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const data=await res.json();
  if(!res.ok)throw Error(`${path}: ${res.status} ${JSON.stringify(data)}`);
  return data;
}
const brief={format:'late-night call-in segment',needs:['a phone labelled TIP LINE on the desk','a nervous hang-up gesture for the host']};
const queries=['tip line phone','nervous hang-up'];
const before=await api('/api/tv/library?limit=1');
const forgeBefore=(await api('/api/tv/forge')).requests.length;
const prop=(await api('/api/tv/library?'+new URLSearchParams({q:queries[0],type:'prop',limit:10}))).items[0];
const motion=(await api('/api/tv/library?'+new URLSearchParams({q:queries[1],type:'motion',limit:10}))).items.find(i=>i.type==='motion');
assert.ok(prop&&prop.status==='published','a published prop satisfies the first requirement');
assert.ok(motion&&motion.status==='published','a published motion satisfies the second requirement');
const propData=structuredClone(prop.data);propData.id='tip-line-phone';
Object.assign(propData,{x:640,y:452,z:680,scale:.95});
const clip=structuredClone(motion.data);
const cast=['Marnie Bell','Milo Calloway'];
const episode={id:'late-night-tip-b',title:'Late-Night Tip Line (Production B, reused assets)',kind:'talk',editorial:{mode:'fiction'},cast,
  stage:{version:1,actors:[{id:'marnie',name:cast[0]},{id:'milo',name:cast[1]}],scenes:[{id:'callin-studio',name:'Late-night call-in studio',location:'studio',lighting:'night',
    placements:[{actorId:'marnie',x:430,y:560},{actorId:'milo',x:850,y:560}],
    props:[{id:'callin-desk',kind:'counter',x:640,y:625,scale:1.1,color:'#274e59'},propData]}]},
  motions:[clip],resources:[{id:prop.id,version:prop.version},{id:motion.id,version:motion.version}],
  lines:[
    {actorId:'marnie',speaker:0,sceneId:'callin-studio',text:'You are on the air with the late-night tip line.',duration:3,shot:'auto',focus:['marnie','tip-line-phone'],zoom:1.45,performances:{marnie:'idle',milo:'idle'}},
    {actorId:'milo',speaker:1,sceneId:'callin-studio',text:'Wait. They hung up.',duration:2.5,shot:'auto',focus:['milo','tip-line-phone'],zoom:1.7,performances:{marnie:'idle',milo:clip.id}}
  ]};
await api('/api/tv',{revision,preview:true,operations:[{type:'episode.save',episode}]});
const saved=await api('/api/tv',{revision,operations:[{type:'episode.save',episode}]});
for(const pin of episode.resources){
  const current=await api('/api/tv/library?limit=1');
  await api('/api/tv/library',{revision:current.revision,action:'use',id:pin.id,version:pin.version});
}
const res=await fetch(`${base}/api/tv/storyboard.png?episodeId=${episode.id}&stationId=${stationId}`);
assert.ok(res.ok,'storyboard render');const storyboard=Buffer.from(await res.arrayBuffer());
await mkdir(dirname(out),{recursive:true});await writeFile(out,storyboard);
const after=await api('/api/tv/library?limit=1');
const forgeAfter=(await api('/api/tv/forge')).requests.length;
assert.equal(after.total,before.total,'no new library items');
assert.equal(forgeAfter,forgeBefore,'no new forge requests');
console.log(JSON.stringify({
  episodeId:episode.id,revision:saved.revision,brief,searchQueries:queries,
  assets:[{id:prop.id,version:prop.version,type:'prop',hash:prop.hash},{id:motion.id,version:motion.version,type:'motion',hash:motion.hash}],
  resources:episode.resources,newLibraryItems:after.total-before.total,forgeRequests:forgeAfter-forgeBefore,
  storyboardBytes:storyboard.length,artifact:'cache/reuse-demo/production-b-storyboard.png',tookMs:Math.round(performance.now()-started)
}));
