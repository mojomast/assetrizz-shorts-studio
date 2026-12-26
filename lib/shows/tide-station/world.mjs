// LANTERN DEEP: Tide Station, three thousand metres down, where lost things come back polished.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

export const cast={
  a:{name:'Dr. Adaeze',emotion:'neutral',rig:rig('1395_petite_vintage80s')},
  t:{name:'Teo',emotion:'shy',rig:rig('1024_stocky_sports')},
  r:{name:'Mrs. Reyes',emotion:'warm',rig:rig('1583_tall_outdoor')},
  b:{name:'Bo',emotion:'deadpan',rig:rig('077_broad_punk_alt')},
  n:{name:'Nilu',emotion:'excited',rig:rig('145_athletic_western')}
};
export const show=defineShow({slug:'tide-station',title:'LANTERN DEEP',cast,accent:'#7dffd4'});
export const poster={synopsis:'At 3:12 every night, something three thousand metres down knocks on the window and hands back what the station has lost. This week it is handing back everything.',genres:['Mystery','Science Fiction','Comedy'],at:15,x:505,tagline:'Something down here is tidying up.'};

const shade=(a='#01060ccc')=>R(0,0,1280,720,O(640,330,860,'#00000000','#00000000',a));
const sea=()=>R(0,0,1280,720,V(0,0,0,720,'#06283a','#020912'));
const snow=(n,x0,y0,w,h,seed=0)=>Array.from({length:4},(_,k)=>G([D(dots(Array.from({length:n},(_,i)=>[x0+((i+seed)*389+k*97)%w,y0+((i+seed)*211+k*53)%h]),2+k%2),{fill:'#bfe8ee55'})],{anim:{type:'float',speed:.07+k*.02,amplitude:5,phase:k/4}}));
const glow=(x,y,r,c='7dffd4')=>E(x,y,r,r,O(x,y,r,`#${c}aa`,`#${c}33`,`#${c}00`));
const weed=(x,y,h,c)=>G([D(`M0 0 C-22 ${-h/3} 24 ${-h*2/3} 0 ${-h}`,{fill:'none',stroke:c,strokeWidth:9}),C(0,-h,8,'#e8fff6')],{transform:{x,y},anim:{type:'sway',speed:.16,amplitude:3,phase:x%6/6}});
// The big round window and its ledge, shared by the lab sets.
const porthole=(dark)=>[
  E(640,272,330,246,'#27424c',line(INK,5)),E(640,272,298,218,V(0,54,0,490,dark?'#031a28':'#0a4257','#020a14'),line(INK,4)),
  ...snow(12,400,100,480,300),...[430,470,812,856].map((x,i)=>weed(x,436,50+i%3*22,['#2fae93','#3c7fb0'][i%2])),
  RR(410,434,460,26,10,'#55707a',line()),
  ...Array.from({length:14},(_,i)=>{const a=i/14*Math.PI*2;return C(Math.round(640+314*Math.cos(a)),Math.round(272+232*Math.sin(a)),7,'#c9a45c',line(INK,2))})
];
const hull=(top,bot)=>[R(0,0,1280,720,V(0,0,0,720,top,bot)),...[70,250,1030,1210].map(x=>R(x-9,0,18,600,'#00000030',line('#00000040',2))),
  R(0,40,1280,26,'#5b4636',line()),R(0,76,1280,12,'#a3643c',line()),R(0,596,1280,124,'#20323a'),R(0,592,1280,7,INK),...Array.from({length:22},(_,i)=>R(i*62,612,40,7,'#ffffff14'))];
// The main lab. lights=false is the night the station goes dark.
export function lab({lights=true}={}){return art(1280,720,[
  ...hull(lights?'#3d6a6e':'#0c2129',lights?'#24434b':'#06121a'),
  ...porthole(!lights),
  // Sonar console, left
  RR(60,130,210,190,14,'#1b2b33',line()),C(165,215,70,lights?'#0d3b30':'#0a2a22',line()),C(165,215,44,'none',{stroke:'#2f8f6f',strokeWidth:2}),C(165,215,20,'none',{stroke:'#2f8f6f',strokeWidth:2}),
  G([D('M0 0 L64 -20',{fill:'none',stroke:'#7dffd4',strokeWidth:4})],{transform:{x:165,y:215},anim:{type:'spin',speed:.12}}),T('SONAR',165,308,18,'#9fd8c8'),
  // Depth gauge, right
  C(1110,180,64,'#e9e2cc',line('#c9a45c',9)),D('M1110 180 L1146 142',{fill:'none',stroke:'#a3241d',strokeWidth:6}),C(1110,180,7,INK),T('3000 m',1110,222,18,'#26343b'),
  RR(1040,280,150,90,8,'#1b2b33',line()),...[0,1,2,3].map(i=>C(1064+i*34,306,8,['#7dffd4','#ffd36a','#ff7d6a','#7dffd4'][i],{anim:{type:'pulse',speed:.2+i*.07,amplitude:1.5}})),T(lights?'ALL QUIET':'LIGHTS OFF',1115,350,16,'#9fd8c8'),
  shade(lights?'#01060c99':'#000000dd')
]);}
// Outside: the station on the sea floor.
export function exterior({lit=true}={}){return art(1280,720,[
  sea(),...snow(30,0,0,1280,600,3),
  D('M0 620 C180 560 330 640 520 600 C760 550 960 650 1280 580 V720 H0Z',{fill:'#0b1d27',...line()}),
  R(520,500,26,110,'#3a525c',line()),R(760,500,26,110,'#3a525c',line()),R(910,520,22,90,'#3a525c',line()),
  D('M450 500 C450 260 850 260 850 500Z',{fill:'#46666f',...line(INK,4)}),RR(440,488,430,34,12,'#c9a45c',line()),
  RR(850,430,170,100,40,'#3f5e68',line()),R(636,240,28,80,'#3a525c',line()),C(650,236,14,'#ff7d6a',{anim:{type:'pulse',speed:.3,amplitude:2}}),
  ...[540,650,760].map(x=>G([C(x,420,34,lit?'#ffe6a0':'#16303a',line(INK,4)),...(lit?[glow(x,420,80,'ffe6a0')]:[])])),C(935,478,24,lit?'#ffe6a0':'#16303a',line()),
  T('TIDE STATION',650,512,22,'#1b2229'),
  ...[60,120,190,1110,1180,1230].map((x,i)=>weed(x,650,70+i%3*40,['#1f7f6c','#2b5f86'][i%2])),shade()
]);}
// The floor beyond the station, where the lost things are kept.
export function garden(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#04111f','#0a2c38')),...snow(30,0,0,1280,600,9),
  D('M0 330 C220 280 420 360 660 315 C900 270 1100 340 1280 300 V720 H0Z',{fill:'#0d2630',...line()}),
  // The station, far away
  D('M70 318 C70 248 180 248 180 318Z',{fill:'#2c4750',...line()}),C(105,298,9,'#ffe6a0'),C(145,298,9,'#ffe6a0'),
  ...Array.from({length:22},(_,i)=>{const x=240+i*46,y=370+(i*7%11)*15;return G([glow(x,y-14,42,i%3?'7dffd4':'ffd36a'),
    i%4===0?RR(x-14,y-30,28,32,5,'#d8e4ea',line(INK,2)):i%4===1?G([E(x,y-30,10,14,'#d8e4ea',line(INK,2)),R(x-3,y-18,6,24,'#d8e4ea',line(INK,2))]):i%4===2?G([C(x-13,y-12,11,'none',{stroke:'#e8c257',strokeWidth:5}),C(x+13,y-12,11,'none',{stroke:'#e8c257',strokeWidth:5})]):D(`M${x-10} ${y-36} H${x+8} V${y-8} Q${x+24} ${y} ${x+12} ${y+6} L${x-10} ${y-6}Z`,{fill:'#ff9a8a',...line(INK,2)})])}),
  ...[30,230,560,800,1040,1250].map((x,i)=>weed(x,700,80+i%3*45,['#2fae93','#3c7fb0'][i%2])),shade('#01060c99')
]);}
export function galley(){return art(1280,720,[
  ...hull('#8a6a58','#4c3a36'),
  RR(70,150,400,18,4,'#c08a5a',line()),...[0,1,2,3,4].map(i=>G([RR(96+i*74,108,44,42,8,['#f6f2e6','#cfe0ea','#f3d9dc','#d9e8c8','#f6e7c4'][i],line()),C(146+i*74,128,11,'none',{stroke:INK,strokeWidth:4})])),
  C(1050,200,100,'#27424c',line(INK,5)),C(1050,200,80,V(0,120,0,280,'#0a4257','#020a14'),line()),...snow(5,990,140,120,110,5),
  RR(540,120,240,180,8,'#f6eed8',line()),T('CHORE WHEEL',660,156,24,'#a3241d'),C(660,228,56,'#cfe0ea',line()),D('M660 172 V284 M604 228 H716 M620 188 L700 268 M700 188 L620 268',{fill:'none',stroke:INK,strokeWidth:3}),
  RR(880,420,330,176,8,'#66505a',line()),RR(870,406,350,24,6,'#c08a5a',line()),RR(930,338,70,70,14,'#c9d3d8',line()),C(965,372,10,'#ff7d6a'),shade('#10060acc')
]);}
export function bay(){return art(1280,720,[
  ...hull('#4d5560','#2a3038'),
  ...[[150,200,60],[300,160,34],[1000,190,52],[1140,300,36]].map(([x,y,r])=>G([C(x,y,r,'none',{stroke:'#c9643c',strokeWidth:14}),D(`M${x-r} ${y} H${x+r} M${x} ${y-r} V${y+r}`,{fill:'none',stroke:'#c9643c',strokeWidth:8}),C(x,y,9,INK)])),
  R(0,330,400,34,'#8b98a0',line()),R(900,370,380,34,'#8b98a0',line()),RR(520,110,240,70,8,'#ffd36a',line()),T('PUMP ROOM',640,156,32,'#1b2229'),shade()
]);}
export function droneNook(){return art(1280,720,[
  ...hull('#564a70','#2f2a46'),
  RR(90,130,300,200,12,'#1b2b33',line()),D('M110 270 L160 230 L210 250 L260 180 L320 210 L370 160',{fill:'none',stroke:'#7dffd4',strokeWidth:5}),T('DRONE FEED',240,310,20,'#9fd8c8'),
  RR(890,190,260,110,50,'#ffd36a',line()),C(950,244,30,'#1b2b33',line()),C(950,244,12,'#7dffd4'),R(1150,220,40,50,'#c9643c',line()),T('PIP II',1060,252,28,'#1b2229'),
  R(880,310,280,14,'#8b98a0',line()),shade()
]);}
export function title(sub){return art(1280,720,[
  sea(),...snow(34,0,0,1280,720,1),glow(640,200,260),
  D('M560 214 C560 120 720 120 720 214 C690 198 670 232 640 214 C610 232 590 198 560 214Z',{fill:'#bffff0cc',...line()}),
  ...[0,1,2,3,4].map(i=>D(`M${584+i*28} 216 C${570+i*28} 250 ${600+i*28} 262 ${584+i*28} 292`,{fill:'none',stroke:'#7dffd4aa',strokeWidth:6})),
  T('LANTERN DEEP',645,416,128,'#000000',{maxWidth:1040}),T('LANTERN DEEP',640,410,128,'#dffff4',{maxWidth:1040}),R(340,446,600,5,'#c9a45c'),T(sub.toUpperCase(),640,500,34,'#9fd8c8',{maxWidth:900}),shade()
]);}
export function card(rows,{paper='#f6eed8',w=860,h=440}={}){let y=(720-h)/2-70;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#17343d','#081419')),RR(640-w/2,290-h/2,w,h,10,paper,line('#1b2229',6)),
  ...rows.map(([t,size,color='#26343b'])=>{y+=size*1.5;return T(t,640,Math.round(y),size,color,{maxWidth:w-60})}),
  R(0,0,1280,720,O(640,340,840,'#00000000','#00000000','#01060cb0'))
]);}
// A close look at the ledge outside the window. Objects are separate props.
export function ledge(){return art(1280,720,[
  sea(),...snow(24,0,0,1280,420,7),...[70,150,1130,1210].map((x,i)=>weed(x,450,150+i%3*50,['#2fae93','#3c7fb0'][i%2])),
  RR(60,440,1160,70,16,'#55707a',line(INK,5)),...Array.from({length:12},(_,i)=>C(110+i*96,475,8,'#c9a45c',line(INK,2))),R(0,510,1280,210,'#0b1d27'),shade()
]);}
// The map of returns: a spiral of lost things, closing on the window.
export function spiral(){const pts=Array.from({length:30},(_,i)=>{const a=i*.55,r=228-i*7;return [Math.round(640+r*1.5*Math.cos(a)),Math.round(336+r*.7*Math.sin(a))]});
  return art(1280,720,[
  R(0,0,1280,720,'#082632'),...Array.from({length:12},(_,i)=>R(i*116,0,2,720,'#7dffd422')),...Array.from({length:7},(_,i)=>R(0,i*108,1280,2,'#7dffd422')),
  D('M'+pts.map(p=>p.join(' ')).join(' L'),{fill:'none',stroke:'#7dffd488',strokeWidth:4}),...pts.map((p,i)=>C(p[0],p[1],i?7:14,i?'#dffff4':'#ffd36a',line(INK,2))),
  RR(590,308,100,56,8,'#ffd36a',line()),T('US',640,348,34,'#1b2229'),T('1986',1040,336,30,'#ffd36a'),T('THE RETURNS, IN ORDER',640,112,28,'#dffff4'),shade()
]);}

// ---- props ----
export const spoon=()=>fx([E(0,-24,16,22,'#e3edf2',line()),R(-5,-4,10,52,'#c5d2da',line()),E(-4,-30,4,8,'#ffffff')]);
export const glasses=()=>fx([C(-24,0,20,'#bfe8ee66',{stroke:'#c9a45c',strokeWidth:7}),C(24,0,20,'#bfe8ee66',{stroke:'#c9a45c',strokeWidth:7}),D('M-5 -2 Q0 -10 5 -2 M-43 -4 L-54 -14 M43 -4 L54 -14',{fill:'none',stroke:'#c9a45c',strokeWidth:6})]);
export const sock=()=>fx([D('M-16 -44 H14 V8 C40 14 40 40 14 40 C-6 40 -20 28 -16 8Z',{fill:'#e8707a',...line()}),R(-16,-30,30,9,'#f6f2e6'),R(-16,-12,30,9,'#f6f2e6')]);
export const wrench=()=>fx([D('M-10 -20 C-34 -30 -30 -60 -10 -62 V-44 H10 V-62 C30 -60 34 -30 10 -20 V42 H-10Z',{fill:'#c5d2da',...line()})]);
export const mug=(name='REYES')=>fx([E(34,4,20,22,'none',{stroke:'#f6f2e6',strokeWidth:10}),RR(-34,-34,68,72,10,'#f6f2e6',line()),T(name,0,-4,19,'#a3241d',{maxWidth:60}),T('40 YEARS',0,20,13,'#26343b',{maxWidth:60})]);
export const recorder=()=>fx([RR(-26,-34,52,66,8,'#2b3a44',line()),RR(-18,-26,36,22,4,'#7dffd4',line(INK,2)),C(0,14,10,'#ff7d6a',line(INK,2))]);
export const tablet=()=>fx([RR(-34,-42,68,84,8,'#1b2b33',line()),RR(-26,-34,52,66,3,'#cfeeff'),D('M-18 -18 H18 M-18 -2 H10 M-18 14 H18',{fill:'none',stroke:'#3a6ea5',strokeWidth:4})]);
export const shine=()=>fx([E(0,0,90,90,O(0,0,90,'#7dffd4aa','#7dffd433','#7dffd400'),{anim:{type:'pulse',speed:.3,amplitude:1}})]);
// The Lamplighter: a huge, gentle, lantern-bellied swimmer. About 420 x 320, centred on 0,0.
export const keeper=()=>fx([
  E(0,-30,230,190,O(0,-30,230,'#7dffd455','#7dffd418','#7dffd400'),{anim:{type:'pulse',speed:.2,amplitude:1}}),
  ...[0,1,2,3,4,5,6].map(i=>{const x=-132+i*44;return G([D(`M0 0 C-26 50 28 90 0 ${130+i%3*20}`,{fill:'none',stroke:'#8ef5dcaa',strokeWidth:9}),C(0,130+i%3*20,9,'#ffd36a')],{transform:{x,y:18},anim:{type:'sway',speed:.18,amplitude:4,phase:i/7}})}),
  D('M-170 30 C-170 -200 170 -200 170 30 C140 8 120 52 85 30 C55 56 30 14 0 36 C-30 14 -55 56 -85 30 C-120 52 -140 8 -170 30Z',{fill:'#a9f7e6dd',...line('#12454a',4)}),
  ...[[-86,-78,13],[0,-112,17],[86,-78,13],[-40,-48,8],[44,-50,8]].map(([x,y,r],i)=>C(x,y,r,'#fff3b8',{anim:{type:'pulse',speed:.25+i*.05,amplitude:1.6,phase:i/7}})),
  C(-52,-12,17,'#0b2a33'),C(52,-12,17,'#0b2a33'),C(-46,-18,6,'#ffffff'),C(58,-18,6,'#ffffff'),D('M-18 10 Q0 24 18 10',{fill:'none',stroke:'#0b2a33',strokeWidth:5})
]);
export const pip=()=>fx([RR(-90,-44,180,88,44,'#ffd36a',line()),C(-44,0,26,'#1b2b33',line()),C(-44,0,10,'#7dffd4'),R(90,-20,30,40,'#c9643c',line()),T('PIP',26,12,32,'#1b2229'),E(20,-28,34,6,'#ffffffaa')]);
