// DETENTION FM: a school radio station run out of after-school detention.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;

export const cast={
  n:{name:'Noor',emotion:'neutral',rig:rig('0815_slim_mechanic')},
  t:{name:'Theo',emotion:'nervous',rig:rig('1084_slim_vintage20s')},
  b:{name:'Benny',emotion:'warm',rig:rig('014_plussize_techwear')},
  j:{name:'Jules',emotion:'excited',rig:rig('0779_tall_skate')},
  g:{name:'Mrs. Gable',emotion:'deadpan',rig:rig('0356_average_studio_artist')},
  a:{name:'Principal Ashby',emotion:'neutral',rig:rig('152_broad_vintage70s')},
  c:{name:'Caller',emotion:'neutral',rig:rig('200_broad_retro_tech')}
};
export const show=defineShow({slug:'detention-fm',title:'DETENTION FM',cast,accent:'#f2a93b'});
export const poster={synopsis:'Detention moves into the old radio booth. The rule is no talking. Nothing says anything about broadcasting.',genres:['Drama','Teen','Coming of age'],at:63.72,x:640,tagline:'You are not in trouble.'};

const PLUM='#4b2a4f',MUSTARD='#e0a43a',RUST='#c4582f',CREAM='#f7ead0',TEAL='#2f7f7a';
const shade=(a='#1c0c2290')=>R(0,0,1280,720,O(640,330,860,'#00000000','#00000000',a));
const foam=(x0,y0,cols,rows)=>Array.from({length:cols*rows},(_,i)=>{const x=x0+(i%cols)*74,y=y0+Math.floor(i/cols)*74,h=(i+Math.floor(i/cols))%2;
  return G([RR(x,y,70,70,8,h?RUST:MUSTARD),D(h?`M${x+10} ${y+18} H${x+60} M${x+10} ${y+35} H${x+60} M${x+10} ${y+52} H${x+60}`:`M${x+18} ${y+10} V${y+60} M${x+35} ${y+10} V${y+60} M${x+52} ${y+10} V${y+60}`,{fill:'none',stroke:'#0000002e',strokeWidth:7})]);});

export function booth(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#7a4a6a','#4b2a4f')),
  ...foam(30,70,4,4),...foam(930,70,2,3),
  // high window onto the lot
  RR(400,92,330,150,10,V(0,92,0,242,'#ffd9a0','#f08a5a'),line('#2c1830',10)),R(408,200,314,36,'#6a4a5e'),RR(440,176,80,32,12,TEAL,line(INK,2)),RR(600,184,70,26,10,CREAM,line(INK,2)),D('M565 92 V242',{fill:'none',stroke:'#2c1830',strokeWidth:6}),
  // poster and clock
  RR(770,96,130,170,6,CREAM,line()),C(835,160,38,TEAL),C(835,160,13,CREAM),T('WLHS',835,230,30,PLUM),T('88.1 FM',835,254,19,RUST),
  C(1170,130,42,CREAM,line()),D('M1170 130 V102 M1170 130 L1190 142',{fill:'none',stroke:INK,strokeWidth:5}),
  // door
  RR(1100,200,150,420,6,TEAL,line()),RR(1122,230,106,130,4,'#ffd9a0',line()),C(1122,420,10,MUSTARD,line(INK,2)),
  R(0,600,1280,120,'#6b4a35'),R(0,596,1280,6,INK),...Array.from({length:10},(_,i)=>R(i*132+60,604,4,116,'#00000030')),
  shade()
]);}
// Jules at the big window.
export function windowWall(){return art(1280,720,[
  R(0,0,1280,720,'#4b2a4f'),...foam(930,80,4,5),
  RR(90,80,780,440,16,V(0,80,0,520,'#8ec9d8','#ffd9a0'),line('#2c1830',16)),C(720,180,56,'#ffe9a4'),
  G([E(250,170,90,34,'#ffffffdd'),E(310,152,60,34,'#ffffffdd')],{anim:{type:'float',speed:.15,amplitude:6}}),
  R(98,420,764,92,'#6a4a5e'),...[0,1,2,3].flatMap(i=>[RR(130+i*185,390,130,44,16,[TEAL,RUST,CREAM,MUSTARD][i],line()),C(158+i*185,436,15,INK),C(232+i*185,436,15,INK)]),
  D('M480 80 V520',{fill:'none',stroke:'#2c1830',strokeWidth:10}),shade()
]);}
// Principal Ashby's parked car, seen from the windshield.
export function carInside(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#f4b27a','#8c5a7a')),R(0,240,1280,200,'#7a4a5e'),...[0,1,2,3,4,5].map(i=>RR(70+i*205,280,90,80,6,'#ffd9a0',line())),
  RR(330,150,620,570,90,'#5a3550',line(INK,6)),RR(370,190,540,330,50,'#8a6a8e',line()),
  P([[0,0],[1280,0],[1280,70],[0,70]],'#2c1830'),P([[0,0],[120,0],[250,720],[0,720]],'#2c1830'),P([[1280,0],[1160,0],[1030,720],[1280,720]],'#2c1830'),
  shade()
]);}
export const wheel=()=>fx([C(0,0,165,'none',{stroke:INK,strokeWidth:36}),D('M-150 20 H150 M0 20 V160',{fill:'none',stroke:INK,strokeWidth:26}),C(0,20,42,PLUM,line())]);
export function dash(){return art(1280,200,[RR(0,30,1280,190,40,'#3a2140',line(INK,5)),RR(900,70,250,80,12,'#1b2229'),T('88.1 FM',1025,122,36,'#8affc1')]);}
export function title(sub){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#f2a93b','#c4582f')),
  ...[0,1,2,3,4].map(i=>C(640,330,120+i*120,'none',{stroke:'#f7ead055',strokeWidth:10,anim:{type:'pulse',speed:.3,amplitude:.6,phase:i/5}})),
  RR(170,150,940,390,36,PLUM,line(INK,8)),
  T('DETENTION FM',646,306,118,INK,{maxWidth:860}),T('DETENTION FM',640,300,118,CREAM,{maxWidth:860}),
  R(260,344,760,70,'#f7ead022'),...Array.from({length:39},(_,i)=>R(270+i*19.4,i%5?368:354,4,i%5?22:44,CREAM)),R(712,346,8,68,'#ff5a45'),
  T(sub.toUpperCase(),640,468,36,'#f2c96b',{maxWidth:820}),T('YOU ARE NOT IN TROUBLE',640,514,24,'#9fe0d8',{maxWidth:820})
]);}
export function card(rows,{paper=CREAM,w=780,h=430}={}){let y=(720-h)/2-70;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#6b3a5e','#2c1830')),RR(640-w/2,290-h/2,w,h,10,paper,line(INK,6)),
  ...rows.map(([t,size,color='#2c1830'])=>{y+=size*1.55;return T(t,640,Math.round(y),size,color,{maxWidth:w-60})}),shade('#10060ab0')
]);}
// The wall lamp, huge.
export function lampInsert(lit){return art(1280,720,[
  R(0,0,1280,720,'#4b2a4f'),...foam(30,40,3,7),...foam(1020,40,3,7),
  ...(lit?[E(640,300,460,270,O(640,300,460,'#ff5a4577','#ff5a4522','#ff5a4500'))]:[]),
  RR(370,190,540,220,28,lit?'#d8362c':'#4a2a30',line(INK,10)),T('ON AIR',640,348,132,lit?'#fff3d6':'#7a5a5e',{maxWidth:470}),shade()
]);}
// The wall speaker the principal talks through.
export function speaker(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#2f7f7a','#1f4f55')),...Array.from({length:14},(_,i)=>R(i*96,0,3,720,'#00000022')),
  RR(440,90,400,400,30,'#8a6237',line(INK,8)),C(640,290,160,CREAM,line(INK,5)),...Array.from({length:9},(_,i)=>R(510,200+i*22,260,9,'#6b4a35')),
  G([D('M890 200 C930 250 930 330 890 380 M940 160 C1000 240 1000 340 940 420 M390 200 C350 250 350 330 390 380 M340 160 C280 240 280 340 340 420',{fill:'none',stroke:CREAM,strokeWidth:11})],{anim:{type:'blink',speed:1}}),shade()
]);}
// The booth storage shelf, where the tapes are.
export function shelf(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#8a5a3c','#4c2f2a')),
  ...[190,360,530].flatMap(y=>[R(0,y,1280,18,'#3a2420',line()),...Array.from({length:22},(_,i)=>R(30+i*56,y-110-(i*7)%26,40,110+(i*7)%26,[TEAL,RUST,MUSTARD,PLUM,CREAM][(i+y)%5],line(INK,2)))]),shade()
]);}

// ---- props ----
export const desk=()=>art(860,176,[RR(14,24,832,152,10,PLUM,line()),RR(0,4,860,30,10,'#8a5a3c',line()),...[0,1,2,3,4,5,6,7].map(i=>RR(40+i*101,52,70,108,8,'#63386a')),RR(330,70,200,54,8,CREAM,line()),T('WLHS  88.1',430,108,30,PLUM,{maxWidth:180})]);
export const mic=()=>art(70,110,[R(31,52,8,52,'#59636b',line(INK,2)),E(35,104,28,6,'#2c1830'),RR(14,6,42,58,20,'#c9d3d8',line()),D('M18 24 H52 M18 36 H52 M18 48 H52',{fill:'none',stroke:'#59636b',strokeWidth:4})]);
export const mixer=()=>art(150,50,[RR(2,12,146,36,6,'#2c1830',line()),...[0,1,2,3,4].map(i=>G([R(18+i*26,18,4,24,'#59636b'),RR(12+i*26,20+(i*9)%16,16,8,2,MUSTARD)]))]);
export const tapeDeck=()=>art(120,70,[RR(2,4,116,64,8,'#c9d3d8',line()),RR(14,12,92,30,4,'#2c1830'),C(40,27,9,CREAM),C(80,27,9,CREAM),...[0,1,2,3].map(i=>RR(22+i*20,50,14,10,2,'#59636b'))]);
export const onAir=lit=>fx([...(lit?[E(0,0,130,70,O(0,0,130,'#ff5a4588','#ff5a4522','#ff5a4500'))]:[]),RR(-80,-32,160,64,10,lit?'#d8362c':'#4a2a30',line()),T('ON AIR',0,13,36,lit?'#fff3d6':'#7a5a5e',{maxWidth:140})]);
export const chips=()=>fx([P([[-32,-38],[32,-38],[26,40],[-26,40]],'#3a9ad8',line()),D('M-30 -28 H30',{fill:'none',stroke:CREAM,strokeWidth:5}),T('CHIPS',0,8,18,'#ffffff',{maxWidth:46})]);
export const sheetPan=()=>fx([RR(-62,-40,124,80,10,'#b9c3c8',line()),RR(-50,-28,100,56,6,'#8f9aa1')]);
export const slip=()=>fx([RR(-32,-42,64,84,4,'#ffd9e0',line()),D('M-20 -22 H20 M-20 -6 H20 M-20 10 H8',{fill:'none',stroke:'#7b5a70',strokeWidth:4})]);
export const handbook=()=>fx([RR(-34,-44,68,88,5,TEAL,line()),R(-34,-44,11,88,'#1f4f55'),T('HANDBOOK',5,-10,12,'#ffffff',{maxWidth:50})]);
export const cassette=()=>fx([RR(-42,-28,84,56,6,CREAM,line()),RR(-30,-18,60,16,3,RUST),C(-18,10,8,INK),C(18,10,8,INK)]);
export const phone=()=>art(100,56,[RR(8,20,84,34,10,'#2f7f7a',line()),D('M14 14 C30 0 70 0 86 14',{fill:'none',stroke:'#1f4f55',strokeWidth:13})]);
export const handset=()=>fx([D('M-10 -36 C-30 -18 -30 18 -10 36',{fill:'none',stroke:TEAL,strokeWidth:17}),C(-8,-36,12,TEAL,line()),C(-8,36,12,TEAL,line())]);
export const gum=()=>fx([C(0,0,30,'#ff8fc4',line()),E(-9,-10,9,6,'#ffffffaa')]);
