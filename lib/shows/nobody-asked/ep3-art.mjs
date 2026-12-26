// Artwork for NOBODY ASKED, episode three: "The Guest".
import {draw,art,fx} from '../kit.mjs';
import {insert} from '../../substandard-art.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;
const none=(d,stroke,strokeWidth)=>D(d,{fill:'none',stroke,strokeWidth});
const vignette=R(0,0,1280,720,O(640,330,820,'#00000000','#00000000','#0c0612b8'));
const table=(a='#5c4022',b='#2c1c12')=>[R(0,0,1280,720,V(0,0,0,720,a,b)),none('M0 120 H1280 M0 270 H1280 M0 430 H1280 M0 600 H1280','#00000030',4)];

// ---- full-screen inserts ----
export const book=()=>art(1280,720,[...table('#7a5b40','#33231a'),
  G([RR(-196,-262,400,540,6,'#d9cfb8',line(INK,5)),RR(-206,-272,400,540,6,V(0,-272,0,268,'#2c5a66','#173640'),line(INK,5)),R(-206,-272,26,540,'#0f2730'),
    T('BY YOURSELF',4,-184,52,'#f7f2e6',{maxWidth:330}),R(-140,-158,290,4,'#e8b63f'),
    // One chair in a great deal of room
    E(6,96,96,14,'#0f273088'),none('M-22 92 V24 H34 V92 M-22 28 V-44','#f0e6c8',9),
    T('DR. GORDON PELL',4,176,31,'#e8b63f',{maxWidth:320}),T('Nine million copies.',4,214,20,'#f7f2e6'),T('Sold separately.',4,240,20,'#f7f2e6')],{transform:{x:640,y:330,rotate:-3}}),vignette]);

const mailFrame=rows=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#3b2a4a','#1a1224')),RR(230,70,820,470,14,'#f7f2f6',line(INK,6)),RR(230,70,820,58,14,'#ff7ab8'),R(230,110,820,18,'#ff7ab8'),T('New message',262,109,26,'#ffffff',{align:'left'}),C(1010,99,11,'#ffffff'),...rows,R(0,0,1280,720,O(640,330,860,'#00000000','#00000000','#0c061299'))]);
export const mailPick=()=>mailFrame([T('To:',268,186,30,'#5b6a72',{align:'left'}),T('gord',322,186,32,INK,{align:'left'}),R(392,160,3,34,INK,{anim:{type:'blink',speed:1}}),R(262,206,756,3,'#c9bcc8'),
  RR(300,220,620,172,8,'#ffffff',line('#8b7f8c',3)),R(303,223,614,82,'#ffd3e7'),C(346,264,24,'#4aa3ea',line(INK,2)),T('G',346,274,26,'#ffffff'),T('Gord (washers)',388,274,32,INK,{align:'left'}),C(346,348,24,'#2c5a66',line(INK,2)),T('P',346,358,26,'#ffffff'),T('Dr. Gordon Pell',388,358,32,INK,{align:'left'})]);
export const mailSent=()=>mailFrame([T('To:',268,186,30,'#5b6a72',{align:'left'}),RR(320,152,268,46,23,'#ffd3e7',line('#c8407f',2)),T('Gord (washers)',454,184,28,INK,{maxWidth:240}),R(262,212,756,3,'#c9bcc8'),
  T('Please help. It is getting worse.',268,270,32,INK,{align:'left'}),T('Can you come on Tuesday? Bring',268,318,32,INK,{align:'left'}),T('whatever you normally bring.',268,366,32,INK,{align:'left'}),T('Matthew and Kyle',268,426,28,'#5b6a72',{align:'left'}),
  RR(830,456,184,56,28,'#ff7ab8',line(INK,3)),T('SENT',922,494,28,'#ffffff')]);
export const cursor=()=>fx([D('M-12 -26 L-12 20 L-1 10 L7 28 L16 24 L8 7 L23 6Z',{fill:'#ffffff',...line(INK,4)})]);

export const live=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#a9c0bc','#4c625f')),RR(420,-40,440,800,44,'#120d18',line('#3b3144',8)),RR(440,-20,400,760,28,'#f3eee4'),
  RR(440,70,400,226,0,V(0,70,0,296,'#3a2c22','#120c08')),E(640,276,170,26,'#c89a3c44'),
  // The perfect studio: two empty leather chairs and a lamp
  ...[-1,1].map(s=>G([RR(-44,-86,88,86,16,'#8a5a3a',line(INK,3)),RR(-54,-40,108,42,12,'#a8703f',line(INK,3))],{transform:{x:640+s*92,y:272}})),none('M640 272 V130','#c9a24a',5),D('M612 140 L668 140 L654 102 L626 102Z',{fill:'#ffe9a4',...line(INK,2)}),
  RR(458,86,96,34,6,'#e0362c'),T('LIVE',506,111,24,'#ffffff'),T('STERLING CONVERSATIONS',640,346,30,INK,{maxWidth:370}),T('Tonight, on loneliness:',640,396,24,'#5b6a72'),T('Dr. Gordon Pell',640,440,40,'#a3241d',{maxWidth:370}),T('214,906 listening',640,492,24,'#5b6a72'),vignette]);

export const invoice=()=>art(1280,720,[...table('#8b9aa3','#3d4a52'),G([RR(-286,-240,590,500,4,'#ffc9dc',line(INK,4)),RR(-302,-256,590,500,4,'#fdfaf2',line(INK,4)),T('GORD & SON',-8,-190,48,'#2f7fc0'),T('Plumbing. Customer copy.',-8,-154,22,'#5b6a72'),R(-262,-134,510,3,INK),
  ...[['Call-out','30.00'],['Number Four, levelled','12.00'],['Talking','no charge']].flatMap(([a,b],i)=>[T(a,-256,-76+i*62,33,INK,{align:'left'}),T(b,242,-76+i*62,33,i===2?'#a3241d':INK,{align:'right'})]),R(-262,84,510,3,INK),T('See you Tuesday.  G.',-8,150,36,'#22407a',{font:'serif'})],{transform:{x:640,y:318,rotate:-2}}),vignette]);

export const contract=()=>art(1280,720,[...table(),G([RR(-262,-300,524,680,4,'#fbf6ea',line(INK,4)),R(-262,-300,524,14,'#c89a3c'),T('STERLING CONVERSATIONS',0,-240,31,INK,{maxWidth:460}),T('Contract for ONE co-host',0,-198,25,'#5b6a72'),R(-216,-176,432,3,'#c89a3c'),
  ...[['Salary:','yes'],['Chair:','leather'],['Walls:','not egg boxes'],['Window:','one']].flatMap(([a,b],i)=>[T(a,-210,-122+i*50,30,'#5b6a72',{align:'left'}),T(b,-50,-122+i*50,30,INK,{align:'left'})]),
  T('Name:',-210,122,34,INK,{align:'left'}),R(-100,126,310,4,INK),T('(whichever)',55,160,22,'#a3241d')],{transform:{x:640,y:336,rotate:2}}),vignette]);

// ---- the drum, for the last shot ----
const suds=[[-150,60,30],[-96,112,24],[-20,140,34],[70,124,26],[140,72,32],[-180,10,18],[180,16,20],[20,96,18]];
const paper=[G([RR(-86,-108,172,216,3,'#fbf6ea',line(INK,4)),R(-86,-108,172,9,'#c89a3c'),T('STERLING',0,-68,26,INK),T('CONVERSATIONS',0,-44,18,INK,{maxWidth:140}),none('M-62 -20 H60 M-62 0 H40 M-62 20 H52','#a39a88',5),T('Name:',-62,72,18,INK,{align:'left'}),R(-12,72,74,3,INK)],{transform:{x:14,y:-12,rotate:-14}})];
const load=[D('M-214 60 C-150 0 -90 60 -30 40 C40 10 110 70 214 50 C190 170 80 224 0 224 C-80 224 -190 170 -214 60Z',{fill:'#5eb7e6',...line(INK,4)}),D('M-190 110 C-120 70 -60 130 10 104 C80 80 130 130 192 108 C160 190 70 222 0 222 C-70 222 -160 190 -190 110Z',{fill:'#f4ecd8',...line(INK,4)}),D('M96 34 L150 52 L132 118 L176 142 L156 170 L92 134Z',{fill:'#e8543f',...line(INK,4)})];
export const drumRoom=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#f3f6f7','#aebbc2')),RR(60,16,1160,92,12,'#c9d3d8',line(INK,5)),C(140,62,28,'#4a5b66',line(INK,3)),C(228,62,28,'#e8543f',line(INK,3)),R(226,38,4,22,'#ffffff'),RR(900,34,270,56,6,'#1f2b34'),T('SPIN CYCLE',1035,73,32,'#ff8fc6'),R(0,120,1280,5,'#8b9aa3'),
  C(640,392,278,'#8b9aa3',line(INK,7)),C(640,392,232,O(640,392,232,'#33444e','#18232a'),line(INK,5)),...Array.from({length:22},(_,i)=>C(Math.round(640+Math.cos(i*.8)*(80+i*6)),Math.round(392+Math.sin(i*.8)*(80+i*6)),6,'#0e171c')),R(0,0,1280,720,O(640,380,820,'#00000000','#00000000','#0a121a90'))]);
export const drumLoad=()=>fx([...load.slice(0,1),...paper,...load.slice(1)]);
export const drumSpin=()=>fx([C(0,0,226,'#3f7f9c'),G([...load.slice(0,1),...paper,...load.slice(1)],{transform:{x:0,y:0},anim:{type:'spin',speed:.42}}),...suds.map(([x,y,r],i)=>C(0,0,r,'#ffffffbb',{stroke:'#ffffff',strokeWidth:2,transform:{x,y:y+40},anim:{type:'float',speed:.8+(i%3)*.2,amplitude:9,phase:i/8}}))]);
// Hinged on the left: width 1 is shut, 0 is edge-on.
export const drumDoor=k=>{
  const at=items=>fx([G(items,{transform:{x:0,y:-312}})]);   // anchored on the floor, so its shadow stays there
  if(k>.9)return at([C(0,0,226,'#bfe6f526'),C(0,0,256,'none',{stroke:INK,strokeWidth:64}),C(0,0,256,'none',{stroke:'#dfe7ea',strokeWidth:52}),none('M-168 -96 C-130 -156 -70 -184 -6 -188','#ffffffaa',13),RR(228,-36,46,72,10,'#c9d3d8',line(INK,4))]);
  const hinge=-286,rx=Math.max(16,Math.abs(k)*286),cx=k>=0?hinge+rx:hinge-rx;return at([E(cx,0,rx,286,'#dfe7ea',line(INK,6)),E(cx,0,rx*.8,232,'#8fbccd',line(INK,4))]);
};

// ---- props (held ones have their origin at the hand) ----
export const toolbox=()=>fx([none('M-30 24 V0 H30 V24',INK,13),none('M-30 24 V0 H30 V24','#c9d3d8',7),RR(-66,20,132,26,5,'#ff7a4a',line()),RR(-62,44,124,48,5,V(0,44,0,92,'#e8543f','#a3301d'),line()),RR(-12,38,24,16,3,'#e8b63f',line(INK,2)),T('GORD & SON',0,78,16,'#fff1e0',{maxWidth:108})]);
export const wrench=()=>fx([G([RR(-8,-10,16,92,6,'#e8543f',line()),D('M-9 -8 L-9 -44 L-26 -44 L-26 -74 L18 -74 L18 -60 L-4 -58 L-4 -46 L18 -44 L18 -30 L9 -26 L9 -8Z',{fill:'#c9d3d8',...line()})],{transform:{rotate:16}})]);
export const cue=(rows,w=236,h=150)=>fx([RR(-w/2,-h,w,h,5,'#fdfaf2',line()),RR(-w/2,-h,w,12,5,'#ff7ab8'),...rows.map(([text,size,y])=>T(text,0,y-h,size,INK,{maxWidth:w-20}))]);
export const van=()=>fx([E(0,6,320,16,'#0a081288'),D('M-300 -40 V-226 C-300 -244 -290 -250 -274 -250 H150 C196 -250 226 -188 246 -146 L294 -124 C306 -116 308 -96 308 -40Z',{fill:V(0,-250,0,-40,'#f4f0e4','#c9c2b0'),...line(INK,4)}),D('M138 -224 C172 -218 196 -176 208 -146 H138Z',{fill:'#5d86a3',...line()}),R(-300,-72,606,16,'#2f7fc0'),
  T('GORD & SON',-92,-160,58,'#2f7fc0',{maxWidth:370}),T('PLUMBING, MOSTLY',-92,-120,25,'#a3241d',{maxWidth:340}),none('M122 -236 V-60','#8d8778',3),RR(286,-104,24,22,4,'#ffe9a4',line(INK,2)),...[-190,196].flatMap(x=>[C(x,-34,43,'#231c2c',line(INK,4)),C(x,-34,20,'#c9d3d8',line(INK,3))])]);
export const sheet=()=>fx([G([RR(-39,-104,78,104,2,'#fbf6ea',line()),R(-39,-104,78,6,'#c89a3c'),T('STERLING',0,-84,12,INK),T('CONVERSATIONS',0,-73,8,INK,{maxWidth:66}),none('M-28 -60 H28 M-28 -51 H16 M-28 -42 H24','#a39a88',3),T('Name:',-28,-18,10,INK,{align:'left'}),R(2,-18,28,2,INK)],{transform:{rotate:-3}})]);
export const pen=()=>fx([G([RR(-4,-54,8,46,3,'#c89a3c',line(INK,2)),D('M-4 -8 L0 2 L4 -8Z',{fill:'#1f2b34',...line(INK,2)}),RR(-5,-60,10,12,3,'#1f2b34')],{transform:{rotate:0}})]);
export const penFlat=()=>fx([RR(-26,-8,46,8,3,'#c89a3c',line(INK,2)),D('M20 -8 L31 -4 L20 0Z',{fill:'#1f2b34',...line(INK,2)}),RR(-32,-9,12,10,3,'#1f2b34')]);
// Moonlight and one lamp left on: laid over a whole set, brightest at the desk top.
export const lampOnly=()=>fx([R(-700,-764,1400,840,O(0,-214,660,'#ffcf8a12','#1a0f3a90','#080516e0'))]);
// Something off-camera to look at.
export const mark=()=>fx([C(0,0,1,'#00000000')]);
// The same set, seen from closer: magnified about a point for medium shots.
export const near=(set,x,y=300,k=1.7)=>art(1280,720,[G(set.items,{transform:insert({x,y},k)})]);
export const sticker=()=>fx([RR(-15,-30,30,30,4,'#ffd76a',line(INK,2)),T('4',0,-6,24,INK)]);
