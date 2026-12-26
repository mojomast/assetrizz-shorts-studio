// THE CHAIR WAITS: two men, one chair, neither will sit first.
import {defineFilm,ease,clamp,mix} from '../cine.mjs';
import * as W from '../../shows/nobody-asked/world.mjs';
import {asset,place} from '../../assets/index.mjs';
import {monochrome as bw,redChair,bareRoom,waitingBeard,cobweb} from './the-chair-waits-art.mjs';

const FLOOR=610,SERIF='Cardo';
const still={shadow:false};
// An actor placed by the face: face centre at fx,fy.
const face=(k,id,fx,fy,s,o={})=>k.actor(id,fx,fy+345*s,s,{motion:'deadpan',...still,...o});
const man=(k,id,x,o={},y=FLOOR,s=1.12)=>k.actor(id,x,y,s,{motion:'idle',gaze:'camera',...o});
const shadowAt=(k,x,w,y=FLOOR)=>k.ellipse(x,y+6,w,w*.14,'#000',{alpha:.45});
const room=(k,o)=>bw(k,()=>bareRoom(k,o),{bright:.62,contrast:1});
// A goose settled on a seat at x,y: legs tucked out of sight, belly on the cushion.
const sitting=(k,x,y,s,tuck=1)=>{const leg=30*s*tuck;bw(k,()=>k.layer({clip:[x-200*s,y-320*s,400*s,320*s+2,0]},()=>place(k,'creature.goose-waddle',x,y+leg,{scale:s,flip:true})),{bright:1.05})};
const chapter=(k,txt,alpha=1,size=34)=>{k.rect(0,66,1280,62,'#000',{alpha:.82*alpha});tc(k,txt,640,109,size,{tracking:9,alpha})};
const chairAt=(k,x=640,y=FLOOR+4,s=.92,o)=>{shadowAt(k,x,100*s,y);redChair(k,x,y,s,o)};
const tc=(k,txt,x,y,size,o={})=>k.text(txt,x,y,{size,font:SERIF,weight:400,fill:'#f4f1ea',quiet:true,...o});

// ---- 0-3.6 cold open: the chair, very close, very slowly ----
function coldOpen(k){
  const u=k.p(0,3.6,'linear');k.bg('#050505');
  k.cam({x:640,y:360,zoom:1+u*.14},()=>{
    k.circle(640,430,520,k.rad(640,430,520,'#6a6a6a','#050505'));
    k.ellipse(640,665,300,40,'#000',{alpha:.7});redChair(k,640,660,1.75);
  });
  k.spot([[640,400,520]],{dark:.55});
}
// ---- 3.6-9 title ----
function title(k){
  k.bg('#0c0c0c');const u=k.p(3.6,9,'linear');
  room(k,{open:mix(.1,.9,k.p(3.6,7,'inOut')),floorY:590});
  chairAt(k,900-u*30,650,.8);
  const a=(t)=>k.p(t,t+.9);
  ['THE','CHAIR','WAITS'].forEach((w,i)=>tc(k,w,250,230+i*112,108,{align:'left',tracking:16,alpha:a(4+i*.7)}));
  k.rect(252,490,k.p(6.2,7.4,'inOut')*330,2,'#f4f1ea');
  tc(k,'a film in three sittings. none taken.',252,532,26,{align:'left',italic:true,alpha:a(7)});
}
// ---- 9-17.4 the offer: locked wide, then slow push ----
function offer(k){
  const z=1+k.p(9,17.4,'inOut')*.09;
  k.cam({x:640,y:390,zoom:z},()=>{
    room(k);
    const mx=mix(90,390,k.p(9,11.4,'out')),kx=mix(1190,890,k.p(9,11.4,'out'));
    chairAt(k);
    bw(k,()=>{const walking=k.t<11.4;
      man(k,'m',mx,{motion:walking?'walk':k.on(12,13.8)?'present':'deadpan'});
      man(k,'k',kx,{motion:walking?'walk':k.on(14.4,17)?'bow':'idle',from:14.4,flip:false})});
  });
  if(k.t<11.6)chapter(k,'I.  THE OFFER',k.p(9.3,10)*(1-k.p(11,11.6)));
}
// ---- 17.4-24 eyes: stacked split screen with a thin red band between ----
function eyes(k){
  const u=k.p(17.4,24,'linear');
  const strip=(id,y0,dir)=>()=>bw(k,()=>{k.rect(0,0,1280,720,id==='m'?'#8d8a86':'#4d4b49');
    face(k,id,640+dir*(1-u)*90,y0,mix(7,7.8,u),{emotion:id==='m'?'confident':'excited'})},{contrast:1.25});
  k.split([
    {pts:[[0,0],[1280,0],[1280,318],[0,318]],draw:strip('m',272,-1)},
    {pts:[[0,402],[1280,402],[1280,720],[0,720]],draw:strip('k',690,1)},
  ],{gap:4,color:'#000'});
  k.rect(0,318,1280,84,'#000');
  redChair(k,mix(330,950,u),398,.24);
}
// ---- 24-30 vertigo on the chair ----
function vertigo(k){
  const u=k.p(24.4,28.6,'inOut'),v=k.vertigo(u,{from:1000,to:430});
  k.stage3d({...v,x:640,y:390},[
    {z:1800,draw:()=>bw(k,()=>k.layer({x:640,y:390,scale:2.6},()=>k.layer({x:-640,y:-390},()=>bareRoom(k))),{bright:.62,contrast:1})},
    {z:1000,draw:()=>{chairAt(k,640,640,1.05);bw(k,()=>{man(k,'m',350,{motion:k.t<27?'arms-folded':'triumphant',from:27},650);man(k,'k',930,{motion:'idle'},650)})}},
  ]);
}
// ---- 30-37 Kyle's plan: his close-up, then his diagram ----
function kylePlan(k){
  if(k.t<33.4){
    k.cam({x:640,y:360,zoom:1+k.p(30,33.4,'linear')*.1,rot:-5},()=>{room(k,{floorY:640,lightX:-160});bw(k,()=>{face(k,'k',720,300,2.3,{motion:'idle',emotion:'excited'})})});
    redChair(k,290,720,.9,{rot:-5});
  }else{
    // chalk diagram, hard cut
    k.bg('#161616');const a=k.p(33.4,35.2,'linear');
    const stick=(x,y,c='#eee')=>{k.circle(x,y-92,26,null,{stroke:c,width:4});k.line([[x,y-66],[x,y],[x+70,y],[x+70,y+66]],c,5);k.line([[x,y-44],[x+58,y-24]],c,5)};
    tc(k,'KYLE, FIG. 1',640,110,30,{tracking:8});
    stick(590,430);if(a>.35)stick(628,372);if(a>.7)stick(590,314);
    redChair(k,615,590,.66);
    if(a>.85){tc(k,'you',445,440,32,{italic:true});tc(k,'me',820,380,32,{italic:true});tc(k,'also you',435,310,32,{italic:true});k.line([[480,432],[560,430]],'#eee',2);k.line([[790,372],[700,372]],'#eee',2);k.line([[505,304],[560,306]],'#eee',2)}
  }
}
// ---- 37-48 II. patience: one locked frame, years ----
function years(k){
  const u=k.p(38,46.8,'linear'),yr=1+Math.floor(u*u*40);
  const night=(1-Math.cos(u*Math.PI*2*5))/2*(u>0&&u<1?1:0);
  room(k,{open:mix(.85,.3,night),lightX:Math.sin(u*Math.PI*9)*170});
  bw(k,()=>{place(k,'prop.wall-clock',640,230,{scale:1.1});
    k.line([[640,188],[640+Math.sin(u*90)*30,188-Math.cos(u*90)*30]],'#111',5)});
  chairAt(k);
  const beard=ease.in(u);
  bw(k,()=>{
    for(const [id,x] of [['m',390],['k',890]]){
      man(k,id,x,{motion:'deadpan',emotion:'exhausted'},FLOOR,1.12);
      waitingBeard(k,x,FLOOR-345*1.12+34,beard*(id==='m'?250:232),id==='m'?62:72);
    }
    if(u>.45)cobweb(k,430,300,850,300,clamp((u-.45)*2));
    // the snail makes its whole journey
    place(k,'creature.snail',mix(180,1100,u),668,{scale:.55});
  },{bright:mix(1,.55,night)});
  redChair(k,640,FLOOR+4,.92);
  if(u>.45)bw(k,()=>cobweb(k,540,400,740,400,clamp((u-.45)*1.6)));
  if(k.t<39.4)chapter(k,'II.  PATIENCE',k.p(37,37.5)*(1-k.p(38.8,39.4)));
  else chapter(k,`YEAR ${yr}`,1,38);
}
// ---- 48-59 III. weakness: the double lunge, frozen, orbited, and politely rewound ----
const lungeTime=t=>t<48.6?0:t<50.2?ease.in((t-48.6)/1.6)*.62:t<55.4?.62:t<57.4?.62*(1-ease.inOut((t-55.4)/2)):0;
function lunge(k){
  const q=lungeTime(k.t),orbit=k.t>50.2&&k.t<55.4?ease.inOut((k.t-50.2)/5.2):k.t>=55.4?1:0;
  const sway=Math.sin(orbit*Math.PI*2)*(k.t<55.4?1:0),push=Math.sin(orbit*Math.PI);
  const body=(id,dir)=>{const x=640-dir*mix(280,385,q/.62),y=FLOOR-Math.sin(q/.62*Math.PI/2)*(id==='m'?185:125);
    bw(k,()=>k.atTime(2,()=>k.actor(id,x,y,1.05,{motion:q>.05?'flail':'deadpan',from:0,rot:dir*q*(id==='m'?58:70),emotion:q>.05?'nervous':'deadpan',...still})))};
  k.stage3d({x:640+sway*70,y:380-push*60,z:push*140,focus:1000,aperture:k.t<55.4?28*push:0,roll:sway*5},[
    {z:1750,draw:()=>bw(k,()=>k.layer({x:640,y:390,scale:2.3},()=>k.layer({x:-640,y:-390},()=>bareRoom(k))),{bright:.62,contrast:1})},
    {z:1120,draw:()=>body('k',-1)},
    {z:1000,draw:()=>chairAt(k)},
    {z:890,draw:()=>body('m',1)},
    // dust, a clock and a shoe-height stool hang in the foreground
    {z:620,draw:()=>{for(let i=0;i<60;i++)k.circle(k.rnd(i,1)*1500-110,k.rnd(i,2)*640+40,1.5+k.rnd(i,3)*4,'#fff',{alpha:.5})}},
  ]);
  if(k.t<49.2)chapter(k,'III.  WEAKNESS');
  if(k.on(55.4,57.4))tc(k,'◂◂',250,110,44,{align:'left'});
}
// ---- 59-67.6 the goose ----
function goose(k){
  if(k.t<63.6){
    k.cam({x:640,y:390,zoom:1.06},()=>{
      room(k);
      const gx=mix(1240,640,k.p(59.2,61.6,'linear')),sat=k.p(61.6,62.2,'back'),hop=Math.sin(clamp((k.t-61.6)/.6)*Math.PI)*90;
      chairAt(k);
      bw(k,()=>{man(k,'m',370,{motion:k.t>62.2?'surprised':'deadpan',from:62.2,gaze:'right'});man(k,'k',910,{motion:'idle',gaze:'left'})});
      if(k.t<61.6)bw(k,()=>place(k,'creature.goose-waddle',gx,FLOOR+30-Math.abs(Math.sin(k.t*9))*8,{scale:1.15,flip:true}),{bright:1.05});
      else sitting(k,640,mix(FLOOR+30,FLOOR-134,sat)-hop,1.15,clamp(sat));
    });
  }else{
    // the goose's portrait, held far too long
    k.cam({x:640,y:360,zoom:1+k.p(63.6,67.6,'linear')*.12},()=>{
      room(k,{floorY:640});
      redChair(k,640,800,2.15);
      sitting(k,640,800-144*2.15+8,2.5);
    });
  }
}
// ---- 67.6-76 fin, and a second chair ----
function fin(k){
  room(k);
  chairAt(k,640);
  bw(k,()=>{man(k,'m',300,{motion:k.t>71.4?'present':'deadpan',from:71.4});man(k,'k',980,{motion:k.t>71.4?'bow':'idle',from:71.4})});
  sitting(k,640,FLOOR-134,1.15);
  if(k.t<69.8){k.rect(0,0,1280,720,'#000',{alpha:.45});tc(k,'fin',640,200,150,{italic:true,alpha:k.p(67.8,68.6)})}
  if(k.t>=70){const d=k.p(70,70.45,'in');chairAt(k,808,mix(-80,FLOOR+40,d),.92)}
}
function card(k){
  k.bg('#000');tc(k,'PART TWO',640,250,70,{tracking:16});tc(k,'the other chair',640,320,34,{italic:true});
  tc(k,'running time: until somebody sits',640,372,24,{italic:true,alpha:k.p(75,75.4)});
  redChair(k,640,640,.62);
}

const shots=[[0,coldOpen],[3.6,title],[9,offer],[17.4,eyes],[24,vertigo],[30,kylePlan],[37,years],[48,lunge],[59,goose],[67.6,fin],[74.2,card]];

export default defineFilm({
  id:'the-chair-waits',title:'THE CHAIR WAITS',tagline:'Two men. One chair. No one goes first.',seconds:77,
  cast:{m:W.cast.m,k:W.cast.k},
  lines:[
    {from:11.7,to:14,who:'m',text:'Please. Sit.'},
    {from:14.4,to:17.2,who:'k',text:'I could never. After you.'},
    {from:18.4,to:21,who:'m',text:'I have never been after anyone.'},
    {from:21.4,to:23.8,who:'k',text:'Then this is a big day for you.'},
    {from:25,to:28.8,who:'m',text:'My plan: I will simply out-stand you.'},
    {from:30.3,to:33.3,who:'k',text:'Better. I sit on you. You sit on me.'},
    {from:33.8,to:36.8,who:'k',text:'Nobody is first. We become a tower.'},
    {from:43,to:46.6,who:'m',text:'Are your legs tired?'},
    {from:50.6,to:53,who:'m',text:'...Please. You first.'},
    {from:53.1,to:55.4,who:'k',text:'I insist. From mid-air.'},
    {from:62.4,to:63.6,who:'m',text:'She just SAT.'},
    {from:64.2,to:67.2,who:'k',text:'Didn’t even offer. What an animal.'},
    {from:71.6,to:74.1,who:'m',text:'...After you.'},
  ],
  draw(k){
    k.captionStyle={y:672,size:31,fill:'#f4f1ea',accent:'#bdbab3',bg:'#000000c8'};
    let f=shots[0][1];for(const [t,fn] of shots)if(k.t>=t)f=fn;
    f(k);
    if(k.t<74.2){k.vignette(.6);k.grain(.2);if(k.t<59)k.oldFilm(.35)}
    k.letterbox(4/3);
    k.fade(0,.8);if(k.t<9)k.fade(8.5,9,{out:true});
  },
  sound(s){
    const tune=id=>asset(id).tune;
    s.bed('amb_studio_room',0,76.8,.55);
    s.music(tune('music.noir-held-breath'),{from:.2,to:3.6,gain:.6});
    s.music(tune('music.tender-piano'),{from:3.6,to:14,gain:.85});
    s.music(tune('music.noir-held-breath'),{from:17.4,to:33.4,gain:.75});
    s.music(tune('music.gameshow-thinking'),{from:33.4,to:36.6,gain:.4});
    s.music(tune('music.tender-piano'),{from:37,to:47,gain:.8});
    s.music(tune('music.noir-held-breath'),{from:50.2,to:55.3,gain:.9});
    s.music(tune('music.tender-piano'),{from:64,to:70,gain:.85});
    s.music(tune('music.noir-last-word'),{from:74.3,to:76.9,gain:.8});
    s.q('impact_boom',.15,{gain:.35});
    for(let i=0;i<6;i++)s.q('footstep_wood',9.1+i*.4,{gain:.45,pan:i%2?.5:-.5});
    for(let t=18;t<24;t+=1)s.q('gameshow_wheel_tick',t,{gain:.18,duration:.15});
    s.q('riser_long',24.4,{gain:.35});s.q('paper_rustle',33.4,{gain:.4});s.q('commercial_pop',34.1,{gain:.4});s.q('commercial_pop',34.7,{gain:.4});
    for(let t=38;t<47;t+=.6)s.q('gameshow_wheel_tick',t,{gain:.14,duration:.1});
    s.q('whoosh_slow',48.8,{gain:.5});s.q('sub_drop',50.2,{gain:.45});s.q('reverse_swell',55.4,{gain:.55});
    for(let i=0;i<6;i++)s.q('footstep_wood',59.3+i*.38,{gain:.4,pan:.6-i*.1});
    s.q('chair_scrape',61.9,{gain:.5});s.q('goose_honk',63.7,{gain:.45});
    s.q('impact_thud',70.45,{gain:.5});s.q('goose_honk',74.4,{gain:.35});
  }
});
