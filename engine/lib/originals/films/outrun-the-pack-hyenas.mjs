import {defineFilm} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import * as A from './outrun-the-pack-art.mjs';

const KIDS=['Juno','Bea','Ozzy'];
const INK='#1b2229', YELLOW='#ffd23f', MINT='#3ddc97';
const PACK='hyenas', SPIN=22, LAND=30, START=48, STOP=111;
const SAFE={Juno:107,Bea:108.2,Ozzy:109.5};
const STOMPS=[37,38.15,39.3];
const lines=[
  [0.4,3.2,'Ozzy','Is that the laugh track?'],
  [4.1,7.5,'Juno','Then why is it gaining on us?'],
  [14.2,17.4,'dash','Welcome to the Outrun finale!'],
  [18.1,21.4,'Bea','Can the wheel land on nap time?'],
  [23,26.2,'dash','One spin. One pack. One way out.'],
  [30.5,34.1,'dash','A cackle of spotted hyenas!'],
  [35.5,38.5,'dash','All foam. The laughs are built in.'],
  [40.5,43.7,'Ozzy','Even their spots look smug.'],
  [44.4,47.5,'dash','Three runners. One green gate.'],
  [49.5,52.5,'Juno','Stick together!'],
  [54.2,57.6,'Bea','The map says this hedge is a shortcut.'],
  [60.2,63.4,'Ozzy','It says SHORT HEDGE.'],
  [65.1,68.8,'Bea','Hang on. They only laugh at the drum hit.'],
  [70.3,73.5,'Juno','That tent says SOUND BOOTH.'],
  [75.5,78.7,'Ozzy','Of course. A goose with a desk job.'],
  [80.5,83.7,'Bea','See the button marked REPLAY?'],
  [85.2,88.5,'Juno','Play their entrance again.'],
  [91.2,94.6,'Ozzy','Look! They went back to their marks.'],
  [96,99.5,'Juno','That gives us a clear lane!'],
  [101,104.3,'dash','Make it count, runners!'],
  [106,109.2,'Bea','Go, go, go!'],
  [112.2,115.3,'Ozzy','Can we replay the winning part?'],
  [117.8,121.4,'dash','The photo booth has you covered.'],
  [122.8,126.3,'Juno','That is definitely my running face.'],
  [128.2,131.5,'dash','You win the Golden Giggle!'],
  [133.2,136.6,'Bea','Why does a trophy have a button?'],
  [138.2,141.8,'Ozzy','I am not taking that on the bus.'],
  [146.1,149.4,'dash','Thanks for running with us!']
].map(([from,to,who,text])=>({from,to,who,text}));

const shot=(k,name,options)=>asset(`shot.${name}`).run(k,options);
const cue=(s,name,at,options)=>asset(`sound.${name}`).cue(s,at,options);
const spoken=(k,name)=>A.talking(k,lines,name);
const runner=(k,name,x,y,o)=>A.kid(k,name,x,y,{talk:spoken(k,name),...o});
const team=(k,x,y,o)=>A.team(k,KIDS,x,y,o,name=>({talk:spoken(k,name)}));
const herd=(k,x,y,o)=>A.pack(k,PACK,x,y,o);
const course=(k,scroll=0)=>A.arena(k,'lions',{scroll});
const status=k=>Object.fromEntries(KIDS.map(name=>[name,k.t>=SAFE[name]?'safe':'in']));
const board=k=>{
  A.hud(k,KIDS,status(k),{x:591,y:91});
  A.clock(k,START,STOP,{seconds:63,x:1155,y:109});
};

function label(k,text,x,y,{w=236,color=YELLOW}={}){
  k.rr(x-w/2,y-36,w,52,11,INK,{stroke:color,width:3});
  k.text(text,x,y,{size:26,weight:800,fill:color,max:w-24});
}

function runnersCam(k,{from,pace=145,leader=405,group=826}){
  const travel=(k.t-from)*pace;
  course(k,travel);
  herd(k,leader+28*Math.sin(k.t*1.3),586,{count:4,gap:142,scale:.79,run:1});
  KIDS.forEach((name,i)=>runner(k,name,group-i*116+15*Math.sin(k.t*2+i),565+i*13,{
    scale:.84-i*.04,pose:'run',phase:i*.43
  }));
  for(let i=0;i<24;i++){
    const u=((k.t*(1.2+k.rnd(i,1)) + k.rnd(i,2))%1);
    k.ellipse(group-130-k.rnd(i,3)*160-u*190,575+k.rnd(i,4)*48,5+u*12,2+u*6,'#ffe1a5',{alpha:.42*(1-u)});
  }
}

function coldOpen(k){
  if(k.t<4)shot(k,'handheld',{amp:.8,scene:()=>runnersCam(k,{from:0,leader:384,group:924})});
  else{
    course(k,560+k.t*80);
    herd(k,340+k.p(4,8.5,'linear')*94,558,{count:3,gap:120,scale:.68,run:1});
    runner(k,'Juno',813,662,{scale:1.52,pose:'run',face:'surprised'});
    runner(k,'Ozzy',1053,600,{scale:1.16,pose:'run',face:'scared',phase:.27});
  }
  label(k,'COMING UP',162,89,{w:208});
}

function studioIntro(k){
  A.studio(k);
  if(k.t<18){
    A.logo(k,813,290,.43);
    A.host(k,322,640,1.31,{motion:'big-wave'});
  }else{
    A.host(k,1023,631,1.03,{motion:'present',flip:true});
    team(k,464,578,{scale:1.03,gap:178,pose:'stand'});
  }
}

function wheel(k){
  A.studio(k);
  A.host(k,1003,631,.94,{motion:k.t<LAND?'point-left':'surprised',flip:true});
  A.wheel(k,{x:352,y:330,r:196,from:SPIN,land:LAND,pick:PACK});
  A.packCard(k,PACK,LAND+.2,35,{x:892,y:148});
}

function entrance(k){
  const wide=()=>{
    course(k);
    place(k,'prop.hedge',638,510,{scale:1.26});
    herd(k,k.tween(37,40,420,907,'out'),584,{count:4,gap:182,scale:.96,run:k.t<40?.7:0});
  };
  if(k.t<40)shot(k,'stomp-quake',{scene:wide,hits:STOMPS,amp:16,floor:600});
  else{
    course(k,215);
    A.animal(k,PACK,567,668,{scale:2.02,mouth:.15+.3*Math.max(0,Math.sin(k.t*10))});
    A.animal(k,PACK,235,516,{scale:.68,run:0,mouth:.4,phase:.5});
    label(k,'FOAM PACK',1028,181,{w:224});
  }
}

function startLine(k){
  course(k);
  k.line([[699,508],[596,598]],'#edf8ff',8);
  A.host(k,295,600,.91,{motion:'point'});
  team(k,790,571,{gap:134,scale:.86,pose:'point',face:'determined'});
  label(k,'START',680,293,{w:160});
}

function hedge(k){
  course(k,270);
  k.layer({x:858,y:559,sx:.45,sy:.55},()=>place(k,'prop.hedge',0,0));
  if(k.t<60){
    team(k,k.tween(54,58,376,558,'out'),583,{gap:130,scale:.83,pose:k.t<57?'run':'point',face:'determined'});
  }else{
    runner(k,'Ozzy',450,593,{scale:1.16,pose:'point',face:'surprised'});
    runner(k,'Bea',1028,586,{scale:.89,pose:'stand',face:'surprised'});
  }
  label(k,'SHORT HEDGE',856,418,{w:222});
  board(k);
}

function boothOutside(k){
  course(k,420);
  if(k.t<70){
    herd(k,505,558,{count:3,gap:190,scale:1.03,mouth:Math.max(0,Math.sin((k.t-66)*10))*.85});
    runner(k,'Bea',1005,575,{scale:.94,pose:'point',flip:true,face:'surprised'});
    k.ring(538,413,66,{color:YELLOW,r:155,width:9});
    k.ring(538,413,67.2,{color:YELLOW,r:155,width:9});
  }else{
    place(k,'prop.expedition-tent',978,556,{scale:1.55});
    label(k,'SOUND BOOTH',885,474,{w:166});
    team(k,k.tween(70,74,401,598,'out'),579,{scale:.88,gap:124,pose:k.t<72.8?'run':'point'});
  }
  board(k);
}

function console(k,x,y,{press=0,scale=1}={}){
  k.layer({x,y,scale},()=>{
    k.rr(-205,-135,410,158,19,'#324667',{stroke:INK,width:7});
    for(let i=0;i<7;i++){
      const meter=14+32*Math.abs(Math.sin(k.t*7+i*1.7));
      k.rr(-174+i*21,-43-meter,15,meter,3,i<5?MINT:YELLOW);
    }
    k.ellipse(96,-59,69,34,INK);
    k.ellipse(96,-68+press*9,59,27,press?YELLOW:'#ff5d79',{stroke:INK,width:4});
    k.text('REPLAY',96,-61+press*9,{size:22,weight:800,fill:INK});
  });
}

function boothInside(k){
  k.bg(k.lin(0,0,0,720,'#20314d','#49315e'));
  for(let i=0;i<8;i++)k.rr(68+i*149,162,120,399,24,'#17263a',{stroke:'#52779e',width:3});
  if(k.t<80){
    A.goose(k,777,493,{scale:1.17,mouth:k.on(76.3,76.7)?1:0});
    runner(k,'Ozzy',395,581,{scale:1.12,pose:'point',face:'surprised'});
    console(k,739,551);
  }else if(k.t<85){
    runner(k,'Bea',402,606,{scale:1.3,pose:'point',face:'determined'});
    console(k,802,507,{scale:1.43});
  }else{
    runner(k,'Juno',330,598,{scale:1.25,pose:'point'});
    A.goose(k,789,475,{scale:1.17,mouth:k.on(87.8,88.3)?1:0});
    const press=k.inOut(87.8,90,.2);
    console(k,746,538,{scale:1.18,press});
    if(press>0)k.ring(859,447,87.8,{color:YELLOW,r:115,width:8});
  }
  board(k);
}

function replay(k){
  const u=k.p(90,95,'inOut');
  k.atTime(55-13*u,()=>{
    course(k,410-290*u);
    herd(k,942-492*u,570,{count:4,gap:137,scale:.86,run:k.t>42.5?.75:0});
  });
  k.rect(0,0,1280,720,'#7d63c8',{alpha:.24});
  k.scanlines(.12);
  label(k,'PACK REWIND',641,224,{w:267,color:'#ead1ff'});
  k.layer({x:640,y:289,alpha:.6+.4*Math.abs(Math.sin(k.t*4))},()=>{
    for(const dx of [-24,26])k.poly([[dx-23,0],[dx+17,-22],[dx+17,22]],'#ead1ff');
  });
  board(k);
}

function dashToExit(k){
  if(k.t<100){
    course(k,(k.t-95)*164);
    A.exitGate(k,1090,544,{open:.46,scale:.83});
    team(k,k.tween(95,100,359,742,'linear'),568,{gap:106,scale:.85,pose:'run'});
  }else if(k.t<105){
    course(k,580);
    A.exitGate(k,906,598,{open:.65,scale:1.11});
    A.host(k,353,660,1.29,{motion:'point'});
  }else{
    course(k,580);
    A.exitGate(k,972,580,{open:k.tween(105,109,.68,1),scale:.85});
    k.line([[976,519],[964,581]],'#fff7c4',6);
    KIDS.forEach((name,i)=>{
      const passed=k.t>=SAFE[name];
      const x=passed?k.tween(SAFE[name],SAFE[name]+.73,977,1050+i*81,'out')
        :k.tween(105,SAFE[name],615-i*130,977,'linear');
      runner(k,name,x,550+i*15,{scale:.81,pose:passed?'cheer':'run',phase:i*.42});
      if(passed)k.ring(964,535,SAFE[name],{color:MINT,r:103,width:7});
    });
  }
  board(k);
}

function victory(k){
  if(k.t<117){
    course(k,580);
    A.exitGate(k,242,580,{open:1,scale:.78});
    team(k,742,552,{gap:159,scale:1.03,pose:'cheer'});
    k.layer({x:742,y:207,scale:k.tween(111.3,111.55,.45,1,'linear')},()=>{
      A.stamp(k,'ALL SAFE!',111.3,{x:0,y:0,dur:2.6,size:69});
    });
    board(k);
  }else{
    A.studio(k);
    shot(k,'confetti-rain',{start:117,count:62});
    A.podium(k,KIDS,{x:k.t<122?667:503,y:566,talk:KIDS.find(name=>spoken(k,name))});
    if(k.t<122)label(k,'FINISH PHOTO',665,156,{w:250});
    else{
      k.rr(848,130,336,242,12,'#fff3d0',{stroke:INK,width:5});
      k.layer({clip:[866,147,300,165,4]},()=>{
        k.rect(866,147,300,165,'#b57362');
        k.atTime(106.4,()=>runner(k,'Juno',1016,416,{scale:1.03,pose:'run',face:'determined'}));
      });
      k.text('FRAME 01',1016,351,{size:25,weight:800,fill:INK});
    }
  }
}

function trophy(k,x,y,scale){
  k.layer({x,y,scale},()=>{
    for(const side of [-1,1])k.circle(side*59,-128,35,null,{stroke:YELLOW,width:14});
    k.rr(-16,-119,32,95,9,'#eaa23b',{stroke:INK,width:5});
    k.rr(-69,-50,138,47,10,INK,{stroke:YELLOW,width:5});
    k.rr(-68,-186,136,115,31,YELLOW,{stroke:INK,width:6});
    for(const side of [-1,1])k.ellipse(side*24,-143,7,13,INK);
    k.ellipse(0,-114,17,11,'#983b35',{stroke:INK,width:4});
    const press=k.on(137.2,137.6);
    k.ellipse(0,-27+(press?3:0),23,11,press?MINT:'#ff5d79',{stroke:'#fff2d1',width:3});
  });
}

function prize(k){
  A.studio(k);
  k.ellipse(709,575,257,28,'#11172590');
  k.rr(590,472,238,104,24,'#311961',{stroke:'#fff3d0',width:5});
  if(k.t<133){
    A.host(k,356,646,1.16,{motion:'present'});
    trophy(k,709,476,1.33);
    label(k,'THE GOLDEN GIGGLE',709,171,{w:314});
  }else{
    const reach=k.t<137.2?k.tween(135.7,137.2,366,614,'inOut'):k.tween(137.55,138.3,614,443,'out');
    runner(k,'Bea',reach,587,{scale:1.03,pose:'point',face:'surprised'});
    runner(k,'Ozzy',1030,591,{scale:1.03,pose:k.t<137.2?'point':'cower',flip:true});
    k.layer({x:709,y:476,rot:k.on(137.2,140.4)?4*Math.sin((k.t-137.2)*22)*k.inOut(137.2,140.4,.2):0},()=>trophy(k,0,0,1.22));
    k.ring(709,429,137.2,{color:MINT,r:135,width:9});
  }
}

export default defineFilm({
  id:'outrun-the-pack-hyenas',
  title:'OUTRUN THE PACK: Spotted Hyenas',
  tagline:'Three runners, one cackle, and a very suspicious replay button.',
  seconds:150,
  cast:A.hostCast,
  lines,
  draw(k){
    if(k.t<9) coldOpen(k);
    else if(k.t<14) A.titleCard(k,9,14,{number:4,title:'Spotted Hyenas'});
    else if(k.t<SPIN) studioIntro(k);
    else if(k.t<35) wheel(k);
    else if(k.t<44) entrance(k);
    else if(k.t<START) startLine(k);
    else if(k.t<54){
      runnersCam(k,{from:START,leader:480,group:956});
      board(k);
    }else if(k.t<65) hedge(k);
    else if(k.t<75) boothOutside(k);
    else if(k.t<90) boothInside(k);
    else if(k.t<95) replay(k);
    else if(k.t<STOP) dashToExit(k);
    else if(k.t<128) victory(k);
    else if(k.t<142) prize(k);
    else A.endCard(k,142,{prize:'THE GOLDEN GIGGLE',next:'SEASON FINALE'});
    k.captionStyle={y:666,size:31,accent:YELLOW,bg:'#131827ef'};
    k.rr(1000,13,251,29,8,'#141825e8');
    k.text('FICTION · SYNTHETIC',1125,34,{size:19,weight:800,fill:'#fff3d0'});
  },
  sound(s){
    A.music(s,'chase',0,9.2,{gain:.43});
    A.theme(s,8.9,22.2,{gain:.48});
    A.music(s,'thinking',21.9,35.2,{gain:.53});
    A.music(s,'villain',34.9,48.1,{gain:.53});
    A.music(s,'chase',47.9,65.2,{gain:.48});
    A.music(s,'thinking',64.9,75.2,{gain:.5});
    A.music(s,'bonus',74.9,90.2,{gain:.49});
    A.music(s,'villain',89.9,95.2,{gain:.54});
    A.music(s,'chase',94.9,111.25,{gain:.5});
    A.music(s,'winner',110.9,137.4,{gain:.47});
    A.music(s,'bonus',137,142.2,{gain:.39});
    A.theme(s,141.9,149.6,{gain:.49});
    s.bed('wind_breeze',0,150,.11);
    A.call(s,PACK,.2);
    A.call(s,PACK,5.3,{gain:.32});
    A.footsteps(s,0,8.8,{gain:.17});
    s.q('gameshow_reveal',9,{gain:.44});
    A.wheelSound(s,SPIN,LAND);
    cue(s,'drum-roll-reveal',33.6,{gain:.84});
    cue(s,'giant-stomps',STOMPS[0],{count:STOMPS.length,every:1.15,gain:.66});
    A.call(s,PACK,40,{gain:.52});
    s.q('gameshow_correct',START,{gain:.52});
    A.footsteps(s,START,57.3,{gain:.2});
    s.q('commercial_pop',60,{gain:.39});
    for(const t of [66,67.2]){
      s.q('impact_thud',t,{gain:.42,rate:1.45});
      A.call(s,PACK,t+.1,{gain:.44});
    }
    A.footsteps(s,70,73,{gain:.15});
    A.call(s,'geese',76.3,{gain:.42});
    s.q('commercial_pop',87.8,{gain:.45});
    A.call(s,'geese',87.95,{gain:.32});
    cue(s,'tape-fast-forward',90,{gain:.75});
    A.call(s,PACK,92.3,{gain:.48});
    A.footsteps(s,95,100,{gain:.18});
    A.footsteps(s,105,109.55,{gain:.19});
    A.countdown(s,STOP);
    for(const t of Object.values(SAFE))s.q('gameshow_correct',t,{gain:.33});
    A.escaped(s,111.3);
    cue(s,'paparazzi',117.7,{count:5,gain:.77});
    cue(s,'paparazzi',122,{count:1,gain:.84});
    cue(s,'wish-granted',128,{gain:.75});
    s.q('commercial_pop',137.2,{gain:.43});
    A.call(s,PACK,137.3,{gain:.63});
    A.call(s,PACK,138.3,{gain:.47});
    s.q('gameshow_reveal',142.6,{gain:.4});
    s.q('music_fanfare_short',148.6,{gain:.42});
  }
});
