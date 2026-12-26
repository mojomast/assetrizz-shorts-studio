// GATE FOURTEEN: one airport gate, one fogged-in night. Navy glass, sodium amber, loud carpet.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;

export const cast={
  i:{name:'Imani',emotion:'neutral',rig:rig('1596_plussize_formal')},
  k:{name:'Kofi',emotion:'nervous',rig:rig('1197_petite_vintage20s')},
  a:{name:'Agnes',emotion:'warm',rig:rig('1175_average_solarpunk')},
  s:{name:'Mr. Santos',emotion:'confident',rig:rig('194_stocky_academic')},
  j:{name:'Juno',emotion:'deadpan',rig:rig('0489_athletic_loungewear')}
};
export const show=defineShow({slug:'gate-fourteen',title:'GATE FOURTEEN',cast,accent:'#ffb347'});
export const poster={synopsis:'Fog traps five strangers at an airport gate overnight: a groom with no vows, a woman who keeps not boarding, and a gate agent out of vouchers.',genres:['Dramedy','Ensemble'],at:46,x:640,tagline:'Boarding will begin shortly.'};

const shade=(a='#070a1eaa')=>R(0,0,1280,720,O(640,340,850,'#00000000','#00000000',a));
// A parked airliner (invented livery: one amber sprig), nose to the right.
const plane=(x,y,s=1)=>G([
  D('M0 40 C0 10 40 0 90 0 H330 C390 0 440 22 440 44 C440 66 400 74 340 74 H80 C30 74 0 66 0 40Z',{fill:'#c9d2e6',...line('#0b1030',4)}),
  P([[24,8],[6,-78],[46,-78],[96,4]],'#ffb347',line('#0b1030',4)),P([[180,52],[120,130],[168,130],[270,56]],'#9aa6c4',line('#0b1030',4)),
  ...Array.from({length:10},(_,i)=>C(120+i*24,30,6,'#ffe3a4')),P([[378,16],[412,26],[400,34],[372,32]],'#26345e'),
  RR(150,86,70,30,14,'#5b678c',line('#0b1030',3))],{transform:{x,y,scale:s}});
const fog=(y,o,w=520,x=200)=>E(x,y,w,34,O(x,y,w,'#c7cde6'+o,'#c7cde622','#c7cde600'));
const glass=(dawn)=>[
  R(0,60,1280,420,dawn?V(0,60,0,480,'#5a6fb0','#ffc58a'):V(0,60,0,480,'#0a1033','#2b3566')),
  ...(dawn?[C(1010,330,54,'#fff0b8')]:[]),
  R(0,400,1280,80,'#1a2148'),...Array.from({length:14},(_,i)=>C(50+i*95,424+(i%3)*14,4,i%2?'#ffb347':'#6fd6ff',{anim:{type:'pulse',speed:.2+(i%4)*.05,amplitude:1.4}}))
];
const mullions=[...[0,256,512,768,1024,1274].map(x=>R(x,60,6,420,'#3a4166')),R(0,60,1280,8,'#3a4166'),R(0,472,1280,14,'#565e86',line(INK,3))];
const carpet=[R(0,486,1280,234,V(0,486,0,720,'#2c5a68','#173440')),
  ...Array.from({length:44},(_,i)=>{const x=(i*191)%1270,y=520+(i*67)%190;return P([[x,y-9],[x+16,y],[x,y+9],[x-16,y]],['#ffb34766','#e2607a55','#6fd6ff44'][i%3])})];
const seats=(x0,n)=>Array.from({length:n},(_,i)=>{const x=x0+i*92;return G([RR(x,452,80,82,16,'#39406b',line()),RR(x,526,80,24,8,'#4d568a',line()),R(x+10,550,8,42,'#9aa6c4'),R(x+62,550,8,42,'#9aa6c4')])});
const ceiling=[R(0,0,1280,60,'#232844'),...[140,440,740,1040].map(x=>RR(x,44,120,12,6,'#ffe9b8',{anim:{type:'flicker',speed:.15}}))];
const gateSign=(x,y)=>G([RR(-78,-64,156,128,14,'#ffb347',line()),T('GATE',0,-28,26,'#231a0c'),T('14',0,44,76,'#231a0c')],{transform:{x,y}});
export function board(time,x=1040,y=146,status='DELAYED'){return [RR(x-170,y-62,340,124,10,'#090c18',line('#565e86',5)),T('LARKSPUR 214',x,y-28,24,'#ffe3a4'),T('PORT ELLERY',x,y+4,24,'#cfd8ff'),T(`${status}  ${time}`,x,y+42,28,'#ffb347',{maxWidth:320})];}

export function gate({time='12:25',dawn=false,gone=false,status}={}){return art(1280,720,[
  ...glass(dawn),...(gone?[]:[plane(400,300,1.05)]),...(dawn?[]:[fog(330,'66'),fog(400,'99',600,900),fog(270,'44',380,760)]),
  ...mullions,...ceiling,...carpet,...seats(30,3),...seats(930,3),gateSign(128,152),...board(time,1060,146,status),shade()
]);}
export function outside(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#070b24','#2b3566')),R(0,500,1280,220,'#141a38'),D('M0 600 H1280',{fill:'none',stroke:'#ffb347',strokeWidth:7}),
  plane(250,270,1.9),fog(300,'88',520,300),fog(470,'bb',700,860),fog(560,'77',500,420),
  RR(930,90,250,120,14,'#ffb347',line()),T('GATE 14',1055,166,48,'#231a0c',{maxWidth:220}),shade()
]);}
// Food court corner: the pretzel stand is shut, the vending machine is not.
export function vending(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#3b3560','#201c38')),...ceiling,...carpet,
  RR(90,170,330,400,10,'#8a5a3c',line()),P([[70,170],[440,170],[410,100],[100,100]],'#e2607a',line()),...[0,1,2,3,4,5,6,7,8].map(i=>R(112,250+i*34,286,28,'#5d5266',line(INK,2))),RR(150,192,210,44,8,'#f6e7c4'),T('PRETZELS: CLOSED',255,222,22,'#8d201a',{maxWidth:195}),
  RR(880,100,290,490,18,'#2f8f8a',line()),RR(904,128,190,350,8,'#0d1a2e',line()),
  ...Array.from({length:15},(_,i)=>RR(918+(i%3)*58,142+Math.floor(i/3)*66,44,50,8,['#ffb347','#e2607a','#8fd16a','#6fd6ff'][i%4],line(INK,2))),
  RR(1104,190,48,120,6,'#f6e7c4',line()),C(1128,215,8,'#e2607a'),RR(940,500,130,50,8,'#1b2229',line()),shade()
]);}
export function closeBg(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#10163c','#343d6e')),...Array.from({length:22},(_,i)=>C((i*263)%1280,(i*149)%620,14+(i%4)*9,['#ffb34733','#6fd6ff26','#e2607a22'][i%3])),shade()
]);}
export function jetbridge(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#5a6fb0','#e8a07a')),...ceiling,...carpet,
  RR(820,90,320,500,20,'#c9d2e6',line()),P([[860,120],[1100,120],[1050,540],[910,540]],V(0,120,0,540,'#1a2148','#565e86'),line()),
  ...[0,1,2,3].map(i=>R(930+i*4,180+i*90,100-i*8,8,'#ffe9b8')),RR(880,62,200,56,8,'#ffb347',line()),T('NOW BOARDING',980,100,24,'#231a0c',{maxWidth:185}),
  ...board('6:40',300,200,'BOARDING'),shade()
]);}
export function title(episode){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#070b24','#343d6e')),plane(330,450,1.4),fog(520,'99',700,640),fog(600,'66',520,300),
  RR(565,70,150,118,14,'#ffb347',line()),T('14',640,162,82,'#231a0c'),
  T('GATE FOURTEEN',644,306,104,'#05060f',{maxWidth:1040}),T('GATE FOURTEEN',640,300,104,'#ffe3a4',{maxWidth:1040}),R(340,336,600,5,'#ffb347'),T(episode.toUpperCase(),640,394,34,'#cfd8ff',{maxWidth:900}),shade()
]);}
// Insert card on the gate carpet. rows: [text,size,colour].
export function card(rows,{paper='#f6eed8',w=780,h=440}={}){let y=(720-h)/2-55;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#2c5a68','#173440')),
  ...Array.from({length:30},(_,i)=>{const x=(i*191)%1270,v=(i*137)%710;return P([[x,v-14],[x+24,v],[x,v+14],[x-24,v]],['#ffb34755','#e2607a44','#6fd6ff33'][i%3])}),
  RR(640-w/2,280-h/2,w,h,14,paper,line(INK,6)),R(640-w/2+3,280-h/2+3,w-6,22,'#ffb347'),
  ...rows.map(([t,size,color='#26343b'])=>{y+=size*1.55;return T(t,640,Math.round(y),size,color,{maxWidth:w-60})}),shade('#05101888')
]);}
export function bigBoard(rows){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#232844','#10142c')),RR(170,70,940,440,20,'#090c18',line('#565e86',10)),
  T('DEPARTURES',640,142,42,'#cfd8ff'),R(220,168,840,4,'#565e86'),
  ...rows.flatMap(([a,b,c,col='#ffe3a4'],n)=>{const y=232+n*82;return [...[240,420,770].map((x,m)=>RR(x-12,y-42,[160,330,300][m],58,6,'#171c33')),T(a,308,y,30,'#cfd8ff',{maxWidth:140}),T(b,573,y,30,'#cfd8ff',{maxWidth:300}),T(c,908,y,30,col,{maxWidth:280})]}),shade()
]);}

// ---- props ----
export const podium=()=>art(230,190,[P([[18,30],[212,30],[196,190],[34,190]],'#39406b',line()),RR(4,10,222,30,8,'#565e86',line()),RR(62,66,106,66,10,'#ffb347',line()),T('14',115,116,44,'#231a0c'),D('M180 10 C182 -4 196 -4 200 2',{fill:'none',stroke:'#1b2229',strokeWidth:6})]);
export const mic=()=>fx([RR(-9,-34,18,34,9,'#1b2229',line('#9aa6c4',3)),R(-4,0,8,26,'#9aa6c4',line(INK,2))]);
export const ticket=(n='1')=>fx([RR(-26,-36,52,66,5,'#fff7ea',line()),T(n,0,8,34,'#c8281e'),D('M-14 18 H14',{fill:'none',stroke:'#7b8790',strokeWidth:4})]);
export const voucher=()=>fx([RR(-40,-24,80,48,6,'#8fd16a',line()),T('$7',0,12,32,'#173440')]);
export const vowCard=()=>fx([RR(-32,-40,64,80,5,'#fffdf2',line()),D('M-20 -22 H20 M-20 -8 H12',{fill:'none',stroke:'#7b8790',strokeWidth:4}),C(0,18,8,'#e2607a')]);
export const phone=()=>fx([RR(-17,-32,34,64,8,'#1b2229',line('#9aa6c4',3)),RR(-12,-24,24,42,3,'#6fd6ff')]);
export const sandwich=()=>fx([P([[-34,20],[34,20],[0,-30]],'#f0d49a',line()),D('M-28 10 H28',{fill:'none',stroke:'#8fd16a',strokeWidth:8})]);
export const carPass=()=>fx([RR(-46,-28,92,56,8,'#1b2229',line('#ffb347',4)),T('CAR',0,4,26,'#ffb347'),T('HERON CLUB',0,20,11,'#f6e7c4',{maxWidth:84})]);
export const pass=()=>fx([RR(-44,-26,88,52,6,'#fff7ea',line()),R(-44,-26,88,14,'#ffb347'),T('GATE 9',0,14,20,'#26343b',{maxWidth:76})]);
export const roller=()=>art(96,150,[D('M30 40 V4 H66 V40',{fill:'none',stroke:'#9aa6c4',strokeWidth:8}),RR(10,36,76,100,14,'#e2607a',line()),R(26,52,8,68,'#b8405c'),R(62,52,8,68,'#b8405c'),C(24,142,8,'#1b2229'),C(72,142,8,'#1b2229')]);
export const blanket=()=>fx([RR(-54,-20,108,48,22,'#8fd16a',line()),D('M-34 -18 V26 M0 -18 V26 M34 -18 V26',{fill:'none',stroke:'#5b9a3c',strokeWidth:7})]);
