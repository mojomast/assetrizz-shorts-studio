// RING OF PLUTO: a half-built station ring, a retired ice-hauling frame, and the trainee who woke it.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

export const cast={
  j:{name:'Juno',emotion:'confident',rig:rig('0513_stocky_fantasy')},
  a:{name:'Anselm',emotion:'deadpan',rig:rig('1240_plussize_vintage80s')},
  c:{name:'Chief Oduya',emotion:'neutral',rig:rig('0605_plussize_western')},
  p:{name:'Pim',emotion:'nervous',rig:rig('0261_average_solarpunk')}
};
export const show=defineShow({slug:'ring-of-pluto',title:'RING OF PLUTO',cast,accent:'#ffb43d'});
export const poster={synopsis:'On the unfinished ring around Pluto, a trainee wakes a sixty-year-old ice hauler hours before it is scrapped, just as a mountain of ice comes loose.',genres:['Animation','Adventure','Science Fiction'],at:227,x:640,tagline:'Do not stop it. Turn it.'};

const Y='#ffb43d',Y2='#d9812a',TEAL='#1d5c66',CORAL='#ff6f61',CYAN='#8ff4ff';
const stars=(n,x0,y0,w,h)=>{const at=Array.from({length:n},(_,i)=>[x0+(i*433+i*i*7)%w,y0+(i*277+i*i*3)%h]);
  return G(Array.from({length:Math.ceil(n/20)},(_,i)=>D(dots(at.slice(i*20,i*20+20),i%3?2:4),{fill:i%3?'#cfe0ffaa':'#ffffff'})));};
const space=()=>R(0,0,1280,720,V(0,0,1280,720,'#090a24','#2b1650'));
const nebula=(x,y,rx,ry,c)=>E(x,y,rx,ry,O(x,y,Math.max(rx,ry),c+'55',c+'1c',c+'00'));
const pluto=(x,y,r)=>G([C(x,y,r*1.14,O(x,y,r*1.14,'#9fc4ff00','#9fc4ff38','#9fc4ff00')),C(x,y,r,O(x-r*.35,y-r*.4,r*1.7,'#fbe6cc','#c99b86','#4c3454'),line(INK,3)),
  E(x+r*.18,y+r*.12,r*.42,r*.3,'#fff3df99'),E(x-r*.45,y+r*.3,r*.28,r*.16,'#8a5a5a88'),C(x-r*.2,y-r*.45,r*.1,'#8a5a5a66'),C(x+r*.5,y-r*.3,r*.07,'#8a5a5a66'),C(x-r*.55,y-r*.1,r*.05,'#8a5a5a66')]);
// The station ring: half an ellipse of plating. front=true draws the near half, over the planet.
const ringHalf=(x,y,rx,ry,front,gap=true)=>{const k=.5523,s=front?1:-1;
  const arc=`M${x-rx} ${y} C${x-rx} ${y+s*ry*k} ${x-rx*k} ${y+s*ry} ${x} ${y+s*ry} C${x+rx*k} ${y+s*ry} ${x+rx} ${y+s*ry*k} ${x+rx} ${y}`;
  const lamps=Array.from({length:17},(_,i)=>{const t=Math.PI*(i+.5)/17;return [Math.round(x-rx*Math.cos(t)),Math.round(y+s*ry*Math.sin(t))]}).filter(([px])=>!(gap&&front&&px>x+rx*.35&&px<x+rx*.7));
  return G([D(arc,{fill:'none',stroke:INK,strokeWidth:26}),D(arc,{fill:'none',stroke:'#7d93b8',strokeWidth:18}),D(arc,{fill:'none',stroke:'#c9d8f2',strokeWidth:5}),D(dots(lamps,5),{fill:'#ffd36a'}),
    ...(gap&&front?[P([[x+rx*.38,y+ry*.55],[x+rx*.7,y+ry*.35],[x+rx*.74,y+ry*1.3],[x+rx*.4,y+ry*1.4]],'#160f37'),D(`M${x+rx*.38} ${y+ry*.92} L${x+rx*.7} ${y+ry*.72}`,{fill:'none',stroke:CORAL,strokeWidth:6})]:[])]);};

// MARIGOLD, frame two. Origin at her feet; about 500 tall at scale 1.
export function frameParts({eye=true,pose='stand'}={}){
  const out=line(INK,4),glow=eye?CYAN:'#2a3550';
  const arm=s=>{const sx=s*118;
    const pts={stand:[[sx,-340],[s*168,-260],[s*160,-168]],reach:[[sx,-340],[s*196,-396],[s*176,-488]],hug:[[sx,-340],[s*190,-300],[s*96,-250]]}[pose];
    const [a,b,c]=pts;
    return [D(`M${a[0]} ${a[1]} L${b[0]} ${b[1]} L${c[0]} ${c[1]}`,{fill:'none',stroke:INK,strokeWidth:46}),D(`M${a[0]} ${a[1]} L${b[0]} ${b[1]} L${c[0]} ${c[1]}`,{fill:'none',stroke:'#6f7f9f',strokeWidth:36}),
      C(b[0],b[1],27,Y2,out),RR(c[0]-40,c[1]-34,80,66,22,Y,out),P([[c[0]-36,c[1]+20],[c[0]-46,c[1]+70],[c[0]-12,c[1]+34]],'#d8e0ee',out),P([[c[0]+36,c[1]+20],[c[0]+46,c[1]+70],[c[0]+12,c[1]+34]],'#d8e0ee',out)];};
  return [
    ...[-1,1].flatMap(s=>[RR(s*66-30,-176,60,120,20,'#6f7f9f',out),RR(s*70-42,-112,84,96,24,Y,out),RR(s*76-58,-34,116,36,16,Y2,out),C(s*66,-120,18,'#d8e0ee',out)]),
    RR(-78,-200,156,50,18,'#4a5674',out),
    RR(-112,-372,224,184,58,V(0,-372,0,-188,Y,Y2),out),RR(-66,-330,132,104,26,'#2b3452',out),C(0,-278,30,eye?CORAL:'#4a3550',out),C(0,-278,13,eye?'#ffd9a0':'#2a2238'),
    T('2',-84,-340,40,INK),R(46,-362,42,12,CORAL),R(46,-344,42,12,'#fff3df'),P([[-104,-224],[-70,-236],[-64,-206],[-96,-198]],'#8fa3c4',line(INK,2)),
    ...arm(-1),...arm(1),C(-124,-348,44,Y,out),C(124,-348,44,Y,out),C(-124,-348,14,'#d8e0ee',out),C(124,-348,14,'#d8e0ee',out),
    RR(-28,-396,56,30,8,'#4a5674',out),RR(-68,-478,136,92,42,Y,out),RR(-50,-456,100,38,19,'#1b2238',out),
    ...(eye?[E(0,-437,74,38,O(0,-437,74,'#8ff4ff66','#8ff4ff22','#8ff4ff00'))]:[]),RR(-36,-445,72,16,8,glow),
    D('M50 -470 L76 -522',{fill:'none',stroke:INK,strokeWidth:9}),C(76,-524,10,CORAL,out)
  ];
}
export const marigold=(o={})=>art(500,620,[G(frameParts(o),{transform:{x:250,y:600}})]);
const jets=(x,y,s=1)=>G([...[-70,70].map(dx=>P([[dx-24,0],[dx+24,0],[dx,110]],V(0,0,0,110,'#fff6c8','#ff8a3d','#ff6f6100'))),...[-70,70].map(dx=>P([[dx-10,0],[dx+10,0],[dx,60]],'#ffffffcc'))],{transform:{x,y,scale:s}});
export const flame=()=>art(220,120,[G([jets(0,0)],{transform:{x:110,y:4},anim:{type:'flicker',speed:.8}})]);

export function berg(){return art(420,360,[
  P([[60,90],[170,16],[300,44],[396,140],[370,264],[262,342],[120,322],[28,226]],V(40,20,380,340,'#e8fbff','#8cc4e0','#4a6aa8'),line(INK,5)),
  P([[170,16],[214,140],[60,90]],'#ffffff99'),P([[214,140],[396,140],[300,44]],'#b9e2f599'),P([[214,140],[262,342],[120,322]],'#5f8fc4aa'),
  D('M214 140 L396 140 M214 140 L170 16 M214 140 L120 322 M214 140 L262 342 M214 140 L60 90',{fill:'none',stroke:'#ffffffaa',strokeWidth:4}),
  C(120,200,22,'#4a6aa866'),C(300,230,30,'#4a6aa855')]);}
export const tether=(x2,y2)=>fx([D(`M0 0 L${x2} ${y2}`,{fill:'none',stroke:INK,strokeWidth:12}),D(`M0 0 L${x2} ${y2}`,{fill:'none',stroke:'#ffe27a',strokeWidth:6}),C(x2,y2,16,CORAL,line(INK,3))]);

// ---- sets ----
export function orbit({ring=true,gap=true}={}){return art(1280,720,[
  space(),nebula(240,160,420,230,'#b04a9a'),nebula(1080,560,460,260,'#2f8fb0'),stars(120,0,0,1280,720),
  ...(ring?[ringHalf(660,350,500,120,false,gap),pluto(660,350,210),ringHalf(660,350,500,120,true,gap)]:[pluto(1040,600,260)]),
  C(150,110,9,'#fff6c8'),E(150,110,90,4,'#fff6c8aa'),E(150,110,4,60,'#fff6c8aa')
]);}
export function title(episode){return art(1280,720,[
  space(),nebula(640,360,640,340,'#b04a9a'),stars(110,0,0,1280,720),ringHalf(640,330,560,210,false,false),pluto(640,300,150),ringHalf(640,330,560,210,true,false),
  T('RING OF PLUTO',646,520,120,INK,{maxWidth:1000}),T('RING OF PLUTO',640,512,120,Y,{maxWidth:1000}),R(340,540,600,6,CORAL),T(episode.toUpperCase(),640,594,34,'#fff3df',{maxWidth:900})
]);}
const window_=(x,y,w,h,items=[])=>[RR(x-14,y-14,w+28,h+28,30,'#8fb8b0',line()),RR(x,y,w,h,20,V(0,y,0,y+h,'#0d0f30','#33205a'),line()),...items];
// The maintenance bay. Marigold stands at the back, between whoever is talking.
export function bay({eye=false,frame=true,label=true}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,TEAL,'#0f2f3a')),...Array.from({length:9},(_,i)=>R(i*160,0,10,600,'#ffffff10')),
  ...window_(60,110,240,180,[stars(20,72,120,210,160),pluto(230,240,40)]),
  ...window_(980,110,240,180,[stars(20,992,120,210,160),D('M984 250 Q1100 200 1216 230',{fill:'none',stroke:'#c9d8f2',strokeWidth:12})]),
  RR(430,60,420,540,200,'#0b2630',line()),
  ...(frame?[G(frameParts({eye}),{transform:{x:640,y:606}})]:label?[T('BAY 9',640,330,70,'#8fb8b0')]:[]),
  R(400,30,40,570,'#4a5674',line()),R(840,30,40,570,'#4a5674',line()),...[0,1,2,3].flatMap(i=>[R(400,120+i*130,40,14,Y),R(840,120+i*130,40,14,Y)]),
  R(0,600,1280,120,'#33405e'),R(0,596,1280,8,INK),...Array.from({length:22},(_,i)=>P([[i*64,610],[i*64+30,610],[i*64+6,640],[i*64-24,640]],Y)),
  R(0,0,1280,720,O(640,320,860,'#00000000','#00000000','#04101899'))
]);}
export function ops({alarm=false}={}){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#3d2f63','#1d1838')),
  ...window_(250,90,780,300,[stars(50,270,100,740,270),pluto(640,330,56),D('M252 330 C420 420 860 420 1028 330',{fill:'none',stroke:'#c9d8f2',strokeWidth:14})]),
  D('M510 90 V390 M770 90 V390',{fill:'none',stroke:'#8fb8b0',strokeWidth:12}),
  RR(40,140,160,210,14,'#123a44',line()),...[0,1,2,3,4].map(i=>R(58,164+i*36,60+((i*47)%70),14,CYAN+'aa')),
  RR(1080,140,160,210,14,'#123a44',line()),C(1160,245,62,'none',{stroke:CYAN,strokeWidth:5}),C(1160,245,28,'none',{stroke:CYAN,strokeWidth:3}),C(1186,222,9,alarm?CORAL:CYAN,{anim:{type:'pulse',speed:.6,amplitude:2}}),
  ...(alarm?[RR(530,32,220,44,10,CORAL,line()),T('DRIFT ALERT',640,64,28,INK),R(0,0,1280,720,'#ff6f6118')]:[]),
  R(0,600,1280,120,'#2a2448'),R(0,596,1280,8,INK)
]);}
export function cockpit({lit=true,danger=false}={}){return art(1280,720,[
  R(0,0,1280,720,'#1b2238'),
  P([[150,40],[1130,40],[1220,470],[60,470]],V(0,40,0,470,'#0d0f30','#3a2468'),line(INK,8)),stars(60,190,60,900,390),
  D('M390 40 L330 470 M890 40 L950 470',{fill:'none',stroke:'#4a5674',strokeWidth:18}),
  ...(danger?[P([[470,60],[660,44],[870,120],[900,270],[760,350],[520,330],[420,200]],V(420,50,900,350,'#e8fbff','#8cc4e0','#4a6aa8'),line(INK,5)),D('M640 180 L470 60 M640 180 L870 120 M640 180 L760 350 M640 180 L420 200',{fill:'none',stroke:'#ffffffaa',strokeWidth:4})]:[]),
  P([[0,0],[150,40],[60,470],[0,720]],'#33405e',line()),P([[1280,0],[1130,40],[1220,470],[1280,720]],'#33405e',line()),
  ...[0,1,2,3,4,5].flatMap(i=>[C(52,150+i*56,9,lit?(i%2?CYAN:Y):'#2a3550',line(INK,2)),C(1228,150+i*56,9,lit?(i%2?Y:CORAL):'#2a3550',line(INK,2))]),
  R(0,470,1280,250,'#2b3452'),
  ...(lit?[]:[R(0,0,1280,720,'#04061488')])
]);}
export const console_=({lit=true}={})=>art(900,150,[P([[60,10],[840,10],[896,146],[4,146]],V(0,10,0,146,'#6f7f9f','#33405e'),line(INK,5)),RR(360,30,180,70,12,'#123a44',line()),
  D('M376 66 H420 L436 44 L456 88 L470 66 H524',{fill:'none',stroke:lit?CYAN:'#2a5560',strokeWidth:5}),...[120,180,240,660,720,780].map((x,i)=>C(x,62,17,lit?[Y,CYAN,CORAL][i%3]:'#2a3550',line()))]);
// Speed lines behind a face: the big decision.
export function burst(c1='#ff8a5c',c2='#3a1f66'){return art(1280,720,[
  R(0,0,1280,720,O(640,300,760,'#fff3df',c1,c2)),
  ...Array.from({length:40},(_,i)=>{const t=i/40*Math.PI*2,w=.018+(i%3)*.012,r0=300+(i*53)%140,pt=(a,r)=>[Math.round(640+Math.cos(a)*r),Math.round(300+Math.sin(a)*r*.75)];return P([pt(t,r0),pt(t-w,1200),pt(t+w,1200)],i%2?'#ffffffcc':'#1b223877')})
]);}
export function streaks(){return art(1280,720,[space(),stars(40,0,0,1280,720),
  ...Array.from({length:46},(_,i)=>RR((i*397)%1180,(i*157+i*i*11)%700,90+(i*71)%240,3+(i%3)*2,3,['#ffffff88','#8ff4ff88','#ffb43d77'][i%3])),pluto(1150,690,190)]);}
export const cardHalf=()=>fx([P([[-30,-36],[22,-36],[6,-18],[20,0],[4,18],[14,36],[-30,36]],'#d9f6f4',line()),D('M-20 -20 H4 M-20 -4 H2 M-20 12 H-2',{fill:'none',stroke:'#c2382c',strokeWidth:5})]);
// A corner for talking to the camera.
export function locker(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#b9674f','#6e3a3f')),
  ...[0,1,2,3,4,5,6,7].map(i=>G([RR(i*165+6,80,150,540,12,'#8c4a48',line()),R(i*165+46,130,70,8,INK),R(i*165+46,152,70,8,INK),C(i*165+132,380,9,Y,line(INK,2))])),
  R(0,620,1280,100,'#3a2440'),R(0,0,1280,720,O(640,320,860,'#00000000','#00000000','#10061a99'))
]);}
export function card(rows,{paper='#d9f6f4',w=780,h=440}={}){let y=(720-h)/2-70;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#123a44','#0a1c26')),RR(640-w/2-24,290-h/2-24,w+48,h+48,30,'#4a5674',line(INK,6)),RR(640-w/2,290-h/2,w,h,16,paper,line(INK,4)),
  ...Array.from({length:12},(_,i)=>R(640-w/2+8,290-h/2+20+i*34,w-16,2,'#1d5c6618')),
  ...rows.map(([t,size,color='#123a44'])=>{y+=size*1.5;return T(t,640,Math.round(y),size,color,{maxWidth:w-60})})
]);}
