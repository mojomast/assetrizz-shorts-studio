// Artwork for DEAD WEIGHT episode four: parking signs, forms, a mop and one better number.
import {draw,art,fx} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

const stars=(n,x0,y0,w,h)=>[D(dots(Array.from({length:Math.min(n,30)},(_,i)=>[x0+(i*433)%w,y0+(i*277)%h]),2),{fill:'#ffffffcc'}),D(dots(Array.from({length:12},(_,i)=>[x0+(i*719+60)%w,y0+(i*389+40)%h]),4),{fill:'#cfe8ff',anim:{type:'flicker',speed:.4}})];
const shade=(k='#04080cb0')=>R(0,0,1280,720,O(640,340,820,'#00000000','#00000000',k));
const wall=()=>R(0,0,1280,720,V(0,0,0,720,'#2a3942','#101a20'));
// Kyle's label maker: white capitals on a red strip.
const label=(text,x,y,size=20,w=text.length*size*.66+22,o={})=>G([RR(-w/2,-size*.85,w,size*1.5,4,'#c8281e',line(INK,2)),T(text,0,size*.32,size,'#ffffff',{maxWidth:w-12})],{transform:{x,y,...o}});

// ---- sets ----
// Storage. Every box is labelled; most of them are soup.
export function store(){
  const box=(x,y,w,h,text,c='#b98a55',o)=>[RR(x,y,w,h,5,c,line()),R(x,y+h*.42,w,7,'#8a6237'),label(text,x+w/2,y+h*.26,17,undefined,o)];
  return art(1280,720,[
    R(0,0,1280,720,V(0,0,0,720,'#46565f','#1f2b34')),R(0,0,1280,46,'#33434c',line()),
    ...[236,430,624].map(y=>R(0,y,1280,16,'#5f707a',line())),...[20,404,860,1244].map(x=>R(x,0,16,720,'#33434c',line())),
    ...box(50,112,150,124,'SOUP'),...box(214,128,170,108,'MORE SOUP'),...box(440,100,190,136,'SOUP (SAD)'),...box(660,122,170,114,'NOT SOUP','#8fa1aa'),...box(892,106,160,130,'SPOONS'),...box(1070,130,158,106,'SEALS','#8fa1aa'),
    ...box(48,312,160,118,'SOCKS','#8fa1aa'),...box(222,300,164,130,'OLD SOUP'),...box(890,300,172,130,'PARTY HAT'),...box(1078,318,150,112,'LABELS','#8fa1aa'),
    ...box(48,506,166,118,'SPARE SOCK'),...box(228,498,160,126,'SOUP'),...box(884,500,180,124,'SOUP'),...box(1080,508,148,116,'FUSES','#8fa1aa'),
    P([[560,46],[720,46],[900,720],[380,720]],'#ffeec22c'),R(0,0,1280,720,O(640,330,820,'#00000000','#0a121840','#05090cd8'))
  ]);
}
// The sign everybody on Halcyon should have read.
export function neptune(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#04070f','#0a1236')),...stars(30,0,0,1280,420),
  C(560,1010,560,O(400,720,900,'#8fc4ff','#3f6fe0','#14225e')),C(560,1010,574,'none',{stroke:'#8fc4ff44',strokeWidth:18}),
  E(300,640,120,24,'#2c4fb0'),E(320,634,80,12,'#1d3888'),D('M120 760 C320 690 620 700 1000 770 M200 590 C400 548 600 552 800 588',{fill:'none',stroke:'#b9dbff66',strokeWidth:12}),
  C(1120,150,26,'#c9d3d8',line('#04070f',3)),C(1050,90,12,'#a9b7be',line('#04070f',3)),
  R(633,240,16,236,'#8b9aa3',line()),E(641,476,44,10,'#1d3888'),
  RR(431,96,420,224,14,'#f4f0e4',line(INK,5)),RR(443,108,396,56,8,'#6b56a0'),T('ZONE 4',641,148,36,'#ffffff'),
  T('PERMIT HOLDERS ONLY',641,208,32,'#26343b',{maxWidth:380}),T('Mon to Sun (any sun)',641,250,24,'#a3241d',{maxWidth:380}),T('Since 1998. You were told.',641,292,22,'#26343b',{maxWidth:380}),
  shade('#02040890')
]);}
// Close view of the sign in the module. The number is a separate prop.
export function signClose(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#dfe6e9','#9fb0b9')),D('M0 92 H1280 M0 640 H1280 M160 0 V720 M1120 0 V720',{fill:'none',stroke:'#8b9aa3',strokeWidth:4}),
  D(dots([[60,60],[1206,60],[60,664],[1206,664],[60,360],[1206,360]],12),{fill:'#8b9aa3'}),
  RR(236,120,808,470,26,'#f4f6f7',line(INK,6)),D(dots([[262,146],[1006,146],[262,552],[1006,552]],14),{fill:'#8b9aa3'}),
  T('DAYS SINCE LAST INCIDENT',640,204,46,'#26343b',{maxWidth:740}),RR(480,236,320,270,18,'#1f2b34',line(INK,6)),
  label('YOU CAN DO IT',640,548,24),R(0,0,1280,720,O(640,360,820,'#00000000','#00000000','#10202a88'))
]);}
export const bigDigit=(n,color='#ff6a55')=>fx([RR(-146,-122,292,244,12,'#26343b'),G([T(String(n),0,52,140,color)],{transform:{scale:1.6}}),R(-146,-3,292,5,'#141d23')]);
// Flap caught mid-turn.
export const flap=()=>fx([RR(-146,-122,292,244,12,'#26343b'),RR(-140,-40,280,46,6,'#3b4d57',line(INK,3)),R(-146,-3,292,5,'#141d23')]);
// The same number at the size it has on the module wall: sits at 1100,466.
export const wallNumber=(n,color)=>fx([RR(-34,-16,68,32,4,'#1f2b34'),T(String(n),0,10,26,color)]);

export function behindPanel(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#cfd9de','#9fb0b9')),RR(170,80,940,500,16,'#26343b',line(INK,8)),R(196,106,888,448,V(0,106,0,554,'#3f525d','#2a3942')),
  ...[['#e8543f',160],['#f0c44c',200],['#5eb7e6',240],['#67d391',280]].map(([c,y])=>D(`M196 ${y} H520 C560 ${y} 560 ${y+200} 600 ${y+200} H1084`,{fill:'none',stroke:c,strokeWidth:15})),
  ...[300,460,740,900].map((x,i)=>RR(x,i<2?142:342,16,i<2?156:156,4,'#dfe6e9',line(INK,2))),
  RR(720,140,250,140,10,'#8fa1aa',line()),...[0,1,2,3,4].map(i=>C(752+i*46,176,10,['#67d391','#67d391','#f0c44c','#67d391','#67d391'][i],{...line(INK,2),anim:{type:'blink',speed:.3+.07*i,phase:i/5}})),D('M744 214 H946 M744 236 H946 M744 258 H900',{fill:'none',stroke:'#5f707a',strokeWidth:6}),
  G([RR(-150,-64,300,128,6,'#f6f2e6',line()),T('CLEANED.',0,-24,30,'#26343b'),T('Back Tuesday.',0,14,26,'#26343b',{font:'serif'}),T('Kyle',0,48,28,'#a3241d',{font:'serif'})],{transform:{x:370,y:450,rotate:-4}}),
  ...[[180,90],[1086,90],[180,560],[1086,560]].map(([x,y])=>C(x+7,y+7,9,'#8b9aa3',line(INK,2))),D('M900 110 L1060 110 L820 552 L660 552Z',{fill:'#ffffff14'}),shade('#10202a90')
]);}

// ---- paperwork ----
const paper=(x,y,w,h,fill='#efe6ff')=>[RR(x+10,y+12,w,h,6,'#00000055'),RR(x,y,w,h,6,fill,line(INK,5))];
export function form(){return art(1280,720,[
  wall(),...paper(300,38,680,640),R(303,41,674,66,'#6b56a0'),T('FORM 9: LATE RESIDENCY',640,88,38,'#ffffff',{maxWidth:640}),T('(for those who do not have the form)',640,142,24,'#5b4a86',{font:'serif',maxWidth:620}),
  ...[['1. Upkeep',210],['2. A witness (not fond of you)',282],['3. Will you be staying?',354]].flatMap(([t,y])=>[RR(346,y-34,46,46,5,'#ffffff',line(INK,4)),T(t,416,y+2,31,'#26343b',{align:'left',maxWidth:540})]),
  T('Resident:',346,434,24,'#5b4a86',{align:'left'}),D('M462 440 H930 M462 496 H930',{fill:'none',stroke:'#8b7ab5',strokeWidth:3}),T('Address:',346,490,24,'#5b4a86',{align:'left'}),T('Fine due:',346,546,24,'#5b4a86',{align:'left'}),T('28 moons',474,546,28,'#26343b',{align:'left'}),shade()
]);}
export const tick=()=>fx([D('M-16 0 L-4 14 L20 -20',{fill:'none',stroke:'#2f9a50',strokeWidth:9})]);
export const inkLine=(text,size=30)=>fx([T(text,0,0,size,'#1d3f8f',{font:'serif',align:'left',maxWidth:460})]);
export const stampMark=()=>fx([G([RR(-160,-52,320,104,12,'#ffffff00',line('#6b56a0',10)),T('RESIDENT',0,20,54,'#6b56a0')],{transform:{rotate:-9}})]);
export function crewList(){return art(1280,720,[
  wall(),...paper(320,46,640,520,'#f6f2e6'),T('HALCYON',640,112,42,'#26343b'),T('CREW LIST',640,152,28,'#5b6a72'),R(360,170,560,4,'#26343b'),
  ...[['Reyes, Commander','1',226],['Lind, Doctor','1',284],['MAUDE, unit','1',342]].flatMap(([a,b,y])=>[T(a,372,y,32,'#26343b',{align:'left',maxWidth:460}),T(b,896,y,32,'#26343b')]),
  D('M360 242 H920 M360 300 H920 M360 358 H920 M360 420 H920',{fill:'none',stroke:'#c9c2ae',strokeWidth:3}),T('DEAD WEIGHT',372,404,34,'#a3241d',{align:'left',maxWidth:460}),T('2',896,404,34,'#a3241d'),
  T('Weights and measures: see soup.',640,540,20,'#8d8674',{font:'serif'}),shade()
]);}
export const strike=(w=250)=>fx([D(`M0 0 C${w*.3} -7 ${w*.6} 8 ${w} -4`,{fill:'none',stroke:'#1d3f8f',strokeWidth:7})]);
export function logScreen(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#1c262c','#0b1115')),RR(170,30,940,556,46,'#c9d3d8',line(INK,6)),RR(212,68,856,480,40,O(640,300,620,'#12402f','#06180f'),line(INK,6)),
  T('MAUDE / LOG',250,128,30,'#7fe3c0',{align:'left',font:'mono'}),R(250,144,780,3,'#2f7a60'),
  ...[['DAY 1    SOUP.',202],['DAY 1    SOUP, CONTINUED.',252],['DAY 1    THE SOUP IS NOW EVERYWHERE.',302],['DAY 60   TOILET FIXED.',366],['DAY 60   WELL DONE.',416]].map(([t,y])=>T(t,250,y,30,'#9ff5d2',{align:'left',font:'mono',maxWidth:780})),
  R(406,403,194,6,'#ff8a76'),T('(I DELETED THAT.)',640,416,26,'#ff8a76',{align:'left',font:'mono',maxWidth:400}),R(250,452,22,34,'#9ff5d2',{anim:{type:'blink',speed:.8}}),
  D('M212 110 C400 80 860 80 1068 110 V160 C860 130 400 130 212 160Z',{fill:'#ffffff10'}),shade()
]);}

// ---- props (all anchored at their own centre) ----
export const cone=()=>fx([RR(-30,28,60,12,4,'#c25a1c',line()),D('M-20 28 L-7 -36 H7 L20 28Z',{fill:'#f08a3c',...line()}),D('M-15 6 L-11 -12 H11 L15 6Z',{fill:'#f7f5ec'})]);
export const cloth=()=>fx([D('M-26 -14 C-10 -24 14 -20 28 -10 C22 0 30 12 20 20 C4 14 -12 26 -26 16 C-20 6 -32 -4 -26 -14Z',{fill:'#f0c44c',...line()}),D('M-14 -6 C-2 -10 8 -4 16 -2 M-12 6 C0 2 8 10 14 8',{fill:'none',stroke:'#c0922e',strokeWidth:3})]);
export const mop=()=>fx([D('M0 -150 V84',{fill:'none',stroke:INK,strokeWidth:15}),D('M0 -150 V84',{fill:'none',stroke:'#c49a5e',strokeWidth:9}),RR(-24,78,48,16,5,'#2f7fc0',line()),D('M-24 94 C-40 120 -42 144 -34 158 C-24 150 -20 160 -12 158 C-6 152 2 162 8 158 C16 152 24 160 34 156 C42 138 38 116 24 94Z',{fill:'#efe9da',...line()}),D('M-14 98 L-20 148 M0 98 V150 M14 98 L20 146',{fill:'none',stroke:'#b9b29c',strokeWidth:3})]);
export const tea=()=>fx([D('M10 -34 V-58 L22 -66',{fill:'none',stroke:'#f4f6f7',strokeWidth:6}),RR(-24,-36,48,70,8,V(-24,0,24,0,'#eef2f4','#a9b7be'),line()),RR(-18,-14,36,28,3,'#7a4a2a',line(INK,2)),T('TEA',0,7,17,'#fff6d2')]);
export const pages=()=>fx([RR(-32,-20,64,44,3,'#cfc8b4',line()),RR(-30,-26,64,44,3,'#e6dfca',line(INK,2)),RR(-28,-32,64,44,3,'#fbf6ea',line(INK,2)),D('M-18 -20 H26 M-18 -10 H26 M-18 0 H10',{fill:'none',stroke:'#8d989e',strokeWidth:3})]);
export const page=()=>fx([RR(-32,-22,64,44,3,'#fbf6ea',line(INK,2)),D('M-22 -10 H22 M-22 0 H22 M-22 10 H6',{fill:'none',stroke:'#8d989e',strokeWidth:3})]);
export const spoon=()=>fx([D('M0 66 V-6',{fill:'none',stroke:INK,strokeWidth:13}),D('M0 66 V-6',{fill:'none',stroke:'#c9d3d8',strokeWidth:7}),E(0,-30,17,25,'#dfe6e9',line()),label('SPOON',0,34,11,58)]);
export const tomato=()=>fx([C(0,0,24,O(-8,-10,34,'#ff8a70','#d63a28'),line()),D('M-12 -20 L0 -14 L12 -20 L4 -26 V-36 H-3 V-26Z',{fill:'#4fa35c',...line(INK,2)})]);
export const partyHat=()=>fx([P([[-20,16],[0,-34],[20,16]],'#8f5fd0',line()),C(0,-36,8,'#f0c44c',line(INK,2)),C(-5,2,4,'#f0c44c'),C(6,8,4,'#ffffff'),C(2,-12,4,'#ffffff')]);
export const relief=()=>fx([D('M-52 60 L-34 -36 C-24 -66 24 -66 34 -36 L52 60Z',{fill:V(-52,0,52,0,'#eef2f4','#a9b7be'),...line()}),C(-15,-18,12,'#22313a',line()),C(17,-18,12,'#22313a',line()),E(0,62,54,12,'#4a3a2a',line()),T('RELIEF',0,34,17,'#2f7fc0',{maxWidth:76}),C(0,-62,6,'#ff6a55',{...line(INK,2),anim:{type:'blink',speed:.7}})]);
export const towLine=()=>fx([D('M0 0 L330 146',{fill:'none',stroke:INK,strokeWidth:11}),D('M0 0 L330 146',{fill:'none',stroke:'#e8b63f',strokeWidth:6}),D('M326 134 C362 136 362 186 334 188 C318 188 314 178 318 168',{fill:'none',stroke:'#c9d3d8',strokeWidth:9})]);
export const visitorSign=()=>fx([R(-5,-10,10,76,'#8b9aa3',line(INK,2)),RR(-92,-66,184,62,8,'#f4f0e4',line()),T('VISITOR PARKING',0,-38,18,'#6b56a0',{maxWidth:168}),T('Wipe your feet',0,-15,15,'#a3241d',{maxWidth:168})]);
