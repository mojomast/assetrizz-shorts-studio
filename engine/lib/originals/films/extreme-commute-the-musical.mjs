// EXTREME COMMUTE: THE MUSICAL
// A bleak observational documentary about Dale, stuck in dead-stop Tuesday traffic in a beige 2004 Civic
// with a broken air conditioner. Without warning, a sequinned Broadway ensemble bursts out of the
// neighbouring minivans and performs jazz numbers about merging. Dale never sings along.
import {rig,draw,ease,clamp,mix,rnd} from '../cine.mjs';
import {place} from '../../assets/index.mjs';
import * as A from './extreme-commute-the-musical-art.mjs';

const cast={
  d:{name:'Dale',rig:rig('020_stocky_tailored')},
  l:{name:'Broadway Lead',rig:rig('1414_average_dance')},
  c1:{name:'Chorus',rig:rig('0259_broad_dance')},
  c2:{name:'Chorus',rig:rig('0857_petite_dance')},
  c3:{name:'Chorus',rig:rig('0983_petite_dance')},
  c4:{name:'Chorus',rig:rig('1427_tall_dance')},
  c5:{name:'Chorus',rig:rig('1734_athletic_dance')},
  c6:{name:'Chorus',rig:rig('0552_athletic_dance')},
  p:{name:'Sandwich Man',rig:rig('1310_average_vintage00s')}
};

const lines=[{"from": 1.0, "to": 4.98, "who": "n", "text": "Tuesday. Eight fourteen in the morning. Interstate ninety-five, southbound."}, {"from": 5.43, "to": 9.8, "who": "n", "text": "The speed is zero. The cabin temperature is ninety-four degrees."}, {"from": 10.25, "to": 18.94, "who": "n", "text": "The air conditioner in this beige two thousand four Civic stopped working sometime in June. It has not been discussed since."}, {"from": 19.39, "to": 20.29, "who": "d", "text": "Yeah."}, {"from": 20.74, "to": 28.25, "who": "n", "text": "His name is Dale. He has been in this lane for forty-one minutes. The lane has not moved."}, {"from": 28.7, "to": 29.6, "who": "d", "text": "Mm."}, {"from": 30.05, "to": 37.95, "who": "n", "text": "Ahead of him, brake lights. Behind him, brake lights. To his left, a minivan. To his right, another minivan."}, {"from": 38.4, "to": 39.3, "who": "d", "text": "Cool."}, {"from": 39.75, "to": 43.34, "who": "n", "text": "It is not cool. It is ninety-four degrees."}, {"from": 43.79, "to": 44.69, "who": "d", "text": "Yep."}, {"from": 45.14, "to": 50.3, "who": "n", "text": "Every Tuesday, Dale leaves twenty minutes early. Every Tuesday, the highway disagrees."}, {"from": 50.75, "to": 51.65, "who": "d", "text": "Traffic."}, {"from": 55.1, "to": 56.73, "who": "l", "text": "ZIPPER MERGE, BABY!"}, {"from": 57.03, "to": 61.01, "who": "c", "text": "Zipper merge, zipper merge, let the other driver in!"}, {"from": 61.31, "to": 66.86, "who": "l", "text": "One from the left, and one from the right, that's the courtesy within!"}, {"from": 67.16, "to": 71.53, "who": "c", "text": "Don't you hog the lane, honey, don't you race ahead!"}, {"from": 71.83, "to": 76.2, "who": "l", "text": "Zipper merge, baby, or we're all a little dead inside!"}, {"from": 76.5, "to": 78.91, "who": "c", "text": "Five, six, seven, eight, merge!"}, {"from": 81.71, "to": 82.71, "who": "d", "text": "...", "hidden": true}, {"from": 83.16, "to": 89.1, "who": "n", "text": "A full Broadway ensemble has burst out of the neighbouring minivans in sequinned outfits."}, {"from": 89.55, "to": 97.06, "who": "n", "text": "They are performing an elaborate, high kicking jazz number about the psychological toll of merging onto the highway."}, {"from": 97.51, "to": 99.92, "who": "n", "text": "Dale does not look up."}, {"from": 100.37, "to": 101.27, "who": "d", "text": "Hm."}, {"from": 101.72, "to": 106.09, "who": "n", "text": "The documentary notes this. The documentary will not explain this."}, {"from": 109.54, "to": 113.91, "who": "l", "text": "The blinker of despair! It clicks, and clicks, and clicks!"}, {"from": 114.21, "to": 118.19, "who": "c", "text": "Nobody lets you in! Nobody ever lets you in!"}, {"from": 118.49, "to": 124.43, "who": "l", "text": "You signal left, and they speed up! You signal right, and they speed up!"}, {"from": 124.73, "to": 128.71, "who": "c", "text": "The blinker of despair! Tick, tick, tick, tick, tick!"}, {"from": 129.01, "to": 129.91, "who": "d", "text": "No."}, {"from": 132.86, "to": 138.41, "who": "n", "text": "Eight thirty-two. Still zero miles per hour. The cabin is now ninety-six degrees."}, {"from": 138.86, "to": 148.33, "who": "n", "text": "Dale turns the fan dial to four. The fan dial was already on four. The vents exhale the breath of a tired dog."}, {"from": 148.78, "to": 149.68, "who": "d", "text": "Vents."}, {"from": 150.13, "to": 159.21, "who": "n", "text": "In the next lane, a man eats a breakfast sandwich with the calm of someone who has accepted the end of everything."}, {"from": 159.66, "to": 160.56, "who": "d", "text": "Sandwich."}, {"from": 164.01, "to": 167.99, "who": "l", "text": "Merging is a feeling! Merging is a trust fall!"}, {"from": 168.29, "to": 171.88, "who": "c", "text": "Merging is a feeling! Catch me, little Honda!"}, {"from": 172.18, "to": 178.51, "who": "l", "text": "Leave a gap the size of a dream, and somebody fills it with a truck!"}, {"from": 178.81, "to": 182.4, "who": "c", "text": "That's not a gap, darling, that's an invitation!"}, {"from": 182.7, "to": 183.6, "who": "d", "text": "Okay."}, {"from": 186.55, "to": 192.88, "who": "n", "text": "Dale has not sung a single note. His eyes remain fixed on the steering wheel."}, {"from": 193.33, "to": 194.23, "who": "d", "text": "Wheel."}, {"from": 197.68, "to": 202.84, "who": "l", "text": "High kick for the on ramp! High kick for the yield sign!"}, {"from": 203.14, "to": 207.51, "who": "c", "text": "Smile through the gridlock! Smile like you mean the merge!"}, {"from": 207.81, "to": 212.18, "who": "l", "text": "Jazz hands for the driver who will not look over!"}, {"from": 212.48, "to": 216.46, "who": "c", "text": "Jazz hands! Jazz hands! He will never look over!"}, {"from": 216.76, "to": 217.76, "who": "d", "text": "...", "hidden": true}, {"from": 220.71, "to": 228.61, "who": "n", "text": "Eight fifty-one. The exit is four hundred feet away. It has been four hundred feet away for nineteen minutes."}, {"from": 229.06, "to": 229.96, "who": "d", "text": "Yep."}, {"from": 233.41, "to": 237.78, "who": "l", "text": "Finale, everybody! The psychological toll of merging onto the highway!"}, {"from": 238.08, "to": 241.28, "who": "c", "text": "The toll! The toll! The psychological toll!"}, {"from": 241.58, "to": 247.52, "who": "l", "text": "You were a person once! You had a podcast! You had opinions about soup!"}, {"from": 247.82, "to": 252.58, "who": "c", "text": "Now you are a brake light! Now you are a sigh!"}, {"from": 252.88, "to": 257.64, "who": "l", "text": "And still, the man in the Civic will not sing along!"}, {"from": 257.94, "to": 263.49, "who": "c", "text": "He will not sing! He will not dance! He stares at the wheel!"}, {"from": 263.79, "to": 264.69, "who": "d", "text": "Wheel."}, {"from": 267.64, "to": 271.23, "who": "n", "text": "Nine oh four. The traffic moves eleven feet."}, {"from": 271.68, "to": 272.58, "who": "d", "text": "Nice."}, {"from": 273.03, "to": 280.93, "who": "n", "text": "Then it stops. The chorus line takes a bow on the hood of the Civic. Dale does not clap."}, {"from": 281.38, "to": 282.28, "who": "d", "text": "Mm."}, {"from": 282.73, "to": 283.96, "who": "n", "text": "Tuesday continues."}, {"from": 284.41, "to": 286.82, "who": "l", "text": "We'll be here tomorrow, Dale!"}, {"from": 287.12, "to": 289.92, "who": "c", "text": "Same time! Same lane! Same show!"}];

const {C,E}=draw;
const TAU=Math.PI*2;

// Musical-number windows [start, end]
const NUMS=[[52,81.5],[106.5,132.5],[161,186.3],[194.8,220.4],[230.6,267.3],[283.2,296]];
const musicalAt=t=>{let m=0;for(const [a,b] of NUMS){if(t>=a&&t<b)m=Math.max(m,Math.min(1,(t-a)/.25,(b-t)/.35))}return clamp(m)};
const numIndex=t=>NUMS.findIndex(([a,b])=>t>=a&&t<b);

// ---------- pieces ----------
function highway(k,{musical=0,scroll=0,door=0,civicX=640,showCivic=true}={}){
  A.skyWall(k,{musical});
  A.road(k,{musical,scroll});
  // far lane traffic
  A.sedan(k,120,520,{scale:.42,color:musical?'#7d6f9a':'#7c7f80',brake:true});
  A.minivan(k,420,522,{scale:.44,color:musical?'#8a6a9a':'#7d8488'});
  A.sedan(k,760,520,{scale:.42,color:musical?'#9a7a6a':'#86827a'});
  A.minivan(k,1120,522,{scale:.44,color:musical?'#7a7aa0':'#767d82'});
  // near lane: minivans flanking the Civic
  A.minivan(k,civicX-560,690,{scale:.95,color:musical?'#5e6f9e':'#6b7680',door});
  A.minivan(k,civicX+570,690,{scale:.95,color:musical?'#8a5e7e':'#7a7468',door,flip:true});
  if(showCivic)A.sedan(k,civicX,684,{scale:1.02,color:'#cdbf9c',label:null});
}

function daleInCar(k,x,y,s,o={}){
  k.actor('d',x,y,s,{motion:'deadpan',emotion:'exhausted',gaze:'camera',...o});
}

// ---------- shots ----------
function shotWideHighway(k){
  const t=k.t,m=musicalAt(t);
  const z=k.tween(0,296,0,60,'linear');
  k.cam({zoom:1.04+z/900,x:640+Math.sin(t*.05)*14,y:400},()=>highway(k,{musical:m}));
}

// Dashboard view of Dale, dead-eyed, wheel in front of him.
function shotInterior(k,{push=0,dial=false}={}){
  const t=k.t;
  A.cabinBack(k,{musical:musicalAt(t)});
  // driver seat back behind Dale
  k.rr(250,330,330,420,60,'#8f846c',{stroke:'#5e5646',width:5});
  daleInCar(k,420,1010,1.75);
  A.sweat(k,420,470,{n:3,seed:2});
  // steering wheel in front of Dale, bottom
  k.layer({x:430,y:800,scale:2.3},()=>place(k,'prop.steering-wheel',0,0,{scale:1}));
  A.cabinDash(k,{dialTurn:dial?Math.sin(t*6)*.5:0});
}

function shotDriverClose(k){
  const t=k.t;
  k.cam({zoom:1.75,x:430,y:440},()=>{
    A.cabinBack(k,{musical:musicalAt(t)});
    k.rr(250,330,330,420,60,'#8f846c',{stroke:'#5e5646',width:5});
    daleInCar(k,420,1010,1.75);
    A.sweat(k,420,470,{n:4,seed:5});
    k.layer({x:430,y:800,scale:2.3},()=>place(k,'prop.steering-wheel',0,0,{scale:1}));
  });
}

// Side view of the Civic in the jam. Dale is visible through the driver window, staring ahead.
function shotCivicSide(k,{hood=false,door=0,push=0}={}){
  const t=k.t,m=musicalAt(t);
  k.cam({zoom:1.25+push,x:640,y:500},()=>{
    highway(k,{musical:m,door});
    daleInWindow(k,640,684,1.02);
    if(hood)hoodChorus(k);
  });
}

// Draw Dale clipped inside the Civic's side windows (sedan geometry at given scale).
function daleInWindow(k,x,y,scale){
  const c=k.ctx;c.save();c.translate(x,y);c.scale(scale,scale);
  c.beginPath();c.moveTo(-108,-124);c.lineTo(-64,-172);c.lineTo(-4,-174);c.lineTo(-4,-124);c.closePath();
  c.moveTo(8,-124);c.lineTo(8,-174);c.lineTo(66,-172);c.lineTo(104,-124);c.closePath();c.clip();
  // actor feet far below so head sits in the window
  const headY=y-150*scale;
  k.actor('d',-58,(-150)+345*0.92,0.92,{motion:'deadpan',emotion:'exhausted',gaze:'camera',shadow:false});
  c.restore();
}

function hoodChorus(k,{ids=['c2','c3'],cx=470,base=580,scale=.4,tap=1}={}){
  const t=k.t;
  ids.forEach((id,i)=>{
    const x=cx+(i-(ids.length-1)/2)*62;
    const beat=(t*4+i*.5)%1;
    const hop=tap*Math.abs(Math.sin(beat*Math.PI))*22;
    k.actor(id,x,base-hop,scale,{motion:'dance',from:0,emotion:'excited',flip:i===2});
    A.sparkles(k,x,base-hop-150,{n:7,r:90,seed:i+3,alpha:.9});
  });
}

function dancersFromVans(k,{u=1,ids=['c1','c4','c5','c6','c2','c3']}={}){
  ids.forEach((id,i)=>{
    const side=i%2?1:-1;
    const startX=640+side*560;
    const endX=[150,330,950,1130,470,810][i];
    const uu=clamp(u*1.4-i*.07);
    const x=mix(startX,endX,ease.out(uu));
    const jump=Math.sin(clamp(uu)*Math.PI)*60;
    if(uu<=0)return;
    k.actor(id,x,688-jump,.86,{motion:uu<1?'walk':'dance',emotion:'excited',flip:side<0});
    A.sparkles(k,x,520,{n:6,r:80,seed:i+9,alpha:uu});
  });
}

function musicalStage(k,{hood=true}={}){
  const t=k.t;
  highway(k,{musical:1,door:1});
  daleInWindow(k,640,684,1.02);
  for(const x of [300,640,980])A.spotCone(k,x,{alpha:.25});
  if(hood)hoodChorus(k);
  ['c1','c4','c5','c6'].forEach((id,i)=>{
    const x=[150,380,900,1130][i];
    const kick=Math.max(0,Math.sin(t*4+i*1.3));
    k.actor(id,x,700-kick*26,.92,{motion:i%2?'dance':'hands-up',emotion:'excited',flip:x>640});
    A.sparkles(k,x,520,{n:6,r:90,seed:i+20});
  });
}

// ---------- titles ----------
function titleCard(k,from,to){
  if(!k.on(from,to))return;
  const a=k.inOut(from,to,.6,.5);
  k.rect(0,0,1280,720,'#000',{alpha:.55*a});
  k.layer({alpha:a},()=>{
    k.text('EXTREME COMMUTE',640,330,{size:120,font:'Anton',fill:'#e6e1d2',stroke:'#000',width:6,quiet:true});
    k.text('THE MUSICAL',640,430,{size:96,font:'Anton',fill:'#ffd84a',stroke:'#5a1436',width:6,quiet:true});
    k.text('A documentary. With numbers.',640,490,{size:30,font:'Lora',italic:true,fill:'#e6e1d2',quiet:true});
  });
}

// ---------- main ----------
function drawFilm(k){
  const t=k.t,m=musicalAt(t);
  const S=(a,b)=>t>=a&&t<b;
  if(t<14){ // aerial-ish wide, slow push
    shotWideHighway(k);
  }else if(t<30){
    shotInterior(k);
  }else if(t<44){
    shotDriverClose(k);
  }else if(t<52){
    shotCivicSide(k);
  }else if(t<81.5){ // number 1
    const u=clamp((t-52)/3);
    highway(k,{musical:m,door:u});
    for(const x of [300,640,980])A.spotCone(k,x,{alpha:.25*m});
    dancersFromVans(k,{u});
    if(t>56)hoodChorus(k);
    if(t>53&&t<58)A.marquee(k,'ZIPPER MERGE, BABY!',640,200,{size:110,alpha:k.inOut(53,58,.3,.4)});
  }else if(t<106.5){
    if(t<90)shotInterior(k); else if(t<99)shotDriverClose(k); else shotCivicSide(k,{});
  }else if(t<132.5){ // number 2 blinker
    musicalStage(k);
    if(t>107&&t<112)A.marquee(k,'THE BLINKER OF DESPAIR',640,190,{size:100,alpha:k.inOut(107,112,.3,.4)});
  }else if(t<161){
    if(t<141)shotWideHighway(k); else if(t<150)shotInterior(k); else shotDriverClose(k);
  }else if(t<186.3){
    musicalStage(k);
  }else if(t<194.8){
    shotDriverClose(k);
  }else if(t<220.4){
    musicalStage(k);
  }else if(t<230.6){
    shotWideHighway(k);
  }else if(t<267.3){ // finale
    musicalStage(k);
    if(t>231&&t<236)A.marquee(k,'THE PSYCHOLOGICAL TOLL',640,190,{size:100,alpha:k.inOut(231,236,.3,.4)});
  }else if(t<283.2){
    if(t<273)shotInterior(k); else shotCivicSide(k,{hood:t>276});
  }else{
    musicalStage(k);
  }
  titleCard(k,6.2,12.6);

  // grade
  if(m<.999){k.grade('bleach',.75*(1-m));k.grade('cold',.25*(1-m))}
  if(m>.001){k.grade('technicolor',.8*m);k.bloom(.35*m,16)}
  k.grain(.14);
  k.vignette(.35);
  if(m<.5){k.letterbox(2.0);A.docFrame(k)}
  // timestamp strap
  if(m<.5){
    const stamp=t<80?'08:14 AM':t<130?'08:23 AM':t<161?'08:32 AM':t<220?'08:41 AM':t<267?'08:51 AM':'09:04 AM';
    const temp=t<130?'94°F':t<230?'96°F':'97°F';
    const mph=t>=267.6&&t<273?'2 MPH':'0 MPH';
    A.strap(k,`${stamp}  ·  I-95 SOUTH  ·  ${mph}  ·  CABIN TEMP ${temp}`,{y:150});
  }
  k.fade(0,1.2);k.fade(294.5,296.5,{out:true});
  k.captionStyle={accent:m>.5?'#ffd84a':'#d9d4c2'};
}

function sound(s){
  // SFX and ambience from the studio sound library; music is rendered separately with FluidSynth.
  s.bed('amb_outdoor_street',0,296,.35);
  s.bed('sub_hull_hum',0,296,.18);
}

export default {id:'extreme-commute-the-musical',title:'EXTREME COMMUTE: THE MUSICAL',tagline:'Zero miles per hour. Full chorus line.',seconds:296,cast,ads:[],lines,draw:drawFilm,sound};
