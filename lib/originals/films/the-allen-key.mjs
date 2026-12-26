// THE ALLEN KEY: an archaeological expedition into the wordless Scandinavian flat-pack manual (FJÄLLBÖK).
import {defineFilm,ease,mix,clamp,rnd,TAU} from '../cine.mjs';
import * as W from '../../shows/carry-on/world.mjs';
import {place} from '../../assets/index.mjs';
import {
  excavationRug,flatPackBox,hardwareTray,allenKey,manualPage,
  bookshelf,screwCounterHud,woodenDowel,velvetDrawer,compassOverlay
} from './the-allen-key-art.mjs';

const COBALT='#1646a0',DEEP='#0e2c6b',PAPER='#f5f8fd',GOLD='#f7c948',GOLD_HI='#fff0a8',INK='#111827';
const CAP={fill:'#f7f9fc',accent:GOLD,bg:'#0e2248dc',size:31,y:652};

// Oversized living-room backdrop safe for stage3d parallax & vertigo zoom.
function loungeBg(k,{scale=1.6,y=360}={}){
  k.bg('#2a241d');
  k.layer({x:640,y,scale},()=>k.layer({x:-640,y:-360},()=>place(k,'set.apartment-lounge',640,720)));
}

// Floating archaeological dust motes.
function dustMotes(k,{count=22,color='#fff3c4',alpha=.45,speed=18,seed=11}={}){
  for(let i=0;i<count;i++){
    const x=((rnd(i,seed)*1400+k.t*speed*(.4+rnd(i,seed+1)))%1400)-60;
    const y=((rnd(i,seed+2)*760-k.t*speed*.5*(.5+rnd(i,seed+3)))%760+760)%760-20;
    const r=1.5+rnd(i,seed+4)*3.2;
    k.circle(x,y,r,color,{alpha:alpha*(.5+.5*Math.sin(k.t*2+i))});
  }
}

// Documentary header stamp (keeps top-left clear of the RizzTV ORIGINAL bug).
function docStamp(k,label,alpha=1){
  if(alpha<=.02)return;
  k.layer({x:1244,y:34,alpha},()=>{
    const w=k.measure(label,{size:16,font:'DejaVu Sans Mono',weight:700})+28;
    k.rr(-w,-18,w,32,6,'#0e2248cc',{stroke:GOLD,width:1.8});
    k.text(label,-14,4,{size:16,font:'DejaVu Sans Mono',weight:700,fill:GOLD_HI,align:'right',small:true,quiet:true});
  });
}

// 0.0 - 5.8s: Cold Open — Living room rug treated as an archaeological excavation site.
function shotColdOpen(k){
  const u=k.p(0,5.8,'inOut');
  k.stage3d({x:mix(600,640,u),y:mix(345,372,u),z:mix(-90,120,u),lens:980,focus:1000,aperture:10},[
    {z:1750,draw:()=>loungeBg(k,{scale:2.25,y:350})},
    {z:1120,draw:()=>{
      k.actor('m',365,610,.96,{motion:'think',from:0,emotion:'confident',gaze:'right'});
      k.actor('k',925,615,.98,{motion:'surprised',from:.5,emotion:'excited',gaze:'left',flip:true});
    }},
    {z:1000,draw:()=>{
      excavationRug(k,640,545,860,255);
      flatPackBox(k,640,520,.92,{open:0});
      hardwareTray(k,280,575,.72,{label:'48× SCREWS',filled:1,kind:'screws'});
      hardwareTray(k,1005,575,.72,{label:'12× CAMS',filled:1,kind:'cams'});
    }},
    {z:820,draw:()=>dustMotes(k,{count:18,alpha:.38})}
  ]);
  k.godrays(640,-80,{alpha:.22,spread:1.1,color:'#ffe9a8'});
  k.grade('golden',.35);
  k.vignette(.38);
  k.nameCard('DR. MATTHEW','Chief Flat-Pack Archaeologist',1.0,4.5,{x:70,y:535,color:GOLD});
  docStamp(k,'DIG SITE 4B · LIVING ROOM');
}

// 5.8 - 11.0s: Unsealing the cardboard slab & raising the golden Allen key.
function shotUnseal(k){
  const rip=k.p(6.1,7.3,'out');
  const rise=k.p(7.5,10.2,'expoOut');
  const z=mix(1.0,1.14,k.p(5.8,11.0,'inOut'));
  k.cam({x:640,y:370,zoom:z,shake:k.on(6.1,6.5)?6*(1-k.p(6.1,6.5)):0},()=>{
    loungeBg(k,{scale:1.5});
    excavationRug(k,640,565,920,270);
    k.actor('m',330,615,1.02,{motion:'present',from:6.0,emotion:'triumphant',gaze:'right'});
    k.actor('k',955,615,1.02,{motion:'celebrate',from:7.5,emotion:'excited',gaze:'left',flip:true});
    flatPackBox(k,640,535,1.02,{open:rip});
    hardwareTray(k,370,610,.78,{label:'48× SCREWS',filled:1,kind:'screws'});
    hardwareTray(k,910,610,.78,{label:'12× CAMS',filled:1,kind:'cams'});
    if(k.t>7.3){
      const ky=mix(480,260,rise);
      allenKey(k,640,ky,mix(.6,1.28,rise),{rot:mix(-35,12,rise),glow:rise});
    }
  });
  if(k.t>7.4){
    k.godrays(640,180,{alpha:.36*rise,spread:1.5,color:'#ffe78a'});
    k.flare(640,245,{color:'#ffd86b',alpha:.55*rise,width:760});
  }
  k.grade('golden',.45);
  k.vignette(.42);
  docStamp(k,'ARTIFACT RECOVERED · 1× HEX');
}

// 11.0 - 16.0s: Designed Scandinavian Blueprint Title Sequence.
function shotTitle(k){
  const u=k.p(11.0,16.0,'linear');
  k.bg(k.lin(0,0,0,720,DEEP,COBALT));
  k.grid({gap:48,color:'#ffffff18',dx:u*28,dy:u*16});
  // Blueprint frame & corner crosshairs
  k.rr(42,42,1196,636,8,'none',{stroke:'#ffffff66',width:2.5});
  k.rr(56,56,1168,608,4,'none',{stroke:'#ffffff28',width:1.5});
  // Animated golden Allen key hero emblem
  const keyIn=k.p(11.15,12.1,'back');
  k.layer({x:235,y:365,scale:keyIn*1.38,rot:mix(-90,-14,k.p(11.15,12.4,'expoOut'))+Math.sin(k.t*1.8)*3},()=>{
    allenKey(k,0,0,1,{glow:.75});
  });
  // Dimension trace lines around the title
  const tr=k.p(11.4,13.0,'out');
  k.trace([[390,235],[1130,235]],tr,GOLD,3,{dash:[10,6]});
  k.trace([[390,468],[1130,468]],tr,GOLD,3,{dash:[10,6]});
  // Main title & tagline
  k.kinetic('THE ALLEN KEY',755,350,{start:11.3,stagger:.1,by:'word',style:'slam',size:122,font:'Anton',weight:400,fill:'#ffffff',stroke:INK,width:10,end:15.95});
  const subA=k.p(12.2,12.8)*(1-k.p(15.5,15.95));
  k.text('Forty-eight screws. One extra dowel.',755,432,{size:34,font:'Lora',italic:true,weight:600,fill:GOLD_HI,alpha:subA});
  k.text('A RIZZTV ARCHAEOLOGICAL DOCUMENTARY',755,205,{size:20,font:'Montserrat',weight:800,fill:'#a8c7ff',tracking:3,alpha:subA});
  compassOverlay(k,1125,148,46,{sweep:mix(0,320,k.p(11.2,14.5,'out'))});
  k.godrays(235,340,{alpha:.22,spread:1.2,color:'#ffe78a'});
  k.vignette(.3);
}

// 16.0 - 25.0s: Act 1 — Deciphering Step 4 (Giant Wordless Manual + Warning Pictograms).
function shotStep4(k){
  const tr=k.p(17.2,21.8,'inOut');
  const zoom=mix(1.0,1.08,k.p(16.0,25.0,'inOut'));
  k.bg(k.lin(0,0,1280,720,'#102854','#1c4b9e'));
  k.grid({gap:56,color:'#ffffff14'});
  k.cam({x:640,y:352,zoom},()=>{
    // Giant crisp Scandinavian blueprint manual page in center
    manualPage(k,640,326,1.16,{step:'4',traceProgress:tr,showWarnings:true});
    // Matthew and Kyle studying from either side, faces well above caption zone
    k.actor('m',148,615,1.04,{motion:'point',from:16.4,emotion:'confident',gaze:'right'});
    k.actor('k',1132,615,1.04,{motion:'concerned',from:19.8,emotion:'nervous',gaze:'left',flip:true});
  });
  k.nameCard('KYLE','Panel Orientation Specialist',16.6,19.8,{x:820,y:535,color:'#7fe7ff'});
  docStamp(k,'STEP 4 · PICTOGRAM ANALYSIS');
}

// 25.0 - 33.5s: Act 1 — Split Screen: Matthew translates while Kyle holds Panel C upside down.
function shotPanelC(k){
  const u=k.p(25.0,33.5,'linear');
  const leftPanel=()=>{
    k.bg(DEEP);
    k.grid({gap:44,color:'#ffffff18',dx:-u*40});
    manualPage(k,315,245,.64,{step:'4',traceProgress:1,showWarnings:false});
    k.actor('m',285,655,1.22,{motion:'argue',from:30.8,emotion:k.t>30.8?'impatient':'confident',gaze:'right'});
    compassOverlay(k,545,112,38,{sweep:270});
    k.text('TRANSLATOR',310,82,{size:24,font:'Montserrat',weight:900,fill:GOLD_HI});
  };
  const rightPanel=()=>{
    loungeBg(k,{scale:1.5,y:350});
    k.actor('k',970,615,1.18,{motion:'present',from:28.5,emotion:'warm',gaze:'left',flip:true});
    // Kyle proudly holding Panel C completely upside down!
    const bob=Math.sin(k.t*3)*4;
    k.layer({x:935,y:365+bob,rot:180+Math.sin(k.t*2)*3},()=>{
      k.rr(-145,-28,290,56,6,'#e5c792',{stroke:INK,width:4});
      k.circle(-115,0,7,'#cbd5e1',{stroke:INK,width:2});
      k.circle(115,0,7,'#cbd5e1',{stroke:INK,width:2});
      k.text('PANEL C · THIS SIDE UP',0,8,{size:19,font:'Montserrat',weight:900,fill:DEEP});
    });
    k.text('FIELD ENGINEER',965,92,{size:24,font:'Montserrat',weight:900,fill:'#ffffff',stroke:INK,width:5});
  };
  k.split([
    {pts:[[0,0],[656,0],[612,720],[0,720]],draw:leftPanel},
    {pts:[[656,0],[1280,0],[1280,720],[612,720]],draw:rightPanel}
  ],{gap:10,color:GOLD});
  k.vignette(.3);
}

// 33.5 - 41.5s: Act 2 Montage Part 1 — Heroic Allen key close-up, counter climbing 0 -> 12/48.
function shotMontage1(k){
  const u=k.p(33.5,41.5,'linear');
  const screws=Math.round(mix(2,12,k.p(33.5,40.5,'out')));
  // Ratchet quarter-turns every 0.8s
  const cycle=(k.t-33.5)/.8;
  const turnIdx=Math.floor(cycle),turnFrac=cycle-turnIdx;
  const keyRot=turnIdx*90+ease.expoOut(clamp(turnFrac*2.2))*90;
  k.bg(k.lin(0,0,1280,720,'#0c1d3d','#1a3a7a'));
  k.rays(640,340,'#ffffff0a',{count:18,speed:.025,r:1100});
  k.cam({x:640,y:345,zoom:mix(1.0,1.12,u),shake:turnFrac<.14?5:0},()=>{
    // Giant close-up birch plank & hex screw socket
    k.rr(160,148,960,330,16,'#e5c792',{stroke:INK,width:6});
    k.circle(640,312,74,'#94a3b8',{stroke:INK,width:5});
    k.circle(640,312,50,'#cbd5e1',{stroke:INK,width:4});
    // Hex socket recess
    const hex=Array.from({length:6},(_,i)=>{const a=i/6*TAU+keyRot*Math.PI/180;return [640+Math.cos(a)*25,312+Math.sin(a)*25]});
    k.poly(hex,'#1e293b',{stroke:INK,width:3});
    // Spinning golden Allen key anchored on the hex socket
    k.layer({x:640,y:312,rot:keyRot},()=>{
      allenKey(k,-76,-56,1.25,{glow:.85});
    });
    // Spark burst on each ratchet click
    k.burst(640,312,33.5+turnIdx*.8,{color:GOLD_HI,count:10,r0:40,r1:140,dur:.32,width:5});
  });
  k.godrays(640,120,{alpha:.28,spread:1.4,color:'#ffe78a'});
  screwCounterHud(k,1055,108,screws,48,{stepLabel:'HOUR TWO · FASTENING'});
  k.vignette(.35);
}

// 41.5 - 49.5s: Act 2 Montage Part 2 — Bookshelf rising, counter climbing 12/48 -> 36/48.
function shotMontage2(k){
  const u=k.p(41.5,49.5,'inOut');
  const screws=Math.round(mix(12,36,k.p(41.5,48.5,'out')));
  const build=mix(.22,.78,k.p(41.5,49.2,'out'));
  k.stage3d({x:mix(590,685,u),y:mix(368,342,u),z:mix(-40,95,u),lens:980,focus:1000,aperture:8},[
    {z:1750,draw:()=>loungeBg(k,{scale:2.25,y:350})},
    {z:1040,draw:()=>{
      excavationRug(k,640,565,860,245);
      bookshelf(k,640,565,1.06,{build});
    }},
    {z:980,draw:()=>{
      k.actor('m',355,610,1.0,{motion:'typing',from:41.5,emotion:'confident',gaze:'right'});
      k.actor('k',925,610,1.0,{motion:'celebrate',from:45.4,emotion:'excited',gaze:'left',flip:true});
      hardwareTray(k,230,600,.72,{label:'48× SCREWS',filled:1-screws/48,kind:'screws'});
      hardwareTray(k,1050,600,.72,{label:'12× CAMS',filled:.35,kind:'cams'});
    }},
    {z:800,draw:()=>dustMotes(k,{count:16,alpha:.3})}
  ]);
  screwCounterHud(k,1055,108,screws,48,{stepLabel:'HOUR FOUR · CAM LOCKS'});
  k.grade('tealOrange',.25);
  k.vignette(.35);
}

// 49.5 - 57.5s: Glorious Completion (48/48) -> Sudden Vertigo Snap on the Rug!
function shotCompletion(k){
  if(k.t<55.6){
    const u=k.p(49.5,55.6,'out');
    const screws=Math.round(mix(36,48,k.p(49.5,51.2,'out')));
    k.stage3d({x:640,y:mix(390,342,u),z:mix(-20,70,u),lens:980},[
      {z:1750,draw:()=>loungeBg(k,{scale:2.2,y:350})},
      {z:1020,draw:()=>{
        excavationRug(k,640,565,860,245);
        bookshelf(k,640,565,1.15,{build:1});
        // The tiny ominous wooden dowel sitting right in front on the rug
        woodenDowel(k,640,602,.32,{rot:12,glow:k.p(53.2,55.5)});
      }},
      {z:970,draw:()=>{
        k.actor('m',340,608,1.02,{motion:'triumphant',from:49.6,emotion:'triumphant',gaze:'camera'});
        k.actor('k',940,608,1.02,{motion:k.t<53.2?'celebrate':'surprised',from:53.2,emotion:k.t<53.2?'excited':'nervous',gaze:k.t<53.2?'camera':'left',flip:true});
      }}
    ]);
    k.godrays(640,-40,{alpha:.36,spread:1.2,color:'#ffe9a8'});
    k.flare(640,150,{color:'#ffe78a',alpha:.42,width:720});
    screwCounterHud(k,1055,108,screws,48,{stepLabel:'FJÄLLBÖK COMPLETE'});
    k.grade('golden',.45);
  }else{
    // 55.6 - 57.5s: Vertigo dolly zoom onto Dr. Matthew's horrified realization!
    const vu=k.p(55.6,57.4,'expoOut');
    const vcam=k.vertigo(vu,{subject:1000,from:1000,to:460});
    k.stage3d({x:640,y:355,roll:-4*vu,shake:6*(1-vu),...vcam},[
      {z:1800,draw:()=>loungeBg(k,{scale:3.2,y:360})},
      {z:1000,draw:()=>k.actor('m',640,980,2.05,{motion:'surprised',from:55.6,emotion:'nervous',gaze:'camera',shadow:false})}
    ]);
    k.grade('cold',.55);
  }
  k.vignette(.42);
}

// 57.5 - 71.5s: SHOWSTOPPER — 2.39 Bullet-Time Orbit of PART #101350 via k.atTime().
function shotBulletTime(k){
  // IMPORTANT: Compute ALL real-timeline progress values BEFORE entering k.atTime(st, ...)
  const FREEZE=58.2;
  const realT=k.t;
  const u=clamp((realT-57.5)/14.0);
  const orbitU=clamp((realT-FREEZE)/12.5);
  const orbitAng=orbitU*TAU*0.85;
  const camX=640+Math.sin(orbitAng)*240;
  const camY=350-Math.sin(orbitU*Math.PI)*36;
  const camZ=mix(-40,210,Math.sin(orbitU*Math.PI));
  const camRoll=Math.sin(orbitAng)*4.5;
  const letterRatio=mix(1.78,2.39,ease.inOut(clamp((realT-57.5)/1.1)));
  const hudA1=ease.out(clamp((realT-58.6)/.7));
  const hudA2=ease.out(clamp((realT-60.4)/.7));
  const hudA3=ease.out(clamp((realT-62.2)/.7));
  const hudA4=ease.out(clamp((realT-64.0)/.7));
  const st=realT<FREEZE?realT:FREEZE;

  k.stage3d({x:camX,y:camY,z:camZ,lens:980,focus:1000,aperture:22,roll:camRoll},[
    {z:1850,draw:()=>k.atTime(st,()=>{
      loungeBg(k,{scale:2.8,y:360});
      k.rect(-1600,-900,4480,2520,'#07142e',{alpha:.58});
    })},
    {z:1320,draw:()=>k.atTime(st,()=>{
      bookshelf(k,640,565,1.08,{build:1});
      k.actor('m',340,605,.96,{motion:'surprised',from:57.5,emotion:'nervous',gaze:'right',shadow:false});
      k.actor('k',940,605,.96,{motion:'surprised',from:57.5,emotion:'nervous',gaze:'left',flip:true,shadow:false});
    })},
    {z:1080,draw:()=>k.atTime(st,()=>{
      excavationRug(k,640,535,980,300);
    })},
    {z:1000,draw:()=>k.atTime(st,()=>{
      // The lone hero wooden dowel suspended in cosmic forensic focus
      woodenDowel(k,640,388,1.95,{rot:Math.sin(orbitAng)*10,orbit:orbitAng,glow:.95});
    })},
    {z:820,draw:()=>{
      // Frozen dust motes floating in 3D foreground parallax
      for(let i=0;i<36;i++){
        const dx=rnd(i,21)*1560-140,dy=rnd(i,22)*560+80;
        k.circle(dx,dy,2+rnd(i,23)*3.8,GOLD_HI,{alpha:.55});
      }
    }}
  ]);

  // Cosmic godrays & golden lens flare
  k.godrays(640,-40,{alpha:.42,spread:1.15,color:'#ffe78a',count:11});
  k.flare(640,380,{color:'#ffe082',alpha:.42*(.6+.4*Math.sin(u*Math.PI)),width:820});
  k.grade('cold',.32);

  // Crisp forensic telemetry callout badges (kept clear of 2.39 letterbox bars y=92..628)
  const badge=(x,y,title,val,alpha,accent=GOLD)=>{
    if(alpha<=.02)return;
    k.layer({x,y,alpha,scale:mix(.86,1,alpha)},()=>{
      k.rr(-172,-32,344,64,8,'#0a1a3be6',{stroke:accent,width:2.5});
      k.text(title,-154,-6,{size:13,font:'DejaVu Sans Mono',weight:700,fill:'#a8c7ff',align:'left',small:true,quiet:true});
      k.text(val,-154,21,{size:22,font:'Montserrat',weight:900,fill:accent,align:'left',max:308});
    });
  };
  badge(235,172,'FORENSIC SPECIMEN','PART #101350',hudA1,GOLD_HI);
  badge(1045,172,'HARDWARE AUDIT','SCREWS USED: 48/48',hudA2,'#34d399');
  badge(235,515,'STRUCTURAL SCAN','SHELF STABILITY: 94%',hudA3,'#7fe7ff');
  badge(1045,515,'ANOMALY DETECTED','UNEXPLAINED DOWELS: 1',hudA4,'#ff7b72');

  k.vignette(.45);
  k.letterbox(letterRatio,'#060b16');
}

// 71.5 - 82.0s: Resolution — Kyle nudges the shelf (3-degree wobble), Matthew declares it a spare.
function shotResolution(k){
  const letterRatio=mix(2.39,1.78,ease.out(k.p(71.5,72.6,'linear')));
  // Damped 3-degree wobble starting at t=73.4s when Kyle nudges it!
  const wt=Math.max(0,k.t-73.4);
  const wobble=wt>0?3*Math.sin(wt*9.5)*Math.exp(-wt*1.05):0;
  k.cam({x:640,y:362,zoom:mix(1.0,1.06,k.p(71.5,82.0,'inOut'))},()=>{
    loungeBg(k,{scale:1.55});
    excavationRug(k,640,565,860,245);
    bookshelf(k,640,565,1.15,{build:1,wobble});
    k.actor('m',340,608,1.04,{motion:k.t>77.5?'deadpan':'think',from:77.5,emotion:'deadpan',gaze:'camera'});
    k.actor('k',920,608,1.04,{motion:k.on(73.0,74.8)?'point-left':'nod',from:73.0,emotion:k.t>77.5?'warm':'nervous',gaze:'left',flip:true});
    // The spare dowel still sitting politely on the rug
    woodenDowel(k,640,602,.32,{rot:12,glow:.25});
  });
  // Wobble angle readout during the nudge test
  if(k.on(73.5,77.6)){
    const a=k.inOut(73.5,77.6,.3,.4,'out');
    k.layer({x:640,y:115,alpha:a},()=>{
      k.rr(-170,-28,340,52,8,'#0e2248dd',{stroke:GOLD,width:2.5});
      k.text('WOBBLE: 3° · HOLDING',0,6,{size:23,font:'Montserrat',weight:900,fill:GOLD_HI});
    });
  }
  k.grade('golden',.25);
  k.vignette(.35);
  if(letterRatio>1.79)k.letterbox(letterRatio,'#060b16');
}

// 82.0 - 90.0s: Blueprint Archive Credits Roll.
function shotCredits(k){
  k.bg(k.lin(0,0,0,720,'#091836',DEEP));
  k.grid({gap:52,color:'#ffffff12',dy:-k.p(82,90,'linear')*140});
  // Subtle rotating golden Allen key watermark
  k.layer({x:640,y:360,alpha:.12,rot:k.t*12},()=>allenKey(k,0,0,2.4,{glint:false}));
  k.credits([
    'THE ALLEN KEY',
    'Forty-eight screws. One extra dowel.',
    '',
    'STARRING',
    'Dr. Matthew  ·  Chief Flat-Pack Archaeologist',
    'Kyle  ·  Panel Orientation Specialist',
    '',
    'SPECIMENS',
    'FJÄLLBÖK Bookshelf  ·  48 Screws  ·  12 Cam Locks',
    'PART #101350  ·  Unexplained Birch Dowel',
    '',
    'A RizzTV Original  ·  Fiction · Synthetic'
  ],82.0,90.0,{size:28});
  k.vignette(.4);
}

// 90.0 - 98.0s: Post-Credits Stinger — Velvet Museum Drawer with 11 Mystery Allen Keys + Dowel.
function shotStinger(k){
  const open=k.p(90.3,92.0,'expoOut');
  const tuck=k.p(92.0,93.4,'back');
  k.bg('#12080d');
  k.cam({x:640,y:360,zoom:mix(.96,1.06,k.p(90.0,98.0,'inOut'))},()=>{
    velvetDrawer(k,640,340,1.02,{open,dowelIn:tuck});
  });
  k.spot([[640,345,470]],{dark:.55,color:'#090408'});
  k.godrays(640,-40,{alpha:.22,spread:1.0,color:'#ffe78a'});
  k.vignette(.45);
  k.fade(96.7,98.0,{out:true,color:'#000000'});
}

const shots=[
  [5.8,shotColdOpen],
  [11.0,shotUnseal],
  [16.0,shotTitle],
  [25.0,shotStep4],
  [33.5,shotPanelC],
  [41.5,shotMontage1],
  [49.5,shotMontage2],
  [57.5,shotCompletion],
  [71.5,shotBulletTime],
  [82.0,shotResolution],
  [90.0,shotCredits],
  [98.1,shotStinger]
];

export default defineFilm({
  id:'the-allen-key',
  title:'THE ALLEN KEY',
  tagline:'Forty-eight screws. One extra dowel.',
  seconds:98,
  cast:{
    m:{...W.cast.m,name:'Dr. Matthew'},
    k:W.cast.k
  },
  ads:[],
  lines:[
    {from:0.6,to:3.8,who:null,text:'Site 4B. A living room. Untouched since Sunday.'},
    {from:4.0,to:5.8,who:'m',text:'Behold. FJÄLLBÖK.'},
    {from:6.0,to:8.7,who:'k',text:'Forty-eight screws. Twelve cam locks.'},
    {from:8.9,to:10.9,who:'m',text:'And one hexagonal relic.'},
    {from:16.4,to:19.7,who:'m',text:'No words. Only ancient Scandinavian pictograms.'},
    {from:20.0,to:22.6,who:'k',text:'This stick figure looks very sad.'},
    {from:22.8,to:25.0,who:'m',text:'It warns: no crying alone.'},
    {from:25.4,to:28.5,who:'m',text:'Align Panel C with dowels four through nine.'},
    {from:28.7,to:30.8,who:'k',text:'Done. It looks artisanal.'},
    {from:31.0,to:33.5,who:'m',text:'Kyle, that panel is upside down.'},
    {from:34.0,to:37.3,who:null,text:'Hour two. Twelve of forty-eight screws secured.'},
    {from:37.6,to:41.1,who:'k',text:'My thumb has achieved a new geometric shape.'},
    {from:42.0,to:45.2,who:'m',text:'Thirty-six screws in. The cam locks sing.'},
    {from:45.6,to:49.1,who:'k',text:'I forgot to call a friend, and I feel brave.'},
    {from:50.0,to:53.0,who:'m',text:'Forty-eight of forty-eight. A monument.'},
    {from:53.4,to:55.6,who:'k',text:'Wait. What is on the rug?'},
    {from:58.2,to:61.8,who:null,text:'Part 101350. One unexplained extra dowel.'},
    {from:62.2,to:65.5,who:'k',text:'Every single hole is full. Where does it go?'},
    {from:66.0,to:70.0,who:'m',text:'Forty-eight screws used. Ninety-four percent stable.'},
    {from:72.0,to:74.3,who:'k',text:'Let us test the structure.'},
    {from:74.7,to:77.5,who:null,text:'Three degrees of wobble. It holds.'},
    {from:77.8,to:81.6,who:'m',text:'It is a spare. Do not speak of it again.'},
    {from:92.2,to:96.4,who:null,text:'Exhibit twelve. Joined by eleven other mystery Allen keys.'}
  ],
  draw(k){
    k.captionStyle=CAP;
    const hit=shots.find(([end])=>k.t<end)??shots.at(-1);
    hit[1](k);
    // Crisp blueprint-cobalt wipes & whip transitions between acts
    k.wipe(11.0,{type:'bars',colors:[DEEP,COBALT,GOLD],dur:.48});
    k.wipe(16.0,{type:'slide',color:COBALT,dur:.44});
    k.wipe(33.5,{type:'bars',colors:[DEEP,GOLD],dur:.4});
    k.wipe(82.0,{type:'iris',color:'#091836',dur:.55});
    k.fade(0,.55,{out:false,color:'#000000'});
  },
  sound(s){
    // Quiet living-room studio ambience bed for audio continuity
    s.bed('amb_studio_room',0,97.5,.16);

    // 0 - 11s: Archaeological expedition opening (Nordic pad + strings + solemn bell)
    s.music({
      bpm:88,chords:'Dm Bb C A',beatsPerChord:4,
      drums:{boom:'X...............',shaker:'..x...x...x...x.'},
      parts:[
        {voice:'pad',pattern:'x...............',octave:3,mode:'chord',length:16,gain:.42},
        {voice:'strings',pattern:'x.......x.......',octave:4,mode:'fifth',length:8,gain:.32},
        {voice:'marimba',pattern:'x...x...x.x.x...',octave:4,mode:'arp',length:2,gain:.24}
      ],
      melody:[{voice:'bell',notes:'D5:8 F5:4 A5:4 G5:8 E5:8',gain:.34,loop:true}]
    },{from:0,to:11.0,gain:.48,fadeIn:.4,fadeOut:.3});

    // 11 - 16s: Grand Scandinavian Title Fanfare
    s.music({
      bpm:104,chords:'D G A D',beatsPerChord:2,
      drums:{boom:'X.......X.......',crash:'X...............',snare:'....x.......x...'},
      parts:[
        {voice:'strings',pattern:'x.......',octave:4,mode:'chord',length:8,gain:.42},
        {voice:'bass',pattern:'x...x...',octave:2,mode:'root',length:4,gain:.45}
      ],
      melody:[{voice:'brass',notes:'D4:4 A4:4 F#5:4 E5:4 D5:8 A4:8',gain:.55}]
    },{from:11.0,to:16.0,gain:.58,fadeOut:.3});

    // 16 - 33.5s: Act 1 Deciphering Step 4 (curious Nordic pizzicato & marimba)
    s.music({
      bpm:108,chords:'Am F Dm E',beatsPerChord:4,
      drums:{wood:'x...x...x...x...',hat:'..x...x...x...x.'},
      parts:[
        {voice:'pluck',pattern:'x.x.x.x.x.x.x.x.',octave:4,mode:'arp',length:1,gain:.34},
        {voice:'bass',pattern:'x.......x...x...',octave:2,mode:'root',length:4,gain:.38},
        {voice:'pad',pattern:'x...............',octave:3,mode:'chord',length:16,gain:.26}
      ],
      melody:[{voice:'marimba',notes:'A4:4 C5:2 E5:2 D5:4 C5:4 B4:4 G#4:4 A4:8',gain:.36,loop:true}]
    },{from:16.0,to:33.5,gain:.44,fadeIn:.2,fadeOut:.25});

    // 33.5 - 55.6s: Act 2 Heroic Assembly Montage (Nordic synth + brass + driving ratchet percussion)
    s.music({
      bpm:124,chords:'Dm Bb F C',beatsPerChord:4,
      drums:{kick:'x...x...x...x...',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.',wood:'..x...x...x...x.'},
      parts:[
        {voice:'saw',pattern:'x..xx..xx..xx...',octave:3,mode:'fifth',length:2,gain:.3},
        {voice:'bass',pattern:'x.x.x.x.x.x.x.x.',octave:2,mode:'root',length:2,gain:.46},
        {voice:'strings',pattern:'x...............',octave:4,mode:'chord',length:16,gain:.34}
      ],
      melody:[{voice:'brass',notes:'D5:4 F5:4 A5:6 G5:2 F5:4 E5:4 D5:8',gain:.44,loop:true}]
    },{from:33.5,to:55.6,gain:.52,fadeIn:.15,fadeOut:.1});

    // 57.5 - 71.5s: Showstopper 2.39 Bullet-Time Cosmic Mystery Score
    s.music({
      bpm:76,chords:'Dm C Bb A',beatsPerChord:4,
      drums:{boom:'X...............'},
      parts:[
        {voice:'choir',pattern:'x...............',octave:4,mode:'chord',length:16,gain:.45},
        {voice:'pad',pattern:'x...............',octave:3,mode:'chord',length:16,gain:.4},
        {voice:'sub',pattern:'x...............',octave:2,mode:'root',length:16,gain:.42}
      ],
      melody:[{voice:'bell',notes:'A5:6 F5:6 D5:4 E5:8 -:8',gain:.38,loop:true}]
    },{from:57.5,to:71.5,gain:.54,fadeIn:.35,fadeOut:.4});

    // 71.5 - 90.0s: Solemn Resolution & Credits Theme
    s.music({
      bpm:92,chords:'F C Dm Bb',beatsPerChord:4,
      drums:{shaker:'..x...x...x...x.'},
      parts:[
        {voice:'strings',pattern:'x...............',octave:4,mode:'chord',length:16,gain:.4},
        {voice:'piano',pattern:'x...x...x...x...',octave:4,mode:'arp',length:4,gain:.34},
        {voice:'bass',pattern:'x.......x.......',octave:2,mode:'root',length:8,gain:.34}
      ],
      melody:[{voice:'brass',notes:'C5:4 A4:4 F4:8 G4:4 A4:4 Bb4:8',gain:.3,loop:true}]
    },{from:71.5,to:90.0,gain:.46,fadeIn:.3,fadeOut:.6});

    // 90.0 - 97.6s: Stinger Museum Vault Cue
    s.music({
      bpm:84,chords:'Dm A Dm',beatsPerChord:4,
      drums:{},
      parts:[{voice:'pad',pattern:'x...............',octave:3,mode:'chord',length:16,gain:.42}],
      melody:[{voice:'bell',notes:'D5:4 F5:4 A5:8 -:4 D5+F5+A5:12',gain:.46}]
    },{from:90.0,to:97.6,gain:.48,fadeIn:.25,fadeOut:1.0});

    // Targeted SFX on every visible impact & comedy beat
    const q=(r,t,gain=.48,o={})=>s.q(r,t,{gain,...o});
    q('carton_thump',.4,.42);
    q('paper_tear',6.15,.55);
    q('paper_rustle',6.7,.4);
    q('commercial_sparkle',7.6,.5);
    q('impact_boom',11.0,.45);
    q('paper_rustle',16.2,.45);
    q('commercial_pop',25.0,.4);
    q('impact_thud',28.7,.38);
    // Allen key ratchet clicks during heroic close-up
    for(let t=33.5;t<41.2;t+=.8){
      q('gameshow_wheel_tick',t,.42,{rate:1.1});
      q('impact_metal_clang',t+.2,.22,{rate:1.6});
    }
    q('impact_metal_clang',44.2,.32,{rate:1.3});
    q('impact_metal_clang',48.0,.35,{rate:1.4});
    q('music_fanfare_short',50.0,.42);
    q('commercial_sparkle',51.2,.45);
    // Sudden rug discovery & vertigo snap!
    q('music_suspense_stab',55.6,.58);
    q('sub_drop',55.7,.55);
    q('reverse_swell',56.8,.45);
    q('impact_boom',57.5,.5);
    q('commercial_sparkle',58.6,.35);
    // 3-degree wobble wood creak!
    q('door_open_creak',73.4,.52,{rate:.82});
    q('impact_thud',75.6,.35);
    // Post-credits velvet museum drawer
    q('drawer_open',90.3,.62);
    q('commercial_sparkle',92.1,.48);
  }
});
