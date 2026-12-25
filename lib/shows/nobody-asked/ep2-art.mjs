// NOBODY ASKED, episode two: everything Consolidated Gravel sent over.
import {draw,art,fx} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

const GREYS=['#a9afb4','#8f959b','#c2c6c9','#7a828a','#b3a898'];
const INKED='#5a3a8a';                       // Mrs. Petrakis's pen
// Deterministic pebbles: `i` picks the shape and the grey.
const rnd=i=>((i*7919+104729)%1009)/1009;
export const pebble=(x,y,r,i=0,o={})=>P(Array.from({length:7},(_,k)=>{const a=k/7*Math.PI*2+rnd(i)*2,q=r*(.78+.3*rnd(i*13+k*5));return [Math.round(x+Math.cos(a)*q),Math.round(y+Math.sin(a)*q*.8)]}),GREYS[i%5],{...line(INK,2),...o});
const vignette=(a='#0c0612a8')=>R(0,0,1280,720,O(640,340,820,'#00000000','#00000000',a));
const words=(rows,x,y0,w,color=INK,o={})=>{let y=y0;return rows.map(([t,size,c=color])=>{y+=size*1.32;return T(t,x,Math.round(y),size,c,{maxWidth:w,...o})})};

// A heap, base at 0,0: about 470 wide and 215 tall at scale 1.
const heap=(w=235,h=212,step=25)=>{
  const out=[D(`M${-w-14} 4 C${-w*.8} ${-h*.3} ${-w*.45} ${-h*.98} 0 ${-h} C${w*.45} ${-h*.98} ${w*.8} ${-h*.3} ${w+14} 4Z`,{fill:V(0,-h,0,4,'#9aa1a7','#666e76'),...line()})];
  let i=1;for(let y=-h+14;y<=0;y+=step*.82){const t=1-(-y/h),half=w*(.1+.92*Math.pow(t,.78));for(let x=-half+((i%2)*step*.4);x<=half;x+=step*1.12){i++;out.push(pebble(x+rnd(i)*7-3,y+rnd(i*3)*7-4,step*(.42+rnd(i*7)*.24),i))}}
  return out.slice(0,150);
};
export const pile=()=>fx(heap());
export const scatter=(n=16,w=420)=>fx(Array.from({length:n},(_,i)=>pebble(-w/2+rnd(i*31+4)*w,-4+rnd(i*17)*16,7+rnd(i*5)*6,i)));
// Stones tumbling out of a tipped bed.
export const pour=()=>fx(Array.from({length:22},(_,i)=>G([pebble(0,0,9+rnd(i)*8,i)],{transform:{x:Math.round(rnd(i*11)*70-35),y:-168},anim:{type:'snow',speed:1.25+rnd(i*3)*.4,amplitude:160,phase:i/22}})));
export const dust=()=>fx(Array.from({length:13},(_,i)=>C(0,0,16+(i*11)%22,'#c4bbaa3c',{transform:{x:(i-6)*36,y:-4-(i*7)%34},anim:{type:'steam',speed:.45+(i%3)*.12,amplitude:70,phase:i/13}})));

// Dump truck, cab on the left, tipping to the right. Origin: the road under its middle.
export const truck=()=>fx([
  RR(-250,-74,430,24,5,'#3b4550',line()),
  G([RR(-262,-150,270,140,8,V(0,-150,0,-10,'#f0b63a','#c98a1e'),line()),R(-262,-150,270,14,'#8a5a16'),...[-214,-152,-90,-28].map(x=>R(x,-136,8,124,'#a8721a')),RR(-246,-122,238,74,5,'#f7f2e6',line(INK,2)),T('CONSOLIDATED GRAVEL',-127,-88,21,'#26343b',{maxWidth:222}),T("It's under everything.",-127,-62,16,'#a3241d',{maxWidth:222}),...[0,1,2,3,4,5,6,7].map(i=>pebble(-246+i*33,-158-(i%2)*8,18,i+3))],{transform:{x:180,y:-150,rotate:24}}),
  D('M-150 -70 L-60 -196 M172 -74 V-150',{fill:'none',stroke:'#8b9aa3',strokeWidth:13}),
  RR(-352,-176,112,128,14,V(0,-176,0,-48,'#f0b63a','#c98a1e'),line()),RR(-340,-162,70,54,8,'#bfe6f5',line()),RR(-358,-66,40,18,4,'#c9d3d8',line(INK,2)),C(-346,-86,8,'#fff3c4',line(INK,2)),C(-296,-190,8,'#e8743f',{...line(INK,2),anim:{type:'blink',speed:1.2}}),
  ...[-292,60,140].flatMap(x=>[C(x,-36,37,'#232a30',line()),C(x,-36,16,'#c9d3d8',line(INK,2))])
]);

// ---- on the desk and on the hosts ----
// The engine puts a small contact shadow at a prop's anchor. This moves the drawing
// down so the anchor sits under the headband instead of on the wearer's nose.
export const lowered=(doc,dy)=>art(16,16,[G(doc.items,{transform:{x:0,y:dy}})]);
export const dish=()=>fx([pebble(0,-17,15,4),D('M-30 -14 H30 C26 4 -26 4 -30 -14Z',{fill:'#f4f0e4',...line()}),T('SPONSOR',0,-2,8,'#a3241d')]);
export const bowl=()=>fx([...[0,1,2,3,4,5,6].map(i=>pebble(-36+i*12,-30-(i%3)*9,13,i+2)),D('M-58 -26 H58 C52 6 -52 6 -58 -26Z',{fill:'#f4f0e4',...line()}),T('HELP YOURSELF',0,-8,11,'#a3241d',{maxWidth:86})]);
export const tokens=()=>fx([...[[-72,1],[-48,3],[-24,1],[0,3],[24,1],[48,3],[-60,-10],[-36,-9],[-12,-10],[12,-9],[36,-10],[60,-9],[-44,-20],[-20,-21],[4,-20],[28,-21],[-26,-31],[0,-32],[12,-41]].map(([x,y])=>E(x,y,14,7,'#e0b13c',line(INK,2))),C(88,-3,10,'#5eb7e6',line(INK,2)),C(85,-3,1.7,INK),C(91,-3,1.7,INK)]);
const drops=(y,n=3)=>Array.from({length:n},(_,i)=>D('M0 0 C-5 8 -6 13 0 16 C6 13 5 8 0 0Z',{fill:'#8fd4ea',...line('#5aa6c4',2),transform:{x:i*18-18,y},anim:{type:'snow',speed:.8,amplitude:46,phase:i/n}}));
export const flannel=()=>fx([...drops(44),D('M-34 -22 C-20 -34 20 -34 34 -22 L38 34 C28 46 18 38 8 46 C-4 52 -14 40 -36 44Z',{fill:'#8fc4f0',...line()}),D('M-35 20 C-14 28 14 16 37 24',{fill:'none',stroke:'#f4f0e4',strokeWidth:6}),D('M-10 -28 C-6 -8 -14 4 -8 18 M14 -28 C10 -10 18 0 12 14',{fill:'none',stroke:'#5b93c4',strokeWidth:3})]);
export const dampSock=()=>fx([...drops(56,2),D('M-24 -30 H12 V22 C34 26 50 34 46 50 C44 58 6 58 -8 54 C-30 46 -24 22 -24 -30Z',{fill:'#e8743f',...line()}),RR(-28,-38,44,16,5,'#f4f0e4',line(INK,2)),D('M-23 -8 H12 M-23 6 H12',{fill:'none',stroke:'#f4f0e4',strokeWidth:5})]);
export const four=()=>fx([C(0,0,24,'#f4f0e4',line()),T('4',0,11,32,'#c8407f')]);
export const rockInHand=()=>fx([pebble(0,0,21,7)]);
export const hat=(logo=true)=>fx([D('M-48 0 C-48 -58 48 -58 48 0Z',{fill:V(0,-46,0,0,'#ffe08a','#e8b22c'),...line()}),D('M-8 -45 C-9 -30 -9 -14 -9 0 H9 C9 -14 9 -30 8 -45Z',{fill:'#f6cd5c',...line(INK,2)}),RR(-58,-6,116,12,6,'#e8b22c',line()),...(logo?[RR(-19,-27,38,17,4,'#f7f2e6',line(INK,2)),T('GRAVEL',0,-15,9,'#a3241d',{maxWidth:32})]:[])]);
export const sack=()=>fx([D('M-52 0 C-64 -44 -56 -112 -44 -132 H44 C56 -112 64 -44 52 0Z',{fill:V(-56,0,56,0,'#e9dfc6','#f7f0dc','#cdbf9c'),...line()}),D('M-44 -132 C-30 -120 30 -120 44 -132 L38 -146 H-38Z',{fill:'#cdbf9c',...line()}),R(-54,-96,108,46,'#c98a1e'),T('CONSOLIDATED',0,-79,13,'#ffffff',{maxWidth:96}),T('GRAVEL',0,-59,20,'#ffffff'),T('25 kg of it',0,-28,13,'#5b4a2a')]);
// Hangs over the neon: put at 640,150.
export const banner=()=>fx([D('M-190 -96 V-70 M190 -96 V-70',{fill:'none',stroke:'#120d18',strokeWidth:4}),RR(-214,-74,428,62,5,V(0,-74,0,-12,'#ffd76a','#e8b22c'),line()),T('GRAVEL PRESENTS:',0,-32,38,'#26343b',{maxWidth:390}),...[-198,198].map(x=>C(x,-43,5,INK))]);
export const cueCard=(rows,w=190,h=112)=>fx([RR(-w/2,-h/2,w,h,4,'#fbf6ea',line()),...words(rows,0,-rows.reduce((s,r)=>s+r[1]*1.32,0)/2-3,w-18)]);
export const clip=()=>fx([RR(-30,-6,60,80,5,'#8a5a3a',line()),R(-23,6,46,60,'#fbf6ea'),RR(-12,-12,24,14,4,'#c9d3d8',line(INK,2)),D('M-16 20H16 M-16 32H10 M-16 44H16 M-16 56H4',{fill:'none',stroke:'#7d8a90',strokeWidth:3})]);
export const sock=()=>fx([D('M-16 -10 H4 V4 C18 6 26 10 24 18 H-8 C-18 16 -16 6 -16 -10Z',{fill:'#e8743f',...line(INK,2)}),R(-16,-10,20,6,'#f4f0e4')]);
export const shovel=()=>fx([D('M0 0 V-176',{fill:'none',stroke:'#a8743c',strokeWidth:8}),D('M-14 -178 H14',{fill:'none',stroke:'#3b3144',strokeWidth:9}),D('M-20 -26 H20 V8 C18 26 -18 26 -20 8Z',{fill:'#9aa1a7',...line()})]);
export const rake=()=>fx([D('M0 -10 V-196',{fill:'none',stroke:'#a8743c',strokeWidth:7}),RR(-40,-14,80,9,3,'#8a3a2a',line(INK,2)),D('M-36 -5 V8 M-24 -5 V8 M-12 -5 V8 M0 -5 V8 M12 -5 V8 M24 -5 V8 M36 -5 V8',{fill:'none',stroke:'#3b3144',strokeWidth:3})]);
// A tray of gravel to walk on, and a floor microphone leaning in to hear it.
export const bed=()=>fx([RR(-108,-26,216,34,6,'#8a6237',line()),...Array.from({length:19},(_,i)=>pebble(-94+i*10.5,-26-(i%3)*6,9,i)),R(-108,-14,216,22,'#a8743c'),RR(-108,-26,216,34,6,'none',line()),T('CRUNCH ZONE',0,2,13,'#fff1d8')]);
export const floorMic=()=>fx([D('M-26 0 H26 M0 0 L0 -46 L-34 -66',{fill:'none',stroke:'#3b3144',strokeWidth:7}),G([RR(-15,-56,30,56,15,'#c9d3d8',line()),D('M-11 -42H11 M-11 -31H11 M-11 -20H11',{fill:'none',stroke:'#5b6a72',strokeWidth:3})],{transform:{x:-30,y:-62,rotate:-64}})]);
export const puddle=()=>fx([E(0,0,210,17,'#8fd4ea99',line('#5aa6c4',2)),E(-60,-2,60,5,'#ffffff77')]);
export const drip=()=>fx([0,1,2,3,4,5].map(i=>D('M0 0 C-6 10 -7 16 0 19 C7 16 6 10 0 0Z',{fill:'#8fd4ea',...line('#5aa6c4',2),transform:{x:(i*29)%70-35,y:0},anim:{type:'snow',speed:1.1,amplitude:64,phase:i/6}})));

// ---- full screens ----
const desk=(a='#6a4a34',b='#2a1a14')=>R(0,0,1280,720,V(0,0,0,720,a,b));
// Mrs. Petrakis writes everything on the same pad, with the same pen.
export const pad=(rows,{pin=true,sock:s=false,bg}={})=>art(1280,720,[
  ...(bg??[desk('#7d8f8a','#3c4a48'),...[150,420,690,960].map(y=>R(0,y-90,1280,3,'#64756f'))]),
  G([R(-262,-196,540,420,'#00000033'),RR(-270,-210,540,420,4,'#fbf6ea',line('#1b2229',4)),...[0,1,2,3,4,5].map(i=>R(-240,-118+i*56,480,2,'#b9cfe0')),R(-214,-208,3,416,'#e8a0a0'),...words(rows,8,-196,440,INKED,{font:'serif'}),...(pin?[C(0,-186,13,'#c8281e',line()),C(-4,-190,4,'#ff9a86')]:[])],{transform:{x:640,y:350,rotate:-2}}),
  ...(s?[G([D('M-90 -60 H20 V24 C90 34 140 54 132 96 H-50 C-104 88 -90 30 -90 -60Z',{fill:'#e8743f',...line('#1b2229',5)}),RR(-94,-78,118,32,8,'#f4f0e4',line('#1b2229',4)),D('M-88 -14 H20 M-90 12 H24',{fill:'none',stroke:'#f4f0e4',strokeWidth:9})],{transform:{x:906,y:158,rotate:14}})]:[]),
  vignette()
]);
// The gravel company's notes.
export const memo=(n,rows)=>art(1280,720,[
  desk('#5a5f66','#24282d'),...Array.from({length:26},(_,i)=>pebble(rnd(i*3+1)*1280,i%2?20+rnd(i)*50:660+rnd(i*9)*50,20+rnd(i*7)*14,i)),
  RR(290,70,700,560,10,'#8a5a3a',line('#1b2229',6)),RR(326,112,628,494,3,'#fbf6ea',line(INK,2)),RR(560,48,160,54,10,'#c9d3d8',line()),
  R(326,130,628,64,'#c98a1e'),T('CONSOLIDATED GRAVEL',640,175,36,'#ffffff',{maxWidth:580}),T('Brand Partnerships',640,226,20,'#5b6a72'),
  T('NOTE '+n,640,290,34,'#a3241d'),...words(rows,640,320,560,'#26343b'),vignette()
]);
// The proposed artwork: one word, and two hosts beneath it.
export const poster=()=>art(1280,720,[
  desk('#5a5f66','#24282d'),RR(330,24,620,640,8,V(0,24,0,664,'#ffe9a4','#e8b63f'),line('#1b2229',6)),
  T('GRAVEL',640,170,136,'#26343b',{maxWidth:560}),T('the podcast',640,212,28,'#a3241d'),
  G(heap(250,300,34),{transform:{x:640,y:600}}),
  // Two pairs of headphones, just about visible
  ...[[520,592,'#ff7ab8'],[752,596,'#5eb7e6']].flatMap(([x,y,c])=>[D(`M${x-30} ${y} C${x-32} ${y-50} ${x+32} ${y-50} ${x+30} ${y}`,{fill:'none',stroke:'#231c2c',strokeWidth:9}),RR(x-39,y-10,16,28,7,c,line(INK,2)),RR(x+23,y-10,16,28,7,c,line(INK,2))]),
  R(336,606,608,50,'#26343b'),T('(with Matthew and Kyle, somewhere)',640,639,22,'#ffe9a4',{maxWidth:560}),vignette()
]);
// Documentary corner: the folding table, among other people's shirts.
export const corner=()=>art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#b9d2cb','#7f9b96')),R(0,470,1280,250,V(0,470,0,720,'#8fa59f','#5c716c')),R(0,464,1280,8,INK),
  R(0,86,1280,12,'#8b9aa3',line()),
  ...[[70,'#e8b63f'],[196,'#f4f0e4'],[322,'#5eb7e6'],[448,'#c8407f'],[1056,'#f4f0e4'],[1180,'#7fb5ac']].flatMap(([x,c])=>[D(`M${x} 98 V122`,{fill:'none',stroke:INK,strokeWidth:4}),D(`M${x-22} 124 L${x+22} 124 L${x+58} 156 L${x+40} 184 L${x+32} 176 V318 H${x-32} V176 L${x-40} 184 L${x-58} 156Z`,{fill:c,...line()}),D(`M${x} 126 V318`,{fill:'none',stroke:'#1b222944',strokeWidth:3})]),
  RR(60,498,440,24,5,'#d9b98a',line()),...[0,1,2,3].map(i=>RR(96,470-i*26,150,27,8,['#f4f0e4','#ff9fc8','#8fe0ff','#f4f0e4'][i],line())),...[0,1].map(i=>RR(300,470-i*26,140,27,8,['#e8b63f','#f4f0e4'][i],line())),R(84,522,16,198,'#8a6a45',line()),R(456,522,16,198,'#8a6a45',line()),
  RR(1040,392,190,58,6,'#f0e6c8',line()),T('PLEASE FOLD',1135,418,19,'#26343b'),T('QUIETLY',1135,440,17,'#a3241d'),
  R(0,0,1280,720,O(790,320,620,'#fff1d826','#fff1d80a','#0c1a1cb8'))
]);
// The back yard on a fine morning. The path runs along the bottom.
export const yard=()=>art(1280,720,[
  R(0,0,1280,720,V(0,0,0,420,'#8fd0ee','#dff0e6','#ffe9c0')),C(1130,96,44,'#fff3c4'),C(1130,96,120,O(1130,96,120,'#fff3c488','#fff3c400')),
  R(0,150,1280,380,V(0,150,0,530,'#a8685a','#8a4f46'),line()),D(Array.from({length:9},(_,i)=>`M0 ${190+i*38} H1280`).join(' '),{fill:'none',stroke:'#c08a7c',strokeWidth:2}),D(Array.from({length:30},(_,i)=>`M${20+(i%10)*132+(i>9&&i<20?60:0)} ${152+Math.floor(i/10)*114} v36`).join(' '),{fill:'none',stroke:'#c08a7c',strokeWidth:2}),
  // Back door, window with geraniums, washing line
  RR(560,226,150,300,4,'#2f6f6a',line()),RR(584,250,102,110,4,'#cfe6ea',line()),C(692,390,7,'#e8b63f',line(INK,2)),RR(540,196,190,26,4,'#f4f0e4',line()),T('SPIN CYCLE (BACK)',635,215,15,'#2f7fc0'),
  RR(890,226,190,150,4,'#f4f0e4',line()),RR(904,240,76,122,2,'#cfe6ea',line(INK,2)),RR(990,240,76,122,2,'#cfe6ea',line(INK,2)),RR(880,376,210,30,4,'#8a5a3a',line()),...[0,1,2,3,4,5].flatMap(i=>[C(900+i*34,366,15,'#4e8f4a',line(INK,2)),C(900+i*34,358,9,i%2?'#e8543f':'#ff8fb0',line(INK,2))]),
  D('M20 232 C160 256 340 256 480 226',{fill:'none',stroke:'#f4f0e4',strokeWidth:3}),RR(80,244,96,130,3,'#f4f0e4',{...line(),anim:{type:'sway',speed:.2,amplitude:1}}),RR(200,250,70,90,3,'#8fe0ff',line()),RR(300,250,100,120,3,'#ffd0e4',line()),
  // Lawn, path, edging
  R(0,526,1280,194,V(0,526,0,720,'#7fb35c','#4f8040')),R(0,522,1280,6,INK),
  P([[588,528],[684,528],[770,612],[500,612]],'#c9cdd0',line()),
  R(0,604,1280,116,V(0,604,0,720,'#d6d9db','#a9afb4')),
  ...[620,640,660,680,700].map((y,i)=>D(`M0 ${y} C200 ${y-7} 420 ${y+7} 640 ${y} C860 ${y-7} 1080 ${y+7} 1280 ${y}`,{fill:'none',stroke:'#8f959b',strokeWidth:i%2?2:3})),
  D(dots(Array.from({length:26},(_,i)=>[Math.round(rnd(i*9)*1270),612+Math.round(rnd(i*4+2)*100)]),5),{fill:'#7a828a'}),
  ...Array.from({length:21},(_,i)=>i>7&&i<12?null:pebble(24+i*62,602,17,i*5+2,{fill:'#f7f5ec'})).filter(Boolean),
  ...[180,440,1010,1210].flatMap(x=>[R(x-4,532,8,56,'#2b2233'),RR(x-16,506,32,32,6,'#ffe9a4',line()),D(`M${x-22} 508 L${x} 488 L${x+22} 508Z`,{fill:'#2b2233',...line(INK,2)})]),
  R(0,0,1280,720,O(640,330,840,'#fff3c414','#00000000','#2a1a1066'))
]);
// A washer drum, very close, with a pocketful of driveway in it.
export const drum=()=>art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#eef2f4','#b9c6cc')),C(640,360,344,'#8b9aa3',line('#1b2229',6)),C(640,360,296,O(600,300,340,'#cdeefa','#5aa6c4','#1f4a60'),line('#1b2229',5)),
  G([D('M-190 60 C-160 -60 -20 -40 20 40 C40 130 -60 200 -120 180 C-190 160 -210 120 -190 60Z',{fill:'#e8b63f',...line()}),D('M20 -180 C120 -210 200 -120 190 -30 C160 40 60 20 20 -40 C-10 -90 -20 -160 20 -180Z',{fill:'#c8407f',...line()}),D('M-150 -150 C-90 -200 -20 -170 -30 -100 C-60 -40 -140 -40 -170 -80Z',{fill:'#5eb7e6',...line()}),D('M60 90 C120 60 190 90 170 150 C130 210 50 190 40 140Z',{fill:'#f4f0e4',...line()}),
    ...[[0,-20,40],[-90,-60,30],[110,40,34],[-20,130,36],[70,-110,28],[-150,110,26],[150,-140,24]].map(([x,y,r],i)=>pebble(x,y,r,i+3,line(INK,3)))],{transform:{x:640,y:360},anim:{type:'spin',speed:.42}}),
  D('M440 190 C500 130 590 100 660 104',{fill:'none',stroke:'#ffffffaa',strokeWidth:16}),C(640,360,320,'none',{stroke:'#dfe6e9',strokeWidth:26}),RR(932,322,60,84,12,'#c9d3d8',line()),vignette('#0c1a1c90')
]);
// A plumber's card on the washer lid.
export const plumber=()=>art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#dfe6e9','#9fb0b6')),RR(60,40,1160,120,14,'#c9d3d8',line()),C(150,100,34,'#4a5b66',line()),C(250,100,34,'#e8543f',line()),RR(900,66,260,68,8,'#1f2b34',line()),T('E R R',1030,114,40,'#ff8a66',{anim:{type:'blink',speed:.9}}),
  G([R(-268,-150,560,330,'#00000033'),RR(-280,-165,560,330,8,'#f7f2e6',line('#1b2229',5)),D('M-252 112 H-196 V62 H-150',{fill:'none',stroke:'#1b2229',strokeWidth:26}),D('M-252 112 H-196 V62 H-150',{fill:'none',stroke:'#c98a4a',strokeWidth:18}),T('GORD',40,-66,84,'#26343b'),T('PLUMBER',40,-14,34,'#2f7fc0'),T('"Everything passes."',62,96,36,'#a3241d',{font:'serif',maxWidth:360})],{transform:{x:640,y:420,rotate:-3}}),
  vignette()
]);
export const black=()=>art(1280,720,[R(0,0,1280,720,'#000000')]);
