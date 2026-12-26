// ANTIQUE TUPPERWARE: dignified Sunday-afternoon antiques appraisal of a stained 1983 plastic leftover tub.
import {defineFilm,ease,clamp,mix,rnd,TAU} from '../cine.mjs';
import * as N from '../../shows/nobody-asked/world.mjs';
import * as A from './antique-tupperware-art.mjs';

const lines=[
  {from:0.7,to:3.6,who:null,text:'Sunday afternoon. The Heritage Hall.'},
  {from:5.5,to:8.8,who:'v',text:'Remarkable tomato patina.'},
  {from:17.4,to:21.6,who:'m',text:'Passed down from a 1983 potluck. Never returned.'},
  {from:22.8,to:26.4,who:'k',text:'We kept it on the third shelf. Behind the mustard.'},
  {from:27.1,to:30.8,who:'v',text:'Authentic 1983 mold stamp. Truly museum grade.'},
  {from:31.6,to:35.6,who:'v',text:'Wait. There is no lid. Valuation: zero dollars.'},
  {from:36.3,to:39.1,who:'k',text:'Do not panic. I brought the drawer.'},
  {from:39.3,to:41.6,who:'k',text:'Forty-seven lids. One fits.'},
  {from:42.3,to:45.8,who:'v',text:'That is a square lid on a round vessel.'},
  {from:47.2,to:50.6,who:'m',text:'Force it. Heat warps both ways.'},
  {from:52.5,to:55.3,who:'v',text:'Forty-six failures. We are done.'},
  {from:55.5,to:57.8,who:'k',text:'Wait. One lid left.'},
  {from:58.5,to:61.8,who:'m',text:'Easy, Kyle. Do not breathe on it.'},
  {from:66.2,to:70.0,who:'v',text:'Good heavens. An airtight factory seal.'},
  {from:72.0,to:75.5,who:'v',text:'I have waited thirty years for that sound.'},
  {from:76.4,to:81.6,who:'v',text:'At auction, this piece will fetch one dollar fifty.'},
  {from:82.5,to:84.8,who:'k',text:'We are retiring!'},
  {from:85.0,to:87.0,who:'m',text:'Do not spend it yet.'},
  {from:94.8,to:97.6,who:'v',text:'Wait — what is still inside it?'}
];

// ---------- museum stock look ----------
function stock(k,{ratio=1.85,warm=1}={}){
  k.grade('sepia',.22*warm);
  k.grade('golden',.28*warm);
  k.vignette(.38,'36,18,8');
  k.grain(.09);
  k.letterbox(ratio);
}

// ---------- reusable counter banner for lid montage ----------
function lidBanner(k,label,status,{u=1,good=false,y=86}={}){
  if(u<=0.01)return;
  k.layer({x:640,y:y-(1-u)*90,alpha:clamp(u*1.2)},()=>{
    k.rr(-270,-30,540,60,10,'#24130ae8',{stroke:good?'#f6dc8d':'#d4a84b',width:3.5});
    k.text(`${label} — ${status}`,0,10,{size:30,font:'Bitter',weight:900,fill:good?'#f6dc8d':'#f6eedc',tracking:2});
  });
}

// ---------- shots ----------
function coldOpenPedestal(k){
  const u=k.p(0,5.2,'inOut');
  k.stage3d({x:640,y:mix(360,395,u),z:mix(-120,240,u),focus:1000,aperture:18},[
    {z:1650,draw:()=>k.layer({x:640,y:360,scale:1.75},()=>k.layer({x:-640,y:-360},()=>A.museumHall(k)))},
    {z:1000,draw:()=>{
      A.appraisalTable(k,640,740,{scale:1.12,pedestal:true});
      A.tupperwareTub(k,640,438,{scale:1.28,lid:false,stain:true});
    }},
    {z:680,blur:4,draw:()=>{
      // Soft foreground brass gallery stanchion posts for museum depth
      k.rect(86,430,22,360,'#8c651e',{stroke:'#24130a',width:3});
      k.circle(97,430,20,'#d4a84b',{stroke:'#24130a',width:3});
      k.rect(1172,430,22,360,'#8c651e',{stroke:'#24130a',width:3});
      k.circle(1183,430,20,'#d4a84b',{stroke:'#24130a',width:3});
    }}
  ]);
  k.spot([[640,360,440]],{dark:.38,color:'#180c06'});
  stock(k);
}

function coldOpenLoupe(k){
  const z=k.tween(5.2,10.0,1.0,1.16,'inOut');
  k.cam({x:640,y:355,zoom:z},()=>{
    A.museumHall(k,{curtains:false});
    k.actor('v',770,1115,2.3,{emotion:'triumphant',motion:'think',from:5.2,gaze:'left',shadow:false,feet:false});
    // Foreground stained tub & gleaming jeweller's loupe
    A.tupperwareTub(k,335,590,{scale:1.5,lid:false,stain:true});
    const bob=Math.sin(k.t*2.4)*10;
    A.jewellerLoupe(k,468,360+bob,{scale:1.12,rot:-18+Math.sin(k.t*1.8)*4,glint:k.p(6.4,8.2,'linear')});
  });
  k.spot([[550,350,470]],{dark:.3,color:'#1a0d06'});
  stock(k);
}

function titleSequence(k){
  const u=k.p(10.0,11.6,'out');
  A.museumHall(k,{sconces:true,curtains:true});
  k.rect(0,0,1280,720,'#1b0e07',{alpha:.58});
  // Gentle rotating gilded museum rays
  k.layer({x:640,y:320,alpha:.22},()=>{
    for(let i=0;i<16;i++){
      const a=i*TAU/16+k.t*.06;
      k.poly([[0,0],[Math.cos(a-.05)*900,Math.sin(a-.05)*900],[Math.cos(a+.05)*900,Math.sin(a+.05)*900]],'#f6dc8d');
    }
  });
  A.antiquesTitleLockup(k,640,320,{u,loupeSpin:k.t*24});
  k.text('Provenance: back of the fridge, third shelf.',640,582,{size:29,font:'Lora',italic:true,weight:700,fill:'#f6eedc',alpha:k.p(11.6,12.4)*(1-k.p(16.4,17.0))});
  stock(k);
  k.fade(10.0,10.45);
  k.fade(16.55,17.0,{out:true});
}

function provenanceWide(k){
  const u=k.p(17.0,22.5,'linear');
  k.cam({x:mix(625,655,u),y:360,zoom:mix(1.0,1.06,u)},()=>{
    A.museumHall(k);
    // Cast standing behind the velvet appraisal table
    k.actor('k',310,695,1.06,{emotion:'excited',motion:'warm',from:17.0,gaze:'v'});
    k.actor('m',500,695,1.08,{emotion:'confident',motion:'present',from:17.4,gaze:'v'});
    k.actor('v',955,695,1.08,{emotion:'warm',motion:'nod',from:17.8,gaze:'m',flip:true});
    A.appraisalTable(k,640,735,{scale:1.02,width:840,pedestal:true});
    A.tupperwareTub(k,640,462,{scale:.92,lid:false,stain:true});
  });
  A.appraisalChyron(k,'1983 BURNT-ORANGE VESSEL','MATTHEW & KYLE · COLLECTORS',{u:k.inOut(17.3,22.2,.45,.35,'expoOut'),x:70,y:518});
  stock(k);
  k.fade(17.0,17.35);
}

function provenanceKyle(k){
  const u=k.p(22.5,26.8,'inOut');
  k.stage3d({x:640,y:360,z:mix(0,70,u),focus:mix(1000,980,u),aperture:14},[
    {z:1700,draw:()=>k.layer({x:640,y:360,scale:1.75},()=>k.layer({x:-640,y:-360},()=>A.museumHall(k,{curtains:false})))},
    {z:1240,draw:()=>k.actor('m',960,820,1.45,{emotion:'deadpan',motion:'arms-folded',from:22.5,gaze:'k',flip:true,shadow:false,feet:false})},
    {z:1000,draw:()=>{
      k.actor('k',480,1085,2.18,{emotion:'excited',motion:'point',from:22.8,gaze:'camera',shadow:false,feet:false});
      A.tupperwareTub(k,830,615,{scale:1.15,lid:false,stain:true});
    }}
  ]);
  stock(k);
}

function bottomStampInsert(k){
  const u=k.p(26.8,31.4,'inOut');
  k.cam({x:640,y:360,zoom:mix(1.0,1.12,u)},()=>{
    // Velvet tabletop macro background
    k.bg('#183d2e');
    for(let x=0;x<1280;x+=80)k.rect(x,0,28,720,'#122e22',{alpha:.35});
    k.circle(640,340,260,k.rad(640,340,260,'#d4a84b33','#00000000'));
    A.tupperwareTub(k,640,335,{scale:1.45,bottomView:true,stain:true,rot:mix(-6,6,u)});
    // Brass loupe glides over the embossed 1983 mold stamp
    const lx=mix(540,700,u),ly=mix(275,365,u);
    A.jewellerLoupe(k,lx,ly,{scale:1.35,rot:-18,glint:k.p(28.0,29.8,'linear')});
  });
  k.text('CIRCA 1983 · POLY-CHEF ARCHIVE',640,94,{size:26,font:'Lora',weight:700,fill:'#f6dc8d',tracking:3});
  stock(k);
}

function fatalFlawDrop(k){
  const u=k.p(31.4,35.8,'expoOut');
  const drop=k.p(33.0,33.7,'bounce');
  k.cam({x:640,y:355,zoom:mix(1.0,1.18,u),rot:mix(0,-3.5,u)},()=>{
    A.museumHall(k,{curtains:false});
    k.actor('v',440,1095,2.22,{emotion:'surprised',motion:'concerned',from:31.5,gaze:'right',shadow:false,feet:false});
    A.tupperwareTub(k,885,545,{scale:1.15,lid:false,stain:true});
  });
  // Gilded valuation plaque slams into frame at $0.00
  if(k.t>=32.9){
    A.valuationPlaque(k,895,mix(-120,255,drop),'$0.00',{scale:.92,subtitle:'MISSING LID · VALUE',shimmer:k.p(33.8,35.6,'linear')});
  }
  stock(k);
}

function drawerSlam(k){
  const slamT=36.65;
  const hit=k.t>=slamT;
  const shake=hit?k.tween(slamT,slamT+.55,18,0,'out'):0;
  const dropU=k.p(36.2,slamT,'in');
  k.cam({x:640,y:360,zoom:1.02,shake},()=>{
    A.museumHall(k);
    k.actor('k',305,695,1.08,{emotion:'triumphant',motion:hit?'celebrate':'haul',from:hit?slamT:36.0,gaze:'v'});
    k.actor('m',490,695,1.06,{emotion:'confident',motion:'deadpan',from:36.0,gaze:'v'});
    k.actor('v',965,695,1.08,{emotion:hit?'nervous':'suspicious',motion:hit?'surprised':'skeptical',from:hit?slamT:36.0,gaze:'k',flip:true});
    A.appraisalTable(k,640,735,{scale:1.02,width:840,pedestal:true});
    A.tupperwareTub(k,770,498,{scale:.84,lid:false,stain:true});
    // Giant overflowing kitchen drawer of 47 lids drops onto the velvet table
    const dy=hit?496:mix(120,496,dropU);
    A.lidDrawer(k,505,dy,{scale:.88,tilt:hit?Math.sin(clamp((k.t-slamT)*14,0,Math.PI))*4:-8,overflow:1.15});
    // Flying loose lids on impact
    if(hit&&k.t<slamT+1.4){
      const bu=k.p(slamT,slamT+1.4,'out');
      A.mismatchedLid(k,mix(505,690,bu),mix(360,210,bu)+bu*bu*220,{scale:.52,shape:'square',color:'#4b86b4',rot:bu*240});
      A.mismatchedLid(k,mix(480,320,bu),mix(340,220,bu)+bu*bu*240,{scale:.48,shape:'warped',color:'#e8c547',rot:-bu*280});
    }
  });
  stock(k);
}

function montageSplitOne(k){
  const bounce=Math.sin(k.t*12)*16;
  k.split([
    {pts:[[0,0],[710,0],[600,720],[0,720]],draw:()=>{
      k.bg('#1e4a38');
      for(let i=0;i<10;i++)k.rect(i*80,0,28,720,'#123024',{alpha:.3});
      A.appraisalTable(k,330,770,{scale:1.05,width:680,pedestal:true});
      A.tupperwareTub(k,330,492,{scale:1.22,lid:false,stain:true});
      // Giant square blue lid refusing to fit on round container
      A.mismatchedLid(k,330,330+bounce,{scale:1.24,shape:'square',color:'#4b86b4',rot:Math.sin(k.t*9)*14});
    }},
    {pts:[[710,0],[1280,0],[1280,720],[600,720]],draw:()=>{
      A.museumHall(k,{curtains:false});
      k.actor('v',955,1095,2.2,{emotion:'impatient',motion:'skeptical',from:41.8,gaze:'left',flip:true,shadow:false,feet:false});
      A.jewellerLoupe(k,770,390,{scale:.95,rot:24});
    }}
  ],{gap:10,color:'#d4a84b'});
  lidBanner(k,'LID #12','NO FIT',{u:k.inOut(41.9,46.6,.35,.25,'expoOut')});
  stock(k);
}

function montageSplitTwo(k){
  const drop=k.p(47.1,48.6,'bounce');
  const fling=k.p(48.6,50.8,'out');
  k.split([
    {pts:[[0,0],[440,0],[400,720],[0,720]],draw:()=>{
      k.bg('#1c4233');
      A.tupperwareTub(k,215,540,{scale:1.18,lid:false,stain:true});
      // Tiny blue lid falls straight inside the tub
      A.mismatchedLid(k,215,mix(245,425,drop),{scale:.96,shape:'tiny',color:'#5c80bc',rot:mix(-18,8,drop)});
    }},
    {pts:[[440,0],[860,0],[820,720],[400,720]],draw:()=>{
      k.bg('#2e1a10');
      A.tupperwareTub(k,640,540,{scale:1.18,lid:false,stain:true});
      // Warped yellow lid pops right off
      A.mismatchedLid(k,640+fling*120,mix(395,215,fling)+Math.sin(k.t*14)*10,{scale:1.12,shape:'warped',color:'#e8c547',rot:-24+fling*85});
    }},
    {pts:[[860,0],[1280,0],[1280,720],[820,720]],draw:()=>{
      A.museumHall(k,{curtains:false});
      k.actor('m',1055,1095,2.15,{emotion:'deadpan',motion:'argue',from:47.2,gaze:'left',flip:true,shadow:false,feet:false});
    }}
  ],{gap:10,color:'#d4a84b'});
  lidBanner(k,'LID #31','NO FIT',{u:k.inOut(47.0,52.0,.35,.25,'expoOut')});
  stock(k);
}

function montageDespair(k){
  const spot=k.p(55.4,57.8,'out');
  k.cam({x:mix(640,580,spot),y:360,zoom:mix(1.0,1.14,spot)},()=>{
    A.museumHall(k);
    k.actor('k',315,695,1.08,{emotion:k.t>55.4?'excited':'nervous',motion:k.t>55.4?'point':'flail',from:k.t>55.4?55.5:52.2,gaze:'m'});
    k.actor('m',510,695,1.06,{emotion:'exhausted',motion:'shrug',from:52.4,gaze:'v'});
    k.actor('v',960,695,1.08,{emotion:'impatient',motion:'impatient',from:52.5,gaze:'m',flip:true});
    A.appraisalTable(k,640,735,{scale:1.02,width:840,pedestal:true});
    // Mountain of rejected lids strewn across the velvet table
    const cols=['#4b86b4','#e8c547','#d95d39','#63a375','#8e6c88','#e07a5f'];
    for(let i=0;i<16;i++){
      const lx=340+(i%8)*86+(rnd(i,2)-.5)*28,ly=498-Math.floor(i/8)*20+(rnd(i,3)-.5)*14;
      A.mismatchedLid(k,lx,ly,{scale:.42,shape:i%3===0?'square':i%3===1?'tiny':'warped',color:cols[i%cols.length],rot:(rnd(i,4)-.5)*50});
    }
    A.tupperwareTub(k,640,462,{scale:.92,lid:false,stain:true});
    // The lone gleaming translucent lid #47 peeking out on the left
    if(k.t>=55.2){
      const gx=435,gy=485-Math.sin(k.t*6)*4;
      k.circle(gx,gy,54,k.rad(gx,gy,54,'#fff2b288','#fff2b200'));
      A.mismatchedLid(k,gx,gy,{scale:.55,shape:'hero',color:'#f4e9d3',rot:-8});
    }
  });
  lidBanner(k,'LID #46','NO FIT',{u:k.inOut(52.3,55.4,.3,.25,'expoOut')});
  stock(k);
}

// ---------- SHOWSTOPPER: LID #47 CLICKS SHUT (58–76s) ----------
function showstopperVertigo(k){
  const u=k.p(58.0,64.0,'inOut');
  const ratio=k.tween(58.0,59.4,1.85,2.39,'inOut');
  const lidGap=mix(155,14,ease.inOut(u));
  k.stage3d({...k.vertigo(u,{subject:1000,from:1080,to:520}),y:365},[
    {z:1800,draw:()=>k.layer({x:640,y:360,scale:3.4},()=>k.layer({x:-640,y:-360},()=>A.museumHall(k,{curtains:false})))},
    {z:1240,draw:()=>{
      k.actor('k',420,765,1.2,{emotion:'nervous',motion:'hold-low',from:58.0,gaze:'camera'});
      k.actor('m',860,765,1.2,{emotion:'nervous',motion:'deadpan',from:58.0,gaze:'camera',flip:true});
    }},
    {z:1000,draw:()=>{
      A.appraisalTable(k,640,760,{scale:1.18,pedestal:true});
      A.tupperwareTub(k,640,446,{scale:1.34,lid:true,lidGap,stain:true});
    }}
  ]);
  k.spot([[640,340,420]],{dark:.35,color:'#180c06'});
  stock(k,{ratio});
}

function showstopperSnapFreeze(k){
  const F=65.0,T=70.6;
  const frozen=k.t>=F&&k.t<T;
  const st=k.t<F?k.t:frozen?F:k.t-(T-F);
  const fu=clamp((k.t-F)/(T-F));
  const orbit=frozen?Math.sin(fu*Math.PI):0;
  const lidGap=st<F?mix(14,0,k.p(64.0,F,'expoIn')):0;
  const flash=k.t>=F?Math.max(0,1-(k.t-F)/1.1):0;

  k.stage3d({
    x:640+(frozen?Math.sin(fu*TAU)*190:0),
    y:365-orbit*28,
    z:orbit*260,
    roll:frozen?Math.sin(fu*TAU)*5:0
  },[
    {z:1800,draw:()=>k.layer({x:640,y:360,scale:2.4},()=>k.layer({x:-640,y:-360},()=>A.museumHall(k,{curtains:false})))},
    {z:1240,draw:()=>k.atTime(st,()=>{
      k.actor('k',370,745,1.18,{emotion:'surprised',motion:'hands-up',from:64.5,gaze:'camera'});
      k.actor('m',910,745,1.18,{emotion:'surprised',motion:'surprised',from:64.5,gaze:'camera',flip:true});
    })},
    {z:1000,draw:()=>k.atTime(st,()=>{
      A.appraisalTable(k,640,775,{scale:1.15,pedestal:true});
      A.tupperwareTub(k,640,468,{scale:1.36,lid:true,lidGap,snapFlash:flash,stain:true});
    })},
    {z:820,draw:()=>{
      if(frozen){
        // Suspended golden museum dust motes frozen in midair
        for(let i=0;i<36;i++){
          const px=rnd(i,1)*1560-140,py=rnd(i,2)*520+90,pr=3+rnd(i,3)*7;
          k.star(px,py,pr,'#f6dc8d',{points:4,inner:.3,alpha:.78});
        }
      }
    }}
  ]);

  if(k.t>=F){
    k.godrays(640,90,{color:'#ffe8a3',alpha:.26,count:9,spread:1.5});
    k.bloom(.32,14);
    const snapScale=ease.back(k.p(F,F+.35,'linear'));
    if(k.t<70.5){
      k.layer({x:640,y:252,scale:snapScale},()=>{
        k.text('SNAP!',0,0,{size:82,font:'Bitter',weight:900,italic:true,fill:'#f6dc8d',stroke:'#24130a',width:12});
      });
      lidBanner(k,'LID #47','AIRTIGHT SEAL',{u:k.inOut(65.3,70.4,.35,.3,'expoOut'),good:true,y:138});
    }
  }
  stock(k,{ratio:2.39,warm:1.15});
}

function showstopperAwe(k){
  const ratio=k.tween(73.8,76.0,2.39,1.85,'inOut');
  const z=k.tween(71.5,76.0,1.04,1.16,'inOut');
  k.cam({x:640,y:355,zoom:z},()=>{
    A.museumHall(k,{curtains:false});
    k.actor('v',640,1115,2.32,{emotion:'warm',motion:'warm',from:71.5,gaze:'camera',shadow:false,feet:false});
  });
  k.godrays(640,40,{color:'#ffe8a3',alpha:.18,count:7,spread:1.2});
  stock(k,{ratio});
}

function finalValuation(k){
  const u=k.p(76.0,77.2,'back');
  k.cam({x:640,y:360,zoom:k.tween(76.0,82.2,1.0,1.07,'linear')},()=>{
    A.museumHall(k);
    k.actor('v',335,705,1.14,{emotion:'triumphant',motion:'present',from:76.4,gaze:'camera'});
    A.appraisalTable(k,920,760,{scale:.95,width:560,pedestal:true});
    A.tupperwareTub(k,920,506,{scale:.95,lid:true,lidGap:0,stain:true});
  });
  A.valuationPlaque(k,730,240,'$1.50',{scale:1.05,subtitle:'AT AUCTION · FINAL VALUE',reveal:u,shimmer:k.p(77.2,81.6,'linear')});
  stock(k);
}

function lotteryCelebration(k){
  k.cam({x:640,y:360,zoom:k.tween(82.2,87.2,1.02,1.08,'inOut')},()=>{
    A.museumHall(k);
    k.actor('k',315,695,1.1,{emotion:'excited',motion:'dance',from:82.2,gaze:'camera'});
    k.actor('m',505,695,1.1,{emotion:'triumphant',motion:'celebrate',from:82.5,gaze:'camera'});
    k.actor('v',965,695,1.08,{emotion:'warm',motion:'nod',from:82.2,gaze:'m',flip:true});
    A.appraisalTable(k,640,735,{scale:1.02,width:840,pedestal:true});
    A.tupperwareTub(k,640,462,{scale:.95,lid:true,lidGap:0,stain:true});
    // Celebratory gilded confetti drifting from museum ceiling
    const cols=['#f6dc8d','#d4a84b','#f6eedc','#e0662f','#2e6b52'];
    for(let i=0;i<36;i++){
      const ct=(k.t-82.0+rnd(i,1)*3)%3.2;
      const cx=120+rnd(i,2)*1040+Math.sin(k.t*3+i)*26;
      const cy=-30+ct*240;
      k.layer({x:cx,y:cy,rot:k.t*120+i*40},()=>k.rr(-8,-4,16,8,2,cols[i%cols.length]));
    }
  });
  A.appraisalChyron(k,'1983 BURNT-ORANGE VESSEL','SEALED · COMPLETE SET',{u:k.inOut(82.4,87.0,.4,.3,'expoOut'),value:'$1.50',x:70,y:518});
  stock(k);
}

function creditsRoll(k){
  A.museumHall(k,{sconces:true,curtains:true});
  k.rect(0,0,1280,720,'#1a0d06',{alpha:.72});
  // Small gleaming trophy tub on left pedestal
  A.appraisalTable(k,280,775,{scale:.72,width:440,pedestal:true});
  A.tupperwareTub(k,280,582,{scale:.72,lid:true,lidGap:0,stain:true});
  k.layer({x:180},()=>{
    k.credits([
      'ANTIQUE TUPPERWARE',
      'Heritage Roadshow: Plastic Arts Edition',
      '',
      'MATTHEW — Collector',
      'KYLE — Keeper of the Lid Drawer',
      'STERLING VOSS — Senior Plastic Appraiser',
      '',
      'PROVENANCE VERIFIED: 1983 POTLUCK',
      'TOTAL LIDS TESTED: 47',
      'FINAL VALUATION: $1.50 AT AUCTION',
      '',
      'A RizzTV Original'
    ],87.3,94.2,{size:27});
  });
  stock(k);
  k.fade(93.8,94.45,{out:true});
}

function postCreditsStinger(k){
  const z=k.tween(94.5,98.0,1.02,1.18,'inOut');
  k.cam({x:640,y:370,zoom:z},()=>{
    A.museumHall(k,{curtains:false,sconces:false});
    k.rect(0,0,1280,720,'#0c0603',{alpha:.52});
    A.appraisalTable(k,640,760,{scale:1.12,pedestal:true});
    // Mysterious green silhouette floating inside the sealed 1983 tub
    A.tupperwareTub(k,500,462,{scale:1.4,lid:true,lidGap:0,stain:true,mysteryInside:true});
    k.actor('v',875,1080,2.15,{emotion:'suspicious',motion:'concerned',from:94.6,gaze:'left',flip:true,shadow:false,feet:false});
    A.jewellerLoupe(k,578,395+Math.sin(k.t*3)*4,{scale:1.05,rot:14});
  });
  k.spot([[550,380,390]],{dark:.52,color:'#090402'});
  stock(k);
  k.fade(94.5,94.85);
  k.fade(97.6,98.0,{out:true});
}

// ---------- shot schedule with whip-pan montage transitions ----------
function runShot(k){
  if(k.t<5.2)return coldOpenPedestal(k);
  if(k.t<10.0)return coldOpenLoupe(k);
  if(k.t<17.0)return titleSequence(k);
  if(k.t<22.5)return provenanceWide(k);
  if(k.t<26.8)return provenanceKyle(k);
  if(k.t<31.4)return bottomStampInsert(k);
  if(k.t<36.0)return fatalFlawDrop(k);
  if(k.t<41.6)return drawerSlam(k);
  if(k.t<42.0)return k.whip(41.8,drawerSlam,montageSplitOne,{dur:.36,dir:1});
  if(k.t<46.6)return montageSplitOne(k);
  if(k.t<47.0)return k.whip(46.8,montageSplitOne,montageSplitTwo,{dur:.36,dir:-1});
  if(k.t<52.0)return montageSplitTwo(k);
  if(k.t<52.4)return k.whip(52.2,montageSplitTwo,montageDespair,{dur:.36,dir:1});
  if(k.t<58.0)return montageDespair(k);
  if(k.t<64.0)return showstopperVertigo(k);
  if(k.t<71.5)return showstopperSnapFreeze(k);
  if(k.t<76.0)return showstopperAwe(k);
  if(k.t<82.2)return finalValuation(k);
  if(k.t<87.2)return lotteryCelebration(k);
  if(k.t<94.5)return creditsRoll(k);
  return postCreditsStinger(k);
}

export default defineFilm({
  id:'antique-tupperware',
  title:'ANTIQUE TUPPERWARE',
  tagline:'Provenance: back of the fridge, third shelf.',
  seconds:98,
  cast:{
    m:N.cast.m,
    k:N.cast.k,
    v:{...N.cast.v,name:'Sterling Voss'}
  },
  lines,
  draw(k){
    k.captionStyle={fill:'#f6eedc',accent:'#e5be62',bg:'#22120ad8',y:660,size:31};
    k.bg('#180c06');
    runShot(k);
  },
  sound(s){
    // Quiet museum hall ambience throughout so there are no dead-air dropouts
    s.bed('amb_banquet_hall',0,98,.18);

    // 0-10s Cold open: stately Sunday-afternoon harpsichord & strings
    s.music({
      bpm:84,chords:'D A Bm G',
      parts:[
        {voice:'pluck',mode:'arp',octave:4,pattern:'x.x.x.x.x.x.x.x.',gain:.34},
        {voice:'strings',mode:'chord',octave:3,pattern:'x...............',length:14,gain:.28},
        {voice:'bass',mode:'root',octave:2,pattern:'x.......x.......',length:6,gain:.32}
      ],
      melody:[{voice:'piano',notes:'F#5:4 A5:4 D6:6 C#6:2 B5:4 A5:4 G5:8',loop:true,gain:.32}]
    },{from:0,to:10,gain:.42,fadeIn:.4,fadeOut:.3});

    // 10-17s Title sequence: dignified baroque antiques theme
    s.music({
      bpm:96,chords:'D A Bm F#m G D Em A',
      parts:[
        {voice:'pluck',mode:'arp',octave:4,pattern:'x.x.x.x.x.x.x.x.',gain:.42},
        {voice:'strings',mode:'chord',octave:4,pattern:'x.......x.......',length:8,gain:.36},
        {voice:'piano',mode:'fifth',octave:3,pattern:'x...x...x...x...',length:3,gain:.3},
        {voice:'bass',mode:'root',octave:2,pattern:'x.......x.......',length:6,gain:.38}
      ],
      melody:[{voice:'bell',notes:'D5:2 F#5:2 A5:4 D6:4 C#6:2 B5:2 A5:4 F#5:4 G5:4 B5:4 A5:8',gain:.35}]
    },{from:10,to:17,gain:.52,fadeIn:.2,fadeOut:.5});
    s.q('commercial_sparkle',10.6,{gain:.32,rate:.85});

    // 17-31.3s Provenance & Inspection: light chamber pizzicato, dropping out before fatal flaw
    s.music({
      bpm:92,chords:'G D Em Bm C G Am D',
      parts:[
        {voice:'pluck',mode:'arp',octave:4,pattern:'x...x.x.x...x.x.',gain:.32},
        {voice:'strings',mode:'chord',octave:3,pattern:'x...............',length:12,gain:.24},
        {voice:'bass',mode:'root',octave:2,pattern:'x.......x.......',length:4,gain:.28}
      ]
    },{from:17,to:31.3,gain:.38,fadeIn:.3,fadeOut:.25});
    s.q('glass_clink',27.4,{gain:.34,rate:1.1});

    // 31.4-36s Fatal flaw: no lid -> $0.00
    s.q('music_suspense_stab',31.5,{gain:.52});
    s.q('impact_thud',33.0,{gain:.5,rate:.75});
    s.q('music_sad_trombone',33.2,{gain:.42});

    // 36-55.3s Lid Montage: drawer slam + brisk chamber chase
    s.q('drawer_open',36.2,{gain:.48});
    s.q('impact_crash',36.65,{gain:.52,rate:.85});
    s.q('pot_clatter',36.75,{gain:.45});
    s.music({
      bpm:136,chords:'Dm Gm A7 Dm',
      drums:{wood:'x...x...x...x...',shaker:'x.x.x.x.x.x.x.x.'},
      parts:[
        {voice:'pluck',mode:'arp',octave:4,pattern:'x.x.x.x.x.x.x.x.',gain:.38},
        {voice:'marimba',mode:'chord',octave:4,pattern:'..x...x...x...x.',gain:.3},
        {voice:'bass',mode:'root',octave:2,pattern:'x...x...x...x...',length:2,gain:.36}
      ],
      melody:[{voice:'strings',notes:'D5:2 F5:2 A5:2 G5:2 F5:2 E5:2 D5:4 A4:2 C#5:2 E5:2 G5:2 F5:4 -:4',loop:true,gain:.32}]
    },{from:37.2,to:55.3,gain:.44,fadeIn:.2,fadeOut:.2});
    s.q('whoosh_fast',41.7,{gain:.45});
    s.q('carton_thump',43.0,{gain:.42});
    s.q('gameshow_wrong',44.2,{gain:.34,rate:.9});
    s.q('whoosh_fast',46.7,{gain:.45});
    s.q('plate_clink',48.0,{gain:.4,rate:1.15});
    s.q('gameshow_wrong',49.6,{gain:.34,rate:.92});
    s.q('whoosh_fast',52.1,{gain:.45});
    s.q('pot_clatter',52.8,{gain:.35,rate:1.1});

    // 55.3-65s Quiet discovery & Showstopper vertigo tension build
    s.q('commercial_sparkle',55.6,{gain:.35,rate:1.1});
    s.music({
      bpm:76,chords:'Bm G A Bm',
      parts:[
        {voice:'pad',mode:'chord',octave:3,pattern:'x...............',length:16,gain:.34},
        {voice:'strings',mode:'chord',octave:4,pattern:'x...............',length:16,gain:.32}
      ]
    },{from:57.8,to:64.9,gain:.38,fadeIn:.6,fadeOut:.1});
    s.q('riser_long',60.0,{gain:.45});

    // 65-76s Showstopper climax: airtight SNAP + triumphant choir & strings!
    s.q('cork_pop',65.0,{gain:.62,rate:1.15});
    s.q('impact_slap',65.02,{gain:.45,rate:1.3});
    s.q('commercial_sparkle',65.1,{gain:.5});
    s.q('crowd_gasp',65.3,{gain:.32});
    s.music({
      bpm:80,chords:'D G A D',
      parts:[
        {voice:'choir',mode:'chord',octave:4,pattern:'x...............',length:16,gain:.48},
        {voice:'strings',mode:'chord',octave:4,pattern:'x.......x.......',length:8,gain:.42},
        {voice:'brass',mode:'fifth',octave:3,pattern:'x...............',length:12,gain:.3},
        {voice:'bass',mode:'root',octave:2,pattern:'x.......x.......',length:8,gain:.38}
      ],
      melody:[{voice:'bell',notes:'D5:4 F#5:4 A5:4 D6:8 -:4 A5:4 D6:12',gain:.38}]
    },{from:65.05,to:76.0,gain:.56,fadeIn:.1,fadeOut:.6});

    // 76-82.2s Final Valuation reveal
    s.q('gameshow_reveal',76.1,{gain:.46});
    s.q('commercial_sparkle',76.8,{gain:.38});
    s.music({
      bpm:94,chords:'D A Bm G D A D D',
      parts:[
        {voice:'pluck',mode:'arp',octave:4,pattern:'x.x.x.x.x.x.x.x.',gain:.36},
        {voice:'strings',mode:'chord',octave:3,pattern:'x...............',length:14,gain:.3},
        {voice:'piano',mode:'chord',octave:4,pattern:'x...x...x...x...',length:3,gain:.28}
      ]
    },{from:76.2,to:82.2,gain:.44,fadeIn:.2,fadeOut:.2});

    // 82.2-94.2s Lottery celebration & dignified baroque credits finale
    s.q('crowd_applause_small',82.3,{gain:.42});
    s.q('crowd_cheer',82.6,{gain:.36});
    s.music({
      bpm:104,chords:'D A Bm F#m G D Em A',
      parts:[
        {voice:'pluck',mode:'arp',octave:4,pattern:'x.x.x.x.x.x.x.x.',gain:.4},
        {voice:'strings',mode:'chord',octave:4,pattern:'x.......x.......',length:8,gain:.36},
        {voice:'piano',mode:'fifth',octave:3,pattern:'x...x...x...x...',length:3,gain:.32},
        {voice:'bass',mode:'root',octave:2,pattern:'x.......x.......',length:6,gain:.36}
      ],
      melody:[{voice:'bell',notes:'D5:2 F#5:2 A5:4 D6:4 B5:4 A5:4 F#5:4 G5:4 E5:4 D5:8',loop:true,gain:.32}]
    },{from:82.2,to:94.1,gain:.48,fadeIn:.2,fadeOut:.8});

    // 94.5-98s Post-credits stinger
    s.q('fridge_groan',94.7,{gain:.3});
    s.q('music_suspense_stab',96.3,{gain:.48,rate:.92});
  }
});
