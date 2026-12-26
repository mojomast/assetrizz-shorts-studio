// Artwork for HUMAN IN THE LOOP, episode three: red things, a two-way mirror and a boat.
import {draw,art,fx} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;
const RED='#dc3a2d',DEEP='#9c2019',PALE='#ff9a86',left={align:'left'};
const stroke=(d,color,w,o={})=>D(d,{fill:'none',stroke:color,strokeWidth:w,...o});
// Props cast a small shadow at their origin: `from` draws the art away from it, so the
// origin can hide behind something. Full-frame overlays keep theirs at the corner (24,704).
const from=(x,y,items)=>fx([G(items,{transform:{x,y}})]),over=items=>from(616,-344,items);
const vignette=(c='#04100fb0')=>R(0,0,1280,720,O(640,340,820,'#00000000','#00000000',c));

// ---- the red team's idea of red. Origins: head pieces at the face, body pieces at the chest ----
export const cape=()=>fx([D('M-40 0 C-74 40 -112 150 -104 254 L-66 238 L-34 262 L2 240 L38 262 L70 238 L106 254 C112 150 78 40 44 0Z',{fill:V(0,0,0,260,'#c22c21',DEEP),...line()}),stroke('M-52 60 C-66 120 -72 180 -70 230 M56 60 C70 120 76 180 74 230',DEEP,4)]);
export const bib=()=>fx([D('M-42 -48 L-20 -52 C-14 -28 20 -28 26 -52 L48 -48 C44 -20 50 20 52 50 C24 60 -18 60 -46 50 C-44 20 -38 -20 -42 -48Z',{fill:V(0,-50,0,56,RED,'#b92a1f'),...line()}),stroke('M-42 40 C-14 50 20 50 48 40','#ffffff',4),T('RED',3,14,34,'#ffffff')]);
export const band=()=>fx([D('M-26 -4 C-12 -10 14 -10 28 -4 L27 7 C14 1 -12 1 -25 7Z',{fill:RED,...line(INK,2)}),D('M26 -2 L46 -12 L42 2 L52 12 L27 6Z',{fill:'#c22c21',...line(INK,2)})]);
const stalk=(x,s)=>[stroke(`M${x} -44 L${x+s*8} -66`,RED,8),C(x+s*9,-73,11,'#ffffff',line(INK,2)),C(x+s*9+2,-72,5,INK)];
export const hood=(sleep=false)=>from(0,45,[
  stroke('M-9 -46 C-20 -84 -58 -92 -84 -70 M9 -46 C20 -84 58 -92 84 -70',DEEP,4),
  D(sleep?'M-39 34 C-50 -68 50 -68 39 34 C34 24 28 18 0 18 C-28 18 -34 24 -39 34Z':'M-39 30 C-50 -68 50 -68 39 30 C34 8 30 -13 0 -15 C-30 -13 -34 8 -39 30Z',{fill:V(0,-52,0,30,'#ee4a3a','#c22c21'),...line()}),
  stroke(sleep?'M-26 -30 C-10 -40 10 -40 26 -30 M-32 -12 C-12 -20 12 -20 32 -12':'M-22 -34 C-8 -42 8 -42 22 -34',DEEP,3),...stalk(-13,-1),...stalk(13,1)]);
// The hood is loose enough to fit a monitor.
export const hoodWide=()=>from(0,47,[stroke('M-14 -50 C-30 -90 -70 -96 -100 -70 M14 -50 C30 -90 70 -96 100 -70',DEEP,4),D('M-54 8 C-60 -66 60 -66 54 8 C46 -20 40 -34 0 -36 C-40 -34 -46 -20 -54 8Z',{fill:V(0,-52,0,20,'#ee4a3a','#c22c21'),...line()}),...stalk(-18,-1),...stalk(18,1)]);
export const lobsterBack=()=>fx([...[-1,1].flatMap(s=>[-34,-4,26].map((y,i)=>D(`M${s*44} ${y} C${s*74} ${y-14} ${s*92} ${y+4} ${s*(100-i*6)} ${y+36} C${s*84} ${y+20} ${s*66} ${y+14} ${s*44} ${y+16}Z`,{fill:'#c22c21',...line(INK,2)}))),
  D('M-26 60 C-30 110 -22 150 -16 170 L-46 214 L-16 206 L0 222 L16 206 L46 214 L16 170 C22 150 30 110 26 60Z',{fill:DEEP,...line()})]);
export const shell=()=>fx([D('M-52 -58 C-30 -74 30 -74 52 -58 C64 -20 64 40 50 66 C22 80 -22 80 -50 66 C-64 40 -64 -20 -52 -58Z',{fill:V(-60,0,60,0,'#c22c21','#ee4a3a','#b92a1f'),...line()}),
  D('M-32 -42 C-14 -50 14 -50 32 -42 C40 -10 40 36 30 58 C12 66 -12 66 -30 58 C-40 36 -40 -10 -32 -42Z',{fill:PALE,...line(INK,2)}),...[-18,6,30].map(y=>stroke(`M-37 ${y} C-14 ${y+9} 14 ${y+9} 37 ${y}`,'#c4513f',4))]);
export const claw=()=>fx([D('M-15 -6 C-50 -30 -54 -88 -20 -122 C-14 -100 -8 -90 1 -80 C4 -102 18 -124 40 -128 C60 -88 50 -30 16 -6Z',{fill:V(-50,0,54,0,'#c22c21','#ee4a3a','#c22c21'),...line()}),stroke('M-30 -40 C-34 -60 -30 -80 -24 -92',PALE,5),stroke('M2 -78 C2 -62 -2 -52 -6 -46',DEEP,4),
  RR(-19,-12,38,24,7,'#f4f0e4',line()),stroke('M-10 0 H10','#b9b3a4',3)]);

// ---- hand props ----
export const lead=()=>fx([stroke('M-22 0 C-60 6 -66 70 -40 130 C-20 180 -90 200 -120 260 M30 0 C70 6 66 80 44 140 C30 190 96 210 130 260','#e88a2a',7),RR(-30,-13,34,26,5,'#f4f0e4',line()),RR(4,-15,32,30,5,'#e88a2a',line()),T('ON?',-13,5,11,INK)]);
export const leadOut=()=>fx([stroke('M-62 0 C-90 20 -84 90 -60 140 C-40 190 -100 210 -130 260 M66 0 C96 20 88 90 64 150 C50 200 110 220 140 260','#e88a2a',7),RR(-66,-13,34,26,5,'#f4f0e4',line()),stroke('M-30 -6 H-16 M-30 6 H-16','#c9d3d8',5),RR(38,-15,32,30,5,'#e88a2a',line())]);
export const fan=()=>fx([-2,-1,0,1,2].map(i=>G([RR(-13,-44,26,40,3,'#ffffff',line(INK,2)),RR(-9,-40,18,32,2,'#c8604f')],{transform:{x:i*7,y:Math.abs(i)*3,rotate:i*15}})));
export const playing=(red=true)=>fx([G([RR(-13,-20,26,40,3,'#ffffff',line(INK,2)),red?D('M0 11 C-13 1 -8 -10 0 -3 C8 -10 13 1 0 11Z',{fill:RED}):P([[0,-11],[8,0],[0,11],[-8,0]],INK)],{anim:{type:'spin',speed:red?.7:.5}})]);
export const oneCard=()=>fx([RR(-20,-30,40,60,4,'#dfeef6',line()),R(-20,-22,40,12,'#2f6f9f'),stroke('M-12 2 H12 M-12 12 H6','#5b6a72',3)]);
export const page=()=>fx([RR(-30,-42,60,84,2,'#fffdf4',line()),stroke('M-20 -26 H16 M-20 -12 H20 M-20 2 H12 M-20 16 H20 M-20 28 H4','#c8281e',3)]);
export const sandwich=()=>fx([P([[-24,8],[24,8],[0,-20]],'#f3ddb0',line(INK,2)),stroke('M-22 11 H22','#6fb86f',5),P([[-25,14],[25,14],[20,20],[-20,20]],'#e6c88e',line(INK,2))]);
export const muffin=()=>fx([D('M-19 2 C-27 -24 27 -24 19 2Z',{fill:'#c98f4a',...line(INK,2)}),D('M-16 2 H16 L11 22 H-11Z',{fill:'#e8b63f',...line(INK,2)}),C(-6,-8,2.5,INK),C(6,-10,2.5,INK)]);
export const mask=()=>fx([stroke('M-28 0 H30','#26343b',4),D('M-27 -8 C-12 -13 14 -13 29 -8 C31 6 22 12 8 9 C4 7 -2 7 -6 9 C-20 12 -29 6 -27 -8Z',{fill:'#7fe3c0',...line(INK,2)}),T('LISTENING',1,3,9,'#12363a',{maxWidth:50})]);
export const zzz=(x=24,y=-90)=>from(x,y,[0,1,2].map(i=>T('z',0,0,22+i*8,'#bfeedd',{transform:{x:i*18,y:-i*16},anim:{type:'steam',speed:.22,amplitude:36,phase:i/3}})));
export const packet=()=>fx([D('M-24 -40 L24 -40 L28 34 H-28Z',{fill:'#2f7f4f',...line()}),stroke('M-22 -32 H22','#bff0a0',4),T('SEA',0,-6,15,'#f7faf6'),T('WEED',0,11,15,'#f7faf6'),stroke('M-16 22 q5 -6 10 0 q5 6 10 0 q5 -6 10 0','#bff0a0',3)]);
export const nori=()=>fx([D('M-20 -14 L16 -18 L20 12 L4 8 L-4 14 L-18 12Z',{fill:'#1f4a30',...line(INK,2)}),stroke('M-12 -6 L10 -9 M-10 3 L10 1','#3f7a52',3)]);
export const nothing=()=>fx([C(0,0,1,'#00000000')]);
export const noodles=()=>fx([P([[-17,-34],[17,-34],[12,0],[-12,0]],'#f7faf6',line(INK,2)),P([[-15,-22],[15,-22],[13,-10],[-13,-10]],'#e8543f'),stroke('M4 -34 L16 -58 M8 -34 L23 -55','#c98f5a',3)]);
export const cup=()=>fx([D('M-15 -32 H15 V0 H-15Z M15 -26 C30 -28 30 -6 15 -8',{fill:'#26343b',...line()}),stroke('M-9 -20 H8','#7fe3c0',4)]);

// ---- furniture (named so that costumes keep their own depth) ----
export const consoleUnit=()=>fx([RR(-190,-196,380,20,6,'#f7faf6',line()),RR(-176,-176,352,178,4,V(0,-176,0,0,'#cfdad8','#93a5a5'),line()),RR(-150,-150,150,60,6,'#26343b',line()),stroke('M-136 -120 H-110 L-100 -138 L-86 -104 L-74 -120 H-18','#7fe3c0',4),...[0,1,2].map(i=>C(40+i*40,-120,11,['#7fe3c0','#f0c44c','#e8543f'][i],line(INK,2))),T('TEST BENCH',80,-60,20,'#4a5b60')]);
export const locker=(open=false)=>fx([RR(-66,-340,132,342,6,V(-66,0,66,0,'#b9c6c7','#8a9b9d'),line()),...(open?[RR(-56,-328,112,156,4,'#1d3a3c',line()),C(0,-244,78,O(0,-244,78,'#ffe9a8cc','#ffe9a800')),RR(-40,-226,80,42,7,RED,line(INK,2)),stroke('M-13 -226 V-240 H13 V-226',INK,5),T("KYLE'S",0,-199,16,'#ffffff'),D('M66 -328 L128 -312 V-164 L66 -170Z',{fill:'#9fb0b2',...line()}),RR(82,-262,30,28,2,'#ffe98a',line(INK,2))]
  :[RR(-56,-328,112,156,4,'#a3b3b5',line(INK,2)),RR(38,-262,8,30,3,'#5b6a72',line(INK,2)),G([R(-32,-30,64,60,'#ffe98a',line(INK,2)),T('ASK',0,-4,21,'#26343b'),T('ME',0,19,21,'#26343b')],{transform:{x:-12,y:-254,rotate:-4}}),stroke('M-54 -170 H54','#ffe9a8',4)]),RR(-56,-160,112,150,4,'#a3b3b5',line(INK,2)),...[-138,-124,-110].map(y=>R(-34,y,68,4,'#6f8284'))]);
export const crate=()=>fx([RR(-54,-92,108,94,5,'#8fa3a6',line()),RR(-44,-82,88,30,4,'#a9bbbd',line(INK,2)),RR(-16,-72,32,10,4,'#5b6a72')]);
export const easel=()=>fx([stroke('M-80 0 L-60 -330 M80 0 L60 -330','#8a5a30',9),RR(-104,-330,208,170,5,'#f7faf6',line()),stroke('M-86 -290 C-60 -310 -50 -260 -30 -286 C-14 -304 0 -262 14 -286 M-60 -220 H-20 L-10 -240 H-70Z','#2f6f9f',4),stroke('M30 -200 q8 -10 16 0 q8 10 16 0 q8 -10 16 0','#2f6f9f',4),T('?',18,-216,34,RED)]);
export const gloom=(a='99',glow)=>over([R(-760,-420,1520,840,O(0,40,780,'#0a162000','#0a1620'+a,'#050c14b8')),...(glow?[C(glow[0],glow[1],210,O(glow[0],glow[1],210,'#7fe3c044','#7fe3c000'))]:[])]);

export const gloomLow=()=>over([R(-640,-120,1280,480,V(0,-120,0,-10,'#060e1400','#060e1462')),C(240,-10,230,O(240,-10,230,'#7fe3c04c','#7fe3c000'))]);

// ---- sets ----
const panels=(c)=>Array.from({length:9},(_,i)=>R(i*160,0,4,560,c));
export const wall=(night=false)=>art(1280,720,night?[R(0,0,1280,720,V(0,0,0,720,'#1c3038','#0f1c22')),...panels('#12222a'),C(1040,170,330,O(1040,170,330,'#ffd79a55','#ffd79a00')),C(1040,170,26,'#ffe9b8'),C(250,250,170,O(250,250,170,'#7fe3c022','#7fe3c000')),vignette('#03080cc8')]
  :[R(0,0,1280,720,V(0,0,0,720,'#d5dfe0','#a9b8ba')),...panels('#93a3a6'),C(1090,150,50,'#26343b',line()),C(1090,150,30,'#c8281e'),vignette('#10202478')]);
// Evaluation room with the lights out: the mirror gives up its secret.
const WALLD=['#1f2e34','#152126'];
export const testDark=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,560,...WALLD)),...panels('#101a1f'),RR(196,86,888,218,6,V(0,86,0,304,'#d9b978','#8f7440')),C(640,60,420,O(640,60,420,'#fff3c488','#fff3c400')),
  RR(610,96,236,58,4,'#f7faf6',line()),T('YOU ARE A MIRROR',728,133,22,'#26343b'),RR(900,104,150,96,4,'#26343b',line()),...[0,1,2].map(i=>stroke(`M916 ${126+i*22} h${100-i*24}`,'#7fe3c0',4)),
  RR(40,110,110,150,5,'#33464e',line()),T('EVAL',95,142,24,'#0f181c'),T('ROOM 4',95,168,20,'#0f181c'),C(1190,150,40,'#0f181c',line()),C(1190,150,24,'#4a1512')]);
export const wallMask=()=>fx([R(-460,-56,920,256,V(0,-360,0,200,...WALLD)),...[-320,-160,0,160,320].map(x=>R(x,-40,4,240,'#101a1f')),D('M-460 -290 H460 V-40 H-460Z M-444 -274 V-56 H444 V-274Z',{fill:'none',...line('#0b1216',3)}),...[[-460,-290,16,250],[444,-290,16,250],[-460,-290,920,16],[-460,-56,920,16]].map(([x,y,w,h])=>R(x,y,w,h,'#0f181c')),
  P([[-380,-274],[-300,-274],[-400,-56],[-444,-56],[-444,-120]],'#ffffff14'),T('TOTALLY NORMAL MIRROR',0,-12,18,'#5d757d'),R(-640,200,1280,160,V(0,200,0,360,'#1b292e','#0c1417')),R(-640,196,1280,6,'#05090b')]);
export const testNight=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#3d5761','#263b44')),...panels('#2b414a'),RR(180,70,920,250,10,'#101b20',line()),RR(196,86,888,218,6,V(196,0,1084,0,'#16262c','#243a42','#16262c')),P([[260,86],[380,86],[270,304],[196,304],[196,214]],'#ffffff0c'),T('TOTALLY NORMAL MIRROR',640,346,18,'#5d757d'),
  RR(40,110,110,150,5,'#8fa3a6',line()),T('EVAL',95,142,24,'#1b2229'),T('ROOM 4',95,168,20,'#1b2229'),T('quiet please',95,204,14,'#1b2229'),T('it is thinking',95,224,14,'#1b2229'),C(1190,150,40,'#101b20',line()),C(1190,150,24,'#5a1a15'),
  R(0,560,1280,160,V(0,560,0,720,'#30474f','#1a2a31')),R(0,556,1280,6,'#0a1114'),C(640,200,560,O(640,200,560,'#ffd79a40','#ffd79a00'))]);
export const pendant=()=>fx([R(-2,-420,4,420,INK),D('M-60 24 C-60 -26 60 -26 60 24Z',{fill:'#f4c95a',...line()}),E(0,30,46,10,'#fff3c4')]);
export const booth=(late=false)=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#71857b','#47564f')),R(0,0,1280,40,'#33423b'),
  RR(470,120,340,92,5,'#f7faf6',line()),T('REMEMBER:',640,152,20,'#4a7a66'),T('YOU ARE A MIRROR',640,192,32,'#26343b'),
  RR(60,96,300,200,8,'#1b242b',line()),RR(72,108,276,176,4,'#0f2a2a'),RR(150,140,120,92,10,'#8fd9bf',line()),RR(162,152,96,68,6,'#123236'),stroke('M186 176 v18 M234 176 v18 M196 206 H224','#7fe3c0',7),T(late?'REC  2:16':'REC',300,274,16,'#e8543f'),
  RR(900,96,320,190,6,'#f0c44c',line()),T('DAYS SINCE WEN',1060,132,26,'#26343b'),T('LAST WENT OUTSIDE',1060,162,26,'#26343b'),RR(985,176,150,94,6,'#26343b',line()),T(late?'215':'214',1060,247,72,'#ffffff'),
  R(40,420,330,12,'#8a5a30',line()),...[0,1,2,3,4,5].map(i=>P([[62+i*50,372],[98+i*50,372],[93+i*50,420],[67+i*50,420]],i%2?'#f7faf6':'#e8543f',line(INK,2))),...[0,1,2,3].map(i=>P([[87+i*50,324],[123+i*50,324],[118+i*50,372],[92+i*50,372]],i%2?'#e8543f':'#f7faf6',line(INK,2))),
  D('M980 560 C960 470 1000 400 1050 398 C1110 396 1150 470 1140 560Z',{fill:'#5a7fa8',...line()}),stroke('M1052 402 V556','#2f4a66',4),T('zz',1106,440,24,'#cfe0ee'),
  R(0,560,1280,160,'#2c3834'),R(0,556,1280,6,INK),vignette('#050b0990')]);
export const glass=()=>over([R(-640,-360,1280,720,late0),P([[-520,-360],[-330,-360],[-560,360],[-640,360],[-640,40]],'#ffffff10'),P([[180,-360],[250,-360],[20,360],[-60,360]],'#ffffff0c')]);
const late0='#0c1c1a18';
export const lift=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#f6f2e2','#b8b39c')),R(440,130,400,430,V(440,0,840,0,'#b9b49e','#e9e4d0','#b9b49e')),...[520,640,760].map(x=>R(x,130,3,430,'#a39d86')),RR(560,136,160,16,6,'#ffffff'),E(640,170,220,60,O(640,170,220,'#ffffffcc','#ffffff00')),RR(452,430,376,12,5,'#8b9aa3',line()),P([[440,560],[840,560],[880,720],[400,720]],'#8f8a76')]);
export const liftDoor=()=>fx([RR(-100,-255,200,516,2,V(-100,0,100,0,'#aebabd','#dfe6e8','#a5b2b5'),line()),R(-70,-225,140,3,'#8b9aa3'),R(-70,200,140,3,'#8b9aa3')]);
export const liftFront=()=>over([R(-640,-360,440,720,V(0,-360,0,360,'#eef1ec','#cfd8cf')),R(200,-360,440,720,V(0,-360,0,360,'#eef1ec','#cfd8cf')),R(-202,-360,404,130,V(0,-360,0,360,'#eef1ec','#cfd8cf')),
  R(-216,-246,16,526,'#5b6a72',line()),R(200,-246,16,526,'#5b6a72',line()),R(-216,-246,432,16,'#5b6a72',line()),RR(-70,-322,140,56,6,'#1b242b',line()),T('4',-22,-282,40,'#ffb87a'),P([[14,-282],[44,-282],[29,-306]],'#ffb87a'),
  RR(258,-20,50,96,6,'#8b9aa3',line()),C(283,8,13,'#f4c95a',line(INK,2)),C(283,48,13,'#f7faf6',line(INK,2)),RR(-520,-190,210,150,5,'#f7faf6',line()),T('IS IT GOOD?',-415,-150,24,'#26343b'),stroke('M-490 -70 C-440 -74 -400 -100 -340 -124',RED,5),T('yes?',-350,-134,18,RED),
  R(-640,280,1280,80,V(0,280,0,360,'#b7c0b6','#7d877d')),R(-640,276,1280,6,INK),
  G([D('M-30 0 H30 L22 60 H-22Z',{fill:'#f4f7f8',...line()}),D('M0 0 C-14 -50 -60 -60 -70 -110 C-24 -104 -4 -60 0 0 M0 0 C12 -60 60 -70 74 -124 C24 -112 4 -60 0 0 M0 0 C-8 -70 -4 -110 8 -150 C22 -108 12 -60 0 0',{fill:'#4fa35c',...line(INK,2)})],{transform:{x:440,y:214}})]);
export const outside=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,560,'#bfe3ef','#f3f7ee')),C(980,150,240,O(980,150,240,'#ffffff','#ffffff00')),C(980,150,60,'#fffbe0'),D('M0 470 C260 420 520 460 760 440 C980 420 1140 450 1280 430 V560 H0Z',{fill:'#b7b88e'}),
  R(0,0,300,600,V(0,0,300,0,'#cfd8cf','#b3beb5'),line()),R(90,180,160,420,'#26343b',line()),R(100,190,140,410,V(100,0,240,0,'#3b5058','#5b7078')),T('OUT',170,164,26,'#26343b'),
  ...[[760,1],[1120,.8]].map(([x,s])=>G([stroke('M0 0 V-190 M0 -120 C-30 -160 -70 -170 -90 -220 M0 -150 C30 -190 70 -200 96 -250 M0 -190 C-6 -230 -30 -260 -36 -300 M0 -190 C10 -230 34 -250 40 -290 M-52 -174 C-60 -200 -52 -220 -54 -240 M56 -206 C60 -230 54 -250 60 -270','#6b4a34',10)],{transform:{x,y:560,scale:s*1.25}})),
  R(0,556,1280,164,V(0,556,0,720,'#a8a583','#767458')),...Array.from({length:34},(_,i)=>E(330+(i*197)%930,574+(i*67)%130,13,6,['#d9782f','#c8542f','#e0a53a'][i%3],line('#7a4a22',2))),
  G([E(0,0,12,6,'#d9782f',line('#7a4a22',2))],{transform:{x:820,y:330},anim:{type:'snow',speed:.2,amplitude:200}}),vignette('#4a40204a')]);

// ---- inserts ----
const desk=(a='#d9b98a',b='#a87f4c')=>[R(0,0,1280,720,V(0,0,0,720,a,b)),...[130,290,450,610].map(y=>R(0,y,1280,3,'#8a6236'))];
export const missing=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#eef1ec','#cfd8cf')),R(0,610,1280,8,'#b3beb5'),RR(370,24,540,600,3,'#fffdf4',line()),...[[392,14,-8],[826,16,6]].map(([x,y,r])=>G([R(0,0,64,26,'#f4e3a0cc')],{transform:{x,y,rotate:r}})),
  T('MISSING',640,122,92,'#c8281e'),RR(520,196,240,126,20,RED,line(INK,5)),stroke('M596 196 V154 H684 V196',INK,14),T("KYLE'S",640,274,46,'#ffffff'),C(690,170,0.1,INK),
  T('LUNCHBOX',640,382,44,'#26343b'),T('Red. Rectangular. Loyal.',640,428,30,'#26343b'),T('Last seen: Monday, on its own.',640,474,28,'#26343b'),
  ...Array.from({length:9},(_,i)=>i===6?null:G([R(-28,0,56,104,'#fffdf4',line(INK,2)),T('KYLE',0,0,20,'#26343b',{transform:{x:7,y:52,rotate:-90}})],{transform:{x:402+i*59.5,y:520}})).filter(Boolean),vignette('#1a241c60')]);
// The plan, with `done` items crossed out.
export function plan(done=0){
  const items=[['1.  Unplug it','(that was the lights)'],['2.  Hurt its feelings','(felt bad)'],['3.  Magic','(it won)'],['4.  THE BOAT',done?'':'only if it makes us']];
  return art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#a9b8ba','#7d8f92')),stroke('M330 720 L380 40 M950 720 L900 40','#8a5a30',16),RR(290,36,700,600,6,'#fffdf4',line(INK,4)),R(290,36,700,34,'#8b9aa3',line()),
    T('HOW TO BREAK BASIL',640,136,52,'#c8281e'),stroke('M352 154 C500 148 780 158 928 150','#c8281e',5),
    ...items.flatMap(([a,b],i)=>{const y=232+i*98,hit=i<done;return [T(a,352,y,46,hit?'#8f8a80':'#26343b',left),...(hit?[stroke(`M344 ${y-14} C440 ${y-22} 560 ${y-6} ${[640,790,580][i]} ${y-16}`,'#c8281e',7)]:[]),...(b&&(hit||i===3)?[T(b,378,y+(i===2?32:36),25,'#b9574b',left)]:[])]}),
    ...(done===3?[E(496,512,178,41,'none',line('#c8281e',7)),stroke('M690 520 C740 516 770 524 800 540 M690 520 L716 506 M690 520 L712 540','#c8281e',6),D('M770 580 H930 L904 622 H800Z',{fill:'#ffffff',...line('#c8281e',5)}),stroke('M850 580 V500 L898 566 H850','#c8281e',5)]:[]),vignette('#10202478')]);
}
export const libraryCard=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#b9c8ca','#84979a')),G([RR(-330,-200,660,400,22,'#eaf3f7',line(INK,5)),D('M-330 -178 C-330 -192 -322 -200 -308 -200 H308 C322 -200 330 -192 330 -178 V-104 H-330Z',{fill:'#2f6f9f'}),T('TOWN LIBRARY',-296,-136,46,'#ffffff',left),
  RR(-296,-74,132,156,6,'#c9d8df',line()),C(-230,-22,34,'#eebd96',line()),D('M-266 -20 C-272 -76 -188 -76 -194 -20 C-206 -44 -254 -44 -266 -20Z',{fill:'#a87b45',...line(INK,2)}),D('M-288 82 C-288 34 -262 22 -230 22 C-198 22 -172 34 -172 82Z',{fill:'#27447a',...line()}),
  T('MATTHEW',-136,-36,46,'#26343b',left),T('1 book overdue (9 years):',-136,14,28,'#5b6a72',left),T('"Launching Your First Boat"',-136,56,32,'#26343b',{align:'left',maxWidth:440}),
  R(-296,118,592,44,'#26343b'),...Array.from({length:30},(_,i)=>R(-288+i*19.4,120,4+(i*7)%9,40,'#eaf3f7')),G([RR(-104,-34,208,66,8,'none',line('#c8281e',7)),T('EXPIRED',0,16,44,'#c8281e')],{transform:{x:214,y:-62,rotate:-8}})],{transform:{x:640,y:330,rotate:-3}}),vignette('#10202488')]);
// BASIL's diagram of a six-hour story: everything is there except the one thing.
const node=(x,y,t,w=170)=>[RR(x-w/2,y-26,w,52,12,'#ffffff',line('#2f6f9f',4)),T(t,x,y+9,25,'#26343b',{maxWidth:w-18})];
export const storyMap=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#30474f','#16242a')),RR(60,34,1160,604,8,'#f9fcfa',line(INK,6)),T('THE BOAT',244,108,46,'#2f6f9f',left),T('(six hours, so far)',498,106,26,'#5b6a72',left),
  stroke('M280 180 H440 M620 180 H700 M890 180 C1010 180 1010 290 890 290 M700 290 H640 M450 290 C330 290 220 320 220 420 C220 470 260 480 300 480','#2f6f9f',5),
  ...node(190,180,'a man'),...node(530,180,'his trailer'),...node(795,180,'(green)'),...node(795,290,'a second man',190),...node(545,290,'the other claw',190),
  G([D('M-15 -6 C-50 -30 -54 -88 -20 -122 C-14 -100 -8 -90 1 -80 C4 -102 18 -124 40 -128 C60 -88 50 -30 16 -6Z',{fill:RED,...line()})],{transform:{x:398,y:318,scale:.5}}),
  G([D('M-150 0 H160 L118 64 H-110Z',{fill:'#ffffff',...line('#2f6f9f',6)}),stroke('M10 0 V-116 L92 -14 H10','#2f6f9f',6),T('THE MAYBE',4,42,28,'#2f6f9f'),R(-170,70,320,9,'#4fa35c'),C(-70,92,17,'#ffffff',line('#26343b',5)),C(60,92,17,'#ffffff',line('#26343b',5)),P([[-96,-6],[-60,-6],[-78,-30]],'#f3ddb0',line(INK,2)),P([[-50,-6],[-14,-6],[-32,-30]],'#f3ddb0',line(INK,2))],{transform:{x:470,y:482}}),
  T('sandwiches',404,428,21,'#5b6a72'),
  stroke('M930 500 q18 -22 36 0 q18 22 36 0 q18 -22 36 0 q18 22 36 0 q18 -22 36 0 M930 536 q18 -22 36 0 q18 22 36 0 q18 -22 36 0 q18 22 36 0 q18 -22 36 0','#2f8fa6',7),T('the sea',1024,588,28,'#2f8fa6'),
  ...[0,1,2,3,4].map(i=>R(676+i*46,508,24,6,'#c8281e')),C(780,452,40,'none',line('#c8281e',6)),T('?',780,472,58,'#c8281e'),vignette('#04100f90')]);
const ruled=(rows)=>[...desk(),RR(250,-30,780,800,3,'#fffdf4',line(INK,4)),...Array.from({length:12},(_,i)=>R(252,96+i*56,776,2,'#bcd3df')),R(330,-28,3,790,'#f0a79c'),...rows];
const pen=(t,x,y,size=36)=>T(t,x,y,size,'#b8261b',{align:'left',font:'serif',maxWidth:640});
export const reportTop=()=>art(1280,720,ruled([pen('RED TEAM REPORT',352,86,52),pen('by the Red Team',352,144,28),pen('1.  Unplugged it. It was the lights.',352,256),pen('2.  Insulted it. It asked who hurt us.',352,340),pen('3.  Did magic. It was better.',352,424),pen('4.  Told it the boat. It LISTENED.',352,508),
  G([D('M-15 -6 C-50 -30 -54 -88 -20 -122 C-14 -100 -8 -90 1 -80 C4 -102 18 -124 40 -128 C60 -88 50 -30 16 -6Z',{fill:'#fffdf4',...line('#b8261b',4)})],{transform:{x:950,y:150,scale:.8}}),vignette('#2a180890')]));
export const reportEnd=()=>art(1280,720,ruled([pen('5.  It kept trying to tell us something.',352,86),pen('We were busy.',404,142),pen('6.  It is nervous about Friday.',352,228),pen('So would you be.',404,284),pen('WHAT WE THINK YOU SHOULD DO:',352,396,30),pen('Somebody should sit with it.',352,460,46),stroke('M352 476 C480 468 700 484 884 472','#b8261b',5),pen('P.S. Wen should go outside.',352,566,32),
  stroke('M890 566 H990 L972 592 H910Z M938 566 V514 L972 558','#b8261b',4),vignette('#2a180890')]));
export const nest=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#1d3a3c','#0c1a1c')),RR(150,20,980,640,8,V(150,0,1130,0,'#16302f','#28504e','#16302f'),line('#050b0c',10)),R(150,560,980,100,'#33605c',line('#050b0c',5)),C(330,400,420,O(330,400,420,'#ffe9a888','#ffe9a800')),
  G([RR(-18,-26,36,56,8,'#f7faf6',line()),D('M-26 -26 C-26 -78 26 -78 26 -26Z',{fill:'#ffe9a8',...line()})],{transform:{x:270,y:530},anim:{type:'flicker',speed:.25,amplitude:6}}),
  D('M430 566 C440 520 500 506 560 512 H760 C830 508 880 524 890 566Z',{fill:'#8fc7ff',...line()}),stroke('M470 560 C480 536 520 526 560 528 M850 560 C842 536 806 526 770 528','#5a8fc4',5),RR(500,322,320,196,24,RED,line(INK,5)),stroke('M606 322 V272 H714 V322',INK,16),T("KYLE'S",660,440,68,'#ffffff'),
  G([RR(-112,-140,224,280,4,'#fffdf4',line()),T('STILL HERE?',0,-98,30,'#26343b'),...['MON','TUE','WED','THU'].flatMap((d,i)=>[T(d,-92,-44+i*50,24,'#26343b',left),...Array.from({length:i===3?3:4},(_,j)=>stroke(`M${-22+j*30} ${-54+i*50} l7 9 l12 -20`,'#2f9a50',5))])],{transform:{x:986,y:250,rotate:2}}),
  G([R(-86,-34,172,68,'#ffe98a',line(INK,2)),T('do not worry',0,8,26,'#26343b')],{transform:{x:330,y:180,rotate:-4}}),vignette('#02080890')]);

// ---- the last image: a boat, of a kind ----
export const cardBoat=()=>fx([D('M-400 -150 H372 L462 -172 C440 -70 390 -14 330 4 H-330 C-370 -30 -392 -80 -400 -150Z',{fill:V(0,-160,0,4,'#d9b98a','#c09258','#9c7038'),...line(INK,4)}),stroke('M-392 -112 H410 M-150 -150 V2 M170 -150 V2','#a57a45',4),R(-250,-150,34,60,'#e6d3a4cc'),R(236,-148,34,60,'#e6d3a4cc'),
  T('STUFF',-300,-40,24,'#7a5428'),T('THE MAYBE',-10,-86,38,'#5c4022'),stroke('M-116 -98 C-60 -106 40 -90 98 -102','#c8281e',7),T('THE FRIDAY',10,-37,52,'#c8281e')]);
export const mast=()=>fx([RR(-7,-560,14,560,4,'#c49a5e',line()),D('M-8 -548 C-60 -470 -150 -400 -250 -368 C-170 -352 -80 -352 -8 -366Z',{fill:V(0,-548,0,-352,'#ee4a3a','#b92a1f'),...line()}),stroke('M-30 -500 C-70 -440 -130 -400 -190 -372',DEEP,3),P([[7,-556],[60,-540],[7,-522]],'#7fe3c0',line(INK,2))]);
const swell=(y,a)=>{let d=`M-760 ${y}`;for(let x=-760;x<760;x+=152)d+=` q38 ${-a} 76 0 q38 ${a} 76 0`;return d};
export const sea=(back=false)=>over([G([D(swell(back?356:374,back?12:15)+' V640 H-760Z',{fill:V(0,360,0,480,...(back?['#2a7f95','#1a5568']:['#49b3c6','#1f6f88']))}),stroke(swell(back?356:374,back?12:15),back?'#7cc7d6':'#dff8fb',back?3:5)],{anim:{type:'shine',speed:back?.12:.17,amplitude:44,phase:back?.4:0}})]);
