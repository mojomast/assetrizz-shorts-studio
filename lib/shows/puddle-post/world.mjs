// PUDDLE POST: a preschool post round in paper-bright colours.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,line}=draw;
const INK='#2b3a5c';
const L=(w=4,stroke=INK)=>line(stroke,w);

export const cast={
  p:{name:'Pip',emotion:'excited',rig:rig('0221_petite_postal')},
  m:{name:'Mo',emotion:'warm',rig:rig('1322_plussize_cottagecore')},
  b:{name:'Beep',emotion:'warm',rig:rig('2051_petite_robot_toy_windup')},
  t:{name:'Tweet',emotion:'excited',rig:rig('2325_petite_beastfolk_birdfolk')},
  w:{name:'Bramble',emotion:'shy',rig:rig('2393_broad_beastfolk_wolffolk')}
};
export const show=defineShow({slug:'puddle-post',title:'PUDDLE POST',cast,accent:'#ffd43b'});
export const poster={synopsis:"It is Pip's first day as a letter carrier, and the wind has other plans. Find the shapes and help deliver the post.",genres:['Preschool','Family'],at:65.67,x:640,tagline:'Find the shape, and then you know!'};

const RED='#ff5d5d',BLUE='#3d8bff',YELLOW='#ffd43b';
const cloud=(x,y,s=1,speed=.06)=>G([E(0,0,70,30,'#ffffff'),C(-28,-16,30,'#ffffff'),C(18,-24,40,'#ffffff'),C(50,-6,24,'#ffffff')],{transform:{x,y,scale:s},anim:{type:'float',speed,amplitude:6}});
const sky=()=>R(0,0,1280,720,V(0,0,0,600,'#7fd3ff','#d9f4ff'));
const hills=()=>[E(240,560,460,190,'#9be27a',L()),E(1000,590,520,210,'#7ed16a',L())];
const ground=(y=590)=>[R(0,y,1280,720-y,'#ffd9a0'),R(0,y,1280,10,INK),...[80,330,610,880,1120].map((x,i)=>E(x,y+60+(i%2)*40,70,12,'#f2c07e'))];
const puddle=(x,y,rx=110,ry=22)=>G([E(x,y,rx,ry,'#6ec6ff',L(3)),E(x-rx*.3,y-ry*.2,rx*.34,ry*.25,'#e6f8ff')]);
const flower=(x,y,c)=>G([D(`M${x} ${y} V${y+34}`,{fill:'none',stroke:'#3f9c4f',strokeWidth:6}),...[[0,-11],[11,0],[0,11],[-11,0]].map(([a,b])=>C(x+a,y+b,9,c,L(2))),C(x,y,7,'#fff3b0',L(2))]);
export const star=(x,y,r,fill=YELLOW,sw=4)=>P(Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,k=i%2?r*.45:r;return [Math.round(x+Math.cos(a)*k),Math.round(y+Math.sin(a)*k)];}),fill,L(sw));
const shape=(kind,x,y,r)=>kind==='circle'?C(x,y,r,RED,L(4)):kind==='square'?RR(x-r,y-r,r*2,r*2,4,BLUE,L(4)):star(x,y,r*1.25);

// ---- sets ----
export const office=()=>art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#ffe8b8','#ffd58f')),
  ...Array.from({length:11},(_,i)=>R(i*124+20,0,36,540,'#ffffff44')),
  // Round window
  C(640,200,120,'#9fe0ff',L(14,'#ff8fab')),cloud(610,215,.7),D('M640 82 V318 M522 200 H758',{fill:'none',stroke:'#ff8fab',strokeWidth:10}),
  // Pigeonholes
  RR(60,110,340,300,26,'#5fc7b8',L(5)),...Array.from({length:12},(_,i)=>{const x=115+(i%4)*76,y=170+Math.floor(i/4)*88;return C(x,y,30,'#2f8f86',L(3))}),
  ...[[115,170],[267,258],[191,346],[343,170]].map(([x,y],i)=>RR(x-22,y-6,44,28,4,['#ffffff','#ffd43b','#ff9aa2','#ffffff'][i],L(3))),
  // Door and hat hooks
  RR(1000,130,190,420,90,'#ff8fab',L(5)),C(1095,250,44,'#9fe0ff',L(5)),C(1160,380,13,'#ffd43b',L(3)),
  RR(830,120,130,54,18,'#ffffff',L()),T('POST',895,160,34,'#e8484f'),
  // Floor
  R(0,540,1280,180,'#e79d6b'),R(0,536,1280,10,INK),...Array.from({length:10},(_,i)=>R(i*140+60,548,6,172,'#cd8254'))
]);
export const lane=()=>art(1280,720,[
  sky(),cloud(200,110),cloud(720,80,1.2,.05),cloud(1120,150,.8,.08),...hills(),
  // Houses far off with their shapes
  ...[[150,'#ff9aa2','circle'],[470,'#8ec5ff','square'],[1000,'#ffe27a','star']].flatMap(([x,c,k])=>[RR(x,330,190,200,10,c,L()),P([[x-22,336],[x+95,230],[x+212,336]],'#c9656f',L()),RR(x+66,420,58,110,26,'#fff7e6',L(3)),shape(k,x+95,378,20)]),
  ...ground(540),puddle(330,660),puddle(940,625,90,18),flower(60,590,'#ff8fab'),flower(1215,600,'#b197fc'),flower(690,575,'#ff8787')
]);
function house({kind,door,wall,roof,open=false}){return art(1280,720,[
  sky(),cloud(160,100),cloud(1100,80,.8),E(100,600,380,170,'#9be27a',L()),
  RR(610,140,590,470,20,wall,L(5)),P([[570,156],[905,14],[1240,156]],roof,L(5)),
  RR(770,220,260,390,120,open?'#fff2c4':door,L(8,'#ffffff')),...(open?[E(900,560,100,30,'#f2c07e'),C(900,330,40,'#ffe27a')]:[C(990,440,16,'#ffffff',L(3))]),
  C(900,170,42,'#ffffff',L()),shape(kind,900,170,24),
  RR(645,300,90,110,40,'#9fe0ff',L(6,'#ffffff')),RR(1070,300,90,110,40,'#9fe0ff',L(6,'#ffffff')),
  ...ground(600),flower(640,575,'#b197fc'),flower(1190,575,'#ff8fab'),puddle(200,668,120,20)
]);}
export const redDoor=(o={})=>house({kind:'circle',door:RED,wall:'#ffd6d6',roof:'#d9485f',...o});
export const blueDoor=(o={})=>house({kind:'square',door:BLUE,wall:'#d3e8ff',roof:'#4263eb',...o});
export const park=()=>art(1280,720,[
  sky(),cloud(180,90),cloud(640,130,.7),...hills(),
  RR(930,250,90,370,24,'#b5794a',L(5)),D('M970 400 C900 370 870 340 840 300',{fill:'none',stroke:'#b5794a',strokeWidth:30}),
  C(860,190,130,'#4fbf67',L(5)),C(1090,200,140,'#4fbf67',L(5)),C(975,110,140,'#5fd077',L(5)),
  ...[[850,160],[1040,90],[1140,240],[930,250]].map(([x,y])=>C(x,y,14,'#ff6b6b',L(3))),
  ...ground(590),puddle(280,650,160,30),flower(60,590,'#ffd43b'),flower(720,580,'#ff8fab')
]);
export const title=sub=>art(1280,720,[
  sky(),cloud(170,130,1.3),cloud(1100,110,1.1,.09),cloud(1010,620,1.5,.05),E(300,760,560,230,'#9be27a',L()),E(1050,790,620,250,'#7ed16a',L()),
  RR(220,150,840,380,40,'#ffffff',L(10)),D('M232 166 L640 420 L1048 166',{fill:'none',stroke:'#d9e3f5',strokeWidth:10}),
  T('PUDDLE',644,296,126,'#1c3faa'),T('PUDDLE',640,290,126,'#3d8bff'),T('POST',644,426,126,'#a8323a'),T('POST',640,420,126,'#ff5d5d'),
  C(300,480,28,RED,L()),RR(618,500,44,44,4,BLUE,L()),star(985,480,36),
  RR(400,575,480,60,26,'#ffd43b',L()),T(sub,640,616,32,INK,{maxWidth:440})
]);
// Look-and-find: a big puddle and three things floating in it.
export const findIt=()=>art(1280,720,[
  R(0,0,1280,720,'#ffd9a0'),E(640,360,570,280,'#6ec6ff',L(8)),E(420,230,120,30,'#e6f8ff'),E(890,490,140,30,'#e6f8ff'),
  // Leaf, boot, letter
  G([D('M-80 0 C-40 -70 50 -60 90 0 C40 60 -40 70 -80 0Z',{fill:'#5fd077',stroke:INK,strokeWidth:5}),D('M-96 6 L60 0',{fill:'none',stroke:'#2f8f46',strokeWidth:7})],{transform:{x:340,y:390},anim:{type:'float',speed:.2,amplitude:8}}),
  G([D('M-40 -80 H20 V20 H76 C92 24 92 60 76 64 H-40Z',{fill:'#b197fc',stroke:INK,strokeWidth:5}),R(-44,-92,68,20,'#ffffff',L())],{transform:{x:640,y:320},anim:{type:'float',speed:.16,amplitude:7}}),
  G([RR(-95,-62,190,124,10,'#ffffff',L(5)),D('M-92 -58 L0 16 L92 -58',{fill:'none',stroke:INK,strokeWidth:5}),C(56,26,24,RED,L())],{transform:{x:940,y:360},anim:{type:'float',speed:.24,amplitude:8}})
]);
export const foundRing=()=>fx([C(0,0,140,'none',{stroke:'#ffd43b',strokeWidth:16}),C(0,0,158,'none',{stroke:'#ffffff',strokeWidth:6}),star(130,-120,30),star(-140,100,22)]);
export function letterCard({seal,lines=[],paper='#ffffff'}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#ff9fb8','#ffc6a8')),...[[120,110],[1170,150],[90,600],[1190,590]].map(([x,y])=>star(x,y,34,'#ffffff')),
  RR(240,100,800,450,30,paper,L(8)),...(seal?[shape(seal,640,200,44)]:[]),
  ...lines.map(([t,s,y,c=INK])=>T(t,640,y,s,c,{maxWidth:720}))
]);}
// Three envelopes side by side, to count.
export const three=()=>art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#5fc7b8','#8fe0c8')),
  ...[['circle',250],['square',640],['star',1030]].flatMap(([k,x],i)=>[RR(x-160,180,320,220,18,'#ffffff',L(6)),D(`M${x-156} 186 L${x} 300 L${x+156} 186`,{fill:'none',stroke:INK,strokeWidth:5}),shape(k,x,330,40),C(x,480,44,'#ffffff',L()),T(String(i+1),x,500,58,INK)])
]);
export const night=()=>art(1280,720,[
  R(0,0,1280,720,V(0,0,0,600,'#1b2a6b','#5b63b7')),...Array.from({length:28},(_,i)=>star((i*233+60)%1280,(i*97+30)%360,6+(i%3)*3,'#fff3b0',1)),
  C(980,160,120,O(980,160,120,'#fffbe0','#ffe680'),L(5)),C(940,140,12,'#2b3a5c'),C(1010,140,12,'#2b3a5c'),D('M945 190 C965 215 995 215 1015 190',{fill:'none',stroke:'#2b3a5c',strokeWidth:8}),
  E(200,610,460,160,'#3f7a6a',L()),E(1060,640,520,170,'#356b60',L()),R(0,590,1280,130,'#8a76a8'),R(0,590,1280,10,INK),puddle(300,655,150,26),E(300,652,34,10,'#fffbe0')
]);

// ---- props ----
const env=(kind,paper='#ffffff')=>fx([RR(-40,-27,80,54,7,paper,L(4)),D('M-37 -24 L0 6 L37 -24',{fill:'none',stroke:INK,strokeWidth:3}),shape(kind,0,8,12)]);
export const redLetter=()=>env('circle');
export const blueLetter=()=>env('square');
export const yellowLetter=()=>env('star','#fff9db');
export const moonLetter=()=>fx([RR(-40,-27,80,54,7,'#ffffff',L(4)),D('M-37 -24 L0 6 L37 -24',{fill:'none',stroke:INK,strokeWidth:3}),C(0,8,13,'#ffe680',L(3)),C(6,4,10,'#ffffff')]);
export const bag=()=>fx([D('M-30 -20 C-30 -62 30 -62 30 -20',{fill:'none',stroke:'#8a5a3c',strokeWidth:10}),RR(-46,-24,92,70,18,'#e8734a',L(4)),RR(-46,-24,92,30,14,'#c95c37',L(4)),star(0,22,16,YELLOW,3)]);
export const counter=()=>art(560,170,[RR(12,28,536,140,18,'#3d8bff',L(5)),RR(0,8,560,34,14,'#ffffff',L(5)),...[0,1,2,3,4].map(i=>C(80+i*100,104,22,['#ff5d5d','#ffd43b','#5fd077','#b197fc','#ff8fab'][i],L(3)))]);
export const postbox=()=>art(150,250,[RR(16,40,118,200,20,'#ff5d5d',L(5)),E(75,48,66,42,'#ff5d5d',L(5)),RR(38,84,74,18,8,INK),C(52,140,9,INK),C(98,140,9,INK),D('M52 172 C64 190 86 190 98 172',{fill:'none',stroke:INK,strokeWidth:6})]);
export const gust=()=>fx([D('M-190 -20 C-90 -60 20 20 90 -20 C130 -44 110 -84 80 -60',{fill:'none',stroke:'#ffffff',strokeWidth:14}),D('M-150 34 C-40 4 60 70 180 20',{fill:'none',stroke:'#ffffff',strokeWidth:11}),D('M-100 -80 C-30 -96 0 -70 50 -88',{fill:'none',stroke:'#ffffff',strokeWidth:8}),E(130,50,18,10,'#5fd077',L(2)),E(-20,70,16,9,'#ff922b',L(2))]);
export const splash=()=>fx([...[[-60,-20],[-30,-48],[10,-56],[44,-40],[66,-12]].map(([x,y])=>E(x,y,9,15,'#6ec6ff',L(3)))]);
export const hearts=()=>fx([[0,0,1],[46,-44,.7],[-44,-60,.8]].map(([x,y,s])=>G([D('M0 14 C-34 -10 -22 -36 0 -18 C22 -36 34 -10 0 14Z',{fill:'#ff6b9a',stroke:INK,strokeWidth:3})],{transform:{x,y,scale:s},anim:{type:'float',speed:.4,amplitude:6}})));
export const cupcake=()=>fx([P([[-30,0],[30,0],[22,42],[-22,42]],'#8ec5ff',L()),E(0,-4,36,22,'#ff9fc1',L()),E(0,-22,22,16,'#ff9fc1',L()),C(0,-40,9,'#ff5d5d',L(2))]);
export const snail=()=>fx([D('M-60 30 C-20 40 40 40 56 24 C62 4 50 -8 44 8 C40 24 0 20 -60 30Z',{fill:'#b7e36b',stroke:INK,strokeWidth:4}),C(-14,0,30,'#ff922b',L()),C(-14,0,16,'none',{stroke:INK,strokeWidth:4}),D('M48 2 V-22 M58 4 L68 -18',{fill:'none',stroke:INK,strokeWidth:4})]);
