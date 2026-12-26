// ORBITAL HOA: VIOLATION #402 — Sci-fi bureaucracy sitcom aboard Suburbia Station Alpha.
import {defineFilm,ease,clamp,mix,rnd} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import {
  starfield,suburbiaStation,hoaClipboard,laserTapeMeasure,citationSlip,
  zeroGFlamingo,escapePod,moonLawn,solarArray,asteroidRock,orbitalHud,form12B
} from './hoa-space-station-art.mjs';

const cast={
  p:{...asset('character.director-pryce'),name:'Patricia Vance'},
  m:{...asset('character.matthew-station'),name:'Matthew'},
  k:{...asset('character.kyle-station'),name:'Kyle'},
  c:{...asset('character.commander-reyes'),name:'Commander Reyes'},
  ma:{...asset('character.maude'),name:'MAUDE'},
  g:{...asset('character.mrs-petrakis'),name:'Mrs. Petrakis'}
};

const lines=[
  // Cold Open (0 - 11s)
  {from:.6,to:3.8,who:null,text:'Low Earth Orbit. Suburbia Station Alpha.'},
  {from:4.8,to:8.0,who:'p',text:'Airlock 4B. Two millimeters off-plumb.'},
  {from:8.3,to:10.8,who:'p',text:'That is a warning. Next is a lien.'},

  // Act 1: Violation #402-A — Solar-Panel Paint (17.5 - 47s)
  {from:18.0,to:20.8,who:'m',text:'Behold, Kyle. Tangerine Sunrise.'},
  {from:21.0,to:23.5,who:'k',text:'It adds curb appeal to orbit!'},
  {from:24.0,to:27.6,who:'p',text:'Bylaw 19. Solar wings must be Beige Vacuum Four.'},
  {from:28.0,to:30.8,who:'m',text:'Nobody can see it from Earth, Patricia!'},
  {from:31.4,to:34.8,who:'p',text:'Mrs. Petrakis saw it through binoculars.'},
  {from:35.1,to:38.2,who:'k',text:'Wait. Did she say it looked cheerful?'},
  {from:39.0,to:42.6,who:'p',text:'Cheerful is not on the approved palette.'},
  {from:43.0,to:46.6,who:'ma',text:'Citation 402-A logged. Four hundred credits.'},

  // Act 2: Violation #402-B — Escape Pod on the Moon-Lawn (47 - 79s)
  {from:47.6,to:51.0,who:'p',text:'And why is an escape pod on the moon-lawn?'},
  {from:51.3,to:53.8,who:'k',text:'The regular pad had a crater!'},
  {from:54.4,to:58.2,who:'p',text:'Fourteen centimeters over the cul-de-sac line.'},
  {from:58.6,to:62.2,who:'m',text:"It's an emergency pod! Emergencies don't parallel park!"},
  {from:63.0,to:66.8,who:'p',text:'I have booted the thrusters. Have a compliant day.'},
  {from:67.2,to:70.6,who:'g',text:'Thank you, Patricia. This used to be a nice orbit.'},
  {from:71.5,to:74.8,who:'k',text:'Great. Now we can only evacuate in circles.'},
  {from:75.2,to:78.6,who:'m',text:"At least she hasn't seen the flamingo."},

  // Act 3: Violation #402-C — Rogue Zero-G Flamingo (79 - 108s)
  {from:80.0,to:82.8,who:'p',text:'Freeze. What is that pink avian?'},
  {from:83.2,to:86.6,who:'k',text:"That's Gerald! He's an emotional-support flamingo!"},
  {from:87.4,to:91.2,who:'p',text:'Section 88 bans unbolted plastic waterfowl!'},
  {from:91.6,to:95.4,who:'m',text:'Grab his legs, Kyle! Not the clipboard!'},
  {from:96.5,to:100.4,who:'c',text:'Bridge to Deck Four. Why is a flamingo on radar?'},
  {from:101.0,to:104.8,who:'p',text:'He is violating three bylaws per second, Commander.'},
  {from:105.1,to:107.8,who:'k',text:'Go, Gerald! Beat the high score!'},

  // Act 4: Asteroid Alert & Form 12-B Showstopper (108 - 148s)
  {from:108.6,to:112.4,who:'c',text:'Red alert! Rogue asteroid entering our cul-de-sac!'},
  {from:112.8,to:116.2,who:'m',text:'Should we use the escape pod?! Oh, right. Booted!'},
  {from:117.0,to:120.8,who:'p',text:'An unscheduled rock? Without Form 12-B?'},
  {from:121.2,to:124.7,who:'p',text:'Not in my homeowners association.'},
  {from:125.5,to:129.0,who:'c',text:"Patricia, come back inside! It's forty tons of iron!"},
  {from:129.4,to:132.8,who:'p',text:'And zero tons of prior architectural approval!'},
  {from:133.5,to:137.4,who:'p',text:'Halt! File Form 12-B in triplicate before entry!'},
  {from:137.8,to:141.6,who:'p',text:'Also, your regolith exceeds the height limit!'},
  {from:142.2,to:145.4,who:'k',text:'Wait... did the asteroid just check its mirrors?'},
  {from:145.7,to:147.9,who:'m',text:"It's turning around!"},

  // Resolution & Post-Credits Stinger (148 - 165s)
  {from:148.5,to:151.8,who:'c',text:'You saved the station! We owe you everything!'},
  {from:152.1,to:155.3,who:'p',text:'Two hundred credits. Unapproved red lighting.'},
  {from:161.2,to:164.6,who:null,text:'Gerald achieved escape velocity. His fine remains open.'}
];

const helmet=(k,x,y,s,dy=0,rot=0)=>place(k,'creature.space-helmet',x,y,{scale:s,dy,rot});
const close=(k,id,s,o={},x=640,fy=295)=>k.actor(id,x,fy+345*s,s,{shadow:false,...o});

// 0.0 - 4.5s: Wide orbital push-in on Suburbia Station Alpha.
function coldOpenOrbit(k){
  const u=k.p(0,4.5,'inOut');
  k.stage3d({x:640,y:360,z:mix(0,260,u),focus:1000,aperture:14},[
    {z:2200,draw:()=>{
      k.layer({x:640,y:360,scale:2.4},()=>{
        k.bg('#060d1c');
        k.layer({x:-640,y:-360},()=>{starfield(k,{count:160,seed:7});place(k,'set.planet-orbit',640,720,{cx:640,cy:1080,r:620})});
      });
    }},
    {z:1050,draw:()=>{
      suburbiaStation(k,640,320,{scale:1.55,spin:.05,tangerine:true});
      place(k,'creature.tiny-crew',910+Math.sin(k.t*1.2)*18,260+Math.cos(k.t)*12,{scale:.75});
    }}
  ]);
  k.flare(250,150,{color:'#ffd996',alpha:.45,width:760});
  orbitalHud(k,{sector:'LOW EARTH ORBIT · 408 KM',status:'SUBURBIA STATION ALPHA'});
}

// 4.5 - 11.0s: Patricia floats into Airlock 4B with clipboard & laser tape measure.
function coldOpenAirlock(k){
  const t=k.t,drift=Math.sin(t*1.6)*14;
  k.cam({x:640,y:350,zoom:1+k.p(4.5,11,'linear')*.07},()=>{
    place(k,'set.airlock',640,720,{open:false});
    const px=mix(180,470,k.p(4.5,6.2,'out'));
    k.actor('p',px,540+drift,1.15,{motion:'float',feet:false,shadow:false,emotion:'deadpan'});
    hoaClipboard(k,px+105,345+drift,{scale:.62,rot:8,code:'402',item:'AIRLOCK 4B TRIM',stamped:t>9.2,stampAt:9.2});
    if(t>5.1){
      laserTapeMeasure(k,px+130,305+drift,860,255,{label:'2.0 mm OFF-PLUMB',alpha:k.p(5.1,5.5)});
    }
  });
  orbitalHud(k,{sector:'AIRLOCK 4B · INSPECTOR ON DECK',status:'COVENANT AUDIT'});
}

// 11.0 - 17.5s: Retro-suburban sci-fi title sequence + Patricia character card.
function titleSeq(k){
  const t=k.t;
  place(k,'set.orbital-exterior',640,720,{station:false});
  starfield(k,{count:120,seed:22});
  suburbiaStation(k,960,240,{scale:.95,spin:.08,tangerine:true});
  zeroGFlamingo(k,mix(160,360,k.p(11,17.5,'linear')),230+Math.sin(t*2)*18,{scale:.85,rot:-16+Math.sin(t*1.5)*10});
  asset('shot.retro-title').run(k,{
    start:11.2,small:'SUBURBIA STATION',big:'ORBITAL HOA',sub:'VIOLATION #402',
    colors:['#1e3554','#2c5a8c','#ff7b29','#ffb84d','#ffe55c'],paper:'#0b1426'
  });
  if(t>=15.2){
    asset('shot.character-card').run(k,{
      start:15.2,name:'PATRICIA VANCE',role:'SENIOR ORBITAL HOA INSPECTOR',color:'#ffd23f',side:'left',y:450
    });
  }
}

// 17.5 - 23.5s: Matthew & Kyle admire their Tangerine Sunrise solar wing.
function act1Admire(k){
  const t=k.t;
  place(k,'set.spinning-earth-window',640,720,{phase:.15,speed:.2});
  // Painted Tangerine Sunrise solar wing visible right outside the cupola
  solarArray(k,640,245,{scale:.95,tangerine:1,rot:-7});
  // Paint swatch badge in upper right (away from subtitle zone)
  k.rr(940,94,280,82,10,'#ff7b29',{stroke:'#ffffff',width:4});
  k.text('TANGERINE SUNRISE',1080,132,{size:22,font:'Anton',weight:400,fill:'#ffffff',quiet:true});
  k.text('MATTHEW & KYLE',1080,160,{size:15,font:'Courier 10 Pitch',weight:700,fill:'#1e293b',quiet:true,small:true});
  k.actor('m',410,695,1.25,{motion:'present',from:18,emotion:'confident'});
  k.actor('k',840,695,1.25,{motion:'celebrate',from:21,emotion:'excited',flip:true});
  orbitalHud(k,{sector:'CUPOLA 4B · EXTERIOR WING',status:'SOLAR PAINT JOB'});
}

// 23.5 - 31.0s: Patricia floats in with Beige Vacuum #4 swatch.
function act1Bylaw(k){
  const t=k.t,drift=Math.sin(t*1.8)*12;
  const drawRoom=()=>{
    place(k,'set.space-station-module',640,720,{plants:true,alarm:false});
    k.actor('m',330,695,1.2,{motion:'argue',from:28,emotion:'suspicious'});
    k.actor('k',520,695,1.15,{motion:'nervous',from:24,emotion:'concerned'});
    const px=mix(1180,885,k.p(23.7,25.2,'out'));
    k.actor('p',px,540+drift,1.18,{motion:'float',feet:false,shadow:false,flip:true,emotion:'deadpan'});
    // Official Beige Vacuum #4 swatch card
    k.layer({x:px-140,y:285+drift,rot:-5},()=>{
      k.rr(-82,-54,164,108,8,'#d6c8ad',{stroke:'#1e293b',width:4});
      k.rect(-82,22,164,32,'#1e293b');
      k.text('BEIGE VACUUM #4',0,43,{size:15,font:'Anton',weight:400,fill:'#ffd23f',quiet:true,small:true});
    });
    hoaClipboard(k,px+95,355+drift,{scale:.55,rot:10,code:'402-A',item:'BYLAW 19'});
  };
  k.whip(23.6,act1Admire,drawRoom,{dur:.34,dir:1});
  orbitalHud(k,{sector:'MODULE 4B · BYLAW 19',status:'PALETTE VIOLATION'});
}

// 31.0 - 38.5s: Versus split — Patricia vs Matthew & Kyle.
function act1Versus(k){
  asset('shot.versus-split').run(k,{
    start:31.0,
    names:['',''],
    badge:'VS',
    color:'#ffd23f',
    left:()=>{
      place(k,'set.airlock',640,720,{open:false});
      close(k,'p',1.75,{motion:'point',from:31.4,emotion:'deadpan'},590,305);
      laserTapeMeasure(k,660,300,860,235,{label:'0% BEIGE'});
    },
    right:()=>{
      place(k,'set.spinning-earth-window',640,720,{phase:.3});
      solarArray(k,640,210,{scale:.65,tangerine:1,rot:-8});
      k.actor('m',545,690,1.22,{motion:'shrug',from:33,emotion:'confident'});
      k.actor('k',745,690,1.22,{motion:'think',from:35.1,emotion:'warm',flip:true});
    }
  });
  orbitalHud(k,{sector:'PATRICIA VANCE VS. AIRLOCK 4B',status:'BYLAW 19 DISPUTE'});
}

// 38.5 - 47.0s: Citation #402-A stamped & MAUDE logs the 400-credit fine.
function act1Citation(k){
  const t=k.t;
  place(k,'set.space-station-module',640,720,{plants:true,alarm:false});
  k.actor('p',310,685,1.22,{motion:'present',from:39,emotion:'deadpan'});
  k.actor('ma',960,695,1.22,{motion:'speaking',from:43,emotion:'neutral',flip:true});
  hoaClipboard(k,620,260,{scale:1.15,rot:-4,code:'402-A',item:'TANGERINE WING',stamped:t>40.2,stampAt:40.2});
  citationSlip(k,660,375,{at:42.8,code:'VIOLATION #402-A',reason:'UNAPPROVED SOLAR TINT',fine:'400 O2 CREDITS',rot:5,scale:.95});
  orbitalHud(k,{sector:'HOA LEDGER · ACTIVE',status:'FINE: 400 CREDITS'});
}

// 47.0 - 54.0s: Act 2 — Escape Pod illegally parked on the Communal Moon-Lawn!
function act2MoonLawn(k){
  const t=k.t;
  k.cam({x:640,y:360,zoom:1.02+k.p(47,54,'linear')*.05},()=>{
    place(k,'set.moon-surface',640,720);
    starfield(k,{count:110,seed:33,h:340});
    place(k,'prop.suburban-house',205,485,{scale:.85});
    place(k,'prop.visitor-parking-sign',1070,515,{scale:.95});
    moonLawn(k,640,565,{scale:1.05});
    escapePod(k,655,445,{scale:1.1,rot:-11,boot:false});
    // Actors in space helmets
    k.actor('p',320,665,1.08,{motion:'point',from:47.6,emotion:'deadpan'});
    helmet(k,320,665,1.08,4);
    k.actor('k',940,665,1.08,{motion:'shrug',from:51.3,emotion:'warm',flip:true});
    helmet(k,940,665,1.08,4);
  });
  orbitalHud(k,{sector:'COMMUNAL MOON-LAWN · CUL-DE-SAC',status:'PARKING VIOLATION'});
}

// 54.0 - 62.5s: 2.5D stage3d dolly + laser tape measure on bumper overhang.
function act2Measure(k){
  const u=k.p(54,62.5,'inOut');
  k.stage3d({x:640,y:360,z:mix(0,220,u),focus:960,aperture:18},[
    {z:1900,draw:()=>k.layer({x:640,y:360,scale:2.1},()=>k.layer({x:-640,y:-360},()=>{place(k,'set.moon-surface',640,720);starfield(k,{count:90,seed:35,h:320})}))},
    {z:1020,draw:()=>{
      moonLawn(k,640,565,{scale:1.05});
      escapePod(k,720,440,{scale:1.18,rot:-12,boot:false});
      k.actor('p',340,665,1.12,{motion:'present',from:54.4,emotion:'deadpan'});
      helmet(k,340,665,1.12,4);
      k.actor('m',1000,665,1.12,{motion:'argue',from:58.6,emotion:'concerned',flip:true});
      helmet(k,1000,665,1.12,4);
      laserTapeMeasure(k,420,440,615,492,{label:'14.2 cm OVER EASEMENT'});
    }}
  ]);
  orbitalHud(k,{sector:'EASEMENT AUDIT · SECTION 42',status:'14.2 CM OVERHANG'});
}

// 62.5 - 71.0s: Patricia boots the thrusters; Mrs. Petrakis approves.
function act2Booted(k){
  const t=k.t;
  place(k,'set.moon-surface',640,720);
  starfield(k,{count:100,seed:39,h:320});
  moonLawn(k,640,565,{scale:1.05});
  escapePod(k,640,445,{scale:1.12,rot:-10,boot:t>=63.4,bootAt:63.4});
  k.actor('p',370,665,1.12,{motion:'arms-folded',from:63.8,emotion:'deadpan'});
  helmet(k,370,665,1.12,4);
  k.actor('g',960,665,1.1,{motion:'nod',from:67.2,emotion:'warm',flip:true});
  helmet(k,960,665,1.1,4);
  citationSlip(k,640,260,{at:64.5,code:'VIOLATION #402-B',reason:'ESCAPE POD ON MOON-LAWN',fine:'THRUSTERS BOOTED',rot:-4,scale:.9});
  orbitalHud(k,{sector:'MOON-LAWN · ENFORCEMENT',status:'POD-04 IMMOBILIZED'});
}

// 71.0 - 79.0s: Kyle tries to push the booted pod and floats backwards; Matthew foreshadows Gerald.
function act2FloatBack(k){
  const t=k.t,u=k.p(71.2,76,'out');
  place(k,'set.moon-surface',640,720);
  starfield(k,{count:100,seed:42,h:320});
  moonLawn(k,640,565,{scale:1.05});
  escapePod(k,520,445,{scale:1.12,rot:-10,boot:true});
  const kx=mix(700,970,u),ky=mix(620,470,Math.sin(u*Math.PI));
  k.actor('k',kx,ky,1.05,{motion:'float-flail',feet:false,shadow:false,emotion:'surprised',flip:true});
  helmet(k,kx,ky,1.05,4);
  k.actor('m',270,665,1.12,{motion:'skeptical',from:75.2,emotion:'exhausted'});
  helmet(k,270,665,1.12,4);
  orbitalHud(k,{sector:'AIRLOCK 4B · LOW-G',status:'2 ACTIVE CITATIONS'});
}

// 79.0 - 87.0s: Act 3 — Bullet-time reveal of Gerald the Rogue Zero-G Flamingo!
function act3BulletTime(k){
  asset('shot.bullet-time').run(k,{
    start:79.0,
    freeze:81.5,
    aperture:22,
    bars:false,
    moves:[
      [0,[640,350,0,0]],
      [3.5,[690,335,170,-4]],
      [7.8,[595,345,240,3]]
    ],
    planes:[
      {z:1800,draw:()=>k.layer({x:640,y:360,scale:2},()=>k.layer({x:-640,y:-360},()=>place(k,'set.space-station-module',640,720,{plants:true,alarm:false})))},
      {z:1120,draw:()=>{
        k.actor('p',280,685,1.18,{motion:'surprised',from:80,emotion:'suspicious'});
        k.actor('k',990,685,1.18,{motion:'big-wave',from:83.2,emotion:'excited',flip:true});
      }},
      {z:820,draw:()=>{
        zeroGFlamingo(k,640,320,{scale:1.55,rot:-22,sparkle:true});
        if(k.t>79.8){
          k.rr(760,185,245,42,8,'#111824e6',{stroke:'#ff5fa2',width:2.5});
          k.text('UNBOLTED ORNAMENT',882,213,{size:19,font:'Courier 10 Pitch',weight:700,fill:'#ff9ec8',quiet:true});
        }
        if(k.t>81.2){
          k.rr(290,340,210,42,8,'#111824e6',{stroke:'#ffd23f',width:2.5});
          k.text('98% TOO PINK',395,368,{size:19,font:'Courier 10 Pitch',weight:700,fill:'#ffd23f',quiet:true});
        }
      }}
    ],
    notes:[]
  });
  orbitalHud(k,{sector:'CORRIDOR 4 · SECTION 88',status:'ROGUE FLAMINGO DETECTED'});
}

// 87.0 - 96.0s: Zero-G flamingo chase with speed lines.
function act3Chase(k){
  const t=k.t,u=k.p(87,96,'linear');
  place(k,'set.space-station-module',640,720,{plants:false,alarm:false});
  asset('shot.speed-lines').run(k,{start:87,end:96,x:640,y:320,mode:'side',color:'#ffffff55',count:18});
  const fx=mix(980,260,u),fy=265+Math.sin(t*5)*55;
  zeroGFlamingo(k,fx,fy,{scale:1.15,rot:t*110,flip:true});
  const px=mix(1160,520,u),py=480+Math.cos(t*4)*22;
  k.actor('p',px,py,1.1,{motion:'float',feet:false,shadow:false,flip:true,emotion:'deadpan'});
  laserTapeMeasure(k,px-80,py-165,fx+20,fy,{label:'SECTION 88!'});
  k.actor('m',mix(820,390,u),545+Math.sin(t*3.5)*24,1.08,{motion:'float-flail',feet:false,shadow:false,flip:true,emotion:'concerned'});
  k.actor('k',1070,685,1.1,{motion:'celebrate',from:88,emotion:'excited',flip:true});
  orbitalHud(k,{sector:'DECK 4 · ZERO-G PURSUIT',status:'SPEED LIMIT EXCEEDED'});
}

// 96.0 - 108.0s: 3x3 CCTV monitor wall (each screen shows a distinct character/prop — zero duplicates!) + HOA popup storm.
function act3MonitorWall(k){
  const t=k.t;
  const feeds=[
    ['CAM-01 · FLAMINGO',()=>{place(k,'set.space-station-module',640,720);zeroGFlamingo(k,640+Math.sin(t*3)*140,340,{scale:1.6,rot:t*90})}],
    ['CAM-02 · INSPECTOR',()=>{place(k,'set.airlock',640,720);close(k,'p',2.0,{motion:'float',feet:false,emotion:'deadpan'},640,310)}],
    ['CAM-03 · BRIDGE',()=>{place(k,'set.spaceship-bridge',640,720);close(k,'c',1.9,{motion:'surprised',emotion:'concerned'},640,315)}],
    ['CAM-04 · MATTHEW',()=>{place(k,'set.spinning-earth-window',640,720);close(k,'m',1.95,{motion:'nervous',emotion:'exhausted'},640,315)}],
    ['CAM-05 · KYLE',()=>{place(k,'set.space-station-module',640,720);close(k,'k',1.95,{motion:'celebrate',emotion:'excited'},640,315)}],
    ['CAM-06 · LEDGER',()=>{place(k,'set.organisation-office',640,720);close(k,'ma',1.8,{motion:'typing',emotion:'neutral'},640,320)}],
    ['CAM-07 · AIRLOCK 4A',()=>{place(k,'set.airlock',640,720);close(k,'g',1.85,{motion:'skeptical',emotion:'suspicious'},640,315)}],
    ['CAM-08 · MOON-LAWN',()=>{place(k,'set.moon-surface',640,720);moonLawn(k,640,565,{scale:1});escapePod(k,640,435,{scale:1.05,boot:true})}],
    ['CAM-09 · SOLAR WING',()=>{place(k,'set.orbital-exterior',640,720,{station:false});solarArray(k,640,360,{scale:1.25,tangerine:1})}]
  ];
  asset('shot.monitor-wall').run(k,{start:96.0,feeds,cols:3,count:9,dive:null});
  if(t>=101.8){
    asset('shot.popup-storm').run(k,{
      start:101.8,count:7,title:'ORBITAL HOA AUTO-CITATION',button:'FILE APPEAL',seed:14,
      messages:[
        'VIOLATION #402-C',
        'UNBOLTED FLAMINGO',
        'FINE: 900 CREDITS',
        'NOT BEIGE #4',
        'AIRLOCK 4B LIEN'
      ]
    });
  }
}

// 108.0 - 116.5s: Act 4 — RED ALERT on the Bridge! Rogue Asteroid!
function act4RedAlert(k){
  const t=k.t,pulse=.12+.14*Math.abs(Math.sin(t*3.14)); // ~1 Hz slow pulse (safe, < 2 Hz)
  place(k,'set.spaceship-bridge',640,720);
  // Asteroid visible growing through the forward bridge window
  const ar=mix(34,115,k.p(108,116.5,'in'));
  asteroidRock(k,640,215,ar,{rot:t*16,glow:true});
  k.actor('c',360,695,1.25,{motion:'surprised',from:108.6,emotion:'concerned'});
  k.actor('m',830,695,1.2,{motion:'flail',from:112.8,emotion:'surprised',flip:true});
  k.actor('ma',1070,695,1.15,{motion:'impatient',from:109,emotion:'neutral',flip:true});
  k.rect(0,0,1280,720,'#ff1e38',{alpha:pulse});
  const sec=Math.max(12,Math.round(mix(45,32,k.p(108,116.5,'linear'))));
  orbitalHud(k,{sector:'RED ALERT · ROGUE ASTEROID',alert:true,countdown:`00:${sec}`});
}

// 116.5 - 125.0s: Vertigo dolly-zoom on Patricia Vance pulling out Form 12-B!
function act4Vertigo(k){
  const t=k.t,u=k.p(116.5,123.5,'inOut');
  const v=k.vertigo(u,{subject:1000,from:1000,to:460});
  k.stage3d({...v,x:640,y:340,aperture:16},[
    {z:1850,draw:()=>k.layer({x:640,y:360,scale:3.1},()=>k.layer({x:-640,y:-360},()=>{
      place(k,'set.spaceship-bridge',640,720);
      k.rect(0,0,1280,720,'#520812',{alpha:.38});
    }))},
    {z:1000,draw:()=>{
      close(k,'p',1.95,{motion:'present',from:117,emotion:'deadpan'},465,305);
      const fu=k.p(118.2,119.4,'back');
      if(fu>0)form12B(k,885,305,{scale:.78*clamp(fu),rot:6,stamped:t>122.4,stampAt:122.4});
    }}
  ]);
  orbitalHud(k,{sector:'BYLAW 12-B · CELESTIAL ENTRY',alert:true,status:'UNPERMITTED ROCK'});
}

// 125.0 - 133.0s: Triple Standoff — Patricia in EVA vs Colossal Asteroid vs Bridge Crew.
function act4Standoff(k){
  const t=k.t;
  asset('shot.triple-standoff').run(k,{
    start:125.0,
    hits:[0,.35,.7],
    push:.09,
    color:'#ffd23f',
    panels:[
      ()=>{
        k.bg('#081326');starfield(k,{count:80,seed:55});
        k.actor('p',590,575+Math.sin(t*2)*8,1.15,{motion:'float',feet:false,shadow:false,emotion:'deadpan'});
        helmet(k,590,575+Math.sin(t*2)*8,1.15,4);
        form12B(k,735,310,{scale:.48,rot:8,stamped:false});
      },
      ()=>{
        k.bg('#070b18');starfield(k,{count:100,seed:61});
        asteroidRock(k,640,340,175,{rot:t*14,glow:true});
      },
      ()=>{
        place(k,'set.spaceship-bridge',640,720);
        k.actor('c',640,665,1.2,{motion:'surprised',from:125.5,emotion:'concerned',flip:true});
      }
    ]
  });
  orbitalHud(k,{sector:'CUL-DE-SAC PERIMETER · EVA',alert:true,status:'STANDOFF'});
}

// 133.0 - 148.0s: THE SHOWSTOPPER — Patricia cites the asteroid with Form 12-B and it politely turns around!
function act4Showstopper(k){
  const t=k.t;
  const cited=t>=138.2;
  const braking=k.p(138.2,141.5,'out');
  const turning=k.p(141.8,148.0,'inOut');

  k.stage3d({x:640,y:355,z:mix(0,140,k.p(133,138.2,'out'))-turning*110,focus:1000,aperture:12,shake:t>138.1&&t<138.7?9:0},[
    {z:2200,draw:()=>k.layer({x:640,y:360,scale:2.5},()=>k.layer({x:-640,y:-360},()=>{
      k.bg('#050a16');starfield(k,{count:160,seed:77});
      place(k,'set.planet-orbit',640,720,{cx:640,cy:1120,r:600});
    }))},
    {z:1380,draw:()=>{
      suburbiaStation(k,165,250,{scale:.75,spin:.06,tangerine:true});
    }},
    {z:1000,draw:()=>{
      // Patricia floating fearlessly in front of the station
      const py=515+Math.sin(t*1.8)*12;
      k.actor('p',315,py,1.18,{motion:'float',feet:false,shadow:false,emotion:'deadpan'});
      helmet(k,315,py,1.18,4);
      hoaClipboard(k,425,py-165,{scale:.55,rot:-6,code:'12-B',item:'ASTEROID DENIAL',stamped:cited,stampAt:138.2});

      // The asteroid approaches, halts at Form 12-B, blinks its reverse lights, and detours back into deep space!
      const ax=mix(1060,775,k.p(133,138.2,'out'))+turning*520;
      const ay=320-turning*160;
      const ar=mix(185,155,turning);
      const arot=t<138.2?t*18:138.2*18+braking*6-turning*45;
      asteroidRock(k,ax,ay,ar,{rot:arot,glow:!turning,cited,citeAt:138.2,reversing:t>=141.4});

      // Laser tape measure inspecting the asteroid's regolith height
      if(t>=134.2&&t<142.2){
        laserTapeMeasure(k,410,py-215,ax-ar*.55,ay-10,{label:'REGOLITH +38m OVER LIMIT'});
      }
      // Impact ring when Form 12-B slams onto the asteroid
      if(cited){
        k.ring(ax-ar*.18,ay,138.2,{color:'#ffe55c',r:220,dur:.7,width:12});
        k.burst(ax-ar*.18,ay,138.2,{color:'#ffd23f',count:14,r0:40,r1:190,dur:.55,width:7});
      }
    }}
  ]);
  orbitalHud(k,{
    sector:turning>.1?'CUL-DE-SAC CLEAR · PERMIT DENIED':'EXTERIOR AIRLOCK 4B · IMPACT ZONE',
    alert:!cited,
    status:turning>.1?'ASTEROID DETOURING':'FILING FORM 12-B'
  });
}

// 148.0 - 155.5s: Resolution — Crew cheers Patricia; Patricia cites the Commander for unapproved red lighting.
function resolution(k){
  const t=k.t;
  place(k,'set.space-station-module',640,720,{plants:true,alarm:false});
  k.actor('c',300,695,1.22,{motion:t<152?'celebrate':'surprised',from:148.5,emotion:t<152?'excited':'concerned'});
  k.actor('m',490,695,1.18,{motion:'celebrate',from:148.5,emotion:'warm'});
  k.actor('k',670,695,1.18,{motion:'big-wave',from:148.5,emotion:'excited'});
  k.actor('p',975,690,1.22,{motion:'present',from:152.1,emotion:'deadpan',flip:true});
  hoaClipboard(k,860,410,{scale:.6,rot:-8,code:'402-D',item:'RED ALERT HUE',stamped:t>153,stampAt:153});
  citationSlip(k,520,255,{at:153.2,code:'VIOLATION #402-D',reason:'UNAPPROVED RED LIGHTING',fine:'200 O2 CREDITS',rot:-5,scale:.88});
  orbitalHud(k,{sector:'SUBURBIA STATION ALPHA',status:'COMPLIANCE RESTORED'});
}

// 155.5 - 160.8s: End iris & fiction disclosure credits.
function endCredits(k){
  asset('shot.end-iris').run(k,{
    start:155.5,x:975,y:360,close:.9,
    title:'ORBITAL HOA',
    sub:'VIOLATION #402  ·  FICTION · SYNTHETIC',
    scene:()=>resolution(k)
  });
  if(k.t>=157.8){
    k.text('All orbital cul-de-sacs must remain Beige Vacuum #4.',640,485,{
      size:26,font:'Lora',italic:true,weight:400,fill:'#cbd5e1',
      alpha:k.p(157.8,158.4)*(1-k.p(160.3,160.8)),quiet:true
    });
  }
}

// 160.8 - 165.0s: Post-credits stinger — Gerald the Flamingo rides the retreating Form 12-B asteroid!
function stinger(k){
  const t=k.t,u=k.p(160.8,165.0,'linear');
  place(k,'set.nebula-space',640,720,{tint:'#131d36',clouds:4});
  starfield(k,{count:150,seed:91});
  const ax=mix(420,900,u),ay=mix(340,255,u);
  asteroidRock(k,ax,ay,128,{rot:-12+u*14,glow:false,cited:true,reversing:true});
  zeroGFlamingo(k,ax+10,ay-155,{scale:1.05,rot:6+Math.sin(t*4)*6,sparkle:true});
  k.flare(ax+90,ay-185,{color:'#ff8cc0',alpha:.55,width:420});
  k.fade(164.4,165.0,{out:true,color:'#000000'});
}

export default defineFilm({
  id:'hoa-space-station',
  title:'ORBITAL HOA: VIOLATION #402',
  tagline:'In low Earth orbit, no one can hear you skip Form 12-B.',
  seconds:165,
  cast,
  ads:[],
  lines,
  draw(k){
    const t=k.t;
    k.captionStyle={y:655,size:31,accent:'#ffd23f',bg:'#0b1320d8',fill:'#ffffff'};
    if(t<4.5)coldOpenOrbit(k);
    else if(t<11.0)coldOpenAirlock(k);
    else if(t<17.5)titleSeq(k);
    else if(t<23.5)act1Admire(k);
    else if(t<31.0)act1Bylaw(k);
    else if(t<38.5)act1Versus(k);
    else if(t<47.0)act1Citation(k);
    else if(t<54.0)act2MoonLawn(k);
    else if(t<62.5)act2Measure(k);
    else if(t<71.0)act2Booted(k);
    else if(t<79.0)act2FloatBack(k);
    else if(t<87.0)act3BulletTime(k);
    else if(t<96.0)act3Chase(k);
    else if(t<108.0)act3MonitorWall(k);
    else if(t<116.5)act4RedAlert(k);
    else if(t<125.0)act4Vertigo(k);
    else if(t<133.0)act4Standoff(k);
    else if(t<148.0)act4Showstopper(k);
    else if(t<155.5)resolution(k);
    else if(t<160.8)endCredits(k);
    else stinger(k);

    // Subtle sci-fi sitcom color polish & gentle cinema framing
    if(t>=108.0&&t<138.2)k.grade('tealOrange',.28);
    else if(t<155.5)k.grade('cold',.14);
    k.vignette(.26,'4,10,24');
    if(t<.6)k.fade(0,.6,{out:false,color:'#000000'});
  },
  sound(s){
    // Original jaunty suburban-bureaucracy-in-space sitcom theme
    const hoaTheme={
      bpm:116,
      chords:'C Am F G',
      drums:{kick:'x...x...',snare:'..x...x.',shaker:'x.x.x.x.'},
      parts:[
        {voice:'bass',pattern:'x..xx..x',mode:'root',octave:2,gain:.42},
        {voice:'organ',pattern:'x...x...',mode:'chord',octave:3,gain:.22,length:3}
      ],
      melody:[{voice:'whistle',notes:'E5:4 G5:4 A5:4 G5:4 F5:4 D5:4 E5:8 C5:4 E5:4 G5:4 E5:4 D5:8 G4:8',gain:.46,loop:true}]
    };
    const asteroidTheme={
      bpm:124,
      chords:'Dm Dm Bb A',
      drums:{kick:'x.x.x.x.',snare:'....x...',shaker:'xxxxxxxx'},
      parts:[
        {voice:'bass',pattern:'x.x.x.x.',mode:'root',octave:2,gain:.5},
        {voice:'organ',pattern:'x.......x.......',mode:'chord',octave:3,gain:.28,length:6}
      ],
      melody:[{voice:'brass',notes:'D4:6 F4:2 A4:8 Bb4:6 A4:2 G4:4 F4:4 E4:8 A3:8',gain:.48,loop:true}]
    };

    // Continuous orbital station ambience bed across the entire 165.0s runtime (never a silent tail)
    s.bed('sub_hull_hum',0,165.0,.18,{fadeIn:.2,fadeOut:.2});
    s.bed('amb_office',17.5,47.0,.12,{fadeIn:.3,fadeOut:.3});
    s.bed('wind_breeze',47.0,79.0,.14,{fadeIn:.3,fadeOut:.3});

    // Act-by-act score covering 0.0s -> 165.0s continuously
    s.music(hoaTheme,{from:0,to:11.0,gain:.4});
    s.music(asset('music.jingle-brass-parade').tune,{from:11.0,to:17.5,gain:.48});
    s.music(asset('music.jingle-suburb-uke').tune,{from:17.5,to:31.0,gain:.38});
    s.music(asset('music.muzak-office').tune,{from:31.0,to:47.0,gain:.4});
    s.music(hoaTheme,{from:47.0,to:79.0,gain:.38});
    s.music(asset('music.military-mobilise').tune,{from:79.0,to:96.0,gain:.4});
    s.music(asset('music.muzak-office').tune,{from:96.0,to:108.0,gain:.42});
    s.music(asteroidTheme,{from:108.0,to:125.0,gain:.48});
    s.music(asset('music.kaiju-march').tune,{from:125.0,to:138.2,gain:.52});
    s.music(asset('music.fanfare-small').tune,{from:138.2,to:148.0,gain:.46});
    s.music(hoaTheme,{from:148.0,to:160.8,gain:.44});
    s.music(asset('music.jingle-suburb-uke').tune,{from:160.8,to:165.0,gain:.44,fadeOut:.15});

    // Precision SFX on every visual beat, stamp, laser, boot, alarm, and Form 12-B slam
    const q=(r,at,o)=>s.q(r,at,o);
    const stamp=at=>{q('impact_thud',at,{gain:.55});q('clipboard_clack',at+.05,{gain:.42});q('microwave_ding',at+.12,{gain:.26})};

    // Cold Open & Title
    q('sonar_ping',1.0,{gain:.3});
    q('door_open_creak',4.5,{gain:.35});
    q('commercial_sparkle',5.15,{gain:.38}); // laser tape activates
    stamp(9.2);
    q('riser_short',10.4,{gain:.35});
    q('impact_boom',11.2,{gain:.48});
    q('whoosh_fast',15.2,{gain:.35});

    // Act 1: Solar paint
    q('commercial_sparkle',18.2,{gain:.3});
    q('whoosh_fast',23.5,{gain:.42});
    q('paper_rustle',24.8,{gain:.35});
    q('whoosh_fast',31.0,{gain:.4});
    q('sonar_ping',32.0,{gain:.28});
    stamp(40.2);
    q('keyboard_typing',43.0,{gain:.38});
    stamp(42.8);

    // Act 2: Moon-lawn escape pod
    q('whoosh_slow',47.0,{gain:.35});
    q('commercial_sparkle',54.6,{gain:.32});
    q('impact_metal_clang',63.4,{gain:.55}); // wheel boot locks on
    stamp(64.5);
    q('music_sad_trombone',71.8,{gain:.28});

    // Act 3: Rogue Zero-G Flamingo
    q('sub_drop',79.0,{gain:.45});
    q('commercial_sparkle',80.2,{gain:.35});
    q('whistle_blow',87.2,{gain:.38});
    q('whoosh_fast',89.0,{gain:.35});
    q('whoosh_fast',92.5,{gain:.35});
    q('radio_squelch',96.2,{gain:.42});
    for(let i=0;i<7;i++)q('commercial_pop',101.8+2.4*(1-(1-i/7)**2),{gain:.34});

    // Act 4: Asteroid alert & Form 12-B showstopper
    q('klaxon_alarm',108.1,{gain:.48});
    q('klaxon_alarm',111.5,{gain:.42});
    q('reverse_swell',116.5,{gain:.42});
    q('paper_rustle',118.2,{gain:.4});
    stamp(122.4);
    q('impact_boom',125.0,{gain:.48});
    q('impact_boom',125.35,{gain:.42});
    q('impact_boom',125.7,{gain:.42});
    q('riser_long',133.5,{gain:.38});
    q('sonar_ping',134.4,{gain:.32});
    // Form 12-B slams onto the asteroid nose!
    q('impact_boom',138.2,{gain:.62});
    stamp(138.25);
    q('gameshow_wrong',139.0,{gain:.34});
    q('truck_rev',141.6,{gain:.36,rate:.75}); // asteroid politely shifts into reverse!
    q('gameshow_jackpot',145.6,{gain:.32});

    // Resolution, Credits & Stinger
    q('crowd_applause_small',148.4,{gain:.35});
    q('crowd_cheer',149.2,{gain:.26});
    stamp(153.2);
    q('music_suspense_stab',153.4,{gain:.32});
    q('whoosh_slow',155.6,{gain:.32});
    q('commercial_sparkle',161.2,{gain:.38});
  }
});
