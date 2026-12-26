// WAITING ROOM: the all-night desk at Half Moon Animal Clinic, where the animals are mostly all right.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;

export const cast={
  v:{name:'Dr. Harrow',emotion:'deadpan',rig:rig('0563_broad_medical')},
  t:{name:'Theo',emotion:'warm',rig:rig('0324_petite_medical')},
  m:{name:'Marjorie',emotion:'warm',rig:rig('019_slim_music_studio')},
  d:{name:'Gus',emotion:'nervous',rig:rig('0620_average_knitwear')},
  k:{name:'Kit',emotion:'nervous',rig:rig('0271_tall_streetwear')},
  n:{name:'Noor',emotion:'suspicious',rig:rig('0300_stocky_workwear')}
};
export const show=defineShow({slug:'waiting-room',title:'WAITING ROOM',cast,accent:'#ffb066'});
export const poster={synopsis:'A cheerful new night tech learns that at an all-night vet clinic the animals are mostly all right, and it is the people in the chairs who need seeing to.',genres:['Comedy','Drama','Medical'],at:20,x:640,tagline:'Take a number. Nobody is up at three.'};

const shade=(a='#1a0d30a0')=>R(0,0,1280,720,O(640,320,860,'#00000000','#00000000',a));
const paw=(x,y,s,fill)=>G([E(0,10,26,21,fill),E(-30,-16,10,13,fill),E(-11,-32,10,13,fill),E(11,-32,10,13,fill),E(30,-16,10,13,fill)],{transform:{x,y,scale:s}});
const moon=(x,y,r,sky='#241a4a')=>[C(x,y,r,'#fff1c2'),C(x+r*.45,y-r*.25,r*.82,sky)];
const fish=(x,y,c,ph)=>G([E(0,0,17,10,c),P([[14,0],[30,-11],[30,11]],c),C(-8,-2,3,INK)],{transform:{x,y},anim:{type:'sway',speed:.3,amplitude:9,phase:ph}});
const floorTiles=(y)=>[R(0,y,1280,720-y,'#c4705f'),...Array.from({length:12},(_,i)=>R(i*118+(i%2)*4,y,58,720-y,'#d98470')),R(0,y-6,1280,8,INK)];
const chair=(x)=>G([RR(x-55,392,110,110,22,'#ef8a5c',line()),RR(x-64,500,128,30,10,'#f3a06c',line()),R(x-52,530,10,72,'#4a3550'),R(x+42,530,10,72,'#4a3550')]);
const clock=(x,y,h)=>{const a=(h%12)/12*Math.PI*2;return G([C(x,y,46,'#fff7e6',line()),D(`M${x} ${y} L${x} ${y-34}`,{fill:'none',stroke:INK,strokeWidth:4}),D(`M${x} ${y} L${Math.round(x+24*Math.sin(a))} ${Math.round(y-24*Math.cos(a))}`,{fill:'none',stroke:INK,strokeWidth:6}),C(x,y,5,'#ef7d6b')])};

// The waiting room. Reception on the left, orange chairs on the right.
export function waiting({hour=23}={}){return art(1280,720,[
  R(0,0,1280,600,V(0,0,0,600,'#8fd6c2','#5fa99d')),R(0,430,1280,170,'#3f7d7c'),R(0,424,1280,10,'#fff1d6'),...floorTiles(600),
  // Night window
  RR(56,90,250,230,110,'#241a4a',line('#fff1d6',10)),...moon(228,160,32),...[[96,170],[130,130],[170,230],[100,250],[250,250]].map(([x,y])=>C(x,y,3,'#ffffffcc',{anim:{type:'pulse',speed:.3,amplitude:1}})),D('M181 90 V320 M56 205 H306',{fill:'none',stroke:'#fff1d6',strokeWidth:6}),
  // Name board
  RR(372,84,330,104,20,'#241a4a',line()),paw(420,138,.85,'#ffb066'),T('HALF MOON',560,132,36,'#fff1d6',{maxWidth:220}),T('ANIMAL CLINIC',560,166,20,'#8fd6c2',{maxWidth:220}),
  clock(770,136,hour),
  // Fish tank
  RR(860,100,300,170,12,'#4aa8d8',line('#2b2140',8)),R(866,238,288,26,'#e6c27a'),D('M900 238 C886 210 912 196 898 168 M1120 238 C1136 208 1104 190 1122 158',{fill:'none',stroke:'#3f9b62',strokeWidth:9}),fish(960,160,'#ff8a3d',0),fish(1060,200,'#ffd23f',.3),fish(1000,218,'#ef5d8f',.6),...[0,1,2].map(i=>C(1100,200-i*30,5+i,'#ffffff88',{anim:{type:'float',speed:.3,amplitude:8,phase:(i%5)*.2}})),R(880,270,260,22,'#4a3550',line()),
  // Chairs and poster
  chair(850),chair(990),chair(1130),
  RR(330,230,150,160,8,'#fff1d6',line()),paw(405,300,1.1,'#ef7d6b'),T('TAKE A',405,354,19,'#4a3550'),T('NUMBER',405,378,19,'#4a3550'),
  shade()
]);}
// Exam room.
export function exam(){return art(1280,720,[
  R(0,0,1280,600,V(0,0,0,600,'#f6d9b8','#dfa98e')),...Array.from({length:8},(_,i)=>R(0,i*62+110,1280,3,'#ffffff55')),...Array.from({length:14},(_,i)=>R(i*96+30,110,3,490,'#ffffff55')),...floorTiles(600),
  RR(80,100,240,250,10,'#fff7e6',line()),T('KNOW YOUR DOG',200,136,22,'#4a3550',{maxWidth:220}),E(190,240,72,40,'#c98a4f',line()),C(262,206,34,'#c98a4f',line()),P([[244,182],[232,146],[264,176]],'#8d5a34',line()),...[140,170,210,236].map(x=>R(x,268,13,48,'#c98a4f',line())),C(272,200,4,INK),T('(front)',266,330,16,'#4a3550'),T('(rest)',130,330,16,'#4a3550'),
  RR(880,130,320,22,6,'#8a5a78',line()),...[0,1,2,3].map(i=>G([RR(900+i*74,74,52,58,10,'#bfe3f0',line()),R(904+i*74,66,44,12,['#ef7d6b','#ffb066','#3f7d7c','#8a5a78'][i])])),T('TREATS (STAFF: NO)',1040,186,20,'#4a3550',{maxWidth:300}),
  C(640,70,44,'#fff7c4',line()),R(634,0,12,30,'#4a3550'),E(640,120,200,120,O(640,100,200,'#fff7c466','#fff7c422','#fff7c400')),
  shade()
]);}
// The X-ray, filling the frame. Cartoon, not clinical.
export function xray(){const bone={fill:'none',stroke:'#cdeeff',strokeWidth:16};return art(1280,720,[
  R(0,0,1280,720,'#1a1230'),RR(220,40,840,500,24,'#0c2238',line('#8a93a8',14)),
  E(590,300,230,120,'#1d4a68'),C(850,210,90,'#1d4a68'),P([[800,140],[786,66],[852,124]],'#1d4a68'),E(930,240,56,38,'#1d4a68'),...[420,500,660,740].map(x=>R(x,370,38,120,'#1d4a68')),D('M370 270 C330 250 320 200 340 170',{fill:'none',stroke:'#1d4a68',strokeWidth:30}),
  D('M400 260 C500 230 680 230 790 240',bone),...[470,525,580,635,690].map(x=>D(`M${x} 244 C${x-30} 280 ${x-26} 330 ${x} 350`,{fill:'none',stroke:'#cdeeff88',strokeWidth:9})),
  C(520,330,26,'none',{stroke:'#ffffff',strokeWidth:9}),P([[520,292],[536,308],[520,316],[504,308]],'#ffffff'),
  G([C(0,0,13,'none',{stroke:'#ffffff',strokeWidth:7}),R(10,-4,54,8,'#ffffff'),R(46,4,8,14,'#ffffff'),R(60,4,8,10,'#ffffff')],{transform:{x:608,y:306}}),
  D('M650 356 C650 326 676 318 692 334 L712 306 C722 292 748 300 740 316 L722 320 L716 344 C740 350 760 362 766 376 C730 370 710 372 700 366 L700 384 L684 384 L680 364 L670 384 L656 384Z',{fill:'#ffffff'}),
  T('WAFFLES  -  2:05 A.M.',640,90,28,'#cdeeff'),shade('#05030ab0')
]);}
// Outside the clinic, on the step.
export function outside({dawn=false,open=true}={}){const sky=dawn?['#6f6fb8','#ffb08a']:['#171033','#3b2a66'];return art(1280,720,[
  R(0,0,1280,520,V(0,0,0,520,...sky)),...(dawn?[C(1110,470,80,'#ffe08a')]:[...moon(1090,110,44,'#1d1440'),...Array.from({length:30},(_,i)=>C((i*431)%1280,(i*97)%260,2.5,'#ffffffbb'))]),
  R(200,200,760,380,V(0,200,0,580,'#c4705f','#9c5060'),line()),P([[170,210],[580,80],[990,210]],'#4a3550',line()),
  RR(380,208,400,82,16,'#241a4a',line()),paw(428,252,.75,'#ffb066'),T('HALF MOON',600,246,36,'#fff1d6'),T('OPEN ALL NIGHT',600,276,19,'#9dffc8'),
  RR(500,320,170,262,8,open?'#ffd9a0':'#3f7d7c',line()),D('M585 320 V582',{fill:'none',stroke:INK,strokeWidth:5}),
  ...[260,780].map(x=>G([RR(x,340,130,140,10,'#ffe3a4',line()),D(`M${x+65} 340 V480 M${x} 410 H${x+130}`,{fill:'none',stroke:INK,strokeWidth:4}),C(x+38,462,18,'#4a3550'),P([[x+24,452],[x+28,432],[x+40,446]],'#4a3550'),P([[x+40,446],[x+52,432],[x+52,452]],'#4a3550')])),
  RR(460,578,250,30,6,'#b9a7b0',line()),R(0,600,1280,120,dawn?'#6b5a78':'#35284f'),R(0,596,1280,6,INK),...[80,1190].map(x=>G([R(x,420,14,180,'#2b2140'),C(x+7,410,24,'#ffe9a4',{anim:{type:'pulse',speed:.2,amplitude:1.5}})])),
  shade()
]);}
// Corners for talking to the camera.
export function tankCorner(){return art(1280,720,[
  R(0,0,1280,720,'#2a3f66'),RR(60,60,1160,560,20,V(0,60,0,620,'#4aa8d8','#245a8a'),line(INK,10)),
  ...[[180,180,'#ff8a3d'],[1050,240,'#ffd23f'],[260,420,'#ef5d8f'],[1100,470,'#ff8a3d']].map(([x,y,c],i)=>fish(x,y,c,i*.25)),...[0,1,2,3,4].map(i=>C(940,520-i*90,6+i*2,'#ffffff66',{anim:{type:'float',speed:.2,amplitude:14,phase:(i%5)*.2}})),shade()
]);}
export function coneCloset(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#8a5a78','#4a3150')),
  ...[190,390,590].flatMap(y=>[R(0,y,1280,16,'#2b2140',line()),...[0,1,2,7,8,9].map(i=>P([[40+i*128,y-110],[140+i*128,y-110],[112+i*128,y-4],[68+i*128,y-4]],'#eef6fa',line()))]),
  RR(510,60,260,70,8,'#fff1d6',line()),T('CONES (CLEAN)',640,106,28,'#4a3550',{maxWidth:240}),shade('#14082090')
]);}
export function title(episode){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#171033','#4a2f66')),...Array.from({length:40},(_,i)=>C((i*331)%1280,(i*173)%720,2.5,'#ffffff99')),
  RR(170,110,940,500,60,'#fff1d6',line('#ef7d6b',12)),...moon(640,210,62,'#fff1d6'),paw(626,216,.8,'#ef7d6b'),
  T('WAITING ROOM',644,386,112,'#2b2140',{maxWidth:860}),T('WAITING ROOM',640,380,112,'#ef7d6b',{maxWidth:860}),R(340,416,600,6,'#3f7d7c'),T(episode.toUpperCase(),640,478,36,'#4a3550',{maxWidth:840}),T('HALF MOON ANIMAL CLINIC  -  OPEN ALL NIGHT',640,546,24,'#3f7d7c',{maxWidth:840})
]);}

// ---- props ----
export const desk=()=>art(420,190,[RR(8,34,404,154,14,'#ffb066',line()),RR(0,10,420,34,12,'#fff1d6',line()),paw(210,120,1.2,'#fff1d6'),RR(326,56,66,40,6,'#241a4a'),T('OPEN',359,83,18,'#9dffc8')]);
export const table=()=>art(460,190,[R(40,40,22,148,'#8a93a8',line()),R(398,40,22,148,'#8a93a8',line()),R(50,130,360,14,'#8a93a8',line()),RR(0,8,460,38,14,'#cfd8e6',line()),R(20,16,420,8,'#ffffffaa')]);
export const goose=()=>art(130,150,[R(52,120,8,26,'#f08a24'),R(76,120,8,26,'#f08a24'),E(64,104,50,30,'#ffffff',line()),P([[104,92],[126,82],[110,112]],'#ffffff',line()),D('M34 100 C10 70 44 56 30 34 L54 30 C66 54 46 70 66 90Z',{fill:'#ffffff',...line()}),C(42,30,19,'#ffffff',line()),P([[26,26],[2,36],[28,40]],'#f08a24',line()),C(40,25,3.5,INK),D('M34 18 L48 21',{fill:'none',stroke:INK,strokeWidth:3}),RR(34,70,30,18,4,'#3f7d7c',line(INK,2)),T('STAFF',49,83,9,'#ffffff')]);
export const carrier=()=>art(170,130,[D('M60 30 V10 H110 V30',{fill:'none',stroke:'#4a3550',strokeWidth:10}),RR(8,26,154,100,22,'#8a6fc4',line()),RR(24,44,82,68,10,'#1b1230',line()),...[0,1,2,3].map(i=>R(36+i*18,46,5,64,'#cfd8e6')),...[0,1,2].map(i=>C(132,56+i*22,6,'#1b1230')),RR(40,116,50,8,3,'#fff1d6')]);
const hamsterArt=(s=1)=>G([E(0,0,34,24,'#e8a44c',line()),E(-4,8,22,13,'#fff1d6'),C(-22,-16,9,'#e8a44c',line(INK,2)),C(8,-22,9,'#e8a44c',line(INK,2)),D('M-24 -2 Q-18 4 -12 -2 M-2 -4 Q4 2 10 -4',{fill:'none',stroke:INK,strokeWidth:3}),E(-6,6,5,4,'#ef7d8f'),D('M-12 8 L-40 4 M-12 12 L-38 18 M0 8 L28 4 M0 12 L26 18',{fill:'none',stroke:'#6b4a35',strokeWidth:2})],{transform:{x:0,y:0,scale:s}});
export const hamster=()=>fx([hamsterArt(1.1),RR(-34,20,68,16,8,'#3f7d7c',line(INK,2))]);
export function palm(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#3f7d7c','#24464f')),E(640,470,330,110,'#e3b196',line(INK,6)),...[0,1,2,3].map(i=>RR(850+i*6,370+i*44,210-i*14,48,24,'#e3b196',line(INK,4))),RR(110,460,300,150,60,'#7a2f3f',line(INK,5)),
  G([hamsterArt(6)],{transform:{x:620,y:330},anim:{type:'float',speed:.35,amplitude:6}}),
  ...['z','z','Z'].map((z,i)=>T(z,900+i*60,240-i*56,40+i*18,'#fff1d6',{anim:{type:'float',speed:.3,amplitude:10,phase:i*.3}})),shade()
]);}
// Waffles, sitting. Anchored at his paws.
export const dog=({cone=false}={})=>art(220,220,[
  ...(cone?[P([[30,20],[190,20],[152,132],[68,132]],'#dff1f7cc',line())]:[]),
  D('M160 190 C200 186 214 160 204 140',{fill:'none',stroke:'#d98e3f',strokeWidth:18}),
  E(112,166,54,48,'#d98e3f',line()),E(106,176,30,36,'#fff1d6'),...[76,128].map(x=>RR(x,184,28,34,12,'#fff1d6',line())),
  P([[68,70],[52,16],[104,46]],'#d98e3f',line()),P([[152,70],[170,16],[118,46]],'#d98e3f',line()),
  C(110,84,48,'#d98e3f',line()),E(110,106,30,24,'#fff1d6'),E(110,94,12,9,INK),C(90,72,7,INK),C(130,72,7,INK),C(93,69,2.5,'#ffffff'),C(133,69,2.5,'#ffffff'),
  D('M96 112 Q110 124 124 112',{fill:'none',stroke:INK,strokeWidth:4}),E(114,124,8,11,'#ef7d8f',line(INK,2)),RR(76,128,68,14,7,'#ef5d5d',line(INK,2)),C(110,146,9,'#ffd23f',line(INK,2))]);
export const sticker=()=>fx([C(0,0,24,'#ffd23f',line()),paw(0,4,.4,'#ef5d5d')]);
export const tea=()=>fx([D('M16 -10 C34 -10 34 14 16 14',{fill:'none',stroke:'#ef7d6b',strokeWidth:8}),RR(-20,-20,38,44,8,'#ef7d6b',line()),T('~',0,-30,30,'#ffffffaa',{anim:{type:'float',speed:.5,amplitude:5}})]);
export const stetho=()=>fx([D('M-24 -46 C-34 10 -6 24 0 34 C10 20 34 10 24 -46',{fill:'none',stroke:'#2b2140',strokeWidth:7}),C(0,42,13,'#cfd8e6',line())]);
export const lead=()=>fx([D('M0 0 C30 40 50 80 66 120',{fill:'none',stroke:'#ef5d5d',strokeWidth:8}),C(0,0,11,'none',{stroke:'#ef5d5d',strokeWidth:7})]);
export function ringJar(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#f6d9b8','#b9776a')),RR(400,90,480,460,50,'#bfe8f5aa',line(INK,7)),R(420,220,440,310,'#7fd0ea88'),RR(430,60,420,48,14,'#3f7d7c',line()),
  C(640,420,82,'none',{stroke:'#f0b429',strokeWidth:26}),P([[640,276],[692,326],[640,354],[588,326]],'#e9fbff',line(INK,5)),
  ...[[500,300,26],[760,260,18],[790,440,30],[500,480,16],[700,200,22],[560,230,12]].map(([x,y,r],i)=>C(x,y,r,'#ffffffaa',{...line('#6fb8d0',3),anim:{type:'float',speed:.3,amplitude:8,phase:(i%5)*.2}})),
  RR(930,300,130,200,26,'#ffe27a',line()),R(975,260,40,42,'#4a3550'),T('LEMON',995,390,28,'#4a3550',{maxWidth:110}),T('SOAP',995,424,28,'#4a3550'),
  T('SOAK No. 4',640,156,34,'#2b2140'),shade()
]);}
export function chairNote(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#8fd6c2','#3f7d7c')),...floorTiles(540),
  RR(470,80,340,300,60,'#ef8a5c',line(INK,6)),RR(430,372,420,80,26,'#f3a06c',line(INK,6)),R(466,452,30,160,'#4a3550'),R(784,452,30,160,'#4a3550'),
  RR(560,296,170,90,6,'#fffdf2',line(INK,4)),T('For Theo',645,330,28,'#4a3550',{maxWidth:150}),T('- M.',645,366,24,'#4a3550'),paw(645,460,.7,'#8a6fc4'),shade()
]);}
export function card(rows){let y=150;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#3f7d7c','#1f3f4a')),RR(250,130,780,430,18,'#fff7e6',line(INK,7)),paw(320,195,.7,'#ef7d6b'),paw(960,195,.7,'#ef7d6b'),
  ...rows.map(([t,size,color='#2b2140'])=>{y+=size*1.6;return T(t,640,Math.round(y),size,color,{maxWidth:700})}),shade()
]);}
export const box=()=>art(210,130,[P([[10,40],[40,12],[84,40]],'#c99a63',line()),P([[200,40],[172,12],[126,40]],'#c99a63',line()),E(105,44,56,34,'#5f8a4a',line()),R(8,40,194,86,'#b98752',line()),RR(52,62,106,40,4,'#fff7e6',line(INK,2)),T('DR. HARROW',105,88,17,'#2b2140',{maxWidth:96})]);
export function tortoise(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#ffb08a','#6f6fb8')),P([[150,330],[1130,330],[1060,640],[220,640]],'#b98752',line(INK,7)),R(190,330,900,60,'#8d6238'),
  E(350,420,70,34,'#8fae5a',line(INK,5)),E(800,430,70,34,'#8fae5a',line(INK,5)),E(560,310,260,170,'#5f7a3c',line(INK,7)),...[[560,210],[450,290],[670,290],[560,350]].map(([x,y])=>E(x,y,62,42,'#80994f',line(INK,4))),
  E(870,300,100,72,'#9fbf66',line(INK,7)),C(900,278,13,INK),C(904,274,4,'#ffffff'),D('M872 330 Q920 346 960 312',{fill:'none',stroke:INK,strokeWidth:5}),D('M850 260 L890 250 M896 248 L934 262',{fill:'none',stroke:INK,strokeWidth:6}),
  RR(330,450,620,100,12,'#fff7e6',line(INK,5)),T('RETURN TO DR. HARROW',640,496,36,'#2b2140',{maxWidth:580}),T('sorry it took 31 years',640,534,26,'#8a5a78',{maxWidth:580}),shade()
]);}
export const muffins=()=>art(120,60,[...[28,60,92].map(x=>E(x,22,19,17,'#c98a4f',line())),P([[8,28],[112,28],[100,58],[20,58]],'#ef7d6b',line())]);
// The carrier, door open. A folded blanket, a toy, and nobody.
export function emptyCarrier(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#3f7d7c','#1f3f4a')),D('M500 110 V60 H780 V110',{fill:'none',stroke:'#4a3550',strokeWidth:28}),
  RR(300,100,680,470,90,'#8a6fc4',line(INK,8)),RR(400,170,480,340,40,'#1b1230',line(INK,6)),
  E(640,460,200,36,'#ef7d6b',line(INK,4)),E(640,450,150,18,'#f3a06c'),E(760,436,30,17,'#cfd8e6',line(INK,3)),D('M788 436 C820 430 806 466 846 458',{fill:'none',stroke:'#cfd8e6',strokeWidth:5}),
  P([[880,180],[1110,130],[1110,540],[880,500]],'#8a93a844',line('#cfd8e6',9)),...[0,1,2,3].map(i=>D(`M${930+i*48} ${170-i*10} V${508+i*9}`,{fill:'none',stroke:'#cfd8e6',strokeWidth:9})),
  RR(520,522,240,40,10,'#fff1d6',line(INK,3)),T('PICKLE',640,552,30,'#4a3550'),shade()
]);}
export const ring=()=>fx([C(0,6,17,'none',{stroke:'#f0b429',strokeWidth:8}),P([[0,-30],[14,-16],[0,-7],[-14,-16]],'#e9fbff',line(INK,3))]);
