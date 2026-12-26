// GOOD BONES: two relentlessly upbeat renovators, one old house, and its first renovator.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

export const cast={
  j:{name:'Bree',emotion:'excited',rig:rig('0506_plussize_mechanic')},
  b:{name:'Tate',emotion:'excited',rig:rig('0544_tall_workwear')},
  g:{name:'Mrs. Crane',emotion:'deadpan',rig:rig('2133_broad_monster_ghost')},
  o:{name:'Owen',emotion:'nervous',rig:rig('0283_stocky_knitwear')},
  d:{name:'Dot',emotion:'deadpan',rig:rig('0402_broad_knitwear')}
};
export const show=defineShow({slug:'good-bones',title:'GOOD BONES',cast,accent:'#e8b64c'});

export const poster={
  synopsis:'Two relentlessly upbeat renovators have 48 hours to open up an old house. The Victorian lady haunting it has notes on the wall.',
  genres:['Comedy','Sitcom','Supernatural'],at:151.8,x:652,tagline:'She has notes on your kitchen.'
};

// ---- sets ----
const paper=(x0,x1)=>Array.from({length:Math.floor((x1-x0)/80)},(_,i)=>{const x=x0+40+i*80;return D(`M${x} 112 V520 M${x-16} 180 q16 -22 32 0 q-16 22 -32 0 M${x-16} 300 q16 -22 32 0 q-16 22 -32 0 M${x-16} 420 q16 -22 32 0 q-16 22 -32 0`,{fill:'none',stroke:'#6f9479',strokeWidth:4})});
const ceiling=sag=>[D(`M0 0 H1280 V100 Q640 ${100+sag*2} 0 100 Z`,{fill:V(0,0,0,100,'#cdbfa6','#e6dcc6')}),
  D(`M0 96 Q640 ${96+sag*2} 1280 96 L1280 122 Q640 ${122+sag*2} 0 122 Z`,{fill:'#6b4a32',...line()}),
  ...(sag?[D('M560 0 L596 44 L574 70 L628 108 M720 0 L690 36 L716 66 L676 112 M596 44 L636 58 M690 36 L652 30',{fill:'none',stroke:INK,strokeWidth:4})]:[D('M180 0 L196 34 L184 58 M1090 30 L1070 62 L1082 94',{fill:'none',stroke:'#8d8068',strokeWidth:3})])];
const floor=()=>[R(0,540,1280,180,V(0,540,0,720,'#9a6b45','#6f4a2e')),R(0,520,1280,22,'#efe6d0',line()),...[580,630,690].map(y=>D(`M0 ${y} H1280`,{fill:'none',stroke:'#5c3c25',strokeWidth:3}))];
const range=(x)=>[RR(x-110,360,220,166,10,'#2b3238',line()),R(x-122,348,244,22,'#3d474e',line()),RR(x-90,396,80,100,8,'#171c20',line()),RR(x+10,396,80,100,8,'#171c20',line()),C(x-50,446,14,'#ff9a3c',{anim:{type:'flicker',speed:.7}}),R(x+40,190,26,160,'#2b3238',line()),
  E(x-56,338,40,14,'#b87333',line()),RR(x-90,306,68,34,12,'#c8813c',line()),D(`M${x-22} 316 q28 -4 30 -24`,{fill:'none',stroke:'#c8813c',strokeWidth:9})];
const kitchen=()=>[R(0,122,1280,400,V(0,122,0,520,'#e9d9b4','#cdb98e')),...[0,1,2,3].map(i=>D(`M0 ${180+i*70} H1280`,{fill:'none',stroke:'#bca77c',strokeWidth:2})),
  ...range(640),RR(150,200,290,14,4,'#7a5236',line()),...[0,1,2,3].flatMap(i=>[RR(170+i*68,148,46,52,8,['#7fa7b0','#d9785a','#e7d7a0','#8fae78'][i],line())]),
  RR(850,190,300,14,4,'#7a5236',line()),...[0,1,2].flatMap(i=>[C(900+i*100,252,36,'#b87333',line()),R(895+i*100,204,10,18,INK)]),
  RR(170,400,250,124,6,'#8a5d3b',line()),R(160,388,270,18,'#e9e2d0',line()),D('M296 410 V514',{fill:'none',stroke:INK,strokeWidth:3}),
  RR(850,388,290,138,6,'#8a5d3b',line()),R(840,368,310,24,'#e9e2d0',line()),D('M995 398 V516',{fill:'none',stroke:INK,strokeWidth:3}),
  RR(890,344,170,30,8,'#c9d3d8',line()),D('M975 344 V292 Q975 262 1004 262 Q1028 262 1028 292',{fill:'none',stroke:'#8b979f',strokeWidth:12}),T('SINK',995,450,30,'#f3ead2')];
export function door(x,{open=false,crooked=0,paint=['#8c5c3a','#a9744b','#6d462c']}={}){return [G([RR(-84,-336,168,336,6,'#5a3b27',line()),...(open?[R(-70,-322,140,322,'#e9d9b4',line()),C(0,-150,40,'#2b3238',line())]
  :[RR(-70,-322,140,322,4,V(-70,0,70,0,paint[0],paint[1]),line()),RR(-52,-300,104,110,4,'none',{stroke:paint[2],strokeWidth:6}),RR(-52,-160,104,130,4,'none',{stroke:paint[2],strokeWidth:6}),C(46,-170,10,'#e8b64c',line(INK,2))])],{transform:{x,y:522,rotate:crooked}})];}
// The parlour, facing The Wall. state: whole | peeled | hole | gone | rebuilt
export function parlour(state='whole'){
  const gone=state==='gone',wall=state==='rebuilt'?'#86a98c':'#7fa386';
  return art(1280,720,[
    ...(gone?[...kitchen(),R(0,122,26,400,'#7fa386',line()),R(1254,122,26,400,'#7fa386',line())]
      :[R(0,122,1280,400,V(0,122,0,520,wall,'#668a70')),...paper(0,1280),...door(640,state==='rebuilt'?{crooked:1.6,paint:['#b7cfa8','#cfe0bd','#8aa67c']}:{}),RR(586,146,108,30,5,'#f3ead2',line(INK,2)),T('KITCHEN',640,168,19,INK),
        // portrait and clock
        RR(150,180,130,160,8,'#c89a43',line()),R(164,194,102,132,'#3c3a35'),E(215,246,24,30,'#d9d3cf'),D('M178 326 C180 280 250 280 254 326Z',{fill:'#cfc8c6'}),D('M188 248 C186 196 246 196 242 248 C236 220 196 220 188 248Z',{fill:'#aaa29f'}),
        C(1060,240,56,'#5a3b27',line()),C(1060,240,42,'#f3ead2',line(INK,2)),D('M1060 240 V210 M1060 240 L1082 250',{fill:'none',stroke:INK,strokeWidth:5}),RR(1040,296,40,70,8,'#5a3b27',line())]),
    ...(state==='peeled'?[P([[800,190],[1000,176],[1014,352],[968,336],[936,372],[890,346],[846,380],[808,330]],'#efe2bd',line()),D('M800 190 q34 30 6 70 q-26 -20 -34 -54Z',{fill:'#b7cdb9',...line()}),T('OPEN IT UP!',906,240,26,'#4a2f22',{maxWidth:180}),T('1889',906,272,22,'#4a2f22'),D('M870 300 h70 M878 318 h54',{fill:'none',stroke:'#4a2f22',strokeWidth:4})]:[]),
    ...(state==='hole'?[P([[760,200],[850,168],[930,214],[1010,196],[1000,300],[1040,372],[950,366],[900,430],[842,370],[770,392],[792,300]],'#e9d9b4',line(INK,6)),P([[842,300],[950,290],[960,350],[846,356]],'#2b3238',line()),D('M778 226 H1000 M786 262 H1004 M800 386 H880',{fill:'none',stroke:'#8a5d3b',strokeWidth:9})]:[]),
    ...(state==='rebuilt'?[D('M20 140 Q160 210 320 146 Q480 212 620 140 M660 140 Q800 212 960 146 Q1120 210 1260 140',{fill:'none',stroke:INK,strokeWidth:3}),...[60,130,210,400,480,560,720,800,880,1040,1130,1210].map((x,i)=>P([[x-18,166],[x+18,166],[x,200]],['#e8b64c','#d9785a','#f3ead2'][i%3],line(INK,2))),D('M300 128 L320 300 L306 420 M990 128 L976 270',{fill:'none',stroke:'#efe6d0',strokeWidth:16})]:[]),
    ...ceiling(gone?26:0),...floor(),R(0,0,1280,720,O(640,340,840,'#00000000','#00000000','#1d130a70'))
  ]);
}
export function exterior({night=false,bunting=false}={}){return art(1280,720,[
  R(0,0,1280,720,night?V(0,0,0,720,'#0f1830','#2b3658'):V(0,0,0,720,'#9fd0ee','#e8f3f6')),
  ...(night?[C(1090,130,46,'#f4ecc8'),...[...Array(30)].map((_,i)=>C((i*211)%1260+10,(i*97)%260+20,2,'#ffffff'))]:[E(200,140,110,36,'#ffffffdd'),E(1040,190,140,42,'#ffffffcc')]),
  P([[300,260],[640,70],[980,260]],'#5a3f46',line(INK,5)),R(820,100,60,130,'#8a4a3a',line()),
  R(330,260,620,330,V(0,260,0,590,'#c9785c','#a85d47'),line(INK,5)),C(640,190,40,night?'#ffd978':'#cfe6ef',line()),
  ...[380,780].flatMap(x=>[300,440].flatMap(y=>[RR(x,y,120,100,6,night?'#ffd978':'#bfe0ec',line()),D(`M${x+60} ${y} v100 M${x} ${y+50} h120`,{fill:'none',stroke:'#f3ead2',strokeWidth:7})])),
  RR(580,420,120,170,50,'#3f6b58',line()),C(680,510,8,'#e8b64c'),R(0,590,1280,130,night?'#24372c':'#7ea862'),P([[600,590],[680,590],[760,720],[520,720]],'#bdb3a2'),
  RR(70,480,170,110,8,'#e8b64c',line()),T('SKIP',155,545,40,INK),D('M90 480 L130 440 M160 480 L150 430 M200 480 L230 452',{fill:'none',stroke:'#7a5236',strokeWidth:14}),
  ...(bunting?[D('M330 270 Q640 360 950 270',{fill:'none',stroke:INK,strokeWidth:3}),...[380,460,540,620,700,780,860].map((x,i)=>P([[x,296+(i===3?18:i%6?10:0)],[x+40,296+(i===3?18:i%6?10:0)],[x+20,340+(i===3?18:0)]],['#e8b64c','#f3ead2','#5fae9a'][i%3],line(INK,2)))]:[])
]);}
export function title(episode){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#f4c85a','#e39a3b')),...[0,1,2,3,4,5,6,7].map(i=>P([[640,300],[i*200-80,-10],[i*200+20,-10]],'#ffffff26')),
  P([[470,190],[640,80],[810,190]],'#5a3f46',line(INK,6)),R(505,190,270,90,'#c9785c',line(INK,6)),RR(610,206,60,74,26,'#3f6b58',line()),RR(530,208,50,44,4,'#fff3c4',line()),RR(700,208,50,44,4,'#fff3c4',line()),
  T('GOOD BONES',646,428,150,'#7a3b22',{maxWidth:1140}),T('GOOD BONES',640,420,150,'#fff8e6',{maxWidth:1140}),R(340,452,600,8,INK),T(episode,640,510,34,INK,{maxWidth:1000})
]);}
export function card(rows,{bg=['#3d2c22','#1d130d'],paper='#f3ead2',w=760,h=380}={}){let y=(720-h)/2-70;return art(1280,720,[R(0,0,1280,720,V(0,0,0,720,...bg)),RR(640-w/2,290-h/2,w,h,10,paper,line(INK,6)),...rows.map(([t,size,color=INK])=>{y+=size*1.45;return T(t,640,Math.round(y),size,color,{maxWidth:w-60})})]);}

// ---- props ----
export const aura=()=>fx([E(0,0,120,220,O(0,0,220,'#dff6ff99','#cfeeff44','#cfeeff00'),{anim:{type:'pulse',speed:.25,amplitude:8}}),...[[-90,-90],[96,40],[-70,130],[60,-170]].map(([x,y],i)=>C(x,y,5,'#eaffff',{anim:{type:'flicker',speed:.4,phase:i/4}}))]);
export const sledge=()=>fx([D('M-30 40 L34 -44',{fill:'none',stroke:'#a9744b',strokeWidth:14}),G([RR(-34,-22,68,44,8,'#59656d',line()),R(-34,-6,68,8,'#8b979f')],{transform:{x:40,y:-52,rotate:38}})]);
export const tablet=()=>fx([RR(-42,-32,84,64,8,'#26343b',line()),R(-34,-24,68,48,'#bfe0ec'),D('M-26 -14 H26 V16 H-26Z M0 -14 V16',{fill:'none',stroke:'#26566b',strokeWidth:3})]);
export const teacup=()=>fx([D('M-18 -10 H18 L12 18 H-12Z',{fill:'#f6f2e6',...line()}),D('M18 -4 q16 2 -2 14',{fill:'none',stroke:'#f6f2e6',strokeWidth:5}),E(0,20,28,6,'#dfe9ee',line(INK,2)),D('M-6 -18 q-8 -10 0 -20 M8 -18 q-8 -10 0 -20',{fill:'none',stroke:'#ffffffcc',strokeWidth:3,anim:{type:'steam',speed:.4}})]);
export const pan=()=>fx([D('M20 0 L86 -12',{fill:'none',stroke:INK,strokeWidth:12}),E(-12,2,42,14,'#3d474e',line()),E(-24,-2,20,6,'#d9a35c',line(INK,2)),E(2,4,20,6,'#c98d46',line(INK,2)),D('M-26 -18 q-12 -14 0 -30 M2 -16 q-12 -14 0 -30',{fill:'none',stroke:'#ffffffcc',strokeWidth:4,anim:{type:'steam',speed:.4}})]);
export const dust=()=>fx([[-60,0,46],[0,-26,58],[62,6,44],[-14,30,50],[34,36,34]].map(([x,y,r],i)=>C(x,y,r,'#e9dcc4dd',{anim:{type:'pulse',speed:.6,amplitude:6,phase:i/5}})));
export const chunk=()=>fx([P([[-26,-12],[4,-24],[28,-2],[10,20],[-20,14]],'#7fa386',line())]);
// A teetering stack holding up the beam: books, a stool, a mop.
export const prop_up=()=>art(120,420,[RR(14,370,92,44,4,'#8a3f36',line()),RR(22,330,80,40,4,'#3f6b58',line()),RR(30,300,62,30,4,'#d9a35c',line()),R(52,30,16,270,'#a9744b',line()),D('M52 26 Q20 30 14 82 M56 26 Q40 50 36 90 M60 26 V96 M64 26 Q80 50 84 90 M68 26 Q100 30 106 82',{fill:'none',stroke:'#e6e2d6',strokeWidth:9}),RR(34,12,52,20,6,'#8b979f',line())]);
