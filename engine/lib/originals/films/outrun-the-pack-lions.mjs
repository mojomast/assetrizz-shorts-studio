import {defineFilm} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import * as A from './outrun-the-pack-art.mjs';

const names=['Pip','Juno','Mo'];
const pack='lions', ink='#211c2e', gold='#ffd23f', green='#3ddc97', pink='#ff3d6e';
const start=45, finish=125;
const switches=[60,77,112], arrivals=[122.75,123.65,124.55];
const lines=[
  [0.5,3.4,'Mo','Is that lion wearing a bib?'],
  [3.5,5.9,'Juno','It says STAFF.'],
  [13.1,16.6,'dash','Welcome back! Three paw pads unlock the gate.'],
  [16.8,20.6,'Pip','Does the gate accept a strongly worded letter?'],
  [21.1,24.6,'dash','Wheel of Fate, give us something cuddly!'],
  [25.2,28.3,'Mo','I said cuddly. Not muzzle-y.'],
  [29.7,32.7,'dash','Five paws! The Savanna Pride!'],
  [33.1,36.7,'Juno','Even the grass looks like it has teeth.'],
  [37.2,40.2,'dash','Tap all three yellow pads, then hit the gate.'],
  [40.5,43.7,'Pip','I brought my fastest socks. Both of them.'],
  [45.1,47.9,'Juno','First pad, across the puddle!'],
  [49.1,52.3,'Mo','That puddle has its own shoreline.'],
  [53.2,56.1,'Pip','I call the dry rock!'],
  [57.2,60.0,'Juno','They are all the dry rock!'],
  [60.3,62.8,'dash','One paw on the board!'],
  [63.1,66.1,'Mo','A tent! We can pretend to be camping.'],
  [66.5,69.7,'Juno','The tent has a paw print. Follow it.'],
  [70.5,73.5,'Pip','Left at the suspiciously tidy shrub!'],
  [74.2,77.0,'Mo','Found it! The plant was just the hat.'],
  [77.2,79.9,'dash','Two paws. One left!'],
  [80.1,83.2,'Pip','Mane on the left. No mane on the right.'],
  [83.5,86.8,'Juno','Then we need a third direction.'],
  [87.4,90.6,'Mo','Look! The tent marked a route behind us.'],
  [91.2,95.4,'Juno','That arrow points under the scenery. Come on!'],
  [96.4,99.5,'Pip','This tunnel was built for socks.'],
  [100.3,104.1,'Mo','Good thing you brought both of them.'],
  [105.2,108.5,'Juno','The last pad is under that fake gate!'],
  [108.8,111.7,'Mo','Of course the shortcut has a gift shop.'],
  [112.1,115.4,'dash','Three paws! Your real gate is open!'],
  [116.1,119.0,'Pip','Fast socks, do your thing!'],
  [120.2,123.1,'Juno','Together! No sock left behind!'],
  [125.4,128.9,'Mo','The lion has a timecard. It really is staff.'],
  [131.5,135.2,'dash','Three runners safe! Please accept the Golden Sock.'],
  [136.0,139.6,'Pip','At last. A sock I am not allowed to wash.']
].map(([from,to,who,text])=>({from,to,who,text}));

const shot=(k,id,o)=>asset('shot.'+id).run(k,o);
const cue=(s,id,at,o)=>asset('sound.'+id).cue(s,at,o);
const kid=(k,name,x,y,o={})=>A.kid(k,name,x,y,{talk:A.talking(k,lines,name),...o});
const team=(k,x,y,o={})=>A.team(k,names,x,y,o,n=>({talk:A.talking(k,lines,n)}));
const lion=(k,x,y,o={})=>A.lion(k,x,y,o);
const prop=(k,id,x,y,scale)=>place(k,'prop.'+id,x,y,{scale});
const savanna=(k,scroll=0)=>A.arena(k,pack,{scroll});
const headline=(k,label,x,y,size=48,fill='#fff')=>k.text(label,x,y,{size,font:'Anton',weight:400,fill,stroke:ink,width:size*.12});
const label=(k,text,x,y,w,fill=ink)=>{
  k.rr(x,y,w,34,9,fill,{stroke:'#fff',width:2});
  k.text(text,x+w/2,y+24,{size:20,weight:800,fill:fill===gold?ink:'#fff'});
};
function paw(k,x,y,scale,fill){
  k.layer({x,y,scale},()=>{
    k.ellipse(0,9,13,11,fill);
    for(const [dx,dy] of [[-15,-7],[-5,-14],[6,-14],[16,-7]])k.ellipse(dx,dy,5,7,fill);
  });
}
function pad(k,x,y,n,scale=1){
  const lit=k.t>=switches[n-1];
  k.layer({x,y,scale},()=>{
    k.ellipse(0,7,54,20,ink);
    k.ellipse(0,0,50,17,lit?green:gold,{stroke:ink,width:4});
    k.layer({sy:.55},()=>paw(k,0,-2,.85,ink));
  });
  k.ring(x,y,switches[n-1],{color:green,r:100,width:10});
}
function raceGraphics(k,section){
  A.hud(k,names,Object.fromEntries(names.map((n,i)=>[n,k.t>=arrivals[i]?'safe':'in'])));
  A.clock(k,start,finish,{seconds:finish-start,x:1172,y:94});
  if(k.on(start,finish)){
    const left=1-k.p(start,finish,'linear');
    k.arc(1172,94,70,0,360*left,{stroke:left<.25?pink:green,width:5});
  }
  if(section)label(k,section,32,101,238);
  k.rr(922,67,160,52,12,ink,{stroke:'#fff',width:2});
  switches.forEach((at,i)=>paw(k,952+50*i,92,.82,k.t>=at?green:'#696177'));
}
function dust(k,x,y){
  for(let i=0;i<14;i++){
    const p=(k.t*.94+k.rnd(i,3))%1;
    k.circle(x-220*p+k.rnd(i,5)*34,y-27*p-k.rnd(i,2)*14,4+12*p,'#ffe6a3',{alpha:.55*(1-p)});
  }
}
function badge(k,x,y,scale=1){
  k.layer({x,y,scale},()=>{
    k.line([[-45,-20],[0,23],[45,-20]],'#f6e8bd',7);
    k.rr(-47,10,94,36,7,'#fff2ce',{stroke:ink,width:3});
    k.text('STAFF',0,35,{size:24,weight:900,fill:ink});
  });
}
function coldOpen(k){
  shot(k,'handheld',{zoom:1.09,amp:1.4,scene(){
    savanna(k);
    prop(k,'jungle-plant',82,622,.82);
    team(k,381,575,{scale:1.06,gap:154,pose:'cower'});
    const x=k.tween(0,2.2,920,886);
    lion(k,x,595,{scale:1.58,flip:true,mouth:.35+.2*Math.sin(k.t*3)});
    badge(k,x-125,393,1.05);
  }});
}
function studioIntro(k){
  A.studio(k);
  A.logo(k,661,224,.37);
  A.host(k,261,636,1.17);
  team(k,827,583,{gap:155,scale:.84,pose:'cheer'});
  k.nameCard('DASH','HOST',13,21,{x:65,y:531});
}
function wheel(k){
  A.studio(k);
  A.host(k,294,650,1.12,{motion:k.t<25?'present':'surprised'});
  A.wheel(k,{x:783,y:325,r:222,from:21.6,land:28.6,pick:pack});
}
function reveal(k){
  savanna(k,k.t*23);
  k.rect(0,0,1280,720,k.lin(0,0,0,675,'#371c41b0','#5e2b1000'));
  const u=k.p(29,34,'out');
  A.pack(k,pack,590+182*u,553,{count:3,scale:1.18,depth:52,gap:216,run:1-u,mouth:.32});
  prop(k,'jungle-plant',1125,623,.75);
  A.packCard(k,pack,29,37,{y:168});
}
function briefing(k){
  savanna(k,113);
  prop(k,'expedition-tent',193,544,.71);
  A.host(k,291,624,1.05,{motion:'point'});
  team(k,793,558,{scale:.82,gap:146,pose:'stand'});
  [0,1,2].forEach(i=>pad(k,638+i*153,284,i+1,.82));
  headline(k,'THE PAW PAD COURSE',809,228,42);
  headline(k,String(Math.max(1,Math.ceil(start-k.t))),1190,199,67,gold);
}
function launch(k){
  const chase=()=>{
    savanna(k,(k.t-start)*190);
    dust(k,487,570);
    A.pack(k,pack,k.tween(45,53,8,276),562,{count:3,scale:.82,depth:43,gap:151,run:1});
    team(k,k.tween(45,53,623,822),576,{scale:.84,pose:'run',gap:130});
    prop(k,'traffic-cone',1130-(k.t-start)*140,604,.58);
  };
  shot(k,'stomp-quake',{scene:chase,hits:[45,47,49],amp:13,floor:622});
  raceGraphics(k,'STARTING STRAIGHT');
}
function water(k){
  savanna(k,404);
  k.ellipse(636,540,590,122,'#556b54',{stroke:'#71532d',width:10});
  k.ellipse(636,529,568,106,'#76b8ad');
  for(let i=0;i<19;i++){
    const x=176+i*51,y=477+k.rnd(i,2)*110;
    k.line([[x+Math.sin(k.t*3+i)*10,y],[x+30,y]],'#e2f7c58a',3);
  }
  for(let i=0;i<5;i++)k.ellipse(222+i*147,552-i*12,69,24,i%2?'#a78252':'#bf9b65',{stroke:'#735734',width:5});
  pad(k,963,491,1);
  lion(k,102,493,{scale:.68,mouth:.36});
  names.forEach((n,i)=>{
    const x=k.keys([[53,136-i*54],[56.4,495-i*83],[60+i*.56,963],[62.9,1198-i*74]],'linear');
    kid(k,n,x,557-(x-220)*.084,{scale:.74,pose:x<930?'jump':'run',phase:i*.65});
  });
  raceGraphics(k,'THE PUDDLE');
}
function camp(k){
  shot(k,'handheld',{zoom:1.05,scene(){
    savanna(k,670);
    lion(k,219,519,{scale:.7,run:.3});
    prop(k,'expedition-tent',617,567,1.68);
    k.rr(572,374,90,70,10,gold,{stroke:ink,width:4});
    paw(k,617,406,1.15,ink);
    k.poly([[641,395],[653,406],[641,417]],ink);
    team(k,885,568,{gap:112,scale:.72,pose:k.t<65?'cower':'point'});
    prop(k,'jungle-plant',1156,562,.75);
  }});
  raceGraphics(k,'BASE CAMP');
}
function maze(k){
  const u=k.p(70,78,'linear');
  savanna(k,740+u*300);
  for(let i=0;i<4;i++)prop(k,'jungle-plant',200+i*241-u*180,479,.78);
  lion(k,265+u*95,528,{scale:.8,lioness:true,run:.88,phase:.6});
  const px=918;
  pad(k,px,566,2);
  if(k.t<77)prop(k,'jungle-plant',px,567,.73*(1-k.p(75.6,77,'in')));
  names.forEach((n,i)=>kid(k,n,522+u*451-i*86,570-i*9,{scale:.69,pose:'run',phase:i*.4}));
  prop(k,'jungle-plant',83,699,1.08);
  prop(k,'jungle-plant',1197,707,1.05);
  raceGraphics(k,'THE SHRUB MAZE');
}
function flank(k){
  if(k.t<81.5){
    const u=k.p(78,81.5,'inOut');
    savanna(k,1020);
    lion(k,172+u*87,572,{scale:1,run:.7});
    lion(k,1115-u*70,554,{scale:1,flip:true,lioness:true,run:.65,mouth:.45});
    team(k,652,573,{scale:.79,gap:93,pose:'cower'});
  }else{
    const pts=[[[0,0],[442,0],[401,720],[0,720]],[[442,0],[855,0],[894,720],[401,720]],[[855,0],[1280,0],[1280,720],[894,720]]];
    k.split(pts.map((p,i)=>({pts:p,draw(){
      savanna(k,1000+i*170);
      k.rect(0,0,1280,720,['#741d3035','#2f2d502c','#81501435'][i]);
      if(i===1)kid(k,k.t<84?'Pip':'Juno',646,713,{scale:1.62,pose:k.t<84?'cower':'point',flip:k.t>=84});
      else lion(k,i===0?115:1156,671,{scale:1.7,flip:i===2,lioness:i===2,mouth:.42+.32*Math.sin(k.t*2.5+i)});
    }})),{color:ink,gap:8});
  }
  raceGraphics(k,'PRIDE PINCER');
}
function route(k){
  k.bg('#26354b');
  k.grid({gap:48,color:'#99c5d226'});
  const path=[[907,439],[718,439],[568,439],[568,257],[438,257],[321,257],[321,430]];
  k.line(path,'#111c2d',32);
  k.line(path,gold,7,{dash:[16,14]});
  k.poly([[300,410],[342,410],[321,445]],gold);
  for(const [x,y] of [[379,487],[445,498],[843,311],[930,333]])prop(k,'jungle-plant',x,y,.4);
  prop(k,'expedition-tent',572,421,.51);
  label(k,'SERVICE TUNNEL',209,468,224);
  const u=k.p(89,96,'linear')*(path.length-1),i=Math.min(path.length-2,Math.floor(u));
  const x=k.mix(path[i][0],path[i+1][0],u-i),y=k.mix(path[i][1],path[i+1][1],u-i);
  names.forEach((n,j)=>k.circle(x+25*j,y,11,A.KIDS[n].shirt,{stroke:ink,width:3}));
  paw(k,813,523,1.1,pink);paw(k,1010,388,1.1,pink);
  headline(k,'CAM TWO  /  COURSE MAP',643,200,40);
  raceGraphics(k,'THE WAY BACK');
}
function tunnel(k){
  k.bg(k.lin(0,0,0,720,'#523f42','#252034'));
  const u=k.p(96,105,'linear');
  k.ellipse(1165,434,149,139,'#f3bd68',{stroke:ink,width:14});
  for(let i=0;i<6;i++){
    const x=(i*238-420*u+1300)%1428-100;
    k.line([[x,612],[x-54,405],[x+65,305],[x+156,408],[x+119,612]],'#1f1b2d',25);
  }
  k.poly([[0,592],[389,560],[1280,534],[1280,720],[0,720]],'#6f5445');
  for(let i=0;i<18;i++)k.ellipse(k.rnd(i)*1280,534+k.rnd(i,1)*180,11,4,'#a57a5b');
  team(k,390+u*427,582,{gap:123,scale:.72,pose:'sneak'});
  shot(k,'lint-motes',{start:96,count:34,color:'#ffcc82',drift:16});
  raceGraphics(k,'SERVICE TUNNEL');
}
function decoy(k){
  savanna(k,1350);
  k.rr(835,273,293,265,10,'#966743',{stroke:ink,width:6});
  k.rr(864,333,235,153,9,'#503c3c',{stroke:ink,width:5});
  for(let i=0;i<7;i++)k.poly([[829+i*44,297],[873+i*44,297],[861+i*44,338],[819+i*44,338]],i%2?'#f8e5b8':pink,{stroke:ink,width:2});
  headline(k,'GIFT SHOP',980,258,55,gold);
  prop(k,'wooden-crate',1046,512,.55);
  prop(k,'wooden-crate',1101,531,.47);
  pad(k,815,559,3);
  const x=k.keys([[105,398],[109.2,670],[112,812],[113,864]]);
  kid(k,'Juno',x,559,{scale:.87,pose:k.t<110?'run':'point'});
  kid(k,'Pip',x-126,580,{scale:.74,pose:'run',phase:.4});
  kid(k,'Mo',x-232,576,{scale:.81,pose:k.t<108.7?'run':'point',phase:.8});
  raceGraphics(k,'THE DECOY GATE');
}
function sprint(k){
  const gateX=991;
  savanna(k,k.tween(113,119,1460,2050,'linear'));
  k.poly([[0,656],[gateX-111,500],[gateX+111,500],[1280,578],[1280,720],[0,720]],'#ead08e70');
  const open=k.p(113,115.5)*(1-k.p(124.65,125.35));
  A.exitGate(k,gateX,538,{open,scale:1.05});
  A.pack(k,pack,k.tween(113,124.5,-8,596,'linear'),582,{count:3,scale:.88,depth:34,gap:196,run:1,mouth:.47});
  names.forEach((n,i)=>{
    const at=arrivals[i],u=k.p(113,at,'linear');
    if(k.t>=at)return;
    dust(k,398-i*90+u*390,584-i*8);
    kid(k,n,gateX-(at-k.t)*64,k.mix(581+i*19,529+i*7,u),{scale:k.mix(.91,.51,u),pose:'run',phase:i*.39});
  });
  if(k.t<121)shot(k,'speed-lines',{start:115,end:121,mode:'side',count:22,color:'#fff5d5'});
  arrivals.forEach((at,i)=>k.ring(gateX,435+i*19,at,{color:green,r:95,width:10}));
  raceGraphics(k,'FINAL SPRINT');
}
function safe(k){
  savanna(k,2050);
  A.exitGate(k,584,544,{open:0});
  team(k,924,552,{gap:122,scale:.78,pose:'cheer'});
  lion(k,265,558,{scale:.8});
  badge(k,338,459,.63);
  k.rr(290,529,97,43,7,'#f9e8bb',{stroke:ink,width:4});
  k.text('OFF DUTY',338,556,{size:18,weight:900,fill:ink,small:true});
  raceGraphics(k);
  A.stamp(k,'ALL SAFE!',125,{x:887,y:218,size:87,dur:2.1});
}
function sock(k,x,y,scale=1){
  k.layer({x,y,scale},()=>{
    k.rr(-73,4,146,29,6,ink,{stroke:'#fff',width:3});
    k.poly([[-33,-101],[19,-101],[19,-51],[42,-39],[45,-18],[31,3],[-1,5],[-33,-21]],gold,{stroke:ink,width:6});
    k.line([[-31,-86],[17,-86]],'#fff0a2',7);
    k.line([[-24,-72],[17,-72]],'#c88926',5);
    k.star(35,-112,16,'#fff6bc',{points:4,inner:.2});
  });
}
function podium(k){
  A.studio(k);
  shot(k,'confetti-rain',{start:131,count:70,colors:[gold,green,'#fabcdb','#b6caff']});
  A.host(k,206,609,.82,{motion:'celebrate'});
  A.podium(k,names,{x:673,y:571,talk:names.find(n=>A.talking(k,lines,n))});
  sock(k,1046,521,k.tween(132,136,.81,1.26,'back'));
  label(k,'GOLDEN SOCK',934,548,224,gold);
  headline(k,'THREE RUNNERS SAFE',656,154,49);
}

const cuts=[
  [6,coldOpen],[13,k=>A.titleCard(k,6,13,{number:2,title:'Savanna Lions'})],
  [21,studioIntro],[29,wheel],[37,reveal],[45,briefing],[53,launch],[62.9,water],
  [70,camp],[78,maze],[87,flank],[96,route],[105,tunnel],[113,decoy],
  [125,sprint],[131,safe],[141,podium],
  [150,k=>A.endCard(k,141,{prize:'THE GOLDEN SOCK',next:'NEXT TIME: SOMETHING IN THE WATER'})]
];

export default defineFilm({
  id:'outrun-the-pack-lions',
  title:'OUTRUN THE PACK • Episode 2: Savanna Lions',
  tagline:'Three paw pads, two fast socks, one very organized pride.',
  seconds:150,
  cast:A.hostCast,
  lines,
  draw(k){
    k.captionStyle={y:665,size:30,bg:'#171527ed'};
    cuts.find(([end])=>k.t<end)?.[1](k);
    for(const t of [6,37,87,131,141])k.wipe(t,{dur:.44,type:'bars',colors:[ink,pink,gold]});
    label(k,'FICTION · SYNTHETIC',26,42,245);
  },
  sound(s){
    A.music(s,'villain',0,6.3,{gain:.42});
    A.theme(s,5.65,13.22);
    A.music(s,'thinking',12.65,29.1);
    A.music(s,'villain',28.45,37.25);
    A.music(s,'thinking',36.8,45.2);
    A.music(s,'chase',44.65,63.2);
    A.music(s,'bonus',62.6,78.25,{gain:.37});
    A.music(s,'villain',77.75,87.25);
    A.music(s,'thinking',86.75,104.95);
    A.music(s,'bonus',104.65,113.3);
    A.music(s,'chase',112.7,125.1,{gain:.52});
    A.music(s,'winner',124.75,131.3);
    A.theme(s,130.75,150,{gain:.43});
    for(const at of [1.3,30.35,46.5,64.4,79.1,82.2,118])A.call(s,pack,at,{gain:.33});
    A.wheelSound(s,21.6,28.6);
    cue(s,'drum-roll-reveal',28.3,{gain:.68});
    cue(s,'giant-stomps',45,{count:3,every:2,gain:.57});
    A.countdown(s,start,4);
    A.countdown(s,finish,5);
    for(const [from,to] of [[45,52.8],[70,77.9],[113,124.6]])A.footsteps(s,from,to,{gain:.16});
    A.footsteps(s,97,103.8,{gain:.1,recipe:'footstep_wood'});
    for(const t of [54.1,55.7,57.6])s.q('water_splash',t,{gain:.24,rate:1.45});
    for(const t of switches)s.q('gameshow_correct',t,{gain:.43});
    for(const t of [6,37,87,131,141])s.q('whoosh_fast',t-.12,{gain:.35});
    s.q('door_open_creak',113.1,{gain:.29});
    s.q('door_slam',125.1,{gain:.32});
    for(const [i,t] of arrivals.entries())s.q('commercial_pop',t,{gain:.43,rate:1+i*.14});
    A.escaped(s,125.23);
    cue(s,'paparazzi',132.2,{gain:.67});
    cue(s,'wish-granted',136.15,{gain:.6});
    s.q('music_fanfare_short',147.45,{gain:.45,to:150});
  }
});
