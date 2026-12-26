// PIT STOP BLOOM: a garage in an old flower shop that restores one memorable car at a time.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;

export const cast={
  a:{name:'Amrit',emotion:'neutral',rig:rig('022_stocky_athletic')},
  t:{name:'Tali',emotion:'excited',rig:rig('0561_tall_vintage90s')},
  i:{name:'Idris',emotion:'deadpan',rig:rig('1138_plussize_skate')},
  h:{name:'Mrs. Sobczak',emotion:'warm',rig:rig('0971_plussize_cottagecore')},
  j:{name:'Junie',emotion:'confident',rig:rig('1493_plussize_rockabilly')}
};
export const show=defineShow({slug:'pit-stop-bloom',title:'PIT STOP BLOOM',cast,accent:'#f2c14e'});
export const poster={synopsis:'A retired librarian needs her old bookmobile to start just once. The garage electrician, who refuses nothing, refuses to touch it.',genres:['Comedy','Drama','Feel-good'],at:61,x:640,tagline:'Every car was for something.'};

const CREAM='#f7ecd2',TERRA='#b9603f',SAGE='#7f9c78',BUTTER='#f2c14e',PINE='#2f4a3c';
const flower=(x,y,s=1,c='#e8798a')=>G([...[0,1,2,3,4].map(i=>C(Math.round(14*Math.cos(i*1.2566)),Math.round(14*Math.sin(i*1.2566)),11,c,line(INK,2))),C(0,0,9,BUTTER,line(INK,2))],{transform:{x,y,scale:s}});
const fern=(x,y)=>[D(`M${x} 0 V${y-30}`,{fill:'none',stroke:INK,strokeWidth:3}),...[-44,-22,0,22,44].map(d=>E(x+d,y+6+Math.abs(d)/2,13,34,'#5f8a5a',line(INK,2))),P([[x-34,y-30],[x+34,y-30],[x+24,y+6],[x-24,y+6]],TERRA,line())];
const shade=(a='#2a120a80')=>R(0,0,1280,720,O(640,330,840,'#00000000','#00000000',a));

// The working bay: pegboard and flower cooler on the left, the big arched door on the right.
export function bay({evening=false}={}){return art(1280,720,[
  R(0,0,1280,560,V(0,0,0,560,'#e9d3a8','#cf9a70')),
  R(0,330,1280,230,TERRA,line()),...Array.from({length:16},(_,i)=>R(i*84+20,334,4,222,'#8e452c')),
  // pegboard
  RR(60,120,330,190,10,'#a9794f',line()),
  ...[100,150,200].map((x,i)=>G([D(`M${x} ${160} V${250-i*14}`,{fill:'none',stroke:'#c9d3d8',strokeWidth:12}),C(x,154,15,'none',{stroke:'#c9d3d8',strokeWidth:8})])),
  C(290,205,48,'none',{stroke:'#3b4248',strokeWidth:14}),C(350,170,20,'none',{stroke:TERRA,strokeWidth:8}),R(250,276,110,12,'#6b4a35',line(INK,2)),
  // flower cooler, now full of parts
  RR(430,150,170,400,10,'#dfe6e0',line()),RR(446,190,138,340,6,'#a9cfc6',line()),...[280,370,460].map(y=>R(446,y,138,8,PINE)),...[0,1,2].flatMap(r=>[0,1,2].map(c=>RR(458+c*42,236+r*90,30,44,6,['#f7ecd2',BUTTER,'#c9d3d8'][(r+c)%3],line(INK,2)))),T('PARTS (was: ROSES)',515,178,16,PINE,{maxWidth:150}),
  // arched door to the street
  D('M780 560 V210 C780 40 1220 40 1220 210 V560 Z',{fill:evening?'#2c2a55':'#bfe3e6',...line(PINE,14)}),
  ...(evening?[C(1110,160,30,'#f7ecd2'),...[850,930,1010,1170].map((x,i)=>C(x,150+i%2*60,3,'#ffffff'))]:[E(880,170,60,22,'#ffffff'),E(1090,230,70,24,'#ffffff')]),
  R(787,430,426,130,evening?'#1d2a28':'#8fb27e'),D('M1000 90 V560',{fill:'none',stroke:PINE,strokeWidth:8}),
  ...fern(690,120),...fern(1250,110),...fern(30,90),
  flower(640,250,1.1),flower(700,296,.8,'#f7ecd2'),flower(655,310,.7,'#c78bd0'),
  R(0,560,1280,160,V(0,560,0,720,'#8b8478','#5b554d')),R(0,556,1280,6,INK),E(300,660,110,18,'#00000030'),E(1000,690,150,20,'#00000030'),
  shade(evening?'#0c0820c8':'#2a120a70')
]);}
// The shopfront. The old florist lettering is still there.
export function street(){return art(1280,720,[
  R(0,0,1280,560,V(0,0,0,560,'#9fd3e0','#f6dfb4')),E(930,110,80,28,'#ffffff'),E(1150,180,60,22,'#ffffff'),E(1080,470,260,120,'#8fb27e'),
  R(40,120,720,440,CREAM,line()),...Array.from({length:12},(_,i)=>P([[40+i*60,240],[100+i*60,240],[92+i*60,292],[48+i*60,292]],i%2?CREAM:SAGE,line(INK,2))),
  RR(100,136,600,92,14,PINE,line()),T('PIT STOP BLOOM',400,192,60,BUTTER,{maxWidth:520}),T('(formerly flowers)',400,219,20,CREAM),
  flower(118,140,1.3),flower(682,140,1.3,'#f7ecd2'),
  D('M400 560 V400 C400 290 690 290 690 400 V560 Z',{fill:'#4b3a32',...line(PINE,10)}),
  RR(90,330,250,160,8,'#bfe3e6',line(PINE,9)),T('WE FIX CARS',215,400,26,PINE,{maxWidth:220}),T('and ferns',215,436,22,PINE),
  ...[70,340,370,730].flatMap(x=>[P([[x-28,512],[x+28,512],[x+20,560],[x-20,560]],TERRA,line()),C(x,498,24,'#5f8a5a',line(INK,2)),flower(x,484,.8)]),
  R(0,560,1280,160,V(0,560,0,720,'#a59c8c','#6d665c')),R(0,556,1280,6,INK),shade('#1a100a50')
]);}
// Tali's paint corner, for talking to the camera.
export function paintCorner(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#a9c29c','#56735a')),
  ...[[190,190,'#f2c14e'],[330,260,'#e8798a'],[1010,170,'#6fb0c8'],[1100,300,'#f7ecd2'],[200,360,'#b9603f']].flatMap(([x,y,c])=>[E(x,y,70,52,c),C(x+66,y+40,14,c),R(x-6,y+40,11,60,c)]),
  R(820,450,420,16,'#6b4a35',line()),...[0,1,2,3].map(i=>G([RR(850+i*96,370,66,80,6,'#c9d3d8',line()),R(850+i*96,396,66,28,['#f2c14e','#b9603f','#7f9c78','#f7ecd2'][i])])),
  ...fern(90,120),shade()
]);}
export function title(episode){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#b9603f','#6f2f22')),RR(160,90,960,500,230,CREAM,line(PINE,16)),
  ...[[250,200],[330,130],[1030,200],[950,130],[250,480],[1030,480]].map(([x,y],i)=>flower(x,y,1.7,['#e8798a','#f7ecd2','#c78bd0'][i%3])),
  T('PIT STOP',640,270,108,PINE,{maxWidth:720}),T('BLOOM',640,400,140,TERRA,{maxWidth:720}),R(440,424,400,6,BUTTER),T(episode.toUpperCase(),640,480,36,PINE,{maxWidth:700}),T('one car at a time',640,534,26,TERRA)
]);}
export function card(rows,{paper=CREAM,w=780,h=460}={}){let y=(720-h)/2-70;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#8e452c','#3c1d14')),RR(640-w/2,290-h/2,w,h,14,paper,line(INK,6)),
  ...rows.map(([t,size,color='#2b332e'])=>{y+=size*1.5;return T(t,640,Math.round(y),size,color,{maxWidth:w-60})}),
  flower(640-w/2+8,290-h/2+8,1.5),flower(640+w/2-8,290+h/2-8,1.2,'#c78bd0'),shade('#10060a90')
]);}
// Close on the engine bay: block, hoses, and a tenant.
export function engine(){return art(1280,720,[
  R(0,0,1280,720,'#2b3236'),RR(150,80,980,480,40,'#4a5359',line()),
  RR(380,200,420,260,30,'#8b949a',line(INK,5)),...[0,1,2,3].flatMap(i=>[RR(405+i*96,150,70,70,10,'#c9d3d8',line()),D(`M${440+i*96} 150 C${440+i*96} 90 ${880} 90 ${900} 170`,{fill:'none',stroke:TERRA,strokeWidth:10})]),
  RR(860,170,190,150,16,'#3b4248',line()),T('BATTERY (RIP)',955,255,24,CREAM,{maxWidth:170}),
  C(270,330,80,'#6d767c',line(INK,5)),C(270,330,30,'#c9d3d8',line()),
  E(950,450,110,60,'#c9a46a',line()),E(950,436,44,32,'#a9a29a',line()),C(922,412,18,'#a9a29a',line()),C(978,412,18,'#a9a29a',line()),C(936,434,5,INK),C(964,434,5,INK),C(950,448,6,'#e8798a'),
  T('OCCUPIED',950,535,28,BUTTER),shade('#000000a0')
]);}

// ---- props ----
// Clementine the bookmobile, facing left. 520 x 300, wheels on the bottom edge.
export function van(state='rust',{open=false,lamps=false}={}){
  const body={rust:'#a7916a',primer:'#b4b9b4',done:BUTTER}[state];
  return art(520,300,[
    E(262,286,250,12,'#00000040'),
    D('M20 250 V150 C24 110 40 100 62 96 L100 40 C112 22 130 18 160 18 H470 C496 18 506 32 506 60 V250 Z',{fill:body,...line(INK,5)}),
    P([[108,46],[160,40],[160,104],[72,104]],state==='rust'?'#7d8b88':'#bfe3e6',line()),
    R(20,196,486,18,state==='done'?PINE:'#8a8578'),
    ...(open?[RR(196,52,286,150,8,'#5b3a2a',line()),...[0,1,2].flatMap(r=>[R(200,96+r*48,278,7,'#c08a5a'),...Array.from({length:13},(_,c)=>R(204+c*21,62+r*48+(c+r)%3*4,16,34-(c+r)%3*4,['#e8798a','#6fb0c8','#f7ecd2','#7f9c78','#c78bd0'][(c*2+r)%5],line(INK,1)))])]
      :[RR(196,52,286,130,10,state==='done'?CREAM:body,line()),T('COUNTY BOOKMOBILE',339,112,28,state==='done'?PINE:'#6d5a3c',{maxWidth:260}),...(state==='done'?[T('Clementine',339,156,36,TERRA)]:[])]),
    R(174,40,4,200,INK),C(150,150,6,INK),
    ...(state==='rust'?[[60,170,30,18],[140,230,40,12],[300,228,55,16],[455,180,24,30],[420,40,40,10],[230,30,20,8]].map(([x,y,a,b])=>E(x,y,a,b,'#8a4a2acc')):[]),
    ...(state==='done'?[flower(140,192,.9),flower(470,190,.7,CREAM)]:[]),
    C(34,176,16,lamps?'#fff3b0':'#c9d3d8',line()),...(lamps?[E(34,176,60,44,O(34,176,60,'#fff3b0aa','#fff3b040','#fff3b000'))]:[]),
    RR(10,238,60,20,8,'#c9d3d8',line()),RR(462,238,52,20,8,'#c9d3d8',line()),
    ...[120,400].flatMap(x=>[C(x,246,44,'#23282c',line(INK,4)),C(x,246,20,state==='done'?CREAM:'#8b949a',line())])
  ]);
}
export const towTruck=()=>art(280,210,[RR(10,70,110,110,18,'#3f7f86',line()),P([[30,86],[96,86],[100,122],[30,122]],'#bfe3e6',line()),RR(110,140,160,40,6,'#3f7f86',line()),D('M150 140 L246 30 L262 40 L190 140',{fill:'#e8b63f',...line()}),D('M254 36 V90 C254 108 234 108 236 92',{fill:'none',stroke:INK,strokeWidth:5}),T("JUNIE'S TOW",66,160,17,CREAM,{maxWidth:100}),...[64,216].flatMap(x=>[C(x,180,28,'#23282c',line()),C(x,180,11,'#c9d3d8')])]);
export const toolchest=()=>art(200,150,[RR(10,10,180,126,10,'#c8452f',line()),...[36,66,96].flatMap(y=>[R(24,y,152,4,INK),R(76,y-16,48,8,'#c9d3d8',line(INK,2))]),C(36,140,10,'#23282c'),C(164,140,10,'#23282c')]);
export const mug=()=>fx([RR(-16,-20,32,38,6,'#f7ecd2',line()),D('M16 -10 C34 -8 34 10 16 10',{fill:'none',stroke:INK,strokeWidth:4}),flower(0,0,.4),D('M-6 -28 C-14 -40 4 -44 -2 -58 M8 -28 C2 -38 16 -44 10 -54',{fill:'none',stroke:'#ffffffaa',strokeWidth:4})]);
export const wrench=()=>fx([D('M0 34 V-18',{fill:'none',stroke:'#dfe6e9',strokeWidth:13}),D('M-13 -40 C-24 -20 -10 -12 0 -14 C10 -12 24 -20 13 -40',{fill:'none',stroke:'#dfe6e9',strokeWidth:11})]);
export const torch=()=>fx([RR(-10,-8,20,42,5,'#3b4248',line()),D('M0 -8 L18 -34',{fill:'none',stroke:'#c9d3d8',strokeWidth:8}),C(26,-44,10,'#fff3b0',{anim:{type:'flicker',speed:1.5}}),...[[44,-58],[46,-34],[24,-66],[52,-46]].map(([x,y],i)=>C(x,y,4,'#ffb347',{anim:{type:'pulse',speed:1.2,amplitude:2,phase:i/4}}))]);
export const book=()=>fx([RR(-34,-44,68,88,5,'#2f6a7a',line()),R(-34,-44,11,88,'#1f4a58'),C(8,-8,20,'none',{stroke:'#f2c14e',strokeWidth:7}),C(8,-8,6,'#f2c14e'),T('ENGINES',6,32,13,'#f7ecd2',{maxWidth:48})]);
export const key=()=>fx([C(0,-12,13,'none',{stroke:'#e8b63f',strokeWidth:7}),R(-4,0,8,30,'#e8b63f',line(INK,2)),R(4,14,10,6,'#e8b63f'),R(4,24,8,6,'#e8b63f')]);
export const wire=()=>fx([D('M-30 10 C-20 -30 10 30 30 -14',{fill:'none',stroke:'#c8281e',strokeWidth:8}),C(-30,10,7,'#e8b63f',line(INK,2)),C(30,-14,7,'#e8b63f',line(INK,2))]);
export const broom=()=>fx([D('M10 -130 L-4 60',{fill:'none',stroke:'#8a6237',strokeWidth:9}),P([[-30,56],[22,60],[34,110],[-42,106]],'#e8c257',line()),D('M-20 70 V100 M-4 70 V102 M12 72 V104',{fill:'none',stroke:'#a9842f',strokeWidth:3})]);
// The car in the tag: under a tarp, then not.
export const tarpCar=()=>art(420,200,[D('M14 184 C20 110 80 116 120 108 C150 40 250 36 290 100 C360 106 410 120 408 184 Z',{fill:'#6f8a94',...line(INK,5)}),D('M80 130 C100 150 90 170 96 184 M230 66 C214 110 236 150 226 184 M330 116 C320 140 340 160 334 184',{fill:'none',stroke:'#4a626c',strokeWidth:6}),C(100,184,16,'#23282c'),C(330,184,16,'#23282c'),P([[268,118],[344,126],[338,168],[264,160]],'#f7ecd2',line()),T('AMRIT.',304,146,17,'#a3241d',{maxWidth:66})]);
export const racer=()=>art(420,200,[D('M12 160 C10 118 60 112 130 106 L170 66 C180 56 200 56 206 66 L214 104 C330 104 410 112 410 160 Z',{fill:'#c8342c',...line(INK,5)}),P([[168,104],[190,74],[202,74],[206,104]],'#bfe3e6',line()),C(290,134,28,'#f7ecd2',line()),T('9',290,146,34,INK),R(30,140,360,8,'#f7ecd2'),...[100,330].flatMap(x=>[C(x,160,36,'#23282c',line()),C(x,160,15,'#c9d3d8',line())])]);
