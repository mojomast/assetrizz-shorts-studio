// Artwork for CARRY ON, episode three: "Lost Luggage".
import {draw,art,fx} from '../kit.mjs';
import * as W from './world.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;

const vignette=(c='#0c141a')=>R(0,0,1280,720,O(640,340,840,'#ffffff10','#00000000',c+'90'));

// ---- the belt ----
// Moving slats, laid over the belt in W.carousel() and abroad(). They slide one
// spacing and start again, so the belt runs for as long as its path does.
export const SLAT=72;
export const slats=(n=15)=>fx([RR(-520,-60,1040,60,30,'#26343b'),...Array.from({length:n},(_,i)=>D(`M${-508+i*SLAT} -56 l24 52`,{fill:'none',stroke:'#4a5b66',strokeWidth:5}))]);
// Steel mouths at both ends. Bags come out of one and go back into the other.
export const beltMouth=(w=124,h=164)=>{const n=Math.round(w/29),f=(w-28)/n;return fx([RR(-w/2,22-h,w,h,12,V(0,22-h,0,22,'#8d9aa2','#5b6a72'),line()),RR(14-w/2,36-h,w-28,h-28,4,'#1a2329',line(INK,2)),
  ...Array.from({length:n},(_,i)=>RR(Math.round(15-w/2+i*f),38-h,Math.round(f-2),h-34,3,V(0,38-h,0,6,'#3d4b54','#28343b'),line('#11181d',2)))]);};
// Close on a full-width belt. Things travel along y 520.
export function beltClose(sunny=false){return art(1280,720,[
  R(0,0,1280,720,sunny?V(0,0,0,720,'#fff0c9','#f6cf8e'):V(0,0,0,720,'#aebcc3','#7d8f98')),
  ...(sunny?[RR(60,-20,1160,330,10,V(0,0,0,310,'#59c0ea','#d5f3f7'),line()),C(1010,90,54,'#ffe27a'),R(60,232,1160,78,V(0,232,0,310,'#2fa3bd','#57c6cf')),P([[60,310],[60,286],[520,270],[1220,292],[1220,310]],'#f2dca6',line(INK,2)),palm(300,300,1.15),palm(860,304,.9),...[350,640,930].map(x=>R(x,-20,14,330,'#c98a4a',line(INK,2)))]
    :[RR(330,-20,620,130,8,'#121a20',line()),T('LAST BAG: UNLIKELY',640,78,46,'#ffb03a',{maxWidth:580}),...[90,1010].map(x=>RR(x,20,180,190,6,'#94a5ad',line('#7d8f98',2)))]),
  RR(-40,404,1360,196,20,V(0,404,0,600,sunny?'#e9b765':'#9fadb5',sunny?'#c98a4a':'#66777f'),line()),R(-40,424,1360,140,'#26343b'),R(-40,418,1360,8,INK),R(-40,562,1360,8,INK),
  R(0,600,1280,120,V(0,600,0,720,sunny?'#d9a566':'#8597a0',sunny?'#a86f3a':'#566770')),R(0,598,1280,5,INK),vignette(sunny?'#5a3410':'#0c141a')
]);}
export const slatsClose=()=>fx(Array.from({length:14},(_,i)=>D(`M${-1000+i*150} -132 l56 124`,{fill:'none',stroke:'#4a5b66',strokeWidth:11})));

function palm(x,y,s=1){return G([D('M-10 0 C-4 -70 0 -130 18 -190 L34 -186 C18 -128 14 -66 16 0Z',{fill:'#a9713d',...line()}),
  G(['M0 0 C-40 -46 -104 -42 -128 6 C-86 -16 -40 -10 0 0','M0 0 C-20 -64 -84 -88 -120 -66 C-72 -58 -34 -34 0 0','M0 0 C40 -46 104 -42 128 6 C86 -16 40 -10 0 0','M0 0 C20 -64 84 -88 120 -66 C72 -58 34 -34 0 0','M0 0 C-10 -50 6 -90 30 -108 C22 -66 14 -30 0 0'].map(d=>D(d,{fill:'#3f9d57',...line(INK,2)})),{transform:{x:26,y:-188},anim:{type:'sway',speed:.22,amplitude:4}})],{transform:{x,y,scale:s}});}

// ---- the little hat ----
const hatItems=()=>[E(0,0,44,10,'#f0cf86',line()),D('M-25 -2 C-25 -30 -20 -34 0 -34 C20 -34 25 -30 25 -2 C14 4 -14 4 -25 -2Z',{fill:'#f7dfa3',...line()}),D('M-26 -4 C-14 3 14 3 26 -4 L25 -14 C14 -7 -14 -7 -25 -14Z',{fill:'#c23b33',...line(INK,2)}),D('M-16 -26 C-6 -30 8 -30 16 -26',{fill:'none',stroke:'#cfa95c',strokeWidth:2})];
export const hatted=(tag='KEITH',color='#2f7fc0')=>art(130,168,[G(W.suitcase(color).items,{transform:{x:0,y:40}}),
  ...(tag?[RR(29,94,72,34,4,'#fffaf0',line(INK,2)),T(tag,65,118,19,'#a3241d',{maxWidth:64})]:[]),G(hatItems(),{transform:{x:62,y:46,rotate:-7}})]);
export const gnomeOnHoliday=()=>{const g=W.gnome();return {...g,items:[...g.items,RR(20,54,14,10,4,INK),RR(36,54,14,10,4,INK),D('M18 57 H52',{fill:'none',stroke:INK,strokeWidth:3})]};};

// ---- the wrong airport ----
export function abroad(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#fff3d2','#f4cd8d')),RR(40,150,1200,276,12,V(0,150,0,426,'#4bb9e8','#d9f5f8'),line()),C(1070,214,44,'#ffe27a'),C(1070,214,74,O(1070,214,74,'#ffe27a88','#ffe27a00')),
  R(40,344,1200,60,V(0,344,0,404,'#2797b4','#62cdd3')),D('M80 362 h60 M260 372 h80 M560 358 h70 M820 374 h90 M1080 364 h60',{fill:'none',stroke:'#ffffffaa',strokeWidth:4}),P([[40,426],[40,394],[380,380],[840,396],[1240,384],[1240,426]],'#f5e1ae',line(INK,2)),
  palm(190,418,.82),palm(1000,414,.86),palm(720,410,.6),...[330,640,950].map(x=>R(x-7,150,14,276,'#c98a4a',line(INK,2))),R(30,140,1220,16,'#c98a4a',line(INK,2)),R(30,420,1220,14,'#c98a4a',line(INK,2)),
  RR(330,34,620,92,8,'#12606e',line()),T('WELCOME TO ELSEWHERE',640,80,38,'#ffe9a4',{maxWidth:580}),T('Baggage reclaim 1 (of 1)',640,110,18,'#dff5f4'),...[420,860].map(x=>R(x-3,0,6,34,INK)),
  RR(100,470,1080,96,48,'#e0a95c',line()),RR(120,480,1040,60,30,'#26343b'),R(0,570,1280,150,V(0,570,0,720,'#dba766','#a66f3b')),R(0,566,1280,6,INK),
  D('M180 574 L120 720 M480 574 L456 720 M800 574 L824 720 M1100 574 L1160 720',{fill:'none',stroke:'#c08b4c',strokeWidth:3}),vignette('#5a3410')
]);}

// ---- the desk that is not lost ----
export const helpdesk=()=>fx([
  RR(-210,-176,420,26,6,'#fffaf0',line()),D('M-196 -150 H196 V4 H-196Z',{fill:V(0,-150,0,4,'#ffc35c','#e8902e'),...line()}),RR(-150,-128,300,74,8,'#26343b',line(INK,2)),T('CUSTOMER',0,-98,27,'#ffe9a4'),T('HAPPINESS',0,-68,27,'#ffe9a4'),
  // bell
  D('M-158 -178 C-158 -204 -114 -204 -114 -178Z',{fill:'#f0cc62',...line()}),R(-164,-180,56,6,'#8a5a3a',line(INK,2)),C(-136,-204,4,INK),
  // back of the screen
  RR(112,-240,86,58,5,'#26343b',line()),R(148,-184,14,10,INK),C(155,-211,10,'#ffb03a',line(INK,2)),D('M151 -213 v1 M159 -213 v1 M150 -208 C152 -204 158 -204 160 -208',{fill:'none',stroke:INK,strokeWidth:2})
]);
// Philippa's end of the line.
export function callDesk(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#f7e7c6','#e2c48f')),...[0,1,2,3,4,5,6,7].map(i=>R(i*170,0,3,600,'#dcc08c')),
  RR(90,96,330,214,6,'#12606e',line()),T('SMILE.',255,176,50,'#ffe9a4'),T('THEY CAN HEAR IT.',255,222,27,'#ffffff',{maxWidth:300}),D('M205 246 C225 284 285 284 305 246',{fill:'none',stroke:'#ffb03a',strokeWidth:9}),
  RR(890,220,310,14,3,'#a8743c',line()),...[930,1000,1070,1140].map((x,i)=>G([D('M-16 0 H16 L10 -10 H-10Z',{fill:'#8a5a2a',...line(INK,2)}),D('M-20 -58 H20 C20 -26 10 -16 4 -14 V-8 H-4 V-14 C-10 -16 -20 -26 -20 -58Z',{fill:'#f0cc62',...line()})],{transform:{x,y:220,scale:1+(i%2)*.12}})),T('CALMEST, EIGHT YEARS RUNNING',1045,262,15,'#5c4022',{maxWidth:290}),
  RR(900,300,290,170,6,'#fffaf0',line()),T('CALLS WAITING',1045,338,22,'#26343b'),T('906',1045,412,68,'#a3241d'),T('(lovely!)',1045,450,20,'#5c4022'),vignette('#4a2c0c')
]);}
export const callTop=()=>fx([RR(-700,-120,1400,24,5,'#fffaf0',line()),R(-700,-96,1400,140,V(0,-96,0,44,'#e8902e','#b8661c'),line()),
  RR(-420,-226,150,100,7,'#26343b',line()),R(-356,-128,22,10,INK),C(-345,-176,18,'#ffb03a',line(INK,2)),D('M-352 -180 v2 M-338 -180 v2 M-354 -171 C-350 -163 -340 -163 -336 -171',{fill:'none',stroke:INK,strokeWidth:3}),
  D('M330 -122 l-8 -46 h50 l-8 46Z',{fill:'#ffffff',...line()}),D('M372 -158 c22 -2 20 28 -4 26',{fill:'none',stroke:INK,strokeWidth:5}),D('M347 -174 c-8 -14 8 -20 0 -34',{fill:'none',stroke:'#ffffffaa',strokeWidth:4,anim:{type:'steam',speed:.4,amplitude:24}})]);

// ---- hand-held things ----
export const receiver=()=>fx([D('M2 34 C30 90 -26 130 4 190',{fill:'none',stroke:'#20282d',strokeWidth:4}),D('M-9 -36 C8 -22 8 22 -9 36 L-22 30 C-26 20 -15 14 -10 14 V-14 C-15 -14 -26 -20 -22 -30Z',{fill:'#e9dfc6',...line()})]);
export const deskPhone=()=>fx([RR(-46,-20,92,24,5,'#e9dfc6',line()),RR(-34,-15,30,14,2,'#26343b'),C(26,-9,5,'#ff5a4a',{...line(INK,2),anim:{type:'blink',speed:.9}})]);
// Dougie's knitting. n is how far he has got.
const wool=['#e8643c','#ffcf6a','#2f7fc0'];
export const knitting=(n=70)=>fx([...Array.from({length:Math.ceil(n/18)},(_,i)=>R(-34,i*18,68,Math.min(18,n-i*18),wool[i%3])),RR(-34,0,68,n,5,'none',line()),
  G([D('M-58 -30 L40 10',{fill:'none',stroke:'#8a5a2a',strokeWidth:7}),C(-60,-31,6,'#c23b33',line(INK,2))],{anim:{type:'sway',speed:1.3,amplitude:5}}),G([D('M58 -30 L-40 10',{fill:'none',stroke:'#b9803c',strokeWidth:7}),C(60,-31,6,'#c23b33',line(INK,2))],{anim:{type:'sway',speed:1.3,amplitude:5,phase:.5}})]);
// Two hours of scarf, striped across. Points are [x,y,controlX,controlY].
export function longScarf(pts,w=30,step=17){
  const line_=[];
  for(let i=1;i<pts.length;i++){const [x0,y0]=pts[i-1],[x,y,cx,cy]=pts[i],n=80;for(let j=i>1?1:0;j<=n;j++){const t=j/n,u=1-t;line_.push([u*u*x0+2*u*t*cx+t*t*x,u*u*y0+2*u*t*cy+t*t*y])}}
  const cuts=[line_[0]];for(const q of line_)if(Math.hypot(q[0]-cuts.at(-1)[0],q[1]-cuts.at(-1)[1])>=step)cuts.push(q);
  const edge=cuts.map((q,i)=>{const a=cuts[Math.max(0,i-1)],b=cuts[Math.min(cuts.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l*w/2,ny=(b[0]-a[0])/l*w/2;return [[q[0]+nx,q[1]+ny],[q[0]-nx,q[1]-ny]].map(v=>v.map(Math.round))});
  const d=cuts.map(([x,y],i)=>`${i?'L':'M'}${Math.round(x)} ${Math.round(y)}`).join(' ');
  return fx([D(d,{fill:'none',stroke:INK,strokeWidth:w+6}),...edge.slice(1).map((e,i)=>P([edge[i][0],e[0],e[1],edge[i][1]],wool[i%3],line(wool[i%3],1)))]);
}
export const neckScarf=(tail=86)=>fx([...Array.from({length:Math.ceil(tail/16)},(_,i)=>R(8,14+i*16,28,Math.min(16,tail-i*16),wool[i%3])),RR(8,14,28,tail,3,'none',line()),D(`M12 ${tail+14} v8 M19 ${tail+14} v8 M26 ${tail+14} v8 M32 ${tail+14} v8`,{fill:'none',stroke:INK,strokeWidth:3}),
  D('M-33 -8 C-22 7 22 7 33 -8 C44 -2 44 14 34 21 C18 32 -18 32 -34 21 C-44 14 -44 -2 -33 -8Z',{fill:wool[0],...line()}),D('M-25 1 L-29 21 M-10 5 L-12 26 M8 5 L9 26 M24 1 L28 21',{fill:'none',stroke:wool[1],strokeWidth:6})]);
export const forms=()=>fx([[12,8,'#f3b7c4'],[6,4,'#ffe58a'],[0,0,'#ffffff']].map(([x,y,c])=>RR(-34+x,-46+y,64,86,3,c,line(INK,2))).concat([T('11-C',-2,-26,16,'#a3241d'),D('M-24 -12H20 M-24 0H12 M-24 12H20 M-24 24H4',{fill:'none',stroke:'#8b9aa3',strokeWidth:3})]));
export const poster=()=>fx([RR(-75,-190,150,190,4,'#f4f0e4',line()),T('DAYS SINCE',0,-152,19,'#26343b'),T('WE WERE',0,-128,19,'#26343b'),T('NOTICED',0,-104,19,'#26343b'),T('412',0,-36,58,'#2f9a50')]);

// ---- inserts ----
const wall=(a,b)=>R(0,0,1280,720,V(0,0,0,720,a,b));
export const number=n=>art(1280,720,[wall('#8fa0a9','#5d6f79'),
  RR(360,50,560,230,12,'#121a20',line(INK,6)),T('NOW SERVING',640,108,38,'#ffb03a'),T('3',640,250,150,'#ff5a4a'),
  G([D('M-190 -150 H190 V150 L166 138 L142 150 L118 138 L94 150 L70 138 L46 150 L22 138 L-2 150 L-26 138 L-50 150 L-74 138 L-98 150 L-122 138 L-146 150 L-170 138 L-190 150Z',{fill:'#fffaf0',...line(INK,4)}),T('YOUR NUMBER',0,-104,26,'#5b6a72'),T(String(n),0,58,158,'#26343b'),T('Please wait. Please keep waiting.',0,106,19,'#5b6a72',{maxWidth:340})],{transform:{x:640,y:490,rotate:-4,scale:1.08}}),vignette()]);
export const message=()=>art(1280,720,[wall('#5b6a72','#2b363d'),
  RR(400,24,480,740,46,'#121a20',line(INK,6)),RR(424,56,432,700,26,'#e8eef0'),RR(424,56,432,96,20,'#12606e'),R(424,120,432,32,'#12606e'),C(476,104,26,'#ffb03a',line(INK,2)),T('L',476,114,28,'#26343b'),T('LINDA (NOT CRIME)',676,113,26,'#ffffff',{maxWidth:330}),
  RR(452,186,350,86,22,'#ffffff',line('#9fb0b8',2)),T('How is the package?',627,239,30,'#26343b',{maxWidth:320}),RR(452,296,290,80,22,'#ffffff',line('#9fb0b8',2)),T('Kind regards, Linda',597,345,26,'#26343b',{maxWidth:262}),RR(452,400,360,80,22,'#ffffff',line('#9fb0b8',2)),T('I can see you are reading.',632,449,26,'#26343b',{maxWidth:330}),vignette()]);
// Kyle's official description of the missing item.
export const drawing=()=>art(1280,720,[wall('#d9b98a','#9a7444'),G([RR(-420,-290,840,560,4,'#fffdf4',line(INK,4)),
  C(330,-210,46,'#ffd23e'),D('M330 -276 v-8 M264 -210 h-8 M283 -257 l-6 -6 M283 -163 l-6 6 M330 -144 v8',{fill:'none',stroke:'#ffb03a',strokeWidth:8}),
  D('M-150 -70 L148 -80 L156 160 L-144 168Z',{fill:'#6fb0e4',stroke:'#1d4f86',strokeWidth:12}),D('M-120 -40 L120 130 M-60 -56 L136 80 M-130 40 L40 150 M10 -60 L140 20',{fill:'none',stroke:'#3f86c4',strokeWidth:9}),D('M-60 -74 C-66 -128 62 -136 58 -80',{fill:'none',stroke:'#3b4550',strokeWidth:12}),
  D('M-112 -122 C-40 -100 60 -104 116 -130',{fill:'none',stroke:'#e0a020',strokeWidth:16}),D('M-58 -118 C-62 -196 56 -204 62 -124Z',{fill:'#ffd980',stroke:'#e0a020',strokeWidth:9}),D('M-58 -134 C-20 -122 30 -124 62 -138',{fill:'none',stroke:'#c23b33',strokeWidth:13}),
  C(-60,34,9,INK),C(50,30,9,INK),D('M-56 76 C-30 112 30 110 52 72',{fill:'none',stroke:INK,strokeWidth:8}),C(-100,184,17,'none',{stroke:INK,strokeWidth:8}),C(110,178,17,'none',{stroke:INK,strokeWidth:8}),
  T('HAT',-292,-130,48,'#c23b33'),D('M-236 -146 L-136 -140 M-160 -156 L-134 -140 L-158 -124',{fill:'none',stroke:'#c23b33',strokeWidth:7}),T('BLUE',300,40,48,'#1d4f86'),D('M232 24 L176 30 M196 14 L174 30 L198 44',{fill:'none',stroke:'#1d4f86',strokeWidth:7}),T('KEITH',0,244,58,'#26343b'),T('by Kyle',326,246,26,'#5b6a72')],{transform:{x:640,y:352,rotate:-2}}),vignette('#3a2408')]);
const slip=(x,y,rot,w,h,rows,fill='#fffdf4')=>G([RR(-w/2,-h/2,w,h,3,fill,line(INK,3)),...rows.map(([t,size,c='#26343b'],i)=>T(t,0,-h/2+44+i*38,size,c,{maxWidth:w-24}))],{transform:{x,y,rotate:rot}});
export const receipts=()=>art(1280,720,[wall('#ffc979','#d98a34'),
  slip(210,190,-9,280,170,[['MUFFIN',30],['One (1)',22,'#5b6a72'],['THANK YOU',20,'#5b6a72']]),slip(330,470,6,300,170,[['OTHER MUFFIN',30],['Same day',22,'#5b6a72'],['ARE YOU SURE?',20,'#5b6a72']]),
  slip(1050,190,7,320,170,[['ONE SMALL HAT',32,'#a3241d'],['For: suitcase',22,'#5b6a72'],['NO RETURNS',20,'#5b6a72']]),slip(1010,500,-6,300,170,[['PARKING',30],['(somebody else\'s car)',22,'#5b6a72'],['PAID IN FULL',20,'#5b6a72']]),
  G([RR(-150,-250,300,500,22,'#ffffff',line(INK,5)),RR(-40,-232,80,18,9,'#5d6f79',line(INK,3)),T('BAG TAG',0,-160,46,'#12606e'),R(-120,-136,240,5,INK),T('KEITH',0,-62,76,'#a3241d',{maxWidth:250}),T('Blue. Has hat.',0,-18,28,'#26343b'),
    D([0,14,24,40,52,60,78,92,100,118,130,146,160,172,186,200,212].map((x,i)=>`M${-104+x} 20 v96 h${3+i%3*3} v-96Z`).join(' '),{fill:INK}),T('TO: (smudge, possibly ham)',0,156,18,'#5b6a72'),T('PLEASE KEEP. (Nobody does.)',0,196,20,'#5b6a72',{maxWidth:264})],{transform:{x:660,y:350,rotate:3}}),vignette('#4a2408')]);
export const voucher=()=>art(1280,720,[wall('#4c9aa6','#1f5864'),G([RR(-450,-220,900,440,16,'#fff3cf',line(INK,5)),RR(-426,-196,852,392,8,'none',line('#e8902e',6)),...[-1,1].map(s=>C(s*450,0,34,'#357985',line(INK,5))),
  T('VOUCHER',0,-92,88,'#c4542f'),T('One (1) light refreshment',0,-24,42,'#26343b',{maxWidth:760}),R(-260,4,520,4,'#e8902e'),T('Not valid with food or drink.',0,60,34,'#5b6a72',{maxWidth:760}),T('With love from Customer Happiness',0,130,28,'#12606e',{maxWidth:760}),
  ...[-350,350].map(x=>C(x,-120,34,'#ffb03a',line(INK,3))),...[-350,350].map(x=>D(`M${x-11} -128 v4 M${x+11} -128 v4 M${x-16} -112 C${x-8} -98 ${x+8} -98 ${x+16} -112`,{fill:'none',stroke:INK,strokeWidth:5}))],{transform:{x:640,y:356,rotate:-3}}),vignette()]);
// Several things on the belt in one piece, so they can ride in from outside the frame.
export const train=(items,scale=2.5)=>fx(items.map(([a,x])=>G(a.items,{transform:{x:Math.round(x-a.width*scale/2),y:Math.round(-a.height*scale),scale}})));
// A prop's own artwork, larger and lower, for scenes where the camera stands closer.
export const closer=(a,s=1.4,dy=150)=>fx([G(a.items,{transform:{x:Math.round(-8*s),y:Math.round(dy-16*s),scale:s}})]);
// Somewhere to look that is out of shot.
export const mark=()=>fx([C(0,0,1,'#00000001')]);
