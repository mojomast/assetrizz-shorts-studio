import {defineFilm} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import * as A from './outrun-the-pack-art.mjs';

const kids=['Pip','Juno','Mo'];
const ink='#16243a',lime='#b9ff83',gold='#ffd23f';
const wheelFrom=26,wheelLand=34,reveal=36,start=60,finish=115;
const safeAt={Pip:108.5,Juno:110,Mo:113.8};
const lines=[
  {from:.15,to:2.5,who:'Mo',text:'Why is the puddle looking at me?'},
  {from:2.6,to:5,who:'dash',text:'That is not a puddle.'},
  {from:10.5,to:14.2,who:'dash',text:'Welcome to Outrun the Pack! Meet our three runners.'},
  {from:15,to:18.3,who:'Pip',text:'I wore my fast shoes and my faster socks.'},
  {from:18.5,to:21.5,who:'Juno',text:'I brought a teammate. His name is Mo.'},
  {from:22,to:25.7,who:'Mo',text:'I brought a teammate too. His name is Captain Quack.'},
  {from:26.3,to:29.6,who:'dash',text:'Wheel of Fate, pick their next pack!'},
  {from:30.2,to:33.1,who:'Pip',text:'Please land on extremely sleepy geese.'},
  {from:36.6,to:40.5,who:'dash',text:'Saltwater crocodiles! Five paws of danger.'},
  {from:41.1,to:45.2,who:'dash',text:'Our cartoon crocs have one weakness: terrible TV.'},
  {from:46.3,to:50.4,who:'dash',text:'Reach the Safe Zone before the clock hits zero.'},
  {from:51,to:54.8,who:'Juno',text:'Three wristbands. All three have to clear the gate.'},
  {from:55.4,to:59.4,who:'Mo',text:'Captain Quack, do NOT squeak.'},
  {from:60.8,to:64.1,who:'Pip',text:'My socks would like to go faster!'},
  {from:65,to:69.1,who:'Juno',text:'The gate is lit. Everybody this way.'},
  {from:70.6,to:74.4,who:'Mo',text:'Uh, one of them is on our side of the set.'},
  {from:75.2,to:79.4,who:'Pip',text:'Captain Quack has chosen to squeak.'},
  {from:80.6,to:84.8,who:'Juno',text:'Look! They all stopped for the squeak.'},
  {from:85.5,to:89.9,who:'Mo',text:'Then let us give them really terrible television.'},
  {from:90.8,to:94.7,who:'Mo',text:'Live from the middle of nowhere: The Quack Show.'},
  {from:95.6,to:99.4,who:'Mo',text:'And now: our guest, Captain Quack.'},
  {from:100.8,to:104.6,who:'Juno',text:'They are watching the monitor. Gate, now!'},
  {from:105.2,to:108.3,who:'Pip',text:'I can see the finish line. Come on, Mo!'},
  {from:110,to:113.4,who:'Juno',text:'Mo! You can end the broadcast over here!'},
  {from:116,to:120.2,who:'dash',text:'All three safe! The ratings? Also through the roof.'},
  {from:122.6,to:126.4,who:'dash',text:'Your prize: the Golden Swim Ring!'},
  {from:127,to:130.8,who:'Pip',text:'I would like to win a very dry towel.'},
  {from:132,to:135.7,who:'Juno',text:'Wait. Who booked three guests for tomorrow?'},
  {from:136.4,to:140.5,who:'Mo',text:'Sorry. Captain Quack signed a three-show deal.'}
];

const shot=(k,id,o)=>asset('shot.'+id).run(k,o);
const cue=(s,id,at,gain=1)=>asset('sound.'+id).cue(s,at,{gain});
const talk=(k,name)=>A.talking(k,lines,name);
const kid=(k,name,x,y,o)=>A.kid(k,name,x,y,{talk:talk(k,name),...o});

function chip(k,text,x,y,{fill=ink,color='#fff',size=24}={}){
  const w=k.measure(text,{size,weight:800})+32;
  k.rr(x-w/2,y-size,w,size+13,8,fill);
  k.text(text,x,y+2,{size,weight:800,fill:color});
}

function duck(k,x,y,scale,{squeak=false}={}){
  const bill=squeak?6*Math.sin(k.t*29):0;
  k.layer({x,y,scale,rot:Math.sin(k.t*3)*4},()=>{
    k.ellipse(-8,8,42,22,gold,{stroke:ink,width:4});
    k.ellipse(-17,9,19,9,'#ffba38',{stroke:ink,width:2});
    k.circle(18,-19,21,gold,{stroke:ink,width:4});
    k.ellipse(39,-11+bill,15,7,'#ff7940',{stroke:ink,width:3});
    k.circle(24,-24,3,ink);
    k.rr(10,-46,20,13,3,ink);k.rr(4,-36,32,5,2,ink);
  });
}

function cold(k){
  shot(k,'handheld',{x:527,y:373,zoom:1.28,amp:.65,scene:()=>{
    A.arena(k,'crocs');k.rect(0,0,1280,720,'#090b2c50');
    A.croc(k,770-k.t*22,551,{scale:1.14,flip:true,swim:true,mouth:k.p(1.9,2.6)*.55});
    kid(k,'Mo',259,610,{scale:.85,pose:'cower'});
    place(k,'prop.jungle-plant',85,637,{scale:.8});
  }});
  chip(k,'ARENA CAM',144,95,{fill:lime,color:ink});
}

function introductions(k){
  const scene=()=>{A.studio(k);A.host(k,330,610,1.05);
    A.team(k,kids,837,610,{scale:.82,gap:182},(name,i)=>({
      talk:talk(k,name),pose:k.t<14.8?'cheer':talk(k,name)?'point':'stand',phase:i*.29
    }));
    duck(k,1089,491,.65);
  };
  if(k.t<13)shot(k,'velvet-curtain',{start:10,dur:1.25,scene});
  else scene();
  if(k.t>=14.8)kids.forEach((name,i)=>chip(k,name.toUpperCase(),655+i*182,343,{fill:A.KIDS[name].shirt,color:ink}));
  if(k.t>=21.8&&k.t<26){
    k.rr(65,95,225,149,16,ink,{stroke:gold,width:4});
    duck(k,177,161,1.12);
    k.text('CAPTAIN QUACK',177,224,{size:23,weight:800});
  }
}

function wheel(k){
  A.studio(k);
  if(k.t<30){
    A.host(k,312,624,1.18,{motion:'point'});
    A.team(k,kids,1063,615,{scale:.55,gap:88,pose:'cheer'});
  }else{
    kid(k,'Pip',266,613,{scale:1.35,pose:'cower'});
    kid(k,'Juno',1065,613,{scale:1.13,pose:'point',flip:true});
  }
  A.wheel(k,{x:667,y:322,r:198,from:wheelFrom,land:wheelLand,pick:'crocs'});
  chip(k,'WHEEL OF FATE',667,564,{fill:gold,color:ink});
}

function revealPack(k){
  A.arena(k,'crocs');
  const y=558-k.t%2*3;
  A.croc(k,205+k.t*2,490,{scale:.8,swim:true,phase:.3});
  A.croc(k,1008-k.t*3,y,{scale:1.12,swim:true,flip:true,mouth:.4});
  A.croc(k,660,622,{scale:1.33,mouth:.18+.23*Math.abs(Math.sin(k.t*2.8))});
  place(k,'prop.jungle-plant',84,668,{scale:.95});
  place(k,'prop.jungle-plant',1200,673,{scale:.9,flip:true});
  if(k.t<36.7){const a=1-k.p(36.1,36.7);k.rect(0,0,1280,720,'#071222',{alpha:a*.96});A.eyes(k,[[310,406],[720,470],[968,429]])}
  A.packCard(k,'crocs',36.7,46,{y:163});
  if(k.t>=40.6)chip(k,'SALTWATER SPECIAL',640,295,{fill:lime,color:ink,size:29});
}

function monitor(k,x,y,scale,{live=false,on=true,guests=false}={}){
  k.layer({x,y,scale},()=>{
    k.rect(-10,1,20,48,ink);k.rr(-58,39,116,13,6,ink);
    k.rr(-154,-209,308,213,22,ink,{stroke:'#8bb5bd',width:5});
    k.layer({clip:[-137,-191,274,169,11]},()=>{
      k.rect(-137,-191,274,169,on?'#3d2375':'#142a36');
      if(!on)return;
      if(live){
        k.star(0,-109,150,'#6234a2',{points:17,inner:.78});
        if(guests){
          for(let i=0;i<3;i++){
            const x=(i-1)*89;
            k.layer({clip:[x-42,-171,84,88,8]},()=>{
              k.rect(x-42,-171,84,88,['#f0a864','#59bfc2','#f97a9c'][i]);
              A.croc(k,x+(i===1?89:-89),-111,{scale:.62,flip:i===1,mouth:.12+.2*Math.abs(Math.sin(k.t*2+i)),phase:i*1.17});
            });
          }
        }else duck(k,0,-109,1.17,{squeak:quacks(k.t)});
        chip(k,'THE QUACK SHOW',0,-40,{fill:gold,color:ink,size:21});
      }else{
        for(let i=0;i<6;i++)k.rect(-137+i*46,-191,46,169,['#ffd23f','#3ddc97','#4aa3ff','#c77dff','#ff5d5d','#eaefff'][i]);
        chip(k,'STANDBY',0,-74);
      }
    });
    k.circle(112,-10,5,live?'#ff536b':'#78929a');
  });
}

const quackTimes=[76,91.6,96.6,98.1,102.7,139.7];
const quacks=t=>quackTimes.some(at=>t>=at&&t<at+.36);
const runnerPaths=[
  [[60,360],[69,544],[74,597],[79,614],[96,614],[101,642],[108.5,1162]],
  [[61,260],[69,409],[74,481],[79,496],[96,496],[101,527],[107,974],[110,1162]],
  [[62,152],[69,274],[74,325],[79,358],[101,358],[104,440],[113.8,1162]]
];
const swimmerPaths=[
  [[46,1150],[60,915],[74,520],[76,484],[79,602],[100.7,626],[115,340]],
  [[46,1490],[60,1180],[74,735],[76,699],[79,806],[100.7,838],[115,574]],
  [[46,570],[60,414],[74,260],[76,242],[79,407],[100.7,426],[115,178]]
];
const progress=k=>Object.fromEntries(kids.map(n=>[n,k.t>=safeAt[n]?'safe':'in']));

function river(k){
  const t=k.t,live=t>=90&&t<114.3;
  const scroll=k.tween(start,74,0,290)+k.tween(101,113.8,0,360);
  A.arena(k,'crocs',{scroll});
  for(let i=0;i<3;i++){
    const turning=t>=76&&t<100.7;
    const x=k.keys(swimmerPaths[i],'linear')+Math.sin(t*.8+i)*12;
    const y=495+i*31;
    A.croc(k,x,y,{scale:.65+i*.085,swim:true,flip:!turning,phase:i*.61,mouth:turning?.07:.23+.2*Math.sin(t*3+i)});
  }
  place(k,'prop.jungle-plant',42,625,{scale:.6});
  A.exitGate(k,1144,617,{scale:.82,open:k.p(101,104,'out')});
  k.line([[1105,625],[1166,625]],'#a9f8a4',7);
  monitor(k,790,410,.86,{live,on:t<114.3});
  if(t>=70){
    const x=k.keys([[70,-200],[74,63],[76,123],[80,123],[100.7,137],[104,187],[113.8,728]]);
    const move=t<76||t>=100.7;
    A.croc(k,x,628,{scale:.69,run:move?.86:0,mouth:move?.37:.045});
  }
  kids.forEach((n,i)=>{
    const exited=t>=safeAt[n];
    const arrival=k.p(safeAt[n],safeAt[n]+.5,'inOut');
    const x=exited?k.mix(1162,1075+i*56,arrival):k.keys(runnerPaths[i]);
    const y=k.mix(623-i*18,488-i*13,arrival);
    const hold=t>=76&&t<101;
    const pose=exited?'cheer':t<start+i?'stand':hold?(n==='Mo'?'point':t<80?'cower':'stand'):'run';
    kid(k,n,x,y,{pose,scale:k.mix(.76,.45,arrival),phase:i*.4,face:hold&&t<80?'surprised':undefined});
    if(n==='Mo'&&hold)duck(k,x+71,y-117,.56,{squeak:quacks(t)});
  });
  const buoyX=985+Math.sin(t*.8)*12;
  place(k,'prop.swim-ring',buoyX,541,{scale:.32,rot:Math.sin(t)*5});
  if(t<start){
    k.rr(78,478,142,49,9,ink,{stroke:gold,width:4});
    k.text('START',149,511,{size:26,weight:800});
    k.line([[224,591],[224,629]],gold,7);
  }
}

function race(k){
  const t=k.t;
  if(k.on(60,65))shot(k,'handheld',{y:392,zoom:1.13,amp:.46,scene:()=>river(k)});
  else if(k.on(70,74))shot(k,'handheld',{x:425,y:475,zoom:1.55,amp:.4,scene:()=>river(k)});
  else if(k.on(76,80.5))k.cam({x:506,y:420,zoom:1.29},()=>river(k));
  else if(k.on(85.3,90))k.cam({x:451,y:418,zoom:1.45},()=>river(k));
  else if(k.on(90,95)||k.on(97.2,100.5)){
    k.bg('#142b42');
    place(k,'prop.jungle-plant',238,641,{scale:1.26});
    place(k,'prop.jungle-plant',1045,662,{scale:1.33,flip:true});
    monitor(k,640,566,2.03,{live:true});
    k.scanlines(.13);
  }else if(k.on(105,108.8))shot(k,'handheld',{x:784,y:409,zoom:1.34,amp:.55,scene:()=>river(k)});
  else if(k.on(110,115))k.cam({x:827,y:414,zoom:1.43},()=>river(k));
  else river(k);
  A.hud(k,kids,progress(k),{y:86});
  if(t<start)A.clock(k,55,start,{seconds:5,x:1166,y:121});
  else A.clock(k,start,finish,{seconds:55,x:1166,y:121});
  if(k.on(55,60))chip(k,'GET READY',640,296,{fill:gold,color:ink,size:40});
  if(k.on(60,62.5))A.stamp(k,'GO!',start,{y:280,size:91,dur:2.5});
  if(k.on(90,100.5))chip(k,'ON AIR',131,125,{fill:'#b92552'});
  if(k.on(113.8,115))A.stamp(k,'ALL SAFE!',113.8,{y:271,size:82,dur:1.2});
}

function replay(k){
  k.bg(ink);
  const at=111+k.p(115,120.6,'linear')*2.9;
  const panel=(x,y,w,h,zoom,focusY)=>k.layer({clip:[x,y,w,h,16]},()=>{
    k.layer({x:x+w/2,y:y+h/2,scale:zoom},()=>k.layer({x:-focusY[0],y:-focusY[1]},()=>k.atTime(at,()=>river(k))));
  });
  panel(53,150,760,416,.82,[798,388]);
  panel(827,150,400,416,1.19,[1034,438]);
  chip(k,'INSTANT REPLAY',187,113,{fill:gold,color:ink});
  chip(k,'GATE CAM',1027,543,{fill:lime,color:ink});
  A.hud(k,kids,{Pip:'safe',Juno:'safe',Mo:'safe'},{x:660,y:83});
  k.atTime(at,()=>A.clock(k,start,finish,{seconds:55,x:1166,y:121}));
}

function awards(k){
  A.studio(k);
  if(k.t<132){
    A.host(k,238,609,1.1,{motion:'present'});
    A.podium(k,kids,{x:800,y:599,talk:kids.find(n=>talk(k,n))});
    k.layer({x:797,y:208,rot:Math.sin(k.t*2)*9},()=>{
      k.ellipse(0,0,70,25,'#cf8119',{stroke:ink,width:4});
      k.ellipse(0,-9,69,24,gold,{stroke:ink,width:4});
      k.ellipse(0,-10,37,10,'#503192',{stroke:ink,width:3});
      k.arc(0,-10,58,3.4,5.7,{stroke:'#fff0ad',width:4});
    });
    k.star(881,167,22+Math.sin(k.t*5)*7,'#fff6a8',{points:4});
    shot(k,'confetti-rain',{start:122,count:52});
    chip(k,'GOLDEN SWIM RING',800,128,{fill:gold,color:ink});
  }else{
    const scene=()=>{
      kid(k,'Juno',244,622,{scale:1.12,pose:'point',face:'surprised'});
      kid(k,'Mo',1041,622,{scale:1.12,pose:'stand'});
      monitor(k,632,574,1.56,{live:true,guests:true});
      chip(k,'BACK BY POPULAR DEMAND',640,117,{fill:lime,color:ink});
    };
    shot(k,'velvet-curtain',{start:140.35,dur:.65,close:true,scene});
  }
}

export default defineFilm({
  id:'outrun-the-pack-crocs',
  title:'Outrun the Pack — Saltwater Crocodiles',
  tagline:'Three runners, five danger paws, one rubber duck with a TV deal.',
  seconds:150,
  cast:A.hostCast,
  lines,
  draw(k){
    if(k.t<5.2)cold(k);
    else if(k.t<10)A.titleCard(k,5.2,10,{number:3,title:'Saltwater Crocodiles'});
    else if(k.t<wheelFrom)introductions(k);
    else if(k.t<reveal)wheel(k);
    else if(k.t<46)revealPack(k);
    else if(k.t<finish)race(k);
    else if(k.t<122)replay(k);
    else if(k.t<141)awards(k);
    else A.endCard(k,141,{prize:'THE GOLDEN SWIM RING',next:'NEXT TIME: ONE LAST SPIN'});
    k.captionStyle={y:693,size:29,accent:gold,bg:'#101626ed'};
    chip(k,'FICTION · SYNTHETIC',1136,31,{size:19});
  },
  sound(s){
    s.bed('amb_arena_crowd',0,150,.15);
    A.music(s,'villain',0,5.2,{gain:.29});
    A.theme(s,5.2,14.7);
    A.music(s,'thinking',14.7,36,{gain:.34});
    A.wheelSound(s,wheelFrom,wheelLand);
    cue(s,'lights-out',36,.6);
    cue(s,'drum-roll-reveal',36,.75);
    A.music(s,'villain',36,55,{gain:.34});
    A.call(s,'crocs',42.1,{gain:.24});
    A.music(s,'thinking',55,start,{gain:.29});
    A.countdown(s,start);
    A.music(s,'chase',start,76,{gain:.46});
    A.footsteps(s,60.2,75.8,{gain:.12});
    s.q('water_splash',71.6,{gain:.4,pan:-.52});
    A.music(s,'thinking',76,90,{gain:.30});
    s.q('crowd_gasp',77,{gain:.35});
    A.music(s,'bonus',90,101,{gain:.4});
    s.q('station_channel_switch',90,{gain:.34});
    for(const at of quackTimes)s.q('goose_honk',at,{gain:.31,rate:1.74,to:at+.3});
    A.music(s,'chase',101,114.4,{gain:.44});
    s.q('gameshow_door_open',101,{gain:.40});
    A.footsteps(s,101,113.8,{gain:.16});
    for(const at of [108.5,110])s.q('gameshow_correct',at,{gain:.23,to:at+.52});
    for(const at of [111,112,113])s.q('gameshow_timer',at,{gain:.31});
    A.escaped(s,113.8);
    s.q('gameshow_time_up',finish,{gain:.25});
    A.music(s,'winner',114.4,132,{gain:.43});
    cue(s,'crowd-ovation',122,.6);
    s.q('gameshow_jackpot',123.1,{gain:.35});
    A.music(s,'bonus',132,141,{gain:.39});
    A.theme(s,141,148.7);
    s.q('gameshow_correct',148.7,{gain:.52});
  }
});
