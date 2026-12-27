// Rebuild a small, offline inventory from published Git objects. No media checkout,
// downloaded code execution, audio, secrets or bundled textures in the inventory.
import {execFileSync} from 'node:child_process';
import {writeFileSync,existsSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {posix} from 'node:path';
import {stageAssets} from '../lib/assets/stage-assets.mjs';
import {assets} from '../lib/assets/index.mjs';

const {values:{pages}}=parseArgs({options:{pages:{type:'string',default:'origin/gh-pages'}}});
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:32*1024*1024});
const rev=git('rev-parse','--verify','--end-of-options',pages+'^{commit}').trim();
const repo='mojomast/assetrizz-shorts-studio';
const raw=`https://raw.githubusercontent.com/${repo}/`;
const root=`${raw}${rev}/`;
const paths=new Set(git('ls-tree','-r','--name-only',rev).trimEnd().split('\n'));
const ids=new Set(assets.map(a=>a.id));
function pin(path){
  if(path.startsWith(raw)&&/^[a-f0-9]{40}\//.test(path.slice(raw.length)))return path;
  if(!paths.has(path))throw Error('Unknown release asset '+path);
  return root+path;
}
function text(link){
  const ref=link.slice(raw.length).replace('/',':');
  return git('show',ref);
}
const manifest=JSON.parse(text(pin('movies/manifest.json')));
const player=text(pin('engine/films-entry.mjs'));
const imports=new Map([...player.matchAll(/import\s+(\w+)\s+from\s+['"]([^'"]+)['"]/g)].map(([,name,file])=>[name,posix.join('engine',file)]));
const filmFiles=new Map([...player.matchAll(/['"]([\w-]+)['"]:\s*(\w+)/g)].map(([,id,name])=>[id,imports.get(name)]));
function chapter(c,key){
  if(c.data){
    const url=pin(c.data),ep=JSON.parse(text(url));
    const local='content/rizztv/'+c.data;
    const parts={};
    for(const {key,name} of stageAssets(ep)){
      const [kind,...path]=key.split('/');
      const label=kind==='sound'||kind==='camera'?name:path.join('/')+(name&&name!==path.at(-1)?' '+name:'');
      (parts[kind]??=new Set()).add(label);
    }
    return {key,url,...(!c.data.startsWith('https:')&&existsSync(local)?{local}:{}),
      parts:Object.fromEntries(Object.entries(parts).map(([k,s])=>[k,[...s]]))};
  }
  const file=c.adId?`engine/lib/commercials/ads/${c.adId}.mjs`:filmFiles.get(c.filmId);
  if(!file)throw Error(`No source module for ${c.filmId}`);
  const local=file.replace(/^engine\//,'');
  const url=pin(file),source=text(url);
  const parts={};
  const refs=[...new Set(source.match(/\b(?:set|shot|character|creature|prop|music|sound)\.[a-z0-9-]+\b/g)??[])].filter(id=>ids.has(id));
  if(refs.length)parts.library=refs;
  const modules=[...new Set([...source.matchAll(/from\s*['"](\.\.?\/[^'"]+\.mjs)['"]/g)].map(([,name])=>posix.join(posix.dirname(file),name)).filter(x=>paths.has(x)&&!x.endsWith('/cine.mjs')&&!x.endsWith('/kit.mjs')))];
  return {key,url,...(existsSync(local)?{local}:{}),parts,modules};
}
const titles=manifest.movies.map(movie=>{
  const chapters=[];
  for(const c of movie.chapters){
    chapters.push(chapter(c,c.id));
    for(const [id,alt] of Object.entries(c.paths??{})){
      if(alt.data!==c.data)chapters.push(chapter(alt,`${c.id}/${id}`));
    }
  }
  return {id:movie.id,title:movie.title,cover:pin(movie.cover),backdrop:pin(movie.backdrop),chapters};
});
const index=`{\n"pages":"${rev}",\n"titles":[\n${titles.map(({chapters,...t})=>JSON.stringify(t).slice(0,-1)+',"chapters":[\n'+chapters.map(ch=>JSON.stringify(ch)).join(',\n')+'\n]}').join(',\n')}\n]}\n`;
writeFileSync('lib/assets/episodes.json',index);
const keys=titles.flatMap(t=>t.chapters.map(c=>c.key));
const routes=keys.filter(k=>k.includes('/')).length;
const table=titles.map(t=>{
  const links=t.chapters.map(c=>`[${c.key}](${c.url})`).join(' · ');
  return `| ${t.title.replaceAll('|','\\|')} | \`${t.id}\` | [poster](${t.cover}) · [wide](${t.backdrop}) | ${links} |`;
});
writeFileSync('docs/EPISODE-ASSETS.md',`# RizzTV episode sources\n\n${titles.length} titles · ${keys.length-routes} chapters · ${routes} additional routes. [Release](https://github.com/${repo}/tree/${rev}).\n\n[How to reuse](../lib/assets/README.md) · [Asset IDs](ASSETS.md). Run \`npm run assets -- --episode night-mail\` for source paths and parts. Chapter links are editable scene JSON or film/ad code, pinned to a release. Generated with \`node scripts/index-episodes.mjs\`.\n\n| Title | Episode ID | Artwork | Chapters and choices |\n|---|---|---|---|\n${table.join('\n')}\n`);
console.log(`${titles.length} titles, ${keys.length-routes} chapters, ${routes} alternate routes`);
