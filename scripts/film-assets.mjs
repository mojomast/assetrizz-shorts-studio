// Picture catalogue of reusable sets and props for RizzTV Originals: data/originals/assets-*.png
import {writeFileSync,mkdirSync} from 'node:fs';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {drawVectorArt,normalizeVectorArt} from '../lib/vector-art.mjs';
globalThis.Path2D??=Path2D;
const mods={'SS':'substandard-art','S2':'substandard-art2','S3':'substandard-art3','CO':'shows/carry-on/world','DW':'shows/dead-weight/world','HL':'shows/human-in-the-loop/world','NA':'shows/nobody-asked/world'};
for(const [d,s] of [['CO','carry-on'],['DW','dead-weight'],['HL','human-in-the-loop'],['NA','nobody-asked']])for(const n of [1,2,3,4])mods[d+n]=`shows/${s}/ep${n}-art`;
const sets=[],props=[];
for(const [tag,path] of Object.entries(mods)){
  const m=await import(`../lib/${path}.mjs`);
  for(const [name,value] of Object.entries(m)){
    let doc;try{doc=typeof value==='function'?value():value;if(!doc?.items)continue;doc=normalizeVectorArt(doc)}catch{continue}
    (doc.width===1280?sets:props).push([`${tag}.${name}`,doc]);
  }
}
mkdirSync('data/originals',{recursive:true});
function sheet(list,file,cols,w,h,big){
  const c=createCanvas(cols*w,Math.ceil(list.length/cols)*(h+16)),x=c.getContext('2d');x.fillStyle='#777';x.fillRect(0,0,c.width,c.height);
  list.forEach(([name,doc],i)=>{const X=i%cols*w,Y=Math.floor(i/cols)*(h+16);x.save();x.beginPath();x.rect(X,Y,w,h);x.clip();x.translate(X,Y);
    try{if(big){x.scale(w/1280,h/720);x.translate(640,720);drawVectorArt(x,doc,1,{anchor:'bottom'})}else if(doc.width===16){x.translate(w/2,h*.72);x.scale(.3,.3);drawVectorArt(x,doc,1,{anchor:'bottom'})}else{const s=Math.min(w/doc.width,h/doc.height)*.9;x.translate(w/2,h-4);x.scale(s,s);drawVectorArt(x,doc,1,{anchor:'bottom'})}}catch{}
    x.restore();x.fillStyle='#fff';x.font='13px sans-serif';x.fillText(name,X+3,Y+h+13)});
  writeFileSync(file,c.toBuffer('image/png'));console.log(file,list.length);
}
for(let i=0,n=1;i<sets.length;i+=40,n++)sheet(sets.slice(i,i+40),`data/originals/assets-sets-${n}.png`,5,384,216,true);
for(let i=0,n=1;i<props.length;i+=80,n++)sheet(props.slice(i,i+80),`data/originals/assets-props-${n}.png`,10,192,150,false);
