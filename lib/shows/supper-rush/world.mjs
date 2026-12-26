// SUPPER RUSH: a teatime cooking contest. Three cooks, one hour, two judges, one stick of butter.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;

export const cast={
  h:{name:'Dex',emotion:'confident',rig:rig('0838_petite_knitwear')},
  j:{name:'Chef Barnaby',emotion:'deadpan',rig:rig('0274_stocky_studio_artist')},
  o:{name:'Judge Ottoline',emotion:'neutral',rig:rig('1878_petite_retrofuturist')},
  b:{name:'Bev',emotion:'deadpan',rig:rig('0656_tall_barista')},
  n:{name:'Nico',emotion:'nervous',rig:rig('161_slim_athletic')},
  t:{name:'Captain Tobi',emotion:'confident',rig:rig('1824_tall_sports')}
};
export const show=defineShow({slug:'supper-rush',title:'SUPPER RUSH',cast,accent:'#ffb52e'});
export const poster={synopsis:'Three home cooks have one hour to make the dish they owe somebody. The pantry held twelve sticks of butter this morning. Now it holds one.',genres:['Reality','Competition','Comedy'],at:53,x:640,tagline:'One hour. One butter.'};

const shade=(a='#1a0618a0')=>R(0,0,1280,720,O(640,320,860,'#00000000','#00000000',a));
const wall=(a,b)=>R(0,0,1280,720,V(0,0,0,720,a,b));
// A copper pan hanging by its handle.
const pan=(x,y,r)=>G([R(x-5,y,10,46,'#8a4a2a',line(INK,2)),C(x,y+46+r,r,'#d9834a',line()),C(x,y+46+r,r*.62,'#eaa066')]);
const bulbs=(y,n,x0,dx)=>Array.from({length:n},(_,i)=>C(x0+i*dx,y,7,i%2?'#ffe9a4':'#ffb52e',{anim:{type:'pulse',speed:.3,amplitude:1.2,phase:i%3*.3}}));
// The sign: an egg timer between two words.
const timer=(x,y,s=1)=>G([RR(-30,-46,60,10,4,'#ffb52e',line()),RR(-30,36,60,10,4,'#ffb52e',line()),P([[-24,-36],[24,-36],[4,0],[24,36],[-24,36],[-4,0]],'#cfeee4',line()),P([[-15,-24],[15,-24],[0,-2]],'#ff6b57'),P([[-18,36],[18,36],[0,18]],'#ff6b57')],{transform:{x,y,scale:s}});

// The competition kitchen.
export function arena({sign=true,dim=false}={}){return art(1280,720,[
  wall('#5b2a55','#3b1a3c'),
  ...Array.from({length:17},(_,i)=>R(i*80+18,0,8,360,'#ffffff10')),
  // Tiled splashback
  R(0,330,1280,230,'#ffcf5c',line()),...Array.from({length:4},(_,i)=>R(0,372+i*46,1280,3,'#d99b2b')),...Array.from({length:21},(_,i)=>R(i*64+20,330,3,230,'#d99b2b')),
  // Pan rails
  R(40,92,330,10,'#c9b28a',line()),pan(90,96,34),pan(175,96,26),pan(255,96,40),pan(335,96,22),
  R(910,92,330,10,'#c9b28a',line()),pan(950,96,24),pan(1030,96,42),pan(1125,96,28),pan(1200,96,30),
  ...(sign?[RR(430,62,420,170,85,'#2a1030',line('#ff6b57',8)),timer(640,147,1.25),T('SUPPER',520,162,44,'#ffe9c4',{maxWidth:150}),T('RUSH',760,162,44,'#ffe9c4',{maxWidth:150}),...bulbs(48,11,440,40)]:[]),
  // Ovens
  ...[90,1030].flatMap(x=>[RR(x,380,160,180,10,'#e8e1d2',line()),RR(x+18,422,124,96,8,'#3a2430',line()),E(x+80,500,46,14,'#ff9a3c'),C(x+36,400,8,'#ff6b57',line(INK,2)),C(x+124,400,8,'#ff6b57',line(INK,2))]),
  // Floor
  R(0,560,1280,160,'#e96a5a'),...Array.from({length:36},(_,i)=>R((i%12)*112+(Math.floor(i/12)%2)*56-30,560+Math.floor(i/12)*54,56,54,'#fbe6c8')),R(0,556,1280,7,INK),
  ...(dim?[R(0,0,1280,720,'#140a3090')]:[]),
  shade()
]);}
// The judges' corner: velvet and a gong.
export function dais(){return art(1280,720,[
  wall('#7a1f3d','#4a0f2a'),
  ...Array.from({length:14},(_,i)=>E(i*100+20,260,34,330,'#00000026')),
  R(0,0,1280,66,'#3a0a20',line()),...Array.from({length:13},(_,i)=>E(i*106+30,66,56,26,'#3a0a20',line())),
  C(1100,250,86,'#e8b63f',line(INK,4)),C(1100,250,56,'#c9932a'),C(1100,250,18,'#e8b63f',line(INK,2)),D('M990 380 V140 H1210 V380',{fill:'none',stroke:'#8a5a2a',strokeWidth:14}),
  RR(90,130,190,230,95,'#e8b63f',line(INK,4)),RR(106,146,158,198,79,'#2a1030'),timer(185,244,1.5),
  timer(640,150,.9),T('THE TASTING',640,236,30,'#ffcf5c'),
  R(0,600,1280,120,'#2a0d1e'),R(0,596,1280,6,INK),shade()
]);}
// The pantry, with the butter shelf in the middle.
export function pantry(){const jar=(x,y,c)=>G([RR(x,y-62,48,62,10,c,line()),RR(x+6,y-74,36,14,4,'#c9b28a',line(INK,2)),RR(x+9,y-42,30,20,3,'#fbe6c8')]);
  return art(1280,720,[
  wall('#2f6b5e','#1c423c'),
  ...[180,330].flatMap(y=>[...Array.from({length:6},(_,i)=>jar(60+i*66,y,['#ff6b57','#ffcf5c','#cfeee4'][(i+y/150)%3])),...Array.from({length:6},(_,i)=>jar(850+i*66,y,['#cfeee4','#ff9a3c','#ffcf5c'][(i+y/150)%3])),R(40,y,1200,14,'#8a5a3a',line())]),
  RR(470,110,340,300,14,'#e8f4f0',line(INK,5)),R(488,240,304,10,'#9fc4bd',line(INK,2)),R(488,360,304,10,'#9fc4bd',line(INK,2)),
  RR(540,128,200,40,8,'#2a1030'),T('BUTTER',640,156,28,'#ffcf5c'),
  RR(60,440,1160,140,10,'#8a5a3a',line()),...Array.from({length:4},(_,i)=>RR(90+i*285,462,250,96,8,'#a8714a',line())),
  R(0,600,1280,120,'#3a2430'),shade()
]);}
// The confessional booth. One wallpaper per cook.
export function booth(a,b,label){return art(1280,720,[
  wall(a,b),
  ...Array.from({length:15},(_,i)=>timer((i%5)*270+40+(Math.floor(i/5)%2)*135,Math.floor(i/5)*200+80,.55)),
  R(0,0,1280,720,'#1a0618'+'55'),
  RR(150,130,250,120,14,'#fbe6c8',line(INK,5)),T(label,275,202,34,'#2a1030',{maxWidth:220}),
  C(1070,180,22,'#ff4a3c',{...line(INK,4),anim:{type:'blink',speed:.6}}),T('REC',1070,242,26,'#fbe6c8'),
  shade()
]);}
export function title(episode){return art(1280,720,[
  wall('#ff6b57','#b8324a'),...Array.from({length:12},(_,i)=>P([[640,330],[640+Math.round(1100*Math.cos(i*.5236)),330+Math.round(1100*Math.sin(i*.5236))],[640+Math.round(1100*Math.cos(i*.5236+.26)),330+Math.round(1100*Math.sin(i*.5236+.26))]],'#ffffff14')),
  RR(190,110,900,450,60,'#2a1030',line('#ffcf5c',10)),timer(640,210,1.6),
  T('SUPPER RUSH',646,394,128,'#05010a',{maxWidth:840}),T('SUPPER RUSH',640,388,128,'#ffcf5c',{maxWidth:840}),
  R(340,424,600,6,'#cfeee4'),T(episode,640,484,34,'#fbe6c8',{maxWidth:820}),...bulbs(136,20,240,42),...bulbs(534,20,240,42)
]);}
// Recipe-card insert. rows: [text, size, color].
export function card(rows){let y=92;return art(1280,720,[
  wall('#2f6b5e','#16332f'),RR(250,80,780,440,18,'#fbf0d6',line(INK,6)),R(250,132,780,6,'#ff6b57'),
  ...Array.from({length:7},(_,i)=>R(280,186+i*48,720,2,'#9bc4d4aa')),timer(316,110,.5),timer(964,110,.5),
  ...rows.map(([t,size,color='#2a1030'])=>{y+=size*1.55;return T(t,640,Math.round(y),size,color,{maxWidth:700})}),shade()
]);}

// ---- props ----
// A cook's station; the colour says whose it is.
export const station=(color,name)=>art(270,190,[RR(10,30,250,156,10,color,line(INK,4)),RR(0,8,270,30,8,'#e8e1d2',line(INK,4)),RR(34,54,202,112,8,'#00000030'),RR(72,88,126,40,8,'#fbf0d6',line()),T(name,135,117,28,'#2a1030',{maxWidth:112}),C(36,54,5,'#fbf0d6'),C(234,54,5,'#fbf0d6')]);
export const judgeTable=()=>art(720,190,[RR(16,26,688,164,8,'#fbf0d6',line(INK,4)),...Array.from({length:11},(_,i)=>E(48+i*62,168,28,20,'#e9d5ab')),RR(0,6,720,34,10,'#fffaf0',line(INK,4)),R(16,52,688,12,'#ffcf5c'),
  RR(96,84,210,44,8,'#2a1030',line()),T('CHEF BARNABY',201,114,24,'#ffcf5c',{maxWidth:190}),RR(414,84,210,44,8,'#2a1030',line()),T('OTTOLINE',519,114,24,'#ffcf5c',{maxWidth:190})]);
const stick=(x,y)=>[RR(x-42,y-18,84,36,5,'#ffe27a',line()),RR(x-20,y-18,40,36,2,'#fbf0d6',line(INK,2)),R(x-20,y-4,40,8,'#ff6b57')];
export const butter=()=>fx(stick(0,0));
export const bigButter=()=>fx([E(0,32,120,20,'#ffffff',line()),RR(-90,-30,180,58,8,'#ffe27a',line(INK,4)),RR(-40,-30,80,58,3,'#fbf0d6',line()),T('BUTTER',0,8,20,'#c23b3b',{maxWidth:70}),E(0,-6,150,88,O(0,-6,150,'#ffe9a455','#ffe9a418','#ffe9a400'))]);
export const butterPile=()=>art(320,190,[...[0,1,2,3].flatMap(i=>stick(58+i*68,166)),...[0,1,2,3].flatMap(i=>stick(70+i*62,128)),...[0,1,2].flatMap(i=>stick(100+i*66,90))]);
export const halfButter=()=>fx([RR(-24,-16,48,32,5,'#ffe27a',line()),R(-24,-4,48,8,'#ff6b57')]);
const steam=(x,y)=>[0,1,2].map(i=>D(`M${x-24+i*24} ${y} c -12 -14 12 -24 0 -40`,{fill:'none',stroke:'#ffffffaa',strokeWidth:6,anim:{type:'float',speed:.6,amplitude:5,phase:i*.3}}));
export const pot=()=>art(130,130,[...steam(65,52),RR(16,58,98,68,10,'#3a6ea5',line(INK,4)),RR(8,54,114,16,6,'#5a8ec5',line()),RR(0,76,22,14,6,'#2a4e75',line()),RR(108,76,22,14,6,'#2a4e75',line())]);
export const boil=()=>fx([...[[-50,10],[-24,-22],[6,-34],[34,-18],[56,14],[-44,44],[48,48]].map(([x,y],i)=>C(x,y,13+i%3*4,'#f3d9a4',{...line(INK,2),anim:{type:'float',speed:.8,amplitude:6,phase:i*.13}})),...steam(0,-40)]);
export const bowl=()=>fx([D('M-44 -6 C-40 40 40 40 44 -6Z',{fill:'#cfeee4',...line(INK,4)}),E(0,-6,44,12,'#ffe9a4',line(INK,3))]);
export const splitBowl=()=>fx([D('M-44 -6 C-40 40 40 40 44 -6Z',{fill:'#cfeee4',...line(INK,4)}),E(0,-6,44,12,'#e8b63f',line(INK,3)),...[[-24,-7],[-6,-3],[12,-9],[27,-5],[2,-10]].map(([x,y])=>C(x,y,5,'#fffaf0',line('#a87a20',2)))]);
export const whisk=()=>fx([RR(-6,6,12,40,5,'#ff6b57',line()),D('M0 8 C-30 -20 -16 -52 0 -52 C16 -52 30 -20 0 8 C-12 -20 -8 -52 0 -52 C8 -52 12 -20 0 8',{fill:'none',stroke:'#c9d3d8',strokeWidth:4})]);
export const torch=()=>fx([RR(-16,-6,32,56,8,'#3a6ea5',line()),RR(-9,-26,18,22,4,'#c9d3d8',line()),RR(-6,4,30,12,4,'#e8b63f',line(INK,2))]);
export const flame=()=>fx([D('M0 10 C-34 -10 -18 -44 0 -78 C6 -50 36 -34 20 -4 C14 8 8 10 0 10Z',{fill:'#ff7a2c',...line(INK,2),anim:{type:'flicker',speed:1.2}}),D('M2 6 C-14 -6 -8 -24 2 -42 C6 -26 18 -18 12 -4Z',{fill:'#ffe27a'}),E(0,-30,70,70,O(0,-30,70,'#ffb52e66','#ffb52e20','#ffb52e00'))]);
export const smoke=()=>fx([[-20,0,30],[22,-18,36],[-10,-52,42],[30,-70,30]].map(([x,y,r],i)=>C(x,y,r,'#9a8fa0aa',{anim:{type:'float',speed:.5,amplitude:7,phase:i*.25}})));
export const toast=()=>fx([RR(-38,-34,76,70,14,'#c98a3c',line(INK,4)),RR(-28,-24,56,50,8,'#f0c064'),D('M-30 20 q10 22 20 4 q8 26 22 2 q8 14 18 -4',{fill:'#ffcf5c',...line(INK,2)}),...[-12,8].map(x=>D(`M${x} -20 V20`,{fill:'none',stroke:'#7a4a1c',strokeWidth:5}))]);
export const tart=()=>fx([D('M-52 -2 L-42 26 H42 L52 -2Z',{fill:'#c98a3c',...line(INK,4)}),E(0,-4,52,14,'#f0c064',line(INK,3)),E(0,-5,38,8,'#a8661f'),C(8,-10,8,'#ff6b57',line(INK,2))]);
export const stew=()=>fx([...steam(0,-22),D('M-56 -6 C-50 40 50 40 56 -6Z',{fill:'#3a6ea5',...line(INK,4)}),E(0,-6,56,15,'#a8522a',line(INK,3)),...[[-24,-8],[2,-4],[26,-9]].map(([x,y])=>C(x,y,7,'#ffb52e',line(INK,2)))]);
export const spoon=()=>fx([RR(-5,-6,10,54,4,'#c9d3d8',line(INK,2)),E(0,-20,15,20,'#c9d3d8',line())]);
export const hourCard=(text)=>fx([RR(-90,-38,180,76,14,'#2a1030',line('#ffcf5c',5)),T(text,0,14,36,'#ffe9c4',{maxWidth:160})]);
export const bell=()=>fx([E(0,22,32,7,'#4a2f22'),D('M-28 20 C-28 -16 28 -16 28 20Z',{fill:'#e8c257',...line()}),C(0,-10,6,'#e8c257',line(INK,2))]);
export const napkin=()=>fx([P([[-30,-26],[30,-20],[24,28],[-34,22]],'#fffaf0',line()),D('M-22 -8 H18 M-22 6 H12',{fill:'none',stroke:'#7b8790',strokeWidth:4})]);
export const lamp=()=>fx([E(0,0,240,200,O(0,0,240,'#ffe9a466','#ffe9a418','#ffe9a400'))]);
