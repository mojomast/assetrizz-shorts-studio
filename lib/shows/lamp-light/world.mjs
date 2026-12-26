// LAMP LIGHT: a late-night talk show broadcast from the lamp room of Gannet Rock lighthouse.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,line,dots}=draw;
const INK='#1b2229',BRASS='#d9a441',AMBER='#ffc857',CORAL='#ff6b57',CREAM='#f7ecd0',TEAL='#0f4c5c';

export const cast={
  a:{name:'Augusta',emotion:'confident',rig:rig('0479_tall_maritime')},
  m:{name:'Moss',emotion:'warm',rig:rig('2315_plussize_beastfolk_frogfolk')},
  p:{name:'Pip',emotion:'neutral',rig:rig('2005_petite_robot_diving_salvage')},
  c:{name:'Cyril',emotion:'shy',rig:rig('2327_slim_beastfolk_owlfolk')},
  n:{name:'Nerida',emotion:'impatient',rig:rig('2139_tall_monster_deep_sea_folk')},
  h:{name:'Capt. Harker',emotion:'shy',rig:rig('1757_broad_maritime')}
};
export const show=defineShow({slug:'lamp-light',title:'LAMP LIGHT',cast,accent:AMBER});
export const poster={synopsis:'A lighthouse keeper hosts a late-night talk show for the lost ships of the night. One of them has been circling for three years, and she has until sunrise to bring it in.',genres:['Comedy','Talk Show','Fantasy'],at:14,x:400,tagline:'To anyone still awake.'};

const shade=(a='#020d14a8')=>R(0,0,1280,720,O(640,330,840,'#00000000','#00000000',a));
const stars=(n,x0,y0,w,h)=>{const at=Array.from({length:n},(_,i)=>[x0+(i*433)%w,y0+(i*277)%h]);
  return G(Array.from({length:Math.ceil(n/20)},(_,i)=>D(dots(at.slice(i*20,i*20+20),3),{fill:'#f7ecd0aa'})));};
const waves=(y0,rows,w=1280,x0=0,color='#7fd1c955')=>Array.from({length:rows},(_,r)=>D(Array.from({length:Math.floor(w/160)},(_,i)=>{const x=x0+i*160+(r%2)*60,y=y0+r*34;return `M${x} ${y} Q${x+30} ${y-12} ${x+60} ${y}`}).join(' '),{fill:'none',stroke:color,strokeWidth:4}));

// The lamp room. The great lens stands between host and guest.
export function lampRoom({air=true,sock=false}={}){
  const win=(x,w)=>[D(`M${x} 480 V150 C${x} 70 ${x+w} 70 ${x+w} 150 V480Z`,{fill:V(0,90,0,480,'#06121f','#14506a'),...line('#0a0f14',12)}),stars(14,x+14,130,w-28,170),R(x+6,372,w-12,102,V(0,372,0,474,'#0f4c5c','#06212b')),...waves(400,3,w-40,x+12),R(x+w/2-4,100,8,378,'#0a0f14'),R(x,262,w,8,'#0a0f14')];
  return art(1280,720,[
    R(0,0,1280,720,V(0,0,0,720,'#2a3d45','#17262d')),
    R(0,0,1280,52,'#0a0f14'),...[0,1,2,3,4,5,6,7].map(i=>C(80+i*160,52,9,BRASS,line(INK,2))),
    ...win(36,280),...win(344,200),...win(736,200),...win(964,280),
    // The lens
    E(640,285,230,260,O(640,285,240,air?'#ffd98a77':'#ffd98a40','#ffd98a18','#ffd98a00')),
    R(572,452,136,50,'#8a6a2c',line()),R(548,498,184,30,BRASS,line()),R(606,528,68,70,'#6b5222',line()),
    E(640,285,92,178,V(548,0,732,0,'#8fd6d0','#fff2c4'),line(INK,5)),
    ...[-132,-96,-60,60,96,132].map(dy=>E(640,285+dy,92*Math.sqrt(1-(dy/178)**2),13,'none',{stroke:'#2d6f73',strokeWidth:5})),
    C(640,285,46,'#fff0b8',{...line(BRASS,8),anim:{type:'pulse',speed:.3,amplitude:2}}),C(640,285,20,'#ffffff'),
    D('M548 285 C560 40 720 40 732 285 C720 530 560 530 548 285',{fill:'none',stroke:BRASS,strokeWidth:9}),R(628,88,24,24,BRASS,line()),
    ...(sock?[D('M690 120 C780 130 800 250 778 330 C770 420 830 440 822 476 C800 520 720 500 718 448 C712 380 668 180 690 120Z',{fill:'#c8473a',...line(INK,5)}),...[190,260,330,400].map(y=>D(`M702 ${y} Q740 ${y+14} 778 ${y}`,{fill:'none',stroke:CREAM,strokeWidth:14})),C(690,120,10,BRASS,line(INK,3))]:[]),
    // Signs and clutter
    RR(140,82,190,62,12,'#10161b',line(BRASS,5)),T(air?'ON AIR':'OFF AIR',235,125,36,air?CORAL:'#5b6a72',{maxWidth:170}),
    C(1104,118,44,CREAM,line(BRASS,8)),D('M1104 118 L1104 88 M1104 118 L1128 128',{fill:'none',stroke:INK,strokeWidth:5}),
    R(0,480,1280,14,BRASS,line()),...Array.from({length:22},(_,i)=>R(i*60+10,494,9,106,'#8a6a2c',line(INK,2))),
    R(0,598,1280,122,'#5b3f2c'),R(0,594,1280,7,INK),...Array.from({length:10},(_,i)=>R(i*140+40,602,4,118,'#3d2a1d')),
    shade(air?'#020d14a8':'#000308e0')
  ]);
}
export function exterior({rival=false}={}){
  const beam=(dir,len,op)=>P([[0,-8],[dir*len,-90],[dir*len,70],[0,10]],V(0,0,dir*len,0,`#ffe9a4${op}`,'#ffe9a400'));
  return art(1280,720,[
    R(0,0,1280,720,V(0,0,0,480,'#050d1c','#1c5a70')),stars(90,0,0,1280,330),C(1120,104,48,CREAM),C(1142,90,44,'#0a1a30'),
    G([beam(1,760,'99'),beam(-1,520,'66')],{transform:{x:400,y:176},anim:{type:'sway',speed:.12,amplitude:2.5}}),
    R(0,450,1280,270,V(0,450,0,720,'#12566a','#041821')),...waves(478,7),
    ...(rival?[P([[1052,452],[1066,372],[1088,372],[1102,452]],'#06121a'),C(1077,362,14,'#ff9d8a',{anim:{type:'blink',speed:1}}),E(1077,362,70,70,O(1077,362,70,'#ff9d8a66','#ff9d8a18','#ff9d8a00'))]:[]),
    P([[140,640],[210,540],[300,500],[520,505],[600,560],[700,640]],'#2b343c',line()),P([[230,640],[300,560],[420,590],[520,640]],'#1b2229'),
    P([[330,510],[362,210],[438,210],[470,510]],CREAM,line()),P([[353,292],[447,292],[453,346],[347,346]],CORAL),P([[341,404],[459,404],[465,458],[335,458]],CORAL),
    R(342,196,116,16,INK),R(362,148,76,50,'#fff0b8',line()),R(384,148,5,50,INK),R(411,148,5,50,INK),P([[350,148],[400,108],[450,148]],CORAL,line()),C(400,104,7,BRASS),
    RR(384,448,32,60,14,'#3d2a1d',line()),
    R(0,640,1280,80,'#041821'),...waves(668,2,1280,40,'#7fd1c933'),shade()
  ]);
}
// Open sea with the circling ship; the ship itself is a prop.
export function sea(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,420,'#050d1c','#1c5a70')),stars(70,0,0,1280,300),C(180,110,40,CREAM),
  R(0,400,1280,320,V(0,400,0,720,'#12566a','#041821')),...waves(430,8),
  P([[1060,402],[1082,250],[1112,250],[1134,402]],'#06121a'),C(1097,238,14,'#fff0b8',{anim:{type:'pulse',speed:.4,amplitude:2}}),E(1097,238,80,80,O(1097,238,80,'#ffe9a466','#ffe9a418','#ffe9a400')),shade()
]);}
// A signal from the ship, with its translation.
export function signal(words,{who='SIGNAL LAMP, TRANSLATED',color=AMBER}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#06121f','#0f4c5c')),stars(60,0,0,1280,300),...waves(560,4),
  C(640,200,76,'#10161b',line(BRASS,10)),C(640,200,54,'#fff6cc',{anim:{type:'blink',speed:1.1}}),R(626,280,28,30,BRASS,line()),
  T(who,640,362,24,'#8fd6d0',{maxWidth:900}),RR(160,390,960,120,18,CREAM,line(INK,6)),T(words,640,472,66,color===AMBER?'#1b2229':color,{maxWidth:900}),shade()
]);}
export function stairs({word}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#b9a98a','#5d5446')),...Array.from({length:8},(_,i)=>R(0,i*92+40,1280,4,'#00000022')),
  ...Array.from({length:9},(_,i)=>G([P([[i*150-40,720-i*62],[i*150+150,720-i*62],[i*150+150,720],[i*150-40,720]],'#4a3a2c',line(INK,3)),R(i*150-40,720-i*62,190,14,'#8a6a2c')])),
  D('M-20 500 L1300 -40',{fill:'none',stroke:BRASS,strokeWidth:16}),
  C(1040,190,86,V(0,104,0,276,'#06121f','#14506a'),line('#3d2a1d',14)),D('M954 190 H1126 M1040 104 V276',{fill:'none',stroke:'#3d2a1d',strokeWidth:8}),shade('#0a0604c0')
]);}
export function title(episode){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#06121f','#0f4c5c')),stars(90,0,0,1280,720),
  G([P([[0,0],[-700,-220],[-700,120]],'#ffe9a433'),P([[0,0],[700,-220],[700,120]],'#ffe9a433')],{transform:{x:640,y:170},anim:{type:'sway',speed:.15,amplitude:4}}),
  C(640,170,62,'#fff0b8',line(BRASS,12)),
  T('LAMP LIGHT',646,396,150,INK,{maxWidth:980}),T('LAMP LIGHT',640,388,150,AMBER,{maxWidth:980}),R(300,424,680,7,CORAL),
  T('WITH AUGUSTA PELL',640,486,40,CREAM,{maxWidth:900}),T(episode.toUpperCase(),640,540,28,'#8fd6d0',{maxWidth:900}),...waves(610,3)
]);}
export function black(){return art(1280,720,[R(0,0,1280,720,'#000000')]);}

// ---- props ----
// The host's desk: an upturned rowing boat.
export const boatDesk=()=>art(440,184,[
  D('M20 30 C30 130 100 180 220 180 C340 180 410 130 420 30Z',{fill:V(0,30,0,180,'#2a8a8c','#0f4c5c'),...line(INK,5)}),
  D('M38 78 C120 98 320 98 402 78 M62 122 C140 142 300 142 378 122',{fill:'none',stroke:'#083640',strokeWidth:5}),
  RR(6,8,428,30,12,'#b98350',line(INK,5)),C(220,108,30,'#f7ecd0',line(CORAL,11)),T('KEEP',220,116,20,INK,{maxWidth:42})
]);
export const mug=()=>art(46,44,[RR(4,8,30,34,6,CREAM,line(INK,3)),D('M34 16 C46 16 46 32 34 32',{fill:'none',stroke:INK,strokeWidth:5}),R(4,20,30,7,CORAL)]);
export const horn=()=>art(96,80,[R(40,48,10,26,BRASS,line(INK,2)),RR(22,68,48,10,4,'#8a6a2c',line(INK,2)),P([[14,30],[58,14],[86,2],[86,60],[58,46],[14,42]],BRASS,line(INK,3)),C(14,36,9,INK)]);
export const concertina=()=>fx([RR(-58,-30,22,60,6,'#7a2f36',line()),RR(36,-30,22,60,6,'#7a2f36',line()),...[0,1,2,3,4,5].map(i=>P([[-36+i*12,-26],[-30+i*12,-20],[-24+i*12,-26],[-24+i*12,26],[-30+i*12,20],[-36+i*12,26]],i%2?CREAM:'#d8c9a4',line(INK,2))),C(-47,-10,4,BRASS),C(-47,8,4,BRASS),C(47,-10,4,BRASS),C(47,8,4,BRASS)]);
export const cueCard=text=>fx([RR(-56,-36,112,72,6,'#fffdf2',line()),T(text,0,10,28,INK,{maxWidth:100})]);
export const bookProp=()=>fx([RR(-34,-46,68,90,5,CORAL,line()),R(-34,-46,11,90,'#a8382a'),T('9,000',6,-14,16,CREAM,{maxWidth:48}),T('BYES',6,8,16,CREAM,{maxWidth:48})]);
export const soup=()=>fx([E(0,-4,38,10,'#e8a24a',line(INK,3)),D('M-38 -4 C-36 34 36 34 38 -4',{fill:CREAM,...line()}),R(-24,10,48,6,CORAL),D('M-10 -18 C-20 -32 0 -34 -8 -48 M12 -18 C2 -32 22 -34 14 -48',{fill:'none',stroke:'#f7ecd0aa',strokeWidth:4})]);
export const crank=()=>fx([C(0,0,30,'none',{stroke:BRASS,strokeWidth:9}),D('M-28 0 H28 M0 -28 V28',{fill:'none',stroke:BRASS,strokeWidth:6}),C(28,0,9,CORAL,line(INK,2))]);
export const ship=()=>art(380,230,[
  D('M12 150 H368 L322 214 H62Z',{fill:'#7a2f36',...line(INK,5)}),R(30,160,320,9,CREAM),RR(110,98,120,54,6,CREAM,line()),...[0,1,2].map(i=>C(136+i*34,124,10,'#ffd36a',line(INK,2))),
  R(262,20,9,132,'#3d2a1d'),P([[271,26],[346,90],[271,98]],'#d8d0bc',line(INK,3)),R(140,62,30,38,CORAL,line(INK,3)),C(266,18,12,'#fff6cc',{anim:{type:'blink',speed:1}})
]);
