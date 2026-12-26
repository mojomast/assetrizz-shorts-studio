// Artwork for CARRY ON, episode 1: lanyards, gnomes en masse, one receipt and a garden.
import {draw,art,fx} from '../kit.mjs';
import {gnome,office} from './world.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;
const BLUE='#2f7fc0',PEN='#c2281e';
const vignette=(a='#1a1208a8')=>R(0,0,1280,720,O(640,340,820,'#00000000','#00000000',a));
const wood=()=>[R(0,0,1280,720,V(0,0,0,720,'#a97c4e','#6d4a2b')),D('M0 120 H1280 M0 300 H1280 M0 480 H1280 M0 640 H1280',{fill:'none',stroke:'#5c3e24',strokeWidth:3})];
const lines=(x,y,w,n,step=16)=>D(Array.from({length:n},(_,i)=>`M${x} ${y+i*step} h${i%4===3?Math.round(w*.6):w}`).join(' '),{fill:'none',stroke:'#a9a293',strokeWidth:5});
const items=doc=>doc.items;
const gnomeAt=(x,y,s)=>G(items(gnome()),{transform:{x:x-35*s,y:y-116*s,scale:s}});

// Cold open: the small ad, with Kyle's interpretation of it in red pen.
export const smallAd=()=>art(1280,720,[...wood(),
  G([RR(-520,-420,1040,860,3,'#efe8d6',line()),T('SITUATIONS VACANT',0,-268,44,'#26343b',{font:'serif'}),D('M-480 -248 H480 M-480 -238 H480',{fill:'none',stroke:'#26343b',strokeWidth:3}),
    lines(-484,-206,150,28),lines(336,-206,150,28),lines(-300,-206,600,3),lines(-300,206,600,6),
    RR(-296,-150,592,322,2,'#fbf6ea',line(INK,5)),T('EARN WHILE',0,-90,54,'#26343b',{font:'serif'}),T('YOU TRAVEL!',0,-32,54,'#26343b',{font:'serif'}),T('Light lifting.',0,22,34,'#26343b',{font:'serif'}),T('No experience. No questions.',0,70,28,'#26343b',{font:'serif'}),T('(Especially no questions.)',0,108,24,'#5b6a72',{font:'serif'}),T('Ring Linda.',0,148,24,'#26343b',{font:'serif'}),
    D('M-330 -20 C-350 -190 -120 -196 40 -186 C260 -184 360 -120 336 20 C320 200 80 214 -120 202 C-300 190 -336 110 -322 -30',{fill:'none',stroke:PEN,strokeWidth:9}),
    G([T('TOUR GUIDES!!!',0,0,46,PEN),D('M-170 16 C-60 6 60 24 176 8',{fill:'none',stroke:PEN,strokeWidth:6})],{transform:{x:330,y:-196,rotate:-9}}),
    G([C(0,0,24,'#ffcf4a',line(PEN,5)),D('M-9 4 C-4 12 6 12 10 4 M-8 -6 V-4 M8 -6 V-4 M0 -36 V-48 M34 0 H46 M-34 0 H-46 M25 -25 L34 -34 M-25 -25 L-34 -34 M25 25 L34 34 M-25 25 L-34 34',{fill:'none',stroke:PEN,strokeWidth:5})],{transform:{x:-352,y:150}})
  ],{transform:{x:640,y:366,rotate:-2}}),vignette()]);

// The lanyards, in Dougie's immaculate hand.
const passCard=(who,under,job,extra)=>[D('M-40 -400 L-14 -226 M40 -400 L14 -226',{fill:'none',stroke:'#c8493a',strokeWidth:20}),RR(-16,-236,32,34,6,'#a9b7be',line()),RR(-170,-208,340,430,18,'#fffaf0',line(INK,5)),RR(-170,-208,340,64,18,'#1d4f86',line(INK,5)),T('THE ORGANISATION',0,-166,26,'#ffffff',{maxWidth:300}),
  RR(-62,-126,124,130,8,'#cfe0da',line()),D('M-48 4 C-46 -40 46 -40 48 4Z',{fill:'#5b6a72'}),C(0,-66,34,'#eebd96',line()),...extra,
  T(who,0,62,44,'#22407a',{font:'serif',maxWidth:310}),D('M-140 76 H140',{fill:'none',stroke:'#22407a',strokeWidth:2}),T(under,0,116,32,'#22407a',{font:'serif',maxWidth:300}),T(job,0,170,24,'#26343b'),T('Please return if found.',0,202,16,'#5b6a72')];
export const passes=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#d8cba8','#a18f68')),R(0,470,1280,8,'#a8966f'),
  G(passCard('REX DANGER','(Matthew)','COURIER',[RR(-32,-78,28,18,6,INK),RR(4,-78,28,18,6,INK),D('M-6 -70 H6',{fill:'none',stroke:INK,strokeWidth:5}),D('M-18 -46 C-8 -56 8 -56 18 -46 C8 -48 -8 -48 -18 -46Z',{fill:'#4a2f1c',...line(INK,2)})]),{transform:{x:400,y:380,rotate:-3},anim:{type:'sway',speed:.22,amplitude:2.5}}),
  G(passCard('KYLE','(also Kyle)','COURIER',[D('M-20 -56 C-10 -40 10 -40 20 -56Z',{fill:'#ffffff',...line(INK,3)}),C(-12,-72,4,INK),C(12,-72,4,INK),D('M46 -20 V-52 M46 -52 h8',{fill:'none',stroke:'#eebd96',strokeWidth:12})]),{transform:{x:880,y:380,rotate:2},anim:{type:'sway',speed:.2,amplitude:2.5,phase:.4}}),vignette()]);
export const lanyard=()=>fx([D('M-30 -34 L-3 34 M30 -34 L3 34',{fill:'none',stroke:'#c8493a',strokeWidth:6}),RR(-17,32,34,44,4,'#fffaf0',line(INK,2)),R(-15,34,30,9,'#1d4f86'),C(0,53,6,'#eebd96',line(INK,2)),D('M-10 67 H10',{fill:'none',stroke:'#22407a',strokeWidth:3})]);

export const knitting=()=>fx([D('M-34 -6 H34 V70 C20 78 -20 62 -34 72Z',{fill:'#c8493a',...line()}),D('M-32 8 H32 M-32 24 H32 M-32 40 H32 M-32 56 H32',{fill:'none',stroke:'#f4d0a0',strokeWidth:5}),D('M-62 -34 L26 -2 M62 -34 L-26 -2',{fill:'none',stroke:'#c9a06a',strokeWidth:6}),C(-62,-34,6,'#8a5a3a',line(INK,2)),C(62,-34,6,'#8a5a3a',line(INK,2))]);
export const boxUp=()=>fx([RR(-62,-92,124,96,4,'#c9a06a',line()),R(-12,-92,24,96,'#e6cf9a'),D('M-46 -22 V-52 M-46 -56 L-56 -42 M-46 -56 L-36 -42',{fill:'none',stroke:'#5c4022',strokeWidth:5}),T('LIGHT',24,-34,20,'#5c4022',{maxWidth:60})]);
export const flag=()=>fx([D('M0 40 V-130',{fill:'none',stroke:'#e6d3a8',strokeWidth:7}),D('M0 40 V-130',{fill:'none',stroke:'#8a5a3a',strokeWidth:2}),G([D('M0 -130 H92 L74 -102 L92 -74 H0Z',{fill:'#ffcf4a',...line()}),T('TOUR',38,-93,24,'#26343b')],{anim:{type:'sway',speed:.4,amplitude:2}})]);
export const ribbon=()=>fx([D('M0 0 C-14 -30 -52 -34 -50 -8 C-48 10 -16 8 0 0 C16 8 48 10 50 -8 C52 -34 14 -30 0 0Z',{fill:'#f07ab0',...line()}),D('M-2 2 L-22 46 L-10 40 L-4 50 L2 4 L10 50 L16 40 L28 44Z',{fill:'#e85a9a',...line(INK,2)}),RR(-9,-9,18,18,5,'#f07ab0',line())]);
export const fiver=()=>fx([RR(-30,-16,60,32,3,'#7fc7a0',line(INK,2)),C(-10,0,9,'#cdebd8',line('#2f7a52',2)),T('£5',14,7,18,'#1f5a3a')]);
export const biro=()=>fx([D('M-10 22 L14 -30',{fill:'none',stroke:'#22407a',strokeWidth:7}),D('M-10 22 L-14 30',{fill:'none',stroke:INK,strokeWidth:3})]);
export const cake=()=>fx([E(0,20,70,11,'#eef2f4',line()),RR(-50,-28,100,48,8,'#c98f4a',line()),D('M-50 -20 C-50 -40 50 -40 50 -20 V-10 C40 0 32 -8 24 0 C14 8 6 -6 -4 2 C-14 10 -22 -6 -32 0 C-42 4 -50 -4 -50 -10Z',{fill:'#fff3ea',...line()}),C(0,-40,9,'#c2281e',line(INK,2))]);
export const mug=()=>fx([RR(-17,-20,34,40,5,'#fffaf0',line()),D('M17 -10 C36 -12 36 14 17 10',{fill:'none',stroke:INK,strokeWidth:5}),C(0,0,8,'#c23b33'),...[0,1].map(i=>C(0,0,5,'#ffffff88',{transform:{x:i*10-5,y:-26},anim:{type:'steam',speed:.4,amplitude:30,phase:i/2}}))]);
export const rod=()=>fx([D('M0 0 L78 -96',{fill:'none',stroke:'#8a5a3a',strokeWidth:7}),D('M78 -96 C92 -60 96 -20 96 34',{fill:'none',stroke:'#ffffffcc',strokeWidth:2}),C(96,36,6,'#c2281e',line(INK,2))]);

// Furniture that hides feet and holds suitcases.
export const checkin=()=>fx([RR(-190,-150,380,24,6,'#dfe6e9',line()),R(-176,-126,352,130,V(0,-126,0,4,'#ffb03a','#c9791c'),line()),T('NOWHERE AIR',0,-78,30,'#26343b',{maxWidth:300}),T('You will hardly notice.',0,-50,18,'#5c2414',{maxWidth:300})]);
export const bench=()=>fx([RR(-250,-152,500,22,8,'#5b6a72',line()),RR(-250,-130,500,14,4,'#3b4550',line()),R(-220,-116,14,120,'#8b9aa3',line()),R(206,-116,14,120,'#8b9aa3',line())]);
export const lidTop=()=>fx([R(-760,-1000,1520,860,'#0b0f13'),R(-760,-150,1520,10,'#3a2418')]);
export const lidBottom=()=>fx([R(-760,20,1520,900,'#0b0f13'),R(-760,14,1520,8,'#3a2418')]);
// An open case has a lid, a front, and (in between) whatever is in it.
const strapV=(x,y1,y2)=>`M${x} ${y1} V${y2}`;
export const caseLid=()=>fx([RR(-59,-132,118,96,10,'#25649c',line()),RR(-49,-122,98,80,6,'#e9c9b0',line(INK,2)),D('M-49 -96 H49 M-49 -72 H49',{fill:'none',stroke:'#c9a58c',strokeWidth:3})]);
export const caseFront=()=>fx([RR(-62,-52,124,50,8,BLUE,line()),D(strapV(-34,-50,-4)+' '+strapV(34,-50,-4),{fill:'none',stroke:'#00000044',strokeWidth:7}),RR(-14,-46,28,9,3,'#c9d3d8',line(INK,2))]);
export const hats=()=>fx([-40,-14,12,38].map((x,i)=>G(items(gnome()),{transform:{x:x-21,y:-88+(i%2)*5,scale:.6}})));
// Seen from the front, opened away from us: all lid and no answers.
export const openCase=()=>fx([D('M-58 -34 L-52 -128 C-52 -134 -48 -138 -42 -138 H42 C48 -138 52 -134 52 -128 L58 -34Z',{fill:'#25649c',...line()}),D('M-32 -136 L-35 -36 M32 -136 L35 -36',{fill:'none',stroke:'#00000044',strokeWidth:7}),RR(-64,-40,128,38,8,BLUE,line()),D('M-36 -38 V-4 M36 -38 V-4',{fill:'none',stroke:'#00000044',strokeWidth:7})]);
// The office wall, nearer, so that close-ups get the blinds or the poster behind them.
export const officeNear=(x,y,k)=>art(1280,720,[G(office().items,{transform:{x,y,scale:k}})]);
export const slip=()=>fx([D('M-22 -34 H22 V32 L15 26 L8 32 L0 26 L-8 32 L-15 26 L-22 32Z',{fill:'#fffdf4',...line(INK,2)}),D('M-14 -22 H14 M-14 -10 H6 M-14 2 H14',{fill:'none',stroke:'#22407a',strokeWidth:3}),C(8,14,5,'#ffcf4a',line('#22407a',2))]);
export const belt=()=>fx([D('M-74 34 C-60 4 60 4 74 34',{fill:'none',stroke:'#26343b',strokeWidth:15}),RR(-17,2,34,24,4,'#c9d3d8',line()),RR(-8,9,16,10,2,'#c23b33')]);

// Two cutaway corners.
export const archive=()=>art(1280,720,[R(0,0,1280,720,V(0,0,1280,0,'#8f8160','#c9ba94','#7d7052')),
  ...[0,1,2].flatMap(r=>[R(0,150+r*150,1280,14,'#6b5236',line()),...Array.from({length:16},(_,i)=>RR(14+i*80,44+r*150+(i*7+r*5)%3*8,64,106-(i*7+r*5)%3*8,3,['#c23b33','#1d4f86','#2f9a50','#ffb03a','#e6dcc3'][(i*3+r)%5],line(INK,2)))]),
  ...[['RECEIPTS',94,96],['RECEIPTS',254,96],['ALIBIS',414,96],['FRIDGE',94,246],['RECEIPTS',254,246],['PARKING',414,246],['RECEIPTS',94,396],['BISCUITS',254,396],['RECEIPTS',414,396],['PARKING',1054,96],['RECEIPTS',1134,246],['FRIDGE',1054,396]].map(([t,x,y])=>[RR(x-40,y,64,24,2,'#fffaf0',line(INK,2)),T(t,x-8,y+17,11,'#26343b',{maxWidth:58})]).flat(),
  R(0,560,1280,160,'#5c5038'),R(0,0,1280,720,O(800,300,560,'#fff6dc30','#00000000','#1a1208c8'))]);
export const ribbonWall=()=>art(1280,720,[R(0,0,1280,720,V(0,0,1280,0,'#9fb7c4','#dfeaf0','#8fa8b6')),
  ...[0,1,2,3].flatMap(r=>[R(0,140+r*130,1280,10,'#5b6a72'),...Array.from({length:12},(_,i)=>[C(54+i*107,94+r*130,40,['#f07ab0','#ffcf4a','#7fc7a0','#c23b33','#b58cff'][(i*2+r)%5],line()),C(54+i*107,94+r*130,13,'#fffaf0',line(INK,2))]).flat()]),
  R(0,0,1280,720,O(800,300,560,'#ffffff30','#00000000','#142028c0'))]);

// LIFTING AND YOU, a training video.
export const videoSet=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#7fc3c9','#c7a6dc')),...[0,1,2,3,4,5,6].map(i=>P([[i*220-120,720],[i*220,0],[i*220+50,0],[i*220-70,720]],'#ffffff18')),
  P([[840,110],[1010,110],[925,250]],'#ffcf4a',line('#ffffff',4)),C(330,190,62,'#f07ab0',line('#ffffff',4)),D('M250 330 l40 -40 l40 40 l40 -40 l40 40 l40 -40',{fill:'none',stroke:'#ffffff',strokeWidth:9}),R(0,590,1280,130,'#8a6aa8'),R(0,586,1280,6,'#ffffff')]);
export const videoTitle=()=>art(1280,720,[...items(videoSet()),RR(262,226,756,250,10,'#26343b'),RR(250,212,756,250,10,'#fffaf0',line()),T('LIFTING AND YOU',628,322,76,'#c2281e',{maxWidth:700}),T('A film by the Organisation',628,380,32,'#26343b'),T('(please rewind)',628,426,24,'#5b6a72')]);
export const bezel=()=>fx([...Array.from({length:24},(_,i)=>R(-640,-640+i*30,1280,3,'#0b0f1318')),D('M-660 -660 H660 V60 H-660Z M-590 -596 V6 H590 V-596Z',{fill:'none'}),
  R(-660,-660,1320,64,'#2a2420'),R(-660,-600,66,680,'#2a2420'),R(594,-600,66,680,'#2a2420'),R(-660,2,1320,80,'#2a2420'),RR(-598,-600,1196,606,34,'none',{stroke:'#0b0f13',strokeWidth:16}),
  T('PLAY',-500,-540,30,'#ffffff',{font:'mono'}),P([[-452,-564],[-452,-538],[-430,-551]],'#ffffff')]);

// Forty of them.
export const gnomeRow=(n,step=86,s=.8)=>fx(Array.from({length:n},(_,i)=>gnomeAt(Math.round((i-(n-1)/2)*step),0,s)));
export const gnomesIn=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#b9a67e','#5c5038')),
  RR(150,-60,980,300,30,'#25649c',line(INK,6)),RR(180,-40,920,250,20,'#e9c9b0',line()),D('M210 60 H1070 M210 130 H1070',{fill:'none',stroke:'#c9a58c',strokeWidth:4}),RR(130,214,1020,470,30,BLUE,line(INK,6)),RR(164,240,952,416,18,'#5c3a2a',line()),
  ...[0,1,2,3,4,5,6].map(i=>gnomeAt(236+i*135,430,1.62)),...[0,1,2,3,4,5].map(i=>gnomeAt(302+i*135,548,1.62)),...[0,1,2,3,4,5,6].map(i=>gnomeAt(236+i*135,662,1.62)),
  RR(130,640,1020,120,24,BLUE,line(INK,6)),RR(590,668,100,34,6,'#c9d3d8',line()),vignette('#1a120890')]);
export const packageIn=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#a97c4e','#5c3e24')),
  RR(150,-60,980,300,30,'#25649c',line(INK,6)),RR(180,-40,920,250,20,'#e9c9b0',line()),D('M210 60 H1070 M210 130 H1070',{fill:'none',stroke:'#c9a58c',strokeWidth:4}),RR(130,214,1020,470,30,BLUE,line(INK,6)),RR(164,240,952,416,18,'#e9c9b0',line()),
  G([RR(-150,-104,300,212,8,'#c9a06a',line(INK,5)),R(-26,-104,52,212,'#e6cf9a'),T('THE',-86,-36,32,'#5c4022'),T('PACKAGE',0,42,54,'#5c4022',{maxWidth:280})],{transform:{x:640,y:440,rotate:-3}}),
  RR(130,640,1020,120,24,BLUE,line(INK,6)),RR(590,668,100,34,6,'#c9d3d8',line()),vignette('#1a120890')]);

// The receipt that changes everything.
export const receipt=()=>art(1280,720,[...wood(),G([RR(-250,-300,500,620,3,'#fffdf4',line()),T('RECEIPT',0,-226,58,'#26343b',{font:'mono'}),D('M-214 -204 H214',{fill:'none',stroke:'#26343b',strokeWidth:4}),
  T('1 x tour',-210,-140,36,'#22407a',{align:'left',font:'serif'}),T('£5.00',210,-140,36,'#22407a',{align:'right',font:'serif'}),T('(chairs)',-210,-98,28,'#22407a',{align:'left',font:'serif'}),T('Questions',-210,-44,36,'#22407a',{align:'left',font:'serif'}),T('0',210,-44,36,'#22407a',{align:'right',font:'serif'}),D('M-214 -14 H214',{fill:'none',stroke:'#26343b',strokeWidth:4}),
  T('TOTAL',-210,42,42,'#26343b',{align:'left',font:'mono'}),T('£5.00',210,42,42,'#26343b',{align:'right',font:'mono'}),T('Thank you for guiding with us!',0,112,27,'#22407a',{font:'serif',maxWidth:430}),T('Kyle',30,186,56,'#22407a',{font:'serif'}),D('M-40 204 C20 192 80 212 130 196',{fill:'none',stroke:'#22407a',strokeWidth:4}),
  G([C(0,0,22,'#ffcf4a',line('#22407a',4)),D('M-9 4 C-4 12 6 12 10 4 M-8 -6 V-4 M8 -6 V-4 M0 -32 V-42 M31 0 H42 M-31 0 H-42 M22 -22 L30 -30 M-22 -22 L-30 -30 M22 22 L30 30 M-22 22 L-30 30',{fill:'none',stroke:'#22407a',strokeWidth:4})],{transform:{x:-120,y:180}})],{transform:{x:640,y:372,rotate:2}}),vignette()]);

// Somewhere: a nice old gentleman's house.
export const cottage=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#e8cfa4','#b98f62')),...Array.from({length:17},(_,i)=>D(`M${i*80} 0 V560`,{fill:'none',stroke:'#d9b986',strokeWidth:10})),
  RR(90,110,250,240,8,'#6b4a2e',line()),RR(104,124,222,212,4,V(0,124,0,336,'#5f6fb0','#f0a878')),R(209,124,12,212,'#6b4a2e'),R(104,224,222,12,'#6b4a2e'),D('M70 96 H360',{fill:'none',stroke:'#6b4a2e',strokeWidth:12}),D('M80 100 C130 180 116 280 84 372 H130 C150 280 150 170 130 100Z M350 100 C300 180 314 280 346 372 H300 C280 280 280 170 300 100Z',{fill:'#c8493a',...line()}),
  D('M430 92 C600 140 760 140 930 92',{fill:'none',stroke:INK,strokeWidth:4}),...'WELCOME'.split('').map((c,i)=>[P([[444+i*68,96+[4,14,20,23,21,15,6][i]],[504+i*68,98+[8,17,22,22,17,10,2][i]],[476+i*68,170+[4,14,20,23,21,15,6][i]]],['#c23b33','#ffcf4a','#2f9a50'][i%3],line(INK,2)),T(c,474+i*68,126+[4,14,20,23,21,15,6][i],26,'#ffffff')]).flat(),
  T('HOME, LADS',684,216,34,'#7a2f22',{font:'serif'}),
  R(950,250,270,14,'#6b4a2e',line()),gnomeAt(1000,250,1),...[0,1,2,3].map(i=>[RR(1048+i*42,212,26,6,2,'#c8493a',line(INK,2)),D(`M${1050+i*42} 218 V248 M${1072+i*42} 218 V248 M${1050+i*42} 212 V184 H${1056+i*42} V212`,{fill:'none',stroke:INK,strokeWidth:3})]).flat(),T('(tiny chairs: 40)',1090,290,17,'#7a2f22',{font:'serif'}),
  RR(1020,340,150,220,20,'#7a4c2e',line()),RR(1040,360,110,110,55,'#ffb05a',line()),D('M1066 460 C1060 420 1090 420 1094 390 C1116 420 1130 430 1122 460Z',{fill:'#e8543f',anim:{type:'flicker',speed:.8}}),
  R(0,560,1280,160,'#7a5636'),R(0,556,1280,6,INK),R(0,0,1280,720,O(640,320,840,'#ffdf9a28','#00000000','#241208a0'))]);
export const cottageTable=()=>fx([E(0,-128,330,30,'#8a5a3a',line()),D('M-318 -122 C-300 -40 -310 0 -320 60 H320 C310 0 300 -40 318 -122 C200 -90 -200 -90 -318 -122Z',{fill:'#fff3ea',...line()}),...[-240,-160,-80,0,80,160,240].map(x=>C(x,-52+Math.abs(x)*-.06,9,'#f07ab0'))]);
// The garden at dusk. `near` is the pond, up close.
const flower=(x,y,c)=>[D(`M${x} ${y} V${y-34}`,{fill:'none',stroke:'#2f6a3c',strokeWidth:5}),C(x,y-40,11,c,line(INK,2)),C(x,y-40,4,'#ffe9a4')];
const sky=[R(0,0,1280,720,V(0,0,0,520,'#3b4a86','#b0709a','#ffb27a')),C(1060,120,44,'#fff3d0'),C(1060,120,90,O(1060,120,90,'#fff3d066','#fff3d000')),...[[120,70],[300,130],[520,60],[760,110],[900,50],[1180,210]].map(([x,y],i)=>C(x,y,3,'#ffffff',{anim:{type:'blink',speed:.2,phase:i/6}}))];
export const pond=()=>art(1280,720,[...sky,D('M0 330 C120 290 220 320 320 296 C460 270 560 316 700 290 C860 262 980 312 1120 286 C1200 276 1250 296 1280 300 V460 H0Z',{fill:'#2c5236',...line()}),R(0,420,1280,300,V(0,420,0,720,'#4f8a4a','#2c5a34')),
  E(820,560,330,92,'#8b9aa3',line()),E(820,556,304,74,V(0,480,0,630,'#7f7fc0','#2f5f8c')),E(740,540,60,9,'#ffffff55',{anim:{type:'pulse',speed:.3,amplitude:12}}),E(960,580,44,14,'#4fa35c',line()),C(976,570,9,'#f7a8c8',line(INK,2)),
  ...flower(90,560,'#f07ab0'),...flower(140,590,'#ffcf4a'),...flower(200,556,'#ffffff'),...flower(1200,600,'#f07ab0'),...flower(1150,480,'#ffcf4a'),...flower(1236,520,'#ffffff'),R(0,0,1280,720,O(640,420,820,'#ffcf8a18','#00000000','#0c1024a0'))]);
export const garden=()=>art(1280,720,[...sky,P([[880,300],[1010,170],[1140,300]],'#3b3550',line()),R(900,300,220,120,'#4a4260'),RR(980,320,46,50,4,'#ffd98a',line()),
  R(0,420,1280,300,'#2c5a34')]);
// The lawn goes in front of the hedge, and of anybody standing behind it.
export const lawn=()=>fx([R(-660,0,1320,240,V(0,0,0,170,'#4f8a4a','#2c5a34')),D('M-660 0 H660',{fill:'none',stroke:INK,strokeWidth:3}),E(90,62,170,32,'#8b9aa3',line()),E(90,60,152,24,V(0,36,0,84,'#7f7fc0','#2f5f8c')),E(60,56,34,5,'#ffffff55'),...flower(-590,70,'#f07ab0'),...flower(-540,108,'#ffcf4a'),...flower(540,70,'#ffffff'),...flower(596,110,'#f07ab0'),...flower(470,120,'#ffcf4a')]);
export const hedge=()=>art(1360,200,[D('M0 200 V60 C20 20 60 40 80 26 C120 0 160 40 200 24 C250 4 290 40 330 26 C380 6 420 42 470 24 C520 4 570 40 620 24 C670 6 720 44 770 24 C820 4 870 40 920 26 C970 6 1010 40 1060 24 C1110 4 1160 40 1210 26 C1260 8 1300 36 1360 40 V200Z',{fill:V(0,0,0,200,'#3f7a45','#214a2c'),...line()}),D('M60 90 q14 -14 28 0 M200 140 q14 -14 28 0 M330 84 q14 -14 28 0 M470 160 q14 -14 28 0 M640 96 q14 -14 28 0 M790 150 q14 -14 28 0 M930 88 q14 -14 28 0 M1080 150 q14 -14 28 0 M1220 96 q14 -14 28 0',{fill:'none',stroke:'#6fae62',strokeWidth:5})]);
export const gardenChair=()=>fx([RR(-70,-250,140,130,12,'#fffaf0',line()),D('M-40 -248 V-124 M0 -248 V-124 M40 -248 V-124',{fill:'none',stroke:'#c9d3d8',strokeWidth:6}),RR(-78,-130,156,24,6,'#fffaf0',line()),R(-66,-106,12,110,'#c9d3d8',line()),R(54,-106,12,110,'#c9d3d8',line())]);
export const teaTable=()=>fx([E(0,-110,72,16,'#fffaf0',line()),D('M0 -96 V0 M-34 4 L0 -14 L34 4',{fill:'none',stroke:'#c9d3d8',strokeWidth:9}),D('M-34 -150 C-34 -176 14 -176 14 -150 C16 -118 -36 -118 -34 -150Z M14 -152 C34 -160 34 -136 14 -138 M-34 -146 L-54 -160',{fill:'#7fb0d8',...line()}),RR(28,-138,26,26,4,'#fffaf0',line())]);
