// THE QUIET CAR: a Hitchcockian Cold-War espionage thriller set inside Carriage 4 of a commuter train.
import {defineFilm,ease,clamp,mix,rnd,TAU} from '../cine.mjs';
import {place} from '../../assets/index.mjs';
import * as N from '../../shows/nobody-asked/world.mjs';
import * as A from './quiet-car-art.mjs';

const lines=[
  {from:.8,to:3.8,who:null,text:'Carriage 4. Fourteen minutes to Central.'},
  {from:4.5,to:7.2,who:'m',text:'Nobody breathe until Central.'},
  {from:7.5,to:9.8,who:'k',text:'I am already holding it.'},
  {from:17.4,to:19.6,who:'k',text:'Want a mint?'},
  {from:19.8,to:21.4,who:'m',text:'Drop it.'},
  {from:22.0,to:25.0,who:'k',text:'It is a silent wrapper. Mostly.'},
  {from:25.4,to:28.2,who:'m',text:'Forty-four decibels, Kyle!'},
  {from:29.2,to:31.8,who:'m',text:'She heard the foil.'},
  {from:32.0,to:33.9,who:'k',text:'Hide the mint!'},
  {from:35.2,to:37.0,who:'i',text:'Tickets.'},
  {from:37.4,to:39.4,who:'m',text:"Right here, ma'am."},
  {from:40.2,to:43.2,who:'m',text:'Twenty-two decibels. Pure silk.'},
  {from:43.6,to:45.3,who:'i',text:'And yours?'},
  {from:46.0,to:48.6,who:'k',text:'Mine is in my secure wallet.'},
  {from:49.0,to:51.8,who:'m',text:'Please tell me that has a zip.'},
  {from:52.5,to:55.2,who:'k',text:'Military-grade nylon Velcro.'},
  {from:55.6,to:58.3,who:'m',text:'We are at forty-eight decibels!'},
  {from:59.0,to:61.5,who:'i',text:'Fifty decibels is removal.'},
  {from:61.8,to:63.8,who:'k',text:'I will go slow.'},
  {from:64.2,to:66.5,who:'m',text:'One millimetre at a time.'},
  {from:69.0,to:72.2,who:null,text:'49.9 decibels. Four hundred twelve hooks.'},
  {from:75.4,to:77.8,who:'k',text:'Got it. Forty-nine point eight.'},
  {from:78.2,to:81.0,who:'i',text:'Forty-nine point eight. Acceptable.'},
  {from:81.2,to:83.3,who:'m',text:'We survived Carriage Four.'},
  {from:84.0,to:87.2,who:null,text:'PA SPEAKER: NEXT STOP, CENTRAL!'},
  {from:93.0,to:95.4,who:'k',text:'Still want that mint?'}
];

// ---------- noir film stock ----------
function stock(k,{blinds=true,ratio=2.39,cold=.55,noir=.35}={}){
  if(blinds)k.blinds({angle:-18,alpha:.22,gap:96,drift:46});
  k.grade('cold',cold);
  k.grade('noir',noir);
  k.vignette(.48,'4,10,18');
  k.grain(.11);
  k.letterbox(ratio);
}

// ---------- helper: seated commuters ----------
function seatedPair(k,{m={},q={}}={}){
  k.actor('m',440,688,1.22,{emotion:'nervous',shadow:false,feet:false,...m});
  k.actor('k',820,688,1.22,{emotion:'warm',shadow:false,feet:false,...q});
  // Foreground seat rail / lap bar
  k.rr(240,545,800,90,14,'#16212e',{stroke:'#0b1016',width:4});
}

// ---------- 1. COLD OPEN (0 - 10s) ----------
function coldWindow(k){
  const z=k.tween(0,4.2,1.0,1.14,'inOut');
  k.cam({x:640,y:340,zoom:z},()=>{
    k.bg('#0b1118');
    A.carriageInterior(k,{speed:820,placard:false});
    // Hero rain-streaked window framed cleanly inside 2.39 widescreen
    A.rainWindow(k,210,192,520,285,{speed:880,tunnel:.65,radius:16});
    A.quietPlacard(k,470,152,.88);
    // Live analog decibel meter humming calmly at 18 dB
    A.decibelMeter(k,960,360,{scale:1.18,db:18+Math.sin(k.t*2.4)*.4});
  });
  stock(k);
}

function coldTwoShot(k){
  const z=k.tween(4.2,10.0,1.02,1.1,'linear');
  k.cam({x:640,y:355,zoom:z},()=>{
    A.carriageInterior(k,{speed:760,placard:true});
    seatedPair(k,{
      m:{emotion:'suspicious',gaze:'right',motion:k.t>4.5?'point':'nervous',from:4.5},
      q:{emotion:'excited',gaze:'left',motion:k.t>7.5?'shy':'idle',from:7.5}
    });
  });
  // Corner decibel HUD
  A.decibelMeter(k,1110,210,{scale:.62,db:18.2+k.p(7.5,9.8)*.8});
  stock(k);
}

// ---------- 2. DESIGNED TITLE SEQUENCE (10 - 17s) ----------
function titleSeq(k){
  const u=k.p(10.2,11.4,'expoOut');
  const out=1-k.p(16.2,17.0,'in');
  k.cam({x:mix(600,680,k.p(10,17,'linear')),y:360,zoom:k.tween(10,17,1.08,1.0,'linear')},()=>{
    A.carriageInterior(k,{speed:1040,placard:false});
  });
  k.spot([[640,340,540]],{dark:.76,color:'#04080f'});
  k.blinds({angle:-22,alpha:.46,gap:70,drift:64});
  A.noirTitle(k,640,315,{u:u*out});
  // Ticking decibel needle pulsing beneath the title
  const tickDb=18+((Math.floor((k.t-10)*2)%5)*7.5);
  A.decibelMeter(k,640,530,{scale:.68,db:tickDb});
  stock(k,{blinds:false,cold:.6,noir:.45});
}

// ---------- 3. INCIDENT 1: THE FOIL MINT (17 - 34s) ----------
function mintSetup(k){
  const z=k.tween(17,21.5,1.02,1.16,'inOut');
  k.cam({x:mix(680,620,k.p(17,21.5,'inOut')),y:355,zoom:z},()=>{
    A.carriageInterior(k,{speed:760,placard:true});
    seatedPair(k,{
      m:{emotion:k.t>19.4?'angry':'nervous',gaze:'right',motion:k.t>19.8?'argue':'nervous',from:19.8},
      q:{emotion:'excited',gaze:'left',motion:'present',from:17.2}
    });
    // Gleaming foil mint held up by Kyle
    const lift=ease.back(k.p(17.3,18.2,'linear'));
    A.foilMint(k,745,mix(540,425,lift),{scale:.42,twist:0,crinkle:k.t>18.5?.25:0});
  });
  A.decibelMeter(k,1110,210,{scale:.62,db:mix(19,26,k.p(17.5,21.2))});
  stock(k);
}

function mintSplit(k){
  const u=k.p(21.5,28.5,'linear');
  const crinkle=k.p(22.0,26.8,'inOut');
  const db=k.keys([[21.5,28],[23.0,37],[25.2,44],[26.8,44.4],[28.5,43.8]]);
  k.bg('#070b10');
  k.split([
    {
      pts:[[0,0],[710,0],[590,720],[0,720]],
      draw:()=>{
        k.rect(0,0,740,720,k.lin(0,0,0,720,'#111c29','#1f3044','#0b121b'));
        A.rainWindow(k,40,130,520,260,{speed:840,tunnel:.5});
        // Extreme close-up of Kyle's hands twisting the crinkly foil mint
        const twist=Math.sin(k.t*5.5)*.35+.55*crinkle;
        A.foilMint(k,315,385,{scale:1.42,twist,crinkle:.35+.65*crinkle});
        k.text('FOIL WRAPPER',315,172,{size:28,font:'Anton',weight:400,fill:'#eaf4ff',tracking:3,small:true,quiet:true});
      }
    },
    {
      pts:[[710,0],[1280,0],[1280,720],[590,720]],
      draw:()=>{
        k.rect(560,0,740,720,k.lin(560,0,1280,720,'#161b24','#090d14'));
        A.decibelMeter(k,960,365,{scale:1.58,db,shake:db>41?3.2:.5});
      }
    }
  ],{gap:10,color:'#e63946'});
  stock(k,{blinds:false});
}

function inspectorCorridor(k){
  // Multiplane aisle shot: Inspector Bex approaches from the far end of Carriage 4
  const u=k.p(28.5,34.0,'inOut');
  k.stage3d({x:640,y:355,z:mix(0,220,u),focus:mix(900,1450,u),aperture:24},[
    {z:1700,draw:()=>k.layer({x:640,y:360,scale:1.85},()=>k.layer({x:-640,y:-360},()=>A.carriageInterior(k,{speed:720,placard:true})))},
    {z:1450,draw:()=>{
      const stepBob=Math.abs(Math.sin(k.t*6.4))*7;
      k.actor('i',640,655-stepBob,mix(.96,1.32,u),{emotion:'deadpan',motion:'walk',from:28.5,shadow:false});
      // Brass decibel meter + clipboard in Inspector's hands
      A.decibelMeter(k,558,415-stepBob,{scale:.3,db:44-u*12});
      place(k,'prop.mini-clipboard',726,458-stepBob,{scale:.9});
    }},
    {z:820,draw:()=>{
      A.seatBack(k,150,650,1.18);
      A.seatBack(k,1130,650,1.18);
    }}
  ]);
  k.spot([[640,340,460]],{dark:.45,color:'#04080f'});
  stock(k);
}

// ---------- 4. INCIDENT 2: TICKET CHECK (34 - 52s) ----------
function inspectorArrives(k){
  const tap=Math.abs(Math.sin(k.t*9))*(k.t>34.7&&k.t<35.8?8:0);
  k.cam({x:640,y:350,zoom:k.tween(34,39.5,1.05,1.14,'linear'),rot:-3.5},()=>{
    A.carriageInterior(k,{speed:700,placard:true});
    k.actor('i',410,750,1.55,{emotion:'deadpan',gaze:'right',motion:k.t>35.0?'deadpan':'idle',from:35.0,shadow:false,feet:false});
    place(k,'prop.mini-clipboard',545,455-tap,{scale:1.15});
    A.decibelMeter(k,285,430,{scale:.42,db:24+Math.sin(k.t*4)*.6});
    k.actor('m',870,710,1.32,{emotion:'nervous',gaze:'left',motion:'shy',from:37.2,shadow:false,feet:false});
  });
  stock(k);
}

function mattTicket(k){
  const slide=k.p(39.9,41.6,'expoOut');
  k.cam({x:640,y:355,zoom:k.tween(39.5,45.5,1.04,1.1,'linear')},()=>{
    A.carriageInterior(k,{speed:700,placard:false});
    // Left: Matthew handing ticket smoothly; Right: Inspector Bex checking meter
    k.actor('m',360,725,1.38,{emotion:'confident',gaze:'right',motion:'present',from:39.8,shadow:false,feet:false});
    k.actor('i',870,735,1.42,{emotion:'suspicious',gaze:'left',motion:'deadpan',from:43.4,shadow:false,feet:false});
    A.paperTicket(k,mix(475,695,slide),440,{scale:.85,rot:mix(-12,4,slide)});
  });
  A.decibelMeter(k,180,210,{scale:.68,db:22+Math.sin(k.t*3)*.3});
  stock(k);
}

function velcroReveal(k){
  const pull=ease.back(k.p(46.2,47.6,'linear'));
  const db=k.keys([[45.5,24],[47.2,36],[49.0,39],[52.0,45]]);
  k.cam({x:mix(680,620,k.p(45.5,52,'inOut')),y:355,zoom:k.tween(45.5,52,1.04,1.18,'inOut')},()=>{
    A.carriageInterior(k,{speed:720,placard:true});
    seatedPair(k,{
      m:{emotion:k.t>48.4?'nervous':'suspicious',gaze:'right',motion:k.t>49.0?'surprised':'nervous',from:49.0},
      q:{emotion:'triumphant',gaze:'left',motion:'present',from:46.2}
    });
    // Kyle proudly lifting the chunky industrial Velcro wallet
    A.velcroWallet(k,730,mix(610,418,pull),{scale:.58,open:0,stress:0});
  });
  A.decibelMeter(k,1110,210,{scale:.66,db,shake:db>38?1.4:0});
  stock(k);
}

// ---------- 5. THE DOLLY ZOOM (VERTIGO) (52 - 64s) ----------
function velcroVertigo(k){
  const u=k.p(52.0,58.5,'inOut');
  const db=k.keys([[52.0,45.5],[54.5,47.6],[56.2,48.0],[58.5,48.2]]);
  k.stage3d({...k.vertigo(u,{subject:1000,from:1050,to:440}),y:360},[
    // Oversize background (scale 3.5 at z=1850) so edges never show during dolly zoom!
    {z:1850,draw:()=>k.layer({x:640,y:360,scale:3.5},()=>k.layer({x:-640,y:-360},()=>A.carriageInterior(k,{speed:940,placard:false})))},
    {z:1000,draw:()=>{
      A.velcroWallet(k,640,365,{scale:1.25,open:0,stress:u*.9});
    }}
  ]);
  // Trembling decibel meter locked at 48 dB
  A.decibelMeter(k,1080,225,{scale:.74,db,shake:2.8});
  // Panicked Matthew inset on the left
  k.layer({x:185,y:255},()=>{
    k.rr(-118,-118,236,236,14,'#0b1118',{stroke:'#e63946',width:4});
    k.layer({clip:[-112,-112,224,224,10]},()=>{
      k.rect(-112,-112,224,224,'#14202e');
      k.actor('m',Math.sin(k.t*28)*3,410,1.35,{emotion:'nervous',gaze:'right',shadow:false,feet:false});
    });
  });
  stock(k);
}

function bexStare(k){
  const z=k.tween(58.5,64.0,1.06,1.22,'in');
  const db=mix(48.2,49.1,k.p(58.5,64.0,'linear'));
  k.cam({x:640,y:345,zoom:z,rot:2.2},()=>{
    A.carriageInterior(k,{speed:680,placard:false});
    k.actor('i',520,930,1.95,{emotion:'deadpan',gaze:'right',motion:'deadpan',from:58.5,shadow:false,feet:false});
    // Inspector raises her brass meter right up beside her eyes
    A.decibelMeter(k,895,355,{scale:1.18,db,shake:2.4});
    // Red penalty notice pad in her lower hand
    k.layer({x:320,y:455,rot:-8},()=>{
      k.rr(-80,-56,160,112,6,'#e63946',{stroke:'#0b1016',width:4});
      k.text('PENALTY',0,-10,{size:24,font:'Anton',weight:400,fill:'#fff',small:true,quiet:true});
      k.text('50 dB MAX',0,24,{size:17,font:'Courier 10 Pitch',weight:700,fill:'#fff1cf',small:true,quiet:true});
    });
  });
  stock(k);
}

// ---------- 6. SHOWSTOPPER: BULLET-TIME VELCRO PEEL (64 - 78s) ----------
function bulletTimeVelcro(k){
  const F=65.4,T=75.2;
  const frozen=k.t>=F&&k.t<T;
  const st=k.t<F?k.t:frozen?F:k.t-(T-F);
  const orbitU=clamp((k.t-F)/(T-F));
  const open=st<65.4?mix(.02,.52,clamp((st-64.0)/1.4)):mix(.52,.94,clamp((st-65.4)/2.4));
  const db=frozen?49.9:(k.t<F?mix(49.1,49.9,k.p(64.0,F)):mix(49.9,49.8,k.p(T,77.6)));

  const camX=640+(frozen?Math.sin(orbitU*TAU)*165:0);
  const camY=355-(frozen?Math.sin(orbitU*Math.PI)*28:0);
  const camZ=frozen?Math.sin(orbitU*Math.PI)*240:mix(0,80,k.p(64.0,65.4));
  const roll=frozen?Math.sin(orbitU*TAU)*5.5:0;

  k.stage3d({x:camX,y:camY,z:camZ,roll},[
    {z:1800,draw:()=>k.layer({x:640,y:360,scale:2.35},()=>k.layer({x:-640,y:-360},()=>A.carriageInterior(k,{speed:frozen?40:700,placard:false})))},
    {z:1240,draw:()=>k.atTime(st,()=>{
      k.actor('m',310,695,1.25,{emotion:'nervous',gaze:'right',shadow:false,feet:false});
      k.actor('k',965,695,1.25,{emotion:'nervous',gaze:'left',motion:'hold-low',from:64.0,shadow:false,feet:false});
    })},
    {z:1000,draw:()=>k.atTime(st,()=>{
      A.velcroWallet(k,640,395,{scale:1.22,open,stress:frozen?0:1});
    })},
    {z:840,draw:()=>{
      // Suspended micro-lint motes frozen in the spotlight beam
      if(frozen){
        for(let i=0;i<26;i++){
          const mx=260+rnd(i,1)*760,my=140+rnd(i,2)*420;
          k.circle(mx,my,2+rnd(i,3)*3.5,'#cfe4f7',{alpha:.55});
        }
      }
    }}
  ]);

  // Dramatic noir spotlight + subtle bloom on the hero Velcro peel
  k.spot([[640,360,360],[1100,215,170]],{dark:frozen?.74:.45,color:'#03070e'});
  k.bloom(.28);

  // Corner decibel meter glowing at 49.9 dB
  A.decibelMeter(k,1100,215,{scale:.68,db,shake:frozen?0:2.2});

  // Floating tactical thriller callouts during freeze frame (held >= 7.5s for easy reading)
  if(k.on(65.8,75.0)){
    const a1=k.inOut(65.8,75.0,.35,.35,'expoOut');
    k.layer({x:72,y:132,alpha:a1},()=>{
      k.rr(0,0,468,54,6,'#090e14e0',{stroke:'#e63946',width:3});
      k.rect(0,0,10,54,'#e63946');
      k.text('49.9 dB — CRITICAL THRESHOLD',24,36,{size:26,font:'Anton',weight:400,fill:'#fff',align:'left',tracking:1.2});
    });
  }
  if(k.on(67.4,75.0)){
    const a2=k.inOut(67.4,75.0,.35,.35,'expoOut');
    k.layer({alpha:a2},()=>{
      k.line([[725,392],[785,468],[810,468]],'#e63946',3);
      k.circle(725,392,6,'#ffccd5',{stroke:'#e63946',width:2});
      k.rr(810,438,386,58,6,'#090e14e0',{stroke:'#8be9fd',width:2.5});
      k.text('NYLON HOOKS REMAINING: 412',1003,476,{size:23,font:'Courier 10 Pitch',weight:700,fill:'#8be9fd'});
    });
  }
  stock(k,{blinds:false});
}

// ---------- 7. RESOLUTION, PA BLAST, CREDITS & STINGER (78 - 96s) ----------
function resolution(k){
  const walkOut=k.p(80.6,83.4,'in');
  const db=k.keys([[78.0,49.8],[80.5,49.8],[81.5,24.0],[83.5,18.5]]);
  k.cam({x:640,y:355,zoom:k.tween(78,83.5,1.06,1.0,'linear')},()=>{
    A.carriageInterior(k,{speed:720,placard:true,pa:true});
    seatedPair(k,{
      m:{emotion:k.t>80.8?'warm':'nervous',motion:k.t>81.2?'celebrate':'idle',from:81.2},
      q:{emotion:'triumphant',motion:'nod',from:78.2}
    });
    // Inspector Bex nods approvingly and walks off right
    const ix=mix(630,1480,walkOut);
    k.actor('i',ix,690,1.28,{emotion:'deadpan',gaze:'left',motion:k.t>80.6?'walk':'nod',from:k.t>80.6?80.6:78.4,shadow:false,feet:false});
    if(k.t<80.8)A.paperTicket(k,ix-56,435,{scale:.7,rot:8});
  });
  A.decibelMeter(k,180,210,{scale:.64,db});
  stock(k);
}

function paBlast(k){
  const blast=k.p(83.5,83.8,'expoOut')*(1-k.p(87.1,87.5,'in'));
  k.cam({x:640,y:340,zoom:1.08,shake:blast*18},()=>{
    A.carriageInterior(k,{speed:920,placard:false,alert:1});
    // Giant overhead Train PA Speaker blaring!
    A.paSpeaker(k,640,224,{scale:1.48,blast});
    // Matthew and Kyle rattling in the lower frame
    k.actor('m',360,795,1.18,{emotion:'surprised',motion:'flail',from:83.6,shadow:false,feet:false});
    k.actor('k',920,795,1.18,{emotion:'surprised',motion:'hands-up',from:83.6,shadow:false,feet:false});
  });
  // Decibel meter slammed to 98 dB!
  A.decibelMeter(k,1085,220,{scale:.78,db:mix(24,98,k.p(83.5,83.9,'expoOut')),shake:blast*8});
  // Stark PA announcement banner
  k.layer({x:640,y:445,scale:ease.back(k.p(83.6,84.0,'linear'))},()=>{
    k.rr(-335,-46,670,92,8,'#e63946',{stroke:'#0b1016',width:5});
    k.text('NEXT STOP: CENTRAL',0,18,{size:58,font:'Anton',weight:400,fill:'#fff',tracking:3});
  });
  stock(k,{blinds:false,cold:.3,noir:.25});
}

function creditsRoll(k){
  A.carriageInterior(k,{speed:640,placard:false});
  k.rect(0,0,1280,720,'#060a10',{alpha:.74});
  A.decibelMeter(k,1110,210,{scale:.58,db:18.0});
  k.credits([
    'THE QUIET CAR',
    '',
    'MATTHEW  —  MATTHEW',
    'KYLE  —  KYLE',
    'INSPECTOR BEX  —  BEX',
    '',
    'ACOUSTIC COMPLIANCE  —  CARRIAGE 4',
    'INDUSTRIAL VELCRO  —  GRADE 9 NYLON',
    'PA SYSTEM VOLUME  —  98 dB (EXEMPT)',
    '',
    'A RIZZTV ORIGINAL'
  ],87.6,92.4,{size:28});
  stock(k,{blinds:false});
}

function stinger(k){
  const offer=ease.back(k.p(93.1,93.8,'linear'));
  k.cam({x:640,y:355,zoom:k.tween(92.5,96,1.02,1.08,'linear')},()=>{
    A.carriageInterior(k,{speed:640,placard:true});
    seatedPair(k,{
      m:{emotion:'deadpan',gaze:'right',motion:'deadpan',from:92.5},
      q:{emotion:'warm',gaze:'left',motion:'present',from:93.0}
    });
    // Kyle quietly holding out the silver foil mint to Matthew
    A.foilMint(k,mix(740,610,offer),440,{scale:.46,twist:.15,crinkle:0});
  });
  A.decibelMeter(k,1110,210,{scale:.62,db:mix(18.0,20.2,k.p(93.1,94.6))});
  stock(k);
  k.fade(95.5,96.0,{out:true});
}

const shots=[
  [0,coldWindow],
  [4.2,coldTwoShot],
  [10.0,titleSeq],
  [17.0,mintSetup],
  [21.5,mintSplit],
  [28.5,inspectorCorridor],
  [34.0,inspectorArrives],
  [39.5,mattTicket],
  [45.5,velcroReveal],
  [52.0,velcroVertigo],
  [58.5,bexStare],
  [64.0,bulletTimeVelcro],
  [78.0,resolution],
  [83.5,paBlast],
  [87.5,creditsRoll],
  [92.5,stinger]
];

export default defineFilm({
  id:'quiet-car',
  title:'THE QUIET CAR',
  tagline:'Speak softly. Do not open the mint.',
  seconds:96,
  cast:{
    m:N.cast.m,
    k:N.cast.k,
    i:{...N.cast.b,name:'Inspector Bex'}
  },
  lines,
  draw(k){
    k.captionStyle={fill:'#f2f6fa',accent:'#e63946',bg:'#080d14dc',y:662,size:30};
    let shot=shots[0][1];
    for(const [at,fn] of shots)if(k.t>=at)shot=fn;
    k.bg('#060a10');
    shot(k);
    k.fade(0,.45);
  },
  sound(s){
    // Subtle continuous train rain ambience across the entire 96s film
    s.bed('rain_light',0,96,.18);

    // Cold-War espionage score themes
    const stalk={
      bpm:104,chords:'Cm Cm Ab G',
      drums:{hat:'x.x.x.x.x.x.x.x.',wood:'........x.......'},
      parts:[
        {voice:'bass',mode:'root',octave:2,pattern:'x...x...x..x....',gain:.55},
        {voice:'strings',pattern:'x...............',length:14,gain:.26},
        {voice:'pluck',mode:'arp',octave:3,pattern:'x.x...x.x.x...x.',gain:.22}
      ],
      melody:[{voice:'piano',notes:'C4:4 Eb4:4 G4:6 F#4:2 G4:8 -:8 Ab4:4 G4:4 F4:4 D4:4 Eb4:8 -:8',loop:true,gain:.28}]
    };
    const tension={
      bpm:118,chords:'Cm Fm Cm G',
      drums:{kick:'x.......x.......',hat:'x.x.x.x.x.x.x.x.',shaker:'..x...x...x...x.'},
      parts:[
        {voice:'sub',mode:'root',octave:2,pattern:'x.......x.......',length:8,gain:.55},
        {voice:'strings',pattern:'x...............',length:16,gain:.38},
        {voice:'bass',mode:'fifth',octave:2,pattern:'x.x.x.x.x.x.x.x.',gain:.35}
      ],
      melody:[{voice:'strings',notes:'G4:8 Ab4:8 B4:8 C5:8',loop:true,gain:.3}]
    };

    // Cold open + Title sequence (0 - 17s)
    s.music(stalk,{from:0,to:10,gain:.34,fadeIn:.4});
    s.music({
      bpm:108,chords:'Cm Ab Fm G',
      drums:{kick:'x.......x.......',hat:'x.x.x.x.x.x.x.x.',wood:'....x.......x...'},
      parts:[
        {voice:'bass',mode:'root',octave:2,pattern:'x..x..x.x..x..x.',gain:.55},
        {voice:'strings',pattern:'x...............',length:16,gain:.35},
        {voice:'brass',pattern:'x...............',length:4,gain:.22}
      ],
      melody:[{voice:'bell',notes:'C5:4 G4:4 Ab4:4 G4:4 F4:8 D4:8',loop:true,gain:.3}]
    },{from:10,to:17,gain:.45,fadeOut:.3});

    // Incident 1: Foil mint + Inspector approach (17 - 34s)
    s.music(stalk,{from:17,to:28.5,gain:.38});
    for(const t of [21.7,23.5,25.2,26.8])s.q('paper_rustle',t,{gain:.36,rate:1.35});
    s.music(tension,{from:28.5,to:34,gain:.42});
    for(const t of [29.0,30.0,31.0,32.0,33.0])s.q('footstep_metal',t,{gain:.32,rate:.85});

    // Incident 2: Ticket check (34 - 52s)
    s.music(stalk,{from:34,to:52,gain:.34});
    s.q('clipboard_clack',34.8,{gain:.42});
    s.q('clipboard_clack',35.4,{gain:.38});
    s.q('paper_rustle',40.1,{gain:.16,rate:1.1});
    s.q('fabric_rustle',46.2,{gain:.32});
    s.q('commercial_pop',47.4,{gain:.22,rate:1.8});

    // Dolly zoom + Bex stare (52 - 64s)
    s.q('impact_boom',52.0,{gain:.48,rate:.75});
    s.music(tension,{from:52,to:64,gain:.48});

    // Showstopper: Bullet-Time Velcro Peel (64 - 78s)
    s.q('paper_tear',64.4,{gain:.26,rate:.55});
    s.q('light_switch',65.4,{gain:.35,rate:.7});
    s.music({
      bpm:76,chords:'Cm Ab',
      drums:{wood:'x...x...x...x...'},
      parts:[
        {voice:'pad',pattern:'x...............',length:16,gain:.45},
        {voice:'sub',mode:'root',octave:2,pattern:'x...............',length:16,gain:.5},
        {voice:'strings',pattern:'x...............',length:16,gain:.35}
      ],
      melody:[{voice:'bell',notes:'G5:8 -:8 F#5:8 -:8',loop:true,gain:.26}]
    },{from:65.4,to:75.2,gain:.46});
    s.q('paper_tear',75.3,{gain:.28,rate:.75});
    s.q('commercial_sparkle',76.2,{gain:.28,rate:.9});

    // Resolution (78 - 83.4s) — gentle relief before the PA blast
    s.music({
      bpm:92,chords:'Eb Bb Cm Ab',
      parts:[
        {voice:'pad',pattern:'x...............',length:16,gain:.32},
        {voice:'piano',mode:'arp',pattern:'x...x...x...x...',gain:.25}
      ]
    },{from:78,to:83.2,gain:.34,fadeOut:.3});
    for(const t of [81.0,81.8,82.6])s.q('footstep_metal',t,{gain:.22,pan:.4});

    // PA Speaker Blast at 98 dB! (83.5 - 87.5s)
    s.q('gameshow_buzzer',83.5,{gain:.52,rate:.85});
    s.q('impact_boom',83.5,{gain:.55,rate:.7});
    s.q('impact_metal_clang',84.2,{gain:.35,rate:1.2});
    s.music({
      bpm:120,chords:'G7',
      drums:{crash:'x...............................',boom:'x.......x.......'},
      parts:[{voice:'brass',pattern:'x...............',length:16,gain:.65}]
    },{from:83.5,to:87.4,gain:.58,fadeOut:.25});

    // Credits + Post-credits Stinger (87.5 - 96s)
    s.music(stalk,{from:87.5,to:95.6,gain:.36,fadeOut:.6});
    s.q('paper_rustle',93.1,{gain:.25,rate:1.3});
  }
});
