import {defineAd} from '../kit.mjs';

const PAPER='#f1e6d1', INK='#302634', RUST='#973b2c', ORANGE='#ef8451', STEEL='#b0a3aa';
const DISPLAY='Liberation Sans Narrow', MONO='DejaVu Sans Mono';
const TAG='Never drift out of small talk.';
const DROP=4.5, BOLTS=[5,5.5], END=11;

function heading(k,lines,from){
  lines.forEach((line,i)=>k.layer({x:72,y:267+i*104+k.tween(from+i*.09,from+.32+i*.09,25,0,'back'),
    alpha:k.p(from+i*.09,from+.2+i*.09)},()=>{
    k.text(line,0,0,{font:DISPLAY,size:109,weight:700,align:'left',fill:INK,max:502});
  }));
}

function border(k,step){
  k.bg(PAPER);
  for(let i=0;i<144;i++){
    k.rect(24+k.rnd(i,1)*1230,52+k.rnd(i,2)*643,1+k.rnd(i,3)*3,1,'#30263420');
  }
  k.line([[48,92],[48,653],[1232,653],[1232,68],[48,68],[48,78]],INK,2);
  for(let i=0;i<3;i++){
    k.rect(72+52*i,600,43,7,i===step?RUST:'#30263442');
  }
}

function floor(k,y){
  k.rect(0,y,584,604-y,'#a8959b');
  for(let x=-80;x<584;x+=32)k.line([[x,y+32],[x+27,y+5]],'#30263455',2);
  k.line([[0,y],[584,y]],INK,5);
}

function bolt(k,x,y,scale=1){
  k.layer({x,y,scale},()=>{
    k.rect(-8,-5,16,28,INK);
    for(let i=0;i<3;i++)k.line([[-7,5+i*6],[7,2+i*6]],STEEL,2);
    k.poly([[-19,-8],[-11,-17],[11,-17],[19,-8],[15,0],[-15,0]],STEEL,{stroke:INK,width:3});
    k.line([[-10,-9],[10,-9]],PAPER,3);
  });
}

function sockPath(c){
  c.moveTo(-79,-212);c.lineTo(27,-212);c.lineTo(28,-103);
  c.bezierCurveTo(27,-78,56,-72,99,-66);
  c.bezierCurveTo(152,-61,166,-15,138,-6);
  c.bezierCurveTo(83,7,-27,11,-68,-5);
  c.bezierCurveTo(-107,-20,-79,-74,-79,-110);c.closePath();
}

function sock(k,x,y,scale,rot=0){
  k.layer({x,y,scale,rot},()=>{
    const c=k.ctx;
    c.beginPath();sockPath(c);k.ink(k.lin(-94,0,153,0,RUST,ORANGE,RUST),{stroke:INK,width:5});
    k.layer({clip:sockPath},()=>{
      for(let j=0;j<13;j++)for(let i=0;i<17;i++){
        const x=-90+i*15+(j%2)*7,y=-195+j*16;
        k.line([[x-4,y-2],[x,y+3],[x+4,y-2]],'#30263438',1.8);
      }
      k.rect(-88,-212,130,28,INK);
      k.rect(-88,-194,130,5,PAPER);
      k.ellipse(-85,-29,40,42,RUST,{stroke:INK,width:3});
      k.ellipse(147,-19,44,44,ORANGE,{stroke:INK,width:3});
    });
    k.rr(-105,-15,272,22,5,INK);
    k.line([[-94,-9],[155,-9]],STEEL,3);
    k.rr(-59,-156,72,42,5,PAPER,{stroke:INK,width:3});
    k.poly([[-34,-147],[-18,-147],[-28,-134],[-18,-134],[-37,-122],[-30,-137],[-40,-137]],RUST);
    k.line([[-13,-132],[4,-132]],INK,2);
  });
}

function guest(k,x,y,{rot=0,flip=false,wave=0,weighted=false}={}){
  k.layer({x,y,rot,sx:flip?-1:1},()=>{
    k.line([[-19,-112],[-23,-54],[-32,-7]],INK,23);
    k.line([[18,-112],[21,-57],[29,-6]],INK,23);
    if(!weighted){
      k.rr(-50,-14,43,14,7,INK);k.rr(16,-14,43,14,7,INK);
    }
    k.rr(-48,-216,96,110,25,flip?RUST:ORANGE,{stroke:INK,width:4});
    k.line([[-42,-192],[-60,-148],[-71,-119]],INK,15);
    k.line([[44,-191],[67,-160-wave*16],[91,-195-wave*35]],INK,15);
    k.circle(92,-195-wave*35,10,PAPER,{stroke:INK,width:4});
    k.circle(6,-249,39,PAPER,{stroke:INK,width:5});
    k.arc(4,-255,36,260,447,{stroke:INK,width:13});
    k.circle(19,-252,3.5,INK);k.circle(32,-252,3.5,INK);
    k.arc(25,-244,8,105,235,{stroke:INK,width:2});
    if(weighted){
      sock(k,-27,-2,.24);sock(k,31,-2,.24);
      bolt(k,-45,-2,.38);bolt(k,65,-2,.38);
    }
  });
}

function panel(k,paint){
  k.rect(620,103,584,502,INK);
  k.layer({x:620,y:103,clip:[0,0,584,502]},()=>{
    k.rect(0,0,584,502,'#dac7be');
    for(let x=24;x<=584;x+=32)k.line([[x,0],[x,502]],'#30263415',1);
    for(let y=24;y<502;y+=32)k.line([[0,y],[584,y]],'#30263415',1);
    paint();
  });
  k.rect(620,103,584,502,null,{stroke:INK,width:3});
}

function reception(k,weighted){
  border(k,weighted?2:0);
  heading(k,weighted?['STAY FOR','THE WEATHER.']:['SMALL TALK.','BIG LIFT.'],weighted?8:0);
  panel(k,()=>{
    floor(k,430);
    const lift=weighted?k.keys([[8,0],[8.65,12],[9.1,-12,'back'],[9.5,0]]):
      k.keys([[0,0],[.36,7],[1.1,-84,'out'],[2,-127],[2.35,-121],[4,-340,'in']]);
    const other=weighted?k.keys([[8,0],[8.7,-7],[9.4,-149,'out'],[10,-183],[10.25,-174],[11,-390,'in']]):0;
    const x=weighted?175:200,y=430+lift;
    k.ellipse(x,434,weighted?88:Math.max(25,85+lift*.22),10,'#30263439');
    k.ellipse(421,434,Math.max(25,81+other*.22),9,'#30263439');
    if(!weighted&&k.on(.45,3.55)){
      const u=k.p(.45,1.3,'out'),a=1-k.p(3.1,3.55);
      for(let i=0;i<3;i++){
        const yy=379+i*26+lift*.52;
        k.line([[61,yy+21],[61,yy-18*u],[52,yy-8*u]],RUST,4,{alpha:a*u});
      }
    }
    guest(k,421+k.wave(.8)*3,430+other,{flip:true,wave:k.wave(1.2),rot:other*.095});
    if(weighted){
      k.layer({x,y:430,sx:1+lift*.004,sy:1+lift*.009},()=>guest(k,0,0,{wave:k.wave(.85)*.6,weighted:true}));
      for(const dx of [-45,65])k.ring(x+dx,430,9.07,{color:RUST,r:59,dur:.5,width:4});
    }else guest(k,x+lift*.13,y,{wave:k.wave(1.5)*.65,rot:lift*.09});
  });
}

function demo(k){
  border(k,1);
  heading(k,['BOLTS RIGHT','IN.'],4);
  panel(k,()=>{
    const fall=k.keys([[4,-530],[4.17,-535],[DROP,0,'in'],[4.64,-12,'out'],[4.85,0,'out']]);
    const shake=k.on(DROP,DROP+.28)?7*k.wave(12)*(1-k.p(DROP,DROP+.28,'linear')):0;
    k.layer({x:shake,y:0},()=>{
      floor(k,378);
      k.ellipse(294,382,220,21,'#30263444');
      sock(k,263,365+fall,1.28,k.tween(4,DROP,-15,0,'in'));
      BOLTS.forEach((at,i)=>{
        const x=i?475:128,travel=k.keys([[at-.25,-420],[at,0,'in'],[at+.08,-13],[at+.18,0]]);
        bolt(k,x,378+travel,1.18);
        k.burst(x,372,at,{color:RUST,count:8,r0:23,r1:68,width:4,dur:.35});
      });
    });
  });
}

function office(k,x,y){
  k.layer({x,y},()=>{
    k.poly([[-159,14],[151,14],[116,37],[-190,37]],STEEL,{stroke:INK,width:4});
    k.rect(-190,37,306,133,PAPER,{stroke:INK,width:4});
    k.poly([[116,37],[151,14],[151,145],[116,170]],RUST,{stroke:INK,width:4});
    for(let row=0;row<2;row++)for(let col=0;col<4;col++){
      const wx=-173+col*71,wy=54+row*53;
      k.rect(wx,wy,54,38,INK);
      k.line([[wx+27,wy],[wx+27,wy+38]],STEEL,2);
      k.line([[wx,wy+19],[wx+54,wy+19]],STEEL,2);
    }
  });
}

function endCard(k){
  k.bg(INK);
  k.rect(49,70,1182,581,null,{stroke:ORANGE,width:2});
  k.poly([[777,71],[1230,71],[1230,650],[698,650]],RUST);
  for(let x=801;x<1230;x+=25)k.rect(x,72,1,577,'#f1e6d118');
  const reveal=k.p(END,END+.38,'back');
  k.layer({x:82,y:174+k.tween(END,END+.38,45,0,'back'),alpha:reveal},()=>{
    k.rect(0,0,570,199,PAPER);
    k.rect(0,0,570,9,ORANGE);
    k.text('GRAVITY',66,96,{size:111,font:DISPLAY,weight:700,fill:INK,align:'left',max:414});
    k.text('SOCKS',69,177,{size:99,font:DISPLAY,weight:700,fill:RUST,align:'left',max:414});
    bolt(k,532,44,.86);bolt(k,532,161,.86);
    k.rect(18,28,13,143,RUST);
  });
  k.layer({alpha:k.p(11.25,11.53)},()=>{
    k.text(TAG,84,445,{font:DISPLAY,size:49,weight:700,fill:PAPER,align:'left',max:585});
  });
  const up=k.keys([[11,0],[12.35,0],[12.65,8],[13.14,-94,'out'],[13.4,-77,'back'],[15,-81]]);
  k.layer({x:974,y:468+up,rot:k.tween(12.7,13.4,0,-5,'out')},()=>{
    office(k,24,0);
    sock(k,9,12,1.05);
    bolt(k,-96,20);bolt(k,164,20);
  });
  k.layer({x:85,y:554+k.tween(12.95,13.27,14,0,'back'),alpha:k.p(12.95,13.18)},()=>{
    k.rr(0,-40,397,58,5,ORANGE);
    k.text('Office sold separately.',20,0,{font:MONO,size:27,weight:700,fill:INK,align:'left'});
  });
  k.legal('Check with your landlord before putting on socks.',{y:688,size:18,fill:PAPER,font:MONO});
}

export default defineAd({
  id:'gravity-socks',title:'Gravity Socks',tagline:TAG,seconds:15,cast:{},
  draw(k){
    if(k.t<4)reception(k,false);
    else if(k.t<8)demo(k);
    else if(k.t<END)reception(k,true);
    else endCard(k);
  },
  sound(s){
    s.music({bpm:120,chords:'Fm Db Ab Eb Fm',drums:{kick:'x.....x.x.......',wood:'....x.......x...',hat:'..x...x.'},
      parts:[{voice:'bass',mode:'root',octave:2,pattern:'x..x..x.',length:2,gain:.52}],
      melody:[{voice:'marimba',notes:'F4:2 Ab4:2 C5:3 -:1 Ab4:2 F4:2 Eb4:2 -:2',loop:true,gain:.35}]},
    {from:0,to:10.8,gain:.58,fadeOut:.15});
    s.music({bpm:120,chords:'F',melody:[
      {voice:'brass',notes:'F4:2 A4:2 C5:3 F5:11',gain:.46},
      {voice:'pad',notes:'F3+A3+C4:31',gain:.32}
    ]},{from:END,to:15,gain:.55,fadeOut:.38});
    s.q('whoosh_slow',.45,{gain:.22,rate:.87});
    s.q('impact_thud',DROP,{gain:.57});
    BOLTS.forEach((at,i)=>s.q('impact_metal_clang',at,{gain:.38,rate:1.32-i*.27,pan:i?.34:-.34,to:at+.6}));
    s.q('commercial_pop',8,{gain:.31});
    s.q('whoosh_fast',9.4,{gain:.24});
    s.q('drawer_metal',12.66,{gain:.39,rate:.81});
    s.q('sub_drop',13.1,{gain:.27});
  }
});
