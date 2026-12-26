// FULL CLINCH!!: a shouted cel-action power-up duel over the good stapler. It has been empty since March.
import {defineFilm,ease,mix,clamp,rnd,TAU} from '../cine.mjs';
import * as W from '../../shows/carry-on/world.mjs';
import {asset,place} from '../../assets/index.mjs';
import {aura,powerHair,impactStar,fist,paperStorm,staple,cracks,rubble} from './the-red-stapler-of-destiny-art.mjs';

const INK='#14101c',GOLD='#ffd92e',PINK='#ff4fa3';
const cap={fill:'#fff6a8',accent:'#7fe7ff',bg:'#14101ce6',size:34};
const run=(k,id,o)=>asset(id).run(k,o);
const lines=(k,x,y,o={})=>run(k,'shot.speed-lines',{x,y,...o});
const sfx=(k,text,x,y,size,at,{fill=GOLD,rot=-7,max=1180,end=1e9,jitter=5}={})=>{if(k.t<at||k.t>end)return;const u=ease.back(clamp((k.t-at)/.22)),j=Math.sin(k.t*47)*jitter;
  k.text(text,x+j,y+Math.cos(k.t*39)*jitter,{size,font:'Anton',weight:400,fill,stroke:INK,width:size*.16,rot,scale:u,max,quiet:true})};
// Flat cel backdrop: two-tone burst.
const burstBg=(k,a,b,x=640,y=360)=>{k.bg(a);k.rays(x,y,b,{count:22,speed:.015,r:1600})};
// actor plus optional aura and power hair.
function hero(k,id,x,y,s,{power=0,hair=0,motion='auto',from=0,emotion,flip=false,rot=0,shadow=true,col}={}){
  const c=col??(id==='m'?['#ff9a1f',GOLD,'#fffbd0']:['#b01d7a',PINK,'#ffd3ea']);
  aura(k,x,y+8,150*s,470*s,{colors:c,amp:power,seed:id==='m'?1:4});
  k.actor(id,x,y,s,{motion,from,emotion,flip,rot,shadow});
  if(hair>0)powerHair(k,x,y-374*s,s*1.05,{color:c[1],grow:hair,seed:id==='m'?3:9,wide:id==='m'?1:1.3});
}
const stapler=(k,x,y,s,{glow=1,rot=0}={})=>{if(glow){k.circle(x,y-18*s,75*s,k.rad(x,y-18*s,75*s,'#fff3a0'+'cc','#fff3a000'),{alpha:glow})}place(k,'prop.stapler',x,y,{scale:s,rot})};
const office=(k,{y=720,scale=1}={})=>{k.layer({x:640,y:360,scale},()=>k.layer({x:-640,y:-360},()=>place(k,'set.open-plan-office',640,y)))};
const desk=(k,x,y,s=1)=>place(k,'prop.office-desk',x,y,{scale:s});
// A hard ink frame for cartoon cels.
const celFrame=k=>{k.ctx.save();k.ctx.strokeStyle=INK;k.ctx.lineWidth=16;k.ctx.strokeRect(8,8,1264,704);k.ctx.restore()};

// 0-3.4 cold open: the good one, and two fists.
function cold(k){
  const z=mix(1,1.18,k.p(0,1.5,'out'));
  k.cam({x:640,y:390,zoom:z,shake:k.t>1.5?14*(1-k.p(1.5,2.6)):0},()=>{
    burstBg(k,'#2a1650','#3d2270',640,420);
    k.godrays(640,-60,{alpha:.45,spread:.9});
    k.rect(-200,500,1700,400,'#8a5a36',{stroke:INK,width:10});
    stapler(k,640,515,6);
    const u=k.p(1.1,1.5,'expoIn');
    if(k.t>1.1){fist(k,-300,330,mix(-200,490,u),430,{sleeve:'#5d7a4f'});fist(k,1580,300,mix(1480,790,u),405,{sleeve:'#b7792f',s:1.1})}
    if(k.t>1.5)impactStar(k,640,300,150*k.p(1.5,1.7,'back'),{fill:GOLD});
  });
  sfx(k,'THE GOOD ONE.',640,140,100,.25,{end:1.5,jitter:0,rot:0,fill:'#fff'});
  sfx(k,'MINE!',300,180,150,1.55,{rot:-12});sfx(k,'MINE!!',990,200,170,1.95,{rot:10,fill:PINK});
  lines(k,640,420,{start:1.5,count:60});
}
// 3.4-10 eyes in two slanted strips.
function eyes(k){
  k.bg(INK);
  const strip=(id,y0,flip,at,bg)=>{if(k.t<at)return;const d=(1-k.p(at,at+.3,'expoOut'))*(flip?1400:-1400),push=k.p(at,10,'linear')*.7;
    k.layer({x:d},()=>k.split([{pts:[[0,y0+20],[1280,y0-10],[1280,y0+275],[0,y0+305]],draw:()=>{burstBg(k,bg[0],bg[1],flip?300:980,y0+140);
      const s=5+push,x=flip?800:480,y=y0+(flip?125:150)+356*s;k.actor(id,x,y,s,{emotion:'suspicious',shadow:false,flip});
      lines(k,x,y0+140,{count:36,color:'#ffffffaa'})}}],{gap:14,color:'#fff'}))};
  strip('m',20,false,3.4,['#c2510f','#e0721a']);
  strip('k',318,true,6.2,['#8a1560','#b8247f']);
}
// 10-14.4 title, stapled together.
function title(k){
  const u=k.t-10;
  k.cam({x:640,y:360,shake:u<1.4?10*Math.max(0,1-Math.abs(u-1)*2):0},()=>{
    burstBg(k,'#e2301f','#ff5a2a');k.halftone('#00000030',{gap:30,r:11,angle:1.2});
    k.poly([[40,200],[1240,110],[1225,480],[60,560]],'#fdfaf0',{stroke:INK,width:14});
    k.kinetic('FULL CLINCH!!',640,390,{start:10.2,stagger:.06,by:'char',style:'slam',size:200,font:'Anton',weight:400,fill:'#e2301f',stroke:INK,width:16,maxWidth:1100});
    [[120,215,-4],[1165,145,-4],[130,530,-4],[1150,460,-4]].forEach(([x,y,r],i)=>{const at=11.2+i*.25;if(k.t>at){staple(k,x,y,1.7*mix(2.4,1,k.p(at,at+.12)),r+i*7,'#b9c2cf')}});
    if(k.t>11.9)k.text('a RizzTV office battle of unreasonable volume',640,478,{size:30,font:'Inter',weight:800,fill:INK,quiet:false});
    stapler(k,640,mix(-200,665,k.p(12.4,12.9,'bounce')),3.4,{glow:.6,rot:-5});
  });
}
// 14.4-18.2 versus card.
function versus(k){
  const side=(id,a,b,face)=>()=>{burstBg(k,a,b,640,300);hero(k,id,640,1120,2.35,{power:.55,emotion:face,shadow:false});lines(k,640,300,{count:24,color:'#ffffff88'})};
  run(k,'shot.versus-split',{start:14.4,left:side('m','#1d4fae','#2f6bd0','confident'),right:side('k','#a3241d','#cf3a2a','excited'),names:['MATTHEW','KYLE'],badge:'VS'});
  const tag=(t,x,at)=>{if(k.t<at)return;const u=ease.back(clamp((k.t-at)/.3));k.layer({x,y:70,scale:u,rot:-3},()=>{const w=k.measure(t,{size:30,weight:800})+40;k.rr(-w/2,-34,w,52,8,'#fdfaf0',{stroke:INK,width:6});k.text(t,0,3,{size:30,weight:800,fill:INK})})};
  tag('Has never refilled anything',320,15.3);tag('Once stapled a banana',960,16.3);
}
// 18.2-23.4 Matthew powers up: low Dutch angle, floor breaking.
function powerM(k){
  const u=k.p(18.4,22.6,'in');
  if(k.t<21.8){
    k.cam({x:640,y:390,zoom:mix(1,1.14,u),rot:-7*u,shake:3+12*u},()=>{
      office(k,{scale:1.3});k.rect(-300,-200,1900,1200,'#ff8a1a',{alpha:.3*u});
      cracks(k,640,690,u);rubble(k,640,690,u);
      paperStorm(k,{count:16,rise:90+u*200});
      hero(k,'m',640,700,1.28,{power:.25+.75*u,hair:k.p(19.8,21.2,'back'),motion:'triumphant',from:18.2,emotion:'angry'});
      desk(k,210,725,1.1);stapler(k,210,590,1.8,{glow:.8});
    });
    lines(k,640,330,{count:70,color:'#fff6a8'});
  }else{
    burstBg(k,'#ff9a1f',GOLD);const s=4.6+k.p(21.8,23.4,'linear')*.6;
    k.cam({x:640,y:360,shake:10},()=>{k.actor('m',640,390+350*s,s,{emotion:'angry',shadow:false});powerHair(k,640,390+350*s-374*s,s*1.05,{grow:1})});
    lines(k,640,390,{count:90});
  }
  sfx(k,'HAAAAAA',330,170,mix(70,160,u),18.6,{end:21.8,max:620});
  sfx(k,'AAAAAA!!!',1000,150,mix(40,140,u),20,{end:21.8,max:520,rot:9});
}
// 23.4-29 Kyle powers up bigger, pauses for a biscuit.
function powerK(k){
  const paused=k.t>=25.3&&k.t<26.6,u=paused?0:k.p(23.4,25.3,'out')*(k.t<26.6?1:0)+(k.t>=26.6?k.p(26.6,28.4,'out')*1.15:0);
  k.cam({x:640,y:380,zoom:paused?1.25:1+.08*u,rot:paused?0:6*u,shake:paused?0:4+13*u},()=>{
    office(k,{scale:1.3});k.rect(-300,-200,1900,1200,'#ff2f9a',{alpha:.28*u});
    cracks(k,640,690,u,{r:520,seed:3});rubble(k,640,690,u,{seed:5,count:20});if(!paused)paperStorm(k,{count:30,rise:140+u*240,seed:9});
    hero(k,'k',640,700,1.3,{power:u,hair:paused?0:k.p(26.8,27.8,'back'),motion:paused?'hold-low':'triumphant',from:paused?25.3:26.6,emotion:paused?'warm':'angry'});
    if(paused){k.circle(700,455,30,'#d9a45b',{stroke:INK,width:5});for(let i=0;i<5;i++)k.circle(690+rnd(i,2)*22,445+rnd(i,3)*20,4,'#5a3418')}
  });
  if(!paused)lines(k,640,330,{count:70,color:'#ffd3ea'});
  sfx(k,'HAAAAAAA',640,130,120,23.6,{end:25.3,fill:PINK,max:900});
  sfx(k,'(biscuit)',960,300,60,25.45,{end:26.6,jitter:0,fill:'#fff'});
  sfx(k,'AAAAAAAAA!!!!',640,140,170,26.7,{fill:PINK});
}
// 29-34 Linda has invoices.
function linda(k){
  const z=mix(1,1.12,k.p(29,34,'linear'));
  k.cam({x:640,y:390,zoom:z},()=>{
    office(k,{scale:1.2});
    k.rect(-100,-100,560,900,k.lin(0,0,460,0,'#ff9a1fcc','#ff9a1f00'));k.rect(820,-100,560,900,k.lin(1360,0,820,0,'#ff2f9acc','#ff2f9a00'));
    paperStorm(k,{count:18,cx:640,spread:760,rise:40});
    k.actor('l',640,820,1.35,{motion:'typing',emotion:'deadpan',shadow:false});
    desk(k,640,800,2.1);
    const rattle=Math.sin(k.t*60)*4;place(k,'prop.goose-mug',885+rattle,548,{scale:1.7});
    place(k,'prop.triplicate-forms',420,548,{scale:1.3});
  });
  sfx(k,'haaaaa',150,200,56,29.3,{fill:'#ffb45a',jitter:3});sfx(k,'AAAAAA',1130,240,64,30.1,{fill:PINK,jitter:3,rot:8,max:260});
}
// 34-37 dolly zoom on Matthew.
function vertigo(k){
  const u=k.p(34,36.8,'inOut');
  k.stage3d({x:640,y:360,...k.vertigo(u,{to:430})},[
    {z:1900,draw:()=>k.layer({x:640,y:360,scale:3},()=>k.layer({x:-640,y:-360},()=>place(k,'set.open-plan-office',640,720)))},
    {z:1000,draw:()=>hero(k,'m',640,960,1.7,{power:.35+.3*u,hair:1,emotion:'angry',shadow:false})}]);
  k.rect(0,0,1280,720,INK,{alpha:.25*u});lines(k,640,340,{count:30+Math.round(u*40),color:'#ffffffbb'});
}
// The clash, seen with every actor frozen at T and a camera we can swing.
function clashWorld(k,cam,T){
  const prog=clamp((T-37)/2.4),mx=mix(150,455,ease.in(prog)),kx=mix(1130,825,ease.in(prog)),lift=Math.sin(prog*Math.PI*.6)*110;
  k.stage3d({x:640+cam*240,y:360-Math.abs(cam)*40,z:(1-Math.abs(cam))*90,roll:cam*9},[
    {z:1900,draw:()=>{k.layer({x:640,y:360,scale:2.7},()=>k.layer({x:-640,y:-360},()=>place(k,'set.open-plan-office',640,720)));k.rect(-1500,-900,4300,2500,'#2b1455',{alpha:.6})}},
    {z:1500,draw:()=>paperStorm(k,{count:22,t:T,cx:640,spread:1100,seed:21,size:1.1})},
    {z:1000,draw:()=>{
      aura(k,mx,700-lift,170,520,{amp:1,seed:1});aura(k,kx,700-lift,190,540,{amp:1,colors:['#b01d7a',PINK,'#ffd3ea'],seed:4});
      impactStar(k,640,400-lift*.4,230*k.p(38.8,39.4,'back'),{fill:'#fff6c8'});
      k.atTime(T,()=>{hero(k,'m',mx,700-lift,1.2,{hair:1,motion:'point',from:37,emotion:'angry',rot:9,shadow:false});
        hero(k,'k',kx,700-lift,1.2,{hair:1,motion:'point-left',from:37,emotion:'angry',rot:-9,shadow:false})});
      stapler(k,640,400-lift*.4,3,{rot:Math.sin(T*9)*6});
    }},
    {z:720,draw:()=>{for(let i=0;i<10;i++)staple(k,640+(rnd(i,31)-.5)*1100+(i%2?1:-1)*120,360+(rnd(i,32)-.5)*520,.35+rnd(i,33)*.45,rnd(i,34)*360+T*90)}},
    {z:520,draw:()=>paperStorm(k,{count:6,t:T,cx:640,spread:900,seed:44,size:.8})}
  ]);
}
// 37-44.6 dash, then bullet time: the camera orbits, Linda does not stop.
function clash(k){
  const T=Math.min(k.t,39.4),orbit=k.t<39.4?-.6:k.keys([[39.4,-.6],[42.2,.75],[44.6,0]]);
  clashWorld(k,orbit,T);
  if(k.t<39.4){lines(k,0,0,{mode:'side',count:70});sfx(k,'HAAAAAA',300,160,110,37.2,{max:560});sfx(k,'HAAAAAA',980,180,110,37.5,{max:560,fill:PINK,rot:8})}
  else{
    // Linda strolls through frozen time with her mug.
    if(k.t>40.3){const x=k.p(40.3,44.4,'linear')*1700-180;k.actor('l',x,760,1.18,{motion:'walk',from:40.3,emotion:'deadpan',gaze:'camera'});place(k,'prop.goose-mug',x+62,500,{scale:1.3})}
    sfx(k,'CLINCH!!',640,150,150,39.45,{end:40.6,fill:'#fff'});
    k.letterbox(k.keys([[39.4,1.78],[40,2.39],[44.6,2.39]]));
  }
}
// 44.6-47.4 the blast is visible from space.
function space(k){
  const u=k.p(44.6,47.4,'out');
  k.cam({x:640,y:360,zoom:mix(1.5,1,u),shake:8*(1-u)},()=>{
    place(k,'set.planet-orbit',640,720,{cy:980,r:620});
    impactStar(k,640,370,40+150*u,{fill:'#fff6c8',edge:'#ff9a1f'});
    k.ring(640,370,44.7,{color:GOLD,r:620,dur:1.6,width:36});k.ring(640,370,45.3,{color:PINK,r:760,dur:1.8,width:26});
    for(let i=0;i<24;i++){const a=i/24*TAU+rnd(i,3),d=60+u*(300+rnd(i,4)*380);staple(k,640+Math.cos(a)*d,370+Math.sin(a)*d*.7,.5+rnd(i,5)*.5,i*40+k.t*120)}
  });
  sfx(k,'(very faintly) haaa',640,150,44,45.2,{jitter:1,rot:0,fill:'#fff'});
}
// 47.4-54.6 flashbacks, old film, 4:3.
function flashback(k){
  const second=k.t>=51;
  if(!second){const z=mix(1,1.2,k.p(47.4,51,'linear'));
    k.cam({x:640,y:390,zoom:z},()=>{place(k,'set.classroom');hero(k,'m',640,940,1.55,{motion:'hold-low',emotion:'shy'});
      k.layer({x:642,y:520,scale:2.2},()=>{k.line([[-6,20],[-6,-18],[10,-18],[10,14],[0,14],[0,-8]],INK,7);k.line([[-6,20],[-6,-18],[10,-18],[10,14],[0,14],[0,-8]],'#dfe6ee',3.5)});
      k.circle(640,515,100,k.rad(640,515,100,'#fff8c0aa','#fff8c000'))});
  }else{const z=mix(1.05,1.25,k.p(51,54.6,'linear'));
    k.cam({x:640,y:390,zoom:z},()=>{place(k,'set.home-kitchen');k.actor('l',600,720,1.05,{motion:'big-wave',from:51,emotion:'warm'});place(k,'prop.iced-cake',850,620,{scale:1.8})});}
  k.grade('sepia',.85);k.oldFilm(.8);k.letterbox(1.333);
  k.text(second?"KYLE'S FLASHBACK":"MATTHEW'S FLASHBACK",640,70,{size:40,font:'Anton',weight:400,fill:'#f6e3bf',stroke:INK,width:8});
}
// 54.6-61 final form and the grab.
function final(k){
  if(k.t<57.6){
    const face=(id,x,a,b,at)=>()=>{burstBg(k,a,b,x,360);const g=k.p(at,at+1,'back'),s=3.1;
      k.cam({x:640,y:360,shake:8},()=>{aura(k,x,760,300,900,{amp:g,colors:id==='m'?['#ff9a1f',GOLD,'#fffbd0']:['#b01d7a',PINK,'#ffd3ea']});k.actor(id,x,345+345*s,s,{emotion:'angry',shadow:false});
        powerHair(k,x,345+345*s-374*s,s*1.05,{color:id==='m'?'#fff':'#7fe7ff',grow:g,wide:id==='m'?1:1.3})});lines(k,x,330,{count:40})};
    k.split([{pts:[[0,0],[700,0],[580,720],[0,720]],draw:face('m',320,'#ff9a1f',GOLD,54.8)},{pts:[[700,0],[1280,0],[1280,720],[580,720]],draw:face('k',950,'#8a1560',PINK,55.6)}],{gap:16,color:INK});
    sfx(k,'FINAL FORM',330,150,90,55.4,{max:520,fill:'#fff'});sfx(k,'FINALER FORM',960,150,90,56.4,{max:520,fill:'#7fe7ff',rot:8});
  }else{
    const u=k.p(57.6,60.6,'in');
    k.kaleido(()=>{burstBg(k,'#2a1650','#ff5a2a');hero(k,'m',420,760,1.3,{power:1,hair:1,motion:'point',from:57.6,emotion:'angry'});hero(k,'k',860,760,1.3,{power:1,hair:1,motion:'point-left',from:57.6,emotion:'angry'})},{n:6,spin:u*1.1,zoom:1.35+u*.25});
    k.circle(640,360,170,'#2a1650',{stroke:GOLD,width:12});
    stapler(k,640,395,3.6+u*1.2,{rot:Math.sin(k.t*40)*5*u});
    fist(k,-200,420,520-(1-u)*90,370,{sleeve:'#5d7a4f'});fist(k,1480,380,765+(1-u)*90,350,{sleeve:'#b7792f'});
    sfx(k,'HAAAAAAAAAAAA',640,150,mix(90,170,u),57.8);
  }
  if(k.t>60.4)k.rect(0,0,1280,720,'#fff',{alpha:k.p(60.4,61)});
}
// 61-68.4 silence; Linda takes it.
function aftermath(k){
  const z=mix(1,1.08,k.p(61,68.4,'linear')),lx=k.keys([[61,1420],[62.6,665]]),has=k.t>=62.8;
  k.cam({x:640,y:385,zoom:z},()=>{
    office(k,{scale:1.2});k.rect(-200,-200,1700,1100,'#4a4355',{alpha:.3});cracks(k,330,690,1,{r:300});cracks(k,960,690,1,{r:300,seed:3});
    paperStorm(k,{count:20,cx:640,spread:640,rise:22,seed:13,size:.8});
    hero(k,'m',300,700,1.12,{hair:1-k.p(61.6,62.4),motion:has?'auto':'point',from:61,emotion:'nervous'});
    hero(k,'k',980,700,1.12,{hair:1-k.p(61.8,62.6),motion:has?'auto':'point-left',from:61,emotion:'nervous'});
    k.actor('l',lx,710,1.15,{motion:k.t<62.6?'walk':'hold-low',from:k.t<62.6?61:62.6,emotion:'deadpan',flip:false});
    if(has){const open=k.p(64,64.3,'back');stapler(k,lx,470,2.2,{glow:0});if(open>0)k.layer({x:lx+70,y:440,rot:-50*open},()=>k.rr(-140,-14,140,22,10,'#c23b33',{stroke:INK,width:5}))}
    else stapler(k,640,500,2.4,{glow:.5});
  });
  if(k.t>63.2&&k.t<64.1)sfx(k,'click.',lx,300,64,63.2,{fill:'#fff',jitter:0,rot:0});
  if(k.t<61.8)k.rect(0,0,1280,720,'#fff',{alpha:1-k.p(61,61.8)});
}
// 68.4-73.4 two blank faces, then the next war.
function blank(k){
  const lit=k.t>=71.6,s=3.4;
  const half=(id,x,bg)=>()=>{burstBg(k,lit?bg[0]:'#77707f',lit?bg[1]:'#857d8d',x,360);k.actor(id,x,350+345*s,s,{emotion:lit?'angry':'nervous',shadow:false,gaze:'camera'});if(lit)lines(k,x,330,{count:30})};
  k.split([{pts:[[0,0],[700,0],[580,720],[0,720]],draw:half('m',330,['#ff9a1f',GOLD])},{pts:[[700,0],[1280,0],[1280,720],[580,720]],draw:half('k',950,['#8a1560',PINK])}],{gap:16,color:INK});
  sfx(k,'HAAAAAAAAAA',640,160,150,71.7);
}
// 73.4-77 the drawer.
function drawer(k){
  const u=k.p(73.6,74.4,'back'),z=mix(1.25,1,k.p(73.4,74.6,'out'));
  k.cam({x:640,y:360,zoom:z},()=>{
    burstBg(k,'#1c2a3a','#22344a');k.actor('l',640,740,1.7,{motion:'auto',emotion:k.t>74.8?'triumphant':'deadpan',shadow:false});
    k.rect(-100,400,1500,400,'#8a5a36',{stroke:INK,width:10});
    k.layer({x:640,y:mix(380,440,u)},()=>{k.rr(-330,-20,660,170,12,'#4a2e1a',{stroke:INK,width:10});for(let i=0;i<90;i++)staple(k,-290+(i%15)*42+rnd(i,3)*8,10+Math.floor(i/15)*22+rnd(i,4)*6,.6,(rnd(i,5)-.5)*40)});
    k.circle(640,500,330,k.rad(640,500,330,'#ffe98a66','#ffe98a00'));
  });
  if(k.t>75.6){const s=ease.back(clamp((k.t-75.6)/.3));k.layer({x:1060,y:150,scale:s,rot:8},()=>{k.star(0,0,135,'#ffd92e',{points:16,inner:.78,stroke:INK,width:7});k.text('THE',0,-30,{size:38,font:'Anton',weight:400,fill:INK});k.text('END!!',0,44,{size:66,font:'Anton',weight:400,fill:'#e2301f'})})}
}

const shots=[[3.4,cold],[10,eyes],[14.4,title],[18.2,versus],[23.4,powerM],[29,powerK],[34,linda],[37,vertigo],[44.6,clash],[47.4,space],[54.6,flashback],[61,final],[68.4,aftermath],[73.4,blank],[99,drawer]];
export default defineFilm({
  id:'the-red-stapler-of-destiny',title:'FULL CLINCH!!',tagline:'One good stapler. Two grown men. No indoor voices.',seconds:77,
  cast:{m:W.cast.m,k:W.cast.k,l:W.cast.l},
  lines:[
    {from:3.8,to:6.1,who:'m',text:'That stapler chose me, Kyle.'},
    {from:6.6,to:9.8,who:'k',text:'It chose me first. It has my sticky note.'},
    {from:18.6,to:21.6,who:'m',text:'HAAAAAAAAAAAAAAA!!'},
    {from:23.6,to:25.2,who:'k',text:'HAAAAAAAAAAA!!'},
    {from:25.4,to:26.6,who:'k',text:'Hang on.'},
    {from:26.8,to:28.8,who:'k',text:'AAAAAAAAAAAAAAAAA!!'},
    {from:30.4,to:33.6,who:'l',text:'Some of us have invoices.'},
    {from:34.3,to:36.8,who:'m',text:'Then you leave me no choice.'},
    {from:41.4,to:44.2,who:'l',text:'Excuse me. Sorry. Just the kettle.'},
    {from:47.7,to:50.8,who:'m',text:'I was six. I was given one paperclip.'},
    {from:51.2,to:54.4,who:'k',text:"I've never had one. I think this is Linda's."},
    {from:64.5,to:68,who:'l',text:"It's been empty since March."},
    {from:69,to:71.5,who:'k',text:"...Who's got the good hole punch?"},
    {from:74.6,to:77,who:'l',text:'Nobody asks about the drawer.'}
  ],
  draw(k){
    k.captionStyle=cap;
    shots.find(([end])=>k.t<end)[1](k);
    // cuts hidden under slashes of ink
    for(const [at,c] of [[10,'#14101c'],[29,'#ff4fa3'],[47.4,'#f6e3bf'],[54.6,'#14101c']])k.wipe(at,{type:'bars',colors:[c],dur:.4});
    if(!(k.t>=47.4&&k.t<54.6))celFrame(k);
  },
  sound(s){
    const tune=id=>asset(id).tune;
    s.music(tune('music.horror-pulse'),{from:0,to:1.5,gain:.5});
    s.music(tune('music.action-ostinato'),{from:1.5,to:10,gain:.35});
    s.music(tune('music.musical-overture'),{from:10,to:14.4,gain:.35});
    s.music(tune('music.action-ostinato'),{from:14.4,to:25.3,gain:.45});
    s.music(tune('music.action-ostinato'),{from:26.6,to:29,gain:.55});
    s.music(tune('music.muzak-office'),{from:29,to:34,gain:.5});
    s.music(tune('music.epic-awakening'),{from:34,to:39.4,gain:.55});
    s.music(tune('music.muzak-office'),{from:40.3,to:44.6,gain:.4});
    s.music(tune('music.tender-piano'),{from:47.4,to:54.6,gain:.55});
    s.music(tune('music.epic-battle'),{from:54.6,to:61,gain:.55});
    s.music(tune('music.epic-triumph'),{from:71.6,to:73.4,gain:.5});
    s.music({bpm:120,chords:'C G C',melody:[{voice:'brass',notes:'G4:2 C5:2 E5:2 G5:2 -:2 C4+E5+C6:8',gain:.6}],drums:{}},{from:74.8,to:77,gain:.6});
    const q=(r,t,gain=.45,o={})=>s.q(r,t,{gain,...o});
    s.bed('amb_office',0,77,.35);
    q('whoosh_fast',1.1);q('impact_boom',1.5);q('impact_punch',1.95);
    q('whoosh_fast',3.4);q('whoosh_fast',6.2);q('music_suspense_stab',8.6,.35);
    for(let i=0;i<4;i++)q('impact_metal_clang',11.2+i*.25,.3,{rate:1.5});q('impact_thud',12.75);
    q('impact_boom',14.4,.4);q('commercial_pop',15.3);q('commercial_pop',16.3);
    q('riser_long',18.4);q('wind_storm',20,.4,{duration:3});q('hull_groan',20.5,.3);q('impact_crash',21.8,.4);
    q('riser_short',23.6);q('wind_storm',23.6,.35,{duration:1.6});q('impact_slap',25.6,.35);q('riser_short',26.7);q('impact_boom',27,.4);
    q('keyboard_typing',29.2,.5);q('keyboard_typing',31.6,.5);q('cup_set_down',33,.5);
    q('reverse_swell',35.3,.5);q('whoosh_slow',37.2);q('whoosh_fast',38.4);q('impact_boom',39.4,.5);q('sub_drop',39.6,.4);
    for(let t=40.6;t<44;t+=.55)q('footstep_carpet',t,.45);
    q('impact_boom',44.7,.45);q('reverse_swell',46,.3);
    q('riser_short',55);q('riser_short',56);q('riser_long',57.6,.5);q('impact_boom',60.6,.5);
    q('paper_rustle',61.4,.35);q('footstep_tile',61.5);q('footstep_tile',62);q('footstep_tile',62.5);
    q('light_switch',63.2,.7);q('clipboard_clack',64,.5);q('music_sad_trombone',67.8,.35);
    q('impact_punch',71.6,.45);q('drawer_open',73.6,.6);q('commercial_sparkle',74.4,.5);q('impact_thud',75.6,.4);
  }
});
