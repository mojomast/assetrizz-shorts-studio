// Regenerate one of the original 155 poster designs without writing into source.
// The index order of these historical designs is fixed, independent of Pages.
import {readFileSync,writeFileSync,copyFileSync,mkdirSync,readdirSync,mkdtempSync,rmSync} from 'node:fs';
import {join,dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';

const {values,positionals:[id]}=parseArgs({allowPositionals:true,options:{fonts:{type:'string'}}});
const src=fileURLToPath(new URL('cover-art/',import.meta.url));
const titles=JSON.parse(readFileSync(join(src,'titles.json')));
const n=titles.findIndex(t=>t.id===id),press=titles[n]?.press;
if(!press)throw Error('Use a title ID listed with a press in scripts/cover-art/titles.json');
const hashes=JSON.parse(readFileSync(join(src,'fonts.json')));
const fontDir=['stations.mjs','pilotsA/art.cjs'].includes(press)?'fonts':dirname(press);
const required=Object.entries(hashes).filter(([name])=>name.startsWith(fontDir+'/'));
if(!values.fonts){
  console.log('Supply --fonts <directory of TTFs> for this renderer. Font families:',required.map(([name])=>name.split('/').at(-1)).join(', '));
  process.exit(0);
}
const available=new Map();
for(const name of readdirSync(values.fonts,{recursive:true}))if(name.endsWith('.ttf')){
  const file=join(values.fonts,name);
  available.set(createHash('sha256').update(readFileSync(file)).digest('hex'),file);
}
const missing=required.filter(([,hash])=>!available.has(hash));
if(missing.length)throw Error('Missing original font files: '+missing.map(([name])=>name).join(', '));
const out=resolve('data/posters');mkdirSync(out,{recursive:true});
const dir=mkdtempSync(join(out,'press-'));
try{
  for(const [name,hash] of required){mkdirSync(dirname(join(dir,name)),{recursive:true});copyFileSync(available.get(hash),join(dir,name))}
  const script=join(dir,press);mkdirSync(dirname(script),{recursive:true});
  copyFileSync(join(src,press),script);
  writeFileSync(join(dir,'titles.json'),JSON.stringify(titles));
  execFileSync(process.execPath,[script,String(n)],{cwd:dir});
  const poster=id+'.webp';
  copyFileSync(join(dir,press==='stations.mjs'?'stations':dirname(press),poster),join(out,poster));
  console.log('Wrote',join(out,poster));
}finally{rmSync(dir,{recursive:true,force:true})}
