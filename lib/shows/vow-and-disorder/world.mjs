// VOW AND DISORDER: two rival wedding planners, one rented marquee, one field.
import {defineShow,draw,art,fx,rig} from '../kit.mjs';
const {R,RR,C,E,P,D,T,G,V,O,INK,line,dots}=draw;

const CREAM='#fbf3e2',SAGE='#9db89a',SAGED='#5f7f64',GOLD='#f2a11f',PLUM='#6b2d5c',ROSE='#e9798a';

export const cast={
  m:{name:'Margot',emotion:'neutral',rig:rig('0852_athletic_vintage60s')},
  r:{name:'Rafi',emotion:'warm',rig:rig('1179_stocky_formal')},
  j:{name:'June',emotion:'nervous',rig:rig('0734_stocky_vintage90s')},
  t:{name:'Teo',emotion:'shy',rig:rig('140_average_outdoor')},
  b:{name:'Mrs. Bett',emotion:'deadpan',rig:rig('0668_stocky_steampunk')}
};
export const show=defineShow({slug:'vow-and-disorder',title:'VOW AND DISORDER',cast,accent:'#f2a11f'});
export const poster={synopsis:'A bride and a groom each hire a wedding planner and forget to mention it. Two rivals, one marquee, and one line on a schedule hidden under tape.',genres:['Comedy','Romance','Sitcom'],at:9,x:640,tagline:'One marquee. Two planners.'};

// ---- shared pieces ----
const bunting=(y,x0,x1,cols,sag=34)=>{const n=Math.round((x1-x0)/56);return [D(`M${x0} ${y} Q${(x0+x1)/2} ${y+sag*2} ${x1} ${y}`,{fill:'none',stroke:'#7a5a3a',strokeWidth:3}),
  ...Array.from({length:n},(_,i)=>{const u=(i+.5)/n,x=Math.round(x0+(x1-x0)*u),yy=Math.round(y+4*sag*u*(1-u));return P([[x-17,yy],[x+17,yy],[x,yy+36]],cols[i%cols.length],line(INK,2))})];};
const flower=(x,y,r,c,heart='#7a4a1c')=>[...[0,1,2,3,4,5].map(i=>C(Math.round(x+Math.cos(i*1.047)*r),Math.round(y+Math.sin(i*1.047)*r),Math.round(r*.72),c)),C(x,y,Math.round(r*.6),heart)];
const shade=(a='#3a1a2a66')=>R(0,0,1280,720,O(640,320,880,'#00000000','#00000000',a));

// Inside the marquee. split: the two planners' halves. wet: it is raining outside.
export function marquee({split=true,wet=false,joined=false,night=false,pole=true}={}){
  const sky=night?['#1c1a48','#4a3a6a']:wet?['#6f7f92','#98a6b2']:['#8fc8ee','#d9eefb'];
  const win=x=>[RR(x,210,180,200,86,V(0,210,0,410,...sky),line(INK,4)),R(x+2,352,176,56,night?'#24362a':wet?'#5d7a58':'#8fbf6a'),D(`M${x+90} 212 V408 M${x+2} 310 H${x+178}`,{fill:'none',stroke:CREAM,strokeWidth:6})];
  return art(1280,720,[
    R(0,0,1280,620,V(0,0,0,620,wet?'#d8d0c4':CREAM,wet?'#b8ac9e':'#eeddc0')),
    // Roof stripes meeting at the peak
    ...Array.from({length:10},(_,i)=>P([[640,-140],[i*140-60,150],[i*140+10,150]],split?(i<5?SAGE:GOLD):(i%2?ROSE:SAGE))),
    ...Array.from({length:21},(_,i)=>E(i*64,150,34,24,split&&!joined?(i<10?SAGE:GOLD):[SAGE,GOLD,ROSE][i%3],line(INK,3))),
    R(0,140,1280,12,'#f6ead0',line(INK,3)),
    ...[70,300,800,1030].filter((x,i)=>i===0||i===3).flatMap(win),
    ...[300,800].flatMap(x=>[D(`M${x+30} 200 Q${x+90} 380 ${x+20} 600`,{fill:'none',stroke:'#d9c6a2',strokeWidth:5}),D(`M${x+150} 200 Q${x+100} 390 ${x+165} 600`,{fill:'none',stroke:'#d9c6a2',strokeWidth:5})]),
    ...bunting(168,0,640,split&&!joined?[CREAM,SAGE,SAGED]:[SAGE,GOLD,CREAM]),
    ...bunting(168,640,1280,split&&!joined?[GOLD,PLUM,ROSE]:[PLUM,SAGE,ROSE]),
    // Centre pole
    ...(pole?[R(628,0,24,620,V(628,0,652,0,'#c9935a','#8a5a34'),line()),...[250,262,274].map(y=>R(626,y,28,7,'#f6ead0',line(INK,2)))]:[]),
    // Grass and boards
    R(0,620,1280,100,V(0,620,0,720,'#7fa65c','#557a40')),R(0,616,1280,6,INK),
    ...[0,20].map(k=>D(dots(Array.from({length:20},(_,i)=>[((i+k)*191)%1270,632+((i+k)*53)%80]),5),{fill:'#a8c77a'})),
    ...(split&&!joined?[
      ...[0,1,2].flatMap(i=>[RR(30+i*20,430+i*4,10,190,4,SAGED),...flower(36+i*20,424+i*4,14,CREAM,SAGED)]),
      ...[0,1,2].flatMap(i=>[RR(1200+i*20,434-i*3,10,186,4,'#4a6b3a'),...flower(1206+i*20,428-i*3,15,[GOLD,ROSE,GOLD][i])])
    ]:[...[60,1220].flatMap(x=>[RR(x-6,420,12,200,4,'#4a6b3a'),...flower(x,410,22,GOLD),...flower(x-26,446,16,CREAM,SAGED),...flower(x+22,452,16,ROSE)])]),
    ...(wet?[P([[190,152],[228,152],[212,200]],'#8a9aa855'),...[210,1090].map((x,i)=>G([D('M0 0 C-7 11 -8 17 0 21 C8 17 7 11 0 0Z',{fill:'#5fa8d8'})],{transform:{x,y:172},anim:{type:'snow',speed:.7,amplitude:200,phase:i*.4}}))]:[]),
    ...(night?[R(0,0,1280,720,'#2a144066'),E(640,330,380,300,O(640,330,380,'#ffd98a55','#ffd98a00'))]:[]),
    shade(night?'#0c0620cc':wet?'#10182a99':'#3a1a2a55')
  ]);
}
// The field, from outside.
export function field({dusk=false,rain=false,lights=false}={}){
  const sky=rain?['#4a586c','#8b97a4']:dusk?['#2a2358','#e0806a']:['#7ec0ee','#fdeccf'];
  return art(1280,720,[
    R(0,0,1280,720,V(0,0,0,560,...sky)),
    ...(!rain&&!dusk?[C(1100,110,54,'#ffe27a',line(INK,3))]:[]),
    E(200,520,520,170,rain?'#53684c':'#7fae62'),E(1100,540,560,160,rain?'#465a42':'#6b9a54'),
    // Marquee
    RR(330,300,620,260,8,V(0,300,0,560,CREAM,'#dcc9a8'),line(INK,4)),
    P([[300,310],[440,150],[520,250],[640,96],[760,250],[840,150],[980,310]],CREAM,line(INK,4)),
    P([[360,310],[440,150],[470,310]],SAGE),P([[560,310],[640,96],[720,310]],ROSE),P([[810,310],[840,150],[920,310]],GOLD),
    ...Array.from({length:13},(_,i)=>E(326+i*52,312,28,18,[SAGE,GOLD,ROSE][i%3],line(INK,3))),
    P([[580,560],[592,380],[688,380],[700,560]],dusk?'#ffcf7a':'#6a4a3a',line(INK,3)),
    ...[370,460,740,830].map(x=>RR(x,390,70,90,34,dusk||lights?'#ffe3a4':'#bfe0f2',line(INK,3))),
    D('M440 150 V100 M640 96 V46 M840 150 V100',{fill:'none',stroke:INK,strokeWidth:4}),
    P([[440,100],[486,114],[440,128]],SAGE,line(INK,2)),P([[640,46],[690,62],[640,78]],ROSE,line(INK,2)),P([[840,100],[886,114],[840,128]],GOLD,line(INK,2)),
    R(0,556,1280,164,V(0,556,0,720,rain?'#4d6842':'#7fa65c',rain?'#31452c':'#4f723c')),
    P([[598,560],[682,560],[780,720],[500,720]],'#d9bf8c'),
    ...Array.from({length:26},(_,i)=>{const x=(i*263)%1260+10,y=580+(i*61)%120;return Math.abs(x-640)<150?null:C(x,y,6,[CREAM,GOLD,ROSE][i%3],line(INK,1))}).filter(Boolean),
    ...(dusk?[...bunting(250,60,330,[GOLD,ROSE,CREAM],20),...bunting(250,950,1220,[GOLD,ROSE,CREAM],20),...Array.from({length:30},(_,i)=>C((i*397)%1280,(i*89)%230,2,'#fff6d8'))]:[]),
    ...(rain?Array.from({length:6},(_,k)=>G(Array.from({length:14},(_,i)=>D(`M${(i*197+k*83)%1280} ${(i*131+k*47)%520} l-8 28`,{fill:'none',stroke:'#dceeffaa',strokeWidth:3})),{anim:{type:'snow',speed:.9,amplitude:200,phase:k*.16}})):[]),
    shade()
  ]);
}
// Mrs. Bett's corner: the back of the hire van.
export function vanCorner(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#7ec0ee','#dff0f8')),R(0,520,1280,200,'#6f9a50'),
  RR(120,90,1040,520,40,PLUM,line(INK,5)),RR(160,130,960,440,20,'#4c1f42',line(INK,4)),
  // Rolled canvas, strapped and stacked
  ...[0,1,2,3].flatMap(i=>[200,880].flatMap((x,k)=>{const y=160+i*90,c=['#fbf3e2',SAGE,GOLD,ROSE][(i+k*2)%4];return [RR(x,y,200,70,12,c,line()),E(x+200,y+35,18,35,c,line()),E(x+200,y+35,8,18,'none',{stroke:INK,strokeWidth:2}),R(x+45,y,12,70,'#6b4a35'),R(x+135,y,12,70,'#6b4a35')]})),
  R(190,232,230,12,'#8a5a34',line(INK,2)),R(860,232,230,12,'#8a5a34',line(INK,2)),
  RR(460,160,360,86,10,CREAM,line()),T("BETT'S TENT HIRE",640,208,34,PLUM,{maxWidth:330}),T('no refunds, no exceptions',640,234,18,INK,{maxWidth:330}),
  shade()
]);}
// Margot's corner: a wall of her own paperwork.
export function planWall(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#b9cdb4','#6f8f74')),
  ...[0,1,2].flatMap(i=>[0,1].flatMap(k=>{const x=60+i*150+k*740,y=90+((i+k)%2)*30;return [RR(x,y,126,170,4,'#fffdf2',line()),R(x+14,y+20,98,12,SAGED),...[0,1,2,3,4].map(n=>R(x+14,y+50+n*22,98-(n*17)%40,7,'#9aa6ac')),C(x+63,y+4,9,ROSE,line(INK,2))]})),
  ...bunting(30,0,1280,[CREAM,SAGE,SAGED],14),shade()
]);}
export function title(){return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,'#6b2d5c','#3a1838')),
  ...Array.from({length:12},(_,i)=>P([[640,-200],[i*120-80,150],[i*120-20,150]],i<6?SAGE:GOLD)),
  ...Array.from({length:21},(_,i)=>E(i*64,150,34,22,i<10?SAGE:GOLD,line(INK,3))),
  RR(190,210,900,350,36,CREAM,line(INK,6)),RR(208,228,864,314,26,'none',{stroke:GOLD,strokeWidth:5}),
  T('VOW',640,336,110,SAGED,{maxWidth:700}),T('AND',640,384,36,PLUM),T('DISORDER',640,480,110,'#c4475c',{maxWidth:800}),
  T('one marquee. two planners.',640,524,30,INK,{maxWidth:760}),
  ...[[190,220],[1090,220],[190,550],[1090,550]].flatMap(([x,y],i)=>flower(x,y,26,[GOLD,ROSE,SAGE,CREAM][i]))
]);}
// Full-frame paper insert. rows: [text, size, color].
export function card(rows,{paper='#fffdf2',w=760,h=440,back=['#9db89a','#5f7f64']}={}){let y=(720-h)/2-90;return art(1280,720,[
  R(0,0,1280,720,V(0,0,0,720,...back)),RR(640-w/2,270-h/2,w,h,10,paper,line(INK,6)),
  RR(590,252-h/2,100,42,10,'#c9d3d8',line(INK,4)),
  ...rows.map(([t,size,color=INK])=>{y+=size*1.55;return T(t,640,Math.round(y),size,color,{maxWidth:w-60})}),
  R(0,0,1280,720,O(640,340,860,'#00000000','#00000000','#10060a88'))
]);}

// ---- props ----
export const clipboard=()=>fx([RR(-34,-44,68,88,6,SAGED,line()),RR(-27,-34,54,72,3,'#fffdf2'),RR(-13,-50,26,13,4,'#c9d3d8',line(INK,2)),D('M-19 -20 H19 M-19 -6 H12 M-19 8 H19 M-19 22 H6',{fill:'none',stroke:'#7b8790',strokeWidth:4})]);
export const bouquet=()=>fx([P([[-20,0],[20,0],[5,46],[-5,46]],PLUM,line()),...flower(-19,-12,13,GOLD),...flower(18,-14,13,ROSE),...flower(0,-30,15,GOLD)]);
export const bucket=()=>fx([D('M-30 -20 C-30 -56 30 -56 30 -20',{fill:'none',stroke:INK,strokeWidth:4}),P([[-34,-22],[34,-22],[24,36],[-24,36]],'#b9c3c8',line()),E(0,-22,34,8,'#5fa8d8',line(INK,2))]);
export const ribbon=()=>art(16,150,[R(4,0,8,150,'#b98a55',line(INK,2)),C(8,8,9,ROSE,line(INK,2))]);
export const tapeLine=()=>art(16,120,[D('M7 0 L7 120',{fill:'none',stroke:'#c4475c',strokeWidth:9})]);
// Custom cakes, on a shared trestle.
export const cakeSage=()=>art(200,210,[E(100,200,80,9,'#c9d3d8',line(INK,2)),RR(34,140,132,58,10,CREAM,line()),RR(52,90,96,52,10,CREAM,line()),RR(70,48,60,44,10,CREAM,line()),...[140,90,48].map((y,i)=>R(40+i*18,y+28,120-i*36,9,SAGE)),...flower(100,36,13,'#ffffff',SAGED),...flower(150,142,10,'#ffffff',SAGED)]);
export const cakeGold=()=>art(200,250,[E(100,240,82,9,'#c9d3d8',line(INK,2)),RR(30,180,140,58,10,PLUM,line()),RR(46,130,108,52,10,GOLD,line()),RR(62,84,76,48,10,ROSE,line()),RR(78,48,44,38,8,GOLD,line()),...flower(100,32,17,GOLD),...flower(42,180,13,ROSE),...flower(150,130,12,CREAM),...[0,1,2,3,4].map(i=>C(52+i*24,210,6,GOLD))]);
export const trestle=()=>art(560,130,[R(46,26,16,104,'#8a5a34',line()),R(498,26,16,104,'#8a5a34',line()),RR(0,0,560,34,6,CREAM,line()),...Array.from({length:14},(_,i)=>E(20+i*40,34,20,13,i%2?SAGE:GOLD,line(INK,2)))]);
// The centre pole, held by two people.
export const pole=()=>art(34,700,[R(5,0,24,700,V(5,0,29,0,'#d9a066','#8a5a34'),line()),...[250,262,274,286,298].map(y=>R(3,y,28,7,'#f6ead0',line(INK,2)))]);
export const lantern=()=>fx([E(0,0,70,70,O(0,0,70,'#ffe9a477','#ffe9a400')),RR(-22,-30,44,58,16,'#ffd36a',line()),R(-16,-38,32,10,'#6b4a35'),R(-16,26,32,8,'#6b4a35')]);
export const tape=()=>fx([P([[-290,-28],[290,-34],[284,30],[-286,34]],'#d9c38a',line(INK,3)),D('M-250 -12 L-190 -20 M60 12 L150 4',{fill:'none',stroke:'#ffffff88',strokeWidth:5}),T('DO NOT LIFT',0,12,30,'#6b4a35')]);
export const heart=()=>fx([D('M0 24 C-52 -10 -34 -48 0 -24 C34 -48 52 -10 0 24Z',{fill:ROSE,...line()})]);
