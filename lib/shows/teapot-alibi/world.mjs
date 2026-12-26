// THE TEAPOT ALIBI: cozy, fair-play mysteries in Little Wimbling. Cream, sage, mustard, plum; cross-stitch cards.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,line,dots}=draw;
const INK='#3a2438';

export const cast={
  d:{name:'Ida',emotion:'warm',rig:rig('0279_average_cottagecore')},
  b:{name:'Constable Plum',emotion:'confident',rig:rig('098_slim_knitwear')},
  h:{name:'Honor',emotion:'neutral',rig:rig('013_plussize_western')},
  l:{name:'Lionel',emotion:'shy',rig:rig('1774_petite_cottagecore')},
  p:{name:'Mrs. Gosling',emotion:'deadpan',rig:rig('1806_broad_cottagecore')},
  m:{name:'Monty',emotion:'warm',rig:rig('1754_average_cottagecore')}
};
export const show=defineShow({slug:'teapot-alibi',title:'THE TEAPOT ALIBI',cast,accent:'#e3a93b'});
export const poster={synopsis:'The show cake vanishes during a half-hour power cut, and a warm teapot gives one suspect a perfect alibi. Or does it? Solve it before the postmistress does.',genres:['Mystery','Cozy','Comedy'],at:65.95,x:640,tagline:'Feel the pot.'};

const edge=()=>R(0,0,1280,720,O(640,330,860,'#00000000','#00000000','#2a142890'));
const flakes=(n,h=520,x0=0,w=1280,y0=0)=>G(Array.from({length:Math.ceil(n/20)},(_,k)=>D(dots(Array.from({length:20},(_,j)=>{const i=k*20+j;return [x0+(i*379)%w,y0+(i*211)%h]}),3),{fill:'#fffdf4cc'})));

// ---- places ----
const cottage=(x,y,w,h,wall,roof='#8a4a5e')=>[
  R(x,y,w,h,wall,line(INK)),P([[x-22,y+6],[x+w/2,y-86],[x+w+22,y+6]],roof,line(INK)),
  P([[x-22,y+6],[x+w/2,y-86],[x+w+22,y+6],[x+w-6,y-8],[x+w/2,y-66],[x+6,y-8]],'#fffaf0'),
  RR(x+18,y+26,46,48,4,'#ffd98a',line(INK)),RR(x+w-64,y+26,46,48,4,'#ffd98a',line(INK)),RR(x+w/2-22,y+h-66,44,66,8,'#5f7a5a',line(INK))];
export function village(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#9d86a8','#f2cf9a')),E(240,520,520,170,'#a9b59a'),E(1040,540,600,190,'#93a488'),
  ...cottage(70,390,190,140,'#f3e3c3'),...cottage(320,420,170,120,'#e9c9b0','#6a5a7a'),...cottage(930,400,230,150,'#f0dcae'),
  // Church clock tower
  R(610,190,130,350,'#d8c7a8',line(INK)),P([[598,192],[675,80],[752,192]],'#6a5a7a',line(INK)),C(675,262,46,'#fff7e4',line(INK,5)),D('M675 262 V230 M675 262 H699',{fill:'none',stroke:INK,strokeWidth:6}),RR(650,440,50,100,22,'#8a4a5e',line(INK)),
  R(0,540,1280,180,V(0,540,0,720,'#fbf6ea','#d9d3df')),D('M560 720 C640 640 640 590 675 540',{fill:'none',stroke:'#cdbfa8',strokeWidth:44}),
  flakes(90),edge()
]);}
const bunting=(y)=>[D(`M0 ${y} Q320 ${y+50} 640 ${y} Q960 ${y+50} 1280 ${y}`,{fill:'none',stroke:INK,strokeWidth:3}),
  ...Array.from({length:19},(_,i)=>{const x=i*68+20,t=(x%640)/640,q=y+100*t*(1-t);return P([[x,q],[x+38,q],[x+19,q+44]],['#e3a93b','#8a4a5e','#7e9a78','#f6eedb'][i%4],line(INK,2))})];
export function hall({night=false}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,night?'#46405e':'#a9bb9c',night?'#2c2942':'#7f9579')),
  ...Array.from({length:14},(_,i)=>R(i*96+30,120,4,360,'#00000014')),
  ...[170,920].flatMap(x=>[RR(x,120,190,230,90,night?'#1d2342':'#cfe0ea',line(INK,8)),D(`M${x+95} 120 V350 M${x} 245 H${x+190}`,{fill:'none',stroke:INK,strokeWidth:6})]),
  RR(470,170,340,120,12,'#f6eedb',line(INK,5)),T('MIDWINTER SHOW',640,222,34,'#8a4a5e',{maxWidth:310}),T('Cakes . Jam . Vegetables',640,265,20,'#5f7a5a',{maxWidth:310}),
  ...bunting(34),R(0,480,1280,240,V(0,480,0,720,'#b5855a','#805838')),R(0,476,1280,6,INK),...[540,610,680].map(y=>R(0,y,1280,3,'#00000030')),edge()
]);}
export function post(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#e8c27a','#c2924f')),...Array.from({length:22},(_,i)=>R(i*60+20,0,14,490,'#ffffff1c')),
  // Pigeonholes
  RR(60,110,330,280,10,'#8a5a3c',line(INK)),...Array.from({length:12},(_,i)=>{const x=74+(i%4)*78,y=126+Math.floor(i/4)*84;return G([R(x,y,66,70,'#4f3022'),...(i%3?[RR(x+8,y+40,50,24,2,'#f6eedb',line(INK,2))]:[])])}),
  RR(520,96,300,90,10,'#8a4a5e',line(INK,4)),T('POST OFFICE',670,154,34,'#f6eedb',{maxWidth:270}),
  RR(910,110,280,240,8,'#cfe0ea',line('#8a5a3c',10)),E(1050,350,140,60,'#fffaf0'),flakes(20,200,916,268,116),D('M1050 110 V350',{fill:'none',stroke:'#8a5a3c',strokeWidth:8}),
  R(0,490,1280,230,'#7a4a3a'),R(0,486,1280,6,INK),edge()
]);}
const floor=(a,b)=>[R(0,500,1280,220,V(0,500,0,720,a,b)),R(0,496,1280,6,INK)];
export function montyRoom(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#8fa88a','#64805f')),...Array.from({length:60},(_,i)=>C((i*137)%1280,(i*89)%480,6,'#f6eedb26')),
  // Wood stove
  R(1086,0,34,330,'#2f2a36',line(INK)),RR(1010,320,200,190,16,'#3c3646',line(INK,4)),RR(1045,362,130,96,10,'#ff9a3c',{...line(INK,4),anim:{type:'flicker',speed:.7}}),D('M1075 362 V458 M1110 362 V458 M1145 362 V458',{fill:'none',stroke:INK,strokeWidth:7}),R(1030,510,14,30,INK),R(1176,510,14,30,INK),
  RR(1020,268,86,52,12,'#c46a4a',line(INK)),T('WOOD STOVE',1110,562,22,'#f6eedb'),
  // Honey shelf
  R(80,230,330,14,'#6b4a35',line(INK)),...[0,1,2,3].flatMap(i=>[RR(100+i*78,168,54,62,10,'#e3a93b',line(INK)),R(106+i*78,160,42,12,'#8a4a5e',line(INK,2))]),T('HONEY',245,282,30,'#f6eedb'),
  ...floor('#9b6b4a','#6f4632'),edge()
]);}
export function petRoom({lit=false}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,lit?'#b56b7e':'#5e4668',lit?'#8a4a5e':'#3a2c49')),...Array.from({length:9},(_,i)=>R(i*150+40,0,56,500,'#ffffff10')),
  RR(90,110,250,230,10,lit?'#cfe0ea':'#8d9ac0',line('#4f3022',12)),flakes(20,210,96,238,116),D('M215 110 V340 M90 225 H340',{fill:'none',stroke:'#4f3022',strokeWidth:8}),
  // Portraits and a clock
  ...[0,1,2].map(i=>G([E(930+i*100,190+(i%2)*40,38,48,'#f6eedb',line('#e3a93b',7)),C(930+i*100,180+(i%2)*40,13,'#6a5a7a'),E(930+i*100,213+(i%2)*40,22,16,'#6a5a7a')])),
  C(640,160,54,'#f6eedb',line('#4f3022',10)),D('M640 160 V126 M640 160 H664',{fill:'none',stroke:INK,strokeWidth:6}),
  ...(lit?[...bunting(30),RR(450,240,380,80,12,'#f6eedb',line(INK,4)),T('HAPPY 80th',640,296,48,'#8a4a5e',{maxWidth:350})]:[]),
  ...floor('#6b4a5a','#412c3a'),edge()
]);}
export function kitchen(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#f0dcae','#d3b277')),
  ...Array.from({length:16},(_,i)=>R(i*84+10,0,3,500,'#ffffff40')),...Array.from({length:6},(_,i)=>R(0,i*84+40,1280,3,'#ffffff40')),
  RR(470,96,230,190,8,'#cfe0ea',line('#7e9a78',12)),flakes(20,170,476,218,102),D('M585 96 V286',{fill:'none',stroke:'#7e9a78',strokeWidth:8}),
  // Socket and flex: this is an electric kettle kitchen
  RR(60,336,62,50,6,'#fffaf0',line(INK)),C(80,357,5,INK),C(102,357,5,INK),
  // Dresser
  RR(968,90,290,450,8,'#7e9a78',line(INK,4)),...[190,300].map(y=>R(984,y,258,12,'#5f7a5a',line(INK,2))),...[0,1,2].flatMap(i=>[E(1030+i*82,156,30,32,'#f6eedb',line(INK)),E(1030+i*82,156,16,17,'#8a4a5e')]),
  R(956,412,314,18,'#5f7a5a',line(INK)),...[0,1].map(i=>RR(984+i*136,444,124,80,6,'#6f8a69',line(INK))),
  ...floor('#b5855a','#805838'),edge()
]);}

// ---- cross-stitch sampler cards ----
const stitches=(x,y,w,h,step=28)=>{const pts=[];for(let i=x;i<=x+w;i+=step)pts.push([i,y],[i,y+h]);for(let j=y+step;j<y+h;j+=step)pts.push([x,j],[x+w,j]);
  return pts.map(([a,b],i)=>D(`M${a-7} ${b-7} L${a+7} ${b+7} M${a+7} ${b-7} L${a-7} ${b+7}`,{fill:'none',stroke:['#8a4a5e','#7e9a78','#e3a93b'][i%3],strokeWidth:4}));};
export function sampler(rows){let y=150;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#6a4a62','#3a2438')),E(640,330,520,300,'#c9925a',line(INK,8)),E(640,330,495,278,'#f6eedb'),
  RR(262,120,756,420,18,'#f6eedb',line('#c9925a',6)),...stitches(294,146,700,372),
  ...rows.map(([t,size,color='#3a2438'])=>{y+=size*1.45;return t.trim()?T(t,640,Math.round(y),size,color,{maxWidth:640}):null}).filter(Boolean)
]);}
export const title=()=>sampler([[' ',20],['THE',46,'#7e9a78'],['TEAPOT ALIBI',92,'#8a4a5e'],['~ a Little Wimbling mystery ~',34,'#5f7a5a'],['Episode one',30,'#b07d22']]);
export function clockFace(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#9d86a8','#f2cf9a')),R(360,0,560,720,'#d8c7a8',line(INK,5)),...Array.from({length:12},(_,i)=>R(380+(i%2)*90,40+i*60,150,4,'#00000022')),
  C(640,290,200,'#fff7e4',line(INK,12)),...Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return T(String(i||12),640+Math.round(160*Math.sin(a)),303-Math.round(160*Math.cos(a)),34,INK)}),
  D('M640 290 V150 M640 290 H750',{fill:'none',stroke:'#8a4a5e',strokeWidth:14}),C(640,290,16,INK),flakes(40,720),edge()
]);}
export function closeUp(bg='#d3b277'){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,bg,'#7a5a48')),R(0,520,1280,200,'#8a5a3c'),R(0,514,1280,8,INK),E(640,528,420,34,'#f6eedb88'),edge()
]);}

// ---- furniture and props ----
export const table=(cloth='#f6eedb',w=560)=>art(w,190,[R(30,30,18,160,'#6b4a35',line(INK)),R(w-48,30,18,160,'#6b4a35',line(INK)),P([[10,14],[w-10,14],[w,96],[0,96]],cloth,line(INK,3)),RR(4,4,w-8,22,8,cloth,line(INK,3)),
  ...Array.from({length:Math.floor(w/40)},(_,i)=>C(24+i*40,82,7,'#8a4a5e'))]);
const cakeShape=[RR(-74,-8,148,14,6,'#dfe6e9',line(INK)),RR(-60,-74,120,68,12,'#b9723a',line(INK)),R(-60,-46,120,9,'#f6eedb'),D('M-62 -62 C-62 -88 62 -88 62 -62 C50 -48 40 -66 26 -54 C12 -40 0 -64 -14 -54 C-30 -40 -40 -66 -62 -62Z',{fill:'#fffaf0',...line(INK)})];
const holly=[P([[-4,-88],[-36,-104],[-20,-90],[-34,-78]],'#4f7a4a',line(INK,2)),P([[4,-88],[36,-104],[20,-90],[34,-78]],'#4f7a4a',line(INK,2)),...[[-8,-90],[8,-90],[0,-100]].map(([x,y])=>C(x,y,8,'#c43a3a',line(INK,2)))];
export const cake=(decorated=true)=>fx([...cakeShape,...(decorated?holly:[])]);
export const emptyStand=()=>fx([RR(-74,-8,148,14,6,'#dfe6e9',line(INK)),...[[-30,-10],[8,-12],[36,-9],[-52,-9]].map(([x,y])=>C(x,y,5,'#b9723a'))]);
export const sunkCake=()=>fx([RR(-62,-6,124,10,5,'#dfe6e9',line(INK)),D('M-56 -6 L-52 -58 C-30 -62 -22 -20 0 -18 C22 -20 30 -62 52 -58 L56 -6Z',{fill:'#8a5030',...line(INK)}),D('M-30 -34 L-18 -20 M22 -30 L12 -18',{fill:'none',stroke:INK,strokeWidth:3})]);
export const teapot=(cosy=true)=>fx([D('M46 -46 C80 -52 72 -84 96 -88',{fill:'none',stroke:'#f6eedb',strokeWidth:15}),D('M-46 -58 C-92 -66 -92 -8 -44 -16',{fill:'none',stroke:'#f6eedb',strokeWidth:12}),
  E(0,-38,56,40,'#f6eedb',line(INK)),
  ...(cosy?[D('M-54 -6 C-70 -104 70 -104 54 -6Z',{fill:'#8a4a5e',...line(INK)}),D('M-52 -30 H52 M-42 -58 H42',{fill:'none',stroke:'#e3a93b',strokeWidth:8}),C(0,-84,14,'#e3a93b',line(INK,2))]:[E(0,-76,28,10,'#f6eedb',line(INK)),C(0,-90,8,'#8a4a5e',line(INK,2))])]);
export const kettle=()=>fx([D('M-34 -92 C-30 -130 34 -130 36 -92',{fill:'none',stroke:INK,strokeWidth:11}),P([[-38,-94],[38,-94],[48,-8],[-48,-8]],'#c9d3d8',line(INK)),P([[-40,-84],[-74,-98],[-42,-60]],'#c9d3d8',line(INK)),RR(-54,-10,108,14,6,'#3c3646'),C(24,-36,6,'#c43a3a'),D('M-54 -2 C-100 20 -130 -30 -160 -40',{fill:'none',stroke:INK,strokeWidth:6}),RR(-174,-54,26,26,4,'#3c3646')]);
export const notebook=()=>fx([RR(-30,-38,60,76,5,'#5f7a5a',line(INK)),R(-20,-28,40,56,'#fffaf0'),D('M-13 -14 H13 M-13 0 H13 M-13 14 H6',{fill:'none',stroke:'#7b8790',strokeWidth:4})]);
export const helmet=()=>fx([D('M-44 0 C-44 -68 44 -68 44 0Z',{fill:'#33406a',...line(INK)}),RR(-56,-6,112,14,7,'#33406a',line(INK)),C(0,-28,11,'#e3a93b',line(INK,2)),C(0,-58,7,'#e3a93b',line(INK,2))]);
export const cup=()=>fx([D('M18 -28 C40 -30 38 -4 16 -8',{fill:'none',stroke:'#f6eedb',strokeWidth:8}),P([[-22,-34],[22,-34],[14,0],[-14,0]],'#f6eedb',line(INK)),R(-18,-24,36,6,'#7e9a78')]);
export const marrow=()=>fx([E(0,-40,120,40,'#6f8f4a',line(INK,4)),D('M-90 -52 C-30 -68 40 -66 96 -48 M-100 -30 C-30 -20 40 -20 100 -32',{fill:'none',stroke:'#b9c878',strokeWidth:8}),R(114,-52,26,18,'#8a5a3c',line(INK))]);
export const plinth=()=>art(360,86,[RR(20,20,320,60,8,'#8a4a5e',line(INK)),RR(4,4,352,22,6,'#e3a93b',line(INK)),RR(90,36,180,32,5,'#f6eedb',line(INK,2)),T('PRIZE MARROW',180,59,21,INK,{maxWidth:165})]);
export const rosette=()=>fx([C(0,0,24,'#c43a3a',line(INK)),C(0,0,12,'#e3a93b'),P([[-14,18],[-24,56],[-4,44],[2,22]],'#c43a3a',line(INK,2)),P([[14,18],[24,56],[4,44],[-2,22]],'#c43a3a',line(INK,2))]);
