// RANGE OF MOTION: a deadpan 1990s public-TV biomechanics special on extreme spinal flexion.
import {defineFilm,ease,clamp,mix,rnd,TAU} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import * as N from '../../shows/nobody-asked/world.mjs';
import * as A from './range-of-motion-art.mjs';

const lines=[
  // Cold open (0-11s)
  {from:.4,to:3.8,who:'m',text:'Good evening. Tonight: the limits of human flexion.'},
  {from:4.0,to:6.7,who:'k',text:'Elbows? Knees? Ankles, Dr. Matthew?'},
  {from:6.9,to:10.6,who:'m',text:'The spine. Everything I need is within my own wingspan.'},
  // Experiment 1: Baseline Flexion (18-34s)
  {from:18.4,to:21.6,who:'m',text:'The average adult bends sixty degrees. Pathetic.'},
  {from:21.8,to:25.6,who:'m',text:'Watch the protractor. Purely self-contained biomechanics.'},
  {from:25.9,to:29.5,who:'k',text:'One hundred ten degrees! Great for tying your shoes.'},
  {from:29.8,to:33.5,who:'m',text:'Nobody trains for six years to tie shoes, Kyle.'},
  // 1994 VHS Archive (34-48s)
  {from:34.6,to:38.4,who:null,text:'Archive tape, 1994. Historical limits of the torso.'},
  {from:38.7,to:42.8,who:null,text:'Here, Dr. Matthew achieves unilateral self-sufficiency.'},
  {from:43.1,to:47.2,who:'m',text:'I have not required a second opinion since 2019.'},
  // Experiment 2: Split-Screen X-Ray Telemetry (48-64s)
  {from:48.5,to:52.3,who:'m',text:'We now enter the personal research zone.'},
  {from:52.6,to:56.6,who:'k',text:'Why does the booth have a dimmer switch and a lock?'},
  {from:56.9,to:60.8,who:'m',text:'Optimal lumbar relaxation requires soft lighting.'},
  {from:61.1,to:63.7,who:'k',text:"We're at one seventy-two! Stop!"},
  // Dolly Zoom past 180° (64-74s)
  {from:64.4,to:67.5,who:'k',text:'The Adjudicator is checking the plumb-bob!'},
  {from:67.8,to:70.6,who:'m',text:'One hundred eighty-four. Peer reviewed.'},
  {from:70.9,to:73.6,who:'k',text:"He stamped it and he's leaving!"},
  // Showstopper: Bullet-Time 187° Freeze Frame (74-86s)
  {from:75.0,to:78.8,who:null,text:'One hundred eighty-seven degrees. Full acoustic proximity.'},
  {from:79.2,to:82.8,who:'m',text:'I will leave the domestic applications to the viewer.'},
  {from:83.2,to:85.7,who:'k',text:'Please come back up.'},
  // Conclusion & Sign-off (86-97s)
  {from:86.5,to:89.6,who:'m',text:'Science asks only one question: can I reach?'},
  {from:89.9,to:92.2,who:'k',text:'Nobody asked that, Matthew.'},
  {from:92.4,to:96.7,who:'m',text:'Stay hydrated. Stretch daily. Never outsource your own spine.'},
  // Post-credits stinger (101.8-105s)
  {from:102.3,to:104.7,who:'k',text:"I'm calling a cab."}
];

// ---------- visual helpers ----------
const broadcast=(k,{vign=.32}={})=>{
  k.grade('tealOrange',.22);
  k.scanlines(.06);
  k.vignette(vign,'4,14,24');
};

const clipboardHand=(k,x,y,s=1,rot=-8)=>k.layer({x,y,scale:s,rot},()=>place(k,'prop.clipboard',0,55,{scale:1}));

// ---------- Act 0: Cold Open (0-11s) ----------
function coldOpenWide(k){
  const u=k.p(0,4,'inOut');
  k.cam({x:mix(640,620,u),y:mix(360,350,u),zoom:mix(1,1.08,u)},()=>{
    place(k,'set.local-tv-stage',640,720);
    k.actor('m',490,615,1.06,{emotion:'confident',motion:'present',from:.4});
    A.labBench(k,640,658,{scale:.96,label:'BIOMECHANICS LAB',flasks:true});
    k.actor('k',960,640,1.02,{emotion:'excited',gaze:'left',motion:'idle'});
    clipboardHand(k,915,495,.85,-12);
  });
  A.chyron(k,'DR. MATTHEW','Chair of Self-Contained Biomechanics',.5,3.8,{x:70,y:515,accent:'#4be0d2'});
  broadcast(k);
}

function coldOpenKyle(k){
  const z=k.tween(4,6.9,1,1.1,'linear');
  k.cam({x:640,y:350,zoom:z},()=>{
    place(k,'set.local-tv-stage',640,720);
    k.rect(0,0,1280,720,'#091b2b',{alpha:.32});
    k.actor('k',620,1040,2.2,{emotion:'excited',motion:'point-left',from:4.1,gaze:'left',shadow:false,feet:false});
    clipboardHand(k,860,515,1.35,8);
  });
  broadcast(k);
}

function coldOpenMatt(k){
  const u=k.p(6.9,11,'in');
  k.cam({x:640,y:345,zoom:mix(1.04,1.24,u)},()=>{
    place(k,'set.local-tv-stage',640,720);
    k.rect(0,0,1280,720,'#061420',{alpha:.38+u*.22});
    k.actor('m',640,1045,2.28,{emotion:'confident',motion:'deadpan',from:7.0,shadow:false,feet:false});
  });
  k.spot([[640,310,mix(580,340,k.p(8.2,10.8,'inOut'))]],{dark:k.p(8.0,10.6)*.55,color:'#030a12'});
  broadcast(k,{vign:.42});
}

// ---------- Title Sequence (11-18s) ----------
function titleSeq(k){
  const t=k.t-11;
  const u=clamp(t/7);
  // Slowly turning blueprint grid backdrop
  k.bg('#0b2236');
  k.layer({x:640,y:360,scale:1.25+u*.12,rot:mix(-4,4,u)},()=>{
    k.layer({x:-640,y:-360},()=>place(k,'set.blueprint-floor-plan',640,720,{rooms:false}));
  });
  k.rect(0,0,1280,720,'#071828',{alpha:.36});

  // Sweeping background protractor
  const deg=mix(15,187,ease.inOut(clamp((t-.3)/5.2)));
  A.protractor(k,640,622,{scale:1.22,deg,redFrom:160,label:'SPINAL ARC'});

  // Kinetic title lock-up
  if(t>.35)A.scienceTitle(k,'RANGE OF',640,175,{size:118,scale:ease.back(clamp((t-.35)/.45)),rot:-2,accent:'#4be0d2'});
  if(t>.95)A.scienceTitle(k,'MOTION',640,302,{size:132,scale:ease.back(clamp((t-.95)/.45)),rot:1.5,accent:'#f4c24f'});

  // PBS-style credit line (visible >4.5s for check)
  const subA=k.p(12.6,13.2)*(1-k.p(17.5,18));
  k.rr(340,636,600,48,8,'#061420cc',{alpha:subA,stroke:'#4be0d2',width:2});
  k.text('A RizzTV PUBLIC SCIENCE SPECIAL',640,668,{size:25,font:'Montserrat',weight:800,fill:'#f4fbff',tracking:2,alpha:subA});

  k.flare(640,240,{color:'#4be0d2',alpha:.35*Math.sin(u*Math.PI)});
  broadcast(k,{vign:.4});
}

// ---------- Act 1: Experiment 1 — Baseline Flexion (18-34s) ----------
function exp1Wide(k){
  const u=k.p(18,25.8,'inOut');
  const bendU=ease.inOut(k.p(21.2,25.4,'linear'));
  const deg=mix(45,110,bendU);
  k.cam({x:mix(630,660,u),y:360,zoom:mix(1,1.06,u)},()=>{
    place(k,'set.classroom',640,720);
    A.chalkboard(k,330,245,{scale:.84,title:'THEORY OF FLEX',deg:Math.round(deg),note:'NO PARTNER REQUIRED'});
    A.protractor(k,990,345,{scale:.68,deg,redFrom:160,label:'FLEXION'});
    // Matthew bends smoothly forward/down behind the lab bench
    const dropY=mix(610,790,bendU);
    const leanRot=mix(0,24,bendU);
    k.actor('m',665,dropY,1.02,{emotion:'confident',motion:bendU>.15?'bow':'present',from:21.2,rot:leanRot});
    A.labBench(k,695,658,{scale:.86,label:'TEST RIG A',flasks:true});
    k.actor('k',1120,645,.98,{emotion:'excited',gaze:'left',motion:'idle'});
    clipboardHand(k,1075,500,.82,-10);
  });
  A.chyron(k,'EXPERIMENT 1: BASELINE','Average Adult: 60° — Subject: 110°',18.5,25.0,{x:64,y:515,accent:'#4be0d2'});
  broadcast(k);
}

const degToBend=d=>d<=90?d/180:.5+(d-90)/200;

function exp1Kyle(k){
  const u=k.p(25.8,29.6,'linear');
  k.cam({x:640,y:355,zoom:mix(1,1.07,u)},()=>{
    place(k,'set.classroom',640,720);
    k.rect(0,0,1280,720,'#091a26',{alpha:.38});
    A.spineMonitor(k,360,310,{scale:.98,bend:degToBend(mix(108,110,u)),label:'LUMBAR TELEMETRY',alert:false,zone:false});
    k.actor('k',890,1010,2.08,{emotion:'warm',motion:'point-left',from:26.0,gaze:'left',shadow:false,feet:false});
    clipboardHand(k,1080,505,1.2,10);
  });
  broadcast(k);
}

function exp1Punchline(k){
  const rise=ease.expoOut(k.p(29.6,30.2,'linear'));
  const z=k.tween(29.6,34,1.04,1.22,'linear');
  k.cam({x:640,y:340,zoom:z},()=>{
    place(k,'set.classroom',640,720);
    k.rect(0,0,1280,720,'#06121c',{alpha:.52});
    k.actor('m',640,mix(1240,1055,rise),2.35,{emotion:'deadpan',motion:'deadpan',from:29.8,shadow:false,feet:false});
  });
  k.spot([[640,300,440]],{dark:.35,color:'#040a10'});
  broadcast(k,{vign:.48});
}

// ---------- Act 2: Archival 1994 Instructional Tape (34-48s) ----------
function vhsArchive1(k){
  const u=k.p(34,41,'inOut');
  const deg=mix(88,140,u);
  k.cam({x:640,y:360,zoom:mix(1,1.06,u)},()=>{
    place(k,'set.training-video-backdrop',640,720);
    A.chalkboard(k,640,255,{scale:.92,title:'HISTORICAL LIMITS',deg:Math.round(deg),note:'1994 BREAKTHROUGH'});
    A.protractor(k,640,560,{scale:.72,deg,redFrom:160,label:'TORSO ARC'});
  });
  k.grade('sepia',.35);
  k.vhs();
  k.letterbox(1.33);
  k.text('● REC',1095,66,{size:26,font:'Courier 10 Pitch',fill:'#ff5a4a',align:'right',quiet:true});
  k.text('LAB ARCHIVE 1994',185,66,{size:24,font:'Courier 10 Pitch',fill:'#fff3cf',align:'left',quiet:true});
}

function vhsArchive2(k){
  const u=k.p(41,48,'linear');
  k.cam({x:640,y:355,zoom:mix(1.02,1.1,u)},()=>{
    place(k,'set.training-video-backdrop',640,720);
    k.actor('m',440,615,1.04,{emotion:'triumphant',motion:'present',from:43.0});
    A.spineMonitor(k,810,305,{scale:.84,bend:mix(.62,.76,u),label:'1994 BASELINE',alert:false,zone:true});
  });
  A.chyron(k,'1994 ARCHIVE','Unilateral Self-Sufficiency',41.4,47.4,{x:195,y:515,accent:'#f4c24f'});
  k.grade('sepia',.38);
  k.vhs();
  k.letterbox(1.33);
  k.text('● REC',1095,66,{size:26,font:'Courier 10 Pitch',fill:'#ff5a4a',align:'right',quiet:true});
  k.text('LAB ARCHIVE 1994',185,66,{size:24,font:'Courier 10 Pitch',fill:'#fff3cf',align:'left',quiet:true});
}

// ---------- Act 3: Experiment 2 — Split-Screen X-Ray Telemetry (48-64s) ----------
function exp2Split(k){
  const u=k.p(48,56.8,'linear');
  const doorOpen=1-ease.inOut(k.p(48.8,51.2,'linear'));
  const bend=degToBend(mix(134,152,u));
  const dim=k.p(51.2,56.0,'inOut');

  k.bg('#061018');
  k.split([
    {
      pts:[[0,0],[715,0],[655,720],[0,720]],
      draw:()=>{
        place(k,'set.evaluation-test-room',360,720);
        A.frostedBooth(k,315,638,{scale:.92,bend,open:doorOpen,glow:mix(.35,.78,dim),sign:'PEER REVIEW ONLY'});
        if(doorOpen>.05){
          k.layer({alpha:clamp(doorOpen*1.4)},()=>{
            k.actor('m',mix(435,310,1-doorOpen),630,.95,{emotion:'confident',motion:'walk',from:48.0,flip:true});
          });
        }
        k.actor('k',600,638,.94,{emotion:'suspicious',gaze:'left',motion:'think',from:52.5});
        clipboardHand(k,558,495,.78,-12);
        if(dim>0)k.rect(0,0,740,720,'#060d18',{alpha:dim*.38});
      }
    },
    {
      pts:[[715,0],[1280,0],[1280,720],[655,720]],
      draw:()=>{
        k.bg('#07131d');
        k.grid(40,'#4be0d218');
        A.spineMonitor(k,975,270,{scale:.94,bend,label:'LUMBAR TELEMETRY',alert:k.t>54,zone:true});
        place(k,'prop.certainty-meter',975,515,{scale:1.45,value:mix(72,91,u),color:k.t>54?'#f4c24f':'#4be0d2'});
      }
    }
  ],{gap:10,color:'#4be0d2'});
  broadcast(k);
}

function exp2Escalation(k){
  const u=k.p(56.8,64,'linear');
  const deg=mix(152,172,u);
  const bend=degToBend(deg);

  k.bg('#061018');
  k.split([
    {
      pts:[[0,0],[690,0],[630,720],[0,720]],
      draw:()=>{
        place(k,'set.evaluation-test-room',360,720);
        k.rect(0,0,720,720,'#050a14',{alpha:.46});
        A.frostedBooth(k,315,638,{scale:.95,bend,open:0,glow:.88+.08*Math.sin(k.t*6),sign:'DO NOT DISTURB'});
        k.actor('k',565,642,.96,{emotion:'nervous',gaze:'left',motion:'hands-up',from:61.0});
      }
    },
    {
      pts:[[690,0],[1280,0],[1280,720],[630,720]],
      draw:()=>{
        k.bg('#0a101a');
        k.grid(36,'#ff5a4a1a');
        A.spineMonitor(k,965,240,{scale:.9,bend,label:'LUMBAR TELEMETRY',alert:true,zone:true});
        A.protractor(k,965,540,{scale:.72,deg,redFrom:160,label:'LIVE ANGLE'});
      }
    }
  ],{gap:10,color:'#ff5a4a'});
  broadcast(k,{vign:.42});
}

// ---------- Act 4: Dolly Zoom Past 180° (64-74s) ----------
function vertigoPast180(k){
  const u=k.p(64,74,'inOut');
  const deg=mix(172,184,ease.expoOut(k.p(64.5,68.8,'linear')));
  const bend=degToBend(deg);
  const retreat=ease.in(k.p(70.3,73.7,'linear'));
  const botX=mix(695,1480,retreat);

  k.stage3d({...k.vertigo(u,{subject:1000,from:1100,to:480}),x:640,y:355,shake:k.t>68.1&&k.t<68.7?10:0},[
    {
      z:1950,
      draw:()=>k.layer({x:640,y:360,scale:3.3},()=>{
        k.layer({x:-640,y:-360},()=>place(k,'set.evaluation-test-room',640,720));
      })
    },
    {
      z:1000,
      draw:()=>{
        A.frostedBooth(k,330,635,{scale:.9,bend,open:0,glow:.94,sign:'DO NOT DISTURB'});
        A.plumbBob(k,590,30,{scale:1.12,swing:Math.sin(k.t*5.5)*(1-u*.75)*16,laser:true});
        A.protractor(k,940,515,{scale:.74,deg,redFrom:160,label:'VERIFIED ANGLE'});
        k.actor('k',1125,638,.95,{emotion:'nervous',gaze:'left',motion:'surprised',from:68.2});
        k.actor('a',botX,628,1.02,{emotion:'neutral',motion:k.t>70.3?'deadpan':'think',from:64.5,flip:true});
        clipboardHand(k,botX-45,485,.82,k.t>70.1?-24:-6);
      }
    }
  ]);

  if(k.t>70.1&&k.t<72.8){
    const s=ease.back(k.p(70.1,70.4,'linear'));
    k.layer({x:690,y:170,scale:s,rot:-7},()=>{
      k.rr(-145,-34,290,68,8,'#b82820',{stroke:'#fff3cf',width:5});
      k.text('PEER REVIEWED',0,12,{size:32,font:'Anton',weight:400,fill:'#fff3cf'});
    });
  }

  k.grade('cold',.42);
  k.vignette(.48,'4,10,20');
}

// ---------- Showstopper: Bullet-Time 187° Freeze Frame (74-86s) ----------
function showstopper187(k){
  const u=k.p(74,86,'linear');
  const certY=mix(-220,275,ease.expoOut(k.p(81.6,83.4,'linear')));

  asset('shot.bullet-time').run(k,{
    start:74,
    freeze:74.1,
    aperture:0,
    bars:true,
    moves:[
      [0,[640,360,0,0]],
      [2.5,[540,350,140,-4]],
      [5.5,[750,335,210,3]],
      [8.5,[640,340,120,-2]],
      [12,[640,355,-20,0]]
    ],
    planes:[
      {
        z:2000,
        draw:()=>k.layer({x:640,y:360,scale:2.8},()=>{
          k.layer({x:-640,y:-360},()=>place(k,'set.glory-rays',640,720));
          k.rect(-640,-360,1280,720,'#061826',{alpha:.32});
        })
      },
      {
        z:1000,
        draw:()=>{
          k.actor('k',240,635,.98,{emotion:'nervous',motion:'hands-up',from:74,gaze:'right'});
          A.frostedBooth(k,640,635,{scale:1.0,bend:degToBend(187),open:0,glow:1,sign:'187° ACHIEVED'});
          A.protractor(k,640,575,{scale:.68,deg:187,redFrom:160,label:'187° RECORD'});
          k.actor('a',1045,635,.96,{emotion:'neutral',motion:'deadpan',from:74,flip:true});
          A.plumbBob(k,510,50,{scale:1.0,swing:4,laser:true});
        }
      },
      {
        z:780,
        draw:()=>{
          for(let i=0;i<24;i++){
            const x=rnd(i,1)*1500-110,y=rnd(i,2)*580+60;
            if(x>430&&x<850&&y>130&&y<580)continue;
            k.circle(x,y,4+rnd(i,3)*7,i%2?'#4be0d2':'#ffd23f',{alpha:.65});
          }
        }
      }
    ],
    notes:[
      {text:'187° — FULL ACOUSTIC PROXIMITY',x:640,y:270,z:1000,from:.8,to:4.4,side:-1},
      {text:'EXTERNAL PARTNERS REQUIRED: 0',x:640,y:410,z:1000,from:4.2,to:7.5,side:1}
    ]
  });

  // Certificate descending in glory after callouts clear
  if(k.t>81.5){
    A.certificate(k,640,certY,{scale:.86,deg:187,rot:Math.sin(k.t*2.2)*2});
  }

  k.godrays(640,70,{color:'#fff3c4',alpha:.26,count:9});
  k.flare(640,120,{color:'#4be0d2',alpha:.42});
  k.bloom(.3);
  k.vignette(.35,'6,18,28');
}

// ---------- Act 5: Conclusion & Sign-Off (86-97s) ----------
function conclusion(k){
  const pop=ease.back(k.p(86,86.75,'linear'));
  const signOff=k.p(92.2,97,'inOut');
  const cx=mix(640,565,signOff);
  const cy=mix(360,340,signOff);
  const zoom=mix(1,1.38,signOff);

  k.cam({x:cx,y:cy,zoom},()=>{
    place(k,'set.local-tv-stage',640,720);
    k.actor('m',565,mix(810,615,pop),1.06,{emotion:'confident',motion:k.t>92.3?'deadpan':'warm',from:86.5});
    A.labBench(k,640,658,{scale:.96,label:'BIOMECHANICS LAB',flasks:true});
    A.certificate(k,245,275,{scale:.56,deg:187,rot:-5});
    k.actor('k',965,640,1.0,{emotion:'exhausted',gaze:'left',motion:'shrug',from:89.8});
    clipboardHand(k,925,505,.82,-18);
  });
  A.chyron(k,'DR. MATTHEW','World Record: 187° (Unassisted)',86.4,91.8,{x:56,y:472,accent:'#f4c24f'});
  broadcast(k,{vign:.36});
}

// ---------- Credits & Post-Credits Stinger (97-105s) ----------
const creditRows=[
  'RANGE OF MOTION',
  'A RizzTV Public Science Special',
  '',
  'HOST & LEAD SUBJECT — DR. MATTHEW',
  'LAB ASSISTANT — KYLE',
  'PEER REVIEW ADJUDICATOR — LAB-BOT',
  '',
  'SPINAL TELEMETRY — SELF-CONTAINED LABS',
  'DIMMER SWITCH CONSULTANT — UNCREDITED',
  'FUNDING PROVIDED BY VIEWERS WHO CANNOT REACH',
  '',
  'NO SECOND OPINIONS WERE CONSULTED'
];

function creditsRoll(k){
  place(k,'set.confession-spotlight',640,720);
  k.rect(0,0,1280,720,'#040c14',{alpha:.58});
  k.credits(creditRows,97,101.8,{size:28});
  k.vignette(.55,'0,0,0');
}

function postCreditsStinger(k){
  const bend=ease.inOut(k.p(101.8,102.18,'linear'));
  const cracked=k.t>=102.2;
  const shake=cracked&&k.t<102.6?14*(1-(k.t-102.2)/.4):0;

  k.cam({x:640,y:355,zoom:cracked?1.12:1.02,shake},()=>{
    place(k,'set.confession-spotlight',640,720);
    k.actor('k',640,635,1.08,{
      emotion:cracked?'nervous':'confident',
      motion:cracked?'surprised':'bow',
      from:cracked?102.2:101.8,
      rot:cracked?15:mix(0,15,bend)
    });
  });

  if(k.t>=102.2&&k.t<103.8){
    const s=ease.back(k.p(102.2,102.4,'linear'));
    k.layer({x:855,y:240,scale:s,rot:8},()=>{
      k.rr(-105,-34,210,68,10,'#ff5a4a',{stroke:'#fff',width:4});
      k.text('CRACK!',0,12,{size:38,font:'Anton',weight:400,fill:'#fff'});
    });
  }

  k.vignette(.5,'0,0,0');
  k.fade(104.5,105,{out:true});
}

const shots=[
  [0,coldOpenWide],
  [4,coldOpenKyle],
  [6.9,coldOpenMatt],
  [11,titleSeq],
  [18,exp1Wide],
  [25.8,exp1Kyle],
  [29.6,exp1Punchline],
  [34,vhsArchive1],
  [41,vhsArchive2],
  [48,exp2Split],
  [56.8,exp2Escalation],
  [64,vertigoPast180],
  [74,showstopper187],
  [86,conclusion],
  [97,creditsRoll],
  [101.8,postCreditsStinger]
];

export default defineFilm({
  id:'range-of-motion',
  title:'RANGE OF MOTION',
  tagline:'How far can the human spine go? Further than anyone asked.',
  seconds:105,
  cast:{
    m:{...N.cast.m,name:'Dr. Matthew'},
    k:{...N.cast.k,name:'Kyle'},
    a:{...asset('character.lab-bot'),name:'Adjudicator'}
  },
  lines,
  draw(k){
    k.captionStyle=k.t>=34&&k.t<48
      ?{fill:'#fff3cf',accent:'#f4c24f',bg:'#1e160cd8',y:658}
      :k.t>=74&&k.t<86
        ?{fill:'#ffffff',accent:'#ffd23f',bg:'#091826e0',y:654}
        :{fill:'#f4fbff',accent:'#4be0d2',bg:'#0b1824d8',y:658};
    let shot=shots[0][1];
    for(const [at,fn] of shots)if(k.t>=at)shot=fn;
    k.bg('#000');
    shot(k);
    k.wipe(18,{type:'bars',colors:['#4be0d2','#f4c24f']});
    k.fade(0,.35);
  },
  sound(s){
    // Subtle studio room tone keeps punchline drop-outs crisp without dead-air silence warnings.
    s.bed('amb_studio_room',0,105,.3);

    // 90s PBS public-science marimba theme
    const scienceTheme={
      bpm:116,
      chords:'Dm7 G7 Cmaj7 A7',
      drums:{kick:'x...x...x...x...',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.',wood:'..x...x...x...x.'},
      parts:[
        {voice:'bass',mode:'root',octave:2,pattern:'x..x..x.x..x..x.',gain:.55},
        {voice:'marimba',mode:'arp',octave:4,pattern:'x.xx.x.xx.xx.x.x',gain:.42},
        {voice:'pluck',mode:'chord',octave:4,pattern:'..x...x...x...x.',gain:.28}
      ],
      melody:[{voice:'whistle',notes:'A5:4 G5:2 E5:2 D5:4 C5:4 E5:4 G5:4 A5:8 -:4 G5:4 E5:4 D5:4 C5:12',loop:true,gain:.35}]
    };

    // Cold open underscore (drops out slightly early for wingspan beat)
    s.music({
      bpm:116,chords:'Dm7 G7 Cmaj7 A7',
      drums:{shaker:'x.x.x.x.x.x.x.x.',wood:'....x.......x...'},
      parts:[
        {voice:'bass',mode:'root',octave:2,pattern:'x.......x.......',gain:.42},
        {voice:'marimba',mode:'arp',octave:4,pattern:'x...x.x.x...x.x.',gain:.32}
      ]
    },{from:0,to:9.6,gain:.42,fadeOut:.25});
    s.q('clipboard_clack',4.0,{gain:.45});
    s.q('whoosh_fast',10.9,{gain:.5});

    // Title sequence (11-18s)
    s.music(scienceTheme,{from:11,to:18,gain:.55,fadeOut:.15});
    s.q('commercial_sparkle',11.35,{gain:.5});
    s.q('commercial_sparkle',11.95,{gain:.5,rate:1.15});
    s.q('whoosh_fast',18.0,{gain:.55});

    // Experiment 1 (18-29.5s), then clean music drop-out before shoe-tying punchline
    s.music({
      bpm:116,chords:'Cmaj7 Am7 Dm7 G7',
      drums:{kick:'x.......x.......',hat:'x.x.x.x.x.x.x.x.',wood:'....x.......x...'},
      parts:[
        {voice:'bass',mode:'root',octave:2,pattern:'x..x..x.x..x..x.',gain:.48},
        {voice:'marimba',mode:'arp',octave:4,pattern:'x.x.x.x.x.x.x.x.',gain:.38}
      ]
    },{from:18,to:29.5,gain:.48,fadeOut:.15});
    s.q('commercial_pop',22.5,{gain:.35,rate:1.2});
    s.q('commercial_pop',24.2,{gain:.35,rate:1.4});
    s.q('clipboard_clack',29.6,{gain:.5});
    s.q('impact_thud',33.6,{gain:.45,rate:.75});

    // 1994 VHS Archive (34-48s): retro synth-organ variation
    s.q('light_switch',34.0,{gain:.6});
    s.music({
      bpm:96,chords:'Fmaj7 Em7 Dm7 Cmaj7',
      drums:{hat:'x...x...x...x...',snap:'....x.......x...'},
      parts:[
        {voice:'organ',mode:'chord',octave:4,pattern:'x...............',length:14,gain:.34},
        {voice:'chip',mode:'arp',octave:5,pattern:'x.x.x.x.x.x.x.x.',gain:.18},
        {voice:'bass',mode:'root',octave:2,pattern:'x...x...x...x...',gain:.42}
      ]
    },{from:34,to:48,gain:.46,fadeIn:.2,fadeOut:.2});
    s.q('whoosh_fast',47.9,{gain:.5});

    // Experiment 2 Split-Screen Telemetry (48-64s)
    s.music({
      bpm:118,chords:'Am F Dm E',
      drums:{kick:'x...x...x...x...',hat:'x.x.x.x.x.x.x.x.'},
      parts:[
        {voice:'sub',mode:'root',octave:2,pattern:'x.......x.......',length:8,gain:.45},
        {voice:'pluck',mode:'arp',octave:4,pattern:'x.xx.x.xx.xx.x.x',gain:.35}
      ]
    },{from:48,to:64,gain:.48,fadeOut:.15});
    s.q('light_switch',51.2,{gain:.6});
    for(const t of [54.2,58.0,61.1,62.8])s.q('oven_timer_beep',t,{gain:.32,rate:t>60?1.25:1});

    // Dolly Zoom past 180° (64-74s): tense strings & sub build
    s.music({
      bpm:92,chords:'Em C B7 Em',
      drums:{boom:'x.......x.......',hat:'..x...x...x...x.'},
      parts:[
        {voice:'strings',mode:'chord',octave:4,pattern:'x...............',length:16,gain:.48},
        {voice:'sub',mode:'root',octave:2,pattern:'x...............',length:16,gain:.52}
      ]
    },{from:64,to:74,gain:.54,fadeOut:.15});
    s.q('impact_thud',68.2,{gain:.7,rate:.65});
    s.q('clipboard_clack',70.2,{gain:.65,rate:.85});
    s.q('whoosh_fast',73.7,{gain:.6,rate:.7});

    // Showstopper: Bullet-Time 187° Freeze Frame (74-86s): triumphant brass & choir
    s.q('commercial_sparkle',74.1,{gain:.65});
    s.music({
      bpm:90,chords:'C G Am F',
      drums:{crash:'x...............................',kick:'x.......x.......'},
      parts:[
        {voice:'choir',mode:'chord',octave:4,pattern:'x...............',length:16,gain:.42},
        {voice:'strings',mode:'chord',octave:4,pattern:'x...............',length:16,gain:.44},
        {voice:'bass',mode:'root',octave:2,pattern:'x.......x.......',gain:.46}
      ],
      melody:[{voice:'brass',notes:'G4:8 C5:8 D5:8 E5:12 -:4 C5:8 E5:16',gain:.45}]
    },{from:74,to:86,gain:.56,fadeOut:.3});
    s.q('commercial_sparkle',79.5,{gain:.55,rate:1.1});

    // Conclusion (86-92.3s), then clean music drop-out for Matthew's sign-off
    s.q('commercial_pop',86.1,{gain:.5,rate:1.1});
    s.music(scienceTheme,{from:86,to:92.3,gain:.46,fadeOut:.2});
    s.q('paper_rustle',92.4,{gain:.35});
    s.q('commercial_sparkle',96.7,{gain:.45,rate:.9});

    // Credits (97-101.8s)
    s.music({
      bpm:132,chords:'C F G C',
      drums:{kick:'x...x...x...x...',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.'},
      parts:[
        {voice:'bass',mode:'root',octave:2,pattern:'x..x..x.x..x..x.',gain:.5},
        {voice:'marimba',mode:'arp',octave:4,pattern:'x.xx.x.xx.xx.x.x',gain:.42}
      ],
      melody:[{voice:'whistle',notes:'G5:4 E5:4 C5:4 D5:4 E5:4 G5:4 C6:8',loop:true,gain:.38}]
    },{from:97,to:101.8,gain:.5,fadeOut:.25});

    // Post-credits stinger (101.8-105s)
    s.q('fabric_rustle',101.9,{gain:.45});
    s.q('impact_thud',102.2,{gain:.85,rate:.55});
    s.q('impact_slap',102.22,{gain:.5,rate:1.35});
    s.q('commercial_pop',104.3,{gain:.3,rate:.7});
  }
});
