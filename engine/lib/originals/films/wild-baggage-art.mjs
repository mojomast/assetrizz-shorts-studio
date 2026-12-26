// Wildlife for THE GREAT RECLAIM: the suitcase as a living animal, its habitat,
// and the equipment of the people who should not be filming it.
import {art,draw,clamp,mix,rnd,TAU} from '../cine.mjs';
import * as W from '../../shows/carry-on/world.mjs';

const INK='#1b2229';
export const COLORS=['#2f7fc0','#c23b33','#3f8a57','#7a4fa3','#d98a2b','#3b4550','#c65a86','#1f8a8a'];
const bodies=new Map();
const body=c=>{let d=bodies.get(c);if(!d){d=W.suitcase(c);bodies.set(c,d)}return d};

// A wild suitcase, wheels on (x,y). handle 0..1.6 telescopes up; look -1..1; lid 0 closed eyes.
export function bag(k,x,y,s,{color=COLORS[0],handle=0,look=0,lookY=0,rot=0,eyes=1,lid,angry=0,lash=false,blink=0,tag,glow=false,flip=false,sx=1,sy=1,shadow=true}={}){
  if(s<=0)return;
  if(shadow)k.ellipse(x,y+2*s,68*s,9*s,'#1a100840');
  k.layer({x,y,rot,sx:s*sx*(flip?-1:1),sy:s*sy},()=>{
    if(handle>.02){const h=handle*92;
      for(const q of [-19,19]){k.rect(q-4,-106-h,8,h+4,'#c9d3d8',{stroke:INK,width:2});k.rect(q-6,-108-h*.5,12,7,'#8b9aa3')}
      k.rr(-31,-120-h,62,17,8,'#3b4550',{stroke:INK,width:3})}
    k.art(body(color),0,0);
    if(eyes){const open=lid??(((k.t+blink*4.7)%3.9)<.13?.08:1);
      for(const side of [-1,1]){const ex=side*21,ey=-84;
        k.ellipse(ex,ey,15*eyes,Math.max(1.5,17*eyes*open),'#fffdf5',{stroke:INK,width:3});
        if(open>.3){k.circle(ex+look*6,ey+2+lookY*6,8*eyes*Math.min(1,open),INK);k.circle(ex+look*6-3,ey-2+lookY*6,2.6*eyes,'#fff')}
        if(angry)k.line([[ex-side*-17,ey-26+angry*2],[ex-side*13,ey-16+angry*5]],INK,6);
        if(lash)for(const a of [-1,0,1])k.line([[ex+side*11+a*3,ey-13*open+a*5],[ex+side*21+a*4,ey-22*open+a*9]],INK,3);
      }}
    if(tag){k.line([[30,-100],[46,-68]],'#8a6237',3);k.layer({x:48,y:-60,rot:Math.sin(k.t*3+blink*9)*10},()=>{k.rr(-22,-12,44,26,4,'#fffaf0',{stroke:INK,width:2});k.text(tag,0,6,{size:13,fill:'#a3241d',max:40,quiet:true})})}
  });
}
// The eyes alone, for the dark.
export function eyeshine(k,x,y,s,{color='#eaffd0',gap=21,r=10}={}){
  for(const side of [-1,1]){const ex=x+side*gap*s;k.circle(ex,y,r*3*s,k.rad(ex,y,r*3*s,color+'aa',color+'00'));k.circle(ex,y,r*s,color)}
}

// ---- habitat ----
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const lerp=(a,b,u)=>{const x=hex(a),y=hex(b);return '#'+x.map((v,i)=>Math.round(mix(v,y[i],u)).toString(16).padStart(2,'0')).join('')};
const SKIES=[['#5b5c94','#f4a47a','#ffd9a0'],['#4f9fd8','#a8d8ee','#f2ead0'],['#48275e','#d9575a','#ffb04f'],['#060a1f','#121d42','#27356a']];
export function skyColors(tod){const v=((tod%4)+4)%4,i=Math.floor(v),u=v-i;return SKIES[i].map((c,j)=>lerp(c,SKIES[(i+1)%4][j],u))}
// The plain: an airport hall that goes on for ever. tod 0 dawn, 1 noon, 2 dusk, 3 night. pan shifts the distance.
export function sky(k,{tod=0,hz=300,sun=[900,210,86],pan=0,hall=true}={}){
  const [a,b,c]=skyColors(tod),dark=clamp(1-Math.abs(tod-3));
  k.rect(-1600,-900,4500,hz+910,k.lin(0,-60,0,hz,a,b,c));
  if(dark>.05)for(let i=0;i<70;i++)k.circle(rnd(i,3)*1280,rnd(i,4)*(hz-60),1+rnd(i,5)*1.6,'#fff',{alpha:dark*(.3+.7*rnd(i,6))});
  const [sx,sy,sr]=sun,moon=dark>.5;
  k.circle(sx,sy,sr*3,k.rad(sx,sy,sr*3,moon?'#cfe0ff55':'#fff2c088','#ffffff00'));
  k.circle(sx,sy,sr,moon?'#e8eefc':k.lin(sx,sy-sr,sx,sy+sr,'#fff8dc','#ffc766'));
  if(!hall)return;
  const ink=lerp(c,'#20142a',.55);
  // control tower, parked aircraft, far gates
  const tx=((300-pan*.3)%1900+1900)%1900-200;
  k.poly([[tx-12,hz],[tx-8,hz-132],[tx+8,hz-132],[tx+12,hz]],ink);k.poly([[tx-36,hz-160],[tx+36,hz-160],[tx+24,hz-132],[tx-24,hz-132]],ink);k.rect(tx-2,hz-190,4,30,ink);
  for(const [px,q] of [[720,1],[1380,.7]]){const x=((px-pan*.5)%1900+1900)%1900-250;k.layer({x,y:hz-30,scale:q},()=>{k.rr(-110,-16,220,32,16,ink);k.poly([[-104,-8],[-132,-66],[-106,-66],[-70,-12]],ink);k.poly([[-14,6],[-60,40],[-34,40],[36,6]],ink)})}
  for(let i=0;i<9;i++){const x=((i*230-pan)%2070+2070)%2070-300;k.rect(x,-60,9,hz+60,lerp(a,'#140c1c',.6),{alpha:.55})}
  k.rect(-200,34,1680,7,lerp(a,'#140c1c',.6),{alpha:.55});
}
export function ground(k,{tod=0,hz=300,pan=0}={}){
  const [,,c]=skyColors(tod),night=clamp(1-Math.abs(tod-3));
  const near=lerp('#7a4a22','#141a30',night),far=lerp(c,'#8a5f38',.6-night*.3);
  k.rect(-1600,hz,4500,1400,k.lin(0,hz,0,720,far,near));
  // carpet tufts in perspective
  for(let i=0;i<150;i++){const d=1+rnd(i,21)*9,y=hz+470/d,x=(((rnd(i,22)*2600-pan/d*2.4)%2600)+2600)%2600-660;
    k.line([[x-9/d*3,y-12/d*3],[x,y],[x+2,y-17/d*3],[x+3,y],[x+11/d*3,y-10/d*3]],lerp('#5c3a18','#0a0f20',night),Math.max(1,5/d),{alpha:.55})}
  k.rect(-1600,hz-3,4500,5,'#2a180c55');
}
// A potted plant the size of an acacia.
export function plant(k,x,y,s,{fill='#35502c',dark='#24391f',sway=0}={}){
  k.layer({x,y,scale:s},()=>{
    k.poly([[-30,-46],[30,-46],[22,0],[-22,0]],'#8a4a2c',{stroke:INK,width:3});
    k.line([[0,-46],[-4,-130],[6,-190]],'#4a321c',13);k.line([[-3,-120],[-52,-178]],'#4a321c',7);k.line([[2,-140],[50,-196]],'#4a321c',7);
    const w=Math.sin(k.t*.8+x)*3+sway;
    for(const [cx,cy,rx,ry] of [[-58,-190,66,22],[56,-206,70,24],[4,-222,96,30]]){k.ellipse(cx+w,cy,rx,ry,dark);k.ellipse(cx+w-8,cy-9,rx*.82,ry*.66,fill)}
  });
}
// Foreground leaves, for telephoto shots through vegetation.
export function leaves(k,x,y,s=1,{fill='#27431f',n=11,spread=1}={}){
  for(let i=0;i<n;i++){const a=-Math.PI/2+(i/(n-1)-.5)*2.6*spread+Math.sin(k.t*.9+i)*.035,len=(190+rnd(i,9)*150)*s;
    k.layer({x,y,rot:a*180/Math.PI},()=>{const c=k.ctx;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(len*.5,-34*s,len,0);c.quadraticCurveTo(len*.5,34*s,0,0);k.ink(i%3?fill:'#3d5f2a');k.line([[0,0],[len*.9,0]],'#6f8f3c',2*s)})}
}
export function dust(k,x,y,{n=14,w=260,size=40,color='#ffd9a0',alpha=.4,speed=.5,seed=0}={}){
  for(let i=0;i<n;i++){const u=(k.t*speed+rnd(i,seed+31))%1,px=x+(rnd(i,seed+32)-.5)*w*(1+u),py=y-u*size*1.8-rnd(i,seed+33)*size*.4,r=size*(.3+u*.9);
    k.circle(px,py,r,k.rad(px,py,r,color,color+'00'),{alpha:alpha*(1-u)})}
}
export function motes(k,{n=40,color='#fff0c0',alpha=.5}={}){
  for(let i=0;i<n;i++){const x=(rnd(i,41)*1400+k.t*(8+rnd(i,42)*18))%1340-30,y=(rnd(i,43)*720+Math.sin(k.t*.6+i)*26),r=1.5+rnd(i,44)*3;k.circle(x,y,r,color,{alpha:alpha*(.4+.6*rnd(i,45))})}
}

// ---- equipment ----
// A very long lens, held at (x,y); points right unless flip.
export function lens(k,x,y,s=1,{flip=false,rot=0}={}){
  k.layer({x,y,rot,sx:flip?-s:s,sy:s},()=>{
    k.rr(-74,-34,70,68,10,'#2b343c',{stroke:INK,width:3});k.rr(-58,-48,30,16,4,'#2b343c',{stroke:INK,width:3});
    k.rr(-8,-26,86,52,6,'#e8e4d8',{stroke:INK,width:3});k.rr(72,-34,58,68,8,'#e8e4d8',{stroke:INK,width:3});
    for(const q of [6,22,38])k.rect(q,-26,6,52,'#8b9aa3');
    k.ellipse(130,0,9,31,'#16324a',{stroke:INK,width:3});k.ellipse(128,-9,3,9,'#9fd4ea');
    k.circle(-56,-10,6,Math.floor(k.t*1.5)%2?'#ff4a3a':'#7a2420');
  });
}
export const tent=()=>{const {P,RR,T,INK:I,line}=draw;return art(300,190,[P([[10,186],[150,14],[290,186]],'#8a7a3c',line(I,4)),P([[110,186],[150,70],[190,186]],'#2b2414',line()),RR(58,116,64,30,3,'#fffaf0',line(I,2)),T('HIDE',90,139,19,'#a3241d')])};
