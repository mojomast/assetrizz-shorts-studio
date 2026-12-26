// Build the SUB-STANDARD pilot: node scripts/produce-substandard.mjs [--episode 2] [--render] [--install http://127.0.0.1:PORT]
import {writeFileSync,mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {parseArgs} from 'node:util';
import {substandard} from '../lib/substandard.mjs';
import {substandard102} from '../lib/substandard-102.mjs';
import {substandard103} from '../lib/substandard-103.mjs';
import {substandard104} from '../lib/substandard-104.mjs';
import {episode} from '../lib/network.mjs';
import {storyboard,renderMp4,subtitles} from '../server/render.mjs';

const {values}=parseArgs({options:{episode:{type:'string',default:'1'},render:{type:'boolean'},install:{type:'string'},out:{type:'string',default:'data/substandard'},preset:{type:'string',default:'720p'}}});
const dir=resolve(values.out);
mkdirSync(dir,{recursive:true});
const make={1:substandard,2:substandard102,3:substandard103,4:substandard104}[values.episode];
if(!make)throw Error('Unknown episode');
const show=episode(make());
const station={id:'substandard-tv',number:'20',name:'Below Deck Television',logo:'BDT',accent:'#f3d27a',enabled:true,start:Date.now(),playlist:[show.id]};
const operations=[{type:'episode.save',episode:show},{type:'station.save',station}];
const path=join(dir,show.id);
writeFileSync(path+'.json',JSON.stringify(show,null,2));
writeFileSync(join(dir,'operations.json'),JSON.stringify(operations,null,2));
writeFileSync(path+'.srt',subtitles(show));
console.log(show.id,show.lines.length,'lines',show.lines.reduce((s,l)=>s+l.duration,0).toFixed(2),'seconds');
if(values.install){
  const url=new URL('/api/tv',values.install);
  if(url.hostname!=='127.0.0.1'||url.protocol!=='http:')throw Error('Use the local Studio or agent port');
  const headers={'Content-Type':'application/json'};
  if(process.env.TV_AGENT_TOKEN)headers.authorization='Bearer '+process.env.TV_AGENT_TOKEN;
  const current=await (await fetch(url,{headers})).json();
  if(current.episodes.some(e=>e.id===show.id)||current.stations.some(s=>s.id===station.id||s.number===station.number))throw Error('Refusing to overwrite an existing episode or station');
  for(const preview of [true,false]){
    const res=await fetch(url,{method:'POST',headers,body:JSON.stringify({revision:current.revision,operations,preview})});
    if(!res.ok)throw Error(await res.text());
  }
}
writeFileSync(path+'-storyboard.png',await storyboard(show,station));
if(values.render)await renderMp4(show,station,path+'.mp4',undefined,{preset:values.preset,fps:24});
