// THE LAST MUFFIN: an ink-wash duel with baguettes that lasts forty years.
import {defineFilm,ease,mix,clamp} from '../cine.mjs';
import * as W from '../../shows/nobody-asked/world.mjs';
import {asset,place} from '../../assets/index.mjs';
import {INK,RED,PAPER,inkPass,brush,mountains,tree,drift,baguette,headband,elderBeard,seal,boulder,ripples} from './last-muffin-art.mjs';

const WHO={m:RED,k:'#1d1a18'};
// ---- shared staging ----
// A duellist: actor gripping a baguette, plus (after the ink pass) a headband and beard at the same transform.
function fighter(k,id,x,y,s,{rot=0,flip=false,sword=28,motion='carry',from=0,emotion,half=false,bread=true,bx=0,by=-252,sil}={}){
  const d=flip?-1:1;
  k.layer({x,y,rot},()=>{
    const draw=()=>{k.actor(id,0,0,s,{motion,from,flip,emotion,shadow:false});if(bread)k.layer({scale:s},()=>baguette(k,bx*d,by,{rot:sword*d,half,color:false}))};
    if(sil)k.plate(draw,{silhouette:sil});else draw();
  });
}
function extras(k,id,x,y,s,{rot=0,flip=false,old=0,sword=28,half=false,bread=true,bx=0,by=-252}={}){
  const d=flip?-1:1;
  k.layer({x,y,rot,scale:s},()=>{if(bread){baguette(k,bx*d,by,{rot:sword*d,half});k.circle((bx-9)*d,by+18,13,'#c99a78',{stroke:INK,width:2.5});k.circle((bx+9)*d,by+34,13,'#c99a78',{stroke:INK,width:2.5})}headband(k,WHO[id],-d);elderBeard(k,old)});
}
function pair(k,list,{before,contrast,mid}={}){
  before?.();k.rect(0,0,1280,720,PAPER,{alpha:.2});for(const f of list)fighter(k,...f);mid?.();inkPass(k,{contrast});for(const f of list)extras(k,...f);
}
const shadowBlob=(k,x,y,w)=>k.ellipse(x,y,w,w*.14,INK,{alpha:.25});
const meadow=(k,alpha=.6)=>k.layer({alpha},()=>place(k,'set.watercolour-meadow'));
const ground=(k,y=640,snow=false)=>{if(snow)k.poly([[-1200,y],[300,y-22],[800,y+6],[2500,y-18],[2500,1200],[-1200,1200]],'#fbfaf6');brush(k,[[-900,y+8],[-60,y+4],[300,y-18],[700,y+10],[1340,y-8],[2200,y]],14,{seed:9})};
const muffin=(k,x,y,s=1,o={})=>{k.circle(x,y-50*s,100*s,k.rad(x,y-50*s,100*s,'#ffd36a66','#ffd36a00'));place(k,'prop.glowing-muffin',x,y,{scale:s,glow:false,...o})};
const stone=(k,x,y,s=1,o)=>{boulder(k,x,y,s);place(k,'prop.velvet-cushion',x,y-50*s,{scale:s*1.1});muffin(k,x,y-74*s,s,o)};
const snail=(k,x,y,s=1,{band=false,flip=false}={})=>{const squash=1+Math.sin(k.t*3)*.05;k.layer({x,y,sx:squash*s,sy:s/squash},()=>{place(k,'creature.snail',0,0,{flip});if(band){k.line([[30,-68],[66,-64]],RED,10);brush(k,[[30,-68],[6,-86+Math.sin(k.t*6)*5],[-16,-80]],9,{color:RED,dry:false})}})};
const word=(k,text,x,y,size,at,{rot=-6,color=INK}={})=>{const u=k.p(at,at+.25,'back');if(k.t<at)return;k.text(text,x,y,{size:size*u,font:'Utopia',italic:true,weight:700,fill:color,rot,stroke:PAPER,width:12})};
const tag=(k,text,sub,x,y,at)=>{const u=k.p(at,at+.5,'expoOut');if(k.t<at)return;k.layer({x,y,alpha:u},()=>{brush(k,[[-190,0],[0,-8],[190,-2]],70,{u:k.p(at,at+.4),dry:true});k.text(text,0,6,{size:34,font:'Utopia',weight:700,fill:PAPER,tracking:5});k.text(sub,0,58,{size:28,font:'Lora',italic:true,weight:400,fill:INK,stroke:PAPER,width:5})})};

// ---- 0-3.5: the object ----
function opening(k){
  const z=mix(1.75,2.15,k.p(0,3.5,'linear'));
  k.cam({x:640,y:440,zoom:z},()=>{mountains(k,{y:520});tree(k,210,640,1,'spring');ground(k,640);boulder(k,640,600);inkPass(k);place(k,'prop.velvet-cushion',640,550,{scale:1.1});muffin(k,640,526,1.15)});
  // one petal falls and lands on it
  const u=k.p(.2,2.4,'out'),px=mix(980,655,u)+Math.sin(u*11)*50*(1-u),py=mix(-20,192,u);
  k.layer({x:px,y:py,rot:u*500,sy:.4+Math.abs(Math.sin(u*9))*.6},()=>k.ellipse(0,0,26,15,'#f4c9c4',{stroke:INK,width:2.5}));
  drift(k,'petal',{count:10});
}
// ---- 3.5-7: two swordsmen, eyes only ----
function eyes(k){
  k.bg(INK);
  const band=(id,y0,flip,at,dx)=>{if(k.t<at)return;const slide=(1-k.p(at,at+.35,'expoOut'))*(flip?1300:-1300),push=k.p(at,7,'linear')*40*(flip?-1:1);
    k.layer({x:slide,clip:[0,y0,1280,290]},()=>{k.rect(0,y0,1280,290,'#c9c2b2');const s=5.2,x=dx+push,y=y0+145+362*s;k.actor(id,x,y,s,{flip,emotion:'suspicious',shadow:false});
      inkPass(k,{contrast:.5});k.layer({x,y,scale:s},()=>headband(k,WHO[id],flip?1:-1))})};
  band('m',30,false,3.55,520);band('k',400,true,4.2,760);
  brush(k,[[-20,360],[500,348],[1300,366]],42,{color:'#000',u:k.p(3.6,4)});
}
// ---- 7-10: title ----
function title(k){
  k.bg(PAPER);mountains(k,{y:600,seed:6});inkPass(k,{contrast:0});
  brush(k,[[120,300],[420,262],[860,280],[1180,236]],190,{u:k.p(7.05,7.7,'inOut')});
  k.kinetic('THE LAST MUFFIN',640,304,{start:7.6,stagger:.05,by:'char',style:'slam',size:96,font:'Utopia',weight:700,fill:PAPER,tracking:4,maxWidth:1100});
  const cross=k.p(8,8.5,'back');baguette(k,mix(-100,520,cross),520,{rot:58,len:250});baguette(k,mix(1380,760,cross),520,{rot:-58,len:250});
  if(k.t>8.7){const s=mix(3,1.1,k.p(8.7,8.9,'expoIn'));seal(k,1090,400,s)}
}
// ---- 10-18: spring standoff ----
function spring(k){
  const z=mix(1,1.09,k.p(10,18,'inOut'));
  k.cam({x:640,y:370,zoom:z,shake:0},()=>{
    const draw=k.t>16.6?k.p(16.6,17,'back'):0;
    pair(k,[['m',250,645,1.08,{sword:mix(150,32,draw),bread:k.t>16.6,motion:k.t>16.6?'carry':'auto',emotion:'confident'}],['k',1040,645,1.08,{flip:true,sword:mix(150,32,draw),bread:k.t>16.6,motion:k.t>16.6?'carry':'auto',emotion:'excited'}]],
      {before:()=>{meadow(k);mountains(k,{y:470});tree(k,85,640,1.12,'spring');ground(k);shadowBlob(k,250,645,110);shadowBlob(k,1040,645,110)}});
    stone(k,645,625,.85);
    snail(k,mix(70,190,k.p(10,18,'linear')),668,.95);
  });
  k.ctx.save();k.ctx.globalCompositeOperation='multiply';k.circle(1010,120,70,RED,{alpha:.85});k.ctx.restore();
  drift(k,'petal',{count:34});
  tag(k,'SPRING','the first morning',1010,230,10.4);
}
// ---- 18-23: triptych ----
function triptych(k){
  k.bg(INK);
  const panels=[[18.1,[[0,0],[470,0],[390,720],[0,720]],()=>face(k,'m',215,false,'Matthew','SOURDOUGH SCHOOL',20)],
    [19.3,[[890,0],[1280,0],[1280,720],[810,720]],()=>face(k,'k',1065,true,'Kyle','CROUTON SCHOOL',21.5)],
    [18.7,[[482,0],[878,0],[798,720],[402,720]],()=>{k.bg(PAPER);const z=mix(2.4,3.5,k.p(18.7,23,'linear'));k.rays(640,360,'#00000010',{count:30,speed:.02});inkPass(k,{contrast:0});muffin(k,640,360+55*z*1.0,z)}]];
  for(const [at,pts,fn] of panels){if(k.t<at)continue;const u=k.p(at,at+.25,'expoOut');k.layer({y:(1-u)*-720},()=>k.split([{pts,draw:fn}],{gap:10,color:INK}))}
  function face(k,id,x,flip,name,school,at){
    k.bg('#cfc8b8');const s=mix(2.5,2.9,k.p(18,23,'linear')),y=300+355*s;
    mountains(k,{y:560,seed:flip?8:2});k.actor(id,x,y,s,{flip,shadow:false,emotion:k.t>at?'angry':'suspicious',motion:'carry'});inkPass(k);k.layer({x,y,scale:s},()=>headband(k,WHO[id],flip?1:-1));
    if(k.t>at){const u=k.p(at,at+.3,'back');k.layer({x,y:560,scale:u},()=>{brush(k,[[-190,0],[190,-10]],76);k.text(school,0,4,{size:28,font:'Utopia',weight:700,fill:PAPER,max:330})})}
  }
}
// ---- 23-28: the first clash, with bullet time ----
function clashActors(k,T){
  const u=ease.in(clamp((T-23.4)/1.1)),after=ease.out(clamp((T-26.4)/1.2));
  const mx=mix(mix(120,545,u),1080,after),kx=mix(mix(1160,735,u),200,after),lift=Math.sin(u*Math.PI*.55)*130*(1-after)+Math.sin(after*Math.PI)*150;
  const sw=mix(-30,44,clamp((T-24)/.5));
  return [['m',mx,660-lift,1,{rot:mix(0,14,u)*(1-after),sword:sw,flip:after>.6}],['k',kx,660-lift,1,{rot:mix(0,-14,u)*(1-after),flip:after<=.6,sword:sw}]];
}
function clash(k){
  const hit=24.5,frozen=k.t>=hit&&k.t<26.4,T=frozen?hit:k.t,b=clamp((k.t-hit)/1.9);
  const zoom=frozen?mix(1.15,1.75,ease.inOut(b)):1.05,rot=frozen?mix(-11,9,ease.inOut(b)):0;
  k.cam({x:640,y:frozen?mix(360,300,ease.inOut(b)):360,zoom,rot,shake:k.t>=26.4&&k.t<26.7?12:0},()=>{
    k.bg(PAPER);mountains(k,{y:560,seed:4,dx:frozen?b*-90:0,width:1280});ground(k,665);inkPass(k,{contrast:0});
    k.ctx.save();k.ctx.globalCompositeOperation='multiply';k.circle(640,290,230,RED);k.ctx.restore();
    const list=clashActors(k,T);for(const [id,x,y,s,o] of list)fighter(k,id,x,y,s,{...o,sil:INK});
    for(const [id,x,y,s,o] of list)extras(k,id,x,y,s,o);
    if(k.t>=hit){const a=k.t<26.4?.12+b*.25:k.t-26.4+.5;for(let i=0;i<46;i++){const g=k.rnd(i,1)*Math.PI*2,v=(90+k.rnd(i,2)*420)*ease.out(clamp(a));k.layer({x:640+Math.cos(g)*v,y:330+Math.sin(g)*v*.7+(k.t>26.4?(k.t-26.4)**2*500:0),rot:i*40+b*90},()=>k.poly([[-8,-4],[3,-9],[10,3],[-3,8]],'#e6b05e',{stroke:INK,width:2}))}}
  });
  if(k.t<hit)asset('shot.speed-lines').run(k,{start:23.4,end:hit,mode:'side',color:INK,count:40});
  if(frozen){asset('shot.speed-lines').run(k,{start:hit,end:hit+.4,x:640,y:330,color:INK});word(k,'KRONCH',970,190,124,24.55,{rot:8});}
  if(k.t<23.8){word(k,'HAAA!',300,170,70,23)}
}
// ---- 28-36: summer rain, multiplane ----
function summer(k){
  const beat=Math.floor((k.t-28)*2),q=(k.t-28)*2-beat,swing=beat%2?mix(10,58,ease.expoOut(q)):mix(58,10,ease.expoOut(q));
  const fighting=k.t<31.2,lean=fighting?(beat%2?7:-3):0,sw=fighting?swing:mix(swing,150,k.p(31.2,32,'inOut'));
  const cx=mix(560,700,k.p(28,36,'inOut')),focus=k.keys([[28,620],[29.2,1000]]);
  const M=['m',mix(360,400,k.p(28,31,'linear')),650,1.05,{rot:lean,sword:sw}],K=['k',mix(920,880,k.p(28,31,'linear')),650,1.05,{rot:-lean,flip:true,sword:sw}];
  k.bg(PAPER);
  k.stage3d({x:cx,y:360,z:mix(-60,90,k.p(28,36)),focus,aperture:16},[
    {z:2000,draw:k=>{k.layer({x:640,y:360,scale:2.3},()=>k.layer({x:-640,y:-360,alpha:.8},()=>place(k,'set.cloud-filled-sky')));mountains(k,{y:500,seed:11})}},
    {z:1250,draw:k=>{tree(k,1120,660,1.15,'summer',{flip:true,seed:7})}},
    {z:1000,draw:k=>{ground(k,655);k.reflection(()=>{fighter(k,...M);fighter(k,...K)},{y:655,alpha:.25,blur:3});fighter(k,...M);fighter(k,...K);ripples(k,{y:668})}},
    {z:620,draw:k=>{for(let i=0;i<9;i++){const x=200+i*26+(i>4?680:0),sw=Math.sin(k.t*2+i)*14;brush(k,[[x,830],[x+sw*.4,640-(i%3)*40],[x+sw*2,520-(i%4)*30]],18,{seed:i})}}}
  ]);
  inkPass(k,{contrast:.35});
  // accents redrawn through the same camera
  k.stage3d({x:cx,y:360,z:mix(-60,90,k.p(28,36)),focus,aperture:0},[{z:1000,draw:k=>{extras(k,...M);extras(k,...K);
    boulder(k,645,620,.5);muffin(k,645,583,.5);const u=k.p(33.6,34.4,'back');if(k.t>33.6){k.layer({x:690,y:588,rot:-12,scale:u*.85},()=>place(k,'prop.clear-umbrella',0,0))}snail(k,mix(150,270,k.p(28,36,'linear')),656,.9)}}]);
  asset('shot.rain').run(k,{count:150,color:'#2a2622',alpha:.5,wind:-260,floor:690});
  const hitN=Math.floor(k.t-28.4);if(fighting&&hitN>=0&&hitN<3)word(k,['TOK','TAK','CHOK'][hitN],640+(hitN%2?90:-90),150+hitN*25,58,28.4+hitN,{rot:hitN%2?9:-9});
  tag(k,'SUMMER','the rainy afternoon',1040,120,28.3);
}
// ---- 36-52: forty years on one handscroll ----
const STOPS=[
  {at:0,season:'autumn',label:'AUTUMN',sub:'year one',old:0},
  {at:1000,season:'winter',label:'WINTER',sub:'year one',old:0},
  {at:2000,season:'spring',label:'SPRING',sub:'year nine',old:.25},
  {at:3000,season:'summer',label:'SUMMER',sub:'year twenty-three',old:.6},
  {at:4000,season:'winter',label:'WINTER',sub:'year forty',old:1}
];
function scroll(k){
  // the camera rolls on, pausing a little at each year
  const x=k.keys([[36,640],[37.6,720],[39.6,1620],[40.8,1720],[42.8,2620],[43.8,2720],[45.8,3620],[46.8,3720],[48.6,4620],[49.6,4660],[52,5300]]);
  k.bg(PAPER);
  const vis=(a,m=800)=>Math.abs(a-x)<640+m;
  const beat=Math.floor(k.t*2.5),q=ease.expoOut(k.t*2.5-beat);
  const fighters=[];
  STOPS.forEach((st,i)=>{const X=st.at+640;if(!vis(X,500))return;const v=(beat+i)%2,sw=v?mix(8,56,q):mix(56,8,q),h=i===1?-70:0;
    const poses=[[[-230,0,8],[230,0,-8]],[[-190,h,16],[250,0,-4]],[[-260,0,-6],[190,-60,-18]],[[-170,0,12],[170,0,-12]],[[-250,0,5],[250,0,-5]]][i];
    fighters.push(['m',X+poses[0][0],615+poses[0][1],.92,{rot:poses[0][2],sword:sw,old:st.old}],['k',X+poses[1][0],615+poses[1][1],.92,{rot:poses[1][2],flip:true,sword:sw,old:st.old}])});
  const cam={x,y:360};
  k.cam(cam,()=>{
    mountains(k,{y:500,seed:13,width:6600,dx:(x-640)*.25});
    STOPS.forEach((st,i)=>{if(!vis(st.at+640,900))return;tree(k,st.at+(i%2?1010:200),625,.82,st.season,{seed:i+3,flip:!!(i%2)});
      if(st.season==='winter'){k.ellipse(st.at+640,660,520,44,'#ffffff')}});
    brush(k,Array.from({length:14},(_,i)=>[-200+i*500,632+(i%2)*12]),13,{dry:false,seed:4});
    for(const f of fighters)fighter(k,...f);
  });
  inkPass(k,{contrast:.35});
  k.cam(cam,()=>{
    for(const f of fighters)extras(k,...f);
    // the muffin waits at the far end; the snail has been walking the whole way
    if(vis(5740,300))stone(k,5740,625,.8);
    const sx=x+k.keys([[36,-500],[52,330]],'linear');snail(k,Math.min(sx,5560),608,1.1);
    STOPS.forEach((st,i)=>{const X=st.at+640;if(!vis(X,300))return;k.layer({x:X,y:128},()=>{brush(k,[[-165,0],[0,-9],[165,-3]],66,{seed:i+2});k.text(st.label,0,4,{size:34,font:'Utopia',weight:700,fill:PAPER,tracking:6});k.text(st.sub,0,56,{size:25,font:'Lora',italic:true,weight:400,fill:INK,stroke:PAPER,width:6})});seal(k,X+212,128,.55);
      if(st.season==='spring')for(let j=0;j<14;j++){const u=(k.t*.2+k.rnd(j,3))%1;k.ellipse(st.at+k.rnd(j,4)*1100,u*600,9,6,'#f6cdc8',{stroke:INK,width:1.5})}
      if(st.season==='autumn')for(let j=0;j<18;j++){const u=(k.t*.22+k.rnd(j,3))%1;k.star(st.at+k.rnd(j,4)*1100,u*620,13,'#a5521f',{rot:u*400})}
      if(st.season==='winter')for(let j=0;j<50;j++){const u=(k.t*.15+k.rnd(j,3))%1;k.circle(st.at+k.rnd(j,4)*1100,u*640,4+k.rnd(j,5)*4,'#fff',{stroke:'#777',width:1})}
      if(st.season==='summer')for(let j=0;j<6;j++){const bx=st.at+300+k.rnd(j,4)*700+Math.sin(k.t*2+j)*50,by=280+k.rnd(j,5)*250+Math.cos(k.t*3+j)*30;k.line([[bx-18,by],[bx+18,by]],INK,3);k.ellipse(bx-7,by-5,11,5,'#fff9',{stroke:INK,width:1.5});k.ellipse(bx+7,by-5,11,5,'#fff9',{stroke:INK,width:1.5})}
    });
  });
  // silk mounting and rollers
  for(const y of [0,688]){k.rect(0,y,1280,32,'#3a2b26');for(let i=-1;i<23;i++){const px=i*62-(x%62);k.poly([[px,y+16],[px+14,y+6],[px+28,y+16],[px+14,y+26]],null,{stroke:'#c9a86a',width:2})}}
  k.rect(0,32,1280,6,'#c9a86a');k.rect(0,682,1280,6,'#c9a86a');
  const roll=(px)=>{k.rr(px-30,-10,60,740,26,k.lin(px-30,0,px+30,0,'#2a1d16','#9a6a44','#2a1d16'),{stroke:INK,width:3})};
  if(x<900)roll(640-x-20);if(x>5000)roll(6000-x+620);
}
// ---- 52-60: the final strike ----
function finalWide(k){
  const z=k.keys([[52,1],[56.8,1.12],[57.4,1]]);
  k.cam({x:640,y:390,zoom:z},()=>{
    pair(k,[['m',230,650,1,{old:1,sword:k.t>56?-20:32,rot:k.t>57?-6:0,emotion:'angry'}],['k',1050,650,1,{old:1,flip:true,sword:k.t>56?-20:32,rot:k.t>57?6:0,emotion:'angry'}]],
      {before:()=>{k.bg(PAPER);mountains(k,{y:500,seed:17,snow:true});tree(k,1180,645,1,'winter',{flip:true});ground(k,645,true)}});
    stone(k,640,640,.62);snail(k,mix(330,455,k.p(52,57.5,'linear')),640,.95);
  });
  asset('shot.snowfall').run(k,{count:120,color:'#8f897e'});
  tag(k,'WINTER','the last evening',640,130,52.2);
}
function strike(k){
  const u=ease.expoIn(clamp((k.t-57.5)/.9)),past=k.t>=58.4;
  const mx=past?1010:mix(120,600,u),kx=past?270:mix(1160,680,u);
  const list=[['m',mx,660,1,{old:1,sword:past?100:40,rot:past?12:18}],['k',kx,660,1,{old:1,flip:!past?true:false,sword:past?100:40,rot:past?-12:-18}]];
  k.bg(past?'#fbf8ef':PAPER);
  if(!past){mountains(k,{y:520,seed:17,snow:true});ground(k,665,true)}else brush(k,[[-40,668],[1320,660]],10);
  inkPass(k,{contrast:0});
  if(past){k.ctx.save();k.ctx.globalCompositeOperation='multiply';k.circle(640,300,190,RED,{alpha:.9});k.ctx.restore()}
  for(const [id,x,y,s,o] of list)fighter(k,id,x,y,s,{...o,sil:INK});
  for(const [id,x,y,s,o] of list)extras(k,id,x,y,s,o);
  if(!past)asset('shot.speed-lines').run(k,{start:57.5,end:58.4,mode:'side',color:INK,count:60});
  if(past){brush(k,[[60,520],[500,370],[1230,170]],26,{u:k.p(58.4,58.55,'linear'),color:k.t<58.9?RED:INK,alpha:1-k.p(59,60)});
    // snow hangs in the air, not daring to fall
    for(let i=0;i<60;i++)k.circle(k.rnd(i,1)*1280,k.rnd(i,2)*640,3+k.rnd(i,3)*4,'#fff',{stroke:'#777',width:1})}
  k.letterbox(mix(1.78,2.6,k.p(58.4,58.8)),INK);
}
// ---- 60-66: the breads give way ----
function aftermath(k){
  const kb=k.t>61.2,mb=k.t>62.3,drop=(at)=>clamp((k.t-at)/.55);
  const panel=(id,x,flip,broke,at)=>{
    const s=1.75,y=930,rot=broke?(flip?-1:1)*k.p(at+.6,at+1.4)*5:0,o={old:1,flip,sword:58,half:broke,rot,emotion:broke?'exhausted':'confident'};
    pair(k,[[id,x,y,s,o]],{before:()=>{k.bg(PAPER);mountains(k,{y:520,seed:flip?19:21,snow:true});ground(k,690,true)},contrast:.3});
    if(broke){const u=drop(at),d=flip?-1:1;k.layer({x:x+d*(190+u*40),y:mix(360,585,ease.in(u)),rot:d*(58+u*150)},()=>baguette(k,0,80,{half:true,len:300,w:44}));if(u>=1)k.burst(x+d*230,585,at+.55,{color:INK})}
    asset('shot.snowfall').run(k,{count:50,color:'#8f897e'});
  };
  // each man sees his own bread go, back to back across a split
  k.split([{pts:[[0,0],[676,0],[604,720],[0,720]],draw:()=>panel('m',330,false,mb,62.3)},{pts:[[676,0],[1280,0],[1280,720],[604,720]],draw:()=>panel('k',950,true,kb,61.2)}],{gap:14,color:INK});
}
// ---- 66-70.5: who is eating it ----
function reveal(k){
  const u=k.p(66.2,68.4,'inOut'),v=k.vertigo(u,{from:1100,to:430});
  k.bg(PAPER);
  k.stage3d({x:640,y:420,...v,aperture:0},[
    {z:2100,draw:k=>k.layer({x:640,y:420,scale:2.6},()=>k.layer({x:-640,y:-420},()=>{mountains(k,{y:500,seed:23,snow:true});tree(k,190,640,1,'winter');tree(k,1090,640,1,'winter',{flip:true});ground(k,640,true)}))},
    {z:1000,draw:k=>boulder(k,640,640,1.3)}
  ]);
  inkPass(k,{contrast:.3});
  place(k,'prop.velvet-cushion',640,575,{scale:1.6});k.ctx.save();for(const [bx,by,r] of [[726,362,42],[696,316,32],[738,408,24]]){k.ctx.beginPath();k.ctx.rect(0,0,1280,720);k.ctx.arc(bx,by,r,0,Math.PI*2);k.ctx.clip('evenodd')}muffin(k,628,545,1.8);k.ctx.restore();
  const chew=Math.sin(k.t*9)*5;snail(k,835+chew,556,2.1,{flip:true});
  for(let i=0;i<7;i++){const a=(k.t*1.4+k.rnd(i,1))%1;k.circle(740+k.rnd(i,2)*40-a*50,455+a*a*200,5,'#d99a4a',{stroke:INK,width:1.5})}
  asset('shot.snowfall').run(k,{count:60,color:'#8f897e'});
  if(k.t>68.2){word(k,'nom',920,260,60,68.2);word(k,'nom',1010,340,46,68.8,{rot:8});word(k,'nom',360,300,52,69.4,{rot:-12})}
}
// ---- 70.5-73: the master ----
function bow(k){
  const bowing=k.p(70.9,71.6,'inOut');
  k.cam({x:640,y:mix(330,380,bowing),zoom:1.05},()=>{
    pair(k,[['m',300,665,1,{old:1,bread:false,motion:'bow',from:70.9,emotion:'deadpan'}],['k',980,665,1,{old:1,bread:false,motion:'bow',from:70.9,flip:true,emotion:'deadpan'}]].map(f=>[f[0],f[1],f[2],f[3],{...f[4],rot:(f[0]==='m'?1:-1)*bowing*20}]),
      {before:()=>{k.bg(PAPER);mountains(k,{y:500,seed:25,snow:true});ground(k,660,true)},contrast:.3});
    boulder(k,640,650,1.3);snail(k,610,578,2.2,{band:true});
    k.ctx.save();k.ctx.globalCompositeOperation='multiply';k.circle(640,250,150,RED,{alpha:.75*k.p(71,71.8)});k.ctx.restore();
    if(k.t>71.4)seal(k,820,200,mix(2.4,1,k.p(71.4,71.6,'expoIn')));
  });
  asset('shot.snowfall').run(k,{count:80,color:'#8f897e'});
}
// ---- 73-76: one crumb ----
function crumb(k){
  if(k.t<74.4){
    const land=k.p(73,73.7,'in');
    const panel=(id,x,flip)=>{const s=3.6,y=330+355*s;k.bg('#d6cfbe');k.actor(id,x,y,s,{flip,shadow:false,emotion:'suspicious'});inkPass(k,{contrast:.45});const reach=k.p(73.8,74.1,'back');
      k.layer({x,y,scale:s},()=>{headband(k,WHO[id],flip?1:-1);elderBeard(k,.75)});if(reach)baguette(k,x+(flip?-190:190),mix(900,560,reach),{rot:flip?-20:20,len:330,w:22})};
    k.split([{pts:[[0,0],[500,0],[420,720],[0,720]],draw:()=>panel('m',220,false)},{pts:[[860,0],[1280,0],[1280,720],[780,720]],draw:()=>panel('k',1060,true)},
      {pts:[[500,0],[860,0],[780,720],[420,720]],draw:()=>{k.bg(PAPER);ground(k,430);inkPass(k,{contrast:0});const y=mix(-40,405,land);k.circle(640,y,90,k.rad(640,y,90,'#ffd36a77','#ffd36a00'));k.layer({x:640,y,rot:land*400,scale:2.4},()=>k.poly([[-12,-7],[4,-13],[15,2],[2,12],[-10,8]],'#e6b05e',{stroke:INK,width:2.5}));if(k.t>73.7)k.burst(640,420,73.7,{color:INK,r0:40,r1:110})}}],{gap:12,color:INK});
  }else{
    k.bg(INK);brush(k,[[200,330],[640,300],[1100,318]],170,{color:PAPER,u:k.p(74.4,74.65)});
    k.text('THE LAST CRUMB',640,345,{size:78,font:'Utopia',weight:700,fill:INK,tracking:5,alpha:k.p(74.6,74.8)});
    k.text('see you in forty years',640,475,{size:32,font:'Lora',italic:true,weight:400,fill:PAPER,alpha:k.p(74.4,74.5)});
    if(k.t>75.1)seal(k,640,570,mix(2.5,.9,k.p(75.1,75.3,'expoIn')));
  }
}

const SHOTS=[[0,opening],[3.5,eyes],[7,title],[10,spring],[18,triptych],[23,clash],[28,summer],[36,scroll],[52,finalWide],[57.5,strike],[60,aftermath],[66,reveal],[70.5,bow],[73,crumb]];
// Ink bleeds across the frame to carry the cut.
function bleed(k,at,dur=.5){
  const u=(k.t-at)/dur+.5;if(u<=0||u>=1)return;const v=u<.5?ease.out(u*2):1-ease.in(u*2-1);
  for(let i=0;i<9;i++){const x=k.rnd(i,31)*1280,y=k.rnd(i,32)*720,r=(150+k.rnd(i,33)*230)*v*1.45;k.circle(x,y,r,INK);for(let j=0;j<7;j++){const a=j*.9+i;k.circle(x+Math.cos(a)*r*.96,y+Math.sin(a)*r*.96,r*(.08+k.rnd(i*9+j,34)*.16),INK)}}
}

export default defineFilm({
  id:'last-muffin',title:'THE LAST MUFFIN',tagline:'Two swordsmen. Two baguettes. One muffin. Forty years.',seconds:76,
  cast:{m:W.cast.m,k:W.cast.k},
  lines:[
    {from:.5,to:3.2,who:null,text:'There was one muffin.'},
    {from:3.8,to:6.6,who:null,text:'There were two swordsmen.'},
    {from:11,to:13,who:'m',text:'I saw it first.'},
    {from:13.4,to:15.6,who:'k',text:'I saw it harder.'},
    {from:15.8,to:17.9,who:'m',text:'Then draw your bread.'},
    {from:29.4,to:31.2,who:'m',text:'Do you yield?'},
    {from:31.5,to:34,who:'k',text:'My bread is going soggy.'},
    {from:34.3,to:35.9,who:'m',text:'...Mine too.'},
    {from:36.2,to:38.8,who:null,text:'They fought through autumn.'},
    {from:39.8,to:42.6,who:null,text:'They fought through winter.'},
    {from:44,to:47.4,who:null,text:'They fought through several mortgages.'},
    {from:49,to:51.8,who:null,text:'The snail kept walking.'},
    {from:53,to:54.8,who:'m',text:'One final strike.'},
    {from:55.1,to:57.4,who:'k',text:'I stretched this time.'},
    {from:63.1,to:64.5,who:'m',text:'You fought well.'},
    {from:64.6,to:66,who:'k',text:'I fought stale.'},
    {from:66.5,to:68.1,who:'m',text:'...Who is that?'},
    {from:68.3,to:70.5,who:'k',text:'He set off in spring.'},
    {from:71.3,to:72.9,who:'m',text:'Master.'}
  ],
  draw(k){
    let shot=SHOTS[0];for(const s of SHOTS)if(k.t>=s[0])shot=s;
    k.captionStyle={bg:'#f3ecdcf2',fill:INK,accent:RED,y:shot[1]===scroll?646:660};
    shot[1](k);
    for(const at of [7,10,28,36,52,66])bleed(k,at);
    if(k.t>=10&&k.t<57.5&&!(k.t>=36&&k.t<52)&&!(k.t>=18&&k.t<23)){const h=46;k.rect(0,0,1280,h,INK);k.rect(0,720-18,1280,18,INK)}
    k.fade(0,.35);
  },
  sound(s){
    // original theme: drum, plucked strings and a breathy flute in a minor pentatonic
    const theme={bpm:96,chords:'Dm Dm Gm Am',drums:{boom:'x...............',tom:'......x.x.......',wood:'............x.-.'},
      parts:[{voice:'pluck',mode:'arp',octave:3,pattern:'x..x..x...x.x...',gain:.5},{voice:'strings',mode:'root',octave:2,pattern:'x...............',length:16,gain:.3}],
      melody:[{voice:'whistle',notes:'D5:6 F5:2 G5:8 | A5:4 G5:2 F5:2 D5:8 | C5:6 D5:2 F5:4 G5:4 | A5:12 -:4',gain:.3,loop:true}]};
    const battle={bpm:120,chords:'Dm Dm C Dm',drums:{boom:'x.......x.......',tom:'..x.x...x.x.x.xx',wood:'x.x.x.x.x.x.x.x.',snare:'........x.......'},
      parts:[{voice:'pluck',mode:'arp',octave:4,pattern:'xxx.xxx.x.x.xxxx',gain:.45},{voice:'bass',mode:'root',octave:2,pattern:'x..x..x.x..x..x.',gain:.5}],
      melody:[{voice:'whistle',notes:'D6:2 C6:2 A5:4 G5:2 A5:2 C6:4 | D6:8 F6:4 D6:4',gain:.24,loop:true}]};
    s.bed('wind_breeze',0,28,.35);
    s.music(asset('music.noir-held-breath').tune,{from:.2,to:7,gain:.45});
    s.music(theme,{from:7,to:15.6,gain:.55,fadeOut:.4});
    s.music(asset('music.western-standoff').tune,{from:18,to:23,gain:.5});
    s.music(battle,{from:26.4,to:31.3,gain:.5,fadeOut:.2});
    s.music(theme,{from:36,to:49,gain:.55,fadeOut:.5});
    s.music(asset('music.bell-lullaby').tune,{from:49,to:52,gain:.6});
    s.music(asset('music.sad-bells').tune,{from:60.2,to:66,gain:.35,fadeOut:.4});
    s.music(asset('music.bell-lullaby').tune,{from:66.4,to:70.5,gain:.55});
    s.music(theme,{from:70.6,to:73,gain:.5,fadeOut:.3});
    s.q('commercial_pop',2.4,{gain:.4,rate:.7});
    s.q('whoosh_fast',3.55,{gain:.45});s.q('whoosh_fast',4.9,{gain:.45,pan:.4});s.q('music_suspense_stab',3.55,{gain:.3});
    s.q('whoosh_slow',7.05,{gain:.5});s.q('impact_thud',8.7,{gain:.6});s.q('impact_thud',8.2,{gain:.3,rate:1.6});
    s.q('paper_rustle',16.6,{gain:.5});s.q('whoosh_fast',16.75,{gain:.4});
    asset('sound.standoff-hits').cue(s,18.1,{gain:.7});
    s.q('whoosh_fast',23.4,{gain:.6,rate:.8});s.q('riser_short',23,{gain:.4});s.q('impact_crash',24.5,{gain:.35,rate:1.3});s.q('sub_drop',24.5,{gain:.5});s.q('paper_tear',24.55,{gain:.6});
    s.q('impact_thud',26.5,{gain:.4});s.q('whoosh_fast',26.4,{gain:.4});
    s.bed('rain_heavy',28,36,.6);s.q('thunder_roll',28,{gain:.4});for(let t=28.5;t<31.2;t+=.5)s.q('impact_thud',t,{gain:.3,rate:1.9,pan:(t*2)%2?.3:-.3});
    s.q('commercial_pop',33.6,{gain:.5});
    s.bed('wind_breeze',36,52,.4);for(let t=36.4;t<49;t+=1.2)s.q('impact_thud',t,{gain:.18,rate:2.1});for(const t of [39,42,45,48])s.q('whoosh_slow',t,{gain:.3});
    s.bed('wind_storm',52,57.5,.3);asset('sound.desert-wind').cue(s,54,{gain:.6});
    s.q('riser_short',57,{gain:.4});s.q('whoosh_fast',57.9,{gain:.6});s.q('impact_metal_clang',58.4,{gain:.35,rate:.8});
    s.bed('wind_breeze',58.8,76,.25);
    s.q('paper_tear',61.2,{gain:.5,rate:.7});s.q('impact_thud',61.75,{gain:.4});s.q('paper_tear',62.3,{gain:.5,rate:.7});s.q('impact_thud',62.85,{gain:.4});
    s.q('music_suspense_stab',66,{gain:.35});for(const t of [68.2,68.8,69.4])s.q('commercial_pop',t,{gain:.4,rate:.6});
    s.q('impact_boom',71.45,{gain:.35});
    s.q('commercial_pop',73.7,{gain:.6,rate:.8});s.q('whoosh_fast',73.8,{gain:.5});s.q('impact_boom',74.4,{gain:.45});s.q('impact_thud',75.3,{gain:.55});
  }
});
