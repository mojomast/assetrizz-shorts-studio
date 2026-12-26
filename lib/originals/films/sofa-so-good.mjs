// SOFA SO GOOD: a sun-faded road movie in which nobody stands up.
import {defineFilm,rig,ease,clamp,mix,rnd,TAU} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import * as N from '../../shows/nobody-asked/world.mjs';
import * as D from '../../shows/dead-weight/world.mjs';
import * as H from './high-noon-rinse-art.mjs';
import * as A from './sofa-so-good-art.mjs';

const lines=[
  {from:.5,to:3.6,who:'m',text:'I put an engine in the sofa.'},
  {from:4.2,to:6.8,who:'k',text:'Do we still have to get up?'},
  {from:7.2,to:9.4,who:'m',text:'Never again.'},
  {from:19,to:21.3,who:'k',text:'Where are we going?'},
  {from:21.6,to:24.4,who:'m',text:'The other ocean. Sit still.'},
  {from:24.8,to:26.6,who:'k',text:'Easy.'},
  {from:27.3,to:30.2,who:'k',text:'I found a crisp from 1970.'},
  {from:30.4,to:32.8,who:'m',text:'Ration it.'},
  {from:33.4,to:35.4,who:'k',text:'I need the loo.'},
  {from:35.7,to:37.4,who:'m',text:'We agreed.'},
  {from:37.6,to:40.3,who:'k',text:'I agreed before the lemonade.'},
  {from:40.8,to:43.2,who:'w',text:'This is a booth restaurant.'},
  {from:46.3,to:48.2,who:'m',text:'We brought our own.'},
  {from:48.8,to:51,who:'o',text:'Step out of the sofa!'},
  {from:51.2,to:52.7,who:'m',text:'Make us.'},
  {from:53,to:55.8,who:'o',text:"I can't. I'm in an armchair."},
  {from:56.6,to:58.4,who:'m',text:'Kyle. Brakes.'},
  {from:58.7,to:61.2,who:'k',text:"Better. It's a sofa bed."},
  {from:66.6,to:69.3,who:'m',text:'3,000 miles. Not one step.'},
  {from:70.6,to:72.9,who:'k',text:'I left the kettle on.'},
  {from:74.3,to:75.8,who:'m',text:'...Reverse.'}
];

// ---------- people and the sofa ----------
const sit=(k,id,x,scale,o={})=>k.actor(id,x,28,scale,{shadow:false,feet:false,...o});
const pair=(m={},q={},extra)=>k=>{sit(k,'m',-128,1.02,{emotion:'confident',...m});sit(k,'k',128,1.02,{emotion:'excited',...q});extra?.(k)};
const ride=(k,x,y,s,o={})=>A.sofa(k,x,y,{scale:s,rumble:1,spin:k.t*14,riders:pair(o.m,o.k,o.extra),...o});
const puffs=(k,x,y,s=1,d=-1)=>{for(let i=0;i<9;i++){const u=(k.t*1.6+i/9)%1;k.circle(x+d*u*190*s+rnd(i,3)*16,y-u*120*s-rnd(i,4)*20,(10+u*42)*s,'#cbb9a4',{alpha:.75*(1-u)})}};
const scarf=(k,x,y,dir=-1)=>k.layer({x,y},()=>{for(let i=11;i>=0;i--)k.rr(dir*i*24-14,Math.sin(k.t*11-i*.7)*(3+i*2)-13,32,26,6,i%2?'#f6e3bc':'#c7553a',{stroke:'#3a1c10',width:2})});

// ---------- film stock ----------
const stock=(k,{fade=1,ratio=1.85}={})=>{k.grade('golden',.5*fade);k.rect(0,0,1280,720,'#f4dcae',{alpha:.09*fade,blend:'screen'});k.vignette(.4,'60,20,0');k.grain(.15);k.oldFilm(.35);k.letterbox(ratio)};

// ---------- landscape ----------
function country(k,{speed=520,dusk=0,cam={},mid,front,sun=930}={}){
  const loop=(rate,span)=>-((k.t*rate)%span);
  k.stage3d(cam,[
    {z:5000,draw:()=>k.layer({x:640,y:360,scale:5.4},()=>k.layer({x:-640,y:-360},()=>H.sky(k,{sunX:sun,sunY:220,dusk})))},
    {z:2600,draw:()=>k.layer({x:640,y:470,scale:2.3},()=>k.layer({x:-640,y:-470},()=>H.mesas(k,{y:485,color:dusk?'#7a3a4a':'#bc7a50'})))},
    {z:1400,draw:()=>{H.ground(k,{y:505,color:dusk?['#b0603a','#6a3020']:['#e0ac62','#b4743a']});
      for(let i=0;i<9;i++){const x=loop(speed*.5,3600)+i*400;A.cactus(k,(x<-700?x+3600:x),535+rnd(i,2)*30,.55+rnd(i,1)*.35)}}},
    {z:1000,draw:()=>{k.rect(-1600,590,4500,260,'#6a5248');k.rect(-1600,590,4500,9,'#f6e3bc');k.rect(-1600,800,4500,9,'#f6e3bc');
      for(let i=0;i<20;i++)k.rect(loop(speed*1.6,240)+i*240-900,690,130,13,'#f2c24a');mid?.(k)}},
    {z:600,blur:6,draw:()=>{for(let i=0;i<4;i++){const x=loop(speed*2.4,2800)+i*700;A.cactus(k,x<-600?x+2800:x,880,1.3)}front?.(k)}}
  ]);
}

// ---------- shots ----------
const lounge=(k,{crack=0,tod=0}={})=>{place(k,'set.seventies-kitchen',640,720,{counter:false});
  k.rect(-100,520,1480,320,k.lin(0,520,0,720,'#8a5a22','#5a3612'));for(let i=0;i<26;i++)k.ellipse(rnd(i,1)*1280,540+rnd(i,2)*170,22,5,'#b8802e66')};

function opening(k){
  const u=k.p(.2,3.6,'inOut');
  k.cam({x:mix(215,640,u),y:mix(490,390,u),zoom:mix(2.8,1,u)},()=>{lounge(k);
    A.sofa(k,610,668,{scale:1.08,wheels:true,rumble:0,riders:pair({emotion:'triumphant',motion:'present',from:1},{gaze:'left'})})});
  stock(k);
}
function closeKyle(k){
  const z=k.tween(4,7,1,1.14,'linear');
  k.cam({zoom:z},()=>{place(k,'set.seventies-van-stripes',640,720);k.rr(170,330,940,500,120,'#c8802a',{stroke:'#3a1c10',width:8});k.actor('k',640,1180,2.5,{emotion:'excited',shadow:false,feet:false})});
  stock(k);
}
function closeMatt(k){
  const z=k.tween(7,9.6,1.05,1.4,'in');
  k.cam({zoom:z,y:340},()=>{place(k,'set.seventies-van-stripes',640,720);k.rr(170,330,940,500,120,'#c8802a',{stroke:'#3a1c10',width:8});k.actor('m',660,1180,2.5,{emotion:'confident',shadow:false,feet:false})});
  k.spot([[640,300,520]],{dark:k.p(8.4,9.4)*.5,color:'#2a0c00'});stock(k);
}
function ignition(k){
  if(k.t<11){
    const pull=k.p(10.25,10.55,'expoOut');
    k.cam({zoom:1.05+pull*.12,shake:k.t>10.4?14:0,rot:-7},()=>{k.bg('#c8802a');for(let i=0;i<60;i++)k.rect(i*26-100,-100,9,920,'#8a4a1040');
      A.engine(k,500,520,2.7,{rumble:k.t>10.4?1:0});
      const hx=mix(690,1080,pull),hy=mix(420,250,pull);k.line([[590,380],[hx,hy]],'#2b201c',11);k.rr(hx-16,hy-48,44,96,16,'#c7553a',{stroke:'#3a1c10',width:5});
      place(k,'prop.cartoon-glove',hx+24,hy+62,{scale:1.15})});
    if(k.t>10.25){A.groovy(k,'VRRMM',360,200,{size:120,scale:ease.back(k.p(10.25,10.5)),rot:-9});puffs(k,250,560,2)}
  }else{
    const go=k.p(11.6,12.6,'in'),hit=12.35;
    k.cam({shake:k.t<hit?7:k.tween(hit,13,22,0),zoom:1.02},()=>{lounge(k);
      if(k.t>hit){k.poly([[960,130],[1040,190],[1120,120],[1170,230],[1270,210],[1220,340],[1290,420],[1200,470],[1230,600],[960,600],[1000,470],[920,400],[990,320],[910,230]],'#3a1c10');
        k.layer({clip:c=>{c.moveTo(970,160);for(const p of [[1040,210],[1110,150],[1160,250],[1250,235],[1200,350],[1265,420],[1180,470],[1205,585],[985,585],[1020,465],[945,400],[1010,315],[935,240]])c.lineTo(...p);c.closePath()}},()=>{H.sky(k,{sunX:1100,sunY:280});H.mesas(k,{y:520});H.ground(k,{y:520})})}
      const x=mix(560,1750,go);puffs(k,x-470,480,1.5);ride(k,x,668,1.02,{m:{emotion:'triumphant'},k:{emotion:'excited'}})});
    asset('shot.cartoon-boom').run(k,{start:hit,x:1010,y:380,size:1.1,word:'CRUNCH'});
  }
  stock(k);
}
function title(k){
  const t=k.t-13;
  place(k,'set.seventies-van-stripes',640,720);
  for(let i=0;i<3;i++){const u=ease.expoOut(clamp((t-i*.12)/.6));k.rect(-100+(i%2?1:-1)*(1-u)*1500,500+i*44,1480,44,['#f2b23a','#e8682f','#b23a22'][i])}
  k.rect(-80,632,1440,100,'#4a1f14');
  const x=k.keys([[13,-120],[15.4,590],[17,690],[18.5,1800]]);
  puffs(k,x-340,500,1);A.sofa(k,x,640,{scale:.72,flip:false,rumble:1,spin:k.t*15,riders:pair({},{motion:'big-wave',from:15})});
  if(t>.5)A.groovy(k,'SOFA',430,170,{size:170,scale:ease.back(clamp((t-.5)/.45))});
  if(t>1)A.groovy(k,'SO GOOD',790,330,{size:170,scale:ease.back(clamp((t-1)/.45))});
  k.text('A MOTION PICTURE SHOT ENTIRELY SITTING DOWN',640,700,{size:28,font:'Bitter',weight:900,fill:'#fff1cf',tracking:3,alpha:k.p(15,15.6)});
  stock(k,{fade:.6});k.leak(k.p(16.8,18.8,'linear'));
}
function highway(k){
  const u=k.p(18.5,27,'linear');
  country(k,{cam:{x:mix(590,690,u),y:mix(330,370,u),z:mix(-60,150,ease.inOut(u))},mid:()=>{
    puffs(k,110,470,1.2);
    A.sofa(k,620,668,{scale:1,rumble:1,spin:k.t*16,riders:k=>{pair({motion:'present',from:21.5},{emotion:k.t>24.6?'warm':'excited'})(k);scarf(k,-150,-222)}});
  }});
  k.flare(930,200,{color:'#ffd27a',alpha:.5});stock(k);
}
function triptych(k){
  const a=ease.expoOut(k.p(26.9,27.5,'linear')),b=ease.expoOut(k.p(27.2,27.8,'linear')),c=ease.expoOut(k.p(27.5,28.1,'linear'));
  k.bg('#3a1c10');
  k.split([
    {pts:[[0,0],[470,0],[400,720],[0,720]],draw:()=>k.layer({y:(1-a)*-720},()=>{place(k,'set.seventies-van-stripes',300,720);
      k.actor('k',220,1010,1.95,{emotion:'excited',shadow:false,feet:false,motion:'present',from:27.3});
      place(k,'prop.snack-pile',300,610,{scale:2});
      const q=Math.sin(k.t*7)*6;k.ellipse(330,460+q,30,19,'#f2c24a',{stroke:'#3a1c10',width:4})})},
    {pts:[[470,0],[900,0],[830,720],[400,720]],draw:()=>k.layer({y:(1-b)*720},()=>{k.rect(400,0,520,720,k.lin(0,0,0,720,'#7fb8c4','#f2dba6'));
      for(let i=0;i<6;i++){const y=(k.t*90+i*150)%900;k.ellipse(470+(i*157)%400,y-90,60,24,'#ffffffaa')}
      k.actor('m',650,1010,1.95,{emotion:'confident',shadow:false,feet:false});
      k.layer({x:650,y:600,rot:Math.sin(k.t*3)*24},()=>place(k,'prop.steering-wheel',0,110,{scale:2.3}))})},
    {pts:[[900,0],[1280,0],[1280,720],[830,720]],draw:()=>k.layer({y:(1-c)*-720},()=>{k.rect(820,0,500,720,'#6a5248');
      for(let i=0;i<7;i++)k.rect((i*230-k.t*900)%1600+1600-300,640,120,20,'#f2c24a');
      A.wheel(k,1070,330+Math.sin(k.t*19)*7,190,k.t*13);k.rect(850,80,440,90,'#c8782a',{stroke:'#3a1c10',width:6})})}
  ],{gap:14,color:'#fff1cf'});
  A.groovy(k,'DAY 2',640,130,{size:90,scale:ease.back(k.p(28,28.5,'linear'))});
  stock(k,{fade:.7});
}
function signs(k){
  // The camera drives down the road toward three signs.
  const z=k.keys([[33,0],[35.4,1150],[36,1250],[37.6,2200],[38,2300],[40.5,3350]],'linear');
  const bill=(depth,x,rows)=>({z:depth-z,draw:()=>A.billboard(k,x,640,rows,{s:1.15})});
  k.stage3d({y:350,shake:3},[
    {z:5000,draw:()=>k.layer({x:640,y:360,scale:5.4},()=>k.layer({x:-640,y:-360},()=>H.sky(k,{sunX:640,sunY:250})))},
    {z:2400,draw:()=>{H.ground(k,{y:470,color:['#e0ac62','#b4743a']});k.poly([[610,470],[670,470],[1700,1100],[-420,1100]],'#6a5248');
      for(let i=0;i<9;i++){const u=((i/9+k.t*.9)%1)**2.2;k.rect(640-4-u*22,475+u*560,8+u*44,10+u*70,'#f2c24a')}
      H.mesas(k,{y:470,seed:4,color:'#bc7a50'})}},
    bill(1600,200,['REST STOP','1 MILE']),
    bill(2750,1090,['REST STOP','RIGHT HERE!']),
    bill(3850,190,['THAT WAS IT','next one: Tuesday'])
  ]);
  // Kyle, in the corner of the frame, suffering.
  const inset=ease.back(k.p(33.2,33.7,'linear'));
  k.layer({x:1070,y:590,scale:inset*.9},()=>{k.circle(0,0,190,'#f2b23a',{stroke:'#fff1cf',width:12});k.layer({clip:c=>c.arc(0,0,180,0,TAU)},()=>{
    k.actor('k',Math.sin(k.t*(k.t>37.5?26:8))*7,520,1.55,{emotion:'nervous',shadow:false,feet:false})})});
  stock(k);
}
function diner(k){
  // Time stops at the pie handover while the camera circles.
  const F=43.4,T=46.1,frozen=k.t>=F&&k.t<T,st=k.t<F?k.t:frozen?F:k.t-(T-F);
  const u=clamp((k.t-F)/(T-F)),orbit=Math.sin(u*Math.PI);
  const sx=st<=43.4?mix(-520,520,ease.out(clamp((st-40.5)/2.9))):mix(520,1900,ease.in(clamp((st-43.4)/2.1)));
  k.stage3d({x:640+(frozen?Math.sin(u*TAU)*230:0),y:360-orbit*40,z:orbit*330,roll:frozen?Math.sin(u*TAU)*8:0},[
    {z:1800,draw:()=>k.layer({x:640,y:360,scale:2.1},()=>place(k,'set.diner-restaurant',0,360))},
    {z:1250,draw:()=>k.atTime(st,()=>{k.actor('w',880,665,1.05,{emotion:'deadpan',motion:st<43.4?'deadpan':'surprised',from:43.4,flip:false});
      if(st<43.4)pie(k,800,450)})},
    {z:1000,draw:()=>k.atTime(st,()=>{puffs(k,sx-430,520,1);ride(k,sx,715,.93,{rumble:frozen?0:1,k:{motion:'present',from:42.6},extra:k=>{if(st>=43.4)pie(k,128,-190)}})})},
    {z:820,draw:()=>{if(frozen)for(let i=0;i<46;i++){const x=rnd(i,1)*1700-200,y=rnd(i,2)*560+60;
      if(i%3)k.ellipse(x,y,9,6,'#f2c24a',{stroke:'#3a1c10',width:2});else k.layer({x,y,rot:rnd(i,3)*360},()=>k.rr(-22,-7,44,14,3,i%2?'#f6e3bc':'#c7553a',{stroke:'#3a1c10',width:2}))}}}
  ]);
  if(frozen){k.text('PIE OBTAINED',640,110,{size:62,font:'Bitter',weight:900,italic:true,fill:'#fff1cf',stroke:'#4a1f14',width:12,alpha:k.p(43.7,44)});
    k.text('legs used: 0',640,168,{size:34,font:'Bitter',weight:900,fill:'#f2b23a',stroke:'#4a1f14',width:8,alpha:k.p(44.4,44.7)})}
  stock(k,{fade:frozen?1.3:.8});
}
function pie(k,x,y){k.layer({x,y},()=>{k.ellipse(0,14,62,14,'#e8e4da',{stroke:'#3a1c10',width:3});k.poly([[-46,12],[46,12],[38,-12],[-38,-12]],'#c7782a',{stroke:'#3a1c10',width:3});k.ellipse(0,-13,42,15,'#f2b23a',{stroke:'#3a1c10',width:3});k.circle(0,-28,10,'#c7303a',{stroke:'#3a1c10',width:2})})}

const officer=(k,x,y,s)=>{k.layer({x,y,scale:s},()=>{const jig=Math.abs(Math.sin(k.t*21))*6;k.layer({y:-jig},()=>{
  place(k,'prop.teal-armchair',0,-18,{scale:2});k.layer({clip:[-300,-700,600,600]},()=>k.actor('o',0,30,1.08,{emotion:'angry',motion:k.t<52.8?'point':'deadpan',from:48.8,shadow:false,feet:false}));
  k.rr(-118,-132,236,92,20,'#4f9c84',{stroke:'#3a1c10',width:4});for(const d of [-1,1])k.rr(d*128-30,-178,60,140,22,'#5fae96',{stroke:'#3a1c10',width:4});
  k.rr(-64,-112,128,44,7,'#f6e3bc',{stroke:'#3a1c10',width:3});k.text('POLICE',0,-79,{size:30,font:'Bitter',weight:900,fill:'#3a1c10',quiet:true});
  const on=Math.floor(k.t*3)%2;k.circle(-128,-196,20,on?'#ff4a3a':'#6a2a2a',{stroke:'#3a1c10',width:4});k.circle(128,-196,20,on?'#2a3a6a':'#4a8aff',{stroke:'#3a1c10',width:4})});
  A.wheel(k,-90,-28,30,k.t*16);A.wheel(k,90,-28,30,k.t*16)})};
function chase(k){
  if(k.t<51){
    // Matthew's view: the road ahead, and trouble in the mirror.
    country(k,{speed:700,sun:300});
    k.layer({clip:[0,0,1280,720]},()=>{k.actor('m',290,1150,2.2,{emotion:'suspicious',gaze:'right',shadow:false,feet:false})});
    const d=ease.back(k.p(48.3,48.9,'linear'));
    k.layer({x:850,y:250,scale:d,rot:-3},()=>{k.line([[0,-160],[0,-280]],'#3a1c10',24);k.rr(-330,-170,660,340,120,'#d8dde0',{stroke:'#3a1c10',width:8});
      k.layer({clip:[-306,-146,612,292,100]},()=>{k.rect(-320,-160,640,320,k.lin(0,-160,0,160,'#f2dba6','#e0ac62'));k.rect(-320,60,640,100,'#6a5248');
        officer(k,mix(-60,20,k.p(48.5,51)),140,mix(.45,.8,k.p(48.5,51,'inOut')))});
      k.rr(-230,104,460,38,8,'#f6e3bc');k.text('THINGS IN MIRROR ARE SITTING',0,130,{size:20,font:'Bitter',weight:900,fill:'#3a1c10'})});
  }else{
    country(k,{speed:700,mid:()=>{puffs(k,30,560,.8);
      A.sofa(k,390,668,{scale:.74,rumble:1,spin:k.t*16,riders:pair({emotion:'confident'},{motion:'big-wave',from:51})});
      puffs(k,810,640,.6);officer(k,k.tween(51,53.4,1480,1000,'out'),680,1.02)}});
    asset('shot.speed-lines').run(k,{start:51,mode:'side',count:14,color:'#fff1cf66'});
  }
  stock(k);
}
// The canyon, with a bridge that gives up half way.
function canyon(k,cam,{air,dusk=0}={}){
  k.stage3d(cam,[
    {z:5200,draw:()=>k.layer({x:640,y:360,scale:9},()=>k.layer({x:-640,y:-360},()=>H.sky(k,{sunX:640,sunY:300,dusk})))},
    {z:2600,draw:()=>k.layer({x:640,y:430,scale:3.6},()=>k.layer({x:-640,y:-430},()=>{H.mesas(k,{y:470,color:dusk?'#6a3050':'#a86a50',seed:7});k.rect(-900,470,3000,600,k.lin(0,470,0,900,dusk?'#8a3a48':'#8a4a48','#1c0810'));
      for(let i=0;i<9;i++)k.rect(-900,510+i*44,3000,9,'#00000022')}))},
    {z:1000,draw:()=>{k.rect(270,615,790,700,k.lin(0,615,0,760,'#2a0c1400',[.5,'#2a0c14c0'],'#14040a'));k.poly([[280,900],[470,706],[620,716],[760,690],[900,712],[1050,900]],'#14040a');for(const [x0,w] of [[-1900,2180],[1050,1700]]){k.rect(x0,610,w,800,k.lin(0,610,0,900,'#c8783a','#5a2418'),{stroke:'#3a1c10',width:5});k.rect(x0,610,w,26,'#e8ac62');for(let i=1;i<6;i++)k.rect(x0,640+i*48,w,8,'#00000028')}
      k.poly([[270,600],[460,612],[452,640],[270,632]],'#8a5a32',{stroke:'#3a1c10',width:4});
      A.billboard(k,430,608,['BRIDGE','OUT'],{s:.62,w:300});
      air?.(k)}}
  ]);
}
function brink(k){
  if(k.t<58.6){
    const u=k.p(56,58.6,'inOut');
    canyon(k,{...k.vertigo(u,{from:1150,to:520}),y:400},{air:()=>ride(k,170,612,.56,{m:{emotion:'nervous'},k:{emotion:'excited'}})});
    k.text('!',250,190,{size:120,font:'Bitter',weight:900,fill:'#fff1cf',stroke:'#4a1f14',width:12,alpha:k.p(56.8,57)});
  }else{
    k.cam({zoom:k.tween(58.6,61.3,1,1.12,'linear'),rot:6},()=>{country(k,{speed:900});
      k.actor('k',640,1190,2.5,{emotion:'triumphant',shadow:false,feet:false,motion:'point',from:59.4});
      const lx=1010,ly=470,q=k.p(59.8,60.2,'back');k.rr(lx-70,ly+80,140,70,10,'#5a4a42',{stroke:'#3a1c10',width:5});k.layer({x:lx,y:ly+90,rot:mix(-35,35,q)},()=>{k.line([[0,0],[0,-150]],'#d8dde0',26);k.circle(0,-160,40,'#c7553a',{stroke:'#3a1c10',width:5})});
      k.text('BED',lx,ly+128,{size:34,font:'Bitter',weight:900,fill:'#fff1cf'})});
  }
  stock(k);
}
function flight(k){
  const u=k.p(61.2,66.2,'linear'),bed=ease.back(k.p(61.5,62.3,'linear'));
  canyon(k,{x:mix(520,800,ease.inOut(u)),y:mix(420,300,u),z:mix(-200,120,u),roll:Math.sin(u*TAU)*6},{dusk:1,air:()=>{
    const x=k.keys([[61.2,300],[62.6,520],[64.8,800],[66.2,1350]]),y=k.keys([[61.2,610],[63,430],[64.8,390],[66.2,470]]);
    A.sofa(k,x,y,{scale:.72,bed,wheels:true,rumble:.3,spin:k.t*3,rot:Math.sin(k.t*1.7)*4,riders:pair({emotion:'triumphant',motion:'salute',from:63},{emotion:'warm',motion:'celebrate',from:62.6})});
    for(let i=0;i<3;i++){const gx=((k.t*130+i*170)%1700)-200,gy=190+i*46;k.line([[gx-22,gy+Math.sin(k.t*9+i)*12],[gx,gy],[gx+22,gy+Math.sin(k.t*9+i)*12]],'#3a1c10',6)}
  }});
  k.godrays(640,230,{alpha:.14});k.flare(640,235,{color:'#ffb45a',alpha:.55});k.bloom(.3);
  stock(k,{ratio:k.tween(61.2,62.4,1.85,2.6,'inOut')});
}
function beach(k){
  const reverse=k.t>75.4,dx=reverse?-ease.in(clamp((k.t-75.4)/1.9))*1300:0;
  const z=k.t<69.4?k.tween(66.2,69.4,1,1.08,'linear'):k.t<72.9?1.5:1.04;
  const cx=k.t>=69.4&&k.t<72.9?mix(560,760,k.p(70.2,70.8,'inOut')):640,cy=z>1.2?470:360;
  k.cam({x:cx,y:cy,zoom:z},()=>{place(k,'set.sunset-beach-jetty',640,720);
    k.rect(-100,610,1480,240,k.lin(0,610,0,720,'#d88a5a','#8a4a3a'));
    for(let i=0;i<60;i++)k.ellipse(rnd(i,1)*1280,625+rnd(i,2)*95,6,2,'#f2c29a88');
    const m=k.t>73?{emotion:'deadpan',motion:'deadpan'}:{emotion:'warm'},q=k.t>70.4?{emotion:'nervous'}:{emotion:'warm'};
    if(reverse)puffs(k,dx+930,560,1.1,1);
    ride(k,620+dx,700,.9,{rumble:reverse?1:0,spin:reverse?-k.t*14:0,m,k:q});
  });
  if(reverse){const b=Math.floor((k.t-75.4)*2.5)%2;if(!b)A.groovy(k,'BEEP',970,240,{size:80,rot:6})}
  if(k.t>=70.9&&k.t<72.9){const s=ease.back(k.p(70.9,71.3,'linear'));k.layer({x:1100,y:220,scale:s},()=>{k.circle(0,0,150,'#f6e3bc',{stroke:'#3a1c10',width:8});A.kettle(k,-20,70,1.15);k.text('meanwhile',0,115,{size:26,font:'Bitter',weight:900,fill:'#3a1c10'})})}
  stock(k,{ratio:1.85});
}
function end(k){
  place(k,'set.seventies-van-stripes',640,720);k.rect(0,0,1280,720,'#2a0c04',{alpha:.35});
  A.groovy(k,'THE END',640,240,{size:130,scale:ease.back(k.p(77.3,77.8,'linear'))});
  k.text('No legs were used in this journey.',640,372,{size:38,font:'Bitter',weight:900,fill:'#fff1cf',stroke:'#4a1f14',width:8,alpha:k.p(77.8,78.2)});
  A.sofa(k,640,640,{scale:.55,motor:true,riders:pair({},{motion:'big-wave',from:77.5})});
  stock(k,{fade:.6});k.fade(79.4,80,{out:true});
}

const shots=[[0,opening],[4,closeKyle],[7,closeMatt],[9.6,ignition],[13,title],[18.5,highway],[26.9,triptych],[33,signs],[40.5,diner],[48.2,chase],[56,brink],[61.2,flight],[66.2,beach],[77.3,end]];

export default defineFilm({
  id:'sofa-so-good',title:'SOFA SO GOOD',tagline:'Cross a continent. Never get up.',seconds:80,
  cast:{m:N.cast.m,k:N.cast.k,w:{...N.cast.p,name:'Waitress'},o:{...D.cast.c,name:'Officer'}},
  lines,
  draw(k){
    k.captionStyle={fill:'#fff1cf',accent:'#f2a23a',bg:'#3a140ad0',y:662};
    let shot=shots[0][1];for(const [at,fn] of shots)if(k.t>=at)shot=fn;
    k.bg('#000');shot(k);
    k.fade(0,.4);
  },
  sound(s){
    const ride={bpm:112,chords:'G C G D',drums:{kick:'x...x.x.x...x...',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.xx',tamb:'..x...x...x...x.'},
      parts:[{voice:'bass',mode:'root',octave:2,pattern:'x..x..x.x..x.xx.',gain:.6},{voice:'uke',pattern:'x.xx.xx.x.xx.xx.',gain:.35},{voice:'organ',pattern:'x...............',length:14,gain:.18}],
      melody:[{voice:'whistle',notes:'D5:4 G5:4 B5:6 A5:2 G5:4 E5:4 D5:8 -:4 B4:4 D5:4 G5:4 A5:6 B5:2 A5:16',loop:true,gain:.45}]};
    s.music({bpm:84,chords:'Em C',parts:[{voice:'bass',mode:'root',octave:2,pattern:'x.......x.......',gain:.4},{voice:'pluck',mode:'arp',pattern:'x.x.x.x.x.x.x.x.',gain:.25}]},{from:0,to:9.4,gain:.35});
    s.q('whoosh_fast',9.6,{gain:.4});s.q('impact_thud',10.4,{gain:.7,rate:.6});
    for(let t=10.4;t<13;t+=.14)s.q('impact_thud',t,{gain:.18,rate:1.6});
    s.q('impact_thud',12.35,{gain:.9,rate:.5});s.q('whoosh_fast',12.35,{gain:.6});
    s.music(ride,{from:13,to:33,gain:.55});
    s.q('commercial_sparkle',13.6,{gain:.4});s.q('commercial_pop',27,{gain:.5});s.q('commercial_pop',27.3,{gain:.5,rate:1.2});s.q('commercial_pop',27.6,{gain:.5,rate:1.4});
    s.music({bpm:112,chords:'G C',drums:{hat:'x.x.x.x.',kick:'x.......'},parts:[{voice:'bass',mode:'root',octave:2,pattern:'x..x..x.',gain:.5}]},{from:33,to:40.4,gain:.4});
    for(const t of [35.2,37.4,39.6])s.q('whoosh_fast',t,{gain:.45,pan:t===37.4?.6:-.6});
    s.music(ride,{from:40.5,to:43.4,gain:.4});s.q('commercial_sparkle',43.4,{gain:.6});
    s.music({bpm:70,chords:'Cmaj7',parts:[{voice:'pad',pattern:'x...............',length:16,gain:.5},{voice:'bell',mode:'arp',pattern:'x...x...x...x...',gain:.4}]},{from:43.4,to:46.1,gain:.5});
    s.q('whoosh_fast',46.1,{gain:.6});s.music(ride,{from:46.1,to:56,gain:.45});
    for(let t=48.3;t<55.6;t+=.34)s.q('commercial_pop',t,{gain:.14,rate:Math.round(t/.34)%2?1.9:1.4});
    s.music({bpm:100,chords:'Em',drums:{boom:'x.......x.......'},parts:[{voice:'strings',pattern:'x...............',length:16,gain:.5}]},{from:56,to:58.6,gain:.5});
    s.q('impact_thud',59.9,{gain:.7});s.q('whoosh_fast',61.4,{gain:.7,rate:.7});
    s.music({bpm:96,chords:'G D Em C',drums:{crash:'x...............................',kick:'x.......x.......'},parts:[{voice:'choir',pattern:'x...............',length:16,gain:.35},{voice:'strings',pattern:'x...............',length:16,gain:.4},{voice:'bass',mode:'root',octave:2,pattern:'x.......x.......',gain:.4}],
      melody:[{voice:'brass',notes:'D5:8 G5:8 A5:8 B5:12 -:4 G5:8 B5:16',gain:.4}]},{from:61.2,to:69.4,gain:.55,fadeOut:.3});
    for(let t=66.6;t<76;t+=2.4)s.q('whoosh_fast',t,{gain:.12,rate:.45});
    s.q('commercial_pop',70.9,{gain:.6,rate:.7});
    for(let t=75.4;t<77.2;t+=.8)s.q('commercial_pop',t,{gain:.6,rate:2.2});
    s.music({bpm:112,chords:'C D G G',drums:{kick:'x...x...x...x...',tamb:'..x...x...x...x.'},parts:[{voice:'uke',pattern:'x.xx.xx.',gain:.4},{voice:'bass',mode:'root',octave:2,pattern:'x..x..x.',gain:.5}],melody:[{voice:'whistle',notes:'E5:4 F#5:4 G5:16',gain:.5}]},{from:77.3,to:80,gain:.55,fadeOut:.4});
  }
});
