// Props copied from lib/originals/films/tape-four.mjs (harvest: do not edit the original).
import {createCanvas} from '../../originals/browser-canvas.mjs';
import {ease,clamp,mix,rnd} from '../originals/cine.mjs';
import * as H from '../shows/human-in-the-loop/world.mjs';
import {meeting,longTable,crowd} from '../shows/human-in-the-loop/ep2-art.mjs';
import {armchair} from '../shows/human-in-the-loop/ep1-art.mjs';
import {locker,lift} from '../shows/human-in-the-loop/ep3-art.mjs';
import {gnome} from '../shows/carry-on/world.mjs';
import {doorway} from '../shows/carry-on/ep2-art.mjs';
import {eyes} from '../shows/carry-on/ep4-art.mjs';
import {armchair as velvet} from '../shows/nobody-asked/ep4-art.mjs';
import {closet,swivel} from '../substandard-art.mjs';

const memo=f=>{let v;return()=>v??=f()};
const A={
  room:memo(()=>meeting({slide:[]})),table:memo(()=>longTable(0)),crowd:memo(crowd),chair:memo(armchair),locker:memo(()=>locker(false)),
  gnome:memo(gnome),door:memo(doorway),eyes:memo(eyes),velvet:memo(velvet),lift:memo(lift),closet:memo(closet),canteen:memo(H.canteen),open:memo(H.openplan),swivel:memo(swivel)
};
const HAND='Comic Relief',MONO='DejaVu Sans Mono',TYPE='Courier 10 Pitch';
const stills=new Map();
function still(k,key,soft,fn){
  const id=key+'@'+soft;let c=stills.get(id);
  if(!c){
    c=createCanvas(1920,1080);const x=c.getContext('2d');x.setTransform(1.5,0,0,1.5,0,0);k.into(x,fn);
    if(soft){const q=createCanvas(Math.round(1920/soft),Math.round(1080/soft)),y=q.getContext('2d');y.imageSmoothingQuality='high';y.drawImage(c,0,0,q.width,q.height);
      x.setTransform(1,0,0,1,0,0);x.imageSmoothingQuality='high';x.drawImage(q,0,0,1920,1080)}
    stills.set(id,c);
  }
  k.ctx.drawImage(c,0,0,1280,720);
}
const shade=(k,a)=>still(k,'vignette'+a,0,()=>k.vignette(a));
let noise;
function grain(k,a){
  noise??=Array.from({length:4},(_,n)=>{const c=createCanvas(320,320),x=c.getContext('2d'),d=x.createImageData(320,320);for(let i=0;i<102400;i++){const v=rnd(i,n+11)>.5?255:0;d.data.set([v,v,v,Math.floor(rnd(i,n+31)*120)],i*4)}x.putImageData(d,0,0);return c});
  const i=Math.floor(k.t*24),c=k.ctx;c.save();c.globalAlpha*=a;
  for(let y=-Math.floor(rnd(i,1)*320);y<720;y+=320)for(let x=-Math.floor(rnd(i,2)*320);x<1280;x+=320)c.drawImage(noise[i%4],x,y);
  c.restore();
}
function tear(k,amount){
  if(amount<=0)return;const c=k.ctx,cv=c.canvas,s=cv.width/1280,i=Math.floor(k.t*18);
  c.save();c.setTransform(1,0,0,1,0,0);
  for(let n=0;n<9;n++){const y=Math.floor(rnd(i,n)*660*s),h=Math.floor((8+rnd(n,i)*46)*s),off=(rnd(i+n,3)-.5)*260*s*amount;c.drawImage(cv,0,y,cv.width,h,off,y,cv.width,h)}
  c.restore();
  for(let n=0;n<5;n++)k.rect(0,rnd(i,n+20)*720,1280,2+rnd(n,i+5)*5,'#fff',{alpha:.3*amount});
}
function clock(k,x,y){
  k.circle(x,y,31,'#f7faf6',{stroke:'#1b2229',width:5});
  const a=(k.t*.9)%1*Math.PI*2;
  k.line([[x,y],[x+Math.sin(5.24)*14,y-Math.cos(5.24)*14]],'#1b2229',5);k.line([[x,y],[x+Math.sin(1.47)*24,y-Math.cos(1.47)*24]],'#1b2229',3);
  k.line([[x,y],[x+Math.sin(a*.08+1.4)*26,y-Math.cos(a*.08+1.4)*26]],'#c8281e',1.6);
}
function board(k,items,{title='QUICK SYNC (15 MIN)',scroll=0}={}){
  k.rr(20,30,510,308,10,'#f7faf6',{stroke:'#1b2229',width:6});
  k.text(title,353,100,{size:25,font:HAND,fill:'#1d4f91',quiet:true,max:326});k.rect(196,116,314,3,'#c8281e');
  k.layer({clip:[182,128,342,200]},()=>items.forEach(([text,done],i)=>{const y=160+i*40-scroll;if(y<110||y>360)return;
    k.text(text,200,y,{size:23,font:HAND,fill:done?'#7b8790':'#1b2229',align:'left',quiet:true,max:310});if(done)k.rect(198,y-8,Math.min(310,k.measure(text,{size:23,font:HAND})),3,'#c8281e')}));
}
function blink(k,x,y,s,i=0){const b=((k.t+i*1.37)%3.1)<.13?.1:1;k.art(A.eyes(),x,y,{scale:s,sy:b})}
function badge(k,x,y,name,s=1){k.layer({x,y,scale:s,rot:-4},()=>{k.rr(-58,-24,116,48,6,'#fff',{stroke:'#1b2229',width:3});k.rect(-55,-21,110,13,'#c8281e');k.text(name,0,16,{size:22,font:HAND,fill:'#1b2229',small:true})})}
function lamp(k,x,y,s=1,lit=true){
  k.layer({x,y,scale:s},()=>{k.ellipse(0,0,66,13,'#26343b');k.rect(-6,-290,12,290,'#8b9aa3',{stroke:'#1b2229',width:2});
    if(lit)k.circle(0,-290,230,k.rad(0,-290,230,'#ffe9a0aa','#ffe9a000'));
    k.poly([[-88,-258],[88,-258],[52,-372],[-52,-372]],lit?'#ffe9a0':'#b9a86a',{stroke:'#1b2229',width:4});
    badge(k,0,-150,'ABARA',.8)});
  blink(k,x,y-308*s,s*1.05,2);
}
function title(k){
  const t=k.t-5.6;
  k.bg('#14100e');k.rect(0,0,1280,720,k.lin(0,0,0,720,'#3a2618','#120b07'));
  for(let i=0;i<9;i++)k.rect(0,i*92+20,1280,3,'#00000055');
  k.cam({zoom:mix(1.2,1,ease.expoOut(clamp(t/2.5))),rot:mix(-5,-1.5,ease.out(clamp(t/3)))},()=>{
    k.rr(250,110,780,470,30,'#22262b',{stroke:'#000',width:6});
    k.rr(300,145,680,260,12,'#f2ead4');k.rect(300,145,680,44,'#c8472e');k.text('EVIDENCE  ·  DO NOT REWIND',640,176,{size:24,font:TYPE,fill:'#fff6e0',quiet:true});
    k.kinetic('TAPE FOUR',640,294,{start:5.9,size:112,font:'Anton',weight:400,fill:'#1b2229',style:'slam',stagger:.25});
    if(t>1.7)k.typed('the quick sync (15 min)',640,374,{start:7.3,cps:19,size:44,font:HAND,fill:'#1d4f91',align:'center',cursor:''});
    k.rr(390,430,500,110,55,'#0c0e10');
    for(const x of [460,820]){k.circle(x,485,44,'#e8e4d8');for(let i=0;i<6;i++){const a=i*Math.PI/3+k.t*2.4;k.line([[x,485],[x+Math.cos(a)*40,485+Math.sin(a)*40]],'#22262b',9)}k.circle(x,485,13,'#22262b')}
    k.rect(525,458,230,54,'#4a3426');
    k.layer({x:905,y:215,rot:9,scale:t>2.9?ease.back(clamp((t-2.9)/.4)):0},()=>{k.rr(-98,-30,196,60,6,'#ffe98a',{stroke:'#1b2229',width:3});k.text('4 of 4,912',0,10,{size:30,font:HAND,fill:'#1b2229'})});
  });
  shade(k,.6);grain(k,.2);k.oldFilm(.5);tear(k,t<.4?1-t*2.5:t>6.1?(t-6.1)*3:0);
}
export {clock,board,lamp};
