import {defineAd} from '../kit.mjs';

const INK='#193b36', MOSS='#33554b', LILAC='#cbb7ee', SHADE='#9a81bd', PAPER='#f1ece3', ZIP='#ff9c6b';
const main={font:'DejaVu Sans',weight:700};
const tech={font:'DejaVu Sans Mono',weight:700};
const title='NapPod 9000', tagline='You’re not out. You’re buffering.';

function field(k){
  k.bg(PAPER);
  for(let i=0;i<9;i++){
    const x=842+i*39+6*k.wave(.32,i*.12);
    k.line([[x,50],[x-40,129],[x-7,197],[x-94,319],[x-61,410],[x-167,585],[x-150,652]],'#193b361b',2);
  }
  k.line([[56,58],[1223,58],[1223,651],[56,651],[56,58]],INK,2);
  k.line([[56,607],[1223,607]],INK,2);
  for(let i=0;i<29;i++){
    const x=75+i*40;
    k.line([[x,607],[x,607+(i%5?8:17)]],INK,2);
  }
}

function lead(k,lines,at){
  lines.forEach((line,i)=>{
    const p=k.p(at+i*.12,at+.39+i*.12);
    k.text(line,85,291+84*i+(1-p)*38,{...main,align:'left',size:77,max:572,alpha:p,fill:INK});
  });
}

function chair(k,x,y,{scale=1,wrap=0,sleeper=false,rot=0}={}){
  k.layer({x,y,scale,rot},()=>{
    k.ellipse(10,91,166,17,'#193b3624');
    k.line([[-8,-7],[-8,60],[-116,87]],INK,17);
    k.line([[-8,60],[109,83]],INK,17);
    k.line([[-8,61],[25,92]],INK,12);
    for(const [cx,cy] of [[-116,92],[109,88],[25,96]])k.circle(cx,cy,13,MOSS,{stroke:INK,width:4});
    k.rr(-66,-314,174,250,44,MOSS,{stroke:INK,width:6});
    k.rr(-55,-301,145,223,37,'#517268');
    for(let i=0;i<6;i++)k.line([[-34,-269+i*27],[67,-269+i*27]],MOSS,2);
    k.rr(-116,-64,243,55,22,MOSS,{stroke:INK,width:6});
    k.line([[-131,-112],[-131,-58],[-106,-44]],INK,12);
    k.rr(-152,-124,69,16,8,INK);
    k.line([[143,-112],[143,-58],[117,-46]],INK,12);
    k.rr(109,-124,61,16,8,INK);
    if(!wrap)return;
    k.layer({clip:[-151,-381,302,wrap*386]},()=>{
      k.rr(-132,-375,264,371,106,LILAC,{stroke:INK,width:6});
      k.rr(-114,-356,228,332,88,SHADE);
      k.rr(-111,-361,217,334,88,LILAC);
      k.rr(-75,-341,150,125,53,INK);
      if(sleeper){
        k.circle(0,-280,43,'#e9b38f');
        k.rr(-40,-291,80,25,12,MOSS);
        k.line([[-8,-252],[9,-252]],INK,3);
        k.arc(0,-246,7,72,212,{stroke:INK,width:2});
      }
      for(const y of [-203,-151,-99,-47])k.line([[-87,y],[-40,y+9],[40,y+9],[87,y]],SHADE,3);
      k.line([[0,-207],[0,-21]],INK,9);
      k.line([[0,-207],[0,-21]],ZIP,4,{dash:[3,6]});
      k.rr(-11,-219,22,31,5,ZIP,{stroke:INK,width:3});
      k.rr(36,-92,63,37,9,INK);
      k.text('9000',67,-68,{...tech,size:16,fill:LILAC,small:true});
    });
  });
}

function moon(k,x,y,r){
  k.circle(x,y,r,LILAC);
  k.circle(x+r*.48,y-r*.32,r*.81,INK);
  k.star(x+r*.64,y-r*.48,r*.35,ZIP,{points:4,inner:.25});
}

function opening(k){
  field(k);
  lead(k,['Your chair','has PTO.'],.04);
  k.circle(905,329,221,LILAC);
  k.circle(905,329,203,null,{stroke:INK,width:1,dash:[4,7]});
  chair(k,897,483,{scale:1.02,rot:k.keys([[0,-7],[.38,5,'back'],[1.4,0]])});
  k.layer({x:1115,y:166,rot:12,scale:k.p(.64,1,'back')},()=>{
    k.circle(0,0,49,INK);
    moon(k,0,0,29);
  });
}

function unzip(k){
  field(k);
  lead(k,['Zips over','business casual.'],3.03);
  k.rr(685,85,444,490,217,LILAC,{stroke:INK,width:2});
  chair(k,906,477,{scale:1.06,wrap:k.p(3.68,4.74,'inOut'),sleeper:true,rot:2*k.wave(.55)});
  const u=k.p(3.68,4.74,'inOut');
  if(k.on(3.68,4.74))k.star(906,83+391*u,24,ZIP,{points:4,inner:.21,rot:45*u});
}

function decoy(k){
  field(k);
  lead(k,['Deploys','a decoy.'],6.03);
  const reach=k.p(6.63,7.14,'back');
  chair(k,774,487,{scale:.86,wrap:1,sleeper:true,rot:.9*k.wave(.5)});
  k.rr(974,423,217,21,7,INK);
  k.rect(1162,442,18,152,MOSS);
  k.rr(994,397,145,21,7,MOSS,{stroke:INK,width:4});
  for(let i=0;i<8;i++)k.rect(1003+i*16,398,10,5,LILAC);
  k.rr(1014,237,172,127,15,INK);
  k.rr(1025,250,150,93,9,LILAC);
  k.rr(1093,364,13,40,4,INK);
  k.rr(1063,397,74,7,3,INK);
  const tap=k.on(7.15)?Math.pow(Math.max(0,k.wave(2)),4)*17:0;
  const x=805+226*reach,y=401+tap;
  if(reach>0){
    k.line([[803,380],[830+86*reach,371],[x,y-24]],INK,16);
    k.line([[803,380],[830+86*reach,371],[x,y-24]],ZIP,8);
    k.circle(830+86*reach,371,11,INK);
    k.circle(830+86*reach,371,4,LILAC);
    k.rr(x-7,y-31,14,29,6,INK);
  }
  if(k.on(7.15)){
    k.text('Typing…',1100,303,{...tech,size:25,fill:INK,alpha:k.p(7.15,7.38)});
    for(let i=0;i<3;i++)k.circle(1086+i*14,322,3,INK,{alpha:.35+.65*Math.max(0,k.wave(1.7,-i*.14))});
  }
}

function end(k){
  k.bg(INK);
  k.rect(618,0,662,720,LILAC);
  for(let i=0;i<10;i++){
    const x=660+i*66+8*k.wave(.3,i*.1);
    k.line([[x,0],[x+50,124],[x+20,253],[x+118,437],[x+85,558],[x+160,720]],'#193b3626',2);
  }
  k.circle(944,351,238,null,{stroke:INK,width:2,dash:[5,9]});
  k.line([[35,58],[583,58],[583,652],[35,652],[35,58]],LILAC,2);
  k.rr(76,146,77,77,20,LILAC);
  k.circle(114,184,29,INK);
  moon(k,114,184,20);
  k.text(title.split(' ')[0],75,337,{...main,size:99,max:475,align:'left',fill:PAPER});
  k.rr(78,358,214,64,6,ZIP);
  k.text(title.split(' ')[1],185,409,{...tech,size:53,fill:INK});
  k.text(tagline,78,508,{...tech,size:23,align:'left',fill:PAPER,alpha:k.p(12,12.36)});
  chair(k,949,468+4*k.wave(.48),{scale:1.13,wrap:1,sleeper:true,rot:2*k.wave(.38)});
  const offset=11*k.wave(.45);
  for(let i=0;i<3;i++)k.star(1052+i*32,188-i*24+offset,8+4*i,INK,{points:4,inner:.2});
  k.rect(0,665,1280,55,INK);
  k.legal('Compatible with every meeting that could have been a memo.',{fill:PAPER,size:18,y:698});
}

export default defineAd({
  id:'ad-nap-pod-9000',title,tagline,seconds:15,editorial:{mode:'fiction'},
  draw(k){
    if(k.t<3)opening(k);
    else if(k.t<6)unzip(k);
    else if(k.t<10)decoy(k);
    else end(k);
    k.wipe(6,{type:'slide',color:LILAC,dur:.36});
    k.wipe(10,{type:'slide',color:INK,dur:.44});
  },
  sound(s){
    s.music({bpm:120,swing:.22,chords:'Abmaj7 Fm7 Dbmaj7 Eb6',beatsPerChord:4,
      drums:{snap:'..x...x.',hat:'x.x.x.xx',kick:'x....x..'},
      parts:[{voice:'piano',pattern:'..x.x..x',octave:4,gain:.29},{voice:'bass',pattern:'x..x..x.',octave:2,mode:'root',gain:.47}],
      melody:[{voice:'marimba',notes:'Eb5:2 C5:1 Ab4:3 -:2 C5:2 Eb5:1 Ab5:3 -:2 F5:2 Db5:2 C5:1 Ab4:3 Bb4:2 G4:1 Eb5:3 -:2',loop:true,gain:.47}]},
    {from:0,to:10,gain:.55});
    s.music({bpm:120,chords:'Abmaj7 Dbmaj7 Abmaj7',beatsPerChord:4,
      parts:[{voice:'pad',pattern:'x.......',octave:4,length:8,gain:.4}],
      melody:[{voice:'bell',notes:'Eb5:4 C5:3 Ab4:9 F5:2 Eb5:3 C5:7 Bb4:2 C5:2 Ab4:8',gain:.49},{voice:'bass',notes:'Ab2:16 Db2:16 Ab2:8',gain:.43}]},
    {from:10,to:15,gain:.54,fadeOut:.45});
    s.q('chair_scrape',.01,{gain:.15,to:.47});
    s.q('commercial_pop',.64,{gain:.25});
    s.q('fabric_rustle',3.68,{gain:.39,rate:.84});
    s.q('whoosh_fast',5.84,{gain:.23});
    s.q('commercial_pop',6.83,{gain:.21,rate:.88});
    for(const t of [7.6,8.1,8.6,9.1,9.6])s.q('commercial_pop',t,{gain:.12,to:t+.12,rate:1.75,pan:.34});
    s.q('whoosh_fast',9.82,{gain:.27});
    s.q('commercial_sparkle',12,{gain:.22,rate:.84});
  }
});
