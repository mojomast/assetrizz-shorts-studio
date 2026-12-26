// Artwork for HUMAN IN THE LOOP, episode one: "Onboarding".
import {draw,art,fx} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;
const stroke=(c,w)=>({fill:'none',stroke:c,strokeWidth:w});
const vignette=(c='#04100fb0')=>R(0,0,1280,720,O(640,330,840,'#00000000','#00000000',c));

// ---- muffins and dogs, drawn to be as alike as possible ----
const berry=(x,y,r=9)=>[C(x,y,r,'#2b2f5a',line(INK,2)),C(x-r*.3,y-r*.35,r*.28,'#8f9ae0')];
const dome=c=>D('M-112 8 C-128 -34 -98 -58 -84 -72 C-62 -106 62 -106 84 -72 C98 -58 128 -34 112 8 C70 26 -70 26 -112 8Z',{fill:c,...line(INK,4)});
export const bigMuffin=()=>fx([RR(-190,-160,380,320,8,'#ffffff',line(INK,4)),R(-172,-142,344,284,V(0,-142,0,142,'#cfe3dd','#a9c6bd')),
  D('M-90 10 H90 L66 112 H-66Z',{fill:'#e8c98a',...line(INK,4)}),D('M-58 18 L-46 110 M-22 22 L-18 110 M22 22 L18 110 M58 18 L46 110',stroke('#b98a4a',4)),dome(O(-20,-70,150,'#dda35c','#b9773a')),
  ...berry(-34,-42,12),...berry(34,-42,12),...berry(0,-12,13),C(-70,-22,4,'#8a5426'),C(72,-26,4,'#8a5426'),C(4,-74,4,'#8a5426')]);
export const bigDog=()=>fx([RR(-190,-160,380,320,8,'#ffffff',line(INK,4)),R(-172,-142,344,284,V(0,-142,0,142,'#cfe3dd','#a9c6bd')),
  D('M-90 10 H90 L74 112 H-74Z',{fill:'#e8c98a',...line(INK,4)}),D('M-24 70 V110 M24 70 V110',stroke('#b98a4a',4)),dome(O(-20,-70,150,'#dda35c','#b9773a')),
  D('M-96 -62 C-130 -56 -136 0 -112 20 C-94 20 -88 -20 -84 -44Z M96 -62 C130 -56 136 0 112 20 C94 20 88 -20 84 -44Z',{fill:'#a4632c',...line(INK,3)}),
  ...berry(-34,-42,12),...berry(34,-42,12),...berry(0,-12,13),D('M0 0 C-4 14 -22 14 -26 4 M0 0 C4 14 22 14 26 4',stroke(INK,3))]);
const muffinItems=()=>[D('M-20 0 H20 L15 24 H-15Z',{fill:'#e8c98a',...line(INK,2.5)}),D('M-10 3 L-8 22 M0 3 V22 M10 3 L8 22',stroke('#b98a4a',2)),D('M-25 2 C-31 -18 -14 -27 0 -27 C14 -27 31 -18 25 2 C12 7 -12 7 -25 2Z',{fill:'#c98544',...line(INK,2.5)}),C(-8,-13,3.4,'#2b2f5a'),C(9,-15,3.4,'#2b2f5a'),C(1,-5,3.4,'#2b2f5a')];
export const muffin=()=>fx(muffinItems());
// One half, cut face to the right; flip the prop for the other half.
export const half=()=>fx([D('M2 0 H-20 L-15 24 H2Z',{fill:'#e8c98a',...line(INK,2.5)}),D('M2 -27 C-14 -27 -31 -18 -25 2 C-16 6 -8 6 2 5Z',{fill:'#c98544',...line(INK,2.5)}),D('M2 -27 C7 -16 6 -4 2 5 V24 C-2 14 -3 -14 2 -27Z',{fill:'#f3d8a0',...line(INK,2)}),C(-11,-12,3.4,'#2b2f5a'),C(-3,-4,2.6,'#2b2f5a')]);

// ---- inserts ----
export const ad=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#b98a58','#8f6236')),...Array.from({length:46},(_,i)=>C((i*271)%1280,(i*163)%720,2+i%3,i%2?'#7d5227':'#d3a674',{opacity:.6})),
  G([R(-130,-90,260,190,'#fff3b8',line()),T('BAND SEEKS',0,-44,28,'#5c4022'),T('drummer, singer,',0,-8,22,'#5c4022'),T('guitars, name',0,22,22,'#5c4022'),C(0,-80,9,'#2f7fc0',line(INK,2))],{transform:{x:180,y:210,rotate:-5}}),
  G([R(-120,-150,240,290,'#dff0ea',line()),T('LAMP',0,-104,34,'#26343b'),P([[-46,-20],[46,-20],[26,-76],[-26,-76]],'#f0c44c',line()),R(-4,-20,8,70,INK),E(0,54,38,9,'#8b9aa3',line()),T('last one',0,104,26,'#a3241d'),C(0,-138,9,'#e8453c',line(INK,2))],{transform:{x:1100,y:300,rotate:4}}),
  G([R(-110,-60,220,130,'#f4f0e4',line()),T('PLEASE STOP',0,-10,25,'#26343b'),T('pinning things',0,24,22,'#26343b'),C(0,-50,9,'#6fb86f',line(INK,2))],{transform:{x:190,y:510,rotate:3}}),
  R(352,46,576,620,'#00000030'),R(344,36,576,520,'#fdfcf6',line(INK,4)),C(632,56,12,'#e8453c',line(INK,2)),
  T('HUMANS',632,170,96,'#26343b'),T('WANTED',632,268,96,'#26343b'),R(404,300,456,6,'#7fc9b0'),T('Must be one.',632,368,44,'#2f7f66'),T('Indoors. Some sitting.',632,430,36,'#5b6a72'),T('Take a tab if this is you:',632,506,26,'#8b9aa3'),
  ...[0,1,2,3,4,5,6,7].filter(i=>i!==2&&i!==3).map(i=>G([R(-35,0,70,104,'#fdfcf6',line(INK,2)),T('ME',0,62,30,'#26343b')],{transform:{x:380+i*72,y:556,rotate:[2,-2,0,0,3,-1,2,-3][i]}})),
  P([[489,556],[560,556],[554,566],[540,562],[524,569],[508,561]],'#fdfcf6'),P([[561,556],[632,556],[622,563],[604,569],[588,561],[570,567]],'#fdfcf6'),vignette('#2a160870')]);
export const letter=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#c98f5a','#8a5a30')),...Array.from({length:7},(_,i)=>R(0,i*110+30,1280,4,'#7d4f2866')),
  G([R(-318,-300,660,620,'#00000030'),R(-330,-312,660,620,'#fbf8ee',line(INK,4)),...Array.from({length:9},(_,i)=>R(-326,-206+i*56,652,3,'#b7d3e3')),R(-262,-310,3,616,'#e89a92'),
    T('To whom it may concern,',26,-220,42,'#2a4a8a',{font:'serif'}),T('Kyle is a human.',26,-108,58,'#2a4a8a',{font:'serif'}),T('I was there.',26,4,58,'#2a4a8a',{font:'serif'}),T("Kyle's mom",120,122,46,'#2a4a8a',{font:'serif'}),D('M16 142 C80 158 170 126 226 146',stroke('#2a4a8a',4)),
    C(-190,196,54,'none',{stroke:'#b9855066',strokeWidth:10})],{transform:{x:640,y:362,rotate:-2}}),vignette('#1a0c0490')]);
const face=(hair,beard)=>[R(-70,-80,140,160,'#bfe3ef',line()),D('M-62 80 C-60 40 60 40 62 80Z',{fill:'#4a7a86',...line()}),E(0,0,38,48,'#e0ac84',line()),...hair,C(-14,-4,4,INK),C(14,-4,4,INK),...beard];
const badge=(name,photo,x,rot)=>G([D('M-60 -420 L-8 -200 M60 -420 L8 -200',stroke('#2f8f74',22)),RR(-14,-206,28,30,5,'#c9d3d8',line()),RR(-160,-180,320,440,18,'#f7faf6',line(INK,5)),RR(-160,-180,320,70,18,'#2f8f74',line(INK,5)),T(name,0,-132,38,'#ffffff'),
  G(photo,{transform:{x:0,y:-10}}),T('HUMAN',0,150,56,'#26343b',{maxWidth:270}),RR(-130,178,260,58,8,'#c8281e',line()),T('ON TRIAL',0,220,40,'#ffffff',{maxWidth:230})],{transform:{x,y:350,rotate:rot}});
export const badges=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#26484a','#0c1a1c')),
  badge('MATTHEW',face([D('M-40 -14 C-46 -62 46 -62 40 -14 C26 -34 -26 -34 -40 -14Z',{fill:'#4a2f1c',...line()})],[D('M-18 22 C-8 32 14 32 22 16',stroke(INK,4)),D('M8 -20 L24 -26',stroke(INK,4))]),420,-4),
  badge('KYLE',[R(-70,-80,140,160,'#bfe3ef',line()),D('M-70 80 V-10 C-50 -66 34 -74 52 -20 C60 10 50 50 44 80Z',{fill:'#e8ae88',...line()}),D('M-34 -34 C-14 -52 16 -48 28 -26 C14 -14 -18 -12 -34 -34Z',{fill:'#f8d8c4',...line(INK,2)})],860,4),vignette()]);
export const values=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#eef1ec','#cfd8cf')),RR(252,40,792,600,10,'#00000022'),RR(240,28,792,600,10,'#2f8f74',line(INK,5)),RR(262,50,748,556,6,'#f7faf6'),
  T('OUR VALUES',636,142,68,'#26343b'),R(396,166,480,5,'#f0c44c'),T('Be curious.',636,248,50,'#2f7f66'),T('Be kind.',636,326,50,'#2f7f66'),T('Return the good scissors.',636,404,50,'#2f7f66',{maxWidth:680}),
  G([RR(-250,-38,500,76,4,'#fff3b8',line()),T('We know, Colin.',0,14,40,'#a3241d',{font:'serif'})],{transform:{x:650,y:524,rotate:-3}}),vignette('#1a241c50')]);
const pan=night=>[R(0,0,1280,720,night?V(0,0,0,720,'#0e2226','#061012'):V(0,0,0,720,'#d9b98a','#a87f4e')),...(night?[]:Array.from({length:6},(_,i)=>R(0,i*124+40,1280,4,'#8a6237'))),
  E(640,596,420,40,'#00000040')];
// Kyle's lunchbox, open, seen from the front. `empty` leaves only crumbs.
export function box({night=false,empty=false}={}){const c=night?['#9a453c','#7a332c','#331816']:['#f0604a','#d8432f','#7c2018'];return art(1280,720,[...pan(night),
  RR(330,70,620,270,40,c[1],line(INK,6)),RR(362,100,556,220,26,c[2],line(INK,4)),T("THIS BELONGS TO KYLE",640,146,30,night?'#a98078':'#f4c9b8'),T('(hello!)',640,182,26,night?'#a98078':'#f4c9b8'),
  RR(316,320,648,60,16,c[2],line(INK,6)),
  ...(empty?[C(560,362,6,'#c98544',line(INK,2)),C(590,368,4,'#c98544',line(INK,2)),C(700,364,5,'#c98544',line(INK,2))]:[P([[356,372],[500,372],[500,250]],'#f6ead0',line(INK,4)),P([[372,366],[494,366],[494,350],[390,350]],'#7fb86a',line(INK,2)),RR(820,268,90,110,18,'#e8b63f',line(INK,4)),R(842,248,46,26,'#c98f2a',line(INK,3))]),
  RR(316,372,648,230,34,V(0,372,0,602,c[0],c[1]),line(INK,6)),T("KYLE'S",640,520,86,night?'#d8c4bc':'#ffffff'),
  ...(night?[R(0,0,1280,720,O(640,300,700,'#7fe3e01c','#04141a50','#010507d8'))]:[vignette('#2a160860')])]);}
export const openBox=(full=false)=>fx([RR(-38,-60,76,42,8,'#d8432f',line()),RR(-31,-54,62,34,5,'#7c2018',line(INK,2)),...(full?[P([[-26,-20],[-6,-20],[-6,-40]],'#f6ead0',line(INK,2)),RR(14,-38,12,20,4,'#e8b63f',line(INK,2))]:[]),RR(-40,-22,80,40,8,'#e8543f',line()),T("KYLE'S",0,6,16,'#ffffff')]);
export const form=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#26484a','#0c1a1c')),RR(258,38,784,650,10,'#00000040'),RR(246,26,784,650,10,'#8a6237',line(INK,5)),R(276,62,724,590,'#fdfcf6',line(INK,2)),RR(550,8,176,58,10,'#b9c3c8',line(INK,4)),
  T('EVALUATION: DAY ONE',638,136,42,'#26343b'),R(330,158,616,4,'#b9c3c8'),T('BASIL was asked: 1 stop sign, 214 muffins',638,212,30,'#5b6a72',{maxWidth:620}),T('BASIL asked: "What is lunch?"',638,266,34,'#2f7f66'),R(330,296,616,4,'#b9c3c8'),
  T('IS IT GOOD?',638,392,66,'#26343b'),RR(462,452,76,76,8,'#ffffff',line(INK,5)),T('yes',632,512,78,'#26343b'),T('?',728,512,78,'#26343b')]);
// The marks are drawn well above their anchor, so no contact shadow falls on the paper.
export const tick=()=>fx([D('M-34 -212 L-8 -184 L42 -256',stroke('#c8281e',13))]);
export const strike=()=>fx([D('M-32 -184 C-10 -204 12 -222 38 -250',stroke('#c8281e',13))]);
export const pen=()=>fx([G([P([[0,0],[10,-30],[-10,-30]],'#f4e6c8',line(INK,3)),RR(-11,-230,22,204,5,'#c8281e',line(INK,3)),R(-11,-60,22,12,'#e8b63f')],{transform:{rotate:28}})]);

// ---- sets ----
export const interviewRoom=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#f3e6d6','#dcc4a8')),...Array.from({length:16},(_,i)=>R(i*82,0,3,560,'#e2cdb2')),
  C(250,220,130,'#ffffff',line('#8b9a92',6)),C(250,220,112,V(0,108,0,332,'#bfe3ef','#eaf6f4')),D('M146 262 C190 236 230 270 270 250 C310 234 330 250 354 262 C340 306 300 332 250 332 C200 332 160 306 146 262Z',{fill:'#8fbf98'}),R(247,108,6,224,'#8b9a92'),
  RR(470,70,250,190,6,'#2f8f74',line()),T('YOU ARE VALID',595,134,28,'#ffffff'),T('Your parking',595,186,24,'#bfeedd'),T('is not.',595,218,24,'#bfeedd'),
  RR(850,90,330,170,8,'#ffffff',line()),T('INTERVIEWS TODAY',1015,130,24,'#26343b'),D('M880 150 H1150',stroke('#b9c3c8',3)),T('Human?   401',1015,190,26,'#2f7f66'),T('Biscuits?   0',1015,230,26,'#c8281e'),
  R(0,560,1280,160,V(0,560,0,720,'#b98a5c','#7d5630')),R(0,556,1280,6,INK),E(640,640,470,54,'#6fb8a2'),E(640,640,420,42,'#8fd0ba'),R(0,0,1280,720,O(640,320,860,'#ffffff18','#00000000','#2a180c60'))]);
export const sofa=()=>fx([RR(-200,-190,400,130,28,'#e8a13f',line()),RR(-190,-96,380,56,16,'#f0b659',line()),RR(-224,-130,46,100,18,'#d58c2c',line()),RR(178,-130,46,100,18,'#d58c2c',line()),R(-190,-34,20,34,'#5c4022',line()),R(170,-34,20,34,'#5c4022',line())]);
export const armchair=()=>fx([RR(-86,-196,172,140,28,'#6fb8a2',line()),RR(-80,-96,160,56,16,'#8fd0ba',line()),RR(-108,-130,42,100,16,'#4f9a84',line()),RR(66,-130,42,100,16,'#4f9a84',line()),R(-86,-34,16,34,'#5c4022',line()),R(70,-34,16,34,'#5c4022',line())]);
export const stool=()=>fx([D('M-24 -78 L-38 0 M24 -78 L38 0 M-30 -34 H30',stroke(INK,12)),D('M-24 -78 L-38 0 M24 -78 L38 0 M-30 -34 H30',stroke('#c98f5a',6)),RR(-46,-94,92,20,8,'#e8b63f',line())]);
export const crate=()=>fx([RR(-74,-92,148,92,6,'#c98f5a',line()),R(-74,-64,148,5,'#8a5a30'),R(-74,-34,148,5,'#8a5a30'),RR(-82,-102,164,16,5,'#d9a870',line())]);
export const easel=()=>fx([D('M-10 -270 L-62 0 M10 -270 L62 0 M0 -270 V-30',stroke(INK,13)),D('M-10 -270 L-62 0 M10 -270 L62 0 M0 -270 V-30',stroke('#c98f5a',7)),RR(-76,-128,152,14,4,'#d9a870',line())]);
export const back=()=>fx([RR(-70,-56,140,112,6,'#c9a06a',line()),D('M-70 -56 L70 56 M70 -56 L-70 56',stroke('#a87f4e',4)),RR(-42,-14,84,28,4,'#f7faf6',line(INK,2)),T('GO',0,8,22,'#2f7f66')]);
export const lanyard=(visitor=false)=>fx([D('M-26 -66 L-2 8 M26 -66 L2 8',stroke(visitor?'#e8b63f':'#2f8f74',6)),RR(-22,4,44,54,5,visitor?'#fff3b8':'#f7faf6',line(INK,2.5)),...(visitor?[T('VISITOR',0,20,10,'#26343b',{maxWidth:38}),T('?',0,50,30,'#c8281e')]:[R(-20,6,40,12,'#2f8f74'),C(0,30,7,'#e0ac84',line(INK,1.5)),R(-15,42,30,9,'#c8281e')])]);
export const tissue=()=>fx([D('M-16 -14 L-4 -20 L6 -14 L18 -18 L14 6 L18 20 L2 14 L-12 22 L-14 4Z',{fill:'#ffffff',...line(INK,2.5)}),D('M-6 -10 L-2 10 M6 -8 L8 8',stroke('#b9c3c8',2))]);
export const zoomed=(set,at,k)=>art(1280,720,[G(set.items,{transform:{x:640-at.x*k,y:330-at.y*k,scale:k}})]);
export const snackPile=()=>fx([...[[-44,-20,-18,'#e8543f'],[40,-24,16,'#5eb7e6'],[-2,-44,4,'#f0c44c'],[-24,4,-6,'#6fb86f'],[26,4,8,'#c86ab8'],[0,-14,0,'#f4f0e4']].map(([x,y,r,c])=>G([RR(-20,-28,40,54,5,c,line(INK,2.5)),R(-20,-20,40,4,'#ffffff88'),C(0,6,9,'#ffffffaa')],{transform:{x,y,rotate:r}}))]);
export const crisp=()=>fx([RR(-14,-20,28,38,4,'#f0c44c',line(INK,2.5)),R(-14,-14,28,4,'#ffffff88'),C(0,4,6,'#ffffffaa')]);
export const glass=()=>fx([D('M-13 -36 H13 L10 4 H-10Z',{fill:'#e8b63f',...line(INK,2.5)}),E(0,-34,12,4,'#fff3c4'),C(-4,-16,2,'#fff3c4',{anim:{type:'float',speed:.8,amplitude:5}}),C(4,-8,2,'#fff3c4',{anim:{type:'float',speed:1.1,amplitude:5,phase:.4}})]);
// The other side of the totally normal mirror: the room beyond is the backdrop,
// `glassWall` is the dark near wall that covers everyone below the sill.
export const beyond=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#d5dfe0','#a9b8ba')),...[0,1,2,3,4,5].map(i=>R(260+i*150,0,4,560,'#93a3a6')),RR(850,140,96,120,5,'#f7faf6',line()),T('EVAL',898,180,22,'#26343b'),T('ROOM 4',898,206,18,'#26343b'),C(390,180,30,'#26343b',line()),C(390,180,18,'#c8281e'),R(0,440,1280,280,'#9fb0b2')]);
export const glassWall=()=>fx([R(-640,-430,1280,80,'#0f1e22'),R(-640,-350,170,360,'#0f1e22'),R(470,-350,170,360,'#0f1e22'),R(-640,0,1280,320,V(0,0,0,300,'#142a2f','#081214')),R(-478,-358,956,366,'#9fd8d014',line('#04090a',12)),P([[-400,-350],[-300,-350],[-440,0],[-470,0],[-470,-120]],'#ffffff16'),
  RR(-130,-412,260,38,5,'#26484a',line('#04090a',3)),T('TOTALLY NORMAL WINDOW',0,-386,18,'#bfeedd',{maxWidth:240}),RR(-300,40,600,18,4,'#26484a',line('#04090a',3)),...[-260,-220,-180,180,220,260].map((x,i)=>C(x,49,5,['#7fe3c0','#f0c44c','#e8543f'][i%3],{anim:{type:'blink',speed:.3+.07*i,phase:i/6}}))]);
export const corner=()=>art(1280,720,[R(0,0,1280,720,V(0,0,1280,0,'#1c3a38','#2f5f58','#1a3230')),...[0,1,2].flatMap(i=>[RR(70,110+i*140,430,16,3,'#8a5a30',line()),...[0,1,2,3,4,5].map(k=>RR(92+k*66,110+i*140-(60+((k*37+i*23)%34)),52,60+((k*37+i*23)%34),3,['#e8543f','#f0c44c','#5eb7e6','#f4f0e4','#6fb86f','#c86ab8'][(k*5+i)%6],line(INK,2.5)))]),
  T('STATIONERY (NO SCISSORS)',285,60,24,'#bfeedd'),RR(1070,150,120,330,8,'#26484a',line()),...[0,1,2,3].map(i=>RR(1084,166+i*78,92,64,4,'#3b6a66',line(INK,2.5))),...[0,1,2,3].map(i=>R(1116,194+i*78,28,8,'#c9d3d8')),R(0,0,1280,720,O(800,300,560,'#ffe9b83a','#ffe9b810','#050d0ce0'))]);
export const nightfall=(deep=false)=>fx([R(-1300,-960,2600,1500,O(0,deep?-274:-250,760,...(deep?['#02080cc4','#010507e4','#010304f2']:['#04141a50','#030d12b0','#010507e8'])))]);
export const faceGlow=()=>fx([C(0,0,170,O(0,0,170,'#7fe3e038','#7fe3e014','#7fe3e000'),{anim:{type:'pulse',speed:.2,amplitude:1}})]);
export const amber=()=>fx([R(-700,-740,1400,800,V(-700,0,700,0,'#ff9a3c30','#ffb86018','#6a3a7a28'))]);
export const redGlow=()=>fx([C(0,0,60,'#ff5a4800')]);
