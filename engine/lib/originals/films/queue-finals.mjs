// QUEUE FINALS. The World Championship of Standing in Line, broadcast with the
// full weight of live sport: telestrators, replays, photo finish, aerial view.
import {createCanvas} from '../browser-canvas.mjs';
import {defineFilm,ease,clamp,mix,rnd,TAU} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import * as A from './queue-finals-art.mjs';
const {NAVY,LIME,PINK,WHITE}=A;

const who=(id,name)=>({...asset(id),name});
const cast={
  m:who('character.matthew-station','Matthew'),k:who('character.kyle-station','Kyle'),
  d:who('character.grandma','Dot'),r:who('character.tv-host','Ronnie'),
  t:who('character.tin-ranger','Unit 9'),c:who('character.basil','Window 1'),
  g:who('character.greg','Fan'),v:who('character.the-visitor','Fan'),p:who('character.passenger-lounge','Fan'),y:who('character.cyclops','Fan')
};
const lines=[
  {from:.3,to:3.1,who:'r',text:'Watch the left foot. He is going to move.'},
  {from:7.4,to:10.2,who:'r',text:'Six hours in, and nothing has happened.'},
  {from:10.3,to:11.9,who:'t',text:'Magnificent.'},
  {from:20.2,to:22.8,who:'m',text:'I have a plan. I lean.'},
  {from:23,to:25.9,who:'k',text:'I also have a plan. It is worse.'},
  {from:28.4,to:31,who:'t',text:'He is leaning! Is that allowed?!'},
  {from:33.4,to:36.8,who:'r',text:'Feet: third place. Face: FIRST PLACE.'},
  {from:37.4,to:40.4,who:'k',text:'New line! I am first in it!'},
  {from:40.8,to:43.4,who:'m',text:'You can just DO that?'},
  {from:43.8,to:46.2,who:'r',text:'They are all going to the new one!'},
  {from:48.4,to:51.2,who:'t',text:'The line has now reached the sea.'},
  {from:53.4,to:56.6,who:'k',text:'Great news. I am also last!'},
  {from:57.4,to:60.2,who:'r',text:'Which leaves Dot. Alone. One step.'},
  {from:63.6,to:65.2,who:'c',text:'Wrong line.'},
  {from:68,to:69.8,who:'r',text:"Let's see that again."},
  {from:74.2,to:76,who:'m',text:'What is this line for?'},
  {from:76.2,to:78.6,who:'k',text:'No idea. We are winning.'}
];

const two=n=>String(Math.floor(n)).padStart(2,'0');
const clock=t=>`06:${two(14+t/60)}:${two(t%60)}`;
const bug=(k,note)=>A.scorebug(k,{clock:clock(k.t),note});

// Athlete with a bib.
function runner(k,id,x,y,s,num,o={}){
  k.actor(id,x,y,s,o);if(num&&!o.rot)A.bib(k,x,y,s,num);
}
function arenaBack(k,{push=0,blur=0,x=640,y=590,scale=1}={}){
  const f=()=>A.stadium(k,{x,y,scale:scale+push});blur?k.plate(f,{blur}):f();
}

// 0-3.4: the toe.
function coldOpen(k){
  const creep=k.tween(1.7,2.3,0,26,'back');
  k.cam({zoom:1+k.t*.04,y:400},()=>{
    arenaBack(k,{blur:14,y:470,scale:1.3});
    A.lane(k,{y:470});
    k.rect(840,470,16,330,WHITE);
    A.trainer(k,{x:380,y:560,scale:.92,body:'#c9cfe4',accent:'#4aa3ff'});
    A.trainer(k,{x:530+creep,y:600});
  });
  k.spot([[660+creep,480,620]],{dark:.6});
  const u=k.p(.5,1,'expoOut');
  A.slab(k,50,150,'FOOT CAM',{size:40,u});
  A.slab(k,50,216,`SPEED ${(k.t<1.7?0:.0004+creep*.00001).toFixed(4)} MPH`,{size:34,fill:NAVY,ink:WHITE,u:k.p(.8,1.3,'expoOut')});
  if(k.t>2.25)A.slab(k,640,110,'HE MOVED!',{size:74,fill:PINK,ink:WHITE,align:'center',u:k.p(2.25,2.45,'expoOut')});
  k.letterbox(2.39);
}

// 3.4-7.2: title.
function title(k){
  const t=k.t-3.4;
  place(k,'set.hype-stripes',640,720,{scale:1.05});
  k.rect(0,0,1280,720,NAVY,{alpha:.55});
  const a=ease.expoOut(clamp(t/.45)),b=ease.expoOut(clamp((t-.3)/.45));
  k.layer({x:640,y:360,scale:1+t*.025},()=>{k.layer({skew:-.18},()=>{
    k.rect(-600-(1-a)*1400,-190,1200,190,LIME);k.rect(-520+(1-b)*1400,10,1100,180,PINK);
    k.text('QUEUE',-(1-a)*1400,-38,{size:172,font:'Anton',weight:400,fill:NAVY});
    k.text('FINALS',(1-b)*1400+30,163,{size:172,font:'Anton',weight:400,fill:WHITE,stroke:NAVY,width:8});
  })});
  A.slab(k,640,610,'THE WORLD CHAMPIONSHIP OF STANDING IN LINE',{size:38,fill:WHITE,align:'center',u:k.p(4.2,4.7,'expoOut')});
  for(let i=0;i<5;i++)k.star(440+i*100,100,28*ease.back(clamp((t-1-i*.09)/.3)),LIME,{stroke:NAVY,width:4});
}

// 7.2-12: the booth.
function booth(k){
  const two_=k.t<10.2,z=two_?mix(1,1.08,k.p(7.2,10.2)):1.75;
  const x=two_?640:mix(850,880,k.p(10.2,12));
  k.cam({x,y:two_?360:215,zoom:z},()=>{
    arenaBack(k,{blur:8,y:640,scale:1.05});
    k.actor('r',410,750,1.45,{motion:two_?'present':'nod',from:7.2,emotion:'excited'});
    k.actor('t',880,750,1.45,{motion:two_?'idle':'nod',from:10.2,emotion:'warm'});
    k.layer({x:640,y:465},()=>{k.rect(-640,0,1280,200,NAVY);k.rect(-640,0,1280,12,LIME);k.layer({skew:-.22},()=>{k.rect(-170,40,340,90,PINK)});
      k.text('QF SPORT',0,108,{size:54,font:'Anton',weight:400,quiet:true})});
    for(const mx of [500,790]){k.line([[mx,467],[mx-6,425]],'#222838',9);k.ellipse(mx-8,412,20,27,'#353f57',{stroke:'#000',width:3})}
  });
  A.slab(k,60,130,two_?'RONNIE BLAST  |  39 YEARS OF SHOUTING':'UNIT 9  |  WAITED ONCE',{size:28,u:k.p(two_?7.6:10.3,two_?8.1:10.7,'expoOut')});
  bug(k,'LIVE');
}

// 12-20: the contenders.
function statCard(k,x,y,rows,start,gap=.55){
  rows.forEach((r,i)=>A.slab(k,x,y+i*62,r,{size:i?30:46,fill:i?NAVY:LIME,ink:i?WHITE:NAVY,u:k.p(start+i*gap,start+i*gap+.25,'expoOut')}));
}
function challengers(k){
  const u=k.p(12,12.5,'expoOut');
  place(k,'set.hype-stripes',640,720);k.rect(0,0,1280,720,'#1b2a8a',{alpha:.6});
  A.stadium(k,{x:640,y:900,scale:1,flash:2});k.rect(0,0,1280,720,NAVY,{alpha:.35});
  k.text('TEAM LADS',980,250,{size:120,font:'Anton',weight:400,fill:'#ffffff30'});
  k.cam({zoom:1+k.p(12,16,'linear')*.06},()=>{
    runner(k,'m',760-(1-u)*-700,830,1.55,'2',{motion:'arms-folded',emotion:'confident'});
    runner(k,'k',1060+(1-u)*900,830,1.55,'3',{motion:'celebrate',from:13.2,emotion:'excited'});
  });
  statCard(k,70,170,['MATTHEW & KYLE','LINES JOINED: 4','LINES FINISHED: 0','KNEES: FOUR'],12.3);
}
function champion(k){
  const push=k.p(16,20,'inOut');
  if(k.t<18.2){
    place(k,'set.glory-rays',640,720);
    k.cam({zoom:1+push*.1},()=>runner(k,'d',900,830,1.55,'1',{motion:'arms-folded',emotion:'deadpan'}));
    statCard(k,70,170,['DOT PLUM','REIGNING CHAMPION','IN THIS LINE SINCE 1967','HAS NEVER BLINKED'],16.1,.25);
  }else{
    k.cam({zoom:1+(k.t-18.2)*.05},()=>{place(k,'set.glory-rays',640,720,{scale:1.1});k.actor('d',640,1650,4,{emotion:'deadpan'})});
    k.spot([[640,300,560]],{dark:.7});
    k.letterbox(2.39);
    A.slab(k,640,150,'EYE CAM: NOTHING',{size:44,fill:PINK,ink:WHITE,align:'center',u:k.p(18.3,18.6,'expoOut')});
  }
}

// The track: window on the right, queue to the left.
function windowBooth(k,x,{open=1,clerk=true,sign='WINDOW 1'}={}){
  k.rr(x-150,170,300,470,14,'#2f3d8f',{stroke:NAVY,width:8});
  k.rect(x-118,232,236,250,'#bfe6ff');
  if(clerk)k.layer({clip:[x-118,232,236,250]},()=>k.actor('c',x,640,1.05,{emotion:'deadpan'}));
  if(open<1){const h=250*(1-open);k.rect(x-118,232,236,h,'#9aa6b8');for(let y=240;y<232+h;y+=22)k.rect(x-118,y,236,5,'#6b778c')}
  A.slab(k,x,202,sign,{size:32,align:'center'});
  place(k,'prop.next-please-counter',x,640,{scale:.62});
}
function queueRow(k,{matthew=true,kyle=true,others=true,lean=0,dot=true}={}){
  if(others){k.actor('g',80,600,.78,{motion:'idle'});k.actor('p',225,600,.78,{motion:'impatient'});k.actor('v',375,600,.8,{motion:'idle'})}
  if(kyle)runner(k,'k',520,605,.86,'3',{motion:k.t<26?'present':'idle',from:23,emotion:'excited'});
  if(matthew)k.layer({x:690,y:605,rot:lean},()=>runner(k,'m',0,0,.86,'2',{emotion:'confident',motion:k.t>=20&&k.t<23?'point':'idle',from:20}));
  if(dot)runner(k,'d',885,600,.82,'1',{motion:'idle',emotion:'deadpan'});
}
function trackWide(k,o={}){
  arenaBack(k,{y:540});A.lane(k,{y:500});
  windowBooth(k,1120);
  queueRow(k,o);
  A.ropes(k,[-20,200,420,640,860,1000],{y:668,h:96});
}
function plan(k){
  if(k.t<23){const u=k.p(20,23,'linear');k.cam({x:690+u*20,y:340,zoom:1.65+u*.12},()=>trackWide(k))}
  else if(k.t<26){const u=k.p(23,26,'linear');k.cam({x:520,y:340,zoom:1.75+u*.15},()=>trackWide(k))}
  else{ // slow drift along the whole line, the calm before
    k.cam({x:mix(560,720,k.p(26,28)),y:360,zoom:1.12},()=>trackWide(k));
    A.slab(k,640,130,'TENSION: UNBEARABLE',{size:48,fill:PINK,ink:WHITE,align:'center',u:k.p(26.2,26.5,'expoOut')});
  }
  bug(k,'LIVE');
}

// 28-37: the lean, then the replay.
const leanAt=t=>34*ease.inOut(clamp((t-28.3)/2.6));
function leanShot(k,{zoom=1.55,x=790,y=370}={}){
  k.cam({x,y,zoom,rot:-4},()=>{
    arenaBack(k,{blur:5,y:540});A.lane(k,{y:500});windowBooth(k,1120);
    runner(k,'k',520,605,.86,'3',{emotion:'excited',motion:'celebrate',from:28.6});
    runner(k,'d',885,600,.82,'1',{emotion:'deadpan'});
    const rot=leanAt(k.t);
    for(const [d,a] of [[.5,.14],[.25,.28]])k.plate(()=>k.layer({x:690,y:605,rot:leanAt(k.t-d)},()=>k.actor('m',0,0,.86)),{alpha:a});
    k.layer({x:690,y:605,rot},()=>k.actor('m',0,0,.86,{emotion:'confident',feet:false}));
  });
}
function lean(k){
  if(k.t<31.6){
    leanShot(k,{zoom:mix(1.5,1.85,k.p(28,31.6,'linear'))});
    A.slab(k,60,140,`LEAN ANGLE  ${leanAt(k.t).toFixed(1)}°`,{size:46,u:k.p(28.2,28.5,'expoOut')});
    bug(k,'LIVE');return;
  }
  // Replay: same moment at quarter speed with telestrator.
  const replayT=k.t<34.6?28.6+(k.t-31.6)*.75:30.85;
  k.atTime(replayT,()=>leanShot(k,{zoom:1.7}));
  k.grade('cold',.45);
  const sx=(wx,wy)=>{const a=-4*Math.PI/180,dx=(wx-790)*1.7,dy=(wy-370)*1.7;return [640+dx*Math.cos(a)-dy*Math.sin(a),360+dx*Math.sin(a)+dy*Math.cos(a)]};
  const feet=sx(690,598),r=34*Math.PI/180,face=sx(690+Math.sin(r)*298,605-Math.cos(r)*298);
  A.scribble(k,feet[0],feet[1]-18,110,48,k.p(32.6,33.4));
  if(k.t>34){A.scribble(k,face[0],face[1],90,92,k.p(34,34.8));
    k.trace([[feet[0]+70,feet[1]-60],[face[0]-40,face[1]+110]],k.p(34.8,35.3),'#ffe600',9)}
  A.slab(k,60,130,'SUPER SLOW REPLAY',{size:40,fill:PINK,ink:WHITE,u:k.p(31.7,32,'expoOut')});
  for(let i=0;i<3;i++)k.poly([[1120+i*40,100],[1120+i*40,140],[1090+i*40,120]],WHITE,{alpha:.4+.6*((Math.floor(k.t*3)+i)%3===0)});
}
function stinger(k,at){ // replay wipe: slanted slab with the logo
  const u=(k.t-at)/.7+.5;if(u<=0||u>=1)return;
  const x=mix(-1700,1500,u);
  k.layer({x,skew:-.3},()=>{k.rect(0,0,1500,720,NAVY);k.rect(-70,0,50,720,PINK);k.rect(1520,0,50,720,LIME)});
  k.text('QF',x+640,430,{size:220,font:'Anton',weight:400,fill:LIME,quiet:true});
}

// 37-46: the second line.
function newLine(k){
  if(k.t<40.6){
    k.cam({x:640,y:360,zoom:mix(1.35,1.5,k.p(37,40.6))},()=>{
      arenaBack(k,{y:540});A.lane(k,{y:500});
      const hop=k.p(37,37.5,'back');
      A.ropes(k,[330,460],{y:620,h:96});
      runner(k,'k',mix(300,640,hop),610,1,'3',{motion:'celebrate',from:37.4,emotion:'triumphant'});
    });
    A.slab(k,640,130,'LINE 2 (UNSANCTIONED)',{size:52,fill:PINK,ink:WHITE,align:'center',u:k.p(37.6,37.9,'expoOut')});
    bug(k,'BREAKING');
  }else if(k.t<43.6){
    // Dolly zoom on Matthew as the sport collapses.
    const u=ease.inOut(clamp((k.t-40.7)/2.6));
    k.stage3d(k.vertigo(u,{from:1100,to:470}),[
      {z:2000,draw:()=>{A.stadium(k,{x:640,y:800,scale:3});k.rect(-2400,680,6200,1400,'#8c2f23');A.lane(k,{y:680,x0:-2400,x1:3800});
        for(let i=0;i<9;i++)if(i!==4)A.ropes(k,[i*300-560,i*300-360],{y:760,h:110})}},
      {z:1000,draw:()=>{runner(k,'m',640,1120,2,null,{emotion:'nervous',motion:'shy',from:40.6})}}
    ]);
    k.vignette(.6);bug(k,'BREAKING');
  }else{
    const run=k.p(43.6,46.6,'inOut');
    k.cam({x:640,y:360,zoom:1.05,shake:4},()=>{
      arenaBack(k,{y:540});A.lane(k,{y:500});windowBooth(k,1150,{clerk:true});
      ['y','v','p','g'].forEach((id,i)=>{const u=clamp(run*1.8-i*.22),x=mix(900-i*150,110+i*135,ease.inOut(u));
        k.actor(id,x,600-Math.abs(Math.sin(u*14))*24,.78,{motion:u<1?'carry':'idle'})});
      runner(k,'k',110-20,625,.9,'3',{motion:'celebrate',from:43.6,emotion:'triumphant'});
      for(let i=0;i<5;i++){const u=clamp(run*1.5-i*.1);place(k,'creature.goose-waddle',mix(1400,620+i*70,u),650-Math.abs(Math.sin(u*30+i))*10,{scale:.55,flip:true})}
      runner(k,'d',935,600,.82,'1',{emotion:'deadpan'});
    });
    for(let i=0;i<14;i++){const y=120+rnd(i,3)*380,x=1400-((k.t*2200+rnd(i,4)*1800)%1800);k.line([[x,y],[x+220,y]],'#ffffff55',5)}
    bug(k,'BREAKING');
  }
}

// 46-57: aerial view.
const PATH=A.spiralPath(1500);
const SHIRTS=['#4aa3ff','#ff2e7e','#d8ff3a','#ffb03a','#ffffff','#7a5cff','#3ddc97','#c23b33'];
const HAIR=['#5a3a22','#1d1a1a','#d9b25a','#9aa0a8','#8a3b20'];
function aerial(k){
  const t=k.t-46,n=Math.floor(Math.min(1500,6+1494*ease.inOut(clamp(t/8.2))**1.6));
  const R=110+88/TAU*Math.sqrt(2*34*n/(88/TAU));
  const home=k.t>=54.2,z0=Math.min(3,330/(R+40));
  const zoom=home?mix(z0,2.6,ease.inOut(clamp((k.t-54.2)/1.3))):z0;
  const rot=home?mix(54.2-46,8.2,1)*.11:t*.11;
  const focus=ease.inOut(clamp((k.t-54.2)/1.3)),fx_=110*focus,fy=-10*focus;
  k.bg('#8c2f23');
  k.layer({x:640,y:350,scale:zoom,rot:rot*180/Math.PI*(1-focus)},()=>{k.layer({x:-fx_,y:-fy},()=>{
    for(let i=14;i>0;i--)k.circle(0,0,i*130,i%2?'#a63d29':'#b84a2f');
    // the coast, far out
    if(zoom<.8){k.circle(0,0,2400,null,{stroke:'#1f8fbd',width:1000});k.circle(0,0,1900,null,{stroke:'#f0d9a0',width:90})}
    for(let i=n-1;i>=0;i--){const p=PATH[i],step=Math.sin(k.t*6+i*.7)*1.5;
      A.topDown(k,p.x+step,p.y,i?14:19,{rot:p.a,shirt:i?SHIRTS[(i*7)%8]:'#bfe0ff',hair:HAIR[(i*3)%5]})}
    // the tail hooks back in to the front
    if(k.t>52.8){const e=PATH[1499];const u=ease.inOut(clamp((k.t-52.8)/1.4));
      for(let i=1;i<60;i++){const q=i/60;if(q>u)break;const x=mix(e.x,145,q),y=mix(e.y,-2,q);A.topDown(k,x,y,13,{shirt:SHIRTS[(i*5)%8],hair:HAIR[i%5],rot:Math.PI})}
      if(u>.98){A.topDown(k,145,-2,19,{rot:Math.PI,shirt:'#bfe0ff',hair:'#5a3a22'})}}
  })});
  // labels pinned through the moving camera
  const at=(x,y)=>{const a=rot*(1-focus),dx=(x-fx_)*zoom,dy=(y-fy)*zoom;return [640+dx*Math.cos(a)-dy*Math.sin(a),350+dx*Math.sin(a)+dy*Math.cos(a)]};
  if(k.t<51||k.t>54.6){const [x,y]=at(110,0);k.circle(x,y,36+4*Math.sin(k.t*8),null,{stroke:LIME,width:6});
    A.slab(k,x+(focus>.5?0:44),y-(focus>.5?92:56),'KYLE',{size:36,align:focus>.5?'center':'left'})}
  if(k.t>55.2){const [x,y]=at(145,-2);k.circle(x,y,58+4*Math.sin(k.t*8+2),null,{stroke:PINK,width:7});A.slab(k,x+20,y+112,'ALSO KYLE',{size:36,fill:PINK,ink:WHITE,u:k.p(55.2,55.5,'expoOut')})}
  A.slab(k,50,120,'BLIMP CAM',{size:40,u:k.p(46.2,46.5,'expoOut')});
  const count=k.t<54?Math.floor(6*Math.pow(40000000/6,clamp(t/8))):40000000;
  A.slab(k,50,184,`IN LINE 2:  ${count.toLocaleString('en-US')}`,{size:34,fill:NAVY,ink:WHITE,u:k.p(46.5,46.8,'expoOut')});
  k.vignette(.45);bug(k,'AERIAL');
}

// 57-67: Dot's last step.
function lastStep(k){
  if(k.t<60.4){ // slow orbit, held breath
    const u=k.p(57,60.4,'linear');
    k.stage3d({x:mix(560,720,u),y:360,z:mix(0,220,u),focus:1000,aperture:30},[
      {z:2000,draw:()=>{A.stadium(k,{x:640,y:760,scale:2,flash:3});A.lane(k,{y:690,x0:-1800,x1:3200})}},
      {z:1000,draw:()=>{runner(k,'d',640,690,1.25,'1',{emotion:'deadpan'})}},
      {z:620,draw:()=>A.ropes(k,[120,460,800,1140],{y:760,h:190})}
    ]);
    k.letterbox(mix(1.78,2.39,k.p(57,58)));return;
  }
  if(k.t<61.9){ // the step, then photo finish
    k.cam({x:640,y:380,zoom:1.1},()=>{
      arenaBack(k,{blur:12,y:500,scale:1.2});A.lane(k,{y:470});
      k.rect(800,470,16,330,WHITE);
      const step=ease.inOut(clamp((k.t-60.6)/1.3));
      A.trainer(k,{x:mix(250,575,step),y:600-Math.sin(step*Math.PI)*170,body:'#c9a06a',accent:'#7a2430'});
    });
    A.slab(k,60,140,'THE STEP',{size:52,u:k.p(60.5,60.8,'expoOut')});
    k.grade('golden',.5);k.letterbox(2.39);return;
  }
  if(k.t<63.4){photoFinish(k);return}
  if(k.t<65.6){ // the window
    k.cam({x:k.t<63.9?820:1085,y:k.t<63.9?360:340,zoom:k.t<63.9?1.3:2.1},()=>{
      arenaBack(k,{blur:4,y:540});A.lane(k,{y:500});
      windowBooth(k,1100,{open:k.p(63.4,63.8,'back')});
      runner(k,'d',850,610,.92,'1',{emotion:'deadpan'});
    });
    bug(k,'LIVE');return;
  }
  // Dot's face.
  k.cam({zoom:1+(k.t-65.6)*.07},()=>{place(k,'set.confession-spotlight',640,720,{scale:1.1});k.actor('d',640,1700,4.2,{emotion:k.t<66.6?'deadpan':'angry'})});
  k.grade('bleach',.6);
  A.slab(k,640,550,'61 YEARS',{size:56,fill:PINK,ink:WHITE,align:'center',u:k.p(66.2,66.5,'expoOut')});
  k.letterbox(2.39);
}
let strip;
function photoFinish(k){
  // A real slit-scan look: the champion's picture smeared in vertical slices.
  strip??=createCanvas(1280,720);
  const x=strip.getContext('2d');x.clearRect(0,0,1280,720);
  k.into(x,()=>k.actor('d',640,660,1.55,{shadow:false,emotion:'deadpan'}));
  k.bg('#2a2a30');for(let i=0;i<1280;i+=16)k.rect(i,0,8,720,'#33333b');
  const c=k.ctx;
  for(let y=80;y<690;y+=6){const off=(1-clamp((y-80)/600))*260+Math.sin(y*.05)*40;
    c.drawImage(strip,0,y,1280,6,-off*.5-60,y,1280+off,6);
    if(y%18===0){c.globalAlpha=.3;c.drawImage(strip,360,y,560,6,40,y,360,6);c.globalAlpha=1}}
  k.grade('noir',.7);
  k.rect(742,0,5,720,'#ff2020');
  A.slab(k,60,140,'PHOTO FINISH',{size:56,u:k.p(61.9,62.05,'expoOut')});
  A.slab(k,790,200,'1st (ONLY)',{size:42,fill:PINK,ink:WHITE});
  k.text('61 years and .003 sec',990,290,{size:24,font:'DejaVu Sans Mono',fill:WHITE});
}

// 67-73.6: replay of the worst moment, then the results.
function again(k){
  if(k.t<70.8){
    const slow=63.5+clamp((k.t-68)/3)*.7;
    k.atTime(slow,()=>k.cam({x:1100,y:300,zoom:mix(2.4,2.9,clamp((slow-63.5)/.7))},()=>{
      arenaBack(k,{blur:4,y:540});windowBooth(k,1100);}));
    k.grade('cold',.5);
    A.slab(k,60,130,'REPLAY x0.01',{size:44,fill:PINK,ink:WHITE});
    A.scribble(k,640,355,200,170,k.p(68.6,69.5));
    if(k.t>69.7)A.slab(k,640,620,'"WRONG."',{size:76,align:'center',u:k.p(69.7,69.9,'expoOut')});
    return;
  }
  place(k,'set.hype-stripes',640,720);k.rect(0,0,1280,720,NAVY,{alpha:.7});
  A.slab(k,640,110,'OFFICIAL RESULTS',{size:64,align:'center',u:k.p(70.8,71.1,'expoOut')});
  [['GOLD','NOBODY'],['SILVER','A GOOSE'],['BRONZE','ALSO NOBODY'],['KYLE','1st AND 40,000,000th']].forEach(([a,b],i)=>{
    const u=k.p(70.9+i*.2,71.2+i*.2,'expoOut');
    A.slab(k,250,240+i*90,a,{size:44,fill:[ '#ffd23f','#d5dbe6','#d99a5b',PINK][i],u});
    A.slab(k,540,240+i*90,b,{size:44,fill:WHITE,u});
  });
  place(k,'creature.goose-waddle',1090,430,{scale:.9,flip:true});
}
// 73.6-end: still in line.
function tag(k){
  k.cam({x:620,y:420,zoom:mix(1.7,1.55,k.p(73.6,79))},()=>{
    arenaBack(k,{y:540,x:640});A.lane(k,{y:500});
    runner(k,'m',690,605,.86,'2',{emotion:'nervous',motion:'idle'});
    runner(k,'k',540,605,.86,'3',{emotion:'triumphant',motion:k.t>76.2?'celebrate':'idle',from:76.2});
    place(k,'creature.goose-waddle',840,610,{scale:.8,flip:true});
    A.ropes(k,[300,520,740,960],{y:668,h:96});
  });
  k.grade('night',.45);
  k.fade(78.8,79.5,{out:true});
}

export default defineFilm({
  id:'queue-finals',title:'QUEUE FINALS',tagline:'Nothing moves. Everything is at stake.',seconds:79.6,cast,lines,
  draw(k){
    k.captionStyle={bg:'#0b1240e8',accent:'#d8ff3a',fill:'#ffffff'};
    const t=k.t;
    if(t<3.4)coldOpen(k);else if(t<7.2)title(k);else if(t<12)booth(k);
    else if(t<16)challengers(k);else if(t<20)champion(k);else if(t<28)plan(k);
    else if(t<37)lean(k);else if(t<46)newLine(k);else if(t<57)aerial(k);
    else if(t<67.4)lastStep(k);else if(t<73.6)again(k);else tag(k);
    for(const at of [3.4,7.2,12,20,31.6,37,46,57,67.4,73.6])stinger(k,at);
  },
  sound(s){
    const theme=asset('music.jingle-brass-parade').tune,wait=asset('music.gameshow-thinking').tune;
    s.bed('amb_arena_crowd',0,61,.5);s.bed('amb_arena_crowd',67.4,79.5,.4);
    s.music(theme,{from:3.4,to:12,gain:.5});
    s.music(wait,{from:12,to:28,gain:.42});
    s.music(asset('music.action-ostinato').tune,{from:28,to:31.6,gain:.45});
    s.music(wait,{from:31.6,to:37,gain:.4});
    s.music(asset('music.action-ostinato').tune,{from:37,to:54.2,gain:.45});
    s.music(asset('music.epic-triumph').tune,{from:57,to:61.9,gain:.45});
    s.music(theme,{from:70.8,to:74,gain:.45});
    s.music(wait,{from:73.8,to:79.5,gain:.35,fadeOut:1});
    for(const at of [3.4,7.2,12,20,31.6,37,46,57,67.4,73.6])s.q('whoosh_fast',at-.3,{gain:.5});
    s.q('riser_short',.6,{gain:.4});s.q('footstep_tile',2,{gain:.6,rate:.7});s.q('crowd_oooh',2.5,{gain:.6});
    s.q('impact_boom',3.45,{gain:.45});s.q('impact_thud',3.75,{gain:.5});
    for(const at of [12.3,16.2,18.3])s.q('impact_slap',at,{gain:.4});
    s.q('whistle_blow',20,{gain:.3});
    s.q('crowd_gasp',28.6,{gain:.6});s.q('riser_short',29.8,{gain:.4});
    for(const at of [32.6,34,34.8])s.q('chair_scrape',at,{gain:.2,rate:1.8});
    s.q('crowd_oooh',34.9,{gain:.5});
    s.q('gameshow_buzzer',37.5,{gain:.45});s.q('crowd_gasp',40.7,{gain:.55});s.q('sub_drop',41,{gain:.45});
    for(let i=0;i<14;i++)s.q('footstep_wood',43.7+i*.19,{gain:.35,pan:Math.sin(i)*.6});
    for(const at of [44.2,45.1])s.q('goose_honk',at,{gain:.4});
    s.q('riser_long',50,{gain:.35});s.q('music_comedy_punctuation',55.3,{gain:.6});s.q('crowd_laugh',55.5,{gain:.35});
    s.q('impact_boom',61.75,{gain:.45});for(const at of [61.95,62.2,62.45])s.q('camera_click',at,{gain:.6});
    s.q('door_locked_rattle',63.4,{gain:.4});s.q('music_sad_trombone',65.8,{gain:.45});
    s.q('crowd_groan',66.5,{gain:.55});s.q('crowd_oooh',69.7,{gain:.45,rate:.7});
    for(let i=0;i<4;i++)s.q('commercial_pop',70.9+i*.2,{gain:.45});
    s.q('goose_honk',78.4,{gain:.5});
  }
});
