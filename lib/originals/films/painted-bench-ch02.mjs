// COURT OF THE PAINTED BENCH — PART 2: EXHIBIT A (2:00–4:00 of the 10-minute episode).
// Straight, deadpan Judge-Judy small-claims television presided over by two Juggalo judges.
// Browser-safe: no @napi-rs/canvas or node: imports.
import {defineFilm,clamp,mix,ease} from '../cine.mjs';
import {place} from '../../assets/index.mjs';
import {
  INK,PAPER,GOLD,NAVY,CRIMSON,CAST,
  courtRoomBg,judgeActor,courtBench,gavelBlock,gavel,
  lawnmowerExhibit,tvOverlay,COURT_BED,gavelSlam
} from './painted-bench-art.mjs';

const push=(k,from,to,a,b)=>mix(a,b,k.p(from,to,'linear'));

// Wooden witness-stand rail or counsel table front.
function woodRail(k,x,y,w,h,plaque){
  k.rect(x,y,w,h,k.lin(0,y,0,y+h,'#72411d','#3e210e'),{stroke:INK,width:4});
  k.rr(x-10,y-16,w+20,20,5,'#93572a',{stroke:INK,width:3.5});
  if(plaque){
    const tw=Math.min(w-24,k.measure(plaque,{size:16,font:'Cardo'})+28);
    k.rr(x+w/2-tw/2,y+18,tw,28,4,GOLD,{stroke:INK,width:2.5});
    k.text(plaque,x+w/2,y+38,{size:16,font:'Cardo',fill:INK,quiet:true,small:true});
  }
}

// Standing witness microphone on the rail.
function witnessMic(k,x,y,s=1){
  k.layer({x,y,scale:s},()=>{
    k.rr(-18,0,36,10,4,'#22252e',{stroke:INK,width:2});
    k.line([[0,0],[-4,-42],[18,-62]],'#2b2f3a',4.5);
    k.ellipse(22,-65,11,7,'#16181f',{stroke:INK,width:2,rot:-20});
  });
}

// Yellow legal pad & pen on a table.
function legalPad(k,x,y,s=1,{rot=0}={}){
  k.layer({x,y,scale:s,rot},()=>{
    k.rr(-28,-38,56,76,3,'#f6e58d',{stroke:INK,width:2.5});
    k.rect(-28,-38,56,11,'#a83232');
    for(let i=0;i<5;i++)k.line([[-22,-16+i*10],[22,-16+i*10]],'#8fb3d9',1.4);
  });
}

// Clean courtroom lower-third tag positioned in upper-left safe zone (clear of faces, benches & captions).
function lowerTag(k,name,role,from,to){
  const u=k.inOut(from,to,.35,.3,'expoOut');
  if(u<=0)return;
  k.layer({x:32-(1-u)*420,y:106,alpha:u},()=>{
    const w=Math.max(k.measure(name,{size:24,weight:800}),k.measure(role,{size:16,weight:600}))+38;
    k.rr(0,-30,w,58,6,'#0d1628e0',{stroke:GOLD,width:2.5});
    k.rect(0,-30,7,58,CRIMSON);
    k.text(name,18,-4,{size:24,weight:800,fill:PAPER,align:'left',quiet:true});
    k.text(role,18,17,{size:16,weight:600,fill:GOLD,align:'left',quiet:true,small:true});
  });
}

// ---- SHOTS 0–30s: Direct Examination of Gord Halvorsen --------------------

function courtWideOpen(k){
  const z=push(k,0,5,1,1.05);
  courtRoomBg(k,{zoom:z,warm:.28});
  // Judges behind the mahogany bench (faces ~y=335; bench extends below feet)
  judgeActor(k,'jm',545,655,.92,{motion:'idle',emotion:'deadpan'});
  judgeActor(k,'jk',735,655,.92,{motion:'idle',emotion:'deadpan',flip:true});
  courtBench(k,400,430,480,240);
  gavelBlock(k,495,408,.48);
  gavel(k,495,406,.52,.95);
  // Bailiff alert to the left of the bench
  k.actor('bailiff',265,645,.92,{motion:'arms-folded',emotion:'deadpan'});
  // Gord on witness stand right of bench (rail covers legs)
  k.actor('gord',965,655,.94,{motion:'idle',emotion:'nervous',flip:true});
  woodRail(k,885,465,165,200,'WITNESS');
  witnessMic(k,935,450,.85);
  // Linda conducting direct from plaintiff podium left foreground
  k.actor('linda',195,770,1.22,{motion:'present',emotion:'confident',from:.7});
  woodRail(k,55,585,260,145,'PLAINTIFF');
  // Defense counsel & Voss right foreground
  k.actor('vance',1085,775,1.18,{motion:'idle',emotion:'deadpan',flip:true});
  k.actor('voss',1195,785,1.18,{motion:'arms-folded',emotion:'confident',flip:true});
  woodRail(k,980,585,295,145,'DEFENSE');
  tvOverlay(k);
}

function lindaDirect(k){
  const z=push(k,5,10.5,1.05,1.11);
  courtRoomBg(k,{zoom:z,x:620,y:355,warm:.26});
  // Mid-shot two-shot: Linda left questioning, Gord on witness stand right
  k.actor('linda',340,980,1.95,{motion:'present',emotion:'confident',from:5});
  k.actor('gord',930,955,1.88,{motion:'speaking',emotion:'warm',flip:true,from:5.3});
  woodRail(k,770,510,330,220,'WITNESS');
  witnessMic(k,855,495,1.1);
  legalPad(k,420,565,1.1,{rot:-8});
  lowerTag(k,'ATTY. LINDA PARK','Plaintiff Counsel',5.3,9.2);
  tvOverlay(k);
}

function gordWitness1(k){
  const z=push(k,10.5,16,1.14,1.22);
  courtRoomBg(k,{zoom:z,x:680,y:350,warm:.26});
  // Earnest witness close-up (face at y ~ 295, well above subtitles)
  k.actor('gord',640,1180,2.55,{motion:'present',emotion:'warm',flip:true,from:10.6});
  woodRail(k,340,515,600,225,'WITNESS');
  witnessMic(k,525,500,1.35);
  lowerTag(k,'GORD HALVORSEN','Plaintiff — Lawn Enthusiast',10.9,14.8);
  tvOverlay(k);
}

function benchTwoShot1(k){
  const z=push(k,16,21,1.12,1.18);
  courtRoomBg(k,{zoom:z,x:640,y:330,warm:.3});
  // Deadpan Juggalo judges behind the bench (faces at y ~ 280)
  judgeActor(k,'jm',475,880,1.75,{motion:'present',emotion:'deadpan',from:16.2});
  judgeActor(k,'jk',805,880,1.75,{motion:'think',emotion:'deadpan',flip:true,from:16});
  courtBench(k,180,468,920,260);
  gavelBlock(k,375,446,.72);
  gavel(k,375,444,.75,.92);
  legalPad(k,760,450,.95,{rot:5});
  tvOverlay(k);
}

function gordWitness2(k){
  const z=push(k,21,26,1.16,1.23);
  courtRoomBg(k,{zoom:z,x:680,y:350,warm:.26});
  k.actor('gord',630,1170,2.5,{motion:'speaking',emotion:'confident',flip:true,from:21.2});
  woodRail(k,340,515,600,225,'WITNESS');
  witnessMic(k,520,500,1.35);
  tvOverlay(k);
}

function defenseReaction1(k){
  const z=push(k,26,30,1.16,1.22);
  courtRoomBg(k,{zoom:z,x:690,y:360,warm:.28});
  // Vance Vellum taking notes, Sterling Voss smugly unbothered
  k.actor('vance',465,1020,2.05,{motion:'think',emotion:'deadpan'});
  k.actor('voss',845,1010,2.05,{motion:'arms-folded',emotion:'confident',flip:true});
  woodRail(k,160,520,960,220,'DEFENSE');
  legalPad(k,495,505,1.15,{rot:-5});
  lowerTag(k,'STERLING VOSS','Defendant',26.4,29.5);
  tvOverlay(k);
}

// ---- SHOTS 30–65s: EXHIBIT A — The Wrecked MulchMaster 3000 ---------------

function exhibitWheelIn(k){
  const u=ease.out(k.p(30.4,34.4,'linear'));
  const mx=mix(-120,640,u);
  courtRoomBg(k,{zoom:push(k,30,35.5,1,1.06),warm:.28});
  judgeActor(k,'jm',545,655,.92,{motion:'idle',emotion:'deadpan'});
  judgeActor(k,'jk',735,655,.92,{motion:'idle',emotion:'deadpan',flip:true});
  courtBench(k,400,430,480,240);
  k.actor('gord',965,655,.94,{motion:'concerned',emotion:'nervous',flip:true});
  woodRail(k,885,465,165,200,'WITNESS');
  // Linda gesturing toward the evidence cart
  k.actor('linda',195,770,1.22,{motion:'present',emotion:'confident',from:30.3});
  // Bailiff Marchetti wheeling Exhibit A into center court
  k.actor('bailiff',mx-140,720,1.15,{motion:u<1?'walk':'idle',emotion:'deadpan',from:30.4});
  lawnmowerExhibit(k,mx,680,1.02,{broken:true});
  tvOverlay(k);
}

function exhibitRackFocus1(k){
  // Stage3d rack-focus: starts sharp on mangled lawnmower (z=640), racks to Gord's earnest face (z=1500), then back slightly.
  const u1=k.p(37.6,39.4,'inOut');
  const u2=k.p(41.2,42.6,'inOut');
  const focus=mix(mix(640,1500,u1),760,u2);
  const camX=push(k,35.5,43,605,675);
  k.stage3d({x:camX,y:360,aperture:42,focus,lens:1000},[
    {z:2100,draw:()=>k.layer({x:640,y:360,scale:2.25},()=>k.layer({x:-640,y:-360},()=>place(k,'set.courtroom',640,720)))},
    {z:1500,draw:()=>{
      k.actor('gord',960,1040,2.15,{motion:'concerned',emotion:'nervous',flip:true,from:35.8});
      woodRail(k,770,515,380,220,'WITNESS');
    }},
    {z:1100,draw:()=>k.actor('linda',185,930,1.72,{motion:'present',emotion:'deadpan',from:35.5})},
    {z:640,draw:()=>lawnmowerExhibit(k,515,525,1.28,{broken:true})}
  ]);
  k.grade('golden',.24);
  tvOverlay(k);
}

function benchInspect1(k){
  const z=push(k,43,49,1.14,1.22);
  courtRoomBg(k,{zoom:z,x:640,y:330,warm:.3});
  // Judges leaning forward, deadpan mechanical inspection
  judgeActor(k,'jm',475,885,1.78,{motion:'point-left',emotion:'deadpan',from:43.2});
  judgeActor(k,'jk',805,885,1.78,{motion:'think',emotion:'suspicious',flip:true,from:43.5});
  courtBench(k,180,468,920,260);
  gavelBlock(k,375,446,.72);
  gavel(k,375,444,.75,.92);
  tvOverlay(k);
}

function exhibitDetail(k){
  const z=push(k,49,54.5,1.18,1.25);
  const tagU=k.p(49.5,50.1,'expoOut');
  courtRoomBg(k,{zoom:z,x:640,y:375,warm:.26});
  // Shaggy K visible in upper-right inspecting while mower dominates center-left
  judgeActor(k,'jk',960,880,1.65,{motion:'speaking',emotion:'deadpan',flip:true,from:49.3});
  courtBench(k,730,455,540,265,'HON. SHAGGY K');
  lawnmowerExhibit(k,410,545,1.42,{broken:true});
  // Crisp daytime-TV damage callout box
  if(tagU>0){
    k.layer({x:275,y:165,scale:mix(.85,1,tagU),alpha:tagU},()=>{
      k.rr(-195,-58,390,116,8,'#0d1628e6',{stroke:GOLD,width:3});
      k.text('EXHIBIT A · DAMAGE LOG',0,-26,{size:22,font:'Anton',weight:400,fill:GOLD,quiet:true});
      k.text('• Bent steel deck & axle',-170,6,{size:18,weight:700,fill:PAPER,align:'left',quiet:true,small:true});
      k.text('• Sheared blade spindle + duct tape',-170,34,{size:18,weight:700,fill:PAPER,align:'left',quiet:true,small:true});
    });
  }
  tvOverlay(k);
}

function exhibitRackFocus2(k){
  // Reverse rack-focus from Gord's earnest testimony to Sterling Voss looking away at defense table
  const u=k.p(57.2,58.8,'inOut');
  const focus=mix(860,1520,u);
  k.stage3d({x:push(k,54.5,60,620,670),y:360,aperture:40,focus,lens:1000},[
    {z:2100,draw:()=>k.layer({x:640,y:360,scale:2.25},()=>k.layer({x:-640,y:-360},()=>place(k,'set.courtroom',640,720)))},
    {z:1520,draw:()=>{
      k.actor('voss',950,1040,2.15,{motion:'arms-folded',emotion:'nervous',flip:true});
      woodRail(k,740,515,430,220,'DEFENSE');
    }},
    {z:860,draw:()=>{
      k.actor('gord',355,980,1.98,{motion:'speaking',emotion:'concerned',from:54.8});
      woodRail(k,145,510,410,220,'WITNESS');
    }}
  ]);
  k.grade('golden',.24);
  tvOverlay(k);
}

function benchInspect2(k){
  const z=push(k,60,65,1.12,1.18);
  courtRoomBg(k,{zoom:z,x:640,y:330,warm:.3});
  judgeActor(k,'jm',475,880,1.75,{motion:'speaking',emotion:'deadpan',from:60.3});
  judgeActor(k,'jk',805,880,1.75,{motion:'idle',emotion:'deadpan',flip:true});
  courtBench(k,180,468,920,260);
  gavelBlock(k,375,446,.72);
  gavel(k,375,444,.75,.95);
  tvOverlay(k);
}

// ---- SHOTS 65–95s: EXHIBIT B — $1,450 Invoice & Dry Objection -------------

function lindaExhibitB(k){
  const z=push(k,65,70,1.16,1.23);
  courtRoomBg(k,{zoom:z,x:600,y:355,warm:.26});
  k.actor('linda',565,1120,2.35,{motion:'present',emotion:'confident',from:65.2});
  // Crisp paper invoice held up near her hand
  k.layer({x:770,y:370,rot:7},()=>{
    k.rr(-58,-76,116,152,4,PAPER,{stroke:INK,width:3});
    k.rect(-46,-58,92,16,NAVY);
    for(let i=0;i<5;i++)k.line([[-42,-26+i*16],[42,-26+i*16]],'#6c5a46',2.5);
    k.rect(-42,50,84,12,CRIMSON,{alpha:.75});
  });
  tvOverlay(k);
}

function invoiceInsert(k){
  // Animated hardware-store repair invoice ($1,450)
  const slide=k.p(70,70.55,'expoOut');
  const stamp=k.p(71.4,71.8,'back');
  const hi=k.p(73.2,74.4,'inOut');
  courtRoomBg(k,{zoom:1.1,warm:.22});
  k.rect(0,0,1280,720,'#0b111d',{alpha:.58});
  const py=mix(620,308,slide);
  k.layer({x:640,y:py,rot:mix(-4,-1.2,slide)},()=>{
    // Paper shadow + sheet
    k.rr(-332,-242,676,472,10,'#00000055');
    k.rr(-340,-250,680,472,10,PAPER,{stroke:INK,width:4});
    // Header band
    k.rr(-324,-234,648,78,6,NAVY);
    k.text("HANK'S SMALL ENGINE & MOWER REPAIR",0,-198,{size:28,font:'Anton',weight:400,fill:GOLD,quiet:true});
    k.text('CERTIFIED ESTIMATE #8841  ·  JULY 16  ·  CUSTOMER: G. HALVORSEN',0,-168,{size:14,weight:700,fill:PAPER,quiet:true,small:true});
    // Column headers
    k.text('DESCRIPTION',-300,-128,{size:16,weight:800,fill:NAVY,align:'left',quiet:true,small:true});
    k.text('AMOUNT',300,-128,{size:16,weight:800,fill:NAVY,align:'right',quiet:true,small:true});
    k.line([[-308,-116],[308,-116]],INK,2);
    // Itemized rows
    const rows=[
      ['MulchMaster 3000 Crankshaft & Spindle Assembly','$640.00'],
      ['Steel Deck Hydraulic Straightening & Weld','$380.00'],
      ['Replacement Mulching Blade & Safety Guard Kit','$190.00'],
      ['Certified Shop Labor (3.0 hrs @ $80/hr)','$240.00']
    ];
    rows.forEach(([desc,amt],i)=>{
      const ry=-80+i*48;
      k.text(desc,-300,ry,{size:20,weight:600,fill:INK,align:'left',quiet:true,small:true});
      k.text(amt,300,ry,{size:21,font:'Courier 10 Pitch',weight:700,fill:INK,align:'right',quiet:true,small:true});
      k.line([[-308,ry+16],[308,ry+16]],'#cbbba0',1.5);
    });
    // Animated yellow highlighter sweep across total
    if(hi>0)k.rr(-308,116,616*hi,48,5,'#ffe14d',{alpha:.72});
    k.line([[-308,108],[308,108]],INK,3);
    k.text('TOTAL REPAIR ESTIMATE',-300,150,{size:26,font:'Anton',weight:400,fill:INK,align:'left',quiet:true});
    k.text('$1,450.00',300,150,{size:32,font:'Anton',weight:400,fill:CRIMSON,align:'right',quiet:true});
    // Red EXHIBIT B rubber stamp
    if(stamp>0){
      k.layer({x:215,y:-152,rot:-13,scale:mix(2.2,1,stamp),alpha:clamp(stamp)},()=>{
        k.rr(-104,-30,208,60,8,PAPER,{stroke:CRIMSON,width:5});
        k.text('EXHIBIT B',0,12,{size:34,font:'Anton',weight:400,fill:CRIMSON,quiet:true});
      });
    }
  });
  tvOverlay(k);
}

function vanceObjection(k){
  const z=push(k,77.5,83.5,1.18,1.25);
  courtRoomBg(k,{zoom:z,x:690,y:355,warm:.26});
  // Vance standing erect at defense table, dry procedural objection
  k.actor('vance',580,1110,2.3,{motion:'point-left',emotion:'deadpan',from:77.6});
  k.actor('voss',965,1030,1.9,{motion:'idle',emotion:'confident',flip:true});
  woodRail(k,220,520,920,210,'DEFENSE');
  legalPad(k,520,505,1.1,{rot:-6});
  lowerTag(k,'ATTY. VANCE VELLUM','Defense Counsel',77.8,82.4);
  tvOverlay(k);
}

function gavelOverrule(k){
  // Gavel slam at t=84.4s with crisp impact jolt
  const hit=k.t>=84.4;
  const jolt=k.on(84.4,84.72)?14*(1-(k.t-84.4)/.32):0;
  const sw=hit?1:k.on(84.05,84.4)?mix(.1,1,k.p(84.05,84.4,'in')):.15;
  k.cam({shake:jolt,zoom:push(k,83.5,89,1.03,1.09)},()=>{
    courtRoomBg(k,{zoom:1.16,x:630,y:330,warm:.3});
    judgeActor(k,'jm',560,950,1.98,{motion:'speaking',emotion:'deadpan',from:83.8});
    judgeActor(k,'jk',920,910,1.72,{motion:'idle',emotion:'deadpan',flip:true});
    courtBench(k,140,468,1000,260,'HON. VIOLENT M');
    gavelBlock(k,385,442,.92);
    gavel(k,385,440,.96,sw);
    if(k.on(84.4,84.65)){
      const r=mix(14,88,k.p(84.4,84.65,'out'));
      k.circle(385,442,r,null,{stroke:GOLD,width:5,alpha:1-k.p(84.4,84.65,'linear')});
    }
  });
  tvOverlay(k);
}

function lindaConfirms(k){
  const z=push(k,89,95,1.06,1.12);
  courtRoomBg(k,{zoom:z,x:640,y:355,warm:.27});
  k.actor('linda',345,980,1.95,{motion:'idle',emotion:'confident'});
  k.actor('gord',905,965,1.92,{motion:'speaking',emotion:'nervous',flip:true,from:89.3});
  woodRail(k,735,510,350,220,'WITNESS');
  witnessMic(k,830,495,1.1);
  tvOverlay(k);
}

// ---- SHOTS 95–120s: Judge Shaggy K Grills Gord & Direct Rests -------------

function shaggyGrill(k){
  const z=push(k,95,102.5,1.16,1.25);
  courtRoomBg(k,{zoom:z,x:660,y:330,warm:.3});
  // Tight Judge-Judy close-up on Judge Shaggy K (face at y ~ 275)
  judgeActor(k,'jk',640,1040,2.22,{motion:'point-left',emotion:'deadpan',flip:true,from:95.2});
  courtBench(k,140,468,1000,260,'HON. SHAGGY K');
  legalPad(k,860,450,1.05,{rot:6});
  tvOverlay(k);
}

function gordProducesText(k){
  const z=push(k,102.5,107.5,1.16,1.24);
  const lift=k.p(103.0,103.6,'back');
  courtRoomBg(k,{zoom:z,x:680,y:350,warm:.26});
  k.actor('gord',610,1170,2.5,{motion:'present',emotion:'excited',flip:true,from:102.6});
  woodRail(k,320,515,640,225,'WITNESS');
  witnessMic(k,505,500,1.3);
  // Printed text screenshot held up proudly
  k.layer({x:790,y:mix(560,365,lift),rot:mix(12,-5,lift)},()=>{
    k.rr(-62,-82,124,164,4,PAPER,{stroke:INK,width:3});
    k.rr(-48,-58,64,22,8,'#d0d6e0');
    k.rr(-14,-26,64,22,8,'#3a86ff');
    k.rr(-48,6,68,26,8,'#d0d6e0');
  });
  tvOverlay(k);
}

function textInsert(k){
  // Crisp printed SMS thread marked Exhibit C
  const slide=k.p(107.5,108.05,'expoOut');
  const stamp=k.p(108.4,108.8,'back');
  courtRoomBg(k,{zoom:1.1,warm:.22});
  k.rect(0,0,1280,720,'#0b111d',{alpha:.58});
  k.layer({x:640,y:mix(620,308,slide),rot:mix(3,1,slide)},()=>{
    k.rr(-322,-232,656,456,10,'#00000055');
    k.rr(-330,-240,660,456,10,PAPER,{stroke:INK,width:4});
    k.rr(-314,-224,628,58,6,NAVY);
    k.text('PRINTED SMS THREAD  ·  HALVORSEN / VOSS',0,-188,{size:24,font:'Anton',weight:400,fill:GOLD,quiet:true});
    // Message 1: Voss
    k.text('STERLING VOSS · JUL 14, 9:12 AM',-290,-138,{size:14,weight:800,fill:'#4e5968',align:'left',quiet:true,small:true});
    k.rr(-295,-126,475,62,14,'#dde3ec',{stroke:'#b8c2d1',width:2});
    k.text('"Hey Gord, can I borrow the MulchMaster?',-275,-100,{size:19,weight:600,fill:INK,align:'left',quiet:true,small:true});
    k.text('Just doing the front strip."',-275,-76,{size:19,weight:600,fill:INK,align:'left',quiet:true,small:true});
    // Message 2: Gord
    k.text('GORD HALVORSEN · JUL 14, 9:14 AM',290,-34,{size:14,weight:800,fill:'#1c4e80',align:'right',quiet:true,small:true});
    k.rr(-145,-22,440,56,14,'#1d5fa7',{stroke:NAVY,width:2});
    k.text('"Sure, just watch the edging stones."',275,13,{size:19,weight:600,fill:'#ffffff',align:'right',quiet:true,small:true});
    // Message 3: Voss
    k.text('STERLING VOSS · JUL 14, 8:47 PM',-290,68,{size:14,weight:800,fill:'#4e5968',align:'left',quiet:true,small:true});
    k.rr(-295,80,470,64,14,'#dde3ec',{stroke:'#b8c2d1',width:2});
    k.text('"Left it by your garage.',-275,107,{size:19,weight:600,fill:INK,align:'left',quiet:true,small:true});
    k.text('Runs a little loud now."',-275,131,{size:19,weight:700,fill:CRIMSON,align:'left',quiet:true,small:true});
    // Exhibit C stamp
    if(stamp>0){
      k.layer({x:210,y:152,rot:-10,scale:mix(2.2,1,stamp),alpha:clamp(stamp)},()=>{
        k.rr(-104,-30,208,60,8,PAPER,{stroke:CRIMSON,width:5});
        k.text('EXHIBIT C',0,12,{size:34,font:'Anton',weight:400,fill:CRIMSON,quiet:true});
      });
    }
  });
  tvOverlay(k);
}

function lindaRests(k){
  const z=push(k,112.5,116.5,1.02,1.06);
  courtRoomBg(k,{zoom:z,warm:.28});
  judgeActor(k,'jm',545,655,.92,{motion:'idle',emotion:'deadpan'});
  judgeActor(k,'jk',735,655,.92,{motion:'idle',emotion:'deadpan',flip:true});
  courtBench(k,400,430,480,240);
  k.actor('bailiff',265,645,.92,{motion:'arms-folded',emotion:'deadpan'});
  k.actor('gord',965,655,.94,{motion:'idle',emotion:'warm',flip:true});
  woodRail(k,885,465,165,200,'WITNESS');
  k.actor('linda',205,770,1.22,{motion:'speaking',emotion:'confident',from:112.6});
  woodRail(k,55,585,260,145,'PLAINTIFF');
  k.actor('vance',1085,775,1.18,{motion:'think',emotion:'deadpan',flip:true});
  k.actor('voss',1195,785,1.18,{motion:'arms-folded',emotion:'confident',flip:true});
  woodRail(k,980,585,295,145,'DEFENSE');
  // Exhibit A still resting in center court
  lawnmowerExhibit(k,640,680,.82,{broken:true});
  tvOverlay(k);
}

function yourWitness(k){
  const tap=k.t>=117.1;
  const sw=tap?1:k.on(116.85,117.1)?mix(.25,1,k.p(116.85,117.1,'in')):.3;
  courtRoomBg(k,{zoom:push(k,116.5,120,1.12,1.18),x:640,y:330,warm:.3});
  judgeActor(k,'jm',475,885,1.78,{motion:'speaking',emotion:'deadpan',from:116.8});
  judgeActor(k,'jk',805,885,1.78,{motion:'idle',emotion:'deadpan',flip:true});
  courtBench(k,180,468,920,260);
  gavelBlock(k,375,446,.72);
  gavel(k,375,444,.75,sw);
  tvOverlay(k);
}

const SHOTS=[
  [0,courtWideOpen],
  [5,lindaDirect],
  [10.5,gordWitness1],
  [16,benchTwoShot1],
  [21,gordWitness2],
  [26,defenseReaction1],
  [30,exhibitWheelIn],
  [35.5,exhibitRackFocus1],
  [43,benchInspect1],
  [49,exhibitDetail],
  [54.5,exhibitRackFocus2],
  [60,benchInspect2],
  [65,lindaExhibitB],
  [70,invoiceInsert],
  [77.5,vanceObjection],
  [83.5,gavelOverrule],
  [89,lindaConfirms],
  [95,shaggyGrill],
  [102.5,gordProducesText],
  [107.5,textInsert],
  [112.5,lindaRests],
  [116.5,yourWitness]
];

export default defineFilm({
  id:'painted-bench-ch02',
  title:'COURT OF THE PAINTED BENCH — PART 2: EXHIBIT A',
  tagline:'A borrowed mower. A bent blade. Strictly by the book.',
  seconds:120,
  cast:CAST,
  lines:[
    {from:.7,to:5.0,who:'linda',text:'Mr. Halvorsen, please tell the court what happened on July fourteenth.'},
    {from:5.3,to:10.2,who:'gord',text:'My neighbor Sterling Voss asked to borrow my MulchMaster 3000 mower.'},
    {from:10.6,to:15.8,who:'gord',text:'It was six months old, spotless, garage-kept, and ran like a Swiss watch.'},
    {from:16.2,to:20.8,who:'jm',text:'Self-propelled, Mr. Halvorsen? Or standard push model? Be specific.'},
    {from:21.2,to:25.8,who:'gord',text:'Self-propelled, Your Honor. Four-stroke engine, mulching bag, fresh plug.'},
    {from:26.2,to:29.8,who:'jk',text:'Noted. Continue your direct examination, counselor.'},
    {from:30.3,to:35.2,who:'linda',text:"Your Honors, I ask the bailiff to wheel out Plaintiff's Exhibit A."},
    {from:35.8,to:42.6,who:'gord',text:"That's my MulchMaster, Your Honors. Look at the deck. He bent the whole frame."},
    {from:43.2,to:48.8,who:'jm',text:'Look at that spindle, Shaggy. That is not normal grass wear.'},
    {from:49.3,to:54.3,who:'jk',text:"That deck hit concrete, or a decorative boulder. Grass doesn't shear steel."},
    {from:54.8,to:59.8,who:'gord',text:"He rolled it up my driveway at dusk and texted, 'Runs a little loud.'"},
    {from:60.3,to:64.6,who:'jm',text:'Exhibit A is admitted into the record. Proceed, Ms. Park.'},
    {from:65.2,to:69.8,who:'linda',text:"Next, I offer Exhibit B — a repair invoice from Hank's Small Engine."},
    {from:70.4,to:77.0,who:'linda',text:'New crankshaft, deck straightening, blades, and labor: fourteen hundred fifty dollars.'},
    {from:77.6,to:83.2,who:'vance',text:"Objection, foundation — we haven't established the mower's prior maintenance log."},
    {from:83.8,to:88.8,who:'jm',text:"Overruled. It's a certified repair estimate, Mr. Vellum, not a space shuttle."},
    {from:89.3,to:94.6,who:'gord',text:'I paid the deposit out of pocket, and Sterling refused to cover a dime.'},
    {from:95.2,to:102.2,who:'jk',text:"Did you get a text? A receipt? Don't tell me 'he's my neighbor,' Mr. Halvorsen, neighbors are why I have a job."},
    {from:102.6,to:107.3,who:'gord',text:'I printed the whole text thread, Your Honor! July fourteenth, nine-twelve a.m.'},
    {from:107.7,to:112.2,who:'jk',text:'Marked as Exhibit C. Thank you for coming prepared, Mr. Halvorsen.'},
    {from:112.6,to:116.4,who:'linda',text:'No further questions, Your Honors. Plaintiff rests direct.'},
    {from:116.8,to:119.8,who:'jm',text:'Your witness, counselor.'}
  ],
  draw(k){
    k.captionStyle={y:652,size:29,bg:'#0d1628e6',fill:PAPER,accent:GOLD};
    let shot=SHOTS[0][1];
    for(const [at,fn] of SHOTS)if(k.t>=at)shot=fn;
    shot(k);
  },
  sound(s){
    // Continuous courtroom room tone (zero silent seconds)
    s.bed('amb_office',0,120,.26);
    s.bed('amb_banquet_hall',0,120,.14);
    // Daytime courtroom procedural groove with brief dry drop for Vance's objection
    s.music(COURT_BED,{from:0,to:42.8,gain:.28});
    s.music(COURT_BED,{from:43.2,to:77.5,gain:.26});
    s.music(COURT_BED,{from:83.8,to:120,gain:.28});
    // Grounded courtroom foley
    s.q('paper_rustle',.4,{gain:.34,pan:-.25});
    s.q('chair_scrape',5.1,{gain:.28,pan:.25});
    s.q('clipboard_clack',16.0,{gain:.32,pan:-.15});
    s.q('paper_rustle',26.1,{gain:.3,pan:.35});
    s.q('chair_scrape',30.3,{gain:.36,pan:-.25});
    s.q('impact_thud',34.2,{gain:.3,rate:.9});
    s.q('clipboard_clack',43.0,{gain:.34});
    s.q('paper_rustle',65.0,{gain:.42,pan:-.2});
    s.q('clipboard_clack',70.2,{gain:.38});
    s.q('chair_scrape',77.5,{gain:.4,pan:.35});
    gavelSlam(s,84.4,{gain:.55});
    s.q('paper_rustle',102.6,{gain:.44,pan:.15});
    s.q('clipboard_clack',107.6,{gain:.38});
    s.q('paper_rustle',112.5,{gain:.38,pan:-.3});
    gavelSlam(s,117.1,{gain:.38});
  }
});
