// Reusable art for QUEUE FINALS: stadium, broadcast graphics, queue furniture and an overhead queue.
import {createCanvas} from '../browser-canvas.mjs';
import {clamp,mix,rnd,TAU} from '../cine.mjs';

export const NAVY='#0b1240',LIME='#d8ff3a',PINK='#ff2e7e',WHITE='#ffffff';

let stands;
// The static part of a night stadium (sky, tiers of crowd, sponsor boards), painted once to a canvas.
function paintStands(){
  const c=createCanvas(1920,900),x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,900);
  g.addColorStop(0,'#050822');g.addColorStop(1,'#1d2a6b');x.fillStyle=g;x.fillRect(0,0,1920,900);
  const cols=['#ff2e7e','#d8ff3a','#4aa3ff','#ffffff','#ffb03a','#7a5cff'];
  for(let row=0;row<13;row++){const y=250+row*40;
    x.fillStyle=row%2?'#141c4e':'#18215a';x.fillRect(0,y-6,1920,40);
    for(let i=0;i<84;i++){const px=i*23+(row%2)*11+rnd(i,row)*6,py=y+8+rnd(row,i)*6,col=cols[Math.floor(rnd(i*13+row,3)*cols.length)];
      x.globalAlpha=.35+row*.025;x.fillStyle=col;x.beginPath();x.roundRect(px-8,py+5,16,18,6);x.fill();
      x.fillStyle=['#f0c29a','#b97c55','#8a5a3c','#ffd9b8'][Math.floor(rnd(i,row+9)*4)];x.beginPath();x.arc(px,py,7,0,TAU);x.fill();x.globalAlpha=1}}
  x.fillStyle='#070b2a';x.fillRect(0,770,1920,130);
  const boards=[['SIT DOWN LTD.',PINK],['ONE MOMENT COLA',LIME],['FOOT LOTION PLUS','#4aa3ff'],['PLEASE HOLD BANK','#ffb03a'],['SOON(TM) COURIERS',WHITE]];
  boards.forEach(([t,col],i)=>{const bx=i*384+8;x.fillStyle=col;x.fillRect(bx,778,368,64);x.fillStyle=NAVY;x.font='italic 34px "Anton"';x.textAlign='center';x.fillText(t,bx+184,823,340)});
  return c;
}
// Night stadium behind everything; (x,y) is the bottom centre, with floodlights and camera flashes.
export function stadium(k,{x=640,y=600,scale=1,flash=1}={}){
  stands??=paintStands();
  k.layer({x,y,scale},()=>{
    k.ctx.drawImage(stands,-960,-842);
    for(const lx of [-720,-260,260,720]){k.rect(lx-6,-800,12,200,'#2b376f');k.rr(lx-70,-830,140,56,8,'#202a63');
      for(let i=0;i<10;i++)k.circle(lx-52+(i%5)*26,-815+Math.floor(i/5)*26,9,'#fff8d8')
      k.circle(lx,-802,170,k.rad(lx,-802,170,'#fff6c866','#fff6c800'))}
    const f=Math.floor(k.t*9);for(let i=0;i<5*flash;i++){const fx_=-900+rnd(f,i)*1800,fy=-580+rnd(f,i+20)*440;k.star(fx_,fy,11,'#ffffff',{points:4,inner:.2})}
  });
}
// Glossy arena floor with a painted lane, from height y downward.
export function lane(k,{y=520,x0=-900,x1=2200,shift=0}={}){
  k.rect(x0,y,x1-x0,500,k.lin(0,y,0,y+250,'#c9542f','#8c2f23'));
  k.rect(x0,y+6,x1-x0,8,'#ffffff');k.rect(x0,y+112,x1-x0,8,'#ffffff');
  for(let i=Math.floor(x0/220);i<x1/220;i++)k.poly([[i*220+shift,y+14],[i*220+28+shift,y+14],[i*220-12+shift,y+112],[i*220-40+shift,y+112]],'#ffffff22');
}
// Velvet-rope stanchions joined by sagging ropes, posts at the listed x positions.
export function ropes(k,xs,{y=640,h=130}={}){
  xs.forEach((x,i)=>{if(i){const a=xs[i-1],c=k.ctx;c.beginPath();c.moveTo(a,y-h+10);c.quadraticCurveTo((a+x)/2,y-h+62,x,y-h+10);k.ink(null,{stroke:'#d81e5b',width:13})}});
  for(const x of xs){k.ellipse(x,y,30,9,'#b98f2e');k.rr(x-7,y-h,14,h,6,k.lin(x-7,0,x+7,0,'#fff1b0','#a77c1e'));k.circle(x,y-h,13,'#ffdc6a')}
}
// Slanted broadcast bar with italic condensed lettering; (x,y) is its left middle.
export function slab(k,x,y,text,{size=40,fill=LIME,ink=NAVY,pad=26,u=1,align='left'}={}){
  if(u<=0)return 0;const w=k.measure(text,{size,font:'Anton',weight:400})+pad*2,h=size*1.45,ox=align==='center'?-w/2:align==='right'?-w:0;
  k.layer({x:x+ox-(1-u)*120,y,alpha:clamp(u*2),skew:-.22},()=>{k.rect(0,-h/2,w*clamp(u),h,fill);k.rect(-14,-h/2,8,h,PINK);
    k.layer({clip:[0,-h/2,w*clamp(u),h]},()=>k.text(text,pad,size*.37,{size,font:'Anton',weight:400,fill:ink,align:'left',quiet:u<1}))});
  return w;
}
// Running race clock and channel strap for the top right corner.
export function scorebug(k,{clock='00:00:00',label='WORLD FINAL',note='LIVE'}={}){
  k.layer({x:860,y:24,skew:-.22},()=>{k.rect(0,0,230,44,NAVY);k.rect(230,0,170,44,LIME);k.rect(400,0,6,44,PINK)});
  k.text(label,965,55,{size:25,font:'Anton',weight:400,quiet:true});k.text(clock,1165,56,{size:28,font:'DejaVu Sans Mono',weight:700,fill:NAVY,quiet:true});
  k.layer({x:866,y:76,skew:-.22},()=>k.rect(0,0,96,26,PINK));k.text(note,910,96,{size:18,font:'Anton',weight:400,quiet:true});
}
// Telestrator: a hand-drawn yellow circle that draws itself on.
export function scribble(k,x,y,rx,ry,u,{color='#ffe600',width=9}={}){
  const pts=[];for(let i=0;i<=60;i++){const a=-2+i/60*TAU*1.12,w=1+.05*Math.sin(i*.7);pts.push([x+Math.cos(a)*rx*w,y+Math.sin(a)*ry*w])}
  k.trace(pts,u,color,width);
}
// A big athletic trainer seen side on, toe to the right; origin at the sole's middle.
export function trainer(k,{x=640,y=600,scale=1,body=WHITE,accent=PINK}={}){
  k.layer({x,y,scale},()=>{const c=k.ctx;
    k.rr(-150,-520,190,380,30,'#2c3566',{stroke:NAVY,width:8});k.rect(-150,-190,190,46,'#f4f4f4',{stroke:NAVY,width:6});
    c.beginPath();c.moveTo(-190,-40);c.lineTo(-180,-160);c.quadraticCurveTo(-60,-200,40,-160);c.quadraticCurveTo(110,-90,230,-90);c.quadraticCurveTo(300,-80,292,-36);c.closePath();k.ink(body,{stroke:NAVY,width:9});
    k.poly([[-150,-60],[-60,-120],[10,-78],[150,-60]],accent);
    for(let i=0;i<4;i++)k.line([[0+i*30,-160+i*19],[36+i*30,-178+i*22]],NAVY,8);
    k.rr(-198,-44,498,44,18,'#e8e8ee',{stroke:NAVY,width:9});for(let i=0;i<13;i++)k.rect(-176+i*36,-14,16,14,NAVY);
  });
}
// Race bib with a number, to pin on an actor's chest (scale as the actor).
export function bib(k,x,y,scale,num,{fill=WHITE,ink=NAVY}={}){
  k.layer({x,y:y-242*scale,scale},()=>{k.rr(-30,-22,60,44,5,fill,{stroke:PINK,width:4});k.text(num,0,13,{size:34,font:'Anton',weight:400,fill:ink,quiet:true})});
}
// One person seen from directly above (shoulders and head), for overhead queue diagrams.
export function topDown(k,x,y,r,{rot=0,shirt='#4aa3ff',hair='#5a3a22'}={}){
  const c=k.ctx;c.save();c.translate(x,y);c.rotate(rot);
  c.fillStyle='#00000040';c.beginPath();c.ellipse(r*.3,r*.3,r*.7,r*1.2,0,0,TAU);c.fill();
  c.fillStyle=shirt;c.beginPath();c.ellipse(0,0,r*.65,r*1.15,0,0,TAU);c.fill();
  c.fillStyle=hair;c.beginPath();c.arc(r*.1,0,r*.6,0,TAU);c.fill();c.restore();
}
// Points spaced evenly along an outward spiral from (0,0): [{x,y,a}], a = heading.
export function spiralPath(n,{gap=34,pitch=88,r0=110}={}){
  const out=[];let th=0;const b=pitch/TAU;
  for(let i=0;i<n;i++){const r=r0+b*th;out.push({x:Math.cos(th)*r,y:Math.sin(th)*r,a:th+Math.PI/2});th+=gap/r}
  return out;
}
