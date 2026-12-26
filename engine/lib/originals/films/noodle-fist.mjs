import {defineFilm} from '../cine.mjs';
import {asset, place} from '../../assets/index.mjs';
import {
  speedLines, impactFrame, animeEyes, emote, aura, petals, animeTitle, karaokeBar,
  ramenBowl, flameDragon, chefKnifeSlash, cookingStation, judgePodium, cosmicBirth
} from './noodle-fist-art.mjs';

const INK = '#170e2a', GOLD = '#ffd64e', CREAM = '#fff5dc', PINK = '#ff4d8b', MINT = '#4bfbd4';
const edge = (width = 5, stroke = INK) => ({stroke,width});
const person = (id,name) => {
  const a = asset('character.'+id);
  return {name:name ?? a.name, rig:a.rig, emotion:a.emotion};
};
const cast = {
  m:person('matthew-station','Matthew'),
  k:person('kyle-station','Kyle'),
  master:{...person('dr-lind','Stoic Master'),emotion:'deadpan'},
  host:{...person('sterling-voss','Announcer'),emotion:'excited'}
};
const plate = (k,id,opts) => place(k,'set.'+id,640,720,opts);
const prop = (k,id,x,y,opts) => place(k,'prop.'+id,x,y,opts);
const title = (k,text,x,y,size,opts) => animeTitle(k,text,x,y,{size,...opts});
const iris = {m:['#ff645d','#9d2850'],k:['#2fe4b4','#24682e'],master:['#ffd848','#ac4a31']};
const faceShift = {
  m:[0,350,.25], k:[0,350,.24], master:[0,350,.23], host:[0,350,.24]
};

function portrait(k,id,x,y,s,{mood='wide',motion='idle',tears=false,gaze=0,from,emotion}={}) {
  const [dx,dy,eyeScale] = faceShift[id], [color,dark]=iris[id]??iris.k;
  k.actor(id,x,y+dy*s,s,{motion,from,emotion,shadow:false,amplitude:.12});
  animeEyes(k,x+dx*s,y,s*eyeScale,{mood,iris:color,dark,gaze,tears});
}
function badge(k,text,x=640,y=118,{color=GOLD,width=438,size=26}={}) {
  k.layer({x,y,skew:-.15},()=>{
    k.poly([[-width/2,-36],[width/2,-36],[width/2-14,14],[-width/2+14,14]],INK,edge(3,color));
    k.rect(-width/2+13,5,width-31,3,color);
  });
  title(k,text,x,y,size,{fill:color,shadow:'#5f3b71',max:width-38,outline:4});
}
function logo(k,x,y,scale=1) {
  k.layer({x,y,scale,rot:-8},()=>{
    k.poly([[-312,-75],[-204,-90],[-256,-123],[-102,-100],[-38,-146],[61,-126],[124,-150],[159,-107],
      [315,-120],[272,-66],[323,-55],[278,10],[311,76],[194,81],[224,124],[79,109],[10,142],[-40,109],
      [-209,127],[-179,88],[-305,95],[-257,49],[-324,29],[-285,-11]], '#f93d80',edge(12));
    k.poly([[-247,-54],[274,-86],[241,66],[-273,90]],'#2c1956',edge(5,GOLD));
    k.line([[-223,87],[185,62],[226,46]], '#fd7839',12);
    for(const [xx,yy,rr] of [[-261,-75,26],[246,55,34],[298,-90,15],[-294,57,18]]) {
      k.star(xx,yy,rr,CREAM,{points:4,inner:.27,...edge(4)});
    }
    title(k,'NOODLE FIST',0,32,91,{max:510,outline:10,tracking:-1,shadow:'#ef597a'});
  });
}
function screenTone(k,from,to,color='#3e176a') {
  for(let i=0;i<44;i++) {
    const x=from+(i%11)*23, y=to+Math.floor(i/11)*19+(i%2)*5;
    k.circle(x,y,1.5+(i%5)*.7,color,{alpha:.33});
  }
}
function matchPanels(k,{reaction=false}={}) {
  const panels=[
    {pts:[[0,0],[769,0],[530,720],[0,720]],draw(){
      speedLines(k,{mode:'parallel',bg:'#b72d6a',color:'#ffaaa9',angle:15,alpha:.85});
      k.poly([[0,70],[490,0],[254,720],[0,650]],'#ea476d');
      portrait(k,'m',301,318,3.18,{mood:'stern',gaze:1,emotion:reaction?'angry':'confident'});
      emote(k,453,178,'vein',reaction?1.55:.85);
      if(reaction) emote(k,169,358,'sweat',1.4);
      screenTone(k,24,506);
    }},
    {pts:[[769,0],[1280,0],[1280,720],[530,720]],draw(){
      speedLines(k,{mode:'parallel',bg:'#147c9e',color:'#abffed',angle:-15,alpha:.75});
      k.poly([[1196,0],[1280,0],[1280,720],[799,720]],'#188caa');
      portrait(k,'k',953,320,3.1,{gaze:-1,emotion:'warm'});
      emote(k,1122,245,'sparkle',1.25);
      if(reaction) prop(k,'cup-noodles',951,555,{scale:2.7,rot:10});
      screenTone(k,1010,495,'#103450');
    }}
  ];
  k.split(panels,{gap:9,color:INK});
  k.line([[762,5],[540,713]],GOLD,3);
  if(!reaction) {
    badge(k,'MATTHEW',288,537,{color:'#ffc4d3',width:254,size:34});
    badge(k,'KYLE',998,537,{color:MINT,width:235,size:34});
    title(k,'VS',641,378,101,{rot:-12});
  }
}
function extreme(k,id,{x=640,y=301,mood='stern',tears=false,bg='#3c215e',one=false,zoom=1}={}) {
  const [color]=iris[id];
  speedLines(k,{x,y,bg,color:color,alpha:.57,clear:130});
  k.cam({x:640,y:360,zoom},()=>{
    if(one) {
      k.layer({x,y,rot:-4},()=>{
        const mask=[[-124,-117],[144,-117],[105,117],[-157,117]];
        k.poly(mask,INK,edge(12,color));
        k.layer({clip:c=>{
          c.moveTo(...mask[0]);
          for(const point of mask.slice(1)) c.lineTo(...point);
          c.closePath();
        }},()=>portrait(k,id,-162,21,15.5,{mood,gaze:.28,emotion:'deadpan'}));
      });
    } else portrait(k,id,x,y,4.3,{mood,tears,emotion:tears?'warm':'deadpan'});
  });
  k.poly([[0,0],[1280,0],[1280,111],[0,145]],INK);
  k.poly([[0,536],[1280,504],[1280,720],[0,720]],INK);
  k.line([[0,145],[1280,111]],color,3);
  k.line([[0,536],[1280,504]],color,3);
}
function bowlImpact(k,ink,paper) {
  k.ellipse(640,386,142,46,ink);
  k.poly([[498,386],[535,508],[745,508],[782,386]],ink);
  k.ellipse(640,388,115,25,paper);
  for(let i=-1;i<=1;i++) k.line([[640+i*58,345],[675+i*58,309],[627+i*58,265],[656+i*58,219]],ink,9);
}
function coldOpen(k) {
  if(impactFrame(k,{at:0,draw:bowlImpact})) return;
  if(k.t<1.67) {
    extreme(k,'master',{x:553,y:298,one:true,zoom:k.tween(.125,1.67,1,1.14,'linear')});
    badge(k,'ONE BOWL LEFT',640,573,{color:'#ffcf62',width:322});
  } else {
    speedLines(k,{bg:'#2b174a',x:640,y:385,color:GOLD,clear:88});
    aura(k,640,346,172,'#ffad55',{alpha:.7});
    ramenBowl(k,640,400,1.6,{kind:'golden'});
    petals(k,{ember:true,count:32,speed:1.3});
    title(k,'IT CAN’T BE.',640,603,53,{fill:CREAM});
  }
}

const lyrics = [
  [3,6,'NOODLE FIST! BOIL THE SKY!'],
  [6,9,'FLING A SPARK AND LET IT FLY!'],
  [9,12,'STEEL WILL SING AND FLAMES WILL RISE!'],
  [12,15,'SEE THE STARS IN A STRANGER’S EYES!'],
  [15,18,'WHEN THE FIRE IS ALL YOU KNOW,'],
  [18,21,'KEEP ONE LITTLE FLAME AGLOW!'],
  [21,24,'HEART IN THE WATER, SUN IN THE STEAM!'],
  [24,27,'NOODLE FIST! BOIL THE SKY!']
];
function opening(k) {
  const t=k.t;
  if(t<6 || (t>=12 && t<15)) {
    const isM=t<6, xx=isM?755:500, gold=isM?'#ffc45a':'#91ffe3';
    speedLines(k,{mode:isM?'parallel':'radial',bg:isM?'#a92760':'#186c8c',color:gold,alpha:.85,x:xx});
    k.poly(isM?[[0,70],[585,0],[329,720],[0,665]]:[[750,720],[1280,190],[1280,720]],isM?'#f14380':'#1bbcb2');
    aura(k,xx,347,204,isM?'#ff9256':'#56ffe2',{alpha:.72});
    k.cam({zoom:k.tween(isM?3:12,isM?6:15,1,1.09,'linear')},()=>{
      portrait(k,isM?'m':'k',xx,290,2.55,{mood:isM?'stern':'wide',motion:isM?'triumphant':'present',emotion:'confident'});
      if(isM) prop(k,'chef-knife',971,510,{scale:.64,rot:39});
      else prop(k,'cup-noodles',782,460,{scale:2.46,rot:12});
    });
    title(k,isM?'THE ARTISAN':'THE UNDERDOG',isM?300:936,444,50,{fill:CREAM,max:470});
    petals(k,{ember:isM,count:32});
  } else if(t<9) {
    speedLines(k,{bg:'#511b69',color:'#ffbc66',clear:185});
    flameDragon(k,615,510,1.27);
    petals(k,{ember:true,count:38});
    title(k,'FIRE!',940,512,109,{rot:-10});
  } else if(t<12) {
    matchPanels(k);
    petals(k,{count:18});
  } else if(t<18) {
    extreme(k,'master',{x:640,y:293,zoom:k.tween(15,18,1,1.12,'linear')});
    petals(k,{count:18,seed:4});
    badge(k,'THE STOIC MASTER',640,577,{color:'#ffd982',width:323});
  } else if(t<21) {
    plate(k,'technicolor-soundstage');
    k.rect(0,0,1280,720,'#5d2864',{alpha:.29});
    speedLines(k,{x:644,y:440,color:'#fff19b',alpha:.52,clear:140});
    ramenBowl(k,644,413,1.8,{kind:'golden'});
    petals(k,{count:34,seed:9});
    for(const [x,y,r] of [[346,364,1.5],[886,222,1.2],[887,510,.8]]) emote(k,x,y,'sparkle',r);
  } else {
    speedLines(k,{bg:'#693099',color:'#fcb3ff',alpha:.8,clear:70});
    k.poly([[0,599],[1280,283],[1280,456],[0,700]],'#eb457b');
    k.poly([[0,608],[1280,292],[1280,315],[0,629]],GOLD);
    petals(k,{count:38,seed:2});
    k.layer({x:640,y:324,scale:k.tween(21,21.48,.65,1.14,'back')},()=>logo(k,0,0,1.38));
    badge(k,'RIZZTV ANIME HOUR',640,511,{width:420,size:31,color:CREAM});
  }
  for (const [from,to,text] of lyrics) karaokeBar(k,text,from,to);
}

function arena(k,{register=false}={}) {
  plate(k,'launch-auditorium',{screen:[]});
  k.rect(0,0,1280,720,'#281654',{alpha:.29});
  k.poly([[0,305],[262,255],[514,541],[0,690]],'#fc4383',{alpha:.16});
  k.poly([[1280,305],[1018,255],[766,541],[1280,690]],'#2cf5d4',{alpha:.18});
  for(let i=0;i<32;i++){
    const x=24+i*40,y=471+39*Math.sin(i*2.3);
    k.circle(x,y,13,'#251a44',edge(2,'#705796'));
    k.ellipse(x,y+26,24,23,'#251a44');
  }
  if(register) badge(k,'FINAL ROUND',640,127,{width:324,size:29});
}
function arenaWide(k) {
  arena(k,{register:true});
  k.ellipse(640,585,466,119,'#312553',edge(7,'#8f64ce'));
  k.ellipse(640,568,420,86,'#513978',edge(4,'#f596cb'));
  k.actor('master',640,515,.64,{motion:'arms-folded'});
  judgePodium(k,640,419,.72);
  k.actor('m',355,557,.71,{motion:'hands-up',emotion:'confident'});
  k.actor('k',925,557,.71,{motion:'hold-low',emotion:'excited'});
  cookingStation(k,345,525,.85,{mark:'01',short:true});
  cookingStation(k,935,525,.85,{mark:'02',color:'#16898f',short:true});
  title(k,'UNDERGROUND',640,195,63,{fill:CREAM});
  title(k,'NOODLE TOURNAMENT',640,259,67);
}
function announcer(k) {
  arena(k);
  speedLines(k,{mode:'parallel',color:'#e5b8ff',alpha:.46});
  aura(k,394,380,165,'#ff7354',{alpha:.56});
  k.actor('host',413,789,1.69,{motion:'lean-mic',emotion:'excited',from:32,shadow:false});
  k.poly([[659,211],[1196,185],[1171,535],[608,561]], '#3f255c',edge(8));
  k.poly([[664,227],[1182,199],[1157,519],[622,544]], '#8e3579',edge(5,GOLD));
  title(k,'THE RULES',905,284,51,{fill:CREAM});
  title(k,'ONE BOWL.',906,373,66);
  title(k,'NO EXCUSES.',905,452,58,{fill:CREAM});
}
function stageKitchen(k,id,{color,mark='01',motion='present',set='seventies-kitchen'}={}) {
  plate(k,set,{counter:false});
  k.rect(0,0,1280,720,id==='m'?'#702053':'#442581',{alpha:.27});
  prop(k,'steel-table',635,608,{scale:1.85,alpha:.79});
  k.actor(id,606,664,1.39,{motion,from:id==='m'?39:90,emotion:id==='m'?'confident':'warm'});
  cookingStation(k,640,505,1.27,{mark,color,short:true});
  if(id==='m') {
    ramenBowl(k,444,474,.55,{steam:false});
    prop(k,'chef-knife',785,492,{scale:.31,rot:69});
  } else {
    prop(k,'cup-noodles',793,487,{scale:1.33,rot:6});
  }
}
function artisan(k) {
  stageKitchen(k,'m');
  badge(k,'MATTHEW’S ARTISAN BROTH',640,107,{width:493});
  title(k,'47',983,282,150,{rot:8});
  title(k,'INGREDIENTS',1002,330,32,{fill:CREAM,max:325});
  emote(k,1100,172,'sparkle',1.25);
}
function cutImpact(k,ink,paper) {
  k.poly([[395,460],[884,209],[910,250],[477,520]],ink);
  k.poly([[484,477],[874,241],[667,416]],paper);
  k.poly([[847,229],[955,174],[973,202],[876,257]],ink);
  for(const [x,y] of [[476,253],[784,499],[531,199]]) k.star(x,y,25,ink,{points:4,inner:.29});
}
function chopping(k) {
  if([45,47.5,50].some(at=>impactFrame(k,{at,draw:cutImpact}))) return;
  const t=k.t;
  if(t<47.5 || t>=50) {
    speedLines(k,{mode:'parallel',bg:'#342160',color:'#d59bfd',alpha:.75,angle:-20});
    k.layer({x:638,y:464,rot:-8},()=>{
      k.rr(-405,-107,810,215,28,'#573155',edge(8));
      k.rr(-385,-106,779,174,22,'#c5705a',edge(7));
      for(let i=0;i<9;i++){
        const x=-282+i*66, r=17+(i%3)*5;
        k.ellipse(x,-2,r+9,r*.71,'#1b715a',edge(5));
        k.ellipse(x,-7,r,r*.49,'#8de785',edge(4));
        k.ellipse(x,-7,r*.46,r*.24,'#daffad');
        if(i%2===0) k.line([[x-26,35],[x+24,39]],'#ed9a72',2);
      }
    });
    chefKnifeSlash(k,651,373,1.19,((t-44)*.94)%1);
    petals(k,{ember:true,count:22});
    badge(k,'THE SEVEN-FOLD SCALLION CUT',640,114,{width:521});
  } else {
    extreme(k,'m',{x:575,y:290,one:true,bg:'#a92a63'});
    chefKnifeSlash(k,883,355,.72,((t-47.5)*1.24)%1);
  }
}
function dragonShot(k) {
  const from=k.t<57?52:57;
  speedLines(k,{bg:k.t<57?'#74225c':'#44206b',color:'#ffc86d',x:693,y:381,clear:92,alpha:.78});
  k.cam({zoom:k.tween(from,from+5,1,1.13,'linear')},()=>{
    if(k.t<57) portrait(k,'m',372,343,2.13,{mood:'stern',motion:'present'});
    else portrait(k,'m',1012,383,1.55,{mood:'stern',motion:'triumphant'});
    flameDragon(k,k.t<57?761:490,509,k.t<57?1.17:1.35,{facing:k.t<57?1:-1});
  });
  petals(k,{count:42,ember:true,speed:1.8});
  badge(k,'WOK TECHNIQUE: DRAGON BOIL',k.t<57?320:959,104,{color:'#ffe798',width:503});
}
function service(k,kind) {
  plate(k,'marble-column-hall');
  k.rect(0,0,1280,720,'#3b2469',{alpha:.52});
  prop(k,'banquet-table',640,663,{scale:1.15,alpha:.64});
  portrait(k,'master',640,261,2.07,{mood:'stern'});
  judgePodium(k,640,503,1.28);
  ramenBowl(k,640,468,.85,{kind});
}
function taste(k,kind,start) {
  const u=k.p(start,start+4.2,'linear');
  speedLines(k,{bg:kind==='gourmet'?'#442055':'#252956',x:624,y:356,clear:260,color:'#d18ef4',alpha:.55});
  k.cam({zoom:1+u*.10},()=>{
    portrait(k,'master',640,272,2.85,{mood:'stern'});
    const y=328+u*9;
    for(let j=0;j<2;j++) k.line([[651,y-16+j*9],[822,y-84+j*8]],j?GOLD:'#f9b566',7);
    const c=k.ctx;c.beginPath();c.moveTo(658,y-14);
    c.bezierCurveTo(632,y+39,724,y+47,702,459-u*28);
    c.quadraticCurveTo(673,481,661,480);
    k.ink(null,edge(10,'#8e492d'));
    k.ink(null,edge(4,'#ffe280'));
    k.poly([[-80,614],[128,564],[1152,564],[1360,614],[1360,780],[-80,780]],'#6c4688',edge(7));
    k.line([[0,614],[1280,614]],'#af7ec2',5);
    k.ellipse(644,601,159,20,'#4a2f63');
    ramenBowl(k,637,522,.96,{kind});
  });
}
function littleVision(k) {
  plate(k,'planet-orbit',{cx:644,cy:843,r:439});
  k.rect(0,0,1280,720,'#322351',{alpha:.38});
  const u=k.p(71,77,'linear');
  k.layer({x:640,y:355,rot:-17+u*20},()=>{
    k.ellipse(0,0,246,82,null,edge(10,'#ee96c5'));
    k.ellipse(0,0,273,97,null,edge(3,'#ffe59b'));
    ramenBowl(k,0,0,1.12,{steam:false});
  });
  petals(k,{ember:true,count:33,alpha:.9,seed:8});
  badge(k,'TASTE VISION: ONE PLANET',640,114,{color:'#f9bce5',width:468});
}
function firstScore(k) {
  service(k,'gourmet');
  k.poly([[824,193],[1248,173],[1214,448],[801,472]],'#522b72',edge(9));
  k.poly([[847,211],[1226,196],[1198,432],[821,451]],'#773675',edge(4,GOLD));
  title(k,'8.5 / 10',1020,363,93,{fill:'#ffe176',max:340});
  if(k.t>=81) emote(k,787,215,'sweat',.86);
}
function cupPose(k,x,y,scale=1) {
  k.layer({x,y,scale,rot:11},()=>{
    k.poly([[11,18],[82,43],[122,99],[91,122],[49,97],[0,68]],'#9aaed5',edge(5));
    k.poly([[41,67],[100,102],[122,99],[91,122],[49,97]],'#54668e');
    k.rr(-9,2,69,71,19,'#dfa080',edge(5));
    prop(k,'cup-noodles',-5,68,{scale:2.8,rot:-3});
    for(let i=0;i<3;i++) k.rr(26,25+i*12,24,13,6,i===2?'#bc785f':'#e3a182',edge(2.5));
  });
}
function eyecatch(k) {
  speedLines(k,{bg:'#169d9d',color:'#c1ffec',clear:45,x:940,y:354,alpha:.85});
  k.poly([[0,148],[737,22],[513,720],[0,720]],'#66308a',edge(8));
  k.poly([[0,495],[689,349],[647,473],[0,615]],'#ee4881');
  screenTone(k,64,477,'#ffc0e7');
  aura(k,955,365,192,'#a6ffae',{alpha:.8});
  portrait(k,'k',949,313,2.44,{motion:'triumphant',emotion:'triumphant'});
  cupPose(k,1030,432,1.09);
  emote(k,1138,211,'sparkle',1.36);
  petals(k,{count:34,seed:14,alpha:.9});
  logo(k,392,345,.98);
  badge(k,'BACK IN A BOIL',355,530,{width:328,color:CREAM,size:25});
}
function revealCup(k) {
  if(k.t<94.5) {
    stageKitchen(k,'k',{mark:'02',color:'#16898f',motion:'hold-low'});
    badge(k,'KYLE’S SECRET WEAPON',640,116,{width:447});
  } else {
    speedLines(k,{bg:'#157e9b',color:'#a2fff2',x:637,y:344,clear:180,alpha:.92});
    aura(k,640,354,234,'#63ffd9',{alpha:.85});
    cupPose(k,638,365,k.tween(94.5,95.1,1.52,2.05,'out'));
    emote(k,835,202,'sparkle',1.42);
    title(k,'INSTANT NOODLES',640,565,69,{fill:CREAM});
  }
}
function kettle(k,x,y,tilt=0) {
  k.layer({x,y,rot:tilt},()=>{
    const c=k.ctx;
    k.ellipse(0,-113,57,66,null,edge(16));
    k.ellipse(0,-113,56,64,null,edge(8,'#755a80'));
    k.poly([[-53,-74],[-128,-113],[-109,-37],[-58,-17]],'#a2c8ed',edge(7));
    k.poly([[-124,-103],[-103,-67],[-61,-52],[-60,-26],[-102,-45]],'#627cae');
    k.ellipse(0,-34,76,65,'#daeff7',edge(7));
    c.beginPath();c.moveTo(-67,-14);c.quadraticCurveTo(0,8,70,-49);
    c.quadraticCurveTo(78,30,8,30);c.quadraticCurveTo(-48,34,-67,-14);
    k.ink('#8494c5');
    k.ellipse(0,-91,46,18,'#a8bddc',edge(5));
    k.rr(-15,-116,31,18,5,INK);
    k.line([[-49,-45],[-37,-59],[-18,-67]],CREAM,6);
  });
}
function sincere(k) {
  const t=k.t;
  if(t<103) { matchPanels(k,{reaction:true}); return; }
  if(t<109) {
    speedLines(k,{mode:'parallel',bg:'#352269',color:'#b6a0fc',alpha:.7,angle:17});
    aura(k,599,384,213,'#60ffda',{alpha:.78});
    k.cam({zoom:k.tween(103,109,1,1.15,'linear')},()=>{
      kettle(k,693,384,-33);
      const c=k.ctx;c.beginPath();c.moveTo(530,355);c.bezierCurveTo(501,402,537,409,533,463);
      k.ink(null,edge(14,'#1d577d'));k.ink(null,edge(8,'#89f9ff'));
      ramenBowl(k,530,474,1.16,{kind:'instant'});
    });
    badge(k,'TECHNIQUE: READ THE CUP',640,116,{width:490});
    return;
  }
  if(t<114.5) {
    speedLines(k,{bg:'#3c226b',color:'#a99bff',clear:176,alpha:.56});
    aura(k,640,369,223,'#73ffdf',{alpha:.82,phase:109});
    k.cam({zoom:k.tween(109,114.5,1,1.19,'linear')},()=>{
      k.atTime(109,()=>portrait(k,'k',640,313,2.83,{motion:'idle',emotion:'warm'}));
      ramenBowl(k,640,519,1.02,{kind:'instant',phase:109});
    });
    petals(k,{count:30,seed:10});
    return;
  }
  extreme(k,'k',{x:568,y:298,one:true,mood:'wide',bg:'#186e90',
    zoom:k.tween(114.5,119,1,1.13,'linear')});
}
function universe(k) {
  if(impactFrame(k,{at:122,ink:'#291446',paper:'#ffefb8',draw:bowlImpact})) return;
  const t=k.t, u=k.p(122.125,144,'linear');
  const nebula=()=>k.layer({x:640,y:360,scale:1.77},()=>{
    place(k,'set.nebula-space',0,360,{tint:'#a258dd',clouds:5});
  });
  k.bg('#140d35');
  const deep=k.p(130,133,'inOut');
  k.stage3d({x:640+37*Math.sin(u*4),y:349+u*22,z:45+106*u+105*deep,roll:-3+8*u},[
    {z:1540,draw:nebula},
    {z:1010,draw:()=>cosmicBirth(k,u)},
    {z:820,draw:()=>petals(k,{ember:true,alpha:.35+u*.49,count:27,speed:.35,seed:77})}
  ]);
  k.godrays(640,349,{color:'#ffcd78',dir:-1.6,spread:5.8,alpha:.14+u*.21,count:8});
  if(k.on(124.3,125.1)) k.bloom(.4,14);
  if(k.on(133.75,134.42)) k.kaleido(()=>cosmicBirth(k,u),{n:6,zoom:1.31,spin:u});
  if(k.on(125.3,128.5)) badge(k,'BEFORE THERE WAS ANYTHING…',640,589,{color:CREAM,width:533,size:26});
  if(k.on(137.8,142.3)) {
    title(k,'THE FIRST STAR',640,550,73,{fill:CREAM,max:750});
    badge(k,'THEN A SECOND. THEN EVERYTHING.',640,605,{color:'#ffdd7b',width:546});
  }
}
function verdict(k) {
  if(k.t<146) {
    extreme(k,'master',{x:522,y:298,mood:'wide',tears:true,bg:'#562775'});
    emote(k,440,363,'blush',.7);
    emote(k,604,363,'blush',.7);
    title(k,'100 / 10',994,262,99,{max:406,rot:8});
  } else {
    speedLines(k,{bg:'#1f8a9e',color:'#d7fff8',clear:180,alpha:.88});
    aura(k,367,356,198,'#7dffdd',{alpha:.85});
    portrait(k,'k',390,300,2.7,{motion:'triumphant',emotion:'triumphant'});
    cookingStation(k,402,566,.92,{mark:'02',color:'#16898f',short:true});
    ramenBowl(k,424,506,.71,{kind:'golden'});
    petals(k,{ember:false,count:35});
    title(k,'KYLE',925,303,137,{rot:-8,fill:CREAM});
    title(k,'WINS!',939,434,132,{rot:-8});
  }
}
function sunsetStall(k) {
  plate(k,'candlelit-restaurant');
  k.rect(0,0,1280,720,'#783b75',{alpha:.59});
  k.layer({x:359,y:408},()=>{
    k.rr(-276,-268,552,437,33,'#3d285a',edge(7,'#ff9f90'));
    k.layer({clip:[-272,-264,544,427,30]},()=>{
      k.rect(-277,-268,554,437,'#f7788c');
      k.rect(-277,-141,554,114,'#ff9a85');
      k.rect(-277,-65,554,232,'#e46991');
      k.circle(-84,-111,80,'#ffeea7',edge(5,'#fbbc88'));
      k.poly([[-276,42],[-238,-18],[-190,35],[-123,-13],[-53,30],[54,-56],[144,35],[248,-24],[276,6],
        [276,167],[-276,167]],'#955482');
      k.poly([[-276,103],[-210,53],[-166,79],[-103,39],[-33,100],[36,77],[101,106],[190,61],[276,93],
        [276,167],[-276,167]],'#60416c');
    });
    k.poly([[-246,-155],[-194,-228],[198,-228],[244,-155]],'#49315e',edge(7));
    for(let i=0;i<8;i++){
      const xx=-238+i*59;
      k.poly([[xx,-156],[xx+58,-156],[xx+59,-83],[xx+27,-68],[xx,-81]],i%2?'#ed7088':'#ffd295',edge(4));
    }
    k.rect(-210,-57,420,208,'#743a57',edge(6));
    k.rect(-193,-49,386,127,'#492d50',edge(5));
    k.rect(-185,-45,370,104,'#bc5c62');
    k.rect(-184,15,365,43,'#824056');
    for(const x of [-139,144]){
      k.line([[x,-83],[x,-53]],INK,4);
      k.rr(x-25,-56,50,52,13,'#ffbe84',edge(4));
      k.rect(x-25,-29,50,9,'#e76b70');
    }
    k.rr(-207,55,416,19,5,'#b86d69',edge(5));
    ramenBowl(k,-65,49,.33,{kind:'gourmet',phase:149});
    ramenBowl(k,60,49,.32,{kind:'instant',phase:149});
    title(k,'LAST LIGHT NOODLES',0,-115,24,{fill:CREAM,max:285});
  });
  k.poly([[0,611],[750,555],[1280,612],[1280,720],[0,720]],'#2a2047');
  k.line([[0,609],[750,553],[1280,610]],'#9d5484',5);
}
const credits = [
  ['NOODLE FIST','THE ENDING THEME: “LAST LIGHT”'],
  ['MATTHEW','THE ARTISAN'],
  ['KYLE','THE UNDERDOG'],
  ['STOIC MASTER','THE JUDGE'],
  ['THE ANNOUNCER','VOICE OF THE ARENA'],
  ['RIZZTV ANIME HOUR','AN ORIGINAL FICTION']
];
function ending(k) {
  sunsetStall(k);
  petals(k,{count:39,alpha:.85,speed:.42,seed:41});
  k.poly([[686,48],[1243,48],[1243,672],[711,672]],'#211733',{alpha:.94, ...edge(4,'#e18baf')});
  k.line([[706,127],[1221,127]],'#ac537a',2);
  k.line([[723,624],[1221,624]],'#ac537a',2);
  badge(k,'ENDING CREDITS',966,103,{color:'#ffd7b2',width:355,size:27});
  k.layer({clip:[704,130,526,491]},()=>{
    const y=k.tween(148,171,683,-439,'linear');
    for(const [i,[name,role]] of credits.entries()){
      const yy=y+i*159;
      title(k,name,972,yy,43,{max:467,fill:CREAM,quiet:true});
      k.text(role,972,yy+40,{size:20,weight:800,fill:'#ffb9b0',quiet:true});
      k.star(972,yy+76,7,GOLD,{points:4,inner:.23});
    }
  });
}
function microwave(k) {
  k.layer({x:896,y:366,rot:-6},()=>{
    k.rr(-209,-148,418,273,26,'#98a4ec',edge(9));
    k.poly([[-208,78],[210,67],[203,108],[-198,123]],'#535188',edge(4));
    k.rr(-181,-112,260,191,16,'#2c215a',edge(8));
    k.rr(-155,-90,208,141,12,'#5b3170',edge(4,'#f797cf'));
    k.poly([[-146,-84],[-33,-88],[-92,41],[-129,41]],'#9c4aa0');
    k.rr(111,-94,68,43,4,'#262b55',edge(4));
    k.text('0:01',145,-66,{size:20,weight:900,fill:MINT,small:true});
    for(let i=0;i<6;i++) k.circle(126+i%2*33,-27+Math.floor(i/2)*24,7,i===5?'#f45284':'#806ab0',edge(3));
    k.star(-42,-16,31,'#ffe49b',{points:4,inner:.19});
    k.line([[-159,64],[56,65]],'#775999',4);
  });
}
function preview(k) {
  const freeze=k.t>=177;
  const shot=()=>{
    plate(k,'seventies-kitchen',{counter:false});
    k.rect(0,0,1280,720,'#572b86',{alpha:.69});
    speedLines(k,{x:884,y:302,color:'#ff85b8',clear:90,alpha:.8});
    aura(k,877,362,218,'#fa77b8',{alpha:.6});
    microwave(k);
    portrait(k,'k',333,320,2.25,{motion:'surprised',mood:'wide',emotion:'nervous'});
    emote(k,486,209,'shock',1.38);
    emote(k,225,375,'sweat',1.1);
    prop(k,'cup-noodles',410,522,{scale:1.94,rot:18});
    petals(k,{ember:true,count:28,seed:15});
  };
  if(freeze) k.atTime(176.95,shot); else shot();
  badge(k,'NEXT EPISODE',640,105,{width:347,color:CREAM,size:32});
  if(freeze) {
    k.poly([[0,515],[1280,451],[1280,625],[0,674]],'#55275d',edge(7,GOLD));
    title(k,'TO BE CONTINUED',640,583,96,{max:1100,rot:-3});
  } else title(k,'Episode 2: THE FORBIDDEN MICROWAVE!',640,569,53,{max:1142,fill:CREAM});
}

const shots = [
  [0,coldOpen],[3,opening],
  [27,arenaWide],[32,announcer],[38,artisan],[44,chopping],[52,dragonShot],
  [62,k=>service(k,'gourmet')],[66,k=>taste(k,'gourmet',66)],[71,littleVision],[77,firstScore],
  [85,eyecatch],
  [90,revealCup],[97,sincere],[119,k=>taste(k,'instant',119)],[122,universe],[144,verdict],
  [148,ending],[171,preview]
];

const lines = [
  {from:32.3,to:35.1,who:'host',text:'Two cooks. One bowl each!'},
  {from:35.3,to:37.8,who:'host',text:'If he smiles, we evacuate.'},
  {from:38.8,to:42.2,who:'m',text:'Forty-seven ingredients. I counted the water.'},
  {from:48,to:50.2,who:'m',text:'That’s one scallion.'},
  {from:57.6,to:60.6,who:'m',text:'I taught the fire its own name.'},
  {from:62.6,to:65.4,who:'m',text:'I aged the salt for seventeen years.'},
  {from:78.5,to:80.5,who:'master',text:'Eight point five.'},
  {from:81,to:83.2,who:'master',text:'Lacks soul.'},
  {from:91,to:94.4,who:'k',text:'Mine came with its own bowl.'},
  {from:94.7,to:96.9,who:'k',text:'And a line for the water.'},
  {from:97.5,to:100.4,who:'m',text:'I flew in a mushroom with its own seat!'},
  {from:101,to:102.9,who:'k',text:'Window or aisle?'},
  {from:104.5,to:107.5,who:'k',text:'Boil water. Pour to line. Wait.'},
  {from:109.6,to:112.8,who:'k',text:'My brother made these when I was homesick.'},
  {from:115,to:117.9,who:'k',text:'I hope they taste like getting home.'},
  {from:144.15,to:145.9,who:'master',text:'100 / 10.'},
  {from:146.1,to:147.9,who:'host',text:'Kyle wins!'},
  {from:171.7,to:173.8,who:'k',text:'It says “add a minute.”'},
  {from:174,to:176.7,who:'k',text:'Where do you keep the minutes?'}
];

const fanfare = 'D5:3 A5:3 B5:2 A5:4 F#5:2 E5:2 D5:4 F#5:2 A5:2 E6:4 D6:4';
const op = {
  bpm:160,chords:'D A Bm G D F#m G A Bm G D A D A G D',
  drums:{kick:'X...x.x.X...x...',snare:'....X.......X...',hat:'x.x-x.x.x.x-x.x-',crash:'X...............................'},
  parts:[{voice:'bass',mode:'root',octave:2,pattern:'X.xxX.x.X.xxX.x.',gain:.3,length:2},
    {voice:'saw',mode:'fifth',octave:4,pattern:'x..x..x.x..x..x.',gain:.16,pan:-.25,length:2}],
  melody:[{voice:'brass',notes:fanfare,loop:true,gain:.71,to:21},
    {voice:'chip',notes:fanfare,loop:true,gain:.27,pan:.32,to:21},
    {voice:'brass',notes:'D5:3 A5:3 B5:2 A5:4 E6:4 D6+F#5+A5:16',at:21,gain:.8}]
};
const battle = {
  bpm:128,chords:'Dm Bb Gm A Dm F Bb A',drumGain:.57,
  drums:{kick:'X.....x.X..x....',tom:'..x..-x...x.x..x',hat:'..x...x.'},
  parts:[{voice:'bass',pattern:'X.....x.x....x..',mode:'fifth',octave:2,gain:.32,length:3},
    {voice:'pluck',pattern:'x..x..x...x..x..',mode:'arp',octave:4,pan:.25,gain:.27,length:3}],
  melody:[{voice:'saw',notes:'D5:3 A5:3 Bb5:2 A5:4 F5:2 E5:2 D5:4 F5:2 A5:2 E6:4 D6:4 -:16',
    loop:true,gain:.39,pan:-.16}]
};
const cosmic = {
  bpm:88,chords:'Dm7 Bbmaj7 Fadd9 Csus4 Dm Bb Gm D',drumGain:.29,
  drums:{boom:'X...............................'},
  parts:[{voice:'pad',pattern:'x...............',octave:3,gain:.35,length:16},
    {voice:'bell',pattern:'x..x..x...x..x..',octave:5,mode:'arp',gain:.14,length:5,pan:.28,from:4},
    {voice:'strings',pattern:'x...............',octave:4,gain:.24,length:15,from:9}],
  melody:[{voice:'whistle',notes:'D5:8 A5:7 Bb5:1 A5:8 F5:4 E5:4 A5:8 D6:12',at:4,gain:.28},
    {voice:'choir',notes:'G5+D6:12 A5+C6+E6:16 A5+D6+F#6:20',at:14,gain:.49}]
};
const ed = {
  bpm:80,chords:'Dmaj7 Aadd9 Bm7 Gmaj7 Dmaj7 Asus2 Dadd9 D',
  parts:[{voice:'piano',pattern:'x...x...x...x...',octave:3,mode:'arp',length:4,gain:.34,pan:-.26},
    {voice:'pad',pattern:'x...............',octave:3,length:16,gain:.11}],
  melody:[{voice:'piano',notes:'D5:3 A5:3 B5:2 A5:4 F#5:2 E5:2 D5:4 F#5:2 A5:2 E5:4 D5:4 -:8',
    loop:true,gain:.56,to:19.8},
    {voice:'bell',notes:'F#5:4 E5:4 D5+A5:8',at:20,gain:.42,pan:.2}]
};
const bumper = {
  bpm:144,chords:'D G D',drumGain:.65,drums:{kick:'X.......x.......',snare:'....x.......x...',crash:'X...............'},
  melody:[{voice:'brass',notes:'D5:3 A5:3 B5:2 A5:4 E6:4 D6+A5+F#5:22',gain:.57},
    {voice:'bell',notes:'-:16 D6:2 F#6:2 A6:4',gain:.29}]
};
const previewSting = {
  bpm:120,chords:'Dm Bb Adim Dm',drumGain:.4,drums:{kick:'X.....x.........',wood:'x..x....x..x....'},
  parts:[{voice:'marimba',pattern:'x..x..x.x..x..x.',mode:'arp',octave:4,length:3,gain:.34}],
  melody:[{voice:'chip',notes:'D5:3 A5:3 Bb5:2 Eb5:4 D5:4 -:16',loop:true,gain:.35,to:5.75},
    {voice:'brass',notes:'G5:4 C#6:4 D6+A5:16',at:5.75,gain:.58}]
};

export default defineFilm({
  id:'noodle-fist',title:'NOODLE FIST',tagline:'One bowl. One judge. A universe on the line.',
  seconds:180,cast,lines,editorial:{mode:'fiction'},
  draw(k) {
    k.captionStyle={y:667,size:33,fill:'#ffffff',accent:GOLD,bg:'#170e2af7'};
    let draw=shots[0][1];
    for(const [at,fn] of shots) {
      if(k.t<at) break;
      draw=fn;
    }
    draw(k);
  },
  sound(s) {
    s.bed('amb_arena_crowd',0,3,.14);
    s.bed('amb_arena_crowd',27,85,.15);
    s.bed('amb_kitchen_room',90,122,.22);
    s.bed('amb_restaurant',144,148,.20);
    s.bed('wind_breeze',148,171,.10);
    s.music(op,{from:3,to:27,gain:.63});
    s.music(battle,{from:27,to:71,gain:.42});
    s.music({...cosmic,drumGain:0},{from:71,to:77,gain:.33});
    s.music({...battle,drumGain:.22},{from:77,to:85,gain:.24});
    s.music(bumper,{from:85,to:90,gain:.57});
    s.music({...battle,drumGain:.36},{from:90,to:105,gain:.36});
    s.music({...ed,bpm:96,chords:'Dm Bbmaj7 Fadd9 A',melody:[{voice:'piano',notes:'D5:3 A5:3 Bb5:2 A5:8 -:8',
      loop:true,gain:.37}]},{from:105,to:122,gain:.30});
    s.music(cosmic,{from:122,to:144,gain:.67});
    s.music(bumper,{from:145.8,to:148,gain:.43});
    s.music(ed,{from:148,to:171,gain:.53});
    s.music(previewSting,{from:171,to:180,gain:.51});
    s.q('impact_boom',0,{gain:.51,to:.37,fadeOut:.11});
    s.q('reverse_swell',.34,{gain:.39,to:1.65,fadeOut:.18});
    s.q('sizzle_pan',1.67,{gain:.36,to:3,fadeOut:.18});
    s.q('whoosh_fast',3,{gain:.43});
    s.q('whoosh_fast',9,{gain:.39,pan:-.42});
    s.q('impact_thud',21,{gain:.48});
    s.q('crowd_cheer',27,{gain:.52});
    s.q('commercial_whoosh_in',38,{gain:.4});
    for (const t of [45,47.5,50]) {
      s.q('whoosh_fast',t-.26,{gain:.43,pan:t===47.5?-.45:.38});
      s.q('clipboard_clack',t,{gain:.51,rate:1.25});
    }
    s.q('sizzle_pan',51.5,{gain:.47,to:55.4,fadeOut:.6});
    s.q('impact_boom',52,{gain:.43});
    s.q('whoosh_slow',56.6,{gain:.39,pan:.4});
    s.q('cup_set_down',62.45,{gain:.47});
    s.q('water_splash',69.65,{gain:.31,rate:1.25,to:70.48});
    s.q('commercial_sparkle',71,{gain:.43});
    s.q('gameshow_reveal',77,{gain:.39,to:78.45,fadeOut:.25});
    s.q('paper_rustle',90.8,{gain:.46,rate:1.2});
    s.q('crowd_gasp',97,{gain:.32});
    s.q('kettle_whistle',102.7,{gain:.31,to:103.6,fadeOut:.22});
    s.q('pouring_water',103.57,{gain:.48,to:106.17,fadeOut:.36});
    s.q('commercial_sparkle',109,{gain:.31});
    s.q('reverse_swell',117.45,{gain:.31});
    s.q('water_splash',120.6,{gain:.46,rate:.96,to:121.69,fadeOut:.18});
    s.q('sub_drop',122,{gain:.61});
    s.q('impact_boom',122.14,{gain:.53});
    s.q('commercial_sparkle',127.2,{gain:.32,pan:-.5});
    s.q('commercial_sparkle',130.5,{gain:.32,pan:.51,rate:1.42});
    s.q('commercial_sparkle',137.8,{gain:.35,pan:.25,rate:1.18});
    s.q('commercial_sparkle',144,{gain:.31,rate:.73});
    s.q('crowd_applause_large',145.95,{gain:.61,to:148.1,fadeOut:.6});
    s.q('microwave_ding',176.8,{gain:.54});
    s.q('impact_thud',177,{gain:.46});
  }
});
