// FOG HARBOR BLUES: a private investigator in a port town where it is always raining.
// Everything is black, white and grey except the amber: lamps, brass and lit windows.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;

export const cast={
  i:{name:'Inez Vale',emotion:'deadpan',rig:rig('079_petite_academic')},
  o:{name:'Odessa Bell',emotion:'neutral',rig:rig('1223_broad_dresses')},
  d:{name:'Desmond Crail',emotion:'neutral',rig:rig('1788_average_vintage60s')},
  v:{name:'Vivian Marlowe',emotion:'confident',rig:rig('1532_broad_retrofuturist')},
  p:{name:'Pip Lowry',emotion:'shy',rig:rig('1586_tall_studio_artist')}
};
export const show=defineShow({slug:'fog-harbor-blues',title:'FOG HARBOR BLUES',cast,accent:'#f2b441'});
export const poster={synopsis:'A private investigator is hired to find out who has been sounding a dead man\'s foghorn, and why, last night, they stopped one blast short.',genres:['Mystery','Crime','Drama'],at:47,x:640,tagline:'Three means somebody is home.'};

const AMBER='#f2b441',GLOW='#ffd57a';
const shade=(a='#000000b8')=>R(0,0,1280,720,O(640,320,820,'#00000000','#00000000',a));
const rain=(n,x0,y0,w,h,c='#ffffff38')=>Array.from({length:Math.ceil(n/25)},(_,k)=>D(Array.from({length:25},(_,j)=>{const i=k*25+j,x=x0+(i*397)%w,y=y0+(i*251)%h;return `M${x} ${y} L${x-7} ${y+22}`}).join(' '),{fill:'none',stroke:c,strokeWidth:2}));
const glow=(x,y,r)=>E(x,y,r,r,O(x,y,r,'#ffd57a70','#ffd57a22','#ffd57a00'));
const lampPost=(x,top,base=600)=>[R(x-6,top,12,base-top,'#0e1013'),glow(x,top,100),P([[x-24,top+6],[x+24,top+6],[x+16,top-30],[x-16,top-30]],GLOW,line()),P([[x-28,top-28],[x+28,top-28],[x,top-48]],'#0e1013')];
// A venetian blind in a window frame, with the night behind it.
const blind=(x,y,w,h)=>[RR(x-14,y-14,w+28,h+28,6,'#17191d',line()),R(x,y,w,h,V(x,y,x,y+h,'#c9ced6','#7d848f')),
  ...Array.from({length:Math.floor(h/30)},(_,i)=>R(x,y+i*30+12,w,15,'#2b2f36')),R(x+w*.3,y,4,h,'#17191d'),R(x+w*.7,y,4,h,'#17191d')];
const skyline=(y)=>[[0,90,130],[120,150,80],[210,70,120],[900,110,90],[1000,60,140],[1150,130,130]].flatMap(([x,h,w],i)=>[R(x,y-h,w,h,i%2?'#23262c':'#1a1d22'),...[0,1].map(k=>R(x+18+k*34+(i*7)%20,y-h+24+(k*29)%40,11,15,(i+k)%3?'#4a4f58':AMBER))]);

// The noir grade laid over the cast, optionally with blind shadows falling across the room.
export const grade=(blinds=false)=>fx([R(-640,-360,1280,720,'#4a505a48'),
  ...(blinds?Array.from({length:7},(_,k)=>P([[-640,-300+k*74],[640,-420+k*74],[640,-392+k*74],[-640,-272+k*74]],'#05060824')):[]),
  R(-640,-360,1280,720,O(0,-40,800,'#00000000','#00000000','#000000a8'))]);

export function office(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#6b7079','#34373e')),...Array.from({length:10},(_,i)=>R(i*140+70,0,3,480,'#ffffff12')),
  R(0,480,1280,120,'#2a2d33',line()),R(0,600,1280,120,'#1b1d21'),R(0,596,1280,6,INK),
  ...blind(90,100,330,290),
  // Door with reversed lettering on frosted glass
  RR(970,80,240,520,6,'#1f2126',line()),RR(992,104,196,230,4,'#aeb4bd',line()),T('I. VALE',1090,190,40,'#2b2f36',{maxWidth:170}),T('INQUIRIES',1090,232,24,'#2b2f36',{maxWidth:170}),C(1002,400,11,'#c9a35a',line(INK,2)),
  // Filing cabinets and a framed chart
  ...[0,1].flatMap(i=>[RR(760+i*96,310,90,290,5,'#4a4f57',line()),...[0,1,2].map(k=>G([R(776+i*96,340+k*86,58,12,'#c5cad1'),R(788+i*96,366+k*86,34,6,'#17191d')]))]),
  RR(530,110,230,160,6,'#d9d6ce',line('#17191d',9)),D('M548 230 C590 180 610 240 650 190 C690 150 700 210 742 160',{fill:'none',stroke:'#55595f',strokeWidth:4}),C(690,190,7,'#2b2f36'),T('THE HARBOR',645,140,18,'#2b2f36',{maxWidth:200}),
  // Hanging lamp
  R(637,0,6,58,'#0e1013'),glow(640,96,150),P([[600,92],[680,92],[662,56],[618,56]],'#1f2126',line()),E(640,94,38,9,GLOW),
  shade()
]);}
export function harbor(){return art(1280,720,[
  R(0,0,1280,440,V(0,0,0,440,'#0d0f13','#5a606b')),C(1010,130,56,'#e8e9ea'),E(1010,130,150,150,O(1010,130,150,'#ffffff40','#ffffff12','#ffffff00')),
  ...skyline(430),
  R(0,430,1280,290,V(0,430,0,720,'#3b4049','#0e1013')),...Array.from({length:40},(_,i)=>R((i*211)%1220,448+(i*37)%240,30+(i%4)*14,3,i%7?'#aab0ba40':'#f2b44170')),
  // Pier and horn house
  R(330,500,700,30,'#15171b',line()),...[360,480,600,720,840,960].map(x=>R(x,528,20,100,'#0b0c0f')),
  RR(640,350,190,152,4,'#2b2f36',line()),P([[622,354],[735,290],[848,354]],'#111317',line()),RR(668,400,50,62,3,AMBER,line()),glow(693,430,70),RR(750,404,54,98,3,'#111317',line()),
  // The big brass horn
  R(800,318,14,40,'#8a6a2c'),P([[786,322],[786,304],[900,262],[900,362]],AMBER,line()),E(900,312,18,50,'#6d531f',line()),
  ...lampPost(420,360,500),
  E(300,500,420,46,'#c9ced622',{anim:{type:'float',speed:.09,amplitude:14}}),E(950,590,500,54,'#c9ced61c',{anim:{type:'float',speed:.07,amplitude:18,phase:.4}}),
  ...rain(100,20,0,1240,690),shade()
]);}
// Out on Pier 9, close to the horn house. The door and padlock are props where needed.
export function pier(){return art(1280,720,[
  R(0,0,1280,470,V(0,0,0,470,'#0d0f13','#59606a')),...skyline(430),
  R(0,430,1280,162,V(0,430,0,590,'#3b4049','#1a1d22')),...Array.from({length:24},(_,i)=>R((i*211)%1220,444+(i*29)%100,36,3,i%6?'#aab0ba40':'#f2b44170')),
  // Horn house on the right
  RR(900,170,340,430,4,'#3a3e46',line()),...Array.from({length:10},(_,i)=>R(902,200+i*40,336,3,'#00000045')),P([[876,178],[1070,70],[1264,178]],'#14161a',line()),
  RR(940,250,100,110,3,AMBER,line()),D('M990 250 V360 M940 305 H1040',{fill:'none',stroke:'#3a2c10',strokeWidth:6}),glow(990,305,120),
  RR(1090,300,110,300,3,'#17191d',line()),C(1108,450,9,'#c9ced6'),
  R(868,120,16,70,'#8a6a2c'),P([[876,140],[876,112],[760,56],[760,196]],AMBER,line()),E(760,126,24,70,'#6d531f',line()),
  // Rail, planks and a lamp
  R(0,500,900,14,'#111317'),...Array.from({length:8},(_,i)=>R(i*124+20,505,12,95,'#111317')),
  R(0,590,1280,130,'#23262c'),R(0,586,1280,6,INK),...Array.from({length:14},(_,i)=>R(i*100+30,592,3,128,'#00000060')),
  ...lampPost(120,200,600),
  E(400,560,460,40,'#c9ced61c',{anim:{type:'float',speed:.08,amplitude:14}}),
  ...rain(125,20,0,1240,690),shade()
]);}
// Crail's: keys on every wall.
export function shop(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#7a7d80','#3d4044')),
  RR(70,90,560,320,8,'#2b2e33',line()),...Array.from({length:24},(_,i)=>{const x=108+(i%8)*68,y=126+Math.floor(i/8)*92;const c=i===13?AMBER:'#c5cad1';return G([C(x,y+14,9,'none',{stroke:c,strokeWidth:4}),R(x-3,y+22,6,32,c),R(x+2,y+42,9,5,c)])}),
  RR(700,100,300,140,6,'#17191d',line()),T('CRAIL',850,160,52,'#e8e9ea',{maxWidth:260}),T('LOCKS AND KEYS',850,208,24,AMBER,{maxWidth:270}),
  RR(1040,90,200,510,6,'#1f2126',line()),RR(1060,114,160,240,4,'#4a505a',line()),...rain(25,1070,124,140,200),
  R(0,600,1280,120,'#22252a'),R(0,596,1280,6,INK),
  glow(850,330,160),shade()
]);}
// The Pearl Room: curtain, microphone, one spotlight.
export function club(){return art(1280,720,[
  R(0,0,1280,720,'#2a2d34'),...Array.from({length:13},(_,i)=>R(i*102,0,58,600,V(i*102,0,i*102+58,0,'#24262c','#62666f','#24262c'))),
  P([[180,0],[300,0],[520,600],[60,600]],'#ffffff14'),E(290,600,240,34,'#ffffff1c'),
  RR(440,54,400,104,52,'#111317',line(AMBER,6)),T('THE PEARL ROOM',640,120,38,AMBER,{maxWidth:350}),
  R(236,300,8,290,'#0e1013'),E(240,592,46,10,'#0e1013'),RR(220,252,40,62,20,'#c9ced6',line()),D('M224 270 H256 M224 284 H256 M224 298 H256',{fill:'none',stroke:'#55595f',strokeWidth:3}),
  ...[1040,1180].flatMap(x=>[E(x,500,58,14,'#d9d6ce',line()),R(x-4,500,8,100,'#111317'),glow(x,470,48),E(x,476,8,13,GLOW)]),
  R(0,600,1280,120,'#17191d'),R(0,596,1280,6,INK),shade()
]);}
export function coatRoom(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#55595f','#2b2e33')),R(80,130,1120,12,'#111317'),
  ...Array.from({length:11},(_,i)=>{const x=130+i*102,c=['#1a1c20','#6d727b','#33363d','#9298a1'][i%4];return G([D(`M${x} 140 V164`,{fill:'none',stroke:'#c5cad1',strokeWidth:4}),P([[x-22,164],[x+22,164],[x+44,420],[x-44,420]],c,line()),RR(x-12,200,24,30,3,'#e8e4da'),T(String(10+i),x,222,16,'#17191d')])}),
  R(0,600,1280,120,'#1b1d21'),glow(640,100,180),shade()
]);}
export function title(episode){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#0b0c0f','#3b4049')),
  P([[640,210],[0,60],[0,360]],'#f2b44126'),P([[640,210],[1280,60],[1280,360]],'#f2b44126'),
  R(610,190,60,70,'#111317'),C(640,200,20,GLOW,line()),P([[596,192],[684,192],[640,150]],'#111317'),
  T('FOG HARBOR',646,396,118,'#000000',{maxWidth:1000}),T('FOG HARBOR',640,390,118,'#eceded',{maxWidth:1000}),
  R(330,420,620,6,AMBER),T('B  L  U  E  S',640,500,66,AMBER,{maxWidth:700}),T(episode.toUpperCase(),640,570,30,'#c9ced6',{maxWidth:900}),
  ...rain(100,20,0,1240,690,'#ffffff26')
]);}
export function card(rows,{paper='#e9e6dd',w=780,h=420,under=[]}={}){let y=290-h/2;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#2b2e33','#121316')),glow(640,200,420),RR(640-w/2,290-h/2,w,h,8,paper,line('#101114',6)),...under,
  ...rows.map(([t,size,color='#1d1f23'])=>{y+=size*1.55;return T(t,640,Math.round(y),size,color,{maxWidth:w-60})}),
  R(0,0,1280,720,O(640,320,800,'#00000000','#00000000','#000000b0'))
]);}
export function lockCard(){return art(1280,720,[
  R(0,0,1280,720,'#17191d'),...Array.from({length:9},(_,i)=>R(i*160-20,0,152,720,i%2?'#2b2e33':'#33363d',line())),
  RR(420,300,440,70,10,'#55595f',line()),C(450,335,12,'#c9ced6'),C(830,335,12,'#c9ced6'),
  D('M570 350 V250 C570 170 710 170 710 250 V350',{fill:'none',stroke:'#c5cad1',strokeWidth:30}),RR(530,320,220,190,26,'#f2b441',line()),C(640,395,20,'#1d1f23'),R(632,400,16,50,'#1d1f23'),
  G([RR(760,420,280,120,8,'#e9e6dd',line()),T('CONDEMNED',900,470,34,'#1d1f23',{maxWidth:250}),T('Marlowe Holdings',900,512,24,'#55595f',{maxWidth:250})],{transform:{x:0,y:0}}),
  ...rain(75,20,0,1240,690),shade()
]);}

// ---- props ----
export const desk=()=>art(600,180,[RR(14,28,572,152,6,'#2b2521',line()),RR(0,6,600,30,8,'#4a423a',line()),...[0,1].map(i=>RR(40+i*360,56,160,108,6,'#221e1b',line('#0e0c0b',3))),RR(240,70,120,34,4,'#c9a35a',line()),T('I. VALE',300,95,22,'#1d1f23',{maxWidth:100})]);
export const counter=(label)=>art(520,180,[RR(12,26,496,154,6,'#3a3d43',line()),RR(0,6,520,30,8,'#8d939c',line()),...Array.from({length:7},(_,i)=>R(44+i*68,48,6,118,'#23262b')),RR(150,72,220,44,6,'#17191d',line()),T(label,260,103,24,'#f2b441',{maxWidth:200})]);
export const phone=()=>art(100,64,[RR(10,30,80,32,8,'#111317',line()),D('M14 22 C28 4 72 4 86 22',{fill:'none',stroke:'#111317',strokeWidth:14}),C(50,46,11,'#c5cad1',line())]);
export const deskLamp=()=>fx([E(0,-60,80,80,O(0,-60,80,'#ffd57a80','#ffd57a28','#ffd57a00')),R(-4,-56,8,56,'#111317'),P([[-42,-50],[42,-50],[24,-82],[-24,-82]],'#f2b441',line()),E(0,0,30,8,'#111317',line())]);
export const ticket=()=>fx([RR(-34,-24,68,48,5,'#e9e6dd',line()),T('14',0,12,32,'#1d1f23')]);
export const logbook=()=>fx([RR(-40,-48,80,96,6,'#3b2f24',line()),R(-40,-48,13,96,'#241c15'),RR(-18,-30,50,26,3,'#f2b441',line()),T('LOG',7,-11,17,'#1d1f23')]);
export const keyProp=()=>fx([C(0,-18,13,'none',{stroke:'#f2b441',strokeWidth:7}),R(-4,-6,8,38,'#f2b441',line(INK,2)),R(4,16,12,7,'#f2b441'),R(4,27,9,6,'#f2b441')]);
