import {defineFilm} from '../cine.mjs';
import {cast} from '../../shows/dead-weight/world.mjs';
import {linen,frame,moon,lettering,gunungan,puppet,shoebox,receipt,dragon,submit,filingScroll} from './shadow-tax-art.mjs';

const TITLE='SHADOW PUPPET TAX SEASON';
const TAGLINE='Every receipt casts a shadow.';
const lines=[
  [1.7,4.6,'k','The moon is up. My taxes are not.'],
  [5.0,7.35,'m','What tribute did you bring?'],
  [7.55,9.9,'k','A shoebox. It has a pulse.'],
  [16.4,19.6,'m','The Shoebox of Infinite Paper. Open it slowly.'],
  [20.4,23.7,'k','It ate my dining table in February.'],
  [25.1,28.2,'m','A $4.50 coffee. Was it for business?'],
  [28.5,31.5,'k','I thought about work while I drank it.'],
  [31.9,35.2,'m','That is not what a business expense is.'],
  [36.9,39.9,'k','Is that a dragon or the paper shredder?'],
  [40.4,43.7,'m','The Receipt Dragon. It can smell an estimate.'],
  [44.2,47.6,'m','Hold the line with the Abacus of Balance!'],
  [48.0,51.5,'k','I have the Red Pen of Deduction. No eraser.'],
  [52.0,55.95,'m','Strike the coffee from the return. Do not strike the dragon.'],
  [56.25,59.4,'k','Crossed out. Where is the submit button?'],
  [60.3,63.0,'m','There! Before the last stroke!'],
  [72.1,73.95,'k','Did it go through?'],
  [76.0,79.0,'m','Accepted. A refund of $12.00.'],
  [79.7,83.6,'k','I can finally afford to stop thinking about that coffee.'],
  [92.6,95.95,'m','Now, let us discuss your quarterly installments.']
].map(([from,to,who,text])=>({from,to,who,text}));

function player(k,who,x,y,options){
  puppet(k,who,x,y,{...options,talking:lines.some(l=>l.who===who&&k.on(l.from,l.to))});
}

function dial(k,x,y,minute,second,r=55){
  moon(k,x,y,r,minute,second);
  lettering(k,'APRIL 30',x,y+r+28,{size:17,tracking:3,small:true,quiet:true});
  lettering(k,`11:${minute} PM`,x,y+r+55,{size:22,tracking:1});
}

function lamp(k){
  const lit=k.p(.1,2.25,'inOut');
  k.circle(639,454,176,k.rad(639,454,176,'#ffd67eac','#e9873a00'),{alpha:lit});
  k.ellipse(639,473,36,6,'#613422');
  k.poly([[600,462],[676,462],[665,473],[614,473]],'#271308',{stroke:'#af6230',width:2});
  k.layer({x:641,y:462,rot:6*k.wave(.62),scale:lit},()=>{
    const c=k.ctx;c.beginPath();c.moveTo(-3,0);c.bezierCurveTo(-23,-12,9,-39,1,-48);
    c.bezierCurveTo(31,-20,14,-3,-3,0);c.closePath();
    k.ink(k.lin(0,-45,0,0,'#e57629','#fff3af'));
  });
}

function cold(k){
  dial(k,640,171,58,47+k.t*.91,64);
  lamp(k);
  const enter=k.p(.45,4.6,'inOut'),guide=k.p(2.4,6.1,'inOut');
  player(k,'k',k.mix(73,422,enter),445,{scale:1.15,action:'carry',prop:'box',lift:Math.abs(k.wave(1.15))*(1-enter)*16});
  player(k,'m',k.mix(1195,886,guide),442,{scale:1.19,face:-1,prop:'abacus',lift:Math.abs(k.wave(1.12))*(1-guide)*12});
  k.rect(0,0,1280,608,'#100704',{alpha:.94*(1-k.p(0,2.4,'inOut'))});
}

function title(k){
  const lift=k.p(10,11.55,'out');
  gunungan(k,640,k.mix(696,351,lift),.99);
  const side=k.mix(38,0,lift);
  k.layer({x:640,y:341+side,alpha:k.p(10.35,11.4)},()=>{
    k.poly([[-444,-20],[-408,-101],[408,-101],[444,-20],[408,87],[-408,87]],'#180d0a',{stroke:'#a36536',width:3});
    k.poly([[-421,-20],[-395,-89],[395,-89],[421,-20],[395,75],[-395,75]],'none',{stroke:'#eebb70',width:1.6});
    for(const sign of [-1,1])k.star(sign*378,-10,17,'#b9824c',{points:8,inner:.38});
    lettering(k,'SHADOW PUPPET',0,-24,{size:54,tracking:4,fill:'#f4ca83',max:724});
    lettering(k,'TAX SEASON',0,44,{size:68,tracking:7,fill:'#fff0b8',max:724});
  });
  lettering(k,TAGLINE,640,514,{size:26,italic:true,fill:'#391b11',alpha:k.p(11.4,12.2)});
}

function spill(k,amount){
  for(let i=0;i<24;i++){
    const u=(k.t*.36+i*.079)%1,angle=i*2.399;
    const x=630+Math.cos(angle)*u*(50+216*amount),y=490-((126+220*amount)*Math.sin(Math.PI*u))+u*42;
    k.layer({alpha:k.clamp((1-u)*5)*k.clamp(u*14)*amount},()=>receipt(k,x,y,.41+i%5*.066,angle*28+u*94));
  }
}

function shoeboxAct(k){
  const open=k.p(19.1,20.6,'inOut');
  if(k.on(24.3,32.1)){
    k.circle(640,335,270,k.rad(640,335,270,'#ffdc97','#e7ab6500'));
    k.layer({x:640,y:364,rot:2.2*k.wave(.35)},()=>{
      receipt(k,0,-14,4.1,0);
      k.rect(-75,-14,150,115,'#e8ba78');
      lettering(k,'COFFEE',0,18,{size:24,tracking:3});
      lettering(k,'$4.50',0,74,{size:39});
    });
    player(k,'m',294,544,{scale:1.65,action:'inspect',prop:'abacus'});
    player(k,'k',962,546,{scale:1.56,face:-1,action:'worry'});
  }else{
    if(k.t>19.1)spill(k,open);
    player(k,'m',375,449,{scale:1.17,action:k.t>19?'inspect':'idle',prop:'abacus'});
    player(k,'k',920,447,{scale:1.2,face:-1,action:k.t>19?'worry':'carry'});
    shoebox(k,640,510,1.12,open);
  }
}

function battle(k){
  const reveal=k.p(36,38.7,'out'),rush=k.p(45.7,47.2,'inOut')*(1-k.p(48.4,51.5,'inOut'));
  const fire=k.p(40.3,41.4)*(1-k.p(54,56.2))*(.6+.4*k.wave(.4,.15));
  dragon(k,k.mix(1198,813,reveal)+24*k.wave(.38),233+18*k.wave(.29),{scale:1.19,fire});
  player(k,'m',223+64*rush,469,{scale:1.15,action:k.t<44?'inspect':'strike',prop:'abacus',lift:29*rush});
  const cross=k.p(53.8,54.8,'inOut')*(1-k.p(55.5,56.4,'inOut'));
  player(k,'k',477+58*cross,444,{scale:1.21,action:k.t<48?'worry':'strike',prop:k.t>=48?'pen':undefined,lift:38*cross});
  if(k.on(53.5,56.25))k.layer({x:666,y:337,rot:-12},()=>{
    receipt(k,0,0,1.37,0);
    k.trace([[-26,-39],[26,45]],k.p(54,54.45),'#a72f2d',5);
    k.trace([[26,-39],[-26,45]],k.p(54.45,55),'#a72f2d',5);
  });
}

function suspended(k,group){
  for(let i=group;i<27;i+=2){
    const a=i*2.399,dist=103+i*13,phase=k.wave(.31,i*.21);
    receipt(k,650+Math.cos(a)*dist,342+Math.sin(a)*dist*.52+19*phase,.37+i%4*.12,i*43+phase*24,{ember:i%3===1});
  }
}

function showstopper(k){
  const u=k.p(63.5,72.1,'inOut'),orbit=Math.sin((u-.5)*Math.PI),dolly=Math.sin(u*Math.PI);
  const freeze=63.5;
  const action=()=>{
    k.stage3d({x:640+128*orbit,y:320-37*dolly,z:62*dolly,lens:1000,roll:orbit*5},[
      {z:1240,draw:()=>dragon(k,932,252,{scale:1.19,fire:.63})},
      {z:1115,draw:()=>suspended(k,1)},
      {z:1060,draw:()=>player(k,'m',245,449,{scale:1.2,action:'strike',lift:55,prop:'abacus'})},
      {z:1000,draw:()=>{
        const jump=k.p(60,freeze,'inOut');
        submit(k,654,225,.8,jump===1);
        player(k,'k',k.mix(420,449,jump),438,{scale:1.08,action:'reach',lift:114*jump});
      }},
      {z:863,draw:()=>suspended(k,0)}
    ]);
  };
  if(k.t<freeze)action();else k.atTime(freeze,action);
  lettering(k,'11:59:59 PM',640,146,{size:25,tracking:4,fill:'#fff0bc',stroke:'#432217',width:3});
}

function resolution(k){
  const dissolve=k.p(74,76.2,'inOut');
  dragon(k,846,220,{alpha:1-dissolve,scale:1.19-.2*dissolve});
  for(let i=0;i<20;i++){
    const a=i*2.399,u=dissolve;
    k.layer({alpha:4*u*(1-u)},()=>receipt(k,847+Math.cos(a)*(26+196*u),230+Math.sin(a)*87*u+i*6*u,.33+u*.2,i*26+u*125,{ember:true}));
  }
  player(k,'m',292,454,{scale:1.14,action:'bow',prop:'abacus'});
  player(k,'k',988,452,{scale:1.15,face:-1,action:'bow'});
  filingScroll(k,640,238,k.p(74.7,76.9,'inOut'));
}

function credits(k){
  gunungan(k,350,409,1.05);
  k.line([[569,227],[1083,227]],'#793d26',2);
  k.line([[569,447],[1083,447]],'#793d26',2);
  lettering(k,'THE SHADOW PLAYERS',826,271,{size:24,tracking:4});
  lettering(k,'Matthew  ·  Keeper of the Abacus',826,326,{size:23});
  lettering(k,'Kyle  ·  Bearer of the Shoebox',826,371,{size:23});
  lettering(k,'Original shadow play & score  ·  RizzTV',826,419,{size:17,small:true,quiet:true});
}

function stinger(k){
  const drift=k.p(91,94.6,'linear');
  receipt(k,640+81*k.wave(.36),k.mix(110,495,drift),1.28,20*k.wave(.65),{price:'$4.50'});
  player(k,'m',400,450,{scale:1.18,action:'inspect',prop:'abacus'});
  player(k,'k',872,450,{scale:1.18,face:-1,action:'worry'});
  shoebox(k,642,515,k.mix(.82,1.16,k.p(94.4,95.25,'back')),.04*k.wave(.62)+.04);
  if(k.on(94.6,96))lettering(k,'NEXT QUARTER',640,416,{size:25,tracking:3});
}

const shots=[[0,cold],[10,title],[16,shoeboxAct],[36,battle],[60,showstopper],[74,resolution],[84,credits],[91,stinger]];

export default defineFilm({
  id:'shadow-tax',
  title:TITLE,
  tagline:TAGLINE,
  seconds:96,
  cast:{m:cast.m,k:cast.k},
  editorial:{mode:'fiction'},
  lines,
  draw(k){
    linen(k);
    shots.findLast(([from])=>k.t>=from)[1](k);
    frame(k);
    if(k.on(60,74))k.letterbox(2.39);
    lettering(k,'FICTION · SYNTHETIC',1122,30,{size:14,tracking:1,fill:'#f4c889',small:true,quiet:true});
    k.captionStyle={y:669,size:30,accent:'#eeb766',fill:'#fff0ce',bg:'#251410f2'};
  },
  sound(s){
    const theme='D5:2 F5:2 G5:4 A5:2 C6:2 A5:4 G5:2 F5:2 D5:8 -:4';
    const overtone='D4:8 -:4 A4:4 F4:8 -:4 C5:4';
    s.bed('wind_breeze',0,96,.077);
    s.music({bpm:108,chords:'Dm C',drums:{wood:'x..x..-.',tom:'X.......x.......'},drumGain:.21,
      melody:[{voice:'marimba',notes:theme,gain:.55,loop:true,to:60,pan:-.25},
        {voice:'bell',notes:overtone,gain:.37,loop:true,to:60,pan:.24},
        {voice:'pluck',notes:'A4:2 -:2 D5:2 F5:2 G5:2 -:2 A5:2 D5:2',gain:.22,loop:true,at:16,to:36,pan:.25},
        {voice:'bell',notes:'D4:16 A4:16 C5:16 G4:16',gain:.43,loop:true,at:60,to:74},
        {voice:'marimba',notes:theme,gain:.39,loop:true,at:74,pan:-.25},
        {voice:'bell',notes:'D5+F5+A5:16 -:16 G5:8 F5:8 D5:16',gain:.39,loop:true,at:74,pan:.24}],
      drumTo:60},{gain:.53,fadeOut:.32});
    s.music({bpm:132,chords:'Dm C',drums:{kick:'X.......x...-...',tom:'..x...X...x.x..x',wood:'x.-x.x..'},drumGain:.56,
      melody:[{voice:'pluck',notes:'D4:2 D5:2 C5:2 A4:2 G4:3 F4:1 A4:4',gain:.36,loop:true}]},{from:36,to:60,gain:.36,fadeIn:.22,fadeOut:.2});
    s.music({bpm:60,chords:'Dm',melody:[{voice:'strings',notes:'D3+A3:16 D3+F3:16 D3+G3:12 D3+A3:12',gain:.53,loop:true}]},
      {from:60,to:74,gain:.22,fadeIn:.5,fadeOut:.4});
    for(const t of [1.2,10,36.3,63.5,74])s.q('impact_boom',t,{gain:t===63.5?.27:.19,rate:.74});
    for(const t of [19.3,21.1,23.1,24.3,42,43.8,49.5,75.1,91.2,94.7])s.q('paper_rustle',t,{gain:.22,pan:t%2-.75});
    for(const t of [3.2,5.6,56.4,59.3,60.3,61.3,62.3,63.35])s.q('footstep_wood',t,{gain:.16,rate:1.4});
    for(const t of [40.9,48.6,55.13])s.q('sparkler_fizzle',t,{gain:.22,rate:.95});
    s.q('paper_tear',54.45,{gain:.26});
    s.q('commercial_sparkle',63.58,{gain:.31,rate:.57});
    s.q('commercial_sparkle',76.3,{gain:.26});
    s.q('drawer_close',94.65,{gain:.37,rate:.8});
  }
});
