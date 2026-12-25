import {defineFilm,ease,clamp,mix,rnd} from '../cine.mjs';
import * as NA from '../../shows/nobody-asked/world.mjs';
import * as DW from '../../shows/dead-weight/world.mjs';
import * as S2 from '../../substandard-art2.mjs';
import * as CO from '../../shows/carry-on/world.mjs';
import * as DW3 from '../../shows/dead-weight/ep3-art.mjs';
import * as NA2 from '../../shows/nobody-asked/ep2-art.mjs';
import * as NA3 from '../../shows/nobody-asked/ep3-art.mjs';
import * as HL2 from '../../shows/human-in-the-loop/ep2-art.mjs';
import {goose,beakAt,row,block,sky,searchlights,toast,muffin,helmet,balloons} from './big-honk-art.mjs';

const INK='#1b2229';
const stomps=[21.9,22.9,23.9,24.9,26.55];
const quake=(t,list=stomps,amp=11)=>list.reduce((a,s)=>a+(t>=s&&t<s+.5?amp*(1-(t-s)/.5):0),0);

// ---------------------------------------------------------------- shared bits
function park(k){
  sky(k,{top:'#4aa3d8',mid:'#9fd4e8',low:'#ffe7b8',moon:false});
  row(k,{x0:-100,x1:1400,y:520,min:50,max:150,seed:3,lit:.1});
  k.rect(-80,520,1440,280,'#6fae5c');k.rect(-80,520,1440,10,'#4f8c43');
  for(let i=0;i<34;i++){const x=rnd(i,1)*1280,y=545+rnd(i,2)*170;k.line([[x-6,y],[x-2,y-12],[x+2,y],[x+6,y-10]],'#4f8c43',3)}
}
function banner(k,num,title,from){
  const u=k.p(from,from+.3,'back');if(u<=0||k.t>from+3.2)return;
  k.layer({x:640,y:78,scale:u,rot:-2},()=>{k.rr(-370,-48,740,96,8,'#c22f2a',{stroke:'#fff1c9',width:6});
    k.text('COUNTERMEASURE #'+num,0,-12,{size:24,weight:800,fill:'#ffd23f'});k.text(title,0,32,{size:42,font:'Anton',weight:400,fill:'#fff6de',max:700})});
}

// ---------------------------------------------------------------- cold open
function coldOpen(k){
  const t=k.t;
  k.cam({zoom:1+t*.035,y:370},()=>{park(k);
    k.actor('k',420,830,1.45,{motion:'present',from:.1});
    goose(k,{x:950,y:640,s:.46,flip:true,head:[0,8*Math.sin(t*3)],lid:0,shine:1});
    muffin(k,625,470-6*Math.sin(t*2),1.05);
  });
  k.nameCard('A GOOSE','regular size (for now)',.5,3,{x:860,y:250});
}
function chomp(k){
  const t=k.t,u=k.p(3,3.7,'expoIn'),done=t>3.7;
  sky(k,{top:'#4aa3d8',mid:'#9fd4e8',low:'#ffe7b8',moon:false});k.rays(640,360,'#ffffff30',{count:18,speed:.05});
  k.cam({shake:done&&t<4.1?14:0},()=>{
    const s=3.3,head=[0,done?Math.sin(t*14)*9:0],hx=mix(-60,200,u);
    goose(k,{x:hx+40-228*s+150,y:390+540*s,s,head,open:done?Math.abs(Math.sin(t*11))*.45:mix(.1,1,k.p(3,3.5)),lid:done?.9:0,ow:9,shine:done?0:1});
    if(!done)muffin(k,1010,440,1.7);
    else for(let i=0;i<22;i++){const d=t-3.7;k.circle(900+(rnd(i)-.4)*700*d,430-rnd(i,1)*420*d+620*d*d,5+rnd(i,2)*12,'#c98a46',{stroke:INK,width:2})}
  });
  if(done)k.kinetic('GLOMP',1000,200,{start:3.7,size:120,font:'Anton',weight:400,fill:'#fff6de',stroke:INK,width:12,by:'char',style:'slam',stagger:.04});
}
function swell(k){
  const t=k.t,g=k.p(5.2,8.6,'in'),sh=quake(t,[5.9,6.9,7.7,8.3],9);
  k.cam({shake:sh,zoom:mix(1.04,1,g),rot:mix(0,-5,g)},()=>{park(k);
    goose(k,{x:640,y:640,s:mix(.5,2.3,g),open:g*.4,lid:.2+g*.6});
    k.rect(-80,-80,1440,880,'#1a1040',{alpha:g*.28});
    k.actor('m',300,860,1.45,{motion:'concerned',emotion:'nervous',from:5.2});
    k.actor('k',1000,860,1.45,{motion:'celebrate',from:6.5});
  });
}
function lowAngle(k){
  const t=k.t,u=k.p(8.6,12,'inOut'),sh=quake(t,[9.1,10.2,11.3],13);
  k.cam({shake:sh,rot:6,y:mix(420,200,u),zoom:1.02},()=>{
    sky(k);k.rect(-200,-600,1700,700,'#2a1f5e');
    row(k,{x0:-200,x1:1500,y:640,min:80,max:200,seed:9});
    goose(k,{x:600,y:690,s:mix(2.3,3.6,u),head:[40,-20],open:.6*k.p(10.4,10.9),lid:1,ow:8});
    k.actor('m',190,720,.42,{motion:'surprised',from:8.8});k.actor('k',290,720,.42,{motion:'celebrate',from:8.8});
  });
}

// ---------------------------------------------------------------- title
function title(k){
  const t=k.t,sh=quake(t,[12.35,12.75,13.15],12);
  k.cam({shake:sh,zoom:1+(t-12)*.012},()=>{
    sky(k,{stars:60});searchlights(k,{alpha:.34});
    goose(k,{x:1100,y:730,s:1.15,flip:true,head:[0,6*Math.sin(t*2)],lid:1});
    ['THE','BIG','HONK'].forEach((w,i)=>{const at=12.25+i*.4;if(t<at)return;const u=ease.back(clamp((t-at)/.55)),y=[190,335,540][i],size=[96,170,250][i];
      const yy=mix(900,y,u);for(let d=14;d>0;d-=2)k.text(w,470+d*.7,yy+d,{size,font:'Anton',weight:400,fill:d>12?INK:'#a8361f',quiet:true});
      k.text(w,470,yy,{size,font:'Anton',weight:400,fill:k.lin(0,-size,0,0,'#fff3a0','#ffb52e'),stroke:INK,width:5})});
    row(k,{x0:-60,x1:1340,y:705,min:50,max:145,seed:21,lit:.7,signs:true});
  });
  k.text('FILMED IN GLORIOUS HONK-O-SCOPE',640,46,{size:24,weight:800,tracking:5,fill:'#fff6de',alpha:k.p(13.8,14.3)});
}

// ---------------------------------------------------------------- dolly zoom
function reveal(k){
  const t=k.t,u=k.p(16.4,20.6,'inOut'),cam=k.vertigo(1-u),sh=quake(t,[18,19.3,20.6],7);
  k.bg('#2a1f5e');
  k.stage3d({...cam,shake:sh},[
    {z:2600,draw:()=>k.layer({x:640,y:360,scale:6.5},()=>k.layer({x:-640,y:-360},()=>sky(k,{stars:50})))},
    {z:2100,draw:()=>row(k,{x0:-1500,x1:2800,y:600,min:120,max:420,seed:40,lit:.6,dim:.35})},
    {z:1800,draw:()=>{goose(k,{x:600,y:730,s:1.6,head:[-10,30*(1-u)],open:.5*k.p(20,20.4),lid:1})}},
    {z:1400,draw:()=>{searchlights(k,{y:620,xs:[-100,450,1350],alpha:.3});row(k,{x0:-900,x1:2200,y:650,min:50,max:170,seed:61,lit:.6})}},
    {z:1000,draw:()=>{k.rect(-800,690,2900,500,'#2c2438');
      k.actor('m',230,900,1.5,{motion:'surprised',emotion:'nervous',from:16.4});k.actor('k',1070,910,1.5,{motion:'celebrate',from:19})}}
  ]);
}

// ---------------------------------------------------------------- miniature city walk
function cityWalk(k){
  const t=k.t,u=k.p(21.5,26,'inOut'),gx=mix(120,820,k.p(21.4,26,'linear'));
  const squash=x=>clamp((gx-x+40)/140)*(x>260&&x<900?1:.0);
  sky(k,{stars:30});
  k.stage3d({x:mix(470,840,u),y:mix(300,380,u),z:mix(-120,80,u),shake:quake(t)},[
    {z:1900,draw:()=>row(k,{x0:-700,x1:2100,y:640,min:100,max:330,seed:5,lit:.6,dim:.4})},
    {z:1450,draw:()=>{searchlights(k,{y:640,xs:[-100,700,1400]});row(k,{x0:-500,x1:1900,y:660,min:70,max:200,seed:33,signs:true,dim:.15})}},
    {z:990,draw:()=>goose(k,{x:gx,y:678,s:1.02,walk:(t-21.9)+.0,lift:80,lid:.8,head:[20*Math.sin(t*3.14),0],open:t>24.2&&t<24.8?.8:0})},
    {z:1050,draw:()=>{row(k,{x0:-300,x1:1700,y:728,min:40,max:90,seed:2,signs:true,hit:squash});
      for(const s of stomps.slice(0,4)){const d=t-s;if(d>0&&d<1)for(let i=0;i<14;i++)k.circle(mix(120,820,(s-21.4)/4.6)+(rnd(i)-.5)*300*(.4+d),690-rnd(i,1)*90*d,18+rnd(i,2)*30*(1+d),'#d9c6b0',{alpha:.6*(1-d)})}}},
    {z:760,draw:()=>{for(let i=0;i<7;i++){const x=1500-(t-21.5)*(260+i*18)+i*170;k.layer({x,y:760-Math.abs(Math.sin(t*9+i))*(quake(t)>1?26:5)},()=>{k.rr(-46,-34,92,30,9,['#e8453c','#4aa3ff','#ffd23f'][i%3],{stroke:INK,width:3});k.rr(-24,-54,48,22,7,'#cfe8ff',{stroke:INK,width:3});k.circle(-26,-2,11,INK);k.circle(26,-2,11,INK)})}}}
  ]);
}
function stompInsert(k){
  const t=k.t,hit=26.55,fall=k.p(26,hit,'expoIn'),sq=k.p(hit,hit+.08);
  k.cam({shake:quake(t,[hit],30),zoom:1.05},()=>{
    sky(k);row(k,{x0:-100,x1:1400,y:560,min:80,max:220,seed:77,dim:.2});
    k.rect(-80,610,1440,200,'#4b4456');k.line([[0,668],[1280,668]],'#f4e7b0',8,{dash:[50,40]});
    k.art(NA2.truck(),mix(470,610,k.p(26,hit,'linear')),640,{scale:1.35,sx:1+sq*.45,sy:1-sq*.82});
    k.art(S2.bigFoot(),690,mix(-90,590,fall),{scale:2.25});
    if(t>hit){const d=t-hit;for(let i=0;i<30;i++){const dir=i%2?1:-1;k.circle(680+dir*(120+rnd(i)*520*ease.out(clamp(d))),640-rnd(i,1)*200*d,14+rnd(i,2)*36,'#cdbfae',{alpha:.7*(1-clamp(d/1.8))})}
      k.art(CO.gnome(),940+d*260,600-d*480+d*d*520,{scale:1.2,rot:d*520})}
  });
  if(t>hit)k.kinetic('THOOM',300,220,{start:hit,size:150,font:'Anton',weight:400,fill:'#fff6de',stroke:INK,width:14,by:'char',style:'slam',stagger:.04});
}

// ---------------------------------------------------------------- newsreel
function newsCard(k){
  const t=k.t;k.bg('#d8d0bc');
  k.layer({x:640,y:330,scale:mix(.7,1,k.p(28.5,29,'back'))},()=>{
    for(let i=0;i<24;i++){const a=i/24*Math.PI*2+t*.3;k.poly([[0,0],[Math.cos(a)*700,Math.sin(a)*700],[Math.cos(a+.12)*700,Math.sin(a+.12)*700]],'#00000022')}
    k.circle(0,0,230,'#d8d0bc',{stroke:INK,width:10});goose(k,{x:-20,y:150,s:.46,open:.8*Math.abs(Math.sin(t*9))});
    k.rr(-330,110,660,110,6,INK);k.text('TOWN WIRE NEWSREEL',0,170,{size:54,font:'Anton',weight:400,fill:'#f4ecd8'});k.text('“If it honks, we print it.”',0,205,{size:24,font:'Lora',italic:true,weight:400,fill:'#f4ecd8'})});
}
function anchor(k){
  k.cam({zoom:1+(k.t-30.5)*.025},()=>{
    k.bg('#8d877a');for(let i=0;i<14;i++)k.rect(i*100,0,46,720,'#7d776b');
    k.rr(680,120,370,290,10,'#e8e2d0',{stroke:INK,width:10});k.layer({clip:[686,126,358,278,6]},()=>{row(k,{x0:680,x1:1060,y:370,min:30,max:110,seed:4});goose(k,{x:850,y:390,s:.38,head:[0,8*Math.sin(k.t*4)]})});
    k.rr(690,362,350,44,4,INK);k.text('GOOSE: LARGE',865,394,{size:32,font:'Anton',weight:400,fill:'#fff'});
    k.actor('v',460,790,1.35,{motion:'point-left',from:32});
    k.rr(230,560,560,220,8,'#5c5348',{stroke:INK,width:6});k.text('WIRE 5',510,606,{size:30,font:'Anton',weight:400,fill:'#f4ecd8'});
  });
}
function fleeing(k){
  const t=k.t;
  k.cam({rot:-7,zoom:1.14,shake:quake(t,[34.5,35.5,36.5],14)},()=>{
    sky(k,{moon:false});row(k,{x0:-200,x1:1500,y:500,min:100,max:260,seed:52});
    goose(k,{x:230+(t-34)*60,y:540,s:.85,walk:t*1.2,open:.5,lid:1});
    k.rect(-200,500,1700,400,'#6c6472');
    for(let j=0;j<2;j++){const x=((t-34)*(240+j*110)+j*400)%900;
      k.art(HL2.crowd(),300+x+j*120,640+j*110+Math.abs(Math.sin(t*11+j*2))*-18,{scale:.8+j*.3});}
    k.art(CO.suitcase(),mix(1080,1220,(t-34)/3),630-Math.abs(Math.sin(t*8))*50,{rot:t*140,scale:.9});
    k.art(DW.toilet(),mix(820,1020,(t-34)/3),650-Math.abs(Math.sin(t*9))*30,{scale:.9,rot:8*Math.sin(t*12)});
  });
  k.rr(300,66,680,64,6,INK);k.text('ADVICE: BE SMALLER',640,112,{size:42,font:'Anton',weight:400,fill:'#fff'});
}
function army(k){
  const t=k.t,x=mix(330,640,k.p(37,39.2,'out')),hop=t<39.2?Math.abs(Math.sin(t*7))*26:0;
  k.bg(k.lin(0,0,0,720,'#cfc8b6','#8d877a'));k.rect(0,560,1280,160,'#6e685c');
  for(let i=0;i<9;i++){const fx=150+i*125;k.line([[fx,250],[fx,560]],INK,6);k.poly([[fx,250],[fx+70,268+6*Math.sin(t*6+i)],[fx,292]],'#5c5348')}
  k.ellipse(x,602,130,18,'#00000055');
  k.art(DW.clipboard(),x,590-hop,{scale:3.4,rot:Math.sin(t*7)*4*(t<39.2)});helmet(k,x,318-hop,2);
  k.rr(300,66,680,64,6,INK);k.text('THE ENTIRE ARMY DEPLOYS',640,112,{size:42,font:'Anton',weight:400,fill:'#fff'});
}
function newsreel(k){
  const t=k.t;
  if(t<30.5)newsCard(k);else if(t<34)anchor(k);else if(t<37)fleeing(k);else army(k);
  k.grade('sepia',.95);k.oldFilm(1.2);k.grain(.28);k.letterbox(1.33);
}

// ---------------------------------------------------------------- war room
function screenGoose(k,label){
  k.layer({clip:[302,66,676,292,8]},()=>{k.rect(302,66,676,292,'#0d2420');row(k,{x0:302,x1:990,y:320,min:40,max:140,seed:14,lit:.3,dim:.4});
    goose(k,{x:560+Math.sin(k.t*.8)*60,y:340,s:.42,walk:k.t*.8,lift:30,lid:1});k.text(label,330,100,{size:22,align:'left',font:'DejaVu Sans Mono',fill:'#8dffb0'});k.scanlines(.2)});
}
function warRoom(k,label='LIVE: GOOSE',screen){
  k.art(DW.ground(),640,720);
  screen?screen(k):screenGoose(k,label);
}
function theGeneral(k,x,y,s){
  k.rr(x-70*s,y-6*s,140*s,18*s,6,'#5c452c',{stroke:INK,width:3});k.line([[x-52*s,y],[x-60*s,y+110*s]],'#5c452c',12*s);k.line([[x+52*s,y],[x+60*s,y+110*s]],'#5c452c',12*s);
  k.art(DW.clipboard(),x,y,{scale:2*s});helmet(k,x,y-158*s,1.25*s);
}
function briefing(k){
  const t=k.t;
  if(t<43.2){k.cam({zoom:1+(t-40)*.02},()=>{warRoom(k);
      k.actor('m',330,800,1.4,{motion:'point',from:40.5,flip:false});theGeneral(k,930,590,1.15);k.actor('k',1180,780,1.15,{motion:'salute',from:40.2})});
    k.nameCard('GENERAL CLIPBOARD','the entire armed forces',40.6,43.2,{x:800,y:320});
  }else{ // extreme close-up, the general considers
    const u=k.p(43.2,46.5,'linear');k.bg(k.rad(640,300,800,'#46606a','#0d161b'));
    k.cam({zoom:1+u*.16,rot:-3+u*3},()=>{k.art(DW.clipboard(),640,850,{scale:9.5});helmet(k,640,105,4.6)});
    if(t>44.6)k.layer({x:660,y:470,rot:-12,scale:k.p(44.6,44.85,'back')},()=>{k.rr(-190,-52,380,104,10,null,{stroke:'#c22f2a',width:10});k.text('NO COMMENT',0,22,{size:58,font:'Anton',weight:400,fill:'#c22f2a'})});
    k.spot([[640,330,620]],{dark:.6});
  }
  k.grade('cold',.5);
}
function counter1(k){
  const t=k.t,blast=k.p(50.1,50.5,'out'),fly=k.p(50.3,52.4,'in');
  const goosePanel=()=>{sky(k);row(k,{x0:500,x1:1400,y:640,min:80,max:240,seed:19});
    goose(k,{x:1130,y:700,s:1.25,flip:true,head:[blast*110,blast*170],open:blast*(t<52.6?1:0),lid:blast});};
  const mPanel=()=>{warRoom(k,'WIND: NONE');
    const draw=()=>{const x=mix(350,-260,fly),y=800-fly*330;k.actor('m',x,y,1.35,{motion:blast?'float-flail':'haul',from:blast?50.3:46.5,rot:-fly*250,emotion:blast?'nervous':'confident'});
      if(fly<.05){k.poly([[x+80,y-390],[x+270,y-450],[x+270,y-290],[x+80,y-350]],'#e8453c',{stroke:INK,width:5});k.ellipse(x+270,y-370,24,80,'#fff1c9',{stroke:INK,width:5})}};
    fly>0?k.ghosts(draw,{count:3,gap:.09}):draw();};
  k.split([{pts:[[0,0],[700,0],[560,720],[0,720]],draw:mPanel},{pts:[[700,0],[1280,0],[1280,720],[560,720]],draw:goosePanel}],{gap:10,color:'#fff1c9'});
  if(blast>0&&t<52.6){for(let i=0;i<34;i++){const x=1000-((t*1700+i*137)%1400),y=80+rnd(i,3)*540;k.line([[x,y],[x+90+rnd(i)*120,y]],'#ffffffbb',3+rnd(i,2)*4)}
    k.kinetic('HOOOONK',660,330,{start:50.15,size:190,font:'Anton',weight:400,fill:'#ffd23f',stroke:INK,width:16,by:'char',style:'pop',stagger:.05,end:52.6})}
  banner(k,1,'ASK IT TO LEAVE',46.6);
}
function counter2(k){
  const t=k.t,bite=k.p(56.9,57.9,'inOut'),gone=t>57.9;
  k.cam({shake:quake(t,[57.9],18),zoom:1.02},()=>{
    sky(k,{stars:40});searchlights(k,{xs:[100,640,1200]});row(k,{x0:-100,x1:1400,y:600,min:70,max:200,seed:44,dim:.2});
    if(!gone){k.line([[330,640],[250,720]],'#8a6a45',14);k.line([[360,640],[430,720]],'#8a6a45',14);goose(k,{x:360,y:660,s:.82,card:true,lid:0})}
    goose(k,{x:1060,y:700,s:1.15,flip:true,head:[bite*250-(gone?60:0),bite*180-(gone?120:0)],open:gone?Math.abs(Math.sin(t*9))*.3:bite,lid:.9});
    k.actor('m',110,740,.8,{motion:gone?'shy':'present',from:gone?57.9:53.6,emotion:gone?'exhausted':'confident'});
    if(gone)for(let i=0;i<26;i++){const d=t-57.9;k.layer({x:430+(rnd(i)-.5)*600*d,y:250-rnd(i,1)*260*d+380*d*d,rot:d*300*(rnd(i,2)-.5)},()=>k.rect(-18,-10,36,20,'#c9a06a',{stroke:INK,width:2}))}
  });
  banner(k,2,'A BIGGER GOOSE',53.7);
}
function counter3(k){
  const t=k.t,pull=k.keys([[61,0],[61.8,0],[64,200]]),step=k.p(64.4,65.6,'inOut');
  k.bg(k.lin(0,0,0,720,'#3b3552','#6b5570'));
  k.cam({y:428,zoom:mix(1.08,1,k.p(60.5,62)),rot:-2},()=>{
    goose(k,{x:mix(1110,900,step),y:610,s:1.05,flip:true,walk:t>64.4&&t<65.6?t*1.7:null,lid:.6,head:[0,30]});
    // the city is a model on a tea trolley
    k.layer({x:-pull},()=>{row(k,{x0:560,x1:1040,y:590,min:60,max:190,seed:12,signs:true});k.rect(520,604,580,30,'#8a6a45',{stroke:INK,width:4});
      for(const x of [600,1020]){k.circle(x,664,30,'#35303f',{stroke:'#bbb',width:5});k.line([[x,634],[x+Math.cos(t*(pull>0&&pull<200?9:0))*24,664+Math.sin(t*(pull>0&&pull<200?9:0))*24]],'#bbb',4)}
      k.line([[520,618],[430-30,560]],'#e8c27a',9)});
    k.rect(-100,694,1480,200,'#4a3428');
    k.actor('m',330-pull,710,.95,{motion:'haul',from:60.5,emotion:'exhausted'});
  });
  banner(k,7,'MOVE THE CITY',60.6);
}
function counter43(k){
  const t=k.t;
  k.cam({rot:8*Math.sin((t-67)*.9),zoom:1.12,shake:6},()=>{warRoom(k,'LIVE: STILL GOOSE');
    k.actor('m',360,820,1.45,{motion:'float-flail',from:67,emotion:'nervous'});theGeneral(k,720,590,.9);
    k.actor('k',1010,820,1.45,{motion:'think',from:67});
    k.rect(0,0,1280,720,'#e8453c',{alpha:.12+.1*Math.sin(t*4)})});
  banner(k,43,'SCREAM (ORGANISED)',67.1);
}
function sponsor(k){
  const t=k.t;
  if(t<73.4){ // a word from our sponsor, on the war room wall
    k.cam({zoom:1+(t-70.5)*.04,x:640,y:330},()=>{warRoom(k,'',()=>k.tv('crumb',2.5+(t-70.5),315,66,650,292));
      k.actor('m',150,800,1.2,{motion:'arms-folded',from:70.5});k.actor('k',1130,800,1.2,{motion:'surprised',from:72.6})});
    k.text('a word from our sponsor',640,430,{size:30,font:'Lora',italic:true,weight:400,fill:'#fff6de'});
  }else{ // revelation
    k.bg('#ffb52e');k.rays(640,330,'#ffe27a',{count:20,speed:.05});
    k.actor('k',640,y3(k),3.2,{motion:'triumphant',from:73.4,emotion:'triumphant'});
    toast(k,1050,310,2.2*k.p(73.6,74,'back'),{rot:8*Math.sin(t*3)});toast(k,220,330,1.6*k.p(73.9,74.3,'back'),{rot:-12});
  }
}
const y3=k=>mix(1560,1460,k.p(73.4,76,'out'));

// ---------------------------------------------------------------- the rising shot
function rise(k){
  const t=k.t,H=k.keys([[76,0],[78.2,40],[81,620],[83.6,1180],[86.2,1330],[88,2150],[90.5,3150],[92,3720],[94,4060]]);
  const camx=mix(0,1,0)+((h)=>h<900?-60:h<2400?mix(-60,500,(h-900)/1500):h<4060?mix(500,1560,(h-2400)/1660):1560)(H);
  const night=clamp(H/3600),Y=a=>640-a+H;
  k.bg(k.lin(0,0,0,720,night>.5?'#070a24':'#2a1f5e',night>.5?'#1d1e55':'#b4507a',night>.5?'#3a2f6e':'#ffb066'));
  for(let i=0;i<110;i++)k.circle(rnd(i,1)*1280,(rnd(i,2)*900+H*.04)%900-90,1+rnd(i,3)*1.8,'#fff',{alpha:night*(.3+.6*Math.sin(t*2+i)**2)});
  // far skyline sinks slowly; clouds pass faster
  k.layer({y:H*.3},()=>{searchlights(k,{y:640,xs:[120,500,1180],alpha:.24});row(k,{x0:-60,x1:1340,y:600,min:60,max:240,seed:70,dim:.45,lit:.7})});
  for(let i=0;i<22;i++){const a=900+i*190+rnd(i,4)*120,y=360+(Y(a)-360)*1.35,x=rnd(i,5)*1400-60;if(y>-60&&y<780)for(let j=0;j<4;j++)k.ellipse(x+j*55,y+Math.sin(j*2)*10,70,24,'#ffffff24')}
  goose(k,{x:640-camx,y:Y(0),s:8,lid:mix(1,.3,k.p(92,94)),ow:8,head:[0,0]});
  // things the goose has collected on the way up
  const see=a=>Y(a)>-260&&Y(a)<1000;
  if(Y(0)<900){k.layer({y:H*1},()=>row(k,{x0:-200,x1:1500,y:668,min:50,max:170,seed:80,signs:true,lit:.8}))}
  if(see(1500)){const y=Y(1500);k.rect(930,y-230,330,1400,'#8d93c4',{stroke:INK,width:5});for(let r=1;r<6;r++)for(let q=0;q<3;q++)k.rect(960+q*100,y-200+r*190,70,100,'#ffe9a0',{stroke:INK,width:3});
    k.layer({clip:[955,y-200,280,200]},()=>{k.rect(955,y-200,280,200,'#ffe0a0');k.actor('p',1095,y+185,.95,{motion:'arms-folded',from:76})});
    k.rect(955,y-200,280,200,null,{stroke:'#5c452c',width:10});k.rect(935,y,320,18,'#5c452c',{stroke:INK,width:3})}
  const stuck=(a,x,doc,scale,rot,label)=>{if(!see(a))return;const y=Y(a);k.art(doc(),x,y,{scale,rot});
    for(let i=0;i<5;i++)k.ellipse(x-70+i*34,y+4+rnd(i,a)*10,30,13,'#f8f6ee',{stroke:'#b9c0bd',width:2});
    if(label){const w=k.measure(label,{size:22})+26;k.rr(x-w/2,y+28,w,36,6,'#fff6de',{stroke:INK,width:3});k.text(label,x,y+54,{size:22,fill:INK})}};
  stuck(1000,720,NA2.truck,.8,16,'THE GRAVEL (still coming)');
  if(see(1780)){const y=Y(1780);k.art(CO.suitcase(),640,y,{scale:1.3,rot:-20});k.rr(585,y+14,110,36,6,'#fff6de',{stroke:INK,width:3});k.text('KEITH',640,y+40,{size:22,fill:INK})}
  stuck(2150,820,NA3.van,1.1,-14,'GORD (fine)');
  stuck(2500,620,DW.toilet,1.25,18,'ONE (1) TOILET');
  stuck(2900,940,S2.sub,.75,-24,'how?');
  stuck(3350,640,CO.gnome,1.6,12,'ALAN');
  if(see(3800)){k.art(DW.saucer(),1080+Math.sin(t*2)*60,Y(3800),{scale:1.2,rot:Math.sin(t*3)*8})}
  if(see(4380))k.art(DW3.halcyon(),260+(t-90)*16,Y(4330),{scale:.55,rot:-8});
  // Kyle, toast, balloons
  const kx=mix(300,330,k.p(76,80))+Math.sin(t*1.3)*16,ky=mix(640,590,k.p(76.4,78.5))+Math.sin(t*2.1)*7;
  balloons(k,kx+6,ky-130,.92);
  k.actor('k',kx,ky,.62,{motion:'float',from:76,shadow:false,feet:false,rot:Math.sin(t*1.3)*4});
  toast(k,kx+66,ky-118,.75,{rot:10});
  if(t<81){const mx=110;k.actor('m',mx,Y(-40),.75,{motion:'big-wave',from:76,emotion:'nervous'})}
  // altimeter
  const alt=Math.round(H/8);k.rr(1040,30,214,92,10,'#000000aa',{stroke:'#fff1c9',width:3});k.text('GOOSE ALTITUDE',1147,58,{size:17,weight:800,fill:'#ffd23f',quiet:true});
  k.text(alt+' m',1147,104,{size:40,font:'Anton',weight:400,quiet:true});
}

// ---------------------------------------------------------------- the eye
const HS=3.7;
function eyeShot(k,o={}){
  const t=k.t,take=k.p(99,99.9,'inOut'),got=t>99.9,close=k.on(97.6,97.85)||k.on(98.05,98.3);
  const g={x:430-228*HS,y:310+540*HS,s:HS,head:[-take*24,take*30+(got?Math.sin(t*12)*4*(t<101?1:0):0)],open:k.on(99,99.9)?.9:got&&t<101?Math.abs(Math.sin(t*10))*.3:0,lid:mix(.7,-.5,k.p(96.5,97.5)),ow:9,shine:k.p(96.6,97.4),sleep:false};
  if(close)g.shut=true;
  sky(k,{top:'#070a24',mid:'#1d1e55',low:'#4a3a80',stars:120});
  goose(k,g);
  const [bx,by]=beakAt({x:g.x,y:g.y,s:HS,head:g.head});
  const kx=1125,ky=575+Math.sin(t*2)*8;
  balloons(k,kx+6,ky-120,.8);k.actor('k',kx,ky,.68,{motion:got?'celebrate':'point-left',from:got?99.9:94,shadow:false,feet:false});
  if(!got)toast(k,mix(kx-90,bx,take),mix(ky-130,by+10,take),.9,{rot:-8});
}
function eye(k){
  const t=k.t;
  if(t<96.4)k.cam({zoom:1+(t-94)*.03},()=>eyeShot(k));
  else if(t<98.6){ // extreme close-up of one eye welling up
    const eyeX=430+14*HS,eyeY=310-14*HS;k.cam({x:eyeX,y:eyeY+10,zoom:3.7+(t-96.4)*.14},()=>eyeShot(k));
    const w=k.p(97,98.4);k.ellipse(640,520+w*40,42*w,54*w,'#aee4ffcc',{stroke:'#ffffff',width:4});k.bloom(.35,18);
  }else k.cam({zoom:1.06},()=>eyeShot(k));
  if(t>100.3)k.text('honk.',880,190,{size:34,font:'Lora',italic:true,fill:'#fff6de',alpha:k.p(100.3,100.6)});
}

// ---------------------------------------------------------------- dawn
function dawnScene(k,{sleepT=0}={}){
  sky(k,{top:'#6a78c0',mid:'#f2a48a',low:'#ffe2a0',moon:false});
  k.circle(250,420,150,k.rad(250,420,150,'#fff6c8','#fff6c800'));k.circle(250,420,70,'#fff1b0');
  row(k,{x0:-100,x1:1400,y:520,min:60,max:200,seed:90,dim:.1,lit:.15});
  const br=1+.022*Math.sin(k.t*1.8);
  k.layer({x:520,y:590,sy:br},()=>goose(k,{x:0,y:40,s:1.25,head:[-20,0],sleep:true}));
  row(k,{x0:-100,x1:1400,y:690,min:40,max:110,seed:25,signs:true,lit:.2});
  for(let i=0;i<3;i++){const u=(k.t*.45+i/3)%1;k.text('z',960+u*110,420-u*200,{size:30+u*44,font:'Anton',weight:400,fill:'#fff',alpha:1-u,quiet:true})}
}
function settle(k){
  const t=k.t,drop=k.p(101,101.6,'in');
  if(t<102.2){k.cam({shake:quake(t,[101.6],26)},()=>{sky(k,{top:'#6a78c0',mid:'#f2a48a',low:'#ffe2a0',moon:false});row(k,{x0:-100,x1:1400,y:520,min:60,max:200,seed:90});
      goose(k,{x:640,y:mix(430,660,drop),s:1.25,lid:-.4});row(k,{x0:-100,x1:1400,y:690-(t>101.6?Math.abs(Math.sin((t-101.6)*16))*40*(1-k.p(101.6,102.2)):0),min:40,max:110,seed:25,signs:true})});return}
  k.cam({zoom:mix(1.14,1,k.p(102.2,108,'inOut'))},()=>{dawnScene(k);
    k.actor('m',160,712,.84,{motion:t<105?'shrug':'think',from:102.4,emotion:'exhausted'});k.actor('k',1130,712,.84,{motion:'warm',from:104.6,emotion:'warm'});});
}
function theEnd(k){
  const t=k.t;dawnScene(k);k.rect(0,0,1280,720,'#1a1030',{alpha:.45});
  k.kinetic('THE END',640,210,{start:108.1,size:130,font:'Anton',weight:400,fill:'#ffd23f',stroke:INK,width:10,by:'char',style:'drop',stagger:.08});
  if(t>109.3)k.text('?',890,210,{size:130,font:'Anton',weight:400,fill:'#e8453c',stroke:INK,width:10});
  const rows=['A Goose ........ herself','General Clipboard ........ General Clipboard','Balloons ........ unreturned','No bread was harmed. It was eaten.'];
  rows.forEach((r,i)=>k.text(r,640,320+i*52,{size:30,font:'Lora',weight:400,fill:'#fff6de',alpha:k.p(108.6+i*.4,109+i*.4)}));
}
function stinger(k){
  const t=k.t,u=k.p(113,116,'inOut'),cam=k.vertigo(1-u),sh=quake(t,[113.4,114,118.4],12),honk=t>118.6;
  k.bg('#2a1f5e');
  k.stage3d({...cam,shake:sh},[
    {z:2600,draw:()=>k.layer({x:640,y:360,scale:6.5},()=>k.layer({x:-640,y:-360},()=>sky(k,{stars:50})))},
    {z:1800,draw:()=>{k.actor('k',720,1716,4.4,{motion:'warm',from:113,shadow:false,emotion:'excited'});
      if(t>117.6)goose(k,{x:720,y:mix(-420,40,k.p(117.6,118.1,'bounce')),s:.34,open:honk&&t<119.3?.9:0})}},
    {z:1400,draw:()=>{searchlights(k,{y:620,xs:[-100,350,1350]});row(k,{x0:-900,x1:2200,y:650,min:60,max:190,seed:61,lit:.6})}},
    {z:1000,draw:()=>{k.rect(-800,690,2900,500,'#2c2438');k.actor('m',200,900,1.45,{motion:'surprised',from:113.6,emotion:'exhausted'})}}
  ]);
  if(honk)k.text('honk.',900,120,{size:40,font:'Lora',italic:true,fill:'#fff6de'});
}

export default defineFilm({
  id:'big-honk',title:'THE BIG HONK',tagline:'One muffin. One goose. One clipboard.',seconds:120,
  cast:{m:NA.cast.m,k:NA.cast.k,p:NA.cast.p,v:NA.cast.v},
  ads:['crumb'],
  lines:[
    {from:.3,to:2.9,who:'k',text:'One muffin. For science.'},
    {from:5.5,to:8.3,who:'m',text:'How much science was that?'},
    {from:8.9,to:11.6,who:'k',text:'All of the science.'},
    {from:18.6,to:21.3,who:'k',text:'That is SO much goose.'},
    {from:30.7,to:33.9,who:'v',text:'A goose of unusual size is downtown.'},
    {from:34.1,to:36.9,who:'v',text:'Residents are advised to be smaller.'},
    {from:37.2,to:39.9,who:'v',text:'We are sending in the military.'},
    {from:40.3,to:43,who:'m',text:'General. What are our options?'},
    {from:43.5,to:46.3,who:'m',text:"Great. We'll use my options."},
    {from:47.4,to:49.9,who:'m',text:'Goose. Kindly leave.'},
    {from:54.2,to:56.8,who:'m',text:'We build a bigger goose.'},
    {from:58.3,to:60.3,who:'k',text:'She liked him.'},
    {from:61.2,to:64,who:'m',text:'Move the city. Slightly left.'},
    {from:64.8,to:67,who:'k',text:'She went slightly left.'},
    {from:67.6,to:70.3,who:'m',text:'Everybody panic in a line!'},
    {from:73.6,to:76,who:'k',text:'Matt. TOAST.'},
    {from:76.8,to:79.6,who:'m',text:'That is a terrible plan!'},
    {from:79.9,to:82.4,who:'k',text:'Yours had a tea trolley!'},
    {from:84,to:86.6,who:'p',text:'Tell it I said no.'},
    {from:94.5,to:96.9,who:'k',text:'I made you toast.'},
    {from:102.4,to:105,who:'m',text:'It ate the bank. For toast?'},
    {from:105.3,to:108,who:'k',text:'Did anyone else offer any?'},
    {from:114.2,to:116.7,who:'k',text:'Matt. I also had a muffin.'},
    {from:117,to:118.4,who:'m',text:'How many?'},
    {from:118.5,to:120,who:'k',text:'Yes.'}
  ],
  draw(k){
    const t=k.t;
    k.captionStyle={bg:'#17102ee0',accent:'#ffd23f',fill:'#fff6de'};
    if(t<12){
      if(t<3)coldOpen(k);else if(t<5.2)chomp(k);else if(t<8.6)swell(k);else lowAngle(k);
      k.grade('technicolor',.7);k.grain(.1);
      k.letterbox(mix(1.78,2.2,k.p(8.6,10)));
    }else if(t<28.5){
      if(t<16)title(k);else if(t<21.5)reveal(k);else if(t<26)cityWalk(k);else stompInsert(k);
      k.grade('technicolor',.8);k.grain(.12);k.letterbox(t>=16&&t<21.5?mix(2.2,1.78,k.p(16.6,19)):2.2); // the frame opens for the reveal
      k.wipe(12,{type:'circle',color:INK,dur:.5});
    }else if(t<40){newsreel(k);k.wipe(28.5,{type:'iris',color:INK,dur:.6})}
    else if(t<76){
      if(t<46.5)briefing(k);
      else if(t<53.2)counter1(k);
      else if(t<60.2){k.t<53.5?k.whip(53.35,counter1,counter2):counter2(k)}
      else if(t<67)k.t<60.6?k.whip(60.35,counter2,counter3):counter3(k);
      else if(t<70.5)counter43(k);else sponsor(k);
      k.grain(.1);
      k.wipe(40,{type:'iris',color:INK,dur:.6});
    }else if(t<94){rise(k);k.grade('technicolor',.5);k.grain(.1)}
    else if(t<101){eye(k);k.grain(.1);k.letterbox(2.2)}
    else if(t<113){
      if(t<108)settle(k);else theEnd(k);
      k.grade('golden',.45);k.grain(.14);k.letterbox(2.2);
    }else{stinger(k);k.grade('technicolor',.7);k.grain(.12);k.letterbox(2.2)}
    if(t<113)k.fade(112.4,113,{out:true});if(t>=113&&t<113.6)k.fade(113,113.6);
  },
  sound(s){
    const march={bpm:100,chords:'Dm Dm Bb A',drums:{boom:'x.......x.......',snare:'....x.......x.x.',tom:'..........x.....'},
      parts:[{voice:'bass',mode:'root',octave:2,pattern:'x..xx...x..xx...'},{voice:'strings',octave:3,pattern:'x...............',length:14,gain:.5}],
      melody:[{voice:'brass',notes:'D3:4 F3:2 A3:2 G#3:8 D3:4 F3:2 A#3:2 A3:8',loop:true,gain:.8}]};
    s.music({bpm:120,chords:'D G',parts:[{voice:'pluck',mode:'arp',pattern:'x.x.x.x.'}],melody:[{voice:'whistle',notes:'F#5:2 A5:2 B5:4 A5:8',loop:true}]},{from:0,to:3,gain:.4});
    s.q('commercial_sparkle',.6,{gain:.4});s.bed('amb_outdoor_park',0,8.6,.3);
    s.q('commercial_pop',3.7,{gain:.7,rate:.6});s.q('impact_thud',3.72,{gain:.6});s.q('goose_honk',4.2,{gain:.4});
    s.q('riser_long',5,{gain:.45});for(const at of [5.9,6.9,7.7,8.3])s.q('impact_boom',at,{gain:.3,rate:.7});
    s.music(march,{from:8.6,to:12,gain:.35,fadeIn:1});s.q('goose_honk',10.4,{gain:.6,rate:.55});for(const at of [9.1,10.2,11.3])s.q('impact_boom',at,{gain:.35});
    s.music({bpm:100,chords:'Dm Bb C D',drums:{crash:'x...............',boom:'x...x...x.x.x...'},parts:[{voice:'strings',octave:3,pattern:'x...............',length:16}],
      melody:[{voice:'brass',notes:'D4:4 D4:4 A4:8 -:2 G4:2 F4:2 E4:2 D4:16',gain:1}]},{from:12,to:16.4,gain:.6});
    for(const at of [12.35,12.75,13.15])s.q('impact_boom',at,{gain:.45});
    s.q('riser_long',16.4,{gain:.5});s.music({bpm:60,chords:'Dm',parts:[{voice:'choir',octave:3,pattern:'x...............',length:16}]},{from:16.4,to:21.4,gain:.35,fadeIn:2});
    s.q('goose_honk',20,{gain:.55,rate:.5});s.q('sub_drop',20.5,{gain:.45});
    s.music(march,{from:21.4,to:28.4,gain:.55});for(const at of stomps)s.q('impact_boom',at,{gain:.42});s.q('goose_honk',24.2,{gain:.45,rate:.55});
    s.bed('klaxon_alarm',21.5,26,.12);s.q('impact_metal_clang',26.55,{gain:.55});s.q('impact_crash',26.6,{gain:.4});s.q('whoosh_fast',26.2,{gain:.5});
    s.q('station_news_stinger',28.5,{gain:.55});
    s.music({bpm:132,chords:'F Bb C F',drums:{snare:'x.xxx.x.x.xxx.x.'},parts:[{voice:'bass',mode:'root',octave:2,pattern:'x...x...'}],melody:[{voice:'brass',notes:'F4:2 F4:2 A4:2 C5:4 A4:2 Bb4:4 G4:2 G4:2 C5:8',loop:true,gain:.5}]},{from:30,to:39.9,gain:.3});
    s.bed('crowd_gasp',34,36.8,.2);s.q('footsteps_walk',34,{gain:.5,rate:1.6});s.q('whistle_blow',37.1,{gain:.3});
    for(let at=37.3;at<39.2;at+=.45)s.q('clipboard_clack',at,{gain:.45});
    s.music({bpm:96,chords:'Dm Gm',drums:{snare:'x..xx...x..xxxx.'},parts:[{voice:'bass',mode:'root',octave:2,pattern:'x.......'}]},{from:40,to:44.4,gain:.4});
    s.bed('sub_hull_hum',40,46.5,.25);s.q('clipboard_clack',44.6,{gain:.7});s.q('impact_thud',44.62,{gain:.5});
    const caper={bpm:126,chords:'Am E Am E',drums:{wood:'x...x.x.',shaker:'x.x.x.x.'},parts:[{voice:'bass',mode:'root',octave:2,pattern:'x...x...'},{voice:'marimba',pattern:'..x...x.'}],
      melody:[{voice:'pluck',notes:'A4:2 C5:2 E5:2 C5:2 G#4:4 B4:4',loop:true,gain:.6}]};
    s.music(caper,{from:46.5,to:49.9,gain:.45});s.q('goose_honk',50.1,{gain:.8,rate:.55});s.q('water_blast',50.1,{gain:.3,rate:1.4,to:52.6,fadeOut:.4});s.q('whoosh_slow',50.5,{gain:.5});
    s.q('whoosh_fast',53.1,{gain:.5});s.music(caper,{from:53.5,to:56.8,gain:.45});s.q('riser_short',56.5,{gain:.4});s.q('paper_tear',57.9,{gain:.8,rate:.6});s.q('impact_crash',57.9,{gain:.35});s.q('music_sad_trombone',58.2,{gain:.4});
    s.q('whoosh_fast',60.1,{gain:.5});s.music(caper,{from:61,to:64.2,gain:.45});s.q('drawer_metal',61.8,{gain:.5,rate:.6});s.q('hull_groan',62,{gain:.2});s.q('impact_boom',64.9,{gain:.35});s.q('impact_boom',65.5,{gain:.35});
    s.bed('klaxon_alarm',67,70.4,.2);s.music(march,{from:67,to:70.4,gain:.4});s.q('crowd_gasp',68,{gain:.3});
    s.q('commercial_jingle_sting',70.6,{gain:.45});s.music({bpm:70,chords:'D G',parts:[{voice:'piano',mode:'arp',pattern:'x.x.x.x.'}]},{from:70.6,to:73.4,gain:.3});
    s.q('gameshow_correct',73.4,{gain:.5});s.q('commercial_sparkle',73.9,{gain:.5});s.q('music_fanfare_short',74,{gain:.3});
    s.music({bpm:90,chords:'D A Bm G',drums:{kick:'x.......x.......',crash:'x...............................................................'},
      parts:[{voice:'strings',octave:3,pattern:'x...............',length:16},{voice:'marimba',mode:'arp',pattern:'x.x.x.x.x.x.x.x.',gain:.4},{voice:'bass',mode:'root',octave:2,pattern:'x.......x.......'}],
      melody:[{voice:'brass',notes:'D4:4 A4:8 G4:4 F#4:8 E4:8 F#4:4 B4:8 A4:4 G4:8 B4:8 D5:8 C#5:8 E5:16 D5:32',gain:.7}]},{from:76,to:94,gain:.55,fadeIn:1,fadeOut:1.2});
    s.bed('wind_breeze',78,94,.35);s.q('whoosh_slow',77,{gain:.5});s.q('cork_pop',76.4,{gain:.5});s.q('goose_honk',87,{gain:.2,rate:.45});s.q('goose_honk',92.5,{gain:.3,rate:.5});
    s.bed('wind_breeze',94,99,.12);s.music({bpm:60,chords:'D',melody:[{voice:'bell',notes:'D5:4 F#5:4 A5:8 E5:4 F#5:12',gain:.5}]},{from:96.5,to:101,gain:.35});
    s.q('commercial_pop',97.6,{gain:.3,rate:.5});s.q('water_splash',98.5,{gain:.2,rate:1.5});s.q('paper_rustle',99.9,{gain:.6});s.q('goose_honk',100.3,{gain:.25,rate:1.5});
    s.q('whoosh_slow',100.9,{gain:.4});s.q('impact_boom',101.6,{gain:.5,rate:.7});
    s.music({bpm:80,chords:'D G A D',parts:[{voice:'pad',octave:3,pattern:'x...............',length:16},{voice:'uke',pattern:'x...x.x.'}],melody:[{voice:'whistle',notes:'F#5:4 A5:8 G5:4 E5:8 D5:8',loop:true,gain:.6}]},{from:102,to:108,gain:.35,fadeIn:1});
    s.music({bpm:100,chords:'D Bb C D',drums:{boom:'x.......x.......'},melody:[{voice:'brass',notes:'D4:4 D4:4 A4:8 G4:2 F#4:2 E4:4 D4:16',gain:.9}],parts:[{voice:'strings',octave:3,pattern:'x...............',length:16}]},{from:108,to:112.8,gain:.45});
    s.bed('wind_breeze',113,120,.12);s.q('riser_long',113,{gain:.45});s.q('impact_boom',113.4,{gain:.4});s.q('impact_boom',114,{gain:.4});s.q('goose_honk',118.6,{gain:.5,rate:1.4});
    s.music({bpm:120,chords:'D',melody:[{voice:'brass',notes:'A3:2 D4:6',gain:.8}]},{from:119,to:120,gain:.35,fadeOut:.1});
  }
});
