// HEX AND HOMEWORK: an evening class for grown-ups who have only just found out they are witches.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

export const cast={
  t:{name:'Prof. Ambrose',emotion:'deadpan',rig:rig('0606_athletic_goth')},
  j:{name:'Joy',emotion:'exhausted',rig:rig('0756_broad_loungewear')},
  g:{name:'Gus',emotion:'warm',rig:rig('1818_plussize_studio_artist')},
  m:{name:'Marta',emotion:'confident',rig:rig('1802_plussize_military_surplus')},
  c:{name:'Mrs. Crabbe',emotion:'deadpan',rig:rig('1554_average_military_surplus')}
};
export const show=defineShow({slug:'hex-and-homework',title:'HEX AND HOMEWORK',cast,accent:'#8ff0b4'});
export const poster={synopsis:'Three grown-up beginners join a night class in witchcraft, where spells run only on the truth and every fib becomes a frog.',genres:['Comedy','Fantasy','Sitcom'],at:190,x:640,tagline:'Say something true. Or get a frog.'};

const shade=(a='#07031499')=>R(0,0,1280,720,O(640,320,840,'#00000000','#00000000',a));
const glow=(x,y,r,c='#ffc46a')=>E(x,y,r,r,O(x,y,r,c+'66',c+'22',c+'00'));
const stars=(n,x0,y0,w,h)=>{const at=Array.from({length:n},(_,i)=>[x0+(i*433)%w,y0+(i*277)%h]);return G(Array.from({length:Math.ceil(n/24)},(_,i)=>D(dots(at.slice(i*24,i*24+24),3),{fill:'#f6eed8aa'})));};
const moon=(x,y,r)=>[glow(x,y,r*2.6,'#cfe0ff'),C(x,y,r,'#f6eed8',line(INK,3)),C(x+r*.45,y-r*.25,r*.85,'#2b2462')];
const arch=(x,y,w,h)=>[D(`M${x} ${y+h} V${y+w/2} C${x} ${y-w/6} ${x+w} ${y-w/6} ${x+w} ${y+w/2} V${y+h}Z`,{fill:V(0,y,0,y+h,'#161245','#3c2f74'),stroke:'#8a5530',strokeWidth:14}),stars(14,x+14,y+40,w-30,h-60),D(`M${x+w/2} ${y+10} V${y+h} M${x} ${y+h*.55} H${x+w}`,{fill:'none',stroke:'#8a5530',strokeWidth:7})];
// A bunch of drying herbs hung from the rail at x.
const herbs=(x,c)=>G([D('M0 0 V26',{fill:'none',stroke:'#d8b77a',strokeWidth:4}),D('M0 20 C-34 44 -30 90 -14 108 C-8 80 -4 60 0 40 C4 70 10 92 22 104 C36 78 30 42 0 20Z',{fill:c,stroke:INK,strokeWidth:3}),RR(-9,20,18,10,3,'#a3485a')],{transform:{x,y:44},anim:{type:'sway',speed:.15,amplitude:2,phase:x/900}});

// Room 4B: a borrowed classroom. The board is on the left, the moon window in the middle.
export function classroom(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#5b3569','#3a2150')),
  ...Array.from({length:16},(_,i)=>R(i*84+20,44,3,440,'#ffffff0f')),
  R(0,30,1280,14,'#8a5530',line(INK,3)),
  RR(40,62,380,246,10,'#8a5530',line()),RR(54,76,352,218,4,'#1f4a42',line()),
  T('ROOM 4B',230,114,30,'#e9f3df'),T('Beginners',230,150,24,'#e9f3df'),D('M120 166 H340',{fill:'none',stroke:'#e9f3df88',strokeWidth:3}),
  T('1. Mean it.',230,206,24,'#ffe08a'),T('2. Say it.',230,242,24,'#ffe08a'),T('3. No fibs.',230,278,24,'#ffe08a'),
  ...arch(520,80,230,300),...moon(694,150,30),
  herbs(462,'#7fa86a'),herbs(806,'#b58ac4'),herbs(866,'#7fa86a'),
  // Clock
  C(852,206,42,'#f6eed8',line()),D('M852 206 H822 M852 206 V178',{fill:'none',stroke:INK,strokeWidth:5}),
  // Shelves of jars
  RR(940,96,300,300,8,'#4a2b3c',line()),...[180,278,376].map(y=>R(948,y,284,11,'#8a5530')),
  ...[0,1,2,3,4].flatMap(i=>[0,1,2].map(k=>{const x=962+i*54,h=44+((i+k)%3)*10,y=180+k*98-h;return G([RR(x,y,36,h,8,['#6fc3a0','#e8a04c','#a98be0','#d9677a','#6aa7d9'][(i+2*k)%5],line()),R(x+6,y-7,24,9,'#d8b77a',line(INK,2))])})),
  R(0,484,1280,116,'#43233a',line()),...Array.from({length:11},(_,i)=>RR(i*120+14,498,94,86,6,'#532e48')),
  R(0,600,1280,120,'#7a4b32'),R(0,596,1280,6,INK),...Array.from({length:12},(_,i)=>R(i*112+30,604,4,116,'#5c3624')),
  glow(640,330,330),shade()
]);}
// Outside Rowan Street College after dark: one window still lit.
export function outside(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#0e0b33','#43306e')),stars(70,0,0,1280,280),...moon(1120,120,44),
  RR(120,150,900,470,6,'#6d3440',line()),P([[96,156],[570,40],[1044,156]],'#2a1b3f',line()),
  ...Array.from({length:14},(_,i)=>R(120,180+i*32,900,3,'#00000022')),
  ...[170,310,750,890].map(x=>RR(x,230,92,120,6,'#1d1a44',line('#d8b77a',6))),...[170,890].map(x=>RR(x,420,92,120,6,'#1d1a44',line('#d8b77a',6))),
  glow(354,480,120),RR(310,420,92,120,6,'#ffd27a',line('#d8b77a',6)),D('M356 420 V540 M310 480 H402',{fill:'none',stroke:'#8a5530',strokeWidth:5}),
  RR(500,330,300,290,8,'#2a1b3f',line('#d8b77a',7)),RR(526,356,248,264,4,'#4f7a63',line()),D('M650 356 V620',{fill:'none',stroke:INK,strokeWidth:5}),C(630,490,10,'#e8c257',line(INK,2)),C(670,490,10,'#e8c257',line(INK,2)),
  RR(440,230,420,70,10,'#f6eed8',line()),T('ROWAN STREET COLLEGE',650,262,28,'#3a2150',{maxWidth:390}),T('EVENING CLASSES',650,289,19,'#a3485a'),
  R(0,620,1280,100,'#2b2745'),R(0,616,1280,6,INK),shade()
]);}
// The caretaker's cupboard, for talking to the camera.
export function cupboard(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#3f5f68','#233740')),
  ...[190,360].flatMap(y=>[R(0,y,1280,15,'#8a5530',line()),...[40,170,300,920,1050,1180].map((x,i)=>RR(x,y-86,70,86,12,['#6fc3a0','#e8a04c','#a98be0'][(i+(y>200?1:0))%3],line()))]),
  D('M400 720 L440 130',{fill:'none',stroke:'#d8b77a',strokeWidth:13}),D('M416 140 C410 90 482 90 474 146 C460 190 422 184 416 140Z',{fill:'#e9e2d0',...line()}),
  RR(760,440,240,110,8,'#f6eed8',line()),T('FROG RETURNS',880,486,28,'#2f6b4a',{maxWidth:230}),T('(pond, Tuesdays)',880,524,22,'#3a2150',{maxWidth:230}),
  glow(640,250,380),shade()
]);}
export function title(episode){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#140f3d','#3a2150')),stars(100,0,0,1280,720),
  RR(140,90,1000,500,26,'#8a5530',line(INK,6)),RR(166,116,948,448,10,'#1f4a42',line()),
  T('HEX',646,286,150,'#0b2621'),T('HEX',640,280,150,'#8ff0b4'),T('and',640,338,48,'#e9f3df'),T('HOMEWORK',646,446,112,'#0b2621',{maxWidth:880}),T('HOMEWORK',640,440,112,'#ffe08a',{maxWidth:880}),
  D('M340 470 H940',{fill:'none',stroke:'#e9f3df88',strokeWidth:4}),T(episode,640,526,32,'#e9f3df',{maxWidth:880})
]);}
// Chalkboard insert. rows: [text, size, color].
export function board(rows){let y=130;return art(1280,720,[
  R(0,0,1280,720,'#43233a'),RR(150,70,980,480,14,'#8a5530',line(INK,6)),RR(174,94,932,432,6,'#1f4a42',line()),
  ...rows.map(([t,size,color='#e9f3df'])=>{y+=size*1.55;return T(t,640,Math.round(y),size,color,{maxWidth:860})}),
  shade()
]);}
// The class register.
export function register(rows){let y=92;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#5c3624','#32190f')),RR(280,60,720,490,8,'#f6eed8',line(INK,6)),
  ...Array.from({length:6},(_,i)=>R(310,190+i*62,660,2,'#8fb0c8')),R(372,70,3,470,'#d9677a88'),
  ...rows.map(([t,size,color='#26343b'])=>{y+=62;return T(t,650,y,size,color,{maxWidth:540})}),
  shade()
]);}
// A tabletop seen close, for candle and frog inserts.
export function tabletop(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#2b1a45','#4a2a58')),...arch(960,40,210,330),herbs(190,'#7fa86a'),herbs(300,'#b58ac4'),
  R(0,480,1280,240,V(0,480,0,720,'#a8703f','#6b4228'),line()),R(0,520,1280,4,'#6b4228'),shade()
]);}

// ---- props ----
export const desk=()=>art(700,210,[RR(30,24,26,186,5,'#5c3624',line()),RR(644,24,26,186,5,'#5c3624',line()),RR(40,34,620,92,6,'#7a4b32',line()),...[0,1,2].map(i=>RR(70+i*195,48,170,62,8,'#8a5530',line('#5c3624',3))),RR(4,4,692,32,8,'#b57a45',line())]);
const wax=[RR(16,52,28,52,6,'#f6eed8',line()),D('M22 56 C24 72 30 60 32 66',{fill:'none',stroke:'#d8cfb4',strokeWidth:4}),E(30,104,27,7,'#c9a24a',line()),D('M30 52 V42',{fill:'none',stroke:INK,strokeWidth:4})];
export const candle=()=>art(60,112,wax);
export const flame=(s=1)=>fx([G([glow(0,-22,86),D('M0 -52 C-20 -26 -18 -2 0 2 C18 -2 20 -26 0 -52Z',{fill:'#ffb03a',...line(INK,2)}),D('M0 -32 C-9 -18 -8 -4 0 -2 C8 -4 9 -18 0 -32Z',{fill:'#fff3b0'})],{transform:{x:0,y:0,scale:s},anim:{type:'sway',speed:.9,amplitude:4}})]);
export const bigFlame=()=>fx([glow(0,-70,240),G([D('M0 -170 C-72 -88 -56 -6 0 4 C56 -6 72 -88 0 -170Z',{fill:'#ff9d2e',...line()}),D('M0 -108 C-34 -60 -30 -8 0 -4 C30 -8 34 -60 0 -108Z',{fill:'#fff3b0'})],{anim:{type:'sway',speed:.6,amplitude:3}})]);
export const frog=({specs=false}={})=>art(96,66,[
  E(18,54,18,10,'#3f9a6a',line()),E(78,54,18,10,'#3f9a6a',line()),E(48,42,34,23,'#57c08a',line()),E(48,50,20,13,'#d9f2b4'),
  C(30,18,13,'#57c08a',line()),C(66,18,13,'#57c08a',line()),C(30,18,6,'#ffffff'),C(66,18,6,'#ffffff'),C(31,19,3,INK),C(65,19,3,INK),
  D('M32 36 C42 46 54 46 64 36',{fill:'none',stroke:INK,strokeWidth:3}),
  ...(specs?[C(30,18,13,'none',{stroke:'#c23b33',strokeWidth:3}),C(66,18,13,'none',{stroke:'#c23b33',strokeWidth:3}),D('M43 16 H53',{fill:'none',stroke:'#c23b33',strokeWidth:3})]:[])
]);
export const poof=()=>fx([...[[-34,-20,26],[0,-44,32],[34,-22,26],[-12,-8,24],[18,-6,24]].map(([x,y,r])=>C(x,y,r,'#d9f2b4dd',line('#3f9a6a',3))),T('ribbit',0,-84,26,'#8ff0b4')]);
export const glasses=()=>art(62,24,[C(17,12,10,'#bfe4f066',line('#c23b33',4)),C(45,12,10,'#bfe4f066',line('#c23b33',4)),D('M27 10 H35 M7 10 L1 6 M55 10 L61 6',{fill:'none',stroke:'#c23b33',strokeWidth:4})]);
export const textbook=()=>fx([RR(-34,-46,68,88,5,'#6a3f8f',line()),R(-34,-46,11,88,'#47285f'),...[0,1,2,3,4,5].map(i=>R(34,-38+i*13,13,8,['#ffe08a','#8ff0b4','#d9677a','#6aa7d9'][i%4],line(INK,2))),T('WITCH',6,-12,13,'#ffe08a',{maxWidth:50}),T('101',6,8,15,'#ffe08a')]);
export const mop=()=>fx([D('M0 -190 L14 90',{fill:'none',stroke:'#d8b77a',strokeWidth:11}),D('M-20 92 C-12 66 40 66 46 96 C38 122 -14 122 -20 92Z',{fill:'#e9e2d0',...line()})]);
export const pen=()=>fx([D('M-18 22 L18 -26',{fill:'none',stroke:'#2f5fa0',strokeWidth:10}),C(-20,26,4,INK)]);
export const snooze=()=>fx([G([T('z',0,0,30,'#cfe0ff'),T('z',22,-28,40,'#cfe0ff'),T('Z',52,-64,52,'#cfe0ff')],{anim:{type:'float',speed:.35,amplitude:9}})]);
export const motes=()=>fx([G(Array.from({length:18},(_,i)=>C((i*137)%620-310,(i*89)%300-260,3+i%4,['#ffe08a','#8ff0b4','#fff3b0'][i%3])),{anim:{type:'float',speed:.22,amplitude:16}})]);
