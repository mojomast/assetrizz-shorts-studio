import {defineFilm,clamp,rnd,TAU} from '../cine.mjs';
import {place} from '../../assets/index.mjs';

const seconds=8.5;
const ding=5.93;
const ink='#523a56',cream='#fff4d2',berry='#a62f60',mint='#82cdb8';

function house(k,x,y,wall,roof,flip=false){
  k.layer({x,y,sx:flip?-1:1},()=>{
    k.rect(-96,-134,192,134,wall);
    k.rect(42,-176,28,64,roof);
    k.poly([[-115,-130],[-23,-197],[111,-130]],roof);
    k.line([[-108,-125],[104,-125]],'#fff0cf',7);
    k.rr(-72,-99,65,52,4,'#fff4de');
    k.rr(-66,-93,53,40,3,'#80aaa8');
    k.line([[-40,-94],[-40,-53]],'#fff4de',3);
    k.line([[-66,-73],[-13,-73]],'#fff4de',3);
    k.rr(32,-88,38,88,5,'#fff4de');
    k.rr(37,-82,28,82,3,roof);
    k.circle(43,-39,2.5,'#ffe38f');
    for(let i=0;i<7;i++)k.line([[-92,-18-i*14],[-79,-18-i*14]],'#ffffff56',2);
  });
}

function street(k){
  const pan=k.t*19;
  k.bg(k.lin(0,0,0,475,'#76c9cd','#c9efd9','#fff1ce'));
  k.circle(1055,139,78,k.rad(1055,139,78,'#fffac7b0','#fff7ca00'));
  k.circle(1055,139,47,'#ffe49d');
  for(const [x,y,scale] of [[127,120,.44],[613,74,.61],[796,198,.39],[1239,117,.49]]){
    place(k,'prop.printed-cloud',x-pan*.36,y,{scale,alpha:.74});
  }
  k.ellipse(331-pan*.58,406,570,151,'#a7d7af');
  k.ellipse(1111-pan*.58,420,610,173,'#a0ccac');
  k.rect(0,414,1280,72,'#a0bf91');
  for(let i=0;i<6;i++){
    const x=i*255+56-pan;
    house(k,x,435,['#efd1b6','#f2e0a8','#d5dfcf'][i%3],['#cd8a91','#a585a0','#8bacaa'][i%3],i%2===0);
    k.ellipse(x+108,392,28,54,'#83af94');
    k.rect(x+105,411,6,26,'#8e8471');
    for(let j=0;j<5;j++)k.ellipse(x+61+j*16,435,14,13+j%3*4,'#86ac89');
  }
  k.rect(0,451,1280,23,'#ffedce');
  k.line([[0,473],[1280,473]],'#b3a6a1',5);
  k.rect(0,476,1280,244,k.lin(0,476,0,720,'#a59fac','#7f7a96'));
  k.line([[0,491],[1280,491]],'#c4b8b4',3);
  for(let i=-1;i<9;i++){
    const x=i*210-pan*1.8;
    k.rr(x,588,122,6,3,'#fff1cb94');
  }
  k.rect(0,669,1280,54,'#fae4c6');
  k.rect(0,669,1280,7,'#695e76');
  k.rect(0,699,1280,21,'#a3c09b');
  for(let i=0;i<160;i++){
    const x=(rnd(i,1)*1320+1320-pan*1.8)%1320,y=478+rnd(i,3)*189;
    k.ellipse(x,y,1+rnd(i,4)*3,1,'#fff4d751');
  }
}

function topper(k){
  k.rr(176,-12,127,20,7,berry,{stroke:ink,width:4});
  k.layer({x:242,y:-9,rot:k.wave(1.8)*2.8},()=>{
    k.poly([[-37,-82],[40,-82],[0,1]],'#e7a354',{stroke:ink,width:4});
    k.layer({clip(c){c.moveTo(-35,-81);c.lineTo(38,-81);c.lineTo(0,-2);c.closePath()}},()=>{
      for(let i=-2;i<3;i++){
        k.line([[i*17-24,-87],[i*17+32,-13]],'#a96747',2);
        k.line([[i*17+24,-87],[i*17-32,-13]],'#ffca74',2);
      }
    });
    k.rr(-48,-104,96,29,14,'#f4a5ae',{stroke:ink,width:4});
    k.ellipse(-3,-115,39,29,'#f4a5ae');
    k.ellipse(-12,-122,24,12,'#ffe1c7a8');
    k.line([[3,-147],[7,-160],[19,-164]],ink,3);
    k.circle(0,-145,10,'#c84067',{stroke:ink,width:3});
    k.circle(-2,-148,2.6,'#fff4d2');
  });
  k.line([[557,10],[557,-63]],ink,4);
  const flutter=k.wave(3.2);
  k.poly([[559,-61],[590,-57+flutter*3],[624,-65+flutter*6],[600,-37+flutter*4],[559,-41]],
    '#e76083',{stroke:ink,width:2.5});
}

function wheel(k,x,angle){
  k.circle(x,228,55,ink);
  k.circle(x,228,46,'#302e48');
  k.circle(x,228,33,'#fcebd1',{stroke:'#a494a0',width:3});
  k.layer({x,y:228,rot:angle},()=>{
    k.circle(0,0,24,'#b3d6c2',{stroke:ink,width:2});
    for(let i=0;i<6;i++){
      const a=i*TAU/6;
      k.circle(15*Math.cos(a),15*Math.sin(a),3.4,ink);
    }
    k.circle(0,0,6,cream,{stroke:ink,width:2});
  });
  k.arc(x,228,49,273,347,{stroke:'#826d84',width:3});
}

function truck(k,distance){
  const c=k.ctx;
  topper(k);
  c.beginPath();
  c.moveTo(17,226);c.lineTo(17,42);c.quadraticCurveTo(17,9,53,9);
  c.lineTo(557,9);c.quadraticCurveTo(585,10,602,39);
  c.lineTo(654,109);c.lineTo(701,119);c.quadraticCurveTo(735,127,735,161);
  c.lineTo(735,225);c.quadraticCurveTo(735,239,720,239);c.lineTo(35,239);
  c.quadraticCurveTo(17,237,17,226);c.closePath();
  k.ink(k.lin(0,10,0,240,cream,'#fce7bd'),{stroke:ink,width:5});
  k.rr(38,37,456,158,22,'#ffe5ba',{stroke:'#df9c99',width:3});
  k.rr(46,45,440,141,16,cream,{stroke:'#e8b3a0',width:2});
  k.text('RizzTV',267,128,{font:'DejaVu Sans',weight:900,italic:true,size:103,max:332,
    fill:berry,stroke:cream,width:5,shadow:[3,5,0,'#eda49c']});
  k.text('GOOD STUFF ON AIR',270,162,{font:'DejaVu Sans',weight:700,size:21,tracking:3,fill:ink});
  for(const x of [73,460])k.star(x,103,14,'#b85d77',{points:4,inner:.25});
  k.rr(511,29,38,181,10,'#f4d6ac',{stroke:'#b98a8d',width:2});
  k.rr(517,37,24,89,7,'#afd9cc',{stroke:ink,width:3});
  k.poly([[557,37],[575,37],[630,112],[557,112]],k.lin(556,35,626,116,'#aeddd2','#69aba9'),{stroke:ink,width:4});
  k.poly([[573,43],[605,87],[590,109],[574,109],[595,87],[564,43]],'#ecfff188');
  k.line([[554,120],[554,208],[645,208],[645,122]],'#ba9294',2);
  k.rr(565,132,27,7,3,berry);
  k.rr(643,96,24,12,4,cream,{stroke:ink,width:3});
  k.rr(22,199,708,38,10,k.lin(0,199,0,237,mint,'#57a99d'),{stroke:ink,width:3});
  k.line([[24,203],[726,203]],'#d9f5da',3);
  k.rr(715,150,19,25,6,'#fff1a6',{stroke:ink,width:3});
  k.rr(16,159,13,25,4,'#e76f87',{stroke:ink,width:3});
  k.rr(2,223,47,15,5,'#f7dfbc',{stroke:ink,width:4});
  k.rr(694,222,56,16,6,'#f7dfbc',{stroke:ink,width:4});
  wheel(k,145,distance/51*360/TAU);
  wheel(k,610,distance/51*360/TAU);
  const shine=k.p(ding,ding+.12,'out')*(1-k.p(ding+.12,ding+.53,'inOut'));
  if(shine>0)k.star(731,157,shine*30,'#fff8dc',{points:4,inner:.23});
}

export default defineFilm({
  id:'bumper-ice-cream-truck',format:'bumper',title:'Ice Cream Truck',
  tagline:'Good stuff on air.',seconds,editorial:{mode:'fiction'},
  draw(k){
    street(k);
    const u=clamp(k.t/seconds);
    const distance=910*(1-(1-u)**2.35);
    const x=-575+distance;
    k.ellipse(x+395,556,378,28,'#51415c49');
    k.ellipse(x+407,551,321,17,'#51415c5b');
    k.layer({x,y:272+k.wave(2.2)*2*(1-u)},()=>truck(k,distance));
    k.vignette(.22,'82,52,79');
    k.text('FICTION · SYNTHETIC',42,682,{align:'left',size:20,tracking:2,stroke:'#11151e',width:5});
  },
  sound(s){
    s.bed('wind_breeze',0,seconds,.11);
    s.q('truck_rev',.05,{gain:.10,pan:-.55,rate:1.35});
    s.q('truck_rev',2.4,{gain:.075,pan:.18,rate:1.15,fadeOut:.6});
    s.q('microwave_ding',ding,{gain:.15,pan:.22,rate:1.52});
    s.music({
      bpm:132,swing:.12,chords:'F Dm Bb C F',
      parts:[
        {voice:'pluck',mode:'fifth',octave:3,pattern:'x...x...x...x...',gain:.34,to:6.35},
        {voice:'marimba',mode:'chord',octave:4,pattern:'..x...x...x...x.',gain:.23,to:6.35}
      ],
      melody:[
        {voice:'bell',notes:'A5:2 C6:2 F6:4 E6:2 C6:2 A5:4 G5:2 A5:2 D6:6 A5:2 F5:4 Bb5:2 D6:2 G6:4 F6:2 D6:2 Bb5:4 G5:2 Bb5:2 C6:4 E6:2 G6:2 E6:4',gain:.64,pan:-.12},
        {voice:'bell',at:60/132*16,notes:'C6:2 A5:2 F5+F6:8',gain:.67,pan:.13},
        {voice:'pluck',at:60/132*17,notes:'F3+A3+C4:8',gain:.44}
      ]
    },{gain:.67,fadeOut:.36});
  }
});
