import {defineAd} from '../kit.mjs';

const INK='#142630',PANEL='#203844',ICE='#d4ebed',BLUE='#8eb6bf',GOLD='#ffc765';
const DISPLAY={font:'Liberation Sans Narrow',weight:700,fill:ICE,align:'left'};
const DATA={font:'DejaVu Sans Mono',weight:700,fill:BLUE,align:'left'};
const BOLT=[[-6,-42],[27,-42],[9,-9],[34,-9],[-20,48],[-9,8],[-32,8]];

function bolt(k,x,y,s,fill=GOLD){
  k.layer({x,y,scale:s},()=>k.poly(BOLT,fill));
}

function station(k){
  k.bg(INK);
  k.rect(0,666,1280,54,'#0d1c25');
  k.line([[48,62],[1232,62]],BLUE,2,{alpha:.5});
  k.line([[48,665],[1232,665]],BLUE,2,{alpha:.5});
  for(let i=0;i<32;i++)k.rect(49+i*38,673,1,i%4===0?19:10,BLUE,{alpha:.45});
  k.circle(1205,35,7,GOLD);
  k.text('BEVERAGE WEATHER',1185,42,{...DATA,size:20,fill:ICE,align:'right'});
}

function can(k,x,y,s,{rot=0,opened=0}={}){
  k.layer({x,y,scale:s,rot},()=>{
    const c=k.ctx;
    c.beginPath();
    c.moveTo(-84,-177);c.quadraticCurveTo(-103,-160,-105,-133);
    c.lineTo(-105,146);c.quadraticCurveTo(-104,175,-80,184);
    c.bezierCurveTo(-50,205,50,205,80,184);c.quadraticCurveTo(104,176,105,146);
    c.lineTo(105,-133);c.quadraticCurveTo(103,-161,84,-177);c.closePath();
    k.ink(k.lin(-107,0,107,0,'#33525e','#7ca1a9','#365665','#173541','#4a6b73','#142630'),{stroke:'#0d1c25',width:5});
    k.layer({clip:q=>{
      q.moveTo(-106,-123);q.quadraticCurveTo(0,-103,106,-123);
      q.lineTo(106,140);q.quadraticCurveTo(0,166,-106,140);q.closePath();
    }},()=>{
      k.rect(-105,-125,210,290,k.lin(-105,0,105,0,'#b56a31',GOLD,'#efaa55','#a05630'));
      for(let i=0;i<12;i++)k.line([[-106,13+i*14],[106,-82+i*14]],'#14263044',1.5);
      k.poly([[-112,1],[110,-68],[110,82],[-112,153]],INK);
      k.line([[-112,12],[110,-57]],GOLD,2);
      k.line([[-112,140],[110,71]],GOLD,2);
      bolt(k,0,38,1);
      k.text('THUNDER',0,-52,{...DISPLAY,fill:INK,align:'center',size:31,rot:-17,small:true});
      k.text('BREW COLA',0,141,{...DISPLAY,fill:INK,align:'center',size:23,rot:-18,small:true});
      k.rect(-78,-142,11,308,'#ffffff25');
    });
    k.ellipse(0,-181,88,21,k.lin(0,-202,0,-160,'#e4f2ed','#517584'),{stroke:INK,width:4});
    k.ellipse(0,-182,75,14,'#6d949d',{stroke:ICE,width:2});
    k.ellipse(-34,-182,23,7,opened>.28?'#142630':'#587f89',{stroke:'#365665',width:2});
    k.layer({x:0,y:-181-opened*8,rot:-34*opened},()=>{
      k.rr(-12,-6,52,12,6,ICE,{stroke:'#365665',width:2});
      k.ellipse(26,0,8,3,'#456874');
    });
    k.line([[-81,177],[-58,184],[0,190],[58,184],[81,177]],BLUE,3);
  });
}

function radar(k,x,y,r){
  k.layer({x,y,clip:c=>c.arc(0,0,r,0,Math.PI*2)},()=>{
    k.circle(0,0,r,PANEL);
    for(let i=-6;i<=6;i++){
      k.line([[i*40,-r],[i*40,r]],'#8eb6bf26',1);
      k.line([[-r,i*40],[r,i*40]],'#8eb6bf26',1);
    }
    for(let i=1;i<=4;i++)k.circle(0,0,r*i/4,null,{stroke:'#8eb6bf82',width:2});
    k.poly([[-214,48],[-161,42],[-124,9],[-76,26],[-27,2],[14,29],[85,16],[118,-14],[219,-29]],
      null,{stroke:BLUE,width:2,dash:[4,9],alpha:.65});
    k.layer({rot:k.t*57},()=>{
      for(let i=0;i<10;i++){
        const a=(i-9)*.069,b=a+.073;
        k.poly([[0,0],[r*Math.cos(a),r*Math.sin(a)],[r*Math.cos(b),r*Math.sin(b)]],GOLD,{alpha:.018+i*.014});
      }
      k.line([[0,0],[r,0]],GOLD,2,{alpha:.65});
    });
    const hit=k.p(.28,1.4,'out');
    k.circle(37,-36,63*hit,'#ffc76533');
    k.circle(37,-36,39*hit,'#ffc76555');
    bolt(k,37,-34,.66*hit);
  });
  k.circle(x,y,r,null,{stroke:BLUE,width:3});
}

function title(k,text,y,start,size=96,fill=ICE){
  k.kinetic(text,72,y,{...DISPLAY,fill,size,start,stagger:.08,style:'rise',dur:.36,maxWidth:645});
}

function forecast(k){
  radar(k,911,362,239);
  title(k,'Incoming:',323,.02,117);
  title(k,'cola.',455,.63,129,GOLD);
  for(const [x,y] of [[677,112],[1142,112],[677,598],[1142,598]]){
    k.line([[x-8,y],[x+8,y]],BLUE,2);k.line([[x,y-8],[x,y+8]],BLUE,2);
  }
}

function signal(k,x,y,from,side){
  for(let i=0;i<3;i++){
    const p=k.p(from+i*.15,from+.9+i*.15,'out'),r=114+p*(43+i*28);
    if(p>0)k.arc(x,y,r,side>0?48:228,side>0?133:313,{stroke:GOLD,width:5-i,alpha:(1-p)*.75});
  }
}

function studio(k){
  k.rr(659,100,535,528,14,PANEL,{stroke:'#8eb6bf60',width:2});
  for(let i=0;i<9;i++)k.line([[678,129+i*59],[1176,129+i*59]],'#8eb6bf2a',1);
  const open=k.p(8.12,8.42,'back');
  const rumble=k.keys([[2.5,0],[3.04,8],[3.56,1],[4.84,0],[5.12,10],[6.16,0],[7,0]]);
  const x=926+rumble*Math.sin(k.t*69),y=363+rumble*Math.cos(k.t*53);
  k.ellipse(926,594,145,19,'#14263099');
  can(k,x,y,1.05+k.tween(2.5,3.1,-.14,0,'back'),{rot:-7+rumble*.35*Math.sin(k.t*30),opened:open});
  if(k.t<8.12){
    signal(k,926,355,2.86,-1);signal(k,926,355,3.04,1);
    signal(k,926,355,5,1);signal(k,926,355,5.25,-1);
    title(k,'Thunder.',317,2.52,119,GOLD);
    title(k,'Still sealed.',443,5,98);
    const strength=rumble*4;
    k.line(Array.from({length:100},(_,i)=>[
      74+i*4.6,565+(3+strength*Math.sin(i*Math.PI/99)**2)*Math.sin(i*1.7-k.t*17),
    ]),BLUE,2,{alpha:.65});
  }else{
    title(k,'psst.',428,8.16,142,BLUE);
    for(let i=0;i<5;i++){
      const p=k.p(8.12+i*.035,8.57+i*.08,'out');
      k.circle(866+i*6+p*(i-2)*9,179-p*(22+i*9),(1-p)*(3+i%2),ICE);
    }
  }
}

function end(k){
  k.poly([[805,64],[1280,64],[1280,664],[617,664]],PANEL);
  for(let i=0;i<16;i++)k.line([[834+i*22,82],[671+i*37,643]],'#8eb6bf26',2);
  k.ellipse(989,599,190,22,'#14263099');
  can(k,978,365+4*k.wave(.45),1.18*k.tween(10,10.5,.83,1,'back'),{rot:9});
  k.rr(72,148,110,155,10,GOLD);
  bolt(k,127,225,.97,INK);
  k.kinetic('THUNDERBREW',210,241,{...DISPLAY,size:81,fill:GOLD,start:10,style:'pop',maxWidth:555});
  k.kinetic('COLA',214,292,{...DATA,size:32,tracking:10,fill:ICE,start:10.27,style:'rise'});
  k.line([[72,325],[730,325]],BLUE,2);
  k.kinetic('Hear it. Then open it.',72,394,{...DATA,size:36,fill:ICE,start:10.55,style:'rise'});
  k.rect(72,463,566*k.p(11.34,11.68,'out'),76,GOLD);
  k.kinetic('Six-pack. Whole zip code.',93,513,{...DISPLAY,size:41,fill:INK,start:11.55,style:'rise'});
  k.legal('Do not store near a picnic you intend to finish.',{fill:ICE,y:702});
}

export default defineAd({
  id:'ad-thunderbrew-cola',title:'ThunderBrew Cola',tagline:'Hear it. Then open it.',seconds:15,
  draw(k){
    station(k);
    if(k.on(0,2.5))forecast(k);else if(k.on(2.5,10))studio(k);else end(k);
  },
  sound(s){
    s.music({bpm:120,chords:'Dm Bb Gm A',drums:{kick:'x.......',tom:'............x.xx',hat:'..x...x.'},drumGain:.46,
      parts:[{voice:'sub',mode:'root',octave:2,pattern:'x...x...x...x...',length:3,gain:.6}],
      melody:[{voice:'chip',notes:'D5:1 -:1 A4:1 -:1 F5:3 -:3 E5:1 D5:5 | G4:1 -:1 Bb4:1 -:1 C#5:4 -:8',gain:.23,loop:true}]},{to:8,gain:.52});
    s.q('thunder_roll',2.82,{gain:.36,to:4.74,pan:-.3,fadeOut:.2});
    s.q('thunder_roll',4.86,{gain:.47,rate:.73,to:7.93,pan:.2,fadeOut:.22});
    s.bed('amb_studio_room',7.72,10,.19,{fadeIn:.15,fadeOut:.15});
    s.q('commercial_pop',8.13,{gain:.18,rate:1.6});
    s.q('sparkler_fizzle',8.2,{gain:.11,rate:1.8,to:8.63,fadeOut:.2});
    s.music({bpm:120,melody:[{voice:'brass',notes:'D4:2 F4:2 C5:3 -:1 A4+D5:8 -:4 D4+F4+A4:18',gain:.63},
      {voice:'bass',notes:'D2:6 A2:2 D2:8 A2:4 D2:19',gain:.46},{voice:'bell',notes:'-:12 A5:2 D6:4 -:2 F5:12',gain:.22}]},
      {from:10,gain:.64,fadeOut:.43});
    s.q('thunder_roll',11.5,{gain:.19,rate:1.2,to:14.82,fadeOut:.45});
  }
});
