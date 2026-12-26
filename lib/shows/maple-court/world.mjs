// MAPLE COURT: retirement-home heists against a very cheerful activities director.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

export const cast={
  v:{name:'Viv',emotion:'deadpan',rig:rig('0558_average_vintage70s')},
  i:{name:'Mr. Ito',emotion:'neutral',rig:rig('0378_slim_loungewear')},
  p:{name:'Pearl',emotion:'warm',rig:rig('0222_plussize_cottagecore')},
  s:{name:'Stan',emotion:'neutral',rig:rig('0352_tall_knitwear')},
  d:{name:'Darren',emotion:'excited',rig:rig('1126_broad_tailored')}
};
export const show=defineShow({slug:'maple-court',title:'MAPLE COURT',cast,accent:'#e8b04a'});

export const poster={synopsis:'When a cheerful activities director confiscates a kettle, four retirement home residents plan the job of their lives.',genres:['Comedy','Heist','Sitcom'],at:57,x:640,tagline:'They want the kettle back.'};

const vignette=(c='#1a0f0888',cx=640,cy=330)=>R(0,0,1280,720,O(cx,cy,820,'#00000000','#00000000',c));
const floor=(y,a,b)=>[R(0,y,1280,720-y,V(0,y,0,720,a,b)),R(0,y-6,1280,8,INK),...[0,1,2,3,4,5,6,7].map(i=>D(`M${i*190-20} ${y+2} L${(i*190-20-640)*1.5+640} 720`,{fill:'none',stroke:'#00000030',strokeWidth:3}))];
const frameAt=(x,y,w,h,fill)=>[RR(x,y,w,h,4,'#8a5a30',line()),R(x+10,y+10,w-20,h-20,fill)];

export function dayroom({disco=false}={}){return art(1280,720,[
  R(0,0,1280,560,V(0,0,0,560,'#f3e3c4','#e2c99c')),
  ...Array.from({length:16},(_,i)=>R(i*84+20,0,18,430,'#e9d3a8')),R(0,430,1280,130,'#b9855a'),R(0,424,1280,12,'#8a5a30'),
  // Window
  RR(80,90,270,260,6,'#8a5a30',line()),R(94,104,242,232,V(0,104,0,336,'#bfe3f2','#e8f6e0')),E(150,330,90,60,'#7fae6a'),E(270,340,100,70,'#6b9a58'),D('M215 104 V336 M94 220 H336',{fill:'none',stroke:'#8a5a30',strokeWidth:10}),
  D('M70 80 C90 200 70 300 96 372 L60 372 V80Z M360 80 C340 200 360 300 334 372 L370 372 V80Z',{fill:'#a8483c',...line()}),
  // Notice board
  RR(930,100,270,240,6,'#8a5a30',line()),R(944,114,242,212,'#c99a62'),T('WHAT\'S ON!',1065,148,26,'#5a2a1a'),
  R(960,170,96,128,'#fff8e4'),R(1068,166,100,70,'#ffd9e0'),R(1072,246,94,70,'#d8f0d0'),T('KAZOO',1008,200,20,'#a3241d'),T('SIGN UP',1008,224,16,'#26343b'),T('BINGO',1118,208,20,'#26343b'),T('CHAIR DISCO',1119,278,13,'#26343b',{maxWidth:86}),T('THU 2PM',1119,300,13,'#26343b'),
  ...[[1008,174],[1118,170],[1119,250]].map(([x,y])=>C(x,y,6,'#c8281e',line(INK,2))),
  RR(440,70,400,62,8,disco?'#3a2350':'#2f6a55',line()),T(disco?'CHAIR DISCO!':'MAPLE COURT',640,113,36,'#ffe9b0',{maxWidth:370}),
  ...frameAt(520,180,100,130,'#9ab8c0'),...frameAt(660,190,100,110,'#c8b890'),C(570,235,24,'#e8c8a8'),E(710,255,30,22,'#7a9a5a'),
  // Armchairs along the back
  ...[150,480,830,1150].flatMap(x=>[RR(x-80,372,160,150,36,'#5f7f6a',line()),RR(x-100,444,42,96,16,'#6f917a',line()),RR(x+58,444,42,96,16,'#6f917a',line()),RR(x-58,470,116,60,14,'#7aa088',line())]),
  ...floor(560,'#a9744c','#7a4e30'),
  ...(disco?[R(0,0,1280,720,'#2a124088'),D('M640 0 V70',{fill:'none',stroke:'#c9d3d8',strokeWidth:4}),
    ...Array.from({length:26},(_,i)=>C((i*353+60)%1240+20,(i*197+30)%520+20,12+i%3*5,['#ff6aa0aa','#5eb7e6aa','#ffd860aa','#67d391aa'][i%4],{anim:{type:'flicker',speed:.35+(i%3)*.1,phase:i/26}}))]:[]),
  vignette()
]);}
export const mirrorBall=()=>fx([D('M0 -130 V-60',{fill:'none',stroke:'#c9d3d8',strokeWidth:5}),C(0,0,64,O(-20,-24,100,'#ffffff','#9aa8c0','#3a3a60'),line()),D('M-64 0 H64 M-56 -30 H56 M-56 30 H56 M0 -64 V64 M-32 -55 C-46 -20 -46 20 -32 55 M32 -55 C46 -20 46 20 32 55',{fill:'none',stroke:'#1b222980',strokeWidth:3}),C(-22,-26,9,'#ffffff',{anim:{type:'flicker',speed:.6}})]);
export const boombox=()=>fx([RR(-150,-70,300,130,16,'#3b4d57',line()),D('M-90 -70 V-100 H90 V-70',{fill:'none',stroke:'#1b2229',strokeWidth:10}),...[-90,90].flatMap(x=>[C(x,0,46,'#1b2229',line('#c9d3d8',4)),C(x,0,18,'#8b9aa3')]),RR(-32,-44,64,40,5,'#e8b04a',line(INK,2)),T('DISCO',0,-17,17,'#26343b'),T('HITS',0,34,20,'#ffe9b0')]);
export function corridor(){return art(1280,720,[
  R(0,0,1280,560,V(0,0,0,560,'#3d4a52','#26323a')),R(0,400,1280,160,'#1d262d'),
  ...[150,1130].flatMap((x,i)=>[RR(x-100,120,200,440,6,'#6a4a34',line()),RR(x-74,150,148,150,6,'#58392a'),C(x+(i?-64:64),360,11,'#e8b04a',line(INK,2)),RR(x-44,200,88,40,4,'#e8dcc0'),T(i?'14':'12',x,230,26,'#26343b')]),
  RR(470,90,340,480,6,'#8a6040',line()),RR(500,130,280,110,6,'#e8dcc0',line()),T('ACTIVITIES OFFICE',640,178,26,'#26343b',{maxWidth:256}),T('Fun starts here!',640,214,20,'#a3241d'),C(752,380,13,'#e8b04a',line(INK,2)),
  R(0,430,470,16,'#c9a060'),R(810,430,470,16,'#c9a060'),
  ...[340,940].flatMap(x=>[P([[x-30,60],[x+30,60],[x+130,560],[x-130,560]],V(0,60,0,560,'#ffe9a430','#ffe9a400')),RR(x-36,34,72,30,8,'#ffe9a4',line())]),
  ...floor(560,'#4f4038','#241c18'),vignette('#000000b0')
]);}
// The Activities Office, with the cupboard dead centre. `open` shows the dark inside.
export function office({open=false}={}){return art(1280,720,[
  R(0,0,1280,600,V(0,0,0,600,'#8b7a9a','#5d5070')),
  ...[[80,80,'YES WE CAN-CAN']].flatMap(([x,y,t])=>[RR(x,y,260,150,6,'#fff3d0',line()),T(t,x+130,y+62,24,'#a3241d',{maxWidth:230}),C(x+100,y+108,13,'#f0c44c',line(INK,2)),C(x+160,y+108,13,'#5eb7e6',line(INK,2))]),
  RR(940,90,280,130,6,'#fff3d0',line()),T('CONFISCATED TO DATE',1080,130,19,'#26343b',{maxWidth:250}),T('306',1080,198,58,'#a3241d'),
  // Cupboard
  RR(470,110,340,580,8,'#7a5030',line(INK,5)),
  ...(open?[R(494,160,292,512,V(0,160,0,672,'#08060a','#241820')),P([[494,160],[410,130],[410,700],[494,672]],'#9a6a40',line()),P([[786,160],[870,130],[870,700],[786,672]],'#9a6a40',line()),C(428,420,9,'#e8b04a'),C(852,420,9,'#e8b04a')]
    :[RR(494,160,144,512,4,'#9a6a40',line()),RR(642,160,144,512,4,'#9a6a40',line()),RR(514,190,104,200,4,'#8a5c36'),RR(662,190,104,200,4,'#8a5c36'),RR(514,420,104,220,4,'#8a5c36'),RR(662,420,104,220,4,'#8a5c36'),C(618,410,10,'#e8b04a',line(INK,2)),C(662,410,10,'#e8b04a',line(INK,2)),RR(625,436,30,38,5,'#c9a040',line()),C(640,450,5,'#1b2229'),R(638,450,4,14,'#1b2229')]),
  RR(520,116,240,34,5,'#e8dcc0',line(INK,2)),T('ITEMS IN CARE',640,141,22,'#26343b'),
  ...floor(690,'#6a5a70','#3a3044'),vignette('#12081690')
]);}
// Viv's room at night: one lamp, venetian blinds, a great deal of shadow.
export function hq(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#1c2438','#0e1220')),
  RR(70,80,300,280,6,'#4a3628',line()),R(84,94,272,252,'#0a1630'),C(290,150,26,'#eef0d8'),...Array.from({length:8},(_,i)=>R(84,104+i*31,272,13,'#6a7a9a88')),
  RR(930,110,120,150,4,'#6a4a34',line()),R(942,122,96,126,'#c8b890'),C(990,170,24,'#8a5a40'),E(990,240,38,30,'#5a7a8a'),RR(1080,140,110,90,4,'#6a4a34',line()),R(1092,152,86,66,'#9ab0a0'),
  D('M640 0 V66',{fill:'none',stroke:'#c9a060',strokeWidth:6}),D('M560 128 C568 66 712 66 720 128Z',{fill:'#b8432f',...line()}),E(640,130,56,10,'#ffe9a4'),
  P([[584,132],[696,132],[1060,720],[220,720]],V(0,132,0,720,'#ffdf9055','#ffdf9008')),
  R(0,600,1280,120,'#241a20'),R(0,596,1280,6,INK),vignette('#000000c0',640,320)
]);}
export function title(episode){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#140c10','#2a1418')),
  ...Array.from({length:9},(_,i)=>P([[i*190-300,720],[i*190-220,720],[i*190+200,0],[i*190+120,0]],'#ffffff08')),
  G([D('M0 -130 L22 -78 L70 -96 L56 -34 L112 -42 L92 -2 L124 20 L62 60 L76 94 L10 82 L12 134 L-12 134 L-10 82 L-76 94 L-62 60 L-124 20 L-92 -2 L-112 -42 L-56 -34 L-70 -96 L-22 -78Z',{fill:'#c8402c',...line('#e8b04a',5)})],{transform:{x:640,y:220}}),
  RR(606,200,68,56,14,'#1b1014'),D('M606 216 L584 204 M674 210 C704 214 704 246 672 246 M624 200 C624 180 656 180 656 200',{fill:'none',stroke:'#1b1014',strokeWidth:10}),
  T('MAPLE COURT',645,462,128,'#000000',{maxWidth:1120}),T('MAPLE COURT',640,456,128,'#f6e3b4',{maxWidth:1120}),R(340,488,600,5,'#c8402c'),T(episode.toUpperCase(),640,532,30,'#e8b04a',{maxWidth:1000})
]);}
// Full-frame text card. rows: [text,size,color].
export function card(rows,{bg=['#22181c','#0c080a'],paper='#f6ecd2',w=720,h=400}={}){let y=(720-h)/2-64;return art(1280,720,[R(0,0,1280,720,V(0,0,0,720,...bg)),RR(640-w/2,300-h/2,w,h,8,paper,line('#1b2229',6)),...rows.map(([t,size,color='#26343b'])=>{y+=size*1.5;return T(t,640,Math.round(y),size,color,{maxWidth:w-60})}),vignette('#000000a0')]);}
// Blueprint of the job.
export function plan({mark=true}={}){const ink='#dff0ff';return art(1280,720,[
  R(0,0,1280,720,'#1a1216'),RR(140,40,1000,490,6,'#23578a',line('#0a1a2a',6)),
  ...Array.from({length:19},(_,i)=>R(190+i*50,40,2,490,'#ffffff18')),...Array.from({length:9},(_,i)=>R(140,80+i*50,1000,2,'#ffffff18')),
  D('M200 110 H1080 V480 H200Z M520 110 V250 M520 310 V480 M800 110 V330 M800 390 V480',{fill:'none',stroke:ink,strokeWidth:7}),
  T('DAY ROOM',360,170,28,ink),T('(CHAIR DISCO)',360,204,20,ink),T('CORRIDOR',660,170,28,ink),T('OFFICE',940,170,28,ink),
  RR(905,220,90,130,4,'none',{stroke:'#ffd860',strokeWidth:7}),T('CUPBOARD',950,378,22,'#ffd860'),
  ...(mark?[D('M620 420 C700 420 700 290 885 285',{fill:'none',stroke:'#ff7a60',strokeWidth:8}),D('M862 268 L890 286 L860 302',{fill:'none',stroke:'#ff7a60',strokeWidth:8}),C(620,420,20,'#ff7a60'),T('STAN',620,462,24,'#ff9a80'),
    C(950,285,26,'none',{stroke:'#ff7a60',strokeWidth:7}),T('X',950,297,36,'#ff7a60')]:[]),
  T('THURSDAY  14:00',360,450,30,'#ffd860')
]);}
// The other side of the same sheet.
export const signup=()=>art(1280,720,[
  R(0,0,1280,720,'#1a1216'),RR(340,30,600,510,4,'#fff6d8',line('#1b2229',6)),
  T('KAZOO ENSEMBLE!',640,110,54,'#a3241d',{maxWidth:540}),T('Sign up with Darren. No experience needed!',640,156,23,'#26343b',{maxWidth:540}),
  ...[0,1,2,3,4].flatMap(i=>[T(`${i+1}.`,400,230+i*56,30,'#26343b'),R(430,240+i*56,440,3,'#8a8a8a')]),T('Darren',560,232,34,'#2f5fc0'),T('Darren (harmony)',600,288,34,'#2f5fc0'),
  C(640,54,13,'#c8281e',line(INK,3)),T('PLEASE RETURN TO NOTICE BOARD',640,520,20,'#8a6a30')
]);
export const dough=()=>art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#3a2a22','#160e0a')),RR(300,110,680,400,20,'#aab5ba',line(INK,6)),RR(330,140,620,340,120,'#f1d9a0',line('#b98a48',5)),
  G([C(0,0,62,'#c99c58',line('#8a6030',5)),C(0,0,24,'#f1d9a0'),D('M56 -16 H290 V16 H260 V52 H228 V16 H200 V40 H168 V16 H56Z',{fill:'#c99c58',...line('#8a6030',5)})],{transform:{x:510,y:310,rotate:-8}}),
  ...[[400,190],[860,200],[430,430],[890,420],[700,200]].map(([x,y])=>C(x,y,7,'#d8b470')),vignette('#000000a0')
]);
export const knifeKey=()=>art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#2a2030','#0c080e')),P([[500,0],[780,0],[1080,720],[200,720]],'#ffdf9018'),
  G([C(0,0,76,V(-76,-76,76,76,'#f6fafc','#8b9aa3'),line(INK,6)),C(0,0,30,'#2a2030',line(INK,4)),D('M70 -22 H390 V22 H352 V66 H308 V22 H272 V50 H232 V22 H70Z',{fill:V(0,-22,0,66,'#f6fafc','#9aa8b0'),...line(INK,6)})],{transform:{x:400,y:300,rotate:-6}}),
  C(760,250,10,'#ffffff',{anim:{type:'flicker',speed:.6}}),T('formerly a butter knife',640,480,32,'#e8dcc0'),vignette('#000000b0')
]);

// ---- props (bottom-centre anchored; fx props anchor at their own 0,0) ----
const steel=()=>V(-40,0,40,0,'#f4f7f8','#8b9aa3');
export const kettle=()=>fx([D('M-38 30 L-32 -22 C-24 -44 24 -44 32 -22 L38 30Z',{fill:steel(),...line()}),D('M-32 -14 L-62 -34 L-56 -40 L-26 -28Z',{fill:'#c9d3d8',...line()}),D('M-22 -36 C-22 -72 34 -72 32 -30',{fill:'none',stroke:'#1b2229',strokeWidth:10}),C(0,-44,8,'#c8402c',line(INK,2)),RR(-40,26,80,12,4,'#1b2229'),RR(-22,0,44,18,3,'#c8402c'),T('VIV',0,14,13,'#ffffff')]);
export const woolKettle=()=>fx([D('M-40 32 L-34 -22 C-26 -46 26 -46 34 -22 L40 32Z',{fill:'#b9c6cc',...line()}),D('M-32 -14 L-64 -32 L-56 -44 L-26 -28Z',{fill:'#b9c6cc',...line()}),D('M-22 -36 C-22 -72 34 -72 32 -30',{fill:'none',stroke:'#4a5b66',strokeWidth:12}),
  ...[-20,-4,12,26].map(y=>D(`M-32 ${y} l8 7 l8 -7 l8 7 l8 -7 l8 7 l8 -7 l8 7 l8 -7`,{fill:'none',stroke:'#6a808c',strokeWidth:3})),C(0,-48,13,'#e8607a',line(INK,2)),D('M34 28 C60 34 40 56 74 54',{fill:'none',stroke:'#e8607a',strokeWidth:5})]);
export const lanyard=()=>fx([D('M-28 -52 L0 6 L28 -52',{fill:'none',stroke:'#e8402c',strokeWidth:8}),RR(-22,4,44,54,5,'#ffffff',line(INK,2)),R(-16,10,32,10,'#2f7fc0'),T('FUN!',0,42,16,'#a3241d'),C(26,60,9,'none',{stroke:'#e8b04a',strokeWidth:5}),D('M30 66 L40 84 M36 77 l8 -3',{fill:'none',stroke:'#e8b04a',strokeWidth:5})]);
export const tray=()=>fx([RR(-62,-8,124,20,5,'#8b9aa3',line()),E(-26,-10,28,11,'#f1d9a0',line('#b98a48',2)),E(30,-10,28,11,'#f1d9a0',line('#b98a48',2))]);
export const knifeProp=()=>fx([C(-22,0,12,'#dfe6e9',line(INK,3)),D('M-12 -5 H34 V5 H26 V14 H16 V5 H-12Z',{fill:'#dfe6e9',...line(INK,2)})]);
export const stethoscope=()=>fx([D('M-20 -36 C-30 20 30 20 20 -36 M0 6 C0 50 40 40 46 20',{fill:'none',stroke:'#1b2229',strokeWidth:6}),C(46,16,11,'#c9d3d8',line())]);
export const knitting=()=>fx([C(0,6,26,'#e8607a',line()),D('M-16 -4 C0 12 12 0 20 16 M-20 12 C-4 26 8 18 16 28',{fill:'none',stroke:'#a83a54',strokeWidth:4}),D('M-30 -30 L14 14 M30 -30 L-14 14',{fill:'none',stroke:'#c9a060',strokeWidth:6}),C(-30,-30,6,'#c9a060'),C(30,-30,6,'#c9a060')]);
export const torch=()=>fx([RR(-14,-10,28,56,7,'#c8281e',line()),RR(-24,-34,48,28,6,'#8b9aa3',line()),E(0,-34,22,7,'#fff6c0')]);
export const mug=(c='#c8402c')=>fx([RR(-18,-22,36,44,6,c,line()),D('M18 -10 C38 -10 38 14 18 14',{fill:'none',stroke:c,strokeWidth:7}),G([D('M-6 -30 C-14 -42 4 -46 -4 -60 M8 -30 C0 -42 18 -46 10 -60',{fill:'none',stroke:'#ffffffaa',strokeWidth:4})],{anim:{type:'float',speed:.4,amplitude:4}})]);
// Stan's mobility scooter, drawn in front of him (bottom centre on the floor).
export const scooter=()=>art(240,230,[D('M58 36 L78 160',{fill:'none',stroke:'#3b4d57',strokeWidth:16}),D('M18 30 H100',{fill:'none',stroke:'#1b2229',strokeWidth:14}),RR(48,30,30,24,5,'#ffe9a4',line()),
  D('M26 196 C24 130 60 108 106 126 L120 168 H196 C222 168 230 182 228 200Z',{fill:V(0,110,0,200,'#d8503c','#8a241a'),...line()}),...[62,188].flatMap(x=>[C(x,200,28,'#1b2229'),C(x,200,11,'#c9d3d8')]),RR(96,142,90,24,6,'#f6ecd2',line(INK,2)),T('SIX MPH',141,160,17,'#26343b'),D('M206 168 V60',{fill:'none',stroke:'#8b9aa3',strokeWidth:5}),P([[206,60],[240,72],[206,86]],'#e8b04a',line(INK,2))]);
export const deskTop=()=>art(380,190,[RR(4,4,372,30,6,'#c99a62',line()),RR(24,34,332,150,6,'#8a6040',line()),RR(48,58,130,100,4,'#7a5030'),RR(202,58,130,100,4,'#7a5030'),C(113,108,7,'#e8b04a'),C(267,108,7,'#e8b04a')]);
export const loot=()=>art(200,90,[RR(8,54,70,28,6,'#1b2229',line()),...[0,1,2,3,4].map(i=>C(20+i*12,68,4,['#c8402c','#dfe6e9','#dfe6e9','#5eb7e6','#67d391'][i])),E(132,62,34,24,'#c9803c',line()),C(132,62,10,'#3a2010'),D('M158 50 L196 14',{fill:'none',stroke:'#8a5a30',strokeWidth:11}),RR(86,34,20,48,4,'#f0c44c',line())]);
export const hqTable=()=>art(560,190,[E(280,36,274,34,V(0,4,0,70,'#3f7a58','#24503a'),line(INK,5)),RR(60,56,22,132,6,'#5a3a26',line()),RR(478,56,22,132,6,'#5a3a26',line())]);
export const planPaper=()=>fx([P([[-120,-18],[104,-24],[126,20],[-108,26]],'#23578a',line()),D('M-80 -8 H80 V12 H-80Z M-10 -8 V12',{fill:'none',stroke:'#dff0ff',strokeWidth:3}),C(46,2,8,'none',{stroke:'#ff7a60',strokeWidth:4})]);
export const speaker=()=>fx([...[0,1,2].map(i=>T('♪',44+i*30,-20-i*14,34,'#ffe9a4',{anim:{type:'float',speed:.6,amplitude:8,phase:i/3}}))]);
export const beam=()=>fx([P([[0,0],[-150,230],[150,230]],'#fff2b030')]);
export const zzz=()=>fx([0,1,2].map(i=>T('z',i*26,-i*30,26+i*9,'#dff0ff',{anim:{type:'float',speed:.5,amplitude:8,phase:i/3}})));
export const noteProp=()=>fx([P([[-34,-24],[34,-30],[38,22],[-30,28]],'#fff6d8',line(INK,2)),D('M-20 -10 H24 M-20 4 H18',{fill:'none',stroke:'#2f5fc0',strokeWidth:3})]);
