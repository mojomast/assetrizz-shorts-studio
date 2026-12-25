import {createCanvas} from './browser-canvas.mjs';
import {defineAd,rig} from '../kit.mjs';

const AB='Archivo Black',CO='Comic Relief';
const BLUE='#1238c8',NAVY='#071654',RED='#e0141e',YEL='#ffe600',WHITE='#ffffff';
const BAR=240/132,C1=BAR*1.5,C2=BAR*3,C3=BAR*4.5,C4=BAR*6,BYE=BAR*7.25;                // cuts sit on the 132 bpm grid

// The most expensive thing in the edit suite: the bevel button.
function bevel(k,str,x,y,size,{top='#fffbd0',mid=YEL,low='#ff8a00',side='#7a0008',line=WHITE,depth=9,max,align='center',rot=0,scale=1,font=AB,tracking=0,quiet=false}={}){
  if(scale<=.01)return;const w=k.measure(str,{size,font,weight:400,tracking});if(max&&w>max){size*=max/w}
  k.layer({x,y:y-size*.36,scale,rot},()=>{const o={size,font,weight:400,align,tracking,quiet:true},b=size*.36;
    for(let i=depth;i>0;i--)k.text(str,i*.9,b+i,{...o,fill:i>depth-2?'#000000':side,stroke:i>depth-2?'#000000':side,width:size*.07});
    k.text(str,0,b,{...o,fill:line,stroke:line,width:size*.085});
    k.text(str,0,b,{...o,quiet,fill:k.lin(0,-size*.74,0,size*.02,[0,top],[.46,mid],[.52,low],[.8,mid],[1,top])});
  });
}
const gold=(k,x,y,w,h)=>k.lin(x,y,x+w,y+h,'#fff3a8','#c58a10','#ffe88a','#8a5a06','#ffdf6b');

function family(k,y,s,gap,{motion='arms-folded',from=0,cx=640,emo='confident',dad,bot}={}){
  k.actor('son',cx-gap,y,s*.97,{motion,from,emotion:emo});k.actor('bot',cx+gap,y,s*.95,{motion,from,emotion:emo,...bot});k.actor('dad',cx,y+14,s*1.06,{motion,from,emotion:emo,...dad});
}

// ---- 1. the family firm ----
function firm(k){
  k.bg(k.rad(640,330,820,'#4a86ff',BLUE,NAVY));k.rays(640,330,'#ffffff',{count:18,speed:.035,alpha:.16});
  k.rect(-80,560,1440,240,k.lin(0,560,0,720,'#c9ced8','#6d7689'));for(let i=0;i<24;i++)k.poly([[640+(i-12)*60,560],[640+(i-11)*60,560],[640+(i-11)*150,720],[640+(i-12)*150,720]],i%2?'#ffffff':RED,{alpha:.75});
  const up=k.p(.1,.65,'back');
  k.layer({y:(1-up)*520},()=>family(k,820,1.42,300));
  // red ribbon in front of the knees
  const r=k.p(.35,.8,'back');k.layer({x:640,y:596,sx:r},()=>{k.poly([[-640,8],[-520,8],[-520,96],[-640,96],[-600,52]],'#8f0a12');k.poly([[640,8],[520,8],[520,96],[640,96],[600,52]],'#8f0a12');k.rect(-560,-10,1120,92,k.lin(0,-10,0,82,'#ff5a5a',RED,'#a30a14'),{stroke:WHITE,width:5});
    k.text('FAMILY PROMPT ENGINEERS SINCE 2023',0,50,{size:44,font:AB,weight:400,max:1050,fill:WHITE,shadow:[3,3,0,'#000000']})});
  bevel(k,'PROMPT & SONS',640,162,122,{depth:13,scale:k.p(.02,.5,'elastic'),rot:-2+k.wave(.5)*.8,max:1160});
  sparkle(k,1120,92,1.1);sparkle(k,300,120,1.55);
}
function sparkle(k,x,y,at){const u=(k.t-at)/.7;if(u<0||u>1)return;const s=Math.sin(u*Math.PI);k.star(x,y,70*s,WHITE,{points:4,inner:.12,rot:u*50});k.circle(x,y,12*s,WHITE)}

// ---- 2. the symptoms ----
function symptoms(k){
  const u=k.t-C1;k.bg(BLUE);k.grid({gap:54,color:'#ffffff30',width:3,dx:k.t*40,dy:k.t*40});
  k.poly([[700,-80],[1360,-80],[1360,800],[560,800]],k.lin(600,0,1280,720,'#ff4444','#a8000c'));k.line([[700,-80],[560,800]],YEL,14);
  // blocked chatbot: something is stuck, and dad has a plunger
  const pump=u<1.9?k.wave(1.1,.1):0,sq=1+pump*.03;
  k.layer({x:318,y:585,sx:2-sq,sy:sq},()=>{
    k.rr(-90,-54,180,50,8,'#9d9682',{stroke:'#111',width:5});k.rr(-190,-340,380,296,26,k.lin(-190,-340,190,-40,'#f3ecd6','#c9bf9f','#8f866c'),{stroke:'#111',width:6});
    k.rr(-158,-312,316,216,18,'#04140a',{stroke:'#6b6450',width:7});
    const c='#5dff8a';[-78,78].forEach(x=>{k.line([[x-26,-262+(x<0?0:12)],[x+26,-262+(x<0?12:0)]],c,8);k.circle(x,-232,12,c)});
    k.ellipse(0,-150,58,24,c);k.rr(100,-80,60,14,4,'#5c5644');k.circle(-150,-73,8,u%.6<.3?RED:'#5a1010');
    for(let i=0;i<3;i++){k.circle(-196-i*14,-238+i*48+pump*5,20-i*3,'#f0a0b0',{stroke:'#111',width:3,alpha:0})}
  });
  k.layer({x:318+80,y:450,rot:42},()=>{const d=pump*22;k.rr(-9,-300+d,18,250,8,k.lin(-9,0,9,0,'#e8b06a','#8a5520'),{stroke:'#111',width:4});k.ctx.beginPath();k.ctx.moveTo(-64-d*.5,14);k.ctx.bezierCurveTo(-64,-46+d,-20,-60+d,0,-62+d);k.ctx.bezierCurveTo(20,-60+d,64,-46+d,64+d*.5,14);k.ctx.closePath();k.ink(k.lin(-60,0,60,0,'#ff5a4a','#8a0a10'),{stroke:'#111',width:5})});
  // leaking context: the words are getting out
  const steel=k.lin(0,220,0,300,'#f4f8ff','#8d99ad','#dfe6f2','#59657a');
  k.rect(800,222,560,72,steel,{stroke:'#111',width:6});[830,1150].forEach(x=>k.rr(x,206,56,104,8,steel,{stroke:'#111',width:6}));
  k.poly([[985,292],[1000,258],[1012,280],[1030,250],[1040,292]],'#111');
  ['my name','the goal','the budget','step 1'].forEach((w,i)=>{const q=(u*.75+i*.25)%1,y=312+q*(.45+.55*q)*250;if(q<.94)k.text(w,1012+(i%2?26:-26),y,{size:32,font:CO,fill:YEL,stroke:'#111',width:7,rot:(i%2?1:-1)*q*24,quiet:true})});
  k.poly([[905,545],[1120,545],[1092,652],[933,652]],k.lin(905,0,1120,0,'#7fb0ff','#1a4ad0','#0b2577'),{stroke:'#111',width:6});k.ellipse(1012,545,108,20,'#0a1c5c',{stroke:'#111',width:6});k.text('CONTEXT',1012,618,{size:29,font:AB,weight:400,fill:WHITE,small:true,quiet:true});
  bevel(k,'BLOCKED',330,122,74,{scale:k.p(C1+.1,C1+.5,'back'),rot:-3});bevel(k,'CHATBOT?',330,204,74,{scale:k.p(C1+.2,C1+.6,'back'),rot:-3});
  bevel(k,'LEAKING CONTEXT?',964,142,66,{scale:k.p(C1+BAR/2,C1+BAR/2+.4,'back'),rot:2,max:500,side:NAVY,mid:'#d8ecff',low:'#4a90ff',top:WHITE});
}

// ---- 3. the van ----
function van(k,x,y,s,go){k.layer({x,y,scale:s},()=>{
  k.ellipse(0,4,330,20,'#00000066');
  // ladder, on top, as is traditional
  k.layer({y:Math.abs(k.wave(3))*go*-5},()=>{const L=k.lin(0,-392,0,-350,'#fff3a8','#e09a10');[-216,-60,120].forEach(q=>k.rect(q,-352,10,26,'#333'));k.rect(-300,-392,500,11,L,{stroke:'#111',width:3});k.rect(-300,-360,500,11,L,{stroke:'#111',width:3});for(let i=0;i<13;i++)k.rect(-288+i*39,-382,8,22,L,{stroke:'#111',width:2})});
  k.layer({y:Math.abs(k.wave(4,.2))*go*-3},()=>{
    k.ctx.beginPath();k.ctx.moveTo(-318,-44);k.ctx.lineTo(-318,-312);k.ctx.quadraticCurveTo(-318,-330,-298,-330);k.ctx.lineTo(120,-330);k.ctx.quadraticCurveTo(150,-330,168,-306);k.ctx.lineTo(232,-196);k.ctx.lineTo(302,-168);k.ctx.quadraticCurveTo(322,-160,322,-138);k.ctx.lineTo(322,-44);k.ctx.closePath();k.ink(k.lin(0,-330,0,-44,'#ffffff','#f2f5fb','#b9c2d4'),{stroke:'#111',width:6});
    k.layer({clip:c=>{c.moveTo(-315,-47);c.lineTo(-315,-327);c.lineTo(125,-327);c.lineTo(165,-300);c.lineTo(230,-193);c.lineTo(319,-160);c.lineTo(319,-47)}},()=>{k.poly([[-330,-108],[340,-132],[340,-96],[-330,-72]],RED);k.poly([[-330,-72],[340,-96],[340,-74],[-330,-50]],BLUE)});
    k.poly([[62,-300],[132,-300],[200,-190],[62,-190]],'#8fd4ff',{stroke:'#111',width:5});
    k.layer({clip:c=>{c.moveTo(66,-297);c.lineTo(130,-297);c.lineTo(194,-193);c.lineTo(66,-193)}},()=>{k.rect(60,-300,150,120,'#24466a');k.actor('dad',108,20,.72,{motion:'warm',emotion:'confident',shadow:false});k.poly([[90,-300],[112,-300],[72,-190],[50,-190]],'#ffffff44')});
    k.line([[46,-318],[46,-56]],'#8d97aa',3);k.rr(66,-172,34,9,4,'#333');k.rr(296,-144,26,34,8,'#fff6b0',{stroke:'#111',width:4});k.rr(286,-62,48,20,6,'#444',{stroke:'#111',width:4});k.rr(-330,-62,40,20,6,'#444',{stroke:'#111',width:4});
    bevel(k,'PROMPT',-136,-248,64,{depth:5,side:NAVY,mid:RED,low:'#9a0008',top:'#ff8080',quiet:true});bevel(k,'& SONS',-136,-180,64,{depth:5,side:NAVY,mid:RED,low:'#9a0008',top:'#ff8080',quiet:true});
    k.text('No job too vague',-136,-134,{size:32,font:CO,fill:NAVY});
  });
  [-200,206].forEach(q=>{k.circle(q,-42,58,'#111');k.layer({x:q,y:-40,rot:x*.9},()=>{k.circle(0,0,46,'#1c1c1c',{stroke:'#000',width:4});k.circle(0,0,28,'#d8dde8',{stroke:'#777',width:3});for(let i=0;i<5;i++)k.circle(16*Math.cos(i*1.257),16*Math.sin(i*1.257),4,'#555');k.circle(0,0,7,'#888')})});
})}
function drive(k){
  const u=k.t-C2;k.bg(k.lin(0,0,0,560,'#ff9a00',YEL,'#fff8b0'));
  for(let i=0;i<4;i++){const x=((i*420-u*90)%1680+1680)%1680-200;k.rect(x,360,230,200,i%2?'#e8483a':'#3b6cf0',{stroke:'#111',width:5});k.poly([[x-22,364],[x+115,262],[x+252,364]],'#6b2a1a',{stroke:'#111',width:5});k.rect(x+90,460,50,100,WHITE,{stroke:'#111',width:4});[24,160].forEach(d=>k.rect(x+d,400,44,40,'#bfe8ff',{stroke:'#111',width:4}))}
  k.rect(-80,556,1440,240,'#5b6270');k.rect(-80,556,1440,14,'#c8cdd6');for(let i=-1;i<9;i++)k.rect(((i*190-u*160)%1710+1710)%1710-190,610,100,10,WHITE);
  const x=k.keys([[C2,-420],[C2+.85,452],[C2+1.05,432],[C2+2.8,452]],'out');
  van(k,x,632,1.14,u<.9?1:.25);
  for(let i=0;i<5;i++){const q=(u*1.6+i*.2)%1;k.circle(x-400-q*120,590-q*40,12+q*24,'#ffffff',{alpha:(1-q)*.7})}
  const b=k.p(C2+.75,C2+1.2,'elastic');k.layer({x:1010,y:300,scale:b,rot:5+k.wave(.8)*2},()=>{
    k.star(9,11,252,'#000',{points:16,inner:.82});k.star(0,0,252,RED,{points:16,inner:.82,stroke:WHITE,width:9});
    k.text('We say',0,-88,{size:52,font:CO,fill:WHITE});bevel(k,'“PLEASE”',0,-6,76,{depth:7,max:370});k.text('so you don’t',0,54,{size:50,font:CO,fill:WHITE});k.text('have to',0,110,{size:50,font:CO,fill:WHITE})});
}

// ---- 4. heritage ----
function heritage(k){
  const u=k.t-C3;k.bg('#7a0712');for(let i=0;i<22;i++)k.rect(i*62-20,-10,62,740,k.lin(i*62-20,0,i*62+42,0,'#5a030c','#c41422','#5a030c'));
  k.poly([[-80,-80],[1360,-80],[1360,60],[-80,60]],k.lin(0,0,0,60,'#40020800','#40020800'));
  [['dad','DAD','#7fa8ff'],['son','DARREN','#ffd24a'],['bot','OUR YOUNGEST','#a8e88a']].forEach(([id,n,c],i)=>{
    const p=k.p(C3+.12+i*.22,C3+.62+i*.22,'bounce'),x=270+i*370,y=350-(1-p)*560,sw=(1-k.clamp(u/1.8))*Math.sin(u*7+i)*3;
    k.layer({x,y:y-190,rot:sw},()=>{k.line([[0,-300],[-60,20]],'#d8b050',4);k.line([[0,-300],[60,20]],'#d8b050',4);k.layer({y:190},()=>{
      k.ellipse(8,12,146,178,'#00000077');k.ellipse(0,0,146,178,gold(k,-146,-178,292,356),{stroke:'#4a2c00',width:4});k.ellipse(0,0,122,154,k.rad(0,-20,170,WHITE,c,'#2a2a3a'),{stroke:'#6b4400',width:5});
      k.layer({clip:q=>q.ellipse(0,0,120,152,0,0,7)},()=>k.actor(id,0,532,1.55,{motion:'arms-folded',emotion:'warm',shadow:false}));
      k.rr(-126,140,252,46,6,gold(k,-126,140,252,46),{stroke:'#4a2c00',width:3});k.text(n,0,173,{size:27,font:AB,weight:400,fill:'#3a2000',max:232})})})});
  bevel(k,'THREE GENERATIONS.',640,118,82,{scale:k.p(C3+.05,C3+.4,'back'),max:1120});
  bevel(k,'EIGHTEEN MONTHS.',640,662,88,{scale:k.p(C3+BAR/2+.05,C3+BAR/2+.45,'back'),max:1120,rot:-1,side:NAVY,mid:'#d8ecff',low:'#4a90ff',top:WHITE});
}

// ---- 5. terms ----
function terms(k){
  const bye=k.t>=BYE;k.bg(k.rad(300,330,1050,'#3f7bff',BLUE,NAVY));if(!bye)k.rays(300,330,'#ffffff',{count:18,speed:.035,alpha:.13});
  k.rect(-80,610,1440,200,k.lin(0,610,0,720,RED,'#8a0008'));k.rect(-80,604,1440,9,YEL);
  family(k,806,1.24,185,{cx:296,motion:'arms-folded',bot:{say:[BYE,BYE+.28,'Bye']}});
  if(!bye){
    bevel(k,'555-0142',890,196,136,{scale:k.p(C4+.08,C4+.5,'elastic')*(1+.02*k.wave(2.2)),max:660,depth:13});
    k.text('CALL-OUT FEE CHARGED',890,292,{size:44,font:AB,weight:400,fill:WHITE,alpha:k.p(C4+.5,C4+.7),shadow:[3,4,0,'#000'],max:620});
    bevel(k,'PER WORD',890,382,88,{scale:k.p(C4+.65,C4+1,'back'),side:NAVY,mid:'#ff5a5a',low:'#a8000c',top:'#ffd0d0'});
  }else{
    const q=k.p(BYE,BYE+.22,'back');k.layer({x:560,y:330,scale:q},()=>k.layer({x:-560,y:-330},()=>{
      const pth=c=>{c.beginPath();c.moveTo(610,66);c.lineTo(1170,66);c.quadraticCurveTo(1200,66,1200,96);c.lineTo(1200,350);c.quadraticCurveTo(1200,380,1170,380);c.lineTo(664,380);c.lineTo(556,424);c.lineTo(600,376);c.quadraticCurveTo(580,370,580,350);c.lineTo(580,96);c.quadraticCurveTo(580,66,610,66)};
      k.layer({x:9,y:11},()=>{pth(k.ctx);k.ink('#000')});pth(k.ctx);k.ink(WHITE,{stroke:'#111',width:8});bevel(k,'BYE.',890,306,210,{depth:15})}));
  }
  // the meter
  const m=k.p(C4+.3,C4+.7,'back'),roll=k.p(BYE+.75,BYE+1.0,'inOut');k.layer({x:890,y:510,scale:m,rot:roll>0&&roll<1?k.wave(12)*1.5:0},()=>{
    k.rr(-232,-82,480,176,18,'#000000');k.rr(-240,-90,480,176,18,k.lin(0,-90,0,86,'#e6ebf5','#8d97aa','#4b5364'),{stroke:'#111',width:6});k.rr(-216,-46,270,112,8,'#1a0303',{stroke:'#111',width:5});
    k.text('WORD METER',-80,-59,{size:22,font:AB,weight:400,fill:'#111'});
    k.layer({clip:[-212,-42,262,104]},()=>[['$0',0],['$49',1]].forEach(([s,i])=>k.text(s,34,42+(i-roll)*112,{size:92,font:'DejaVu Sans Mono',weight:700,align:'right',fill:'#ff3b2a',quiet:true})));
    k.layer({x:146,y:44,rot:roll*70-35},()=>{k.rect(-9,-96,18,96,'#c9cfdb',{stroke:'#111',width:4});k.circle(0,-100,24,RED,{stroke:'#111',width:5})});k.circle(146,44,22,'#5b6476',{stroke:'#111',width:5});
  });
  if(roll>.9)k.burst(890,510,BYE+1,{color:YEL,r0:250,r1:330,count:16,width:9});
  k.legal('Greetings billed separately. Punctuation at cost. “Please” is two hours minimum. Our youngest is not certified, or discussed. Not regulated by anyone we could find.',{y:690,size:17,maxWidth:800,fill:'#ffffff'});
}
function phoneBar(k){
  const y=720-78*k.p(C1+.3,C1+.6,'back');k.rect(-80,y,1440,120,k.lin(0,y,0,720,'#2a5cff','#0a1f86'));k.rect(-80,y-6,1440,7,YEL);
  k.text('CALL TODAY-ISH!',64,y+53,{size:38,font:CO,fill:WHITE,align:'left'});bevel(k,'555-0142',1216,y+58,54,{depth:5,align:'right'});
}

// ---- tape: a snapshot of the frame, laid back down in wobbling strips ----
let off;
function tape(k){
  const c=k.ctx,W=c.canvas.width,H=c.canvas.height,s=W/1280;if(!off||off.width!==W||off.height!==H)off=createCanvas(W,H);
  const o=off.getContext('2d');o.globalCompositeOperation='copy';o.drawImage(c.canvas,0,0);
  c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;
  const near=Math.min(...[C1,C2,C3,C4].map(x=>Math.abs(k.t-x))),mess=Math.max(0,1-near/.35)+Math.max(0,1-k.t/.4),band=k.t>BYE-.3?-200:720-((k.t*150)%1000),n=90,h=H/n;
  for(let i=0;i<n;i++){const y=i*8,d=Math.exp(-(((y-band)/26)**2)),dx=(1.5*Math.sin(y*.021+k.t*5)+d*(16+34*mess)*Math.sin(y*.6+k.t*31)+(y>700?14*Math.sin(k.t*9+y):0))*s;
    c.drawImage(off,0,i*h,W,h+1,dx-6,i*h,W+12,h+1)}
  c.globalCompositeOperation='lighter';c.globalAlpha=.13;c.drawImage(off,7*s,0);c.globalCompositeOperation='multiply';c.globalAlpha=.16;c.drawImage(off,-6*s,0);c.restore();
  for(let i=0;i<70;i++){const f=Math.floor(k.t*15),y=band+(k.rnd(i,f%83)-.5)*46;if(y>0&&y<720)k.rect(k.rnd(i,f%71+90)*1280,y,20+k.rnd(i,3)*70,2,'#ffffff',{alpha:.35})}
  k.scanlines(.15);k.vignette(.3,'0,0,30');
}

export default defineAd({
  id:'prompt-and-sons',title:'Prompt & Sons',tagline:'Family prompt engineers since 2023.',seconds:15,
  cast:{dad:{name:'Dad',rig:rig('1511_plussize_mechanic','1928_broad_workwear')},son:{name:'Darren',rig:rig('1511_plussize_mechanic')},bot:{name:'Our Youngest',rig:rig('1511_plussize_mechanic','2097_stocky_robot_crt_head')}},
  draw(k){
    const seq=[[0,firm],[C1,symptoms],[C2,drive],[C3,heritage],[C4,terms]],i=seq.findLastIndex(([a])=>k.t>=a-.25);
    const shot=j=>{seq[j][1](k);if(j===1||j===2)phoneBar(k)};
    const at=seq[i][0],u=i?k.clamp((k.t-at+.25)/.6):1;
    if(u<1)shot(i-1);
    if(u<1){const r=1900*k.ease.in(u)+4,rot=u*70,pts=(R)=>Array.from({length:10},(_,n)=>{const a=(n*36-90+rot)*Math.PI/180,q=n%2?R*.5:R;return [640+q*Math.cos(a),360+q*Math.sin(a)]});
      k.poly(pts(r*1.16+24),RED);k.poly(pts(r*1.08+14),WHITE);k.poly(pts(r*1.03+6),YEL);k.layer({clip:c=>pts(r).forEach(([x,y],n)=>n?c.lineTo(x,y):c.moveTo(x,y))},()=>shot(i))}
    else shot(i);
    tape(k);
  },
  sound(s){
    s.music({bpm:132,swing:.18,chords:'C F G C',beatsPerChord:2,drums:{kick:'x...x...',snare:'..x...x.',cow:'x.xxx.x.',hat:'xxxx'},drumGain:.75,
      parts:[{voice:'organ',pattern:'..x...x.',octave:4,length:1.4,gain:.4},{voice:'bass',mode:'fifth',octave:2,pattern:'x...',length:3,gain:.6}],
      melody:[{voice:'organ',gain:.42,notes:'G5:2 E5:1 G5:1 C6:2 G5:2 A5:2 F5:2 A5:2 C6:2 B5:2 G5:2 D5:2 F5:2 E5:2 G5:2 C5:4',loop:true}]},{from:0,to:BYE-BAR/4,gain:.55,fadeOut:.02});
    s.music({bpm:132,drums:{},melody:[{voice:'organ',notes:'C5+E5+G5+C6:3',gain:.6},{voice:'bass',notes:'C2:3',gain:.6}]},{from:BYE-BAR/4,to:BYE-BAR/4+.5,gain:.5});
    s.bed('sub_hull_hum',BYE-.2,15,.1);
    s.q('station_channel_switch',0,{gain:.4});for(const c of [C1,C2,C3,C4])s.q('commercial_whoosh_in',c-.3,{gain:.45});
    s.q('commercial_sparkle',1.05,{gain:.4});s.q('impact_metal_clang',C1+.12,{gain:.2,rate:1.4});
    for(let i=0;i<4;i++)s.q('commercial_pop',C1+.5+i*.55,{gain:.35,rate:.6});for(let i=0;i<4;i++)s.q('sonar_ping',C1+.95+i*.44,{gain:.16,rate:2,to:C1+1.2+i*.44});
    s.q('truck_rev',C2-.1,{gain:.4,to:C2+1.1,fadeOut:.4});s.q('commercial_bumper',C2+.75,{gain:.3});
    for(let i=0;i<3;i++)s.q('carton_thump',C3+.35+i*.22,{gain:.45});
    s.q('phone_ring_classic',C4+.1,{gain:.3,to:C4+1.1,fadeOut:.1});s.q('commercial_pop',BYE,{gain:.6,rate:.8});s.q('book_drop',BYE+.02,{gain:.4});
    s.q('drawer_metal',BYE+.72,{gain:.4});s.q('microwave_ding',BYE+1,{gain:.8});
  }
});
