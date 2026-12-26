#!/usr/bin/env node
// Publish show-kit series (lib/shows/<slug>) to the RizzTV theater.
//   node scripts/build-show-chapters.mjs <slug> [<slug>...]
// In git: chapter JSON, cover, backdrop and the manifest entry under content/rizztv.
// Not in git (the optional media bundle, data/rizztv-media): the episode audio and
// the character art the theater needs. Run this again before building the site.
import {readFileSync,writeFileSync,mkdirSync,existsSync,copyFileSync,rmSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {spawnSync} from 'node:child_process';
import {createCanvas,loadImage,Path2D} from '@napi-rs/canvas';
import {episode as validate} from '../lib/network.mjs';
import {mixEpisode} from '../lib/sound-mix.mjs';
import {prepareCast} from '../public/core/tv-rigs.mjs';
import {createAssetService} from '../server/assets.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';
import {frame} from '../server/render.mjs';
import {resolveAssetRoots,PINNED_ASSETRIZZ_COMMIT} from '../lib/assetrizz/availability.mjs';
import {resolveRigRoot} from '../lib/rig-catalog.mjs';
import {rizztvPaths} from '../lib/rizztv-catalog.mjs';

globalThis.Path2D??=Path2D;
const paths=rizztvPaths(),slugs=process.argv.slice(2);
if(!slugs.length||slugs.some(s=>!/^[a-z-]+$/.test(s)))throw Error('Use: build-show-chapters.mjs <slug> [<slug>...]');
const manifestFile=join(paths.content,'movies','manifest.json');
const manifest=JSON.parse(readFileSync(manifestFile,'utf8'));
const write=(file,data)=>{mkdirSync(dirname(file),{recursive:true});writeFileSync(file,data)};

// Copy every character art file the episode loads into the media bundle.
async function bundleArt(show){
  const roots=resolveAssetRoots(),assets=createAssetService({cacheDir:roots.cacheDir,pinSha:process.env.ASSETRIZZ_SHA||PINNED_ASSETRIZZ_COMMIT,root:resolveRigRoot()||roots.characterRigRoot,staticRoot:roots.staticRoot});
  const bytes=async rel=>{
    const data=readFileSync((await assets.fetchCached(rel)).file);
    write(join(paths.media,'assets','rizz',rel),data);
    return data;
  };
  const {errors}=await prepareCast(structuredClone(show),{createCanvas,
    async loadJson(rel){try{return JSON.parse(await bytes(rel))}catch{return null}},
    async loadImage(rel){try{return await loadImage(await bytes(rel))}catch{return null}},
    catalog:await assets.loadCatalog()});
  if(errors.length)throw Error('Character art: '+errors.join('; '));
}

for(const slug of slugs){
  const world=await import(`../lib/shows/${slug}/world.mjs`);
  const show=validate((await import(`../lib/shows/${slug}/ep1.mjs`)).default());
  const {poster,show:{title}}=world,movie=join(paths.content,'movies',slug),media=join(paths.media,'movies',slug,'audio');
  const seconds=show.lines.reduce((s,l)=>s+l.duration,0);
  write(join(movie,'chapters','ep01.json'),JSON.stringify(show));

  await bundleArt(show);
  await prepareRenderCast(show);
  // A clean frame for the artwork: no captions, lower thirds or masthead label.
  const clean={...show,cues:[],lines:show.lines.map(l=>({...l,silent:true,text:''}))};
  const still=await loadImage(await frame(clean,{id:'rizztv',number:'1',name:'RizzTV',logo:'RTV',accent:'#e50914',enabled:true,start:0,playlist:[show.id]},poster.at,{preset:'720p'}));

  const back=createCanvas(1280,720);back.getContext('2d').drawImage(still,0,0,1280,720);
  write(join(movie,'backdrop.webp'),await back.encode('webp',84));

  const cover=createCanvas(600,900),x=cover.getContext('2d'),sw=still.height*2/3,k=still.width/1280;
  const sx=Math.max(0,Math.min(still.width-sw,poster.x*k-sw/2));
  x.drawImage(still,sx,0,sw,still.height,0,0,600,900);
  const shade=x.createLinearGradient(0,520,0,900);shade.addColorStop(0,'#0b0d1200');shade.addColorStop(.55,'#0b0d12e6');shade.addColorStop(1,'#0b0d12');
  x.fillStyle=shade;x.fillRect(0,520,600,380);
  x.textAlign='center';x.fillStyle='#fff';
  let size=92;do{x.font=`bold ${size}px sans-serif`;size-=2}while(x.measureText(title).width>540);
  x.fillText(title,300,820);
  size=30;do{x.font=`${size}px sans-serif`;size-=1}while(x.measureText(poster.tagline).width>540);
  x.fillStyle='#f3d27a';x.fillText(poster.tagline,300,866);
  write(join(movie,'cover.webp'),await cover.encode('webp',86));

  mkdirSync(media,{recursive:true});
  const wav=join(media,'ep01.wav');
  writeFileSync(wav,mixEpisode(show,show.sound).wav);
  const ffmpeg=spawnSync('ffmpeg',['-nostdin','-loglevel','error','-y','-i',wav,'-c:a','aac','-b:a','128k','-movflags','+faststart',join(media,'ep01.m4a')],{encoding:'utf8'});
  rmSync(wav);
  if(ffmpeg.status)throw Error('ffmpeg: '+ffmpeg.stderr);

  const entry={id:slug,title,subtitle:'RizzTV Originals · Pilot · Live animated series',duration:seconds,chapterCount:1,unit:'episodes',
    chapters:[{id:'ep01',number:1,title:`${title} — Episode 1`,duration:seconds,lines:show.lines.length,audio:`movies/${slug}/audio/ep01.m4a`,data:`movies/${slug}/chapters/ep01.json`}],
    kind:'series',year:'2026',genres:poster.genres,synopsis:poster.synopsis,maturity:'TV-PG',cover:`movies/${slug}/cover.webp`,backdrop:`movies/${slug}/backdrop.webp`};
  const at=manifest.movies.findIndex(m=>m.id===slug);
  if(at>=0)manifest.movies[at]=entry;
  else manifest.movies.splice(manifest.movies.findIndex(m=>m.id==='rizztv-commercials'),0,entry);
  console.log('Built',slug,seconds.toFixed(1)+'s');
}
writeFileSync(manifestFile,JSON.stringify(manifest,null,2)+'\n');
