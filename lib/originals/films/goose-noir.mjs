// THE LONG HONK: a hard-boiled ham mystery. Everything is black and white except
// the ham, the mustard and the goose's orange parts.
import {defineFilm,rig,draw,art,fx,ease,clamp,mix,rnd} from '../cine.mjs';
import * as CO from '../../shows/carry-on/world.mjs';
import * as NA from '../../shows/nobody-asked/world.mjs';
import * as CO4 from '../../shows/carry-on/ep4-art.mjs';
import * as S2 from '../../substandard-art2.mjs';
import * as SS from '../../substandard-art.mjs';

const street=NA.street(),office=CO.office(),wall=SS.interview(),kitchen=CO4.kitchenette();
const goose=S2.gooseSwim(),hamPlate=fx(S2.hamItems()),bone=S2.hamBites();
const INK='#14171c',ORANGE='#f08a2c',CREAM='#f4efe0',PINK='#e59a8f',MUSTARD='#e8b820';

// ---- props ---------------------------------------------------------------
// Fedora, in actor space: feet at (x,y), so the brim sits on the forehead.
function hat(k,x,y,s,tilt=-6){k.layer({x:x+2*s,y:y-375*s,scale:s*.74,rot:tilt},()=>{
  k.ellipse(0,0,54,11,'#2b2e35',{stroke:INK,width:3});
  k.ctx.beginPath();k.ctx.moveTo(-31,0);k.ctx.bezierCurveTo(-32,-44,-18,-42,0,-33);k.ctx.bezierCurveTo(18,-42,32,-44,31,0);k.ctx.closePath();k.ink('#3a3e47',{stroke:INK,width:3});
  k.rect(-31,-12,62,10,'#15171c');
})}
const sleuth=(k,id,x,y,s,{hatOff=[0,0],tilt,...o}={})=>{k.actor(id,x,y,s,o);hat(k,x+hatOff[0],y+hatOff[1],s,tilt??(id==='m'?-7:8))};

// The suspect. (x,y) is the body; the eye is at x+206s, y-180s.
function bird(k,x,y,s,{honk=0,fedora=false,flip=false}={}){k.layer({x,y,sx:flip?-s:s,sy:s},()=>{
  if(honk){k.poly([[232,-164],[292,-138+honk*18],[282,-130+honk*22],[230,-148]],ORANGE,{stroke:INK,width:3});k.poly([[236,-164],[284,-160],[282,-142+honk*14]],'#3a1410')}
  k.art(goose,0,0);
  if(fedora)k.layer({x:196,y:-206,rot:-12},()=>{k.ellipse(0,0,56,11,'#2b2e35',{stroke:INK,width:3});k.rr(-30,-38,60,38,12,'#3a3e47',{stroke:INK,width:3});k.rect(-30,-13,60,10,'#15171c')});
})}
// Only the orange bits, redrawn over the black-and-white grade.
function beakColour(k,x,y,s,{honk=0,flip=false,feet=false}={}){k.layer({x,y,sx:flip?-s:s,sy:s},()=>{const c=k.ctx;
  c.beginPath();c.moveTo(232,-186);c.bezierCurveTo(256,-186,290,-174,296,-166);c.bezierCurveTo(284,-154,252,-152,230,-156);c.closePath();k.ink(ORANGE,{stroke:INK,width:3});
  k.line([[236,-168],[288,-168]],INK,2);
  if(honk)k.poly([[232,-156],[290,-138+honk*18],[280,-130+honk*22],[230,-146]],ORANGE,{stroke:INK,width:3});
  if(feet)for(const [fx0,fy] of [[-40,70],[30,74]])k.layer({x:fx0,y:fy},()=>k.poly([[0,6],[-10,48],[-58,80],[-18,86],[-30,108],[4,92],[16,112],[24,82],[20,40],[16,6]],ORANGE,{stroke:INK,width:3}));
  k.ellipse(268,-160,9,5,MUSTARD);
})}
const honkWord=(k,from,x,y,size=90,rot=-8)=>{if(!k.on(from,from+1.4))return;const u=k.p(from,from+.25,'back'),j=Math.sin(k.t*50)*3*(1-k.p(from,from+1));
  k.text('HONK',x+j,y,{size:size*u,font:'Anton',weight:400,fill:CREAM,stroke:INK,width:10,rot,quiet:true})};

// ---- light ---------------------------------------------------------------
const noir=(k,accent,amount=.8)=>{k.grade('noir',amount);accent?.()};
const stock=(k,{blinds=.26,angle=-20,vig=.7}={})=>{if(blinds)k.blinds({angle,alpha:blinds,gap:92,drift:7});k.vignette(vig);k.grain(.14)};
// A hanging lamp that swings, with its pool of light following it.
function lamp(k,{px=640,amp=.3,speed=2.1,len=170,pool=430,dark=.82,floor=430}={}){
  const a=Math.sin(k.t*speed)*amp,x=px+Math.sin(a)*len,y=-10+Math.cos(a)*len,lx=x+Math.sin(a)*(floor-y);
  k.spot([[lx,floor,pool],[x,y+18,90]],{dark});
  k.line([[px,-20],[x,y]],'#000',5);k.layer({x,y,rot:-a*57},()=>{k.poly([[-58,30],[-22,-12],[22,-12],[58,30]],'#23262c',{stroke:'#000',width:3});k.ellipse(0,32,34,9,'#fff6cf')});
  return a;
}
const rain=(k,n=110,alpha=.3)=>{for(let i=0;i<n;i++){const x=(rnd(i,1)*1500-k.t*150)%1500,y=(rnd(i,2)*800+k.t*(900+rnd(i,3)*300))%800;k.line([[(x+1500)%1500-60,y-40],[(x+1500)%1500-70,y]],'#dfe8f0',1.5,{alpha})}};
const dutch=(k,deg,zoom,fn,extra={})=>k.cam({rot:deg,zoom,...extra},fn);

// ---- shots ---------------------------------------------------------------
function coldOpen(k){
  const z=mix(1,1.22,k.p(0,3.6,'linear'));
  const plate=()=>k.cam({zoom:z,rot:-5},()=>k.art(bone,610,520,{scale:4.2}));
  k.bg('#2a2f36');k.rect(-200,500,1700,500,'#59606a');k.rect(-200,492,1700,10,INK);
  plate();
  noir(k,()=>k.cam({zoom:z,rot:-5},()=>{for(let i=0;i<9;i++)k.circle(400+rnd(i,4)*420,500+rnd(i,5)*42,4+rnd(i,6)*6,PINK)}));
  lamp(k,{pool:520,amp:.22,floor:480,len:120});stock(k,{blinds:.4});
}
function kyleEyes(k){
  const z=mix(1,1.14,k.p(3.6,7,'linear'));
  dutch(k,12,z*1.12,()=>{k.bg('#4a525c');for(let x=-100;x<1400;x+=170)k.rect(x,-200,20,1200,'#2c323a');sleuth(k,'k',660,1650,4,{emotion:'shy',shadow:false})});
  noir(k,null,.85);stock(k,{blinds:.55,angle:-14});
}
function wetStreet(k){
  const u=k.p(7,10.6,'linear'),walk=mix(0,150,u);
  k.cam({x:640,y:mix(330,372,u),zoom:1.08},()=>{
    k.art(street,0,0,{anchor:'top'});k.rect(-100,600,1480,220,'#20242c');
    const cops=()=>{sleuth(k,'m',220+walk,610,.82,{motion:'walk'});sleuth(k,'k',360+walk,615,.82,{motion:'walk'})};
    k.reflection(cops,{y:615,alpha:.5,blur:3,squash:.8});
    k.reflection(()=>{k.circle(1090,200,30,'#fff3c4')},{y:600,alpha:.8,blur:8,squash:1});
    for(let i=0;i<14;i++){const p=(k.t*1.3+rnd(i,7))%1;k.ellipse(rnd(i,8)*1280,625+rnd(i,9)*80,p*44,p*9,null,{stroke:'#aebccb',width:2,alpha:1-p})}
    cops();
  });
  noir(k,null,.75);rain(k);stock(k,{blinds:0});
}
function title(k){
  k.bg('#101216');
  const open=k.p(10.6,11.8,'out');
  // Window light thrown on a wall, with something large standing in it.
  k.layer({x:640,y:330,rot:-14},()=>{for(let i=-4;i<=4;i++)k.rect(-720,i*78-25*open,1440,50*open,'#c9c4b4')});
  const sx=mix(-400,150,k.p(10.6,16,'out'));
  k.plate(()=>bird(k,sx,540,1.8,{honk:k.on(12.4,13.4)?1:0}),{silhouette:'#07080a',alpha:.96,blur:2});
  k.vignette(.85);
  if(k.t>12.4){
    k.kinetic('THE LONG',830,420,{start:12.4,stagger:.06,by:'char',style:'slam',size:96,font:'Anton',weight:400,fill:CREAM,stroke:INK,width:12,tracking:8});
    k.kinetic('HONK',830,570,{start:13.3,stagger:.14,by:'char',style:'slam',size:170,font:'Anton',weight:400,fill:ORANGE,stroke:INK,width:14,tracking:10});
    k.text('a ham mystery',830,630,{size:32,font:'Lora',italic:true,weight:400,fill:CREAM,alpha:k.p(14.2,14.8),stroke:INK,width:6});
  }
  k.grain(.18);
}
function officeSet(k){k.art(office,0,0,{anchor:'top'});k.rect(-100,560,1480,260,'#8d7b58')}
function chiefShot(k){
  dutch(k,-9,mix(1.2,1.34,k.p(16,19.2,'linear')),()=>{officeSet(k);k.actor('l',660,960,2,{motion:'arms-folded',emotion:'impatient'})},{x:640,y:380});
  noir(k);stock(k);
}
function planShot(k){
  const push=k.p(19.2,26.4,'inOut');
  dutch(k,mix(4,-3,push),1.08,()=>{officeSet(k);
    k.plate(()=>k.art(bone,640,590,{scale:1}),{blur:1});
    sleuth(k,'m',360,940,1.75,{motion:k.t<22.8?'present':'arms-folded'});
    sleuth(k,'k',930,940,1.75,{motion:k.t<22.8?'skeptical':'celebrate',from:22.8});
  });
  noir(k);stock(k);
}
function noHams(k){
  dutch(k,11,1.3,()=>{officeSet(k);k.actor('l',640,1330,3.2,{emotion:'angry'})},{x:640,y:390});
  noir(k);stock(k,{blinds:.5});
}
// Deep focus: the suspect enormous in front, the law tiny and sharp behind.
function deepFocus(k){
  const u=k.p(28,37,'inOut'),honk=k.on(35,36.4)?.6+.4*Math.abs(Math.sin(k.t*22)):0;
  const gs=mix(2.15,2.45,u),gx=mix(-190,-150,u),gy=690;
  k.cam({zoom:1.03,rot:-3,shake:k.on(35,35.6)?9:0},()=>{
    officeSet(k);
    k.art(bone,720,590,{scale:.8});
    sleuth(k,'m',890,600,.82,{motion:k.t>31&&k.t<35?'point-left':'idle',from:31});
    sleuth(k,'k',1100,600,.82,{motion:'think'});
    k.castShadow(()=>bird(k,gx,gy,gs),{footY:760,alpha:.3});
    bird(k,gx,gy,gs,{honk});
  });
  noir(k,()=>k.cam({zoom:1.03,rot:-3,shake:k.on(35,35.6)?9:0},()=>beakColour(k,gx,gy,gs,{honk})));
  k.spot([[430,330,620],[960,380,330]],{dark:.45});
  stock(k,{blinds:.28});honkWord(k,35,820,250,130);
}
// ---- interrogation -------------------------------------------------------
function table(k,y=520){k.poly([[150,y],[1130,y],[1290,y+90],[-10,y+90]],'#6d6458',{stroke:INK,width:5});k.rect(-10,y+90,1300,240,'#39332c',{stroke:INK,width:5})}
function roomWide(k,who){
  const a=Math.sin(k.t*2.1)*.3,honk=k.on(41.2,42.4)||k.on(51.7,52.8)?.8:0;
  k.cam({zoom:1.06,rot:who==='kyle'?6:-5},()=>{
    k.art(wall,0,0,{anchor:'top'});
    k.plate(()=>bird(k,520-a*420,590,1.75),{silhouette:'#000',alpha:.5,blur:7});
    sleuth(k,'m',150,850,1.55,{motion:who==='cops'?'argue':'arms-folded'});
    bird(k,520,520,1.25,{honk});
    sleuth(k,'k',1110,850,1.55,{motion:who==='kyle'?'point-left':who==='cops'?'argue':'think',from:37,emotion:'excited'});
    table(k);k.art(bone,560,585,{scale:1.1});
  });
  noir(k,()=>k.cam({zoom:1.06,rot:who==='kyle'?6:-5},()=>beakColour(k,520,520,1.25,{honk})));
  lamp(k,{pool:700,dark:.5,floor:420,len:110});stock(k,{blinds:.18});
}
function gooseEye(k,from){
  const z=mix(1,1.12,k.p(from,from+2,'out')),honk=k.t>from+.1&&k.t<from+1.3?1:0,s=4.6,x=-330,y=1150;
  const shake={zoom:z,rot:7,shake:honk?6:0};
  k.bg('#30363e');k.cam(shake,()=>bird(k,x,y,s,{honk}));
  noir(k,()=>k.cam(shake,()=>beakColour(k,x,y,s,{honk})));
  stock(k,{blinds:.4,angle:18});honkWord(k,from+.1,230,300,150,-12);
}
function notepad(k){
  k.bg('#3d3428');for(let y=40;y<720;y+=110)k.rect(0,y,1280,4,'#2a231a');
  k.layer({x:640,y:370,rot:-6+k.p(43,45.6)*3,scale:mix(1,1.1,k.p(43,45.6,'linear'))},()=>{
    k.rr(-250,-300,500,600,10,'#f3eeda',{stroke:INK,width:5});for(let i=0;i<8;i++)k.rect(-220,-170+i*58,440,2,'#9db4c4');
    for(let i=0;i<9;i++)k.circle(-200+i*50,-300,9,'#555');
    k.text('STATEMENT',0,-215,{size:44,font:'Courier 10 Pitch',fill:INK});
    k.typed('"Honk."',-200,-118,{start:43.2,cps:9,size:52,font:'Courier 10 Pitch',fill:INK,cursor:''});
    if(k.t>44.3){k.line([[-200,-95],[-20,-95]],'#a3241d',5);k.text('(underlined)',-200,-2,{size:30,font:'Courier 10 Pitch',fill:'#a3241d',align:'left'})}
    // a very flattering sketch
    k.layer({x:40,y:190,scale:.55},()=>{k.plate(()=>bird(k,0,0,1),{silhouette:'#555a62'})});
  });
  k.vignette(.7);k.grain(.14);
}
function copFace(k,id,from,deg){
  dutch(k,deg,mix(1.08,1.2,k.p(from,from+2.2,'linear')),()=>{k.art(wall,0,0,{anchor:'top'});
    sleuth(k,id,id==='m'?560:720,1350,3.1,{emotion:id==='m'?'confident':'excited',shadow:false})});
  noir(k,null,.8);k.spot([[id==='m'?520:760,260,560]],{dark:.42});stock(k,{blinds:.3,angle:id==='m'?-24:24});
}
// ---- the lawyer -----------------------------------------------------------
function lawyerEntrance(k){
  const u=k.p(55,59,'inOut'),v=k.vertigo(u,{from:1000,to:440}),open=k.p(55,55.7,'out');
  k.stage3d(v,[
    {z:1800,draw:()=>k.layer({x:640,y:360,scale:3.3},()=>{k.rect(-640,-360,1280,720,'#2f353d');for(let x=-600;x<640;x+=150)k.rect(x,-360,8,720,'#20252b');
      k.rect(-150*open,-250,300*open,640,'#e9e4d2');k.rect(-165,-265,15,660,'#14161a');k.rect(150,-265,15,660,'#14161a')})},
    {z:1000,draw:()=>{k.actor('a',640,790,1.55,{motion:k.t>59?'present':'idle',from:59,emotion:'deadpan'})}}
  ]);
  noir(k,null,.8);
  if(u<.6)k.godrays(640,120,{alpha:.25*(1-u),spread:1.2});
  stock(k,{blinds:.3});
  k.nameCard('MR. VELLUM','Attorney. Waterfowl only. Undefeated.',57.4,62,{x:60,y:520,color:CREAM});
}
function threeWay(k){
  const slide=k.p(62,62.5,'expoOut');
  const goosePane=()=>{k.bg('#59616b');bird(k,-210-(1-slide)*300,720,2.3);noir(k,()=>beakColour(k,-210-(1-slide)*300,720,2.3))};
  const lawPane=()=>{k.layer({x:(1-slide)*400},()=>{k.rect(400,0,900,720,'#2c323a');k.actor('a',1040,1180,2.7,{emotion:'deadpan',shadow:false})});noir(k)};
  const kylePane=()=>{k.layer({y:(1-slide)*400},()=>{k.rect(300,0,700,720,'#77808a');sleuth(k,'k',655,1160,2.6,{motion:'point-left',from:62,shadow:false})});noir(k,null,.8)};
  k.bg('#000');
  k.split([{pts:[[0,0],[500,0],[360,720],[0,720]],draw:goosePane},{pts:[[500,0],[880,0],[960,720],[360,720]],draw:kylePane},{pts:[[880,0],[1280,0],[1280,720],[960,720]],draw:lawPane}],{gap:12,color:CREAM});
  stock(k,{blinds:.2,vig:.5});
}
function eyesLine(k){
  dutch(k,-10,mix(1,1.3,k.p(68,72,'in')),()=>{k.bg('#98a0aa');sleuth(k,'m',640,1680,4.1,{hatOff:[40,2],tilt:14,emotion:'suspicious',shadow:false})},{x:640,y:350});
  noir(k,null,.5);k.spot([[630,250,700]],{dark:.5});stock(k,{blinds:.3,angle:22});
}
// ---- the reflection in the eye: an endless zoom ----------------------------
const big=(k,fill)=>k.rect(-200,-440,1680,1600,fill);
const loop=[
  { // A: the goose's eye
    px:640,py:330,pr:200,
    draw(k){big(k,'#e9e7de');for(let i=0;i<70;i++){const x=rnd(i,21)*1500-100,y=rnd(i,22)*900-90;k.arc(x,y,26,110,250,{stroke:'#c3c6c2',width:4})}
      k.circle(640,330,292,'#f7f5ec',{stroke:'#c3c6c2',width:6});k.circle(640,330,248,ORANGE,{stroke:INK,width:12});k.circle(640,330,200,'#05060a');
      k.line([[300,40],[860,130]],INK,46);
      k.poly([[1010,380],[1420,470],[1400,560],[990,520]],ORANGE,{stroke:INK,width:8});k.line([[1010,455],[1400,520]],INK,6);k.ellipse(1150,520,60,24,MUSTARD)}
  },
  { // B: who is that handsome man
    px:975,py:330,pr:180,
    draw(k){big(k,'#8d949c');k.art(kitchen,0,0,{anchor:'top'});k.rect(-200,610,1680,600,'#5d6158');
      k.circle(190,170,86,'#f4f0e4',{stroke:INK,width:8});k.line([[190,170],[190,104]],INK,8);k.line([[190,170],[190,118]],INK,12);k.text('12:00',190,306,{size:34,font:'Courier 10 Pitch',fill:INK,quiet:true});
      sleuth(k,'k',500,1120,2.35,{motion:'carry',emotion:'excited',shadow:false});
      const chew=Math.sin(k.t*9)*7;k.art(hamPlate,505,545+chew,{scale:1.9});
      k.line([[1080,520],[1190,790]],'#aeb6bd',34);k.circle(975,330,204,'#d5dade',{stroke:INK,width:8});}
  },
  { // C: the accomplice
    px:330,py:300,pr:185,
    draw(k){big(k,'#454c55');for(let x=-180;x<1500;x+=130)k.rect(x,-440,12,1600,'#343a42');
      k.circle(330,300,214,'#b9a15a',{stroke:INK,width:8});k.circle(330,300,185,'#05060a');
      sleuth(k,'m',850,1120,2.35,{motion:'carry',emotion:'confident',shadow:false});
      k.layer({x:850,y:545,rot:-8+Math.sin(k.t*2)*3,scale:1.5},()=>{k.rr(-58,-70,116,140,18,MUSTARD,{stroke:INK,width:5});k.rr(-44,-94,88,28,6,'#c23b33',{stroke:INK,width:5});k.rr(-58,-26,116,58,4,CREAM);k.text('MUSTARD',0,14,{size:24,font:'Anton',weight:400,fill:INK,quiet:true})});}
  }
];
function nest(k,i,depth,e){
  const s=loop[i%3];s.draw(k);if(!depth)return;
  const c=k.ctx;c.save();c.beginPath();c.arc(s.px,s.py,s.pr,0,Math.PI*2);c.clip();c.translate(s.px,s.py);c.scale(s.pr/735,s.pr/735);c.translate(-640,-360);nest(k,i+1,depth-1,0);c.restore();
  // glass: a curved highlight that melts away as we fall through
  k.arc(s.px,s.py,s.pr*.84,285,345,{stroke:'#ffffff',width:12,alpha:.7*(1-e)});
  k.circle(s.px,s.py,s.pr,k.rad(s.px,s.py,s.pr,[0,'#00000000'],[.7,'#00000000'],[1,'#000000']),{alpha:1-e});
}
const ZOOM=72,LEG=4.4;
function reflection(k){
  const q=clamp((k.t-ZOOM)/LEG,0,3.999),i=Math.floor(q),e=i===3?0:ease.inOut(clamp((q-i-.38)/.62));
  const s=loop[i%3],r=s.pr/735,Z=(1/r)**e,fX=(s.px-640*r)/(1-r),fY=(s.py-360*r)/(1-r),c=k.ctx;
  c.save();c.translate(fX,fY);c.scale(Z,Z);c.translate(-fX,-fY);
  if(i===3){const z=mix(1,1.14,k.p(ZOOM+3*LEG,89,'out'));c.translate(640,330);c.scale(z,z);c.translate(-640,-330)}
  nest(k,i,2,e);c.restore();
  k.vignette(.75);k.grain(.16);
  if(e>.05&&e<.95)k.vignette(.6*Math.sin(e*Math.PI));
}
// ---- consequences ----------------------------------------------------------
function chiefReturns(k){
  dutch(k,-6,1.1,()=>{officeSet(k);k.actor('l',300,940,1.75,{motion:k.t<91.8?'arms-folded':'skeptical'});sleuth(k,'m',880,940,1.75,{motion:k.t>91.9?'point':'idle',from:91.9});sleuth(k,'k',1120,940,1.75,{motion:'nod'})});
  noir(k);stock(k);
}
function bigHonk(k){
  const u=k.p(94.2,97,'linear'),honk=k.t>94.2?.8+.4*Math.abs(Math.sin(k.t*19)):0,roll=k.t<94.2?0:Math.sin((k.t-94.2)*9)*10*(1-u);
  const shot=()=>{const cam={zoom:k.t<94.2?1:mix(1.3,1.1,u),rot:roll-4,shake:k.on(94.2,96)?16*(1-u):0};
    k.bg('#59616b');k.cam(cam,()=>{k.rays(760,300,'#848d98',{count:18,speed:k.t>94.2?.12:0});bird(k,-170,790,3.1,{honk})});noir(k,()=>k.cam(cam,()=>beakColour(k,-170,790,3.1,{honk})),.75)};
  const many=()=>{k.bg('#3b414a');const x=575,y=730,o={honk};bird(k,x,y,1.45,o);noir(k,()=>beakColour(k,x,y,1.45,o),.75)};
  if(k.on(94.25,95.05))k.kaleido(many,{n:10,spin:(k.t-94.25)*.9,zoom:1.05});else shot();
  if(k.on(94.2,96.4)){for(let i=0;i<4;i++)k.ring(880,330,94.2+i*.28,{color:CREAM,r:820,dur:1,width:22})}
  stock(k,{blinds:0,vig:.6});honkWord(k,95.05,1050,190,170,10);
}
function reversal(k){
  const u=k.p(97.4,108,'inOut'),gs=mix(2.3,2.5,u),gx=-260,gy=760,honk=k.on(98.2,99.4)?.8:0;
  k.cam({zoom:1.03,rot:5},()=>{
    k.art(wall,0,0,{anchor:'top'});
    sleuth(k,'m',820,790,1.35,{motion:k.t>103.4?'argue':'hands-up',from:97,emotion:'nervous'});
    sleuth(k,'k',1110,790,1.35,{motion:'nervous'});
    table(k,520);
    bird(k,gx,gy,gs,{honk,fedora:true});
    k.art(hamPlate,740,590,{scale:1.35});
  });
  noir(k,()=>k.cam({zoom:1.03,rot:5},()=>{beakColour(k,gx,gy,gs,{honk});k.art(hamPlate,740,590,{scale:1.35})}));
  const a=Math.sin(k.t*2.1)*26;k.spot([[360+a,320,560],[960+a,340,520],[740,560,300]],{dark:.55});k.line([[960,-20],[960+a*2,80]],'#000',5);k.poly([[900+a*2,110],[936+a*2,66],[984+a*2,66],[1020+a*2,110]],'#23262c',{stroke:'#000',width:3});k.ellipse(960+a*2,112,36,9,'#fff6cf');stock(k,{blinds:.2,vig:.55});honkWord(k,98.2,330,120,100);
}
function theEnd(k){
  // iris closes on the new detective
  reversal(k);
  const r=mix(1000,0,k.p(106.2,107.6,'inOut')),c=k.ctx;
  c.save();c.beginPath();c.rect(-10,-10,1300,740);c.arc(250,330,Math.max(.1,r),0,Math.PI*2,true);c.fillStyle='#000';c.fill();c.restore();
}
function credits(k){
  k.bg('#000');
  k.text('THE END',640,300,{size:120,font:'Anton',weight:400,fill:CREAM,tracking:18,alpha:k.p(107.6,108.1)*(1-k.p(109.4,109.8)),quiet:true});
  k.text('No hams were recovered.',640,380,{size:32,font:'Lora',italic:true,weight:400,fill:PINK,alpha:k.p(108,108.5)*(1-k.p(109.4,109.8))});
  if(k.on(109.6,113.6)){
    ['THE LONG HONK','Detective ........ Matthew','Other Detective ........ Kyle','Suspect, later Detective ........ A Goose','Counsel ........ Mr. Vellum','Chief ........ Linda','Ham ........ (deceased)'].forEach((r,i)=>k.text(r,640,110+i*52,{size:i?30:44,font:i?'Lora':'Anton',weight:400,fill:CREAM,alpha:k.p(109.6+i*.12,110+i*.12),small:true,quiet:true}));
    const x=mix(-240,1420,k.p(109.6,113.6,'linear'));
    k.layer({y:Math.abs(Math.sin(k.t*8))*-10},()=>{bird(k,x,600,.6,{fedora:true});beakColour(k,x,600,.6,{feet:true});k.art(hamPlate,x+185,497,{scale:.55})});
  }
}
function stinger(k){
  const honk=k.on(114,115)?1:0,cam={zoom:mix(1.02,1.16,k.p(113.6,118,'linear')),rot:-6},s=3.6,x=-200,y=960;
  k.bg('#6a737e');k.cam(cam,()=>bird(k,x,y,s,{honk,fedora:true}));
  noir(k,()=>k.cam(cam,()=>beakColour(k,x,y,s,{honk})));
  stock(k,{blinds:.45});honkWord(k,114,240,240,130,-10);
  k.fade(117.3,118,{out:true});
}

const shots=[[0,coldOpen],[3.6,kyleEyes],[7,wetStreet],[10.6,title],[16,chiefShot],[19.2,planShot],[26.4,noHams],[28.2,deepFocus],
  [37,k=>roomWide(k,'kyle')],[41.1,k=>gooseEye(k,41.1)],[43,notepad],[45.6,k=>copFace(k,'m',45.6,-9)],[47.8,k=>copFace(k,'k',47.8,9)],[50,k=>copFace(k,'k',50,-14)],[51.6,k=>gooseEye(k,51.6)],[53,k=>roomWide(k,'cops')],
  [55,lawyerEntrance],[62,threeWay],[68,eyesLine],[ZOOM,reflection],[89,chiefReturns],[93.6,bigHonk],[97.4,reversal],[106.2,theEnd],[107.6,credits],[113.6,stinger]];

export default defineFilm({
  id:'goose-noir',title:'THE LONG HONK',tagline:'Somebody ate the office ham. Somebody is not talking.',seconds:118,
  cast:{
    m:{name:'Matthew',emotion:'confident',rig:rig('0595_athletic_academic','0564_athletic_mechanic')},
    k:{name:'Kyle',emotion:'excited',rig:rig('0936_petite_academic','068_plussize_bohemian')},
    l:{...CO.cast.l,name:'Chief Linda'},
    a:{name:'Mr. Vellum',emotion:'deadpan',rig:rig('2001_tall_robot_service_butler')},
    g:{name:'The Goose',rig:rig('068_plussize_bohemian')}
  },
  lines:[
    {from:.5,to:3.4,who:'m',text:'The ham left us on a Tuesday.'},
    {from:3.8,to:6.8,who:'k',text:'I\'ve never seen a plate so empty.'},
    {from:7.2,to:10.4,who:'m',text:'It was a city that did not label its lunch.'},
    {from:16.3,to:18.9,who:'l',text:'That ham was for Friday.'},
    {from:19.3,to:22.6,who:'m',text:'Relax. I have a plan. We accuse everyone.'},
    {from:22.8,to:26.3,who:'k',text:'Better plan: we bait them with a second ham.'},
    {from:26.5,to:28.1,who:'l',text:'No more hams.'},
    {from:28.5,to:30.8,who:'m',text:'And then there was him.'},
    {from:31.2,to:34.7,who:'m',text:'Care to explain the mustard on your beak?'},
    {from:35.1,to:36.8,who:'g',text:'Honk.'},
    {from:37.3,to:40.6,who:'k',text:'Where were you at twelve o\'clock?'},
    {from:41.2,to:42.9,who:'g',text:'Honk.'},
    {from:43.2,to:45.5,who:'k',text:'Got it. Every word.'},
    {from:45.7,to:47.7,who:'m',text:'I\'ll be bad cop.'},
    {from:47.9,to:49.9,who:'k',text:'I\'ll be worse cop.'},
    {from:50.1,to:51.5,who:'k',text:'HONK.'},
    {from:51.7,to:52.9,who:'g',text:'...Honk?!'},
    {from:53.1,to:55,who:'m',text:'Kyle. His mother.'},
    {from:55.4,to:57.6,who:'a',text:'Not one more honk.'},
    {from:59,to:61.9,who:'a',text:'My client was never near that ham.'},
    {from:62.5,to:65,who:'k',text:'He is COVERED in mustard!'},
    {from:65.2,to:67.8,who:'a',text:'That is his natural mustard.'},
    {from:68.2,to:71.8,who:'m',text:'Look in his eyes, Kyle. Eyes can\'t hire lawyers.'},
    {from:72.4,to:75.6,who:'k',text:'I see... a reflection. Twelve o\'clock.'},
    {from:76.5,to:79.3,who:'k',text:'Some handsome devil is eating our ham!'},
    {from:79.5,to:81.3,who:'m',text:'Kyle. That\'s you.'},
    {from:81.6,to:84.7,who:'k',text:'Then who\'s that bringing me mustard?'},
    {from:86,to:88.7,who:'m',text:'...No further questions.'},
    {from:89.3,to:91.6,who:'l',text:'Well? Who ate my ham?'},
    {from:91.9,to:93.6,who:'m',text:'The goose.'},
    {from:98.2,to:99.6,who:'g',text:'Honk.'},
    {from:100,to:103.1,who:'k',text:'He wants to know where we were at lunch.'},
    {from:103.4,to:106.2,who:'m',text:'Say nothing. Get a lawyer.'},
    {from:114.2,to:117.4,who:'g',text:'(translated) It was a really good ham.'}
  ],
  draw(k){
    k.captionStyle={fill:CREAM,accent:'#f0a95c',bg:'#000000d8'};
    let shot=shots[0][1];for(const [at,fn] of shots)if(k.t>=at)shot=fn;
    k.bg('#000');shot(k);
    // whip pans and hard flashes of dark on the big cuts
    if(k.t>=45.35&&k.t<45.85)k.whip(45.6,notepad,c=>copFace(c,'m',45.6,-9));
    if(k.t>=67.8&&k.t<68.2)k.whip(68,threeWay,eyesLine,{dir:-1});
    if(k.t<107.6)k.letterbox(2);
    for(const at of [16,28.2,37,55,89,97.4]){const u=Math.abs(k.t-at);if(u<.25)k.rect(0,0,1280,720,'#000',{alpha:1-u/.25})}
    k.fade(0,.5);
  },
  sound(s){
    const brush={shaker:'x.-.x.-x',kick:'x.......x.......'};
    const theme={bpm:80,swing:.18,chords:'Cm Cm Fm G7',drums:brush,
      parts:[{voice:'bass',mode:'arp',octave:2,pattern:'x...x...x...x...',gain:.6,length:3},{voice:'piano',octave:4,pattern:'......x.......x.',gain:.3,length:3}],
      melody:[{voice:'brass',notes:'-:4 G4:6 C5:2 D#5:4 D5:10 -:6 F5:6 D#5:2 C5:4 B4:12 -:4',gain:.34,loop:true}]};
    s.music(theme,{from:0,to:10.6,gain:.45,fadeIn:.5});
    s.bed('rain_light',0,16,.22);s.q('thunder_roll',.1,{gain:.35});s.q('thunder_roll',7,{gain:.3,pan:.4});
    s.q('footsteps_walk',7.2,{gain:.35});
    s.q('riser_short',10.5,{gain:.35});
    s.music({bpm:80,chords:'Cm Ab G7 Cm',drums:{boom:'x...............',snare:'............x...'},parts:[{voice:'strings',pattern:'x...............',length:15,gain:.45},{voice:'bass',mode:'root',octave:2,pattern:'x.......x.......',length:6}],
      melody:[{voice:'brass',notes:'-:8 -:8 C5:4 D#5:4 F#5:8 G5:16',gain:.5}]},{from:10.6,to:16,gain:.55});
    s.q('goose_honk',12.4,{gain:.6});s.q('impact_boom',13.3,{gain:.3});
    s.music(theme,{from:16,to:26.4,gain:.34});s.bed('amb_office',16,37,.15);
    s.q('door_slam',16,{gain:.3});s.q('impact_thud',26.4,{gain:.4});
    s.music({bpm:80,chords:'Cm Dbmaj7',parts:[{voice:'strings',pattern:'x...............',length:15,gain:.4},{voice:'sub',mode:'root',octave:2,pattern:'x.......',length:6}]},{from:28.2,to:34.8,gain:.45,fadeIn:.8});
    s.q('goose_honk',35,{gain:.7});s.q('impact_boom',35,{gain:.25});
    s.bed('station_offair_hum',37,55,.14);
    s.music({bpm:88,chords:'Cm Cm G7 G7',drums:{tom:'x.......x.......',hat:'..x...x.'},parts:[{voice:'bass',mode:'root',octave:2,pattern:'x..x..x.x..x..x.',gain:.5}]},{from:37,to:49.9,gain:.3});
    s.q('light_switch',37,{gain:.5});s.q('goose_honk',41.2,{gain:.65,rate:.9});s.q('keyboard_typing',43.2,{gain:.3,to:44.4});s.q('paper_rustle',43,{gain:.3});
    s.q('whoosh_fast',45.4,{gain:.4});s.q('impact_slap',47.8,{gain:.35});
    s.q('goose_honk',50.1,{gain:.45,rate:.65});s.q('goose_honk',51.7,{gain:.7,rate:1.25});s.q('crowd_gasp',53,{gain:.3});
    s.q('door_open_creak',55,{gain:.5});s.q('reverse_swell',55.6,{gain:.3});
    s.music({bpm:96,chords:'Fm Fm C C',drums:{snap:'....x.......x...',hat:'x.x.'},parts:[{voice:'bass',mode:'arp',octave:2,pattern:'x...x...x...x...',length:3},{voice:'organ',pattern:'..x.....',gain:.25}],
      melody:[{voice:'marimba',notes:'C5:2 F5:2 G#5:4 G5:2 F5:2 C5:4 E5:2 G5:2 C6:4 -:8',loop:true,gain:.4}]},{from:56.5,to:68,gain:.36});
    s.q('commercial_sparkle',57.4,{gain:.25});s.q('whoosh_fast',62,{gain:.45});s.q('clipboard_clack',65.2,{gain:.3});
    s.q('riser_long',68,{gain:.35});
    s.music({bpm:109,chords:'Cm Abmaj7 Fm G7',drums:{kick:'x.......x.......',hat:'..x...x.'},parts:[{voice:'bell',mode:'arp',octave:4,pattern:'x.x.x.x.x.x.x.x.',gain:.22},{voice:'pad',pattern:'x...............',length:15,gain:.4},{voice:'bass',mode:'root',octave:2,pattern:'x.......',length:6}]},{from:ZOOM,to:85.6,gain:.42});
    for(const i of [1,2,3])s.q('whoosh_slow',ZOOM+i*LEG-1.3,{gain:.45,pan:i%2?-.3:.3});
    s.q('goose_honk',85.6,{gain:.6,rate:.75});s.q('sub_drop',85.6,{gain:.35});
    s.bed('amb_office',87,93.4,.15);
    s.music(theme,{from:89,to:91.8,gain:.25,fadeOut:.1});
    s.q('riser_short',92.6,{gain:.25});
    s.q('goose_honk',94.2,{gain:1});s.q('goose_honk',94.5,{gain:.8,rate:.72});s.q('impact_crash',94.2,{gain:.45});s.q('impact_glass_break',94.9,{gain:.35});s.q('goose_honk',95.4,{gain:.6,rate:1.3});s.q('hull_groan',95.6,{gain:.3});
    s.music(theme,{from:97.4,to:107.6,gain:.4});s.q('goose_honk',98.2,{gain:.6,rate:.85});s.q('plate_clink',97.5,{gain:.4});s.bed('station_offair_hum',97.4,106,.12);
    s.music({bpm:96,swing:.25,chords:'Cm Fm G7 Cm',drums:{shaker:'x.-x',snap:'....x.......x...'},parts:[{voice:'bass',mode:'arp',octave:2,pattern:'x...x...x...x...',length:3},{voice:'piano',pattern:'..x...x.',gain:.3}],
      melody:[{voice:'whistle',notes:'G5:4 D#5:2 C5:2 -:8 F5:4 C5:2 G#4:2 -:8 D5:2 D#5:2 F5:2 D5:2 -:8 C5:16',gain:.3}]},{from:107.6,to:113.6,gain:.45});
    s.q('goose_honk',112.3,{gain:.45,rate:1.1});
    s.bed('rain_light',113.6,118,.18);s.q('goose_honk',114,{gain:.7,rate:.85});
    s.music({bpm:80,chords:'Cm',parts:[{voice:'strings',pattern:'x...............',length:14,gain:.5},{voice:'bass',mode:'root',octave:2,pattern:'x...............',length:14}],melody:[{voice:'brass',notes:'G4:3 D#4:3 C4:10',gain:.45}]},{from:115,to:118,gain:.45});
  }
});
