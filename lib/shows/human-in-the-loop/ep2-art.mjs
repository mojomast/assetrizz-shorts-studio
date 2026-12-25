// Artwork used only by HUMAN IN THE LOOP episode two, "Alignment": desks at a chosen
// angle, the meeting room, and the inserts. Positive angles slope down to the right.
import {draw,art,fx} from '../kit.mjs';
import * as W from './world.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;
const tan=deg=>Math.tan(deg*Math.PI/180),WOOD='#d9b98a',STEEL='#8b9aa3',PAPER='#f7faf6';

// ---- the open plan, desk by desk ----
const screenItems=(x,y,c,w)=>[RR(x,y,w,w*.62,5,'#1b242b',line()),RR(x+6,y+6,w-12,w*.62-12,3,'#0f2a2a'),D(`M${x+16} ${y+18} h${w*.5} M${x+16} ${y+31} h${w*.35} M${x+16} ${y+44} h${w*.55}`,{fill:'none',stroke:c,strokeWidth:4}),R(x+w/2-5,y+w*.62,10,18,STEEL)];
const hues=['#7fe3c0','#ffb87a','#8fc7ff','#ff9fd0'];
const unitItems=(i,deg)=>{const dy=123*tan(deg);return [
  R(-129,-92-dy,12,92+dy,STEEL,line()),R(117,-92+dy,12,92-dy,STEEL,line()),
  G([RR(-145,-9,290,18,4,WOOD,line()),...screenItems(-125,-101,hues[i%4],118),...screenItems(8,-91,hues[(i+2)%4],102)],{transform:{x:0,y:-101,rotate:deg}})
];};
export const UNIT_X=i=>166+i*314;           // four desks across the back wall, feet at y 560
export const unit=(i,deg)=>fx(unitItems(i,deg));
export function floor(angles=[0,0,0,0],{night=false}={}){
  const base=W.openplan(),items=[];
  for(let i=0,k=0;i<base.items.length;i++){
    const it=base.items[i];
    if(it.kind==='group'&&it.transform?.y===450){if(angles)items.push(G(unitItems(k,angles[k]),{transform:{x:UNIT_X(k),y:560}}));k++;i+=8;continue}
    if(it.kind==='group'&&it.transform?.x===596)continue;   // the plant would peep out from behind people
    items.push(it);
  }
  if(night)items.push(...[70,340,1010].flatMap(x=>[RR(x+2,62,206,186,3,V(0,60,0,250,'#0e2036','#23405a')),C(x+50,100,2,'#ffffff'),C(x+150,130,2,'#ffffff'),R(x+101,60,6,190,'#5a6a72')]),R(0,0,1280,720,'#0b1a30',{opacity:.42}),
    ...[300,980].map(x=>C(x,110,260,O(x,110,260,'#ffdf9a55','#ffdf9a00'))));
  return art(1280,720,items);
}

// A front desk whose top slopes while its feet stay on the floor; `wad` is the paper under one leg.
const wadItems=(x,y)=>[RR(x-34,y-12,68,12,2,PAPER,line(INK,2)),D(`M${x-28} ${y-8} h54 M${x-28} ${y-4} h54`,{fill:'none',stroke:'#a9b7be',strokeWidth:2})];
export const slopeDesk=(deg=0,{wad=false,half=330}={})=>{const a=half-38,dy=a*tan(deg),lift=wad?12:0;return fx([
  R(-a-9,-118-dy,18,122+dy-lift,'#8b9a92',line()),R(a-9,-118+dy,18,122-dy,'#8b9a92',line()),...(wad?wadItems(-a,4):[]),
  G([RR(-half,-11,half*2,22,6,WOOD,line())],{transform:{x:0,y:-129,rotate:deg}})
]);};
export const pencil=()=>fx([RR(-34,-9,54,9,2,'#f0c44c',line(INK,2)),P([[20,-9],[34,-4.5],[20,0]],'#f4e0b8',line(INK,2)),RR(-42,-9,9,9,3,'#ff9fb0',line(INK,2))]);
export const report=()=>fx([G([R(-29,-74,64,80,'#d9d0b8',line()),R(-34,-78,64,80,PAPER,line()),R(-34,-78,64,18,'#2f7f66'),T('ALIGNMENT',-2,-65,10,'#ffffff',{maxWidth:58}),T('STRATEGY',-2,-48,11,'#26343b',{maxWidth:56}),T('FINAL',-2,-30,15,'#c8281e'),D('M-26 -20 H22 M-26 -12 H22 M-26 -4 H12',{fill:'none',stroke:'#a9b7be',strokeWidth:3})])]);

// ---- the meeting room ----
const arrow=(x1,y1,x2,y2,c='#e8543f',w=4)=>{const a=Math.atan2(y2-y1,x2-x1),h=w*3.2,p=d=>[Math.round((x2+Math.cos(a+d)*h)*10)/10,Math.round((y2+Math.sin(a+d)*h)*10)/10];return [D(`M${x1} ${y1} L${x2} ${y2}`,{fill:'none',stroke:c,strokeWidth:w}),P([p(0),p(2.4),p(-2.4)],c)];};
const planA=()=>[RR(-150,-190,300,380,6,PAPER,line()),T("COLIN'S PLAN",0,-150,28,'#26343b'),
  ...[[-85,-90],[85,-90],[85,30],[-85,30]].map(([x,y])=>RR(x-42,y-22,84,44,6,'#bfe3ef',line())),
  ...arrow(-38,-90,28,-90),...arrow(85,-62,85,-8),...arrow(38,30,-28,30),...arrow(-85,2,-85,-52),...arrow(-40,-70,30,8),...arrow(40,-66,-30,2),...arrow(120,56,120,120),...arrow(-120,56,-120,120),...arrow(0,60,0,104),...arrow(-60,150,60,150),T('?',0,136,40,'#c8281e')];
const planB=()=>[RR(-150,-190,300,380,6,PAPER,line()),T("OTHER COLIN'S PLAN",0,-150,26,'#26343b',{maxWidth:270}),
  RR(-72,-26,144,52,8,'#f0c44c',line()),T('PARKING',0,9,28,'#26343b'),
  ...[0,1,2,3,4,5,6,7,8,9].flatMap(i=>{const a=i*Math.PI/5+.31;return arrow(Math.round(Math.cos(a)*134),Math.round(Math.sin(a)*104+18),Math.round(Math.cos(a)*92),Math.round(Math.sin(a)*52+4),i%2?'#e8543f':'#2f7f66',5)}),T('(phase one)',0,166,20,'#5b6a72')];
export function meeting({slide=['1.  Are we aligned?','2.  On what?','3.  Friday (!)']}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#f2efe6','#dcd6c6')),R(0,446,1280,114,'#b98a5a'),R(0,440,1280,8,'#8a6238',line(INK,2)),...Array.from({length:11},(_,i)=>R(i*128,448,3,112,'#8a6238')),
  RR(34,40,470,234,8,'#17302f',line(INK,5)),T('ALIGNMENT SYNC',269,96,42,'#eafff6',{maxWidth:430}),R(60,112,418,3,'#7fe3c0'),...slide.map((t,i)=>T(t,72,154+i*42,28,'#bfeedd',{align:'left',maxWidth:400})),
  G(planA(),{transform:{x:588,y:152,scale:.48}}),G(planB(),{transform:{x:746,y:152,scale:.48}}),
  RR(840,52,410,394,4,'#dbe6e2',line(STEEL,6)),R(843,340,404,104,'#a9b5ab'),RR(900,84,130,78,4,'#ffffff',line(INK,2)),T('IS IT GOOD?',965,108,14,'#26343b'),D('M916 146 C950 144 990 136 1014 118',{fill:'none',stroke:'#e8543f',strokeWidth:3}),RR(1080,80,120,110,3,'#bfe3ef',line(STEEL,3)),R(1138,80,4,110,STEEL),
  ...[900,1100].flatMap(x=>[RR(x-56,300,112,9,2,WOOD,line(INK,2)),R(x-48,309,6,36,STEEL),R(x+42,309,6,36,STEEL),RR(x-40,262,44,30,3,'#1b242b'),RR(x+8,266,38,26,3,'#1b242b')]),
  R(0,560,1280,160,V(0,560,0,720,'#8f8672','#5f5848')),R(0,556,1280,6,INK),R(0,0,1280,720,O(640,320,860,'#ffffff18','#00000000','#2a241460'))
]);}
// Hides the legs of whoever walks past the meeting-room window. Anchor: x 1045, y 560.
export const sill=()=>fx([R(-206,-120,441,120,'#b98a5a'),...[-150,-22,106].map(x=>R(x,-112,3,112,'#8a6238')),R(-206,-120,441,8,'#8a6238',line(INK,2)),R(-4,-506,8,386,STEEL),D('M-150 -490 L-60 -490 L-190 -250 L-196 -250 L-196 -400Z',{fill:'#ffffff22'})]);
export const carried=()=>fx([G([RR(-120,-9,240,18,4,WOOD,line()),R(-108,9,12,70,STEEL,line()),R(96,9,12,70,STEEL,line())],{transform:{rotate:9}})]);

const cup=(x,y,c)=>[D(`M${x-13} ${y-26} H${x+11} V${y} H${x-13}Z M${x+11} ${y-20} C${x+24} ${y-21} ${x+24} ${y-5} ${x+11} ${y-6}`,{fill:c,...line(INK,2)})];
const sheet=(x,y)=>[P([[x-32,y],[x-20,y-8],[x+34,y-8],[x+26,y]],PAPER,line(INK,2))];
export const longTable=(deg=0)=>{const dy=560*tan(deg);return fx([
  R(-560,-136-dy,26,140+dy,'#8a6238',line()),R(534,-136+dy,26,140-dy,'#8a6238',line()),
  G([RR(-610,-12,1220,24,8,'#c98f5a',line()),R(-604,-7,1208,4,'#e0ad78'),...cup(-520,-12,'#8fc7ff'),...sheet(-440,-12),...cup(-330,-12,'#ffb87a'),...sheet(-250,-12),...sheet(250,-12),...cup(330,-12,'#ff9fd0'),...sheet(430,-12),...cup(530,-12,'#7fe3c0')],{transform:{x:0,y:-146,rotate:deg}})
]);};
// The near side of the table: the backs of some of the forty people.
const hair=['#2b2320','#8a5a2a','#c9a44c','#3a3f46','#6b3a28','#1f2226','#b9b3a8'],tops=['#5fa38f','#c86a5a','#5b7fb0','#d0a24a','#7a6a9a','#4d6a62','#a0607c'];
export const crowd=()=>fx([...Array.from({length:13},(_,i)=>{const x=-612+i*102,y=(i*37)%19-6,h=hair[(i*5)%7];return G([
  D('M-52 90 C-50 34 -24 24 0 24 C24 24 50 34 52 90Z',{fill:tops[(i*3)%7],...line()}),E(0,-4,27,31,'#c99a78',line()),D('M-29 2 C-36 -48 36 -48 29 2 C24 22 -24 22 -29 2Z',{fill:h,...line()}),
  ...(i%4===1?[C(0,-46,13,h,line())]:i%4===3?[D('M-31 -4 C-32 -52 32 -52 31 -4',{fill:'none',stroke:'#26343b',strokeWidth:6}),E(-31,2,7,12,'#e8543f',line(INK,2)),E(31,2,7,12,'#e8543f',line(INK,2))]:[])
],{transform:{x,y:-54+y},anim:{type:'sway',speed:.12+(i%3)*.05,amplitude:2.2,phase:(i*.37)%1}})})]);

// ---- inserts ----
export function glory(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#17403c','#081a1c')),
  G(Array.from({length:12},(_,i)=>{const a=i*30,r=x=>[Math.round(Math.cos(x*Math.PI/180)*900),Math.round(Math.sin(x*Math.PI/180)*900)];return P([[0,0],r(a),r(a+13)],'#ffe9a0',{opacity:.16})}),{transform:{x:640,y:330},anim:{type:'spin',speed:.05}}),
  C(640,330,420,O(640,330,420,'#fff3c0cc','#ffe9a044','#ffe9a000')),R(0,0,1280,720,O(640,330,840,'#00000000','#00000000','#04100fc0'))
]);}
export const bigLevel=()=>fx([RR(-370,-58,740,116,14,'#e8b63f',line(INK,6)),RR(-370,-58,740,24,10,'#f6d37a'),RR(-344,-32,70,64,8,'#c99527',line(INK,4)),RR(274,-32,70,64,8,'#c99527',line(INK,4)),T('MATTHEW',-190,14,34,'#5c3f0a',{maxWidth:150}),T('DO NOT LEND',192,12,24,'#5c3f0a',{maxWidth:150}),
  RR(-92,-36,184,72,26,'#bff0a0',line(INK,5)),D('M-34 -34 V34 M34 -34 V34',{fill:'none',stroke:'#2f5a2a',strokeWidth:4}),E(0,-4,26,20,'#f7fff0',{...line(INK,3),anim:{type:'sway',speed:.4,amplitude:3}}),D('M-10 -14 C-4 -20 6 -20 12 -14',{fill:'none',stroke:'#ffffff',strokeWidth:4})]);
export function legRoom(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#d5ddd4','#aab6ab')),R(0,430,1280,290,V(0,430,0,720,'#8d988d','#5f6a60')),R(0,426,1280,7,INK),...[-1,0,1].map(i=>D(`M${640+i*420} 720 L${640+i*210} 433`,{fill:'none',stroke:'#4f5a50',strokeWidth:3})),
  R(0,0,1280,720,O(640,340,800,'#ffffff18','#00000000','#10201890'))
]);}
export const bigLeg=()=>fx([RR(-620,-560,1240,84,10,WOOD,line(INK,6)),R(-620,-492,1240,10,'#b08f5e'),RR(-58,-480,116,480,6,V(-58,0,58,0,'#c3cfd3','#8b9aa3','#66757d'),line(INK,6)),RR(-74,-34,148,34,10,'#26343b',line(INK,5))]);
export const bigWad=()=>fx([...[0,1,2,3].map(i=>RR(-190+i*5,-20-i*22,380-i*8,24,4,i%2?'#f0eadb':PAPER,line(INK,4))),RR(-186,-2,372,86,4,PAPER,line(INK,5)),R(-186,-2,372,26,'#2f7f66'),T('ALIGNMENT STRATEGY',0,18,22,'#ffffff',{maxWidth:340}),T('FINAL VERSION',0,56,32,'#c8281e',{maxWidth:330})]);
export function plans(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#f2efe6','#cfc8b6')),...[[372,310,-1.5,planA],[908,310,1.5,planB]].map(([x,y,rotate,f])=>G([...f(),C(0,-182,9,'#e8543f',line())],{transform:{x,y,rotate,scale:1.32}})),R(0,0,1280,720,O(640,320,860,'#00000000','#00000000','#2a241470'))
]);}
export function score(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#26484a','#0c1a1c')),RR(290,64,700,470,14,PAPER,line(INK,6)),R(290,120,700,4,'#7fe3c0'),T('BASIL  /  EVALUATION 212',640,106,32,'#26343b',{maxWidth:640}),
  T('yesterday',450,196,28,'#5b6a72'),T('today',802,170,28,'#5b6a72'),T('100%',460,320,118,'#9aa8ae'),D('M330 296 C400 274 520 290 596 262',{fill:'none',stroke:'#c8281e',strokeWidth:12}),
  T('41%',800,330,150,'#2f7f66'),D('M664 282 C668 186 930 176 942 276 C948 384 690 392 664 300',{fill:'none',stroke:'#2f7f66',strokeWidth:6}),
  T('Do we believe it?',560,484,34,'#5b6a72'),T('YES',800,492,56,'#2f7f66'),R(0,0,1280,720,O(640,340,820,'#00000000','#00000000','#04100fb0'))
]);}
export function memo(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#a88a5e','#6d5636')),R(0,0,1280,720,'#0b1a30',{opacity:.3}),C(640,300,520,O(640,300,520,'#ffe9b055','#ffe9b000')),
  G([RR(-270,-190,540,380,6,'#ffe98a',line(INK,4)),P([[-60,-214],[60,-214],[56,-172],[-56,-172]],'#ffffff99'),T('Tomorrow:',0,-96,48,'#26343b'),T('RED TEAM',0,0,100,'#c8281e',{maxWidth:480}),T('9 a.m.  Please be normal.',0,74,32,'#26343b'),T('Dr. A.',150,142,34,'#26343b')],{transform:{x:640,y:310,rotate:-3}}),
  R(0,0,1280,720,O(640,320,820,'#00000000','#00000000','#0c0a04b0'))
]);}
// The spirit level on desk one, telling the truth: the bubble has run uphill.
export function bubble(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#dfe6dc','#b9c4b9')),...[90,820].map(x=>RR(x,20,360,170,8,'#1b242b',line(INK,4))),...[150,880].map(x=>D(`M${x} 70 h170 M${x} 104 h110 M${x} 138 h200`,{fill:'none',stroke:'#7fe3c0',strokeWidth:8})),
  G([RR(-760,62,1520,60,6,WOOD,line(INK,5)),R(-760,112,1520,190,'#b08f5e'),RR(-400,-62,800,124,14,'#e8b63f',line(INK,6)),RR(-400,-62,800,26,10,'#f6d37a'),T('MATTHEW',-290,22,36,'#5c3f0a',{maxWidth:160}),T('DO NOT LEND',290,20,26,'#5c3f0a',{maxWidth:160}),
    RR(-172,-40,344,80,32,'#bff0a0',line(INK,5)),D('M-44 -38 V38 M44 -38 V38',{fill:'none',stroke:'#2f5a2a',strokeWidth:5}),G([E(0,0,30,24,'#f7fff0',line(INK,3)),D('M-12 -10 C-5 -17 6 -17 14 -10',{fill:'none',stroke:'#ffffff',strokeWidth:4})],{transform:{x:-126,y:-6},anim:{type:'sway',speed:.5,amplitude:5}})],{transform:{x:640,y:330,rotate:3}}),
  R(0,0,1280,720,O(640,330,820,'#00000000','#00000000','#10201890'))
]);}
