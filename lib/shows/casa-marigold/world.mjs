// CASA MARIGOLD: a flower farm, a dead man's envelopes, and a family that cannot take news quietly.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;
// Round discs as one path.
const dots=(at,r)=>{const k=Math.round(r*1.33);return at.map(([x,y])=>`M${x-r} ${y}C${x-r} ${y-k} ${x+r} ${y-k} ${x+r} ${y}C${x+r} ${y+k} ${x-r} ${y+k} ${x-r} ${y}Z`).join(' ');};

export const cast={
  b:{name:'Doña Beatriz',emotion:'confident',rig:rig('0685_plussize_formal')},
  v:{name:'Valentina',emotion:'impatient',rig:rig('0207_petite_workwear')},
  r:{name:'Rafael',emotion:'confident',rig:rig('0652_tall_tailored')},
  i:{name:'Inés',emotion:'shy',rig:rig('0900_slim_outdoor')},
  p:{name:'Notary Paz',emotion:'deadpan',rig:rig('1702_tall_tailored')},
  c:{name:'Chela',emotion:'deadpan',rig:rig('1602_petite_workwear')}
};
export const show=defineShow({slug:'casa-marigold',title:'CASA MARIGOLD',cast,accent:'#ffb000'});
export const poster={synopsis:'A flower grower leaves his marigold farm in three shares. His widow can only account for two children.',genres:['Drama','Telenovela','Family'],at:40,x:640,tagline:'Every family has a third envelope.'};

const GOLD='#ffb000',ORANGE='#f26a0f',ROSE='#a3124f',PLUM='#3a0f33',CREAM='#fbeed3',LEAF='#2f6b3c';
const shade=(a='#1a0616a0')=>R(0,0,1280,720,O(640,320,840,'#00000000','#00000000',a));
// Many blooms in a few paths: [x,y] centres, radius.
const blooms=(at,r)=>{const out=[];for(let i=0;i<at.length;i+=12){const s=at.slice(i,i+12);
  out.push(D(dots(s,r),{fill:ORANGE}),D(dots(s.map(([x,y])=>[x,y-r*.25]),Math.round(r*.68)),{fill:GOLD}),D(dots(s.map(([x,y])=>[x,y-r*.4]),Math.max(2,Math.round(r*.3))),{fill:'#ffd95c'}));}return out;};
const scatter=(n,x0,y0,w,h)=>Array.from({length:n},(_,i)=>[x0+Math.round((i*w/n+(i*137)%37)),y0+(i*89)%h]);
const bloom=(x,y,r)=>[C(x,y,r,ORANGE,line(INK,2)),C(x,y-2,Math.round(r*.7),GOLD),...[0,1,2,3,4].map(k=>C(x+Math.round(r*.42*Math.cos(k*1.26)),y-2+Math.round(r*.42*Math.sin(k*1.26)),Math.round(r*.22),'#ffd95c'))];
const sun=(x,y,r)=>[C(x,y,r*3,O(x,y,r*3,'#fff0b0aa','#ffd37044','#ffd37000')),C(x,y,r,'#fff2bd')];

// The fields. sky: 'dawn' | 'day' | 'dusk'.
export function field(sky='day'){const [a,z,hill]={dawn:['#3a1d5c','#ff9a6b','#4a2450'],day:['#3d7fb8','#ffe3b0','#5d7a55'],dusk:['#2a0f45','#ff6a3d','#3f1740']}[sky];
  return art(1280,720,[
    R(0,0,1280,340,V(0,0,0,340,a,z)),...sun(sky==='day'?1080:960,sky==='day'?100:250,sky==='day'?38:52),
    D('M0 300 C200 220 360 250 520 290 C720 200 920 240 1280 260 V360 H0Z',{fill:hill}),
    // The house on the ridge.
    R(150,222,230,80,CREAM,line()),P([[136,224],[265,170],[394,224]],ROSE,line()),...[0,1,2,3].map(k=>D(`M${168+k*54} 302 V268 C${168+k*54} 246 ${204+k*54} 246 ${204+k*54} 268 V302Z`,{fill:PLUM})),
    R(0,330,1280,390,V(0,330,0,720,'#4f7d3a','#24462c')),
    ...[[352,4,96],[384,6,72],[428,10,54],[488,14,38],[566,19,28]].flatMap(([y,r,n],k)=>blooms(scatter(n,k*7,y-r,1270,r*2),r)),
    shade()
  ]);}
// The front row, drawn in front of people's ankles.
export const frontRow=()=>art(1280,130,[...Array.from({length:26},(_,k)=>D(`M${k*50+20} 130 C${k*50} 80 ${k*50+10} 60 ${k*50+26} 50 C${k*50+40} 75 ${k*50+50} 95 ${k*50+34} 130Z`,{fill:LEAF})),...blooms(scatter(30,10,52,1240,44),25)]);

// The drawing room: arches, the late Don Aurelio, and a great deal of magenta.
export function sala({door=false}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#b01e62','#5c0d38')),
  ...Array.from({length:9},(_,k)=>G([C(k*160+40,70,9,'#ffffff18'),C(k*160+120,150,9,'#ffffff18'),C(k*160+40,230,9,'#ffffff18'),C(k*160+120,310,9,'#ffffff18')])),
  // Arched window onto the fields
  D('M70 440 V190 C70 60 370 60 370 190 V440Z',{fill:V(0,90,0,440,'#ffb36b','#ffe3a4'),...line(CREAM,14)}),R(78,330,284,108,'#3f6b34'),...blooms(scatter(34,88,344,260,84),9),D('M220 96 V440 M74 250 H366',{fill:'none',stroke:CREAM,strokeWidth:7}),
  // Portrait of Don Aurelio
  RR(530,60,190,230,90,'#d9a520',line()),E(625,175,74,94,'#3c5a55'),P([[560,260],[690,260],[668,205],[582,205]],'#f6e7c4'),C(625,160,38,'#b9815a'),E(625,124,66,14,'#8a5a2a',line(INK,2)),RR(598,92,54,32,12,'#8a5a2a',line(INK,2)),D('M598 180 C612 168 620 174 625 178 C630 174 638 168 652 180 C640 194 632 184 625 184 C618 184 610 194 598 180Z',{fill:'#e9e4dc'}),C(612,155,3,INK),C(638,155,3,INK),
  // Door
  D('M900 600 V210 C900 90 1180 90 1180 210 V600Z',{fill:door?V(0,100,0,600,'#ffd98a','#ff8a4a'):'#4a2416',...line(CREAM,14)}),...(door?[...blooms(scatter(16,920,520,240,60),11)]:[D('M1040 115 V600',{fill:'none',stroke:'#2a1209',strokeWidth:6}),C(1018,380,9,GOLD),C(1062,380,9,GOLD)]),
  // Candles on the sideboard
  RR(420,430,420,170,10,'#4a2416',line()),R(410,420,440,22,'#6b3820'),...[450,490,770,810].flatMap((x,k)=>[R(x-7,372-(k%2)*16,14,50+(k%2)*16,CREAM),E(x,362-(k%2)*16,6,11,'#ffd36a',{anim:{type:'flicker',speed:.7,phase:(k%5)/5}})]),
  R(0,600,1280,120,'#7a3a1c'),...Array.from({length:12},(_,k)=>R(k*112,600,4,120,'#5a2812')),R(0,596,1280,7,INK),shade()
]);}
export function veranda(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#5fa3c4','#ffe3b0')),...sun(980,150,34),
  R(0,330,1280,240,'#4f7d3a'),...[[350,6,80],[392,10,56],[446,15,40],[520,20,26]].flatMap(([y,r,n])=>blooms(scatter(n,0,y-r,1260,r*2),r)),
  R(0,0,1280,86,'#f2a65a',line()),
  ...[0,1,2,3].map(k=>D(`M${k*400} 86 H${k*400+80} C${k*400+40} 100 ${k*400} 140 ${k*400} 190Z M${k*400} 86 H${k*400-80} C${k*400-40} 100 ${k*400} 140 ${k*400} 190Z`,{fill:'#f2a65a',...line()})),
  ...[0,1,2,3].flatMap(k=>[R(k*400-26,86,52,480,'#e08a45',line()),R(k*400-38,546,76,30,ROSE,line())]),
  // Hanging pots
  ...[200,600,1000].flatMap(x=>[D(`M${x} 86 V150`,{fill:'none',stroke:INK,strokeWidth:3}),...bloom(x-22,152,17),...bloom(x+22,152,17),...bloom(x,140,19),P([[x-38,160],[x+38,160],[x+24,198],[x-24,198]],'#1f7a78',line())]),
  R(0,572,1280,148,'#a94a2c'),R(0,568,1280,7,INK),...Array.from({length:14},(_,k)=>R(k*96,576,4,144,'#8a3820')),shade()
]);}
// The altar at night: candles, photographs, marigolds.
export function altar(){const candle=(x,y,h,k)=>[R(x-9,y-h,18,h,CREAM,line(INK,2)),E(x,y-h-14,30,30,O(x,y-h-14,30,'#ffd36a99','#ffd36a22','#ffd36a00')),E(x,y-h-12,7,13,'#ffd36a',{anim:{type:'flicker',speed:.6,phase:(k%5)/5}})];
  return art(1280,720,[
    R(0,0,1280,720,V(0,0,0,720,'#1a0a2e','#4a1238')),
    D('M250 600 V250 C250 20 1030 20 1030 250 V600',{fill:'none',stroke:LEAF,strokeWidth:30}),...blooms(Array.from({length:42},(_,k)=>{const t=k/41*Math.PI;return [Math.round(640-390*Math.cos(t)),Math.round(250-172*Math.sin(t))]}),21),...blooms([0,1,2,3,4,5,6,7].flatMap(k=>[[250,290+k*42],[1030,290+k*42]]),19),
    RR(330,450,620,70,8,'#7a1d4a',line()),RR(280,520,720,90,8,'#5c0d38',line()),...Array.from({length:12},(_,k)=>P([[300+k*57,520],[340+k*57,520],[320+k*57,552]],k%2?'#1f7a78':GOLD)),
    RR(570,260,140,180,12,'#d9a520',line()),E(640,350,48,62,'#3c5a55'),C(640,336,26,'#b9815a'),E(640,312,46,10,'#8a5a2a'),R(622,292,36,22,'#8a5a2a'),D('M620 350 C634 340 646 340 660 350 C646 360 634 360 620 350Z',{fill:'#e9e4dc'}),E(640,412,44,24,'#f6e7c4'),
    ...candle(380,450,70,0),...candle(430,450,46,1),...candle(850,450,52,2),...candle(905,450,78,3),...candle(320,600,44,4),...candle(970,600,60,5),
    R(0,610,1280,110,'#241020'),...blooms(scatter(30,20,640,1240,50),10),shade('#05010fb0')
  ]);}
export function title(episode){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,PLUM,ROSE)),...sun(640,360,60),
  ...blooms([...scatter(34,0,20,1270,60),...scatter(34,0,640,1270,60)],36),
  RR(190,180,900,360,180,'#2a0a24f0',line(GOLD,8)),RR(206,196,868,328,164,'none',{stroke:CREAM,strokeWidth:2}),
  T('Casa',640,284,70,CREAM),T('MARIGOLD',644,400,128,'#05010f',{maxWidth:780}),T('MARIGOLD',640,394,128,GOLD,{maxWidth:780}),R(420,424,440,4,CREAM),T(episode,640,480,32,CREAM,{maxWidth:640}),
  ...bloom(640,180,44)
]);}
// Full-frame document insert. rows: [text, size, color].
export function paper(rows,{seal=true,sheet=CREAM,back='#5c0d38'}={}){let y=56;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,back,'#1a0616')),...blooms([[110,120],[1160,90],[190,600],[1110,560],[80,420],[1200,330]],40),
  RR(250,46,780,480,10,sheet,line(INK,6)),RR(268,64,744,444,6,'none',{stroke:'#b98a3a',strokeWidth:3}),
  ...rows.map(([t,size,color='#3a2118'])=>{y+=size*1.55;return T(t,640,Math.round(y),size,color,{maxWidth:690})}),
  ...(seal?[C(960,490,42,'#a3121f',line(INK,3)),...bloom(960,490,22)]:[])
]);}

// Two sevens, side by side, each crossed like a tiny hat.
export function sevens(){const seven=(x,ink)=>[D(`M${x-60} 230 H${x+60} L${x-20} 420`,{fill:'none',stroke:ink,strokeWidth:22}),D(`M${x-32} 326 L${x+62} 318`,{fill:'none',stroke:ink,strokeWidth:14})];
  return art(1280,720,[
    R(0,0,1280,720,V(0,0,0,720,'#5c0d38','#1a0616')),...blooms([[90,110],[1190,100],[110,590],[1180,560]],40),
    RR(210,70,400,440,12,'#f3d9a0',line(INK,6)),RR(670,70,400,440,12,CREAM,line(INK,6)),
    T('SEED PACKET',410,140,34,'#1f7a78'),...seven(410,'#3a2118'),T('"who is 7 today"',410,480,28,'#3a2118'),
    T('SHOPPING LIST',870,140,34,ROSE),...seven(870,'#3a2118'),T('"7 limes. Mint."  - B.',870,480,28,'#3a2118',{maxWidth:360})
  ]);}

// ---- props ----
export const envelope=()=>fx([RR(-44,-30,88,60,5,CREAM,line()),D('M-44 -26 L0 6 L44 -26',{fill:'none',stroke:'#b98a3a',strokeWidth:4}),C(0,6,11,'#a3121f',line(INK,2))]);
export const packet=()=>fx([RR(-27,-36,54,72,5,'#f3d9a0',line()),R(-27,-36,54,14,'#1f7a78'),...bloom(0,4,16),T('SEEDS',0,31,13,'#3a2118')]);
export const bouquet=()=>fx([D('M-6 40 L-20 -10 M0 40 V-20 M6 40 L20 -10',{fill:'none',stroke:LEAF,strokeWidth:7}),P([[-26,-2],[26,-2],[3,52],[-3,52]],CREAM,line()),R(-10,22,20,7,ROSE),...bloom(-26,-14,20),...bloom(24,-16,20),...bloom(0,-32,23)]);
export const armful=()=>fx([...[[-46,-16],[-20,-30],[10,-34],[40,-20],[-30,2],[0,-8],[30,4]].flatMap(([x,y])=>bloom(x,y,19)),P([[-38,8],[38,8],[5,56],[-5,56]],CREAM,line()),R(-15,28,30,7,ROSE)]);
export const petals=()=>fx(Array.from({length:22},(_,k)=>E(Math.round(Math.cos(k*2.4)*(30+k*5)),Math.round(Math.sin(k*2.4)*(24+k*3)),11,6,k%3?ORANGE:GOLD,{anim:{type:'float',speed:.8,amplitude:9,phase:(k%5)/5}})));
export const shears=()=>fx([D('M-6 -4 L20 -40 M6 -4 L-20 -40',{fill:'none',stroke:'#c9d3d8',strokeWidth:9}),C(-12,12,11,'none',{stroke:ROSE,strokeWidth:7}),C(12,12,11,'none',{stroke:ROSE,strokeWidth:7}),C(0,-4,5,INK)]);
export const phone=()=>fx([RR(-15,-30,30,58,7,'#1b2229'),RR(-11,-24,22,42,3,'#7fd8ff')]);
export const fan=()=>fx([...[-60,-36,-12,12,36,60].map((a,k)=>D(`M0 20 L${Math.round(52*Math.sin(a*.01745))} ${Math.round(20-52*Math.cos(a*.01745))}`,{fill:'none',stroke:k%2?ROSE:GOLD,strokeWidth:15})),C(0,20,6,INK)]);
export const crate=n=>art(190,150,[...blooms(scatter(14,22,34,140,30),17),RR(8,56,174,90,6,'#a86c34',line()),R(8,78,174,6,'#6b4a20'),R(8,120,174,6,'#6b4a20'),RR(45,86,100,44,6,CREAM,line(INK,2)),T(n,95,118,28,'#3a2118',{maxWidth:90})]);
