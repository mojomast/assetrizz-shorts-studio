// POWER NAP. An inspirational sports movie about lying down for exactly twenty minutes.
import {defineFilm,ease,clamp,mix,rnd,TAU} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import * as A from './power-nap-art.mjs';

const who=(id,name)=>({...asset(id),name});
const cast={m:who('character.matthew-podcast','Coach Matthew'),k:who('character.kyle-station','Kyle'),c:who('character.sleeper','The Champ')};
const lines=[
  {from:.4,to:3.8,who:null,text:'One man. One mattress. Twenty minutes.'},
  {from:9.2,to:12.4,who:'k',text:'I shut my eyes on Tuesday. It is spring.'},
  {from:12.8,to:16.6,who:'m',text:'I will train you. I already own a whistle.'},
  {from:18.3,to:20.4,who:'m',text:'Feel the fluff! FEEL IT!'},
  {from:20.7,to:22.9,who:'k',text:'Coach, it is so soft!'},
  {from:24,to:26.7,who:'m',text:'Count the sheep. Never name them.'},
  {from:27.1,to:29.4,who:'k',text:'This one is Gerald.'},
  {from:31,to:33.2,who:'k',text:'Is that the alarm?'},
  {from:33.4,to:35.6,who:'m',text:'That is a goose.'},
  {from:40.6,to:43.9,who:null,text:'The champion. He once napped in 19:59.'},
  {from:49.3,to:51.9,who:'m',text:'Look at that form. I taught him nothing.'},
  {from:55.5,to:57.3,who:'m',text:'Psst. Five more minutes?'},
  {from:58.4,to:59.7,who:'k',text:'...No.'},
  {from:62.4,to:64.4,who:'k',text:'I feel INCREDIBLE.'},
  {from:64.6,to:66.6,who:'m',text:'Great. Now: bedtime.'},
  {from:66.8,to:68.8,who:'k',text:'I just HAD a nap.'},
  {from:70.2,to:72.2,who:'k',text:'Coach. Are you up?'},
  {from:72.9,to:74.3,who:'m',text:'No.'}
];
const NIGHT='#1a1038';
const sheep=(k,x,y,s,o={})=>place(k,'creature.sheep',x,y,{scale:s,...o});
const goose=(k,x,y,s,o={})=>place(k,'creature.goose-hero',x,y,{scale:s,...o});
const mask=(k,x,y,s,rot=0)=>place(k,'creature.sleep-mask',x,y,{scale:s,rot});

// Kyle lying in bed, head to the left. dx/dy shift the whole bed.
function sleeper(k,{masked=true,emotion='neutral',dx=0,dy=0,id='k',color,motion='idle'}={}){
  const b=Math.sin(k.t*2.1)*7,fx=930+dx,fy=455+dy,s=1.25;
  A.bed(k,660+dx,495+dy,780);
  place(k,'prop.plump-pillow',450+dx,520+dy,{w:250,h:120});
  k.actor(id,fx,fy,s,{rot:-90,emotion,motion,feet:false,shadow:false});
  if(masked)mask(k,fx,fy,s,-90);
  A.duvet(k,585+dx,1045+dx,398+dy,{breath:b,...(color?{color}:{})});
}

// 0-4: the eyes of a competitor.
function coldOpen(k){
  k.bg('#05030c');
  const u=k.t/4;
  k.cam({zoom:1+u*.12},()=>{k.actor('k',640,1810+0,4.4,{emotion:'deadpan',motion:'deadpan',shadow:false})});
  k.spot([[640,290,520]],{dark:.8});k.grade('tealOrange',.9);
  const d=(k.t*.22)%1;k.ellipse(792,180+d*260,9,15,'#bfe8ff',{alpha:.85*(1-d)});
  A.stopwatch(k,1100,240,92,1200,{label:'TARGET'});
  k.flare(180,240,{color:'#ff9a4a',alpha:.35+u*.3});k.letterbox(2.39);k.fade(0,.5);
}
// 4-9: chrome title.
function title(k){
  const t=k.t-4;
  place(k,'set.heist-sunburst',640,720,{colors:undefined});
  k.rect(0,0,1280,720,k.lin(0,0,0,720,'#2a0b33cc','#ff5a3acc','#2a0b33ee'));
  for(let i=0;i<9;i++)k.rect(0,390+i*i*4.2,1280,2+i,'#ffd23f55');
  k.layer({x:640,y:360,scale:1+t*.022},()=>{k.layer({x:-640,y:-360},()=>{
    A.chrome(k,'POWER',560,330,210,{u:clamp((t-.1)/.5)});
    A.chrome(k,'NAP',740,525,210,{u:clamp((t-.75)/.5)});
  })});
  if(t>1.7)k.text('THE TRUE STORY OF TWENTY MINUTES',640,605,{size:34,font:'Anton',weight:400,tracking:6,fill:'#fff',alpha:k.p(5.7,6.3)});
  k.flare(mix(-100,1400,clamp((t-1.5)/2.6)),240,{color:'#ffd9a0',alpha:.7});
  k.letterbox(2.39);
}
// 9-17: the problem, and the man with the whistle.
function bedroom(k){
  const wake=ease.back(clamp((k.t-9)/.3));
  k.cam({zoom:mix(1.35,1.05,wake)+k.p(9.4,12.6,'linear')*.06,x:600,y:380,rot:-4},()=>{
    place(k,'set.moonlit-bedsit',640,720,{scale:1.15});
    A.bed(k,640,520,800);
    k.actor('k',600,700,1.25,{emotion:'shy',motion:'concerned'});
    A.duvet(k,330,1060,545,{h:190});
    place(k,'prop.wall-clock',1040,200,{scale:1.7});
    for(let i=0;i<7;i++)k.layer({x:150+i*46+Math.sin(k.t+i*2)*20,y:(k.t*70+i*113)%620,rot:k.t*60+i*40},()=>k.ellipse(0,0,13,8,'#ffb7d0'));
  });
  k.grade('cold',.45);
}
function coach(k){
  const zoom=k.t<14.6?1:1.55;
  k.cam({zoom,x:640,y:k.t<14.6?360:265,rot:k.t<14.6?5:0},()=>{
    place(k,'set.moonlit-bedsit',640,720,{scale:1.3});
    k.actor('m',640,830,1.75,{emotion:'triumphant',motion:'present',from:12.6,shadow:false});
    const bob=Math.sin(k.t*5)*3;place(k,'creature.whistle',640,830+bob,{scale:1.75});
  });
  k.godrays(640,-60,{color:'#ffd9a0',alpha:.22});k.grade('golden',.35);
}
// 17-23: pillow reps.
function pillows(k){
  const rep=Math.abs(Math.sin((k.t-17)*Math.PI*1.07)),lift=ease.inOut(rep);
  const low=1-clamp((k.t-20.5)/.4);
  k.cam({zoom:1.04+(1-lift)*.03,shake:k.t<20.4?(1-lift)*4:0,y:360},()=>{
    place(k,'set.back-yard-washing-line',640,720,{scale:1.12});
    k.actor('m',1030,690,1.2,{emotion:'excited',motion:'argue',flip:true});
    place(k,'creature.whistle',1030,690,{scale:1.2});
    k.actor('k',500,710,1.3,{emotion:k.t<20.5?'exhausted':'warm',motion:k.t<20.5?'hands-up':'carry',from:17});
    const py=k.t<20.5?mix(225,165,lift):mix(165,500,ease.out(1-low));
    place(k,'prop.plump-pillow',500,py,{w:290,h:130,rot:k.t<20.5?Math.sin(k.t*9)*2:-6});
    A.feathers(k,500,py-40,{n:6,spread:330,seed:11});
  });
  k.grade('golden',.55);k.flare(1180,90,{color:'#ffb347',alpha:.6});
  A.dayCard(k,17,'DAY 1','PILLOW REPS');
  const reps=Math.min(3,Math.floor((k.t-17)*1.07)+1);
  k.text(`REP ${reps} OF 3`,1220,100,{size:44,font:'Anton',weight:400,fill:'#fff',align:'right',stroke:'#2a0b33',width:9});
}
// 23-30: sheep drills, split screen, then Gerald.
function sheepRun(k){
  place(k,'set.watercolour-meadow',640,720,{scale:1.1,scroll:k.t*40});
  place(k,'prop.picket-fence',930,610,{scale:1.7});
  for(let i=0;i<5;i++){const u=((k.t-23)*.55+i*.24)%1.2,x=mix(1420,460,u/1.2),j=Math.max(0,Math.sin(clamp((x-750)/360)*Math.PI));sheep(k,x,610-j*230,1.25,{flip:true,run:k.t*9+i,mood:'running',rot:j?(.5-clamp((x-750)/360))*-40:0})}
}
function sheepDrill(k){
  if(k.t<26.8){
    const slide=(1-ease.expoOut(clamp((k.t-23)/.4)))*640;
    k.split([
      {pts:[[0,0],[700,0],[560,720],[0,720]],draw:k=>{k.cam({x:640-slide,y:300,zoom:1.15},()=>{place(k,'set.back-yard-washing-line',660,720,{scale:1.25});k.actor('m',520,660,1.3,{emotion:'impatient',motion:'point',from:24});place(k,'creature.whistle',520,660,{scale:1.3})})}},
      {pts:[[700,0],[1280,0],[1280,720],[560,720]],draw:k=>k.cam({x:420-slide,y:360},()=>sheepRun(k))}
    ],{gap:14,color:'#ffd23f'});
    const n=1+Math.floor((k.t-23)*2.4);k.text(String(n),1160,190,{size:150,font:'Anton',weight:400,fill:'#fff',stroke:'#c2185b',width:14});
  }else{
    const z=1+k.p(26.8,30,'linear')*.14;
    k.cam({zoom:z,x:640,y:370},()=>{
      place(k,'set.watercolour-meadow',640,720,{scale:1.15});
      k.actor('k',560,760,1.55,{emotion:'warm',motion:'carry'});
      sheep(k,575,560,1.7,{blink:k.t>28.4&&k.t<28.7});
      for(let i=0;i<7;i++){const u=(k.t*.6+i/7)%1;k.text('♥',760+Math.sin(u*6+i)*40+i*14,460-u*270,{size:30+u*26,fill:'#ff5d8f',alpha:1-u,quiet:true})}
    });
    k.grade('dream',.7);k.bloom(.35,14);
  }
  A.dayCard(k,23,'DAY 9','SHEEP DRILLS');
}
// 30-36: noise tolerance.
const HITS=[30.5,31.6,32.5,33.45,34.3,34.8];
function noise(k){
  let sh=0;for(const h of HITS){const a=k.t-h;if(a>=0&&a<.5)sh=Math.max(sh,(1-a*2)*16)}
  const close=k.t>=33.4;
  k.cam({shake:sh,zoom:close?1.35:1,x:close?780:640,y:close?330:360,rot:close?-6:0},()=>{
    place(k,'set.moonlit-bedsit',640,720,{scale:1.35});
    sleeper(k,{masked:k.t<31,emotion:'nervous',dy:30});
    goose(k,1110,560,.85,{flip:true,pose:'honk',head:[0,Math.sin(k.t*19)*8]});
    if(!close)k.actor('m',150,720,1.15,{emotion:'excited',motion:'big-wave'});
  });
  HITS.forEach((h,i)=>{const a=k.t-h;if(a>=0&&a<.7){const x=[900,330,1010,520,1080,700][i],y=[170,230,140,180,200,130][i];k.text(['HONK!','CLANG!','HONK!!','HONK!','CLANG!','HONK!!!'][i],x,y,{size:60+i*9,font:'Anton',weight:400,fill:'#ffd23f',stroke:'#2a0b33',width:12,scale:ease.back(clamp(a/.2)),rot:i%2?8:-9,alpha:1-clamp((a-.5)*5)})}});
  k.grade('night',.35);
  A.dayCard(k,30,'DAY 17','NOISE TOLERANCE');
}
// 36-40: triple split peak of the montage.
function triple(k){
  const panel=(x0,x1,i,fn)=>({pts:[[x0+70,0],[x1+70,0],[x1-70,720],[x0-70,720]],draw:k=>{const u=ease.expoOut(clamp((k.t-36-i*.5)/.35));k.layer({y:(1-u)*(i%2?720:-720)},()=>fn(k))}});
  k.bg('#2a0b33');
  k.split([
    panel(-80,427,0,k=>{place(k,'set.glory-rays',213,720,{scale:1.3});k.actor('k',213,780,1.4,{emotion:'angry',motion:'hands-up'});place(k,'prop.plump-pillow',213,160+Math.abs(Math.sin(k.t*7))*40,{w:240,h:120})}),
    panel(427,853,1,k=>{place(k,'set.heist-sunburst',640,720,{scale:1.2});k.actor('k',640,760,1.4,{emotion:'triumphant',motion:'step'});for(let i=0;i<3;i++){const u=(k.t*.9+i/3)%1;sheep(k,mix(880,400,u),540-Math.sin(u*Math.PI)*400,.9,{flip:true,run:k.t*9,mood:'running'})}}),
    panel(853,1360,2,k=>{place(k,'set.hype-stripes',1067,720,{scale:1.2});k.actor('k',1010,760,1.4,{emotion:'deadpan',motion:'deadpan'});mask(k,1010,760,1.4);goose(k,1180,640,.9,{flip:true,pose:'honk'})})
  ],{gap:16,color:'#ffd23f'});
  k.grade('tealOrange',.4);
  if(k.t>38)A.chrome(k,'DAY 30: READY',640,600,120,{u:clamp((k.t-38)/.35)});
}
// 40-44: versus.
function versus(k){
  const u=ease.expoOut(clamp((k.t-40)/.4));
  k.bg('#000');
  const shake=k.t>40.35&&k.t<40.8?(40.8-k.t)*30:0;
  k.cam({shake},()=>k.split([
    {pts:[[0,0],[730,0],[550,720],[0,720]],draw:k=>k.layer({x:-(1-u)*760},()=>{place(k,'set.hype-stripes',320,720,{scale:1.2});k.rect(0,0,740,720,'#c2185b88');k.actor('k',310,1010,2.2,{emotion:'nervous',motion:'idle',shadow:false})})},
    {pts:[[730,0],[1280,0],[1280,720],[550,720]],draw:k=>k.layer({x:(1-u)*760},()=>{place(k,'set.hype-stripes',960,720,{scale:1.2});k.rect(540,0,740,720,'#1565c088');k.actor('c',960,1010,2.2,{emotion:'deadpan',motion:'arms-folded',shadow:false,flip:true});})}
  ],{gap:18,color:'#fff'}));
  if(u>=1){A.chrome(k,'VS',640,380,190,{u:clamp((k.t-40.4)/.3)});A.chrome(k,'KYLE',270,185,90,{u:clamp((k.t-40.6)/.3)});A.chrome(k,'THE CHAMP',990,185,90,{u:clamp((k.t-40.8)/.3)});A.zzz(k,1070,300,{s:.9})}
  k.letterbox(2.39);
}
// 44-49.2: the leap, stopped in mid air for the cameras.
const FREEZE=45.4,LAND=53;
function leapPose(k,u){ // u 0 = take-off, 1 = landed
  return {x:mix(430,930,u),y:mix(690,455,u)-Math.sin(u*Math.PI)*150,rot:-90*ease.inOut(clamp(u*1.15))};
}
function flyer(k,u){const p=leapPose(k,u);k.actor('k',p.x,p.y,1.25,{rot:p.rot,emotion:'triumphant',motion:'float-flail',from:44,shadow:false,feet:false})}
function arenaPlanes(k,u,{fz}={}){
  return [
    {z:2000,draw:k=>place(k,'set.technicolor-soundstage',640,1100,{scale:2.4})},
    {z:1500,draw:k=>{for(let i=0;i<9;i++){k.circle(-240+i*220,330+Math.sin(i*3)*30,34,'#1a1038');k.rr(-290+i*220,355+Math.sin(i*3)*30,100,190,40,'#1a1038')}}},
    {z:1250,draw:k=>k.actor('m',140,720,1.15,{emotion:'excited',motion:'surprised',from:44})},
    {z:1020,draw:k=>{A.bed(k,660,495,780);place(k,'prop.plump-pillow',450,520,{w:250,h:120})}},
    {z:1000,draw:k=>flyer(k,u)},
    {z:860,draw:k=>A.feathers(k,700,300,{n:12,spread:420,seed:9,t:fz??k.t})},
    {z:560,draw:k=>A.feathers(k,640,360,{n:7,spread:600,seed:21,t:fz??k.t})}
  ];
}
function leap(k){
  if(k.t<FREEZE){
    const u=clamp((k.t-44.8)/1.2);
    k.stage3d({x:640,y:360},arenaPlanes(k,u));
    k.letterbox(2.39);
    k.text('SLOW MOTION',60,160,{size:26,font:'Anton',weight:400,tracking:8,fill:'#fff',align:'left'});
  }else{
    const q=ease.inOut(clamp((k.t-FREEZE)/3.6)),u=(FREEZE-44.8)/1.2;
    const p=leapPose(k,u),a=p.rot*Math.PI/180,mx=p.x+Math.sin(a)*220,my=p.y-Math.cos(a)*220;
    const push=Math.sin(q*Math.PI),cam={x:mix(640,mx,.4+.6*push)+Math.sin((q-.5)*Math.PI)*120,y:mix(360,my,.4+.6*push),z:push*190,roll:mix(-6,6,q),focus:1000,aperture:22};
    k.atTime(FREEZE,k=>k.stage3d(cam,arenaPlanes(k,u,{fz:FREEZE})));
    const s=1000/(1000-cam.z),r=cam.roll*Math.PI/180;
    const proj=(x,y)=>{const dx=(x-cam.x)*s,dy=(y-cam.y)*s;return [640+dx*Math.cos(r)-dy*Math.sin(r),360+dx*Math.sin(r)+dy*Math.cos(r)]};
    const body=d=>proj(p.x+Math.sin(a)*d,p.y-Math.cos(a)*d);
    const note=(at,pt,tx,ty,text)=>{const v=k.p(at,at+.3,'expoOut');if(v<=0)return;const w=k.measure(text,{size:28,font:'Anton',weight:400})+30;k.line([pt,[mix(pt[0],tx,v),mix(pt[1],ty,v)]],'#ffd23f',3);k.circle(pt[0],pt[1],8,null,{stroke:'#ffd23f',width:4});if(v>.8){k.rect(tx-w/2,ty-26,w,44,'#1a1038ee',{stroke:'#ffd23f',width:2});k.text(text,tx,ty+7,{size:28,font:'Anton',weight:400,fill:'#fff'})}};
    note(45.8,body(340),230,170,'CHIN: LOOSE');
    note(46.7,body(190),900,160,'WORRIES: NONE');
    note(47.6,body(15),1030,540,'SOCKS: ONE');
    k.letterbox(2.39);
  }
  k.grade('tealOrange',.25);
}
function dolly(k){ // Matthew, moved. Vertigo.
  const u=k.p(49.2,52.2,'inOut');
  k.stage3d({...k.vertigo(u,{from:1000,to:470}),y:300},[
    {z:1900,draw:k=>place(k,'set.village-hall-seating',640,1150,{scale:3.2})},
    {z:1000,draw:k=>{k.actor('m',640,900,1.9,{emotion:'warm',motion:'idle',shadow:false});place(k,'creature.whistle',640,900,{scale:1.9})}}
  ]);
  const d=clamp((k.t-50.5)/1.5);k.ellipse(590,265+d*120,7,13,'#bfe8ff',{alpha:d?.9:0});
  k.grade('golden',.6);k.letterbox(2.39);
}
function land(k){
  const hit=k.t-52.2;
  k.cam({shake:hit<.5?(0.5-hit)*30:0,zoom:1.05},()=>{place(k,'set.moonlit-bedsit',640,720,{scale:1.35});sleeper(k,{})});
  A.feathers(k,560,400-hit*80,{n:24,spread:150+ease.expoOut(clamp(hit/.8))*520,seed:5});
  A.stopwatch(k,1110,225,100,Math.max(0,hit-.3),{});
  k.letterbox(2.39);
}
// 53-59.8: inside the nap.
function dream(k){
  const t=k.t-53;
  const world=k=>{place(k,'set.quilted-night-sky',640,720,{scale:1.2});for(let i=0;i<7;i++){const a=k.t*.5+i*TAU/7;sheep(k,640+Math.cos(a)*(260+i*12),390+Math.sin(a)*230,.9,{rot:Math.sin(k.t+i)*25,run:k.t*3+i,mood:'running'})}goose(k,640,470,.45,{pose:'walk'})};
  if(k.t<55.2){
    k.kaleido(world,{n:8,spin:t*.35,zoom:1.05+t*.08});k.bloom(.4,14);
  }else{
    k.cam({rot:Math.sin(k.t*.8)*5,zoom:1.08},()=>{
      world(k);
      k.actor('k',420,700+Math.sin(k.t*1.7)*14,1.2,{emotion:k.t<58?'shy':'deadpan',motion:k.t<58?'nervous':'deadpan',shadow:false});
      const lean=ease.back(clamp((k.t-55.2)/.5)),go=ease.in(clamp((k.t-58.9)/.6));
      const mx=mix(1500,900,lean)+go*600;
      k.actor('m',mx,720,1.3,{emotion:'suspicious',motion:'lean-mic',flip:true,shadow:false,rot:-8});
      k.circle(mx-150,400+Math.sin(k.t*3)*8,70,'#12122acc',{stroke:'#ffd23f',width:5});k.text('+5',mx-150,422+Math.sin(k.t*3)*8,{size:64,font:'Anton',weight:400,fill:'#ffd23f'});
    });
    k.grade('dream',.6);
  }
  const secs=k.keys([[53,4],[55.4,840],[59.8,1196]],'linear');
  A.stopwatch(k,1140,140,88,secs,{});
  k.wipe(53,{type:'circle',color:'#1a1038',dur:.5});
}
// 59.8-62: the last second, then perfection.
function lastSecond(k){
  const ring=k.t>=60.9,u=ring?clamp((k.t-60.9)/.25):0;
  k.bg('#07051a');
  k.cam({zoom:1+k.p(59.8,60.9,'in')*.25,shake:ring?(1-u*.6)*7:0},()=>A.stopwatch(k,640,310,200,ring?1200:1199,{label:'TWENTY MINUTES',hot:ring}));
  if(ring){k.burst(640,310,60.9,{color:'#ffd23f',count:22,r0:260,r1:620,width:16,dur:.8});A.chrome(k,'PERFECT',640,665,150,{u})}
  k.letterbox(mix(2.39,1.78,u));
}
function triumph(k){
  if(k.t<64.5){
    const u=ease.back(clamp((k.t-62)/.45));
    k.cam({zoom:mix(1.5,1,u)+k.p(62.4,64.5,'linear')*.05,y:360},()=>{
      place(k,'set.glory-rays',640,720,{scale:1.2});
      k.actor('k',500,720,1.35,{emotion:'excited',motion:'celebrate',from:62});
      A.trophy(k,880,640,1.35,{plate:'BEST NAP'});
      k.actor('c',1150,700,1,{emotion:'shy',motion:'concerned',flip:true});
    });
    k.confetti(62,{x:640,y:260,count:140,power:850});
  }else{
    const close=k.t>=66.7;
    k.cam({zoom:close?1.7:1.05,x:close?460:640,y:close?250:350,rot:close?-4:0},()=>{
      place(k,'set.glory-rays',640,720,{scale:1.2});
      k.actor('k',450,720,1.35,{emotion:close?'nervous':'triumphant',motion:close?'surprised':'idle',from:close?66.7:0});
      k.actor('m',860,720,1.35,{emotion:'deadpan',motion:'arms-folded',flip:true});place(k,'creature.whistle',860,720,{scale:1.35});
    });
    if(close)k.grade('cold',.6);
  }
}
// 69-76: the real opponent.
function night(k){
  if(k.t<74.4){
    const reply=k.t>=72.4;
    if(!reply){
      k.cam({zoom:1.05+k.p(69,72.4,'linear')*.2,x:580,y:380},()=>{place(k,'set.moonlit-bedsit',640,720,{scale:1.35});sleeper(k,{masked:false,emotion:'excited',color:'#3d5a99'})});
    }else{
      k.cam({zoom:1.05,x:640,y:380},()=>{place(k,'set.moonlit-bedsit',800,720,{scale:1.4});sleeper(k,{masked:true,id:'m',color:'#7a3550'});place(k,'creature.whistle',930,455,{scale:1.25,rot:-90})});
      A.zzz(k,470,330,{s:.8});
    }
    k.grade('night',.6);
    k.rect(64,110,250,58,'#000a');k.text('3:14 AM',189,152,{size:40,font:'DejaVu Sans Mono',fill:'#8dffb0'});
  }else{
    k.bg('#2a0b33');
    for(let i=0;i<9;i++)k.rect(0,430+i*i*3.6,1280,2+i,'#ffd23f44');
    A.chrome(k,'POWER NAP II',640,300,150,{u:clamp((k.t-74.4)/.4)});
    A.chrome(k,'BEDTIME',640,490,170,{u:clamp((k.t-74.85)/.4),face:['#e8f4ff','#6fb6ff','#24307a','#5f8bff']});
  }
  k.letterbox(2.39);
}

const shots=[[0,coldOpen],[4,title],[9,bedroom],[12.6,coach],[17,pillows],[23,sheepDrill],[30,noise],[36,triple],[40,versus],[44,leap],[49.2,dolly],[52.2,land],[53,dream],[59.8,lastSecond],[62,triumph],[69,night]];

export default defineFilm({
  id:'power-nap',title:'POWER NAP',tagline:'Twenty minutes. No more. No less.',seconds:77,cast,lines,
  draw(k){
    k.captionStyle={accent:'#ffd23f',bg:'#1a1038dd'};
    let shot=shots[0][1];for(const [at,fn] of shots)if(k.t>=at)shot=fn;
    const whips={17:[coach,pillows],23:[pillows,sheepDrill],30:[sheepDrill,noise]};
    const w=Object.keys(whips).map(Number).find(at=>Math.abs(k.t-at)<.18);
    if(w)k.whip(w,...whips[w]);else shot(k);
    k.grain(.09);
    k.wipe(9,{type:'bars',colors:['#ffd23f','#c2185b'],dur:.5});
    k.wipe(62,{type:'flash',color:'#fff8d0',dur:.4});
    k.wipe(69,{type:'iris',color:'#000',dur:1});
    k.fade(76.5,77,{out:true});
  },
  sound(s){
    // Opening: held breath, then the theme.
    s.music(asset('music.inspirational-rise').tune,{from:0,to:9,gain:.5,fadeIn:.3});
    s.q('impact_boom',4.1,{gain:.6});s.q('impact_boom',4.75,{gain:.6});s.q('commercial_sparkle',5.7,{gain:.4});
    s.q('crowd_groan',9.1,{gain:.2});s.bed('wind_breeze',9,17,.09);
    s.music({bpm:70,chords:'Am F',parts:[{voice:'pad',pattern:'x...............',octave:3}]},{from:9.2,to:12.6,gain:.35});
    s.q('commercial_sparkle',12.6,{gain:.3});
    // Training theme, original.
    const train={bpm:132,chords:'Am F C G',drums:{kick:'x...x...x...x...',snare:'....X.......X...',hat:'x.x.x.x.x.x.x.xx'},
      parts:[{voice:'bass',mode:'root',octave:2,pattern:'x.xxx.xxx.xxx.xx'},{voice:'saw',pattern:'x..x..x.x..x..x.',octave:4,gain:.35}],
      melody:[{voice:'brass',notes:'A4:3 C5:3 E5:10 F5:3 E5:3 C5:10 G4:3 C5:3 E5:6 G5:4 D5:4 E5:4 G5:8',loop:true,gain:.55}]};
    s.music(train,{from:14.6,to:30.6,gain:.5});
    s.music(train,{from:35.9,to:40,gain:.6});
    for(const t of [17,23,30,36,36.5,37]){s.q('impact_thud',t,{gain:.5})}
    for(let i=0;i<6;i++)s.q('fabric_rustle',17.1+i*.935,{gain:.35});
    for(const t of [23.6,24.4,25.2,26])s.q('impact_thud',t,{gain:.15,rate:1.6});
    s.q('crowd_oooh',27.2,{gain:.25});
    HITS.forEach((h,i)=>{s.q(i%3===1?'impact_metal_clang':'impact_boom',h,{gain:i%3===1?.35:.15});asset('sound.monster-honk').cue(s,h,{gain:.25})});
    s.q('crowd_cheer',38,{gain:.35});
    s.q('impact_boom',40.35,{gain:.6});
    s.music({bpm:96,chords:'Em C',drums:{boom:'x.......x.......'},parts:[{voice:'strings',pattern:'x...............',octave:3}],melody:[{voice:'brass',notes:'E3:8 G3:8 C4:16'}]},{from:40.3,to:44,gain:.45});
    s.music({bpm:72,chords:'C G Am F',parts:[{voice:'choir',pattern:'x...............',octave:4},{voice:'strings',pattern:'x.......x.......',octave:3}]},{from:44,to:52.2,gain:.55,fadeIn:.6});
    s.bed('wind_breeze',44,52.2,.07);s.q('commercial_sparkle',45.4,{gain:.4,rate:.6});
    for(const t of [45.8,46.7,47.6])s.q('camera_click',t,{gain:.5});
    s.q('impact_thud',52.2,{gain:.7,rate:.7});s.q('fabric_rustle',52.3,{gain:.6});
    s.music(asset('music.bell-lullaby').tune,{from:52.8,to:58.2,gain:.55});
    s.q('commercial_sparkle',55.3,{gain:.25});
    for(let t=59.8;t<60.8;t+=.33)s.q('light_switch',t,{gain:.5});
    s.q('oven_timer_beep',60.9,{gain:.7});s.q('crowd_cheer',61.1,{gain:.5});
    s.music(asset('music.epic-triumph').tune,{from:61,to:64.5,gain:.5,fadeOut:.1});
    s.q('crowd_applause_large',62,{gain:.35,to:64.6});
    s.bed('amb_arena_crowd',64.4,69,.1);s.q('impact_thud',66.7,{gain:.45,rate:.6});
    s.bed('wind_breeze',69,74.4,.12);
    s.music({bpm:90,chords:'Am',melody:[{voice:'pluck',notes:'A4:8 -:8 E4:8 -:8'}]},{from:69.4,to:72.8,gain:.35});
    s.music(train,{from:74.4,to:76.2,gain:.55});
    s.music({bpm:120,chords:'Am',melody:[{voice:'brass',notes:'A3+C4+E4+A4:4'}]},{from:76.2,to:77,gain:.6});
    s.q('impact_boom',74.4,{gain:.5});s.q('impact_boom',74.85,{gain:.5});
  }
});
