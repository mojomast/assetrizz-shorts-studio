// DEAD WEIGHT: Matthew and Kyle clean a space station that was hoping for astronauts.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

export const cast={
  m:{name:'Matthew',emotion:'confident',rig:rig('1936_petite_retrofuturist','0564_athletic_mechanic')},
  k:{name:'Kyle',emotion:'excited',rig:rig('1308_athletic_retrofuturist','068_plussize_bohemian')},
  // The same two men in spacesuits, for anything outside the airlock.
  mx:{name:'Matthew',emotion:'nervous',rig:rig('2012_broad_robot_space_maintenance','0564_athletic_mechanic')},
  kx:{name:'Kyle',emotion:'excited',rig:rig('2012_broad_robot_space_maintenance','068_plussize_bohemian')},
  c:{name:'Commander Reyes',emotion:'angry',rig:rig('0434_average_retrofuturist')},
  d:{name:'Dr. Lind',emotion:'deadpan',rig:rig('1817_tall_retrofuturist')},
  u:{name:'MAUDE',emotion:'deadpan',rig:rig('2099_broad_robot_crt_head')}
};
export const show=defineShow({slug:'dead-weight',title:'DEAD WEIGHT',cast,weightless:true,accent:'#7fd0e8'});

const chunk=(points,size,o)=>Array.from({length:Math.ceil(points.length/24)},(_,i)=>D(dots(points.slice(i*24,i*24+24),size),o));
const stars=(n,x0,y0,w,h)=>[...chunk(Array.from({length:n},(_,i)=>[x0+(i*433)%w,y0+(i*277)%h]),2,{fill:'#ffffffcc'}),...chunk(Array.from({length:Math.ceil(n/4)},(_,i)=>[x0+(i*719+60)%w,y0+(i*389+40)%h]),4,{fill:'#cfe8ff',anim:{type:'flicker',speed:.4}})];
const earth=(cx,cy,r)=>[C(cx,cy,r*1.06,O(cx,cy,r*1.06,'#6fc3f000','#6fc3f000','#8fd8ff66','#8fd8ff00')),C(cx,cy,r,O(cx-r*.3,cy-r*.5,r*1.5,'#7cc7ee','#2f7fb8','#0d3357')),
  D(`M${cx-r*.55} ${cy-r*.62} q${r*.2} ${-r*.12} ${r*.36} ${r*.02} q${r*.12} ${r*.14} ${-r*.08} ${r*.2} q${-r*.24} ${r*.06} ${-r*.28} ${-r*.22}Z M${cx+r*.08} ${cy-r*.86} q${r*.26} ${-r*.02} ${r*.42} ${r*.18} q${-r*.1} ${r*.2} ${-r*.3} ${r*.12} q${-r*.18} ${-r*.12} ${-r*.12} ${-r*.3}Z`,{fill:'#5fa36a'}),
  D(`M${cx-r*.7} ${cy-r*.4} q${r*.4} ${-r*.1} ${r*.7} ${r*.04} M${cx-r*.2} ${cy-r*.7} q${r*.3} ${-r*.08} ${r*.6} ${r*.06} M${cx+r*.1} ${cy-r*.45} q${r*.2} ${-r*.06} ${r*.5} ${r*.08}`,{fill:'none',stroke:'#ffffffaa',strokeWidth:Math.max(4,r*.03)})];
const pad=(x,y,w,h)=>[RR(x,y,w,h,12,V(0,y,0,y+h,'#f1f4f5','#cfd8dc'),line('#8b9aa3',3)),D(`M${x+14} ${y+h/2} H${x+w-14}`,{fill:'none',stroke:'#b7c3c9',strokeWidth:3})];
const handle=(x,y,w=70)=>D(`M${x} ${y} v-14 h${w} v14`,{fill:'none',stroke:'#2f7fc0',strokeWidth:9});

// The main module: the everyday set. Straight-on corridor with a round hatch behind.
export function module({plants=false,alarm=false}={}){return art(1280,720,[
  R(0,0,1280,720,alarm?V(0,0,0,720,'#a06a66','#7a4b4c'):V(0,0,0,720,'#dfe6e9','#aebcc4')),
  P([[0,0],[1280,0],[940,150],[340,150]],'#c3ced4',line('#8b9aa3',3)),P([[0,720],[1280,720],[940,560],[340,560]],'#9fadb5',line('#8b9aa3',3)),
  P([[0,0],[340,150],[340,560],[0,720]],alarm?'#8f6563':'#cdd7dc',line('#8b9aa3',3)),P([[1280,0],[940,150],[940,560],[1280,720]],alarm?'#8f6563':'#cdd7dc',line('#8b9aa3',3)),
  R(340,150,600,410,'#b3c0c7',line('#8b9aa3',3)),
  // Hatch
  C(640,352,176,'#7f8f98',line()),C(640,352,150,O(640,352,150,'#22313a','#3b4d57','#566a75'),line()),C(640,352,96,'none',{stroke:'#8b9aa3',strokeWidth:5}),
  D(dots(Array.from({length:16},(_,i)=>[Math.round(640+Math.cos(i*Math.PI/8)*163)-4,Math.round(352+Math.sin(i*Math.PI/8)*163)-4]),8),{fill:'#dfe6e9'}),RR(590,160,100,26,6,'#1f2b34'),T('NODE 2',640,179,17,'#7fe3c0'),
  // Ceiling lamps
  ...[470,640,810].map(x=>P([[x-46,120],[x+46,120],[x+66,60],[x-66,60]],alarm?'#ff5a48':'#fbffff',line('#8b9aa3',3))),
  ...(plants?[...[0,1,2].flatMap(i=>[RR(36+i*96,300-i*4,82,150,8,'#26343b',line()),R(42+i*96,308-i*4,70,40,'#b26fe08a'),D(`M${76+i*96} ${440-i*4} q-34 -40 -20 -74 M${76+i*96} ${440-i*4} q26 -44 26 -80 M${76+i*96} ${440-i*4} q-2 -50 2 -92`,{fill:'none',stroke:'#4fa35c',strokeWidth:7}),C(56+i*96,366-i*4,13,'#5fbf6c',line(INK,2)),C(102+i*96,360-i*4,13,'#5fbf6c',line(INK,2)),C(78+i*96,346-i*4,14,'#e8543f',line(INK,2))])]
    :[RR(40,250,150,104,8,'#26343b',line()),RR(52,262,126,72,4,'#0d2a33'),D('M58 316 L84 300 L104 312 L130 280 L170 290',{fill:'none',stroke:'#7fe3c0',strokeWidth:4,anim:{type:'flicker',speed:.8}}),RR(206,276,90,70,8,'#26343b',line()),...[0,1,2,3].map(i=>C(224+i%2*46,296+Math.floor(i/2)*30,8,['#67d391','#f0c44c','#e8543f','#5eb7e6'][i],{...line(INK,2),anim:{type:'blink',speed:.3+.1*i,phase:i/4}})),RR(52,376,230,30,5,'#f0e6c8',line()),T('PLEASE DO NOT LICK THE WALLS',167,396,12,'#a3241d',{maxWidth:214})]),
  // Right wall: porthole and clutter
  C(1094,300,86,'#8b9aa3',line()),C(1094,300,68,O(1094,300,68,'#0a1524','#050a14'),line()),...stars(14,1044,250,96,92),E(1094,352,52,15,'#5fb0e0'),
  RR(980,420,240,70,8,'#e3e9ec',line('#8b9aa3',3)),T('DAYS SINCE LAST INCIDENT',1100,444,14,'#26343b',{maxWidth:210}),RR(1066,450,68,32,4,'#1f2b34'),T('0',1100,476,26,'#ff6a55'),
  handle(120,520,90),handle(1060,540,90),handle(430,640,90),handle(760,640,90),
  D('M0 86 C160 110 240 40 338 160 M1280 120 C1180 90 1080 190 944 170',{fill:'none',stroke:'#e8a23c',strokeWidth:8}),D('M0 110 C170 140 250 70 338 176',{fill:'none',stroke:'#4a5b66',strokeWidth:6}),
  R(0,0,1280,720,O(640,340,820,'#00000000','#00000000',alarm?'#2a060690':'#10202a55'))
]);}
// The window module: Earth fills the view. Best for quiet scenes.
export function cupola(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#050a14','#0a1730')),...stars(60,0,0,1280,420),...earth(640,1010,720),
  D('M-20 -20 H1300 V740 H-20Z',{fill:'none',stroke:'#59686f',strokeWidth:64}),D('M-20 -20 H1300 V740 H-20Z',{fill:'none',stroke:'#8b9aa3',strokeWidth:40}),
  ...[[330,0,410,250],[950,0,870,250],[0,300,410,250],[1280,300,870,250],[0,620,410,520],[1280,620,870,520],[330,720,410,520],[950,720,870,520]].flatMap(([a,b,c,d])=>[D(`M${a} ${b} L${c} ${d}`,{fill:'none',stroke:'#59686f',strokeWidth:44}),D(`M${a} ${b} L${c} ${d}`,{fill:'none',stroke:'#8b9aa3',strokeWidth:28})]),
  RR(400,236,480,296,30,'none',{stroke:'#59686f',strokeWidth:34}),RR(400,236,480,296,30,'none',{stroke:'#a9b7be',strokeWidth:20}),
  D(dots([[430,232],[640,232],[850,232],[430,528],[640,528],[850,528],[396,380],[876,380]],8),{fill:'#4a5b66'}),
  R(0,0,1280,720,O(640,380,800,'#7cc7ee18','#00000000','#02060cb0'))
]);}
// Airlock: suits on the wall, big door, a panel that should be left alone.
export function airlock({open=false}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#9fadb5','#5f707a')),...[0,1,2,3,4,5].map(i=>R(i*220+30,0,8,720,'#4a5b66')),
  RR(400,70,480,520,60,'#3b4d57',line('#1b2229',6)),RR(436,104,408,452,44,open?V(0,104,0,556,'#050a14','#0a1730'):V(436,0,844,0,'#c9d3d8','#93a3ac'),line('#1b2229',4)),
  ...(open?[...stars(26,446,114,380,420),C(640,1000,520,O(640,900,520,'#7cc7ee','#2f7fb8','#0d3357'))]:[C(640,300,72,'#22313a',line()),C(640,300,54,O(640,300,54,'#0a1524','#050a14'),line()),...stars(8,600,262,78,74),D('M640 430 m-60 0 h120 M640 430 m0 -60 v120',{fill:'none',stroke:'#c23b33',strokeWidth:16}),C(640,430,60,'none',{stroke:'#c23b33',strokeWidth:14})]),
  D('M400 40 L440 66 M480 40 L520 66 M560 40 L600 66 M640 40 L680 66 M720 40 L760 66 M800 40 L840 66',{fill:'none',stroke:'#e8b63f',strokeWidth:16}),
  RR(520,4,240,34,6,'#1f2b34'),T(open?'AIRLOCK  OPEN':'AIRLOCK  SEALED',640,28,20,open?'#ff6a55':'#7fe3c0'),
  // Suits
  ...[90,240].flatMap(x=>[RR(x-52,170,104,330,16,'#3b4d57',line()),C(x,220,38,'#eef2f4',line()),E(x,222,26,22,'#2f4a5c',line()),RR(x-36,262,72,120,18,'#eef2f4',line()),R(x-22,290,44,28,'#8b9aa3'),RR(x-34,384,28,100,10,'#eef2f4',line()),RR(x+6,384,28,100,10,'#eef2f4',line())]),
  // Panel
  RR(950,180,270,320,12,'#33464f',line()),RR(970,200,230,92,6,'#0d2a33',line()),T('PRESSURE',1085,230,20,'#7fe3c0'),T(open?'NONE':'FINE',1085,272,36,open?'#ff6a55':'#7fe3c0'),
  RR(980,316,96,78,8,'#c8281e',line()),T('OPEN',1028,362,22,'#ffffff'),RR(1096,316,96,78,8,'#3f9a5c',line()),T('DO NOT',1144,350,17,'#ffffff'),T('OPEN',1144,374,17,'#ffffff'),RR(980,412,212,66,6,'#f0e6c8',line()),T('ASK FIRST',1086,440,20,'#a3241d'),T('(ask someone else)',1086,464,14,'#26343b'),
  R(0,600,1280,120,'#3b4d57'),R(0,596,1280,6,INK),R(0,0,1280,720,O(640,330,820,'#00000000','#00000000','#0a1218a0'))
]);}
// Outside. `station` hides or shows the hull along the bottom edge.
export function exterior({station=true}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#04070f','#0a1730')),...stars(90,0,0,1280,560),...earth(300,1180,760),
  ...(station?[P([[560,720],[600,560],[1280,520],[1280,720]],V(0,520,0,720,'#dfe6e9','#8b9aa3'),line()),D('M640 556 V720 M780 548 V720 M930 540 V720 M1080 530 V720 M1220 524 V720',{fill:'none',stroke:'#8b9aa3',strokeWidth:5}),handle(700,556,90),handle(980,540,90),
    R(860,300,16,240,'#8b9aa3',line()),...[0,1,2,3].flatMap(i=>[R(884+i*98,250,92,130,'#1d3f73',line()),D(`M${884+i*98} 293 h92 M${884+i*98} 336 h92 M${930+i*98} 250 v130`,{fill:'none',stroke:'#5f8fd0',strokeWidth:2})]),C(690,540,40,'#c9d3d8',line()),C(690,540,24,'#22313a',line()),RR(1040,570,170,40,4,'#ffffffcc'),T('HALCYON',1125,598,24,'#26343b')]:[]),
  R(0,0,1280,720,O(520,300,900,'#00000000','#00000000','#000000a0'))
]);}
// Mission control on the ground.
export function ground(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#2a3942','#16212a')),RR(300,60,680,300,10,'#0d1a22',line('#05090c',6)),
  D('M330 260 C420 120 520 330 640 210 C760 90 860 300 950 170',{fill:'none',stroke:'#7fe3c0',strokeWidth:4}),D('M330 160 H950 M330 260 H950 M450 80 V340 M640 80 V340 M830 80 V340',{fill:'none',stroke:'#1f4a4a',strokeWidth:2}),C(640,210,9,'#ff6a55',{anim:{type:'blink',speed:.6}}),
  ...[70,1070].flatMap(x=>[RR(x,90,140,100,6,'#0d1a22',line('#05090c',5)),D(`M${x+14} 120 h90 M${x+14} 142 h60 M${x+14} 164 h80`,{fill:'none',stroke:'#4fb98a',strokeWidth:5}),RR(x,214,140,80,6,'#0d1a22',line('#05090c',5)),T('GO',x+70,268,38,'#67d391')]),
  RR(500,20,280,30,4,'#1f2b34'),T('HALCYON GROUND CONTROL',640,42,18,'#dfe6e9'),
  ...[0,1,2].flatMap(i=>[RR(60+i*420,430,320,120,8,'#3b4d57',line()),RR(90+i*420,390,120,76,6,'#0d1a22',line()),RR(230+i*420,390,120,76,6,'#0d1a22',line()),D(`M${100+i*420} 420 h80 M${100+i*420} 440 h50 M${240+i*420} 446 l24 -24 l22 14 l40 -28`,{fill:'none',stroke:'#7fe3c0',strokeWidth:4})]),
  R(0,560,1280,160,'#121a20'),R(0,556,1280,6,'#05090c'),R(0,0,1280,720,O(640,300,820,'#7fe3c010','#00000000','#04080cb0'))
]);}
export function title(episode){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#04070f','#0a1730')),...stars(80,0,0,1280,720),...earth(640,1240,720),
  G([RR(-150,-20,300,40,12,'#dfe6e9',line('#04070f',4)),RR(-40,-62,80,124,14,'#c9d3d8',line('#04070f',4)),...[-1,1].flatMap(s=>[R(s*250-70,-52,140,104,'#1d3f73',line('#04070f',4)),D(`M${s*250-70} 0 h140 M${s*250-24} -52 v104 M${s*250+24} -52 v104`,{fill:'none',stroke:'#5f8fd0',strokeWidth:3})]),C(0,-20,12,'#ffe9a4',line('#04070f',3))],{transform:{x:640,y:180,rotate:-9},anim:{type:'sway',speed:.08,amplitude:5}}),
  T('DEAD WEIGHT',644,430,142,'#02040a',{maxWidth:1120}),T('DEAD WEIGHT',640,424,142,'#eaf6fb',{maxWidth:1120}),R(300,456,680,5,'#e8543f'),T(episode.toUpperCase(),640,504,30,'#a9d8ea',{maxWidth:1000})
]);}

// ---- props (bottom-centre anchored unless noted; fx props anchor at their centre) ----
export const helmet=()=>fx([C(0,0,40,'#bfe6f526',{stroke:'#eef6fa',strokeWidth:5}),D('M-24 -20 C-16 -32 0 -34 8 -32',{fill:'none',stroke:'#ffffff',strokeWidth:5}),D('M-34 24 H34',{fill:'none',stroke:'#c9d3d8',strokeWidth:9})]); // own to mx/kx at (0,-345)
export const tether=()=>fx([D('M0 0 C60 40 90 -40 150 10 C200 50 240 -20 300 10',{fill:'none',stroke:'#e8b63f',strokeWidth:6})]);
export const blob=(color='#5eb7e6')=>fx([G([C(0,0,22,color+'cc',line('#ffffff88',2)),E(-7,-8,7,5,'#ffffffcc')],{anim:{type:'pulse',speed:.5,amplitude:9}})]);
export const crumbs=()=>fx(Array.from({length:14},(_,i)=>C(0,0,3+i%3,i%2?'#d9a85c':'#b9803c',{transform:{x:(i*i*31)%170-85,y:(i*i*47+i*29)%120-60},anim:{type:'float',speed:.3+(i%4)*.1,amplitude:12,phase:i/14}})));
export const wrench=()=>fx([D('M-48 8 L30 -8 C34 -26 54 -26 60 -14 L44 -8 L46 4 L62 0 C60 16 40 20 32 6 L-46 22 C-58 24 -60 10 -48 8Z',{fill:'#aab5ba',...line()})]);
export const toolbox=()=>fx([RR(-54,-26,108,60,6,'#c8281e',line()),R(-54,-6,108,8,'#7c140e'),D('M-24 -26 V-42 H24 V-26',{fill:'none',stroke:'#3b4d57',strokeWidth:8}),RR(-12,-10,24,18,3,'#e8b63f',line(INK,2))]);
export const vacuum=()=>fx([RR(-40,-30,80,60,14,'#4aa3ea',line()),C(-18,0,14,'#eef2f4',line()),D('M40 0 C80 -20 70 -70 110 -64',{fill:'none',stroke:'#26343b',strokeWidth:10}),RR(100,-76,34,22,4,'#26343b',line()),T('SUCKY',14,6,12,'#ffffff')]);
export const toilet=()=>art(120,150,[RR(20,4,80,60,8,'#eef2f4',line()),R(34,16,52,8,'#5eb7e6'),RR(8,64,104,34,14,'#dfe6e9',line()),D('M20 98 H100 L88 148 H32Z',{fill:'#c9d3d8',...line()}),D('M100 80 C140 80 130 20 118 4',{fill:'none',stroke:'#4a5b66',strokeWidth:9})]);
export const capsule=()=>fx([D('M-44 60 L-26 -40 C-18 -62 18 -62 26 -40 L44 60Z',{fill:V(-44,0,44,0,'#eef2f4','#a9b7be'),...line()}),C(0,-18,15,'#22313a',line()),E(0,62,46,12,'#4a3a2a',line()),T('SUPPLIES',0,34,14,'#a3241d',{maxWidth:60})]);
export const saucer=()=>fx([E(0,18,150,34,V(0,-16,0,52,'#c9b8ea','#6b56a0'),line()),D('M-66 0 C-60 -72 60 -72 66 0Z',{fill:'#bff0dcaa',...line()}),...[-100,-50,0,50,100].map((x,i)=>C(x,22,9,'#ffe9a4',{...line(INK,2),anim:{type:'blink',speed:.5,phase:i/5}}))]);
export const clipboard=()=>art(64,84,[RR(2,8,60,74,5,'#8a6237',line()),R(9,18,46,58,'#f6f2e6'),RR(20,2,24,14,4,'#b9c3c8',line(INK,2)),D('M15 32H48 M15 42H44 M15 52H48 M15 62H36',{fill:'none',stroke:'#5b6a72',strokeWidth:3})]);
// Full-frame text card for signs, screens and notes. rows: [text, size, color] from the top.
export function card(rows,{bg=['#22313a','#0d161c'],paper='#f0e6c8',w=720,h=430}={}){let y=(720-h)/2-20;return art(1280,720,[R(0,0,1280,720,V(0,0,0,720,...bg)),RR(640-w/2,340-h/2,w,h,10,paper,line('#1b2229',6)),...rows.map(([t,size,color='#26343b'])=>{y+=size*1.45;return T(t,640,Math.round(y),size,color,{maxWidth:w-60})}),R(0,0,1280,720,O(640,340,820,'#00000000','#00000000','#04080cb0'))]);}
