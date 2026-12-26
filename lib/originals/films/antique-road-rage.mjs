// ANTIQUE ROAD RAGE: a gentle valuation programme. One goose lamp, two heirs, two mobility scooters.
import {defineFilm,clamp,mix,rnd,ease,TAU} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import {INK,CREAM,TEAL,ROSE,GOLD,RALLY,RED,NAVY,gooseLamp,scooter,scooterHead,bunting,hallInside,hallOutside,trestle,cake,cup,teaTrolley,lowerThird,rallyHud,banner,chequer,speedStreaks} from './antique-road-rage-art.mjs';

const person=(id,name)=>({name,rig:asset(id).rig});
const RM={color:'#c8322c',number:'7'},RK={color:'#2f7fd8',number:'12'};

// ---- looks ---------------------------------------------------------------
function daytime(k,{soft=.35,frame=true}={}){
  k.grade('golden',soft);k.vignette(.28,'70,30,10');
  if(frame){k.rr(8,8,1264,704,26,null,{stroke:CREAM,width:18});k.rr(20,20,1240,680,18,null,{stroke:GOLD,width:3})}
}
const rallyStyle={y:652,size:31,bg:'#121a2ef0',fill:'#ffffff',accent:RALLY};
const teaStyle={y:652,size:31,bg:'#fbf1daf2',fill:INK,accent:ROSE};
function face(k,who,s,{x=640,y=330,emotion='neutral',motion='idle',flip=false}={}){k.actor(who,x,y+345*s,s,{emotion,motion,shadow:false,flip})}

// ---- daytime shots -------------------------------------------------------
function coldOpen(k){
  const u=k.p(0,4.5,'linear'),lift=k.p(.5,1.7,'inOut');
  k.cam({zoom:mix(1.08,1.22,u),y:380},()=>{
    place(k,'set.velvet-stage-curtain',640,720);
    k.circle(640,330,470,k.rad(640,330,470,'#ffe8b0aa','#ffe8b000'));
    trestle(k,640,590,760);gooseLamp(k,610,580,1.28,{lit:lift});
    k.layer({y:-lift*760,rot:-lift*14},()=>{k.ctx.beginPath();k.ctx.moveTo(350,590);k.ctx.bezierCurveTo(430,330,470,60,640,60);k.ctx.bezierCurveTo(830,80,850,380,930,590);k.ctx.closePath();k.ink('#7a1f38',{stroke:INK,width:6});for(const [a,b] of [[520,420],[600,300],[690,330],[780,450]])k.line([[640+(a-640)*.3,110],[a,b],[a+(a-640)*.25,578]],'#a3375a',9);k.circle(640,62,22,GOLD,{stroke:INK,width:4})});
  });
  daytime(k);
}
function titles(k){
  const t=k.t-4.5;
  k.bg(TEAL);k.rays(640,330,'#2a857e',{count:22,speed:.02});
  const oval=(x,y,r,u,fn)=>k.layer({x,y,scale:ease.back(clamp(u))},()=>{k.ellipse(0,0,r,r*1.25,CREAM,{stroke:GOLD,width:14});const c=k.ctx;c.save();c.beginPath();c.ellipse(0,0,r-12,r*1.25-12,0,0,TAU);c.clip();fn();c.restore()});
  oval(190,330,135,(t-.3)/.6,()=>face(k,'m',1.55,{x:0,y:-30,emotion:'confident'}));
  oval(1090,330,135,(t-.6)/.6,()=>face(k,'k',1.55,{x:0,y:-30,emotion:'excited'}));
  k.kinetic('ANTIQUE',640,250,{start:4.9,size:124,font:'Cardo',fill:CREAM,style:'rise',by:'char',stagger:.06,stroke:INK,width:7});
  k.kinetic('ROAD',640,375,{start:5.6,size:96,font:'Cardo',italic:true,fill:'#ffe39a',style:'rise',by:'char',stagger:.07,stroke:INK,width:7});
  if(t>2.4){const u=k.p(6.9,7.2,'expoOut');
    k.layer({x:640,y:500,scale:mix(2.6,1,u),rot:-6,alpha:u,skew:-.22},()=>{for(let i=9;i>0;i--)k.text('RAGE',-i*9,i*2,{size:150,font:'Anton',weight:400,fill:RED,alpha:.13,quiet:true});k.text('RAGE',0,0,{size:150,font:'Anton',weight:400,fill:RALLY,stroke:INK,width:12,tracking:8})});
    for(const y of [520,548])k.line([[180,y+30],[mix(180,1100,k.p(7,7.7)),y]],INK,10,{alpha:.55});
  }
  k.text('Heirlooms, gently considered',640,625,{size:34,font:'Lora',italic:true,weight:400,fill:CREAM,alpha:k.p(8.4,9)});
  daytime(k,{soft:.15});
}
function exterior(k){
  const u=k.p(12,17,'inOut');
  k.cam({zoom:mix(1.16,1,u),y:mix(330,360,u)},()=>{
    hallOutside(k);
    k.actor('g',250,690,.8,{motion:'big-wave',emotion:'warm'});k.actor('p',1060,700,.8,{motion:'idle',emotion:'neutral'});
  });
  lowerThird(k,'NETHER WADDLING','Village Hall, a Tuesday',k.p(12.6,13.2,'back')*(1-k.p(16.4,16.9,'in')),{y:590-90});
  daytime(k);
}
// The appraisal table: lamp centre, expert behind it, a brother each side.
function tableScene(k,{m='idle',k2='idle',a='idle',mE='neutral',kE='neutral',lamp=true}={}){
  hallInside(k);
  k.actor('g',80,610,.66,{motion:'idle',emotion:'neutral'});k.actor('p',1200,605,.66,{motion:'nod',emotion:'neutral'});
  k.actor('a',640,735,1.2,{motion:a,emotion:'warm'});
  k.actor('m',270,760,1.25,{motion:m,emotion:mE});k.actor('k',1010,760,1.25,{motion:k2,emotion:kE});
  trestle(k,640,590,500);if(lamp)gooseLamp(k,635,578,.56);
}
function meet(k){
  const u=k.p(17,24,'linear');
  k.cam({zoom:mix(1,1.07,u),y:370},()=>tableScene(k,{a:k.t<20.4?'present':'nod',m:k.t>20.8?'present':'idle',mE:'confident',kE:'warm'}));
  lowerThird(k,'PERCIVAL THIMBLE','Ceramics, teapots and regret',k.p(17.6,18.2,'back')*(1-k.p(21.6,22.1,'in')));
  daytime(k);
}
function claim(k){
  if(k.t<26.65){
    k.cam({zoom:mix(1,1.08,k.p(24,26.65,'linear'))},()=>{hallInside(k,{scroll:300});face(k,'k',3.2,{x:700,emotion:'warm',motion:'present'});});
    lowerThird(k,'KYLE','Nephew. Says he is the favourite.',k.p(24.2,24.6,'back'));
  }else{
    const second=k.t>=28.05;
    k.cam({zoom:second?1.16:1.06,rot:second?3:-3},()=>{hallInside(k,{scroll:second?300:0});face(k,second?'k':'m',3.6,{emotion:second?'excited':'confident',motion:'point'});});
  }
  daytime(k);
}
function examine(k){
  if(k.t<33.4){
    const u=k.p(29.2,33.4,'inOut');
    k.cam({zoom:mix(1.05,1.14,u)},()=>{hallInside(k,{scroll:160});face(k,'a',2.6,{x:330,y:300,emotion:'warm',motion:'think'});trestle(k,900,640,600);gooseLamp(k,900,628,1.15)});
    const lx=mix(1180,1000,u),ly=mix(470,350,u),c=k.ctx;
    c.save();c.beginPath();c.arc(lx,ly,132,0,TAU);c.clip();k.bg(CREAM);k.layer({x:lx,y:ly,scale:2.3},()=>k.layer({x:-lx,y:-ly},()=>gooseLamp(k,900,628,1.15)));c.restore();
    k.circle(lx,ly,132,null,{stroke:'#8a6a2c',width:18});k.line([[lx+96,ly+96],[lx+230,ly+240]],'#6b4a24',34);
  }else{
    const u=k.p(33.4,37,'linear');
    k.bg('#d9dca4');
    k.layer({x:640,y:360,scale:mix(1,1.14,u)},()=>k.layer({x:-640,y:-360},()=>{
      for(let i=0;i<60;i++)k.line([[rnd(i,1)*1280,rnd(i,2)*720],[rnd(i,1)*1280+40-rnd(i,3)*80,rnd(i,2)*720+40]],'#8c8750',2,{alpha:.5});
      for(const [x,y,r] of [[330,300,130],[760,420,100],[990,220,75]]){for(let i=0;i<5;i++)k.ellipse(x+Math.cos(i*1.27)*r*.7,y+Math.sin(i*1.27)*r*.6,r*.62,r*.5,'#e2708d',{stroke:'#a8395c',width:5});k.circle(x,y,r*.42,'#8d2f55')}
      for(let i=0;i<4;i++)k.ellipse(520+i*52-(i===0?30:0),590-Math.sin(i)*26,i?22:36,i?30:46,'#c4546a',{alpha:.85});
      k.ellipse(535,665,90,62,'#c4546a',{alpha:.85});
    }));
    const q=k.p(34.6,35.1,'back');
    k.layer({x:985,y:520,rot:-5,scale:q},()=>{k.rr(-190,-52,380,92,8,CREAM,{stroke:TEAL,width:6});k.text('ONE TOE PRINT',0,12,{size:44,font:'Cardo',fill:INK})});
    k.line([[800,530],[660,620]],TEAL,8,{alpha:q});
  }
  daytime(k);
}
// Bidding: split screen and a price that climbs all the way to seven pounds.
function ticker(k){
  const [value,label]=k.t<39.8?['£5.00','for half']:k.t<41.6?['£6.00','for half']:k.t<44?['£6 + 1 BISCUIT','for half']:['£7 + THE GOOD ONE','for half'];
  k.rr(360,44,560,92,46,NAVY,{stroke:GOLD,width:5});k.text('CURRENT BID',640,74,{size:21,weight:800,fill:GOLD});k.text(value,640,119,{size:42,font:'Cardo',fill:CREAM,small:true,quiet:true,max:520});
}
function bidding(k){
  const slide=1-k.p(37,37.5,'expoOut'),mHot=(k.t<39.8)||(k.t>=41.6&&k.t<44),zoom=.04*k.p(37,46.6,'linear');
  const side=(who,x,scroll,hot,color)=>{k.rect(-80,-80,1440,880,color);k.layer({x,y:360,scale:1+zoom+(hot?.08:0)},()=>k.layer({x:-640,y:-360},()=>{hallInside(k,{scroll});face(k,who,3,{emotion:hot?'confident':'suspicious',motion:hot?'present':'arms-folded'})}))};
  hallInside(k);
  k.split([
    {pts:[[-slide*700,0],[690-slide*700,0],[590-slide*700,720],[-slide*700,720]],draw:()=>side('m',320,0,mHot,'#c8322c')},
    {pts:[[690+slide*700,0],[1280+slide*700,0],[1280+slide*700,720],[590+slide*700,720]],draw:()=>side('k',960,300,!mHot,'#2f7fd8')}
  ],{gap:14,color:CREAM});
  if(k.t>37.5)ticker(k);
  daytime(k,{frame:false});
}
function notAuction(k){
  k.cam({zoom:mix(1.02,1.1,k.p(46.6,49.1,'linear'))},()=>{hallInside(k,{scroll:160});face(k,'a',3.3,{emotion:'warm',motion:'idle'});});
  lowerThird(k,'PERCIVAL THIMBLE','Still perfectly calm',k.p(46.8,47.2,'back'));
  daytime(k);
}
function grab(k){
  const u=k.p(49.6,50.3,'back'),lift=k.p(49.9,50.6,'back');
  k.cam({zoom:mix(1,1.12,k.p(49.1,52.6,'linear')),rot:mix(0,-7,u),shake:k.on(50,50.4)?14:0},()=>{
    tableScene(k,{k2:'celebrate',m:'surprised',mE:'nervous',kE:'excited',lamp:k.t<49.9});
    if(k.t>=49.9)gooseLamp(k,mix(635,900,lift),mix(578,300,lift),mix(.56,.6,lift),{rot:mix(0,18,lift)});
  });
  daytime(k,{soft:.35*(1-k.p(51,52.6)),frame:k.t<51.6});
}

// ---- rally shots ---------------------------------------------------------
function grid(k){
  const t=k.t;
  k.cam({zoom:mix(1.12,1,k.p(52.6,56,'out')),y:380},()=>{
    hallInside(k);
    chequer(k,560,520,4,6,36);
    scooter(k,'k',870,585,1,{...RK,emotion:'excited',lamp:true,flip:true});
    scooter(k,'m',400,680,1.12,{...RM,emotion:'confident'});
  });
  k.rect(0,0,1280,720,NAVY,{alpha:.18});
  if(t>=56.9){const go=t>=58.3;
    k.rr(470,50,340,112,20,'#111',{stroke:'#fff',width:4});
    for(let i=0;i<3;i++)k.circle(540+i*100,106,36,go?'#3ddc55':t>57.3+i*.4?RED:'#3a1d1d',{stroke:'#000',width:4});
    if(go)banner(k,'GO!',640,290,{size:130,u:k.p(58.3,58.45,'expoOut')});
  }else{
    banner(k,'VILLAGE HALL GRAND PRIX',640,110,{size:58,u:k.p(52.9,53.4,'expoOut')});
  }
}
// Side-on tracking shot: the hall scrolls, the pair trade places.
function track(k){
  const t=k.t-59,lead=Math.sin(t*1.1-1.2)*170,speed=3.6+Math.sin(t*2.2)*.5+clamp(t/2)*.6;
  k.cam({zoom:1.04,rot:-1.5},()=>{
    hallInside(k,{scroll:t*520});
    for(let i=0;i<4;i++){const x=1500-((t*520+i*520)%2080);k.actor(i%2?'g':'p',x,560,.66,{motion:i%2?'surprised':'idle',emotion:i%2?'excited':'deadpan'});if(i%2===0){trestle(k,x+170,480,200,{h:80,trim:TEAL});cake(k,x+170,468,.8)}}
    scooter(k,'k',720-lead,590,.94,{...RK,emotion:'excited',lamp:true});
    scooter(k,'m',560+lead,690,1.05,{...RM,emotion:'confident'});
  });
  speedStreaks(k,{alpha:.45,y0:180,y1:640,n:16});
  rallyHud(k,{clock:t+1.5,speed,lead:lead>0?'MATTHEW':'KYLE'});
}
function headOn(k){
  const u=k.p(66,72,'linear'),t=k.t;
  k.cam({shake:4,rot:Math.sin(t*1.7)*3},()=>{
    hallInside(k);
    k.rect(-200,466,1700,400,'#9a6a3c');
    k.poly([[560,466],[720,466],[1500,760],[-220,760]],'#c99a62');
    for(let i=0;i<6;i++){const q=((t*1.4+i/6)%1)**2;k.rect(630-q*20,470+q*260,20+q*40,10+q*46,CREAM)}
    for(const side of [-1,1])for(let i=0;i<3;i++){const q=((t*.7+i/3)%1)**2;cake(k,640+side*(110+q*760),480+q*250,.3+q*1.4,i%2?'#f3a6bd':'#bfe3a8')}
    scooterHead(k,'k',mix(860,930,u)+Math.sin(t*2.3)*50,mix(590,620,u),mix(.8,.96,u),{...RK,emotion:'excited',lamp:true,lean:Math.sin(t*2.3)*5});
    scooterHead(k,'m',mix(420,450,u)+Math.sin(t*1.9+2)*40,mix(620,690,u),mix(.86,1.18,u),{...RM,emotion:'confident',lean:Math.sin(t*1.9)*5});
  });
  speedStreaks(k,{alpha:.3,y0:100,y1:420,n:12});
  rallyHud(k,{clock:t-57,speed:4.3+Math.sin(t*3)*.4});
  banner(k,'TOMBOLA CORNER',640,205,{size:40,u:k.p(66.4,66.8,'expoOut')*(1-k.p(70,70.4,'in'))});
}
// Daytime calm in the eye of the storm.
function toCamera(k){
  const t=k.t;
  k.cam({zoom:mix(1,1.07,k.p(72,78,'linear'))},()=>{
    hallInside(k);
    for(const [at,who,o,dir] of [[72.7,'m',RM,1],[73.3,'k',RK,1],[75.6,'k',RK,-1],[76.9,'m',RM,1]]){const q=(t-at)/1.15;if(q>0&&q<1){const x=dir>0?mix(-240,1500,q):mix(1500,-240,q);
      for(let i=3;i>0;i--)scooter(k,null,x-dir*i*46,560,.8,{...o,flip:dir<0,bob:0});scooter(k,who,x,560,.8,{...o,flip:dir<0,emotion:'excited',lamp:who==='k'})}}
    face(k,'a',2.5,{x:640,y:320,emotion:'warm',motion:t<75?'idle':'nod'});
    cup(k,815,505,2.1,t>76.9&&t<77.8?Math.sin(t*30)*6:0);
  });
  lowerThird(k,'PERCIVAL THIMBLE','Has not noticed anything',k.p(72.3,72.8,'back'));
  daytime(k);
}
// Overhead circuit map with sector times.
const LOOP=[[250,200],[640,170],[1010,210],[1060,380],[990,520],[660,480],[420,540],[230,450]];
function along(u){const n=LOOP.length,f=((u%1)+1)%1*n,i=Math.floor(f),a=LOOP[i],b=LOOP[(i+1)%n];return [mix(a[0],b[0],f-i),mix(a[1],b[1],f-i)]}
function circuit(k){
  const t=k.t-78;
  k.bg(NAVY);k.grid({gap:64,color:'#ffffff14'});
  k.rr(130,100,1040,520,30,'#1d2a4a',{stroke:'#ffffff55',width:6});
  const path=[...LOOP,LOOP[0]];k.line(path,'#3c4a70',62);k.line(path,'#fff',3,{alpha:.5});
  chequer(k,612,142,2,4,14);
  const prop=(x,y,label,color)=>{k.rr(x-90,y-30,180,60,10,color,{stroke:INK,width:4});k.text(label,x,y+9,{size:26,font:'Anton',weight:400,fill:INK})};
  prop(420,300,'TOMBOLA',GOLD);prop(640,365,'TEA URN','#9fd8cf');prop(860,300,'JUMBLE','#f3a6bd');
  for(const [who,o,off,rate] of [['M',RM,.02,.17],['K',RK,0,.165]]){
    const u=off+t*rate+(who==='K'?.03*Math.sin(t*2):0);
    for(let i=14;i>0;i--){const [x,y]=along(u-i*.008);k.circle(x,y,14*(1-i/16),o.color,{alpha:.4})}
    const [x,y]=along(u);k.circle(x,y,28,o.color,{stroke:'#fff',width:5});k.text(who,x,y+11,{size:30,font:'Anton',weight:400,fill:'#fff',small:true,quiet:true});
  }
  rallyHud(k,{lap:'LAP 2',clock:20+t,speed:3.9+Math.sin(t*4)*.3,lead:'MATTHEW'});
  banner(k,'SECTOR 2: PERSONAL BEST',640,70,{size:38,u:k.p(79.4,79.8,'expoOut')});
}
function pits(k){
  if(k.t<87.5){
    k.cam({zoom:mix(1.02,1.1,k.p(84,87.5,'linear'))},()=>{
      hallInside(k,{scroll:420});
      k.actor('g',960,690,1.15,{motion:'present',emotion:'deadpan'});
      scooter(k,'k',480,690,1.25,{...RK,emotion:'excited',lamp:true});
      trestle(k,1070,600,360,{trim:TEAL});cake(k,1140,588,1.1);
      const u=k.p(85,86.2,'inOut');k.layer({x:mix(890,590,u),y:mix(450,400,u)},()=>{k.ellipse(0,0,40,27,'#e7b56a',{stroke:INK,width:4});k.ellipse(0,-12,26,11,'#b23a48');k.ellipse(0,-20,16,9,CREAM)});
    });
    banner(k,'PIT STOP',300,190,{size:64,u:k.p(84.2,84.6,'expoOut')});
  }else{
    k.cam({zoom:1.08,rot:5,shake:3},()=>{hallInside(k,{scroll:100});face(k,'k',3.5,{emotion:'excited',motion:'celebrate'});});
    speedStreaks(k,{alpha:.3,n:10});
  }
  rallyHud(k,{lap:'LAP 2',clock:26+k.t-84,speed:k.t<87.5?0:4.8,lead:'MATTHEW'});
}
// Onboard Matthew's scooter: tiller in the foreground, the hall rushing at the lens.
function onboard(k){
  const t=k.t;
  if(t<94.7){
    const q=clamp((t-91)/3.7);
    k.cam({shake:6,rot:Math.sin(t*2)*4},()=>{
      hallInside(k,{scroll:Math.sin(t)*90});
      const s=mix(.6,2.1,q*q);
      k.layer({x:640,y:mix(330,230,q),scale:s},()=>{k.rr(-110,-60,220,300,8,'#8a5a3c',{stroke:INK,width:6});k.circle(70,100,11,GOLD,{stroke:INK,width:3});k.rr(-78,-36,156,54,6,CREAM,{stroke:INK,width:3});k.text('LADIES',0,5,{size:40,font:'Cardo',fill:INK})});
      scooterHead(k,'k',mix(1180,1010,q),640,.75,{...RK,emotion:'excited',lamp:true});
    });
    k.line([[150,760],[420,590],[860,590],[1130,760]],'#3a3d47',46);for(const x of [420,860])k.circle(x,590,40,'#17181e',{stroke:'#000',width:4});
    k.rr(500,575,280,170,30,'#c8322c',{stroke:INK,width:6});k.circle(640,640,42,CREAM,{stroke:INK,width:4});k.text('7',640,658,{size:52,font:'Anton',weight:400,fill:INK,small:true,quiet:true});
    k.rr(52,190,256,48,6,'#000a');k.circle(76,214,9,RED);k.text('ONBOARD CAM',192,224,{size:26,font:'Anton',weight:400,fill:'#fff'});
  }else{
    k.cam({zoom:mix(1.05,1.16,k.p(94.7,99,'linear'))},()=>{hallInside(k,{scroll:100});face(k,'k',3.3,{x:420,emotion:'warm',motion:'point-left'});
      k.layer({x:990,y:330},()=>{k.rr(-130,-170,260,480,8,'#8a5a3c',{stroke:INK,width:6});k.rr(-98,-140,196,66,6,CREAM,{stroke:INK,width:3});k.text('LADIES',0,-92,{size:50,font:'Cardo',fill:INK})})});
  }
  rallyHud(k,{lap:'LAP 3',clock:34+t-91,speed:5.2+Math.sin(t*5)*.5,lead:'MATTHEW'});
}
// Showstopper: the tea trolley jump, stopped dead in mid-air while the camera flies round it.
const JUMP=[
  {z:1800,draw:k=>k.layer({x:640,y:360,scale:2.1},()=>k.layer({x:-640,y:-360},()=>hallInside(k)))},
  {z:1350,draw:k=>{k.actor('g',150,700,1,{motion:'surprised',emotion:'excited'});k.actor('p',1150,700,1,{motion:'surprised',emotion:'nervous'});k.actor('a',660,690,.9,{motion:'think',emotion:'warm'})}},
  {z:1000,draw:k=>{teaTrolley(k,640,800,1.05);scooter(k,'m',330,490,.95,{...RM,rot:-15,emotion:'nervous',spin:2});scooter(k,'k',980,450,.9,{...RK,rot:13,flip:true,emotion:'excited',spin:1})}},
  {z:800,draw:k=>{gooseLamp(k,660,410,.6,{rot:28,lit:1});for(let i=0;i<6;i++)cup(k,330+rnd(i,3)*640,360+rnd(i,4)*230,.7+rnd(i,5)*.3,rnd(i,6)*360);for(let i=0;i<40;i++)k.circle(520+rnd(i,7)*300,330+rnd(i,8)*220,3+rnd(i,9)*8,'#a8763cdd')}},
  {z:640,draw:k=>{cake(k,120,640,1.4);cake(k,1180,180,1.1,'#bfe3a8')},blur:1.5}
];
function jump(k){
  const t=k.t;
  if(t<101){ // the run-up
    const u=k.p(99,101,'in');
    k.cam({zoom:1.05,shake:5},()=>{hallInside(k,{scroll:u*900});teaTrolley(k,mix(1550,760,u),680,1.05);scooter(k,'k',mix(180,300,u),600,.9,{...RK,emotion:'excited',lamp:true});scooter(k,'m',mix(-100,420,u),690,1.05,{...RM,emotion:'confident'})});
    speedStreaks(k,{alpha:.5,n:18});
  }else{
    asset('shot.bullet-time').run(k,{start:101,freeze:101,planes:JUMP,aperture:6,bars:false,
      moves:[[0,[640,360,0,0]],[2,[430,330,230,-7]],[4.2,[850,400,280,8]],[6.4,[660,300,170,-3]],[9,[640,360,-60,0]]],
      notes:[{text:'MATTHEW: NO BRAKES',x:330,y:250,z:1000,from:.5,to:2.8,side:1},{text:'KYLE: NO HANDS',x:980,y:220,z:1000,from:3,to:5.3,side:-1},{text:'HEIRLOOM: NO INSURANCE',x:570,y:200,z:800,from:5.6,to:8.4,side:1}]});
  }
  rallyHud(k,{lap:'LAP 3',clock:t<101?42+t-99:44,speed:t<101?6.1:0,lead:'MATTHEW'});
}
// The lamp falls; the expert catches it without looking.
function catchIt(k){
  const t=k.t,u=k.p(110,111,'in'),held=t>=111;
  k.cam({zoom:held?mix(1.14,1.2,k.p(111,115,'linear')):1,shake:k.on(111,111.3)?10:0},()=>{
    hallInside(k,{scroll:160});
    k.actor('a',640,920,2,{motion:'present',emotion:'warm'});
    gooseLamp(k,held?800:mix(980,800,u),held?650:mix(-60,650,u),.85,{rot:held?0:mix(200,0,u)});
    cup(k,420,610,1.8);
  });
  if(!held){speedStreaks(k,{alpha:.3,n:8});rallyHud(k,{lap:'FINISH',clock:44+t-110,speed:0,lead:'MATTHEW'})}
  else daytime(k,{soft:.35*k.p(111,111.6),frame:t>111.4});
}

// ---- the valuation -------------------------------------------------------
function brothers(k,{mE='nervous',kE='nervous',m='nervous',k2='nervous',zoom=1}={}){
  k.cam({zoom},()=>{hallInside(k,{scroll:420});face(k,'m',2.3,{x:390,y:400,emotion:mE,motion:m});face(k,'k',2.3,{x:890,y:400,emotion:kE,motion:k2})});
}
function drumroll(k){
  const t=k.t;
  if(t<118.4){
    k.cam({zoom:mix(1,1.12,k.p(115,118.4,'linear')),y:370},()=>tableScene(k,{a:'present',m:'nervous',k2:'nervous',mE:'nervous',kE:'excited'}));
  }else if(t<121.3){
    if(t<119.8){k.cam({zoom:mix(1.05,1.15,k.p(118.4,119.8,'linear')),rot:-4},()=>{hallInside(k);face(k,'m',4.4,{emotion:'nervous'})})}
    else k.cam({zoom:mix(1.05,1.15,k.p(119.8,121.3,'linear')),rot:4},()=>{hallInside(k,{scroll:300});face(k,'k',4.4,{emotion:'excited'})});
  }else{
    k.cam({zoom:1.04},()=>{hallInside(k,{scroll:160});face(k,'a',2.5,{x:380,y:390,emotion:'warm'});trestle(k,930,640,520);gooseLamp(k,930,628,1.05)});
  }
  daytime(k);
}
function valueCard(k,label,value,u,{y=104}={}){if(u<=0)return;k.layer({x:640,y,scale:.8*ease.back(clamp(u))},()=>{k.rr(-330,-82,660,164,20,CREAM,{stroke:TEAL,width:8});k.rr(-314,-66,628,132,12,null,{stroke:GOLD,width:3});k.text(label,0,-28,{size:28,font:'Lora',italic:true,weight:400,fill:TEAL});k.text(value,0,48,{size:76,font:'Cardo',fill:INK,max:600})})}
function twoPounds(k){
  if(k.t<123.6){drumroll(k);valueCard(k,'AUCTION ESTIMATE','£2',k.p(121.6,122,'linear'));return}
  brothers(k,{mE:'exhausted',kE:'shy',m:'concerned',k2:'idle',zoom:mix(1,1.06,k.p(123.6,125.3,'linear'))});
  daytime(k);
}
function pair(k){
  if(k.t<129.8){
    k.cam({zoom:mix(1,1.15,k.p(125.3,129.8,'linear')),rot:-2},()=>{hallInside(k,{scroll:160});face(k,'a',3.1,{emotion:'warm',motion:'think'})});
  }else if(k.t<133.1){
    brothers(k,{mE:'excited',kE:'excited',m:'surprised',k2:'celebrate',zoom:1.04});
    valueCard(k,'AS A PAIR','£40,000',k.p(130,130.4,'linear'));
  }else{
    k.cam({zoom:1.08},()=>{hallInside(k,{scroll:300});face(k,'k',3.6,{emotion:'suspicious',motion:'think'})});
  }
  daytime(k);
}
function theOther(k){
  const t=k.t;
  if(t<137){
    k.cam({zoom:mix(1,1.08,k.p(135.2,137,'linear'))},()=>{hallInside(k);face(k,'a',2.6,{x:420,y:290,emotion:'warm',motion:'present'});trestle(k,900,620,460);
      const u=k.p(135.6,136.3,'back');gooseLamp(k,900,610,.95,{lit:u,flip:true});k.layer({y:-u*640},()=>{k.ctx.beginPath();k.ctx.moveTo(720,620);k.ctx.bezierCurveTo(780,400,800,150,910,150);k.ctx.bezierCurveTo(1030,170,1040,420,1090,620);k.ctx.closePath();k.ink('#7a1f38',{stroke:INK,width:6})})});
  }else{
    const q=k.p(138,139.6,'in');
    k.cam({zoom:1.03},()=>{hallInside(k,{scroll:200});
      scooter(k,'a',mix(520,1700,q),690,1.3,{color:'#2f6b3a',number:'1',emotion:'warm'});
      if(q<1)gooseLamp(k,mix(720,1900,q),470,.45,{flip:true});
    });
    if(q>0)speedStreaks(k,{alpha:.5*q,n:12});
  }
  daytime(k,{frame:t<138.4});
}
function chase(k){
  const t=k.t-139.2;
  k.cam({rot:-2},()=>{hallInside(k,{scroll:t*480});
    scooter(k,'a',mix(700,1150,clamp(t/3.3)),590,.85,{color:'#2f6b3a',number:'1',emotion:'warm',lamp:true});
    scooter(k,'k',mix(-260,520,ease.out(clamp((t-.5)/2.4))),640,.95,{...RK,emotion:'excited'});
    scooter(k,'m',mix(-240,260,ease.out(clamp(t/2.2))),700,1.08,{...RM,emotion:'angry'});
  });
  speedStreaks(k,{alpha:.35,n:14});
  rallyHud(k,{lap:'LAP 4',clock:t,speed:5.6+Math.sin(t*4)*.3,lead:'MATTHEW'});
}
function endCard(k){
  k.bg(TEAL);k.rays(640,360,'#2a857e',{count:22,speed:.015});
  k.rr(150,70,980,520,30,CREAM,{stroke:GOLD,width:12});
  k.text('ANTIQUE ROAD RAGE',640,170,{size:70,font:'Cardo',fill:INK});
  k.text('Next week: a haunted butter dish',640,230,{size:34,font:'Lora',italic:true,weight:400,fill:ROSE});
  k.line([[380,262],[900,262]],GOLD,4);
  [['1st','Mr P. Thimble'],['2nd','Matthew (on foot)'],['3rd','Kyle (in the ladies)']].forEach(([p,n],i)=>{const u=k.p(143.4+i*.4,143.9+i*.4,'back');if(u<=0)return;k.layer({x:640,y:325+i*66,scale:u},()=>{k.text(p,-190,0,{size:40,font:'Anton',weight:400,fill:TEAL});k.text(n,-120,0,{size:38,font:'Cardo',fill:INK,align:'left'})})});
  gooseLamp(k,1030,570,.55,{lit:1});
  daytime(k,{soft:.15});
}
function postCredits(k){
  const wink=k.t>148.2&&k.t<149.3;
  k.bg('#140d18');k.circle(640,330,480,k.rad(640,330,480,'#6a4a2a','#14101800'));
  k.cam({zoom:mix(1,1.12,k.p(147,150,'linear'))},()=>{trestle(k,640,590,620,{cloth:'#d8c8a0'});gooseLamp(k,610,578,1.2,{wink,lit:k.t<149.6?1:0})});
  k.vignette(.6);
}

const SHOTS=[[0,coldOpen],[4.5,titles],[12,exterior],[17,meet],[24,claim],[29.2,examine],[37,bidding],[46.6,notAuction],[49.1,grab],[52.6,grid],[59,track],[66,headOn],[72,toCamera],[78,circuit],[84,pits],[91,onboard],[99,jump],[110,catchIt],[115,drumroll],[121.3,twoPounds],[125.3,pair],[135.2,theOther],[139.2,chase],[142.8,endCard],[147,postCredits]];
const inRally=t=>(t>=52.6&&t<72)||(t>=78&&t<111)||(t>=139.2&&t<142.8);

// ---- score ---------------------------------------------------------------
const parlour={bpm:112,swing:.12,chords:'C Am F G',drums:{shaker:'x.x.',snap:'....x.......x...'},
  parts:[{voice:'uke',pattern:'x.xx.xx.',gain:.45},{voice:'bass',mode:'root',octave:2,pattern:'x.......x.......'}],
  melody:[{voice:'marimba',notes:'E5:2 G5:2 C6:4 B5:2 A5:2 E5:4 F5:2 A5:2 C6:4 D6:4 B5:4',loop:true,gain:.4}]};
const rally={bpm:150,chords:'Am F C G',drums:{kick:'x...x...x...x...',snare:'....x.......x...',hat:'x.xxx.xx'},
  parts:[{voice:'bass',mode:'root',octave:2,pattern:'x.x.x.x.x.x.x.x.',gain:.55},{voice:'saw',pattern:'x..x..x.',gain:.18,octave:3}],
  melody:[{voice:'brass',notes:'A4:2 C5:2 E5:4 D5:2 C5:2 A4:4 C5:2 E5:2 G5:4 D5:4 B4:4',loop:true,gain:.35}]};
const waiting={bpm:80,chords:'Am Dm E Am',drums:{wood:'x...x...x...x...'},
  parts:[{voice:'strings',pattern:'x...............',length:15,gain:.45},{voice:'sub',mode:'root',octave:2,pattern:'x.......',length:6}]};
const signoff={bpm:112,chords:'C F G C',drums:{shaker:'x.x.'},parts:[{voice:'uke',pattern:'x.xx.xx.',gain:.45},{voice:'bass',mode:'root',octave:2,pattern:'x.......'}],
  melody:[{voice:'whistle',notes:'G5:4 E5:4 A5:4 F5:4 B5:4 D6:4 C6:8',gain:.4}]};

export default defineFilm({
  id:'antique-road-rage',title:'ANTIQUE ROAD RAGE',tagline:'Two heirs. One goose lamp. Four miles an hour.',seconds:150,
  cast:{m:person('character.matthew-carry-on','Matthew'),k:person('character.kyle-carry-on','Kyle'),a:person('character.dr-abara','Mr Thimble'),g:person('character.grandma','Mrs Crumb'),p:person('character.mrs-petrakis','Mrs Pike')},
  lines:[
    {from:.7,to:4.3,who:'a',text:'Oh, my. Somebody made this on purpose.'},
    {from:12.6,to:16.6,who:null,text:'This week we visit the village hall at Nether Waddling.'},
    {from:17.3,to:20.5,who:'a',text:'Now, what have we brought in today?'},
    {from:20.8,to:23.9,who:'m',text:"Our great-aunt's goose lamp. Priceless."},
    {from:24.3,to:26.6,who:'k',text:'She left it to her favourite.'},
    {from:26.7,to:28,who:'m',text:'Me.'},
    {from:28.1,to:29.2,who:'k',text:'Me.'},
    {from:29.6,to:33.2,who:'a',text:'Remarkable. The beak has been glued on twice.'},
    {from:33.6,to:36.8,who:'a',text:'And the roses were painted with a foot.'},
    {from:37.6,to:39.7,who:'m',text:'Five pounds for your half.'},
    {from:39.9,to:41.4,who:'k',text:'Six pounds.'},
    {from:41.7,to:43.8,who:'m',text:'Six, and a biscuit.'},
    {from:44.1,to:46.4,who:'k',text:'Seven, and the good biscuit.'},
    {from:46.7,to:49,who:'a',text:'Gentlemen, this is not an auction.'},
    {from:49.3,to:52.4,who:'k',text:'First one round the hall keeps it!'},
    {from:53.2,to:55.2,who:'m',text:'I hired the fast one.'},
    {from:55.4,to:57.4,who:'k',text:'I hired the faster one.'},
    {from:59.5,to:63.5,who:null,text:"And they're off! All four miles an hour of it!"},
    {from:66.5,to:70,who:null,text:'Matthew takes the inside line past the tombola!'},
    {from:72.5,to:77.6,who:'a',text:'The base is later, of course. Probably a soap dish.'},
    {from:80,to:83.6,who:null,text:'Nothing between them as they round the jumble.'},
    {from:84.3,to:87.3,who:null,text:'Kyle pits for a fresh battery and a scone.'},
    {from:87.7,to:90.4,who:'k',text:'Jam first! No time to argue!'},
    {from:91.6,to:94.3,who:'m',text:'I can see the finish line!'},
    {from:95,to:98,who:'k',text:"That's the ladies' toilets."},
    {from:99.2,to:102.6,who:null,text:'Nobody has ever cleared the tea trolley!'},
    {from:105,to:107.4,who:'m',text:'Not the heirloom!'},
    {from:111.5,to:114.6,who:'a',text:'Got it. Now do sit still, both of you.'},
    {from:115.3,to:118.7,who:'a',text:'At auction, I would expect this to fetch...'},
    {from:121.6,to:123.4,who:'a',text:'...two pounds.'},
    {from:125.8,to:129.4,who:'a',text:'Unless, of course, it were one of a pair.'},
    {from:130,to:132.9,who:'a',text:'Then forty thousand, for the two.'},
    {from:133.3,to:135,who:'k',text:"Where's the other one?"},
    {from:135.5,to:138.5,who:'a',text:'I bought it this morning. For a pound.'},
    {from:139.6,to:141.8,who:'m',text:'After that teapot man!'},
    {from:147.4,to:149.4,who:null,text:'Honk.'}
  ],
  draw(k){
    k.captionStyle=inRally(k.t)?rallyStyle:teaStyle;
    let shot=SHOTS[0][1];for(const [at,fn] of SHOTS)if(k.t>=at)shot=fn;
    shot(k);
    k.wipe(12,{colors:[CREAM],type:'circle',dur:.5});
    k.wipe(52.6,{type:'bars',colors:[RED,RALLY,NAVY],dur:.8});
    k.wipe(72,{type:'slide',colors:[CREAM],dur:.5});
    k.wipe(78,{type:'bars',colors:[RALLY,NAVY],dur:.5});
    k.wipe(115,{type:'circle',colors:[TEAL],dur:.6});
    k.wipe(142.8,{type:'bars',colors:[CREAM,TEAL],dur:.6});
    k.fade(0,.3);k.fade(149.5,150,{out:true});
  },
  sound(s){
    const m=(tune,from,to,gain=.5,o={})=>s.music(tune,{from,to,gain,...o});
    // parlour
    m(parlour,0,4.3,.3);s.q('fabric_rustle',.5,{gain:.7});s.q('crowd_gasp',1.4,{gain:.3});
    m(parlour,4.5,12,.55);s.q('commercial_sparkle',5,{gain:.4});s.q('impact_thud',6.9,{gain:.5});s.q('truck_rev',7,{gain:.3,rate:1.9,to:8.4,fadeOut:.4});
    s.bed('amb_outdoor_park',12,17,.3);m(parlour,12,24,.4);
    s.bed('amb_banquet_hall',17,46,.18);s.q('cup_set_down',19,{gain:.4});m(parlour,24,26.6,.3);
    s.q('commercial_pop',26.7,{gain:.45});s.q('commercial_pop',28.1,{gain:.45,rate:1.25});
    m(waiting,29.2,37,.4);s.q('glass_clink',31,{gain:.3});s.q('camera_click',34.6,{gain:.5});
    m(waiting,37,46.4,.5);for(const t of [37.6,39.9,41.7,44.1])s.q('gameshow_wheel_tick',t,{gain:.35});s.q('gameshow_correct',44.2,{gain:.25});
    s.q('impact_thud',46.6,{gain:.25});m(parlour,46.7,49.1,.25);
    s.q('reverse_swell',48.6,{gain:.4});s.q('crowd_gasp',50,{gain:.5});s.q('impact_boom',50,{gain:.35});s.q('riser_short',51,{gain:.5});s.bed('amb_banquet_hall',46,52.6,.25);
    // rally
    s.q('whoosh_fast',52.3,{gain:.6});m(rally,52.6,57,.35);for(const t of [57.3,57.7,58.1])s.q('gameshow_timer',t,{gain:.5,to:t+.35});s.q('whistle_blow',58.6,{gain:.5,to:59.6,fadeOut:.2});
    s.bed('sub_hull_hum',53,72,.2);s.bed('amb_arena_crowd',58.6,72,.22);
    m(rally,58.8,72,.5);s.q('truck_rev',58.7,{gain:.35,rate:2,to:60.2,fadeOut:.4});s.q('goose_honk',62.5,{gain:.25,rate:1.6});s.q('whoosh_fast',64,{gain:.35,pan:-.5});s.q('goose_honk',68,{gain:.25,rate:1.4,pan:.5});s.q('crowd_oooh',69.5,{gain:.35});
    m(parlour,72,78,.3);for(const t of [72.8,73.4,75.7,77])s.q('whoosh_fast',t,{gain:.45,rate:1.3,pan:t>75?.5:-.5});s.q('cup_set_down',77.1,{gain:.4});
    m(rally,78,91,.45);s.bed('sub_hull_hum',78,101,.18);s.bed('amb_arena_crowd',78,101,.2);s.q('sonar_ping',79.4,{gain:.25,to:80.4,fadeOut:.3});
    s.q('impact_metal_clang',84.2,{gain:.25,to:85,fadeOut:.3});s.q('commercial_pop',86.2,{gain:.5});s.q('truck_rev',89.8,{gain:.35,rate:2,to:91,fadeOut:.3});
    m(rally,91,95,.55);s.q('riser_long',91,{gain:.35,to:94.7});s.q('door_close',94.7,{gain:.5});s.q('gameshow_wrong',97.9,{gain:.35});
    m(rally,99,101,.6);s.q('crowd_gasp',100.8,{gain:.5});s.q('impact_boom',101,{gain:.4});
    m(asset('music.epic-battle').tune,101,109.8,.45);s.q('whoosh_slow',103,{gain:.35});s.q('whoosh_slow',105.2,{gain:.35});s.q('whoosh_slow',107.4,{gain:.35});s.bed('wind_breeze',101,110,.2);
    s.q('whoosh_fast',110.4,{gain:.5});s.q('impact_thud',111,{gain:.55});s.q('glass_clink',111.05,{gain:.4});
    // valuation
    s.bed('amb_banquet_hall',111,135,.16);m(parlour,111.4,115,.3);
    m(waiting,115,121.2,.5);s.q('riser_long',117,{gain:.3,to:121,fadeOut:.1});s.q('gameshow_reveal',121.6,{gain:.4});
    s.q('music_sad_trombone',123.3,{gain:.45});m(waiting,125.5,130,.4);
    s.q('gameshow_jackpot',130,{gain:.4});s.q('crowd_cheer',130.2,{gain:.3,to:132.8,fadeOut:.4});m(waiting,133,135.5,.3);
    s.q('fabric_rustle',135.6,{gain:.7});s.q('music_suspense_stab',135.8,{gain:.35});m(parlour,136.4,138,.25);
    s.q('truck_rev',138,{gain:.45,rate:2.1,to:139.6,fadeOut:.5});s.q('goose_honk',138.4,{gain:.3,rate:1.5});
    m(rally,139,142.8,.55);s.bed('sub_hull_hum',139,142.8,.2);
    m(signoff,142.8,147.2,.6);s.q('crowd_applause_small',143,{gain:.3,to:146.8,fadeOut:.5});
    s.bed('amb_studio_room',146.8,150,.5);m(waiting,147,148.2,.2);s.q('goose_honk',147.4,{gain:.55,rate:.85});s.q('light_switch',149.6,{gain:.6});
  }
});
