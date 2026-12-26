import {defineFilm,mix,rnd,TAU} from '../cine.mjs';
import {goose} from './big-honk-art.mjs';

const GOLD='#ffcf80',CREAM='#fff4d8',INK='#191026';

function theatre(k){
  k.bg(k.rad(640,325,700,'#48275a','#22132d','#100c1d'));
  k.poly([[531,0],[750,0],[1025,604],[255,604]],k.lin(0,0,0,604,'#ffe1a700','#ffe1a719'));
  for(const flip of [1,-1])k.layer({x:flip===1?0:1280,sx:flip},()=>{
    for(let i=3;i>=0;i--){
      const c=k.ctx,x=i*43;
      c.beginPath();
      c.moveTo(-200,0);c.lineTo(x+144,0);
      c.bezierCurveTo(x+133,204,x+84,293,x+37,366);
      c.quadraticCurveTo(x+34,429,x+88,720);
      c.lineTo(-200,720);c.closePath();
      k.ink(k.lin(x-25,0,x+150,0,'#1e1028','#853757','#571d40','#280e29'));
    }
    k.line([[12,376],[48,369],[80,355],[108,337]],'#f6b764',4);
    k.circle(101,350,6,GOLD);
    k.line([[101,352],[96,390]],'#f6b764',3);
    k.poly([[96,383],[105,403],[86,403]],GOLD);
  });
  k.ellipse(640,628,480,65,'#130e21',{stroke:'#693853',width:2});
  k.ellipse(640,607,448,53,k.lin(0,555,0,662,'#613147','#32162d'),{stroke:'#d29460',width:2});
  k.ellipse(640,607,414,42,null,{stroke:'#b478674d',width:2});
}

function marquee(k){
  const u=k.p(2.18,3.15,'out');
  if(u<=0)return;
  const cy=193;
  const flare=k.p(2.18,4.25,'out');
  k.circle(640,cy,375,k.rad(640,cy,375,'#e3898288','#e3898238','#e3898200'),{alpha:u*.8});
  for(let i=0;i<22;i++){
    const a=TAU*i/22,b=mix(.25,1,flare);
    const x=640+Math.cos(a)*(355+rnd(i,3)*92)*b,y=cy+Math.sin(a)*(134+rnd(i,9)*42)*b;
    const shimmer=.52+Math.sin(k.t*3.8+i*2)*.25;
    k.star(x,y,6+rnd(i,8)*8,GOLD,{alpha:u*shimmer,points:4,inner:.3});
  }
  k.layer({x:640,y:cy,sx:.32+.68*u,sy:.22+.78*u,alpha:u},()=>{
    for(let i=0;i<16;i++){
      const a=TAU*i/16;
      k.layer({x:Math.cos(a)*294*u,y:Math.sin(a)*66*u,rot:a*180/Math.PI},()=>{
        k.ellipse(0,0,85,30,k.lin(-78,0,80,0,'#843958','#602341','#be6172'),{stroke:'#d78b6b',width:2});
        k.line([[23,0],[59,0]],'#ffe0a270',2);
      });
    }
    k.rr(-309,-78,618,166,83,'#100b1c99');
    k.rr(-309,-86,618,166,83,k.lin(0,-86,0,81,'#3c203d',INK),{stroke:GOLD,width:4});
    k.rr(-298,-75,596,144,72,null,{stroke:'#bc775d',width:1.5});
    k.text('RizzTV',0,39,{font:'DejaVu Serif',weight:700,size:114,fill:CREAM,tracking:-3});
    k.star(-247,-4,17,GOLD,{points:4,inner:.3});
    k.star(247,-4,17,GOLD,{points:4,inner:.3});
  });
}

function tuxedo(k,knot){
  const c=k.ctx;
  c.beginPath();
  c.moveTo(-137,-280);
  c.bezierCurveTo(-78,-314,63,-317,141,-272);
  c.bezierCurveTo(181,-247,190,-188,156,-151);
  c.bezierCurveTo(115,-109,3,-100,-65,-122);
  c.quadraticCurveTo(-126,-144,-145,-200);
  c.quadraticCurveTo(-112,-205,-104,-230);
  c.quadraticCurveTo(-128,-251,-137,-280);
  c.closePath();
  k.ink(k.lin(-20,-304,50,-109,'#3a314c','#151525'),{stroke:INK,width:6});
  k.poly([[33,-298],[140,-273],[103,-157]],CREAM,{stroke:INK,width:4});
  k.poly([[35,-299],[25,-262],[66,-242],[52,-226],[103,-157]],'#665072',{stroke:INK,width:4});
  k.poly([[141,-271],[157,-238],[126,-224],[143,-211],[103,-157]],'#4d3b58',{stroke:INK,width:4});
  k.line([[-30,-211],[-1,-214]],'#bd8794',7);
  k.poly([[-28,-215],[-18,-234],[-3,-216]],'#eb9da9');
  k.circle(102,-225,5,INK);
  k.circle(104,-207,4,INK);
  k.layer({x:88+4*knot,y:-273+7*knot,rot:12+12*knot},()=>{
    const silk='#c34869';
    k.poly([[-4,0],[-29,-14],[-29,14],[4,3],[27,14],[27,-14]],silk,{stroke:INK,width:4});
    k.rr(-7,-7,14,14,4,'#f88395',{stroke:INK,width:3});
  });
}

function performer(k){
  const step=k.p(0,1.15,'out'),x=mix(346,520,step);
  const bow=k.p(1.33,2.29,'inOut')*(1-k.p(3.17,4.1,'inOut'));
  const honk=k.p(5.28,5.41,'out')*(1-k.p(5.6,5.95,'inOut'));
  const walk=k.t<1.15?step*4:null;
  const bob=walk===null?0:Math.abs(Math.sin(walk*Math.PI))*-10;
  const blink=k.on(4.48,4.6)||bow>.86;
  k.ellipse(x+16,600,111,20,'#190e21a0');
  k.layer({x,y:598,scale:.52},()=>{
    goose(k,{x:0,y:0,head:[bow*157+honk*40,bow*327-honk*27],walk,lift:43,open:honk*.85,shut:blink});
    k.layer({y:bob},()=>tuxedo(k,bow));
  });
  if(honk>0)k.layer({alpha:honk},()=>{
    for(let i=0;i<3;i++){
      const x=762+i*17,y=306+(i-1)*33;
      k.line([[x,y],[x+12,y+(i-1)*7]],GOLD,3);
    }
  });
}

export default defineFilm({
  id:'bumper-stay-tuned',
  title:'Stay Tuned',
  tagline:'A very formal honk.',
  format:'bumper',
  seconds:8,
  editorial:{mode:'fiction'},
  draw(k){
    theatre(k);
    marquee(k);
    performer(k);
    const u=k.p(3.42,3.82,'out');
    k.layer({x:640,y:691+12*(1-u),alpha:u},()=>{
      k.line([[-218,-11],[-141,-11]],GOLD,2);
      k.line([[141,-11],[218,-11]],GOLD,2);
      k.text('STAY TUNED',0,0,{font:'DejaVu Sans',weight:700,size:31,fill:CREAM,tracking:4});
    });
    k.text('FICTION · SYNTHETIC',42,682,{align:'left',size:20,tracking:2,stroke:'#11151e',width:5});
  },
  sound(s){
    s.music({
      bpm:108,swing:.15,chords:'Dm Gm A D',beatsPerChord:4,
      drums:{snap:'....x.......x...',hat:'..x...x...x...x.'},drumGain:.24,drumTo:4.6,
      parts:[{voice:'bass',mode:'root',pattern:'x.....x.x.....x.',octave:2,gain:.32,to:5}],
      melody:[
        {voice:'piano',notes:'D4:2 F4:2 A4:4 -:4 C5:2 A4:2 G4:2 Bb4:2 D5:4 A4:4 C#5:2 E5:2 F#5:4 -:10'},
        {voice:'bell',at:2.22,notes:'D5:2 G5:2 Bb5:2 D6:6',gain:.28},
        {voice:'piano',at:6.02,notes:'A4:2 F#5:2 A4+D5+A5:9',gain:.54}
      ]
    },{gain:.65,fadeOut:.65});
    for(const [i,t] of [.13,.29,.51,.87].entries())s.q('footstep_wood',t,{gain:.18,rate:1.7+i*.12,pan:-.3+i*.08});
    s.q('fabric_rustle',1.52,{gain:.19,rate:1.35});
    s.q('commercial_sparkle',2.23,{gain:.27,rate:.76});
    s.q('goose_honk',5.28,{gain:.38,rate:1.42,to:6.01,fadeOut:.19,pan:.21});
    s.q('commercial_sparkle',6.27,{gain:.18,rate:.64});
  }
});
