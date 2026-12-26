// COURT OF THE PAINTED BENCH — PART 5: HOW DO THEY STICK?! (120s)
// Chapter 5 of 5: Off-screen chainsaw aftermath, calm verdict, psychedelic Magnet Anthem music video, and syndicated end credits.
// Browser-safe: no @napi-rs/canvas or node: imports.
import {defineFilm,clamp,mix,rnd,ease,TAU} from '../cine.mjs';
import {place} from '../../assets/index.mjs';
import {
  CAST,INK,PAPER,GOLD,NAVY,CRIMSON,FAY_RED,FAY_CYAN,
  courtRoomBg,judgeActor,motorcycle,courtBench,gavelBlock,gavel,
  fayGlowBottle,lawnmowerExhibit,magnetProp,tvOverlay,
  MAGNET_ANTHEM,motorRev,gavelSlam,chainsawRev
} from './painted-bench-art.mjs';

const BPM=124,BEAT=60/BPM;
const beatPulse=t=>{const u=((t-28)/BEAT)%1;return u<0?0:Math.exp(-u*5.5)};
const push=(k,from,to,a,b)=>mix(a,b,k.p(from,to,'linear'));

// ---- Chapter 5 bespoke props & motifs --------------------------------------

// Mahogany courtroom double doors (strictly inside the courtroom looking at the exit).
function courtDoubleDoors(k,x,y,s=1,{swing=0,rattle=0}={}){
  const rx=rattle?Math.sin(k.t*68)*4.5*rattle:0;
  const ry=rattle?Math.cos(k.t*53)*2.2*rattle:0;
  k.layer({x:x+rx,y:y+ry,scale:s},()=>{
    // Heavy frame & pediment
    k.rr(-235,-365,470,370,10,'#3b1f0f',{stroke:INK,width:6});
    k.rr(-250,-388,500,32,6,'#5c3118',{stroke:INK,width:5});
    // Glowing red EXIT sign above doors
    k.rr(-58,-442,116,40,6,'#24080d',{stroke:GOLD,width:3});
    k.text('EXIT',0,-413,{size:24,font:'Anton',weight:400,fill:'#ff3b4a',quiet:true,small:true});
    // Dark hallway slit when doors swing slightly
    k.rect(-210,-345,420,345,'#100b0c');
    // Left and right door panels
    for(const side of [-1,1]){
      const sx=clamp(1-Math.abs(swing)*.18,.78,1);
      k.layer({x:side*210,y:-172,sx:sx},()=>{
        const dx=side===-1?0:-206;
        k.rect(dx,-172,206,344,k.lin(0,-172,0,172,'#7c4420','#4a2610'),{stroke:INK,width:4.5});
        // Moulded panels
        k.rr(dx+22,-148,162,126,6,'#663617',{stroke:'#a86d3b',width:2.5});
        k.rr(dx+22,8,162,138,6,'#663617',{stroke:'#a86d3b',width:2.5});
        // Frosted upper transom window
        k.rr(dx+38,-132,130,94,4,'#d9ceb4',{stroke:INK,width:3,alpha:.85});
        k.line([[dx+52,-118],[dx+82,-52]],'#ffffff',3,{alpha:.45});
        // Brass push plate & vertical handle
        const hx=side===-1?168:20;
        k.rr(dx+hx,-24,18,64,4,GOLD,{stroke:INK,width:2.5});
        k.circle(dx+hx+9,8,5,'#fff2b2',{stroke:INK,width:1.5});
      });
    }
    // Rattle motion arcs when off-screen chainsaw revs
    if(rattle>.15){
      for(const side of [-1,1]){
        k.line([[side*246,-260],[side*262,-240],[side*246,-220]],PAPER,3.5,{alpha:.7*rattle});
        k.line([[side*250,-110],[side*266,-90],[side*250,-70]],PAPER,3.5,{alpha:.7*rattle});
      }
    }
  });
}

// Oversized novelty courtroom settlement check for Gord.
function noveltyCheck(k,x,y,s=1,{rot=0}={}){
  k.layer({x,y,scale:s,rot},()=>{
    k.rr(-230,-96,460,192,10,'#f6efd8',{stroke:INK,width:5});
    k.rr(-216,-82,432,164,6,null,{stroke:GOLD,width:3});
    k.rect(-216,-82,432,36,NAVY);
    k.text('COURT OF THE PAINTED BENCH',-198,-58,{size:15,font:'Anton',weight:400,fill:GOLD,align:'left',quiet:true,small:true});
    k.text('NO. 0409',198,-58,{size:14,font:'Courier 10 Pitch',fill:PAPER,align:'right',quiet:true,small:true});
    k.text('PAY TO: GORD HALVORSEN',-198,-12,{size:20,font:'Cardo',fill:INK,align:'left',quiet:true,small:true});
    k.line([[-198,-4],[60,-4]],INK,2);
    k.rr(76,-34,128,44,6,'#fff8e1',{stroke:CRIMSON,width:3});
    k.text('$1,450.00',140,-4,{size:24,font:'Anton',weight:400,fill:CRIMSON,quiet:true,small:true});
    k.text('MEMO: MULCHMASTER 3000 JUSTICE',-198,46,{size:13,font:'Inter',weight:700,fill:'#4a3b2c',align:'left',quiet:true,small:true});
    k.text('HON. SHAGGY K',142,52,{size:17,font:'Lora',italic:true,fill:NAVY,quiet:true,small:true});
    k.line([[72,58],[204,58]],NAVY,2);
  });
}

// Floating metallic items pulled by magnets (paperclips, bolts, mini gavels, stars).
function magneticDebris(k,cx,cy,count=14,{radius=340,seed=1,spin=1}={}){
  for(let i=0;i<count;i++){
    const a=i/count*TAU+k.t*.75*spin+rnd(i,seed)*1.2;
    const pull=.78+.22*Math.sin(k.t*2.4+i*1.3);
    const rx=radius*(.48+rnd(i,seed+1)*.52)*pull;
    const ry=rx*.56;
    const px=cx+Math.cos(a)*rx,py=cy+Math.sin(a)*ry;
    const rot=(a*180/Math.PI)+k.t*90*(i%2?1:-1);
    // Faint cyan pull filament toward magnet center
    k.line([[cx,cy],[px,py]],FAY_CYAN,1.6,{alpha:.24,dash:[6,8],dashOffset:-k.t*40});
    const kind=i%4;
    k.layer({x:px,y:py,rot,scale:.85+rnd(i,seed+2)*.35},()=>{
      if(kind===0){
        // Paperclip
        k.rr(-16,-7,32,14,7,null,{stroke:'#e2eaf4',width:3.5});
        k.rr(-10,-4,20,8,4,null,{stroke:FAY_CYAN,width:2});
      }else if(kind===1){
        // Lawnmower hex bolt
        k.poly([[-12,-8],[0,-14],[12,-8],[12,8],[0,14],[-12,8]],'#b4c0ce',{stroke:INK,width:2.5});
        k.circle(0,0,5,'#5e6875',{stroke:INK,width:1.5});
      }else if(kind===2){
        // Mini gavel
        k.rr(-18,-3,36,6,3,'#9e6030',{stroke:INK,width:2});
        k.rr(-22,-13,14,26,3,'#6b3a1a',{stroke:INK,width:2});
      }else{
        // Carnival star
        k.star(0,0,15,GOLD,{points:5,inner:.45,stroke:INK,width:2});
      }
    });
  }
}

// Psychedelic cosmic/carnival backdrop for the Magnet Song (no fast flashing!).
function cosmicCarnivalBg(k,{hue='purple',rays=true,grid=true}={}){
  const stops=hue==='teal'
    ?['#091728','#10364c','#1e1238']
    :hue==='crimson'
    ?['#1a091e','#3d0d2e','#111b36']
    :['#100a26','#26114a','#0c1e38'];
  k.bg(k.lin(0,0,1280,720,...stops));
  // Smooth rotating rays (gentle speed, low alpha — zero strobe)
  if(rays){
    k.rays(640,340,hue==='teal'?'#22f0d8':'#ffd23f',{count:14,speed:.025,r:960,alpha:.13});
    k.rays(640,340,FAY_RED,{count:10,speed:-.018,r:960,alpha:.09});
  }
  // Twinkling cosmic starfield (slow sine shimmer)
  for(let i=0;i<36;i++){
    const sx=rnd(i,21)*1280,sy=rnd(i,22)*580;
    const tw=.35+.45*Math.sin(k.t*1.8+i*1.7);
    k.circle(sx,sy,1.5+rnd(i,23)*2.8,i%3===0?FAY_CYAN:i%3===1?GOLD:'#ffffff',{alpha:tw});
  }
  // Perspective carnival floor grid
  if(grid){
    const floorY=520;
    k.rect(0,floorY,1280,200,k.lin(0,floorY,0,720,'#1b0f36','#090514'));
    for(let i=-6;i<=6;i++){
      k.line([[640+i*62,floorY],[640+i*220,720]],FAY_CYAN,2,{alpha:.32});
    }
    for(let j=0;j<5;j++){
      const u=((j/5)+(k.t*.22))%1;
      const yy=floorY+u*u*200;
      k.line([[0,yy],[1280,yy]],FAY_RED,2,{alpha:.28+.2*u});
    }
  }
}

// Big stylized kinetic chorus banner (stays comfortably inside safe area & above subtitles).
function chorusCard(k,text,start,end,{y=142,size=96,fill=GOLD,sub}={}){
  if(!k.on(start,end))return;
  const u=k.inOut(start,end,.3,.28,'back');
  k.layer({x:640,y,scale:.92+.08*u},()=>{
    const w=Math.min(1160,k.measure(text,{size,font:'Anton',weight:400,tracking:4})+96);
    k.rr(-w/2,-size*.78,w,size*1.06,16,'#0d081ecc',{stroke:FAY_CYAN,width:4,alpha:clamp(u)});
  });
  k.kinetic(text,640,y+12,{
    start:start+.05,end,stagger:.08,dur:.32,style:'pop',
    size,font:'Anton',weight:400,fill,stroke:INK,width:9,tracking:4,
    shadow:[0,5,10,'#000000aa']
  });
  if(sub&&k.on(start+.35,end-.2)){
    k.text(sub,640,y+48,{size:20,font:'Inter',weight:800,fill:FAY_CYAN,stroke:INK,width:4,alpha:k.inOut(start+.35,end-.2,.25,.2,'out'),quiet:true});
  }
}

// ---- ACT 1: OFF-SCREEN CHAINSAW (0–28s) ------------------------------------

// 0–5.0s: Courtroom double doors swing shut and rattle. Strictly inside the courtroom!
function shotDoorsShut(k){
  const swing=k.t<.45?mix(1,0,k.p(0,.45,'expoOut')):Math.sin((k.t-.45)*18)*Math.exp(-(k.t-.45)*2.6)*.22;
  const slamShake=k.on(.35,.75)?12*(1-(k.t-.35)/.4):0;
  const rattle=k.on(1.4,2.4)?.55:0;
  k.cam({zoom:push(k,0,5,1.04,1.12),shake:slamShake},()=>{
    courtRoomBg(k,{warm:.28});
    // Back wall wood wainscoting behind the exit doors
    k.rect(0,0,1280,720,'#2b180e',{alpha:.32});
    courtDoubleDoors(k,640,660,1.18,{swing,rattle});
    // Dust puff at bottom of doors on slam
    if(k.on(.35,1.3)){
      const u=k.p(.35,1.3,'out');
      for(let i=0;i<8;i++){
        const dx=(i-3.5)*58;
        k.circle(640+dx*(1+u*.4),652-u*22,12+u*20,'#e8dcc4',{alpha:(1-u)*.45});
      }
    }
    // Bailiff Marchetti standing guard beside the doors (face at y=690-345=345)
    k.actor('bailiff',1020,690,1.0,{motion:'arms-folded',emotion:'deadpan',flip:true});
  });
  k.vignette(.42);
  tvOverlay(k);
}

// 5.0–9.5s: First off-screen chainsaw rev — stunned courtroom reaction!
function shotFirstRev(k){
  const revVib=k.on(5.0,9.0)?3.5:0;
  k.cam({zoom:push(k,5,9.5,1.0,1.06),shake:revVib},()=>{
    courtRoomBg(k,{warm:.3});
    // Closed double doors visible in background center-right, rattling
    courtDoubleDoors(k,920,565,.62,{rattle:k.on(5.0,9.0)?.9:0});
    // Plaintiff & defense tables reacting in stunned silence (faces ~355-390, well above 540)
    k.actor('linda',190,695,.96,{motion:'nervous',emotion:'nervous'});
    k.actor('gord',350,700,.96,{motion:'idle',emotion:'nervous'});
    lawnmowerExhibit(k,490,695,.62,{broken:true});
    k.actor('voss',660,698,.96,{motion:'nervous',emotion:'nervous',flip:true});
    k.actor('bailiff',1120,695,.98,{motion:'arms-folded',emotion:'deadpan',flip:true});
    // Foreground wooden counsel railing
    k.rect(0,605,1280,140,k.lin(0,605,0,745,'#6b3b1b','#381d0c'),{stroke:INK,width:4});
    k.rect(0,596,1280,16,'#8d5228',{stroke:INK,width:3.5});
  });
  k.vignette(.38);
  tvOverlay(k);
}

// 9.5–11.5s: Judge Shaggy K casually sipping Fay-Glow behind the bench.
function shotShaggySip(k){
  const sip=k.inOut(9.8,11.3,.35,.35,'inOut');
  k.cam({zoom:push(k,9.5,11.5,1.04,1.1)},()=>{
    courtRoomBg(k,{zoom:1.15,y:310,warm:.34});
    // Shaggy K behind bench (scale 1.35, feet at 780 -> face at 314)
    judgeActor(k,'jk',640,780,1.35,{motion:'idle',emotion:'deadpan'});
    // Fay-Glow bottle raised casually toward mouth
    fayGlowBottle(k,mix(790,710,sip),mix(525,440,sip),.78,{tilt:mix(0,-34,sip),fizz:sip>.5?.35:0});
    courtBench(k,140,515,1000,240,'HON. VIOLENT M  &  HON. SHAGGY K');
    gavelBlock(k,330,498,.72);
    gavel(k,330,495,.75,.85);
  });
  k.vignette(.4);
  tvOverlay(k);
}

// 11.5–14.2s: Second, higher off-screen chainsaw rev — 3-panel deadpan split screen!
function shotSplitReactions(k){
  const vib=Math.sin(k.t*64)*2.8;
  k.bg(INK);
  k.split([
    {pts:[[0,0],[440,0],[400,720],[0,720]],draw:()=>{
      k.cam({x:640+vib,y:360,zoom:1.1},()=>{
        courtRoomBg(k,{warm:.25});
        // Linda close-up (scale 1.85, feet at 945 -> face at 307)
        k.actor('linda',220,945,1.85,{motion:'nervous',emotion:'nervous'});
      });
    }},
    {pts:[[440,0],[870,0],[830,720],[400,720]],draw:()=>{
      k.cam({x:640-vib,y:360,zoom:1.08},()=>{
        courtRoomBg(k,{warm:.28});
        // Sterling Voss close-up (scale 1.85, feet at 945 -> face at 307)
        k.actor('voss',640,945,1.85,{motion:'nervous',emotion:'nervous'});
      });
    }},
    {pts:[[870,0],[1280,0],[1280,720],[830,720]],draw:()=>{
      k.cam({x:640+vib,y:360,zoom:1.08},()=>{
        courtRoomBg(k,{warm:.3});
        // Gord close-up (scale 1.85, feet at 945 -> face at 307)
        k.actor('gord',1060,945,1.85,{motion:'idle',emotion:'deadpan',flip:true});
      });
    }}
  ],{gap:10,color:GOLD});
  k.vignette(.35);
  tvOverlay(k);
}

// 14.2–15.7s: Bailiff Marchetti deadpan checking his watch while doors rattle behind him.
function shotBailiffWatch(k){
  const vib=k.on(14.2,15.7)?3.2:0;
  k.cam({zoom:push(k,14.2,15.7,1.02,1.08),shake:vib},()=>{
    courtRoomBg(k,{zoom:1.08,warm:.3});
    courtDoubleDoors(k,360,615,.84,{rattle:k.on(14.2,15.7)?.95:.2});
    // Bailiff foreground right (scale 1.6, feet at 860 -> face at 308)
    k.actor('bailiff',890,860,1.6,{motion:'arms-folded',emotion:'deadpan',flip:true});
  });
  k.vignette(.42);
  tvOverlay(k);
}

// 15.7–21.0s: Chainsaw sputters and winds down (17–20s), then a single dry shoe thud (20.1s).
function shotDoorsStill(k){
  const sputter=k.on(15.7,19.8)?Math.max(0,1-(k.t-15.7)/4.1)*(.5+.5*Math.sin(k.t*19)):0;
  const thudJolt=k.on(20.1,20.45)?8*(1-(k.t-20.1)/.35):0;
  k.cam({zoom:push(k,15.7,21.0,1.08,1.18),shake:sputter*3+thudJolt},()=>{
    courtRoomBg(k,{warm:.26});
    k.rect(0,0,1280,720,'#1f120b',{alpha:.32});
    courtDoubleDoors(k,640,665,1.22,{rattle:sputter});
    // Gord at left looking over (face at 700-345=355)
    k.actor('gord',175,700,1.0,{motion:'idle',emotion:'deadpan'});
    // Subtle sound ripple ring at bottom of doors on the dry thud
    if(k.t>=20.1)k.ring(640,655,20.1,{color:PAPER,r:95,dur:.55,width:5});
  });
  k.vignette(.46);
  tvOverlay(k);
}

// 21.0–28.0s: Judge Shaggy K calmly bangs the gavel and cues the magnet song!
function shotCalmVerdict(k){
  const slam1=k.p(21.15,21.5,'expoIn');
  const swing=k.t<21.5?mix(.1,1,slam1):k.t<27.4?1:k.t<27.7?mix(.1,1,k.p(27.4,27.7,'expoIn')):1;
  const jolt=(k.on(21.5,21.85)?14*(1-(k.t-21.5)/.35):0)+(k.on(27.7,28.0)?12*(1-(k.t-27.7)/.3):0);
  k.cam({zoom:push(k,21.0,28.0,1.04,1.14),shake:jolt},()=>{
    courtRoomBg(k,{zoom:1.12,y:320,warm:.36});
    // Shaggy K behind bench (scale 1.38, feet at 785 -> face at 309)
    judgeActor(k,'jk',640,785,1.38,{motion:k.t>25.2?'present':'speaking',emotion:'warm'});
    courtBench(k,130,510,1020,250,'HON. VIOLENT M  &  HON. SHAGGY K');
    // Fay-Glow resting calmly on right side of bench
    fayGlowBottle(k,940,492,.62,{tilt:0,fizz:0});
    // Gavel & block on left-center of bench
    gavelBlock(k,365,492,.78);
    gavel(k,365,490,.82,swing);
    k.ring(365,492,21.5,{color:GOLD,r:130,dur:.5,width:8});
    k.burst(365,492,21.5,{color:GOLD,count:10,r0:25,r1:105,dur:.4,width:5});
    k.ring(365,492,27.7,{color:FAY_CYAN,r:160,dur:.35,width:9});
  });
  k.vignette(.36);
  tvOverlay(k);
}

// ---- ACT 2: THE MAGNET SONG MUSIC VIDEO (28–106s) --------------------------

// 28.0–35.7s: Hard-cut intro! Cosmic carnival stage3d magnets + "HOW DO THEY STICK?!"
function shotMagnetIntro(k){
  const bp=beatPulse(k.t);
  cosmicCarnivalBg(k,{hue:'purple'});
  k.stage3d({x:640,y:360,z:push(k,28,35.7,-40,70),lens:1000,roll:Math.sin(k.t*1.2)*2.5},[
    {z:1450,draw:()=>{
      magnetProp(k,250,280,.95,{rot:k.t*38,glow:.85});
      magnetProp(k,1040,260,.95,{rot:-k.t*42,glow:.85});
    }},
    {z:1000,draw:()=>{
      magneticDebris(k,640,405,16,{radius:380,seed:2,spin:1});
      magnetProp(k,640,425,1.18+bp*.1,{rot:Math.sin(k.t*2.4)*18,glow:1});
      // Both Judge Juggalos pop up dancing on left and right (scale 1.05, feet at 680 -> face at 318)
      const pop=k.p(28.3,29.1,'back');
      judgeActor(k,'jm',245,mix(880,680,pop),1.05,{motion:'dance',emotion:'excited'});
      judgeActor(k,'jk',1035,mix(880,680,pop),1.05,{motion:'celebrate',emotion:'excited',flip:true});
    }},
    {z:720,draw:()=>{
      magnetProp(k,140,560,.52,{rot:k.t*55,glow:.6,field:false});
      magnetProp(k,1140,540,.52,{rot:-k.t*55,glow:.6,field:false});
    }}
  ]);
  k.confetti(28.1,{x:640,y:260,count:85,power:760,colors:[FAY_CYAN,GOLD,FAY_RED,'#ffffff','#c77dff'],dur:3.4});
  k.confetti(31.8,{x:640,y:240,count:70,power:700,colors:[FAY_CYAN,GOLD,FAY_RED,'#ffffff'],dur:3.4});
  chorusCard(k,'HOW DO THEY STICK?!',29.0,34.8,{y:112,size:88,fill:GOLD,sub:'THE PAINTED BENCH MAGNET ANTHEM'});
}

// 35.7–47.4s: Verse 1 — Fridge doors, grocery lists, & dancing Juggalo judges.
function shotVerse1(k){
  const bp=beatPulse(k.t);
  cosmicCarnivalBg(k,{hue:'crimson'});
  k.cam({zoom:1.02+bp*.035,rot:Math.sin(k.t*1.6)*1.8},()=>{
    // Stylized retro fridge door silhouette floating stage-center behind the duo
    k.layer({x:640,y:350,rot:Math.sin(k.t*1.3)*3},()=>{
      k.rr(-145,-215,290,410,22,'#e9f0f7',{stroke:INK,width:6});
      k.line([[-145,-55],[145,-55]],INK,5);
      k.rr(92,-165,16,80,6,'#9aa7b8',{stroke:INK,width:3});
      k.rr(92,-25,16,110,6,'#9aa7b8',{stroke:INK,width:3});
      // Grocery list pinned by a mini red horseshoe magnet!
      k.layer({x:-35,y:50,rot:-4},()=>{
        k.rr(-56,-68,112,136,4,'#fff9d6',{stroke:INK,width:3});
        for(let i=0;i<5;i++)k.line([[-38,-36+i*22],[36,-36+i*22]],'#6b7788',3);
        magnetProp(k,0,-52,.22,{rot:12,glow:.5,field:false});
      });
    });
    // Flanking spinning horseshoe magnets pulling metallic debris
    magnetProp(k,185,250,.85+bp*.06,{rot:k.t*45,glow:.9});
    magnetProp(k,1095,250,.85+bp*.06,{rot:-k.t*45,glow:.9});
    magneticDebris(k,640,340,12,{radius:420,seed:5,spin:-.9});
    // Judge Violent M (left) & Judge Shaggy K (right) dancing and hyping (feet 695, scale 1.15 -> face 298)
    const bounce=-Math.abs(Math.sin((k.t-28)*Math.PI/BEAT))*16;
    judgeActor(k,'jm',405,695+bounce,1.15,{motion:'dance',emotion:'excited'});
    judgeActor(k,'jk',875,695+bounce,1.15,{motion:'hands-up',emotion:'excited',flip:true});
  });
  k.vignette(.28);
}

// 47.4–59.0s: Chorus 1 — Full stage3d cosmic magnet jam + kinetic chorus cards!
function shotChorus1(k){
  const bp=beatPulse(k.t);
  cosmicCarnivalBg(k,{hue:'teal'});
  const u=k.p(47.4,59.0,'linear');
  k.stage3d({x:640+Math.sin(u*TAU)*48,y:355,z:Math.sin(u*TAU)*75,lens:1000,roll:Math.sin(k.t*1.5)*3},[
    {z:1500,draw:()=>{
      for(let i=0;i<4;i++){
        const mx=200+i*295,my=210+(i%2)*140;
        magnetProp(k,mx,my,.72,{rot:k.t*(35+i*10)*(i%2?1:-1),glow:.8});
      }
    }},
    {z:1000,draw:()=>{
      magneticDebris(k,640,400,18,{radius:430,seed:9,spin:1.15});
      magnetProp(k,640,415,1.22+bp*.12,{rot:Math.sin(k.t*3)*22,glow:1});
      const b=-Math.abs(Math.sin((k.t-28)*Math.PI/BEAT))*18;
      judgeActor(k,'jm',290,695+b,1.12,{motion:'celebrate',emotion:'excited'});
      judgeActor(k,'jk',990,695+b,1.12,{motion:'dance',emotion:'excited',flip:true});
    }},
    {z:740,draw:()=>{
      magnetProp(k,130,520,.55,{rot:k.t*65,glow:.5,field:false});
      magnetProp(k,1150,520,.55,{rot:-k.t*65,glow:.5,field:false});
    }}
  ]);
  k.confetti(47.5,{x:640,y:240,count:90,power:780,colors:[FAY_CYAN,GOLD,FAY_RED,'#ffffff'],dur:3.5});
  k.confetti(53.2,{x:640,y:240,count:90,power:780,colors:[GOLD,FAY_CYAN,'#c77dff','#ffffff'],dur:3.5});
  chorusCard(k,'NORTH TO SOUTH!',48.0,52.5,{y:112,size:90,fill:FAY_CYAN});
  chorusCard(k,'HOW DO THEY STICK?!',53.2,58.4,{y:112,size:86,fill:GOLD});
}

// 59.0–62.9s: Cutaway 1 — Bailiff Marchetti deadpan nodding to the beat!
function shotBailiffGroove(k){
  const bp=beatPulse(k.t);
  cosmicCarnivalBg(k,{hue:'purple',grid:false});
  // Stage spotlight cone from top center
  k.godrays(640,-40,{color:FAY_CYAN,alpha:.28,count:7,spread:1.1});
  k.cam({zoom:1.04+bp*.04},()=>{
    // Orbiting paperclips & mini magnet behind him
    magnetProp(k,300,260,.75,{rot:k.t*40,glow:.75});
    magnetProp(k,980,260,.75,{rot:-k.t*40,glow:.75});
    magneticDebris(k,640,340,10,{radius:340,seed:14,spin:.8});
    // Bailiff deadpan nodding on the beat (scale 1.55, feet at 840 -> face at 305)
    const nod=bp*14;
    k.layer({x:640,y:840+nod,rot:Math.sin((k.t-28)*Math.PI/BEAT)*2.2},()=>{
      k.actor('bailiff',0,0,1.55,{motion:'arms-folded',emotion:'deadpan'});
    });
  });
  k.vignette(.35);
}

// 62.9–66.8s: Cutaway 2 — Gord happily clutching his giant $1,450 check!
function shotGordCheck(k){
  const bp=beatPulse(k.t);
  cosmicCarnivalBg(k,{hue:'teal'});
  k.cam({zoom:1.02+bp*.035},()=>{
    k.rays(640,340,GOLD,{count:16,speed:.035,r:850,alpha:.2});
    // Gord (left-center) & Linda (right) celebrating (feet 700, scale 1.15 -> face 303)
    const hop=-Math.abs(Math.sin((k.t-28)*Math.PI/BEAT))*20;
    judgeActor(k,'jk',1080,690+hop*.6,1.0,{motion:'big-wave',emotion:'excited',flip:true});
    k.actor('linda',220,695+hop*.7,1.05,{motion:'celebrate',emotion:'excited'});
    k.actor('gord',580,700+hop,1.18,{motion:'celebrate',emotion:'excited'});
    // Giant $1,450 check held right in front of Gord's torso (y=460, well below face at 293!)
    noveltyCheck(k,610,475+hop,.78,{rot:-4+Math.sin(k.t*4)*3});
  });
  k.confetti(63.1,{x:610,y:260,count:95,power:760,colors:[GOLD,'#3ddc97',FAY_CYAN,'#ffffff'],dur:3.5});
}

// 66.8–70.6s: Cutaway 3 — The two motorcycles gleaming under stage spotlights!
function shotMotorcyclesStage(k){
  const bp=beatPulse(k.t);
  cosmicCarnivalBg(k,{hue:'crimson'});
  k.godrays(360,-40,{color:'#fff3c4',alpha:.3,count:6,spread:.9});
  k.godrays(920,-40,{color:FAY_CYAN,alpha:.26,count:6,spread:.9});
  k.cam({zoom:push(k,66.8,70.6,1.0,1.08)},()=>{
    // Glowing carnival turntable platforms
    k.ellipse(370,565,245,42,'#1c1130',{stroke:GOLD,width:4});
    k.ellipse(910,565,245,42,'#1c1130',{stroke:FAY_CYAN,width:4});
    // Two choppers gleaming with spinning wheels & headlights
    motorcycle(k,370,560,1.08+bp*.03,{wheelSpin:k.t*8,headlight:1,exhaust:.9,color:CRIMSON});
    motorcycle(k,910,560,1.08+bp*.03,{flip:true,wheelSpin:k.t*8,headlight:1,exhaust:.9,color:'#1a88b8'});
    // Floating magnet crown above them
    magnetProp(k,640,225,.85,{rot:Math.sin(k.t*2.6)*16,glow:1});
    magneticDebris(k,640,225,8,{radius:210,seed:19,spin:1.2});
  });
  k.vignette(.3);
}

// 70.6–82.2s: Verse 2 — Paperclip chains, compass needles, & Juggalo judges trading lines.
function shotVerse2(k){
  const bp=beatPulse(k.t);
  cosmicCarnivalBg(k,{hue:'purple'});
  k.cam({zoom:1.02+bp*.03,rot:Math.sin(k.t*1.4)*2},()=>{
    // Giant floating compass dial in background
    k.layer({x:640,y:285,scale:1.1},()=>{
      k.circle(0,0,130,'#131c36',{stroke:GOLD,width:6,alpha:.88});
      k.circle(0,0,112,null,{stroke:FAY_CYAN,width:2,alpha:.6});
      k.text('N',0,-84,{size:24,font:'Anton',weight:400,fill:FAY_RED,quiet:true,small:true});
      k.text('S',0,104,{size:24,font:'Anton',weight:400,fill:FAY_CYAN,quiet:true,small:true});
      k.layer({rot:k.t*110},()=>{
        k.poly([[0,-82],[14,0],[0,14],[-14,0]],CRIMSON,{stroke:INK,width:2.5});
        k.poly([[0,82],[14,0],[0,-14],[-14,0]],PAPER,{stroke:INK,width:2.5});
        k.circle(0,0,9,GOLD,{stroke:INK,width:2});
      });
    });
    // Paperclip chain draping between two magnets
    magnetProp(k,210,330,.9,{rot:-24+Math.sin(k.t*3)*12,glow:.95});
    magnetProp(k,1070,330,.9,{rot:24-Math.sin(k.t*3)*12,glow:.95});
    for(let i=0;i<9;i++){
      const u=i/8;
      const cx=mix(310,970,u),cy=340+Math.sin(u*Math.PI)*75+Math.sin(k.t*5+i)*8;
      k.layer({x:cx,y:cy,rot:Math.cos(u*Math.PI)*18},()=>{
        k.rr(-22,-9,44,18,9,null,{stroke:'#e2ecf8',width:4});
        k.rr(-14,-5,28,10,5,null,{stroke:FAY_CYAN,width:2});
      });
    }
    const b=-Math.abs(Math.sin((k.t-28)*Math.PI/BEAT))*15;
    judgeActor(k,'jm',425,700+b,1.14,{motion:'dance',emotion:'excited'});
    judgeActor(k,'jk',855,700+b,1.14,{motion:'celebrate',emotion:'excited',flip:true});
  });
  k.vignette(.28);
}

// 82.2–94.0s: Bridge — stage3d Magnetic Vortex + "PURE MIRACLE!" + Sterling Voss tapping along!
function shotBridgeMiracle(k){
  const bp=beatPulse(k.t);
  cosmicCarnivalBg(k,{hue:'teal'});
  const u=k.p(82.2,94.0,'linear');
  k.stage3d({x:640,y:355,z:mix(-80,120,u),lens:1000,roll:Math.sin(k.t*1.1)*3.5},[
    {z:1600,draw:()=>{
      for(let i=0;i<5;i++){
        const r=160+i*95+Math.sin(k.t*2.5+i)*14;
        k.circle(640,350,r,null,{stroke:i%2?FAY_CYAN:GOLD,width:3,alpha:.35-i*.05});
      }
    }},
    {z:1150,draw:()=>{
      magnetProp(k,165,300,.95,{rot:k.t*50,glow:1});
      magnetProp(k,1115,300,.95,{rot:-k.t*50,glow:1});
      magneticDebris(k,640,360,18,{radius:440,seed:27,spin:1.3});
    }},
    {z:960,draw:()=>{
      const b=-Math.abs(Math.sin((k.t-28)*Math.PI/BEAT))*18;
      judgeActor(k,'jm',395,695+b,1.1,{motion:'hands-up',emotion:'excited'});
      judgeActor(k,'jk',640,690+b,1.12,{motion:'dance',emotion:'excited'});
      // Even Sterling Voss can't help dancing on the right!
      k.actor('voss',905,698+b*.8,1.05,{motion:'dance',emotion:'warm',flip:true});
    }}
  ]);
  k.confetti(83.2,{x:640,y:240,count:85,power:750,colors:[FAY_CYAN,GOLD,FAY_RED,'#ffffff'],dur:3.4});
  k.confetti(89.0,{x:640,y:240,count:75,power:720,colors:[GOLD,'#c77dff',FAY_CYAN,'#ffffff'],dur:3.4});
  chorusCard(k,'PURE MIRACLE!',83.0,88.2,{y:116,size:92,fill:GOLD});
}

// 94.0–106.0s: Grand Finale Chorus — Full cast + motorcycles + bench + giant floating magnet!
function shotGrandFinale(k){
  const bp=beatPulse(k.t);
  cosmicCarnivalBg(k,{hue:'crimson'});
  k.godrays(640,-40,{color:GOLD,alpha:.26,count:9,spread:1.5});
  k.cam({zoom:1.0+bp*.03},()=>{
    // Two glowing horseshoe magnets flanking the bench so the top banner & judges stay crystal clear
    magnetProp(k,240,260,.88+bp*.06,{rot:-14+Math.sin(k.t*2.8)*12,glow:1});
    magnetProp(k,1040,260,.88+bp*.06,{rot:14-Math.sin(k.t*2.8)*12,glow:1});
    magneticDebris(k,640,290,14,{radius:390,seed:33,spin:1});
    // Motorcycles flanking far left & right
    motorcycle(k,140,640,.65,{wheelSpin:k.t*6,headlight:.8,exhaust:.7,color:CRIMSON});
    motorcycle(k,1140,640,.65,{flip:true,wheelSpin:k.t*6,headlight:.8,exhaust:.7,color:'#1a88b8'});
    const b=-Math.abs(Math.sin((k.t-28)*Math.PI/BEAT))*14;
    // Judge Juggalos behind the neon-lit bench (scale 1.0, feet at 630 -> face at 285)
    judgeActor(k,'jm',545,630+b,1.0,{motion:'celebrate',emotion:'excited'});
    judgeActor(k,'jk',735,630+b,1.0,{motion:'dance',emotion:'excited',flip:true});
    courtBench(k,410,445,460,185,'HON. VIOLENT M  &  HON. SHAGGY K');
    fayGlowBottle(k,455,428,.48,{fizz:.4});
    fayGlowBottle(k,825,428,.48,{fizz:.4,color:FAY_CYAN});
    // Full cast foreground celebrating (faces ~350-370, comfortably above 540!)
    k.actor('bailiff',175,695+bp*8,.92,{motion:'arms-folded',emotion:'deadpan'});
    k.actor('gord',310,700+b,.95,{motion:'celebrate',emotion:'excited'});
    noveltyCheck(k,310,555+b,.36,{rot:-6});
    k.actor('linda',960,700+b,.95,{motion:'dance',emotion:'excited',flip:true});
    k.actor('voss',1105,698+b*.8,.92,{motion:'dance',emotion:'warm',flip:true});
  });
  k.confetti(94.2,{x:640,y:220,count:95,power:800,colors:[FAY_CYAN,GOLD,FAY_RED,'#ffffff','#c77dff'],dur:3.5});
  k.confetti(99.5,{x:640,y:220,count:95,power:800,colors:[GOLD,FAY_CYAN,FAY_RED,'#ffffff'],dur:3.5});
  k.confetti(103.0,{x:640,y:220,count:95,power:800,colors:[FAY_CYAN,GOLD,'#3ddc97','#ffffff'],dur:3.2});
  chorusCard(k,'HOW DO THEY STICK?!',95.0,100.2,{y:106,size:82,fill:GOLD});
  chorusCard(k,'NORTH TO SOUTH!',100.8,105.5,{y:106,size:84,fill:FAY_CYAN});
}

// ---- ACT 3: SYNDICATED COURTROOM END CREDITS (106–120s) --------------------

const CREDIT_ROWS=[
  'COURT OF THE PAINTED BENCH',
  'PART 5: HOW DO THEY STICK?!',
  '',
  'STARRING',
  'JUDGE VIOLENT M  ·  HON. VIOLENT M',
  'JUDGE SHAGGY K  ·  HON. SHAGGY K',
  'ATTY. LINDA PARK  ·  COUNSEL FOR PLAINTIFF',
  'GORD HALVORSEN  ·  PLAINTIFF ($1,450)',
  'STERLING VOSS  ·  DEFENDANT',
  'BAILIFF MARCHETTI  ·  COURT SECURITY',
  '',
  'ORIGINAL MUSIC VIDEO',
  '"MAGNETS: HOW DO THEY STICK?!"',
  '',
  'EXECUTIVE LEGAL NOTICE',
  'No attorneys were shown harmed on camera.',
  'All magnet physics remain a pure miracle.',
  '',
  'A RIZZTV ORIGINAL'
];

function shotEndCredits(k){
  // 106.0–117.5s: Classic syndicated Judge-TV scrolling credits over warm darkened courtroom.
  if(k.t<117.5){
    const bp=beatPulse(k.t);
    courtRoomBg(k,{zoom:1.06,warm:.25});
    k.rect(0,0,1280,720,'#0b1020',{alpha:.74});
    // Subtle gold syndicated border frame
    k.rr(44,36,1192,648,10,null,{stroke:GOLD,width:3,alpha:.6});
    // Flanking subtle glowing magnets nodding to the outro groove
    magnetProp(k,150,360,.55+bp*.04,{rot:Math.sin(k.t*2)*14,glow:.45,field:false});
    magnetProp(k,1130,360,.55+bp*.04,{rot:-Math.sin(k.t*2)*14,glow:.45,field:false});
    k.credits(CREDIT_ROWS,106.0,118.4,{size:29});
    k.vignette(.45);
    return;
  }

  // 117.5–120.0s: Final gavel slam at 118.5s + freeze-frame syndicated logo!
  const slamU=k.p(118.15,118.5,'expoIn');
  const swing=k.t<118.5?mix(.08,1,slamU):1;
  const jolt=k.on(118.5,118.85)?16*(1-(k.t-118.5)/.35):0;
  k.cam({zoom:k.t>=118.5?1.04:1.0,shake:jolt},()=>{
    k.bg(k.lin(0,0,0,720,'#131b30','#090c18'));
    k.rays(640,320,GOLD,{count:16,speed:0,r:860,alpha:.12});
    k.rr(56,44,1168,632,14,null,{stroke:GOLD,width:4});
    // Court seal + horseshoe magnet crest
    k.circle(640,185,68,'#1b2540',{stroke:GOLD,width:5});
    magnetProp(k,640,218,.46,{rot:0,glow:.6,field:false});
    // Title lockup
    k.text('COURT OF THE PAINTED BENCH',640,340,{size:66,font:'Anton',weight:400,fill:PAPER,stroke:INK,width:8,tracking:2});
    k.text('A RIZZTV ORIGINAL',640,404,{size:30,font:'Cardo',fill:GOLD,tracking:4});
    // Final gavel block & gavel slamming down at 118.5s
    gavelBlock(k,640,545,.95);
    gavel(k,640,542,1.0,swing);
    k.ring(640,545,118.5,{color:GOLD,r:170,dur:.55,width:9});
    k.burst(640,545,118.5,{color:FAY_CYAN,count:12,r0:35,r1:145,dur:.45,width:5});
  });
  k.vignette(.4);
}

// ---- Shot timeline ---------------------------------------------------------
const SHOTS=[
  [0,shotDoorsShut],
  [5.0,shotFirstRev],
  [9.5,shotShaggySip],
  [11.5,shotSplitReactions],
  [14.2,shotBailiffWatch],
  [15.7,shotDoorsStill],
  [21.0,shotCalmVerdict],
  [28.0,shotMagnetIntro],
  [35.7,shotVerse1],
  [47.4,shotChorus1],
  [59.0,shotBailiffGroove],
  [62.9,shotGordCheck],
  [66.8,shotMotorcyclesStage],
  [70.6,shotVerse2],
  [82.2,shotBridgeMiracle],
  [94.0,shotGrandFinale],
  [106.0,shotEndCredits]
];

export default defineFilm({
  id:'painted-bench-ch05',
  title:'COURT OF THE PAINTED BENCH — PART 5: HOW DO THEY STICK?!',
  tagline:'Judgment for the plaintiff. Now cue the magnet anthem.',
  seconds:120,
  cast:CAST,
  lines:[
    // Act 1: Off-screen chainsaw aftermath & calm verdict (0–28s)
    {from:1.2,to:4.5,who:'bailiff',text:'For the record, both courtroom doors are now shut.'},
    {from:5.8,to:9.0,who:'voss',text:'Is that a two-stroke engine in the hallway?'},
    {from:9.6,to:11.3,who:'jk',text:'Needs a tune-up.'},
    {from:11.8,to:15.4,who:'linda',text:'Your Honor, should we pause the stenographer?'},
    {from:15.8,to:19.1,who:'gord',text:'My mower sounded just like that before it broke.'},
    {from:21.6,to:25.0,who:'jk',text:'Judgment for the plaintiff in the amount of $1,450.'},
    {from:25.2,to:27.9,who:'jk',text:'Court is adjourned. Cue the magnet song.'},

    // Act 2: Original Magnet Song ("MAGNETS: HOW DO THEY STICK?!") (28–106s)
    {from:36.0,to:39.5,who:'jm',text:'Slap one on the fridge door, holds my grocery list!'},
    {from:39.7,to:43.2,who:'jk',text:'No glue, no tape, no staples, just an iron twist!'},
    {from:43.4,to:47.0,who:'jm',text:'Painted red and silver in a classic U-shape bend!'},

    {from:47.6,to:51.1,who:'jk',text:'Magnets! North to south, pulling metal through the air!'},
    {from:51.3,to:54.8,who:'jm',text:'How do they stick?! Invisible power everywhere!'},
    {from:55.0,to:58.6,who:'jk',text:'You flip the poles around and they shove right back!'},

    {from:59.2,to:62.7,who:'jm',text:'Even Bailiff Marchetti has to nod along tonight!'},
    {from:63.1,to:66.6,who:'jk',text:'Gord got his check and his mower future is bright!'},
    {from:67.0,to:70.4,who:'jm',text:'Two chrome choppers gleaming under carnival lights!'},

    {from:70.8,to:74.4,who:'jk',text:'Drop a box of paperclips and watch them form a chain!'},
    {from:74.6,to:78.2,who:'jm',text:'Spinning little compass needles pointing through the rain!'},
    {from:78.4,to:82.0,who:'jk',text:'I never read the textbook and I do not need a chart!'},

    {from:82.6,to:86.0,who:'jm',text:'Pure miracle of nature in a pocket-sized horseshoe!'},
    {from:86.4,to:89.8,who:'jk',text:'Sticking to the toolbox and the fridge door too!'},
    {from:90.2,to:93.7,who:'jm',text:'Even Sterling Voss is tapping both his shiny shoes!'},

    {from:94.4,to:97.9,who:'jk',text:'Magnets! How do they stick?! Nobody has to know!'},
    {from:98.2,to:101.8,who:'jm',text:'North to south, pure miracle, the greatest courtroom show!'},
    {from:102.0,to:105.6,who:'jk',text:'Bang the gavel, grab a Fay-Glow, let the magnets glow!'}
  ],
  draw(k){
    if(k.t<28){
      k.captionStyle={y:654,size:30,bg:'#0e1628e6',fill:PAPER,accent:GOLD};
    }else{
      k.captionStyle={y:654,size:30,bg:'#120826e6',fill:'#ffffff',accent:FAY_CYAN};
    }
    let shot=SHOTS[0][1];
    for(const [at,fn] of SHOTS)if(k.t>=at)shot=fn;
    shot(k);
  },
  sound(s){
    // 0–28s: Courtroom room tone + off-screen chainsaw sequence + calm gavel
    s.bed('amb_banquet_hall',0,28.5,.38);
    s.q('door_slam',.35,{gain:.65});
    s.q('door_locked_rattle',1.4,{gain:.42,pan:0});

    // Off-screen chainsaw rev #1 (5–9s)
    chainsawRev(s,5.0,{gain:.56,dur:4.0,pan:-.22});
    s.q('crowd_gasp',5.25,{gain:.42});
    s.q('door_locked_rattle',7.2,{gain:.38,pan:.12});

    // Off-screen chainsaw rev #2 — louder & higher (11–16s)
    chainsawRev(s,11.0,{gain:.66,dur:5.0,pan:.18});
    s.q('impact_metal_clang',13.4,{gain:.32,rate:1.65,pan:-.28});
    s.q('door_locked_rattle',14.5,{gain:.42,pan:-.1});

    // Sputter & wind down (17–20s) + single dry shoe thud
    chainsawRev(s,17.0,{gain:.38,dur:2.8,pan:0});
    s.q('sub_drop',18.8,{gain:.34,rate:.82});
    s.q('impact_thud',20.1,{gain:.68,rate:1.22});

    // Calm verdict gavel slam + transition into Magnet Anthem
    gavelSlam(s,21.5,{gain:.62});
    s.q('riser_short',26.4,{gain:.45});
    gavelSlam(s,27.7,{gain:.56});

    // 28–118.2s: MAGNET_ANTHEM groove + festive percussion/cheers/cutaway SFX
    s.music(MAGNET_ANTHEM,{from:28.0,to:118.2,gain:.62});
    s.bed('amb_arena_crowd',28.0,106.0,.14);
    s.q('crowd_cheer',28.1,{gain:.48});
    s.q('commercial_sparkle',28.35,{gain:.42});
    s.q('crowd_applause_large',47.4,{gain:.36});
    s.q('commercial_sparkle',53.2,{gain:.4});
    s.q('whoosh_fast',59.0,{gain:.32});
    s.q('crowd_cheer',63.0,{gain:.45});
    s.q('commercial_pop',63.2,{gain:.4});
    motorRev(s,66.9,{gain:.36,pan:0});
    s.q('commercial_sparkle',82.4,{gain:.44});
    s.q('crowd_cheer',94.0,{gain:.5});
    s.q('commercial_sparkle',99.5,{gain:.38});
    s.q('crowd_applause_large',106.0,{gain:.32});

    // 118–120s: Final syndicated gavel slam + fanfare
    s.q('music_fanfare_short',118.1,{gain:.42});
    gavelSlam(s,118.5,{gain:.78});
  }
});
