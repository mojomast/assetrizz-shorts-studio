// LOW TIDE: five people on an island that is a good deal smaller twice a day.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

export const cast={
  s:{name:'Silas',emotion:'confident',rig:rig('047_athletic_outdoor')},
  b:{name:'Bette',emotion:'deadpan',rig:rig('012_plussize_outdoor')},
  j:{name:'Juno',emotion:'neutral',rig:rig('001_average_workwear')},
  f:{name:'Fennimore',emotion:'impatient',rig:rig('1126_broad_tailored')},
  o:{name:'Odile',emotion:'suspicious',rig:rig('1151_petite_bohemian')}
};
export const show=defineShow({slug:'low-tide',title:'LOW TIDE',cast,accent:'#ffb25c'});
export const poster={synopsis:'Shipwrecked with one cask of water and a crate of other people\'s mail, four strangers find the island shrinks twice a day, and the only person who knows how to live there does not want company.',genres:['Adventure','Comedy Drama','Survival'],at:20,x:640,tagline:'Camp above the shells.'};

const SKY={day:['#3fb6c9','#ffe3b0'],gold:['#6a4c93','#ffab6b'],night:['#07132e','#1d4a63'],dawn:['#7b6fb0','#ffd0b8']};
const SEA={day:['#138a8f','#54c7b4'],gold:['#3c5f86','#d9866a'],night:['#082b40','#0e4c5c'],dawn:['#3d6f8e','#c99aa4']};
const SAND={day:['#f4d594','#d9a862'],gold:['#e6a96b','#a8684c'],night:['#4d5a68','#2a3346'],dawn:['#e8bfa0','#a97f78']};
const grad=(c,y0,y1)=>V(0,y0,0,y1,...c);
const stars=(n,h)=>{const at=Array.from({length:n},(_,i)=>[(i*433)%1280,(i*197)%h]);return G(Array.from({length:Math.ceil(n/20)},(_,i)=>D(dots(at.slice(i*20,i*20+20),3),{fill:'#ffffffaa'})));};
const waves=(y0,y1,n,color)=>Array.from({length:n},(_,i)=>{const x=(i*347)%1200,y=y0+(i*61)%(y1-y0);return D(`M${x} ${y} Q${x+20} ${y-7} ${x+40} ${y} Q${x+60} ${y+7} ${x+80} ${y}`,{fill:'none',stroke:color,strokeWidth:4,anim:{type:'sway',speed:.3+(i%4)*.07,amplitude:5,phase:(i%5)/5}})});
const cloud=(x,y,s,fill)=>G([E(0,0,70,20,fill),E(-24,-12,34,22,fill),E(22,-16,40,26,fill)],{transform:{x,y,scale:s}});
const sun=(x,y,r,fill)=>[C(x,y,r*2.4,O(x,y,r*2.4,fill+'66',fill+'00')),C(x,y,r,fill)];
const trunk=(x,y,h,lean)=>[D(`M${x-13} ${y} Q${x+lean*.2} ${y-h*.6} ${x+lean-6} ${y-h} L${x+lean+8} ${y-h} Q${x+lean*.2+22} ${y-h*.6} ${x+15} ${y}Z`,{fill:'#8a5a3a',...line()}),...[1,2,3,4].map(i=>D(`M${Math.round(x+lean*(i/5)**1.6)-10} ${Math.round(y-h*i/5)} h22`,{fill:'none',stroke:'#5f3b28',strokeWidth:4}))];
const frond=(dx,dy,fill)=>D(`M0 0 Q${dx*.5} ${dy-55} ${dx} ${dy+20} Q${dx*.5} ${dy-8} 0 14Z`,{fill,...line()});
const palm=(x,y,h,lean)=>[...trunk(x,y,h,lean),G([frond(-130,-6,'#2f8a5a'),frond(128,4,'#2f8a5a'),frond(-90,-52,'#46a86a'),frond(96,-50,'#46a86a'),frond(-12,-84,'#57bd74'),C(-10,14,13,'#6b4128',line()),C(13,16,13,'#6b4128',line())],{transform:{x:x+lean,y:y-h},anim:{type:'sway',speed:.18,amplitude:3}})];
const shells=(y)=>Array.from({length:26},(_,i)=>{const x=i*50+14+(i*17)%23,yy=y+Math.round(Math.sin(i*1.3)*9);return i%3?E(x,yy,11,7,['#fff4e6','#f7b7a3','#e9d8ff'][i%3],line(INK,2)):C(x,yy,6,'#6c8a4f',line(INK,2))});

// The beach: sea behind, a thin spit of sand, one palm. time: day | gold | night | dawn.
export function beach(time='day',{palmAt=1150,shellLine=true,sail=false}={}){const night=time==='night';return art(1280,720,[
  R(0,0,1280,340,grad(SKY[time],0,340)),...(night?[stars(60,250),...sun(210,110,38,'#f2f4d8')]:[...sun(time==='day'?1050:640,time==='day'?100:300,46,'#fff0b0'),cloud(260,110,1,'#ffffffaa'),cloud(760,70,.7,'#ffffff88')]),
  R(0,330,1280,180,grad(SEA[time],330,510)),...waves(350,480,14,'#ffffff55'),
  ...(sail?[P([[560,262],[560,344],[606,344]],'#fff4e6',line()),P([[554,276],[554,344],[522,344]],'#e8563f',line()),P([[512,346],[620,346],[600,362],[530,362]],'#6b4128',line())]:[]),
  D('M0 468 C220 436 420 492 640 466 C880 440 1080 486 1280 452 V720 H0Z',{fill:grad(SAND[time],450,720),...line()}),
  D('M0 464 C220 432 420 488 640 462 C880 436 1080 482 1280 448',{fill:'none',stroke:'#ffffffcc',strokeWidth:9,anim:{type:'sway',speed:.25,amplitude:4}}),
  ...(shellLine?shells(532):[]),
  ...palm(palmAt,520,330,palmAt>640?-60:60),
  ...Array.from({length:18},(_,i)=>E((i*211)%1280,570+(i*67)%140,9,4,'#00000018')),
  R(0,0,1280,720,O(640,330,860,'#00000000','#00000000',night?'#01040fb0':'#3a1a2a55'))
]);}
// Odile's rock: the only high ground, with a hut and a rain catcher.
export function rock(time='dawn'){return art(1280,720,[
  R(0,0,1280,420,grad(SKY[time],0,420)),...sun(1090,150,40,'#fff0b0'),cloud(420,90,.9,'#ffffff99'),
  R(0,380,1280,200,grad(SEA[time],380,580)),...waves(395,480,9,'#ffffff55'),
  D('M0 500 L150 440 L300 470 L470 420 L700 462 L930 418 L1100 460 L1280 430 V720 H0Z',{fill:V(0,420,0,720,'#7c6a86','#3d3350'),...line()}),
  ...[[120,560],[420,620],[760,575],[1010,640],[1180,560]].map(([x,y])=>D(`M${x} ${y} l60 -30 l48 22 M${x+30} ${y+34} l70 -10`,{fill:'none',stroke:'#2a2238',strokeWidth:4})),
  // Hut of wreck timber
  R(900,250,260,220,'#8a5a3a',line()),...[0,1,2,3,4].map(i=>R(900+i*52,250,4,220,'#5f3b28')),P([[870,262],[1030,160],[1190,262]],'#c8a14f',line()),...[0,1,2,3,4,5].map(i=>D(`M${900+i*52} 256 L1030 170`,{fill:'none',stroke:'#8d6d2c',strokeWidth:4})),RR(990,330,80,140,30,'#22192c',line()),
  C(940,310,22,'#9fd8d0',line('#5f3b28',7)),
  // Sail-cloth rain catcher over a barrel
  R(90,190,12,300,'#5f3b28',line()),R(330,230,12,260,'#5f3b28',line()),D('M96 196 Q215 330 336 236 Q215 270 96 196Z',{fill:'#efe3cc',...line()}),RR(176,370,80,110,18,'#6b4128',line()),R(176,394,80,9,'#c9a24a'),R(176,446,80,9,'#c9a24a'),E(216,372,38,9,'#54c7b4',line()),
  D('M216 292 v24 M216 334 v18',{fill:'none',stroke:'#8fe3d4',strokeWidth:5,anim:{type:'pulse',speed:.6,amplitude:2}}),
  R(0,0,1280,720,O(640,330,860,'#00000000','#00000000','#2a123a66'))
]);}
export function title(sub){return art(1280,720,[
  R(0,0,1280,450,grad(SKY.gold,0,450)),...sun(640,390,150,'#ffd27a'),
  R(0,420,1280,300,grad(SEA.gold,420,720)),...waves(450,700,18,'#ffffff66'),
  D('M360 470 Q640 388 920 470Z',{fill:'#2a1a34',...line()}),...palm(560,436,120,-24),
  T('LOW TIDE',646,210,150,'#2a1a34',{maxWidth:980}),T('LOW TIDE',640,202,150,'#fff4e6',{maxWidth:980}),R(420,236,440,7,'#ff7a59'),
  RR(250,540,780,62,14,'#2a1a34'),T(sub.toUpperCase(),640,582,32,'#ffe3b0',{maxWidth:740})
]);}
// Full-frame insert: a page, a letter or a note lying on sand. rows: [text,size,color].
export function card(rows,{paper='#fbf1d8',w=780,h=430,band='#1f9e98'}={}){let y=290-h/2+8;return art(1280,720,[
  R(0,0,1280,720,grad(SAND.gold,0,720)),...Array.from({length:30},(_,i)=>E((i*211)%1280,(i*137)%720,10,5,'#00000022')),
  RR(652-w/2,302-h/2,w,h,8,'#00000044'),RR(640-w/2,290-h/2,w,h,8,paper,line(INK,5)),R(640-w/2+3,290-h/2+3,w-6,20,band),
  ...rows.map(([t,size,color='#2a2f45'])=>{y+=size*1.55;return T(t,640,Math.round(y),size,color,{maxWidth:w-70})})
]);}
// Looking down at the sand where the sea stops.
export function shellInsert({wet=false}={}){return art(1280,720,[
  R(0,0,1280,720,grad(wet?SAND.night:SAND.day,0,720)),...Array.from({length:60},(_,i)=>C((i*i*137+i*59)%1280,(i*i*71+i*233)%720,3,'#00000033')),
  ...(wet?[D('M0 0 H1280 V350 C1000 420 860 300 640 372 C420 440 240 330 0 400Z',{fill:'#1c6f88dd'})]:[]),
  D('M0 372 C240 320 420 420 640 362 C860 300 1040 420 1280 350',{fill:'none',stroke:'#8a5a3a',strokeWidth:26}),
  ...Array.from({length:22},(_,i)=>{const x=i*60+20,y=362+Math.round(Math.sin(i*.9)*34);return i%3===0?G([E(0,0,28,20,'#f7b7a3',line(INK,3)),D('M-18 10 L0 -18 M0 16 V-18 M18 10 L0 -18',{fill:'none',stroke:'#b96b5a',strokeWidth:3})],{transform:{x,y}}):i%3===1?E(x,y,22,13,'#fff4e6',line(INK,3)):D(`M${x-24} ${y} q12 -18 24 0 q12 18 24 0`,{fill:'none',stroke:'#4f7a46',strokeWidth:8})}),
  R(0,0,1280,720,O(640,360,800,'#00000000','#00000000','#1a0a1a77'))
]);}

// ---- props ----
export const cask=()=>art(100,118,[RR(10,6,80,108,26,'#a5683c',line()),...[24,86].map(y=>R(9,y,82,10,'#c9a24a',line(INK,2))),D('M36 8 V112 M64 8 V112',{fill:'none',stroke:'#6b4128',strokeWidth:3}),RR(20,44,60,30,6,'#fff4e6',line(INK,2)),T('WATER',50,66,17,'#1f6f8a',{maxWidth:52})]);
export const crate=()=>art(170,110,[RR(6,14,158,92,6,'#c08a4e',line()),R(6,38,158,8,'#8a5a3a'),R(6,76,158,8,'#8a5a3a'),...[[20,0],[52,-6],[96,2],[128,-4]].map(([x,y])=>RR(x,8+y,30,22,3,'#fbf1d8',line(INK,2))),RR(46,48,78,28,4,'#e8563f',line(INK,2)),T('MAIL',85,70,22,'#fff4e6',{maxWidth:70})]);
export const crab=()=>fx([...[-1,1].flatMap(s=>[D(`M${s*14} 6 l${s*16} 10 M${s*16} -2 l${s*20} 2`,{fill:'none',stroke:'#a8321f',strokeWidth:5}),C(s*26,-20,9,'#ee5a3c',line(INK,2))]),E(0,0,24,15,'#ee5a3c',line()),C(-8,-17,5,'#ffffff',line(INK,2)),C(8,-17,5,'#ffffff',line(INK,2)),C(-8,-17,2,INK),C(8,-17,2,INK)]);
export const book=()=>fx([RR(-34,-44,68,88,5,'#e0a52e',line()),R(-34,-44,12,88,'#9c6b14'),T('SURVIVE',6,-14,13,'#2a1a34',{maxWidth:48}),T('PART 1',6,8,12,'#2a1a34',{maxWidth:48}),C(6,27,9,'none',{stroke:'#2a1a34',strokeWidth:3})]);
export const letter=()=>fx([RR(-34,-23,68,46,3,'#fbf1d8',line()),D('M-34 -23 L0 5 L34 -23',{fill:'none',stroke:'#8a7a66',strokeWidth:3}),R(16,8,12,10,'#e8563f')]);
export const forms=()=>fx([...[10,5,0].map(o=>RR(-32+o,-40-o,56,74,3,'#ffffff',line(INK,2))),D('M-22 -26 h34 M-22 -12 h34 M-22 2 h22',{fill:'none',stroke:'#7b8790',strokeWidth:4})]);
export const catalogue=()=>fx([RR(-34,-42,68,84,3,'#7fd3c8',line()),T('HATS',0,-14,20,'#2a1a34'),E(0,14,24,8,'#e8563f',line(INK,2)),E(0,6,13,10,'#e8563f',line(INK,2))]);
export const pot=()=>fx([RR(-30,-16,60,44,12,'#8d99a6',line()),R(-36,-22,72,9,'#aab6c2',line(INK,2))]);
export const shelter=()=>art(360,240,[D('M40 232 L176 20 M320 232 L184 20',{fill:'none',stroke:'#8a5a3a',strokeWidth:14}),...[0,1,2,3].map(i=>D(`M180 22 Q${90-i*16} ${60+i*36} ${44+i*10} ${150+i*24} Q${120} ${90+i*30} 180 ${44+i*30}Z`,{fill:i%2?'#2f8a5a':'#46a86a',...line()})),...[0,1,2,3].map(i=>D(`M180 22 Q${270+i*16} ${60+i*36} ${316-i*10} ${150+i*24} Q${240} ${90+i*30} 180 ${44+i*30}Z`,{fill:i%2?'#46a86a':'#2f8a5a',...line()}))]);
const logs=[D('M-90 8 L70 -34 M90 8 L-70 -34 M-60 14 L10 -66 M60 14 L-10 -66',{fill:'none',stroke:'#7a4c30',strokeWidth:17})];
export const woodpile=()=>fx(logs);
export const fire=()=>fx([E(0,-30,150,130,O(0,-30,150,'#ffb25c77','#ffb25c22','#ffb25c00')),...logs,...[[-30,.9,'#ee5a3c'],[28,1,'#ee5a3c'],[0,1.45,'#ff9a3c'],[-8,.85,'#ffd25c'],[14,.7,'#fff0a0']].map(([x,s,c],i)=>G([D('M0 0 C-34 -6 -30 -46 -4 -78 C-2 -48 30 -48 26 -18 C24 -2 12 0 0 0Z',{fill:c})],{transform:{x,y:-10,scale:s},anim:{type:'flicker',speed:1.1,phase:(i%5)/5}}))]);
export const smoke=()=>fx([...Array.from({length:7},(_,i)=>C(Math.round(Math.sin(i*1.4)*18)+i*7,-i*44,22+i*6,`#f2ece4${['ee','dd','cc','bb','a0','80','60'][i]}`,{anim:{type:'float',speed:.5,amplitude:7,phase:(i%5)/5}}))]);
// The rising sea, drawn over everyone's legs. top: screen y of the surface; anchor the prop at y 704.
export const tide=(top)=>{const h=704-top,pts=`M-700 ${-h} `+[0,1,2,3].map(i=>`Q${-525+i*350} ${-h+(i%2?22:-22)} ${-350+i*350} ${-h}`).join(' ');return fx([D(`${pts} V30 H-700Z`,{fill:'#1a7690b8',anim:{type:'float',speed:.45,amplitude:6}}),D(pts,{fill:'none',stroke:'#d8fbf2',strokeWidth:7,anim:{type:'float',speed:.45,amplitude:6}})]);};
export const rowboat=()=>art(300,250,[D('M150 16 V176',{fill:'none',stroke:'#5f3b28',strokeWidth:9}),P([[146,22],[146,146],[60,146]],'#fff4e6',line()),P([[156,40],[156,146],[224,146]],'#e8563f',line()),D('M24 172 H276 C262 226 220 240 150 240 C82 240 42 224 24 172Z',{fill:'#2f6f8a',...line()}),R(34,184,232,10,'#fbf1d8'),T('THE ODILE',150,222,22,'#fff4e6',{maxWidth:150}),D('M230 176 C228 130 246 118 256 118 C268 118 282 132 280 176Z',{fill:'#2a1a34'}),C(256,104,16,'#2a1a34'),E(256,92,30,7,'#e0a52e',line(INK,2)),D('M270 134 L292 92',{fill:'none',stroke:'#2a1a34',strokeWidth:9})]);
export const rope=()=>fx([...[26,18,10].map(r=>E(0,0,r+8,r,'none',{stroke:'#d8b56a',strokeWidth:6})),D('M28 8 Q52 24 40 46',{fill:'none',stroke:'#d8b56a',strokeWidth:6})]);
