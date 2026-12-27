// Find reusable library assets or extract one JSON part. Never load foreign code.
import {readFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {parseArgs} from 'node:util';
import {find} from '../lib/assets/index.mjs';
import {stageAssets,stageAsset} from '../lib/assets/stage-assets.mjs';

const {values:v,positionals}=parseArgs({allowPositionals:true,options:{
  episode:{type:'string'},chapter:{type:'string'},kind:{type:'string'},get:{type:'string'},
  file:{type:'string'},parts:{type:'boolean'},json:{type:'boolean'},fetch:{type:'boolean'},help:{type:'boolean'}
}});
const read=file=>JSON.parse(readFileSync(file,'utf8'));
const root=new URL('../',import.meta.url);
const index=read(new URL('lib/assets/episodes.json',root));
const voices=read(new URL('lib/assets/voice-cards.json',root));
const designs=read(new URL('scripts/cover-art/titles.json',root));
const repo='https://raw.githubusercontent.com/mojomast/assetrizz-shorts-studio/';
const query=positionals.join(' ');
const matches=s=>positionals.every(w=>s.toLowerCase().includes(w.toLowerCase()));
const print=data=>console.log(JSON.stringify(data,null,2));

async function stage(ch){
  if(!ch.url.endsWith('.json'))throw Error(`This is a code-based film. Import ${ch.local??ch.url} or use its listed modules.`);
  if(ch.local&&existsSync(new URL(ch.local,root)))return read(new URL(ch.local,root));
  if(v.episode==='night-mail'){
    const {makeEpisode}=await import('../lib/shows/night-mail/ep1.mjs');
    const {episode}=await import('../lib/network.mjs');
    return episode(ch.key==='ep01'?makeEpisode():makeEpisode('low',false));
  }
  const ref=ch.url.slice(repo.length);
  if(!ch.url.startsWith(repo)||!/^([a-f0-9]{40})\/[\w/-]+\.json$/.test(ref))throw Error('Invalid episode location');
  // A full Git clone already has the object. Shallow clones may opt in to a
  // single pinned JSON download. Never import a downloaded JS module.
  let text;
  try{text=execFileSync('git',['show',ref.replace('/',':')],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','pipe'],maxBuffer:32*1024*1024})}
  catch{
    if(!v.fetch)throw Error(`No local copy. Add --fetch for the single published JSON: ${ch.url}`);
    const r=await fetch(ch.url,{redirect:'error',signal:AbortSignal.timeout(30000)});
    if(!r.ok)throw Error(`${r.status} retrieving ${ch.url}`);
    text=await r.text();
  }
  return JSON.parse(text);
}
function parts(ep){
  if(v.get)return print(stageAsset(ep,v.get));
  const list=Array.from(stageAssets(ep),({key,name})=>({key,name})).filter(r=>(!v.kind||r.key.startsWith(v.kind+'/'))&&matches(r.key+' '+r.name));
  if(v.json)return print(list);
  for(const r of list)console.log(`${r.key}\t${r.name}`);
}
async function main(){
  if(v.help){console.log(`npm run assets -- [words] [--kind prop] [--episode night-mail] [--json]
node scripts/episode-assets.mjs --episode night-mail --chapter ep01/night-mail-low --parts
node scripts/episode-assets.mjs --episode night-mail --get prop/launch/express
node scripts/episode-assets.mjs --file your-episode.json --parts
Use --fetch to retrieve missing published stage JSON on a shallow clone.`);return}
  if(v.file)return parts(read(v.file));
  const title=index.titles.find(t=>t.id===v.episode);
  const registered=find(query,{kind:v.kind,episode:v.episode});
  if(v.episode&&!title&&!registered.length)throw Error(`Unknown episode: ${v.episode}`);
  if(v.chapter&&!title)throw Error('Specify --episode with --chapter');
  if(v.parts||v.get){
    if(!title)throw Error('Specify --episode or --file');
    const key=v.chapter??title.chapters[0].key;
    const ch=title.chapters.find(ch=>ch.key===key);
    if(!ch)throw Error(`Unknown chapter ${key}; choose ${title.chapters.map(c=>c.key).join(', ')}`);
    return parts(await stage(ch));
  }
  const titles=[];
  for(const t of title?[title]:v.episode?[]:index.titles){
    const chapters=t.chapters.filter(c=>!v.chapter||v.chapter===c.key);
    if(v.chapter&&!chapters.length)throw Error(`Unknown chapter ${v.chapter}`);
    const voice=voices[t.id];
    const hits=chapters.filter(c=>{
      const items=v.kind?c.parts[v.kind]:c.parts;
      return items&&matches([t.id,t.title,c.key,JSON.stringify(items),...(!v.kind?[c.local,...c.modules??[],JSON.stringify(voice)]:[])].join(' '));
    });
    const press=designs.find(row=>row.id===t.id)?.press;
    const posterSource=press?`scripts/cover-art/${press}`:({'night-mail':'lib/shows/night-mail/press.mjs','last-fry':'scripts/last-fry-posters.mjs','the-moon-job':'scripts/moon-job-posters.mjs'})[t.id];
    if(hits.length||registered.some(a=>a.episode===t.id))titles.push({...t,chapters:hits.length?hits:chapters,voice,posterSource});
  }
  if(v.json)return print({assets:registered,titles});
  if(!query&&!v.episode&&!v.kind){console.log(`${find().length} library assets. Search with npm run assets -- <words> or --episode <id>.`)}
  else for(const a of registered)console.log(`${a.id}\t${a.name} — ${a.description}`);
  for(const t of titles){
    console.log(`${t.id}\t${t.title}\t${t.chapters.map(ch=>ch.key).join(', ')}`);
    if(!title)continue;
    console.log(`  cover: ${t.cover}\n  backdrop: ${t.backdrop}`);
    if(t.posterSource)console.log(`  poster source: ${t.posterSource}`);
    if(t.voice)console.log('  voice references:',JSON.stringify(t.voice));
    for(const ch of t.chapters){
      console.log('  '+ch.key+': '+(ch.local??ch.url));
      for(const mod of ch.modules??[])console.log('    '+repo+index.pages+'/'+mod);
      if(ch.parts.library)console.log('    library: '+ch.parts.library.join(', '));
      if(ch.url.endsWith('.json'))console.log(`    node scripts/episode-assets.mjs --episode ${t.id} --chapter ${ch.key} --parts`);
    }
  }
}
main().catch(err=>{console.error(err.message);process.exitCode=1});
