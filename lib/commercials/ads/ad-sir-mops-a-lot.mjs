import {defineAd} from '../kit.mjs';

const INK='#321e35', PLUM='#633a58', GOLD='#efb361', IVORY='#fff1d1', WATER='#83c0ad';
const serif={font:'GFS Baskerville',weight:700};
const label={font:'DejaVu Sans',weight:700};
const title='Sir Mops-a-Lot', tagline='Rule with a damp fist.';

function fleur(k,x,y,s,color){
  k.layer({x,y,scale:s},()=>{
    k.poly([[0,-22],[7,-8],[4,4],[17,-8],[18,0],[9,7],[2,9],[0,21],[-2,9],[-9,7],[-18,0],[-17,-8],[-4,4],[-7,-8]],color);
    k.rr(-9,7,18,4,2,color);
  });
}

function page(k,field){
  k.bg(INK);
  k.rr(24,51,1232,605,24,field,{stroke:GOLD,width:3});
  k.rr(37,64,1206,579,16,null,{stroke:GOLD,width:1});
  for(const x of [52,1228])for(const y of [79,628])fleur(k,x,y,.55,GOLD);
}

function mop(k,x,y,{scale=1,rot=0,tilt=0}={}){
  k.layer({x,y,scale,rot},()=>{
    k.ellipse(0,42,175,25,'#321e354a');
    k.poly([[-98,-58],[-179,-20],[-203,12],[-155,31],[-120,11],[-75,6]],PLUM,{stroke:INK,width:4});
    k.line([[-198,11],[-153,25],[-112,4]],GOLD,4);
    k.rr(-149,-12,298,56,25,WATER,{stroke:INK,width:5});
    for(let i=-124;i<=124;i+=16)k.line([[i,25],[i-3,34]],INK,2);
    k.ellipse(0,-12,158,46,INK);
    k.ellipse(0,-35,158,51,k.lin(0,-81,0,14,IVORY,GOLD),{stroke:INK,width:5});
    k.arc(0,-33,52,228,300,{stroke:IVORY,width:4});
    k.layer({y:-74,rot:tilt},()=>{
      k.rr(-57,-70,114,122,41,IVORY,{stroke:INK,width:5});
      k.poly([[-56,-39],[56,-39],[46,8],[0,26],[-46,8]],GOLD,{stroke:INK,width:5});
      k.rr(-39,-24,78,12,6,INK);
      for(let i=-24;i<=24;i+=12)k.rr(i-2,-3,4,10,2,INK);
      k.poly([[-5,-72],[-21,-112],[7,-127],[29,-119],[17,-105],[6,-69]],PLUM,{stroke:INK,width:4});
    });
    fleur(k,0,1,.54,INK);
    for(const x of [-114,114])k.circle(x,-31,6,IVORY,{stroke:INK,width:3});
  });
}

function caption(k,title,at,opts={}){
  const u=k.p(at,at+.32);
  k.text(title,84,220+21*(1-u),{...serif,align:'left',size:75,fill:IVORY,alpha:u,...opts});
}

function tiles(k,top){
  k.layer({clip:[39,top,1202,641-top]},()=>{
    k.rect(39,top,1202,641-top,'#dac49e');
    for(let row=0;row<4;row++){
      const y=top+row*70;
      for(let x=-91-(row%2)*75;x<1242;x+=150){
        k.rect(x,y,148,68,row%2?'#e1c9a0':'#ead5ae');
        k.line([[x+8,y+13],[x+132,y+13]],'#aa7b6248',2);
      }
    }
  });
}

function spill(k,x,y,scale){
  k.layer({x,y,scale},()=>{
    k.ellipse(0,0,133,41,'#93596a');
    k.ellipse(71,8,92,21,'#93596a');
    k.ellipse(-123,34,30,10,'#93596a');
    k.ellipse(161,-20,13,6,'#93596a');
    k.ellipse(-32,-14,70,6,'#c5868e');
  });
}

function opening(k){
  page(k,PLUM);
  tiles(k,334);
  caption(k,'A spill in the realm?',.08);
  spill(k,924,489,1+.04*k.wave(.38));
  k.layer({x:943,y:355,rot:4*k.wave(.6)},()=>{
    k.line([[0,0],[0,105]],INK,6);
    k.poly([[0,1],[105,1],[82,23],[105,47],[0,47]],INK);
    k.text('MULBERRY',46,31,{...label,size:14,max:80,fill:IVORY,small:true});
  });
  mop(k,k.tween(.15,1.35,212,468,'back'),511,{scale:.86,tilt:9*k.wave(1.2)});
}

function charge(k){
  page(k,'#49304c');
  tiles(k,334);
  caption(k,'Send in the mop.',2.03);
  const x=k.keys([[2,503],[2.65,465],[3.72,1080,'inOut'],[3.94,1020,'back']]);
  spill(k,929,474,1-k.p(3.28,3.71,'inOut'));
  const cleaned=k.p(2.95,3.72,'inOut');
  k.ellipse(682+135*cleaned,511,260*cleaned,40,'#fff1d181');
  for(let i=0;i<5;i++){
    const t=3.18+i*.12,u=k.p(t,t+.36);
    if(k.on(t,t+.36))k.star(624+112*i,526-i*8,20*Math.sin(Math.PI*u),IVORY,{points:4,inner:.24,rot:25*u});
  }
  mop(k,x,486,{scale:.86,rot:k.keys([[2,0],[2.66,-11],[3.34,5],[3.9,0]]),tilt:8*k.wave(.9)});
}

function border(k){
  page(k,PLUM);
  tiles(k,351);
  caption(k,'One territory remains.',4.03);
  const rush=k.p(4.24,5.42,'inOut'),recoil=k.p(5.42,5.76,'back');
  k.poly([[801,422],[1105,422],[1162,550],[763,550]],INK,{stroke:GOLD,width:5});
  for(let y=442;y<=522;y+=16)k.line([[807-(y-442)*.29,y],[1101+(y-442)*.37,y]],PLUM,4,{dash:[8,11]});
  k.text('THE DOORMAT',961,498,{...label,size:31,fill:IVORY});
  mop(k,416+248*rush-83*recoil,499,{scale:.85,rot:10*rush-22*recoil,tilt:8*k.wave(.6)});
  k.burst(779,475,5.42,{color:GOLD,count:7,r0:8,r1:58,dur:.34});
  if(k.on(6))k.text('Diplomatic immunity.',84,291,{...serif,size:43,align:'left',fill:GOLD,alpha:k.p(6,6.25)});
}

function end(k){
  page(k,IVORY);
  k.poly([[729,66],[1242,66],[1242,642],[555,642]],PLUM);
  k.rr(37,64,1206,579,16,null,{stroke:GOLD,width:1});
  k.line([[729,66],[555,642]],GOLD,3);
  k.circle(953,352,228,null,{stroke:GOLD,width:2});
  k.circle(953,352,207,null,{stroke:GOLD,width:1});
  k.ellipse(953,522,254,58,GOLD);
  k.ellipse(953,510,254,51,IVORY,{stroke:INK,width:4});
  mop(k,953,442+k.tween(9,9.65,-40,0,'back')+3*k.wave(.37),{scale:1.21,tilt:8*k.wave(.47)});
  fleur(k,108,177,1.35,PLUM);
  k.line([[145,177],[498,177]],PLUM,2);
  k.text(title,84,282,{...serif,align:'left',size:81,fill:INK,max:552});
  k.text(tagline,88,350,{...serif,align:'left',size:38,fill:PLUM});
  k.layer({x:295,y:491,scale:k.p(11,11.36,'back'),rot:-5},()=>{
    k.rr(-207,-32,414,64,5,PLUM);
    k.rr(-201,-26,402,52,4,null,{stroke:GOLD,width:1});
    k.text('Call him “Your Dryness.”',0,10,{...label,size:28,max:374,fill:IVORY});
  });
  k.legal('Crown included. Deeds to adjacent rooms sold separately.',{fill:IVORY,size:18,y:694});
}

export default defineAd({
  id:'ad-sir-mops-a-lot',title,tagline,seconds:15,editorial:{mode:'fiction'},
  draw(k){
    if(k.t<2)opening(k);
    else if(k.t<4)charge(k);
    else if(k.t<9)border(k);
    else end(k);
    k.wipe(9,{type:'slide',color:GOLD,dur:.46});
  },
  sound(s){
    s.music({bpm:120,chords:'Dm Bb Gm A Dm',beatsPerChord:4,
      drums:{wood:'x.....x.',tom:'x...x...'},
      parts:[{voice:'pluck',pattern:'x.x.x..x',octave:4,gain:.35},{voice:'bass',pattern:'x...x...',octave:2,mode:'root',gain:.38}],
      melody:[{voice:'brass',notes:'D4:2 F4:1 A4:1 D5:3 A4:1 F4:2 G4:2 Bb4:3 G4:1 D5:2 Bb4:2 A4:3 G4:1 E4:4 C#4:4 D4:6',gain:.43}]},
    {from:0,to:9,gain:.53});
    s.music({bpm:120,chords:'Dm Gm Dm',beatsPerChord:4,
      parts:[{voice:'strings',pattern:'x.......',octave:4,length:8,gain:.35}],
      melody:[{voice:'brass',notes:'D4:4 F4:3 A4:4 D5:5 Bb4:3 G4:3 F4:6 A4:4 D5:16',gain:.48},{voice:'bass',notes:'D2:16 G2:16 D2:16',gain:.42}]},
    {from:9,to:15,gain:.53,fadeOut:.35});
    s.q('commercial_pop',.38,{gain:.24,pan:.4,rate:.74});
    s.q('whoosh_fast',3.16,{gain:.36});
    s.q('commercial_sparkle',3.65,{gain:.26});
    s.q('impact_metal_clang',5.42,{gain:.23,to:5.94});
    s.q('whoosh_fast',8.8,{gain:.3});
    s.q('commercial_pop',11,{gain:.26,rate:.8});
  }
});
