// THE NIGHT MUSEUM: after closing, the exhibits explain their own times, and remember who used to mop round them.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

export const cast={
  t:{name:'Teo',emotion:'neutral',rig:rig('1564_petite_vintage80s')},
  g:{name:'Grandpa Rafi',emotion:'neutral',rig:rig('1117_tall_culinary')},
  s:{name:'Sten',emotion:'confident',rig:rig('1986_petite_fantasy')},
  i:{name:'Ida',emotion:'warm',rig:rig('1515_stocky_steampunk')},
  v:{name:'Vera',emotion:'warm',rig:rig('1700_slim_retrofuturist')}
};
export const show=defineShow({slug:'night-museum',title:'THE NIGHT MUSEUM',cast,accent:'#e9b44c'});
export const poster={synopsis:'A boy and his grandfather follow Grandma\'s clues through a museum after closing, where the exhibits explain their own times and remember her.',genres:['Family','Adventure','History'],at:74,x:376,tagline:'Some things are kept after closing.'};

const BRASS='#e9b44c',CREAM='#f4e8cc',NAVY='#14233b';
const shade=(a='#050a18a8')=>R(0,0,1280,720,O(640,330,860,'#00000000','#00000000',a));
const stars=(n,x0,y0,w,h,c='#ffffffbb')=>{const at=Array.from({length:n},(_,i)=>[x0+(i*433)%w,y0+(i*277)%h]);
  return G(Array.from({length:Math.ceil(n/20)},(_,i)=>D(dots(at.slice(i*20,i*20+20),3),{fill:c})));};
// Parquet floor and brass skirting shared by every gallery.
const floor=(a='#6b4330',b='#59372a')=>[R(0,590,1280,130,a),...Array.from({length:17},(_,i)=>P([[i*80,590],[i*80+40,590],[i*80-10,720],[i*80-60,720]],b)),R(0,582,1280,10,BRASS,line(INK,2))];
const plate=(x,y,w,a,b)=>[RR(x-w/2,y,w,b?76:50,6,BRASS,line()),T(a,x,y+33,26,NAVY,{maxWidth:w-24}),...(b?[T(b,x,y+63,19,NAVY,{maxWidth:w-24})]:[])];
const column=x=>G([R(x-32,90,64,500,V(x-32,0,x+32,0,'#e8dcc0','#a9998a'),line()),...[-16,0,16].map(d=>R(x+d-2,110,4,460,'#8d7f72')),RR(x-48,64,96,30,4,'#e8dcc0',line()),RR(x-46,566,92,26,4,'#c9bba3',line())]);

export function facade(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#0b1530','#31476e')),stars(70,0,0,1280,240),C(1110,110,48,'#fdf1c4'),C(1132,98,44,'#132040'),
  P([[190,190],[640,40],[1090,190]],'#d8ccb2',line()),P([[290,176],[640,66],[990,176]],'#b7a892'),T('CITY MUSEUM',640,160,44,NAVY),
  R(210,190,860,40,'#e8dcc0',line()),R(230,230,820,380,'#3a3550',line()),
  ...[280,424,568,712,856,1000].map(x=>G([R(x-28,230,56,380,V(x-28,0,x+28,0,'#e8dcc0','#a9998a'),line()),RR(x-38,224,76,22,3,'#e8dcc0',line())])),
  RR(596,370,88,240,40,'#1b2229',line(BRASS,6)),
  RR(452,262,376,76,6,'#8c2f39',line()),T('OLD WING CLOSES MONDAY',640,310,25,CREAM,{maxWidth:350}),
  C(352,420,22,'#ffd98a',{anim:{type:'pulse',speed:.3,amplitude:1.5}}),C(928,420,22,'#ffd98a',{anim:{type:'pulse',speed:.2,amplitude:1.5}}),
  ...[0,1,2].map(i=>R(190-i*30,610+i*24,900+i*60,26,['#cbbda4','#b3a58f','#9c8f7d'][i],line())),R(0,680,1280,40,'#1c2740'),shade()
]);}
export function hall(){return art(1280,720,[
  R(0,0,1280,590,V(0,0,0,590,'#1d3150','#3c5474')),
  ...[250,640,1030].map(x=>D(`M${x-130} 590 V250 C${x-130} 90 ${x+130} 90 ${x+130} 250 V590Z`,{fill:'#111d33',stroke:BRASS,strokeWidth:7})),
  stars(24,150,150,200,150),T('VIKINGS',250,250,34,BRASS),T('FLIGHT',640,250,34,BRASS),T('SPACE',1030,250,34,BRASS),
  column(68),column(445),column(835),column(1212),...floor('#8b8a93','#6f6e7a'),shade()
]);}
// The Viking Age gallery: a painted fjord, a long shallow ship and shields.
export function norse(){return art(1280,720,[
  R(0,0,1280,590,'#213b4a'),RR(60,60,1160,430,16,V(0,60,0,490,'#345f78','#a9c4c0'),line(BRASS,10)),
  P([[65,360],[260,170],[430,340],[620,150],[860,350],[1040,200],[1215,330],[1215,400],[65,400]],'#516d78'),P([[560,206],[620,150],[682,206],[650,196],[622,214],[598,194]],'#eef4f2'),
  R(65,390,1150,96,'#2f5d70'),...[0,1,2,3,4,5].map(i=>R(90+i*190,420+(i%2)*26,90,5,'#cfe6e2aa')),
  R(636,120,10,290,'#4a2f22'),...[0,1,2,3,4,5].map(i=>R(520+i*40,140,40,190,i%2?'#f4e8cc':'#a8383a',line(INK,2))),
  D('M300 370 C320 450 420 470 640 470 C860 470 960 450 980 370 C900 402 780 410 640 410 C500 410 380 402 300 370Z',{fill:'#7a4a2e',...line()}),
  D('M300 372 C270 340 270 300 300 292 C330 286 334 322 310 318',{fill:'none',stroke:'#7a4a2e',strokeWidth:16}),D('M980 372 C1014 340 1006 300 980 310',{fill:'none',stroke:'#7a4a2e',strokeWidth:16}),
  ...[0,1,2,3,4,5,6,7].map(i=>G([C(390+i*72,420,27,['#a8383a','#e9b44c','#2e5f8a','#f4e8cc'][i%4],line()),C(390+i*72,420,8,'#8d949a',line(INK,2))])),
  ...plate(1140,420,210,'VIKING AGE','about 800 to 1050'),...floor(),shade()
]);}
// Early flight: an open-cockpit biplane hung under a painted sky.
export function flight(){return art(1280,720,[
  R(0,0,1280,590,V(0,0,0,590,'#31557a','#d69a6b')),...[[150,150],[560,90],[1090,210]].map(([x,y])=>G([E(x,y,90,30,'#ffffff55'),E(x+50,y-20,56,32,'#ffffff55')])),
  D('M300 0 L360 170 M900 0 L840 170',{fill:'none',stroke:INK,strokeWidth:3}),
  RR(250,160,700,34,16,'#e9b44c',line()),D('M330 194 V286 M460 194 V286 M740 194 V286 M870 194 V286 M460 194 L330 286 M740 194 L870 286',{fill:'none',stroke:'#6b4a35',strokeWidth:7}),
  D('M330 262 C420 226 700 226 1010 254 L1060 200 L1084 206 L1072 292 C800 330 440 340 330 300Z',{fill:'#b4453c',...line()}),
  RR(270,280,660,34,16,'#e9b44c',line()),C(300,276,44,'#8d949a',line()),E(286,276,12,110,'#6b4a35',line()),
  C(520,338,32,'#2b2f36',line()),C(520,338,12,'#c9d3d8'),C(680,338,32,'#2b2f36',line()),C(680,338,12,'#c9d3d8'),
  ...plate(1170,420,200,'EARLY FLIGHT','first flight: 1903'),...floor('#7a5238','#66432f'),shade()
]);}
// The Space Age: a dome of stars, the Moon, a rocket and a fat old television.
export function space({tv=true}={}){return art(1280,720,[
  R(0,0,1280,590,V(0,0,0,590,'#0a0f28','#2c2a5a')),stars(120,0,0,1280,520),
  C(230,170,110,'#dcdde4',line()),C(190,140,26,'#b9bbc6'),C(262,200,34,'#b9bbc6'),C(268,120,14,'#b9bbc6'),
  D('M1090 70 C1150 140 1150 300 1140 440 H1040 C1030 300 1030 140 1090 70Z',{fill:'#eef1f4',...line()}),C(1090,220,28,'#7fc8e8',line(BRASS,6)),P([[1040,360],[990,480],[1044,450]],'#c8443c',line()),P([[1140,360],[1190,480],[1136,450]],'#c8443c',line()),P([[1062,440],[1118,440],[1090,520]],'#ffb347',{anim:{type:'flicker',speed:.5}}),
  ...(tv?[RR(520,350,240,180,30,'#8a5a3c',line()),RR(540,368,160,132,30,'#b9d6d0',line()),C(730,400,14,CREAM,line(INK,2)),C(730,450,14,CREAM,line(INK,2)),E(590,468,110,14,'#7d8794'),C(640,420,11,'#ffffff'),R(630,430,20,30,'#ffffff'),R(550,530,14,56,'#6b4a35'),R(716,530,14,56,'#6b4a35')]:[]),
  ...plate(730,250,230,'THE SPACE AGE','1957 onward'),...floor('#4a4a6a','#3c3c58'),shade()
]);}
// The Egypt room, saved for next time. The lid is a separate prop.
export function egypt(){return art(1280,720,[
  R(0,0,1280,590,V(0,0,0,590,'#3a2a20','#8a6134')),...Array.from({length:14},(_,i)=>R(i*96+30,60,44,60,'#e9b44c33',line('#2a1c12',2))),
  column(190),column(1090),RR(520,170,240,420,110,'#1b120c',line(BRASS,8)),
  ...plate(950,420,210,'ANCIENT EGYPT','please do not knock'),...floor('#8d7350','#776043'),shade('#120804c0')
]);}
export const lid=()=>fx([D('M-106 200 V-90 C-106 -240 106 -240 106 -90 V200Z',{fill:'#d9a63c',...line()}),E(0,-100,50,62,'#c98a5a',line()),...[-1,1].map(k=>P([[k*44,-150],[k*92,-110],[k*88,0],[k*50,-20]],'#22408a',line())),E(-18,-108,10,5,INK),E(18,-108,10,5,INK),D('M-14 -70 C0 -62 6 -62 14 -70',{fill:'none',stroke:INK,strokeWidth:4}),...[0,1,2,3,4].map(i=>R(-92,30+i*34,184,13,i%2?'#22408a':'#8c2f39'))]);
export function title(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#0b1530','#27406a')),stars(90,0,0,1280,720),
  D('M250 620 V300 C250 -10 1030 -10 1030 300 V620',{fill:'none',stroke:BRASS,strokeWidth:12}),
  C(640,168,42,'#fdf1c4'),C(660,156,38,'#1a2c50'),T('THE',640,270,44,CREAM),T('NIGHT MUSEUM',640,390,110,BRASS,{maxWidth:720}),R(390,420,500,5,CREAM),T("GRANDMA'S ROUNDS",640,490,36,CREAM),T('after closing',640,550,26,'#9fc4d8')
]);}
export function card(rows,{paper=CREAM,w=800,h=450}={}){let y=(720-h)/2-72;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#20344f','#0d172b')),RR(640-w/2,290-h/2,w,h,10,paper,line('#1b2229',6)),RR(660-w/2,310-h/2,w-40,h-40,6,'none',{stroke:'#b9925a',strokeWidth:3}),
  ...rows.map(([t,size,color='#3b2c20'])=>{y+=size*1.55;return t?T(t,640,Math.round(y),size,color,{maxWidth:w-80}):null}).filter(Boolean),
  R(0,0,1280,720,O(640,340,860,'#00000000','#00000000','#050a18a0'))
]);}
// Props
export const letter=()=>fx([RR(-30,-38,60,74,4,'#fffdf2',line()),D('M-20 -24 H20 M-20 -10 H20 M-20 4 H12 M-20 18 H18',{fill:'none',stroke:'#3a6ea5',strokeWidth:3})]);
export const torch=()=>fx([P([[10,-12],[150,-66],[150,62],[10,8]],'#fff3b038'),RR(-30,-12,44,22,6,'#c8443c',line()),RR(6,-17,16,32,4,'#c9d3d8',line())]);
export const comb=()=>fx([RR(-40,-22,80,22,9,'#efe0bc',line()),...Array.from({length:9},(_,i)=>R(-36+i*8.5,0,4,24,'#efe0bc',line(INK,1))),...[-24,0,24].map(x=>C(x,-11,4,'#8a6237'))]);
export const goggles=()=>fx([D('M-44 0 C-20 -14 20 -14 44 0',{fill:'none',stroke:'#6b4a35',strokeWidth:9}),C(-18,4,17,'#9fd0e0',line(BRASS,6)),C(18,4,17,'#9fd0e0',line(BRASS,6))]);
export const tin=()=>fx([RR(-46,-24,92,54,8,'#3f8a80',line()),RR(-50,-34,100,20,6,'#56a89c',line()),C(0,4,11,BRASS,line(INK,2))]);
