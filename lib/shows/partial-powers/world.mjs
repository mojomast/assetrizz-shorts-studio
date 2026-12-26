// PARTIAL POWERS: the City Office of Minor Abilities, Sub-basement B.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;

export const cast={
  m:{name:'Marjorie',emotion:'deadpan',rig:rig('1433_average_tailored')},
  l:{name:'Lyle',emotion:'confident',rig:rig('0870_tall_sports','1754_average_cottagecore')},
  p:{name:'Priya',emotion:'shy',rig:rig('0818_petite_knitwear')},
  h:{name:'Hollis',emotion:'deadpan',rig:rig('1341_stocky_formal')},
  d:{name:'Dana',emotion:'nervous',rig:rig('0500_average_vintage90s')},
  g:{name:'Ms. Graves',emotion:'suspicious',rig:rig('0840_stocky_formal')}
};
export const show=defineShow({slug:'partial-powers',title:'PARTIAL POWERS',cast,accent:'#ff8c2e'});
export const poster={synopsis:'A city office for people with very small superpowers has until five o\'clock to perform one documented act of heroism.',genres:['Comedy','Sitcom','Superhero'],at:25,x:640,tagline:'Technically heroes.'};

const PLUM='#4b2450',TANG='#ff8c2e',CREAM='#f7ecd0',MUST='#e2ad3b',TEAL='#1f8a8a';
const shade=(a='#1a0624a8')=>R(0,0,1280,720,O(640,330,860,'#00000000','#00000000',a));
// Comic halftone: rows of dots fading out from the top.
const halftone=(x0,y0,cols,rows,color)=>G(Array.from({length:cols*rows},(_,i)=>{const r=Math.floor(i/cols),c=i%cols;return C(x0+c*92+(r%2)*46,y0+r*34,Math.max(2,9-r*2),color)}));
const rays=(cx,cy,color,n=14,len=1100)=>G(Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2,b=a+Math.PI/n;return P([[cx,cy],[Math.round(cx+len*Math.cos(a)),Math.round(cy+len*Math.sin(a))],[Math.round(cx+len*Math.cos(b)),Math.round(cy+len*Math.sin(b))]],color)}));
const star=(cx,cy,rx,ry,n=18)=>Array.from({length:n*2},(_,i)=>{const a=i/(n*2)*Math.PI*2,k=i%2?.76:1;return [Math.round(cx+rx*k*Math.cos(a)),Math.round(cy+ry*k*Math.sin(a))]});

const basement=()=>[
  R(0,0,1280,720,V(0,0,0,720,'#f0c25a','#d8923a')),
  R(0,470,1280,130,PLUM,line()),R(0,462,1280,12,TANG,line()),
  R(0,600,1280,120,V(0,600,0,720,'#6d7f86','#45555e')),R(0,596,1280,6,INK),...Array.from({length:10},(_,i)=>R(i*140+40,602,4,118,'#38464e')),
  // Pipes
  R(0,26,1280,30,'#9b4a3c',line()),R(0,66,1280,16,TEAL,line()),...[180,520,900,1180].map(x=>RR(x,18,26,46,5,'#7a382f',line()))
];
export function office({board=true,days='1,096'}={}){return art(1280,720,[
  ...basement(),
  // Window at pavement level
  RR(520,108,260,108,8,'#bfe6ee',line(PLUM,12)),R(528,182,244,28,'#8b9aa0'),
  ...[[570,0],[598,0],[680,1],[716,1]].map(([x,k])=>G([R(x,116,16,66,k?'#2f5fa0':'#54333f'),RR(x-4,176,30,15,6,'#1b2229')])),
  D('M607 114 V216 M693 114 V216',{fill:'none',stroke:PLUM,strokeWidth:7}),
  // Noticeboard
  ...(board?[
  RR(850,110,330,200,8,'#a9713f',line()),RR(868,126,140,168,3,CREAM),T('NO',938,166,34,'#a3241d'),T('FLYING',938,204,30,'#26343b'),T('INDOORS',938,238,26,'#26343b'),T('(Lyle)',938,274,22,'#7b8790'),
  RR(1022,126,140,168,3,'#fff6b8'),T('DAYS SINCE',1092,158,19,'#26343b',{maxWidth:126}),T('HEROISM',1092,182,19,'#26343b'),T(days,1092,248,46,days==='0'?'#1f7a3a':'#a3241d',{maxWidth:128})
  ]:[]),
  // Poster
  RR(96,104,200,220,6,PLUM,line()),P(star(196,194,86,74,12),TANG),T('YOU',196,190,34,CREAM),T('COUNT',196,222,30,CREAM),T('(a bit)',196,300,24,MUST),
  // Door
  RR(1196,330,84,270,4,'#7a4a2f',line()),
  shade()
]);}
// The records corridor. The vault door itself is a prop so that it can slide.
export function corridor(){return art(1280,720,[
  ...basement(),
  ...Array.from({length:16},(_,i)=>R(i*84,96,3,366,'#00000016')),
  RR(468,92,344,510,10,'#241530',line()),
  R(520,240,110,6,'#8a5a3c'),R(520,380,110,6,'#8a5a3c'),...[[530,190],[576,200],[540,332],[590,324]].map(([x,y])=>RR(x,y,40,48,3,'#c89a5a',line())),
  RR(440,62,400,40,6,PLUM,line()),T('RECORDS VAULT',640,90,28,CREAM,{maxWidth:360}),
  // Time lock
  RR(860,230,150,120,10,'#c9cfd2',line()),RR(876,246,118,44,4,'#12241a'),T('TIME LOCK',935,322,19,'#26343b',{maxWidth:120}),C(876,338,6,'#d4372c'),
  // Camera
  P([[1086,116],[1160,138],[1150,170],[1078,146]],'#56606a',line()),C(1082,132,15,'#12161c',line()),C(1082,132,5,'#ff5a4a',{anim:{type:'blink',speed:.8}}),RR(1040,188,190,50,5,CREAM,line()),T('YOU ARE SEEN',1135,222,23,'#a3241d',{maxWidth:170}),
  shade()
]);}
export function inside(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#4a3560','#241530')),
  ...[130,300,470].flatMap((y,j)=>[R(0,y+90,1280,14,'#7a4a2f',line()),...Array.from({length:9},(_,i)=>i===4&&j<2?null:G([RR(20+i*142,y,112,90,4,['#c89a5a','#b98a4d','#d3a768'][(i+j)%3],line()),R(48+i*142,y+26,56,22,CREAM),T(`PARKING ${61+i+j*9}`,76+i*142,y+42,11,'#26343b',{maxWidth:52})])).filter(Boolean)]),
  R(0,600,1280,120,'#2e3b44'),C(640,110,30,'#ffe9a4',{...line(),anim:{type:'flicker',speed:.4}}),E(640,110,240,200,O(640,110,240,'#ffe9a444','#ffe9a410','#ffe9a400')),
  shade()
]);}
// Talking to camera: a comic backdrop with rays.
export function confessional(a=TEAL,b='#2aa0a0'){return art(1280,720,[
  R(0,0,1280,720,a),rays(640,300,b),halftone(30,30,14,4,'#ffffff30'),shade()
]);}
export function title(episode){return art(1280,720,[
  R(0,0,1280,720,PLUM),rays(640,300,'#63306a'),halftone(20,20,14,4,'#ff8c2e66'),
  P(star(640,300,580,270),TANG,line(INK,8)),P(star(640,300,490,218),MUST),
  T('PARTIAL',646,276,126,INK,{maxWidth:700}),T('PARTIAL',640,270,126,CREAM,{maxWidth:700}),T('POWERS',646,394,126,INK,{maxWidth:700}),T('POWERS',640,388,126,CREAM,{maxWidth:700}),
  RR(350,560,580,62,31,CREAM,line(INK,5)),T(episode.toUpperCase(),640,602,34,PLUM,{maxWidth:540})
]);}
export function eyesShut(){return art(1280,720,[
  R(0,0,1280,720,'#12081a'),T('( everyone has their eyes shut )',640,300,40,'#b48ac4',{maxWidth:900})
]);}
export function door(){return art(1280,720,[
  ...basement(),
  RR(420,100,440,500,8,'#7a4a2f',line(INK,5)),RR(452,128,376,220,6,'#e8f2ee',line()),
  T('CITY OF BRAMBLEFORD',640,166,24,'#7b8790',{maxWidth:340}),T('OFFICE OF',640,214,40,PLUM),T('MINOR ABILITIES',640,268,40,PLUM,{maxWidth:350}),T('SUB-BASEMENT B',640,320,24,'#26343b'),
  C(800,420,18,MUST,line()),RR(570,390,140,56,6,CREAM,line()),T('PUSH?',640,428,28,'#a3241d'),
  shade()
]);}
// Four centimetres, measured.
export function gap(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#f0c25a','#d8923a')),rays(640,420,'#ffffff22'),
  R(0,470,1280,250,'#56676f',line()),E(560,490,230,22,'#00000055'),
  // Legs and sneakers, clear of the floor
  ...[430,600].flatMap(x=>[R(x+20,0,76,330,'#2b3550',line()),R(x+26,300,64,50,CREAM,line()),D(`M${x+14} 340 H${x+100} C${x+110} 370 ${x+180} 362 ${x+184} 404 V420 H${x+4} Z`,{fill:'#d4372c',...line()}),R(x+4,410,180,18,CREAM,line())]),
  // Ruler
  RR(880,300,110,170,6,CREAM,line()),...Array.from({length:9},(_,i)=>R(880,470-i*21,i%2?30:52,3,INK)),
  D('M812 432 H872 M812 470 H872 M842 432 V470',{fill:'none',stroke:PLUM,strokeWidth:6}),T('4 cm',1100,462,60,PLUM),
  shade()
]);}
// Full-frame paperwork. rows: [text, size, color].
export function card(rows,{paper=CREAM,w=780,h=440}={}){let y=(720-h)/2-70;return art(1280,720,[
  R(0,0,1280,720,PLUM),halftone(20,540,14,3,'#ff8c2e44'),
  RR(640-w/2,290-h/2,w,h,8,paper,line(INK,6)),
  ...rows.map(([t,size,color='#26343b'])=>{y+=size*1.5;return T(t,640,Math.round(y),size,color,{maxWidth:w-60})}),
  shade('#10041870')
]);}
export function microwaveFace(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#f0c25a','#c97f30')),
  RR(230,90,820,420,30,'#d8dde0',line(INK,6)),RR(270,130,520,340,16,'#1b2229',line()),RR(310,170,440,260,8,'#3a4a35'),E(530,390,150,26,'#8c959b'),RR(470,300,120,90,14,TEAL,line()),
  RR(820,140,200,80,8,'#12241a',line()),...[0,1,2,3,4,5].map(i=>C(870+(i%2)*100,270+Math.floor(i/2)*68,24,'#f6f2e6',line())),
  shade()
]);}

// ---- props ----
export const counter=()=>art(280,170,[RR(10,24,260,146,6,TEAL,line()),RR(0,6,280,28,8,CREAM,line()),...[0,1].map(i=>RR(26+i*122,48,106,104,6,'#1a7070',line()))]);
export const microwave=()=>art(170,100,[RR(3,3,164,94,10,'#d8dde0',line()),RR(14,16,100,70,6,'#1b2229'),RR(122,16,36,20,3,'#12241a'),...[0,1,2].map(i=>C(140,50+i*15,5,'#56606a'))]);
export const digits=text=>fx([RR(-52,-26,104,50,6,'#12241a'),T(text,0,14,40,'#7dff9a',{maxWidth:96})]);
export const mug=()=>fx([D('M20 -12 C44 -12 44 18 20 16',{fill:'none',stroke:INK,strokeWidth:9}),RR(-26,-26,48,54,8,TEAL,line()),E(-2,-24,22,6,'#6b4a35')]);
export const steam=()=>fx([D('M-8 0 C-20 -16 4 -24 -8 -42 M10 0 C-2 -16 22 -24 10 -42',{fill:'none',stroke:'#ffffffaa',strokeWidth:5,anim:{type:'steam',speed:.5,amplitude:4}})]);
export const chair=()=>art(130,190,[RR(20,6,90,100,18,PLUM,line()),R(58,104,14,30,'#56606a'),RR(8,116,114,26,10,'#63306a',line()),R(58,142,14,32,'#56606a'),D('M22 184 L65 170 L108 184',{fill:'none',stroke:'#56606a',strokeWidth:9})]);
export const spoon=()=>fx([RR(-5,-10,10,56,5,'#e8eef2',line(INK,2)),E(0,-26,17,23,'#e8eef2',line()),E(-4,-30,6,10,'#ffffff')]);
export const fork=()=>fx([RR(-5,-4,10,54,5,'#e8c257',line(INK,2)),D('M-17 -46 V-18 C-17 -2 17 -2 17 -18 V-46 M-6 -46 V-16 M6 -46 V-16',{fill:'none',stroke:'#e8c257',strokeWidth:6}),RR(4,26,44,14,3,CREAM,line(INK,2)),T('HI',26,46,18,'#a3241d')]);
export const tin=()=>fx([RR(-34,-30,68,62,8,'#d4372c',line()),R(-38,-38,76,14,MUST,line()),T('BISCUITS',0,10,13,CREAM,{maxWidth:60})]);
export const shelf=()=>fx([R(-90,0,180,14,'#7a4a2f',line()),D('M-70 14 L-50 44 M70 14 L50 44',{fill:'none',stroke:INK,strokeWidth:6})]);
export const shadow=()=>fx([E(0,0,70,13,'#00000066')]);
export const clipboard=()=>fx([RR(-34,-46,68,92,5,'#a9713f',line()),R(-26,-34,52,72,'#fffdf2'),R(-14,-52,28,14,'#8c959b',line(INK,2)),D('M-18 -18 H18 M-18 -4 H10 M-18 10 H18',{fill:'none',stroke:'#7b8790',strokeWidth:4})]);
export const handle=()=>fx([C(0,-6,20,'#c9cfd2',line()),C(0,-6,7,'#56606a'),RR(-6,8,12,34,4,'#c9cfd2',line(INK,2))]);
export const crank=()=>fx([D('M-34 30 V-6 H26 V-34',{fill:'none',stroke:INK,strokeWidth:18}),D('M-34 30 V-6 H26 V-34',{fill:'none',stroke:'#9aa4ab',strokeWidth:11}),C(-34,34,13,'#d4372c',line())]);
export const crankHook=()=>fx([RR(-44,-52,88,104,8,CREAM,line()),C(0,-34,7,'#56606a'),T('SPARE CRANK',0,40,13,'#a3241d',{maxWidth:80})]);
export const socket=()=>fx([RR(-36,-30,72,60,8,'#9aa4ab',line()),C(0,0,16,'#12161c',line())]);
export const vaultDoor=()=>art(340,500,[RR(4,4,332,492,10,'#8d99a2',line(INK,5)),RR(30,30,280,440,6,'#a9b4bb',line()),
  ...[[46,46],[294,46],[46,250],[294,250],[46,454],[294,454]].map(([x,y])=>C(x,y,9,'#56606a',line(INK,2))),
  C(170,240,64,'none',{stroke:'#56606a',strokeWidth:14}),D('M170 176 V304 M106 240 H234',{fill:'none',stroke:'#56606a',strokeWidth:10}),C(170,240,18,MUST,line()),
  RR(90,356,160,50,6,CREAM,line()),T('PUSH / PULL?',170,390,20,'#26343b',{maxWidth:146})]);
export const burst=(text,color=TANG)=>fx([P(star(0,0,150,86,14),color,line(INK,5)),T(text,0,14,40,CREAM,{maxWidth:200})]);
