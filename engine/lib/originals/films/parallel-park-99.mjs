// PARALLEL PARK '99: High-stakes 1990s live Olympic sports broadcast of a suburban parallel park.
import {defineFilm,ease,clamp,mix,rnd,TAU} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import * as N from '../../shows/nobody-asked/world.mjs';
import * as A from './parallel-park-99-art.mjs';

const {NAVY,NAVY2,GOLD,LIME,CRIMSON,WHITE,INK}=A;

const lines=[
  {from:0.6,to:4.2,who:null,text:'Live from Maple Street. Space 4B awaits.'},
  {from:4.6,to:7.2,who:'m',text:'Four centimetres. Pure geometry.'},
  {from:7.5,to:9.8,who:'k',text:'I forgot which hand is left.'},
  {from:17.4,to:20.4,who:null,text:'Attempt one. The telestrator sees a path.'},
  {from:20.6,to:22.4,who:'m',text:'Engaging reverse.'},
  {from:22.8,to:25.5,who:'k',text:'LEFT! No, MY left! Stop! Keep going!'},
  {from:25.8,to:28.3,who:'m',text:'Those are opposite instructions!'},
  {from:28.8,to:31.6,who:'k',text:'Good news: you found the cone.'},
  {from:32.8,to:35.6,who:'j',text:'Cone contact. Penalty review.'},
  {from:36.5,to:40.1,who:null,text:'Instant replay. Look at that rear bumper.'},
  {from:40.4,to:43.6,who:'m',text:'The cone lunged into my blind spot.'},
  {from:44.4,to:47.8,who:'k',text:'Technically, we are parallel to Sweden.'},
  {from:48.6,to:51.6,who:'m',text:'Final attempt. Watch a master work.'},
  {from:52.4,to:55.6,who:null,text:'Final reverse. The stadium holds its breath.'},
  {from:57.9,to:61.4,who:'k',text:'I cannot look, so two thumbs up!'},
  {from:62.8,to:65.6,who:'m',text:'Handbrake on. Nailed it.'},
  {from:65.9,to:67.8,who:'j',text:'Measuring.'},
  {from:68.6,to:72.4,who:null,text:'Photo finish: 1.42 metres from the curb.'},
  {from:72.6,to:74.4,who:'m',text:'Room to breathe.'},
  {from:75.0,to:77.4,who:'j',text:'Ten point zero. Historic.'},
  {from:77.6,to:79.8,who:'k',text:'I taught him that!'},
  {from:80.5,to:84.1,who:'m',text:'I would like to thank my side mirrors.'},
  {from:94.8,to:97.4,who:'k',text:"Psst. You're in a fire lane."}
];

const two=n=>String(Math.floor(n)).padStart(2,'0');
const fmtClock=t=>`00:${two(t%60)}`;
const bug=(k,o={})=>A.scorebug(k,{clock:fmtClock(k.t),...o});

// Broadcast stock polish (lightweight for fast frame times)
function broadcastLook(k,{scan=.07,vig=.24}={}){
  if(scan>0)k.scanlines(scan);
  if(vig>0)k.vignette(vig,'10,20,40');
}

// Rival parked sedans framing Space #4B in side view
function rivalCarsSide(k){
  A.hatchbackSide(k,132,638,{scale:.84,color:'#2c5d8a',roof:'#d6e2f0',stripe:null,number:null});
  A.hatchbackSide(k,1148,638,{scale:.84,color:'#7a313a',roof:'#e8d6d8',stripe:null,number:null});
}

// Overhead Maple Street layout (curb on left at x=330, street on right)
function overheadStreet(k,{fireLane=false}={}){
  // grass & hedge strip on left
  k.rect(-80,-80,300,880,'#2b6140');
  for(let y=-20;y<760;y+=78)k.circle(90+rnd(y,2)*24,y,48,'#214d33',{stroke:INK,width:3});
  // sidewalk
  k.rect(200,-80,126,880,'#cfd5de');
  for(let y=0;y<760;y+=120)k.line([[200,y],[326,y]],'#9aa3b0',3);
  // curbstone
  k.rect(322,-80,22,880,fireLane?CRIMSON:'#9ba4b0',{stroke:INK,width:3});
  // asphalt road
  k.rect(344,-80,1020,880,'#343b47');
  // dashed yellow centre line
  for(let y=-40;y<760;y+=92)k.rect(860,y,14,52,GOLD,{alpha:.82});
  // Space #4B chalk bay
  k.line([[344,210],[560,210]],WHITE,7);
  k.line([[344,530],[560,530]],WHITE,7);
  k.line([[560,210],[560,530]],WHITE,5,{dash:[16,14],alpha:.7});
  k.text('SPACE #4B',452,382,{size:26,font:'Liberation Sans Narrow',weight:700,fill:WHITE,alpha:.42,small:true,quiet:true});
  // Parked rival sedans front (top) & rear (bottom)
  A.hatchbackTop(k,454,82,{scale:.92,rot:-90,color:'#2c5d8a',roof:'#d6e2f0',stripe:null,number:null});
  A.hatchbackTop(k,454,650,{scale:.92,rot:-90,color:'#7a313a',roof:'#e8d6d8',stripe:null,number:null});
}

// ---------- SHOTS ----------

// 0.0 - 4.5: Cold Open — Stadium Curb Establishing
function shotColdOpen(k){
  const u=k.p(0,4.5,'inOut');
  k.cam({x:640,y:mix(345,380,u),zoom:mix(1.0,1.14,u)},()=>{
    A.stadiumCurb(k);
    rivalCarsSide(k);
    A.trafficCone(k,416,650,{scale:.88});
    k.actor('k',610,492,.72,{emotion:'excited',motion:'big-wave',from:.8});
    k.actor('j',830,492,.72,{emotion:'deadpan',motion:'deadpan',gaze:'left'});
  });
  bug(k,{attempt:'PRE-HEAT'});
  broadcastLook(k);
}

// 4.5 - 7.4: Cockpit Fighter-Pilot Close-up (Matthew)
function shotCockpitMatt(k){
  const u=k.p(4.5,7.4,'linear');
  k.cam({zoom:1+u*.08,y:355},()=>{
    // car interior frame
    k.bg('#1a2638');
    // rear windshield view of stadium lights
    k.rr(110,50,1060,420,28,k.lin(0,50,0,470,'#1d4578','#6ea3d4'),{stroke:INK,width:10});
    for(const tx of [260,1020]){
      k.rr(tx-38,90,76,30,5,NAVY,{stroke:GOLD,width:2.5});
      for(let i=0;i<3;i++)k.circle(tx-20+i*20,105,6,'#fff9dc');
    }
    // seat headrest & Matthew close-up
    k.rr(490,260,300,480,50,'#2e3748',{stroke:INK,width:6});
    k.actor('m',640,1030,2.25,{emotion:'confident',motion:'think',from:4.7,shadow:false,feet:false});
    // fighter-pilot rearview mirror adjustment
    const mirRot=Math.sin(k.p(5.0,6.6,'inOut')*Math.PI)*9;
    k.layer({x:640,y:120,rot:mirRot},()=>{
      k.rect(-10,-80,20,62,'#262c36');
      k.rr(-148,-24,296,64,18,'#2b3342',{stroke:INK,width:5});
      k.rr(-136,-14,272,44,12,'#8ec4e8');
      k.text('CLEARANCE: 4 CM',0,15,{size:20,font:'Liberation Sans Narrow',weight:700,fill:NAVY,small:true,quiet:true});
    });
    // steering wheel rim bottom
    k.layer({x:640,y:680,rot:Math.sin(k.t*2.5)*10},()=>place(k,'prop.steering-wheel',0,40,{scale:2.2}));
  });
  k.nameCard('MATTHEW','0 CAREER PARALLEL PARKS',4.7,7.2,{x:64,y:504,color:GOLD});
  bug(k,{attempt:'PRE-HEAT'});
  broadcastLook(k);
}

// 7.4 - 10.0: Curbside Coach Close-up (Kyle)
function shotCoachKyle(k){
  const u=k.p(7.4,10.0,'linear');
  k.cam({zoom:1.02+u*.07,x:640,y:355},()=>{
    A.stadiumCurb(k);
    k.actor('k',640,1020,2.2,{emotion:'excited',motion:'point-left',from:7.6,shadow:false,feet:false});
    // neon lime spotter paddle in Kyle's hand area
    k.layer({x:835,y:405,rot:-16+Math.sin(k.t*12)*18},()=>{
      k.rect(-8,20,16,84,'#262c36',{stroke:INK,width:3});
      k.circle(0,-10,48,LIME,{stroke:NAVY,width:5});
      k.text('GO!',0,3,{size:32,font:'Liberation Sans Narrow',weight:700,fill:NAVY,small:true,quiet:true});
    });
  });
  k.nameCard('COACH KYLE','SPATIAL ADVISOR',7.6,9.8,{x:64,y:504,color:LIME});
  bug(k,{attempt:'PRE-HEAT'});
  broadcastLook(k);
}

// 10.0 - 17.0: Designed Title Sequence
function shotTitle(k){
  const t=k.t-10.0;
  A.titleLockup(k,t);
  broadcastLook(k,{scan:.09,vig:.28});
}

// 17.0 - 22.5: Attempt 1 — Overhead Tactical Diagram Camera
function shotOverheadAttempt1(k){
  const u=k.p(17.0,22.5,'inOut');
  overheadStreet(k);
  // Matthew's #99 hatchback pulling alongside Space #4B
  const cy=mix(145,275,k.p(17.2,21.0,'inOut'));
  const rot=mix(-90,-102,k.p(20.6,22.5,'in'));
  A.hatchbackTop(k,670,cy,{scale:.92,rot,wheelAngle:k.t>20.5?26:0,reverse:k.t>20.5});
  // Orange cone at rear corner of bay
  A.trafficCone(k,406,512,{scale:.62});
  // Impossibly optimistic lime telestrator S-curve
  A.telestratorArrow(k,[[670,275],[650,360],[570,415],[468,420],[452,370]],k.p(17.8,20.2,'inOut'),{color:LIME,width:8});
  if(k.t>18.6){
    const a=k.p(18.6,19.1);
    k.layer({x:770,y:445,alpha:a},()=>{
      k.rr(-118,-26,236,52,8,NAVY,{stroke:LIME,width:3});
      k.text('OPTIMAL ARC',0,10,{size:28,font:'Liberation Sans Narrow',weight:700,fill:LIME});
    });
  }
  // Coach Kyle icon on sidewalk
  k.circle(265,370,22,GOLD,{stroke:INK,width:3});
  k.text('K',265,379,{size:24,font:'Liberation Sans Narrow',weight:700,fill:NAVY,small:true,quiet:true});
  bug(k,{attempt:'ATT 1 / 2'});
  broadcastLook(k);
}

// 22.5 - 28.5: Split-Screen Curb-Clearance Cam
function shotSplitCurb(k){
  const rev=k.p(22.5,28.5,'inOut');
  k.bg(NAVY);
  k.split([
    {
      pts:[[0,0],[665,0],[595,720],[0,720]],
      draw:()=>{
        A.stadiumCurb(k);
        const m=k.t<24.2?'point-left':k.t<25.8?'point':'big-wave';
        k.actor('k',310,960,1.95,{emotion:'excited',motion:m,from:22.6,shadow:false,feet:false});
        k.rr(36,108,220,44,6,NAVY,{stroke:LIME,width:3});
        k.text('SPOTTER CAM',146,139,{size:24,font:'Liberation Sans Narrow',weight:700,fill:LIME});
      }
    },
    {
      pts:[[665,0],[1280,0],[1280,720],[595,720]],
      draw:()=>{
        k.cam({x:880,y:450,zoom:1.18},()=>{
          A.stadiumCurb(k);
          A.trafficCone(k,730,655,{scale:1.08});
          const cx=mix(1180,930,rev),cy=mix(625,652,rev);
          A.hatchbackSide(k,cx,cy,{scale:1.05,spin:-rev*16,rumble:.8,reverse:true,rot:-4});
        });
        k.rr(940,118,296,44,6,NAVY,{stroke:GOLD,width:3});
        k.text('CURB CLEARANCE CAM',1088,149,{size:24,font:'Liberation Sans Narrow',weight:700,fill:GOLD});
      }
    }
  ],{gap:10,color:GOLD});
  bug(k,{attempt:'ATT 1 / 2'});
  broadcastLook(k);
}

// Reusable Cone Tap action scene (used live at 28.5-32.5 and in slow-mo replay via k.atTime!)
function coneTapScene(k){
  const hit=30.2;
  const rev=k.p(28.5,hit,'inOut');
  const follow=k.p(hit,31.2,'out');
  const cx=mix(850,618,rev)-follow*28;
  const coneHit=k.p(hit,31.1,'expoOut');
  const shake=k.t>=hit&&k.t<hit+.45?(1-(k.t-hit)/.45)*14:0;
  k.cam({x:640,y:370,zoom:1.06,shake},()=>{
    A.stadiumCurb(k);
    rivalCarsSide(k);
    k.actor('k',610,492,.76,{emotion:k.t>=hit?'surprised':'excited',motion:k.t>=hit?'surprised':'big-wave',from:28.6});
    k.actor('j',850,492,.76,{emotion:'deadpan',motion:'deadpan',gaze:'left'});
    A.trafficCone(k,416-coneHit*54,650+coneHit*8,{scale:.9,tilt:-coneHit*86});
    A.hatchbackSide(k,cx,648,{
      scale:.92,spin:-(rev+follow*.15)*18,rumble:k.t<31.2?.9:0,reverse:k.t<31.2,
      driver:k=>k.actor('m',14,90,.66,{emotion:'confident',shadow:false,feet:false})
    });
  });
  if(k.t>=hit&&k.t<hit+.85){
    asset('shot.cartoon-boom').run(k,{start:hit,x:424,y:582,size:.65,word:'BONK'});
  }
}

// 28.5 - 32.5: The Cone Tap (Live)
function shotConeTap(k){
  coneTapScene(k);
  bug(k,{attempt:'ATT 1 / 2'});
  broadcastLook(k);
}

// 32.5 - 36.0: Chief Judge Reaction
function shotJudgeReview(k){
  const u=k.p(32.5,36.0,'linear');
  k.cam({x:640,y:355,zoom:1.02+u*.1},()=>{
    A.stadiumCurb(k);
    k.actor('j',640,1010,2.15,{emotion:'deadpan',motion:'deadpan',gaze:'camera',shadow:false,feet:false});
    // brass laser tape measure in judge's hand
    k.layer({x:482,y:455,rot:-10},()=>{
      k.rr(-44,-32,88,64,12,GOLD,{stroke:INK,width:4});
      k.circle(0,0,18,NAVY,{stroke:INK,width:2.5});
      k.circle(46,0,7,CRIMSON);
    });
  });
  k.nameCard('CHIEF JUDGE','OLYMPIC CURB OFFICIAL',32.8,35.6,{x:64,y:504,color:CRIMSON});
  bug(k,{attempt:'REVIEW',badge:'HOLD',badgeColor:GOLD});
  broadcastLook(k);
}

// 36.0 - 44.0: Slow-Motion Instant Replay via k.atTime()
function shotInstantReplay(k){
  const u=k.p(36.0,44.0,'linear');
  // Map 36..44s -> 29.4..31.1s (dramatic slow-motion replay of the cone tap)
  const replayT=mix(29.4,31.1,u);
  k.atTime(replayT,()=>coneTapScene(k));
  // Subtle broadcast replay tint + scanlines
  k.rect(0,0,1280,720,NAVY,{alpha:.12});
  k.scanlines(.15);
  // Telestrator lime circle & chalk arrow highlighting bumper-to-cone impact
  A.telestratorCircle(k,424,598,84,k.p(37.2,38.4,'out'),{color:LIME,label:'IMPACT ZONE'});
  A.telestratorArrow(k,[[630,420],[550,485],[482,542]],k.p(38.0,39.4,'out'),{color:LIME,width:7});
  // Pulsing INSTANT REPLAY bug (top-left below RizzTV ORIGINAL)
  const blink=Math.floor(k.t*2)%2===0?1:.72;
  k.layer({x:28,y:62,alpha:blink},()=>{
    k.rr(0,0,264,46,6,CRIMSON,{stroke:GOLD,width:3});
    k.circle(24,23,8,WHITE);
    k.text('INSTANT REPLAY',144,32,{size:24,font:'Liberation Sans Narrow',weight:700,fill:WHITE,tracking:1});
  });
  bug(k,{attempt:'0.25X SLO-MO',badge:'REPLAY',badgeColor:CRIMSON});
  k.vignette(.3,'10,20,40');
}

// 44.0 - 48.2: Overhead Telestrator Chalk Breakdown
function shotTelestratorBreakdown(k){
  overheadStreet(k);
  // Crooked hatchback + knocked cone
  A.trafficCone(k,374,528,{scale:.62,tilt:-82});
  A.hatchbackTop(k,556,422,{scale:.92,rot:-128,wheelAngle:30});
  // Green optimal arc vs red actual path
  A.telestratorArrow(k,[[670,275],[640,360],[550,410],[454,370]],1,{color:LIME,width:6,dash:[14,10]});
  A.telestratorArrow(k,[[670,275],[620,350],[556,422]],k.p(44.2,45.6,'out'),{color:CRIMSON,width:8,dash:[18,8]});
  A.telestratorCircle(k,556,422,126,k.p(44.6,45.8,'out'),{color:LIME});
  // Deviation callout
  const a=k.p(45.0,45.6);
  k.layer({x:960,y:250,alpha:a},()=>{
    k.rr(-205,-54,410,108,10,NAVY,{stroke:GOLD,width:4});
    k.text('DEVIATION: 38 DEG',0,-6,{size:36,font:'Liberation Sans Narrow',weight:700,fill:CRIMSON});
    k.text('MAPLE ST  VS  SWEDEN',0,34,{size:26,font:'Liberation Sans Narrow',weight:700,fill:WHITE});
  });
  bug(k,{attempt:'ANALYSIS',badge:'CHALK',badgeColor:NAVY2});
  broadcastLook(k);
}

// 48.2 - 52.0: Matthew Resets (Cockpit ECU)
function shotMattReset(k){
  const u=k.p(48.2,52.0,'inOut');
  k.cam({zoom:mix(1.06,1.24,u),y:340},()=>{
    k.bg('#141f30');
    k.rr(160,60,960,400,24,'#223c63',{stroke:INK,width:8});
    k.actor('m',640,1210,2.75,{emotion:'confident',motion:'deadpan',gaze:'camera',shadow:false,feet:false});
    // sweat drop on temple
    const dropY=240+k.p(49.2,51.4,'in')*70;
    k.ellipse(724,dropY,7,12,'#88d8ff',{stroke:INK,width:2});
  });
  // FINAL ATTEMPT banner
  const ban=ease.back(k.p(48.5,49.0,'linear'));
  k.layer({x:640,y:96,scale:ban},()=>{
    k.rr(-220,-34,440,68,8,GOLD,{stroke:NAVY,width:5});
    k.text('FINAL ATTEMPT',0,14,{size:44,font:'Liberation Sans Narrow',weight:700,fill:NAVY,tracking:3});
  });
  bug(k,{attempt:'ATT 2 / 2'});
  broadcastLook(k);
}

// 52.0 - 57.5: Attempt 2 — Dolly Zoom (Vertigo) on Rear Bumper Approaching Curb
function shotFinalReverseVertigo(k){
  const u=k.p(52.0,57.5,'inOut');
  const creep=k.p(52.0,57.5,'linear');
  k.stage3d({...k.vertigo(u,{subject:1000,from:1100,to:480}),y:385,shake:1.5},[
    {
      z:1900,
      draw:()=>k.layer({x:640,y:360,scale:3.3},()=>k.layer({x:-640,y:-360},()=>A.stadiumCurb(k)))
    },
    {
      z:1250,
      draw:()=>{
        A.hatchbackSide(k,140,650,{scale:.9,color:'#2c5d8a',roof:'#d6e2f0',stripe:null,number:null});
        A.trafficCone(k,420,660,{scale:.95});
      }
    },
    {
      z:1000,
      draw:()=>{
        const bx=mix(950,760,creep);
        A.hatchbackSide(k,bx,656,{
          scale:1.12,spin:-creep*10,rumble:.7,reverse:true,
          driver:k=>k.actor('m',14,90,.66,{emotion:'nervous',shadow:false,feet:false})
        });
      }
    }
  ]);
  bug(k,{attempt:'ATT 2 / 2'});
  broadcastLook(k);
}

// 57.5 - 62.5: Curbside Coach Kyle — Eyes Closed, Two Thumbs Up
function shotKyleThumbsUp(k){
  const u=k.p(57.5,62.5,'linear');
  k.cam({x:640,y:355,zoom:1.04+u*.08},()=>{
    A.stadiumCurb(k);
    k.actor('k',640,1010,2.2,{emotion:'warm',motion:'celebrate',from:57.6,shadow:false,feet:false});
    // Two huge bright-gold cartoon thumbs-up emblems flanking Kyle
    const bob=Math.sin(k.t*10)*8;
    for(const d of [-1,1]){
      k.layer({x:640+d*255,y:405+bob*d,scale:1.15,sx:d},()=>{
        k.rr(-36,-10,72,56,16,GOLD,{stroke:INK,width:4});
        k.rr(-14,-66,30,62,14,GOLD,{stroke:INK,width:4});
        k.rr(-52,-6,26,50,6,NAVY,{stroke:INK,width:3});
      });
    }
  });
  k.layer({x:34,y:68},()=>{
    k.rr(0,0,248,44,6,NAVY,{stroke:LIME,width:3});
    k.text('EYES SHUT: 100%',124,31,{size:24,font:'Liberation Sans Narrow',weight:700,fill:LIME});
  });
  bug(k,{attempt:'ATT 2 / 2'});
  broadcastLook(k);
}

// 62.5 - 68.0: Handbrake Slam & Engine Cut (Side View — Visibly Far from Curb)
function shotHandbrakeStop(k){
  const stop=k.p(62.5,64.0,'out');
  const cx=mix(760,705,stop);
  const done=k.t>=64.0;
  A.stadiumCurb(k);
  rivalCarsSide(k);
  A.trafficCone(k,416,650,{scale:.88});
  k.actor('k',560,492,.76,{emotion:'triumphant',motion:'celebrate',from:64.0});
  k.actor('j',850,492,.76,{emotion:'deadpan',motion:'deadpan',gaze:'left'});
  // Matthew's car parked conspicuously far out in the road (y=666 vs rival y=638)
  A.hatchbackSide(k,cx,666,{
    scale:.98,spin:-stop*6,rumble:done?0:.5,reverse:!done,
    driver:k=>k.actor('m',14,90,.66,{emotion:'triumphant',shadow:false,feet:false})
  });
  // Handbrake pull inset circle (63.4 - 65.4)
  if(k.t>=63.2&&k.t<65.8){
    const s=ease.back(k.p(63.2,63.6,'linear'))*(1-k.p(65.4,65.8,'in'));
    const pull=k.p(63.7,64.1,'back');
    k.layer({x:210,y:250,scale:s},()=>{
      k.circle(0,0,118,NAVY,{stroke:GOLD,width:6});
      k.rr(-64,34,128,36,8,'#262c36',{stroke:INK,width:3});
      k.layer({x:-30,y:42,rot:mix(10,-48,pull)},()=>{
        k.rr(0,-12,114,24,10,'#cfd5de',{stroke:INK,width:4});
        k.rr(86,-14,32,28,8,CRIMSON,{stroke:INK,width:3});
      });
      k.text('BRAKE',0,-58,{size:26,font:'Liberation Sans Narrow',weight:700,fill:LIME,small:true,quiet:true});
    });
  }
  bug(k,{attempt:'FINAL'});
  broadcastLook(k);
}

// 68.0 - 74.5: Showstopper Part 1 — Freeze Frame Overhead Laser-Caliper Measurement
function shotPhotoFinish(k){
  const u=k.p(68.0,74.5,'linear');
  const bar=k.tween(68.0,68.8,1.78,2.39,'inOut');
  // Freeze-frame overhead tactical view via k.atTime(67.9, ...)
  k.atTime(67.9,()=>{
    overheadStreet(k);
    A.trafficCone(k,406,512,{scale:.62});
    // Hatchback parked a comical 1.42 metres out in the middle of the lane!
    A.hatchbackTop(k,732,374,{scale:.92,rot:-92,wheelAngle:0});
    // Chief Judge standing on curb aiming laser caliper
    k.circle(285,374,24,GOLD,{stroke:INK,width:3});
    k.text('J',285,383,{size:26,font:'Liberation Sans Narrow',weight:700,fill:NAVY,small:true,quiet:true});
  });
  // Animated laser-caliper extending from curb (x=344) to passenger wheels (x=676)
  const measU=k.p(68.5,71.2,'inOut');
  const metres=(1.42*measU).toFixed(2);
  A.laserCaliper(k,344,676,374,measU,`${metres} METRES`);
  // Photo-finish header inside 2.39 safe zone
  k.layer({x:640,y:134,alpha:k.p(68.3,68.8)},()=>{
    k.rr(-230,-26,460,52,8,NAVY,{stroke:GOLD,width:3.5});
    k.text('OFFICIAL PHOTO-FINISH LASER',0,10,{size:28,font:'Liberation Sans Narrow',weight:700,fill:GOLD,tracking:2});
  });
  k.godrays(344,374,{color:'#fff3c4',alpha:.18,count:7,spread:1.1,dir:0});
  k.bloom(.3);
  k.letterbox(bar);
}

// 74.5 - 80.0: Showstopper Part 2 — Chief Judge Raises "10.0" Scorecard
function shotScorecardReveal(k){
  const raise=ease.back(k.p(74.8,75.5,'linear'));
  k.cam({x:640,y:355,zoom:1.0+k.p(74.5,80.0,'linear')*.08},()=>{
    A.stadiumCurb(k);
    k.actor('j',510,960,2.05,{emotion:'deadpan',motion:'present',from:74.8,shadow:false,feet:false});
    // Gleaming 10.0 Olympic scorecard raised high
    A.scorecard(k,845,mix(760,310,raise),'10.0',{scale:1.18,rot:mix(18,-4,raise)});
  });
  if(k.t>75.4){
    asset('shot.confetti-rain').run(k,{start:75.4,count:44,colors:[GOLD,LIME,CRIMSON,WHITE]});
  }
  k.godrays(845,220,{color:'#fff3c4',alpha:.2,count:8,spread:1.5});
  k.bloom(.3);
  k.letterbox(2.39);
}

// 80.0 - 86.5: Curbside Gold Medal Podium + Fluttering Parking Ticket
function shotPodium(k){
  A.stadiumCurb(k);
  rivalCarsSide(k);
  // Hatchback still parked 1.42 metres out in the street!
  A.hatchbackSide(k,870,688,{scale:.84});
  // Curbside podium with Matthew & Kyle
  A.podium(k,385,542,{scale:.95});
  k.actor('m',385,406,.86,{emotion:'triumphant',motion:'celebrate',from:80.2});
  A.goldMedal(k,385,216,{scale:.85});
  k.actor('k',232,456,.82,{emotion:'excited',motion:'big-wave',from:80.4});
  // Parking ticket fluttering gracefully onto Matthew's windshield (81.8 - 84.5)
  const ft=k.p(81.8,84.4,'inOut');
  const tx=mix(990,896,ft)+Math.sin(ft*Math.PI*3)*28*(1-ft);
  const ty=mix(-60,554,ft);
  const trot=Math.sin(ft*Math.PI*3)*24*(1-ft)+12*ft;
  A.parkingTicket(k,tx,ty,{scale:.68,rot:trot});
  asset('shot.confetti-rain').run(k,{start:80.0,count:36,colors:[GOLD,LIME,WHITE]});
  bug(k,{attempt:'GOLD MEDAL',badge:'FINAL',badgeColor:GOLD});
  broadcastLook(k);
}

// 86.5 - 94.5: Broadcast Rolling Credits
function shotCredits(k){
  k.rect(-80,-80,1440,880,k.lin(0,0,0,720,'#081326',NAVY));
  // subtle gold broadcast sidebars
  k.rect(0,0,22,720,GOLD);
  k.rect(1258,0,22,720,GOLD);
  k.credits([
    "PARALLEL PARK '99",
    '',
    'WORLD PARALLEL PARKING CHAMPIONSHIPS',
    'MAPLE STREET  —  SPACE #4B',
    '',
    'MATTHEW  ........................  HIMSELF',
    'COACH KYLE  ....................  SPATIAL ADVISOR',
    'CHIEF JUDGE  ...................  LAB-BOT 01',
    '',
    'OFFICIAL CURB MEASURER  ........  LASER CALIPER',
    'CONE RECOVERY UNIT  ............  STILL LOOKING',
    'TELESTRATOR CHALK ARTISAN  .....  OPTIMISTIC',
    'MUNICIPAL PARKING ENFORCEMENT  .  $85 FINE',
    '',
    'A RIZZTV ORIGINAL BROADCAST'
  ],86.5,94.5,{size:28});
  // tiny crooked #99 car parked at bottom-right corner
  A.hatchbackSide(k,1080,676,{scale:.42,rot:4});
  broadcastLook(k,{scan:.06,vig:.2});
}

// 94.5 - 98.0: Post-Credits Stinger (Fire Lane)
function shotStinger(k){
  A.stadiumCurb(k,{dusk:1,fireLane:true});
  A.fireHydrant(k,895,500,{scale:1.08});
  A.hatchbackSide(k,730,654,{scale:.92});
  A.parkingTicket(k,768,524,{scale:.55,rot:14});
  k.actor('m',340,540,.96,{emotion:'triumphant',motion:'arms-folded',gaze:'camera'});
  A.goldMedal(k,340,322,{scale:.9});
  k.actor('k',475,540,.96,{emotion:'nervous',motion:'shy',gaze:'left'});
  broadcastLook(k);
  k.fade(97.5,98.0,{out:true});
}

const shots=[
  [0,shotColdOpen],
  [4.5,shotCockpitMatt],
  [7.4,shotCoachKyle],
  [10.0,shotTitle],
  [17.0,shotOverheadAttempt1],
  [22.5,shotSplitCurb],
  [28.5,shotConeTap],
  [32.5,shotJudgeReview],
  [36.0,shotInstantReplay],
  [44.0,shotTelestratorBreakdown],
  [48.2,shotMattReset],
  [52.0,shotFinalReverseVertigo],
  [57.5,shotKyleThumbsUp],
  [62.5,shotHandbrakeStop],
  [68.0,shotPhotoFinish],
  [74.5,shotScorecardReveal],
  [80.0,shotPodium],
  [86.5,shotCredits],
  [94.5,shotStinger]
];

export default defineFilm({
  id:'parallel-park-99',
  title:"PARALLEL PARK '99",
  tagline:'Four centimetres of clearance. Zero spatial awareness.',
  seconds:98,
  cast:{
    m:{...N.cast.m,name:'Matthew'},
    k:{...N.cast.k,name:'Coach Kyle'},
    j:{...asset('character.lab-bot'),name:'Chief Judge'}
  },
  lines,
  draw(k){
    k.captionStyle={fill:WHITE,accent:GOLD,bg:'#0d1e38dc',y:660};
    let shot=shots[0][1];
    for(const [at,fn] of shots)if(k.t>=at)shot=fn;
    k.bg(NAVY);
    shot(k);
    // Broadcast wipes on major act transitions
    k.wipe(10.0,{type:'bars',colors:[NAVY,GOLD,LIME]});
    k.wipe(17.0,{type:'bars',colors:[GOLD,NAVY,LIME]});
    k.wipe(36.0,{type:'bars',colors:[CRIMSON,GOLD,NAVY]});
    k.wipe(52.0,{type:'slide',color:NAVY});
    k.fade(0,.35);
  },
  sound(s){
    // Continuous stadium & street ambience beds (preventing dead-air silence)
    s.bed('amb_arena_crowd',0,86.5,.26);
    s.bed('amb_outdoor_street',86.5,98,.32);

    // 1. Cold Open (0 - 9.8s): 90s Olympic pre-heat tension
    s.music({
      bpm:104,chords:'Cm Ab Bb G',
      drums:{kick:'x.......x...x...',tom:'....x.......x.x.',hat:'x.x.x.x.x.x.x.x.'},
      parts:[
        {voice:'bass',mode:'root',octave:2,pattern:'x...x...x...x...',gain:.55},
        {voice:'organ',mode:'chord',octave:3,pattern:'x...............',length:12,gain:.26}
      ],
      melody:[{voice:'brass',notes:'G4:4 C5:4 D5:6 Eb5:2 D5:8 -:8',loop:true,gain:.38}]
    },{from:0,to:9.8,gain:.42,fadeOut:.3});

    // 2. Designed Title Fanfare (10.0 - 17.0s): Heroic 90s network sports theme
    s.music({
      bpm:128,chords:'C F G C',
      drums:{kick:'X...x...X...x.x.',snare:'....X.......X...',hat:'x.x.x.x.x.x.x.xx',crash:'X...............'},
      parts:[
        {voice:'bass',mode:'root',octave:2,pattern:'x.x.x.x.x.x.x.x.',gain:.6},
        {voice:'organ',mode:'chord',octave:4,pattern:'x...x...x.x.....',length:3,gain:.32},
        {voice:'brass',mode:'fifth',octave:3,pattern:'x..x..x...x.x...',length:2,gain:.42}
      ],
      melody:[{voice:'brass',notes:'C5:4 E5:2 G5:2 C6:6 G5:2 A5:4 G5:4 E5:4 D5:4 C5:8 G5:4 C6:4',loop:false,gain:.55}]
    },{from:10.0,to:17.0,gain:.54,fadeOut:.25});
    s.q('commercial_whoosh_in',9.85,{gain:.55});
    s.q('whoosh_fast',16.85,{gain:.5});

    // 3. Attempt 1 Broadcast Groove (17.0 - 35.6s)
    s.music({
      bpm:118,chords:'F C Dm Bb',
      drums:{kick:'x...x...x.x.....',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.',cow:'..x...x...x...x.'},
      parts:[
        {voice:'bass',mode:'root',octave:2,pattern:'x..x..x.x..x..x.',gain:.58},
        {voice:'organ',mode:'chord',octave:4,pattern:'x.x...x...x.x...',length:2,gain:.26},
        {voice:'brass',mode:'chord',octave:4,pattern:'x.......x..x....',length:2,gain:.3}
      ],
      melody:[{voice:'brass',notes:'F5:4 G5:2 A5:2 C6:4 A5:4 G5:4 F5:4 D5:8 -:4 F5:4 G5:4 A5:4 G5:16',loop:true,gain:.36}]
    },{from:17.0,to:30.1,gain:.44,fadeOut:.15});
    s.q('gameshow_timer',20.6,{gain:.35});
    s.q('impact_thud',30.2,{gain:.72,rate:.85});
    s.q('crowd_gasp',30.35,{gain:.6});
    s.q('gameshow_buzzer',32.6,{gain:.42,rate:.9});

    // 4. Instant Replay & Telestrator (36.0 - 51.8s)
    s.q('commercial_whoosh_in',35.85,{gain:.55});
    s.music({
      bpm:96,chords:'Am F G Em',
      drums:{kick:'x.....x.x.......',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.'},
      parts:[
        {voice:'bass',mode:'root',octave:2,pattern:'x..x..x...x.x...',gain:.55},
        {voice:'organ',mode:'arp',octave:4,pattern:'x.x.x.x.x.x.x.x.',gain:.26}
      ],
      melody:[{voice:'bell',notes:'A5:4 E5:4 C5:4 E5:4 F5:8 G5:8',loop:true,gain:.28}]
    },{from:36.0,to:51.8,gain:.4,fadeOut:.25});
    s.q('impact_thud',39.8,{gain:.55,rate:.6});
    s.q('commercial_pop',45.0,{gain:.45});
    s.q('station_news_stinger',48.3,{gain:.38});

    // 5. Attempt 2 — Final Reverse Tension & Drumroll (52.0 - 65.8s)
    s.music({
      bpm:132,chords:'Dm Dm Bb A',
      drums:{kick:'x...x...x...x...',snare:'x-x-x-x-x-x-x-xX',tom:'..x...x...x...x.'},
      parts:[
        {voice:'sub',mode:'root',octave:2,pattern:'x.......x.......',length:8,gain:.55},
        {voice:'brass',mode:'fifth',octave:3,pattern:'x...x...x.x.x.x.',length:2,gain:.34}
      ]
    },{from:52.0,to:64.0,gain:.46,fadeOut:.2});
    s.q('whoosh_fast',51.9,{gain:.48});
    s.q('clipboard_clack',63.9,{gain:.7,rate:.85});
    s.q('gameshow_timer',66.0,{gain:.38});

    // 6. Showstopper — Photo Finish & 10.0 Scorecard Reveal (68.0 - 80.0s)
    s.q('camera_click',68.0,{gain:.75});
    s.q('commercial_sparkle',68.5,{gain:.45});
    s.q('gameshow_reveal',74.3,{gain:.62});
    s.q('gameshow_jackpot',75.1,{gain:.58});
    s.q('crowd_applause_large',75.3,{gain:.62});
    s.q('crowd_cheer',76.2,{gain:.55});
    s.music({
      bpm:124,chords:'C G Am F',
      drums:{kick:'X...x...X...x...',snare:'....X.......X...',hat:'x.x.x.x.x.x.x.xx',crash:'X...............'},
      parts:[
        {voice:'bass',mode:'root',octave:2,pattern:'x...x...x...x...',gain:.55},
        {voice:'organ',mode:'chord',octave:4,pattern:'x.......x.......',length:8,gain:.32},
        {voice:'strings',mode:'chord',octave:4,pattern:'x...............',length:16,gain:.3}
      ],
      melody:[{voice:'brass',notes:'G5:4 C6:4 B5:2 C6:2 D6:4 E6:8 C6:4 G5:4 A5:4 B5:4 C6:8 -:8',loop:true,gain:.5}]
    },{from:75.0,to:94.2,gain:.48,fadeIn:.2,fadeOut:.6});

    // 7. Podium Parking Ticket + Post-Credits Stinger
    s.q('paper_rustle',83.8,{gain:.55});
    s.q('gameshow_wrong',96.6,{gain:.48,rate:.9});
  }
});
