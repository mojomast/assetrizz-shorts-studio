// Draw the asset library to contact sheets and report anything broken.
//   node scripts/asset-catalog.mjs [--only sets|props|characters|shots|music|episode-packs]
import {writeFileSync,mkdirSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {makeCine,castEpisode} from '../lib/originals/cine.mjs';
import {place} from '../lib/assets/index.mjs';
import {sequence} from '../lib/commercials/music.mjs';
import {prepareRenderCast} from '../server/rig-assets.mjs';
globalThis.Path2D??=Path2D;
const {values:v}=parseArgs({options:{only:{type:'string'},'without-rigs':{type:'boolean'}}});
const stems=v.only?[v.only]:['sets','props','characters','shots','music','episode-packs'];
mkdirSync('data/assets',{recursive:true});
const W=320,H=180,COLS=6,ROWS=8;let failures=0;
for(const stem of stems){
  const list=(await import(`../lib/assets/${stem}.mjs`)).default;
  for(const a of list)if(!a.id?.startsWith(a.kind+'.')||!a.name||!a.description||!Array.isArray(a.tags)||!a.source){console.log('bad record',a.id);failures++}
  const visual=list.filter(a=>!['music','sound'].includes(a.kind)&&!(v['without-rigs']&&a.kind==='character'));
  for(const a of list.filter(a=>a.kind==='music'))try{sequence(a.tune)}catch(e){console.log(a.id,e.message);failures++}
  for(let page=0;page*COLS*ROWS<visual.length;page++){
    const items=visual.slice(page*COLS*ROWS,(page+1)*COLS*ROWS),out=createCanvas(COLS*W,Math.ceil(items.length/COLS)*(H+18)),x=out.getContext('2d');x.fillStyle='#667';x.fillRect(0,0,out.width,out.height);
    for(const [i,a] of items.entries()){
      await new Promise(setImmediate);
      const c=createCanvas(W,H),g=c.getContext('2d');g.fillStyle='#8a8f9c';g.fillRect(0,0,W,H);g.setTransform(W/1280,0,0,W/1280,0,0);
      try{
        const film={id:'catalog',title:'c',tagline:'c',seconds:60,cast:a.kind==='character'?{a}:{},ads:[],lines:[]},ep=castEpisode(film);if(a.kind==='character')await prepareRenderCast(ep);
        const k=makeCine(g,film,ep);k.at(a.preview??2);
        if(a.kind==='character')k.actor('a',640,700,1.25);else if(a.kind==='shot')a.run(k,{});else if(a.kind==='set')place(k,a,640,720);else{const [w,h]=a.size??[300,300];place(k,a,640,660,{scale:Math.min(3,600/h,1100/w)})}
      }catch(e){console.log(a.id,e.message);failures++}
      const X=i%COLS*W,Y=Math.floor(i/COLS)*(H+18);x.drawImage(c,X,Y);x.fillStyle='#fff';x.font='13px sans-serif';x.fillText(a.id,X+4,Y+H+14);
    }
    const path=`data/assets/${stem}-${page+1}.png`;writeFileSync(path,out.toBuffer('image/png'));console.log('Wrote',path,items.length);
  }
  console.log(stem,list.length,'assets');
}
console.log(failures?`${failures} problems`:'no problems');process.exitCode=failures?1:0;
