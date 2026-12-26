// DASH-OFF: a very loud supermarket stain remover for machine-written prose.
import {defineAd,TAU} from '../kit.mjs';
const BLUE='#0b3fd6',DEEP='#062487',YEL='#ffd400',RED='#ff2f2f',WHITE='#ffffff',INK='#14214d';
const BAR=1.875,LOGO=BAR,WASH=3.75,TEST=7.5,END=10.3;   // 128 bpm

function wall(k,a=BLUE,b='#1f63ff',x=640,y=360){k.bg(a);k.rays(x,y,b,{count:18,speed:.02,r:1300});k.halftone('#ffffff14',{gap:28,r:9,angle:1.2})}
function flash(k,x,y,r,fill,{points=16,inner=.78,rot=0,scale=1}={}){k.layer({x,y,rot,scale},()=>{k.star(7,9,r,'#00000040',{points,inner});k.star(0,0,r,fill,{points,inner,stroke:WHITE,width:6})})}
function logo(k,x,y,s,rot=-5){k.layer({x,y,scale:s,rot,skew:-.1},()=>{
  const st={size:150,font:'Anton',weight:400,tracking:2};
  k.text('DASH-OFF',9,65,{...st,fill:DEEP,stroke:DEEP,width:30});k.text('DASH-OFF',0,54,{...st,fill:YEL,stroke:DEEP,width:24});k.text('DASH-OFF',0,54,{...st,fill:k.lin(0,-70,0,60,'#fff59a',YEL,'#ffb300'),stroke:WHITE,width:7,quiet:true})})}
// Origin at the nozzle tip, spraying to the left. squeeze 0..1 pulls the trigger.
function bottle(k,x,y,s=1,rot=0,squeeze=0){k.layer({x,y,scale:s,rot},()=>{
  const o={stroke:DEEP,width:6},c=k.ctx;
  k.layer({x:86,y:34,rot:squeeze*20},()=>{c.beginPath();c.moveTo(-10,-6);c.quadraticCurveTo(-34,34,-20,82);c.lineTo(-2,84);c.quadraticCurveTo(-8,36,18,0);c.closePath();k.ink('#ff6a3d',o)});
  k.rr(104,44,58,62,6,WHITE,o);
  c.beginPath();c.moveTo(16,-26);c.lineTo(150,-34);c.quadraticCurveTo(206,-30,214,14);c.lineTo(196,28);c.lineTo(170,50);c.lineTo(96,50);c.lineTo(78,22);c.lineTo(16,22);c.closePath();k.ink(k.lin(0,-34,0,50,'#ff6b57',RED,'#c9152b'),o);k.rr(30,-18,130,8,4,'#ffffff80');
  k.rr(-4,-20,26,36,5,YEL,o);
  c.beginPath();c.moveTo(98,96);c.lineTo(168,96);c.bezierCurveTo(176,150,246,160,250,226);c.lineTo(250,476);c.quadraticCurveTo(250,500,226,500);c.lineTo(40,500);c.quadraticCurveTo(16,500,16,476);c.lineTo(16,226);c.bezierCurveTo(20,160,90,150,98,96);c.closePath();k.ink(k.lin(16,0,250,0,'#ffc400','#fff07a',YEL,'#f0a500'),o);
  k.rr(88,88,90,24,6,RED,o);
  k.rr(17,234,232,204,0,BLUE);k.star(133,336,112,WHITE,{points:18,inner:.82});k.star(133,336,99,'#2f7bff',{points:18,inner:.82});
  k.text('DASH',133,338,{size:62,font:'Anton',weight:400,fill:YEL,stroke:DEEP,width:9,rot:-6,small:true});k.text('OFF',137,396,{size:62,font:'Anton',weight:400,fill:WHITE,stroke:DEEP,width:9,rot:-6,small:true});
  k.text('LIFTS AI STAINS',133,466,{size:23,font:'Archivo Black',weight:400,fill:DEEP,small:true});
  k.rr(32,208,14,252,7,'#ffffff90');c.beginPath();c.moveTo(98,110);c.bezierCurveTo(90,150,40,166,32,214);k.ink(null,{stroke:'#ffffff90',width:9})})}
function spray(k,x,y,x2,y2,from,to,spread=120){   // droplets from nozzle to target
  if(k.t<from||k.t>to+.4)return;for(let i=0;i<90;i++){const life=.36,u=((k.t-from)/life+k.rnd(i,1))%1,born=k.t-u*life;if(born<from||born>to)continue;
    k.circle(k.mix(x,x2,u)+(k.rnd(i,2)-.5)*spread*u,k.mix(y,y2,u)+(k.rnd(i,3)-.5)*spread*1.5*u,3+k.rnd(i,4)*7*(.4+u),i%3?'#dff4ff':'#8fd8ff',{alpha:.95-u*.5})}}
function bubbleAt(k,x,y,r,a=1){k.circle(x,y,r,'#c9f0ff66',{stroke:'#ffffff',width:2.5,alpha:a});k.circle(x-r*.35,y-r*.35,r*.22,WHITE,{alpha:a})}
function glove(k,x,y,rot=0){k.layer({x,y,rot},()=>{   // sponge face at 0,0
  const o={stroke:DEEP,width:5};k.layer({x:10,y:70,rot:-28},()=>{k.rr(-46,0,92,420,30,k.lin(-46,0,46,0,'#ff5a7a','#ff8aa2','#e33a60'),o);k.rr(-58,170,116,40,14,'#ff9db1',o)});
  k.rr(-92,-60,184,112,20,k.lin(0,-60,0,52,'#ffe46a','#ffc21a'),o);for(let i=0;i<13;i++)k.ellipse(-76+k.rnd(i,1)*150,-44+k.rnd(i,2)*80,4+k.rnd(i,3)*6,3+k.rnd(i,4)*4,'#d98f00');k.rr(-92,-60,184,28,14,'#22b573',o);
  for(let i=0;i<4;i++)k.rr(-66+i*34,-22-(i%3?8:0),32,92,16,'#ff7f9a',o)})}

// ---- the page ----
const KEEP={I:0,forgot:1,your:2,'birthday.':3};
const COPY=[['In','the','rich','tapestry','of','life','—'],["let's",'delve.',"It's",'not','just','a','day,'],["it's",'a','journey','—','and','I','never'],['truly','forgot','how','your','vibrant','aura'],['—','a','testament','to','synergy','—'],['elevates','every','birthday.']];
const PS={size:43,font:'Bitter',weight:600},PX=74,PY=70,PW=790;
let tokens;
function layout(k){if(tokens)return tokens;tokens=[];const space=k.measure(' ',PS);COPY.forEach((row,r)=>{let x=PX+52;for(const w of row){const wd=k.measure(w,PS);tokens.push({w,x:x+wd/2,y:PY+112+r*82,wd,r,n:tokens.length});x+=wd+space}});
  const out={size:86,font:'Bitter',weight:800},sp=k.measure(' ',out);[['I','forgot'],['your','birthday.']].forEach((row,r)=>{let x=PX+66;for(const w of row){const wd=k.measure(w,out),q=tokens.find(o=>o.w===w);q.tx=x+wd/2;q.ty=PY+248+r*112;x+=wd+sp}});return tokens}
const sweep=k=>k.keys([[4.45,-140],[5.1,900],[5.18,900],[5.85,20],[5.92,20],[6.5,960]],'inOut');
const cleanAt=o=>{const u=k=>k;const f=(o.x-PX)/PW;return o.r<2?4.55+f*.5:o.r<4?5.75-f*.5:6.0+f*.42};
function page(k){
  const t=k.t,done=k.p(6.55,7.05,'back');
  k.layer({x:PX+PW/2,y:360,rot:k.keys([[0,-3.5],[3.75,-3.5],[4.2,-1.2]])},()=>k.layer({x:-(PX+PW/2),y:-360},()=>{
    k.rr(PX+12,PY+14,PW,580,10,'#00000040');k.rr(PX,PY,PW,580,10,WHITE,{stroke:DEEP,width:5});for(let i=0;i<6;i++)k.rect(PX+30,PY+128+i*82-8,PW-60,2.5,'#cfe0ff');
    const dirty=o=>1-k.p(cleanAt(o),cleanAt(o)+.25);
    for(const o of layout(k))if(!(o.w in KEEP)||t<cleanAt(o)+.3){const d=dirty(o);if(d>0){k.ctx.beginPath();const n=14;for(let i=0;i<=n;i++){const a=i/n*TAU,q=1+.16*Math.sin(i*2.4+o.n);k.ctx[i?'lineTo':'moveTo'](o.x+Math.cos(a)*(o.wd/2+20)*q,o.y-14+Math.sin(a)*36*q)}k.ctx.closePath();k.ink(o.n%2?'#c99a2e':'#a8862a',{alpha:.34*d})}
      if(o.w==='—'&&d>0){const dr=(t*.35+o.n*.3)%1;k.ellipse(o.x+8,o.y-6+dr*34,5,9*(1-dr*.3),'#8a6a1a',{alpha:.7*d*(1-dr)})}}
    for(const o of layout(k)){const at=cleanAt(o);
      if(o.w in KEEP){const u=k.p(6.5+KEEP[o.w]*.07,6.95+KEEP[o.w]*.07,'back');k.text(o.w,k.mix(o.x,o.tx,u),k.mix(o.y,o.ty,u),{size:k.mix(43,86,u),font:'Bitter',weight:u>.5?800:600,fill:t>at+.1?BLUE:INK,quiet:true});continue}
      const u=(t-at)/.7,wig=t<4.45?1.6*k.wave(1.3,o.n*.37):0;if(u<=0){k.text(o.w,o.x,o.y+wig,{...PS,fill:o.w==='—'?RED:INK,quiet:true});continue}if(u>=1)continue;
      if(o.n%3===0){k.text(o.w,o.x,o.y-90*u,{...PS,fill:INK,alpha:1-u*1.7,scale:1-u*.4,quiet:true});for(let i=0;i<5;i++)bubbleAt(k,o.x+(k.rnd(i,o.n)-.5)*o.wd+14*Math.sin(t*9+i),o.y-10-190*u*(.5+k.rnd(i,o.n+1)),(6+k.rnd(i,o.n+2)*14)*(1-u*.3),1-u)}
      else {const e=u*u;k.layer({x:o.x-o.wd/2+e*220*(o.n%2?1:-.4),y:o.y-Math.sin(u*Math.PI)*70+e*430,rot:(o.n%2?1:-1)*(12*u+170*e),sy:1-.65*Math.abs(Math.sin(u*7)),alpha:1-e*.6},()=>{k.rr(-6,-38,o.wd+12,50,6,'#f7e7ad',{stroke:'#c99a2e',width:2});k.text(o.w,o.wd/2,0,{...PS,fill:'#6e5312',quiet:true})})}}
    if(done>0){k.star(PX+PW-70,PY+80,34*done,YEL,{points:4,inner:.2,rot:t*50});k.star(PX+PW-120,PY+128,18*done,YEL,{points:4,inner:.2,rot:-t*50})}
  }));
}
function opening(k){const t=k.t;wall(k,YEL,'#ffe45c',470,360);k.cam({zoom:k.tween(0,LOGO,1.0,1.045,'linear')},()=>{page(k);
  flash(k,1040,255,214*k.p(.12,.5,'back')+.01,RED,{rot:8+3*k.wave(1.07)});k.kinetic('AI',1040,240,{start:.2,style:'slam',size:128,font:'Anton',weight:400,fill:WHITE,stroke:DEEP,width:14});k.kinetic('STAINS?',1040,340,{start:.38,style:'slam',size:92,font:'Anton',weight:400,fill:YEL,stroke:DEEP,width:14});
  k.kinetic('Greasy! Dashy! Delvey!',1050,560,{start:.55,stagger:.17,style:'pop',size:50,font:'Archivo Black',weight:400,fill:DEEP,maxWidth:300,leading:1.12})})}
function intro(k){const t=k.t;wall(k,BLUE,'#2f7bff',900,380);
  flash(k,930,390,330*k.p(1.95,2.35,'back')+.01,YEL,{points:22,inner:.84,rot:t*8});bottle(k,k.tween(1.9,2.4,1330,800,'back'),k.tween(1.9,2.4,-120,132,'back'),1.04,k.tween(1.9,2.7,40,7,'elastic')+1.5*k.wave(1.07),t>2.9&&t<3.1?1:0);
  spray(k,798,136,560,120,2.85,3.35,150);
  k.text('SPRAY ON',372,170,{size:56,font:'Archivo Black',weight:400,fill:WHITE,scale:k.p(1.95,2.2,'back')});logo(k,390,330,k.mix(2.4,1.02,k.p(2.12,2.4,'expoOut'))*(t>2.12?1:0)+.0001,-6);
  if(t>2.42)k.layer({x:390,y:510,rot:-6,scale:k.p(2.42,2.7,'back')},()=>{k.rr(-270,-46,540,86,10,RED,{stroke:WHITE,width:5});k.text('LIFTS OUT THE ROBOT!',0,18,{size:40,font:'Archivo Black',weight:400,fill:WHITE,max:500})})}
function washing(k){const t=k.t;wall(k,BLUE,'#2f7bff',470,360);page(k);
  const s=sweep(k),py=t<5.14?PY+138:t<5.88?PY+300:PY+470;
  if(t>4.4&&t<6.62){for(let i=0;i<24;i++)bubbleAt(k,PX+s-60+(k.rnd(i,1)-.5)*250,py+(k.rnd(i,2)-.5)*170,8+k.rnd(i,3)*22,.9);glove(k,PX+s,k.keys([[5.08,PY+138],[5.2,PY+300],[5.83,PY+300],[5.95,PY+470]]),9*k.wave(3))}
  const sq=t>3.95&&t<4.75?(k.wave(3)>0?1:0):0;bottle(k,k.tween(3.75,4.1,1330,960,'back')+sq*5,k.tween(6.5,6.9,170,160),.98,k.tween(3.75,4.2,24,0)+(t>6.6?5*k.wave(1.07):0),sq);spray(k,956,172,PX+430,PY+230,3.95,4.75,420);
  if(t>6.75)k.layer({x:610,y:560,rot:-8,scale:k.p(6.75,7.0,'back')},()=>{flash(k,96,2,116,RED,{points:14});k.text('HONEST!',96,14,{size:39,font:'Archivo Black',weight:400,fill:WHITE,max:182})})}
function test(k){const t=k.t;
  k.rect(-20,-20,660,760,'#aeb6c4');for(let i=0;i<14;i++)k.rect(i*48,0,24,720,'#a2abba');k.rect(640,-20,680,760,BLUE);k.layer({clip:[640,0,640,720]},()=>k.rays(960,380,'#2f7bff',{count:18,r:900}));
  k.rect(634,-10,12,740,WHITE);
  k.text('LEADING BRAND',320,116,{size:47,font:'Archivo Black',weight:400,fill:'#48536a',scale:k.p(7.55,7.8,'back')});logo(k,960,98,.5*k.p(7.65,7.95,'back')+.001,-3);
  const sheet=(x,c)=>{k.rr(x-250+9,170+10,500,400,8,'#00000038');k.rr(x-250,170,500,400,8,c,{stroke:DEEP,width:5})};sheet(320,'#f1ead2');sheet(960,WHITE);
  // Theirs: every wipe makes the dash longer.
  const g=k.keys([[8.0,70],[8.35,150],[8.55,150],[8.95,330],[9.15,330],[9.75,690]],'inOut'),cut=k.p(9.78,9.98,'in');
  k.text('Great question',320,300,{size:52,font:'Bitter',weight:700,fill:INK});for(let i=0;i<5;i++)k.ellipse(150+i*85,400+k.rnd(i,1)*30,70,44,'#a8862a',{alpha:.3});k.rr(75,350,490,130,30,'#c9a84a');
  k.text('Great question',960,300,{size:52,font:'Bitter',weight:700,fill:INK,alpha:1-k.p(8.15,8.4)});for(let i=0;i<9;i++){const u=(t-8.15)/.7;if(u>0&&u<1)bubbleAt(k,800+i*40,300-u*110*(.5+k.rnd(i,1)),10+k.rnd(i,2)*14,1-u)}
  if(t>8.35)k.text('Dunno.',930,400,{size:88,font:'Bitter',weight:800,fill:BLUE,scale:k.p(8.35,8.65,'back')});
  const x0=110,len=cut>0?k.mix(g,500,cut):g;k.rr(x0,404,len,22,4,RED,{stroke:'#8b0f1f',width:3});
  if(t<9.2)k.layer({x:x0+g+10,y:440},()=>{k.rr(-60,-46,120,74,12,'#8d97a8',{stroke:'#48536a',width:5});k.rr(-34,24,68,320,20,'#c3cad6',{stroke:'#48536a',width:5})});
  if(t>9.45){const e=k.p(9.45,9.7,'back');bottle(k,k.mix(1330,1106,e),398,.6,0,t>9.7&&t<10.1?1:0);spray(k,1102,404,770,414,9.72,10.12,110)}
  if(t>8.6)k.layer({x:320,y:640,rot:-3,scale:k.p(8.6,8.85,'back')},()=>{k.rr(-190,-42,380,78,8,'#48536a');k.text('NOW LONGER',0,17,{size:44,font:'Archivo Black',weight:400,fill:WHITE})});
  if(t>8.75)k.layer({x:848,y:640,rot:3,scale:k.p(8.75,9,'back')},()=>{k.rr(-170,-42,340,78,8,YEL,{stroke:WHITE,width:4});k.text('SPOTLESS',0,17,{size:44,font:'Archivo Black',weight:400,fill:DEEP})})}
// The tagline needs a treatment. Words kept: It's / clean.
const TAG=[["It's",0],['not',1],['just',1],['clean',0],['—',1],["it's",1],['a',1],['journey',1],['—',1]],TS={size:56,font:'Archivo Black',weight:400};
const HIT=12.95;
function end(k){const t=k.t;wall(k,BLUE,'#2f7bff',420,260);flash(k,1030,370,310*k.p(10.35,10.75,'back')+.01,YEL,{points:22,inner:.84,rot:t*6});
  logo(k,425,228,k.mix(2.2,1.12,k.p(10.4,10.7,'expoOut')),-4);
  // Tagline strip
  const w=TAG.map(([x])=>k.measure(x,TS)*.66),sp=14,total=w.reduce((a,b)=>a+b,0)+sp*(w.length-1),strip=k.p(10.9,11.2,'back');let x=425-total/2;
  k.layer({x:425,y:468,scale:strip},()=>{k.rr(-392,-62,784,116,12,WHITE,{stroke:DEEP,width:5});
    if(t<HIT)k.text("It's not just clean — it's a journey —",0,15,{...TS,size:37,fill:'#00000001',max:total})});
  const u=k.p(HIT+.4,HIT+.8,'back'),big=1.42,a=k.measure("It's",TS)*big,b=k.measure('clean.',TS)*big,full=a+b+34;
  TAG.forEach(([word,bad],i)=>{const cx=x+w[i]/2;x+=w[i]+sp;const at=11+i*.06;if(t<at)return;const pop=k.p(at,at+.25,'back');
    if(bad){const v=(t-HIT-i*.03)/.6,shy=t>12.35&&word==='—'?3*Math.sin(t*38):0;if(v>=1)return;if(v<=0)return k.text(word,cx,483+shy,{...TS,size:37,fill:word==='—'?RED:DEEP,scale:pop,quiet:true});
      k.layer({x:cx-v*150,y:483-Math.sin(v*3)*80+v*v*260,rot:-v*200,alpha:1-v*v},()=>k.text(word,0,0,{...TS,size:37,fill:'#8a6a1a',quiet:true}));for(let j=0;j<4;j++)bubbleAt(k,cx+(k.rnd(j,i)-.5)*60,470-v*150*(.4+k.rnd(j,i+3)),6+k.rnd(j,i+5)*14,1-v)}
    else{const first=i===0,tx=first?425-full/2+a/2:425+full/2-b/2;k.text(first?word:u>.5?'clean.':word,k.mix(cx,tx,u),k.mix(483,496,u),{...TS,size:k.mix(37,56*big,u),fill:u>.5?BLUE:DEEP,scale:pop,quiet:true})}});
  if(t>13.6)k.text("It's clean.",425,496,{...TS,size:1,fill:'#00000001',quiet:true});
  // The bottle reads its own tagline, thinks about it, and leans in.
  const lean=k.keys([[10.3,5],[12.3,5],[12.62,-9],[12.9,-9],[13.5,-9],[13.8,6]],'inOut'),sq=t>12.88&&t<13.35?1:0,bx=k.tween(10.35,10.8,1330,920,'back')-k.keys([[12.3,0],[12.62,36],[13.5,36],[13.8,0]]),by=k.keys([[12.3,150],[12.62,205],[13.5,205],[13.8,150]]);
  bottle(k,bx,by,1.0,lean+(t>13.8||t<12.2?1.6*k.wave(1.07):0),sq);spray(k,bx-2,by+4,430,470,12.88,13.35,420);
  if(t>13.8){for(const [x,y,r,i] of [[92,392,34,0],[766,398,26,1],[700,560,20,2]])k.star(x,y,r*k.p(13.8+i*.08,14.15+i*.08,'back')*(1+.12*k.wave(1.5,i*.3)),YEL,{points:4,inner:.22,rot:t*30})}
  k.kinetic('WORKS ON ADS, TOO!',425,612,{start:13.5,stagger:.03,style:'slam',...TS,size:39,fill:YEL});
  k.rect(-10,676,1300,60,DEEP);k.legal(t<13.6?'It’s not just fine print — it’s a tapestry — of legal nuance — crafted — with care — and dashes —':'Do not use on poetry.',{y:704,size:19,fill:WHITE,font:'Liberation Sans Narrow'});
}
export default defineAd({id:'dash-off',title:'Dash-Off',tagline:"It's clean.",seconds:15,
  draw(k){const t=k.t;if(t<LOGO)opening(k);else if(t<WASH)intro(k);else if(t<TEST)washing(k);else if(t<END)test(k);else end(k);
    k.wipe(LOGO,{type:'slide',color:RED,dur:.36});k.wipe(WASH,{type:'bars',colors:[YEL,WHITE],dur:.42});k.wipe(TEST,{type:'slide',color:YEL,dur:.38});k.wipe(END,{type:'bars',colors:[RED,YEL],dur:.42})},
  sound(s){
    const drums={kick:'x...x...x...x...',snare:'....x.......x.-.',hat:'x.x.x.x.x.x.x.x.',tamb:'..x...x...x...x.'};
    s.music({bpm:128,chords:'C F G C F G C',drums,parts:[{voice:'brass',pattern:'x..x..x...x.x...',octave:4,gain:.42},{voice:'bass',mode:'fifth',octave:2,pattern:'x...x...x...x...',length:3,gain:.5},{voice:'piano',pattern:'..x...x...x...x.',octave:4,gain:.3}],
      melody:[{voice:'brass',gain:.6,notes:'G4:2 C5:2 E5:2 G5:4 E5:2 G5:4 A5:3 G5:1 F5:4 A5:8 G5:2 F5:2 D5:4 B4:4 D5:4 E5:2 G5:2 C6:4 G5:8 A5:2 A5:2 G5:2 F5:2 A5:8 B5:4 G5:4 D5:4 G5:4 C6:3 G5:1 E5:4 C6:8'}]},{to:12.3,gain:.55,fadeOut:.04});
    // The tagline is caught red-handed: silence, one squirt, then the sign-off.
    s.music({bpm:128,chords:'C',melody:[{voice:'brass',gain:.6,notes:'G4+B4+D5:2 G4+B4+D5:2 C5+E5+G5+C6:9'},{voice:'bass',gain:.6,notes:'G2:2 G2:2 C2:9'},{voice:'bell',at:.47,gain:.25,notes:'C6:8'}],drums:{crash:'....x...........',kick:'x.x.x...........'}},{from:13.45,gain:.6,fadeOut:.3});
    s.q('impact_slap',.2,{gain:.35});s.q('impact_slap',.38,{gain:.35});for(const [i,t] of [.55,.72,.89].entries())s.q('commercial_pop',t,{gain:.35,rate:.85+i*.15});
    s.q('whoosh_fast',1.72,{gain:.35});s.q('impact_punch',2.18,{gain:.4});s.q('commercial_sparkle',2.55,{gain:.3});s.q('dishwasher_steam',2.85,{gain:.3,to:3.4,rate:1.4});s.q('whoosh_fast',3.6,{gain:.3});
    for(const t of [3.98,4.32,4.65])s.q('dishwasher_steam',t,{gain:.32,to:t+.25,rate:1.5});for(const t of [4.5,5.2,5.92])s.q('fabric_rustle',t,{gain:.5,rate:1.3});for(let i=0;i<9;i++)s.q('commercial_pop',4.6+i*.21,{gain:.2,rate:1+.12*(i%4)});
    s.q('commercial_sparkle',6.75,{gain:.45});s.q('whoosh_fast',7.35,{gain:.3});s.q('chair_scrape',8.0,{gain:.25,to:8.4});s.q('chair_scrape',8.55,{gain:.25,to:9});s.q('gameshow_correct',8.4,{gain:.18});s.q('whoosh_slow',9.1,{gain:.3,rate:1.6});s.q('dishwasher_steam',9.72,{gain:.35,to:10.1,rate:1.5});
    s.q('impact_punch',10.42,{gain:.4});for(let i=0;i<9;i++)s.q('commercial_pop',11+i*.06,{gain:.12,rate:1+i*.05});s.q('chair_scrape',12.42,{gain:.12,rate:1.5,to:12.7});s.q('dishwasher_steam',12.88,{gain:.45,to:13.36,rate:1.5});s.q('commercial_sparkle',13.85,{gain:.4});
  }});
