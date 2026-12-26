// PLACES, PLEASE: opening night at the Pocket Playhouse, thirty-one seats and one door.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;

export const cast={
  a:{name:'Augustin',emotion:'excited',rig:rig('0763_broad_global_fusion')},
  b:{name:'Bea',emotion:'deadpan',rig:rig('055_petite_uniform_lab')},
  h:{name:'Honora',emotion:'confident',rig:rig('0536_tall_vintage50s')},
  g:{name:'Gil',emotion:'shy',rig:rig('1443_slim_vintage00s')},
  w:{name:'Walter',emotion:'warm',rig:rig('1542_plussize_military_surplus')},
  t:{name:'Mrs. Tafa',emotion:'neutral',rig:rig('0488_petite_vintage50s')}
};
export const show=defineShow({slug:'curtain-up',title:'PLACES, PLEASE',cast,accent:'#ffc857'});
export const poster={synopsis:'Opening night at a thirty-one seat theatre. The leading man learned the wrong play, the corpse has written himself a speech, and the only ticket holder has a notepad.',genres:['Comedy','Sitcom','Farce'],at:12,x:640,tagline:'One seat sold. No pressure.'};

const shade=(a='#12040ab0')=>R(0,0,1280,720,O(640,330,840,'#00000000','#00000000',a));
const bulb=(x,y,r=9,i=0)=>[C(x,y,r*2.4,'#ffd56b2a'),C(x,y,r,'#ffe9a8',{...line(INK,2),anim:{type:'pulse',speed:.3,amplitude:1.2,phase:(i%5)/5}})];
const boards=(y,c='#8a5530')=>[R(0,y,1280,720-y,V(0,y,0,720,c,'#4a2a18')),R(0,y-3,1280,6,INK),...[1,2,3].map(i=>R(0,y+i*30,1280,3,'#00000030'))];
const folds=(x,w,n,y=0,h=720)=>[R(x,y,w,h,'#9e1f3a'),...Array.from({length:n},(_,i)=>R(x+i*w/n,y,w/n*.45,h,V(x+i*w/n,0,x+(i+.45)*w/n,0,'#5e0f24','#c43350')))];

// The wings: brick, ropes, the mirror, the costume rail and the call board.
export function wings(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#4b2b4f','#2a1730')),
  ...Array.from({length:12},(_,r)=>R(0,r*50+30,1280,3,'#00000040')),
  ...[60,92,124].map(x=>D(`M${x} 0 V430`,{fill:'none',stroke:'#d9b77a',strokeWidth:6})),
  E(60,450,24,32,'#8c7a55',line()),E(124,440,24,32,'#8c7a55',line()),
  RR(170,110,220,200,10,'#e3a54a',line()),RR(190,130,180,160,6,V(190,130,370,290,'#cfe6ec','#7d98ad'),line()),
  ...[0,1,2,3].flatMap(i=>[...bulb(200+i*53,120,8,i),...bulb(200+i*53,300,8,i+2)]),
  RR(470,90,200,150,8,'#2f4a44',line('#c9954a',9)),T('CALL BOARD',570,124,22,'#ffe9a8'),T('OPENING NIGHT',570,160,20,'#ffffff',{maxWidth:170}),T('NO WHISTLING',570,192,17,'#ffc857'),T('NO BANANAS',570,218,17,'#ffc857'),
  R(760,150,330,10,'#c9c2b0',line(INK,2)),D('M780 160 V520 M1070 160 V520',{fill:'none',stroke:'#c9c2b0',strokeWidth:8}),
  ...['#2f7d78','#d9a53c','#6a3f86','#b8432f','#3d5a9a','#d8d0c0'].map((c,i)=>P([[800+i*46,168],[828+i*46,168],[850+i*46,390+i%2*30],[790+i*46,390+i%2*30]],c,line())),
  ...folds(1130,150,4),
  ...boards(600),shade()
]);}
// The set: the drawing room of Marmalade Hall, painted by somebody in a hurry.
export function parlour(){return art(1280,720,[
  R(0,0,1280,720,'#1c0d18'),
  R(110,50,1060,560,V(0,50,0,610,'#e2a52e','#c07a22'),line()),
  ...Array.from({length:17},(_,i)=>R(140+i*62,54,22,552,'#fff0b033')),
  R(110,470,1060,140,'#2f6d68',line()),
  // painted window, painted fire, painted portrait
  RR(200,110,190,230,90,'#27407a',line('#f4e3bd',12)),C(340,170,22,'#fff3c4'),D('M295 110 V340 M200 240 H390',{fill:'none',stroke:'#f4e3bd',strokeWidth:8}),
  RR(510,330,260,260,6,'#d8cbb2',line()),RR(545,390,190,200,60,'#2a1416',line()),P([[580,590],[610,500],[636,548],[660,470],[690,545],[712,510],[714,590]],'#f4742c',line(INK,2)),R(490,310,300,28,'#efe3cc',line()),
  RR(560,100,160,180,12,'#c9954a',line()),RR(578,118,124,144,6,'#5a3550'),E(640,170,30,36,'#e8b98f',line(INK,2)),P([[600,260],[618,210],[662,210],[680,260]],'#20303a'),D('M620 188 C632 180 648 180 660 188',{fill:'none',stroke:INK,strokeWidth:6}),
  // doorway
  R(930,150,180,460,'#120a12',line('#f4e3bd',12)),
  ...boards(610,'#9a6236'),
  ...folds(0,110,3),...folds(1170,110,3),R(0,0,1280,56,'#8c1a33',line()),...Array.from({length:11},(_,i)=>E(64+i*116,54,62,24,'#8c1a33',line())),
  shade()
]);}
// The house, seen from the stage: thirty-one seats.
export function house(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#1d1836','#3a1d34')),
  RR(520,40,240,70,10,'#0d0a1c',line('#c9954a',5)),T('EXIT',640,90,36,'#7ee08a'),
  ...[0,1,2].flatMap(r=>Array.from({length:10-r},(_,i)=>{const s=.55+r*.2,w=130*s,x=640+(i-(9-r)/2)*(w+14),y=250+r*90;return RR(x-w/2,y,w,140*s,30*s,['#5c1830','#701c38','#86203f'][r],line(INK,3))})),
  R(0,600,1280,120,'#2a1322'),shade('#05030cc0')
]);}
export function curtain(){return art(1280,720,[...folds(0,1280,14),E(640,330,260,330,O(640,330,330,'#ffe9a855','#ffe9a822','#ffe9a800')),...boards(640,'#7a4a28'),shade()]);}
export function dressing(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#2f5a5c','#173436')),
  RR(330,90,620,520,20,'#e3a54a',line()),RR(360,120,560,460,12,V(360,120,920,580,'#8fb4bc','#4d6b7c'),line()),
  ...[0,1,2,3,4,5,6,7].flatMap(i=>bulb(380+i*74,104,10,i)),...[0,1,2,3,4].flatMap(i=>[...bulb(346,180+i*90,10,i),...bulb(934,180+i*90,10,i+1)]),
  shade()
]);}
export function title(episode){return art(1280,720,[
  ...folds(0,1280,14),RR(140,110,1000,480,30,'#1b1026',line('#e3a54a',12)),
  ...Array.from({length:13},(_,i)=>[...bulb(180+i*77,140,9,i),...bulb(180+i*77,560,9,i+1)]).flat(),
  T('THE POCKET PLAYHOUSE PRESENTS',640,220,30,'#f4e3bd',{maxWidth:860}),
  T('PLACES, PLEASE',646,356,116,'#000000',{maxWidth:900}),T('PLACES, PLEASE',640,348,116,'#ffc857',{maxWidth:900}),R(330,386,620,5,'#c43350'),
  T(episode.toUpperCase(),640,450,36,'#f4e3bd',{maxWidth:860}),T('31 SEATS  -  1 DOOR',640,510,24,'#7ee0d0')
]);}
export function card(rows,{paper='#fbf3dc',w=760,h=440}={}){let y=(720-h)/2-70;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#4b2b4f','#1f1024')),RR(640-w/2,290-h/2,w,h,10,paper,line(INK,6)),
  ...Array.from({length:6},(_,i)=>R(640-w/2+24,190-h/2+170+i*56,w-48,2,'#9bb7d455')),
  ...rows.map(([t,size,color='#26343b'])=>{y+=size*1.5;return T(t,640,Math.round(y),size,color,{maxWidth:w-60})}),
  shade()
]);}

// ---- props ----
export const door=()=>art(172,452,[RR(3,3,166,446,4,'#7a3f8c',line()),RR(22,28,128,170,6,'#8d52a0',line('#4d2458',4)),RR(22,230,128,190,6,'#8d52a0',line('#4d2458',4)),C(36,216,12,'#ffd56b',line(INK,2))]);
export const doorDown=()=>art(470,70,[P([[40,4],[466,4],[430,62],[4,62]],'#7a3f8c',line()),P([[70,16],[240,16],[220,50],[46,50]],'#8d52a0',line('#4d2458',4)),P([[262,16],[430,16],[412,50],[244,50]],'#8d52a0',line('#4d2458',4)),C(438,26,9,'#ffd56b',line(INK,2))]);
// A draped daybed, built tall so the body plays above the captions.
export const chaise=()=>art(600,230,[D('M8 40 C0 0 70 0 76 40 L76 90 H8Z',{fill:'#2f7d78',...line()}),RR(14,44,572,50,22,'#3a948c',line()),P([[24,90],[576,90],[592,222],[8,222]],'#8c1a33',line()),...Array.from({length:9},(_,i)=>D(`M${60+i*60} 96 L${52+i*62} 218`,{fill:'none',stroke:'#5e0f24',strokeWidth:8}))]);
export const seatRow=()=>art(1180,190,Array.from({length:5},(_,i)=>[RR(i*236+8,8,220,200,46,'#8e2440',line()),RR(i*236+30,30,176,30,14,'#b23a56')]).flat());
export const banana=()=>fx([D('M-34 -22 C-20 18 20 26 40 -2 C42 6 26 44 -6 38 C-30 32 -42 2 -34 -22Z',{fill:'#ffd93d',...line()}),R(-38,-30,9,10,'#5a4418')]);
export const clipboard=()=>fx([RR(-36,-46,72,92,6,'#9c6a44',line()),RR(-28,-34,56,72,3,'#fffdf2'),R(-14,-52,28,12,'#c9d3d8',line(INK,2)),D('M-18 -18 H18 M-18 -2 H18 M-18 14 H8',{fill:'none',stroke:'#7b8790',strokeWidth:4})]);
export const notepad=()=>fx([RR(-32,-40,64,80,5,'#fffdf2',line()),...[-22,-6,10,26].map(y=>R(-22,y,44,3,'#6a8fb8')),...[-20,-8,4,16].map(x=>C(x,-40,4,'#3a3f46'))]);
export const teacup=()=>fx([E(0,20,36,9,'#f4e3bd',line()),P([[-26,-18],[26,-18],[16,18],[-16,18]],'#f8f5ec',line()),D('M24 -10 C44 -10 40 10 20 8',{fill:'none',stroke:INK,strokeWidth:5}),T('LINE 4',0,6,11,'#c43350',{maxWidth:30})]);
export const phone=()=>fx([RR(-22,-38,44,76,8,'#1b2229',line()),RR(-17,-30,34,58,3,'#9fe0ff'),D('M-10 -18 H10 M-10 -6 H6 M-10 6 H10',{fill:'none',stroke:'#26343b',strokeWidth:3})]);
export const rose=()=>fx([D('M0 30 V-6',{fill:'none',stroke:'#3f7a44',strokeWidth:7}),C(0,-16,17,'#d8324f',line()),C(3,-18,7,'#a3142f')]);
