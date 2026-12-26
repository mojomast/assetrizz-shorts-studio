// Artwork for DEAD WEIGHT, episode three: a station that rolls, two suits, and SUCKY in reverse.
import {draw,art,fx} from '../kit.mjs';
import * as W from './world.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

const rnd=n=>{const v=Math.sin(n*12.9898)*43758.5453;return v-Math.floor(v)};
export const SPIN=.05;                                   // turns per second: one lap every 20 s
export const angleAt=t=>Math.round(t*SPIN%1*3600)/10;    // where the sky has got to at an episode time
const field=(n,r,size,seed,o)=>Array.from({length:Math.ceil(n/24)},(_,k)=>D(dots(Array.from({length:24},(_,i)=>[Math.round((rnd(seed+k*24+i)*2-1)*r),Math.round((rnd(seed+k*24+i+.5)*2-1)*r)]),size),o));
const starry=(n=144,r=760)=>[...field(n,r,2,3,{fill:'#ffffffcc'}),...field(24,r,4,400,{fill:'#cfe8ff',anim:{type:'flicker',speed:.4}})];
const earth=(cx,cy,r)=>{const q=(...v)=>v.map(n=>Math.round(n*r));return [
  C(cx,cy,r*1.06,O(cx,cy,r*1.06,'#6fc3f000','#6fc3f000','#8fd8ff66','#8fd8ff00')),C(cx,cy,r,O(cx-r*.3,cy-r*.5,r*1.5,'#7cc7ee','#2f7fb8','#0d3357')),
  G([D((([a,b,c,d,e,f,g,h,i,j,k,l,m,n])=>`M${a} ${b} q${c} ${-d} ${e} ${f} q${g} ${h} ${-i} ${j} q${-k} ${l} ${-m} ${-n}Z`)(q(-.55,-.62,.2,.12,.36,.02,.12,.14,.08,.2,.24,.06,.28,.22)),{fill:'#5fa36a'}),
    D((([a,b,c,d,e,f,g,h,i,j,k,l,m,n])=>`M${a} ${b} q${c} ${-d} ${e} ${f} q${-g} ${h} ${-i} ${j} q${-k} ${-l} ${-m} ${-n}Z`)(q(.08,-.86,.26,.02,.42,.18,.1,.2,.3,.12,.18,.12,.12,.3)),{fill:'#5fa36a'}),
    D((([a,b,c,d,e,f,g,h,i,j,k,l])=>`M${a} ${b} q${c} ${-d} ${e} ${f} M${g} ${h} q${i} ${-j} ${k} ${l}`)(q(-.7,-.4,.4,.1,.7,.04,-.2,-.72,.3,.08,.6,.06)),{fill:'none',stroke:'#ffffffaa',strokeWidth:Math.min(40,Math.round(r*.03))})],{transform:{x:cx,y:cy}})]};
// The whole sky pivots about the middle of the picture, because the station is the thing turning.
const sky=({roll=false,angle=0,ey=820,r=700,n=144}={})=>G([...starry(n),...earth(0,ey,r)],{transform:{x:640,y:360,rotate:angle},...(roll?{anim:{type:'spin',speed:SPIN}}:{})});
const space=()=>R(0,0,1280,720,V(0,0,0,720,'#050a14','#0a1730'));
const edge=()=>R(0,0,1280,720,O(560,320,880,'#00000000','#00000000','#00000098'));

export const deep=(o={})=>art(1280,720,[space(),sky({ey:860,r:680,...o}),edge()]);
export const rollCupola=()=>art(1280,720,[space(),sky({roll:true,ey:700,r:640,n:96}),...W.cupola().items.slice(9)]);
// The window frame on its own, so that something can pass behind it. Place at (640,700).
export const frameOnly=()=>fx([G(W.cupola().items.slice(9),{transform:{x:-640,y:-700}})]);

// Halcyon from outside, drawn once at half human scale: hull along the bottom, hatch at the
// left, brake lever in the middle, solar panels at the right. `k` and the anchor zoom it in.
const hullItems=()=>[
  R(996,452,8,52,'#8b9aa3',line(INK,2)),D('M954 420 C974 470 1026 470 1046 420 Z',{fill:'#dfe6e9',...line(INK,2)}),R(998,404,4,24,INK),C(1000,400,5,'#ff6a55',{anim:{type:'blink',speed:.5}}),
  R(1092,316,16,190,'#8b9aa3',line(INK,2)),...[0,1,2,3].flatMap(i=>[R(920+i*88,190,84,130,V(0,190,0,320,'#2a5596','#183565'),line(INK,2)),D(`M${920+i*88} 233 h84 M${920+i*88} 277 h84 M${962+i*88} 190 v130`,{fill:'none',stroke:'#5f8fd0',strokeWidth:2})]),R(914,184,364,6,'#c9d3d8',line(INK,2)),
  RR(-60,500,1400,260,18,V(0,500,0,720,'#eef2f4','#c2ccd2','#76858e'),line(INK,2)),D('M270 502 V720 M470 502 V720 M650 502 V720 M850 502 V720 M1060 502 V720',{fill:'none',stroke:'#8b9aa3',strokeWidth:3}),D('M-40 512 H1300',{fill:'none',stroke:'#ffffff',strokeWidth:4}),
  RR(112,438,132,66,14,'#c9d3d8',line(INK,2)),RR(128,450,100,54,8,V(0,450,0,504,'#ffe9b0','#e0a24a'),line(INK,2)),D('M112 438 L84 396 H216 L244 438',{fill:'#aab7be',...line(INK,2)}),
  ...[320,368,416].map(x=>C(x,540,13,'#ffdf9a',line(INK,2))),RR(502,522,140,32,4,'#ffffffdd'),T('HALCYON',572,545,21,'#26343b'),D('M512 500 v-9 h36 v9 M760 500 v-9 h36 v9',{fill:'none',stroke:'#2f7fc0',strokeWidth:5}),
  RR(960,522,70,40,4,'#c9d3d8',line('#8b9aa3',2)),D('M970 532h50 M970 542h50 M970 552h50',{fill:'none',stroke:'#76858e',strokeWidth:3})];
export function hull({roll=false,angle=0,k=1,at=[640,360],to=[640,360]}={}){return art(1280,720,[space(),sky({roll,angle}),
  k===1?G(hullItems()):G(hullItems(),{transform:{x:to[0]-at[0]*k,y:to[1]-at[1]*k,scale:k}}),edge()]);}
// The rolling sky as a prop, so that it can stop. Place at (640,700) behind everything.
export const rollSky=()=>fx([G([space(),sky({roll:true})],{transform:{x:-640,y:-700}})]);
export const hullOnly=({k=1,at=[640,360],to=[640,360]}={})=>fx([G([G(hullItems(),{transform:{x:to[0]-at[0]*k,y:to[1]-at[1]*k,scale:k}}),edge()],{transform:{x:-640,y:-700}})]);

// Halcyon in the distance.
export const halcyon=(roll=true)=>fx([G([
  RR(-150,-22,300,44,16,V(0,-22,0,22,'#eef2f4','#8b9aa3'),line()),RR(-40,-66,80,132,18,V(-40,0,40,0,'#dfe6e9','#98a6ae'),line()),RR(-22,-104,44,40,8,'#c9d3d8',line()),
  ...[-1,1].flatMap(s=>[R(s*250-88,-56,176,112,V(0,-56,0,56,'#2a5596','#183565'),line()),D(`M${s*250-88} -18 h176 M${s*250-88} 20 h176 M${s*250-44} -56 v112 M${s*250} -56 v112 M${s*250+44} -56 v112`,{fill:'none',stroke:'#5f8fd0',strokeWidth:2})]),
  ...[-110,-80,80,110].map(x=>C(x,0,8,'#ffdf9a',line(INK,2))),C(0,-20,12,'#ffdf9a',line(INK,2)),C(0,20,6,'#ff6a55',{anim:{type:'blink',speed:.5}})],roll?{anim:{type:'spin',speed:SPIN}}:{transform:{rotate:-8}})]);
// Two very small men and a very small vacuum cleaner.
const mini=(x,y,rotate,hair)=>G([D('M-6 14 L-11 40 M6 14 L10 40 M-11 -12 L-26 -2 M11 -12 L25 -22',{fill:'none',stroke:'#dfe6e9',strokeWidth:9}),D('M-15 40 h9 M6 40 h9',{fill:'none',stroke:'#76858e',strokeWidth:7}),RR(-13,-20,26,38,8,'#eef2f4',line(INK,2)),R(-6,-10,12,8,'#2f7fc0'),C(0,-32,12,'#e6b48d'),D('M-11 -36 C-9 -48 9 -48 11 -36Z',{fill:hair}),C(0,-32,15,'#bfe6f533',{stroke:'#eef6fa',strokeWidth:3})],{transform:{x,y,rotate}});
export const tinyMen=({sucky=true}={})=>fx([G([D('M-34 0 C-14 26 12 -22 36 4',{fill:'none',stroke:'#e8b63f',strokeWidth:3}),...(sucky?[D('M58 6 C74 18 78 24 88 26',{fill:'none',stroke:'#e8b63f',strokeWidth:2}),RR(84,16,24,18,5,'#4aa3ea',line(INK,2)),D('M108 22 c14 -4 10 -16 22 -16',{fill:'none',stroke:'#26343b',strokeWidth:4})]:[]),mini(-46,0,-14,'#a97b45'),mini(48,2,16,'#5a3a22')],{anim:{type:'sway',speed:.09,amplitude:16}})]);

// ---- held and floating things ----
export const lever=()=>fx([RR(-30,-14,60,16,5,'#76858e',line()),R(-6,-84,12,72,'#aab5ba',line()),RR(-34,-104,68,24,11,'#d8362b',line()),G([RR(-32,-17,64,34,4,'#ffe05c',line()),T('PULL',0,8,20,'#1b2229')],{transform:{x:0,y:-46}})]);
export const leverOff=()=>fx([R(-6,-40,12,74,'#aab5ba',line()),D('M-6 34 l4 9 l3 -7 l5 6 l0 -8Z',{fill:'#76858e',...line(INK,2)}),RR(-34,-60,68,24,11,'#d8362b',line()),G([RR(-32,-17,64,34,4,'#ffe05c',line()),T('PULL',0,8,20,'#1b2229')],{transform:{x:0,y:0}})]);
const suitBody=[RR(-27,34,20,32,8,'#eef2f4',line()),RR(7,34,20,32,8,'#eef2f4',line()),G([RR(-9,0,18,36,8,'#eef2f4',line())],{transform:{x:-28,y:0,rotate:34}}),G([RR(-9,0,18,36,8,'#eef2f4',line())],{transform:{x:28,y:0,rotate:-34}}),RR(-29,-8,58,52,14,'#eef2f4',line()),D('M-18 -2 V38 M18 -2 V38',{fill:'none',stroke:'#2f7fc0',strokeWidth:5}),RR(-11,8,22,14,3,'#c9d3d8',line(INK,2)),RR(-20,-16,40,11,5,'#c9d3d8',line(INK,2))];
export const tinySuit=()=>fx([...suitBody,C(0,-36,25,'#2f4a5cdd',{stroke:'#eef6fa',strokeWidth:5}),D('M-14 -46 C-9 -53 0 -55 5 -54',{fill:'none',stroke:'#ffffff',strokeWidth:3})]);
export const barbara=()=>fx([...suitBody,C(0,-34,19,O(-6,-41,28,'#ff8b6b','#e0402c','#a3241d'),line(INK,2)),D('M0 -50 L-14 -54 L-5 -46 L-10 -40 L0 -45 L10 -40 L5 -46 L14 -54Z',{fill:'#4fa35c',...line(INK,2)}),D('M0 -49 V-57',{fill:'none',stroke:'#4fa35c',strokeWidth:4}),C(0,-36,27,'#bfe6f522',{stroke:'#eef6fa',strokeWidth:5}),D('M-15 -46 C-10 -54 0 -57 5 -56',{fill:'none',stroke:'#ffffff',strokeWidth:3})]);
export const pouch=()=>fx([RR(-19,-24,38,52,7,V(0,-24,0,28,'#dfe6e9','#a9b7be'),line()),R(-19,-10,38,20,'#e8923f'),T('TEA',0,5,14,'#ffffff'),D('M6 -24 V-46 L14 -50',{fill:'none',stroke:'#c8281e',strokeWidth:5})]);
export const lunchbox=()=>fx([D('M-20 -40 V-56 H20 V-40',{fill:'none',stroke:'#26343b',strokeWidth:7}),RR(-52,-40,104,76,12,V(0,-40,0,36,'#ffcf55','#eda52c'),line()),D('M0 -30 C14 -18 13 4 10 14 H-10 C-13 4 -14 -18 0 -30Z',{fill:'#f6f2e6',...line(INK,2)}),D('M-10 2 L-21 18 L-9 14Z M10 2 L21 18 L9 14Z',{fill:'#d8362b',...line(INK,2)}),C(0,-8,5,'#4aa3ea',line(INK,2)),D('M-6 16 L0 29 L6 16Z',{fill:'#ff7a3c'}),D('M-38 -22 l3 7 l7 1 l-6 5 l2 7 l-6 -4 l-6 4 l2 -7 l-6 -5 l7 -1Z M36 -24 l3 7 l7 1 l-6 5 l2 7 l-6 -4 l-6 4 l2 -7 l-6 -5 l7 -1Z',{fill:'#ffffff'})]);
export const sandwich=()=>fx([P([[-26,14],[26,14],[0,-22]],'#f3e3bd',line()),D('M-24 6 H24 M-19 0 H19',{fill:'none',stroke:'#5fa36a',strokeWidth:4}),D('M-18 11 H20',{fill:'none',stroke:'#e8543f',strokeWidth:4})]);
export const sheet=()=>fx([RR(-34,-46,68,88,3,'#fbf6ea',line(INK,2)),R(-34,-46,68,15,'#2f7fc0'),D('M-24 -20H22 M-24 -8H14 M-24 4H22 M-24 16H8 M-24 28H18',{fill:'none',stroke:'#8b9aa3',strokeWidth:3})]);
export const sock=()=>fx([D('M-10 -26 H10 V4 C10 12 28 12 28 22 C28 32 4 32 -6 24 C-12 18 -10 6 -10 -26Z',{fill:'#e8b63f',...line(INK,2)}),D('M-10 -16 H10 M-10 -6 H10',{fill:'none',stroke:'#d8362b',strokeWidth:5})]);
export const spoon=()=>fx([E(0,-20,9,13,'#c9d3d8',line(INK,2)),D('M0 -8 V28',{fill:'none',stroke:'#8b9aa3',strokeWidth:6})]);
export const dockKey=()=>fx([C(-38,0,24,'none',{stroke:'#1b2229',strokeWidth:17}),C(-38,0,24,'none',{stroke:'#d8362b',strokeWidth:11}),D('M-13 0 H52 M34 0 V18 M50 0 V22',{fill:'none',stroke:'#1b2229',strokeWidth:16}),D('M-13 0 H52 M34 0 V18 M50 0 V22',{fill:'none',stroke:'#e8b63f',strokeWidth:10}),G([RR(-44,-14,88,28,4,'#ffe05c',line(INK,2)),T('DOCKING',0,6,16,'#1b2229')],{transform:{x:-46,y:42,rotate:10}})]);
// Two tethers, each man to the other, ending dx,dy away from the prop position.
export const ties=(dx,dy,sag=50)=>fx([D(`M0 0 C${Math.round(dx*.25)} ${Math.round(dy*.2+sag)} ${Math.round(dx*.7)} ${Math.round(dy*.8+sag)} ${dx} ${dy}`,{fill:'none',stroke:'#1b222999',strokeWidth:9}),D(`M0 0 C${Math.round(dx*.25)} ${Math.round(dy*.2+sag)} ${Math.round(dx*.7)} ${Math.round(dy*.8+sag)} ${dx} ${dy}`,{fill:'none',stroke:'#e8b63f',strokeWidth:6}),
  D(`M0 12 C${Math.round(dx*.3)} ${Math.round(dy*.1-sag*.5)} ${Math.round(dx*.6)} ${Math.round(dy*.9+sag*1.7)} ${dx} ${dy+12}`,{fill:'none',stroke:'#1b222999',strokeWidth:9}),D(`M0 12 C${Math.round(dx*.3)} ${Math.round(dy*.1-sag*.5)} ${Math.round(dx*.6)} ${Math.round(dy*.9+sag*1.7)} ${dx} ${dy+12}`,{fill:'none',stroke:'#f0c95c',strokeWidth:6}),
  ...[[0,0],[0,12],[dx,dy],[dx,dy+12]].map(([x,y])=>RR(x-6,y-9,12,18,6,'#aab5ba',line(INK,2)))]);
// SUCKY set to OUT: everything he ever ate, leaving to the left.
const bits=[C(0,0,9,'#e8863acc',line('#ffffff88',1)),C(0,0,5,'#d9a85c'),C(0,0,12,'#c8d2d666'),E(0,0,4,7,'#b9803c'),C(0,0,7,'#e8863acc',line('#ffffff88',1)),C(0,0,16,'#c8d2d655'),R(-4,-3,8,6,'#5fa36a')];
export const jet=()=>fx([G(Array.from({length:26},(_,i)=>({...bits[i%7],transform:{x:Math.round((rnd(i+9)-.5)*70),y:Math.round(rnd(i+50)*-20)},anim:{type:'steam',speed:1.15+rnd(i)*.6,amplitude:200,phase:Math.round(rnd(i+90)*100)/100}})),{transform:{rotate:-90,scale:2.4}})]);
export const streaks=()=>fx([G(Array.from({length:18},(_,i)=>D('M0 0 V26',{fill:'none',stroke:i%3?'#ffffff66':'#bfe0ffaa',strokeWidth:.7,transform:{x:Math.round((rnd(i+7)-.5)*130),y:Math.round(100-rnd(i+31)*60)},anim:{type:'steam',speed:.9+rnd(i+3)*.5,amplitude:200,phase:Math.round(rnd(i+70)*100)/100}})),{transform:{rotate:-90,scale:5}})]);
export const tint=color=>fx([R(-900,-800,1800,1000,color)]);
export const flash=()=>fx([E(0,18,190,70,O(0,18,190,'#fff3c4dd','#ffe9a455','#ffe9a400')),...[-100,-50,0,50,100].map(x=>C(x,22,12,'#ffffff'))]);
export const reversing=()=>fx([C(0,0,46,O(0,0,46,'#ffffffee','#ffffff55','#ffffff00')),C(0,0,9,'#ffffff')]);
// A round porthole view that keeps turning. Place at (1094,300) over the module wall.
export const porthole=()=>fx([C(0,0,66,'#070f1c'),G([D(dots(Array.from({length:14},(_,i)=>[Math.round(Math.cos(i*2.4)*(14+i*3)),Math.round(Math.sin(i*2.4)*(14+i*3))]),2),{fill:'#ffffff'}),C(0,30,30,O(-10,14,46,'#7cc7ee','#2f7fb8','#0d3357')),D('M-16 22 q10 -8 18 0 q-2 10 -12 8Z',{fill:'#5fa36a'})],{anim:{type:'spin',speed:SPIN}}),C(0,0,67,'none',line(INK,3)),D('M-44 -30 C-34 -48 -16 -54 -4 -54',{fill:'none',stroke:'#ffffff55',strokeWidth:5})]);

// ---- inserts ----
const cloth=(x,flip)=>G([RR(-250,-330,500,760,60,V(-250,0,250,0,'#c2ccd2','#eef2f4','#b4c0c7'),line(INK,4)),D('M-150 -330 V430 M150 -330 V430',{fill:'none',stroke:'#2f7fc0',strokeWidth:16}),D('M-250 -60 C-120 -40 120 -40 250 -60 M-250 90 C-120 110 120 110 250 90',{fill:'none',stroke:'#98a6ae',strokeWidth:5}),RR(-252,-20,504,84,10,'#8b9aa3',line(INK,4)),D('M-230 -4 H230 M-230 48 H230',{fill:'none',stroke:'#c9d3d8',strokeWidth:4}),RR(-34,-34,68,112,10,'#4a5b66',line(INK,4)),C(0,72,38,'none',{stroke:INK,strokeWidth:20}),C(0,72,38,'none',{stroke:'#dfe6e9',strokeWidth:12})],{transform:{x,y:230,rotate:flip?-3:3}});
export const belts=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#050a14','#0a1730')),...starry(48).map(s=>({...s,transform:{x:640,y:360}})),cloth(330),cloth(950,true),edge()]);
export const hook=side=>fx([D(`M0 40 C${side*60} 190 ${side*330} 130 ${side*700} 330`,{fill:'none',stroke:INK,strokeWidth:28}),D(`M0 40 C${side*60} 190 ${side*330} 130 ${side*700} 330`,{fill:'none',stroke:'#e8b63f',strokeWidth:20}),RR(-32,-74,64,118,32,'none',{stroke:INK,strokeWidth:24}),RR(-32,-74,64,118,32,'none',{stroke:'#b9c3c8',strokeWidth:15}),D('M32 -36 V10',{fill:'none',stroke:'#d8362b',strokeWidth:14}),RR(-20,34,40,30,6,'#4a5b66',line(INK,4))]);
export const panel=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#9fadb5','#5f707a')),R(1130,0,18,720,'#4a5b66'),G(W.airlock().items.slice(0,-3),{transform:{x:640-1086*1.9,y:290-332*1.9,scale:1.9}}),R(1008,0,272,720,V(0,0,0,720,'#9fadb5','#5f707a')),R(1160,0,18,720,'#4a5b66'),edge()]);
export const form=()=>{const q='#26343b',pen='#1d4fa3',row=(label,answer,y,big)=>[T(label,340,y,25,q,{align:'left'}),D(`M620 ${y+7} H936`,{fill:'none',stroke:'#98a6ae',strokeWidth:2}),T(answer,632,y,big?33:30,big?'#a3241d':pen,{align:'left',font:'serif'})];
  return art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#7a4c2e','#2c1810')),D('M0 120 H1280 M0 320 H1280 M0 520 H1280',{fill:'none',stroke:'#00000030',strokeWidth:6}),G([RR(290,20,700,580,8,'#fbf6ea',line(INK,4)),R(290,20,700,66,'#2f7fc0'),T('APPLICATION: CLEANER, HALCYON',640,64,32,'#ffffff',{maxWidth:640}),
    ...row('Name:','Kyle',136),...row('Blood type:','red',192),...row('Next of kin:','Matt',248),...row('Afraid of heights:','yes',304),...row('Workplace:','SPACE',360),...row('Commute:','400 km (up)',420,true),RR(340,448,30,30,3,'#ffffff',line(INK,3)),D('M344 462 L354 474 L380 438',{fill:'none',stroke:pen,strokeWidth:6}),T('I have read and understood this form',388,472,23,q,{align:'left'})],{transform:{x:12,y:26,rotate:-1.2}}),
    C(1098,170,64,'none',{stroke:'#c89b5e66',strokeWidth:12}),D('M1050 420 L1180 300',{fill:'none',stroke:INK,strokeWidth:20}),D('M1050 420 L1180 300',{fill:'none',stroke:pen,strokeWidth:13}),R(0,0,1280,720,O(640,320,840,'#00000000','#00000000','#100804c0'))]);};
export const setting=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#62b5f2','#2f82c6')),D('M0 90 H1280 M0 620 H1280',{fill:'none',stroke:'#1f5f96',strokeWidth:8}),T('SUCKY',640,170,92,'#ffffff'),
  RR(300,270,680,110,55,'#1b2229',line('#1f5f96',8)),RR(340,408,150,64,8,'#e6eef2',line()),T('IN',415,454,42,'#8fa0a8'),RR(768,408,190,64,8,'#ffe05c',line()),T('OUT',863,454,42,'#a3241d'),
  T('(always)',415,502,24,'#dff0fb',{font:'serif'}),T('(why?)',863,502,24,'#dff0fb',{font:'serif'}),...[[90,150],[1190,150],[90,560],[1190,560]].flatMap(([x,y])=>[C(x,y,22,'#c9d3d8',line()),D(`M${x-12} ${y-6} L${x+12} ${y+6}`,{fill:'none',stroke:INK,strokeWidth:5})]),R(0,0,1280,720,O(640,340,840,'#00000000','#00000000','#04243ea0'))]);
export const knob=()=>fx([C(0,0,50,O(-14,-16,70,'#ff8a70','#d8362b','#8f1d15'),line('#0d1418',5)),D('M-16 -20 V20 M0 -24 V24 M16 -20 V20',{fill:'none',stroke:'#7c140e',strokeWidth:6})]);
// A front hall, the morning of the job.
export const hallway=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#f0d9ae','#d9b57e')),...Array.from({length:16},(_,i)=>R(i*82+20,0,26,520,'#e6c793')),R(0,470,1280,16,'#a8743f',line(INK,2)),R(0,486,1280,96,'#c99a63'),D('M100 486 V582 M260 486 V582 M900 486 V582 M1060 486 V582 M1220 486 V582',{fill:'none',stroke:'#a8743f',strokeWidth:4}),R(0,582,1280,138,V(0,582,0,720,'#9b6a3c','#6b4425')),R(0,578,1280,8,'#7a4c2e',line(INK,2)),
  // The front door, open on a bright morning
  R(296,92,312,492,'#7a4c2e',line()),R(318,114,268,470,V(0,114,0,584,'#fff6d2','#ffe39a','#bfe3a0')),C(452,240,60,'#ffffff'),C(452,240,120,O(452,240,120,'#ffffffcc','#ffffff00')),D('M318 520 C380 480 450 520 586 470 V584 H318Z',{fill:'#7db26a'}),P([[296,92],[212,130],[212,640],[296,584]],'#b8432f',line()),C(228,370,8,'#e8b63f',line(INK,2)),
  P([[318,584],[586,584],[760,720],[250,720]],'#ffe9a466'),
  // Pictures, hooks, coats, a table with keys
  G([R(-62,-46,124,92,'#8a5a32',line()),R(-50,-34,100,68,'#0d1a34'),C(0,4,20,'#e8e4d2'),C(-6,-2,4,'#b7b19a'),C(8,8,5,'#b7b19a')],{transform:{x:760,y:180,rotate:2}}),R(930,176,250,14,'#8a5a32',line()),...[960,1040,1120].map(x=>C(x,196,6,'#e8b63f',line(INK,2))),D('M960 200 C930 224 924 340 930 420 H996 C1002 340 992 224 960 200Z',{fill:'#3f6f8f',...line()}),D('M1120 200 C1092 224 1086 330 1090 400 H1154 C1158 330 1150 224 1120 200Z',{fill:'#8f3f3a',...line()}),
  RR(1010,470,240,18,4,'#8a5a32',line()),R(1026,488,14,96,'#6b4425',line()),R(1220,488,14,96,'#6b4425',line()),D('M1080 470 C1080 446 1130 446 1130 470Z',{fill:'#dfe6e9',...line(INK,2)}),RR(1160,430,46,40,6,'#5fa36a',line(INK,2)),
  R(0,0,1280,720,O(450,320,900,'#fff2c022','#00000000','#3a1c0680'))]);
// The care label inside a very expensive collar.
export const careLabel=()=>art(1280,720,[R(0,0,1280,720,V(0,0,1280,0,'#c2ccd2','#eef2f4','#b4c0c7')),D('M0 70 C400 110 880 110 1280 70 M0 600 C400 570 880 570 1280 600',{fill:'none',stroke:'#98a6ae',strokeWidth:6}),D('M90 0 V720 M1190 0 V720',{fill:'none',stroke:'#2f7fc0',strokeWidth:34}),
  G([RR(-330,-190,660,380,8,'#fbf8ee',line(INK,4)),...[-181,174].map(y=>D(dots(Array.from({length:22},(_,i)=>[-318+i*30,y]),7),{fill:'#d8362b'})),T('SPACESUIT, ADULT',0,-112,36,'#5b6a72'),T('DO NOT WASH',0,4,88,'#d8362b',{maxWidth:600}),T('(not even once)',0,72,40,'#26343b',{font:'serif'}),T('Made to fit one (1) commander',0,136,26,'#5b6a72')],{transform:{x:640,y:330,rotate:-2}}),edge()]);
