import {defineFilm,clamp,mix,rnd,TAU} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import {INK,CREAM,ROSE,GOLD,MINT,BLUE,type,strip,speed,impact,drift,aura,animeEyes,marks,
  table,paddle,ball,gym,scoreboard,logo,sweet,wedge,rallyPoint} from './ping-pong-heart-art.mjs';

const cast={
  m:asset('character.matthew-hoodie'),k:asset('character.kyle-hoodie'),
  g:{...asset('character.grandad'),name:'Arthur'},p:{...asset('character.mrs-petrakis'),name:'Evelyn'},
};
const colors={m:ROSE,k:BLUE,g:GOLD,p:MINT};
const shades={m:'#92235d',k:'#3c3faa',g:'#a85139',p:'#226389'};
const left=[[-8,-10],[753,-10],[523,735],[-8,735]];
const right=[[753,-10],[1290,-10],[1290,735],[523,735]];
const progress=(k,a,b)=>k.p(a,b,'linear');

function portrait(k,id,x,y,s,{motion='idle',emotion='confident',brow='firm',mark,from=0}={}){
  k.actor(id,x,y+343*s,s,{motion,emotion,shadow:false,amplitude:.18,from});
  animeEyes(k,x,y-11*s,s*.45,colors[id],{gap:89,brow});
  if(mark==='blush'){
    marks(k,x-35*s,y+17*s,s*.45,mark);marks(k,x+35*s,y+17*s,s*.45,mark);
  }else if(mark)marks(k,x+74*s,y-41*s,s*.7,mark);
}

function panel(k,id,x,y,s,{mark,motion,emotion,brow,dir=1}={}){
  speed(k,{bg:shades[id],line:colors[id],x,y,seed:id.charCodeAt(0)});
  aura(k,x,y+95,186,285,colors[id],INK,{seed:id.charCodeAt(0)});
  portrait(k,id,x,y,s,{mark,motion,emotion,brow});
  for(let i=0;i<5;i++)marks(k,x+dir*(126+i%2*63),y-140+i*46,.45+.21*k.wave(.9,i*.21),'spark');
}

function duel(k,a,b,{names=false,y=298,s=2.1,markA,markB='anger'}={}){
  k.split([
    {pts:left,draw:()=>panel(k,a,340,y,s,{mark:markA,dir:-1})},
    {pts:right,draw:()=>panel(k,b,940,y,s,{mark:markB})},
  ],{color:INK,gap:16});
  k.line([[741,-10],[514,735]],CREAM,3);
  if(names){
    strip(k,cast[a].name.toUpperCase(),329,496,264,colors[a],{size:32});
    strip(k,cast[b].name.toUpperCase(),940,496,264,colors[b],{size:32});
  }
}

function inHand(k,x,y,s,rot,color,options){
  k.layer({x,y,scale:s,rot},()=>paddle(k,0,-62,1,0,color,options));
}

function pose(k,id,x,y,s,{rot=0,motion='hold-low',flip=false,from=0,pad=true,feet=true,shadow=true}={}){
  k.layer({x,y,scale:s,rot},()=>{
    if(pad)inHand(k,flip?-74:74,-209,.59,flip?-56:56,colors[id]);
    k.actor(id,0,0,1,{motion,flip,from,shadow,feet,amplitude:.6});
  });
}

function arena(k,{sunset=false,score=[20,20],zoom=1,showCast=true}={}){
  k.cam({zoom},()=>{
    gym(k,{sunset});
    for(const [id,x,y,s,flip] of [['m',200,605,.93,false],['k',308,495,.78,false],
      ['p',975,495,.78,true],['g',1083,605,.94,true]]){
      if(showCast)pose(k,id,x,y,s,{flip});
    }
    table(k,640,505,.96);
  });
  scoreboard(k,640,57,...score,.90);
}

function hook(k){
  if(k.on(1,1+2/24))return impact(k,643,325,{ink:GOLD});
  if(k.t<1){
    gym(k);k.rect(0,0,1280,720,'#271447',{alpha:.45});
    k.circle(644,325,163,'#19223f',{stroke:'#eac4ff',width:4});
    ball(k,643,325,81+15*k.t);
    for(let i=0;i<6;i++)marks(k,644+Math.cos(i/6*TAU)*146,325+Math.sin(i/6*TAU)*146,.48,'spark');
    return;
  }
  if(k.t<1.67){
    speed(k,{bg:'#3d277e',line:'#f670f9',parallel:true});
    ball(k,k.tween(1.08,1.67,271,1055,'linear'),k.tween(1.08,1.67,410,217),43,{angle:-16,tail:620,fill:GOLD});
    return;
  }
  duel(k,'m','k',{y:312,s:2.12,markA:'sweat',markB:'sweat'});
}

const OP_START=3, BEAT=60/148;
const lyrics=[
  'Draw a line across the floor',
  'Leave my shadow at the door',
  'Let the little white sun rise',
  'Put a spark behind my eyes',
  'If I miss, send it back to me',
  'There is more than a score to see',
  'Hear the bounce, feel the start',
  'One more point, ping pong heart',
];

function karaoke(k){
  const beat=(k.t-OP_START)/BEAT;
  const i=Math.floor((beat-2)/7);
  if(i<0||i>=lyrics.length)return;
  const u=clamp((beat-2-i*7)/7),str=lyrics[i],s={size:32,weight:800,font:'DejaVu Sans'};
  const w=k.measure(str,s);
  k.poly([[219,625],[1080,625],[1061,700],[199,700]],INK,{stroke:CREAM,width:4});
  k.circle(243,655,9,GOLD);
  k.line([[245,683],[1027,683]],'#65537d',4);
  k.line([[245,683],[mix(245,1027,u),683]],GOLD,4);
  k.circle(mix(245,1027,u),683,5,CREAM);
  k.text(str,640,664,{...s,fill:CREAM,stroke:INK,width:6});
  k.layer({clip:[640-w/2-2,627,w*u+2,49]},()=>k.text(str,640,664,{...s,fill:GOLD,quiet:true}));
}

function opening(k){
  const cut=n=>OP_START+n*BEAT;
  if(k.t<cut(10)){
    speed(k,{bg:'#953ea2',line:'#ffc0da',x:662,y:296});
    k.rays(660,290,ROSE,{count:16,alpha:.52,speed:.016});
    logo(k,640,327,k.tween(3,3.52,.72,1.2,'back'));
    drift(k,{seed:37});
  }else if(k.t<cut(22)){
    duel(k,'m','k',{names:true,markA:'spark',markB:'blush',s:k.tween(cut(10),cut(22),1.85,2.13,'linear')});
    drift(k,{count:15});
  }else if(k.t<cut(34)){
    duel(k,'g','p',{names:true,markA:'anger',markB:'spark',s:k.tween(cut(22),cut(34),1.85,2.13,'linear')});
    drift(k,{count:15,seed:100});
  }else if(k.t<cut(46)){
    const u=progress(k,cut(34),cut(46));
    speed(k,{bg:'#2c2184',line:'#8b89ff',parallel:true,dir:-1});
    aura(k,640,339,430,204,ROSE,'#4e297d');
    k.layer({x:640,y:305,rot:mix(-22,13,u),scale:mix(.78,1.05,u)},()=>{
      paddle(k,-135,25,2,62,ROSE);paddle(k,143,25,2,-62,MINT);
    });
    ball(k,mix(203,1035,u),433-Math.sin(u*Math.PI)*303,26,{angle:mix(-34,28,u),tail:260,fill:GOLD});
    drift(k,{hot:true,count:18});
  }else{
    speed(k,{bg:'#294495',line:MINT,x:641,y:279});
    k.rays(640,290,'#5c76e0',{count:18,alpha:.6,speed:-.013});
    logo(k,640,285,k.tween(cut(46),27.5,.94,1.04,'linear'));
    strip(k,'EPISODE 1: THE SILVER SERVE OF DESTINY',640,535,824,GOLD,{size:32});
    drift(k,{seed:67,count:15});
  }
  karaoke(k);
}

function finalIntroductions(k){
  if(k.t<32){
    arena(k,{zoom:k.tween(27.5,32,1,1.045,'linear')});
    strip(k,'MALLOWBANK COMMUNITY CENTRE',640,164,552,CREAM);
    strip(k,'DOUBLES FINAL / SUDDEN DEATH AT 20 ALL',640,218,586,GOLD,{size:23});
  }else if(k.t<37){
    duel(k,'m','g',{names:true,y:307,s:k.tween(32,37,2.01,2.25,'linear'),markA:'sweat'});
  }else{
    duel(k,'k','p',{names:true,y:307,s:k.tween(37,42,2.01,2.25,'linear'),markA:'blush'});
  }
}

function eyeInsert(k,id,{from,to,at=0}){
  const z=k.tween(from,to,2.95,3.6,'linear');
  k.bg(shades[id]);
  speed(k,{bg:shades[id],line:colors[id],parallel:true,dir:id==='m'?1:-1});
  k.poly([[0,440],[1280,384],[1280,165],[0,224]],'#ffcaad',{stroke:INK,width:12});
  k.poly([[0,410],[1280,355],[1280,401],[0,450]],'#db807f');
  animeEyes(k,690,320,z,colors[id],{single:true});
  if(at)ball(k,666,322,16,{angle:-12,tail:70,fill:GOLD});
  for(let i=0;i<4;i++)marks(k,485+i*115,188+(i%2)*188,.55+k.wave(.6,i*.23)*.18,'spark');
}

function toss(k){
  if(k.t<46){
    const u=progress(k,42,46);
    speed(k,{bg:'#482a89',line:BLUE,x:790,y:337});
    portrait(k,'m',413,306,2.21,{mark:'sweat',motion:'think'});
    paddle(k,810,512,1.57,-28,ROSE);
    k.line([[880,632],[960,576],[993,502],[971,436]],CREAM,4,{dash:[9,14]});
    ball(k,mix(894,970,u),mix(512,282,u),mix(19,35,u));
  }else eyeInsert(k,'m',{from:46,to:50,at:1});
}

function memory(k){
  const u=progress(k,50,62),wobble=k.t<57.4?Math.sin((k.t-50)*4)*1.9:0;
  k.cam({zoom:mix(1,1.06,u)},()=>{
    place(k,'set.watercolour-meadow',640,742,{scale:1.08});
    k.rect(-100,-100,1480,920,'#f6adc3',{alpha:.24});
    k.poly([[-120,470],[1390,473],[1390,800],[-120,800]],'#ffc4a1',{stroke:'#a76088',width:5});
    k.poly([[0,569],[1280,504],[1280,557],[0,649]],'#ec97a2');
    if(k.t<54.5){
      pose(k,'m',330,552,.58);
      pose(k,'k',946,548,.56,{flip:true});
      table(k,640,483,.88,{wobble});
      ball(k,mix(447,815,k.wave(.28)*.5+.5),380-Math.abs(k.wave(.55))*55,14);
    }else if(k.t<58.7){
      table(k,676,316,1.95,{net:false,wobble});
      wedge(k,k.tween(55.2,57.4,116,235,'inOut'),563,1.15);
      if(k.t<57.4)k.line([[98,579],[182,579]],CREAM,4,{dash:[7,10]});
      k.burst(235,572,57.4,{color:CREAM,count:8,r0:12,r1:50,dur:.7});
    }else{
      portrait(k,'k',853,279,2.05,{mark:'spark',motion:'warm',emotion:'warm',brow:'shock'});
      table(k,540,544,.81,{wobble});
      ball(k,395,369,24);paddle(k,277,406,1.10,54,MINT);
    }
    drift(k,{count:30,seed:413});
  });
  strip(k,'MALLOWBANK / FIFTEEN YEARS EARLIER',640,82,610,CREAM,{size:24});
}

function rivals(k){
  if(k.t<66){
    panel(k,'g',610,285,2.36,{mark:'anger',motion:'arms-folded'});
    strip(k,'ARTHUR / THE CARDIGAN WALL',640,512,646,GOLD,{size:30});
  }else if(k.t<70){
    panel(k,'p',668,288,2.36,{mark:'spark',motion:'arms-folded'});
    strip(k,'EVELYN / THE VELVET CUT',640,512,601,MINT,{size:30});
  }else{
    duel(k,'g','p',{y:293,s:k.tween(70,74,1.95,2.17,'linear'),markA:'anger',markB:'spark'});
    strip(k,'TWIN AURA: NO UNFORCED ERRORS',640,526,662,CREAM,{size:27});
  }
  drift(k,{hot:true,count:16,seed:14});
}

const SERVE_HIT=75;
function serve(k){
  if(k.on(SERVE_HIT,SERVE_HIT+3/24))return impact(k,726,302,{bg:'#32184e',ink:GOLD});
  if(k.t<SERVE_HIT){
    speed(k,{bg:'#493499',line:'#ff83b8',parallel:true,x:720,y:317});
    portrait(k,'m',390,309,2.19,{motion:'concerned'});
    paddle(k,k.tween(74,75,650,741,'in'),k.tween(74,75,485,331,'in'),1.43,k.tween(74,75,96,49,'in'),ROSE);
    ball(k,726,k.tween(74,75,213,302,'linear'),24);
  }else if(k.t<78.3){
    const u=progress(k,SERVE_HIT+3/24,78.3);
    speed(k,{bg:'#631b80',line:ROSE,parallel:true});
    aura(k,658,340,390,192,ROSE,'#7d337b');
    ball(k,mix(377,1130,u),mix(434,278,u),mix(37,57,u),{angle:-15,tail:595,fill:GOLD});
    drift(k,{hot:true,seed:23});
    strip(k,'THE SILVER SERVE',640,543,478,GOLD,{size:34});
  }else{
    const u=progress(k,78.3,82);
    gym(k);
    table(k,666,527,1.32);
    pose(k,'g',1080,582,1.12,{flip:true});
    ball(k,mix(351,853,u),mix(428,350,u)-Math.sin(u*Math.PI)*49,26,{angle:-8,tail:400,fill:GOLD});
    k.burst(400,433,79.04,{color:CREAM,r0:14,r1:115});
    k.line([[319,459],[567,319],[857,349]],CREAM,4,{dash:[15,17],alpha:.69});
  }
}

function eyecatch(k){
  const lift=10*k.wave(.64);
  place(k,'set.breakfast-sunburst-table',640,720,{table:false});
  k.rays(640,330,GOLD,{count:20,speed:.018,alpha:.61});
  aura(k,640,375,492,250,ROSE,'#a73b82');
  const t=k.t;
  k.atTime(82.86+Math.sin((t-82)*3)*.16,()=>{
    pose(k,'m',276,551+lift,1.09,{motion:'celebrate',rot:-11,from:82,pad:false,feet:false,shadow:false});
    pose(k,'k',1008,551-lift,1.09,{motion:'triumphant',rot:11,from:82,pad:false,feet:false,shadow:false});
  });
  logo(k,640,337,k.tween(82,82.57,.67,1.03,'back'));
  strip(k,'RizzTV ANIME HOUR',640,595,389,CREAM,{size:26});
  for(let i=0;i<12;i++){
    const a=i/12*TAU;marks(k,640+Math.cos(a)*515,343+Math.sin(a)*224,.74+k.wave(.8,i/11)*.26,'spark');
  }
}

const RALLY_START=87;
const rally=[
  [0,850,356,1060],[2.2,1048,340,1000,22],[4.8,511,414,1068,24],[8,248,320,970,47],
  [11,697,389,845,93],[14,1056,267,902,47],[17,724,404,1200,114],[21,351,300,1076,61],
  [24,743,420,756,112],[28,1050,286,861,67],[32,362,401,1050,102],[36,314,308,810,35],
  [37.8,1048,244,901,81],[39.65,728,339,850,29],[40,675,342,905,9],
];
const strikes=[89.2,95,101,108,115,123,124.8];
const callouts=[
  [87,91.3,'VELVET RETURN',MINT],[91.3,96.5,'THE FLOOR IS OUT OF TIME',CREAM],
  [97,101.5,'ONE STEP / ONE HEARTBEAT',ROSE],[103.5,108,'ARTHUR: CARDIGAN WALL',GOLD],
  [109.3,114.5,'THE GYM-WIDE RALLY',MINT],[118,123.5,'MATTHEW: LAST LIGHT',ROSE],
];

function overhead(k){
  speed(k,{bg:'#974b7b',line:'#f2a4ab',x:640,y:340,parallel:true,dir:-1});
  k.cam({rot:k.tween(91.3,96.5,-8,7,'linear'),zoom:.93},()=>{
    k.poly([[102,98],[1179,98],[1179,620],[102,620]],'#eea98e',{stroke:INK,width:10});
    for(let i=0;i<9;i++)k.line([[103,104+i*58],[1178,104+i*58]],'#c97d80',3);
    k.rect(151,123,978,472,null,{stroke:CREAM,width:5});
    table(k,640,360,1.02,{top:true});
    const [x,y]=rallyPoint(rally,k.t-RALLY_START);
    for(const [px,py,c] of [[260,197,ROSE],[272,516,BLUE],[1037,200,GOLD],[1021,512,MINT]]){
      k.circle(px,py,32,INK);k.circle(px,py-7,21,c,{stroke:CREAM,width:4});
      paddle(k,px+(px<640?58:-58),py,.57,px<640?53:-53,c);
    }
    k.line([[1050,208],[779,449],[304,282]],CREAM,4,{dash:[12,17],alpha:.78});
    ball(k,x,y,18,{angle:155,tail:241,fill:MINT});
  });
}

function bulletTime(k){
  const at=k.t-RALLY_START,u=progress(k,87,127);
  const [x,y,z]=rallyPoint(rally,at),[px,py]=rallyPoint(rally,at-.15);
  const theta=Math.atan2(y-py,x-px)*180/Math.PI;
  const hit=strikes.find(t=>k.on(t,t+2/24));
  if(hit!==undefined)return impact(k,x,y,{bg:'#17204a',ink:hit<108?MINT:GOLD});
  if(k.on(91.3,96.5))overhead(k);
  else if(k.on(101.5,103.5))eyeInsert(k,'g',{from:101.5,to:103.5,at:1});
  else if(k.on(115,118))eyeInsert(k,'m',{from:115,to:118,at:1});
  else{
    const t=k.t, direction=x>=px?1:-1, superRally=k.on(109.3,114.5);
    const cx=640+Math.sin(u*TAU*1.06)*68+(x-640)*.15;
    const cy=344+Math.sin(u*TAU*1.3)*28;
    speed(k,{bg:'#212f79',line:BLUE,x:640,y:360});
    const lens=superRally?k.tween(109.3,112.1,832,910,'inOut'):884;
    k.stage3d({x:cx,y:cy,z:26+65*Math.sin(u*Math.PI),lens,roll:-3+Math.sin(u*TAU)*9},[
      {z:1640,draw:()=>{
        gym(k);
        k.rect(-1000,-800,3280,2100,superRally?'#1e165b':'#5140a2',{alpha:superRally?.70:.27});
        if(superRally)k.poly([[-340,430],[540,38],[1630,219],[1320,319],[558,139],[-120,520]],'#4943ac',{alpha:.56});
      }},
      {z:1380,draw:()=>k.atTime(91.12,()=>{
        pose(k,'k',362,453,1.09,{rot:-18,motion:'float-flail',from:90.7,pad:false,feet:false,shadow:false});
        pose(k,'p',963,483,1.10,{rot:13,motion:'float',flip:true,from:90.6,pad:false,feet:false,shadow:false});
      })},
      {z:1060,draw:()=>table(k,640,544,1.04)},
      {z:960,draw:()=>k.atTime(t<108?96.61:108.24,()=>{
        pose(k,'m',258,549,1.15,{rot:t<108?-15:-30,motion:t<108?'float':'float-flail',
          from:t<108?95.96:107.8,pad:false,feet:false,shadow:false});
        pose(k,'g',1015,521,1.05,{rot:17,motion:'float-flail',from:t<108?96.2:107.6,
          flip:true,pad:false,feet:false,shadow:false});
      })},
      {z:899,draw:()=>{
        paddle(k,343+8*Math.sin(at*.45),391,.91,-48+at*3,ROSE);
        paddle(k,914-17*Math.sin(at*.4),328,.81,64-at*2.5,GOLD);
        paddle(k,485,235,.66,112+at*2,BLUE);paddle(k,798,223,.64,-105-at*2,MINT);
      }},
      ...Array.from({length:superRally?19:8},(_,i)=>{
        const [qx,qy,qz]=rallyPoint(rally,at-(i+1)*(superRally?.23:.18));
        const color=direction>0?GOLD:MINT;
        return {z:qz+10,draw:()=>{
          if(superRally){
            const r=23+i*3.5;
            k.ellipse(qx,qy,r,r*.64,null,{stroke:i%2?CREAM:color,width:4,alpha:.83-i*.036});
          }else k.circle(qx,qy,Math.max(3,13-i),color,{alpha:.39-i*.036});
        }};
      }),
      {z,draw:()=>ball(k,x,y,superRally?32:24,{angle:theta,tail:superRally?403:248,fill:direction>0?GOLD:MINT})},
      {z:650,draw:()=>{
        for(let i=0;i<16;i++){
          const dx=(rnd(i,3)*2160+at*79)%2160-480,dy=(rnd(i,8)*1000+at*37)%1000-130;
          k.line([[dx,dy],[dx+direction*(21+i*4),dy-12]],i%3?CREAM:GOLD,3,{alpha:.48});
        }
      }},
    ]);
    k.layer({alpha:.29},()=>{
      for(let i=0;i<22;i++){
        const a=i/22*TAU, inner=430+80*rnd(i,23)+30*k.wave(.8,i/7);
        k.poly([[640+Math.cos(a)*inner,350+Math.sin(a)*inner*.55],
          [640+Math.cos(a-.018)*930,350+Math.sin(a-.018)*620],
          [640+Math.cos(a+.004)*930,350+Math.sin(a+.004)*620]],i%3?CREAM:MINT);
      }
    });
  }
  drift(k,{hot:true,count:15,seed:54});
  const call=callouts.find(([a,b])=>k.on(a,b));
  if(call)strip(k,call[2],640,551,660,call[3],{size:28});
}

function netCord(k){
  if(k.t<130.05){
    const u=progress(k,127,130.05);
    const [x,y]=rallyPoint([
      [127,675,342,905],[128.46,643,305,905],[129.5,567,398,905],[129.86,531,421,905,36],[130.05,514,436,905,12],
    ],k.t);
    gym(k);k.rect(0,0,1280,720,'#282038',{alpha:.24});
    table(k,642,495,1.48);
    ball(k,x,y,mix(28,15,u),{angle:156,tail:Math.max(0,155-u*335),fill:MINT});
    k.ring(648,304,128.46,{r:62,color:CREAM,dur:.7});
    k.burst(567,413,129.5,{color:CREAM,count:6,r0:8,r1:43,dur:.25});
    return;
  }
  if(k.t<132){
    gym(k,{sunset:true});
    k.rect(0,0,1280,720,'#312047',{alpha:.36});
    scoreboard(k,640,179,20,21,2.02);
    strip(k,'POINT & MATCH: ARTHUR + EVELYN',640,463,655,GOLD,{size:29});
  }
}

function defeat(k){
  if(k.t<136.2){
    arena(k,{sunset:true,score:[20,21],zoom:k.tween(132,136.2,1.03,1.08,'linear')});
    ball(k,502,622,14);
  }else if(k.t<141){
    gym(k,{sunset:true});
    k.rect(0,0,1280,720,'#402052',{alpha:.25});
    portrait(k,'p',827,274,2.12,{emotion:'warm',motion:'warm',brow:'shock',mark:'spark'});
    k.poly([[236,423],[306,354],[406,343],[478,376],[473,403],[421,426],[333,448],[279,480]],'#edb482',{stroke:INK,width:8});
    k.poly([[252,420],[334,418],[423,398],[473,381],[473,404],[416,433],[329,452],[279,480]],'#bb786b');
    sweet(k,379,368,1.34,-17);
    marks(k,452,325,.92,'spark');marks(k,286,357,.62,'spark');
  }else{
    duel(k,'m','k',{y:307,s:k.tween(141,148,1.98,2.26,'linear'),markA:'spark',markB:'blush'});
    drift(k,{count:18,seed:15});
  }
}

const credits=[
  ['A RizzTV ORIGINAL','PING PONG HEART'],
  ['COMMUNITY CENTRE DOUBLES','Matthew and Kyle'],
  ['CHAMPIONS OF MALLOWBANK','Arthur and Evelyn'],
  ['OPENING THEME','One More Point'],
  ['ENDING THEME','After the Bounce'],
  ['ART AND PERFORMERS','AssetRizz & original art'],
  ['MADE FOR','RizzTV Anime Hour'],
];

function ending(k){
  gym(k,{sunset:true});
  k.poly([[794,278],[1168,278],[1600,720],[514,720]],'#ffdc97',{alpha:.29});
  k.layer({x:862,y:505,scale:1.25},()=>{
    k.ellipse(0,90,339,62,'#9e536e',{alpha:.47});
    table(k,0,0);
    paddle(k,-173,-43,.82,73,ROSE);
    paddle(k,177,-47,.82,-63,MINT);
    ball(k,220,-27,12);wedge(k,-224,120,.51);
  });
  drift(k,{count:25,seed:80});
  const u=progress(k,148,169);
  k.poly([[65,0],[540,0],[478,720],[22,720]],'#201638',{alpha:.92});
  k.line([[536,0],[476,720]],GOLD,5);
  k.layer({clip:[57,79,436,556]},()=>{
    credits.forEach(([label,name],i)=>{
      const y=mix(610,-684,u)+i*101;
      k.text(label,278,y,{size:19,weight:800,font:'DejaVu Sans',fill:GOLD,max:401});
      type(k,name,278,y+35,{size:31,max:400,width:5});
    });
  });
}

function teaser(k){
  if(k.t<176){
    if(k.t<172.8){
      speed(k,{bg:'#302c8c',line:BLUE,parallel:true});
      portrait(k,'k',822,288,2.12,{motion:'triumphant',emotion:'excited',mark:'blush',brow:'shock'});
      k.poly([[651,542],[621,499],[614,445],[634,435],[646,486],[679,516]],'#efbd9c',{stroke:INK,width:5});
      inHand(k,628,443,k.tween(169,169.6,1.45,2.04,'back'),-33,INK,{pan:true});
      k.ellipse(628,447,19,12,'#efbd9c',{stroke:INK,width:4});
      k.line([[618,445],[637,441]],'#bc786e',3);
    }else{
      speed(k,{bg:'#772859',line:ROSE,x:430,y:328});
      portrait(k,'g',425,296,2.1,{motion:'arms-folded',mark:'anger'});
      k.layer({x:897,y:305,scale:1.1,rot:-11},()=>{
        const knit=[[-54,-95],[-111,-63],[-147,47],[-94,68],[-75,28],[-74,114],[75,114],[76,28],[96,68],[146,47],[110,-63],[54,-95],[0,-29]];
        k.poly(knit,MINT,{stroke:INK,width:8});
        k.poly([[-75,75],[75,56],[75,114],[-74,114]],'#3c8c9b');
        k.line([[0,-23],[0,110]],INK,5);
        for(const y of [17,54,91])k.circle(12,y,6,GOLD,{stroke:INK,width:3});
      });
    }
    strip(k,'NEXT EPISODE / EPISODE 2',658,85,462,GOLD,{size:30});
    type(k,'THE FORBIDDEN BACKHAND',640,521,{size:50,width:10,fill:CREAM});
    type(k,'OF BINGO NIGHT!',640,576,{size:51,width:10,fill:GOLD});
  }else{
    k.bg('#231e58');
    speed(k,{bg:'#231e58',line:'#6350c0',x:639,y:356});
    logo(k,640,255,.85);
    strip(k,'TO BE CONTINUED >>',640,538,757,GOLD,{size:43});
    drift(k,{seed:61,count:18});
  }
}

const themePhrases=[
  'D5:4 F#5:4 A5:4 B5:4 A5:4 F#5:4 E5:4',
  'D5:4 F#5:4 A5:4 D6:4 C#6:4 B5:4 A5:4',
  'B5:4 A5:4 G5:4 F#5:4 E5:4 F#5:4 G5:4',
  'A5:4 C#6:4 B5:4 A5:4 G5:4 F#5:4 E5:4',
  'D5:3 F#5:3 A5:3 B5:3 A5:4 F#5:4 E5:4 F#5:4',
  'G5:3 A5:3 B5:3 D6:3 E6:3 D6:3 B5:3 A5:3 G5:4',
  'F#5:4 A5:4 B5:4 D6:4 C#6:4 B5:4 A5:4',
  'F#5:4 A5:4 B5:4 C#6:4 B5:4 A5:4 D6:4',
];
const motif=`-:8 ${themePhrases.join(' | ')} | D6+F#5:12`;
const op={
  bpm:148,chords:'D G Bm A D G Em A D G Bm A G A D',
  drums:{kick:'X...x..xx...x...',snare:'....X.......X..x',hat:'x.x.x.x.x.x.x.xx',crash:'x...............................................................'},
  parts:[
    {voice:'bass',mode:'root',octave:2,pattern:'x.x..xx.x.x..xx.',gain:.56},
    {voice:'pluck',mode:'arp',octave:4,pattern:'x.xxxx..x.xxxx..',gain:.36},
    {voice:'brass',mode:'chord',octave:4,pattern:'x.....x...x.....',length:3,gain:.26},
  ],
  melody:[{voice:'chip',notes:motif,gain:.49},{voice:'whistle',notes:motif,gain:.11}],
};
const tension={
  bpm:106,chords:'Bm G Em F#',drums:{tom:'x...x.x.........',boom:'X...............'},
  parts:[
    {voice:'bass',mode:'root',octave:2,pattern:'x.....x.x.......',gain:.54},
    {voice:'strings',mode:'arp',octave:4,pattern:'x..x..x.x..x..x.',gain:.42},
    {voice:'pad',octave:3,pattern:'x...............',length:16,gain:.29},
  ],
  melody:[{voice:'pluck',notes:'B4:6 D5:2 F#5:4 G5:4 F#5:6 D5:2 C#5:4 B4:4',loop:true,gain:.54}],
};
const after={
  bpm:78,chords:'D G Bm A D G Em A',beatsPerChord:3,
  parts:[
    {voice:'piano',mode:'arp',pattern:'x..xx...x...',length:5,octave:4,gain:.52},
    {voice:'strings',mode:'chord',pattern:'x...........',length:12,octave:3,gain:.26},
    {voice:'bass',mode:'root',pattern:'x...........',length:9,octave:2,gain:.24},
  ],
  melody:[{voice:'piano',notes:'D5:6 F#5:6 A5:6 B5:6 A5:8 F#5:4 E5:6 D5:6 A4:6 D5:6 F#5:6 A5:6 G5:9 E5:3 D5:12',loop:true,gain:.51}],
};
const bumper={
  bpm:150,chords:'D G A D',beatsPerChord:3,drums:{snap:'..x...x.x...',kick:'x...x...x...'},
  parts:[{voice:'marimba',mode:'arp',pattern:'x.x.x.x.',octave:4,gain:.36}],
  melody:[{voice:'bell',notes:'D5:4 F#5:4 A5:4 B5:4 A5:4 E5:4 F#5:4 C#6:4 D6:16',gain:.69}],
};
const climax={
  ...op,bpm:164,chords:'Bm G D A Bm G Em F#',drumGain:1.08,
  parts:[...op.parts,{voice:'strings',mode:'arp',pattern:'xxxxxxxxxxxxxxxx',octave:5,gain:.32}],
  melody:[{voice:'brass',notes:'B4:4 D5:4 F#5:4 A5:4 G5:6 F#5:2 E5:4 D5:4 B4:4 D5:4 E5:4 G5:4 F#5:6 A#5:2 B5:8',loop:true,gain:.61}],
};

function captions(k){
  const l=film.lines.find(({from,to})=>k.on(from,to));
  if(!l)return;
  const {y,size,fill,accent,bg}=k.captionStyle;
  const style={size,font:'DejaVu Sans',weight:800};
  const rows=k.wrap(l.text,900,style),top=y-(rows.length-1)*size*1.24;
  const who=l.who?cast[l.who].name.toUpperCase():'';
  const w=Math.max(...rows.map(row=>k.measure(row,style)))+48;
  const capTop=top-size-(who?21:6);
  k.rr(640-w/2,capTop,w,y-capTop+14,10,bg,{stroke:INK,width:4});
  if(who)k.text(who,640,top-size-5,{...style,size:17,fill:accent,stroke:INK,width:4,quiet:true});
  rows.forEach((row,i)=>k.text(row,640,top+i*size*1.24,{...style,fill,stroke:INK,width:8}));
}

const film=defineFilm({
  id:'ping-pong-heart',title:'PING PONG HEART',
  tagline:'One serve. Forty seconds. No second cardigan.',seconds:180,editorial:{mode:'fiction'},cast,
  lines:[
    {from:27.7,to:30.6,who:'k',text:'Do you think they warm up like we do?'},
    {from:30.7,to:33,who:'m',text:'They got here yesterday.'},
    {from:33.2,to:36.7,who:'g',text:'We wanted to hear the floor settle.'},
    {from:37.3,to:41.3,who:'p',text:'Twenty all. One point. We have the hall until six.'},
    {from:42.3,to:45.5,who:null,text:'Matthew: Forty millimetres. Two and a half grams.'},
    {from:46.1,to:49.4,who:null,text:'And somehow it weighs as much as that summer.'},
    {from:50.5,to:54.1,who:'k',text:'It only wobbles when either of us moves.'},
    {from:54.8,to:58.5,who:'m',text:'Then put a wedge under the short leg.'},
    {from:59.1,to:61.8,who:'k',text:'Or we could learn to play on a hill.'},
    {from:62.4,to:65.7,who:'g',text:'Thirty winters. One cardigan.'},
    {from:66.3,to:69.7,who:'p',text:'I have never needed a second swing.'},
    {from:70.1,to:73.8,who:'k',text:'Matthew, the air smells like a hot iron.'},
    {from:75.4,to:78.1,who:null,text:'Matthew: Then let the whole room move.'},
    {from:87.4,to:90.7,who:'p',text:'Nice serve. A little high.'},
    {from:93.85,to:96.45,who:null,text:'Kyle: My left shoe is still in Tuesday.'},
    {from:97.5,to:101.1,who:'k',text:'Forget the ball. Watch where it wants to land.'},
    {from:104,to:107.4,who:'g',text:'Evelyn, will you put the kettle on?'},
    {from:109.5,to:112.6,who:'p',text:'After this. I want to see his backhand.'},
    {from:115.2,to:117.9,who:null,text:'Matthew: Let the table wobble.'},
    {from:120,to:123.4,who:'m',text:'Kyle. Right down the short leg.'},
    {from:132.4,to:135.7,who:'m',text:'We lost to a piece of string.'},
    {from:136.5,to:140.6,who:'p',text:'Butterscotch? We brought some for both outcomes.'},
    {from:141.3,to:144.6,who:'m',text:'This is only the beginning.'},
    {from:144.9,to:147.8,who:'k',text:'Absolutely. Do you have another butterscotch?'},
    {from:169.4,to:172.5,who:'k',text:'A frying pan has twice the sweet spot.'},
    {from:173.0,to:175.95,who:'g',text:'Then I shall need my second cardigan.'},
  ],
  draw(k){
    k.captionStyle={y:654,size:31,fill:'#ffffff',accent:'#ff9dbe',bg:'#120e24dc'};
    k.captions=()=>captions(k);
    if(k.t<3)hook(k);
    else if(k.t<27.5)opening(k);
    else if(k.t<42)finalIntroductions(k);
    else if(k.t<50)toss(k);
    else if(k.t<62)memory(k);
    else if(k.t<74)rivals(k);
    else if(k.t<82)serve(k);
    else if(k.t<87)eyecatch(k);
    else if(k.t<127)bulletTime(k);
    else if(k.t<132)netCord(k);
    else if(k.t<148)defeat(k);
    else if(k.t<169)ending(k);
    else teaser(k);
  },
  sound(s){
    const score=(tune,from,to,gain,fadeOut=.2)=>s.music(tune,{from,to,gain,fadeOut});
    const q=(recipe,t,opts)=>s.q(recipe,t,opts);
    score(tension,0,3,.60,.05);
    score(op,3,27.5,.63);
    score(tension,27.5,50,.56);
    score(after,50,62,.62);
    score({...tension,bpm:124},62,75,.68,.08);
    score(climax,75.125,82,.64);
    score(bumper,82,87,.67);
    score(climax,87,127,.69,.2);
    score({...tension,bpm:69,drums:{}},127,130.3,.46,.35);
    score(after,130.5,169,.66,.53);
    score({...op,bpm:154},169,176,.59,.1);
    score({...bumper,bpm:128},176,180,.68,.36);
    s.bed('amb_arena_crowd',27.5,50,.20);
    s.bed('amb_arena_crowd',126.8,136,.26);
    q('impact_boom',1,{gain:.36,to:1.39,fadeOut:.16});
    q('whoosh_fast',1.09,{gain:.41,pan:.34,to:1.68});
    q('commercial_sparkle',3,{gain:.37});
    q('commercial_whoosh_in',27.5,{gain:.31,pan:-.28});
    q('whistle_blow',41.4,{gain:.39,to:42.2,fadeOut:.15});
    q('reverse_swell',48.85,{gain:.26,to:50.04});
    q('cup_set_down',57.4,{gain:.37,rate:1.42});
    q('riser_long',70.9,{gain:.37,to:74.85,fadeOut:.2});
    q('impact_boom',75,{gain:.59,to:75.48,fadeOut:.19});
    q('whoosh_slow',75.13,{gain:.48,pan:.38});
    q('commercial_pop',79.04,{gain:.57,pan:-.36,rate:1.63});
    q('commercial_sparkle',82,{gain:.44});
    for(const [i,t] of strikes.entries()){
      const pan=i%2===0?.57:-.57;
      q('commercial_pop',t,{gain:.68,rate:1.65,pan});
      q('whoosh_fast',t+.06,{gain:.38,pan:-pan,to:t+.6});
    }
    for(const t of [91.8,98,104,111,119]){
      q('cup_set_down',t,{gain:.47,rate:1.85,pan:-.24});
    }
    q('commercial_pop',128.46,{gain:.62,rate:1.4,pan:.08});
    for(const [i,t] of [129.5,129.86,130.05].entries())q('commercial_pop',t,{gain:.46-i*.12,rate:1.37+i*.21,pan:-.24});
    q('crowd_gasp',130.05,{gain:.43,to:131.12});
    q('gameshow_reveal',130.33,{gain:.42,to:131.25,fadeOut:.23});
    q('paper_rustle',137.5,{gain:.27,to:138.36});
    q('commercial_sparkle',146.4,{gain:.32});
    q('impact_metal_clang',169.3,{gain:.38,to:169.69,fadeOut:.2});
    q('fabric_rustle',173.1,{gain:.31,rate:1.08});
    q('commercial_whoosh_out',176,{gain:.34});
  },
});

export default film;
