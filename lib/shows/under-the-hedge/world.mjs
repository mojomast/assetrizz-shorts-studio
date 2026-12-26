// UNDER THE HEDGE: a very small wildlife series made in one very ordinary back garden.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

export const cast={
  h:{name:'Hollis',emotion:'warm',rig:rig('1491_broad_outdoor')},
  b:{name:'Bex',emotion:'deadpan',rig:rig('0351_stocky_outdoor')},
  s:{name:'Suki',emotion:'neutral',rig:rig('0893_athletic_knitwear')},
  q:{name:'Mrs. Quill',emotion:'warm',rig:rig('0791_tall_cottagecore')}
};
export const show=defineShow({slug:'under-the-hedge',title:'UNDER THE HEDGE',cast,accent:'#e9b44c'});
export const poster={synopsis:'A wildlife presenter and a two-person crew wait in Mrs. Quill’s back garden for a hedgehog who is never late. Tonight he is late.',genres:['Documentary','Comedy','Nature'],at:40,x:640,tagline:'Nature. Very nearby.'};

const fill=(c,w=6)=>({fill:'none',stroke:c,strokeWidth:w});
const shade=(a='#08101ab0')=>R(0,0,1280,720,O(640,330,860,'#00000000','#00000000',a));
const at=(n,x0,y0,w,h,a=433,b=277)=>Array.from({length:n},(_,i)=>[x0+(i*a)%w,y0+(i*b)%h]);
const speckle=(n,x0,y0,w,h,r,color)=>G(Array.from({length:Math.ceil(n/20)},(_,i)=>D(dots(at(n,x0,y0,w,h).slice(i*20,i*20+20),r),{fill:color})));
const leaf=(x,y,s,c,rot=0)=>{const co=Math.cos(rot*Math.PI/180),si=Math.sin(rot*Math.PI/180);
  const pt=(u,v)=>`${Math.round(x+(u*co-v*si)*s)} ${Math.round(y+(u*si+v*co)*s)}`;
  return D(`M${pt(0,0)} C${pt(20,-34)} ${pt(66,-34)} ${pt(92,0)} C${pt(66,34)} ${pt(20,34)} ${pt(0,0)}Z`,{fill:c,stroke:INK,strokeWidth:3});};
const hedge=(y,h,dark,light,n=60)=>[R(0,y,1280,h,dark),...at(n,0,y-14,1240,Math.max(20,h-20),197,89).map(([x,yy],i)=>E(x+20,yy+14,34,24,i%3?light:dark,line('#14301f',2)))];

// The garden: house and back door left, shed right, fence and hedge behind, lawn in front.
export function garden({night=false,door=false}={}){
  const sky=night?['#0e1838','#2b3a63']:['#9fd0e0','#f3e3b8'];
  return art(1280,720,[
    R(0,0,1280,470,V(0,0,0,470,sky[0],sky[1])),
    ...(night?[speckle(60,0,0,1280,220,2,'#ffffffbb'),C(930,90,38,'#f4efd2')]:[C(1010,90,46,'#ffdd73'),E(640,110,90,24,'#ffffffcc'),E(700,96,60,26,'#ffffffcc')]),
    ...Array.from({length:22},(_,i)=>P([[i*60,250],[i*60+28,232],[i*60+56,250],[i*60+56,450],[i*60,450]],night?'#4a3b35':'#b98a5c',line(night?'#1d1614':'#5d3d24',3))),
    ...hedge(392,90,night?'#14301f':'#3f7a3c',night?'#224a2c':'#62a04a',46),
    R(0,470,1280,250,V(0,470,0,720,night?'#24442c':'#7fae48',night?'#122719':'#4f7f30')),
    speckle(100,0,490,1280,220,3,night?'#34603a':'#a8cf5e'),
    // Kitchen end of the house
    R(0,70,250,520,night?'#5a3a34':'#c4694c',line()),...Array.from({length:12},(_,i)=>R(0,100+i*40,250,3,'#00000030')),
    P([[0,20],[282,88],[0,88]],night?'#2b2630':'#6b5a62',line()),
    RR(48,240,150,350,6,door?'#ffdf9a':'#2f6b63',line()),...(door?[R(60,252,126,326,V(0,252,0,578,'#fff1c4','#f0b25a'))]:[RR(70,264,106,110,4,night?'#ffd98a':'#cfe8e8',line()),C(176,430,9,'#e9b44c',line(INK,2))]),
    // Shed
    R(1080,250,200,330,night?'#3a3140':'#8a6a4a',line()),P([[1058,252],[1280,190],[1280,252]],night?'#242030':'#5a4232',line()),RR(1118,330,110,250,4,night?'#2a2330':'#6e5038',line()),C(1136,450,7,'#c9d3d8'),
    // Flower pots and flowers
    ...[[300,520],[344,534],[1040,528]].map(([x,y])=>P([[x-22,y-34],[x+22,y-34],[x+15,y+8],[x-15,y+8]],'#b8603c',line())),
    ...[[300,474],[344,492],[1040,484]].map(([x,y],i)=>G([C(x-12,y+4,9,['#e9b44c','#e8798c','#f4efe0'][i]),C(x+10,y-4,11,['#e9b44c','#e8798c','#f4efe0'][i]),C(x,y+8,7,'#e9b44c')])),
    ...(night?[R(0,0,1280,720,'#0a122c40')]:[]),shade()
  ]);
}
// The new fence, close. gap cuts the small square at the bottom.
export function fence({gap=false}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#0e1838','#26345a')),speckle(40,0,0,1280,80,2,'#ffffff99'),
  ...Array.from({length:14},(_,i)=>P([[i*92,130],[i*92+44,96],[i*92+88,130],[i*92+88,600],[i*92,600]],i%2?'#b48255':'#a9774c',line('#4e321d',4))),
  R(0,200,1280,28,'#8d603c',line('#4e321d',3)),R(0,452,1280,28,'#8d603c',line('#4e321d',3)),
  ...Array.from({length:14},(_,i)=>G([C(i*92+44,214,5,'#d8dde0'),C(i*92+44,466,5,'#d8dde0')])),
  ...(gap?[RR(560,490,160,112,6,'#0b1220',line(INK,5)),E(610,520,4,4,'#fff6c8'),E(668,546,3,3,'#fff6c8')]:[]),
  R(0,0,1280,600,'#0e183855'),R(0,600,1280,120,'#1d3a26'),R(0,596,1280,6,INK),speckle(60,0,610,1280,100,3,'#35603a'),shade()
]);}
// Down at ground level, where the series gets its name.
export function under({night=false,stone=true}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,night?'#101c33':'#cfe6a8',night?'#20382a':'#6f9a45')),
  ...at(30,0,0,1240,330,263,151).map(([x,y],i)=>E(x+20,y+10,64,42,night?['#16331f','#1f4128'][i%2]:['#5c9342','#76ae4f'][i%2])),
  ...[0,1,2,3,4,5].map(i=>D(`M${90+i*230} 560 Q${60+i*240} 280 ${150+i*215} 60`,fill(night?'#2a1f16':'#6b4c30',14))),
  ...at(16,20,40,1180,200,331,97).map(([x,y],i)=>leaf(x,y,.9+(i%3)*.25,night?'#2c5a34':'#4f8f3a',(i*47)%120-60)),
  R(0,510,1280,210,V(0,510,0,720,night?'#3b2c20':'#8a6238',night?'#1d150f':'#4c331c')),
  ...at(22,0,516,1200,180,353,71).map(([x,y],i)=>leaf(x,y,.55,['#c8862f','#a85a2c','#d9a63c'][i%3],(i*71)%360)),
  ...(stone?[E(1090,520,150,52,'#8d938c',line())]:[]),
  shade(night?'#02060cd0':'#10200c90')
]);}
export function barrow(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#8fbfc6','#e9dca8')),...hedge(380,200,'#3f7a3c','#62a04a',50),
  R(0,580,1280,140,'#6a9a3c'),R(0,576,1280,5,INK),
  P([[830,400],[1140,400],[1090,540],[880,540]],'#c4553c',line()),C(1010,565,42,'#2a2f36',line()),C(1010,565,14,'#c9d3d8'),R(800,414,60,16,'#8a6237',line()),
  RR(120,300,18,300,4,'#8a6237',line()),P([[88,600],[170,600],[180,650],[80,650]],'#8d969b',line()),shade()
]);}
export function title(episode){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#f1dfae','#d9a85a')),
  ...at(34,0,0,1240,120,193,67).map(([x,y],i)=>leaf(x-20,y,1.1,['#3f7a3c','#62a04a','#2f5f36'][i%3],(i*53)%140-70)),
  ...at(34,0,590,1240,120,211,59).map(([x,y],i)=>leaf(x-20,y+30,1.1,['#3f7a3c','#62a04a','#2f5f36'][i%3],(i*43)%140-70)),
  T('UNDER THE',640,270,82,'#2f4a2c',{maxWidth:800}),T('HEDGE',646,426,160,'#14301f',{maxWidth:900}),T('HEDGE',640,420,160,'#a9472c',{maxWidth:900}),
  R(380,452,520,6,'#2f4a2c'),T(episode.toUpperCase(),640,510,34,'#2f4a2c',{maxWidth:900}),T('Wildlife. Very nearby.',640,556,26,'#6a4a22')
]);}
// Camera viewfinder frame, laid over an insert.
export const finder=(label='REC')=>fx([
  D('M-460 -220 H-380 M-460 -220 V-150 M460 -220 H380 M460 -220 V-150 M-460 130 H-380 M-460 130 V60 M460 130 H380 M460 130 V60',fill('#fff8e4')),
  C(-405,-180,13,'#e8493a',{anim:{type:'blink',speed:.7}}),T(label,-338,-169,32,'#fff8e4',{maxWidth:110}),T('BEX CAM',350,-169,26,'#fff8e4',{maxWidth:160})
]);
export function card(rows,{paper='#f6eed8'}={}){let y=80;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#4f7f30','#24442c')),RR(250,80,780,440,10,paper,line(INK,6)),RR(580,62,120,40,8,'#8d969b',line()),
  ...rows.map(([t,size,color='#26343b'])=>{y+=size*1.6;return T(t,640,Math.round(y),size,color,{maxWidth:700})}),shade()
]);}

// ---- animals (they face left) ----
export const hedgehog=()=>art(230,150,[
  E(128,86,94,58,'#6a4a30',line()),
  ...Array.from({length:46},(_,i)=>{const a=Math.PI*(1.04+.92*((i*7)%46)/45),k=1-(i%3)*.2,x=128+Math.cos(a)*86*k,y=90+Math.sin(a)*52*k;
    return P([[x-6,y+3],[x+Math.cos(a)*24+10,y+Math.sin(a)*24],[x+7,y+5]],['#8a6440','#c9a272','#4f3522'][i%3]);}),
  D('M70 70 C44 72 30 96 8 112 C26 134 66 138 92 126 C100 100 92 80 70 70Z',{fill:'#e3c49a',...line()}),
  C(10,113,9,'#1b2229'),C(52,100,7,'#1b2229'),C(54,98,2,'#ffffff'),E(80,80,13,11,'#b98a62',line(INK,2)),
  E(74,140,18,9,'#7a5638',line(INK,2)),E(160,140,20,9,'#7a5638',line(INK,2))
]);
export const snail=()=>art(210,130,[
  D('M14 108 C4 76 20 66 42 74 C60 82 60 98 90 102 H180 C206 108 200 124 176 124 H40Z',{fill:'#c9b27a',...line()}),
  D('M28 74 L14 38 M46 72 L52 36',fill('#c9b27a')),C(14,36,8,'#1b2229'),C(52,34,8,'#1b2229'),
  C(122,66,52,'#b5643a',line()),C(128,70,34,'#d68d4c',line(INK,3)),C(134,72,18,'#e8b46a',line(INK,3)),C(136,74,6,'#b5643a')
]);
export const woodlouse=()=>art(120,70,[
  ...[24,44,64,84].map(x=>D(`M${x} 52 L${x-8} 68`,fill(INK))),E(62,40,52,28,'#7d8289',line()),
  ...[40,58,76,94].map(x=>D(`M${x} 15 Q${x-10} 40 ${x} 65`,fill('#3c4046'))),D('M14 34 L2 12 M18 30 L18 6',fill(INK)),C(20,36,5,'#1b2229')
]);
export const frog=()=>art(170,130,[
  E(92,84,62,40,'#5f9a3c',line()),E(52,56,40,32,'#6fae45',line()),C(36,28,16,'#f4efd2',line()),C(68,26,16,'#f4efd2',line()),C(34,28,7,'#1b2229'),C(66,26,7,'#1b2229'),
  D('M18 66 Q48 82 80 62',fill('#22421a')),E(130,108,34,16,'#4d8231',line()),E(52,118,24,9,'#4d8231',line(INK,2)),speckle(8,80,60,56,40,4,'#3d6a28')
]);
export const robin=()=>art(130,120,[
  P([[86,66],[126,40],[120,74]],'#6e5236',line()),E(66,66,40,34,'#8a6844',line()),E(52,74,28,26,'#e0662e'),C(48,40,24,'#8a6844',line()),E(40,50,19,17,'#e0662e'),
  P([[26,36],[6,42],[26,48]],'#3a2f28',line(INK,2)),C(42,34,5,'#1b2229'),D('M58 98 V116 M76 98 V116',fill('#3a2f28'))
]);
export const fox=()=>art(330,190,[
  D('M236 100 C300 60 330 96 322 146 C294 118 270 132 238 134Z',{fill:'#d2662a',...line()}),P([[322,146],[300,122],[324,110]],'#f4efe0'),
  ...[112,146,206,236].map(x=>RR(x,126,18,58,7,'#3a2620',line(INK,2))),E(172,112,88,44,'#d2662a',line()),
  P([[52,54],[58,10],[86,44]],'#d2662a',line()),P([[100,44],[128,10],[132,60]],'#d2662a',line()),
  D('M40 66 C62 34 128 34 138 70 C142 110 108 128 86 120 L18 104 C26 94 34 80 40 66Z',{fill:'#d2662a',...line()}),
  D('M20 104 L86 120 C100 112 90 92 68 94Z',{fill:'#f4efe0'}),C(18,103,8,'#1b2229'),C(72,70,6,'#1b2229')
]);

// ---- props ----
export const hat=()=>art(140,80,[E(70,62,66,15,'#6b7f3a',line()),D('M32 62 C30 8 110 8 108 62Z',{fill:'#80954a',...line()}),R(34,46,72,12,'#a9472c'),P([[94,46],[126,4],[108,48]],'#f4efe0',line(INK,2))]);
export const brush=()=>art(150,70,[...Array.from({length:13},(_,i)=>P([[16+i*9,42],[20+i*9,6+(i%3)*4],[26+i*9,42]],'#6e553c',line(INK,2))),RR(8,40,134,26,9,'#a9774c',line())]);
export const saucer=(what='#8fd0e8')=>art(96,30,[E(48,18,45,11,'#f4efe0',line()),E(48,16,30,6,what)]);
export const saw=()=>fx([P([[-6,-8],[92,-18],[92,6],[82,0],[74,8],[66,0],[58,8],[50,0],[42,8],[34,0],[26,8],[18,0],[10,8],[-6,4]],'#cfd6da',line()),RR(-34,-18,32,36,9,'#c4553c',line())]);
export const jug=()=>fx([P([[-24,-30],[24,-30],[20,30],[-20,30]],'#bfe3ee',line()),R(-18,-4,36,30,'#5fb4d6'),D('M24 -18 C46 -16 44 14 22 16',fill(INK)),P([[-24,-30],[-40,-40],[-20,-18]],'#bfe3ee',line(INK,2))]);
export const bottle=()=>fx([RR(-17,-28,34,58,8,'#ffffff',line()),RR(-9,-44,18,18,3,'#ffffff',line()),R(-11,-49,22,8,'#4a7fc0'),T('MILK',0,8,12,'#2f5fa0',{maxWidth:30})]);
export const soup=()=>fx([RR(-24,-18,48,46,8,'#e9b44c',line()),D('M24 -8 C44 -8 42 18 22 18',fill(INK)),E(0,-18,24,7,'#d9622f',line(INK,2)),D('M-8 -30 Q-16 -42 -6 -54 M8 -30 Q0 -42 10 -54',{...fill('#ffffffbb'),anim:{type:'steam',speed:.5}})]);
export const clipboard=()=>fx([RR(-30,-40,60,80,5,'#8a6237',line()),RR(-23,-30,46,64,3,'#fffdf2'),RR(-13,-46,26,14,3,'#8d969b',line(INK,2)),D('M-16 -16 H16 M-16 -2 H16 M-16 12 H6',fill('#7b8790'))]);
export const packet=()=>fx([P([[-30,-20],[30,-24],[26,24],[-28,20]],'#dfe6e9',line()),P([[-30,-20],[30,-24],[0,6]],'#f0d38a',line(INK,2))]);
export const camera=()=>fx([RR(-42,-30,78,56,9,'#2c333b',line()),RR(-70,-20,30,36,6,'#4b545e',line()),E(-70,-2,8,18,'#9fd0e0',line(INK,2)),RR(-18,-46,44,16,5,'#4b545e',line()),C(22,-14,6,'#e8493a',{anim:{type:'blink',speed:.7}}),R(-24,6,46,6,'#e9b44c')]);
// Boom pole from the hand up and across; the furry windshield hangs at the far end.
export const boom=(dir=1)=>fx([D(`M${-20*dir} 50 L${96*dir} -190`,{fill:'none',stroke:'#3a4248',strokeWidth:9}),E(112*dir,-214,42,26,'#8b857c',line()),speckle(20,112*dir-32,-232,64,36,4,'#c2bcb0')]);
export const torch=(dir=1)=>fx([P([[24*dir,-8],[300*dir,-70],[300*dir,80],[24*dir,10]],'#fff3b038'),RR(-26,-12,52,24,6,'#c4553c',line()),E(28*dir,0,8,16,'#fff3b0',line(INK,2))]);
export const floodlight=()=>art(1280,720,[P([[150,180],[1280,330],[1280,720],[330,720]],'#fff3c038'),E(150,190,34,26,'#fffbe0',line()),E(150,190,110,90,O(150,190,110,'#fffbe0aa','#fffbe033','#fffbe000'))]);
export const zzz=()=>fx([T('z',0,0,30,'#fff8e4'),T('Z',26,-30,44,'#fff8e4'),T('Z',60,-70,58,'#fff8e4')]);
export const foam=()=>fx([C(0,0,13,'#f4fbff',line('#8fb0c8',2)),C(16,-8,9,'#f4fbff',line('#8fb0c8',2)),C(10,10,8,'#f4fbff',line('#8fb0c8',2))]);
export const stump=()=>art(150,70,[RR(18,16,114,52,8,'#8a6237',line()),E(75,18,57,13,'#c9a272',line()),E(75,18,30,6,'none',{stroke:'#8a6237',strokeWidth:3})]);
export const pot=()=>art(130,110,[P([[10,30],[96,8],[120,92],[36,104]],'#b8603c',line()),E(23,67,18,40,'#5a2f20',line())]);
export const post=()=>art(90,170,[RR(20,18,50,150,6,'#8a6237',line()),E(45,18,25,9,'#c9a272',line())]);
export const stream=()=>fx([D('M0 0 C-30 4 -44 60 -46 150',{fill:'none',stroke:'#7fc8e8',strokeWidth:12})]);
