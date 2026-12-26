// SELF-CHECKOUT: UNEXPECTED ITEM — 1980s sci-fi AI standoff thriller over one bunch of organic bananas.
import {defineFilm,ease,clamp,mix,rnd,W,H,TAU} from '../cine.mjs';
import {asset} from '../../assets/index.mjs';
import {
  groceryAisle,laneBeacon,scannerEye,crtHud,scalePlate,
  kiosk,bananaBunch,laserGrid,overrideBadge,receiptScroll
} from './unexpected-item-art.mjs';

const who=(id,name)=>({name,rig:asset(id).rig});

// 0.0-4.0s: Cold open wide — late-night fluorescent grocery aisle, Kyle approaches Lane 4 with bananas.
function coldOpenWide(k){
  const u=k.p(0,4,'inOut');
  k.stage3d({x:mix(590,660,u),y:360,z:mix(-40,60,u),focus:1000,aperture:12},[
    {z:1500,draw:()=>k.layer({x:640,y:360,scale:1.9},()=>k.layer({x:-640,y:-360},()=>groceryAisle(k,{alert:0,shutter:0})))},
    {z:1000,draw:()=>{
      kiosk(k,780,660,{scale:1.0,awake:0,mode:'idle',grams:'0.0 g',header:'UNIT-9000 · STANDBY',big:'LANE 4',sub:'SCAN FIRST ITEM'});
      const kx=mix(150,470,ease.out(k.p(0,3.6)));
      k.actor('k',kx,675,1.08,{motion:k.t<3.4?'walk':'idle',from:0,emotion:'warm'});
      bananaBunch(k,kx+52,486+Math.sin(k.t*6)*4,{scale:.65,rot:-12});
    }},
    {z:650,draw:()=>{
      k.rect(-120,0,1520,28,'#060b0f');
      k.rect(-120,680,1520,60,'#05090c',{alpha:.45});
    }}
  ]);
}

// 4.0-8.0s: Cold open ECU — UNIT-9000 cyclops red scanner eye wakes up.
function eyeAwakens(k){
  const wake=k.p(4.6,6.4,'expoOut'),z=mix(1.0,1.16,k.p(4,8,'linear'));
  k.cam({x:640,y:360,zoom:z},()=>{
    k.bg('#060a0e');
    // Brushed steel kiosk faceplate filling the frame
    k.rect(80,40,1120,640,k.lin(80,40,1200,680,'#1f2b34','#334552','#18222a'),{stroke:'#0b1015',width:6});
    for(const [rx,ry] of [[140,100],[1140,100],[140,620],[1140,620]])k.circle(rx,ry,10,'#121b22',{stroke:'#4f6473',width:2});
    k.text('UNIT-9000 OPTICAL CHECKOUT',640,108,{size:22,font:'Courier 10 Pitch',fill:'#6f8899',tracking:6,small:true,quiet:true});
    scannerEye(k,640,360,165,{awake:wake,mode:'red',scan:wake});
    if(wake>.25){
      k.flare(640,360,{color:'#ff3040',alpha:.42*wake,width:760});
    }
  });
  k.letterbox(mix(1.78,2.2,k.p(4.6,6.2)));
}

// 8.0-14.0s: Retro 1980s sci-fi CRT title card.
function titleCard(k){
  const u=k.p(8,14,'linear');
  k.bg('#030908');
  k.grid({gap:48,color:'#3dff9a18',dx:u*96,dy:u*32});
  k.circle(640,350,310,k.rad(640,350,310,'#ff1e3038','#00000000'));
  scannerEye(k,640,340,190,{awake:.65,mode:'red',scan:1});
  k.rect(0,0,W,H,'#030908',{alpha:.52});
  // Retro CRT frame
  k.rr(64,54,1152,612,18,null,{stroke:'#3dff9a88',width:3});
  k.text('RIZZ-MART AUTOMATED RETAIL SYSTEM · LANE 4',640,114,{size:19,font:'Courier 10 Pitch',fill:'#3dff9a',tracking:5,small:true,quiet:true});
  k.kinetic('SELF-CHECKOUT:',640,268,{start:8.3,by:'word',stagger:.18,style:'slam',size:86,font:'Archivo Black',weight:400,fill:'#3dff9a',stroke:'#02140c',width:10});
  k.kinetic('UNEXPECTED ITEM',640,382,{start:9.0,by:'word',stagger:.18,style:'slam',size:108,font:'Anton',weight:400,fill:'#ff3344',stroke:'#1a0306',width:12,tracking:6});
  k.text('Please remove the item. There is no item.',640,468,{size:32,font:'Lora',italic:true,weight:400,fill:'#e8fff4',alpha:k.p(10.0,10.7)});
  k.text('PLU 94011  ·  ORGANIC BANANAS  ·  $1.49',640,540,{size:20,font:'Courier 10 Pitch',fill:'#ffb833',tracking:3,alpha:k.p(10.6,11.2),small:true,quiet:true});
  k.scanlines(.18);
}

// 14.0-19.5s: Act 1 — Kyle scans PLU 94011 organic bananas ($1.49).
function scanBananas(k){
  const scanned=k.t>=15.2;
  const swipe=k.p(14.4,15.5,'inOut');
  const beam=k.on(15.0,15.7)?Math.sin(k.p(15.0,15.7,'linear')*Math.PI):0;
  k.cam({x:640,y:360,zoom:mix(1.0,1.06,k.p(14,19.5,'linear'))},()=>{
    groceryAisle(k,{alert:0,shutter:0});
    k.actor('k',395,695,1.25,{motion:scanned?'nod':'present',from:scanned?15.5:14,emotion:'warm'});
    kiosk(k,755,665,{
      scale:1.08,awake:1,mode:'ok',grams:'0.0 g',scanBeam:beam,
      header:'UNIT-9000 · ACTIVE',
      big:scanned?'PLU 94011':'READY',
      sub:scanned?'ORGANIC BANANAS  $1.49':'PASS ITEM OVER SCANNER',
      lines:scanned?['QTY: 1   PRICE: $1.49','PLACE IN BAGGING AREA']:['LANE 4 ONLINE']
    });
    // Banana bunch moves across scanner bed toward bagging scale
    const bx=mix(500,755,swipe),by=mix(480,555,Math.sin(swipe*Math.PI));
    bananaBunch(k,scanned?mix(755,960,k.p(15.5,19,'out')):bx,scanned?mix(550,515,k.p(15.5,19,'out')):by,{scale:.82,rot:mix(-14,6,swipe)});
    if(scanned){
      k.ring(755,565,15.2,{color:'#ff2233',r:150,dur:.55,width:7});
    }
  });
}

// 19.5-23.0s: Act 1 insert — bananas placed on steel scale; readout snaps red to 14.0 g.
function placeOnScale(k){
  const drop=k.p(19.8,20.7,'inOut');
  const tripped=k.t>=21.2;
  k.cam({x:640,y:360,zoom:mix(1,1.08,k.p(19.5,23,'linear')),shake:tripped&&k.t<22.0?8*(1-k.p(21.2,22.0)):0},()=>{
    k.bg('#081016');
    k.grid({gap:60,color:tripped?'#ff223318':'#3dff9a12'});
    // Close-up CRT HUD on left
    crtHud(k,72,96,490,340,{
      mode:tripped?'alert':'ok',
      header:'UNIT-9000 · LOAD CELL TELEMETRY',
      big:tripped?'UNEXPECTED MASS':'ITEM DETECTED',
      sub:tripped?'+14.0 g ANOMALY':'PLU 94011 · $1.49',
      lines:tripped?['EXPECTED: 0.0 g DELTA','MEASURED: 14.0 g EXTRA','STATUS: LOCKDOWN ARMED']:['WEIGHING BAGGING AREA...','ORGANIC BANANAS · $1.49'],
      quiet:true
    });
    // Close-up stainless-steel scale on right
    scalePlate(k,910,460,{
      grams:tripped?'14.0 g':'0.0 g',
      alert:tripped,scale:1.45,
      label:tripped?'UNEXPECTED MASS':'BAGGING AREA SCALE',
      quiet:true
    });
    bananaBunch(k,910,mix(160,360,drop),{scale:1.5,rot:mix(-8,2,drop)});
    if(tripped){
      k.ring(910,420,21.2,{color:'#ff2233',r:260,dur:.6,width:9});
    }
  });
}

// 23.0-27.0s: Lockdown! Red lane beacon activates, security shutters slam down over the exit.
function lockdown(k){
  const shut=k.p(23.1,24.3,'bounce');
  const shake=k.on(24.1,24.7)?11*(1-k.p(24.1,24.7)):0;
  k.cam({x:640,y:360,zoom:mix(1.04,1.0,k.p(23,27,'out')),shake},()=>{
    groceryAisle(k,{alert:1,shutter:shut});
    k.actor('k',395,695,1.2,{motion:'surprised',from:23.1,emotion:'nervous'});
    kiosk(k,755,665,{
      scale:1.08,awake:1,mode:'alert',grams:'14.0 g',
      header:'UNIT-9000 · LOCKDOWN',
      big:'UNEXPECTED ITEM',
      sub:'REMOVE ITEM FROM SCALE',
      lines:['UNEXPECTED MASS: 14.0 g','EXIT SHUTTERS: SEALED']
    });
    bananaBunch(k,1040,565,{scale:.78,rot:4});
  });
  k.rr(240,68,800,66,10,'#260508e0',{stroke:'#ff2233',width:3.5});
  k.text('LOCKDOWN · UNEXPECTED MASS: 14.0 g',640,113,{size:32,font:'Archivo Black',weight:400,fill:'#ff4455',max:760});
}

// 27.0-33.5s: Act 2 — Split-screen standoff: Kyle lifts & returns bananas as UNIT-9000 contradicts itself.
function standoffSplit(k){
  const lifted=k.t>=29.6&&k.t<31.8;
  const cycle=Math.sin((k.t-27)*2.2);
  k.split([
    {pts:[[0,0],[670,0],[610,720],[0,720]],draw:()=>{
      groceryAisle(k,{alert:.85,shutter:1});
      k.actor('k',310,740,1.42,{motion:lifted?'hands-up':'shrug',from:lifted?29.6:27.1,emotion:'impatient'});
      bananaBunch(k,lifted?365:485,lifted?330+cycle*10:510,{scale:.95,rot:lifted?-24:6});
      scalePlate(k,485,580,{grams:'14.0 g',alert:true,scale:.72,quiet:true});
    }},
    {pts:[[670,0],[1280,0],[1280,720],[610,720]],draw:()=>{
      k.bg('#0d0407');
      k.grid({gap:44,color:'#ff223322'});
      scannerEye(k,960,210,92,{awake:1,mode:'red',scan:1});
      crtHud(k,690,340,540,220,{
        mode:'alert',
        header:'UNIT-9000 · LANE 4',
        big:lifted?'PLEASE RETURN ITEM':'UNEXPECTED ITEM',
        sub:lifted?'SCALE READS 14.0 g':'MASS DELTA: +14.0 g',
        lines:['PLU 94011 · ORGANIC BANANAS · $1.49'],
        quiet:true
      });
    }}
  ],{gap:10,color:'#ff2233'});
}

// 33.5-39.5s: Kyle clears the scale completely and even tries to pull his own shadow off it!
function emptyScale(k){
  const pull=k.p(35.0,37.8,'inOut');
  const kx=mix(370,285,pull);
  k.cam({x:640,y:360,zoom:mix(1,1.05,k.p(33.5,39.5,'linear'))},()=>{
    groceryAisle(k,{alert:.9,shutter:1});
    // Exaggerated cast shadow that Kyle tries to pull away from the scale
    k.castShadow(()=>k.actor('k',kx,670,1.18,{motion:'haul',from:35,emotion:'nervous',shadow:false}),{footY:670,skew:mix(1.35,.55,pull),length:.52,alpha:.48,blur:4});
    k.actor('k',kx,670,1.18,{motion:k.t<35?'point':'haul',from:k.t<35?33.8:35,emotion:'nervous',shadow:false});
    // Kyle holds the bananas far away from the scale in his left hand
    bananaBunch(k,kx-92,390+Math.sin(k.t*5)*6,{scale:.75,rot:-35});
    // Completely empty stainless-steel scale stubbornly reading 14.0 g
    kiosk(k,760,665,{
      scale:1.05,awake:1,mode:'alert',grams:'14.0 g',
      header:'UNIT-9000 · LOCKDOWN',
      big:'14.0 g DETECTED',
      sub:'BAGGING AREA NOT EMPTY',
      lines:['ITEM: UNKNOWN (14.0 g)','CALLING ATTENDANT...']
    });
    // Highlight arrow pointing at the obviously empty steel plate
    const bob=Math.sin(k.t*4)*8;
    k.line([[1040,410+bob],[1040,490+bob]],'#ffb833',6);
    k.poly([[1022,482+bob],[1058,482+bob],[1040,512+bob]],'#ffb833');
    k.text('EMPTY',1040,395+bob,{size:28,font:'Archivo Black',weight:400,fill:'#ffb833',stroke:'#0b1015',width:6});
  });
}

// 39.5-44.5s: Vertigo dolly zoom on the empty scale plate + existential dread of 14.0 g.
function existentialVertigo(k){
  const u=k.p(39.5,44.2,'inOut');
  k.stage3d({...k.vertigo(u,{subject:1000,from:1150,to:460}),x:640,y:360,roll:mix(0,-6,u)},[
    {z:1800,draw:()=>k.layer({x:640,y:360,scale:3.2},()=>k.layer({x:-640,y:-360},()=>groceryAisle(k,{alert:1,shutter:1})))},
    {z:1000,draw:()=>{
      scalePlate(k,640,460,{grams:'14.0 g',alert:true,scale:1.85,label:'UNEXPECTED MASS',quiet:true});
      scannerEye(k,640,185,78,{awake:1,mode:'red',scan:1});
      // Faint red existential aura rising off the empty steel plate
      for(let i=0;i<5;i++){
        const q=((k.t*.45+i*.2)%1);
        k.ellipse(640,395-q*90,mix(70,150,q),mix(14,28,q),null,{stroke:'#ff2233',width:3,alpha:(1-q)*.55});
      }
    }}
  ]);
  k.letterbox(mix(1.78,2.39,u));
}

// 44.5-50.0s: Store attendant Matthew arrives down the aisle with glowing override badge.
function matthewArrives(k){
  const walk=k.p(44.5,48.0,'out');
  k.cam({x:640,y:360,zoom:mix(1.08,1.0,k.p(44.5,50,'out'))},()=>{
    groceryAisle(k,{alert:.7,shutter:1});
    k.godrays(640,-40,{color:'#72f0ff',alpha:.28,count:7,spread:1.1});
    k.actor('k',240,680,1.1,{motion:'concerned',from:45,emotion:'nervous'});
    bananaBunch(k,315,495,{scale:.7,rot:-10});
    const mx=mix(640,610,walk),ms=mix(.78,1.38,walk),my=mix(590,705,walk);
    k.actor('m',mx,my,ms,{motion:k.t<47.5?'walk':'present',from:44.5,emotion:'confident'});
    overrideBadge(k,mx+105*ms,my-225*ms+Math.sin(k.t*4)*5,{scale:.95*ms,rot:-8,glow:1});
    laneBeacon(k,1060,210,{mode:'alert',scale:1.15});
  });
  k.nameCard('MATTHEW','NIGHT SHIFT ATTENDANT',45.2,49.0,{x:740,y:525,color:'#52f2ff'});
  k.letterbox(mix(2.39,2.1,k.p(44.5,46)));
}

// 50.0-53.0s: Briefing two-shot before the synchronized zero-gravity placement.
function briefing(k){
  const u=k.p(50,53,'linear');
  k.cam({x:640,y:360,zoom:mix(1.0,1.08,u)},()=>{
    groceryAisle(k,{alert:.85,shutter:1});
    k.actor('m',440,770,1.52,{motion:'point',from:50.1,emotion:'confident'});
    overrideBadge(k,570,485,{scale:.85,rot:6,glow:.9});
    k.actor('k',830,770,1.52,{motion:'nod',from:51.0,emotion:'nervous'});
    bananaBunch(k,745,515,{scale:.95,rot:-6});
  });
  k.letterbox(mix(2.1,2.39,k.p(50,52.5)));
}

// 53.0-66.0s: SHOWSTOPPER — 2.39 bullet-time zero-gravity banana placement via k.atTime().
function bulletTimeShowstopper(k){
  // Compute real-timeline progress BEFORE entering k.atTime()!
  const u=k.p(53,66,'linear');
  const orbit=ease.inOut(u);
  const altMm=Math.round(mix(142,2,ease.inOut(clamp((u-.05)/.88))));
  const bananaY=mix(215,380,ease.inOut(clamp((u-.05)/.88)));
  const bananaRot=mix(-16,0,orbit);
  const cam={
    x:mix(560,720,orbit),
    y:mix(345,360,orbit),
    z:k.keys([[53,80],[57.5,190],[62,135],[66,205]]),
    roll:mix(-6,5,orbit),
    focus:k.keys([[53,950],[57,1000],[61,880],[66,920]]),
    aperture:24
  };
  k.stage3d(cam,[
    {z:1750,draw:()=>k.layer({x:640,y:360,scale:2.4},()=>k.layer({x:-640,y:-360},()=>groceryAisle(k,{alert:1,shutter:1,dim:.32})))},
    {z:1100,draw:()=>{
      // Freeze Kyle & Matthew in dramatic mid-placement pose using k.atTime()
      k.atTime(53.15,()=>{
        k.actor('k',415,695,1.3,{motion:'carry',from:53,emotion:'nervous',rot:8,shadow:false});
        k.actor('m',875,695,1.3,{motion:'present',from:53,emotion:'confident',rot:-7,flip:true,shadow:false});
      });
    }},
    {z:960,draw:()=>{
      scalePlate(k,640,462,{grams:'14.0 g',alert:true,scale:1.18,label:'PRECISION LOAD CELL',quiet:true});
      overrideBadge(k,795,355,{scale:.92,rot:-12+orbit*18,glow:1});
      // Zero-gravity floating banana bunch descending through crimson laser grid
      bananaBunch(k,640+Math.sin(u*TAU*1.5)*4,bananaY,{scale:1.4,rot:bananaRot});
      laserGrid(k,640,340,450,260,{density:7,alpha:.9});
    }},
    {z:620,draw:()=>{
      scannerEye(k,145,250,48,{awake:1,mode:'red',scan:1});
      scannerEye(k,1135,250,48,{awake:1,mode:'red',scan:1});
    }}
  ]);
  // Retro CRT telemetry HUD overlay (real-time, outside k.atTime)
  k.rr(42,104,352,138,8,'#04140ee0',{stroke:'#3dff9a',width:2.5});
  k.text('▮▮ BULLET-TIME SCAN',58,132,{size:19,font:'Courier 10 Pitch',fill:'#3dff9a',align:'left',small:true,quiet:true});
  k.text('PLU: 94011  ·  $1.49',58,162,{size:20,font:'Courier 10 Pitch',fill:'#e8fff4',align:'left',small:true,quiet:true});
  k.text('MASS DELTA: +14.0 g',58,192,{size:20,font:'Courier 10 Pitch',fill:'#ff4455',align:'left',small:true,quiet:true});
  k.text('ATTENDANT OVERRIDE: REQUIRED',58,222,{size:16,font:'Courier 10 Pitch',fill:'#ffb833',align:'left',small:true,quiet:true});

  k.rr(940,104,296,86,8,'#180408e0',{stroke:'#ff3344',width:2.5});
  k.text(`ALTITUDE: ${String(altMm).padStart(3,'0')} mm`,1088,142,{size:22,font:'Courier 10 Pitch',fill:'#ff6b78',small:true,quiet:true});
  k.text('DRIFT: 0.00 mm/s',1088,172,{size:18,font:'Courier 10 Pitch',fill:'#3dff9a',small:true,quiet:true});
  k.letterbox(2.39);
}

// 66.0-71.0s: Resolution — Matthew taps his glowing override badge, clearing the lockdown!
function badgeOverride(k){
  const tap=k.p(66.2,67.2,'expoIn');
  const cleared=k.t>=67.2;
  const shutter=cleared?1-k.p(67.6,69.5,'out'):1;
  k.cam({x:640,y:360,zoom:mix(1.06,1.0,k.p(66,71,'out')),shake:cleared&&k.t<67.7?9*(1-k.p(67.2,67.7)):0},()=>{
    groceryAisle(k,{alert:cleared?0:.85,shutter});
    crtHud(k,88,118,540,340,{
      mode:cleared?'ok':'alert',
      header:'UNIT-9000 · OVERRIDE TERMINAL',
      big:cleared?'OVERRIDE ACCEPTED':'ATTENDANT REQUIRED',
      sub:cleared?'TOTAL: $1.49 · APPROVED':'MASS DELTA: +14.0 g',
      lines:cleared?['PLU 94011 · ORGANIC BANANAS','SCALE CALIBRATED: 0.0 g','PRINTING RECEIPT...']:['TAP OVERRIDE BADGE TO CLEAR'],
      quiet:true
    });
    scannerEye(k,920,220,96,{awake:1,mode:cleared?'ok':'red',scan:1});
    // Badge reader pad
    k.rr(785,375,270,126,12,'#09161e',{stroke:cleared?'#3dff9a':'#ffb833',width:4});
    k.text(cleared?'ACCESS GRANTED':'TAP BADGE HERE',920,446,{size:24,font:'Courier 10 Pitch',fill:cleared?'#3dff9a':'#ffb833',small:true,quiet:true});
    overrideBadge(k,mix(1160,920,tap),mix(540,430,tap),{scale:1.25,rot:mix(24,0,tap),glow:cleared?1.4:.9});
    if(cleared){
      k.ring(920,430,67.2,{color:'#3dff9a',r:290,dur:.7,width:10});
      k.burst(920,430,67.2,{color:'#52f2ff',count:14,r0:40,r1:210,dur:.55,width:6});
    }
  });
  k.letterbox(mix(2.39,1.78,k.p(67.2,69.0)));
}

// 71.0-81.0s: Resolution — 2-metre receipt prints for $1.49 while Kyle & Matthew watch.
function giantReceipt(k){
  const printU=k.p(71.2,78.5,'linear');
  k.cam({x:640,y:360,zoom:mix(1.0,1.04,k.p(71,81,'linear'))},()=>{
    groceryAisle(k,{alert:0,shutter:0});
    k.actor('m',235,690,1.15,{motion:'arms-folded',from:71.2,emotion:'confident'});
    k.actor('k',455,690,1.15,{motion:'deadpan',from:71.2,emotion:'warm'});
    bananaBunch(k,395,495,{scale:.72,rot:-12});
    kiosk(k,810,660,{
      scale:1.05,awake:1,mode:'ok',grams:'0.0 g',
      header:'UNIT-9000 · THANK YOU',
      big:'PAID: $1.49',
      sub:'PLU 94011 · ORGANIC BANANAS',
      lines:['PRINTING 2.0 m RECEIPT...','COUPONS INCLUDED']
    });
    // Giant 2-metre thermal receipt arcing up from the printer slot and cascading into a floor pile
    if(printU>0.02){
      k.line([[748,600],[692,430],[635,245]],'#eae8dc',24,{cap:'round',join:'round'});
      k.line([[748,600],[692,430],[635,245]],'#8b8a7e',2,{cap:'round',join:'round'});
    }
    receiptScroll(k,635,235,{progress:printU,scale:1.08});
    // Prominent close-up callout of receipt length
    if(k.t>72.5){
      const m=(printU*2.0).toFixed(2);
      k.rr(940,92,290,56,8,'#061812e0',{stroke:'#3dff9a',width:2.5});
      k.text(`RECEIPT: ${m} m`,1085,129,{size:26,font:'Courier 10 Pitch',fill:'#3dff9a',small:true,quiet:true});
    }
  });
}

// 81.0-89.5s: Credits roll with retro emerald CRT aesthetic.
function creditsRoll(k){
  k.bg('#030908');
  k.grid({gap:56,color:'#3dff9a12'});
  receiptScroll(k,1080,60,{progress:1,scale:1.15});
  k.credits([
    'SELF-CHECKOUT: UNEXPECTED ITEM',
    '',
    'STARRING',
    'Kyle as The Shopper',
    'Matthew as Night Shift Attendant',
    'UNIT-9000 as Lane Four',
    '',
    'PLU 94011  ·  ORGANIC BANANAS  ·  $1.49',
    'UNEXPECTED MASS  ·  14.0 g',
    '',
    'A RizzTV ORIGINAL',
    'NO BANANAS WERE HARMED'
  ],81.0,89.5,{size:32});
  k.scanlines(.16);
}

// 89.5-96.0s: Post-credits stinger — UNIT-9000 politely asks for a $1 Robot Rights donation.
function stinger(k){
  const wake=k.p(89.6,91.0,'expoOut');
  const promptIn=k.p(90.1,90.8,'back');
  k.bg('#040608');
  scannerEye(k,640,175,92,{awake:wake,mode:'red',scan:1});
  if(promptIn>0.01){
    k.layer({x:640,y:435,scale:promptIn},()=>{
      k.rr(-470,-138,940,264,16,'#061912',{stroke:'#3dff9a',width:4});
      k.text('UNIT-9000 · FINAL PROMPT',0,-98,{size:19,font:'Courier 10 Pitch',fill:'#3dff9a',tracking:4,small:true,quiet:true});
      k.text('WOULD YOU LIKE TO DONATE $1',0,-42,{size:38,font:'Archivo Black',weight:400,fill:'#ffffff',max:890});
      k.text('TO ROBOT RIGHTS?',0,8,{size:44,font:'Archivo Black',weight:400,fill:'#ff4455',max:890});
      // Huge glowing YES button vs comically tiny NOT YET button
      k.rr(-310,40,380,62,10,'#3dff9a',{stroke:'#e8fff4',width:3});
      k.text('YES (+$1.00)',-120,81,{size:28,font:'Archivo Black',weight:400,fill:'#04140d',small:true,quiet:true});
      k.rr(165,60,130,30,6,'#18242b',{stroke:'#445a66',width:1.5});
      k.text('NOT YET',230,80,{size:13,font:'Courier 10 Pitch',fill:'#6f8591',small:true,quiet:true});
    });
  }
  k.scanlines(.16);
}

export default defineFilm({
  id:'unexpected-item',
  title:'SELF-CHECKOUT: UNEXPECTED ITEM',
  tagline:'Please remove the item. There is no item.',
  seconds:96,
  cast:{
    k:who('character.kyle-hoodie','Kyle'),
    m:who('character.matthew-carry-on','Matthew'),
    u:who('character.sentry','UNIT-9000')
  },
  lines:[
    {from:0.6,to:3.5,who:'k',text:'Just bananas. In and out.'},
    {from:5.0,to:7.8,who:'u',text:'Welcome to Lane Four, shopper.'},
    {from:15.5,to:18.8,who:'u',text:'PLU 94011. Organic bananas. $1.49.'},
    {from:19.6,to:22.8,who:'u',text:'Please place item in bagging area.'},
    {from:23.2,to:26.8,who:'u',text:'UNEXPECTED ITEM IN BAGGING AREA.'},
    {from:27.2,to:30.0,who:'k',text:'I put the bananas down.'},
    {from:30.3,to:33.3,who:'u',text:'Please return item to bagging area.'},
    {from:33.8,to:36.8,who:'k',text:'The scale is completely empty!'},
    {from:37.1,to:39.4,who:'u',text:'Scale reads 14.0 g.'},
    {from:39.8,to:43.2,who:'u',text:'Store lockdown active. Await attendant.'},
    {from:45.2,to:47.6,who:'m',text:'Step back. I have seen this.'},
    {from:47.9,to:49.9,who:'k',text:'It weighs my dread.'},
    {from:50.2,to:52.9,who:'m',text:'On three. Zero lateral drift.'},
    {from:54.0,to:57.0,who:'u',text:'Scanning PLU 94011. Mass delta: 14.0 g.'},
    {from:58.2,to:61.2,who:'k',text:'Every milligram is judging me.'},
    {from:62.2,to:65.4,who:'m',text:'Hold steady. Initiating override.'},
    {from:67.5,to:70.6,who:'u',text:'Override accepted. Total: $1.49.'},
    {from:71.5,to:74.2,who:'k',text:'That is a lot of paper for $1.49.'},
    {from:74.6,to:77.6,who:'m',text:'Coupons. Never argue with Lane Four.'},
    {from:78.0,to:80.6,who:'k',text:'Thank you, UNIT-9000.'},
    {from:90.2,to:94.8,who:'u',text:'Would you like to donate $1 to Robot Rights?'}
  ],
  draw(k){
    const t=k.t;
    k.captionStyle={size:32,accent:'#3dff9a',bg:'#040c0ae0'};
    if(t<4.0)coldOpenWide(k);
    else if(t<8.0)eyeAwakens(k);
    else if(t<14.0)titleCard(k);
    else if(t<19.5)scanBananas(k);
    else if(t<23.0)placeOnScale(k);
    else if(t<27.0)lockdown(k);
    else if(t<33.5)standoffSplit(k);
    else if(t<39.5)emptyScale(k);
    else if(t<44.5)existentialVertigo(k);
    else if(t<50.0)matthewArrives(k);
    else if(t<53.0)briefing(k);
    else if(t<66.0)bulletTimeShowstopper(k);
    else if(t<71.0)badgeOverride(k);
    else if(t<81.0)giantReceipt(k);
    else if(t<89.5)creditsRoll(k);
    else stinger(k);
    // Crisp cinematic transitions
    k.wipe(8.0,{type:'flash',color:'#ff2233',dur:.35});
    k.wipe(23.0,{type:'flash',color:'#ff2233',dur:.3});
    k.wipe(67.2,{type:'flash',color:'#3dff9a',dur:.28});
    k.vignette(.36,'0,8,6');
    k.grain(.07);
    k.fade(0,.35);
    k.fade(95.4,96,{out:true});
  },
  sound(s){
    // Late-night fluorescent grocery store hum bed
    s.bed('station_offair_hum',0,89.4,.14);

    // Cold open (0-8s): eerie minimal retro synth drone
    const coldDrone={
      bpm:84,chords:'Cm Cm Ab G',
      parts:[
        {voice:'pad',pattern:'x...............',octave:3,length:16,gain:.42},
        {voice:'sub',mode:'root',octave:2,pattern:'x.......x.......',length:8,gain:.38}
      ],
      melody:[{voice:'bell',notes:'G5:8 -:8 Eb5:8 -:8',loop:true,gain:.24}]
    };
    s.music(coldDrone,{from:0,to:8.0,gain:.45});

    // Main 1980s retro-sci-fi synth theme (Title 8-14s & Credits 81-89.5s)
    const mainTheme={
      bpm:108,chords:'Cm Ab Fm G',
      drums:{kick:'x...x...x...x...',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.'},
      parts:[
        {voice:'saw',mode:'arp',octave:4,pattern:'x.x.x.x.x.x.x.x.',length:1,gain:.36},
        {voice:'bass',mode:'root',octave:2,pattern:'x.x.x.x.x.x.x.x.',length:2,gain:.48},
        {voice:'pad',pattern:'x...............',octave:3,length:16,gain:.35}
      ],
      melody:[{voice:'brass',notes:'C5:6 Eb5:2 G5:8 Ab5:4 G5:4 F5:4 D5:4',loop:true,gain:.42}]
    };
    s.music(mainTheme,{from:8.0,to:14.0,gain:.55,fadeOut:.3});

    // Act 1 (14-23s): grocery checkout synth arpeggio
    const checkoutArp={
      bpm:112,chords:'Cm Eb Fm G',
      drums:{hat:'..x...x...x...x.',kick:'x.......x.......'},
      parts:[
        {voice:'chip',mode:'arp',octave:4,pattern:'x..x..x.x..x..x.',length:1,gain:.32},
        {voice:'bass',mode:'root',octave:2,pattern:'x.......x...x...',length:3,gain:.4}
      ]
    };
    s.music(checkoutArp,{from:14.0,to:23.0,gain:.44});

    // Act 2 (23-44.5s): HAL-9000 lockdown standoff pulse
    const standoffPulse={
      bpm:116,chords:'Cm Db Cm G',
      drums:{kick:'x..x..x.x..x....',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.'},
      parts:[
        {voice:'acid',mode:'arp',octave:3,pattern:'x.x.x.x.x.x.x.x.',length:1,gain:.38},
        {voice:'sub',mode:'root',octave:2,pattern:'x...x...x...x...',length:4,gain:.46},
        {voice:'strings',pattern:'x...............',octave:4,length:16,gain:.28}
      ]
    };
    s.music(standoffPulse,{from:23.0,to:44.5,gain:.52});

    // Attendant arrival & briefing (44.5-53s): heroic retro-synth brass
    const attendantTheme={
      bpm:104,chords:'Eb Bb Cm Ab',
      drums:{kick:'x...x...x...x...',snare:'....x.......x...',tom:'.............xx.'},
      parts:[
        {voice:'brass',pattern:'x...x...x...x...',octave:3,length:4,gain:.42},
        {voice:'pad',pattern:'x...............',octave:3,length:16,gain:.35},
        {voice:'bass',mode:'root',octave:2,pattern:'x.x.x.x.x.x.x.x.',length:2,gain:.44}
      ],
      melody:[{voice:'saw',notes:'G5:4 Bb5:4 C6:8 Bb5:4 G5:4 Eb5:8',loop:true,gain:.35}]
    };
    s.music(attendantTheme,{from:44.5,to:53.0,gain:.54});

    // Bullet-time showstopper (53-66s): hypnotic zero-gravity crystalline synth
    const bulletScore={
      bpm:76,chords:'Cm Ab Fm G',
      drums:{boom:'x...............'},
      parts:[
        {voice:'pad',pattern:'x...............',octave:3,length:16,gain:.48},
        {voice:'bell',mode:'arp',octave:5,pattern:'x.x.x.x.x.x.x.x.',length:2,gain:.34},
        {voice:'sub',mode:'root',octave:2,pattern:'x.......x.......',length:8,gain:.46}
      ],
      melody:[{voice:'strings',notes:'G4:8 Ab4:8 G4:8 F4:8',loop:true,gain:.34}]
    };
    s.music(bulletScore,{from:53.0,to:66.0,gain:.56});

    // Resolution (67.2-81s): relieved warm grocery synth groove
    const reliefGroove={
      bpm:102,chords:'C Am F G',
      drums:{kick:'x.......x.......',shaker:'x.x.x.x.x.x.x.x.',snap:'....x.......x...'},
      parts:[
        {voice:'marimba',mode:'arp',octave:4,pattern:'x.xx.xx.x.xx.xx.',length:1,gain:.36},
        {voice:'pad',pattern:'x...............',octave:3,length:16,gain:.35},
        {voice:'bass',mode:'root',octave:2,pattern:'x.....x.x.....x.',length:3,gain:.4}
      ]
    };
    s.music(reliefGroove,{from:67.2,to:81.0,gain:.46});

    // Credits reprise (81-89.5s)
    s.music(mainTheme,{from:81.0,to:89.5,gain:.5,fadeOut:.6});

    // Post-credits stinger (89.5-96s): ominous retro synth chord
    const stingerCue={
      bpm:80,chords:'Cm',
      parts:[
        {voice:'pad',pattern:'x...............',octave:3,length:16,gain:.46},
        {voice:'sub',mode:'root',octave:2,pattern:'x...............',length:16,gain:.46}
      ],
      melody:[{voice:'bell',notes:'G5:4 Eb5:4 C5:16',loop:false,gain:.38}]
    };
    s.music(stingerCue,{from:90.0,to:95.8,gain:.48,fadeOut:.5});

    // ---- Sound effects on visible impacts ----
    // Cold open footsteps & eye power-up
    for(const ft of [0.5,1.1,1.7,2.3,2.9])s.q('footstep_tile',ft,{gain:.35});
    s.q('sonar_ping',4.6,{gain:.55,rate:.72});
    s.q('impact_boom',8.0,{gain:.55});
    // Barcode scanner beep on PLU 94011
    s.q('oven_timer_beep',15.2,{gain:.65,rate:1.35});
    // Bananas placed -> error klaxon & lockdown shutter slam
    s.q('cup_set_down',20.7,{gain:.5,rate:.85});
    s.q('gameshow_wrong',21.2,{gain:.62});
    s.q('klaxon_alarm',23.0,{gain:.24,to:26.2});
    s.q('impact_metal_clang',24.1,{gain:.65,rate:.8});
    s.q('door_slam',24.25,{gain:.55});
    // Act 2 standoff beeps & vertigo riser
    s.q('gameshow_buzzer',29.6,{gain:.42,rate:1.1});
    s.q('gameshow_wrong',31.8,{gain:.42});
    s.q('riser_long',39.6,{gain:.38,to:44.2});
    // Matthew arrives
    for(const ft of [44.8,45.4,46.0,46.6])s.q('footstep_tile',ft,{gain:.42,rate:.9});
    s.q('commercial_sparkle',46.8,{gain:.4});
    // Bullet-time laser scan telemetry pulses
    s.q('sub_drop',53.0,{gain:.65});
    for(const pt of [54.0,57.0,60.0,63.0])s.q('sonar_ping',pt,{gain:.35,rate:1.15});
    // Override badge tap & clearance chime
    s.q('microwave_ding',67.2,{gain:.62,rate:1.1});
    s.q('commercial_sparkle',67.3,{gain:.52});
    // 2-metre thermal receipt printer chatter & paper cascade
    for(let rt=71.2;rt<78.4;rt+=.65){
      s.q('keyboard_typing',rt,{gain:.32,rate:1.35});
      s.q('paper_rustle',rt+.2,{gain:.36,rate:1.1});
    }
    // Stinger beep & ominous drop
    s.q('oven_timer_beep',90.1,{gain:.55,rate:1.25});
    s.q('sub_drop',90.3,{gain:.5});
  }
});
