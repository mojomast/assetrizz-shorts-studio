import {defineFilm,rig,ease,clamp,mix,rnd,TAU} from '../cine.mjs';
import * as DW from '../../shows/dead-weight/world.mjs';
import * as DW1 from '../../shows/dead-weight/ep1-art.mjs';
import * as DW3 from '../../shows/dead-weight/ep3-art.mjs';
import * as CO from '../../shows/carry-on/world.mjs';
import * as NA from '../../shows/nobody-asked/world.mjs';
import * as HL from '../../shows/human-in-the-loop/world.mjs';
import * as SS from '../../substandard-art.mjs';
import * as S2 from '../../substandard-art2.mjs';
import {sock,stars,space,nebula,world,helmet,ship,feet,KYLE,THEIRS} from './the-left-sock-art.mjs';

const SERIF='GFS Baskerville',GOLD='#e8c67a';
const A={ground:DW.ground(),airlock:DW.airlock({open:true}),halcyon:DW3.halcyon(false),saucer:DW.saucer(),toilet:DW.toilet(),wrench:DW.wrench(),capsule:DW.capsule(),
  soup:DW1.soup(34),gnome:CO.gnome(),sandwich:CO.sandwich(),ham:S2.ham(),goose:S2.gooseSwim(),mop:SS.mopBucket(),clip:DW.clipboard(),
  laundromat:NA.laundromat(),terminal:CO.terminal(),lobby:HL.openplan(),sonar:S2.sonarRoom(),spoon:DW1.spoon(),lunch:DW3.lunchbox()};

// ---- helpers ----
const lt=(k,a)=>k.t-a; // seconds into a shot
function text(k,str,x,y,size,o={}){k.text(str,x,y,{size,font:SERIF,weight:400,fill:'#f4ead2',...o})}
// A spacesuited hero with his bubble helmet. (x,y) is the feet.
function suit(k,id,x,y,s,o={}){
  k.actor(id,x,y,s,{feet:false,shadow:false,motion:'float',...o});
  const r=(o.rot??0)*Math.PI/180,h=352*s;helmet(k,x+Math.sin(r)*h,y-Math.cos(r)*h,58*s,o.rot??0);
}
const tether=(k,a,b,sag=60,w=4)=>{const c=k.ctx;c.beginPath();c.moveTo(...a);c.bezierCurveTo(a[0]+(b[0]-a[0])*.3,a[1]+sag,a[0]+(b[0]-a[0])*.7,b[1]+sag,...b);k.ink(null,{stroke:'#e8b63f',width:w})};

// ---- 1. cold open ----
function coldOpen(k){
  const t=k.t;space(k);
  k.stage3d({x:mix(600,690,t/4.2),y:360,z:mix(0,130,ease.inOut(t/4.2))},[
    {z:2600,draw:k=>{stars(k,{n:520,x0:-1300,y0:-900,w:4000,h:2600,size:2.4});nebula(k,1500,100,700,'#3a2a7a44')}},
    {z:1700,draw:k=>world(k,300,1480,1180,{spin:t})},
    {z:1150,draw:k=>k.art(A.halcyon,330,300,{scale:.6,rot:-6+t*.6})},
    {z:760,draw:k=>{const u=t/4.2;sock(k,mix(505,870,u),mix(310,330,u),mix(.14,.42,u),{rot:-30+t*24,turn:Math.cos(t*.9)*.3+.75,glow:.35})}}
  ]);
  k.flare(1130,130,{alpha:.55,color:'#7db4ff'});
}
// ---- 2/3. the two close-ups ----
function kyleLoss(k){
  const u=lt(k,4.2);
  k.cam({x:640,y:360,zoom:1.02+u*.02},()=>{
    k.plate(()=>k.art(A.airlock,640,720,{scale:1.12}),{blur:5});
    k.rect(0,0,1280,720,'#06102055');
    k.actor('k',500,1330,3,{emotion:'nervous',motion:'think',gaze:'right'});
    sock(k,1010-u*4+u*u*6,270-u*14,.62-u*.07,{rot:20+u*26,glow:.4});
  });
  k.flare(1100,220,{alpha:.45});
}
function matthewVow(k){
  const u=lt(k,7);space(k,{tint:'#1a2450'});
  k.stage3d({x:640,y:360,z:ease.inOut(u/3)*150},[
    {z:2200,draw:k=>{stars(k,{n:260,size:2.2});world(k,1240,1100,700,{spin:k.t})}},
    {z:1000,draw:k=>k.rim(k=>k.actor('m',600,1330,3,{emotion:'confident',motion:u>1.3?'triumphant':'auto',from:8.3}),{color:'#ffcf80',dx:12,dy:-7})}
  ]);
  k.flare(1090,150,{color:'#ffb866',alpha:.75});
}
// ---- 4. title ----
function title(k){
  const u=lt(k,10);space(k,{tint:'#1b1440'});
  k.stage3d({x:640,y:360-ease.inOut(u/7)*34,z:u*9},[
    {z:2400,draw:k=>{stars(k,{n:420,x0:-900,y0:-700,w:3100,h:2200,size:2});nebula(k,200,200,600,'#6a2a8a3a')}},
    {z:1500,draw:k=>{const y=mix(470,230,ease.inOut(u/6));
      k.circle(640,y,330,k.rad(640,y,330,'#fff6d8ff','#ffc36a66','#ff8a3a00'));
      sock(k,640,y-20,.88,{rot:-12+u*2,shade:.3,turn:.95,wave:.02,tag:false});}},
    {z:1050,draw:k=>world(k,640,1500,1070,{spin:u*.5,light:0})}
  ]);
  k.flare(640+u*30-90,452,{color:'#ffc977',alpha:.5*k.p(11,13),width:760});
  const a=k.p(11.2,13.2,'inOut'),track=mix(40,16,ease.out(clamp((u-1.2)/5.5)));
  text(k,'THE LEFT SOCK',640,500,104,{tracking:track,alpha:a,shadow:[0,4,18,'#000c']});
  const b=k.p(13.4,14.4);k.rect(640-230*b,526,460*b,2,GOLD);
  text(k,'one small sock for a man',640,570,30,{italic:true,fill:GOLD,alpha:k.p(14,14.8)});
  k.fade(10,10.9);
}
// ---- 5. mission control ----
function control(k){
  const u=lt(k,17);
  k.cam({x:640,y:360-10*u/4.5,zoom:1.02+u*.035},()=>{
    k.art(A.ground,640,720);
    k.rect(309,69,662,282,'#071520');
    for(let x=340;x<960;x+=62)k.rect(x,69,1.5,282,'#1f4a4a');for(let y=100;y<350;y+=50)k.rect(309,y,662,1.5,'#1f4a4a');
    sock(k,480,205,.6,{rot:Math.sin(k.t)*8,turn:.75+.25*Math.cos(k.t*1.4),tag:false});
    for(let i=0;i<3;i++)k.circle(480,205,70+((k.t*40+i*40)%120),null,{stroke:'#7fe3c0',width:2,alpha:1-((k.t*40+i*40)%120)/120});
    k.text('OBJECT: SOCK (1)',790,140,{size:30,font:'Courier 10 Pitch',fill:'#7fe3c0'});
    k.text('SIDE: LEFT',790,195,{size:30,font:'Courier 10 Pitch',fill:'#ffd9a0'});
    k.text('SMELL: UNKNOWN',790,250,{size:30,font:'Courier 10 Pitch',fill:'#7fe3c0'});
    k.text('HOPE: LOW',790,305,{size:30,font:'Courier 10 Pitch',fill:'#ff8a7a'});
    k.actor('c',260,860,1.45,{emotion:'deadpan',motion:'point-left',from:18.2,flip:true});
    k.actor('u',1050,870,1.4,{emotion:'deadpan',motion:u>2?'salute':'auto',from:19.4});
  });
}
// ---- 6. the world watches ----
function watching(k){
  const u=lt(k,21.5),screen=(x,y,w,h)=>{
    k.rr(x-9,y-9,w+18,h+18,10,'#111318',{stroke:'#e8c67a',width:3});
    k.layer({clip:[x,y,w,h,4]},()=>{k.rect(x,y,w,h,'#08122a');for(let i=0;i<30;i++)k.rect(x+rnd(i,1)*w,y+rnd(i,2)*h,2,2,'#fff');sock(k,x+w/2,y+h/2,h/360,{rot:k.t*20,turn:.8+.2*Math.cos(k.t),tag:false});k.text('● LIVE',x+44,y+24,{size:19,fill:'#ff6a55',quiet:true})});
  };
  const panel=(bg,pts,fx0,draw)=>({pts,draw:k=>{const e=ease.expoOut(clamp((u-fx0)/.7));k.layer({y:(1-e)*(fx0%.3>.1?-720:720)},()=>{k.art(bg,pts[0][0]+320,pts[2][1]);draw(k)})}});
  k.bg('#000');
  k.split([
    panel(A.laundromat,[[0,0],[660,0],[620,360],[0,360]],0,k=>{screen(230,120,200,120);k.actor('k',110,500,.8,{emotion:'nervous',motion:'surprised',from:22});k.actor('d',530,505,.8,{motion:'present',flip:true,from:22.2});}),
    panel(A.terminal,[[660,0],[1280,0],[1280,360],[620,360]],.25,k=>{screen(850,115,220,130);k.actor('u',760,490,.8,{motion:'salute',from:23});k.art(A.gnome,1140,350,{scale:1.1});k.art(A.gnome,1200,356,{scale:.9})}),
    panel(A.lobby,[[0,360],[620,360],[580,720],[0,720]],.5,k=>{screen(190,400,220,130);k.actor('d',90,840,.85,{emotion:'deadpan',motion:'nod'});k.actor('c',510,840,.85,{motion:'concerned',from:23.5})}),
    panel(A.sonar,[[620,360],[1280,360],[1280,720],[580,720]],.75,k=>{screen(810,410,240,140);k.art(A.goose,730,690,{scale:1.25});k.art(A.goose,1160,700,{scale:1.1,flip:true});})
  ],{gap:10,color:'#000'});
  k.cam({},()=>{});
}
// ---- 7. the walk ----
function walk(k){
  const u=lt(k,26.5),g=u/5;
  k.bg(k.lin(0,0,0,720,'#060a18','#1c2a48','#0a0e1c'));
  // a hangar door of pure light
  k.rr(420,60,440,520,[220,220,0,0],k.lin(0,60,0,580,'#fff8e0','#ffc978','#c9743a'));
  k.godrays(640,230,{color:'#ffe2a8',alpha:.3,count:13,spread:2.6});
  k.poly([[420,580],[860,580],[1300,720],[-20,720]],k.lin(0,580,0,720,'#7a5a48','#141828'));
  for(let i=0;i<7;i++){const y=590+((i*22+u*30)%130);k.rect(0,y,1280,2,'#00000040')}
  const s=mix(.9,1.38,ease.linear(g)),y=mix(625,720,g);
  k.atTime(26.5+u*.55,k=>{
    const who=[['u',640,-30,.8],['mx',640-230*s,10,1],['kx',640+230*s,10,1]];
    for(const [id,x,dy,m] of who){
      k.ellipse(x,y+dy,110*s*m,16*s*m,'#00000066');
      k.rim(k=>{k.actor(id,x,y+dy,s*m,{motion:'walk',emotion:id==='mx'?'confident':undefined,shadow:false});},{color:'#ffd9a0',dx:x<640?9:-9,dy:-5});
      if(id!=='u')helmet(k,x,y+dy-352*s,58*s);
    }
  });
  k.flare(640,120,{color:'#ffb866',alpha:.5});
  k.nameCard('MATTHEW','Commander (self-appointed)',27,29.3,{x:80,y:520,color:GOLD});
  k.nameCard('KYLE','Sock specialist (one)',29.1,31.5,{x:900,y:520,color:GOLD});
}
// ---- 8. the briefing ----
function briefing(k){
  const u=lt(k,31.5),kyle=k.t>=34.5;
  k.bg(k.lin(0,0,0,720,'#1a2440','#090d1c'));
  if(!kyle){
    k.cam({zoom:1.02+u*.02},()=>{
      k.rr(440,110,760,440,12,'#0d2038',{stroke:GOLD,width:4});
      const chalk='#dcecff';
      k.circle(560,400,58,'#2a78b8',{stroke:chalk,width:4});text(k,'US',560,500,30);
      k.trace([[622,385],[720,290],[850,250],[990,290]],k.p(32,32.9),chalk,5,{dash:[14,12]});
      if(u>1.4)sock(k,1070,330,.42,{rot:12,tag:false});
      text(k,'PHASE 1:  GO',640,190,46,{alpha:k.p(31.9,32.3)});
      text(k,'PHASE 2:  SOCK',990,500,46,{alpha:k.p(33,33.4),fill:GOLD});
      k.actor('m',230,1000,2,{emotion:'confident',motion:'point',from:32});
    });
  }else{
    k.spot([[640,330,700]],{dark:.5});
    k.cam({zoom:1.05+lt(k,34.5)*.04,rot:-3},()=>{
      k.actor('k',560,1240,2.7,{emotion:'excited',motion:'present',from:34.6});
      sock(k,940,330+Math.sin(k.t*4)*8,.95,{flip:true,rot:-8+Math.sin(k.t*3)*5,glow:.45});
      text(k,'exhibit B (the right one)',940,520,32,{italic:true,fill:GOLD,alpha:k.p(35,35.4)});
    });
  }
}
// ---- 9. spacewalk, enormous ----
function spacewalk(k){
  const u=lt(k,37.5);space(k);
  k.stage3d({x:mix(560,760,ease.inOut(u/6.5)),y:mix(330,390,u/6.5),z:ease.inOut(u/6.5)*260},[
    {z:3000,draw:k=>{stars(k,{n:600,x0:-1500,y0:-1100,w:4600,h:3000,size:2.6});nebula(k,-100,0,900,'#2a5a9a33')}},
    {z:1900,draw:k=>{world(k,1250,1220,1250,{spin:u*1.4})}},
    {z:1300,draw:k=>k.art(A.halcyon,180,230,{scale:.95,rot:8+u})},
    {z:1000,draw:k=>{const y=360+Math.sin(u)*10;tether(k,[210,240],[455+u*8,y-20],140,3);tether(k,[210,240],[380+u*6,y+90],180,3);
      suit(k,'mx',460+u*8,y+40,.24,{rot:62,motion:'float'});suit(k,'kx',380+u*6,y+150,.24,{rot:44,motion:'float-flail'});
      sock(k,880+u*10,330,.2,{rot:u*30,glow:.6});}},
    {z:520,blur:5,draw:k=>{k.art(A.wrench,mix(1100,930,u/6.5),560,{scale:1.2,rot:u*40});k.art(A.soup,150+u*30,120,{scale:.8})}}
  ]);
  k.flare(1180,110,{alpha:.6});
  text(k,'DAY 41 OF THE RECOVERY',80,140,34,{align:'left',tracking:6,fill:GOLD,alpha:k.p(38,38.5)*(1-k.p(40.6,41))});
  text(k,'distance to sock: 4 metres',80,182,24,{align:'left',italic:true,alpha:k.p(38.6,39.1)*(1-k.p(40.6,41))});
}
// ---- 10. the lunge and the frozen instant ----
// A little orbiting camera: everything is a billboard at a point in space.
const items=[
  // [x,y,z, draw]
  [-330,40,30,k=>suit(k,'mx',0,195,1,{rot:64*0,motion:'point',from:44.5,emotion:'angry'})],
  [390,60,170,k=>suit(k,'kx',0,195,1,{motion:'float-flail',emotion:'excited'})],
  [40,-70,-40,k=>sock(k,0,0,.62,{rot:-24,glow:.7})],
  [-90,170,-260,k=>k.art(A.sandwich,0,0,{scale:2.1,rot:20})],
  [250,-200,-130,k=>k.art(A.gnome,0,60,{scale:1.25,rot:-35})],
  [-240,-210,210,k=>k.art(A.toilet,0,70,{scale:1.1,rot:28})],
  [80,300,380,k=>k.art(A.goose,0,60,{scale:.95,rot:-18})],
  [-600,-150,130,k=>k.art(A.ham,0,30,{scale:1.25,rot:-22})],
  [520,-150,-60,k=>k.art(A.mop,0,150,{scale:.7,rot:50})],
  [-70,-260,60,k=>k.art(A.spoon,0,0,{scale:2.4,rot:70})],
  [180,90,-300,k=>k.art(A.soup,0,0,{scale:1})],
  [215,40,-280,k=>k.art(A.soup,0,0,{scale:.55})],
  [150,30,-330,k=>k.art(A.soup,0,0,{scale:.35})],
  [-420,200,120,k=>k.art(A.wrench,0,0,{scale:1.5,rot:-60})],
  [330,230,-200,k=>k.art(A.lunch,0,0,{scale:1.5,rot:14})],
  [-190,-90,-380,k=>k.art(A.soup,0,0,{scale:.45})],
  [60,-150,400,k=>k.art(A.clip,0,40,{scale:1.2,rot:-44})]
];
const far=Array.from({length:520},(_,i)=>{const a=rnd(i,1)*TAU,v=rnd(i,2)*2-1,q=Math.sqrt(1-v*v);return [Math.cos(a)*q*3200,v*2400,Math.sin(a)*q*3200,.7+rnd(i,3)**3*2.6]});
function orbit(k,{yaw,dist,cy=0,spread=1,freeze,look=[0,0,0]}){
  space(k,{tint:'#141c4a'});
  const ca=Math.cos(yaw),sa=Math.sin(yaw),F=1000;
  const proj=(x,y,z)=>{x-=look[0];y-=look[1];z-=look[2];const X=x*ca-z*sa,Z=x*sa+z*ca,d=dist+Z;return d<160?null:[640+X*F/d,350+(y-cy)*F/d,F/d,d]};
  for(const [x,y,z,r] of far){const X=x*ca-z*sa,Z=x*sa+z*ca;if(Z<-600)continue;const s=1100/(Z+1500);k.ctx.fillStyle='#dfeaff';k.ctx.fillRect(640+X*s,360+y*s,r*1.4,r*1.4)}
  const list=items.map(([x,y,z,draw])=>({p:proj(x*spread,y*spread,z*spread),draw})).filter(i=>i.p);
  const planet=proj(300,1700,2100);if(planet)world(k,planet[0],planet[1],1350*planet[2],{spin:3});
  list.sort((a,b)=>b.p[3]-a.p[3]);
  for(const {p:[x,y,s,d],draw} of list){
    const blur=clamp(Math.abs(d-dist)-190,0,600)*.012,paint=()=>k.layer({x,y,scale:s},()=>k.atTime(freeze,()=>draw(k)));
    blur>2.6?k.plate(paint,{blur}):paint();
  }
}
function lunge(k){
  const u=lt(k,44),e=ease.out(u/3);
  orbit(k,{yaw:-.75,dist:mix(1500,1120,e),spread:mix(1.35,1,e),freeze:44+Math.min(u,3)});
  k.flare(1100,130,{alpha:.4});
}
function bulletTime(k){
  const u=lt(k,47);
  const yaw=k.keys([[47,-.75],[47.5,-.75],[50.6,.85,'inOut'],[52.2,.05,'inOut'],[54.6,-.08,'linear'],[57,-.12,'inOut']]),
    dist=k.keys([[47,1120],[50.2,1500],[53.8,800],[57,1050]]),cy=k.keys([[47,0],[51,-90],[54,0],[57,0]]),
    look=k.keys([[47,[0,0,0]],[50.8,[0,0,0]],[52.4,[330,20,150]],[54.6,[330,20,150]],[56.4,[0,0,0]]]);
  orbit(k,{yaw,dist,cy,freeze:47,look});
  k.flare(640-yaw*620,120,{alpha:.55,color:'#9ac4ff'});
  k.ring(640,350,47,{color:'#cfe4ff',r:900,dur:1.1,width:26});
}
// ---- 11. the anomaly ----
function lintVortex(k,x,y,r,spin){
  k.circle(x,y,r*1.5,k.rad(x,y,r*1.5,'#ff9ae0aa','#7a5cff44','#7a5cff00'));
  for(let i=0;i<150;i++){const q=((rnd(i,1)-k.t*.18)%1+1)%1,a=rnd(i,2)*TAU+q*7+spin,R=r*(.12+q*1.15);
    k.arc(x,y,R,a*57.3,a*57.3+18+rnd(i,3)*30,{stroke:['#ffd9f4','#9ad8ff','#c9a8ff','#ffe39a'][i%4],width:(1.5+rnd(i,4)*6)*(.4+q),alpha:clamp(1.6-q*1.4)})}
  k.circle(x,y,r*.22,k.rad(x,y,r*.22,'#ffffff','#ffffffcc','#c9a8ff00'));
}
function swallow(k){
  const u=lt(k,57),e=ease.in(u/3);space(k);stars(k,{n:240,size:2});
  lintVortex(k,900,300,60+ease.out(u/2)*260,u*2);
  suit(k,'mx',250+u*55,660-u*20,.85,{rot:58+u*4,motion:'point',from:57,emotion:'angry'});
  suit(k,'kx',130+u*80,830-u*40,.8,{rot:38,motion:'float-flail'});
  sock(k,mix(600,900,e),mix(350,300,e),mix(.6,.02,e),{rot:u*u*130,glow:.5});
}
// ---- 12. the passage ----
function knitTunnel(k){
  const u=lt(k,60);k.bg('#120a22');
  const cols=['#fff3da','#c8303a','#fff3da','#e8b23f','#efe2c6','#24406e','#efe2c6','#c8303a'];
  const flow=u*u*.9+u*1.6;
  for(let i=0;i<=22;i++){const z=i-(flow%1),n=i+Math.floor(flow),R=1500/(1+z*.55),cx=640+Math.sin(n*.35+u)*z*9,cy=360+Math.cos(n*.3+u*.7)*z*6;
    k.circle(cx,cy,R,cols[n%8]);
    const c=k.ctx;c.strokeStyle='#3a1a3a66';c.lineWidth=Math.max(1,R*.012);c.beginPath();
    for(let j=0;j<34;j++){const a=j/34*TAU+n*.09+u*.15,p=(q,da)=>[cx+Math.cos(a+da)*R*q,cy+Math.sin(a+da)*R*q];c.moveTo(...p(.985,-.05));c.lineTo(...p(.9,0));c.lineTo(...p(.985,.05))}c.stroke();
    k.circle(cx,cy,R*.8,'#0a041422');
  }
  k.circle(640,360,190,k.rad(640,360,190,'#ffffff','#ffd9a0aa','#ffd9a000'));
  suit(k,'mx',420+Math.sin(u*2)*40,470,.5-u*.04,{rot:u*130,motion:'float-flail'});
  suit(k,'kx',880+Math.cos(u*2)*40,510,.5-u*.04,{rot:-u*170,motion:'celebrate'});
  k.fade(60,60.7,{color:'#fff0f8'});
}
function sockGalaxy(k){
  k.bg(k.rad(640,360,800,'#4a1a6a','#10204a','#03040c'));
  stars(k,{n:200,size:2.4});
  const u=k.t-63;
  for(let i=0;i<10;i++){const q=((i/10+u*.14)%1),a=i*2.4+u*.5,R=40+q*640;
    sock(k,640+Math.cos(a)*R,360+Math.sin(a)*R*.8,.14+q*.8,{rot:a*57+u*40*(i%2?1:-1),colors:i%3===2?THEIRS:KYLE,flip:i%2===0,tag:false})}
}
function passage(k){
  const u=lt(k,63),n=k.t<65?6:k.t<67?8:12;
  const inner=k=>{sockGalaxy(k);if(k.t>=67){for(let i=0;i<3;i++)k.art(A.soup,500+i*170,200+Math.sin(k.t*2+i)*90,{scale:1.2});k.art(A.gnome,760,420,{scale:1.3,rot:k.t*80})}};
  k.kaleido(inner,{n,spin:u*.22,zoom:1.55+Math.sin(u*.9)*.12});
  if(k.t<65.5){k.circle(640,360,110,'#08041899');k.actor('mx',640,520,.55,{feet:false,shadow:false,motion:'float-flail',rot:u*90})}
  else{const s=ease.out(clamp((k.t-65.5)/4));k.circle(640,360,150*s,k.rad(640,360,150*s,'#fff6','#0000'));k.layer({x:640,y:360,rot:u*14,scale:.3+s*.9},()=>sock(k,0,0,1,{glow:.8}))}
  k.bloom(.35,18);
}
function laundryMoons(k){
  const u=lt(k,69);
  const inner=k=>{sockGalaxy(k);k.circle(640,360,230,'#c9d3d8',{stroke:'#1b2229',width:6});k.circle(640,360,190,'#10202a');
    for(let i=0;i<5;i++){const a=k.t*5+i*1.26;sock(k,640+Math.cos(a)*105,360+Math.sin(a)*105,.3,{rot:a*57,colors:i%2?THEIRS:KYLE,tag:false})}
    k.circle(640,360,190,k.rad(560,290,300,'#9fe8ff44','#2a78b811'))};
  k.droste(inner,{x:640,y:360,w:300,n:4,phase:(u*1.3)%1});
  k.fade(70.8,72,{out:true,color:'#000'});
}
// ---- 13. silence ----
function nothing(k){
  k.bg('#000');
  const a=k.p(72.5,73.2)*(1-k.p(74,74.5));
  text(k,'THE OTHER SIDE',640,370,44,{tracking:18,alpha:a});
}
// ---- 14. arrival ----
function arrival(k){
  const u=lt(k,74.8);space(k,{tint:'#2a1248'});
  k.stage3d({x:640,y:mix(430,330,ease.inOut(u/5.2)),z:u*14},[
    {z:2600,draw:k=>{stars(k,{n:520,x0:-1300,y0:-900,w:4000,h:2600,size:2.3});nebula(k,100,500,800,'#aa2a7a33');nebula(k,1400,200,700,'#2a8a9a33')}},
    {z:1100,draw:k=>ship(k,640,mix(-40,285,ease.out(u/5.2)),1.02)},
    {z:900,draw:k=>{suit(k,'mx',430,600,.2,{rot:-8});suit(k,'kx',500,622,.2,{rot:10});tether(k,[430,570],[500,590],40,2)}},
    {z:600,blur:4,draw:k=>k.art(A.capsule,1120,640,{scale:1.5,rot:-24+u*5})}
  ]);
  k.flare(640,mix(-100,310,ease.out(u/5.2)),{color:'#8ff5e4',alpha:.55});
}
function ramp(k){
  k.bg(k.lin(0,0,0,720,'#171030','#3a2a5c','#110c20'));
  k.rr(390,30,500,550,[250,250,10,10],k.rad(640,330,420,'#ffffff','#b8fff0','#3f8f9a'),{stroke:'#8b81b8',width:14});
  k.godrays(640,200,{color:'#c8fff4',alpha:.28,count:11,spread:2.2});
  k.poly([[390,580],[890,580],[1150,720],[130,720]],k.lin(0,580,0,720,'#b8fff0','#453a6e'));
}
function alienEnters(k){
  const u=lt(k,80),s=mix(.8,1.18,ease.inOut(u/3)),y=mix(590,690,ease.inOut(u/3));
  k.cam({zoom:1.02+u*.02},()=>{
    ramp(k);
    k.rim(k=>k.actor('a',640,y,s,{motion:u<2.6?'walk':'auto',emotion:'deadpan',shadow:false}),{color:'#8ff5e4',dx:-9,dy:-4});
    sock(k,640+30*s,y-27*s,.21*s,{colors:THEIRS,tag:false,wave:0});
  });
  k.flare(640,90,{color:'#8ff5e4',alpha:.5});
}
function footInsert(k){
  const u=lt(k,83);
  k.bg(k.lin(0,0,0,720,'#2a1c4c','#6a5a94'));k.rect(0,620,1280,100,'#b8fff0',{alpha:.45});
  k.cam({x:mix(620,690,ease.inOut(u/3)),y:mix(385,420,u/3),zoom:mix(.98,1.08,u/3)},()=>feet(k));
  k.spot([[640,440,760]],{dark:.4});
}
// ---- 15. first contact ----
const alienClose=(k,push=0,x=640)=>{ramp(k);k.spot([[x,300,640]],{dark:.45});k.rim(k=>k.actor('a',x,push?350+345*(2.9+push*1.3):1300,2.9+push*1.3,{emotion:push?'nervous':'deadpan',motion:'auto'}),{color:'#8ff5e4',dx:-12,dy:-5})};
function contactAlien(k){const u=lt(k,86);k.cam({zoom:1+u*.015},()=>alienClose(k))}
function contactMatt(k){
  const u=lt(k,88.8);space(k,{tint:'#2a1248'});stars(k,{n:200,size:2});ship(k,1000,60,.7);
  k.cam({zoom:1.02+u*.03,x:620},()=>{suit(k,'mx',520,1220,2.5,{emotion:'confident',motion:'nod',from:89.5,rot:-3});sock(k,960,420,.6,{flip:true,rot:14})});
}
function contactPlea(k){
  const u=lt(k,91.2);
  k.split([
    {pts:[[0,0],[700,0],[560,720],[0,720]],draw:k=>k.cam({x:930,zoom:1+u*.03},()=>alienClose(k,0,640))},
    {pts:[[700,0],[1280,0],[1280,720],[560,720]],draw:k=>{k.bg(k.lin(0,0,0,720,'#1a2440','#090d1c'));stars(k,{n:100,x0:560,w:760,y0:0,h:720});suit(k,'kx',960,1140,2.3,{emotion:'excited',motion:'think',from:92})}}
  ],{gap:10,color:GOLD});
}
function theQuestion(k){
  const u=lt(k,94.4);space(k,{tint:'#1a2450'});stars(k,{n:220,size:2.2});world(k,120,1180,700,{spin:k.t});
  k.cam({zoom:1+u*.04},()=>suit(k,'kx',660,1270,2.8,{emotion:'warm',motion:'shrug',from:94.6,rot:4}));
  k.flare(1120,140,{alpha:.4});
}
function realisation(k){
  const u=lt(k,97),push=ease.inOut(u/4);
  k.cam({shake:u>2.6?2:0},()=>alienClose(k,.02+push*.8));
  k.letterbox(mix(2.39,3.3,push));
}
// ---- 16. the miracle ----
function eureka(k){
  const u=lt(k,101);space(k,{tint:'#3a1a5a'});
  k.stage3d({x:640,y:360,z:ease.out(u/4)*-10,lens:mix(1150,900,ease.out(u/4))},[
    {z:2400,draw:k=>{stars(k,{n:500,x0:-1300,y0:-900,w:4000,h:2600,size:2.4});
      for(let i=0;i<9;i++){const x=-260+i*230,y=60+rnd(i,4)*260,on=u>.5+i*.22;ship(k,x,y,.09+rnd(i,5)*.07,{lit:on?1:0});if(on)k.burst(x,y,101.5+i*.22,{color:'#ffe39a',r1:90,dur:.8,width:5})}}},
    {z:1300,draw:k=>ship(k,640,110,.62,{lit:u>1.2?1:0})},
    {z:1000,draw:k=>{
      k.godrays(640,230,{color:'#ffe7a8',alpha:.35*k.p(101,102),count:14,spread:TAU,dir:0});
      k.actor('a',640,850,1.05,{motion:'celebrate',from:101,emotion:'excited',feet:false,shadow:false});
      sock(k,640,345-ease.back(clamp(u/.8))*25,.62,{colors:THEIRS,flip:true,glow:.9});
      suit(k,'mx',250,700,.72,{motion:'salute',from:101.5,rot:-6});suit(k,'kx',1040,710,.72,{motion:'celebrate',from:101.2,rot:8});
    }}
  ]);
  k.confetti(102,{x:640,y:200,count:110,power:900,colors:['#ffd23f','#fff3da','#c8303a','#7fd9c8'],dur:3.5});
  const a=k.p(102.4,103);
  k.rect(0,96,1280,104,'#05040ccc',{alpha:a});
  text(k,'NINE THOUSAND YEARS OF WAR: OVER',640,163,48,{tracking:5,fill:GOLD,alpha:a});
  k.flare(640,180,{color:'#ffd9a0',alpha:.55});
}
// ---- 17. home ----
function reunion(k){
  const u=lt(k,105.5),gone=Math.max(0,k.t-108);
  k.cam({zoom:1.02+u*.012},()=>{
    k.plate(()=>k.art(A.airlock,640,720,{scale:1.1}),{blur:4});
    k.rect(0,0,1280,720,'#ffb86622');
    k.actor('m',260,1090,2.2,{emotion:'warm',motion:gone>.8?'surprised':'salute',from:gone>.8?108.8:105.8});
    k.actor('k',640,1110,2.2,{emotion:gone>.8?'deadpan':'warm',motion:gone>.8?'point':'triumphant',from:gone>.8?108.8:106});
    sock(k,900,330,.6,{rot:-6,glow:.6});
    sock(k,1070+gone*gone*14,330-gone*40,.6*Math.max(.25,1-gone*.14),{flip:true,rot:8+gone*gone*14,glow:.6});
  });
  text(k,'the reunion',640,150,38,{italic:true,fill:GOLD,alpha:k.p(106,106.5)*(1-k.p(107.6,108))});
  k.fade(105.5,106.3,{color:'#fff4dc'});
}
function vowAgain(k){
  const u=lt(k,111);space(k,{tint:'#1a2450'});
  k.stage3d({x:640,y:360,z:ease.out(u/2.5)*240},[
    {z:2200,draw:k=>{stars(k,{n:300,size:2.3});world(k,60,1100,700,{spin:k.t})}},
    {z:1000,draw:k=>k.rim(k=>k.actor('m',660,1310,3,{emotion:'confident',motion:'triumphant',from:111}),{color:'#ffcf80',dx:-12,dy:-7})}
  ]);
  k.flare(180,150,{color:'#ffb866',alpha:.8});
}
function credits(k){
  const u=lt(k,113.5);space(k);stars(k,{n:200,size:1.6,x0:0,y0:-u*20,w:1280,h:900});
  sock(k,1090,620-u*130,.4,{rot:u*30,glow:.3});sock(k,190,120+u*120,.3,{rot:-u*40,flip:true,glow:.3});
  k.credits(['THE LEFT SOCK','Commander ........ Matthew','Sock Specialist ........ Kyle','Other Sock ........ also a sock','No socks were washed in the making of this film'],113.5,117.2,{size:36});
}
function trousers(k){
  const u=lt(k,117.2);space(k);stars(k,{n:260,size:2});world(k,640,1320,850,{spin:k.t});
  k.layer({x:mix(420,800,u/2.8),y:300,rot:-25+u*22},()=>{
    k.poly([[-95,-140],[95,-140],[130,150],[52,158],[4,-30],[-48,162],[-128,146]],k.lin(-120,0,120,0,'#3f6aa8','#6f9ad8','#2c4c80'),{stroke:'#10182c',width:5});
    k.rect(-95,-140,190,26,'#2c4c80',{stroke:'#10182c',width:3});k.line([[0,-114],[0,-34]],'#e8c67a',3,{dash:[8,6]});k.rr(-70,-100,44,40,6,null,{stroke:'#e8c67a',width:3,dash:[6,5]});
  });
  k.flare(1100,140,{alpha:.5});
}

const shots=[[0,coldOpen],[4.2,kyleLoss],[7,matthewVow],[10,title],[17,control],[21.5,watching],[26.5,walk],[31.5,briefing],[37.5,spacewalk],[44,lunge],[47,bulletTime],
  [57,swallow],[60,knitTunnel],[63,passage],[69,laundryMoons],[72,nothing],[74.8,arrival],[80,alienEnters],[83,footInsert],[86,contactAlien],[88.8,contactMatt],[91.2,contactPlea],
  [94.4,theQuestion],[97,realisation],[101,eureka],[105.5,reunion],[111,vowAgain],[113.5,credits],[117.2,trousers]];

export default defineFilm({
  id:'the-left-sock',title:'THE LEFT SOCK',tagline:'One small sock for a man.',seconds:120,
  cast:{m:DW.cast.m,k:DW.cast.k,mx:DW.cast.mx,kx:DW.cast.kx,c:DW.cast.c,d:DW.cast.d,u:DW.cast.u,
    a:{name:'The Visitor',emotion:'deadpan',rig:rig('2215_stocky_alien_grey')}},
  lines:[
    {from:4.6,to:6.9,who:'k',text:'That was my left one.'},
    {from:7.4,to:9.8,who:'m',text:'We are going back for it.'},
    {from:18,to:21.2,who:'c',text:'Clear every channel. This is the sock.'},
    {from:22.2,to:25.8,who:null,text:'Nine billion people stopped what they were doing.'},
    {from:32,to:34.3,who:'m',text:'My plan has two phases.'},
    {from:34.6,to:37.3,who:'k',text:'I brought the other one. As bait.'},
    {from:41,to:43.6,who:'m',text:'There it is. Nobody breathe.'},
    {from:52,to:55.2,who:'k',text:'Is this a bad time for lunch?'},
    {from:57.3,to:59.6,who:'m',text:'Follow that sock!'},
    {from:86.2,to:88.6,who:'a',text:'We also have only one.'},
    {from:89,to:91,who:'m',text:'Then you understand.'},
    {from:91.3,to:94.2,who:'a',text:'We have searched nine thousand years.'},
    {from:94.6,to:96.8,who:'k',text:'Did you check behind the machine?'},
    {from:99.2,to:101,who:'a',text:'...behind the what.'},
    {from:108.6,to:110.9,who:'k',text:'That was the other one.'},
    {from:111.2,to:113.5,who:'m',text:'We are going back for it.'},
    {from:117.5,to:119.9,who:'m',text:'Kyle. Where are your trousers?'}
  ],
  draw(k){
    k.captionStyle={y:654,size:31,accent:GOLD,bg:'#000000a0'};
    let shot=coldOpen,from=0;for(const [a,f] of shots)if(k.t>=a){shot=f;from=a}
    shot(k);
    if(from!==72){
      const passage=from>=60&&from<72;
      if(!passage)k.grade(from>=101&&from<113.5?'golden':'tealOrange',.32);
      k.grain(.09);
      if(from!==113.5&&from!==97)k.letterbox(passage?mix(2.39,16/9,clamp((k.t-60)/2)):2.39);
    }
  },
  sound(s){
    const q=(r,t,o)=>s.q(r,t,o);
    // cold open: near-silence, one low pipe
    s.bed('sub_hull_hum',0,10,.14);
    s.music({bpm:60,melody:[{voice:'organ',notes:'D2+A2:16 D2+A2:16 D2+A2:8',gain:.5}]},{from:0.6,to:9.9,gain:.2,fadeIn:2});
    q('commercial_whoosh_out',.4,{gain:.18,rate:.5});q('commercial_sparkle',2.4,{gain:.12,rate:.7});
    q('riser_short',8.4,{gain:.35});
    // main theme
    s.music({bpm:60,chords:'Dm Bb F C',drums:{boom:'X...............',crash:'x..............................................................'},
      parts:[{voice:'organ',mode:'chord',pattern:'x...............',length:16,octave:3,gain:.45},{voice:'strings',mode:'arp',pattern:'x.x.x.x.',octave:4,gain:.22,length:2},{voice:'bass',mode:'root',octave:1,pattern:'x.......x.......',length:8,gain:.5}],
      melody:[{voice:'choir',notes:'D4:8 A4:8 G4:4 F4:4 D4:8 C4:8 F4:8 E4:8 G4:8',gain:.75,loop:true}]},{from:10,to:21.4,gain:.62,fadeOut:.5});
    q('impact_boom',10,{gain:.4});q('impact_boom',17,{gain:.18,rate:.8});q('sonar_ping',18,{gain:.2});q('sonar_ping',20.6,{gain:.2});q('keyboard_typing',17.1,{gain:.3});
    // the world, the walk: a march
    s.music({bpm:96,chords:'Dm C Bb A',drums:{tom:'X..x..x.X..x.xxx',boom:'x...............'},
      parts:[{voice:'brass',mode:'chord',pattern:'x.....x.x.......',octave:3,length:3,gain:.3},{voice:'bass',mode:'root',octave:2,pattern:'x.xx.xx.',gain:.4},{voice:'strings',mode:'chord',pattern:'x...............',octave:4,length:16,gain:.22}],
      melody:[{voice:'choir',notes:'D4:6 D4:2 F4:8 E4:6 E4:2 G4:8 F4:6 F4:2 A4:8 A4:16',gain:.6,loop:true}]},{from:21.5,to:31.4,gain:.52,fadeIn:.4,fadeOut:.2});
    for(const t of [21.5,21.75,22,22.25])q('commercial_whoosh_in',t,{gain:.2});
    for(let t=26.6;t<31;t+=.72)q('footstep_metal',t,{gain:.35,rate:.7});
    q('impact_thud',26.5,{gain:.4});
    // briefing: thoughtful
    s.music({bpm:90,chords:'Dm Gm',parts:[{voice:'marimba',mode:'arp',pattern:'x..x..x.',octave:4,gain:.4},{voice:'bass',mode:'root',octave:2,pattern:'x.......',length:4}]},{from:31.5,to:34.4,gain:.35});
    q('paper_rustle',31.6,{gain:.3});q('commercial_pop',32.9,{gain:.3});q('station_game_show_stinger',34.55,{gain:.3,rate:.8});q('goose_honk',36.6,{gain:.16});
    // spacewalk: vast
    s.bed('sub_hull_hum',37.4,57,.12);
    s.music({bpm:60,chords:'Bb F Gm Dm',parts:[{voice:'pad',mode:'chord',pattern:'x...............',octave:3,length:16,gain:.5},{voice:'bell',mode:'arp',pattern:'x.......x.......',octave:5,gain:.18}],
      melody:[{voice:'strings',notes:'F4:16 A4:16',gain:.5,loop:true}]},{from:37.5,to:44,gain:.45,fadeIn:.6,fadeOut:.4});
    q('riser_long',43,{gain:.32});q('whoosh_fast',44.1,{gain:.4});q('fabric_rustle',44.4,{gain:.3});
    // bullet time: everything stops, then a choir holds its breath
    q('sub_drop',47,{gain:.45});
    s.music({bpm:60,melody:[{voice:'choir',notes:'D4+A4:16 F4+C5:16 E4+Bb4:8',gain:.6},{voice:'sub',notes:'D2:32 C#2:8',gain:.35}]},{from:48,to:56.9,gain:.4,fadeIn:1.5,fadeOut:.3});
    q('whoosh_slow',47.6,{gain:.3,rate:.6});q('whoosh_slow',53.9,{gain:.3,rate:.7});q('plate_clink',50.2,{gain:.14,rate:.6});
    q('reverse_swell',55.5,{gain:.45});q('water_blast',57,{gain:.22,rate:.6});q('riser_long',56.8,{gain:.35});
    // the passage: the organ lets go
    s.music({bpm:120,chords:'Dm Bb Gm A Dm F C A',beatsPerChord:2,drums:{boom:'X.......x.......',open:'..x...x...x...x.'},
      parts:[{voice:'organ',mode:'arp',pattern:'xxxxxxxxxxxxxxxx',octave:4,gain:.34},{voice:'organ',mode:'chord',pattern:'x.......',octave:3,length:8,gain:.3},{voice:'bass',mode:'root',octave:1,pattern:'x...x...',length:4}],
      melody:[{voice:'choir',notes:'A4:16 Bb4:16 D5:16 C#5:16 F5:16 A5:16',gain:.6}]},{from:60,to:71.8,gain:.58,fadeOut:1.2});
    q('impact_boom',60,{gain:.35});q('commercial_sparkle',63,{gain:.3});q('commercial_sparkle',65.5,{gain:.35,rate:.7});q('commercial_sparkle',67,{gain:.3,rate:1.2});q('dishwasher_hum',69,{gain:.2,to:72});
    // silence, then them
    q('sonar_ping',72.6,{gain:.14,rate:.5});
    s.music({bpm:60,chords:'Cm Ab Eb G',drums:{boom:'X...............'},parts:[{voice:'brass',mode:'chord',pattern:'x...............',octave:2,length:16,gain:.5},{voice:'choir',mode:'chord',pattern:'x...............',octave:3,length:16,gain:.35},{voice:'sub',mode:'root',octave:1,pattern:'x...............',length:16,gain:.5}]},{from:74.8,to:83,gain:.55,fadeOut:.6});
    q('hull_groan',74.9,{gain:.3,rate:.7});q('reverse_swell',78.6,{gain:.22});q('gameshow_door_open',79.7,{gain:.2,rate:.6});
    for(let t=80.2;t<82.6;t+=.6)q('footstep_tile',t,{gain:.3,rate:.7});
    s.bed('sub_hull_hum',83,101,.12);
    q('music_suspense_stab',83.2,{gain:.16,rate:.7});q('commercial_sparkle',84.6,{gain:.25,rate:.6});
    s.music({bpm:60,chords:'F Am Bb C',parts:[{voice:'pad',mode:'chord',pattern:'x...............',octave:3,length:16,gain:.5}],melody:[{voice:'bell',notes:'C5:8 A4:8 D5:8 C5:8 F5:16',gain:.3}]},{from:86,to:94.3,gain:.36,fadeIn:.8,fadeOut:.1});
    // silence after the question
    q('clipboard_clack',94.4,{gain:.15});
    q('riser_long',97.4,{gain:.35});q('riser_short',99.6,{gain:.3});
    // the miracle
    s.music({bpm:72,chords:'D G A D',drums:{boom:'X.......x.......',crash:'x...............................',tom:'............x.xx'},
      parts:[{voice:'organ',mode:'chord',pattern:'x...............',octave:3,length:16,gain:.5},{voice:'choir',mode:'chord',pattern:'x.......',octave:4,length:8,gain:.35},{voice:'bell',mode:'arp',pattern:'x.x.x.x.',octave:5,gain:.2},{voice:'bass',mode:'root',octave:1,pattern:'x.......',length:8}],
      melody:[{voice:'brass',notes:'D4:8 A4:8 G4:4 F#4:4 E4:8 F#4:8 A4:8 D5:16',gain:.6}]},{from:101,to:108.4,gain:.64,fadeOut:.15});
    q('impact_boom',101,{gain:.4});q('crowd_cheer',101.8,{gain:.3});q('firework_burst',102,{gain:.25});q('firework_burst',103.1,{gain:.2,pan:.4});
    q('commercial_whoosh_out',108.1,{gain:.3,rate:.6});
    s.music({bpm:60,chords:'Dm Bb',drums:{boom:'X...............'},parts:[{voice:'organ',mode:'chord',pattern:'x...............',octave:3,length:16,gain:.5}],melody:[{voice:'choir',notes:'D4:4 A4:12',gain:.8}]},{from:111,to:113.5,gain:.55});
    q('impact_boom',111,{gain:.3});
    s.music({bpm:96,chords:'D G D A D',beatsPerChord:2,parts:[{voice:'organ',mode:'chord',pattern:'x.......',octave:3,length:8,gain:.4},{voice:'bass',mode:'root',octave:2,pattern:'x...x...'}],
      melody:[{voice:'whistle',notes:'D5:4 A5:4 G5:2 F#5:2 E5:4 D5:8',gain:.4}]},{from:113.5,to:117.1,gain:.45});
    s.bed('sub_hull_hum',117.2,120,.12);
    s.music({bpm:60,melody:[{voice:'organ',notes:'D3+A3+F#4:8',gain:.6}]},{from:119.2,to:120,gain:.35});
    q('commercial_pop',117.3,{gain:.25,rate:.6});
  }
});
