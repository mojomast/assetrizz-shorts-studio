// Shared art, cast, sets, props, and sound motifs for COURT OF THE PAINTED BENCH (5 x 120s = 10:00).
// Browser-safe: no @napi-rs/canvas or node: imports.
import {clamp,mix,rnd,TAU,ease} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';

export const INK='#1b141a',PAPER='#f4ead5',GOLD='#e3b23c',NAVY='#162238',CRIMSON='#c91d3a',FAY_RED='#ff1e56',FAY_CYAN='#22f0d8';

const person=(id,name)=>{const a=asset(id);return {name:name??a.name,rig:a.rig}};

export const CAST={
  jm:person('character.matthew-detective','Judge Violent M'),
  jk:person('character.kyle-detective','Judge Shaggy K'),
  linda:person('character.linda','Atty. Linda Park'),
  vance:person('character.mr-vellum','Atty. Vance Vellum'),
  gord:person('character.gord','Gord Halvorsen'),
  voss:person('character.sterling-voss','Sterling Voss'),
  bailiff:person('character.officer-marchetti','Bailiff Marchetti')
};

// Courtroom & hallway backgrounds using lib/assets sets.
export function courtRoomBg(k,{zoom=1,x=640,y=360,rot=0,warm=.32}={}){
  k.cam({x,y,zoom,rot},()=>{
    place(k,'set.courtroom',640,720);
    // Subtle daytime-TV court seal above the bench
    k.layer({x:640,y:152},()=>{
      k.circle(0,0,54,'#2b1a10',{stroke:GOLD,width:5});
      k.circle(0,0,42,'#162238',{stroke:GOLD,width:2});
      // Scales of justice + tiny carnival star
      k.line([[-24,-6],[24,-6]],GOLD,3);
      k.line([[0,-24],[0,22]],GOLD,3);
      k.line([[-14,22],[14,22]],GOLD,4);
      k.poly([[-24,-6],[-34,12],[-14,12]],GOLD);
      k.poly([[24,-6],[14,12],[34,12]],GOLD);
      k.star(0,-24,5,9,4,CRIMSON,{stroke:GOLD,width:1.5});
    });
  });
  if(warm>0)k.grade('golden',warm);
}

export function hallwayBg(k,{zoom=1,x=640,y=360,rot=0}={}){
  k.cam({x,y,zoom,rot},()=>place(k,'set.marble-column-hall',640,720));
}

// Monochrome Juggalo facepaint centered on an actor's face (x, y) scaled by s.
export function juggaloPaint(k,x,y,s=1,{style='m',angry=0,flip=false}={}){
  k.layer({x,y,sx:flip?-s:s,sy:s},()=>{
    const r=26;
    // White clown base mask
    k.ellipse(0,-2,r*.92,r*1.08,'#f7f7f9',{stroke:INK,width:2.2,alpha:.93});
    if(style==='m'){
      // Violent M: jagged black eye diamonds + pointed brow spikes + wide dark mouth
      k.poly([[-15,-16],[-6,-25],[-2,-10],[-11,-2],[-20,-9]],'#101014');
      k.poly([[15,-16],[6,-25],[2,-10],[11,-2],[20,-9]],'#101014');
      // Nose spike
      k.poly([[-4,-2],[0,-9],[4,-2],[0,4]],'#101014');
      // Jagged painted grin/scowl
      const sc=angry>0?1:-1;
      k.poly([[-17,11],[-9,7+sc*4],[0,10+sc*5],[9,7+sc*4],[17,11],[12,19],[0,16+sc*2],[-12,19]],'#101014');
    }else{
      // Shaggy K: arched dramatic clown brows + cheek spades + grin
      k.poly([[-18,-10],[-12,-24],[-3,-14],[-8,-5],[-16,-4]],'#101014');
      k.poly([[18,-10],[12,-24],[3,-14],[8,-5],[16,-4]],'#101014');
      k.circle(0,0,4.5,'#101014');
      k.poly([[-16,10],[-6,16],[0,13],[6,16],[16,10],[11,19],[0,21],[-11,19]],'#101014');
    }
    // White eye pupils gleaming through black paint
    k.circle(-11,-11,2.6,angry>.4?'#ff3b3b':'#ffffff');
    k.circle(11,-11,2.6,angry>.4?'#ff3b3b':'#ffffff');
    // Angry throbbing forehead vein & red tint
    if(angry>0){
      const pulse=1+.15*Math.sin(k.t*24);
      k.ellipse(0,-2,r*.92,r*1.08,'#ff1a2a',{alpha:.22*clamp(angry)});
      k.layer({x:13,y:-20,scale:pulse*clamp(angry)},()=>{
        k.line([[-4,-4],[0,0],[4,-4]],'#d40020',2.6);
        k.line([[-4,4],[0,0],[4,4]],'#d40020',2.6);
      });
    }
  });
}

// Black judicial robe with white pleated collar overlaid on an actor standing at feet (x, y) with scale s.
export function judgeRobe(k,x,y,s=1,{flip=false}={}){
  k.layer({x,y,sx:flip?-s:s,sy:s},()=>{
    // Flowing black robe body from neck (-295) down to knees (-60)
    k.poly([[-36,-295],[36,-295],[64,-68],[-64,-68]],'#14151c',{stroke:'#09090d',width:3});
    // Center pleated panel
    k.rect(-12,-290,24,218,'#1f212c');
    // White judicial collar / jabot
    k.poly([[-24,-298],[0,-268],[24,-298],[14,-256],[0,-244],[-14,-256]],'#f5f4f0',{stroke:INK,width:2.2});
    // Subtle crimson-and-gold lapel piping
    k.line([[-34,-292],[-52,-72]],CRIMSON,3.5);
    k.line([[34,-292],[52,-72]],CRIMSON,3.5);
  });
}

// Convenience wrapper: draws Judge Matthew (jm) or Judge Kyle (jk) with robe + Juggalo facepaint.
export function judgeActor(k,who,x,y,s=1,{motion='idle',emotion='deadpan',flip=false,rot=0,angry=0,robe=true,shadow=true,from=0,say}={}){
  k.layer({x,y,rot},()=>{
    k.actor(who,0,0,s,{motion,emotion,flip,shadow,from,say});
    if(robe)judgeRobe(k,0,0,s,{flip});
    juggaloPaint(k,0,-344*s,s,{style:who==='jm'?'m':'k',angry,flip});
  });
}

// Chopper motorcycle (origin at bottom center of wheels, ~360px wide at scale 1).
export function motorcycle(k,x,y,s=1,{flip=false,wheelSpin=0,headlight=1,exhaust=1,color='#b81d38'}={}){
  k.layer({x,y,sx:flip?-s:s,sy:s},()=>{
    // Exhaust puffs behind rear pipe
    if(exhaust>0){
      for(let i=0;i<5;i++){
        const u=((k.t*2.6+i*.2)%1);
        k.circle(-165-u*120,-42-u*45,10+u*28,'#d8dce6',{alpha:(1-u)*.55*exhaust});
      }
    }
    // Headlight beam cone
    if(headlight>0){
      k.poly([[148,-126],[460,-230],[460,10]],k.lin(148,-126,460,-110,'#fff6c4aa','#fff6c400'),{alpha:.75*headlight});
    }
    // Rear & front tires
    for(const wx of [-110,122]){
      k.circle(wx,-46,46,'#18191e',{stroke:'#08080a',width:5});
      k.circle(wx,-46,27,'#bfc7d1',{stroke:INK,width:3});
      k.circle(wx,-46,10,'#444954');
      for(let i=0;i<6;i++){
        const a=wheelSpin+i*TAU/6;
        k.line([[wx,-46],[wx+Math.cos(a)*26,-46+Math.sin(a)*26]],'#4a505c',2.5);
      }
    }
    // Chrome twin exhaust pipes
    k.rr(-172,-54,132,14,6,'#d8e0e8',{stroke:INK,width:3});
    k.rr(-162,-36,118,12,5,'#aeb8c4',{stroke:INK,width:3});
    // Engine block
    k.rr(-44,-92,88,52,8,'#6c7482',{stroke:INK,width:4});
    for(let i=0;i<4;i++)k.line([[-36,-82+i*10],[36,-82+i*10]],'#2c3038',3);
    // Chopper frame + teardrop gas tank
    k.line([[-110,-46],[-36,-110],[72,-128],[122,-46]],'#262932',10);
    // Front fork
    k.line([[68,-154],[122,-46]],'#dce4ec',8);
    // High ape-hanger handlebars
    k.line([[68,-154],[52,-204],[28,-196]],'#dce4ec',6);
    // Painted gas tank with carnival flame stripe
    k.ellipse(18,-122,52,24,color,{stroke:INK,width:4});
    k.poly([[-12,-126],[28,-132],[58,-120],[22,-116]],GOLD);
    // Leather seat & sissy bar
    k.poly([[-96,-106],[-22,-102],[-36,-122],[-98,-126]],'#1f1b1c',{stroke:INK,width:3});
    k.line([[-98,-122],[-112,-182]],'#d8e0e8',5);
    // Headlight lamp
    k.circle(132,-126,16,'#dce4ec',{stroke:INK,width:3});
    k.circle(142,-126,11,'#fff7cc');
  });
}

// Mahogany Judge-TV bench with brass plaque.
export function courtBench(k,x,y,w,h,label='HON. VIOLENT M  &  HON. SHAGGY K'){
  k.rect(x,y,w,h,k.lin(0,y,0,y+h,'#7b4520','#3c1f0d'),{stroke:INK,width:5});
  k.rr(x-16,y-22,w+32,28,6,'#995a2b',{stroke:INK,width:5});
  const n=Math.max(2,Math.round(w/180));
  for(let i=0;i<n;i++){
    k.rr(x+18+i*(w-18)/n,y+26,(w-18)/n-18,h-48,8,null,{stroke:'#c98a46',width:3.5,alpha:.55});
  }
  if(label){
    const tw=Math.min(w-40,k.measure(label,{size:22,font:'Cardo'})+38);
    k.rr(x+w/2-tw/2,y+24,tw,38,5,GOLD,{stroke:INK,width:3});
    k.text(label,x+w/2,y+50,{size:22,font:'Cardo',fill:INK,max:tw-18,quiet:true});
  }
}

export function gavelBlock(k,x,y,s=1){
  k.layer({x,y,scale:s},()=>{
    k.rr(-82,0,164,28,8,'#4a2712',{stroke:INK,width:4});
    k.ellipse(0,0,80,11,'#7a4520',{stroke:INK,width:4});
  });
}

export function gavel(k,x,y,s=1,swing=1){
  k.layer({x:x+160*s,y:y-28*s,scale:s,rot:mix(56,0,swing)},()=>{
    k.rr(-170,12,180,22,9,'#8a5328',{stroke:INK,width:4});
    k.rr(-210,-32,74,86,12,'#6b3a1a',{stroke:INK,width:4.5});
    for(const q of [-22,36])k.rect(-212,q,78,9,GOLD,{stroke:INK,width:2.5});
  });
}

// 2-Liter neon Fay-Glow soda bottle (origin at bottom center, ~190px tall at scale 1).
export function fayGlowBottle(k,x,y,s=1,{tilt=0,fizz=0,color=FAY_RED}={}){
  k.layer({x,y,scale:s,rot:tilt},()=>{
    // Bottle silhouette
    k.rr(-38,-146,76,144,20,color,{stroke:INK,width:4});
    // Neck & cap
    k.poly([[-22,-146],[-12,-182],[12,-182],[22,-146]],'#ffd8e2',{stroke:INK,width:3.5});
    k.rr(-15,-196,30,16,4,'#181820',{stroke:INK,width:3});
    // Gloss highlight
    k.rr(-26,-132,12,108,6,'#ffffff',{alpha:.32});
    // Bold retro label
    k.rect(-38,-112,76,56,'#11131c',{stroke:GOLD,width:3});
    k.text('FAY-GLOW',0,-84,{size:14,font:'Anton',weight:400,fill:GOLD,quiet:true,small:true});
    k.text('RED POP',0,-66,{size:11,font:'Inter',weight:800,fill:FAY_CYAN,quiet:true,small:true});
    // Fizz spray bursts from cap
    if(fizz>0){
      for(let i=0;i<9;i++){
        const u=((k.t*3.8+i*.11)%1);
        const a=-Math.PI/2+(rnd(i,7)-.5)*1.2;
        const dist=20+u*130*fizz;
        k.circle(Math.cos(a)*dist,-196+Math.sin(a)*dist,4+u*14,i%2?color:'#ffffff',{alpha:(1-u)*.85});
      }
    }
  });
}

// Yellow/black gas chainsaw (origin at rear handle, ~240px wide at scale 1).
export function chainsaw(k,x,y,s=1,{rev=0,flip=false}={}){
  const vib=rev>0?Math.sin(k.t*75)*3.5*rev:0;
  k.layer({x,y:y+vib,sx:flip?-s:s,sy:s},()=>{
    // Exhaust smoke when revving
    if(rev>0){
      for(let i=0;i<4;i++){
        const u=((k.t*4+i*.25)%1);
        k.circle(-30-u*65,-52-u*42,7+u*18,'#cfd6e0',{alpha:(1-u)*.65*rev});
      }
    }
    // Guide bar & spinning chain teeth
    k.rr(46,-46,162,34,16,'#b8c2cc',{stroke:INK,width:4});
    k.rr(60,-36,128,14,6,'#5a626e');
    const step=rev>0?(k.t*260)%18:0;
    for(let tx=56+step;tx<202;tx+=18){
      k.poly([[tx,-46],[tx+6,-54],[tx+12,-46]],'#1f2228');
      k.poly([[tx,-12],[tx+6,-4],[tx+12,-12]],'#1f2228');
    }
    // Engine housing
    k.rr(-38,-68,94,64,14,'#f0b81a',{stroke:INK,width:4.5});
    k.rr(-24,-54,48,32,6,'#22252e');
    for(let i=0;i<3;i++)k.line([[-18,-46+i*8],[18,-46+i*8]],'#f0b81a',2.5);
    // Top wrap handle & rear trigger handle
    k.line([[16,-68],[16,-88],[52,-88],[52,-54]],'#1c1f26',7);
    k.rr(-74,-52,40,42,10,null,{stroke:'#1c1f26',width:7});
  });
}

// Exhibit A: Gord's wrecked MulchMaster 3000 lawnmower on an evidence cart.
export function lawnmowerExhibit(k,x,y,s=1,{broken=true}={}){
  k.layer({x,y,scale:s},()=>{
    // Evidence table/pedestal
    k.rr(-110,-62,220,62,6,'#5c381c',{stroke:INK,width:4});
    k.rr(-62,-44,124,26,4,PAPER,{stroke:INK,width:2});
    k.text('EXHIBIT A',0,-25,{size:16,font:'Anton',weight:400,fill:INK,quiet:true,small:true});
    // Mower deck
    k.rr(-82,-112,158,36,10,'#2b8a4e',{stroke:INK,width:4});
    // Bent handle
    k.line([[-62,-112],[-108,-182],[-92,-216]],'#cfd6df',6);
    // Engine top
    k.rr(-34,-144,64,34,8,'#2c303a',{stroke:INK,width:3.5});
    // Wheels (one crooked if broken)
    k.circle(-58,-74,20,'#1b1d24',{stroke:INK,width:3});
    k.circle(56,-74,20,'#1b1d24',{stroke:INK,width:3});
    if(broken){
      // Duct tape & crooked blade sticking out
      k.line([[32,-114],[68,-94]],'#c8cfd8',9);
      k.line([[56,-84],[106,-68]],'#9ba4b0',6);
      k.circle(68,-102,12,'#53a653',{alpha:.8});
    }
  });
}

// Giant horseshoe magnet with animated field lines & iron filings for Chapter 5.
export function magnetProp(k,x,y,s=1,{rot=0,glow=1,field=true}={}){
  k.layer({x,y,scale:s,rot},()=>{
    if(glow>0){
      k.circle(0,-30,160,k.rad(0,-30,160,'#22f0d877','#22f0d800'),{alpha:glow*(.7+.3*Math.sin(k.t*6))});
    }
    if(field){
      for(let i=0;i<4;i++){
        const pulse=1+.08*Math.sin(k.t*5+i);
        k.ellipse(0,-42,(78+i*26)*pulse,(42+i*18)*pulse,null,{stroke:FAY_CYAN,width:2.5,alpha:.55-i*.1});
      }
    }
    const c=k.ctx;
    // U-shaped red body
    c.beginPath();
    c.arc(0,-20,76,0,Math.PI,false);
    c.lineTo(-76,-96);c.lineTo(-42,-96);c.lineTo(-42,-20);
    c.arc(0,-20,42,Math.PI,0,true);
    c.lineTo(42,-96);c.lineTo(76,-96);c.closePath();
    k.ink(CRIMSON,{stroke:INK,width:5});
    // Silver pole tips
    k.rect(-76,-116,34,26,'#dce4ee',{stroke:INK,width:4});
    k.rect(42,-116,34,26,'#dce4ee',{stroke:INK,width:4});
    k.text('N',-59,-97,{size:20,font:'Anton',weight:400,fill:INK,quiet:true,small:true});
    k.text('S',59,-97,{size:20,font:'Anton',weight:400,fill:INK,quiet:true,small:true});
  });
}

// Syndicated daytime courtroom TV overlay (leaves top-left RizzTV ORIGINAL & bottom 130px captions clear).
export function tvOverlay(k,{caseTitle='HALVORSEN v. VOSS',docket='DOCKET #409-B',live=true}={}){
  // Top-right broadcast bug
  k.rr(1026,18,228,44,6,'#0d1628cc',{stroke:GOLD,width:2.5});
  if(live)k.circle(1046,40,6,CRIMSON,{alpha:.6+.4*Math.sin(k.t*5)});
  k.text('PAINTED BENCH',1148,47,{size:19,font:'Anton',weight:400,fill:PAPER,quiet:true,small:true});
  // Subtle docket chip top-right below bug
  if(caseTitle){
    k.rr(980,68,274,28,4,'#162238bb',{stroke:'#ffffff33',width:1.5});
    k.text(`${docket} · ${caseTitle}`,1117,87,{size:13,font:'Inter',weight:700,fill:GOLD,quiet:true,small:true});
  }
}

// Shared music themes for lib/commercials/music.mjs sequencer
export const COURT_THEME={
  bpm:112,
  chords:'Dm C Bb A',
  drums:{kick:'x...x...x...x...',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.'},
  parts:[
    {voice:'brass',pattern:'x..x..x.x.......',octave:4},
    {voice:'bass',mode:'root',octave:2,pattern:'x.x...x.x.x...x.'},
    {voice:'piano',pattern:'..x...x...x...x.',octave:4}
  ],
  melody:[{voice:'brass',notes:'D5:2 F5:2 A5:4 G5:2 F5:2 E5:4',loop:true}]
};

export const COURT_BED={
  bpm:96,
  chords:'Dm7 Gm7 C7 Fmaj7',
  drums:{kick:'x.......x.......',hat:'..x...x...x...x.'},
  parts:[
    {voice:'piano',pattern:'x...x...x...x...',octave:3},
    {voice:'bass',mode:'root',octave:2,pattern:'x.......x...x...'}
  ]
};

export const RAGE_THEME={
  bpm:144,
  chords:'Em G D Em',
  drums:{kick:'x.x.x.x.x.x.x.x.',snare:'....x.......x...',hat:'xxxxxxxxxxxxxxxx',crash:'x...............'},
  parts:[
    {voice:'saw',pattern:'x.xx.xx.x.xx.xx.',octave:3},
    {voice:'acid',pattern:'x...x.x.x...x.x.',octave:2},
    {voice:'bass',mode:'root',octave:2,pattern:'x.x.x.x.x.x.x.x.'}
  ],
  melody:[{voice:'saw',notes:'E5:2 G5:2 A5:2 B5:2 D6:4 B5:2 A5:2',loop:true}]
};

export const MAGNET_ANTHEM={
  bpm:124,
  chords:'Am F C G',
  drums:{kick:'x...x..xx...x...',snare:'....x.......x...',clap:'....x.......x...',hat:'x.x.x.x.x.x.x.x.',cow:'..x...x...x...x.'},
  parts:[
    {voice:'organ',pattern:'x..x..x.x..x..x.',octave:4},
    {voice:'bass',mode:'root',octave:2,pattern:'x.x...x.x.x.x...'},
    {voice:'brass',pattern:'x.......x...x...',octave:4}
  ],
  melody:[{voice:'saw',notes:'A4:2 C5:2 E5:4 D5:2 C5:2 G4:4 A4:2 C5:2 E5:2 G5:2 E5:4 D5:4',loop:true}]
};

// Reusable SFX helpers (s.q uses `to` end time, not `duration`)
export function motorRev(s,at,{gain=.48,pan=0}={}){
  s.q('impact_boom',at,{gain:gain*.7,pan,rate:.65});
  s.q('wind_storm',at+.08,{gain:gain*.85,pan,rate:1.35,to:at+1.48,fadeOut:.15});
  s.q('dishwasher_hum',at+.15,{gain:gain*.7,pan,rate:.55,to:at+1.75,fadeOut:.15});
}
export function gavelSlam(s,at,{gain=.5}={}){
  s.q('book_drop',at,{gain,rate:1.15});
  s.q('impact_thud',at+.02,{gain:gain*.8,rate:1.35});
}
export function sodaChug(s,at,{gain=.48}={}){
  s.q('cork_pop',at,{gain:gain*.9,rate:1.1});
  s.q('pouring_water',at+.2,{gain,rate:1.2,to:at+2.4,fadeOut:.12});
}
export function chainsawRev(s,at,{gain=.52,dur=2.4,pan=0}={}){
  s.q('impact_metal_clang',at,{gain:gain*.5,pan,rate:1.4});
  s.q('dishwasher_hum',at+.08,{gain:gain*.95,pan,rate:1.85,to:at+.08+dur,fadeOut:.15});
  s.q('sizzle_pan',at+.12,{gain:gain*.85,pan,rate:1.6,to:at+.12+dur,fadeOut:.15});
  s.q('wind_storm',at+.1,{gain:gain*.7,pan,rate:2.1,to:at+.1+dur,fadeOut:.15});
}
