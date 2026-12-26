// AFTER THE BELL: a spooky anthology, told by the woman who collects what is still out.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

export const cast={
  h:{name:'Mrs. Vellum',emotion:'warm',rig:rig('0774_tall_formal')},
  j:{name:'June',emotion:'neutral',rig:rig('0492_tall_tailored')},
  v:{name:'Dev',emotion:'neutral',rig:rig('1246_broad_workwear')},
  m:{name:'Miss Harrow',emotion:'deadpan',rig:rig('0678_tall_academic')},
  p:{name:'Page',emotion:'shy',rig:rig('2146_tall_monster_ghost')}
};
export const show=defineShow({slug:'after-the-bell',title:'AFTER THE BELL',cast,accent:'#e8a84a'});
export const poster={synopsis:'A library that closed in March is still taking returns. The woman sent to certify it empty finds that one book is still out.',genres:['Anthology','Supernatural','Mystery'],at:8,x:640,tagline:'Something is still out.'};

const BONE='#efe4c8',AMBER='#e8a84a',BLOOD='#6e1f2a',MOSS='#1f4a3f',MOON='#9fd6cf',NIGHT='#0d1418';
const vignette=(a='#05080ad0')=>R(0,0,1280,720,O(640,330,820,'#00000000','#00000000',a));
const glow=(x,y,r,c='#e8a84a')=>E(x,y,r,r,O(x,y,r,c+'55',c+'1c',c+'00'));
const flame=(x,y,s=1)=>G([D('M0 -26 C14 -8 12 8 0 10 C-12 8 -14 -8 0 -26Z',{fill:'#ffd56a'}),E(0,2,4,7,'#fff6d8')],{transform:{x,y,scale:s},anim:{type:'flicker',speed:.9}});
const candle=(x,y,h=60)=>[glow(x,y-h-16,110),RR(x-9,y-h,18,h,4,BONE,line()),flame(x,y-h-10),E(x,y,26,7,'#b8863a',line())];
// A shelf run: empty boards, or with a few spines.
const shelves=(x,y,w,h,{rows=4,books=0,wood='#3a2a22'}={})=>[R(x,y,w,h,'#171310',line()),
  ...Array.from({length:books},(_,i)=>{const row=i%rows,bx=x+14+(i*67)%(w-40),bh=(h/rows-22)-(i*13)%18;
    return R(bx,y+(row+1)*h/rows-bh-8,14+(i*7)%10,bh,[BLOOD,MOSS,'#8a6a2f','#2f3f5f'][i%4],line(INK,2));}),
  ...Array.from({length:rows+1},(_,i)=>R(x-6,y+i*h/rows-6,w+12,12,wood,line()))];
const arch=(x,y,w,h)=>[D(`M${x} ${y+h} V${y+w/2} C${x} ${y-w/6} ${x+w} ${y-w/6} ${x+w} ${y+w/2} V${y+h}Z`,{fill:V(0,y,0,y+h,'#1d3a46','#5a8f8c'),stroke:'#2a1d18',strokeWidth:12}),
  D(`M${x+w/2} ${y} V${y+h} M${x} ${y+w*.55} H${x+w} M${x} ${y+h*.68} H${x+w}`,{fill:'none',stroke:'#2a1d18',strokeWidth:6})];

// Mrs. Vellum's room: card drawers, a round window, candles.
export function study(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#3a1118','#1a080c')),
  ...[50,990].flatMap(x0=>{const at=Array.from({length:20},(_,i)=>[x0+(i%4)*62,90+Math.floor(i/4)*72]);
    return [RR(x0-10,80,262,372,6,'#5a3a26',line()),
      D(at.map(([x,y])=>`M${x} ${y}h56v64h-56Z`).join(' '),{fill:'#4a2f1f',...line()}),
      D(at.map(([x,y])=>`M${x+12} ${y+14}h32v16h-32Z`).join(' '),{fill:BONE}),D(at.map(([x,y])=>`M${x+23} ${y+44}h10v8h-10Z`).join(' '),{fill:AMBER})];}),
  C(640,230,150,'#2a1d18'),C(640,230,134,V(0,96,0,364,'#10222c','#2f5a60')),C(690,180,40,'#f2eed8'),C(706,170,36,'#14303a'),
  D('M506 230 H774 M640 96 V364',{fill:'none',stroke:'#2a1d18',strokeWidth:9}),
  D('M520 364 C560 300 540 260 590 230 M560 300 L530 280 M562 276 L596 262',{fill:'none',stroke:'#05090b',strokeWidth:6}),
  R(0,600,1280,120,'#2a150f'),R(0,596,1280,6,INK),E(640,660,430,52,BLOOD),E(640,660,370,40,'none',{stroke:AMBER,strokeWidth:4}),
  ...candle(404,480,70),...candle(880,470,54),R(372,480,64,120,'#3a2a22',line()),R(848,470,64,130,'#3a2a22',line()),
  vignette()
]);}

// Foyer of the Alder Street Library: chained doors, the return slot, moonlight.
export function foyer({bell=false}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#1f3d3a','#122522')),
  ...arch(70,80,170,380),...arch(1040,80,170,380),
  P([[90,200],[230,200],[470,610],[180,610]],'#9fd6cf14'),P([[1060,200],[1190,200],[1100,610],[820,610]],'#9fd6cf14'),
  // Double doors with a chain
  RR(500,110,280,492,8,'#3a2a22',line()),R(518,128,118,474,'#4a362a',line()),R(644,128,118,474,'#4a362a',line()),
  ...[540,666].flatMap(x=>[RR(x,160,74,130,6,'#14303a',line()),RR(x,330,74,220,6,'#3a2a22',line())]),
  D(dots([[606,382],[618,392],[630,398],[642,400],[654,398],[666,392],[678,382]],10),{fill:'#b9c3c8'}),RR(628,404,30,30,5,AMBER,line()),
  R(470,70,340,36,'#2a1d18',line()),T('ALDER STREET LIBRARY',640,96,24,BONE,{maxWidth:320}),
  // Return slot and notice
  RR(312,300,130,190,10,'#8a6a2f',line()),RR(330,336,94,18,6,'#05090b'),T('RETURNS',377,390,24,'#1b1208'),T('slide books in',377,420,15,'#1b1208'),
  RR(840,190,160,200,4,BONE,line()),T('CLOSED',920,240,34,BLOOD),T('PERMANENTLY',920,274,20,BLOOD,{maxWidth:140}),...[300,320,340,360].map(y=>R(862,y,116,4,'#7b746055')),
  ...(bell?[D('M870 70 V130',{fill:'none',stroke:'#2a1d18',strokeWidth:8})]:[]),
  R(0,600,1280,120,'#241a16'),R(0,596,1280,6,INK),...Array.from({length:11},(_,i)=>D(`M${i*128} 720 L${240+i*80} 600`,{fill:'none',stroke:'#00000055',strokeWidth:3})),
  vignette()
]);}
// The emptied stacks.
export function stacks(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#182a33','#0e1a20')),
  ...shelves(40,110,230,490),...shelves(1010,110,230,490),
  ...shelves(330,160,180,400),...shelves(770,160,180,400),
  ...arch(550,110,180,360),C(600,190,30,'#f2eed8'),
  P([[550,250],[730,250],[900,610],[380,610]],'#9fd6cf12'),
  // Dust sheet over a trolley
  D('M760 600 C770 520 800 470 860 476 C930 470 950 540 962 600Z',{fill:'#a9b4ae',...line()}),D('M800 600 C808 540 830 510 838 490 M900 600 C896 540 890 520 874 488',{fill:'none',stroke:'#7d8a85',strokeWidth:5}),
  D('M200 0 V70 M640 0 V44 M1080 0 V70',{fill:'none',stroke:'#05090b',strokeWidth:5}),
  ...[[200,86],[1080,86]].map(([x,y])=>P([[x-34,y+10],[x+34,y+10],[x+18,y-22],[x-18,y-22]],MOSS,line())),
  R(0,600,1280,120,'#1c1512'),R(0,596,1280,6,INK),
  vignette()
]);}
// Children's corner, with a faded lighthouse on the wall.
export function nook(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#2c4a52','#1a2c34')),
  RR(400,70,480,420,16,V(0,70,0,490,'#20323f','#5d8a8a'),line('#3a2a22',12)),
  C(490,150,34,'#f2eed8'),P([[420,150],[640,180],[640,210],[420,250]],'#ffe9a422'),
  P([[622,430],[638,200],[690,200],[706,430]],BONE,line()),...[250,320,390].map(y=>R(632,y,64,22,BLOOD)),RR(634,162,60,40,4,AMBER,line()),P([[628,164],[664,128],[700,164]],BLOOD,line()),
  ...[0,1,2].map(i=>D(`M412 ${436+i*18} C480 ${416+i*18} 530 ${456+i*18} 600 ${436+i*18} C680 ${416+i*18} 760 ${456+i*18} 868 ${430+i*18}`,{fill:'none',stroke:['#8fc4bd','#6aa6a4','#4d8a8e'][i],strokeWidth:8})),
  ...shelves(60,240,260,360,{rows:3}),...shelves(960,240,260,360,{rows:3}),
  RR(560,500,160,44,8,'#8a6a2f',line()),T('STORY CORNER',640,530,20,'#1b1208',{maxWidth:140}),
  R(0,600,1280,120,'#241a16'),R(0,596,1280,6,INK),E(640,668,480,54,MOSS),E(640,668,420,42,'none',{stroke:AMBER,strokeWidth:5,opacity:.6}),
  ...candle(120,240,48),...candle(1160,240,48),
  vignette()
]);}
// Outside, after.
export function street(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#0a141c','#21404a')),
  D(dots(Array.from({length:40},(_,i)=>[(i*433)%1280,(i*173)%220]),3),{fill:'#efe4c8aa'}),C(1100,120,52,'#f2eed8'),
  P([[330,190],[640,70],[950,190]],'#3a2a2a',line()),R(360,190,560,390,'#4a3436',line()),
  ...[400,470,780,850].map(x=>R(x,230,34,350,'#5c4446',line())),
  RR(560,330,160,250,70,'#14100e',line()),R(350,196,580,26,'#2a1d1f',line()),T('ALDER STREET LIBRARY',640,216,22,BONE,{maxWidth:420}),
  C(640,140,26,'#14303a',line()),
  D('M150 590 C170 470 140 380 180 300 M172 420 L100 340 M166 370 L240 300 M180 300 L150 230 M178 320 L226 240',{fill:'none',stroke:'#070b0d',strokeWidth:11}),
  R(0,580,1280,140,V(0,580,0,720,'#1a2428','#0a1013')),R(0,576,1280,6,INK),
  R(1010,330,12,260,'#070b0d'),glow(1016,320,130),C(1016,320,20,'#ffe9a4',line()),
  vignette()
]);}
export function title(sub){return art(1280,720,[
  R(0,0,1280,720,O(640,330,760,'#3a1118','#1a080c','#05080a')),
  RR(170,90,940,500,10,'none',{stroke:AMBER,strokeWidth:5}),RR(188,108,904,464,6,'none',{stroke:'#e8a84a66',strokeWidth:2}),
  // Bell
  D('M596 236 C600 160 620 140 640 140 C660 140 680 160 684 236 L700 250 H580Z',{fill:AMBER,...line()}),C(640,262,13,AMBER,line()),C(640,132,10,AMBER,line()),
  T('AFTER THE BELL',644,386,104,'#05080a',{maxWidth:860}),T('AFTER THE BELL',640,380,104,BONE,{maxWidth:860}),
  R(380,420,520,4,BLOOD),T(sub,640,488,40,AMBER,{maxWidth:820}),T('tales of what is still out',640,540,26,MOON)
]);}
// Full-frame insert: an index card or ledger page. rows: [text, size, colour].
export function card(rows,{paper='#efe4c8',w=760,h=430}={}){let y=(720-h)/2-70;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#2a1a14','#120a08')),RR(640-w/2,290-h/2,w,h,10,paper,line(INK,6)),
  R(640-w/2+22,290-h/2+68,w-44,3,'#a3413a'),...Array.from({length:5},(_,i)=>R(640-w/2+22,290-h/2+132+i*58,w-44,2,'#5d7f8f44')),
  ...rows.map(([t,size,color='#26201c'])=>{y+=size*1.55;return T(t,640,Math.round(y),size,color,{maxWidth:w-70})}),
  vignette()
]);}
// Close on the return slot and the bin under it.
export function slot(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#1f3d3a','#0e1f1d')),
  RR(380,40,520,250,18,'#8a6a2f',line(INK,5)),RR(430,130,420,54,16,'#05090b',line()),T('RETURNS',640,100,44,'#1b1208'),T('slide books in',640,240,28,'#1b1208'),
  C(408,68,8,'#4a3714'),C(872,68,8,'#4a3714'),C(408,262,8,'#4a3714'),C(872,262,8,'#4a3714'),
  P([[360,420],[920,420],[870,660],[410,660]],'#3a2a22',line(INK,5)),R(360,404,560,22,'#5a3a26',line()),
  vignette()
]);}

// ---- props ----
export const book=(cover=BLOOD)=>art(96,30,[RR(2,4,92,24,4,cover,line()),R(10,8,80,15,BONE,line(INK,1)),R(2,4,12,24,cover,line()),R(22,14,56,2,'#b9ac8c')]);
export const heldBook=()=>fx([RR(-34,-46,68,88,5,'#2f6f7a',line()),R(-34,-46,11,88,'#1d4a53'),P([[2,14],[8,-26],[18,-26],[22,14]],BONE),C(13,-30,5,AMBER),T('LOW',4,28,12,BONE),T('WATER',4,39,12,BONE,{maxWidth:50})]);
export const openBook=()=>fx([P([[-58,-26],[0,-14],[58,-26],[58,24],[0,38],[-58,24]],'#2f6f7a',line()),P([[-52,-30],[0,-18],[0,30],[-52,18]],BONE,line(INK,2)),P([[52,-30],[0,-18],[0,30],[52,18]],BONE,line(INK,2)),
  D('M-42 -12 L-10 -5 M-42 0 L-10 7 M-42 12 L-10 19 M42 -12 L10 -5 M42 0 L10 7 M42 12 L10 19',{fill:'none',stroke:'#7b7460',strokeWidth:3})]);
export const torch=()=>fx([P([[18,-12],[210,-76],[210,56],[18,8]],'#fff1b81c'),RR(-30,-12,44,22,5,'#3b4a52',line()),P([[12,-16],[24,-20],[24,16],[12,12]],'#8b98a0',line()),E(24,-2,4,15,'#fff6c8')]);
export const clipboard=()=>fx([RR(-30,-42,60,82,6,'#8a6237',line()),R(-23,-32,46,66,BONE),RR(-12,-48,24,12,3,'#b9c3c8',line(INK,2)),D('M-16 -18 H16 M-16 -4 H10 M-16 10 H16 M-16 24 H4',{fill:'none',stroke:'#7b7460',strokeWidth:4})]);
export const stamper=()=>fx([RR(-24,8,48,18,4,'#6b4a35',line()),R(-7,-18,14,28,'#8a6237'),C(0,-24,14,BLOOD,line())]);
export const handbell=()=>fx([RR(-6,-52,12,30,5,'#6b4a35',line()),D('M-28 14 C-24 -30 24 -30 28 14 L36 22 H-36Z',{fill:'#e8c257',...line()}),C(0,28,7,'#8a6a2f',line(INK,2))]);
export const lamp=(on=true)=>art(130,170,[...(on?[glow(65,62,64,'#9dffb0')]:[]),R(60,62,10,96,'#8a6a2f',line(INK,2)),E(65,160,34,8,'#8a6a2f',line()),
  D('M20 66 C24 30 106 30 110 66Z',{fill:on?'#3f9a72':'#1f4a3f',...line()}),...(on?[E(65,68,40,6,'#ffe9a4')]:[])]);
export const desk=()=>art(440,150,[RR(8,24,424,124,6,'#4a2f22',line()),RR(0,6,440,28,6,'#6b4a35',line()),...[0,1,2].map(i=>RR(26+i*134,52,120,78,6,'#3a2418',line())),RR(160,66,120,32,4,BONE,line()),T('ISSUE DESK',220,89,18,'#2a1d18',{maxWidth:110})]);
export const bellRope=()=>fx([D('M0 -250 V0',{fill:'none',stroke:'#c9a46a',strokeWidth:9}),D('M-24 24 C-20 -16 20 -16 24 24 L32 32 H-32Z',{fill:'#e8c257',...line()}),C(0,38,6,'#8a6a2f')]);
export const wisp=()=>fx([C(0,0,26,O(0,0,26,'#d8fff0cc','#9fd6cf44','#9fd6cf00'),{anim:{type:'pulse',speed:.6,amplitude:4}}),C(0,0,6,'#eafff7')]);
export const stampMark=()=>fx([RR(-210,-46,420,92,12,'none',{stroke:'#a3241dcc',strokeWidth:9}),T('RETURNED',0,22,62,'#a3241d',{maxWidth:390})]);
