import {defineAd,rig} from '../kit.mjs';
// Bedtime under a sky that is itself upholstered: a tufted lavender headboard with buttons for stars.
const P={font:'Poppins',weight:600},NIGHT='#3d3878',LAV='#8d86d0',BLUE='#bcd9f7',MOON='#ffe8a0',CREAM='#fffaf0',TAU=Math.PI*2;
const CUT={uptime:3,moon:5.5,down:7.6,end:11},ASK=12.35,TAP=13.45,AWAKE=13.6,PLANK=14.35;

// ---------- upholstery ----------
function sky(k,{dim=0,dx=0,dy=0,clear:q=[0,0,0,0]}={}){
  const c=k.ctx,W=172,H=132;k.bg(k.lin(0,0,0,720,'#4a4490','#7f78c6','#b3abe4'));
  const ox=((dx%W)+W)%W-W,oy=((dy%H)+H)%H-H;
  for(let j=-1;j<14;j++)for(let i=-1;i<10;i++){const x=ox+i*W+(j%2?W/2:0),y=oy+j*H/2,v=.5+.5*Math.sin(i*2.1+j*1.7);
    c.beginPath();c.moveTo(x,y-H/2);c.quadraticCurveTo(x+W*.2,y-H*.12,x+W/2,y);c.quadraticCurveTo(x+W*.2,y+H*.12,x,y+H/2);c.quadraticCurveTo(x-W*.2,y+H*.12,x-W/2,y);c.quadraticCurveTo(x-W*.2,y-H*.12,x,y-H/2);c.closePath();
    k.ink(k.rad(x-22,y-20,96,[0,`rgba(255,255,255,${.17+.05*v})`],[.6,'rgba(255,255,255,.02)'],[1,'rgba(36,28,96,.20)']))}
  for(let j=-1;j<14;j++)for(let i=-1;i<10;i++){const x=ox+i*W+(j%2?0:W/2),y=oy+j*H/2;if(x>q[0]&&x<q[0]+q[2]&&y>q[1]&&y<q[1]+q[3])continue;const tw=.6+.4*Math.sin(k.t*2+i*3+j*5),r=5;k.circle(x+1.5,y+3,r+3,'#2a236255');k.circle(x,y,r,k.rad(x-2,y-2,r*1.5,'#fffdf0',MOON,'#c9a65a'));if((i*7+j*3)%9===0)k.star(x,y,15*tw,'#fff6cf',{points:4,inner:.16,alpha:.8})}
  if(dim)k.bg(`rgba(30,24,78,${dim})`);
}
// A pillow with piping, centre at x,y
function pillow(k,x,y,w,h,rot,[a,b,d]=['#ffffff','#dfe6fb','#a9a6de']){const c=k.ctx;k.layer({x,y,rot},()=>{
  const q=()=>{c.beginPath();c.moveTo(-w/2,-h/2);c.bezierCurveTo(-w*.25,-h*.62,w*.25,-h*.62,w/2,-h/2);c.bezierCurveTo(w*.56,-h*.2,w*.56,h*.2,w/2,h/2);c.bezierCurveTo(w*.25,h*.62,-w*.25,h*.62,-w/2,h/2);c.bezierCurveTo(-w*.56,h*.2,-w*.56,-h*.2,-w/2,-h/2);c.closePath()};
  k.layer({y:h*.12},()=>{q();k.ink('#2a236240')});q();k.ink(k.rad(-w*.14,-h*.2,w*.72,[0,a],[.5,b],[1,d]),{stroke:'#fffdf6',width:3});
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([i,j])=>{k.line([[i*w*.45,j*h*.42],[i*w*.3,j*h*.24]],d,2.5,{alpha:.7});k.line([[i*w*.46,j*h*.34],[i*w*.36,j*h*.16]],d,2,{alpha:.5})});
})}
const cloudBank=(k,y,seed,cols,dx=0)=>{for(let i=0;i<12;i++){const x=((i*140+dx)%1680+1680)%1680-190,r=74+k.rnd(i,seed)*60;k.circle(x,y+k.rnd(i,seed+1)*26,r,k.rad(x-r*.3,y-r*.45,r*1.5,...cols))}};
// ---------- one cloud sheep, feet at x,y, looking right ----------
function sheep(k,x,y,s,{rot=0,run=0,blink=false}={}){k.layer({x,y,scale:s,rot},()=>{
  const g=Math.sin(run*TAU)*9;[[-26,g],[-12,-g],[16,g],[30,-g]].forEach(([q,d])=>k.line([[q,-26],[q+d,-2]],'#4b4386',7));
  const puff=[[-34,-46,22],[-14,-62,24],[12,-64,24],[34,-50,20],[22,-34,22],[-4,-32,24],[-28,-30,18],[-50,-50,10]];
  puff.forEach(([a,b,r])=>k.circle(a+2,b+4,r+1,'#a7a4de'));puff.forEach(([a,b,r])=>k.circle(a,b,r,k.rad(a-r*.3,b-r*.45,r*1.5,'#ffffff','#f2f5ff','#c3c6ef')));
  k.layer({x:50,y:-56,rot:8},()=>{k.ellipse(-11,-10,10,5,'#4b4386');k.ellipse(4,2,16,19,k.lin(0,-16,0,20,'#6a61ae','#463d80'));[[-6,-16,9],[4,-19,10],[13,-15,8]].forEach(([a,b,r])=>k.circle(a,b,r,'#fff'));if(blink)k.line([[5,0],[12,0]],'#fff',2);else{k.circle(9,-1,3.4,'#fff');k.circle(10,-1,1.8,'#241d55')}});
})}
function hop(k,at,s=.62,{x0=690,x1=1360,y=316,h=118,dur=2.1}={}){const u=(k.t-at)/dur;if(u<0||u>1)return;const x=k.mix(x0,x1,u),a=k.clamp((u-.27)/.36),j=Math.sin(a*Math.PI);sheep(k,x,y-j*h-(a<=0||a>=1?Math.abs(Math.sin(u*26))*6:0),s,{rot:a>0&&a<1?k.mix(-22,24,a):0,run:a>0&&a<1?.2:u*7})}
function fence(k,x,y,s){k.layer({x,y,scale:s},()=>{for(let r=0;r<2;r++)k.rr(-78,-74+r*32,156,13,6,k.lin(0,-74+r*32,0,-61+r*32,'#fffdf6','#cfcaf0'));for(let i=-1;i<2;i++){k.rr(i*54-9,-98,18,100,9,k.lin(i*54-9,0,i*54+9,0,'#ffffff','#bdb8e8'));k.rr(i*54-9,-98,18,100,9,null,{stroke:'#8d86d0',width:1.5})}})}

// ---------- the product. Two halves hinged in the middle at (0,0), 400 long each --------------------
const H=112,L=400;
function sleeper(k,{sink=0,mask=1,drop=0}={}){                                      // on his side, head to the left; hip on the hinge
  k.layer({x:292,y:-58+sink+drop,rot:-90},()=>{k.actor('m',0,0,1.56,{motion:'deadpan',emotion:'deadpan',shadow:false,feet:false,amplitude:0});
    if(mask>0)k.layer({scale:1.56,x:(1-mask)*-26},()=>{k.line([[-27,-361],[27,-361]],'#6c63b8',3);k.rr(-23,-370,46,18,8,k.lin(0,-370,0,-352,'#8d86d0','#5d54a8'),{stroke:'#4b4386',width:1.2});[-11,11].forEach(q=>k.arc(q,-364,6,115,245,{stroke:MOON,width:1.8}))});
  });
}
function half(k,d,ang,h,o){const c=k.ctx,puff=h/H,top=-h;k.layer({rot:-d*ang},()=>{
  const x0=d<0?-L:0,edge=d*L;
  // back edge of the pillow top
  k.rr(x0+(d<0?8:0),top-20*puff,L-8,40*puff+4,d<0?[18*puff,0,0,0]:[0,18*puff,0,0],k.lin(0,top-20,0,top+16,'#fffdf6','#d5d8f7'));
  if(d<0&&o.pillow!==0)pillow(k,-312,top-26*puff-6,190,88*k.mix(.55,1,puff),-4,['#fffef6','#ffeeb8','#d9b46a']);
  if(o.sleeper!==false)k.layer({clip:d<0?[-900,-900,745,900+(puff>.5?0:top+6)]:[232,-900,700,900+(puff>.5?0:top+6)]},()=>k.layer({y:top},()=>sleeper(k,o)));
  // duvet
  if(o.sleeper!==false)k.layer({y:top+(o.drop??0)},()=>{const by=(o.sink??0)*.55,e=d<0?-176:252,rise=-134+by+(o.breath??0);
    const lo=Math.min(40,h-6);const path=q=>{q.moveTo(0,lo);q.lineTo(0,rise);if(d<0){q.bezierCurveTo(-60,rise-6,-120,rise-26,e-6,rise-22);q.bezierCurveTo(e-26,rise+40,e-10,-10,e+8,lo)}else{q.bezierCurveTo(90,rise+4,170,rise+36,e,rise+48);q.bezierCurveTo(e+24,rise+90,e+16,-6,e+6,lo)}q.closePath()};
    c.beginPath();path(c);k.ink(k.lin(0,rise-26,0,30,[0,'#e8f4ff'],[.35,BLUE],[1,'#7f97d8']));
    k.layer({clip:path},()=>{for(let i=-6;i<8;i++){k.line([[i*62-90,rise-50],[i*62+90,50]],'#ffffff',2.4,{alpha:.65});k.line([[i*62+90,rise-50],[i*62-90,50]],'#ffffff',2.4,{alpha:.65});k.line([[i*62-87,rise-50],[i*62+93,50]],'#6f86c9',1.6,{alpha:.45});}
      for(let i=-5;i<6;i++)k.circle(i*62,-46+by,4,MOON);
      if(d<0)k.poly([[e-40,-200],[e+34,-200],[e+42,60],[e-20,60]],k.lin(e-20,0,e+42,0,'#ffffff','#e6ecff'))});
    c.beginPath();path(c);k.ink(null,{stroke:'#7d8fd2',width:1.5,alpha:.6});
  });
  // front face
  const r=Math.min(30,h*.42);k.rr(x0,top+2*puff,L,h,d<0?[r,0,0,r]:[0,r,r,0],k.lin(0,top,0,0,[0,'#ffffff'],[.4,'#eceeff'],[1,'#a29fdc']));
  if(puff>.35){k.layer({clip:[x0,top+2*puff,L,h,d<0?[r,0,0,r]:[0,r,r,0]]},()=>{
      for(let i=0;i<7;i++){const x=x0+i*62+(d<0?14:4),v=(o.wave??0)*Math.sin(k.t*7-(x+400)*.012)*7*puff;k.ellipse(x+28,top+h*.52+v,34,h*.36,k.rad(x+20,top+h*.36+v,44,'#ffffff','#e9ebff00'));k.circle(x+59,top+h*.52,3.5,'#8d86d0')}
      k.rect(x0,top+h*.16,L,2,'#8d86d0',{alpha:.45});k.rect(x0,top+h*.88,L,2,'#6f67b8',{alpha:.5})})}
  else k.rect(x0,-h+3,L,2,'#fff');
  k.rr(x0,top+2*puff-3,L,6,3,'#fffdf6');k.rr(x0,-5,L,7,3,d*1>0?'#8d86d0':'#8d86d0');
})}
// uptime reads on a small display sewn into the front
function mattress(k,x,y,s,{l=1,r=1,al=0,ar=0,led,ledBad=false,...o}={}){k.layer({x,y,scale:s},()=>{
  const hl=Math.max(12,H*l),hr=Math.max(12,H*r);if(al<3&&ar<3){half(k,1,ar,hr,o);half(k,-1,al,hl,o)}
  else{const b=(ar-al)/2;for(const d of [1,-1])k.layer({clip:q=>{q.rotate(-b*Math.PI/180);q.rect(d<0?-900:-.5,-900,900,1100);q.rotate(b*Math.PI/180)}},()=>half(k,d,d<0?al:ar,d<0?hl:hr,o))}
  if(led&&l>.6&&r>.6){k.rr(-74,-H*.78,148,62,16,'#2b2560',{stroke:'#fffdf6',width:4});k.text(led,0,-H*.78+42,{font:'Poppins',weight:600,size:31,fill:ledBad?'#ff9db0':MOON,quiet:true})}
})}
const breathe=k=>-5*Math.sin(k.t*2.4);
function zeds(k,x,y,a=1){for(let i=0;i<3;i++){const u=((k.t*.45+i/3)%1);k.text('z',x-u*70+Math.sin(u*7)*10,y-u*130,{...P,weight:700,size:26+u*30,fill:'#fff',alpha:a*Math.sin(u*Math.PI)*.9,rot:-14,quiet:true})}}
const head=(k,s,x,y,at,o={})=>k.kinetic(s,x,y,{...P,size:64,align:'left',start:at,stagger:.1,dur:.5,style:'rise',fill:CREAM,maxWidth:1200,shadow:[0,4,10,'#2a236288'],...o});

// 1 -----------------------------------------------------------------------------------------
function opening(k){
  const t=k.t,land=.62,fall=k.p(0,land,'in'),wob=t>land?Math.exp(-(t-land)*3.2)*Math.cos((t-land)*13):0;
  k.cam({zoom:1+t*.022,x:640,y:380+(1-k.p(0,1.2))*-10},()=>{
    sky(k,{dx:t*5,clear:[30,70,790,160]});
    const mx=1070,my=170;k.circle(mx,my,190,k.rad(mx,my,190,'#fff0b088','#fff0b000'));k.circle(mx,my,70,k.rad(mx-20,my-24,110,'#fffbe2',MOON,'#e9bf6a'));k.circle(mx-18,my+14,10,'#e9c67a',{alpha:.5});k.circle(mx+24,my-20,14,'#e9c67a',{alpha:.4});
    cloudBank(k,410,3,['#d8d6f8','#a9a5e2','#8079c4'],t*-9);fence(k,1010,338,.9);hop(k,-.75,.85,{y:342});hop(k,.75,.85,{y:342});hop(k,2.0,.85,{y:342});
    cloudBank(k,590,5,['#ffffff','#dcdcfa','#a39ee0'],t*14);
    for(let i=0;i<10;i++){const u=(t-land)/1.1;if(u>0&&u<1){const a=-Math.PI*(.08+.84*i/9);k.circle(560+Math.cos(a)*(400+u*170),540+Math.sin(a)*u*230,(1-u)*46,'#f4f3ff',{alpha:.9})}}
    mattress(k,560,606+wob*14,1.06,{l:1-.12*wob,r:1-.12*wob,drop:t<land?k.mix(-420,-30,fall):-30*Math.max(0,wob)*.6,sink:t<land?-10:k.p(land,land+1.1)*44,breath:breathe(k),wave:.4});
    cloudBank(k,712,8,['#ffffff','#f1f0ff','#b9b4ea'],t*28);
    if(t>1.4)zeds(k,250,420);
  });
  head(k,'The mattress that lives',74,130,.75,{size:58});head(k,'in the cloud.',74,200,1.25,{size:58});
}
// 2 -----------------------------------------------------------------------------------------
function uptime(k){
  const u=k.t-CUT.uptime;
  k.cam({zoom:1.02+u*.02},()=>{sky(k,{dx:300+u*8,dy:60,dim:.12,clear:[30,70,790,180]});cloudBank(k,730,11,['#ffffff','#e6e5fd','#aaa5e4'],-u*18);
    const drop=k.p(CUT.uptime+1.3,CUT.uptime+2.3,'inOut'),sag=1-.26*drop+.03*Math.sin(k.t*9)*drop,v=99.9-k.p(CUT.uptime+1.3,CUT.uptime+2.4,'inOut')*41.6;
    mattress(k,640,690,1.52,{l:sag,r:sag,sink:44+14*Math.sin(k.t*3)*(1-drop),breath:breathe(k),wave:1.6,led:v.toFixed(1)+'%',ledBad:drop>.3});
    // pressure contours follow him, attentively
    for(let i=0;i<3;i++){const q=(u*.55+i/3)%1,pts=[];for(let j=0;j<=40;j++){const x=170+j*24;pts.push([x,428-q*110-Math.sin(j/40*Math.PI)*(58-26*q)+Math.sin(j*.7+i)*3])}k.line(pts,MOON,4,{alpha:Math.sin(q*Math.PI)*.75*(1-drop),dash:[2,15]})}
  });
  head(k,'Adjusts to your body.',74,138,CUT.uptime+.12,{size:68});head(k,'And our uptime.',74,222,CUT.uptime+1.02,{size:68,fill:MOON,dur:.4});
}
// 3. The moon is a usage meter -----------------------------------------------------------------
function moon(k){
  const u=k.t-CUT.moon,mx=930,my=300,R=196,p=k.keys([[CUT.moon,0],[CUT.moon+.95,6/7]]),stall=k.t>7.15;
  k.cam({zoom:1+u*.015},()=>{
    sky(k,{dx:600,dy:u*12,dim:.18,clear:[30,160,560,300]});
    k.circle(mx,my,420,k.rad(mx,my,420,'#fff0b077','#fff0b000'));k.circle(mx+4,my+10,R,'#2a236255');k.circle(mx,my,R,'#5a529e');
    k.layer({clip:q=>q.arc(mx,my,R,0,TAU)},()=>{const y=my+R-p*2*R,c=k.ctx,w=q=>Math.sin(q*.03+k.t*3)*6;c.beginPath();c.moveTo(mx-R,my+R);for(let x=mx-R;x<=mx+R;x+=8)c.lineTo(x,y+w(x));c.lineTo(mx+R,my+R);c.closePath();k.ink(k.rad(mx-60,my-70,R*1.9,'#fffbe2',MOON,'#e2b055'));
      [[-70,40,26],[50,-20,34],[20,96,20],[-30,-50,16],[96,60,14]].forEach(([a,b,r])=>{if(my+b>y)k.circle(mx+a,my+b,r,'#dba94e',{alpha:.32})})});
    for(let i=0;i<7;i++){const on=p*7>=i+.95;k.arc(mx,my,R+30,i*360/7+3,(i+1)*360/7-3,{stroke:on?(i===5&&u>.9?'#ff9db0':MOON):'#ffffff44',width:15,cap:'butt'})}
    if(stall)k.arc(mx,my,R+54,k.t*300,k.t*300+80,{stroke:'#fff',width:8});
    k.text(Math.round(p*7)+'h',mx,my+44,{font:'Poppins',weight:700,size:128,fill:'#4b4386',quiet:true});
    cloudBank(k,694,5,['#ffffff','#dcdcfa','#a39ee0'],u*20);
    // sheep, loading
    for(let i=0;i<3;i++){const b=stall?0:Math.max(0,Math.sin(k.t*7-i*1.15));sheep(k,800+i*142,628-b*46,1.12,{blink:stall})}
  });
  head(k,'You have used',74,226,CUT.moon+.1,{size:54,stagger:.07});k.kinetic('6 of 7',70,360,{...P,weight:700,size:132,align:'left',start:CUT.moon+.35,style:'pop',stagger:.08,fill:MOON,tracking:-3,shadow:[0,5,12,'#2a236288']});head(k,'free hours.',74,434,CUT.moon+.7,{size:54,stagger:.07});
}
// 4 -----------------------------------------------------------------------------------------
function tag(k,x,y,c,ok,at){const s=k.p(at,at+.3,'back');if(s<=0)return;k.layer({x,y,scale:s},()=>{k.circle(0,0,15,c);ok?k.line([[-6,0],[-1,6],[7,-5]],'#fff',3.6):(k.rect(-2,-8,4,9,'#fff'),k.circle(0,6,2.4,'#fff'))})}
function down(k){
  const D=CUT.down,u=k.t-D,flat=k.p(D+.12,D+.24,'in');
  // plank, taco, then the left side recovers and is very pleased with itself
  const a=k.keys([[D+.8,0],[D+.98,60,'in'],[D+1.06,50],[D+1.14,55]]),fix=k.p(D+1.8,D+2.25,'back'),pf=Math.max(.1,1-flat)+.26*k.p(D+.8,D+.98),rattle=u>.24&&u<.6?Math.sin(u*90)*5*Math.exp(-(u-.24)*9):0;
  k.cam({shake:u>.12&&u<.42?5:u>.95&&u<1.2?5:0,zoom:1.01},()=>{
    sky(k,{dx:900,dim:.46});cloudBank(k,700,11,['#c9c6ee','#9791d4','#6e66b4'],0);
    k.ellipse(372,600,350,18,'#1f184f55');
    mattress(k,372,592+rattle,.86,{l:Math.max(pf,fix),r:pf+.02*Math.sin(k.t*30)*(u>2?1:0),al:a*(1-fix),ar:a+(fix>0?18*fix+2*Math.sin(k.t*11):0),sink:36*(1-flat)+36*fix,drop:u<.12?0:u<.5?-46*Math.sin(k.clamp((u-.14)/.34)*Math.PI):0,breath:0,mask:1});
  });
  k.burst(372,470,D+.98,{color:MOON,count:10,r0:180,r1:320,width:9});
  // the status page
  const q=k.p(D+.3,D+.75,'back');k.layer({x:940,y:366+(1-q)*520,rot:(1-q)*6},()=>{
    k.rr(-272,-212,560,440,30,'#1f184f55');k.rr(-280,-226,560,440,30,'#fbfaff');k.rr(-280,-226,560,96,[30,30,0,0],'#ff9db0');
    k.text('Your bed is down',-246,-166,{...P,weight:700,size:36,align:'left',fill:'#4a1f3c'});tag(k,236,-178,'#d9446a',false,D+.5);
    [['Lying down','Degraded performance','#e59a2f',false,.9],['Left side','Operational','#3fae7c',true,1.7]].forEach(([n,s,c,ok,at],i)=>{const y=-68+i*92,p=k.p(D+at,D+at+.35);k.layer({alpha:p,x:(1-p)*50},()=>{k.text(n,-246,y,{...P,size:30,align:'left',fill:'#37306f'});k.text(s,-246,y+33,{...P,weight:500,size:23,align:'left',fill:c});
      for(let j=0;j<16;j++)k.rr(66+j*8.6,y-20,5.6,38,2.5,ok?'#8fd9b6':j>10?'#f2a2b2':'#f4cf8e');tag(k,236,y,c,ok,D+at+.1);k.rect(-246,y+50,492,1.6,'#d9d5f2')})});
    const b=k.p(D+2.05,D+2.4,'back');if(b>0)k.layer({x:0,y:162,scale:b},()=>{k.rr(-246,-36,492,70,35,'#4b4386');k.text('Please sleep again later.',0,11,{...P,size:32,fill:MOON,max:450})});
  });
}
// 5 -----------------------------------------------------------------------------------------
function puffType(k,s,x,y,size,at){const S={font:'Poppins',weight:800,size,quiet:true};let q=x-(k.measure(s,S)+(s.length-1)*6)/2;[...s].forEach((ch,i)=>{const w=k.measure(ch,S),p=k.p(at+i*.06,at+.5+i*.06,'elastic');if(ch!==' '&&k.t>at+i*.06)k.layer({x:q+w/2,y:y-size*.36+Math.sin(k.t*2+i*.8)*4,scale:p},()=>{const b=size*.36;
    k.text(ch,0,b+9,{...S,fill:'#6a61b4',stroke:'#6a61b4',width:26});k.text(ch,0,b,{...S,fill:'#fff',stroke:'#e4e6ff',width:24});k.text(ch,0,b,{...S,fill:'#fff',stroke:'#ffffff',width:14});k.text(ch,0,b,{...S,fill:k.lin(0,b-size*.75,0,b,'#a9c9f7','#7a72cc')});
    k.ctx.save();k.ctx.setLineDash([7,6]);k.text(ch,0,b,{...S,fill:null,stroke:'#fffdf2',width:2.2});k.ctx.restore()});q+=w+6})}
function endCard(k){
  const u=k.t-CUT.end,E=CUT.end,flat=k.p(PLANK,PLANK+.1,'in'),puff=u<.7?k.p(E,E+.6,'back'):1-.9*flat,rat=k.t>PLANK+.1?Math.sin((k.t-PLANK)*90)*5*Math.exp(-(k.t-PLANK)*8):0,ask=k.p(ASK,ASK+.35,'back'),lift=k.p(TAP+.1,TAP+.3,'back');
  k.cam({zoom:1+u*.006,shake:k.t>PLANK+.08&&k.t<PLANK+.3?4:0},()=>{
    sky(k,{dx:40+u*5,dim:.3*k.p(AWAKE,AWAKE+.2),clear:[430,245,420,70]});cloudBank(k,556,3,['#d8d6f8','#a9a5e2','#8079c4'],u*-9);
    fence(k,1086,492,.72);if(k.t<ASK+1.2){hop(k,E+.15,.68,{x0:820,x1:1370,y:494,h:92,dur:1.9})}
    cloudBank(k,690,5,['#ffffff','#dcdcfa','#a39ee0'],u*10);
    mattress(k,396,676+rat,.8,{l:puff,r:puff,sink:44*(1-flat),drop:k.t>PLANK&&k.t<PLANK+.4?-40*Math.sin((k.t-PLANK)/.4*Math.PI):0,breath:k.t<TAP?breathe(k):0,mask:1-lift});
    if(k.t<TAP)zeds(k,158,520,1);
    cloudBank(k,772,8,['#ffffff','#f1f0ff','#b9b4ea'],u*18);
  });
  puffType(k,'CLOUD TEN',640,212,168,E+.1);k.text('CLOUD TEN',640,212,{size:150,alpha:0});
  k.kinetic('Sleep as a service.',640,296,{...P,size:38,start:E+.75,style:'rise',fill:CREAM,shadow:[0,3,8,'#2a236288']});
  // the prompt
  if(ask>0){const awake=k.t>=AWAKE,sw=awake?k.p(AWAKE,AWAKE+.3,'back'):1;k.layer({x:944,y:484,scale:ask},()=>k.layer({sx:awake?k.mix(.9,1,sw):1,sy:awake?k.mix(.8,1,sw):1},()=>{
    k.rr(-272,-100,560,216,34,'#1f184f55');k.rr(-280,-112,560,216,34,awake?'#ffe1e6':'#fbfaff');
    if(!awake){k.text('Are you still sleeping?',0,-34,{...P,size:39,fill:'#37306f'});k.button(0,42,190,72,'Yes',{fill:'#6f67c8',size:32,radius:36,font:'Poppins',press:TAP})}
    else{k.text('You appear to be awake.',0,0,{...P,size:38,fill:'#8c2348'});k.text('Sleep session ended.',0,52,{...P,weight:500,size:25,fill:'#8c5470'})}}));}
  // an arm rises from the duvet to answer
  const arm=k.keys([[ASK+.35,0],[TAP-.12,.93],[TAP,1],[TAP+.12,.97],[AWAKE+.35,0]]);
  if(arm>.01){const sx=282,sy=552,ex=k.mix(330,868,arm),ey=k.mix(566,536,arm),mx=(sx+ex)/2,my=Math.min(sy,ey)+30*arm;const c=k.ctx,path=()=>{c.beginPath();c.moveTo(sx,sy);c.quadraticCurveTo(mx,my+40,ex-52,ey+16)};
    path();k.ink(null,{stroke:'#8b6a86',width:53,cap:'round'});path();k.ink(null,{stroke:'#f2cfc9',width:48,cap:'round'});path();k.ink(null,{stroke:'#8fa3cc',width:48,cap:'butt',dash:[4,20],alpha:.7});path();k.ink(null,{stroke:'#d9848c',width:5,cap:'butt'});
    k.layer({x:ex-46,y:ey+15,rot:-9},()=>{k.rr(-14,-30,17,60,6,'#fbe9e4',{stroke:'#8b6a86',width:2});k.line([[8,-10],[52,-13]],'#8a5230',19);k.rr(0,-21,38,42,15,'#d99a68',{stroke:'#8a5230',width:2.5});k.line([[14,-10],[52,-13]],'#d99a68',14);for(let i=0;i<3;i++)k.line([[24,-1+i*8],[36,-1+i*8]],'#8a5230',2.4)});}
  if(u>1)k.legal('Requires bed frame, wifi and a pillow (sold hourly). Dreams are used to improve our mattresses. Snoring counts as two users.',{y:706,fill:'#3d3878'});
}
// pillows close over the cut and part again
function pillows(k,at){const u=(k.t-at)/.34;if(Math.abs(u)>=1)return;const q=k.ease.inOut(1-Math.abs(u)),off=(1-q)*900;
  for(let r=0;r<3;r++){pillow(k,250-off,130+r*235,860,300,-3+r*3,['#ffffff','#dfe6fb','#a9a6de']);pillow(k,1030+off,130+r*235,860,300,3-r*2,['#f3f9ff',BLUE,'#8a9bdc'])}}

export default defineAd({
  id:'cloud-ten',title:'CLOUD TEN',tagline:'Sleep as a service.',seconds:15,
  cast:{m:{name:'Sleeper',rig:rig('0404_stocky_loungewear')}},
  draw(k){
    if(k.t<CUT.uptime)opening(k);else if(k.t<CUT.moon)uptime(k);else if(k.t<CUT.down)moon(k);else if(k.t<CUT.end)down(k);else endCard(k);
    pillows(k,CUT.uptime);pillows(k,CUT.moon);pillows(k,CUT.end);
  },
  sound(s){
    const tune={bpm:90,chords:'C Am F G',beatsPerChord:3,parts:[{voice:'pad',pattern:'x...........',octave:3,length:12,gain:.5},{voice:'pluck',mode:'arp',octave:4,pattern:'x.x.x.x.x.x.',length:2,gain:.2,pan:-.2},{voice:'sub',mode:'root',octave:2,pattern:'x...........',length:8,gain:.25}]};
    s.music({...tune,melody:[{voice:'bell',gain:.42,notes:'E5:4 G5:2 E5:2 D5:4 C5:6 E5:2 A5:4 G5:4 F5:2 A5:2 G5:4 D5:6 E5:2 F5:4'}]},{to:7.15,gain:.6,fadeIn:.05,fadeOut:.01});
    // the lullaby buffers
    [7.15,7.27,7.39,7.51].forEach((t,i)=>s.music({bpm:90,melody:[{voice:'bell',notes:'D5:1',gain:.5},{voice:'pad',notes:'G3+B3+D4:1',gain:.5}]},{from:t,to:t+.075,gain:.42-i*.05,fadeOut:.005}));
    s.q('impact_thud',.62,{gain:.35,rate:.7});s.q('fabric_rustle',.66,{gain:.35});s.q('whoosh_slow',0,{gain:.2,rate:1.4,to:.6});s.bed('wind_breeze',0,7.15,.08);
    [.05,1.55,2.8].forEach(t=>s.q('commercial_pop',t,{gain:.14,rate:1.3,pan:.5}));
    s.q('fabric_rustle',2.75,{gain:.3});s.q('commercial_whoosh_out',4.55,{gain:.22,rate:.6});s.q('fabric_rustle',5.25,{gain:.3});s.q('gameshow_wheel_tick',5.6,{gain:.16,to:6.45});s.q('microwave_ding',6.45,{gain:.18,to:7.1});
    const D=CUT.down;s.bed('station_offair_hum',D,CUT.end-.15,.09);s.q('light_switch',D,{gain:.4});s.q('impact_metal_clang',D+.2,{gain:.4,rate:.8});s.q('book_drop',D+.48,{gain:.3});s.q('impact_slap',D+.97,{gain:.45,rate:.7});s.q('fabric_rustle',D+1,{gain:.4});
    s.q('whoosh_fast',D+.35,{gain:.25,pan:.4});s.q('gameshow_wrong',D+.95,{gain:.13,rate:.8});s.q('commercial_whoosh_in',D+1.9,{gain:.25,pan:-.4,rate:1.3});s.q('gameshow_correct',D+2,{gain:.22,to:D+3});
    s.q('fabric_rustle',CUT.end-.2,{gain:.3});
    s.music({bpm:90,chords:'F G C C',beatsPerChord:1.5,parts:tune.parts.map(p=>({...p,pattern:p.pattern.slice(0,6),length:Math.min(6,p.length)})),melody:[{voice:'bell',gain:.45,notes:'A5:2 G5:2 B4:2 C5+E5+G5:14'}]},{from:CUT.end,to:ASK+.05,gain:.58,fadeOut:.05});
    s.q('commercial_sparkle',CUT.end+.75,{gain:.2});
    s.q('oven_timer_beep',ASK+.05,{gain:.25,rate:.8});s.bed('amb_studio_room',ASK,15,.12);s.q('fabric_rustle',ASK+.4,{gain:.35});s.q('light_switch',TAP,{gain:.4});s.q('gameshow_wrong',AWAKE+.05,{gain:.22,to:AWAKE+.6});
    s.q('impact_metal_clang',PLANK+.09,{gain:.42,rate:.8});
  }
});
