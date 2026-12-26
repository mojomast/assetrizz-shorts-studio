// OPEN WIDE & EXPLAIN YOUR TAXES: medical-chair comedy where Dr. Nadine Crump
// interprets Milo's muffled dental-chair vowels as a brilliant TED Talk.
import {defineFilm,ease,mix,clamp} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import {
  dentalSuiteRoom,surgicalLampBeam,dentalChairRig,mouthToolsOverlay,
  whiteboardDiagram,dentalChartScore,rinseCupStation
} from './dentist-small-talk-art.mjs';

const TEAL='#0e6b6b',TEAL_DARK='#072d31',GOLD='#ffd23f',GOLD_HI='#fff1a6',CRIMSON='#e63946';
const CAP={fill:'#f7fffe',accent:GOLD,bg:'#072b30e0',size:30,y:652};

function clinicStamp(k,label,alpha=1){
  if(alpha<=.02)return;
  k.layer({x:1244,y:34,alpha},()=>{
    const w=k.measure(label,{size:16,font:'DejaVu Sans Mono',weight:700})+28;
    k.rr(-w,-18,w,32,6,'#072d31cc',{stroke:'#5eead4',width:1.8});
    k.text(label,-14,4,{size:16,font:'DejaVu Sans Mono',weight:700,fill:GOLD_HI,align:'right',small:true,quiet:true});
  });
}

// 0.0 - 10.0s: Cold Open — Peaceful clinic waiting room before Dr. Nadine Crump strikes.
function shotColdOpen(k){
  const u=k.p(0,10.0,'inOut');
  const nadineIn=k.p(4.2,5.6,'expoOut');
  k.stage3d({x:mix(625,650,u),y:355,z:mix(-50,70,u),lens:980,focus:1000,aperture:8},[
    {z:1650,draw:()=>{
      k.bg('#112e32');
      k.layer({x:640,y:350,scale:1.95},()=>k.layer({x:-640,y:-360},()=>place(k,'set.interview-waiting-room',640,720)));
    }},
    {z:1160,draw:()=>{
      place(k,'prop.reception-desk',265,565,{scale:.78});
      place(k,'prop.jungle-plant',1085,545,{scale:.72});
      place(k,'prop.wall-clock',640,165,{scale:.42});
    }},
    {z:1000,draw:()=>{
      k.actor('milo',430,545,.96,{motion:'sit-watch',from:0,emotion:'shy',gaze:'right'});
      const nx=mix(1180,855,nadineIn);
      k.actor('nadine',nx,545,1.0,{
        motion:k.t<5.6?'walk':'big-wave',
        from:k.t<5.6?4.2:5.6,
        emotion:'excited',gaze:'left',flip:true
      });
      place(k,'prop.clipboard',nx-78,430,{scale:.42,rot:-10});
    }}
  ]);
  k.vignette(.3);
  clinicStamp(k,'BRIGHTBITE DENTAL · WAITING ROOM');
}

// 10.0 - 17.5s: Designed Title Sequence — Clinical Mint + TED Talk Crimson.
function shotTitle(k){
  const u=k.p(10.0,17.5,'linear');
  k.bg(k.lin(0,0,1280,720,'#06262a','#0f5f63'));
  k.grid({gap:52,color:'#ffffff14',dx:u*34,dy:u*18});
  k.rr(44,44,1192,632,12,'none',{stroke:'#5eead466',width:2.5});

  // Animated giant dental mirror emblem on left
  const mirIn=k.p(10.2,11.3,'back');
  k.layer({x:210,y:325,scale:mirIn*1.1,rot:-22+Math.sin(k.t*2.4)*4},()=>{
    k.line([[0,0],[115,115]],'#8fa3b0',14);
    k.line([[0,0],[115,115]],'#ffffff',6);
    k.circle(0,0,66,'#dff8ff',{stroke:'#9cb2bf',width:10});
    k.line([[-30,-20],[22,28]],'#ffffff',7,{alpha:.85});
  });

  // Trace accent bars
  const tr=k.p(10.5,12.2,'out');
  k.trace([[345,168],[1150,168]],tr,GOLD,4,{dash:[12,6]});
  k.trace([[345,482],[1150,482]],tr,CRIMSON,4);

  k.kinetic('OPEN WIDE & EXPLAIN YOUR TAXES',750,248,{
    start:10.35,stagger:.09,by:'word',style:'slam',size:72,font:'Anton',weight:400,
    fill:'#ffffff',stroke:TEAL_DARK,width:8,maxWidth:820,leading:1.06,end:17.45
  });
  const subA=k.p(11.3,12.0)*(1-k.p(17.0,17.45));
  k.text('Zero consonants. Ten thousand insights.',750,456,{size:30,font:'Lora',italic:true,weight:600,fill:GOLD_HI,alpha:subA});
  k.text('A RIZZTV MEDICAL-CHAIR SYMPOSIUM',750,142,{size:20,font:'Montserrat',weight:800,fill:'#9ef5ea',tracking:3,alpha:subA});
  asset('shot.lint-motes').run(k,{start:10.0,count:18,color:'#aef5ec',drift:14});
  k.vignette(.3);
}

// 17.5 - 30.0s: Reclining Chair Two & Loading the Mouth (suction hose + 3 dental mirrors).
function shotLoadMouth(k){
  const rec=k.p(17.8,20.2,'inOut');
  const tools=k.p(19.6,21.6,'back');
  const zoom=mix(1.0,1.12,k.p(17.5,30.0,'inOut'));
  k.stage3d({x:mix(640,610,k.p(17.5,30.0)),y:345,z:mix(-40,95,k.p(17.5,30.0)),lens:980,focus:1000,aperture:12},[
    {z:1680,draw:()=>dentalSuiteRoom(k,{scale:1.75,y:345})},
    {z:1040,draw:()=>{
      dentalChairRig(k,570,505,{recline:rec,scale:.95,bibOn:true});
      k.actor('milo',505,492,.88,{
        motion:k.t>22.8?'surprised':'nervous',
        from:k.t>22.8?22.8:17.5,
        emotion:'nervous',gaze:'right',rot:mix(0,-20,rec),feet:false,shadow:false
      });
      mouthToolsOverlay(k,468,236+rec*18,{scale:.9,active:tools,slurp:true});
      k.actor('nadine',855,542,.98,{
        motion:k.t>26.2?'present':'point-left',
        from:k.t>26.2?26.2:18.0,
        emotion:'excited',gaze:'left',flip:true
      });
      place(k,'prop.clipboard',930,432,{scale:.38,rot:8});
    }},
    {z:880,draw:()=>{
      surgicalLampBeam(k,540,92,{aimX:525,aimY:290,intensity:.32,sway:8});
      asset('shot.lint-motes').run(k,{start:17.5,count:14,color:'#fff7c8',drift:10});
    }}
  ]);
  k.nameCard('DR. NADINE CRUMP','Senior Hygienist & Policy Moderator',18.2,22.4,{x:70,y:505,color:GOLD});
  k.vignette(.28);
  clinicStamp(k,'CHAIR TWO · CLEANING IN PROGRESS');
}

// 30.0 - 46.0s: Act 1 — Municipal Bond Restructuring + Thought Bubble + Yield Curve Whiteboard.
function shotMunicipalBonds(k){
  const wbProg=k.p(39.8,44.8,'out');
  k.cam({x:640,y:348,zoom:mix(1.0,1.06,k.p(30.0,46.0,'inOut'))},()=>{
    dentalSuiteRoom(k,{scale:1.35,showDrip:false});
    dentalChairRig(k,420,505,{recline:1,scale:.92,bibOn:true});
    k.actor('milo',358,492,.86,{
      motion:k.t>36.0?'flail':'concerned',
      from:k.t>36.0?36.0:30.0,
      emotion:'nervous',gaze:'right',rot:-20,feet:false,shadow:false
    });
    mouthToolsOverlay(k,322,256,{scale:.88,active:1,slurp:true});
    k.actor('nadine',705,538,.96,{
      motion:k.t>40.0?'celebrate':'nod',
      from:k.t>40.0?40.0:30.4,
      emotion:'excited',gaze:'left',flip:true
    });
    whiteboardDiagram(k,1025,382,.82,{mode:'bonds',progress:wbProg});
    // Floating financial props above whiteboard during Nadine's insight
    if(k.t>40.0){
      const pop=k.p(40.0,41.0,'back');
      place(k,'prop.gold-coin',905,138+Math.sin(k.t*4)*6,{scale:.42*pop});
      place(k,'prop.banknote',1128,144+Math.cos(k.t*3.5)*6,{scale:.38*pop,rot:12});
    }
    surgicalLampBeam(k,390,84,{aimX:380,aimY:290,intensity:.28,sway:5});
  });

  // Thought bubble revealing what Milo is ACTUALLY thinking while gargling!
  if(k.on(34.8,40.4)){
    asset('shot.thought-bubble').run(k,{
      start:34.8,end:40.4,x:355,y:146,from:[358,248],
      text:'MY JAW HURTS!'
    });
  }
  // Comic shout balloon when Milo gargles
  if(k.on(36.2,39.6)){
    asset('shot.comic-balloon').run(k,{
      start:36.2,end:39.6,x:555,y:160,tail:[405,244],
      text:'UUURGH-BWAH!',shout:true,size:26,maxWidth:240
    });
  }
  k.vignette(.26);
  clinicStamp(k,'TOPIC 1 · MUNICIPAL BONDS');
}

// 46.0 - 59.0s: Act 1 Insert — CHOMP-7 wheels in the whiteboard & certainty meter pegs at 98%.
function shotChompWhiteboard(k){
  const meterProg=k.p(46.8,51.5,'out');
  k.cam({x:640,y:345,zoom:mix(1.0,1.07,k.p(46.0,59.0,'inOut'))},()=>{
    dentalSuiteRoom(k,{scale:1.35,showClock:false,showDrip:false});
    // Left side: Milo still in chair; center: CHOMP-7; right: whiteboard + certainty meter
    dentalChairRig(k,285,508,{recline:1,scale:.82,bibOn:true});
    k.actor('milo',230,494,.78,{
      motion:k.t>52.0?'concerned':'nervous',
      from:k.t>52.0?52.0:46.0,
      emotion:'nervous',gaze:'right',rot:-20,feet:false,shadow:false
    });
    mouthToolsOverlay(k,198,278,{scale:.78,active:1,slurp:true});
    k.actor('bot',560,540,.95,{
      motion:k.t>55.2?'celebrate':'present',
      from:k.t>55.2?55.2:46.4,
      emotion:'warm',gaze:'right'
    });
    k.actor('nadine',1135,540,.92,{
      motion:'think',from:54.8,emotion:'excited',gaze:'left',flip:true
    });
    whiteboardDiagram(k,860,368,.9,{mode:'bonds',progress:1});
    place(k,'prop.certainty-meter',645,152,{scale:.55,rot:mix(-8,4,meterProg)});
    k.rr(560,185,172,34,8,'#072d31dd',{stroke:GOLD,width:2});
    k.text(`INSIGHT ${Math.round(mix(64,98,meterProg))}%`,646,208,{size:17,weight:800,fill:GOLD_HI,small:true,quiet:true});
  });
  k.nameCard('CHOMP-7','Automated Dental Stenographer',46.8,50.8,{x:70,y:505,color:'#5eead4'});
  k.vignette(.26);
  clinicStamp(k,'TRANSCRIBING VOWELS → POLICY');
}

// 59.0 - 78.0s: Act 2 — Split Screen: Reality (Dental Chair) vs. Nadine's TED Talk Fantasy!
// Note: Milo appears ONLY in the left panel; Nadine & CHOMP-7 appear ONLY in the right panel (never duplicated!).
function shotSplitTedTalk(k){
  const u=k.p(59.0,78.0,'linear');
  const fwProg=k.p(68.8,74.5,'out');
  const leftReality=()=>{
    dentalSuiteRoom(k,{scale:1.5,showClock:false,showDrip:false});
    dentalChairRig(k,335,505,{recline:1,scale:.95,bibOn:true});
    k.actor('milo',272,492,.9,{
      motion:k.t>65.0?'flail':'surprised',
      from:k.t>65.0?65.0:59.0,
      emotion:'nervous',gaze:'right',rot:-20,feet:false,shadow:false
    });
    mouthToolsOverlay(k,236,248,{scale:.9,active:1,slurp:true});
    surgicalLampBeam(k,300,82,{aimX:290,aimY:280,intensity:.34,sway:6});
    k.rr(44,68,210,38,8,'#072d31dd',{stroke:'#5eead4',width:2});
    k.text('REALITY',149,95,{size:22,font:'Montserrat',weight:900,fill:'#9ef5ea'});
  };

  const rightFantasy=()=>{
    k.bg('#1a0c16');
    k.layer({x:960,y:340,scale:1.35},()=>k.layer({x:-640,y:-360},()=>place(k,'set.launch-auditorium',640,720)));
    // Crimson TED-style stage spotlight & golden mic on podium
    k.ellipse(960,492,160,28,CRIMSON,{alpha:.85});
    place(k,'prop.gold-mic',870,475,{scale:.72});
    whiteboardDiagram(k,1055,342,.72,{mode:'freewill',progress:fwProg});
    k.actor('nadine',780,535,.92,{
      motion:k.t>69.0?'celebrate':'nod',
      from:k.t>69.0?69.0:59.4,
      emotion:'excited',gaze:'right'
    });
    k.actor('bot',1175,540,.86,{
      motion:'typing',from:73.5,emotion:'warm',gaze:'left',flip:true
    });
    k.godrays(940,40,{alpha:.24,spread:1.0,color:'#ffd996'});
    k.rr(860,68,360,38,8,'#4a0e18dd',{stroke:GOLD,width:2});
    k.text("NADINE'S IMAGINATION",1040,95,{size:22,font:'Montserrat',weight:900,fill:GOLD_HI});
  };

  k.split([
    {pts:[[0,0],[660,0],[615,720],[0,720]],draw:leftReality},
    {pts:[[660,0],[1280,0],[1280,720],[615,720]],draw:rightFantasy}
  ],{gap:8,color:GOLD});

  if(k.on(65.2,68.8)){
    asset('shot.comic-balloon').run(k,{
      start:65.2,end:68.8,x:450,y:175,tail:[325,240],
      text:'GAAAH-WHUUF!',shout:true,size:24,maxWidth:220
    });
  }
  if(k.on(69.2,74.2)){
    asset('shot.speed-lines').run(k,{start:69.2,end:74.2,x:960,y:300,mode:'radial',color:'#ffd23f44',count:22});
  }
  k.vignette(.25);
}

// 78.0 - 94.4s: Act 2 — Neighboring periodontist Dr. Halvorsen wanders in from the corridor!
function shotHalvorsenArrives(k){
  const walkIn=k.p(78.2,80.4,'expoOut');
  const halX=mix(1240,940,walkIn);
  k.stage3d({x:640,y:348,z:mix(-30,65,k.p(78.0,94.4,'inOut')),lens:980,focus:1000,aperture:10},[
    {z:1720,draw:()=>{
      k.bg('#0c282b');
      k.layer({x:640,y:355,scale:1.8},()=>k.layer({x:-640,y:-360},()=>place(k,'set.corridor-glass-door',640,720)));
      k.rect(0,510,1280,210,'#103438');
    }},
    {z:1040,draw:()=>{
      dentalChairRig(k,370,508,{recline:1,scale:.9,bibOn:true});
      k.actor('milo',310,494,.85,{
        motion:k.t>87.6?'surprised':'nervous',
        from:k.t>87.6?87.6:78.0,
        emotion:'nervous',gaze:'right',rot:-20,feet:false,shadow:false
      });
      mouthToolsOverlay(k,276,260,{scale:.86,active:1,slurp:true});
      k.actor('nadine',645,540,.96,{
        motion:k.t>83.4?'point':'present',
        from:k.t>83.4?83.4:78.5,
        emotion:'excited',gaze:'right'
      });
      k.actor('hal',halX,540,1.0,{
        motion:k.t<80.4?'walk':k.t>91.0?'think':'surprised',
        from:k.t<80.4?78.2:k.t>91.0?91.0:80.5,
        emotion:k.t>91.0?'confident':'warm',gaze:'left',flip:true
      });
      place(k,'prop.steaming-mug',halX-74,424,{scale:.42});
      place(k,'prop.clipboard',halX+62,438,{scale:.38,rot:14});
    }}
  ]);
  k.nameCard('DR. HALVORSEN','Neighboring Periodontist',79.2,83.2,{x:820,y:505,color:'#7fe7ff'});
  k.vignette(.28);
  clinicStamp(k,'TOPIC 2 · KANT & ARCTIC TRADE');
}

// 94.4 - 114.0s: Showstopper — Vertigo Dolly-Zoom Geopolitical Epiphany in 2.39 Widescreen!
function shotVertigoShowstopper(k){
  const u=k.p(94.4,114.0,'inOut');
  const vert=k.vertigo(k.p(99.8,105.0,'inOut'),{subject:1000,from:1020,to:540});
  const geoProg=k.p(103.5,110.5,'out');
  k.stage3d({...vert,x:640,y:348,aperture:16,shake:k.on(100.0,104.2)?3.5:0},[
    {z:1880,draw:()=>{
      k.bg('#08192e');
      k.layer({x:640,y:350,scale:3.2},()=>k.layer({x:-640,y:-360},()=>place(k,'set.meeting-room',640,720)));
      // Giant spinning planet Earth behind the dental chair!
      place(k,'prop.planet-earth',640,260,{scale:1.15,rot:k.t*14});
    }},
    {z:1140,draw:()=>{
      whiteboardDiagram(k,1045,358,.84,{mode:'geopolitics',progress:geoProg});
    }},
    {z:1000,draw:()=>{
      dentalChairRig(k,490,502,{recline:1,scale:.92,bibOn:true});
      k.actor('milo',428,488,.88,{
        motion:k.t>100.0?'flail':'surprised',
        from:k.t>100.0?100.0:94.4,
        emotion:'nervous',gaze:'right',rot:-20,feet:false,shadow:false
      });
      mouthToolsOverlay(k,392,252,{scale:.9,active:1,slurp:true});
      k.actor('nadine',760,536,.96,{
        motion:k.t>109.8?'celebrate':'present',
        from:k.t>109.8?109.8:94.6,
        emotion:'triumphant',gaze:'left',flip:true
      });
      k.actor('hal',190,536,.94,{
        motion:k.t>104.6?'celebrate':'think',
        from:k.t>104.6?104.6:94.6,
        emotion:'excited',gaze:'right'
      });
    }},
    {z:840,draw:()=>surgicalLampBeam(k,465,86,{aimX:450,aimY:280,intensity:.35,sway:4})}
  ]);

  if(k.on(100.0,104.4)){
    asset('shot.speed-lines').run(k,{start:100.0,end:104.4,x:455,y:245,mode:'radial',color:'#ffffff55',count:28});
  }
  k.grade('tealOrange',.28);
  k.godrays(640,-40,{alpha:.24,spread:1.4,color:'#ffe49e'});
  // Smooth 2.39 widescreen letterbox bars (only top/bottom thin enough to stay clear of subtitles)
  const lb=mix(16/9,2.15,k.inOut(94.4,114.0,.9,.9,'inOut'));
  k.letterbox(lb,'#040c14');
  clinicStamp(k,'KEYNOTE CLIMAX · GLOBAL SUPPLY CHAINS');
}

// 114.0 - 130.0s: Climax — The Glowing Dental-Chart Score (100/100) + Confetti + Ovation!
function shotGlowingScore(k){
  const prog=k.p(114.6,120.2,'out');
  k.bg('#082328');
  k.layer({x:640,y:360,scale:1.25},()=>k.layer({x:-640,y:-360},()=>place(k,'set.glory-rays',640,720)));
  k.rect(0,490,1280,230,k.lin(0,490,0,720,'#0b3238cc','#051b1f'));

  // Glowing golden dental-chart scoreboard center-top, flanked by the ovation cast!
  dentalChartScore(k,640,224,.84,{progress:prog,pulse:k.t});

  // Standing ovation cast flanking the scoreboard (zero overlap, well above subtitle band)
  k.actor('milo',135,542,.82,{motion:'surprised',from:114.2,emotion:'shy',gaze:'camera'});
  k.actor('nadine',285,542,.86,{motion:'celebrate',from:119.4,emotion:'triumphant',gaze:'camera'});
  k.actor('hal',995,542,.86,{motion:'celebrate',from:119.6,emotion:'excited',gaze:'camera',flip:true});
  k.actor('bot',1145,542,.82,{motion:'dance',from:119.8,emotion:'warm',gaze:'camera',flip:true});

  if(k.t>119.4){
    asset('shot.confetti-rain').run(k,{start:119.4,count:65,colors:['#ffd23f','#5eead4','#ff6b6b','#7fd1f5','#ffffff']});
    asset('shot.starburst-sticker').run(k,{
      start:119.6,x:1085,y:175,r:88,rot:10,fill:CRIMSON,ink:'#ffffff',
      rows:[['100 / 100',-12,24],['NO PLAQUE!',20,21]]
    });
  }
  k.grade('golden',.22);
  k.vignette(.25);
}

// 130.0 - 145.0s: The Twist — Tools come out, chair sits upright, Milo finally speaks!
function shotPlainEnglish(k){
  const upright=k.p(130.0,132.4,'inOut');
  const toolsOut=1-k.p(130.2,131.6,'out');
  k.cam({x:640,y:348,zoom:mix(1.0,1.06,k.p(130.0,145.0,'inOut'))},()=>{
    dentalSuiteRoom(k,{scale:1.35});
    dentalChairRig(k,455,508,{recline:1-upright,scale:.92,bibOn:true});
    k.actor('milo',430,502,.9,{
      motion:k.t>135.8?'shrug':'idle',
      from:k.t>135.8?135.8:130.0,
      emotion:'deadpan',gaze:'right',rot:mix(-20,0,upright),feet:false,shadow:false
    });
    mouthToolsOverlay(k,455,244,{scale:.85,active:toolsOut,slurp:false});
    k.actor('nadine',830,540,.98,{
      motion:k.t>140.2?'celebrate':'present',
      from:k.t>140.2?140.2:130.6,
      emotion:'excited',gaze:'left',flip:true
    });
    place(k,'prop.clipboard',905,432,{scale:.42,rot:10});
    surgicalLampBeam(k,460,92,{aimX:440,aimY:300,intensity:.22,sway:3});
  });
  k.vignette(.26);
  clinicStamp(k,'POST-CLEANING DEBRIEF');
}

// 145.0 - 156.0s: Credits Card with explicit FICTION · SYNTHETIC disclosure.
function shotCredits(k){
  k.bg(k.lin(0,0,1280,720,'#062428','#0d4c52'));
  k.grid({gap:56,color:'#ffffff10'});
  k.rr(110,68,1060,564,18,'#041a1edd',{stroke:GOLD,width:3});

  k.text('OPEN WIDE & EXPLAIN YOUR TAXES',640,152,{size:54,font:'Anton',weight:400,fill:'#ffffff',tracking:1});
  k.text('A RizzTV Original Medical-Chair Comedy',640,198,{size:24,font:'Lora',italic:true,weight:400,fill:GOLD_HI});

  const rows=[
    'Dr. Nadine Crump · Senior Hygienist & Policy Moderator',
    'Milo · Reluctant Keynote Speaker (Chair Two)',
    'Dr. Halvorsen · Neighboring Periodontist',
    'CHOMP-7 · Automated Dental Stenographer',
    'Original Procedural Score & Effects · AssetRizz Shorts Studio'
  ];
  rows.forEach((r,i)=>{
    k.text(r,640,268+i*46,{size:23,font:'Inter',weight:600,fill:'#dff5f2'});
  });

  // Prominent editorial disclosure pill
  k.rr(455,522,370,48,24,TEAL,{stroke:GOLD,width:2.5});
  k.text('FICTION · SYNTHETIC',640,554,{size:24,font:'Montserrat',weight:900,fill:GOLD_HI,tracking:2});
  k.vignette(.3);
}

// 156.0 - 165.0s: Post-Credits Rinse-and-Spit Stinger!
function shotRinseStinger(k){
  const nadSlide=k.p(156.2,157.4,'expoOut');
  const swish=k.t>160.8?(k.t-160.8)*2.5:0;
  k.bg('#082328');
  k.layer({x:640,y:355,scale:1.25},()=>k.layer({x:-640,y:-360},()=>place(k,'set.velvet-stage-curtain',640,720)));
  k.rect(0,500,1280,220,'#0b2f33');

  rinseCupStation(k,640,425,1.08,{swish});
  k.actor('milo',430,535,.96,{
    motion:k.t>161.0?'surprised':'nervous',
    from:k.t>161.0?161.0:156.0,
    emotion:'nervous',gaze:'right'
  });
  const nx=mix(1180,860,nadSlide);
  k.actor('nadine',nx,535,.98,{
    motion:k.t>157.4?'point-left':'walk',
    from:k.t>157.4?157.4:156.2,
    emotion:'excited',gaze:'left',flip:true
  });
  place(k,'prop.clipboard',nx+68,428,{scale:.38,rot:10});

  if(k.on(161.2,164.4)){
    asset('shot.comic-balloon').run(k,{
      start:161.2,end:164.4,x:525,y:170,tail:[465,245],
      text:'BLUB-BLUB-MMMF!',shout:true,size:26,maxWidth:260
    });
  }
  k.fade(164.2,165.0,{out:true,color:'#041417'});
  clinicStamp(k,'RINSE & SPIT ENCORE');
}

export default defineFilm({
  id:'dentist-small-talk',
  title:'OPEN WIDE & EXPLAIN YOUR TAXES',
  tagline:'Zero consonants. Ten thousand insights.',
  seconds:165,
  editorial:{mode:'fiction'},
  cast:{
    nadine:{name:'Dr. Nadine Crump',rig:asset('character.nurse').rig,emotion:'excited'},
    milo:{name:'Milo',rig:asset('character.greg').rig,emotion:'shy'},
    bot:{name:'CHOMP-7',rig:asset('character.lab-bot').rig,emotion:'warm'},
    hal:{name:'Dr. Halvorsen',rig:asset('character.silver-scientist').rig,emotion:'warm'}
  },
  ads:[],
  lines:[
    // Shot 1: Waiting room (0.0 - 10.0s)
    {from:0.6,to:4.2,who:'milo',text:'Routine cleaning. Twenty minutes. Zero small talk.'},
    {from:4.6,to:9.2,who:'nadine',text:'Milo! Hop in Chair Two. I have SO many tax questions for you!'},
    // Shot 2: Title sequence (10.0 - 17.5s)
    {from:11.2,to:16.5,who:null,text:'RizzTV presents a medical-chair symposium on fiscal policy.'},
    // Shot 3: Reclining chair & mouth tools (17.5 - 30.0s)
    {from:18.2,to:22.8,who:'nadine',text:'Nice and wide! Suction hose in, mirrors one, two, and three.'},
    {from:23.2,to:26.2,who:'milo',text:'AAAH-GUUH-MMMF!'},
    {from:26.6,to:29.6,who:'nadine',text:'Exactly! Let us start with municipal bonds.'},
    // Shot 4: Municipal bonds (30.0 - 46.0s)
    {from:30.5,to:35.8,who:'nadine',text:'How would you restructure the municipal bond market before Q3?'},
    {from:36.2,to:39.6,who:'milo',text:'UUURGH-BWAH-GLLLP-AAAH!'},
    {from:40.0,to:45.4,who:'nadine',text:'Brilliant! Ladder the maturities and hedge the sewer coupons!'},
    // Shot 5: CHOMP-7 whiteboard (46.0 - 59.0s)
    {from:46.6,to:51.8,who:'bot',text:'Logging patient vowel stream as a twelve-point fiscal charter.'},
    {from:52.2,to:55.2,who:'milo',text:'NNN-HNGH-BLUB!'},
    {from:55.6,to:58.6,who:'nadine',text:'Ooh, a bold critique of capital gains!'},
    // Shot 6: Split-screen Free Will TED Talk (59.0 - 78.0s)
    {from:59.6,to:64.8,who:'nadine',text:'Wait—pivot to philosophy! Is free will merely a polite illusion?'},
    {from:65.2,to:68.8,who:'milo',text:'GAAAH-WHUUF-KRRRK-AAAH!'},
    {from:69.2,to:74.2,who:'nadine',text:'Chills! Determinism is just plaque on the enamel of choice!'},
    {from:74.4,to:77.9,who:'bot',text:'Publishing that quote to our waiting room newsletter.'},
    // Shot 7: Dr. Halvorsen arrives (78.0 - 94.4s)
    {from:78.6,to:83.0,who:'hal',text:'Nadine, did Chair Two just refute Immanuel Kant mid-scaling?'},
    {from:83.4,to:87.6,who:'nadine',text:'With three mirrors in! Ask him about the Arctic trade corridor!'},
    {from:87.9,to:90.9,who:'milo',text:'HMMM-GLLLRG-NNOOO!'},
    {from:91.2,to:94.3,who:'hal',text:'Good heavens. A tri-polar maritime treaty.'},
    // Shot 8: Showstopper Vertigo Geopolitics (94.4 - 114.0s)
    {from:94.6,to:99.6,who:'nadine',text:'Final keynote question! How do we stabilize global supply chains?'},
    {from:100.0,to:104.2,who:'milo',text:'AAAH-GUUH-MMMF-SPFFFT-GLUB!'},
    {from:104.6,to:109.6,who:'hal',text:'Decentralized port buffers AND a sovereign fluoride reserve!'},
    {from:110.0,to:113.6,who:'nadine',text:'Milo, that was the greatest TED Talk I have ever flossed!'},
    // Shot 9: Glowing Dental-Chart Score (114.0 - 130.0s)
    {from:114.6,to:119.2,who:'bot',text:'Tallying molars, macroeconomics, and existential clarity...'},
    {from:119.6,to:124.2,who:'nadine',text:'One hundred out of one hundred! Zero cavities, pure genius!'},
    {from:124.6,to:129.4,who:'hal',text:'The Nobel committee should really install a spit sink.'},
    // Shot 10: Tools out — Milo speaks! (130.0 - 145.0s)
    {from:130.6,to:135.2,who:'nadine',text:'All done! Tools out! Now, in plain English, summarize your thesis!'},
    {from:135.8,to:139.6,who:'milo',text:'I was just trying to say my left foot fell asleep.'},
    {from:140.2,to:144.6,who:'nadine',text:'Aha! Metaphorical liquidity paralysis! Classic Milo!'},
    // Shot 12: Post-credits rinse-and-spit stinger (156.0 - 165.0s)
    {from:156.6,to:160.8,who:'nadine',text:'Quick one while you swish: thoughts on sovereign debt ceilings?'},
    {from:161.2,to:164.4,who:'milo',text:'BLUB-BLUB-MMMF!'}
  ],
  draw(k){
    k.captionStyle=CAP;
    const t=k.t;
    if(t<10.0)shotColdOpen(k);
    else if(t<17.5)shotTitle(k);
    else if(t<30.0)shotLoadMouth(k);
    else if(t<45.8)shotMunicipalBonds(k);
    else if(t<46.2)k.whip(46.0,shotMunicipalBonds,shotChompWhiteboard,{dur:.36,dir:1});
    else if(t<59.0)shotChompWhiteboard(k);
    else if(t<78.0)shotSplitTedTalk(k);
    else if(t<94.4)shotHalvorsenArrives(k);
    else if(t<114.0)shotVertigoShowstopper(k);
    else if(t<130.0)shotGlowingScore(k);
    else if(t<145.0)shotPlainEnglish(k);
    else if(t<156.0)shotCredits(k);
    else shotRinseStinger(k);

    // Clean transitions on key act boundaries
    k.wipe(10.0,{type:'bars',colors:[TEAL,GOLD,'#5eead4',CRIMSON],dur:.45});
    k.wipe(17.5,{type:'slide',color:TEAL_DARK,dur:.4});
    k.wipe(59.0,{type:'flash',color:'#fffdf0',dur:.28});
    k.wipe(114.0,{type:'flash',color:'#fff6c2',dur:.32});
    k.wipe(145.0,{type:'iris',color:'#062428',dur:.55});
    k.wipe(156.0,{type:'slide',color:TEAL_DARK,dur:.4});
  },
  sound(s){
    // Continuous multi-act score using verified lib/assets/ music themes (0.0s -> 165.0s, zero silent tail!)
    s.music(asset('music.muzak-office').tune,{from:0,to:10.2,gain:.42,fadeIn:.2,fadeOut:.3});
    s.music(asset('music.jingle-slick-tech').tune,{from:10.0,to:30.2,gain:.48,fadeIn:.2,fadeOut:.3});
    s.music(asset('music.muzak-office').tune,{from:30.0,to:59.2,gain:.44,fadeIn:.2,fadeOut:.3});
    s.music(asset('music.documentary-wonder').tune,{from:59.0,to:94.6,gain:.48,fadeIn:.25,fadeOut:.3});
    s.music(asset('music.war-room').tune,{from:94.4,to:114.2,gain:.52,fadeIn:.2,fadeOut:.3});
    s.music(asset('music.inspirational-rise').tune,{from:114.0,to:130.5,gain:.54,fadeIn:.2,fadeOut:.4});
    s.music(asset('music.muzak-office').tune,{from:130.0,to:145.2,gain:.34,fadeIn:.3,fadeOut:.3});
    s.music(asset('music.lounge-airline').tune,{from:145.0,to:165.0,gain:.46,fadeIn:.25,fadeOut:.15});

    // Subtle clinic room ambience bed throughout so no second ever drops silent
    s.bed('amb_office',0,165.0,.12,{fadeIn:.2,fadeOut:.1});

    // Verified composite sound cues + targeted procedural SFX on every gag & impact
    asset('sound.door-arrival').cue(s,4.2,{gain:.55,pan:.3});
    s.q('commercial_sparkle',10.4,{gain:.5});
    s.q('chair_scrape',17.9,{gain:.48,rate:.85});
    s.q('light_switch',19.5,{gain:.45});
    s.q('water_slosh',23.4,{gain:.46,rate:1.15});
    s.q('clipboard_clack',26.6,{gain:.42});
    s.q('water_slosh',36.4,{gain:.48,rate:1.1});
    s.q('gameshow_correct',40.1,{gain:.45});
    s.q('whoosh_fast',46.0,{gain:.42});
    asset('sound.notification-pileup').cue(s,46.8,{gain:.42});
    s.q('water_slosh',52.4,{gain:.45,rate:1.2});
    s.q('commercial_pop',55.7,{gain:.4});
    s.q('commercial_sparkle',59.2,{gain:.44});
    s.q('water_slosh',65.4,{gain:.48,rate:1.05});
    s.q('music_comedy_punctuation',69.3,{gain:.46});
    asset('sound.door-arrival').cue(s,78.2,{gain:.52,pan:.35});
    s.q('cup_set_down',80.6,{gain:.4});
    s.q('water_slosh',88.0,{gain:.46,rate:1.15});
    s.q('reverse_swell',94.0,{gain:.44});
    s.q('impact_boom',94.6,{gain:.48});
    s.q('water_slosh',100.3,{gain:.52,rate:.95});
    asset('sound.drum-roll-reveal').cue(s,114.2,{gain:.5});
    asset('sound.jackpot-win').cue(s,119.5,{gain:.55});
    asset('sound.crowd-ovation').cue(s,120.2,{gain:.45});
    asset('sound.stamp-approval').cue(s,124.6,{gain:.45});
    s.q('chair_scrape',130.2,{gain:.46,rate:.95});
    s.q('music_comedy_punctuation',135.9,{gain:.42});
    asset('sound.rimshot-button').cue(s,140.4,{gain:.5});
    s.q('pouring_water',156.4,{gain:.42});
    s.q('water_slosh',161.4,{gain:.52,rate:1.1});
    asset('sound.rimshot-button').cue(s,164.0,{gain:.52});
  }
});
