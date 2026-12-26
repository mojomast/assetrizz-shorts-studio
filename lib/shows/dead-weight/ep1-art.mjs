// Extra artwork for DEAD WEIGHT, episode one: the galley, the gift shop, the
// docking key and everything that is about to be in the vacuum cleaner.
import {draw,art,fx} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

const shade=(a='#10202a70')=>R(0,0,1280,720,O(640,330,830,'#00000000','#00000000',a));
const stars=(n,x0,y0,w,h)=>[D(dots(Array.from({length:n},(_,i)=>[x0+(i*433)%w,y0+(i*277)%h]),3),{fill:'#ffffffcc'})];
// A full frame with a round hole of radius r at 640,cy.
const hole=(cy,r,fill)=>{const k=Math.round(r*.5523);return [
  D(`M-20 -20 H1300 V${cy} H${640+r} C${640+r} ${cy-k} ${640+k} ${cy-r} 640 ${cy-r} C${640-k} ${cy-r} ${640-r} ${cy-k} ${640-r} ${cy} H-20Z`,{fill}),
  D(`M-20 740 H1300 V${cy-1} H${640+r} C${640+r} ${cy+k} ${640+k} ${cy+r} 640 ${cy+r} C${640-k} ${cy+r} ${640-r} ${cy+k} ${640-r} ${cy-1} H-20Z`,{fill})]};
const over=items=>fx([G(items,{transform:{x:-640,y:-360}})]); // full-frame overlay, placed at 640,360

// ---- sets ----
// The galley. hatch: 'open' shows the capsule and every dinner in it; 'closed' has a porthole at 880,330.
export function galley({hatch='open',menu='week'}={}){
  const locker=(x,y,a,b)=>[RR(x,y,124,112,8,'#f3efe4',line('#8f8674',3)),D(`M${x+40} ${y+92} h44`,{fill:'none',stroke:'#2f7fc0',strokeWidth:8}),T(a,x+62,y+44,19,'#26343b',{maxWidth:108}),...(b?[T(b,x+62,y+66,13,'#a3241d',{maxWidth:108})]:[])];
  const box=(x,y,w,h,c,t)=>[RR(x,y,w,h,4,c,line(INK,2)),R(x,y+h/2-9,w,18,'#f6f0df'),T(t,x+w/2,y+h/2+5,13,'#26343b',{maxWidth:w-6})];
  return art(1280,720,[
    R(0,0,1280,720,V(0,0,0,720,'#ece6d6','#b9b09c')),
    P([[0,0],[1280,0],[1190,74],[90,74]],'#d9d1bd',line('#8f8674',3)),P([[0,720],[1280,720],[1190,596],[90,596]],'#a79d87',line('#8f8674',3)),
    ...[334,640,1046].map(x=>R(x-4,74,8,522,'#cbc2ac')),
    RR(420,24,440,26,13,'#fffdf0',line('#8f8674',3)),
    ...locker(40,120,'SOUP'),...locker(178,120,'SOUP','(other)'),...locker(40,246,'SPOONS'),...locker(178,246,'FORKS','(also spoons)'),...locker(40,372,'SALT','(see capsule)'),...locker(178,372,'HOPE','(empty)'),
    // Menu
    RR(392,92,216,168,8,'#7d583a',line()),R(404,104,192,144,'#22383a'),
    ...(menu==='week'?[T('MENU',500,134,24,'#f0e6c8'),T('MON  Roast',500,166,20,'#ffffff'),T('TUE  Pie',500,194,20,'#ffffff'),T('WED  Roast pie',500,222,20,'#ffffff')]:[T('MENU',500,134,24,'#f0e6c8'),T('SOUP',500,188,42,'#ff8a66'),T('(while it lasts)',500,226,17,'#ffffff')]),
    // Hatch to the supply capsule
    C(880,330,158,'#8b9aa3',line()),D(dots(Array.from({length:16},(_,i)=>[Math.round(880+Math.cos(i*Math.PI/8)*146)-4,Math.round(330+Math.sin(i*Math.PI/8)*146)-4]),8),{fill:'#dfe6e9'}),
    ...(hatch==='open'?[C(880,330,130,O(880,300,150,'#ffe3a4','#c98d4a','#5a3a22'),line()),
      ...box(800,262,70,60,'#c8743a','ROAST'),...box(876,248,84,74,'#8fb06a','PIE'),...box(786,328,86,66,'#d9a85c','PIE'),...box(878,328,90,66,'#c8281e','ROAST'),...box(836,398,92,46,'#5eb7e6','SALT'),
      C(880,330,130,'none',{stroke:'#4a3a2a',strokeWidth:7})]
      :[C(880,330,130,V(750,0,1010,0,'#d5dde1','#9fadb5'),line()),D('M880 200 V270 M880 390 V460 M750 330 H820 M940 330 H1010',{fill:'none',stroke:'#8b9aa3',strokeWidth:12}),C(880,330,74,'#59686f',line()),C(880,330,62,O(880,330,62,'#0f2238','#050a14'),line()),...stars(16,824,280,108,92)]),
    RR(778,128,204,34,6,'#1f2b34',line()),T(hatch==='open'?'SUPPLY CAPSULE':'NO CAPSULE',880,152,20,hatch==='open'?'#7fe3c0':'#ff8a72',{maxWidth:188}),
    // Rehydrator
    RR(1074,196,176,150,10,'#c9d3d8',line()),RR(1088,212,148,42,5,'#0d2a33',line(INK,2)),T('REHYDRATOR',1162,239,17,'#7fe3c0',{maxWidth:136}),T('Add water. Wait.',1162,280,14,'#26343b'),T('Lower your standards.',1162,300,14,'#26343b',{maxWidth:160}),RR(1140,316,44,16,4,'#5eb7e6',line(INK,2)),
    RR(1064,372,196,12,4,'#8f8674',line(INK,2)),RR(1084,424,156,70,8,'#e3e9ec',line('#8b9aa3',3)),T('MIND YOUR HEAD',1162,454,15,'#26343b'),T('(any direction)',1162,476,14,'#a3241d'),
    D('M0 92 C140 110 260 60 334 104 M1046 100 C1120 64 1200 110 1280 88',{fill:'none',stroke:'#e8a23c',strokeWidth:8}),
    shade('#2a1c1060')
  ]);
}
// The gift shop of the actual museum, where the actual surgeon is.
export function museum(){
  const toy=(x,y,c)=>[D(`M${x} ${y} C${x-16} ${y-22} ${x-12} ${y-54} ${x} ${y-68} C${x+12} ${y-54} ${x+16} ${y-22} ${x} ${y}Z`,{fill:c,...line(INK,2)}),P([[x-13,y-20],[x-24,y],[x-8,y-6]],'#c8281e',line(INK,2)),P([[x+13,y-20],[x+24,y],[x+8,y-6]],'#c8281e',line(INK,2)),C(x,y-44,6,'#5eb7e6',line(INK,2))];
  return art(1280,720,[
    R(0,0,1280,720,V(0,0,0,720,'#f3e6cc','#d9c3a0')),R(0,560,1280,160,V(0,560,0,720,'#b98a5c','#8a6038')),R(0,554,1280,8,'#6b4a2c'),
    RR(290,28,700,72,8,'#22407a',line()),T('NATIONAL SPACE MUSEUM',640,76,40,'#ffffff',{maxWidth:660}),RR(520,112,240,36,6,'#e8b63f',line()),T('GIFT SHOP',640,138,24,'#26343b'),
    // The rocket everyone comes for
    D('M150 560 C96 460 96 270 172 176 C248 270 248 460 194 560Z',{fill:V(96,0,248,0,'#ffffff','#c9d3d8'),...line()}),P([[110,430],[48,560],[130,540]],'#e8543f',line()),P([[234,430],[296,560],[214,540]],'#e8543f',line()),C(172,300,24,'#5eb7e6',line()),
    // Shelves
    ...[270,410,550].map(y=>R(900,y,340,14,'#8a6237',line(INK,2))),...[940,1010,1080,1150,1215].flatMap((x,i)=>toy(x,270,['#ffffff','#5eb7e6','#e8b63f'][i%3])),
    ...[950,1040,1130,1210].map((x,i)=>C(x,380,28,['#e8a23c','#5fbf6c','#4aa3ea','#d95a4a'][i],line(INK,2))),D('M912 384 C930 366 972 366 990 376',{fill:'none',stroke:'#7d583a',strokeWidth:5}),
    ...[930,1010,1090,1170].map((x,i)=>RR(x,480,56,70,4,['#c8281e','#2f7fc0','#5fa36a','#e8b63f'][i],line(INK,2))),
    // Planets on strings
    D('M330 100 V190 M430 100 V160 M850 100 V170',{fill:'none',stroke:'#6b4a2c',strokeWidth:2}),C(330,212,24,'#d95a4a',line(INK,2)),C(430,180,18,'#5eb7e6',line(INK,2)),C(850,190,22,'#e8b63f',line(INK,2)),
    shade('#3a240e70')
  ]);
}
// What a porthole sees at eight kilometres a second. Backdrop, moving land, and the ring in front.
export const groundBelow=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#6fae74','#4f8f5e'))]);
export const landPass=()=>fx([
  R(-1010,-340,2020,680,'#6fae74'),
  ...[[-960,-300,260,180,'#8fc27c'],[-680,-320,220,200,'#c9b86a'],[-930,60,300,220,'#5c9c62'],[-560,90,240,210,'#8fc27c'],[330,-310,260,190,'#c9b86a'],[640,-300,300,210,'#8fc27c'],[360,90,280,210,'#5c9c62'],[700,60,260,230,'#c9b86a']].map(([x,y,w,h,c])=>RR(x,y,w,h,14,c)),
  D('M-1010 30 C-600 -10 -420 60 -200 40 L1010 20',{fill:'none',stroke:'#e9e2cf',strokeWidth:26}),D('M-1010 30 C-600 -10 -420 60 -200 40 L1010 20',{fill:'none',stroke:'#8d8f8a',strokeWidth:18}),
  D('M-420 -340 C-380 -200 -470 -60 -410 340',{fill:'none',stroke:'#5eb7e6',strokeWidth:30}),
  // The museum, with the rocket outside
  RR(-190,-250,380,120,8,'#f3e6cc',line()),RR(-172,-232,344,84,5,'#22407a',line(INK,2)),T('NATIONAL SPACE',0,-196,34,'#ffffff',{maxWidth:320}),T('MUSEUM',0,-162,32,'#ffffff'),
  R(-190,-130,380,26,'#c9b28c',line()),RR(-24,-128,48,24,3,'#5a3a22',line(INK,2)),
  D('M252 -96 C218 -150 218 -240 252 -290 C286 -240 286 -150 252 -96Z',{fill:'#ffffff',...line()}),P([[226,-150],[198,-92],[232,-104]],'#e8543f',line(INK,2)),P([[278,-150],[306,-92],[272,-104]],'#e8543f',line(INK,2)),C(252,-216,12,'#5eb7e6',line(INK,2)),
  // Car park
  RR(-170,86,340,170,6,'#7f8488',line(INK,2)),D('M-130 96 v60 M-80 96 v60 M-30 96 v60 M20 96 v60 M70 96 v60 M120 96 v60',{fill:'none',stroke:'#ffffff',strokeWidth:3}),RR(-118,104,28,46,8,'#e8543f',line(INK,2)),RR(-18,106,28,46,8,'#5eb7e6',line(INK,2)),RR(82,104,28,46,8,'#e8b63f',line(INK,2)),T('STAFF PARKING',0,222,26,'#ffffff')
]);
export const wisps=()=>fx([[-520,-150,1],[-60,170,1.3],[430,-60,.9],[820,190,1.1]].map(([x,y,s])=>G([E(0,0,120,26,'#ffffffb0'),E(50,-18,70,24,'#ffffffb0'),E(-54,-12,56,20,'#ffffffb0')],{transform:{x,y,scale:s}})));
export const porthole=()=>over([
  ...hole(340,292,'#aebcc4'),C(640,340,296,'none',{stroke:'#59686f',strokeWidth:26}),C(640,340,326,'none',{stroke:'#c9d3d8',strokeWidth:36}),C(640,340,345,'none',line('#59686f',4)),
  D(dots(Array.from({length:18},(_,i)=>[Math.round(640+Math.cos(i*Math.PI/9)*326)-6,Math.round(340+Math.sin(i*Math.PI/9)*326)-6]),12),{fill:'#59686f'}),
  D('M452 220 C480 170 540 130 590 120',{fill:'none',stroke:'#ffffff90',strokeWidth:14}),
  RR(1010,250,210,130,8,'#f0e6c8',line()),T('WINDOW',1115,292,26,'#26343b'),T('Do not open.',1115,326,20,'#a3241d'),T('Ever.',1115,356,20,'#a3241d')
]);
// Struts of the cupola again, so that something can pass outside them.
export const struts=()=>over([
  ...[[330,0,410,250],[950,0,870,250],[0,300,410,250],[1280,300,870,250],[0,620,410,520],[1280,620,870,520],[330,720,410,520],[950,720,870,520]].flatMap(([a,b,c,d])=>[D(`M${a} ${b} L${c} ${d}`,{fill:'none',stroke:'#59686f',strokeWidth:44}),D(`M${a} ${b} L${c} ${d}`,{fill:'none',stroke:'#8b9aa3',strokeWidth:28})]),
  RR(400,236,480,296,30,'none',{stroke:'#59686f',strokeWidth:34}),RR(400,236,480,296,30,'none',{stroke:'#a9b7be',strokeWidth:20}),
  D(dots([[430,232],[640,232],[850,232],[430,528],[640,528],[850,528],[396,380],[876,380]],8),{fill:'#4a5b66'})
]);

// ---- inserts ----
export function keyPanel(screen='HOLDING: CAPSULE',ok=true){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#cdd7dc','#93a3ac')),D('M0 180 H1280 M0 540 H1280 M210 0 V720 M1070 0 V720',{fill:'none',stroke:'#8b9aa3',strokeWidth:4}),
  RR(250,56,780,590,22,V(0,56,0,646,'#eef2f4','#c3ced4'),line(INK,5)),D(dots([[276,82],[992,82],[276,608],[992,608]],14),{fill:'#59686f'}),
  RR(330,86,620,76,8,'#22313a',line()),T('DOCKING CLAMP',640,138,44,'#ffffff'),
  C(640,320,96,'#8b9aa3',line(INK,4)),C(640,320,76,'#59686f',line()),RR(630,270,20,100,8,'#0a1218'),
  RR(292,244,220,140,8,'#3f9a5c',line()),T('KEY IN',402,304,38,'#ffffff'),T('capsule stays',402,350,27,'#ffffff'),
  RR(768,244,220,140,8,'#c8281e',line()),T('KEY OUT',878,304,38,'#ffffff'),T('capsule goes',878,350,27,'#ffffff'),
  RR(380,500,520,92,8,'#0d2a33',line(INK,4)),T(screen,640,560,40,ok?'#7fe3c0':'#ff8a72',{maxWidth:490,...(ok?{}:{anim:{type:'flicker',speed:.8,amplitude:35}})}),
  shade('#0a121890')
]);}
export const key=()=>fx([
  D('M-20 24 C-50 60 -90 40 -120 92',{fill:'none',stroke:'#a3241d',strokeWidth:5}),
  G([RR(-86,0,172,74,8,'#c8281e',line()),T('REMOVE BEFORE',0,30,19,'#ffffff',{maxWidth:156}),T('NEVER',0,60,28,'#ffffff')],{transform:{x:-126,y:88,rotate:5},anim:{type:'sway',speed:.3,amplitude:5}}),
  R(-9,20,18,66,'#e8b63f',line()),R(9,58,18,10,'#e8b63f',line(INK,2)),R(9,74,14,10,'#e8b63f',line(INK,2)),
  C(0,-8,40,'#e8b63f',line(INK,4)),C(0,-8,17,'#59686f',line())
]);
// The key as it sits on the module wall, a hand's width across.
export const keyBox=()=>fx([RR(-42,-54,84,108,8,'#eef2f4',line()),RR(-34,-46,68,18,3,'#22313a'),T('CLAMP',0,-33,12,'#ffffff'),C(0,0,20,'#8b9aa3',line(INK,2)),C(0,-2,11,'#e8b63f',line(INK,2)),RR(-20,18,40,22,3,'#c8281e',line(INK,2)),T('NEVER',0,33,11,'#ffffff')]);
export const nozzle=()=>fx([
  D('M150 60 C260 90 250 260 430 280',{fill:'none',stroke:INK,strokeWidth:64}),D('M150 60 C260 90 250 260 430 280',{fill:'none',stroke:'#4a5b66',strokeWidth:50}),
  P([[-20,-74],[150,10],[150,110],[-20,74]],'#26343b',line()),RR(-46,-92,32,184,10,'#4aa3ea',line()),RR(120,0,46,120,8,'#4aa3ea',line()),
  ...[-60,-20,20,60].map((y,i)=>D('M0 0 H-60',{fill:'none',stroke:'#ffffffcc',strokeWidth:5,transform:{x:-64,y},anim:{type:'blink',speed:1.6,phase:i/4}}))
]);
export function incidentWall(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#dfe6e9','#9fadb5')),D('M0 120 H1280 M0 560 H1280 M340 0 V720 M940 0 V720',{fill:'none',stroke:'#8b9aa3',strokeWidth:4}),
  D('M0 40 C240 90 420 10 640 52 C860 90 1060 20 1280 60',{fill:'none',stroke:'#e8a23c',strokeWidth:9}),
  RR(396,150,488,430,16,'#f4f6f7',line(INK,5)),RR(396,150,488,104,16,'#22313a',line(INK,5)),T('DAYS SINCE',640,196,34,'#ffffff'),T('LAST INCIDENT',640,236,34,'#ffffff'),
  RR(544,280,192,232,12,'#1f2b34',line()),T('Well done, everyone.',640,554,24,'#5b6a72'),
  shade('#0a121880')
]);}
export const flap=(text='0')=>fx([RR(-84,-104,168,208,8,V(0,-104,0,104,'#33444e','#1b262d'),line('#0a1218',4)),T(text,0,56,160,'#ff8a72'),R(-84,-3,168,6,'#0a1218')]);
export const flapEdge=()=>fx([RR(-84,-14,168,28,4,'#4a5b66',line('#0a1218',4))]);
export const clock=t=>fx([RR(-86,-112,172,68,10,'#0d2a33',line()),T(t,0,-58,52,'#7fe3c0')]);
export function toiletDoor(state='FINE'){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#cdd7dc','#8b9aa3')),RR(300,40,680,760,60,'#eef2f4',line(INK,5)),RR(338,78,604,760,44,V(338,0,942,0,'#dfe6e9','#c3ced4'),line('#8b9aa3',4)),
  RR(430,130,420,92,10,'#22313a',line()),T('TOILET',640,196,60,'#ffffff'),T('(1 of 1)',640,262,32,'#26343b'),
  RR(430,310,420,150,12,'#0d2a33',line(INK,5)),T(state,640,412,86,'#7fe3c0'),
  RR(880,470,40,130,14,'#8b9aa3',line()),shade('#0a121890')
]);}
export const doubt=()=>fx([RR(-205,-70,410,140,8,'#0d2a33'),T('FINE?',0,30,86,'#ffc36a')]);
// Through the capsule's own little window.
export const hullPlain=()=>art(1280,720,[R(0,0,1280,720,'#dfe6e9')]);
export const larder=()=>{const b=(x,y,w,h,c,t)=>[RR(x,y,w,h,5,c,line()),R(x,y+h/2-14,w,28,'#f6f0df'),T(t,x+w/2,y+h/2+8,20,'#26343b',{maxWidth:w-8})];return over([
  C(640,330,292,O(700,210,430,'#fff0c4','#d99a50','#6b4426')),R(340,452,600,14,'#8a6237',line()),R(340,320,600,12,'#8a6237',line()),
  ...b(388,364,104,88,'#c8743a','ROAST'),...b(500,348,92,104,'#8fb06a','PIE'),...b(716,356,110,96,'#c8281e','ROAST'),...b(832,372,90,80,'#d9a85c','PIE'),...b(420,240,100,80,'#5eb7e6','SALT'),...b(744,232,104,88,'#8fb06a','PIE'),...b(480,466,130,90,'#d9a85c','ROAST PIE'),...b(640,466,150,90,'#c8743a','PUDDING'),
  RR(604,52,72,24,6,'#fffbe0',line()),C(640,110,190,O(640,96,200,'#fff3c066','#fff3c000'))
]);};
export const hullRing=()=>over([
  ...hole(330,292,'#e6ecee'),C(640,330,296,'none',{stroke:'#59686f',strokeWidth:28}),C(640,330,330,'none',{stroke:'#b9c3c8',strokeWidth:40}),C(640,330,351,'none',line('#59686f',4)),
  D(dots(Array.from({length:16},(_,i)=>[Math.round(640+Math.cos(i*Math.PI/8)*330)-6,Math.round(330+Math.sin(i*Math.PI/8)*330)-6]),12),{fill:'#59686f'}),
  D('M120 0 V720 M1160 0 V720',{fill:'none',stroke:'#b9c3c8',strokeWidth:5}),T('SUPPLIES',210,110,30,'#a3241d'),T('THIS WAY UP',1066,110,26,'#26343b',{maxWidth:170}),D('M1066 236 V140 M1038 170 L1066 136 L1094 170',{fill:'none',stroke:'#26343b',strokeWidth:9}),D('M452 214 C480 164 540 124 590 114',{fill:'none',stroke:'#ffffffa0',strokeWidth:14})
]);
export const lampGlow=()=>fx([C(0,0,60,O(0,0,60,'#ffe9a4','#ffe9a400'),{anim:{type:'pulse',speed:.4,amplitude:10}}),C(0,0,7,'#fff6d0')]);

// ---- props ----
const ball=(r,x,y,phase=0,speed=.35,amp=9)=>G([C(0,0,r,'#e4572e',line('#9c2f16',2.5)),E(-r*.3,-r*.38,r*.34,r*.22,'#ffb79a'),C(r*.3,r*.22,r*.13,'#f6d28a'),C(-r*.2,r*.36,r*.1,'#f6d28a')],{transform:{x,y},anim:{type:'float',speed,amplitude:amp,phase}});
export const soup=(r=30)=>fx([ball(r,0,0,0,.4,5)]);
// A loose handful of soup, n balls spread over w x h.
export const soups=(n=10,w=300,h=220,seed=1)=>fx(Array.from({length:n},(_,i)=>{const a=(i+seed)*2.399,d=Math.sqrt((i+.6)/n);return ball(9+((i*7+seed*5)%5)*4,Math.round(Math.cos(a)*d*w/2),Math.round(Math.sin(a)*d*h/2),(i*.37+seed*.2)%1,.25+(i%4)*.07,10)}));
export const splat=()=>fx(Array.from({length:12},(_,i)=>{const a=i*Math.PI/6,l=i%2?96:66;return D(`M${Math.round(Math.cos(a)*34)} ${Math.round(Math.sin(a)*34)} L${Math.round(Math.cos(a)*l)} ${Math.round(Math.sin(a)*l)}`,{fill:'none',stroke:i%2?'#e4572e':'#ffb79a',strokeWidth:9})}));
export const wetSign=()=>fx([P([[-34,64],[-24,-60],[24,-60],[34,64]],'#ffd23f',line()),RR(-12,-66,24,10,3,'#e8a23c',line(INK,2)),T('CAUTION',0,-34,13,'#26343b',{maxWidth:46}),P([[0,-26],[-18,6],[18,6]],'#c8281e',line(INK,2)),T('!',0,3,24,'#ffffff'),T('WET',0,30,17,'#26343b'),T('FLOOR',0,50,17,'#26343b',{maxWidth:54})]);
export const mop=()=>fx([D('M0 -120 V120',{fill:'none',stroke:INK,strokeWidth:14}),D('M0 -118 V118',{fill:'none',stroke:'#c49a5e',strokeWidth:8}),
  D('M-20 -134 C-52 -150 -66 -184 -60 -214 C-50 -204 -46 -206 -42 -224 C-32 -210 -26 -212 -20 -234 C-12 -216 -4 -216 0 -238 C6 -216 14 -216 20 -234 C26 -212 34 -210 42 -224 C46 -206 52 -204 60 -214 C66 -184 52 -150 20 -134Z',{fill:'#f2efe4',...line()}),
  D('M-14 -138 C-34 -164 -40 -186 -42 -208 M-6 -138 C-16 -168 -20 -192 -20 -216 M0 -138 V-218 M6 -138 C16 -168 20 -192 20 -216 M14 -138 C34 -164 40 -186 42 -208',{fill:'none',stroke:'#b9b3a0',strokeWidth:3}),RR(-24,-140,48,20,5,'#2f7fc0',line())]);
export const ruth=()=>fx([C(0,0,24,O(-8,-10,34,'#ff8a72','#d9382a'),line()),D('M0 -22 L-15 -30 L-5 -18 L-13 -8 L0 -15 L13 -8 L5 -18 L15 -30Z',{fill:'#4fa35c',...line(INK,2)}),D('M8 16 L22 34',{fill:'none',stroke:INK,strokeWidth:2}),RR(6,32,48,20,3,'#f6f0df',line(INK,2)),T('RUTH',30,47,13,'#26343b')]);
export const spoon=()=>fx([D('M0 34 V-16',{fill:'none',stroke:INK,strokeWidth:9}),D('M0 33 V-16',{fill:'none',stroke:'#dfe6e9',strokeWidth:5}),E(0,-30,11,16,'#dfe6e9',line(INK,2))]);
export const pen=()=>fx([RR(-5,-26,10,44,4,'#2f7fc0',line(INK,2)),P([[-5,18],[5,18],[0,30]],'#e8b63f',line(INK,2))]);
export const whoosh=()=>fx([-24,0,24].map((y,i)=>D('M0 0 H70',{fill:'none',stroke:'#ffffffdd',strokeWidth:5,transform:{x:0,y},anim:{type:'blink',speed:1.5,phase:i/3}})));
// Hospital equipment for a small spill.
export const drip=()=>fx([D('M0 0 V-300 M-34 -300 H34 M0 0 L-44 22 M0 0 L44 22',{fill:'none',stroke:'#8b9aa3',strokeWidth:9}),RR(-52,-290,40,74,9,'#bfe6f5',line()),R(-46,-254,28,32,'#5eb7e6'),D('M-32 -216 C-32 -120 -70 -80 -120 14',{fill:'none',stroke:'#5eb7e6',strokeWidth:4}),RR(10,-240,92,66,6,'#22313a',line()),D('M18 -206 H40 L48 -226 L58 -188 L66 -206 H94',{fill:'none',stroke:'#7fe3c0',strokeWidth:4,anim:{type:'flicker',speed:.9}})]);
export const patient=()=>fx([E(0,0,150,20,'#5eb7e6aa',line('#2f7fc0',2)),D('M-96 4 C-90 -34 86 -36 100 2 C60 16 -60 16 -96 4Z',{fill:'#ffffff',...line()}),D('M-70 -14 C-40 -22 40 -24 76 -14',{fill:'none',stroke:'#b9c3c8',strokeWidth:4}),R(-120,-12,34,16,'#f6f0df',line(INK,2))]);
