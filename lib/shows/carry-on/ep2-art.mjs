// Artwork for "Nothing to Declare": the inspection counter, the paperwork and
// the exhibits. The package itself is never shown here.
import {draw,art,fx} from '../kit.mjs';
import * as W from './world.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;
const BLUE='#2f7fc0',HAND='#22407a',shade=(edge='#0c141a90')=>R(0,0,1280,720,O(640,340,840,'#00000000','#00000000',edge));

// Solid counter: top surface is 212 above its anchor (y 492 when placed at 704).
export const counter=(fallen=false)=>fx([R(-318,-200,636,206,V(0,-200,0,6,'#64757e','#3b4854'),line()),...[-300,-92,116].map(x=>RR(x,-184,184,170,6,'#54646d',line('#2b3640',2))),
  G([RR(-88,-21,176,42,4,'#f4f0e4',line(INK,2)),T('PLEASE BE BRIEF',0,7,18,'#a3241d',{maxWidth:160})],{transform:fallen?{x:10,y:-128,rotate:17}:{x:0,y:-157}}),RR(-332,-222,664,24,7,V(0,-222,0,-198,'#f7fafb','#b8c8d0'),line())]);
export const clock=t=>fx([RR(-66,-28,132,56,8,'#26343b',line()),RR(-57,-20,114,40,4,'#0c1518'),T(t,0,14,38,'#ffb03a',{font:'mono',maxWidth:106})]);
// The suitcase, with Matthew's label, standing up and lying down.
export const normalCase=()=>{const b=W.suitcase(BLUE);return {...b,items:[...b.items,RR(17,50,96,38,4,'#fffaf0',line(INK,2)),T('NORMAL',65,76,21,'#a3241d',{maxWidth:86})]}};
export const flatCase=()=>fx([D('M100 -36 H120 V-14 H100',{fill:'none',stroke:'#3b4550',strokeWidth:8}),RR(-104,-52,208,54,12,V(0,-52,0,2,'#3f92d6','#24679f'),line()),D('M-104 -25 H104',{fill:'none',stroke:'#1b4d78',strokeWidth:3}),R(-82,-52,12,54,'#00000038'),R(70,-52,12,54,'#00000038'),RR(-54,-45,108,36,4,'#fffaf0',line(INK,2)),T('NORMAL',0,-19,23,'#a3241d',{maxWidth:98})]);
export const signSpot=()=>fx([C(0,0,2,'#ffffff00')]);

export const book=()=>fx([RR(-32,-86,64,86,4,'#2a6f97',line()),R(-32,-86,9,86,'#1b4d78'),T('THE BIG',5,-66,11,'#fffaf0'),T('BOOK OF',5,-53,11,'#fffaf0'),T('BOATS',5,-36,16,'#ffe05c',{maxWidth:48}),D('M-14 -18 H24 L16 -8 H-6Z',{fill:'#fffaf0'})]);
export const wheel=()=>fx([C(0,-46,40,'none',{stroke:INK,strokeWidth:15}),C(0,-46,40,'none',{stroke:'#5b6a72',strokeWidth:8}),D('M-36 -46 H36 M0 -46 V-10',{fill:'none',stroke:INK,strokeWidth:9}),C(0,-46,13,'#c23b33',line()),T('BUS',0,-42,10,'#ffffff')]);
export const exhibit=()=>fx([RR(-46,-62,92,64,6,'#dff0f4b0',line('#5b6a72',2)),G(W.sandwich().items[0].items,{transform:{x:0,y:-14,scale:.95}}),RR(-30,-74,60,18,3,'#c23b33',line(INK,2)),T('EXHIBIT A',0,-61,11,'#ffffff',{maxWidth:54})]);
export const paperwork=(n=1)=>fx([...Array.from({length:n},(_,i)=>P([[-40+(i*7)%9,-3-i*5],[42-(i*5)%7,-3-i*5],[54-(i*5)%7,1-i*5],[-52+(i*7)%9,1-i*5]],['#fffaf0','#f6c9d3','#f7e59a'][i%3],line(INK,2)))]);
// Mayoral sash: drawn from the wearer's feet up.
export const sash=()=>fx([P([[-60,-292],[-32,-304],[62,-190],[42,-164]],'#c23b33',line()),D('M-52 -291 L48 -170 M-38 -299 L58 -186',{fill:'none',stroke:'#ffd36a',strokeWidth:4}),G([T('MAYOR',0,6,18,'#fffaf0',{maxWidth:70})],{transform:{x:4,y:-236,rotate:50}}),C(52,-172,13,'#ffd36a',line())]);
export const knitting=()=>fx([D('M-26 0 H26 C30 40 22 80 28 120 C18 128 -16 128 -26 120 C-22 80 -30 40 -26 0Z',{fill:'#ffb03a',...line()}),...[18,46,74,102].map(y=>R(-24,y,49,11,'#c23b33')),D('M-62 -24 L30 6 M62 -24 L-30 6',{fill:'none',stroke:INK,strokeWidth:9}),D('M-62 -24 L30 6 M62 -24 L-30 6',{fill:'none',stroke:'#d9b777',strokeWidth:5})]);
// Green door: a lit opening, and the panel that shuts over it.
export const doorway=()=>fx([RR(-100,-326,200,326,4,V(0,-326,0,0,'#fff6cf','#ffe9a4'),line()),P([[-100,0],[100,0],[150,60],[-150,60]],'#fff3c455')]);
export const doorPanel=()=>fx([RR(-100,-326,200,326,4,'#8fcf9f',line()),RR(-82,-306,164,150,6,'#a9dcb5',line('#2f7a45',2)),RR(-82,-140,164,120,6,'#a9dcb5',line('#2f7a45',2)),RR(-70,-262,140,46,4,'#fffaf0',line(INK,2)),T('GOODBYE',0,-230,24,'#2f7a45',{maxWidth:124}),C(78,-148,9,'#e8c34a',line())]);
export const heart=(s=1)=>fx([G([D('M0 14 C-24 -4 -16 -22 0 -10 C16 -22 24 -4 0 14Z',{fill:'#e8453c',...line(INK,2)})],{transform:{scale:s},anim:{type:'float',speed:.6,amplitude:12}})]);
export const crumbs=()=>fx([[-40,0],[-18,5],[2,-1],[24,4],[44,0],[10,8]].map(([x,y])=>C(x,y,4,'#e6cf9a',line(INK,1))));

// Biscuit, sitting: the world's dog, hind legs folded. Feet 62 below the anchor.
export const sitDog=()=>{const parts=W.dog().items[0].items;return fx([
  D('M50 50 C86 56 100 40 98 20',{fill:'none',stroke:'#b9803c',strokeWidth:12,anim:{type:'sway',speed:1.4,amplitude:4}}),
  D('M-30 -30 C-40 10 -28 44 -18 56 H52 C66 40 56 -4 26 -34 C10 -46 -20 -46 -30 -30Z',{fill:'#c98f4a',...line()}),E(38,40,26,22,'#c98f4a',line()),RR(8,48,44,14,7,'#b9803c',line()),RR(-34,6,15,56,5,'#b9803c',line()),RR(-14,10,15,52,5,'#b9803c',line()),
  G([RR(-26,-20,52,42,6,'#2f7fc0',line()),T('K-9',0,7,16,'#ffffff')],{transform:{x:8,y:-4,rotate:12}}),G(parts.slice(8),{transform:{x:44,y:-38}})]);};

// ---- inserts ----
export const note=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#a87448','#5c3a20')),D('M0 190 H1280 M0 430 H1280 M0 640 H1280',{fill:'none',stroke:'#6b442666',strokeWidth:5}),
  G([RR(-330,-250,660,500,6,'#fffaf0',line(INK,5)),D('M-330 -250 L-200 -250 L-330 -140Z',{fill:'#e6dcc3'}),...[-120,-60,0,60,120,180].map(y=>R(-280,y+14,560,2,'#c9d3d8')),
    T('I believe this is yours.',-276,-120,36,HAND,{align:'left',font:'serif'}),T('I looked once. I have shut it again.',-276,-60,34,HAND,{align:'left',font:'serif',maxWidth:560}),
    T('P.S.  There were forty gnomes.',-276,60,36,HAND,{align:'left',font:'serif'}),T('Thirty-nine came home.',-276,120,36,HAND,{align:'left',font:'serif'}),T('- Mr. Toft',276,180,34,HAND,{align:'right',font:'serif'})],{transform:{x:610,y:352,rotate:-2}}),
  G(W.gnome().items,{transform:{x:1000,y:330,scale:2.1}}),shade()]);
export const signClose=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#cfd8dc','#9fb0b8')),RR(24,120,1232,430,26,'#2f9a50',line(INK,8)),RR(44,140,1192,390,18,'#2f9a50',line('#5fbf7c',4)),T('NOTHING TO DECLARE',640,350,118,'#ffffff',{maxWidth:1120}),T('(are you sure?)',640,460,62,'#dff5e4'),shade()]);
export const labelClose=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#3f92d6',BLUE,'#1d5687')),...[120,1050].map(x=>R(x,0,110,720,'#1b4d7899',line('#1b3a58',3))),R(0,600,1280,8,'#1b4d78'),D('M640 -20 C600 60 610 90 640 132',{fill:'none',stroke:'#fffaf0',strokeWidth:7}),
  G([D('M-300 -170 H300 L340 -130 V170 H-340 V-130Z',{fill:'#fffaf0',...line(INK,6)}),C(0,-138,14,'#1d5687',line()),T('NORMAL',0,20,140,'#a3241d',{maxWidth:600}),T('(suitcase)',0,78,42,'#26343b'),T('Contents: also normal.',0,136,30,'#5b6a72')],{transform:{x:640,y:300,rotate:-3}}),shade()]);
const field=(label,y,value,o={})=>[T(label,-270,y,17,'#5b6a72',{align:'left'}),R(-270,y+50,540,2,'#a9b7be'),T(value,-250,y+42,o.size??36,o.ink??HAND,{align:'left',font:'serif',maxWidth:500})];
export const formPage=(filled=true)=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#64757e','#26343b')),G([RR(-292,-318,640,690,4,'#f7e59a',line(INK,4)),RR(-306,-330,640,690,4,'#f6c9d3',line(INK,4)),RR(-320,-342,640,690,4,'#fffaf0',line(INK,4)),R(-320,-342,640,60,'#2f9a50'),T('CUSTOMS DECLARATION',0,-301,30,'#ffffff'),
  ...(filled?[...field('NAME(S)',-256,'Nathan Todeclare  +  Kyle'),...field('OCCUPATION',-164,'travelling soup'),...field('GOODS TO DECLARE',-72,'1 ham sandwich, 1 bus, 1 Alan',{size:34}),...field('DO YOU REGRET ANYTHING?',20,'the hairdresser',{size:36}),...field('PURPOSE OF VISIT',142,'crime?',{size:44,ink:'#a3241d'})]:[...[-230,-170,-110,-50,130,190].map(y=>R(-270,y,540,3,'#a9b7be')),T('OUTCOME',0,-8,24,'#5b6a72'),RR(-270,8,540,110,4,'#eef2f4',line('#a9b7be',2))])],{transform:{x:640,y:372,rotate:-1}}),shade()]);
export const stamp=()=>fx([G([RR(-262,-58,524,116,14,'#f4faee',line('#2f9a50',11)),T('NOTHING TO DECLARE',0,16,45,'#2f9a50',{maxWidth:490})],{transform:{rotate:-7}})]);
export const shiftClock=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#cfd8dc','#8fa1aa')),...[0,1,2,3].map(i=>R(140+i*330,0,6,720,'#8b9aa3')),RR(330,120,620,270,24,'#26343b',line(INK,8)),RR(368,156,544,198,12,'#0c1518',line('#3b4854',4)),T('17:59',640,310,150,'#ffb03a',{font:'mono',maxWidth:490}),
  G([RR(-230,-66,460,132,4,'#fffaf0',line()),T('OFFICER MARCHETTI',0,-20,30,'#26343b'),T('shift ends 18:00',0,18,28,'#a3241d'),T('(and means it)',0,48,20,'#5b6a72')],{transform:{x:640,y:510,rotate:1.5}}),shade()]);
// Confiscations: where the documentary talks to the staff.
export const stores=()=>art(1280,720,[R(0,0,1280,720,V(0,0,1280,0,'#2b3640','#4a5b66','#2b3640')),...[230,470].flatMap(y=>[R(0,y,1280,16,'#8b9aa3',line()),...[60,620,1200].map(x=>R(x,y+16,12,40,'#5b6a72'))]),
  RR(330,40,360,54,4,'#c23b33',line()),T('CONFISCATIONS',510,78,32,'#ffffff'),
  RR(380,126,150,104,4,'#a87448',line()),T('CHEESE',455,174,26,'#3a2413'),T('(expired)',455,204,18,'#3a2413'),RR(550,150,130,80,4,'#c9a06a',line()),T('MORE',615,184,19,'#3a2413'),T('CHEESE',615,208,19,'#3a2413'),
  RR(950,150,250,80,4,'#a87448',line()),T('SNOW GLOBES A-F',1075,197,21,'#3a2413',{maxWidth:220}),RR(960,356,220,114,4,'#8b9aa3',line()),T('ONE SHOE',1070,408,24,'#26343b'),T('(reasons)',1070,438,18,'#26343b'),
  D('M120 470 V400 C120 366 190 366 190 400 V470Z',{fill:'#4fa35c',...line()}),RR(100,432,110,38,4,'#c4542f',line()),
  R(0,0,1280,720,O(760,330,640,'#ffe9b03a','#ffe9b008','#05090cb0'))]);
export const tromboneCase=()=>fx([D('M-190 0 V-50 C-190 -70 -170 -76 -140 -76 H40 C96 -76 104 -104 150 -104 H180 C206 -104 210 -88 210 -62 V0Z',{fill:'#4a352b',...line()}),D('M-190 -34 H210',{fill:'none',stroke:'#2a1d17',strokeWidth:3}),RR(-30,-40,34,18,3,'#e8c34a',line(INK,2)),RR(120,-42,34,18,3,'#e8c34a',line(INK,2)),T('TROMBONE',-104,-46,20,'#d9b777',{maxWidth:130}),T('(was swan)',-104,-12,16,'#d9b777',{maxWidth:130})]);
export const swan=()=>fx([D('M0 34 C30 10 -26 -40 6 -84 C20 -100 44 -92 44 -76',{fill:'none',stroke:INK,strokeWidth:27}),D('M0 34 C30 10 -26 -40 6 -84 C20 -100 44 -92 44 -76',{fill:'none',stroke:'#fffdf4',strokeWidth:21}),P([[40,-92],[86,-74],[40,-66]],'#ff9d4a',line(INK,2)),P([[36,-90],[54,-84],[40,-74]],INK),C(28,-86,3.5,INK)]);
export const trolley=()=>fx([...[-62,62].map(x=>C(x,-9,10,'#3b4550',line())),R(-76,-100,7,84,'#8b9aa3',line(INK,2)),R(69,-100,7,84,'#8b9aa3',line(INK,2)),RR(-84,-108,168,14,4,'#dfe6e9',line()),RR(-80,-34,160,12,4,'#dfe6e9',line()),RR(-48,-88,96,32,3,'#c23b33',line(INK,2)),T('EVIDENCE',0,-66,17,'#ffffff',{maxWidth:86}),G(W.sandwich().items[0].items,{transform:{x:0,y:-130,scale:1.5}})]);
export const cups=(n=3)=>fx(Array.from({length:n},(_,i)=>G([P([[-13,-34],[13,-34],[9,0],[-9,0]],'#fffaf0',line(INK,2)),RR(-15,-39,30,8,3,'#26343b'),R(-11,-24,22,11,'#a87448')],{transform:{x:i*25-(n-1)*12,y:n>2&&i===n-1?-9:0,rotate:n>2&&i===n-1?84:0}})));
export const pen=()=>fx([D('M-10 26 L14 -30',{fill:'none',stroke:INK,strokeWidth:10}),D('M-8 22 L13 -28',{fill:'none',stroke:'#c23b33',strokeWidth:6})]);
// The last word in filing.
export const trays=()=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#3b4854','#26343b')),C(300,120,320,O(300,120,320,'#ffe9a438','#ffe9a400')),R(0,500,1280,220,V(0,500,0,720,'#a87448','#5c3a20')),R(0,496,1280,8,INK),
  ...[['IN',190,0],['OUT',520,2],['NOT TODAY',930,17]].flatMap(([t,x,n])=>{const w=t.length>4?300:240;return [...Array.from({length:n},(_,i)=>RR(x-w/2+22+(i*13)%17,470-i*13,w-54,11,2,['#fffaf0','#f6c9d3','#f7e59a'][i%3],line(INK,2))),D(`M${x-w/2} 440 L${x-w/2+16} 520 H${x+w/2-16} L${x+w/2} 440`,{fill:'none',stroke:INK,strokeWidth:12}),P([[x-w/2+14,480],[x+w/2-14,480],[x+w/2-20,560],[x-w/2+20,560]],'#8b9aa3',line()),RR(x-(t.length>4?110:60),496,t.length>4?220:120,46,4,'#fffaf0',line(INK,2)),T(t,x,530,t.length>4?32:30,t.length>4?'#a3241d':'#26343b')]}),shade()]);
export const sheet=()=>fx([G([RR(-120,-34,240,68,2,'#fffaf0',line()),T('crime?',30,14,38,'#a3241d',{font:'serif'}),R(-104,-16,60,5,'#a9b7be'),R(-104,0,50,5,'#a9b7be')])]);
