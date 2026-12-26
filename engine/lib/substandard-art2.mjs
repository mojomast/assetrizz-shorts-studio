// New sets and props for SUB-STANDARD episode two, "Boiled Ham".
import {draw,art,fx} from './substandard-art.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

// A framed picture of the happiest day of the Captain's life.
const bust=(x,y,s,coat,skin,hair)=>G([D('M-30 40 C-30 8 -16 2 0 2 C16 2 30 8 30 40Z',{fill:coat,...line(INK,2)}),C(0,-14,15,skin,line(INK,2)),D('M-15 -16 C-15 -36 15 -36 15 -16 C8 -24 -8 -24 -15 -16Z',{fill:hair})],{transform:{x,y,scale:s}});
export function quarters(){
  return art(1280,720,[
    R(0,0,1280,720,V(0,0,0,720,'#7a4c2e','#5e3821','#3c2315')),
    ...[80,240,400,560,720,880,1040,1200].map(x=>R(x,0,4,720,'#3f2617')),
    R(0,392,1280,16,'#a2703f',line()),R(0,408,1280,8,'#3f2617'),
    ...[0,1,2,3].map(i=>RR(96+i*320,436,128,150,6,'#6b4128',line('#3f2617',4))),
    // Overhead pipe: it is still a submarine
    R(0,28,1280,24,V(0,28,0,52,'#d4b06a','#8b6b34'),line()),...[150,470,800,1120].map(x=>RR(x,22,24,36,4,'#a98443',line())),
    // Portholes with sea outside
    ...[170,1110].flatMap(x=>[C(x,214,74,'#b98b45',line()),C(x,214,56,O(x,184,80,'#3f9fb5','#175064','#0a2833'),line()),
      C(0,0,6,'none',{stroke:'#bfe9ef',strokeWidth:2,transform:{x:x-14,y:246},anim:{type:'steam',speed:.3,amplitude:60}}),D(dots(Array.from({length:8},(_,i)=>[Math.round(x+Math.cos(i*Math.PI/4)*65)-3,Math.round(214+Math.sin(i*Math.PI/4)*65)-3]),7),{fill:'#5e421b'})]),
    // The portrait
    RR(494,82,292,208,6,'#d6a94a',line()),R(512,100,256,172,V(0,100,0,272,'#9fc7cf','#d9d2b0'),line()),
    bust(566,232,1.05,'#e8dd3f','#eebd96','#7a4b26'),bust(714,232,1.05,'#e8dd3f','#eebd96','#6b3d1d'),bust(640,222,1.3,'#22407a','#eebd96','#e9e9e4'),
    RR(612,176,56,14,4,'#1c2f57',line(INK,2)),
    RR(590,278,100,22,3,'#8f6a24',line(INK,2)),T('MY BOYS',640,294,14,'#fff2c4'),
    // Sideboard clutter
    RR(300,176,110,12,3,'#a2703f',line()),RR(312,120,34,56,4,'#2f6b57',line()),RR(350,132,26,44,4,'#a43c32',line()),T('KNOTS',363,158,8,'#fff2c4',{maxWidth:24}),C(392,162,13,'#d6a94a',line()),
    RR(866,176,110,12,3,'#a2703f',line()),D('M886 176 V138 H930 V176 M908 138 V108',{fill:'none',stroke:'#d6a94a',strokeWidth:7}),RR(938,144,26,32,4,'#c7ccd0',line()),
    // Lamp glow
    G([R(-2,0,4,46,INK),P([[-46,78],[46,78],[24,44],[-24,44]],'#c4542f',line()),C(0,86,200,O(0,86,200,'#ffdf9a55','#ffdf9a00'))],{transform:{x:640,y:0},anim:{type:'sway',speed:.18,amplitude:3}}),
    R(0,590,1280,130,'#33201a'),R(0,586,1280,8,INK),
    R(0,0,1280,720,O(640,330,860,'#ffdf9a10','#00000000','#120805b8'))
  ]);
}
// Long dining board with cloth, plates and cutlery; the ham arrives separately.
export const spread=()=>fx([
  D('M-430 -118 H430 L462 -60 V60 H-462 V-60Z',{fill:V(0,-118,0,60,'#fbf6ea','#d9cfba'),...line()}),D('M-462 -60 H462',{fill:'none',stroke:'#b9ad94',strokeWidth:3}),
  ...[-300,-150,150,300].flatMap(x=>[E(x,-88,46,13,'#ffffff',line(INK,2)),E(x,-88,30,8,'#dfe5e7'),D(`M${x-60} -96 V-78 M${x+60} -96 V-78`,{fill:'none',stroke:'#8d989e',strokeWidth:4})]),
  RR(-232,-138,14,50,3,'#f3efe2',line(INK,2)),D('M-225 -138 C-233 -152 -225 -156 -225 -164 C-217 -154 -217 -148 -225 -138Z',{fill:'#ffc24a',anim:{type:'flicker',speed:1.2}}),
  RR(218,-138,14,50,3,'#f3efe2',line(INK,2)),D('M225 -138 C217 -152 225 -156 225 -164 C233 -154 233 -148 225 -138Z',{fill:'#ffc24a',anim:{type:'flicker',speed:1.1,phase:.4}})]);
export const hamItems=()=>[E(0,2,98,17,'#c9d1d5',line()),E(0,-2,84,12,'#e6ecee'),
  D('M-66 -6 C-84 -50 -40 -88 12 -80 C62 -74 78 -36 62 -6 C36 6 -40 6 -66 -6Z',{fill:O(-14,-56,110,'#d9aaa4','#b0827f','#83605f'),...line()}),
  D('M-40 -52 C-18 -66 14 -68 40 -54 M-52 -30 C-20 -44 24 -44 56 -30',{fill:'none',stroke:'#8d6766',strokeWidth:3}),
  RR(56,-46,44,13,6,'#efe6d3',line()),C(101,-47,9,'#efe6d3',line()),C(101,-34,9,'#efe6d3',line()),
  D('M-68 0 C-62 8 -44 10 -30 6',{fill:'none',stroke:'#7f9a86',strokeWidth:5})];
const steam=()=>[0,1,2].map(i=>D('M0 0 C-14 -16 14 -30 0 -48',{fill:'none',stroke:'#f2f4f2aa',strokeWidth:6,transform:{x:-38+i*36,y:-90},anim:{type:'steam',speed:.35,amplitude:46,phase:i/3}}));
export const ham=()=>fx([...hamItems(),...steam()]);
export const hamBites=()=>fx([E(0,2,98,17,'#c9d1d5',line()),E(0,-2,84,12,'#e6ecee'),RR(-6,-22,64,13,6,'#efe6d3',line()),C(60,-24,9,'#efe6d3',line()),C(60,-11,9,'#efe6d3',line())]);
export const slice=()=>fx([E(0,0,26,8,'#e6ecee',line(INK,2)),E(0,-5,17,7,'#c08c88',line(INK,2))]);
export function hamClose(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#5e3821','#2c1810')),C(640,330,520,O(640,330,520,'#ffdf9a40','#ffdf9a00')),
  R(0,470,1280,250,V(0,470,0,720,'#fbf6ea','#c9bda4')),R(0,466,1280,6,INK),
  G(hamItems(),{transform:{x:630,y:560,scale:3.6}}),
  ...[0,1,2,3].map(i=>D('M0 0 C-40 -50 40 -90 0 -150',{fill:'none',stroke:'#f2f4f288',strokeWidth:16,transform:{x:440+i*120,y:250},anim:{type:'steam',speed:.28,amplitude:130,phase:i/4}})),
  R(0,0,1280,720,O(640,360,800,'#00000000','#00000000','#120805cc'))]);}

export const sign=()=>art(204,128,[RR(3,3,198,122,5,'#f0e6c8',line()),R(3,3,198,32,'#2f7fc0'),T('POOL OFFICE',102,26,20,'#ffffff'),T('Lifeguards on duty: 2',102,60,15,'#2b2a26'),T('Lifeguards who',102,84,15,'#2b2a26'),T('can swim: 0',102,104,15,'#a3241d')]);
export const whistle=()=>fx([D('M-34 -64 L0 0 L34 -64',{fill:'none',stroke:'#e8453c',strokeWidth:5}),D('M-4 0 H26 V11 H14 C14 26 -14 26 -14 10 C-14 4 -10 0 -4 0Z',{fill:'#f0c64a',...line(INK,2)}),C(0,10,4,INK)]);
export const swimRing=()=>fx([D('M-84 0 C-84 42 84 42 84 0 C84 14 58 14 50 4 C30 12 -30 12 -50 4 C-58 14 -84 14 -84 0Z',{fill:'#f4f0e4',...line()}),
  D('M-80 14 C-74 24 -64 29 -54 31 L-48 7 C-60 14 -76 14 -84 4Z M-22 36 C-8 38 8 38 22 36 L18 10 C6 12 -6 12 -18 10Z M80 14 C74 24 64 29 54 31 L48 7 C60 14 76 14 84 4Z',{fill:'#e8453c'})]);
export const towel=()=>fx([D('M-40 6 C-34 -22 34 -22 40 6 L50 92 H22 L16 14 C8 4 -8 4 -16 14 L-22 92 H-50Z',{fill:'#e7f1f3',...line()}),D('M-47 74 H-24 M24 74 H47',{fill:'none',stroke:'#2f7fc0',strokeWidth:6})]);
export const apron=()=>fx([D('M-24 -92 L-38 -44 L-50 40 H50 L38 -44 L24 -92 H16 C12 -80 -12 -80 -16 -92Z',{fill:'#f4f0e4',...line()}),T('BOILED',0,-34,14,'#a3241d'),T('WITH',0,-18,11,'#2b2a26'),T('LOVE',0,0,17,'#a3241d'),D('M-26 14 H26 V34 H-26Z',{fill:'#e3dcc8',...line(INK,2)})]);
const batteryItems=[RR(-70,-46,140,92,8,V(0,-46,0,46,'#f0c64a','#b8862a'),line()),RR(-52,-60,26,16,3,'#9aa6ac',line(INK,2)),RR(26,-60,26,16,3,'#9aa6ac',line(INK,2)),R(-70,-14,140,44,'#1f2b34'),T('SONAR',0,6,20,'#ffd76a'),T('DO NOT REMOVE',0,23,12,'#ff8a66')];
export const battery=()=>fx(batteryItems);
export const batteryClose=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#4d5f5c','#263232')),C(640,330,460,O(640,330,460,'#ffe9a840','#ffe9a800')),G(batteryItems,{transform:{x:640,y:350,scale:4.2}}),R(0,0,1280,720,O(640,330,800,'#00000000','#00000000','#0a1218d0'))]);

const radar=(cx,cy,r,on)=>[C(cx,cy,r+18,'#2c464b',line('#0c1518',5)),C(cx,cy,r,on?O(cx,cy,r,'#0f5a40','#083a27','#041f15'):'#0a1412',line('#0c1518',3)),
  ...[.25,.5,.75,1].map(k=>C(cx,cy,r*k,'none',{stroke:on?'#2f9a68':'#1c302b',strokeWidth:2,opacity:.7})),D(`M${cx-r} ${cy}H${cx+r} M${cx} ${cy-r}V${cy+r}`,{fill:'none',stroke:on?'#2f9a68':'#1c302b',strokeWidth:2,opacity:.7}),
  ...(on?[G([0,1,2,3,4,5].map(i=>{const a=-i*.13,b=a-.14;return P([[0,0],[Math.cos(a)*r,Math.sin(a)*r],[Math.cos(b)*r,Math.sin(b)*r]],'#62f0a0',{opacity:.42-.065*i})}).concat([D(`M0 0 L${r} 0`,{fill:'none',stroke:'#b6ffd6',strokeWidth:4})]),{transform:{x:cx,y:cy},anim:{type:'spin',speed:.4}}),P([[cx,cy-11],[cx-8,cy+9],[cx+8,cy+9]],'#d9ffe8')]
    :[D(`M${cx-r*.55} ${cy-r*.62} L${cx-r*.2} ${cy-r*.78}`,{fill:'none',stroke:'#ffffff22',strokeWidth:14})])];
export function sonarRoom(on=true){
  return art(1280,720,[
    R(0,0,1280,720,V(0,0,0,720,'#35505a','#263c45','#14232a')),...[70,250,1030,1210].map(x=>R(x,0,8,720,'#1a2a31')),
    R(0,34,1280,18,'#8b6b34',line()),R(0,62,1280,9,'#5e7079',line(INK,2)),...[330,950].flatMap(x=>[RR(x-40,4,80,20,8,'#dff3ea',line()),E(x,24,130,34,O(x,24,130,'#d5fff077','#d5fff000'))]),
    RR(420,64,440,470,26,'#2c434c',line('#0c1518',5)),...radar(640,254,150,on),
    RR(478,430,324,78,8,'#1d3038',line('#0c1518',4)),...Array.from({length:12},(_,i)=>RR(496+(i%6)*50,442+Math.floor(i/6)*30,34,18,4,on?['#67d391','#f0c44c','#5eb7e6'][i%3]:'#33474e',{...(on?{anim:{type:'blink',speed:.25+.04*i,phase:i/12}}:{})})),
    RR(92,150,140,210,8,'#1d3038',line('#0c1518',4)),D('M110 190h92 M110 220h70 M110 250h84 M110 280h50',{fill:'none',stroke:on?'#4fb98a':'#33474e',strokeWidth:6}),
    RR(1050,150,146,210,8,'#1d3038',line('#0c1518',4)),D('M1066 330 L1090 250 L1116 300 L1140 210 L1180 280',{fill:'none',stroke:on?'#4fb98a':'#33474e',strokeWidth:5}),
    RR(1062,392,122,92,6,'#101b20',line('#0c1518',4)),RR(1084,408,78,54,4,'#26363d',line(INK,2)),T('POWER',1123,478,12,'#f0c44c'),
    R(0,566,1280,154,'#1c2c33'),R(0,562,1280,8,'#0c1518'),
    R(0,0,1280,720,O(640,300,820,on?'#5df0a012':'#00000000','#00000000','#050b0eb0'))]);
}
export const slot=lit=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#2c434c','#14232a')),RR(300,110,680,470,24,'#1d3038',line('#0c1518',8)),RR(390,180,500,300,12,'#0c1518',line('#3f5a64',5)),
  T('SONAR POWER',640,548,42,'#f0c44c'),C(900,152,16,lit?'#67d391':'#7a2a24',line()),C(900,152,54,O(900,152,54,lit?'#67d39188':'#e8453c33','#00000000')),R(0,0,1280,720,O(640,340,820,'#00000000','#00000000','#050b0ecc'))]);

// ---- geese ---------------------------------------------------------------
export const goose=(o={})=>{const w='#f7f5ec',s='#cfd3cf';return [
  G([D('M0 0 C-6 40 -26 66 -58 80 L-18 86 L-30 108 L4 92 L16 112 L24 82 C22 50 18 20 16 0Z',{fill:'#f08a2c',...line()})],{transform:{x:-40,y:70},anim:{type:'sway',speed:.7,amplitude:20}}),
  G([D('M0 0 C-6 40 -26 66 -58 80 L-18 86 L-30 108 L4 92 L16 112 L24 82 C22 50 18 20 16 0Z',{fill:'#d9721b',...line()})],{transform:{x:30,y:74},anim:{type:'sway',speed:.7,amplitude:20,phase:.5}}),
  D('M-190 -46 C-150 -20 -150 -40 -120 -52 C-50 -88 70 -80 118 -34 C150 -40 146 -120 150 -160 C156 -214 224 -222 236 -176 C240 -150 220 -140 206 -140 C196 -100 200 -40 168 6 C130 62 20 96 -60 78 C-130 62 -160 10 -190 -46Z',{fill:V(0,-200,0,90,w,w,s),...line(INK,4)}),
  D('M-120 -10 C-70 -52 30 -50 74 -10 C40 34 -50 50 -98 26 C-70 22 -60 16 -52 8 C-80 10 -104 4 -120 -10Z',{fill:'#e4e6df',...line()}),
  D('M232 -186 C256 -186 290 -174 296 -166 C284 -154 252 -152 230 -156Z',{fill:'#f08a2c',...line()}),D('M236 -168 H288',{fill:'none',stroke:INK,strokeWidth:2}),
  C(206,-180,8,INK),C(209,-183,2.6,'#ffffff'),D('M192 -200 L218 -192',{fill:'none',stroke:INK,strokeWidth:5}),
  ...(o.cap?[D('M176 -214 C176 -240 232 -240 234 -212 C216 -202 194 -204 176 -214Z',{fill:'#22407a',...line()}),D('M196 -208 C212 -200 236 -202 244 -208 L236 -216Z',{fill:'#11192a',...line(INK,2)}),C(208,-224,5,'#f0c64a')]:[]),
  ...(o.label?[RR(-104,-44,170,44,5,'#ffffff',line()),T('NO LABEL',-19,-14,29,'#a3241d')]:[])];};
export const gooseSwim=(o)=>fx(goose(o));
export const gooseShadow=()=>fx([G(goose().slice(0,3).map(function dim(x){const y={...x};if(y.items)y.items=y.items.map(dim);if(y.fill)y.fill='#061a24';if(y.stroke)y.stroke='#061a24';return y})),C(206,-180,11,'#ffe05c',{anim:{type:'blink',speed:.13}}),C(206,-180,40,O(206,-180,40,'#ffe05c66','#ffe05c00'))]);
// Neck emerging from an open torpedo tube; origin is the tube mouth.
export const gooseNeck=()=>fx([
  D('M-34 26 C-44 -20 -20 -40 20 -34 C96 -22 120 -10 142 -52 C158 -92 226 -96 240 -48 C246 -12 214 4 190 4 C160 62 60 70 -34 26Z',{fill:V(0,-90,0,60,'#ffffff','#f3f1e8','#c6ccc9'),...line(INK,4)}),
  D('M-34 26 C-44 -20 -20 -40 20 -34 C6 -10 6 14 14 40Z',{fill:'#00000022'}),D('M20 -34 C6 -14 6 20 16 42 M46 -30 C34 -8 36 22 46 48',{fill:'none',stroke:'#b9c0bd',strokeWidth:3}),
  G([D('M0 -24 C34 -24 82 -10 92 2 C74 10 34 12 -2 10Z',{fill:'#f08a2c',...line()}),D('M4 -2 H78',{fill:'none',stroke:INK,strokeWidth:3})],{transform:{x:232,y:-46}}),
  C(204,-60,11,INK),C(208,-64,4,'#ffffff'),D('M184 -86 L220 -74',{fill:'none',stroke:INK,strokeWidth:7})]);
export const gooseCalm=()=>fx([
  D('M-34 26 C-44 -20 -20 -40 20 -34 C96 -22 120 -10 142 -52 C158 -92 226 -96 240 -48 C246 -12 214 4 190 4 C160 62 60 70 -34 26Z',{fill:V(0,-90,0,60,'#ffffff','#f3f1e8','#c6ccc9'),...line(INK,4)}),
  D('M20 -34 C6 -14 6 20 16 42 M46 -30 C34 -8 36 22 46 48',{fill:'none',stroke:'#b9c0bd',strokeWidth:3}),
  D('M232 -70 C266 -70 314 -56 324 -44 C306 -36 266 -34 230 -36Z',{fill:'#f08a2c',...line()}),E(292,-34,30,11,'#c08c88',line(INK,2)),
  D('M192 -60 C198 -52 210 -52 216 -60',{fill:'none',stroke:INK,strokeWidth:6})]);
export const heart=()=>fx([D('M0 14 C-24 -4 -16 -22 0 -10 C16 -22 24 -4 0 14Z',{fill:'#e8453c',...line(INK,2),anim:{type:'steam',speed:.4,amplitude:60}})]);

export function ocean(deep=false){return art(1280,720,[
  R(0,0,1280,720,deep?V(0,0,0,720,'#1f7088','#114a5e','#07222e'):V(0,0,0,720,'#2f8fa6','#145469','#072430')),
  ...[120,420,740,1010].map((x,i)=>P([[x,0],[x+90,0],[x-20+i*20,720],[x-240,720]],'#bdf0f510',{anim:{type:'flicker',speed:.2,phase:i/4}})),
  D('M0 720 V640 C160 600 300 660 460 632 C640 600 820 668 980 636 C1100 616 1200 640 1280 620 V720Z',{fill:'#04141c'}),
  ...Array.from({length:9},(_,i)=>C(0,0,4+i%4*2,'none',{stroke:'#bfe9ef88',strokeWidth:2,transform:{x:90+i*139,y:620-(i*97)%360},anim:{type:'steam',speed:.14,amplitude:150,phase:i/9}})),
  R(0,0,1280,720,O(640,340,820,'#00000000','#00000000','#01080cc0'))]);}
export const sub=()=>fx([G([D('M-190 0 C-190 -46 -130 -52 -60 -52 H110 C180 -52 214 -20 214 0 C214 22 180 48 110 48 H-60 C-130 48 -190 42 -190 0Z',{fill:V(0,-52,0,48,'#d0a34c','#8c6a2c','#4c391a'),...line('#04090d',4)}),
  RR(-34,-104,92,56,10,'#a8823b',line('#04090d',4)),D('M10 -104 V-150 H40',{fill:'none',stroke:'#a8823b',strokeWidth:10}),P([[-186,-8],[-238,-46],[-238,46],[-186,8]],'#7c5e28',line('#04090d',4)),...[-70,10,90].map(x=>C(x,0,15,'#ffe9a4',line('#04090d',4)))],{anim:{type:'float',speed:.2,amplitude:7}})]);
export const scopeRing=()=>{const pts=(r,n,rev)=>Array.from({length:n+1},(_,i)=>{const a=(rev?-1:1)*i*2*Math.PI/n;return [Math.round(Math.cos(a)*r),Math.round(-350+Math.sin(a)*r)]});
  // One closed ribbon: outside box edge to the hole, so no even-odd fill is needed.
  return fx([P([[900,-350],...pts(900,40),...pts(290,40,true),[290,-350]],'#000000'),C(0,-350,290,'none',{stroke:'#2c464b',strokeWidth:14}),D('M-280 -350H-190 M280 -350H190 M0 -630V-550 M0 -70V-150 M-34 -350H34 M0 -384V-316',{fill:'none',stroke:'#0b1a20',strokeWidth:5})]);};
export const bigFoot=()=>fx([D('M-24 -260 C-10 -160 -40 -110 -130 10 C-150 40 -120 60 -90 40 L-60 80 C-30 100 -10 70 0 44 L46 84 C76 100 96 70 80 44 L126 40 C160 40 160 10 130 -6 C70 -60 44 -120 46 -260Z',{fill:V(0,-260,0,90,'#c9661a','#f08a2c','#f6a552'),...line(INK,6)}),D('M10 -120 L-80 36 M14 -120 L-4 40 M18 -120 L74 40',{fill:'none',stroke:'#b85a14',strokeWidth:7})]);
export const bigEye=()=>fx([C(0,0,230,'#f7f5ec'),C(0,0,120,O(-20,-20,130,'#f6b052','#d9721b'),line(INK,8)),C(0,0,66,INK),C(-26,-30,18,'#ffffff'),D('M-190 -150 L120 -96',{fill:'none',stroke:INK,strokeWidth:26})]);

export const doc=(s=1)=>[RR(-200,-250,400,500,8,'#fbf6ea',line()),R(-200,-250,400,62,'#22407a'),T('WISH REQUEST',0,-209,32,'#ffffff'),T('FORM 3-B',0,-154,26,'#2b2a26'),
  ...[['Name of wisher',-112],['Nature of wish',-62],['Is this an emergency? (Y / N)',-12],['Has this happened before?',38]].flatMap(([t,y])=>[T(t,-172,y,18,'#2b2a26',{align:'left'}),R(-172,y+12,344,3,'#8d989e')]),
  T("Supervisor's signature",-172,104,18,'#a3241d',{align:'left'}),R(-172,118,344,64,'#f6dede',line('#a3241d',3)),T('Allow 6 to 8 weeks for processing',0,222,16,'#5b6a72')];
export const formClose=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#263c45','#0f1b21')),G(doc(),{transform:{x:640,y:370,scale:1.28,rotate:-2}}),R(0,0,1280,720,O(640,340,820,'#00000000','#00000000','#050b0ea0'))]);
export const formSheet=()=>fx([G(doc(),{transform:{scale:.2}})]);
export const stamped=(text='GRANTED',color='#2f9a50',size=70)=>fx([G([RR(-190,-62,380,124,14,'#fbf6ea00',line(color,12)),T(text,0,Math.round(size*.34),size,color)],{transform:{rotate:-12}})]);
export const jar=()=>fx([G([RR(-34,-70,68,84,10,'#f3ecc6',line('#04080a',4)),RR(-38,-86,76,20,5,'#2f7fc0',line('#04080a',4)),RR(-34,-50,68,36,2,'#ffffff',line('#04080a',2)),T('MAYO',0,-30,17,'#22407a'),T('(lukewarm)',0,-18,9,'#5b6a72')],{anim:{type:'sway',speed:.28,amplitude:10}})]);
export const sparkle=()=>fx(Array.from({length:14},(_,i)=>{const a=i*2.4,d=50+(i*47)%190;return D('M0 -16 L4 -4 L16 0 L4 4 L0 16 L-4 4 L-16 0 L-4 -4Z',{fill:i%2?'#ffe98a':'#ffffff',transform:{x:Math.round(Math.cos(a)*d*1.5),y:Math.round(Math.sin(a)*d*.8)},anim:{type:'blink',speed:.9+(i%4)*.2,phase:(i%7)/7}})}));
export function title2(base,label='EPISODE TWO:  BOILED HAM'){const doc=base();const swap=x=>x.items?{...x,items:x.items.map(swap)}:x.kind==='text'&&x.text.startsWith('EPISODE')?{...x,text:label}:x;return {...doc,items:doc.items.map(swap)};}
