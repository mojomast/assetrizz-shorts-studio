import {defineAd} from '../kit.mjs';
// Saturday-morning cel cartoon: fat ink that boils at 8 fps, flat inks printed slightly out of register.
const PINK='#f9b9c6',ROSE='#ee7f9b',ORANGE='#f47a2c',TURQ='#1fb3ab',DEEP='#12807f',GOLD='#ffc845',CREAM='#fff4dc',INK='#2a1720',MILK='#fffdf6',TAU=Math.PI*2;
const T={phil:3.2,bites:4.8,again:6.0,balance:7.6,stop:8.7,toy:10,card:12,redo:13.6};
const HAND={font:'Comic Relief',weight:700,fill:INK},FAT={font:'Archivo Black',weight:400};
const boil=k=>Math.floor(k.t*8)%4;
function path(k,pts,{smooth=true,closed=true,seed=0,wob=2,dx=0,dy=0}={}){
  const c=k.ctx,b=boil(k),P=pts.map(([x,y],i)=>[x+dx+(k.rnd(i+seed,b)-.5)*wob*2,y+dy+(k.rnd(i+seed,b+9)-.5)*wob*2]),n=P.length;c.beginPath();
  if(!smooth){P.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(closed)c.closePath();return}
  const m=(a,d)=>[(a[0]+d[0])/2,(a[1]+d[1])/2];
  if(closed){c.moveTo(...m(P[n-1],P[0]));for(let i=0;i<n;i++)c.quadraticCurveTo(...P[i],...m(P[i],P[(i+1)%n]));c.closePath()}
  else{c.moveTo(...P[0]);for(let i=1;i<n-1;i++)c.quadraticCurveTo(...P[i],...(i===n-2?P[n-1]:m(P[i],P[i+1])))}
}
// fill slips 4 px down-right of its outline, like cheap four-colour printing
function shape(k,pts,fill,{w=7,slip=4,...o}={}){if(fill){path(k,pts,{...o,dx:slip,dy:slip*.7});k.ink(fill)}if(w){path(k,pts,o);k.ink(null,{stroke:INK,width:w})}}
const oval=(x,y,rx,ry,n=12)=>Array.from({length:n},(_,i)=>{const a=i/n*TAU;return [x+Math.cos(a)*rx*1.035,y+Math.sin(a)*ry*1.035]});
const box4=(x,y,w,h)=>[[x,y],[x+w/2,y-1],[x+w,y],[x+w+1,y+h/2],[x+w,y+h],[x+w/2,y+h+1],[x,y+h],[x-1,y+h/2]];
function dots(k,x,y,w,h,color,{gap=13,r=5,from=0,to=1,clip}={}){k.layer({clip:clip??[x,y,w,h]},()=>{for(let j=0;j*gap*.87<=h;j++){const v=k.mix(from,to,j*gap*.87/h);if(v>.06)for(let i=0;i*gap<=w+gap;i++)k.circle(x+i*gap+(j%2)*gap/2,y+j*gap*.87,r*v,color)}})}
// Fat bouncing letters with a drawn block shadow.
function lettering(k,str,x,y,size,{start=-9,stagger=.035,arc=0,fill=CREAM,side=ROSE,depth=9,track=2,drop,max}={}){
  let w=k.measure(str,{...FAT,size})+track*(str.length-1);if(max&&w>max){size*=max/w;w=max}
  let q=x-w/2;const L=[...str].map((ch,i)=>{const cw=k.measure(ch,{...FAT,size}),cx=q+cw/2;q+=cw+track;const u=(cx-x)/(w/2),p=k.p(start+i*stagger,start+i*stagger+.3,'back'),d=drop?.(i)??0;return {ch,cx:cx+d*(i%2?40:-26),cy:y+arc*u*u+d*d*620,rot:u*arc*.16+(k.rnd(i,3)-.5)*4+1.4*Math.sin(k.t*7+i)+d*(i%2?170:-140),p:p*(d>=1?0:1)}});
  for(const pass of [0,1,2])for(const l of L)if(l.p>0)k.layer({x:l.cx,y:l.cy,rot:l.rot,scale:l.p},()=>{const S={...FAT,size,quiet:true};
    if(pass===0)for(let d=depth;d>0;d-=3)k.text(l.ch,d,size*.36-size*.36+d,{...S,fill:INK,stroke:INK,width:size*.15});
    if(pass===1){k.text(l.ch,0,0,{...S,fill:side,stroke:INK,width:size*.15})}if(pass===2){k.text(l.ch,0,0,{...S,fill})}});
}
const TINT=[ORANGE,GOLD,TURQ,ROSE];
// Every crunchy bit is a tiny speech bubble with nothing left to say.
function bit(k,x,y,s,rot,i){k.layer({x,y,scale:s,rot},()=>{k.poly([[-8,8],[-15,24],[6,11]],TINT[i%4],{stroke:INK,width:5});k.rr(-20,-15,40,28,12,TINT[i%4],{stroke:INK,width:5});k.rect(-9,6,14,7,TINT[i%4]);[-8,0,8].forEach(a=>k.circle(a,-1,2.8,INK))})}
function sunburst(k,x,y,a=PINK,b='#fcd0d6'){k.bg(a);k.rays(x,y,b,{count:16,speed:.012,r:1300});dots(k,-20,330,1320,400,ROSE,{gap:26,r:10,from:0,to:.75})}
function table(k,y=590){k.layer({clip:[-80,y,1440,300]},()=>{k.rect(-80,y,1440,240,CREAM);for(let i=-9;i<10;i++){k.poly([[640+i*110,y],[640+i*110+55,y],[640+(i*110+55)*2.1,y+220],[640+i*110*2.1,y+220]],ORANGE,{alpha:.9})}for(let j=0;j<3;j++)k.rect(-80,y+[18,58,112][j],1440,[16,26,34][j],GOLD,{alpha:.75})});path(k,[[-80,y],[300,y+2],[640,y],[980,y-2],[1360,y]],{closed:false});k.ink(null,{stroke:INK,width:8})}
function bowl(k,x,y,s,{level=1,n=22,jolt=0}={}){k.layer({x,y,scale:s,sx:1+jolt*.07,sy:1-jolt*.09},()=>{
  k.ellipse(6,6,150,16,'#8d3b2c66');shape(k,oval(0,-150,216,45),DEEP,{seed:3});const my=-146+(1-level)*24,rw=200*(.72+.28*level),rh=34*(.66+.34*level);
  k.layer({clip:c=>c.ellipse(0,-150,212,43,0,0,TAU)},()=>{if(level>.06){k.ellipse(0,my,rw,rh,MILK,{stroke:INK,width:4});for(let i=0;i<4;i++)k.ellipse(-90+i*62,my+8*Math.sin(i*2),18,3,'#cfe9ea')}});
  for(let i=0;i<Math.round(n*level);i++){const a=i*2.4,r=Math.sqrt((i+.5)/n);bit(k,Math.cos(a)*r*158*(.7+.3*level),my-12+Math.sin(a)*r*20+Math.sin(k.t*5+i)*2.5,.92,Math.sin(i*9)*40+6*Math.sin(k.t*4+i),i)}
  // front of the bowl
  const body=[[-216,-150],[-207,-125],[-190,-82],[-150,-34],[-84,-6],[0,-2],[84,-6],[150,-34],[190,-82],[207,-125],[216,-150],[150,-117],[0,-104],[-150,-117]];
  path(k,body,{seed:8,dx:4,dy:3});k.ink(TURQ);k.layer({clip:()=>path(k,body,{seed:8})},()=>{k.poly([[-240,-76],[0,-52],[240,-76],[240,-46],[0,-22],[-240,-46]],CREAM);for(let i=0;i<9;i++)k.circle(-184+i*46,-50+Math.sin(i/8*Math.PI)*22,9,ORANGE);dots(k,40,-150,200,160,DEEP,{gap:13,r:5.4,from:.25,to:1})});path(k,body,{seed:8});k.ink(null,{stroke:INK,width:8});
  path(k,[[-172,-104],[-160,-84],[-146,-68]],{closed:false,wob:1});k.ink(null,{stroke:CREAM,width:8});
})}
// ---- Phil. He is a filing cabinet. He has filed everything. ----
function glove(k,x,y,rot,pose='open',flip=1){k.layer({x,y,rot,sx:flip},()=>{const f=pose==='fist'?[]:[[-17,-30,-22],[0,-37,0],[17,-30,22]];
  for(const [a,b,r] of f)k.layer({x:a,y:b,rot:r},()=>k.rr(-9,-15,18,36,9,MILK,{stroke:INK,width:5}));k.layer({x:26,y:-4,rot:58},()=>k.rr(-8,-20,16,32,8,MILK,{stroke:INK,width:5}));
  k.ellipse(0,0,25,23,MILK,{stroke:INK,width:5});if(f.length)k.ellipse(0,-9,19,14,MILK);k.rr(-19,17,38,13,6,ROSE,{stroke:INK,width:5})})}
function hose(k,a,b,bend){const pts=[a,[(a[0]+b[0])/2+bend[0],(a[1]+b[1])/2+bend[1]],b];for(const [w,c] of [[21,INK],[11,DEEP]]){path(k,pts,{closed:false,wob:1});k.ink(null,{stroke:c,width:w})}}
function phil(k,x,y,s,{mouth=0,look=[0,0],blink=0,L=[-150,-250,-20],R=[150,-150,20],poseL='open',poseR='open',name='PHIL',lean=0,squash=0,files=3,dizzy=0,spoon,brow=0,milk=0,step=0}={}){
  k.layer({x,y,scale:s,rot:lean,sx:1+squash*.12,sy:1-squash*.14},()=>{
    for(const q of [-1,1]){const lift=Math.max(0,q*step)*26;hose(k,[q*44,-62],[q*52,-16-lift],[q*10,0]);shape(k,[[q*30,-28-lift],[q*62,-34-lift],[q*104,-16-lift],[q*98,2-lift],[q*30,2-lift]],ORANGE,{seed:q+5,w:6})}
    hose(k,[-88,-216],[L[0],L[1]+18],[-26,24]);
    // what is left in the top drawer
    for(let i=0;i<files;i++)k.layer({x:-48+i*46,y:-366,rot:-9+i*9+4*Math.sin(k.t*6+i)},()=>{shape(k,box4(-34,-50,68,64),[GOLD,CREAM,ROSE][i%3],{seed:i,w:5});k.rr(-28,-66,32,18,5,[GOLD,CREAM,ROSE][i%3],{stroke:INK,width:5})});
    shape(k,[[92,-366],[122,-346],[122,-78],[92,-62]],DEEP,{smooth:false,seed:4});
    shape(k,box4(-94,-364,188,302),TURQ,{smooth:false,seed:1});dots(k,-90,-190,180,124,DEEP,{gap:12,r:4.6,from:0,to:1});k.rect(-94,-364,192,14,'#8be0d6');path(k,box4(-94,-364,188,302),{smooth:false,seed:1});k.ink(null,{stroke:INK,width:7});
    // eyes: two big pies
    for(const q of [-1,1]){const ex=q*36,ey=-300;k.ellipse(ex,ey,32,42,MILK,{stroke:INK,width:6});if(blink>.5){k.ellipse(ex,ey,30,40,'#8be0d6',{stroke:INK,width:6});k.line([[ex-26,ey+8],[ex+26,ey+8]],INK,6)}
      else{const px=ex+look[0]*13+(dizzy?q*-11*dizzy:0),py=ey+look[1]*18;k.ellipse(px,py,14,21,INK);k.poly([[px,py],[px+20,py-18],[px+22,py+1]],MILK);k.circle(px-4,py+9,3.5,MILK)}
      k.line([[ex-22,-354-brow*14-(q>0?brow*8:0)],[ex+22,-354-brow*14+(q<0?-brow*2:0)]],INK,8)}
    // the mouth drawer
    const m=mouth*42;if(m>1){k.rr(-74,-240,148,46+m,10,INK);k.ellipse(0,-198+m*.72,44,16,ROSE);for(let i=0;i<5;i++)k.rr(-62+i*26,-236,20,16,4,MILK)}
    shape(k,box4(-80,-238+m,160,50),'#4cc9bf',{smooth:false,seed:2,w:6});k.rr(-26,-222+m,52,16,8,GOLD,{stroke:INK,width:5});for(const q of [-1,1])k.ellipse(q*68,-250,15,10,ROSE,{alpha:.95});
    shape(k,box4(-80,-178+m*.35,160,48),'#4cc9bf',{smooth:false,seed:6,w:6});k.rr(-58,-170+m*.35,116,33,4,CREAM,{stroke:INK,width:5});k.text(name,0,-144+m*.35,{...HAND,size:27,max:104,quiet:true});
    shape(k,box4(-80,-122+m*.2,160,42),'#4cc9bf',{smooth:false,seed:7,w:6});k.rr(-26,-110+m*.2,52,14,7,GOLD,{stroke:INK,width:5});
    if(milk){k.ellipse(-24,-232+m,22,9,MILK,{stroke:INK,width:4});k.ellipse(18,-228+m,15,8,MILK,{stroke:INK,width:4});k.ellipse(-28,-216+m,7,13,MILK,{stroke:INK,width:4})}
    hose(k,[92,-216],[R[0],R[1]+18],[26,24]);if(spoon)spoon(k,R);glove(k,...L,poseL,-1);glove(k,...R,poseR);
  });
}
function spoonArt(k,x,y,rot,s=1,full=true){k.layer({x,y,rot,scale:s},()=>{k.rr(-7,-10,14,150,7,CREAM,{stroke:INK,width:5});k.ellipse(0,-42,36,46,CREAM,{stroke:INK,width:6});k.ellipse(3,-44,24,33,'#cfe9ea');if(full){k.ellipse(0,-46,29,34,MILK);bit(k,-8,-62,.8,-20,0);bit(k,9,-44,.8,30,2);bit(k,-7,-28,.8,10,1)}})}
// ---- the box ----
function pack(k,x,y,s,{rot=0,open=0,line1='CONTEXT',line2='CRUNCH',drop,sx=1}={}){k.layer({x,y,scale:s,rot,sx},()=>{
  if(open){shape(k,[[-150,-430],[-190,-500],[60,-508],[150,-430]],'#d85f1b',{smooth:false,seed:3});shape(k,[[150,-430],[196,-470],[204,-410],[196,-400]],'#d85f1b',{smooth:false,seed:5})}
  shape(k,[[150,-430],[200,-404],[200,-18],[150,0]],'#d85f1b',{smooth:false,seed:9});for(let i=0;i<9;i++)k.rect(162,-340+i*24,27-(i%3)*7,8,GOLD);dots(k,152,-170,48,160,INK,{gap:12,r:3.4,from:0,to:.8});
  shape(k,box4(-150,-430,300,430),ORANGE,{smooth:false,seed:2,w:8});
  k.layer({clip:[-147,-427,294,424]},()=>{k.layer({y:-150},()=>k.rays(0,0,GOLD,{count:14,speed:0,r:420}));dots(k,-150,-150,300,150,'#d85f1b',{gap:15,r:6,from:0,to:1});k.ellipse(0,-128,132,122,PINK,{stroke:INK,width:6});k.layer({clip:c=>c.ellipse(0,-128,129,119,0,0,TAU)},()=>{phil(k,-8,-14,.56,{mouth:.8,files:3,L:[-128,-300,-20],R:[128,-290,20]});dots(k,-140,-60,280,60,ROSE,{gap:14,r:5})})});
  k.layer({y:-34,scale:.44},()=>bowl(k,0,30,1,{n:16}));
  lettering(k,line1,2,-344,60,{arc:9,depth:7,track:0,drop,max:266});lettering(k,line2,2,-280,64,{arc:9,depth:7,track:0,fill:GOLD,max:262});
  k.layer({x:112,y:-34,rot:-12+3*Math.sin(k.t*6)},()=>{k.star(0,0,52,TURQ,{points:12,inner:.78,stroke:INK,width:5});k.text('0% RECALL',0,5,{...FAT,size:10,fill:CREAM,quiet:true})});
  path(k,box4(-150,-430,300,430),{smooth:false,seed:2});k.ink(null,{stroke:INK,width:8});
})}
// ---- 1 and 8: the opening, and the opening ----
function splash(k,x,y,at,t){const u=(t-at)/.75;if(u<0||u>1)return;const o=k.ease.out(u),h=175*Math.sin(Math.min(1,u*1.15)*Math.PI),pts=[];
  for(let i=0;i<=16;i++){const q=i/8-1;pts.push([x+q*(170+90*o),y-(i%2?h*(1.05-.35*q*q):h*.38)-8*(1-q*q)])}for(let i=6;i>=0;i--)pts.push([x+(i/3-1)*150,y+20]);
  if(h>6)shape(k,pts,MILK,{seed:12,wob:3});for(let i=0;i<13;i++){const a=-Math.PI*(.08+.84*k.rnd(i,5)),v=(270+260*k.rnd(i,6))*u,px=x+Math.cos(a)*v,py=y+Math.sin(a)*v*1.05+520*u*u;k.ellipse(px,py,9+9*k.rnd(i,7),12+10*k.rnd(i,8),MILK,{stroke:INK,width:5});if(i%3===0)bit(k,px+34,py-26,1,u*500,i)}}
function opening(k,t0,wrong=false){
  const t=k.t-t0,p=(a,b,e)=>k.p(t0+a,t0+b,e),bx=878,by=640;sunburst(k,bx,430);table(k);
  const tilt0=k.mix(-30,-122,p(0,.22,'out')),out=wrong?0:p(1.3,1.8,'inOut'),shake=Math.sin(t*46)*9*(t<1?1:0),box=()=>pack(k,k.mix(1212,1100,out),k.mix(106,606,out)+shake-90*Math.sin(out*Math.PI),k.mix(.7,.82,out),{rot:k.mix(tilt0,6,out),open:1});
  if(out>.45)box();
  const jolt=t>.72?Math.exp(-(t-.72)*5)*Math.sin((t-.72)*28):0;
  if(!wrong)bowl(k,bx,by,1.16,{level:k.clamp(.12+t*1.1),n:26,jolt});
  else{k.ellipse(bx,by-8,250,42,CREAM,{stroke:INK,width:8});k.ellipse(bx,by-12,180,26,'#cfe9ea',{stroke:INK,width:4});const sl=(y,tilt=0)=>k.layer({x:bx,y,rot:tilt},()=>{shape(k,[[-176,-26],[-150,-44],[0,-40],[150,-44],[176,-26],[168,14],[0,18],[-168,14]],'#c9762f',{seed:4,w:8});path(k,[[-150,-26],[0,-24],[150,-26]],{closed:false});k.ink(null,{stroke:'#ffe1a0',width:13})});sl(by-34);
    for(let i=0;i<24;i++){const a=.05+i*.024;if(t>a+.28)bit(k,bx-150+k.rnd(i,2)*300,by-74-14*k.rnd(i,3),1,k.rnd(i,4)*180,i)}for(let i=0;i<5;i++)k.ellipse(bx-120+i*62,by-46+(i%2)*14,18,24*p(.75,1.1),MILK,{stroke:INK,width:5});if(t>.88)sl(k.mix(-80,by-106,p(.88,1.06,'in')),-5+jolt*3)}
  // cereal falls from the box
  for(let i=0;i<34;i++){const a=.05+i*.026,u=(t-a)/.42;if(u>0&&u<1)bit(k,k.mix(1040,bx-60+k.rnd(i,1)*130,u),k.mix(206,by-178,u*u)-30*Math.sin(u*Math.PI),1.12,u*420+i*50,i)}
  if(out<=.45)box();
  // then milk
  const m=p(.62,.76,'in'),e=p(1.42,1.62,'in');if(m>0&&e<1&&!(wrong&&t>.92)){const w=30+5*Math.sin(t*40),y1=k.mix(-80,by-168,m),y0=k.mix(-80,by-168,e);shape(k,[[bx-w-8,y0],[bx+w+8,y0],[bx+w-4+6*Math.sin(t*30),(y0+y1)/2],[bx+w+12,y1],[bx-w-12,y1],[bx-w+4+6*Math.sin(t*30),(y0+y1)/2]],MILK,{seed:20,slip:0})}
  if(!wrong)splash(k,bx,by-168,.74,t);
  lettering(k,'CONTEXT',352,206,116,{start:t0+.12,arc:14,depth:15,max:560});lettering(k,wrong?'LUNCH!':'CRUNCH!',352,wrong?336:332,wrong?144:126,{start:t0+.42,arc:14,depth:15,fill:GOLD,max:570});
  if(!wrong&&t>1.15){const g=p(1.15,1.5,'back');k.layer({x:346,y:494,rot:-4,scale:g},()=>{shape(k,[[-278,-92],[278,-92],[252,0],[278,92],[-278,92],[-252,0]],TURQ,{smooth:false,seed:30});k.text('Packed with',0,-46,{...HAND,size:38,fill:CREAM});k.text(k.count(t0+1.2,t0+1.9,0,128000),0,26,{...FAT,size:78,fill:CREAM,stroke:INK,width:12,quiet:t<1.9});k.text('crunchy bits!',0,72,{...HAND,size:42,fill:CREAM})})}
  if(!wrong)for(const [i,x] of [250,430,1130].entries()){const u=k.clamp((t-1.5-i*.06)/.3);if(u>0)bit(k,x,k.mix(606,676,k.ease.bounce(u)),1.2,i*50+u*90,i)}
}
// ---- 2 and 4: an introduction, and an introduction ----
function bubble(k,x,y,w,h,at,fn){const p=k.p(at,at+.3,'back');if(p<=0)return;k.layer({x,y,scale:p},()=>{shape(k,[...oval(0,0,w,h,16)],MILK,{seed:40,w:8});k.poly([[w*.62,h*.46],[w*1.13,h*.95],[w*.3,h*.86]],MILK);k.line([[w*.7,h*.66],[w*1.13,h*.95],[w*.3,h*.9]],INK,8);k.ellipse(w*.42,h*.62,w*.24,h*.17,MILK);fn(k)})}
function intro(k,t0,again=false){
  const t=k.t-t0;sunburst(k,890,330,again?'#f7aebd':PINK);const up=k.p(t0,t0+.34,'back'),talk=t>.3&&t<1.25?.35+.65*Math.abs(Math.sin(t*13)):.25;
  phil(k,890,k.mix(980,640,up),1.36,{squash:Math.exp(-t*6)*Math.sin(t*26)*.7,mouth:talk,name:again?'PHYLLIS':'PHIL',look:[-.35,0],blink:k.on(t0+.95,t0+1.05)?1:0,brow:1,files:again?1:3,milk:again?1:0,L:[-148,-318+10*Math.sin(t*16),-24+22*Math.sin(t*16)],R:[142,-140,150],poseR:'fist',lean:2*Math.sin(t*8)});
  table(k,612);bowl(k,330,700,.92,{level:again?.16:1});
  bubble(k,352,260,274,128,t0+.22,()=>{k.text("Hi! I'm",0,-18,{...HAND,size:62});lettering(k,again?'PHYLLIS!':'PHIL!',0,66,again?70:96,{start:t0+.42,depth:8,fill:again?TURQ:ORANGE,side:ORANGE})});
}
// ---- 3: three spoonfuls ----
function bites(k){
  const t=k.t-T.bites,i=Math.min(2,Math.floor(t/.4)),u=(t-i*.4)/.4,g=k.ease.inOut(k.clamp(u*1.5));k.bg([TURQ,GOLD,ROSE][i]);k.rays(900,300,[DEEP,'#ffb52e','#f59cb1'][i],{count:14,speed:.03,r:1300,alpha:.55});dots(k,-20,400,1320,330,INK,{gap:28,r:7,from:0,to:.35});
  lettering(k,String(i+1),236,372,390,{start:T.bites+i*.4-.12,depth:22,fill:CREAM,side:ORANGE});
  const hx=k.mix(-330,-20,g),hy=k.mix(-60,-205,g)-60*Math.sin(g*Math.PI),chew=u>.7?1:0;
  phil(k,960,694,1.42,{name:['PHIL','PHI?','PH…'][i],mouth:chew?.15:.3+.7*g,look:[-.6*(1-g),.5*(1-g)],files:2-i,dizzy:i/2,L:[-140,-130,-160],R:[hx+82,hy+92,-60],poseR:'fist',squash:chew*.6,milk:i>0?1:0,spoon:(q,R)=>spoonArt(q,hx+25,hy+20,k.mix(-20,-55,g),.86,u<.72),lean:chew*3});
  for(let j=0;j<4;j++){const v=k.clamp((u-.55)/.45+i*.0),a=v*1.0;if(v>0)k.layer({x:930+(j-1.5)*150*a,y:170-190*a+130*a*a,rot:a*220*(j%2?1:-1),scale:.9},()=>{shape(k,box4(-28,-36,56,72),[CREAM,GOLD,MILK,ROSE][j],{seed:j,w:5});for(let q=0;q<3;q++)k.rect(-17,-20+q*15,34,5,INK)})}
  table(k,664);bowl(k,500,740,.98,{level:[.8,.5,.2][i],jolt:Math.exp(-u*5)*.8});
}
// ---- 5: a balanced what ----
function balance(k){
  const t=k.t-T.balance,lost=k.t>T.stop,fall=k.t-9.4,w=lost?0:Math.sin(t*5.2)*7*Math.min(1,t*2.5);sunburst(k,640,400,'#8fd9d2','#b4e8e0');table(k,620);
  const X=640,Y=664;k.ellipse(X,Y,120,15,'#8d3b2c77');
  const Ly=-286-w*3,Ry=-286+w*3,hold=fall<0;
  const item=(x,y,i,fn)=>{let r=w*1.3*(i-1),yy=y,xx=x;if(!hold){const f=Math.max(0,fall-i*.08);yy=Math.min(y+1700*f*f,652);r+=yy>=652?[88,8,-80][i]:f*90*(i-1);xx+=f*50*(i-1)*(yy>=652?0:1)}k.layer({x:xx,y:yy,rot:r},fn)};
  phil(k,X,Y,1.02,{name:lost?'? ? ?':'PHYLLIS',mouth:lost?(k.on(9.0,9.55)?.25:.08):.7,files:0,look:lost?[k.keys([[8.8,0],[9,-1],[9.3,-1],[9.45,1],[9.6,0]]),0]:[0,-.7],blink:lost&&(k.on(8.86,8.94)||k.on(9.3,9.37)||k.on(9.72,9.82))?1:0,brow:lost?1:.4,L:[-190,Ly,0],R:[190,Ry,0],step:lost?0:Math.sin(t*5.2),lean:w*.5});
  item(X-194,Y-338-w*3,0,()=>{shape(k,[[-34,-112],[34,-112],[27,0],[-27,0]],'#ffa63d',{smooth:false,seed:3});k.ellipse(0,-112,34,8,GOLD,{stroke:INK,width:5});k.line([[8,-108],[26,-158]],ROSE,9);k.rr(-18,-84,8,54,4,CREAM)});
  item(X,Y-372,1,()=>{k.layer({y:4,scale:.44},()=>bowl(k,0,0,1,{level:.7,n:16}));if(hold||fall<.25)k.layer({y:-94},()=>{shape(k,oval(0,0,30,28),ORANGE,{seed:5,w:5});k.poly([[0,-28],[22,-46],[16,-24]],TURQ,{stroke:INK,width:4})})});
  item(X+196,Y-338+w*3,2,()=>{for(const [i,c] of ['#c9762f','#d98a3c'].entries())k.layer({y:-i*30,x:i*7},()=>{shape(k,[[-54,-26],[0,-32],[54,-26],[52,2],[0,4],[-52,2]],c,{seed:i,w:6})});k.rr(-14,-74,34,16,4,GOLD,{stroke:INK,width:5})});
  if(!lost){k.layer({},()=>{});lettering(k,'PART OF A BALANCED',640,132,86,{start:T.balance+.02,stagger:.022,arc:16,depth:12,fill:CREAM,side:ORANGE,max:1090})}
  else k.text('…what were we doing?',640,130,{...HAND,size:62,alpha:k.p(8.71,8.8)});
  k.burst(X-194,630,9.66,{color:'#ffa63d',count:9,r0:16,r1:80});
}
// ---- 6: the toy ----
function toy(k){
  const t=k.t-T.toy,o=T.toy+.45;sunburst(k,930,420,GOLD,'#ffd977');table(k,628);
  const sh=t<.45?Math.sin(t*50)*7:0;pack(k,280,690,1.0,{rot:-7+sh,open:t>.4?1:0});
  if(t>.4){const u=k.p(o,o+.45,'back'),x=k.mix(300,898,u),y=k.mix(330,430,u)+20*Math.sin(k.clamp(u)*Math.PI);
    k.layer({x,y,rot:k.mix(-260,5,u)+2*Math.sin(k.t*3),scale:k.mix(.2,1,u)},()=>{shape(k,[[-222,-128],[-70,-134],[80,-126],[222,-132],[218,0],[224,130],[90,124],[-60,132],[-222,126],[-216,0]],MILK,{seed:21,w:8,smooth:false});k.rect(-196,-104,392,40,ROSE);k.text('SUMMARY OF TOY',0,-74,{...FAT,size:29,fill:CREAM,quiet:true});k.text('It was a car.',0,2,{...HAND,size:50,small:true});k.text('It was great.',0,66,{...HAND,size:50,small:true});k.rect(-196,96,250,6,INK,{alpha:.25})});
    k.burst(898,430,o+.3,{color:ORANGE,count:16,r0:260,r1:380,width:11})}
  lettering(k,'FREE TOY INSIDE!',804,150,92,{start:T.toy+.03,stagger:.02,arc:10,depth:12,side:ORANGE,fill:CREAM,max:800});
  k.kinetic('(a summary of the toy)',846,234,{...HAND,size:46,start:T.toy+.32,stagger:.035,dur:.2,style:'rise'});
}
// ---- 7: end card ----
function card(k){
  const t=k.t-T.card,slip=k.t-13.12;sunburst(k,930,360);table(k,612);
  pack(k,948,k.mix(1240,684,k.p(T.card,T.card+.4,'back')),1.36,{rot:4,drop:i=>i>2?k.clamp((slip-(i-3)*.05)/.5):0});
  bit(k,700,664,1.4,20,1);bit(k,1206,672,1.3,-30,2);bit(k,640,684,1.1,70,3);
  lettering(k,'CONTEXT',340,226,112,{start:T.card+.1,stagger:.02,arc:12,depth:14,max:540});lettering(k,'CRUNCH',340,350,126,{start:T.card+.22,stagger:.02,arc:12,depth:14,fill:GOLD,max:540});
  const p=k.p(T.card+.45,T.card+.75,'back');k.layer({x:340,y:470,rot:-3,scale:p},()=>{shape(k,[[-272,-50],[272,-50],[248,0],[272,50],[-272,50],[-248,0]],TURQ,{smooth:false,seed:33});k.text('Breakfast! Probably.',0,17,{...HAND,size:50,fill:CREAM})});
  k.block('Ingredients: oats, sugar, oats. Best before: before what? Open other end. This is the other end.',72,650,{...HAND,size:20,align:'left',maxWidth:520,leading:1.25,small:true,stroke:CREAM,width:6});
}
export default defineAd({
  id:'context-crunch',title:'Context Crunch',tagline:'Breakfast! Probably.',seconds:15,
  draw(k){
    const t=k.t;if(t<T.phil)opening(k,0);else if(t<T.bites)intro(k,T.phil);else if(t<T.again)bites(k);else if(t<T.balance)intro(k,T.again,true);else if(t<T.toy)balance(k);else if(t<T.card)toy(k);else if(t<T.redo)card(k);else opening(k,T.redo,true);
    k.wipe(T.phil,{type:'circle',color:ORANGE,dur:.36});k.wipe(T.balance,{type:'bars',colors:[TURQ,CREAM,ORANGE],dur:.36});k.wipe(T.card,{type:'circle',color:TURQ,dur:.36});
    // tired print: a little dust, always moving
    for(let i=0;i<9;i++){const b=Math.floor(t*8);k.ellipse(k.rnd(i,b)*1280,k.rnd(i,b+50)*720,1.5+2*k.rnd(i,b+7),1.5,INK,{alpha:.35})}
  },
  sound(s){
    const band={bpm:150,drums:{kick:'x...x...',snare:'....x...',wood:'..x...xx',tamb:'x.x.x.x.'},drumGain:.55},oom=[{voice:'bass',mode:'fifth',octave:2,pattern:'x...x...',length:3,gain:.45},{voice:'uke',pattern:'..x...x.',octave:4,gain:.35}];
    const tune='C5:2 E5:2 G5:2 E5:2 A5:2 G5:2 E5:4 | F5:2 A5:2 C6:2 A5:2 G5:4 G5:4',hello='G5:2 E5:2 G5:2 C6:4 -:2 C6:2 C6:2';
    s.music({...band,chords:'C F',parts:oom,melody:[{voice:'marimba',notes:tune,gain:.7},{voice:'brass',notes:'C4+E4+G4:3 -:13 F4+A4+C5:3 -:5 G4+B4+D5:6',gain:.4}]},{from:0,to:T.phil,gain:.6,fadeOut:.03});
    s.music({...band,chords:'C',parts:oom,melody:[{voice:'marimba',notes:hello,gain:.7},{voice:'brass',notes:'-:12 C5+E5:2 C5+E5:2',gain:.45}]},{from:T.phil,to:T.bites,gain:.6,fadeOut:.03});
    s.music({bpm:150,chords:'C',melody:[{voice:'brass',notes:'C4+E4:4 C#4+F4:4 D4+F#4:4',gain:.5},{voice:'marimba',notes:'C5:1 E5:1 G5:2 C#5:1 F5:1 G#5:2 D5:1 F#5:1 A5:2',gain:.6}]},{from:T.bites,to:T.again,gain:.55});
    // same introduction, nearly
    s.music({...band,chords:'C',parts:oom,melody:[{voice:'marimba',notes:'G5:2 E5:2 G5:2 B5:4 -:2 C#6:2 F#5:2',gain:.7},{voice:'brass',notes:'-:12 C5+E5:2 B4+D#5:2',gain:.45}]},{from:T.again,to:T.balance,gain:.6,fadeOut:.03});
    s.music({bpm:150,chords:'F G',drums:{snare:'----'},drumGain:.35,parts:[{voice:'marimba',mode:'arp',pattern:'x.',octave:4,gain:.5}],melody:[{voice:'brass',notes:'C5:2 D5:2 E5:2 F5:2 G5:4',gain:.45}]},{from:T.balance,to:T.stop,gain:.55,fadeOut:.02});
    s.music({...band,chords:'C F',parts:oom,melody:[{voice:'marimba',notes:'E5:2 G5:2 C6:2 G5:2 A5:2 C6:2 G5:4',gain:.7},{voice:'brass',notes:'C5+E5:2 -:2 C5+E5:4',gain:.4}]},{from:T.toy,to:T.card,gain:.56,fadeOut:.03});
    s.music({bpm:150,chords:'C',drums:{crash:'x...............'},drumGain:.35,parts:[{voice:'bass',mode:'root',octave:2,pattern:'x...x...x.......',length:3,gain:.45}],melody:[{voice:'marimba',notes:'G5:2 A5:2 B5:2 C6:8',gain:.7},{voice:'brass',notes:'G4+B4:6 C4+E4+G4+C5:9',gain:.5}]},{from:T.card,to:T.redo,gain:.6,fadeOut:.05});
    // from the top, in a different key, on the wrong foot
    s.music({...band,chords:'Db',parts:oom,melody:[{voice:'marimba',notes:'Db5:2 F5:2 Ab5:2 F5:2 Bb5:2 D5:2',gain:.7},{voice:'brass',notes:'Db4+F4+Ab4:3 -:7 D4+Ab4:4',gain:.5}]},{from:T.redo,to:15,gain:.6,fadeOut:.06});
    for(const z of [0,T.redo]){s.q('carton_thump',z,{gain:.3});s.q('keyboard_typing',z+.1,{gain:.45,rate:1.5,to:z+.95});s.q('water_splash',z+.72,{gain:.45,to:Math.min(15,z+1.6)});s.q('pouring_water',z+.62,{gain:.35,to:Math.min(15,z+1.5)})}
    s.q('riser_short',1.0,{gain:.14,to:1.95});s.q('commercial_sparkle',1.9,{gain:.3});
    for(const z of [T.phil,T.again]){s.q('commercial_pop',z+.05,{gain:.5});s.q('drawer_metal',z+.3,{gain:.35,to:z+.8});s.q('commercial_pop',z+.42,{gain:.3,rate:1.4})}
    [0,.4,.8].forEach((z,i)=>{s.q('whoosh_fast',T.bites+z,{gain:.2,rate:1.4});s.q('plate_clink',T.bites+z+.02,{gain:.35,rate:1.1-i*.1});s.q('impact_slap',T.bites+z+.29,{gain:.25});s.q('paper_rustle',T.bites+z+.25,{gain:.25,rate:1.5,to:T.bites+z+.7})});
    s.bed('amb_kitchen_room',T.stop,T.toy,.4,{fadeIn:.02,fadeOut:.05});s.q('light_switch',8.74,{gain:.3});s.q('impact_glass_break',9.65,{gain:.4,to:10.5,fadeOut:.3});s.q('plate_stack',9.72,{gain:.3,to:10.6});
    s.q('carton_thump',T.toy+.05,{gain:.35});s.q('carton_thump',T.toy+.25,{gain:.35});s.q('commercial_pop',T.toy+.44,{gain:.5});s.q('paper_rustle',T.toy+.5,{gain:.4,to:T.toy+1.2});
    s.q('carton_thump',T.card+.2,{gain:.5});[0,.07,.14,.21].forEach((d,i)=>s.q('commercial_pop',13.14+d,{gain:.3,rate:.8-i*.1}));s.q('impact_slap',14.64,{gain:.4});
  }
});
