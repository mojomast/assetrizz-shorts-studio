// CASH 4 COMPUTE: a shouty cash-for-gold ad, for graphics cards. Gold and hot red on black.
import {defineAd,rig,rnd,clamp,mix,ease} from '../kit.mjs';

const F='Archivo Black',N='Liberation Sans Narrow',RED='#f0142f',DEEP='#7d0618',GOLD='#ffc928',BLACK='#0d0707',CREAM='#fff4c9';
const goldFill=(k,s)=>k.lin(0,-s*.76,0,s*.04,[0,'#fffbd8'],[.42,'#ffd23a'],[.52,'#c77c08'],[.6,'#ffe88a'],[1,'#ff9f16']);

// Extruded price-tag lettering. Baseline at (x,y).
function slab(k,str,x,y,{size=120,face,side='#8a0a1c',depth=.11,start=-1,rot=0,scale=1,skew=-.12,max,align='center',from=2.2,quiet=false,edge='#fff7cf'}={}){
  const q=start<0?1:clamp((k.t-start)/.24);if(k.t<start)return;const st={size,font:F,weight:400,align,max},d=size*depth;
  k.layer({x,y,rot,skew,scale:scale*(start<0?1:mix(from,1,ease.expoOut(q))),alpha:start<0?1:clamp(q*5)},()=>{
    k.text(str,d*.5,d,{...st,fill:'#000',stroke:'#000',width:size*.2,quiet:true});
    for(let i=6;i>0;i--)k.text(str,d*i/6*.6,d*i/6,{...st,fill:side,stroke:side,width:size*.045,quiet:true});
    k.text(str,0,0,{...st,fill:edge,stroke:edge,width:size*.045,quiet:true});
    k.text(str,0,0,{...st,fill:face??goldFill(k,size),quiet:quiet||q<.6});
  });
}
function coin(k,x,y,r,turn=0,rot=0){
  const c=Math.cos(turn),sx=Math.max(.08,Math.abs(c));
  k.layer({x,y,rot},()=>{k.ellipse(r*.13*Math.sign(c||1),0,r*sx,r,'#9a5a06');k.layer({sx},()=>{k.circle(0,0,r,k.lin(-r,-r,r,r,'#fff3a8','#ffc21f','#d98308'));k.circle(0,0,r*.78,null,{stroke:'#b86f07',width:r*.08});
    k.rr(-r*.34,-r*.34,r*.68,r*.68,r*.08,'#b86f07');for(const i of [-1,0,1])for(const s of [-1,1]){k.rect(i*r*.22-r*.05,s*r*.46-r*.1,r*.1,r*.2,'#b86f07');k.rect(s*r*.46-r*.1,i*r*.22-r*.05,r*.2,r*.1,'#b86f07')}k.rr(-r*.18,-r*.18,r*.36,r*.36,r*.05,'#ffe06a')})});
}
function rain(k,{n=22,front=false,speed=420}={}){for(let i=0;i<n;i++){const c=front?20:0,z=front?1:.45+rnd(i,3)*.4,r=(front?46:24)*z+rnd(i,4)*8,y=((rnd(i,1+c)*900+k.t*speed*z*(.8+rnd(i,2)*.5))%900)-90,x=front?(i%2?1290-rnd(i,5+c)*110:rnd(i,5+c)*110-10):rnd(i,5+c)*1280;coin(k,x,y,r,k.t*(4+rnd(i,6)*5)+i,rnd(i,7)*50-25)}}
function burst(k,x,y,r,fill,{points=18,inner=.8,rot=0,edge=CREAM}={}){k.star(x+r*.05,y+r*.07,r*1.05,'#000000b0',{points,inner,rot});k.star(x,y,r*1.05,edge,{points,inner,rot});k.star(x,y,r*.98,fill,{points,inner,rot})}
function floorGlow(k,x=640,y=360,{rays=true,count=18,color='#a80d22',base='#26060a'}={}){k.bg(k.rad(x,y,900,[0,color],[.45,base],[1,BLACK]));if(rays)k.rays(x,y,'#ff2a3f',{count,speed:.05,alpha:.3})}
function bulbs(k){                                                                       // chasing marquee border
  const put=(x,y,i)=>{const on=(i+Math.floor(k.t*6))%3===0;k.circle(x,y,8.5,'#5a3204');k.circle(x,y,7,on?'#fffbe0':'#e79a18')};let n=0;
  k.line([[13,13],[1267,13],[1267,707],[13,707],[13,13]],'#7a0b18',22,{join:'miter'});
  for(let x=13;x<1267;x+=44)put(x,13,n++);for(let y=13;y<707;y+=43.4)put(1267,y,n++);for(let x=1267;x>13;x-=44)put(x,707,n++);for(let y=707;y>13;y-=43.4)put(13,y,n++);
}
function ribbon(k,str,x,y,w,{h=66,size=44,fill=RED,ink='#fff',rot=0,scale=1,flip=false}={}){if(scale<=0)return;k.layer({x,y,rot,scale},()=>{const g=w/2;for(const s of [-1,1])k.poly([[s*(g-24),-h/2+14],[s*(g+44),-h/2+14],[s*(g+20),14],[s*(g+44),h/2+14],[s*(g-24),h/2+14]],DEEP);k.rect(-g,-h/2,w,h,fill);k.rect(-g,-h/2+5,w,3,flip?RED:GOLD);k.rect(-g,h/2-8,w,3,flip?RED:GOLD);k.text(str,0,size*.35,{size,font:N,weight:700,fill:ink,max:w-36})})}
function sparkle(k,x,y,at,r=60){const u=(k.t-at)/.5;if(u<0||u>1)return;const s=Math.sin(u*Math.PI);k.star(x,y,r*s,'#ffffff',{points:4,inner:.12,rot:u*60})}

// ---- the merchandise ----
function gpu(k,{spin=6,x=0,y=0,scale=1,rot=0,bail=false}={}){                                // 400x176, centred
  k.layer({x,y,scale,rot},()=>{
    if(bail){k.circle(0,-104,20,null,{stroke:'#8b5205',width:15});k.circle(0,-104,20,null,{stroke:'#ffd552',width:8})}
    k.rr(-196,-78,404,176,16,'#050507');                                                // thickness
    k.rect(-120,84,176,20,'#143d27');for(let i=0;i<18;i++)k.rect(-116+i*9.4+(i>4?8:0),88,6,18,k.lin(0,88,0,106,'#fff0a0','#d18f10'));
    for(let i=0;i<40;i++)k.rect(-178+i*9.2,-92,5,12,i%2?'#dfe4ea':'#98a1ab');              // fins
    k.rr(-200,-86,400,174,16,k.lin(0,-86,0,88,'#4c505c','#23252e','#15161c'),{stroke:'#08080b',width:5});
    k.poly([[-200,-46],[-150,-86],[-92,-86],[-200,18]],GOLD);k.poly([[200,46],[150,88],[92,88],[200,-18]],GOLD);k.poly([[-200,34],[-76,-86],[-64,-86],[-200,48]],RED);k.poly([[200,-34],[76,88],[64,88],[200,-48]],RED);
    k.rr(-192,-81,384,4,2,'#ffffff70');
    for(let f=-1;f<=1;f++){const cx=f*124;
      k.circle(cx,2,63,'#08080b');k.circle(cx,2,60,null,{stroke:'#ffcf3d',width:5});k.circle(cx,2,55,k.rad(cx,2,56,'#2b2e38','#101116'));
      k.layer({x:cx,y:2,rot:k.t*spin*(f?360:-360)%360},()=>{for(let i=0;i<9;i++)k.layer({rot:i*40},()=>{k.ctx.beginPath();k.ctx.moveTo(-5,-14);k.ctx.bezierCurveTo(-18,-30,-14,-48,2,-52);k.ctx.bezierCurveTo(16,-52,20,-48,18,-46);k.ctx.bezierCurveTo(6,-36,6,-24,8,-13);k.ctx.closePath();k.ink(k.lin(-14,-50,18,-14,'#8c93a5','#3b3f4d'))})});
      k.circle(cx,2,17,'#1a1b22',{stroke:'#ffcf3d',width:3});k.circle(cx-5,-3,4,'#ffffff80');
      for(const s of [-1,1])k.circle(cx+s*62,s*70,5,'#c8ced8',{stroke:'#33363f',width:2});
    }
    k.rr(-222,-100,20,208,3,k.lin(-222,0,-202,0,'#f1f4f7','#a3abb5'),{stroke:'#3a3f48',width:3});for(const y of [-66,-30,6,42])k.rr(-217,y,10,24,3,'#2b2f38');k.rect(-230,-104,30,8,'#cfd5dc',{stroke:'#3a3f48',width:2});
  });
}
function cushion(k,x,y,s){k.layer({x,y,scale:s},()=>{
  k.ellipse(0,92,330,28,'#00000090');
  k.ctx.beginPath();k.ctx.moveTo(-300,-20);k.ctx.bezierCurveTo(-200,-66,200,-66,300,-20);k.ctx.bezierCurveTo(318,20,318,50,304,86);k.ctx.bezierCurveTo(200,104,-200,104,-304,86);k.ctx.bezierCurveTo(-318,50,-318,20,-300,-20);k.ink(k.lin(0,-60,0,100,'#ff4057','#c40a27','#5e0413'));
  k.ctx.beginPath();k.ctx.ellipse(0,-20,232,26,0,0,7);k.ink('#7d0618',{alpha:.65});
  for(const a of [-1,1]){k.line([[a*300,-18],[a*240,-14]],'#ffffff30',7);k.line([[a*250,60],[a*150,30]],'#4e0310',5,{alpha:.6})}
  k.ctx.beginPath();k.ctx.moveTo(-304,84);k.ctx.bezierCurveTo(-200,104,200,104,304,84);k.ink(null,{stroke:GOLD,width:9,dash:[10,7],cap:'butt'});
  for(const [a,b] of [[-302,-18],[302,-18],[-304,84],[304,84]]){k.circle(a,b,14,k.rad(a-4,b-5,18,'#fff2a0','#d98a0c'));for(let i=-3;i<=3;i++)k.line([[a+i*2,b+12],[a+i*4.5+k.wave(1,i)*2,b+48]],i%2?'#ffc928':'#c77c08',4)}
})}
function house(k,s=1){k.layer({scale:s},()=>{
  k.rect(-80,-96,160,96,k.lin(-80,0,80,0,'#fff2d6','#e2c796'),{stroke:'#3b1a10',width:5});k.rect(38,-172,22,50,'#a3432d',{stroke:'#3b1a10',width:5});
  k.poly([[-102,-92],[0,-172],[102,-92]],k.lin(0,-172,0,-92,'#ff5a4a','#b01227'),{stroke:'#3b1a10',width:6});
  k.rr(-16,-58,32,58,3,'#8a4b23',{stroke:'#3b1a10',width:4});k.circle(8,-28,3,GOLD);for(const a of [-54,54]){k.rect(a-17,-70,34,30,'#8fd8ff',{stroke:'#3b1a10',width:4});k.line([[a,-70],[a,-40]],'#3b1a10',3)}
  k.ellipse(-86,-8,22,18,'#4f9e3c',{stroke:'#3b1a10',width:4});k.ellipse(88,-6,18,15,'#4f9e3c',{stroke:'#3b1a10',width:4})})}

function host(k,x,y,s,o){burst(k,x,y-345*s+60,300,'#ffb81c',{points:28,inner:.86,rot:k.t*14,edge:'#fff0a8'});k.circle(x,y-345*s+60,212,'#ffe27a',{alpha:.75});k.actor('h',x,y,s,{shadow:false,...o})}

// ---- scenes ----
function open(k){
  k.cam({zoom:k.tween(0,2,1.05,1),shake:3*(1-k.p(.1,.6))},()=>{
    floorGlow(k,900,380);rain(k);
    host(k,1020,mix(1560,1290,k.p(-.1,.35,'back')),2.8,{motion:'point',from:.1,emotion:'excited',flip:true});
    slab(k,'CASH',318,290,{size:172,start:.06,rot:-5});
    burst(k,662,196,96*k.p(.36,.62,'back'),RED,{rot:k.t*40});slab(k,'4',660,250,{size:146,start:.4,face:'#ffffff',side:'#3c0209',edge:'#ffffff'});
    slab(k,'COMPUTE',400,450,{size:124,start:.62,rot:-5});
    ribbon(k,'WE BUY YOUR OLD GPUs!',404,586,620,{size:60,h:84,rot:-3,scale:k.p(.8,1.05,'back')});
    rain(k,{n:6,front:true,speed:560});
  });
  bulbs(k);
}
function drawer(k){
  const o=k.p(2.1,2.5,'back');
  k.layer({x:640,y:330},()=>{
    k.rr(-470,-60,940,600,14,k.lin(0,0,0,460,'#9a5a30','#54270f'),{stroke:'#1f0b04',width:8});k.rect(-496,-84,992,38,'#b87040',{stroke:'#1f0b04',width:7});k.rect(-430,-10,860,190,'#1c0a05');
    if(o>0){[[-270,-14,-12,.78],[20,-34,7,.88],[284,-8,16,.76]].forEach(([x,y,r,s],i)=>{const q=k.p(2.18+i*.08,2.5+i*.08,'back');gpu(k,{x,y:mix(210,y+90,q),rot:r+k.wave(2,i*.3)*2,scale:s,spin:3})});
      k.layer({x:150,y:90,rot:24},()=>{k.rr(-7,-30,14,150,6,'#dfe4ea',{stroke:'#50565f',width:4});k.ellipse(0,-62,24,36,'#eef1f5',{stroke:'#50565f',width:4})})}
    k.layer({y:40*o,scale:1+.05*o},()=>{k.rr(-440,100,880,170,12,k.lin(0,100,0,270,'#c98050','#8a4a24'),{stroke:'#1f0b04',width:8});k.rr(-406,126,812,118,8,null,{stroke:'#6b3517',width:5});k.rr(-80,170,160,24,12,k.lin(0,170,0,194,'#fff0a0','#c77c08'),{stroke:'#4a2702',width:4})});
  });
}
function closet(k){
  const o=k.p(3.02,3.3,'out');
  k.layer({x:640,y:0},()=>{
    k.rect(-330,150,660,600,'#1a0a06',{stroke:'#e6c48f',width:26,join:'miter'});k.rect(-300,226,600,10,'#c8ced8');
    for(const x of [-220,-120,150]){k.line([[x,230],[x,250]],'#c8ced8',5);k.poly([[x,250],[x+62,292],[x+48,430],[x-48,430],[x-62,292]],x===-120?'#5b6f9c':'#8a5b7d',{stroke:'#140806',width:5})}
  });
  const L=[[-230,640,-8],[10,652,5],[240,636,12],[-120,540,14],[130,536,-10],[0,440,3],[-330,664,26],[350,668,-24]];
  L.forEach(([x,y,r],i)=>{const a=3.08+i*.045,q=clamp((k.t-a)/.4);if(q>0)gpu(k,{x:640+mix(x*.2,x,ease.out(q)),y:mix(210,y,ease.bounce(q)),rot:r+(1-q)*(i%2?120:-120),scale:.72,spin:3})});
  for(const s of [-1,1])k.layer({x:640+s*330,y:150,sx:s*Math.max(.05,Math.cos(o*2.1))*(Math.cos(o*2.1)<0?-1:-1)},()=>{const w=Math.cos(o*2.1)<0?150*o:330;k.rect(0,0,w,570,k.lin(0,0,w,0,'#d9a068','#a9673a'),{stroke:'#3b1a10',width:7});k.rect(w*.14,40,w*.72,210,null,{stroke:'#8a4f29',width:7});k.rect(w*.14,300,w*.72,210,null,{stroke:'#8a4f29',width:7});k.circle(w*.9,280,11,GOLD,{stroke:'#4a2702',width:3})});
}
function neck(k){
  const x=640,sway=k.wave(1,.1)*5;
  k.circle(x,330,300,'#ffb81c',{alpha:.5});k.actor('h',x,1240+k.wave(.5)*4,2.75,{motion:'present',from:4.05,emotion:'confident',shadow:false});
  k.layer({x,y:436},()=>{
    const pts=s=>Array.from({length:12},(_,i)=>{const u=i/11;return [s*mix(74,10,u**1.6)+sway*u,mix(-8,70,Math.sin(u*Math.PI/2))]});
    for(const s of [-1,1])pts(s).forEach(([a,b],i)=>{k.ellipse(a,b,10,8,null,{stroke:'#8b5205',width:8});k.ellipse(a,b,10,8,null,{stroke:i%2?'#ffe98f':'#ffc31f',width:4.5})});
    k.layer({x:sway,y:66,rot:sway},()=>gpu(k,{y:100,scale:.88,bail:true}));
  });
  sparkle(k,470,480,4.35,90);sparkle(k,800,560,4.7,70);
}
function gotChips(k){
  k.cam({zoom:1+.02*Math.max(0,1-Math.min(...[2,3,4].map(a=>k.t<a?1:(k.t-a)*4)))},()=>{
    floorGlow(k,640,400,{color:['#a80d22','#b56a06','#a80d22'][Math.floor(clamp(k.t-2,0,2))]});
    if(k.t<3)drawer(k);else if(k.t<4)closet(k);else neck(k);
  });
  k.rect(-10,-10,1300,k.t<4?150:148,'#0d0707');k.rect(-10,138,1300,8,GOLD);
  if(k.t<4){slab(k,'GOT CHIPS',244,106,{size:62,start:2.02});slab(k,k.t<3?'IN A DRAWER?':'IN A CLOSET?',830,110,{size:80,start:k.t<3?2.06:3.0,face:'#ffffff',side:RED,edge:'#ffffff',max:660})}
  else slab(k,'AROUND YOUR NECK?',640,114,{size:98,start:4.04,face:'#ffffff',side:RED,edge:'#ffffff',max:1080});
  bulbs(k);
}
function beauty(k){                                                                      // presented like the crown jewels
  const u=k.p(5.25,6.75,'linear');
  k.bg(k.rad(640,330,760,[0,'#7d0618'],[.5,'#2a0409'],[1,'#080304']));
  k.poly([[540,-20],[740,-20],[1080,640],[200,640]],k.lin(0,0,0,640,'#fff2b040','#fff2b010'));
  k.cam({x:640,y:360,zoom:mix(1,1.07,u)},()=>{
    cushion(k,640,560,1.32);
    gpu(k,{x:640,y:mix(-160,396+k.wave(.7)*4,k.p(5.25,5.65,'bounce')),scale:1.34,rot:-3,spin:.7});
    for(let i=0;i<8;i++)sparkle(k,400+rnd(i,1)*500,290+rnd(i,2)*210,5.6+i*.13,40+rnd(i,3)*60);
  });
  k.text('24-karat thermal paste',640,146,{size:72,font:'Lora',italic:true,weight:600,fill:goldFill(k,74),alpha:k.p(5.3,5.55),shadow:[0,4,0,'#000']});
  k.line([[mix(640,330,k.p(5.4,5.8)),174],[mix(640,950,k.p(5.4,5.8)),174]],GOLD,3);
  bulbs(k);
}
const offer=t=>{const u=clamp((t-6.9)/2.05);return Math.min(9999999,Math.floor(12*Math.pow(9999999/12,u)))};
const PASS=6.9+2.05*Math.log(612000/12)/Math.log(9999999/12);                              // when the offer beats the house
function weigh(k){
  const v=offer(k.t),beat=k.p(PASS,PASS+.5,'elastic'),tilt=mix(9+k.wave(1.5)*1.5,-15,beat);
  k.cam({shake:k.t>PASS?6*(1-k.p(PASS,PASS+.4)):0},()=>{
    floorGlow(k,400,460,{color:k.t>PASS?'#c77c08':'#a80d22'});rain(k,{n:14});
    // Balance
    k.layer({x:366,y:0},()=>{
      k.rr(-120,650,240,30,10,k.lin(0,650,0,680,'#ffe88a','#a86306'),{stroke:'#3b1a02',width:4});k.poly([[-14,280],[14,280],[26,652],[-26,652]],k.lin(-26,0,26,0,'#a86306','#ffe88a','#b86f07'),{stroke:'#3b1a02',width:4});
      const a=tilt*Math.PI/180,R=184,end=s=>[s*R*Math.cos(a),286+s*R*Math.sin(a)];
      k.layer({y:286,rot:tilt},()=>k.rr(-R-14,-11,R*2+28,22,11,k.lin(0,-11,0,11,'#fff0a0','#c77c08'),{stroke:'#3b1a02',width:4}));k.circle(0,286,24,k.rad(-6,280,28,'#fff7cf','#d98a0c'),{stroke:'#3b1a02',width:4});
      for(const s of [-1,1]){const [x,y]=end(s);
        for(const c of [-1,1])k.line([[x,y],[x+c*112,y+196]],'#ffd552',4,{dash:[8,5]});
        const hop=s>0?beat>0?Math.max(0,Math.sin(k.p(PASS,PASS+.45,'linear')*Math.PI))*70:0:0;
        if(s<0)gpu(k,{x,y:y+134,scale:.58,spin:5});else k.layer({x,y:y+190-hop,rot:hop*.2},()=>house(k,.95));
        k.ctx.beginPath();k.ctx.moveTo(x-122,y+194);k.ctx.bezierCurveTo(x-90,y+244,x+90,y+244,x+122,y+194);k.ctx.closePath();k.ink(k.lin(0,y+194,0,y+240,'#ffe88a','#b86f07'),{stroke:'#3b1a02',width:4});
      }
    });
    // Offer
    const pop=1+.03*Math.abs(k.wave(5));
    k.layer({x:966,y:304},()=>{burst(k,0,0,mix(240,262,k.p(6.9,8.9,'in'))*k.p(6.75,7,'back')*pop,RED,{points:24,inner:.88,rot:k.t*20})});
    k.text('OUR OFFER',966,220,{size:60,font:N,weight:700,fill:'#ffffff'});
    slab(k,'$'+String(v).replace(/\B(?=(\d{3})+(?!\d))/g,','),966,342,{size:112,max:mix(290,448,k.p(6.9,8.9)),scale:pop});
    if(k.t<PASS){k.text('A house: $612,000',966,408,{size:38,font:N,weight:700,fill:CREAM})}
    else{ribbon(k,'BEATS A HOUSE!',930,612,560,{h:104,size:80,rot:-3,fill:GOLD,ink:BLACK,scale:k.p(PASS+.02,PASS+.24,'back'),flip:true})}
    rain(k,{n:4,front:true});
  });
  bulbs(k);
}
function pc(k){
  k.ellipse(0,6,250,18,'#00000080');
  // Beige tower with a doily and a cosy
  k.rr(-120,-380,240,380,14,k.lin(-120,0,120,0,'#efe2c2','#c4b189'),{stroke:'#3a2c18',width:7});k.rr(-94,-350,188,44,5,'#d9caa3',{stroke:'#8d7a52',width:4});k.rr(-94,-294,188,30,5,'#d9caa3',{stroke:'#8d7a52',width:4});
  const hues=['#ff3b57','#ffc928','#3ddc97','#4aa3ff','#c77dff'];k.circle(0,-160,74,'#17120d',{stroke:'#8d7a52',width:6});k.circle(0,-160,62,null,{stroke:hues[Math.floor(k.t*4)%5],width:9});k.layer({y:-160,rot:k.t*600},()=>{for(let i=0;i<7;i++)k.layer({rot:i*51.4},()=>k.ellipse(8,-30,11,25,hues[(i+Math.floor(k.t*4))%5],{alpha:.75}))});k.circle(0,-160,14,'#efe2c2');
  k.circle(-72,-40,10,'#3ddc97',{stroke:'#8d7a52',width:3});k.rr(20,-52,72,22,4,'#8d7a52');
  // doily
  k.ctx.beginPath();k.ctx.moveTo(-138,-384);k.ctx.lineTo(138,-384);k.ctx.lineTo(126,-336);for(let i=0;i<9;i++)k.ctx.arc(112-i*28,-336,14,0,Math.PI);k.ctx.closePath();k.ink('#ffffff',{stroke:'#d8c9d0',width:3});for(let i=0;i<9;i++){k.circle(112-i*28,-338,5,'#d9a7b4');k.circle(98-i*28+(i===8?14:0),-362,4,'#d9a7b4')}
  // cat figurine and yarn
  k.layer({x:-6,y:-384},()=>{k.ellipse(0,-34,30,34,'#fff',{stroke:'#3a2c18',width:4});k.poly([[-24,-78],[-20,-104],[-4,-88],[6,-88],[20,-104],[26,-76]],'#fff',{stroke:'#3a2c18',width:4});k.circle(1,-72,25,'#fff',{stroke:'#3a2c18',width:4});k.circle(-8,-74,3.5,'#3a2c18');k.circle(10,-74,3.5,'#3a2c18');k.poly([[-2,-66],[4,-66],[1,-62]],'#ff7d8f');k.rr(-20,-52,42,8,4,RED)});
  k.circle(190,-52,54,'#c3337a',{stroke:'#4d0f2e',width:6});for(let i=0;i<4;i++)k.arc(190,-52,42-i*10,-70+i*50,90+i*50,{stroke:'#f07ab0',width:5});k.line([[140,-160],[220,-40]],'#f3d9a0',9);k.line([[236,-168],[166,-36]],'#f3d9a0',9);
}
function carton(k){
  k.ellipse(0,6,260,18,'#00000080');k.poly([[-190,-250],[-60,-300],[210,-268],[100,-218]],'#4a2a10');
  k.poly([[-190,-250],[100,-218],[100,0],[-190,-26]],k.lin(-190,0,100,0,'#dba768','#c18846'),{stroke:'#3a200c',width:6});k.poly([[100,-218],[210,-268],[210,-48],[100,0]],'#96612c',{stroke:'#3a200c',width:6});
  k.poly([[-190,-250],[-60,-300],[-130,-372],[-262,-318]],'#e9bd83',{stroke:'#3a200c',width:6});k.poly([[100,-218],[210,-268],[292,-316],[184,-254]],'#b87d40',{stroke:'#3a200c',width:6});k.poly([[-190,-250],[100,-218],[60,-156],[-236,-190]],'#e9bd83',{stroke:'#3a200c',width:6});
  k.layer({x:-44,y:-96,skew:0,rot:6,scale:.42},()=>gpu(k,{spin:0}));k.text('(EMPTY)',-50,-26,{size:26,font:N,weight:700,rot:6,fill:'#5a3210',small:true});
}
function anything(k){
  const second=k.t>=10.5,a=second?10.5:9.5;
  k.bg(second?RED:GOLD);k.rays(840,470,second?'#ff4055':'#ffdc5e',{count:16,speed:.06});k.layer({alpha:.16},()=>k.halftone('#000',{gap:30,r:11,angle:1.2}));
  k.layer({x:930,y:mix(980,676,k.p(a-.12,a+.24,'back')),scale:1.14,rot:(1-k.p(a,a+.35))*12},()=>second?carton(k):pc(k));
  if(second){slab(k,'JUST THE',336,196,{size:92,start:a+.03,rot:-4});slab(k,'BOX?',360,320,{size:128,start:a+.1,rot:-4})}
  else{slab(k,"GRANDMA'S",350,206,{size:84,start:a+.03,rot:-4,face:'#ffffff',edge:'#fff'});slab(k,'GAMING PC?',376,312,{size:84,start:a+.1,rot:-4,face:'#ffffff',edge:'#fff'})}
  const q=k.p(a+.42,a+.6,'expoOut');
  if(k.t>a+.42)k.layer({x:350,y:536,scale:mix(2.4,1,q)*(1+.02*k.wave(6)),rot:-7,alpha:clamp(q*2)},()=>{burst(k,0,0,186,second?GOLD:RED,{points:20,inner:.84,rot:k.t*30});slab(k,'CASH!',0,38,{size:108,face:second?RED:'#ffffff',edge:'#ffffff',side:'#3c0209'})});
  k.burst(350,532,a+.44,{color:second?GOLD:'#fff',r0:190,r1:360,width:16,count:18});
  bulbs(k);
}
function lockup(k){
  floorGlow(k,470,340);rain(k,{n:26,speed:520});
  host(k,1050,1330,2.8,{motion:'celebrate',from:11.45,emotion:'triumphant'});
  k.layer({x:430,y:310,scale:k.tween(11.5,11.8,1.5,1,'expoOut'),rot:-4},()=>{
    slab(k,'CASH',-110,-24,{size:166});burst(k,216,-92,92,RED,{rot:k.t*40});slab(k,'4',213,-40,{size:140,face:'#ffffff',side:'#3c0209',edge:'#ffffff'});slab(k,'COMPUTE',0,124,{size:122});
  });
  ribbon(k,'Old chips. New money.',430,566,600,{h:78,size:56,rot:-3,scale:k.p(11.5,11.7,'back')});
  k.confetti(11.5,{x:470,y:360,count:70,power:1000,colors:[GOLD,'#fff3a8',RED,'#ffffff']});bulbs(k);
}
const DEAD=14.2;
function payout(k){
  const dead=k.t>=DEAD,q=k.p(12.75,13.1,'back'),n=Math.max(0,Math.ceil(9*(1-k.p(13.35,DEAD-.05,'linear'))));
  k.bg(dead?'#1b1718':'#26060a');if(!dead){k.bg(k.rad(640,360,900,'#a80d22','#26060a',BLACK));k.rays(640,360,'#ff2a3f',{count:18,speed:.05,alpha:.3})}
  (dead?(...a)=>k.actor('h',a[1],a[2],a[3],{shadow:false,...a[4]}):host)(k,1096,1190,2.4,{motion:dead?'shrug':'present',from:dead?DEAD:12.7,emotion:dead?'nervous':'triumphant'});
  k.layer({x:466,y:mix(-400,366,q),scale:.93,rot:-3+(dead?-5*k.p(DEAD,DEAD+.3,'bounce'):k.wave(.8)*.8)},()=>{
    k.rr(-444,-232,904,484,10,'#00000080');k.rr(-456,-244,904,484,10,dead?'#cfcac2':'#fff6d8',{stroke:dead?'#77716a':'#b86f07',width:6});k.rr(-436,-224,864,444,4,null,{stroke:dead?'#8f8981':GOLD,width:7});
    for(let i=0;i<22;i++)k.arc(-4,60,40+i*17,-90,90,{stroke:'#b86f07',width:1.4,alpha:.13});
    k.text('CASH 4 COMPUTE',-408,-160,{size:42,font:F,weight:400,align:'left',fill:dead?'#6e6862':RED,small:true});k.text('PAY: YOU!',400,-160,{size:42,font:N,weight:700,align:'right',fill:'#2a1712',small:true});k.rect(-408,-138,808,4,'#2a1712');
    k.text('$9,999,999',-4,-20,{size:134,font:F,weight:400,fill:dead?'#6e6862':'#1a0f0c'});
    if(k.t>13)k.layer({y:62,scale:mix(1.8,1,k.p(13,13.2,'expoOut'))},()=>{k.rect(-404,-46,800,84,dead?'#5e5954':RED);k.text('IN COMPUTE CREDITS',-4,20,{size:68,font:F,weight:400,fill:'#ffffff',max:770})});
    k.text('Expires in 9 seconds',-404,170,{size:46,font:N,weight:700,align:'left',fill:'#2a1712'});
    k.rr(180,118,216,82,10,'#15100f');k.text('0:0'+n,288,184,{size:66,font:'DejaVu Sans Mono',weight:700,fill:dead?'#ff5a4a':'#ffcf3d',quiet:true});
    if(dead)k.layer({x:-10,y:-20,rot:-10,scale:mix(2.6,1,k.p(DEAD,DEAD+.14,'expoOut'))},()=>{k.rr(-330,-92,660,176,16,'#cfcac2',{stroke:'#d3122b',width:16});k.rr(-310,-72,620,136,8,null,{stroke:'#d3122b',width:5});k.text('EXPIRED',0,42,{size:128,font:F,weight:400,fill:'#d3122b'})});
  });
  k.legal('*Measured in cloud seconds. Credits redeemable for watching a progress bar. We will also be keeping the box. Grandma says no.',{fill:'#ffe9b0',size:18,y:692,maxWidth:1180});
  bulbs(k);
}

export default defineAd({
  id:'cash-4-compute',title:'Cash 4 Compute',tagline:'Old chips. New money.',seconds:15,
  cast:{h:{name:'Host',rig:rig('0512_athletic_formal')}},
  draw(k){
    if(k.on(0,2))open(k);else if(k.on(2,5.25))gotChips(k);else if(k.on(5.25,6.75))beauty(k);else if(k.on(6.75,9.5))weigh(k);else if(k.on(9.5,11.5))anything(k);else if(k.on(11.5,12.75))lockup(k);else payout(k);
    k.wipe(2,{type:'bars',colors:[GOLD,RED],dur:.4});k.wipe(5.25,{type:'iris',color:BLACK,dur:.36});k.wipe(6.75,{type:'slide',color:GOLD,dur:.36});k.wipe(9.5,{type:'bars',colors:[RED,GOLD],dur:.36});
  },
  sound(s){
    const drums={kick:'x..x..x.x..x..x.',clap:'....X.......X...',cow:'x.x.xx.xx.x.xx.x',hat:'xxxxxxxxxxxxxxxx',tamb:'..x...x...x...x.'};
    s.music({bpm:120,chords:'F F Bb C',drums,parts:[{voice:'brass',pattern:'x..x....x.x.....',octave:4,gain:.5},{voice:'bass',pattern:'x.xx..x.x.xx..xx',octave:2,mode:'fifth',gain:.55},{voice:'organ',pattern:'..x...x...x...x.',octave:4,gain:.22,pan:.3}],
      melody:[{voice:'brass',gain:.5,notes:'C5:2 C5:1 D5:1 F5:4 -:2 A5:2 G5:2 F5:2 C5:2 C5:1 D5:1 F5:2 A5:2 C6:6 -:2'}]},{from:0,to:5.25,gain:.55,fadeOut:.04});
    s.music({bpm:120,chords:'Dm Bb',drums:{},parts:[{voice:'pluck',pattern:'x.x.x.x.',octave:5,mode:'arp',gain:.4},{voice:'strings',pattern:'x.......',length:8,gain:.5}],melody:[{voice:'bell',gain:.35,notes:'A5:4 F5:4 D6:4'}]},{from:5.25,to:6.75,gain:.38});
    s.music({bpm:120,chords:'F F# G G# A Bb',beatsPerChord:1,drums,parts:[{voice:'brass',pattern:'x.x.',octave:4,gain:.5},{voice:'bass',pattern:'xxxx',octave:2,mode:'root',gain:.5}]},{from:6.75,to:9.5,gain:.52,fadeOut:.03});
    s.music({bpm:120,chords:'Bb C',drums,parts:[{voice:'brass',pattern:'x...X.......X...',octave:4,gain:.55},{voice:'bass',pattern:'x.xx..x.x.xx..xx',octave:2,mode:'fifth',gain:.5}]},{from:9.5,to:11.5,gain:.52,fadeOut:.03});
    s.music({bpm:120,chords:'F',drums:{},melody:[{voice:'brass',gain:.6,notes:'C5+E5:1 C5+E5:1 F5+A5:2 C5+F5:2 A4+F5+A5+C6:6'},{voice:'bass',gain:.6,notes:'C3:2 F2:2 C3:2 F2:6'},{voice:'bell',gain:.3,notes:'-:6 F6:6'}]},{from:11.5,to:13,gain:.55,fadeOut:.2});
    s.music({bpm:120,chords:'F',drums:{cow:'x.......'},melody:[{voice:'pluck',gain:.4,notes:'F4:2 C4:2 F4:2 C4:2 F4:2 C4:2'}]},{from:13,to:DEAD,gain:.22,fadeOut:.02});
    s.music({bpm:120,chords:'F',melody:[{voice:'brass',gain:.5,notes:'F4:1 E4:1 Eb4:4'}]},{from:14.28,to:15,gain:.3,fadeOut:.15});
    s.q('gameshow_jackpot',0,{gain:.3,to:1.8,fadeOut:.4});s.q('impact_boom',.62,{gain:.3});s.q('commercial_pop',.8,{gain:.4});
    s.q('drawer_metal',2.08,{gain:.5});s.q('door_open_creak',2.98,{gain:.25,rate:2.2});s.q('impact_crash',3.2,{gain:.35});s.q('commercial_sparkle',4.35,{gain:.45});
    s.q('fabric_rustle',5.4,{gain:.4});s.q('commercial_sparkle',5.65,{gain:.45});s.q('gameshow_wheel_tick',6.95,{gain:.4,rate:.9});s.q('gameshow_wheel_tick',7.95,{gain:.4,rate:1.4});s.q('impact_metal_clang',PASS,{gain:.35,to:PASS+.8,fadeOut:.3});s.q('crowd_gasp',PASS+.05,{gain:.35});s.q('gameshow_jackpot',PASS+.1,{gain:.3,to:9.5});
    for(const t of [9.94,10.94]){s.q('gameshow_correct',t,{gain:.3,rate:1.4,to:t+.5,fadeOut:.2});s.q('glass_clink',t,{gain:.45});s.q('drawer_open',t+.06,{gain:.4,rate:1.4})}
    s.q('commercial_whoosh_in',12.7,{gain:.35});s.q('impact_thud',13.02,{gain:.45});for(let i=0;i<8;i++)s.q('light_switch',13.4+i*.1,{gain:.4,rate:1+i*.05});s.q('gameshow_wrong',DEAD,{gain:.45,to:14.95});s.q('impact_slap',DEAD+.04,{gain:.5});
  }
});
