// I AGREE: a RizzTV Original in glorious technicolor. The Terms and Conditions would like a word, set to music.
import {createCanvas} from '../browser-canvas.mjs';
import {defineFilm,rig,clamp,mix,rnd,ease,TAU} from '../cine.mjs';
import * as CO from '../../shows/carry-on/world.mjs';
import * as CO1 from '../../shows/carry-on/ep1-art.mjs';
import * as S2 from '../../substandard-art2.mjs';
import * as S3 from '../../substandard-art3.mjs';
import * as A from './i-agree-art.mjs';
const {GOLD,CREAM,INK,hop}=A;

// ---- choreography: two-beat loops, so every accent lands on the beat at 120 bpm ----
const pose=(at,lw,rw,la=[0,0],ra=[0,0],head=0)=>({at,left_wrist:lw,right_wrist:rw,left_ankle:la,right_ankle:ra,head_angle:head});
const clip=(id,keys,duration=1)=>({id,name:id,duration,loop:true,footPlant:false,keys});
const motions=[
  clip('kicks',[pose(0,[-300,-250],[300,-250],[0,0],[170,-230],-6),pose(.25,[-250,-200],[250,-200]),pose(.5,[-300,-250],[300,-250],[-170,-230],[0,0],6),pose(.75,[-250,-200],[250,-200]),pose(1,[-300,-250],[300,-250],[0,0],[170,-230],-6)]),
  clip('vee',[pose(0,[-230,-520],[230,-520],[-50,0],[50,0]),pose(.5,[-330,-230],[330,-230]),pose(1,[-230,-520],[230,-520],[-50,0],[50,0])]),
  clip('sway',[pose(0,[-320,-330],[30,-470],[0,0],[40,-30],-12),pose(.5,[-30,-470],[320,-330],[-40,-30],[0,0],12),pose(1,[-320,-330],[30,-470],[0,0],[40,-30],-12)]),
  clip('croon',[pose(0,[-60,-260],[260,-380],[0,0],[0,0],-8),pose(.5,[-90,-250],[300,-440],[0,0],[0,0],9),pose(1,[-60,-260],[260,-380],[0,0],[0,0],-8)],4)
];
const cast={
  m:CO.cast.m,k:CO.cast.k,
  t:{name:'Terms',emotion:'warm',rig:rig('2001_tall_robot_service_butler')},
  c:{name:'Conditions',emotion:'warm',rig:rig('2049_average_robot_medical')},
  w:{name:'Clause 7',rig:rig('2015_petite_robot_toy_windup')},
  o:{name:'Clause 8',rig:rig('2073_plussize_robot_cassette_futurism')},
  g:{name:'Clause 12',rig:rig('2215_stocky_alien_grey')},
  r:{name:'Clause 13',rig:rig('2287_tall_alien_reptilian_diplomat')}
};
const CHORUS=['w','g','o','r','w','g','o','r'];

// ---- the songs: syllable~note~sixteenths. A trailing "-" joins to the next syllable. ----
const SONGS=[
  [16,'t','Wait!~G5~6 Be-~E5~2 fore~F5~4 you~G5~4 click~C6~4 that~B5~4 thing,~A5~8'],
  [20,'t','Let~F5~4 us~G5~4 tell~A5~4 you~F5~4 ev-~D5~4 ery-~E5~2 thing!~G5~10'],
  [24,'t','We~E5~2 are~F5~2 for-~G5~6 ty~E5~2 pa-~G5~2 ges~A5~2 long,~C6~12 ~-~4'],
  [28,'t','So~A5~4 we~G5~2 put~F5~4 us~E5~2 in~D5~4 a~B4~4 song!~C5~8 ~-~4'],
  [36,'c','Sec-~D5~4 tion~F5~2 nine~A5~6 con-~G5~2 cerns~F5~2 the~E5~4 geese,~D5~8 ~-~4'],
  [40,'c','You~A4~4 have~D5~2 grant-~F5~4 ed~E5~2 them~D5~4 a~C#5~4 lease;~E5~8 ~-~4'],
  [44,'c','They~F5~4 may~G5~4 move~A5~4 in~F5~4 when~G5~4 they~E5~4 please,~C5~8'],
  [48,'c','Bring-~Bb5~4 ing~A5~4 cou-~G5~4 sins~F5~4 and~E5~4 their~C#5~4 cheese!~D5~8'],
  [52,'t','Round~A5~4 and~F5~4 round~A5~4 the~F5~4 clau-~C6~6 ses~Bb5~2 go,~A5~8'],
  [56,'t','High~G5~4 a-~E5~2 bove~G5~6 and~E5~4 down~Bb5~4 be-~G5~4 low,~F5~8'],
  [60,'t','We~C5~2 may~D5~2 keep~F5~4 your~A5~4 name,~C6~4 your~A5~4 shoe,~G5~8 ~-~4'],
  [64,'t','And~F5~2 an-~G5~2 y~A5~4 Kyle~D6~8 at-~C6~2 tached~A5~6 to~G5~4 you!~F5~4'],
  [74,'c','We~E5~4 may~A5~4 bill~C6~4 you~B5~4 from~A5~4 the~G5~4 moon,~E5~8'],
  [78,'c','We~F5~4 may~A5~4 bor-~C6~4 row~A5~4 your~G5~4 best~F5~4 spoon,~A5~8'],
  [82,'c',"We're~G5~2 a~A5~2 bore,~C6~4 or~B5~4 so~A5~4 it's~G5~4 said,~E5~8 ~-~4"],
  [86,'c','But~D5~4 all~E5~4 we~G5~4 want~B5~4 is~D6~4 to~B5~2 be~A5~2 read.~C6~8'],
  [94,'t','He~C5~4 is~E5~4 read-~G5~4 ing!~C6~4 Hear~A5~4 him~B5~4 read!~C6~8'],
  [108,'t','Sec-~D5~4 tion~F5~2 nine~A5~6 con-~G5~2 cerns~F5~2 the~E5~4 geese!~D5~8 ~-~4']
].map(([from,who,src])=>{let at=0;const syl=src.split(' ').map(s=>{const [text,note,len]=s.split('~'),o={text:text.replace(/-$/,''),join:text.endsWith('-'),note,len:+len,at:from+at*.125};at+=+len;return o});
  if(at!==32)throw Error(`Song line at ${from} is ${at} sixteenths`);
  const sung=syl.filter(s=>s.note!=='-');return {from,to:from+4,who,syl:sung,notes:syl.map(s=>`${s.note}:${s.len}`).join(' '),text:sung.map(s=>s.text+(s.join?'':' ')).join('').trim()}});

const spoken=[
  [.2,2.8,'m','Watch me not read this.'],[3,5.8,'k','Do it with your eyes shut!'],[6,7.7,'m','Way ahead of you.'],
  [32,34,'m','Is there a short version?'],[34.1,36,'t','This IS the short one.'],
  [71,73.8,'k','I agreed to the popcorn!'],[90.3,93.3,'m',"Give me that. I'll read it."],
  [98.2,101,'m','Done. I do NOT agree.'],[101.3,103.8,'t','Then... there is no show.'],
  [104.3,105.9,'m','I saved us.'],[106.1,108,'k','I agreed ages ago!'],
  [115.3,117.8,'m','Kyle. READ it. Please.']
].map(([from,to,who,text])=>({from,to,who,text}));
const lines=[...spoken,...SONGS.map(s=>({from:s.from,to:s.to,who:s.who,text:s.text,hidden:true}))].sort((a,b)=>a.from-b.from);

// Lyrics with the ball: it lands on each syllable exactly as the note starts.
function lyrics(k){
  const s=SONGS.find(s=>k.t>=s.from&&k.t<s.to);if(!s)return;
  const size=42,st={size,font:'Gelasio',weight:700,italic:true};let str='';const marks=s.syl.map(y=>{const a=str.length;str+=y.text;const b=str.length;if(!y.join)str+=' ';return [a,b]});str=str.trim();
  const w=k.measure(str,st),x0=640-w/2,y=664;
  k.rr(x0-36,y-48,w+72,70,35,'#12061fd8',{stroke:GOLD,width:3});
  k.text(str,x0,y,{...st,fill:'#fff',align:'left',quiet:true});
  let cur=-1;s.syl.forEach((q,i)=>{if(k.t>=q.at)cur=i});
  if(cur>=0){const c=k.ctx;c.save();c.beginPath();c.rect(0,y-60,x0+k.measure(str.slice(0,marks[cur][1]),st)+2,90);c.clip();k.text(str,x0,y,{...st,fill:'#ffd23f',align:'left',quiet:true});c.restore()}
  const cx=i=>x0+(k.measure(str.slice(0,marks[i][0]),st)+k.measure(str.slice(0,marks[i][1]),st))/2;
  const nx=Math.min(cur+1,s.syl.length-1),a=cur<0?s.from-.4:s.syl[cur].at,b=cur<0?s.from:cur+1<s.syl.length?s.syl[cur+1].at:s.to,u=clamp((k.t-a)/(b-a));
  const bx=cur<0?mix(x0-30,cx(0),u):mix(cx(cur),cx(nx),u),by=y-44-Math.sin(u*Math.PI)*Math.min(52,24+(b-a)*40);
  k.circle(bx,by,11,k.rad(bx-4,by-4,15,'#fff','#ff3d6e','#8a0f35'),{stroke:'#fff',width:2});
}

// ---- staging helpers ----
let mirrorBuf;
// Draw fn, then draw it again upside down in the black glass floor.
function mirrored(k,fn,floorY,alpha=.3){
  const main=k.ctx,cv=main.canvas,m=main.getTransform(),s=Math.hypot(m.a,m.b);
  if(!mirrorBuf||mirrorBuf.width!==cv.width||mirrorBuf.height!==cv.height)mirrorBuf=createCanvas(cv.width,cv.height);
  const x=mirrorBuf.getContext('2d');x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,cv.width,cv.height);x.setTransform(m);k.into(x,fn);
  main.save();main.setTransform(1,0,0,1,0,0);main.beginPath();main.rect(0,floorY*s,cv.width,cv.height);main.clip();main.globalAlpha=alpha;main.translate(0,2*floorY*s);main.scale(1,-1);main.drawImage(mirrorBuf,0,0);main.restore();
  main.save();main.setTransform(1,0,0,1,0,0);main.drawImage(mirrorBuf,0,0);main.restore();
}
// A soundstage shot: the set and company share one crane camera.
function stage(k,{x=640,y=360,zoom=1,rot=0,sky,floorY=560}={},company,behind){
  const cam={x,y,zoom,rot},fy=360+(floorY-y)*zoom;
  k.cam(cam,()=>{A.backdrop(k,{sky,floorY});behind?.();A.floor(k,floorY)});
  mirrored(k,()=>k.cam(cam,company),fy);
}
const dancer=(k,id,x,y,s,motion,from=0,o={})=>k.actor(id,x,y+hop(k.t,o.h??14),s,{motion,from,feet:false,emotion:'warm',...o});
function chorusLine(k,y,s,motion,{n=8,x0=120,dx=149,from=16,skip=[]}={}){
  for(let i=0;i<n;i++){if(skip.includes(i))continue;dancer(k,CHORUS[i%8],x0+i*dx,y,s,motion,from,{flip:motion==='sway'&&i%2===1,h:20})}
}
const goose=(k,x,y,s,i=0,{hat=false,flip=false}={})=>{const b=Math.floor(k.t*2),side=(b+i)%2?1:-1;k.art(hat?S3.hatGoose():S2.gooseSwim(),x,y+hop(k.t,30),{scale:s*.74,flip,rot:side*6*(1-(k.t*2%1))})};
const hats=(k,x,y,s)=>A.topHat(k,x,y+hop(k.t,14)-368*s,s*.42);

// ---- scenes ----
const home=(k,extra)=>{k.art(CO1.cottage(),640,720);extra?.()};
function laptop(k,x,y,s=1){k.layer({x,y,scale:s},()=>{k.rr(-150,-200,300,190,14,'#3b4055',{stroke:INK,width:5});k.rr(-134,-184,268,158,6,'#8d96b8');k.circle(0,-105,26,'#f7f4ec');k.rr(-190,-12,380,26,8,'#c9ced9',{stroke:INK,width:4})})}
function hook(k){
  const u=k.p(0,3,'linear');k.cam({x:640,y:mix(440,510,u),zoom:mix(1.05,1.3,u)},()=>{A.agreeScreen(k,{glow:.35+.25*Math.sin(k.t*6)});A.finger(k,mix(860,760,ease.out(clamp(k.t/2.4)))+Math.sin(k.t*9)*3,mix(640,575,ease.out(clamp(k.t/2.4))),.8)});
}
function couch(k){
  home(k,()=>{const push=k.p(3,6,'inOut');k.cam({x:640,y:mix(360,390,push),zoom:mix(1,1.12,push)},()=>{
    k.actor('m',370,800,1.4,{motion:'present',from:3,emotion:'confident',gaze:'camera'});k.actor('k',910,800,1.4,{motion:k.t>3.2?'celebrate':'idle',from:3,emotion:'excited'});
    laptop(k,640,610,1)})});
  k.grade('technicolor',.7);
}
function eyesShut(k){
  const u=k.p(6,7.7,'linear');
  home(k);k.plate(()=>k.art(CO1.cottage(),640,720),{blur:8});
  k.cam({x:640,y:330,zoom:1+u*.16,rot:-u*3},()=>k.actor('m',640,1560,3.6,{emotion:'confident',motion:'idle'}));
  k.grade('technicolor',.7);
}
function thePress(k){
  const u=ease.in(clamp((k.t-7.7)/.9));
  k.cam({x:640,y:mix(510,560,u),zoom:mix(1.3,1.7,u)},()=>{A.agreeScreen(k,{glow:u});A.finger(k,mix(790,700,u),mix(640,545,u),.75)});
  if(k.t>=8.6){k.text('WAIT!',640,300,{size:230,font:'Archivo Black',weight:400,fill:CREAM,stroke:'#b3122f',width:26,scale:ease.back(clamp((k.t-8.6)/.35)),quiet:true})}
}
// Overture: the curtain parts on the marquee, then the crane comes down to the staircase.
function titles(k){
  const open=ease.inOut(clamp((k.t-10)/1.6)),down=ease.inOut(clamp((k.t-14)/2));
  k.cam({x:640,y:360+down*560,zoom:1},()=>{
    k.rect(-200,-200,1700,1900,k.lin(0,0,0,1280,'#1b0b45','#8a1f6c','#ff9d5c'));
    A.backdrop(k,{floorY:1480});
    for(const [x,d] of [[220,-1],[1060,1]])A.beam(k,x,640+Math.sin(k.t*1.6+d)*330,560,{alpha:.3,w:150});
    k.rr(170,110,940,440,30,'#2a0a3ad0',{stroke:GOLD,width:10});A.bulbs(k,192,132,896,396);
    k.text('RizzTV presents',640,200,{size:34,font:'Cardo',italic:true,weight:400,fill:CREAM});
    k.kinetic('I AGREE',640,372,{start:11,stagger:.14,by:'char',style:'drop',size:176,font:'Archivo Black',weight:400,fill:'#ffd23f',stroke:'#b3122f',width:18});
    k.text('a musical in Glorious Technicolor',640,438,{size:38,font:'Cardo',italic:true,weight:400,fill:CREAM,alpha:k.p(12.2,12.6)});
    k.text('with MATTHEW · KYLE · THE TERMS · THE CONDITIONS',640,494,{size:26,weight:800,fill:'#ffb6d0',alpha:k.p(12.4,12.8),max:840});
    for(let i=0;i<6;i++)goose(k,mix(-200,150+i*195,ease.out(clamp((k.t-13)/1.4))),1215,.45,i,{hat:i%2===0});
  });
  A.curtain(k,open);A.valance(k);
}
// Number one: Terms descends the staircase.
function stairs(k){
  for(let i=0;i<8;i++){const w=300+i*86,y=300+i*34;k.rr(640-w/2,y,w,36,6,k.lin(0,y,0,y+36,'#ffd9e6','#b0407a'),{stroke:GOLD,width:4})}
}
function descend(k){
  const u=clamp((k.t-16)/3),step=Math.min(7,Math.floor(u*8));
  stage(k,{y:mix(300,390,ease.inOut(u)),zoom:mix(1,1.12,u)},()=>{
    stairs(k);
    for(let i=0;i<6;i++){const d=i<3?-1:1,j=i%3;dancer(k,CHORUS[i],640+d*(260+j*125),430+j*65,.55+j*.04,'vee',16)}
    dancer(k,'t',640,mix(305,575,step/7),.95,k.t<19?'sway':'vee',16,{h:8});
  });
  A.beam(k,640,640,600,{w:190,alpha:.3});A.footlights(k,718);k.grade('technicolor');
}
function kickWide(k){
  const u=k.p(19,22,'inOut');
  stage(k,{y:mix(440,380,u),zoom:mix(1.18,1,u)},()=>{chorusLine(k,470,.55,'sway',{x0:145,dx:142});dancer(k,'t',470,600,.9,'vee');dancer(k,'c',810,600,.9,'vee')});
  A.beam(k,120,470,600);A.beam(k,1160,810,600,{color:'#ffd0f0'});k.grade('technicolor');
}
function closeTerms(k){
  stage(k,{x:640,y:360,zoom:1,sky:['#06244a','#0c7a8a','#ffd27a']},()=>{chorusLine(k,520,.6,'vee',{x0:80,dx:160,skip:[3,4]});dancer(k,'t',640,1010,2.1,'sway',16,{h:22})});
  A.valance(k);k.grade('technicolor',.8);
}
function lowKicks(k){
  const u=k.p(24,27,'linear');
  stage(k,{x:mix(520,760,u),y:400,zoom:1.3,rot:mix(-4,4,u),floorY:590,sky:['#3b0a2e','#d1345b','#ffd166']},()=>chorusLine(k,590,.86,'kicks',{n:8,x0:40,dx:170}));
  k.grade('technicolor');
}
function lads(k){
  stage(k,{zoom:1.08,y:380},()=>{chorusLine(k,465,.45,'kicks',{n:8,x0:140,dx:143});
    k.actor('m',430,690,1.15,{motion:'skeptical',from:27,emotion:'suspicious',gaze:'camera'});dancer(k,'k',860,690,1.15,'vee',16,{emotion:'excited',h:26})});
  k.grade('technicolor',.7);
}
function unroll(k){
  const u=k.p(28,32,'inOut');
  stage(k,{y:mix(420,300,u),zoom:mix(1.2,.92,u)},()=>{chorusLine(k,520,.55,'vee',{x0:100,dx:154,skip:[3,4]});
    A.parchment(k,640,mix(520,-20,ease.out(clamp((k.t-28)/2.5))),270,mix(60,570,ease.out(clamp((k.t-28)/2.5))),{title:'FORTY PAGES'});
    dancer(k,'t',420,610,.92,'vee');dancer(k,'c',860,610,.92,'vee')});
  A.footlights(k,718);k.grade('technicolor');
}
// The short version: a dolly zoom as the paper keeps coming.
function shortVersion(k){
  const u=ease.inOut(clamp((k.t-32)/2));
  k.stage3d({...k.vertigo(u,{from:1000,to:470})},[
    {z:1800,draw:()=>k.layer({x:640,y:360,scale:3},()=>k.layer({x:-640,y:-360},()=>{A.backdrop(k,{floorY:520});A.floor(k,520);for(const x of [240,1040])A.parchment(k,x,60,190,460,{title:'MORE'})}))},
    {z:1000,draw:()=>k.actor('m',640,990,2,{motion:'concerned',from:32,emotion:'nervous'})}]);
  k.grade('technicolor',.7);
}
function shortOne(k){
  stage(k,{y:360,zoom:1},()=>{k.actor('t',330,690,1.35,{motion:'present',from:34,emotion:'deadpan'});
    const len=mix(40,900,ease.in(clamp((k.t-34.1)/1.4)));A.parchment(k,780,60,300,Math.min(len,560),{title:'SHORT VERSION'});
    if(len>560)k.rect(630,610,300,Math.min(130,len-560),'#fff8e4',{stroke:'#8a6a34',width:3})});
  k.grade('technicolor',.7);
}
// Number two: the geese of section nine.
const GOOSE_SKY=['#043b36','#1f9e78','#ffe08a'];
function gooseSolo(k){
  stage(k,{y:mix(400,350,k.p(36,40)),zoom:1.05,sky:GOOSE_SKY},()=>{dancer(k,'c',410,630,1.2,'sway',36,{h:12});goose(k,840,610,1.1,0,{hat:true,flip:true});for(let i=0;i<4;i++)goose(k,[70,200,1110,1230][i],540,.45,i+1,{flip:i>1})});
  k.spot([[410,400,330],[830,450,330]],{dark:.55});k.grade('technicolor',.8);
}
function gooseLine(k){
  stage(k,{x:mix(560,720,k.p(40,44,'linear')),sky:GOOSE_SKY,zoom:1.05,y:380},()=>{
    for(let i=0;i<9;i++)goose(k,i*170-20,480,.55,i);
    for(let i=0;i<6;i++)goose(k,i*260-40,610,.8,i+1,{hat:i%2===1});
    A.parchment(k,640,80,210,160,{title:'LEASE'});k.text('signed: M.',640,200,{size:26,font:'Cardo',italic:true,fill:'#1a2c8a',quiet:true})});
  k.grade('technicolor');
}
function gooseSplit(k){
  const panel=(x0,x1,fn)=>({pts:[[x0+50,0],[x1+50,0],[x1-50,720],[x0-50,720]],draw:fn});
  k.split([
    panel(-60,427,()=>{k.art(CO1.cottage(),440,720);goose(k,160,560,1,0);k.art(S2.ham(),300,640,{scale:1.5})}),
    panel(427,854,()=>{A.backdrop(k,{sky:GOOSE_SKY});A.floor(k,560);k.actor('k',640,720,1.3,{motion:'celebrate',from:44,emotion:'excited'});goose(k,540,690,.55,1);goose(k,750,690,.55,2,{flip:true})}),
    panel(854,1340,()=>{k.art(CO.office(),1000,720);k.actor('m',1060,760,1.35,{motion:'concerned',from:44,emotion:'nervous'});goose(k,960,620,.7,1,{hat:true})})
  ],{gap:14,color:GOLD});
  k.grade('technicolor',.8);
}
function cheese(k){
  const rush=ease.out(clamp((k.t-47.5)/1.6));
  stage(k,{sky:GOOSE_SKY,y:370,zoom:mix(1.25,1,k.p(48,52))},()=>{
    for(let row=0;row<3;row++)for(let i=0;i<8;i++){const x=i*175-30+(row%2)*85,side=i<4?-1:1;goose(k,x+side*(1-rush)*900,465+row*85,.48+row*.15,i+row,{hat:(i+row)%3===0,flip:side>0});
      if((i+row)%2===0){const cx=x+side*(1-rush)*900+(side>0?-60:60),cy=465+row*85-40+hop(k.t,30);k.poly([[cx-30,cy],[cx+34,cy-18],[cx+34,cy+12],[cx-30,cy+22]],'#ffd23f',{stroke:INK,width:3});k.circle(cx+10,cy,6,'#e0a21a');k.circle(cx-12,cy+10,4,'#e0a21a')}}});
  k.grade('technicolor');
}
// ---- the showstopper: the company seen from the catwalk ----
const N=96,KINDS=['robot','goose','alien','goose','tin','lizard'];
const ring=(i)=>{const [j,n,r]=i<12?[i,12,110]:i<36?[i-12,24,215]:i<68?[i-36,32,330]:[i-68,28,455];const a=j/n*TAU;return {a,r,j,n}};
const F={
  flower:(i,t)=>{const {a,r}=ring(i),ri=i<12?0:i<36?1:i<68?2:3,w=a+t*(ri%2?-.35:.35),rr=r*(1+.13*Math.sin(t*Math.PI*2)*(ri%2?1:-1));return [Math.cos(w)*rr,Math.sin(w)*rr,w+Math.PI/2+(ri%2?Math.PI:0)]},
  star:(i,t)=>{const u=i/N*10,s=Math.floor(u),f=u-s,p=q=>{const a=q/10*TAU-Math.PI/2+t*.25,r=q%2?135:345;return [Math.cos(a)*r,Math.sin(a)*r]},a=p(s),b=p(s+1),x=mix(a[0],b[0],f),y=mix(a[1],b[1],f),in_=i%2?1:.55;return [x*in_,y*in_,Math.atan2(y,x)+Math.PI/2]},
  box:(i)=>{if(i<64){const u=i/64*4,s=Math.floor(u),f=u-s,c=[[-260,-260],[260,-260],[260,260],[-260,260]],a=c[s],b=c[(s+1)%4];return [mix(a[0],b[0],f),mix(a[1],b[1],f),Math.atan2(b[1]-a[1],b[0]-a[0])]}
    const u=(i-64)/31,pts=u<.33?[[-170,10],[-40,140],u/.33]:[[-40,140],[330,-290],(u-.33)/.67],[a,b,f]=pts;return [mix(a[0],b[0],f),mix(a[1],b[1],f),Math.atan2(b[1]-a[1],b[0]-a[0])+Math.PI/2]},
  read:(i)=>{const pts=readPoints();const [x,y]=pts[i];return [x,y,0]}
};
let readCache;
function readPoints(){
  if(readCache)return readCache;
  // Strokes for R E A D, shared out by length among the company.
  const glyph={R:[[[0,1],[0,0],[.75,0],[1,.25],[.75,.5],[0,.5]],[[.35,.5],[1,1]]],E:[[[1,0],[0,0],[0,1],[1,1]],[[0,.5],[.75,.5]]],A:[[[0,1],[.5,0],[1,1]],[[.22,.62],[.78,.62]]],D:[[[0,0],[0,1],[.6,1],[1,.72],[1,.28],[.6,0],[0,0]]]};
  const segs=[];[...'READ'].forEach((c,n)=>glyph[c].forEach(line=>line.slice(1).forEach((p,i)=>{const q=line[i],m=([x,y])=>[-500+n*270+x*190,-170+y*340];segs.push([m(q),m(p)])})));
  const len=segs.map(([a,b])=>Math.hypot(b[0]-a[0],b[1]-a[1])),total=len.reduce((a,b)=>a+b);
  readCache=Array.from({length:N},(_,i)=>{let d=(i+.5)/N*total,s=0;while(d>len[s]){d-=len[s];s++}const [a,b]=segs[s];return [mix(a[0],b[0],d/len[s]),mix(a[1],b[1],d/len[s])]});
  return readCache;
}
const PLAN=[[52,'flower'],[58.5,'star'],[61,'box'],[64,'read']];
function overheadRaw(k){
  const t=k.t;let i0=0;PLAN.forEach(([at],i)=>{if(t>=at)i0=i});
  const [at,name]=PLAN[i0],prev=PLAN[Math.max(0,i0-1)][1],u=i0?ease.inOut(clamp((t-at)/.9)):1;
  k.rect(-300,-300,1900,1400,k.rad(640,340,800,'#8a1f6c','#2a0a3a','#0a0214'));
  for(let r=1;r<9;r++)k.circle(640,340,r*75+(t*2%1)*75,null,{stroke:r%2?'#ff7ab0':GOLD,width:3,alpha:.25});
  for(let i=0;i<24;i++){const a=i/24*TAU+t*.08;k.line([[640,340],[640+Math.cos(a)*900,340+Math.sin(a)*900]],'#ffffff',1.5,{alpha:.1})}
  const spread=ease.out(clamp((t-52)/1.4));
  for(let i=0;i<N;i++){const a=F[prev](i,t),b=F[name](i,t),x=mix(a[0],b[0],u)*spread,y=mix(a[1],b[1],u)*spread;
    A.topDancer(k,KINDS[(name==='read'?i:i)%6],640+x,340+y,u<1?mix(a[2],b[2],u):b[2],name==='read'?.66:.82,t*2+(i%2))}
}
function overhead(k){
  const t=k.t;
  if(t>=55&&t<58.5){k.kaleido(()=>k.cam({x:760,y:300,zoom:1.15,rot:(t-55)*14},()=>overheadRaw(k)),{n:10,spin:t*.25,zoom:1.35});k.circle(640,360,92,GOLD,{stroke:INK,width:5});const c=k.ctx;c.save();c.beginPath();c.arc(640,360,84,0,TAU);c.clip();k.bg('#8a1f6c');k.actor('k',640,760+hop(t,12),1.3,{motion:'idle',emotion:'excited'});c.restore()}
  else{const zoom=t<55?mix(2.1,.82,ease.inOut(clamp((t-52)/3))):t<61?.92:t<64?mix(1,.95,k.p(61,64)):mix(.9,1.06,k.p(65,68,'inOut')),rot=t<55?mix(-25,0,ease.out(clamp((t-52)/3))):t>=58.5&&t<61?(t-58.5)*5-6:0;
    k.cam({x:640,y:t>=61?355:340,zoom,rot},()=>{overheadRaw(k);
      if(t<55)A.topDancer(k,'alien',640,340,t*2,1.8,t*2);
      if(t>=58.5&&t<61){k.circle(640,340,80,GOLD);k.text('§',640,378,{size:110,font:'Cardo',fill:'#5a0616',quiet:true})}
      if(t>=61&&t<64)k.actor('m',600,500,.85,{motion:'hands-up',from:61,emotion:'nervous'});
    })}
  if(t>=64)k.text('you know you want to',640,580,{size:40,font:'Cardo',italic:true,fill:CREAM,alpha:k.p(65,65.6)});
  k.grade('technicolor',.6);
}
function intermission(k){
  const u=ease.out(clamp((k.t-68)/.6));
  k.bg('#23102f');A.curtain(k,0,{color:['#14506a','#2a8fb0','#0a2c40']});
  if(k.t<70.8){
    k.layer({x:640,y:330,scale:u},()=>{k.rr(-440,-230,880,440,40,CREAM,{stroke:GOLD,width:14});k.rr(-416,-206,832,392,28,null,{stroke:'#b3122f',width:4});
      k.text('INTERMISSION',0,-76,{size:96,font:'Cardo',fill:'#b3122f',max:780});k.text('Please use this time to read the Terms.',0,6,{size:36,font:'Cardo',italic:true,weight:400,fill:INK});
      k.text('(Nobody did.)',0,70,{size:34,font:'Cardo',fill:'#14506a',alpha:k.p(69.4,69.6)});
      for(const x of [-280,0,280])k.star(x,135,18,GOLD,{rot:k.t*40})});
    goose(k,1140,690,.8,0,{hat:true,flip:true});
  }else{
    A.curtain(k,.75,{color:['#14506a','#2a8fb0','#0a2c40']});
    k.actor('k',640,900,1.8,{motion:'present',from:71,emotion:'excited'});
    k.layer({x:890,y:560,rot:Math.sin(k.t*3)*3},()=>{for(let i=0;i<26;i++)k.circle(rnd(i,1)*130-65,-96-rnd(i,2)*52,17,'#fff1c2',{stroke:'#c99b3a',width:2});k.poly([[-78,-95],[78,-95],[56,80],[-56,80]],'#fff',{stroke:INK,width:4});for(let x=-50;x<=50;x+=34)k.rect(x-8,-93,16,171,'#d51f3f')});
    k.text('BY EATING THIS YOU AGREE',640,160,{size:44,font:'Archivo Black',weight:400,fill:CREAM,stroke:INK,width:10,alpha:k.p(72,72.3)});
  }
  A.valance(k);k.grade('technicolor',.6);
}
// Number three: the torch song.
function torch(k){
  const u=k.p(74,82,'linear');
  if(k.t<78){
    stage(k,{x:640,y:mix(330,390,k.p(74,78,'inOut')),zoom:mix(1,1.18,u*2),sky:['#05061c','#1d2a6e','#6a5acd']},()=>{
      dancer(k,'c',520,610,1.15,'croon',74,{h:5});for(let i=0;i<2;i++){dancer(k,'g',130+i*150,520,.62,'sway',74,{h:6,flip:i>0});dancer(k,'r',1000+i*150,520,.62,'sway',74,{h:6,flip:i>0})}
      k.actor('m',850,640,1.05,{motion:'idle',emotion:'shy',gaze:{x:520,y:250}})},()=>{k.circle(980,130,86,'#fdf6cf');k.circle(1015,110,70,'#1d2a6e');});
    k.spot([[520,390,330],[850,450,240]],{dark:.6,color:'#050420'});A.beam(k,300,520,610,{color:'#bfd4ff'});
  }else if(k.t<82){
    stage(k,{sky:['#05061c','#2a1d6e','#c06aa0'],y:360},()=>{dancer(k,'c',370,940,2,'croon',74,{h:5});
      for(let i=0;i<3;i++)dancer(k,i%2?'r':'g',760+i*180,540,.66,'sway',74,{h:8});
      k.layer({x:850,y:250+Math.sin(k.t*2)*18,rot:-30+(k.t-78)*14},()=>{k.ellipse(0,-70,54,76,k.lin(-54,0,54,0,'#f4f8ff','#8a9ab8'),{stroke:INK,width:5});k.rr(-13,0,26,190,13,'#c9d3e6',{stroke:INK,width:5})})});
    for(let i=0;i<14;i++){const p=(k.t*.25+rnd(i,5))%1;k.star(rnd(i,6)*1280,p*560,7+rnd(i,7)*10,CREAM,{points:4,inner:.2,alpha:Math.sin(p*Math.PI)})}
  }else if(k.t<86){
    stage(k,{x:640,y:380,zoom:mix(1.3,1,k.p(82,86,'inOut')),sky:['#05061c','#1d2a6e','#6a5acd']},()=>{
      for(let i=0;i<8;i++){const a=i/7;dancer(k,CHORUS[i],150+i*140,500+Math.sin(a*Math.PI)*-50,.55,'sway',74,{h:6})}
      dancer(k,'c',640,640,1.05,'croon',74,{h:5})});
    k.spot([[640,400,360]],{dark:.5,color:'#050420'});
  }else{
    const push=k.p(86,90,'inOut');
    k.bg(k.lin(0,0,0,720,'#1d2a6e','#c06aa0'));for(let i=0;i<30;i++)k.circle(rnd(i,1)*1280,rnd(i,2)*720,20+rnd(i,3)*50,'#ffd9ec',{alpha:.12+.08*Math.sin(k.t*2+i)});
    k.cam({x:640,y:360,zoom:1+push*.14},()=>{k.actor('m',640,2050,5,{emotion:'warm',motion:'idle',gaze:'camera'});
      for(const [x,d] of [[610,0],[692,.7]]){const q=clamp((k.t-87.2-d)/2);if(q>0){const y=278+q*q*300;k.circle(x,y,13,'#8fd8ffdd',{stroke:'#fff',width:2});k.poly([[x-10,y-6],[x,y-34],[x+10,y-6]],'#8fd8ffdd')}}});
    k.grade('dream',.7);
  }
  k.grade('technicolor',.5);
}
function takeIt(k){
  stage(k,{y:370,zoom:1.05},()=>{chorusLine(k,480,.5,'sway',{x0:120,dx:150,skip:[2,3,4,5]});
    k.actor('m',520,680,1.3,{motion:'point',from:90.3,emotion:'confident',gaze:{x:900,y:300}});k.actor('c',900,680,1.2,{motion:'surprised',from:90.5,emotion:'excited'});
    const g=ease.inOut(clamp((k.t-91.5)/.8));A.parchment(k,mix(880,650,g),mix(380,330,g),170,250,{title:'PAGE 1'})});
  k.grade('technicolor');
}
function reading(k){
  const page=Math.min(40,1+Math.floor(39*ease.in(clamp((k.t-93.3)/4.4))));
  if(k.t<94.6){
    k.bg(k.lin(0,0,0,720,'#3b0a2e','#d1345b'));k.rays(640,360,'#ffd16633',{speed:.12});
    k.actor('m',640,1250,2.7,{motion:'idle',emotion:'confident',gaze:{x:640,y:900}});
    A.parchment(k,640,520,560,300,{title:'PAGE '+page,scroll:(k.t-93)*500});
  }else{
    const u=k.p(94.6,98,'inOut');
    stage(k,{y:mix(390,365,u),zoom:mix(1.14,.95,u),sky:['#5a0a3a','#ff5a5f','#ffe066']},()=>{
      stairs(k);chorusLine(k,600,.62,'kicks',{n:8,x0:30,dx:174,from:94,skip:[3,4]});
      for(let i=0;i<5;i++)goose(k,140+i*250,690,.45,i,{hat:true});
      dancer(k,'t',270,690,.85,'vee',94);dancer(k,'c',1010,690,.85,'vee',94);
      dancer(k,'m',640,520,.95,'vee',94,{h:10,emotion:'triumphant'});hats(k,640,520,.95);
      dancer(k,'k',450,600,.82,'kicks',94,{emotion:'excited'});hats(k,450,600,.82);
    });
    for(const [x,d] of [[100,0],[640,1],[1180,2]])A.beam(k,x,640+Math.sin(k.t*3+d*2)*380,600,{alpha:.25});
    k.confetti(96,{y:230,count:130,power:900});
    k.layer({x:1110,y:110,rot:6},()=>{k.rr(-120,-52,240,104,16,CREAM,{stroke:GOLD,width:7});k.text(`PAGE ${page} of 40`,0,14,{size:36,font:'Cardo',fill:'#b3122f',quiet:true})});
    A.valance(k);
  }
  k.grade('technicolor');
}
function refusal(k){
  if(k.t<101){
    stage(k,{y:360},()=>{chorusLine(k,540,.55,'sway',{from:k.t,x0:110,dx:152,skip:[3,4]});},null);
    k.rect(0,0,1280,720,'#10081a',{alpha:.45});
    k.actor('m',640,1180,2.5,{motion:'arms-folded',from:98.2,emotion:'deadpan'});hats(k,640,1180-hop(k.t,14),2.5);
  }else{
    stage(k,{y:mix(380,400,k.p(101,104)),zoom:mix(1,1.1,k.p(101,104)),sky:['#1a1830','#3a3a5a','#77708a']},()=>{
      for(let i=0;i<6;i++)k.actor(CHORUS[i],[90,230,370,910,1050,1190][i],560,.6,{motion:'concerned',from:101,emotion:'exhausted'});
      k.actor('t',640,660,1.35,{motion:'bow',from:102.6,emotion:'exhausted'});
    });
    k.grade('cold',.6);
  }
  if(k.t>=102.8){const d=ease.in(clamp((k.t-102.8)/1.1));k.layer({y:-760*(1-d)},()=>A.curtain(k,0))}
}
function darkness(k){
  k.bg('#000');A.curtain(k,0);k.rect(0,0,1280,720,'#04020a',{alpha:.55});
  if(k.t<106.1){k.actor('m',440,940,1.9,{motion:'triumphant',from:104,emotion:'triumphant'});k.spot([[440,400,330]],{dark:.88})}
  else{const u=ease.back(clamp((k.t-106.1)/.4));k.actor('m',400,940,1.9,{motion:'surprised',from:106.3,emotion:'nervous',gaze:{x:900,y:300}});
    k.actor('k',880,940,1.9,{motion:'present',from:106.1,emotion:'excited'});
    k.layer({x:660,y:430,scale:u,rot:-6},()=>{k.rr(-90,-165,180,320,26,'#15171c',{stroke:'#8890a8',width:5});k.rr(-78,-148,156,286,12,'#eafff0');k.circle(0,-46,48,'#2fbf6a');k.line([[-24,-46],[-6,-28],[28,-68]],'#fff',13);k.text('AGREED',0,50,{size:32,font:'Archivo Black',weight:400,fill:'#14713c',quiet:true});k.text('9 min ago',0,92,{size:24,fill:'#14713c',small:true})});
    k.spot([[400,400,300],[880,400,300],[660,430,260]],{dark:.85})}
}
// Section nine takes effect.
function flood(k){
  const t=k.t,open=ease.out(clamp((t-108)/.6)),climb=ease.inOut(clamp((t-108)/2.6));
  stage(k,{y:mix(330,380,climb),zoom:mix(1.12,1,climb),sky:GOOSE_SKY},()=>{
    for(let i=0;i<6;i++)dancer(k,CHORUS[i],150+i*195,460,.5,'vee',108);
    k.actor('m',520,640,1.15,{motion:'flail',from:108,emotion:'nervous'});dancer(k,'k',780,640,1.15,'vee',108,{emotion:'excited'});
    for(let row=0;row<4;row++)for(let i=0;i<9;i++){const x=i*165-30+(row%2)*80,y=520+row*75+(1-climb)*(230+row*30);goose(k,x,y,.5+row*.13,i+row,{hat:(i*3+row)%5===0,flip:x>640})}
  });
  A.curtain(k,open);A.valance(k);k.grade('technicolor');
}
function theEnd(k){
  flood(k);
  const q=ease.inOut(clamp((k.t-112)/1.2)),r=mix(1100,180,q),c=k.ctx;
  c.save();c.beginPath();c.rect(-10,-10,1300,740);c.arc(640,295,r,0,TAU,true);c.fillStyle='#12061f';c.fill();c.restore();k.circle(640,295,r,null,{stroke:GOLD,width:10});
  k.kinetic('The End',640,92,{start:112.7,size:96,font:'Cardo',italic:true,weight:400,fill:'#ffd23f',style:'blur',stagger:.2});
  k.text('No geese agreed to anything.',640,620,{size:36,font:'Cardo',italic:true,weight:400,fill:CREAM,alpha:k.p(112.8,113.1)});
}
function postCredits(k){
  const u=ease.inOut(clamp((k.t-115)/2.6)),press=clamp((k.t-117.9)/.15);
  k.cam({x:640,y:mix(360,450,u),zoom:mix(1,1.18,u)},()=>{A.agreeScreen(k,{glow:.3+.2*Math.sin(k.t*8),press});
    goose(k,mix(1500,1000,u)-press*40,690,1.5,0,{hat:true,flip:true})});
  if(k.t>=114.7)k.rr(270,120,740,96,18,'#fff4d6',{stroke:'#b3122f',width:6});
  k.text('NEW TERMS FOR GEESE',640,188,{size:54,font:'Archivo Black',weight:400,fill:'#b3122f',stroke:'#fff',width:12,alpha:k.p(114.7,115)});
  if(press>0)k.text('HONK.',300,420,{size:110,font:'Archivo Black',weight:400,fill:CREAM,stroke:INK,width:18,rot:-10,scale:ease.back(clamp((k.t-118)/.25))});
}

const SHOTS=[[0,hook],[3,couch],[6,eyesShut],[7.7,thePress],[9.6,titles],[16,descend],[19,kickWide],[22,closeTerms],[24,lowKicks],[26.5,lads],[28,unroll],[32,shortVersion],[34,shortOne],
  [36,gooseSolo],[40,gooseLine],[44,gooseSplit],[48,cheese],[52,overhead],[68,intermission],[74,torch],[90,takeIt],[93.3,reading],[98,refusal],[104,darkness],[108,flood],[112,theEnd],[114.6,postCredits]];

export default defineFilm({
  id:'i-agree',title:'I AGREE',tagline:'Forty pages. Eight kicks. One button.',seconds:120,
  cast,motions,lines,
  draw(k){
    let shot=SHOTS[0][1];for(const [at,fn] of SHOTS)if(k.t>=at)shot=fn;
    k.captionStyle={y:662,size:34,accent:GOLD,bg:'#12061fd8'};
    if(k.t>=19-.2&&k.t<19+.2)k.whip(19,descend,kickWide,{dur:.4});else shot(k);
    // iris transitions and a few hard theatrical wipes
    A.iris(k,9.6,640,300,640,360,.8);A.iris(k,16,640,360);A.iris(k,36,640,400,830,450,.4);A.iris(k,52,640,360);A.iris(k,68,640,340);A.iris(k,74,640,330,520,330);A.iris(k,98,640,300,640,300,.5);A.iris(k,114.6,640,295,640,535,.8);
    k.grain(.07);
    lyrics(k);
  },
  sound(s){
    const tune=(from,to)=>SONGS.filter(q=>q.from>=from&&q.from<to).map(q=>q.notes).join(' ');
    const lead=(voice,from,to,gain=.55)=>({voice,notes:tune(from,to),gain});
    // Intro tease and the button.
    s.music({bpm:120,chords:'C G7',parts:[{voice:'pluck',pattern:'x...x...',mode:'arp',octave:4}]},{from:0,to:7.6,gain:.25});
    s.q('riser_short',7.2,{gain:.4});s.q('impact_crash',8.6,{gain:.4});s.q('gameshow_reveal',8.6,{gain:.35});
    // Overture.
    s.music({bpm:120,chords:'C Am F G7',drums:{snare:'x.--x.--x.--xxxx',crash:'x...............................'},parts:[{voice:'brass',pattern:'x..x..x.x.......',octave:4},{voice:'bass',mode:'root',octave:2,pattern:'x...x...'},{voice:'strings',pattern:'x...............',length:16}],
      melody:[{voice:'brass',notes:'G4:2 C5:2 E5:2 G5:6 E5:4 A5:8 G5:8 F5:2 A5:2 C6:4 A5:8 G5:4 B5:4 D6:8'},{voice:'bell',notes:'C6:8 E6:8 A6:16 F6:16 G6:8 B6:8'}]},{from:9.6,to:16,gain:.6});
    s.q('crowd_applause_large',10,{gain:.3});s.q('commercial_sparkle',11.9,{gain:.4});
    const swing={kick:'x...x...x...x...',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.',tamb:'..x...x...x...x.'};
    const band=(chords,from,to,voices,extra={})=>s.music({bpm:120,chords,drums:swing,drumGain:.55,parts:[{voice:'bass',mode:'fifth',octave:2,pattern:'x...x...',gain:.5},{voice:'piano',pattern:'..x...x.',gain:.3},{voice:'strings',pattern:'x...............',length:16,gain:.22}],melody:voices,...extra},{from,to,gain:.62,fadeOut:.1});
    band('C Am Dm G7 C F G7 C',16,32,[lead('brass',16,32,.6),lead('bell',16,32,.22),lead('piano',16,32,.4)]);
    s.q('whistle_blow',31.8,{gain:.25});
    s.q('paper_rustle',32,{gain:.5});s.q('riser_short',32.2,{gain:.3});s.q('paper_rustle',34.3,{gain:.5});s.q('impact_thud',35.5,{gain:.5});
    band('Dm A7 Dm A7 F C Bb A7',36,52,[lead('whistle',36,52,.6),lead('marimba',36,52,.5)],{parts:[{voice:'bass',mode:'fifth',octave:2,pattern:'x...x...',gain:.55},{voice:'uke',pattern:'..x...x.',gain:.4},{voice:'brass',pattern:'......x.......x.',gain:.3}]});
    for(const [t,p] of [[37,-.3],[39.5,.4],[43,-.5],[47,.3],[48.2,-.6],[49,.6],[51.5,0]])s.q('goose_honk',t,{gain:.35,pan:p});
    band('F F C7 F Dm Bb C7 F',52,68,[lead('brass',52,68,.55),lead('choir',52,68,.5),lead('bell',52,68,.25)],{drums:{...swing,kick:'x...x...x...x.x.',crash:'x...............................................................'}});
    for(const t of [55,58.5,61,64])s.q('whoosh_slow',t-.3,{gain:.35});s.q('commercial_sparkle',55,{gain:.4});s.q('crowd_cheer',67,{gain:.3});
    // Intermission organ.
    s.music({bpm:90,chords:'C F G7 C',beatsPerChord:3,parts:[{voice:'organ',pattern:'....x...x...',gain:.35},{voice:'bass',mode:'root',octave:2,pattern:'x...........'}],melody:[{voice:'organ',notes:'E5:8 G5:4 A5:8 F5:4 G5:8 D5:4 C5:12',loop:true}]},{from:68.2,to:73.8,gain:.45});
    s.q('crowd_laugh',72.8,{gain:.25});
    band('Am Am F F C G Em C',74,90,[lead('strings',74,90,.7),lead('choir',74,90,.45),lead('piano',74,90,.35)],{drums:{shaker:'..x...x.',wood:'....x.......x...'},parts:[{voice:'piano',mode:'arp',pattern:'x.x.x.x.',octave:4,gain:.28},{voice:'pad',pattern:'x...............',length:16,gain:.3},{voice:'sub',mode:'root',octave:2,pattern:'x.......',length:6,gain:.35}]});
    s.bed('music_warm_pad',89.8,93.4,.3);s.q('reverse_swell',92,{gain:.35});s.q('paper_rustle',91.5,{gain:.5});
    s.music({bpm:120,chords:'C G7',drums:{snare:'xxxxxxxx',kick:'x...x...'},drumGain:.5,parts:[{voice:'strings',pattern:'x.x.x.x.',mode:'arp',octave:4}]},{from:93.3,to:94,gain:.4,fadeIn:.4});
    band('C Am F G7',94,98,[lead('brass',94,98,.65),lead('bell',94,98,.3),lead('choir',94,98,.4)]);
    s.q('crowd_cheer',96,{gain:.35});
    s.q('impact_thud',98.2,{gain:.25});s.q('music_sad_trombone',101.4,{gain:.5});s.q('whoosh_slow',102.8,{gain:.4});s.q('impact_thud',103.9,{gain:.5});
    s.bed('amb_studio_room',97.9,108,.35);
    s.q('gameshow_correct',106.2,{gain:.4});
    band('Dm A7',108,112,[lead('brass',108,112,.6),lead('whistle',108,112,.5)]);
    for(let i=0;i<14;i++)s.q('goose_honk',108.1+i*.27,{gain:.3,pan:Math.sin(i*2.1)*.7,rate:.85+rnd(i,3)*.4});
    s.music({bpm:120,chords:'F G7 C C',parts:[{voice:'strings',pattern:'x...............',length:14},{voice:'brass',pattern:'x...............',length:10},{voice:'bass',mode:'root',octave:2,pattern:'x...............',length:14}],melody:[{voice:'bell',notes:'-:8 G5:2 C6:2 E6:2 G6:14'}]},{from:112,to:114.6,gain:.55});
    s.q('crowd_applause_large',112,{gain:.3});
    s.music({bpm:120,chords:'C G7',parts:[{voice:'pluck',pattern:'x...x...',mode:'arp',octave:4}]},{from:114.6,to:117.8,gain:.22});
    s.q('impact_slap',117.9,{gain:.4});s.q('goose_honk',118,{gain:.7});s.q('crowd_applause_small',118.3,{gain:.3});
  }
});
