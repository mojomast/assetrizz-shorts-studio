// HARD SWEEP: a two-sheet curling club in a lake town, one winter from becoming storage lockers.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,line,dots}=draw;
const INK='#1b2229';

export const cast={
  n:{name:'Nadine',emotion:'nervous',rig:rig('0740_stocky_maritime')},
  g:{name:'Gus',emotion:'excited',rig:rig('0743_average_knitwear')},
  p:{name:'Priya',emotion:'neutral',rig:rig('1176_athletic_western')},
  t:{name:'Tilly',emotion:'shy',rig:rig('0463_petite_vintage00s')},
  w:{name:'Walt',emotion:'deadpan',rig:rig('0588_stocky_knitwear')},
  c:{name:'Celeste',emotion:'confident',rig:rig('040_tall_formal')}
};
export const show=defineShow({slug:'hard-sweep',title:'HARD SWEEP',cast,accent:'#f2b134'});
export const poster={synopsis:'A school bus driver who has not thrown a last stone in nine winters has to win one curling match, or the town sells the ice.',genres:['Drama','Sports','Comedy'],at:62.23,x:640,tagline:'One stone. One town. Two sheets.'};

// Club colours: lake navy, toque mustard, barn red, old ice.
const NAVY='#14284b',GOLD='#f2b134',RED='#b8372f',ICE='#e4f1f6',BLUE='#2f6f9f',WOOD='#8b5e3c',DARK='#4f3424';
const shade=(a='#06101f90')=>R(0,0,1280,720,O(640,320,860,'#00000000','#00000000',a));
const specks=(pts,s,fill)=>Array.from({length:Math.ceil(pts.length/30)},(_,i)=>D(dots(pts.slice(i*30,i*30+30),s),{fill}));
const flakes=(n,x0,y0,w,h,s=4)=>G(specks(Array.from({length:n},(_,i)=>[x0+(i*397)%w,y0+(i*241)%h]),s,'#ffffffcc'),{anim:{type:'float',speed:.25,amplitude:6}});
const ringsSide=(x,y,s=1)=>[E(x,y,250*s,62*s,BLUE),E(x,y,180*s,45*s,ICE),E(x,y,108*s,27*s,RED),E(x,y,40*s,10*s,ICE)];
const banner=(x,a,b,fill=RED)=>G([R(x-66,66,132,8,DARK),P([[x-60,74],[x+60,74],[x+60,188],[x,166],[x-60,188]],fill,line()),T(a,x,112,22,'#fff4d6',{maxWidth:108}),T(b,x,148,30,GOLD,{maxWidth:108})]);

// The ice hall, seen from the side. Stones travel left to right toward the house.
export function rink(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#a9774c','#6b4630')),...Array.from({length:27},(_,i)=>R(i*48,0,4,470,'#00000022')),
  R(0,0,1280,42,DARK,line()),...[0,1,2,3,4].map(i=>D(`M${i*320-40} 42 L${i*320+120} 0 L${i*320+280} 42`,{fill:'none',stroke:DARK,strokeWidth:10})),
  banner(150,'DISTRICT','1978'),banner(330,'MIXED','1991',NAVY),banner(950,'BONSPIEL','2004',NAVY),
  ...[470,690].map(x=>G([RR(x,96,120,150,8,NAVY,line(DARK,9)),flakes(14,x+8,104,100,130),R(x+57,96,6,150,DARK)])),
  RR(1060,90,190,170,8,'#1f3b2c',line(DARK,9)),T('SHEET 2',1155,130,26,'#fff4d6'),T('CLOSED',1155,186,34,GOLD),T('(roof)',1155,228,22,'#fff4d6'),
  ...[560,800].map(x=>G([R(x-3,42,6,30,INK),P([[x-42,96],[x+42,96],[x+18,70],[x-18,70]],NAVY,line()),E(x,100,70,26,O(x,100,70,'#fff3c055','#fff3c000'))])),
  R(0,370,1280,70,NAVY,line()),T("PELLETIER'S BREAD  *  EAT MORE PIE",330,416,24,'#fff4d6'),T('PINCH LAKE CURLING CLUB',940,416,28,GOLD),
  R(0,440,1280,48,WOOD,line()),R(0,488,1280,232,V(0,488,0,720,'#cfe6ef',ICE)),R(0,486,1280,6,INK),
  ...ringsSide(990,612),R(250,492,6,228,'#b8372f88'),...[0,1,2,3,4,5].map(i=>D(`M${60+i*210} ${520+(i%3)*44} h90`,{fill:'none',stroke:'#ffffffcc',strokeWidth:5})),
  shade()
]);}
// Straight down onto the house. Centre of the button is (900,292).
export function sheet(){return art(1280,720,[
  R(0,0,1280,720,NAVY),R(0,40,1280,500,V(0,40,0,540,'#d8ebf3','#f3fafc'),line(INK,5)),
  C(900,292,232,BLUE),C(900,292,162,ICE),C(900,292,92,RED),C(900,292,30,ICE,line(INK,2)),
  R(0,290,1280,3,'#1b222955'),R(899,42,3,496,'#1b222955'),R(330,42,14,496,'#b8372faa'),T('HOG LINE',337,576,22,'#fff4d6'),T('BUTTON',900,576,22,'#fff4d6'),
  ...specks(Array.from({length:130},(_,i)=>[(i*211)%1270,52+(i*97)%470]),3,'#9cc3d755'),
  R(0,540,1280,8,DARK),R(0,32,1280,8,DARK)
]);}
// Outside: the quonset hall, the water tower, the lake and a great deal of snow.
export function town({evening=false}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,520,...(evening?['#141c44','#7a4a78']:['#5e7fae','#f3c7a0']))),
  E(200,540,520,120,'#dbe9f1'),R(0,470,1280,50,'#7fa6c4'),E(1120,560,520,130,'#eef6fa'),
  ...Array.from({length:12},(_,i)=>{const x=20+i*46+(i>6?640:0),h=80+(i*37)%70;return P([[x,480],[x+30,480-h],[x+60,480]],'#1f4a45',line(INK,2))}),
  R(1040,170,10,300,INK),R(1130,170,10,300,INK),D('M1045 420 L1135 260 M1135 420 L1045 260',{fill:'none',stroke:INK,strokeWidth:5}),
  RR(1000,90,180,110,50,'#c9d3d8',line()),T('PINCH',1090,138,32,NAVY),T('LAKE',1090,176,32,NAVY),
  D('M250 600 V380 C250 150 850 150 850 380 V600 Z',{fill:'#8c9aa8',...line()}),...[310,390,470,630,710,790].map(x=>D(`M${x} 600 V290`,{fill:'none',stroke:'#6d7b8a',strokeWidth:6})),
  D('M262 368 C280 170 820 170 838 368 C700 250 400 250 262 368Z',{fill:'#f4fafc',...line()}),
  RR(350,330,400,82,10,NAVY,line(GOLD,6)),T('CURLING CLUB',550,385,46,'#fff4d6',{maxWidth:370}),
  RR(490,440,120,160,6,RED,line()),C(592,522,7,GOLD),...[320,680].map(x=>RR(x,450,90,80,6,'#ffd98a',line())),
  R(0,590,1280,130,V(0,590,0,720,'#f4fafc','#bcd4e2')),
  flakes(70,0,0,1280,560,5),shade()
]);}
// The warm room: stove, trophy case, coffee urn, window on the ice.
export function warmroom(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#2f5a52','#1d3833')),R(0,430,1280,170,WOOD,line()),...Array.from({length:22},(_,i)=>R(i*60+16,436,4,158,DARK)),R(0,600,1280,120,'#5a2f2c'),R(0,596,1280,6,INK),
  RR(430,90,420,230,10,ICE,line(DARK,14)),...ringsSide(640,268,.7),R(437,97,406,70,NAVY),R(636,90,8,230,DARK),R(430,200,420,8,DARK),
  RR(70,110,250,290,8,DARK,line()),...[190,290,390].map(y=>R(80,y-8,230,8,'#c08a5a')),...[0,1,2].flatMap(j=>[0,1,2].map(i=>{const x=118+i*78,y=182+j*100;return G([D(`M${x-22} ${y-48} h44 C${x+20} ${y-20} ${x+6} ${y-16} ${x} ${y-14} C${x-6} ${y-16} ${x-20} ${y-20} ${x-22} ${y-48}Z`,{fill:(i+j)%3?GOLD:'#c9d3d8',...line(INK,2)}),R(x-4,y-14,8,10,GOLD),R(x-16,y-6,32,6,'#c9d3d8')])})),
  R(1090,0,34,400,INK),RR(1030,380,160,210,30,'#2a2f35',line()),RR(1064,430,92,86,12,'#ff8a3a',{...line(),anim:{type:'flicker',speed:.7}}),E(1110,475,150,130,O(1110,475,150,'#ffb06055','#ffb06000')),R(1046,590,16,22,INK),R(1160,590,16,22,INK),
  RR(905,120,140,160,6,'#f6eed8',line()),T('DRAW',975,156,24,RED),...[0,1,2,3].map(i=>R(920,178+i*22,110,4,'#8a9aa5')),
  shade()
]);}
export function bakery(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#f0d29a','#c9925c')),R(0,0,1280,90,RED,line()),...Array.from({length:16},(_,i)=>E(i*84+30,92,42,20,i%2?'#fff4d6':RED)),
  T("PELLETIER'S BREAD",640,62,46,'#fff4d6'),
  ...[220,340].flatMap(y=>[R(60,y,380,12,DARK),...[0,1,2,3].map(i=>E(108+i*94,y-22,40,24,'#b06a2c',line()))]),
  RR(860,160,340,280,20,'#8c8f96',line()),RR(890,200,280,150,12,'#2a1c16',line()),...[0,1,2].map(i=>E(940+i*90,310,36,22,'#d9954a',line(INK,2))),E(1030,290,150,90,O(1030,290,150,'#ffb06066','#ffb06000')),
  RR(540,170,200,190,8,'#1f3b2c',line(DARK,9)),T('TODAY',640,214,30,'#fff4d6'),T('rye  5',640,262,28,'#fff4d6'),T('pie  12',640,304,28,'#fff4d6'),T('hope  free',640,344,26,GOLD),
  R(0,600,1280,120,'#8b5e3c'),R(0,596,1280,6,INK),shade('#2a1408a0')
]);}
// Inside bus 14, end of the route.
export function bus(){return art(1280,720,[
  R(0,0,1280,720,GOLD),R(0,0,1280,56,'#c98f1c',line()),
  ...[0,1,2,3,4].map(i=>G([RR(30+i*250,90,210,230,30,V(0,90,0,320,'#24376b','#8f6a8e'),line(INK,6)),flakes(12,50+i*250,110,170,190),R(30+i*250,190,210,8,INK)])),
  RR(530,14,220,34,8,INK),T('BUS 14',640,40,26,GOLD),
  ...[0,1,2,3,4,5].map(i=>RR(i*230-30,420,170,230,30,'#2f5a52',line())),R(0,620,1280,100,'#2a2f35'),shade()
]);}
export function door(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#8c9aa8','#59687a')),...Array.from({length:22},(_,i)=>R(i*60,0,6,720,'#00000022')),
  RR(470,90,340,540,8,RED,line(DARK,14)),C(770,380,14,GOLD,line(INK,2)),
  RR(520,150,240,250,6,'#fff9ea',line()),R(520,150,240,48,NAVY),T('NOTICE',640,185,32,'#fff4d6'),...[0,1,2,3,4].map(i=>R(544,224+i*28,192-(i%2)*40,6,'#8a9aa5')),C(640,372,14,RED),
  R(0,620,1280,100,'#f4fafc'),flakes(60,0,0,1280,600,5),shade()
]);}
export function title(episode){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#0b1a36','#2a5578')),flakes(90,0,0,1280,720),
  C(640,320,300,'#2f6f9f66'),C(640,320,205,'#e4f1f61c'),C(640,320,112,'#b8372f88'),
  // Crossed brooms
  D('M250 110 L1030 520 M1030 110 L250 520',{fill:'none',stroke:'#c08a5a',strokeWidth:16}),...[[232,100],[1048,100]].map(([x,y])=>RR(x-44,y-26,88,48,12,RED,line())),
  T('HARD SWEEP',646,356,138,'#05060f',{maxWidth:980}),T('HARD SWEEP',640,348,138,GOLD,{maxWidth:980}),R(360,388,560,7,RED),
  T(episode.toUpperCase(),640,448,36,'#fff4d6',{maxWidth:860}),T('PINCH LAKE  *  POP. 1,140',640,510,26,'#a9d4ee')
]);}
// Full-frame insert for notices and notebooks. rows: [text, size, color].
export function card(rows,{paper='#f6eed8',w=800,h=450,ruled=true}={}){let y=(720-h)/2-70;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#6b4630','#2e1d16')),RR(640-w/2,290-h/2,w,h,8,paper,line(INK,6)),
  ...(ruled?Array.from({length:6},(_,i)=>R(640-w/2+24,190-h/2+150+i*56,w-48,2,'#9bb7d466')):[]),
  ...rows.map(([t,size,color='#26343b'])=>{y+=size*1.5;return T(t,640,Math.round(y),size,color,{maxWidth:w-60})}),
  R(0,0,1280,720,O(640,340,840,'#00000000','#00000000','#10060ab0'))
]);}
export function board({pinch='4',vail='4',note='END 8 OF 8'}={}){const row=(y,name,pts,fill)=>[RR(220,y,660,110,8,fill,line('#fff4d6',4)),T(name,550,y+72,48,'#fff4d6',{maxWidth:600}),RR(900,y,160,110,8,'#0d1b12',line('#fff4d6',4)),T(pts,980,y+80,72,GOLD)];
  return art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#2a4a38','#14261d')),RR(180,60,920,460,20,'#1f3b2c',line(DARK,18)),T(note,640,140,44,'#fff4d6',{maxWidth:800}),...row(190,'PINCH LAKE',pinch,RED),...row(340,'GRANITE CITY',vail,NAVY),shade()]);}

// ---- props ----
// Side-view stone, anchored at the ice.
export const stone=(handle=RED)=>art(110,70,[E(55,66,52,6,'#1b222944'),RR(6,30,98,34,16,'#8f989f',line()),R(8,42,94,9,'#5f686f'),RR(30,20,50,14,6,'#c9d3d8',line(INK,2)),D('M42 22 V8 H82',{fill:'none',stroke:handle,strokeWidth:11})]);
// Top-view stone, centred on its own 0,0.
export const puck=(handle=RED)=>fx([C(5,7,38,'#1b222933'),C(0,0,38,'#8f989f',line()),C(0,0,27,'#c9d3d8'),C(0,0,17,handle,line(INK,2)),RR(-5,-26,10,30,5,handle,line(INK,2))]);
// A broom whose handle pivots where the hand holds it (the prop's own 0,0).
export const broom=(pad=RED,swing=true)=>fx([G([D('M-4 -34 L44 168',{fill:'none',stroke:INK,strokeWidth:14}),D('M-4 -34 L44 168',{fill:'none',stroke:'#d9b27a',strokeWidth:8}),RR(14,162,70,24,9,pad,line())],{transform:{x:0,y:0},...(swing?{anim:{type:'sway',speed:1.6,amplitude:9}}:{})})]);
export const hack=()=>art(90,26,[P([[4,24],[30,6],[86,24]],'#2a2f35',line())]);
export const bread=()=>fx([E(0,0,44,24,'#b06a2c',line()),D('M-22 -10 L-10 6 M0 -14 L10 6 M20 -10 L30 4',{fill:'none',stroke:'#f0c884',strokeWidth:5})]);
export const paper=()=>fx([RR(-32,-42,64,84,4,'#fff9ea',line()),R(-22,-30,44,10,NAVY),D('M-20 -8 H20 M-20 8 H20 M-20 24 H6',{fill:'none',stroke:'#7b8790',strokeWidth:4})]);
export const notebook=()=>fx([RR(-34,-42,68,86,6,DARK,line()),R(-24,-28,46,22,'#f6eed8'),R(14,-42,6,86,RED)]);
export const mug=()=>fx([RR(-20,-22,40,46,7,RED,line()),D('M20 -10 C40 -12 40 14 20 12',{fill:'none',stroke:INK,strokeWidth:6}),R(-20,-4,40,8,'#fff4d6'),D('M-6 -34 C-14 -46 2 -50 -4 -62 M10 -34 C2 -44 18 -50 12 -60',{fill:'none',stroke:'#ffffff99',strokeWidth:4,anim:{type:'steam',speed:.5,amplitude:5}})]);
export const pipe=()=>fx([D('M-90 0 H90',{fill:'none',stroke:INK,strokeWidth:18}),D('M-90 0 H90',{fill:'none',stroke:'#c9d3d8',strokeWidth:11}),...[-60,-30,0,30,60].map(x=>C(x,12,4,'#8fd6f0'))]);
export const snapped=()=>fx([D('M-4 -34 L18 62 L4 66 L26 76',{fill:'none',stroke:INK,strokeWidth:14}),D('M-4 -34 L18 62',{fill:'none',stroke:'#d9b27a',strokeWidth:8}),G([D('M0 0 L14 58',{fill:'none',stroke:'#d9b27a',strokeWidth:9}),RR(-18,52,70,24,9,GOLD,line())],{transform:{x:50,y:110}})]);
export const coin=()=>fx([C(0,0,26,GOLD,line()),C(0,0,17,'none',{stroke:'#a9761a',strokeWidth:4}),T('25',0,8,20,'#7a5410')]);
