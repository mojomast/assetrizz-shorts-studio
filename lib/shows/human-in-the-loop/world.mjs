// HUMAN IN THE LOOP: a workplace satire in which Matthew and Kyle are hired by OpenAI.
// Everyone else here is invented. Never use real people, logos or real product names.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

export const cast={
  m:{name:'Matthew',emotion:'confident',rig:rig('1616_average_hacker','0564_athletic_mechanic')},
  k:{name:'Kyle',emotion:'excited',rig:rig('0946_plussize_hacker','068_plussize_bohemian')},
  j:{name:'Juniper',emotion:'warm',rig:rig('0443_slim_academic')},
  a:{name:'Dr. Abara',emotion:'deadpan',rig:rig('1300_slim_academic')},
  w:{name:'Wen',emotion:'nervous',rig:rig('1212_athletic_hacker')},
  b:{name:'BASIL',emotion:'neutral',rig:rig('2097_stocky_robot_crt_head')}
};
export const show=defineShow({slug:'human-in-the-loop',title:'HUMAN IN THE LOOP',mode:'satire',cast,accent:'#7fe3c0'});

const plant=(x,y,s=1)=>G([D('M-30 0 H30 L22 60 H-22Z',{fill:'#f4f7f8',...line()}),D('M0 0 C-14 -50 -60 -60 -70 -110 C-24 -104 -4 -60 0 0 M0 0 C12 -60 60 -70 74 -124 C24 -112 4 -60 0 0 M0 0 C-8 -70 -4 -110 8 -150 C22 -108 12 -60 0 0',{fill:'#4fa35c',...line(INK,2)})],{transform:{x,y,scale:s}});
const monitor=(x,y,c='#7fe3c0',w=120)=>[RR(x,y,w,w*.62,5,'#1b242b',line()),RR(x+6,y+6,w-12,w*.62-12,3,'#0f2a2a'),D(`M${x+16} ${y+20} h${w*.5} M${x+16} ${y+34} h${w*.35} M${x+16} ${y+48} h${w*.55}`,{fill:'none',stroke:c,strokeWidth:4}),R(x+w/2-5,y+w*.62,10,18,'#8b9aa3')];
const lamp=x=>[R(x-1,0,3,70,INK),D(`M${x-46} 96 C${x-46} 58 ${x+46} 58 ${x+46} 96Z`,{fill:'#f4c95a',...line()}),E(x,102,120,30,O(x,102,120,'#fff3c466','#fff3c400'))];

export function lobby(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#eef1ec','#d3dbd2')),RR(60,60,480,420,4,V(0,60,0,480,'#bfe3ef','#eaf6f4'),line('#8b9a92',5)),R(296,60,8,420,'#8b9a92'),D('M60 400 C160 340 260 420 380 370 C460 340 500 380 540 360 V480 H60Z',{fill:'#8fbf98'}),
  R(600,0,680,560,V(600,0,1280,0,'#c98f5a','#a8703f')),...Array.from({length:12},(_,i)=>R(600+i*58,0,4,560,'#8a5a30')),
  RR(690,110,480,120,10,'#f7faf6',line()),T('RECEPTION',930,170,44,'#26343b'),T('Please be a human. Or say so.',930,206,20,'#4a7a66'),...lamp(760),...lamp(1080),
  RR(700,390,470,40,8,'#f7faf6',line()),R(720,430,430,130,V(0,430,0,560,'#dfe6e0','#b3beb5'),line()),...monitor(1010,318),RR(740,364,60,28,4,'#e8543f',line(INK,2)),T('RING',770,384,14,'#ffffff'),
  plant(600,500,1.3),RR(90,470,300,60,20,'#5fa38f',line()),RR(80,420,320,70,26,'#6fb8a2',line()),RR(110,530,20,30,3,'#8a5a30'),RR(350,530,20,30,3,'#8a5a30'),
  R(0,560,1280,160,V(0,560,0,720,'#c9cfc6','#8f988e')),R(0,556,1280,6,INK),R(0,0,1280,720,O(640,320,860,'#ffffff18','#00000000','#1a241c60'))
]);}
export function openplan({crooked=false}={}){const a=crooked?-4:0;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#eef1ec','#cfd8cf')),...[70,340,1010].flatMap(x=>[RR(x,60,210,190,4,V(0,60,0,250,'#bfe3ef','#eaf6f4'),line('#8b9a92',4)),R(x+101,60,6,190,'#8b9a92')]),
  RR(600,54,370,216,6,'#ffffff',line()),
  T('IS IT GOOD?',785,104,26,'#26343b'),D('M640 130 H930 M640 130 V240 M640 240 H930',{fill:'none',stroke:'#26343b',strokeWidth:4}),D('M646 232 C720 226 780 210 820 170 C850 140 890 136 924 134',{fill:'none',stroke:'#e8543f',strokeWidth:5}),T('yes?',900,164,20,'#e8543f'),
  ...lamp(300),...lamp(980),...[0,1,2,3].flatMap(i=>{const x=30+i*314;return [G([RR(-10,0,290,18,4,'#d9b98a',line()),R(6,18,12,92,'#8b9a92',line()),R(252,18,12,92,'#8b9a92',line())],{transform:{x,y:450,rotate:i%2?a:-a}}),...monitor(x+30,360,['#7fe3c0','#ffb87a','#8fc7ff','#ff9fd0'][i]),...monitor(x+158,360,['#8fc7ff','#7fe3c0','#ff9fd0','#ffb87a'][i],104)]}),
  plant(596,480,.8),R(0,560,1280,160,V(0,560,0,720,'#b7c0b6','#7d877d')),R(0,556,1280,6,INK),R(0,0,1280,720,O(640,320,860,'#ffffff14','#00000000','#1a241c60'))
].filter(Boolean));}
// Glass-walled evaluation room. BASIL usually stands behind the test desk.
export function testroom(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#d5dfe0','#a9b8ba')),...Array.from({length:9},(_,i)=>R(i*160,0,4,560,'#93a3a6')),RR(180,70,920,250,10,'#26343b',line()),RR(196,86,888,218,6,V(196,0,1084,0,'#3b5058','#5b7078','#3b5058')),P([[260,86],[380,86],[270,304],[196,304],[196,214]],'#ffffff18'),T('TOTALLY NORMAL MIRROR',640,346,18,'#4a5b60'),
  RR(40,110,110,150,5,'#f7faf6',line()),T('EVAL',95,142,24,'#26343b'),T('ROOM 4',95,168,20,'#26343b'),T('quiet please',95,204,14,'#4a7a66'),T('it is thinking',95,224,14,'#4a7a66'),
  C(1190,150,40,'#26343b',line()),C(1190,150,24,'#c8281e'),C(1190,150,60,O(1190,150,60,'#ff5a4866','#ff5a4800'),{anim:{type:'flicker',speed:.4}}),D('M1190 190 V330',{fill:'none',stroke:'#26343b',strokeWidth:8}),
  R(0,560,1280,160,V(0,560,0,720,'#9fb0b2','#66777a')),R(0,556,1280,6,INK),R(0,0,1280,720,O(640,340,840,'#ffffff18','#00000000','#10202478'))
]);}
export function canteen(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#f2ede0','#d9d0b8')),...Array.from({length:44},(_,i)=>RR((i%22)*59,300+Math.floor(i/22)*40,55,36,3,i%5===2?'#8fc7b0':'#ffffff',line('#d0c7ae',2))),
  RR(50,60,500,216,6,'#c98f5a',line()),...[0,1,2].map(i=>R(62,122+i*70,476,8,'#8a5a30')),...Array.from({length:27},(_,i)=>RR(74+(i%9)*52,[84,152,224][Math.floor(i/9)],34,38,4,['#e8543f','#f0c44c','#5eb7e6','#6fb86f','#c86ab8'][(i*7)%5],line(INK,2))),T('FREE SNACKS',300,50,24,'#8a5a30'),
  RR(620,70,420,180,8,'#26343b',line()),...[0,1,2,3,4,5].flatMap(i=>[RR(650+i*64,96,26,80,6,['#e8b63f','#c86ab8','#6fb86f','#e8543f','#5eb7e6','#f4f0e4'][i],line()),R(658+i*64,176,10,22,'#c9d3d8')]),T('KOMBUCHA (nobody asked)',830,232,20,'#f4f0e4'),
  RR(1090,70,150,490,12,'#dfe6e9',line()),R(1090,240,150,6,'#8b9aa3'),RR(1104,150,10,60,4,'#8b9aa3'),RR(1104,280,10,90,4,'#8b9aa3'),T('OAT ONLY',1172,130,18,'#4a7a66'),
  RR(40,400,1000,36,6,'#f7faf6',line()),R(60,436,960,124,V(0,436,0,560,'#6fb8a2','#4a8a76'),line()),
  R(0,560,1280,160,V(0,560,0,720,'#c9bfa6','#8a8168')),R(0,556,1280,6,INK),R(0,0,1280,720,O(640,320,860,'#ffffff18','#00000000','#2a241460'))
]);}
// Launch stage. `screen` rows are [text, size, color].
export function auditorium({screen=[['LAUNCH DAY',70,'#ffffff']]}={}){let y=140;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#1a2a2c','#0c1416')),RR(240,50,800,330,8,V(240,50,1040,380,'#1f6a5c','#2f8fa0'),line('#05090a',8)),...screen.map(([t,size,color='#ffffff'])=>{y+=size*1.2;return T(t,640,Math.round(y),size,color,{maxWidth:740})}),
  ...[140,1140].map(x=>P([[x-14,0],[x+14,0],[x+(x<640?330:-130),560],[x+(x<640?130:-330),560]],'#d5fff012')),...[0,1,2,3,4,5,6].map(i=>RR(170+i*150,10,60,24,4,'#26343b',line())),
  R(0,480,1280,240,V(0,480,0,720,'#26383a','#0c1416')),R(0,476,1280,6,'#7fe3c0'),RR(60,300,90,180,6,'#1b2a2c',line()),RR(1130,300,90,180,6,'#1b2a2c',line()),...[330,420].flatMap(q=>[C(105,q,28,'#0c1416',line()),C(1175,q,28,'#0c1416',line())]),
  R(0,0,1280,720,O(640,340,820,'#7fe3c010','#00000000','#020606c0'))
]);}
export function title(episode){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#123a36','#0a2226')),...Array.from({length:22},(_,i)=>C((i*233)%1280,(i*151)%720,3+i%3,'#7fe3c0',{opacity:.4,anim:{type:'flicker',speed:.3+(i%4)*.1,phase:i/22}})),
  D('M640 90 C800 90 850 170 850 220 C850 300 760 330 640 330 C520 330 430 300 430 220 C430 160 480 110 560 96',{fill:'none',stroke:'#7fe3c0',strokeWidth:16}),P([[552,64],[606,92],[560,130]],'#7fe3c0'),
  ...[-34,34].flatMap(x=>[C(640+x,190,17,'#f4f0e4',line('#0a2226',4)),D(`M${640+x-28} 262 C${640+x-28} 206 ${640+x+28} 206 ${640+x+28} 262Z`,{fill:'#f0c44c',...line('#0a2226',4)})]),
  T('HUMAN IN THE LOOP',644,470,104,'#04100f',{maxWidth:1140}),T('HUMAN IN THE LOOP',640,465,104,'#eafff6',{maxWidth:1140}),R(280,494,720,5,'#f0c44c'),T(episode.toUpperCase(),640,544,30,'#bfeedd',{maxWidth:1000}),T('A satire. Any resemblance to a real Tuesday is accidental.',640,664,18,'#7fb8a8')
]);}
export function card(rows,{bg=['#26484a','#0c1a1c'],paper='#f7faf6',w=720,h=430}={}){let y=(720-h)/2-20;return art(1280,720,[R(0,0,1280,720,V(0,0,0,720,...bg)),RR(640-w/2,340-h/2,w,h,14,paper,line('#1b2229',6)),...rows.map(([t,size,color='#26343b'])=>{y+=size*1.45;return T(t,640,Math.round(y),size,color,{maxWidth:w-60})}),R(0,0,1280,720,O(640,340,820,'#00000000','#00000000','#04100fb0'))]);}

// ---- props ----
export const desk=()=>fx([RR(-330,-140,660,22,6,'#d9b98a',line()),R(-300,-118,18,122,'#8b9a92',line()),R(282,-118,18,122,'#8b9a92',line())]); // front desk: x 640, y 704, z 800; top edge at y 564
export const laptop=()=>fx([RR(-52,-66,104,68,6,'#c9d3d8',line()),C(0,-34,8,'#8b9aa3'),RR(-64,0,128,9,4,'#a9b7be',line(INK,2))]);
export const level=()=>fx([RR(-90,-14,180,28,4,'#e8b63f',line()),RR(-22,-9,44,18,8,'#bff0a0',line(INK,2)),C(4,0,6,'#f7fff0',{...line(INK,2),anim:{type:'shine',speed:.3,amplitude:8}})]);
export const lunch=()=>fx([RR(-40,-22,80,40,8,'#e8543f',line()),D('M-14 -22 V-36 H14 V-22',{fill:'none',stroke:INK,strokeWidth:5}),T("KYLE'S",0,6,16,'#ffffff')]);
export const mug=(text='HUMAN')=>fx([D('M-22 -40 H20 V0 H-22Z M20 -32 C40 -34 40 -6 20 -8',{fill:'#f7faf6',...line()}),T(text,-1,-15,12,'#2f7f66',{maxWidth:36})]);
export const clipboard=()=>art(64,84,[RR(2,8,60,74,5,'#8a6237',line()),R(9,18,46,58,'#f6f2e6'),RR(20,2,24,14,4,'#b9c3c8',line(INK,2)),D('M15 32H48 M15 42H44 M15 52H48 M15 62H36',{fill:'none',stroke:'#5b6a72',strokeWidth:3})]);
export const picture=(kind='stop')=>fx([RR(-70,-56,140,112,6,'#ffffff',line()),...(kind==='stop'?[P([[-18,-44],[18,-44],[40,-22],[40,14],[18,36],[-18,36],[-40,14],[-40,-22]],'#c8281e',line()),T('STOP',0,4,24,'#ffffff')]:kind==='muffin'?[D('M-34 6 C-46 -40 46 -40 34 6Z',{fill:'#c98f4a',...line()}),D('M-28 6 H28 L20 42 H-20Z',{fill:'#e8b63f',...line()}),C(-12,-12,4,INK),C(10,-16,4,INK),C(0,-4,4,INK)]:[E(0,4,40,30,'#c98f4a',line()),C(-13,-4,4,INK),C(13,-4,4,INK),E(0,8,8,6,INK),D('M-40 -14 L-46 20 M40 -14 L46 20',{fill:'none',stroke:'#8a5a2a',strokeWidth:12})])]);
export const button=(text='DEPLOY')=>fx([RR(-70,-8,140,34,8,'#26343b',line()),E(0,-14,48,26,'#7c140e',line()),E(0,-24,48,24,'#e8281e',line()),T(text,0,17,16,'#ffffff',{maxWidth:120})]);
export const cardboardBox=()=>art(150,120,[RR(6,30,138,86,4,'#c9a06a',line()),P([[6,30],[36,8],[70,30]],'#d9b98a',line()),P([[144,30],[114,8],[80,30]],'#d9b98a',line()),T('STUFF',75,84,22,'#5c4022')]);
export const curtain=()=>fx(Array.from({length:6},(_,i)=>RR(-120+i*40,-470,42,470,10,i%2?'#1f6a5c':'#2a8070',line())));
