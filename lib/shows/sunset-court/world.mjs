// SUNSET COURT: a retirement community where the residents are sharper than the staff.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;

export const cast={
  b:{name:'Bernice',emotion:'deadpan',rig:rig('0323_broad_steampunk')},
  i:{name:'Ingrid',emotion:'neutral',rig:rig('1655_petite_rockabilly')},
  a:{name:'Augie',emotion:'warm',rig:rig('1566_athletic_steampunk')},
  f:{name:'Hector',emotion:'suspicious',rig:rig('0303_average_sports')},
  r:{name:'Brent',emotion:'confident',rig:rig('0742_athletic_vintage80s')},
  t:{name:'Tyler',emotion:'warm',rig:rig('1504_stocky_barista')}
};
export const show=defineShow({slug:'sunset-court',title:'SUNSET COURT',cast,accent:'#ffb45e'});
export const poster={synopsis:'The new director quietly switches the residents to decaf. The residents, who have been up since three-forty, would like to see that in writing.',genres:['Comedy','Sitcom'],at:12,x:640,tagline:'They have read the form.'};

const CORAL='#f08a6c',MINT='#9fd8c4',CREAM='#fff0d2',MUSTARD='#e9b44c',PLUM='#5b3a5e',TEAL='#2f7d7a';
const shade=(a='#3a14307a')=>R(0,0,1280,720,O(640,330,860,'#00000000','#00000000',a));
const sunburst=(x,y,r,color)=>G(Array.from({length:9},(_,i)=>{const a=Math.PI+i*Math.PI/9,b=a+Math.PI/18,px=v=>Math.round(x+r*Math.cos(v)),py=v=>Math.round(y+r*Math.sin(v));return P([[x,y],[px(a),py(a)],[px(b),py(b)]],color);}));
const palm=(x,y)=>G([D(`M${x} ${y} C${x+8} ${y-60} ${x-6} ${y-120} ${x+10} ${y-170}`,{fill:'none',stroke:'#8a5a3c',strokeWidth:16}),
  ...[[-90,-150],[-70,-215],[10,-240],[90,-205],[100,-145]].map(([dx,dy])=>D(`M${x+10} ${y-170} Q${x+dx*.6} ${y+dy-30} ${x+dx} ${y+dy} Q${x+dx*.4} ${y+dy+20} ${x+10} ${y-170}Z`,{fill:'#3f9b6a',...line(INK,2)}))]);
const pot=(x,y)=>P([[x-34,y],[x+34,y],[x+24,y+54],[x-24,y+54]],'#c96a48',line());

// The sun lounge. dawn: the same room at five in the morning.
export function lounge({dawn=false}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,dawn?'#6f5a86':'#f7b79c',dawn?'#45375c':'#e98b74')),
  // Arched windows onto the courtyard
  ...[330,600,870].flatMap(x=>[D(`M${x} 430 V210 C${x} 70 ${x+210} 70 ${x+210} 210 V430Z`,{fill:dawn?'#1d2148':'#bfe9f2',stroke:CREAM,strokeWidth:12}),
    E(x+105,420,96,44,dawn?'#2c3a4a':'#8cc98a'),D(`M${x+105} 112 V430 M${x} 260 H${x+210}`,{fill:'none',stroke:CREAM,strokeWidth:6})]),
  dawn?G([C(720,170,20,'#f6f2e6'),C(730,162,18,'#1d2148')]):C(720,175,34,'#ffe28a'),
  R(0,440,1280,160,MINT,line(INK,3)),...Array.from({length:16},(_,i)=>R(i*84+30,452,6,136,'#6fb8a2')),
  R(0,600,1280,120,'#b9775a'),...Array.from({length:11},(_,i)=>R(i*128+20,600,4,120,'#9c5f48')),R(0,596,1280,6,INK),
  RR(1120,130,120,120,60,CREAM,line()),D('M1180 190 V152 M1180 190 L1208 204',{fill:'none',stroke:INK,strokeWidth:6}),
  palm(1190,546),pot(1190,546),shade()
]);}
// The card room: wood panels, a low lamp, a cork board that has seen things.
export function cardroom(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#2f6f6c','#1d4346')),...Array.from({length:12},(_,i)=>R(i*112+20,0,56,600,'#ffffff0d')),
  RR(390,70,500,250,8,'#c79a68',line('#6b4a35',12)),T('WHO GAINS?',640,118,34,'#a3241d'),
  ...[[430,150,'#fff7ea'],[560,170,'#ffe28a'],[700,145,'#cfe8ff'],[800,200,'#fff7ea']].flatMap(([x,y,c])=>[R(x,y,70,86,c,line(INK,2)),C(x+35,y+8,6,'#d4372c')]),
  D('M465 158 L595 178 L735 153 L835 208 L595 178',{fill:'none',stroke:'#d4372c',strokeWidth:3}),
  RR(80,120,210,200,8,'#3b2a4a',line('#8a5a3c',10)),sunburst(185,300,90,MUSTARD),T('CARD ROOM',185,160,26,CREAM),T('NO STAFF AFTER 8',185,194,17,MINT,{maxWidth:180}),
  R(1080,0,6,90,INK),P([[1030,150],[1136,150],[1108,86],[1058,86]],MUSTARD,line()),E(1083,200,160,120,O(1083,200,160,'#ffe9a455','#ffe9a418','#ffe9a400')),
  R(0,600,1280,120,'#5a3550'),R(0,596,1280,6,INK),shade('#05101c99')
]);}
export function office(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#d9d3c3','#b7ae9c')),...Array.from({length:9},(_,i)=>R(0,i*66+20,1280,3,'#00000010')),
  RR(100,90,270,220,8,'#ffffff',line()),P([[100,250],[190,170],[250,220],[300,180],[370,250]],'#7fb4c8'),C(310,140,22,'#f0c44c'),T('BREATHE',235,292,34,PLUM),
  RR(930,90,260,210,8,'#ffffff',line()),T('BUDGET',1060,128,28,'#26343b'),D('M960 160 L1010 190 L1060 182 L1110 238 L1160 262',{fill:'none',stroke:'#d4372c',strokeWidth:8}),
  RR(560,110,170,120,6,CREAM,line()),T('DIRECTOR',645,162,26,'#26343b'),T('(acting)',645,200,20,'#7b8790'),
  R(0,600,1280,120,'#6f7d8c'),R(0,596,1280,6,INK),shade()
]);}
// The courtyard with its shuffleboard court. rain: the two-fifteen version.
export function yard({rain=false}={}){return art(1280,720,[
  R(0,0,1280,460,V(0,0,0,460,rain?'#59637c':'#8fd0ee',rain?'#8b91a6':'#ffd9b0')),
  rain?G([E(250,90,180,56,'#3f465c'),E(560,70,220,60,'#4a5168'),E(940,100,240,62,'#3f465c')]):G([C(1090,110,54,'#ffe28a'),E(330,100,90,26,'#ffffffcc'),E(390,82,60,28,'#ffffffcc')]),
  R(120,250,1040,210,CORAL,line()),P([[96,250],[1184,250],[1140,190],[140,190]],TEAL,line()),
  ...[0,1,2,3,4].map(i=>G([RR(180+i*200,300,90,160,44,PLUM,line()),R(284+i*200,320,50,60,'#ffe9a4',line(INK,2))])),
  RR(470,200,340,40,8,CREAM,line()),T('SUNSET COURT',640,231,32,PLUM,{maxWidth:310}),
  palm(70,500),palm(1200,500),
  R(0,460,1280,260,V(0,460,0,720,'#d9b58c','#b98d68')),R(0,456,1280,6,INK),
  P([[420,480],[860,480],[1020,720],[260,720]],'#4f9a8e',line()),D('M560 520 H720 L680 600 H600Z',{fill:'none',stroke:CREAM,strokeWidth:6}),T('10',640,570,30,CREAM),
  ...(rain?Array.from({length:70},(_,i)=>D(`M${(i*197)%1280} ${(i*131)%660} l-14 40`,{fill:'none',stroke:'#dcecff99',strokeWidth:3,anim:{type:'float',speed:1.6,amplitude:14,phase:(i%10)/10}})):[]),
  shade()
]);}
export function title(episode){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,PLUM,CORAL)),sunburst(640,520,620,'#ffb45e55'),C(640,520,230,MUSTARD,line(INK,5)),
  ...[0,1,2,3].map(i=>R(0,520+i*44,1280,14+i*8,TEAL)),R(0,696,1280,24,TEAL),palm(150,540),palm(1130,540),
  T('SUNSET COURT',646,306,128,INK,{maxWidth:980}),T('SUNSET COURT',640,300,128,CREAM,{maxWidth:980}),RR(330,345,620,66,33,CREAM,line()),T(episode.toUpperCase(),640,390,34,PLUM,{maxWidth:580})
]);}
// Full-frame insert for notices, receipts and newsletters. rows: [text,size,color].
export function card(rows,{paper=CREAM,w=780,h=430}={}){let y=290-h/2+4;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#2f6f6c','#16333a')),RR(640-w/2,290-h/2,w,h,10,paper,line(INK,6)),C(640,290-h/2+6,14,'#d4372c',line(INK,3)),
  ...rows.map(([t,size,color='#26343b'])=>{y+=size*1.55;return T(t,640,Math.round(y),size,color,{maxWidth:w-60})}),
  shade('#05101cb0')
]);}

// ---- props ----
export const cardTable=()=>art(820,240,[E(410,36,406,34,'#2f8a5f',line('#6b4a35',10)),R(120,66,24,174,'#6b4a35',line()),R(676,66,24,174,'#6b4a35',line()),
  ...[[220,30],[300,42],[520,28],[600,44]].map(([x,y],i)=>RR(x,y-14,30,38,4,'#fffdf2',line(INK,2))),T('A',235,40,18,'#d4372c'),T('K',315,52,18,'#26343b'),
  ...[0,1,2].map(i=>E(420,44-i*8,22,8,['#d4372c','#e9b44c','#3a6ea5'][i],line(INK,2)))]);
export const urn=({locked=false}={})=>art(130,200,[RR(20,40,90,130,26,'#c9d3d8',line()),E(65,40,45,14,'#8fa3ad',line()),C(65,20,10,INK),R(100,96,28,14,'#8fa3ad',line(INK,2)),
  RR(30,80,70,34,6,CREAM,line(INK,2)),T(locked?'DECAF':'COFFEE',65,104,19,locked?'#a3241d':'#26343b',{maxWidth:62}),R(34,170,62,26,'#6b4a35',line()),
  ...(locked?[D('M84 146 V132 C84 114 112 114 112 132 V146',{fill:'none',stroke:'#7b8790',strokeWidth:8}),RR(76,142,44,38,7,MUSTARD,line()),C(98,160,6,INK)]:[])]);
export const sideboard=()=>art(240,200,[RR(6,14,228,186,8,'#8a5a3c',line()),RR(0,0,240,26,8,'#c08a5a',line()),RR(22,44,92,136,6,'#a06d48',line(INK,2)),RR(126,44,92,136,6,'#a06d48',line(INK,2)),C(102,112,6,MUSTARD),C(138,112,6,MUSTARD)]);
export const officeDesk=()=>art(620,180,[RR(10,26,600,154,6,'#5d6b7a',line()),RR(0,6,620,30,8,'#8a98a8',line()),RR(40,60,220,100,8,'#4a5766',line(INK,2)),RR(360,60,220,100,8,'#4a5766',line(INK,2))]);
export const espresso=()=>art(150,140,[RR(10,14,130,120,14,'#d4372c',line()),RR(30,56,90,60,6,'#3a2a30',line(INK,2)),R(62,56,26,18,'#c9d3d8',line(INK,2)),RR(58,88,34,26,5,'#ffffff',line(INK,2)),C(40,36,9,'#c9d3d8',line(INK,2)),C(72,36,9,'#c9d3d8',line(INK,2)),
  D('M75 86 C66 74 86 68 75 54',{fill:'none',stroke:'#ffffffaa',strokeWidth:5,anim:{type:'steam',speed:.5}})]);
// Percival: a tea trolley with a gripper arm and one eye.
export const percival=({cookies=false}={})=>art(230,250,[
  D('M168 120 C214 96 216 66 190 48',{fill:'none',stroke:'#7b8790',strokeWidth:14}),D('M190 48 L168 30 M190 48 L214 30',{fill:'none',stroke:INK,strokeWidth:8}),
  R(34,110,10,110,'#c9d3d8',line(INK,2)),R(176,110,10,110,'#c9d3d8',line(INK,2)),RR(20,112,180,22,8,MUSTARD,line()),RR(20,180,180,20,8,MUSTARD,line()),
  RR(62,44,92,68,22,MINT,line()),C(108,76,21,'#ffffff',line()),C(112,78,9,TEAL),D('M108 44 V22',{fill:'none',stroke:INK,strokeWidth:5}),C(108,18,8,'#d4372c',{anim:{type:'blink',speed:.6}}),
  ...[50,170].flatMap(x=>[C(x,222,24,INK),C(x,222,9,'#c9d3d8')]),
  ...(cookies?[RR(78,126,64,56,14,'#cfe8ff',line()),RR(82,116,56,16,6,CORAL,line(INK,2)),C(96,156,11,'#b9793f'),C(122,164,11,'#b9793f'),C(118,142,10,'#b9793f')]:[])]);
export const lanyard=()=>fx([D('M-20 -30 L0 6 L20 -30',{fill:'none',stroke:'#3a6ea5',strokeWidth:6}),RR(-18,4,36,26,4,'#ffffff',line(INK,2))]);
export const clipboard=()=>fx([RR(-34,-44,68,88,5,'#a06d48',line()),R(-26,-34,52,70,'#fffdf2'),RR(-14,-52,28,14,4,'#c9d3d8',line(INK,2)),D('M-18 -18 H18 M-18 -2 H18 M-18 14 H8',{fill:'none',stroke:'#7b8790',strokeWidth:4})]);
export const charterBook=()=>fx([RR(-40,-46,80,92,6,'#7a2f36',line()),R(-40,-46,14,92,'#54202a'),T('CHARTER',8,-10,14,MUSTARD,{maxWidth:54}),C(8,18,11,MUSTARD)]);
export const mug=()=>fx([RR(-20,-24,40,46,8,CREAM,line()),D('M20 -12 C40 -12 40 12 20 12',{fill:'none',stroke:INK,strokeWidth:6}),R(-20,-6,40,10,CORAL),D('M-4 -30 C-14 -44 8 -48 -2 -62',{fill:'none',stroke:'#ffffffbb',strokeWidth:5,anim:{type:'steam',speed:.5}})]);
export const paper=()=>fx([RR(-38,-48,76,96,4,'#fffdf2',line()),T('SENTINEL',0,-28,14,'#26343b',{maxWidth:68}),R(-28,-18,56,28,'#9fb0bd'),D('M-28 22 H28 M-28 34 H14',{fill:'none',stroke:'#7b8790',strokeWidth:4})]);
export const umbrella=()=>fx([D('M0 -96 V30 C0 46 22 46 22 30',{fill:'none',stroke:INK,strokeWidth:7}),D('M-110 -96 C-100 -190 100 -190 110 -96 Q82 -114 55 -96 Q28 -114 0 -96 Q-28 -114 -55 -96 Q-82 -114 -110 -96Z',{fill:MUSTARD,...line()})]);
export const keyProp=()=>fx([C(0,-18,15,'none',{stroke:MUSTARD,strokeWidth:8}),R(-4,-4,8,38,MUSTARD,line(INK,2)),R(4,18,11,7,MUSTARD),R(4,30,9,6,MUSTARD)]);
export const drips=()=>fx([-40,-14,16,42].map((x,i)=>D(`M${x} ${i%2*14} q-9 16 0 20 q9 -4 0 -20Z`,{fill:'#9fd4ff',...line(INK,2),anim:{type:'float',speed:.9,amplitude:10,phase:i/4}})));
