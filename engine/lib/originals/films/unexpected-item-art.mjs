// Browser-safe custom vector art helpers for SELF-CHECKOUT: UNEXPECTED ITEM.
const TAU=Math.PI*2;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const mix=(a,b,u)=>a+(b-a)*u;

/** Late-night fluorescent grocery aisle backdrop with shelves, tiled floor, and optional lockdown shutters. */
export function groceryAisle(k,{alert=0,shutter=0,dim=0}={}){
  const t=k.t,pulse=alert*(.5+.5*Math.sin(t*TAU*.85));
  k.bg(k.lin(0,0,0,720,'#091118','#111d24','#0b1015'));
  // Perspective ceiling & overhead fluorescent fixtures
  k.poly([[0,0],[1280,0],[1020,210],[260,210]],'#0c151c');
  for(let i=0;i<4;i++){
    const u=i/3,y=mix(26,185,u),w=mix(420,170,u),h=mix(20,7,u);
    const flick=dim>0?(.35+.25*Math.sin(t*5.1+i*2.7)):1;
    const col=pulse>.35?`rgba(255,95,85,${(.45+.35*pulse)*flick})`:`rgba(190,255,235,${.85*flick})`;
    k.rr(640-w/2,y,w,h,3,col);
    k.ellipse(640,y+h*.6,w*.85,h*3.2,k.rad(640,y+h*.6,w*.85,pulse>.35?'#ff304028':'#72ffcf20','#00000000'));
  }
  // Distant store exit wall & rolling steel lockdown shutter
  k.rect(260,210,760,310,'#0e1920',{stroke:'#1f323d',width:2});
  k.rect(500,260,280,250,'#060b10',{stroke:'#2b4552',width:4});
  k.rr(565,222,150,30,4,'#14242c',{stroke:'#3dff9a55',width:2});
  k.text('EXIT · 24H',640,243,{size:16,font:'Courier 10 Pitch',fill:shutter>.3?'#ff4455':'#3dff9a',small:true,quiet:true});
  if(shutter>0.01){
    const sh=clamp(shutter)*250;
    k.rect(502,262,276,sh,'#26323b',{stroke:'#0f171d',width:3});
    for(let y=274;y<262+sh;y+=16)k.line([[504,y],[776,y]],'#141d24',3);
    k.rect(502,262+sh-12,276,12,'#ffb833');
    for(let x=512;x<770;x+=28)k.poly([[x,262+sh-12],[x+12,262+sh-12],[x+4,262+sh],[x-8,262+sh]],'#15181c');
  }
  // Left & right grocery shelves in perspective
  for(const side of [-1,1]){
    const x0=side<0?0:1280,x1=side<0?260:1020;
    k.poly([[x0,120],[x1,210],[x1,520],[x0,640]],'#121f27',{stroke:'#203540',width:3});
    for(let row=0;row<4;row++){
      const yA=mix(175,530,row/3),yB=mix(245,485,row/3);
      k.line([[x0,yA],[x1,yB]],'#29414e',4);
      for(let item=0;item<5;item++){
        const u=(item+.4)/5,ix=mix(x0,x1,u),iy=mix(yA,yB,u);
        const bw=mix(42,20,u),bh=mix(52,24,u);
        const cols=['#2d5866','#8f4b38','#3e6e58','#7c6432','#45547a'];
        k.rr(ix-bw/2,iy-bh-2,bw,bh,3,cols[(item+row*2)%cols.length],{stroke:'#0a1116',width:2});
      }
    }
  }
  // Polished checkered linoleum floor
  k.poly([[0,640],[260,520],[1020,520],[1280,640],[1280,720],[0,720]],k.lin(0,520,0,720,'#132028','#1d2e38'));
  for(let i=-4;i<=4;i++){
    k.line([[640+i*90,520],[640+i*230,720]],'#263b47',2,{alpha:.5});
  }
  for(let r=0;r<4;r++){
    const fy=mix(532,695,(r/3)**1.3);
    k.line([[0,fy],[1280,fy]],'#263b47',2,{alpha:.45});
  }
  if(pulse>.01){
    k.rect(0,0,1280,720,'#ff1a2c',{alpha:.16*pulse});
  }
  if(dim>0){
    k.rect(0,0,1280,720,'#020508',{alpha:clamp(dim)});
  }
}

/** Tall Lane 4 self-checkout pole with numbered sign and pulsing status beacon lamp. */
export function laneBeacon(k,x,y,{mode='idle',scale=1,label='LANE 4'}={}){
  const t=k.t;
  const pulse=.5+.5*Math.sin(t*TAU*.85);
  const col=mode==='alert'?'#ff2233':mode==='ok'?'#3dff9a':'#ffb833';
  const glow=mode==='alert'?(.55+.45*pulse):mode==='ok'?.7:.35;
  k.layer({x,y,scale},()=>{
    k.rect(-7,0,14,260,k.lin(-7,0,7,0,'#526470','#9eb2be','#384750'),{stroke:'#10181f',width:2});
    // Sign plate
    k.rr(-58,42,116,44,8,'#0d1820',{stroke:col,width:3});
    k.text(label,0,71,{size:22,font:'Archivo Black',weight:400,fill:col,small:true,quiet:true});
    // Beacon dome
    k.rr(-24,-6,48,14,4,'#1b2730',{stroke:'#0a1116',width:2});
    k.circle(0,-18,96*glow,k.rad(0,-18,96*glow,col+'88',col+'00'),{alpha:glow});
    k.rr(-19,-42,38,38,[18,18,4,4],k.rad(-4,-26,32,'#ffffff',col,'#4a0910'),{stroke:'#151d24',width:2.5});
    k.ellipse(-6,-30,5,8,'#ffffff88');
  });
}

/** Omniscient HAL-style glowing red or emerald cyclops optical barcode scanner lens. */
export function scannerEye(k,x,y,r=52,{awake=1,mode='red',scan=1}={}){
  const t=k.t,a=clamp(awake);
  const core=mode==='ok'?'#3dff9a':mode==='amber'?'#ffb833':'#ff1e30';
  const mid=mode==='ok'?'#0b6e3c':mode==='amber'?'#8a4d08':'#8a0814';
  const halo=mode==='ok'?'#3dff9a66':mode==='amber'?'#ffb83355':'#ff1e3077';
  k.layer({x,y},()=>{
    // Outer brushed steel bezel
    k.circle(0,0,r*1.26,k.lin(-r,-r,r,r,'#96a9b6','#2a3842','#6b7f8c'),{stroke:'#0b1015',width:4});
    k.circle(0,0,r*1.08,'#0b0f14',{stroke:'#1f2c35',width:3});
    // Recessed dark glass
    k.circle(0,0,r*.96,'#040608');
    if(a>.01){
      const breathe=.92+.08*Math.sin(t*TAU*.7);
      k.circle(0,0,r*1.6*a,k.rad(0,0,r*1.6*a,halo,'#00000000'),{alpha:.75*a});
      k.circle(0,0,r*.88*a,k.rad(0,0,r*.88*a,'#fff3d0',core,mid,'#090204'));
      k.circle(0,0,r*.36*a*breathe,'#fffae0',{alpha:.95*a});
      // Concentric optical rings using k.arc (0 deg = 12 o'clock)
      k.arc(0,0,r*.64,-45,45,{stroke:'#ffffff55',width:2.5});
      k.arc(0,0,r*.78,135,225,{stroke:core,width:2,alpha:.7*a});
      // Horizontal laser slit sweeping vertically inside lens
      if(scan>0){
        const sy=Math.sin(t*2.4)*r*.52;
        k.line([[-r*.8,sy],[r*.8,sy]],'#ffffff',2.5,{alpha:.75*a*scan});
        k.line([[-r*.86,sy],[r*.86,sy]],core,7,{alpha:.35*a*scan});
      }
    }
    // Curved glass specular highlight
    k.ellipse(-r*.3,-r*.34,r*.28,r*.14,'#ffffff44');
    k.circle(r*.34,r*.3,r*.08,'#ffffff26');
  });
}

/** Retro-futuristic 1980s emerald/amber/red CRT grocery terminal HUD screen. */
export function crtHud(k,x,y,w,h,{mode='ok',header='UNIT-9000 · LANE 4',lines=[],big='',sub='',quiet=true}={}){
  const t=k.t;
  const fg=mode==='alert'?'#ff4455':mode==='amber'?'#ffb833':'#3dff9a';
  const bg=mode==='alert'?'#1a0508':mode==='amber'?'#171104':'#041810';
  k.layer({x,y},()=>{
    // Molded CRT housing bezel
    k.rr(-14,-14,w+28,h+28,16,k.lin(0,0,0,h,'#2e3c46','#172028'),{stroke:'#0a0f14',width:4});
    k.rr(0,0,w,h,10,bg,{stroke:fg+'99',width:2.5});
    k.layer({clip:[0,0,w,h,10]},()=>{
      // Phosphor radial glow
      k.rect(0,0,w,h,k.rad(w/2,h/2,w*.75,fg+'24','#00000000'));
      // Top status header bar
      k.rect(0,0,w,34,fg+'28');
      k.line([[0,34],[w,34]],fg,2);
      k.text(header,14,23,{size:15,font:'Courier 10 Pitch',fill:fg,align:'left',small:true,quiet:true});
      const dotOn=Math.sin(t*TAU*.9)>0;
      k.circle(w-18,17,5,dotOn?fg:fg+'33');
      // Optional big headline
      if(big){
        k.text(big,w/2,h*.44,{size:Math.min(34,w*.095),font:'Archivo Black',weight:400,fill:fg,max:w-28,small:quiet,quiet});
      }
      if(sub){
        k.text(sub,w/2,h*.62,{size:Math.min(20,w*.055),font:'Courier 10 Pitch',fill:'#e8fff4',max:w-28,small:quiet,quiet});
      }
      // Telemetry rows
      lines.forEach((ln,i)=>{
        const ry=(big?h*.76:62)+i*24;
        if(ry<h-10){
          k.text(ln,16,ry,{size:16,font:'Courier 10 Pitch',fill:fg,align:'left',max:w-32,small:true,quiet:true});
        }
      });
      // Subtle CRT scanlines
      for(let sy=4;sy<h;sy+=6)k.rect(0,sy,w,1.5,'#00000044');
    });
  });
}

/** Precision stainless-steel bagging area scale with load-cell ticks and LED gram readout. */
export function scalePlate(k,x,y,{grams='0.0 g',alert=false,scale=1,label='BAGGING AREA SCALE',quiet=true}={}){
  const col=alert?'#ff3344':'#3dff9a';
  k.layer({x,y,scale},()=>{
    // Base housing
    k.rr(-190,-18,380,94,10,k.lin(-190,0,190,0,'#27333c','#495b68','#1e2830'),{stroke:'#0b1015',width:4});
    // Brushed stainless-steel top platter
    k.poly([[-178,-18],[-152,-54],[152,-54],[178,-18]],k.lin(-160,-54,160,-18,'#9cb0bc','#dbe8f0','#6f8390'),{stroke:'#141f27',width:3});
    k.line([[-136,-38],[136,-38]],'#ffffff66',2);
    // Load-cell corner target marks
    for(const sx of [-110,110])k.line([[sx-12,-36],[sx+12,-36]],alert?'#ff3344aa':'#1f303b88',2.5);
    // Digital LED readout window
    k.rr(-118,4,236,54,7,'#050a0d',{stroke:col,width:2.5});
    k.text(label,0,20,{size:11,font:'Courier 10 Pitch',fill:col+'cc',small:true,quiet:true});
    k.text(grams,0,48,{size:28,font:'Courier 10 Pitch',weight:700,fill:col,small:quiet,quiet});
  });
}

/** Complete UNIT-9000 self-checkout kiosk with chassis, CRT HUD, cyclops eye, scale, and receipt slot. */
export function kiosk(k,x,y,{scale=1,awake=1,mode='ok',grams='0.0 g',header='UNIT-9000 · LANE 4',big='',sub='',lines=[],beacon=true,scanBeam=0}={}){
  const alert=mode==='alert';
  k.layer({x,y,scale},()=>{
    if(beacon)laneBeacon(k,-110,-430,{mode:alert?'alert':mode==='ok'?'ok':'idle',scale:.75});
    // Main monolith body
    k.rr(-130,-310,260,310,12,k.lin(-130,0,130,0,'#24313a','#3f525f','#1b252c'),{stroke:'#0b1014',width:4});
    k.rect(-116,-110,232,96,'#172229',{stroke:'#0c1318',width:3});
    // CRT screen embedded in upper chest
    crtHud(k,-106,-286,212,140,{mode,header,big,sub,lines,quiet:true});
    // Scanner glass bed + optional laser flash
    k.poly([[-96,-106],[96,-106],[112,-76],[-112,-76]],'#071217',{stroke:'#39505e',width:2.5});
    if(scanBeam>0){
      k.line([[-88,-91],[88,-91]],'#ff2233',4,{alpha:clamp(scanBeam)});
      k.poly([[-70,-91],[70,-91],[110,-190],[-110,-190]],k.lin(0,-91,0,-190,'#ff223366','#ff223300'),{alpha:clamp(scanBeam)});
    }
    // Cyclops eye mounted beside the screen
    scannerEye(k,0,-134,26,{awake,mode:alert?'red':mode==='ok'?'ok':'amber',scan:awake});
    // Receipt printer slot + badge reader pad
    k.rr(-96,-54,74,16,3,'#070c10',{stroke:'#516674',width:2});
    k.text('RECEIPT',-59,-25,{size:10,font:'Courier 10 Pitch',fill:'#8aa5b5',small:true,quiet:true});
    k.rr(24,-62,76,34,6,'#0a151d',{stroke:alert?'#ffb833':'#3dff9a',width:2});
    k.text('BADGE',62,-41,{size:11,font:'Courier 10 Pitch',fill:alert?'#ffb833':'#3dff9a',small:true,quiet:true});
    // Side bagging scale platform attached to the right
    scalePlate(k,265,-34,{grams,alert,scale:.72,quiet:true});
  });
}

/** Bunch of organic yellow bananas with shading, stem, and PLU 94011 organic sticker. */
export function bananaBunch(k,x,y,{scale=1,rot=0,sticker=true}={}){
  k.layer({x,y,scale,rot},()=>{
    const c=k.ctx;
    const drawBanana=(ox,oy,r,fill,shade)=>{
      k.layer({x:ox,y:oy,rot:r},()=>{
        c.beginPath();
        c.moveTo(-46,-14);
        c.quadraticCurveTo(-8,36,48,2);
        c.quadraticCurveTo(10,14,-38,-22);
        c.closePath();
        k.ink(fill,{stroke:'#5a4308',width:3});
        c.beginPath();
        c.moveTo(-40,-14);
        c.quadraticCurveTo(-4,24,42,3);
        k.ink(null,{stroke:shade,width:3,alpha:.6});
        // Dark banana tip
        k.circle(47,2,3.5,'#4a3310');
      });
    };
    drawBanana(-6,-10,-16,'#e8bf26','#b88d12');
    drawBanana(2,0,-6,'#ffd93d','#c99b14');
    drawBanana(8,10,6,'#ffe666','#d4a81a');
    // Green-brown crown stem
    k.poly([[-54,-28],[-34,-34],[-28,-12],[-46,-8]],'#6d7a2b',{stroke:'#394212',width:2.5});
    if(sticker){
      k.ellipse(6,8,16,10,'#1b6e44',{stroke:'#e9fff2',width:1.5});
      k.text('94011',6,12,{size:9,font:'Courier 10 Pitch',fill:'#ffffff',small:true,quiet:true});
    }
  });
}

/** Volumetric red barcode laser scanning grid with animated sweep beams and reticle crosshairs. */
export function laserGrid(k,x,y,w,h,{density=7,alpha=.85}={}){
  const t=k.t;
  k.layer({x,y,alpha},()=>{
    const c=k.ctx;
    c.save();
    c.globalCompositeOperation='screen';
    for(let i=0;i<density;i++){
      const u=i/(density-1);
      const lx=mix(-w/2,w/2,u),ly=mix(-h/2,h/2,u);
      k.line([[lx,-h/2],[lx,h/2]],'#ff2233',2,{alpha:.45});
      k.line([[-w/2,ly],[w/2,ly]],'#ff2233',2,{alpha:.45});
    }
    // Sweeping high-energy horizontal & vertical scan planes
    const sy=Math.sin(t*1.9)*(h*.46);
    k.line([[-w/2,sy],[w/2,sy]],'#ffffff',2.5,{alpha:.9});
    k.line([[-w/2,sy],[w/2,sy]],'#ff1e30',12,{alpha:.45});
    const sx=Math.cos(t*1.3)*(w*.46);
    k.line([[sx,-h/2],[sx,h/2]],'#ff5a66',3,{alpha:.65});
    // Corner brackets
    const b=28;
    for(const [dx,dy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      const cx=dx*w/2,cy=dy*h/2;
      k.line([[cx-dx*b,cy],[cx,cy],[cx,cy-dy*b]],'#3dff9a',3.5,{alpha:.85});
    }
    c.restore();
  });
}

/** Glowing cyan-gold store attendant override keycard on lanyard with chip contacts and aura. */
export function overrideBadge(k,x,y,{scale=1,rot=0,glow=1}={}){
  k.layer({x,y,scale,rot},()=>{
    if(glow>0){
      k.circle(0,0,92*glow,k.rad(0,0,92*glow,'#52f2ff88','#52f2ff00'),{alpha:clamp(glow)});
    }
    // Lanyard strap
    k.line([[-18,-130],[-6,-52],[6,-52],[18,-130]],'#1b7a8a',6);
    k.rr(-14,-56,28,16,4,'#9eb2be',{stroke:'#142028',width:2});
    // Card body
    k.rr(-44,-42,88,118,10,k.lin(-44,-42,44,76,'#0e2836','#164558','#0c1f2b'),{stroke:'#52f2ff',width:3.5});
    k.rect(-44,-24,88,18,'#ffb833');
    k.text('OVERRIDE',0,-11,{size:12,font:'Archivo Black',weight:400,fill:'#0c151c',small:true,quiet:true});
    // Gold EMV chip
    k.rr(-28,8,28,22,4,'#ffd25a',{stroke:'#8a6010',width:2});
    k.line([[-28,19],[0,19]],'#8a6010',1.5);
    k.line([[-14,8],[-14,30]],'#8a6010',1.5);
    // Access bars
    k.text('LVL-9',20,24,{size:13,font:'Courier 10 Pitch',fill:'#52f2ff',small:true,quiet:true});
    for(let i=0;i<7;i++)k.rect(-30+i*9,44,i%2?4:2,20,'#e8ffff');
  });
}

/** Cascading 2-metre accordion-folded thermal receipt scroll printing $1.49 bananas and endless coupons. */
export function receiptScroll(k,x,y,{progress=1,scale=1}={}){
  const p=clamp(progress);
  if(p<=0.001)return;
  const rows=['RIZZ-MART #004','UNIT-9000 LANE 4','----------------','94011 ORG BANANA','          $1.49','SUBTOTAL  $1.49','TAX       $0.00','TOTAL     $1.49','----------------','COUPON: 2% SOAP','COUPON: 1% TUNA','SURVEY: RATE AI','ROBOT RIGHTS $1?','THANK YOU HUMAN'];
  k.layer({x,y,scale},()=>{
    const h=mix(20,340,p);
    // Main hanging thermal ribbon
    k.rect(-56,0,112,h,'#f7f6ee',{stroke:'#8b8a7e',width:2.5});
    k.layer({clip:[-56,0,112,h,0]},()=>{
      rows.forEach((r,i)=>{
        k.text(r,0,22+i*23,{size:11,font:'Courier 10 Pitch',fill:'#22262b',small:true,quiet:true});
      });
    });
    // Accordion pile spilling on floor once receipt grows past 45%
    if(p>.45){
      const pile=(p-.45)/.55;
      const folds=Math.max(1,Math.floor(pile*7));
      for(let i=0;i<folds;i++){
        const fx=Math.sin(i*1.9)*46*pile,fy=h-10+i*14;
        k.poly([[fx-62,fy],[fx+62,fy-8],[fx+54,fy+16],[fx-70,fy+20]],i%2?'#f7f6ee':'#eae8dc',{stroke:'#8b8a7e',width:2});
        k.line([[fx-44,fy+4],[fx+34,fy]],'#5a6068',1.5,{alpha:.5});
      }
    }
  });
}
