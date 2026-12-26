// COLD NOSE: Larch Col rescue hut, one search dog, and a new handler who has read the manual.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

export const cast={
  t:{name:'Tess',emotion:'nervous',rig:rig('169_stocky_workwear')},
  g:{name:'Greta',emotion:'neutral',rig:rig('0426_stocky_cottagecore')},
  a:{name:'Amadou',emotion:'warm',rig:rig('0961_broad_vintage20s')},
  s:{name:'Sefa',emotion:'deadpan',rig:rig('0580_stocky_steampunk')},
  d:{name:'Dawit',emotion:'confident',rig:rig('0646_average_vintage80s')}
};
export const show=defineShow({slug:'mountain-rescue',title:'COLD NOSE',cast,accent:'#ff9b3d'});
export const poster={synopsis:'A surveyor goes looking for a hut that is only on a 1911 map. A rookie handler has to find him in a whiteout, with a search dog who has not read the manual.',genres:['Adventure','Family','Comedy'],at:8,x:430,tagline:'Trust the nose.'};

// ---- scenery ----
const flakes=(n,seed=0,size=5,fall=190)=>Array.from({length:n},(_,i)=>G([C(0,0,size-(i%3),'#ffffffcc')],{transform:{x:(i*211+seed*97)%1280,y:(i*137+seed*53)%520},anim:{type:'snow',speed:.16+(i%5)*.04,amplitude:fall,phase:(i%11)/11}}));
const range=(base,h,fill,cap,shift=0)=>[0,1,2,3,4].flatMap(i=>{const x=i*300-120+shift,top=base-h+((i*67)%90);
  return [P([[x-70,base],[x+170,top],[x+420,base]],fill,line('#2a3a55',3)),P([[x+104,top+(base-top)*.3],[x+170,top],[x+240,top+(base-top)*.28],[x+205,top+(base-top)*.22],[x+175,top+(base-top)*.34],[x+140,top+(base-top)*.23]],cap)];});
const pine=(x,y,s=1)=>G([R(-7,-30,14,30,'#4a3426'),P([[-48,-22],[0,-100],[48,-22]],'#2f5a4a',line()),P([[-38,-68],[0,-140],[38,-68]],'#35685a',line()),P([[-24,-112],[0,-172],[24,-112]],'#3d7867',line()),P([[-10,-150],[0,-172],[10,-150]],'#eef6fb')],{transform:{x,y,scale:s}});
const ground=(y,a='#f2f8fc',b='#b9d0e2')=>[D(`M0 ${y} C220 ${y-34} 420 ${y+26} 640 ${y-6} C880 ${y-40} 1080 ${y+22} 1280 ${y-14} V720 H0Z`,{fill:V(0,y-30,0,720,a,b),...line('#5d7794',3)})];
const sky=(a,b)=>R(0,0,1280,720,V(0,0,0,600,a,b));
const hutBody=(x,y,s=1,lit=true)=>G([RR(-170,-190,340,190,6,'#8a8f98',line()),...[0,1,2,3,4,5,6,7].map(i=>RR(-160+(i%4)*84+(i>3?30:0),-60-(i>3?52:0),66,34,10,'#9aa0aa',line('#5f6670',2))),
  P([[-204,-180],[0,-304],[204,-180]],'#7a3b32',line()),P([[-204,-180],[0,-304],[204,-180],[176,-180],[0,-276],[-176,-180]],'#eef6fb',line()),
  R(84,-290,34,60,'#5f6670',line()),C(101,-312,16,'#dfe8f0aa',{anim:{type:'steam',speed:.3,amplitude:40}}),
  RR(-34,-108,68,108,5,'#4a2f22',line()),...[-118,82].map(px=>RR(px,-142,46,50,4,lit?'#ffd36a':'#2a3355',line())),
  RR(-74,-176,148,34,5,'#f6e7c4',line()),T('LARCH COL',0,-152,22,'#7a3b32')],{transform:{x,y,scale:s}});

export function exterior(){return art(1280,720,[
  sky('#35507e','#f0b7a0'),...range(470,330,'#56719a','#eef6fb'),...range(540,250,'#7b93b6','#f7fbff',150),
  pine(120,570,1.1),pine(230,590,.8),pine(1150,560,1.2),pine(1055,585,.75),...ground(560),hutBody(640,572,1.1),
  D('M640 580 C600 620 700 650 620 720',{fill:'none',stroke:'#9fb8cf',strokeWidth:22}),...flakes(34,1)
]);}
// Inside the hut: timber, stove, map wall, radio shelf, window.
export function hut({late=false}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#a8714a','#714a32')),...Array.from({length:9},(_,i)=>R(0,i*62+20,1280,4,'#4f3222')),
  R(0,600,1280,120,'#5b3f2e'),R(0,596,1280,6,INK),...[0,1,2,3,4,5,6,7].map(i=>R(i*170+40,606,4,114,'#3f2a1e')),
  // window
  RR(512,90,256,200,8,late?'#141f3d':'#8fb3d6',line('#4a2f22',11)),P([[520,282],[600,160],[650,228],[696,176],[760,282]],late?'#31436a':'#eef6fb'),...flakes(9,4,4,70).map((g,i)=>({...g,transform:{x:530+(i*71)%220,y:104+(i*43)%100}})),D('M640 90 V290 M512 190 H768',{fill:'none',stroke:'#4a2f22',strokeWidth:6}),
  // map wall
  RR(70,100,330,230,6,'#efe2bd',line('#4a2f22',8)),...[0,1,2].map(i=>D(`M${110+i*20} ${300-i*20} C${140+i*10} ${150+i*30} ${300-i*10} ${120+i*30} ${360-i*20} ${260-i*16}`,{fill:'none',stroke:'#a98a5a',strokeWidth:3})),D('M90 290 L170 240 L220 260 L300 180 L380 150',{fill:'none',stroke:'#c0392b',strokeWidth:5}),C(300,180,8,'#c0392b',line()),T('LARCH COL',235,130,24,'#4a2f22'),
  // hooks, rope, skis
  R(860,120,190,14,'#4a2f22',line()),C(900,190,42,'none',{stroke:'#d9913a',strokeWidth:13}),C(990,200,46,'none',{stroke:'#3a7f8c',strokeWidth:13}),
  D('M818 596 L832 130 M850 596 L856 140',{fill:'none',stroke:'#c8413a',strokeWidth:11}),
  // stove
  R(1168,0,24,350,'#2b3036',line()),RR(1105,350,150,220,12,'#353b43',line()),RR(1125,385,110,80,8,'#ff9b3d',{...line(),anim:{type:'flicker',speed:.5}}),R(1120,568,18,30,'#2b3036'),R(1222,568,18,30,'#2b3036'),E(1180,410,170,150,O(1180,410,170,'#ffb35a44','#ffb35a10','#ffb35a00')),
  RR(1125,310,84,42,8,'#8fa0aa',line()),C(1166,286,13,'#ffffff88',{anim:{type:'steam',speed:.4,amplitude:34}}),
  R(0,0,1280,720,O(640,330,840,'#00000000','#00000000',late?'#070a18cc':'#1a0c0690'))
]);}
// Valley weather station, where Sefa lives among instruments.
export function station(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#2e5d63','#17343a')),...Array.from({length:12},(_,i)=>R(i*112+20,0,3,600,'#ffffff10')),
  RR(286,90,220,230,12,'#0d2127',line('#c9a45c',8)),...[40,70,95].map(r=>C(396,200,r,'none',{stroke:'#4fd1a5',strokeWidth:2})),E(420,175,46,30,'#9fe8ff66',{anim:{type:'pulse',speed:.2,amplitude:6}}),E(365,225,30,20,'#9fe8ff55'),T('RADAR',396,312,18,'#9fe8ff'),
  RR(776,90,220,230,10,'#efe2bd',line()),T('COL 2,600 m',886,132,26,'#17343a',{maxWidth:200}),T('SNOW  14:00',886,184,24,'#2e5d63'),T('WHITEOUT  15:00',886,230,24,'#a3241d',{maxWidth:200}),T('WIND  RISING',886,276,24,'#2e5d63'),
  ...[800,970].map(x=>G([C(x,400,34,'#f6f2e6',line('#c9a45c',7)),D(`M${x} 400 L${x+18} 382`,{fill:'none',stroke:'#a3241d',strokeWidth:5})])),
  R(0,600,1280,120,'#10262b'),R(0,596,1280,6,INK),R(0,0,1280,720,O(640,330,840,'#00000000','#00000000','#04101490'))
]);}
// The climb: open snow with marker poles.
export function slope({grey=false}={}){return art(1280,720,[
  grey?sky('#9fadbd','#dfe6ee'):sky('#4a78b0','#cfe2f2'),
  ...(grey?range(460,240,'#a7b4c4','#d9e0e8'):range(460,330,'#5f7fa8','#f2f8fc')),
  ...(grey?[pine(1180,520,.8),pine(90,540,.9)]:[pine(120,520,.9),pine(200,545,.65),pine(1190,525,1)]),
  ...ground(500,grey?'#e6ecf2':'#f4f9fd',grey?'#bcc9d6':'#b9d0e2'),
  ...[380,640,900].flatMap((x,i)=>[R(x,430-i*14,9,100,'#4a3426'),P([[x+9,430-i*14],[x+52,444-i*14],[x+9,460-i*14]],'#ff7a2f',line(INK,2))]),
  ...(grey?[R(0,0,1280,720,'#dbe3ec55'),...flakes(46,7,7,200)]:flakes(14,3,4,200))
]);}
// The edge: what looks like ground is a lip of snow over air.
export function cornice({broken=false}={}){return art(1280,720,[
  sky('#8f9db0','#d8e0ea'),...range(720,230,'#8695ac','#c9d3df'),
  R(690,430,590,290,V(690,430,690,720,'#8a9bb400','#56667f')),
  ...(broken?[P([[0,520],[660,510],[700,560],[640,640],[690,720],[0,720]],V(0,500,0,720,'#f4f9fd','#b9d0e2'),line('#5d7794',4)),P([[730,590],[820,570],[850,640],[770,660]],'#e6eef6',line('#5d7794',3)),P([[870,660],[920,650],[935,700],[880,705]],'#e6eef6',line('#5d7794',3))]
    :[D('M0 520 C300 505 560 512 860 500 C930 500 940 548 880 562 C760 570 700 590 690 720 H0Z',{fill:V(0,500,0,720,'#f4f9fd','#b9d0e2'),...line('#5d7794',4)}),D('M668 506 L690 530 L676 552 L698 590',{fill:'none',stroke:'#5d7794',strokeWidth:3})]),
  ...flakes(40,9,7,200)
]);}
// Cutaway of the hollow under a fallen snow bridge.
export function hollow(){return art(1280,720,[
  sky('#8fb3d6','#e3eef7'),...range(300,190,'#7b93b6','#f2f8fc'),
  D('M0 250 C160 232 300 262 420 250 L470 330 C430 480 500 640 640 650 C800 660 880 500 850 320 L900 244 C1040 232 1160 262 1280 242 V720 H0Z',{fill:V(0,240,0,720,'#f4f9fd','#8fb0cc'),...line('#4c6a8a',5)}),
  D('M470 330 C430 480 500 640 640 650 C800 660 880 500 850 320 C760 300 560 300 470 330Z',{fill:V(0,300,0,650,'#6f93b8','#2c466b')}),
  ...[[510,330,70],[580,315,46],[780,318,90],[820,322,52]].map(([x,y,h])=>P([[x-10,y],[x+10,y],[x,y+h]],'#d5efff',line('#6fa8c8',2))),
  D('M60 420 C200 440 300 400 390 430 M930 470 C1040 450 1140 500 1240 470 M80 620 C240 600 320 650 430 630',{fill:'none',stroke:'#a9c4dc',strokeWidth:5}),
  ...flakes(14,2,4,180)
]);}
// Far ridge at night. The lamp is a separate prop.
export function ridge(){return art(1280,720,[
  sky('#070b1e','#27325a'),D(dots(Array.from({length:38},(_,i)=>[(i*433)%1280,(i*277)%300]),3),{fill:'#ffffffbb'}),
  ...range(620,400,'#1b2745','#8ea3c8'),...ground(590,'#57698f','#232f4d'),
  G([P([[-26,0],[-26,-26],[0,-44],[26,-26],[26,0]],'#0e1426',line('#3b4a70',2))],{transform:{x:640,y:322}}),
  ...flakes(18,5,4,200)
]);}
export function title(episode){return art(1280,720,[
  sky('#16294d','#7aa4cc'),...range(720,420,'#35507e','#eef6fb'),...ground(640),
  RR(170,120,940,360,30,'#10203ee8',line('#ff9b3d',10)),
  T('COLD NOSE',646,312,150,'#05060f',{maxWidth:860}),T('COLD NOSE',640,306,150,'#f4f9fd',{maxWidth:860}),R(370,340,540,7,'#ff9b3d'),T(episode.toUpperCase(),640,400,36,'#cfe8ff',{maxWidth:820}),T('LARCH COL MOUNTAIN RESCUE',640,450,26,'#ffb35a'),
  ...flakes(30,6)
]);}
export function card(rows,{paper='#efe2bd'}={}){let y=80;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#7a5034','#3f2a1e')),RR(250,56,780,460,8,paper,line(INK,6)),
  ...[0,1,2].map(i=>D(`M${290+i*30} ${480-i*40} C${380+i*20} ${160+i*60} ${880-i*40} ${120+i*70} ${990-i*30} ${420-i*40}`,{fill:'none',stroke:'#cdb48466',strokeWidth:4})),
  ...rows.map(([t,size,color='#3b2a1c'])=>{y+=size*1.55;return T(t,640,Math.round(y),size,color,{maxWidth:700})})
]);}
export function black(){return art(1280,720,[R(0,0,1280,720,'#000000')]);}

// ---- Juniper ----
const BLK='#2b2a31',TAN='#c9823f',WHT='#f7f3ea';
// Head facing right, centred on 0,0. Muzzle points along +x.
const head=({open=false,shut=false}={})=>[
  C(0,0,46,BLK,line()),
  D('M-2 -44 C8 -20 10 -4 40 6 L40 24 C16 30 2 14 0 -4 C-2 -20 -6 -34 -2 -44Z',{fill:WHT}),
  C(12,14,15,TAN),E(46,18,34,21,WHT,line()),E(76,10,12,10,INK),
  ...(open?[D('M24 34 C34 62 62 58 74 30 Z',{fill:'#7a2f36',...line()}),E(50,46,11,7,'#e88a95')]:[D('M32 32 C46 40 60 36 68 28',{fill:'none',stroke:INK,strokeWidth:3})]),
  ...(shut?[D('M10 -10 C16 -4 24 -4 30 -10',{fill:'none',stroke:'#f7f3ea',strokeWidth:4})]:[C(20,-12,8,'#f7f3ea'),C(22,-12,5,INK),C(24,-14,2,'#ffffff')]),
  C(18,-25,6,TAN)
];
const ear=(x,y,r=0)=>G([D('M0 0 C-30 0 -38 44 -20 66 C-4 70 18 30 14 6Z',{fill:BLK,...line()}),D('M-6 14 C-20 26 -22 44 -16 54 C-8 48 2 30 2 16Z',{fill:'#4a4750'})],{transform:{x,y,rotate:r}});
const leg=(x,y,h,r=0)=>G([RR(-15,0,30,h,13,BLK,line()),RR(-13,h-40,26,30,9,TAN),RR(-16,h-17,38,19,9,WHT,line())],{transform:{x,y,rotate:r}});
const tail=(x,y,r=0,wag=14,speed=.9)=>G([G([D('M6 0 C-40 -4 -70 -40 -62 -82 C-36 -80 -12 -50 16 -14Z',{fill:BLK,...line()}),C(-58,-76,11,WHT)],{anim:{type:'sway',speed,amplitude:wag}})],{transform:{x,y,rotate:r}});
const vest=items=>G(items);
const emblem=(x,y)=>[C(x,y,17,'#f7f3ea',line(INK,2)),P([[x-12,y+7],[x-2,y-9],[x+4,y],[x+7,y-4],[x+13,y+7]],'#3a5f8a')];
const headAt=(x,y,r,o={},earR=0)=>G([...head(o),ear(-16,-30,earR)],{transform:{x,y,rotate:r}});
// Anchored at the paws, bottom centre. 320 x 250.
export function dog(pose='stand'){
  const items={
    stand:()=>[tail(62,135),leg(84,150,96),leg(190,150,96),E(146,140,96,50,BLK,line()),
      D('M196 108 C240 120 240 172 204 188 C184 170 182 130 196 108Z',{fill:WHT,...line()}),
      leg(108,152,96),leg(214,152,96),vest([RR(98,94,94,88,20,'#ff7a2f',line()),R(102,154,86,11,'#f7f3ea'),...emblem(145,126)]),headAt(228,84,-4)],
    sit:()=>[tail(84,226,-55,7,.6),E(108,200,58,46,BLK,line()),RR(84,222,86,24,11,WHT,line()),
      G([E(0,0,52,86,BLK,line())],{transform:{x:158,y:160,rotate:32}}),
      D('M190 112 C226 130 222 186 192 204 C172 180 170 140 190 112Z',{fill:WHT,...line()}),leg(182,160,86),leg(212,156,90),
      vest([P([[140,110],[196,108],[190,188],[122,172]],'#ff7a2f',line()),R(128,162,64,10,'#f7f3ea'),...emblem(160,138)]),headAt(200,82,-4)],
    alert:()=>[tail(62,135,26,22,2.4),leg(84,150,96,8),leg(190,150,96,-6),E(146,142,96,48,BLK,line()),
      D('M196 108 C240 116 244 166 206 188 C184 170 182 130 196 108Z',{fill:WHT,...line()}),
      leg(108,152,96,6),leg(214,152,96,-8),vest([RR(98,96,94,86,20,'#ff7a2f',line()),R(102,154,86,11,'#f7f3ea'),...emblem(145,126)]),headAt(224,80,-34,{open:true},38),
      D('M292 20 L312 4 M298 46 L320 40 M270 8 L280 -12',{fill:'none',stroke:'#ffe27a',strokeWidth:7,anim:{type:'blink',speed:1.4}})],
    run:()=>[tail(66,128,-30,10,2),leg(94,150,92,48),leg(190,146,92,-52),E(146,136,100,44,BLK,line()),
      D('M196 108 C244 118 240 162 204 178 C184 162 182 128 196 108Z',{fill:WHT,...line()}),
      leg(112,152,92,30),leg(214,146,92,-34),vest([RR(98,94,94,80,20,'#ff7a2f',line()),R(102,148,86,11,'#f7f3ea'),...emblem(145,122)]),headAt(238,96,6,{open:true},72),
      ...[0,1,2,3].map(i=>C(40+i*14,232-i*9,9-i,'#ffffff',line('#8fb0cc',2)))],
    dig:()=>[tail(58,108,20,24,2.6),leg(84,128,116,6),leg(110,130,114,-4),G([E(0,0,96,46,BLK,line())],{transform:{x:142,y:140,rotate:24}}),
      G([RR(-42,-40,88,80,20,'#ff7a2f',line()),R(-38,14,80,11,'#f7f3ea'),...emblem(2,-10)],{transform:{x:144,y:138,rotate:24}}),
      leg(206,176,76,-42),headAt(224,176,30,{},20),leg(182,184,70,-58),
      E(288,238,42,20,'#f4f9fd',line('#8fb0cc',2)),...[[250,192],[272,166],[302,180],[292,206],[262,218]].map(([x,y],i)=>G([C(0,0,9,'#ffffff',line('#8fb0cc',2))],{transform:{x,y},anim:{type:'float',speed:1.6,amplitude:12,phase:i/5}}))],
    sleep:()=>[E(150,200,112,46,BLK,line()),vest([RR(96,160,100,60,22,'#ff7a2f',line()),...emblem(146,184)]),tail(56,226,-85,3,.25),RR(170,222,100,24,11,WHT,line()),
      G([G([...head({shut:true}),ear(-16,-30,0)],{anim:{type:'float',speed:.22,amplitude:3}})],{transform:{x:228,y:188,rotate:8}})]
  }[pose];
  return art(320,250,items());
}
export const dogHead=(o={})=>fx([G([G([D('M-34 6 C-52 50 -76 80 -82 130 C-40 156 40 156 66 130 C54 90 34 60 30 26Z',{fill:BLK,...line()}),D('M8 36 C40 70 46 110 30 142 C10 148 -12 140 -18 128 C-18 92 -6 60 8 36Z',{fill:WHT}),D('M-50 52 C-20 74 14 72 38 50 L46 70 C18 96 -26 98 -62 74Z',{fill:'#ff7a2f',...line()}),C(-6,88,11,'#f7f3ea',line(INK,2)),...head(o),ear(-18,-28)],{anim:{type:'float',speed:o.sniff?1.8:.3,amplitude:o.sniff?4:2}})],{transform:{scale:2.4}})]);

// ---- props ----
export const sandwich=()=>fx([P([[-36,20],[36,20],[0,-30]],'#e8b96a',line()),D('M-30 14 C-18 24 -6 8 6 18 C18 26 26 12 31 17',{fill:'none',stroke:'#5fa34a',strokeWidth:8}),R(-30,22,60,9,'#c9823f',line(INK,2))]);
export const glove=()=>fx([RR(-24,-22,46,56,18,'#c8413a',line()),G([RR(-9,-22,18,36,9,'#c8413a',line())],{transform:{x:-26,y:4,rotate:-38}}),R(-22,26,42,16,'#f7f3ea',line())]);
export const lead=()=>fx([C(0,2,19,'none',{stroke:'#d9913a',strokeWidth:8}),C(3,6,11,'none',{stroke:'#d9913a',strokeWidth:6}),RR(-6,18,12,22,4,'#c9d3d8',line(INK,2))]);
export const mapSheet=()=>fx([P([[-38,-30],[-12,-38],[14,-28],[40,-36],[40,28],[14,36],[-12,26],[-38,34]],'#efe2bd',line()),D('M-28 10 C-10 -20 6 16 30 -16',{fill:'none',stroke:'#c0392b',strokeWidth:4}),D('M-12 -36 V26 M14 -28 V34',{fill:'none',stroke:'#a98a5a',strokeWidth:2})]);
export const radio=()=>fx([RR(-19,-30,38,66,7,'#2b3036',line()),R(8,-58,7,30,'#2b3036'),R(-12,-22,24,16,'#9dffb0'),...[0,1,2].map(i=>R(-12,2+i*8,24,3,'#8a939c'))]);
export const soup=()=>fx([E(0,-8,30,9,'#d9713a',line()),D('M-30 -8 C-28 30 28 30 30 -8',{fill:'#3a7f8c',...line()}),C(-6,-24,8,'#ffffff88',{anim:{type:'steam',speed:.45,amplitude:30}}),C(10,-20,6,'#ffffff77',{anim:{type:'steam',speed:.38,amplitude:34,phase:.5}})]);
export const pencil=()=>fx([RR(-5,-34,10,54,3,'#f0c44c',line(INK,2)),P([[-5,20],[5,20],[0,34]],'#c9a06a',line(INK,2))]);
export const lantern=()=>fx([E(0,0,70,70,O(0,0,70,'#ffd36acc','#ffd36a33','#ffd36a00')),C(0,0,7,'#fff6d8')]);
export const crate=()=>art(250,126,[RR(4,6,242,118,6,'#9c6a44',line()),R(4,6,242,20,'#c08a5a',line()),D('M20 34 L230 114 M230 34 L20 114',{fill:'none',stroke:'#6e4530',strokeWidth:12}),RR(78,56,94,34,5,'#f6e7c4',line()),T('JUNIPER',125,81,20,'#4a2f22',{maxWidth:86})]);
export const snowMound=()=>art(360,110,[D('M4 108 C50 20 130 10 180 30 C250 0 320 50 356 108Z',{fill:V(0,0,0,110,'#f7fbff','#c3d6e8'),...line('#5d7794',3)})]);
