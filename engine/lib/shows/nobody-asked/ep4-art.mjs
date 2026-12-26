// Artwork for NOBODY ASKED, episode four: Sterling's perfect studio, the wings and the
// house of the bingo hall, the front row, and the room at the other end of the vent.
import {draw,art,fx} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

// The renderer puts a small contact shadow at a prop's anchor. This moves the drawing
// away from the anchor, so the shadow can fall somewhere it will not be noticed.
export const shifted=(a,dx,dy)=>fx([G(a.items[0].items,{transform:{x:dx,y:dy}})]);

// ---- Sterling Conversations ----
const trophy=(x,y,s=1)=>G([D('M-15 -54 H15 C16 -30 9 -22 3 -20 V-10 H12 V0 H-12 V-10 H-3 V-20 C-9 -22 -16 -30 -15 -54Z',{fill:'#e3b84c',...line(INK,2)}),D('M-15 -48 C-28 -48 -24 -30 -11 -30 M15 -48 C28 -48 24 -30 11 -30',{fill:'none',stroke:'#e3b84c',strokeWidth:4})],{transform:{x,y,scale:s}});
const padded=x=>[RR(x-12,158,170,404,6,'#6b4425',line()),RR(x,170,146,392,4,V(x,0,x+146,0,'#7c2f3a','#5a1f2a'),line()),D(dots([0,1,2,3,4,5,6].flatMap(r=>[0,1,2,3].map(c=>[x+20+c*33,196+r*50])),6),{fill:'#e3b84c'})];
export function velvet({night=false,lit=false}={}){
  const sky=night?V(0,130,0,410,'#101a38','#2a2f58','#584a6c'):V(0,130,0,410,'#a9d3e6','#dcecea','#f6e6c8'),tower=night?'#1a2344':'#8fa9b8',near=night?'#121a34':'#6d8898';
  return art(1280,720,[
    R(0,0,1280,720,V(0,0,0,560,'#2f5a53','#234540','#18302d')),
    ...Array.from({length:12},(_,i)=>D(`M${i*110-20} 0 C${i*110+6} 160 ${i*110-34} 320 ${i*110-8} 560 H${i*110+30} C${i*110+4} 320 ${i*110+46} 160 ${i*110+22} 0Z`,{fill:'#1b3733',opacity:.55})),
    // The view
    RR(396,122,488,300,6,'#c9a04a',line()),R(410,136,460,272,sky,line(INK,2)),
    D('M410 408 V300 H450 V250 H490 V320 H540 V220 H556 V196 H564 V220 H580 V330 H640 V270 H690 V340 H740 V236 H790 V300 H830 V262 H870 V408Z',{fill:tower}),
    D('M410 408 V350 H470 V330 H520 V372 H600 V344 H660 V380 H720 V350 H770 V320 H812 V366 H870 V408Z',{fill:near}),
    ...(night?[D(dots([[458,270],[470,290],[548,240],[560,262],[552,300],[652,290],[672,310],[750,256],[768,280],[752,312],[842,286],[430,366],[486,346],[616,360],[640,372],[784,340],[796,356],[850,384]],6),{fill:'#ffd76a'}),C(800,176,15,'#f4ecc8')]:[C(790,190,26,'#fff3cf')]),
    R(636,136,8,272,'#c9a04a',line(INK,2)),
    // The sign
    RR(424,36,432,66,8,'#14201f',line('#c9a04a',5)),T('STERLING CONVERSATIONS',640,79,28,'#f3d894',{maxWidth:396}),
    // Eleven years of being first
    ...[238,928].flatMap(x=>[290,396].map(y=>RR(x-8,y,130,10,3,'#8a5a34',line()))),
    ...[238,928].flatMap(x=>[290,396].flatMap(y=>[0,1,2].map(i=>trophy(x+18+i*39,y,.9)))),
    // Panelling
    R(0,440,1280,122,V(0,440,0,562,'#7a4c2e','#4f2f1c'),line()),...[230,410,590,770,950].map(x=>RR(x,456,100,90,4,'#00000000',line('#a8743f',3))),
    ...padded(48),...padded(1086),C(178,372,8,'#e3b84c',line(INK,2)),C(1102,372,8,'#e3b84c',line(INK,2)),
    // A brass vent, exactly where the other one is
    RR(1120,56,130,66,5,'#b98d3c',line()),R(1129,63,112,53,lit?V(0,63,0,116,'#ffe9a4','#ffb84a'):'#1a2422'),...[0,1,2,3,4].map(i=>R(1129,66+i*11,112,5,lit?'#7a5320':'#8a6a30')),
    ...(lit?[C(1185,90,150,O(1185,90,150,'#ffd88a66','#ffd88a00'))]:[]),
    R(0,562,1280,158,V(0,562,0,720,'#4a3020','#22140c')),E(640,652,470,52,'#6b2430',line('#c9a04a',5)),E(640,652,410,38,'#7c2f3a'),
    R(0,0,1280,720,O(640,330,800,night?'#ffc98a18':'#fff1d018','#00000000',night?'#040a0cd8':'#08121296'))
  ]);
}
// Wingback armchair: anchored under the feet of whoever sits in it.
export const armchair=(c='#7c3a2a',d='#5c281c')=>fx([G([D('M-86 -12 V4 M86 -12 V4',{fill:'none',stroke:'#2c1810',strokeWidth:12}),D('M-84 -150 C-104 -330 -82 -384 0 -388 C82 -384 104 -330 84 -150Z',{fill:V(0,-388,0,-150,c,d),...line()}),D(dots([[-40,-320],[0,-326],[40,-320],[-22,-280],[22,-280]],6),{fill:'#e3b84c'}),RR(-92,-132,184,72,14,d,line()),RR(-122,-212,46,204,20,c,line()),RR(76,-212,46,204,20,c,line()),RR(-80,-70,160,60,6,d,line())],{transform:{x:0,y:-44}})]);
export const sideTable=()=>fx([E(0,-132,74,13,'#8a5a34',line()),D('M-6 -122 H6 V-10 H34 V0 H-34 V-10 H-6Z',{fill:'#5c3a22',...line()})]);
export const goldMic=()=>fx([D('M-24 0 H24 M0 0 V-50',{fill:'none',stroke:'#8a6a30',strokeWidth:8}),RR(-17,-110,34,62,17,V(-17,0,17,0,'#ffe9a4','#e3b84c','#9a7228'),line()),D('M-13 -92H13 M-13 -80H13 M-13 -68H13',{fill:'none',stroke:'#7a5320',strokeWidth:3})]);
// The contract, after a forty-degree cotton cycle. The pen is there for scale.
export const tiny=()=>art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#7a4c2e','#4a2b19')),D('M0 120 C300 100 700 150 1280 116 M0 300 C400 330 900 280 1280 310 M0 520 C300 500 800 546 1280 516',{fill:'none',stroke:'#5c3820',strokeWidth:4}),RR(190,60,900,560,26,'#1d3532',line('#c9a04a',6)),
  E(566,462,80,12,'#00000055'),
  G([D('M-58 -86 L-34 -80 L-8 -88 L22 -82 L56 -88 L60 -40 L54 4 L60 50 L54 88 L20 84 L-10 90 L-36 84 L-60 88 L-56 40 L-62 -6 L-56 -50Z',{fill:'#fbf6ea',...line()}),T('CONTRACT',0,-58,17,'#26343b',{maxWidth:96}),D('M-42 -42 H40 M-42 -30 H34 M-42 -18 H42 M-42 -6 H28 M-42 6 H38',{fill:'none',stroke:'#9aa6ab',strokeWidth:3}),D('M-40 58 H42',{fill:'none',stroke:INK,strokeWidth:2}),T('x',-46,56,12,'#a3241d')],{transform:{x:560,y:366,rotate:-5}}),
  G([RR(-190,-22,260,44,20,V(0,-22,0,22,'#3a4a50','#141c20'),line()),RR(60,-25,26,50,5,'#e3b84c',line()),D('M86 -18 L150 -6 L168 0 L150 6 L86 18Z',{fill:'#e3b84c',...line()}),RR(-150,-30,96,9,4,'#e3b84c',line(INK,2))],{transform:{x:850,y:372,rotate:-168}}),
  R(0,0,1280,720,O(620,350,760,'#fff1d022','#00000000','#0c0602a8'))
]);
export const ink=()=>fx([D('M-34 8 C-26 -14 -20 -10 -20 4 C-14 -10 -8 -8 -8 4 C-2 -8 6 -6 4 6 C14 -2 22 -4 34 -2',{fill:'none',stroke:'#1f3f8f',strokeWidth:4})]);

// ---- The bingo hall ----
const radiator=(x,y,s=1)=>G([...Array.from({length:7},(_,i)=>RR(i*20,-84,16,84,7,'#d9d2c0',line(INK,2))),R(-8,-22,152,6,'#b9b09a'),C(-14,-14,9,'#a3241d',line(INK,2))],{transform:{x,y,scale:s}});
export function wings(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,560,'#4b4048','#3a3038','#2a222a')),...[150,300,450,600].map(x=>R(x,0,4,560,'#30272f')),
  // Rigging
  R(0,34,1280,16,'#6b4a2c',line()),...[70,96,122].map(x=>R(x,50,6,300,'#c4a26a')),...[73,99,125].map((x,i)=>RR(x-18,330+i*16,36,54,8,'#7a6a4a',line())),
  // Notices
  G([R(-86,-118,172,236,'#f4ecd8',line()),R(-86,-118,172,44,'#a3241d'),T('TONIGHT',0,-87,26,'#fff1e0'),T('BINGO',0,-30,48,'#26343b'),D('M-60 -8 H60',{fill:'none',stroke:'#26343b',strokeWidth:3}),T('and then',0,20,18,'#5b6a72'),T('NOBODY ASKED',0,50,20,'#c8407f',{maxWidth:150}),T('(you may leave)',0,86,16,'#5b6a72')],{transform:{x:255,y:226,rotate:-2}}),
  RR(660,120,140,96,5,'#f0e6c8',line()),T('QUIET',730,156,28,'#a3241d'),T('numbers in progress',730,184,14,'#26343b',{maxWidth:120}),
  RR(660,260,96,140,6,'#6f8087',line()),R(672,276,72,18,'#2b3942'),...[0,1,2].map(i=>RR(674+i*24,310,16,40,3,'#d9dfd2',line(INK,2))),T('FUSES',708,382,15,'#1b2229'),
  // Stacked chairs and the radiator
  ...[0,1,2,3].map(i=>D(`M${20+i*4} ${548-i*34} V${470-i*34} H${112+i*4} V${548-i*34}`,{fill:'none',stroke:'#c9a04a',strokeWidth:7})),...[0,1,2,3].map(i=>RR(12+i*4,460-i*34,110,16,5,'#7c2f3a',line(INK,2))),
  radiator(590,556,.9),
  R(0,560,1280,160,V(0,560,0,720,'#7a5230','#3f2816')),D('M0 604 H1280 M0 660 H1280',{fill:'none',stroke:'#5a3a20',strokeWidth:4}),R(0,556,1280,6,INK),
  // The back of the curtain, and the light on the other side
  P([[1000,40],[1048,40],[1064,690],[984,690]],V(1000,0,1050,0,'#ffe0a0','#fff6d8')),
  ...[0,1,2].map(i=>D(`M${822+i*62} 40 C${842+i*62} 240 ${806+i*62} 460 ${820+i*62} 694 H${884+i*58} C${868+i*58} 460 ${896+i*60} 240 ${884+i*60} 40Z`,{fill:i%2?'#6a2028':'#7c2a32',...line('#3a1016',3)})),
  ...[0,1,2,3].map(i=>D(`M${1040+i*62} 40 C${1060+i*62} 240 ${1034+i*62} 460 ${1052+i*62} 694 H${1120+i*62} C${1096+i*62} 460 ${1124+i*62} 240 ${1104+i*62} 40Z`,{fill:i%2?'#6a2028':'#7c2a32',...line('#3a1016',3)})),
  R(0,0,1280,720,O(700,320,820,'#ffe0b018','#00000000','#0a0408b8'))
]);}
// The view from the stage. `open` lets the light in at the back.
const chairs=(y,s,n=5)=>[-1,1].flatMap(side=>Array.from({length:n},(_,i)=>{const w=84*s,x=640+side*(64*s+w/2+i*(w+8*s));return RR(Math.round(x-w/2),Math.round(y-70*s),Math.round(w),Math.round(92*s),Math.round(12*s),'#6b2a35',line('#2c1018',3))}));
export function house({open=false}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#35222f','#241722','#1a1018')),R(0,300,1280,420,V(0,300,0,720,'#3a2630','#20141c')),
  // Back wall
  ...[90,270,930,1110].map(x=>RR(x,90,90,150,4,'#46303c',line('#1c1018',3))),RR(420,60,440,46,5,'#efe3c4',line()),T('BINGO, TUESDAYS',640,92,26,'#a3241d',{maxWidth:410}),
  RR(556,124,168,186,4,'#5c3a22',line()),...(open?[R(566,134,148,176,V(0,134,0,310,'#fff6d8','#ffd98a')),P([[566,134],[540,146],[540,318],[566,310]],'#7a5230',line()),P([[714,134],[740,146],[740,318],[714,310]],'#7a5230',line())]:[R(566,134,72,176,'#7a5230',line()),R(642,134,72,176,'#7a5230',line()),R(578,150,48,60,'#2c1a10'),R(654,150,48,60,'#2c1a10')]),
  RR(610,108,60,16,3,'#2f8a50',line(INK,2)),T('EXIT',640,121,13,'#eafff0'),
  radiator(150,318,.62),
  // Aisle
  P([[590,312],[690,312],[800,720],[480,720]],open?V(0,312,0,720,'#c08a5a','#5a3430'):'#4a2a34'),
  ...chairs(356,.62),...chairs(424,.84),...chairs(516,1.12),...chairs(640,1.5,4),
  ...(open?[P([[566,310],[714,310],[860,720],[420,720]],'#ffe9b82c')]:[]),
  R(0,0,1280,720,O(640,340,780,open?'#ffe9b81c':'#fff1c810','#00000000','#050204c8'))
]);}
// The front row itself, in the spill from the stage.
export function front(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#36222f','#261822','#1a1018')),
  RR(560,40,160,150,4,'#5c3a22',line()),R(570,50,68,140,'#7a5230',line()),R(642,50,68,140,'#7a5230',line()),RR(604,18,72,20,3,'#2f8a50',line(INK,2)),T('EXIT',640,34,15,'#eafff0'),
  ...[80,250,950,1120].map(x=>RR(x,20,90,140,4,'#46303c',line('#1c1018',3))),radiator(150,196,.7),
  ...Array.from({length:13},(_,i)=>RR(i*102-26,196,92,90,14,'#4a1f29',line('#24101a',3))),
  ...Array.from({length:10},(_,i)=>RR(i*136-32,286,124,130,18,'#5a2630',line('#24101a',3))),
  R(0,648,1280,72,V(0,648,0,720,'#5a3430','#2c1a18')),
  E(640,430,560,330,O(640,430,560,'#ffe9b83a','#ffe9b800')),R(0,0,1280,720,O(640,380,760,'#00000000','#00000000','#050204c0'))
]);}
// Anchored at the floor under the middle of the row.
export const rowFront=()=>fx([...[-3,-2,-1,0,1,2,3].flatMap(i=>[RR(i*186-84,-290,168,230,24,V(0,-290,0,-60,'#8a3a46','#6b2a35'),line()),RR(i*186-80,-104,160,56,14,'#9a4450',line())]),...[-4,-3,-2,-1,0,1,2,3].map(i=>RR(i*186+82,-176,22,150,8,'#3a2418',line()))]);
export const tumbler=(spin=true)=>fx([D('M-44 0 L-22 -96 M44 0 L22 -96 M-34 -40 H34',{fill:'none',stroke:'#c9a04a',strokeWidth:9}),C(0,-160,72,'#dff0f033',line('#c9a04a',6)),G([...[[-30,24],[-8,38],[18,30],[36,10],[-42,2],[2,14],[-20,8],[24,-10]].map(([x,y],i)=>C(x,y,13,['#f4f0e4','#ffd76a','#ff9fd0','#8fe0ff'][i%4],line(INK,2)))],{transform:{x:0,y:-160},...(spin?{anim:{type:'spin',speed:.45}}:{})}),D('M-72 -160 H72 M0 -232 V-88 M-52 -210 C-20 -180 -20 -140 -52 -110 M52 -210 C20 -180 20 -140 52 -110',{fill:'none',stroke:'#c9a04a',strokeWidth:3}),D('M66 -112 L112 -84 L106 -74 L58 -98Z',{fill:'#c9a04a',...line(INK,2)})]);
export const ball=n=>fx([C(0,-20,20,'#ffd76a',line()),C(0,-20,13,'#fffdf4'),T(String(n),0,-14,16,INK,{maxWidth:22})]);
export const cue=(text,size=34)=>fx([RR(-92,-62,184,124,5,'#fbf6ea',line()),T(text,0,size/3,size,'#26343b',{maxWidth:166})]);
export const envelope=(text='TICKET')=>fx([RR(-46,-58,92,58,3,'#efe0bd',line()),D('M-46 -58 L0 -30 L46 -58',{fill:'none',...line(INK,2)}),T(text,0,-8,18,'#5a3a8a',{maxWidth:80})]);
export const handMic=()=>fx([RR(-7,-6,14,60,6,'#2b2233',line(INK,2)),C(0,-18,17,'#c9d3d8',line()),D('M-12 -24H12 M-14 -16H14',{fill:'none',stroke:'#5b6a72',strokeWidth:3})]);
export const oneOn=(n='1')=>fx([RR(-30,-56,60,112,9,'#1f2b34',line()),RR(-24,-46,48,90,4,'#f7f2f6'),R(-24,-46,48,18,'#ff7ab8'),T(n,0,12,40,'#26343b'),T('listener',0,30,11,'#5b6a72',{maxWidth:44})]);
export const playPhone=()=>fx([RR(-30,-56,60,112,9,'#1f2b34',line()),RR(-24,-46,48,90,4,'#f7f2f6'),R(-24,-46,48,18,'#ff7ab8'),C(0,8,17,'#ff7ab8'),P([[-5,-2],[10,8],[-5,18]],'#ffffff')]);
export const pool=()=>fx([E(0,0,330,60,'#ffe9b844'),P([[-60,-640],[60,-640],[330,0],[-330,0]],'#ffe9b81e')]);

// ---- Upstairs ----
export function upstairs(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,560,'#6a5a48','#5a4838','#46362a')),...Array.from({length:16},(_,i)=>R(i*84+20,0,26,560,'#74644e')),
  // Window, lace, moon
  RR(90,96,240,280,5,'#8a6a45',line()),R(104,110,212,252,V(0,110,0,362,'#141d3a','#343a64')),C(262,164,20,'#f4ecc8'),R(206,110,8,252,'#8a6a45'),D('M104 110 C150 200 130 300 112 362 H104Z M316 110 C270 200 290 300 308 362 H316Z',{fill:'#f4ecd8cc',...line(INK,2)}),
  // The 14
  RR(448,96,330,190,6,'#c9a04a',line()),R(462,110,302,162,'#dfe8dc'),R(462,238,302,34,'#8b9296'),RR(488,142,250,96,14,'#c23b33',line()),...[0,1,2,3].map(i=>RR(502+i*46,154,38,34,4,'#bfe6f5',line(INK,2))),RR(690,150,38,80,4,'#bfe6f5',line(INK,2)),RR(636,122,56,26,4,'#1b2229',line(INK,2)),T('14',664,142,20,'#ffd76a'),C(540,238,18,'#26343b',line()),C(690,238,18,'#26343b',line()),C(709,177,15,'#5a4636'),C(709,159,8,'#5a4636'),C(709,178,10,'#e0ac86',line(INK,2)),D('M697 170 H722 L719 160 H700Z',{fill:'#22407a',...line(INK,2)}),
  // Sideboard with a plant and a clock
  RR(60,420,330,144,5,'#7a4c2e',line()),R(76,436,140,112,'#8a5a38'),R(232,436,142,112,'#8a5a38'),C(204,492,6,'#e3b84c'),C(244,492,6,'#e3b84c'),RR(96,384,54,36,5,'#c8794a',line()),D('M122 386 C84 350 100 316 122 340 C126 296 160 312 134 346 C168 330 168 364 128 386Z',{fill:'#5d9e63',...line()}),D('M196 418 C194 396 256 396 254 418Z',{fill:'#22407a',...line()}),RR(188,410,74,10,5,'#1b2229'),RR(217,398,16,11,2,'#ffd76a',line(INK,2)),C(320,388,30,'#f4f0e4',line()),D('M320 388 V368 M320 388 L334 394',{fill:'none',stroke:INK,strokeWidth:4}),
  // Standard lamp
  R(1088,240,8,322,'#5c3a22'),E(1092,562,44,9,'#5c3a22',line()),P([[1046,240],[1138,240],[1118,150],[1066,150]],'#ffd98a',line()),C(1092,230,240,O(1092,230,240,'#ffd98a55','#ffd98a00')),
  R(0,560,1280,160,V(0,560,0,720,'#6b4428','#3a2212')),R(0,556,1280,6,INK),E(660,664,400,44,'#8a3a46',line('#e3b84c',4)),
  // The vent in the floor, and the show coming up through it
  P([[850,640],[1010,640],[1060,250],[800,250]],V(0,640,0,250,'#ff9fd066','#ff9fd000'),{anim:{type:'flicker',speed:.35,amplitude:12}}),
  P([[850,626],[1010,626],[1030,672],[830,672]],'#b98d3c',line()),P([[862,632],[998,632],[1014,665],[846,665]],'#ffb8dc'),D('M858 640 H1002 M854 648 H1006 M850 657 H1010',{fill:'none',stroke:'#8a6a30',strokeWidth:4}),
  R(0,0,1280,720,O(720,370,780,'#ffd98a14','#00000000','#0a0402b8'))
]);}
export const teacup=()=>fx([E(0,0,34,7,'#f4f0e4',line(INK,2)),D('M-20 -28 H20 C20 -8 12 -2 0 -2 C-12 -2 -20 -8 -20 -28Z',{fill:'#f4f0e4',...line()}),D('M20 -24 C34 -26 32 -8 16 -10',{fill:'none',...line(INK,4)}),D('M-6 -34 C-12 -46 4 -50 -2 -64',{fill:'none',stroke:'#ffffff88',strokeWidth:4,anim:{type:'float',speed:.5,amplitude:4}})]);

// ---- Tag ----
// Light behind the slats of the back-room vent. Anchor at 1185,140: the vent sits above it.
export const ventGlow=()=>fx([G([...[0,1,2,3,4,5].map(i=>R(-55,-29+i*11,110,5,'#ffd98a')),C(0,0,150,O(0,0,150,'#ffd98a66','#ffd98a00'))],{transform:{x:0,y:-43}})]);
// Sterling's own vent, filling the frame; the light and the slippers arrive separately.
export const ventClose=()=>art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#1f403b','#14292a','#0c1a1b')),...Array.from({length:10},(_,i)=>D(`M${i*134} 0 C${i*134+26} 200 ${i*134-24} 500 ${i*134+6} 720 H${i*134+48} C${i*134+20} 500 ${i*134+66} 200 ${i*134+42} 0Z`,{fill:'#0f2222',opacity:.6})),
  RR(300,160,680,360,14,V(0,160,0,520,'#c99b45','#8a6426'),line('#0a1212',6)),R(338,196,604,288,'#0c1314'),...[[320,180],[960,180],[320,500],[960,500]].map(([x,y])=>C(x,y,8,'#7a5320',line(INK,2)))
]);
export const ventCloseLight=()=>fx([R(-302,-484,604,288,V(0,-484,0,-196,'#ffd07a','#ffe9b0')),C(0,-340,520,O(0,-340,520,'#ffd98a55','#ffd98a00'))]);
export const slippers=()=>fx([D('M-70 0 C-72 -30 -40 -40 -22 -30 L-18 -200 H30 L26 -26 C30 -4 10 0 -70 0Z M50 0 C48 -30 80 -40 98 -30 L102 -200 H150 L146 -26 C150 -4 130 0 50 0Z',{fill:'#5a3a1acc'})]);
export const ventCloseSlats=()=>fx([0,1,2,3,4,5].map(i=>RR(-310,-468+i*48,620,22,4,'#a87c32',line('#3a2810',3))));
export const boomArm=()=>fx([D('M0 0 C-60 30 -96 70 -100 130 L-92 330',{fill:'none',stroke:'#3b3144',strokeWidth:9}),RR(-17,-14,34,58,17,'#c9d3d8',line()),D('M-13 0H13 M-13 12H13 M-13 24H13',{fill:'none',stroke:'#5b6a72',strokeWidth:3})]);
export const guestNote=()=>fx([RR(-58,-20,116,40,3,'#ffe98a',line(INK,2)),T('MRS. P',0,8,22,'#26343b',{maxWidth:104})]);
