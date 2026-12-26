// TAPE FOUR: recovered camcorder footage of a fifteen-minute sync, now in its eleventh year.
// Attentive viewers: the gnome gets closer in every room shot, and the wall clock never reaches 10:15.
import {createCanvas} from '../browser-canvas.mjs';
import {defineFilm,rig,ease,clamp,mix,rnd} from '../cine.mjs';
import * as H from '../../shows/human-in-the-loop/world.mjs';
import {meeting,longTable,crowd} from '../../shows/human-in-the-loop/ep2-art.mjs';
import {armchair} from '../../shows/human-in-the-loop/ep1-art.mjs';
import {locker,lift} from '../../shows/human-in-the-loop/ep3-art.mjs';
import {gnome} from '../../shows/carry-on/world.mjs';
import {doorway} from '../../shows/carry-on/ep2-art.mjs';
import {eyes} from '../../shows/carry-on/ep4-art.mjs';
import {armchair as velvet} from '../../shows/nobody-asked/ep4-art.mjs';
import {closet,swivel} from '../../substandard-art.mjs';

const memo=f=>{let v;return()=>v??=f()};
const A={
  room:memo(()=>meeting({slide:[]})),table:memo(()=>longTable(0)),crowd:memo(crowd),chair:memo(armchair),locker:memo(()=>locker(false)),
  gnome:memo(gnome),door:memo(doorway),eyes:memo(eyes),velvet:memo(velvet),lift:memo(lift),closet:memo(closet),canteen:memo(H.canteen),open:memo(H.openplan),swivel:memo(swivel)
};
const HAND='Comic Relief',MONO='DejaVu Sans Mono',TYPE='Courier 10 Pitch';
// Sets, their soft-focus copies, the vignette and the grain are painted once and reused:
// it is quicker, and it avoids allocating scratch canvases on every frame.
const stills=new Map();
function still(k,key,soft,fn){
  const id=key+'@'+soft;let c=stills.get(id);
  if(!c){
    c=createCanvas(1920,1080);const x=c.getContext('2d');x.setTransform(1.5,0,0,1.5,0,0);k.into(x,fn);
    if(soft){const q=createCanvas(Math.round(1920/soft),Math.round(1080/soft)),y=q.getContext('2d');y.imageSmoothingQuality='high';y.drawImage(c,0,0,q.width,q.height);
      x.setTransform(1,0,0,1,0,0);x.imageSmoothingQuality='high';x.drawImage(q,0,0,1920,1080)}
    stills.set(id,c);
  }
  k.ctx.drawImage(c,0,0,1280,720);
}
const keys=new Map(),set=(k,doc,soft=0)=>{if(!keys.has(doc))keys.set(doc,'set'+keys.size);still(k,keys.get(doc),soft,()=>k.art(doc,0,0,{anchor:'top'}))};
const shade=(k,a)=>still(k,'vignette'+a,0,()=>k.vignette(a));
let noise;
function grain(k,a){
  noise??=Array.from({length:4},(_,n)=>{const c=createCanvas(320,320),x=c.getContext('2d'),d=x.createImageData(320,320);for(let i=0;i<102400;i++){const v=rnd(i,n+11)>.5?255:0;d.data.set([v,v,v,Math.floor(rnd(i,n+31)*120)],i*4)}x.putImageData(d,0,0);return c});
  const i=Math.floor(k.t*24),c=k.ctx;c.save();c.globalAlpha*=a;
  for(let y=-Math.floor(rnd(i,1)*320);y<720;y+=320)for(let x=-Math.floor(rnd(i,2)*320);x<1280;x+=320)c.drawImage(noise[i%4],x,y);
  c.restore();
}

// ---------- camcorder ----------
// Handheld: a slow wander plus a nervous tremor, as a camera held by a delighted man.
function hand(k,fn,{x=640,y=360,zoom=1.06,rot=0,amp=1}={}){
  const t=k.t;
  k.cam({x:x+amp*(9*Math.sin(t*1.7)+4*Math.sin(t*4.3)),y:y+amp*(6*Math.sin(t*2.3+1)+3*Math.sin(t*5.9)),zoom,rot:rot+amp*.7*Math.sin(t*1.1)},fn);
}
function tear(k,amount){
  if(amount<=0)return;const c=k.ctx,cv=c.canvas,s=cv.width/1280,i=Math.floor(k.t*18);
  c.save();c.setTransform(1,0,0,1,0,0);
  for(let n=0;n<9;n++){const y=Math.floor(rnd(i,n)*660*s),h=Math.floor((8+rnd(n,i)*46)*s),off=(rnd(i+n,3)-.5)*260*s*amount;c.drawImage(cv,0,y,cv.width,h,off,y,cv.width,h)}
  c.restore();
  for(let n=0;n<5;n++)k.rect(0,rnd(i,n+20)*720,1280,2+rnd(n,i+5)*5,'#fff',{alpha:.3*amount});
}
// The rolling tracking band of a tired tape, copied in place (no scratch canvases).
function band(k){
  const c=k.ctx,cv=c.canvas,s=cv.width/1280,roll=(k.t*140)%920-100;c.save();c.setTransform(1,0,0,1,0,0);
  for(let i=0;i<22;i++){const y=Math.round((roll+i*4)*s),h=Math.round(4*s);if(y>=0&&y<cv.height-h)c.drawImage(cv,0,y,cv.width,h,Math.sin(i*2.3+k.t*31)*(22-i)*s*.2,y,cv.width,h)}
  c.restore();k.scanlines(.16);
}
function hud(k,date,time,{night=false,warn}={}){
  const fill=night?'#c8ffd0':'#ffffff',o={size:27,font:TYPE,weight:700,fill,quiet:true,stroke:'#000000',width:4};
  if(Math.floor(k.t*1.4)%2===0)k.circle(198,58,10,'#ff4438');
  k.text('REC',218,68,{...o,align:'left'});
  k.text(night?'0LUX NIGHTSHOT':'SP  ▶',1084,68,{...o,align:'right'});
  k.text(date,196,548,{...o,align:'left'});k.text(time,196,580,{...o,align:'left'});
  k.rr(1030,82,52,22,3,null,{stroke:fill,width:3});k.rect(1083,88,5,10,fill);k.rect(1035,87,k.t<60?30:k.t<90?18:7,12,k.t<90?fill:'#ff4438');
  if(warn)k.text(warn,640,110,{...o,size:24,fill:'#ffd23f'});
}
function finish(k,{grade,amount=1,damage=0,night=false}={}){
  if(grade)k.grade(grade,amount);
  if(night){shade(k,.85);grain(k,.34)}else{shade(k,.45);grain(k,.14)}
  band(k);
  // Every few seconds the old tape coughs.
  const glitch=Math.max(damage,(k.t%9.7)<.22?.5:0);tear(k,glitch);
  k.letterbox(4/3);
}

// ---------- the room ----------
function clock(k,x,y){
  k.circle(x,y,31,'#f7faf6',{stroke:'#1b2229',width:5});
  const a=(k.t*.9)%1*Math.PI*2;
  k.line([[x,y],[x+Math.sin(5.24)*14,y-Math.cos(5.24)*14]],'#1b2229',5);k.line([[x,y],[x+Math.sin(1.47)*24,y-Math.cos(1.47)*24]],'#1b2229',3);
  k.line([[x,y],[x+Math.sin(a*.08+1.4)*26,y-Math.cos(a*.08+1.4)*26]],'#c8281e',1.6);
}
function board(k,items,{title='QUICK SYNC (15 MIN)',scroll=0}={}){
  k.rr(20,30,510,308,10,'#f7faf6',{stroke:'#1b2229',width:6});
  k.text(title,353,100,{size:25,font:HAND,fill:'#1d4f91',quiet:true,max:326});k.rect(196,116,314,3,'#c8281e');
  k.layer({clip:[182,128,342,200]},()=>items.forEach(([text,done],i)=>{const y=160+i*40-scroll;if(y<110||y>360)return;
    k.text(text,200,y,{size:23,font:HAND,fill:done?'#7b8790':'#1b2229',align:'left',quiet:true,max:310});if(done)k.rect(198,y-8,Math.min(310,k.measure(text,{size:23,font:HAND})),3,'#c8281e')}));
}
const base=[['1. Say hi',false],['2. Snacks',false],['3. That is it',false]];
function room(k,{items=base,title,scroll=0,gnomeAt,soft=0}={}){
  set(k,A.room(),soft);clock(k,800,58);board(k,items,{title,scroll});
  if(gnomeAt){const [x,y,s]=gnomeAt;k.art(A.gnome(),x,y,{scale:s})}
}
const table=(k,y=692)=>k.art(A.table(),700,y,{scale:.9});
const day=(k,o={})=>{
  k.actor('j',735,708,1.08,{motion:o.j??'idle'});k.actor('a',862,708,1.08,{motion:o.a??'deadpan'});k.actor('w',978,708,1.08,{motion:o.w??'nervous'});k.actor('b',1076,708,1.04,{motion:'typing'});
};
function cobweb(k,x,y,s,dir=1,alpha=.7){
  k.layer({x,y,sx:dir*s,sy:s,alpha},()=>{for(let i=0;i<=4;i++){const a=i/4*Math.PI/2;k.line([[0,0],[Math.cos(a)*170,Math.sin(a)*170]],'#f4f7f8',1.6)}
    for(const r of [50,90,130,165])k.line(Array.from({length:9},(_,i)=>{const a=i/8*Math.PI/2,q=r*(i%2?.88:1);return [Math.cos(a)*q,Math.sin(a)*q]}),'#f4f7f8',1.3)});
}
function blink(k,x,y,s,i=0){const b=((k.t+i*1.37)%3.1)<.13?.1:1;k.art(A.eyes(),x,y,{scale:s,sy:b})}
function badge(k,x,y,name,s=1){k.layer({x,y,scale:s,rot:-4},()=>{k.rr(-58,-24,116,48,6,'#fff',{stroke:'#1b2229',width:3});k.rect(-55,-21,110,13,'#c8281e');k.text(name,0,16,{size:22,font:HAND,fill:'#1b2229',small:true})})}
function lamp(k,x,y,s=1,lit=true){
  k.layer({x,y,scale:s},()=>{k.ellipse(0,0,66,13,'#26343b');k.rect(-6,-290,12,290,'#8b9aa3',{stroke:'#1b2229',width:2});
    if(lit)k.circle(0,-290,230,k.rad(0,-290,230,'#ffe9a0aa','#ffe9a000'));
    k.poly([[-88,-258],[88,-258],[52,-372],[-52,-372]],lit?'#ffe9a0':'#b9a86a',{stroke:'#1b2229',width:4});
    badge(k,0,-150,'ABARA',.8)});
  blink(k,x,y-308*s,s*1.05,2);
}
// A person becomes furniture from the shoes upward.
function upholster(k,u,person,furniture,x,top,bottom){
  const cut=mix(bottom+20,top,u);
  if(u<1)k.layer({clip:[0,0,1280,cut]},()=>person(k));
  if(u>0)k.layer({clip:[0,cut,1280,800-cut]},()=>furniture(k));
  if(u>0&&u<1){for(let i=0;i<14;i++)k.rect(x-150+rnd(i,Math.floor(k.t*14))*220,cut-10+rnd(i,7)*20,30+rnd(i,3)*60,3,i%2?'#fff':'#7fe3c0',{alpha:.8});}
}
const chairJ=(k,x,y,s=1)=>{k.art(A.chair(),x,y,{scale:1.05*s});blink(k,x,y-165*s,1.1*s,0);badge(k,x,y-112*s,'JUNIPER',.8*s)};
const lockerW=(k,x,y,s=1)=>{k.art(A.locker(),x,y,{scale:.9*s});blink(k,x,y-182*s,1.15*s,1)};

// ---------- shots ----------
function coldOpen(k){
  const t=k.t,u=k.p(3,3.9,'inOut');
  hand(k,()=>{
    set(k,A.room());
    k.art(A.chair(),930,720,{scale:1.55});blink(k,930,476,1.6,0);badge(k,930,565,'JUNIPER',1.1);
    k.art(A.gnome(),1070,330,{scale:.45});
    k.actor('m',mix(640,470,u),mix(1570,1130,u),mix(3.7,2.3,u),{motion:'argue',emotion:'exhausted'});
  },{zoom:1.05+.04*Math.sin(t*2),amp:1.6});
  finish(k,{grade:'nightVision',night:true,damage:t<.5?1-t*2:0});
  hud(k,'YEAR 11','03:14 AM',{night:true});
}
function title(k){
  const t=k.t-5.6;
  k.bg('#14100e');k.rect(0,0,1280,720,k.lin(0,0,0,720,'#3a2618','#120b07'));
  for(let i=0;i<9;i++)k.rect(0,i*92+20,1280,3,'#00000055');
  k.cam({zoom:mix(1.2,1,ease.expoOut(clamp(t/2.5))),rot:mix(-5,-1.5,ease.out(clamp(t/3)))},()=>{
    k.rr(250,110,780,470,30,'#22262b',{stroke:'#000',width:6});
    k.rr(300,145,680,260,12,'#f2ead4');k.rect(300,145,680,44,'#c8472e');k.text('EVIDENCE  ·  DO NOT REWIND',640,176,{size:24,font:TYPE,fill:'#fff6e0',quiet:true});
    k.kinetic('TAPE FOUR',640,294,{start:5.9,size:112,font:'Anton',weight:400,fill:'#1b2229',style:'slam',stagger:.25});
    if(t>1.7)k.typed('the quick sync (15 min)',640,374,{start:7.3,cps:19,size:44,font:HAND,fill:'#1d4f91',align:'center',cursor:''});
    k.rr(390,430,500,110,55,'#0c0e10');
    for(const x of [460,820]){k.circle(x,485,44,'#e8e4d8');for(let i=0;i<6;i++){const a=i*Math.PI/3+k.t*2.4;k.line([[x,485],[x+Math.cos(a)*40,485+Math.sin(a)*40]],'#22262b',9)}k.circle(x,485,13,'#22262b')}
    k.rect(525,458,230,54,'#4a3426');
    k.layer({x:905,y:215,rot:9,scale:t>2.9?ease.back(clamp((t-2.9)/.4)):0},()=>{k.rr(-98,-30,196,60,6,'#ffe98a',{stroke:'#1b2229',width:3});k.text('4 of 4,912',0,10,{size:30,font:HAND,fill:'#1b2229'})});
  });
  shade(k,.6);grain(k,.2);k.oldFilm(.5);tear(k,t<.4?1-t*2.5:t>6.1?(t-6.1)*3:0);
}
function dayOne(k){
  const z=k.tween(11.9,18,1,1.13,'inOut');
  hand(k,()=>{
    room(k,{gnomeAt:[1062,190,.3]});
    day(k,{j:'nod'});
    k.actor('m',600,708,1.13,{motion:'point-left',from:12});
    table(k);
  },{zoom:z,y:370});
  finish(k,{grade:'golden',amount:.4});
  hud(k,'MAR 03  DAY 1','10:00 AM');
}
function selfie(k){
  const t=k.t;
  hand(k,()=>{
    room(k,{gnomeAt:[1050,190,.32],soft:5});k.actor('m',930,708,1.13,{motion:'point',from:18});table(k);
    k.actor('k',505,1150,2.55,{motion:t<20?'triumphant':'present',from:18,emotion:'excited',rot:-5});
  },{zoom:1.1,amp:1.8,rot:-3});
  // His own forearm, holding the camera.
  k.line([[230,780],[190,560],[140,470]],'#2a2f38',110);
  finish(k,{grade:'golden',amount:.35});
  hud(k,'MAR 03  DAY 1','10:09 AM',{warn:'SELFIE MODE'});
}
function oneMore(k){
  const t=k.t,done=base.map(([s])=>[s,true]);
  if(t<23.6){
    hand(k,()=>{room(k,{items:done,gnomeAt:[1040,190,.34]});day(k,{j:'warm',w:'celebrate'});k.actor('m',600,708,1.13,{motion:'warm',from:21.6});table(k)},{zoom:1.1,y:370});
  }else if(t<25.6){
    // The dolly zoom of a man who has just thought of something.
    const u=k.p(23.6,25.4,'inOut');
    k.stage3d({...k.vertigo(u,{from:1000,to:430}),x:640,y:360},[
      {z:1800,draw:()=>k.layer({x:640,y:360,scale:2.6},()=>{k.ctx.translate(-640,-360);room(k,{items:done,gnomeAt:[1010,200,.4]})})},
      {z:1000,draw:()=>k.actor('m',640,1190,2.6,{motion:'think',emotion:'confident'})}
    ]);
  }else{
    const u=k.p(25.6,26.1,'expoOut');
    k.cam({x:353,y:220,zoom:mix(2,2.35,u),shake:(1-u)*9},()=>room(k,{items:[...done,['4. ONE MORE ITEM',false]]}));
  }
  finish(k,{grade:t<23.6?'golden':'bleach',amount:t<23.6?.35:.8});
  hud(k,'MAR 03  DAY 1','10:14 AM');
}
function lapse(k){
  const u=k.p(27.6,33.4,'in'),year=Math.floor(u*3.99),days=Math.floor(u*1100)+1;
  const items=[...base.map(([s])=>[s,true]),...Array.from({length:60},(_,i)=>[`${i+4}. One more item`,i<u*55])];
  // Camera parked on a chair; nobody moves, the world does.
  k.cam({x:640,y:372,zoom:1.08},()=>{
    room(k,{items,scroll:u*55*40,gnomeAt:[1030,190,.36]});
    const phase=(u*u*14)%1,sky=['#8fd0ef','#ffb46a','#14264a','#c9e4ff'],i=Math.floor(phase*4),next=(i+1)%4,f=phase*4-i;
    for(const x of [1082]){k.rect(x,80,122,110,sky[i]);k.rect(x,80,122,110,sky[next],{alpha:f});k.circle(x+60,80+110*(phase*2%1),13,i>1?'#f4f0e4':'#ffd23f');for(let n=0;n<9;n++)k.circle(x+rnd(n,year)*118,84+((k.t*60*(1+rnd(n,2))+n*31)%102),4,['#ff9fb0','#4fa35c','#e8843f','#ffffff'][year])}
    k.art(A.gnome(),1030,190,{scale:.36});
    day(k,{j:'idle',w:'idle'});k.actor('m',600,708,1.13,{motion:'argue',from:27});table(k);
    cobweb(k,160,0,1,1,u);cobweb(k,1120,0,1.1,-1,clamp(u*1.6-.5));
    for(let n=0;n<Math.floor(u*26);n++){const x=660+(n%8)*52+rnd(n,1)*14;k.rect(x,596-Math.floor(n/8)*26,22,28,n%3?'#f7faf6':'#ffb87a',{stroke:'#1b2229',width:2})}
    k.rect(0,0,1280,720,'#1a2a5a',{alpha:.3*Math.max(0,Math.sin(u*u*14*Math.PI*2))});
  });
  finish(k,{damage:u>.93?(u-.93)*12:.08});
  hud(k,year?`YEAR ${year+1}`:`DAY ${Math.min(364,days)}`,['10:14 AM','03:52 PM','11:30 PM','06:05 AM'][Math.floor(u*u*40)%4],{warn:'▶▶ FAST FORWARD'});
}
function juniper(k){
  const t=k.t,u=k.p(34.2,37,'inOut');
  const soft=t<33.75?8:t<34?3:0;
  hand(k,()=>{
    room(k,{soft,items:[['87. One more item',true],['88. One more item',true],['89. One more item',false]],gnomeAt:[990,192,.42]});
    cobweb(k,1120,0,1.1,-1,.8);
    upholster(k,u,()=>k.actor('j',720,712,1.55,{motion:t<37?'concerned':'warm',from:33.5,emotion:'warm'}),()=>chairJ(k,720,700,1.55),720,130,712);
    k.actor('m',350,720,1.25,{motion:'point',from:39});
    k.actor('w',1030,712,1.15,{motion:'nervous'});
    table(k,752);
  },{zoom:mix(1.04,1.2,k.p(33.5,41)),x:mix(640,690,k.p(33.5,38)),y:390});
  finish(k,{grade:'cold',amount:.4,damage:t>34.2&&t<34.6?.5:0});
  hud(k,'YEAR 4','02:02 PM');
}
const LOG=[[42.9,'14:02  Item 89 opened. It is one more item.'],[43.9,'14:02  Kyle zooms in on the minutes.'],[44.9,'14:02  Kyle says "hey, that\'s me."'],[46.5,'14:03  The gnome has still not blinked.']];
function minutes(k){
  const t=k.t;
  if(t<42.8){
    hand(k,()=>{room(k,{gnomeAt:[960,192,.46],soft:6});k.actor('b',640,1350,3.2,{motion:'typing'})},{zoom:k.tween(41,42.8,1,1.18,'in')});
    finish(k,{grade:'horror',amount:.7});hud(k,'YEAR 4','02:02 PM');return;
  }
  const z=k.tween(42.8,49.5,1,1.09,'linear');
  k.cam({zoom:z},()=>{
    k.bg('#04140c');k.text('MINUTES  ·  LIVE  ·  DO NOT READ',206,140,{size:28,font:MONO,fill:'#7dff9a',align:'left',quiet:true});k.rect(206,156,868,3,'#2f8f5a');
    let y=215;for(const [at,text] of LOG){if(t<at)break;const rows=k.wrap(text,850,{size:32,font:MONO});let used=0;
      for(const row of rows){const n=Math.max(0,Math.floor((t-at)*48)-used);used+=row.length;k.text(row.slice(0,n),206,y,{size:32,font:MONO,fill:at>46?'#ffd23f':'#c8ffd6',align:'left',quiet:n<row.length});y+=44}y+=24}
    if(Math.floor(t*2.4)%2===0)k.rect(206,y-26,18,32,'#7dff9a');
  });
  k.scanlines(.3);shade(k,.6);grain(k,.14);tear(k,t>46.5&&t<46.9?.7:0);k.letterbox(4/3);
  hud(k,'YEAR 4','02:03 PM');
}
function whisper(k){
  const t=k.t;
  hand(k,()=>{
    room(k,{gnomeAt:[930,192,.5],soft:4});chairJ(k,780,700,1.2);k.actor('m',520,708,1.13,{motion:'argue'});table(k);
    k.actor('k',800,1190,2.7,{motion:'suspicious',from:49.5,emotion:'nervous',rot:4,gaze:t>51.4?'right':'camera'});
  },{zoom:1.12,amp:2,rot:4});
  finish(k,{grade:'cold',amount:.6});hud(k,'YEAR 6','11:48 PM',{warn:'SELFIE MODE'});
}

// ---------- security cameras ----------
const offs=new Map();
function offscreen(k,key,fn){
  let c=offs.get(key);if(!c)offs.set(key,c=createCanvas(640,360));
  const x=c.getContext('2d');x.setTransform(.5,0,0,.5,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over';x.fillStyle='#000';x.fillRect(0,0,1280,720);k.into(x,fn);return c;
}
const runner=(k,x,{flip=false,s=1.15,y=690,motion='walk'}={})=>{k.actor('k',x,y+(motion==='walk'?-Math.abs(Math.sin(k.t*11))*16:0),s,{motion,from:52,flip,emotion:'excited'});k.rr(x-110*s,y-405*s,220*s,415*s,6,null,{stroke:'#ffd23f',width:8});k.rr(x-70,y-405*s-46,140,44,4,'#ffd23f');k.text('KYLE',x,y-405*s-12,{size:34,font:MONO,fill:'#000',small:true,quiet:true})};
const along=(k,a,b,x0,x1)=>k.on(a,b)?mix(x0,x1,(k.t-a)/(b-a)):null;
const feeds=[
  ['BOARDROOM',k=>{room(k,{gnomeAt:[1010,192,.5]});chairJ(k,760,700);lamp(k,940,704,1);k.actor('m',600,708,1.13,{motion:'argue'});table(k);
    const a=along(k,52.6,54.4,420,1340),b=along(k,59,60.2,-80,420);if(a!=null)runner(k,a,{y:715,s:1.45});if(b!=null)runner(k,b,{y:715,s:1.45});if(k.t>=60.2)runner(k,420,{y:715,s:1.45,motion:'surprised'})}],
  ['LIFT LOBBY',k=>{set(k,A.lift());const x=along(k,54.2,55.8,-100,640);if(x!=null)runner(k,x,{s:1.45});if(k.on(55.8,56.4))runner(k,640,{s:mix(1.3,.7,k.p(55.8,56.4)),y:mix(690,580,k.p(55.8,56.4))})}],
  ['SUPPLY CLOSET',k=>{set(k,A.closet());k.art(A.gnome(),1010,640,{scale:1.3});const x=along(k,56.2,57.8,-100,1400);if(x!=null)runner(k,x,{s:1.5})}],
  ['CANTEEN',k=>{set(k,A.canteen());const x=along(k,57.6,59.2,-100,1400);if(x!=null)runner(k,x,{s:1.45})}]
];
function cctvLabel(k,x,y,w,h,name){
  k.rect(x,y,w,h,'#9fffc0',{alpha:.08});k.rect(x+8,y+8,k.measure(name,{size:19,font:MONO})+20,28,'#000000cc');
  k.text(name,x+18,y+29,{size:19,font:MONO,fill:'#e8fff0',align:'left',small:true,quiet:true});
}
function security(k){
  const t=k.t;k.bg('#050806');
  if(t<60.6){
    feeds.forEach(([name,fn],i)=>{const x=164+(i%2)*478,y=48+Math.floor(i/2)*272,w=474,h=268;
      k.ctx.drawImage(offscreen(k,'f'+i,fn),x,y,w,h);cctvLabel(k,x,y,w,h,`CAM ${i+1}  ${name}`)});
  }else{
    // Every feed is the meeting. Then the camera falls into the middle one.
    const zoom=mix(1,3,k.p(63,64.4,'in')),c=offscreen(k,'f0',feeds[0][1]);
    k.cam({zoom},()=>{for(let i=0;i<9;i++){const x=164+(i%3)*318,y=80+Math.floor(i/3)*180,w=314,h=176,on=t>60.6+[0,.5,.9,1.2,0,1.4,1.6,1.7,1.8][i];
      if(on){k.ctx.drawImage(c,x,y,w,h);cctvLabel(k,x,y,w,h,`CAM ${i+1}`)}else{k.rect(x,y,w,h,'#111a14');k.text('NO EXIT',x+157,y+96,{size:24,font:MONO,fill:'#5fae7a',small:true})}}});
  }
  k.grade('nightVision',.35);k.scanlines(.28);grain(k,.2);tear(k,Math.abs(t-60.6)<.25?.9:0);k.letterbox(4/3);
  k.rect(420,14,440,32,'#000000d0');
  k.text(`SECURITY  YR 7  ${String(2+Math.floor(t)%10).padStart(2,'0')}:${String(Math.floor(t*7)%60).padStart(2,'0')}`,640,36,{size:22,font:MONO,fill:'#c8ffd0',quiet:true});
}
function droste(k){
  const t=k.t,r=.34;
  const c=offscreen(k,'droste',k=>{
    set(k,A.room());
    k.rect(415,187,450,346,'#e9e4d4');
    k.actor('m',300,712,1.2,{motion:'argue'});k.actor('k',992,712,1.2,{motion:'surprised',from:64,emotion:'nervous'});
    lamp(k,1100,712,1);chairJ(k,210,712,.9);
    k.rr(640-1280*r/2-14,360-720*r/2-14,1280*r+28,720*r+28,12,'#1b2229');
  });
  const x=k.ctx,phase=ease.inOut(clamp((t-64.3)/3.6))*2.4,f=phase%1;
  for(let i=0;i<6;i++){const s=r**(i-f);x.drawImage(c,640-640*s,360-360*s,1280*s,720*s);
    if(i<5){const q=s*r;x.fillStyle='#1b2229';x.fillRect(640-652*q,360-372*q,1304*q,744*q)}}
  k.grade('horror',.55);k.scanlines(.2);shade(k,.7);grain(k,.2);k.letterbox(4/3);
  hud(k,'YEAR 7','??:?? ??');
}
function furniture(k){
  const t=k.t,uA=k.p(68.5,70.5,'inOut'),uW=k.p(71.7,73.4,'inOut');
  const x=k.tween(67.8,75,470,810,'inOut');
  k.stage3d({x,y:380,z:k.tween(67.8,75,-80,90),lens:1000},[
    {z:1500,draw:()=>k.layer({x:640,y:360,scale:1.75},()=>{k.ctx.translate(-640,-360);set(k,A.room(),6);k.art(A.gnome(),930,330,{scale:.5})})},
    {z:1000,draw:()=>{
      upholster(k,uA,()=>k.actor('a',470,690,1.3,{motion:'deadpan'}),()=>lamp(k,470,690,1.25),470,190,690);
      upholster(k,uW,()=>k.actor('w',860,690,1.3,{motion:'think',from:67.8}),()=>lockerW(k,860,690,1.3),860,185,690);
      chairJ(k,1150,690,1.05);
    }},
    {z:640,draw:()=>{k.art(A.velvet(),190,900,{scale:1.05});}}
  ]);
  finish(k,{grade:'night',amount:.55,damage:Math.abs(t-71.6)<.2?.6:0});
  hud(k,'YEAR 9','07:30 PM');
}
// Night vision: the furniture only moves while the camera looks away.
function dark(k,stage){
  return k=>{
    hand(k,()=>{
      k.layer({x:640,y:360,scale:1.04},()=>{k.ctx.translate(-640,-360);set(k,A.room())});
      if(stage<2)k.art(A.gnome(),[960,720][stage],[320,440][stage],{scale:[.5,1][stage]});
      if(stage===0){chairJ(k,330,640,.75);lamp(k,620,620,.7,false);lockerW(k,900,640,.75)}
      if(stage===1){chairJ(k,360,700,1.2);lamp(k,610,690,1,false);lockerW(k,830,700,1.1)}
      if(stage===2){lockerW(k,960,760,1.55);lamp(k,330,800,1.5,false);chairJ(k,590,790,1.8);k.art(A.gnome(),345,650,{scale:2.5})}
    },{zoom:1.08,amp:1.5+stage});
  };
}
function sneaking(k){
  const t=k.t;
  const away=k=>hand(k,()=>{k.bg('#8c968f');set(k,A.open());k.actor('m',560,880,1.8,{motion:'nervous',emotion:'nervous'});k.actor('k',880,880,1.8,{motion:'suspicious',emotion:'nervous'})},{zoom:1.15,amp:2});
  if(t<76.8)dark(k,0)(k);
  else if(t<78)k.whip(77,dark(k,0),away,{dir:1});
  else if(t<79.6)k.whip(79.4,away,dark(k,1),{dir:-1});
  else if(t<81)k.whip(80.6,dark(k,1),away,{dir:1});
  else if(t<83)k.whip(82.6,away,dark(k,2),{dir:-1});
  else dark(k,2)(k);
  k.spot([[640+90*Math.sin(t*1.3),380+40*Math.sin(t*2.1),t<83?560:680]],{dark:.8});
  finish(k,{grade:'nightVision',night:true,damage:t>82.9&&t<83.3?.8:0});
  hud(k,'YEAR 9','03:00 AM',{night:true});
}
function confession(k){
  const t=k.t,kyle=t>=91.5&&t<93.6;
  hand(k,()=>{
    k.bg('#08090c');k.layer({alpha:.45},()=>{set(k,A.room(),8);lamp(k,1010,712,1.2,false)});
    if(kyle){k.actor('k',640,1260,2.9,{motion:'think',from:91.5,emotion:'neutral'})}
    else k.actor('m',640,mix(1430,1520,k.p(86,96)),mix(3.2,3.5,k.p(86,96)),{motion:t>93.6?'shy':'concerned',emotion:'exhausted',from:86});
  },{zoom:1.04,amp:.9});
  k.spot([[640,320,520]],{dark:.8});
  k.rect(0,0,1280,720,k.rad(640,720,560,'#ffcf7a44','#ffcf7a00'));
  finish(k,{night:true});
  hud(k,'YEAR 11','03:09 AM',{night:true});
}
function release(k){
  const t=k.t;
  if(t<100.6){
    const u=k.p(99,100.6,'in');
    hand(k,()=>{
      set(k,A.room());k.art(A.gnome(),1030,192,{scale:.4});
      chairJ(k,800,710,1);lamp(k,950,710,.95);lockerW(k,1070,710,.85);
      k.actor('m',490,740,1.55,{motion:t<99?'concerned':'present',from:t<99?96:99,emotion:t<99?'nervous':'triumphant'});
      k.actor('k',250,740,1.45,{motion:'nod',from:96});
    },{zoom:mix(1.05,1.18,k.p(96,100.6)),y:390});
    finish(k,{grade:'night',amount:.5*(1-u)});
    k.rect(0,0,1280,720,'#fff6cf',{alpha:u*.55});
    hud(k,'YEAR 11','03:12 AM');return;
  }
  const u=k.p(100.8,102.2,'inOut'),o=ease.back(k.p(100.6,101.4,'linear'));
  hand(k,()=>{
    set(k,A.room());k.art(A.door(),1010,560,{scale:1.05*o});k.godrays(1010,300,{alpha:.4,dir:Math.PI*.75,spread:2.4});
    k.art(A.gnome(),1030,560,{scale:.9});
    upholster(k,1-u,()=>k.actor('j',720,712,1.15,{motion:'celebrate',from:101.8}),()=>chairJ(k,720,712,1),720,230,712);
    upholster(k,1-u,()=>k.actor('a',880,712,1.15,{motion:'salute',from:102}),()=>lamp(k,880,712,1),880,230,712);
    upholster(k,1-u,()=>k.actor('w',1035,712,1.15,{motion:'celebrate',from:102.2}),()=>lockerW(k,1035,712,.9),1035,230,712);
    k.actor('m',530,725,1.3,{motion:'triumphant',from:101});k.actor('k',310,725,1.3,{motion:'celebrate',from:101});
    k.confetti(101.4,{x:640,y:260,count:110});
  },{zoom:1.06,y:370});
  finish(k,{grade:'golden',amount:.6});
  hud(k,'YEAR 11  ·  FREE','03:13 AM');
}
function invite(k){
  const t=k.t-105,u=ease.expoOut(clamp(t/.22));
  k.bg('#1a0a0a');k.rays(640,360,'#3a0f0c',{count:18,speed:.02});
  k.cam({shake:t<.6?22*(1-t/.6):0,zoom:mix(2.4,1,u)*(1+t*.012)},()=>{
    k.rr(250,100,780,470,28,'#ffffff',{stroke:'#c8281e',width:10});k.rr(250,100,780,92,[28,28,0,0],'#c8281e');
    k.text('1 NEW INVITE',640,165,{size:54,font:'Anton',weight:400});
    k.text('Quick follow-up',640,272,{size:66,weight:800,fill:'#1b2229'});
    k.text('15 min  ·  Repeats forever',640,335,{size:36,fill:'#5b6a72'});
    k.text('Organiser: MINUTES',640,385,{size:30,fill:'#5b6a72',weight:500});
    const hit=t>2.2;
    k.button(470,475,300,86,hit?'ACCEPTED':'ACCEPT',{fill:hit?'#2f9f5a':'#2f6bff',size:36,press:107.2});
    k.button(810,475,300,86,'ACCEPT',{fill:'#8b9aa3',size:36});
    if(t>1){const q=k.p(106,107.2,'inOut');k.art(A.gnome(),mix(1150,590,q),mix(800,650,q)-Math.abs(Math.sin(q*12))*30,{scale:1.5})}
  });
  if(t<.3)k.aberration(14*(1-t/.3));shade(k,.6);grain(k,.2);tear(k,t>3.3?(t-3.3)*1.6:0);
}
const CREDITS=['TAPE FOUR','Matthew ........ One More Item','Kyle ............ Camera, Delight','Juniper ................. Seating','Dr. Abara ............... Lighting','Wen ...................... Storage',
  'MINUTES ......... Minutes (also yours)','Alan the gnome ...... Actual chair','No snacks were harmed, or present.','Tapes 5 through 4,912 are all item 89.'];
function credits(k){
  k.bg('#06080a');
  k.layer({alpha:.22},()=>{set(k,A.room(),5);k.actor('b',1000,708,1.1,{motion:'typing'});table(k)});
  k.credits(CREDITS,108.3,114.2,{size:34});
  k.scanlines(.25);grain(k,.3);tear(k,(k.t%3.1)<.2?.6:0);k.letterbox(4/3);
}
function chairman(k){
  const t=k.t;
  const spin=Math.sin(clamp((t-115.4)/2.2)*Math.PI*4)*(t>115.4&&t<117.6?1:0);
  k.cam({x:640+Math.sin(t*.7)*40,y:370,zoom:1.06},()=>{
    set(k,A.room());k.art(A.gnome(),1040,192,{scale:.4});
    k.layer({x:600+spin*90,y:0,sx:1-Math.abs(spin)*.35},()=>{k.ctx.translate(-600,0);
      // Matthew, now ergonomic: his face is the backrest.
      k.art(A.swivel(),600,716,{scale:1.9});
      k.layer({clip:c=>c.ellipse(600,338,82,104,0,0,Math.PI*2)},()=>k.actor('m',600,830,1.4,{motion:'idle',from:113.6,shadow:false}));
      k.ellipse(600,338,82,104,null,{stroke:'#04080a',width:8});badge(k,600,470,'MATTHEW',1.2)});
    k.actor('k',930,725,1.35,{motion:t>116?'celebrate':'surprised',from:113.6});
  });
  k.grade('cold',.4);k.scanlines(.25);shade(k,.6);grain(k,.22);tear(k,t<113.9?(113.9-t)*2:t>117.6?(t-117.6)*2.5:0);k.letterbox(4/3);
  k.rect(182,40,270,38,'#000000d0');k.text('CAM 1   YEAR 12',196,68,{size:27,font:MONO,fill:'#e8fff0',align:'left',quiet:true});
}
function end(k){
  k.bg('#000');k.text('TAPE ENDS. MEETING DOES NOT.',640,372,{size:44,font:TYPE,fill:'#e8fff0'});grain(k,.2);
}
const SHOTS=[[0,coldOpen],[5.6,title],[12,dayOne],[18,selfie],[21.5,oneMore],[27.4,lapse],[33.5,juniper],[41,minutes],[49.5,whisper],[52.4,security],[64.3,droste],[67.8,furniture],[75,sneaking],[86,confession],[96,release],[105,invite],[108.8,credits],[113.6,chairman],[118,end]];

export default defineFilm({
  id:'tape-four',title:'TAPE FOUR',tagline:'A quick fifteen-minute sync. Year eleven.',seconds:120,
  cast:{m:H.cast.m,k:H.cast.k,j:H.cast.j,a:H.cast.a,w:H.cast.w,b:{...H.cast.b,name:'MINUTES'}},
  ads:[],
  lines:[
    {from:.4,to:3.2,who:'m',text:'Okay. This is gonna be a quick one.'},
    {from:3.3,to:5.5,who:'k',text:"It's year eleven, bro."},
    {from:12.5,to:15,who:'m',text:'Three items. Fifteen minutes.'},
    {from:15.3,to:17.7,who:'k',text:"I'm filming ALL of it!"},
    {from:18.3,to:21.3,who:'k',text:'Camera guy. Best job. I can leave whenever.'},
    {from:21.8,to:23.5,who:'m',text:"And that's it."},
    {from:23.8,to:25.6,who:'m',text:'...Actually.'},
    {from:25.8,to:27.3,who:'k',text:'Ha! Classic.'},
    {from:33.8,to:36.4,who:'k',text:"Juniper? You've gone upholstered."},
    {from:36.7,to:38.9,who:'j',text:"I'm fine. I'm comfy."},
    {from:39.1,to:40.9,who:'m',text:'Great. Sit on that.'},
    {from:45.8,to:47.6,who:'k',text:"Hey, that's me!"},
    {from:49.7,to:52.2,who:'k',text:"I'm making a break for it."},
    {from:61.3,to:64.2,who:'k',text:'Every door is this meeting!'},
    {from:65,to:67.6,who:'m',text:'Good, you’re back. Item ninety.'},
    {from:69,to:71.5,who:'a',text:'I am a lamp now. Noted.'},
    {from:72.2,to:74.6,who:'w',text:'Is there a form for this?'},
    {from:75.2,to:76.8,who:'k',text:'They seem fine.'},
    {from:78,to:79.5,who:'j',text:'Circling back...'},
    {from:81.1,to:82.5,who:'a',text:'Just looping in.'},
    {from:83.4,to:85.8,who:'w',text:'Do you have a quick sec?'},
    {from:86.4,to:88.8,who:'m',text:'I never had a fourth item.'},
    {from:89,to:91.4,who:'m',text:"I've been winging it since 10:14."},
    {from:91.7,to:93.5,who:'k',text:'What about snacks?'},
    {from:93.8,to:95.8,who:'m',text:'There were no snacks.'},
    {from:96.3,to:98.3,who:'k',text:'Say it. Say the words.'},
    {from:98.6,to:102,who:'m',text:"I'll give you all... five minutes back."},
    {from:114,to:115.6,who:'m',text:'One more thing.'},
    {from:115.8,to:118,who:'k',text:"HE'S GOT WHEELS NOW!"}
  ],
  draw(k){
    k.captionStyle={y:658,size:32,accent:'#ffd23f',bg:'#000000d0'};
    let fn=SHOTS[0][1];for(const [at,f] of SHOTS)if(k.t>=at)fn=f;
    k.bg('#000');fn(k);
  },
  sound(s){
    const muzak={bpm:108,chords:'Cmaj7 A7 Dm7 G7',drums:{shaker:'x.x.',wood:'....x.......x...'},parts:[{voice:'marimba',pattern:'x..x..x.',mode:'arp',gain:.45},{voice:'bass',mode:'root',octave:2,pattern:'x.......x.....x.'}],melody:[{voice:'whistle',notes:'E5:6 G5:2 C#5:8 D5:6 F5:2 D5:4 B4:4',loop:true,gain:.35}]};
    const box={bpm:76,chords:'Am F Dm E',parts:[{voice:'bell',pattern:'x.x.x.x.',mode:'arp',octave:5,gain:.3},{voice:'pad',pattern:'x...............',length:16,octave:3,gain:.35}]};
    const creep={bpm:60,chords:'Am Bb',beatsPerChord:8,drums:{kick:'x..x............'},parts:[{voice:'strings',pattern:'x...............................',length:32,octave:3,gain:.35},{voice:'sub',mode:'root',octave:1,pattern:'x...............',length:14}]};
    s.bed('station_offair_hum',0,120,.16);
    s.bed('amb_office',12,49,.25);
    s.music(creep,{from:0,to:5.4,gain:.45});
    s.q('camera_click',.1,{gain:.6});s.q('station_channel_switch',5.4,{gain:.6});s.q('reverse_swell',4.2,{gain:.35});
    s.q('impact_thud',6,{gain:.6});s.q('impact_thud',6.3,{gain:.6});s.q('keyboard_typing',7.3,{gain:.35,to:8.6});s.q('commercial_pop',8.5,{gain:.5});
    s.music(box,{from:6,to:11.6,gain:.45});s.q('station_channel_switch',11.7,{gain:.55});
    s.music(muzak,{from:12,to:23.6,gain:.5});
    s.q('music_suspense_stab',24,{gain:.4});s.q('riser_short',23.9,{gain:.35});s.q('impact_boom',25.6,{gain:.5});
    s.music({...muzak,bpm:176},{from:27.4,to:33.3,gain:.5,fadeOut:.4});s.q('station_channel_switch',27.3,{gain:.45});
    for(let i=0;i<14;i++)s.q('gameshow_wheel_tick',27.6+i*.4,{gain:.2,rate:1+i*.05,to:28+i*.4});
    s.music(box,{from:33.5,to:41,gain:.5});s.q('fabric_rustle',34.4,{gain:.6,rate:.7});s.q('fabric_rustle',35.6,{gain:.6,rate:.6});s.q('commercial_pop',37,{gain:.6,rate:.6});
    s.music(creep,{from:41,to:52,gain:.45});s.q('keyboard_typing',43,{gain:.5});s.q('keyboard_typing',44.9,{gain:.5,to:47.2});s.q('music_suspense_stab',46.5,{gain:.35});
    s.music({bpm:150,chords:'Am Am F E',drums:{kick:'x...x...',hat:'xxxx',snare:'....x...'},parts:[{voice:'bass',mode:'root',octave:2,pattern:'x.x.x.x.'},{voice:'pluck',mode:'arp',octave:4,pattern:'x.xx'}]},{from:52.4,to:60.6,gain:.5});
    for(const at of [52.8,54.4,56.3,57.8,59.2])s.q('footsteps_walk',at,{gain:.55,rate:1.5,to:at+1.3});
    for(const at of [54.2,56.2,57.6,59])s.q('door_close',at,{gain:.45});
    s.q('station_channel_switch',60.6,{gain:.6});for(let i=0;i<6;i++)s.q('camera_click',60.7+i*.25,{gain:.45});
    s.music(creep,{from:60.6,to:67.8,gain:.5});s.q('riser_long',63,{gain:.35,to:67});s.q('impact_boom',67.8,{gain:.45});
    s.music(box,{from:68,to:75,gain:.45});s.q('commercial_pop',70.4,{gain:.6,rate:.5});s.q('light_switch',70.5,{gain:.6});s.q('impact_metal_clang',73.3,{gain:.4});
    s.music(creep,{from:75,to:83,gain:.5});
    for(const at of [76.9,79.3,80.5,82.5])s.q('whoosh_fast',at,{gain:.5});
    for(const at of [78,81,83])s.q('chair_scrape',at,{gain:.6});
    s.q('music_suspense_stab',83,{gain:.55});s.q('crowd_gasp',82.9,{gain:.35});
    s.music({bpm:70,chords:'Fmaj7 Em7 Dm7 Cmaj7',parts:[{voice:'piano',pattern:'x.......x.......',mode:'arp',gain:.4},{voice:'strings',pattern:'x...............',length:16,gain:.22}]},{from:86,to:93.6,gain:.45,fadeOut:.1});
    s.q('riser_long',96.5,{gain:.4,to:100.4});s.q('door_open_creak',100.3,{gain:.6});
    s.music({bpm:132,chords:'C F G C',drums:{kick:'x...x...',clap:'....x...',tamb:'x.x.'},parts:[{voice:'brass',pattern:'x..x..x.',gain:.4},{voice:'bass',mode:'root',octave:2,pattern:'x.x.'}],melody:[{voice:'bell',notes:'C6:2 E6:2 G6:4 A6:2 G6:2 E6:4 D6:2 E6:2 C6:8',loop:true}]},{from:100.6,to:104.75,gain:.55,fadeOut:.05});
    s.q('crowd_cheer',101.3,{gain:.45,to:104.7});s.q('fabric_rustle',101,{gain:.6});
    s.q('impact_boom',105,{gain:.75});s.q('klaxon_alarm',105,{gain:.3,to:106.3});s.q('phone_ring_office',105.1,{gain:.5,to:107});s.q('commercial_pop',107.2,{gain:.8});s.q('gameshow_correct',107.3,{gain:.4});
    s.music(muzak,{from:108.8,to:113.5,gain:.45,fadeOut:.3});
    s.q('station_channel_switch',113.5,{gain:.55});s.q('chair_scrape',115.4,{gain:.65});s.q('whoosh_slow',115.8,{gain:.5});s.q('crowd_cheer',116.2,{gain:.2,to:118});
    s.music({bpm:96,chords:'C',parts:[],melody:[{voice:'marimba',notes:'G5:2 E5:2 C5:2 -:2 C#5:10'}]},{from:118,to:120,gain:.5});
  }
});
