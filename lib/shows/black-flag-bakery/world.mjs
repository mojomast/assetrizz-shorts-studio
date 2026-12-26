// BLACK FLAG BAKERY: a pirate crew takes a pardon and tries to make an honest living in buns.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;

export const cast={
  m:{name:'Captain Mags',emotion:'confident',rig:rig('1097_broad_goth')},
  p:{name:'Pip',emotion:'excited',rig:rig('1634_stocky_vintage90s')},
  k:{name:'Knuckles',emotion:'shy',rig:rig('1975_plussize_barista')},
  f:{name:'Old Fitch',emotion:'triumphant',rig:rig('1698_slim_punk')},
  t:{name:'Harbormaster Thimble',emotion:'deadpan',rig:rig('0822_plussize_academic')},
  d:{name:'Mr. Dobbins',emotion:'nervous',rig:rig('0363_tall_western')}
};
export const show=defineShow({slug:'black-flag-bakery',title:'BLACK FLAG BAKERY',cast,accent:'#ffc94d'});
export const poster={synopsis:'A pirate crew takes a pardon and opens a bakery. All they need is one hundred honest coins by sundown, and nobody to notice the harbormaster’s strongbox in the back.',genres:['Comedy','Adventure'],at:11,x:622,tagline:'Nobody move. Buns are hot.'};

const BLACK='#171b2c',CREAM='#fff1d2',BUTTER='#ffc94d',CORAL='#e8604c',SEA='#1f8a8c',WOOD='#7a4a2e';
const shade=(a='#10081890')=>R(0,0,1280,720,O(640,330,840,'#00000000','#00000000',a));
// A crust: oval loaf with three slashes, centred on x,y.
const loaf=(x,y,s=1)=>G([E(0,0,46,26,V(0,-26,0,26,'#f0b35c','#a9622a'),line()),D('M-24 -10 L-14 10 M-2 -14 L8 12 M20 -10 L30 8',{fill:'none',stroke:CREAM,strokeWidth:6})],{transform:{x,y,scale:s}});
// The house flag emblem: a bun skull over crossed baguettes.
const jolly=(x,y,s=1)=>G([D('M-78 -40 L78 52 M78 -40 L-78 52',{fill:'none',stroke:'#d8934a',strokeWidth:24}),D('M-78 -40 L78 52 M78 -40 L-78 52',{fill:'none',stroke:'#f0b35c',strokeWidth:10}),E(0,-6,48,42,CREAM,line()),RR(-24,22,48,30,10,CREAM,line()),C(-18,-6,11,BLACK),C(18,-6,11,BLACK),P([[0,6],[-7,18],[7,18]],BLACK),D('M-10 34 V52 M4 34 V52 M18 34 V46',{fill:'none',stroke:BLACK,strokeWidth:4})],{transform:{x,y,scale:s}});

const skies={day:['#7fd0e0','#ffe6b8'],dusk:['#6a3f7c','#ff9a62'],night:['#0c1030','#31406e']};
// A round porthole with sea and a ship in it.
const porthole=(x,y,time)=>[C(x,y,100,'#c98f3f',line()),C(x,y,82,V(0,y-82,0,y+82,...skies[time]),line()),D(`M${x-79} ${y+22} Q${x-40} ${y+6} ${x} ${y+22} Q${x+40} ${y+38} ${x+79} ${y+22} C${x+66} ${y+62} ${x+36} ${y+82} ${x} ${y+82} C${x-36} ${y+82} ${x-66} ${y+62} ${x-79} ${y+22}Z`,{fill:SEA}),
  P([[x+10,y+18],[x+56,y+18],[x+46,y+34],[x+18,y+34]],BLACK),R(x+32,y-38,4,56,BLACK),P([[x+36,y-34],[x+60,y+8],[x+36,y+8]],CREAM),...(time==='night'?[C(x-34,y-36,15,CREAM)]:[C(x-34,y-34,18,BUTTER)]),
  ...[0,1,2,3,4,5].map(i=>C(Math.round(x+91*Math.cos(i*1.047)),Math.round(y+91*Math.sin(i*1.047)),5,'#6b4a1f'))];

// The shop: ship-timber walls, a brick oven on the right, the old helm used as a rack.
export function shop(time='day'){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#2f6f74','#1d474f')),
  ...Array.from({length:12},(_,i)=>R(i*112+20,0,5,470,'#00000030')),
  R(0,470,1280,136,WOOD,line()),...Array.from({length:4},(_,i)=>R(0,500+i*32,1280,4,'#00000040')),
  R(0,600,1280,120,'#a8774a'),R(0,598,1280,7,INK),...Array.from({length:9},(_,i)=>R(i*160+70,606,4,114,'#7a4a2e')),
  // Beams and lantern
  R(0,0,1280,46,'#4a2c1c',line()),R(0,46,1280,8,'#00000050'),
  G([R(-2,0,4,58,INK),C(0,82,90,O(0,82,90,'#ffd98a66','#ffd98a00')),RR(-20,58,40,48,10,BUTTER,line()),R(-24,54,48,10,INK),R(-24,104,48,10,INK)],{transform:{x:640,y:40},anim:{type:'sway',speed:.18,amplitude:4}}),
  // Shelves of loaves
  ...[190,300].flatMap(y=>[R(40,y,400,16,'#c08a52',line()),...[0,1,2,3].map(i=>loaf(92+i*98,y-26,(i+y)%3?1:.82))]),
  RR(96,66,288,66,8,CREAM,line(INK,4)),T('THE HONEST LOAF',240,102,28,BLACK,{maxWidth:260}),T('(formerly armed)',240,124,17,CORAL),
  ...porthole(640,225,time),
  // Oven
  RR(930,120,300,480,120,'#b4533c',line()),...[0,1,2,3,4,5,6].flatMap(i=>[R(938,240+i*52,284,4,'#7c3426'),...[0,1,2].map(j=>R(970+j*92+(i%2)*40,244+i*52,4,48,'#7c3426'))]),
  RR(990,330,180,150,70,'#2a120e',line(INK,8)),E(1080,450,70,28,O(1080,450,70,'#ffd769','#ff7a3c','#ff7a3c00'),{anim:{type:'flicker',speed:.7}}),R(976,478,208,18,'#4a4f58',line()),
  shade()
]);}
// The quay outside the shop.
export function quay(time='day'){return art(1280,720,[
  R(0,0,1280,420,V(0,0,0,420,...skies[time])),...(time==='night'?[C(180,110,44,CREAM),...Array.from({length:30},(_,i)=>C((i*431)%1280,20+(i*173)%260,2,'#ffffffcc'))]:[C(180,120,52,BUTTER)]),
  R(0,390,1280,210,V(0,390,0,600,'#2aa3a0','#14555f')),...Array.from({length:14},(_,i)=>D((()=>{const x=(i*211)%1200,y=420+(i*47)%150;return `M${x} ${y} Q${x+20} ${y-12} ${x+40} ${y} Q${x+60} ${y+12} ${x+80} ${y}`})(),{fill:'none',stroke:'#bfeee8aa',strokeWidth:4})),
  // Moored ship
  D('M40 390 H360 L320 450 H90Z',{fill:BLACK,...line()}),R(150,150,10,240,'#4a2c1c'),R(260,200,9,190,'#4a2c1c'),P([[164,170],[244,330],[164,330]],CREAM,line()),P([[272,220],[330,330],[272,330]],CREAM,line()),
  // Shop front
  RR(660,130,560,470,6,'#f2d9a6',line()),P([[630,150],[940,48],[1250,150]],CORAL,line()),
  RR(720,170,440,76,10,BLACK,line(BUTTER,6)),T('BLACK FLAG BAKERY',940,221,40,BUTTER,{maxWidth:400}),
  RR(720,290,240,190,10,'#ffe3a4',line(WOOD,10)),...[0,1,2].map(i=>loaf(765+i*75,450,.7)),R(724,462,232,12,WOOD),
  RR(1010,290,140,310,60,SEA,line()),C(1032,450,9,BUTTER,line(INK,2)),
  // Flag
  R(600,90,10,510,'#4a2c1c',line(INK,2)),G([D('M0 0 C60 -18 110 18 180 0 V120 C110 138 60 102 0 120Z',{fill:BLACK,...line()}),jolly(90,58,.62)],{transform:{x:420,y:96},anim:{type:'float',speed:.3,amplitude:5}}),
  R(0,600,1280,120,'#8b6a4c'),R(0,596,1280,8,INK),...Array.from({length:12},(_,i)=>R(i*112+30,606,5,114,'#5e4530')),
  shade()
]);}
// The harbor office door.
export function office(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#8f9bb0','#5b6680')),...Array.from({length:8},(_,i)=>R(0,80+i*66,1280,4,'#00000022')),
  RR(500,110,280,500,8,'#2f4a6b',line()),RR(530,150,220,110,6,CREAM,line()),T('HARBOR OFFICE',640,198,30,BLACK,{maxWidth:200}),T('LOST PROPERTY: ONE BOX',640,236,17,CORAL,{maxWidth:200}),C(744,400,13,BUTTER,line()),C(744,430,6,BLACK),
  RR(100,180,260,200,8,'#24304a',line(CREAM,10)),D('M230 180 V380 M100 280 H360',{fill:'none',stroke:CREAM,strokeWidth:6}),
  RR(920,170,250,280,6,CREAM,line()),T('WANTED',1045,230,44,CORAL),E(1045,310,48,54,'#c9b48a',line()),R(985,270,120,22,BLACK),T('(since pardoned)',1045,420,22,BLACK),
  R(0,610,1280,110,'#6d5a4a'),R(0,606,1280,8,INK),shade()
]);}
// The flour store, for talking to camera.
export function pantry(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#5a3d55','#2c1d33')),
  ...[220,420].flatMap(y=>[R(0,y,1280,16,'#3a2238',line()),...[60,190,930,1060].map((x,i)=>RR(x,y-112,110,112,26,['#e9dcc0','#d9c6a0'][i%2],line())),...[60,190,930,1060].map(x=>T('FLOUR',x+55,y-48,22,'#6b4a35'))]),
  C(640,190,110,'#00000030'),jolly(640,180,1.1),shade('#0a0410a0')
]);}
export function title(episode){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#1f6f78','#0d2c3c')),...Array.from({length:7},(_,i)=>D(`M0 ${560+i*26}`+Array.from({length:8},(_,j)=>` Q${j*160+80} ${560+i*26+(j%2?30:-30)} ${j*160+160} ${560+i*26}`).join(''),{fill:'none',stroke:'#bfeee844',strokeWidth:6})),
  RR(170,60,940,490,30,BLACK,line(BUTTER,10)),jolly(640,180,1.35),
  T('BLACK FLAG',646,356,96,'#000000',{maxWidth:860}),T('BLACK FLAG',640,350,96,CREAM,{maxWidth:860}),T('BAKERY',646,456,110,'#000000',{maxWidth:860}),T('BAKERY',640,450,110,BUTTER,{maxWidth:860}),
  T(episode.toUpperCase(),640,515,30,CORAL,{maxWidth:860})
]);}
// Full-frame insert. rows: [text, size, color].
export function card(rows,{paper='#f6e6bd',bg='#4a2c1c',w=800,h=450}={}){let y=(720-h)/2-78;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,bg,'#1c100c')),RR(640-w/2,290-h/2,w,h,10,paper,line(INK,7)),
  ...rows.map(([t,size,color=BLACK])=>{y+=size*1.5;return T(t,640,Math.round(y),size,color,{maxWidth:w-60})}),
  R(0,0,1280,720,O(640,340,840,'#00000000','#00000000','#10060ab0'))
]);}
// Looking into the oven: the strongbox is baking.
export function ovenInside(){return art(1280,720,[
  R(0,0,1280,720,'#b4533c'),...Array.from({length:11},(_,i)=>R(0,i*66+30,1280,6,'#7c3426')),
  RR(240,70,800,540,220,'#2a120e',line(INK,16)),E(640,500,360,110,O(640,500,360,'#ffd769','#ff7a3c','#ff7a3c00'),{anim:{type:'flicker',speed:.6}}),
  RR(440,320,400,200,14,WOOD,line(INK,6)),D('M440 330 C440 220 840 220 840 330Z',{fill:'#8d5a36',...line(INK,6)}),R(500,250,30,270,'#4a4f58'),R(750,250,30,270,'#4a4f58'),RR(606,330,68,76,10,BUTTER,line(INK,4)),C(640,358,9,INK),
  T('HARBOR TAXES',640,470,40,CREAM,{maxWidth:300}),...[0,1,2].map(i=>loaf(350+i*40,540-i*6,1.1)),loaf(920,540,1.2),
  shade('#100404c0')
]);}

// ---- props ----
export const counter=()=>art(640,180,[RR(14,28,612,150,6,SEA,line()),RR(0,6,640,32,8,'#c08a52',line()),...[0,1,2].map(i=>RR(36+i*198,54,170,110,40,'#14555f',line('#0d3d45',4))),jolly(320,108,.5),loaf(70,0,.7),loaf(132,-2,.6)]);
export const bread=()=>fx([loaf(0,0,.9)]);
export const bun=()=>fx([E(0,0,30,24,V(0,-24,0,24,'#f2bd6a','#b06a2c'),line()),D('M-16 -4 C-10 -18 14 -16 12 -2 C10 8 -6 6 -4 -4',{fill:'none',stroke:CREAM,strokeWidth:5})]);
export const tray=()=>art(190,58,[RR(6,38,178,14,6,'#8f99a6',line()),...[0,1,2,3].map(i=>E(32+i*42,28,20,16,'#d8934a',line(INK,2))),...[0,1,2,3].map(i=>D(`M${22+i*42} 24 q10 -10 20 0`,{fill:'none',stroke:CREAM,strokeWidth:4}))]);
export const cannonLoaf=()=>fx([C(0,0,32,O(-10,-10,44,'#8a8f9c','#2b2f3a'),line()),D('M-14 -10 L-4 8 M6 -16 L16 4',{fill:'none',stroke:'#c9a06a',strokeWidth:5})]);
export const chest=()=>art(180,130,[RR(8,52,164,74,8,WOOD,line()),D('M8 56 C8 6 172 6 172 56Z',{fill:'#8d5a36',...line()}),R(34,22,14,104,'#4a4f58',line(INK,2)),R(132,22,14,104,'#4a4f58',line(INK,2)),RR(72,48,36,40,6,BUTTER,line(INK,2)),C(90,62,5,INK),T('TAXES',90,112,20,CREAM)]);
export const smokePuff=()=>fx([G([C(-18,0,20,'#e8e2d8cc'),C(12,-14,26,'#e8e2d8bb'),C(30,8,17,'#e8e2d8aa')],{anim:{type:'steam',speed:.4,amplitude:14}})]);
export const parrot=()=>fx([P([[-8,12],[-20,48],[-2,44],[6,16]],'#2f7fc1',line(INK,2)),E(0,0,18,26,'#e8604c',line()),E(-6,4,9,18,'#2aa36a',line(INK,2)),C(4,-28,16,'#e8604c',line()),P([[16,-34],[34,-26],[18,-18]],BUTTER,line(INK,2)),C(8,-30,4,INK),R(-6,24,5,12,BUTTER),R(6,24,5,12,BUTTER)]);
export const scroll=()=>fx([RR(-26,-36,52,72,6,CREAM,line()),R(-32,-42,64,12,'#c08a52',line(INK,2)),R(-32,32,64,12,'#c08a52',line(INK,2)),D('M-16 -18 H16 M-16 -4 H16 M-16 10 H6',{fill:'none',stroke:'#7b6a50',strokeWidth:4}),C(10,22,9,CORAL,line(INK,2))]);
export const purse=()=>fx([D('M-10 -18 C-44 4 -38 36 0 36 C38 36 44 4 10 -18Z',{fill:'#8d5a36',...line()}),R(-16,-22,32,9,BUTTER,line(INK,2)),C(0,10,11,BUTTER,line(INK,2))]);
export const coin=()=>fx([C(0,0,20,BUTTER,{...line(INK,3),anim:{type:'shine',speed:.8}}),C(0,0,12,'none',{stroke:'#b07d1c',strokeWidth:3})]);
export const jar=()=>art(80,100,[RR(8,20,64,76,14,'#cfeeff99',line()),R(14,8,52,16,'#c08a52',line()),...[[24,84],[44,86],[58,82],[34,72],[52,70]].map(([x,y])=>C(x,y,10,BUTTER,line(INK,2))),T('PAY',40,50,20,BLACK)]);
export const peel=()=>fx([R(-6,-30,12,130,'#c08a52',line(INK,2)),RR(-34,-86,68,62,14,'#d9a56a',line()),loaf(0,-70,.6)]);
export const daggerNote=()=>fx([RR(-70,-46,140,112,4,CREAM,line()),T('TUESDAY',0,24,28,CORAL,{maxWidth:124}),D('M-44 40 H44',{fill:'none',stroke:'#7b6a50',strokeWidth:5}),P([[-8,-40],[8,-40],[0,6]],'#c9d3d8',line(INK,2)),R(-24,-48,48,10,'#4a4f58',line(INK,2)),RR(-7,-84,14,36,5,WOOD,line(INK,2))]);
