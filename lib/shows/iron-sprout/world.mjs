// IRON SPROUT: a seed-catalogue garden, a girl called Nell and a small iron gardener.
// Nell and Sprout are original vector art (no rig on screen); the grown-ups are rigs.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,line}=draw;
const INK='#3a2a20',L=(w=4,c=INK)=>line(c,w);

export const cast={
  // n and s are drawn as art and always speak "offscreen": their rigs are never staged.
  n:{name:'Nell',emotion:'excited',rig:rig('185_athletic_music_studio')},
  s:{name:'Sprout',emotion:'warm',rig:rig('1526_stocky_lab')},
  g:{name:'Nani',emotion:'warm',rig:rig('0834_slim_workwear')},
  o:{name:'Mrs. Odette',emotion:'warm',rig:rig('1880_stocky_postal')}
};
export const show=defineShow({slug:'iron-sprout',title:'IRON SPROUT',cast,accent:'#f2b134'});
export const poster={synopsis:"Nell wants a sunflower by Saturday. Sprout, a small iron garden robot, knows that seeds do not do Saturdays.",genres:['Kids','Family'],at:7,x:640,tagline:'Good things take their own time.'};

// ---- Nell: about 270 tall, feet at 0,0 ----
const SKIN='#b9764f',HAIR='#2e1d18';
export function nell(mood='happy'){
  const arm=(d,x,y)=>[D(d,{fill:'none',stroke:INK,strokeWidth:23}),D(d,{fill:'none',stroke:'#e8684a',strokeWidth:15}),C(x,y,13,SKIN,L(3))];
  const arms={
    happy:[...arm('M-34 -122 C-58 -108 -66 -88 -66 -72',-66,-70),...arm('M34 -122 C58 -108 66 -88 66 -72',66,-70)],
    wow:[...arm('M-34 -122 C-66 -140 -78 -170 -82 -200',-82,-204),...arm('M34 -122 C66 -140 78 -170 82 -200',82,-204)],
    sad:[...arm('M-34 -122 C-44 -100 -42 -82 -30 -66',-28,-64),...arm('M34 -122 C44 -100 42 -82 30 -66',28,-64)],
    cross:[...arm('M-34 -122 C-70 -116 -70 -84 -40 -74',-36,-74),...arm('M34 -122 C70 -116 70 -84 40 -74',36,-74)],
    think:[...arm('M-34 -122 C-58 -108 -66 -88 -66 -72',-66,-70),...arm('M34 -122 C70 -90 56 -84 26 -130',22,-134)]
  }[mood];
  const eye=x=>mood==='wow'?[C(x,-194,11,'#ffffff',L(3)),C(x,-193,6,INK)]:mood==='sad'?[C(x,-190,6,INK),C(x+2,-192,2,'#ffffff')]:[C(x,-193,7,INK),C(x+2,-196,2.5,'#ffffff')];
  const slant={sad:6,cross:-7}[mood]??0;
  const brows=[D(`M-38 ${-211+slant} L-16 ${-211-slant}`,{fill:'none',stroke:HAIR,strokeWidth:5}),D(`M16 ${-211-slant-(mood==='think'?8:0)} L38 ${-211+slant-(mood==='think'?8:0)}`,{fill:'none',stroke:HAIR,strokeWidth:5})];
  const mouth={happy:D('M-18 -163 C-10 -148 10 -148 18 -163',{fill:'none',...L(5)}),wow:E(0,-158,9,12,'#6d2a2a',L(3)),sad:D('M-14 -153 C-6 -165 6 -165 14 -153',{fill:'none',...L(5)}),cross:D('M-14 -157 L14 -157',{fill:'none',...L(5)}),think:D('M-4 -156 L18 -161',{fill:'none',...L(5)})}[mood];
  return fx([
    E(0,2,60,9,'#3a2a2033'),
    // boots and legs
    R(-30,-58,20,26,SKIN,L(3)),R(10,-58,20,26,SKIN,L(3)),
    RR(-40,-36,34,38,10,'#f2b134',L()),RR(6,-36,34,38,10,'#f2b134',L()),
    // body: shirt and dungarees
    RR(-40,-134,80,62,22,'#e8684a',L()),P([[-40,-92],[40,-92],[46,-50],[8,-50],[0,-64],[-8,-50],[-46,-50]],'#4f7a8c',L()),
    RR(-26,-118,52,36,8,'#4f7a8c',L(3)),C(-18,-112,5,'#f7e9c6',L(2)),C(18,-112,5,'#f7e9c6',L(2)),RR(-12,-104,24,16,4,'#f2b134',L(2)),
    ...arms,
    // hair puffs and head
    C(-68,-232,31,HAIR,L()),C(68,-232,31,HAIR,L()),
    C(0,-188,62,SKIN,L()),
    D('M-62 -196 C-66 -268 66 -268 62 -196 C40 -232 8 -224 -6 -236 C-18 -218 -42 -222 -62 -196Z',{fill:HAIR,...L()}),
    E(-52,-228,9,15,'#e8485a',L(2)),E(52,-228,9,15,'#e8485a',L(2)),
    ...eye(-27),...eye(27),...brows,
    C(-40,-172,9,'#d8604a66'),C(40,-172,9,'#d8604a66'),C(-6,-176,2.5,'#8a5236'),C(6,-176,2.5,'#8a5236'),C(0,-171,2.5,'#8a5236'),
    mouth,
    ...(mood==='sad'?[E(40,-168,5,8,'#a9e1f5',L(2))]:[])
  ]);
}
export const nellTalk=(mood='happy')=>fx([RR(-19,-170,38,26,12,SKIN),E(0,-157,12,mood==='wow'?13:10,'#6d2a2a',{...L(3),anim:{type:'blink',speed:3.2}}),E(0,-157,11,3,'#6d2a2a',L(3))]);

// ---- Sprout: an iron watering-can of a gardener, about 215 tall ----
const IRON='#6f9a8d',DARK='#4c7268',RUST='#b4633c';
export function sprout(mood='happy'){
  const spout=d=>[D(d,{fill:'none',stroke:INK,strokeWidth:22}),D(d,{fill:'none',stroke:DARK,strokeWidth:14})];
  const left={wow:'M-60 -84 C-92 -100 -102 -130 -98 -158',sad:'M-60 -84 C-82 -70 -86 -48 -82 -32',sleep:'M-60 -84 C-82 -70 -86 -48 -82 -32'}[mood]??'M-60 -84 C-88 -78 -100 -96 -102 -114';
  const right={wow:'M60 -84 C92 -100 102 -130 98 -158',sad:'M60 -84 C82 -70 86 -48 82 -32',sleep:'M60 -84 C82 -70 86 -48 82 -32',think:'M60 -84 C96 -60 80 -40 40 -96'}[mood]??'M60 -84 C86 -68 94 -52 92 -42';
  const eye=x=>mood==='sleep'?D(`M${x-14} -148 C${x-6} -138 ${x+6} -138 ${x+14} -148`,{fill:'none',stroke:'#ffe9a4',strokeWidth:5})
    :mood==='sad'?E(x,-145,12,9,'#9fd0e8',L(2)):mood==='wow'?C(x,-148,17,'#fff4b8',L(3)):mood==='think'&&x>0?E(x,-148,14,6,'#ffd45a',L(2)):C(x,-148,14,'#ffd45a',L(3));
  const stalk=mood==='sad'?'M0 -182 C4 -212 30 -214 40 -198':'M0 -182 C-6 -200 8 -212 0 -228';
  const tip=mood==='sad'?[40,-196]:[0,-228];
  return fx([
    E(0,2,78,10,'#3a2a2033'),
    // treads
    RR(-74,-36,148,38,19,'#514238',L()),...[-50,-17,17,50].map(x=>C(x,-17,11,'#b8a58c',L(3))),
    ...spout(left),...spout(right),
    // belly
    D('M-60 -40 C-78 -70 -66 -108 -44 -116 L44 -116 C66 -108 78 -70 60 -40Z',{fill:V(-70,0,70,0,'#8fb8aa',IRON,'#4c7268'),...L()}),
    RR(-28,-98,56,40,8,'#f7e9c6',L(3)),D('M0 -66 V-84 M0 -76 C-14 -78 -18 -90 -16 -90 C-4 -92 0 -84 0 -76 C2 -88 10 -94 17 -92 C16 -80 8 -76 0 -76Z',{fill:'#6fae4e',stroke:'#3f7a34',strokeWidth:4}),
    C(44,-56,9,RUST),C(52,-68,4,RUST),C(-48,-100,5,RUST),...[-52,52].map(x=>C(x,-46,4,'#3a2a20')),
    // head
    RR(-62,-184,124,72,30,V(0,-184,0,-112,'#9cc4b6',IRON),L()),C(-66,-148,11,RUST,L(3)),C(66,-148,11,RUST,L(3)),
    eye(-24),eye(24),
    RR(-20,-129,40,11,5,'#33453f',L(2)),
    // leaf antenna
    D(stalk,{fill:'none',stroke:'#3f7a34',strokeWidth:7}),
    E(tip[0]-15,tip[1],17,9,'#86c452',L(3)),E(tip[0]+15,tip[1]-3,17,9,'#86c452',L(3))
  ]);
}
export const sproutTalk=()=>fx([RR(-22,-131,44,15,6,'#33453f',L(2)),...[-12,0,12].map((x,i)=>RR(x-4,-128,8,9,2,'#ffd45a',{anim:{type:'blink',speed:3,phase:i/3}}))]);

// ---- sets ----
const cloud=(x,y,s=1)=>G([E(0,0,66,26,'#fff8e8'),C(-24,-14,27,'#fff8e8'),C(20,-20,34,'#fff8e8')],{transform:{x,y,scale:s},anim:{type:'float',speed:.05,amplitude:5}});
const bloom=(x,y,c,r=15)=>[D(`M${x} ${y} V${y+56}`,{fill:'none',stroke:'#4f7d3a',strokeWidth:6}),...Array.from({length:6},(_,i)=>C(Math.round(x+Math.cos(i*Math.PI/3)*r),Math.round(y+Math.sin(i*Math.PI/3)*r),Math.round(r*.7),c,L(2))),C(x,y,Math.round(r*.65),'#f2b134',L(2))];
const fence=(y)=>[R(0,y+30,1280,14,'#c9a06c',L(3)),R(0,y+90,1280,14,'#c9a06c',L(3)),...Array.from({length:19},(_,i)=>P([[i*70+8,y+150],[i*70+8,y+14],[i*70+28,y-6],[i*70+48,y+14],[i*70+48,y+150]],'#e6c592',L(3)))];
export function garden({dark=false}={}){return art(1280,720,[
  R(0,0,1280,720,dark?V(0,0,0,500,'#1d2a4a','#44507a'):V(0,0,0,500,'#9fd4d6','#f7e9c6')),
  ...(dark?[C(1080,120,48,'#fff1c4'),C(1100,108,44,'#2a3659'),...Array.from({length:28},(_,i)=>C((i*431)%1260+10,(i*157)%290+14,3,'#fff1c4'))]:[C(1090,120,54,'#f9d36b'),cloud(220,120),cloud(660,90,.8),cloud(900,200,.6)]),
  E(260,520,420,170,'#8fae6a',L()),E(1010,540,480,190,'#7c9c5e',L()),
  ...fence(360),
  R(0,510,1280,210,V(0,510,0,720,'#a9bf6e','#7e9a52')),R(0,508,1280,6,INK),
  // raised bed
  RR(360,540,560,92,14,'#a9653f',L(5)),R(378,548,524,26,'#5d3d2a'),D('M370 596 H910',{fill:'none',stroke:'#8a4f30',strokeWidth:5}),
  ...[['#e8684a',90],['#f7e9c6',170],['#c77ba8',1120],['#e8684a',1200]].flatMap(([c,x],i)=>bloom(x,470+(i%2)*26,c)),
  ...[40,290,960,1250].map(x=>D(`M${x} 690 L${x-12} 660 M${x} 690 L${x} 652 M${x} 690 L${x+14} 662`,{fill:'none',stroke:'#4f7d3a',strokeWidth:5})),
  ...(dark?[R(0,0,1280,720,'#10183a55')]:[]),
  R(0,0,1280,720,O(640,360,860,'#00000000','#00000000','#2a1a1066'))
]);}
export function shed(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#8a6448','#5a3f2e')),...Array.from({length:11},(_,i)=>R(i*122+50,0,6,590,'#3a2a2055')),
  // window
  RR(860,100,260,210,8,'#bfe3df',L(10,'#e6c592')),D('M990 100 V310 M860 205 H1120',{fill:'none',stroke:'#e6c592',strokeWidth:8}),...bloom(920,262,'#e8684a',13),
  P([[860,310],[1120,310],[900,590],[560,590]],'#fff1c41c'),
  // shelf of pots and tools
  R(90,230,430,18,'#c9a06c',L()),...[120,215,310,405].map((x,i)=>P([[x,170+i%2*10],[x+70,170+i%2*10],[x+58,230],[x+12,230]],'#c9683f',L())),
  D('M150 290 V470 M120 290 H180 M250 290 V470 M230 470 C230 510 272 510 272 470Z',{fill:'#8fa0a4',stroke:INK,strokeWidth:8}),
  C(420,360,54,'none',{stroke:'#4f7d3a',strokeWidth:16}),
  // seed drawers
  ...Array.from({length:8},(_,i)=>{const x=580+(i%4)*62,y=130+Math.floor(i/4)*56;return G([RR(x,y,54,46,4,'#c9a06c',L(3)),C(x+27,y+28,5,INK)])}),
  R(0,590,1280,130,'#6b5140'),R(0,586,1280,8,INK),
  R(0,0,1280,720,O(760,330,780,'#ffdf9a14','#00000000','#1a0e0899'))
]);}
export function porch(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,520,'#f4b58a','#f7e9c6')),cloud(1040,110),cloud(300,170,.7),
  // Mrs. Odette's wall and kites
  RR(40,90,500,480,12,'#5f8f8a',L(5)),...Array.from({length:8},(_,i)=>R(52,130+i*56,476,4,'#3f6b67')),
  ...[[160,220,'#e8684a'],[330,190,'#f2b134'],[440,320,'#c77ba8']].flatMap(([x,y,c])=>[P([[x,y-70],[x+48,y],[x,y+80],[x-48,y]],c,L()),D(`M${x} ${y-70} V${y+80} M${x-48} ${y} H${x+48} M${x} ${y+80} C${x+30} ${y+100} ${x-24} ${y+120} ${x+8} ${y+146}`,{fill:'none',...L(3)})]),
  ...fence(390),
  R(0,540,1280,180,'#c99a6b'),R(0,536,1280,8,INK),...Array.from({length:10},(_,i)=>R(i*140+40,544,5,176,'#a87a50')),
  R(0,0,1280,720,O(640,360,860,'#00000000','#00000000','#2a1a1055'))
]);}
export function title(sub){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#9fd4d6','#f7e9c6')),
  E(200,720,520,230,'#8fae6a',L()),E(1100,740,560,250,'#7c9c5e',L()),
  RR(190,120,900,400,60,'#f7e9c6',L(9)),RR(212,142,856,356,46,'none',{stroke:'#e8684a',strokeWidth:6}),
  T('IRON',640,278,118,'#4c7268'),T('SPROUT',640,400,132,'#e8684a',{maxWidth:780}),
  T(sub,640,465,32,'#3a2a20',{maxWidth:780}),
  ...bloom(286,250,'#f2b134',30),...bloom(994,250,'#c77ba8',30),
  G([D('M0 0 C-10 -20 -4 -34 0 -42',{fill:'none',stroke:'#3f7a34',strokeWidth:8}),E(-18,-42,20,11,'#86c452',L(3)),E(18,-46,20,11,'#86c452',L(3))],{transform:{x:640,y:120},anim:{type:'sway',speed:.3,amplitude:7}})
]);}
// Full-frame insert for packets and notes. rows: [text,size,color].
export function card(rows,{paper='#f7e9c6',w=720,h=460,flower=true}={}){let y=290-h/2+(flower?20:30);return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#8a6448','#4a3326')),
  RR(640-w/2,290-h/2,w,h,16,paper,L(7)),RR(640-w/2+18,290-h/2+18,w-36,h-36,8,'none',{stroke:'#c9683f',strokeWidth:4}),
  ...rows.map(([t,size,color='#3a2a20'])=>{y+=size*1.55;return T(t,640,Math.round(y),size,color,{maxWidth:w-80})}),
  R(0,0,1280,720,O(640,330,840,'#00000000','#00000000','#1a0e0899'))
]);}

// ---- props ----
// The sunflower pot: 'soil', 'soaked', 'sprout' or 'two' (leaves).
export function pot(stage='soil'){return fx([
  P([[-52,-76],[52,-76],[38,0],[-38,0]],'#c9683f',L()),RR(-60,-92,120,22,6,'#d97c4e',L()),E(0,-90,48,8,stage==='soaked'?'#5b8fb0':'#5d3d2a',L(2)),
  ...(stage==='soaked'?[D('M-46 -82 C-52 -60 -44 -46 -48 -30 M40 -82 C48 -62 38 -52 44 -34',{fill:'none',stroke:'#8fd0ee',strokeWidth:8})]:[]),
  ...(stage==='sprout'||stage==='two'?[D('M0 -90 C-5 -108 4 -122 0 -136',{fill:'none',stroke:'#3f7a34',strokeWidth:8}),E(-18,-136,20,11,'#86c452',L(3)),E(18,-139,20,11,'#86c452',L(3))]:[]),
  ...(stage==='two'?[E(-14,-112,14,8,'#a4d86a',L(3)),E(14,-116,14,8,'#a4d86a',L(3))]:[])
]);}
export const seed=()=>fx([E(0,-10,11,16,'#3a2a20'),D('M0 -24 V4 M-5 -20 V0 M5 -20 V0',{fill:'none',stroke:'#f7e9c6',strokeWidth:2})]);
export const bolt=()=>fx([RR(-12,-20,24,11,3,'#d8dfe0',L(3)),R(-6,-10,12,18,'#aab4b8',L(3))]);
export const can=()=>fx([RR(-34,-42,62,50,10,'#8fb8c4',L()),D('M28 -26 L66 -52 M-26 -42 C-30 -72 14 -72 14 -42',{fill:'none',stroke:'#4f7a8c',strokeWidth:10}),C(68,-54,9,'#4f7a8c',L(2))]);
export const water=()=>fx([...[0,1,2,3,4].map(i=>E(i*13-6,i*6,5,9,'#8fd0ee',{anim:{type:'snow',speed:1.6,amplitude:46,phase:i/5}}))]);
export const kite=(s=1)=>fx([G([
  D('M0 70 C40 100 -34 130 10 168',{fill:'none',...L(4)}),
  ...Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return C(Math.round(Math.cos(a)*66),Math.round(Math.sin(a)*66),24,'#f2b134',L(3))}),
  C(0,0,62,'#8a5a32',L()),...[[-20,-14],[20,-14]].map(([x,y])=>C(x,y,7,'#f7e9c6')),D('M-26 14 C-12 36 12 36 26 14',{fill:'none',stroke:'#f7e9c6',strokeWidth:7})
],{transform:{x:0,y:-90,scale:s},anim:{type:'sway',speed:.25,amplitude:4}})]);
export const ironShoot=()=>fx([D('M0 0 C-8 -16 8 -30 0 -48',{fill:'none',stroke:'#8fa0a4',strokeWidth:9}),E(-18,-48,19,10,'#c3ced1',L(3)),E(18,-52,19,10,'#c3ced1',L(3)),C(0,-62,8,'#ffd45a',{...L(2),anim:{type:'blink',speed:1}}),E(0,0,30,8,'#5d3d2a',L(2))]);
export const snail=()=>fx([D('M-36 0 C-10 4 22 2 34 -6 C38 -20 30 -30 24 -30',{fill:'none',stroke:'#e0b183',strokeWidth:12}),C(-8,-22,22,'#c9683f',L()),C(-8,-22,11,'none',L(3)),D('M24 -30 L20 -46 M28 -30 L36 -44',{fill:'none',...L(3)}),C(20,-48,4,INK),C(37,-46,4,INK)]);
export const dot=()=>fx([C(0,0,2,'#00000000')]);
// The dug-up seed, lying on a heap of soil with its first root.
export const dugSeed=()=>fx([D('M-40 4 C-30 -18 -10 -12 0 -20 C14 -12 30 -16 40 4Z',{fill:'#5d3d2a',...L(3)}),E(-8,-24,21,13,'#3a2a20'),D('M-26 -24 H8 M-22 -30 H4 M-22 -18 H4',{fill:'none',stroke:'#f7e9c6',strokeWidth:2}),D('M12 -22 C28 -30 34 -8 46 -14 C58 -20 66 -8 62 8',{fill:'none',stroke:INK,strokeWidth:10}),D('M12 -22 C28 -30 34 -8 46 -14 C58 -20 66 -8 62 8',{fill:'none',stroke:'#fff8e8',strokeWidth:6})]);
