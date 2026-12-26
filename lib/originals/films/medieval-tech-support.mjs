// YE OLDE HELPDESK: Royal Castle Helpdesk, 1348 — one wizard-intern, three impossible tickets, one polite dragon.
import {defineFilm,ease,clamp,mix,rnd} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import {
  castleHelpdeskSet,oakCounter,wizardHat,knightHelm,royalCrown,
  ribbonScroll,phishingScroll,carrierPigeon,politeDragon,
  passStoneKeypad,drawbridgeMoat,disclosureBadge
} from './medieval-tech-support-art.mjs';

const PARCH='#f4e6c6',GOLD='#f2c14e',CRIMSON='#b52b2b',INK='#1f1916';
const CAP={fill:'#fff8e7',accent:GOLD,bg:'#1b1410dc',size:31,y:652};
const run=(k,id,opts)=>asset(id).run(k,opts);

// Timed non-overlapping subtitles (every line satisfies to-from >= 0.6 + text.length/20).
const lines=[
  [1.0,4.4,null,'Anno Domini 1348. The dark ages of technical support.'],
  [5.4,9.8,'aldous','Royal Helpdesk, Aldous speaking. Have ye relit the candle?'],
  [19.0,23.2,'reginald','Wizard! My royal scroll is frozen. Dark sorcery hath locked it!'],
  [23.8,26.6,'aldous','May I inspect it, Sir Reginald?'],
  [27.2,31.6,'reginald','I struck it with my broadsword twice. Still it will not unroll.'],
  [32.2,36.2,'aldous','Sir... there is a red silk ribbon tied around the middle.'],
  [36.8,40.0,'reginald','Aye! An unbreakable crimson ward!'],
  [40.6,44.6,'aldous','Observe. I pull the loose end. Your turnip list is restored.'],
  [45.4,48.8,'reginald','By the saints! Truly thou art a grand sorcerer!'],
  [49.1,51.9,'aldous','Please fill out the parchment survey.'],
  [53.0,57.4,'isolde','Aldous! A faraway duke hath gifted me ten thousand gold florins!'],
  [58.0,61.6,'aldous','Lady Isolde, did that arrive by suspicious carrier pigeon?'],
  [62.2,66.6,'isolde','He wore a velvet cap! He only asked for my crest and one sheep.'],
  [67.2,71.6,'aldous','Do NOT break the wax seal. That is a classic pigeon-phishing scam.'],
  [72.2,76.4,'isolde','Too late! I broke six seals. Why are there forty pigeons here?!'],
  [76.8,81.0,'aldous','Every seal you break subscribes the castle to another newsletter!'],
  [81.3,83.8,'isolde','Oh, look — half-price catapults!'],
  [84.4,88.4,'aldous','Installing an iron window grate. We call it a fire-wall.'],
  [89.0,91.8,'isolde','Splendid! Expecting my florins by Tuesday.'],
  [93.0,97.2,'king','Code Red! The drawbridge is locked and a dragon is in the moat!'],
  [97.4,101.4,'aldous','Your Majesty, did you forget your drawbridge password again?'],
  [102.0,106.2,'Barnaby','Terribly sorry to interrupt! Take your time. I brought tea.'],
  [106.8,110.0,'king','Hear that?! Sinister politeness! Lower the bridge!'],
  [110.8,114.8,'king','I tried sword123! It hath been sword123 since the last siege!'],
  [115.4,119.8,'aldous','Royal policy required one uppercase Roman numeral and a rune.'],
  [120.4,123.2,'king','This is tyranny! I am the King!'],
  [124.0,128.2,'aldous','Sire, you wrote it on parchment taped under your welcome mat.'],
  [128.8,132.2,'king','Ah! Sword-one-two-three-exclamation-point. Brilliant.'],
  [132.4,135.9,'Barnaby','Splendid! Lovely drawbridge craftsmanship, by the way.'],
  [136.6,140.4,'aldous','Now serving ticket four. How may the Royal Helpdesk help?'],
  [140.8,145.4,'Barnaby','My crystal ball is stuck in portrait mode. I already restarted it.'],
  [145.8,149.8,'aldous','You already restarted it? Bless your scales. Come right in.'],
  [160.6,164.6,'reginald','Double-knotted! No sorcerer shall breach my turnip list!']
].map(([from,to,who,text])=>({from,to,who,text}));

const mouth=(k,who)=>lines.some(l=>l.who===who&&k.t>=l.from&&k.t<l.to)?.45+.45*Math.sin(k.t*19):0;

// ---- cast helpers (rig + medieval wearables) ----
function drawAldous(k,x,y,s,o={}){
  k.actor('aldous',x,y,s,o);
  place(k,'creature.headset',x,y,{scale:s,dy:-4});
  wizardHat(k,x,y,s,{dy:-8,flip:o.flip});
}
function drawReginald(k,x,y,s,o={}){
  place(k,'creature.red-cape',x,y,{scale:s});
  k.actor('reginald',x,y,s,o);
  knightHelm(k,x,y,s,{dy:-6,flip:o.flip});
}
function drawIsolde(k,x,y,s,o={}){
  k.actor('isolde',x,y,s,o);
  place(k,'creature.flower-crown',x,y,{scale:s,dy:-10});
}
function drawKing(k,x,y,s,o={}){
  place(k,'creature.red-cape',x,y,{scale:s});
  k.actor('king',x,y,s,o);
  royalCrown(k,x,y,s,{dy:-6});
}

// ---- 0.0 - 10.5s: Cold Open ----
function shotColdOpen(k){
  if(k.t<5.2){
    const u=k.p(0,5.2,'inOut');
    k.stage3d({x:mix(610,640,u),y:mix(350,365,u),z:mix(-110,130,u),lens:980,focus:1000,aperture:8},[
      {z:1700,draw:()=>k.layer({x:640,y:360,scale:1.9},()=>k.layer({x:-640,y:-360},()=>place(k,'set.storybook-castle',640,720)))},
      {z:1080,draw:()=>{
        place(k,'creature.castle-guard',340,510,{scale:.75,halberd:true});
        place(k,'creature.castle-guard',935,510,{scale:.75,halberd:true,flip:true});
        politeDragon(k,960,515,.68,{flip:true,teacup:true,ticket:true});
      }},
      {z:960,draw:()=>drawbridgeMoat(k,{lower:0})}
    ]);
    place(k,'prop.parchment-banner',640,92,{scale:1.0,text:'ANNO DOMINI 1348 · ROYAL CASTLE',w:520,h:54});
    k.grade('golden',.32);
    k.vignette(.35);
  }else{
    const u=k.p(5.2,10.5,'inOut');
    k.cam({x:640,y:355,zoom:mix(1.0,1.08,u)},()=>{
      castleHelpdeskSet(k,{ticket:'001'});
      drawAldous(k,640,610,1.08,{motion:'think',from:5.2,emotion:'neutral',gaze:'camera'});
      oakCounter(k,{x:640,y:530,crystalText:'WAIT: 4'});
      place(k,'prop.steaming-mug',485,505,{scale:.75});
      place(k,'prop.terms-parchment',840,505,{scale:.42,len:1,title:'TICKETS'});
    });
    k.grade('golden',.25);
    k.vignette(.35);
  }
}

// ---- 10.5 - 18.0s: Illuminated Manuscript Title Sequence ----
function shotTitle(k){
  const u=k.t-10.5;
  place(k,'set.manuscript-page',640,720,{painted:false});
  k.rays(640,340,'#f2c14e22',{count:16,speed:.02});
  // Manuscript marginalia creatures!
  place(k,'creature.goose-parchment',195,500,{scale:.85,shock:clamp((u-2.2)*1.5)});
  place(k,'creature.snail',1090,515,{scale:.95,flip:true});
  const slam=(text,y,size,at,fill=CRIMSON)=>{
    if(u<at)return;
    const e=ease.expoOut(clamp((u-at)/.42));
    k.layer({x:640,y,scale:mix(2.2,1,e)},()=>{
      k.text(text,4,6,{size,font:'Anton',weight:400,fill:'#3b241666',quiet:true});
      k.text(text,0,0,{size,font:'Anton',weight:400,fill,stroke:INK,width:7,max:1100});
    });
  };
  k.cam({shake:[.3,1.1].reduce((a,s)=>a+(u>=s&&u<s+.35?12*(1-(u-s)/.35):0),0)},()=>{
    k.text('ROYAL CASTLE IT DEPARTMENT PRESENTS',640,125,{size:26,font:'Lora',weight:700,fill:'#5a3d24',alpha:k.p(10.8,11.4)});
    slam('YE OLDE',265,148,.3,CRIMSON);
    slam('HELPDESK',415,156,1.1,GOLD);
    k.text('Ticket Queue of the Realm · Est. 1348',640,486,{size:30,font:'Lora',italic:true,weight:700,fill:INK,alpha:k.p(12.6,13.4)});
  });
  k.vignette(.3);
}

// ---- 18.0 - 52.0s: Ticket #001 — Sir Reginald's "Enchanted" Scroll ----
function shotTicket1(k){
  if(k.t<26.8){
    // Two-shot at the desk as Reginald slams down his scroll
    const shake=k.on(19.2,19.7)?10*(1-k.p(19.2,19.7)):0;
    k.cam({x:640,y:355,zoom:mix(1.0,1.06,k.p(18,26.8)),shake},()=>{
      castleHelpdeskSet(k,{ticket:'001'});
      drawAldous(k,465,610,1.04,{motion:'skeptical',from:23.8,emotion:'neutral',gaze:'right'});
      drawReginald(k,835,615,1.06,{motion:'argue',from:19.0,emotion:'concerned',gaze:'left',flip:true});
      oakCounter(k,{x:640,y:535,crystalText:'TKT #001'});
      ribbonScroll(k,660,485,.42,{open:0,ribbonPull:0});
      place(k,'prop.steaming-mug',415,508,{scale:.7});
    });
    run(k,'shot.character-card',{start:18.4,name:'SIR REGINALD',role:'Chief Knight of the Realm',color:CRIMSON,side:'right',y:118});
    k.vignette(.32);
  }else if(k.t<36.5){
    // Dramatic insert close-up of the "cursed" scroll with a huge red bow
    const z=mix(1.0,1.15,k.p(26.8,36.5,'inOut'));
    k.bg('#2a1d15');
    k.cam({x:640,y:330,zoom:z},()=>{
      k.rr(120,60,1040,460,20,'#5e3920',{stroke:INK,width:6});
      ribbonScroll(k,640,285,1.22,{open:0,ribbonPull:0});
      place(k,'prop.paper-scroll',240,445,{scale:.75,rot:-18});
      place(k,'prop.manual-book',1020,445,{scale:.7});
    });
    k.godrays(640,60,{alpha:.24,color:'#ffd89b'});
    k.grade('golden',.3);
    k.vignette(.42);
  }else if(k.t<44.8){
    // The grand untying: zoom reveal of the turnip grocery list
    const pull=k.p(39.8,41.0,'out');
    const unroll=k.p(40.6,42.2,'expoOut');
    k.bg('#261a14');
    k.cam({x:640,y:320,zoom:mix(1.02,1.1,unroll)},()=>{
      k.rr(120,55,1040,470,20,'#5e3920',{stroke:INK,width:6});
      ribbonScroll(k,640,285,1.08,{open:unroll,ribbonPull:pull});
    });
    if(k.t>41.8){
      k.godrays(640,120,{alpha:.35*unroll,color:'#ffe999'});
      k.flare(640,280,{color:'#ffd23f',alpha:.45*(1-k.p(42.2,44.2)),width:680});
      run(k,'shot.spark-shower',{start:41.8,x:640,y:285,rate:5,dur:1.5,color:GOLD,power:240});
    }
    k.vignette(.38);
  }else{
    // Reginald awestruck, Aldous stamps ticket RESOLVED
    k.cam({x:640,y:355,zoom:1.04},()=>{
      castleHelpdeskSet(k,{ticket:'001'});
      drawAldous(k,465,610,1.04,{motion:'present',from:49.0,emotion:'neutral',gaze:'right'});
      drawReginald(k,835,615,1.06,{motion:'celebrate',from:45.4,emotion:'excited',gaze:'left',flip:true});
      oakCounter(k,{x:640,y:535,crystalText:'RESOLVED',crystalColor:'#4ade80'});
      place(k,'prop.stamped-form',640,502,{scale:.62});
      if(k.t>48.4)place(k,'prop.declare-stamp',685,485-ease.back(1-k.p(48.4,48.9))*45,{scale:.75});
    });
    k.grade('golden',.25);
    k.vignette(.32);
  }
}

// ---- 52.0 - 92.0s: Ticket #002 — Lady Isolde & Carrier-Pigeon Phishing Storm ----
function shotTicket2(k){
  if(k.t<61.8){
    // Isolde arrives with a suspicious pigeon fluttering in
    castleHelpdeskSet(k,{ticket:'002'});
    drawAldous(k,455,610,1.04,{motion:'concerned',from:58.0,emotion:'neutral',gaze:'right'});
    drawIsolde(k,845,610,1.04,{motion:'celebrate',from:53.0,emotion:'excited',gaze:'left',flip:true});
    oakCounter(k,{x:640,y:535,crystalText:'TKT #002'});
    const px=mix(140,680,k.p(53.2,59.0,'out'));
    carrierPigeon(k,px,240+Math.sin(k.t*5)*18,1.05,{flap:1});
    run(k,'shot.character-card',{start:52.6,name:'LADY ISOLDE',role:'Countess of Clicking Everything',color:GOLD,side:'right',y:118});
    k.vignette(.32);
  }else if(k.t<72.0){
    // Insert close-up of the phishing letter with spinning gold florins!
    const broken=k.p(70.5,71.4,'out');
    k.bg('#2a1d15');
    k.rays(640,300,'#f2c14e1a',{count:14,speed:.03});
    phishingScroll(k,640,285,1.12,{broken});
    place(k,'prop.gold-coin',205,205,{scale:1.15,turn:k.t*2.4});
    place(k,'prop.gold-coin',1075,205,{scale:1.15,turn:k.t*2.4+1.2});
    place(k,'prop.gold-coin',235,380,{scale:.85,turn:k.t*3.1});
    place(k,'prop.gold-coin',1045,380,{scale:.85,turn:k.t*3.1+.7});
    k.grade('golden',.28);
    k.vignette(.38);
  }else if(k.t<83.8){
    // SHOWSTOPPER #1: Carrier-Pigeon Popup Storm!
    const shake=k.on(72.0,83.4)?5:0;
    k.cam({x:640,y:360,zoom:1.0,shake},()=>{
      castleHelpdeskSet(k,{ticket:'002',alert:.45});
      drawAldous(k,430,615,1.04,{motion:'hands-up',from:72.4,emotion:'concerned',gaze:'camera'});
      drawIsolde(k,885,615,1.04,{motion:'surprised',from:72.2,emotion:'excited',gaze:'left',flip:true});
      oakCounter(k,{x:640,y:540,crystalText:'SPAM!!',crystalColor:'#f87171'});
      // Flock of bandit carrier pigeons swooping across
      for(let i=0;i<9;i++){
        const sp=.55+rnd(i,7)*.5;
        const px=((k.t-72)*240*sp+i*190)%1560-140;
        const py=120+rnd(i,9)*270+Math.sin(k.t*7+i)*22;
        carrierPigeon(k,px,py,.72+rnd(i,3)*.32,{flap:i*1.7,bandit:i%2===0});
      }
      // Medieval desktop popup storm!
      run(k,'shot.popup-storm',{
        start:73.2,count:8,title:'PIGEON MAIL',button:'SEND 1 SHEEP',seed:1348,
        messages:[
          '10,000 FLORINS!',
          'CART WARRANTY!',
          'CHEAP CATAPULTS!',
          'FREE TONIC!'
        ]
      });
    });
    k.vignette(.4);
  }else{
    // Aldous slams down the iron window "FIRE-WALL" grate!
    const grate=k.p(84.4,85.3,'expoOut');
    const shake=k.on(85.2,85.6)?12*(1-k.p(85.2,85.6)):0;
    k.cam({x:640,y:355,zoom:1.02,shake},()=>{
      castleHelpdeskSet(k,{ticket:'002',grate});
      drawAldous(k,465,610,1.04,{motion:'point',from:84.4,emotion:'confident',gaze:'left'});
      drawIsolde(k,845,610,1.04,{motion:'nod',from:89.0,emotion:'warm',gaze:'left',flip:true});
      oakCounter(k,{x:640,y:535,crystalText:'BLOCKED',crystalColor:'#4ade80'});
      place(k,'prop.manual-book',640,498,{scale:.7});
      // One stubborn pigeon bouncing off the iron grate
      const bx=mix(140,210,Math.abs(Math.sin((k.t-85)*3)));
      if(k.t>85.2)carrierPigeon(k,bx,220,.85,{flip:false,bandit:true});
    });
    k.vignette(.32);
  }
}

// ---- 92.0 - 136.0s: Ticket #003 (Climax) — King's Drawbridge Password & Polite Dragon ----
function shotTicket3(k){
  if(k.t<101.6){
    // King Roderick storms into the helpdesk under Code Red
    const shake=k.on(92.4,93.1)?10*(1-k.p(92.4,93.1)):0;
    k.cam({x:640,y:355,zoom:mix(1.0,1.08,k.p(92,101.6)),shake},()=>{
      castleHelpdeskSet(k,{ticket:'003',alert:.85,grate:1});
      drawAldous(k,450,610,1.04,{motion:'skeptical',from:97.8,emotion:'neutral',gaze:'right'});
      drawKing(k,845,610,1.06,{motion:'argue',from:93.0,emotion:'impatient',gaze:'left',flip:true});
      oakCounter(k,{x:640,y:535,crystalText:'LOCKED!',crystalColor:'#f87171'});
    });
    run(k,'shot.character-card',{start:92.6,name:'KING RODERICK IV',role:'Monarch Who Forgets Passwords',color:GOLD,side:'right',y:118});
    k.vignette(.38);
  }else if(k.t<110.4){
    // Exterior cut to the moat: Barnaby the Polite Dragon sipping chamomile tea!
    k.stage3d({x:640,y:355,z:mix(-40,60,k.p(101.6,110.4,'inOut')),lens:980,focus:1000,aperture:6},[
      {z:1650,draw:()=>k.layer({x:640,y:360,scale:1.8},()=>k.layer({x:-640,y:-360},()=>place(k,'set.storybook-castle',640,720)))},
      {z:1040,draw:()=>{
        drawKing(k,1085,540,.88,{motion:'point-left',from:106.8,emotion:'impatient',gaze:'left',flip:true});
        place(k,'creature.castle-guard',1195,520,.72,{halberd:true,flip:true});
        politeDragon(k,500,490,1.15,{mouth:mouth(k,'Barnaby'),teacup:true,ticket:true});
        run(k,'shot.smoke-plume',{start:101.6,x:590,y:390,color:'#ffffff',rise:60,spread:18,count:5,alpha:.45});
      }},
      {z:960,draw:()=>drawbridgeMoat(k,{lower:0})}
    ]);
    k.grade('golden',.22);
    k.vignette(.35);
  }else if(k.t<123.5){
    // SHOWSTOPPER #2: Vertigo Dolly-Zoom on the Drawbridge PASS-STONE Keypad!
    const u=k.p(110.4,123.5,'inOut');
    const attempt=k.t<113.4?0:k.t<116.8?1:2;
    const typed=attempt===0?'SWORD123':attempt===1?'KING1':'SWORD123';
    const status=attempt===0?'WRONG! NEED 1 RUNE':attempt===1?'TOO SHORT (MIN 8)':'LOCKED! 1 TRY LEFT';
    const errShake=(k.on(111.8,112.2)||k.on(115.2,115.6)||k.on(119.6,120.0))?10:0;
    k.stage3d({...k.vertigo(u,{subject:1000,from:1050,to:560}),x:640,y:310,shake:errShake},[
      {z:1800,draw:()=>k.layer({x:640,y:360,scale:3.0},()=>k.layer({x:-640,y:-360},()=>place(k,'set.storybook-castle',640,720)))},
      {z:1000,draw:()=>passStoneKeypad(k,640,285,1.08,{typed,status,error:1})}
    ]);
    if(k.on(111.8,113.0)||k.on(119.6,121.0)){
      run(k,'shot.spark-shower',{start:k.t<115?111.8:119.6,x:640,y:240,rate:6,dur:1.1,color:'#f87171',power:220});
    }
    k.grade('cold',.22);
    k.vignette(.45);
  }else{
    // Aldous lifts the welcome mat, enters SWORD123!, and the drawbridge lowers!
    const lower=k.p(130.6,134.8,'inOut');
    k.stage3d({x:640,y:355,z:mix(50,-30,lower),lens:980,focus:1000,aperture:4},[
      {z:1650,draw:()=>k.layer({x:640,y:360,scale:1.8},()=>k.layer({x:-640,y:-360},()=>place(k,'set.storybook-castle',640,720)))},
      {z:1040,draw:()=>{
        drawAldous(k,995,535,.86,{motion:'present',from:124.0,emotion:'confident',gaze:'right'});
        drawKing(k,1125,540,.88,{motion:'celebrate',from:128.8,emotion:'excited',gaze:'left',flip:true});
        place(k,'prop.big-key',950,435,{scale:.65,rot:-20});
        // Sticky-note parchment reveal under welcome mat
        if(k.t<130.6){
          k.layer({x:840,y:270,scale:ease.back(k.p(124.2,125.0))},()=>{
            k.rr(-135,-58,270,116,10,PARCH,{stroke:INK,width:4});
            k.text('UNDER ROYAL MAT:',0,-22,{size:16,weight:800,fill:CRIMSON,small:true,quiet:true});
            k.text('SWORD123!',0,22,{size:32,font:'DejaVu Sans Mono',weight:800,fill:INK,quiet:true});
          });
        }
        politeDragon(k,420,490,1.08,{mouth:mouth(k,'Barnaby'),teacup:true,ticket:true});
      }},
      {z:960,draw:()=>drawbridgeMoat(k,{lower})}
    ]);
    if(lower>.1){
      k.godrays(640,-40,{alpha:.32*lower,color:'#ffe78a'});
    }
    k.grade('golden',.35);
    k.vignette(.3);
  }
}

// ---- 136.0 - 150.0s: Resolution — Ticket #004 (Barnaby) ----
function shotResolution(k){
  const u=k.p(136.0,150.0,'inOut');
  k.cam({x:640,y:355,zoom:mix(1.0,1.05,u)},()=>{
    castleHelpdeskSet(k,{ticket:'004',grate:1});
    // Barnaby politely pokes through the grand gothic archway!
    politeDragon(k,975,470,1.08,{flip:true,mouth:mouth(k,'Barnaby'),teacup:false,ticket:true});
    drawAldous(k,465,610,1.06,{motion:'warm',from:146.8,emotion:'warm',gaze:'right'});
    oakCounter(k,{x:640,y:535,crystalText:'TKT #004',crystalColor:'#4ade80'});
    place(k,'prop.steaming-mug',495,508,{scale:.75});
    place(k,'prop.stamped-form',640,502,{scale:.58});
  });
  k.grade('golden',.3);
  k.vignette(.3);
}

// ---- 150.0 - 160.0s: Illuminated Credits Card ----
function shotCredits(k){
  const u=k.t-150.0;
  place(k,'set.manuscript-page',640,720,{painted:false});
  place(k,'creature.goose-parchment',175,515,{scale:.75});
  place(k,'creature.snail',1105,525,{scale:.85,flip:true});
  k.rr(240,86,800,536,18,'#fbf2dcee',{stroke:GOLD,width:6});
  k.rr(256,102,768,504,12,null,{stroke:CRIMSON,width:2.5});
  const a=k.p(150.2,151.0)*(1-k.p(159.1,159.9));
  k.layer({alpha:a},()=>{
    k.text('YE OLDE HELPDESK',640,174,{size:62,font:'Anton',weight:400,fill:CRIMSON,stroke:INK,width:4});
    k.text('A RizzTV Original Workplace Comedy · Est. 1348',640,218,{size:23,font:'Lora',italic:true,weight:700,fill:'#5a3d24'});
    k.line([[380,242],[900,242]],GOLD,3);
    const rows=[
      'ALDOUS · Royal Helpdesk Intern',
      'SIR REGINALD · Chief Knight of the Turnip List',
      'LADY ISOLDE · Countess of Clicking Everything',
      'KING RODERICK IV · Keeper of SWORD123!',
      'BARNABY · Polite Moat Dragon (Ticket #004)'
    ];
    rows.forEach((r,i)=>k.text(r,640,290+i*42,{size:22,font:'Lora',weight:700,fill:INK}));
    k.rr(455,512,370,48,8,INK,{stroke:GOLD,width:2.5});
    k.text('FICTION · SYNTHETIC',640,544,{size:24,weight:800,fill:GOLD});
  });
  k.vignette(.28);
}

// ---- 160.0 - 165.0s: Post-Credits Stinger ----
function shotStinger(k){
  place(k,'set.marble-column-hall',640,720);
  drawReginald(k,640,615,1.12,{motion:'present',from:160.6,emotion:'confident',gaze:'camera'});
  ribbonScroll(k,640,425,.6,{open:0,ribbonPull:0});
  const px=mix(-100,645,k.p(160.4,162.8,'out'));
  const py=mix(140,215,k.p(160.4,162.8,'out'));
  carrierPigeon(k,px,py,.95,{flap:2,bandit:true});
  k.grade('golden',.25);
  k.vignette(.35);
}

export default defineFilm({
  id:'medieval-tech-support',
  title:'Ye Olde Helpdesk',
  tagline:'Have ye tried blowing out the candle and relighting it?',
  seconds:165,
  cast:{
    aldous:{name:'Aldous',emotion:'neutral',rig:asset('character.intern').rig},
    reginald:{name:'Sir Reginald',emotion:'confident',rig:asset('character.big-dougie').rig},
    isolde:{name:'Lady Isolde',emotion:'excited',rig:asset('character.linda').rig},
    king:{name:'King Roderick',emotion:'impatient',rig:asset('character.emerald-exec').rig}
  },
  ads:[],
  lines,
  draw(k){
    k.captionStyle=CAP;
    if(k.t<10.5)shotColdOpen(k);
    else if(k.t<18.0)shotTitle(k);
    else if(k.t<52.0)shotTicket1(k);
    else if(k.t<92.0)shotTicket2(k);
    else if(k.t<136.0)shotTicket3(k);
    else if(k.t<150.0)shotResolution(k);
    else if(k.t<160.0)shotCredits(k);
    else shotStinger(k);

    // Transitions (gate fades to their exact window so mid-film fades never black out other shots)
    if(k.on(0,.45))k.fade(0,.45);
    k.wipe(10.5,{type:'iris',color:'#1c1510',dur:.55});
    k.wipe(18.0,{type:'bars',colors:['#2a1d15',GOLD,CRIMSON],dur:.5});
    k.wipe(52.0,{type:'slide',color:'#1c1510',dur:.42});
    k.wipe(92.0,{type:'flash',color:'#fff3d1',dur:.35});
    k.wipe(136.0,{type:'circle',color:'#1c1510',dur:.5});
    if(k.on(149.5,150.0))k.fade(149.5,150.0,{out:true});
    if(k.on(150.0,150.45))k.fade(150.0,150.45);
    if(k.on(159.5,160.0))k.fade(159.5,160.0,{out:true});
    if(k.on(160.0,160.35))k.fade(160.0,160.35);
    if(k.on(164.55,165.0))k.fade(164.55,165.0,{out:true});

    // Subtle permanent disclosure badge top-right
    disclosureBadge(k);
  },
  sound(s){
    // Continuous warm castle ambience bed so no second is ever silent (0.0 -> 165.0s)
    s.bed('amb_banquet_hall',0,165.0,.14,{fadeIn:.2,fadeOut:.3});

    // 0.0 - 10.5s: Cold Open — Medieval dawn lute & light percussion
    s.music({
      bpm:104,chords:'Dm C Bb A',beatsPerChord:4,
      drums:{shaker:'..x...x...x...x.',wood:'x.......x.......'},
      parts:[
        {voice:'pluck',pattern:'x.x.x.x.x.x.x.x.',octave:4,mode:'arp',length:1,gain:.38},
        {voice:'bass',pattern:'x.......x.......',octave:2,mode:'root',length:8,gain:.36},
        {voice:'pad',pattern:'x...............',octave:3,mode:'chord',length:16,gain:.24}
      ],
      melody:[{voice:'bell',notes:'D5:4 F5:4 E5:4 C5:4 D5:8 A4:8',gain:.34,loop:true}]
    },{from:0,to:10.5,gain:.44,fadeIn:.15,fadeOut:.25});

    // 10.5 - 18.0s: Title Sequence — Royal Brass & Lute Fanfare
    s.music({
      bpm:120,chords:'D A G A',beatsPerChord:4,
      drums:{kick:'x...x...x...x...',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.'},
      parts:[
        {voice:'brass',pattern:'x...x...x.x.x...',octave:3,mode:'chord',length:2,gain:.42},
        {voice:'bass',pattern:'x...x...x...x...',octave:2,mode:'root',length:4,gain:.44},
        {voice:'pluck',pattern:'x.x.x.x.x.x.x.x.',octave:4,mode:'arp',length:1,gain:.32}
      ],
      melody:[{voice:'brass',notes:'D5:4 F#5:4 A5:6 G5:2 F#5:4 E5:4 D5:8',gain:.48,loop:true}]
    },{from:10.5,to:18.0,gain:.54,fadeIn:.1,fadeOut:.25});

    // 18.0 - 52.0s: Ticket #001 — Jaunty Workplace Baroque Office Theme
    s.music({
      bpm:112,chords:'Am G F E',beatsPerChord:4,
      drums:{wood:'x...x...x...x...',shaker:'..x...x...x...x.'},
      parts:[
        {voice:'pluck',pattern:'x.x.x.x.x.x.x.x.',octave:4,mode:'arp',length:1,gain:.36},
        {voice:'bass',pattern:'x.......x...x...',octave:2,mode:'root',length:4,gain:.36},
        {voice:'strings',pattern:'x...............',octave:4,mode:'chord',length:16,gain:.22}
      ],
      melody:[{voice:'marimba',notes:'A4:4 C5:2 B4:2 A4:4 G4:4 F4:4 E4:4 A4:8',gain:.34,loop:true}]
    },{from:18.0,to:52.0,gain:.42,fadeIn:.2,fadeOut:.25});

    // 52.0 - 92.0s: Ticket #002 — Escalating Caper / Pigeon Spam Chaos
    s.music({
      bpm:126,chords:'Cm Bb Ab G',beatsPerChord:4,
      drums:{kick:'x...x...x...x...',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.',wood:'..x...x...x...x.'},
      parts:[
        {voice:'pluck',pattern:'x.x.x.x.x.x.x.x.',octave:4,mode:'arp',length:1,gain:.38},
        {voice:'bass',pattern:'x.x.x.x.x.x.x.x.',octave:2,mode:'root',length:2,gain:.44},
        {voice:'pad',pattern:'x...............',octave:3,mode:'chord',length:16,gain:.24}
      ],
      melody:[{voice:'marimba',notes:'C5:2 D5:2 Eb5:4 D5:2 C5:2 Bb4:4 Ab4:4 G4:8',gain:.4,loop:true}]
    },{from:52.0,to:92.0,gain:.46,fadeIn:.2,fadeOut:.25});

    // 92.0 - 136.0s: Ticket #003 — Dramatic Drawbridge Siege & Password Suspense
    s.music({
      bpm:116,chords:'Dm Bb Gm A',beatsPerChord:4,
      drums:{kick:'x...x...x...x...',boom:'X...............',snare:'....x.......x...'},
      parts:[
        {voice:'choir',pattern:'x...............',octave:4,mode:'chord',length:16,gain:.34},
        {voice:'strings',pattern:'x.......x.......',octave:4,mode:'chord',length:8,gain:.32},
        {voice:'bass',pattern:'x...x...x...x...',octave:2,mode:'root',length:4,gain:.44}
      ],
      melody:[{voice:'brass',notes:'D5:4 F5:4 E5:4 D5:4 Bb4:4 G4:4 A4:8',gain:.4,loop:true}]
    },{from:92.0,to:136.0,gain:.48,fadeIn:.15,fadeOut:.3});

    // 136.0 - 165.0s: Resolution, Credits & Stinger — Warm Baroque Finale all the way to 165.0s
    s.music({
      bpm:108,chords:'F C Dm Bb',beatsPerChord:4,
      drums:{shaker:'..x...x...x...x.',wood:'x.......x.......'},
      parts:[
        {voice:'pluck',pattern:'x.x.x.x.x.x.x.x.',octave:4,mode:'arp',length:1,gain:.36},
        {voice:'strings',pattern:'x...............',octave:4,mode:'chord',length:16,gain:.32},
        {voice:'bass',pattern:'x.......x.......',octave:2,mode:'root',length:8,gain:.36}
      ],
      melody:[{voice:'bell',notes:'F5:4 E5:4 D5:4 C5:4 Bb4:4 A4:4 C5:8',gain:.38,loop:true}]
    },{from:136.0,to:165.0,gain:.46,fadeIn:.25,fadeOut:.5});

    // Verified sound.* library cues + targeted SFX on visible impacts
    asset('sound.knock-and-enter').cue(s,18.2);
    asset('sound.magic-poof').cue(s,41.8);
    asset('sound.stamp-approval').cue(s,48.4);
    asset('sound.notification-pileup').cue(s,73.2);
    asset('sound.alarm-red-alert').cue(s,92.4);
    asset('sound.wish-granted').cue(s,130.6);
    asset('sound.rimshot-button').cue(s,162.8);

    const q=(r,t,gain=.46,o={})=>s.q(r,t,{gain,...o});
    q('cup_set_down',6.2,.42);
    q('impact_boom',10.8,.44);
    q('impact_thud',19.2,.48);
    q('paper_rustle',27.0,.45);
    q('paper_rustle',42.0,.48);
    q('commercial_sparkle',42.2,.48);
    q('paper_rustle',62.0,.42);
    q('impact_metal_clang',85.2,.52);
    q('water_splash',102.0,.36);
    q('gameshow_wrong',111.8,.48);
    q('gameshow_wrong',115.2,.48);
    q('gameshow_wrong',119.6,.5);
    q('paper_rustle',124.2,.44);
    q('gameshow_correct',130.5,.5);
    q('door_open_creak',131.0,.46,{rate:.78});
    q('commercial_sparkle',150.2,.42);
  }
});
