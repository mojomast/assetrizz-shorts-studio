// THE STORM DESK: sets and props for a small regional weather desk above the river town of Wrenmouth.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

export const cast={
  a:{name:'Abena',emotion:'neutral',rig:rig('0600_tall_punk')},
  v:{name:'Verline',emotion:'deadpan',rig:rig('1470_athletic_aviation')},
  f:{name:'Farid',emotion:'neutral',rig:rig('1198_stocky_vintage20s')},
  y:{name:'Yonas',emotion:'warm',rig:rig('113_tall_workwear')},
  m:{name:'Mai',emotion:'neutral',rig:rig('0842_average_cyberpunk')},
  z:{name:'Capt. Zohra',emotion:'deadpan',rig:rig('0527_broad_vintage00s')}
};
export const show=defineShow({slug:'storm-desk',title:'THE STORM DESK',cast,accent:'#ffb347'});
export const poster={synopsis:'The forecast feed is dead, the official model says sunshine, and a young forecaster has until high tide to decide whether to wake a whole town.',genres:['Drama','Disaster','Workplace'],at:49,x:630,tagline:'Somebody has to say it first.'};

const AMBER='#ffb347',CREAM='#f4ead2',STEEL='#8fb3bf',DEEP='#0d2029';
const shade=(a='#04101690')=>R(0,0,1280,720,O(640,330,860,'#00000000','#00000000',a));
// Short slanted rain strokes, falling inside a box.
const rain=(x,y,w,h,n=60,c='#cfe6ee55')=>[0,1,2].map(k=>D(Array.from({length:n/3},(_,i)=>{const px=x+((i*97+k*41)%w),py=y+((i*61+k*89)%Math.max(20,h-60));return `M${px} ${py} L${px-6} ${py+20}`}).join(' '),{fill:'none',stroke:c,strokeWidth:2,anim:{type:'snow',speed:.9+k*.2,amplitude:34}}));
const cloud=(x,y,s,c)=>G([E(0,0,150,46,c),E(-70,14,100,36,c),E(70,-20,90,44,c),E(130,12,100,34,c)],{transform:{x,y,scale:s},anim:{type:'sway',speed:.08,amplitude:1.5}});
// Nested rings used as isobars.
const isobars=(x,y,n,step,stroke)=>Array.from({length:n},(_,i)=>E(x,y,(i+1)*step*1.35,(i+1)*step,'none',{stroke,strokeWidth:3}));

// The forecast room. Window left of centre with the storm in it, chart wall right.
export function room({morning=false,dark=false}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,dark?'#132a33':'#2f5560',dark?'#08141a':'#193540')),
  ...Array.from({length:9},(_,i)=>R(i*160+20,0,4,520,'#ffffff0d')),
  // Window
  RR(60,70,500,300,8,morning?V(0,70,0,370,'#8fd0ee','#ffd9a0'):V(0,70,0,370,'#14262f','#47606a'),line('#c9b58a',12)),
  ...(morning?[C(430,270,48,'#ffe9a4'),cloud(200,160,.6,'#ffffffcc')]:[cloud(180,135,.9,'#22353f'),cloud(420,170,1,'#2c434d'),cloud(280,230,.8,'#384f59')]),
  P([[66,364],[66,310],[180,284],[300,318],[420,292],[554,330],[554,364]],morning?'#3f6b52':'#0e1c22'),
  ...[110,150,230,330,380,470,505].map((x,i)=>R(x,318+(i%3)*12,8,8,AMBER)),
  ...(morning?[]:rain(76,82,470,276,72)),
  D('M310 70 V370 M60 220 H560',{fill:'none',stroke:'#c9b58a',strokeWidth:6}),
  RR(44,372,532,18,4,'#c9b58a',line()),
  // Synoptic chart
  RR(760,70,440,280,8,CREAM,line('#6b4a2c',10)),
  P([[776,180],[830,150],[880,176],[900,240],[860,300],[790,330],[776,330]],'#c6d3a0'),
  ...isobars(1060,210,4,28,'#35607a'),T('L',1060,226,48,'#b3362b'),
  D('M1060 210 C1000 250 940 250 880 214',{fill:'none',stroke:'#b3362b',strokeWidth:6}),P([[870,206],[896,208],[884,230]],'#b3362b'),
  T('WRENMOUTH',836,262,17,INK,{maxWidth:100}),C(838,240,6,INK),
  // Wall barometer
  C(655,150,58,'#b8863a',line()),C(655,150,45,CREAM,line(INK,2)),D('M655 150 L622 128',{fill:'none',stroke:INK,strokeWidth:5}),C(655,150,6,INK),T('STORMY',655,185,13,'#b3362b'),
  // Clock and shelf of ledgers
  ...(dark?[]:[C(655,292,36,CREAM,line()),D('M655 292 V268 M655 292 L674 300',{fill:'none',stroke:INK,strokeWidth:4})]),
  R(590,412,560,10,'#6b4a2c',line()),...Array.from({length:17},(_,i)=>RR(604+i*31,352+(i*7)%14,24,60-(i*7)%14,3,['#7d3b32','#2f5a4a','#8a6a2e','#3b4f74'][i%4],line(INK,2))),
  R(0,600,1280,120,'#20292e'),R(0,596,1280,6,INK),
  // Ceiling lamp
  ...(dark?[]:[R(718,0,4,34,INK),P([[690,60],[750,60],[736,32],[704,32]],AMBER,line()),E(720,150,230,130,O(720,90,230,'#ffd58a33','#ffd58a00'))]),
  ...(dark?[R(0,0,1280,720,'#02070a55')]:[]),shade()
]);}
// The building on the hill, seen from outside.
export function hill({morning=false}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,morning?'#6fb8e0':'#0b1a22',morning?'#ffd9a0':'#3d5a64')),
  ...(morning?[C(980,400,70,'#fff0b8')]:[cloud(250,110,1.6,'#1b2f39'),cloud(720,170,2,'#23404b'),cloud(1120,100,1.5,'#1b2f39')]),
  P([[0,560],[200,500],[520,560],[860,480],[1280,540],[1280,720],[0,720]],morning?'#4f7a62':'#122830',line()),
  // River
  D('M0 660 C300 590 520 700 800 640 C1000 600 1150 660 1280 630 V720 H0Z',{fill:morning?'#6fa8bf':'#2c4c5c',...line()}),
  ...Array.from({length:22},(_,i)=>RR(40+i*56,572+(i*37)%40,30,28,3,i%3?'#2a3b45':'#3d3040',line(INK,2))),
  ...Array.from({length:22},(_,i)=>i%2?R(50+i*56,580+(i*37)%40,8,9,AMBER):null).filter(Boolean),
  // Weather desk
  RR(380,330,360,180,6,'#d8cbb0',line()),P([[360,336],[560,252],[760,336]],'#8a3f34',line()),
  ...[410,510,610].map(x=>RR(x,372,80,62,4,morning?'#cfe8ff':AMBER,line('#6b4a2c',5))),RR(452,452,216,34,5,DEEP,line()),T('REGIONAL WEATHER DESK',560,475,16,CREAM,{maxWidth:204}),
  // Mast and anemometer
  D('M790 500 V190 M790 260 L740 500 M790 260 L840 500',{fill:'none',stroke:'#c9d3d8',strokeWidth:6}),
  G([D('M-60 0 H60 M0 -16 V16',{fill:'none',stroke:'#c9d3d8',strokeWidth:5}),C(-62,0,15,AMBER,line()),C(62,0,15,AMBER,line()),C(0,0,9,INK)],{transform:{x:790,y:186},anim:{type:'sway',speed:morning?.3:1.8,amplitude:morning?6:24}}),
  ...(morning?[]:rain(0,0,1280,640,150,'#cfe6ee44')),shade()
]);}
// Yonas's broadcast corner.
export function booth({dark=false}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#5a3440','#24141c')),
  ...Array.from({length:40},(_,i)=>RR(30+(i%10)*125,40+Math.floor(i/10)*100,110,86,6,(i+Math.floor(i/10))%2?'#6d414d':'#49283a',line('#2a161f',3))),
  RR(470,60,340,80,12,DEEP,line()),T('ON AIR',640,118,52,dark?'#5a4a44':'#ff6a4d',{maxWidth:310}),
  RR(90,190,220,130,8,CREAM,line('#6b4a2c',7)),T('VALLEY RADIO',200,246,30,'#7d3b32',{maxWidth:190}),T('96.4 FM',200,292,26,INK),
  R(0,600,1280,120,'#1a1218'),R(0,596,1280,6,INK),...(dark?[R(0,0,1280,720,'#02070a66')]:[]),shade()
]);}
// Cutler's Bridge, upriver, where Mai reads the gauge.
export function bridge({high=false}={}){const w=high?430:510;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#0a1820','#2b4650')),cloud(250,110,1.5,'#182c36'),cloud(900,140,1.8,'#20383f'),
  P([[0,330],[180,240],[420,330],[700,220],[1000,320],[1280,250],[1280,480],[0,480]],'#10252b'),
  R(0,330,1280,40,'#6d6257',line()),R(0,310,1280,8,'#8a7d6d',line()),...Array.from({length:22},(_,i)=>R(i*60+20,316,7,16,'#8a7d6d')),
  ...[140,620,1100].map(x=>P([[x-42,370],[x+42,370],[x+58,720],[x-58,720]],'#544b43',line())),
  R(0,w,1280,720-w,V(0,w,0,720,'#6b5a3e','#2e2a20'),line()),
  ...Array.from({length:4},(_,i)=>D(`M${-40+i*340} ${w+34+i%2*26} C${40+i*340} ${w+10} ${120+i*340} ${w+58} ${210+i*340} ${w+30}`,{fill:'none',stroke:'#c9b58a66',strokeWidth:5,anim:{type:'sway',speed:.7+i*.1,amplitude:2}})),
  // Gauge staff
  RR(950,340,74,380,4,CREAM,line()),...Array.from({length:12},(_,i)=>R(950,356+i*30,i%2?26:44,7,i<4?'#b3362b':INK)),T('4',1002,412,30,'#b3362b'),T('3',1002,502,30,INK),T('2',1002,592,30,INK),
  R(940,w,94,720-w,'#6b5a3ee0'),...rain(0,0,1280,620,150),shade()
]);}
// The ferry landing at the Lower Quay.
export function quay({high=false,morning=false}={}){const w=high?520:590;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,morning?'#6fb8e0':'#0a1820',morning?'#ffd9a0':'#35505a')),
  ...(morning?[C(220,330,60,'#fff0b8')]:[cloud(400,100,1.8,'#1b2f39'),cloud(1040,150,1.3,'#23404b')]),
  ...[0,1,2,3,4].flatMap(i=>{const x=30+i*140,t=250+(i*53)%70;return [RR(x,t,126,w-t,4,['#4a3a4e','#2f4a55','#584034','#3a4a3c','#4a3a4e'][i],line()),P([[x-6,t+2],[x+63,t-52],[x+132,t+2]],'#2a2130',line()),R(x+24,t+40,26,30,AMBER),R(x+76,t+40,26,30,morning?AMBER:'#1b2a33')];}),
  // Ferry
  P([[790,470],[1260,470],[1210,w+60],[840,w+60]],'#b3362b',line()),RR(860,330,300,142,10,CREAM,line()),...[0,1,2,3].map(i=>RR(878+i*70,354,54,56,6,AMBER,line(INK,2))),RR(965,268,90,64,6,CREAM,line()),R(1085,252,34,80,'#2f5a4a',line()),
  T('PATIENCE',1025,528,42,CREAM,{maxWidth:250}),
  R(0,w,1280,720-w,V(0,w,0,720,'#3d5560','#14252d'),line()),
  ...Array.from({length:12},(_,i)=>D(`M${(i*221)%1200} ${w+20+(i*31)%90} h70`,{fill:'none',stroke:'#cfe6ee55',strokeWidth:4,anim:{type:'sway',speed:.5,amplitude:2}})),
  ...(morning?[]:rain(0,0,1280,600,150)),shade()
]);}
export function title(episode){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#0d2029','#26464f')),...isobars(930,300,7,46,'#8fb3bf55'),...isobars(230,560,4,50,'#8fb3bf33'),
  C(640,152,70,'#b8863a',line()),C(640,152,54,CREAM,line(INK,2)),D('M640 152 L600 176',{fill:'none',stroke:'#b3362b',strokeWidth:7}),C(640,152,7,INK),
  T('THE STORM DESK',645,366,112,'#04101a',{maxWidth:1000}),T('THE STORM DESK',640,360,112,AMBER,{maxWidth:1000}),R(300,398,680,5,STEEL),
  T(episode.toUpperCase(),640,460,36,CREAM,{maxWidth:900}),T('WRENMOUTH  ·  THE TARN RIVER VALLEY',640,520,22,STEEL,{maxWidth:900})
]);}
// ---- inserts ----
export function screen({live=false}={}){return art(1280,720,[
  R(0,0,1280,720,'#0b161c'),RR(200,60,880,480,22,'#27343b',line()),RR(226,86,828,428,8,'#0f2f3d'),
  T(live?'FEED RESTORED':'NATIONAL MODEL',640,150,40,STEEL,{maxWidth:760}),
  C(400,300,60,'#ffd34d',line()),...Array.from({length:8},(_,i)=>{const a=i*Math.PI/4;return D(`M${Math.round(400+78*Math.cos(a))} ${Math.round(300+78*Math.sin(a))} L${Math.round(400+102*Math.cos(a))} ${Math.round(300+102*Math.sin(a))}`,{fill:'none',stroke:'#ffd34d',strokeWidth:9})}),
  T('SATURDAY',750,272,52,CREAM,{maxWidth:520}),T('MOSTLY SUNNY',750,348,56,'#ffd34d',{maxWidth:540}),
  RR(330,426,620,56,8,live?'#2f5a4a':'#7d3b32'),T(live?'updated 7:02 a.m.':'last update: 12:04 p.m.',640,465,32,CREAM,{maxWidth:580}),
  shade()
]);}
export function barometer(value,angle){const a=angle*Math.PI/180;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#2f5560','#122a33')),C(640,310,250,'#b8863a',line(INK,6)),C(640,310,212,CREAM,line(INK,3)),
  ...Array.from({length:21},(_,i)=>{const t=(150+i*12)*Math.PI/180,r=i%5?186:170;return D(`M${Math.round(640+r*Math.cos(t))} ${Math.round(310+r*Math.sin(t))} L${Math.round(640+204*Math.cos(t))} ${Math.round(310+204*Math.sin(t))}`,{fill:'none',stroke:INK,strokeWidth:4})}),
  T('STORMY',510,292,32,'#b3362b'),T('CHANGE',640,184,32,INK),T('FAIR',776,292,32,'#2f5a4a'),
  D(`M640 310 L${Math.round(640+160*Math.cos(a))} ${Math.round(310+160*Math.sin(a))}`,{fill:'none',stroke:INK,strokeWidth:11}),C(640,310,18,'#b8863a',line()),
  RR(545,390,190,66,8,DEEP),T(value,640,438,46,AMBER,{maxWidth:170}),shade()
]);}
export function gauge(level,label){const y=Math.round(600-level*110);return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#132a33','#2b4650')),RR(530,40,220,640,8,CREAM,line(INK,6)),
  ...[1,2,3,4].flatMap(n=>[R(530,600-n*110,100,10,n===4?'#b3362b':INK),T(`${n} m`,685,616-n*110,48,n===4?'#b3362b':INK)]),
  R(0,y,1280,720-y,'#6b5a3ee6'),D(`M0 ${y} C200 ${y-22} 300 ${y+18} 520 ${y} C760 ${y-20} 940 ${y+22} 1280 ${y-6}`,{fill:'none',stroke:'#e6d3a8',strokeWidth:7,anim:{type:'sway',speed:.5,amplitude:1}}),
  RR(820,150,330,110,10,DEEP,line()),T(label,985,222,50,AMBER,{maxWidth:300}),...rain(0,0,1280,y,90),shade()
]);}
// Hand-drawn chart of the valley: the river, the low and the tide.
export function plot({tide=false}={}){return art(1280,720,[
  R(0,0,1280,720,'#4a3424'),RR(130,40,1020,480,10,CREAM,line(INK,5)),
  P([[900,44],[1146,44],[1146,516],[940,516],[900,420],[960,300],[880,180]],'#a9cbd6'),
  D('M140 120 C280 130 300 260 450 250 C600 240 620 370 760 350 C820 340 880 300 960 300',{fill:'none',stroke:'#35607a',strokeWidth:14}),
  C(450,250,13,INK),T("CUTLER'S BRIDGE",450,214,30,INK,{maxWidth:300}),
  RR(790,358,120,66,6,'#e6b089',line()),T('LOWER QUAY',820,468,30,'#b3362b',{maxWidth:230}),
  ...(tide?[D('M1110 340 C1040 340 990 320 940 304',{fill:'none',stroke:'#b3362b',strokeWidth:10}),P([[922,296],[956,290],[948,324]],'#b3362b'),T('HIGH TIDE',1040,110,32,INK,{maxWidth:200}),T('4:10 a.m.',1040,156,36,'#b3362b',{maxWidth:200}),T('crest: about 4 a.m.',390,420,36,'#35607a',{maxWidth:420})]
    :[...isobars(1005,190,3,34,'#b3362b'),T('L',1005,208,52,'#b3362b'),T('rain on the hills: 9 hours',400,420,34,'#35607a',{maxWidth:440})]),
  shade()
]);}
export function card(rows,{paper=CREAM,w=800,h=470}={}){let y=(720-h)/2-90;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#4a3424','#22170f')),RR(640-w/2,270-h/2,w,h,8,paper,line(INK,6)),
  ...Array.from({length:6},(_,i)=>R(640-w/2+24,145+i*66,w-48,2,'#8fb3bf66')),
  ...rows.map(([t,size,color='#26343b'])=>{y+=size*1.6;return T(t,640,Math.round(y),size,color,{maxWidth:w-60})}),shade()
]);}

// ---- props ----
export const desk=({dark=false}={})=>art(700,190,[
  RR(6,40,688,150,6,'#5d4330',line()),RR(0,22,700,28,8,'#8a6440',line()),
  ...[0,1,2,3].map(i=>RR(24+i*168,66,148,104,6,'#4d3626',line('#33241a',3))),
  RR(250,82,200,46,6,CREAM,line()),T('DUTY DESK',350,115,26,INK,{maxWidth:180})
]);
export const monitor=({dead=false}={})=>art(150,110,[RR(4,2,142,88,8,'#27343b',line()),RR(14,11,122,69,3,dead?'#0b161c':'#0f4a5c'),...(dead?[T('NO FEED',75,56,24,'#ff6a4d',{maxWidth:110})]:[D('M22 58 L45 34 L66 50 L92 24 L128 44',{fill:'none',stroke:'#8fe0c0',strokeWidth:5})]),R(66,90,18,14,'#27343b'),RR(44,100,62,10,4,'#27343b',line(INK,2))]);
export const lantern=()=>art(70,110,[E(35,62,70,70,O(35,62,70,'#ffd36a66','#ffd36a00')),D('M18 30 C18 6 52 6 52 30',{fill:'none',stroke:'#c9d3d8',strokeWidth:5}),RR(14,28,42,12,4,'#7d3b32',line()),RR(18,40,34,52,8,'#ffe3a4',line()),E(35,70,8,15,'#ff9a2e'),RR(12,90,46,18,5,'#7d3b32',line())]);
export const mug=()=>art(44,48,[RR(4,10,30,36,6,'#2f5a4a',line()),D('M34 18 C46 18 46 36 34 36',{fill:'none',stroke:'#2f5a4a',strokeWidth:6})]);
export const radio=()=>fx([RR(-18,-26,36,64,8,'#27343b',line()),R(6,-52,7,28,'#27343b'),RR(-11,-17,22,16,3,'#8fe0c0'),C(-6,15,4,AMBER),C(8,15,4,CREAM)]);
export const mic=()=>art(130,190,[D('M65 180 V96',{fill:'none',stroke:'#c9d3d8',strokeWidth:9}),RR(20,172,90,16,6,'#27343b',line()),RR(38,14,54,88,27,'#b9c3c8',line()),...[0,1,2,3].map(i=>R(44,34+i*15,42,5,'#56656c')),D('M28 60 C28 124 102 124 102 60',{fill:'none',stroke:'#27343b',strokeWidth:7})]);
export const boothDesk=()=>art(620,170,[RR(4,24,612,146,8,'#4d3626',line()),RR(0,8,620,28,8,'#8a6440',line()),...[0,1,2,3,4,5].map(i=>C(70+i*30,70,9,i%2?AMBER:'#8fe0c0',line(INK,2))),...[0,1,2,3,4].map(i=>R(420+i*30,56,10,70,'#27343b'))]);
export const book=()=>fx([RR(-34,-42,68,84,6,'#7d3b32',line()),R(-34,-42,11,84,'#56261f'),RR(-14,-24,38,22,3,CREAM),T('1979',5,-8,14,INK,{maxWidth:34})]);
export const pencil=()=>fx([P([[-5,-34],[5,-34],[5,22],[0,36],[-5,22]],'#ffcc33',line(INK,2)),R(-5,-44,10,11,'#e86f8f',line(INK,2))]);
export const wheel=()=>fx([C(0,0,66,'none',{stroke:'#8a6440',strokeWidth:14}),...Array.from({length:4},(_,i)=>{const a=i*Math.PI/4,x=Math.round(90*Math.cos(a)),y=Math.round(90*Math.sin(a));return D(`M${-x} ${-y} L${x} ${y}`,{fill:'none',stroke:'#8a6440',strokeWidth:9})}),C(0,0,16,'#b8863a',line())]);
export const siren=()=>fx([P([[-30,-16],[30,-42],[30,42],[-30,16]],'#b3362b',line()),RR(-48,-17,20,34,5,'#27343b',line()),D('M44 -26 C62 -10 62 10 44 26 M60 -40 C88 -14 88 14 60 40',{fill:'none',stroke:AMBER,strokeWidth:6,anim:{type:'pulse',speed:.8,amplitude:2}})]);
