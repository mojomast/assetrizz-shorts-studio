import {defineFilm} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import * as A from './outrun-the-pack-art.mjs';

const PACK='wolves', START=52, STOP=116;
const kids=['Pip','Juno','Mo','Bea','Ozzy','Tuck'];
const bells=[59,74,94];
const crossings={Pip:105,Juno:106,Mo:108,Bea:109,Ozzy:111,Tuck:113};
const ink='#14192d', frost='#deecff', gold='#ffd23f', mint='#3ddc97';

const lines=[
  [0.4,4.6,'Tuck','I would like to trade my number for a head start.'],
  [11,15,'dash','Welcome to OUTRUN THE PACK. Tonight: six kids, one exit.'],
  [16,20,'Pip','I brought my fastest socks. They are on my hands.'],
  [21,25,'Bea','I brought a plan. It has margins and everything.'],
  [26,30,'dash','The Wheel of Fate picks tonight’s cartoon pack.'],
  [33.4,37.5,'dash','Timber wolves! Five paws on the danger dial.'],
  [39,42.2,'Mo','Why are the stage lights blinking back?'],
  [43,46.5,'dash','Meet our mechanical wolves. All bark, no bite.'],
  [47.2,51.5,'dash','Ring three gold bells. Then get all six through the gate.'],
  [53,56.5,'Pip','Fast socks! This is your moment!'],
  [57,60.8,'Juno','Bell one! Pip, use the other end of your sleeve.'],
  [62,66.2,'Mo','Who put a hedge in the middle of winter?'],
  [67.2,71.5,'Bea','Bell two is past the hedge. Follow my yellow sleeves!'],
  [72.4,76.8,'Mo','Got it! That one sounded like a hotel desk.'],
  [78,81.7,'dash','Uh-oh. The wolves just found their second gear.'],
  [82.4,86.5,'Ozzy','There’s a bell sewn to the tent. The whole tent!'],
  [87.2,91.2,'Tuck','Then we ring the whole tent. On three.'],
  [92,95.8,'Ozzy','One, two, THREE!'],
  [97.2,100.9,'Bea','The gate’s green! Same way, all together.'],
  [101.5,104.6,'dash','Tuck’s hanging back. Can they all make it?'],
  [109,112.75,'Tuck','Go, Ozzy! I’m right behind you!'],
  [116.5,120.8,'dash','Six across! That is a clean sweep for Team Timber!'],
  [122,125.8,'Bea','What is the record for ringing a tent?'],
  [126,130.5,'dash','You just set it. Our stopwatch has a TENT button now.'],
  [132,136.3,'Tuck','I’d like to thank my legs. Both did their best.'],
  [137,141.5,'dash','Your prize: the Golden Squeaker! Wait. Where is it?'],
  [146,149.7,'Mo','Did the wolf just win the dog division?']
].map(([from,to,who,text])=>({from,to,who,text}));

function kid(k,name,x,y,o={}){
  A.kid(k,name,x,y,{phase:kids.indexOf(name)*.37,talk:A.talking(k,lines,name),...o});
}

function display(k,text,x,y,{size=36,fill=frost,max=1120,align='center'}={}){
  k.text(text,x,y,{size,fill,max,align,font:'Anton',weight:400,stroke:ink,width:6});
}

function chip(k,text,x,y,{fill=gold,size=23}={}){
  const w=k.measure(text,{size,weight:900})+34;
  k.rr(x,y-28,w,38,10,ink,{stroke:fill,width:2});
  k.text(text,x+17,y,{size,fill,weight:900,align:'left'});
}

function snow(k,scroll=0){
  A.arena(k,PACK,{scroll});
  for(let i=0;i<22;i++){
    const x=((k.rnd(i,71)*1460-scroll*1.35)%1460+1460)%1460-90;
    k.ellipse(x,505+k.rnd(i,72)*199,8+k.rnd(i,73)*25,2,'#e9f5ff85');
  }
}

function bell(k,x,y,{scale=1,at,stand=true}){
  if(stand){
    k.ellipse(x,y+109*scale,64*scale,8*scale,'#191b3540');
    k.rr(x-6*scale,y+12*scale,12*scale,100*scale,4,'#694471',{stroke:ink,width:3});
    k.rr(x-35*scale,y+100*scale,70*scale,12*scale,5,'#96769f',{stroke:ink,width:3});
  }
  const d=k.t-at,rot=d<0?0:32*Math.sin(d*20)*Math.exp(-d*2.4);
  k.layer({x,y,scale,rot},()=>{
    k.circle(0,-35,9,'#f8a654',{stroke:ink,width:4});
    k.circle(0,21,10,'#ef9248',{stroke:ink,width:4});
    k.poly([[-45,16],[-30,1],[-22,-24],[-13,-34],[13,-34],[22,-24],[30,1],[45,16]],gold,{stroke:ink,width:5});
    k.rr(-44,11,88,12,5,'#ffad44',{stroke:ink,width:4});
    k.line([[-23,3],[-16,-19],[-9,-23]],'#fff7c2',5);
  });
  k.ring(x,y,at,{color:gold,r:155,width:9});
}

function trophy(k,x,y,scale=1){
  k.layer({x,y,scale},()=>{
    k.ellipse(0,14,99,15,'#12102980');
    k.rr(-87,-19,174,36,8,ink,{stroke:gold,width:4});
    k.rr(-27,-58,54,46,9,'#ffac44',{stroke:ink,width:4});
    for(const side of [-1,1]){
      k.circle(side*64,-90,35,gold,{stroke:ink,width:5});
      k.circle(side*64,-90,14,'#fff1a0');
    }
    k.rr(-66,-124,132,66,28,gold,{stroke:ink,width:5});
    k.line([[-27,-110],[23,-110]],'#fff7c2',7);
  });
}

function rush(k,{start,lead,spread,packX,scale=.78,order=kids}){
  const t=k.t-start;
  snow(k,k.t*170);
  A.pack(k,PACK,packX+12*t,566,{count:4,scale:.67,gap:138,run:1});
  for(let i=0;i<order.length;i++){
    kid(k,order[i],lead+i*spread+12*Math.sin(t*1.8+i),578+(i%2)*15,{scale,pose:'run'});
  }
}

function firstDash(k){
  asset('shot.handheld').run(k,{amp:.7,zoom:1.04,scene:()=>rush(k,{start:0,lead:483,spread:114,packX:266,order:[...kids].reverse()})});
  chip(k,'LAST SECONDS · SNEAK PEEK',46,82);
}

function intro(k){
  A.studio(k);
  A.host(k,292,589,1.12);
  A.logo(k,878,309,.53);
  display(k,'THE MOONLIGHT COURSE',878,565,{fill:gold});
}

function lineup(k,names,title){
  A.studio(k,{lights:false});
  k.rect(0,65,1280,543,k.lin(0,65,1280,650,'#27205b','#123554'));
  display(k,title,640,170,{size:48});
  names.forEach((n,i)=>{
    const x=285+i*355,c=A.KIDS[n].shirt;
    k.circle(x,389,138,c+'35',{stroke:c,width:3});
    kid(k,n,x,539,{scale:1.18,pose:i===0?'point':'stand'});
    k.rr(x-97,548,194,48,12,ink,{stroke:c,width:3});
    display(k,n.toUpperCase(),x,582,{size:32});
  });
}

function wheel(k){
  A.studio(k);
  A.host(k,310,608,1.1,{motion:'point'});
  A.wheel(k,{x:875,y:358,r:210,from:26.5,land:33,pick:PACK});
  display(k,'WHEEL OF FATE',874,606,{size:39,fill:gold});
}

function reveal(k){
  snow(k);
  A.pack(k,PACK,949,601,{count:5,scale:1.07,gap:149,mouth:.28});
  A.packCard(k,PACK,33,38,{y:163});
}

function eyeshine(k){
  snow(k);
  k.rect(0,0,1280,720,'#080d29e8');
  A.eyes(k,[[184,352],[389,281],[589,329],[810,265],[1041,356]]);
  kid(k,'Mo',1142,579,{scale:.92,pose:'cower'});
  chip(k,'NIGHT CAM',46,88,{fill:mint});
}

function packClose(k){
  asset('shot.handheld').run(k,{amp:.55,zoom:1.11,scene:()=>{
    snow(k);
    A.pack(k,PACK,859,639,{count:4,scale:1.47,gap:128,mouth:.34});
  }});
  chip(k,'THE WOLVES WIND UP',46,88);
}

function ready(k){
  snow(k);
  place(k,'prop.expedition-tent',1115,533,{scale:.79});
  A.host(k,164,592,.9,{motion:'present'});
  for(let i=0;i<kids.length;i++)kid(k,kids[i],344+i*139,587,{scale:.85,pose:'stand'});
  display(k,'THREE BELLS  /  SIX THROUGH THE GATE',745,211,{size:39,fill:gold});
  k.text(String(Math.max(1,Math.ceil(START-k.t))),736,310,{size:85,font:'Anton',weight:400,stroke:ink,width:10});
}

function ringStation(k,index,names){
  const at=bells[index];
  snow(k);
  if(index===1)place(k,'prop.hedge',229,457,{scale:.45});
  bell(k,655,420,{scale:1.15,at});
  names.forEach((n,i)=>{
    const x=525+i*268+(i===0?42*k.p(at-1,at,'inOut'):0);
    kid(k,n,x,569,{scale:1.05,pose:i===0&&k.t>=at?'cheer':i===0?'point':'stand'});
  });
  display(k,index===0?'THE FIRST BELL':'HEDGE MAZE BELL',650,235,{size:49,fill:gold});
}

function hedge(k){
  snow(k,k.t*141);
  A.pack(k,PACK,475,512,{count:4,scale:.74,run:.82});
  place(k,'prop.hedge',560,567,{scale:.76});
  ['Bea','Mo','Juno'].forEach((n,i)=>{
    kid(k,n,682+i*154+45*k.p(62,67,'linear'),592,{scale:.95,pose:i===0?'point':'run'});
  });
}

function courseMap(k){
  k.bg(k.lin(0,0,1280,720,'#162f55','#1c153c'));
  k.grid({gap:44,color:'#94bdf21e'});
  k.rr(115,179,1050,414,30,ink,{stroke:'#5c78a3',width:4});
  display(k,'COURSE MAP',640,248,{size:51});
  const pts=[[240,427],[505,358],[758,450],[1028,363]];
  k.line(pts,'#4c638b',12,{dash:[10,16]});
  k.trace(pts,.29+.15*k.p(67,72),mint,8);
  pts.forEach(([x,y],i)=>{
    k.circle(x,y,54,i===0?'#1f7a48':'#243950',{stroke:i===3?mint:gold,width:4});
    if(i<3)bell(k,x,y+4,{scale:.65,at:bells[i],stand:false});
    else k.poly([[x-28,y-6],[x+4,y-6],[x+4,y-18],[x+28,y],[x+4,y+18],[x+4,y+6],[x-28,y+6]],mint);
    display(k,['PINE','HEDGE','TENT','EXIT'][i],x,y+92,{size:29});
  });
}

const stomps=[77.3,78.45,79.6,80.75];
function turbo(k){
  asset('shot.stomp-quake').run(k,{hits:stomps,floor:602,amp:15,scene:()=>{
    snow(k,k.t*188);
    A.pack(k,PACK,770+35*(k.t-77),596,{count:5,scale:1.06,gap:142,run:1,mouth:.56});
  }});
  chip(k,'PACK CAM · TURBO',46,189);
}

function tent(k,close=false){
  snow(k);
  const u=k.p(92.8,94,'inOut'),d=k.t-94;
  const x=close?620:643,y=close?631:550,scale=close?1.95:1.45;
  const rot=-12*u+(d>=0?18*Math.sin(d*13)*Math.exp(-d*1.45):0);
  place(k,'prop.expedition-tent',x,y,{scale,rot});
  const a=rot*Math.PI/180;
  bell(k,x+(104*Math.cos(a)+77*Math.sin(a))*scale,y+(104*Math.sin(a)-77*Math.cos(a))*scale,{scale:.58*scale,at:bells[2],stand:false});
  kid(k,'Tuck',close?921:920,593,{scale:close?1.42:1,flip:true,pose:u<1?'point':'cheer'});
  kid(k,'Ozzy',close?320:357,593,{scale:close?1.42:1,pose:u<1?'point':'cheer'});
  if(k.on(92,94))display(k,k.t<92.8?'1':k.t<93.45?'2':'3',646,301,{size:68,fill:gold});
  if(k.on(94,97))display(k,'TENT BELL!',646,272,{size:68,fill:gold});
}

function gateReveal(k){
  snow(k);
  k.poly([[897,320],[1062,320],[1230,620],[665,620]],'#fff9ba45',{alpha:k.p(97,98)});
  A.exitGate(k,975,601,{open:k.p(97,98.4,'inOut'),scale:1.15});
  kid(k,'Bea',600,576,{scale:1.21,pose:'point'});
  kid(k,'Juno',409,579,{scale:1.02,pose:'stand'});
}

function cross(k){
  snow(k);
  const open=1-k.p(113.2,114.1,'inOut');
  k.poly([[917,370],[1048,370],[1192,624],[753,624]],'#fff9ba49',{alpha:open});
  A.exitGate(k,974,600,{open,scale:.94});
  A.pack(k,PACK,k.tween(105,113.9,396,685,'linear'),574,{count:4,scale:.74,run:1-k.p(113,114.3),mouth:.48});
  [...kids].reverse().forEach((n,i)=>{
    const at=crossings[n],u=k.p(at-5,at,'linear');
    if(k.t<at)kid(k,n,k.mix(542+i*53,981,u),594-(i%2)*9,{scale:.75,pose:'run',alpha:1-k.p(at-.26,at,'in')});
  });
  A.stamp(k,'ALL SIX SAFE!',113,{y:312,dur:3,size:107});
}

function podium(k,names,title){
  A.studio(k,{lights:false});
  k.bg(k.lin(0,0,1280,720,'#242064','#42277b'));
  k.rays(640,316,'#7055ba45',{count:15,speed:.025});
  asset('shot.confetti-rain').run(k,{start:116,count:64,colors:[gold,mint,'#fb638d','#93c7ff']});
  display(k,title,648,157,{size:57,fill:gold});
  A.podium(k,names,{x:815,y:580,talk:names.find(n=>A.talking(k,lines,n))});
  A.host(k,224,608,.98,{motion:'present'});
}

function prize(k){
  k.bg('#281761');
  k.rays(640,331,'#6d44a5',{count:20,speed:.025});
  A.host(k,288,618,1.35,{motion:'surprised'});
  display(k,'THE GOLDEN SQUEAKER',815,193,{size:56,fill:gold});
  k.ellipse(832,518,185,36,'#160f38',{stroke:'#ebba52',width:7});
  trophy(k,832,509,1.65*(1-k.p(139.8,140.5,'in')));
  if(k.on(140.5,143))display(k,'MISSING!',832,412,{size:74});
}

function end(k){
  A.endCard(k,143,{prize:'THE GOLDEN SQUEAKER',next:'NEXT TIME: A PRIDE OF LIONS'});
  if(k.t>=145){
    const u=k.p(145,146.2,'out');
    k.layer({x:152*u-215*(1-u)},()=>{
      trophy(k,100,555,.55);
      A.wolf(k,0,574,{scale:.73,mouth:.05});
    });
  }
}

const shots=[
  [0,firstDash],
  [5,k=>A.titleCard(k,5,11,{number:1,title:'Timber Wolves'})],
  [11,intro],
  [16,k=>lineup(k,kids.slice(0,3),'TEAM TIMBER · ROSTER')],
  [21,k=>lineup(k,kids.slice(3),'TEAM TIMBER · ROSTER')],
  [26,wheel],[33,reveal],[38,eyeshine],[42.5,packClose],[47,ready],
  [52,k=>rush(k,{start:52,lead:427,spread:127,packX:235})],
  [57,k=>ringStation(k,0,['Juno','Pip'])],[62,hedge],[67,courseMap],
  [72,k=>ringStation(k,1,['Mo','Bea'])],[77,turbo],
  [82,k=>tent(k)],[87,k=>tent(k,true)],[92,k=>tent(k)],
  [97,gateReveal],
  [101,k=>asset('shot.handheld').run(k,{amp:.7,zoom:1.06,scene:()=>rush(k,{start:101,lead:416,spread:137,packX:238,scale:.85,order:[...kids].reverse()})})],
  [105,cross],
  [116,k=>podium(k,['Juno','Bea','Mo'],'SIX THROUGH THE GATE')],
  [126,k=>podium(k,['Pip','Tuck','Ozzy'],'TEAM TIMBER WINS')],
  [137,prize],[143,end]
];

export default defineFilm({
  id:'outrun-the-pack-wolves',
  title:'OUTRUN THE PACK: Episode 1 — Timber Wolves',
  tagline:'Three bells. Six contestants. One way out.',
  seconds:150,
  cast:A.hostCast,
  lines,
  draw(k){
    shots.findLast(([from])=>k.t>=from)[1](k);
    for(const at of [5,26,47,116,143])k.wipe(at,{type:'bars',colors:[gold,'#ff477c','#482283'],dur:.5});
    if(k.on(START,STOP)){
      const status=Object.fromEntries(kids.map(n=>[n,k.t>=crossings[n]?'safe':'in']));
      A.hud(k,kids,status,{y:76});
      k.atTime(Math.min(k.t,crossings.Tuck),()=>A.clock(k,START,STOP,{seconds:STOP-START,x:1171,y:173}));
      const n=bells.filter(at=>at<=k.t).length;
      chip(k,`BELLS ${n} / 3`,46,140,{fill:n===3?mint:gold});
    }
    k.rr(996,9,247,28,6,ink);
    k.text('FICTION · SYNTHETIC',1119,30,{size:19,weight:800,fill:frost});
    k.captionStyle={y:682,size:31,accent:gold,bg:'#12192df5'};
  },
  sound(s){
    s.bed('wind_breeze',0,150,.12,{fadeIn:0,fadeOut:.35});
    A.music(s,'chase',0,5,{gain:.45});
    A.theme(s,5,26,{gain:.51});
    A.music(s,'thinking',26,33,{gain:.39});
    A.wheelSound(s,26.5,33);
    asset('sound.drum-roll-reveal').cue(s,31.6,{gain:.61});
    A.music(s,'villain',33,47,{gain:.45});
    asset('sound.lights-out').cue(s,38,{gain:.85});
    A.call(s,PACK,42.5);
    A.music(s,'bonus',47,52,{gain:.38});
    A.countdown(s,52);
    A.music(s,'chase',52,82,{gain:.48});
    A.music(s,'thinking',82,94,{gain:.43});
    A.music(s,'chase',94,116,{gain:.52});
    for(const [from,to] of [[.05,5],[52,57],[62,67],[77,82],[101,113]])A.footsteps(s,from,to,{gain:.13});
    for(const at of bells)s.q('gameshow_correct',at,{gain:.55,rate:1+(at-59)*.01});
    for(const at of stomps)s.q('impact_boom',at,{gain:.28,rate:.65});
    s.q('door_open_creak',97,{gain:.5,rate:1.25});
    for(const at of Object.values(crossings))s.q('commercial_pop',at,{gain:.36,rate:1.4});
    for(const at of [110,111,112])s.q('gameshow_timer',at,{gain:.35});
    A.escaped(s,113);
    A.music(s,'winner',116,137,{gain:.52});
    A.music(s,'bonus',137,143,{gain:.39});
    asset('sound.record-scratch-stop').cue(s,140.35,{gain:.56});
    A.theme(s,143,149,{gain:.47});
    s.q('commercial_pop',146,{gain:.51,rate:1.7});
    s.q('gameshow_jackpot',148.85,{gain:.45});
  }
});
