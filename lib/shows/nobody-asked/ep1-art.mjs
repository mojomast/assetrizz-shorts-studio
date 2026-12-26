// Artwork for NOBODY ASKED, episode one. Held things hang from 0,0, where the hand is.
import {draw,art,fx} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;

// Bex's cue cards: hold the bottom edge.
export const cue=(rows,ink='#1b2229')=>fx([RR(-78,-104,156,112,5,'#fbf6e6',line()),...rows.map((t,i)=>T(t,0,-48+(i-(rows.length-1)/2)*34+10,30,ink,{maxWidth:138}))]);
const note=(x,color,phase,speed=.32)=>G([E(0,0,9,7,color,line(INK,2)),D('M8 -2 V-34 C14 -28 24 -26 22 -14',{fill:'none',stroke:color,strokeWidth:5})],{transform:{x,y:0},anim:{type:'steam',speed,amplitude:105,phase}});
export const notes=(color='#ff8fc6')=>fx([note(-30,color,0),note(12,color,.36),note(44,color,.7)]);
export const sock=()=>fx([D('M-17 -8 H17 V52 C17 62 52 62 54 78 C54 92 6 96 -10 84 C-18 78 -17 66 -17 52Z',{fill:'#8fb8d8',...line()}),R(-17,4,34,9,'#e8543f'),R(-17,20,34,9,'#f4f0e4'),D('M-17 -8 H17',{fill:'none',...line()}),G([D('M0 0 C-5 8 -6 13 0 16 C6 13 5 8 0 0Z',{fill:'#bfe6f5',...line(INK,1.5)})],{transform:{x:22,y:88},anim:{type:'snow',speed:.55,amplitude:110}})]);
// What is left of a coat after three years of dryer tokens.
export const coat=()=>fx([D('M0 0 C14 -10 12 -22 0 -20',{fill:'none',stroke:'#8b9aa3',strokeWidth:4}),D('M-26 14 L0 2 L26 14',{fill:'none',stroke:'#8b9aa3',strokeWidth:4}),
  D('M-26 14 L-44 52 L-32 58 L-22 40 V82 H22 V40 L32 58 L44 52 L26 14 L9 9 L0 22 L-9 9Z',{fill:'#d9a441',...line()}),D('M0 22 V82 M-9 9 L-13 30 L0 22 L13 30 L9 9',{fill:'none',...line(INK,2)}),C(5,42,3,INK),C(5,58,3,INK),RR(-17,60,12,11,2,'#b98329',line(INK,2)),RR(9,60,10,11,2,'#b98329',line(INK,2))]);
const board=(x,y)=>[RR(x,y,92,18,3,'#d9b98a',line()),D(`M${x+20} ${y} C${x+8} ${y-30} ${x+60} ${y-34} ${x+72} ${y}`,{fill:'none',stroke:'#8b9aa3',strokeWidth:5}),D(`M${x+36} ${y+2} h8 M${x+48} ${y+2} h8`,{fill:'none',stroke:'#5b6a72',strokeWidth:4})];
export const trap=()=>fx([RR(-58,-14,116,30,4,'#d9b98a',line()),D('M-34 -12 C-40 -46 34 -46 30 -12',{fill:'none',stroke:'#8b9aa3',strokeWidth:5}),D('M-10 -8 h20 M-6 0 h14',{fill:'none',stroke:'#5b6a72',strokeWidth:4}),P([[-46,-14],[-28,-14],[-28,-26]],'#ffd76a',line(INK,2))]);
// Matthew's shoe, still in it. Held by the heel.
export const trapped=()=>fx([D('M-20 -20 C-12 -26 6 -26 14 -18 C22 0 58 2 84 14 C92 20 92 32 86 36 H-18 C-24 20 -24 0 -20 -20Z',{fill:'#7a4a30',...line()}),R(-20,34,108,8,'#f4f0e4',line(INK,2)),D('M18 -8 L34 2 M28 -10 L44 6',{fill:'none',stroke:'#f4f0e4',strokeWidth:4}),...board(44,40)]);

// Moves artwork away from its anchor (and so from the small shadow drawn there).
export const away=(doc,dx,dy)=>art(16,16,[G(doc.items,{transform:{x:dx,y:dy}})]);
export const snap=()=>fx([P(Array.from({length:24},(_,i)=>{const a=i*Math.PI/12,r=i%2?92:138;return [Math.round(Math.cos(a)*r*1.25),Math.round(Math.sin(a)*r*.8)]}),'#ffd76a',line(INK,5)),T('SNAP!',0,20,62,'#a3241d',{maxWidth:200})]);
export const tear=()=>fx([D('M0 0 C-5 8 -6 12 0 15 C6 12 5 8 0 0Z',{fill:'#bfe6f5',...line('#3f7f9c',1.2)})]);

// Any set, seen from closer: put the point (cx,cy) in the middle of the frame.
export const closer=(set,cx,cy,s)=>art(1280,720,[G(set.items,{transform:{x:640-cx*s,y:360-cy*s,scale:s}})]);

// Washer Number Four's control panel; the pointer is a prop so that it can move.
export const panel=()=>art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#f4f7f8','#c9d3d8')),R(0,470,1280,250,V(0,470,0,720,'#aebac0','#7f8d95')),R(0,466,1280,8,INK),RR(110,90,290,110,8,'#f4ecc8',line(INK,4)),T('No. 4',255,168,68,'#a3241d',{maxWidth:260}),
  C(640,300,196,'#aebac0',line(INK,6)),C(640,300,176,'#eef2f4',line(INK,3)),
  ...[['SOAK',-112,-64],['WASH',0,-132],['RINSE',108,-64]].map(([t,x,y])=>T(t,640+x,300+y+9,23,'#5b6a72')),RR(566,404,148,46,8,'#e8543f',line()),T('SPIN',640,438,32,'#ffffff'),
  RR(890,110,270,96,8,'#1f2b34',line(INK,5)),T('4 : 00',1025,178,56,'#8fe0a0'),C(960,300,30,'#e8543f',line(INK,4)),C(1060,300,30,'#e8b63f',line(INK,4)),
  C(640,900,330,'#5b6a72',line(INK,8)),C(640,900,270,O(640,860,270,'#bfe6f5','#3f7f9c'),line(INK,4))]);
export const pointer=()=>fx([RR(-16,-104,32,140,15,'#26343b',line(INK,4)),RR(-5,-96,10,46,4,'#ff8fc6'),C(0,0,38,'#3b4a53',line(INK,4))]);

// ---- The tag: the air vent, from the room side ----
export const duct=()=>art(1280,720,[R(0,0,1280,720,'#0c0a12'),RR(300,130,680,400,6,V(0,130,0,530,'#15111d','#0c0a12'))]);
const slots=[0,1,2,3,4].map(i=>168+i*66);
export const grille=()=>fx([
  R(-640,-330,1280,152,V(0,-330,0,-178,'#392d42','#352a3e')),R(-640,186,1280,210,V(0,186,0,396,'#2b2233','#1d1724')),R(-640,-178,292,364,V(0,-178,0,186,'#352a3e','#2b2233')),R(348,-178,292,364,V(0,-178,0,186,'#352a3e','#2b2233')),
  ...[-460,440].map(x=>R(x,-330,6,726,'#241c2b')),
  RR(-352,-186,704,24,6,'#77868f',line()),...slots.slice(0,4).map(y=>R(-344,y-330+36,688,30,V(0,y-330+36,0,y-330+66,'#87969f','#5d6b74'),line())),RR(-352,140,704,50,6,'#6b7982',line()),R(-352,-180,30,350,'#77868f',line()),R(322,-180,30,350,'#77868f',line()),
  ...[[-337,-168],[337,-168],[-337,166],[337,166]].flatMap(([x,y])=>[C(x,y,8,'#c9d3d8',line(INK,2)),D(`M${x-5} ${y-5} L${x+5} ${y+5}`,{fill:'none',...line(INK,2)})]),
  D('M-640 -270 C-500 -230 -360 -292 -220 -262 C-60 -230 80 -290 240 -258 C380 -232 500 -284 640 -262',{fill:'none',stroke:'#1d1724',strokeWidth:5}),...[-560,-380,-190,10,200,400,570].map((x,i)=>C(x,-254+(i%3)*4,9,['#6b5a35','#6b4258','#3f5f6b'][i%3],line('#1d1724',2)))]);
export const lamplight=()=>fx([R(-340,-190,680,380,O(190,-60,480,'#fff0c4','#f2bd68','#a05a2a')),R(184,-20,10,220,'#4a2a20'),P([[142,-20],[236,-20],[214,-104],[164,-104]],'#fff8dc',line('#8a4e26',4))]);
// The same light, thrown on the wall and edging the slats.
export const spill=()=>fx([P([[-330,190],[330,190],[470,396],[-470,396]],V(0,190,0,396,'#ffd89044','#ffd89000')),...slots.map(y=>R(-322,y-330+33,644,4,'#ffe9b088')),E(0,0,560,300,O(0,0,560,'#ffd89026','#ffd89000'))]);
export const armchair=()=>fx([D('M-126 200 V-10 C-126 -76 -96 -84 0 -84 C96 -84 126 -76 126 -10 V200Z',{fill:'#7a4326'}),RR(-190,44,84,170,34,'#6a381f'),RR(106,44,84,170,34,'#6a381f')]);
export const somebody=()=>fx([E(0,-62,60,66,'#2a1714'),R(-20,-14,40,40,'#2a1714'),D('M-104 260 C-116 60 -76 12 0 10 C76 12 116 60 104 260Z',{fill:'#2a1714'})]);
