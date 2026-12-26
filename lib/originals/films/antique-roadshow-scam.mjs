// APPRAISAL NIGHTMARE (antique-roadshow-scam): Live daytime TV antiques-appraisal satire.
// Pretentious appraiser Barnaby Finch expects Ming vases and royal swords; earnest townsfolk bring him chaos.
import {defineFilm,clamp,mix,rnd,ease} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import {
  broadcastBug,appraisalDesk,valuationBanner,mingTub,rubberChicken,
  bossToast,meatloafRock,mingFantasy,magnifier,cueCard,sweatBeads
} from './antique-roadshow-scam-art.mjs';

const INK='#1f140d';
const GOLD='#e5b84b';
const CREAM='#f7eed6';

const person=(id,name)=>{const a=asset(id);return {name:name??a.name,rig:a.rig}};
const push=(k,from,to,a,b)=>mix(a,b,k.p(from,to,'linear'));
const backdrop=(k,id,{zoom=1,x=640,y=360,rot=0}={})=>k.cam({x,y,zoom,rot},()=>place(k,id,640,720));

// House look: warm prestige daytime heritage broadcast grade, subtle vignette, broadcast bug top-right.
function tvLook(k,{segment='',live=true,gold=.34,vig=.48,bug=true}={}){
  if(gold>0)k.grade('golden',gold);
  if(vig>0)k.vignette(vig);
  if(bug)broadcastBug(k,{segment,live});
}

// ---- Act 0: Cold Open & Prestige Title Sequence (0 - 18s) -----------------
function coldOpen(k){
  const u=k.p(0,5.8,'inOut');
  k.stage3d({x:640,y:mix(270,360,u),z:mix(-60,55,u),lens:1000,aperture:8,focus:1000},[
    {z:1550,draw:()=>k.layer({x:640,y:360,scale:1.75},()=>k.layer({x:-640,y:-360},()=>place(k,'set.banquet-ballroom',640,720)))},
    {z:1000,draw:()=>{
      place(k,'prop.gold-mic',425,495,{scale:.75});
      k.actor('b',640,715,1.22,{emotion:'confident',motion:k.t<3.5?'present':'triumphant'});
      appraisalDesk(k,{y:475,label:'BARNABY FINCH · CHIEF APPRAISER'});
      if(k.t>3.2){
        const dream=k.p(3.2,3.9,'out');
        mingFantasy(k,1010,455,.88,{alpha:dream*.92});
        mingFantasy(k,265,455,.78,{alpha:dream*.72});
      }
    }},
    {z:720,draw:()=>asset('shot.lint-motes').run(k,{start:0,count:22,color:'#ffe7a8'})}
  ]);
  tvLook(k,{segment:'MILLBROOK HALL'});
}

function crowdReveal(k){
  const before=k2=>{
    backdrop(k2,'set.banquet-ballroom');
    k2.actor('b',640,715,1.22,{emotion:'confident',motion:'triumphant'});
    appraisalDesk(k2,{y:475,label:'BARNABY FINCH · CHIEF APPRAISER'});
  };
  const after=k2=>{
    k2.cam({zoom:push(k2,6.2,10.5,1,1.08)},()=>{
      backdrop(k2,'set.village-hall-seating');
      // Four earnest townsfolk waiting in line clutching their questionable treasures
      k2.actor('m',230,665,.95,{emotion:'warm',motion:'wave'});
      mingTub(k2,250,490,.5);
      k2.actor('g',465,675,.98,{emotion:'excited',motion:'present'});
      rubberChicken(k2,500,485,.5,{rot:-14});
      k2.actor('n',705,670,.96,{emotion:'deadpan',motion:'idle'});
      place(k2,'prop.smart-toaster',725,495,{scale:.22});
      k2.actor('a',940,675,.98,{emotion:'warm',motion:'hold-low'});
      meatloafRock(k2,960,515,.46);
      // Floor Director Wen in foreground holding cue card
      k2.actor('w',1150,745,1.18,{emotion:'nervous',motion:'point-left',flip:true});
      cueCard(k2,1045,250,'WE ARE LIVE',{s:.82,rot:-5,color:'#b8221a'});
    });
  };
  k.whip(6.2,before,after,{dur:.36,dir:1});
  tvLook(k,{segment:'WAITING QUEUE'});
}

function titleSeq(k){
  const openScene=k2=>{
    backdrop(k2,'set.heritage-portrait-curtain');
    asset('shot.lint-motes').run(k2,{start:10.5,count:28,color:'#ffdf8c'});
    if(k2.t>15.6){
      const peek=k2.p(15.6,16.1,'back');
      k2.actor('b',mix(1460,1040,peek),915,1.72,{emotion:'nervous',motion:'surprised',from:15.6,flip:true});
      sweatBeads(k2,mix(1460,1040,peek),320,44,{n:5,seed:2});
    }
    asset('shot.prestige-title').run(k2,{
      start:11.1,end:17.8,
      top:'TREASURES IN YOUR ATTIC · APPRAISAL',
      word:'NIGHTMARE',
      sub:'Live Daytime Television. No Escape.',
      dim:.46,gold:GOLD
    });
  };
  asset('shot.velvet-curtain').run(k,{start:10.5,dur:1.3,close:false,scene:openScene,color:['#3d0b14','#8e1d30','#641221']});
  tvLook(k,{bug:false,gold:.22,vig:.4});
}

// ---- Act 1: Artifact #1 - 1994 "Ming Dynasty" Plastic Tub (18 - 46s) ------
function tubIntro(k){
  k.cam({zoom:push(k,18,24,1,1.06)},()=>{
    backdrop(k,'set.banquet-ballroom');
    k.actor('m',340,730,1.28,{emotion:'warm',motion:'present'});
    k.actor('b',930,735,1.28,{emotion:k.t<21.4?'confident':'skeptical',motion:k.t<21.4?'idle':'think',flip:true});
    appraisalDesk(k,{y:475,label:'APPRAISAL 1 OF 4'});
    place(k,'prop.velvet-display-cushion',640,492,{scale:.42});
    mingTub(k,640,468,.88,{glow:k.t<21.4?.45:0});
  });
  tvLook(k,{segment:'APPRAISAL 1 OF 4'});
}

function tubInspect(k){
  const flip=k.t>27.6;
  const focusZ=mix(760,1320,k.p(27.5,28.5,'inOut'));
  k.stage3d({x:push(k,24,31,615,665),y:355,lens:1000,aperture:22,focus:focusZ},[
    {z:1850,draw:()=>k.layer({x:640,y:360,scale:2.1},()=>k.layer({x:-640,y:-360},()=>place(k,'set.marble-column-hall',640,720)))},
    {z:1320,draw:()=>{
      k.actor('b',940,985,1.95,{emotion:flip?'nervous':'skeptical',motion:'think',flip:true});
      if(flip)sweatBeads(k,940,312,48,{n:5,seed:9});
    }},
    {z:1100,draw:()=>k.actor('m',230,920,1.72,{emotion:'warm',motion:'nod'})},
    {z:760,draw:()=>{
      appraisalDesk(k,{y:510,label:''});
      mingTub(k,555,495,1.35,{flipped:flip});
      magnifier(k,mix(450,565,k.p(24.5,27.2,'inOut')),mix(330,395,k.p(24.5,27.2,'inOut')),1.15,{rot:flip?-8:-28});
    }}
  ]);
  tvLook(k,{segment:'PROVENANCE CHECK'});
}

function tubCompare(k){
  asset('shot.versus-split').run(k,{
    start:31,
    names:['',''],
    badge:'VS',color:GOLD,
    left:k2=>{
      backdrop(k2,'set.library-hall',{zoom:1.1});
      mingFantasy(k2,640,495,1.08);
      k2.rr(430,86,420,96,10,'#190d10dc',{stroke:GOLD,width:3});
      k2.text('14TH-C. MING VASE',640,122,{size:24,weight:800,fill:CREAM,quiet:true});
      k2.text('$420,000',640,168,{size:44,font:'Anton',weight:400,fill:GOLD,quiet:true});
    },
    right:k2=>{
      backdrop(k2,'set.charity-shop-corner',{zoom:1.1});
      mingTub(k2,640,465,1.28,{flipped:false});
      k2.rr(430,86,420,96,10,'#190d10dc',{stroke:'#ff826b',width:3});
      k2.text('1994 BURPSEAL TUB',640,122,{size:24,weight:800,fill:CREAM,quiet:true});
      k2.text('$0.50 (NO LID)',640,168,{size:40,font:'Anton',weight:400,fill:'#ff826b',quiet:true});
    }
  });
  tvLook(k,{segment:'MARKET COMPARISON',gold:.2,vig:.38});
}

function tubVerdict(k){
  k.cam({zoom:push(k,38,46,1.02,1.08)},()=>{
    backdrop(k,'set.banquet-ballroom');
    k.actor('m',300,740,1.28,{emotion:'excited',motion:k.t>42?'celebrate':'warm',from:k.t>42?42:38});
    k.actor('b',840,745,1.3,{emotion:k.t>39?'warm':'nervous',motion:'present',flip:true});
    sweatBeads(k,840,295,36,{n:4,seed:4});
    k.actor('w',1155,755,1.12,{emotion:'impatient',motion:'point-left',flip:true});
    cueCard(k,1085,280,'KEEP SMILING',{s:.76,rot:4,color:'#1f140d'});
    appraisalDesk(k,{y:475,label:'APPRAISAL 1 OF 4'});
    mingTub(k,575,470,.82);
  });
  valuationBanner(k,'ESTIMATED VALUE','$1.00',{x:540,y:156,start:40.2,sub:'(If thoroughly scrubbed)'});
  tvLook(k,{segment:'APPRAISAL 1 OF 4'});
}

// ---- Act 2: Artifact #2 - Chewed Rubber Chicken Signed by "Dave" (46 - 76s)
function chickenIntro(k){
  const before=k2=>{
    backdrop(k2,'set.banquet-ballroom');
    k2.actor('b',840,745,1.3,{emotion:'nervous',motion:'present',flip:true});
    appraisalDesk(k2,{y:475,label:'APPRAISAL 1 OF 4'});
  };
  const after=k2=>{
    k2.cam({zoom:push(k2,46.2,53,1,1.07)},()=>{
      backdrop(k2,'set.marble-column-hall');
      k2.actor('g',330,740,1.28,{emotion:'excited',motion:'present'});
      k2.actor('b',930,740,1.28,{emotion:'skeptical',motion:'arms-folded',flip:true});
      appraisalDesk(k2,{y:475,label:'APPRAISAL 2 OF 4'});
      place(k2,'prop.velvet-display-cushion',640,492,{scale:.44});
      rubberChicken(k2,625,465,.92,{rot:-6});
    });
  };
  k.whip(46.2,before,after,{dur:.36,dir:-1});
  tvLook(k,{segment:'APPRAISAL 2 OF 4'});
}

function chickenClose(k){
  const squeak=k.on(57.2,58.6);
  const sqAmt=squeak?Math.sin(k.p(57.2,58.6,'linear')*Math.PI):0;
  k.cam({zoom:push(k,53,60,1.04,1.12),shake:squeak?10:0},()=>{
    backdrop(k,'set.heritage-portrait-curtain');
    k.actor('b',980,990,1.95,{emotion:squeak?'nervous':'skeptical',motion:squeak?'surprised':'think',from:squeak?57.2:53,flip:true});
    if(squeak)sweatBeads(k,980,315,52,{n:7,seed:13});
    appraisalDesk(k,{y:495,label:''});
    rubberChicken(k,510,485,1.58,{squeeze:sqAmt,rot:-4+sqAmt*8});
    magnifier(k,515,380,1.18,{rot:-20});
  });
  if(k.t>57.25){
    asset('shot.starburst-sticker').run(k,{
      start:57.25,x:270,y:205,r:96,rot:-10,fill:'#ffd23f',ink:INK,
      rows:[['SQUEEEAK!',12,34]]
    });
  }
  tvLook(k,{segment:'SIGNATURE ANALYSIS'});
}

function chickenFlashback(k){
  const nibble=Math.abs(Math.sin(k.t*8));
  k.cam({zoom:push(k,60,68,1.02,1.1)},()=>{
    backdrop(k,'set.charity-shop-corner');
    k.actor('g',360,760,1.35,{emotion:'warm',motion:'celebrate',from:60});
    place(k,'creature.dog-sitting',760,540,{scale:1.15,flip:true});
    rubberChicken(k,650,515,.82,{squeeze:nibble*.6,rot:10-nibble*14});
    k.layer({x:230,y:125,rot:-3},()=>{
      k.rr(-155,-28,310,54,8,'#1a120ce0',{stroke:GOLD,width:2.5});
      k.text('PROVENANCE ARCHIVE',0,8,{size:23,font:'Courier 10 Pitch',weight:700,fill:GOLD,quiet:true});
    });
  });
  k.grade('sepia',.55);
  k.vhs();
  tvLook(k,{segment:'ARCHIVAL FOOTAGE',gold:0,vig:.55});
}

function chickenVerdict(k){
  const cheer=k.t>72.4;
  k.cam({zoom:push(k,68,76,1.02,1.09)},()=>{
    backdrop(k,'set.marble-column-hall');
    k.actor('g',320,745,1.3,{emotion:'excited',motion:cheer?'celebrate':'warm',from:cheer?72.4:68});
    k.actor('b',930,745,1.3,{emotion:'exhausted',motion:'deadpan',flip:true});
    sweatBeads(k,930,295,42,{n:7,seed:21});
    appraisalDesk(k,{y:475,label:'APPRAISAL 2 OF 4'});
    rubberChicken(k,620,468,.95,{squeeze:cheer?.65*Math.abs(Math.sin(k.t*10)):0,rot:cheer?-18:-6});
  });
  valuationBanner(k,'AUCTION ESTIMATE','-$4.00',{x:620,y:156,start:69.4,sub:'Includes hazardous disposal fee',accent:'#e0473a'});
  tvLook(k,{segment:'APPRAISAL 2 OF 4'});
}

// ---- Act 3: Artifact #3 - Haunted Toaster of Barnaby's Ex-Boss (76 - 110s)
function toasterIntro(k){
  k.cam({zoom:push(k,76,83,1,1.07)},()=>{
    backdrop(k,'set.banquet-ballroom');
    k.actor('n',325,745,1.28,{emotion:'deadpan',motion:'present'});
    k.actor('b',935,745,1.28,{emotion:'confident',motion:'arms-folded',flip:true});
    appraisalDesk(k,{y:475,label:'APPRAISAL 3 OF 4'});
    place(k,'prop.smart-toaster',640,485,{scale:.34,lever:1});
  });
  asset('shot.spark-shower').run(k,{start:77.2,x:640,y:405,rate:1.6,dur:5.5,color:'#7cff9b',power:.65});
  k.grade('horror',k.p(76,82,'linear')*.55);
  k.spot([[640,400,320],[325,360,210],[935,360,210]],{dark:.45});
  tvLook(k,{segment:'APPRAISAL 3 OF 4',gold:.1,vig:.5});
}

function toasterPop(k){
  const popped=k.t>83.5;
  const popU=k.p(83.5,83.95,'back');
  const u=k.p(83.4,86.6,'inOut');
  const v=k.vertigo(u,{subject:1000,from:1220,to:460});
  k.stage3d({x:640,y:355,...v,shake:k.on(83.5,84.1)?15:0},[
    {z:1850,draw:()=>k.layer({x:640,y:360,scale:3.1},()=>k.layer({x:-640,y:-360},()=>place(k,'set.heritage-portrait-curtain',640,720)))},
    {z:1220,draw:()=>{
      k.actor('b',995,945,1.82,{emotion:'nervous',motion:'surprised',from:83.5,flip:true});
      sweatBeads(k,995,310,50,{n:8,seed:31});
      k.actor('n',260,925,1.72,{emotion:'deadpan',motion:'idle'});
    }},
    {z:1000,draw:()=>{
      appraisalDesk(k,{y:505,label:''});
      if(popped){
        bossToast(k,640,mix(445,355,popU),1.12,{caption:'YOU ARE FIRED',glow:.85});
      }
      place(k,'prop.smart-toaster',640,515,{scale:.42,lever:popped?0:1});
    }}
  ]);
  if(popped){
    asset('shot.smoke-plume').run(k,{start:83.5,x:640,y:380,color:'#b8ffca',rise:210,spread:70,count:12,alpha:.45});
  }
  k.grade('horror',.48);
  tvLook(k,{segment:'UNPLUGGED APPLIANCE',gold:.08,vig:.62});
}

function toasterHaunt(k){
  const t=k.t-92;
  k.cam({zoom:1.05+.04*Math.sin(t*1.6),rot:Math.sin(t*1.9)*2.5},()=>{
    backdrop(k,'set.local-tv-stage');
    // Barnaby drawn strictly ONCE in the centre, surrounded by ghostly orbiting toast slices
    k.actor('b',640,1040,2.1,{emotion:'nervous',motion:'hands-up',from:92});
    sweatBeads(k,640,305,62,{n:10,seed:41});
    k.ghosts(k2=>{
      bossToast(k2,270+Math.sin(k2.t*2.1)*35,345+Math.cos(k2.t*2.6)*24,.95,{caption:'UNIMPRESSIVE',glow:.75,rot:-10});
      bossToast(k2,1010+Math.cos(k2.t*2.3)*35,345+Math.sin(k2.t*2.1)*24,.95,{caption:'NO TENURE',glow:.75,rot:10});
      bossToast(k2,640+Math.sin(k2.t*3)*40,205+Math.cos(k2.t*2.4)*14,.76,{caption:'TOO POSH',glow:.65,rot:Math.sin(k2.t*2)*6});
    },{count:3,gap:.09,fade:.48});
    // Floor Director Wen holding cue card on far right
    k.actor('w',1165,765,1.05,{emotion:'nervous',motion:'point-left',flip:true});
    cueCard(k,1085,175,"DON'T CRY",{s:.72,rot:5,color:'#b8221a'});
  });
  k.grade('horror',.42);
  if(k.on(92.4,95.4))k.aberration(4.5);
  tvLook(k,{segment:'PARANORMAL TOAST',gold:0,vig:.68});
}

function toasterVerdict(k){
  const slam=k.on(101.6,102.05);
  k.cam({zoom:push(k,101,110,1.02,1.08),shake:slam?14:0},()=>{
    backdrop(k,'set.banquet-ballroom');
    k.actor('n',325,745,1.28,{emotion:'warm',motion:'nod'});
    k.actor('b',930,745,1.28,{emotion:'exhausted',motion:'nervous',flip:true});
    sweatBeads(k,930,295,44,{n:7,seed:44});
    appraisalDesk(k,{y:475,label:'APPRAISAL 3 OF 4'});
    // Velvet cloth draped over the cursed toaster with eerie glow peeking beneath
    k.circle(640,440,120,k.rad(640,440,120,'#66ff9966','#66ff9900'));
    k.rr(560,368,160,114,22,k.lin(560,368,560,482,'#7c1a2a','#410c15'),{stroke:INK,width:4});
    k.line([[560,472],[720,472]],GOLD,5);
  });
  valuationBanner(k,'CURSED APPRAISAL','$6.66',{x:640,y:156,start:102.2,sub:'Please do not toast sourdough',accent:'#66e08c'});
  tvLook(k,{segment:'APPRAISAL 3 OF 4',gold:.24});
}

// ---- Act 4: Artifact #4 - "Priceless Meteorite" / 2014 Meatloaf (110 - 142s)
function meteorIntro(k){
  const thud=k.on(111.2,111.65);
  k.cam({zoom:push(k,110,118,1,1.08),shake:thud?18:0},()=>{
    backdrop(k,'set.banquet-ballroom');
    k.actor('a',325,745,1.28,{emotion:'warm',motion:'present'});
    k.actor('b',935,745,1.28,{emotion:k.t>114?'excited':'exhausted',motion:k.t>114?'triumphant':'idle',flip:true});
    appraisalDesk(k,{y:475,label:'FINAL APPRAISAL'});
    place(k,'prop.velvet-display-cushion',640,492,{scale:.45});
    const dropY=mix(260,470,k.p(110.6,111.25,'in'));
    meatloafRock(k,640,dropY,1.05,{shimmer:k.t>114?.75:0});
  });
  tvLook(k,{segment:'FINAL APPRAISAL'});
}

function meteorHype(k){
  k.cam({zoom:push(k,118,126,1.02,1.14)},()=>{
    backdrop(k,'set.marble-column-hall');
    k.godrays(640,90,{color:'#ffe89e',alpha:.35,count:11});
    asset('shot.lint-motes').run(k,{start:118,count:30,color:'#fff0b5'});
    k.actor('a',285,765,1.34,{emotion:'warm',motion:'nod'});
    k.actor('b',975,765,1.38,{emotion:'triumphant',motion:'celebrate',from:118,flip:true});
    appraisalDesk(k,{y:485,label:'CHONDRITE SPECIMEN'});
    meatloafRock(k,640,475,1.25,{shimmer:.95});
  });
  // Positioned at y=104 so it stays cleanly in upper broadcast zone, far above y >= 550 subtitles
  asset('shot.value-ticker').run(k,{
    start:118.2,y:104,label:'LIVE ESTIMATE',prefix:'$',
    steps:[[0,10000],[1.4,85000],[2.8,500000],[4.2,1200000]]
  });
  tvLook(k,{segment:'HISTORIC FIND',gold:.42});
}

function meteorReveal(k){
  const sl=k.p(126.4,128.4,'inOut');
  if(k.t<129.8){
    k.cam({zoom:push(k,126,129.8,1.08,1.16),rot:-3},()=>{
      backdrop(k,'set.heritage-portrait-curtain');
      k.actor('b',985,990,1.95,{emotion:'nervous',motion:'surprised',from:126.4,flip:true});
      sweatBeads(k,985,310,56,{n:9,seed:55});
      appraisalDesk(k,{y:495,label:''});
      meatloafRock(k,520,485,1.45,{sliced:sl,shimmer:0});
      magnifier(k,595,385,1.2,{rot:-14});
    });
    tvLook(k,{segment:'CROSS-SECTION',gold:.18,vig:.6});
    return;
  }
  // 3-way comic split reaction: Barnaby (left), Arthur (center), Wen (right) — 3 distinct characters!
  k.bg(INK);
  k.split([
    {pts:[[0,0],[440,0],[380,720],[0,720]],draw:()=>{
      backdrop(k,'set.heritage-portrait-curtain',{zoom:1.2});
      k.actor('b',210,1130,2.3,{emotion:'angry',motion:'hands-up',from:129.8});
      sweatBeads(k,210,335,60,{n:9,seed:56});
    }},
    {pts:[[440,0],[880,0],[820,720],[380,720]],draw:()=>{
      backdrop(k,'set.banquet-ballroom',{zoom:1.15});
      k.actor('a',640,960,1.85,{emotion:'warm',motion:'shrug',from:129.8});
      meatloafRock(k,640,515,.85,{sliced:1});
    }},
    {pts:[[880,0],[1280,0],[1280,720],[820,720]],draw:()=>{
      backdrop(k,'set.local-tv-stage',{zoom:1.15});
      k.actor('w',1070,960,1.85,{emotion:'nervous',motion:'surprised',from:129.8,flip:true});
      place(k,'prop.clipboard',970,485,{scale:.7,rot:32});
    }}
  ],{gap:10,color:INK});
  tvLook(k,{segment:'LIVE REACTION',gold:.15,vig:.45});
}

function meteorMeltdown(k){
  k.cam({zoom:push(k,134,142,1.02,1.16),shake:k.on(134.4,138.2)?6:0},()=>{
    backdrop(k,'set.banquet-ballroom');
    k.actor('b',640,860,1.62,{emotion:'angry',motion:k.t>138?'hands-up':'argue',from:k.t>138?138:134});
    sweatBeads(k,640,300,52,{n:11,seed:61});
    appraisalDesk(k,{y:475,label:'TREASURES IN YOUR ATTIC'});
    // Horrifying lineup of all 4 artifacts across the appraisal desk
    mingTub(k,225,470,.72);
    rubberChicken(k,455,468,.7,{rot:-8});
    bossToast(k,835,382,.64,{caption:'FIRED',glow:.6});
    place(k,'prop.smart-toaster',835,482,{scale:.24,lever:0});
    meatloafRock(k,1055,472,.72,{sliced:1});
  });
  valuationBanner(k,'REVISED ESTIMATE','$1,200,000',{x:955,y:186,start:134.6,sub:'Biohazard disposal recommended',revised:'BIOHAZARD $0',accent:'#d93228'});
  tvLook(k,{segment:'TECHNICAL DIFFICULTIES',gold:.18,vig:.58});
}

// ---- Act 5: Ratings Twist, Credits & Post-Credits Sting (142 - 165s) ------
function finale(k){
  const pivot=k.t>146.2;
  k.cam({zoom:push(k,142,150,1,1.08)},()=>{
    backdrop(k,'set.hall-from-the-stage');
    place(k,'prop.camera-lens',145,515,{scale:.75});
    k.actor('w',355,755,1.28,{emotion:'excited',motion:'celebrate',from:142});
    cueCard(k,355,215,'RATINGS x3!',{s:.86,rot:-5,color:'#1a6e38'});
    k.actor('b',845,755,1.34,{emotion:pivot?'triumphant':'exhausted',motion:pivot?'present':'shrug',from:pivot?146.2:142,flip:true});
    appraisalDesk(k,{y:485,label:'SEASON RENEWED'});
    place(k,'prop.gravy-boat',620,478,{scale:.7});
  });
  asset('shot.confetti-rain').run(k,{start:142.4,count:48});
  tvLook(k,{segment:'RECORD RATINGS',gold:.38,vig:.4});
}

function creditsSeq(k){
  k.cam({zoom:push(k,150,159,1,1.06)},()=>{
    backdrop(k,'set.heritage-portrait-curtain');
    asset('shot.lint-motes').run(k,{start:150,count:26,color:'#ffe49c'});
    // Museum-lit pedestals displaying the 4 absurd artifacts like masterpieces
    const pedX=[230,505,775,1050];
    for(const px of pedX)place(k,'prop.museum-plinth',px,540,{scale:.46});
    mingTub(k,pedX[0],448,.62,{glow:.4});
    rubberChicken(k,pedX[1],446,.56,{rot:-6});
    bossToast(k,pedX[2],366,.56,{caption:'UNIMPRESSIVE',glow:.55});
    place(k,'prop.smart-toaster',pedX[2],458,{scale:.24,lever:0});
    meatloafRock(k,pedX[3],450,.6,{sliced:1});
    // Dark lower band below pedestals so subtitles stay clean
    k.rect(0,540,1280,180,'#140a07');
  });
  asset('shot.card-credits').run(k,{
    start:150.1,hold:2.2,y:175,color:CREAM,
    rows:[
      'APPRAISAL NIGHTMARE',
      'Barnaby · Mabel · Greg',
      'Nora · Arthur · Wen',
      'A RizzTV Original · Satire'
    ]
  });
  tvLook(k,{bug:false,gold:.32,vig:.48});
}

function postCredits(k){
  const pop=k.t>159.6;
  const popU=k.p(159.6,160.0,'back');
  const scene=k2=>{
    backdrop(k2,'set.banquet-ballroom');
    k2.actor('n',340,760,1.32,{emotion:'warm',motion:'present'});
    appraisalDesk(k2,{y:475,label:''});
    if(pop){
      bossToast(k2,640,mix(445,355,popU),1.1,{caption:'STILL FIRED',glow:.85});
    }
    place(k2,'prop.smart-toaster',640,488,{scale:.38,lever:pop?0:1});
    tvLook(k2,{segment:'OFF AIR',live:false,gold:.22,vig:.55});
  };
  if(k.t<161.6){
    scene(k);
    if(pop)asset('shot.smoke-plume').run(k,{start:159.6,x:640,y:370,color:'#b8ffca',rise:180,spread:60,count:10,alpha:.4});
  }else{
    asset('shot.end-iris').run(k,{
      start:161.6,x:640,y:340,close:.8,
      title:'THE END',sub:'Next week: haunted chairs.',
      scene
    });
  }
}

const SHOTS=[
  [0,coldOpen],[6,crowdReveal],[10.5,titleSeq],
  [18,tubIntro],[24,tubInspect],[31,tubCompare],[38,tubVerdict],
  [46,chickenIntro],[53,chickenClose],[60,chickenFlashback],[68,chickenVerdict],
  [76,toasterIntro],[83,toasterPop],[92,toasterHaunt],[101,toasterVerdict],
  [110,meteorIntro],[118,meteorHype],[126,meteorReveal],[134,meteorMeltdown],
  [142,finale],[150,creditsSeq],[159,postCredits]
];

export default defineFilm({
  id:'antique-roadshow-scam',
  title:'APPRAISAL NIGHTMARE',
  tagline:'Treasures in Your Attic. Live. Regrettably.',
  seconds:165,
  cast:{
    b:person('character.mr-vellum','Barnaby Finch'),
    m:person('character.grandma','Mabel Pottle'),
    g:person('character.gord','Greg Bunting'),
    n:person('character.linda','Nora Kettle'),
    a:person('character.grandad','Arthur Crumble'),
    w:person('character.wen','Wen (Floor Dir.)')
  },
  lines:[
    // Cold open
    {from:0.1,to:3.35,who:'b',text:'Good afternoon! Barnaby Finch, live from Millbrook.'},
    {from:3.5,to:5.9,who:'b',text:'Today: Ming porcelain. Royal blades.'},
    {from:6.4,to:10.3,who:'w',text:'Barnaby, forty locals are outside. Zero vases. All vibes.'},
    // Artifact 1: 1994 BurpSeal tub
    {from:18.2,to:21.4,who:'m',text:"Uncle's pantry find. Definitely Ming Dynasty."},
    {from:21.6,to:24.0,who:'b',text:'Madam, that is orange plastic.'},
    {from:24.2,to:27.5,who:'m',text:'Notice the imperial red patina. Royal soup.'},
    {from:27.7,to:30.9,who:'b',text:'That is 1994 spaghetti stain, Mabel.'},
    {from:31.2,to:34.9,who:'m',text:"My cousin's bridge club said two hundred thousand, minimum."},
    {from:35.1,to:37.9,who:'b',text:"Does your cousin's bridge club have eyes?"},
    {from:38.4,to:42.2,who:'b',text:'Ahem... a rare mid-nineties polymer vessel. Worth one dollar.'},
    {from:42.5,to:45.7,who:'m',text:"I knew it! I'm buying a boat, Barnaby!"},
    // Artifact 2: Chewed rubber chicken signed by Dave
    {from:46.4,to:50.1,who:'g',text:'Barnaby, brace yourself. Signed by a legend named Dave.'},
    {from:50.4,to:52.8,who:'b',text:'Dave who? A monarch? A painter?'},
    {from:53.2,to:56.7,who:'g',text:'No, Dave from the bowling alley. Great left hook.'},
    {from:56.9,to:59.9,who:'b',text:'And the tooth marks across its throat?'},
    {from:60.4,to:64.0,who:'g',text:'My terrier Biscuit authenticated it with his molars.'},
    {from:64.3,to:67.7,who:'b',text:'That is not provenance, Greg. That is dental damage.'},
    {from:68.4,to:72.2,who:'b',text:'At auction, this would fetch... minus four dollars.'},
    {from:72.5,to:75.7,who:'g',text:"Hear that, Biscuit? We're in the antiques game!"},
    // Artifact 3: Haunted toaster
    {from:76.2,to:79.9,who:'n',text:'This toaster is unplugged, Barnaby. Yet it toasts.'},
    {from:80.1,to:82.9,who:'b',text:'Nonsense. Cheap TV showmanship.'},
    {from:83.5,to:87.2,who:'b',text:'Good heavens... that is Reginald Crump. My former curator.'},
    {from:87.5,to:91.6,who:'n',text:'It only burns his face. Always disappointed. Even on sourdough.'},
    {from:92.3,to:96.4,who:'b',text:"He fired me from the Royal Museum for calling a bowl 'saucy'!"},
    {from:96.7,to:100.7,who:'n',text:'Should I butter his forehead, or does that lower the value?'},
    {from:101.3,to:105.6,who:'b',text:'Value: six dollars and sixty-six cents. Please unplug its soul.'},
    {from:105.9,to:109.5,who:'n',text:"Lovely! I'll keep it right next to my bed."},
    // Artifact 4: 12-year-old meatloaf "meteorite"
    {from:110.4,to:114.2,who:'a',text:'At last, a real treasure! A meteorite from deep space.'},
    {from:114.4,to:117.9,who:'b',text:'Dense! Dark! Forged in space! My career is saved!'},
    {from:118.3,to:122.0,who:'b',text:'A museum-grade chondrite! Easily one point two million!'},
    {from:122.2,to:125.8,who:'a',text:'Fell right out of my basement chest freezer.'},
    {from:126.3,to:129.9,who:'b',text:'Wait... meteorites do not contain petrified garden peas.'},
    {from:130.2,to:133.8,who:'a',text:"Oh! That's my 2014 Thanksgiving meatloaf. Still firm!"},
    {from:134.3,to:138.3,who:'b',text:"A plastic tub! Dave's chicken! Haunted toast! Twelve-year meatloaf!"},
    {from:138.6,to:141.7,who:'b',text:'I went to Oxford for this! Cut to commercials!'},
    // Finale & post-credits
    {from:142.2,to:146.1,who:'w',text:"Barnaby, don't leave! Viewership just tripled! We're trending!"},
    {from:146.3,to:149.9,who:'b',text:'Tripled? ...Well then. Bring out the haunted chairs!'},
    {from:150.5,to:154.2,who:'b',text:'Join us next week on Treasures in Your Attic!'},
    {from:159.2,to:162.4,who:'n',text:"Ooh, extra crispy. Easily seven dollars."}
  ],
  draw(k){
    k.captionStyle={y:654,size:30,bg:'#180e0ae8',fill:CREAM,accent:GOLD};
    let shot=SHOTS[0][1];
    for(const [at,fn] of SHOTS)if(k.t>=at)shot=fn;
    shot(k);
  },
  sound(s){
    const m=(id,from,to,gain=.46)=>s.music(asset('music.'+id).tune,{from,to,gain});
    const fxCue=(id,at,opts)=>asset('sound.'+id).cue(s,at,opts);

    // Continuous room ambience beds spanning the entire 0..165s broadcast so no silent gaps occur
    s.bed('amb_banquet_hall',0,76,.18);
    s.bed('amb_studio_room',76,165,.18);

    // Act 0: Cold open & title fanfare (0 - 18s)
    m('documentary-wonder',0,6,.5);
    s.q('commercial_whoosh_in',6.1,{gain:.4});
    fxCue('crowd-arrival',6.2);
    m('caper-stroll',6.2,10.5,.45);
    m('epic-cathedral',10.5,18,.52);
    s.q('fabric_rustle',10.6,{gain:.45});
    s.q('crowd_applause_small',11.2,{gain:.32});
    s.q('music_comedy_punctuation',15.7,{gain:.45});

    // Act 1: 1994 BurpSeal tub (18 - 46s)
    m('organ-intermission',18,31,.42);
    s.q('cup_set_down',18.3,{gain:.4,rate:.85});
    s.q('commercial_sparkle',24.2,{gain:.25,rate:.8});
    s.q('music_suspense_stab',27.7,{gain:.4});
    m('gameshow-thinking',31,38,.45);
    s.q('whoosh_fast',31.0,{gain:.35});
    m('lounge-airline',38,46,.42);
    fxCue('product-reveal',40.2);
    s.q('crowd_applause_small',42.6,{gain:.3});

    // Act 2: Rubber chicken signed by Dave (46 - 76s)
    s.q('commercial_whoosh_in',46.1,{gain:.38});
    m('caper-stroll',46.2,60,.45);
    s.q('goose_honk',57.25,{gain:.55,rate:1.55});
    s.q('crowd_laugh',57.9,{gain:.35});
    m('jingle-infomercial',60,68,.42);
    s.q('radio_squelch',60.05,{gain:.35});
    s.q('paper_tear',62.0,{gain:.3,rate:1.2});
    m('gameshow-thinking',68,76,.42);
    fxCue('sitcom-fail',69.4);
    s.q('goose_honk',72.8,{gain:.42,rate:1.65});

    // Act 3: Haunted toaster (76 - 110s)
    m('horror-creep',76,83.4,.5);
    fxCue('haunted-house',76.6);
    s.q('sparkler_fizzle',77.4,{gain:.35});
    fxCue('jump-scare',83.5);
    s.q('microwave_ding',83.55,{gain:.55,rate:.85});
    m('horror-music-box',83.6,92,.52);
    m('panic-strings',92,101,.52);
    s.q('whoosh_slow',93.0,{gain:.32});
    s.q('whoosh_slow',96.5,{gain:.32});
    m('horror-creep',101,110,.46);
    s.q('impact_thud',101.6,{gain:.52});
    fxCue('stamp-approval',102.2);

    // Act 4: Meteorite / 12-year-old meatloaf (110 - 142s)
    m('documentary-wonder',110,118,.48);
    s.q('impact_boom',111.2,{gain:.55});
    m('epic-cathedral',118,126,.54);
    fxCue('drum-roll-reveal',118.2);
    for(const t of [119.6,121.0,122.4])s.q('gameshow_correct',t,{gain:.35});
    fxCue('record-scratch-stop',126.05);
    m('gameshow-thinking',126.2,134,.44);
    s.q('paper_tear',126.6,{gain:.4,rate:.75});
    s.q('crowd_gasp',129.8,{gain:.45});
    m('panic-strings',134,142,.52);
    fxCue('sitcom-fail',134.6);
    s.q('crowd_groan',135.4,{gain:.4});

    // Act 5: Finale, credits & post-credits sting (142 - 165s, full continuous audio to 165.0s)
    m('warm-resolution',142,150,.52);
    fxCue('crowd-ovation',142.4);
    fxCue('paparazzi',146.5);
    m('organ-intermission',150,159.2,.5);
    m('lounge-airline',159,165,.48);
    s.q('microwave_ding',159.6,{gain:.58,rate:.9});
    fxCue('rimshot-button',161.6);
    s.q('commercial_sparkle',162.8,{gain:.38});
  }
});
