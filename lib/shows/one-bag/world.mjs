// ONE BAG: a travel show with a strict luggage rule and a presenter who cannot pack.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

const perryHead='0512_athletic_formal';
export const cast={
  p:{name:'Perry',emotion:'confident',rig:rig('1058_slim_formal')},
  pc:{name:'Perry',emotion:'warm',rig:rig('0542_broad_outdoor','1058_slim_formal')},
  b:{name:'Bettina',emotion:'deadpan',rig:rig('1726_average_outdoor')},
  h:{name:'Mrs. Hodge',emotion:'warm',rig:rig('1424_petite_cottagecore')},
  a:{name:'Anselm',emotion:'neutral',rig:rig('1022_broad_knitwear')},
  j:{name:'Juno',emotion:'exhausted',rig:rig('1999_average_coats')}
};
export const show=defineShow({slug:'one-bag',title:'ONE BAG',cast,accent:'#ffb52e'});
export const poster={synopsis:'A travel presenter brings one bag to a mountain town, and everything in it except a coat.',genres:['Comedy','Travel'],at:40,x:640,tagline:'Pack light. Pack wrong.'};

const CREAM='#fff3d6',BRICK='#c4472f',MARI='#ffb52e',SPRUCE='#2f6b57',GLACIER='#9ed8e6';
const flakes=(n,o=0)=>G([D(dots(Array.from({length:n},(_,i)=>[(i*397+o)%1280,(i*211+o*3)%600]),3),{fill:'#ffffffcc'})],{anim:{type:'snow',speed:.35}});
const peak=(x,y,w,h,fill)=>[P([[x-w/2,y],[x,y-h],[x+w/2,y]],fill,line()),P([[x-w*.14,y-h*.72],[x,y-h],[x+w*.14,y-h*.72],[x+w*.06,y-h*.66],[x,y-h*.74],[x-w*.07,y-h*.65]],'#f4fbff')];
const house=(x,y,w,h,wall,roof)=>[R(x,y-h,w,h,wall,line()),P([[x-16,y-h],[x+w/2,y-h-h*.55],[x+w+16,y-h]],roof,line()),RR(x+w*.14,y-h*.72,w*.24,h*.3,3,'#ffe39a',line()),RR(x+w*.62,y-h*.72,w*.24,h*.3,3,'#ffe39a',line()),R(x+w*.4,y-h*.36,w*.2,h*.36,'#6b3f2a',line())];
const flags=(x0,x1,y,sag)=>[D(`M${x0} ${y} Q${(x0+x1)/2} ${y+sag*2} ${x1} ${y}`,{fill:'none',stroke:INK,strokeWidth:3}),...Array.from({length:12},(_,i)=>{const t=(i+.5)/12,x=x0+(x1-x0)*t,yy=y+4*sag*t*(1-t);return P([[x-14,yy],[x+14,yy],[x,yy+30]],[BRICK,MARI,SPRUCE,CREAM][i%4],line(INK,2))})];

// The cable car landing above the town.
export function landing(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,600,'#4fa7cf','#d8f1f4')),...peak(220,520,620,400,'#6f8fae'),...peak(860,500,760,440,'#5c7b9c'),...peak(1190,540,420,260,'#7f9dba'),
  D('M0 90 L1280 170',{fill:'none',stroke:INK,strokeWidth:5}),
  D('M1050 155 V215',{fill:'none',stroke:INK,strokeWidth:8}),RR(975,212,150,116,26,BRICK,line()),RR(992,232,52,42,6,GLACIER,line()),RR(1056,232,52,42,6,GLACIER,line()),T('No. 1 OF 1',1050,308,18,CREAM),
  R(0,540,1280,180,'#eef7fb'),D('M0 540 C220 505 420 565 640 540 C860 515 1060 570 1280 530',{fill:'none',stroke:INK,strokeWidth:4}),
  R(92,300,14,270,'#6b3f2a',line()),RR(20,250,290,110,10,CREAM,line()),T('KETTLE NOTCH',165,296,32,BRICK,{maxWidth:260}),T('ELEV. 2,900 m',165,330,22,SPRUCE),T('MIND THE TOWN',165,352,14,INK),
  flakes(30),flakes(30,517)
]);}
// The one street, which is all uphill.
export function street(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,600,'#6cbcd8','#e6f5ee')),...peak(700,420,900,390,'#6f8fae'),
  P([[0,330],[1280,150],[1280,720],[0,720]],'#3f7d66',line()),
  ...house(40,470,190,150,MARI,BRICK),...house(300,440,160,130,CREAM,SPRUCE),...house(530,410,200,160,BRICK,'#38435c'),...house(800,380,160,130,GLACIER,BRICK),...house(1030,350,190,150,CREAM,'#8a3a5c'),
  ...flags(0,660,150,30),...flags(660,1280,120,34),
  P([[0,580],[1280,500],[1280,720],[0,720]],'#b7aa98',line()),...Array.from({length:30},(_,i)=>E((i*187)%1280,600+(i*53)%110,26,10,'#a3968a')),
  flakes(24,40)
]);}
// Mrs. Hodge's front room: a stove, and a shelf of things guests left.
export function inn(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#a9643f','#6e3b2a')),...Array.from({length:12},(_,i)=>R(i*112+40,0,6,600,'#00000022')),R(0,0,1280,56,'#4a2a1e',line()),
  R(0,600,1280,120,'#8a5a3c'),R(0,596,1280,6,INK),E(640,660,420,50,BRICK),E(640,660,320,34,MARI),
  RR(70,130,260,210,10,CREAM,line('#4a2a1e',10)),R(80,140,240,190,V(0,140,0,330,'#6cbcd8','#e6f5ee')),...peak(200,330,230,150,'#6f8fae'),D('M200 140 V330 M80 235 H320',{fill:'none',stroke:'#4a2a1e',strokeWidth:6}),
  R(420,218,420,16,'#4a2a1e',line()),RR(440,104,380,40,8,CREAM,line()),T('GIVE ONE. TAKE ONE.',630,132,26,BRICK,{maxWidth:360}),
  E(470,208,34,10,MARI,line()),R(456,176,28,30,MARI,line()),RR(530,170,56,48,8,SPRUCE,line()),C(650,190,28,GLACIER,line()),P([[715,218],[735,158],[755,218]],BRICK,line()),RR(785,188,40,30,4,CREAM,line()),
  // Stove
  R(1062,56,34,330,'#2b2f38',line()),RR(990,370,180,200,22,'#3a404c',line()),RR(975,354,210,28,8,'#2b2f38',line()),RR(1030,430,100,80,14,'#ff8a2a',{...line(),anim:{type:'flicker',speed:.7}}),D('M1055 430 V510 M1080 430 V510 M1105 430 V510',{fill:'none',stroke:INK,strokeWidth:6}),R(1002,570,18,30,INK),R(1140,570,18,30,INK),
  R(0,0,1280,720,O(900,420,760,'#ffb52e22','#00000000','#1a0c0890'))
]);}
// The cheese ledge.
export function ledge(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,600,'#5fb0d4','#f2e7c9')),...peak(1000,560,640,360,'#7f9dba'),...peak(260,580,560,280,'#6f8fae'),
  P([[0,0],[330,0],[290,160],[350,300],[280,450],[330,600],[0,600]],'#7a6a63',line()),
  ...[190,330,470].flatMap(y=>[R(40,y,330,16,'#4a2a1e',line()),...[0,1,2].map(i=>G([RR(62+i*100,y-52,80,52,16,MARI,line()),C(86+i*100,y-30,7,'#c98512'),C(118+i*100,y-18,5,'#c98512')]))]),
  RR(380,210,250,70,8,CREAM,line()),T('CLIFF CHEESE',505,242,26,BRICK,{maxWidth:230}),T('6 years. Do not rush it.',505,268,16,INK,{maxWidth:230}),
  P([[0,580],[1280,580],[1280,720],[0,720]],'#8b7b70',line()),...Array.from({length:14},(_,i)=>R(i*96+10,596+(i%3)*36,60,5,'#6e605a'))
]);}
// The Knuckle, before and after sunrise.
export function summit(dawn=false){return art(1280,720,[
  R(0,0,1280,720,dawn?V(0,0,0,560,'#6a5aa8','#ffc46b'):V(0,0,0,600,'#0e1640','#3b4f86')),
  ...(dawn?[E(640,430,330,330,O(640,430,330,'#fff6c8ff','#ffd36a80','#ffd36a00')),C(640,430,96,'#fff2b0',{anim:{type:'pulse',speed:.2,amplitude:1}})]
    :[G([D(dots(Array.from({length:30},(_,i)=>[(i*433)%1280,(i*277)%330]),2),{fill:'#ffffffcc'})]),C(1090,110,42,CREAM)]),
  ...peak(150,580,520,250,dawn?'#8b6a9a':'#27346a'),...peak(1140,590,560,280,dawn?'#7a5c90':'#1f2b5c'),...peak(560,600,420,150,dawn?'#a9789a':'#2c3a70'),
  P([[0,590],[260,560],[640,580],[1000,556],[1280,590],[1280,720],[0,720]],dawn?'#fbe6d6':'#9fb4d8',line()),
  D('M70 590 V420',{fill:'none',stroke:'#4a2a1e',strokeWidth:10}),P([[74,422],[170,444],[74,470]],BRICK,line()),
  ...(dawn?[]:[flakes(30,11),flakes(30,613),flakes(30,941)])
]);}
// Postcard title card.
export function title(){return art(1280,720,[
  R(0,0,1280,720,SPRUCE),RR(130,70,1020,590,24,CREAM,line(INK,8)),R(160,100,960,530,V(0,100,0,630,'#6cbcd8','#ffd98a')),
  C(960,220,72,'#fff2b0'),...peak(380,630,480,290,'#6f8fae'),...peak(880,630,540,330,'#5c7b9c'),
  T('ONE BAG',646,276,160,INK,{maxWidth:760}),T('ONE BAG',638,268,160,BRICK,{maxWidth:760}),
  RR(340,314,600,62,14,MARI,line()),T('GREETINGS FROM KETTLE NOTCH',640,356,30,INK,{maxWidth:570}),
  T('with Perry Quill',640,424,34,INK,{maxWidth:500})
]);}
// Looking down into the bag.
export function bagview(){return art(1280,720,[
  R(0,0,1280,720,'#e8d4ae'),...Array.from({length:9},(_,i)=>R(0,i*84+30,1280,4,'#d5bd91')),
  RR(170,70,940,440,70,BRICK,line(INK,8)),RR(210,108,860,364,44,'#5a2a22',line()),
  // snorkel
  D('M270 180 V360 C270 420 350 420 350 370',{fill:'none',stroke:MARI,strokeWidth:30}),RR(300,190,120,70,28,GLACIER,line('#1b2229',8)),T('SNORKEL',330,458,26,CREAM),
  // waffle iron
  RR(470,180,190,170,20,'#545c69',line()),...[0,1,2].flatMap(i=>[0,1,2].map(j=>RR(486+i*54,194+j*50,44,40,4,'#2b2f38'))),R(550,350,30,70,'#4a2a1e',line()),T('WAFFLE IRON',565,458,26,CREAM,{maxWidth:200}),
  // trophy
  P([[720,170],[840,170],[815,280],[745,280]],MARI,line()),R(766,280,28,50,MARI,line()),RR(730,328,100,40,6,'#4a2a1e',line()),T('2nd',780,235,34,INK),T('TROPHY',780,458,26,CREAM),
  // hanger
  D('M960 190 C990 160 1010 210 970 225 L970 245 L880 330 H1050 L970 245',{fill:'none',stroke:CREAM,strokeWidth:10}),T('HANGER',965,458,26,CREAM),
  RR(880,360,90,40,18,GLACIER,line()),T('1 SOCK',925,432,22,CREAM)
]);}
// Full-frame insert for ledgers and notes. rows: [text, size, color].
export function card(rows){let y=170;return art(1280,720,[
  R(0,0,1280,720,'#6e3b2a'),RR(260,90,760,430,14,CREAM,line(INK,6)),R(284,116,712,8,BRICK),
  ...rows.map(([t,size,color=INK])=>{y+=size*1.5;return T(t,640,Math.round(y),size,color,{maxWidth:700})})
]);}

// ---- props ----
export const bag=()=>art(150,130,[D('M46 40 C46 6 104 6 104 40',{fill:'none',stroke:'#4a2a1e',strokeWidth:11}),RR(8,34,134,94,30,BRICK,line()),R(40,34,14,94,MARI),R(96,34,14,94,MARI),RR(58,68,34,26,6,CREAM,line(INK,2)),T('1',75,89,22,INK)]);
export const snorkel=()=>fx([D('M14 -52 V16 C14 42 -18 42 -18 18',{fill:'none',stroke:MARI,strokeWidth:13}),RR(-40,-34,48,30,12,GLACIER,line(INK,4))]);
export const hanger=()=>fx([D('M0 -30 C18 -48 30 -20 4 -12 L4 -4 L-46 30 H50 L4 -4',{fill:'none',stroke:'#e9eef2',strokeWidth:8})]);
export const trophy=()=>fx([P([[-28,-52],[28,-52],[16,-4],[-16,-4]],MARI,line()),R(-6,-4,12,24,MARI,line()),RR(-24,18,48,18,4,'#4a2a1e',line()),T('2nd',0,-24,18,INK)]);
export const iron=()=>fx([RR(-44,-52,88,70,12,'#545c69',line()),...[0,1].flatMap(i=>[0,1].map(j=>RR(-32+i*36,-42+j*30,28,22,3,'#2b2f38'))),R(-7,18,14,40,'#4a2a1e',line())]);
export const mitten=()=>fx([RR(-22,-34,44,58,20,SPRUCE,line()),E(24,-6,11,18,SPRUCE),RR(-24,18,48,18,6,CREAM,line())]);
export const tie=()=>fx([P([[-10,-30],[10,-30],[6,-16],[16,30],[0,48],[-16,30],[-6,-16]],BRICK,line(INK,2))]);
export const lantern=()=>fx([E(0,10,80,80,O(0,10,80,'#ffd36a99','#ffd36a30','#ffd36a00')),D('M-18 -18 C-18 -46 18 -46 18 -18',{fill:'none',stroke:'#4a2a1e',strokeWidth:6}),RR(-22,-18,44,54,10,'#ffe39a',line()),R(-26,-24,52,10,'#4a2a1e'),R(-26,34,52,10,'#4a2a1e')]);
export const waffle=()=>fx([RR(-32,-24,64,48,8,MARI,line()),D('M-12 -22 V22 M12 -22 V22 M-30 0 H30',{fill:'none',stroke:'#b8700f',strokeWidth:5})]);
export const stove=()=>art(150,110,[RR(20,40,110,58,10,'#3a404c',line()),RR(12,30,126,18,6,'#2b2f38',line()),RR(52,58,46,30,6,'#ff8a2a',{...line(),anim:{type:'flicker',speed:.8}}),R(28,96,14,12,INK),R(108,96,14,12,INK)]);
export const umbrella=()=>art(380,330,[R(184,60,12,268,'#e9eef2',line()),D('M10 130 C30 -30 350 -30 370 130 C330 100 290 100 250 130 C220 100 160 100 130 130 C90 100 50 100 10 130Z',{fill:BRICK,...line(INK,4)}),D('M130 130 C130 40 160 14 190 12 C220 14 250 40 250 130 C220 100 160 100 130 130Z',{fill:MARI,...line(INK,3)})]);
export const goat=({tie:worn=false}={})=>art(190,170,[...[46,70,112,136].map(x=>R(x,108,13,56,'#d9cdb8',line())),E(98,100,66,38,'#f2eadb',line()),P([[36,86],[18,62],[44,76]],'#f2eadb',line()),
  P([[128,88],[140,40],[176,48],[186,80],[160,94],[146,108]],'#f2eadb',line()),D('M144 42 C136 16 122 14 118 22 M160 42 C160 14 146 8 140 12',{fill:'none',stroke:'#8a6a4a',strokeWidth:8}),E(136,54,18,8,'#d9cdb8',line()),C(160,60,5,INK),P([[166,92],[178,92],[170,116]],'#d9cdb8',line()),
  ...(worn?[P([[146,96],[160,98],[162,140],[150,152],[142,138]],BRICK,line())]:[])]);
export const cheese=()=>fx([P([[-34,18],[34,18],[34,-10],[-34,-26]],MARI,line()),C(-10,2,7,'#c98512'),C(16,6,5,'#c98512')]);
