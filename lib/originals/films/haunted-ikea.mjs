// FLAT-PACK PHANTOM: a supernatural DIY furniture-assembly comedy.
import {defineFilm,ease,clamp,mix,rnd,TAU} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import * as A from './haunted-ikea-art.mjs';

const lines=[
  // Act 1: Cursed Björnmark Warehouse (0 - 20s)
  {from:0.8,to:4.8,who:'d',text:'Fourteen ninety-nine for solid Scandinavian birch veneer? Bargain.'},
  {from:5.6,to:9.2,who:'c',text:'No returns. Keep the Allen key dry. Never read step four.'},
  {from:9.4,to:12.4,who:'d',text:'Relax. It is a bookshelf, not a cursed tomb.'},

  // Act 2: Living Room & First Summoning (20 - 66s)
  {from:21.0,to:24.8,who:'d',text:'One wordless manual, twelve dowels, zero problems.'},
  {from:25.6,to:29.8,who:'d',text:'Look at this little stick-guy. He believes in me.'},
  {from:32.0,to:35.2,who:'d',text:'Quarter turn clockwise... why is my mug freezing?'},
  {from:38.2,to:42.4,who:'g',text:'Good evening! Sir Barnaby Hethersby, Spectral Joinery Inspector.'},
  {from:43.1,to:46.3,who:'d',text:'Did my bookshelf just summon a Victorian ghost?'},
  {from:46.6,to:50.8,who:'g',text:'Worse, sir. Your birch dowel is three millimetres off plumb.'},
  {from:51.2,to:54.6,who:'d',text:'I am building a bookcase, not Westminster Abbey!'},
  {from:56.0,to:60.2,who:'g',text:'Observe the spirit level, Derek. The bubble weeps for you.'},
  {from:60.8,to:65.2,who:'d',text:'The stick-figure in step two literally just grew a top hat.'},

  // Act 3: Astral Cam-Lock Screw & Upside-Down War (66 - 118s)
  {from:66.8,to:70.6,who:'d',text:'Okay, one cam-lock screw left. Nobody breathe.'},
  {from:71.0,to:74.4,who:'g',text:'Allow a phantom of refinement to steady your wrist—oops.'},
  {from:74.8,to:77.8,who:'d',text:'You phased through it! It fell into my rug!'},
  {from:79.4,to:83.6,who:'g',text:'Ah yes, the Astral Plane of Lost Hardware. Dreadfully untidy.'},
  {from:84.2,to:88.4,who:'d',text:'Is that every Allen key I have lost since 2019?'},
  {from:89.0,to:93.2,who:'g',text:'Reach with the spanner, lad! Keep your astral elbows square!'},
  {from:95.2,to:98.6,who:'d',text:'Got it! Cam-lock secured. Behold, the mighty SKRÄPBLÖK!'},
  {from:99.4,to:104.8,who:'g',text:'Splendid work, Derek. One teensy quibble. It is upside down.'},
  {from:106.4,to:109.8,who:'d',text:'No it is not! The manual stick-man is smiling this way!'},
  {from:110.2,to:114.2,who:'g',text:'That is a frown of structural despair! Your plinth is at the ceiling!'},
  {from:114.5,to:117.7,who:'d',text:'Fine! Flip it on three—one, two, ghost-heave!'},

  // Act 4: Meatball Cafeteria Portal Finale (118 - 165s)
  {from:119.2,to:122.8,who:'d',text:'Final Allen-key turn... wait, why are the shelves glowing?'},
  {from:123.5,to:127.6,who:'g',text:'By Jove! You have aligned the Nordic ley lines of birch!'},
  {from:127.9,to:130.9,who:'d',text:'Is that warm gravy coming from shelf three?'},
  {from:134.8,to:138.6,who:'c',text:'Welcome to Björnmark Cafeteria. Meatballs, four ninety-nine.'},
  {from:138.9,to:141.7,who:'c',text:'Lingonberry jam included. Gravy is extra.'},
  {from:142.4,to:146.8,who:'g',text:'Good Lord... lingonberry! Forgive me, Derek, your dowels are genius!'},
  {from:147.4,to:152.0,who:'d',text:'Haunted bookshelf with direct meatball delivery? Five stars.'},

  // Post-credit tag gag (158.6 - 164.9s)
  {from:158.7,to:161.6,who:'d',text:'Wait... I have one leftover wooden dowel.'},
  {from:161.8,to:164.9,who:'g',text:'Do not touch it! That one holds the gravy.'}
];

// ---------- Helpers ----------
function drawGhost(k,x,y,scale=1,opts={}){
  const bob=Math.sin(k.t*3.2)*12;
  A.ghostAura(k,x,y,{scale,alpha:opts.auraAlpha??1});
  k.plate(()=>{
    k.actor('g',x,y+bob,scale,{shadow:false,feet:false,...opts});
    place(k,'creature.top-hat',x,y+bob,{scale,dy:6});
    place(k,'creature.bow-tie',x,y+bob,{scale});
  },{alpha:opts.alpha??.84});
}

function livingRoom(k,{dim=0,cold=0}={}){
  place(k,'set.apartment-lounge',640,720);
  place(k,'prop.tool-bag',120,665,{scale:.68});
  place(k,'prop.red-toolbox',1155,668,{scale:.72});
  place(k,'prop.steaming-mug',1085,548,{scale:.46});
  if(cold>0)k.grade('cold',cold);
  if(dim>0)k.rect(0,0,1280,720,'#06101c',{alpha:dim});
}

function filmStock(k,{haunt=0,dream=0}={}){
  if(haunt>0)k.grade('cold',.35*haunt);
  if(dream>0)k.grade('dream',.55*dream);
  k.vignette(.36+haunt*.18,'8,14,24');
  k.grain(.09);
}

// ---------- Shots ----------

// 0.0 - 5.5: Cursed Björnmark Warehouse cold open
function warehouseOpen(k){
  const u=k.p(0,5.5,'inOut');
  k.cam({x:mix(610,660,u),y:mix(345,365,u),zoom:mix(1.02,1.12,u)},()=>{
    place(k,'set.soup-store-room',640,720);
    A.warehouseBanner(k,640,34,{scale:.94});
    place(k,'prop.wooden-crate',175,670,{scale:1.05});
    place(k,'prop.upside-down-crate',1095,665,{scale:1.05});
    place(k,'prop.wet-floor-sign',955,670,{scale:.85});
    // Glowing flat-pack box on a display pallet (well above subtitle zone)
    k.rr(455,545,390,32,4,'#8d6539',{stroke:'#1f2630',width:3});
    A.flatPackBox(k,650,548,{scale:1.05,glow:.65+.35*Math.sin(k.t*4)});
    asset('shot.smoke-plume').run(k,{start:0,x:650,y:495,color:'#6ef7d2',rise:280,spread:170,count:18,alpha:.42});
    k.actor('d',345,675,1.02,{emotion:'excited',motion:'present',from:.8,gaze:'right'});
  });
  k.spot([[650,470,470],[385,430,360]],{dark:.42,color:'#040a16'});
  filmStock(k,{haunt:.55});
}

// 5.5 - 12.5: Checkout with deadpan clerk Sven
function checkout(k){
  const flick=k.t>6.8&&k.t<7.3?.35:0;
  k.cam({x:640,y:360,zoom:k.tween(5.5,12.5,1.02,1.09,'linear')},()=>{
    place(k,'set.soup-store-room',640,720);
    A.warehouseBanner(k,640,32,{title:'CHECKOUT · LANE 13',sub:'ALL SALES FINAL · NO EXORCISM REFUNDS',scale:.84});
    place(k,'prop.wooden-crate',165,675,{scale:.95});
    // Sven behind the counter
    k.actor('c',920,655,1.04,{emotion:'deadpan',motion:k.t<9.3?'point-left':'deadpan',from:5.6,gaze:'left',flip:true});
    k.rr(490,468,690,210,8,'#0d4f9c',{stroke:'#1f2630',width:4});
    k.rect(490,468,690,22,'#f6c927');
    A.flatPackBox(k,675,472,{scale:.74,glow:.75});
    k.actor('d',335,685,1.05,{emotion:'confident',motion:k.t>9.4?'laugh':'idle',from:9.4,gaze:'right'});
    if(k.t>6.7&&k.t<7.8)asset('shot.spark-shower').run(k,{start:6.7,x:670,y:410,rate:2.5,dur:1.1,color:'#6ef7d2',power:320});
  });
  k.spot([[660,390,560]],{dark:.3+flick,color:'#040914'});
  filmStock(k,{haunt:.5});
}

// 12.5 - 20.0: Scandinavian Manual Title Sequence
function titleSeq(k){
  const t=k.t-12.5;
  place(k,'set.dot-grid-paper',640,720);
  // Crisp Nordic blue top stripe & yellow accent
  k.rect(0,0,1280,108,'#0d4f9c');
  k.rect(0,108,1280,14,'#f6c927');
  k.text('MODEL: SKRÄPBLÖK  ·  1x ALLEN KEY  ·  1x UNINVITED GHOST',640,68,{size:26,font:'Inter',weight:800,fill:'#fff8dc',tracking:2,alpha:k.p(12.8,13.4)});

  // Spinning Allen key left, manual card right (clear margins around title)
  const slide=ease.back(clamp((t-.3)/.55));
  A.allenKey(k,145,345,{scale:.95*slide,rot:t*42,glow:.6});
  A.manualCard(k,1125,350,{step:1+Math.floor(t/1.8)%4,scale:.62*slide,rot:Math.sin(t*2)*4,ghost:true});

  // Main kinetic title centred cleanly above y=500
  k.kinetic('FLAT-PACK',640,295,{start:13.1,size:98,font:'Archivo Black',weight:400,fill:'#0d4f9c',stroke:'#ffffff',width:10,style:'slam',stagger:.12});
  k.kinetic('PHANTOM',640,420,{start:13.9,size:102,font:'Archivo Black',weight:400,fill:'#1b8f74',stroke:'#1f2630',width:10,style:'pop',stagger:.1});
  k.text('SOME ASSEMBLY REQUIRED. EXORCISM SOLD SEPARATELY.',640,510,{size:25,font:'Inter',weight:800,fill:'#1f2630',tracking:1.5,alpha:k.p(15.0,15.6)});
  asset('shot.lint-motes').run(k,{start:12.5,count:40,color:'#6ef7d2',drift:18});
  filmStock(k,{haunt:.2});
}

// 20.0 - 31.0: Derek's living room, laying out planks & admiring the manual
function livingSetup(k){
  const u=k.p(20,31,'inOut');
  k.cam({x:mix(610,655,u),y:mix(360,348,u),zoom:mix(1,1.08,u)},()=>{
    livingRoom(k);
    place(k,'prop.cardboard-box',855,660,{scale:.95});
    A.bookshelf(k,640,664,{stage:'planks',scale:1.05});
    k.actor('d',430,680,1.02,{emotion:'confident',motion:k.t>25.5?'present':'think',from:25.5,gaze:'right'});
    // Floating manual insert on the right
    const pop=ease.back(k.p(25.2,25.9,'linear'));
    if(pop>0)A.manualCard(k,915,310,{step:1,scale:.88*pop,rot:4});
  });
  filmStock(k);
}

// 31.0 - 43.0: Extreme close-up on Allen key turn -> Sir Barnaby materializes!
function summoning(k){
  if(k.t<35.8){
    // Close-up on birch plank + Allen key turning
    const turn=k.p(31.8,35.2,'inOut');
    k.cam({zoom:1.06+turn*.12,shake:k.t>33.8?6:0},()=>{
      k.bg('#c89c62');
      // Wood grain planks
      for(let i=0;i<14;i++)k.rect(0,i*56,1280,5,'#9c6d35',{alpha:.25});
      k.circle(640,345,110,'#9e7342',{stroke:'#1f2630',width:6});
      A.camLockScrew(k,640,345,{scale:2.4,rot:turn*180,glow:turn});
      A.allenKey(k,640,345,{scale:1.9,rot:turn*210-30,glow:turn});
      asset('shot.smoke-plume').run(k,{start:32.6,x:640,y:400,color:'#6ef7d2',rise:360,spread:260,count:22,alpha:.65*turn});
    });
    k.grade('cold',turn*.6);
    filmStock(k,{haunt:turn});
  }else{
    // Wide living room: ectoplasm burst -> Sir Barnaby materializes!
    const rise=ease.back(k.p(35.9,37.2,'linear'));
    k.cam({zoom:k.tween(35.8,43,1.06,1,'out'),shake:k.t<37?10*(1-(k.t-35.8)/1.2):0},()=>{
      livingRoom(k,{dim:.26,cold:.55});
      A.bookshelf(k,635,668,{stage:'crooked',scale:.92});
      k.actor('d',335,680,1.02,{emotion:'nervous',motion:'surprised',from:36.2,gaze:'right'});
      drawGhost(k,860,mix(740,610,rise),1.02*rise,{emotion:'confident',motion:'bow',from:38.2,gaze:'left',flip:true});
      asset('shot.smoke-plume').run(k,{start:35.8,x:860,y:620,color:'#6ef7d2',rise:440,spread:240,count:24,alpha:.6});
      asset('shot.lint-motes').run(k,{start:35.8,count:70,color:'#6ef7d2',drift:20});
    });
    k.spot([[860,360,420],[335,430,360]],{dark:.35,color:'#04121c'});
    filmStock(k,{haunt:.75});
  }
}

// 43.0 - 55.0: Two-shot argument over dowel alignment
function dowelCritique(k){
  const u=k.p(43,55,'linear');
  k.cam({x:mix(625,655,u),y:355,zoom:1.05},()=>{
    livingRoom(k,{dim:.16,cold:.35});
    A.bookshelf(k,640,668,{stage:'crooked',scale:.96,wobble:k.t>46.5?.4:0});
    k.actor('d',320,680,1.04,{emotion:k.t>51?'angry':'impatient',motion:k.t>51?'argue':'shrug',from:51,gaze:'right'});
    drawGhost(k,935,605,1.04,{emotion:'suspicious',motion:'point-left',from:46.6,gaze:'left',flip:true});
    // Glowing ghost measurement lines around the crooked shelf
    if(k.t>46.5){
      const a=k.p(46.5,47.2);
      k.line([[510,240],[510,660]],'#6ef7d2',3,{dash:[10,8],alpha:a});
      k.line([[770,240],[770,660]],'#ff6b6b',3,{dash:[10,8],alpha:a});
      k.rr(565,175,150,42,8,'#061824cc',{stroke:'#6ef7d2',width:2.5,alpha:a});
      k.text('+3.0 mm',640,204,{size:24,font:'Inter',weight:800,fill:'#6ef7d2',alpha:a,quiet:true});
    }
    asset('shot.lint-motes').run(k,{start:43,count:45,color:'#6ef7d2',drift:14});
  });
  filmStock(k,{haunt:.55});
}

// 55.0 - 66.0: Split-screen dowel inspection & updated stick-figure manual
function splitInspect(k){
  const enter=ease.expoOut(k.p(55,55.6,'linear'));
  k.bg('#0c1724');
  k.split([
    {pts:[[0,0],[670,0],[610,720],[0,720]],draw:()=>k.layer({x:(1-enter)*-400},()=>{
      place(k,'set.dot-grid-paper',320,720);
      k.actor('d',210,1040,1.95,{emotion:'skeptical',motion:'think',from:60.8,shadow:false,feet:false,gaze:'right'});
      A.manualCard(k,455,305,{step:2,scale:.72,rot:-4,ghost:true});
      k.rr(52,58,280,46,8,'#0d4f9c',{stroke:'#f6c927',width:3});
      k.text('DEREK · STEP 2',192,90,{size:24,font:'Archivo Black',weight:400,fill:'#f6c927',quiet:true});
    })},
    {pts:[[670,0],[1280,0],[1280,720],[610,720]],draw:()=>k.layer({x:(1-enter)*400},()=>{
      livingRoom(k,{dim:.35,cold:.6});
      drawGhost(k,1010,985,1.8,{emotion:'impatient',motion:'present',from:56,gaze:'left',flip:true});
      // Magnified birch dowel + spirit level
      k.circle(785,300,115,'#09202e',{stroke:'#6ef7d2',width:5});
      A.dowel(k,785,322,{scale:1.5,rot:11,glow:.7});
      place(k,'prop.spirit-level',785,264,{scale:.62,rot:11});
      k.rr(920,58,312,46,8,'#08242e',{stroke:'#6ef7d2',width:3});
      k.text('SIR BARNABY',1076,90,{size:24,font:'Archivo Black',weight:400,fill:'#6ef7d2',quiet:true});
    })}
  ],{gap:12,color:'#f6c927'});
  filmStock(k,{haunt:.4});
}

// 66.0 - 78.0: The single remaining cam-lock screw drops into the astral rift!
function camLockDrop(k){
  const dropStart=73.4;
  const dropped=k.t>=dropStart;
  const fallU=k.p(dropStart,75.4,'in');
  const riftPop=ease.back(k.p(74.4,75.1,'linear'));
  k.cam({x:640,y:360,zoom:k.tween(66,73.4,1.02,1.14,'inOut'),shake:dropped&&k.t<76?8:0},()=>{
    livingRoom(k,{dim:.2,cold:.45});
    A.bookshelf(k,640,668,{stage:'crooked',scale:.94});
    k.actor('d',360,680,1.04,{emotion:dropped?'surprised':'nervous',motion:dropped?'flail':'hold-low',from:dropped?74.5:66.8,gaze:'right'});
    drawGhost(k,885,600,1.02,{emotion:dropped?'nervous':'warm',motion:dropped?'shrug':'point-left',from:dropped?73.8:71,gaze:'left',flip:true});

    // Shimmering purple astral rift on the living-room rug
    if(riftPop>0){
      k.layer({x:620,y:668,scale:riftPop},()=>{
        k.ellipse(0,0,120,34,k.rad(0,0,120,'#f2c8ff',[.45,'#7f3fe0'],'#1a093800'));
        k.ellipse(0,0,92,22,null,{stroke:'#6ef7d2',width:3,dash:[10,8]});
      });
    }
    // The single precious cam-lock screw
    const sx=dropped?mix(530,620,fallU):530;
    const sy=dropped?mix(370,668,fallU):370+Math.sin(k.t*4)*6;
    if(k.t<75.6)A.camLockScrew(k,sx,sy,{scale:dropped?mix(1.25,.6,fallU):1.25,rot:dropped?fallU*540:k.t*30,glow:.9});
    if(dropped)asset('shot.spark-shower').run(k,{start:75.1,x:620,y:655,rate:2.5,dur:2.2,color:'#c77dff',power:380});
  });
  filmStock(k,{haunt:.6});
}

// 78.0 - 94.0: SHOWSTOPPER — The Astral Plane of Lost Hardware (multiplane 3D + kaleido entry)
function astralShowstopper(k){
  if(k.t<79.1){
    // Brief kaleidoscopic rift dive!
    const u=k.p(78,79.1,'inOut');
    k.kaleido(()=>A.astralVoid(k,{camX:u*400}),{n:8,spin:u*2.2,zoom:1+u*.4});
    k.text('ASTRAL PLANE OF LOST HARDWARE',640,120,{size:44,font:'Archivo Black',weight:400,fill:'#f6c927',stroke:'#1a0938',width:8,alpha:k.p(78.1,78.5)});
    return;
  }

  const u=k.p(79.1,94,'linear');
  const grab=k.p(89.6,92.8,'inOut');
  const cam={
    ...k.vertigo(k.p(79.1,84.5,'inOut'),{subject:1000,from:1080,to:740}),
    x:mix(600,680,Math.sin(u*Math.PI)),
    y:345+Math.sin(k.t*1.4)*18,
    roll:Math.sin(k.t*1.1)*4
  };

  k.stage3d(cam,[
    {z:2100,draw:()=>k.layer({x:640,y:360,scale:2.4},()=>k.layer({x:-640,y:-360},()=>A.astralVoid(k,{camX:u*260})))},
    {z:1450,draw:()=>{
      // Floating eyeshine watching from the cosmic hardware aisle
      place(k,'creature.eyeshine',210,195,{scale:1.1,color:'#6ef7d2'});
      place(k,'creature.eyeshine',1065,205,{scale:.95,color:'#ffd23f'});
      A.manualCard(k,180,415,{step:3,scale:.52,rot:-10+Math.sin(k.t*2)*5,ghost:true});
    }},
    {z:1000,draw:()=>{
      // Floating Derek with spanner reaching for the orbiting cam-lock screw
      const dy=Math.sin(k.t*2.4)*18;
      k.actor('d',370+grab*120,620+dy,.98,{emotion:'excited',motion:'float-flail',from:79.2,shadow:false,feet:false,gaze:'right'});
      place(k,'prop.spanner',510+grab*120,410+dy,{scale:1.15,rot:-28+grab*35});
      // Sir Barnaby hovering beside him, critiquing his astral posture
      drawGhost(k,925,580-dy,.98,{emotion:'confident',motion:'present',from:89,gaze:'left',flip:true});
      // The One True Cam-Lock Screw glowing in the centre!
      const cx=mix(690,565,grab),cy=mix(335,385+dy,grab);
      A.camLockScrew(k,cx,cy,{scale:1.45,rot:k.t*90,glow:1});
      if(grab>.75)k.ring(cx,cy,91.8,{color:'#f6c927',r:150,dur:.9,width:8});
    }},
    {z:720,blur:2,draw:()=>asset('shot.lint-motes').run(k,{start:79,count:85,color:'#c77dff',drift:28})}
  ]);

  k.bloom(.25);
  const bannerA=k.p(78.1,78.5)*(1-k.p(80.6,81.1));
  if(bannerA>0)k.text('ASTRAL PLANE OF LOST HARDWARE',640,95,{size:44,font:'Archivo Black',weight:400,fill:'#f6c927',stroke:'#1a0938',width:8,alpha:bannerA});
  filmStock(k,{dream:.75});
}

// 94.0 - 106.0: Back in the living room — triumphant reveal... it's upside down!
function upsideDownReveal(k){
  const u=k.p(94,106,'inOut');
  const zoomOut=k.tween(98.8,104.5,1.12,.96,'inOut');
  k.cam({x:640,y:mix(370,350,u),zoom:zoomOut},()=>{
    livingRoom(k,{dim:.12,cold:.25});
    // The bookshelf is clearly UPSIDE DOWN (plinth at the top!)
    A.bookshelf(k,640,668,{stage:'upsideDown',scale:1.02});
    k.actor('d',315,682,1.02,{emotion:k.t<99.5?'triumphant':'surprised',motion:k.t<99.5?'celebrate':'deadpan',from:k.t<99.5?95.2:100.5,gaze:'right'});
    drawGhost(k,950,600,1.02,{emotion:'skeptical',motion:'point-left',from:99.4,gaze:'left',flip:true});
    if(k.t>100.8){
      // Helpful glowing arrow pointing at the ceiling-high plinth
      const a=k.p(100.8,101.4);
      k.rr(492,155,296,44,8,'#1a0938cc',{stroke:'#f6c927',width:3,alpha:a});
      k.text('BOTTOM PLINTH (AT TOP)',640,185,{size:20,font:'Archivo Black',weight:400,fill:'#f6c927',alpha:a,quiet:true});
    }
  });
  filmStock(k,{haunt:.35});
}

// 106.0 - 118.0: Fast-cut Upside-Down Manual Argument & Flip!
function flipArgument(k){
  if(k.t<114.2){
    // Whip pan between Derek's upside-down manual argument and Barnaby's rebuttal
    const derekPanel=k=>{
      k.cam({zoom:1.12,rot:-5},()=>{
        livingRoom(k,{dim:.15});
        k.actor('d',380,920,1.65,{emotion:'angry',motion:'argue',from:106.4,shadow:false,feet:false,gaze:'right'});
        A.manualCard(k,880,315,{step:4,scale:.95,rot:180,ghost:false});
      });
    };
    const ghostPanel=k=>{
      k.cam({zoom:1.12,rot:5},()=>{
        livingRoom(k,{dim:.25,cold:.45});
        drawGhost(k,895,880,1.6,{emotion:'angry',motion:'point-left',from:110.2,gaze:'left',flip:true});
        A.manualCard(k,395,315,{step:4,scale:.95,rot:0,ghost:true});
      });
    };
    k.whip(110.0,derekPanel,ghostPanel,{dur:.36,dir:1});
    filmStock(k,{haunt:.4});
  }else{
    // Wrestling the SKRÄPBLÖK 180 degrees upright!
    const flipU=k.p(114.8,117.2,'back');
    const rot=mix(180,0,flipU);
    k.cam({zoom:1.05,shake:k.t>115&&k.t<117.4?12:0},()=>{
      livingRoom(k,{dim:.15,cold:.25});
      k.layer({x:640,y:455,rot},()=>{
        A.bookshelf(k,0,210,{stage:'complete',scale:1.0});
      });
      k.actor('d',305,682,1.02,{emotion:'exhausted',motion:'haul',from:114.6,gaze:'right'});
      drawGhost(k,960,600,1.02,{emotion:'excited',motion:'haul',from:114.6,gaze:'left',flip:true});
      asset('shot.speed-lines').run(k,{start:115.0,end:117.4,x:640,y:420,mode:'radial',color:'#f6c92788',count:48});
      if(k.t>117.0)asset('shot.spark-shower').run(k,{start:117.0,x:640,y:650,rate:2,dur:1.0,color:'#f6c927',power:420});
    });
    filmStock(k,{haunt:.35});
  }
}

// 118.0 - 131.0: Completed SKRÄPBLÖK ignites into the Meatball Cafeteria Portal!
function portalIgnite(k){
  const pOpen=ease.out(k.p(120.2,126.0,'linear'));
  k.cam({x:640,y:mix(360,340,pOpen),zoom:mix(1,1.14,pOpen),shake:k.t>120.2&&k.t<123?7:0},()=>{
    livingRoom(k,{dim:.25*pOpen,cold:.2});
    A.bookshelf(k,640,668,{stage:'complete',portal:pOpen,scale:1.06,wobble:k.t<122.5?.35:0});
    k.actor('d',300,682,1.02,{emotion:'surprised',motion:'surprised',from:120.4,gaze:'right'});
    drawGhost(k,975,600,1.02,{emotion:'excited',motion:'celebrate',from:123.6,gaze:'left',flip:true});
    if(pOpen>.15){
      k.godrays(640,440,{color:'#ffe58a',alpha:.26*pOpen,count:10,spread:2.2});
      asset('shot.spark-shower').run(k,{start:120.5,x:640,y:450,rate:2,dur:4.5,color:'#f6c927',power:360});
      asset('shot.lint-motes').run(k,{start:120.2,count:65,color:'#ffd23f',drift:24});
    }
  });
  if(pOpen>.5)k.bloom(.28*pOpen);
  filmStock(k);
}

// 131.0 - 141.6: Portal Reveal into the BJÖRNMARK Meatball Cafeteria!
function cafeteriaPortal(k){
  const fromScene=k=>{
    livingRoom(k,{dim:.2});
    A.bookshelf(k,640,668,{stage:'complete',portal:1,scale:1.12});
    k.actor('d',280,682,1.02,{emotion:'excited',gaze:'right'});
    drawGhost(k,995,600,1.02,{emotion:'excited',gaze:'left',flip:true});
  };
  const toScene=k=>{
    place(k,'set.startup-canteen',640,720);
    A.warehouseBanner(k,640,32,{title:'BJÖRNMARK CAFETERIA',sub:'SWEDISH MEATBALLS · $4.99 · GRAVY EXTRA',scale:.88});
    // Sven behind the cafeteria serving counter!
    k.actor('c',640,650,1.06,{emotion:'deadpan',motion:'present',from:134.8,gaze:'camera'});
    k.rr(160,478,960,210,10,'#e6c38d',{stroke:'#1f2630',width:4});
    k.rect(160,478,960,22,'#0d4f9c');
    A.meatballPlate(k,455,482,{scale:1.05});
    A.meatballPlate(k,825,482,{scale:1.05});
    place(k,'prop.gravy-boat',640,484,{scale:.34});
    place(k,'prop.steaming-mug',290,484,{scale:.42});
    place(k,'prop.dinner-plate',985,484,{scale:.46});
  };

  if(k.t<133.6){
    asset('shot.portal-reveal').run(k,{start:131.0,dur:2.6,x:640,y:455,r:115,from:fromScene,to:toScene,rim:'#f6c927'});
  }else{
    k.cam({zoom:k.tween(133.6,141.6,1.02,1.08,'linear')},()=>toScene(k));
  }
  k.grade('golden',.35);
  filmStock(k);
}

// 141.6 - 153.0: Happy resolution — Derek & Sir Barnaby feast through shelf #3!
function feastResolution(k){
  const u=k.p(141.6,153,'inOut');
  k.cam({x:mix(630,650,u),y:355,zoom:mix(1.04,1.0,u)},()=>{
    livingRoom(k);
    A.bookshelf(k,640,668,{stage:'complete',portal:1,scale:1.06});
    // Plates passed right out of the glowing bookshelf portal!
    A.meatballPlate(k,435,515,{scale:.88});
    A.meatballPlate(k,845,485,{scale:.88});
    k.actor('d',310,682,1.04,{emotion:'triumphant',motion:'celebrate',from:147.4,gaze:'right'});
    drawGhost(k,965,595,1.04,{emotion:'warm',motion:'big-wave',from:142.4,gaze:'left',flip:true});
    // Golden joy motes
    asset('shot.lint-motes').run(k,{start:141.6,count:55,color:'#ffd23f',drift:16});
  });
  k.grade('golden',.3);
  filmStock(k);
}

// 153.0 - 159.4: Scandinavian Flat-Pack Credits Card (clean, no overlapping subtitles)
function creditsCard(k){
  const t=k.t-153.0;
  place(k,'set.dot-grid-paper',640,720);
  k.rect(0,0,1280,96,'#0d4f9c');
  k.rect(0,96,1280,12,'#f6c927');
  k.text('FLAT-PACK PHANTOM',640,64,{size:46,font:'Archivo Black',weight:400,fill:'#f6c927',tracking:3});

  // Left: manual step 5 card; Right: credits block
  A.manualCard(k,285,380,{step:5,scale:.95,rot:-3,ghost:true});
  k.rr(525,155,675,465,12,'#ffffff',{stroke:'#1f2630',width:4});
  const rows=[
    ['DEREK','DIY OPTIMIST'],
    ['SIR BARNABY HETHERSBY','SPECTRAL JOINERY INSPECTOR'],
    ['SVEN','BJÖRNMARK CLERK & MEATBALLS'],
    ['MODEL','SKRÄPBLÖK · $14.99 FINAL SALE'],
    ['STUDIO','RIZZTV ORIGINALS · FICTION · SYNTHETIC']
  ];
  rows.forEach(([role,val],i)=>{
    const a=k.p(153.3+i*.35,153.8+i*.35);
    const yy=225+i*82;
    k.text(role,565,yy,{size:22,font:'Archivo Black',weight:400,fill:'#0d4f9c',align:'left',alpha:a});
    k.text(val,565,yy+30,{size:20,font:'Inter',weight:700,fill:'#1f2630',align:'left',alpha:a});
  });
  A.allenKey(k,1120,210,{scale:.65,rot:t*50});
  filmStock(k);
}

// 158.6 - 165.0: Post-credit tag gag — the single leftover wooden dowel!
function tagGag(k){
  const wob=k.t>160.8?1:0;
  k.cam({zoom:k.tween(158.6,164.5,1.02,1.12,'inOut')},()=>{
    livingRoom(k);
    A.bookshelf(k,810,668,{stage:'complete',portal:1,scale:1.0,wobble:wob});
    // Derek holding up ONE leftover dowel clearly above the subtitle band
    k.actor('d',330,682,1.06,{emotion:'skeptical',motion:'point',from:158.7,gaze:'right'});
    A.dowel(k,468,448,{scale:1.25,rot:-18,glow:.95});
    // Sir Barnaby pops out beside shelf #2 holding a meatball plate!
    const pop=ease.back(k.p(161.6,162.2,'linear'));
    if(pop>0){
      drawGhost(k,1040,595,.96*pop,{emotion:'nervous',motion:'point-left',from:161.8,gaze:'left',flip:true});
      A.meatballPlate(k,940,470,{scale:.75*pop});
    }
  });
  filmStock(k);
  k.fade(164.4,165.0,{out:true});
}

const shots=[
  [0,warehouseOpen],
  [5.5,checkout],
  [12.5,titleSeq],
  [20.0,livingSetup],
  [31.0,summoning],
  [43.0,dowelCritique],
  [55.0,splitInspect],
  [66.0,camLockDrop],
  [78.0,astralShowstopper],
  [94.0,upsideDownReveal],
  [106.0,flipArgument],
  [118.0,portalIgnite],
  [131.0,cafeteriaPortal],
  [141.6,feastResolution],
  [153.0,creditsCard],
  [158.6,tagGag]
];

export default defineFilm({
  id:'haunted-ikea',
  title:'FLAT-PACK PHANTOM',
  tagline:'Some assembly required. Exorcism sold separately.',
  seconds:165,
  cast:{
    d:{name:'Derek',emotion:'confident',rig:asset('character.matthew-hoodie').rig},
    g:{name:'Sir Barnaby',emotion:'confident',rig:asset('character.old-salt').rig},
    c:{name:'Sven',emotion:'deadpan',rig:asset('character.gord').rig}
  },
  lines,
  draw(k){
    k.captionStyle={fill:'#fffdf5',accent:'#f6c927',bg:'#0b1a2ed8',y:662,size:30};
    let shot=shots[0][1];
    for(const [at,fn] of shots)if(k.t>=at)shot=fn;
    k.bg('#000');
    shot(k);
    k.fade(0,.45);
  },
  sound(s){
    // Original Nordic-Victorian comedy score + verified lib/assets music & sound cues
    // Continuous audio all the way from 0.0s to 165.0s (no silent tail!)
    const diyJaunt={
      bpm:116,chords:'C Am F G',
      drums:{kick:'x...x...x...x...',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.'},
      parts:[
        {voice:'uke',pattern:'x.xx.xx.x.xx.xx.',gain:.36},
        {voice:'marimba',mode:'arp',pattern:'x...x.x.x...x.x.',gain:.28},
        {voice:'bass',mode:'root',octave:2,pattern:'x..x..x.x..x..x.',gain:.48}
      ],
      melody:[{voice:'whistle',notes:'G5:4 E5:2 C5:2 D5:4 E5:4 F5:4 D5:2 B4:2 C5:8',loop:true,gain:.34}]
    };
    const victorianGhost={
      bpm:104,chords:'Dm Gm A7 Dm',
      drums:{kick:'x.......x.......',shaker:'..x...x...x...x.'},
      parts:[
        {voice:'organ',pattern:'x.......x.......',length:12,gain:.32},
        {voice:'pluck',mode:'arp',pattern:'x.x.x.x.x.x.x.x.',gain:.34},
        {voice:'bass',mode:'root',octave:2,pattern:'x...x...x...x...',gain:.44}
      ],
      melody:[{voice:'bell',notes:'D5:4 F5:4 A5:6 G5:2 F5:4 E5:4 D5:8',loop:true,gain:.36}]
    };
    const astralWaltz={
      bpm:96,chords:'Em Cmaj7 Am7 B7',
      drums:{shaker:'x.x.x.x.x.x.x.x.',boom:'x...............'},
      parts:[
        {voice:'pad',pattern:'x...............',length:16,gain:.42},
        {voice:'bell',mode:'arp',pattern:'x.x.x.x.x.x.x.x.',gain:.35},
        {voice:'choir',pattern:'x...............',length:16,gain:.26}
      ],
      melody:[{voice:'whistle',notes:'B5:6 G5:2 E5:8 A5:6 F#5:2 B5:8',loop:true,gain:.32}]
    };

    // Act 1: Cursed Warehouse (0 - 12.5s)
    s.music(asset('music.horror-music-box').tune,{from:0,to:12.5,gain:.42,fadeOut:.2});
    s.bed('wind_breeze',0,12.5,.18);
    asset('sound.door-arrival').cue(s,0.3,{gain:.45});
    asset('sound.haunted-house').cue(s,6.7,{gain:.65});
    s.q('impact_metal_clang',7.0,{gain:.35,rate:1.3});

    // Title Sequence (12.5 - 20.0s)
    s.music(diyJaunt,{from:12.5,to:20.0,gain:.52,fadeIn:.15,fadeOut:.2});
    asset('sound.product-reveal').cue(s,13.1,{gain:.55});
    s.q('commercial_pop',13.9,{gain:.48,rate:1.15});

    // Act 2: Living room setup & Summoning (20.0 - 66.0s)
    s.music(asset('music.jingle-suburb-uke').tune,{from:20.0,to:31.0,gain:.42,fadeOut:.2});
    s.q('paper_rustle',25.3,{gain:.55});
    s.q('book_drop',22.4,{gain:.42});

    // Allen key turning & summoning (31.0 - 43.0s)
    s.music(asset('music.horror-creep').tune,{from:31.0,to:36.2,gain:.46});
    s.q('impact_metal_clang',32.0,{gain:.42,rate:1.4});
    s.q('impact_metal_clang',33.4,{gain:.45,rate:1.15});
    asset('sound.suspense-build').cue(s,33.6,{gain:.55});
    asset('sound.magic-poof').cue(s,35.9,{gain:.75});
    asset('sound.haunted-house').cue(s,36.4,{gain:.5});
    s.music(victorianGhost,{from:36.2,to:66.0,gain:.48,fadeIn:.2,fadeOut:.2});
    s.q('commercial_pop',46.6,{gain:.4});
    s.q('whoosh_fast',55.0,{gain:.55});
    s.q('paper_rustle',60.8,{gain:.5});

    // Act 3: Cam-lock drop & Astral Plane Showstopper (66.0 - 118.0s)
    s.music(asset('music.caper-marimba').tune,{from:66.0,to:74.5,gain:.45});
    s.q('impact_metal_clang',73.5,{gain:.55,rate:1.9});
    asset('sound.record-scratch-stop').cue(s,74.2,{gain:.5});
    s.music(asset('music.horror-pulse').tune,{from:74.5,to:78.0,gain:.45});
    asset('sound.time-warp').cue(s,77.8,{gain:.65});
    s.music(astralWaltz,{from:78.0,to:94.0,gain:.52,fadeIn:.2,fadeOut:.2});
    s.q('commercial_sparkle',91.8,{gain:.65});

    // Upside-down reveal & flip argument (94.0 - 118.0s)
    s.music(asset('music.organ-intermission').tune,{from:94.0,to:106.0,gain:.46,fadeOut:.2});
    asset('sound.rimshot-button').cue(s,101.0,{gain:.55});
    s.music(diyJaunt,{from:106.0,to:118.0,gain:.5,fadeIn:.1});
    s.q('whoosh_fast',110.0,{gain:.6});
    asset('sound.slapstick-tumble').cue(s,115.1,{gain:.65});
    s.q('impact_thud',117.1,{gain:.75,rate:.75});

    // Act 4: Meatball Portal Finale, Credits & Tag Gag (118.0 - 165.0s)
    s.music(asset('music.epic-cathedral').tune,{from:118.0,to:131.0,gain:.48,fadeIn:.2,fadeOut:.2});
    asset('sound.wish-granted').cue(s,120.4,{gain:.75});
    asset('sound.time-warp').cue(s,131.0,{gain:.55});
    s.music(asset('music.hymn-jaunty').tune,{from:131.0,to:153.0,gain:.48,fadeIn:.2,fadeOut:.2});
    s.bed('amb_restaurant',133.5,141.6,.22);
    s.q('plate_clink',135.2,{gain:.45});
    s.q('plate_clink',147.6,{gain:.45});
    // Credits + Post-credit tag gag: continuous music all the way through 165.0s!
    s.music(diyJaunt,{from:153.0,to:165.0,gain:.5,fadeIn:.15,fadeOut:.15});
    s.q('commercial_pop',159.5,{gain:.5});
    asset('sound.rimshot-button').cue(s,163.8,{gain:.6});
  }
});
