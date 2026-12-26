// PAPER CROWN: a Saturday-night wrestling league in a rented hall, where the belt is newsprint.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;

export const cast={
  n:{name:'Nita',emotion:'warm',rig:rig('1454_broad_loungewear')},
  d:{name:'Dawit',emotion:'shy',rig:rig('1224_stocky_culinary')},
  l:{name:'Madame Lo',emotion:'deadpan',rig:rig('0647_plussize_vintage20s')},
  a:{name:'Ref Abel',emotion:'neutral',rig:rig('0231_average_lab')},
  p:{name:'Pip',emotion:'excited',rig:rig('137_athletic_music_studio')}
};
export const show=defineShow({slug:'paper-crown-wrestling',title:'PAPER CROWN',cast,accent:'#f2b134'});
export const poster={synopsis:'A wrestling villain too nice to boo gets a blank ending card on the night a nervous newcomer comes for her newspaper crown.',genres:['Comedy','Drama','Sports'],at:14,x:640,tagline:'The crown is paper. The falls are real.'};

const PLUM='#3a1f3d',MUSTARD='#f2b134',TOMATO='#d94f3d',CREAM='#fff1d0',SEA='#2f8f83';
const shade=(a='#14061ab0')=>R(0,0,1280,720,O(640,320,860,'#00000000','#00000000',a));
const rays=(cx,cy,n,color)=>Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2,b=a+Math.PI/n;const at=t=>[Math.round(cx+Math.cos(t)*1100),Math.round(cy+Math.sin(t)*1100)];return P([[cx,cy],at(a),at(b)],color);});
const star=(x,y,r,fill)=>P(Array.from({length:10},(_,i)=>{const a=i*Math.PI/5-Math.PI/2,k=i%2?r*.45:r;return [Math.round(x+Math.cos(a)*k),Math.round(y+Math.sin(a)*k)];}),fill,line(INK,2));
const bunting=y=>[D(`M0 ${y} Q320 ${y+40} 640 ${y} Q960 ${y+40} 1280 ${y}`,{fill:'none',stroke:INK,strokeWidth:3}),...Array.from({length:20},(_,i)=>{const x=i*64+8,t=((i*64+32)%640)/640,dy=Math.round(80*t*(1-t));return P([[x,y+dy],[x+48,y+dy],[x+24,y+dy+46]],[TOMATO,MUSTARD,SEA,CREAM][i%4],line(INK,2));})];
const head=(x,y,c,i)=>G([E(x,y+74,46,44,c,line(INK,3)),C(x,y,30,['#e8b896','#a86f4c','#c98e66','#7a4b36','#f1cbaa'][i%5],line(INK,3)),D(`M${x-28} ${y-10} C${x-24} ${y-40} ${x+24} ${y-40} ${x+28} ${y-10} Z`,{fill:['#2b1d1a','#6b4a35','#d9d2c4','#1b2229'][i%4]}),C(x-10,y+2,3,INK),C(x+10,y+2,3,INK),D(`M${x-9} ${y+13} Q${x} ${y+22} ${x+9} ${y+13}`,{fill:'none',stroke:INK,strokeWidth:3})]);

// The ring: painted hall wall, a row of faithful regulars, three ropes and the canvas.
export function ring(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#5a2f55',PLUM)),...rays(640,250,14,'#ffffff0c'),
  ...bunting(22),
  RR(430,96,420,96,14,CREAM,line(INK,5)),T('LARKSPUR HALL',640,140,40,TOMATO,{maxWidth:390}),T('WRESTLING  EVERY  SATURDAY',640,174,20,INK,{maxWidth:390}),
  ...[0,1,2,3,4,5,6,7,8,9].map(i=>head(70+i*128,372+(i%3)*14,[SEA,TOMATO,MUSTARD,'#5d6fb0'][i%4],i)),
  R(0,490,1280,230,V(0,490,0,720,'#3a2338','#241424')),
  ...[408,468,528].map((y,i)=>R(30,y,1220,11,[TOMATO,CREAM,SEA][i],line(INK,2))),
  ...[14,1232].map(x=>G([R(x,372,34,240,MUSTARD,line(INK,4)),C(x+17,370,22,TOMATO,line(INK,4))])),
  P([[40,590],[1240,590],[1280,720],[0,720]],V(0,590,0,720,'#e9dcc0','#c9b594'),line(INK,4)),star(640,652,52,'#d94f3d55'),
  shade()
]);}
// Backstage: a curtain, a clothes rail and the night's posters.
export function backstage(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#2f6f6a','#173b3c')),...Array.from({length:12},(_,i)=>R(i*110,0,38,600,'#00000024')),
  R(70,150,330,10,'#8a6237',line(INK,2)),R(84,160,8,440,'#8a6237'),R(378,160,8,440,'#8a6237'),
  ...[[110,TOMATO],[175,MUSTARD],[240,'#5d6fb0'],[305,CREAM]].map(([x,c],i)=>G([D(`M${x+25} 160 V176`,{fill:'none',stroke:INK,strokeWidth:4}),P([[x,180],[x+50,180],[x+68,370+i%2*30],[x-18,370+i%2*30]],c,line(INK,3))])),
  RR(940,100,230,300,6,CREAM,line(INK,5)),T('SATURDAY',1055,150,34,TOMATO),T('THE AVALANCHE',1055,200,24,INK,{maxWidth:210}),T('vs.',1055,236,22,INK),T('CAPTAIN COMET',1055,272,24,INK,{maxWidth:210}),star(1055,335,38,MUSTARD),
  RR(520,110,240,56,8,'#1b2229'),T('QUIET: SHOW ON',640,147,22,MUSTARD,{maxWidth:220}),
  R(0,600,1280,120,'#5c4634'),R(0,596,1280,6,INK),shade()
]);}
// Madame Lo's office: a cupboard with forty years of posters and one lamp.
export function office(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#8e3b46','#4d1f2e')),
  ...Array.from({length:15},(_,i)=>R(i*90+20,0,4,600,'#f2b13422')),
  ...[[70,80,MUSTARD,'THE MOTH'],[270,130,SEA,'IRON AUNT'],[880,90,CREAM,'TWO BARRYS'],[1070,150,TOMATO,'THE TIDE']].map(([x,y,c,t],i)=>G([RR(x,y,150,200,4,c,line(INK,4)),C(x+75,y+84,38,'#1b222955'),star(x+75,y+84,30,'#fff1d0'),T(t,x+75,y+165,22,INK,{maxWidth:136})])),
  C(640,150,190,O(640,150,190,'#ffe9a455','#ffe9a400')),P([[590,160],[690,160],[664,104],[616,104]],MUSTARD,line(INK,3)),R(637,0,6,104,INK),
  R(0,600,1280,120,'#3a2418'),R(0,596,1280,6,INK),shade()
]);}
// The corner where people talk to the camera: stacked chairs and a mop.
export function corner(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#c9902f','#7a4f1c')),...rays(640,300,18,'#ffffff12'),
  ...[0,1,2,3,4,5].flatMap(i=>[R(90,520-i*46,190,16,'#5d6fb0',line(INK,3)),R(100,536-i*46,8,34,INK),R(262,536-i*46,8,34,INK)]),
  R(1066,150,16,450,'#8a6237',line(INK,2)),P([[1040,590],[1108,590],[1140,660],[1008,660]],'#d9d2c4',line(INK,3)),
  R(0,620,1280,100,'#4a3018'),shade()
]);}
export function title(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#5a2f55',PLUM)),...rays(640,330,20,'#f2b13426'),
  P([[470,240],[440,90],[545,165],[640,60],[735,165],[840,90],[810,240]],'#ece7da',line(INK,6)),
  ...[0,1,2,3,4].map(i=>R(505+i%2*14,178+i*13,250,4,'#1b222955')),
  T('PAPER CROWN',646,390,138,INK,{maxWidth:1000}),T('PAPER CROWN',640,382,138,MUSTARD,{maxWidth:1000}),
  RR(330,426,620,54,10,TOMATO,line(INK,4)),T('EPISODE ONE: THE BLANK CARD',640,464,32,CREAM,{maxWidth:590}),
  star(230,170,46,CREAM),star(1050,170,46,CREAM),shade()
]);}
// Full-frame index card. rows: [text, size, color].
export function card(rows){let y=130;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#2f6f6a','#173b3c')),
  RR(262,82,780,430,14,'#00000055'),RR(250,70,780,430,14,CREAM,line(INK,5)),R(274,160,732,4,TOMATO),
  ...[0,1,2,3,4].map(i=>R(274,226+i*54,732,2,'#5d6fb077')),
  ...rows.map(([t,size,color=INK])=>{y+=Math.max(54,size*1.4);return T(t,640,Math.round(y-30),size,color,{maxWidth:720});}),
  shade()
]);}

// Looking straight down at a canvas or a practice mat.
export function above(edge){return art(1280,720,[
  R(0,0,1280,720,'#241424'),RR(60,40,1160,640,24,edge,line(INK,6)),RR(100,80,1080,560,12,'#e9dcc0',line(INK,4)),
  star(640,372,120,'#d94f3d33'),...[180,300,420,540].map(y=>R(130,y,1020,3,'#1b222914')),shade('#14061a88')
]);}

// ---- props ----
const news=(x,y,w)=>R(x,y,w,3,'#1b222966');
export const crown=()=>fx([P([[-44,0],[-52,-52],[-24,-28],[0,-62],[24,-28],[52,-52],[44,0]],'#ece7da',line(INK,3)),news(-32,-22,28),news(4,-22,26),news(-34,-14,68),news(-30,-7,44)]);
export const halfCrown=(s=1)=>fx([G([P([[-30,0],[-36,-50],[-10,-26],[12,-58],[20,-40],[10,-30],[24,-16],[14,0]],'#ece7da',line(INK,3)),news(-24,-20,30),news(-24,-12,34)],{transform:{x:0,y:0,scale:s}})]);
const cape=(main,trim,mark)=>fx([P([[-62,-292],[62,-292],[118,-70],[72,-92],[36,-62],[0,-90],[-36,-62],[-72,-92],[-118,-70]],main,line(INK,4)),P([[-62,-292],[-98,-340],[-32,-298]],trim,line(INK,3)),P([[62,-292],[98,-340],[32,-298]],trim,line(INK,3)),...(mark?[star(-82,-130,14,trim),star(84,-150,11,trim),star(72,-112,8,trim)]:[D('M-96 -110 L-78 -140 L-66 -116 L-52 -150',{fill:'none',stroke:trim,strokeWidth:5}),D('M52 -150 L66 -116 L78 -140 L96 -110',{fill:'none',stroke:trim,strokeWidth:5})])]);
export const capeAv=()=>cape('#6fb7d9','#f4fbff',false);
export const capeComet=()=>cape('#2b2f6b','#f2b134',true);
export const mic=()=>fx([RR(-6,-10,12,50,5,'#3a3f46',line(INK,2)),C(0,-24,17,'#c9d3d8',line(INK,3)),R(-15,-26,30,3,'#7b8790')]);
export const indexCard=()=>fx([RR(-32,-22,64,44,4,CREAM,line(INK,3)),R(-24,-10,48,3,TOMATO),R(-24,2,48,2,'#5d6fb0'),R(-24,12,48,2,'#5d6fb0')]);
export const pencil=()=>fx([P([[-7,-28],[7,-28],[7,22],[0,36],[-7,22]],MUSTARD,line(INK,2)),R(-7,-40,14,12,TOMATO,line(INK,2)),P([[-3,29],[3,29],[0,36]],INK)]);
export const bell=()=>art(150,140,[R(66,60,18,80,'#8a6237',line()),D('M25 72 C25 6 125 6 125 72Z',{fill:MUSTARD,...line()}),R(18,70,114,12,'#c9902f',line())]);
export const sign=text=>fx([R(-5,0,10,120,'#8a6237',line(INK,2)),RR(-88,-66,176,74,8,CREAM,line(INK,4)),T(text,0,-16,30,TOMATO,{maxWidth:160})]);
export const mat=()=>art(560,40,[RR(4,6,552,32,12,SEA,line()),R(190,8,4,28,'#1b222955'),R(370,8,4,28,'#1b222955')]);
