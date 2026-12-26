// Artwork for HUMAN IN THE LOOP, episode four: "Launch Day".
import {draw,art,fx} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;
const left={align:'left'},MARK='#22282d';
const vignette=(c='#04080cb0')=>R(0,0,1280,720,O(640,330,820,'#00000000','#00000000',c));
const pleats=(x,w,n,a='#1f6a5c',b='#17493f',y=0,h=600)=>Array.from({length:n},(_,i)=>RR(x+i*w/n,y,w/n+4,h,8,V(x+i*w/n,0,x+(i+1)*w/n,0,a,b),line('#0c2420',2)));
const smile=(x,y,s=1)=>D(`M${x-34*s} ${y} C${x-20*s} ${y+26*s} ${x+22*s} ${y+28*s} ${x+38*s} ${y-6*s}`,{fill:'none',stroke:MARK,strokeWidth:6*s});

// ---- backstage ----
const plan=()=>[RR(120,84,250,196,6,'#f7faf6',line()),T('THE PLAN',245,122,28,'#26343b'),T('1. Walk on',146,164,24,'#26343b',left),T('2. Say hello',146,198,24,'#26343b',left),T('(that is all)',146,232,20,'#4a7a66',left),T('no step 3. MATTHEW.',146,264,18,'#c8281e',left)];
const mini=kind=>kind==='basil'
  ?[RR(228,190,34,40,6,'#8fd6bd',line(INK,2)),RR(218,152,54,42,8,'#a9ead2',line(INK,2)),RR(224,158,42,30,5,'#123a36'),C(237,171,3,'#bfffe6'),C(253,171,3,'#bfffe6')]
  :[RR(222,196,46,34,2,'#e8eeec',line(INK,2)),RR(214,156,62,42,2,'#c9a06a',line(INK,2)),C(234,172,4,MARK),C(256,172,3,MARK),D('M232 183 C240 191 250 191 260 182',{fill:'none',stroke:MARK,strokeWidth:3})];
const feed=kind=>[RR(110,86,270,190,10,'#1b242b',line()),RR(122,98,246,160,4,V(122,98,122,258,'#1f6a5c','#12302f')),...mini(kind),R(122,230,246,28,'#0c1a1c'),C(140,114,5,'#ff5a4a',{anim:{type:'blink',speed:.5}}),T('LIVE',150,120,15,'#ffffff',left),R(236,276,18,40,'#1b242b')];
export function backstage(kind){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#3a4350','#20262f')),...Array.from({length:7},(_,r)=>D(`M0 ${40+r*80} H1280`,{fill:'none',stroke:'#2a313b',strokeWidth:4})),...Array.from({length:7},(_,r)=>D(Array.from({length:8},(_,i)=>`M${(r%2)*80+i*160} ${40+r*80} V${120+r*80}`).join(' '),{fill:'none',stroke:'#2a313b',strokeWidth:4})),
  R(0,18,1280,12,'#59646d',line()),...[460,700,900].flatMap((x,i)=>[D(`M${x} 30 V${150+i%2*26}`,{fill:'none',stroke:'#b9a274',strokeWidth:5}),D(`M${x-20} ${150+i%2*26} H${x+20} L${x+28} ${206+i%2*26} H${x-28}Z`,{fill:'#6d6250',...line()})]),
  ...(kind?feed(kind):plan()),
  RR(520,70,250,74,6,'#26343b',line('#0c1418',4)),T('QUIET PLEASE',645,104,28,'#ffd98a'),T('it is thinking',645,130,18,'#bfeedd'),
  P([[1096,0],[1190,0],[1210,560],[1076,560]],V(0,0,0,560,'#7fe3c0','#d5fff0')),P([[1076,560],[1210,560],[1130,720],[820,720]],'#bfffe622'),C(1140,300,380,O(1140,300,380,'#9ff5d455','#9ff5d400')),
  ...pleats(980,124,4,'#2a8070','#1a5145'),...pleats(1180,100,3,'#2a8070','#1a5145'),
  RR(-30,420,130,142,6,V(0,420,0,562,'#4d5962','#2c353c'),line()),R(-30,480,130,8,'#8b9aa3'),T('CABLES',44,462,18,'#d9e2e6'),T('(probably)',44,514,14,'#aeb9bf'),
  R(0,560,1280,160,V(0,560,0,720,'#3d3630','#1c1815')),R(0,556,1280,6,INK),D('M0 600 H1280 M0 650 H1280',{fill:'none',stroke:'#2a2420',strokeWidth:3}),
  P([[1076,562],[1210,562],[1090,720],[820,720]],'#bfffe628'),C(420,150,420,O(420,150,420,'#ffe2ac30','#ffe2ac00')),vignette('#04080c90')
]);}
// The empty mark, looking down at the stage floor.
export const mark=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#4a4138','#2a241f')),...Array.from({length:8},(_,i)=>R(0,i*96,1280,4,'#241e19')),...[180,620,1010,380,860].map((x,i)=>R(x,i*96+4,4,92,'#241e19')),
  C(640,350,330,O(640,350,330,'#eafff44d','#d5fff000')),G([R(-190,-24,380,48,'#ffe07a',line('#8a6a1c',3)),R(-24,-190,48,380,'#ffe07a',line('#8a6a1c',3))],{transform:{x:640,y:330,rotate:42}}),
  G([RR(-190,-34,380,68,3,'#f7faf6',line()),T('BASIL STANDS HERE',0,12,34,'#26343b')],{transform:{x:640,y:330,rotate:-3}}),vignette('#070504c0')]);
// The other side of the curtain.
export const behind=()=>art(1280,720,[R(0,0,1280,720,'#0f2420'),...pleats(0,1280,16,'#22594e','#143a33',0,580),...[2,6,11].map(i=>D(`M${i*80+38} 20 V570`,{fill:'none',stroke:'#7fe3c022',strokeWidth:18})),
  R(0,0,1280,22,'#59646d',line()),R(0,566,1280,14,'#bfffe6'),C(640,580,520,O(640,580,520,'#9ff5d433','#9ff5d400')),
  RR(560,64,230,72,4,'#f7faf6',line()),T('BACK OF CURTAIN',675,96,23,'#26343b'),T('(the front is better)',675,121,17,'#4a7a66'),
  D('M1180 0 V430 C1180 470 1220 470 1220 430',{fill:'none',stroke:'#b9a274',strokeWidth:9}),D('M1150 400 H1210 L1222 480 H1138Z',{fill:'#6d6250',...line()}),
  R(0,580,1280,140,V(0,580,0,720,'#3d3630','#1c1815')),R(0,578,1280,5,INK),vignette('#030a0890')]);

// ---- the audience ----
const HAIR=['#2b3b42','#3b3230','#27343a','#4a3d33','#2f4a4c','#51484a','#33424e'],COAT=['#20505a','#4a3d5c','#2f5a4a','#5c4038','#2c4668','#55512f'];
const person=(x,y,s,i,up)=>G([...(up?[D(`M-36 40 C-60 0 -52 -40 -${40-i%3*6} -74 M36 40 C60 0 52 -40 ${40-i%2*8} -74`,{fill:'none',stroke:COAT[i%6],strokeWidth:15}),C(-40+i%3*6,-78,10,'#8a6a58'),C(40-i%2*8,-78,10,'#8a6a58')]:[]),
  D('M-50 96 C-52 40 -26 34 0 34 C26 34 52 40 50 96Z',{fill:COAT[i%6],...line('#0c181c',2)}),C(0,0,27,HAIR[(i*3)%7],line('#0c181c',2)),D('M-19 -4 C-14 -16 14 -16 19 -4 C20 22 -20 22 -19 -4Z',{fill:['#9a7664','#7a5a4a','#b08a74','#694a3c'][i%4]}),D('M-9 3 H-6 M6 3 H9 M-7 12 C-3 17 3 17 7 12',{fill:'none',stroke:'#1c1614',strokeWidth:3})],
  {transform:{x,y,scale:s},anim:{type:'float',speed:up?1.7:.35,amplitude:up?5:2,phase:(i*.37)%1}});
// Three rows of the house, as separate pieces: 0 is the back row. `gap` leaves a space
// in the middle of the nearest row for whoever is standing up.
export const row=(k,{up=false,gap=false}={})=>{const [s,step,n]=[[.72,96,13],[.95,122,11],[1.24,168,9]][k];
  return fx(Array.from({length:n},(_,i)=>i).filter(i=>!gap||i!==4).map(i=>person(Math.round((i-(n-1)/2)*step+(k%2)*step/3),(i%3)*4,s,i+k*5,up)));};
export const house=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#24404a','#0d181c')),RR(500,60,280,96,6,'#0c1418',line('#33464f',4)),RR(516,74,248,56,3,'#ffd98a33'),RR(60,96,96,34,4,'#2f9a50',line()),T('EXIT',108,121,24,'#eafff6'),RR(1124,96,96,34,4,'#2f9a50',line()),T('EXIT',1172,121,24,'#eafff6'),
  R(0,210,1280,8,'#33464f'),C(640,330,620,O(640,330,620,'#bfffe63a','#bfffe600')),R(0,628,1280,92,'#0c1a1e'),vignette('#02060890')]);
export const rail=()=>fx([R(-640,0,1280,24,'#16313a',line('#0c181c',3))]);
export const front=()=>fx([...[-3,-2,-1,0,1,2,3].map(i=>G([D('M-96 150 C-98 60 -50 48 0 48 C50 48 98 60 96 150Z',{fill:'#0f2226',...line('#081013',3)}),C(0,0,46,'#14282d',line('#081013',3))],{transform:{x:i*206+(i%2)*14,y:(i*i%3)*8},anim:{type:'float',speed:.3,amplitude:3,phase:((i+3)*.29)%1}}))]);

// ---- the placeholder ----
const boxBody=(x,y,w,h)=>[P([[x,y],[x+w*.16,y-24],[x+w*1.02,y-24],[x+w,y]],'#b08a55',line()),RR(x,y,w,h,4,V(x,y,x,y+h,'#d3ac74','#b98f58'),line()),R(x+w*.44,y,w*.12,h*.18,'#e2c795')];
export const stuffHat=()=>fx([...boxBody(-86,-150,172,150),T('STUFF',0,-62,40,'#5c4022')]);
export const box=()=>fx([...boxBody(-86,-140,172,140),C(-34,-88,13,MARK),C(36,-92,9,MARK),smile(0,-58,.8),T('STUFF',0,-10,19,'#8a6a42'),D('M-32 -17 H32',{fill:'none',stroke:'#c8281e',strokeWidth:4})]);
export const boxDesk=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#3a4350','#20262f')),R(0,560,1280,160,V(0,560,0,720,'#4d5962','#2c353c')),R(0,556,1280,6,INK),E(640,572,420,24,'#141a20'),...boxBody(320,150,640,420),T('STUFF',640,545,60,'#8a6a42'),D('M530 524 L752 526',{fill:'none',stroke:'#c8281e',strokeWidth:9}),C(640,300,560,O(640,300,560,'#ffe2ac26','#ffe2ac00')),vignette()]);
export const eye=r=>fx([C(0,0,r,MARK),C(-r*.3,-r*.35,r*.2,'#59646d')]);
export const grin=()=>fx([smile(0,0,3)]);
export const pen=()=>fx([G([P([[0,0],[-8,-26],[8,-26]],MARK),RR(-13,-150,26,126,6,'#2f3b42',line()),R(-13,-118,26,36,'#e8543f'),RR(-10,-168,20,20,4,'#59646d',line())],{transform:{rotate:28}})]);
export const boxClose=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#1f6a5c','#0c1a1c')),P([[560,0],[720,0],[1080,720],[200,720]],'#eafff61c'),E(640,640,420,50,'#d5fff022'),RR(470,520,340,220,6,'#e8eeec',line()),G([...boxBody(-86,-140,172,140),C(-34,-88,13,MARK),C(36,-92,9,MARK),smile(0,-58,.8),T('STUFF',0,-10,19,'#8a6a42'),D('M-32 -17 H32',{fill:'none',stroke:'#c8281e',strokeWidth:4})],{transform:{x:640,y:530,scale:2.3}}),vignette('#020606c8')]);
export const plinth=()=>fx([RR(-76,-128,152,132,5,V(-76,0,76,0,'#f2f7f5','#a9bab6'),line()),RR(-86,-138,172,16,4,'#ffffff',line())]);
export const stand=()=>fx([RR(-14,-110,28,112,4,'#59646d',line()),RR(-44,-4,88,12,5,'#59646d',line())]);

// ---- small things ----
export const mic=()=>fx([RR(-6,-4,12,44,5,'#26343b',line(INK,2)),C(0,-14,13,'#8b9aa3',line()),D('M-10 -18 H10 M-12 -12 H12',{fill:'none',stroke:'#4a5b60',strokeWidth:2})]);
export const pot=()=>fx([P([[-20,-44],[20,-44],[15,0],[-15,0]],'#f7faf6',line()),RR(-23,-50,46,9,3,'#8fc7ff',line(INK,2)),T('WEN',0,-16,16,'#1f4468')]);
const bits=['#ffd75e','#ff7a5c','#7fe3c0','#8fc7ff','#ff9fd0','#ffffff'];
const pick=(i,k,n)=>Math.floor((Math.sin(i*12.9898+k*78.233)*43758.5453%1+1)%1*n);
// Drawn at half size, for scale 2, so that each piece can fall a long way. Place at x 24
// (props drop a small shadow at their own anchor; this keeps it in the dark corner).
export const confetti=()=>fx(Array.from({length:130},(_,i)=>R(-4,-3,8,6,bits[i%6],{transform:{x:pick(i,1,620)-2,y:pick(i,2,250)-340,rotate:pick(i,3,180)},anim:{type:'snow',speed:.28+pick(i,4,20)/100,amplitude:190,phase:pick(i,5,100)/100}})));
export const litter=()=>fx(Array.from({length:90},(_,i)=>R(-6,-2.5,12,5,bits[i%6],{transform:{x:pick(i,6,1200)-600,y:pick(i,7,84)-66,rotate:pick(i,8,60)-30}})));
export const bee=()=>fx([G([G([E(-6,-15,10,14,'#eafaffcc',line(INK,2)),E(9,-15,9,13,'#eafaffcc',line(INK,2))],{anim:{type:'pulse',speed:4,amplitude:14}}),E(0,0,20,13,'#f0c44c',line()),D('M-6 -12 V12 M4 -13 V13',{fill:'none',stroke:INK,strokeWidth:6}),C(14,-2,2.5,INK),D('M-20 0 L-28 0',{fill:'none',stroke:INK,strokeWidth:4})],{anim:{type:'float',speed:1.3,amplitude:12}})]);
const pup=()=>[D('M42 -14 C70 -22 76 -46 62 -58',{fill:'none',stroke:'#a8703a',strokeWidth:13,anim:{type:'float',speed:1.2,amplitude:3}}),D('M-40 0 C-50 -56 -26 -78 2 -78 C34 -78 52 -52 46 0Z',{fill:V(0,-78,0,0,'#cf9550','#b0763a'),...line()}),D('M-22 0 V-22 M20 0 V-22',{fill:'none',stroke:'#7d4f24',strokeWidth:3}),RR(-32,-10,26,12,6,'#e2b878',line(INK,2)),RR(6,-10,26,12,6,'#e2b878',line(INK,2)),
  D('M-38 -112 C-60 -104 -58 -72 -44 -68 Z M38 -112 C60 -104 58 -72 44 -68Z',{fill:'#7d4f24',...line()}),E(0,-92,42,34,V(0,-126,0,-58,'#d9a05a','#c08444'),line()),E(0,-80,19,14,'#f0d09a'),E(0,-86,8,6,INK),C(-17,-98,5,INK),C(17,-98,5,INK),D('M-7 -74 C-3 -70 3 -70 7 -74',{fill:'none',stroke:INK,strokeWidth:3}),D('M-24 -60 C-10 -52 12 -52 26 -60',{fill:'none',stroke:'#e8543f',strokeWidth:8}),C(2,-50,6,'#ffd75e',line(INK,2))];
export const dog=()=>fx(pup());
export const dogClose=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#c98f5a','#a8703f')),...Array.from({length:9},(_,i)=>R(i*150,0,5,560,'#8a5a30')),R(0,560,1280,160,V(0,560,0,720,'#c9cfc6','#8f988e')),R(0,556,1280,6,INK),E(640,650,260,26,'#5d6a5c88'),G(pup(),{transform:{x:640,y:650,scale:4}}),vignette('#1a120860')]);
export const lead=()=>fx([D('M0 0 C-4 70 -40 96 -74 126',{fill:'none',stroke:'#e8543f',strokeWidth:5})]);
// A taller front for the reception in lobby(), so people can stand behind it.
export const reception=()=>fx([RR(-235,-254,470,40,8,'#f7faf6',line()),R(-215,-214,430,216,V(0,-214,0,2,'#dfe6e0','#b3beb5'),line()),...[-108,0,108].map(x=>R(x-2,-206,4,200,'#a4b0a6')),RR(-195,-280,60,28,4,'#e8543f',line(INK,2)),T('RING',-165,-260,14,'#ffffff')]);
// Evening and night in the windows of openplan(). Place at 1115,200, inside the last window.
export const panes=kind=>fx([70,340,1010].flatMap((x,i)=>{const X=x-1115,late=kind==='night';return [RR(X,-140,210,190,4,late?V(0,-140,0,50,'#0d1a2e','#24405a'):V(0,-140,0,50,'#f08c5a','#ffe0a0'),line('#8b9a92',4)),
  ...(late?[C(X+40,-90,2.5,'#ffffff'),C(X+150,-110,2.5,'#ffffff'),C(X+176,-52,2,'#ffffff'),...(i===2?[C(X+62,-62,24,'#f4f0d8')]:[])]:i===2?[C(X+58,-10,26,'#fff3c4')]:[]),D(`M${X+4} 28 V10 H${X+40} V-12 H${X+78} V14 H${X+128} V-22 H${X+164} V20 H${X+206} V47 H${X+4}Z`,{fill:late?'#0a1424':'#b8624a'}),...(late?[R(X+50,-4,7,7,'#ffd98a'),R(X+140,-12,7,7,'#ffd98a'),R(X+178,26,7,7,'#ffd98a')]:[]),R(X+101,-140,6,190,'#8b9a92')]}));
export const shade=()=>fx([R(-640,-704,1280,720,O(0,-234,760,'#ffdf9a08','#12244048','#081022b0'))]);

// ---- inserts ----
export const prompter=()=>art(1280,720,[R(0,0,1280,720,'#05090a'),RR(170,60,940,520,14,'#0c1416',line('#33464f',8)),T('WELCOME, EVERYONE.',640,220,72,'#ffffff',{maxWidth:840}),T('(warm smile)',640,330,56,'#7fe3c0'),T('(do not read the brackets)',640,430,56,'#7fe3c0',{maxWidth:840}),T('teleprompter  1 of 1',640,540,22,'#59757a'),vignette('#020606a0')]);
export const board=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#dfe6df','#b9c4ba')),RR(110,40,1060,600,12,'#ffffff',line('#8b9a92',10)),T('IS IT GOOD?',640,150,78,'#26343b'),D('M230 190 V560 H1080',{fill:'none',stroke:'#26343b',strokeWidth:9}),D('M240 540 C500 530 660 500 770 380 C850 290 900 270 960 262',{fill:'none',stroke:'#e8543f',strokeWidth:11}),T('yes',905,356,84,'#e8543f'),RR(430,630,420,18,6,'#8b9a92',line()),R(0,0,1280,720,O(640,340,820,'#ffffff18','#00000000','#2a201460'))]);
export const query=()=>fx([T('?',0,0,84,'#e8543f')]);
export const smudge=()=>fx([E(0,-20,40,52,'#ffffff'),E(0,-28,34,40,'#f6d9d255'),D('M-20 -50 L22 -8 M-24 -26 L14 6',{fill:'none',stroke:'#e8543f33',strokeWidth:9})]);
export const cloth=()=>fx([D('M-46 -34 C-20 -50 26 -46 48 -30 C58 0 44 34 16 40 C-12 50 -48 34 -54 6Z',{fill:'#8fc7ff',...line()}),D('M-26 -20 C-8 -6 10 -10 30 -20 M-30 10 C-8 18 14 16 34 4',{fill:'none',stroke:'#5b93c8',strokeWidth:4})]);
export const patch=()=>fx([RR(-9,-20,20,26,3,'#ffffff')]);
export const form=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#c98f5a','#7a4c28')),RR(270,30,740,720,16,'#8a6237',line('#1b2229',6)),RR(310,86,660,660,4,'#fbf8ee',line('#1b2229',3)),RR(540,10,200,74,14,'#b9c3c8',line()),T('ARE YOU A HUMAN?',640,166,54,'#26343b'),R(350,186,580,4,'#e8543f'),
  ...[1,2,3,4].flatMap(i=>[T(i+'.',360,186+i*84,42,'#8b9aa3',left),R(410,198+i*84,510,3,'#c9cdc8')]),T('yes (eventually)',424,268,44,'#22407a',{...left,font:'serif'}),T('yes',424,352,44,'#22407a',{...left,font:'serif'}),T('no (very honest)',424,436,44,'#22407a',{...left,font:'serif'}),vignette('#1a0e0490')]);
// Anchored off the paper, at x 1240.
export const entry=()=>fx([T('muffin?',-816,0,44,'#22407a',{align:'left',font:'serif'}),D('M-816 14 C-776 8 -716 20 -666 10',{fill:'none',stroke:'#c8281e',strokeWidth:5})]);
export const muffin=()=>fx([D('M-20 -18 C-30 -52 30 -52 20 -18Z',{fill:'#c98f4a',...line()}),D('M-18 -18 H18 L13 4 H-13Z',{fill:'#e8b63f',...line()}),C(-7,-30,3,INK),C(7,-32,3,INK),C(1,-24,3,INK)]);
export const black=()=>art(1280,720,[R(0,0,1280,720,'#000000')]);
