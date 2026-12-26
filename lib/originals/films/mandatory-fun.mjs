// MANDATORY FUN: a war film about one trust fall that has been running since Tuesday.
import {defineFilm,rig,ease,clamp,mix,rnd} from '../cine.mjs';
import * as NA from '../../shows/nobody-asked/world.mjs';
import {asset,place} from '../../assets/index.mjs';
import {paperPlane,sandbags,cabinet,cakeSlice,stencil,calendar,battleWall,carpet,dugout} from './mandatory-fun-art.mjs';

const cast={m:NA.cast.m,k:NA.cast.k,
  f:{name:'Facilitator',emotion:'deadpan',rig:rig('1073_athletic_military_surplus')},
  d:{name:'Dave',emotion:'exhausted',rig:rig('186_plussize_academic')},
  n:{name:'Priya',emotion:'deadpan',rig:rig('1457_slim_medical')}
};
const lines=[
  {from:.5,to:3.1,who:'k',text:"Don't rush me. Nearly there."},
  {from:3.5,to:7,who:'m',text:"Nobody move. He's been falling since Tuesday."},
  {from:11.6,to:14.6,who:'f',text:'Fall when ready. There is no time limit.'},
  {from:14.9,to:17,who:'m',text:"I've got you. Forever."},
  {from:17.3,to:19.4,who:'k',text:'Forever it is.'},
  {from:20.4,to:23.4,who:'m',text:'Wednesday. My arms have resigned.'},
  {from:24.4,to:27.4,who:'k',text:'Thursday. Best holiday of my life.'},
  {from:28.4,to:31.6,who:'m',text:'Dear Mum. Accounts have turned feral.'},
  {from:32,to:35,who:'m',text:'We eat what the vending machine drops.'},
  {from:35.4,to:38.4,who:'f',text:'HR needs this room at five.'},
  {from:39.2,to:42.4,who:'m',text:'Plan: we carry him out. Like a plank.'},
  {from:42.8,to:46.6,who:'k',text:'Better: everyone falls. Then nobody can leave.'},
  {from:47.4,to:49.6,who:'m',text:'GO! GO! GO!'},
  {from:50.4,to:53,who:'k',text:'Wheee. Very slowly, wheee.'},
  {from:60.3,to:63,who:'f',text:'There is cake in the kitchen.'},
  {from:63.2,to:64.8,who:'m',text:'...How much cake?'},
  {from:67,to:68.6,who:'k',text:'Worth it.'},
  {from:68.8,to:71,who:'f',text:'Lovely. Now swap.'},
  {from:71.8,to:73.8,who:'k',text:"I've got you, Matt."},
  {from:75.4,to:77,who:'m',text:'Kyle? ...KYLE.'}
];

// A person tipping over from the feet, helmet and all. ang in degrees, + tips right.
function tipped(k,id,x,y,s,ang,{motion='arms-folded',emotion,helmet=true,gaze='camera'}={}){
  k.actor(id,x,y,s,{motion,emotion,rot:ang,shadow:false,feet:false,gaze});
  if(helmet)k.layer({x,y,rot:ang},()=>place(k,'creature.army-helmet',0,0,{scale:s,dy:9}));
}
function soldier(k,id,x,y,s,o={}){k.actor(id,x,y,s,o);place(k,'creature.army-helmet',x,y,{scale:s,dy:9})}
// The tableau: Matthew braced behind, Kyle mid-fall into him.
function theFall(k,{ang=42,x=480,y=690,s=1,tremble=1.6,helmets=true,mEmotion='nervous',kEmotion='triumphant',mMotion='carry'}={}){
  const j=Math.sin(k.t*43)*tremble,mx=x+310*s;
  k.ellipse(mx,y,110*s,15*s,'#0006');k.ellipse(x+80*s,y,170*s,15*s,'#0005');
  (helmets?soldier:(k2,id,a,b,c,o)=>k2.actor(id,a,b,c,o))(k,'m',mx+j,y,s,{motion:mMotion,emotion:mEmotion,shadow:false});
  tipped(k,'k',x,y,s,ang+Math.sin(k.t*2)*.4,{helmet:helmets,emotion:kEmotion});
}
const bleach=(k,a=.55)=>{k.grade('bleach',a);k.grade('sepia',.25)};
function planes(k,n,seed,{alpha=1,s=1,speed=420,y0=40,h=320}={}){for(let i=0;i<n;i++){const dir=i%2?1:-1,u=((k.t*speed*(.6+rnd(i,seed))+rnd(i,seed+1)*1800)%1800)-260,x=dir>0?u:1280-u,y=y0+rnd(i,seed+2)*h+Math.sin(k.t*3+i)*14;k.layer({alpha},()=>paperPlane(k,x,y,s*(.6+rnd(i,seed+3)*.6),dir>0?6+Math.sin(k.t*3+i)*5:174))}}

// Parallax trench used by several shots.
function trench(k,cam,{fall={}}={}){
  k.stage3d(cam,[
    {z:1800,draw:k=>{k.layer({x:640,y:360,scale:2.1},()=>k.layer({x:-640,y:-360},()=>place(k,'set.sunset-open-office',640,720,{grey:false})))}},
    {z:1350,draw:k=>{dugout(k,60,650);dugout(k,1230,650);soldier(k,'d',260,660,.72,{motion:'concerned'});soldier(k,'n',1050,660,.72,{motion:'arms-folded'})}},
    {z:1000,draw:k=>{carpet(k,640,-600,1900);theFall(k,fall)}},
    {z:760,draw:k=>{sandbags(k,-260,850,{cols:4,rows:3});sandbags(k,1180,850,{cols:4,rows:3});place(k,'prop.goose-mug',1150,720,{scale:1.2})}}
  ]);
}

// 0-3.2: extreme close-up, the camera creeps out of focus and back.
function cold(k){
  const u=k.p(0,3.2,'linear');
  k.stage3d({x:640,y:360,aperture:26,focus:mix(1500,1000,ease.out(clamp(u*2.5))),roll:-6},[
    {z:1900,draw:k=>k.layer({x:640,y:360,scale:2.6},()=>k.layer({x:-640,y:-360},()=>place(k,'set.sunset-open-office',640,720,{})))},
    {z:1000,draw:k=>{const s=mix(3.3,2.9,u),a=32,fx=640-Math.sin(a*Math.PI/180)*345*s,fy=350+Math.cos(a*Math.PI/180)*345*s;tipped(k,'k',fx,fy,s,a,{emotion:'triumphant'})}}
  ]);
  bleach(k,.35);planes(k,3,9,{s:1.6,h:140,y0:60});k.letterbox(2.39);
  stencil(k,'TRUST FALL: HOUR 74',990,160,40,{alpha:k.p(.3,.6)});
}
// 3.2-7.2: dolly back from Matthew's face to the whole front line.
function reveal(k){
  const u=ease.inOut(clamp((k.t-3.2)/3.6));
  trench(k,{x:mix(790,640,u),y:mix(345,440,u),z:mix(620,-60,u),aperture:14,focus:1000});
  k.godrays(1150,0,{alpha:.18,dir:2.2});bleach(k);planes(k,5,3);k.letterbox(2.39);
}
// 7.2-11: title slams in over a silhouette of the fall.
function title(k){
  const t=k.t-7.2,hit=Math.max(0,1-(t-.25)*3);
  k.bg(k.lin(0,0,0,720,'#2b2f1d','#b4652a'));k.rays(640,900,'#00000022',{count:18,speed:.01,r:1400});
  k.cam({shake:t>.25?hit*16:0,zoom:1+t*.02},()=>{
    k.plate(()=>{theFall(k,{x:420,y:730,s:1.15,tremble:0});sandbags(k,-40,760,{cols:14,rows:1})},{silhouette:'#14160d'});
    if(t>.25){stencil(k,'MANDATORY',640,262,150,{scale:mix(2.4,1,ease.expoOut(clamp((t-.25)/.3)))});}
    if(t>.85){stencil(k,'FUN',250,430,185,{fill:'#ffb02e',rot:-5,scale:mix(2.4,1,ease.expoOut(clamp((t-.85)/.3))),max:400})}
  });
  if(t>1.6)k.text('A team-building picture',640,320,{size:34,font:'Courier 10 Pitch',fill:'#f4efe0',alpha:k.p(8.8,9.3)});
  planes(k,6,11,{speed:600});k.grain(.2);k.letterbox(2.39);
}
// 11-20: flashback. Golden, rounded corners, a happier office. The fall begins.
function tuesday(k){
  const t=k.t;
  if(t<14.8){ // wide, Facilitator gives the order
    k.cam({zoom:mix(1.08,1,k.p(11,14.8,'linear')),x:640,y:360},()=>{
      place(k,'set.open-plan-office',640,720,{});place(k,'prop.balloon-bunch',120,400,{scale:1.3});place(k,'prop.whiteboard-easel',1130,640,{scale:1.1});
      k.actor('f',220,700,1.02,{motion:'point-left',flip:true});place(k,'creature.whistle',220,700,{scale:1.02});
      k.actor('k',640,690,1,{motion:'arms-folded',emotion:'excited'});k.actor('m',930,690,1,{motion:'present',emotion:'confident'});
    });
  }else if(t<17.2){ // Matthew's vow, heroic low push
    k.cam({x:930,y:mix(400,370,k.p(14.8,17.2)),zoom:mix(1.9,2.15,k.p(14.8,17.2,'linear'))},()=>{place(k,'set.open-plan-office',640,720,{});k.actor('m',930,690,1,{motion:'triumphant',emotion:'confident'})});
    k.flare(1080,110,{color:'#ffd27a'});
  }else{ // the fall begins, with ghost frames of every degree
    k.cam({zoom:1.12,x:660,y:380},()=>{
      place(k,'set.open-plan-office',640,720,{});
      const a=k.keys([[17.2,0],[17.8,0],[19.8,34,'inOut']]);
      k.ghosts(k=>{const a2=k.keys([[17.2,0],[17.8,0],[19.8,34,'inOut']]);tipped(k,'k',560,690,1,a2,{helmet:false,emotion:'triumphant'})},{count:t>18.2?4:0,gap:.13,fade:.7});
      k.actor('m',870,690,1,{motion:'carry',emotion:'confident'});tipped(k,'k',560,690,1,a,{helmet:false,emotion:'triumphant'});
    });
  }
  k.grade('golden',.8);k.bloom(.2);k.vignette(.6,'60,30,0');k.grain(.12);k.letterbox(1.5);
  k.rr(190,30,300,54,4,'#000a');k.text('TUESDAY, 09:00',340,68,{size:30,font:'Courier 10 Pitch',fill:'#ffe9b0'});
}
// 20-28: split screen endurance montage with calendar pages torn between.
function montage(k){
  const thu=k.t>=24,left=[[0,0],[700,0],[560,720],[0,720]],right=[[700,0],[1280,0],[1280,720],[560,720]];
  k.split([
    {pts:left,draw:k=>{k.cam({x:930,y:380,zoom:mix(1.9,2.3,k.p(20,28,'linear')),shake:thu?4:2.5},()=>{place(k,'set.sunset-open-office',640,720,{grey:true});soldier(k,'m',790+Math.sin(k.t*43)*2,720,1,{motion:'carry',emotion:'exhausted'})});for(let i=0;i<5;i++){const u=(k.t*1.1+i*.23)%1;k.ellipse(130+i*22+(i>2?230:0),190+u*230,6,11,'#bfe4ff',{alpha:1-u,stroke:'#1b2229',width:2})}}},
    {pts:right,draw:k=>{k.cam({x:600,y:400,zoom:1.7},()=>{place(k,'set.open-plan-office',640,720,{});tipped(k,'k',645,720,1,thu?46:40,{emotion:'excited'});place(k,'prop.steaming-mug',880,620,{scale:1.1})});k.grade('dream',.5)}}
  ],{color:'#14160d',gap:14});
  calendar(k,640,170,thu?'24':'22',thu?'25':'23',k.p(thu?24:20.8,thu?24.6:21.4,'in'),.75);
  k.text(thu?'DAY THREE':'DAY TWO',640,320,{size:44,font:'Anton',weight:400,stroke:'#14160d',width:10,fill:'#ffb02e'});
  bleach(k,.3);k.grain(.14);k.letterbox(2.1);
}
// 28-38.4: the letter home, by one lamp, while flares go over.
function letter(k){
  const t=k.t;
  if(t<35.2){
    const u=k.p(28,35.2,'linear');
    k.cam({x:mix(600,660,u),y:360,zoom:mix(1,1.12,u),rot:mix(2,-1,u)},()=>{
      k.bg('#151a22');place(k,'set.records-archive',640,720,{});
      soldier(k,'m',330,800,1.5,{motion:'typing',emotion:'exhausted'});
      k.layer({x:860,y:330,rot:3},()=>{k.rr(-240,-190,480,380,6,'#efe6c8',{stroke:'#1b2229',width:3});for(let i=1;i<8;i++)k.line([[-216,-190+i*46],[216,-190+i*46]],'#9fb3c8',1.5);
        const s={size:30,font:'Courier 10 Pitch',fill:'#1b2229',small:true};
        ['Dear Mum,','Accounts have turned.','Legal ate the last','biscuit. Dave is now','mostly beard.','Tell the cat I fell','for nobody.'].forEach((r,i)=>k.typed(r,-210,-150+i*46,{...s,start:28.4+i*.85,cps:26,cursor:''}))});
    });
    k.spot([[860,340,520],[350,330,330]],{dark:.72});
    // a flare drifting across
    const fx=mix(-60,1340,k.p(31,35.2,'linear')),fy=90+Math.sin(t)*20;k.godrays(fx,fy,{color:'#ff5a3a',alpha:.2,spread:2.4});k.flare(fx,fy,{color:'#ff5a3a',width:500});
    k.grade('night',.35);planes(k,3,21,{y0:40,h:120});
  }else{ // Facilitator on the radio, hard venetian noir
    k.cam({x:640,y:390,zoom:mix(1.05,1.18,k.p(35.2,38.4,'linear')),rot:-7},()=>{place(k,'set.detective-office',640,720,{});k.actor('f',560,1060,2,{motion:'deadpan'});place(k,'creature.army-helmet',560,1060,{scale:2});place(k,'prop.walkie-talkie',790,620,{scale:3})});
    k.grade('noir',.6);k.blinds({alpha:.45});
    k.rr(930,90,250,100,8,'#0b0b0bdd',{stroke:'#ff5a3a',width:3});k.text(t<36.8?'16:57':'16:58',1055,166,{size:68,font:'DejaVu Sans Mono',fill:'#ff5a3a'});
  }
  k.grain(.18);k.letterbox(2.39);
}
// 38.4-47: war room. The plans draw themselves on a floor map.
function plans(k){
  const t=k.t,who=t<42.6?'m':'k';
  k.bg('#1f2a1d');k.grid({gap:48,color:'#ffffff14'});
  const room=(x,y,w,h,n)=>{k.rect(x,y,w,h,null,{stroke:'#d9d2ae',width:4});k.text(n,x+w/2,y+34,{size:24,font:'Courier 10 Pitch',fill:'#d9d2ae'})};
  room(470,100,260,200,'DESKS');room(750,100,200,200,'KITCHEN');room(970,100,230,200,'THE DOOR');room(470,330,730,220,'NO MAN\u2019S CARPET');
  if(who==='m'){
    k.trace([[540,450],[760,460],[880,400],[1080,420],[1085,200]],k.p(39.4,41.4,'linear'),'#ffb02e',10,{dash:[22,14]});
    const u=k.p(39.6,41.8),x=mix(540,1000,u);k.layer({x,y:460,rot:Math.sin(t*9)*3},()=>{k.rr(-90,-16,180,32,6,'#c99a5b',{stroke:'#1b2229',width:3});k.text('KYLE (PLANK)',0,7,{size:19,fill:'#1b2229'})});
  }else{
    for(let i=0;i<24;i++){const at=43+i*.11;if(t<at)continue;const x=510+(i%8)*90,y=390+Math.floor(i/8)*62,a=ease.in(clamp((t-at-.2)/1.4))*75;k.layer({x,y:y+20,rot:a},()=>{k.circle(0,-44,11,'#ffb02e',{stroke:'#1b2229',width:2});k.line([[0,-33],[0,0]],'#ffb02e',7)})}
  }
  k.cam({x:640,y:360,zoom:1},()=>{soldier(k,who,240,930,1.75,{motion:who==='m'?'point':'celebrate',emotion:who==='m'?'confident':'excited'})});
  k.spot([[830,300,800],[240,330,380]],{dark:.55});k.grain(.2);k.letterbox(2.39);
}

// 47-60: one unbroken tracking shot across the office. Time freezes in the middle.
const FREEZE=53.6,THAW=58;
const action=t=>t<FREEZE?t:t<THAW?FREEZE:t-(THAW-FREEZE);  // scene time
function battle(k){
  const now=k.t,a=action(now),frozen=now>=FREEZE&&now<THAW,u=clamp((now-FREEZE)/(THAW-FREEZE)),q=Math.sin(u*Math.PI);
  const run=(a-47)/(55.6-47),cx=mix(200,2500,run); // group centre
  const cam={x:cx+120+(frozen?mix(-330,330,ease.inOut(u)):0),y:445-q*50,z:120+q*260,aperture:frozen?22:0,focus:1000,roll:frozen?q*-8:Math.sin(now*7)*1.2,shake:frozen?0:6};
  k.atTime(a,k=>k.stage3d(cam,[
    {z:2000,draw:k=>battleWall(k)},
    {z:1450,draw:k=>{carpet(k,600);for(let i=0;i<9;i++){const x=-100+i*420;if(i%2)dugout(k,x,660);else{const fall=((k.t*.6+i*.4)%2)/2;tipped(k,i%4?'d':'n',x,665,.7,(i%4?-1:1)*ease.in(fall)*80,{emotion:'deadpan'})}}}},
    {z:1000,draw:k=>{carpet(k,665);
      const bob=Math.abs(Math.sin(k.t*11))*-14,x=cx;
      for(let i=0;i<7;i++)k.ellipse(x-200+i*60,692,60,11,'#0005');
      soldier(k,'d',x-190,690+bob*.6,.9,{motion:'carry',emotion:'exhausted'});
      soldier(k,'m',x+250,690+bob,.98,{motion:'haul',emotion:'nervous'});
      tipped(k,'k',x-90,650+bob,.98,58,{emotion:'excited'});
      sandbags(k,900,700,{cols:2,rows:2,s:.8});place(k,'prop.office-desk',1750,700,{scale:.9});
      soldier(k,'f',2850,690,1,{motion:'deadpan'});
      // confetti mortars
      for(const [at,px] of [[48.2,500],[49.8,1150],[51.4,1500],[53,1950],[54.2,2450]]){k.confetti(at,{x:px,y:560,count:70,power:700});k.burst(px,640,at,{color:'#ffd27a',r1:220,width:14})}
    }},
    {z:720,draw:k=>{for(let i=0;i<7;i++){const x=200+i*520;if(i%3===0)cabinet(k,x,960,{rot:12,label:'HR'});else if(i%3===1)sandbags(k,x,920,{cols:3,rows:2});else sandbags(k,x-100,950,{cols:2,rows:2})}}},
    {z:860,draw:k=>{for(let i=0;i<18;i++){const dir=i%2?1:-1,x=((i*263+dir*k.t*520)%3600+3600)%3600-300,y=120+(i*149)%480;paperPlane(k,x,y,.8+(i%3)*.3,dir>0?8:172)}
      place(k,'prop.triangle-sandwich',cx+150,300,{scale:1.8,rot:k.t*200});cakeSlice(k,cx-280,260+Math.sin(k.t*4)*20,.9);place(k,'prop.stapler',cx+420,460,{scale:1.6,rot:-k.t*260})}}
  ]));
  if(frozen){
    k.grade('cold',.7);k.letterbox(2.39);
    const tag=(at,x,y,text)=>{const v=k.p(at,at+.25,'back');if(v>0)k.layer({x,y,scale:v},()=>{const w=k.measure(text,{size:26,font:'Courier 10 Pitch'})+30;k.rr(-w/2,-30,w,44,4,'#000c',{stroke:'#ffb02e',width:2});k.text(text,0,0,{size:26,font:'Courier 10 Pitch',fill:'#ffe9b0'})})};
    tag(54,330,130,'SANDWICH (EGG)');tag(55,940,170,'MORALE: AIRBORNE');tag(56.2,640,560,'KYLE: COMFY');
  }else{bleach(k,.4);k.grain(.2);k.letterbox(2.39)}
  k.ring(640,360,FREEZE,{color:'#fff',r:900,dur:.5,width:30});
}
// 60-66: cake. Dolly zoom on Matthew, the arms let go, Kyle lands.
function cake(k){
  const t=k.t;
  if(t<63){k.cam({x:640,y:360,zoom:1.05,rot:5},()=>{place(k,'set.staff-kitchenette',640,720,{});k.actor('f',380,1010,1.9,{motion:'present'});place(k,'creature.army-helmet',380,1010,{scale:1.9});cakeSlice(k,860,520,2.4)});k.godrays(860,330,{alpha:.4,count:14,spread:6.2});k.ring(860,420,60.6,{color:'#fff3c4',r:300,dur:.8})}
  else if(t<65){const v=k.p(63,64.8,'inOut');k.stage3d(k.vertigo(v,{from:1100,to:430}),[
    {z:1900,draw:k=>k.layer({x:640,y:360,scale:3.3},()=>k.layer({x:-640,y:-360},()=>place(k,'set.sunset-open-office',640,720,{grey:true})))},
    {z:1000,draw:k=>{k.actor('m',640,1180,2.4,{motion:'concerned',emotion:'excited'});place(k,'creature.army-helmet',640,1180,{scale:2.4,dy:22})}}]);
    k.vignette(.7)}
  else{const a=mix(45,90,ease.in(clamp((t-65)/.55))),land=t>=65.55;
    k.cam({x:640,y:450,zoom:1.1,shake:land?Math.max(0,1-(t-65.55)*2.5)*22:0},()=>{place(k,'set.sunset-open-office',640,720,{});carpet(k,640);
      soldier(k,'m',990,690,1,{motion:'hands-up',emotion:'nervous'});cakeSlice(k,1140,440,1.1);tipped(k,'k',430,642,1,a,{emotion:'triumphant',helmet:!land});
      if(land){const v=clamp((t-65.55)/.8);place(k,'creature.army-helmet',820+v*200,690-Math.sin(v*Math.PI)*260,{loose:true,scale:.7,rot:v*540})}
      k.burst(690,630,65.55,{color:'#e9dfbd',r0:60,r1:300,count:18,width:16});
    });
    if(land)stencil(k,'THUD',640,260,150,{rot:-6,scale:mix(2,1,k.p(65.55,65.8,'expoOut')),alpha:1-k.p(66.4,66.8)});
  }
  bleach(k,.35);k.grain(.15);k.letterbox(2.39);
}
// 66-71: aftermath, seen from overhead, then the order.
function aftermath(k){
  if(k.t<68.7){
    const u=k.p(66.8,68.7,'linear');
    k.cam({x:640,y:360,zoom:mix(1.5,1,u),rot:mix(-12,0,u)},()=>{k.bg('#4b4937');k.grid({gap:150,color:'#00000045',width:4});
      for(let i=0;i<36;i++)k.layer({x:(i*389)%1400-60,y:(i*173)%760,rot:(i*67)%180},()=>k.rect(-24,-32,48,64,'#e6dfc6'));
      k.actor('k',1010,380,1.45,{rot:-90,motion:'arms-folded',emotion:'triumphant',shadow:false,feet:false});
      cakeSlice(k,250,600,1.3);place(k,'prop.goose-mug',1100,620,{scale:1.8});paperPlane(k,330,170,1.8,25)});
  }else{
    k.cam({x:640,y:425,zoom:mix(1,1.14,k.p(68.7,71,'linear'))},()=>{place(k,'set.sunset-open-office',640,720,{});carpet(k,640);k.actor('f',640,740,1.2,{motion:'point'});place(k,'creature.army-helmet',640,740,{scale:1.2});place(k,'creature.whistle',640,740,{scale:1.2});
      soldier(k,'m',1000,720,1.05,{motion:'skeptical',emotion:'nervous'});k.actor('k',270,720,1.05,{motion:'celebrate',emotion:'excited'})});
  }
  bleach(k,.35);k.grain(.15);k.letterbox(2.39);
}
// 71-80: Matthew falls. Kyle remembers the cake.
function swap(k){
  const t=k.t,night=k.p(73.6,75);
  k.cam({x:640,y:425,zoom:mix(1.18,1,k.p(73.6,77,'inOut'))},()=>{
    place(k,'set.sunset-open-office',640,720,{});carpet(k,640);dugout(k,1140,655);
    const a=k.keys([[71,0],[71.6,0],[75,38,'inOut']]),kx=mix(720,1560,k.p(74,75.6,'in'));
    if(t<75.7){k.ellipse(kx,690,100,13,'#0006');soldier(k,'k',kx,690+(t>74?-Math.abs(Math.sin(t*12))*12:0),1,{motion:t>74?'walk':'carry',emotion:'excited',shadow:false})}
    tipped(k,'m',430,690,1,a,{emotion:t>74.5?'nervous':'shy'});
    if(t>73.6&&t<75.7)cakeSlice(k,1150,330,mix(.4,1.1,k.p(73.6,74,'back')));
  });
  k.grade('night',night*.55);k.spot([[640,430,560]],{dark:night*.5});k.grain(.15);k.letterbox(2.39);
}
// 77-80: end card.
function end(k){
  k.bg('#0d0f09');
  stencil(k,'MANDATORY FUN',640,300,130,{scale:mix(1.15,1,k.p(77,77.6,'expoOut'))});
  k.text('Matthew is still falling.',640,400,{size:36,font:'Courier 10 Pitch',fill:'#f4efe0',alpha:k.p(77.7,78)});
  k.text('Next week: the human knot.',640,460,{size:30,font:'Courier 10 Pitch',fill:'#ffb02e',alpha:k.p(78.2,78.5)});
  paperPlane(k,mix(-80,1360,k.p(78,79.6,'linear')),560+Math.sin(k.t*5)*20,1.3,4);k.grain(.15);
}

export default defineFilm({
  id:'mandatory-fun',title:'MANDATORY FUN',tagline:'One trust fall. No survivors of the team spirit.',seconds:80,cast,lines,
  draw(k){
    const t=k.t;k.captionStyle={y:t>=38.4&&t<47?660:662,size:32,accent:'#ffb02e',bg:'#10120bdd'};
    if(t<3.2)cold(k);else if(t<7.2)reveal(k);else if(t<11)title(k);else if(t<20)tuesday(k);
    else if(t<28)montage(k);else if(t<38.4)letter(k);else if(t<47)plans(k);else if(t<60)battle(k);
    else if(t<66.8)cake(k);else if(t<71)aftermath(k);else if(t<77)swap(k);else end(k);
    k.wipe(11,{type:'flash',color:'#fff1c8',dur:.5});k.wipe(20,{type:'slide',color:'#14160d',dur:.4});
    k.wipe(38.4,{type:'bars',colors:['#14160d','#4a4a36'],dur:.5});k.wipe(47,{type:'flash',color:'#ffffff',dur:.3});
    k.wipe(71,{type:'iris',color:'#000',dur:.8});
  },
  sound(s){
    const tune=id=>asset('music.'+id).tune;
    s.bed('amb_office',0,11,.35);s.q('riser_short',1.6,{gain:.35});
    s.music(tune('war-room'),{from:0,to:7.2,gain:.6});
    s.q('impact_boom',7.45,{gain:.6});s.q('impact_boom',8.05,{gain:.6});
    s.music(tune('military-mobilise'),{from:7.4,to:11,gain:.6});
    s.q('whistle_blow',11.2,{gain:.3});s.music(tune('muzak-office'),{from:11.3,to:17.2,gain:.4});
    s.q('reverse_swell',17.4,{gain:.35});s.q('whoosh_slow',18.8,{gain:.4});
    s.music(tune('epic-memory'),{from:20,to:35.2,gain:.55,fadeIn:.5});
    s.q('paper_tear',20.8,{gain:.45});s.q('paper_tear',24,{gain:.45});
    s.bed('rain_light',28,35.2,.3);for(let i=0;i<5;i++)s.q('keyboard_typing',28.4+i*1.25,{gain:.18});s.q('whoosh_slow',31.2,{gain:.3});
    s.q('radio_squelch',35.25,{gain:.45});s.bed('music_suspense_pulse',35.2,38.4,.45);
    s.music(tune('caper-marimba'),{from:38.6,to:46.8,gain:.55});for(let i=0;i<8;i++)s.q('commercial_pop',43+i*.33,{gain:.25});
    s.q('klaxon_alarm',46.8,{gain:.3,to:48.4});
    s.music(tune('epic-battle'),{from:47.2,to:FREEZE,gain:.65,fadeOut:.05});
    for(const at of [48.2,49.8,51.4,53]){s.q('firework_burst',at,{gain:.35})}
    s.bed('footsteps_walk',47,FREEZE,.4);s.q('sub_drop',FREEZE,{gain:.5});s.music(tune('bell-lullaby'),{from:54,to:58,gain:.45});
    for(const at of [54,55,56.2])s.q('commercial_pop',at,{gain:.35});s.q('reverse_swell',56.8,{gain:.35});
    s.music(tune('epic-battle'),{from:THAW,to:60,gain:.65,fadeOut:.05});s.q('firework_burst',58.6,{gain:.35});s.bed('footsteps_walk',THAW,60,.4);
    s.q('commercial_sparkle',60.5,{gain:.5});s.bed('amb_kitchen_room',60,63,.3);s.q('riser_short',63.2,{gain:.45});
    s.q('whoosh_fast',65,{gain:.4});s.q('impact_thud',65.55,{gain:.6});s.q('impact_crash',65.58,{gain:.4});
    s.bed('amb_office',66,71,.25);s.q('whistle_blow',70.1,{gain:.22});
    s.music(tune('warm-resolution'),{from:71.3,to:73.9,gain:.5});s.q('footsteps_walk',74,{gain:.45,to:75.6});
    s.bed('wind_breeze',74,77,.35);s.q('music_sad_trombone',75.6,{gain:.2});
    s.q('impact_boom',77,{gain:.55});s.music(tune('military-mobilise'),{from:77,to:80,gain:.5,fadeOut:.6});s.q('commercial_whoosh_in',78,{gain:.35});
  }
});
