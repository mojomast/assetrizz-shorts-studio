// VIBE-A-CODE: a late-night kitchen-gadget infomercial. Vibes in the top, software out of the front.
import {defineAd,rig,rnd,clamp,mix,ease,TAU} from '../kit.mjs';

const INK='#43200d',TAN='#ff7a1a',HOT='#ee4a12',MUS='#ffc12e',AVO='#7d8f1f',OLIVE='#55661a',CREAM='#fff1cf',WHITE='#fffaf0',P='Poppins',B='Bitter';
const T={pour:6.5,crank:9,plop:10.25,app:11,tap:11.6,slice:13,dice:14.5,prod:16,poof:17.1,wait:19,bugs:20.5,price:23,end:26,note:27.2,feed:28,twin:28.4};   // 120 bpm
const O={stroke:INK,width:5};

// ---- lettering ----
const V={font:P,weight:900,italic:true};
function shout(k,str,x,y,size,{start=-1,end=99,fill=WHITE,side=INK,rot=-4,align='center',max,tracking=-size*.03}={}){const t=k.t;if(t<start||t>=end)return;
  const u=clamp((t-start)/.26),out=ease.in(clamp((t-end+.18)/.18)),o={...V,size,align,max,tracking},d=size*.085;
  k.layer({x,y,rot,scale:start<0?1:mix(2.1,1,ease.back(u))*(1-out),alpha:start<0?1:clamp(u*5)},()=>{for(let i=5;i>0;i--)k.text(str,d*i/5*.7,d*i/5,{...o,fill:side,stroke:side,width:size*.17,quiet:true});k.text(str,0,0,{...o,fill,quiet:u<.6})})}
// The lock-up: seventies echo outlines round a fat italic.
function logo(k,x,y,s,rot=-6){if(s<=.01)return;k.layer({x,y,scale:s,rot},()=>{const rows=[['VIBE-A-',-62,-34,136],['CODE',34,132,212]];
  for(const [w,c] of [[86,INK],[68,OLIVE],[50,MUS],[32,HOT],[15,WHITE]])for(const [r,rx,ry,z] of rows)k.text(r,rx+(w===86?7:0),ry+(w===86?11:0),{...V,size:z,tracking:-z*.03,fill:c,stroke:c,width:w,quiet:true});
  for(const [r,rx,ry,z] of rows)k.text(r,rx,ry,{...V,size:z,tracking:-z*.03,fill:k.lin(0,ry-z*.75,0,ry,HOT,'#c92f06'),quiet:true});k.text('VIBE-A-CODE',0,130,{size:60,fill:'#00000001'})})}
function price(k,x,y,r,fill,{rot=0,points=22,scale=1}={}){if(scale<=.01)return;k.layer({x,y,rot,scale},()=>{k.star(8,12,r*1.05,'#43200d66',{points,inner:.86});k.star(0,0,r*1.05,WHITE,{points,inner:.86,stroke:INK,width:5});k.star(0,0,r*.95,fill,{points,inner:.86})})}
// Fat concentric stripes, straight off a 1974 van.
function groove(k,x,y,base,cols=[INK,HOT,TAN,MUS,CREAM],w=62,r0=250){k.bg(base);cols.forEach((c,i)=>k.circle(x,y,r0+(cols.length-i)*w+10*Math.sin(k.t*2-i*.7),c));k.circle(x,y,r0+10*Math.sin(k.t*2-4),base)}

// ---- the star: feet at 0,0, about 340 wide and 430 tall ----
function machine(k,x,y,s=1,{crank=0,shake=0,open=0,look=[0,0],blink=0,squash=0,label='VIBE-A-CODE',steam=0,lift=0,rot=0,spin=0,flap=0}={}){
  const t=k.t,c=k.ctx,jx=shake*Math.sin(t*67),jy=shake*.6*Math.cos(t*83);
  k.layer({x,y,sy:.12,scale:s*(1-Math.min(.4,lift/500))},()=>k.circle(0,0,215,k.rad(0,0,215,'#43200d99',[.7,'#43200d55'],[1,'#43200d00'])));
  k.layer({x:x+jx,y:y-lift+jy,scale:s,sx:1+squash*.2,sy:1-squash*.24,rot:rot+shake*.12*Math.sin(t*41)},()=>{
    // crank: the far half of its circle passes behind the body
    const a=crank*TAU,kx=214+16*Math.cos(a),ky=-176+82*Math.sin(a);
    for(const q of [-112,112])k.rr(q-34,-22,68,24,9,INK);
    const body=()=>{c.beginPath();c.moveTo(-166,-40);c.bezierCurveTo(-186,-140,-174,-268,-128,-300);c.quadraticCurveTo(0,-326,128,-300);c.bezierCurveTo(174,-268,186,-140,166,-40);c.quadraticCurveTo(160,-14,130,-14);c.lineTo(-130,-14);c.quadraticCurveTo(-160,-14,-166,-40);c.closePath()};
    // hopper
    c.beginPath();c.moveTo(-54,-300);c.lineTo(-70,-334);c.bezierCurveTo(-84,-372,-126,-388,-134,-430);c.lineTo(134,-430);c.bezierCurveTo(126,-388,84,-372,70,-334);c.lineTo(54,-300);c.closePath();k.ink(k.lin(-134,0,134,0,'#a9bb3c',[.3,'#d7e37a'],[.45,AVO],[1,OLIVE]),O);
    k.ellipse(0,-430,136,24,'#e9efe6',O);k.ellipse(0,-428,116,16,'#2d1407');k.ellipse(0,-420,92,8,MUS,{alpha:.35+.3*Math.sin(t*8)*Math.min(1,shake)});
    k.rr(-80,-318,160,26,11,k.lin(0,-318,0,-292,'#ffffff','#b9c0b4','#7d8579'),O);
    body();k.ink(k.lin(-170,0,170,0,'#ff9d45',[.18,'#ffb263'],[.34,TAN],[.75,HOT],[1,'#a92c05']),O);
    k.layer({clip:()=>body()},()=>{k.ellipse(-120,-240,20,70,'#ffffff77');k.ellipse(-138,-120,10,40,'#ffffff44');k.rect(-200,-68,400,60,k.lin(0,-68,0,-14,'#94a62d',OLIVE));k.rect(-200,-71,400,6,CREAM)});body();k.ink(null,O);
    // face
    k.rr(-124,-272,248,192,52,k.lin(0,-272,0,-80,WHITE,CREAM,'#f3d9a0'),O);
    for(const q of [-1,1]){const ex=q*56,ey=-210;k.circle(ex,ey,43,k.lin(0,ey-43,0,ey+43,'#ffffff','#9ba396'),O);k.circle(ex,ey,33,WHITE,{stroke:INK,width:3});
      for(let i=0;i<9;i++){const g=(-210+i*30)*Math.PI/180;k.line([[ex+27*Math.cos(g),ey+27*Math.sin(g)],[ex+32*Math.cos(g),ey+32*Math.sin(g)]],i>6?HOT:INK,3)}
      const r=spin?spin*TAU*q:0,px=ex+(spin?13*Math.cos(r):look[0]*13),py=ey+(spin?13*Math.sin(r):look[1]*13);k.circle(px,py,14,INK);k.circle(px-5,py-5,5,WHITE);
      if(blink>0)k.layer({clip:[ex-43,ey-43,86,86*blink]},()=>{k.circle(ex,ey,41,TAN);k.line([[ex-43,ey-43+86*blink-2],[ex+43,ey-43+86*blink-2]],INK,5)})}
    // chute = mouth
    const mh=36+open*26;k.rr(-82,-152,164,mh+10,24,k.lin(0,-152,0,-90,'#ffffff','#a7afa2'),O);k.rr(-68,-143,136,mh-8,17,'#2d1407');if(open>.3)k.ellipse(0,-143+mh-12,42,9,HOT);k.rr(-60,-143,120,10,5,'#fffaf0');
    k.circle(-106,-104,9,HOT,{stroke:INK,width:3});k.circle(106,-104,9,Math.sin(t*6)>0?MUS:AVO,{stroke:INK,width:3});
    k.text(label,0,-29,{size:33,...V,fill:CREAM,max:290,small:true,quiet:true});
    // crank arm
    k.rr(164,-192,40,32,9,k.lin(0,-192,0,-160,'#ffffff','#8b9386'),O);k.line([[202,-176],[kx,ky]],INK,25);k.line([[202,-176],[kx,ky]],'#d9dfd5',15);k.circle(202,-176,13,'#ffffff',{stroke:INK,width:4});
    k.rr(kx-8,ky-19,62,38,17,k.lin(0,ky-19,0,ky+19,'#e59a4c','#8a4414'),O);k.rr(kx+2,ky-12,38,7,3,'#ffffff66');
  });
  if(steam>0)for(let i=0;i<14;i++){const u=(t*1.4+rnd(i,1))%1,q=i%2?1:-1;k.circle(x+q*(150*s+u*120*s),y-(280+u*170)*s,(12+30*u)*s,WHITE,{alpha:steam*.8*(1-u)})}
  return [x+jx+(214+16*Math.cos(crank*TAU))*s,y-lift+(-176+82*Math.sin(crank*TAU))*s];
}
function mitt(k,x,y,s=1,rot=0,flip=false){k.layer({x,y,scale:s,rot,sx:flip?-1:1},()=>{const c=k.ctx;                      // palm at 0,0, arm down
  k.poly([[-42,70],[46,70],[78,520],[-60,520]],k.lin(-50,0,70,0,'#fff6df','#e8cf9d'),O);k.rr(-58,56,116,42,14,AVO,O);
  c.beginPath();c.moveTo(-48,62);c.bezierCurveTo(-64,0,-62,-74,-14,-78);c.bezierCurveTo(28,-80,44,-40,42,-8);c.bezierCurveTo(60,-34,92,-22,82,6);c.bezierCurveTo(74,30,56,36,48,62);c.closePath();k.ink(k.lin(-60,-70,60,60,'#ffd766',MUS,'#e08f12'),O);
  for(const q of [-30,-6,18])k.line([[q-8,-50],[q+8,44]],'#c97b1077',3);for(const q of [-30,0,30])k.line([[-48,q],[36,q+4]],'#c97b1077',3)})}

// ---- ingredients ----
function jar(k,x,y,s,rot,rows){k.layer({x,y,scale:s,rot},()=>{k.rr(-104,-140,208,290,40,k.lin(-104,0,104,0,'#ffe7a5','#ffd15e','#f2a21e'),O);for(let i=0;i<26;i++)k.star(-82+rnd(i,1)*164,-104+rnd(i,2)*230,9+rnd(i,3)*8,[HOT,AVO,WHITE][i%3],{points:5,rot:i*40});
  k.rr(-86,-186,172,54,12,k.lin(-86,0,86,0,'#ff8b3a',HOT),O);for(let i=0;i<8;i++)k.line([[-70+i*20,-178],[-70+i*20,-140]],'#8f240277',4);k.rr(-104,-74,208,166,6,WHITE,O);k.rect(-104,-74,208,20,HOT);rows.forEach((r,i)=>k.text(r,0,-4+i*46+(rows.length<2?14:0),{...V,size:46,fill:INK,max:188,small:true}));
  k.rr(-90,-118,14,236,7,'#ffffff99')})}
function carton(k,x,y,s,rot,rows){k.layer({x,y,scale:s,rot},()=>{k.poly([[-116,-110],[-78,-186],[78,-186],[116,-110]],k.lin(0,-186,0,-110,'#a9bb3c',AVO),O);k.rr(-84,-216,168,34,5,CREAM,O);k.rect(-116,-110,232,270,k.lin(-116,0,116,0,'#95a72c',AVO,OLIVE),O);k.rect(-116,-66,232,166,CREAM,O);rows.forEach((r,i)=>k.text(r,0,-14+i*47,{...V,size:45,fill:i?HOT:INK,max:208,small:true}));k.text('NET WT: VIBES',0,136,{size:20,font:P,weight:700,fill:CREAM,small:true,quiet:true})})}
// Words tumbling from a spout into the hopper.
function spill(k,letters,x,y,tx,ty,from,to){[...letters].forEach((ch,i)=>{const at=mix(from,to,i/letters.length),u=(k.t-at)/.42;if(u<=0||u>=1)return;k.text(ch,mix(x,tx+(rnd(i)-.5)*90,u),mix(y,ty,u*u)-60*Math.sin(u*Math.PI),{...V,size:58,fill:[WHITE,HOT,MUS][i%3],stroke:INK,width:12,rot:(rnd(i,2)-.5)*400*u,quiet:true})})}

// ---- FunBank, a bank ----
function app(k,{spent=0,swell=0}={}){                                                              // 240 x 400, centred
  const t=k.t;k.rr(-128,-208,256,416,42,INK);k.rr(-120,-200,240,400,34,k.lin(0,-200,0,200,'#ffd65c',MUS,TAN));k.layer({clip:[-120,-200,240,400,34]},()=>{k.rays(0,-40,'#fff1cf77',{count:10,speed:.06,r:340});
    k.rect(-120,-200,240,66,HOT);k.text('FunBank',0,-152,{...V,size:43,fill:WHITE,small:true});
    const q=1+swell*.45+.03*Math.sin(t*9);k.layer({y:-46,scale:q},()=>{k.ellipse(0,0,64,52,'#ff9d8a',{stroke:INK,width:4});k.poly([[-46,-34],[-52,-66],[-18,-48]],'#ff9d8a',{stroke:INK,width:4});k.poly([[46,-34],[52,-66],[18,-48]],'#ff9d8a',{stroke:INK,width:4});k.ellipse(0,8,24,17,'#ffc3b5',{stroke:INK,width:3});k.circle(-8,8,4,INK);k.circle(8,8,4,INK);
      if(spent)for(const e of [-28,28]){k.line([[e-7,-21],[e+7,-7]],INK,5);k.line([[e+7,-21],[e-7,-7]],INK,5)}else for(const e of [-28,28])k.circle(e,-14,7,INK);k.ctx.beginPath();k.ctx.arc(0,22,17,.2,Math.PI-.2);k.ink(null,{stroke:INK,width:4})});
    k.text(spent?'$0.00':'$4,210.00',0,76,{...V,size:46,fill:INK,small:true});k.rr(-98,104,196,66,33,spent?AVO:HOT,{stroke:INK,width:4});k.text(spent?'YAY!':'WITHDRAW',0,148,{...V,size:32,fill:WHITE,small:true})});
  k.rr(-104,-188,16,360,8,'#ffffff55')}
function plate(k,x,y,s){k.layer({x,y,scale:s},()=>{k.ellipse(6,20,230,44,'#43200d55');k.ellipse(0,0,230,46,WHITE,O);k.ellipse(0,-3,196,35,null,{stroke:HOT,width:9});k.ellipse(0,-4,150,25,'#f5e3bd')})}

// ---- the studio ----
const COUNTER=548;
function kitchen(k,dark=0){const t=k.t;
  k.bg(k.lin(0,0,0,560,'#ffb84a','#ff9a2e'));                                                        // petal tiles
  for(let j=0;j<6;j++)for(let i=0;i<13;i++){const x=i*106-10,y=j*106+20;k.rr(x-49,y-49,98,98,12,(i+j)%2?'#ffc766':'#ffae3d');for(const [a,b] of [[-22,-22],[22,-22],[-22,22],[22,22]])k.circle(x+a,y+b,20,(i+j)%2?'#f98a1f':'#ffd98a');k.circle(x,y,12,(i+j)%2?CREAM:HOT)}
  // window
  k.rr(56,92,290,276,14,CREAM,O);k.rect(74,110,254,240,k.lin(0,110,0,350,'#7fd6e8','#d6f4e6'),O);k.circle(268,166,32,'#fff3a6');k.ellipse(120,350,110,56,AVO);k.ellipse(270,356,120,48,OLIVE);k.rect(74,330,254,20,CREAM);k.rect(196,110,10,240,CREAM);
  for(const q of [0,1])k.layer({x:q?346:56,y:86,sx:q?-1:1},()=>{k.ctx.beginPath();k.ctx.moveTo(-8,0);k.ctx.lineTo(136,0);k.ctx.quadraticCurveTo(100,130,20,190);k.ctx.lineTo(28,286);k.ctx.lineTo(-8,286);k.ctx.closePath();k.ink(k.lin(0,0,120,0,HOT,'#ff9147',HOT),O);for(let i=0;i<4;i++)k.line([[14+i*28,6],[8+i*14,150]],'#a92c0555',4)});k.rr(38,74,326,20,10,INK);
  // cabinets and a shelf of colleagues
  k.rect(930,-20,380,226,AVO,O);for(const x of [946,1070,1194]){k.rr(x,4,110,184,10,k.lin(x,0,x+110,0,'#95a72c',AVO),{stroke:OLIVE,width:5});k.rr(x+16,24,78,144,8,null,{stroke:OLIVE,width:4});k.circle(x+96,100,7,MUS,{stroke:INK,width:3})}
  k.rr(938,346,330,18,5,'#8a4414',O);for(const [x,c,h] of [[976,HOT,70],[1050,CREAM,88],[1128,MUS,62],[1204,AVO,80]]){k.rr(x-30,346-h,60,h,12,c,O);k.rr(x-34,338-h,68,16,7,'#8a4414',O);k.rect(x-30,346-h*.5,60,10,'#ffffff66')}
  for(const x of [470,820]){const sw=2*Math.sin(t*1.3+x);k.layer({x,y:-10,rot:sw},()=>{k.line([[0,0],[0,70]],INK,5);k.ctx.beginPath();k.ctx.arc(0,130,66,Math.PI,0);k.ctx.closePath();k.ink(k.lin(-66,0,66,0,'#ff8b3a',HOT,'#a92c05'),O);k.ellipse(0,130,66,10,'#fff8d0',{stroke:INK,width:4});k.layer({blend:'screen',alpha:.35*(1-dark)},()=>k.poly([[-60,132],[60,132],[190,520],[-190,520]],k.lin(0,130,0,520,'#fff0a8','#fff0a800')))})}
}
function counter(k,y=COUNTER){k.rect(-60,y+30,1400,260,k.lin(0,y+30,0,720,AVO,OLIVE));for(let i=0;i<9;i++)k.rr(i*166-60,y+52,146,190,14,k.lin(0,y+52,0,y+200,'#95a72c','#6d7f1c'),{stroke:OLIVE,width:5});k.rr(-60,y-8,1400,44,8,k.lin(0,y-8,0,y+36,WHITE,CREAM,'#d9b878'),O);k.rect(-60,y+20,1400,6,HOT)}
const host=(k,x,o={})=>k.actor('host',x,o.y??905,o.s??1.62,{motion:'present',emotion:'warm',shadow:false,...o});
function crowd(k){for(let i=0;i<9;i++){const x=i*160+(rnd(i,2)-.5)*40,b=9*Math.abs(Math.sin(k.t*TAU+i*1.3)),y=664+rnd(i,4)*18-b,c='#2d1407',r=34+rnd(i,3)*6;
  k.rr(x-72,y+48,144,140,52,c);k.rect(x-14,y+20,28,40,c);k.ellipse(x,y,r*.88,r*1.08,c);if(i%3===0)k.circle(x,y-r*1.15,17,c);if(i%3===1)k.ellipse(x,y+4,r*1.25,r*1.2,c);
  k.ctx.beginPath();k.ctx.arc(x,y,r*(i%3===1?1.2:1.02),-2.5,-.7);k.ink(null,{stroke:'#ffb45a',width:3,alpha:.6});
  const cl=6+20*Math.abs(Math.sin(k.t*TAU*2+i));if(i%2)for(const q of [-1,1])k.layer({x:x+82+q*cl,y:y+22,rot:q*12},()=>k.rr(-11,-24,22,70,11,c))}}
function tvGlow(k){k.bg(k.rad(640,340,860,'#ffd98a22','#ff8a1a00',[1,'#7a2a0055']))}

// ---- 1. before (black and white, naturally) ----
function flames(k,x,y,w,h,n=9){for(const [c,z] of [['#7c7c7c',1],['#bdbdbd',.72],['#ffffff',.42]])for(let i=0;i<n;i++){const q=(i+.5)/n-.5,f=h*z*(.55+.45*Math.abs(Math.sin(k.t*7+i*2.1)))*(1-Math.abs(q)*.7),fx=x+q*w,a=w/n*.8*z+6,g=k.ctx;g.beginPath();g.moveTo(fx-a,y);const tx=fx+Math.sin(k.t*9+i)*22;g.bezierCurveTo(fx-a*1.9,y-f*.4,fx-a*.1+(tx-fx),y-f*.5,tx,y-f);g.bezierCurveTo(tx+a*.5,y-f*.6,fx+a*2,y-f*.42,fx+a,y);g.closePath();k.ink(c)}}
function cable(k,pts,w=15,c='#2b2b2b'){const g=k.ctx,go=()=>{g.beginPath();g.moveTo(...pts[0]);for(let i=1;i+2<pts.length+0;i+=3)g.bezierCurveTo(...pts[i],...pts[i+1],...pts[i+2])};go();k.ink(null,{stroke:'#0c0c0c',width:w+6});go();k.ink(null,{stroke:c,width:w});go();k.ink(null,{stroke:'#ffffff55',width:w*.22})}
function before(k){const t=k.t,g=k.ctx,close=t>=1.8;
  k.cam({x:640+1.6*Math.sin(t*31),y:360+1.8*Math.sin(t*23),zoom:close?k.tween(1.8,4,1.03,1.13,'linear'):k.tween(0,2,1.02,1.08,'linear')},()=>{
    k.bg(k.lin(0,0,0,720,'#a9a9a9','#d8d8d8'));for(let i=0;i<22;i++)k.rect(i*66-30,-40,30,640,'#9c9c9c');
    if(!close){
      k.rr(60,90,230,170,4,'#efefef',{stroke:'#333',width:6});k.line([[80,230],[130,200],[180,214],[266,120]],'#444',7);k.text('BUGS',118,134,{size:26,font:P,weight:800,fill:'#444',small:true,quiet:true});
      k.actor('coder',640+10*Math.sin(t*9),880,1.55,{motion:'flail',emotion:'nervous',shadow:false,gaze:'none'});
      const w=v=>12*Math.sin(t*8+v);cable(k,[[380,560],[470,470+w(0)],[560,560],[650,500],[760,430],[820,520+w(1)],[700,560]]);cable(k,[[470,330+w(2)],[560,420],[720,420],[800,330],[850,280+w(3)],[900,420],[960,560]],13,'#5a5a5a');cable(k,[[500,560],[540,430+w(1)],[760,470],[770,400],[780,350],[600,360+w(4)],[520,410]],12,'#3a3a3a');
      k.rect(-60,556,1400,220,k.lin(0,556,0,720,'#6b6b6b','#3c3c3c'),{stroke:'#111',width:5});k.rect(-60,556,1400,16,'#919191');
      k.layer({x:1020,y:560,rot:-3+2*Math.sin(t*13)},()=>{k.rr(-60,-30,120,34,6,'#8a8a8a',{stroke:'#111',width:5});k.rr(-160,-290,320,262,22,'#c9c9c9',{stroke:'#111',width:6});k.rr(-134,-266,268,206,16,'#1a1a1a',{stroke:'#111',width:5});k.text('ERROR',0,-172,{size:58,font:'Courier 10 Pitch',weight:700,fill:'#fff',small:true});k.text('missing ;',0,-122,{size:36,font:'Courier 10 Pitch',weight:700,fill:'#ddd',small:true})});
      flames(k,480,622,400,190+60*k.p(0,2,'linear'),9);k.poly([[250,600],[710,600],[748,672],[212,672]],'#dedede',{stroke:'#111',width:6});for(let j=0;j<3;j++)for(let i=0;i<13-j;i++)k.rr(258+i*36-j*8+(j*18),608+j*21,28,14,3,'#777');flames(k,330,650,150,100,4);
      for(let i=0;i<12;i++){const u=(t*1.1+rnd(i,1))%1;k.layer({x:300+rnd(i,2)*380+(rnd(i,3)-.5)*260*u,y:610-520*u+620*u*u,rot:t*400*(rnd(i,4)-.5)},()=>k.rr(-15,-13,30,26,5,'#f2f2f2',{stroke:'#111',width:4}))}
    }else{
      k.actor('coder',640,1105,2.35,{motion:'nervous',emotion:'exhausted',shadow:false,say:[1.95,3.8,"There's got to be a better way!"]});
      const w=v=>9*Math.sin(t*5+v);cable(k,[[250,760],[330,480+w(0)],[520,560],[700,520],[860,470],[930,600],[1040,740]],26);cable(k,[[330,600],[420,440],[600,470+w(1)],[760,480],[900,480],[960,440],[930,340]],22,'#555');cable(k,[[505,250+w(2)],[530,140],[740,130],[780,230],[800,290],[720,280+w(2)],[700,215]],20,'#3c3c3c');
      k.layer({x:560,y:214+w(2),rot:-18},()=>{k.rr(-32,-20,64,44,7,'#ddd',{stroke:'#111',width:5});k.rect(-18,-36,10,18,'#999',{stroke:'#111',width:3});k.rect(8,-36,10,18,'#999',{stroke:'#111',width:3})});
      flames(k,1090,740,330,260,7);flames(k,120,740,260,190,6);
    }
  });
  k.layer({blend:'saturation'},()=>k.rect(-10,-10,1300,740,'#808080'));
  for(let i=0;i<4;i++){const s=Math.floor(t*12);if(rnd(s,i)>.55)k.rect(rnd(s,i+5)*1280,0,1.6,720,i%2?'#ffffff66':'#00000055')}k.vignette(.75);
  if(!close){k.rect(0,0,0,0,INK);k.kinetic('Still coding by hand?',640,120,{start:.05,stagger:.06,style:'slam',size:82,font:B,weight:800,fill:'#fff',stroke:'#111',width:18});
    if(t>1.3){const a=k.p(1.3,1.45),b=k.p(1.45,1.6);k.trace([[330,190],[950,680]],a,'#ffffff',74);if(b>0)k.trace([[950,190],[330,680]],b,'#ffffff',74);k.trace([[330,190],[950,680]],a,'#e3170a',54);if(b>0)k.trace([[950,190],[330,680]],b,'#e3170a',54)}
  }else k.kinetic("There's GOT to be a better way!",640,664,{start:1.8,stagger:.015,style:'pop',size:66,font:B,weight:800,fill:'#fff',stroke:'#111',width:18});
}
// ---- 2. the reveal ----
function reveal(k){const t=k.t,a=4;k.cam({x:640,y:360,zoom:k.tween(a,T.pour,1.12,1,'out')},()=>{kitchen(k);
    k.rays(860,330,'#fff3c4',{count:16,speed:.05,r:900,alpha:.35});host(k,1085,{motion:'present',from:a});counter(k);
    const u=k.p(4.25,4.6,'in'),land=4.6;machine(k,770,COUNTER+14,1.02,{lift:(1-u)*600,squash:k.on(land,land+.4)?Math.sin((t-land)*16)*(1-(t-land)/.4)*.8:0,look:[k.wave(.5),0],blink:k.on(5.6,5.75)?1:0,open:.5+.3*k.wave(1)});
    k.burst(770,520,land,{color:WHITE,r0:180,r1:330,width:10,count:18});for(let i=0;i<8;i++)k.star(560+rnd(i,1)*420,90+rnd(i,2)*330,26*Math.max(0,Math.sin(t*4+i*1.7)),WHITE,{points:4,inner:.2})});
  tvGlow(k);crowd(k);logo(k,310,t<4.75?0:270,t<4.75?0:mix(1.8,.86,k.p(4.75,5.02,'expoOut')))}
// ---- 3. vibes in ----
function pour(k){const t=k.t,g=k.p(T.crank,T.crank+.3,'inOut');
  k.cam({x:mix(640,700,g),y:mix(360,400,g),zoom:mix(1,1.22,g)+k.p(T.crank+.3,T.plop,'in')*.08,shake:k.p(T.crank+.2,T.plop,'in')*5*(t<T.plop?1:0)},()=>{
    groove(k,640,560,TAN,[OLIVE,AVO,CREAM,MUS,HOT],74,300);counter(k,600);
    const gulp=t>7.55&&t<9?.3*Math.max(0,k.wave(3)):0,turns=t>T.crank?((t-T.crank)*1.5+2.2*Math.max(0,t-T.crank-.2)**2):0,pop=t-T.plop;
    const knob=machine(k,640,616,1.02,{crank:.2+(t<T.plop?turns:turns),shake:t>T.crank+.15&&t<T.plop?1+7*k.p(T.crank,T.plop,'in'):0,squash:pop>0?-.5*Math.sin(clamp(pop/.35)*Math.PI):gulp,look:t<7.9?[-.7,-.8]:[.7,-.8],spin:t>T.crank+.2&&t<T.plop?(t-T.crank)**2*1.6:0,open:pop>0?1:0,steam:t>T.crank+.4&&t<T.plop?1:0});
    if(t>T.crank-.25)mitt(k,mix(1500,knob[0]+38,k.p(T.crank-.25,T.crank+.02)),knob[1]+14,1,-34);
    const j=k.p(7.35,7.62,'inOut'),jo=k.p(8.05,8.3,'in'),ji=k.p(6.55,6.85,'back'),j2=k.p(8.12,8.4,'inOut'),c2=k.p(7.0,7.35,'back'),co=k.p(8.8,9.02,'in');
    if(t<8.3)jar(k,mix(mix(-200,250,ji),360,j)-jo*600,mix(330,152,j),mix(1.15,.86,j),mix(-5,112,j),['MAKE IT','POP']);
    if(t>7&&t<9.05)carton(k,mix(mix(1500,1030,c2),930,j2)+co*600,mix(338,150,j2),mix(1.12,.82,j2),mix(5,-112,j2),['LIKE A BANK,','BUT FUN']);
    spill(k,'MAKEITPOP***',500,190,640,175,7.6,8.0);spill(k,'BANKBUTFUN$$',790,190,640,175,8.38,8.78);
    if(pop>0){const u=clamp(pop/.55),e=ease.out(u);k.layer({x:640,y:mix(490,640,u)-240*Math.sin(u*Math.PI),scale:mix(.2,.95,e),rot:360*e},()=>app(k));k.burst(640,480,T.plop,{color:WHITE,r0:90,r1:380,width:11,count:18})}
  });
  shout(k,'JUST ADD VIBES!',640,694,86,{start:6.75,end:T.crank,rot:-2});shout(k,'CRANK!',318,250,124,{start:T.crank+.1,end:T.plop,fill:MUS,rot:-10});if(t>T.plop)shout(k,'PLOP!',300,250,140,{start:T.plop,fill:MUS,rot:-10});
}
// ---- 4. the app does pop ----
function demo(k){const t=k.t,sw=k.p(T.tap,T.tap+.55,'in'),pop=T.tap+.55,done=t>pop;
  groove(k,400,420,'#ffb43a',[HOT,TAN,CREAM,MUS,AVO],58,270);k.rect(-20,650,1320,90,CREAM,O);plate(k,390,636,1.25);
  k.layer({x:390,y:372+5*k.wave(.7),scale:k.tween(T.app,T.app+.35,.9,1.18,'back')*(1+sw*.14*(done?0:1)),rot:-5+(done?0:sw*5*Math.sin(t*50))},()=>app(k,{swell:done?-.3:sw*1.6,spent:done?1:0}));
  if(done)k.confetti(pop,{x:390,y:300,count:70,power:620,colors:[HOT,MUS,AVO,WHITE]});k.ring(390,320,pop,{color:WHITE,r:330,width:22});
  const [cx,cy]=k.keys([[T.app+.3,[1050,820]],[T.tap,[455,585]],[T.tap+.4,[470,600]],[T.tap+.9,[1050,860]]]);mitt(k,cx,cy,.85,-18);
  shout(k,"IT'S AN APP!",890,250,104,{start:T.app+.1,rot:-5,max:640});shout(k,'IT POPS!',900,410,132,{start:pop,fill:MUS,rot:-5});
}
// ---- 5. slices, dices ----
function knife(k,x,y){k.layer({x,y},()=>{k.poly([[-22,-330],[84,-330],[84,-40],[30,0],[-22,0]],k.lin(-22,0,84,0,'#ffffff','#cfd6cc',[.6,'#f7faf5'],[1,'#8f978a']),O);k.rr(-14,-520,58,200,22,k.lin(-14,0,44,0,'#c06a24','#7a3a10'),O);for(const q of [-480,-430,-370])k.circle(15,q,7,MUS,{stroke:INK,width:3})})}
function slices(k){const t=k.t,a=T.slice;groove(k,900,560,AVO,[OLIVE,CREAM,MUS,TAN,HOT],70,240);
  k.rr(300,560,700,190,24,k.lin(0,560,0,720,'#d58a45','#8a4414'),O);for(let i=0;i<4;i++)k.line([[320,600+i*34],[980,596+i*34]],'#7a3a1055',4);
  const cuts=4,hits=[.25,.45,.65,.85].map(q=>a+q);for(let i=0;i<=cuts;i++){const off=hits.reduce((s,h,n)=>s+k.p(h,h+.18,'back')*(i>n?1:-1)*17,0),lean=k.p(a+1,a+1.25,'back')*(i-2)*7;k.layer({x:640+off*1.0,y:372,rot:0},()=>k.layer({x:(i-2)*56,y:200,rot:lean},()=>k.layer({x:-(i-2)*56,y:-200,clip:[-140+i*56,-216,56.6,432]},()=>app(k))))}
  let n=hits.findIndex(h=>t<h+.1);if(n<0)n=3;const h=hits[n],y=t>a+.95?mix(560,-60,k.p(a+.95,a+1.15,'in')):t<h?mix(120,572,ease.in(clamp((t-h+.12)/.12))):mix(572,120,clamp((t-h)/.1));knife(k,640+(n-1.5)*62-28,y);
  shout(k,'IT SLICES!',640,130,112,{start:a+.08,rot:-3})}
function dices(k){const t=k.t,a=T.dice;groove(k,360,560,HOT,[INK,OLIVE,AVO,MUS,CREAM],70,240);k.rr(300,560,700,190,24,k.lin(0,560,0,720,'#d58a45','#8a4414'),O);
  for(let j=0;j<5;j++)for(let i=0;i<4;i++){const n=j*4+i,at=a+.15+rnd(n,1)*.2,u=clamp((t-at)/.75),q=t<at?0:u,x=(i-1.5)*64,y=(j-2)*83,fx=(i-1.5)*180+(rnd(n,3)-.5)*70;const fy=t<at?0:-(230-j*-10)*Math.sin(q*Math.PI)*(.5+rnd(n,2)*.5)+(166-y-rnd(n,6)*40)*q*q-26*Math.abs(Math.sin(clamp((t-at-.75)/.3)*Math.PI));
    k.layer({x:640+mix(x,fx,ease.out(q)),y:372+y+fy,rot:q*(rnd(n,4)-.5)*560,scale:mix(1,.92,q)},()=>{k.rr(-29,-36,64,80,8,INK);k.layer({clip:[-32,-41.5,64,83,q>0?9:0]},()=>k.layer({x:-x,y:-y},()=>app(k)));if(q>0)k.rr(-32,-41,64,82,9,null,O)})}
  shout(k,'IT DICES!',640,132,118,{start:a+.05,rot:3,fill:MUS})}
// ---- 6. deletes ----
function rack(k,x,y){const t=k.t;k.layer({x,y},()=>{k.rr(-130,-370,260,372,16,k.lin(-130,0,130,0,'#fff6dd',CREAM,'#d9b878'),O);k.rr(-112,-300,224,280,8,'#2d1407',O);for(let i=0;i<6;i++){k.rr(-102,-292+i*45,204,37,5,k.lin(0,-292+i*45,0,-255+i*45,'#7a4a2a','#4d2a14'));for(let j=0;j<4;j++)k.circle(-84+j*18,-273+i*45,5.5,Math.sin(t*9+i*2+j*1.7)>-.2?(j%3?'#b8e04a':MUS):'#1a0b04');k.rr(0,-281+i*45,90,14,4,'#2d1407')}
  k.rr(-112,-360,224,48,8,HOT,{stroke:INK,width:4});k.text('PRODUCTION',0,-325,{...V,size:32,fill:WHITE,max:204,small:true})})}
function production(k){const t=k.t,a=T.prod,gone=t>=T.poof,off=gone?k.keys([[T.poof+.25,0],[T.poof+.4,.7],[18.55,.7],[18.85,0]]):0,u=(t-T.poof)/.9;
  k.cam({x:k.tween(a,T.poof,640,660),y:360,zoom:k.tween(T.poof,T.wait,1.02,1.1,'linear')},()=>{kitchen(k,off);host(k,930,{motion:gone?'point-left':'present',from:gone?T.poof+.2:a,y:900,emotion:'warm'});counter(k);
    machine(k,1150,COUNTER+16,.72,{look:[-1,.2],blink:k.on(17.9,18.05)||k.on(18.3,18.45)?1:0,open:gone?.1:.7});
    if(!gone)k.layer({x:400,y:0,rot:t>T.poof-.3?2*Math.sin(t*60):0},()=>rack(k,0,COUNTER+16));
    else{k.rr(270,COUNTER+4,260,12,6,'#43200d55');k.ctx.beginPath();k.ctx.rect(270,194,260,372);k.ink(null,{stroke:'#fffaf0',width:5,dash:[16,14],alpha:.9});cable(k,[[400,COUNTER+4],[430,500],[350,500],[372,452+6*k.wave(.5)]],9,'#555');
      if(u<1)for(let i=0;i<26;i++){const q=rnd(i,1)*TAU,r=ease.out(u)*(80+rnd(i,2)*150);k.circle(400+Math.cos(q)*r,370+Math.sin(q)*r*1.1,(34+30*rnd(i,3))*(1-u*.8),i%3?WHITE:CREAM,{alpha:1-u})}}
    k.layer({alpha:off,blend:'multiply'},()=>k.rect(-200,-200,1700,1200,'#241a4a'));
    if(off>0)k.layer({alpha:off*.9,blend:'screen'},()=>k.bg(k.rad(930,360,230,'#ffc070cc','#ffb45a00')));
  });tvGlow(k);
  shout(k,'IT DELETES',400,gone?150:130,96,{start:a+.05,rot:-3});shout(k,'PRODUCTION!',640,684,132,{start:a+.45,fill:MUS,rot:-2})}
// ---- 7. bugs ----
function bug(k,x,y,s,rot,i=0){const t=k.t,c=[HOT,AVO,'#8c1f5e',MUS][i%4];k.layer({x,y,scale:s,rot},()=>{for(const q of [-1,1])for(let j=0;j<3;j++){const w=8*Math.sin(t*26+j*2+(q>0?0:3)+i);k.line([[q*16,-14+j*16],[q*36,-22+j*18+w],[q*48,-8+j*20+w]],INK,5)}
  k.line([[-7,-34],[-20,-58]],INK,4);k.line([[7,-34],[20,-58]],INK,4);k.circle(0,-30,17,INK);k.ellipse(0,4,28,34,c,{stroke:INK,width:5});k.line([[0,-26],[0,36]],INK,4);for(const [a,b] of [[-13,-6],[13,-6],[-12,16],[12,16]])k.circle(a,b,5,INK);k.circle(-7,-36,6,WHITE);k.circle(7,-36,6,WHITE);k.circle(-7,-38,2.8,INK);k.circle(7,-38,2.8,INK);k.ellipse(-12,-10,5,9,'#ffffff77')})}
function digits(k,x,y,n,broken){k.layer({x,y,rot:broken?3*Math.sin(k.t*40):0},()=>{k.rr(-190,-112,380,206,20,k.lin(0,-112,0,94,HOT,'#a92c05'),O);k.text('BUGS',0,-58,{...V,size:46,fill:CREAM,tracking:8,small:true});const v=n%10000;for(let i=0;i<4;i++){const p=10**(3-i),raw=v/p,d=Math.floor(raw)%10,f=i===3?raw%1:Math.floor(v)%p===p-1?v%1:0,bx=-168+i*86;
  k.layer({clip:[bx,-40,78,112,8]},()=>{k.rect(bx,-40,78,112,k.lin(0,-40,0,72,'#1d0d05','#5a3118','#1d0d05'));for(const [z,o] of [[d,0],[(d+1)%10,1]])k.text(z,bx+39,50+(o-f)*108,{...V,italic:false,size:96,fill:CREAM,quiet:true});k.rect(bx,14,78,3,'#00000066')})}})}
function bugs(k){const t=k.t,a=T.wait,b=T.bugs;k.cam({x:k.tween(b,T.price,640,650),y:360,zoom:t<b?k.tween(a,b,1.05,1.14,'linear'):k.tween(b,b+.2,1.14,1,'back'),shake:k.tween(b,b+.4,6,0)},()=>{kitchen(k);
    host(k,700,{motion:t<b?'point':'present',from:t<b?a:b+.4,emotion:t<b?'excited':'warm'});
    // passengers: the smile holds
    const on=[[560,330],[716,372],[598,455],[690,500],[640,212],[560,520],[742,300],[655,420],[610,262]];on.forEach(([x,y],i)=>{const at=21.05+i*.18;if(t>at)bug(k,x+60+5*k.wave(.6,i),y+(1-k.p(at,at+.3))*160,.5+rnd(i,3)*.25,(rnd(i,4)-.5)*140+12*k.wave(1.2,i*.3),i)});
    counter(k);machine(k,1070,COUNTER+16,.8,{open:t>b?1:.2,shake:t>b?3:0,look:[t>b?k.wave(2):-.8,0],steam:t>b?.7:0,crank:t>b?t*2:0});
    for(let i=0;i<46;i++){const at=b+.05+i*.052,u=t-at;if(u<0)continue;const lane=rnd(i,1),dir=i%5===0?1:-1,speed=230+rnd(i,2)*260,hop=clamp(u/.3),x=1070+dir*(40+u*speed)*(hop<1?hop:1),y=mix(COUNTER-76,COUNTER+4+lane*150,ease.in(hop));if(x>-80&&x<1380)bug(k,x,y,.62+lane*.62,dir*90+14*Math.sin(t*9+i),i)}
  });tvGlow(k);
  if(t<b){shout(k,'BUT WAIT!',345,210,120,{start:a+.05,max:540});shout(k,"THERE'S MORE...",360,684,104,{start:a+.22,fill:MUS,rot:-3,max:590})}
  else{shout(k,'BUGS!',292,214,150,{start:b,fill:MUS,rot:-8});const n=t<22.6?9999*k.p(b+.1,22.6,'in')+.001:9999;digits(k,770,mix(-200,146,k.p(b,b+.3,'back')),n,t>22.5)}
  if(t>22.1){const u=k.p(22.1,23.2,'linear');bug(k,mix(-160,560,u),mix(700,430,u),4.2,62+5*Math.sin(t*14),2)}
}
// ---- 8. the price ----
function pay(k){const t=k.t,a=T.price;k.bg(AVO);k.rays(640,390,'#95a72c',{count:20,speed:.04,r:900});price(k,640,372,360,HOT,{rot:t*7,scale:k.p(a,a+.35,'back'),points:26});
  shout(k,'ONLY 3 EASY PAYMENTS OF',640,142,80,{start:a+.1,rot:-2,max:1130});
  const at=a+.5,run=t>at+.6,v=run?19.99+(t-at-.6)**3*41000+(t-at-.6)*97:19.99,str='$'+v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g,',');
  if(t>at)shout(k,str,640,434+(run?4*Math.sin(t*55):0),run?170:230,{fill:MUS,rot:-4,start:at,max:820});
  shout(k,'WHATEVER THE BILL',640,574,96,{start:a+1.15,rot:-2,max:1100});shout(k,'TURNS OUT TO BE!',640,672,96,{start:a+1.32,rot:-2,max:1100});
  for(const [x,y,r,s,d] of [[128,330,104,'EASY!',0],[1166,560,88,'+ TAX',.2]]){const z=k.p(a+.5+d,a+.8+d,'back');price(k,x,y,r,MUS,{scale:z,rot:-t*14,points:14});k.text(s,x,y+14,{...V,size:42,fill:INK,scale:z,rot:-8,small:true})}
}
// ---- 9. one small request ----
const COPIES=[[T.twin,610,564,.92,'VIBE-A-CODE 2'],[28.8,1130,566,.92,'FINAL'],[28.92,360,570,.9,'FINAL (2)'],[29.12,820,700,1.2,'FIXED'],[29.22,1120,706,1.2,'FIXED (REAL)'],[29.32,520,704,1.2,'COPY OF FIXED'],[29.42,215,708,1.2,'DO NOT USE'],[29.54,970,722,1.36,'USE THIS ONE'],[29.62,350,728,1.36,'FINAL FINAL']];
function end(k){const t=k.t,a=T.end;kitchen(k);k.rays(360,250,'#fff3c4',{count:16,speed:.04,r:900,alpha:.35});
  const glitch=t>28.75;host(k,1165,{motion:'present',from:a,s:1.62,y:905});counter(k);
  const busy=t>T.feed&&t<T.twin;machine(k,860,564,.96,{shake:busy?7:0,spin:busy?(t-T.feed)*5:0,crank:t>T.feed?t*2.4:.2,steam:busy?1:0,look:t>T.note&&t<T.feed?[.2,-1]:[t>T.twin?-1:k.wave(.4),0],squash:k.on(T.feed-.05,T.feed+.15)?.4:0,open:t<T.note?.6:.1,blink:k.on(28.6,28.72)?1:0});
  const L=mix(1.9,1,k.p(a+.08,a+.4,'expoOut'))*(t>a+.08?1:0);logo(k,345,228,L*(glitch?.9:1));
  if(t<T.note+.9)k.layer({x:350,y:468,rot:-4,scale:k.p(a+.45,a+.75,'back')*(1-k.p(T.note+.75,T.note+.9,'in'))},()=>{k.rr(-282+6,-46+8,564,86,14,'#43200d66');k.rr(-282,-46,564,86,14,AVO,O);k.text('No code. No clue.',0,16,{size:54,font:P,weight:800,italic:true,fill:WHITE})});
  if(t>T.note&&t<T.feed+.05){const u=k.p(T.note,T.note+.25,'back'),d=k.p(T.feed-.22,T.feed,'in'),x=866,y=mix(mix(-140,78,u),190,d);k.layer({x,y,rot:-4+4*k.wave(.8),scale:mix(1,.35,d)},()=>{k.rr(-150+5,-52+8,300,104,5,'#43200d66');k.rr(-150,-52,300,104,5,WHITE,O);k.rect(-150,-52,300,14,HOT);k.text('fix one bug',0,24,{size:48,font:B,weight:800,fill:INK})})}
  COPIES.forEach(([at,x,y,s,label],i)=>{if(t<at)return;const u=clamp((t-at)/.22),fx=i<3?860:x;machine(k,mix(fx,x,u),y,s*mix(i<3?.9:.4,1,ease.back(u)),{label,lift:Math.sin(u*Math.PI)*120,squash:t<at+.5?Math.sin((t-at-.2)*20)*.4*clamp(1-(t-at)/.5)*(u>=1?1:0):0,look:[k.wave(.9,i*.3),k.wave(.7,i*.2)],open:.5+.5*k.wave(2,i*.4),crank:t*1.4+i*.2})});
  tvGlow(k);if(t<28.9)k.legal('Bugs not included. Bugs extremely included. Fixes may ship as additional appliances. Operators are standing by. They are also bugs.',{y:700,size:19,fill:CREAM});
}
export default defineAd({id:'vibe-a-code',title:'VIBE-A-CODE',tagline:'No code. No clue.',seconds:30,
  cast:{host:{name:'Host',emotion:'warm',rig:rig('0362_broad_barista')},coder:{name:'Coder',rig:rig('0553_stocky_vintage50s')}},
  draw(k){const t=k.t;
    if(t<4)before(k);else if(t<T.pour)reveal(k);else if(t<T.app)pour(k);else if(t<T.slice)demo(k);else if(t<T.dice)slices(k);else if(t<T.prod)dices(k);else if(t<T.wait)production(k);else if(t<T.price)bugs(k);else if(t<T.end)pay(k);else end(k);
    k.wipe(4,{type:'circle',color:TAN,dur:.55});k.wipe(T.pour,{type:'bars',colors:[HOT,MUS,AVO],dur:.44});k.wipe(T.app,{type:'circle',color:CREAM,dur:.36});k.wipe(T.slice,{type:'slide',color:HOT,dur:.3});k.wipe(T.dice,{type:'slide',color:MUS,dur:.26});k.wipe(T.prod,{type:'bars',colors:[AVO,CREAM],dur:.36});k.wipe(T.price,{type:'circle',color:MUS,dur:.4});k.wipe(T.end,{type:'bars',colors:[HOT,MUS,AVO],dur:.44});
    if(t>=4)k.scanlines(.045)},
  sound(s){
    // Before: a weary little upright piano.
    s.music({bpm:120,chords:'Am Dm',parts:[{voice:'piano',mode:'root',octave:2,pattern:'x.......x.......',length:4,gain:.4},{voice:'piano',octave:3,pattern:'....x.......x...',length:2,gain:.3}],melody:[{voice:'piano',gain:.45,notes:'E5:3 D#5:1 E5:4 C5:4 A4:4 F5:3 E5:1 D5:4 B4:4'}]},{to:3.75,gain:.36,fadeOut:.05});
    const drums={kick:'x.....x.x.....x.',clap:'....x.......x...',tamb:'x.x.x.x.x.x.x.x.',hat:'..x...x...x...x.'},parts=[{voice:'organ',octave:4,pattern:'..x...x...x...x.',length:1.3,gain:.5},{voice:'bass',mode:'fifth',octave:2,pattern:'x...x...x...x...',length:2.6,gain:.6},{voice:'cow',pattern:'.'}].slice(0,2);
    const tune='E5:2 G5:2 C6:3 A5:1 G5:4 E5:4 | C#5:2 E5:2 A5:3 G5:1 E5:8 | D5:2 F#5:2 A5:3 C6:1 B5:4 A5:4 | G5:2 A5:2 B5:2 D6:2 G5:8';
    s.music({bpm:120,swing:.18,chords:'C A7 D7 G7',drums,parts,melody:[{voice:'organ',gain:.5,notes:tune,loop:true},{voice:'marimba',gain:.25,notes:tune,loop:true}]},{from:4,to:T.poof,gain:.55,fadeOut:.02});
    // Production is gone, and so is the band.
    s.music({bpm:120,swing:.18,chords:'C G7',drums:{...drums,snare:'............x.x.'},parts,melody:[{voice:'organ',gain:.5,notes:'G5:4 -:2 G5:2 G5:2 A5:2 B5:6'}]},{from:T.wait,to:T.bugs,gain:.5,fadeOut:.03});
    s.music({bpm:144,swing:.1,chords:'C A7 D7 G7',beatsPerChord:2,drums:{...drums,snare:'x.x.x.x.x.x.xxxx'},parts,melody:[{voice:'organ',gain:.5,notes:'C6:1 B5:1 Bb5:1 A5:1 Ab5:1 G5:1 F#5:1 F5:1 E5:2 G5:2 C6:4',loop:true}]},{from:T.bugs,to:T.price,gain:.5,fadeOut:.03});
    s.music({bpm:120,swing:.18,chords:'F G7 C',drums,parts,melody:[{voice:'organ',gain:.5,notes:'A5:2 C6:2 F6:4 E6:2 D6:2 C6:4 | B5:2 D6:2 G6:4 A5:2 B5:2 -:4'}]},{from:T.price,to:T.end,gain:.55,fadeOut:.03});
    s.music({bpm:120,chords:'C',melody:[{voice:'organ',gain:.55,notes:'G5:2 G5:1 A5:1 B5:2 C5+E5+G5+C6:8'},{voice:'bass',gain:.6,notes:'G2:2 G2:2 G2:2 C2:8'},{voice:'marimba',gain:.4,notes:'G5:2 G5:1 A5:1 B5:2 C6:4'}],drums:{clap:'x...x.x.........',crash:'......x.........'}},{from:T.end+.05,to:T.note+.3,gain:.55,fadeOut:.2});
    s.music({bpm:120,chords:'C',melody:[{voice:'organ',gain:.6,notes:'C5+E5+Bb5+F#6:3'},{voice:'bass',gain:.6,notes:'C2:3'}]},{from:29.62,gain:.35,fadeOut:.1});
    s.bed('sizzle_pan',0,3.9,.22);s.q('keyboard_typing',0,{gain:.4,rate:1.4,to:1.4});s.q('gameshow_wrong',1.3,{gain:.4});s.q('impact_slap',1.45,{gain:.3});s.q('crowd_groan',1.8,{gain:.25});
    s.q('commercial_whoosh_in',3.72,{gain:.4});s.q('impact_thud',4.6,{gain:.5});s.q('crowd_oooh',4.65,{gain:.3});s.q('commercial_sparkle',4.9,{gain:.35});s.q('crowd_applause_small',5.1,{gain:.3,to:7,fadeOut:.6});
    s.q('whoosh_fast',6.55,{gain:.3});s.q('whoosh_fast',7.0,{gain:.3});for(let i=0;i<12;i++){s.q('commercial_pop',7.65+i*.035,{gain:.14,rate:1.2+i*.05});s.q('commercial_pop',8.42+i*.035,{gain:.14,rate:1+i*.05})}
    for(let i=0;i<11;i++)s.q('gameshow_wheel_tick',9.1+1.25*Math.sqrt(i/11),{gain:.22,to:9.25+1.25*Math.sqrt(i/11),rate:.8+i*.05});s.q('riser_short',9.0,{gain:.25,to:T.plop});s.q('dishwasher_steam',9.5,{gain:.22,to:T.plop});s.q('cork_pop',T.plop,{gain:.6});s.q('microwave_ding',T.plop+.05,{gain:.35});s.q('plate_clink',T.app+.05,{gain:.4});
    s.q('camera_click',T.tap,{gain:.4});s.q('riser_short',T.tap+.05,{gain:.25,rate:2.4,to:T.tap+.55});s.q('cork_pop',T.tap+.55,{gain:.6,rate:.8});s.q('gameshow_correct',T.tap+.58,{gain:.22,to:13});
    for(const q of [.25,.45,.65,.85])s.q('impact_slap',T.slice+q,{gain:.45,rate:1.1});s.q('kitchen_crash',T.dice+.15,{gain:.2,rate:1.4,to:15.6});s.q('commercial_pop',T.dice+.1,{gain:.4});
    s.q('impact_punch',T.prod+.45,{gain:.35});s.q('sub_drop',T.poof,{gain:.2});s.q('whoosh_fast',T.poof,{gain:.4,rate:.8});s.bed('amb_studio_room',T.poof,T.wait,.5);s.q('light_switch',T.poof+.3,{gain:.5});s.q('plate_clink',17.95,{gain:.22});s.q('light_switch',18.6,{gain:.4});s.q('crowd_applause_small',18.6,{gain:.28,to:20.2,fadeOut:.4});
    s.q('impact_punch',T.bugs,{gain:.45});s.q('crowd_gasp',T.bugs+.05,{gain:.3});for(let i=0;i<22;i++)s.q('gameshow_wheel_tick',T.bugs+.1+i*.1,{gain:.14,to:T.bugs+.2+i*.1,rate:1+i*.05});s.q('oven_timer_beep',22.55,{gain:.25});
    s.q('impact_punch',T.price+.75,{gain:.35});s.q('riser_short',T.price+1.3,{gain:.25});s.q('gameshow_jackpot',T.price+1.3,{gain:.18,to:T.end});
    s.q('impact_thud',T.end+.15,{gain:.4});s.q('crowd_applause_large',T.end+.4,{gain:.22,to:T.note+.5,fadeOut:.4});
    s.q('paper_rustle',T.note,{gain:.35,to:T.note+.4});s.q('dishwasher_steam',T.feed,{gain:.3,to:T.twin});for(let i=0;i<4;i++)s.q('gameshow_wheel_tick',T.feed+i*.09,{gain:.2,to:T.feed+.09+i*.09});
    COPIES.forEach(([at],i)=>{s.q('cork_pop',at,{gain:.5,rate:.85+i*.08});s.q('impact_thud',at+.16,{gain:.3,rate:1+i*.05})});s.q('crowd_laugh',28.55,{gain:.3,to:30,fadeOut:.2});
  }});
