import {defineFilm,clamp,ease,mix,rnd} from '../cine.mjs';

const seconds=8,hoots=[1.65,2.23],reveal=3.2;
const moon={x:762,y:282,r:199};
const craters=[[-94,-71,33],[-101,61,43],[-43,8,22],[41,-132,20],[89,29,51],[41,95,21],[-36,155,20],[114,-71,18]];

function sky(k){
  const t=k.t,{x,y,r}=moon;
  k.bg(k.lin(0,0,0,720,'#080e23','#1b2c4c','#142939'));
  for(let i=0;i<104;i++){
    const x=43+rnd(i,1)*1194,y=47+rnd(i,2)*420;
    const pulse=.35+.45*(.5+.5*Math.sin(t*1.9+i*11));
    k.circle(x,y,.7+rnd(i,3)*1.55,'#c4f9fc',{alpha:pulse});
  }
  for(const [x,y,q] of [[149,143,9],[1032,147,13],[1113,287,7],[445,123,7],[1018,420,7]])
    k.star(x,y,q,'#95ccd8',{points:4,inner:.21});
  const light=ease.out(clamp((t-reveal)/.8));
  k.circle(x,y,345,k.rad(x,y,345,[0,'#b7fbec6b'],[.52,'#8ed8dfa0'],[.63,'#5eabbe30'],[1,'#5eabbe00']));
  k.circle(x,y,r,k.lin(x-r,y-r,x+r,y+r,'#f5ffdb','#c4eee4','#80bbcc'));
  for(const [dx,dy,q] of craters){
    k.ellipse(x+dx,y+dy,q,q*.63,'#3f748120');
    k.ellipse(x+dx-2,y+dy-4,q*.81,q*.44,'#3f748111');
  }
  k.arc(x,y,r-3,270,389,{stroke:'#ffffe4aa',width:3});
  const drift=ease.inOut(clamp(t/(reveal+1)));
  k.layer({x:mix(73,-405,drift),y:mix(0,27,drift),alpha:mix(.82,.28,light)},()=>{
    const c=k.ctx;
    c.beginPath();
    c.moveTo(-84,251);c.bezierCurveTo(167,213,349,310,538,274);
    c.bezierCurveTo(807,222,1032,316,1243,285);
    c.bezierCurveTo(999,369,838,278,613,329);
    c.bezierCurveTo(359,387,246,281,-84,321);c.closePath();
    k.ink(k.lin(0,233,0,345,'#617d95','#29425b','#1b3049'));
  });
  k.poly([[0,566],[101,519],[171,539],[318,493],[411,544],[506,518],[648,557],[760,497],[846,532],[1003,472],[1118,532],[1280,497],[1280,720],[0,720]],'#233d54');
  k.poly([[0,593],[145,544],[219,586],[356,563],[536,604],[725,567],[855,586],[1075,532],[1280,588],[1280,720],[0,720]],'#172f43');
  for(let i=0;i<35;i++){
    const x=i*40,y=611+rnd(i,5)*55,h=23+rnd(i,6)*125;
    k.poly([[x-26,y],[x-13,y-h*.36],[x-18,y-h*.36],[x-8,y-h*.66],[x-12,y-h*.65],[x,y-h],[x+13,y-h*.63],[x+8,y-h*.64],[x+17,y-h*.35],[x+13,y-h*.35],[x+27,y]],'#102638');
  }
  k.rect(0,623,1280,97,k.lin(0,623,0,720,'#102638','#080e20'));
}

function owl(k){
  const t=k.t,c=k.ctx,x=284,y=408;
  c.beginPath();
  c.moveTo(0,477);c.bezierCurveTo(166,506,259,499,411,462);
  c.lineTo(532,427);c.lineTo(456,472);c.lineTo(504,473);
  c.bezierCurveTo(357,515,150,563,0,541);c.closePath();
  k.ink('#0a1728',{stroke:'#305667',width:2.5});
  k.line([[121,516],[73,453],[23,433]],'#102032',12);
  k.line([[94,480],[107,449],[101,419]],'#102032',7);
  const voice=hoots.reduce((a,at)=>Math.max(a,Math.sin(Math.PI*clamp((t-at)/.43))),0);
  k.layer({x,y,sy:1+voice*.073},()=>{
    k.poly([[-29,60],[-20,101],[10,90],[29,50]],'#0c192d',{stroke:'#4c7c8c',width:2});
    k.ellipse(0,34,46,56,'#101f35',{stroke:'#4c7c8c',width:3});
    k.ellipse(5,47,29,35,'#223b52');
    for(let i=0;i<3;i++)k.line([[-8,44+i*9],[3,49+i*9],[14,44+i*9]],'#4c7181',2);
    c.beginPath();
    c.moveTo(-48,-53);c.lineTo(-52,-85);c.lineTo(-23,-66);
    c.quadraticCurveTo(0,-76,23,-66);c.lineTo(52,-85);c.lineTo(48,-53);
    c.bezierCurveTo(66,-9,38,18,0,19);c.bezierCurveTo(-38,18,-66,-9,-48,-53);c.closePath();
    k.ink('#14283d',{stroke:'#73a4ac',width:3});
    const blink=[.94,5.74].reduce((a,at)=>Math.min(a,.1+.9*clamp(Math.abs(t-at)/.11)),1);
    for(const side of [-1,1]){
      k.circle(side*22,-29,24,'#2d5060');
      k.ellipse(side*21,-30,14,13*blink,'#e4ec9b');
      k.ellipse(side*21+3,-30,6,9*blink,'#0b1529');
      k.circle(side*21+5,-33,2*blink,'#f9ffe1');
      k.line([[side*37,-47],[side*14,-40]],'#91bbaa',3);
      k.arc(side*19,80,9,265,448,{stroke:'#718d92',width:4});
    }
    k.ellipse(0,-10,4+voice*4,2+voice*12,'#080f20');
    k.poly([[-8,-16],[8,-16],[0,-6+voice*2]],'#dad999');
  });
  for(const at of hoots){
    const u=clamp((t-at)/.92);
    if(u>0&&u<1)k.arc(x+57,y-15,17+ease.out(u)*147,34,139,{stroke:'#b7eee058',width:3,alpha:1-u});
  }
}

function draw(k){
  sky(k);
  owl(k);
  k.text('FICTION · SYNTHETIC',42,682,{align:'left',size:20,tracking:2,stroke:'#11151e',width:5});
  const u=ease.out(clamp((k.t-reveal)/.52));
  if(u<=0)return;
  k.layer({alpha:u},()=>{
    const y=341+17*(1-u);
    k.text('RizzTV',763,y,{size:172,font:'DejaVu Sans',weight:800,tracking:-7,max:671,
      fill:k.lin(0,y-120,0,y,'#ffffe4','#afe5db'),stroke:'#15314a',width:13,shadow:[0,5,9,'#0e1b2d']});
    k.rr(562,384,400,62,31,'#111f35',{stroke:'#79bdc3',width:2});
    k.text('AFTER DARK',762,425,{size:28,font:'DejaVu Sans',weight:700,tracking:6,fill:'#f8f4cf'});
    for(const x of [541,983])k.star(x,415,9,'#d2e8bd',{points:4,inner:.28});
  });
}

export default defineFilm({
  id:'bumper-after-dark',title:'After Dark',tagline:'Late-night viewing on RizzTV.',format:'bumper',seconds,
  editorial:{mode:'fiction'},
  draw,
  sound(s){
    s.music({bpm:75,chords:'Dm',melody:[
      {voice:'pad',notes:'D2+A2:8 D2+A2+Eb3:8 D2+A2+F3:23',gain:.49},
      {voice:'bell',notes:'A4:2 -:3 Eb5:2 -:9 F5:2 E5:2 D5+A5:16',gain:.25},
      {voice:'strings',at:reveal,notes:'D3+A3+D4+F4:21',gain:.34}
    ]},{to:seconds,gain:.41,fadeOut:.6});
    hoots.forEach((from,i)=>{
      const notes=i?'G3:3':'A3:2';
      s.music({bpm:90,melody:[
        {voice:'whistle',notes,gain:.85},
        {voice:'organ',notes,gain:.17},
        {voice:'whistle',notes,at:.19,gain:.17,pan:.42},
        {voice:'whistle',notes,at:.32,gain:.07,pan:.72}
      ]},{from,to:from+.9,gain:.22,fadeOut:.12});
    });
    s.q('wind_storm',.1,{gain:.10,to:3.12,rate:.83,fadeOut:.7});
    s.q('fabric_rustle',1.55,{gain:.11,pan:-.55});
    s.q('reverse_swell',2.4,{gain:.15,to:reveal,rate:1.83});
  }
});
