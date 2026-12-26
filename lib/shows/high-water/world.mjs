// HIGH WATER: a lighthouse keeper who likes silence, and the enormous neighbour who
// has a few things he would like to say.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line}=draw;

export const cast={
  i:{name:'Ida',emotion:'deadpan',rig:rig('0587_broad_coats')},
  p:{name:'Councillor Pomfrey',emotion:'impatient',rig:rig('0423_plussize_formal')},
  c:{name:'Commodore Crabbe',emotion:'nervous',rig:rig('0586_stocky_tailored')},
  w:{name:'Wendell',emotion:'neutral',rig:rig('0697_average_postal')},
  // Gordon is drawn (see gordon() below). This entry only gives his captions a voice.
  g:{name:'Gordon',emotion:'warm',rig:rig('2288_plussize_alien_cephalopod')}
};
export const show=defineShow({slug:'high-water',title:'HIGH WATER',cast,accent:'#7fd6c2'});
export const poster={synopsis:'A lighthouse keeper who likes silence gets an enormous neighbour who wants to talk about his feelings. The council wants him gone by the regatta.',genres:['Comedy','Sitcom','Fantasy'],at:31,x:690,tagline:'He just wants to talk.'};

// ---- Gordon ----
// 700 x 560, anchored bottom centre. His lowest 170px are meant to sit under water.
const SKIN='#4f9c93',DEEP='#2f6f70',PALE='#a9dcc8';
const eye=(cx,cy,mood,side)=>{
  const shut=mood==='shut'||mood==='still',r=mood==='wide'?70:62;
  if(shut)return [D(`M${cx-56} ${cy} Q${cx} ${cy+(mood==='still'?14:44)} ${cx+56} ${cy}`,{fill:'none',...line(INK,9)})];
  const look=mood==='sad'?14:4,pr=mood==='wide'?40:33;
  const lid=mood==='sad'?D(`M${cx-r-4} ${cy-6-side*22} Q${cx-r} ${cy-r-12} ${cx} ${cy-r-6} Q${cx+r} ${cy-r-12} ${cx+r+4} ${cy-6+side*22}Z`,{fill:SKIN,...line(INK,4)})
    :mood==='flat'?D(`M${cx-r-3} ${cy-12} Q${cx-r+4} ${cy-r-8} ${cx} ${cy-r-6} Q${cx+r-4} ${cy-r-8} ${cx+r+3} ${cy-12}Z`,{fill:SKIN,...line(INK,4)}):null;
  return [C(cx,cy,r,'#f7f4e8',line(INK,5)),C(cx-14,cy+look,pr,O(cx-14,cy+look,pr,'#3b2a14','#14100c')),C(cx-28,cy+look-16,pr*.32,'#ffffff'),C(cx,cy+look+14,pr*.14,'#ffffffcc'),...(lid?[lid]:[]),
    ...(mood==='sad'?[E(cx+side*36,cy+r+18,9,14,'#bfe8ff',{...line('#5f9fc0',2),anim:{type:'float',speed:.5,amplitude:7}})]:[])];
};
const mouth=(mood,talk)=>{
  if(talk)return [G([E(0,0,mood==='sad'?34:48,mood==='sad'?20:28,'#3a1f2b',line(INK,5)),E(0,12,26,9,'#d9707f')],{transform:{x:350,y:352},anim:{type:'pulse',speed:2,amplitude:4}})];
  if(mood==='sad')return [D('M296 366 Q350 330 404 366',{fill:'none',...line(INK,8)})];
  if(mood==='wide')return [E(350,354,24,28,'#3a1f2b',line(INK,5))];
  if(mood==='still'||mood==='flat')return [D('M310 352 H390',{fill:'none',...line(INK,8)})];
  return [D('M284 338 Q350 392 416 338',{fill:'none',...line(INK,8)})];
};
export function gordon(mood='happy',talk=false,{lamp=false}={}){
  const arm=(x,flip,phase)=>G([D('M0 0 C-70 -40 -86 -150 -40 -200 C-6 -236 42 -214 34 -182 C28 -160 2 -166 6 -184 C-30 -168 -34 -100 34 -20Z',{fill:SKIN,...line(INK,5)}),C(-44,-118,9,PALE),C(-46,-152,8,PALE),C(-28,-184,7,PALE),C(-26,-84,9,PALE)],{transform:{x,y:500,scaleX:flip},anim:{type:'sway',speed:.14,amplitude:4,phase}});
  return art(700,560,[
    arm(112,1,0),arm(588,-1,.4),
    D('M110 560 C90 300 150 60 350 56 C550 60 610 300 590 560Z',{fill:V(0,56,0,520,'#6cbcab',SKIN,DEEP),...line(INK,6)}),
    D('M150 250 C90 210 66 250 74 300 C100 284 122 290 140 312Z M550 250 C610 210 634 250 626 300 C600 284 578 290 560 312Z',{fill:'#e59a7a',...line(INK,5)}),
    D('M170 560 C190 420 260 392 350 392 C440 392 510 420 530 560Z',{fill:PALE}),
    D('M230 446 Q350 466 470 446 M214 494 Q350 518 486 494',{fill:'none',stroke:'#7fbfae',strokeWidth:6}),
    C(262,110,15,DEEP),C(300,88,9,DEEP),C(440,116,19,DEEP),C(476,158,8,DEEP),C(200,160,10,DEEP),
    P([[408,70],[418,42],[432,40],[444,72]],'#e8dcc0',line(INK,4)),E(425,42,8,4,'#6b5a48'),
    E(208,322,26,14,'#e59a7a99'),E(492,322,26,14,'#e59a7a99'),
    ...eye(268,228,mood,-1),...eye(432,228,mood,1),...mouth(mood,talk),
    ...(lamp?[RR(312,34,76,28,6,'#26343b',line()),RR(322,2,56,36,10,'#ffe9a4',line()),C(350,20,54,O(350,20,54,'#ffe9a466','#ffe9a400'),{anim:{type:'pulse',speed:.4,amplitude:6}}),R(138,400,424,30,'#e8543f',line()),R(138,430,424,16,'#f4f0e4',line())]:[])
  ]);
}
// The same skin and one eye, pressed up to a round window.
const windowEye=(cx,cy,r,shut)=>[C(cx,cy,r,O(cx-30,cy-40,r*1.4,'#6cbcab',SKIN,DEEP)),C(cx-r*.55,cy-r*.5,12,DEEP),C(cx+r*.62,cy+r*.45,16,DEEP),
  ...(shut?[D(`M${cx-90} ${cy} Q${cx} ${cy+60} ${cx+90} ${cy}`,{fill:'none',...line(INK,10)})]:[C(cx,cy,r*.66,'#f7f4e8',line(INK,6)),C(cx-18,cy+8,r*.38,'#1d160e'),C(cx-44,cy-18,r*.12,'#ffffff')])];

// ---- sets ----
const sky={day:['#8ec9e0','#d9eef0'],dusk:['#7c6f9e','#f0b48c'],night:['#0b1430','#2a3f66'],fog:['#aab7ba','#c9d2d2'],regatta:['#7fc4ea','#e6f4f2']};
const sea={day:['#3f8fa6','#1d5570'],dusk:['#5b6f93','#27365a'],night:['#17325a','#08152c'],fog:['#8a9ca0','#5d7276'],regatta:['#3f9ab2','#1d5a78']};
const lighthouse=(x,y,s,lit)=>G([P([[-46,0],[46,0],[30,-230],[-30,-230]],'#f4f0e4',line()),P([[-41,-60],[41,-60],[37,-118],[-37,-118]],'#c8433a'),P([[-34,-168],[34,-168],[31,-214],[-31,-214]],'#c8433a'),RR(-42,-244,84,16,3,'#26343b'),R(-26,-290,52,46,lit?'#ffe9a4':'#9fc4cf',line()),P([[-34,-290],[34,-290],[0,-322]],'#c8433a',line()),RR(-12,-44,24,44,10,'#4a3a2a')],{transform:{x,y,scaleX:s,scaleY:s}});
const town=(y,fill)=>[D(`M0 ${y} C160 ${y-90} 300 ${y-40} 420 ${y-66} C540 ${y-90} 640 ${y-20} 760 ${y} Z`,{fill}),
  ...[[60,48,'#d9a08c'],[118,62,'#e8d59a'],[182,44,'#a9c7c0'],[238,70,'#f0ead8'],[304,52,'#b9a6c8'],[366,60,'#d9a08c']].flatMap(([x,h,f])=>[R(x,y-h,48,h,f,line(INK,2)),P([[x-5,y-h],[x+53,y-h],[x+24,y-h-24]],'#8a5a4a',line(INK,2)),R(x+17,y-h+14,14,14,'#3b4d57')])];
const bunting=(y,x0=40,n=22)=>[D(`M${x0} ${y} Q${x0+n*27} ${y+56} ${x0+n*54} ${y}`,{fill:'none',...line(INK,2)}),...Array.from({length:n},(_,k)=>{const x=x0+k*54+20,t=(x-x0)/(n*54),yy=y+112*t*(1-t);return P([[x-13,yy],[x+13,yy],[x,yy+30]],['#e8543f','#f0c44c','#4aa3ea','#67b36a'][k%4],line(INK,2))})];
// The harbour from the lighthouse jetty. time: day|dusk|night|fog|regatta.
export function harbour(time='day'){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,460,...sky[time])),
  ...(time==='night'?[D(Array.from({length:40},(_,i)=>`M${(i*433)%1270} ${(i*97)%300}h3v3h-3Z`).join(' '),{fill:'#ffffffcc'}),C(1080,110,44,'#f4f0d8')]:time==='fog'?[]:[C(1090,time==='dusk'?300:110,48,time==='dusk'?'#ffd08a':'#fff3b8'),E(330,110,110,30,'#ffffffaa'),E(400,94,70,28,'#ffffffaa'),E(780,160,90,22,'#ffffff88')]),
  ...town(440,time==='night'?'#1c2b3c':time==='fog'?'#8d9c9a':'#6f9a72'),lighthouse(1190,452,.55,time==='night'),
  R(0,438,1280,282,V(0,438,0,720,...sea[time])),
  D('M40 474 h90 M330 500 h70 M560 466 h120 M900 488 h90 M1100 470 h80 M180 540 h110 M720 530 h80',{fill:'none',stroke:'#ffffff55',strokeWidth:4}),
  ...(time==='regatta'?bunting(40):[])
]);}
// The front of the sea, drawn over whatever is standing in it. Anchored bottom centre.
// A scalloped waterline (only Q curves are allowed).
const waves=y=>`M-60 ${y}`+Array.from({length:9},(_,i)=>`Q${-20+i*160} ${y-32} ${20+i*160} ${y} Q${60+i*160} ${y+22} ${100+i*160} ${y}`).join(' ');
export function swell(time='day'){const [a,b]=sea[time];return art(1280,190,[
  G([D(waves(40)+' V200 H-60Z',{fill:V(0,0,0,190,a,b)}),D(waves(40),{fill:'none',stroke:'#e8f6f4aa',strokeWidth:6})],{anim:{type:'float',speed:.22,amplitude:7}}),
  D('M120 96 h110 M460 120 h90 M760 90 h130 M1040 130 h100',{fill:'none',stroke:'#ffffff44',strokeWidth:5})
]);}
// Ida's jetty, 520 x 150, anchored bottom centre.
export const jetty=()=>art(520,150,[...[40,190,340,470].map(x=>R(x,46,22,104,'#5a4330',line())),P([[0,26],[520,26],[500,86],[0,86]],V(0,26,0,86,'#b58a5c','#8a6640'),line()),D('M0 46 H514 M0 66 H507 M90 26 L84 86 M210 26 L207 86 M330 26 L330 86 M440 26 L444 86',{fill:'none',stroke:'#5a4330',strokeWidth:3}),R(0,86,500,14,'#6e5034',line())]);
export function kitchen({eyeAt=null}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#e6d9bd','#bfa985')),
  D(Array.from({length:12},(_,i)=>`M${i*116+40} 0 V520`).join(' '),{fill:'none',stroke:'#d3c29e',strokeWidth:4}),
  // Round window
  C(920,270,176,'#6e5034',line(INK,5)),C(920,270,150,V(0,120,0,420,'#8ec9e0','#3f8fa6'),line(INK,4)),
  ...(eyeAt?windowEye(920,270,150,eyeAt==='shut'):[E(880,210,60,18,'#ffffffaa'),D('M780 330 Q850 310 920 330 Q990 350 1060 330',{fill:'none',stroke:'#ffffff99',strokeWidth:5})]),
  C(920,270,150,'none',line('#8a6640',12)),...(eyeAt?[]:[D('M920 120 V420 M770 270 H1070',{fill:'none',...line('#8a6640',10)})]),
  // Shelf, clock, sign
  R(80,230,330,16,'#8a6640',line()),...[[100,'#4aa3ea'],[176,'#e8543f'],[252,'#67b36a'],[328,'#f0c44c']].flatMap(([x,f])=>[RR(x,172,58,58,8,f,line()),RR(x+6,160,46,14,4,'#f4f0e4',line())]),
  C(520,170,62,'#f4f0e4',line(INK,5)),D('M520 170 V126 M520 170 L552 186',{fill:'none',...line(INK,6)}),
  RR(110,300,270,90,8,'#f4f0e4',line()),T('QUIET, PLEASE',245,340,30,'#a3241d'),T('(this means you)',245,372,18,'#3b4d57'),
  R(0,520,1280,200,V(0,520,0,720,'#8a6640','#5a4330')),R(0,516,1280,10,INK),
  R(0,0,1280,720,O(640,320,860,'#00000000','#00000000','#2a1a0a70'))
]);}
export const table=()=>art(460,150,[R(40,30,20,120,'#6e5034',line()),R(400,30,20,120,'#6e5034',line()),RR(0,8,460,30,8,'#b58a5c',line())]);
// The lamp room. The lamp sits left, the sea outside the glass.
export function lampRoom(time='night'){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,520,...sky[time])),...(time==='night'?[D(Array.from({length:50},(_,i)=>`M${(i*433)%1270} ${(i*97)%360}h3v3h-3Z`).join(' '),{fill:'#ffffffcc'})]:[]),
  R(0,460,1280,260,V(0,460,0,720,...sea[time]))
]);}
export function lampFrame(){return art(1280,720,[
  ...[24,430,850,1256].map(x=>R(x-9,0,18,600,'#26343b',line())),R(0,0,1280,44,'#26343b',line()),
  R(0,596,1280,124,V(0,596,0,720,'#3b4d57','#1b2229')),R(0,590,1280,14,'#8b9aa3',line()),D('M40 650 h1200',{fill:'none',stroke:'#59686f',strokeWidth:8})
]);}
export const lamp=(lit=false)=>art(220,330,[R(60,220,100,110,'#59686f',line()),RR(30,196,160,30,6,'#26343b',line()),RR(48,44,124,154,40,lit?V(0,44,0,198,'#fffbe0','#ffd769'):'#9fc4cf',line(INK,5)),D('M54 84 H166 M50 120 H170 M54 156 H166',{fill:'none',stroke:'#ffffffaa',strokeWidth:5}),RR(70,16,80,32,10,'#c8433a',line()),C(186,262,26,'none',line('#c08a4e',9)),C(186,236,9,'#c08a4e',line())]);
export const beam=()=>fx([P([[0,0],[1100,-190],[1100,150]],V(0,0,1100,0,'#fff3b8cc','#fff3b800')),C(0,0,110,O(0,0,110,'#fffbe0cc','#fffbe000'))]);
export const glow=()=>fx([C(0,0,190,O(0,0,190,'#d8fff0ee','#7fd6c288','#7fd6c200'),{anim:{type:'pulse',speed:.6,amplitude:20}}),C(-50,0,22,'#f7f4e8'),C(50,0,22,'#f7f4e8'),C(-54,3,10,'#1d160e'),C(46,3,10,'#1d160e')]);
export const fog=(a='b8')=>art(1280,720,[R(0,0,1280,720,'#c9d2d2'+a),...(parseInt(a,16)<64?[[120,150],[1180,120]]:[[200,300],[700,220],[1050,420],[420,500]]).map(([x,y],i)=>E(x,y,300,60,parseInt(a,16)<64?'#e8eeee44':'#e8eeee77',{anim:{type:'float',speed:.1,amplitude:18,phase:i/4}}))]);
export function title(episode){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#0b1430','#2a3f66')),lighthouse(100,560,1.4,true),P([[100,157],[1280,20],[1280,270]],V(100,0,1280,0,'#fff3b866','#fff3b800')),
  E(1010,590,170,200,V(0,390,0,720,'#6cbcab',DEEP),line(INK,6)),C(962,520,34,'#f7f4e8',line()),C(1056,520,34,'#f7f4e8',line()),C(954,524,17,'#1d160e'),C(1048,524,17,'#1d160e'),
  R(0,560,1280,160,'#17325a'),D(waves(560),{fill:'none',stroke:'#e8f6f4aa',strokeWidth:6}),
  T('HIGH WATER',666,306,128,'#02040a',{maxWidth:860}),T('HIGH WATER',660,300,128,'#eaf6fb',{maxWidth:860}),R(380,336,520,6,'#7fd6c2'),T(episode.toUpperCase(),640,388,30,'#a9d8ea',{maxWidth:640})
]);}

// ---- props ----
export const mug=()=>art(50,50,[RR(6,8,30,38,5,'#e8543f',line()),C(38,26,9,'none',line('#e8543f',6)),E(21,10,14,4,'#4a2a18')]);
export const logbook=()=>art(80,100,[RR(4,4,72,92,5,'#2f4a6c',line()),R(12,12,56,76,'#f6f2e6'),D('M20 30 H60 M20 44 H56 M20 58 H60 M20 72 H44',{fill:'none',stroke:'#5b6a72',strokeWidth:3})]);
export const clipboard=()=>art(64,84,[RR(2,8,60,74,5,'#8a6237',line()),R(9,18,46,58,'#f6f2e6'),RR(20,2,24,14,4,'#b9c3c8',line(INK,2)),D('M15 32H48 M15 42H44 M15 52H48 M15 62H36',{fill:'none',stroke:'#5b6a72',strokeWidth:3})]);
export const foghorn=()=>art(190,150,[R(66,90,26,60,'#59686f',line()),P([[20,64],[20,104],[70,96],[70,72]],'#c08a4e',line()),P([[70,72],[176,26],[176,142],[70,96]],V(70,0,176,0,'#c08a4e','#e8b63f'),line()),E(176,84,13,58,'#5a3a1f',line())]);
export const boat=(sail='#e8543f')=>art(150,170,[R(72,14,6,116,'#5a4330'),P([[80,18],[80,112],[144,112]],sail,line()),P([[70,34],[70,112],[24,112]],'#f4f0e4',line()),D('M8 126 H142 L120 158 H32Z',{fill:'#2f4a6c',...line()})]);
export const invisible=()=>fx([C(0,0,2,'#00000000')]);
// Full-frame card for the logbook and bylaws. rows: [text, size, color].
export function card(rows,{bg=['#22313a','#0d161c'],paper='#f6f2e6',w=760,h=380,ruled=true}={}){let y=298-h/2;return art(1280,720,[R(0,0,1280,720,V(0,0,0,720,...bg)),RR(640-w/2,300-h/2,w,h,10,paper,line(INK,6)),...(ruled?[D(Array.from({length:6},(_,i)=>`M${660-w/2} ${170+i*58} H${620+w/2}`).join(' '),{fill:'none',stroke:'#b7cddb',strokeWidth:3})]:[]),...rows.map(([t,size,color='#26343b'])=>{y+=size*1.55;return T(t,640,Math.round(y),size,color,{maxWidth:w-60})})]);}
