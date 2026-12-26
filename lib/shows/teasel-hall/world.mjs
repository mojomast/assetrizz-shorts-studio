// TEASEL HALL: a country house with one spoon left. Upstairs and downstairs each hide it from the other.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;

export const cast={
  h:{name:'Lady Teasel',emotion:'confident',rig:rig('0572_petite_formal')},
  c:{name:'Cecily',emotion:'neutral',rig:rig('0725_petite_formal')},
  p:{name:'Pardew',emotion:'deadpan',rig:rig('0676_average_formal')},
  b:{name:'Mrs. Bunce',emotion:'warm',rig:rig('0222_plussize_cottagecore')},
  a:{name:'Alfie',emotion:'nervous',rig:rig('0331_petite_cottagecore')},
  g:{name:'Mr. Gorringe',emotion:'confident',rig:rig('1150_tall_tailored')}
};
export const show=defineShow({slug:'teasel-hall',title:'TEASEL HALL',cast,accent:'#e0b45a'});
export const poster={synopsis:'A rich guest expects dinner off the family silver. There is one spoon left, and upstairs and downstairs are each hiding that from the other.',genres:['Comedy','Period Drama'],at:52,x:640,tagline:'Upstairs must not know.'};

const GOLD='#e0b45a',CREAM='#f3e7c9',OX='#6e2430',BOTTLE='#24493c',WOOD='#5a3522',DEEP='#2a1710';
const shade=(a='#14060488')=>R(0,0,1280,720,O(640,320,860,'#00000000','#00000000',a));
const glow=(x,y,r,c='#ffcf70')=>E(x,y,r,r,O(x,y,r,c+'55',c+'1c',c+'00'));
const flame=(x,y,s=1)=>G([D('M0 -26 C10 -10 12 4 0 8 C-12 4 -10 -10 0 -26Z',{fill:'#ffd36a'}),E(0,0,4,6,'#fff6d8')],{transform:{x,y,scale:s},anim:{type:'flicker',speed:.7}});
const bucketAt=(x,y)=>[P([[x-30,y-52],[x+30,y-52],[x+22,y],[x-22,y]],'#8d9aa0',line()),E(x,y-52,30,7,'#3f5a70',line(INK,2)),D(`M${x-30} ${y-52} C${x-28} ${y-88} ${x+28} ${y-88} ${x+30} ${y-52}`,{fill:'none',stroke:'#59656b',strokeWidth:4})];
// A pale patch and a nail where a painting used to hang.
const gone=(x,y,w,h)=>[R(x,y,w,h,'#b9787a'),R(x+6,y+6,w-12,h-12,'#c28486'),C(x+w/2,y-12,5,'#2a1710'),D(`M${x+10} ${y+4} L${x+w/2} ${y-12} L${x+w-10} ${y+4}`,{fill:'none',stroke:'#2a1710',strokeWidth:2})];

// Upstairs: the drawing room.
export function drawing(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#8a3a44','#5a1c28')),
  ...Array.from({length:16},(_,i)=>R(i*84+20,0,26,520,'#ffffff0d')),
  R(0,0,1280,34,CREAM,line()),R(0,34,1280,10,GOLD),
  ...gone(90,130,190,230),...gone(980,150,210,160),
  // Fireplace with one portrait left above it
  RR(500,134,280,176,10,GOLD,line()),R(516,150,248,144,'#2f3b30'),E(640,202,30,37,'#d9a98a',line(INK,2)),P([[594,294],[614,240],[666,240],[686,294]],'#1f2a44'),D('M620 214 C630 224 650 224 660 214',{fill:'none',stroke:'#4a2a1a',strokeWidth:6}),
  R(470,320,340,28,CREAM,line()),R(494,348,292,240,'#d9c9a6',line()),RR(550,400,180,188,60,DEEP,line()),
  C(512,300,16,CREAM,line(INK,2)),R(760,276,8,44,GOLD),flame(764,272),glow(764,280,90),
  // Window
  RR(330,110,120,300,60,'#b9cfd8',line(WOOD,10)),D('M390 112 V408 M334 240 H446',{fill:'none',stroke:WOOD,strokeWidth:6}),
  P([[306,96],[352,96],[336,430],[300,430]],BOTTLE,line()),P([[428,96],[474,96],[480,430],[444,430]],BOTTLE,line()),
  R(0,520,1280,70,'#d9c9a6',line()),R(0,590,1280,130,'#3b2016'),R(0,586,1280,6,INK),E(640,660,520,70,OX),E(640,660,440,52,'none',{stroke:GOLD,strokeWidth:5}),
  ...bucketAt(535,320),E(535,200,4,8,'#bfe0f0',{anim:{type:'float',speed:1.2,amplitude:14}}),shade()
]);}
// Downstairs: the kitchen, with its bell board.
export function kitchen(){const bells=['DRAWING RM','DINING RM','HER LADYSHIP','EAST WING'];return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#d8c7a0','#a98f66')),
  ...Array.from({length:10},(_,i)=>R(0,i*46+300,1280,3,'#7a5c3a33')),...Array.from({length:22},(_,i)=>R(i*62+(i%2)*10,300,3,230,'#7a5c3a22')),
  R(0,0,1280,40,WOOD,line()),
  // Bell board
  RR(60,80,460,150,8,BOTTLE,line(WOOD,8)),...bells.flatMap((n,i)=>{const x=120+i*113;return [D(`M${x-26} 150 C${x-24} 100 ${x+24} 100 ${x+26} 150Z`,{fill:GOLD,...line()}),C(x,156,7,GOLD,line(INK,2)),RR(x-52,180,104,30,4,CREAM),T(n,x,201,14,DEEP,{maxWidth:96})]}),
  // Copper pans
  R(600,90,330,10,DEEP),...[0,1,2,3].flatMap(i=>{const x=640+i*84,r=36-i*5;return [D(`M${x} 100 V${140}`,{fill:'none',stroke:DEEP,strokeWidth:6}),C(x,140+r,r,'#c4703c',line()),C(x-r/3,140+r-r/3,r/4,'#f0b080')]}),
  // Range
  RR(980,250,260,340,8,'#33383b',line()),R(960,240,300,26,'#1c2022',line()),RR(1010,330,90,80,8,'#1c2022',line()),RR(1122,330,90,80,8,'#1c2022',line()),RR(1022,450,176,90,10,'#ff8a3a',{...line(),anim:{type:'flicker',speed:.5}}),...[0,1,2,3,4].map(i=>R(1040+i*34,450,8,90,'#1c2022')),R(1060,40,70,200,'#2a2f32',line()),glow(1110,500,150,'#ff9a40'),
  R(0,590,1280,130,'#7b4b36'),...Array.from({length:14},(_,i)=>R(i*96,590,4,130,'#4a2a1e66')),R(0,586,1280,6,INK),shade()
]);}
// The back stairs, rising from left to right.
export function stairs(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#5d6b5a','#35402f')),
  ...Array.from({length:12},(_,i)=>R(i*118+30,0,4,720,'#00000022')),
  ...Array.from({length:11},(_,i)=>{const x=80+i*112,y=700-i*24;return G([R(x,y,116,720-y,'#7b5436',line()),R(x-6,y,128,12,'#a67448',line(INK,2))])}),
  D('M60 500 L1280 232',{fill:'none',stroke:'#2a1710',strokeWidth:14}),
  R(120,120,10,70,GOLD),flame(125,112),glow(125,120,150),
  RR(930,60,240,70,8,CREAM,line()),T('TO DINING ROOM',1050,104,24,DEEP,{maxWidth:220}),shade('#08100899')
]);}
// The dining room, seen from the near side of the table.
export function dining(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#2f5a4a','#17332a')),
  ...Array.from({length:12},(_,i)=>R(i*112+30,0,40,470,'#ffffff0a')),
  R(0,0,1280,30,GOLD,line()),
  ...[150,1130].flatMap(x=>[RR(x-70,110,140,190,8,'#3d6a58'),RR(x-62,118,124,174,6,'#477865'),C(x,96,5,DEEP)]),
  RR(300,80,130,330,65,'#141c33',line(GOLD,8)),RR(850,80,130,330,65,'#141c33',line(GOLD,8)),C(895,160,22,'#f6edd0'),
  ...[365,915].map(x=>D(`M${x} 84 V406`,{fill:'none',stroke:GOLD,strokeWidth:5})),
  // Chandelier with most of its candles missing
  D('M640 0 V70 M540 96 C560 132 720 132 740 96',{fill:'none',stroke:GOLD,strokeWidth:8}),R(636,60,8,80,GOLD),R(536,66,8,32,CREAM),flame(540,62),glow(540,80,120),
  R(0,470,1280,130,WOOD,line()),R(0,600,1280,120,'#2a1710'),...bucketAt(60,600),shade()
]);}
// The front of the house.
export function front(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#3a3a5c','#d8946a')),C(1080,150,48,'#ffe7b0'),
  ...[150,300,940,1090].map(x=>R(x,150,40,90,'#7a4030',line())),
  R(190,230,900,330,V(0,230,0,560,'#b9815a','#8d5a40'),line()),P([[160,230],[250,160],[1030,160],[1120,230]],'#3d3448',line()),
  P([[500,230],[640,90],[780,230]],'#c9946a',line()),C(640,180,26,CREAM,line()),
  ...Array.from({length:14},(_,i)=>{const x=230+(i%7)*128,y=270+Math.floor(i/7)*130;return (i===10)?null:RR(x,y,54,86,4,i===2||i===8?'#ffd98a':'#2a2f48',line(CREAM,5))}).filter(Boolean),
  RR(604,430,72,130,30,DEEP,line(CREAM,6)),
  P([[880,168],[960,166],[950,226],[900,230]],'#6f8a94',line()),
  R(0,560,1280,160,'#56603a'),R(0,556,1280,6,INK),P([[590,560],[690,560],[860,720],[420,720]],'#b7a283'),
  RR(1030,430,180,90,6,CREAM,line()),T('ROOF FUND',1120,466,24,OX,{maxWidth:160}),T('£0  0s  4d',1120,500,24,DEEP,{maxWidth:160}),R(1114,520,12,60,WOOD),shade()
]);}
const crest=(x,y,s=1)=>G([D('M-60 -60 H60 V0 C60 44 30 66 0 78 C-30 66 -60 44 -60 0Z',{fill:BOTTLE,stroke:GOLD,strokeWidth:8}),E(0,-22,17,24,GOLD),R(-5,-4,10,58,GOLD),D('M-22 -48 L-10 -34 M22 -48 L10 -34 M0 -60 V-46',{fill:'none',stroke:GOLD,strokeWidth:5})],{transform:{x,y,scale:s}});
export function title(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#5a1c28','#2a0c14')),RR(110,70,1060,580,12,'none',{stroke:GOLD,strokeWidth:8}),RR(130,90,1020,540,8,'none',{stroke:GOLD,strokeWidth:3}),
  crest(640,200,1.1),T('TEASEL HALL',640,400,124,CREAM,{maxWidth:900}),R(390,438,500,4,GOLD),T('ONE SPOON',640,500,40,GOLD,{maxWidth:800}),T('PART THE FIRST',640,558,24,CREAM,{maxWidth:600}),shade()
]);}
// Full-frame insert for telegrams, ledgers and notes. rows: [text, size, color].
export function card(rows,{paper=CREAM,w=780,h=450}={}){let y=(720-h)/2-70;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#5a3522','#24120b')),RR(640-w/2,290-h/2,w,h,8,paper,line('#2a1710',6)),
  ...rows.map(([t,size,color=DEEP])=>{y+=size*1.5;return T(t,640,Math.round(y),size,color,{maxWidth:w-60})}),
  R(0,0,1280,720,O(640,340,840,'#00000000','#00000000','#10060ab0'))
]);}
// The drawer that once held the service: thirty-six moulded places, one spoon.
export function canteen(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#5a3522','#24120b')),
  RR(150,60,980,450,14,'#7a4a2c',line()),RR(176,86,928,398,8,OX,line()),
  ...Array.from({length:36},(_,i)=>{const x=222+(i%12)*76,y=110+Math.floor(i/12)*124;return i===17?G([E(x,y+22,17,23,'#dfe5ea',line()),RR(x-5,y+42,10,62,5,'#cfd6dc',line(INK,2)),E(x-5,y+16,5,8,'#ffffff')]):G([E(x,y+22,17,23,'#4a121c'),RR(x-5,y+42,10,62,5,'#4a121c')])}),
  shade()
]);}

// ---- props ----
export const longTable=()=>art(1180,210,[R(30,40,1120,170,CREAM,line()),...Array.from({length:9},(_,i)=>D(`M${90+i*130} 60 C${110+i*130} 120 ${80+i*130} 160 ${100+i*130} 208`,{fill:'none',stroke:'#d8c9a4',strokeWidth:7})),RR(8,14,1164,36,8,'#fff6df',line())]);
export const workTable=()=>art(760,180,[R(40,30,26,150,WOOD,line()),R(694,30,26,150,WOOD,line()),R(66,60,628,50,'#8a5a36',line()),RR(0,6,760,34,6,'#c69562',line())]);
export const spoon=()=>fx([E(0,-20,11,15,'#e8edf1',line()),RR(-4,-6,8,36,4,'#cfd6dc',line(INK,2)),E(-3,-25,3,5,'#ffffff')]);
export const bowl=()=>art(96,44,[E(48,40,26,5,'#00000033'),D('M6 12 C10 46 86 46 90 12Z',{fill:'#f4f1ea',...line()}),E(48,12,42,9,'#b8862f',line())]);
export const tureen=()=>art(150,100,[D('M20 44 C22 100 128 100 130 44Z',{fill:'#e8edf1',...line()}),D('M28 44 C36 8 114 8 122 44Z',{fill:'#d5dce2',...line()}),C(75,16,10,GOLD,line(INK,2)),D('M20 52 C-4 48 2 72 26 74 M130 52 C154 48 148 72 124 74',{fill:'none',stroke:INK,strokeWidth:6})]);
export const candle=()=>art(70,150,[E(35,140,30,9,GOLD,line()),R(31,80,8,58,GOLD,line(INK,2)),E(35,80,18,6,GOLD,line(INK,2)),R(29,36,12,44,CREAM,line(INK,2)),flame(35,28)]);
export const tray=()=>fx([E(0,6,54,14,'#cfd6dc',line()),RR(-22,-18,44,24,3,CREAM,line(INK,2)),D('M-14 -12 H14 M-14 -4 H8',{fill:'none',stroke:'#7b6a55',strokeWidth:3})]);
export const accounts=()=>fx([RR(-34,-44,68,88,5,BOTTLE,line()),R(-34,-44,11,88,'#163026'),R(-12,-26,36,22,CREAM),T('£',6,-9,18,DEEP)]);
export const pot=()=>art(130,110,[RR(16,30,98,76,14,'#c4703c',line()),R(8,22,114,14,'#a85a2c',line(INK,2)),D('M34 14 C28 4 44 2 38 -8 M70 14 C62 4 80 2 72 -8',{fill:'none',stroke:'#ffffffaa',strokeWidth:5})]);
export const pawnTicket=()=>fx([RR(-30,-20,60,40,4,'#e8d38a',line()),D('M-20 -8 H20 M-20 4 H10',{fill:'none',stroke:'#7b5a20',strokeWidth:4})]);
export const note=()=>fx([RR(-34,-26,68,52,3,'#fffaf0',line()),D('M-24 -12 H24 M-24 0 H24 M-24 12 H4',{fill:'none',stroke:'#7b6a55',strokeWidth:3})]);
export const bellRing=()=>fx([D('M-34 -10 C-48 4 -48 20 -38 32 M34 -10 C48 4 48 20 38 32',{fill:'none',stroke:'#fff2b0',strokeWidth:7,anim:{type:'pulse',speed:1.5,amplitude:2}})]);
