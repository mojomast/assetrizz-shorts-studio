// Cel-action cartoon pieces for FULL CLINCH!!: auras, power hair, impact stars, fists, flying paper, staples.
import {TAU,rnd,clamp,mix} from '../cine.mjs';
const INK='#14101c';

// Jagged flame aura standing on (x,y): w half-width, h height, amp 0..1 grows it.
export function aura(k,x,y,w,h,{colors=['#ff9a1f','#ffd92e','#fffbd0'],amp=1,seed=1}={}){
  if(amp<=.01)return;const f=Math.floor(k.t*12);
  colors.forEach((col,l)=>{const s=1-l*.2,ww=w*s*(.5+.5*amp),hh=h*s*amp,pts=[[x-ww*.7,y]],n=9;
    for(let i=0;i<=n;i++){const u=i/n,a=Math.PI*(1-u),j=rnd(f*13+i+l*31,seed),tip=1+.12+j*.34;
      pts.push([x+Math.cos(a)*ww*tip,y-hh*.3-Math.sin(a)*hh*.7*tip-Math.sin(a)*30*j]);
      if(i<n){const b=Math.PI*(1-(i+.5)/n);pts.push([x+Math.cos(b)*ww*.86,y-hh*.3-Math.sin(b)*hh*.6])}}
    pts.push([x+ww*.7,y]);k.poly(pts,col,{stroke:l?undefined:INK,width:6,alpha:l===2?.9:1})});
}
// Spiky transformation hair; (x,y) is the hairline, s the actor scale, grow 0..1.
export function powerHair(k,x,y,s,{color='#ffd92e',grow=1,seed=3,wide=1}={}){
  if(grow<=.01)return;const f=Math.floor(k.t*8),spikes=[[-46,-34],[-40,-66],[-18,-96],[8,-112],[30,-88],[48,-60],[50,-26]];
  const pts=[[-38,19],[-40,-2]];spikes.forEach(([px,py],i)=>{pts.push([px*wide*(.5+.5*grow)+(rnd(f+i,seed)-.5)*5,(py*grow-4)*(1+(i%2)*.08)]);const n=spikes[i+1];if(n)pts.push([(px+n[0])*.3*wide,(py+n[1])*.22*grow-6])});
  pts.push([40,-2],[38,19],[28,0],[18,6],[8,-8],[-4,3],[-14,-10],[-28,2]);
  k.layer({x,y:y+4*s,sx:s*.7,sy:s*.62},()=>{k.poly(pts,color,{stroke:INK,width:3.5});k.line([[-14,-22],[2,-70*grow]],'#fff8',4)});
}
// Spiky white impact star with an ink edge.
export function impactStar(k,x,y,r,{fill='#fff',edge=INK,n=16,seed=2}={}){
  if(r<=1)return;const pts=[];for(let i=0;i<n*2;i++){const a=i/(n*2)*TAU,q=i%2?.45+rnd(i,seed)*.15:.85+rnd(i,seed+1)*.4;pts.push([x+Math.cos(a)*r*q,y+Math.sin(a)*r*q])}
  k.poly(pts,fill,{stroke:edge,width:8});
}
// A grabbing fist on a sleeve reaching from (x0,y0) to (x,y).
export function fist(k,x0,y0,x,y,{sleeve='#5d7a4f',skin='#e8b48e',s=1}={}){
  const a=Math.atan2(y-y0,x-x0),len=Math.hypot(x-x0,y-y0),fl=Math.cos(a)<0?-1:1;
  k.layer({x:x0,y:y0,rot:a*180/Math.PI},()=>{k.poly([[0,-78*s],[len-60*s,-48*s],[len-60*s,48*s],[0,78*s]],sleeve,{stroke:INK,width:8});k.rr(len-74*s,-55*s,30*s,110*s,8,'#f4efe4',{stroke:INK,width:6});
    k.rr(len-46*s,-52*s,100*s,104*s,34*s,skin,{stroke:INK,width:8});for(let i=0;i<4;i++)k.rr(len+22*s,(-52+i*26)*s,54*s,27*s,13*s,skin,{stroke:INK,width:6});k.rr(len-20*s,(fl<0?34:-66)*s,70*s,32*s,15*s,skin,{stroke:INK,width:6})});
}
// Sheets of paper caught in the blast: floating (lift) around a centre.
export function paperStorm(k,{count=26,t=k.t,cx=640,cy=360,spread=700,rise=60,size=1,seed=5}={}){
  for(let i=0;i<count;i++){const x=cx+(rnd(i,seed)-.5)*spread*2,y=((rnd(i,seed+1)*900-t*rise*(.5+rnd(i,seed+2)))%900+900)%900-90,z=(.6+rnd(i,seed+3))*size;
    k.layer({x,y,rot:rnd(i,seed+4)*360+t*70*(rnd(i,seed+5)-.5),sx:z,sy:z*(.35+.65*Math.abs(Math.sin(t*2+i)))},()=>{k.rect(-28,-36,56,72,'#fdfaf0',{stroke:INK,width:3});for(let j=0;j<4;j++)k.rect(-18,-22+j*13,36-(j%2)*9,4,'#8a93a6')})}
}
// One bent office staple.
export function staple(k,x,y,s=1,rot=0,color='#dfe6ee'){k.layer({x,y,scale:s,rot},()=>{k.line([[-30,16],[-30,-10],[30,-10],[30,16]],INK,13);k.line([[-30,14],[-30,-10],[30,-10],[30,14]],color,7)})}
// Cracked floor spreading from (x,y), u 0..1.
export function cracks(k,x,y,u,{r=420,seed=8}={}){
  if(u<=0)return;for(let i=0;i<9;i++){const a=i/9*TAU+rnd(i,seed),pts=[[x,y]];for(let j=1;j<=4;j++){const d=r*clamp(u)*j/4;pts.push([x+Math.cos(a+(rnd(i*7+j,seed)-.5)*.6)*d,y+Math.sin(a+(rnd(i*7+j,seed)-.5)*.6)*d*.22])}k.line(pts,INK,6)}
}
// Lumps of carpet and ceiling lifting off the floor.
export function rubble(k,x,y,u,{count=14,spread=300,seed=11}={}){
  if(u<=0)return;for(let i=0;i<count;i++){const px=x+(rnd(i,seed)-.5)*spread*2,py=y-clamp(u)*(40+rnd(i,seed+1)*360)+Math.sin(k.t*3+i)*9,s=10+rnd(i,seed+2)*24;
    k.layer({x:px,y:py,rot:k.t*40*(rnd(i,seed+3)-.5)+i*50},()=>k.poly([[-s,-s*.4],[0,-s*.8],[s,-s*.2],[s*.5,s*.7],[-s*.6,s*.5]],'#6b6478',{stroke:INK,width:4}))}
}
