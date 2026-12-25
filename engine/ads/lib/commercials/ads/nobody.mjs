import {defineAd,rig} from '../kit.mjs';
// A premium car film at blue hour. The tail-light ring of the roundabout becomes the O of the logo.
const F={font:'Montserrat',weight:200},ICE='#e6eeff',RED='#ff2f45',INK='#070b18',TAU=Math.PI*2;
const CUT={cabin:2.5,front:5,round:6.875,end:10.625};
const say=(k,rows,x,y,size,at,o={})=>rows.forEach((r,i)=>k.kinetic(r,x,y+i*size*1.12,{...F,size,align:'left',start:at+i*(o.gap??.42),stagger:.1,dur:.5,style:'blur',fill:ICE,maxWidth:1200,tracking:1,...o}));

// ---------- the coast road, side on ----------
function ridge(k,y,h,off,seed,fill){const c=k.ctx;c.beginPath();c.moveTo(-90,740);for(let x=-90;x<=1370;x+=10){const q=(x+off)*.001;c.lineTo(x,y-h*(.5+.5*Math.sin(q*3.1+seed))*(.55+.45*Math.sin(q*7.7+seed*2.3))-h*.16*Math.abs(Math.sin(q*31+seed)))}c.lineTo(1370,740);c.closePath();k.ink(fill)}
function coast(k,{dawn=0,speed=1,t=k.t}={}){
  k.bg(dawn?k.lin(0,0,0,430,[0,'#27366b'],[.45,'#7a6fae'],[.78,'#e79d9c'],[1,'#ffd9b4']):k.lin(0,0,0,430,[0,'#0a1230'],[.42,'#26386d'],[.74,'#6f5b9d'],[.93,'#c57f9b'],[1,'#f0a893']));
  if(!dawn)for(let i=0;i<46;i++)k.circle(k.rnd(i)*1280,k.rnd(i,1)*210,.6+k.rnd(i,2),'#fff',{alpha:.25+.35*k.rnd(i,3)});
  for(let i=0;i<5;i++){const x=((i*330-t*9*speed)%1650+1650)%1650-180,y=150+i%3*62;k.ellipse(x,y,250,9+i%2*5,k.rad(x,y,250,dawn?'#ffd9c8aa':'#a68cc666',dawn?'#ffd9c800':'#a68cc600'))}
  const sx=dawn?980:1060;k.circle(sx,408,330,k.rad(sx,408,330,dawn?'#fff0cfcc':'#ffb39a88','#ffb39a00'));
  k.rect(-80,408,1440,130,dawn?k.lin(0,408,0,520,'#f3b9a4','#5d6597'):k.lin(0,408,0,520,'#b9809f','#1d2a55'));
  for(let i=0;i<34;i++){const y=412+(i/34)**1.6*92,w=30+k.rnd(i)*150,x=sx+(k.rnd(i,1)-.5)*(260+i*34)+Math.sin(t*1.4+i)*10;k.rect(x-w/2,y,w,1.4+i*.05,'#ffe3d0',{alpha:.18+.4*Math.abs(Math.sin(t*1.7+i*2.1))})}
  ridge(k,424,92,t*26*speed,1.2,k.lin(0,330,0,430,dawn?'#8c7fb0':'#4d4a86',dawn?'#d39aa9':'#7f628f'));
  ridge(k,462,150,t*110*speed+400,3.4,k.lin(0,330,0,500,dawn?'#4c4d86':'#202b59',dawn?'#77689a':'#3d3a6e'));
  k.rect(-80,500,1440,300,k.lin(0,500,0,720,dawn?'#544f7a':'#1c2548',dawn?'#1d2145':'#070b1a'));
  k.rect(-80,500,1440,2,dawn?'#ffd2b8':'#9d86bd',{alpha:.7});
  // wet asphalt: sky colour dragged sideways
  for(let i=0;i<26;i++){const w=180+k.rnd(i,4)*420,x=((k.rnd(i,5)*1900-t*1500*speed*(.7+i/60))%1900+1900)%1900-420,y=512+i*8;k.rect(x,y,w,1.6,dawn?'#ffcdb6':'#8d8ccb',{alpha:.10+.12*k.rnd(i,6)})}
  // guard rail behind the car
  const off=(t*1250*speed)%170;for(let x=-170;x<1500;x+=170){const px=x-off+170;k.rect(px-13,474,26,44,k.lin(px-13,0,px+13,0,'#0b112600','#0b1126dd','#0b112600'))}
  k.rr(-90,468,1460,16,3,k.lin(0,468,0,484,[0,dawn?'#ffe0cd':'#a9a0d8'],[.35,'#4a5488'],[.6,'#1a2146'],[1,'#454f83']));
}
function rush(k,{speed=1,alpha=1}={}){                                             // foreground rail, out of focus
  const off=(k.t*3100*speed)%620;k.rect(-80,694,1440,40,k.lin(0,694,0,720,'#0a1024','#030510'),{alpha});k.rect(-80,693,1440,3,'#8f8fce',{alpha:.5*alpha});
  for(let x=-200;x<1900;x+=620){const px=x-off+300;k.rect(px-70,640,140,90,k.lin(px-70,0,px+70,0,'#04071300','#040713','#04071300'),{alpha})}
}

// ---------- the car. Ground at y 0, nose to the right, 820 long ----------
const bodyPath=c=>{c.moveTo(-398,-62);c.bezierCurveTo(-414,-96,-414,-134,-402,-164);c.bezierCurveTo(-392,-172,-360,-172,-340,-176);c.bezierCurveTo(-250,-226,-160,-246,-60,-246);c.bezierCurveTo(60,-246,128,-206,204,-164);c.bezierCurveTo(290,-154,364,-140,400,-108);c.bezierCurveTo(414,-90,410,-62,398,-44);c.bezierCurveTo(388,-34,360,-34,346,-36);c.lineTo(-344,-36);c.bezierCurveTo(-372,-36,-390,-44,-398,-62);c.closePath()};
const glassPath=c=>{c.moveTo(-300,-172);c.bezierCurveTo(-222,-214,-150,-232,-60,-232);c.bezierCurveTo(44,-232,104,-198,162,-160);c.lineTo(-286,-160);c.bezierCurveTo(-300,-161,-306,-167,-300,-172);c.closePath()};
function wheel(k,x,rot){const c=k.ctx;k.layer({x,y:-68},()=>{
  k.circle(0,0,79,'#04060d');k.circle(0,0,68,k.rad(-14,-22,80,'#23283a','#05070e'));k.circle(0,0,55,'#0a0d18',{stroke:'#a9b6d8',width:2.2});
  k.layer({rot},()=>{for(let i=0;i<9;i++)k.layer({rot:i*40},()=>{c.beginPath();c.moveTo(-3,-12);c.lineTo(-9,-51);c.lineTo(5,-53);c.lineTo(5,-12);c.closePath();k.ink(k.lin(-9,-50,6,-14,'#d9e2f7','#3c4766'))})});
  k.circle(0,0,55,k.rad(0,0,55,[0,'#ffffff00'],[.7,'#ffffff00'],[1,'#c6d2f03a']));k.circle(0,0,13,'#11162a',{stroke:'#aeb9d8',width:2});k.circle(0,0,3,RED);
})}
function side(k,x,y,s,{rot=0,dawn=0,brake=0,rider={},plain=false,pitch=0}={}){const c=k.ctx;k.layer({x,y,scale:s},()=>{
  if(!plain)k.ellipse(0,2,430,17,k.rad(0,2,430,'#000000d8','#00000000'));
  k.layer({rot:pitch},()=>{
    // the roof blade: this is, legally, a taxi
    k.rr(-106,-262,112,18,[9,9,2,2],k.lin(0,-262,0,-244,'#fff3d2','#e5b36c'),{stroke:'#141a30',width:2});k.text('TAXI',-50,-248,{size:14,font:'Montserrat',weight:700,tracking:7,fill:'#1a2140',quiet:true});
    c.beginPath();bodyPath(c);k.ink(k.lin(0,-246,0,-36,[0,dawn?'#e9b9b5':'#aeb4e4'],[.1,'#56659c'],[.36,'#2c3a68'],[.46,dawn?'#c79bb0':'#8895cd'],[.53,'#34426f'],[.78,'#111a38'],[.93,dawn?'#6f5e88':'#3f4a7c'],[1,'#0a1024']));
    k.layer({clip:bodyPath},()=>{
      // light runs along the flank
      for(let i=0;i<4;i++){const px=520-((k.t*760+i*330)%1320);k.layer({skew:-.8,blend:'screen'},()=>k.rect(px-150,-170,130,150,k.lin(px-150,0,px-20,0,'#9db2ff00','#b9c6ff66','#9db2ff00')))}
      c.beginPath();c.moveTo(-404,-140);c.bezierCurveTo(-200,-158,140,-150,404,-104);c.lineTo(404,-98);c.bezierCurveTo(140,-138,-200,-146,-404,-128);c.closePath();k.ink(k.lin(-400,0,400,0,[0,'#ffffff22'],[.4,'#ffffffb0'],[1,'#ffffff30']));
      c.beginPath();c.moveTo(-170,-60);c.bezierCurveTo(-60,-92,60,-90,176,-56);c.lineTo(176,-36);c.lineTo(-170,-36);c.closePath();k.ink('#050917aa');
      k.rect(-420,-42,840,10,'#04060d');
    });
    // cabin
    c.beginPath();glassPath(c);k.ink(k.lin(0,-232,0,-160,'#16204a','#3b3a63'));
    k.layer({clip:glassPath},()=>{
      k.rr(-232,-206,60,70,16,'#10162e');k.rr(12,-212,46,30,12,'#141b36');k.rr(6,-186,58,50,12,'#10162e');k.line([[52,-186],[20,-150]],'#53608f',4);     // rear bench, vacant driver's seat with its belt on
      k.circle(-120,-170,120,k.rad(-120,-170,120,'#ffcf9a66','#ffcf9a00'));
      if(!plain)k.actor('p',-128,84,.8,{motion:'auto',emotion:'warm',shadow:false,...rider});
      k.line([[104,-186],[92,-160]],'#0a0f22',9);
      k.layer({skew:-.7},()=>k.rect(-150-((k.t*500)%900)+180,-240,70,90,'#ffffff18'));
    });
    c.beginPath();glassPath(c);k.ink(null,{stroke:'#0a0f22',width:4});c.beginPath();c.moveTo(-304,-174);c.bezierCurveTo(-222,-217,-150,-236,-60,-236);c.bezierCurveTo(46,-236,108,-201,168,-161);k.ink(null,{stroke:dawn?'#ffe3d2':'#dfe6ff',width:2.4});
    k.rect(-26,-233,8,74,'#0a0f22');k.line([[-22,-158],[-26,-52]],'#060a18',2.2);k.line([[-206,-158],[-178,-104]],'#060a18',2);k.rr(-70,-138,34,4,2,'#c8d3f5');k.rr(52,-134,34,4,2,'#c8d3f5');
    c.beginPath();c.moveTo(122,-172);c.bezierCurveTo(126,-188,152,-186,158,-170);c.closePath();k.ink('#1a2448',{stroke:'#8b98cc',width:1.5});
    // lamps
    c.beginPath();c.moveTo(-406,-152);c.bezierCurveTo(-380,-158,-340,-158,-306,-156);k.ink(null,{stroke:RED,width:6+brake*3});k.circle(-398,-152,110+60*brake,k.rad(-398,-152,110+60*brake,RED+'88',RED+'00'));
    c.beginPath();c.moveTo(402,-106);c.bezierCurveTo(380,-122,350,-130,322,-134);k.ink(null,{stroke:'#f6f9ff',width:5});k.circle(392,-110,120,k.rad(392,-110,120,'#dfe9ffaa','#dfe9ff00'));
  });
  [-250,252].forEach(q=>wheel(k,q,rot));
})}
function beam(k,x,y,s,a=1){k.layer({x,y,scale:s,blend:'screen',alpha:a},()=>{k.poly([[0,-8],[820,-150],[820,118],[0,8]],k.lin(0,0,800,0,[0,'#dfe8ffc0'],[.25,'#a9bcff55'],[1,'#8ea6ff00']));k.ellipse(330,96,420,22,k.rad(330,96,420,'#dfe8ff80','#dfe8ff00'))})}
function carOnRoad(k,x,y,s,o){
  k.layer({alpha:.5,x:0,y:2*y+4,sy:-1},()=>side(k,x,y,s,{...o,plain:true}));k.rect(-80,y+6,1440,240,k.lin(0,y,0,y+210,o.dawn?'#2b2c5500':'#0b112800',o.dawn?'#1d2145':'#070b1a'));
  k.layer({alpha:.7},()=>k.rect(x-400*s-420*s,y+10,420*s,5,k.lin(x-820*s,0,x-400*s,0,RED+'00',RED)));
  side(k,x,y,s,o);beam(k,x+398*s,y-108*s,s,o.dawn?.3:.8);
}

// 1. ----------------------------------------------------------------------------------------
function open(k){
  coast(k,{});const x=k.keys([[0,-460],[1.15,700],[2.5,800]],'out');
  k.cam({zoom:1.03+.02*k.t,x:640+k.t*8,y:368,shake:.5},()=>carOnRoad(k,x,608,.98,{rot:k.t*900}));
  rush(k);say(k,['Nobody drives','like Nobody.'],74,168,96,.25,{gap:.5});
}
// 2. The view from the dashboard. The driver's seat is wearing its seat belt. -----------------
function cabin(k){
  const c=k.ctx,u=k.t-CUT.cabin,sway=Math.sin(u*2.6)*9;
  k.bg('#0a0f22');
  k.cam({x:640+u*10,zoom:1.04+u*.018},()=>{
    // rear window
    const win=q=>{q.moveTo(330,96);q.bezierCurveTo(560,72,1060,72,1290,96);q.lineTo(1352,330);q.bezierCurveTo(1100,352,540,352,268,330);q.closePath()};
    k.layer({clip:win},()=>{
      k.rect(200,40,1200,340,k.lin(0,60,0,300,'#1a2757','#6d5a9c','#e29a97'));k.layer({x:sway*3},()=>{ridge(k,264,90,900,2,'#3a3d74');
      k.poly([[812,254],[838,254],[1560,420],[90,420]],k.lin(0,254,0,350,'#6f6596','#161d3e'));
      for(let i=0;i<7;i++){const v=1-((u*1.5+i/7)%1),q=v**2.4;k.poly([[825-1-q*7,254+q*150],[825+1+q*7,254+q*150],[825+q*12+1,254+q*150+q*26],[825-q*12-1,254+q*150+q*26]],'#dfe3ff',{alpha:.8})}
      for(const d of [-1,1])for(let i=0;i<8;i++){const q=(1-((u*1.5+i/8)%1))**2.2;k.line([[825+d*(20+q*760),254-q*20],[825+d*(20+q*760),254+q*120]],'#0f1530',1+q*16)}});
      k.rect(200,240,1200,140,k.lin(0,250,0,350,RED+'00',RED+'55'));
    });
    c.beginPath();win(c);k.ink(null,{stroke:'#8b8fc9',width:3,alpha:.7});
    k.poly([[-90,-90],[1370,-90],[1370,60],[1290,96],[330,96],[-90,40]],k.lin(0,0,0,96,'#141b38','#232c56'));
    k.line([[300,60],[1300,60]],'#ffd9a6',4,{alpha:.75});k.circle(800,60,520,k.rad(800,60,520,'#ffcf9a3a','#ffcf9a00'));
    // rear bench
    k.rr(430,300,900,520,60,k.lin(0,300,0,640,'#38406f','#0f152d'));for(let i=0;i<8;i++)k.line([[500+i*108,322],[490+i*110,760]],'#0d1330',5);for(let i=0;i<8;i++)k.line([[505+i*108,322],[495+i*110,760]],'#7d85bd',1.3,{alpha:.5});
    [560,1180].forEach(q=>k.rr(q-88,236,176,92,30,k.lin(0,236,0,328,'#454e82','#1a2142'),{stroke:'#0b1025',width:3}));
    // she leans over to see who is driving, sees, and sits back very straight
    const lean=k.keys([[CUT.cabin+.7,0],[CUT.cabin+1.35,1],[CUT.cabin+1.85,1],[CUT.cabin+2.1,-.25],[CUT.cabin+2.3,0]]);
    k.layer({x:905+sway*.8,y:1392,rot:-lean*7},()=>k.actor('p',0,0,3,{motion:'deadpan',emotion:u<1.7?'warm':'suspicious',gaze:u<.6||u>1.95?'camera':'left',shadow:false}));
    c.beginPath();c.moveTo(1066,322);c.bezierCurveTo(1062,500,950,660,820,760);c.lineTo(872,790);c.bezierCurveTo(1000,690,1106,520,1108,322);c.closePath();k.ink(k.lin(1060,450,850,760,'#3a4474','#141a36'),{stroke:'#8b95c8',width:1.5});
    k.layer({blend:'multiply'},()=>k.bg(k.lin(500,0,1300,0,'#9aa2d8','#e2dcf4')));
    k.layer({blend:'screen'},()=>k.bg(k.rad(1400,300,620,`rgba(176,138,223,${(.3+.12*Math.sin(u*9)).toFixed(3)})`,'rgba(176,138,223,0)')));
    // the driver
    k.layer({x:250-sway*.5,y:0},()=>{
      k.rr(-92,262,184,122,38,k.lin(-92,262,92,384,'#66709f','#171e3d'),{stroke:'#080c1c',width:4});k.rect(-40,372,14,44,'#9aa5cf');k.rect(26,372,14,44,'#9aa5cf');
      k.ctx.beginPath();c.moveTo(-190,800);c.bezierCurveTo(-206,520,-170,404,-110,402);c.lineTo(110,402);c.bezierCurveTo(170,404,206,520,190,800);c.closePath();k.ink(k.lin(-190,400,190,760,'#566093','#0e1430'),{stroke:'#080c1c',width:4});
      c.beginPath();c.moveTo(-112,800);c.bezierCurveTo(-120,560,-90,450,0,448);c.bezierCurveTo(90,450,120,560,112,800);k.ink('#1b2348',{stroke:'#7d89bd',width:1.5});
      k.poly([[118,404],[152,416],[-98,740],[-130,712]],k.lin(118,404,-100,720,'#c3cae6','#7580ad'),{stroke:'#1a2145',width:2});
    });
    // the wheel, busy
    const a=k.keys([[2.5,-20],[3.1,64],[3.5,30],[4.05,-88],[4.4,-50],[5,40]]);
    k.layer({x:330,y:706,sy:.84},()=>{k.circle(0,0,226,null,{stroke:'#05070f',width:46});k.circle(0,0,226,null,{stroke:k.lin(-226,-226,226,226,'#8b96c8','#1a2142','#3f4a80'),width:36});k.circle(0,0,238,null,{stroke:'#c7d0f2',width:2,alpha:.6});
      k.layer({rot:a},()=>{k.rr(-15,-246,30,40,6,RED);[90,-90,180].forEach(r=>k.layer({rot:r},()=>k.poly([[-24,-60],[24,-60],[16,-208],[-16,-208]],k.lin(-24,0,24,0,'#aab5dc','#39446f'))));k.circle(0,0,78,k.rad(-20,-24,100,'#4b568b','#10162f'),{stroke:'#a7b2da',width:2});k.circle(0,0,32,null,{stroke:ICE,width:4});k.circle(23,-23,5,RED)})});
  });
  k.rect(0,0,1280,300,k.lin(0,0,0,300,'#070b18e0','#070b1800'));
  say(k,['Nobody knows','the way.'],74,150,84,CUT.cabin+.15,{gap:.42});
}
// 3. Head on. ------------------------------------------------------------------------------
function front(k){
  const c=k.ctx,u=k.t-CUT.front,m=(f,pts)=>{c.beginPath();f(1);c.closePath()};
  k.bg(k.lin(0,0,0,470,'#0a1230','#334075','#8a64a0','#dc9099'));
  k.circle(900,440,560,k.rad(900,440,560,'#ffb39a66','#ffb39a00'));ridge(k,470,170,200+u*30,5,'#232c5b');
  k.rect(-80,470,1440,330,k.lin(0,470,0,720,'#2a3263','#070b1a'));
  for(let i=0;i<9;i++){const q=((u*1.7+i/9)%1)**2.2;k.poly([[360-q*560,470+q*260],[372-q*540,470+q*260],[372-q*620,470+q*300+4],[340-q*660,470+q*300+4]],'#dfe3ff',{alpha:.75})}
  for(let i=0;i<8;i++){const q=((u*1.7+i/8)%1)**2.2;k.rect(330-q*760-q*16,462-q*70,4+q*34,16+q*190,k.lin(0,400,0,640,'#8d8ac2','#0b1128'))}
  const s=1.72+u*.09;
  k.layer({x:905+Math.sin(u*2)*5,y:706+Math.sin(u*31)*1.2,scale:s},()=>{
    const sym=f=>{f(1);};
    k.ellipse(0,2,300,16,'#000000cc');[-206,206].forEach(q=>k.rr(q-36,-96,72,98,14,'#04060d',{stroke:'#1c2340',width:2}));
    // roof and pillars
    c.beginPath();c.moveTo(-196,-160);c.bezierCurveTo(-160,-240,-140,-292,-104,-304);c.bezierCurveTo(-40,-316,40,-316,104,-304);c.bezierCurveTo(140,-292,160,-240,196,-160);c.closePath();k.ink(k.lin(-190,0,190,0,'#a4acdf','#27335f','#5e6aa4','#27335f','#c6a4c8'),{stroke:'#0a0f22',width:2});
    k.rr(-52,-332,104,20,[10,10,3,3],k.lin(0,-332,0,-312,'#fff3d2','#e5b36c'),{stroke:'#141a30',width:2});k.text('TAXI',0,-317,{size:14,font:'Montserrat',weight:700,tracking:7,fill:'#1a2140',quiet:true});
    const g=q=>{q.moveTo(-172,-158);q.bezierCurveTo(-146,-232,-130,-276,-98,-288);q.bezierCurveTo(-40,-299,40,-299,98,-288);q.bezierCurveTo(130,-276,146,-232,172,-158);q.bezierCurveTo(60,-172,-60,-172,-172,-158);q.closePath()};
    c.beginPath();g(c);k.ink(k.lin(0,-296,0,-160,'#27315e','#10172f'));
    k.layer({clip:g},()=>{
      k.circle(10,-280,180,k.rad(10,-280,180,'#ffcf9a77','#ffcf9a00'));
      k.rr(-70,-236,220,120,22,'#2b3463');
      const down=k.keys([[CUT.front+.75,0],[CUT.front+1.6,1]])*62;k.actor('p',28,262+down,1.42,{motion:'deadpan',emotion:'nervous',gaze:u<.55?'left':'camera',shadow:false});
      if(u>.5){const y=-250+down+(u-.5)*16;c.beginPath();c.moveTo(56,y-9);c.bezierCurveTo(60,y-2,62,y+5,56,y+5);c.bezierCurveTo(50,y+5,52,y-2,56,y-9);k.ink('#d5e8ff',{stroke:'#5f7fb8',width:.8})}
      k.rr(-116,-252,62,42,15,k.lin(0,-252,0,-200,'#5a659a','#232b52'),{stroke:'#0a0f22',width:2});k.rr(-128,-206,86,100,20,k.lin(0,-206,0,-130,'#4b568b','#141b38'),{stroke:'#0a0f22',width:2});k.line([[-50,-206],[-116,-150]],'#c3cae6',7);
      k.circle(-86,-140,40,null,{stroke:'#060914',width:9});k.circle(-86,-140,40,null,{stroke:'#7f8abb',width:1.5});
      const p=(u*.8)%1;k.layer({skew:-.5},()=>k.rect(-420+p*560,-300,60,160,'#ffffff1c'));
    });
    c.beginPath();g(c);k.ink(null,{stroke:'#0a0f22',width:3});
    // bonnet and shell
    c.beginPath();c.moveTo(-246,-26);c.bezierCurveTo(-268,-80,-262,-132,-236,-150);c.bezierCurveTo(-214,-164,-190,-162,-172,-158);c.bezierCurveTo(-60,-173,60,-173,172,-158);c.bezierCurveTo(190,-162,214,-164,236,-150);c.bezierCurveTo(262,-132,268,-80,246,-26);c.bezierCurveTo(120,-16,-120,-16,-246,-26);c.closePath();
    k.ink(k.lin(0,-170,0,-20,[0,'#aab0e2'],[.12,'#5b69a2'],[.32,'#26325f'],[.5,'#141c3c'],[1,'#0a0f22']),{stroke:'#070b18',width:2});
    [-1,1].forEach(d=>{c.beginPath();c.moveTo(d*96,-164);c.bezierCurveTo(d*88,-140,d*70,-122,d*40,-112);k.ink(null,{stroke:'#c9d0f5',width:1.6,alpha:.6});
      c.beginPath();c.moveTo(d*180,-158);c.bezierCurveTo(d*214,-158,d*240,-140,d*250,-112);k.ink(null,{stroke:'#e6eaff',width:2.4,alpha:.7});
      k.poly([[d*132,-74],[d*222,-84],[d*216,-46],[d*150,-40]],'#050814')});
    c.beginPath();c.moveTo(-170,-92);c.bezierCurveTo(-60,-80,60,-80,170,-92);c.lineTo(128,-34);c.bezierCurveTo(50,-28,-50,-28,-128,-34);c.closePath();k.ink(k.lin(0,-90,0,-30,'#02040a','#0d1430'),{stroke:'#5f6ca6',width:1.2});for(let i=0;i<4;i++)k.line([[-146+i*10,-78+i*11],[146-i*10,-78+i*11]],'#4a568c',1.1);k.rr(-42,-61,84,19,3,'#e6eaff');k.text('NOBODY',0,-46.5,{size:12,font:'Montserrat',weight:700,tracking:2,fill:'#141b38',quiet:true});
    c.beginPath();c.moveTo(-246,-112);c.bezierCurveTo(-150,-94,150,-94,246,-112);k.ink(null,{stroke:'#f7faff',width:4.5});
    [-1,1].forEach(d=>{k.rr(d*200-32,-113,64,12,6,'#ffffff');k.layer({blend:'screen'},()=>{const r=104+u*60;k.circle(d*204,-106,r,k.rad(d*204,-106,r,[0,'#ffffff'],[.12,'#dbe6ffcc'],[.4,'#8fa8ff44'],[1,'#8fa8ff00']));k.ellipse(d*204,-106,330,5,k.rad(d*204,-106,330,'#e4ecffcc','#e4ecff00'))})});
  });
  say(k,['Nobody is','responsible.'],74,190,78,CUT.front+.08,{gap:.24,stagger:.07,dur:.35});
}
// 4. The roundabout, from dusk to dawn. ------------------------------------------------------
const RC=[846,372],RR=196,U4=t=>t-CUT.round;
// visible laps, and the honest lap counter
function spinAt(u){const ks=[[0,0],[1.1,1.02],[1.9,2.9],[2.7,5.3],[3.75,6.55]];if(u<=0)return 0;for(let i=1;i<ks.length;i++)if(u<ks[i][0]){const [a,x]=ks[i-1],[b,y]=ks[i],v=(u-a)/(b-a);return x+(y-x)*v}return 6.55+(u-3.75)*1.2}
function topCar(k,x,y,rot,night){k.layer({x,y,rot,scale:1.12},()=>{                 // nose along -y
  k.rr(-20,-41,44,90,18,'#00000066');
  k.rr(-21,-46,42,92,17,k.lin(-21,0,21,0,'#8f9ad0','#46548c','#aab4e4'),{stroke:'#0a0f22',width:2});
  k.poly([[-16,-18],[16,-18],[13,-4],[-13,-4]],'#0c122a');k.rr(-14,-3,28,28,6,'#2c386a');k.poly([[-13,27],[13,27],[15,36],[-15,36]],'#0c122a');k.rr(-11,6,22,7,3,'#ffe2a8');
  k.rect(-17,-45,10,4,'#fff');k.rect(7,-45,10,4,'#fff');k.rect(-17,42,34,4,RED);
  k.layer({blend:'screen',alpha:night},()=>{k.poly([[-14,-44],[-78,-250],[78,-250],[14,-44]],k.lin(0,-44,0,-250,'#eaf0ffcc','#9fb4ff00'));k.circle(0,46,54,k.rad(0,46,54,RED+'cc',RED+'00'))});
})}
function bag(k,x,y,s){const w=Math.sin(k.t*3.1),c=k.ctx;k.layer({x:x+w*5,y:y+Math.cos(k.t*2.3)*4,rot:w*14,scale:s},()=>{
  k.ellipse(8,12,26,20,'#00000040');c.beginPath();c.moveTo(-20,-12);c.bezierCurveTo(-30,4,-26,24+w*3,-6,24);c.bezierCurveTo(14,28,30,16,24,-4);c.bezierCurveTo(22,-14,18,-15,14,-12);c.lineTo(12,-27);c.bezierCurveTo(8,-34,3,-28,4,-13);c.lineTo(-6,-14);c.bezierCurveTo(-6,-30,-14,-34,-16,-26);c.closePath();k.ink(k.lin(-24,-20,24,24,'#ffffff','#c9d3f2'),{stroke:'#8c98c8',width:1.8});
  k.line([[-14,-4],[-8,8],[-13,18]],'#a9b4da',1.6);k.line([[6,-4],[2,10],[10,18]],'#a9b4da',1.6)})}
function round(k){
  const u=U4(k.t),c=k.ctx,[X,Y]=RC,ph=k.clamp(u/3.75),ang=212+spinAt(u)*360*-1,night=k.keys([[CUT.round,.75],[CUT.round+1.5,1],[CUT.round+2.7,.8],[CUT.end,.2]]);
  k.cam({x:640,y:360,zoom:1.02+ph*.03,rot:k.mix(-2,2,ph)},()=>{
    k.bg('#7f8fa9');for(let i=0;i<70;i++){const x=k.rnd(i,11)*1400-60,y=k.rnd(i,12)*800-40;k.ellipse(x,y,50+k.rnd(i,13)*90,30+k.rnd(i,14)*40,k.rad(x,y,120,'#93a4a688','#93a4a600'))}
    // the sea has the best view
    c.beginPath();c.moveTo(1400,-90);c.lineTo(1160,-90);c.bezierCurveTo(1210,60,1120,170,1176,300);c.bezierCurveTo(1230,430,1140,560,1206,810);c.lineTo(1400,810);c.closePath();k.ink('#4c6a9f');
    for(let j=0;j<4;j++){const d=j*30+((k.t*12)%30);c.beginPath();c.moveTo(1160+d,-90);c.bezierCurveTo(1210+d,60,1120+d,170,1176+d,300);c.bezierCurveTo(1230+d,430,1140+d,560,1206+d,810);k.ink(null,{stroke:'#eef4ff',width:j?2:6,alpha:.75-j*.18,dash:j?[60,26,20,30]:[],dashOffset:k.t*20*(j%2?1:-1)})}
    const road=(pts,w)=>{k.line(pts,'#c9cfdd',w+10,{cap:'butt'});k.line(pts,'#4e566e',w,{cap:'butt'})};
    const arms=[[[X,Y],[X,-120]],[[X,Y],[X,840]],[[X,Y],[-120,Y+58]]];arms.forEach(p=>k.line(p,'#c9cfdd',114,{cap:'butt'}));k.circle(X,Y,RR+62,'#c9cfdd');arms.forEach(p=>k.line(p,'#4e566e',104,{cap:'butt'}));k.circle(X,Y,RR+56,'#4e566e');
    arms.forEach(([a,b])=>{const d=Math.hypot(b[0]-X,b[1]-Y),q=(RR+70)/d;k.line([[k.mix(X,b[0],q),k.mix(Y,b[1],q)],b],'#e9edf7',3,{dash:[22,20],cap:'butt'})});
    k.circle(X,Y,RR+56,null,{stroke:'#e9edf7',width:3,dash:[14,12],cap:'butt'});
    k.circle(X,Y,RR-52,'#c9cfdd');k.circle(X,Y,RR-60,'#7f9a8e');for(let r=0;r<3;r++)k.circle(X,Y,112-r*30,['#8fab99','#7f9a8e','#a3bba4'][r]);
    const sh=k.mix(-60,120,ph)*Math.PI/180,sl=k.mix(26,60,Math.abs(ph*2-1));
    for(let i=0;i<8;i++){const a=i/8*TAU+.3,x=X+Math.cos(a)*84,y=Y+Math.sin(a)*84;k.line([[x,y],[x+Math.cos(sh)*sl,y+Math.sin(sh)*sl]],'#26304f66',28)}
    for(let i=0;i<8;i++){const a=i/8*TAU+.3,x=X+Math.cos(a)*84,y=Y+Math.sin(a)*84;k.circle(x,y,20,'#56796f');k.circle(x-5,y-6,12,'#74978a')}
    k.line([[X,Y],[X+Math.cos(sh)*sl*1.8,Y+Math.sin(sh)*sl*1.8]],'#26304f77',9);k.circle(X,Y,15,'#e7ebf6',{stroke:'#8790ac',width:3});
    // time passes in colour
    const f=k.keys([[CUT.round,[126,112,196]],[CUT.round+1.5,[54,70,142]],[CUT.round+2.5,[92,80,160]],[CUT.end,[255,222,205]]],'linear').map(Math.round);
    k.layer({blend:'multiply'},()=>k.rect(-200,-200,1700,1200,`rgb(${f})`));
    k.layer({blend:'screen',alpha:night},()=>k.circle(X,Y,230,k.rad(X,Y,230,'#ffdca077','#ffdca000')));
    // long exposure
    const speed=k.keys([[CUT.round,.12],[CUT.round+1,.3],[CUT.round+1.9,1],[CUT.end,1]]);
    k.layer({x:X,y:Y,rot:ang-90,blend:'screen'},()=>{const span=k.mix(70,358,speed)/360;const cone=a=>{const g=c.createConicGradient(0,0,0);g.addColorStop(0,`rgba(255,47,69,${a})`);g.addColorStop(span,'rgba(255,47,69,0)');g.addColorStop(1,'rgba(255,47,69,0)');return g};
      k.circle(0,0,RR,null,{stroke:cone(.5),width:46});k.circle(0,0,RR,null,{stroke:cone(.75),width:24});for(const d of [-13,13]){const g=c.createConicGradient(0,0,0);g.addColorStop(0,'#ffd0d0');g.addColorStop(span,'#ff808000');g.addColorStop(1,'#ff808000');k.circle(0,0,RR+d,null,{stroke:g,width:3.5})}});
    const a=(ang-90)*Math.PI/180;topCar(k,X+Math.cos(a)*RR,Y+Math.sin(a)*RR,ang-90,night);
    bag(k,X+4,Y+284,1.4);
  });
  k.layer({blend:'screen',alpha:k.p(CUT.round+2.4,CUT.end,'in')},()=>k.bg(k.rad(1320,240,1000,'#ff9c78cc','#c0608a44','#50307000')));
  k.layer({alpha:k.mix(1,.55,k.p(CUT.round+2.4,CUT.end))},()=>k.rect(0,0,760,720,k.lin(0,0,760,0,[0,'#0a1030c8'],[.55,'#0a103080'],[1,'#0a103000'])));
  // the label on the obstacle
  const q=k.p(CUT.round+.55,CUT.round+.95);k.trace([[X+46,Y+280],[X+96,Y+262],[X+128,Y+262]],q,ICE,2);k.rr(X+128,Y+240,226*q,44,22,'#070b18cc',{stroke:'#e6eeff80',width:1.5});if(q>.9)k.text('Giving way to bag',X+241,Y+269,{font:'Montserrat',weight:500,size:21,fill:ICE});
  say(k,['Nobody knows','when to stop.'],74,176,68,CUT.round+.12,{gap:.4});
  const lap=1+Math.floor(k.keys([[CUT.round,0],[CUT.round+1.1,1.02],[CUT.round+1.9,9],[CUT.round+3.1,3208],[CUT.end,4116]],'in'));
  k.text('LAP',78,520,{font:'Montserrat',weight:500,size:24,tracking:10,align:'left',fill:'#ffffffc0'});k.text(lap.toLocaleString('en-US'),70,650,{...F,size:150,align:'left',fill:ICE,tracking:-3});
}
// 5. ----------------------------------------------------------------------------------------
function endCard(k){
  const u=k.t-CUT.end;coast(k,{dawn:1,speed:.5});
  k.rect(0,0,1280,340,k.lin(0,0,0,340,'#1b2856cc','#1b285600'));
  carOnRoad(k,k.tween(CUT.end,CUT.end+1.5,1010,885,'expoOut')+u*5,628,.9,{dawn:1,rot:k.t*420,rider:{motion:'deadpan',emotion:u<3.3?'exhausted':'deadpan',gaze:u<3.3?'left':'camera'}});
  // lock-up: the ring that was a roundabout is now an O, and the taxi is still on it
  const S={font:'Montserrat',weight:200,size:206,align:'left',quiet:true},R=71,gap=30,ws=['N','O','B','O','D','Y'].map(l=>l==='O'?2*R+8:k.measure(l,S)),tot=ws.reduce((a,b)=>a+b,0)+gap*5;let x=640-tot/2;const by=246,cy=by-72;
  const m=k.p(CUT.end,CUT.end+.7,'inOut');let ring=0;
  ['N','O','B','O','D','Y'].forEach((l,i)=>{const w=ws[i],cx=x+w/2;if(l==='O'){const first=!ring++;const X=first?k.mix(RC[0],cx,m):cx,Y=first?k.mix(RC[1],cy,m):cy,r=first?k.mix(RR,R,m):R,al=first?1:k.p(CUT.end+.5,CUT.end+.9);
      if(first){k.circle(X,Y,r,null,{stroke:RED,width:k.mix(30,7.5,m)});k.layer({blend:'screen',alpha:.8},()=>k.circle(X,Y,r+34,k.rad(X,Y,r+34,[0,RED+'00'],[.45,RED+'00'],[.72,RED+'88'],[1,RED+'00'])));
        const a=-u*2.2*TAU;k.circle(X+Math.cos(a)*r,Y+Math.sin(a)*r,8,'#fff');k.circle(X+Math.cos(a)*r,Y+Math.sin(a)*r,26,k.rad(X+Math.cos(a)*r,Y+Math.sin(a)*r,26,'#ffd9d9','#ffd9d900'))}
      else k.circle(X,Y,r,null,{stroke:'#fff',width:7.5,alpha:al});
    }else{const p=k.p(CUT.end+.3+i*.07,CUT.end+.85+i*.07);k.text(l,x+(1-p)*(i?60:-60),by,{...S,fill:'#fff',alpha:p})}x+=w+gap});
  k.text('NOBODY',640,by,{size:190,font:'Montserrat',weight:200,alpha:0});
  k.kinetic('The driverless taxi.',640,308,{font:'Montserrat',weight:400,size:34,tracking:5,start:CUT.end+.8,stagger:.09,style:'blur',dur:.4,fill:'#fff'});
  // support
  const B={font:'Montserrat',weight:500,size:27},b1=k.p(CUT.end+1.35,CUT.end+1.65,'back');
  if(b1>0)k.layer({x:478,y:420,scale:b1},()=>{const w=k.measure('Who do I complain to?',B)+48;k.rr(-w,-62,w,58,[29,29,8,29],'#f3f5ff');k.text('Who do I complain to?',-w/2,-24,{...B,fill:'#17204a'})});
  const ty=k.t>CUT.end+1.95&&k.t<CUT.end+3.15,x0=74;
  if(ty){k.rr(x0,438,292,56,[28,28,28,8],'#141b3cd8');k.text('Nobody is typing',x0+22,474,{...B,size:25,align:'left',fill:'#fff'});const w=k.measure('Nobody is typing',{...B,size:25});for(let i=0;i<3;i++)k.circle(x0+34+w+i*13,466-7*Math.max(0,Math.sin(k.t*9-i*.9)),4,'#fff')}
  const b2=k.p(CUT.end+3.15,CUT.end+3.4,'back');if(b2>0)k.layer({x:x0,y:438,scale:b2},()=>{const T={font:'Montserrat',weight:300,size:58},w=k.measure('Nobody.',T)+60;k.rr(0,0,w,92,[46,46,46,10],'#141b3cee',{stroke:'#ffffff66',width:1.5});k.text('Nobody.',w/2,65,{...T,fill:'#fff'})});
  if(u>.9)k.legal('Nobody was hurt in the making of this advertisement. Nobody is insured. Fares are calculated per lap.',{y:704,fill:'#ffffffb8'});
}
// a dark roadside pillar passes the lens
function pillar(k,at,dur=.34){const u=(k.t-at)/dur+.5;if(u<=0||u>=1)return;const x=k.mix(1280+900,-900,u);k.rect(x-1000,-10,2000,740,k.lin(x-1000,0,x+1000,0,[0,'#04071300'],[.14,'#040713'],[.86,'#040713'],[1,'#04071300']));k.rect(x+640,-10,60,740,k.lin(x+640,0,x+700,0,'#8f9ae800','#8f9ae866','#8f9ae800'))}

export default defineAd({
  id:'nobody',title:'NOBODY',tagline:'The driverless taxi.',seconds:15,
  cast:{p:{name:'Passenger',rig:rig('0243_plussize_knitwear')}},
  draw(k){
    if(k.t<CUT.cabin)open(k);else if(k.t<CUT.front)cabin(k);else if(k.t<CUT.round)front(k);else if(k.t<CUT.end)round(k);else endCard(k);
    k.vignette(k.t<CUT.end?.42:.2,'4,7,19');
    pillar(k,CUT.cabin);pillar(k,CUT.front);
    const f=(k.t-CUT.round);if(Math.abs(f)<.22)k.bg(`rgba(232,240,255,${(1-Math.abs(f)/.22).toFixed(3)})`);
  },
  sound(s){
    s.music({bpm:96,chords:'Dm Bb F C Dm',drums:{kick:'x.......x.......',hat:'..x...x...x...x.',snap:'....x.......x...'},drumGain:.75,
      parts:[{voice:'pad',pattern:'x...............',octave:3,length:16,gain:.55},{voice:'sub',mode:'root',octave:1,pattern:'x..x..x.x..x..x.',length:2,gain:.6},{voice:'pluck',mode:'arp',octave:4,pattern:'x.xxx.xxx.xxx.xx',gain:.22,pan:.2,from:2.5},{voice:'strings',pattern:'x...............',octave:4,length:16,gain:.22,from:5}],
      melody:[{voice:'bell',gain:.26,notes:'A5:6 F5:6 D5:4 D5:6 F5:10 A5:6 C6:10',at:0}]},{to:CUT.end,gain:.55,fadeIn:.15,fadeOut:.06});
    s.music({bpm:96,melody:[{voice:'bell',gain:.5,notes:'A4:2 D5:2 F5:2 E5:14'},{voice:'pad',gain:.6,notes:'D3+A3+D4+F4+E5:14'},{voice:'sub',gain:.6,notes:'D2:12'}],drums:{boom:'x'+'.'.repeat(63)}},{from:CUT.end,gain:.5,fadeOut:.4});
    s.bed('wind_breeze',0,CUT.round,.2);s.bed('water_slosh',CUT.end,15,.1);
    s.q('whoosh_slow',0,{gain:.4,rate:.8});s.q('whoosh_fast',2.3,{gain:.35});s.q('fabric_rustle',3.0,{gain:.16,pan:-.4});s.q('fabric_rustle',3.7,{gain:.16,pan:-.4});s.q('whoosh_fast',4.8,{gain:.35,rate:.8});
    s.q('reverse_swell',5.4,{gain:.3});s.q('sub_drop',CUT.round,{gain:.25});s.q('paper_rustle',7.5,{gain:.2,pan:.2,rate:1.4});
    [7.3,8.05,8.45,8.75,8.97].forEach((t,i)=>s.q('whoosh_fast',t,{gain:.14,pan:i%2?.5:-.5,rate:.8+i*.12}));s.q('gameshow_wheel_tick',8.7,{gain:.2,to:10.5});s.q('riser_short',9,{gain:.3});
    s.q('impact_boom',CUT.end,{gain:.2});s.q('commercial_pop',CUT.end+1.35,{gain:.4});s.q('keyboard_typing',CUT.end+2.15,{gain:.2,to:CUT.end+3.05});s.q('commercial_pop',CUT.end+3.15,{gain:.55,rate:.6});
    s.music({bpm:96,melody:[{voice:'piano',notes:'D3+D2:8',gain:.6}]},{from:CUT.end+3.2,to:15,gain:.3,fadeOut:.3});
  }
});
