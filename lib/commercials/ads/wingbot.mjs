import {defineAd,rig} from '../kit.mjs';
// WINGBOT: a golden-hour romance. Follow the coats: the humans hold them in every scene.
const C={wine:'#4a1230',deep:'#6d1a41',rasp:'#b8285a',pink:'#e8628a',blush:'#f7a08f',peach:'#ffc79f',cream:'#fff2e3',gold:'#ffb454',amber:'#e98a3c',teal:'#2f8f8d'};
const D='Lora',T='DM Sans';
// 96 bpm: a beat is .625 s.
const CUT={dinner:2.5,beach:5,wedding:6.875,kerb:8.75,end:11.875};
const script=(size,fill=C.cream)=>({size,fill,font:D,weight:700,italic:true});

const heartPath=(c,x,y,r)=>{c.moveTo(x,y-r*.42);c.bezierCurveTo(x+r*.3,y-r*1.12,x+r*1.32,y-r*.82,x+r*1.02,y-r*.02);c.bezierCurveTo(x+r*.84,y+r*.42,x+r*.26,y+r*.72,x,y+r*1.02);c.bezierCurveTo(x-r*.26,y+r*.72,x-r*.84,y+r*.42,x-r*1.02,y-r*.02);c.bezierCurveTo(x-r*1.32,y-r*.82,x-r*.3,y-r*1.12,x,y-r*.42);c.closePath()};
function heart(k,x,y,r,fill,o){if(r<=0)return;k.ctx.beginPath();heartPath(k.ctx,x,y,r);k.ink(fill,o)}
function bokeh(k,n,colors,{seed=0,alpha=.3,y0=0,y1=720,big=74}={}){for(let i=0;i<n;i++){const r=14+big*k.rnd(i,seed)**2,x=k.rnd(i,seed+1)*1400-60+k.wave(.05,k.rnd(i,8))*36,y=k.mix(y0,y1,k.rnd(i,seed+2))-k.t*(5+r*.12),a=alpha*(.55+.45*k.wave(.18,k.rnd(i,9)));k.circle(x,y,r,colors[i%colors.length],{alpha:a*.55});k.circle(x,y,r,null,{stroke:colors[i%colors.length],width:2,alpha:a})}}
function coat(k,x,y,s,main,dark,phase=0){                      // folded over two forearms
  k.layer({x,y,scale:s,rot:k.wave(.3,phase)*1.6},()=>{
    k.poly([[48,20],[80,24],[90,142],[60,146]],dark);k.rr(58,134,34,16,5,C.cream);                       // sleeve
    k.ctx.beginPath();k.ctx.moveTo(-76,-14);k.ctx.quadraticCurveTo(0,-34,76,-14);k.ctx.lineTo(66,150);k.ctx.quadraticCurveTo(0,166,-70,148);k.ctx.closePath();k.ink(main,{stroke:dark,width:3});
    k.poly([[-52,-22],[-6,-27],[-22,64],[-44,28]],dark);k.poly([[8,-27],[50,-21],[40,30],[14,64]],dark);k.line([[-4,40],[-4,152]],dark,3);for(let i=0;i<3;i++)k.circle(10,82+i*26,5,C.gold);
    k.rr(-52,96,36,8,3,dark);
  });
}
function human(k,id,x,y,s,{coats=true,...o}={}){
  k.actor(id,x,y,s,{motion:coats?'carry':'auto',shadow:false,...o});
  if(coats)k.layer({x,y,scale:s},()=>coat(k,0,-206,.8,...(id==='man'?['#2f8f8d','#1f6668',0]:['#e39a4c','#b96f2c',.4])));
}
function bowTie(k,x,y,s){k.layer({x,y:y-289*s,scale:s},()=>{k.poly([[0,0],[-34,-17],[-34,17]],C.rasp);k.poly([[0,0],[34,-17],[34,17]],C.rasp);k.rr(-9,-9,18,18,5,C.deep)})}
function veilBack(k,x,y,s){k.ctx.save();k.ctx.translate(x,y);k.ctx.scale(s,s);k.ctx.beginPath();k.ctx.moveTo(-38,-378);k.ctx.bezierCurveTo(-90,-300,-120+k.wave(.5)*8,-150,-128+k.wave(.5)*12,-20);k.ctx.lineTo(128+k.wave(.5,.2)*12,-20);k.ctx.bezierCurveTo(120,-150,90,-300,38,-378);k.ctx.closePath();k.ink('#fff8f0',{alpha:.82});for(const d of [-70,-36,36,70])k.line([[d*.45,-350],[d*1.4,-24]],'#f3cdbd',2.5);k.ctx.restore()}
function flowers(k,x,y,s){k.layer({x,y:y-372*s,scale:s},()=>{for(let i=0;i<5;i++){const a=(i-2)*19,b=Math.abs(i-2)*6;k.circle(a,b,12,i%2?C.cream:C.pink);k.circle(a,b,4.5,C.gold)}})}
function caption(k,title,time,at,y=660,fill=C.cream,pill=C.rasp,ink=C.cream){
  const w=k.measure(title,{size:84,font:D,weight:700,italic:true}),pw=184,x0=640-(w+30+pw)/2;
  k.kinetic(title,x0,y,{start:at,stagger:.1,dur:.3,style:'rise',...script(84,fill),align:'left'});
  const u=k.p(at+.25,at+.55,'back');k.layer({x:x0+w+30+pw/2,y:y-25,scale:u},()=>{k.rr(-pw/2,-29,pw,58,29,pill);k.text(time,0,12,{size:34,font:T,weight:700,fill:ink})});
}
function heartReveal(k,at,x,y,ring,fn){                          // the next scene grows out of a heart
  const u=k.p(at-.42,at,'in'),r=u*1250;if(u<=0)return;heart(k,x,y,r*1.16+18*u,ring);k.layer({clip:c=>heartPath(c,x,y,Math.max(.1,r))},fn);
}
// ==== 1. Two shy people, two forward robots ====
function profile(k,id,at,dir){                                   // phone screen, 276x596
  const go=k.p(at,at+.32,'in');k.rect(0,0,276,596,k.lin(0,0,0,596,C.peach,C.blush));
  k.layer({x:go*330*dir,rot:go*16*dir},()=>{k.rr(20,58,236,390,24,C.cream);k.layer({clip:[32,70,212,300,16]},()=>{k.rect(32,70,212,300,id==='b1'?C.gold:C.pink);k.actor(id,138,70+100+345*.92,.92,{shadow:false,motion:'big-wave',from:.2})});k.rr(42,388,130,17,8,C.wine);k.rr(42,416,86,12,6,C.blush)});
  k.circle(82,520,38,C.cream);k.line([[70,508],[94,532]],C.wine,8);k.line([[94,508],[70,532]],C.wine,8);
  const b=k.t>at-.12?1.18-.18*k.p(at-.12,at+.2):1;k.circle(194,520,44*b,C.rasp);heart(k,194,518,17*b,C.cream);
}
function shy(k){
  k.bg(k.lin(0,0,1280,720,C.peach,C.blush,C.pink));k.circle(640,300,330,'#fff2e350');bokeh(k,30,[C.cream,C.gold,C.rasp],{alpha:.5});
  const lean=k.p(1.5,1.9,'back');
  k.actor('man',212-lean*20,1012,1.85,{motion:'fidget',emotion:k.t>1.7?'excited':'shy',shadow:false,rot:-1.5+k.wave(.3)});
  k.actor('woman',1068+lean*20,1012,1.85,{motion:'fidget',from:.3,emotion:k.t>1.7?'excited':'shy',shadow:false,rot:1.5-k.wave(.3)});
  const pu=k.p(.05,.5,'back');
  const out=k.p(1.62,1.95);
  k.layer({y:(1-pu)*500},()=>{k.phone(456-out*22,470,.66,()=>profile(k,'b1',1.4,1),{body:C.wine,rot:-9});k.phone(824+out*22,470,.66,()=>profile(k,'b2',1.4,-1),{body:C.wine,rot:9})});
  if(k.t<1.36)k.kinetic('Too shy to date?',640,164,{start:0,stagger:.045,dur:.3,style:'rise',end:1.36,out:.1,...script(104,C.wine)});
  else k.kinetic('Send your bot.',640,164,{start:1.36,stagger:.04,style:'pop',dur:.22,...script(112,C.wine)});
  // out they come
  const m=1.875,j=k.p(1.6,m,'in'),v=k.t-m;
  if(j>0){const sq=v>0?Math.sin(v*16)*Math.exp(-v*7)*.12:0,x=k.mix(200,96,j),s=k.mix(.42,.98,j),y=k.mix(620,716,j)-Math.sin(j*Math.PI)*120;
    if(v>0)heart(k,640,440,(250+k.wave(1.6)*7)*k.p(m,m+.3,'back'),C.rasp);
    k.actor('b1',640-x,y,s,{motion:v>0?'big-wave':'float',from:m,shadow:false,rot:(1-j)*-30+7,sx:1+sq,sy:1-sq,gaze:'b2'});k.actor('b2',640+x,y,s,{motion:v>0?'big-wave':'float',from:m,shadow:false,rot:(1-j)*30-7,sx:1+sq,sy:1-sq,gaze:'b1'});
    k.burst(640,440,m,{color:C.cream,count:18,r0:150,r1:480,width:14,dur:.5});for(let i=0;i<9;i++){const q=v/.7;if(q>0&&q<1){const a=i/9*6.28;heart(k,640+Math.cos(a)*430*k.ease.out(q),400+Math.sin(a)*270*k.ease.out(q),20*(1-q)+6,i%2?C.cream:C.rasp)}}}
}
// ==== 2. Dinner ====
function dinner(k){
  const t0=CUT.dinner;
  k.cam({zoom:k.tween(t0-.4,CUT.beach,1.08,1,'out'),x:640,y:380},()=>{
    k.bg(k.lin(0,0,0,720,C.deep,C.rasp));for(let i=0;i<18;i++)k.rect(i*80-60,-60,34,700,'#ffffff08');
    // the window, and who is behind it
    k.rr(376,8,528,452,[264,264,14,14],C.wine);k.layer({clip:[392,24,496,424,[248,248,6,6]]},()=>{
      k.rect(380,0,520,470,k.lin(0,0,0,460,C.blush,C.gold,C.cream));k.circle(640,330,120,'#fff2e3a0');bokeh(k,14,[C.cream,C.rasp],{seed:4,alpha:.5,y0:30,y1:430,big:44});
      human(k,'man',548,532,1.0,{emotion:'nervous'});human(k,'woman',732,532,1.0,{emotion:'shy'});
      const f=k.p(3.2,4.4)*.5;for(const x of [548,732])for(const [a,b,q] of [[-15,0,20],[14,-3,22],[0,8,18]])k.circle(x+a,222+b,q*k.p(3.1,4),'#ffffff',{alpha:f*.6});
      k.poly([[430,460],[590,10],[630,10],[470,460]],'#ffffff18');
    });
    k.rect(634,14,12,440,C.wine);k.rr(360,446,560,20,6,C.wine);
    for(const x of [96,1184]){k.line([[x,-20],[x,70]],C.wine,6);k.poly([[x-26,66],[x+26,66],[x+58,122],[x-58,122]],C.gold);k.circle(x,150,150,k.rad(x,140,150,'#ffd89a70','#ffd89a00'))}
    k.actor('b1',226,846,1.5,{motion:'auto',shadow:false,gaze:'b2',rot:4+k.wave(.8)*1.6});k.actor('b2',1054,846,1.5,{motion:'auto',shadow:false,gaze:'b1',rot:-4-k.wave(.8,.1)*1.6});bowTie(k,226,846,1.5);
    // table
    k.ellipse(640,536,700,58,C.cream);k.rect(-80,536,1440,300,C.cream);k.ellipse(640,540,700,54,'#ffe2c8');for(let i=0;i<9;i++)k.poly([[i*160-20,574],[i*160+14,574],[i*160+44,800],[i*160-60,800]],'#f8d3b8',{alpha:.5});
    const fl=1+k.wave(3.1)*.07+k.wave(5.3)*.05;for(const x of [440,848]){k.circle(x,400,130*fl,k.rad(x,400,130*fl,'#ffdf9a90','#ffdf9a00'));k.rr(x-11,430,22,112,5,C.rasp);k.ellipse(x,544,36,9,C.gold);k.ctx.beginPath();k.ctx.moveTo(x,382-6*fl);k.ctx.quadraticCurveTo(x+18,414,x,430);k.ctx.quadraticCurveTo(x-18,414,x,382-6*fl);k.ink(C.gold);k.ellipse(x,419,4,9,C.cream)}
    // one milkshake, one cable, two ports; the cable cannot help drawing a heart
    const u=k.p(t0+.1,t0+.75,'inOut'),level=k.p(3.2,4.75,'inOut'),q=k.ctx,L=d=>{q.beginPath();q.moveTo(640,420);q.bezierCurveTo(640,350,640+d*36,276,640+d*128,276);q.bezierCurveTo(640+d*268,276,640+d*262,430,640+d*342,470)};
    for(const d of [-1,1]){L(d);k.ink(null,{stroke:C.wine,width:15,dash:[620*u,900]});L(d);k.ink(null,{stroke:C.pink,width:8,dash:[620*u,900]});if(u>=1){L(d);k.ink(null,{stroke:C.cream,width:8,dash:[16,44],dashOffset:-k.t*150});}k.layer({x:640+d*342,y:470,scale:k.p(3.15,3.35,'back')},()=>{k.rr(-19,-15,38,30,7,C.wine);k.rr(-19+(d>0?28:-8),-8,18,16,3,C.gold)})}
    k.poly([[594,410],[686,410],[668,546],[612,546]],'#ffffffb8');k.layer({clip:c=>{c.moveTo(599,416);c.lineTo(681,416);c.lineTo(664,540);c.lineTo(616,540);c.closePath()}},()=>k.rect(590,k.mix(424,532,level)+k.wave(2)*1.5,100,140,C.pink));k.poly([[594,410],[686,410],[668,546],[612,546]],null,{stroke:C.cream,width:5});k.rr(600,540,80,12,6,C.gold);
    const fy=k.mix(414,522,level);k.layer({clip:c=>c.rect(560,340,160,196)},()=>{for(const [a,b,r] of [[-24,0,20],[0,-9,24],[24,0,20]])k.circle(640+a*(1-level*.3),fy+b,r*(1-level*.3),C.cream);k.circle(640,fy-32*(1-level*.4),10,C.rasp)});
  });
  caption(k,'First date',"7:02 pm",t0+.05,668,C.wine);
}
// ==== 3. Holiday ====
function wave(k,y,color,{amp=12,len=300,speed=.25,ph=0}={}){const c=k.ctx;c.beginPath();c.moveTo(-90,860);for(let x=-90;x<=1370;x+=18)c.lineTo(x,y+amp*Math.sin((x/len+k.t*speed+ph)*6.283));c.lineTo(1370,860);c.closePath();k.ink(color)}
function ring(k,x,y,s,a,b,front){k.layer({x,y,scale:s,clip:front?[-200,0,400,120]:[-200,-120,400,121]},()=>{k.ellipse(0,0,128,40,null,{stroke:C.wine,width:52});k.ellipse(0,0,128,40,null,{stroke:a,width:44});k.ellipse(0,0,128,40,null,{stroke:b,width:44,dash:[46,46],cap:'butt'})})}
function beach(k){
  const t0=CUT.beach;
  k.bg(k.lin(0,0,0,430,C.rasp,C.pink,C.peach));k.circle(470,k.tween(t0-.3,CUT.wedding,300,350,'linear'),170,C.gold);k.circle(470,k.tween(t0-.3,CUT.wedding,300,350,'linear'),138,'#ffd08a');bokeh(k,12,[C.cream,C.gold],{seed:12,alpha:.35,y1:340});
  wave(k,404,'#d2527a',{amp:4,len:220});for(let i=0;i<7;i++)k.rr(470-(150-i*14)+k.wave(.4,i*.2)*14,420+i*17,2*(150-i*14),7,4,C.gold,{alpha:.75});
  // jetty with the coat department
  k.rect(900,470,420,22,C.wine);for(const x of [930,1050,1170,1260])k.rect(x,486,14,150,C.deep);for(let i=0;i<9;i++)k.rect(908+i*46,470,3,22,C.rasp);
  human(k,'man',1000,474,.84,{emotion:'warm'});human(k,'woman',1160,474,.84,{emotion:'exhausted'});
  for(const [x,c] of [[1078,C.amber],[1232,C.teal]]){k.rr(x-20,404,40,20,8,null,{stroke:C.wine,width:5});k.rr(x-34,416,68,54,8,c,{stroke:C.wine,width:4});k.rect(x-20,417,6,52,C.wine);k.rect(x+14,417,6,52,C.wine)}
  wave(k,520,'#a92d60',{amp:9,len:260,ph:.3});
  [['b1',236,0,C.cream,C.rasp],['b2',664,.35,C.cream,C.gold]].forEach(([id,x,ph,a,b])=>{const dy=k.wave(.5,ph)*11,r=k.wave(.5,ph+.2)*5;k.layer({x,y:540+dy,rot:r},()=>{ring(k,0,0,1.25,a,b,false);k.layer({clip:[-300,-520,600,540]},()=>{k.actor(id,0,272,1.36,{motion:'big-wave',from:t0+(id==='b1'?.1:.5),shadow:false});
      const s=k.p(t0+.35,t0+.65,'bounce');k.layer({y:272-345*1.36-(1-s)*220+(id==='b1'?6:10),alpha:s>0?1:0},()=>{k.rr(-46,-14,40,26,9,C.wine);k.rr(6,-14,40,26,9,C.wine);k.line([[-10,-6],[10,-6]],C.wine,6);k.line([[-38,-7],[-26,-7]],C.blush,4);k.line([[14,-7],[26,-7]],C.blush,4)})});ring(k,0,0,1.25,a,b,true)})});
  wave(k,582,C.deep,{amp:10,len:330,speed:-.3});wave(k,604,C.wine,{amp:9,len:280,speed:.35,ph:.5});
  caption(k,'First holiday','7:04 pm',t0+.05,686);
}
// ==== 4. Wedding ====
function wedding(k){
  const t0=CUT.wedding;
  k.cam({zoom:k.tween(t0,CUT.kerb,1,1.05,'linear'),y:400},()=>{
    k.bg(k.lin(0,0,0,720,C.peach,C.cream));k.rays(640,330,'#ffffff70',{count:16,speed:.012,r:1100});bokeh(k,20,[C.gold,C.pink,C.cream],{seed:20,alpha:.5});
    k.rect(-80,584,1440,240,C.rasp);k.rect(-80,578,1440,10,C.gold);k.poly([[470,588],[810,588],[1080,820],[200,820]],C.deep);
    // flower arch
    k.arc(640,372,268,-90,90,{stroke:C.cream,width:18});k.line([[372,372],[372,590]],C.cream,18);k.line([[908,372],[908,590]],C.cream,18);
    for(let i=0;i<33;i++){const a=(-100+i*6.25)*Math.PI/180,r=268+(k.rnd(i,31)-.5)*36,s=(15+k.rnd(i,32)*17)*k.p(t0+i*.008,t0+.3+i*.008,'back'),x=640+Math.sin(a)*r,y=372-Math.cos(a)*r;for(let j=0;j<5;j++)k.circle(x+Math.cos(j*1.257+i)*s*.55,y+Math.sin(j*1.257+i)*s*.55,s*.52,[C.rasp,C.pink,C.cream,C.blush][i%4]);k.circle(x,y,s*.34,C.gold)}
    human(k,'man',172,660,1.12,{emotion:'warm'});human(k,'woman',1108,660,1.12,{emotion:'warm'});
    const hop=Math.abs(Math.sin((k.t-t0)*5.03))*12;
    veilBack(k,750,640-hop,1.25);k.actor('b1',538,640-hop,1.25,{motion:'auto',shadow:false,rot:3,gaze:'b2'});bowTie(k,538,640-hop,1.25);k.actor('b2',750,640-hop,1.25,{motion:'auto',shadow:false,rot:-3,gaze:'b1'});flowers(k,738,640-hop,1.25);
    const b=k.p(7.5,7.8,'back');heart(k,644,250-(k.t-7.5)*20,42*b,C.rasp,{stroke:C.cream,width:6});
  });
  k.confetti(7.5,{x:300,y:330,count:80,colors:[C.rasp,C.gold,C.cream,C.pink],dur:2.4});k.confetti(7.5,{x:980,y:330,count:80,colors:[C.rasp,C.gold,C.teal,C.cream],dur:2.4});
  caption(k,'The big day','7:05 pm',t0+.05,686,C.cream,C.cream,C.rasp);
}
// ==== 5. Meanwhile, on the kerb ====
function kerb(k){
  const t0=CUT.kerb;
  k.cam({zoom:k.tween(t0,CUT.end,1,1.07,'linear'),y:330},()=>{
    k.bg(k.lin(0,0,1280,0,'#5b1838',C.deep,'#5b1838'));for(let y=0;y<9;y++)for(let x=0;x<12;x++)k.rr(x*124-60+(y%2)*62,y*70-20,118,64,4,'#ffffff08');
    // the party goes on without them
    k.rr(436,52,408,470,18,C.wine);k.layer({clip:[452,68,376,440,8]},()=>{k.rect(440,60,400,460,k.lin(0,60,0,510,C.gold,'#ffd9a0'));for(let i=0;i<9;i++){const u=(k.t*.35+k.rnd(i,40))%1;k.rect(460+k.rnd(i,41)*360,60+u*460,11,7,i%2?C.rasp:C.cream)}
      for(const [d,ph] of [[-1,0],[1,.5]]){const y=520-Math.abs(k.wave(.8,ph))*18;k.layer({x:640+d*74,y,rot:k.wave(.8,ph)*7},()=>{k.rr(-34,-262,68,62,14,C.deep);k.rr(-8,-204,16,16,2,C.deep);k.rr(-46,-190,92,120,18,C.deep);k.line([[d*40,-170],[d*70,-220+k.wave(1.6,ph)*16]],C.deep,18);k.line([[-d*40,-160],[-d*66,-150]],C.deep,18);k.rr(-32,-74,24,80,8,C.deep);k.rr(8,-74,24,80,8,C.deep);k.circle(-14,-234,6,C.gold);k.circle(14,-234,6,C.gold)})}});
    k.rect(634,64,12,448,C.wine);k.rr(418,510,444,18,6,C.wine);k.poly([[400,34],[880,34],[916,96],[364,96]],C.rasp);for(let i=0;i<6;i++)k.poly([[400+i*80,34],[440+i*80,34],[410+i*92,96],[364+i*92,96]],C.cream);
    k.rect(-80,610,1440,200,'#3a0d25');k.rect(-80,606,1440,8,C.rasp);
  });
  const see=k.t>10.3;
  human(k,'man',290,884,1.62,{emotion:'shy',gaze:k.t>9.1?'woman':'camera',say:[9.2,10,'So what do you do?'],rot:k.t>9.1?2:0});
  human(k,'woman',990,884,1.62,{emotion:see?'exhausted':'shy',gaze:k.on(9.7,10.4)?'man':'camera',say:[10.4,11.3,'I am not sure any more']});
  for(const [x,y,c] of [[262,342,C.gold],[318,352,C.rasp],[1010,340,C.cream],[966,348,C.gold]])k.layer({x,y:y-54,rot:x},()=>k.rect(-8,-4,16,8,c));    // wedding confetti
  k.bubble('So... what do you do?',44,130,{fill:C.cream,ink:C.wine,size:46,scale:k.p(9.2,9.45,'back'),font:D,weight:700,maxWidth:560});
  k.bubble('I’m not sure any more.',1236,130,{fill:C.peach,ink:C.wine,size:46,scale:k.p(10.35,10.6,'back'),font:D,weight:700,maxWidth:600,side:'right'});
}
// ==== 6. Logo, and a second opinion ====
function mark(k,x,y,s){k.layer({x,y,scale:s},()=>{
  const f=k.wave(1.6)*9;for(const d of [-1,1])k.layer({x:d*70,y:-14,sx:d,rot:d*0},()=>k.layer({rot:-10+f},()=>{for(let i=0;i<3;i++)k.layer({rot:-22+i*24},()=>k.rr(0,-13,96-i*20,26,13,i%2?C.peach:C.gold))}));
  k.line([[0,-32],[0,-88]],C.wine,8);k.circle(0,-94,12,C.gold,{stroke:C.wine,width:5});heart(k,0,0,82,C.rasp,{stroke:C.wine,width:6});
  const b=k.t%1.7<.12?.15:1;for(const d of [-1,1]){k.ellipse(d*29,-8,13,17*b,C.cream);if(b===1)k.circle(d*29+3,-6,6,C.wine)}k.arc(0,16,17,115,245,{stroke:C.cream,width:6})})}
function endCard(k){
  const t0=CUT.end,g=13.0,h=14.2;
  k.bg(k.lin(0,0,1280,720,C.cream,C.peach));bokeh(k,22,[C.gold,C.pink,C.cream],{seed:30,alpha:.45});heart(k,944,392,k.p(t0,t0+.5,'back')*418+k.wave(.8)*4,C.pink);heart(k,944,392,k.p(t0+.06,t0+.56,'back')*366,C.blush);
  mark(k,176,176,k.p(t0+.1,t0+.45,'back')*.92);
  k.kinetic('Wingbot',62,400,{start:t0+.15,stagger:.035,dur:.32,by:'char',style:'rise',...script(126,C.wine),align:'left',tracking:-2});
  k.trace(Array.from({length:30},(_,i)=>[70+i*14,428+Math.sin(i/29*3.14)*12]),k.p(t0+.45,t0+.9,'inOut'),C.rasp,7);
  k.kinetic('Dating, handled.',68,492,{start:t0+.5,stagger:.09,style:'rise',size:50,font:T,weight:700,fill:C.rasp,align:'left'});
  const up=k.p(t0+.1,t0+.6,'back'),near=k.p(h,h+.35,'back')*20;
  k.layer({y:(1-up)*620},()=>{
    veilBack(k,1192,728,1.12);
    human(k,'man',866+near,722,1.12,{emotion:k.t>h?'warm':'shy',gaze:k.t>h?'woman':'camera',rot:near*.12});human(k,'woman',1032-near,722,1.12,{emotion:k.t>h?'warm':'shy',gaze:k.t>h?'man':'camera',rot:-near*.12});
    k.actor('b1',694,728,1.12,{motion:k.t>g?'point':'auto',from:g,shadow:false,gaze:'man',flip:false});bowTie(k,694,728,1.12);k.actor('b2',1192,728,1.12,{motion:k.t>g?'arms-folded':'auto',from:g,shadow:false,gaze:'woman'});flowers(k,1192,728,1.12);
  });
  const u=k.p(g,g+.28,'back');if(u>0)k.layer({x:900,y:130,scale:u},()=>{k.rr(-314,-76,628,152,32,C.wine);k.poly([[-226,70],[-172,70],[-208,112]],C.wine);
    k.text('You two?',-278,-14,{...script(50,C.peach),align:'left'});k.text('Not a match.',-278,46,{...script(58,C.cream),align:'left'});
    k.arc(222,0,54,0,360,{stroke:'#ffffff30',width:13});k.arc(222,0,54,0,360*.31*k.p(g+.1,g+.6),{stroke:C.gold,width:13});k.text(k.count(g+.1,g+.6,0,31,{suffix:'%'}),222,13,{size:36,font:T,weight:800,fill:C.gold,quiet:true})});
  // the humans get there without help
  const l=k.p(h,h+.3,'back');heart(k,949,276-(k.t-h)*14,30*l,C.rasp,{stroke:C.cream,width:6});
  ['Your bot may meet someone. You may meet a coat rack.','Wingbot keeps the ring, the house and the weekends.'].forEach((q,i)=>k.text(q,68,666+i*22,{size:17,font:'Liberation Sans Narrow',weight:400,fill:C.wine,align:'left',small:true}));
}
export default defineAd({
  id:'wingbot',title:'Wingbot',tagline:'Dating, handled.',seconds:15,
  cast:{man:{name:'Shy man',rig:rig('0698_average_knitwear')},woman:{name:'Shy woman',rig:rig('096_stocky_knitwear')},b1:{name:'His bot',rig:rig('2064_stocky_robot_toy_windup')},b2:{name:'Her bot',rig:rig('2031_petite_robot_toy_windup')}},
  motions:[{id:'fidget',name:'fidget',duration:1.1,loop:true,keys:[{at:0,left_wrist:[120,-110],right_wrist:[-120,-130],head_angle:-5},{at:.5,left_wrist:[128,-134],right_wrist:[-114,-108],head_angle:-2},{at:1,left_wrist:[120,-110],right_wrist:[-120,-130],head_angle:-5}]}],
  draw(k){
    if(k.t<CUT.dinner){shy(k);heartReveal(k,CUT.dinner,640,400,C.cream,()=>dinner(k))}
    else if(k.t<CUT.beach){dinner(k);const u=k.p(4.68,5,'inOut');if(u>0){wave(k,k.mix(790,-60,u),C.pink,{amp:20});wave(k,k.mix(860,-30,u),C.wine,{amp:16,ph:.4})}}
    else if(k.t<CUT.wedding){beach(k);const u=k.p(4.98,5.24,'out');if(u<1){wave(k,k.mix(-30,860,u),C.wine,{amp:16,ph:.4})}}
    else if(k.t<CUT.kerb)wedding(k);else if(k.t<CUT.end)kerb(k);else endCard(k);
    k.wipe(CUT.wedding,{type:'slide',color:C.cream,dur:.44});if(k.t>=11.45&&k.t<CUT.end)heartReveal(k,CUT.end,640,360,C.rasp,()=>k.bg(C.cream));
  },
  sound(s){
    // D major at 96. The bots are always the three little bell notes A D F#.
    const bot='A6:1 D7:1 F#6:2';
    s.music({bpm:96,beatsPerChord:2,chords:'D Bm G A D G A',parts:[
      {voice:'piano',pattern:'x.x.x.x.',mode:'arp',octave:4,gain:.34,length:3},{voice:'piano',pattern:'x.......',mode:'root',octave:2,gain:.42,length:8},{voice:'strings',pattern:'x.......',octave:4,gain:.34,length:8,from:1.25},{voice:'strings',pattern:'x.......',mode:'root',octave:3,gain:.3,length:8,from:2.5}],
      melody:[{voice:'piano',notes:'F#5:3 A5:1 D6:4 -:4',gain:.4},{voice:'strings',at:2.5,notes:'B5:6 A5:2 A5:4 C#6:4 D6:6 F#6:2 G6:4 F#6:2 E6:2 A6:8',gain:.42},{voice:'bell',at:1.875,notes:bot,gain:.22},{voice:'bell',at:3.75,notes:bot,gain:.16},{voice:'bell',at:5.625,notes:bot,gain:.16},{voice:'bell',at:7.5,notes:'D6:1 F#6:1 A6:1 D7:4',gain:.22}],
      drums:{tamb:'x...x...',crash:'x'+'.'.repeat(47)+'x'+'.'.repeat(80)},drumFrom:5,drumGain:.5},{from:0,to:8.75,gain:.55,fadeOut:.03});
    // Alone. One piano, one finger.
    s.music({bpm:96,chords:'Bm',melody:[{voice:'piano',notes:'F#4:4 -:4 E4:3 -:5 D4:4',gain:.5}]},{from:8.9,to:11.85,gain:.26});
    s.music({bpm:96,beatsPerChord:2,chords:'G D',parts:[{voice:'piano',pattern:'x.x.x.x.x.......',mode:'arp',octave:4,gain:.34,length:6,to:1.3}],melody:[{voice:'strings',notes:'B4+D5+G5:4 C#5+E5+A5:4 D5+F#5+A5:9',gain:.42},{voice:'piano',notes:'G2:4 A2:4 D2+D3:10',gain:.45},{voice:'bell',notes:'-:8 '+bot,gain:.2},{voice:'bell',at:2.34,notes:'A5:1 D6:1 F#6:4',gain:.32}]},{from:11.875,to:15,gain:.55,fadeOut:.3});
    s.q('commercial_pop',.12,{gain:.25});s.q('whoosh_fast',1.4,{gain:.35});s.q('commercial_pop',1.875,{gain:.4});s.q('commercial_sparkle',1.9,{gain:.35});
    s.bed('amb_restaurant',2.4,4.8,.16);s.q('glass_clink',2.75,{gain:.3});s.q('light_switch',3.15,{gain:.3});s.q('pouring_water',3.3,{gain:.22,rate:1.5,to:4.6});
    s.q('water_splash',4.62,{gain:.35});s.bed('water_slosh',5,6.8,.25);s.q('commercial_pop',5.4,{gain:.2});
    s.q('crowd_applause_small',7.45,{gain:.35,to:8.75});s.q('commercial_pop',7.5,{gain:.35,rate:.8});
    s.bed('wind_breeze',8.75,11.8,.16);s.bed('amb_outdoor_street',8.75,11.8,.14);s.q('fabric_rustle',9.0,{gain:.14});s.q('fabric_rustle',11.1,{gain:.12});s.q('whoosh_slow',11.4,{gain:.25,rate:1.4});
    s.q('commercial_pop',13.0,{gain:.35});s.q('gameshow_wrong',13.5,{gain:.12,to:14});s.q('commercial_sparkle',14.2,{gain:.3});
  }
});
