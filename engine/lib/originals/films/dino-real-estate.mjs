// JURASSIC OPEN HOUSE: one cave, one volcano, three very particular buyers. Pure function of time.
import {defineFilm,ease,clamp,mix,rnd} from '../cine.mjs';
import * as DW from '../../shows/dead-weight/world.mjs';
import {asset,place} from '../../assets/index.mjs';
import {trike,rex,stego,ptero,volcano,caveHouse,caveRoom,lavaFlood,yardSign} from './dino-real-estate-art.mjs';

const CREAM='#fff6e0',GOLD='#ffd23f',INK='#2a1c16',RUST='#c23b33';
const lt=(k,a)=>k.t-a;
const glide=u=>ease.inOut(clamp(u)),settle=u=>ease.out(clamp(u));
const run=(k,id,opts)=>asset(id).run(k,opts);

const lines=[
  [1,3.4,'m','It is not a volcano.'],
  [3.8,7.2,'m','It is a neighbour with features.'],
  [14.6,17.6,'m','Cosy. Original. Mostly rock.'],
  [18,21.6,'k','I wrote the listing. I cannot write.'],
  [22.4,25.6,'m','Welcome to number four Lava Lane!'],
  [26,29.4,'k','I put out snacks. They are also rocks.'],
  [34.2,37.6,'Patty','We were promised a back yard.'],
  [38,41.4,'m','Madam, the whole planet is out back.'],
  [44.4,46.6,'m','Open concept!'],
  [47,49.8,'Patty','There is no front door.'],
  [50.2,52.2,'m','Open. Concept.'],
  [52.6,55,'Gordon','Where is the kitchen?'],
  [55.4,58,'k','You are standing on it.'],
  [59.2,62.6,'Linda','Can I reach the high cupboards?'],
  [63,66.6,'m','Everything is within reach of somebody.'],
  [67,70.8,'k','I can reach it. One goat per cupboard.'],
  [72.6,76,'Dale','The HOA does not permit lava.'],
  [76.4,79,'m','That is a water feature.'],
  [79.4,81.6,'Dale','That is not water.'],
  [82,85.2,'k','It is if you are brave.'],
  [86.4,88.6,'Patty','Too damp.'],
  [89,91.2,'Gordon','Too many bones.'],
  [91.6,93.8,'Linda','Too on fire.'],
  [98.4,100.8,'k','The neighbour is up.'],
  [102,105.4,'m','Do you know what this means?'],
  [105.9,108.9,'m','HEATED. FLOORS.'],
  [115.4,118,'k','The house is leaving.'],
  [118.4,121.4,'m','Now it is waterfront property!'],
  [128.6,131.6,'m','Oh good. A skylight.']
].map(([from,to,who,text])=>({from,to,who,text}));

const mouth=(k,who)=>lines.some(l=>l.who===who&&k.t>=l.from&&k.t<l.to)?.45+.45*Math.sin(k.t*19):0;

// ---- the buyers ----
const patty=(k,x,y,s,o={})=>k.layer({x,y,sx:o.flip?-s:s,sy:s},()=>trike(k,{mouth:mouth(k,'Patty'),pearls:true,hat:'#e85d75',bob:1,...o}));
const gordon=(k,x,y,s,o={})=>k.layer({x,y,sx:o.flip?-s:s,sy:s},()=>trike(k,{mouth:mouth(k,'Gordon'),tie:true,skin:'#a3a05a',shade:'#7d7a40',frill:'#7a6aa8',bob:1,...o}));
const linda=(k,x,y,s,o={})=>k.layer({x,y,sx:o.flip?-s:s,sy:s},()=>rex(k,{mouth:mouth(k,'Linda'),bob:1,...o}));
const dale=(k,x,y,s,o={})=>k.layer({x,y,sx:o.flip?-s:s,sy:s},()=>stego(k,{mouth:mouth(k,'Dale'),bob:1,...o}));

// Matthew wears the agency blazer badge; Kyle is Health and Safety.
function matthew(k,x,y,s,o={}){
  k.actor('m',x,y,s,o);
  k.layer({x,y,scale:s},()=>{k.rr(18,-248,44,26,5,GOLD,{stroke:INK,width:2});k.text('AGENT',40,-231,{size:11,weight:800,fill:INK,quiet:true})});
}
function kyle(k,x,y,s,o={}){
  k.actor('k',x,y,s,o);
  place(k,'creature.hard-hat',x,y,{scale:s,dy:4,logo:false});
}

// ---- the neighbourhood ----
function street(k,{erupt=0,vx=1030,house=true,dusk=0,houseX=470}={}){
  k.rect(-200,-200,1800,1100,k.lin(0,0,0,560,erupt>.2?'#3a1420':'#66c0e8',erupt>.2?'#d9551f':'#ffe2a8'));
  if(dusk)k.rect(-200,-200,1800,760,k.lin(0,0,0,560,'#3b2a6a','#ff8a4a'),{alpha:dusk});
  k.circle(150,120,58,'#fff3b0',{alpha:erupt>.2?.25:1});
  for(const [x,y,s] of [[300,110,1],[760,80,.7],[1150,150,.85]])place(k,'prop.printed-cloud',(x+k.t*9*s)%1500-100,y,{scale:s});
  volcano(k,vx,540,.95,{erupt});
  for(let i=0;i<6;i++)k.ellipse(i*270-20,560,210,70+rnd(i,51)*50,erupt>.2?'#4a3a24':'#86ad58');
  k.rect(-200,540,1800,400,erupt>.2?'#6a4a2a':'#a8bd62');
  k.poly([[houseX-60,620],[houseX+70,620],[houseX+240,800],[houseX-260,800]],'#d8bd8a');
  for(const [x,s] of [[60,1.3],[860,.9],[1220,1.15]])place(k,'prop.jungle-plant',x,620,{scale:s});
  if(house)k.layer({x:houseX,y:610,scale:.82},()=>caveHouse(k,{glow:erupt}));
}

// ---- cold open ----
function coldOpen(k){
  const u=k.t;
  run(k,'shot.stomp-quake',{hits:[.35,2.4,5.2],amp:20,floor:660,scene:k=>{
    if(u<3.6){
      k.stage3d({x:640,y:360,z:mix(-80,120,glide(u/3.6))},[
        {z:1150,draw:k=>k.layer({x:640,y:360,scale:1.15},()=>k.layer({x:-640,y:-360},()=>street(k,{house:false,vx:900})))},
        {z:920,draw:k=>matthew(k,390,720,1.15,{emotion:'confident',motion:'present',from:.8,gaze:'right'})},
        {z:620,blur:5,draw:k=>place(k,'prop.jungle-plant',1120,760,{scale:2.6})}
      ]);
    }else{
      street(k,{house:false,vx:1010});
      matthew(k,520,1180,2.45,{emotion:'confident',motion:'idle',shadow:false});
      if(u>5.2)place(k,'prop.ham-bone',mix(1340,900,clamp((u-5.2)/1.4)),mix(-60,560,clamp((u-5.2)/1.4)**2),{rot:u*200});
    }
  }});
  k.grade('golden',.35);
}

// ---- titles ----
function titleCard(k){
  const u=lt(k,7.4);
  place(k,'set.travel-poster-sky',640,720);
  k.rays(640,520,'#ffd23f22',{count:18});
  volcano(k,640,800,1.35,{erupt:clamp(u/2)});
  const slam=(text,y,size,at)=>{const e=ease.expoOut(clamp((u-at)/.4));if(u<at)return;
    k.layer({x:640,y,scale:mix(2.4,1,e)},()=>{for(let i=8;i>0;i--)k.text(text,i,i*1.6,{size,font:'Anton',weight:400,fill:'#4a2418',quiet:true});k.text(text,0,0,{size,font:'Anton',weight:400,fill:'#f4ead2',stroke:INK,width:9,max:1150})})};
  k.cam({shake:[.25,1].reduce((a,s)=>a+(u>=s&&u<s+.4?16*(1-(u-s)/.4):0),0)},()=>{
    slam('JURASSIC',250,190,.25);slam('OPEN HOUSE',420,160,1);
    k.text('Granite & Daughters Realty presents',640,88,{size:34,font:'Lora',italic:true,weight:400,fill:CREAM,alpha:k.p(9.2,9.8)});
  });
  k.layer({x:mix(-200,1500,clamp((u-2.6)/3.4)),y:520+Math.sin(u*3)*26,scale:.9,sx:-1},()=>ptero(k));
}

// ---- the listing ----
function listing(k){
  const u=lt(k,14),e=ease.back(clamp(u/.7));
  k.bg(k.lin(0,0,1280,720,'#1f5d55','#0f332f'));k.grid({gap:80,color:'#ffffff0d',dx:u*14,dy:u*9});
  k.layer({x:640,y:mix(900,300,e),rot:-1.2+Math.sin(u*.7)*.6},()=>{
    k.rr(-520,-260,1040,540,22,CREAM,{stroke:INK,width:6});
    k.layer({clip:[-494,-234,600,420,12],x:0,y:0},()=>{
      place(k,'set.paper-cut-hills',-194,186,{scale:.6});
      volcano(k,30,120,.5,{smoke:true});k.layer({x:-230,y:150,scale:.62+u*.008},()=>caveHouse(k));
    });
    k.text('FOR SALE',300,-168,{size:76,font:'Anton',weight:400,fill:RUST});
    k.text('Charming fixer-upper',300,-118,{size:30,font:'Lora',italic:true,weight:400,fill:INK});
    [['3 SLEEPING LEDGES',16.2],['0 BATHROOMS',17.1],['1 VERY BIG HOLE',18]].forEach(([t,at],i)=>{if(k.t<at)return;k.layer({x:300,y:-48+i*66,scale:ease.back(clamp((k.t-at)/.4))},()=>{k.rr(-170,-36,340,54,27,i===2?RUST:'#1f5d55');k.text(t,0,2,{size:28,weight:800,fill:CREAM})})});
    k.text('ASKING: 40 SHINY ROCKS',300,210,{size:30,font:'Anton',weight:400,fill:INK});
    if(k.t>19.2)k.layer({x:-190,y:-160,rot:-9,scale:mix(2.2,1,ease.expoOut(clamp((k.t-19.2)/.3)))},()=>{k.rr(-190,-40,380,78,8,'#ffffffdd',{stroke:RUST,width:7});k.text('NOT ON FIRE YET',0,16,{size:42,font:'Anton',weight:400,fill:RUST})});
  });
}

// ---- curb appeal ----
function curb(k){
  const u=lt(k,22);
  if(k.t<26){
    k.cam({x:640,y:360,zoom:1.14-glide(u/4)*.12},()=>{
      street(k);yardSign(k,880,660,'OPEN HOUSE','TODAY ONLY',{rot:2});
      matthew(k,250,690,1.05,{emotion:'excited',motion:'big-wave',from:22.3});
      kyle(k,1100,700,1,{emotion:'warm',motion:'idle',gaze:'left'});
    });
  }else{
    const z=k.p(26,29.8,'inOut');
    k.cam({x:700,y:360-z*10,zoom:1.05+z*.08},()=>{
      street(k,{houseX:300});
      kyle(k,840,940,1.75,{emotion:'excited',motion:'present',from:26.3,shadow:false});
      k.rr(390,560,330,30,10,'#8a5a34',{stroke:INK,width:5});
      for(let i=0;i<9;i++)k.ellipse(420+i*34,546-(i%3)*8,23,16,i%2?'#8d8290':'#a9a0ad',{stroke:INK,width:4});
    });
  }
  run(k,'shot.confetti-rain',{start:22.2,count:k.t<26?70:0});
  k.grade('golden',.3);
}

// ---- the buyers arrive ----
function arrival(k){
  const u=lt(k,30);
  run(k,'shot.stomp-quake',{hits:[30.3,31.3,32.3,33.3],amp:26,floor:650,scene:k=>{
    if(k.t<34){
      const x=mix(1600,740,settle(u/3.8));
      street(k,{houseX:240,vx:1100});
      gordon(k,x+320,660,.82,{look:-1});patty(k,x,690,1);
      matthew(k,200,700,.95,{emotion:'nervous',motion:'surprised',from:30.4,gaze:'right'});
      k.layer({x:mix(-200,1500,u/4),y:130,sx:-.6,sy:.6},()=>ptero(k));
    }else if(k.t<38){
      street(k,{houseX:240,vx:1100});
      patty(k,820,840,1.75,{lid:.45});
    }else{
      street(k,{houseX:240,vx:1100});
      matthew(k,330,890,1.6,{emotion:'excited',motion:'present',from:38,shadow:false,gaze:'right'});
      patty(k,1000,700,1.05,{lid:.4});
    }
  }});
  if(k.t>=30.4&&k.t<33.8){
    run(k,'shot.comic-balloon',{start:30.4,end:33.8,text:'THE HENDERSAURS',x:720,y:150,tail:[820,330],shout:true,size:54});
  }
  k.grade('golden',.25);
}

// ---- the tour ----
function tour(k){
  const u=lt(k,42);
  if(k.t<47){
    run(k,'shot.handheld',{amp:.6,scene:k=>{
      caveRoom(k);
      matthew(k,640,720,1.15,{emotion:'excited',motion:'present',from:44.2});
      gordon(k,mix(-260,190,settle(u/2.4)),700,.75,{flip:true});
      patty(k,mix(1560,1050,settle(u/2.4)),700,.75);
    }});
  }else if(k.t<50){
    k.cam({zoom:1.04+lt(k,47)*.025,x:640,y:360},()=>{caveRoom(k,{fire:false});patty(k,740,800,1.5,{lid:.5,look:0})});
  }else if(k.t<52.4){
    k.cam({zoom:1+lt(k,50)*.05},()=>{k.plate(()=>caveRoom(k),{blur:6});matthew(k,640,1220,2.65,{emotion:'deadpan',motion:'idle',shadow:false})});
  }else if(k.t<55){
    k.cam({zoom:1.03},()=>{caveRoom(k,{daylight:false});gordon(k,800,780,1.45,{look:-1,lid:.3})});
  }else{
    // overhead-style pull back: the kitchen is a fire underfoot
    k.cam({x:mix(360,640,settle(lt(k,55)/2)),y:mix(520,360,settle(lt(k,55)/2)),zoom:mix(1.6,1,settle(lt(k,55)/2))},()=>{
      caveRoom(k);
      gordon(k,270,590,.72,{flip:true,lid:0,look:0});
      kyle(k,780,720,1.15,{emotion:'warm',motion:'point-left',from:55.4,gaze:'left'});
    });
    run(k,'shot.spark-shower',{start:55.2,x:260,y:570,rate:1.6,dur:2.6});
  }
  k.spot([[640,330,900],[250,590,330]],{dark:.35});
}

// ---- Linda and the cupboards ----
function cupboard(k,x,y){
  k.rr(x-110,y-70,220,140,14,'#8a5a34',{stroke:INK,width:6});k.line([[x,y-68],[x,y+68]],INK,5);
  for(const q of [-22,22])k.circle(x+q,y,9,GOLD,{stroke:INK,width:3});
}
function reach(k){
  const u=lt(k,58.4);
  if(k.t<63){
    k.cam({x:640,y:mix(300,360,glide(u/1.6)),zoom:mix(1.35,1,glide(u/1.6))},()=>{
      caveRoom(k,{fire:false,daylight:false});cupboard(k,330,130);
      linda(k,720,690,1.05,{reach:k.t>60?.5+.5*Math.abs(Math.sin((k.t-60)*4)):0,lid:.2});
    });
    if(k.t>60.2)run(k,'shot.comic-balloon',{start:60.2,end:62.8,text:'so close',x:1080,y:190,tail:[850,380],size:34});
  }else if(k.t<67){
    k.cam({zoom:1.03+lt(k,63)*.02},()=>{
      caveRoom(k,{fire:false});
      matthew(k,380,900,1.65,{emotion:'confident',motion:'present',from:63.2,shadow:false,gaze:'right'});
      linda(k,990,800,1.05,{reach:.15,lid:.6});
    });
  }else{
    k.cam({zoom:1.02},()=>{
      caveRoom(k,{fire:false});cupboard(k,540,150);
      kyle(k,540,720,1.1,{emotion:'excited',motion:'hands-up',from:67.2});
      linda(k,1010,700,.9,{reach:0,lid:.4});
      const gx=mix(-150,230,ease.out(clamp((k.t-68.4)/1.2)));
      k.layer({x:gx,y:690},()=>{k.ellipse(0,-70,74,48,'#f4ead2',{stroke:INK,width:5});for(const q of [-40,-10,20,48])k.line([[q,-35],[q,0]],INK,12);k.circle(72,-122,34,'#f4ead2',{stroke:INK,width:5});k.line([[60,-150],[46,-186]],INK,8);k.line([[86,-152],[100,-188]],INK,8);k.circle(84,-128,6,INK);k.line([[92,-94],[88,-72]],INK,7)});
    });
  }
}

// ---- the homeowners' association ----
function hoa(k){
  const u=lt(k,71);
  if(k.t<76.2){
    k.cam({zoom:1.02+u*.015},()=>{
      caveRoom(k,{lava:1,daylight:true,fire:false});
      dale(k,mix(1500,800,settle(u/1.8)),690,1.25,{lid:.45});
      matthew(k,200,700,1,{emotion:'nervous',motion:'concerned',from:73,gaze:'right'});
    });
    run(k,'shot.character-card',{start:72.6,end:76,name:'DALE',role:'President, HOA',side:'left',y:230,color:'#e2a13a'});
  }else if(k.t<82){
    if(k.t<79.2)k.cam({zoom:1.08},()=>{caveRoom(k,{lava:1});matthew(k,500,1180,2.5,{emotion:'confident',motion:'shrug',from:76.6,shadow:false});lavaFlood(k,660)});
    else{caveRoom(k,{lava:1,fire:false});k.cam({zoom:1.1+lt(k,79.2)*.08,x:560,y:420},()=>dale(k,880,790,1.85,{lid:.55,clipboard:false}))}
  }else{
    run(k,'shot.blueprint-plan',{start:82,title:'FLOOR PLAN (APPROX.)',
      walls:[[[180,140],[880,140],[880,570],[180,570],[180,140]],[[500,140],[500,310]],[[500,420],[500,570]],[[880,140],[1110,570],[880,570]]],
      rooms:[['SLEEPING LEDGE',340,230],['KITCHEN (FIRE)',690,230],['POOL (LAVA)',690,500],['GUEST VOLCANO',1010,620]],
      routes:[[[[1040,520],[860,430],[640,420],[360,480]],'!','#ff8a2a',.6,2]]});
    kyle(k,100,1010,1.35,{emotion:'excited',motion:'point',from:82,shadow:false,gaze:'right'});
  }
}

// ---- picky ----
function picky(k){
  const i=k.t<88.8?0:k.t<91.4?1:2,at=[86,88.8,91.4][i];
  const panel=[
    k=>{caveRoom(k,{fire:false});patty(k,720,780,1.45,{lid:.6})},
    k=>{caveRoom(k,{daylight:false});for(let j=0;j<9;j++)place(k,'prop.ham-bone',90+j*140,660-rnd(j,61)*50,{rot:j*40});gordon(k,740,780,1.4,{lid:.55})},
    k=>{caveRoom(k,{lava:1});linda(k,730,800,1.15,{lid:.6,reach:.2});lavaFlood(k,650)}
  ][i];
  k.whip(at,i?k=>{caveRoom(k)}:k=>caveRoom(k),panel,{dir:i%2?-1:1});
  run(k,'shot.value-ticker',{start:86,label:'SHINY ROCKS',prefix:'',steps:[[0,40],[2.8,22],[5.4,9],[7.4,2]],y:40});
}

// ---- the eruption ----
function rumble(k){
  const u=lt(k,94);
  if(k.t<98){
    const e=ease.in(clamp(u/4));
    run(k,'shot.stomp-quake',{hits:[94.4,95.8,96.8,97.5],amp:30,floor:640,scene:k=>{
      k.cam({x:mix(640,1010,e),y:mix(360,300,e),zoom:1+e*.55},()=>street(k,{erupt:clamp((k.t-97)*.6),vx:1010,houseX:330}));
    }});
    k.text('rumble'.slice(0,Math.ceil(clamp(u/1.2)*6)),300,180,{size:80,font:'Anton',weight:400,fill:CREAM,stroke:INK,width:8,quiet:true});
    k.letterbox(mix(1.78,2.39,clamp(u)));
  }else{
    run(k,'shot.stomp-quake',{hits:[98,99,100,101],amp:34,floor:660,scene:k=>{
      street(k,{erupt:clamp(.5+(k.t-98)*.4),vx:920,houseX:260});
      kyle(k,1100,730,1.15,{emotion:'excited',motion:'point-left',from:98.2,gaze:'left'});
    }});
    run(k,'shot.cartoon-boom',{start:98,x:920,y:230,size:.85,word:'KABLOOM'});
    k.letterbox(2.39);
  }
}
// The showstopper: the world stretches away while Matthew has an idea.
function idea(k){
  const u=lt(k,101.6),v=k.vertigo(glide(u/4.6),{from:1000,to:430});
  k.stage3d({x:640,y:360,...v},[
    {z:1800,draw:k=>k.layer({x:640,y:360,scale:3},()=>k.layer({x:-640,y:-360},()=>street(k,{erupt:1,vx:640,house:false})))},
    {z:1000,draw:k=>matthew(k,640,1000,2.05,{emotion:'excited',motion:k.t>105.6?'celebrate':'think',from:k.t>105.6?105.6:101.8,shadow:false})}
  ]);
  run(k,'shot.spark-shower',{start:105.9,x:640,y:120,rate:3,dur:3,color:'#ff8a2a'});
  if(k.t>105.9){lavaFlood(k,mix(760,600,k.p(105.9,108.5)));k.bloom(.35,14)}
  k.letterbox(2.39);
}
function bidding(k){
  const bg=(k,c)=>{k.bg(c);k.rays(640,400,'#ffffff22',{count:16,speed:.08})};
  run(k,'shot.triple-standoff',{start:109,hits:[0,.6,1.2],push:.02,color:CREAM,panels:[
    k=>{bg(k,'#3f7a4a');patty(k,720,610,1.05,{lid:0,mouth:.8})},
    k=>{bg(k,'#8a3560');linda(k,690,640,.95,{reach:1,lid:0,mouth:.9})},
    k=>{bg(k,'#2f6a86');dale(k,700,590,1.05,{lid:0,mouth:.7,clipboard:false})}
  ]});
  if(k.t>110.2)k.kinetic('BIDDING WAR!',640,90,{start:110.2,size:82,font:'Anton',weight:400,fill:GOLD,stroke:INK,width:9,style:'slam'});
  run(k,'shot.value-ticker',{start:109,label:'SHINY ROCKS',prefix:'',steps:[[0,2],[.8,90],[1.7,800],[2.6,9000]],y:600});
}

// ---- sold ----
function sold(k){
  const drift=ease.inOut(k.p(115,121.6,'linear')),hx=mix(430,940,drift),bob=Math.sin(k.t*2.2)*9;
  k.cam({zoom:1.04-k.p(112.4,121.8,'inOut')*.04},()=>{
    street(k,{erupt:1,vx:1080,house:false});
    lavaFlood(k,560);
    k.layer({x:hx,y:600+bob,scale:.72,rot:Math.sin(k.t*1.7)*2.5},()=>{caveHouse(k,{glow:.6});
      if(k.t>112.9)k.layer({x:60,y:-350,rot:-10,scale:mix(3,1,ease.expoOut(clamp((k.t-112.9)/.3)))},()=>{k.rr(-130,-52,260,104,12,'#fffdf2',{stroke:RUST,width:10});k.text('SOLD',0,28,{size:80,font:'Anton',weight:400,fill:RUST})})});
    lavaFlood(k,628+bob*.3,{alpha:.96});
    if(k.t<115.2){matthew(k,170,690,.95,{emotion:'triumphant',motion:'celebrate',from:112.6});kyle(k,1120,700,.95,{emotion:'excited',motion:'celebrate',from:112.8})}
    else if(k.t<118.2){kyle(k,200,900,1.7,{emotion:'warm',motion:'point',from:115.4,shadow:false,gaze:'right'})}
    else{matthew(k,250,900,1.7,{emotion:'triumphant',motion:'present',from:118.4,shadow:false,gaze:'right'});patty(k,1150,640,.5,{lid:0})}
  });
  run(k,'shot.confetti-rain',{start:112.9,count:90});
}

// ---- credits ----
function sunsetSail(k){
  const u=lt(k,121.8);
  street(k,{erupt:.15,dusk:.8,vx:1010,house:false});
  lavaFlood(k,575);
  k.layer({x:400+u*42,y:612+Math.sin(k.t*2)*7,scale:.55-u*.015,rot:Math.sin(k.t*1.5)*3},()=>caveHouse(k,{glow:.5,windows:true}));
  lavaFlood(k,626);
  k.rect(0,0,1280,720,'#1a0c1844');
}
function credits(k){
  sunsetSail(k);
  const cards=[
    [121.8,'JURASSIC OPEN HOUSE','a RizzTV work of prehistoric fiction'],
    [124,'MATTHEW as the Agent','KYLE as Health and Safety'],
    [126.2,'No dinosaurs were approved','for a mortgage']
  ];
  for(const [at,a,b] of cards){const v=k.inOut(at,at+2.2,.3,.25,'out');if(v<=0)continue;
    k.text(a,640,250,{size:62,font:'Anton',weight:400,fill:CREAM,stroke:INK,width:7,alpha:v,max:1100});
    k.text(b,640,320,{size:36,font:'Lora',italic:true,weight:400,fill:GOLD,stroke:INK,width:5,alpha:v})}
}
// ---- after the credits ----
function skylight(k){
  const u=lt(k,128.4);
  place(k,'set.nebula-space',640,720);
  const mx=mix(1180,760,ease.in(u/3.6)),my=mix(20,250,ease.in(u/3.6)),r=18+u*u*9;
  for(let i=10;i>0;i--)k.circle(mx+i*26,my-i*13,r*(1-i/13),i%2?'#ff7a22':'#ffd23f',{alpha:.6*(1-i/11)});
  k.circle(mx,my,r,'#6b4638',{stroke:'#ff8a2a',width:8});
  matthew(k,430,1150,2.3,{emotion:'warm',motion:'point',from:128.8,shadow:false,gaze:'right'});
  kyle(k,1050,1010,1.7,{emotion:'excited',motion:'surprised',from:129.2,shadow:false,gaze:'left'});
  k.fade(131.4,132,{out:true});
}

const shots=[[0,coldOpen],[7.4,titleCard],[14,listing],[22,curb],[30,arrival],[42,tour],[58.4,reach],[71,hoa],[86,picky],[94,rumble],[101.6,idea],[109,bidding],[112.4,sold],[121.8,credits],[128.4,skylight]];

// Text is marked small so the reading-speed check treats the label as furniture; it is on every frame.
function disclosure(k){
  k.rr(1052,16,212,28,5,'#000000b8');
  k.text('FICTION · SYNTHETIC',1158,36,{size:15,weight:800,fill:'#ffffff',small:true});
}

export default defineFilm({
  id:'dino-real-estate',
  title:'Jurassic Open House',
  tagline:'Charming fixer-upper. Lively neighbour.',
  seconds:132,
  cast:{m:DW.cast.m,k:DW.cast.k},
  ads:[],
  lines,
  draw(k){
    let shot=shots[0][1];
    for(const [at,fn] of shots)if(k.t>=at)shot=fn;
    shot(k);
    k.wipe(14,{type:'bars',colors:[RUST,GOLD,'#1f5d55']});
    k.wipe(42,{type:'iris',color:'#1c120f'});
    k.wipe(71,{type:'slide',color:'#e2a13a'});
    k.wipe(112.4,{type:'flash',color:'#fff6c8'});
    k.fade(0,.4);
    k.captionStyle={y:658,accent:GOLD,bg:'#2a1c16e6'};
    disclosure(k);
  },
  sound(s){
    const tune=(id,from,to,gain=.4,o={})=>s.music(asset('music.'+id).tune,{from,to,gain,...o});
    const cue=(id,at,o)=>asset('sound.'+id).cue(s,at,o);
    // theme: the realtor uke; it turns into a monster march for the buyers and a panic for the neighbour
    s.music(asset('music.jingle-suburb-uke').tune,{from:.6,to:7.2,gain:.45});
    tune('kaiju-title',7.4,13.8,.45,{fadeOut:.5});
    tune('jingle-suburb-uke',14,30,.45);
    tune('kaiju-march',30,42,.38);
    tune('jingle-suburb-uke',42,49.8,.35);
    tune('jingle-suburb-uke',52.4,58.4,.3);
    tune('documentary-critters',58.4,71,.3);
    tune('war-room',71,82,.35);
    tune('caper-planning',82,86,.42);
    tune('gameshow-thinking',86,94,.42);
    tune('horror-creep',94,98,.45);
    tune('panic-strings',98,105.4,.42);
    tune('epic-triumph',105.9,112.4,.42);
    tune('jingle-handclap-uke',112.4,121.8,.42);
    tune('western-sunset',121.8,128.4,.5,{fadeOut:.5});
    tune('bell-lullaby',128.4,132,.4,{fadeOut:.6});
    s.bed('amb_outdoor_park',0,42,.2);
    s.bed('wind_breeze',42,94,.16);
    s.bed('water_slosh',112.4,128.4,.14);
    s.bed('wind_breeze',128.4,132,.3);
    for(const t of [.35,2.4,5.2])s.q('impact_boom',t,{gain:.3,rate:.6});
    for(const t of [7.65,8.4])s.q('impact_boom',t,{gain:.45});
    s.q('commercial_whoosh_in',13.7,{gain:.4});
    for(const t of [16.2,17.1,18])s.q('commercial_pop',t,{gain:.5});
    cue('stamp-approval',19.1);
    cue('celebration-fireworks',22.2);
    cue('giant-stomps',30.3,{count:4,every:1});
    cue('rimshot-button',41.4);
    cue('rimshot-button',52.1);
    s.q('sparkler_fizzle',55.2,{gain:.3,to:57.8});
    s.q('impact_thud',61,{gain:.4});s.q('impact_thud',61.8,{gain:.4});
    cue('sitcom-fail',62.4);
    s.q('cork_pop',68.6,{gain:.4});
    s.q('clipboard_clack',72.8,{gain:.6});
    s.q('music_sad_trombone',81.6,{gain:.3});
    for(const t of [86,88.8,91.4]){s.q('commercial_whoosh_out',t-.2,{gain:.4});s.q('gameshow_wrong',t+.1,{gain:.3})}
    for(const t of [94.4,95.8,96.8,97.5])s.q('impact_boom',t,{gain:.4,rate:.55});
    cue('explosion-thud',98);
    cue('suspense-build',101.6);
    s.q('commercial_sparkle',105.9,{gain:.6});
    cue('standoff-hits',109,{count:3});
    cue('crowd-ovation',110.2);
    cue('stamp-approval',112.7);
    cue('splash-down',114.6);
    s.q('whistle_blow',128.4,{gain:.2,rate:1.6,to:130});
    s.q('riser_short',130.2,{gain:.3});
  }
});
