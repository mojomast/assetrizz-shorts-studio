import {defineAd,rig} from '../kit.mjs';

const DY=900,DS=1.72;
const PAPER='#f6f3ec',INK='#14130f',HOT='#ff4b14',MID='#8d887b',SOFT='#e4dfd3',CARD='#ffffff';
const DISP='Archivo Black',UI='Inter';
// Dashboard world: each claim is a station, the camera flies between them.
const S0=[0,0],S1=[1500,0],S2=[2150,900],S3=[3650,900];
const T={sleep:2.6,prompt:6.6,up:10.2,blind:13.5,down:17.6,cut:19.45,scale:21.4,steve:23.3,end:25.5};

const check=(k,x,y,u,color)=>{k.circle(x,y,17*Math.max(.001,u),color);if(u>.4)k.trace([[x-8,y],[x-2,y+6],[x+8,y-6]],(u-.4)/.6,'#fff',4)};
function pill(k,label,x,y,tx,ty,at,{size=25,align=1}={}){          // UI callout pinned to something real
  const u=k.p(at,at+.35,'back');if(k.t<at)return;
  const w=k.measure(label,{size,font:UI,weight:700})+44,h=size*1.95;
  k.trace([[tx,ty],[x,ty+(y-ty)*.35],[x,y]],k.p(at,at+.3),HOT,4);
  k.circle(tx,ty,8*u,HOT);k.circle(tx,ty,(14+4*k.wave(1.1))*u,null,{stroke:HOT,width:3});
  k.layer({x,y,scale:u,shadow:[0,6,14,'#00000055']},()=>k.rr(-w/2,-h/2,w,h,h/2,PAPER));
  k.layer({x,y,scale:u},()=>k.text(label,0,size*.36,{size,font:UI,weight:700,fill:INK}));
}

function dots(k,cx,cy){
  const g=60,x0=Math.floor((cx-900)/g)*g,y0=Math.floor((cy-560)/g)*g;
  for(let x=x0;x<cx+900;x+=g)for(let y=y0;y<cy+560;y+=g)k.rect(x-1.5,y-1.5,3,3,'#cfc8b8');
}

function intro(k){
  const st={size:372,font:DISP,weight:400,tracking:-14},w=k.measure('DAVE',st),x=70;
  k.text('Meet',x+8,150,{size:58,font:UI,weight:600,fill:INK,align:'left',alpha:k.p(.25,.5)});
  // The full stop arrives first and knocks the letters up into place.
  let cx=x;[...'DAVE'].forEach((c,i)=>{const cw=k.measure(c,st),at=.32+i*.09;if(k.t>at)k.layer({x:cx+cw/2,y:455,sy:k.p(at,at+.5,'elastic')},()=>k.text(c,0,0,{...st,fill:INK,tracking:0,quiet:true}));cx+=cw-14});
  const y=k.keys([[0,-60],[.3,417,'in'],[.52,300,'out'],[.74,417,'in'],[.84,390,'out'],[.94,417,'in']]),x2=k.keys([[0,300],[.3,300],[.74,x+w+56,'linear']]);
  const sq=Math.max(0,1-Math.abs(k.t-.3)/.07)+Math.max(0,1-Math.abs(k.t-.74)/.07);
  k.layer({x:x2,y:y+38,sx:1+.3*sq,sy:1-.35*sq},()=>k.circle(0,-38,40,HOT));
  k.kinetic('Fully autonomous.',x+8,585,{start:1.05,stagger:.12,style:'rise',size:78,font:UI,weight:700,tracking:-3,fill:INK,align:'left'});
  const on=k.p(1.75,2,'back');
  k.layer({x:975,y:558,scale:k.p(1.2,1.6,'back')},()=>k.toggle(0,0,on,{w:150,h:82,off:'#cfc8b8',color:HOT}));
  k.ring(1009,558,1.95,{color:HOT,r:110,width:8});
}

function sleep(k){
  const a=T.sleep+.45;
  k.kinetic('Works while you sleep.',70,250,{start:a,stagger:.13,style:'rise',size:124,leading:1,maxWidth:600,font:UI,weight:800,tracking:-6,fill:INK,align:'left'});
  k.layer({x:960,y:350+k.tween(a,a+.6,90,0,'expoOut'),alpha:k.p(a,a+.2)},()=>{
    k.layer({shadow:[0,18,40,'#14130f2e']},()=>k.rr(-270,-270,540,520,26,CARD));
    k.layer({clip:[-270,-270,540,520,26]},()=>{
      k.rect(-270,-270,540,214,INK);
      // sun goes down, clock rolls to three in the morning
      const u=k.p(a+.2,a+1.6,'inOut'),mins=Math.round(k.mix(18*60,27*60+7,u)),hh=String(Math.floor(mins/60)%24).padStart(2,'0'),mm=String(mins%60).padStart(2,'0');
      k.arc(150,-76,96,-90,90,{stroke:'#45423a',width:3});
      const ang=k.mix(-60,68,u)*Math.PI/180;k.circle(150+96*Math.sin(ang),-76-96*Math.cos(ang),16,u<.5?HOT:PAPER);
      if(u>=.5)k.circle(150+96*Math.sin(ang)+7,-76-96*Math.cos(ang)-4,13,INK);
      k.text(`${hh}:${mm}`,-236,-128,{size:92,font:UI,weight:800,tracking:-4,fill:PAPER,align:'left'});
      k.circle(-228,-226,7,HOT,{alpha:.6+.4*k.wave(1)});k.text('Dave is active',-210,-218,{size:20,font:UI,weight:600,fill:'#b9b3a4',align:'left',small:true});
    });
    [['Invoices reconciled','02:14'],['Inbox at zero','02:51'],['Slides aligned','03:02'],['Yawned','03:07']].forEach(([s,tm],i)=>{
      const at=a+.75+i*.5,u=k.p(at,at+.35,'back'),y=-14+i*68;if(k.t<at)return;const last=i===3;
      k.layer({y:(1-k.p(at,at+.3))*34,alpha:k.p(at,at+.2)},()=>{
        if(last)k.rr(-254,y-32,508,64,14,'#ffe7de');
        check(k,-222,y,u,last?HOT:INK);k.text(s,-188,y+10,{size:28,font:UI,weight:last?800:600,fill:last?HOT:INK,align:'left'});
        k.text(tm,238,y+8,{size:20,font:UI,weight:500,fill:MID,align:'right',small:true});
      });
    });
  });
}

function sandwich(k,x,y,s,bites=0){
  k.layer({x,y,scale:s},()=>k.layer({clip:c=>{const e=90-bites*42;c.moveTo(-95,-80);c.lineTo(e,-80);if(bites)for(let j=0;j<5;j++)c.quadraticCurveTo(e-30,-66+j*28,e,-52+j*28);c.lineTo(e,80);c.lineTo(-95,80);c.closePath()}},()=>{
    k.rr(-62,16,124,26,10,'#d99a4e',{stroke:INK,width:4});
    k.rr(-68,4,136,14,6,'#fff6e2',{stroke:INK,width:4});
    k.poly([[-60,4],[-30,20],[2,4]],'#ffc53d',{stroke:INK,width:3});
    k.rr(-66,-8,132,13,6,HOT,{stroke:INK,width:4});
    const c=k.ctx;c.beginPath();c.moveTo(-72,-10);for(let i=0;i<6;i++)c.quadraticCurveTo(-60+i*24,4,-48+i*24,-10);c.lineTo(66,-18);c.lineTo(-66,-18);c.closePath();k.ink('#7fb24a',{stroke:INK,width:3});
    c.beginPath();c.moveTo(-64,-18);c.quadraticCurveTo(-66,-52,-24,-52);c.lineTo(24,-52);c.quadraticCurveTo(66,-52,64,-18);c.closePath();k.ink('#e8ae62',{stroke:INK,width:4});
    for(let i=0;i<5;i++)k.ellipse(-36+i*18,-38+(i%2)*8,4,2.4,'#fff1cf');
  }));
}
const ORB=[330,350];
function orbitNodes(k,cx,cy,r,fn){[[1,.11,0],[1,.11,.5],[1.42,-.07,.2],[1.42,-.07,.55],[1.42,-.07,.86]].forEach(([q,sp,ph],i)=>{const a=(k.t*sp+ph)*Math.PI*2;fn(cx+Math.cos(a)*r*q,cy+Math.sin(a)*r*q,i)})}
function prompt(k){
  const a=T.prompt+.45,[x,y]=ORB,r=165,g=k.p(a-.2,a+.4,'back');
  [1,1.42].forEach((q,i)=>k.circle(x,y,r*q*g,null,{stroke:'#c9c2b1',width:3,dash:i?[10,12]:undefined,dashOffset:-k.t*30}));
  orbitNodes(k,x,y,r*g,(nx,ny,i)=>{k.line([[x,y],[nx,ny]],'#d8d2c4',3);const f=(k.t*.9+i*.23)%1;k.circle(k.mix(nx,x,f),k.mix(ny,y,f),5,HOT)});
  orbitNodes(k,x,y,r*g,(nx,ny,i)=>{
    k.circle(nx,ny,33*g,CARD,{stroke:INK,width:4});
    const c=INK;if(i===0){k.rr(nx-14,ny-10,28,20,3,null,{stroke:c,width:3});k.line([[nx-13,ny-8],[nx,ny+2],[nx+13,ny-8]],c,3)}
    else if(i===1)[-9,0,9].forEach((d,j)=>k.rect(nx+d-3,ny+10-(j+1)*7,6,(j+1)*7,c));
    else if(i===2){k.circle(nx,ny,12,null,{stroke:c,width:3});k.line([[nx,ny-7],[nx,ny],[nx+6,ny+3]],c,3)}
    else if(i===3){k.rr(nx-12,ny-12,24,24,4,null,{stroke:c,width:3});k.line([[nx-6,ny-3],[nx+6,ny-3]],c,3);k.line([[nx-6,ny+4],[nx+3,ny+4]],c,3)}
    else{k.poly([[nx-7,ny-11],[nx+11,ny],[nx-7,ny+11]],c)}
  });
  const eat=a+1.75,chew=k.on(eat,eat+.9)?.05*Math.sin((k.t-eat)*28):0;
  k.layer({x,y,sx:(1+chew)*g,sy:(1-chew)*g},()=>{k.circle(0,0,82,HOT);k.text('DAVE',0,15,{size:42,font:DISP,weight:400,fill:PAPER,tracking:-1,small:true})});
  k.ring(x,y,eat,{color:HOT,r:220,width:12});
  const s=eat-.85;if(k.on(s,eat+.9)){const u=k.p(s,eat,'inOut'),an=k.mix(-1.2,2.3,u),rr=k.mix(620,0,u);sandwich(k,x+Math.cos(an)*rr,y+Math.sin(an)*rr-Math.sin(u*3.14)*40-(u>=1?4:0),k.mix(1.25,1.15,u)*(1-k.p(eat+.7,eat+.9)),Math.max(0,Math.floor((k.t-eat)/.22)+1)*(k.t>eat))}
  k.kinetic('Needs no prompting.',640,235,{start:a,stagger:.13,style:'rise',size:112,leading:1,maxWidth:640,font:UI,weight:800,tracking:-6,fill:INK,align:'left'});
  k.kinetic('Occasionally needs a sandwich.',646,480,{start:a+1.2,stagger:.09,style:'pop',size:62,leading:1.1,maxWidth:540,font:UI,weight:700,tracking:-2,fill:HOT,align:'left'});
}

function uptime(k){
  const a=T.up+.4,hit=a+1.25;
  k.text(k.count(a,a+1.1,0,99.2,{digits:1,e:'expoOut'})+'%',62,315,{size:270,font:UI,weight:800,tracking:-16,fill:INK,align:'left',alpha:k.p(a,a+.15)});
  k.kinetic('uptime.',902,315,{start:a+.35,style:'rise',size:86,font:UI,weight:800,tracking:-4,fill:INK,align:'left'});
  const n=52,gap=36;for(let i=0;i<n;i++){const u=k.p(a+.15+i*.013,a+.6+i*.013,'back'),h=(140+26*Math.sin(i*1.7)+12*k.wave(.6,i*.09))*u;if(i!==gap)k.rr(74+i*21.8,650-h,13,h,4,INK)}
  const x=74+gap*21.8+6;k.rr(x-7,650-34*k.p(hit-.2,hit,'back'),13,34*k.p(hit-.2,hit,'back'),4,HOT);
  if(k.t>hit){const u=k.p(hit,hit+.4,'elastic');k.line([[x,608],[x,462]],HOT,4);k.layer({x,y:436,scale:u},()=>{k.rr(-128,-42,256,78,39,HOT);k.text('Dentist.',0,14,{size:44,font:UI,weight:800,tracking:-1,fill:'#fff'})})}
}

function world(k){
  const c=k.keys([[T.sleep,S0],[T.sleep+.75,S1],[T.prompt,S1],[T.prompt+.75,S2],[T.up,S2],[T.up+.75,S3]]);
  const dip=[T.sleep,T.prompt,T.up].reduce((m,a)=>m+.24*Math.sin(Math.PI*k.clamp((k.t-a)/.75)),0),drift=.018*k.wave(.1);
  k.bg(PAPER);
  k.cam({x:c[0]+640,y:c[1]+360,zoom:1.0-dip+drift},()=>{
    dots(k,c[0]+640,c[1]+360);
    const L=(p,a,b)=>{const e=k.trace(p,k.p(a,b,'inOut'),HOT,7);if(k.on(a,b))k.circle(e[0],e[1],15,HOT)};
    L([[1125,417],[1125,672],[2460,672],[2460,590]],T.sleep-.1,T.sleep+.8);
    L([[2480,600],[2480,900+ORB[1]]],T.prompt-.1,T.prompt+.7);
    L([[2480,900+ORB[1]],[2480,1562],[3650+1206,1562]],T.up-.1,T.up+.9);
    if(k.t<T.sleep+.8)k.layer({x:S0[0],y:S0[1]},()=>intro(k));
    if(k.on(T.sleep,T.prompt+.8))k.layer({x:S1[0],y:S1[1]},()=>sleep(k));
    if(k.on(T.prompt,T.up+.8))k.layer({x:S2[0],y:S2[1]},()=>prompt(k));
    if(k.t>T.up)k.layer({x:S3[0],y:S3[1]},()=>uptime(k));
  });
}

function mug(k,x,y,s=1,color=PAPER){
  k.layer({x,y,scale:s},()=>{k.arc(27,-26,15,10,170,{stroke:INK,width:12});k.arc(27,-26,15,10,170,{stroke:color,width:6});
    k.rr(-28,-54,56,54,8,color,{stroke:INK,width:3.5});k.ellipse(0,-53,28,7,'#3b2113',{stroke:INK,width:3.5});k.rect(-26,-32,52,9,HOT);
    for(let i=0;i<2;i++){const c=k.ctx,q=k.t*1.4+i*2;c.beginPath();c.moveTo(-8+i*16,-66);c.bezierCurveTo(-16+i*16+6*Math.sin(q),-82,2+i*16+6*Math.sin(q+1),-92,-8+i*16+7*Math.sin(q+2),-110);k.ink(null,{stroke:'#ffffff99',width:4})}});
}
function lanyard(k,x,y,s,name){
  k.layer({x,y,scale:s},()=>{const w=2.5*k.wave(.45);k.line([[-21,-303],[w,-272]],HOT,6);k.line([[21,-303],[w,-272]],HOT,6);
    k.layer({x:w,y:-272,rot:w*1.4,scale:.82},()=>{k.rr(-23,0,46,58,5,PAPER,{stroke:INK,width:2.5});k.rect(-22,8,44,9,HOT);k.circle(0,28,8,'#b8b1a2');k.text(name,0,51,{size:13,font:UI,weight:800,fill:INK,small:true,quiet:true})})});
}
function room(k,two){
  k.bg(k.lin(0,0,0,560,'#8b8a74','#a19d82','#77745f'));
  k.rect(0,392,1280,9,'#5d5a49');k.rect(0,401,1280,330,'#676450');
  for(let i=0;i<9;i++)k.rect(i*160-20,401,3,330,'#565341');
  // ceiling tube
  const fl=k.t%1.9<.07?.75:1;k.poly([[420,0],[860,0],[1240,720],[40,720]],k.lin(0,0,0,640,'#fffbd866','#fffbd800'),{alpha:fl});
  k.rr(410,0,460,22,4,'#55523f');k.rr(425,16,430,15,7,'#fffdea',{alpha:fl});
  // notes: long-term memory
  const cs=['#ffd84f','#ff9a72','#fff0a6','#ffb648'];for(let i=0;i<15;i++){const x=66+(i%5)*57+k.rnd(i)*14,y=122+Math.floor(i/5)*68+k.rnd(i,1)*14;k.layer({x,y,rot:(k.rnd(i,2)-.5)*18+(i%4===0?2*k.wave(.5,i*.1):0),shadow:[1,3,4,'#00000044']},()=>k.rect(0,0,50,50,cs[i%4]));k.layer({x,y,rot:(k.rnd(i,2)-.5)*18},()=>{for(let j=0;j<3;j++)k.line([[8,14+j*11],[20+k.rnd(i,5+j)*22,14+j*11]],'#4a4433',2.4)})}
  // shelf and clock
  if(!two){k.rect(965,232,270,12,'#51402b');[['#c8c1ad',34],['#3f4d4c',30],['#b5532d',38],['#c8c1ad',30],['#6f6a55',42]].reduce((x,[c,w],i)=>{k.rr(x,232-92-(i%3)*10,w,92+(i%3)*10,3,c,{stroke:'#2d2a20',width:2.5});k.rect(x+7,175,w-14,22,'#fffbe9');return x+w+3},980);
    k.circle(1190,180,38,'#f3efdf',{stroke:'#2d2a20',width:5});k.line([[1190,180],[1209,181]],INK,5);k.line([[1190,180],[1208,158]],INK,3.5);k.line([[1190,180],[1190+27*Math.sin(Math.floor(k.t)*.105),180-27*Math.cos(Math.floor(k.t)*.105)]],HOT,2)}
}
function desk(k,two){
  k.rect(-10,548,1300,190,k.lin(0,548,0,720,'#7a5231','#543519'));k.rect(-10,534,1300,20,'#a4713f');k.rect(-10,552,1300,4,'#3a2411');
  [170,1000].forEach(x=>{k.rr(x,585,190,110,6,'#6a4526',{stroke:'#3a2411',width:3});k.rr(x+75,630,40,9,4,'#d8b04a')});
  // keyboard, papers, mugs, fan
  k.poly([[520,532],[760,532],[785,556],[495,556]],'#d8d2c0',{stroke:INK,width:3});for(let j=0;j<2;j++)for(let i=0;i<13;i++)k.rr(521+i*18.5-j*7,536+j*8,14+j,5,1.5,'#8f8976');
  for(let i=0;i<9;i++)k.rect((two?110:196)+k.rnd(i,8)*12,524-i*8,120,8,i%3?'#f5f1e2':'#ded8c4',{stroke:'#8f8976',width:1.5});
  mug(k,two?300:390,540,1);mug(k,two?355:448,550,.85,'#b9c4bd');
  if(!two){k.layer({x:950,y:534},()=>{k.ellipse(0,-4,48,10,'#2f3533');k.rect(-6,-62,12,60,'#2f3533');k.circle(0,-112,62,'#ffffff22',{stroke:'#2f3533',width:6});
    for(let i=0;i<4;i++)k.layer({y:-112,rot:k.t*560+i*90},()=>k.ellipse(0,-28,14,25,'#dfe6e0cc'));
    for(let i=0;i<8;i++){const a=i*Math.PI/8;k.line([[62*Math.cos(a),-112+62*Math.sin(a)],[-62*Math.cos(a),-112-62*Math.sin(a)]],'#2f353366',2)}k.circle(0,-112,13,HOT,{stroke:INK,width:3})})}
}
function mobile(k,x,y){                                             // the "orbiting nodes" from the dashboard, as built
  k.line([[x,24],[x,y-22]],'#2d2a20',2.5);
  const pts=[0,1,2,3,4].map(i=>{const a=(k.t*.13+i/5)*Math.PI*2;return [x+Math.cos(a)*150,y+Math.sin(a)*13,Math.sin(a),i]}).sort((a,b)=>a[2]-b[2]);
  k.ellipse(x,y-20,150,13,null,{stroke:'#6b5b3c',width:5});
  pts.forEach(([a,b,z,i])=>{const h=26+i%2*20;k.line([[a,b-20],[a,b+h]],'#2d2a20',2);k.circle(a,b+h+14,17+z*2,i===2?HOT:PAPER,{stroke:INK,width:3})});
}
function backRoom(k){
  const a=T.blind,stare=16.95;
  k.cam({x:640,y:360,zoom:k.tween(a,T.down,1,1.05,'inOut')},()=>{
    room(k);mobile(k,640,72);
    k.actor('d',640,DY,DS,k.t<stare?{motion:'desk-typing',from:a-1,emotion:'exhausted',gaze:'none',shadow:false}:{motion:'deadpan',from:stare,emotion:'exhausted',gaze:'camera',shadow:false});
    lanyard(k,640,DY,DS,'DAVE');desk(k);
    pill(k,'Neural core',858,222,712,300,a+.95);pill(k,'Long-term memory',235,372,225,300,a+1.7);pill(k,'Cooling system',1085,330,985,390,a+2.45);
  });
}
function blind(k,y,face){                                            // y: how far the blind has gone up, in px
  if(y>770)return;
  k.rect(0,720-y,1280,26,k.lin(0,720-y,0,746-y,'#00000066','#00000000'));
  k.layer({y:-y},()=>{k.layer({clip:[0,-60,1280,780]},()=>face(k));k.rect(0,706,1280,16,SOFT);k.rect(0,704,1280,3,'#b9b2a0');k.line([[640,720],[640,752]],INK,3);k.circle(640,766,13,null,{stroke:HOT,width:7})});
}

function lattice(k){
  const a=T.down,cut=T.cut;k.bg(PAPER);
  const g=58,sway=k.t*10,fade=1-.75*k.p(cut,cut+.4);
  k.layer({alpha:fade},()=>{for(let j=-1;j<9;j++)for(let i=-1;i<14;i++){const x=i*g*1.74+(j%2?g*.87:0)-(sway%(g*1.74)),y=j*g*1.5,u=k.p(a+.3+(i+j)*.025,a+.75+(i+j)*.025,'back');if(k.t<a+.3+(i+j)*.025)continue;
    for(let q=0;q<3;q++){const an=(q*120+90)*Math.PI/180;k.line([[x,y],[x+Math.cos(an)*g*u,y+Math.sin(an)*g*u]],'#d3ccbc',3)}
    const id=(i+Math.floor(sway/(g*1.74)))*7+j*13,pl=Math.max(0,Math.sin(k.t*3+id));k.circle(x,y,(4+6*pl)*u,pl>.8?HOT:'#b9b2a0')}});
  k.kinetic('Powered by a proprietary',76,250,{start:a+.4,stagger:.09,style:'rise',size:66,font:UI,weight:700,tracking:-2.5,fill:INK,align:'left'});
  // LATTICE minus IC
  const st={size:252,font:DISP,weight:400},tr=-9,close=k.p(cut+.55,cut+.85,'back');let x=66,gone=0;
  [...'LATTICE'].forEach((c,i)=>{const w=k.measure(c,st)+tr,at=a+.7+i*.05,ic=i===4||i===5;if(k.t>at){
    if(ic){const f=k.t-cut-(i-4)*.12,wob=k.on(cut-.3,cut+.2)?5*Math.sin(k.t*45):0,d=Math.max(0,f);k.layer({x:x+w/2,y:500-90+1500*d*d,rot:wob+d*(i===4?-130:110)},()=>k.text(c,0,90,{...st,fill:HOT,quiet:true}));gone+=w}
    else k.layer({x:x+w/2-gone*close,y:500,sy:k.p(at,at+.4,'back')},()=>k.text(c,0,0,{...st,fill:INK,quiet:true}));}
    x+=w});
  const m=cut+.75;if(k.t>m){const u=k.p(m,m+.35,'bounce');k.layer({alpha:.75*k.p(m+.3,m+.5)},()=>{k.circle(1090,560,92,null,{stroke:'#8a5a34',width:7});k.arc(1094,563,86,20,200,{stroke:'#8a5a34',width:4})});mug(k,1070,k.mix(-20,590,u),3.6)}
}

function infinity(k){
  const a=T.scale;k.bg(HOT);
  const P=u=>{const q=u*Math.PI*2,d=1+Math.sin(q)**2;return [640+440*Math.cos(q)/d,450+470*Math.sin(q)*Math.cos(q)/d]};
  const n=260,u=k.p(a+.05,a+.8,'inOut'),pts=Array.from({length:n+1},(_,i)=>P(i/n+.25));
  k.trace(pts,u,INK,74);
  for(let i=0;i<14;i++){const f=(i/14+(k.t-a)*.22)%1;if(f<u){const [x,y]=P(f+.25);k.circle(x,y,13,PAPER)}}
  k.kinetic('Scales to infinity.',640,180,{start:a+.1,stagger:.1,style:'rise',size:110,font:UI,weight:800,tracking:-5,fill:PAPER});
}
function steve(k){
  const a=T.steve;k.cam({x:660,y:350,zoom:k.tween(a,T.end,1.04,1.1,'inOut')},()=>{
    room(k,true);
    k.actor('s',870,k.tween(a+.1,a+.5,DY+420,DY,'back'),DS,{motion:'big-wave',from:a+.25,emotion:'excited',shadow:false});lanyard(k,870,k.tween(a+.1,a+.5,DY+420,DY,'back'),DS,'STEVE');
    k.actor('d',500,DY,DS,{motion:'deadpan',from:a,emotion:'exhausted',shadow:false});lanyard(k,500,DY,DS,'DAVE');desk(k,true);
    pill(k,'Dave 2 (Steve)',700,120,828,262,a+.55,{size:38});
  });
}

function endCard(k){
  const a=T.end;k.bg(PAPER);dots(k,640,360);
  const st={size:214,font:DISP,weight:400,tracking:-9},w=k.measure('DAVE',st);let cx=62;
  [...'DAVE'].forEach((c,i)=>{const cw=k.measure(c,st),at=a+.1+i*.06;if(k.t>at)k.layer({x:cx+cw/2,y:232,sy:k.p(at,at+.5,'elastic')},()=>k.text(c,0,0,{...st,tracking:0,fill:INK,quiet:true}));cx+=cw-9});
  k.circle(62+w+30,k.mix(-40,209,k.p(a+.15,a+.65,'bounce')),23,HOT);
  k.kinetic('Fully autonomous. Mostly.',70,300,{start:a+.5,stagger:.1,style:'rise',size:46,font:UI,weight:700,tracking:-1.5,fill:INK,align:'left'});
  [['Basic','Dave','$49'],['Pro','Dave + Steve','$89'],['Enterprise','Dave, rested','Sold out']].forEach(([n,v,p],i)=>{
    const at=a+.75+i*.16;if(k.t<at)return;const hot=i===2,x=70+i*386,y=348+k.tween(at,at+.5,200,0,'back');
    k.layer({x,y,alpha:k.p(at,at+.15)},()=>{k.layer({shadow:[0,10,24,'#14130f22']},()=>k.rr(0,0,368,268,22,hot?INK:CARD));const f=hot?PAPER:INK;
      k.text(n,28,48,{size:24,font:UI,weight:600,fill:hot?HOT:MID,align:'left'});k.text(v,26,112,{size:46,font:UI,weight:800,tracking:-1.8,fill:f,align:'left',max:316});
      k.text(p,26,176,{size:hot?38:42,font:UI,weight:600,tracking:-1,fill:hot?HOT:f,align:'left'});if(!hot)k.text('/ month',k.measure(p,{size:42,font:UI,weight:600,tracking:-1})+38,175,{size:20,font:UI,weight:500,fill:MID,align:'left',small:true});
      k.rr(26,202,316,44,10,hot?'#3a372f':HOT);k.text(hot?'Join waitlist':'Hire',184,232,{size:21,font:UI,weight:700,fill:hot?'#8d887b':'#fff',small:true})});
  });
  // The product has a question.
  const b=a+2,m=b+.75;if(k.t>b&&k.t<m){k.layer({x:1200,y:120,scale:k.p(b,b+.25,'back')},()=>{k.rr(-124,0,124,66,33,SOFT);for(let i=0;i<3;i++)k.circle(-88+i*26,33-7*Math.max(0,k.wave(1.4,-i*.16)),8,MID)})}
  if(k.t>=m)k.bubble('can i go home',1200,112,{side:'right',size:46,weight:600,fill:HOT,ink:'#ffffff',scale:k.p(m,m+.35,'back')});
  k.legal('Dave is not a large language model. Dave is a medium man. Typical response time: after lunch. Dave may be unavailable on Thursdays (bins). Steve is in beta.',{y:688,size:19,fill:'#6d685c'});
}

export default defineAd({
  id:'agent-dave',title:'DAVE',tagline:'Fully autonomous. Mostly.',seconds:30,
  cast:{d:{name:'Dave',emotion:'exhausted',rig:rig('0985_slim_maritime')},s:{name:'Steve',emotion:'excited',rig:rig('0620_average_knitwear')}},
  motions:[{id:'desk-typing',name:'Typing at a desk',duration:.56,loop:true,keys:[[0,-226,-244,2],[.25,-244,-228,3],[.5,-228,-244,2],[.75,-242,-226,3],[1,-226,-244,2]].map(([at,l,r,h])=>({at,left_wrist:[62,l],right_wrist:[-62,r],head_angle:h}))}],
  draw(k){
    const t=k.t;
    if(t<T.blind-.35)world(k);
    else if(t<T.down+.6){
      backRoom(k);
      if(t<T.down)blind(k,k.keys([[T.blind-.35,0],[T.blind-.08,-34,'inOut'],[T.blind+.4,800,'in']]),world);
      else blind(k,k.keys([[T.down,800],[T.down+.3,0,'in'],[T.down+.42,46,'out'],[T.down+.56,0,'in']]),lattice);
    }
    else if(t<T.scale)lattice(k);
    else if(t<T.steve)infinity(k);
    else if(t<T.end)steve(k);
    else endCard(k);
    k.wipe(T.scale,{type:'circle',color:HOT,dur:.4});
    k.wipe(T.end,{type:'slide',color:HOT,dur:.5});
  },
  sound(s){
    const slick={bpm:120,chords:'Am F C G',drums:{kick:'x...x...x...x...',clap:'....x.......x...',hat:'..x...x...x...x.',shaker:'x-x-x-x-x-x-x-x-'},
      parts:[{voice:'pluck',mode:'arp',octave:4,pattern:'x.xx.xx.x.xx.xx.',gain:.42},{voice:'bass',mode:'root',octave:2,pattern:'..x...x...x...x.',length:2,gain:.6},{voice:'pad',octave:3,pattern:'x...............',length:16,gain:.4},{voice:'saw',mode:'chord',octave:4,pattern:'x..x..x.........',gain:.14,from:2.5}]};
    const limp={bpm:84,swing:.45,chords:'Am F',drums:{wood:'x.....x..x......',kick:'x.........x.....'},
      parts:[{voice:'uke',mode:'arp',octave:3,pattern:'x..x....x.x.....',gain:.5},{voice:'bass',mode:'root',octave:2,pattern:'x.......x..x....',length:2,gain:.5}]};
    s.music(slick,{from:0,to:T.blind-.05,gain:.5,fadeOut:.05});
    s.music(limp,{from:T.blind+.5,to:16.9,gain:.36,fadeOut:.04});
    s.music(slick,{from:T.down+.4,to:T.cut,gain:.5,fadeOut:.03});
    s.music({bpm:120,chords:'F',parts:[],melody:[{voice:'saw',notes:'A3+C4+F4:3 A3+C4+F4:3 B3+D4+G4:6',gain:.4},{voice:'bass',notes:'F2:3 F2:3 G2:6',gain:.7}],drums:{kick:'x..x..x...x.x...',hat:'x.x.x.x.x.x.x.x.'}},{from:T.scale,to:T.steve,gain:.5,fadeOut:.03});
    s.music({...limp,chords:'F'},{from:T.steve+.3,to:T.end-.1,gain:.32});
    s.music({bpm:120,chords:'C',melody:[{voice:'pluck',notes:'G4:2 C5:2 E5:2 G5:2 C5+E5+C6:10',gain:.5},{voice:'pad',notes:'C3+G3+E4:14',gain:.5},{voice:'bass',notes:'C2:14',gain:.5}],drums:{}},{from:T.end+.05,to:T.end+2.6,gain:.5,fadeOut:.5});
    s.bed('amb_office',T.blind+.2,T.down+.2,.35);s.bed('amb_office',T.steve,T.end,.35);s.bed('amb_studio_room',T.end,30,.3);
    s.q('keyboard_typing',T.blind+.5,{gain:.5});s.q('keyboard_typing',T.blind+2.1,{gain:.5,to:16.95});
    s.q('impact_thud',.3,{gain:.45});s.q('commercial_pop',.74,{gain:.5});s.q('light_switch',1.85,{gain:.5});
    for(const a of [T.sleep,T.prompt,T.up])s.q('whoosh_fast',a+.05,{gain:.35});
    [0,1,2].forEach(i=>s.q('commercial_pop',T.sleep+1.2+i*.5,{gain:.3,rate:1.2+i*.1}));s.q('commercial_pop',T.sleep+2.7,{gain:.45,rate:.6});
    [0,1,2,3].forEach(i=>s.q('carton_thump',T.prompt+2.2+i*.22,{gain:.35,rate:1.4}));
    s.q('gameshow_wrong',T.up+1.65,{gain:.25,rate:1.3});
    s.q('fabric_rustle',T.blind-.3,{gain:.5});s.q('gameshow_wheel_tick',T.blind+.02,{gain:.5,rate:1.8});s.q('whoosh_fast',T.blind,{gain:.5});
    [.95,1.7,2.45].forEach(d=>s.q('sonar_ping',T.blind+d,{gain:.2,rate:1.5,to:T.blind+d+.7}));
    s.q('chair_scrape',16.95,{gain:.25});s.q('whoosh_fast',T.down,{gain:.45});s.q('impact_slap',T.down+.3,{gain:.5});
    s.q('impact_thud',T.cut+.75,{gain:.35});s.q('cup_set_down',T.cut+1.1,{gain:.6});
    s.q('light_switch',T.steve,{gain:.5});s.q('commercial_pop',T.steve+.55,{gain:.5});
    [0,1,2].forEach(i=>s.q('commercial_pop',T.end+.8+i*.16,{gain:.25,rate:1+i*.15}));
    s.q('phone_mobile_buzz',T.end+2.75,{gain:.5,to:T.end+3.3});s.q('commercial_pop',T.end+2.75,{gain:.5});
  }
});
