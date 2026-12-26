// NOBODY CHEW: silent running, red light, and one egg sandwich.
import {defineFilm,ease,clamp,mix,rnd,W,H,TAU} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import {eggSandwich,waxPaper,sweat,redLight,noiseMeter,echoVision,periscope,onomatopoeia} from './silent-running-sandwich-art.mjs';

const who=(id,name)=>({name,rig:asset(id).rig});
const bgSet=(k,id,s=1,o={})=>place(k,id,640,360+360*s,{scale:s,...o});
const head=(y,s)=>y-345*s;
// an actor who is visibly suffering
function man(k,id,x,y,s,o={},wet=true){k.actor(id,x,y,s,{shadow:false,...o});if(wet)sweat(k,x,head(y,s),s,{seed:id.charCodeAt(0)})}
// close-up with the face at fx,fy
const cu=(k,id,fx,fy,s,o)=>man(k,id,fx,fy+345*s,s,o);
const holding=(k,x,y,s,o={})=>{waxPaper(k,x,y+14*s,s*.95,1);eggSandwich(k,x,y,s,o)};
const DRIPS=[36.0,37.2,38.4];

// ---- shots -----------------------------------------------------------------
function eyes(k){
  const u=k.p(0,3.2,'linear');
  k.cam({zoom:mix(1.02,1.14,u)},()=>{k.plate(()=>bgSet(k,'set.sonar-room',2.2),{blur:14});cu(k,'c',640,330,6,{emotion:'suspicious'})});
  redLight(k);k.letterbox(mix(3.4,2.39,k.p(0,.8)));
}
function wideRoom(k,u){
  k.stage3d({x:mix(560,720,u),y:360,z:mix(0,170,u),focus:1000,aperture:14},[
    {z:1500,draw:()=>bgSet(k,'set.sonar-room',1.62)},
    {z:1000,draw:()=>{man(k,'o',235,725,1.05,{emotion:'nervous'});man(k,'c',520,715,1.12,{emotion:'suspicious',motion:'present',from:3.4});man(k,'m',830,725,1.08,{emotion:'confident'});man(k,'k',1045,725,1.08,{emotion:'warm'});place(k,'prop.triangle-sandwich',1100,560,{scale:.01})}},
    {z:640,draw:()=>{k.rect(-200,96,1700,34,'#241416');k.rect(-200,104,1700,7,'#6a4a44');place(k,'prop.valve-wheel',1230,590,{scale:1.6,spin:0})}}
  ]);
  redLight(k);
}
function title(k){
  const u=k.t-9;
  k.cam({zoom:mix(1,1.12,k.p(9,14,'linear'))},()=>bgSet(k,'set.sonar-console-close'));
  redLight(k,.9);
  const c=k.ctx,a=u*2.4-1.9;c.save();c.globalCompositeOperation='screen';
  for(let i=0;i<14;i++)k.poly([[640,360],[640+Math.cos(a-i*.07)*900,360+Math.sin(a-i*.07)*900],[640+Math.cos(a-(i+1)*.07)*900,360+Math.sin(a-(i+1)*.07)*900]],'#3dff9a',{alpha:.2*(1-i/14)});
  c.restore();
  k.kinetic('NOBODY',640,300,{start:9.5,by:'char',stagger:.11,style:'blur',size:176,font:'Anton',weight:400,fill:'#e9fff2',tracking:18});
  k.kinetic('CHEW',640,482,{start:10.4,by:'char',stagger:.14,style:'slam',size:200,font:'Anton',weight:400,fill:'#ff5540',tracking:26});
  k.text('A RizzTV ORIGINAL THRILLER  ·  DEPTH: VERY',640,560,{size:24,weight:600,fill:'#9dffc8',tracking:6,alpha:k.p(11.4,12)});
}
function kyleReveals(k){
  const u=k.p(14,18.5,'linear'),rise=k.p(14.2,15.3,'back');
  k.stage3d({x:640,z:mix(0,130,u),focus:k.keys([[14,1700],[14.4,1700],[15.6,800]]),aperture:34},[
    {z:1800,draw:()=>bgSet(k,'set.submarine-torpedo-bay',2.3)},
    {z:1100,draw:()=>cu(k,'k',560,300,3.5,{emotion:'triumphant',motion:'present',from:14.2})}
  ]);
  redLight(k,.9);
  // the egg is the only thing aboard still in colour
  k.stage3d({x:640,z:mix(0,130,u)},[{z:900,draw:()=>holding(k,850,mix(950,450,rise),1.5,{rot:-6+Math.sin(k.t*2)*2})}]);
}
const unwrapScene=k=>{man(k,'m',270,800,1.45,{emotion:'nervous',motion:'concerned',from:19});man(k,'k',760,800,1.55,{emotion:'warm'});const op=k.p(18.8,21.8,'linear');eggSandwich(k,760,530,1.3);waxPaper(k,760,540,1.3,op);man(k,'o',1110,790,1.3,{emotion:'nervous'},false)};
function crinkle(k){
  echoVision(k,unwrapScene,{x:760,y:530,since:18.6,speed:760});
  onomatopoeia(k,'CRINKLE',990,210,18.7,{fill:'#eafff2',stroke:'#0a5a36',size:104});
  onomatopoeia(k,'CRONKLE',300,170,19.9,{fill:'#eafff2',stroke:'#0a5a36',size:118,rot:7});
  onomatopoeia(k,'CRANKLE!',850,190,21,{fill:'#fff',stroke:'#b3150c',size:150,dur:1.5});
}
function twoFace(k,id){
  const flip=id==='k';
  k.plate(()=>bgSet(k,'set.submarine-torpedo-bay',1.8),{blur:8});
  if(flip){cu(k,'k',500,300,4,{emotion:'warm'})}
  else cu(k,'m',700,300,4.2,{emotion:'impatient',motion:'argue',from:22.6});
  redLight(k);
  if(flip)holding(k,930,470,1.7,{rot:-8});
}
function sniff(k){
  const u=k.p(27.4,31.2,'inOut');
  k.stage3d({...k.vertigo(u,{from:1150,to:430}),x:640,y:360,roll:mix(0,-7,u)},[
    {z:1800,draw:()=>bgSet(k,'set.submarine-torpedo-bay',3.4)},
    {z:1000,draw:()=>cu(k,'c',600,320,3.6,{emotion:'suspicious'})}
  ]);
  // the smell arrives
  for(let i=0;i<3;i++){const q=k.p(27+i*.5,30+i*.5,'out'),pts=[];for(let j=0;j<=20;j++){const x=mix(1320,720,q)+j*22;pts.push([x,330+i*44+Math.sin(j*.8-k.t*5+i*2)*20])}k.line(pts,'#cfe04a',12,{alpha:.55*q})}
  redLight(k,.82);k.letterbox(mix(2.39,2.9,u));
}
function plan(k){
  k.cam({zoom:mix(1,1.07,k.p(31.5,35,'linear')),rot:3},()=>{
    k.plate(()=>bgSet(k,'set.sonar-room',1.5),{blur:5});
    man(k,'m',400,1000,1.9,{emotion:'confident',motion:'point',from:32});man(k,'k',890,1000,1.9,{emotion:'excited',motion:'nod',from:33});
    redLight(k);holding(k,765,570,.9,{rot:-8});
  });
}
function dripPanel(k){
  k.bg('#5a666c');bgSet(k,'set.submarine-broom-closet',1.7);
  const bx=330,by=600;place(k,'prop.metal-bucket',bx,by+70,{scale:1.7});
  k.rect(bx-90,70,180,30,'#8b6b34');k.rect(bx-14,95,28,30,'#8b6b34');
  for(const d of [...DRIPS,39.6,40.8]){const q=(k.t-(d-.55))/.55;if(q>0&&q<1){const y=mix(130,by-80,q*q);k.ellipse(bx,y,11,17,'#cfefff',{stroke:'#3a6a88',width:3})}
    k.ring(bx,by-80,d,{color:'#fff',r:150,dur:.7});onomatopoeia(k,'PLIP',bx+130,by-220,d,{size:78,stroke:'#174a66',dur:.6})}
}
function chewPanel(k,food){
  const fast=k.t>39,bites=fast?1+Math.floor((k.t-39)*5)*.3:DRIPS.filter(d=>k.t>=d).length*.7;
  const hit=fast?(k.t*5%1<.45):DRIPS.some(d=>k.t>=d&&k.t<d+.22);
  k.plate(()=>bgSet(k,'set.submarine-torpedo-bay',1.8),{blur:5});
  k.cam({shake:fast?5:0},()=>{if(!food)cu(k,'k',940,300,3,{emotion:fast?'excited':'warm'});else holding(k,hit?952:1040,hit?392:520,hit?1.15:1,{bites:Math.min(3,bites),rot:-8})});
  if(!food)return;
  for(const d of DRIPS)onomatopoeia(k,'munch',740,190,d,{size:66,rot:-12,dur:.6});
  if(fast)for(let i=0;i<8;i++)onomatopoeia(k,'MUNCH',760+rnd(i,5)*420,130+rnd(i,6)*400,39+i*.24,{size:60+rnd(i,7)*40,rot:rnd(i,8)*30-15,dur:.8});
}
function dripSplit(k){
  const u=k.p(35,35.5,'out');
  k.split([{pts:[[0,0],[700,0],[580,720],[0,720]],draw:()=>k.layer({x:mix(-600,0,u)},()=>dripPanel(k))},{pts:[[700,0],[1280,0],[1280,720],[580,720]],draw:()=>k.layer({x:mix(600,0,u)},()=>chewPanel(k,false))}],{gap:14,color:'#0a0000'});
  redLight(k,.85);
  k.split([{pts:[[700,0],[1280,0],[1280,720],[580,720]],draw:()=>k.layer({x:mix(600,0,u)},()=>chewPanel(k,true))}],{gap:0,color:'#0000'});
}
function bucketHead(k,x,y,s){
  k.actor('k',x,y,s,{emotion:'warm',motion:'present',from:41,shadow:false});
  k.layer({x,y:head(y,s)-12*s,sx:s*1.15,sy:-s*1.15,rot:Math.sin(k.t*9)*(k.t>43.4?5:0)},()=>place(k,'prop.metal-bucket',0,58));
}
function bucket(k){
  const chomp=k.t>43.4;
  const scene=()=>{man(k,'m',300,880,1.6,{emotion:chomp?'nervous':'confident',motion:chomp?'hands-up':'present',from:chomp?43.6:41});bucketHead(k,840,880,1.6)};
  const food=()=>holding(k,900,590,.9,{bites:2,rot:-8});
  if(chomp&&k.t<44.9){echoVision(k,scene,{x:840,y:300,since:43.4,speed:2400});k.cam({shake:12*(1-k.p(43.4,44.9))},()=>{onomatopoeia(k,'CHOMP',640,250,43.45,{size:250,dur:1.45,rot:-5})})}
  else{k.cam({shake:chomp?3:0},()=>{bgSet(k,'set.submarine-torpedo-bay',1.25);scene()});redLight(k);food()}
}
// Bullet time: a slice of egg leaves the sandwich and the world stops to watch.
const eggFall=t=>t<53.6?mix(215,455,clamp((t-46.5)/7.1)**1.25):455;
function slice(k,x,y,s,spin){k.layer({x,y,scale:s,rot:spin},()=>{k.ellipse(0,0,56,42,'#fffdf2',{stroke:'#6a5a3a',width:5});k.circle(6,3,21,'#ffbe17');k.circle(0,-4,6,'#ffe28a');k.circle(-30,8,6,'#5fae3c')})}
function fall(k){
  const u=k.p(46.5,54,'linear'),t=k.t,caught=t>=53.6,dive=ease.inOut(clamp((t-48.5)/5.1));
  const ex=640+Math.sin(u*3)*40,ey=eggFall(t);
  const cam={x:mix(520,720,ease.inOut(u)),y:mix(330,370,u),z:k.keys([[46.5,260],[49,0],[53.6,120],[56,160]]),roll:mix(-9,9,u)*(caught?1-k.p(53.6,54.4):1),focus:k.keys([[46.5,800],[49,800],[50.5,1150],[52,800]]),aperture:30};
  k.stage3d(cam,[
    {z:1900,draw:()=>bgSet(k,'set.submarine-torpedo-bay',2.6)},
    {z:1150,draw:()=>k.atTime(46.6,()=>{man(k,'c',300,790,1.3,{emotion:'nervous',motion:'hands-up',from:46});man(k,'o',1060,790,1.3,{emotion:'nervous'});man(k,'k',720,760,1.3,{emotion:'excited'});holding(k,760,490,.6,{bites:2})})},
    {z:900,draw:()=>{const mx=mix(-420,ex-420,dive);k.actor('m',mx,mix(700,655,dive),1.35,{rot:mix(8,68,dive),motion:'carry',from:48.5,emotion:caught?'triumphant':'nervous',shadow:false});
    }},
    {z:520,draw:()=>{place(k,'prop.valve-wheel',150+u*60,660,{scale:2.2,spin:0});k.rect(-200,56,1800,40,'#241416')}}
  ]);
  redLight(k,.88);
  // the egg keeps its colour, even at this speed
  k.stage3d(cam,[
    {z:900,draw:()=>{if(caught){k.circle(ex,ey+22,34,'#eebd96',{stroke:'#4a2c12',width:4});slice(k,ex,ey,.9,8)}}},
    {z:800,draw:()=>{if(!caught){for(let i=1;i<6;i++)k.layer({alpha:.4-i*.07},()=>slice(k,ex,ey-i*30,.9,u*540-i*14));slice(k,ex,ey,1.15,u*540)}k.ring(ex,ey,53.6,{color:'#fff',r:220,dur:.6})}}
  ]);
  if(!caught){k.text(`${((455-ey)/360).toFixed(2)} m TO DECK`,1000,470,{size:34,font:'Courier 10 Pitch',fill:'#8dffc0',stroke:'#000',width:6,quiet:true});k.rr(34,150,218,44,8,'#000a');k.text('▮▮ EXTREMELY SLOW',143,181,{size:20,weight:800,fill:'#8dffc0',quiet:true})}
  k.letterbox(mix(2.39,2.8,k.p(46.5,48)));
}
function niceCatch(k){
  k.cam({shake:k.t>56.9?14*(1-k.p(56.9,58)):0},()=>{k.plate(()=>bgSet(k,'set.submarine-torpedo-bay',1.8),{blur:6});
    cu(k,'k',640,305,4,{emotion:'excited',motion:'celebrate',from:55.1})});
  redLight(k);onomatopoeia(k,'HONK?',1010,210,56.85,{size:140,dur:1.1,rot:12});
}
function scope(k){
  const u=k.p(58,60,'linear');
  bgSet(k,'set.underwater-ocean',1.1,{deep:true});
  k.layer({x:mix(1100,640,u),y:mix(470,430,u),scale:mix(.5,1.9,ease.in(u)),sx:-1},()=>place(k,'creature.goose-shadow',0,0));
  place(k,'creature.eyeshine',mix(1020,330,u),mix(360,130,u),{scale:u,color:'#ffcf3a'});
  redLight(k,.55);periscope(k,{r:290,y:340});
  k.text(`RANGE ${Math.round(mix(400,3,ease.out(u)))} m`,640,108,{size:30,font:'Courier 10 Pitch',fill:'#8dffc0',quiet:true});
}
function windowEye(k){
  const u=k.p(60,63,'linear'),open=k.p(60.2,60.7,'back'),look=Math.sin(k.t*2.2)*40;
  k.cam({zoom:mix(1,1.1,u)},()=>{
    bgSet(k,'set.submarine-observation-window');
    const c=k.ctx;c.save();c.beginPath();c.roundRect(210,75,860,400,24);c.clip();
    k.layer({x:640+look,y:275,sy:open,scale:1.55},()=>place(k,'creature.giant-eye',0,228));c.restore();
    k.plate(()=>{man(k,'o',190,830,1.15,{emotion:'nervous'},false);man(k,'c',470,860,1.25,{emotion:'nervous'},false);man(k,'k',1090,850,1.2,{emotion:'warm'},false)},{silhouette:'#100204'});
  });
  redLight(k,.75);
}
function standoff(k){
  const panel=(x0,x1,fn,i)=>({pts:[[x0+60,0],[x1+60,0],[x1-60,720],[x0-60,720]],draw:()=>k.layer({y:mix(i%2?720:-720,0,k.p(63+i*.35,63.4+i*.35,'expoOut'))},fn)});
  const z=1+.14*k.p(63,67,'linear');
  k.bg('#000');
  k.split([
    panel(-70,427,()=>k.cam({x:1065,zoom:z},()=>{bgSet(k,'set.sonar-room',2);cu(k,'m',640,310,3.2,{emotion:'impatient'})}),0),
    panel(427,853,()=>k.cam({zoom:z},()=>{bgSet(k,'set.submarine-torpedo-bay',2);cu(k,'k',640,300,3.4,{emotion:k.t>65.2?'warm':'suspicious'});}),1),
    panel(853,1350,()=>k.cam({x:215,zoom:z},()=>{k.bg('#123');k.layer({x:640,y:310,scale:1.5},()=>place(k,'creature.giant-eye',0,228))}),2)
  ],{gap:12,color:'#050000'});
  redLight(k,.75);
  if(k.t>63.8&&k.t<65.3)holding(k,690,500,1,{bites:1});
  else if(k.t>=65.3){holding(k,550,500,.7,{bites:3});holding(k,750,500,.7,{bites:1,rot:12})}
}
function fire(k){
  if(k.t<68.4){
    const load=k.p(67,67.9,'inOut');
    k.cam({zoom:mix(1.05,1.25,k.p(67,68,'linear')),x:mix(640,660,load),y:330,shake:k.t>68?18:0},()=>{bgSet(k,'set.submarine-torpedo-bay',1,{open3:true});
      man(k,'t',1010,720,1.1,{emotion:'suspicious',motion:'point-left',from:67});
    });
    const sh=k.p(68,68.3,'in');if(sh<.99)eggSandwich(k,mix(300,640,load),mix(520,300,load),mix(1.3,.55,load)*(1-sh),{bites:1,rot:load*360});
    onomatopoeia(k,'FOOMP',660,260,68,{size:170,dur:.5});redLight(k,k.t>68?.6:1);
  }else{
    const u=k.p(68.4,71,'linear'),got=k.t>69.6;
    k.cam({zoom:mix(1,1.1,u)},()=>{bgSet(k,'set.underwater-ocean');
      k.layer({x:880,y:650+Math.sin(k.t*3)*10,scale:1.2,sx:-1},()=>place(k,'creature.goose-captain',0,0,{headset:true}));
      if(!got){const q=k.p(68.4,69.6,'in'),x=mix(-80,540,q);for(let i=0;i<14;i++)k.circle(x-60-i*30,230+Math.sin(i*2+k.t*14)*14,5+i,null,{stroke:'#cfefff',width:3,alpha:1-i/14});eggSandwich(k,x,230,.7,{bites:1,rot:k.t*500})}
      else for(let i=0;i<7;i++){const q=(k.t-69.6)*.9-i*.09;if(q>0)k.layer({x:470+rnd(i)*230,y:170-q*110,scale:1+rnd(i,1),alpha:clamp(1.4-q)},()=>k.poly([[0,12],[-18,-4],[-12,-16],[0,-8],[12,-16],[18,-4]],'#ff5a6a',{stroke:'#4a0a10',width:3}))}
    });
    onomatopoeia(k,'GLOMP',330,400,69.6,{size:120,dur:1.2});
  }
}
function captainLunch(k){
  const u=k.p(73,75.4,'out'),crk=k.t>74.2;
  if(k.t<75.4){
    k.stage3d({x:640,z:mix(0,150,k.p(71,75.4,'linear')),focus:900,aperture:22},[
      {z:1800,draw:()=>bgSet(k,'set.sonar-room',2.3)},
      {z:1150,draw:()=>{man(k,'m',230,900,1.55,{emotion:crk?'impatient':'warm',motion:crk?'skeptical':'idle',from:74.2},false);man(k,'k',1080,900,1.55,{emotion:crk?'excited':'warm'},false)}},
      {z:900,draw:()=>{man(k,'c',640,1060,2,{emotion:'warm',motion:'present',from:73},false)}}
    ]);
    onomatopoeia(k,'CRINKLE',980,190,74.2,{size:110,dur:1.2});
    redLight(k,crk?mix(0,.9,k.p(74.2,74.5)):0);
    if(k.t>73){const s=1.9*u;eggSandwich(k,640,500,s);waxPaper(k,640,512,s,k.p(73.8,75,'linear'))}
  }else{
    k.cam({shake:16*(1-k.p(75.4,76.5))},()=>{k.plate(()=>bgSet(k,'set.sonar-room',2),{blur:6});
      k.layer({x:640,y:340,scale:mix(.6,1.5,k.p(75.4,75.8,'expoOut'))},()=>place(k,'creature.giant-eye',0,228))});
    redLight(k,.85);onomatopoeia(k,'HONK!!',900,210,75.45,{size:190,dur:1.1,rot:10});
  }
}
function endCard(k){
  k.bg('#0a0102');
  for(let i=0;i<4;i++){const q=((k.t-76.6)*.45+i/4)%1;k.circle(640,330,60+q*640,null,{stroke:'#3dff9a',width:3,alpha:(1-q)*.3})}
  const bite=k.t>78.3;
  k.text('NOBODY CHEW',640,300,{size:140,font:'Anton',weight:400,fill:'#ff5540',tracking:10,quiet:true});
  if(bite)for(const [x,y,r] of [[1078,190,52],[1112,240,48],[1100,298,40],[1040,172,34]])k.circle(x,y,r,'#0a0102');
  onomatopoeia(k,'munch.',1100,420,78.3,{size:56,dur:1.7,stroke:'#000'});
  k.text('No geese were fed during the making of this film.',640,420,{size:28,font:'Lora',italic:true,weight:400,fill:'#e9fff2',alpha:k.p(77,77.5)});
  k.text('One goose was.',640,465,{size:28,font:'Lora',italic:true,weight:400,fill:'#9dffc8',alpha:k.p(77.9,78.2)});
}

const noise=[[0,.02],[14,.02],[15,.12],[18.6,.3],[19.9,.55],[21,.85],[22.5,.1],[31,.07],[36,.35],[36.4,.08],[37.2,.35],[37.6,.08],[38.4,.35],[38.8,.08],[39.2,.7],[41,.12],[43.4,.12],[43.5,1],[45,.3],[46.5,.02],[55,.02],[55.3,.9],[56.9,1],[60,.1],[68,1],[69,.2],[72,.05],[74.2,.6],[75.4,1]];

export default defineFilm({
  id:'silent-running-sandwich',title:'NOBODY CHEW',tagline:'Absolute silence has been ordered. Kyle has packed egg.',seconds:80,
  cast:{m:who('character.matthew-postal','Matthew'),k:who('character.kyle-postal','Kyle'),c:who('character.the-captain','Captain'),o:who('character.seaman-osei','Seaman Osei'),t:who('character.torpedo-officer','Torpedo Officer')},
  lines:[
    {from:.5,to:2.9,who:'c',text:'Silent running.'},
    {from:3.5,to:6.4,who:'c',text:'Not one sound. It is out there.'},
    {from:6.6,to:8.8,who:'m',text:'(whispering) Easy.'},
    {from:14.9,to:17.8,who:'k',text:'(whispering) It is egg o’clock.'},
    {from:22.6,to:24.6,who:'m',text:'Put. It. Away.'},
    {from:24.8,to:27.1,who:'k',text:'Egg does not keep.'},
    {from:27.8,to:31.1,who:'c',text:'Who... is having... EGG?'},
    {from:31.7,to:34.9,who:'m',text:'New plan. Only chew on the drips.'},
    {from:39.2,to:41,who:'k',text:'I found a groove.'},
    {from:41.2,to:43.3,who:'m',text:'Muffle it. Bucket.'},
    {from:45,to:46.5,who:'k',text:'ECHOEY!'},
    {from:47.3,to:49.6,who:'m',text:'Nooooooooooo...'},
    {from:55.1,to:57.2,who:'k',text:'NICE CATCH, MATTHEW!'},
    {from:60.3,to:63,who:'c',text:'It isn’t hunting us. It’s hunting lunch.'},
    {from:63.3,to:65.1,who:'m',text:'Give it the sandwich.'},
    {from:65.4,to:66.9,who:'k',text:'Half.'},
    {from:70.6,to:72.6,who:'c',text:'All clear.'},
    {from:72.8,to:74.3,who:'c',text:'Finally. Mine.'}
  ],
  draw(k){
    const t=k.t;k.captionStyle={size:34,accent:'#ff8a70',bg:'#140304e0'};
    if(t<3.2)eyes(k);
    else if(t<9)wideRoom(k,k.p(3.2,9,'inOut'));
    else if(t<14)title(k);
    else if(t<18.5)kyleReveals(k);
    else if(t<22.5)crinkle(k);
    else if(t<27.4)k.whip(24.7,()=>twoFace(k,'m'),()=>twoFace(k,'k'),{dir:-1});
    else if(t<31.5)sniff(k);
    else if(t<35)plan(k);
    else if(t<41)dripSplit(k);
    else if(t<46.5)bucket(k);
    else if(t<55)fall(k);
    else if(t<58)niceCatch(k);
    else if(t<60)scope(k);
    else if(t<63)windowEye(k);
    else if(t<67)standoff(k);
    else if(t<71)fire(k);
    else if(t<76.6)captainLunch(k);
    else endCard(k);
    k.grain(.1);
    if((t>=3.2&&t<9)||(t>=14&&t<76.6))noiseMeter(k,k.keys(noise,'linear'));
    k.fade(0,.4);
  },
  sound(s){
    const held=asset('music.noir-held-breath').tune,pulse=asset('music.horror-pulse').tune;
    s.bed('sub_hull_hum',0,76.6,.22);
    s.music(held,{from:0,to:9,gain:.3});
    // theme: heartbeat, sonar bell, low strings
    const theme={bpm:80,chords:'Dm Dm Bb A',drums:{boom:'x..x............'},parts:[{voice:'strings',pattern:'x...............',octave:3,length:16,gain:.4},{voice:'sub',mode:'root',octave:2,pattern:'x.......x.......',length:6,gain:.4}],melody:[{voice:'bell',notes:'A5:12 -:4 F5:4 E5:12',loop:true,gain:.35}]};
    s.music(theme,{from:9,to:18.4,gain:.55});
    s.music(pulse,{from:22.6,to:35,gain:.4});
    s.music({bpm:100,chords:'Dm A',parts:[{voice:'pluck',mode:'root',octave:3,pattern:'x..x..x.',gain:.5}],drums:{wood:'x.......x.......'}},{from:35,to:41,gain:.35});
    s.music(held,{from:46.5,to:55,gain:.55});
    s.music(pulse,{from:58,to:68,gain:.55});
    s.music({bpm:90,chords:'F C Bb F',parts:[{voice:'pad',pattern:'x...............',length:16}],melody:[{voice:'whistle',notes:'C5:4 F5:4 A5:8 G5:4 F5:12'}]},{from:69.6,to:74.1,gain:.35});
    s.music(theme,{from:76.6,to:80,gain:.55});
    for(const t of [1.4,7,9.3,11.7,13.8,30.9,52,58.2,59,59.6])s.q('sonar_ping',t,{gain:.4});
    s.q('hull_groan',3.3,{gain:.35});s.q('hull_groan',31,{gain:.3});
    s.q('impact_boom',10.4,{gain:.5});
    s.q('paper_rustle',14.3,{gain:.5});
    for(const t of [18.7,19.3,19.9,20.4,21,21.5])s.q('paper_rustle',t,{gain:t>20.9?.9:.6,rate:t>20.9?.7:1});
    s.q('whoosh_fast',24.55,{gain:.5});s.q('riser_long',27.4,{gain:.3,to:31});
    for(const d of [...DRIPS,39.6,40.8]){s.q('water_splash',d,{gain:.25,rate:2.2});}
    for(const d of DRIPS)s.q('impact_slap',d+.03,{gain:.2,rate:.6});
    for(let i=0;i<8;i++)s.q('footstep_gravel',39+i*.24,{gain:.45,rate:1.4});
    s.q('impact_metal_clang',41.6,{gain:.35});
    s.q('footstep_gravel',43.45,{gain:1,rate:.6});s.q('impact_metal_clang',43.5,{gain:.8,rate:.7});s.q('impact_boom',43.5,{gain:.6});
    s.q('whoosh_slow',48.6,{gain:.5,rate:.5});s.q('impact_slap',53.6,{gain:.5});s.q('commercial_sparkle',53.7,{gain:.3});
    s.q('goose_honk',56.9,{gain:.8,rate:.55});s.q('hull_groan',57.1,{gain:.6});s.q('klaxon_alarm',57.6,{gain:.25,to:59.8});
    s.q('impact_boom',60.3,{gain:.6});
    for(const t of [63,63.35,63.7])s.q('impact_thud',t,{gain:.7});
    s.q('drawer_metal',67.3,{gain:.5});s.q('water_blast',68,{gain:.8});s.q('cork_pop',69.6,{gain:.8,rate:.6});s.q('goose_honk',69.9,{gain:.3,rate:1.3});
    s.q('paper_rustle',74.2,{gain:.9,rate:.7});s.q('paper_rustle',74.8,{gain:.8});
    s.q('goose_honk',75.45,{gain:1,rate:.6});s.q('impact_crash',75.45,{gain:.5});
    s.q('footstep_gravel',78.3,{gain:.8,rate:1.2});s.q('sonar_ping',79,{gain:.4});
  }
});
