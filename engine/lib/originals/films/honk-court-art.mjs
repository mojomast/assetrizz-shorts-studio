// Art for HONK COURT: a sweaty courtroom with a goose judge and a goose jury.
import {createCanvas} from '../browser-canvas.mjs';
import {clamp,mix,rnd,TAU,ease} from '../cine.mjs';
import {place} from '../../assets/index.mjs';

const INK='#22150e';
export const goose=(k,x,y,s,o={})=>place(k,'creature.goose-hero',x,y,{scale:s,...o});
// Where the goose's head is, for hats and close-ups.
export const headAt=(x,y,s,flip=false,head=[0,0])=>[x+(flip?-1:1)*(228+head[0])*s,y+(-540+head[1])*s];

// A crusty round loaf, origin at bottom centre, about 260 wide. bite 0..1 takes a mouthful out of the right end.
export function loaf(k,x,y,s=1,{bite=0,glow=0}={}){k.layer({x,y,scale:s},()=>{const c=k.ctx;
  if(glow)k.circle(0,-70,230,k.rad(0,-70,230,'#ffe9a0aa','#ffe9a000'),{alpha:glow});
  c.beginPath();c.moveTo(-130,-10);c.bezierCurveTo(-150,-110,-80,-160,0,-160);c.bezierCurveTo(80,-160,150,-110,130,-10);c.quadraticCurveTo(0,14,-130,-10);c.closePath();
  k.ink(k.lin(0,-160,0,0,'#e8a75a','#c9772f','#8d4a1c'),{stroke:INK,width:5});
  for(const [a,b] of [[-70,-128],[-10,-142],[52,-130]]){c.beginPath();c.moveTo(a-16,b);c.quadraticCurveTo(a+14,b+14,a+26,b+50);k.ink(null,{stroke:'#f6d9a0',width:13})}
  for(let i=0;i<16;i++)k.circle(-100+rnd(i,1)*200,-30-rnd(i,2)*60,2.5,'#f6d9a0');
  if(bite>0){for(let i=0;i<4;i++)k.circle(128-i*6,-108+i*30,28*bite,'#f7e3b8',{stroke:'#8d4a1c',width:4})}
})}
// Judge's curled wig, centred on a goose head drawn at scale s.
export function wig(k,x,y,s,flip=false){k.layer({x,y,sx:flip?-s:s,sy:s},()=>{
  const curl=(a,b,r)=>{k.circle(a,b,r,'#eeeae0',{stroke:'#6b6257',width:5});k.circle(a,b,r*.45,null,{stroke:'#a89f90',width:5})};
  for(let i=0;i<4;i++)curl(-92+i*28,-58-Math.sin(i/3*Math.PI)*14,25);
  for(let i=0;i<4;i++){curl(-98-i*3,-24+i*40,27);if(i>1)curl(-60,i*36,22)}
})}
// A gavel; swing 0 is raised, 1 is struck. Origin is the striking point.
export function gavel(k,x,y,s=1,swing=1){k.layer({x:x+170*s,y:y-30*s,scale:s,rot:mix(58,0,swing)},()=>{
  k.rr(-180,14,190,24,10,'#8a5328',{stroke:INK,width:4});
  k.rr(-222,-34,78,92,14,'#6b3a1a',{stroke:INK,width:5});for(const q of [-24,38])k.rect(-224,q,82,10,'#d9a94a',{stroke:INK,width:3});
})}
export function block(k,x,y,s=1){k.layer({x,y,scale:s},()=>{k.rr(-90,0,180,30,8,'#4a2712',{stroke:INK,width:4});k.ellipse(0,0,88,12,'#7a4520',{stroke:INK,width:4})})}
// Slow ceiling fan seen from below; origin at the hub.
export function fan(k,x,y,s=1,speed=1.4,color='#2a180e'){k.layer({x,y,scale:s,sy:.34},()=>{
  for(let i=0;i<4;i++){k.layer({rot:k.t*speed*57+i*90},()=>{k.rr(50,-42,320,84,40,color);k.rect(20,-9,50,18,color)})}
  k.circle(0,0,44,color);
})}
// Beads of sweat crawling down a face: centre (x,y), half-width r.
export function sweat(k,x,y,r,{n=7,seed=1,speed=.35}={}){for(let i=0;i<n;i++){
  const u=(k.t*speed*(.6+rnd(i,seed))+rnd(i,seed+1))%1,side=i%2?1:-1,px=x+side*r*(.35+rnd(i,seed+2)*.65),py=y-r*1.1+u*r*2.1,d=r*(.06+rnd(i,seed+3)*.05)*Math.min(1,u*5),c=k.ctx;
  c.beginPath();c.moveTo(px,py-d*2.3);c.bezierCurveTo(px+d*.3,py-d,px+d,py-d*.4,px+d,py);c.arc(px,py,d,0,Math.PI);c.bezierCurveTo(px-d,py-d*.4,px-d*.3,py-d,px,py-d*2.3);c.closePath();
  k.ink('#d8f2ffcc',{stroke:'#4d7f9a',width:Math.max(1,d*.16)});k.circle(px-d*.35,py-d*.2,d*.25,'#ffffff');
}}
// Heat shimmer: nudge horizontal strips of whatever is already painted.
let copy;
export function haze(k,amp=4,{from=0,to=720}={}){const c=k.ctx,cv=c.canvas,sc=cv.width/1280;
  if(!copy||copy.width!==cv.width||copy.height!==cv.height)copy=createCanvas(cv.width,cv.height);
  const x=copy.getContext('2d');x.clearRect(0,0,cv.width,cv.height);x.drawImage(cv,0,0);c.save();c.setTransform(1,0,0,1,0,0);
  for(let y=from;y<to;y+=8){const dx=Math.sin(y*.045+k.t*7)*amp*sc;c.drawImage(copy,0,y*sc,cv.width,8*sc,dx,y*sc,cv.width,8*sc)}c.restore()}
// Panelled front of a bench or jury box with a brass plate.
export function panel(k,x,y,w,h,label){
  k.rect(x,y,w,h,k.lin(0,y,0,y+h,'#7a4520','#3b1f0e'),{stroke:INK,width:5});k.rr(x-14,y-20,w+28,26,6,'#96592a',{stroke:INK,width:5});
  const n=Math.max(1,Math.round(w/170));for(let i=0;i<n;i++)k.rr(x+18+i*(w-18)/n,y+26,(w-18)/n-18,h-48,8,null,{stroke:'#c98a46',width:4,alpha:.6});
  if(label){const tw=k.measure(label,{size:26,font:'Cardo'})+36;k.rr(x+w/2-tw/2,y+28,tw,40,5,'#d9a94a',{stroke:INK,width:3});k.text(label,x+w/2,y+57,{size:26,font:'Cardo',fill:INK,quiet:true})}
}
// Two rows of six goose jurors in a box. look: 'calm' | 'honk' | 'gasp'; turn 0..1 swivels every head to camera-left.
export function jury(k,{x=640,y=600,s=1,look='calm',turned=()=>true}={}){k.layer({x,y,scale:s},()=>{
  for(const [row,dy,sc] of [[0,-150,.3],[1,-30,.34]])for(let i=0;i<6;i++){
    const n=row*6+i,gx=-470+i*180+row*60,flip=turned(n),bob=Math.sin(k.t*2.2+n*1.7)*4;
    const open=look==='honk'?.6+.4*Math.abs(Math.sin(k.t*17+n)):look==='gasp'?1:0;
    goose(k,gx-(flip?-40:40),dy+60,sc,{flip,open,lid:look==='gasp'?0:look==='honk'?.9:.45,head:[look==='gasp'?-20:0,bob+(look==='gasp'?-60:0)]});
  }
  panel(k,-590,0,1180,150,'THE JURY (all geese)');
})}
