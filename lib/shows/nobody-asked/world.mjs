// NOBODY ASKED: Matthew and Kyle record a podcast in the back room of a laundromat.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

export const cast={
  m:{name:'Matthew',emotion:'confident',rig:rig('0564_athletic_mechanic')},
  k:{name:'Kyle',emotion:'excited',rig:rig('068_plussize_bohemian')},
  b:{name:'Bex',emotion:'deadpan',rig:rig('0853_average_hacker')},
  p:{name:'Mrs. Petrakis',emotion:'suspicious',rig:rig('1389_plussize_knitwear')},
  g:{name:'Gord',emotion:'warm',rig:rig('1248_plussize_hacker')},
  v:{name:'Sterling Voss',emotion:'triumphant',rig:rig('0997_athletic_retro_computing')}
};
export const show=defineShow({slug:'nobody-asked',title:'NOBODY ASKED',cast,accent:'#ff7ab8'});

const washer=(x,y,s=1,{spin=true,color='#eef2f4'}={})=>G([RR(-62,-150,124,150,8,color,line()),RR(-54,-142,108,26,4,'#c9d3d8',line(INK,2)),C(-36,-129,7,'#4a5b66'),C(-14,-129,7,'#e8543f'),RR(10,-136,36,14,3,'#1f2b34'),C(0,-62,42,'#8b9aa3',line()),C(0,-62,32,O(0,-62,32,'#bfe6f5','#3f7f9c'),line(INK,2)),G([D('M-20 6 C-10 -18 14 -16 20 4 C10 18 -10 20 -20 6Z',{fill:'#e8b63f'}),D('M-6 -16 C6 -24 20 -10 12 0Z',{fill:'#e8543f'})],{transform:{x:0,y:-62},...(spin?{anim:{type:'spin',speed:.5}}:{})})],{transform:{x,y,scale:s}});
const crate=(x,y)=>[RR(x,y,64,44,4,'#d9b98a',line(INK,2)),...[0,1,2,3,4,5].map(i=>C(x+13+(i%3)*19,y+13+Math.floor(i/3)*19,7,'#b98d58'))];
const vent=(x,y,w=130,h=66)=>[RR(x,y,w,h,5,'#8b9aa3',line()),...[0,1,2,3,4].map(i=>R(x+10,y+9+i*11,w-20,5,'#2b3942'))];

// The podcast room. `air` lights the sign. The vent (top right) matters to the plot.
export function studio({air=true}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#6a5668','#4b3d4f','#30283a')),...[212,424,848,1060].map(x=>R(x,0,4,560,'#3b3144')),
  // Egg-carton soundproofing, unevenly applied
  ...[[250,90],[318,90],[250,138],[318,138],[386,96],[60,250],[128,250]].flatMap(([x,y])=>crate(x,y)),
  // Neon
  RR(470,70,340,96,12,'#231c2c',line('#120d18',5)),T('NOBODY ASKED',640,134,40,air?'#ff8fc6':'#5d4560',{maxWidth:310}),...(air?[E(640,120,240,90,O(640,120,240,'#ff7ab84a','#ff7ab800'))]:[]),
  RR(560,186,160,40,6,air?'#c8281e':'#3b2a2a',line('#120d18',4)),T('ON AIR',640,214,24,air?'#fff1e0':'#7a6060'),
  // Washers glimpsed through the doorway
  RR(860,130,230,430,6,'#d9dfd2',line()),R(872,142,206,406,'#a9c0bc'),R(872,500,206,48,'#7f9490'),washer(930,512,.8),washer(1026,512,.8,{spin:false}),RR(890,170,170,34,4,'#f4f0e4',line(INK,2)),T('SPIN CYCLE',975,194,20,'#2f7fc0'),
  ...vent(1120,64),
  // Shelf, clock and fairy lights
  RR(40,150,190,12,3,'#8a6a45',line()),RR(54,96,34,54,4,'#4aa3ea',line()),RR(94,108,28,42,4,'#e8b63f',line()),RR(128,90,44,60,4,'#eef2f4',line()),T('SOAP',150,126,12,'#2f7fc0'),C(1180,210,34,'#f4f0e4',line()),D('M1180 210 V188 M1180 210 L1196 218',{fill:'none',stroke:INK,strokeWidth:4}),
  D('M0 40 C120 80 220 20 340 50 C460 80 560 20 680 44 C800 70 900 24 1020 50 C1120 70 1200 30 1280 46',{fill:'none',stroke:'#2b2233',strokeWidth:3}),
  ...Array.from({length:13},(_,i)=>C(50+i*98,50+((i*37)%24)-6,7,['#ffd76a','#ff8fc6','#8fe0ff'][i%3],{anim:{type:'flicker',speed:.5+(i%4)*.1,phase:i/13}})),
  R(0,560,1280,160,V(0,560,0,720,'#4a3a3c','#251c22')),R(0,556,1280,6,INK),R(0,0,1280,720,O(620,320,820,'#ffd0a010','#00000000','#120a18b8'))
]);}
// The shop floor in front.
export function laundromat({night=true}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#cfe0da','#a9c0bc')),R(0,300,1280,14,'#7fb5ac'),R(0,318,1280,5,'#e8543f'),
  RR(60,70,420,210,6,night?V(0,70,0,280,'#16213a','#2b3a5a'):V(0,70,0,280,'#9fd4ea','#dff0f0'),line()),R(266,70,8,210,INK),...(night?[C(150,120,16,'#f4ecc8'),D(dots([[210,110],[330,100],[400,140],[440,96],[120,170]],4),{fill:'#ffffff'}),R(90,210,60,70,'#1b2740'),R(340,190,80,90,'#1b2740'),D(dots([[102,224],[126,240],[356,206],[390,226],[372,250]],9),{fill:'#ffd76a'})]:[]),T('ELCYC NIPS',270,250,38,night?'#ff8fc6':'#c86a94',{maxWidth:360}),
  RR(560,86,250,74,6,'#f4f0e4',line()),T('SPIN CYCLE',685,120,30,'#2f7fc0'),T('No dyeing. No dying.',685,146,16,'#a3241d'),RR(860,80,150,96,5,'#f0e6c8',line()),T('LOST SOCKS',935,108,17,'#26343b'),T('see bucket',935,134,15,'#5b6a72'),T('(full)',935,158,15,'#5b6a72'),
  ...vent(1090,70),...[0,1,2,3,4,5,6,7].map(i=>washer(90+i*157,520,1.02,{spin:i%3!==1})),R(0,520,1280,8,INK),
  R(0,526,1280,194,V(0,526,0,720,'#d9dfd2','#9fae9f')),D('M0 590 H1280 M0 660 H1280 M160 526 L60 720 M420 526 L360 720 M680 526 L680 720 M940 526 L1000 720 M1180 526 L1290 720',{fill:'none',stroke:'#b9c6b6',strokeWidth:3}),
  ...[260,640,1020].map(x=>RR(x-90,14,180,18,6,'#fbffff',line('#8b9aa3',3))),R(0,0,1280,720,O(640,300,840,'#ffffff10','#00000000','#10202a80'))
]);}
// Street outside at night, laundromat glowing.
export function street(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#0f1730','#2a2f52','#3a3454')),D(dots([[80,60],[220,110],[360,50],[520,90],[900,60],[1040,120],[1180,70]],4),{fill:'#ffffffcc'}),
  R(0,190,330,400,'#231d33',line()),R(980,150,300,440,'#262038',line()),D(dots([[50,240],[130,240],[210,300],[50,380],[1030,210],[1110,210],[1190,290],[1030,380],[1190,400]],34),{fill:'#e8b63f88'}),
  R(330,230,650,360,'#6b4a4a',line()),RR(370,330,390,220,6,'#cfe0da',line()),washer(440,546,.72),washer(540,546,.72,{spin:false}),washer(640,546,.72),RR(790,330,150,260,4,'#8a5a3a',line()),RR(806,346,118,150,4,'#cfe0da',line()),T('OPEN',865,420,24,'#e8543f'),
  RR(360,248,590,66,8,'#1b1626',line()),T('SPIN CYCLE',655,300,50,'#ff8fc6'),E(655,290,360,80,O(655,290,360,'#ff7ab833','#ff7ab800')),
  R(0,590,1280,130,V(0,590,0,720,'#4a4660','#26243a')),R(0,586,1280,6,INK),E(655,620,340,26,'#ffd0a022'),R(1090,300,10,290,'#120d18'),C(1095,296,60,O(1095,296,60,'#ffe9a4aa','#ffe9a400')),C(1095,296,13,'#fff3c4')
]);}
// Live show venue: the bingo hall.
export function hall(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#5a2630','#3a1820')),...Array.from({length:12},(_,i)=>D(`M${i*110-10} 0 C${i*110+20} 200 ${i*110-30} 380 ${i*110} 540 H${i*110+110} C${i*110+80} 380 ${i*110+130} 200 ${i*110+100} 0Z`,{fill:i%2?'#a3303a':'#8a2630'})),
  R(0,0,1280,46,'#c89a3c',line()),D(Array.from({length:16},(_,i)=>`M${i*80} 46 q40 46 80 0`).join(' '),{fill:'#c89a3c',...line()}),
  RR(400,96,480,120,10,'#1b1626',line('#c89a3c',6)),T('NOBODY ASKED',640,150,42,'#ff8fc6',{maxWidth:440}),T('LIVE  (after bingo)',640,192,26,'#ffe9a4'),
  RR(1010,120,190,230,8,'#f4f0e4',line()),T('B I N G O',1105,154,24,'#a3241d'),...Array.from({length:20},(_,i)=>C(1036+(i%5)*35,182+Math.floor(i/5)*42,14,i%7===2?'#e8b63f':'#dfe6e9',line(INK,2))),
  ...[200,1080].map(x=>P([[x-20,40],[x+20,40],[x+190,560],[x-190,560]],'#fff1c81c')),R(0,540,1280,180,V(0,540,0,720,'#a06a3c','#5a3820')),D('M0 590 H1280 M0 650 H1280',{fill:'none',stroke:'#7a4e2a',strokeWidth:4}),R(0,536,1280,8,INK),R(0,0,1280,720,O(640,340,820,'#ffe0b010','#00000000','#140508b0'))
]);}
// Audience seen from the stage; `seats` people-shaped silhouettes in the rows.
export function audience(seats=1){return art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#1a1018','#2c1a24')),...[260,400,560].flatMap((y,r)=>Array.from({length:9-r*2},(_,i)=>{const n=[0,9,16][r]+i,s=1+r*.45,x=640+(i-(8-r*2)/2)*132*s,full=n<seats&&r===0||n-9<seats-9&&r===1||n-16<seats-16&&r===2;return G([RR(-34,-10,68,62,8,'#5a2630',line()),...(full?[C(0,-42,24,'#3b2a3a'),D('M-36 16 C-34 -20 34 -20 36 16Z',{fill:'#3b2a3a'})]:[])],{transform:{x:Math.round(x),y,scale:s}})})),R(0,0,1280,720,O(640,330,760,'#fff1c814','#00000000','#000000b0'))]);}
export function title(episode){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#3b2a4a','#221830')),...Array.from({length:7},(_,i)=>C(640,250,110+i*92,'none',{stroke:'#ff7ab8',strokeWidth:6,opacity:.5-i*.065,anim:{type:'pulse',speed:.35,amplitude:4,phase:i/7}})),
  RR(596,120,88,170,44,'#c9d3d8',line('#120d18',5)),D('M606 170H674 M606 196H674 M606 222H674',{fill:'none',stroke:'#5b6a72',strokeWidth:6}),D('M566 220 C566 320 714 320 714 220 M640 296 V340 M596 342H684',{fill:'none',stroke:'#8b9aa3',strokeWidth:10}),
  T('NOBODY ASKED',645,472,132,'#120d18',{maxWidth:1120}),T('NOBODY ASKED',640,466,132,'#ff9fd0',{maxWidth:1120}),R(280,494,720,5,'#ffd76a'),T(episode.toUpperCase(),640,544,30,'#ffe9a4',{maxWidth:1000})
]);}
// App screen: a big number over a label. card() for anything else.
export function stats(big,label,small=''){return art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#2a2036','#140e1c')),RR(420,30,440,660,40,'#120d18',line('#3b3144',8)),RR(440,60,400,600,26,'#f7f2f6'),RR(440,60,400,90,26,'#ff7ab8'),T('Your Podcast',640,118,30,'#ffffff'),T(String(big),640,360,150,'#26343b',{maxWidth:360}),T(label,640,430,36,'#5b6a72',{maxWidth:360}),...(small?[T(small,640,500,22,'#a3241d',{maxWidth:360})]:[]),RR(500,560,280,56,28,'#ff7ab8'),T('BOOST',640,597,24,'#ffffff')]);}
export function card(rows,{bg=['#3b2a4a','#1a1224'],paper='#f7f2f6',w=720,h=430}={}){let y=(720-h)/2-20;return art(1280,720,[R(0,0,1280,720,V(0,0,0,720,...bg)),RR(640-w/2,340-h/2,w,h,10,paper,line('#1b2229',6)),...rows.map(([t,size,color='#26343b'])=>{y+=size*1.45;return T(t,640,Math.round(y),size,color,{maxWidth:w-60})}),R(0,0,1280,720,O(640,340,820,'#00000000','#00000000','#0c0612b0'))]);}

// ---- props ----
// Desk front: place at x 640, y 704, z above the actors (e.g. 800). Hides legs; hosts stand behind at y~700.
export const desk=()=>fx([RR(-430,-176,860,30,8,'#b98d58',line()),R(-410,-146,820,150,V(0,-146,0,4,'#8a6237','#5c4022'),line()),RR(-120,-120,240,80,6,'#f4f0e4',line()),T('NOBODY ASKED',0,-84,26,'#c8407f',{maxWidth:220}),T('ep. ?',0,-56,16,'#5b6a72')]);
// Microphone on a stand: put on the desk, base at desk height (y~528), z above desk.
export const mic=()=>fx([D('M-26 0 H26 M0 0 V-70',{fill:'none',stroke:'#3b3144',strokeWidth:8}),RR(-17,-126,34,62,17,'#c9d3d8',line()),D('M-13 -108H13 M-13 -96H13 M-13 -84H13',{fill:'none',stroke:'#5b6a72',strokeWidth:3})]);
export const headphones=(c='#ff7ab8')=>fx([D('M-33 4 C-36 -52 36 -52 33 4',{fill:'none',stroke:'#231c2c',strokeWidth:8}),RR(-43,-10,16,32,7,c,line(INK,2)),RR(27,-10,16,32,7,c,line(INK,2))]); // own at (0,-345)
export const laptop=()=>fx([RR(-58,-70,116,72,6,'#3b4550',line()),RR(-50,-62,100,56,3,'#8fe0ff'),D('M-42 -30 q8 -20 16 0 q8 20 16 0 q8 -20 16 0 q8 20 16 0 q8 -20 16 0',{fill:'none',stroke:'#c8407f',strokeWidth:4}),RR(-70,0,140,10,4,'#5b6a72',line(INK,2))]);
export const recorder=()=>fx([RR(-52,-46,104,48,6,'#2b2233',line()),C(-22,-24,14,'#c9d3d8',line(INK,2)),C(22,-24,14,'#c9d3d8',line(INK,2)),RR(-8,-10,16,8,2,'#e8543f')]);
export const mug=(text='#2')=>fx([D('M-20 -38 H18 V0 H-20Z M18 -30 C36 -32 36 -6 18 -8',{fill:'#f4f0e4',...line()}),T(text,-1,-13,15,'#c8407f',{maxWidth:32})]);
export const basket=()=>fx([D('M-60 -46 H60 L48 6 H-48Z',{fill:'#5eb7e6',...line()}),D('M-50 -30H50 M-46 -14H46',{fill:'none',stroke:'#2f7fc0',strokeWidth:3}),D('M-52 -46 C-40 -76 -10 -60 0 -72 C14 -84 40 -66 52 -46Z',{fill:'#f4ecd8',...line()}),D('M10 -62 L34 -54 L22 -40Z',{fill:'#e8543f'})]);
export const phone=()=>fx([RR(-17,-34,34,66,6,'#1f2b34',line()),R(-13,-26,26,46,'#8fe0ff')]);
export const bubble=()=>fx([0,1,2,3,4,5].map(i=>C(0,0,7+(i*5)%9,'#ffffff66',{stroke:'#ffffffcc',strokeWidth:2,transform:{x:(i*47)%120-60,y:0},anim:{type:'steam',speed:.25,amplitude:110,phase:i/6}})));
export const washerProp=()=>fx([washer(0,0,1)]);
