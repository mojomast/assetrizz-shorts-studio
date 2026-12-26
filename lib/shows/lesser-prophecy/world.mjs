// THE LESSER PROPHECY: a high fantasy quest about a very small matter.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

export const cast={
  p:{name:'Pip',emotion:'shy',rig:rig('2340_athletic_fantasy_gnome')},
  m:{name:'Archivist Mumm',emotion:'deadpan',rig:rig('2303_stocky_fantasy_halfling')},
  k:{name:'Dame Korga',emotion:'impatient',rig:rig('2322_petite_fantasy_orc')},
  v:{name:'Vex',emotion:'triumphant',rig:rig('2138_athletic_monster_lich')},
  h:{name:'Granny Hesper',emotion:'warm',rig:rig('1523_petite_fantasy')}
};
export const show=defineShow({slug:'lesser-prophecy',title:'THE LESSER PROPHECY',cast,accent:'#e9b949'});
export const poster={synopsis:'A halfling pot-washer learns he is foretold: at sundown he will hold a door. Briefly.',genres:['Comedy','Fantasy','Adventure'],at:47,x:640,tagline:'Somebody has to hold it.'};

const GOLD='#e9b949',PLUM='#2c1a3e',CREAM='#f4e6c1';
const shade=(a='#0d0616a0')=>R(0,0,1280,720,O(640,330,840,'#00000000','#00000000',a));
const lozenge=(x,y,s,fill=GOLD)=>P([[x,y-s],[x+s*.7,y],[x,y+s],[x-s*.7,y]],fill,line(INK,2));
const candle=(x,y,flame='#ffd36a')=>[RR(x-7,y,14,42,3,CREAM,line(INK,2)),E(x,y-12,7,13,flame,{anim:{type:'pulse',speed:.4,amplitude:1.5}}),E(x,y-12,44,44,O(x,y-12,44,'#ffe9a455','#ffe9a400'))];
const scrollEnds=(x,y,n)=>Array.from({length:n},(_,i)=>{const cx=x+22+i*40;return G([C(cx,y,18,['#d9c490','#c9a96a','#e8d8a8'][i%3],line(INK,2)),C(cx,y,6,'#8a6a3a')])});

export function hall(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#3d2456',PLUM,'#1c1029')),
  // Arched bays full of scrolls
  ...[30,270].flatMap(x=>[D(`M${x} 600 V150 C${x} 40 ${x+200} 40 ${x+200} 150 V600Z`,{fill:'#24132f',...line(GOLD,4)}),
    ...[190,262,334,406].flatMap(y=>[R(x+6,y+20,188,9,'#6b4a35',line(INK,2)),...scrollEnds(x+10,y,4)])]),
  // The Great Prophecy
  E(720,250,230,230,O(720,250,230,'#ffe9a455','#ffe9a400')),
  RR(590,90,260,330,6,CREAM,line()),RR(570,70,300,34,16,GOLD,line()),RR(570,408,300,34,16,GOLD,line()),
  T('THE GREAT',720,160,36,'#7a2f36'),T('PROPHECY',720,202,36,'#7a2f36'),lozenge(720,236,18),
  ...Array.from({length:6},(_,i)=>R(626+i%2*10,276+i*20,188-i%2*26,5,'#8a7a5a')),
  R(706,442,28,160,'#6b4a35',line()),
  // The drawer for everything else
  RR(940,200,300,400,8,'#6b4a35',line()),...[0,1,2,3].flatMap(i=>[RR(958,218+i*94,264,78,4,'#8a6237',line()),C(1090,268+i*94,8,GOLD,line(INK,2))]),
  RR(1040,506,100,26,3,CREAM,line(INK,2)),T('MISC.',1090,526,20,'#26343b'),
  ...candle(905,330),...candle(530,330),
  R(0,600,1280,120,'#4a3550'),R(0,596,1280,6,INK),...Array.from({length:11},(_,i)=>D(`M${i*128} 602 L${i*160-160} 720`,{fill:'none',stroke:'#2c1a3e',strokeWidth:4})),
  shade()
]);}
export function yard(){return art(1280,720,[
  R(0,0,1280,440,V(0,0,0,440,'#8fd0c4','#f6dfa8')),
  C(180,110,52,'#fff3c4'),
  P([[0,300],[200,170],[360,300],[520,200],[760,330],[0,330]],'#7a9a8c'),
  R(0,300,1280,300,'#9a8f86',line()),...[0,1,2,3,4].flatMap(r=>Array.from({length:12},(_,i)=>R(i*120+(r%2)*60-20,310+r*58,100,6,'#7d726c'))),
  ...[60,420,780,1140].map(x=>R(x,262,80,44,'#9a8f86',line())),
  ...[300,960].flatMap(x=>[R(x,190,8,180,'#4a2f22'),P([[x+8,196],[x+120,196],[x+96,232],[x+120,268],[x+8,268]],'#8d2f4a',line()),lozenge(x+52,232,22)]),
  // A dummy with a face drawn on
  R(96,390,20,220,'#6b4a35',line()),R(46,420,120,18,'#6b4a35',line()),E(106,370,44,50,'#d9b36a',line()),C(92,362,6,INK),C(122,362,6,INK),D('M88 392 H124',{fill:'none',stroke:INK,strokeWidth:4}),
  R(0,600,1280,120,'#b08a58'),R(0,596,1280,6,INK),...Array.from({length:40},(_,i)=>C((i*211)%1280,620+(i*43)%90,4,'#8d6c42')),
  shade('#1a100a70')
]);}
export function grotto(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#0f2a30','#16404a','#0a1518')),
  P([[0,0],[1280,0],[1280,70],[1180,190],[1100,80],[980,150],[860,60],[700,170],[600,70],[430,140],[300,60],[190,200],[90,90],[0,160]],'#081418',line()),
  // Throne
  D('M500 600 V210 C500 90 780 90 780 210 V600Z',{fill:'#33244a',...line()}),...[540,640,740].map((x,i)=>P([[x-26,150-(i===1?40:0)],[x,80-(i===1?40:0)],[x+26,150-(i===1?40:0)]],'#57407a',line())),
  // A very empty calendar of prophecies
  RR(60,220,260,220,6,CREAM,line()),R(60,220,260,44,'#2f7a70'),T('MY PROPHECIES',190,250,22,'#ffffff',{maxWidth:230}),T('(none yet)',190,350,32,'#5a4a3a'),
  ...[370,900,1180].flatMap(x=>candle(x,390,'#8dffb0')),
  ...[370,900,1180].map(x=>R(x-4,432,8,170,'#57407a',line(INK,2))),
  E(1040,560,120,46,'#1b2229'),E(1040,536,100,26,'#8dffb0',{anim:{type:'pulse',speed:.3,amplitude:1.2}}),
  R(0,600,1280,120,'#1b2b33'),R(0,596,1280,6,INK),shade()
]);}
export function road({dim=false}={}){return art(1280,720,[
  R(0,0,1280,600,V(0,0,0,600,...(dim?['#1e2352','#7a4a78','#e8946a']:['#4aa0b8','#a8dcc8','#f8e2a0']))),
  ...(dim?[D(dots(Array.from({length:30},(_,i)=>[(i*433)%1280,(i*97)%200]),3),{fill:'#ffffffaa'})]:[E(300,120,90,26,'#ffffffcc'),E(360,104,60,30,'#ffffffcc'),E(980,160,100,24,'#ffffffaa')]),
  P([[0,430],[170,180],[320,360],[500,140],[720,420],[900,230],[1100,400],[1280,250],[1280,520],[0,520]],dim?'#4a3a68':'#6f8fa0',line()),
  P([[500,140],[452,208],[500,192],[528,214],[554,210]],'#ffffffdd'),
  D('M0 470 C250 390 420 500 700 450 C960 400 1100 470 1280 430 V610 H0Z',{fill:dim?'#3a4a48':'#6aa060',...line()}),
  R(0,590,1280,130,dim?'#6a4a48':'#c8a06a'),R(0,586,1280,6,INK),...Array.from({length:30},(_,i)=>E((i*257)%1280,615+(i*53)%95,14,6,'#8d6c42')),
  // Signpost
  R(1096,250,18,350,'#6b4a35',line()),P([[950,262],[1180,262],[1214,292],[1180,322],[950,322]],'#8a6237',line()),T('END OF THE WORLD',1070,300,22,CREAM,{maxWidth:220}),
  P([[1194,342],[1010,342],[980,366],[1010,390],[1194,390]],'#8a6237',line()),T('HOME',1100,374,22,CREAM),
  ...[[80,560],[140,585],[1210,570]].flatMap(([x,y])=>[R(x-7,y,14,30,CREAM,line(INK,2)),D(`M${x-28} ${y+4} C${x-24} ${y-34} ${x+24} ${y-34} ${x+28} ${y+4}Z`,{fill:'#c8384a',...line(INK,2)}),C(x-8,y-12,4,'#ffffff'),C(x+10,y-6,3,'#ffffff')]),
  shade('#100a2070')
]);}
// The Green Door stands by itself. The leaf is a prop so that it can swing and slam.
export function hill(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#1b1446','#8a3a72','#ffa45a')),
  D(dots(Array.from({length:30},(_,i)=>[(i*433)%1280,(i*139)%220]),3),{fill:'#ffffffbb'}),
  E(310,520,150,150,O(310,520,150,'#ffe9a4','#ffb45a88','#ffb45a00')),C(310,520,70,'#ffd36a'),
  E(160,540,220,40,'#d9708a'),E(520,575,260,34,'#c8607f'),E(1120,545,240,42,'#a8507a'),
  D('M0 640 C200 570 420 590 640 600 C880 612 1060 590 1180 620 L1150 720 H0Z',{fill:'#3f5a48',...line()}),
  ...Array.from({length:26},(_,i)=>D(`M${(i*149)%1130+20} ${630+(i*31)%70} l6 -16 l6 16`,{fill:'none',stroke:'#7fa06a',strokeWidth:4})),
  // Stone frame and the light beyond
  D('M668 610 V220 C668 90 932 90 932 220 V610H902 V225 C902 130 698 130 698 225 V610Z',{fill:'#b9b0a4',...line()}),
  D('M698 610 V225 C698 130 902 130 902 225 V610Z',{fill:V(0,130,0,610,'#fff3c4','#e8a25a'),...line()}),
  lozenge(800,128,20),R(652,606,296,22,'#8d847c',line()),
  shade()
]);}
export function title(episode){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,PLUM,'#140a20')),
  RR(120,80,1040,520,10,CREAM,line(GOLD,14)),RR(146,106,988,468,6,'none',line('#7a2f36',4)),
  ...[[146,106],[1134,106],[146,574],[1134,574]].map(([x,y])=>lozenge(x,y,34)),
  T('THE',640,200,54,'#2f5a48'),T('LESSER PROPHECY',640,330,104,'#7a2f36',{maxWidth:900}),R(380,366,520,6,GOLD),
  T(episode.toUpperCase(),640,440,38,'#2c1a3e',{maxWidth:800}),T('(filed under MISC.)',640,510,28,'#6a5a48')
]);}
// Full-frame scroll. rows: [text, size, color].
export function scroll(rows){const h=rows.reduce((a,r)=>a+r[1]*1.5,0);let y=300-h/2;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#3d2456','#140a20')),E(640,300,640,400,O(640,300,640,'#ffe9a430','#ffe9a400')),
  RR(270,70,740,470,4,CREAM,line()),RR(230,44,820,46,23,'#c9a96a',line()),RR(230,520,820,46,23,'#c9a96a',line()),
  ...[230,1050].flatMap(x=>[C(x,67,28,'#8a6a3a',line()),C(x,543,28,'#8a6a3a',line())]),
  ...rows.map(([t,size,color='#3a2a22'])=>{y+=size*1.5;return t.trim()?T(t,640,Math.round(y),size,color,{maxWidth:680}):null}).filter(Boolean),
  C(950,480,34,'#a3243a',line()),lozenge(950,480,16)
]);}
export function black(){return art(1280,720,[R(0,0,1280,720,'#000000')]);}

// ---- props ----
export const lectern=()=>art(230,190,[P([[60,190],[170,190],[145,60],[85,60]],'#6b4a35',line()),P([[10,62],[220,62],[206,22],[24,22]],'#8a6237',line()),RR(4,60,222,18,4,'#6b4a35',line()),lozenge(115,120,24),RR(70,8,90,28,4,CREAM,line(INK,2))]);
export const note=()=>fx([RR(-24,-30,48,60,3,CREAM,line()),RR(-30,-38,60,14,7,'#c9a96a',line(INK,2)),RR(-30,24,60,14,7,'#c9a96a',line(INK,2)),D('M-14 -10 H14 M-14 4 H8',{fill:'none',stroke:'#8a7a5a',strokeWidth:4})]);
export const goldScroll=()=>fx([RR(-34,-42,68,84,3,CREAM,line()),RR(-44,-54,88,20,10,GOLD,line()),RR(-44,34,88,20,10,GOLD,line()),P([[-18,6],[-18,-18],[-8,-4],[0,-22],[8,-4],[18,-18],[18,6]],GOLD,line(INK,2))]);
export const book=()=>fx([RR(-34,-44,68,88,5,'#8d2f4a',line()),R(-34,-44,12,88,'#5c1c30'),T('SLAY',6,-10,20,GOLD,{maxWidth:46}),R(-12,4,36,4,GOLD),RR(-8,18,30,16,2,CREAM,line(INK,2))]);
export const ladle=()=>fx([D('M0 -30 V46',{fill:'none',stroke:'#8d949a',strokeWidth:9}),D('M-22 -52 C-22 -16 22 -16 22 -52Z',{fill:'#c9d3d8',...line()})]);
export const pot=()=>art(190,160,[...[60,100,135].map((x,i)=>D(`M${x} 56 C${x-18} 36 ${x+18} 26 ${x} 4`,{fill:'none',stroke:'#ffffffaa',strokeWidth:6,anim:{type:'float',speed:.5,amplitude:4,phase:i*.3}})),D('M20 76 C20 172 170 172 170 76Z',{fill:'#b8562f',...line()}),RR(10,62,170,22,10,'#d9773f',line()),C(95,54,11,'#8d3f22',line(INK,2)),lozenge(95,118,17)]);
export const bowl=()=>fx([D('M-34 -8 C-32 34 32 34 34 -8Z',{fill:'#3f8a8c',...line()}),E(0,-8,34,9,'#d9773f',line(INK,2)),D('M-6 -22 C-16 -34 6 -40 -4 -52',{fill:'none',stroke:'#ffffffaa',strokeWidth:5})]);
export const skullMug=()=>fx([RR(-24,-26,48,52,14,'#e8e0cc',line()),C(-9,-4,7,INK),C(9,-4,7,INK),R(-12,14,24,5,INK),D('M24 -14 C44 -14 44 14 24 14',{fill:'none',stroke:'#e8e0cc',strokeWidth:8})]);
// Door leaves: closed fills the arch; open is hinged on the left post and swung toward us.
export const doorShut=()=>art(204,478,[D('M2 476 V96 C2 -28 202 -28 202 96 V476Z',{fill:'#3f8f5a',...line()}),...[52,102,152].map(x=>R(x,44,5,428,'#2f6f46')),R(10,150,184,20,'#2f6f46',line(INK,2)),R(10,380,184,20,'#2f6f46',line(INK,2)),C(168,280,14,GOLD,line())]);
export const doorOpen=()=>art(150,520,[P([[148,42],[30,6],[8,46],[8,518],[148,478]],'#3f8f5a',line()),...[52,96].map(x=>P([[x,38],[x+5,39],[x+5,506],[x,507]],'#2f6f46')),P([[14,164],[142,178],[142,198],[14,186]],'#2f6f46',line(INK,2)),P([[14,414],[142,394],[142,414],[14,436]],'#2f6f46',line(INK,2)),C(34,290,14,GOLD,line())]);
export const gust=()=>fx([...[[-40,0],[0,20],[44,-10]].map(([y,x],i)=>D(`M${x-90} ${y} C${x-30} ${y-18} ${x+40} ${y+14} ${x+74} ${y-4} C${x+96} ${y-18} ${x+76} ${y-34} ${x+64} ${y-18}`,{fill:'none',stroke:'#bdfff0',strokeWidth:8,anim:{type:'float',speed:1,amplitude:6,phase:i*.3}}))]);
export const bang=()=>fx([T('SLAM!',4,4,90,INK),T('SLAM!',0,0,90,'#ffe9a4')]);
