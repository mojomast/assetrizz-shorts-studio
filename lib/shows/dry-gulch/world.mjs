// DRY GULCH: a frontier town where somebody keeps breaking in and fixing things.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;

export const cast={
  b:{name:'Marshal Boone',emotion:'confident',rig:rig('0667_tall_western')},
  n:{name:'Nell',emotion:'deadpan',rig:rig('0821_broad_cottagecore')},
  t:{name:'Mayor Tuttle',emotion:'nervous',rig:rig('041_stocky_formal')},
  s:{name:'Otis',emotion:'shy',rig:rig('1060_tall_workwear')},
  a:{name:'Adelaide',emotion:'warm',rig:rig('0926_plussize_cottagecore')}
};
export const show=defineShow({slug:'dry-gulch',title:'DRY GULCH',cast,accent:'#f0a04b'});
export const poster={synopsis:'A new marshal rides in looking for trouble and finds it: somebody has been breaking in at night and fixing things.',genres:['Comedy','Western'],at:66.11,x:640,tagline:'Somebody has to be stopped. Politely.'};

const CREAM='#f6e7c4',WOOD='#8a5a34',DARK='#5c3a24',RUST='#c8643b',SAND='#e8c88a',SAGE='#6f9466',TEAL='#5fb3b3',PLUM='#4a2f56';
const shade=(a='#2a0e0890')=>R(0,0,1280,720,O(640,330,840,'#00000000','#00000000',a));
const cactus=(x,y,s=1)=>G([RR(-18,-170,36,170,18,SAGE,line()),D('M-18 -80 H-44 Q-58 -80 -58 -96 V-128',{fill:'none',stroke:SAGE,strokeWidth:22}),D('M18 -60 H42 Q56 -60 56 -76 V-112',{fill:'none',stroke:SAGE,strokeWidth:22}),R(-3,-160,4,150,'#557a50')],{transform:{x,y,scale:s}});
const mesa=(c='#b4553d')=>[P([[0,420],[60,300],[230,296],[300,420]],c),P([[240,420],[330,350],[420,350],[470,420]],c),P([[880,420],[950,250],[1150,246],[1220,420]],c)];
// One false-front building: parapet, sign, window and door.
const front=(x,w,h,paint,name,lit)=>G([
  RR(x,470-h,w,h,4,paint,line()),P([[x+w*.2,470-h],[x+w*.3,440-h],[x+w*.7,440-h],[x+w*.8,470-h]],paint,line()),
  RR(x+14,488-h,w-28,58,6,CREAM,line()),T(name,x+w/2,529-h,34,DARK,{maxWidth:w-44}),
  RR(x+24,360,70,80,4,lit?'#ffd77a':'#3a3550',line(DARK,6)),RR(x+w-100,350,68,120,4,DARK,line()),
  R(x-10,330,w+20,16,DARK,line()),R(x-2,346,10,124,DARK),R(x+w-8,346,10,124,DARK)
]);
export function street({night=false}={}){return art(1280,720,[
  R(0,0,1280,480,V(0,0,0,480,...(night?['#161a3c','#4a2f56']:['#5fb3b3','#f6d9a0']))),
  ...(night?[C(1090,110,46,CREAM),C(1072,98,40,'#232349'),...Array.from({length:4},(_,k)=>G(Array.from({length:9},(_,i)=>C((k*331+i*149)%1250+10,(k*47+i*83)%210+14,2,CREAM))))]:[C(660,130,56,'#fff0b8'),C(660,130,96,'#fff0b840')]),
  ...mesa(night?'#3a2445':'#c8735a'),
  front(70,300,270,night?'#6a3a3a':RUST,'SALOON',night),front(410,250,230,night?'#3f5a5a':TEAL,'MARSHAL',false),front(700,230,300,night?'#5a5040':SAND,'MAYOR',false),front(980,240,220,night?'#43553f':SAGE,'FEED & SEED',false),
  R(0,470,1280,250,V(0,470,0,720,...(night?['#5a3a48','#2e2038']:['#d99a5b','#a8673c']))),R(0,468,1280,5,DARK),
  ...[0,1,2,3,4,5].map(i=>E(110+i*230,530+(i%3)*44,70,7,'#00000022')),
  cactus(40,520,.9),cactus(1250,560,1.1),shade(night?'#05061ab0':'#3a140870')
]);}
// The saloon. Swinging doors at the right.
export function saloon(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#c88a52','#8a5232')),...Array.from({length:16},(_,i)=>R(i*82+20,0,4,600,'#5c3a2455')),
  R(70,150,520,12,DARK,line()),R(70,244,520,12,DARK,line()),
  ...Array.from({length:11},(_,i)=>G([RR(92+i*45,100+(i%3)*6,22,50-(i%3)*6,7,[SAGE,TEAL,RUST][i%3],line(INK,2)),R(99+i*45,86+(i%3)*6,8,16,INK)])),
  ...Array.from({length:8},(_,i)=>RR(100+i*62,212,34,32,6,CREAM,line(INK,2))),
  RR(660,96,230,190,8,'#f6d9a0',line(DARK,10)),P([[668,278],[700,200],[768,198],[800,278]],'#c8735a'),C(840,140,22,'#fff0b8'),cactus(850,278,.5),D('M775 96 V286',{fill:'none',stroke:DARK,strokeWidth:6}),
  // Doorway with the famous doors
  RR(1020,110,220,490,4,'#f6d9a0',line(DARK,12)),P([[1026,470],[1070,330],[1180,330],[1234,470]],'#c8735a'),R(1026,470,208,130,'#d99a5b'),
  ...[[1028,0],[1134,1]].map(([x,k])=>G([RR(x,290,98,170,14,WOOD,line()),...[0,1,2,3,4,5].map(i=>R(x+10,312+i*22,78,9,DARK)),C(x+(k?4:94),320,6,'#d8b04a',line(INK,2)),C(x+(k?4:94),430,6,'#d8b04a',line(INK,2))])),
  R(0,600,1280,120,WOOD),R(0,596,1280,6,INK),...Array.from({length:12},(_,i)=>R(i*112+40,602,3,118,'#5c3a24')),
  shade()
]);}
export function porch(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#f0a070','#f6d9a0')),...mesa('#b4627a'),
  RR(60,120,640,480,6,'#9fbfa8',line()),...Array.from({length:12},(_,i)=>R(64,150+i*38,632,3,'#557a5055')),P([[30,130],[120,50],[640,50],[730,130]],RUST,line()),
  RR(120,190,170,150,6,'#ffd77a',line(CREAM,10)),D('M205 190 V340 M120 265 H290',{fill:'none',stroke:CREAM,strokeWidth:6}),
  RR(470,200,130,400,6,PLUM,line()),C(490,410,9,'#d8b04a'),
  RR(130,350,150,30,4,DARK),...[0,1,2,3,4].map(i=>C(145+i*30,346,15,[RUST,CREAM,'#e87a9a'][i%3],line(INK,2))),
  ...[700,860,1020,1180].map(x=>R(x,430,16,170,CREAM,line())),R(690,440,590,16,CREAM,line()),
  cactus(1000,440,.8),
  R(0,600,1280,120,'#a8703c'),R(0,596,1280,6,INK),...Array.from({length:9},(_,i)=>R(0,610+i*14,1280,2,'#5c3a2466')),shade()
]);}
export function jail(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#6a5a70','#3a2f48')),...Array.from({length:8},(_,i)=>R(0,80+i*70,1280,3,'#00000030')),
  RR(120,130,300,330,4,'#1b1d2e',line(DARK,10)),...[0,1,2,3,4,5].map(i=>R(148+i*46,136,10,318,'#aab4bc',line(INK,2))),
  RR(860,110,200,240,6,CREAM,line()),T('WANTED',960,160,40,DARK),RR(905,180,110,110,4,SAND,line()),T('?',960,262,80,DARK),T('WHOEVER OILED IT',960,326,19,RUST,{maxWidth:180}),
  C(640,190,46,CREAM,line()),D('M640 190 V158 M640 190 L666 190',{fill:'none',stroke:INK,strokeWidth:5}),
  G([C(0,0,110,O(0,0,110,'#ffd77a66','#ffd77a00')),RR(-16,-22,32,44,8,'#ffd77a',line())],{transform:{x:760,y:260}}),
  R(0,600,1280,120,DARK),R(0,596,1280,6,INK),shade('#0a0618a0')
]);}
export function corner(paint='#3f7f86'){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,paint,'#2a3540')),...Array.from({length:14},(_,i)=>R(i*96+30,0,5,720,'#00000030')),
  RR(100,140,210,260,6,CREAM,line()),T('NO SPITTING',205,200,28,DARK,{maxWidth:180}),T('(please)',205,244,24,RUST),C(205,320,44,RUST,line()),
  RR(960,400,180,260,40,WOOD,line()),R(956,450,188,14,INK),R(956,590,188,14,INK),cactus(1180,660,1.3),shade()
]);}
export function title(episode){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#4a2f56','#f0a070')),C(640,560,300,'#fff0b8'),...mesa('#8a3a3a'),R(0,418,1280,302,'#5a2c30'),
  cactus(110,600,1.6),cactus(1180,590,1.4),
  R(250,40,14,90,DARK),R(1016,40,14,90,DARK),RR(170,110,940,420,24,WOOD,line(INK,8)),RR(196,136,888,368,14,'none',{stroke:CREAM,strokeWidth:5}),
  T('DRY GULCH',646,322,160,INK,{maxWidth:840}),T('DRY GULCH',640,314,160,CREAM,{maxWidth:840}),R(330,356,620,6,SAND),
  T(episode.toUpperCase(),640,424,40,SAND,{maxWidth:820}),T('POP. 31  -  ALL OF THEM NICE',640,478,26,CREAM)
]);}
export function card(rows,{paper='#f3e2bc',w=780,h=440}={}){let y=(720-h)/2-70;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#7a4a2c','#3a2016')),...[0,1,2,3,4].map(i=>R(0,i*150+90,1280,4,'#00000040')),
  RR(640-w/2,290-h/2,w,h,6,paper,line(INK,6)),C(640-w/2+22,312-h/2,8,'#8a8f94',line()),C(618+w/2,312-h/2,8,'#8a8f94',line()),
  ...rows.map(([t,size,color='#3a2416'])=>{y+=size*1.5;return T(t,640,Math.round(y),size,color,{maxWidth:w-70})}),
  R(0,0,1280,720,O(640,340,840,'#00000000','#00000000','#1a0802b0'))
]);}
// Close on one very quiet hinge.
export function hinge(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#a8703c','#6a4022')),R(0,0,520,720,'#5c3a24',line(INK,6)),...[120,300,480,660].map(y=>R(540,y,740,6,'#5c3a2480')),
  RR(330,190,190,250,10,'#d8b04a',line(INK,6)),RR(520,190,190,250,10,'#c29a3c',line(INK,6)),RR(490,170,60,290,24,'#f0d070',line(INK,6)),
  ...[[390,240],[390,390],[640,240],[640,390]].map(([x,y])=>G([C(x,y,18,'#8a6a2a',line(INK,3)),R(x-12,y-3,24,6,INK)])),
  G([D('M0 0 C-14 22 -16 36 0 42 C16 36 14 22 0 0Z',{fill:'#3a2416'})],{transform:{x:520,y:470},anim:{type:'float',speed:.5,amplitude:6}}),
  T('(silence)',930,330,54,CREAM),shade()
]);}

// ---- props ----
export const bar=()=>art(500,180,[RR(8,24,484,156,6,WOOD,line()),RR(0,6,500,30,8,'#c08a5a',line()),...[0,1,2].map(i=>RR(30+i*156,54,128,110,8,'#6e4426',line(DARK,4))),R(14,164,472,8,'#d8b04a')]);
export const hat=()=>art(150,70,[E(75,58,72,12,WOOD,line()),D('M38 56 C36 8 60 4 75 18 C90 4 114 8 112 56Z',{fill:WOOD,...line()}),R(39,43,72,11,DARK)]);
export const badge=()=>fx([P([[0,-18],[5,-6],[18,-5],[8,4],[12,17],[0,9],[-12,17],[-8,4],[-18,-5],[-5,-6]],'#ffd45a',line(INK,2))]);
export const table=({wobble=false}={})=>art(200,170,[G([RR(8,16,184,22,8,'#c08a5a',line()),R(30,38,16,128,DARK,line()),R(154,38,16,wobble?112:128,DARK,line()),R(40,90,122,10,WOOD,line())]),...(wobble?[]:[RR(150,154,26,14,2,CREAM,line(INK,2))])]);
export const chair=({broken=false}={})=>art(150,220,[R(22,10,14,200,WOOD,line()),R(22,24,62,14,WOOD,line()),R(22,62,56,12,WOOD,line()),RR(18,116,112,20,6,'#c08a5a',line()),
  ...(broken?[P([[108,134],[124,134],[134,164],[118,168]],WOOD,line()),P([[96,196],[142,204],[140,216],[94,208]],WOOD,line())]:[R(110,134,14,76,WOOD,line()),R(32,170,82,9,DARK)])]);
export const barrel=()=>art(200,220,[RR(14,10,172,206,46,WOOD,line(INK,4)),R(10,50,180,14,'#545a60',line()),R(10,160,180,14,'#545a60',line()),...[50,100,150].map(x=>R(x,14,4,200,DARK))]);
export const oilcan=()=>fx([RR(-26,-20,44,46,8,'#c8413a',line()),P([[14,-12],[52,-36],[56,-28],[18,4]],'#aab4bc',line(INK,2)),D('M-20 -20 C-20 -40 8 -40 8 -20',{fill:'none',stroke:'#aab4bc',strokeWidth:7})]);
export const birdhouse=()=>fx([RR(-32,-24,64,56,4,SAND,line()),P([[-42,-22],[0,-56],[4,-52],[-30,-20]],RUST,line()),C(0,0,11,INK),T('?',26,-36,24,CREAM)]);
export const scones=()=>fx([E(0,18,52,13,CREAM,line()),...[[-24,4],[2,-6],[26,6]].map(([x,y])=>E(x,y,19,15,'#d99a4e',line(INK,2)))]);
export const knitting=()=>fx([RR(-30,-16,60,44,10,'#e87a9a',line()),D('M-40 -34 L18 20 M40 -34 L-18 20',{fill:'none',stroke:'#cfd8de',strokeWidth:6}),C(34,26,14,'#e87a9a',line(INK,2))]);
export const smallCard=()=>fx([RR(-34,-24,68,44,3,'#fff6dc',line()),D('M-22 -10 H22 M-18 4 H16',{fill:'none',stroke:DARK,strokeWidth:4})]);
export const paper=()=>fx([RR(-36,-30,72,56,3,SAND,line()),D('M-24 -16 H24 M-24 -2 H24 M-24 12 H8',{fill:'none',stroke:DARK,strokeWidth:4})]);
export const tumbleweed=()=>fx([G([C(0,0,34,'#8a5a3430'),...[[34,14,0],[14,34,0],[30,22,0]].map(([rx,ry])=>E(0,0,rx,ry,'none',{stroke:'#7a5428',strokeWidth:4})),D('M-28 -18 L26 22 M-22 24 L22 -26 M-34 4 L34 -6',{fill:'none',stroke:'#8a6232',strokeWidth:3})],{transform:{x:0,y:-10},anim:{type:'spin',speed:.7}})]);
export const blanket=()=>fx([RR(-42,-22,84,58,12,'#c8643b',line()),R(-42,-4,84,9,CREAM),R(-42,16,84,6,CREAM),D('M-42 -8 Q0 4 42 -8',{fill:'none',stroke:'#5c3a24',strokeWidth:4})]);
export const squeak=()=>fx([T('SQUEEEAK',0,0,46,INK),T('SQUEEEAK',-3,-3,46,CREAM),D('M-110 -20 L-134 -34 M-112 2 L-140 4 M110 -20 L134 -34 M112 2 L140 4',{fill:'none',stroke:CREAM,strokeWidth:6})]);
