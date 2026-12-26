// LIFEBOAT NINE: the volunteer lifeboat at Cold Harbour, painted in storm green, signal orange and lamp yellow.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;

export const cast={
  r:{name:'Ruth',emotion:'deadpan',rig:rig('1748_broad_vintage80s')},
  j:{name:'Jonah',emotion:'nervous',rig:rig('1365_average_aviation')},
  t:{name:'Timur',emotion:'warm',rig:rig('1855_plussize_workwear')},
  d:{name:'Dana',emotion:'neutral',rig:rig('0876_athletic_punk')},
  v:{name:'Tavo',emotion:'neutral',rig:rig('182_average_culinary_cafe')},
  s:{name:'Mr. Shen',emotion:'deadpan',rig:rig('0354_stocky_fantasy')}
};
export const show=defineShow({slug:'lifeboat-nine',title:'LIFEBOAT NINE',cast,accent:'#ff8a3d'});
export const poster={synopsis:'On a trainee\'s first night, a volunteer lifeboat goes out for an old man who will not leave his dead wife\'s boat.',genres:['Drama','Action','Adventure'],at:171,x:640,tagline:'Nobody sinks while they are counting.'};

const shade=(a='#020a0cb0')=>R(0,0,1280,720,O(640,320,860,'#00000000','#00000000',a));
// A band of swell: crests along y, filled to the bottom of the frame.
const wave=(y,h,fill,phase=0,speed=.25,amp=16)=>{let d=`M-120 ${y}`;for(let x=-120;x<1400;x+=190){const o=x+phase;d=x===-120?`M${o} ${y}`:d;d+=` Q${o+60} ${y-h} ${o+95} ${y-h*.45} Q${o+130} ${y+h*.5} ${o+190} ${y}`;}
  return D(d+' V760 H-160 Z',{fill,...line('#06191c',4),anim:{type:'sway',speed,amplitude:amp/8,phase:(phase%100)/100}});};
const rain=(n=44,w=1280,h=520,x0=0,y0=0)=>G(Array.from({length:n},(_,i)=>{const x=x0+(i*347)%w,y=y0+(i*211)%h;return D(`M${x} ${y} L${x-9} ${y+30}`,{fill:'none',stroke:'#bfe6e455',strokeWidth:3,anim:{type:'float',speed:1.6,amplitude:14,phase:(i*.13)%1}})}));
const storm=()=>[R(0,0,1280,720,V(0,0,0,560,'#061316','#2e5357')),E(300,90,330,70,'#123035'),E(760,60,380,80,'#0d272b'),E(1120,150,300,60,'#17393e')];

// The boat herself, side on, about 620 x 330, anchored at the waterline.
export const lifeboat=()=>art(640,340,[
  R(318,6,10,96,'#cdd8d6',line(INK,2)),C(323,12,12,'#ffd23f',{...line(INK,2),anim:{type:'blink',speed:.8}}),D('M323 40 L262 112 M323 40 L392 112',{fill:'none',stroke:'#cdd8d6',strokeWidth:3}),
  P([[206,104],[398,104],[438,204],[178,204]],'#ff7a1f',line()),...[228,290,352].map((x,i)=>RR(x,126,48,42,8,i<3?'#ffe39a':'#27454a',line(INK,3))),
  P([[8,204],[632,192],[560,318],[80,318]],'#163c43',line(INK,5)),P([[8,204],[632,192],[612,226],[28,236]],'#ff7a1f',line()),
  RR(92,250,110,54,8,'#f4efe2',line()),T('9',147,294,48,'#163c43'),T('COLD HARBOUR',390,280,28,'#f4efe2',{maxWidth:260}),
  D('M40 204 V170 H170 V204 M470 198 V164 H600 V194',{fill:'none',stroke:'#cdd8d6',strokeWidth:6}),C(470,230,20,'none',{stroke:'#f4efe2',strokeWidth:9})
]);
// Mr. Shen's wooden boat, the Pearl, anchored at the waterline.
export const pearlSmall=()=>art(300,210,[
  R(146,8,8,130,'#7a5136',line(INK,2)),C(150,18,13,'#ffe9a4',{...line(INK,2),anim:{type:'pulse',speed:.4,amplitude:2}}),
  D('M12 128 C50 205 240 205 288 120 L230 138 H60Z',{fill:'#e9e2cf',...line()}),D('M28 150 C90 176 220 172 272 142',{fill:'none',stroke:'#3a8f86',strokeWidth:12}),T('PEARL',150,186,22,'#7a2f36')
]);
export const rocks=()=>art(420,260,[P([[0,260],[44,120],[78,190],[140,18],[196,170],[246,70],[316,200],[362,130],[420,260]],'#0b1d20',line('#020a0c',5)),D('M140 18 L156 120 M246 70 L240 150',{fill:'none',stroke:'#2b4a4f',strokeWidth:6}),E(130,244,120,14,'#e6f6f4aa'),E(320,248,90,12,'#e6f6f488')]);

export function harbour(){return art(1280,720,[
  ...storm(),
  // Lighthouse on the far point
  P([[1060,420],[1080,200],[1130,200],[1150,420]],'#cdd8d6',line()),R(1076,170,58,34,'#ffe39a',line()),P([[1134,180],[1280,130],[1280,236]],'#ffe39a22'),
  // Boathouse
  P([[70,240],[330,120],[590,240]],'#8f2f22',line()),R(96,240,468,260,'#b8432d',line()),RR(190,300,280,200,6,V(0,300,0,500,'#ffe39a','#e08b3a'),line()),D('M330 300 V500',{fill:'none',stroke:INK,strokeWidth:6}),
  C(330,205,34,'#f4efe2',line()),T('9',330,222,46,'#163c43'),
  D('M190 500 L120 640 H560 L470 500Z',{fill:'#46585a',...line()}),D('M250 500 L220 640 M410 500 L460 640',{fill:'none',stroke:'#c9d3d8',strokeWidth:7}),
  wave(520,34,'#1d4a4f',0,.2),wave(600,30,'#143a40',70,.3),wave(672,26,'#0d2a30',20,.4),rain(),shade()
]);}
// Inside the boathouse: the boat on her cradle, oilskins on pegs.
export function shed(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#3d5a57','#23393a')),...Array.from({length:17},(_,i)=>R(i*80+30,0,5,560,'#00000030')),
  P([[0,0],[180,0],[60,70],[0,90]],'#1a2b2c'),R(0,58,1280,18,'#5c3d2a',line()),
  // Hull of Nine behind
  P([[560,200],[1290,176],[1290,470],[680,470]],'#163c43',line(INK,5)),P([[560,200],[1290,176],[1290,224],[584,246]],'#ff7a1f',line()),RR(1040,290,130,90,10,'#f4efe2',line()),T('9',1105,362,76,'#163c43'),
  // Pegs and oilskins
  R(50,170,360,14,'#5c3d2a',line()),...[0,1,2,3].flatMap(i=>{const x=80+i*88;return [C(x+28,184,7,'#c9d3d8'),P([[x+8,188],[x+48,188],[x+60,330],[x-4,330]],i===3?'#ff7a1f':'#e9b82f',line()),E(x+28,370,24,18,'#20333a',line())]}),
  RR(440,110,200,80,8,'#f4efe2',line()),T('SERVICE BOARD',540,140,20,'#163c43',{maxWidth:180}),T('LAUNCHES: 412',540,172,22,'#8f2f22',{maxWidth:180}),
  // Lamps
  ...[260,900].flatMap(x=>[D(`M${x} 0 V44`,{fill:'none',stroke:INK,strokeWidth:5}),P([[x-34,72],[x+34,72],[x+18,40],[x-18,40]],'#163c43',line()),E(x,82,26,12,'#ffe39a'),E(x,150,190,120,O(x,110,190,'#ffe39a44','#ffe39a14','#ffe39a00'))]),
  R(0,560,1280,160,'#34474a'),R(0,556,1280,7,INK),...[0,1,2,3,4,5,6].map(i=>R(i*200+40,568,90,10,'#e9b82f88')),
  shade()
]);}
export function radioRoom(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#5a4636','#33261f')),
  RR(100,90,400,260,8,'#061316',line('#a8794a',12)),...[0,1,2,3,4,5].map(i=>D(`M${130+i*62} ${120+(i%3)*50} l-12 44`,{fill:'none',stroke:'#bfe6e466',strokeWidth:3,anim:{type:'float',speed:1.5,amplitude:10,phase:(i*.13)%1}})),D('M110 292 Q160 262 220 292 Q280 320 340 288 Q420 258 490 290 V340 H110Z',{fill:'#1d4a4f',anim:{type:'sway',speed:.3,amplitude:1.5}}),
  // Chart
  RR(780,90,400,270,6,'#d9e4d2',line()),D('M800 130 C900 110 880 220 970 230 C1060 240 1040 320 1160 330',{fill:'none',stroke:'#3a8f86',strokeWidth:8}),...[[1040,170],[1064,190],[1030,200]].map(([x,y])=>P([[x-10,y+10],[x,y-14],[x+10,y+10]],'#8f2f22')),T('THE TEETH',1056,232,20,'#8f2f22',{maxWidth:150}),C(860,160,9,'#ff7a1f',line(INK,2)),
  R(0,520,1280,200,'#46342a'),R(0,516,1280,6,INK),shade()
]);}
export const radioSet=()=>art(300,110,[RR(6,10,288,98,12,'#20333a',line()),RR(24,26,120,44,6,'#9dffb0',line(INK,2)),T('CH 16',84,58,26,'#0b2a1a'),C(186,48,18,'#c9d3d8',line()),C(244,48,18,'#c9d3d8',line()),C(40,90,7,'#ff5a44',{anim:{type:'blink',speed:1}}),R(70,86,190,8,'#46585a')]);
// Wheelhouse: three windows onto the weather.
export function wheelhouse({dawn=false}={}){return art(1280,720,[
  R(0,0,1280,720,'#20383c'),
  ...[40,450,860].flatMap((x,i)=>[RR(x,70,380,300,26,V(0,70,0,370,'#061316','#2e5357'),line('#06191c',12)),
    D(`M${x+8} 292 Q${x+90} ${232+i*14} ${x+190} 286 Q${x+290} ${336-i*10} ${x+372} 268 V362 H${x+8}Z`,{fill:'#1d4a4f',...line('#bfe6e4',3),anim:{type:'sway',speed:.35,amplitude:2,phase:i*.3}}),
    rain(9,340,200,x+20,80),D(`M${x+40} 96 L${x+150} 96 L${x+60} 200Z`,{fill:'#ffffff14'})]),
  R(0,392,1280,16,'#ff7a1f',line()),...[0,1,2,3,4,5,6,7].map(i=>C(60+i*165,400,5,'#f4efe2')),
  R(0,470,1280,250,V(0,470,0,720,'#163c43','#0c2226')),R(0,466,1280,7,INK),
  ...[90,240,1040,1170].map((x,i)=>G([C(x,506,26,'#f4efe2',line()),D(`M${x} 506 L${x+[14,-16,10,-8][i]} 490`,{fill:'none',stroke:'#8f2f22',strokeWidth:5})])),
  shade()
]);}
export const wheel=()=>fx([C(0,0,58,'none',{stroke:'#a8794a',strokeWidth:12}),D('M-74 0 H74 M0 -74 V74 M-52 -52 L52 52 M52 -52 L-52 52',{fill:'none',stroke:'#a8794a',strokeWidth:8}),C(0,0,16,'#e9b82f',line())]);
export const radar=()=>art(150,130,[RR(4,4,142,124,14,'#0c2226',line()),C(75,66,52,'#0b2a1a',line('#9dffb0',3)),C(75,66,28,'none',{stroke:'#9dffb066',strokeWidth:2}),D('M75 14 V118 M23 66 H127',{fill:'none',stroke:'#9dffb044',strokeWidth:2}),C(104,42,7,'#9dffb0',{anim:{type:'blink',speed:.9}})]);
export function engineRoom(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#4a2f26','#241713')),...[90,170].map(y=>R(0,y,1280,26,'#8c8f86',line())),...[180,520,1080].map(x=>R(x,0,30,560,'#6b7068',line())),
  ...[[195,240],[535,130],[1095,300]].map(([x,y])=>G([C(x,y,40,'none',{stroke:'#c8402c',strokeWidth:11}),D(`M${x-36} ${y} H${x+36} M${x} ${y-36} V${y+36}`,{fill:'none',stroke:'#c8402c',strokeWidth:7})])),
  RR(820,330,380,260,26,'#3a6a5f',line()),...[0,1,2,3].map(i=>RR(850+i*86,296,60,60,10,'#c9d3d8',line())),RR(860,410,300,80,10,'#20333a',line()),T('PORT ENGINE',1010,462,34,'#f4efe2',{maxWidth:280}),
  E(360,110,30,20,'#ff5a44',{anim:{type:'pulse',speed:1.2,amplitude:3}}),E(360,110,150,120,O(360,110,150,'#ff5a4455','#ff5a4418','#ff5a4400')),
  R(0,560,1280,160,'#2a2c2a'),R(0,556,1280,7,INK),...Array.from({length:22},(_,i)=>D(`M${i*62} 570 l40 40`,{fill:'none',stroke:'#ffffff22',strokeWidth:6})),
  shade()
]);}
// Open water behind the deck and behind the wide shots.
export function sea({lamp=false}={}){return art(1280,720,[
  ...storm(),...(lamp?[P([[0,40],[760,300],[620,420]],'#ffe39a1c')]:[]),
  wave(390,44,'#245559',0,.2),wave(470,52,'#1d4a4f',90,.28),wave(560,42,'#143a40',40,.36),wave(650,30,'#0d2a30',130,.45),rain(),shade()
]);}
// Foreground swell that hides a hull's keel; anchored bottom centre.
export const swell=()=>art(1400,190,[wave(64,34,'#0f3237',30,.4),wave(128,24,'#0a242a',110,.5)]);
// Nine's deck rail, in front of the people.
export const rail=()=>art(1360,190,[
  ...Array.from({length:8},(_,i)=>R(40+i*182,12,14,110,'#cdd8d6',line(INK,3))),R(0,8,1360,16,'#e4ecea',line(INK,3)),R(0,58,1360,10,'#cdd8d6',line(INK,2)),
  R(0,100,1360,28,'#ff7a1f',line()),R(0,128,1360,62,'#163c43',line()),C(300,70,44,'none',{stroke:'#f4efe2',strokeWidth:18}),D('M300 17 V35 M300 105 V123 M247 70 H265 M335 70 H353',{fill:'none',stroke:'#ff7a1f',strokeWidth:18})
]);
// The Pearl up close: a wooden gunwale in front of whoever sits in her.
export const pearlHull=()=>art(820,190,[
  D('M8 14 H812 C790 110 720 188 620 188 H200 C100 188 30 110 8 14Z',{fill:'#e9e2cf',...line(INK,5)}),R(8,10,804,22,'#7a5136',line()),D('M48 80 C280 100 560 100 772 80',{fill:'none',stroke:'#3a8f86',strokeWidth:24}),T('PEARL',410,152,48,'#7a2f36')
]);
export const lantern=()=>fx([E(0,0,90,90,O(0,0,90,'#ffe39a77','#ffe39a1c','#ffe39a00')),RR(-20,-26,40,52,8,'#ffe39a',{...line(),anim:{type:'pulse',speed:.5,amplitude:1}}),R(-24,-36,48,12,'#20333a'),R(-24,26,48,10,'#20333a'),D('M-14 -36 C-14 -58 14 -58 14 -36',{fill:'none',stroke:'#20333a',strokeWidth:5})]);
export const flare=()=>fx([E(0,0,120,120,O(0,0,120,'#ff5a4499','#ff5a4422','#ff5a4400')),D('M0 -30 L9 -9 L30 0 L9 9 L0 30 L-9 9 L-30 0 L-9 -9Z',{fill:'#ffd0b0',...line('#ff5a44',5),anim:{type:'pulse',speed:1.4,amplitude:3}})]);
export const towline=(x1,y1,x2,y2)=>art(1280,720,[D(`M${x1} ${y1} Q${(x1+x2)/2} ${(y1+y2)/2+60} ${x2} ${y2}`,{fill:'none',stroke:'#e9b82f',strokeWidth:6})]);
// Inflatable lifejacket collar worn over the clothes; sits at the chest.
export const jacket=()=>fx([D('M-26 -40 C-52 -24 -48 34 -40 56 H-12 C-14 20 -22 -14 -8 -32Z M26 -40 C52 -24 48 34 40 56 H12 C14 20 22 -14 8 -32Z',{fill:'#e9b82f',...line()}),R(-40,38,80,12,'#20333a'),RR(-9,34,18,20,4,'#ff7a1f',line(INK,2))]);
export const pager=()=>fx([RR(-22,-32,44,64,9,'#20333a',line()),RR(-15,-23,30,20,3,'#9dffb0'),C(0,16,7,'#ff5a44',{anim:{type:'blink',speed:1.5}})]);
export const flask=()=>fx([RR(-18,-28,36,62,9,'#3a8f86',line()),R(-12,-42,24,15,'#c9d3d8',line(INK,2))]);
export const nameboard=()=>fx([RR(-70,-20,140,40,7,'#7a5136',line()),T('PEARL',0,10,28,'#f4efe2')]);
export function jetty(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,520,'#4d6f8a','#f4b183')),C(940,380,70,'#ffe39a'),E(300,120,260,30,'#f4c9b0aa'),E(900,190,300,26,'#f4c9b088'),
  R(0,390,1280,200,V(0,390,0,590,'#7a9a9a','#2e5357')),...[0,1,2,3,4,5,6,7,8].map(i=>R((i*311)%1180,420+(i*37)%130,90,5,'#ffe39a99')),
  P([[0,320],[150,260],[340,390],[0,390]],'#2b4a4f',line()),
  R(0,590,1280,130,'#7a5a42',line()),...Array.from({length:12},(_,i)=>R(i*110+50,596,5,124,'#52392a')),...[60,1220].map(x=>RR(x-22,520,44,90,9,'#52392a',line())),
  shade('#1a102080')
]);}
export function title(){return art(1280,720,[
  ...storm(),wave(500,44,'#1d4a4f',0,.25),wave(590,36,'#143a40',80,.35),rain(),
  C(640,170,86,'#ff7a1f',line('#f4efe2',8)),T('9',640,206,108,'#f4efe2'),
  T('LIFEBOAT NINE',646,378,118,'#020a0c',{maxWidth:1040}),T('LIFEBOAT NINE',640,372,118,'#f4efe2',{maxWidth:1040}),R(360,402,560,8,'#ff7a1f'),T('EPISODE ONE: COUNT WITH ME',640,460,34,'#ffe39a',{maxWidth:900}),shade()
]);}
export function card(rows,{paper='#eef0e2'}={}){let y=110;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#2b4a4f','#12282c')),RR(260,70,760,440,10,paper,line(INK,6)),...[0,1,2,3,4,5].map(i=>R(286,170+i*56,708,2,'#3a8f8655')),
  ...rows.map(([t,size,color='#20333a'])=>{y+=size*1.55;return T(t,640,Math.round(y),size,color,{maxWidth:700})}),shade()
]);}
