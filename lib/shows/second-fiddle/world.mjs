// SECOND FIDDLE: a community orchestra that rehearses at the bottom of a drained swimming pool.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

export const cast={
  t:{name:'Tesfa',emotion:'confident',rig:rig('092_slim_bohemian')},
  o:{name:'Odile',emotion:'warm',rig:rig('1794_slim_dresses')},
  p:{name:'Pascal',emotion:'warm',rig:rig('0702_broad_culinary')},
  m:{name:'Mina',emotion:'deadpan',rig:rig('1392_stocky_military_surplus')},
  h:{name:'Hodan',emotion:'impatient',rig:rig('1436_tall_studio_artist')},
  k:{name:'Kenji',emotion:'deadpan',rig:rig('0435_plussize_punk')}
};
export const show=defineShow({slug:'second-fiddle',title:'SECOND FIDDLE',cast,accent:'#ff8a65'});
export const poster={synopsis:'A young violinist joins an orchestra in a drained swimming pool and sets out to take first chair from a man who plays it terribly. The man has his reasons.',genres:['Drama','Music'],at:24,x:640,tagline:'Somebody has to play the other part.'};

const CORAL='#ff7a59',CREAM='#fff3d9',AQUA='#8fd3cc',DEEP='#1f6f78',BRASS='#e8b64a',WOOD='#a3522b';
const shade=(a='#04202a90')=>R(0,0,1280,720,O(640,330,860,'#00000000','#00000000',a));
const grid=(x0,y0,x1,y1,step,color)=>D([
  ...Array.from({length:Math.floor((x1-x0)/step)+1},(_,i)=>`M${x0+i*step} ${y0} V${y1}`),
  ...Array.from({length:Math.floor((y1-y0)/step)+1},(_,i)=>`M${x0} ${y0+i*step} H${x1}`)
].join(' '),{fill:'none',stroke:color,strokeWidth:3});
const arch=(x,sky)=>G([D(`M${x} 150 V70 C${x} 2 ${x+150} 2 ${x+150} 70 V150Z`,{fill:sky,...line('#2b4a50',7)}),R(x+72,22,6,128,'#2b4a50'),R(x,88,150,6,'#2b4a50')]);
const bunting=y=>G([D(`M0 ${y} Q320 ${y+40} 640 ${y} Q960 ${y+40} 1280 ${y}`,{fill:'none',stroke:INK,strokeWidth:2}),...Array.from({length:20},(_,i)=>{const x=i*64+20,yy=y+Math.round(20*Math.sin((i%10)/10*Math.PI));return P([[x,yy],[x+28,yy],[x+14,yy+28]],[CORAL,BRASS,CREAM,'#6fbfb6'][i%4],line(INK,2))})]);
const ladder=x=>G([D(`M${x} 560 V150 C${x} 112 ${x+22} 112 ${x+22} 150 M${x+52} 560 V150 C${x+52} 112 ${x+74} 112 ${x+74} 150`,{fill:'none',stroke:'#dfe9ea',strokeWidth:9}),...[230,300,370,440,510].map(y=>R(x,y,52,9,'#dfe9ea',line(INK,2)))]);

// The pool: deck and windows above, tiled wall, lane stripes underfoot.
export function pool({concert=false,crowd=0,empty=false}={}){
  const sky=concert?'#16244a':'#cdeef2';
  const seat=i=>[30+(i%17)*76+(i>16?36:0),i>16?150:122];
  const at=(n,m,dy=0)=>Array.from({length:crowd},(_,i)=>i).filter(i=>i%m===n).map(i=>{const [x,y]=seat(i);return [x,y+dy]});
  const heads=crowd?[...['#3b3355','#5a3a4a','#2f4a58','#6a4a30'].map((c,n)=>D(dots(at(n,4,36),27),{fill:c})),...['#8a5a3c','#f0c9a0','#b97a50','#5d3b28','#e0ac80'].map((c,n)=>D(dots(at(n,5),17),{fill:c,...line(INK,2)}))]:[];
  return art(1280,720,[
    R(0,0,1280,190,concert?'#3a2a3c':'#e9d9b8'),...[80,330,800,1050].map(x=>arch(x,sky)),
    ...heads,
    R(0,172,1280,30,'#d9a066',line()),
    R(0,200,1280,392,V(0,200,0,592,concert?'#4c9c9c':AQUA,concert?'#24606c':'#4fa6a6')),
    grid(0,204,1280,590,56,concert?'#ffffff22':'#ffffff55'),
    R(0,230,1280,30,DEEP),
    ladder(1150),
    RR(36,292,150,66,8,CREAM,line()),T('DEEP END',111,320,24,'#b0362a'),T('2.4 m',111,346,20,INK),
    R(0,592,1280,128,V(0,592,0,720,'#bfe4df','#7fbab8')),R(0,588,1280,7,INK),
    ...[170,500,830,1160].map(x=>P([[x-14,595],[x+14,595],[x+(x-640)*.22+40,720],[x+(x-640)*.22-40,720]],'#1f5f6a')),
    ...(concert?[...Array.from({length:16},(_,i)=>{const x=40+i*80,y=214+Math.round(16*Math.sin((i%8)/8*Math.PI));return C(x,y,9,'#ffe39a',{...line(INK,2),anim:{type:'pulse',speed:.2+(i%5)*.04,amplitude:1.4}})}),E(640,520,520,260,O(640,520,520,'#ffe3a044','#ffe3a018','#ffe3a000'))]:empty?[]:[bunting(206)]),
    shade(concert?'#0a0c2a90':'#04202a70')
  ]);
}
// The old changing cubicles, now an instrument workshop.
export function workshop(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#e9d9b8','#b99f78')),
  ...[40,350,890].flatMap((x,i)=>[RR(x,60,270,540,8,['#ff7a59','#2f8f8f','#e8b64a'][i],line()),R(x+18,90,234,230,'#00000018'),C(x+238,370,12,CREAM,line(INK,2)),T(['CUBICLE 4','CUBICLE 5','CUBICLE 7'][i],x+135,130,26,CREAM)]),
  RR(660,90,200,250,8,'#8a5a3c',line()),...[0,1,2].map(i=>{const x=694+i*64;return G([E(x,220,22,28,'#c96a35',line(INK,2)),E(x,262,27,32,'#c96a35',line(INK,2)),R(x-4,140,8,66,INK),C(x,138,8,'#c96a35',line(INK,2))])}),
  T('STRINGS',760,120,24,CREAM),
  R(0,600,1280,120,'#6b8f8c'),R(0,596,1280,6,INK),grid(0,602,1280,718,58,'#ffffff30'),shade('#2a140a90')
]);}
export function outside(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,600,'#ffb08a','#ffe3b8')),
  RR(190,150,900,460,10,'#b9553f',line()),P([[160,160],[640,40],[1120,160]],'#2b5f66',line()),
  ...Array.from({length:13},(_,i)=>R(210,178+i*33,860,3,'#00000022')),
  RR(330,190,620,100,12,CREAM,line()),T('TARN STREET BATHS',640,256,56,DEEP,{maxWidth:580}),
  ...[250,940].map(x=>D(`M${x} 560 V410 C${x} 320 ${x+90} 320 ${x+90} 410 V560Z`,{fill:'#cdeef2',...line()})),
  D('M540 610 V420 C540 310 740 310 740 420 V610Z',{fill:'#2b5f66',...line()}),R(637,340,6,270,INK),C(615,480,9,BRASS),C(665,480,9,BRASS),
  RR(770,380,150,110,6,'#fffdf2',line()),T('NO SWIMMING',845,420,19,'#b0362a',{maxWidth:136}),T('(no water)',845,448,17,INK),T('REHEARSAL 7 PM',845,476,15,DEEP,{maxWidth:136}),
  R(0,606,1280,114,'#6d6a72'),R(0,602,1280,6,INK),shade('#3a0a1a60')
]);}
export function title(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#123f4a','#0a2129')),grid(0,0,1280,720,80,'#ffffff12'),
  ...[470,500,530].map((y,i)=>D(`M0 ${y} Q320 ${y-50} 640 ${y} Q960 ${y+50} 1280 ${y}`,{fill:'none',stroke:['#8fd3cc','#6fbfb6','#4fa6a6'][i],strokeWidth:5})),
  G([E(0,-48,54,48,WOOD,line()),E(0,40,68,62,WOOD,line()),R(-34,-30,68,52,WOOD),R(-7,-170,14,190,INK),C(0,-176,15,WOOD,line()),R(-22,44,44,8,CREAM),D('M-30 10 C-44 26 -16 34 -30 54 M30 10 C16 26 44 34 30 54',{fill:'none',stroke:INK,strokeWidth:5})],{transform:{x:220,y:370,scale:1.15}}),
  T('SECOND',726,286,132,'#05151a',{maxWidth:700}),T('SECOND',720,280,132,CREAM,{maxWidth:700}),T('FIDDLE',726,426,132,'#05151a',{maxWidth:700}),T('FIDDLE',720,420,132,CORAL,{maxWidth:700}),
  T('EPISODE ONE:  THE DEEP END',720,590,32,AQUA,{maxWidth:700}),shade('#00000070')
]);}
// Full-frame insert for letters and tallies. rows: [text, size, color].
export function card(rows,{paper='#fdf6e3',w=780,h=440,staff=false}={}){let y=(720-h)/2-70;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#2f6f76','#123038')),grid(0,0,1280,720,64,'#ffffff18'),RR(640-w/2,290-h/2,w,h,6,paper,line(INK,5)),
  ...(staff?[0,1,2,3,4].map(i=>R(640-w/2+40,300+i*9,w-80,2,'#55606a88')):[]),
  ...rows.map(([t,size,color=INK])=>{y+=size*1.5;return t.trim()?T(t,640,Math.round(y),size,color,{maxWidth:w-60}):null}).filter(Boolean),
  ...(staff?[[360,327],[430,318]].flatMap(([x,ny])=>[E(x,ny,9,7,INK),R(x+7,ny-32,3,32,INK)]):[])
]);}

// ---- props ----
// Violin seen from the front, chin end at the left, scroll at the right. Anchor is its body.
export const violin=()=>fx([R(14,-7,62,11,INK),C(80,-2,9,WOOD,line(INK,2)),E(-18,2,22,20,WOOD,line()),E(14,0,17,16,WOOD,line()),R(-20,-13,34,29,WOOD),R(-30,-3,70,5,INK),R(-18,-9,4,20,CREAM)]);
// Hanging by the neck from a hand. Anchor near the neck.
export const violinDown=()=>fx([C(0,-30,9,WOOD,line(INK,2)),R(-5,-24,10,52,INK),E(0,34,17,16,WOOD,line()),E(0,64,22,21,WOOD,line()),R(-13,36,26,28,WOOD),R(-9,58,18,5,CREAM)]);
export const bow=()=>fx([D('M0 0 L112 -52',{fill:'none',stroke:INK,strokeWidth:8}),D('M2 -1 L110 -51',{fill:'none',stroke:'#e9c48a',strokeWidth:4}),R(-6,-5,16,13,INK)]);
export const stand=()=>art(100,190,[R(46,56,8,126,'#2a2f36'),D('M50 170 L16 188 M50 170 L84 188',{fill:'none',stroke:'#2a2f36',strokeWidth:8}),P([[8,8],[92,8],[86,62],[14,62]],'#2a2f36',line()),P([[18,2],[82,2],[79,52],[21,52]],'#fffdf2',line(INK,2)),...[14,24,34].map(y=>R(28,y,44,3,'#6b737c'))]);
export const podium=()=>art(190,42,[RR(8,6,174,34,6,WOOD,line()),R(14,10,162,7,'#c97a4a')]);
export const baton=()=>fx([D('M0 0 L46 -40',{fill:'none',stroke:INK,strokeWidth:9}),D('M2 -2 L45 -39',{fill:'none',stroke:CREAM,strokeWidth:5}),C(0,0,8,'#c97a4a',line(INK,2))]);
export const timpani=()=>art(210,170,[D('M30 170 L52 100 M180 170 L158 100 M105 170 V120',{fill:'none',stroke:'#2a2f36',strokeWidth:10}),D('M12 46 C16 150 194 150 198 46Z',{fill:'#c9793f',...line()}),E(105,46,95,27,CREAM,line()),E(105,46,95,27,'none',{stroke:BRASS,strokeWidth:6})]);
export const bass=()=>art(150,360,[R(68,14,14,160,INK),C(75,20,17,WOOD,line()),E(75,190,44,42,WOOD,line()),E(75,276,62,62,WOOD,line()),R(44,202,62,48,WOOD),R(72,150,6,160,'#f6e7c4'),R(52,286,46,8,INK),D('M44 232 C30 250 62 258 44 282 M106 232 C120 250 88 258 106 282',{fill:'none',stroke:INK,strokeWidth:5}),R(72,336,6,24,INK)]);
export const bench=()=>art(560,190,[RR(16,40,528,150,6,'#9c6a44',line()),RR(4,20,552,32,8,'#c08a5a',line()),...[60,220,380].map(x=>RR(x,72,120,70,8,'#8a5a3c',line('#5d3a26',3))),C(470,14,11,'#f6f2e6',line(INK,2)),R(70,8,90,12,'#2a2f36')]);
export const letter=()=>fx([RR(-30,-42,60,78,3,'#fffdf2',line()),R(-21,-32,26,8,'#b0362a'),D('M-20 -14 H20 M-20 0 H18 M-20 14 H8',{fill:'none',stroke:'#7b8790',strokeWidth:4})]);
export const bandage=()=>fx([RR(-24,-22,48,44,16,'#fffdf2',line()),D('M-20 -8 L20 6 M-18 8 L18 -14',{fill:'none',stroke:'#c9d3d8',strokeWidth:4})]);
export const note=(c=CORAL)=>fx([E(0,0,13,10,c,line(INK,2)),R(9,-46,5,46,c),P([[14,-46],[32,-34],[26,-22],[14,-34]],c,line(INK,2))]);
