// THE GREAT RECLAIM: a natural history of the wild suitcase, spoiled by its camera crew.
import {defineFilm,art,ease,clamp,mix,rnd,TAU} from '../cine.mjs';
import * as W from '../../shows/carry-on/world.mjs';
import {createCanvas} from '../browser-canvas.mjs';
import * as SS from '../../substandard-art.mjs';
import * as C1 from '../../shows/carry-on/ep1-art.mjs';
import * as C2 from '../../shows/carry-on/ep2-art.mjs';
import * as C3 from '../../shows/carry-on/ep3-art.mjs';
import * as C4 from '../../shows/carry-on/ep4-art.mjs';
import * as D1 from '../../shows/dead-weight/ep1-art.mjs';
import * as A from './wild-baggage-art.mjs';
import {bag,sky,ground,plant,leaves,dust,motes,lens} from './wild-baggage-art.mjs';

const RED='#c23b33',BLUE='#2f7fc0',GREEN='#3f8a57',BLACK='#3b4550',PINK='#c65a86';
const CREAM='#fff1cf';
const cache={};const once=(n,f)=>cache[n]??=f();
const mop=()=>once('mop',SS.mopBucket),brief=()=>once('brief',SS.briefcase),carousel=()=>once('car',W.carousel),abroad=()=>once('abroad',C3.abroad),mouth=()=>once('mouth',()=>C3.beltMouth(300,330)),slats=()=>once('slats',()=>C3.slats(19)),sign=()=>once('sign',D1.wetSign),open=()=>once('open',C1.openCase),tent=()=>once('tent',A.tent);

// ---- creatures and crew ----
// The newborn: a briefcase with very large eyes.
function baby(k,x,y,s,{rot=0,look=0,lookY=0,hop=0,scared=0}={}){
  k.ellipse(x,y+2,62*s,8*s,'#1a100840');
  k.layer({x,y:y-hop,rot,scale:s},()=>{k.art(brief(),0,0);
    const open=(k.t%3.1)<.12?.1:1;
    for(const e of [-23,23]){k.ellipse(e,-50,17,Math.max(2,(19+scared*5)*open),'#fffdf5',{stroke:'#1b2229',width:3});if(open>.5){k.circle(e+look*6,-48+lookY*6,11-scared*5,'#1b2229');k.circle(e+look*6-4,-53,3.6,'#fff')}}
  });
}
// The mop bucket. It hunts. angry eyes on the bucket, the mop is the tongue.
function bucket(k,x,y,s,{rot=0,eyes=true,chomp=0,flip=false}={}){
  k.ellipse(x,y+3,70*s,10*s,'#0006');
  k.layer({x,y,rot,sx:flip?-s:s,sy:s},()=>{k.art(mop(),0,0);
    if(eyes)for(const e of [-27,27]){k.ellipse(e,-84-chomp*6,15,12,'#fff6a0',{stroke:'#1b2229',width:3});k.circle(e+4,-82-chomp*6,6,'#1b2229');k.line([[e-e*.75,-110],[e+e*.6,-99]],'#1b2229',7)}
    for(let i=0;i<7;i++)k.poly([[-52+i*15,-64],[-44+i*15,-48+chomp*16],[-37+i*15,-64]],'#fffaf0',{stroke:'#1b2229',width:2});
  });
}
// Matthew, disguised as a suitcase. Kyle, as himself, with the camera.
function crew(k,id,x,y,s,{motion='auto',emotion,disguise=false,camera=false,rot=0,flip=false,from=0}={}){
  k.actor(id,x,y,s,{motion:camera&&motion==='auto'?'hold-low':motion,emotion,rot,flip,from,shadow:rot===0});
  k.layer({x,y,rot,scale:s},()=>{
    if(disguise){k.art(once('dis',()=>W.suitcase('#7a5a2a')),0,-92,{scale:1.42});
      k.rr(-52,-205,104,46,4,'#fffaf0',{stroke:'#1b2229',width:3});k.text('BAG',0,-171,{size:34,fill:'#a3241d',quiet:true});
      k.line([[-62,-150],[-30,-132],[-52,-118]],'#4fa35c',5);k.ellipse(-48,-140,20,7,'#4fa35c')}
    if(camera)lens(k,flip?-12:12,-188,.62,{flip});
  });
}

// ---- backdrops ----
function savanna(k,{tod=0,hz=330,pan=0,sun,plants=true}={}){
  sky(k,{tod,hz,pan,sun:sun??[960,hz-110,88]});ground(k,{tod,hz,pan});
  if(plants)for(const [x,s] of [[140,.55],[520,.34],[1010,.46],[1500,.6]]){const px=((x-pan*.7)%1800+1800)%1800-220;plant(k,px,hz+34*s+6,s)}
}
function haze(k,y0,y1,amt=4){const c=k.ctx,s=Math.hypot(c.getTransform().a,c.getTransform().b),cv=c.canvas;c.save();c.setTransform(1,0,0,1,0,0);for(let y=y0;y<y1;y+=6){const h=Math.ceil(6*s),yy=Math.floor(y*s);c.drawImage(cv,0,yy,cv.width,h,Math.sin(y*.19+k.t*5)*amt*s,yy,cv.width,h)}c.restore()}
function warm(k,a=.6){k.grade('golden',a)}
const bars=(k,r=2.2)=>k.letterbox(r,'#050302');

// ---- the herd ----
// Perspective stampede toward the lens. time drives positions so it can be frozen.
function herd(k,time,{hz=250,n=46,speed=.62,focus=3.4,cam=0,camY=0,from=1.5,to=9.5,hop=1}={}){
  const list=Array.from({length:n},(_,i)=>{const span=to-from,d=from+((((rnd(i,1)*span-time*speed*(.8+rnd(i,4)*.4))%span)+span)%span);return {i,d,x:(((i*.618034)%1)-.5)*5.2+(rnd(i,2)-.5)*.4}}).sort((a,b)=>b.d-a.d);
  const draw=o=>{const {i,d,x}=o,s=3.5/d,sx=640+(x*560-cam)/d*1.6,ground_=hz+(820+camY)/d,up=Math.abs(Math.sin(time*5+i*2.1))*46*s*hop;
    if(sx<-200||sx>1480)return;
    k.ellipse(sx,ground_,66*s,10*s,'#1a100855');
    if(d<5)dust(k,sx,ground_,{n:5,w:120*s,size:36*s,seed:i,alpha:.5,speed:.35});
    const col=A.COLORS[i%A.COLORS.length];
    bag(k,sx,ground_-up,s,{color:col,rot:Math.sin(time*5+i*2.1)*9*hop,handle:i%5===0?.7:0,look:Math.sin(i),blink:i,shadow:false,tag:i%9===4?'MINE':undefined})};
  const far=list.filter(o=>o.d>focus+2.4),mid=list.filter(o=>o.d<=focus+2.4&&o.d>=focus-1.1),near=list.filter(o=>o.d<focus-1.1);
  k.plate(()=>far.forEach(draw),{blur:4});mid.forEach(draw);if(near.length)k.plate(()=>near.forEach(draw),{blur:7});
}

// Two soft round holes in black, made once.
function binoMask(){const c=createCanvas(1280,720),x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,1280,720);x.globalCompositeOperation='destination-out';
  for(const cx of [455,825]){const g=x.createRadialGradient(cx,350,0,cx,350,335);g.addColorStop(0,'#000');g.addColorStop(.94,'#000');g.addColorStop(1,'#0000');x.fillStyle=g;x.beginPath();x.arc(cx,350,335,0,TAU);x.fill()}return c}
// ---- cards ----
function fieldCard(k,u){
  k.layer({x:mix(1700,1005,ease.expoOut(clamp((u-.2)/.8))),y:250,rot:2},()=>{
    k.rr(-215,-190,430,380,6,'#f6ecd2',{stroke:'#5c3a1f',width:4});k.rect(-199,-174,398,348,null,{stroke:'#8a6a45',width:2});
    k.text('FIELD GUIDE  No. 1',0,-137,{size:21,font:'Cardo',fill:'#8a5a2a'});
    k.text('The Common Black',0,-86,{size:43,font:'Cardo',fill:'#24180c',max:380});
    k.text('Valisa identica',0,-48,{size:28,font:'Cardo',italic:true,weight:400,fill:'#5c3a1f'});
    k.line([[-160,-26],[160,-26]],'#8a6a45',2);
    [['Population','all of them'],['Markings','none'],['Call','clunk'],['Yours?','no']].forEach(([a,b],i)=>{const y=14+i*40,al=clamp((u-1.1-i*.45)/.25);k.text(a,-178,y,{size:23,font:'Lora',fill:'#8a5a2a',align:'left',alpha:al});k.text(b,178,y,{size:25,font:'Lora',italic:true,fill:'#24180c',align:'right',alpha:al})});
  });
}
function hud(k,label){k.text(label,70,110,{size:24,font:'Courier 10 Pitch',fill:'#fff',align:'left',shadow:[0,2,4,'#000']})}

// ======== shots ========
const shots=[];const shot=(from,to,fn)=>shots.push({from,to,fn});

// 1. Cold open: an eye, very close, through grass.
shot(0,3.6,(k,u)=>{
  savanna(k,{tod:0,hz:430,plants:false});
  k.plate(()=>{plant(k,200,480,1);plant(k,1120,500,1.3)},{blur:12});
  const wake=ease.out(clamp((u-1.1)/.5)),z=1+u*.035;
  k.cam({x:640,y:360,zoom:z},()=>bag(k,640,1180,9,{color:RED,lid:.06+wake*.94*(u>2.5&&u<2.65?.1:1),look:u>2.1?.8:-.3,shadow:false}));
  k.plate(()=>{leaves(k,40,800,1.5);leaves(k,1260,820,1.3)},{blur:9});
  motes(k);warm(k,.55);k.grain(.1);bars(k);k.fade(0,.7);
});
// 2. It emerges from the rubber curtain and yawns with its whole handle.
shot(3.6,7.5,(k,u)=>{
  const out=ease.inOut(clamp((u-.2)/1.8));
  k.stage3d({x:640+u*14,y:360,focus:1000,aperture:26},[
    {z:2600,draw:()=>sky(k,{tod:.2,hz:470,sun:[1040,250,100]})},
    {z:1700,draw:()=>{ground(k,{tod:.2,hz:430});plant(k,120,470,.9);plant(k,1180,480,1.1)}},
    {z:1020,draw:()=>{k.art(mouth(),330,640,{scale:1.25});}},
    {z:1000,draw:()=>{k.rr(130,590,1400,80,40,'#4a5258',{stroke:'#1b2229',width:4});k.art(slats(),830,628,{scale:1.3,sx:1});
      const hand=u>2.3?ease.back(clamp((u-2.3)/.7))*1.25:0;
      bag(k,mix(300,760,out),600-Math.abs(Math.sin(u*7))*8*(1-out),2.1,{color:RED,handle:hand,look:u<1.5?-1:u<2.3?1:0,lid:u>2.4?.12:1,rot:Math.sin(u*7)*3*(1-out)})}},
    {z:988,draw:()=>{if(out<.55){k.layer({clip:[130,240,205,380]},()=>k.art(mouth(),330,640,{scale:1.25}))}}},
    {z:640,draw:()=>{leaves(k,120,900,1.2);leaves(k,1220,900,1)}}
  ]);
  dust(k,800,610,{alpha:.25,w:400});motes(k);warm(k,.5);k.grain(.09);bars(k);
});
// 3. Binoculars find the herd. Then they find the crew.
shot(7.5,11,(k,u)=>{
  const pan=ease.inOut(clamp((u-.4)/1.2))*640;
  k.cam({x:640+pan,y:380,zoom:1.12},()=>{
    savanna(k,{tod:.6,hz:310,sun:[1500,150,60]});
    [[260,560,1,BLUE],[430,540,.8,BLACK],[620,575,1.15,GREEN]].forEach(([x,y,s,c],i)=>bag(k,x+u*14,y,s,{color:c,blink:i,look:1}));
    crew(k,'m',1150,720,1.15,{disguise:true,motion:u>1.9?'present':'auto',emotion:'nervous'});
    crew(k,'k',1400,720,1.15,{camera:true,emotion:'excited',motion:u<1.8?'big-wave':'hold-low',flip:true});
    plant(k,1275,735,.75);
  });
  warm(k,.35);
  // two-circle mask
  k.ctx.drawImage(once('mask',binoMask),0,0,1280,720);
  k.line([[610,350],[670,350]],'#000a',2);k.line([[640,332],[640,368]],'#000a',2);for(let i=-6;i<=6;i++)if(i)k.line([[640+i*22,345],[640+i*22,355]],'#000a',2);
});
// 4. Titles: the herd against the sunset.
shot(11,16,(k,u)=>{
  sky(k,{tod:2,hz:520,sun:[640,420-u*14,190],hall:true,pan:u*20});
  k.rect(0,520,1280,220,'#1a0c14');
  k.plate(()=>{plant(k,110,540,1.5);plant(k,1190,540,1.2);
    for(let i=0;i<9;i++){const x=((i*170+u*55)%1500)-120;bag(k,x,540-Math.abs(Math.sin(u*4+i))*14,.62+rnd(i)*.45,{color:BLUE,handle:i%3===1?.8:0,rot:Math.sin(u*4+i)*5,eyes:0,shadow:false})}},{silhouette:'#1a0c14'});
  k.kinetic('THE GREAT RECLAIM',640,215,{start:11.4,size:84,maxWidth:1220,font:'Cardo',weight:700,fill:CREAM,by:'char',style:'blur',stagger:.06,tracking:4,shadow:[0,4,18,'#2a0a20']});
  k.line([[640-330*ease.out(clamp((u-1.6)/.8)),248],[640+330*ease.out(clamp((u-1.6)/.8)),248]],CREAM,2);
  k.text('a natural history of the wild suitcase',640,296,{size:34,font:'Cardo',italic:true,weight:700,fill:'#3a0c1c',alpha:clamp((u-1.9)/.6),shadow:[0,0,10,'#fff1cf']});
  k.flare(640,420-u*14,{color:'#ffb060',alpha:.35});k.grain(.1);bars(k,mix(2.2,2.39,clamp(u)));k.fade(15.6,16,{out:true});
});
// 5. Specimens.
shot(16,21.6,(k,u)=>{
  k.stage3d({x:640+u*10,y:360,z:u*18,focus:1000,aperture:30},[
    {z:2400,draw:()=>sky(k,{tod:1,hz:430,sun:[200,150,70]})},
    {z:1600,draw:()=>{ground(k,{tod:1,hz:420});plant(k,100,480,1);plant(k,800,460,.7)}},
    {z:1000,draw:()=>{[0,1,2].forEach(i=>bag(k,150+i*225,590,1.55,{color:BLACK,look:Math.sin(u*1.7+i*.2),blink:0}))}},
    {z:700,draw:()=>leaves(k,-40,860,1.1)}
  ]);
  warm(k,.4);fieldCard(k,u);k.grain(.08);bars(k);k.fade(16,16.4);
});
// 6. The great migration, head on through a very long lens.
shot(21.6,25.6,(k,u)=>{
  const sh=ease.out(clamp(u/3))*3;
  k.cam({x:640,y:360,zoom:1.04+u*.015,shake:sh},()=>{sky(k,{tod:1.7,hz:250,sun:[640,170,150]});ground(k,{tod:1.7,hz:250});herd(k,k.t*.8,{focus:mix(6,3,ease.inOut(clamp((u-1)/2)))})});
  haze(k,200,330,5);warm(k,.55);k.grain(.1);bars(k,2.39);
});
// 7. Side tracking: the crew joins in.
shot(25.6,29,(k,u)=>{
  const pan=u*420;
  k.cam({shake:4},()=>{
    savanna(k,{tod:1.7,hz:300,pan:pan*.6,sun:[640,190,110]});
    k.plate(()=>{for(let i=0;i<12;i++){const x=((i*210+u*230)%2000)-300;bag(k,x,520-Math.abs(Math.sin(u*5+i))*40,.9,{color:A.COLORS[(i+2)%8],rot:12,look:1,blink:i})}},{blur:3});
    k.ghosts(()=>{const t=k.t-25.6;
      crew(k,'m',440+t*40,690-Math.abs(Math.sin(t*6))*30,1.05,{disguise:true,motion:'haul',emotion:'excited',rot:8});
      crew(k,'k',830+t*55,690-Math.abs(Math.sin(t*6+1.4))*34,1.05,{camera:true,emotion:'excited',rot:7});
    },{count:1,gap:.09,fade:.4});
    k.plate(()=>{for(let i=0;i<5;i++){const x=((i*370+u*560)%1900)-300;bag(k,x,800-Math.abs(Math.sin(u*5+i))*50,2,{color:A.COLORS[i],rot:14,look:1,handle:.4,shadow:false})}},{blur:10});
    dust(k,640,690,{n:30,w:1200,size:90,alpha:.45});
  });
  for(let i=0;i<26;i++)k.rect(1280-((k.t*1900+rnd(i)*1800)%1800),70+rnd(i,2)*560,120+rnd(i,3)*180,2,'#fff8e0',{alpha:.22});
  warm(k,.5);k.grain(.1);bars(k,2.39);
});
// 8. Bullet time: the stampede freezes and the camera goes round it.
shot(29,35.6,(k,u)=>{
  const frozen=29*.8,thaw=clamp((u-6)/.6),orbit=Math.sin(ease.inOut(clamp(u/6))*Math.PI*1.5),time=u<6?frozen+u*.012:frozen+.07+(u-6)*1.6;
  k.cam({x:640,y:360,zoom:1.12+.06*Math.sin(clamp(u/6)*Math.PI),rot:orbit*4},()=>{
    sky(k,{tod:1.8,hz:270,sun:[640-orbit*170,170,130],pan:orbit*120});ground(k,{tod:1.8,hz:270,pan:orbit*200});
    k.plate(()=>herd(k,time,{hz:270,n:30,cam:orbit*520,focus:4.2,from:2.4,hop:1.6}),{alpha:1});
    const fall=thaw*thaw*420;
    crew(k,'m',390-orbit*130,590+fall,.95,{disguise:true,motion:'flail',from:29,emotion:'nervous',rot:-24+orbit*14+thaw*40});
    crew(k,'k',890-orbit*210,560+fall,.95,{camera:true,motion:'float',from:29,emotion:'excited',rot:18+orbit*16-thaw*50});
    // suspended: one lens cap, one sandwich
    k.layer({x:660-orbit*300,y:200+fall,rot:u*14},()=>{k.ellipse(0,0,30,30,'#1b2229',{stroke:'#8b9aa3',width:4});k.ellipse(0,0,17,17,'#3b4550')});
    k.art(once('sw',W.sandwich),560-orbit*380,420+fall,{scale:1.7,rot:-u*11});
    for(let i=0;i<50;i++){const q=.5+rnd(i,7);k.circle(rnd(i,8)*1500-110-orbit*260*q,150+rnd(i,9)*500,2+q*3,'#ffe6b8',{alpha:.7})}
  });
  if(u<6){k.grade('bleach',.45);k.grade('golden',.35)}else warm(k,.5);
  k.flare(640-orbit*170,170,{color:'#ffd9a0',alpha:.3});
  k.grain(.1);bars(k,2.39);
  if(u>6){const a=clamp((u-6.25)/.3);k.rect(0,0,1280,720,'#000',{alpha:a})}
});
// 9. Time-lapse: the crew waits from dawn to night to dawn.
shot(35.6,41.6,(k,u)=>{
  const q=ease.inOut(clamp(u/6)),tod=q*4.02,hour=Math.floor(q*31)+1;
  savanna(k,{tod,hz:360,sun:[((q*2.3*1500)%1600)-160,260-Math.sin((q*2.3%1)*Math.PI)*190,56],pan:0});
  k.rr(130,520,1020,60,30,'#4a5258',{stroke:'#1b2229',width:4});
  // bags streaking past
  for(let i=0;i<9;i++){const x=((i*137+u*(900+i*90))%1300)+30;for(let g=3;g>=0;g--)bag(k,x-g*44,545,.72,{color:A.COLORS[i%8],eyes:g?0:1,shadow:false,blink:i,sx:g?1.25:1,look:1});}
  k.art(tent(),280,690,{scale:1.05*ease.back(clamp(u/.5))});
  const step=Math.floor(u*5),poses=['auto','shrug','think','impatient','nod','surprised','concerned','dance'];
  crew(k,'m',690+(rnd(step,3)-.5)*90,706,.88,{disguise:true,motion:poses[step%8],from:35.6+step/5,emotion:'exhausted'});
  crew(k,'k',960+(rnd(step,4)-.5)*120,706,.88,{motion:poses[(step+3)%8],from:35.6+step/5,emotion:'excited'});
  for(let i=0;i<Math.floor(q*14);i++)k.art(once('can',SS.can),1090+(i%5)*26,700-Math.floor(i/5)*34,{scale:.3});
  const night=clamp(1-Math.abs(tod-3));k.rect(0,0,1280,720,'#0a1030',{alpha:night*.38});
  k.layer({x:1110,y:165},()=>{k.circle(0,0,56,'#f6ecd2',{stroke:'#5c3a1f',width:5});k.arc(0,0,42,0,(q*31*30)%360,{stroke:'#8a5a2a',width:5});k.line([[0,0],[Math.sin(q*31*TAU)*40,-Math.cos(q*31*TAU)*40]],'#24180c',5);k.line([[0,0],[Math.sin(q*31*TAU/12)*26,-Math.cos(q*31*TAU/12)*26]],'#24180c',7)});
  hud(k,'TIME-LAPSE');k.text('HOUR '+String(hour).padStart(2,'0'),70,146,{size:30,font:'Courier 10 Pitch',fill:'#fff',align:'left',quiet:true,shadow:[0,2,4,'#000']});
  k.grain(.09);bars(k);
});
// 10. Courtship: up goes the handle.
shot(41.6,45.6,(k,u)=>{
  const h=ease.inOut(clamp((u-.5)/2.4))*1.55;
  k.stage3d({x:640,y:mix(440,300,ease.inOut(clamp((u-.5)/2.6))),z:u*30,focus:1000,aperture:34},[
    {z:2400,draw:()=>sky(k,{tod:2,hz:480,sun:[640,300,170]})},
    {z:1600,draw:()=>{ground(k,{tod:2,hz:450});plant(k,100,500,1.1);plant(k,1200,490,1)}},
    {z:1350,draw:()=>bag(k,1030,590,1.3,{color:PINK,lash:true,look:-1,blink:2})},
    {z:1000,draw:()=>bag(k,520,640,2,{color:GREEN,handle:h*(1+(u>3?Math.sin(u*16)*.03:0)),look:1,rot:Math.sin(u*5)*3*clamp(u-2)})},
    {z:620,draw:()=>{leaves(k,60,900,1);leaves(k,1250,920,.9)}}
  ]);
  motes(k,{color:'#ffc0d0'});k.grade('dream',.45);warm(k,.3);k.grain(.08);bars(k);
});
// 11. Split screen: her, him, and Kyle's notes.
shot(45.6,49,(k,u)=>{
  const slide=(1-ease.expoOut(clamp(u/.6)))*500;
  k.split([
    {pts:[[0,0],[500,0],[400,720],[0,720]],draw:()=>k.layer({x:-slide},()=>{savanna(k,{tod:2,hz:420,plants:false});bag(k,225,640,2.3,{color:PINK,lash:true,look:u<1.2?-.2:.9,lookY:u<1.2?0:.8,lid:u>2?.55:1})})},
    {pts:[[500,0],[900,0],[820,720],[400,720]],draw:()=>k.layer({y:slide},()=>{savanna(k,{tod:2.1,hz:420,pan:500,plants:false});bag(k,650,650,2,{color:GREEN,handle:1.2+Math.sin(u*8)*.2,look:-.8,rot:Math.sin(u*8)*5})
      for(let i=0;i<4;i++){const a=(u*.6+i*.25)%1;k.text('♥',560+i*55+Math.sin(u*3+i)*12,420-a*260,{size:30+i*6,fill:'#ff6a8a',alpha:1-a,quiet:true})}})},
    {pts:[[900,0],[1280,0],[1280,720],[820,720]],draw:()=>k.layer({x:slide},()=>{k.rect(700,0,600,720,'#e9dcb8');for(let y=90;y<720;y+=42)k.line([[800,y],[1280,y]],'#c4a878',2);
      k.text('KYLE\'S NOTES',1060,130,{size:30,font:'Cardo',fill:'#5c3a1f'});
      ['handle: up','wheels: nice','lady: looking','me: crying'].forEach((r,i)=>k.text(r.slice(0,Math.floor(clamp((u-.3-i*.5)/.45)*r.length)),925,215+i*56,{size:27,font:'Courier 10 Pitch',fill:'#24180c',align:'left',quiet:u<.75+i*.5}));
      crew(k,'k',1070,1140,1.6,{emotion:'excited',motion:'think'})})}
  ],{gap:10,color:'#1a0c08'});
  warm(k,.3);k.grain(.08);bars(k);
});
// 12. Matthew has a bigger handle.
shot(49,54.6,(k,u)=>{
  const up=ease.elastic(clamp((u-.4)/1.3)),pick=ease.inOut(clamp((u-2.7)/1.4));
  k.cam({x:640,y:mix(360,370,pick),zoom:1+ease.inOut(clamp((u-2.6)/2.6))*.14},()=>{
    savanna(k,{tod:2.05,hz:340,sun:[640,240,130]});
    bag(k,230,640,1.6,{color:GREEN,handle:1.1*(1-pick*.8),look:1,angry:pick});
    const top=mix(470,110,up);
    k.line([[700,520],[700,top]],'#c9d3d8',14);k.line([[700,(520+top)/2],[700,top]],'#8b9aa3',8);k.rr(662,top-20,76,24,10,'#3b4550',{stroke:'#1b2229',width:3});
    crew(k,'m',640,690,1.12,{disguise:true,motion:u<2.7?'present':'shy',from:u<2.7?49:51.7,emotion:u<2.7?'confident':'nervous'});
    bag(k,mix(1060,850,pick),645-Math.abs(Math.sin(u*8))*14*(pick>0&&pick<1),1.6,{color:PINK,lash:true,look:-1,rot:-pick*9});
    for(let i=0;i<7;i++){const a=((u-2.9)*.7+i*.19)%1;if(u>2.9)k.text('♥',750+Math.sin(i*4+u*2)*120,520-a*380,{size:28+i*5,fill:'#ff6a8a',alpha:1-a,quiet:true})}
  });
  k.grade('dream',.35);warm(k,.35);k.grain(.08);bars(k);
});
// 13. Matthew would like to be just friends. She takes it well.
shot(54.6,57.4,(k,u)=>{
  const go=ease.inOut(clamp((u-1.6)/1.1));
  k.stage3d({x:640,y:360,focus:mix(1000,1500,ease.inOut(clamp((u-1.4)/.6))),aperture:48},[
    {z:2400,draw:()=>sky(k,{tod:2.3,hz:470,sun:[300,330,120]})},
    {z:1500,draw:()=>{ground(k,{tod:2.3,hz:420});plant(k,1400,540,1.5);bag(k,mix(720,1200,go),600,1.55,{color:PINK,lash:true,look:1});bag(k,mix(520,1000,go),615,1.6,{color:GREEN,handle:.8,look:1})}},
    {z:1000,draw:()=>crew(k,'m',300,1040,2.1,{disguise:true,motion:'shrug',from:54.6,emotion:'nervous'})}
  ]);
  k.grade('dream',.3);warm(k,.3);k.grain(.08);bars(k);
});
// 14a. Birth.
shot(57.4,60.4,(k,u)=>{
  const out=ease.bounce(clamp((u-.8)/.9));
  k.cam({x:640,y:390,zoom:1.05+u*.04},()=>{
    savanna(k,{tod:.15,hz:330,sun:[640,250,120]});
    bag(k,230,610,1.6,{color:GREEN,look:1,lookY:.6});bag(k,1050,615,1.6,{color:PINK,lash:true,look:-1,lookY:.7,lid:.65});
    k.art(open(),640,610,{scale:1.75});
    if(u>.7)baby(k,mix(640,800,out),mix(450,632,out),1.15,{rot:(1-out)*-60,look:u>2?-1:0,lookY:u>2?-.5:0});
    k.burst(660,520,57.4+.85,{color:'#fff8d0',count:16,r0:60,r1:240,dur:.6});
  });
  k.godrays(640,0,{alpha:.25});warm(k,.45);bars(k);k.fade(57.4,58);
});
// 14b. The father has questions. Dolly zoom.
shot(60.4,63.2,(k,u)=>{
  const v=k.vertigo(ease.inOut(clamp((u-.3)/1.9)),{from:1100,to:430});
  k.stage3d({...v,y:390,aperture:8},[
    {z:1900,draw:()=>k.layer({x:640,y:390,scale:2.4},()=>k.layer({x:-640,y:-390},()=>{savanna(k,{tod:.3,hz:350,sun:[900,250,70]});[180,420,880,1100].forEach((x,i)=>bag(k,x,480,.55,{color:A.COLORS[i],look:-Math.sign(x-640)}))}))},
    {z:1000,draw:()=>bag(k,640,700,3.6,{color:GREEN,look:u<1?.7:0,lookY:u<1?1:0,eyes:1+ease.out(clamp((u-1)/1))*.22})}
  ]);
  warm(k,.3);k.grade('horror',ease.out(clamp((u-.6)/1.5))*.35);k.grain(.12);bars(k);
});
// 15. Camera-trap stills.
const STILLS=[
  [63.2,'01:14:07','',k=>{}],
  [64.9,'02:30:51','',k=>{k.art(once('sw',W.sandwich),600,665,{scale:2});crew(k,'k',660,1010,1.9,{motion:'pickup',from:-1,emotion:'excited'});k.art(once('sw',W.sandwich),690,500,{scale:2.4,rot:-18})}],
  [66.6,'03:02:19','',k=>{crew(k,'m',560,790,1.35,{motion:'celebrate',from:-.9,disguise:true,emotion:'triumphant'});baby(k,1010,640,.9,{look:-1})}],
  [68.3,'03:02:20','',k=>{crew(k,'m',520,790,1.35,{motion:'celebrate',from:-.9,disguise:true,emotion:'triumphant'});baby(k,860,650,.9,{look:1,scared:1});bucket(k,1090,690,1.7,{chomp:1})}]
];
shot(63.2,70.2,(k)=>{
  let i=0;while(i<3&&k.t>=STILLS[i+1][0])i++;const [at,stamp,,draw]=STILLS[i],age=k.t-at;
  k.atTime(at+.4,()=>{
    k.cam({x:640,y:360,zoom:1.04,rot:-1.2},()=>{sky(k,{tod:3,hz:330,sun:[180,140,40]});ground(k,{tod:2.7,hz:330});plant(k,150,420,.9);plant(k,1120,400,.6);draw(k)});
    k.grade('noir',.85);k.rect(0,0,1280,720,k.rad(640,480,760,'#fff6','#0000','#000c'));k.grain(.3);
  });
  k.rect(0,0,1280,58,'#000');k.text('TRAIL CAM 02',210,40,{size:27,font:'Courier 10 Pitch',align:'left',fill:'#ffd23f',quiet:true});k.text(stamp+'   12°C   CARPET',1240,40,{size:27,font:'Courier 10 Pitch',align:'right',fill:'#fff',quiet:true});
  k.text('frame '+(i+1)+' of 4',640,40,{size:24,font:'Courier 10 Pitch',fill:'#aaa',quiet:true});
  if(age<.14&&i>0)k.rect(0,58,1280,662,'#fff',{alpha:.7*(1-age/.14)});
});
// 16. Night vision: the hunter.
function nvHud(k,label){k.rect(30,70,1220,520,null,{stroke:'#7dff9a55',width:2});k.line([[610,330],[670,330]],'#aaffbb88',2);k.line([[640,300],[640,360]],'#aaffbb88',2);hud(k,label);k.text('◉ REC',1180,110,{size:24,font:'Courier 10 Pitch',fill:'#caffd4',align:'right',quiet:true})}
function nvFinish(k){k.grade('nightVision',.92);k.grain(.3);k.scanlines(.14);k.vignette(.85)}
shot(70.2,73.8,(k,u)=>{
  const bx=mix(1200,880,ease.inOut(clamp(u/3.4)));
  k.cam({x:640+u*26,y:380,zoom:1.08},()=>{
    savanna(k,{tod:1,hz:320,sun:[200,130,40]});
    baby(k,450,600,1.3,{look:-.4,lookY:.8});bag(k,260,565,1.2,{color:PINK,lash:true,lid:.06});
    bucket(k,bx,650,1.5,{eyes:false,rot:-4+Math.sin(u*4)*2});
    plant(k,1010,720,1.1,{fill:'#4a6a3a'});
  });
  nvFinish(k);
  k.cam({x:640+u*26,y:380,zoom:1.08},()=>{A.eyeshine(k,bx,650-126,1.5,{gap:27});A.eyeshine(k,450,535,1.3,{r:6,gap:23})});
  nvHud(k,'NIGHT VISION · 03:02');
});
shot(73.8,78.2,(k,u)=>{
  k.cam({x:640,y:360,zoom:1.02+u*.012},()=>{
    savanna(k,{tod:1,hz:300,sun:[1100,120,40],pan:300});
    plant(k,640,760,2.4,{fill:'#3f5f32'});
    crew(k,'m',390,900,1.6,{disguise:true,motion:u>2.2?'arms-folded':'auto',emotion:'deadpan'});
    crew(k,'k',920,900,1.6,{camera:true,emotion:'concerned',flip:true});
    leaves(k,640,830,1.7,{spread:1.2,n:15});
  });
  nvFinish(k);nvHud(k,'NIGHT VISION · 03:03');
});
// 17. Slow motion: the strike, and the first rule broken.
shot(78.2,85,(k,u)=>{
  // slow motion: everything is driven by a clock that all but stops mid air
  const s=u<1.4?u*.9:u<5.2?1.26+(u-1.4)*.2:2.02+(u-5.2)*1.2,lunge=clamp(s/2.4),dive=clamp((s-.55)/1.8);
  k.cam({x:640,y:370,zoom:1.06+clamp(u/6)*.1,rot:-5*ease.inOut(clamp(u/2))},()=>{
    savanna(k,{tod:3,hz:330,sun:[640,150,100]});
    baby(k,290,570,1.35,{look:1,scared:1,hop:Math.abs(Math.sin(s*6))*10});
    bucket(k,mix(1180,560,ease.inOut(lunge)),660-Math.sin(lunge*Math.PI)*290,1.75,{rot:-38*Math.sin(lunge*Math.PI*.8),chomp:clamp(s)});
    k.ghosts(()=>{const d=clamp(((k.t-78.2<1.4?(k.t-78.2)*.9:1.26+(k.t-79.6)*.2)-.55)/1.8);
      crew(k,'m',mix(60,540,ease.out(d)),700-Math.sin(d*Math.PI*.8)*190,1.05,{disguise:true,motion:'flail',from:78.2,emotion:'angry',rot:mix(10,62,d)})},{count:u<5.2?2:0,gap:.22,fade:.45});
    // mop water, hanging in the air
    for(let i=0;i<70;i++){const a=rnd(i,51),b=rnd(i,52),x=mix(1100,400,lunge)+(a-.3)*560,y=330+(b-.5)*330+s*s*16,r=3+rnd(i,53)*9;if(s>.3){k.ellipse(x,y,r*.8,r,'#aee4ff',{alpha:.85});k.circle(x-r*.25,y-r*.3,r*.25,'#fff')}}
  });
  k.grade('cold',.5);k.spot([[640,330,760]],{dark:.55});k.flare(640,150,{alpha:.35});k.grain(.1);bars(k,mix(2.2,2.6,ease.inOut(clamp(u))));
  k.text('SLOW MOTION · 1000 fps',70,120,{size:22,font:'Courier 10 Pitch',fill:'#cfe8ff',align:'left'});
});
// 18. In the food chain.
shot(85,90,(k,u)=>{
  const w=Math.sin(u*9)*Math.max(0,1-u*.15);
  k.cam({x:640,y:370,zoom:1.04+u*.02,shake:u<.3?8:0},()=>{
    savanna(k,{tod:2.9,hz:330,sun:[1050,160,70]});
    // Matthew, head first
    k.actor('m',430,230,1.15,{rot:180+w*6,motion:'flail',from:85,shadow:false,emotion:'nervous'});
    bucket(k,430,640,2.3,{chomp:Math.abs(Math.sin(u*5)),rot:w*4});
    baby(k,700,590,1.1,{look:-1,lookY:-.3});
    crew(k,'k',990,700,1.2,{camera:true,emotion:'excited',flip:true});
  });
  k.grade('night',.3);k.spot([[440,400,620],[980,400,460]],{dark:.45});k.grain(.1);bars(k);
});
// 19. The family charges.
shot(90,93.2,(k,u)=>{
  const hit=1.0,a=ease.in(clamp(u/hit)),b=clamp((u-hit)/1.6);
  k.cam({x:640,y:370,zoom:1.05,shake:u>hit&&u<hit+.5?14:0},()=>{
    savanna(k,{tod:3.6,hz:330,sun:[200,250,90]});
    bucket(k,620+b*580,625-Math.sin(Math.min(1,b*1.4)*Math.PI)*260,1.7,{rot:ease.out(b)*200,chomp:.2});
    if(u>hit){for(let i=0;i<34;i++){const an=-Math.PI*rnd(i,61),v=260+rnd(i,62)*520,q=u-hit;k.ellipse(600+Math.cos(an)*v*q,560+Math.sin(an)*v*q+620*q*q,6,11,'#aee4ff')}
      crew(k,'m',mix(700,830,ease.out(b)),655,1.05,{disguise:true,motion:'celebrate',from:91,emotion:'triumphant'});
      k.art(sign(),1140,520,{scale:1.7*ease.back(clamp((u-hit-.6)/.4))})}
    [[GREEN,2.1,0],[PINK,1.9,-190],[BLACK,1.5,-330]].forEach(([c,s,off],i)=>bag(k,mix(-240,470+off,a)-ease.out(b)*120,630,s,{color:c,angry:1,rot:u<hit?14:0,look:1,lash:i===1,handle:i===0?.5:0}));
    baby(k,mix(100,640,ease.out(b)),640,.9,{look:1,hop:Math.abs(Math.sin(u*9))*30});
    k.burst(610,540,90+hit,{color:'#fff6c0',count:18,r0:80,r1:380,width:12});dust(k,600,690,{n:24,w:700,size:80});
  });
  warm(k,.3);k.grain(.1);bars(k);
});
// 20. Accepted into the herd, and onto the belt.
shot(93.2,99.6,(k,u)=>{
  const ride=u*92;
  k.stage3d({x:640+ease.inOut(clamp(u/6))*90,y:360,z:ease.inOut(clamp(u/6))*120,focus:1000,aperture:20},[
    {z:2400,draw:()=>sky(k,{tod:4.1,hz:470,sun:[1100,320,110]})},
    {z:1500,draw:()=>{ground(k,{tod:4.1,hz:420});plant(k,200,490,1);plant(k,900,460,.8)}},
    {z:1010,draw:()=>k.art(mouth(),1210,625,{scale:1.35})},
    {z:1000,draw:()=>{k.rr(-200,575,1460,76,38,'#4a5258',{stroke:'#1b2229',width:4});k.art(slats(),540-((ride%72)),614,{scale:1.25});
      const x=ride-60;
      bag(k,x+560,585,1.35,{color:GREEN,look:1});bag(k,x+390,585,1.3,{color:PINK,lash:true,look:-1});baby(k,x+255,585,.85,{look:-1});
      crew(k,'k',x+110,585,.9,{motion:'big-wave',emotion:'excited'});crew(k,'m',x-80,585,.9,{disguise:true,emotion:'warm',motion:'salute',from:94});
      for(const [dx,dy] of [[134,-205],[-56,-112]]){k.layer({x:x+dx,y:585+dy,rot:Math.sin(k.t*3+dx)*9},()=>{k.rr(-30,-16,62,34,5,'#fffaf0',{stroke:'#1b2229',width:2});k.text('HERD',1,9,{size:19,fill:'#a3241d',quiet:true})})}}},
    {z:985,draw:()=>k.layer({clip:[1100,190,290,440]},()=>k.art(mouth(),1210,625,{scale:1.35}))},
    {z:700,draw:()=>{leaves(k,-20,920,1)}}
  ]);
  motes(k);warm(k,.55);k.grain(.09);bars(k);
});
// 21. The apex predator: the little rubber curtain.
shot(99.6,102.2,(k,u)=>{
  const v=ease.in(clamp(u/2.4));
  k.cam({x:640,y:360,zoom:1+v*3.1},()=>{
    k.rect(0,0,1280,720,k.lin(0,0,0,720,'#f2c98a','#8a5f38'));
    k.art(mouth(),640,650,{scale:1.75});k.rr(-100,640,1480,110,40,'#4a5258',{stroke:'#1b2229',width:4});
    crew(k,'m',540,650,.72,{disguise:true,emotion:'nervous',motion:'auto'});crew(k,'k',750,650,.72,{motion:'celebrate',emotion:'excited',from:99.6});
  });
  k.rect(0,0,1280,720,'#000',{alpha:ease.in(clamp((u-1.7)/.8))});warm(k,.3*(1-v));bars(k);
});
// 22. Elsewhere.
shot(102.2,108.6,(k,u)=>{
  const x=mix(470,610,u/6.4);
  k.cam({x:640,y:360,zoom:mix(1,1.05,ease.inOut(clamp(u/5)))},()=>{
    k.art(abroad(),640,765);
    k.art(once('keith',C3.hatted),mix(960,1050,u/6.4),590,{scale:1.25});k.art(once('norm',C2.normalCase),mix(150,215,u/6.4),595,{scale:1.2});
    crew(k,'m',x,640,1.05,{disguise:true,emotion:u<4.6?'exhausted':'shy',motion:u>4.6?'shy':'auto',from:106.8});
    crew(k,'k',x+240,640,1.05,{emotion:'warm',motion:u>2.6?'point-left':'auto',from:104.8});
    baby(k,x+405,600,.7,{look:-1});
  });
  k.grade('technicolor',.25);k.grain(.08);bars(k);k.fade(102.2,102.9);k.fade(108.2,108.6,{out:true});
});
// 23. Credits over the night's last trail-camera frame.
shot(108.6,116,(k)=>{
  k.bg('#0d0904');
  savanna(k,{tod:3,hz:420,sun:[1060,160,60]});[BLUE,RED,GREEN,PINK,BLACK].forEach((c,i)=>bag(k,((i*300+k.t*45)%1500)-100,610,1.1,{color:c,blink:i,lid:i%2?.08:1}));k.rect(0,0,1280,720,'#0d0904',{alpha:.55});
  k.credits(['THE GREAT RECLAIM','','Narrated in a whisper','Camera ................ Kyle','Also camera ...... Kyle','Bait ................... Matthew','Mop bucket ......... as itself','','No suitcase was claimed','in the making of this film.'],108.6,116,{size:32});
  bars(k);
});
// 24. The narrator has a small request.
shot(116,120,(k,u)=>{
  k.art(carousel(),640,720);
  k.rr(100,470,1080,96,48,'#4a5258',{stroke:'#1b2229',width:4});k.art(slats(),640,515,{scale:1.05});
  for(let i=0;i<3;i++){const x=330+i*310+u*34;bag(k,x,512,1.35,{color:BLACK,lid:u>2.6&&i===1?1:0,eyes:u>2.6&&i===1?1:0,look:0})}
  k.grade('cold',.25);k.spot([[640,400,640]],{dark:.5});k.grain(.1);bars(k);k.fade(119.4,120,{out:true});
});

const narr=(from,to,text)=>({from,to,who:null,text}),say=(who,from,to,text)=>({who,from,to,text});
const LINES=[
    narr(.5,3.5,'Dawn. Carousel Four. Something stirs.'),
    narr(3.9,7.3,'The wild suitcase. Unclaimed, and unafraid.'),
    say('k',7.8,9.4,'I can see them!'),say('m',9.5,11,'Shh. Be luggage.'),
    narr(16.3,19.1,'Ninety-four percent of all bags.'),narr(19.2,21.5,'Told apart by: nothing.'),
    narr(21.8,25.4,'Twice a year comes the great migration.'),
    say('m',25.8,28.8,'Get closer! They can\'t see us!'),
    narr(29.6,32.4,'They can see them.'),say('k',32.7,35,'I\'m in the migration!'),
    narr(36,38.8,'The crew waits. Patience is vital.'),narr(39,41.5,'They brought one sandwich.'),
    narr(41.8,45.4,'Dusk. He raises his handle as high as it goes.'),
    say('k',45.8,48.6,'She\'s checking out his wheels.'),
    say('m',49.3,51.4,'Watch. Bigger handle.'),narr(51.7,54.4,'She has chosen the cameraman.'),
    say('m',54.8,57.2,'I\'m not ready for luggage.'),
    narr(57.6,60.3,'By morning, a newborn. A briefcase.'),narr(60.6,63,'The father has questions.'),
    narr(63.5,66.2,'Trail cameras capture rare behaviour.'),narr(68.4,70.1,'And one other thing.'),
    narr(70.4,73.6,'The mop bucket has not fed since Terminal Two.'),
    say('k',73.9,75.7,'Should we help?'),say('m',75.9,78.1,'We never interfere.'),
    say('m',78.6,80.4,'NOT THE BABY!'),
    say('k',85.4,87.4,'Great footage, Matty.'),narr(87.6,89.9,'Matthew is now in the food chain.'),
    narr(93.4,96.3,'For this, the herd takes them in.'),narr(96.5,99.5,'The herd is flying somewhere else.'),
    say('k',99.8,101.5,'Best shoot ever!'),
    say('m',102.8,105,'Nobody will ever claim us.'),say('k',105.2,106.8,'I claim you.'),say('m',107,108.5,'...Shut up.'),
    narr(116.3,119.6,'If anyone has seen my bag, it is black.')
  ];
export default defineFilm({
  id:'wild-baggage',title:'THE GREAT RECLAIM',tagline:'Some of them will never be claimed.',seconds:120,
  cast:{m:W.cast.m,k:W.cast.k},
  lines:LINES,
  draw(k){
    const s=shots.find(s=>k.t>=s.from&&k.t<s.to)??shots.at(-1),nar=LINES.some(l=>!l.who&&k.t>=l.from&&k.t<l.to);
    k.captionStyle=nar?{fill:CREAM,bg:'#1c1206b0',size:32,y:674}:{y:674};
    s.fn(k,k.t-s.from);
  },
  sound(s){
    s.bed('amb_outdoor_park',0,120,.1);
    // theme: a gentle natural-history waltz
    const theme=(from,to,gain,extra={})=>s.music({bpm:96,beatsPerChord:3,chords:'D Bm G A',parts:[{voice:'strings',pattern:'x...........',octave:3,length:11,gain:.45},{voice:'pluck',pattern:'....x...x...',octave:4,gain:.28},{voice:'bass',mode:'root',pattern:'x...........',octave:2,length:8,gain:.5}],melody:[{voice:'whistle',notes:'F#5:8 A5:4 B5:8 F#5:4 G5:8 D5:4 E5:12',loop:true,gain:.38}],...extra},{from,to,gain,fadeIn:.3,fadeOut:.5});
    theme(.3,11,.34);
    s.music({bpm:96,beatsPerChord:3,chords:'D G A D',drums:{tom:'x.....x.x...'},parts:[{voice:'brass',pattern:'x.....x.x...',octave:3,length:5,gain:.3},{voice:'strings',pattern:'x...........',octave:4,length:11,gain:.4}],melody:[{voice:'brass',notes:'D5:4 F#5:4 A5:4 B5:8 G5:4 A5:4 C#6:4 E6:4 D6:12',gain:.45}]},{from:11,to:21.4,gain:.5,fadeOut:.6});
    s.music({bpm:128,chords:'Bm G D A',drums:{tom:'x.xx..x.x.xx.xxx',boom:'x...............',shaker:'xxxxxxxxxxxxxxxx'},parts:[{voice:'strings',pattern:'x.x.x.x.x.x.x.x.',octave:4,mode:'arp',gain:.4},{voice:'bass',mode:'root',pattern:'x..x..x.x..x..x.',octave:2}],melody:[{voice:'brass',notes:'B4:6 D5:6 F#5:4 G5:8 F#5:4 E5:4 A5:6 F#5:6 D5:4 E5:16',loop:true,gain:.4}]},{from:21.4,to:29,gain:.62});
    s.music({bpm:60,chords:'Bm G',parts:[{voice:'choir',pattern:'x...............',octave:4,length:16,gain:.6},{voice:'sub',mode:'root',pattern:'x...............',octave:2,length:16}]},{from:29,to:35,gain:.4,fadeIn:.2});
    s.music({bpm:150,chords:'D G A G',drums:{wood:'x...x...x...x...'},parts:[{voice:'marimba',pattern:'x.x.x.x.x.x.x.x.',mode:'arp',octave:5}]},{from:35.6,to:41.5,gain:.34});
    s.music({bpm:104,beatsPerChord:3,chords:'F Dm Bb C',parts:[{voice:'pluck',pattern:'....x...x...',octave:4,gain:.35},{voice:'bass',mode:'root',pattern:'x...........',octave:2,length:6},{voice:'strings',pattern:'x...........',octave:4,length:11,gain:.35}],melody:[{voice:'whistle',notes:'A5:8 C6:4 A5:8 F5:4 D6:8 Bb5:4 C6:12',loop:true,gain:.3}]},{from:41.6,to:51.4,gain:.4});
    theme(51.8,54.6,.34);
    s.music({bpm:80,chords:'D G',parts:[{voice:'bell',pattern:'x...x...x...x...',mode:'arp',octave:5,gain:.4},{voice:'pad',pattern:'x...............',length:16,octave:4}]},{from:57.4,to:60.3,gain:.4});
    s.music({bpm:60,chords:'Dm',parts:[{voice:'sub',mode:'root',pattern:'x.......x.......',octave:2,length:6},{voice:'strings',pattern:'x...............',octave:3,length:16,gain:.25}]},{from:70.2,to:78.2,gain:.4,fadeIn:1});
    s.music({bpm:60,chords:'Dm Bb',parts:[{voice:'choir',pattern:'x...............',octave:4,length:16,gain:.6},{voice:'strings',pattern:'x...x...x...x...',octave:3,gain:.4}]},{from:79.2,to:84.6,gain:.55});
    s.music({bpm:132,chords:'D A D D',drums:{snare:'x.x.xxxx',boom:'x.......'},parts:[{voice:'brass',pattern:'x..x..x.',octave:4,gain:.4}]},{from:90,to:93,gain:.5});
    theme(93.2,101.6,.42);
    s.music({bpm:84,chords:'G A D D',parts:[{voice:'uke',pattern:'x...x.x.',octave:4,gain:.35},{voice:'bass',mode:'root',pattern:'x.......',octave:2,length:6}]},{from:102.4,to:106.8,gain:.34});
    theme(108.4,116,.45);
    s.music({bpm:90,chords:'D',melody:[{voice:'bell',notes:'A5:3 F#5:3 D5:10',gain:.5}]},{from:118.6,to:120,gain:.3});
    for(const [r,t,gain=.45,rate=1] of [
      ['commercial_pop',1.6,.4],['paper_rustle',3.8],['reverse_swell',5.3,.35],['camera_click',7.6],['riser_short',10,.35],['impact_boom',11.3,.35],
      ['paper_rustle',16.2],['camera_click',17.3,.3],['camera_click',17.75,.3],['camera_click',18.2,.3],['camera_click',18.65,.3],
      ['riser_short',20.3,.4],['impact_thud',21.6],['footsteps_walk',21.9,.55,.7],['footsteps_walk',24.6,.55,.8],['whoosh_fast',25.6],['impact_thud',27.2,.35],
      ['sub_drop',29,.5],['reverse_swell',33.6,.4],['impact_crash',35,.45],
      ['whoosh_fast',35.6],['commercial_pop',35.9],['gameshow_wheel_tick',37,.2],['gameshow_wheel_tick',39.5,.2],
      ['music_romantic_swell',42,.3],['commercial_sparkle',44.3,.35],['commercial_pop',45.7],['whoosh_fast',49.4],['commercial_sparkle',51.8],['music_sad_trombone',56.2,.3],
      ['cork_pop',58.2,.6],['impact_thud',58.7,.3],['music_suspense_stab',61,.3],
      ['camera_click',63.2,.7],['camera_click',64.9,.7],['camera_click',66.6,.7],['camera_click',68.3,.7],['music_suspense_stab',68.4,.4],
      ['water_slosh',71,.2],['water_slosh',76.2,.15],['riser_short',77,.4],
      ['whoosh_slow',78.4,.55,.6],['water_splash',80,.35,.55],['sub_drop',83,.4],['impact_crash',84.95,.5],['water_slosh',85.3,.3],['gameshow_wrong',88.8,.2,.7],
      ['footsteps_walk',90,.6,1.3],['impact_metal_clang',91,.5],['water_splash',91.1,.55],['commercial_pop',91.7],['camera_click',94.5,.2],
      ['riser_short',99.6,.4],['whoosh_slow',100.6,.5],['impact_thud',101.9,.5,.6],['commercial_sparkle',105.3,.3],
      ['light_switch',118.6,.4]
    ])s.q(r,t,{gain,rate});
  }
});
