// HENCH: the staff of a mid-tier volcano lair would like a word.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

export const cast={
  d:{name:'Dennis',emotion:'nervous',rig:rig('1939_average_military_surplus','1185_plussize_retro_computing')},
  r:{name:'Brenda',emotion:'deadpan',rig:rig('0692_petite_military_surplus')},
  g:{name:'Gus',emotion:'warm',rig:rig('2126_average_monster_ogre')},
  b:{name:'Baron Ashgrave',emotion:'confident',rig:rig('2143_average_monster_vampire')},
  i:{name:'Inspector Mabb',emotion:'deadpan',rig:rig('0347_plussize_retro_computing')}
};
export const show=defineShow({slug:'hench',title:'HENCH',cast,accent:'#ff8a3d'});

export const poster={synopsis:"A volcano lair's henchmen try to unionise. Their new shop steward has never said no to anyone, and their villain boss takes it very personally.",genres:['Comedy','Sitcom','Workplace'],at:210.5,x:710,tagline:'Evil has no dental plan.'};

// ---- shared scenery ----
const rock=(seed,y0,fill,h=90,step=106)=>P([[0,0],...Array.from({length:14},(_,i)=>[Math.min(1280,i*step),y0+((i*seed)%7)*h/7]),[1280,0]],fill,line('#1b2229',4));
const lava=(y,h)=>[R(0,y,1280,h,V(0,y,0,y+h,'#ffd45a','#ff7a1f','#c2321a'),line('#1b2229',3)),...Array.from({length:9},(_,i)=>E(70+i*142,y+8+(i%3)*5,34,7,'#ffe9a4',{anim:{type:'pulse',speed:.25+(i%3)*.08,amplitude:3,phase:i/9}}))];
const stripes=(x,y,w)=>[R(x,y,w,16,'#e8b63f',line(INK,2)),...Array.from({length:Math.ceil(Math.floor(w/28)/20)},(_,k)=>D(Array.from({length:Math.min(20,Math.floor(w/28)-k*20)},(_,i)=>`M${x+(k*20+i)*28+4} ${y+16} l12 -16 h10 l-12 16Z`).join(' '),{fill:INK}))];
const floor=(top='#6b5a55',bottom='#3c2f30')=>[R(0,590,1280,130,V(0,590,0,720,top,bottom),line('#1b2229',4)),D('M0 634 H1280 M0 682 H1280 M160 590 L110 720 M420 590 L400 720 M680 590 L680 720 M940 590 L970 720 M1160 590 L1210 720',{fill:'none',stroke:'#2a2022',strokeWidth:3})];
const emblem=(x,y,s=1)=>G([P([[-60,40],[0,-62],[60,40]],'#2a1b1e',line('#e8b63f',5)),P([[-16,-34],[0,-62],[16,-34],[5,-40],[0,-28],[-7,-40]],'#ff7a1f'),T('A',0,30,44,'#e8b63f')],{transform:{x,y,scale:s}});
const banner=(x)=>[RR(x-62,96,124,250,6,V(0,96,0,346,'#8c2430','#541520'),line()),P([[x-62,344],[x,384],[x+62,344]],'#541520',line()),R(x-76,86,152,16,'#c9a14a',line()),emblem(x,200,.8),T('SERVE',x,290,24,'#f0d9a0'),T('(happily)',x,318,17,'#f0d9a0')];

// The main hall. `open` shows the trapdoor as a hole.
export function hall({open=false,sign=true}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#3a2730','#6a3428','#a4502a')),
  rock(5,60,'#2a1d24'),
  // Window into the crater
  RR(440,120,400,300,150,V(0,120,0,420,'#2a0f14','#b63a1c','#ffb03a'),line('#1b2229',8)),D('M452 340 Q540 300 640 344 Q740 388 828 332 V408 H452Z',{fill:'#ff7a1f'}),
  ...Array.from({length:10},(_,i)=>C(480+(i*131)%320,180+(i*67)%170,3+i%3,'#ffd45a',{anim:{type:'float',speed:.2+(i%4)*.07,amplitude:16,phase:i/10}})),
  D('M640 122 V420 M446 270 H834',{fill:'none',stroke:'#4a3a3c',strokeWidth:9}),
  ...banner(240),...banner(1040),
  // Catwalk and lava channel
  ...lava(510,80),R(0,470,1280,10,'#59494b',line()),...Array.from({length:17},(_,i)=>R(14+i*80,478,8,104,'#59494b',line(INK,2))),
  ...floor(),
  // Trapdoor
  P([[840,626],[1080,626],[1116,712],[816,712]],open?'#0b0607':'#7d6a62',line('#e8b63f',7)),
  ...(open?[P([[842,628],[860,628],[838,710],[820,710]],'#59494b'),D('M1078 628 l-26 40 l8 30',{fill:'none',stroke:'#c9b28a',strokeWidth:5})]:[D('M966 626 V712',{fill:'none',stroke:INK,strokeWidth:4}),C(948,668,9,'#3c2f30',line()),C(984,668,9,'#3c2f30',line())]),
  ...(sign?[R(1150,470,10,130,'#59494b',line()),RR(1076,396,162,82,8,'#f0e6c8',line()),T('OPEN DOOR',1157,428,21,'#8c2430'),T('POLICY',1157,456,21,'#8c2430')]:[]),
  R(0,0,1280,720,O(640,330,820,'#ff9a3a14','#00000000','#12060890'))
]);}
// The shark tank, with or without its water.
export function tankRoom({drained=false}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#2b2230','#48303a')),rock(3,46,'#211820'),
  RR(150,96,980,460,14,'#59494b',line('#1b2229',6)),
  R(174,118,932,416,drained?V(0,118,0,534,'#223038','#3b4a50'):V(0,118,0,534,'#3fb0b8','#1f6f8c','#123a58'),line()),
  ...(drained?[D('M180 250 H1100 M180 390 H1100',{fill:'none',stroke:'#5b7078',strokeWidth:3}),E(700,520,190,14,'#2f6f7c')]
    :[D('M174 150'+' q29 -18 58 0 q29 18 58 0'.repeat(8),{fill:'none',stroke:'#bfeef0',strokeWidth:5}),...Array.from({length:12},(_,i)=>C(210+(i*233)%860,190+(i*97)%300,4+i%3*2,'none',{stroke:'#bfeef0',strokeWidth:2,anim:{type:'float',speed:.3+(i%3)*.1,amplitude:20,phase:i/12}})),
      D('M220 534 q10 -70 -8 -120 M252 534 q-14 -50 6 -86 M1050 534 q-10 -80 12 -130',{fill:'none',stroke:'#3f9a5c',strokeWidth:11}),E(980,526,60,22,'#59494b',line())]),
  D('M200 130 L300 130 L220 520 L190 520Z',{fill:'#ffffff18'}),
  RR(490,60,300,54,8,'#f0e6c8',line()),T('TANK OF CONSEQUENCES',640,95,22,'#8c2430',{maxWidth:276}),
  ...stripes(150,556,980),...floor('#5c5058','#332a30'),
  R(0,0,1280,720,O(640,330,820,'#00000000','#00000000','#0a0408a0'))
]);}
// Where the staff are allowed to be people.
export function breakRoom(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#8a7268','#5f4a47')),rock(4,40,'#3a2a2c',56),
  // Lockers
  ...[0,1,2].flatMap(i=>[R(40+i*92,180,86,400,'#5d7f86',line()),D(`M${58+i*92} 214 h50 M${58+i*92} 232 h50`,{fill:'none',stroke:'#2f474d',strokeWidth:5}),RR(56+i*92,268,54,26,4,'#f0e6c8',line(INK,2)),T(['#14','#7','GUS'][i],83+i*92,287,17,'#26343b'),C(112+i*92,390,6,'#c9d3d8',line(INK,2))]),
  // Corkboard
  RR(470,150,340,210,8,'#b08a58',line('#4a3320',6)),
  ...[[490,170,140,'LAVA IS NOT','A BIN','#fff7df'],[650,176,140,'BIRTHDAYS:','ALL OF YOU','#dff0ff'],[500,268,130,'WHOSE','SANDWICH','#ffe1dc'],[650,266,138,'SMILE!','HE CAN SEE','#e5f6d8']].flatMap(([x,y,w,a,b,c])=>[R(x,y,w,76,c,line(INK,2)),C(x+w/2,y+6,5,'#c8281e'),T(a,x+w/2,y+36,17,'#26343b',{maxWidth:w-12}),T(b,x+w/2,y+60,17,'#26343b',{maxWidth:w-12})]),
  // Counter and kettle
  RR(920,430,330,150,8,'#6a4a3a',line()),R(910,420,350,20,'#c9b28a',line()),RR(1130,352,66,68,16,'#c9d3d8',line()),D('M1196 366 q28 10 0 40',{fill:'none',stroke:INK,strokeWidth:8}),
  RR(960,388,34,32,5,'#ff8a3d',line()),RR(1004,388,34,32,5,'#f6f2e6',line()),
  RR(940,180,270,90,8,'#26343b',line()),T('DAYS SINCE SOMEONE',1075,214,19,'#dfe6e9',{maxWidth:240}),T('FELL IN: 2',1075,250,28,'#ff8a3d'),
  ...floor('#7a665c','#43343a'),
  R(0,0,1280,720,O(640,320,820,'#ffcf8a18','#00000000','#10080a80'))
]);}
// The Baron's study.
export function office(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#4a1f2c','#2a121c')),D(Array.from({length:16},(_,i)=>`M${40+i*82} 0 V590`).join(' '),{fill:'none',stroke:'#5c2a38',strokeWidth:14}),
  // Window
  RR(80,110,230,300,110,V(0,110,0,410,'#2a0f14','#b63a1c','#ffb03a'),line('#1b2229',8)),P([[96,400],[170,270],[196,292],[226,262],[296,400]],'#2a1b1e'),C(198,240,18,'#ffd45a88',{anim:{type:'pulse',speed:.3,amplitude:6}}),
  // Portrait of himself
  G([  RR(520,70,240,270,10,'#c9a14a',line('#1b2229',5)),R(538,88,204,234,'#2f4658',line()),C(640,180,46,'#e6dfe0',line()),P([[592,170],[600,124],[640,142],[680,124],[688,170],[662,146],[640,160],[618,146]],INK),D('M620 180 h10 M650 180 h10 M620 206 q20 14 40 0',{fill:'none',stroke:INK,strokeWidth:4}),P([[566,320],[590,230],[640,262],[690,230],[714,320]],'#8c2430',line()),T('ME, AT WORK',640,364,20,'#f0d9a0'),P([[624,208],[629,222],[634,211]],'#ffffff'),P([[646,211],[651,222],[656,208]],'#ffffff')],{transform:{x:0,y:44}}),
  // Shelves
  ...[180,280].flatMap((y,j)=>[R(950,y+60,280,14,'#7a4a34',line()),...Array.from({length:8},(_,i)=>R(964+i*32,y+((i*3+j)%4)*5,24,60-((i*3+j)%4)*5,['#8c2430','#2f6f7c','#c9a14a','#5c4a7a'][(i+j)%4],line(INK,2)))]),
  RR(1010,420,160,60,8,'#f0e6c8',line()),T('WORLD\'S #7 BOSS',1090,458,17,'#8c2430',{maxWidth:146}),
  ...floor('#5a2a30','#2a121c'),
  R(0,0,1280,720,O(640,300,800,'#ffb03a14','#00000000','#0c0408a8'))
]);}
// Looking down into the empty tank.
export function pit(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#0e1418','#2f454c')),
  ...[0,1,2,3,4,5].map(i=>R(0,80+i*96,1280,4,'#3f5a62')),...[0,1,2,3,4,5,6,7].map(i=>R(60+i*170,0,4,590,'#3f5a62')),
  P([[470,0],[810,0],[900,330],[380,330]],'#ffcf8a14'),RR(500,-20,280,84,8,'#c2633a',line('#e8b63f',7)),D('M742 60 l18 50 l-10 30',{fill:'none',stroke:'#c9b28a',strokeWidth:6}),
  ...floor('#4a5c60','#243034'),E(1080,650,80,14,'#2f6f7c'),E(190,668,110,12,'#2f6f7c'),
  R(0,0,1280,720,O(640,360,760,'#00000000','#00000000','#04080cc0'))
]);}
export function title(episode){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#1a0c14','#4a1a20','#a4401f')),
  P([[180,720],[500,250],[570,286],[640,240],[712,288],[782,250],[1100,720]],'#2a1b1e',line('#0c0608',5)),
  D('M500 250 L570 286 L640 240 L712 288 L782 250 C740 214 540 214 500 250Z',{fill:'#ff7a1f'}),D('M580 284 C570 350 610 380 590 450 M700 284 C720 330 690 360 710 400',{fill:'none',stroke:'#ff7a1f',strokeWidth:12}),
  ...Array.from({length:18},(_,i)=>C(520+(i*173)%260,60+(i*71)%180,3+i%4,'#ffd45a',{anim:{type:'float',speed:.2+(i%5)*.06,amplitude:18,phase:i/18}})),
  T('HENCH',646,446,160,'#0c0608'),T('HENCH',640,438,160,'#ffe9c4'),...stripes(360,478,560),RR(330,512,620,50,8,'#0c0608cc'),T(episode.toUpperCase(),640,547,30,'#ffb46a',{maxWidth:590})
]);}

// ---- props (art() anchors bottom centre; fx() at its own 0,0) ----
export const shark=({badge=false,sad=false}={})=>fx([G([
  P([[96,-6],[158,-52],[146,0],[160,44],[96,14]],'#6f8794',line()),
  D('M-150 6 C-110 -52 30 -60 110 -6 C50 40 -80 52 -150 6Z',{fill:V(0,-50,0,44,'#8aa4b1','#6f8794'),...line()}),
  D('M-140 14 C-90 46 30 40 90 10 C20 24 -80 26 -140 14Z',{fill:'#e8eef0'}),
  P([[-20,-40],[16,-94],[40,-38]],'#6f8794',line()),P([[-30,26],[0,70],[18,30]],'#5c7481',line()),
  C(-102,-10,9,'#ffffff',line(INK,2)),C(-103,sad?-7:-10,4,INK),...(sad?[D('M-116 -24 L-92 -18',{fill:'none',stroke:INK,strokeWidth:4})]:[]),
  D(sad?'M-138 24 q22 -14 46 -2':'M-142 14 q26 16 54 6',{fill:'none',stroke:INK,strokeWidth:4}),
  D('M-60 -6 q-8 14 0 28 M-46 -8 q-8 14 0 28',{fill:'none',stroke:'#4a5f6b',strokeWidth:3}),
  ...(badge?[C(-30,6,20,'#ff8a3d',line()),T('YES',-30,12,15,'#2a1b1e')]:[])
],{anim:{type:'float',speed:.22,amplitude:6}})]);
export const pool=()=>fx([E(0,-34,170,26,'#bfeef0',line()),D('M-170 -34 C-166 40 -130 56 0 56 C130 56 166 40 170 -34 C130 -2 -130 -2 -170 -34Z',{fill:'#e8543f',...line()}),D('M-116 -8 V44 M-40 -2 V54 M40 -2 V54 M116 -8 V44',{fill:'none',stroke:'#f6f2e6',strokeWidth:16})]);
export const sandwich=()=>fx([P([[-38,18],[0,-30],[38,18]],'#f0c987',line()),D('M-30 12 H30',{fill:'none',stroke:'#4fa35c',strokeWidth:7}),D('M-33 17 H33',{fill:'none',stroke:'#c8281e',strokeWidth:5})]);
export const clipboard=()=>art(64,84,[RR(2,8,60,74,5,'#8a6237',line()),R(9,18,46,58,'#f6f2e6'),RR(20,2,24,14,4,'#b9c3c8',line(INK,2)),D('M15 32H48 M15 42H44 M15 52H48 M15 62H36',{fill:'none',stroke:'#5b6a72',strokeWidth:3})]);
export const badge=()=>fx([RR(-32,-14,64,30,6,'#ff8a3d',line()),T('STEWARD',0,6,13,'#1b2229',{maxWidth:58})]);
export const lever=(pulled=false,tagged=false)=>art(160,230,[RR(24,180,112,50,8,'#59494b',line()),...stripes(34,190,92),
  D(pulled?'M80 190 L140 90':'M80 190 L52 40',{fill:'none',stroke:'#aab5ba',strokeWidth:16}),C(pulled?142:50,pulled?86:36,24,'#c8281e',line()),
  ...(tagged?[D('M62 46 L112 66',{fill:'none',stroke:'#c9b28a',strokeWidth:3}),RR(84,56,74,56,6,'#e8231a',line()),T('OUT OF',121,80,14,'#ffffff'),T('ORDER',121,101,17,'#ffffff')]:[])]);
export const cape=()=>fx([D('M-44 -296 C-84 -200 -126 -80 -130 -12 C-84 4 -54 -20 -26 0 C4 -20 40 4 62 -8 C86 4 112 -2 130 -12 C126 -80 84 -200 44 -296Z',{fill:V(-130,0,130,0,'#6a1b2a','#b3303f','#6a1b2a'),...line()}),P([[-44,-290],[-86,-350],[-18,-312]],'#8c2430',line()),P([[44,-290],[86,-350],[18,-312]],'#8c2430',line())]);
export const clasp=()=>fx([D('M-34 -6 Q0 16 34 -6',{fill:'none',stroke:'#e8b63f',strokeWidth:6}),C(-34,-6,9,'#e8b63f',line(INK,2)),C(34,-6,9,'#e8b63f',line(INK,2))]);
export const teacup=()=>fx([E(0,18,34,8,'#e8eef0',line(INK,2)),D('M-22 -14 H22 C22 8 12 16 0 16 C-12 16 -22 8 -22 -14Z',{fill:'#f6f2e6',...line()}),D('M22 -8 q18 2 -2 18',{fill:'none',stroke:INK,strokeWidth:4}),D('M-6 -22 q-8 -10 0 -20 M10 -22 q-8 -10 0 -20',{fill:'none',stroke:'#ffffffbb',strokeWidth:4})]);
export const scones=()=>fx([E(0,14,62,13,'#e8eef0',line()),...[[-28,2],[24,4],[-2,-10]].flatMap(([x,y])=>[E(x,y,22,16,'#d9a85c',line()),E(x,y-7,17,7,'#f0c987')])]);
export const desk=()=>art(520,170,[RR(0,0,520,34,8,'#7a3f30',line('#1b2229',4)),R(24,34,472,132,V(0,34,0,166,'#5a2c24','#3a1a18'),line()),RR(200,56,120,86,6,'none',{stroke:'#c9a14a',strokeWidth:5}),P([[232,128],[260,70],[288,128]],'#c9a14a')]);
export const lanyard=()=>fx([D('M-26 -40 L0 14 L26 -40',{fill:'none',stroke:'#3fb0b8',strokeWidth:8}),RR(-20,10,40,50,5,'#f6f2e6',line()),T('#14',0,42,17,'#26343b')]);
export const card=(rows,{paper='#f0e6c8',w=760,h=440,bg=['#3a2730','#160c10']}={})=>{let y=(720-h)/2-40;return art(1280,720,[R(0,0,1280,720,V(0,0,0,720,...bg)),RR(640-w/2,320-h/2,w,h,10,paper,line('#1b2229',6)),...rows.map(([t,size,color='#26343b'])=>{y+=size*1.42;return t.trim()?T(t,640,Math.round(y),size,color,{maxWidth:w-60}):R(0,0,1,1,paper)}),R(0,0,1280,720,O(640,340,820,'#00000000','#00000000','#04080cb0'))]);};
