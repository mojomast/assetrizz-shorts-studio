// THE SPEED OF SOUP: prestige Michelin culinary documentary meets Formula 1 pit-crew telemetry.
import {defineFilm,ease,clamp,mix,rnd,TAU} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import * as N from '../../shows/nobody-asked/world.mjs';
import * as A from './speed-of-soup-art.mjs';

const {PAL}=A;

const lines=[
  {from:.5,to:3.3,who:'m',text:'A great soup is a race against physics.'},
  {from:3.6,to:6.6,who:'m',text:'Crouton sogginess begins at 1.8 seconds.'},
  {from:6.9,to:9.6,who:'m',text:'We serve in 0.9. At 210 km/h.'},
  {from:17.4,to:21.8,who:'k',text:'Wind-tunnel ladle calibrated. Rear wing on the bowl!'},
  {from:22.4,to:25.0,who:'m',text:'Check the garlic drag coefficient.'},
  {from:25.2,to:27.2,who:'k',text:'Zero lift! Pure broth!'},
  {from:27.6,to:30.2,who:'m',text:'Pit stop in 0.4 seconds, Kyle.'},
  {from:30.4,to:32.4,who:'k',text:'My apron is carbon fibre!'},
  {from:33.2,to:37.4,who:'c',text:'One bowl of French onion. Do not make a scene.'},
  {from:38.4,to:42.4,who:'m',text:'Table Four is seated. Grease the brass rail.'},
  {from:43.5,to:46.3,who:'k',text:'Broth at 94 degrees. Crouton armed.'},
  {from:46.5,to:48.5,who:'m',text:'Lights out. Serve!'},
  {from:49.0,to:51.6,who:'k',text:'210 kilometres an hour!'},
  {from:52.0,to:55.5,who:'m',text:'Deploying the crouton. Hold your breath.'},
  {from:57.2,to:61.2,who:'m',text:'0.04 seconds before impact. Pure architectural crunch.'},
  {from:62.0,to:65.8,who:'k',text:'Not one molecule of broth has touched that bread!'},
  {from:66.6,to:70.6,who:'m',text:'Three stars, Kyle. History tastes like garlic.'},
  {from:72.4,to:75.2,who:'m',text:'0.90 seconds. Bon appetit.'},
  {from:78.8,to:81.4,who:'c',text:"It's lukewarm."},
  {from:81.8,to:84.6,who:'m',text:'That is... aerodynamic wind chill.'},
  {from:84.8,to:86.9,who:'c',text:'It is cold soup.'},
  {from:93.2,to:95.6,who:'k',text:'Five stars.'}
];

const stock=(k,{ratio=1.85,grade=.45}={})=>{
  k.grade('golden',grade);
  k.vignette(.36,'24,14,6');
  k.grain(.11);
  k.letterbox(ratio);
};

// Helper: draw chef with toque hat cleanly anchored on top of head.
function chef(k,id,x,y,scale,o={}){
  k.actor(id,x,y,scale,o);
  const hatX=x+(o.flip?-3:3)*scale;
  const hatY=y-(id==='m'?388:370)*scale;
  A.chefToque(k,hatX,hatY,scale*.58,{stripe:id==='k'});
}

// ---------- COLD OPEN (0 - 10s) ----------
function shotBrothMacro(k){
  const u=k.p(0,3.5,'inOut');
  k.cam({x:640,y:mix(390,340,u),zoom:mix(1.06,1.22,u)},()=>{
    k.bg('#12161c');
    // Giant stainless stockpot rim & simmering golden consommé
    k.ellipse(640,420,560,260,k.lin(80,260,1200,560,PAL.steelHi,PAL.steelLo,PAL.slateMid),{stroke:PAL.ink,width:8});
    k.ellipse(640,420,490,210,k.rad(600,380,480,PAL.brothHi,PAL.broth,'#7d390b'));
    // Simmering convection rings & bubbles
    for(let i=0;i<14;i++){
      const phase=(k.t*.9+i/14)%1;
      const bx=340+rnd(i,1)*600,by=320+rnd(i,2)*190;
      k.ellipse(bx,by,8+phase*34,4+phase*14,null,{stroke:'#fff2bd',width:2.5,alpha:.65*(1-phase)});
    }
    A.steamPlume(k,460,360,{scale:1.5,count:6,alpha:.45});
    A.steamPlume(k,800,380,{scale:1.4,count:6,alpha:.42});
    // Dipping brass thermometer probe
    k.layer({x:880,y:250,rot:24},()=>{
      k.line([[0,0],[0,210]],PAL.steelHi,9);
      k.circle(0,-38,52,PAL.brassHi,{stroke:PAL.ink,width:4});
      k.circle(0,-38,42,PAL.slate);
      k.text('94°C',0,-28,{size:24,font:'Courier 10 Pitch',weight:700,fill:PAL.hot,small:true,quiet:true});
    });
    // Thermal HUD sweep bar
    const sx=mix(-100,1380,k.p(.3,3.3,'linear'));
    k.line([[sx,0],[sx,720]],PAL.cyan,3,{alpha:.45});
  });
  stock(k);
}

function shotMattIntro(k){
  const z=k.tween(3.5,6.8,1.02,1.14,'linear');
  k.cam({zoom:z,y:345},()=>{
    A.kitchenBackdrop(k);
    k.layer({clip:[0,0,1280,502]},()=>chef(k,'m',640,1060,2.15,{emotion:'confident',motion:'deadpan',shadow:false,feet:false}));
    A.aeroBowl(k,280,505,{scale:.75,steam:.7});
    A.michelinPlaque(k,1050,240,{scale:.72,stars:3});
  });
  k.nameCard('CHEF MATTHEW','EXECUTIVE SPEED CHEF',3.7,6.4,{x:78,y:525,color:PAL.cyan});
  stock(k);
}

function shotStopwatch(k){
  const u=k.p(6.8,10,'inOut');
  const sec=k.tween(7.1,9.3,0,.9,'expoOut');
  k.cam({zoom:mix(1,1.14,u),x:mix(640,680,u)},()=>{
    A.kitchenBackdrop(k);
    k.layer({clip:[0,0,1280,502]},()=>chef(k,'m',380,1050,2.05,{emotion:'triumphant',motion:'present',from:7.0,shadow:false,feet:false}));
    const s=ease.back(k.p(6.85,7.3,'linear'));
    k.layer({x:875,y:310,scale:s},()=>A.brassTimer(k,0,0,152,{seconds:sec,target:.9,limit:1.8,label:'TARGET 0.9s'}));
    if(k.t>8.0){
      k.rr(700,486,350,52,8,'#0a1822e0',{stroke:PAL.cyan,width:2.5});
      k.text('210 KM/H TARGET',875,521,{size:26,font:'Courier 10 Pitch',weight:700,fill:PAL.cyan});
    }
  });
  stock(k);
}

// ---------- DESIGNED TITLE SEQUENCE (10 - 17s) ----------
function shotTitle(k){
  A.culinaryTitle(k,k.t-10);
  stock(k,{grade:.32});
}

// ---------- PREP & WIND-TUNNEL CALIBRATION (17 - 38s) ----------
function shotSplitPrep(k){
  const a=ease.expoOut(k.p(17,17.55,'linear'));
  const b=ease.expoOut(k.p(17.2,17.75,'linear'));
  k.bg(PAL.ink);
  k.split([
    {pts:[[0,0],[670,0],[590,720],[0,720]],draw:()=>k.layer({x:(1-a)*-640},()=>{
      k.bg('#08131c');
      A.thermalMonitor(k,42,102,540,390,{
        speed:k.tween(17.5,20.5,140,210,'out'),
        temp:94,
        timer:.90,
        status:'WIND TUNNEL'
      });
    })},
    {pts:[[670,0],[1280,0],[1280,720],[590,720]],draw:()=>k.layer({x:(1-b)*640},()=>{
      A.kitchenBackdrop(k,{thermal:.4});
      k.layer({clip:[580,0,700,502]},()=>{
        chef(k,'k',935,1030,1.98,{emotion:'excited',motion:'celebrate',from:17.5,shadow:false,feet:false});
        place(k,'creature.headset',935,1030,{scale:1.98});
      });
      A.windLadle(k,760,440,{scale:1.25,rot:-16+Math.sin(k.t*6)*6});
    })}
  ],{gap:10,color:PAL.brassHi});
  k.nameCard('SOUS-CHEF KYLE','AERODYNAMICS & GARLIC',17.6,20.6,{x:680,y:520,color:PAL.brassHi});
  stock(k,{grade:.38});
}

function shotWindTunnel(k){
  const u=k.p(22.2,27.4,'linear');
  k.stage3d({x:640,y:360,z:mix(-30,70,u)},[
    {z:1700,draw:()=>{
      k.rect(-400,-200,2080,1120,k.lin(0,0,0,720,'#131e28','#090f15'));
      for(let x=-200;x<1500;x+=80)k.line([[x,-100],[x,820]],'#1b2f3f',2);
      // Giant intake fan blades on upper right
      k.layer({x:1175,y:245,scale:.82,rot:k.t*420},()=>{
        k.circle(0,0,220,'#1e2a35',{stroke:PAL.steelLo,width:10});
        for(let i=0;i<6;i++){
          const a=i*TAU/6;
          k.poly([[0,0],[Math.cos(a)*200,Math.sin(a)*200],[Math.cos(a+.32)*190,Math.sin(a+.32)*190]],PAL.steel);
        }
        k.circle(0,0,34,PAL.brass,{stroke:PAL.ink,width:4});
      });
    }},
    {z:1000,draw:()=>{
      // Steel test pedestal
      k.rect(470,452,320,30,PAL.steelLo,{stroke:PAL.ink,width:4});
      k.rect(580,482,100,240,PAL.slateMid,{stroke:PAL.ink,width:4});
      // Aerodynamic soup bowl under wind load
      A.aeroBowl(k,630,452,{scale:1.45,speed:210,steam:1.2,crouton:false});
      // Cyan airflow streamlines sweeping left-to-right over the bowl
      for(let i=0;i<8;i++){
        const y=210+i*42;
        const off=(k.t*680+i*110)%1400;
        const bx=1340-off;
        const lift=Math.abs(bx-630)<220?-Math.cos((bx-630)/220*Math.PI/2)*34:0;
        k.line([[bx-150,y],[bx,y+lift],[bx+140,y]],PAL.cyan,3,{alpha:.65});
      }
      // Kyle operating the wind lever on left
      chef(k,'k',220,700,1.02,{emotion:'excited',motion:'point',from:25.0});
      place(k,'prop.red-lever',320,560,{scale:1.15});
      // Matthew observing cleanly separated from fan
      chef(k,'m',955,700,1.02,{emotion:'confident',motion:'think',from:22.4,flip:true});
    }}
  ]);
  // Corner readout chip
  k.rr(48,68,266,54,8,'#08141ee0',{stroke:PAL.cyan,width:2.5});
  k.text('DRAG: 0.02 GARLIC',181,104,{size:22,font:'Courier 10 Pitch',weight:700,fill:PAL.cyan});
  stock(k,{grade:.35});
}

function shotPitDrill(k){
  const u=k.p(27.4,32.6,'linear');
  k.cam({x:640,y:360,zoom:mix(1,1.09,u),shake:k.t>29.2&&k.t<30.2?8:0},()=>{
    A.kitchenBackdrop(k);
    place(k,'prop.steel-table',640,660,{scale:1.35});
    chef(k,'m',380,680,1.08,{emotion:'impatient',motion:'argue',from:27.6});
    chef(k,'k',890,680,1.08,{emotion:'excited',motion:'celebrate',from:30.4,flip:true});
    place(k,'creature.apron',890,680,{scale:1.08});
    // Swapping bowl on counter
    const slide=k.keys([[27.4,500],[29.0,640],[29.8,640],[31.5,790]]);
    A.aeroBowl(k,slide,498,{scale:1.05,steam:.8,speed:60});
    // Overhead pit timer
    const sec=(k.t-27.4)%1.2;
    A.brassTimer(k,640,210,88,{seconds:Math.min(.4,sec),target:.9,limit:1.8,label:'PIT DRILL'});
  });
  if(k.t>29.2&&k.t<30.6){
    asset('shot.spark-shower').run(k,{start:29.2,x:640,y:480,rate:3,dur:1.1,color:PAL.brassHi,power:.8});
  }
  stock(k);
}

function shotCriticArrival(k){
  const u=k.p(32.6,38.0,'inOut');
  k.cam({x:mix(580,660,u),y:360,zoom:mix(1.0,1.12,u)},()=>{
    place(k,'set.candlelit-restaurant',640,720);
    A.michelinPlaque(k,210,200,{scale:.75,stars:3});
    // Critic walks in and takes her seat behind Table Four
    const cx=k.keys([[32.6,1060],[34.8,640],[38.0,640]]);
    k.layer({clip:[0,0,1280,520]},()=>k.actor('c',cx,735,1.12,{emotion:'suspicious',motion:k.t<34.8?'walk':'deadpan',from:32.6,flip:true,shadow:false,feet:false}));
    // Clean candlelit white tablecloth foreground
    k.rr(440,502,400,26,8,PAL.cream,{stroke:PAL.ink,width:3});
    k.rect(470,528,340,200,'#e8dec8',{stroke:PAL.ink,width:3});
    k.rr(760,456,14,46,4,PAL.brassHi,{stroke:PAL.ink,width:2});
    k.circle(767,446,12,k.rad(767,446,12,'#fff5bd','#ff8c2a00'));
  });
  k.nameCard('THE CRITIC','SENIOR BROTH SCEPTIC',33.4,36.2,{x:78,y:525,color:PAL.brassHi});
  stock(k,{grade:.52});
}

// ---------- THE LAUNCH (38 - 56s) ----------
function shotVertigo(k){
  const u=k.p(38.0,43.2,'inOut');
  k.stage3d({...k.vertigo(u,{subject:1000,from:1140,to:480}),y:355},[
    {z:1900,draw:()=>k.layer({x:640,y:360,scale:3.3},()=>k.layer({x:-640,y:-360},()=>place(k,'set.candlelit-restaurant',640,720)))},
    {z:1250,draw:()=>{
      // Greased brass rail extending out of the kitchen pass toward Table Four
      const railW=mix(80,1480,ease.expoOut(k.p(39.4,41.6,'linear')));
      k.layer({x:-100,y:520},()=>{
        k.rect(0,0,railW,22,PAL.slateMid,{stroke:PAL.ink,width:3});
        k.rect(0,4,railW,8,PAL.brassHi);
      });
    }},
    {z:1000,draw:()=>{
      k.layer({clip:[0,0,1280,520]},()=>k.actor('c',640,740,1.18,{emotion:'deadpan',motion:'deadpan',flip:true,shadow:false,feet:false}));
      k.rr(450,506,380,26,8,PAL.cream,{stroke:PAL.ink,width:3});
      k.rect(480,532,320,200,'#e8dec8',{stroke:PAL.ink,width:3});
    }}
  ]);
  stock(k,{grade:.48});
}

function shotCountdown(k){
  const lights=k.t<43.8?0:k.t<44.6?1:k.t<45.4?2:k.t<46.2?3:k.t<47.0?4:5;
  const lightsOut=k.t>=48.3;
  k.cam({zoom:k.tween(43.2,48.6,1.0,1.15,'in'),y:350,shake:k.t>47.0?4:0},()=>{
    A.kitchenBackdrop(k);
    A.brassRail(k,522,{lights,lightsOut,gantry:true,scroll:0});
    // Matthew at launch lever
    chef(k,'m',280,680,1.1,{emotion:'confident',motion:k.t>47.8?'point':'deadpan',from:47.8});
    const pull=k.p(47.9,48.4,'expoOut');
    k.layer({x:385,y:515,rot:mix(-28,32,pull)},()=>{
      k.line([[0,0],[0,-110]],PAL.steel,12);
      k.circle(0,-118,22,PAL.red,{stroke:PAL.ink,width:4});
    });
    // Kyle holding the giant crouton at the release chute
    chef(k,'k',960,680,1.1,{emotion:'excited',motion:'present',from:43.5,flip:true});
    A.giantCrouton(k,835,345+Math.sin(k.t*12)*3,{scale:.48,rot:-10,glow:.6});
    // Armed aerodynamic bowl on rail
    A.aeroBowl(k,600,518,{scale:1.15,steam:1.1,speed:k.t>47.0?80:0});
  });
  stock(k,{grade:.45});
}

function shotLaunch(k){
  const t=k.t-48.6;
  const spd=k.tween(48.6,50.8,40,210,'expoOut');
  const timer=k.tween(48.6,55.8,0,.86,'linear');
  k.stage3d({x:640,y:360,shake:4},[
    {z:1800,draw:()=>{
      k.rect(-200,-100,1680,920,k.lin(0,0,0,720,'#261b18','#141920'));
      // Streaking dining-room pillars & warm sconces
      for(let i=0;i<8;i++){
        const px=((i*340-t*1100)%2400+2400)%2400-300;
        k.rect(px,40,70,620,'#342622',{stroke:PAL.ink,width:4});
        k.circle(px+35,190,46,k.rad(px+35,190,46,'#ffd98a88','#ffd98a00'));
      }
    }},
    {z:1000,draw:()=>{
      A.brassRail(k,522,{gantry:false,scroll:t*1600});
      // Bowl rocketing down the rail with ghost trail
      const bx=k.keys([[48.6,180],[51.5,580],[55.8,660]]);
      k.ghosts(kk=>{
        const gt=kk.t-48.6;
        const gbx=kk.keys([[48.6,180],[51.5,580],[55.8,660]]);
        A.aeroBowl(kk,gbx,518,{scale:1.25,speed:210,steam:1.2});
      },{count:3,gap:.05,fade:.45});
      // Overhead crouton dropping into frame from 52.0s onward
      if(k.t>=52.0){
        const cy=k.tween(52.0,56.0,-90,335,'in');
        A.giantCrouton(k,bx+16,cy,{scale:.62,rot:mix(-40,-8,k.p(52.0,56.0,'linear')),glow:.8});
      }
    }}
  ]);
  asset('shot.speed-lines').run(k,{start:48.6,mode:'side',count:16,color:'#38e8ff55'});
  // Telemetry HUD top-right
  k.rr(940,66,296,98,10,'#08141ee0',{stroke:PAL.cyan,width:2.5});
  k.text(`${Math.round(spd)} KM/H`,1088,110,{size:36,font:'Courier 10 Pitch',weight:700,fill:PAL.cyan,quiet:true});
  k.text(`TIMER ${timer.toFixed(2)}s`,1088,146,{size:22,font:'Courier 10 Pitch',weight:700,fill:PAL.brassHi,quiet:true});
  stock(k,{grade:.42});
}

// ---------- SHOWSTOPPER: BULLET-TIME CROUTON DROP (56 - 72s) ----------
function shotBulletTime(k){
  const start=56.0,resume=70.5;
  const frozen=k.t<resume;
  const st=frozen?start:start+(k.t-resume);
  const u=clamp((k.t-start)/(resume-start));
  const ratio=k.t<57.4?k.tween(56.0,57.4,1.85,2.39,'inOut'):k.t>70.8?k.tween(70.8,72.0,2.39,1.85,'inOut'):2.39;

  // Smooth multiplane orbit around the suspended golden crouton
  const cam={
    x:640+Math.sin(u*TAU)*190,
    y:355-Math.sin(u*Math.PI)*34,
    z:Math.sin(u*Math.PI)*210,
    roll:Math.sin(u*TAU)*4.5,
    focus:1000,
    aperture:10
  };

  k.stage3d(cam,[
    {z:2200,draw:()=>k.layer({x:640,y:360,scale:3.0},()=>k.layer({x:-640,y:-360},()=>{
      k.bg('#120e12');
      k.rect(0,0,1280,720,k.rad(640,260,720,'#4e3218','#141920'));
      // Soft bokeh dining room lights
      for(let i=0;i<14;i++){
        k.circle(rnd(i,1)*1280,100+rnd(i,2)*460,22+rnd(i,3)*34,i%2?'#ffd98a33':'#38e8ff26');
      }
    }))},
    {z:1350,draw:()=>k.atTime(st,()=>{
      A.brassRail(k,535,{gantry:false,scroll:900});
      chef(k,'m',190,700,.95,{emotion:'triumphant',motion:'present',from:56});
      chef(k,'k',1090,700,.95,{emotion:'excited',motion:'celebrate',from:56,flip:true});
    })},
    {z:1000,draw:()=>k.atTime(st,()=>{
      const drop=frozen?0:ease.in(clamp((k.t-resume)/1.05));
      const cy=mix(268,424,drop);
      A.aeroBowl(k,640,510,{scale:1.58,speed:210,steam:1.2,crouton:false});
      A.giantCrouton(k,640,cy,{scale:1.05,rot:-12+drop*14,glow:1});
      // Impact splash ring when time resumes
      if(!frozen&&drop>.72){
        const su=(drop-.72)/.28;
        k.ellipse(640,432,40+su*140,12+su*36,null,{stroke:PAL.brothHi,width:6*(1-su)+1});
      }
    })},
    {z:760,draw:()=>k.atTime(st,()=>{
      // Suspended golden broth droplets & garlic herb flecks in foreground parallax
      for(let i=0;i<26;i++){
        const dx=120+rnd(i,11)*1040,dy=110+rnd(i,12)*460;
        if(dx>480&&dx<800&&dy>170&&dy<470)continue;
        if(i%3===0){
          k.layer({x:dx,y:dy,rot:rnd(i,13)*360},()=>k.ellipse(0,0,9,4,'#4d8832',{stroke:'#1f3a12',width:1.5}));
        }else{
          k.circle(dx,dy,5+rnd(i,14)*8,PAL.brothHi,{stroke:PAL.ink,width:2,alpha:.9});
        }
      }
    })}
  ]);

  // Cinematic godrays & bloom on the showstopper
  k.godrays(640,120,{color:'#ffe8a8',alpha:.22,count:9});
  k.bloom(.3);

  // Floating telemetry callout pins (kept strictly inside safe area, readable for 4+ seconds)
  const pin=(from,to,text,x,y,tx,ty,accent=PAL.cyan)=>{
    const a=k.inOut(from,to,.35,.25,'expoOut');
    if(a<=0)return;
    k.line([[x,y],[tx,ty]],accent,3,{alpha:a});
    k.circle(tx,ty,8,accent,{stroke:PAL.ink,width:2,alpha:a});
    const w=k.measure(text,{size:24,font:'Courier 10 Pitch',weight:700})+34;
    k.layer({x,y,scale:a},()=>{
      k.rr(-w/2,-24,w,44,8,'#07141ee8',{stroke:accent,width:2.5});
      k.text(text,0,7,{size:24,font:'Courier 10 Pitch',weight:700,fill:PAL.cream});
    });
  };
  pin(57.0,63.2,'CRUNCH INTEGRITY: 99.8%',240,185,555,268,PAL.cyan);
  pin(60.5,67.5,'DRAG COEFFICIENT: GARLIC',1015,185,725,270,PAL.brassHi);
  pin(64.2,70.2,'T-MINUS 0.04s',1025,455,735,415,PAL.hot);

  stock(k,{ratio,grade:.46});
}

// ---------- THE TASTE TEST & VERDICT (72 - 87s) ----------
function shotSlideArrival(k){
  const u=ease.expoOut(k.p(72.0,73.4,'linear'));
  k.cam({x:640,y:360,zoom:k.tween(72.0,76.2,1.0,1.08,'linear')},()=>{
    place(k,'set.candlelit-restaurant',640,720);
    A.michelinPlaque(k,200,200,{scale:.7,stars:3});
    k.layer({clip:[0,0,1280,515]},()=>k.actor('c',820,735,1.12,{emotion:'deadpan',motion:'deadpan',flip:true,shadow:false,feet:false}));
    chef(k,'m',280,695,1.06,{emotion:'triumphant',motion:'present',from:72.4});
    // White-clothed table
    k.rr(450,496,430,26,8,PAL.cream,{stroke:PAL.ink,width:3});
    k.rect(480,522,370,210,'#e8dec8',{stroke:PAL.ink,width:3});
    // Bowl slides cleanly to dead center of the table
    const bx=mix(-160,645,u);
    A.aeroBowl(k,bx,496,{scale:.95,speed:u<.95?180*(1-u):0,steam:.4,crouton:true,railShoes:true});
  });
  // Green SERVED 0.90s pit badge
  const pop=ease.back(k.p(73.1,73.5,'linear'));
  k.layer({x:1080,y:135,scale:pop},()=>{
    k.rr(-130,-40,260,76,10,'#081a12e8',{stroke:'#39e68a',width:3});
    k.text('0.90s SERVED',0,10,{size:28,font:'Courier 10 Pitch',weight:700,fill:'#39e68a'});
  });
  stock(k,{grade:.5});
}

function shotTasteVerdict(k){
  const z=k.tween(76.2,81.6,1.04,1.22,'linear');
  k.cam({x:640,y:340,zoom:z},()=>{
    place(k,'set.candlelit-restaurant',640,720);
    k.actor('c',640,1090,2.25,{emotion:k.t>78.6?'deadpan':'suspicious',motion:'deadpan',shadow:false,feet:false});
    // Tiny silver spoon rising slowly toward Critic's mouth, then pausing
    const sy=k.keys([[76.2,520],[77.4,395],[78.4,395],[79.2,485]]);
    k.layer({x:535,y:sy,rot:-16},()=>{
      k.line([[0,0],[110,24]],PAL.steelHi,6);
      k.ellipse(-8,-2,24,11,PAL.steel,{stroke:PAL.ink,width:2.5});
      k.ellipse(-8,-3,15,6,PAL.broth);
    });
  });
  stock(k,{grade:.38});
}

function shotWindChill(k){
  k.cam({x:640,y:360,zoom:k.tween(81.6,87.0,1.0,1.08,'linear')},()=>{
    A.kitchenBackdrop(k);
    chef(k,'m',310,690,1.08,{emotion:'nervous',motion:'shrug',from:81.8});
    chef(k,'k',550,690,1.05,{emotion:'concerned',motion:'think',from:82.5});
    // Thermal monitor now exposing the cold truth: 43°C WIND CHILL
    A.thermalMonitor(k,720,120,500,340,{
      speed:210,
      temp:43,
      timer:.90,
      status:'WIND CHILL',
      title:'POST-SERVE TELEMETRY'
    });
  });
  stock(k,{grade:.35});
}

// ---------- CREDITS + POST-CREDITS STINGER (87 - 96s) ----------
function shotCredits(k){
  k.bg('#0d1218');
  k.layer({alpha:.16},()=>A.brassTimer(k,640,360,240,{seconds:(k.t*1.1)%3,label:'FIN'}));
  k.credits([
    'THE SPEED OF SOUP',
    'A RizzTV Original',
    '',
    'Executive Speed Chef — Chef Matthew',
    'Aerodynamics & Garlic — Sous-Chef Kyle',
    'Senior Broth Sceptic — The Critic',
    '',
    'Broth Velocity — 210 km/h',
    'Crouton Crunch Integrity — 99.8%',
    'Serving Temperature — 43°C (Wind Chill)',
    '',
    'No croutons were made soggy in this film.'
  ],87.0,92.8,{size:28});
  A.aeroBowl(k,1115,650,{scale:.55,steam:.3,crouton:true});
  stock(k,{grade:.25});
}

function shotStinger(k){
  // Kitchen floor after hours: checkered tile, lone leftover crouton, Kyle dives in
  k.bg('#1a2028');
  // Checkered kitchen floor
  k.rect(0,410,1280,310,'#27303b');
  for(let row=0;row<4;row++){
    for(let col=0;col<10;col++){
      if((row+col)%2===0)k.rect(col*132-20,410+row*78,132,78,'#374352');
    }
  }
  k.rect(0,404,1280,10,PAL.ink);
  // Michelin plaque on the lower wall with Kyle's slapped-on 5 STARS sticker
  A.michelinPlaque(k,960,210,{scale:1.05,stars:3,sticker:k.t>=93.4});
  // Leftover crouton resting on the checkered floor until Kyle grabs it at 93.35s
  if(k.t<93.35){
    A.giantCrouton(k,660,625,{scale:.42,rot:14});
  }
  // Kyle pops in delighted
  const kx=k.keys([[92.8,240],[93.4,540],[96.0,540]]);
  chef(k,'k',kx,690,1.14,{emotion:'triumphant',motion:k.t<93.5?'pickup':'celebrate',from:k.t<93.5?92.9:93.5});
  if(k.t>=93.35&&k.t<94.5){
    // Crunch burst crumbs
    const u=(k.t-93.35)/1.15;
    for(let i=0;i<8;i++){
      const a=i*TAU/8;
      k.circle(550+Math.cos(a)*u*95,310+Math.sin(a)*u*65,6*(1-u)+2,PAL.brothHi);
    }
  }
  stock(k,{grade:.42});
  k.fade(95.4,96.0,{out:true});
}

const shots=[
  [0,shotBrothMacro],
  [3.5,shotMattIntro],
  [6.8,shotStopwatch],
  [10.0,shotTitle],
  [17.0,shotSplitPrep],
  [22.2,shotWindTunnel],
  [27.4,shotPitDrill],
  [32.6,shotCriticArrival],
  [38.0,shotVertigo],
  [43.2,shotCountdown],
  [48.6,shotLaunch],
  [56.0,shotBulletTime],
  [72.0,shotSlideArrival],
  [76.2,shotTasteVerdict],
  [81.6,shotWindChill],
  [87.0,shotCredits],
  [92.8,shotStinger]
];

export default defineFilm({
  id:'speed-of-soup',
  title:'THE SPEED OF SOUP',
  tagline:'Three stars. Zero seconds to spare.',
  seconds:96,
  cast:{
    m:{...N.cast.m,name:'Chef Matthew'},
    k:{...N.cast.k,name:'Sous-Chef Kyle'},
    c:{...N.cast.p,name:'Critic'}
  },
  lines,
  draw(k){
    k.captionStyle={fill:PAL.cream,accent:PAL.cyan,bg:'#0e151ed8',y:658};
    let shot=shots[0][1];
    for(const [at,fn] of shots)if(k.t>=at)shot=fn;
    k.bg('#000');
    shot(k);
    k.fade(0,.35);
  },
  sound(s){
    // Cold open (0 - 10s): Prestige documentary tension + simmering kitchen bed
    s.bed('sizzle_pan',0,10,.16);
    s.music({
      bpm:108,chords:'Dm Bb Gm A',
      drums:{wood:'x...x...x...x...',hat:'..x...x...x...x.'},
      parts:[
        {voice:'strings',pattern:'x...............',length:16,gain:.38},
        {voice:'bass',mode:'root',octave:2,pattern:'x.......x.......',gain:.42}
      ]
    },{from:0,to:10,gain:.42});
    s.q('oven_timer_beep',7.0,{gain:.35,rate:1.2});

    // Title sequence overture (10 - 17s): Driving F1-meets-Michelin theme
    const theme={
      bpm:132,chords:'Dm F C G',
      drums:{kick:'x...x...x...x...',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.xx'},
      parts:[
        {voice:'bass',mode:'root',octave:2,pattern:'x.x.x.x.x.x.x.x.',gain:.55},
        {voice:'pluck',mode:'arp',pattern:'x.xx.xx.x.xx.xx.',gain:.35}
      ],
      melody:[{voice:'brass',notes:'D5:4 F5:4 A5:6 G5:2 F5:4 E5:4 D5:8',loop:true,gain:.42}]
    };
    s.music(theme,{from:10,to:17,gain:.52,fadeOut:.25});
    s.q('whoosh_fast',11.8,{gain:.55});
    s.q('microwave_ding',16.4,{gain:.35,rate:1.1});

    // Prep & Wind-Tunnel Calibration (17 - 32.6s): Energetic marimba/telemetry groove
    s.music({
      bpm:126,chords:'Am F G Em',
      drums:{kick:'x...x...x...x...',hat:'x.x.x.x.x.x.x.x.',snap:'....x.......x...'},
      parts:[
        {voice:'marimba',mode:'arp',pattern:'x.x.x.xx.x.x.xx.',gain:.42},
        {voice:'bass',mode:'fifth',octave:2,pattern:'x...x...x...x...',gain:.48}
      ],
      melody:[{voice:'bell',notes:'A5:2 -:2 C6:2 -:2 B5:4 G5:4',loop:true,gain:.26}]
    },{from:17,to:32.6,gain:.44});
    s.q('wind_breeze',22.4,{gain:.38});
    s.q('pot_clatter',29.3,{gain:.42});

    // Critic arrival (32.6 - 38s): Refined fine-dining strings & piano
    s.bed('amb_restaurant',32.6,43.2,.14);
    s.music({
      bpm:92,chords:'Cm Ab Fm G',
      parts:[
        {voice:'strings',pattern:'x...............',length:16,gain:.44},
        {voice:'piano',mode:'arp',pattern:'x...x...x...x...',gain:.32}
      ]
    },{from:32.6,to:38.0,gain:.42});

    // Dolly zoom & F1 countdown (38 - 48.6s)
    s.music({
      bpm:120,chords:'Dm Dm Bb A',
      drums:{boom:'x.......x.......',hat:'x.x.x.x.x.x.x.x.'},
      parts:[
        {voice:'sub',mode:'root',octave:1,pattern:'x...............',length:16,gain:.5},
        {voice:'strings',pattern:'x...............',length:16,gain:.42}
      ]
    },{from:38.0,to:48.6,gain:.46});
    s.q('whoosh_fast',39.4,{gain:.4,rate:.7});
    for(const t of [43.8,44.6,45.4,46.2,47.0])s.q('oven_timer_beep',t,{gain:.45,rate:1.0});
    s.q('oven_timer_beep',48.3,{gain:.55,rate:1.6});

    // The 210 km/h Launch (48.6 - 56s)
    s.music({
      bpm:148,chords:'Dm C Bb A',
      drums:{kick:'x.x.x.x.x.x.x.x.',snare:'....x.......x...',hat:'xxxxxxxxxxxxxxxx'},
      parts:[
        {voice:'saw',mode:'root',octave:2,pattern:'x.x.x.x.x.x.x.x.',gain:.42},
        {voice:'brass',pattern:'x.......x.......',length:6,gain:.45}
      ],
      melody:[{voice:'brass',notes:'D5:2 D5:2 F5:4 A5:4 G5:4',loop:true,gain:.4}]
    },{from:48.6,to:56.0,gain:.52});
    s.q('whoosh_fast',48.7,{gain:.65,rate:1.25});
    s.q('kettle_whistle',49.2,{gain:.24,rate:1.1});
    s.q('whoosh_fast',52.2,{gain:.5,rate:.85});

    // Showstopper — Bullet-Time Crouton Drop (56 - 72s): Ethereal choir & bell slow-mo
    s.music({
      bpm:68,chords:'Dmaj7 A Bm7 Gmaj7',
      parts:[
        {voice:'choir',pattern:'x...............',length:16,gain:.48},
        {voice:'pad',pattern:'x...............',length:16,gain:.38},
        {voice:'bell',mode:'arp',pattern:'x...x...x...x...',gain:.36},
        {voice:'sub',mode:'root',octave:1,pattern:'x...............',length:16,gain:.38}
      ]
    },{from:56.0,to:71.8,gain:.52,fadeOut:.4});
    s.q('impact_thud',56.0,{gain:.5,rate:.55});
    s.q('plate_clink',71.3,{gain:.5,rate:1.1});

    // Arrival fanfare (72 - 75.5s), then music DROPS OUT for the taste test!
    s.music({
      bpm:128,chords:'D G A D',
      drums:{crash:'x...............................',kick:'x...x...'},
      parts:[{voice:'brass',pattern:'x.......',length:8,gain:.5}],
      melody:[{voice:'bell',notes:'D5:4 F#5:4 A5:4 D6:12',gain:.45}]
    },{from:72.0,to:75.5,gain:.48,fadeOut:.2});
    s.q('whoosh_fast',72.1,{gain:.45,rate:.8});

    // Dramatic music dropout (75.5 - 81.6s): subtle restaurant room tone only
    s.bed('amb_restaurant',75.5,81.8,.12);
    s.q('glass_clink',76.8,{gain:.32,rate:1.3});
    s.q('cup_set_down',78.4,{gain:.35});

    // Matthew's wind-chill excuse (81.6 - 87s)
    s.music({
      bpm:96,chords:'Dm Gm A7 Dm',
      drums:{wood:'x.......x.......'},
      parts:[
        {voice:'pluck',mode:'arp',pattern:'x...x...x...x...',gain:.35},
        {voice:'bass',mode:'root',octave:2,pattern:'x.......x.......',gain:.42}
      ]
    },{from:81.6,to:87.0,gain:.38});

    // Rolling Credits (87 - 92.8s): Theme reprise with proper cadence
    s.music(theme,{from:87.0,to:92.6,gain:.45,fadeOut:.4});

    // Post-Credits Stinger (92.8 - 96s): Kitchen room tone + big crouton crunch + 5-star chime
    s.bed('amb_kitchen_room',92.6,96.0,.18);
    s.q('impact_thud',93.35,{gain:.55,rate:1.7});
    s.q('paper_tear',93.4,{gain:.48,rate:1.3});
    s.music({
      bpm:120,chords:'G',
      melody:[{voice:'bell',notes:'G5:2 B5:2 D6:6',gain:.5}]
    },{from:94.0,to:95.8,gain:.48,fadeOut:.2});
  }
});
