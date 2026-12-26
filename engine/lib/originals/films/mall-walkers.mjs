import {defineFilm,mix} from '../cine.mjs';
import {cast} from '../../shows/carry-on/world.mjs';
import {place} from '../../assets/index.mjs';
import {
  atrium,bust,chrome,cyan,dialog,escalators,finishLine,fountain,gridFloor,
  kiosk,neonWalker,palm,pink,sunset,tape,wireframe
} from './mall-walkers-art.mjs';

const mono='DejaVu Sans Mono', black='#180c2c';
const opens='10:00 AM', before='9:59 AM';
const captions={size:30,y:663,fill:'#fff1fb',accent:cyan,bg:'#24133bf2'};
const locked={motion:'arms-folded',emotion:'deadpan'};

function label(k,text,x,y,{fill=cyan,size=25,align='left'}={}){
  k.text(text,x,y,{font:mono,fill,size,align,tracking:2});
}

function arcade(k,text,x=48,y=83){
  const w=k.measure(text,{font:mono,size:24,tracking:2})+44;
  k.rect(x,y-28,w,42,'#241438',{stroke:'#9d64b3',width:2});
  k.rect(x,y-28,5,42,pink);
  label(k,text,x+22,y,{size:24});
}

function gallery(k,speed=0,vanish=640){
  atrium(k,{vanish,speed});
  k.layer({alpha:.54},()=>{
    place(k,'prop.marble-column',75,410,{scale:.83});
    place(k,'prop.marble-column',1205,410,{scale:.83});
  });
  wireframe(k,1025,193,64,{phase:1});
}

function coldAtrium(k){
  const u=k.p(0,4);
  atrium(k,{vanish:mix(658,630,u),speed:.26});
  bust(k,148,567,1.07);
  bust(k,1138,522,.84,true);
  kiosk(k,639,440,{scale:.67,clock:before});
  arcade(k,'FOOD COURT ARCHIVE');
  label(k,'NO AUDIENCE',1220,583,{align:'right',fill:'#f7addf'});
}

function lockedKiosk(k){
  gallery(k,.15,1030);
  kiosk(k,924,483,{clock:before});
  neonWalker(k,'m',269,601,1.29,{...locked,gaze:'right'});
  neonWalker(k,'k',475,596,1.21,{motion:'think',gaze:'right'});
  arcade(k,'BEFORE OPENING');
}

function title(k){
  k.bg(k.lin(0,0,0,720,'#20103f','#792866','#d46caa','#2d1445'));
  sunset(k,640,290,205);
  gridFloor(k,{y:431,speed:.85});
  palm(k,121,518,1.55);
  palm(k,1170,502,1.42,true);
  wireframe(k,1094,158,98,{speed:.65,phase:2});
  const u=k.p(8,9,'out');
  k.layer({y:(1-u)*48,alpha:u},()=>{
    label(k,'RIZZTV ORIGINAL // SPORTS ARCHIVE',640,75,{align:'center',fill:'#fbc8ee',size:23});
    chrome(k,'MALL WALKERS',640,337,109);
    chrome(k,'2099',640,456,139);
    k.line([[406,495],[874,495]],cyan,2);
    k.text('Three laps before the food court opens.',640,549,
      {size:29,font:mono,fill:'#fff0fa',stroke:'#35133e',width:5});
  });
  if(k.t<8.44)k.bloom(.33,11);
}

function stretchingWide(k){
  gallery(k,.09);
  fountain(k,649,490,1.05);
  neonWalker(k,'m',255,579,1.04,{motion:'bow',from:13.3,gaze:'right',rot:-4});
  neonWalker(k,'k',1005,583,1.05,{motion:'hands-up',from:13.3,gaze:'left',rot:5});
  arcade(k,'WARM-UP // THE FOUNTAIN');
}

function coach(k){
  gallery(k,0,923);
  fountain(k,948,473,1.12);
  const u=k.p(17,21,'linear');
  neonWalker(k,'m',345+u*27,1001,2.38,{motion:'point',from:17.4,gaze:'right'});
  neonWalker(k,'k',729,647,1.15,{motion:'concerned',gaze:'left'});
  arcade(k,'FORM CHECK');
}

function rules(k){
  gallery(k,.08,405);
  fountain(k,403,508,1.08);
  neonWalker(k,'m',242,576,.89,{motion:'impatient',gaze:'right'});
  neonWalker(k,'k',564,578,1.13,{motion:'nod',from:23.5,gaze:'left'});
  dialog(k,785,160,434,{title:'MALLWALK.EXE',body:'ONE FOOT DOWN',button:'ACCEPT'});
  k.cursor(k.tween(22.2,23.4,1190,1037),k.tween(22.2,23.4,383,318),{press:23.55,scale:1.2});
}

function race(k,lap,from,to,{reverse=false}={}){
  const u=k.p(from,to,'linear');
  const van=reverse?mix(702,520,u):mix(620,790,u);
  gallery(k,.7,van);
  escalators(k,reverse?1005-u*183:435+u*270,448,1.16);
  const lead=Math.sin(u*Math.PI)*28;
  const x=reverse?mix(890,631,u):mix(343,603,u),dir=reverse?-1:1;
  neonWalker(k,'m',x-134+lead,578,1.03,{motion:'walk',gaze:reverse?'left':'right',flip:reverse,rot:dir*5});
  neonWalker(k,'k',x+140-lead,586,1.14,{motion:'walk',gaze:reverse?'left':'right',flip:reverse,rot:dir*7});
  arcade(k,`LAP ${lap} / 3`);
  for(let i=0;i<5;i++){
    const dx=(k.t*175+i*217)%1280,y=512+i*14;
    k.line([[dx,y],[dx+64+i*17,y]],i%2?pink:cyan,2,{alpha:.25});
  }
}

function sideCam(k){
  gallery(k,1.1,415);
  escalators(k,287,406,.84);
  const u=k.p(34,39,'linear'),x=mix(462,823,u);
  neonWalker(k,'m',x-190,862,1.89,{motion:'walk',gaze:'right',rot:9});
  neonWalker(k,'k',x+104,804,1.65,{motion:'walk',gaze:'right',rot:11});
  arcade(k,'LAP 1 / 3');
}

function rivals(k){
  const m=[[0,0],[763,0],[529,720],[0,720]],j=[[763,0],[1280,0],[1280,720],[529,720]];
  k.split([
    {pts:m,draw:()=>{
      atrium(k,{vanish:388,speed:1});
      neonWalker(k,'m',340,1060,2.56,{motion:'walk',gaze:'right',rot:8});
    }},
    {pts:j,draw:()=>{
      atrium(k,{vanish:1024,speed:1});
      neonWalker(k,'k',938,1036,2.47,{motion:'walk',gaze:'left',flip:true,rot:-7});
    }}
  ],{gap:7,color:'#ffc9f3'});
  arcade(k,'LAP 2 / 3');
}

function route(k){
  gallery(k,0,961);
  escalators(k,956,473,1.1);
  const u=k.p(48,53,'linear');
  const track=[[160,402],[215,253],[441,253],[492,402],[160,402]];
  k.rect(57,140,542,373,'#1f1437',{stroke:'#af69bd',width:3});
  label(k,'COURSE // ESCALATOR TURN',89,192,{size:22});
  k.line(track,'#65478d',5);
  for(const [o,color] of [[.039,cyan],[0,pink]]){
    const [x,y]=k.trace(track,.24+u*.55+o,color,4);
    k.circle(x,y,10,color,{stroke:'#fff3fc',width:2});
  }
  k.text('YOU ARE BOTH HERE',328,473,{font:mono,size:24,fill:'#ffe9fa'});
  arcade(k,'LAP 2 / 3');
}

function finishApproach(k){
  gallery(k,.8);
  kiosk(k,640,418,{scale:.78,clock:before});
  finishLine(k,550);
  const u=k.p(57,61,'linear');
  neonWalker(k,'m',mix(413,408,u),mix(466,547,u),mix(.66,1,u),
    {motion:'walk',gaze:'camera',rot:-3});
  neonWalker(k,'k',mix(866,872,u),mix(466,547,u),mix(.66,1,u),
    {motion:'walk',gaze:'camera',rot:3});
  arcade(k,'LAP 3 / 3');
}

function bulletTime(k){
  const u=k.p(61,72,'linear'), orbit=Math.sin(u*Math.PI*1.5);
  const st=61+u*.27;
  k.atTime(st,()=>{
    const vanish=640-orbit*245, tilt=orbit*.055;
    atrium(k,{vanish});
    kiosk(k,640+orbit*48,416,{scale:.63,clock:before});
    wireframe(k,1011-orbit*156,232,53,{phase:4});
    finishLine(k,546,{tilt});
    const m=408+orbit*61, j=872+orbit*61;
    for(const [x,color,side] of [[m,cyan,-1],[j,pink,1]]){
      const y=546+x*tilt;
      k.ellipse(x,y-2,106,17,'#2f1a5b',{stroke:color,width:2,alpha:.65});
      k.line([[x+side*49,y-15],[x+side*91,y-104],[x+side*91,y-163]],color,2,{alpha:.7});
    }
    neonWalker(k,'m',m,548+m*tilt,.96+orbit*.059,{motion:'walk',gaze:'camera',rot:-6});
    neonWalker(k,'k',j,548+j*tilt,.96-orbit*.059,{motion:'walk',gaze:'camera',rot:6});
  });
  if(u<.19)k.aberration(3.5);
  k.letterbox(2.39,'#130b24');
  label(k,'FINISH CAMERA',50,58,{fill:'#f9b6e3'});
  label(k,'LAP 3 / 3',1230,58,{align:'right'});
  k.line([[52,658],[272,658]],'#604478',4);
  k.line([[52,658],[52+220*u,658]],cyan,4);
}

function verdict(k){
  gallery(k,0);
  kiosk(k,640,426,{scale:.74,clock:before});
  finishLine(k,550);
  neonWalker(k,'m',257,570,1.15,{motion:'skeptical',gaze:'right'});
  neonWalker(k,'k',1016,570,1.17,{motion:'shrug',from:74,gaze:'left'});
  dialog(k,433,366,414,{title:'PHOTO FINISH',body:'EXACT TIE',button:'FAIR ENOUGH'});
}

function truce(k){
  gallery(k,0,725);
  kiosk(k,791,504,{scale:1.06,clock:before});
  neonWalker(k,'m',255,571,1.21,{motion:'warm',from:77.6,gaze:'right'});
  neonWalker(k,'k',460,568,1.07,{motion:'nod',from:80,gaze:'left'});
}

function credits(k){
  k.bg(k.lin(0,0,0,720,'#180d31','#512363','#c15899'));
  sunset(k,935,323,165);
  gridFloor(k,{x:935,y:441,speed:.15});
  palm(k,1170,502,1.1,true);
  bust(k,943,564,1.32);
  wireframe(k,776,218,81,{phase:3});
  chrome(k,'MALL WALKERS',362,283,66,{max:620});
  chrome(k,'2099',363,352,83,{max:320});
  k.rect(186,386,358,157,'#190c2abf',{stroke:'#ae5bb1',width:1.5});
  label(k,'MATTHEW  /  KYLE',365,426,{align:'center',fill:'#ffb8eb'});
  label(k,'A RIZZTV ORIGINAL',365,471,{align:'center',fill:cyan});
  label(k,'FICTION · SYNTHETIC',365,516,{align:'center',fill:'#e7bee9',size:20});
}

function lastCall(k){
  gallery(k,0,900);
  kiosk(k,855,512,{scale:1.18,clock:opens,open:k.p(89.45,91,'inOut')});
  neonWalker(k,'m',249,583,1.21,{motion:'surprised',from:90.15,gaze:'right'});
  neonWalker(k,'k',445,579,1.03,{motion:'point',from:91.7,gaze:'right'});
  if(k.t>=92.5)dialog(k,643,339,424,{title:'SELF-SERVICE TERMINAL',body:'OUT OF ORANGES'});
  k.fade(95.65,96,{out:true,color:black});
}

const shots=[
  [0,coldAtrium],[4,lockedKiosk],[8,title],[13,stretchingWide],[17,coach],[21,rules],
  [26,k=>race(k,1,26,30)],[30,k=>race(k,1,30,34,{reverse:true})],[34,sideCam],
  [39,k=>race(k,2,39,43)],[43,rivals],[48,route],[53,k=>race(k,3,53,57,{reverse:true})],
  [57,finishApproach],[61,bulletTime],[72,verdict],[77,truce],[83,credits],[89,lastCall]
];

const chords='F#m7 Dmaj7 Aadd9 E6';
const hook=[
  {voice:'bell',notes:'C#5:3 A4:3 F#4:6 -:4 A4:3 E5:3 D5:10',gain:.47,pan:-.27,loop:true},
  {voice:'bell',notes:'C#5:3 A4:3 F#4:6 -:4 A4:3 E5:3 D5:10',at:.48,gain:.14,pan:.36,loop:true}
];
const pad={voice:'pad',mode:'chord',octave:3,pattern:'X...............',length:16,gain:.5};
const pulse={voice:'bass',mode:'fifth',octave:2,pattern:'X..x..x.X..x.x..',length:2,gain:.4};

export default defineFilm({
  id:'mall-walkers',title:'MALL WALKERS 2099',tagline:'Three laps before the food court opens.',
  seconds:96,editorial:{mode:'fiction'},cast:{m:cast.m,k:cast.k},
  lines:[
    {from:.45,to:3.9,who:null,text:'The mall was abandoned. The kiosk kept hours.'},
    {from:4.4,to:7.35,who:'m',text:'Orange Julius opens at 10:00 AM.'},
    {from:13.45,to:16.5,who:'k',text:'Last season I pulled a cardigan.'},
    {from:17.4,to:20.7,who:'m',text:'Stretch the calves. Leave the pride tight.'},
    {from:21.35,to:23.6,who:'m',text:'Three laps. One foot down.'},
    {from:23.7,to:26,who:'k',text:'I trained at the post office.'},
    {from:28.2,to:31.2,who:'m',text:'Lap one. Save something for the turn.'},
    {from:34.45,to:37.8,who:'k',text:'I have saved a very small amount.'},
    {from:39.35,to:42.7,who:'m',text:'Lap two. You took the escalator lane.'},
    {from:43.5,to:46.9,who:'k',text:'I have never taken an escalator.'},
    {from:49,to:51.9,who:'m',text:'There is no inside lane.'},
    {from:53.4,to:56.6,who:'k',text:'Lap three. I can hear the oranges.'},
    {from:57.5,to:60.5,who:'m',text:'That is your windbreaker.'},
    {from:72.5,to:75.35,who:'m',text:'A tie. After all that.'},
    {from:77.4,to:79.95,who:'k',text:'Two straws, then?'},
    {from:80.1,to:82.85,who:'m',text:'One each. No racing.'},
    {from:90.05,to:92.4,who:'k',text:'10:00 AM. It remembered.'},
    {from:93,to:95.65,who:'m',text:'I can hear the ice.'}
  ],
  draw(k){
    k.captionStyle=captions;
    const [,shot]=shots.findLast(([from])=>from<=k.t);
    shot(k);
    tape(k,{split:k.on(8,8.28)||k.on(72,72.2)});
  },
  sound(s){
    s.bed('amb_studio_room',0,96,.23);
    s.bed('faucet_run',13,26,.12);
    s.music({bpm:120,chords,parts:[pad],melody:hook},{from:0,to:8,gain:.29});
    s.music({bpm:120,chords,drums:{kick:'X...x...x...x...',clap:'....x.......x...',hat:'..x...x.'},
      drumFrom:0,drumGain:.48,parts:[pad,pulse],melody:hook},{from:8,to:60.85,gain:.37,fadeOut:.38});
    s.music({bpm:60,chords:'F#m7 Dmaj7',parts:[{...pad,length:18}],
      melody:[{voice:'bell',notes:'C#5:4 A4:4 F#4:12 -:8 D5:8',gain:.35}]},
    {from:60.75,to:72.45,gain:.36,fadeIn:.14,fadeOut:.35});
    s.music({bpm:120,chords:'Dmaj7 Aadd9 E6 F#m7',parts:[pad],melody:hook},
      {from:72,to:89.2,gain:.29,fadeOut:.63});
    s.music({bpm:90,chords:'F#m7',parts:[{...pad,length:20}],
      melody:[{voice:'bell',at:3.5,notes:'C#5:2 A4:2 F#4+C#5:9',gain:.49}]},
    {from:89,to:96,gain:.31,fadeOut:.38});
    s.q('commercial_whoosh_in',7.7,{gain:.29,rate:.75});
    s.q('commercial_pop',23.55,{gain:.24});
    for(let t=26;t<60.8;t+=.5){
      if(t>=48&&t<53)continue;
      s.q('footstep_tile',t,{gain:.22,pan:-.35,rate:1.16});
      s.q('footstep_tile',t+.19,{gain:.17,pan:.35,rate:.94});
    }
    s.q('sub_drop',61,{gain:.36});
    s.q('camera_click',72,{gain:.35});
    s.q('drawer_metal',89.45,{gain:.31,rate:.7});
    s.q('commercial_sparkle',91,{gain:.2,rate:.88});
    s.q('commercial_pop',92.5,{gain:.23,rate:.81});
  }
});
