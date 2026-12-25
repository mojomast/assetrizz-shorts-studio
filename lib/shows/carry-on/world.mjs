// CARRY ON: Matthew and Kyle become the worst couriers a very organised crime
// organisation has ever hired. The parcel is only ever "the package".
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

export const cast={
  m:{name:'Matthew',emotion:'confident',rig:rig('0830_slim_retro_computing','0564_athletic_mechanic')},
  k:{name:'Kyle',emotion:'excited',rig:rig('0737_broad_vintage00s','068_plussize_bohemian')},
  l:{name:'Linda',emotion:'impatient',rig:rig('0263_slim_academic')},
  g:{name:'Big Dougie',emotion:'warm',rig:rig('0352_tall_knitwear')},
  o:{name:'Officer Marchetti',emotion:'suspicious',rig:rig('1233_petite_military_surplus')},
  a:{name:'Philippa',emotion:'warm',rig:rig('0583_athletic_aviation')},
  b:{name:'Mr. Boone',emotion:'deadpan',rig:rig('0595_athletic_academic')}
};
export const show=defineShow({slug:'carry-on',title:'CARRY ON',cast,accent:'#ffb03a'});

const chair=(x,y,c='#2f7fc0')=>[RR(x,y,64,54,8,c,line()),RR(x-4,y+50,72,16,6,c,line()),R(x+4,y+66,6,34,'#3b4550'),R(x+54,y+66,6,34,'#3b4550')];
const plant=(x,y,s=1)=>G([D('M-26 0 H26 L20 46 H-20Z',{fill:'#c4542f',...line()}),D('M0 0 C-10 -40 -50 -50 -56 -90 C-20 -84 -4 -50 0 0 M0 0 C10 -50 50 -60 60 -104 C20 -92 4 -50 0 0 M0 0 C-6 -60 -4 -90 6 -126 C18 -90 10 -50 0 0',{fill:'#4fa35c',...line(INK,2)})],{transform:{x,y,scale:s}});
const plane=(x,y,s)=>G([D('M-150 0 C-150 -26 -120 -30 -90 -30 H100 C150 -30 176 -10 176 4 C176 18 150 24 100 24 H-100 C-130 24 -150 20 -150 0Z',{fill:V(0,-30,0,24,'#ffffff','#c9d3d8'),...line()}),P([[-140,-24],[-176,-84],[-140,-84],[-96,-28]],'#ffb03a',line()),P([[-10,8],[-70,70],[-30,70],[60,8]],'#c9d3d8',line()),...[-70,-40,-10,20,50,80].map(q=>C(q,-10,6,'#3f7f9c')),D('M130 -16 H158',{fill:'none',stroke:'#3f7f9c',strokeWidth:8})],{transform:{x,y,scale:s}});

// Head office of the Organisation: a small regional depot with excellent admin.
export function office(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#e6dcc3','#cbbd9b')),R(0,470,1280,8,'#a8966f'),R(0,478,1280,90,'#b9a67e'),
  ...[180,1100].map(x=>[RR(x-90,14,180,18,5,'#fbffff',line('#a8966f',3)),E(x,34,190,60,O(x,34,190,'#ffffff55','#ffffff00'))]).flat(),
  // Posters
  RR(60,80,190,230,4,'#1d4f86',line()),D('M78 236 L130 150 L166 206 L196 170 L234 236Z',{fill:'#8fb8d8'}),T('TEAMWORK',155,266,26,'#ffffff'),T('That is a lot of people to trust.',155,292,12,'#dfe9ee',{maxWidth:176}),
  RR(280,96,150,190,4,'#f4f0e4',line()),T('DAYS SINCE',355,134,19,'#26343b'),T('WE WERE',355,158,19,'#26343b'),T('NOTICED',355,182,19,'#26343b'),T('412',355,250,58,'#2f9a50'),
  // Org chart
  RR(470,70,340,250,4,'#ffffff',line()),RR(590,88,100,34,4,'#ffb03a',line(INK,2)),T('LINDA',640,111,18,'#26343b'),D('M640 122 V146 M520 146 H760 M520 146 V166 M640 146 V166 M760 146 V166',{fill:'none',stroke:INK,strokeWidth:3}),...[['HR',520],['CRIME',640],['PARKING',760]].map(([t,x])=>[RR(x-48,166,96,32,4,'#cfe0da',line(INK,2)),T(t,x,188,15,'#26343b')]).flat(),D('M640 198 V230',{fill:'none',stroke:INK,strokeWidth:3}),RR(560,230,160,60,4,'#f4d0d0',line(INK,2)),T('COURIERS',640,256,17,'#a3241d'),T('(two vacancies)',640,278,14,'#26343b'),
  // Window with blinds, filing, cooler
  RR(860,80,220,190,4,'#9fd4ea',line()),...[0,1,2,3,4,5,6].map(i=>R(860,92+i*26,220,14,'#f1ead6',line('#a8966f',2))),
  RR(1120,250,110,310,5,'#8b9aa3',line()),...[0,1,2].flatMap(i=>[RR(1130,262+i*98,90,86,4,'#a9b7be',line(INK,2)),RR(1156,290+i*98,38,12,4,'#3b4550')]),T('ALIBIS A-M',1175,330,12,'#26343b',{maxWidth:80}),
  RR(900,330,70,230,8,'#dfe9ee',line()),RR(908,276,54,70,14,'#9fd4eacc',line()),RR(916,390,38,30,4,'#3b4550'),plant(1040,514,.9),
  R(0,560,1280,160,V(0,560,0,720,'#8a7a5a','#5c5038')),R(0,556,1280,6,INK),R(0,0,1280,720,O(640,320,840,'#fff6dc18','#00000000','#2a200c78'))
]);}
// Departures hall.
export function terminal(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#dfe9ee','#b8c8d0')),RR(0,60,1280,250,0,V(0,60,0,310,'#8fcbe6','#dff0f4'),line()),plane(860,220,.95),D('M0 280 H1280 V310 H0Z',{fill:'#9fae9f'}),...[160,400,640,880,1120].map(x=>R(x,60,10,250,'#5b6a72')),R(0,54,1280,12,'#5b6a72'),R(0,304,1280,12,'#5b6a72'),
  RR(60,86,330,170,6,'#121a20',line()),T('DEPARTURES',225,114,20,'#ffb03a'),...['SOMEWHERE     ON TIME','ELSEWHERE     DELAYED','NOWHERE       BOARDING','BACK HOME     LOL'].map((t,i)=>T(t,78,144+i*28,16,i===2?'#7fe3a0':'#ffe9a4',{align:'left',font:'mono',maxWidth:300})),
  // Check-in desks
  ...[0,1,2].flatMap(i=>[RR(470+i*270,372,220,40,6,'#ffb03a',line()),T(['CHECK-IN','BAG DROP','COMPLAINTS'][i],580+i*270,399,20,'#26343b'),RR(480+i*270,440,200,120,6,V(0,440,0,560,'#f4f7f8','#b8c8d0'),line()),RR(540+i*270,424,60,40,4,'#26343b',line(INK,2))]),
  R(420,340,8,220,'#5b6a72'),R(60,340,8,220,'#5b6a72'),D('M64 350 C180 390 300 390 424 350',{fill:'none',stroke:'#c23b33',strokeWidth:9}),...[110,190,270,350].flatMap(x=>chair(x-20,452)),
  R(0,560,1280,160,V(0,560,0,720,'#c9d3d8','#8b9aa3')),R(0,556,1280,6,INK),D('M200 564 L120 720 M520 564 L490 720 M840 564 L880 720 M1160 564 L1270 720',{fill:'none',stroke:'#a9b7be',strokeWidth:3}),R(0,0,1280,720,O(640,320,840,'#ffffff18','#00000000','#14202870'))
]);}
// Customs hall: two lanes and one table.
export function customs(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#cfd8dc','#9fb0b8')),...[0,1,2,3,4].map(i=>R(i*320,0,6,560,'#8b9aa3')),
  RR(90,60,440,120,8,'#2f9a50',line()),T('NOTHING TO DECLARE',310,118,36,'#ffffff',{maxWidth:410}),T('(are you sure?)',310,154,22,'#dff5e4'),RR(750,60,440,120,8,'#c23b33',line()),T('GOODS TO DECLARE',970,118,36,'#ffffff',{maxWidth:410}),T('(thank you for being honest)',970,154,22,'#ffe3df',{maxWidth:400}),
  ...[310,970].map(x=>RR(x-120,214,240,346,8,'#5b6a72',line())),...[310,970].map((x,i)=>RR(x-100,234,200,326,4,i?'#e6c9c5':'#c9e6d1')),
  RR(560,210,160,120,6,'#f4f0e4',line()),T('WE CAN',640,250,22,'#26343b'),T('SMELL IT',640,278,22,'#a3241d'),T('- Biscuit, K-9',640,308,14,'#5b6a72'),
  RR(560,356,160,90,6,'#26343b',line()),D('M574 420 L600 380 L624 410 L650 372 L706 420',{fill:'none',stroke:'#7fe3a0',strokeWidth:4}),
  R(0,560,1280,160,V(0,560,0,720,'#a9b7be','#6f808a')),R(0,556,1280,6,INK),D('M310 566 L250 720 M970 566 L1030 720',{fill:'none',stroke:'#ffffff66',strokeWidth:14}),R(0,0,1280,720,O(640,320,840,'#ffffff14','#00000000','#101a2078'))
]);}
// Baggage reclaim.
export function carousel(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#b9c6cc','#8697a0')),RR(420,50,440,90,8,'#121a20',line()),T('BAGGAGE RECLAIM  4',640,92,30,'#ffb03a',{maxWidth:410}),T('Last bag: unlikely',640,124,20,'#ffe9a4'),
  RR(60,80,260,180,6,'#f4f0e4',line()),T('LOST BAGGAGE',190,120,24,'#26343b'),T('Please take',190,156,20,'#5b6a72'),T('a number',190,182,20,'#5b6a72'),T('Now serving: 3',190,230,22,'#a3241d'),RR(960,80,260,180,6,'#1d4f86',line()),T('MANY BAGS',1090,140,28,'#ffffff'),T('LOOK ALIKE',1090,176,28,'#ffffff'),T('So do many crimes.',1090,216,16,'#dfe9ee'),
  RR(180,330,920,60,30,'#5b6a72',line()),D('M200 334 H1080 V300 H200Z',{fill:'#3b4550'}),...[0,1,2,3,4,5,6].map(i=>R(210+i*126,300,118,40,'#26343b',line('#121a20',2))),
  RR(100,470,1080,96,48,'#8b9aa3',line()),RR(120,480,1040,60,30,'#26343b'),...Array.from({length:14},(_,i)=>D(`M${150+i*72} 484 l24 52`,{fill:'none',stroke:'#4a5b66',strokeWidth:5})),
  R(0,570,1280,150,V(0,570,0,720,'#9fb0b8','#5f707a')),R(0,566,1280,6,INK),R(0,0,1280,720,O(640,320,840,'#ffffff12','#00000000','#101a2080'))
]);}
// Aeroplane cabin, economy.
export function cabin(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#eef2f4','#c3ced4')),P([[0,0],[1280,0],[1280,120],[0,120]],'#dfe6e9',line('#a9b7be',3)),...[0,1,2,3].map(i=>RR(20+i*316,50,292,84,16,'#f7fafb',line('#a9b7be',3))),...[0,1,2,3].map(i=>RR(140+i*316,120,50,10,4,'#8b9aa3')),
  ...[0,1,2,3,4,5].flatMap(i=>[RR(70+i*200,190,96,130,40,'#ffffff',line('#a9b7be',4)),RR(84+i*200,204,68,102,30,V(0,204,0,306,'#5fb4e0','#dff0f4'),line('#8b9aa3',3)),E(118+i*200,280,26,9,'#ffffff')]),
  R(0,344,1280,14,'#a9b7be'),...[0,1,2,3,4].flatMap(i=>[RR(40+i*250,380,190,300,30,V(0,380,0,680,'#3f6fa8','#274a74'),line()),RR(66+i*250,392,138,60,16,'#ffb03a',line(INK,2)),RR(74+i*250,500,122,70,6,'#dfe6e9',line(INK,2))]),
  R(0,680,1280,40,'#5b6a72'),R(0,0,1280,720,O(640,320,840,'#ffffff14','#00000000','#14202878'))
]);}
// The handoff: warehouse at night, one lamp.
export function warehouse(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#26303a','#161d24')),...Array.from({length:14},(_,i)=>R(i*96,0,5,560,'#1b242c')),
  ...[[40,360,180],[60,190,150],[1030,340,210],[1070,170,150],[260,420,130]].flatMap(([x,y,w])=>[RR(x,y,w,560-y>200&&y<200?160:Math.min(200,560-y),4,'#6b5236',line()),D(`M${x} ${y+30} H${x+w} M${x+w*.5} ${y} V${y+Math.min(140,556-y)}`,{fill:'none',stroke:'#4a3824',strokeWidth:6})]),T('GRAVY',130,480,30,'#d9b98a',{opacity:.7}),T('FRAGILE',1135,460,28,'#d9b98a',{opacity:.7}),
  RR(440,140,400,420,4,'#3b4854',line()),...[0,1,2,3,4,5,6,7].map(i=>R(444,150+i*50,392,5,'#2b3640')),T('DOCK 9',640,190,36,'#8b9aa3'),
  R(638,0,4,70,INK),P([[590,104],[690,104],[664,66],[616,66]],'#8a2a22',line()),P([[596,106],[684,106],[980,640],[300,640]],'#ffe9a422'),C(640,108,18,'#fff3c4'),C(640,108,90,O(640,108,90,'#ffe9a488','#ffe9a400')),
  R(0,560,1280,160,V(0,560,0,720,'#2b343c','#12181d')),R(0,556,1280,6,'#0c1014'),E(640,636,340,40,'#ffe9a41c'),R(0,0,1280,720,O(640,340,760,'#00000000','#00000000','#040608c8'))
]);}
export function title(episode){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#ffcf6a','#ff9d4a','#e8643c')),...[[120,120],[420,80],[940,130],[1160,70]].map(([x,y],i)=>G([E(0,0,90,22,'#ffffffaa'),E(-30,-14,44,24,'#ffffffaa'),E(30,-12,50,26,'#ffffffaa')],{transform:{x,y},anim:{type:'shine',speed:.05,amplitude:30,phase:i/4}})),
  G([plane(0,0,1.1)],{transform:{x:900,y:200,rotate:-10},anim:{type:'float',speed:.2,amplitude:7}}),D('M120 330 C300 380 520 330 700 252',{fill:'none',stroke:'#ffffffcc',strokeWidth:6}),
  T('CARRY ON',645,470,158,'#5c2414',{maxWidth:1120}),T('CARRY ON',638,462,158,'#fffaf0',{maxWidth:1120}),R(300,496,680,6,'#26343b'),T(episode.toUpperCase(),640,546,30,'#26343b',{maxWidth:1000}),
  ...[0,1].map(i=>G([RR(-46,-60,92,76,8,['#2f7fc0','#c23b33'][i],line()),D('M-16 -60 V-76 H16 V-60',{fill:'none',stroke:INK,strokeWidth:6})],{transform:{x:150+i*980,y:640}}))
]);}
export function card(rows,{bg=['#b9a67e','#5c5038'],paper='#fffaf0',w=720,h=430}={}){let y=(720-h)/2-20;return art(1280,720,[R(0,0,1280,720,V(0,0,0,720,...bg)),RR(640-w/2,340-h/2,w,h,8,paper,line('#1b2229',6)),...rows.map(([t,size,color='#26343b'])=>{y+=size*1.45;return T(t,640,Math.round(y),size,color,{maxWidth:w-60})}),R(0,0,1280,720,O(640,340,820,'#00000000','#00000000','#1a1208a8'))]);}

// ---- props ----
export const suitcase=(color='#2f7fc0',tag='')=>art(130,128,[D('M46 22 V6 H84 V22',{fill:'none',stroke:'#3b4550',strokeWidth:8}),RR(6,20,118,96,10,color,line()),D('M34 22 V114 M96 22 V114',{fill:'none',stroke:'#00000044',strokeWidth:7}),C(28,120,7,INK),C(102,120,7,INK),...(tag?[RR(38,54,54,28,3,'#fffaf0',line(INK,2)),T(tag,65,73,13,'#a3241d',{maxWidth:48})]:[])]);
export const parcel=()=>fx([RR(-44,-30,88,62,4,'#c9a06a',line()),R(-8,-30,16,62,'#e6cf9a'),T('THE',-26,-6,10,'#5c4022'),T('PACKAGE',0,16,15,'#5c4022',{maxWidth:80})]);
export const gnome=()=>art(70,120,[D('M35 4 L58 54 H12Z',{fill:'#c23b33',...line()}),C(35,62,17,'#eebd96',line()),D('M18 66 C18 104 52 104 52 66 C44 78 26 78 18 66Z',{fill:'#ffffff',...line()}),D('M12 116 C10 84 60 84 58 116Z',{fill:'#2f7fc0',...line()}),C(29,60,2.5,INK),C(41,60,2.5,INK)]);
export const dog=()=>fx([D('M52 8 C78 -4 74 -34 66 -44',{fill:'none',stroke:'#b9803c',strokeWidth:13,anim:{type:'sway',speed:1.4,amplitude:8}}),E(4,8,60,30,'#c98f4a',line()),...[-34,-16,24,42].map(x=>RR(x-7,26,15,36,5,'#b9803c',line())),RR(-26,-20,52,46,6,'#2f7fc0',line()),T('K-9',0,8,16,'#ffffff'),C(-62,-26,29,'#c98f4a',line()),D('M-84 -44 C-104 -40 -104 -8 -92 -4 C-82 -10 -80 -30 -76 -40Z M-46 -50 C-28 -52 -26 -22 -34 -14 C-44 -18 -46 -34 -50 -42Z',{fill:'#8a5a2a',...line()}),C(-70,-32,4,INK),C(-52,-32,4,INK),E(-64,-18,9,6,INK),D('M-64 -12 q-8 9 -14 3 M-64 -12 q8 9 14 3',{fill:'none',stroke:INK,strokeWidth:3})]);
export const sandwich=()=>fx([P([[-34,8],[0,-24],[34,8]],'#f0dfb8',line()),D('M-32 4 H32',{fill:'none',stroke:'#d98f8a',strokeWidth:7}),D('M-34 12 H34',{fill:'none',stroke:'#4fa35c',strokeWidth:5})]);
export const form=()=>fx([RR(-26,-36,52,70,2,'#fffaf0',line()),D('M-18 -24H18 M-18 -12H12 M-18 0H18 M-18 12H6',{fill:'none',stroke:'#8b9aa3',strokeWidth:4}),R(4,18,16,10,'#c23b33')]);
export const passport=()=>fx([RR(-20,-28,40,56,4,'#7a2430',line()),C(0,-6,11,'none',{stroke:'#e8b63f',strokeWidth:3}),R(-11,14,22,4,'#e8b63f')]);
export const table=()=>fx([RR(-260,-96,520,22,5,'#dfe6e9',line()),R(-236,-74,14,78,'#8b9aa3',line()),R(222,-74,14,78,'#8b9aa3',line())]); // front table: x 640, y 704, z 800
export const desk=()=>fx([RR(-300,-150,600,26,6,'#8a5a3a',line()),R(-280,-124,560,128,V(0,-124,0,4,'#a87448','#6b4426'),line()),RR(-60,-100,120,60,4,'#f4f0e4',line(INK,2)),T('LINDA',0,-62,26,'#26343b')]);
export const badge=()=>fx([RR(-18,-24,36,48,4,'#26343b',line()),D('M0 -16 L5 -5 L16 -4 L8 4 L10 15 L0 9 L-10 15 L-8 4 L-16 -4 L-5 -5Z',{fill:'#e8b63f',...line(INK,2)})]);
export const phone=()=>fx([RR(-17,-34,34,66,6,'#1f2b34',line()),R(-13,-26,26,46,'#8fe0ff')]);
