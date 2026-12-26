import {defineFilm} from '../cine.mjs';
import {solarArray,starfield} from './hoa-space-station-art.mjs';

const ice='#91fff1', gold='#ffe28a', dark='#061729', edge={stroke:dark,width:5};
const seconds=7;
const relayTilt=-13, dishTilt=-16, dishX=71, dishY=-31, feedX=34;
const radians=Math.PI/180;
const dishTipX=dishX+feedX*Math.cos(dishTilt*radians), dishTipY=dishY+feedX*Math.sin(dishTilt*radians);
const feedOffset=[
  dishTipX*Math.cos(relayTilt*radians)-dishTipY*Math.sin(relayTilt*radians),
  dishTipX*Math.sin(relayTilt*radians)+dishTipY*Math.cos(relayTilt*radians)
];

function orbit(k){
  k.bg(k.lin(0,0,1280,720,'#071020','#122641','#071021'));
  k.rect(0,0,1280,720,k.rad(885,327,520,'#22557187','#18426032','#14385500'));
  k.cam({x:648+k.t*1.4,y:358,zoom:1.05},()=>starfield(k,{count:220,seed:22}));
  k.circle(235,883,356,k.lin(0,525,80,715,'#1a5c6a','#122b46','#0a162d'),{stroke:'#66a7b4',width:3});
  k.layer({clip:c=>c.arc(235,883,354,0,Math.PI*2)},()=>{
    for(let i=0;i<9;i++){
      const c=k.ctx;
      c.beginPath();c.moveTo(-20,579+i*15);
      c.bezierCurveTo(192,525+i*22,391,558+i*18,619,671+i*18);
      k.ink(null,{stroke:i%2?'#36747e':'#4a8d93',width:i%2?6:2,alpha:.35});
    }
  });
  k.layer({x:235,y:885,sx:1.18,sy:.85,rot:-14},()=>{
    k.arc(0,0,448,-54,69,{stroke:'#9bd9d6',width:1.5,alpha:.43});
    k.arc(0,0,462,-38,53,{stroke:'#72a8b1',width:1.3,alpha:.3,dash:[3,10]});
  });
}

function relay(k,x,y){
  k.layer({x,y,rot:relayTilt},()=>{
    k.line([[-136,2],[136,2]],dark,18);
    k.line([[-136,0],[136,0]],'#b4d3d9',9);
    for(const d of [-1,1])solarArray(k,d*117,0,{scale:.32,rot:0,tangerine:0});
    k.rr(-54,-39,100,77,11,k.lin(0,-40,0,43,'#e1ede0','#8db6c7','#446481'),edge);
    k.rr(-51,-26,77,36,6,'#223d54',{stroke:'#8aaab9',width:3});
    k.rect(-38,-13,25,8,gold);
    k.circle(5,-9,4,'#70eee0',{alpha:.45+.55*k.p(.6,1.3)});
    k.line([[-16,39],[-23,68],[-36,75]],'#739caf',5);
    k.line([[30,-14],[70,-34]],dark,20);
    k.line([[30,-14],[70,-34]],'#a5b9c2',11);
    k.layer({x:dishX,y:dishY,rot:dishTilt},()=>{
      const c=k.ctx;
      c.beginPath();c.moveTo(1,-48);c.quadraticCurveTo(-61,1,1,48);
      c.quadraticCurveTo(16,1,1,-48);k.ink('#d6e6db',edge);
      k.ellipse(3,0,11,43,'#518598',{stroke:ice,width:2});
      k.line([[2,0],[feedX,0]],'#dae9dc',4);
      k.circle(feedX,0,6,gold,{stroke:dark,width:2});
    });
  });
}

function projection(k,x,y){
  const scan=k.p(1.05,3.15,'inOut'),hold=k.p(2.9,3.45);
  if(!scan)return;
  const aperture=[x+feedOffset[0],y+feedOffset[1]],left=567,right=1155,top=198,bottom=448;
  const beam=k.lin(aperture[0],aperture[1],right,bottom,'#a6fff4e0','#63eee966','#79d9ff13');
  k.poly([aperture,[left,top],[right,top+26],[right,bottom],[left,bottom]],beam,{alpha:scan*.64});
  for(let i=0;i<5;i++){
    const u=(k.t*.7+i/5)%1,cx=k.mix(aperture[0],left+50,u),cy=k.mix(aperture[1],329,u);
    k.line([[cx,cy-u*100],[cx+u*23,cy],[cx,cy+u*108]],ice,2,{alpha:scan*(1-u)*.7});
  }
  k.layer({x:861,y:322,alpha:k.p(1.44,2.06),scale:.94+.06*scan},()=>{
    k.rr(-310,-137,620,274,32,'#3bdae226',{stroke:'#6cbfc3',width:2});
    k.rr(-291,-118,582,236,21,'#0a223cec',{stroke:ice,width:3});
    for(let i=-107;i<116;i+=6)k.line([[-282,i],[282,i]],'#b1edcf',1,{alpha:.075});
    k.line([[-288,-75],[-288,-97],[-266,-115],[-232,-115]],gold,3);
    k.line([[288,75],[288,97],[266,115],[232,115]],gold,3);
    k.layer({clip:[-280,-111,560,222*scan]},()=>{
      k.text('RizzTV',0,44,{size:147,font:'Inter',weight:900,italic:true,tracking:-6,
        fill:k.lin(0,-62,0,59,'#fff7cf',gold,'#fbbd64'),stroke:'#02192b',width:9});
      k.line([[-204,69],[155,69],[211,50]],ice,4);
      k.star(227,-55,18,ice,{points:4,inner:.21});
    });
    if(scan<1)k.line([[-282,-111+222*scan],[282,-111+222*scan]],ice,3,{alpha:.85});
    k.circle(271,-97,4,gold);
  });
  k.text('NOW BROADCASTING',859,505,{size:26,font:'DejaVu Sans Mono',tracking:5,fill:ice,alpha:hold});
}

export default defineFilm({
  id:'bumper-space-broadcast',title:'Space Broadcast',tagline:'Now broadcasting beyond the horizon.',
  format:'bumper',seconds,editorial:{mode:'fiction'},
  draw(k){
    orbit(k);
    const x=k.tween(0,2.6,240,326,'out')+Math.sin(k.t*1.5)*5;
    const y=k.tween(0,2.6,347,345,'out')+Math.sin(k.t*1.17)*6;
    projection(k,x,y);
    relay(k,x,y);
    k.line([[66,93],[180,93],[203,117]],'#9ad4d6',2,{alpha:.6});
    k.text('ORBITAL RELAY / 01',67,81,{align:'left',size:22,font:'DejaVu Sans Mono',tracking:2,fill:'#b5d9dc'});
    k.text('FICTION · SYNTHETIC',67,656,{align:'left',size:18,small:true,tracking:2,fill:'#cde7df'});
  },
  sound(s){
    s.music({bpm:120,chords:'Dm7 Bbmaj7 Gm7 Dm7',beatsPerChord:4,
      drums:{kick:'X.......x.......',hat:'..x...x...x...x.'},drumGain:.24,drumTo:4.5,
      parts:[
        {voice:'pad',pattern:'x...............',octave:3,length:16,gain:.62},
        {voice:'bass',mode:'root',pattern:'x.....x...x.....',octave:2,length:3,gain:.31,to:4.5},
        {voice:'chip',mode:'arp',pattern:'...x.x.....x....',octave:4,length:1,gain:.16,to:3.1}
      ],
      melody:[{voice:'bell',at:2.5,notes:'A4:2 D5:2 F5:2 E5:2 D5+A5:28',gain:.57}]},
    {to:seconds,gain:.59,fadeOut:.28});
    s.q('station_channel_switch',.67,{gain:.22,pan:-.45,rate:1.22});
    s.q('commercial_whoosh_in',1.05,{gain:.38,pan:.13,rate:.65});
    s.q('commercial_sparkle',3.12,{gain:.31,pan:.44,rate:1.16});
  }
});
