// GRANDMA'S TACTICAL KITCHEN: a cosy Sunday Italian cooking show in which Nonna Rosa, in quad-tube
// night-vision goggles, silently runs a SWAT breach on her neighbour's shed and never mentions the pasta.
import {clamp,mix,rnd,ease} from '../cine.mjs';
import {rig} from '../cine.mjs';
import {createCanvas} from '../browser-canvas.mjs';
import {place} from '../../assets/index.mjs';

const NONNA='Nonna Rosa', SWAT='SWAT Lead', ANN='Announcer';
const INK='#3a2214', CREAM='#fff4dc', RED='#b8322a', GREEN='#1f7a3a';
const lines = [
{
"from": 6,
"to": 10.1,
"who": "Announcer",
"text": "Buongiorno, and welcome to Sunday Morning with Nonna Rosa!"
},
{
"from": 11.0,
"to": 17.1,
"who": "Announcer",
"text": "Today, in her sunlit kitchen, Nonna Rosa is making traditional potato gnocchi from scratch."
},
{
"from": 18.0,
"to": 23.7,
"who": "Nonna Rosa",
"text": "Ah, buongiorno, everybody. What a beautiful Sunday. The sun is so kind today."
},
{
"from": 24.6,
"to": 30.3,
"who": "Announcer",
"text": "She starts with four hundred grams of russet potatoes, and one egg yolk."
},
{
"from": 31.2,
"to": 36.1,
"who": "Nonna Rosa",
"text": "Listen to the birds outside. They are singing for the tomatoes."
},
{
"from": 37.0,
"to": 43.1,
"who": "SWAT Lead",
"text": "Nonna, this is Lead. Team is stacked on the garden wall. Awaiting your signal."
},
{
"from": 44.0,
"to": 49.7,
"who": "Nonna Rosa",
"text": "The basil on the windowsill is very happy this morning. Look at him."
},
{
"from": 50.6,
"to": 56.7,
"who": "Announcer",
"text": "Now she boils the potatoes, skins and all, until a fork slides right in."
},
{
"from": 57.6,
"to": 63.3,
"who": "SWAT Lead",
"text": "Copy the basil. Is basil the go signal? Lead requests confirmation on basil."
},
{
"from": 64.2,
"to": 69.1,
"who": "Nonna Rosa",
"text": "No, no. Basil is basil, caro. The weather is simply perfect."
},
{
"from": 70.0,
"to": 75.7,
"who": "Announcer",
"text": "While the potatoes cool, she works the dough gently. Never, ever overwork it."
},
{
"from": 76.6,
"to": 79.9,
"who": "Nonna Rosa",
"text": "Gently, gently. Like folding a little cloud."
},
{
"from": 80.8,
"to": 86.1,
"who": "SWAT Lead",
"text": "Lead copies gently. Holding position. The neighbour's shed door is in sight."
},
{
"from": 87.0,
"to": 92.3,
"who": "Nonna Rosa",
"text": "My neighbour mows his lawn every Sunday. Such a loud little machine."
},
{
"from": 93.2,
"to": 98.9,
"who": "Announcer",
"text": "A pinch of salt, a dusting of flour. Just look at that dough."
},
{
"from": 99.8,
"to": 105.9,
"who": "SWAT Lead",
"text": "We hear the lawnmower. Say again, Nonna. Is the mower the signal to breach?"
},
{
"from": 106.8,
"to": 112.5,
"who": "Nonna Rosa",
"text": "The lawnmower is the lawnmower. It is a beautiful day, that is all."
},
{
"from": 113.4,
"to": 119.1,
"who": "Announcer",
"text": "She rolls the dough into long ropes, then cuts them into little pillows."
},
{
"from": 120.0,
"to": 126.5,
"who": "Nonna Rosa",
"text": "Little pillows. They like to be rolled on the board, so they get their ridges."
},
{
"from": 127.4,
"to": 131.9,
"who": "SWAT Lead",
"text": "Pillows confirmed. Two operators are moving to the shed window."
},
{
"from": 132.8,
"to": 138.1,
"who": "Nonna Rosa",
"text": "Oh, look up there. A cloud shaped like a spoon. How nice."
},
{
"from": 139.0,
"to": 144.3,
"who": "Announcer",
"text": "Every piece gets those ridges, so the sauce can hold on tight."
},
{
"from": 145.2,
"to": 150.1,
"who": "SWAT Lead",
"text": "Ridges. Lead copies ridges. The flashbang is ready on my mark."
},
{
"from": 151.0,
"to": 156.7,
"who": "Nonna Rosa",
"text": "I think it will be warm this afternoon. Good for drying the laundry."
},
{
"from": 157.6,
"to": 162.5,
"who": "Announcer",
"text": "Nonna Rosa has cooked this recipe every Sunday for sixty years."
},
{
"from": 163.4,
"to": 168.7,
"who": "Nonna Rosa",
"text": "Sixty years, and the sun still comes in through this very window."
},
{
"from": 169.6,
"to": 175.3,
"who": "SWAT Lead",
"text": "Nonna, we saw the hand signal. Was that breach, or was that flour?"
},
{
"from": 176.2,
"to": 179.5,
"who": "Nonna Rosa",
"text": "That was flour, tesoro. Flour gets everywhere."
},
{
"from": 180.4,
"to": 186.1,
"who": "Announcer",
"text": "Now she lowers them into salted water. When they float, they are ready."
},
{
"from": 187.0,
"to": 191.9,
"who": "SWAT Lead",
"text": "Float means go? The team is asking if float means go."
},
{
"from": 192.8,
"to": 198.1,
"who": "Nonna Rosa",
"text": "When they float, they are happy. Like little boats on the lake."
},
{
"from": 199.0,
"to": 203.5,
"who": "Announcer",
"text": "And outside the window, a completely ordinary Sunday afternoon continues."
},
{
"from": 204.4,
"to": 206.9,
"who": "SWAT Lead",
"text": "Breach, breach, breach! Flashbang out!"
},
{
"from": 207.8,
"to": 212.7,
"who": "Nonna Rosa",
"text": "Oh! The neighbour's lawnmower backfired again. He really should fix that."
},
{
"from": 213.6,
"to": 218.1,
"who": "Announcer",
"text": "She smiles, and she does not drop a single dumpling."
},
{
"from": 219.0,
"to": 223.9,
"who": "Nonna Rosa",
"text": "Not one. You see? Steady hands. That comes from my mother."
},
{
"from": 224.8,
"to": 228.9,
"who": "SWAT Lead",
"text": "Shed door is open. Repeat, the shed is breached."
},
{
"from": 229.8,
"to": 235.9,
"who": "Nonna Rosa",
"text": "I hope he finds his rake in there. He is always losing his rake."
},
{
"from": 236.8,
"to": 243.7,
"who": "SWAT Lead",
"text": "Negative on the rake. We have one lawnmower, three bags of soil, and a plastic flamingo."
},
{
"from": 244.6,
"to": 247.5,
"who": "Nonna Rosa",
"text": "The flamingo is new. How cheerful."
},
{
"from": 248.4,
"to": 254.1,
"who": "Announcer",
"text": "A little brown butter, a few sage leaves. That is the whole secret."
},
{
"from": 255.0,
"to": 259.9,
"who": "Nonna Rosa",
"text": "Sage smells like Sunday. And like my mother's kitchen, far away."
},
{
"from": 260.8,
"to": 265.7,
"who": "SWAT Lead",
"text": "Lead to Nonna. Target shed is clear. Requesting permission to withdraw."
},
{
"from": 266.6,
"to": 271.9,
"who": "Nonna Rosa",
"text": "You may go whenever you like, caro. The sauce is almost ready."
},
{
"from": 272.8,
"to": 276.5,
"who": "Announcer",
"text": "And there it is. A beautiful bowl of..."
},
{
"from": 277.4,
"to": 282.3,
"who": "Nonna Rosa",
"text": "A bowl of Sunday. Eat, eat! There is enough for everyone."
},
{
"from": 283.2,
"to": 289.3,
"who": "SWAT Lead",
"text": "Copy Sunday. Team withdrawing. Nonna, please stop smiling at the window. It is unsettling."
},
{
"from": 290.2,
"to": 294.3,
"who": "Nonna Rosa",
"text": "I am smiling because the weather is so nice."
},
{
"from": 295.2,
"to": 301.3,
"who": "Announcer",
"text": "From all of us on Sunday Morning with Nonna Rosa, grazie, and buon appetito!"
},
{
"from": 302.2,
"to": 306.3,
"who": "Nonna Rosa",
"text": "Buon appetito, everybody. Oh, and somebody water the basil."
},
{
"from": 307.2,
"to": 310.1,
"who": "SWAT Lead",
"text": "Water the basil. Copy. Lead out."
}
];

const cast = {
  nonna:{name:NONNA,emotion:'warm',rig:rig('1389_plussize_knitwear')},
  swat1:{name:'SWAT',emotion:'confident',rig:rig('1073_athletic_military_surplus')},
  swat2:{name:'SWAT',emotion:'confident',rig:rig('1672_athletic_military_surplus')},
  swat3:{name:'SWAT',emotion:'confident',rig:rig('0794_stocky_military_surplus')},
};
const whoId = {[NONNA]:'nonna',[SWAT]:'swat1',[ANN]:'ann'};
const speaking=(t,id)=>lines.some(l=>whoId[l.who]===id&&t>=l.from&&t<l.to);
const SIGNALS = [{"at": 49.800000000000004, "dur": 1.2, "kind": "fist"}, {"at": 86.19999999999999, "dur": 1.2, "kind": "chop"}, {"at": 132.0, "dur": 1.2, "kind": "two"}, {"at": 179.6, "dur": 1.2, "kind": "ok"}, {"at": 198.2, "dur": 1.2, "kind": "circle"}];
function signalAt(t){for(const s of SIGNALS){if(t>=s.at&&t<s.at+s.dur)return {u:(t-s.at)/s.dur,kind:s.kind,at:s.at}}return null}

let kitchenPlate;
function kitchenWall(k){
  if(!kitchenPlate){
    kitchenPlate=createCanvas(2560,1440);const x=kitchenPlate.getContext('2d');x.scale(2,2);
    const g=x.createLinearGradient(0,0,0,720);g.addColorStop(0,'#f6d9a6');g.addColorStop(1,'#e8b97c');x.fillStyle=g;x.fillRect(0,0,1280,720);
    for(let i=0;i<260;i++){x.fillStyle='rgba(150,90,40,'+(0.03+rnd(i,4)*.04)+')';x.beginPath();x.arc(rnd(i,1)*1280,rnd(i,2)*560,2+rnd(i,3)*8,0,Math.PI*2);x.fill()}
    x.fillStyle='#c8643a';x.fillRect(0,470,1280,70);
    x.strokeStyle='#8e3f22';x.lineWidth=3;for(let xx=0;xx<1280;xx+=64){x.beginPath();x.moveTo(xx,470);x.lineTo(xx,540);x.stroke()}
    x.beginPath();x.moveTo(0,505);x.lineTo(1280,505);x.stroke();
    x.fillStyle='#7a4a26';x.fillRect(40,210,300,16);x.fillRect(40,330,300,16);
    const jars=[['#c8402a',70],['#e0b040',130],['#6a9a3a',190],['#d8d0b0',250],['#b85a2a',310]];
    for(const [c,jx] of jars){x.fillStyle=c;x.fillRect(jx-18,160,40,50);x.fillStyle='#e8dcc0';x.fillRect(jx-20,152,44,12)}
    for(const [c,jx] of jars.slice(0,4)){x.fillStyle=c;x.fillRect(jx-16,284,38,46);x.fillStyle='#e8dcc0';x.fillRect(jx-18,276,42,11)}
    for(const px of [420,500]){x.strokeStyle='#5a3a20';x.lineWidth=3;x.beginPath();x.moveTo(px,0);x.lineTo(px,70);x.stroke();x.fillStyle='#c47a3a';x.beginPath();x.ellipse(px,120,42,46,0,0,Math.PI*2);x.fill();x.strokeStyle='#7a4418';x.lineWidth=4;x.stroke();x.fillStyle='#e8a860';x.beginPath();x.ellipse(px-12,108,12,16,0,0,Math.PI*2);x.fill();x.fillStyle='#5a3a20';x.fillRect(px-6,160,12,30)}
    x.fillStyle='#6a4220';x.fillRect(560,60,130,100);x.fillStyle='#9cc4e0';x.fillRect(570,70,110,80);x.fillStyle='#7aa050';x.fillRect(570,120,110,30);x.fillStyle='#f2e6c8';x.fillRect(600,100,40,30);x.fillStyle='#b8503a';x.beginPath();x.moveTo(596,102);x.lineTo(620,84);x.lineTo(644,102);x.fill();
    x.fillStyle='#b5794a';x.fillRect(0,640,1280,80);
    x.strokeStyle='#8a5430';x.lineWidth=3;for(let xx=-40;xx<1320;xx+=90){x.beginPath();x.moveTo(xx,640);x.lineTo(xx-30,720);x.stroke()}
  }
  k.ctx.drawImage(kitchenPlate,0,0,1280,720);
}

const WIN={x:760,y:50,w:470,h:400};
let RAPPEL_AT=0;
function garden(k,{breach=0,flash=0,swatState='stack'}={}){
  const t=k.t,c=k.ctx;
  c.save();c.beginPath();c.rect(WIN.x,WIN.y,WIN.w,WIN.h);c.clip();
  const sky=c.createLinearGradient(0,WIN.y,0,WIN.y+WIN.h);sky.addColorStop(0,'#7cc4f0');sky.addColorStop(1,'#d6f0ff');c.fillStyle=sky;c.fillRect(WIN.x,WIN.y,WIN.w,WIN.h);
  c.fillStyle='#fff3b0';c.beginPath();c.arc(WIN.x+60,WIN.y+50,30,0,Math.PI*2);c.fill();
  for(let i=0;i<3;i++){const cx=WIN.x+((t*8+i*190)%(WIN.w+120))-60, cy=WIN.y+60+i*26;c.fillStyle='rgba(255,255,255,.85)';c.beginPath();c.ellipse(cx,cy,46,16,0,0,Math.PI*2);c.fill();c.beginPath();c.ellipse(cx+24,cy-8,28,14,0,0,Math.PI*2);c.fill()}
  c.fillStyle='#f1dfb8';c.fillRect(WIN.x+300,WIN.y+120,170,150);c.fillStyle='#9a4a32';c.beginPath();c.moveTo(WIN.x+290,WIN.y+124);c.lineTo(WIN.x+385,WIN.y+70);c.lineTo(WIN.x+480,WIN.y+124);c.fill();
  c.fillStyle='#6aa0c8';c.fillRect(WIN.x+330,WIN.y+150,40,46);
  c.fillStyle='#6fae45';c.fillRect(WIN.x,WIN.y+260,WIN.w,WIN.h-260);
  c.fillStyle='#5f9a3a';for(let i=0;i<40;i++){c.fillRect(WIN.x+rnd(i,7)*WIN.w,WIN.y+270+rnd(i,8)*120,3,8)}
  c.fillStyle='#e8dcc0';for(let i=0;i<12;i++){const fx=WIN.x+i*42;c.fillRect(fx,WIN.y+215,14,70)}
  c.fillRect(WIN.x,WIN.y+232,WIN.w,8);
  const sx=WIN.x+70, sy=WIN.y+150;
  c.fillStyle='#8a5a34';c.fillRect(sx,sy+40,190,150);
  c.fillStyle='#5e3a20';c.beginPath();c.moveTo(sx-14,sy+44);c.lineTo(sx+95,sy-6);c.lineTo(sx+204,sy+44);c.fill();
  c.fillStyle='#7aa0b8';c.fillRect(sx+140,sy+80,34,34);
  c.save();c.translate(sx+62,sy+70);const open=ease.inOut(clamp(breach));c.transform(1-open*0.85,0,0,1,0,0);
  c.fillStyle='#a06a3c';c.fillRect(0,0,66,120);c.strokeStyle='#4a2c16';c.lineWidth=3;c.strokeRect(0,0,66,120);c.beginPath();c.moveTo(0,0);c.lineTo(66,120);c.moveTo(66,0);c.lineTo(0,120);c.stroke();
  c.restore();
  if(breach>0.3){c.fillStyle='#1a100a';c.fillRect(sx+62+66*(1-open*0.85),sy+70,66*open*0.85,120)}
  drawSwat(k,swatState,breach);
  if(breach>0.05&&breach<1){for(let i=0;i<14;i++){const u=breach;c.fillStyle='rgba(120,100,80,'+(0.45*(1-u))+')';c.beginPath();c.arc(sx+95+(rnd(i,3)-.5)*120*u,sy+170-u*60-rnd(i,4)*30,10+u*22,0,Math.PI*2);c.fill()}}
  if(flash>0){c.fillStyle='rgba(255,255,240,'+flash+')';c.fillRect(WIN.x,WIN.y,WIN.w,WIN.h)}
  c.restore();
  c.save();c.strokeStyle='#fbf6ea';c.lineWidth=16;c.strokeRect(WIN.x,WIN.y,WIN.w,WIN.h);
  c.lineWidth=10;c.beginPath();c.moveTo(WIN.x+WIN.w/2,WIN.y);c.lineTo(WIN.x+WIN.w/2,WIN.y+WIN.h);c.moveTo(WIN.x,WIN.y+WIN.h/2);c.lineTo(WIN.x+WIN.w,WIN.y+WIN.h/2);c.stroke();
  c.strokeStyle='#c9b89a';c.lineWidth=3;c.strokeRect(WIN.x-8,WIN.y-8,WIN.w+16,WIN.h+16);
  c.fillStyle='#fbf6ea';c.fillRect(WIN.x-20,WIN.y+WIN.h+6,WIN.w+40,16);
  c.restore();
  c.fillStyle='#c8402a';c.beginPath();c.moveTo(WIN.x-26,WIN.y-14);c.lineTo(WIN.x+40,WIN.y-14);c.quadraticCurveTo(WIN.x+30,WIN.y+200,WIN.x+6,WIN.y+WIN.h+4);c.lineTo(WIN.x-26,WIN.y+WIN.h+4);c.fill();
  c.beginPath();c.moveTo(WIN.x+WIN.w+26,WIN.y-14);c.lineTo(WIN.x+WIN.w-40,WIN.y-14);c.quadraticCurveTo(WIN.x+WIN.w-30,WIN.y+200,WIN.x+WIN.w-6,WIN.y+WIN.h+4);c.lineTo(WIN.x+WIN.w+26,WIN.y+WIN.h+4);c.fill();
  c.fillStyle='#f4e2b8';for(let i=0;i<6;i++){c.fillRect(WIN.x-24,WIN.y+20+i*64,60,6);c.fillRect(WIN.x+WIN.w-36,WIN.y+20+i*64,60,6)}
  c.fillStyle='#b5623a';c.fillRect(WIN.x+WIN.w-70,WIN.y+WIN.h-26,44,34);c.fillStyle='#3f8a36';
  for(let i=0;i<7;i++){c.beginPath();c.ellipse(WIN.x+WIN.w-48+Math.cos(i)*16,WIN.y+WIN.h-40+Math.sin(i*2)*8,12,7,i,0,Math.PI*2);c.fill()}
}

function helmet(k,x,y,s){const c=k.ctx;c.save();c.fillStyle='#1d2320';c.beginPath();c.ellipse(x,y,26*s,20*s,0,Math.PI,0);c.fill();c.fillRect(x-28*s,y-2*s,56*s,6*s);c.fillStyle='#2f3a33';c.fillRect(x-10*s,y-22*s,20*s,8*s);c.restore()}

function drawSwat(k,state,breach){
  const t=k.t;
  const base=WIN.y+WIN.h-6;
  const s=0.24;
  if(state==='none')return;
  if(state==='rappel'){
    [0,1,2].forEach((i)=>{
      const rx=WIN.x+110+i*125, drop=clamp((t-RAPPEL_AT-i*.6)/3.2);
      const y=mix(WIN.y-140, base+30, ease.inOut(drop));
      k.line([[rx+8,WIN.y-10],[rx+8,y-70]],'#1a1a1a',3);
      if(drop>0){k.actor('swat'+(i+1),rx,y,s,{motion:'haul',feet:false,shadow:false,flip:i===1});helmet(k,rx,y-345*s+4,s*1.1)}
    });
    return;
  }
  const spots=state==='breach'?[[WIN.x+150],[WIN.x+205],[WIN.x+262]]:state==='clear'?[[WIN.x+120],[WIN.x+175],[WIN.x+300]]:[[WIN.x+300],[WIN.x+350],[WIN.x+400]];
  spots.forEach(([x],i)=>{
    const crouch=state==='breach'?0.9:1;
    const bob=Math.sin(t*2+i)*2;
    k.actor('swat'+(i+1),x,base+bob,s*crouch,{motion:state==='breach'?'point-left':(i===0?'salute':'idle'),shadow:false,flip:true,from:0});
    helmet(k,x,base+bob-345*s*crouch+4,s*1.1);
  });
}

function gnocchiBowl(k,x,y,s){const c=k.ctx;c.save();c.translate(x,y);c.scale(s,s);
  for(let i=0;i<9;i++){c.fillStyle='#f4e4b4';c.strokeStyle='#b89a60';c.lineWidth=2;c.beginPath();c.ellipse(-50+i*12+(i%2)*4,-16-(i%3)*6,11,7,0,0,Math.PI*2);c.fill();c.stroke()}
  c.fillStyle='#f7f1e4';c.strokeStyle=INK;c.lineWidth=4;c.beginPath();c.moveTo(-80,-14);c.quadraticCurveTo(-70,40,0,44);c.quadraticCurveTo(70,40,80,-14);c.closePath();c.fill();c.stroke();
  c.fillStyle='#3a6fb0';c.fillRect(-62,8,124,8);
  c.restore()}

function counter(k){
  k.rect(-200,548,1680,30,'#f4e6c8',{stroke:INK,width:5});
  k.rect(-200,578,1680,200,'#9a5a30');
  for(let x=-120;x<1400;x+=220){k.rr(x,596,190,150,10,'#8a4c26',{stroke:'#6a3818',width:5});k.rr(x+70,612,50,10,5,'#e8c27a')}
  k.rr(120,470,90,80,10,'#f6efe0',{stroke:INK,width:4});k.text('FARINA',165,516,{size:18,weight:800,fill:'#8a4c26',quiet:true});
  k.layer({x:640,y:540,rot:-4},()=>{k.rr(-120,-16,240,22,4,'#d9a86a',{stroke:INK,width:4});for(let i=-100;i<110;i+=14)k.line([[i,-12],[i+6,2]],'#a8743a',2)});
  [[770,530],[800,536],[790,520]].forEach(([x,y],i)=>{const c=k.ctx;c.save();c.translate(x,y);c.rotate(i);c.fillStyle='#c9a066';c.strokeStyle=INK;c.lineWidth=3;c.beginPath();c.ellipse(0,0,20,14,0,0,Math.PI*2);c.fill();c.stroke();c.restore()});
  gnocchiBowl(k,1010,540,0.8);
  for(let i=0;i<6;i++){k.rr(560+i*30,524,20,12,5,'#f3e3b0',{stroke:'#b89a60',width:2})}
}

function nvg(k,x,feetY,s){
  const c=k.ctx, fy=feetY-345*s+6*s;
  c.save();c.translate(x,fy);
  c.strokeStyle='#1b1f1c';c.lineWidth=10*s;c.beginPath();c.ellipse(0,-6*s,62*s,58*s,0,Math.PI*1.05,Math.PI*1.95);c.stroke();
  c.fillStyle='#222824';c.fillRect(-58*s,-30*s,116*s,16*s);
  c.fillStyle='#2b312c';c.fillRect(-12*s,-26*s,24*s,26*s);
  const glow=0.75+0.25*Math.sin(k.t*3);
  [[-44,-6],[-16,4],[16,4],[44,-6]].forEach(([tx,ty])=>{
    c.fillStyle='#161a17';c.strokeStyle='#050705';c.lineWidth=3*s;
    c.beginPath();c.roundRect((tx-12)*s,(ty-16)*s,24*s,40*s,6*s);c.fill();c.stroke();
    c.fillStyle='rgba(70,255,120,'+(0.75*glow)+')';c.beginPath();c.ellipse(tx*s,(ty+20)*s,9*s,5*s,0,0,Math.PI*2);c.fill();
    c.fillStyle='rgba(190,255,210,'+(0.6*glow)+')';c.beginPath();c.ellipse(tx*s-2*s,(ty+19)*s,3*s,2*s,0,0,Math.PI*2);c.fill();
  });
  c.fillStyle='rgba(80,255,130,'+(0.16*glow)+')';c.beginPath();c.ellipse(0,40*s,60*s,26*s,0,0,Math.PI*2);c.fill();
  c.restore();
}

function nonna(k,x,feetY,s,o={}){
  const t=k.t, sig=signalAt(t);
  let motion=o.motion ?? (speaking(t,'nonna')?'present':'idle');
  let from=o.from ?? 0;
  if(sig && !o.motion){ motion = {fist:'hands-up',chop:'salute',two:'point',circle:'big-wave',down:'point-left',ok:'salute'}[sig.kind] || 'point'; from = sig.at; }
  k.actor('nonna',x,feetY,s,{emotion:'warm',motion,from,gaze:o.gaze??'camera'});
  try{ place(k,'creature.apron',x,feetY,{scale:s}); }catch(e){}
  nvg(k,x,feetY,s);
  if(sig && sig.kind==='ok'){const u=sig.u;for(let i=0;i<10;i++){k.circle(x+(rnd(i,5)-.5)*160*s, feetY-250*s - u*80*s + rnd(i,6)*40, (6+rnd(i,7)*8)*s*(1-u*.5),'#fffaf0',{alpha:(1-u)*.8})}}
}

function recipeCard(k,{x=185,y=160,scale=1}={}){
  k.layer({x,y,rot:-3,scale},()=>{
    k.rr(-160,-112,320,236,6,'#fffaf0',{stroke:'#c8b48a',width:4});
    k.rect(-40,-126,80,26,'#e8c27acc');
    k.text("NONNA ROSA'S SUNDAY",0,-76,{size:22,weight:800,fill:RED,quiet:true});
    k.text('GNOCCHI',0,-50,{size:22,weight:800,fill:RED,quiet:true});
    k.line([[-120,-34],[120,-34]],'#c8b48a',2);
    ['400g Russet Potatoes','1 Egg Yolk','200g "00" Flour','A pinch of salt'].forEach((it,i)=>k.text(it,0,-6+i*30,{size:22,font:'Lora',fill:INK,quiet:true}));
  });
}

function warm(k,vig=.45){k.rect(0,0,1280,720,'#ffb050',{alpha:.06});k.vignette(vig,'60,25,0')}

const TIMELINE = {"rappel": 37.0, "stack": 42.0, "breach": 204.4, "clear": 224.8, "gone": 289.3};
RAPPEL_AT = TIMELINE.rappel;
function swatState(t){const T=TIMELINE;return t<T.rappel?'none':t<T.stack?'rappel':t<T.breach?'stack':t<T.clear?'breach':t<T.gone?'clear':'none'}
function breachAmt(t){return clamp((t-TIMELINE.breach-1.2)/1.5)}
function flashAmt(t){const d=t-(TIMELINE.breach);return d>0&&d<0.9?(1-d/0.9):0}

function scene(k,{zoom=1,x=640,y=360,nonnaO={},card=false}={}){
  const t=k.t;
  k.cam({zoom,x,y,shake:flashAmt(t)>0?10*flashAmt(t):0},()=>{
    kitchenWall(k);
    garden(k,{breach:breachAmt(t),flash:flashAmt(t),swatState:swatState(t)});
    nonna(k,470,800,1.28,nonnaO);
    counter(k);
  });
  if(card)recipeCard(k,{});
  warm(k);
}
const wide=(k)=>scene(k,{card:true});
const wideNoCard=(k)=>scene(k,{});
const push=(k)=>scene(k,{zoom:mix(1.25,1.38,k.p(k.t,k.t+6,'linear')),x:470,y:420,card:false});
const nonnaClose=(k)=>{const t=k.t;k.cam({zoom:1.75,x:470,y:400},()=>{kitchenWall(k);garden(k,{breach:breachAmt(t),flash:flashAmt(t),swatState:swatState(t)});nonna(k,470,800,1.28);counter(k)});warm(k)};

function title(k){
  scene(k,{zoom:1.02});
  const u=k.p(0.6,1.6,'back');
  k.rect(0,0,1280,720,'#2a1408',{alpha:.35});
  k.layer({x:640,y:250,scale:u},()=>{
    k.rr(-430,-110,860,220,18,'#fff4dcf2',{stroke:RED,width:8});
    k.text("GRANDMA'S",0,-40,{size:64,font:'Anton',weight:400,fill:GREEN,quiet:true});
    k.text('TACTICAL KITCHEN',0,50,{size:92,font:'Anton',weight:400,fill:RED,quiet:true});
  });
  const v=k.p(1.8,2.4,'out');
  if(v>0)k.layer({x:640,y:440,alpha:v},()=>{k.rr(-320,-30,640,60,30,'#1f7a3ae6');k.text('Sunday Morning with Nonna Rosa',0,8,{size:30,weight:700,fill:'#fff',quiet:true})});
  k.fade(0,.5);
}

function nvgPov(k){
  const t=k.t;
  const c=k.ctx;c.save();c.fillStyle='#000';c.fillRect(0,0,1280,720);
  const drawGarden=()=>{kitchenWall(k);garden(k,{breach:breachAmt(t),flash:flashAmt(t),swatState:swatState(t)})};
  for(const [cx,cy] of [[440,250],[840,250],[440,490],[840,490]]){c.save();c.beginPath();c.arc(cx,cy,200,0,Math.PI*2);c.clip();c.translate(cx,cy);c.scale(1.5,1.5);c.translate(-(WIN.x+150),-(WIN.y+250));drawGarden();c.restore();c.strokeStyle='#0a0a0a';c.lineWidth=16;c.beginPath();c.arc(cx,cy,200,0,Math.PI*2);c.stroke()}
  c.restore();
  k.grade('nightVision',1);
  k.scanlines(.18);k.grain(.25);
  k.text('NVG · QUAD TUBE · NONNA ACTUAL',640,690,{size:24,font:'Courier 10 Pitch',fill:'#9dffb0',quiet:true});
}

function windowShot(k){
  const t=k.t;
  k.cam({zoom:1.9,x:WIN.x+WIN.w/2,y:WIN.y+WIN.h/2+10},()=>{kitchenWall(k);garden(k,{breach:breachAmt(t),flash:flashAmt(t),swatState:swatState(t)})});
  warm(k,.3);
}

function endCard(k){
  scene(k,{zoom:1.05});
  k.rect(0,0,1280,720,'#2a1408',{alpha:.3*k.p(END_FROM,END_FROM+1)});
  const u=k.p(END_FROM+.3,END_FROM+1,'back');
  if(u>0)k.layer({x:640,y:140,scale:u},()=>{k.rr(-340,-60,680,120,14,'#fff4dcf2',{stroke:RED,width:6});k.text("GRANDMA'S TACTICAL KITCHEN",0,14,{size:52,font:'Anton',weight:400,fill:RED,quiet:true})});
  k.credits(['Nonna Rosa','SWAT Lead (never acknowledged)','Sunday Morning Announcer','','Recipe card: 400g Russet Potatoes · 1 Egg Yolk','',"The neighbour's rake is still missing.",'','RizzTV Original'],END_FROM+1.5,SECONDS-0.3,{size:30});
  k.fade(SECONDS-.8,.8);
}
let END_FROM=310, SECONDS=319;
const SHOTS = [{"from": 0, "shot": "title"}, {"from": 5, "shot": "wide"}, {"from": 37.0, "shot": "windowShot"}, {"from": 44.0, "shot": "wide"}, {"from": 145.2, "shot": "nvgPov"}, {"from": 151.0, "shot": "nonnaClose"}, {"from": 204.4, "shot": "windowShot"}, {"from": 213.6, "shot": "wide"}, {"from": 310, "shot": "endCard"}];
const SHOTMAP={title,wide,wideNoCard,push,nonnaClose,nvgPov,windowShot,endCard};
export default {
  id:'grandmas-tactical-kitchen', title:"GRANDMA'S TACTICAL KITCHEN", tagline:'Sunday gnocchi. Silent signals. Nobody mentions the shed.', seconds:SECONDS,
  cast, ads:[], lines,
  draw(k){
    k.captionStyle={size:32,fill:CREAM,accent:'#f2c14e',bg:'#3a2214e6'};
    const t=k.t;
    let name='title';
    for(const s of SHOTS){ if(t>=s.from) name=s.shot; }
    (SHOTMAP[name]||wide)(k);
  },
  sound(s){}
};
