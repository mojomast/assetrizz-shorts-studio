import {clamp,mix,rnd,TAU} from '../../commercials/kit.mjs';
import sets from '../../assets/sets-ads.mjs';
import {cast as officeCast,desk} from '../../shows/human-in-the-loop/world.mjs';
import {mug} from '../../shows/carry-on/ep1-art.mjs';
import {clock,paperwork} from '../../shows/carry-on/ep2-art.mjs';
import {forms} from '../../shows/carry-on/ep3-art.mjs';
import {binder,stapler} from '../../shows/carry-on/ep4-art.mjs';
import {
  INK,GOLD,PINK,MINT,WHITE,TYPE,colors,display,speed,seal,petals,spark,wand,receipt,monster,
  eye,mark,cape,uniform,grip,ribbons,impact,badge,trays,dawn,snap,glide
} from './magical-tax-season-art.mjs';

const TITLE='MAGICAL TAX SEASON';
const outfit={m:{name:'Matthew',rig:officeCast.m.rig},k:{name:'Kyle',rig:officeCast.k.rig}};
const setById=id=>{
  const set=sets.find(a=>a.id===`set.${id}`);
  return (k,opts)=>k.layer({x:640,y:720},()=>set.draw(k,opts));
};
const night=setById('neon-city-night'),loft=setById('neon-loft-window'),sunset=setById('sunset-open-office');
const DESK=desk(),MUG=mug(),FORMS=forms(),FILING=binder(),STAPLER=stapler(),STACK=paperwork(7);
const OPEN_CLOCK=clock('11:57'),COLD_CLOCK=clock('11:59'),CLOSE_CLOCK=clock('12:00');
const OP=[
  [4,7.43,'When the clock runs down to one'],
  [7.43,10.86,'We can make a paper sun'],
  [10.86,14.29,'Every little line we write'],
  [14.29,17.71,'Turns a corner into light'],
  [17.71,21.14,'Add the stars and carry through'],
  [21.14,24.57,'Leave a little change for you']
];

const lines=[
  [27,30,'m','April filing closes tonight. Receipts?'],
  [31,34,'k','The drawer marked “future Kyle.”'],
  [35,38,'m','You are future Kyle.'],
  [39.2,42,'k','He has terrible handwriting.'],
  [45,48,'k','Is that… the sandwich I expensed?'],
  [49.5,52,'m','Worse. That is twelve sandwiches.'],
  [54.2,56.8,null,'I AM THE UNSORTED.'],
  [57.8,61.1,null,'I CLAIM THE ENTIRE OFFICE.'],
  [62,65,'m','We can still file. I have a stapler.'],
  [67,69.8,'k','I have the other half of your stapler.'],
  [71.7,75,'m','My first calculator. You saved it?'],
  [76.2,79.5,'k','It was under “things that still add up.”'],
  [80.5,83.5,null,'TOUCH A KEY. STATE YOUR PURPOSE.'],
  [90,93.8,'m','We swear to balance every line.'],
  [95,98.4,'k','And to keep absolutely all our change.'],
  [115.4,119,'m','The Ledger Guardians are on the clock.'],
  [122,125.2,null,'YOUR EVIDENCE IS A BREADSTICK.'],
  [126.2,129.3,'k','The breadstick has a receipt.'],
  [130.5,133.7,'m','Name it. Date it. Put it in the right pile.'],
  [135.6,137.2,'k','Ready?'],
  [147,150.9,'m','Every receipt sorted. File it!'],
  [152.1,155,'k','We got a refund. Seventy-three cents!'],
  [155.5,158.5,'m','Can we split it?'],
  [174,176.7,'k','It says we have to keep the receipt.']
].map(([from,to,who,text])=>({from,to,who,text,hidden:true}));

function title(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.poly([[-411,-136],[404,-166],[436,-13],[-445,43]],'#31115b',{stroke:INK,width:11});
    k.poly([[-410,-153],[392,-183],[416,-22],[-447,28]],PINK,{stroke:INK,width:7});
    k.poly([[-403,-84],[404,-115],[416,-22],[-441,25]],'#c02c83');
    display(k,'MAGICAL',-20,-34,123,{fill:GOLD,rot:-4,width:13,max:810});
    k.poly([[-374,19],[466,-50],[436,111],[-397,150]],'#267ca7',{stroke:INK,width:10});
    k.poly([[-383,5],[454,-67],[424,95],[-409,132]],MINT,{stroke:INK,width:7});
    k.poly([[-393,64],[433,9],[424,95],[-409,132]],'#3ebcbd');
    display(k,'TAX SEASON',19,81,113,{rot:-5,width:13,max:790});
    spark(k,-389,-115,33);spark(k,431,-47,25);spark(k,366,111,16);
  });
}

function karaoke(k){
  const l=OP.find(([from,to])=>k.on(from,to));if(!l)return;
  const [from,to,text]=l,style={font:TYPE,weight:900,size:38};
  const w=k.measure(text,style);
  k.text(text,640,654,{...style,fill:'#fff',stroke:INK,width:12,shadow:[3,4,0,INK]});
  k.layer({clip:[638-w/2,608,(w+4)*k.p(from,to,'linear'),60]},()=>{
    if(k.t>from)k.text(text,640,654,{...style,fill:GOLD,stroke:INK,width:12,quiet:true});
  });
  spark(k,612-w/2,643,11,GOLD);
}

function bookkeeper(k,id,x,y,s,o={}){
  const {hero=false,level=1,motion='idle',emotion='neutral',flip=false,from=0}=o;
  if(hero)cape(k,x,y,s,id,{flip,wave:14*Math.sin(k.t*4)});
  k.actor(id,x,y,s,{motion,emotion,flip,from});
  if(hero)uniform(k,x,y,s,id,{flip,level});
}

function close(k,id,x,y,s,{action=false,hero=false,markType,extreme=false}={}){
  k.actor(id,x,y+345*s,s,{motion:'idle',emotion:action?'confident':'nervous',shadow:false,amplitude:0});
  const [a]=colors[id];
  const ey=y-11.5*s;
  eye(k,x-14*s,ey,s*.235,a,{sharp:action,look:action?6:0});
  k.layer({x:x+14*s,sx:-1},()=>eye(k,0,ey,s*.235,a,{sharp:action,look:action?-6:0}));
  if(hero)k.poly([[x-8*s,y-35*s],[x,y-44*s],[x+8*s,y-35*s],[x,y-25*s]],GOLD,{stroke:INK,width:4});
  if(markType)mark(k,x+38*s,y+(markType==='blush'?13:-25)*s,Math.min(1.3,s*.3),markType);
  if(extreme){
    k.poly([[0,0],[1280,0],[1280,126],[0,174]],INK);
    k.poly([[0,551],[1280,512],[1280,720],[0,720]],INK);
  }
}

function split(k,{hero=false,threat=false}={}){
  const x=threat?340:330;
  k.split([
    {pts:[[-8,-8],[748,-8],[554,728],[-8,728]],draw:()=>{
      speed(k,x,340,{base:'#952461',ray:PINK,ink:'#ffbdda'});
      close(k,'k',x,346,threat?6.2:5.55,{action:hero,hero,markType:hero?'anger':'sweat'});
    }},
    {pts:[[748,-8],[1288,-8],[1288,728],[554,728]],draw:()=>{
      speed(k,945,340,{base:'#263284',ray:'#4369cb',ink:MINT});
      if(threat)monster(k,956,396,1.55,{rage:hero?1:0});
      else close(k,'m',961,333,5.5,{action:hero,hero,markType:hero?'blush':'sweat'});
    }}
  ],{gap:11,color:INK});
}

function office(k,{mood='normal',actors=true,deskOn=true}={}){
  if(mood==='dawn')sunset(k);else loft(k);
  if(actors){
    bookkeeper(k,'m',370,730,1.45,{emotion:mood==='dawn'?'warm':'nervous',motion:mood==='normal'?'think':'idle'});
    bookkeeper(k,'k',883,731,1.5,{emotion:mood==='dawn'?'warm':'nervous',motion:mood==='normal'?'think':'idle',flip:true});
  }
  if(deskOn){
    k.poly([[210,518],[1070,518],[1032,720],[248,720]],'#564076',{stroke:INK,width:7});
    k.poly([[236,549],[1039,549],[1044,576],[246,622]],'#37275c');
    k.art(DESK,640,704,{scale:1.33});
    k.art(FORMS,501,510,{rot:-16});k.art(STACK,729,518,{rot:9});
    k.art(MUG,271,514);k.art(mood==='dawn'?CLOSE_CLOCK:OPEN_CLOCK,1001,501);
  }
}

function scraps(k,{seed=1,n=23,fast=1}={}){
  for(let i=0;i<n;i++){
    const a=rnd(i,seed)*TAU+k.t*fast*(.22+rnd(i,5)*.24),r=160+680*rnd(i,10);
    receipt(k,640+Math.cos(a)*r,340+Math.sin(a)*r*.64,.2+rnd(i,6)*.57,{rot:a*75,fill:i%3===0?'#ffb8de':WHITE});
  }
}

function cold(k){
  if(k.t<1.28){
    speed(k,618,365,{base:'#171838',ray:'#544073',ink:'#ff779e'});
    k.art(COLD_CLOCK,640,348,{scale:4.3});
    badge(k,'APRIL FILING DEADLINE',640,515,{fill:PINK});
  }else if(snap(k,1.28))impact(k,640,350);
  else{
    speed(k,640,415,{base:'#28143f',ray:'#84325d',ink:PINK});
    scraps(k,{n:14,fast:6});monster(k,640,370,glide(k,1.28,2.9,1.3,1.85),{rage:1});
    display(k,'THE RECEIPTS ARE ALIVE!',640,603,70,{fill:GOLD});
  }
}

function opening(k){
  if(k.t<7.43){
    speed(k,790,340,{base:'#fa5192',ray:'#ff8faf',ink:WHITE});
    seal(k,800,344,245,k.t*18);
    wand(k,809,345,glide(k,3,7.43,1.6,2.72),{rot:glide(k,3,7.43,-34,24),sign:'+'});
    badge(k,'RIZZTV ANIME HOUR',330,215,{fill:MINT,rot:-8});
    display(k,'PAPER',320,330,111,{fill:WHITE,rot:-8});
    display(k,'SUN',352,447,139,{fill:GOLD,rot:-8});
  }else if(k.t<10.86){
    split(k);badge(k,'KYLE',312,539,{fill:PINK});badge(k,'MATTHEW',918,539,{fill:MINT});
  }else if(k.t<14.29){
    night(k,{dx:-k.t*20});
    k.circle(920,250,164,'#fcbed9');seal(k,920,250,180,k.t*11,'#ffde8b');
    scraps(k,{n:22,fast:2});monster(k,619,406,1.32,{shadow:true});
  }else if(k.t<17.71){
    speed(k,640,370,{base:'#5551d0',ray:'#8466f3',ink:MINT,parallel:true});
    const u=k.p(14.29,17.71),y=652-41*Math.sin(u*Math.PI);
    ribbons(k,650,375,1.8,{phase:k.t*3,front:false,id:'m'});
    bookkeeper(k,'m',420+190*u,y,1.45,{hero:true,motion:'float',emotion:'triumphant'});
    bookkeeper(k,'k',856-130*u,y+10,1.54,{hero:true,motion:'float',flip:true,emotion:'triumphant'});
    ribbons(k,650,360,1.7,{phase:k.t*3,id:'k'});
  }else{
    speed(k,645,354,{base:'#5b27b5',ray:'#934ddb',ink:'#ffa8cb'});
    seal(k,645,355,300,k.t*15,'#ffe292bb');
    title(k,630,351,mix(.84,1.02,k.p(17.71,18.3,'back')));
    if(k.t>=19.2)badge(k,'EPISODE 01: THE APRIL AUDIT',640,567,{fill:GOLD});
  }
  petals(k,{n:23,glints:k.t<7.43||k.t>=17.71});
  karaoke(k);
}

function drawer(k){
  speed(k,655,393,{base:'#db507d',ray:'#f77593',ink:'#ffbab9'});
  k.cam({zoom:glide(k,35,42,1,1.15)},()=>{
    k.poly([[184,244],[1092,244],[1168,585],[117,585]],'#65437a',{stroke:INK,width:12});
    k.poly([[227,267],[1047,267],[1110,535],[174,535]],INK);
    for(let i=0;i<15;i++)receipt(k,230+i*56,420+76*rnd(i,2),.63+rnd(i,4)*.38,{rot:(rnd(i,7)-.5)*85});
    k.rr(99,484,1082,118,13,'#9475a7',{stroke:INK,width:9});
    k.rr(553,513,174,19,4,INK);
    badge(k,'FUTURE KYLE',640,578,{fill:MINT});
  });
}

function emergence(k){
  if(snap(k,42))return impact(k,655,325,{base:'#301741',burst:PINK});
  speed(k,645,380,{base:'#351659',ray:'#813369',ink:'#fa92cf'});
  scraps(k,{fast:3.5});
  monster(k,640,401,glide(k,42,49,1.15,1.85),{rage:1});
  if(k.t>=53)display(k,'THE UNSORTED',640,565,90,{fill:GOLD});
}

function closeBeat(k,id,from,to,{hero=false,type}={}){
  const s=glide(k,from,to,4.15,5),a=id==='k';
  speed(k,642,340,{base:a?'#a7286a':'#273a93',ray:a?PINK:'#6853d7',ink:a?GOLD:MINT});
  close(k,id,640,326,s,{action:hero,hero,markType:type});
  petals(k,{n:12,glints:true});
}

function broken(k){
  speed(k,640,334,{base:'#6642c5',ray:'#a373ff',ink:MINT,parallel:true,dir:-1});
  const drift=glide(k,66,70.7,180,229);
  k.layer({x:640-drift,y:339,rot:-31,scale:3.4,clip:[-40,-36,43,63]},()=>k.art(STAPLER,0,0));
  k.layer({x:640+drift,y:348,rot:23,scale:3.4,clip:[3,-36,40,63]},()=>k.art(STAPLER,0,0));
  spark(k,647,330,40,GOLD);
  if(k.t>=66.5)badge(k,'PLAN A: STAPLE IT',640,515,{fill:PINK});
}

function discovery(k){
  if(k.t<76){
    speed(k,650,383,{base:'#33225d',ray:'#7650a7',ink:'#b58ccd'});
    k.art(FILING,625,356,{scale:4.1,rot:-12});
    k.art(FORMS,818,441,{scale:2.5,rot:18});
    wand(k,584,392,1.01,{rot:-28,charge:0,sign:'0'});
    badge(k,'OFFICE SUPPLIES',640,583,{fill:MINT});
  }else{
    speed(k,640,286,{base:'#9f2778',ray:'#ef519f',ink:WHITE});
    seal(k,640,350,240,k.t*17);
    wand(k,640,354,glide(k,76,84,1.35,2.2),{rot:glide(k,76,84,-19,7),charge:k.p(76,82),sign:k.t<80?'0':'+'});
    petals(k,{n:36,glints:true});
  }
}

function eyecatch(k){
  speed(k,326,368,{base:'#fb568e',ray:'#ff98ad',ink:'#fff0c5'});
  k.poly([[795,0],[1280,0],[1280,720],[589,720]],'#5835c2',{stroke:INK,width:14});
  seal(k,315,355,237,k.t*18,WHITE);
  bookkeeper(k,'k',294,640,1.57,{hero:true,motion:'present',emotion:'triumphant',from:84});
  bookkeeper(k,'m',527,610,1.36,{hero:true,motion:'salute',emotion:'confident',from:84});
  wand(k,127,277,.76,{rot:-16});title(k,912,342,.58);
  badge(k,'EYECATCH',921,515,{fill:MINT,rot:-5});
  petals(k,{n:25,glints:true});
}

function ritual(k){
  const u=k.t-89;
  if(u<6){
    split(k,{hero:true});seal(k,640,350,102,k.t*40);
    wand(k,645,359,.75,{rot:15,sign:'+'});petals(k,{n:20,glints:true});
  }else if(u<11){
    speed(k,661,344,{base:'#de4589',ray:'#f980bb',ink:'#fff2af'});
    wand(k,638,382,glide(k,95,100,2.1,3.36),{rot:glide(k,95,100,-20,15),sign:'+'});
    spark(k,862,202,55*k.p(96,99),WHITE);petals(k,{n:41,glints:true});
  }else if(u<16.5){
    if(snap(k,100))return impact(k,630,396,{burst:MINT});
    transform(k,'k',100,105.5);
  }else if(u<22){
    transform(k,'m',105.5,111);
  }else if(u<26){
    if(snap(k,114.52))return impact(k,640,364);
    const id=u<24?'k':'m';
    speed(k,600,342,{base:id==='k'?'#f54e9c':'#453bd0',ray:id==='k'?'#ff9fd3':'#718df8',ink:WHITE,parallel:true});
    close(k,id,640,432,glide(k,111,115,11.3,12.5),{action:true,hero:true,extreme:true});
    spark(k,id==='k'?490:805,306,glide(k,111,115,18,28));
  }else{
    speed(k,642,361,{base:'#5032ba',ray:'#9863f2',ink:'#ffe299'});
    seal(k,640,358,335,k.t*13);
    k.cam({zoom:glide(k,115,120,1,1.08)},()=>{
      k.ellipse(640,602,408,56,'#a565e9',{stroke:GOLD,width:3});
      k.atTime(115.2,()=>{
        bookkeeper(k,'k',438,599,1.25,{hero:true,motion:'present',emotion:'triumphant',from:115});
        bookkeeper(k,'m',845,599,1.23,{hero:true,motion:'salute',emotion:'confident',from:115,flip:true});
      });
      wand(k,640,340,1.1,{rot:0,sign:'='});
    });
    display(k,'LEDGER GUARDIANS',640,94,70,{fill:GOLD});
    petals(k,{n:38,glints:true});
  }
}

function transform(k,id,from,to){
  const q=k.p(from,to,'linear'),a=id==='k',x=a?824:434,y=649-43*Math.sin(q*Math.PI),s=1.44;
  const [main,shadow,trim]=colors[id];
  if(q>=.27&&q<.48){
    const ux=glide(k,from+(to-from)*.27,from+(to-from)*.48,1.03,1.21);
    speed(k,641,341,{base:shadow,ray:main,ink:trim,parallel:true,dir:a?1:-1});
    k.cam({zoom:ux},()=>{
      const ws=a?2.07:1.9,fx=a?649:622,rot=a?24:-26,wy=396;
      seal(k,fx,356,222,k.t*72,trim);
      ribbons(k,fx,410,2.05,{front:false,id,phase:k.t*8});
      wand(k,fx,wy,ws,{rot,sign:a?'+':'='});
      grip(k,fx-ws*Math.sin(rot*Math.PI/180)*78,wy+ws*Math.cos(rot*Math.PI/180)*78,2.05,id,rot);
      spark(k,a?835:418,199,29,trim);
    });
    petals(k,{n:35,seed:a?44:61,glints:true});
    return;
  }
  speed(k,x,y-210,{base:shadow,ray:main,ink:trim});
  k.circle(x,y-215,270,k.rad(x,y-215,270,'#fff7cacc','#ffeab777','#ffdbb400'));
  seal(k,x,y-245,231+q*44,k.t*(a?26:-26),trim);
  ribbons(k,x,y-255,1.82,{front:false,id,phase:k.t*4});
  bookkeeper(k,id,x,y,s,{hero:q>.13,level:q*1.5,motion:'float',emotion:'triumphant',from});
  ribbons(k,x,y-252,1.82,{id,phase:k.t*4});
  if(q>.33)wand(k,x+(a?126:-123),y-325,.64,{rot:a?24:-22});
  const cx=a?294:957;
  badge(k,a?'KYLE':'MATTHEW',cx,307,{fill:trim,rot:-5});
  display(k,a?'PINK':'MINT',cx,409,116,{fill:trim,max:480,rot:-5});
  display(k,a?'TOTAL':'BALANCE',cx,520,88,{fill:WHITE,max:490,rot:-5});
  petals(k,{n:42,seed:a?8:19,glints:true});
}

function defense(k){
  const q=k.p(124,127.5,'out');
  speed(k,690,375,{base:'#24215e',ray:'#5658af',ink:MINT,parallel:true,dir:-1});
  scraps(k,{fast:7,n:19,seed:7});
  bookkeeper(k,'m',411,635,1.24,{hero:true,motion:'point',emotion:'confident',from:124});
  bookkeeper(k,'k',212,658,1.14,{hero:true,motion:'surprised',emotion:'nervous',from:124});
  seal(k,646,350,glide(k,124,128,147,195),-k.t*66,MINT);
  monster(k,997-171*q,388,1.08,{rage:1,rot:-9});
  wand(k,557,421,.61,{rot:32});
  for(let at=124.6;at<128;at+=1.12){k.ring(683,334,at,{r:198,width:15,color:MINT});k.burst(688,335,at,{color:GOLD,r0:125,r1:255})}
}

function evidence(k){
  speed(k,646,308,{base:'#ce4ca3',ray:'#fa8dc3',ink:'#ffe4bf'});
  k.cam({zoom:glide(k,128,134.5,1,1.12)},()=>{
    seal(k,640,331,224,-k.t*19,GOLD);
    receipt(k,646,321,3.75,{rot:-9});
    k.poly([[595,298],[657,289],[607,352],[730,333],[731,352],[600,377],[577,358]],MINT,{stroke:INK,width:7});
  });
  badge(k,'RECEIPT FOUND',640,550,{fill:MINT});
  petals(k,{n:19,glints:true});
}

function attack(k){
  if(k.t<138){split(k,{hero:true,threat:true});return}
  if(snap(k,138))return impact(k,630,354,{burst:MINT});
  if(k.t<143){
    speed(k,900,366,{base:'#5c36d3',ray:'#9472ff',ink:WHITE,parallel:true});
    const head=glide(k,138,138.8,600,1070),w=glide(k,138,143,55,134),y=364;
    monster(k,1014,395,1.2,{rage:1,rot:glide(k,138,143,-4,16)});
    k.poly([[436,y+40],[head,y-w],[head+116,y],[head,y+w],[436,y+63]],'#fd53ba',{stroke:INK,width:8});
    k.poly([[423,y+42],[head,y-w*.63],[head+95,y],[head,y+w*.64],[422,y+57]],MINT);
    k.poly([[440,y+46],[head,y-w*.26],[head+82,y],[head,y+w*.25],[440,y+52]],WHITE);
    bookkeeper(k,'m',171,643,1.23,{hero:true,motion:'point',emotion:'confident',from:138});
    bookkeeper(k,'k',337,647,1.28,{hero:true,motion:'point',emotion:'excited',from:138});
    wand(k,435,418,.8,{rot:76});
    grip(k,380,433,.96,'k',74);
    display(k,'DEDUCTION BEAM',660,130,96,{fill:GOLD,rot:-3});
    petals(k,{n:24,glints:true});
  }else{
    if(snap(k,143))return impact(k,944,361,{base:'#f7d588',burst:INK});
    speed(k,640,520,{base:'#ff6da4',ray:'#ffaec4',ink:WHITE});
    const u=k.p(143,147,'inOut');
    for(let i=0;i<30;i++){
      const a=i*2.399+k.t*.8,x=921+Math.cos(a)*(90+390*rnd(i,4)),y=351+Math.sin(a)*250*rnd(i,7);
      receipt(k,mix(x,420+(i%3)*220,u),mix(y,501-62*rnd(i,9),u),.28+.43*(1-u),{rot:(1-u)*a*51});
    }
    if(k.t>=144)trays(k,640,536,1.06);
    spark(k,640,285,glide(k,143,147,35,8),GOLD);
  }
}

function resolution(k){
  if(k.t<151){
    office(k,{mood:'dawn',actors:false,deskOn:false});
    trays(k,640,435,1.42);badge(k,'ALL RECEIPTS SORTED',640,525,{fill:MINT});
    petals(k,{n:15});
  }else if(k.t<155.5){
    speed(k,640,363,{base:'#623cb6',ray:'#a75adc',ink:'#f6a1c1'});
    seal(k,640,350,229,k.t*18);
    k.rr(378,218,524,295,25,MINT,{stroke:INK,width:8});
    k.poly([[383,434],[897,374],[897,492],[887,508],[391,508],[383,489]],'#33b6b7');
    badge(k,'RETURN ACCEPTED',640,292,{fill:GOLD});
    display(k,'$0.73',640,442,142,{fill:WHITE});
    petals(k,{n:31,glints:true});
  }else{
    office(k,{mood:'dawn'});trays(k,640,468,.77);
    if(k.t>=157.35)display(k,'WHO GETS THE EXTRA CENT?',640,154,63,{fill:GOLD});
  }
}

const credits=[
  ['ENDING THEME','Leave a Little Change'],
  ['STARRING','Kyle and Matthew'],
  ['ALSO STARRING','The Unsorted'],
  ['PRODUCED FOR','RizzTV Anime Hour'],
  ['MAGICAL TAX SEASON','Fiction · Synthetic']
];
function ending(k){
  dawn(k);
  k.atTime(159,()=>{
    bookkeeper(k,'k',390,697,1.19,{hero:true,emotion:'warm'});
    bookkeeper(k,'m',566,702,1.13,{hero:true,emotion:'warm',flip:true});
  });
  k.poly([[0,598],[809,558],[809,720],[0,720]],'#563b6c',{stroke:INK,width:5});
  k.poly([[0,598],[809,558],[802,581],[0,627]],'#946c9f');
  k.art(MUG,467,555,{scale:.82});
  receipt(k,515,580,.67,{rot:-67});
  petals(k,{n:16,alpha:.76});
  k.poly([[799,0],[1280,0],[1280,720],[690,720]],'#4b315edb');
  k.poly([[795,0],[805,0],[698,720],[688,720]],'#ffe29a');
  k.layer({clip:[807,94,410,526]},()=>{
    const y=glide(k,159,173,602,-470);
    credits.forEach(([role,name],i)=>{
      badge(k,role,1006,y+i*171,{size:21,fill:i%2?MINT:GOLD,max:380});
      display(k,name,1006,y+i*171+50,40,{max:360,width:5});
    });
  });
}

function preview(k){
  speed(k,638,348,{base:'#cf378c',ray:'#f878b3',ink:'#fff0c9',parallel:true});
  if(k.t<177.15){
    const u=k.p(173,177.15,'inOut');
    k.rr(555,113,171,179,25,MINT,{stroke:INK,width:7});
    k.rr(575,230,130,24,6,INK);
    const h=110+u*443, y=250+h;
    k.poly([[590,244],[690,244],[763,y],[744,y-12],[728,y],[711,y-12],[697,y],[677,y-12],[657,y],[643,y-12],[627,y],[608,y-12],[591,y],[571,y-12],[553,y],[534,y-12],[516,y]],WHITE,{stroke:INK,width:5});
    k.layer({clip:[540,255,218,Math.min(420,h-8)]},()=>{
      for(let i=0;i<18;i++)k.line([[575-i*.7,270+i*24],[665+i*2,270+i*24]],'#816887',i%3?3:6);
    });
    badge(k,'NEXT EPISODE',302,208,{fill:GOLD,rot:-6});display(k,'THE REFUND',289,320,68,{max:440,rot:-6});
    display(k,'RECEIPT',317,403,86,{max:425,rot:-6,fill:MINT});
    close(k,'k',1008,375,4.5,{markType:'sweat'});
  }else{
    speed(k,646,350,{base:'#5127a0',ray:'#a55bdc',ink:MINT});
    monster(k,640,350,1.42,{shadow:true});seal(k,640,350,268,-k.t*15);
    display(k,'TO BE CONTINUED',640,464,112,{rot:-5,fill:GOLD,width:13});
    petals(k,{n:36,glints:true});
  }
}

const shots=[
  [0,cold],[3,opening],[26,k=>office(k)],[31,k=>closeBeat(k,'k',31,35,{type:'blush'})],[35,drawer],
  [42,emergence],[47,k=>split(k,{threat:true})],[53,emergence],[57.6,k=>split(k,{threat:true})],
  [62,k=>closeBeat(k,'m',62,66,{type:'anger'})],[66,broken],[70.7,discovery],
  [84,eyecatch],[89,ritual],[120,k=>split(k,{hero:true,threat:true})],[124,defense],[128,evidence],
  [134.5,attack],[147,resolution],[159,ending],[173,preview]
];

const theme='G5:2 A5:2 B5:4 D6:2 B5:2 A5:4 | E5:2 G5:2 A5:4 C6:2 B5:2 G5:4';
const openTune={bpm:140,chords:'G D Em C G D C D G',drums:{kick:'X...x..x..x.x...',snare:'....X.......X...',hat:'x.x.x.x.x.x.x.xx',crash:'x...............................................................'},
  parts:[{voice:'bass',octave:2,mode:'root',pattern:'X..x..x.x..x..x.',gain:.57,length:3},{voice:'pluck',pattern:'.x.x..x..x.x..x.',gain:.3,pan:-.33},{voice:'strings',pattern:'x...............',gain:.23,pan:.35,length:15}],
  melody:[{voice:'saw',notes:theme,at:1,loop:true,to:21.59,gain:.62},{voice:'bell',notes:'D6:2 B5:2 A5:4 G5+D6:8',at:21.29,gain:.55}]};
const threatTune={bpm:126,chords:'Gm Eb Cm D',drums:{boom:'X.....x.x...x...',shaker:'.x.x..x.x.x..x.x',tom:'............x.xx'},
  parts:[{voice:'sub',octave:2,mode:'fifth',pattern:'X.....x.X..x..x.',length:5,gain:.65},{voice:'strings',pattern:'x.......x.......',length:8,gain:.37},{voice:'pluck',pattern:'....x....x.x..x.',mode:'arp',gain:.23,pan:-.5}],
  melody:[{voice:'organ',notes:'G4:2 A4:2 Bb4:4 D5:2 Bb4:2 A4:4 Eb4:2 G4:2 A4:4 C5:2 Bb4:2 G4:4',loop:true,gain:.32}]};
const magicTune={...openTune,bpm:150,chords:'Eb Bb Cm Ab Eb Bb Ab Bb Eb',
  melody:[{voice:'bell',notes:'Eb6:2 F6:2 G6:4 Bb6:2 G6:2 F6:4 C6:2 Eb6:2 F6:4 Ab6:2 G6:2 Eb6:4',loop:true,gain:.56},{voice:'saw',notes:'Eb5:4 G5:4 Bb5:4 G5:4 C5:4 Eb5:4 F5:4 Eb5:4',loop:true,gain:.31}]};
const gentleTune={bpm:77,chords:'G D Em C G D G',drums:{shaker:'....x.......x...'},drumGain:.23,
  parts:[{voice:'piano',pattern:'x...x...x...x...',mode:'arp',octave:3,gain:.38,length:5},{voice:'pad',pattern:'x...............',octave:3,gain:.29,length:16}],
  melody:[{voice:'bell',notes:'G5:4 A5:4 B5:8 D6:4 B5:4 A5:8 E5:4 G5:4 A5:8 C6:4 B5:4 G5:8',loop:true,gain:.41}]};

export default {
  id:'magical-tax-season',title:TITLE,tagline:'Every receipt has a destiny.',seconds:180,
  editorial:{mode:'fiction'},cast:outfit,ads:[],lines,
  draw(k){
    let shot=cold;for(const [at,draw] of shots){if(k.t<at)break;shot=draw}
    shot(k);
    k.captionStyle={y:652,size:35,fill:'#fff',accent:GOLD,bg:'#00000000',font:TYPE,stroke:INK,width:10};
    const line=lines.find(l=>k.on(l.from,l.to));
    if(line){
      const {y,size,font,stroke,width,fill,accent}=k.captionStyle;
      const rows=k.wrap(line.text,900,{font,size,weight:700});
      if(line.who)k.text(outfit[line.who].name.toUpperCase(),640,y-42-(rows.length-1)*size*1.25,{font,size:19,weight:900,fill:accent,stroke,width:5});
      rows.forEach((row,i)=>k.text(row,640,y+(i-rows.length+1)*size*1.25,{font,size,weight:700,fill,stroke,width}));
    }
  },
  sound(s){
    const q=(id,time,gain,opts)=>s.q(id,time,{gain,...opts});
    s.bed('amb_office',0,3,.38);
    q('impact_boom',1.28,.6);q('paper_tear',1.55,.3,{rate:.66});q('riser_short',2.1,.34,{to:3});
    s.music(openTune,{from:3,to:26,gain:.84,fadeOut:.44});
    s.music(gentleTune,{from:26,to:42,gain:.53,fadeOut:.72});
    s.music(threatTune,{from:41.8,to:84,gain:.66,fadeIn:.25,fadeOut:.3});
    s.music(magicTune,{from:84,to:120,gain:.83,fadeOut:.48});
    s.music(threatTune,{from:119.6,to:138.15,gain:.72,fadeOut:.35});
    s.music(magicTune,{from:138,to:147,gain:.86,fadeOut:.52});
    s.music(gentleTune,{from:147,to:173,gain:.64,fadeOut:.45});
    s.music(openTune,{from:173,to:180,gain:.67,fadeOut:.55});
    for(const at of [3,14.29,17.71,33.8,84,95,105.5,111,115,134.5,173,177.15])q('commercial_whoosh_in',at,.37);
    for(const at of [7.43,24.57,76,88,97.8,100.8,102.6,106.4,109.2,113,116,144.6,151.9])q('commercial_sparkle',at,.39,{pan:at%2?.26:-.26});
    for(const at of [42,53,100,114.52,124.6,138,143])q('impact_boom',at,.54);
    for(const at of [35.5,46,59,121,125.7,129,145.2,175.55])q('paper_rustle',at,.43,{rate:at>170?1.35:1});
    q('impact_thud',66,.43);q('riser_short',82,.38,{rate:.8,to:84});
    q('reverse_swell',136,.32,{rate:.71,to:138});
    q('whoosh_slow',138+3/24,.45,{rate:.39,to:141.9});
    q('commercial_sparkle',152,.45);q('camera_click',174,.43);q('commercial_jingle_sting',177.15,.31,{to:180});
  }
};
