import {defineAd} from '../kit.mjs';

const C={night:'#182147',wall:'#283568',blue:'#44568d',ink:'#141b39',ice:'#baf9dd',white:'#f7ffe7',peach:'#ffb595'};
const display={font:'DejaVu Sans',weight:700};
const mono={font:'DejaVu Sans Mono',weight:700};
const tagline='Find your pet. From orbit.';

function paw(k,x,y,s,fill){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(0,10,23,17,fill);
    for(const [a,b,r] of [[-24,-12,8],[-9,-25,9],[9,-25,9],[24,-12,8]])k.ellipse(a,b,r,r+3,fill);
  });
}

function lamp(k,x,y,s,on){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(0,9,122,22,'#141b395c');
    k.rr(-106,-51,212,57,27,k.lin(0,-51,0,6,C.blue,C.ink),{stroke:C.ink,width:4});
    k.rr(-93,-178,186,143,[74,74,40,40],k.lin(-75,-170,80,-42,C.white,on?C.ice:C.peach),{stroke:C.ink,width:4});
    k.rr(-76,-164,150,114,[57,57,30,30],null,{stroke:'#ffffff90',width:3});
    paw(k,0,-102,1.18,on?C.wall:C.ink);
    k.rr(-22,-29,44,12,6,on?C.ice:C.peach);
  });
}

function cat(k,x,y,s,glow,{sleep=false}={}){
  k.layer({x,y,scale:s},()=>{
    const c=k.ctx,body=glow?C.ice:C.blue,edge=glow?C.white:C.ink;
    if(glow){
      const r=262+13*k.wave(.52);
      k.circle(0,-86,r,k.rad(0,-86,r,'#baf9ddbc',[.55,'#baf9dd48'],'#baf9dd00'));
    }
    k.ellipse(27,9,145,17,'#141b3955');
    c.beginPath();c.moveTo(86,-21);c.bezierCurveTo(183,-6,172,-136+k.wave(.8)*9,129,-109+k.wave(.8)*9);
    k.ink(null,{stroke:edge,width:32});
    k.ink(null,{stroke:body,width:23});
    k.ellipse(32,-42,91,52,body,{stroke:edge,width:4});
    k.ellipse(21,-3,41,14,body,{stroke:edge,width:3});
    const headY=3*k.wave(.65);
    k.layer({y:headY},()=>{
      c.beginPath();c.moveTo(-113,-78);c.quadraticCurveTo(-126,-106,-119,-164);
      c.quadraticCurveTo(-112,-175,-75,-142);c.quadraticCurveTo(-54,-151,-26,-139);
      c.quadraticCurveTo(12,-174,17,-158);c.quadraticCurveTo(20,-125,12,-108);
      c.bezierCurveTo(48,-59,1,-33,-53,-35);c.bezierCurveTo(-102,-33,-128,-54,-113,-78);c.closePath();
      k.ink(body,{stroke:edge,width:4});
      k.poly([[-109,-151],[-85,-136],[-110,-124]],C.peach);
      k.poly([[5,-148],[8,-120],[-17,-132]],C.peach);
      const blink=k.on(2.37,2.52)||k.on(8.32,8.47)||k.on(13.86,14.01);
      for(const a of [-83,-32]){
        if(sleep||blink)k.line([[a-7,-83],[a,-80],[a+7,-84]],C.ink,3.5);
        else k.ellipse(a,-87,5.5,10,C.ink);
      }
      k.poly([[-64,-70],[-49,-70],[-56,-62]],glow?C.wall:C.peach);
      for(const a of [-1,1])for(let i=0;i<2;i++){
        const q=-56+a*43;
        k.line([[q,-67+i*8],[q+a*25,-72+i*15]],glow?C.wall:C.peach,2.3);
      }
    });
  });
}

function words(k,text,x,y,start,size,fill,maxWidth){
  k.kinetic(text,x,y,{...display,size,fill,maxWidth,align:'left',start,stagger:.07,dur:.34,style:'rise'});
}

function room(k){
  k.bg(C.night);
  k.poly([[550,0],[1280,0],[1280,522],[550,450]],C.wall);
  k.poly([[0,501],[550,450],[1280,522],[1280,720],[0,720]],C.ink);
  k.line([[550,451],[1280,523]],C.blue,4);
  k.rr(851,76,300,226,22,C.night,{stroke:C.blue,width:6});
  k.circle(1040,151,41,C.peach);
  k.circle(1059,137,40,C.night);
  k.line([[851,204],[1151,204]],C.blue,5);
  k.line([[965,77],[965,300]],C.blue,5);
  const on=k.t>=3.45,power=k.p(3.45,4.15,'out');
  if(on){
    k.poly([[700,457],[1257,270],[1280,288],[1280,550]],'#baf9dd3a',{alpha:power});
    k.poly([[688,454],[880,394],[1280,557],[1280,720],[1000,720]],'#baf9dd2e',{alpha:power});
  }
  k.rr(777,468,428,99,20,C.blue,{stroke:C.night,width:5});
  k.rr(796,450,393,65,19,on?C.peach:C.wall,{stroke:C.night,width:4});
  k.rr(575,537,186,31,5,C.blue,{stroke:C.ink,width:4});
  k.rect(597,565,17,118,C.blue);k.rect(720,565,17,118,C.blue);
  lamp(k,667,537,.75,on);
  cat(k,1010,460,1.28,on,{sleep:k.t<1.65});
  if(k.t<3){
    words(k,'Lost your cat?',64,246,.03,87,C.white,480);
    k.layer({x:80,y:419+k.wave(.6)*4,alpha:k.p(.9,1.3)},()=>{
      k.rr(0,-41,333,62,31,C.peach);
      k.text('ZIB • LAST SEEN: BED',166,0,{...mono,size:22,fill:C.ink});
    });
  }else{
    words(k,'Light the pet.',64,241,3.12,86,C.ice,470);
    words(k,'Not the room.',65,416,3.48,47,C.white,468);
    k.ring(667,495,3.45,{color:C.ice,r:110,dur:.65});
  }
}

function roof(k){
  k.bg(C.night);
  for(let i=0;i<47;i++)k.circle(k.rnd(i)*1280,70+k.rnd(i,1)*445,1+k.rnd(i,2)*2,C.white,{alpha:.26+k.rnd(i,3)*.46});
  const q=k.p(6,6.7,'out'),x=932,y=439;
  for(let i=0;i<3;i++){
    const a=58+186*i,b=541+24*(i%2),lit=k.p(6.57+i*.19,6.8+i*.19,'out');
    k.poly([[a,b],[a+75,b-55],[a+150,b]],C.wall,{stroke:C.blue,width:3});
    k.rect(a+15,b,120,663-b,C.ink,{stroke:C.blue,width:3});
    for(const u of [a+37,a+88])k.rr(u,b+20,25,28,4,C.ice,{alpha:lit*.54});
  }
  k.poly([[x-36,y],[694,-110],[1202,-110],[x+32,y]],k.lin(0,-30,0,y,'#baf9dd10','#baf9dd96'),{alpha:q});
  k.poly([[644,511],[944,358],[1230,511]],C.wall,{stroke:C.peach,width:5});
  k.rr(705,511,462,151,6,C.wall,{stroke:C.blue,width:5});
  for(const a of [771,990])k.rr(a,541,109,72,9,C.ice,{stroke:C.blue,width:6,alpha:.78});
  k.line([[26,664],[1254,664]],C.blue,4);
  cat(k,x,y,.63,true);
  words(k,'Too late.',67,260,6.16,108,C.peach,550);
  words(k,'There goes the block.',69,364,6.86,43,C.white,565);
}

function satellite(k,x,y,s,rot){
  k.layer({x,y,scale:s,rot},()=>{
    k.rect(-136,-18,272,36,C.blue,{stroke:C.ice,width:3});
    for(let i=0;i<12;i++)k.line([[-121+i*22,-15],[-121+i*22,15]],C.ice,1,{alpha:.65});
    k.rr(-39,-32,78,66,11,C.peach,{stroke:C.ink,width:4});
    k.line([[0,-28],[18,-60]],C.white,5);
    k.ellipse(20,-61,23,8,C.ice);
  });
}

function orbit(k){
  k.bg(C.ink);
  const drift=k.tween(9,11,0,-53,'inOut');
  for(let i=0;i<62;i++)k.circle(k.rnd(i)*1310+drift*.3,k.rnd(i,1)*720,1+k.rnd(i,2)*2,C.white,{alpha:.22+k.rnd(i,3)*.65});
  const x=1025+drift,y=664;
  k.circle(x,y,299,C.wall,{stroke:C.ice,width:4});
  k.layer({clip:c=>c.arc(x,y,296,0,Math.PI*2)},()=>{
    k.poly([[x-230,575],[x-170,484],[x-96,501],[x-44,449],[x+36,487],[x-2,530],[x+51,567],[x+18,649],[x-129,640]],C.blue);
    for(let i=0;i<5;i++)k.ellipse(x,y,302,42+i*57,null,{stroke:'#baf9dd30',width:2});
    k.ellipse(x,y,132,299,null,{stroke:'#baf9dd30',width:2});
  });
  k.line([[x-21,484],[x-5,287]],C.ice,3,{dash:[7,8],alpha:.65});
  k.circle(x-21,484,51,k.rad(x-21,484,51,C.ice,'#baf9dd00'));
  paw(k,x-21,483,.57,C.white);
  const sy=261+k.wave(.45)*13;
  satellite(k,x,sy,.79,-13+k.wave(.4)*6);
  k.ring(x,sy,9.6,{color:C.ice,r:160,dur:.85});
  words(k,'Orbit says hi.',65,275,9.09,80,C.ice,670);
}

function end(k){
  k.bg(C.peach);
  k.rect(28,53,1224,623,null,{stroke:C.ink,width:2});
  k.circle(973,340,258,C.night);
  for(let i=0;i<4;i++)k.circle(973,340,270+i*11,null,{stroke:'#18214740',width:2});
  cat(k,1003,428,1.13,true);
  lamp(k,793,546,.86,true);
  const p=k.p(11.14,11.53,'back');
  k.layer({x:71,y:205,alpha:p,sx:p},()=>{
    k.rr(0,0,576,133,66,C.night);
    paw(k,65,71,.99,C.ice);
    k.text('GlowPaw',325,96,{...display,size:85,fill:C.ice,max:444});
  });
  words(k,tagline,76,426,11.58,35,C.ink,570);
  const a=k.p(12.85,13.14,'out');
  k.layer({x:75,y:504+24*(1-a),alpha:a},()=>{
    k.rr(0,0,513,69,8,C.ice,{stroke:C.ink,width:3});
    k.text('Satellite sold separately.',20,43,{...mono,size:26,align:'left',fill:C.ink});
  });
  satellite(k,1100,k.tween(12.7,13.4,68,163,'back')+5*k.wave(.5),.55,-16);
  k.legal('Zib has not consented to be a landmark.',{y:700,size:19,fill:C.ink});
}

export default defineAd({
  id:'ad-glowpaw-pet-lamp',title:'GlowPaw',tagline,seconds:15,editorial:{mode:'fiction'},
  draw(k){
    if(k.t<6)room(k);
    else if(k.t<9)roof(k);
    else if(k.t<11)orbit(k);
    else end(k);
    k.wipe(6,{type:'slide',color:C.wall,dur:.36});
    k.wipe(9,{type:'bars',colors:[C.wall,C.night],dur:.34});
    k.wipe(11,{type:'slide',color:C.peach,dur:.36});
  },
  sound(s){
    s.music({bpm:120,chords:'Abmaj7 Fm7 Dbmaj7 Eb6',drums:{snap:'....x.......x...',hat:'..-...-...-...-.'},
      parts:[{voice:'pad',octave:3,pattern:'x...............',length:15,gain:.36}],
      melody:[{voice:'bell',notes:'C5:3 Ab4:3 Eb5:2 -:4 G5:2 Eb5:2 F5:4 C5:4 Ab4:2 Eb5:6',loop:true}]},
    {to:10.92,gain:.52});
    s.music({bpm:120,chords:'Ab',melody:[
      {voice:'bell',notes:'Ab4:3 C5:2 Eb5:3 G5:4 Ab5:14'},
      {voice:'pad',notes:'Ab3+C4+Eb4:30',gain:.36}]},
    {from:11,to:15,gain:.54,fadeOut:.65});
    s.q('commercial_pop',1.04,{gain:.2,rate:.74});
    s.q('light_switch',3.45,{gain:.45});
    s.q('commercial_sparkle',3.48,{gain:.22});
    s.q('whoosh_fast',5.85,{gain:.2});
    s.q('sonar_ping',9.61,{gain:.25,rate:1.45});
    s.q('commercial_pop',12.93,{gain:.31,rate:1.38});
  }
});
