// KNIGHT'S MOVE: the stone chess tables under the linden, and the game nobody will finish.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;

export const cast={
  v:{name:'Vera',emotion:'neutral',rig:rig('1218_stocky_mechanic')},
  a:{name:'Anton',emotion:'shy',rig:rig('1506_slim_bohemian')},
  i:{name:'Gulya',emotion:'warm',rig:rig('0560_athletic_knitwear')},
  b:{name:'Bao',emotion:'neutral',rig:rig('0340_average_skate')},
  t:{name:'Ms. Tesfaye',emotion:'neutral',rig:rig('1167_athletic_coats')}
};
export const show=defineShow({slug:'knights-move',title:"KNIGHT'S MOVE",cast,accent:'#f0b24a'});
export const poster={synopsis:'A teenage skater makes the winning move in a chess game two old friends have refused to finish for eleven years.',genres:['Drama','Comedy','Family'],at:255.4,x:640,tagline:'Nobody touches table one.'};

const shade=(a='#24100a80')=>R(0,0,1280,720,O(640,330,860,'#00000000','#00000000',a));
const leaves=(list,colors)=>list.map(([x,y,r],i)=>C(x,y,r,colors[i%colors.length]));
const fallen=(n,y0,h,colors)=>Array.from({length:n},(_,i)=>E((i*311+40)%1280,y0+(i*67)%h,9,4,colors[i%colors.length]));

// The lawn: linden on the left, bandstand beyond, gravel path.
export function park({evening=false}={}){
  const gold=evening?['#b8652f','#96482c','#d08a34']:['#e0a63a','#c97b2e','#f0c255'];
  return art(1280,720,[
    R(0,0,1280,470,V(0,0,0,470,...(evening?['#4b4a78','#e88a5a']:['#a9d3d6','#f7e6c0']))),
    C(evening?1100:980,evening?300:120,52,evening?'#ffd08a':'#fff4cf'),
    D('M0 360 C200 280 380 340 560 320 C780 290 1000 350 1280 300 V470 H0Z',{fill:evening?'#6a5a55':'#9fb07a'}),
    // bandstand
    P([[790,238],[905,170],[1020,238]],'#a9503c',line()),R(897,148,16,26,'#a9503c'),R(800,238,210,16,'#f3e6cc',line()),...[0,1,2,3].map(i=>R(812+i*60,254,12,110,'#f3e6cc',line(INK,2))),R(798,362,214,30,'#c9a98a',line()),
    R(0,440,1280,280,V(0,440,0,720,evening?'#6d6a3c':'#93a457',evening?'#3f3f28':'#5f7038')),
    D('M520 720 C600 600 760 520 900 440 H980 C900 520 860 620 900 720Z',{fill:evening?'#8a6f55':'#d5bd94'}),
    // linden
    D('M40 640 C90 500 80 330 60 180 H150 C140 330 150 500 215 640Z',{fill:'#6b4632',...line()}),D('M110 300 C180 250 220 200 250 140',{fill:'none',stroke:'#6b4632',strokeWidth:20}),
    ...leaves([[20,70,100],[140,40,110],[260,80,90],[360,30,80],[80,160,70],[230,160,62],[450,10,60],[1230,40,100],[1140,0,80],[1290,130,70]],gold),
    ...fallen(26,520,190,gold),shade()
  ]);
}
// Close under the tree, for quiet talk.
export function underTree(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#e9c98a','#b77a48')),
  ...leaves([[60,40,130],[250,0,120],[430,50,90],[640,-20,100],[860,40,110],[1060,0,130],[1240,70,120],[160,140,60],[1140,170,70]],['#c97b2e','#e0a63a','#a9503c']),
  D('M80 720 C150 520 130 300 100 120 H270 C250 320 270 520 350 720Z',{fill:'#6b4632',...line()}),D('M160 200 V640 M215 260 V600',{fill:'none',stroke:'#54362699',strokeWidth:8}),
  R(380,360,900,18,'#8a5a3c',line()),R(380,400,900,18,'#8a5a3c',line()),...[0,1,2,3].map(i=>R(450+i*240,360,14,240,'#54362a')),
  R(0,600,1280,120,'#7c6a3c'),...fallen(34,610,100,['#e0a63a','#c97b2e','#a9503c']),shade()
]);}
export function bandstand(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#a9d3d6','#f7e6c0')),
  P([[140,170],[640,-40],[1140,170]],'#a9503c',line(INK,4)),R(160,170,960,34,'#f3e6cc',line()),
  ...Array.from({length:6},(_,i)=>R(200+i*170,204,30,330,'#f3e6cc',line())),
  R(150,500,980,26,'#f3e6cc',line()),...Array.from({length:30},(_,i)=>R(170+i*32,526,8,74,'#c9a98a')),R(150,596,980,20,'#c9a98a',line()),
  R(0,616,1280,104,'#8c9a52'),...fallen(20,630,80,['#e0a63a','#c97b2e']),shade()
]);}
// Gulya's shed of spare chair legs.
export function shed(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#8a6445','#4a3122')),...Array.from({length:12},(_,i)=>R(i*112,0,4,720,'#00000030')),
  ...[0,1].flatMap(k=>Array.from({length:6},(_,i)=>{const x=(k?880:90)+i*56;return G([RR(x,120+(i%3)*14,22,250,11,'#c99a66',line()),E(x+11,200+(i%3)*14,17,12,'#c99a66',line())])})),
  R(70,370,380,18,'#54362a',line()),R(860,370,380,18,'#54362a',line()),
  RR(100,420,220,110,10,'#f3e6cc',line()),T('SPARE',210,468,38,'#54362a'),T('HORSES',210,512,38,'#54362a'),shade('#10060aa0')
]);}
export function hedge(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#a9d3d6','#f7e6c0')),...leaves(Array.from({length:14},(_,i)=>[i*100,380+(i%2)*30,95]),['#55723f','#69864a']),
  R(0,430,1280,290,'#55723f'),RR(900,210,260,150,10,'#2f5d4a',line()),T('PARKS',1030,268,44,'#f3e6cc'),T('DEPARTMENT',1030,320,28,'#f3e6cc'),R(1020,360,20,120,'#54362a'),shade()
]);}
export function title(episode){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#2f4a3c','#16241d')),
  ...Array.from({length:40},(_,i)=>(Math.floor(i/20)+i)%2?null:R((i%20)*64,Math.floor(i/20)*64,64,64,'#f3e6cc22')).filter(Boolean),
  ...leaves([[120,600,26],[1150,560,34],[1080,150,22],[190,190,30],[260,640,18]],['#e0a63a','#c97b2e']),
  G([knightShape('#f0b24a')],{transform:{x:640,y:190,scale:3}}),
  T("KNIGHT'S MOVE",640,390,124,'#f3e6cc',{maxWidth:980}),R(390,420,500,6,'#f0b24a'),T(episode.toUpperCase(),640,478,38,'#f0b24a',{maxWidth:900}),T('THE LINDEN CHESS CLUB',640,532,24,'#cfe0cf')
]);}
// Full-frame paper insert. rows: [text,size,color]
export function card(rows,{paper='#f6eed8',w=780,h=440}={}){let y=(720-h)/2-70;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#5f7038','#2f3a1e')),RR(640-w/2,290-h/2,w,h,8,paper,line(INK,6)),
  ...rows.map(([t,size,color='#26343b'])=>{y+=size*1.55;return T(t,640,Math.round(y),size,color,{maxWidth:w-60})}),shade()
]);}

// ---- chess ----
function knightShape(fill,stroke=INK){return D('M-15 22 C-14 6 -4 2 0 -6 C-8 -2 -14 6 -21 0 C-18 -8 -10 -14 -6 -20 L-4 -29 L3 -22 C18 -18 22 0 17 22Z',{fill,stroke,strokeWidth:2.5});}
function piece(k,white){
  const f=white?'#fdf6e3':'#2b2430',s=white?INK:'#e8d9b8',o={stroke:s,strokeWidth:2.5};
  const base=RR(-18,18,36,8,3,f,o);
  if(k==='N')return [knightShape(f,s),base];
  if(k==='P')return [P([[-11,18],[-5,-4],[5,-4],[11,18]],f,o),C(0,-10,9,f,o),base];
  if(k==='R')return [P([[-14,18],[-12,-12],[-17,-12],[-17,-24],[-8,-24],[-8,-18],[-4,-18],[-4,-24],[4,-24],[4,-18],[8,-18],[8,-24],[17,-24],[17,-12],[12,-12],[14,18]],f,o),base];
  if(k==='B')return [D('M-9 18 C-20 -4 -6 -16 0 -23 C6 -16 20 -4 9 18Z',{fill:f,...o}),C(0,-25,4,f,o),base];
  if(k==='Q')return [P([[-13,18],[-19,-18],[-8,-4],[0,-25],[8,-4],[19,-18],[13,18]],f,o),base];
  return [P([[-12,18],[-17,-8],[17,-8],[12,18]],f,o),R(-3,-27,6,19,f,o),R(-10,-22,20,6,f,o),base];
}
export const POS=[['g1','K',1],['c1','R',1],['f2','P',1],['g2','P',1],['h2','P',1],['h8','K',0],['g8','R',0],['b2','Q',0],['c6','B',0],['a6','P',0],['g7','P',0],['h7','P',0]];
export const square=s=>({x:416+(s.charCodeAt(0)-97)*56+28,y:56+(8-Number(s[1]))*56+28});
// Top-down diagram. The knight is a separate prop so it can move.
export function diagram({mark=null,caption='TABLE ONE  -  WHITE TO MOVE'}={}){
  return art(1280,720,[
    R(0,0,1280,720,V(0,0,0,720,'#8d8a80','#55534c')),RR(392,32,496,496,14,'#6b4632',line(INK,5)),R(416,56,448,448,'#ecd9ad'),
    ...Array.from({length:64},(_,n)=>{const x=n%8,y=Math.floor(n/8);return (x+y)%2?R(416+x*56,56+y*56,56,56,'#a8744a'):null}).filter(Boolean),
    ...(mark?mark.map(s=>R(square(s).x-28,square(s).y-28,56,56,'#f0b24a88',{stroke:'#f0b24a',strokeWidth:4})):[]),
    ...POS.map(([s,k,w])=>G(piece(k,w),{transform:{...square(s)}})),
    ...caption.split('  -  ').map((t,i)=>T(t,214,270+i*40,28,'#fdf6e3',{maxWidth:300})),shade()
  ]);
}
export const knight=()=>fx(piece('N',1));
// The stone table, with the board seen at a slant.
export const table=({covered=false,board=true}={})=>art(300,200,[
  P([[105,60],[195,60],[215,196],[85,196]],'#9a968a',line()),E(150,194,90,8,'#6f6b62'),
  RR(10,44,280,30,8,'#b9b4a6',line()),P([[10,48],[36,18],[264,18],[290,48]],'#d5d0c0',line()),
  ...(board?[P([[78,46],[96,22],[204,22],[222,46]],'#ecd9ad',line(INK,2)),...[0,1,2].flatMap(r=>[0,1,2,3].map(c=>R(98+c*28+(r%2)*14-r*3,24+r*7,14,7,'#a8744a'))),
    ...(covered?[]:[[104,'#fdf6e3'],[126,'#2b2430'],[160,'#fdf6e3'],[184,'#2b2430'],[200,'#2b2430']].map(([x,f],i)=>G([P([[-6,0],[-3,-20],[3,-20],[6,0]],f,line(INK,1.5)),C(0,-22,5,f,line(INK,1.5))],{transform:{x,y:36+(i%2)*6}})))]:[]),
  ...(covered?[D('M60 48 C70 8 110 -2 150 2 C200 -4 236 14 244 48 L232 56 C200 44 100 44 72 58Z',{fill:'#8e3b3b',...line()}),T('DO NOT TOUCH',150,32,17,'#fdf6e3')]:[])
]);
export const skateboard=()=>fx([RR(-56,-10,112,14,7,'#2f8f8a',line()),C(-36,11,9,'#f0b24a',line()),C(36,11,9,'#f0b24a',line())]);
export const phone=()=>fx([RR(-17,-30,34,58,7,'#1b2229'),R(-12,-23,24,42,'#9fd8ff'),C(0,23,3,'#c9d3d8')]);
export const thermos=()=>fx([RR(-19,-36,38,72,9,'#a9503c',line()),R(-19,-12,38,10,'#f3e6cc'),RR(-13,-50,26,16,4,'#c9d3d8',line())]);
export const bowl=()=>fx([D('M-30 -6 C-28 30 28 30 30 -6Z',{fill:'#f3e6cc',...line()}),E(0,-6,30,9,'#d08a34',line()),D('M-8 -20 C-18 -34 2 -38 -8 -52 M10 -20 C0 -34 20 -38 10 -52',{fill:'none',stroke:'#ffffffaa',strokeWidth:4,anim:{type:'steam',speed:.6}})]);
export const cup=()=>fx([D('M14 -8 C32 -8 30 14 12 14',{fill:'none',stroke:'#f3e6cc',strokeWidth:7}),RR(-17,-18,34,42,6,'#f3e6cc',line()),R(-17,-6,34,9,'#2f5d4a')]);
export const notice=()=>fx([RR(-32,-42,64,84,4,'#fffdf2',line()),R(-24,-34,48,12,'#2f5d4a'),D('M-22 -10 H22 M-22 4 H16 M-22 18 H22',{fill:'none',stroke:'#7b8790',strokeWidth:4})]);
export const logbook=()=>fx([RR(-36,-44,72,88,5,'#2f5d4a',line()),R(-36,-44,12,88,'#1d3b2f'),T('LOG',6,4,19,'#f3e6cc')]);
export const chairHorse=()=>art(150,190,[RR(30,150,90,32,8,'#8a5a3c',line()),RR(56,66,38,90,14,'#c99a66',line()),E(75,100,30,10,'#c99a66',line()),E(75,128,26,9,'#c99a66',line()),G([knightShape('#c99a66')],{transform:{x:75,y:48,scale:1.7}}),C(83,32,3,INK)]);
export const horseSmall=()=>fx([RR(-9,-4,18,30,6,'#c99a66',line(INK,2)),G([knightShape('#c99a66')],{transform:{x:0,y:-18,scale:.8}})]);
export function horseInsert(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#d5d0c0','#8d8a80')),R(0,470,1280,250,'#9a968a'),E(640,480,190,26,'#00000033'),
  G([RR(-90,70,180,60,16,'#8a5a3c',line(INK,4)),RR(-40,-90,80,170,28,'#c99a66',line(INK,4)),E(0,-30,62,20,'#c99a66',line(INK,4)),E(0,30,54,18,'#c99a66',line(INK,4)),G([knightShape('#c99a66')],{transform:{x:0,y:-140,scale:3.6}}),C(16,-172,6,INK)],{transform:{x:640,y:348}}),
  T('THE LEFT KNIGHT',260,300,34,'#26343b'),T('(formerly a chair)',260,344,26,'#26343b'),shade()
]);}
// The park clock.
export function clockInsert(h,m){const hand=(turn,len,w)=>{const a=turn*Math.PI*2;return D(`M640 285 L${Math.round(640+len*Math.sin(a))} ${Math.round(285-len*Math.cos(a))}`,{fill:'none',stroke:INK,strokeWidth:w});};
  return art(1280,720,[
    R(0,0,1280,720,V(0,0,0,720,'#4b4a78','#e88a5a')),...leaves([[80,80,120],[1210,60,140],[1130,200,80]],['#96482c','#b8652f']),
    R(614,470,52,250,'#2f5d4a',line()),C(640,285,210,'#2f5d4a',line(INK,5)),C(640,285,182,'#fdf6e3',line()),
    ...Array.from({length:12},(_,i)=>{const a=i/12*Math.PI*2;return T(String(i||12),Math.round(640+146*Math.sin(a)),Math.round(297-146*Math.cos(a)),32,INK)}),
    hand((h%12+m/60)/12,96,14),hand(m/60,138,8),C(640,285,13,'#a9503c',line()),shade()
  ]);
}
export const stampMark=()=>fx([RR(-190,-44,380,88,12,'none',{stroke:'#a3241dcc',strokeWidth:9}),T('APPROVED',0,20,58,'#a3241d',{maxWidth:350})]);
