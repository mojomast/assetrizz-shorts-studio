// ELEVATOR PITCH: Matthew's pitch is so long that the lift has formed a society.
import {defineFilm,ease,clamp,mix,rnd} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import * as CO from '../../shows/carry-on/world.mjs';
import * as NA from '../../shows/nobody-asked/world.mjs';
import * as HL from '../../shows/human-in-the-loop/world.mjs';
import {liftCar,dial,beard,topHead} from './elevator-pitch-art.mjs';

const SERIF='GFS Baskerville',MONO='DejaVu Sans Mono',AMBER='#ffcf5a';
const BEARD={m:'#7a5a38',k:'#5a3a24',b:'#2a2320',a:'#cfcbc0'};

// An actor with an optional beard.
function who(k,id,x,y,s,o={},grow=0){k.actor(id,x,y,s,o);if(grow&&BEARD[id])beard(k,x,y,s,grow,BEARD[id])}
// Room on a far plane, people nearer: all 1:1 at rest.
const room=(k,o)=>k.layer({x:640,y:360,scale:1.8},()=>k.layer({x:-640,y:-360},()=>liftCar(k,o)));
function lift3d(k,cam,opts,planes){k.stage3d(cam,[{z:1800,draw:()=>room(k,opts)},...planes])}
// The claustrophobia: black closing in from both sides. w is the visible width.
function walls(k,w){const b=(1280-w)/2;if(b<=0)return;k.rect(-2,0,b+2,720,'#000');k.rect(1280-b,0,b+2,720,'#000');k.rect(b,0,3,720,'#d8d3a855');k.rect(1277-b,0,3,720,'#d8d3a855')}
function stamp(k,text,at,x=640,y=110){const u=k.p(at,at+.25,'expoOut');if(k.t<at)return;k.layer({x,y,scale:mix(2,1,u),alpha:u},()=>{const w=k.measure(text,{size:44,font:MONO})+40;k.rr(-w/2,-42,w,60,6,'#000c',{stroke:AMBER,width:3});k.text(text,0,3,{size:44,font:MONO,fill:AMBER})})}
const lobby=k=>{k.rect(0,0,1280,720,k.lin(0,180,0,570,'#fffbe0','#ffd98a'));k.layer({x:640,y:600,scale:.52},()=>k.layer({x:-640,y:-720},()=>place(k,'set.tech-reception',640,720)));k.rect(0,0,1280,720,'#fff3c055')};

// ---------------------------------------------------------------- shots
function eye(k){ // 0-3.2 extreme close-up
  const u=k.p(0,3.2,'linear');
  k.cam({zoom:1+u*.14},()=>{k.bg('#56604f');who(k,'b',640,3420,9,{motion:'deadpan',emotion:'deadpan',shadow:false});
    k.layer({x:175,y:120},()=>dial(k,0,0,'1'))});
  walls(k,1180);
}
function opening(k){ // 3.2-7
  const u=k.p(3.2,7,'inOut');
  lift3d(k,{z:u*90,y:360-u*8},{floor:k.t<5.4?'1':'1 ▲'},[
    {z:1070,draw:()=>who(k,'b',420,665,1.15,{motion:'arms-folded',emotion:'deadpan',gaze:'camera'})},
    {z:1000,draw:()=>{who(k,'m',700,685,1.22,{motion:'present',emotion:'confident',from:3.4});who(k,'k',930,690,1.2,{motion:'warm',emotion:'excited'});who(k,'a',225,690,1.14,{motion:'idle'});who(k,'p',1085,698,1.1,{motion:'idle'})}},
  ]);
  walls(k,1180);
}
function stopButton(k){ // 7-10.2 Kyle and the big red button
  const press=k.p(7.5,7.8,'expoOut');
  k.cam({x:640,zoom:1.02+k.p(7,10.2,'linear')*.1,rot:-7},()=>{
    k.plate(()=>liftCar(k,{floor:'1'}),{blur:9});
    who(k,'k',470,1180,2.3,{motion:'point-left',emotion:'excited',from:7,flip:true,shadow:false});
    k.rr(830,190,330,330,24,'#4a5449',{stroke:'#171d1c',width:7});
    k.layer({x:995,y:430+press*16,scale:2.1},()=>place(k,'prop.big-red-button',0,0));
    k.text('STOP',995,500,{size:54,font:'Anton',weight:400,fill:'#fff2d0'});
    k.ring(995,340,7.8,{color:AMBER,r:260});
  });
  walls(k,1140);
}
function title(k){ // 10.2-14.6
  const t=k.t-10.2,shut=k.p(10.2,10.7,'expoIn');
  k.bg('#0b0f0c');
  for(const s of [-1,1]){const x=640+s*(320+(1-shut)*660);k.rect(x-320,0,640,720,k.lin(x-320,0,x+320,0,'#20281f','#4c574a','#20281f'),{stroke:'#000',width:6})}
  const row=(word,y,d)=>[...word].forEach((ch,i)=>{const x=640+(i-(word.length-1)/2)*112,at=10.85+d+i*.13,on=k.t>=at,pop=on?ease.back(clamp((k.t-at)/.3)):0;
    k.circle(x,y,50,'#161b14',{stroke:'#8e8a68',width:6});if(on){k.circle(x,y,44*pop,k.rad(x,y,60,'#fff0b0','#e59a26'));k.text(ch,x,y+25,{size:70,font:'Anton',weight:400,fill:'#1d160a',scale:pop,quiet:true})}else k.text(ch,x,y+25,{size:70,font:'Anton',weight:400,fill:'#3d4536',quiet:true})});
  row('ELEVATOR',230,0);row('PITCH',370,1.05);
  k.text('a psychological thriller in one very small room',640,505,{size:34,font:SERIF,italic:true,weight:400,fill:'#e9e4c4',alpha:k.p(11.6,12.1)});
  k.text('MAXIMUM OCCUPANCY: 6',640,560,{size:22,font:MONO,fill:'#c9573f',alpha:k.p(13.2,13.6)});
}
function slideTwo(k){ // 14.6-18.4 dolly zoom on the man who has to hear it
  const u=k.p(15.4,18.2,'inOut');
  lift3d(k,{...k.vertigo(u,{to:480}),y:360},{squeeze:.15,floor:'1½'},[
    {z:1000,draw:()=>who(k,'b',640,1010,2.1,{motion:'concerned',emotion:'nervous',shadow:false})},
  ]);
  k.layer({x:150,y:700,scale:1},()=>who(k,'m',60,330,2,{motion:'point',emotion:'triumphant',shadow:false}));
  walls(k,1120);stamp(k,'DAY 1',14.8,640,72);
}
function slideCard(k){ // 18.4-20.4
  k.bg('#0b0f0c');const z=1+k.p(18.4,20.4,'linear')*.08;
  k.cam({zoom:z},()=>{k.rr(300,110,680,430,12,'#f4f0dc',{stroke:AMBER,width:8});
    k.text('SPOONIFY',640,210,{size:70,font:'Anton',weight:400,fill:'#1d2a22'});
    k.layer({x:640,y:390,rot:78,scale:1.5},()=>place(k,'prop.giant-spoon',0,60));
    k.text('SLIDE 2 OF 4,112',640,505,{size:42,font:MONO,fill:'#b2341f'})});
  walls(k,1100);
}
const DAYS=[[20.4,9,.22,'2',.25],[22,40,.45,'2½',.34],[23.6,212,.7,'3?',.44]];
function months(k){ // 20.4-25.4 match cuts: same frame, more beard, less room
  const i=k.t<22?0:k.t<23.6?1:2,[at,day,grow,,sq]=DAYS[i];
  lift3d(k,{z:60+i*25},{squeeze:sq,floor:'1'},[
    {z:1150,draw:()=>{k.layer({x:392,y:560},()=>place(k,'prop.jungle-plant',0,0,{scale:.45+i*.55}));
      k.layer({x:870,y:190},()=>{place(k,'prop.wall-clock',0,36,{scale:1.1});for(const [len,sp] of [[24,11],[15,1.3]]){const a=k.t*sp;k.line([[0,0],[Math.sin(a)*len,-Math.cos(a)*len]],'#a3241d',5)}})}},
    {z:1070,draw:()=>who(k,'b',455,668,1.14,{motion:i>1?'skeptical':'arms-folded',emotion:'exhausted'},grow)},
    {z:1000,draw:()=>{k.ghosts(()=>k.actor('m',700,690,1.24,{motion:'present',emotion:'confident',from:at}),{count:2,gap:.14,fade:.35});beard(k,700,690,1.24,grow,BEARD.m);
      who(k,'k',905,695,1.2,{motion:i===1?'nod':'celebrate',emotion:'excited'},grow*.85);who(k,'a',290,695,1.12,{motion:'idle',emotion:'exhausted'},grow*1.1);
      for(let n=0;n<i*5;n++)k.layer({x:330+rnd(n,1)*620,y:668+rnd(n,2)*40,rot:rnd(n,3)*360},()=>k.rect(-14,-18,28,36,'#e8e4cf',{stroke:'#555',width:2}))}},
  ]);
  walls(k,1090-i*70);stamp(k,'DAY '+day,at+.05,640,72);
  k.wipe(22,{type:'flash',color:'#000',dur:.2});k.wipe(23.6,{type:'flash',color:'#000',dur:.2});
}
function overhead(k){ // 25.4-32.6 ceiling camera
  const push=k.keys([[25.4,[640,360,1]],[28.4,[640,360,1.05]],[29.2,[760,420,1.32]],[31.4,[760,420,1.36]],[32.6,[640,360,1.02]]]);
  k.cam({x:push[0],y:push[1],zoom:push[2]},()=>{
    k.bg('#232a22');k.rr(230,40,820,620,10,'#77806a',{stroke:'#d8d3a8',width:14});
    for(let x=300;x<1050;x+=90)k.line([[x,46],[x,654]],'#00000022',2);for(let y=130;y<660;y+=90)k.line([[236,y],[1044,y]],'#00000022',2);
    k.rect(525,40,230,20,'#c3c8ab');
    // districts
    const zone=(x,y,w,h,c,label,at)=>{const u=k.p(at,at+.4,'back');if(u<=0)return;k.rr(x,y,w,h,8,c+'55',{stroke:c,width:4,dash:[14,9]});k.text(label,x+w/2,y+28,{size:27,font:MONO,fill:'#fff',stroke:'#000',width:4,alpha:clamp(u)})};
    zone(250,60,250,270,'#e8a13a','HANDRAIL HEIGHTS',26);zone(780,60,250,230,'#5fc27e','FARMLAND',26.5);zone(250,350,330,290,'#d8553f','DISPUTED CORNER',27);zone(720,310,310,330,'#5aa7d8','',27.5);if(k.t>27.7)k.text('MUFFIN RESERVE',875,434,{size:30,font:MONO,fill:'#fff',stroke:'#000',width:6});
    k.layer({x:375,y:250},()=>{k.poly([[-85,60],[0,-60],[85,60]],'#b5651d',{stroke:'#171d1c',width:5});k.poly([[-20,60],[0,0],[20,60]],'#3a2210')});
    for(let i=0;i<6;i++)k.layer({x:840+(i%3)*70,y:140+Math.floor(i/3)*85},()=>{k.circle(0,0,26,'#4a2f1d');for(let j=0;j<6;j++){const a=j+i;k.ellipse(Math.cos(a)*15,Math.sin(a)*15,17,8,'#4fae5e',{stroke:'#173d1f',width:2})}});
    for(let i=0;i<14;i++)if(k.t>27.6+i*.08)k.layer({x:775+(i%5)*55,y:485+Math.floor(i/5)*60,scale:.85},()=>place(k,'prop.muffin',0,27));
    const w=Math.sin(k.t*1.7);
    topHead(k,640+Math.sin(k.t*.9)*14,340,'#7a5a38','#1f2f55',{rot:w*25,r:56});
    topHead(k,515+w*5,315,'#2a2320','#232327',{rot:80,r:46});topHead(k,330,470,'#cfcbc0','#4a4d5a',{rot:30,r:46});topHead(k,475,545,'#8b8b8b','#8a2f2f',{rot:-110,r:46});
    topHead(k,890,352,'#5a3a24','#1f2f55',{rot:-80+w*8,r:46});topHead(k,940,200,'#9a9a9a','#7a3b1c',{rot:-160,bald:true,r:44});
    const tag=(s,x,y,at)=>{if(k.t<at)return;k.line([[x,y+8],[x,y+34]],AMBER,3);k.text(s,x,y,{size:28,font:MONO,fill:AMBER,stroke:'#000',width:6})};
    tag('MATTHEW (still going)',640,260,26.4);tag('MAYOR KYLE',890,318,29.2);
  });
  k.text('CAM 01  LIFT B   DAY 400',262,88,{size:20,font:MONO,align:'left',fill:'#cfffcf',alpha:0});
  asset('shot.cctv-overlay').run(k,{start:25.4,name:'LIFT CAM 1 · DAY 400',night:false});
}
function society(k){ // 32.6-40 four lives, one car
  const card=(label,x,y)=>{const w=k.measure(label,{size:25,font:MONO})+26;k.rr(x-w/2,y-28,w,40,5,'#000d');k.text(label,x,y,{size:25,font:MONO,fill:AMBER})};
  const panels=[
    ()=>{k.rect(0,0,640,360,k.lin(0,0,0,360,'#9aa68a','#5d6a50'));who(k,'p',190,600,1.35,{motion:'pickup',from:33,emotion:'warm'});for(let i=0;i<3;i++)place(k,'prop.jungle-plant',350+i*105,348,{scale:(.45+k.p(33,39,'linear')*.55)*(1-i*.12)});card('AGRICULTURE',320,58)},
    ()=>{k.rect(640,0,640,360,'#3a4239');k.layer({x:960,y:200,rot:mix(360,-4,k.p(33.3,34.2,'expoOut')),scale:k.p(33.3,34.2,'back')},()=>{k.rect(-220,-150,440,330,'#efe9d2',{stroke:'#171d1c',width:4});
        k.text('THE DAILY CEILING',0,-108,{size:36,font:SERIF,fill:'#171d1c'});k.rect(-200,-94,400,5,'#171d1c');k.text('PITCH ENTERS WEEK 58',0,-52,{size:30,font:'Anton',weight:400,fill:'#171d1c'});
        k.layer({x:-200,y:-34,scale:.2,clip:[0,0,1280,720]},()=>place(k,'set.lift-interior',640,720));for(let i=0;i<8;i++)k.rect(76,-30+i*19,124,7,'#8d886f');k.text('"Spoon still subscribing"',0,148,{size:22,font:SERIF,italic:true,fill:'#171d1c'})});card('THE PRESS',960,58)},
    ()=>{k.rect(0,360,640,360,k.lin(0,360,0,720,'#1c201b','#453a20'));const g=.7+.3*Math.sin(k.t*3);k.circle(500,500,150,k.rad(500,500,150,'#ffcf5acc','#ffcf5a00'),{alpha:g});
        k.circle(500,500,54,'#d8d3a8',{stroke:'#171d1c',width:6});k.text('◀▶',500,516,{size:46,fill:'#171d1c',quiet:true});who(k,'a',130,900,1.5,{motion:'bow',from:33.8,emotion:'warm',shadow:false},.8);who(k,'u',290,930,1.4,{motion:'bow',from:34.1,shadow:false});card('RELIGION (DOOR OPEN)',320,418)},
    ()=>{k.rect(640,360,640,360,k.lin(0,360,0,720,'#6e775f','#35392c'));place(k,'prop.expedition-tent',830,668,{scale:1.7});who(k,'b',1130,900,1.5,{motion:'deadpan',emotion:'exhausted',shadow:false},.75);place(k,'prop.steaming-mug',1010,668,{scale:1.4});card('THE SUBURBS',960,418)}
  ];
  const rects=[[0,0],[640,0],[0,360],[640,360]];
  k.bg('#000');
  panels.forEach((draw,i)=>{const at=32.6+i*.35;if(k.t<at)return;const [x,y]=rects[i],u=k.p(at,at+.3,'expoOut'),dx=(x?1:-1)*(1-u)*660;
    k.layer({x:dx},()=>k.layer({clip:[x+5,y+5,630,350]},()=>draw()))});
}
function election(k){ // 40-48.2
  const tally=k.t>=46.4;
  if(!tally){
    const boone=k.t>=43.7;
    lift3d(k,{x:boone?600:680,z:boone?80+k.p(43.7,46.4,'linear')*40:80+k.p(40,43.7,'linear')*60,roll:boone?3:-3},{squeeze:.5,floor:'3?'},[
      {z:1120,draw:()=>{who(k,'p',370,680,1.1,{motion:boone?'idle':'celebrate',emotion:'warm'});who(k,'a',915,680,1.08,{motion:'idle'},1)}},
      {z:1000,draw:()=>{const x=boone?600:680;place(k,'prop.wooden-crate',x,668,{scale:1.7});who(k,boone?'b':'k',x,575,1.08,{motion:boone?'shrug':'celebrate',emotion:boone?'exhausted':'excited',from:boone?43.7:40.4,shadow:false},1);
        k.rr(x-135,562,270,50,6,'#f4f0dc',{stroke:'#171d1c',width:4});k.text(boone?'VOTE: AN ENDING':'VOTE KYLE: MORE PITCH',x,595,{size:23,font:'Anton',weight:400,fill:'#b2341f',quiet:true})}},
    ]);
    walls(k,940);stamp(k,'YEAR 3 · ELECTION DAY',40.1,640,82);
  }else{
    k.bg('#1a2019');k.text('THE PEOPLE HAVE SPOKEN',640,130,{size:52,font:SERIF,fill:'#f4f0dc'});
    for(const [x,n,name] of [[410,11,'MORE PITCH'],[870,1,'AN ENDING']]){
      for(let i=0;i<n;i++){const at=46.5+i*.07,u=k.p(at,at+.25,'bounce');if(k.t>=at)place(k,'prop.muffin',x-70+(i%3)*70,mix(-60,470-Math.floor(i/3)*55,u),{scale:1.25})}
      k.rr(x-150,480,300,14,6,'#8e8a68');k.text(name,x,540,{size:38,font:'Anton',weight:400,fill:AMBER});
    }
    walls(k,1000);
  }
}
function plot(k){ // 48.2-55 whispers in front, the pitch behind; focus pulls between them
  const f=k.keys([[48.2,900],[51.4,900],[52,1350],[55,1350]]);
  lift3d(k,{x:640+k.p(48.2,55,'linear')*50,focus:f,aperture:48,z:30},{squeeze:.6,floor:'3?'},[
    {z:1350,draw:()=>{who(k,'m',770,700,1.45,{motion:'present',emotion:'triumphant',from:48.2},1);who(k,'k',990,700,1.3,{motion:'nod',emotion:'excited'},.9)}},
    {z:900,draw:()=>{who(k,'b',390,1010,2.05,{motion:'lean-mic',emotion:'suspicious',from:48.3,shadow:false},.8);who(k,'a',130,1010,1.8,{motion:'idle',emotion:'nervous',shadow:false},1)}},
  ]);
  k.spot([[370,330,430],[800,300,330]],{dark:.72});k.blinds({angle:-20,alpha:.22,gap:90,drift:10});
  walls(k,960);
}
function standoff(k){ // 55-57.6
  const face=(id,grow,bg)=>()=>{k.bg(bg);who(k,id,640,1850,4.6,{motion:'deadpan',emotion:'suspicious',shadow:false},grow*.5)};
  asset('shot.triple-standoff').run(k,{start:55,hits:[0,.55,1.1],color:AMBER,panels:[face('b',.8,'#6b7560'),face('k',.9,'#8a6a30'),face('m',1,'#4d5f63')]});
}
// 57.6-64 time stops as a finger reaches the button
function frozenWorld(k,cam){
  const T=58.4;
  lift3d(k,cam,{squeeze:.55,floor:'3?'},[
    {z:1300,draw:()=>k.atTime(T,()=>{who(k,'p',430,690,1.15,{motion:'surprised',emotion:'angry',from:57.6});who(k,'a',640,680,1.1,{motion:'hands-up',from:57.6},1)})},
    {z:1100,draw:()=>k.atTime(T,()=>{who(k,'m',560,700,1.3,{motion:'surprised',emotion:'nervous',from:57.6},1);who(k,'k',370,705,1.25,{motion:'flail',emotion:'excited',from:57.6},.9)})},
    {z:1000,draw:()=>{k.atTime(T,()=>who(k,'b',760,712,1.35,{motion:'point-left',emotion:'angry',from:57.4},.85));
      k.circle(1010,345,54,'#d8d3a8',{stroke:'#171d1c',width:6});k.text('◀▶',1010,362,{size:44,fill:'#171d1c',quiet:true});k.text('DOOR OPEN',1010,435,{size:22,font:MONO,fill:'#fff',stroke:'#000',width:5})}},
    {z:850,draw:()=>{for(let i=0;i<12;i++)k.layer({x:240+rnd(i,4)*820,y:180+rnd(i,5)*400,rot:rnd(i,6)*360},()=>i%2?place(k,'prop.muffin',0,27,{scale:1.1}):k.rect(-20,-27,40,54,'#f4f0dc',{stroke:'#555',width:2}))}},
    {z:620,draw:()=>{k.layer({x:300,y:240,rot:-25},()=>place(k,'prop.giant-spoon',0,0,{scale:1.3}));k.layer({x:1040,y:600,rot:30},()=>place(k,'prop.muffin',0,27,{scale:2.2}))}},
  ]);
}
function bullet(k){
  if(k.t<58.4){k.cam({zoom:1+k.p(57.6,58.4,'in')*.08,shake:5},()=>frozenWorld(k,{}));walls(k,1000);return}
  const c=k.keys([[58.4,[640,360,0,0]],[59.8,[470,330,260,-9]],[61.4,[850,380,330,10]],[62.8,[820,350,120,0]]]);
  frozenWorld(k,{x:c[0],y:c[1],z:c[2],roll:c[3],focus:1000,aperture:k.t<59?0:16});
  k.grade('cold',.45);walls(k,1000);
  k.text('TIME STOPPED.',640,95,{size:46,font:SERIF,italic:true,fill:'#fff',stroke:'#000',width:6,alpha:k.p(58.5,58.9)});
  k.text('THE PITCH DID NOT.',640,150,{size:46,font:SERIF,italic:true,fill:AMBER,stroke:'#000',width:6,alpha:k.p(60,60.4)});
}
function opens(k){ // 62.8-72 daylight, and nobody wants it
  const open=k.p(63,64.3,'inOut'),back=k.p(68.4,70.6,'inOut'),close=k.p(70.8,71.4,'expoIn');
  const wide=k.keys([[62.8,1000],[63,1000],[64.4,1284],[68.4,1284],[70.8,960]]);
  lift3d(k,{z:k.p(64.6,68,'inOut')*150-back*60},{squeeze:.55*(1-open)+.55*close,open:open*(1-close),outside:lobby,floor:'L'},[
    {z:1060,draw:()=>{who(k,'p',mix(330,410,back),690,1.15,{motion:'idle',emotion:'nervous'});who(k,'a',mix(950,870,back),690,1.12,{motion:'idle',emotion:'nervous'},1)}},
    {z:1000,draw:()=>{who(k,'b',mix(470,560,back),710,1.3,{motion:k.t<68?'concerned':'nod',emotion:'nervous'},.85);who(k,'m',mix(215,300,back),715,1.3,{motion:k.t>68.4?'present':'surprised',emotion:k.t>68.4?'triumphant':'nervous',from:k.t>68.4?68.4:63},1);who(k,'k',mix(1080,985,back),715,1.26,{motion:k.t>68.4?'celebrate':'surprised',emotion:'excited',from:k.t>68.4?68.4:63},.9)}},
  ]);
  if(open>0&&close<1){k.godrays(640,200,{alpha:.28*open*(1-close),spread:2.2});k.bloom(.3*open*(1-close));}
  walls(k,wide);
  k.wipe(62.8,{type:'flash',color:'#fff',dur:.4});
}
function ending(k){ // 72-78
  k.bg('#000');
  if(k.t<74.4){
    const d=k.t>=72.7;k.cam({zoom:1+k.p(72,74.4,'linear')*.12},()=>{k.layer({x:640,y:300,scale:3},()=>dial(k,0,0,d?'2':'1',false));k.ring(640,300,72.7,{color:AMBER,r:420,dur:.8});
      k.text(d?'DING.':'...',640,520,{size:52,font:SERIF,italic:true,fill:'#e9e4c4'})});
  }else if(k.t<76.2){
    k.plate(()=>liftCar(k,{squeeze:.6,floor:'2'}),{blur:7});who(k,'k',640,1190,2.35,{motion:'point-left',emotion:'excited',from:74.4,shadow:false},.9);walls(k,760);
  }else{
    k.text('THE END',640,330,{size:120,font:SERIF,fill:'#f4f0dc',tracking:10});
    k.text('of the introduction',640,420,{size:40,font:SERIF,italic:true,fill:AMBER,alpha:k.p(76.6,77)});
  }
}
const SHOTS=[[0,eye],[3.2,opening],[7,stopButton],[10.2,title],[14.6,slideTwo],[18.4,slideCard],[20.4,months],[25.4,overhead],[32.6,society],[40,election],[48.2,plot],[55,standoff],[57.6,bullet],[62.8,opens],[72,ending]];

export default defineFilm({
  id:'elevator-pitch',title:'ELEVATOR PITCH',tagline:'Going up. Eventually.',seconds:79,
  cast:{m:HL.cast.m,k:HL.cast.k,b:CO.cast.b,p:NA.cast.p,a:HL.cast.a,u:{name:'MAUDE',rig:asset('character.maude').rig}},
  lines:[
    {from:.3,to:3.1,who:'b',text:'You have until the third floor.'},
    {from:3.5,to:6.8,who:'m',text:'Picture a spoon. Now picture it subscribing.'},
    {from:7.2,to:10.1,who:'k',text:'I pressed STOP, so you don’t have to rush.'},
    {from:15,to:17.8,who:'m',text:'Which brings me to slide two.'},
    {from:20.7,to:23.4,who:'m',text:'But first, the spoon’s childhood.'},
    {from:26,to:28.9,who:null,text:'By day 400, the lift had a government.'},
    {from:29.3,to:32.2,who:'k',text:'I accept bribes in blueberry only.'},
    {from:36,to:39.4,who:'p',text:'Rent by the handrail has gone up again.'},
    {from:40.5,to:43.5,who:'k',text:'Elect me, and he never stops talking!'},
    {from:43.9,to:46.3,who:'b',text:'Elect me, and it ends.'},
    {from:48.5,to:51.3,who:'b',text:'Tonight, we press Door Open.'},
    {from:51.8,to:54.8,who:'m',text:'...and that was only the teaspoon market.'},
    {from:64.8,to:68.1,who:'b',text:'Wait. We haven’t heard how it ends.'},
    {from:68.5,to:70.9,who:'m',text:'Great. On to the appendix.'},
    {from:74.5,to:76.1,who:'k',text:'Pressed it again!'},
  ],
  draw(k){
    let shot=SHOTS[0][1];for(const [at,fn] of SHOTS)if(k.t>=at)shot=fn;
    k.captionStyle={size:32,fill:'#f4f0dc',accent:AMBER,bg:'#0b0f0ce0',y:shot===election?690:662};
    shot(k);
    if(shot!==overhead&&shot!==title&&shot!==ending){if(!(shot===opens&&k.t>63.5&&k.t<71))k.grade('horror',.35);k.vignette(.45)}
    k.grain(.1);
  },
  sound(s){
    s.music(asset('music.horror-music-box').tune,{from:0,to:10,gain:.35});
    s.q('impact_metal_clang',3.2,{gain:.35});s.q('door_close',3.2,{gain:.4});
    s.q('gameshow_buzzer',7.8,{gain:.25,rate:.7});s.q('sub_drop',7.8,{gain:.4});
    s.q('door_slam',10.6,{gain:.5});s.q('music_suspense_stab',10.7,{gain:.45});
    for(let i=0;i<13;i++)s.q('commercial_pop',10.85+i*.13+(i>7?.01:0),{gain:.25,rate:.8+i*.03});
    s.q('microwave_ding',12.7,{gain:.4});
    s.music(asset('music.muzak-office').tune,{from:14.6,to:25.4,gain:.3});
    s.q('riser_long',14.6,{gain:.25});s.q('commercial_whoosh_in',18.4,{gain:.4});
    for(const at of [20.4,22,23.6]){s.q('clipboard_clack',at,{gain:.5});s.q('gameshow_wheel_tick',at+.1,{gain:.25})}
    s.music(asset('music.horror-pulse').tune,{from:25.4,to:32.6,gain:.45});
    s.q('camera_click',25.4,{gain:.4});for(const at of [26,26.5,27,27.5])s.q('commercial_pop',at,{gain:.3});
    s.music(asset('music.muzak-office').tune,{from:32.6,to:40,gain:.3});
    for(let i=0;i<4;i++)s.q('impact_thud',32.6+i*.35,{gain:.3});s.q('paper_rustle',33.3,{gain:.4});
    s.q('crowd_cheer',40.2,{gain:.3});s.q('crowd_groan',45.6,{gain:.3});
    s.music(asset('music.horror-music-box').tune,{from:40,to:46.4,gain:.3});
    for(let i=0;i<12;i++)s.q('impact_thud',46.7+i*.07,{gain:.2,rate:1.5});
    s.bed('sub_hull_hum',46.4,57.6,.45);
    s.music(asset('music.horror-pulse').tune,{from:48.2,to:57.6,gain:.5});
    for(const at of [55,55.55,56.1])s.q('impact_boom',at,{gain:.35});
    s.q('riser_short',56.4,{gain:.5});s.q('reverse_swell',57,{gain:.4});
    s.q('sub_drop',58.4,{gain:.5});s.bed('station_offair_hum',58.5,62.6,.15);
    for(const at of [59,60,61,62])s.q('footstep_wood',at,{gain:.2,rate:.5});
    s.q('microwave_ding',62.8,{gain:.6});s.q('door_open_creak',63,{gain:.4});s.q('station_ident',63.4,{gain:.4});
    s.bed('amb_outdoor_street',63.2,71,.3);
    s.music(asset('music.horror-music-box').tune,{from:68.4,to:71,gain:.35});
    s.q('door_slam',71.2,{gain:.55});
    s.q('microwave_ding',72.7,{gain:.7});
    s.q('gameshow_buzzer',74.4,{gain:.25,rate:.7});
    s.q('music_suspense_stab',76.2,{gain:.45});s.q('microwave_ding',77.6,{gain:.4,rate:.8});
    s.bed('sub_hull_hum',71,79,.3);
  }
});
