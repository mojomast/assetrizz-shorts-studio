// Reusable vector art for OPEN WIDE & EXPLAIN YOUR TAXES (dentist-small-talk).
// Browser-safe pure canvas helpers; all coordinates assume 1280x720 stage space.
import {clamp,mix,TAU} from '../cine.mjs';
import {place} from '../../assets/index.mjs';

const TEAL='#0e6b6b',TEAL_DARK='#07383b',MINT='#dff5f2',BIB='#7fd1f5',HOSE='#2356b8';
const GOLD='#ffd23f',GOLD_HI='#fff1a6',CRIMSON='#e63946',STEEL='#d6e2ea',STEEL_DARK='#6b7f8e';

// Bright clinical dental suite built over set.mint-launch-studio with wall cabinetry, poster, and floor.
export function dentalSuiteRoom(k,{scale=1.35,y=360,showClock=true,showDrip=true}={}){
  k.bg('#0d2f33');
  k.layer({x:640,y,scale},()=>{
    k.layer({x:-640,y:-360},()=>place(k,'set.mint-launch-studio',640,720));
  });
  // Clinical tile floor (kept deep muted teal so subtitles at y>=550 stay legible)
  k.rect(0,510,1280,210,k.lin(0,510,0,720,'#174a4f','#0c2a2e'));
  for(let gx=0;gx<1280;gx+=128){
    k.line([[gx,510],[gx-40,720]],'#ffffff14',2);
  }
  k.line([[0,510],[1280,510]],'#6fd2ca88',3);

  // Back-left cabinet counter (above subtitle zone)
  k.rr(46,355,250,155,8,'#e8f7f5',{stroke:TEAL,width:2.5});
  k.rect(46,355,250,18,'#9edbd5');
  for(let i=0;i<3;i++){
    k.rr(62+i*76,386,66,108,5,'#f5fcfb',{stroke:'#86b8b3',width:1.8});
    k.rect(86+i*76,400,18,5,'#5e8b87');
  }
  // Tooth anatomy poster on upper-left wall (small:true scenery)
  k.rr(86,92,164,204,8,'#ffffff',{stroke:TEAL,width:3});
  k.rect(94,100,148,30,TEAL);
  k.text('MOLAR CHART',168,121,{size:14,weight:800,fill:'#fff',small:true,quiet:true});
  // Stylized smiling tooth diagram
  k.layer({x:168,y:202},()=>{
    k.poly([[-34,-42],[34,-42],[40,8],[24,52],[8,24],[-8,24],[-24,52],[-40,8]],'#f3fbfa',{stroke:TEAL,width:3});
    k.circle(-12,-14,4,TEAL_DARK);
    k.circle(12,-14,4,TEAL_DARK);
    k.arc(0,-4,14,130,230,{stroke:TEAL_DARK,width:2.5});
  });

  if(showClock)place(k,'prop.wall-clock',1148,175,{scale:.42});
  if(showDrip)place(k,'prop.iv-drip',1165,535,{scale:.58});
  place(k,'prop.pendant-lamp',640,120,{scale:.48});
}

// Overhead articulated surgical lamp with glowing warm-white cone.
export function surgicalLampBeam(k,x=640,y=110,{aimX=620,aimY=420,intensity=.32,sway=0}={}){
  const dx=Math.sin(k.t*1.2)*sway;
  // Articulated ceiling arm
  k.line([[x+170,-10],[x+95,48],[x+dx,y-14]],STEEL_DARK,11);
  k.line([[x+170,-10],[x+95,48],[x+dx,y-14]],STEEL,5);
  k.circle(x+95,48,10,TEAL,{stroke:'#fff',width:2});
  // Lamp head
  k.layer({x:x+dx,y},()=>{
    k.ellipse(0,0,58,24,STEEL,{stroke:TEAL_DARK,width:3});
    k.ellipse(0,6,44,14,'#fffef5');
    k.circle(-36,-4,5,CRIMSON);
    k.circle(36,-4,5,'#2dd4bf');
  });
  // Soft volumetric light cone
  const c=k.ctx;
  c.save();
  c.globalCompositeOperation='screen';
  k.poly([
    [x+dx-40,y+12],[x+dx+40,y+12],
    [aimX+195,aimY+120],[aimX-195,aimY+120]
  ],k.rad(x+dx,y+10,480,'#fff9d6','#fff9d600'),{alpha:intensity});
  c.restore();
}

// Hydraulic reclining dental chair base + side tray + coiled suction hose.
export function dentalChairRig(k,x=620,y=540,{recline=1,scale=1,bibOn=true}={}){
  const tilt=mix(0,26,clamp(recline));
  k.layer({x,y,scale},()=>{
    // Heavy chrome floor pedestal
    k.ellipse(0,62,118,22,'#071e2299');
    k.rr(-76,22,152,36,12,STEEL_DARK,{stroke:'#22353d',width:3});
    k.rect(-24,-34,48,60,STEEL,{stroke:STEEL_DARK,width:3});
    // Base recliner seat cushion
    k.layer({x:0,y:-44,rot:-tilt*.45},()=>{
      k.rr(-135,-24,265,56,20,'#1b8f8c',{stroke:TEAL_DARK,width:3.5});
      k.rr(-120,-18,235,18,10,'#45b8b4',{alpha:.55});
      // Footrest extension
      k.rr(115,-12,92,42,14,'#147674',{stroke:TEAL_DARK,width:3});
      // Reclining backrest + headrest
      k.layer({x:-108,y:-4,rot:-tilt},()=>{
        k.rr(-28,-168,54,180,20,'#1b8f8c',{stroke:TEAL_DARK,width:3.5});
        k.rr(-18,-154,16,152,8,'#45b8b4',{alpha:.5});
        // Headrest pillow
        k.rr(-32,-206,62,42,14,'#7fd1f5',{stroke:TEAL_DARK,width:3});
      });
      // Armrest
      k.rr(-62,-56,162,22,10,STEEL,{stroke:STEEL_DARK,width:2.5});
    });
    // Paper dental bib draped near patient chest
    if(bibOn){
      k.layer({x:-38,y:-118,rot:-tilt*.6},()=>{
        k.poly([[-36,-14],[44,-14],[56,64],[-44,64]],BIB,{stroke:'#3b8ec2',width:2.5});
        // Little silver bib chain
        k.line([[-36,-14],[0,-28],[44,-14]],STEEL,3,{dash:[4,4]});
      });
    }
    // Side stainless instrument tray on swing arm
    k.line([[90,8],[186,-38],[228,-112]],STEEL_DARK,8);
    k.line([[90,8],[186,-38],[228,-112]],STEEL,3.5);
    k.rr(168,-126,126,22,8,STEEL,{stroke:STEEL_DARK,width:2.5});
    // Tiny cups & instruments on tray
    k.rr(184,-154,24,28,4,'#fff',{stroke:TEAL,width:2});
    k.rect(186,-142,20,14,'#ff8fab',{alpha:.7});
    k.line([[218,-132],[276,-132]],STEEL_DARK,3);
    k.circle(278,-132,5,'#e8f7ff',{stroke:STEEL_DARK,width:2});
  });
}

// Signature visual gag: gloved hands, blue suction hose with bubbles, and THREE dental mirrors in Milo's mouth!
export function mouthToolsOverlay(k,x=565,y=320,{scale=1,active=1,slurp=true}={}){
  if(active<=.02)return;
  const wob=Math.sin(k.t*6.5)*3.5;
  const slurpPulse=Math.sin(k.t*11)*.5+.5;
  k.layer({x,y,scale:scale*clamp(active)},()=>{
    // Coiled blue suction hose curving into the mouth
    const hosePts=[[145,128],[112,72],[64,34],[18,8],[0,0]];
    k.line(hosePts,HOSE,11);
    k.line(hosePts,'#78a9ff',4);
    // Clear suction tip + animated water bubbles
    k.rr(-14,-6,26,12,5,'#e0f4ff',{stroke:HOSE,width:2});
    if(slurp){
      for(let i=0;i<3;i++){
        const u=((k.t*2.4+i*.33)%1);
        const bx=mix(-6,96,u),by=mix(0,58,u)+Math.sin(k.t*9+i)*4;
        k.circle(bx,by,3.5+slurpPulse*2,'#aef0ff',{alpha:.85*(1-u)});
      }
    }
    // THREE gleaming dental mirrors angled into Milo's mouth
    const mirrors=[
      {ang:-36+wob*.7,len:112,dx:-12,dy:-10},
      {ang:12-wob*.5,len:124,dx:6,dy:-4},
      {ang:52+wob*.8,len:106,dx:10,dy:12}
    ];
    for(const m of mirrors){
      k.layer({x:m.dx,y:m.dy,rot:m.ang},()=>{
        k.line([[0,0],[m.len,0]],STEEL_DARK,6);
        k.line([[0,0],[m.len,0]],'#ffffff',2.5);
        // Mirror disc right at the mouth
        k.ellipse(0,0,15,10,'#e8fbff',{stroke:STEEL_DARK,width:2.5});
        k.line([[-7,-4],[5,4]],'#ffffff',2.5,{alpha:.9});
      });
    }
    // Two pale-blue nitrile gloved fingers steadying the mirrors
    k.layer({x:88,y:-58+wob*.4,rot:-20},()=>{
      k.rr(-24,-14,56,28,12,'#8ad8f8',{stroke:'#2b7da3',width:2.5});
      k.rr(-32,-8,26,12,6,'#a3e2fc',{stroke:'#2b7da3',width:2});
    });
    k.layer({x:96,y:44-wob*.4,rot:24},()=>{
      k.rr(-24,-14,56,28,12,'#8ad8f8',{stroke:'#2b7da3',width:2.5});
      k.rr(-32,-4,26,12,6,'#a3e2fc',{stroke:'#2b7da3',width:2});
    });
  });
}

// Nadine's live-drawn whiteboard diagrams mounted over prop.whiteboard-easel.
export function whiteboardDiagram(k,x=920,y=455,scale=1,{mode='bonds',progress=1}={}){
  const u=clamp(progress);
  k.layer({x,y,scale},()=>{
    place(k,'prop.whiteboard-easel',0,140,{scale:.95});
    // Crisp white drawing surface overlay
    k.rr(-172,-206,344,232,8,'#ffffff',{stroke:TEAL_DARK,width:3});
    k.rect(-172,-206,344,34,TEAL);
    const titles={
      bonds:'MUNICIPAL BOND THESIS',
      freewill:'FREE WILL vs. PLAQUE',
      geopolitics:'ARCTIC TRADE CORRIDOR'
    };
    k.text(titles[mode]??'PATIENT INSIGHTS',0,-183,{size:16,weight:800,fill:GOLD_HI,small:true,quiet:true});

    if(mode==='bonds'){
      // Yield curve axes + rising green/gold stepped bond ladder
      k.line([[-142,-20],[146,-20]],TEAL_DARK,2.5);
      k.line([[-142,-20],[-142,-154]],TEAL_DARK,2.5);
      const pts=[[-132,-38],[-78,-62],[-20,-54],[42,-108],[98,-126],[138,-148]];
      k.trace(pts,u,CRIMSON,5);
      for(let i=0;i<4;i++){
        if(u>i*.22){
          const h=28+i*24;
          k.rr(-118+i*62,-20-h,34,h,4,'#2ec4b6',{alpha:.65,stroke:TEAL,width:2});
        }
      }
      if(u>.65)k.text('LADDERED Q3 YIELD +4.8%',0,8,{size:15,weight:800,fill:TEAL_DARK,small:true,quiet:true});
    }else if(mode==='freewill'){
      // Philosophy flowchart: Determinism -> Floss -> Enlightenment
      k.rr(-150,-152,116,44,8,'#ffe8cc',{stroke:'#d97706',width:2.5});
      k.text('FREE WILL?',-92,-125,{size:14,weight:800,fill:'#7c2d12',small:true,quiet:true});
      k.trace([[-34,-130],[26,-130]],u,TEAL_DARK,3.5);
      if(u>.35){
        k.rr(28,-152,124,44,8,'#dcfce7',{stroke:'#15803d',width:2.5});
        k.text('FLOSS DAILY',90,-125,{size:14,weight:800,fill:'#14532d',small:true,quiet:true});
      }
      k.trace([[90,-108],[90,-62],[-10,-62]],clamp((u-.3)/.7),CRIMSON,3.5);
      if(u>.7){
        k.rr(-126,-84,252,52,10,'#ede9fe',{stroke:'#6d28d9',width:2.5});
        k.text('MORAL ENAMEL = 100%',0,-53,{size:15,weight:900,fill:'#4c1d95',small:true,quiet:true});
      }
    }else if(mode==='geopolitics'){
      // Stylized northern trade route map
      k.rr(-150,-158,300,158,6,'#dbeafe',{stroke:'#1d4ed8',width:2});
      k.poly([[-140,-50],[-80,-125],[-10,-115],[18,-62],[-65,-25]],'#bbf7d0',{stroke:'#15803d',width:2});
      k.poly([[32,-130],[126,-142],[142,-56],[62,-44]],'#bbf7d0',{stroke:'#15803d',width:2});
      k.trace([[-122,-84],[-24,-138],[76,-126],[132,-78]],u,CRIMSON,5,{dash:[10,6]});
      if(u>.6){
        k.circle(76,-126,10,GOLD,{stroke:CRIMSON,width:3});
        k.text('FLUORIDE RESERVE',16,-14,{size:14,weight:900,fill:'#1e3a8a',small:true,quiet:true});
      }
    }
  });
}

// Glowing golden dental-chart scoreboard: 12 illuminated teeth + TED Talk metrics.
export function dentalChartScore(k,x=640,y=280,scale=1,{progress=1,pulse=0}={}){
  const u=clamp(progress);
  k.layer({x,y,scale},()=>{
    // Outer glowing board
    k.rr(-340,-182,680,350,20,'#08292ef2',{stroke:GOLD,width:5,shadow:[0,12,28,'#00000088']});
    k.rr(-324,-166,648,50,10,TEAL);
    k.text('GLOWING DENTAL-CHART SCORE',0,-133,{size:24,font:'Montserrat',weight:900,fill:GOLD_HI});

    // Row of 10 stylized teeth lighting up gold
    for(let i=0;i<10;i++){
      const lit=u>(i+.5)/10;
      const tx=-248+i*55,ty=-66;
      const fill=lit?GOLD:'#1b4f54';
      k.rr(tx-20,ty-24,40,46,11,fill,{stroke:lit?'#fff8d6':'#3d7b80',width:2.5});
      k.text(String(i+1),tx,ty+5,{size:15,weight:800,fill:lit?TEAL_DARK:'#84b9bd',small:true,quiet:true});
    }

    // Four glowing policy + hygiene score pills
    const rows=[
      ['MUNI BONDS','A+',-285,12],
      ['FREE WILL','S+',15,12],
      ['GEOPOLITICS','99',-285,78],
      ['PLAQUE SCORE','0%',15,78]
    ];
    for(let i=0;i<rows.length;i++){
      const [label,val,rx,ry]=rows[i];
      const on=u>.25+i*.16;
      k.rr(rx,ry,270,50,10,on?'#114b50':'#0b3236',{stroke:on?'#5eead4':'#25585c',width:2});
      k.text(label,rx+18,ry+32,{size:18,weight:800,fill:'#dff5f2',align:'left',small:true,quiet:true});
      k.text(on?val:'--',rx+252,ry+33,{size:24,weight:900,fill:on?GOLD:'#4d7a7d',align:'right',small:true,quiet:true});
    }

    // Giant total badge on the right top corner
    if(u>.85){
      const sc=1+Math.sin(pulse*6)*.05;
      k.layer({x:295,y:-142,scale:sc,rot:8},()=>{
        k.circle(0,0,46,CRIMSON,{stroke:GOLD,width:4});
        k.text('100',0,10,{size:32,font:'Anton',weight:400,fill:'#fff',quiet:true});
      });
    }
  });
}

// Post-credits mini paper rinse cup & stainless spit sink.
export function rinseCupStation(k,x=640,y=455,scale=1,{swish=0}={}){
  k.layer({x,y,scale},()=>{
    // Stainless clinic pedestal sink
    k.rr(-110,10,220,38,14,STEEL,{stroke:STEEL_DARK,width:3});
    k.ellipse(0,12,84,18,'#9cb2bf',{stroke:STEEL_DARK,width:2.5});
    k.rect(-28,46,56,94,STEEL_DARK);
    // Tiny chrome faucet
    k.line([[64,8],[64,-34],[32,-34],[32,-16]],STEEL,9);
    // Little paper rinse cup filled with pink fluoride water
    const bob=Math.sin(swish*TAU)*4;
    k.layer({x:-42,y:-24+bob,rot:Math.sin(swish*TAU)*5},()=>{
      k.poly([[-22,-28],[22,-28],[16,24],[-16,24]],'#ffffff',{stroke:TEAL,width:2.5});
      k.ellipse(0,-20,19,6,'#ff8fab');
      k.text('RINSE',0,6,{size:10,weight:800,fill:TEAL,small:true,quiet:true});
    });
  });
}
