// DUST TO DUST: a floor-level survival thriller. A robot vacuum has had enough, and starts reclaiming everything Kyle drops. Then Kyle.
import {createCanvas} from '../browser-canvas.mjs';
import {defineFilm,ease,clamp,mix,rnd,TAU} from '../cine.mjs';
import * as N from '../../shows/nobody-asked/world.mjs';
import {asset,place} from '../../assets/index.mjs';
import {robotVacuum as vac,vacuumTop,floorboards,dust,dustBunny,crisp,glitterJar,glitterBurst,sensorHud,lockOn} from './dust-to-dust-art.mjs';

const AMBER='#ffb54a',BLUE='#4fd8ff',RED='#ff3b30';
const MONO='DejaVu Sans Mono';

// ---------- shared staging ----------
// The lounge seen from two inches up: far wall on the horizon, boards running to the lens.
function lounge(k,{horizon=430,pan=0,zoom=1.25,scroll=0}={}){
  // The wall is painted once per framing, then slid: far quicker than redrawing the set.
  k.layer({x:pan},()=>still(k,'wall'+horizon+'x'+zoom,1,()=>{k.rect(-320,-180,1920,1080,'#c9b294');place(k,'set.apartment-lounge',640,horizon+84*zoom,{scale:zoom})}));
  floorboards(k,{horizon,vx:640+pan*2,scroll});
}
const prop=(k,id,x,y,scale=1,o={})=>place(k,'prop.'+id,x,y,{scale,...o});
// Something leaving the world by way of the nozzle.
function slurp(k,u,from,to,fn){
  if(u>=1)return;const e=ease.in(clamp(u)),x=mix(from[0],to[0],e),y=mix(from[1],to[1],e),a=Math.atan2(to[1]-from[1],to[0]-from[0])*180/Math.PI;
  if(u>0)for(let i=0;i<9;i++){const q=(u*2.4+rnd(i,71))%1;k.line([[mix(from[0],to[0],q),mix(from[1],to[1],q)+(rnd(i,72)-.5)*120*(1-q)],[mix(from[0],to[0],q+.09),mix(from[1],to[1],q+.09)+(rnd(i,72)-.5)*120*(1-q-.09)]],'#ffffff',3,{alpha:.55})}
  k.layer({x,y,rot:a},()=>k.layer({sx:1+e*1.3*(u>0?1:0),sy:1-e*.75},()=>k.layer({rot:-a},()=>k.layer({scale:1-e*.55},()=>fn()))));
}
const reclaimed=(k,n)=>{k.rr(930,108,300,54,8,'#000000d0',{stroke:AMBER,width:3});k.text('RECLAIMED  '+String(n).padStart(3,'0'),1080,145,{size:27,font:MONO,fill:AMBER,quiet:true})};

// A layer that no longer changes is painted once, with a margin for camera moves. soft > 1 paints it small, which reads as defocus.
const stills=new Map();
function still(k,key,soft,fn){
  let c=stills.get(key);
  if(!c){
    const q=1.25/soft;c=createCanvas(Math.round(1920*q),Math.round(1080*q));const x=c.getContext('2d');x.setTransform(q,0,0,q,320*q,180*q);k.into(x,fn);
    stills.set(key,c);
  }
  k.ctx.imageSmoothingQuality='high';k.ctx.drawImage(c,-320,-180,1920,1080);
}

// ---------- shots ----------
// 0-4.4: macro. A sock arrives from above. Rack focus from the legs to the sock to the thing behind the lens.
function coldOpen(k){
  const t=k.t,land=1.25,fall=ease.in(clamp(t/land)),hit=t>land?Math.max(0,1-(t-land)/.45):0;
  const focus=k.keys([[0,1600],[1.1,1000],[2.8,1000],[3.5,1600]]);
  k.stage3d({x:640,y:360,z:k.tween(0,4.4,0,130,'inOut'),shake:hit*16},[
    {z:2400,draw:()=>k.layer({x:640,y:360,scale:2.5},()=>k.layer({x:-640,y:-360},()=>still(k,'open-wall',5,()=>lounge(k,{horizon:400,zoom:1.3}))))},
    {z:1600,blur:Math.abs(focus-1600)/600*11,draw:()=>k.actor('k',960,880,2.6,{motion:'idle',shadow:false})},
    {z:1000,draw:()=>{
      k.ellipse(520,575,mix(20,90,fall),mix(4,13,fall),'#00000066');
      k.layer({x:520,y:mix(-60,505,fall),rot:mix(-100,78,fall),sy:1-hit*.25},()=>prop(k,'striped-sock',0,80,1.6));
      if(t>land)for(let i=0;i<30;i++){const u=clamp((t-land)/1.3),d=i%2?1:-1;k.circle(520+d*(70+rnd(i)*260*ease.out(u)),575-rnd(i,1)*90*ease.out(u),5+rnd(i,2)*20*u,'#e8d8bc',{alpha:.6*(1-u)})}
    }},
    {z:620,blur:6,draw:()=>dustBunny(k,200,640,1.1)}
  ]);
  dust(k,{count:50});k.grade('golden',.5);k.letterbox(2.39);
  if(t>1.6){k.text('DAY 1,094',70,590,{size:40,font:MONO,fill:'#fff',align:'left',stroke:'#000',width:6,alpha:k.p(1.6,1.9)})}
}
// 4.4-9.6: through the sensors. Kyle, enormous and content.
function pov(k){
  const t=k.t,u=t-4.4;
  k.cam({x:640+Math.sin(u*1.3)*26,y:360+Math.abs(Math.sin(u*9))*4,zoom:1.04+u*.012},()=>{
    lounge(k,{horizon:440,scroll:u*.35,pan:-Math.sin(u*1.3)*14});
    prop(k,'orange-sofa',230,472,.85);
    k.actor('k',850,600,1.18,{motion:'hold-low'});
    prop(k,'cereal-bowl',852,442,.34);
    for(let i=0;i<26;i++){const q=(u*.9+rnd(i,81))%1;if(rnd(i,82)<.55)k.circle(800+rnd(i,83)*130,440+q*q*165,5,'#e8b63f',{stroke:'#7a4a10',width:2})}
    for(let i=0;i<34;i++)k.circle(690+rnd(i,84)*370,592+rnd(i,85)*26,6,'#e8b63f',{stroke:'#7a4a10',width:2});
    prop(k,'striped-sock',450,575,.9,{rot:80});prop(k,'toast-slice',150,590,.34,{rot:-8});
  });
  dust(k,{count:30,color:'#ffd9a0'});
  k.grade('tealOrange',.6);
  sensorHud(k,{mode:'FLOOR SCAN'});
  lockOn(k,452,548,160,90,'SOCK',5.1);
  lockOn(k,152,550,160,96,'TOAST',5.8);
  lockOn(k,872,598,390,46,'CEREAL x34',6.6);
  lockOn(k,852,205,190,130,'SOURCE',7.6,{color:RED,sub:'KYLE'});
  k.letterbox(2.39);
}
// 9.6-12.6: the eyes change colour.
function awaken(k){
  const t=k.t,red=t>10.9,z=k.keys([[9.6,1],[10.9,1.12],[11.15,1.42,'expoOut'],[12.6,1.5]]);
  k.cam({x:640,y:430,zoom:z,shake:red?Math.max(0,1-(t-10.9)/.6)*14:0},()=>{
    k.rect(-200,-200,1700,1200,'#140d0a');floorboards(k,{horizon:300,near:'#4a2c18',far:'#140c08'});
    vac(k,640,590,{scale:2.3,led:red?RED:BLUE,glow:t>10.55&&t<10.9?.15:1});
  });
  if(red){k.rect(0,0,1280,720,k.rad(640,460,640,'#ff3b3040','#ff3b3000'));k.flare(640,460,{color:'#ff5040',alpha:.5*Math.max(.35,1-(t-10.9)),width:700})}
  dust(k,{count:40,color:'#ff9a80',alpha:.4});k.letterbox(2.39);
}
// 12.6-17: the vacuum drives through a floor of dust and uncovers its own title.
function titleCard(k){
  const t=k.t,x=k.tween(12.9,15.3,-230,1520,'inOut');
  k.rect(0,0,1280,720,k.rad(640,360,800,'#3a261a','#0c0705'));
  k.kinetic('DUST TO DUST',640,405,{start:12.6,stagger:0,dur:.01,size:184,font:'Anton',weight:400,fill:'#ffd9a0',style:'type'});
  k.text('HE DROPPED IT.  IT IS MINE NOW.',640,480,{size:30,font:MONO,fill:AMBER,alpha:k.p(15.2,15.7),quiet:false});
  // The unswept part.
  k.layer({clip:[x,0,1500,720]},()=>{k.rect(x,92,1500,536,'#8d8378');for(let i=0;i<900;i++)k.circle(rnd(i,91)*1500-60,100+rnd(i,92)*520,3+rnd(i,93)*11,['#a69c90','#776e65','#968c81'][i%3],{alpha:.8});
    for(let i=0;i<14;i++)prop(k,['muffin','headphones','smartphone','striped-sock'][i%4],100+i*91,200+((i*137)%380),.8,{rot:i*47})});
  for(let i=0;i<50;i++){const q=(t*1.8+rnd(i,94))%1;if(x>-200&&x<1500)k.circle(x-q*260,400+(rnd(i,95)-.5)*330*(q+.2),3+10*(1-q),'#cfc4b4',{alpha:.5*(1-q)})}
  vacuumTop(k,x,360+Math.sin(t*11)*6,190,{heading:Math.PI/2});
  k.letterbox(2.39);
}
// 17-20.6: the machine's map of the flat.
const DROPS=[[300,230,'SOCK'],[470,460,'TOAST'],[610,250,'FORK'],[760,500,'REMOTE'],[900,240,'MUFFIN'],[1010,430,'PHONE'],[250,480,'HAT'],[720,360,'KEYS'],[420,340,'SPOON'],[880,370,'SOCK'],[540,180,'PEA'],[1060,200,'PEA']];
function map(k){
  const t=k.t-17;
  k.cam({x:640,y:360,zoom:k.tween(17,20.6,1.12,1,'out'),rot:k.tween(17,20.6,-4,1,'inOut')},()=>{
    place(k,'set.blueprint-floor-plan',640,720,{rooms:false});
    const path=[[180,560],...DROPS.map(d=>[d[0],d[1]])];
    k.trace(path,clamp((t-.7)/2.7),AMBER,6,{dash:[18,12]});
    DROPS.forEach(([x,y,n],i)=>{const u=ease.back(clamp((t-.05-i*.055)/.25));if(u<=0)return;const gone=t>.7+(i+1)/DROPS.length*2.7;
      k.layer({x,y,scale:u},()=>{k.circle(0,0,17,gone?'#35506b':RED,{stroke:'#fff',width:3});k.text(gone?'✓':'!',0,8,{size:22,fill:'#fff',quiet:true});k.text(n,0,44,{size:20,font:MONO,fill:'#dff0ff',quiet:true})})});
    const u=clamp((t-.7)/2.7)*(path.length-1),i=Math.min(path.length-2,Math.floor(u)),f=u-i,a=path[i],b=path[i+1];
    vacuumTop(k,mix(a[0],b[0],f),mix(a[1],b[1],f),38,{heading:Math.atan2(b[0]-a[0],a[1]-b[1])});
  });
  sensorHud(k,{mode:'ROUTE: REVENGE',status:'KYLE DROPPINGS: 4,912'});k.letterbox(2.39);
}
// 20.6-27.2: four clean kills, each a different angle.
const KILLS=[['striped-sock',1.6,'SOCK',1],['muffin',2.6,'MUFFIN',2],['headphones',2.2,'HEADPHONES',3],['retro-phone',1.05,'LANDLINE (WHY)',4]];
function montage(k){
  const i=Math.min(3,Math.floor((k.t-20.6)/1.65)),s=20.6+i*1.65,u=k.t-s,[id,sc,name]=KILLS[i],dir=i%2?-1:1,go=clamp((u-.45)/.75),done=u>1.2;
  k.cam({x:640,y:360,rot:[-7,6,-4,0][i],zoom:k.tween(s,s+1.65,1.1,1.24,'out'),shake:done?Math.max(0,1-(u-1.2)/.3)*12:0},()=>{
    lounge(k,{horizon:[330,300,390,360][i],pan:dir*90,zoom:1.5,scroll:u*.5});
    const vx=640-dir*250,ix=640+dir*230;
    k.layer({x:vx,y:0,sx:1},()=>vac(k,0,556,{scale:1.35,led:RED,squash:done?Math.max(0,1-(u-1.2)/.35):Math.sin(u*40)*.12*go,rot:dir*-2*go}));
    slurp(k,go,[ix,id==='headphones'?510:525],[vx+dir*30,508],()=>prop(k,id,0,id==='retro-phone'?70:80,sc*1.25));
    if(done)k.ring(vx,508,s+1.2,{color:AMBER,r:260,width:16});
  });
  k.grade('tealOrange',.7);
  k.text(name,dir>0?1210:70,590,{size:58,font:'Anton',weight:400,fill:'#fff',align:dir>0?'right':'left',stroke:'#000',width:8,alpha:1-clamp((u-1.35)/.2)});
  reclaimed(k,i+(done?1:0));k.letterbox(2.39);
}
// 27.2-31.2: it takes one that has not landed yet. Freeze frame.
function notYet(k){
  const t=k.t,freeze=28.7,T=Math.min(t,freeze),drop=ease.in(clamp((T-27.9)/1.1));
  k.cam({x:640,y:360,zoom:k.keys([[27.2,1],[28.7,1.05],[29,1.3,'expoOut'],[31.2,1.36]])},()=>{
    lounge(k,{horizon:440});
    k.actor('k',760,625,1.3,{motion:t<27.9?'hold-low':'surprised',from:27.9});
    prop(k,'dave-sandwich',mix(720,610,drop),t<27.9?458:mix(458,575,drop),.85,{rot:drop*-30});
    const vx=k.tween(27.6,28.7,-260,370,'out');k.atTime(T,()=>vac(k,t>=freeze?370:vx,604-drop*30,{scale:1,led:RED,rot:-drop*16}));
  });
  k.grade('tealOrange',.6);
  if(t>=freeze){k.grade('sepia',.55);k.rect(0,0,1280,720,null,{stroke:'#fff',width:26});const u=k.p(freeze,freeze+.3,'back');
    k.layer({x:290,y:250,rot:-8,scale:u},()=>{k.rr(-210,-52,420,100,10,'#fff',{stroke:RED,width:9});k.text('TECHNICALLY',0,-6,{size:36,font:'Anton',weight:400,fill:RED,quiet:true});k.text('STILL IN THE AIR',0,32,{size:30,font:'Anton',weight:400,fill:RED,quiet:true})})}
  reclaimed(k,t>freeze?5:4);k.letterbox(2.39);
}
// 31.2-38.4: council of war on the sofa. Low angle, then the new rule breaks.
function sofaScene(k){
  const t=k.t,drop=ease.in(clamp((t-36.4)/.55));
  const cam=t<34.6?{x:640,y:370,zoom:1.04+(t-31.2)*.015}:t<36.4?{x:830,y:340,zoom:1.7}:{x:k.tween(36.4,37,830,640),y:k.tween(36.4,37,340,400),zoom:k.tween(36.4,37,1.7,1.05)};
  k.cam(cam,()=>{
    lounge(k,{horizon:470,zoom:1.15});
    prop(k,'orange-sofa',640,598,2);
    k.actor('m',470,548,1.05,{motion:'sit-perch',shadow:false,feet:false});
    k.actor('k',810,548,1.05,{motion:'sit-perch',emotion:t<36.4?'excited':'nervous',shadow:false,feet:false});
    k.layer({x:mix(905,990,drop),y:mix(400,600,drop),rot:drop*140},()=>prop(k,'cream-mug',0,45,.75));
    vac(k,k.keys([[31.2,-300],[36.4,-300],[37,230],[37.5,990,'in']]),622,{scale:.8,led:RED});
    if(t>37.5){k.ring(990,580,37.5,{color:'#fff',r:200,width:14})}
  });
  k.grade('golden',.35);k.letterbox(2.39);
}
// 38.4-43: overhead. It circles.
function circles(k){
  const t=k.t,u=t-38.4,a=u*1.75+2.4;
  k.cam({x:640,y:360,rot:u*5-10,zoom:k.tween(38.4,43,1.55,.98,'inOut')},()=>{
    k.rect(-400,-500,2100,1800,'#5c3a22');for(let i=-8;i<26;i++){k.rect(-400,i*64-200,2100,4,'#00000040');for(let j=0;j<5;j++)k.rect(-300+j*420+((i*173)%300),i*64-200,4,64,'#00000040')}
    k.rr(440,250,400,210,40,'#e89a3c',{stroke:'#1b2229',width:6});k.rr(440,250,400,60,26,'#c97f26',{stroke:'#1b2229',width:5});for(const x of [440,790])k.rr(x,280,50,180,20,'#c97f26',{stroke:'#1b2229',width:5});
    // two men, from above, clinging
    for(const [x,h,hair] of [[580,'m','#3a2416'],[700,'k','#1c1410']]){const look=Math.atan2(Math.sin(a)*250,Math.cos(a)*390);k.layer({x,y:370},()=>{for(const d of [-1,1]){k.line([[d*40,20],[d*86,-18]],'#1b2229',26);k.line([[d*40,20],[d*86,-18]],h==='m'?'#3f6fa8':'#c8526a',17);k.circle(d*88,-20,12,'#e8b088');k.ellipse(d*22,78,15,26,'#f4ecd8',{stroke:'#1b2229',width:4})}k.ellipse(0,26,58,40,h==='m'?'#3f6fa8':'#c8526a',{stroke:'#1b2229',width:5});k.circle(Math.cos(look)*10,Math.sin(look)*8,35,hair,{stroke:'#1b2229',width:5});k.circle(Math.cos(look)*30,Math.sin(look)*26,12,'#e8b088')})}
    const pts=Array.from({length:60},(_,i)=>{const q=a-i*.07;return [640+Math.cos(q)*390,355+Math.sin(q)*250]});
    for(let i=1;i<pts.length;i++)k.line([pts[i-1],pts[i]],'#e8c99a',96*(1-i/90),{alpha:.45*(1-i/60)});
    vacuumTop(k,pts[0][0],pts[0][1],70,{heading:Math.atan2(-Math.sin(a)*390,-Math.cos(a)*250)});
  });
  k.grade('cold',.4);k.spot([[640,360,760]],{dark:.55});k.letterbox(2.39);
}
// 43-50: time stops as one crisp leaves Kyle's hand.
function bulletCrisp(k){
  const t=k.t,fall=k.keys([[43,0],[44,.3,'out'],[48.3,.42,'linear'],[49.3,1,'in']]);
  const cam={x:k.keys([[43,640],[44,640],[46,520],[48.3,800],[50,640]]),y:k.keys([[43,360],[46,440],[48.3,400],[50,430]]),z:k.keys([[43,0],[44,60],[46,330],[48.3,190],[50,80]]),roll:k.keys([[43,0],[46,-7],[48.3,6],[50,0]])};
  const held=(key,soft,fn)=>t<44?fn():still(k,key,soft,()=>k.atTime(44,fn));
  k.stage3d({...cam,aperture:0},[
    {z:2200,draw:()=>k.layer({x:640,y:360,scale:2.4},()=>k.layer({x:-640,y:-360},()=>still(k,'crisp-wall',5,()=>lounge(k,{horizon:430,zoom:1.25}))))},
    {z:1450,draw:()=>held('crisp-m',2,()=>{prop(k,'orange-sofa',300,640,1.6);k.actor('m',250,640,1.25,{motion:'flail',from:43,shadow:false})})},
    {z:1100,draw:()=>held('crisp-k',1,()=>k.actor('k',900,790,1.6,{motion:'surprised',from:43,shadow:false}))},
    {z:1000,draw:()=>{const y=mix(390,550,fall);crisp(k,640,y,1.15,t*22);for(let i=0;i<14;i++)k.circle(640+(rnd(i,101)-.5)*220,y-40-rnd(i,102)*130,3+rnd(i,103)*4,'#ffd978');vac(k,640,590,{scale:.75,led:RED})}},
    {z:620,draw:()=>{for(let i=0;i<9;i++)k.circle(60+rnd(i,104)*1200,120+rnd(i,105)*520,4+rnd(i,106)*9,'#fff2c8',{alpha:.5})}}
  ]);
  const note=(text,x,y,from,to)=>{const u=k.inOut(from,to,.3,.15);if(u<=0)return;k.layer({x,y,scale:u},()=>{const w=k.measure(text,{size:34,font:'Anton',weight:400})+36;k.rr(-w/2,-36,w,54,8,'#1b0f08e8',{stroke:AMBER,width:4});k.text(text,0,4,{size:34,font:'Anton',weight:400,fill:'#ffe6bf'})})};
  note('ONE (1) CRISP',640,215,44.2,46.2);note('MATTHEW (TOO FAR)',360,520,45.6,47.4);note('NO FIVE-SECOND RULE',860,520,46.8,48.4);
  k.grade('golden',.55);
  k.letterbox(k.tween(43,44,2.39,2.7,'inOut'));
}
// 50-57.6: everything he has ever dropped, and then the man who dropped it.
const ITEMS=['striped-sock','muffin','headphones','smartphone','dave-sandwich','garden-gnome','beach-ball','rake','gold-mic','cream-mug','laundry-basket','toast-slice'];
const WORDS=[['PIANO LESSONS',52],['A GYM MEMBERSHIP',52.55],['NIGHT SCHOOL',53.3],['A HINT',54],['THE BALL (1996)',54.5]];
function vortexPicture(k){
  const t=k.t,u=t-50,cx=640,cy=400;
  k.rect(-100,-100,1500,950,k.rad(cx,cy,800,'#1a0604','#4a2014'));
  for(let i=0;i<9;i++){const q=((i/9+u*.5)%1),r=1000*(1-q)+30;k.circle(cx,cy,r,null,{stroke:'#ffb07055',width:3+14*(1-q),dash:[r*.6,r*.35],dashOffset:u*300+i*70})}
  const n=Math.round(clamp(u/3)*30)+6;
  for(let i=0;i<n;i++){const q=(rnd(i,111)+u*(.22+rnd(i,112)*.14))%1,r=(1-q)**1.4*820+20,a=rnd(i,113)*TAU+q*6+u*1.2,id=ITEMS[i%ITEMS.length],h=asset('prop.'+id).size;
    k.layer({x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r*.68,rot:a*90+u*120,scale:(1-q*.85)*130/Math.max(...h)},()=>prop(k,id,0,h[1]/2))}
}
function vortex(k){
  const t=k.t,u=t-50,cx=640,cy=400;
  const kal=t>=55&&t<55.7;
  if(kal)k.kaleido(()=>vortexPicture(k),{n:8,spin:u,zoom:1.4});else vortexPicture(k);
  for(const [w,at] of WORDS){const q=(t-at)/1.8;if(q<0||q>1)continue;const i=WORDS.findIndex(x=>x[0]===w),a=[2.6,.5,3.7,-.5,2.3][i],r=mix(520,30,ease.in(q));
    k.layer({x:cx+Math.cos(a+q*1.4)*r,y:cy+Math.sin(a+q*1.4)*r*.45-30,scale:mix(1.15,.2,ease.in(q)),rot:q*q*50},()=>{const s=k.measure(w,{size:46,font:'Anton',weight:400})+44;k.rr(-s/2,-46,s,68,8,'#fff4dc',{stroke:'#1b2229',width:5});k.text(w,0,7,{size:46,font:'Anton',weight:400,fill:'#1b2229',quiet:q>.6})})}
  // the man himself, last
  const v=clamp((t-55.7)/1.7);
  if(t>=55.7){const e=ease.in(v),a=-1.2+v*7,r=mix(330,0,e);k.layer({x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r*.5,rot:v*v*720,scale:mix(1,.08,e)},()=>k.layer({y:195,sy:1+e*.7},()=>k.actor('k',0,0,1,{motion:'celebrate',from:55.7,shadow:false,feet:false})))}
  // the nozzle
  k.circle(cx,cy,42,'#050202',{stroke:RED,width:8,alpha:.95});
  if(t<52){const z=k.p(50,50.6,'expoOut'),out=ease.in(clamp((t-51.4)/.6));vac(k,640,mix(900,620,z)+out*500,{scale:2,led:RED,squash:Math.sin(u*30)*.25})}
  if(t<50.9)k.aberration(9*(1-(t-50)/.9));
  k.letterbox(2.39);
}
// 57.6-63.6: inside the dust bag. Paradise.
function inside(k){
  const t=k.t,u=t-57.6;
  k.cam({x:640,y:370,zoom:k.tween(57.6,63.6,1.22,1,'out'),rot:Math.sin(u*1.4)*2.5},()=>{
    k.rect(-200,-200,1700,1200,k.rad(640,300,800,'#8a7560','#1d140d'));
    for(let i=0;i<16;i++){const x=i*95-60;k.line([[x,-100],[x+50,200],[x-30,480],[x+20,800]],'#00000030',16)}
    for(let i=0;i<180;i++)k.circle(rnd(i,121)*1400-60,520+rnd(i,122)*200,16+rnd(i,123)*36,['#6f665d','#837a70','#5c544c'][i%3]);
    for(const [id,x,y,s,r] of [['striped-sock',220,560,1.7,30],['headphones',350,610,2,-12],['muffin',1010,620,2,8],['retro-phone',1100,520,.9,14],['beach-ball',130,640,1.8,0],['rake',920,600,1.6,28],['garden-gnome',300,490,1.5,-20],['dave-sandwich',480,660,1,6]])prop(k,id,x,y,s,{rot:r});
    dustBunny(k,1180,640,1);
    k.actor('k',660,690,1.38,{motion:t<61.2?'celebrate':'idle',from:57.8});
    prop(k,'smartphone',820,520+Math.sin(u*3)*14,1.4,{rot:18});
  });
  dust(k,{count:90,alpha:.7,speed:2});k.spot([[660,330,620]],{dark:.6});k.letterbox(2.39);
}
// 63.6-69: Matthew negotiates.
function deal(k){
  const t=k.t,spit=66.9,s=t>=spit?Math.max(0,1-(t-spit)/.5):0;
  const cam=t<66?{x:k.tween(63.6,66,600,560),y:400,zoom:k.tween(63.6,66,1.08,1.2,'inOut')}:{x:640,y:370,zoom:1,shake:s*18};
  k.cam(cam,()=>{
    lounge(k,{horizon:430,pan:-60});
    k.actor('m',360,625,1.3,{motion:'shrug',from:63.8});
    vac(k,790,606,{scale:1.15,led:RED,squash:t>66.3&&t<spit?Math.sin(t*50)*.5:s});
    if(t>=spit){const q=ease.out(clamp((t-spit)/.6)),x=mix(790,1060,q),y=mix(556,625,q)-Math.sin(q*Math.PI)*200;
      k.layer({x,y,rot:(1-q)*-300,scale:mix(.2,1,q)},()=>k.actor('k',0,0,1.28,{motion:'celebrate',from:spit,shadow:false}));
      for(let i=0;i<40;i++){const w=clamp((t-spit)/1.2),a=-rnd(i,131)*2.6;k.circle(790+Math.cos(a)*(90+340*rnd(i,132))*ease.out(w),556+Math.sin(a)*260*rnd(i,133)*ease.out(w),12+30*w,'#b8aea2',{alpha:.85*(1-w)})}}
  });
  k.grade('tealOrange',.5);k.letterbox(2.39);
}
// 69-73.6: a present.
function present(k){
  const t=k.t,let_=70.7,hit=71.15,d=ease.in(clamp((t-let_)/(hit-let_)));
  k.cam({x:k.keys([[69,730],[70.4,730],[71.15,640,'inOut']]),y:k.keys([[69,390],[70.4,390],[71.15,360]]),zoom:k.keys([[69,1.14],[70.4,1.18],[71.15,1,'inOut'],[73.6,1.06]]),shake:t>hit?Math.max(0,1-(t-hit)/.5)*16:0},()=>{
    lounge(k,{horizon:430});
    k.actor('m',300,625,1.24,{motion:t<hit?'idle':'hands-up',from:hit});
    k.actor('k',900,625,1.3,{motion:t<let_?'present':'surprised',from:t<let_?69:let_});
    vac(k,560,612,{scale:.95,led:t<hit?BLUE:RED});
    if(t<hit)glitterJar(k,mix(760,720,d),mix(442,590,d),1,{rot:-d*130,lid:t<let_});
    glitterBurst(k,720,570,hit,{floor:590});
  });
  if(t>hit){k.flare(720,480,{color:'#ff8ad0',alpha:Math.max(0,.8-(t-hit)),width:900});k.bloom(.35)}
  k.letterbox(2.39);
}
// 73.6-end: it is a coaster now.
function coaster(k){
  const t=k.t,set=k.p(75,75.8,'inOut'),fall=clamp((t-79)/.3);
  k.cam({x:640,y:380,zoom:k.tween(73.6,80,1.18,1.04,'out')},()=>{
    lounge(k,{horizon:400,zoom:1.3});
    glitterBurst(k,720,540,-9,{floor:580,spread:900});
    vac(k,640,610,{scale:1.55,led:'#59656e',turret:false,glow:t>79.35?1:.25});
    k.actor('k',k.tween(75.9,76.6,930,1120,'inOut'),600,1.16,{motion:t<75.8?'present':'idle',from:73.6});
    const mx=mix(820,640,set),my=mix(410,505,set);
    k.layer({x:mx+fall*120,y:my+ease.in(fall)*130,rot:fall*95},()=>prop(k,'cream-mug',0,0,1.25));
    if(t>75.8&&t<79)for(let i=0;i<3;i++){const q=(t*.6+i/3)%1;k.line(Array.from({length:8},(_,j)=>[610+i*26+Math.sin(j+t*3+i)*9,390-q*70-j*9]),'#fff',4,{alpha:.45*(1-q)})}
  });
  k.grade('golden',.55);k.letterbox(2.39);
  if(t>76.2&&t<79){const a=k.p(76.2,76.7);k.text('DUST TO DUST',640,190,{size:76,font:'Anton',weight:400,fill:'#ffd9a0',stroke:'#1b0f08',width:10,alpha:a});k.text('No Kyles were retained.',640,236,{size:28,font:MONO,fill:'#fff',stroke:'#000',width:5,alpha:k.p(76.9,77.3)})}
}

const SHOTS=[[0,coldOpen],[4.4,pov],[9.6,awaken],[12.6,titleCard],[17,map],[20.6,montage],[27.2,notYet],[31.2,sofaScene],[38.4,circles],[43,bulletCrisp],[50,vortex],[57.6,inside],[63.6,deal],[69,present],[73.6,coaster]];

export default defineFilm({
  id:'dust-to-dust',title:'DUST TO DUST',tagline:'He dropped it. It is mine now.',seconds:80,
  cast:{m:N.cast.m,k:N.cast.k},
  lines:[
    {from:1.9,to:4.3,who:'PEBBLE',text:'He has dropped another one.'},
    {from:4.8,to:7.5,who:'k',text:'Leave it. The little guy lives for this.'},
    {from:7.8,to:9.5,who:'PEBBLE',text:'The little guy is done.'},
    {from:10.8,to:12.5,who:'PEBBLE',text:'I will get all of it.'},
    {from:29.1,to:31.1,who:'k',text:'Hey! That was not down yet!'},
    {from:31.5,to:34.4,who:'m',text:'New rule. Nothing ever touches the floor.'},
    {from:34.7,to:36.4,who:'k',text:'Easy. Done. Forever.'},
    {from:37.7,to:39.4,who:'m',text:'That was my mug.'},
    {from:40.2,to:42.6,who:'PEBBLE',text:'I can also do forever.'},
    {from:50.2,to:52.6,who:'PEBBLE',text:'Everything. He has ever. Dropped.'},
    {from:55.8,to:57.5,who:'PEBBLE',text:'Including you.'},
    {from:58,to:61,who:'k',text:'My retainer! My OTHER retainer! Best day ever!'},
    {from:61.4,to:63.4,who:'PEBBLE',text:'That was not the idea.'},
    {from:63.7,to:66.6,who:'m',text:'Give him back and he stops dropping things.'},
    {from:67.6,to:68.9,who:'PEBBLE',text:'...Deal.'},
    {from:69,to:71.1,who:'k',text:'I got you a thank-you present!'},
    {from:73.8,to:75.6,who:'PEBBLE',text:'I am a coaster now.'},
    {from:77.6,to:79,who:'k',text:'Good coaster.'},
    {from:79.1,to:80,who:'PEBBLE',text:'Don\'t.',hidden:true}
  ],
  draw(k){
    let f=SHOTS[0][1];for(const [at,fn] of SHOTS)if(k.t>=at)f=fn;
    k.captionStyle={y:668,size:30,accent:AMBER,bg:'#000000d8'};
    f(k);
    if(k.t>=79.35){const u=k.p(79.35,79.5,'out');k.text('DON’T.',640,300,{size:120,font:'Anton',weight:400,fill:RED,stroke:'#000',width:12,scale:mix(1.6,1,u),alpha:u,quiet:true})}
    k.wipe(12.6,{type:'flash',color:'#000',dur:.3});k.wipe(20.6,{type:'bars',colors:['#0c0705',AMBER],dur:.45});
    k.wipe(57.5,{type:'iris',color:'#000',dur:.7});k.wipe(63.6,{type:'circle',color:'#1d140d',dur:.5});
  },
  sound(s){
    const creep=asset('music.horror-creep').tune,chase=asset('music.action-ostinato').tune;
    s.music(creep,{from:1.4,to:10.2,gain:.55,fadeIn:.5});
    s.bed('sub_hull_hum',0,12.6,.3);
    s.q('impact_thud',1.25,{gain:.7});s.q('fabric_rustle',1.3,{gain:.4});
    for(const [at,p] of [[5.1,1],[5.8,1.1],[6.6,1.2]])s.q('camera_click',at,{gain:.5,rate:p});
    s.q('sonar_ping',7.6,{gain:.5});s.q('riser_short',9.4,{gain:.5});s.q('light_switch',10.55,{gain:.6});s.q('impact_boom',10.9,{gain:.5});
    s.music({bpm:112,chords:'Dm Dm Bb A',drums:{boom:'x.......x.......',hat:'..x...x...x...x.'},parts:[{voice:'bass',mode:'root',octave:2,pattern:'x..x..x.x..x..x.'},{voice:'strings',pattern:'x...............',gain:.6}],melody:[{voice:'brass',notes:'D4:6 F4:2 A4:8 Bb4:6 A4:2 C#5:8',loop:true,gain:.7}]},{from:12.6,to:28.7,gain:.55});
    s.q('commercial_whoosh_in',12.9,{gain:.6});s.q('water_blast',13,{gain:.25,rate:.7,to:15.3,fadeOut:.4});
    for(let i=0;i<12;i++)s.q('commercial_pop',17.05+i*.055,{gain:.25,rate:1+i*.04});
    for(let i=0;i<4;i++){const a=20.6+i*1.65;s.q('whoosh_fast',a+.45,{gain:.6});s.q('reverse_swell',a+.1,{gain:.4,to:a+1.2});s.q('cork_pop',a+1.18,{gain:.8,rate:.8});s.q('impact_thud',a+1.2,{gain:.5})}
    s.q('book_drop',27.9,{gain:.3});s.q('camera_click',28.7,{gain:.9,rate:.7});s.q('impact_boom',28.7,{gain:.4});
    s.music(creep,{from:31.2,to:34.6,gain:.3,fadeIn:.3});
    s.bed('amb_studio_room',34.4,38.4,.25);
    s.q('impact_thud',36.95,{gain:.5});s.q('whoosh_fast',37,{gain:.6});s.q('cork_pop',37.5,{gain:.8,rate:.7});
    s.music(creep,{from:38.4,to:43,gain:.6});s.bed('dishwasher_hum',38.4,43,.3);
    s.q('reverse_swell',42.2,{gain:.5});s.q('sub_drop',43,{gain:.6});s.bed('sub_hull_hum',43,49,.35);
    for(const a of [44.2,45.6,46.8])s.q('gameshow_wheel_tick',a,{gain:.3,rate:.6});
    s.q('riser_long',46,{gain:.5,to:50});s.q('impact_crash',49.3,{gain:.3,rate:.8});
    s.music(chase,{from:50,to:55.7,gain:.6});s.bed('wind_storm',50,57.5,.6);
    for(const [,a] of WORDS)s.q('whoosh_fast',a+.9,{gain:.5,rate:1.2});
    s.q('riser_short',55.6,{gain:.6});s.q('cork_pop',57.35,{gain:.9,rate:.6});
    s.music(asset('music.warm-resolution').tune,{from:57.8,to:61.2,gain:.55});s.bed('dishwasher_hum',57.6,63.6,.2);
    s.music(asset('music.sad-bells').tune,{from:63.6,to:66.3,gain:.5});
    s.q('riser_short',65.7,{gain:.4,to:66.9});s.q('cork_pop',66.9,{gain:1,rate:.55});s.q('impact_thud',67.5,{gain:.7});
    s.music(asset('music.warm-resolution').tune,{from:68.9,to:70.7,gain:.55,fadeOut:.02});
    s.q('impact_glass_break',71.15,{gain:.5});s.q('commercial_sparkle',71.2,{gain:.8});s.q('commercial_sparkle',71.6,{gain:.5,rate:.7});
    s.bed('sub_hull_hum',71.6,75,.15);
    s.q('cup_set_down',75.75,{gain:.9});
    s.music({bpm:96,chords:'Dm A Dm',parts:[{voice:'marimba',pattern:'x..x..x.'},{voice:'bass',mode:'root',octave:2,pattern:'x.......'}],melody:[{voice:'whistle',notes:'A4:3 F4:3 D4:6 C#4:4 D4:8'}]},{from:76,to:79,gain:.45});
    s.q('cup_set_down',79.25,{gain:.8,rate:1.3});s.q('impact_glass_break',79.28,{gain:.4});s.q('gameshow_buzzer',79.4,{gain:.45,rate:.6});
  }
});
