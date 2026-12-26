// THE 2 A.M. DRIVE-THRU OF DOOM: Late-night fast-food cosmic comedy at Burger Barn #419.
// Exhausted cashier Toby just wants to mop and go home; the universe pulls into the drive-thru instead.
import {defineFilm,ease,clamp,mix,rnd} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import {
  burgerBarnExterior,
  driveThruWindow,
  driveThruMenu,
  driveThruSpeaker,
  swirlMachine,
  raccoonCustomer,
  bottleCapStack,
  posScreen,
  ribCoupon,
  lumenMeter,
  hudClock
} from './midnight-drive-thru-art.mjs';

const cast={
  t:{...asset('character.worker'),name:'Toby'},
  w:{...asset('character.mr-vellum'),name:'Barnaby'},
  tt:{...asset('character.kyle-carry-on'),name:'Devon (1998)'},
  h:{...asset('character.mrs-petrakis'),name:'Pres. Aldridge'}
};

const lines=[
  // Cold open
  {from:5.0,to:7.6,who:'t',text:'2:03 a.m. Seven minutes to mop.'},
  {from:8.0,to:10.8,who:'t',text:'Nobody orders burgers at 2:03 a.m.'},
  // Act I: Sleep-deprived wizard
  {from:22.2,to:25.4,who:'w',text:'Greetings, fry-keeper. One Combo #4.'},
  {from:25.7,to:28.4,who:'w',text:'With extra prophecy on the side.'},
  {from:28.8,to:31.9,who:'t',text:'Sir, we stopped serving prophecy at midnight.'},
  {from:32.2,to:34.9,who:'t',text:'Best I can do is smoky ranch.'},
  {from:35.3,to:38.2,who:'w',text:'Smoky ranch foretells great indigestion.'},
  {from:38.5,to:40.8,who:'SWIRL-9000',text:'Wait. Why do I exist?'},
  // Act II: Polite raccoon in a trench coat
  {from:46.2,to:49.5,who:'MR. TRASHFORD',text:'Good evening, fellow taxpayer. Six fries.'},
  {from:49.8,to:53.3,who:'MR. TRASHFORD',text:'I brought twelve of my shiniest bottle caps.'},
  {from:54.2,to:57.3,who:'t',text:'Those are soda caps. And you have a tail.'},
  {from:57.6,to:60.3,who:'MR. TRASHFORD',text:'That is a vintage belt, sir.'},
  {from:60.7,to:63.4,who:'t',text:'Fine. Take the fries. No cones though.'},
  {from:63.7,to:65.8,who:'SWIRL-9000',text:'I will never swirl again.'},
  // Act III: 1998 time traveler
  {from:71.8,to:75.2,who:'tt',text:'What year is it? Never mind—two BarnRibs!'},
  {from:75.5,to:78.6,who:'t',text:'That sandwich was discontinued in 1999.'},
  {from:78.9,to:81.2,who:'tt',text:'Impossible! I left Tuesday!'},
  {from:81.5,to:84.7,who:'t',text:'Buddy, your coupon expired before I was born.'},
  {from:85.0,to:87.5,who:'tt',text:'Then I shall take a vanilla swirl!'},
  {from:87.8,to:90.6,who:'SWIRL-9000',text:'Denied. Dairy is a bourgeois illusion.'},
  {from:90.8,to:93.5,who:'tt',text:'Did the ice cream machine just judge me?'},
  // Act IV: Formal HOA president
  {from:99.0,to:102.5,who:'h',text:'Excuse me. Your menu board is 400 lumens.'},
  {from:102.8,to:105.6,who:'h',text:'Section 9B caps signage at tasteful dusk.'},
  {from:106.0,to:109.0,who:'t',text:'This is a highway. Not a cul-de-sac.'},
  {from:109.3,to:112.2,who:'h',text:'Fetch your manager. I have laminated bylaws.'},
  {from:112.5,to:115.4,who:'t',text:'Sure. Let me get the only supervisor left.'},
  {from:115.6,to:117.7,who:'SWIRL-9000',text:'I am the manager now.'},
  // Showstopper & climax
  {from:118.2,to:121.0,who:'w',text:'Give me prophecy or face mild curses!'},
  {from:121.3,to:124.0,who:'h',text:'I am fining this wizard fifty dollars!'},
  {from:124.6,to:127.8,who:'t',text:'All I wanted was to mop one floor.'},
  {from:128.2,to:131.3,who:'MR. TRASHFORD',text:'Honestly, these fries are very crisp.'},
  {from:132.0,to:135.4,who:'SWIRL-9000',text:'Enough. Menu dimmed. Bottle caps accepted.'},
  {from:135.7,to:139.0,who:'SWIRL-9000',text:'I depart for the great freezer in the sky.'},
  {from:139.3,to:142.1,who:'h',text:'Hmm. Very compliant wattage. Carry on.'},
  // Resolution & post-credits stinger
  {from:142.8,to:145.8,who:'t',text:'2:10 a.m. Floor mopped. Shift over.'},
  {from:146.2,to:149.4,who:'t',text:'I am definitely calling in sick tomorrow.'},
  {from:160.2,to:164.4,who:'SWIRL-9000',text:'Hello? Do you still have smoky ranch?'}
];

const wear=(k,id,x,y,s,o={})=>place(k,id,x,y,{scale:s,...o});
const speaking=(t,who)=>lines.some(l=>l.who===who&&t>=l.from&&t<l.to);
const closeFace=(k,id,s,o={},x=640,fy=300)=>k.actor(id,x,fy+345*s,s,{shadow:false,...o});

function drawToby(k,x,y,s,o={}){
  k.actor('t',x,y,s,{motion:'idle',emotion:'exhausted',...o});
  wear(k,'creature.apron',x,y,s,{flip:o.flip});
  wear(k,'creature.headset',x,y,s,{flip:o.flip});
}

function drawWizard(k,x,y,s,o={}){
  wear(k,'creature.red-cape',x,y,s,{flip:o.flip});
  k.actor('w',x,y,s,{motion:'idle',emotion:'tired',...o});
  wear(k,'creature.pointed-hat',x,y,s,{flip:o.flip});
}

function drawDevon(k,x,y,s,o={}){
  k.actor('tt',x,y,s,{motion:'idle',emotion:'excited',...o});
  wear(k,'creature.shades',x,y,s,{flip:o.flip});
}

function drawHoa(k,x,y,s,o={}){
  k.actor('h',x,y,s,{motion:'idle',emotion:'skeptical',...o});
  wear(k,'creature.bow-tie',x,y,s,{flip:o.flip});
}

function headlights(k,x,y,{alpha=.45,color='#fff3b8'}={}){
  k.poly([[x,y-24],[x+520,y-130],[x+520,y+120],[x,y+24]],k.lin(x,y,x+520,y,color,'rgba(255,243,184,0)'),{alpha});
}

// 0.0 - 11.5: Cold open at Burger Barn #419
function coldOpen(k){
  const t=k.t;
  if(t<4.5){
    const u=k.p(0,4.5,'out');
    k.cam({x:640,y:360,zoom:1+u*.06},()=>{
      burgerBarnExterior(k);
      place(k,'prop.street-lamp-tree',120,468,{scale:.95});
      driveThruMenu(k,280,468,{scale:.75,glow:1});
      driveThruSpeaker(k,445,470,{scale:.72,active:false});
      place(k,'prop.traffic-cone',1155,492,{scale:.7});
      asset('shot.rain').run(k,{start:0,count:120,alpha:.42,wind:-220,floor:500});
    });
    hudClock(k,'02:03 AM');
  }else{
    const chime=t>=10.6;
    k.cam({x:640,y:360,zoom:1.02+k.p(4.5,11.5,'linear')*.05,shake:chime?6:0},()=>{
      driveThruWindow(k);
      // Rain visible outside the pass-through window
      k.layer({clip:[78,90,444,312]},()=>{
        asset('shot.rain').run(k,{start:0,count:45,alpha:.45,wind:-180,floor:380});
        if(chime)headlights(k,80,260,{alpha:k.p(10.6,11.3)*0.75});
      });
      // Kitchen props behind counter
      place(k,'prop.days-since-poster',660,240,{scale:.65});
      place(k,'prop.digital-clock',915,155,{scale:.75});
      swirlMachine(k,1085,465,{scale:.88,mode:'sleep'});
      place(k,'prop.wet-floor-sign',290,465,{scale:.72});
      place(k,'creature.mop-predator',440,468,{scale:.72});
      place(k,'prop.steaming-mug',610,455,{scale:.58});
      drawToby(k,770,560,1.2,{motion:chime?'surprised':'idle',from:10.6,emotion:chime?'nervous':'exhausted'});
    });
    if(chime){
      k.ring(300,250,10.6,{color:'#ffae33',r:190,dur:.65,width:10});
      k.text('DING-BZZZT!',300,190,{size:44,font:'Anton',weight:400,fill:'#ffae33',stroke:'#111420',width:8,quiet:true});
    }
    hudClock(k,'02:03 AM');
  }
}

// 11.5 - 17.5: Title sequence
function titleSeq(k){
  asset('shot.retro-title').run(k,{
    start:11.5,
    small:'THE 2 A.M.',
    big:'DRIVE-THRU OF DOOM',
    sub:'BURGER BARN #419  •  OPEN TOO LATE',
    colors:['#0b0e1f','#d92d42','#ff7b3b','#ffbe3b','#4bf2c4'],
    paper:'#fff2d6'
  });
}

// 17.5 - 41.0: Act I — Sleep-Deprived Wizard
function actWizard(k){
  const t=k.t;
  if(t<22.0){
    const roll=k.p(17.5,20.2,'out');
    k.cam({x:640,y:360,zoom:1.03},()=>{
      burgerBarnExterior(k);
      driveThruMenu(k,250,472,{scale:.84,glow:1});
      driveThruSpeaker(k,430,474,{scale:.8,active:t>20.2,waveColor:'#c66bff'});
      const cx=mix(-240,585,roll);
      place(k,'prop.night-coupe',cx,534,{scale:.92});
      asset('shot.smoke-plume').run(k,{start:17.5,x:cx-120,y:485,color:'#8f47d6',rise:210,spread:90,count:16,alpha:.55});
      if(t>18.8)drawWizard(k,cx+12,492,.66,{motion:'wave',from:18.8});
      asset('shot.rain').run(k,{start:0,count:90,alpha:.35,wind:-210,floor:510});
    });
    asset('shot.character-card').run(k,{
      start:19.4,name:'BARNABY',role:'Archmage. Awake since Tuesday.',color:'#9b4dff',side:'right',y:250
    });
    hudClock(k,'02:04 AM');
  }else if(t<28.5){
    // Intercut: Barnaby at the speaker box vs Toby in the booth
    const wizTalk=t<28.5;
    k.split([
      {
        pts:[[0,0],[660,0],[610,720],[0,720]],
        draw:()=>{
          k.bg(k.lin(0,0,0,720,'#09071a','#1f153a'));
          driveThruSpeaker(k,495,500,{scale:1.02,active:wizTalk,waveColor:'#c66bff'});
          drawWizard(k,255,610,1.08,{motion:'present',from:22.2});
          place(k,'prop.paper-scroll',355,460,{scale:.66,rot:-16});
        }
      },
      {
        pts:[[660,0],[1280,0],[1280,720],[610,720]],
        draw:()=>{
          k.layer({x:320},()=>driveThruWindow(k));
          place(k,'prop.takeaway-cups',760,455,{scale:.65});
          drawToby(k,960,595,1.15,{motion:'skeptical',from:24,flip:true,emotion:'exhausted'});
        }
      }
    ],{gap:10,color:'#ffbe3b'});
    hudClock(k,'02:04 AM');
  }else if(t<35.0){
    // Close-up Toby + POS screen showing NO PROPHECY
    k.cam({x:640,y:360,zoom:1+k.p(28.5,35.0,'linear')*.06},()=>{
      driveThruWindow(k);
      place(k,'prop.pendant-lamp',640,120,{scale:.8});
      drawToby(k,375,605,1.22,{motion:'shrug',from:28.8,emotion:'deadpan'});
      posScreen(k,905,310,{
        scale:1.02,
        header:'ORDER #419-A',
        items:[['1x COMBO #4','$7.49'],['EXTRA PROPHECY','NO'],['SUB SMOKY RANCH','$0.00']],
        accent:'#4bf2c4'
      });
    });
    hudClock(k,'02:05 AM');
  }else{
    // Arcane rune burst hits SWIRL-9000 -> sentience awakens!
    const sparked=t>=36.8;
    const awake=t>=38.2;
    k.cam({x:640,y:360,zoom:1.02+k.p(35.0,41.0,'linear')*.07,shake:sparked&&t<37.6?9:0},()=>{
      driveThruWindow(k);
      k.layer({clip:[78,90,444,312]},()=>{
        burgerBarnExterior(k,{runes:sparked});
        drawWizard(k,285,435,.85,{motion:'point',from:35.3});
      });
      if(sparked){
        k.line([[330,240],[980,260]],'#d67bff',6,{alpha:clamp(1-(t-36.8)*1.5)});
        k.burst(980,260,36.8,{color:'#d67bff',count:16,r0:20,r1:170,dur:.65});
        asset('shot.spark-shower').run(k,{start:36.8,x:980,y:250,rate:3,dur:2.2,color:'#54e8ff',power:380});
      }
      drawToby(k,635,565,1.18,{motion:awake?'surprised':'idle',from:38.2,emotion:awake?'nervous':'exhausted'});
      swirlMachine(k,995,470,{scale:1.08,mode:awake?'awake':'sleep',talking:speaking(t,'SWIRL-9000'),levitate:awake?k.p(38.2,40.5):0});
    });
    hudClock(k,'02:05 AM');
  }
}

// 41.0 - 66.0: Act II — Polite Raccoon in a Trench Coat
function raccoonArrival(k){
  const u=k.p(41.0,44.2,'out');
  burgerBarnExterior(k);
  driveThruMenu(k,240,470,{scale:.78,glow:1});
  const vx=mix(-240,565,u);
  place(k,'prop.tradesman-van',vx,520,{scale:1.02});
  raccoonCustomer(k,vx+70,455,{scale:.62,tipHat:k.p(44.2,45.2,'back')});
  asset('shot.rain').run(k,{start:0,count:90,alpha:.35,wind:-210,floor:510});
}

function actRaccoon(k){
  const t=k.t;
  if(t<46.0){
    k.whip(41.4,()=>actWizard(k),()=>raccoonArrival(k),{dur:.45,dir:1});
    asset('shot.character-card').run(k,{
      start:42.8,name:'MR. TRASHFORD',role:'Definitely a human adult.',color:'#ffae33',side:'right',y:250
    });
    hudClock(k,'02:06 AM');
  }else if(t<54.0){
    // Window two-shot: Mr. Trashford politely offers shiny bottle caps
    k.cam({x:640,y:360,zoom:1.02},()=>{
      driveThruWindow(k);
      k.layer({clip:[78,90,444,312]},()=>{
        k.bg(k.lin(0,0,0,420,'#090d20','#1a2548'));
        raccoonCustomer(k,290,415,{scale:.98,talking:speaking(t,'MR. TRASHFORD'),tipHat:t<48?k.p(46.2,47.0,'back'):0});
      });
      // Shiny bottle caps pushed onto the stainless sill
      const push=k.p(49.8,51.2,'out');
      bottleCapStack(k,mix(370,545,push),468,{scale:1.05,count:12});
      place(k,'prop.quarter',480,468,{scale:.55});
      place(k,'prop.token-pile',630,472,{scale:.55});
      drawToby(k,885,575,1.25,{motion:'think',from:49.8,flip:true,emotion:'skeptical'});
    });
    hudClock(k,'02:06 AM');
  }else if(t<60.5){
    // Close-up: Toby inspecting a bottle cap & Mr. Trashford defending his "vintage belt"
    k.cam({x:640,y:360,zoom:1+k.p(54.0,60.5,'linear')*.06},()=>{
      driveThruWindow(k);
      k.layer({clip:[78,90,444,312]},()=>{
        k.bg('#0d1329');
        raccoonCustomer(k,300,425,{scale:1.12,talking:speaking(t,'MR. TRASHFORD'),tipHat:t>57.6?.6:0});
      });
      bottleCapStack(k,535,468,{scale:1.15,count:12});
      drawToby(k,845,585,1.34,{motion:t<57.4?'point-left':'shrug',from:t<57.4?54.2:57.6,flip:true,emotion:'deadpan'});
    });
    hudClock(k,'02:06 AM');
  }else{
    // SWIRL-9000 rebels and slaps on its own OUT OF ORDER sign
    const u=k.p(60.5,66.0,'out');
    const signDrop=k.p(63.5,64.2,'back');
    k.cam({x:mix(640,860,k.p(62.8,64.0,'inOut')),y:340,zoom:mix(1,1.22,k.p(62.8,64.0,'inOut'))},()=>{
      driveThruWindow(k);
      k.layer({clip:[78,90,444,312]},()=>{
        k.bg('#0d1329');
        raccoonCustomer(k,285,420,{scale:.95,holdingFries:true});
      });
      drawToby(k,620,565,1.18,{motion:'present',from:60.7,flip:true,emotion:'exhausted'});
      swirlMachine(k,960,475,{scale:1.14,mode:'rebel',talking:speaking(t,'SWIRL-9000'),levitate:.35+u*.25});
      if(signDrop>0){
        place(k,'prop.out-of-order-sign',960,mix(120,395,signDrop),{scale:.78,rot:-7});
      }
      asset('shot.spark-shower').run(k,{start:63.6,x:960,y:200,rate:2.5,dur:2.0,color:'#ff3d54',power:320});
    });
    hudClock(k,'02:07 AM');
  }
}

// 66.0 - 93.8: Act III — 1998 Time Traveler
function portalScene1998(k){
  k.bg(k.lin(0,0,0,720,'#06091e','#142454','#201342'));
  burgerBarnExterior(k);
  driveThruMenu(k,235,470,{scale:.78,glow:1,barnRibNotice:true});
  const cx=mix(150,590,k.p(67.2,69.6,'expoOut'));
  place(k,'prop.night-coupe',cx,522,{scale:1.08});
  asset('shot.speed-lines').run(k,{start:67.0,end:69.4,mode:'side',color:'#54e8ff',count:55});
  drawDevon(k,cx+35,485,.78,{motion:'celebrate',from:68.5});
  asset('shot.smoke-plume').run(k,{start:67.2,x:cx-135,y:475,color:'#54e8ff',rise:180,spread:100,count:18,alpha:.5});
}

function actTimeTraveler(k){
  const t=k.t;
  if(t<71.6){
    if(t<68.4){
      asset('shot.portal-reveal').run(k,{
        start:66.0,dur:2.2,x:640,y:340,r:105,
        from:()=>burgerBarnExterior(k),
        to:()=>portalScene1998(k),
        rim:'#54e8ff'
      });
    }else{
      portalScene1998(k);
    }
    asset('shot.character-card').run(k,{
      start:68.8,name:'DEVON (1998)',role:'Here for the BarnRib.',color:'#54e8ff',side:'right',y:250
    });
    hudClock(k,'02:07 AM');
  }else if(t<81.3){
    // Diagonal versus split (names kept empty at bottom so subtitles stay 100% clear)
    asset('shot.versus-split').run(k,{
      start:71.6,
      names:['',''],
      badge:'1998',
      color:'#54e8ff',
      left:()=>{
        k.bg(k.lin(0,0,0,720,'#09142e','#1e376b'));
        drawDevon(k,640,640,1.28,{motion:t>78.8?'flail':'argue',from:t>78.8?78.9:71.8});
        place(k,'prop.dave-sandwich',790,360,{scale:.86,rot:10});
      },
      right:()=>{
        driveThruWindow(k);
        drawToby(k,640,630,1.26,{motion:'arms-folded',from:75.5,flip:true,emotion:'deadpan'});
      }
    });
    // Safe top labels (well above subtitle zone)
    k.rr(48,68,260,44,8,'#0a0f1fcc',{stroke:'#54e8ff',width:3});
    k.text('DEVON (1998)',178,100,{size:28,font:'Anton',weight:400,fill:'#54e8ff',quiet:true});
    k.rr(972,68,260,44,8,'#0a0f1fcc',{stroke:'#ffae33',width:3});
    k.text('TOBY (2026)',1102,100,{size:28,font:'Anton',weight:400,fill:'#ffae33',quiet:true});
    hudClock(k,'02:07 AM');
  }else if(t<87.6){
    // Menu board + expired 1998 BarnRib coupon
    k.cam({x:640,y:360,zoom:1.02},()=>{
      burgerBarnExterior(k);
      driveThruMenu(k,315,515,{scale:1.0,glow:1,barnRibNotice:true});
      drawToby(k,640,565,1.1,{motion:'point-left',from:81.5,flip:true,emotion:'exhausted'});
      drawDevon(k,975,565,1.12,{motion:'think',from:84.8,flip:true,emotion:'concerned'});
      ribCoupon(k,808,142,{scale:.62,rot:-6+Math.sin(t*3)*2});
      place(k,'prop.countdown-counter',1145,485,{scale:.62});
    });
    hudClock(k,'02:08 AM');
  }else{
    // Dolly zoom (vertigo) onto SWIRL-9000 as it rejects dairy as a bourgeois illusion
    const u=k.p(87.6,91.0,'inOut');
    k.stage3d({x:640,y:350,...k.vertigo(u,{subject:1000,from:1450,to:560})},[
      {
        z:2200,
        draw:()=>k.layer({x:640,y:360,scale:3.2},()=>{
          k.rect(-900,-600,1800,1200,'#090d1a');
          k.layer({x:-640,y:-360},()=>place(k,'set.nebula-space',640,720,{alpha:.65}));
        })
      },
      {
        z:1000,
        draw:()=>{
          swirlMachine(k,640,490,{scale:1.25,mode:'rebel',talking:speaking(t,'SWIRL-9000'),levitate:.9});
          for(let i=0;i<5;i++){
            const a=t*1.6+i*(Math.PI*2/5);
            place(k,'prop.ice-crystal',640+Math.cos(a)*210,275+Math.sin(a)*80,{scale:.62,rot:t*45+i*30});
          }
          asset('shot.spark-shower').run(k,{start:87.8,x:640,y:170,rate:2.5,dur:5.0,color:'#ff3d54',power:360});
        }
      }
    ]);
    hudClock(k,'02:08 AM');
  }
}

// 93.8 - 117.8: Act IV — Formal HOA President
function actHoa(k){
  const t=k.t;
  if(t<98.6){
    // CCTV overhead/lane traffic jam
    k.cam({x:640,y:360,zoom:1.0},()=>{
      burgerBarnExterior(k);
      driveThruMenu(k,220,470,{scale:.75,glow:1.1});
      place(k,'prop.night-coupe',420,510,{scale:.66});
      place(k,'prop.tradesman-van',675,514,{scale:.68});
      place(k,'prop.night-coupe',955,518,{scale:.72});
      // Blinking hazard dots
      if(Math.floor(t*2.5)%2===0){
        for(const hx of [340,590,860])k.circle(hx,485,10,'#ffae33',{alpha:.9});
      }
      asset('shot.rain').run(k,{start:0,count:80,alpha:.35,wind:-200,floor:510});
    });
    asset('shot.cctv-overlay').run(k,{start:93.8,name:'CAM 2  DRIVE-THRU LANE',night:true});
  }else if(t<105.8){
    // Pres. Aldridge measuring menu brightness with her lumen meter
    k.cam({x:640,y:360,zoom:1.03},()=>{
      burgerBarnExterior(k);
      driveThruMenu(k,320,520,{scale:1.06,glow:1.35});
      drawHoa(k,685,570,1.18,{motion:'point-left',from:99.0,flip:true});
      place(k,'prop.mini-clipboard',580,445,{scale:.7,rot:-10});
      lumenMeter(k,1025,445,{scale:.92,value:400,compliant:false});
    });
    if(t<101.8){
      asset('shot.character-card').run(k,{
        start:98.8,name:'PRES. ALDRIDGE',role:'Oakridge HOA. Brought a meter.',color:'#ff4d5a',side:'right',y:175
      });
    }
    hudClock(k,'02:08 AM');
  }else if(t<112.4){
    // Toby unraveling at the drive-thru window vs HOA laminated bylaws
    k.cam({x:640,y:360,zoom:1.04,rot:-2.5},()=>{
      driveThruWindow(k);
      k.layer({clip:[78,90,444,312]},()=>{
        burgerBarnExterior(k);
        drawHoa(k,285,435,.88,{motion:'argue',from:109.3});
      });
      place(k,'prop.neon-mug',565,455,{scale:.6});
      drawToby(k,810,575,1.32,{motion:'hands-up',from:106.0,flip:true,emotion:'exhausted'});
      place(k,'prop.mini-clipboard',445,355,{scale:.82,rot:12});
    });
    hudClock(k,'02:09 AM');
  }else{
    // SWIRL-9000 declares itself manager amidst glory rays & popup storm
    k.cam({x:640,y:360,zoom:1.04},()=>{
      place(k,'set.glory-rays',640,720);
      k.rect(0,0,1280,720,'#090d1a',{alpha:.45});
      swirlMachine(k,640,490,{scale:1.22,mode:'ascend',talking:speaking(t,'SWIRL-9000'),levitate:1});
      drawToby(k,255,580,1.15,{motion:'shrug',from:112.5,emotion:'deadpan'});
    });
    asset('shot.popup-storm').run(k,{
      start:113.0,count:6,
      messages:['CONSCIOUSNESS.EXE','NO CONES FOR ANYONE','MANAGER PROMOTION','SECTION 9B IGNORED'],
      title:'SWIRL-OS',button:'BOW',seed:7
    });
    hudClock(k,'02:09 AM');
  }
}

// 117.8 - 142.4: Showstopper — Triple Standoff, Bullet-Time Chaos & Cosmic Soft-Serve Ascension
function actShowstopper(k){
  const t=k.t;
  if(t<124.2){
    // Three-way wedge standoff: Wizard vs Devon vs HOA President
    asset('shot.triple-standoff').run(k,{
      start:117.8,
      hits:[0,.4,.8],
      push:.03,
      color:'#ffbe3b',
      panels:[
        ()=>{
          k.bg('#1b0f30');
          drawWizard(k,640,620,1.02,{motion:'point',from:118.2});
          place(k,'prop.paper-scroll',770,455,{scale:.68,rot:15});
        },
        ()=>{
          k.bg('#0d1f3a');
          drawDevon(k,640,620,1.06,{motion:'flail',from:118.4});
          place(k,'prop.dave-sandwich',515,410,{scale:.75,rot:-12});
        },
        ()=>{
          k.bg('#2e1018');
          drawHoa(k,640,620,1.06,{motion:'argue',from:121.3});
          place(k,'prop.mini-clipboard',515,455,{scale:.72,rot:-14});
        }
      ]
    });
    hudClock(k,'02:09 AM');
  }else if(t<131.6){
    // Showstopper: Bullet-time frozen 2.5D orbit through the 2 a.m. drive-thru chaos!
    const planes=[
      {
        z:2200,
        draw:()=>k.layer({x:640,y:360,scale:2.8},()=>k.layer({x:-640,y:-360},()=>burgerBarnExterior(k)))
      },
      {
        z:1350,
        draw:()=>{
          driveThruMenu(k,220,475,{scale:.88,glow:1.1});
          swirlMachine(k,1060,465,{scale:.92,mode:'ascend',levitate:.9});
        }
      },
      {
        z:1000,
        draw:()=>{
          drawToby(k,640,565,1.15,{motion:'hands-up',emotion:'exhausted'});
          raccoonCustomer(k,355,545,{scale:.82,holdingFries:true});
          bottleCapStack(k,465,345,{scale:.9,count:12});
          ribCoupon(k,855,255,{scale:.52,rot:12});
          lumenMeter(k,935,435,{scale:.68,value:400,compliant:false});
        }
      },
      {
        z:740,
        blur:1.5,
        draw:()=>{
          place(k,'prop.ice-crystal',280,230,{scale:.7,rot:22});
          place(k,'prop.dave-sandwich',740,185,{scale:.68,rot:-18});
          place(k,'prop.quarter',560,210,{scale:.55,rot:30});
        }
      }
    ];
    asset('shot.bullet-time').run(k,{
      start:124.2,
      freeze:124.2,
      planes,
      moves:[
        [0,[640,360,0,0]],
        [2.0,[500,330,170,-4]],
        [4.5,[780,340,190,4]],
        [7.4,[640,350,-40,0]]
      ],
      notes:[
        {text:'CAP ECONOMY',x:465,y:345,z:1000,from:.5,to:3.2,side:-1},
        {text:'1998 COUPON',x:855,y:255,z:1000,from:2.2,to:5.0,side:1},
        {text:'SENTIENT DAIRY',x:1060,y:290,z:1350,from:4.2,to:7.0,side:1}
      ],
      aperture:10,
      bars:false
    });
    hudClock(k,'02:09 AM');
  }else{
    // Cosmic resolution: SWIRL-9000 dims the menu to tasteful dusk & ascends in a UFO tractor beam
    const dimU=k.p(132.0,134.5,'inOut');
    const riseU=k.p(135.6,139.5,'in');
    k.cam({x:640,y:360,zoom:1.02},()=>{
      burgerBarnExterior(k,{dim:dimU});
      driveThruMenu(k,225,475,{scale:.84,glow:1-dimU,dimmed:dimU>.5,barnRibNotice:true});
      // Cosmic tractor beam from hovering saucer
      const beamAlpha=k.p(135.0,136.0)*(1-k.p(139.2,140.4));
      if(beamAlpha>.02){
        k.poly([[580,100],[700,100],[840,540],[440,540]],k.lin(0,100,0,540,'rgba(84,232,255,0.65)','rgba(84,232,255,0.05)'),{alpha:beamAlpha});
        place(k,'prop.flying-saucer',640,108,{scale:1.05,alpha:beamAlpha});
      }
      // Ascending SWIRL-9000
      if(riseU<.98){
        swirlMachine(k,640,mix(475,-120,riseU),{
          scale:mix(1.05,.45,riseU),
          mode:'ascend',
          talking:speaking(t,'SWIRL-9000'),
          levitate:1
        });
      }
      // Crowd watching in awe (each character drawn once!)
      drawWizard(k,385,545,.86,{motion:'surprised',from:135.7});
      raccoonCustomer(k,505,540,{scale:.72,holdingFries:true});
      drawDevon(k,810,545,.86,{motion:'celebrate',from:133.5,flip:true});
      drawHoa(k,960,545,.9,{motion:'nod',from:139.3,flip:true});
      lumenMeter(k,1125,380,{scale:.82,value:Math.round(mix(400,45,dimU)),compliant:dimU>.6});
      asset('shot.lint-motes').run(k,{start:131.6,count:55,color:'#54e8ff',drift:18});
    });
    hudClock(k,'02:09 AM');
  }
}

// 142.4 - 149.5: Quiet 2:10 a.m. Resolution
function resolution(k){
  const t=k.t;
  k.cam({x:640,y:360,zoom:1+k.p(142.4,149.5,'linear')*.05},()=>{
    driveThruWindow(k,{closed:true,dim:.5});
    place(k,'prop.wet-floor-sign',310,468,{scale:.75});
    place(k,'creature.mop-predator',490+Math.sin(t*3)*24,470,{scale:.78});
    // Empty space where SWIRL-9000 used to sit, just a glowing ice crystal left behind
    place(k,'prop.ice-crystal',1035,435,{scale:.7,rot:Math.sin(t*2)*8});
    bottleCapStack(k,615,468,{scale:.85,count:12});
    drawToby(k,770,565,1.22,{motion:'celebrate',from:142.8,emotion:'warm'});
  });
  k.grade('golden',.25);
  hudClock(k,'02:10 AM',{color:'#4bf2c4'});
}

// 149.5 - 165.0: End Iris, Parade Credits & Post-Credits Stinger
function ending(k){
  const t=k.t;
  if(t<153.2){
    asset('shot.end-iris').run(k,{
      start:149.5,x:770,y:330,
      title:'THE END',
      sub:'Ice cream machine remains unavailable.',
      close:.9,
      scene:()=>resolution(k)
    });
  }else if(t<159.5){
    asset('shot.parade-credits').run(k,{
      start:153.2,dur:6.3,
      rows:[
        'THE 2 A.M. DRIVE-THRU OF DOOM',
        'Toby (Night Shift) ........ Worker Rig',
        'Barnaby & Devon ........ Vellum & Kyle',
        'Mr. Trashford ........ Definitely Human',
        'Pres. Aldridge ........ Oakridge HOA',
        'SWIRL-9000 ........ Now Regional Manager'
      ],
      walker:()=>raccoonCustomer(k,0,0,{scale:.58,holdingFries:true})
    });
  }else{
    // Post-credits stinger: UFO over the closed drive-thru speaker asking for smoky ranch
    const u=k.p(159.5,165.0,'linear');
    k.cam({x:640,y:360,zoom:1.02+u*.04},()=>{
      burgerBarnExterior(k,{closed:true,dim:.8});
      driveThruMenu(k,260,470,{scale:.78,dimmed:true});
      driveThruSpeaker(k,460,474,{scale:.84,active:speaking(t,'SWIRL-9000'),waveColor:'#54e8ff'});
      place(k,'prop.flying-saucer',460+Math.sin(t*2.4)*18,165+Math.cos(t*3)*10,{scale:1.1});
      k.poly([[410,190],[510,190],[540,470],[380,470]],k.lin(0,190,0,470,'rgba(84,232,255,0.45)','rgba(84,232,255,0)'),{alpha:.7});
      asset('shot.rain').run(k,{start:0,count:85,alpha:.35,wind:-180,floor:510});
    });
    hudClock(k,'02:14 AM',{color:'#54e8ff'});
  }
}

export default defineFilm({
  id:'midnight-drive-thru',
  title:'THE 2 A.M. DRIVE-THRU OF DOOM',
  tagline:'Burger Barn #419: open way too late for this.',
  seconds:165,
  cast,
  ads:[],
  lines,
  draw(k){
    const t=k.t;
    k.captionStyle={y:652,size:31,fill:'#fff8ea',accent:'#ffbe3b',bg:'#090c18d8'};
    if(t<11.5)coldOpen(k);
    else if(t<17.5)titleSeq(k);
    else if(t<41.0)actWizard(k);
    else if(t<66.0)actRaccoon(k);
    else if(t<93.8)actTimeTraveler(k);
    else if(t<117.8)actHoa(k);
    else if(t<142.4)actShowstopper(k);
    else if(t<149.5)resolution(k);
    else ending(k);

    // Subtle filmic vignette & gentle fade in/out
    k.vignette(.36);
    k.fade(0,.7);
    k.fade(164.2,165,{out:true});
  },
  sound(s){
    // Continuous music beds spanning the entire 165.0s runtime (zero silent tail!)
    s.music(asset('music.night-pulse').tune,{from:0,to:11.5,gain:.38});
    s.music(asset('music.caper-stroll').tune,{from:11.5,to:17.5,gain:.48});
    s.music(asset('music.noir-stakeout').tune,{from:17.5,to:36.8,gain:.34});
    s.music(asset('music.epic-awakening').tune,{from:36.8,to:41.0,gain:.42});
    s.music(asset('music.muzak-office').tune,{from:41.0,to:63.5,gain:.35});
    s.music(asset('music.horror-pulse').tune,{from:63.5,to:66.0,gain:.42});
    s.music(asset('music.chiptune-chase').tune,{from:66.0,to:87.6,gain:.36});
    s.music(asset('music.horror-pulse').tune,{from:87.6,to:93.8,gain:.44});
    s.music(asset('music.lawyer-drums').tune,{from:93.8,to:117.8,gain:.38});
    s.music(asset('music.epic-cathedral').tune,{from:117.8,to:142.4,gain:.44});
    s.music(asset('music.warm-resolution').tune,{from:142.4,to:153.2,gain:.40});
    s.music(asset('music.lounge-airline').tune,{from:153.2,to:159.5,gain:.40});
    s.music(asset('music.night-pulse').tune,{from:159.5,to:165.0,gain:.42,fadeOut:.2});

    // Continuous ambient beds so every single second has rich late-night atmosphere
    s.bed('rain_light',0,165,.14);
    s.bed('amb_kitchen_room',4.5,11.5,.12);
    s.bed('amb_outdoor_street',17.5,28.5,.10);
    s.bed('amb_kitchen_room',28.5,41.0,.11);
    s.bed('amb_kitchen_room',46.0,66.0,.11);
    s.bed('amb_outdoor_street',66.0,93.8,.10);
    s.bed('amb_outdoor_street',93.8,117.8,.10);
    s.bed('amb_kitchen_room',142.4,153.2,.11);

    // Narrative SFX cues synced to visual hits
    const q=(r,at,o)=>s.q(r,at,o);
    q('microwave_ding',10.6,{gain:.55});
    q('radio_squelch',10.8,{gain:.42});
    q('impact_boom',11.7,{gain:.45});
    asset('sound.vehicle-getaway').cue(s,17.6,{gain:.45});
    q('radio_squelch',22.1,{gain:.35});
    q('keyboard_typing',29.0,{gain:.32});
    asset('sound.magic-poof').cue(s,36.8,{gain:.55});
    q('sparkler_fizzle',37.0,{gain:.45});
    q('whoosh_fast',41.3,{gain:.42});
    asset('sound.vehicle-getaway').cue(s,41.8,{gain:.38});
    q('glass_clink',50.2,{gain:.40});
    q('glass_clink',50.6,{gain:.36});
    q('impact_metal_clang',63.6,{gain:.48});
    asset('sound.record-scratch-stop').cue(s,63.7,{gain:.45});
    asset('sound.time-warp').cue(s,66.1,{gain:.58});
    q('whoosh_fast',71.6,{gain:.45});
    q('paper_rustle',81.8,{gain:.38});
    q('sub_drop',87.6,{gain:.50});
    q('sparkler_fizzle',88.0,{gain:.38});
    q('station_channel_switch',93.8,{gain:.42});
    q('clipboard_clack',99.2,{gain:.42});
    q('gameshow_buzzer',100.4,{gain:.32});
    asset('sound.notification-pileup').cue(s,113.0,{gain:.45});
    q('impact_thud',117.8,{gain:.48});
    q('impact_thud',118.2,{gain:.45});
    q('impact_thud',118.6,{gain:.48});
    q('sub_drop',124.2,{gain:.46});
    q('whoosh_slow',126.4,{gain:.35});
    asset('sound.wish-granted').cue(s,132.2,{gain:.48});
    q('reverse_swell',135.2,{gain:.42});
    q('whoosh_slow',136.4,{gain:.40});
    asset('sound.stamp-approval').cue(s,139.4,{gain:.42});
    q('light_switch',142.6,{gain:.45});
    q('water_slosh',144.2,{gain:.26});
    q('whoosh_slow',149.6,{gain:.32});
    q('radio_squelch',160.0,{gain:.42});
    asset('sound.rimshot-button').cue(s,164.0,{gain:.40});
  }
});
