// Props, inserts and sets for SUB-STANDARD episodes three and four.
import {draw,art,fx} from './substandard-art.mjs';
import {goose} from './substandard-art2.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;
const vignette=(c='#050b0ea8')=>R(0,0,1280,720,O(640,340,820,'#00000000','#00000000',c));
const deskTop=(a='#263c45',b='#0f1b21')=>R(0,0,1280,720,V(0,0,0,720,a,b));
const left={align:'left'};

export const scroll=()=>fx([RR(-34,-12,68,18,8,'#e0cf9f',line()),RR(-28,2,56,300,2,'#fbf6ea',line()),...Array.from({length:14},(_,i)=>R(-20,16+i*20,i%3===2?28:40,5,'#8d989e'))]);
export const terms=()=>art(1280,720,[deskTop('#4d5f5c','#1c2828'),RR(330,-40,620,820,4,'#fbf6ea',line('#1b2229',5)),RR(306,-10,668,46,22,'#e0cf9f',line('#1b2229',5)),
  T('WISHPLUS BASIC',640,118,50,'#22407a'),R(400,140,480,4,'#a3241d'),
  T('One wish per month*',400,206,34,'#2b2a26',left),T('Cancel any time**',400,262,34,'#2b2a26',left),T('Your lamp is in good hands***',400,318,34,'#2b2a26',left),
  T('*   contains advertisements',400,392,22,'#5b6a72',left),T('**  times not included',400,426,22,'#5b6a72',left),T('*** hands not included',400,460,22,'#5b6a72',left),
  ...Array.from({length:9},(_,i)=>R(400,500+i*24,i%4===3?300:480,8,'#c9cdc8')),vignette('#0a1218c8')]);
export const ad=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#dfe3e4','#aab2b5')),E(400,612,270,26,'#7d878c'),
  RR(210,130,380,480,10,V(210,0,590,0,'#a9b1b5','#8b9599','#6f797e'),line('#3a4347',6)),...[0,1,2,3].flatMap(i=>[RR(236,156+i*112,328,96,5,'#98a2a6',line('#3a4347',4)),RR(360,190+i*112,80,16,6,'#5d676c',line('#3a4347',3)),RR(370,170+i*112,60,14,2,'#f1f1ea')]),
  T('FILING CABINETS.',660,250,54,'#2b3337',left),T('They are grey.',660,318,42,'#4a555a',left),T('They have drawers.',660,372,42,'#4a555a',left),RR(940,590,286,62,6,'#2b3337'),T('Skip in 5 seconds',1083,631,28,'#ffffff')]);
export const compass=(to='S')=>art(1280,720,[deskTop('#7a4c2e','#2c1810'),C(640,350,300,O(560,250,420,'#f3dc9c','#b98b45','#6b4a1c'),line('#1b2229',8)),C(640,350,252,O(640,350,252,'#fbf6ea','#fbf6ea','#ddd2b8'),line('#1b2229',6)),
  ...Array.from({length:24},(_,i)=>{const a=i*Math.PI/12,r=i%6?232:216;return D(`M${Math.round(640+Math.cos(a)*r)} ${Math.round(350+Math.sin(a)*r)} L${Math.round(640+Math.cos(a)*246)} ${Math.round(350+Math.sin(a)*246)}`,{fill:'none',stroke:'#2b2a26',strokeWidth:i%6?3:6})}),
  T('N',640,196,58,'#a3241d'),T('S',640,548,58,'#2b2a26'),T('E',826,370,50,'#2b2a26'),T('W',454,370,50,'#2b2a26'),
  G([P([[0,-150],[20,0],[-20,0]],'#c8281e',line()),P([[0,150],[20,0],[-20,0]],'#d9e0e2',line()),C(0,0,16,'#b98b45',line())],{transform:{x:640,y:350,rotate:to==='S'?176:0},anim:{type:'sway',speed:.7,amplitude:7}}),
  ...(to==='S'?[RR(470,632,340,56,6,'#f4efe0',line('#1b2229',4)),T('ORDERS: NORTH',640,672,34,'#a3241d')]:[RR(470,632,340,56,6,'#f4efe0',line('#1b2229',4)),T('ORDERS: NORTH',640,672,34,'#2f9a50')]),vignette('#120805c0')]);
export const phone=()=>fx([D('M-4 30 C30 90 -30 130 10 210',{fill:'none',stroke:'#20282d',strokeWidth:4}),G([D('M-9 -34 C8 -22 8 22 -9 34 L-20 28 C-24 20 -14 14 -10 14 V-14 C-14 -14 -24 -20 -20 -28Z',{fill:'#c8281e',...line(INK,2)})],{transform:{scale:1.15}})]);
export const headset=()=>fx([D('M-31 2 C-34 -48 34 -48 31 2',{fill:'none',stroke:'#1b2229',strokeWidth:6}),RR(-38,-8,13,26,5,'#2f3b42',line(INK,2)),RR(25,-8,13,26,5,'#2f3b42',line(INK,2)),D('M-32 16 C-30 34 -20 38 -10 38',{fill:'none',stroke:'#1b2229',strokeWidth:4}),C(-8,38,5,'#c8281e',line(INK,2))]);
export const smallGoose=(cap=false)=>fx(goose({cap}));
export const hatGoose=()=>fx([...goose({cap:true}),D('M176 -186 C160 -240 246 -248 244 -190',{fill:'none',stroke:'#1b2229',strokeWidth:9}),RR(166,-194,22,36,8,'#2f3b42',line())]);
export const teleNote=(l1,l2)=>art(1280,720,[deskTop('#1d3038','#0a1519'),RR(250,470,780,250,18,'#2c434c',line('#0c1518',6)),R(330,486,620,22,'#0c1518'),RR(350,70,580,430,3,'#fbf6ea',line('#1b2229',4)),...Array.from({length:10},(_,i)=>C(368,96+i*40,6,'#b9c0bd')),...Array.from({length:10},(_,i)=>C(912,96+i*40,6,'#b9c0bd')),
  T('URGENT',640,160,44,'#a3241d',{font:'mono'}),T(l1,640,262,66,'#2b2a26',{font:'mono',maxWidth:500}),T(l2,640,346,66,'#2b2a26',{font:'mono',maxWidth:500}),T('PLEASE LOOK NORMAL',640,430,28,'#5b6a72',{font:'mono'}),vignette()]);
export const sleekSub=()=>fx([G([D('M-330 6 C-330 -30 -240 -44 -120 -46 H200 C290 -44 330 -20 334 2 C330 26 290 44 200 46 H-120 C-240 44 -330 34 -330 6Z',{fill:V(0,-46,0,46,'#5c6b74','#28333a','#0f161a'),...line('#04090d',4)}),
  D('M-20 -46 L6 -110 H92 L108 -46Z',{fill:'#28333a',...line('#04090d',4)}),P([[-300,-14],[-366,-66],[-352,0],[-366,66],[-300,22]],'#1a2328',line('#04090d',4)),RR(20,-18,160,30,3,'#e9eef0'),T('INSPECTION',100,4,22,'#1b2229'),C(290,0,11,'#e9f6ff'),P([[300,-10],[620,-90],[620,90],[300,10]],'#e9f6ff22')],{anim:{type:'float',speed:.16,amplitude:4}})]);

export const board=()=>fx([RR(-30,-6,60,80,5,'#1f2b34',line()),R(-23,6,46,60,'#fbf6ea'),RR(-12,-12,24,14,4,'#d6a94a',line(INK,2)),D('M-16 20H16 M-16 32H10 M-16 44H16 M-16 56H4',{fill:'none',stroke:'#5b6a72',strokeWidth:3})]);
export const file=()=>art(1280,720,[deskTop('#4d5f5c','#1c2828'),G([D('M-430 -230 H-180 L-150 -262 H60 L90 -230 H430 V290 H-430Z',{fill:'#d9b777',...line('#1b2229',6)}),RR(-396,-196,792,456,4,'#fbf6ea',line('#1b2229',4)),
  T('TANAKA, T.',-360,-130,48,'#22407a',left),T('Department of Wishes, 30 years',-360,-94,24,'#5b6a72',left),R(-360,-76,720,4,'#a3241d'),
  ...[['Wishes granted','3.5'],['Geese, unlabelled','14'],['Submarines flooded','1'],['Mayonnaise','ongoing'],['Satisfied customers','0']].flatMap(([a,b],i)=>[T(a,-360,-24+i*56,32,'#2b2a26',left),T(b,360,-24+i*56,34,'#a3241d',{align:'right'})])],{transform:{x:640,y:350,rotate:-1.5}}),vignette('#0a1218c0')]);
export const kiosk=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#dfe9ee','#a9bcc6')),E(460,664,260,24,'#7d909a'),RR(250,70,420,580,40,V(250,0,670,0,'#f7fafb','#dfe7ea','#b8c6cc'),line('#3a4750',7)),RR(290,120,340,300,16,V(0,120,0,420,'#2f7fc0','#1d4f86'),line('#3a4750',5)),
  T('WISHKIOSK 2.0',460,190,38,'#ffffff'),RR(330,240,260,70,35,'#67d391',line('#1d4f86',4)),T('TOUCH TO WISH',460,285,28,'#0d3a26'),T('(screen may be out of order)',460,360,19,'#dfe9ee'),C(400,510,34,'#3a4750'),C(400,510,22,'#1a2328'),T('CUP HOLDER',400,574,17,'#3a4750'),RR(480,480,110,20,8,'#1a2328'),T('RECEIPT',535,530,17,'#3a4750'),
  T('Never bows.',740,270,42,'#1d4f86',left),T('Never sips.',740,344,42,'#1d4f86',left),T('Never calls you "sir".',740,418,42,'#1d4f86',{align:'left',maxWidth:500})]);

const petals=(n,r,color,w,k=0)=>D(Array.from({length:n},(_,i)=>{const a=i*2*Math.PI/n+k,b=r*(i%2?.72:1);return `M${Math.round(Math.cos(a)*r*.16)} ${Math.round(Math.sin(a)*r*.16)} L${Math.round(Math.cos(a)*b)} ${Math.round(Math.sin(a)*b)}`}).join(' '),{fill:'none',stroke:color,strokeWidth:w});
export const burst=(a,b)=>fx([C(0,0,150,O(0,0,150,a+'66',a+'00')),petals(16,130,a,7),petals(16,92,b,6,.2),...Array.from({length:16},(_,i)=>{const t=i*Math.PI/8,r=i%2?104:142;return C(Math.round(Math.cos(t)*r),Math.round(Math.sin(t)*r),6,'#fffbe0')}),C(0,0,14,'#ffffff')]);
export const embers=(a,b)=>fx([G([petals(16,130,a+'70',4),petals(16,92,b+'60',4,.2),...Array.from({length:12},(_,i)=>{const t=i*Math.PI/6+.2,r=80+(i*37)%70;return C(0,0,4,'#fff3c4',{transform:{x:Math.round(Math.cos(t)*r),y:Math.round(Math.sin(t)*r)},anim:{type:'snow',speed:.8,amplitude:60,phase:i/12}})})],{opacity:.75})]);
export const rocketTrail=()=>fx([D('M0 0 V130',{fill:'none',stroke:'#ffe9a099',strokeWidth:9}),D('M0 0 V80',{fill:'none',stroke:'#ffffff',strokeWidth:4}),C(0,0,10,'#fffbe0')]);
// The observation gallery: a long window onto the sea, seen from behind the crew's seats.
export function gallery(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#1f7088','#0f4457','#07222e')),
  ...[160,520,900].map((x,i)=>P([[x,40],[x+90,40],[x-40,470],[x-210,470]],'#bdf0f510',{anim:{type:'flicker',speed:.2,phase:i/3}})),
  D('M0 0 H1280 V720 H0Z M96 78 C70 78 60 90 60 116 V408 C60 436 72 448 98 448 H1182 C1208 448 1220 436 1220 408 V116 C1220 90 1208 78 1182 78Z',{fill:'none'}),
  R(0,0,1280,70,'#33464f'),R(0,452,1280,268,V(0,452,0,720,'#33464f','#131f25')),R(0,0,54,720,'#33464f'),R(1226,0,54,720,'#33464f'),
  RR(48,64,1184,394,34,'none',{stroke:'#b98b45',strokeWidth:18}),RR(48,64,1184,394,34,'none',{stroke:INK,strokeWidth:3}),...[424,848].map(x=>RR(x-9,66,18,390,3,'#b98b45',line())),
  R(0,20,1280,14,'#8b6b34',line(INK,2)),R(0,470,1280,8,'#1b2a31')]);}
export const glow=color=>fx([R(-700,-760,1400,900,color,{opacity:.1,anim:{type:'flicker',speed:.35}})]);

export function trap(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#26343a','#182227','#0a1013')),...[140,420,860,1120].map(x=>R(x,0,6,720,'#10191d')),
  R(0,150,1280,34,V(0,150,0,184,'#8d5c30','#4a2d17'),line()),R(960,184,44,250,V(960,0,1004,0,'#8d5c30','#4a2d17'),line()),
  RR(720,430,470,190,12,V(0,430,0,620,'#7d8a90','#4a565c','#2b353a'),line('#0c1214',6)),RR(760,404,390,36,8,'#5d6a70',line('#0c1214',5)),RR(800,480,310,80,5,'#f0e6c8',line()),T('GREASE TRAP',955,518,34,'#a3241d'),T('do not look inside again',955,546,18,'#2b2a26'),
  D('M800 440 C790 480 812 500 806 540 C802 560 824 560 822 536 C818 500 836 480 830 440Z',{fill:'#a39a4a',...line(INK,2)}),
  R(0,616,1280,104,'#141d21'),R(0,612,1280,6,'#070b0d'),E(400,640,190,22,'#2c3a3f'),
  C(560,120,430,O(560,120,430,'#d8e6c822','#d8e6c800')),vignette('#020506d0')]);}
export const puff=()=>fx(Array.from({length:14},(_,i)=>{const a=i*2.4,d=20+(i*31)%110;return C(0,0,34+(i*13)%34,i%3?'#dfe6ea':'#b9c9d2',{transform:{x:Math.round(Math.cos(a)*d),y:Math.round(Math.sin(a)*d*1.5-150)},anim:{type:'float',speed:.6+(i%3)*.2,amplitude:14,phase:i/14}})}));
export const tinyHonk=()=>fx([T('honk.',0,0,24,'#ffffff',{font:'serif'})]);
export const straightContact=()=>fx([C(0,0,60,O(0,0,60,'#ff4a3a99','#ff2a1a00')),R(-46,-7,92,14,'#ff6a55',line('#ffe0d4',3)),D('M-60 -26H-44 M-60 -26V-10 M60 -26H44 M60 -26V-10 M-60 26H-44 M-60 26V10 M60 26H44 M60 26V10',{fill:'none',stroke:'#ffb0a0',strokeWidth:4})]);
