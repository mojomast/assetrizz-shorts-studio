// Artwork for DEAD WEIGHT episode two: the Dignity Assembly and everything it needs.
import {draw,art,fx} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

const bar=(x,y,w)=>D(`M${x} ${y} v-14 h${w} v14`,{fill:'none',stroke:'#2f7fc0',strokeWidth:9});
const HOSE='#3f9a5c';

// The only toilet on Halcyon lives in the alcove. `shut` closes the folding door,
// `hose` plumbs the pump straight to the outside and `go` turns the lamp green.
export function loo({shut=false,hose=false,go=false}={}){const lamp=go?'#67d391':'#ff6a55';return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#dfe6e9','#aebcc4')),R(0,0,1280,44,'#c3ced4'),R(0,42,1280,4,'#8b9aa3'),
  ...[150,430,850,1010].map(x=>R(x,46,3,560,'#aab8c0')),
  D(dots([[24,70],[134,70],[166,70],[414,70],[866,70],[994,70],[1026,70],[1250,70],[24,580],[134,580],[166,580],[414,580],[866,580],[994,580],[1026,580],[1250,580]],7),{fill:'#8b9aa3'}),
  D('M0 22 C220 34 300 10 520 24 M760 24 C900 10 1080 34 1280 20',{fill:'none',stroke:'#e8a23c',strokeWidth:8}),
  R(0,604,1280,116,'#9fadb5'),R(0,601,1280,4,'#8b9aa3'),
  // Alcove
  RR(462,112,356,480,34,'#7f8f98',line()),RR(484,134,312,440,24,V(0,134,0,574,'#33464f','#5b7079'),line()),
  glow(640,150,250),RR(590,142,100,14,6,'#fbffff',line('#8b9aa3',2)),
  D('M500 300 H780 M500 440 H780',{fill:'none',stroke:'#4a5b66',strokeWidth:3}),
  RR(404,58,472,42,6,'#1f2b34'),T('WASTE COLLECTION & DIGNITY ASSEMBLY',640,86,20,'#dfe6e9',{maxWidth:446}),
  // Left wall: status, and advice
  RR(300,126,112,140,8,'#26343b',line()),C(356,176,30,'#0d161c',line()),C(356,176,22,lamp,go?{}:{anim:{type:'flicker',speed:.7}}),T(go?'GO':'NO GO',356,246,28,lamp,{maxWidth:96}),
  RR(30,262,176,56,5,'#f0e6c8',line()),T('PLEASE HOLD ON',118,298,20,'#a3241d',{maxWidth:156}),bar(46,362,140),bar(60,540,130),bar(1130,540,110),
  // Right wall: the pump, and a valve to the outside
  RR(862,126,120,150,10,V(0,126,0,276,'#eef2f4','#b7c3c9'),line()),C(922,186,36,'#0d161c',line()),D('M898 200 C900 166 944 166 946 200',{fill:'none',stroke:'#7fe3c0',strokeWidth:4}),
  D(go?'M922 196 L942 172':'M922 196 L902 204',{fill:'none',stroke:'#ff6a55',strokeWidth:5}),T('PUMP',922,258,22,'#26343b'),
  D('M862 230 C836 230 846 300 796 300',{fill:'none',stroke:'#4a5b66',strokeWidth:15}),
  RR(1092,116,150,150,75,'#8b9aa3',line()),C(1167,191,56,'#22313a',line()),C(1167,191,33,'none',{stroke:'#c23b33',strokeWidth:12}),D('M1167 158 V224 M1134 191 H1200',{fill:'none',stroke:'#c23b33',strokeWidth:9}),
  RR(1102,276,130,30,4,'#1f2b34'),T('OUTSIDE',1167,298,19,'#ff6a55'),
  ...(hose?[D('M922 126 C926 70 1000 60 1040 96 C1076 130 1070 150 1112 160',{fill:'none',stroke:INK,strokeWidth:22}),D('M922 126 C926 70 1000 60 1040 96 C1076 130 1070 150 1112 160',{fill:'none',stroke:HOSE,strokeWidth:15}),D('M922 126 C926 70 1000 60 1040 96 C1076 130 1070 150 1112 160',{fill:'none',stroke:'#8fd39a',strokeWidth:3}),RR(904,112,36,24,4,'#c9d3d8',line()),RR(1100,146,34,28,4,'#c9d3d8',line())]:[]),
  ...(shut?[RR(484,134,312,440,24,V(484,0,796,0,'#e3e9ec','#b7c3c9'),line()),...Array.from({length:7},(_,i)=>D(`M${523+i*39} 136 V572`,{fill:'none',stroke:i%2?'#8b9aa3':'#f6fafb',strokeWidth:5})),
    RR(566,160,148,46,8,'#1f2b34',line()),T('OCCUPIED',640,192,25,'#ff6a55',{maxWidth:130}),RR(744,330,18,64,8,'#8b9aa3',line())]:[]),
  R(0,0,1280,720,O(640,330,840,'#00000000','#00000000','#10202a66'))
]);}
function glow(x,y,r){return C(x,y+90,r*.62,O(x,y,r,'#eaf6fb66','#eaf6fb00'));}

// Notes, signs and screens
const word=(t,x,y,size=40,o={})=>T(t,x,y,size,'#26343b',{font:'serif',align:'left',...o});
export function letter(amended=false){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#33464f','#121d23')),...[0,1,2,3].map(i=>R(0,120+i*170,1280,3,'#ffffff10')),
  G([RR(-342,-232,690,480,4,'#00000055'),RR(-350,-240,700,480,4,'#fbf6ea',line(INK,4)),
    ...[-160,-74,12,98,184].map(y=>R(-330,y,660,2,'#a9c4d6')),
    P([[-117,-240],[-112,-240],[-112,240],[-117,240]],'#d8cfb6'),P([[115,-240],[120,-240],[120,240],[115,240]],'#d8cfb6'),R(-350,52,700,4,'#d8cfb6'),
    T(amended?'DRAFT 10':'DRAFT 1',268,-200,24,'#a3241d'),
    word('To: Halcyon Ground Control',-316,-172,36,{maxWidth:480}),word('Please take them back.',-316,-86,52,{maxWidth:520}),
    word('They are',-316,0,52,{maxWidth:190}),word('dead',-108,0,52,{maxWidth:104}),word('weight.',12,0,52,{maxWidth:170}),word('Cmdr. Reyes',60,172,42,{maxWidth:260}),
    ...(amended?[D('M-326 -100 C-200 -108 0 -94 206 -104',{fill:'none',stroke:'#c23b33',strokeWidth:5}),D('M-118 -14 L4 -20',{fill:'none',stroke:'#c23b33',strokeWidth:6})]:[])
  ],{transform:{x:640,y:330,rotate:-3}}),
  R(0,0,1280,720,O(640,330,820,'#00000000','#00000000','#04080c90'))
]);}
// The flag Halcyon has carried for nine years, in case.
export const flagCase=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#dfe6e9','#9fadb5')),...[180,1100].map(x=>R(x,0,3,720,'#8b9aa3')),
  RR(350,70,580,390,18,'#4a5b66',line(INK,6)),RR(376,96,528,338,10,V(0,96,0,434,'#1f3a4a','#0d1f2a'),line(INK,4)),
  R(440,130,12,280,'#c9d3d8',line(INK,2)),D('M452 140 C540 120 620 176 700 152 C760 136 800 150 836 160 V330 C780 316 740 312 690 326 C620 346 540 296 452 318Z',{fill:'#f1f4f5',...line()}),C(640,240,52,'none',{stroke:'#2f7fc0',strokeWidth:13}),D('M560 268 C620 214 680 214 730 246',{fill:'none',stroke:'#e8543f',strokeWidth:9}),
  D('M400 420 L560 108 M430 426 L590 110',{fill:'none',stroke:'#ffffff2a',strokeWidth:14}),
  RR(440,484,400,96,8,'#f0e6c8',line()),T('FLAG (1)',640,524,34,'#26343b'),T('TIMES USED: 0',640,564,28,'#a3241d'),
  R(0,0,1280,720,O(640,330,820,'#00000000','#00000000','#10202a88'))]);
export const badge=(text,color='#e8b63f')=>fx([RR(-31,-14,62,28,5,color,line(INK,2)),T(text,0,7,18,'#1b2229',{maxWidth:54})]);
// Hangs from a cord; the cord's loop is the anchor.
export const notice=(a='OUT OF',b='ORDER',color='#a3241d')=>fx([G([D('M0 0 L-52 40 M0 0 L52 40',{fill:'none',stroke:'#4a5b66',strokeWidth:4}),RR(-74,38,148,78,6,'#f0e6c8',line()),T(a,0,72,25,color,{maxWidth:130}),T(b,0,102,28,color,{maxWidth:130})],{anim:{type:'sway',speed:.18,amplitude:4}})]);
export const goBoard=(a,b,color)=>fx([RR(-250,-92,500,184,12,'#0d161c',line('#4a5b66',5)),T(a,0,-34,40,'#dfe6e9',{maxWidth:460}),T(b,0,62,88,color,{maxWidth:460})]);

// Things to hold (each is anchored at the grip)
export const plunger=()=>fx([RR(-6,-128,12,190,5,'#c49a5e',line()),D('M-14 -122 C-40 -130 -50 -160 -52 -186 H52 C50 -160 40 -130 14 -122Z',{fill:'#c8412e',...line()}),RR(-56,-198,112,16,8,'#a3241d',line())]);
export const book=()=>fx([RR(-66,-46,132,96,5,'#22407a',line()),RR(-58,-54,124,18,3,'#f6f2e6',line(INK,2)),D('M-54 -48 H60 M-54 -42 H60',{fill:'none',stroke:'#b9b09a',strokeWidth:2}),RR(-46,-26,92,42,3,'#f0e6c8',line(INK,2)),T('MANUAL',0,-6,17,'#a3241d'),T('1 of 9',0,10,12,'#26343b'),RR(50,-30,24,12,2,'#e8b63f',line(INK,2)),RR(50,-6,24,12,2,'#e8543f',line(INK,2)),RR(50,18,24,12,2,'#5fbf6c',line(INK,2))]);
export const note=()=>fx([RR(-26,-34,52,68,2,'#fbf6ea',line(INK,2)),D('M-26 -11 H26 M-26 12 H26',{fill:'none',stroke:'#d8cfb6',strokeWidth:2}),D('M-18 -22 H14 M-18 -2 H18 M-18 20 H6',{fill:'none',stroke:'#5b6a72',strokeWidth:3})]);
export const hoseCoil=()=>fx([...[46,34,22].map(r=>C(0,0,r,'none',{stroke:INK,strokeWidth:13})),...[46,34,22].map(r=>C(0,0,r,'none',{stroke:HOSE,strokeWidth:8})),D('M44 14 C70 40 60 74 84 92',{fill:'none',stroke:INK,strokeWidth:13}),D('M44 14 C70 40 60 74 84 92',{fill:'none',stroke:HOSE,strokeWidth:8}),RR(74,84,22,22,4,'#e8b63f',line(INK,2))]);
export const tune=(phase=0)=>fx([G([D('M2 10 V-34 C20 -26 24 -12 14 2',{fill:'none',stroke:INK,strokeWidth:11}),E(-7,12,13,10,INK),D('M2 10 V-34 C20 -26 24 -12 14 2',{fill:'none',stroke:'#ffe9a4',strokeWidth:5}),E(-7,12,10,7,'#ffe9a4')],{anim:{type:'steam',speed:.3,amplitude:70,phase}})]);
export const gust=()=>fx(Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return D('M190 0 C150 -14 110 12 74 0',{fill:'none',stroke:i%2?'#ffffffdd':'#bfe6f5cc',strokeWidth:8,transform:{rotate:i*30+8},anim:{type:'flicker',speed:.9,phase:i/12}})}));
// Laid exactly over the lamp when the light changes in mid-shot.
export const goLamp=()=>fx([RR(-56,-70,112,140,8,'#26343b',line()),C(0,-20,30,'#0d161c',line()),C(0,-20,22,'#67d391'),T('GO',0,50,28,'#67d391')]);
// The tomatoes, laid over the greenhouse's own and no longer standing up straight.
export const leaners=()=>fx([G([0,1,2].flatMap(i=>[RR(36+i*96,300-i*4,82,150,8,'#26343b',line()),R(42+i*96,308-i*4,70,40,'#b26fe08a'),
  G([D('M0 0 q-34 -40 -20 -74 M0 0 q26 -44 26 -80 M0 0 q-2 -50 2 -92',{fill:'none',stroke:'#4fa35c',strokeWidth:7}),C(-20,-74,13,'#5fbf6c',line(INK,2)),C(26,-80,13,'#5fbf6c',line(INK,2)),C(2,-94,14,'#e8543f',line(INK,2))],{transform:{x:62+i*96,y:440-i*4,rotate:27}})]),{transform:{x:-176,y:-440}})]); // place at 176,440
export const glint=()=>fx([[-120,-60],[130,-90],[-70,-150],[90,40],[-150,40],[20,-190]].map(([x,y],i)=>D('M0 -15 L4 -4 L15 0 L4 4 L0 15 L-4 4 L-15 0 L-4 -4Z',{fill:'#ffe98a',transform:{x,y},anim:{type:'flicker',speed:.8,phase:i/6}})));

// Halcyon from outside, turning, with a small dignified plume at one end.
export const spinner=(phase=0,speed=.055)=>fx([G([
  ...[0,1,2,3,4].map(i=>C(0,0,7+i*3,'#eaf6fbaa',{transform:{x:196+i*4-8,y:-34-i*6},anim:{type:'steam',speed:.55,amplitude:78,phase:i/5}})),
  ...[-1,1].flatMap(s=>[R(s*90-6,-120,12,240,'#8b9aa3',line(INK,2)),...[-1,1].flatMap(q=>[R(s*90-46,q*108-46,92,92,'#1d3f73',line()),D(`M${s*90-46} ${q*108-15} h92 M${s*90-46} ${q*108+15} h92 M${s*90} ${q*108-46} v92`,{fill:'none',stroke:'#5f8fd0',strokeWidth:2})])]),
  RR(-190,-30,380,60,18,V(0,-30,0,30,'#f1f4f5','#a9b7be'),line()),RR(-44,-62,88,124,14,'#c9d3d8',line()),RR(186,-34,20,26,4,'#3f9a5c',line(INK,2)),
  ...[-150,-118,70,110].map(x=>C(x,-6,9,'#ffe9a4',line(INK,2))),T('HALCYON',0,9,18,'#26343b',{maxWidth:80})
],{anim:{type:'spin',speed,phase}})]);

// The window, with the whole sky going round. `phase` puts the Earth where it is wanted.
const orbit=(n,r0,r1)=>Array.from({length:n},(_,i)=>{const f=n=>{const v=Math.sin(n)*43758.5453;return v-Math.floor(v)},a=f(i*12.9898+1)*Math.PI*2,r=r0+f(i*78.233+2)*(r1-r0);return [Math.round(Math.cos(a)*r),Math.round(Math.sin(a)*r)]});
export function rollingWindow(phase=0,speed=.125){const r=300,cy=-720;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#050a14','#0a1730')),
  G([G([...Array.from({length:6},(_,i)=>D(dots(orbit(144,260,1300).slice(i*24,i*24+24),4),{fill:i%2?'#ffffffcc':'#cfe8ff'})),
    C(0,cy,r*1.07,O(0,cy,r*1.07,'#6fc3f000','#6fc3f000','#8fd8ff66','#8fd8ff00')),C(0,cy,r,O(-r*.3,cy-r*.4,r*1.5,'#7cc7ee','#2f7fb8','#0d3357')),
    D(`M${-r*.62} ${cy-r*.3} q${r*.2} ${-r*.3} ${r*.5} ${-r*.16} q${r*.14} ${r*.2} ${-r*.06} ${r*.34} q${-r*.3} ${r*.16} ${-r*.44} ${-r*.18}Z M${r*.1} ${cy+r*.05} q${r*.3} ${-r*.14} ${r*.5} ${r*.1} q${-r*.04} ${r*.4} ${-r*.34} ${r*.42} q${-r*.22} ${-r*.2} ${-r*.16} ${-r*.52}Z`,{fill:'#5fa36a'}),
    D(`M${-r*.7} ${cy+r*.1} q${r*.4} ${-r*.12} ${r*.72} ${r*.06} M${-r*.2} ${cy-r*.6} q${r*.3} ${-r*.08} ${r*.66} ${r*.1} M${-r*.3} ${cy+r*.62} q${r*.3} ${-r*.08} ${r*.6} ${r*.02}`,{fill:'none',stroke:'#ffffffaa',strokeWidth:11})
  ],{anim:{type:'spin',speed,phase}})],{transform:{x:640,y:1000,scaleX:-1}}),
  D('M-20 -20 H1300 V740 H-20Z',{fill:'none',stroke:'#59686f',strokeWidth:64}),D('M-20 -20 H1300 V740 H-20Z',{fill:'none',stroke:'#8b9aa3',strokeWidth:40}),
  ...[[330,0,410,150],[950,0,870,150],[0,330,240,330],[1280,330,1040,330]].flatMap(([a,b,c,d])=>[D(`M${a} ${b} L${c} ${d}`,{fill:'none',stroke:'#59686f',strokeWidth:44}),D(`M${a} ${b} L${c} ${d}`,{fill:'none',stroke:'#8b9aa3',strokeWidth:28})]),
  RR(240,140,800,460,40,'none',{stroke:'#59686f',strokeWidth:36}),RR(240,140,800,460,40,'none',{stroke:'#a9b7be',strokeWidth:22}),
  D(dots([[300,136],[500,136],[776,136],[976,136],[236,250],[236,430],[1036,250],[1036,430]],8),{fill:'#4a5b66'}),
  R(0,0,1280,720,O(640,380,860,'#7cc7ee10','#00000000','#02060c90'))
]);}
// The supply capsule's little light, still on.
export const beacon=()=>fx([C(0,0,26,O(0,0,26,'#ff6a55cc','#ff6a5500'),{anim:{type:'blink',speed:.8}}),C(0,0,6,'#ff6a55',{...line(INK,2),anim:{type:'blink',speed:.8}})]);
export const speck=()=>fx([C(0,0,2,'#0a173001')]);
