// Episode one artwork.
import {draw,art,fx} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;

export const plan=()=>art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#3d2c22','#1d130d')),RR(240,50,800,520,26,'#26343b',line()),R(268,78,744,464,'#e6f2f7'),
  T('BEFORE  >  AFTER (!!)',640,134,40,'#26566b'),
  R(340,170,600,320,'none',{stroke:'#26566b',strokeWidth:10}),
  T('KITCHEN',490,340,38,'#26566b'),T('LOUNGE',790,340,38,'#26566b'),
  D('M420 420 h120 v40 h-120Z M740 420 h130 v44 h-130Z',{fill:'none',stroke:'#26566b',strokeWidth:5}),
  T('joy goes here',790,230,26,'#d9785a')
]);
export const planWall=()=>art(30,320,[R(5,0,20,320,'#c0392b',line())]);
export const note=()=>art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#668a70','#4c6b56')),P([[280,70],[470,52],[640,66],[860,48],[1010,80],[996,300],[1020,540],[820,526],[640,548],[430,530],[270,546],[292,300]],'#efe2bd',line(INK,6)),
  T('OPENING UP THE SPACE!!',640,150,48,'#4a2f22',{maxWidth:660}),T('Big reveal Sunday!',640,210,38,'#4a2f22'),
  // a cheerful self-portrait
  C(500,320,44,'none',{stroke:'#4a2f22',strokeWidth:6}),D('M480 334 q20 20 40 0 M486 308 v4 M514 308 v4 M500 364 v90 M500 390 l-54 30 M500 390 l60 -34 M500 454 l-60 60 M500 454 l60 60',{fill:'none',stroke:'#4a2f22',strokeWidth:6}),
  D('M560 356 l60 -70',{fill:'none',stroke:'#4a2f22',strokeWidth:8}),RR(600,262,60,34,6,'#4a2f22'),
  D('M730 290 h180 v170 h-180Z M730 290 l180 170 M910 290 l-180 170',{fill:'none',stroke:'#4a2f22',strokeWidth:5}),T('(bye wall!)',820,500,28,'#a8432c'),
  T('A. CRANE',648,430,28,'#4a2f22'),T('1889',648,466,28,'#4a2f22')
]);
export const corner=()=>art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#6f6a60','#4d473f')),...[0,1,2,3,4,5,6,7,8].map(i=>D(`M${i*160} 0 V720`,{fill:'none',stroke:'#5c574e',strokeWidth:4})),
  R(100,150,220,420,'#a9744b',line()),D('M100 260 h220 M100 370 h220 M100 480 h220',{fill:'none',stroke:INK,strokeWidth:6}),
  ...[0,1,2,3].map(i=>RR(130+i*44,200,34,58,6,['#e8b64c','#c9785c','#dfe6e9','#5fae9a'][i],line())),
  RR(930,420,240,300,14,'#c9d3d8',line()),T('PLASTER',1050,500,38,INK),P([[960,200],[1180,180],[1190,360],[950,372]],'#e9dcc4',line()),
  R(0,0,1280,720,O(640,330,800,'#00000000','#00000000','#00000080'))
]);
export const strip=()=>fx([D('M0 -6 q34 8 30 40 q-6 30 22 48 l-34 6 q-30 -24 -18 -52 q4 -20 -10 -30Z',{fill:'#7fa386',...line()})]);
export const studs=n=>art(1280,400,[R(0,0,1280,18,'#d9ad72',line()),R(0,382,1280,18,'#d9ad72',line()),
  ...Array.from({length:n},(_,i)=>R(30+i*152,18,24,364,'#d9ad72',line())),
  ...(n>8?[R(556,60,168,20,'#d9ad72',line()),R(556,80,20,302,'#c9985c',line()),R(704,80,20,302,'#c9985c',line())]:[])]);
export const lightShaft=()=>art(300,600,[P([[100,0],[200,0],[290,600],[10,600]],V(0,0,0,600,'#fff6c8cc','#fff6c822'),{anim:{type:'pulse',speed:.3,amplitude:4}})]);
export const mug=()=>fx([RR(-18,-18,34,38,6,'#d9785a',line()),D('M16 -8 q20 4 0 18',{fill:'none',stroke:'#d9785a',strokeWidth:7})]);
export const lamp=()=>art(160,330,[E(80,316,46,12,'#3d2c22',line()),R(74,90,12,226,'#3d2c22'),C(80,70,76,O(80,70,76,'#ffe9a4aa','#ffe9a400')),P([[46,40],[114,40],[138,104],[22,104]],'#f3d27a',line())]);
