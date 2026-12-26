// NIGHT RATE: the night shift at the Blue Moth Motor Inn, where checkout is eleven and nobody means it.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

export const cast={
  o:{name:'Owen',emotion:'neutral',rig:rig('062_tall_tailored')},
  d:{name:'Dot',emotion:'warm',rig:rig('1014_broad_loungewear')},
  l:{name:'Lorraine',emotion:'warm',rig:rig('1380_petite_vintage80s')},
  r:{name:'Ray',emotion:'shy',rig:rig('1098_stocky_coats')},
  m:{name:'Mr. Dusk',emotion:'shy',rig:rig('2182_average_monster_mothman')},
  v:{name:'Ms. Crane',emotion:'deadpan',rig:rig('2159_plussize_monster_vampire')},
  w:{name:'Gordon',emotion:'neutral',rig:rig('2307_average_beastfolk_wolffolk')}
};
export const show=defineShow({slug:'night-rate',title:'NIGHT RATE',cast,accent:'#ff9ac1'});
export const poster={synopsis:'A by-the-book new night clerk tries to make Room 7 check out. She checked in in 1986, and the woman training him would really rather he did not knock.',genres:['Comedy','Sitcom','Supernatural'],at:42,x:618,tagline:'Checkout is at eleven.'};

const shade=(a='#0a0c1ea0')=>R(0,0,1280,720,O(640,330,840,'#00000000','#00000000',a));
const sky=(y=720)=>R(0,0,1280,y,V(0,0,0,y,'#0b0f2b','#3a2f5c'));
const stars=(n,x0,y0,w,h)=>{const at=Array.from({length:n},(_,i)=>[x0+(i*433)%w,y0+(i*277)%h]);
  return G(Array.from({length:Math.ceil(n/20)},(_,i)=>D(dots(at.slice(i*20,i*20+20),3),{fill:'#ffffffaa'})));};
// The neon sign, centred on x,y.
const moth=(x,y,s=1)=>G([D('M0 0 C-30 -40 -70 -34 -60 -4 C-70 24 -30 28 0 6 C30 28 70 24 60 -4 C70 -34 30 -40 0 0Z',{fill:'none',stroke:'#7fd8ff',strokeWidth:6}),D('M-4 -6 L-22 -36 M4 -6 L22 -36 M0 -6 V22',{fill:'none',stroke:'#7fd8ff',strokeWidth:5})],{transform:{x,y,scale:s}});
const sign=(x,y)=>[RR(x-170,y-96,340,192,18,'#141833',line('#05060f',5)),moth(x,y-48),T('BLUE MOTH',x,y+28,46,'#ff9ac1'),T('MOTOR INN',x,y+58,22,'#7fd8ff'),RR(x-92,y+66,184,24,6,'#0b0f2b'),T('VACANCY  (MOSTLY)',x,y+84,16,'#9dffb0',{maxWidth:170})];

// The front office. Staff stand left of centre behind the desk; guests come in by the door on the right.
export function lobby(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#6f9c94','#3f6660')),
  ...Array.from({length:14},(_,i)=>R(i*96+40,0,6,470,'#ffffff14')),
  R(0,470,1280,130,'#8a5a3c',line(INK,3)),...Array.from({length:12},(_,i)=>R(i*112+60,480,5,112,'#6e4530')),R(0,600,1280,120,'#7a3f4a'),R(0,596,1280,6,INK),
  // Key board
  RR(70,100,300,196,10,'#8a5a3c',line()),T('KEYS',220,128,22,'#f6e7c4'),
  ...Array.from({length:12},(_,i)=>{const x=108+(i%4)*75,y=152+Math.floor(i/4)*46;return G([C(x,y,4,'#f6e7c4'),...(i===6?[]:[C(x,y+14,7,'none',{stroke:'#e8b63f',strokeWidth:4}),R(x-2,y+20,5,14,'#e8b63f')]),T(String(i+1),x+20,y+18,13,'#f6e7c4')])}),
  // Clock, calendar
  C(520,140,52,'#f6f2e6',line()),D('M520 140 V104 M520 140 L508 106',{fill:'none',stroke:'#26343b',strokeWidth:5}),C(520,140,5,'#a3241d'),
  RR(610,100,120,112,6,'#f6f2e6',line()),R(610,100,120,30,'#a3241d'),T('DEC',670,122,19,'#ffffff'),T('26',670,190,48,'#26343b'),
  // Window with the sign outside
  RR(768,82,236,232,8,'#141833',line('#4a2f22',10)),stars(22,780,94,210,200),moth(886,150,.8),T('BLUE MOTH',886,222,34,'#ff9ac1'),T('VACANCY',886,262,22,'#9dffb0'),D('M886 82 V314',{fill:'none',stroke:'#4a2f22',strokeWidth:5}),
  // Door
  RR(1052,96,192,500,6,'#4a2f22',line()),RR(1070,116,156,250,4,'#141833',line()),stars(12,1080,130,136,220),C(1076,400,11,'#e8b63f',line(INK,2)),T('PULL',1148,450,22,'#f6e7c4'),
  shade()
]);}
// The car park. Ray's car is a separate prop.
export function lot({neon=true}={}){return art(1280,720,[
  sky(),stars(70,0,0,1280,250),
  R(520,300,760,250,V(0,300,0,550,'#b97f7a','#8c5a63'),line()),P([[500,300],[1280,300],[1280,262],[540,262]],'#5a3550',line()),
  ...[0,1,2,3].flatMap(i=>{const x=560+i*180;return [RR(x,380,70,170,4,['#3f7f86','#3f7f86','#3f7f86','#3f7f86'][i],line()),T(String(5+i),x+35,420,30,'#f6e7c4'),C(x+58,470,5,'#e8b63f'),RR(x+86,390,74,70,4,i===2?'#ffe3a4':'#2a2f55',line()),C(x+35,352,10,'#ffe9a4',{anim:{type:'pulse',speed:.2+i*.05,amplitude:1.5}})]}),
  R(236,190,18,360,'#2a2f45',line()),...(neon?sign(245,150):[]),
  R(0,550,1280,170,V(0,550,0,720,'#35384f','#1b1d2e')),R(0,546,1280,6,INK),...[0,1,2,3,4].map(i=>R(90+i*270,590,12,130,'#d9d2a855')),
  shade()
]);}
// The walkway outside Room 7.
export function walkway({open=false}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#b97f7a','#7a4a58')),...Array.from({length:18},(_,i)=>R(0,i*34+20,1280,3,'#00000018')),
  R(0,0,1280,70,'#5a3550',line()),
  RR(500,108,280,510,6,'#4a2f22',line()),
  ...(open?[RR(518,126,244,492,2,V(0,126,0,618,'#ffd9a0','#a5607a'),line()),R(540,420,200,14,'#7a4a58'),E(700,300,40,30,'#ffe9a4'),R(696,326,8,94,'#4a2f22')]
    :[RR(518,126,244,492,4,'#3f7f86',line()),C(730,390,13,'#e8b63f',line(INK,2)),C(640,300,9,'#1b2229')]),
  RR(604,150,72,86,8,'#f6e7c4',line()),T('7',640,214,60,'#a3241d'),
  RR(110,190,240,200,8,'#2a2f55',line('#4a2f22',9)),...[0,1,2,3,4,5,6].map(i=>R(118,200+i*27,224,14,'#e8c9a0')),
  C(880,230,24,'#ffe9a4',{...line(INK,3),anim:{type:'pulse',speed:.25,amplitude:2}}),E(880,230,110,110,O(880,230,110,'#ffe9a455','#ffe9a418','#ffe9a400')),
  RR(960,360,190,240,10,'#dfe6e9',line()),T('ICE',1055,430,54,'#3a6ea5'),RR(985,460,140,60,6,'#1b2229'),
  R(0,618,1280,102,'#35384f'),R(0,614,1280,6,INK),shade()
]);}
// Inside Room 7: it is still 1986 in here.
export function room7(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#c98aa0','#8d5a7c')),...Array.from({length:11},(_,i)=>R(i*124+30,0,44,600,'#ffffff12')),
  R(0,600,1280,120,'#3f6f78'),R(0,596,1280,6,INK),...Array.from({length:40},(_,i)=>C((i*173)%1280,620+(i*47)%90,4,'#e8a2bd')),
  RR(80,110,260,220,8,'#2a2f55',line('#f6e7c4',10)),stars(16,94,124,230,190),moth(210,220,.7),
  RR(430,110,190,140,6,'#f6e7c4',line()),P([[446,234],[510,150],[552,200],[578,176],[606,234]],'#5fa36a'),C(584,140,14,'#f0c44c'),
  // Bed
  RR(20,400,400,70,20,'#6b4a35',line()),RR(10,450,430,150,18,'#e86f8f',line()),RR(40,420,130,62,24,'#fff7ea',line()),D('M20 500 H430 M20 545 H430',{fill:'none',stroke:'#f4a9bd',strokeWidth:12}),
  // Television
  RR(960,330,250,190,18,'#4a3a2a',line()),RR(980,350,170,150,26,'#cfe8ff',{...line(),anim:{type:'flicker',speed:.6}}),...[0,1,2,3,4].map(i=>R(990,368+i*28,150,7,'#8fb0c8')),C(1180,380,12,'#c9d3d8',line(INK,2)),C(1180,420,12,'#c9d3d8',line(INK,2)),D('M1030 330 L990 270 M1070 330 L1130 262',{fill:'none',stroke:'#4a3a2a',strokeWidth:7}),
  RR(950,520,270,80,8,'#6b4a35',line()),
  RR(860,100,150,110,6,'#f6f2e6',line()),R(860,100,150,28,'#a3241d'),T('DEC 1986',935,122,18,'#ffffff'),T('26',935,190,46,'#26343b'),
  shade('#1a0a20a0')
]);}
// Corners for talking to the camera.
export function iceCorner(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#3a6a78','#1f3846')),
  RR(760,150,340,520,18,'#dfe6e9',line()),T('ICE',930,270,100,'#3a6ea5'),RR(810,320,240,130,10,'#1b2229',line()),T('OUT OF ORDER',930,372,28,'#f6e7c4',{maxWidth:220}),T('(it is not)',930,412,24,'#9dffb0'),
  RR(120,170,230,150,10,'#141833',line()),T('BLUE MOTH',235,240,32,'#ff9ac1',{maxWidth:200}),moth(235,280,.6),shade()
]);}
export function closet(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#8c6a52','#4c372c')),
  ...[150,330,510].flatMap(y=>[R(0,y,1280,16,'#3a281f',line()),...Array.from({length:8},(_,i)=>i===3||i===4?null:RR(30+i*160,y-74,120,70,14,['#f6f2e6','#cfe0ea','#f3d9dc'][(i+y)%3],line())).filter(Boolean)]),
  RR(940,200,240,90,6,'#f6e7c4',line()),T('COUNT THE TOWELS',1060,254,22,'#a3241d',{maxWidth:220}),shade('#10060aa0')
]);}
export function title(episode){return art(1280,720,[
  sky(),stars(90,0,0,1280,720),RR(150,100,980,480,40,'#141833',line('#ff9ac1',10)),moth(640,210,1.3),
  T('NIGHT RATE',644,384,150,'#05060f',{maxWidth:900}),T('NIGHT RATE',640,378,150,'#ff9ac1',{maxWidth:900}),R(340,414,600,5,'#7fd8ff'),T(episode.toUpperCase(),640,470,34,'#cfe8ff',{maxWidth:860}),T('CHECKOUT 11 A.M.',640,530,24,'#9dffb0')
]);}
// Full-frame insert for ledgers, bills and notes. rows: [text, size, color].
export function card(rows,{paper='#f6eed8',w=760,h=440,ruled=true}={}){let y=(720-h)/2-70;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#5a3d2c','#2e1d16')),RR(640-w/2,290-h/2,w,h,8,paper,line('#1b2229',6)),
  ...(ruled?Array.from({length:6},(_,i)=>R(640-w/2+24,190-h/2+170+i*56,w-48,2,'#9bb7d455')):[]),
  ...rows.map(([t,size,color='#26343b'])=>{y+=size*1.5;return T(t,640,Math.round(y),size,color,{maxWidth:w-60})}),
  R(0,0,1280,720,O(640,340,840,'#00000000','#00000000','#10060ab0'))
]);}

// ---- props ----
export const desk=()=>art(640,180,[RR(10,26,620,154,6,'#9c6a44',line()),RR(0,6,640,30,8,'#c08a5a',line()),...[0,1,2].map(i=>RR(36+i*198,52,170,112,8,'#8a5a3c',line('#5d3a26',3))),RR(232,66,176,44,6,'#f6e7c4',line()),T('RECEPTION',320,97,26,'#4a2f22',{maxWidth:160})]);
export const bell=()=>art(64,46,[E(32,40,30,6,'#4a2f22'),D('M8 38 C8 8 56 8 56 38Z',{fill:'#e8c257',...line()}),C(32,12,6,'#e8c257',line(INK,2))]);
export const ledger=()=>art(150,36,[RR(2,12,146,22,4,'#7a2f36',line()),P([[8,14],[74,4],[74,20],[8,26]],'#f6f2e6',line(INK,2)),P([[142,14],[76,4],[76,20],[142,26]],'#f6f2e6',line(INK,2))]);
export const lamp=()=>fx([E(0,-36,62,62,O(0,-36,62,'#ffe9a488','#ffe9a420','#ffe9a400')),P([[-30,-20],[30,-20],[18,-64],[-18,-64]],'#ffd36a',line()),R(-4,-20,8,44,'#6b4a35'),E(0,28,24,8,'#6b4a35',line())]);
export const gascan=()=>fx([RR(-30,-28,60,62,8,'#d4372c',line()),D('M-18 -28 V-44 H12 V-28',{fill:'none',stroke:'#8d201a',strokeWidth:8}),P([[18,-28],[38,-48],[46,-40],[30,-24]],'#8d201a',line(INK,2)),T('GAS',0,14,18,'#f6e7c4')]);
export const handset=()=>fx([D('M-10 -40 C-30 -20 -30 20 -10 40',{fill:'none',stroke:'#c8281e',strokeWidth:18}),C(-8,-40,13,'#c8281e',line()),C(-8,40,13,'#c8281e',line())]);
export const phone=()=>art(110,60,[RR(8,22,94,36,10,'#c8281e',line()),D('M14 16 C30 0 80 0 96 16',{fill:'none',stroke:'#8d201a',strokeWidth:13}),...[0,1,2,3].map(i=>C(34+i*14,40,5,'#f6e7c4'))]);
export const lineLight=()=>fx([RR(-38,-18,76,36,8,'#1b2229'),C(-18,0,9,'#ff6a55',{anim:{type:'blink',speed:1}}),T('7',14,8,24,'#ffffff')]);
export const bill=()=>fx([RR(-34,-44,68,88,4,'#fffdf2',line()),D('M-22 -26 H22 M-22 -10 H14 M-22 6 H22',{fill:'none',stroke:'#7b8790',strokeWidth:4}),T('$$$',0,32,20,'#a3241d')]);
export const lintRoller=()=>fx([RR(-26,-40,52,34,12,'#f6f2e6',line()),D('M0 -6 V30',{fill:'none',stroke:'#3a6ea5',strokeWidth:11})]);
export const stamp=()=>fx([RR(-30,10,60,18,4,'#6b4a35',line()),R(-9,-20,18,32,'#8a6237'),C(0,-28,17,'#8a6237',line())]);
export const manual=()=>fx([RR(-36,-46,72,92,6,'#2f5fa0',line()),R(-36,-46,12,92,'#1f3f6c'),T('MANUAL',6,-12,13,'#ffffff',{maxWidth:52}),R(-14,2,40,4,'#f6e7c4')]);
export const suitcase=()=>art(130,110,[D('M42 30 V14 H88 V30',{fill:'none',stroke:'#4a2f22',strokeWidth:9}),RR(6,28,118,80,12,'#3f9a8c',line()),R(30,28,12,80,'#f0c44c'),R(88,28,12,80,'#f0c44c'),C(66,66,13,'#e86f8f',line(INK,2))]);
export const iceBucket=()=>fx([...[[-18,-30],[4,-36],[20,-28]].map(([x,y])=>RR(x-10,y-10,20,20,4,'#cfeeff',line('#6fa8c8',2))),P([[-34,-24],[34,-24],[24,36],[-24,36]],'#b9c3c8',line()),R(-36,-28,72,10,'#dfe6e9')]);
export const car=()=>art(420,170,[D('M16 128 V92 C20 76 60 72 96 70 L140 24 C150 14 270 12 292 26 L340 70 C390 74 408 86 408 104 V128Z',{fill:'#5f8a5a',...line()}),P([[150,34],[208,30],[208,70],[114,70]],'#9fc4d8',line()),P([[222,30],[276,34],[322,70],[222,70]],'#9fc4d8',line()),R(16,108,392,8,'#c9d3d8'),...[100,320].flatMap(x=>[C(x,132,34,'#1b2229'),C(x,132,15,'#c9d3d8')]),RR(392,86,20,16,4,'#ffe9a4',line(INK,2))]);
export const roomKey=()=>fx([C(0,-14,14,'none',{stroke:'#e8b63f',strokeWidth:7}),R(-4,-2,8,34,'#e8b63f',line(INK,2)),R(4,16,10,6,'#e8b63f'),R(4,26,8,6,'#e8b63f')]);
export const stampMark=()=>fx([RR(-220,-48,440,96,12,'none',{stroke:'#c8281ecc',strokeWidth:9}),T('CHECKED OUT',0,22,60,'#c8281e',{maxWidth:410})]);
export const regCard=()=>fx([RR(-42,-32,84,64,4,'#fffdf2',line()),R(-32,-22,64,10,'#2f5fa0'),D('M-30 0 H30 M-30 12 H18',{fill:'none',stroke:'#7b8790',strokeWidth:4})]);
