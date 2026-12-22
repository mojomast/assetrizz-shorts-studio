// Reproducible offline production and optional installation on a local station.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {parseArgs} from 'node:util';
import {dizzy} from '../lib/dizzy.mjs';
import {episode} from '../lib/network.mjs';
import {harvest} from '../lib/harvest.mjs';
import {storyboard,renderMp4,subtitles,frame} from '../server/render.mjs';

const {values}=parseArgs({options:{render:{type:'boolean'},install:{type:'string'},out:{type:'string',default:'data/dizzy'},fps:{type:'string',default:'24'}}});
const dir=resolve(values.out);
const root=process.env.ASSETRIZZ_ROOT??=resolve('data/real-rigs');
const episodes=dizzy(JSON.parse(readFileSync(join(root,'selection.json')))).map(episode);
const station={id:'clam-tv',number:'81',name:'Lantern Bay Local',logo:'LBL',accent:'#ffbf48',enabled:true,start:Date.now(),playlist:episodes.map(e=>e.id)};
mkdirSync(dir,{recursive:true});
copyFileSync(join(root,'LICENSE'),join(dir,'AssetRizz-LICENSE.txt'));
const operations=[...episodes.map(episode=>({type:'episode.save',episode})),{type:'station.save',station}];
writeFileSync(join(dir,'operations.json'),JSON.stringify(operations,null,2));
const pack=harvest(episodes);
writeFileSync(join(dir,'library-drafts.json'),JSON.stringify(pack,null,2));
console.log('Review pack:',pack.counts);
if(values.install){
  const url=new URL('/api/tv',values.install);
  if(url.hostname!=='127.0.0.1'||url.protocol!=='http:')throw Error('Use the local Studio or agent port');
  const headers={'Content-Type':'application/json'};
  if(process.env.TV_AGENT_TOKEN)headers.authorization='Bearer '+process.env.TV_AGENT_TOKEN;
  const current=await (await fetch(url,{headers})).json();
  if(current.episodes.some(e=>station.playlist.includes(e.id))||current.stations.some(s=>s.id===station.id||s.number===station.number))throw Error('Refusing to overwrite existing shows or station 81');
  for(const preview of [true,false]){
    const res=await fetch(url,{method:'POST',headers,body:JSON.stringify({revision:current.revision,operations,preview})});
    if(!res.ok)throw Error(await res.text());
  }
}
for(const show of episodes){
  const path=join(dir,show.id);
  const duration=show.lines.reduce((s,l)=>s+l.duration,0);
  console.log(show.id,show.lines.length,duration);
  writeFileSync(path+'.srt',subtitles(show));
  writeFileSync(path+'.png',await storyboard(show,station));
  writeFileSync(path+'-frame.png',await frame(show,station,duration*.4));
  if(values.render)await renderMp4(show,station,path+'.mp4',undefined,{fps:Number(values.fps)},undefined,manifest=>writeFileSync(path+'.manifest.json',JSON.stringify(manifest,null,2)));
}
