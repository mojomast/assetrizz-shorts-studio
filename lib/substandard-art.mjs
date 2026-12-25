// Original vector sets and props for SUB-STANDARD. Everything here is plain
// declarative artwork: no images, brands or outside references.
const R=(x,y,w,h,fill,o={})=>({kind:'rect',x,y,w,h,fill,...o});
const RR=(x,y,w,h,rx,fill,o={})=>({kind:'roundRect',x,y,w,h,rx,fill,...o});
const C=(cx,cy,r,fill,o={})=>({kind:'circle',cx,cy,r,fill,...o});
const E=(cx,cy,rx,ry,fill,o={})=>({kind:'ellipse',cx,cy,rx,ry,fill,...o});
const P=(points,fill,o={})=>({kind:'polygon',points,fill,...o});
const D=(d,o={})=>({kind:'path',d,...o});
const T=(text,x,y,size,fill,o={})=>({kind:'text',text,x,y,size,fill,align:'center',...o});
const G=(items,o={})=>({kind:'group',items,...o});
const V=(x1,y1,x2,y2,...stops)=>({type:'linear',x1,y1,x2,y2,stops:stops.map((color,i)=>({at:i/(stops.length-1),color}))});
const O=(cx,cy,r,...stops)=>({type:'radial',cx,cy,r,stops:stops.map((color,i)=>({at:i/(stops.length-1),color}))});
const INK='#1b2229';
const line=(stroke=INK,strokeWidth=3)=>({stroke,strokeWidth});
// Vector documents allow 48 colours. Merge the closest pairs until it fits.
function thrift(items,limit=48){
  const text=JSON.stringify(items),re=/#[0-9a-f]{8}\b|#[0-9a-f]{6}\b/g,use=new Map();
  for(const c of text.match(re)??[])use.set(c,(use.get(c)??0)+1);
  const map=new Map([...use.keys()].map(c=>[c,c])),rgb=c=>[1,3,5,7].map(i=>i<c.length?parseInt(c.slice(i,i+2),16):255);
  while(new Set(map.values()).size>limit){
    const live=[...new Set(map.values())];let best=[Infinity];
    for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){
      const a=rgb(live[i]),b=rgb(live[j]),d=a.reduce((s,v,k)=>s+(v-b[k])**2*(k===3?6:1),0);
      if(d<best[0])best=[d,live[i],live[j]];
    }
    const [,a,b]=best,[keep,drop]=(use.get(a)??0)>=(use.get(b)??0)?[a,b]:[b,a];
    for(const [k,v] of map)if(v===drop)map.set(k,keep);
  }
  return JSON.parse(text.replace(re,c=>map.get(c)));
}
export const art=(width,height,items)=>({version:1,width,height,items:thrift(items)});
// Free-form effect: coordinates are relative to the prop position, and the tiny
// nominal box keeps the renderer's contact shadow out of sight.
export const fx=items=>art(16,16,[G(items,{transform:{x:8,y:16}})]);
const dots=(points,s=5)=>points.map(([x,y])=>`M${x} ${y}h${s}v${s}h${-s}Z`).join(' ');
const row=(x,y,n,step,s)=>Array.from({length:n},(_,i)=>[x+i*step,y]);

export function closet(){
  return art(1280,720,[
    R(0,0,1280,720,V(0,0,0,720,'#4d5f5c','#3b4b4a','#263232')),
    ...[160,372,590,808,1030].map(x=>R(x,0,5,720,'#2b393b')),
    D(dots([160,372,590,808,1030].flatMap(x=>[70,190,310,430,550].map(y=>[x-9,y]))),{fill:'#7e908c'}),
    // Damp
    D('M600 0 C590 90 650 150 632 260 C620 330 700 350 690 240 C684 160 740 90 720 0 Z',{fill:'#24333566'}),
    D('M1010 0 C1000 60 1060 100 1040 190 C1090 220 1110 120 1100 0 Z',{fill:'#24333566'}),
    // Pipes
    R(0,52,1280,24,V(0,52,0,76,'#c08a4e','#8d5c30','#5c3a1f'),line()),
    R(0,92,1280,13,'#7c8b90',line()),
    ...[230,690,1130].map(x=>RR(x,45,30,38,5,'#a26f3c',line())),
    R(1180,76,24,644,V(1180,0,1204,0,'#c08a4e','#6b4425'),line()),
    G([D('M0 0 C-7 11 -8 17 0 21 C8 17 7 11 0 0Z',{fill:'#a9dce6'})],{transform:{x:704,y:84},anim:{type:'snow',speed:.55,amplitude:200}}),
    // Bulb
    G([R(-2,0,4,92,INK),C(0,118,150,O(0,118,150,'#ffe9a866','#ffe9a800')),RR(-11,86,22,17,3,'#50585c',line()),C(0,117,19,O(0,117,19,'#fffbe0','#ffd769'),line('#7a5a22',2))],{transform:{x:760,y:70},anim:{type:'sway',speed:.22,amplitude:3}}),
    // Left shelves
    ...[258,410].flatMap(y=>[R(0,y,336,14,'#8a6a45',line()),R(20,y+14,10,28,'#5c452c'),R(300,y+14,10,28,'#5c452c')]),
    RR(22,184,46,74,7,'#3f8fc4',line()),R(34,170,22,16,'#e2e8ea',line()),RR(27,208,36,28,3,'#f3f0e2'),T('SOAP',45,227,11,'#22506e'),
    RR(80,196,42,62,7,'#e07a3c',line()),R(91,184,20,14,'#f1eee4',line()),
    ...[150,196,242].map(x=>RR(x,214,42,44,6,'#ece8dc',line())),...[150,196,242].map(x=>E(x+21,220,16,6,'#b9b3a4',line(INK,2))),
    RR(173,172,42,44,6,'#f4f0e4',line()),E(194,178,16,6,'#b9b3a4',line(INK,2)),
    RR(20,340,96,70,4,'#b08a58',line()),R(20,368,96,8,'#8d6c42'),T('SPARE',68,360,14,'#4b3417'),T('MOPS',68,398,14,'#4b3417'),
    RR(134,352,44,58,8,'#5d9e63',line()),RR(190,344,36,66,8,'#c9b23b',line()),RR(238,366,70,44,5,'#8b98a0',line()),
    // Mops and brooms
    D('M352 720 L372 170',{fill:'none',stroke:'#c49a5e',strokeWidth:12}),D('M340 180 C348 130 398 130 402 182 C396 226 350 226 340 180Z',{fill:'#d9d5c4',...line()}),
    // Notice
    G([R(-88,-50,176,100,'#f0e6c8',line()),R(-88,-50,176,24,'#b4483a'),T('BROOM CLOSET',0,-32,15,'#fff6e4'),T('Max. occupancy: 1',0,0,16,'#2b2a26'),T('(one)',0,24,16,'#2b2a26')],{transform:{x:906,y:196,rotate:-3}}),
    // Overalls on a hook, buckets and a crowded corner
    R(748,232,60,9,'#5c452c',line(INK,2)),D('M762 240 C752 262 742 300 746 430 L772 436 L778 340 L786 436 L812 430 C816 300 806 262 796 240 Z',{fill:'#56708a',...line()}),
    R(990,150,290,13,'#8a6a45',line()),RR(1140,96,70,54,5,'#b08a58',line()),T('GREASE',1175,120,13,'#4b3417'),T('TRAP PARTS',1175,137,10,'#4b3417'),RR(1216,84,40,66,6,'#c9b23b',line()),
    D('M0 720 V470 C70 452 140 470 168 520 L176 720 Z',{fill:'#8b98a0',...line()}),E(80,486,78,20,'#aebac0',line()),D('M30 500 L16 300 M60 500 L70 268 M96 500 L122 300',{fill:'none',stroke:'#c49a5e',strokeWidth:9}),
    // Right hand cage and hose
    C(1086,268,54,'none',{stroke:'#b6493a',strokeWidth:17}),C(1086,268,54,'none',{stroke:'#d8705c',strokeWidth:5}),C(1086,268,18,'#5f6c70',line()),
    RR(1024,400,148,200,8,'#5b6d74',line()),...[430,460,490,520,550].map(y=>R(1040,y,116,8,'#3a494f')),
    R(0,0,1280,720,O(690,330,760,'#ffdf9a14','#0c141a00','#0a1218c0'))
  ]);
}

function tube(x,y,r,n,{number='#f0e3ba'}={}){
  const bolts=Array.from({length:12},(_,i)=>[x+Math.cos(i*Math.PI/6)*(r-8)-3,y+Math.sin(i*Math.PI/6)*(r-8)-3].map(v=>Math.round(v)));
  return [C(x,y,r+7,'#26323a'),C(x,y,r,O(x-20,y-24,r*1.4,'#c9b184','#94784a','#5d4929'),line()),
    D(dots(bolts,7),{fill:'#3b2e1b'}),C(x,y,r-18,O(x-16,y-18,r,'#93a4ad','#5a6b76','#3b4954'),line()),
    ...door(x,y,r),
    RR(x-34,y-r-40,68,26,5,'#1f2b34',line('#b99b5d',2)),T('TUBE '+n,x,y-r-21,15,number)];
}
function door(x,y,r){return [
  C(x,y,r-34,'none',{stroke:'#c23b33',strokeWidth:7}),D(`M${x-r+36} ${y}H${x+r-36} M${x} ${y-r+36}V${y+r-36}`,{fill:'none',stroke:'#c23b33',strokeWidth:6}),C(x,y,9,'#e2e6e7',line(INK,2))];}
function torpedo(x,y,len,body='#5f7f58'){return [
  D(`M${x} ${y-24} H${x+len} C${x+len+58} ${y-22} ${x+len+58} ${y+22} ${x+len} ${y+24} H${x} L${x-20} ${y+12} V${y-12} Z`,{fill:V(0,y-24,0,y+24,'#b7cfa8',body,'#30442f'),...line()}),
  D(`M${x+len} ${y-24} C${x+len+58} ${y-22} ${x+len+58} ${y+22} ${x+len} ${y+24} Z`,{fill:V(0,y-24,0,y+24,'#ff9a7a','#cf4434','#7e231c'),...line()}),
  R(x+len-26,y-24,12,48,'#e8c34a'),P([[x-20,y-12],[x-48,y-30],[x-48,y+30],[x-20,y+12]],'#4a5a5c',line()),
  C(x+72,y,15,'#e8c34a',line(INK,2)),P([[x+72,y-2],[x+66,y-12],[x+78,y-12]],INK),P([[x+72,y+1],[x+60,y+2],[x+66,y+11]],INK),P([[x+72,y+1],[x+84,y+2],[x+78,y+11]],INK)];}

export const TUBE3={x:640,y:230};
export const LEVER={x:806,y:300};
// `at` + `zoom` turn the same set into a close-up insert.
export const insert=(at,k)=>({x:640-at.x*k,y:300-at.y*k,scale:k});
export function bay({alarm=false,open3=false,at,zoom=1}={}){
  const framed=items=>art(1280,720,at?[G(items,{transform:insert(at,zoom)})]:items);
  return framed([
    R(0,0,1280,560,alarm?V(0,0,0,560,'#73646a','#5b4e56','#3b333c'):V(0,0,0,560,'#8fa3ae','#71858f','#54666f')),
    // Frames and rivets
    ...[120,406,562,722,868].map(x=>R(x-5,0,10,560,alarm?'#3d3038':'#5c6f79')),
    D(dots([120,406,562,722,868].flatMap(x=>[20,100,350].map(y=>[x-2,y]))),{fill:alarm?'#8a6a6c':'#b6c5cb'}),
    // Overhead pipes and lamps
    R(0,30,1280,20,V(0,30,0,50,'#d7dde0','#8d9ca4'),line()),R(0,58,1280,12,'#b5563f',line(INK,2)),R(0,76,1280,9,'#d3b04b',line(INK,2)),
    ...[210,520,980].flatMap(x=>[RR(x-46,4,92,20,8,alarm?'#e2402e':'#f6fbf4',line()),E(x,26,120,22,O(x,26,120,alarm?'#ff5a4477':'#ffffff77','#ffffff00'))]),
    // Tubes
    ...tube(330,230,64,1),...tube(485,230,64,2),...tube(TUBE3.x,TUBE3.y,64,3,{number:'#ffd76a'}),
    ...(open3?[C(TUBE3.x,TUBE3.y,48,O(TUBE3.x,TUBE3.y+8,48,'#05090c','#111b22','#33414b'),line()),C(TUBE3.x,TUBE3.y,30,'none',{stroke:'#27343d',strokeWidth:3}),
      G([E(0,0,20,60,V(-20,0,20,0,'#93a4ad','#43525d'),line()),E(6,0,9,36,'none',{stroke:'#c23b33',strokeWidth:6})],{transform:{x:TUBE3.x-72,y:TUBE3.y}})]:[]),
    // Emergency lever and plate
    RR(764,176,84,186,8,'#d8b13c',line()),D('M768 200 L792 180 M768 232 L820 180 M768 264 L844 190 M768 296 L844 222 M768 328 L844 254 M774 356 L844 286 M806 356 L844 318',{fill:'none',stroke:'#2a2a2a',strokeWidth:9}),
    RR(776,190,60,158,6,'#39454c',line()),R(800,214,12,112,'#12181c'),
    RR(752,366,108,42,4,'#f4efe0',line('#b3322a',4)),T('EMERGENCY',806,383,14,'#a3241d'),T('FLOOD VALVE',806,400,13,'#a3241d'),
    // Instrument wall
    RR(890,132,370,222,10,'#42525c',line()),
    RR(908,150,150,104,6,'#0d2024',line()),D('M912 216 L934 210 L948 226 L966 180 L984 230 L1002 206 L1024 214 L1052 204',{fill:'none',stroke:alarm?'#ff6a55':'#6fe3a8',strokeWidth:4,anim:{type:'flicker',speed:1.4}}),
    ...[1100,1160,1220].flatMap(x=>[C(x,182,24,'#e9e6d8',line()),D(`M${x} 182 L${x+12} 168`,{fill:'none',stroke:'#c23b33',strokeWidth:4}),C(x,182,4,INK)]),
    ...[0,1,2,3,4,5,6,7].map(i=>RR(1080+(i%4)*42,222+Math.floor(i/4)*32,28,20,4,alarm?'#ff5140':['#67d391','#67d391','#f0c44c','#67d391','#5eb7e6','#67d391','#67d391','#5eb7e6'][i],{...line(INK,2),anim:{type:'blink',speed:alarm?1:.18+.05*i,phase:i/9}})),
    ...[0,1,2,3,4,5,6].map(i=>RR(914+i*48,300,32,34,5,'#7f929c',line(INK,2))),D(dots(row(926,310,7,48,8),8),{fill:'#e9eef0'}),
    RR(890,372,370,188,6,'#5c6d77',line()),...[1012,1136].map(x=>R(x,372,4,188,'#36434b')),...[994,1118,1242].map(x=>RR(x-6,440,12,44,4,'#c9d2d6',line(INK,2))),
    T('A TIDY BAY IS A LIVING BAY',1075,412,16,'#dfe7ea'),
    // Torpedo rack
    R(10,506,560,14,'#d8b13c',line()),R(10,434,560,12,'#d8b13c',line()),...[36,300,540].map(x=>R(x,380,14,180,'#46555e',line())),
    ...torpedo(70,408,390),...torpedo(70,480,390,'#56758a'),
    // Deck
    R(0,560,1280,160,V(0,560,0,720,alarm?'#5a4147':'#6b7c85',alarm?'#2b2229':'#36444c')),R(0,556,1280,8,'#232d33'),
    ...[600,650,704].map(y=>R(0,y,1280,3,alarm?'#3f2e35':'#4c5c65')),D('M120 564 L20 720 M320 564 L262 720 M520 564 L500 720 M720 564 L738 720 M920 564 L976 720 M1120 564 L1220 720',{fill:'none',stroke:alarm?'#3f2e35':'#4c5c65',strokeWidth:3}),
    ...(alarm?[]:[P([[180,566],[420,566],[330,720],[60,720]],'#ffffff18'),P([[900,566],[1060,566],[1120,720],[930,720]],'#ffffff14')]),
    R(0,0,1280,720,O(640,320,840,'#00000000','#00000000',alarm?'#12060acc':'#0b151b88'))
  ]);
}

export function interview(){
  return art(1280,720,[
    R(0,0,1280,720,V(0,0,1280,0,'#1b262d','#33444d','#1a242b')),
    ...[90,340,590,1060].map(x=>R(x,0,14,720,'#141d23')),D(dots([90,340,590,1060].flatMap(x=>[60,170,280,390,500].map(y=>[x+3,y])),8),{fill:'#51646e'}),
    R(0,96,1280,30,V(0,96,0,126,'#b98650','#5a3a20'),line()),R(0,150,1280,16,'#6d7d85',line()),
    C(210,330,92,'#38474f',line()),C(210,330,72,O(190,300,90,'#e8e4d2','#b7b19a'),line()),D('M210 330 L252 286',{fill:'none',stroke:'#b8362c',strokeWidth:7}),C(210,330,9,INK),T('PATIENCE',210,372,15,'#403c30'),D('M160 356 L170 348 M156 326 L169 326 M170 292 L179 302 M210 272 L210 286 M250 292 L241 302',{fill:'none',stroke:'#403c30',strokeWidth:4}),
    C(450,250,48,'#38474f',line()),C(450,250,35,'#d8d3bf',line()),D('M450 250 L430 230',{fill:'none',stroke:'#b8362c',strokeWidth:5}),
    ...[0,1,2].map(i=>C(400+i*50,340,11,['#e24d3d','#e8b63f','#4d6a52'][i],{...line(),anim:{type:'blink',speed:.3+.1*i,phase:i/3}})),
    C(1160,420,70,'none',{stroke:'#b8362c',strokeWidth:16}),D('M1096 420H1224 M1160 356V484',{fill:'none',stroke:'#b8362c',strokeWidth:12}),
    R(0,0,1280,720,O(790,300,560,'#ffd9a03a','#ffd9a010','#05090ce0'))
  ]);
}

export function title(){
  return art(1280,720,[
    R(0,0,1280,720,V(0,0,0,720,'#12323f','#0a1f2b','#050e15')),
    ...[180,420,700,980].map((x,i)=>P([[x,0],[x+70,0],[x+10+i*14,720],[x-190+i*10,720]],'#7fc7d010',{anim:{type:'flicker',speed:.2,phase:i/4}})),
    // A small submarine, sitting slightly nose down
    G([D('M-190 0 C-190 -46 -130 -52 -60 -52 H110 C180 -52 214 -20 214 0 C214 22 180 48 110 48 H-60 C-130 48 -190 42 -190 0Z',{fill:V(0,-52,0,48,'#d0a34c','#8c6a2c','#4c391a'),...line('#04090d',4)}),
      RR(-34,-104,92,56,10,'#a8823b',line('#04090d',4)),D('M10 -104 V-150 H40',{fill:'none',stroke:'#a8823b',strokeWidth:10}),
      P([[-186,-8],[-238,-46],[-238,46],[-186,8]],'#7c5e28',line('#04090d',4)),...[-70,10,90].map(x=>C(x,0,15,'#ffe9a4',line('#04090d',4)))],{transform:{x:640,y:196,rotate:5},anim:{type:'float',speed:.25,amplitude:8}}),
    ...[[300,150],[340,210],[374,120],[330,90]].map(([x,y],i)=>C(0,0,6+i*2,'none',{stroke:'#9fd9df',strokeWidth:2,transform:{x,y},anim:{type:'steam',speed:.3,amplitude:90,phase:i/4}})),
    T('SUB-STANDARD',644,430,136,'#04090d',{maxWidth:1120}),T('SUB-STANDARD',640,424,136,'#f3d27a',{maxWidth:1120}),
    R(260,456,760,5,'#b8362c'),T('EPISODE ONE:  THE MORALE POOL',640,502,30,'#dcebec'),
  ]);
}
export const sparkler=()=>fx([D('M0 0 L46 -112',{fill:'none',stroke:'#9aa4a8',strokeWidth:5}),D('M40 -96 L56 -136',{fill:'none',stroke:'#4d4a45',strokeWidth:10})]);
export const sparks=(r=62)=>fx([
  C(0,0,r*1.5,O(0,0,r*1.5,'#ffd97088','#ffb84700')),
  ...[0,1,2].map(k=>D(Array.from({length:9},(_,i)=>{const a=i*Math.PI*2/9+k*.4,b=r*(.55+.2*((i*7+k*3)%4)/2);return `M${(Math.cos(a)*8).toFixed(1)} ${(Math.sin(a)*8).toFixed(1)} L${(Math.cos(a)*b).toFixed(1)} ${(Math.sin(a)*b).toFixed(1)}`}).join(' '),{fill:'none',stroke:['#fff6cf','#ffd75e','#ff9d3c'][k],strokeWidth:3,anim:{type:'flicker',speed:3+k*.5,phase:k/3}})),
  C(0,0,8,'#ffffff')]);
export const smoke=()=>fx([0,1,2,3].map(i=>C(0,0,11+i*4,'#c8d2d677',{transform:{x:i*5-8,y:-8},anim:{type:'steam',speed:.35,amplitude:92,phase:i/4}})));

export function sonar(close=false){
  const s=close?1.62:1,cx=640,cy=close?352:300,r=180*s;
  return art(1280,720,[
    R(0,0,1280,720,V(0,0,0,720,'#0b1417','#070d10','#030506')),
    ...(close?[]:[R(0,62,1280,16,'#16252a'),R(0,92,1280,8,'#1d2f35'),RR(300,84,680,452,26,'#142226',line('#04080a',5)),
      RR(330,520,620,86,10,'#1a2b30',line('#04080a',5)),...[0,1,2,3,4,5,6,7,8].map(i=>RR(372+i*62,546,36,18,4,i%3?'#24433f':'#5b2b25',{anim:{type:'blink',speed:.2+.03*i,phase:i/9}})),
      RR(60,150,170,230,10,'#101c20',line('#04080a',4)),D('M80 220h130 M80 250h96 M80 280h112 M80 310h70',{fill:'none',stroke:'#1f5a48',strokeWidth:6}),
      RR(1050,150,170,230,10,'#101c20',line('#04080a',4)),D('M1070 330 L1100 250 L1130 300 L1160 210 L1200 280',{fill:'none',stroke:'#1f5a48',strokeWidth:5})]),
    C(cx,cy,r+18*s,'#22363a',line('#04080a',5)),C(cx,cy,r,O(cx,cy,r,'#0d4a35','#07301f','#031a11')),
    ...[.25,.5,.75,1].map(k=>C(cx,cy,r*k,'none',{stroke:'#2f9a68',strokeWidth:2,opacity:.6})),
    D(`M${cx-r} ${cy}H${cx+r} M${cx} ${cy-r}V${cy+r}`,{fill:'none',stroke:'#2f9a68',strokeWidth:2,opacity:.6}),
    G([0,1,2,3,4,5].map(i=>{const a=-i*.13,b=a-.14;return P([[0,0],[Math.cos(a)*r,Math.sin(a)*r],[Math.cos(b)*r,Math.sin(b)*r]],'#62f0a0',{opacity:.42-.065*i})}).concat([D(`M0 0 L${r} 0`,{fill:'none',stroke:'#b6ffd6',strokeWidth:4})]),{transform:{x:cx,y:cy},anim:{type:'spin',speed:.4}}),
    P([[cx,cy-11*s],[cx-8*s,cy+9*s],[cx+8*s,cy+9*s]],'#d9ffe8'),
    R(0,0,1280,720,O(cx,cy,close?900:680,'#5df0a016','#0a281c10','#000000d0'))
  ]);
}
export const contact=()=>fx([C(0,0,34,O(0,0,34,'#ff6a4acc','#ff3a2000')),D('M-24 0 C-24 -13 24 -13 24 0 C24 13 -24 13 -24 0Z',{fill:'#ff8a66',stroke:'#ffe0d4',strokeWidth:2,anim:{type:'flicker',speed:.8}}),D('M-30 -22H-20 M-30 -22V-12 M30 -22H20 M30 -22V-12 M-30 22H-20 M-30 22V12 M30 22H20 M30 22V12',{fill:'none',stroke:'#ff9a80',strokeWidth:3})]);
export const swivel=()=>art(230,270,[D('M116 180 V236 M46 262 L116 230 L186 262',{fill:'none',stroke:'#0c1518',strokeWidth:16}),RR(26,152,180,36,15,'#1f3338',line('#04080a',4)),RR(46,4,140,142,24,V(0,4,0,146,'#2c484e','#14262a'),line('#04080a',4))]);
export const coffeeMug=()=>fx([G([D('M-34 -52 H30 V6 C30 20 -34 20 -34 6 Z',{fill:V(-34,0,30,0,'#f2efe4','#aab4b0'),...line('#04080a',4)}),D('M30 -38 C58 -40 58 2 30 -2',{fill:'none',stroke:'#c4ccc7',strokeWidth:9}),E(-2,-52,32,9,'#25201b',line('#04080a',3)),T('WORLD\'S OKAYEST',-2,-24,8,'#29444a',{maxWidth:58}),T('SONAR',-2,-10,13,'#b8362c')],{anim:{type:'sway',speed:.3,amplitude:9}})]);
export const black=()=>art(1280,720,[R(0,0,1280,720,'#000000')]);

// ---- props ---------------------------------------------------------------
export const bucket=()=>art(150,118,[D('M26 8 H124 L142 112 H8 Z',{fill:V(8,0,142,0,'#c5ced2','#8a989f','#5a6870'),...line()}),E(75,10,50,8,'#dfe5e7',line()),R(9,96,132,14,'#6c7a82',line(INK,2)),D('M16 90 C-10 60 30 40 28 60',{fill:'none',stroke:'#4c5960',strokeWidth:5})]);
export const crate=()=>art(210,130,[RR(4,4,202,124,5,'#9d7547',line()),R(4,38,202,6,'#6f4f2c'),R(4,82,202,6,'#6f4f2c'),R(18,4,18,124,'#b78b57',line(INK,2)),R(174,4,18,124,'#b78b57',line(INK,2))]);
const bagBody=[D('M14 34 C10 30 16 20 26 20 H174 C184 20 190 30 186 34 L194 118 C194 128 188 130 180 130 H20 C12 130 6 128 6 118 Z',{fill:V(0,20,0,130,'#4c78a6','#2d527a','#1e3a58'),...line()}),R(34,34,16,96,'#c89a4e',line(INK,2)),R(150,34,16,96,'#c89a4e',line(INK,2)),RR(68,62,64,44,5,'#26476a',line()),T('TOOLS',100,83,15,'#f0e3ba'),T('(only)',100,98,11,'#f0e3ba')];
export const bagClosed=()=>art(200,132,[D('M52 24 C56 -22 144 -22 148 24',{fill:'none',stroke:'#c89a4e',strokeWidth:9}),...bagBody,D('M22 24 H178',{fill:'none',stroke:'#e6d18c',strokeWidth:6}),R(164,20,8,22,'#f4e6ad',line(INK,2))]);
export const bagClinking=()=>art(200,132,[G([D('M52 -108 C56 -154 144 -154 148 -108',{fill:'none',stroke:'#c89a4e',strokeWidth:9}),G(bagBody,{transform:{y:-132}}),D('M22 -108 H178',{fill:'none',stroke:'#e6d18c',strokeWidth:6})].map(x=>x.kind==='group'?x:{...x}),{transform:{y:132},anim:{type:'sway',speed:3.1,amplitude:1.6}})]);
function rocket(x,y,h,color,rot=0,label){return G([R(-3,-10,6,h*.7,'#c49a5e',line(INK,2)),RR(-14,-h,28,h*.72,4,color,line()),P([[-19,-h+2],[0,-h-32],[19,-h+2]],'#f7df5b',line()),R(-14,-h+16,28,8,'#ffffffaa'),...(label?[T(label,0,-h*.55,11,'#1b2229',{maxWidth:26})]:[])],{transform:{x,y,rotate:rot}});}
function fireworks(){return [rocket(30,58,104,'#e8453c',-17),rocket(62,54,128,'#38b26b',-7),rocket(98,54,112,'#e552a8',2),rocket(132,54,132,'#4aa3ea',8),rocket(170,58,102,'#f08a2c',18),
  G([RR(-30,-62,60,54,3,'#d2342c',line()),R(-30,-50,60,26,'#ffe05c'),T('FUN',0,-30,22,'#c02a22')],{transform:{x:84,y:46,rotate:-6}}),
  G([RR(-22,-70,44,64,3,'#8a4fd0',line()),T('NOT',0,-46,14,'#ffe05c'),T('LOUD?',0,-30,12,'#ffe05c'),C(0,-16,5,'#ffe05c')],{transform:{x:142,y:48,rotate:9}})];}
export const bagOpen=()=>art(200,132,[...fireworks(),...bagBody,D('M16 34 C40 14 60 40 100 26 C140 40 160 14 184 34',{fill:'none',stroke:'#e6d18c',strokeWidth:6})]);
export const lamp=()=>art(140,70,[D('M34 40 C40 62 96 62 104 38 C120 34 132 22 138 10 C124 14 114 22 98 22 H46 C30 6 6 14 8 32 C10 46 26 46 34 40 M20 22 C28 20 34 28 34 34 C26 40 16 36 16 30Z',{fill:V(0,4,0,62,'#ffe58a','#d49a2c','#84591a'),...line()}),D('M50 22 C54 6 88 6 92 22 Z',{fill:'#e9bb4c',...line()}),C(71,6,5,'#ffe58a',line(INK,2)),RR(48,60,46,9,4,'#a8772a',line(INK,2)),E(60,30,12,4,'#fff6c8aa'),D('M100 54 C108 58 104 66 112 68',{fill:'none',stroke:'#5b5142aa',strokeWidth:5})]);
export const can=()=>art(34,52,[RR(3,4,28,46,5,V(3,0,31,0,'#7a4a2a','#a8683c','#4d2c17'),line(INK,2)),R(3,16,28,20,'#f2e4c4'),E(17,26,6,8,'#5b3218'),D('M17 19 C13 24 21 28 17 33',{fill:'none',stroke:'#f2e4c4',strokeWidth:2}),E(17,5,13,3.5,'#d4dade',line(INK,2))]);
export const briefcase=()=>art(130,92,[D('M48 20 C48 2 82 2 82 20',{fill:'none',stroke:'#3c2a1d',strokeWidth:8}),RR(4,18,122,72,8,V(0,18,0,90,'#7d583a','#5b3d27','#3f2918'),line()),R(4,46,122,5,'#33210f'),RR(26,40,14,18,3,'#d8b556',line(INK,2)),RR(90,40,14,18,3,'#d8b556',line(INK,2))]);
export const umbrella=()=>art(220,320,[D('M110 34 V292 C110 316 84 316 84 296',{fill:'none',stroke:'#dfe9ec',strokeWidth:6}),D('M110 14 C46 16 10 62 6 112 C24 98 44 98 58 112 C74 96 94 96 110 112 C126 96 146 96 162 112 C176 98 196 98 214 112 C210 62 174 16 110 14Z',{fill:'#d9f2f855',...line('#e9f8fb',4)}),D('M110 14 C78 40 62 76 58 112 M110 14 C142 40 158 76 162 112 M110 14 V112',{fill:'none',stroke:'#e9f8fbbb',strokeWidth:2}),D('M34 70 C46 44 66 32 84 28',{fill:'none',stroke:'#ffffffcc',strokeWidth:5}),D('M110 14 V2',{fill:'none',stroke:'#dfe9ec',strokeWidth:6})]);
export const dripRing=()=>fx([[-104,0],[-60,14],[60,14],[104,0],[-84,20],[86,22]].map(([x,y],i)=>D('M0 0 C-5 9 -6 14 0 17 C6 14 5 9 0 0Z',{fill:'#c9f1fa',transform:{x,y},anim:{type:'snow',speed:1.5,amplitude:80,phase:i/6}})));
export const mopBucket=()=>art(150,330,[D('M66 250 L112 14',{fill:'none',stroke:'#c49a5e',strokeWidth:11}),D('M78 214 C54 232 52 262 60 278 H112 C118 256 112 226 92 214 Z',{fill:'#e4dfcd',...line()}),D('M70 230 L68 276 M84 224 L84 278 M98 230 L102 276',{fill:'none',stroke:'#aca690',strokeWidth:3}),D('M14 246 H136 L124 318 H26 Z',{fill:V(14,0,136,0,'#f3cf46','#d9a92a','#9a7418'),...line()}),R(32,268,86,30,'#fff6d2',line(INK,2)),T('MOP',75,290,20,INK),C(38,322,8,INK),C(112,322,8,INK)]);
export const clipboard=()=>art(64,84,[RR(2,8,60,74,5,'#8a6237',line()),R(9,18,46,58,'#f6f2e6'),RR(20,2,24,14,4,'#b9c3c8',line(INK,2)),D('M15 32H48 M15 42H44 M15 52H48 M15 62H36',{fill:'none',stroke:'#5b6a72',strokeWidth:3})]);
export const radio=()=>art(34,86,[R(6,0,7,32,INK),RR(3,26,28,58,5,'#2f3b42',line()),R(8,34,18,14,'#7fd6a0'),D('M9 58H25 M9 65H25 M9 72H25',{fill:'none',stroke:'#93a2aa',strokeWidth:3})]);
export const handset=()=>fx([D('M0 0 C40 70 -50 110 10 190 C40 240 0 280 30 330',{fill:'none',stroke:'#20282d',strokeWidth:5}),G([RR(-15,-58,30,62,10,'#d9d3bf',line()),RR(-22,-74,44,28,10,'#efe9d6',line()),D('M-12 -66H12 M-12 -59H12',{fill:'none',stroke:'#5b6a72',strokeWidth:3}),R(-4,-34,8,16,'#b8362c')])]);
export const leverUp=()=>fx([RR(-10,-84,20,90,6,V(-10,0,10,0,'#ff6a58','#c8281e','#7c140e'),line()),C(0,-92,21,O(-6,-98,26,'#ff9a86','#d42a20','#8c140e'),line()),C(0,4,14,'#aab5ba',line())]);
export const leverDown=()=>fx([RR(-10,-4,20,66,6,V(-10,0,10,0,'#ff6a58','#c8281e','#7c140e'),line()),C(0,72,25,O(-6,64,30,'#ff9a86','#d42a20','#8c140e'),line()),C(0,-2,14,'#aab5ba',line())]);
export const stuffed=n=>fx([
  ...[[-20,12,64,'#e8453c',-14],[2,10,72,'#38b26b',-2],[22,12,60,'#e552a8',12]].slice(0,Math.max(0,n)).map(a=>rocket(...a)),
  ...(n>3?[rocket(-34,20,50,'#4aa3ea',-26),rocket(35,20,50,'#f08a2c',26)]:[]),
  ...(n>5?[G([RR(-24,-30,48,38,3,'#d2342c',line()),R(-24,-20,48,20,'#ffe05c'),T('FUN',0,-4,18,'#c02a22')],{transform:{x:0,y:32,rotate:4}})]:[])].concat(n?[]:[C(0,0,1,'#00000000')]));
export const fuse=()=>fx([D('M0 0 C20 40 56 30 60 74 C64 120 20 120 34 168',{fill:'none',stroke:'#e9dfc2',strokeWidth:5}),D('M0 0 C20 40 56 30 60 74 C64 120 20 120 34 168',{fill:'none',stroke:'#8a7a55',strokeWidth:1})]);
export const pfft=()=>fx([C(0,0,16,O(0,0,16,'#ffe9a0','#ff9d3c00'),{anim:{type:'flicker',speed:3}}),...[0,1,2].map(i=>C(0,0,8+i*3,'#d9dfe1aa',{transform:{x:i*5-5,y:-4},anim:{type:'steam',speed:.7,amplitude:54,phase:i/3}}))]);
export const pfftText=()=>fx([T('pfft.',0,0,24,'#ffffff',{font:'serif'})]);

export function jet(){
  const foam=Array.from({length:26},(_,i)=>{const a=i*2.399,d=60+((i*53)%230);return C(0,0,16+((i*37)%34),i%3?'#ffffffcc':'#bfeaf5cc',{transform:{x:Math.round(Math.cos(a)*d*1.5),y:Math.round(Math.sin(a)*d*.8+70)},anim:{type:'float',speed:1.4+(i%4)*.3,amplitude:20,phase:(i%7)/7}})});
  const spray=Array.from({length:20},(_,i)=>{const a=i*Math.PI/10+.1,r=250+((i*71)%190);return P([[Math.round(Math.cos(a-.07)*50),Math.round(Math.sin(a-.07)*50)],[Math.round(Math.cos(a)*r*1.35),Math.round(Math.sin(a)*r*.9)],[Math.round(Math.cos(a+.07)*50),Math.round(Math.sin(a+.07)*50)]],i%2?'#d6f4fbdd':'#8fd4e6cc',{anim:{type:'flicker',speed:2.4,phase:i/20}})});
  return fx([...spray,E(0,60,330,190,O(0,60,330,'#f4fdffee','#9fdceccc','#4aa6c200')),...foam]);
}
// A ribbon of pressurised water, tube mouth at the origin, landing on the deck.
export const stream=()=>fx([
  D('M-40 -34 C120 -60 330 40 420 330 L160 360 C150 220 60 90 -40 46 Z',{fill:V(0,-40,300,340,'#e6f9fdee','#8fd4e6dd','#4aa6c2cc')}),
  ...[0,1,2,3].map(i=>D(`M-30 ${-20+i*18} C${110-i*14} ${-30+i*24} ${280-i*30} ${90+i*16} ${380-i*52} 340`,{fill:'none',stroke:'#ffffffcc',strokeWidth:7-i,anim:{type:'shine',speed:2.2,amplitude:9,phase:i/4}})),
  ...Array.from({length:14},(_,i)=>C(0,0,18+(i*17)%28,'#f4fdffcc',{transform:{x:150+(i*61)%300,y:300+(i*37)%60},anim:{type:'float',speed:1.6,amplitude:18,phase:(i%5)/5}}))]);
export function water(fill=['#5cc0d2c8','#1a6f8ce6'],crest='#e6fbff'){
  const wave=(o,a)=>{let d=`M-900 ${o}`;for(let x=-900;x<900;x+=120)d+=` q30 ${-a} 60 0 q30 ${a} 60 0`;return d};
  return fx([G([D(wave(0,13)+' V700 H-900 Z',{fill:V(0,0,0,240,...fill)}),D(wave(0,13),{fill:'none',stroke:crest,strokeWidth:5})],{anim:{type:'shine',speed:.22,amplitude:46}}),
    D(wave(34,8),{fill:'none',stroke:crest+'66',strokeWidth:4,anim:{type:'shine',speed:.17,amplitude:60,phase:.4}})]);
}
export const backWater=()=>fx([D('M-900 0 H900 V700 H-900Z',{fill:V(0,0,0,200,'#8fdbe6d8','#3a97b0f0')})]);
export const foam=()=>fx(Array.from({length:9},(_,i)=>C(0,0,9+(i*5)%10,'#f2fdffcc',{transform:{x:(i-4)*17,y:(i%3)*6-4},anim:{type:'float',speed:1+(i%3)*.4,amplitude:6,phase:i/9}})));
export const redAlert=()=>fx([R(-700,-800,1400,900,'#ff2a1a',{opacity:.075,anim:{type:'pulse',speed:.4,amplitude:1}}),C(0,-640,700,O(0,-640,700,'#ff4a3030','#ff2a1a00'),{anim:{type:'flicker',speed:.42}})]);
export const panelSparks=()=>fx([0,1,2].flatMap(k=>[C(0,0,46,O(0,0,46,'#ffe9a0aa','#ffb84700'),{transform:{x:k*96-100,y:(k%2)*44-30},anim:{type:'blink',speed:1.1+.3*k,phase:k/3}}),D('M0 0 L-34 -30 M0 0 L10 -48 M0 0 L42 -22 M0 0 L36 28 M0 0 L-14 44 M0 0 L-46 12',{fill:'none',stroke:k%2?'#ffd75e':'#fff6cf',strokeWidth:4,transform:{x:k*96-100,y:(k%2)*44-30},anim:{type:'blink',speed:1.1+.3*k,phase:k/3}})]));
export const wheel=spin=>fx([RR(-60,-20,120,40,8,'#5d6c74',line()),G([C(0,0,56,'none',{stroke:INK,strokeWidth:20}),C(0,0,56,'none',{stroke:'#2f7fc0',strokeWidth:13}),D('M-52 0H52 M0 -52V52',{fill:'none',stroke:'#2f7fc0',strokeWidth:10}),C(0,0,13,'#dce3e6',line())],spin?{anim:{type:'spin',speed:.55}}:{}),RR(-66,-96,132,28,4,'#f4efe0',line('#2f5f8c',3)),T('MANUAL OVERRIDE',0,-77,13,'#1f4468')]);
export const beachBall=()=>fx([G([C(0,0,30,'#f4f0e4',line()),D('M0 -30 C-22 -14 -22 14 0 30 C-4 10 -4 -10 0 -30Z',{fill:'#e8453c'}),D('M0 -30 C22 -14 22 14 0 30 C32 26 34 -20 0 -30Z',{fill:'#4aa3ea'}),C(0,-4,5,'#f7df5b',line(INK,2))],{anim:{type:'sway',speed:.3,amplitude:16}})]);
export const draw={R,RR,C,E,P,D,T,G,V,O,INK,line,dots,tube};
