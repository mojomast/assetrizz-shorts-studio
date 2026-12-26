// THE LAST LOT: a provincial auction house where one thing in every sale is not what it says it is.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,line}=draw;
const INK='#20121a',GOLD='#d9ae4e',CREAM='#f4ead2',WINE='#7c2333',GREEN='#1f5a48';

export const cast={
  g:{name:'Magda',emotion:'deadpan',rig:rig('1191_plussize_global_fusion')},
  t:{name:'Teo',emotion:'shy',rig:rig('0976_slim_vintage50s')},
  j:{name:'June',emotion:'nervous',rig:rig('124_tall_athletic')},
  a:{name:'Dr. Abara',emotion:'neutral',rig:rig('0833_petite_hacker')},
  d:{name:'Mr. Dray',emotion:'confident',rig:rig('1885_plussize_coats')},
  s:{name:'Mrs. Sabbagh',emotion:'neutral',rig:rig('1448_athletic_goth')}
};
export const show=defineShow({slug:'last-lot',title:'THE LAST LOT',cast,accent:GOLD});
export const poster={synopsis:'The night before the sale, a family treasure sprouts a clock tower its painter never saw. A porter nine days into the job has until the hammer falls to prove who did it.',genres:['Mystery','Drama','Comedy'],at:99.5,x:640,tagline:'Going, going, forged.'};

const shade=(a='#10040ac0')=>R(0,0,1280,720,O(640,320,860,'#00000000','#00000000',a));
// The harbour picture, 400 x 270 around 0,0. `tower` adds the clock that should not be there.
function harbour(tower){return [
  R(-200,-135,400,270,V(0,-135,0,40,'#7fa6c4','#f0d3a0')),E(-90,-80,62,20,'#fbf0d8'),E(-45,-70,46,16,'#fbf0d8'),E(130,-95,50,14,'#fbf0d8aa'),
  R(-200,30,400,105,V(0,30,0,135,'#2f6f7c','#17384a')),
  ...[0,1,2,3,4].map(i=>D(`M${-180+i*76} ${62+i%2*34} q18 -10 36 0 q18 10 36 0`,{fill:'none',stroke:'#cfe6e2',strokeWidth:3})),
  P([[-200,30],[-200,-12],[-150,-34],[-116,-8],[-116,30]],'#8c5a43',line(INK,2)),P([[-116,30],[-116,-2],[-84,-24],[-52,-2],[-52,30]],'#d9c19a',line(INK,2)),
  P([[-62,56],[6,56],[-6,78],[-48,78]],'#6b2e2a',line(INK,2)),P([[-28,50],[-28,-22],[8,48]],CREAM,line(INK,2)),P([[-32,50],[-32,-4],[-60,48]],'#e7d6b0',line(INK,2)),
  R(60,22,140,16,'#6e665c',line(INK,2)),P([[154,22],[176,22],[172,-46],[158,-46]],CREAM,line(INK,2)),R(156,-58,18,12,'#c0392b',line(INK,2)),
  ...(tower?[R(62,-84,52,108,'#a8452f',line(INK,3)),P([[56,-84],[88,-120],[120,-84]],'#3d5560',line(INK,3)),C(88,-58,18,CREAM,line(INK,3)),D('M88 -58 V-71 M88 -58 H97',{fill:'none',stroke:INK,strokeWidth:3}),R(80,-18,16,28,'#4a241c')]:[])
];}
const frame=(x,y,s,tower)=>G([RR(-236,-171,472,342,10,'#a87a2a',line(INK,6)),RR(-222,-157,444,314,6,GOLD),R(-206,-141,412,282,'#6e4c16'),...harbour(tower),
  ...[[-222,-157],[222,-157],[-222,157],[222,157]].map(([a,b])=>C(a,b,18,'#f0cd78',line(INK,3)))],{transform:{x,y,scale:s}});
const easelLegs=[D('M70 70 L20 318 M250 70 L300 318 M160 40 V300',{fill:'none',stroke:'#4a2c1a',strokeWidth:14}),R(30,196,260,16,'#6b4128',line(INK,3))];
export const painting=(tower=true)=>art(320,320,[...easelLegs,frame(160,108,.62,tower),E(160,230,0,0,'#00000000')]);
export const sheeted=()=>art(320,320,[...easelLegs,D('M12 40 C60 -8 260 -8 308 40 L318 236 C282 214 262 252 224 232 C190 212 170 254 130 236 C96 220 60 252 2 232Z',{fill:'#e6dfcf',...line(INK,4)}),D('M70 20 C60 90 80 160 64 232 M168 12 C186 80 150 160 172 232 M252 24 C240 100 268 150 246 226',{fill:'none',stroke:'#b9ae98',strokeWidth:6}),RR(122,96,76,52,6,CREAM,line(INK,3)),T('LOT 40',160,130,22,WINE)]);

const window_=(x,y)=>[RR(x-8,y-8,236,286,100,'#4a2c1a',line(INK,4)),RR(x,y,220,270,96,V(0,y,0,y+270,'#2a3a63','#c9806a')),
  R(x+78,y+92,64,178,'#8b3a2b',line(INK,3)),P([[x+70,y+92],[x+110,y+44],[x+150,y+92]],'#2c4048',line(INK,3)),C(x+110,y+124,26,CREAM,line(INK,3)),D(`M${x+110} ${y+124} V${y+106} M${x+110} ${y+124} H${x+122}`,{fill:'none',stroke:INK,strokeWidth:4}),
  D(`M${x+110} ${y} V${y+40} M${x} ${y+180} H${x+78} M${x+142} ${y+180} H${x+220}`,{fill:'none',stroke:'#4a2c1a',strokeWidth:5})];
const smallFrames=(list)=>list.flatMap(([x,y,w,h,c])=>[RR(x,y,w,h,4,GOLD,line(INK,3)),R(x+10,y+10,w-20,h-20,c),E(x+w/2,y+h*.6,w*.24,h*.14,'#00000055')]);
const wall=(a,b)=>[R(0,0,1280,720,V(0,0,0,720,a,b)),...Array.from({length:16},(_,i)=>R(i*84+20,0,30,440,'#ffffff0c'))];
const parquet=[R(0,470,1280,250,V(0,470,0,720,'#9a6436','#5a3620')),R(0,466,1280,8,INK),...[500,540,590,650].map(y=>R(0,y,1280,3,'#00000035')),...Array.from({length:12},(_,i)=>D(`M${i*116+40} 470 L${i*150-220} 720`,{fill:'none',stroke:'#00000025',strokeWidth:3}))];
export function saleroom(){return art(1280,720,[
  ...wall(WINE,'#4c121f'),R(0,416,1280,54,'#3c1a14',line(INK,3)),
  ...window_(530,90),...smallFrames([[70,100,150,120,'#35584a'],[250,130,110,150,'#394a6e'],[860,110,180,130,'#6e5a33'],[1080,140,130,160,'#4a3050']]),
  ...[300,980].flatMap(x=>[D(`M${x} 0 V56`,{fill:'none',stroke:GOLD,strokeWidth:5}),P([[x-44,96],[x+44,96],[x+24,56],[x-24,56]],GREEN,line(INK,3)),E(x,108,84,54,O(x,108,84,'#ffe6a460','#ffe6a418','#ffe6a400'))]),
  ...parquet,shade()
]);}
export function workroom(){return art(1280,720,[
  ...wall(GREEN,'#0f2f27'),
  R(70,120,420,14,'#6b4128',line(INK,2)),R(70,270,420,14,'#6b4128',line(INK,2)),
  ...[0,1,2,3,4].flatMap(i=>[RR(96+i*76,68,48,52,8,['#c9563f','#d9ae4e','#4d7fa8','#e9e0c8','#7a5a8c'][i],line(INK,3)),R(108+i*76,56,24,14,'#3c2a1e')]),
  ...[0,1,2,3,4,5,6].map(i=>D(`M${104+i*54} 270 L${96+i*54} ${180+i%3*14}`,{fill:'none',stroke:'#c99a62',strokeWidth:9})),
  RR(96,208,400,62,8,'#4a2c1a',line(INK,3)),
  ...smallFrames([[890,110,140,190,'#394a6e'],[1060,150,150,110,'#35584a']]),
  D('M720 0 V120',{fill:'none',stroke:INK,strokeWidth:5}),P([[662,176],[778,176],[746,116],[694,116]],'#c88a2c',line(INK,3)),E(720,200,240,170,O(720,200,240,'#ffe2a066','#ffe2a018','#ffe2a000')),
  ...parquet,shade('#050d0ad0')
]);}
export function cloakroom(){return art(1280,720,[
  ...wall('#2f3f66','#171f38'),R(0,120,1280,16,'#6b4128',line(INK,3)),
  ...Array.from({length:9},(_,i)=>{const x=60+i*146,c=['#7c2333','#3d5560','#8c6a3a','#43324f'][i%4];return G([D(`M${x+40} 136 V166`,{fill:'none',stroke:GOLD,strokeWidth:6}),P([[x+10,176],[x+70,176],[x+96,420],[x-16,420]],c,line(INK,3))])}),
  ...parquet,shade()
]);}
export function title(episode){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#5a1826','#22070f')),RR(110,70,1060,500,14,'none',{stroke:GOLD,strokeWidth:12}),RR(136,96,1008,448,8,'none',{stroke:GOLD,strokeWidth:3}),
  // Gavel
  G([RR(-90,-32,180,64,14,'#a2673a',line(INK,5)),R(-62,-32,16,64,GOLD),R(46,-32,16,64,GOLD),RR(-14,30,28,140,12,'#8a522c',line(INK,5))],{transform:{x:640,y:170,scale:.72}}),
  T('THE LAST LOT',640,388,128,CREAM,{maxWidth:940}),R(380,420,520,5,GOLD),T(episode.toUpperCase(),640,478,34,GOLD,{maxWidth:900}),T('PENNYFOLD AUCTION ROOMS',640,524,22,'#c79aa0'),shade()
]);}
// Full-frame insert for documents. rows: [text,size,color].
export function card(rows,{paper=CREAM,w=800,h=440,extra=[]}={}){let y=280-h/2;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#1f5a48','#0c241d')),RR(640-w/2,292-h/2,w,h,8,paper,line(INK,6)),RR(654-w/2,306-h/2,w-28,h-28,4,'none',{stroke:GOLD,strokeWidth:3}),
  ...rows.map(([t,size,color=INK])=>{y+=size*1.55;return T(t,640,Math.round(y),size,color,{maxWidth:w-70})}),...extra,shade()
]);}
// The catalogue page: Monday's photograph beside the entry.
export function catalogue(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#1f5a48','#0c241d')),RR(110,48,1060,490,8,CREAM,line(INK,6)),D('M640 60 V528',{fill:'none',stroke:'#c9bc9c',strokeWidth:6}),
  R(160,110,430,300,'#ffffff',line(INK,3)),G(harbour(false),{transform:{x:375,y:260,scale:1}}),T("MONDAY'S PHOTOGRAPH",375,462,26,WINE,{maxWidth:420}),
  T('LOT 40',905,130,52,WINE),T('Saltmere Harbour, 1861',905,200,34,INK,{maxWidth:480}),T('Ambrose Teck (1809-1874)',905,252,30,INK,{maxWidth:480}),
  R(720,286,370,4,GOLD),T('Teck painted left-handed.',905,346,28,'#4a3a3a',{maxWidth:480}),T('His strokes fall  \\ \\ \\',905,394,28,'#4a3a3a',{maxWidth:480}),T('Estimate 60,000 - 90,000',905,468,28,WINE,{maxWidth:480}),shade()
]);}
// The picture, full frame, for close looks.
export function closeup({tower=true,ring=false,label=''}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,WINE,'#2a0a12')),frame(640,290,1.55,tower),
  ...(ring?[C(776,222,112,'none',{stroke:'#fff3b0',strokeWidth:10})]:[]),
  ...(label?[RR(250,80,210,66,10,CREAM,line(INK,4)),T(label,355,124,30,INK,{maxWidth:190})]:[]),shade()
]);}
// Magnified brushwork: the sky against the tower.
export function strokes(){const lens=(x,bg,ink,dir)=>[C(x,292,226,bg,line(INK,8)),
  ...[-2,-1,0,1,2].flatMap(c=>[-1,0,1].map(r=>{const px=x+c*66+r*14,py=292+r*100;return D(`M${px-24*dir} ${py-36} Q${px+10} ${py-8} ${px+24*dir} ${py+36}`,{fill:'none',stroke:ink,strokeWidth:17})})),
  C(x,292,226,'none',{stroke:GOLD,strokeWidth:14})];
  return art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#1f5a48','#0c241d')),
    ...lens(360,'#8db0c8','#f6e3b8',1),...lens(920,'#a8452f','#e08a62',-1),
    RR(250,30,220,56,10,CREAM,line(INK,4)),T('THE SKY',360,68,30,INK),RR(800,30,240,56,10,CREAM,line(INK,4)),T('THE TOWER',920,68,30,INK),shade()]);}
export function plaque(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#8b3a2b','#4f1d16')),...Array.from({length:12},(_,i)=>R(0,i*60+30,1280,5,'#e0c9a855')),
  C(640,180,130,CREAM,line(INK,8)),D('M640 180 V90 M640 180 L712 204',{fill:'none',stroke:INK,strokeWidth:10}),
  RR(360,350,560,180,12,'#a9812f',line(INK,6)),RR(376,366,528,148,8,'none',{stroke:CREAM,strokeWidth:3}),T('TOWN CLOCK',640,422,40,INK),T('RAISED 1889',640,488,54,INK),shade()
]);}

// ---- props ----
export const rostrum=()=>art(230,235,[P([[14,28],[216,28],[196,232],[34,232]],'#6b3320',line(INK,4)),RR(0,8,230,32,8,'#a2673a',line(INK,4)),RR(56,70,118,108,8,'#8a4a2a',line('#3c1a10',4)),C(115,124,34,GOLD,line(INK,3)),T('P',115,139,42,WINE)]);
export const gavel=()=>fx([RR(-34,-30,68,30,7,'#b57845',line(INK,3)),R(-22,-30,7,30,GOLD),R(15,-30,7,30,GOLD),RR(-7,-2,14,48,6,'#8a522c',line(INK,3))]);
export const paddle=(n)=>fx([RR(-7,8,14,46,5,'#8a522c',line(INK,3)),C(0,-20,34,CREAM,line(INK,4)),T(String(n),0,-8,34,WINE)]);
export const book=()=>fx([RR(-36,-46,72,88,5,WINE,line(INK,3)),R(-36,-46,11,88,'#4c121f'),T('SALE',5,-12,18,GOLD),T('40',5,18,26,CREAM)]);
export const loupe=()=>fx([RR(-7,16,14,42,6,'#3c2a1e',line(INK,3)),C(0,-8,27,'#cfeaf577',{stroke:GOLD,strokeWidth:8}),C(-8,-16,6,'#ffffffcc')]);
export const swab=()=>fx([D('M0 34 L0 -26',{fill:'none',stroke:'#c99a62',strokeWidth:8}),E(0,-34,11,16,'#ffffff',line(INK,2))]);
export const note=()=>fx([RR(-34,-24,68,48,4,'#fffdf2',line(INK,3)),D('M-22 -8 H22 M-22 6 H12',{fill:'none',stroke:'#6a6a78',strokeWidth:4})]);
export const stain=()=>fx([E(0,0,13,9,'#a8452f'),C(12,-8,5,'#a8452f'),C(-13,6,4,'#a8452f')]);
