// SHUSH & LIFT — Whisper-volume fitness comedy at Oakhollow Public Library.
import {defineFilm,ease,clamp,mix,rnd} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import {
  decibelHud,shushSign,chalkCloud,encyclopediaStack,encyclopediaBarbell,
  stopwatchOverlay,whisperBubble,deweyRack,libraryCardBadge,resumeDoc
} from './gym-bro-librarian-art.mjs';

const cast={
  b:{...asset('character.big-dougie'),name:'Coach Brick'},
  m:{...asset('character.matthew-hoodie'),name:'Matthew'},
  k:{...asset('character.kyle-hoodie'),name:'Kyle'},
  l:{...asset('character.linda'),name:'Linda'},
  e:{...asset('character.grandma'),name:'Ethel'}
};

const lines=[
  // Cold Open (0.0 - 11.5s)
  {from:0.5,to:4.2,who:null,text:'Oakhollow Public Library. Quietest building in three counties.'},
  {from:4.5,to:7.7,who:'l',text:'Your resume says Master of Library... Lifting?'},
  {from:7.9,to:11.4,who:'b',text:'(whispering) Respect the stacks, ma\'am. Zero grunting.'},

  // Act 1: Encyclopedia Spotting (18.0 - 50.0s)
  {from:18.4,to:21.5,who:'m',text:'I just need one book on regional birdhouses.'},
  {from:21.8,to:24.8,who:'k',text:'Careful, Matt. That\'s the 600s. Heavy shelf.'},
  {from:25.3,to:28.9,who:'b',text:'(terrified whisper) Knees soft! Engage your glutes!'},
  {from:29.2,to:33.8,who:'b',text:'(whispering) FEEL THAT DEWEY DECIMAL BURN! SILENTLY!'},
  {from:35.0,to:38.5,who:'m',text:'Why are you clapping without touching your palms?!'},
  {from:38.8,to:42.2,who:'b',text:'(whispering) Air-claps protect the periodicals, bro.'},
  {from:42.8,to:46.2,who:'k',text:'Six reps of Non-Fiction! My calves feel smarter!'},
  {from:46.5,to:49.7,who:'l',text:'Did you just replace the coffee cart with chalk?'},

  // Act 2: Book-Return Sprint Trials (50.0 - 84.0s)
  {from:50.4,to:54.2,who:'b',text:'(whispering) Book-return sprint! On your tiptoes! Go!'},
  {from:54.6,to:58.4,who:'m',text:'My book isn\'t even overdue until Tuesday!'},
  {from:59.4,to:63.5,who:'b',text:'(whispering) Soft heels! Like a panther with a library card!'},
  {from:63.9,to:68.3,who:'k',text:'Drafting behind you, Matt! Dropping the overdue drag!'},
  {from:69.2,to:73.0,who:null,text:'Six point nine two seconds. Thirty-four point one decibels.'},
  {from:73.2,to:76.4,who:'b',text:'(whispering) Personal record. Stamp his card.'},
  {from:76.7,to:80.2,who:'l',text:'Late returns dropped ninety percent. Nobody dares jog.'},
  {from:80.4,to:83.9,who:'b',text:'(whispering) Cardio is just punctual literacy, Linda.'},

  // Act 3: Ethel & The 32-Volume Challenge (84.0 - 114.0s)
  {from:84.5,to:88.4,who:'e',text:'Young man. I need the complete Unabridged Encyclopaedia.'},
  {from:88.8,to:93.1,who:'b',text:'(whispering) All thirty-two volumes? Ma\'am, that\'s forty-eight kilos.'},
  {from:94.0,to:98.1,who:'e',text:'My crossword needs a twelve-letter word for sedimentary.'},
  {from:98.5,to:102.8,who:'e',text:'And I never make two trips. Spot me, sonny.'},
  {from:104.0,to:108.4,who:'b',text:'(terrified whisper) Thirty-five decibels is the law of this house!'},
  {from:108.8,to:113.3,who:'m',text:'Nobody breathe! Kyle, stop blinking so loudly!'},

  // Act 4: Showstopper — The Silent 32-Volume Deadlift (114.0 - 149.0s)
  {from:114.6,to:118.8,who:'b',text:'(whispering) Drive through the orthopedic soles, Ethel!'},
  {from:119.2,to:123.5,who:'b',text:'(whispering) Lock out the knowledge! Zero exhale noise!'},
  {from:123.8,to:125.9,who:'k',text:'Thirty-four point eight!'},
  {from:126.4,to:130.3,who:null,text:'Forty-eight kilos of reference. One tenth from thirty-five.'},
  {from:130.7,to:133.9,who:'e',text:'Light weight, dearie. Now where is Volume S?'},
  {from:134.2,to:136.9,who:'b',text:'(weeping silently) Pure silent hypertrophy.'},
  {from:137.3,to:141.1,who:'l',text:'Not a single creak. Give that man tenure immediately.'},
  {from:141.4,to:144.8,who:'m',text:'I think my posture just improved from watching.'},
  {from:145.0,to:148.9,who:'b',text:'(whispering) Rack your biographies, people. Respect the gains.'},

  // Resolution & Post-Credits Stinger (149.0 - 165.0s)
  {from:149.4,to:154.6,who:null,text:'Oakhollow Public Library remains the quietest, strongest branch in the state.'},
  {from:161.2,to:164.6,who:'b',text:'(whispering) Not on my watch, Dewey.'}
];

// Helper: draw Coach Brick with his signature shoulder towel and taped lifeguard whistle.
function drawBrick(k,x,y,s,o={}){
  k.actor('b',x,y,s,o);
  const flip=!!o.flip;
  place(k,'creature.pool-towel',x,y,{scale:s,flip,dy:-10});
  place(k,'creature.whistle',x,y,{scale:s,flip,dy:-6});
}

const close=(k,id,s,o={},x=640,fy=295)=>k.actor(id,x,fy+345*s,s,{shadow:false,...o});

// 0.0 - 4.5s: Multiplane push-in through the serene Oakhollow Public Library.
function coldOpenExterior(k){
  const u=k.p(0,4.5,'inOut');
  k.stage3d({x:640,y:350,z:mix(0,220,u),focus:1000,aperture:12},[
    {z:1700,draw:()=>{
      k.layer({x:640,y:360,scale:1.9},()=>{
        k.layer({x:-640,y:-360},()=>place(k,'set.library-hall',640,720));
      });
    }},
    {z:1050,draw:()=>{
      place(k,'prop.law-bookshelf',185,555,{scale:.75});
      place(k,'prop.law-bookshelf',1095,555,{scale:.75});
      place(k,'prop.wall-clock',640,145,{scale:.7});
      shushSign(k,640,245,{scale:.92,top:'OAKHOLLOW PUBLIC LIBRARY',bottom:'QUIET ZONE · 35 dB MAX'});
    }}
  ]);
  k.godrays(640,-40,{color:'#ffe8b0',alpha:.22,count:7,spread:1.1});
  asset('shot.lint-motes').run(k,{start:0,count:26,color:'#ffe9b8',drift:12});
  decibelHud(k,{db:14.2+Math.sin(k.t*2)*.3,zone:'OAKHOLLOW PUBLIC LIBRARY'});
}

// 4.5 - 11.5s: Linda reviews Coach Brick's resume at the reception desk as Brick tiptoes in.
function coldOpenHiring(k){
  const t=k.t;
  k.cam({x:640,y:350,zoom:1+k.p(4.5,11.5,'linear')*.06},()=>{
    place(k,'set.law-library-shelves',640,720);
    place(k,'prop.reception-desk',340,600,{scale:.9});
    k.actor('l',340,625,1.18,{motion:t<8.0?'skeptical':'surprised',from:t<8.0?4.7:8.0,emotion:'suspicious'});
    // Brick tiptoes in from the right
    const bx=mix(1160,860,k.p(4.8,7.4,'out'));
    const tiptoe=t<7.4?Math.abs(Math.sin(t*7))*12:0;
    drawBrick(k,bx,650-tiptoe,1.25,{motion:t<8.2?'walk':'warm',from:t<8.2?4.8:8.2,flip:true,emotion:'confident'});
    // Floating resume insert between them
    const ru=k.inOut(5.0,8.2,.35,.3,'back');
    if(ru>0){
      resumeDoc(k,605,270,{scale:.78*ru,rot:-4});
    }
    if(t>=8.3){
      whisperBubble(k,860,155,{text:'(respect the stacks, ma\'am)',scale:.9});
    }
  });
  decibelHud(k,{db:t<8.2?22.1:26.4+Math.sin(t*9)*.4,zone:'HEAD LIBRARIAN INTERVIEW',whisper:t>=8.2});
}

// 11.5 - 18.0s: SHUSH & LIFT title sequence + Coach Brick character card.
function titleSeq(k){
  const t=k.t;
  place(k,'set.hype-stripes',640,720);
  // Decorative props flanking the title (kept above y=520)
  place(k,'prop.barbell',215,245,{scale:.75,rot:-14,tilt:-8});
  encyclopediaStack(k,1065,455,{count:9,scale:1.05,tilt:5,strapped:true});
  asset('shot.retro-title').run(k,{
    start:11.6,small:'OAKHOLLOW LIBRARY',big:'SHUSH & LIFT',sub:'SILENCE IS A MUSCLE',
    colors:['#14532d','#15803d','#4d7c0f','#84cc16','#ecfccb'],paper:'#f4efe2'
  });
  if(t>=15.1){
    asset('shot.character-card').run(k,{
      start:15.1,name:'COACH BRICK',role:'HEAD LIBRARIAN · 35 dB MAX',color:'#a3e635',side:'left',y:455
    });
  }
  decibelHud(k,{db:29.5+Math.sin(t*6)*.6,zone:'TITLE SEQUENCE',whisper:true});
}

// 18.0 - 25.0s: Matthew and Kyle browse the 600s Dewey Decimal Squat Rack.
function act1Setup(k){
  const t=k.t;
  place(k,'set.law-library-shelves',640,720);
  deweyRack(k,285,565,{scale:1.02,code:'600–699',label:'APPLIED HEAVY ARTS'});
  deweyRack(k,995,565,{scale:1.02,code:'500–599',label:'HEAVY SCIENCE'});
  place(k,'prop.supplement-tub',640,515,{scale:.22,spin:t*.4,flavour:'CHAMOMILE'});
  place(k,'prop.manual-book',510,475,{scale:.55,rot:-8});
  k.actor('m',470,665,1.22,{motion:'think',from:18.4,emotion:'neutral'});
  k.actor('k',805,665,1.22,{motion:'point-left',from:21.8,flip:true,emotion:'warm'});
  decibelHud(k,{db:18.6+Math.sin(t*3)*.5,zone:'DEWEY 600s · SQUAT AISLE'});
}

// 25.0 - 34.5s: Coach Brick silently lunges behind Matthew to spot his encyclopedia lift!
function act1Spot(k){
  const t=k.t;
  const shake=t>29.2?1.8:0;
  k.cam({x:640,y:345,zoom:1.05+k.p(25.0,34.5,'linear')*.08,shake},()=>{
    place(k,'set.library-hall',640,720);
    deweyRack(k,220,565,{scale:.95,code:'600–699',label:'DEWEY SQUAT RACK'});
    place(k,'prop.weight-plate',1040,515,{scale:.9});
    shushSign(k,1010,210,{scale:.82,top:'SILENT SPOTTING',bottom:'WHISPER ONLY · 35 dB'});
    // Matthew squatting under an encyclopedia stack
    const squat=Math.sin(k.p(25.5,33.5,'linear')*Math.PI*2)*32;
    k.actor('m',560,670+Math.max(0,squat),1.25,{motion:'haul',from:25.5,emotion:'nervous'});
    encyclopediaStack(k,560,425+Math.max(0,squat),{count:6,scale:.88,strapped:true});
    // Coach Brick lunges in from the left to spot him in terrified whisper
    const bx=mix(140,420,k.p(25.0,26.1,'expoOut'));
    drawBrick(k,bx,670+Math.max(0,squat*.6),1.28,{motion:t<29.2?'hands-up':'argue',from:t<29.2?25.3:29.2,emotion:'excited'});
    chalkCloud(k,495,380,{progress:k.p(25.6,28.8),scale:1.2,seed:3});
    chalkCloud(k,590,360,{progress:k.p(29.4,33.2),scale:1.3,seed:7});
    if(t>=25.4){
      whisperBubble(k,470,140,{
        text:t<29.2?'(knees soft! engage glutes!)':'(feel that dewey decimal burn!)',
        scale:.94,tremble:t>=29.2?1.6:1
      });
    }
  });
  decibelHud(k,{db:t<29.2?30.8:33.9+Math.sin(t*14)*.4,zone:'SPOTTING ZONE · 600s',whisper:true});
}

// 34.5 - 42.5s: Diagonal versus-split — Matthew sweating vs Coach Brick silent air-clapping!
function act1Versus(k){
  const t=k.t;
  asset('shot.versus-split').run(k,{
    start:34.5,
    names:['',''],
    badge:'34 dB',
    color:'#a3e635',
    left:()=>{
      place(k,'set.law-library-shelves',640,720);
      close(k,'m',1.55,{motion:'nervous',from:35.0,emotion:'exhausted'},610,320);
      encyclopediaStack(k,465,485,{count:7,scale:.78,tilt:-6,strapped:true});
    },
    right:()=>{
      place(k,'set.hype-stripes',640,720);
      drawBrick(k,660,320+345*1.55,1.55,{motion:'celebrate',from:38.8,flip:true,emotion:'confident',shadow:false});
    }
  });
  decibelHud(k,{db:34.2+Math.sin(t*8)*.2,zone:'AIR-CLAP PROTOCOL',whisper:true});
}

// 42.5 - 50.0s: Kyle is fully converted — curling encyclopedias while Linda questions the chalk cart.
function act1KyleConverted(k){
  const t=k.t;
  place(k,'set.library-hall',640,720);
  place(k,'prop.reception-desk',935,585,{scale:.85});
  place(k,'prop.supplement-tub',855,468,{scale:.22,spin:t*.5,flavour:'CHALK'});
  place(k,'prop.clipboard',995,468,{scale:.55,rot:8});
  // Kyle curling two stacks of encyclopedias
  const curl=Math.sin(t*4.5)*22;
  k.actor('k',375,665,1.25,{motion:'celebrate',from:42.8,emotion:'excited'});
  encyclopediaStack(k,270,455-curl,{count:5,scale:.75,strapped:true});
  encyclopediaStack(k,480,455+curl,{count:5,scale:.75,strapped:true});
  chalkCloud(k,860,420,{progress:((t-42.5)*.45)%1,scale:.9,seed:12});
  k.actor('l',935,620,1.2,{motion:'skeptical',from:46.5,flip:true,emotion:'impatient'});
  decibelHud(k,{db:28.4+Math.abs(Math.sin(t*4.5))*2.1,zone:'READING TABLE · CURLS',whisper:true});
}

// 50.0 - 59.0s: Act 2 — Coach Brick lines up Matthew for the Book-Return Tiptoe Sprint.
function act2SprintStart(k){
  const t=k.t;
  place(k,'set.records-archive',640,720);
  shushSign(k,640,155,{scale:.95,top:'BOOK-RETURN SPRINT',bottom:'TIPTOE ONLY · NO SQUEAKS'});
  place(k,'prop.wall-clock',205,175,{scale:.78});
  stopwatchOverlay(k,1045,255,{seconds:0,split:'READY · TIPTOE',scale:1.15});
  // Brick crouching with stopwatch on left, Matthew baffled on right holding a book
  drawBrick(k,360,670,1.25,{motion:'point',from:50.4,emotion:'excited'});
  k.actor('m',810,665,1.22,{motion:'shrug',from:54.6,flip:true,emotion:'nervous'});
  place(k,'prop.manual-book',735,480,{scale:.75,rot:12});
  if(t>=50.5){
    whisperBubble(k,370,150,{text:'(on your tiptoes! go!)',scale:.88,tremble:1.3});
  }
  decibelHud(k,{db:27.8+k.p(50,59)*3.4,zone:'RETURN LANE · START',whisper:true});
}

// 59.0 - 69.0s: Fast lateral tiptoe sprint across the library with speed lines and live stopwatch!
function act2SprintAction(k){
  const t=k.t,u=k.p(59.0,69.0,'linear');
  k.cam({x:mix(560,720,u),y:350,zoom:1.06},()=>{
    place(k,'set.library-hall',640,720);
    deweyRack(k,180,555,{scale:.85,code:'000–099',label:'SPRINT LANE'});
    deweyRack(k,1120,555,{scale:.85,code:'RETURN',label:'DROP SLOT'});
    // Matthew and Kyle tiptoe-sprinting across the floor
    const mx=mix(250,960,ease.inOut(u));
    const kx=mix(140,835,ease.inOut(u));
    const bounceM=Math.abs(Math.sin(t*12))*18;
    const bounceK=Math.abs(Math.sin(t*12+1.2))*18;
    k.actor('k',kx,665-bounceK,1.18,{motion:'walk',from:59.0,emotion:'excited'});
    place(k,'prop.manual-book',kx+58,470-bounceK,{scale:.68,rot:-10});
    k.actor('m',mx,665-bounceM,1.2,{motion:'walk',from:59.0,emotion:'nervous'});
    place(k,'prop.manual-book',mx+62,470-bounceM,{scale:.72,rot:-14});
  });
  asset('shot.speed-lines').run(k,{start:59.0,end:69.0,x:640,y:340,mode:'side',color:'#a3e635',count:22});
  stopwatchOverlay(k,145,205,{seconds:u*6.92,split:'LIVE SPLIT',scale:1.15});
  decibelHud(k,{db:32.2+Math.sin(t*11)*1.4,zone:'RETURN SPRINT · LIVE',whisper:true});
}

// 69.0 - 76.5s: Bullet-time photo finish as Matthew's book glides silently into the return slot!
function act2PhotoFinish(k){
  asset('shot.bullet-time').run(k,{
    start:69.0,freeze:69.0,aperture:18,bars:false,
    planes:[
      {z:1500,draw:()=>{
        k.layer({x:640,y:360,scale:1.65},()=>{
          k.layer({x:-640,y:-360},()=>place(k,'set.records-archive',640,720));
        });
      }},
      {z:1020,draw:()=>{
        // Library return drop box on right
        k.rr(860,310,220,240,10,'#3b2014',{stroke:'#d4a24c',width:4});
        k.rr(888,360,164,34,5,'#0b0f0a',{stroke:'#a3e635',width:2.5});
        k.text('BOOK RETURN',970,342,{size:20,font:'Anton',weight:400,fill:'#f7e6c4',quiet:true});
        // Frozen Matthew lunging silently
        k.actor('m',470,660,1.22,{motion:'point',from:69.0,emotion:'triumphant'});
        // Coach Brick spotting the finish
        drawBrick(k,240,665,1.2,{motion:'celebrate',from:69.0,emotion:'excited'});
      }},
      {z:820,draw:()=>{
        // The mid-air book gliding 0.5 mm into the slot
        place(k,'prop.manual-book',760,378,{scale:1.05,rot:-3});
        k.rr(495,215,190,40,8,'#0f1a04e6',{stroke:'#a3e635',width:2.5});
        k.text('ZERO THUD',590,242,{size:20,font:'Anton',weight:400,fill:'#a3e635',quiet:true});
        k.rr(695,275,215,40,8,'#0f1a04e6',{stroke:'#facc15',width:2.5});
        k.text('34.1 dB · LEGAL',802,302,{size:20,font:'Anton',weight:400,fill:'#facc15',quiet:true});
      }}
    ],
    moves:[[0,[640,350,0,-2]],[3.6,[710,345,140,2]],[7.5,[650,355,60,0]]]
  });
  stopwatchOverlay(k,145,205,{seconds:6.92,split:'FINAL · PR!',scale:1.1});
  decibelHud(k,{db:34.1,zone:'PHOTO FINISH · FROZEN',whisper:true});
}

// 76.5 - 84.0s: Linda checks circulation metrics on her clipboard & certainty meter; Brick beams silently.
function act2LindaStats(k){
  const t=k.t;
  place(k,'set.law-library-shelves',640,720);
  place(k,'prop.certainty-meter',640,245,{scale:1.05,value:mix(40,99,k.p(77.0,80.5,'out')),color:'#a3e635'});
  k.text('ON-TIME RETURNS: 99.4%',640,330,{size:24,font:'Anton',weight:400,fill:'#a3e635',stroke:'#0b130a',width:4,quiet:true});
  k.actor('l',420,665,1.22,{motion:'think',from:76.9,emotion:'warm'});
  place(k,'prop.clipboard',505,470,{scale:.75,rot:-10});
  drawBrick(k,860,670,1.25,{motion:'nod',from:80.8,flip:true,emotion:'confident'});
  decibelHud(k,{db:24.6+Math.sin(t*3)*.4,zone:'CIRCULATION AUDIT'});
}

// 84.0 - 93.5s: Act 3 — 80-year-old patron Ethel approaches the 32-Volume Encyclopaedia Barbell.
function act3EthelArrives(k){
  const t=k.t;
  k.cam({x:640,y:345,zoom:1+k.p(84.0,93.5,'linear')*.07},()=>{
    place(k,'set.marble-column-hall',640,720);
    k.godrays(640,-20,{color:'#fff1c2',alpha:.26,count:8,spread:1.2});
    // The legendary 32-volume Unabridged Encyclopaedia Barbell resting on weight-plate coasters
    place(k,'prop.weight-plate',460,515,{scale:.75});
    place(k,'prop.weight-plate',820,515,{scale:.75});
    encyclopediaBarbell(k,640,468,{scale:.92,bend:0});
    // Ethel walks in calmly from the left
    const ex=mix(160,360,k.p(84.0,86.2,'out'));
    k.actor('e',ex,665,1.18,{motion:t<86.2?'walk':'present',from:t<86.2?84.0:86.2,emotion:'confident'});
    // Brick reacts with stunned whisper from the right
    drawBrick(k,945,670,1.25,{motion:'surprised',from:88.8,flip:true,emotion:'nervous'});
  });
  asset('shot.lint-motes').run(k,{start:84.0,count:24,color:'#ffe9b8',drift:10});
  decibelHud(k,{db:26.2+k.p(88.8,93.5)*4.2,zone:'REFERENCE PLATFORM · 48 KG',whisper:t>=88.8});
}

// 93.5 - 103.5s: Vertigo dolly-zoom on Ethel as she chalks her hands for her crossword deadlift!
function act3Vertigo(k){
  const t=k.t,u=k.p(93.5,103.5,'inOut');
  const cam=k.vertigo(u,{subject:1000,from:1050,to:460});
  k.stage3d({x:640,y:340,...cam,aperture:18},[
    {z:1850,draw:()=>{
      k.layer({x:640,y:360,scale:3.2},()=>{
        k.layer({x:-640,y:-360},()=>place(k,'set.law-library-shelves',640,720));
      });
    }},
    {z:1000,draw:()=>{
      k.actor('e',640,685,1.42,{motion:t<98.5?'arms-folded':'hands-up',from:t<98.5?94.0:98.5,emotion:'confident'});
      chalkCloud(k,570,415,{progress:k.p(96.0,101.0),scale:1.2,seed:15});
      chalkCloud(k,710,415,{progress:k.p(96.4,101.4),scale:1.2,seed:21});
    }}
  ]);
  decibelHud(k,{db:30.4+u*3.2,zone:'CHALK PROTOCOL · ETHEL',whisper:true});
}

// 103.5 - 114.0s: Three-way wedge standoff — Ethel, Coach Brick, and the trembling Decibel Gauge!
function act3Standoff(k){
  const t=k.t;
  asset('shot.triple-standoff').run(k,{
    start:103.5,hits:[0,.45,.9],push:.08,color:'#a3e635',
    panels:[
      ()=>{
        place(k,'set.marble-column-hall',640,720);
        close(k,'e',1.55,{motion:'deadpan',from:103.5,emotion:'confident'},640,330);
      },
      ()=>{
        place(k,'set.hype-stripes',640,720);
        drawBrick(k,640,320+345*1.65,1.65,{motion:'nervous',from:104.0,emotion:'nervous',shadow:false});
        whisperBubble(k,640,145,{text:'(35 dB is the law!)',scale:.82,tremble:1.8});
      },
      ()=>{
        place(k,'set.records-archive',640,720);
        close(k,'m',1.55,{motion:'surprised',from:108.8,flip:true,emotion:'nervous'},640,330);
      }
    ]
  });
  decibelHud(k,{db:34.0+Math.sin(t*16)*.2,zone:'PRE-LIFT SILENCE',whisper:true});
}

// 114.0 - 126.0s: Act 4 Showstopper Part 1 — The 32-Volume Silent Deadlift Pull!
function act4ThePull(k){
  const t=k.t,u=k.p(114.0,126.0,'inOut');
  const liftY=mix(0,-130,u);
  const bend=Math.sin(u*Math.PI)*.95+u*.35;
  const db=mix(34.1,34.85,u)+Math.sin(t*19)*.04;
  k.stage3d({x:640,y:345,z:mix(0,180,u),focus:1000,aperture:14,shake:u*2.4},[
    {z:1750,draw:()=>{
      k.layer({x:640,y:360,scale:2.2},()=>{
        k.layer({x:-640,y:-360},()=>place(k,'set.marble-column-hall',640,720));
      });
    }},
    {z:1020,draw:()=>{
      // Kyle and Matthew watching in breathless terror in the background
      k.actor('m',190,645,1.02,{motion:'nervous',from:114.0,emotion:'nervous'});
      k.actor('k',1090,645,1.02,{motion:'surprised',from:123.8,flip:true,emotion:'excited'});
      // Coach Brick spotting intensely behind Ethel
      drawBrick(k,520,665+liftY*.18,1.26,{motion:'haul',from:114.6,emotion:'excited'});
      // Ethel executing the 48 kg Encyclopedia Deadlift!
      k.actor('e',665,675+liftY*.28,1.24,{motion:'haul',from:114.0,emotion:'confident'});
      // The flexing 32-volume Encyclopaedia Barbell
      encyclopediaBarbell(k,665,495+liftY,{scale:1.0,bend,chalk:true});
      whisperBubble(k,430,140,{
        text:t<119.2?'(drive through the orthopedic soles!)':'(lock out the knowledge! zero exhale!)',
        scale:.88,tremble:2.0
      });
    }}
  ]);
  decibelHud(k,{db:clamp(db,34.0,34.9),zone:'DEADLIFT · 48 KG · 32 VOLS',whisper:true});
}

// 126.0 - 137.0s: Showstopper Peak — FULL LOCKOUT at 34.9 dB! Silent Bookmark Confetti & Glory Rays!
function act4Lockout(k){
  const t=k.t,locked=t>=129.0;
  const peakU=k.p(126.0,129.0,'expoOut');
  const liftY=mix(-130,-235,peakU);
  k.cam({x:640,y:340,zoom:locked?1.08:mix(1.0,1.12,peakU),shake:locked?0:2.2},()=>{
    place(k,locked?'set.glory-rays':'set.marble-column-hall',640,720);
    if(locked){
      k.godrays(640,220,{color:'#d9f99d',alpha:.38,count:11,spread:2.2});
    }
    // Coach Brick weeping silently in awe to the left
    drawBrick(k,335,665,1.22,{motion:locked?'celebrate':'hands-up',from:locked?129.0:126.0,emotion:locked?'triumphant':'excited'});
    // Ethel locking out the entire 32-Volume Unabridged Encyclopaedia cleanly!
    k.actor('e',665,640,1.26,{motion:locked?'triumphant':'haul',from:locked?129.0:126.0,emotion:'triumphant'});
    encyclopediaBarbell(k,665,495+liftY,{scale:1.06,bend:locked?.22:.85,chalk:!locked});
    if(locked){
      k.rr(445,105,440,56,10,'#0f1a04e0',{stroke:'#a3e635',width:3});
      k.text('LOCKOUT · 34.9 dB · LEGAL!',665,143,{size:30,font:'Anton',weight:400,fill:'#a3e635',quiet:true});
    }
  });
  if(locked){
    asset('shot.speed-lines').run(k,{start:129.0,end:132.5,x:665,y:310,mode:'radial',color:'#d9f99d',count:26});
    asset('shot.confetti-rain').run(k,{start:129.0,count:44,colors:['#a3e635','#facc15','#f8f1dc','#d4a24c','#84cc16']});
  }
  decibelHud(k,{db:locked?34.9:mix(34.7,34.9,peakU),zone:locked?'PR LOCKED · UNDER 35 dB!':'FINAL INCH · 32 VOLUMES',whisper:true});
}

// 137.0 - 149.0s: Silent standing ovation (air-claps only) + PR Library Card stamped!
function act4SilentOvation(k){
  const t=k.t;
  place(k,'set.library-hall',640,720);
  // Barbell resting peacefully on the floor coasters with zero sound
  encyclopediaBarbell(k,640,515,{scale:.78,bend:0});
  // Full cast giving a silent standing ovation
  k.actor('l',190,665,1.15,{motion:'celebrate',from:137.5,emotion:'warm'});
  k.actor('m',390,665,1.15,{motion:'nod',from:141.8,emotion:'warm'});
  k.actor('e',640,660,1.18,{motion:'bow',from:137.5,emotion:'triumphant'});
  k.actor('k',890,665,1.15,{motion:'celebrate',from:137.5,flip:true,emotion:'excited'});
  drawBrick(k,1085,670,1.2,{motion:'salute',from:145.6,flip:true,emotion:'triumphant'});
  // Stamped PR Library Card floating cleanly in upper-left/center
  const cu=k.p(138.2,139.0,'back');
  if(cu>0){
    libraryCardBadge(k,640,215,{
      scale:.92*cu,patron:'ETHEL M.',pr:'32 VOLUMES · 34.9 dB',
      stamped:t>=140.0,stampAt:140.0
    });
  }
  decibelHud(k,{db:19.4+Math.sin(t*3)*.3,zone:'SILENT AIR-CLAP OVATION',whisper:true});
}

// 149.0 - 155.0s: Golden sunset resolution — Oakhollow Public Library & Silent Iron Club.
function resolution(k){
  const t=k.t;
  place(k,'set.library-hall',640,720);
  k.godrays(640,-30,{color:'#ffd996',alpha:.26,count:8,spread:1.3});
  shushSign(k,640,165,{scale:1.05,top:'OAKHOLLOW PUBLIC LIBRARY',bottom:'& SILENT IRON CLUB · EST. TODAY'});
  place(k,'prop.reception-desk',640,585,{scale:.88});
  place(k,'prop.steaming-mug',660,468,{scale:.42});
  place(k,'prop.manual-book',565,472,{scale:.45,rot:-6});
  k.actor('e',420,660,1.2,{motion:'warm',from:149.0,emotion:'warm'});
  drawBrick(k,860,665,1.24,{motion:'warm',from:149.0,flip:true,emotion:'triumphant'});
  asset('shot.lint-motes').run(k,{start:149.0,count:22,color:'#ffe6a8',drift:10});
  decibelHud(k,{db:16.2+Math.sin(t*2)*.2,zone:'OAKHOLLOW · GOLDEN HOUR'});
}

// 155.0 - 160.5s: End iris & FICTION · SYNTHETIC disclosure credits.
function endCredits(k){
  asset('shot.end-iris').run(k,{
    start:155.0,x:860,y:345,close:.9,
    title:'SHUSH & LIFT',
    sub:'OAKHOLLOW PUBLIC LIBRARY  ·  FICTION · SYNTHETIC',
    scene:()=>resolution(k)
  });
  if(k.t>=157.3){
    k.text('Silence is a muscle. Always re-rack your encyclopaedias.',640,485,{
      size:25,font:'Lora',italic:true,weight:400,fill:'#d9f99d',
      alpha:k.p(157.3,157.9)*(1-k.p(160.0,160.5)),quiet:true
    });
  }
}

// 160.5 - 165.0s: Post-credits stinger — midnight falling book saved in total silence!
function stinger(k){
  const t=k.t;
  place(k,'set.records-archive',640,720);
  k.grade('night',.48);
  deweyRack(k,940,565,{scale:1.0,code:'900–999',label:'MIDNIGHT HISTORY'});
  // A single book slips from the top shelf in slow motion
  const fallU=k.p(160.6,162.3,'in');
  const bookY=mix(220,455,fallU);
  const caught=t>=162.3;
  // Coach Brick slides in smoothly on his socks and catches it one inch above the floor!
  const bx=mix(140,740,k.p(160.8,162.3,'expoOut'));
  drawBrick(k,bx,665,1.2,{motion:caught?'triumphant':'walk',from:caught?162.3:160.8,emotion:'confident'});
  place(k,'prop.manual-book',caught?bx+72:815,caught?455:bookY,{scale:.78,rot:caught?0:mix(-18,24,fallU)});
  if(caught){
    whisperBubble(k,bx,170,{text:'(not on my watch, dewey)',scale:.88,tremble:.6});
  }
  decibelHud(k,{db:caught?18.4:15.1,zone:'AFTER HOURS · 00:04 AM',whisper:caught});
  k.fade(164.4,165.0,{out:true,color:'#000000'});
}

export default defineFilm({
  id:'gym-bro-librarian',
  title:'SHUSH & LIFT',
  tagline:'Silence is a muscle. Never break thirty-five decibels.',
  seconds:165,
  cast,
  ads:[],
  lines,
  draw(k){
    const t=k.t;
    k.captionStyle={y:655,size:31,accent:'#a3e635',bg:'#111a12dc',fill:'#ffffff'};
    if(t<4.5)coldOpenExterior(k);
    else if(t<11.5)coldOpenHiring(k);
    else if(t<18.0)titleSeq(k);
    else if(t<25.0)act1Setup(k);
    else if(t<34.5)act1Spot(k);
    else if(t<42.5)act1Versus(k);
    else if(t<50.0)act1KyleConverted(k);
    else if(t<59.0)act2SprintStart(k);
    else if(t<69.0)act2SprintAction(k);
    else if(t<76.5)act2PhotoFinish(k);
    else if(t<84.0)act2LindaStats(k);
    else if(t<93.5)act3EthelArrives(k);
    else if(t<103.5)act3Vertigo(k);
    else if(t<114.0)act3Standoff(k);
    else if(t<126.0)act4ThePull(k);
    else if(t<137.0)act4Lockout(k);
    else if(t<149.0)act4SilentOvation(k);
    else if(t<155.0)resolution(k);
    else if(t<160.5)endCredits(k);
    else stinger(k);

    // Warm library-gold color polish (skipped on dark iris/stinger)
    if(t>=18.0&&t<129.0)k.grade('golden',.12);
    else if(t>=149.0&&t<155.0)k.grade('golden',.22);
    k.vignette(.24,'12,16,10');
    if(t<.6)k.fade(0,.6,{out:false,color:'#000000'});
  },
  sound(s){
    // Original whisper-gym library theme: tiptoe pizzicato bass + restrained marimba + hush shaker
    const shushTheme={
      bpm:118,
      chords:'F Dm Bb C',
      drums:{kick:'x...x...',snare:'..x...x.',shaker:'x.x.x.x.'},
      parts:[
        {voice:'bass',pattern:'x..xx..x',mode:'root',octave:2,gain:.42},
        {voice:'marimba',pattern:'x.x.x.x.',mode:'chord',octave:4,gain:.24,length:2}
      ],
      melody:[{voice:'whistle',notes:'A4:4 C5:4 D5:4 C5:4 Bb4:4 G4:4 A4:8 F4:4 A4:4 C5:4 A4:4 G4:8 C4:8',gain:.42,loop:true}]
    };
    const deadliftTheme={
      bpm:126,
      chords:'Dm Dm Bb A',
      drums:{kick:'x.x.x.x.',snare:'....x...',shaker:'xxxxxxxx'},
      parts:[
        {voice:'bass',pattern:'x.x.x.x.',mode:'root',octave:2,gain:.52},
        {voice:'strings',pattern:'x.......x.......',mode:'chord',octave:3,gain:.26,length:7}
      ],
      melody:[{voice:'brass',notes:'D4:6 F4:2 A4:8 Bb4:6 A4:2 G4:4 F4:4 E4:8 A3:8',gain:.44,loop:true}]
    };

    // Continuous quiet library room-tone bed across the entire 165.0s runtime (never a silent tail)
    s.bed('amb_studio_room',0,165.0,.22,{fadeIn:.2,fadeOut:.2});
    s.bed('amb_office',18.0,84.0,.12,{fadeIn:.3,fadeOut:.3});

    // Act-by-act score covering 0.0s -> 165.0s continuously
    s.music(shushTheme,{from:0,to:11.5,gain:.38});
    s.music(asset('music.jingle-energy-riff').tune,{from:11.5,to:18.0,gain:.44});
    s.music(asset('music.caper-stroll').tune,{from:18.0,to:25.0,gain:.38});
    s.music(shushTheme,{from:25.0,to:42.5,gain:.42});
    s.music(asset('music.caper-marimba').tune,{from:42.5,to:50.0,gain:.4});
    s.music(asset('music.sprint-piano').tune,{from:50.0,to:69.0,gain:.44});
    s.music(asset('music.muzak-office').tune,{from:69.0,to:84.0,gain:.4});
    s.music(shushTheme,{from:84.0,to:103.5,gain:.42});
    s.music(deadliftTheme,{from:103.5,to:129.0,gain:.48});
    s.music(asset('music.epic-awakening').tune,{from:129.0,to:137.0,gain:.5});
    s.music(asset('music.fanfare-small').tune,{from:137.0,to:149.0,gain:.42});
    s.music(asset('music.warm-resolution').tune,{from:149.0,to:160.5,gain:.44});
    s.music(asset('music.jingle-suburb-uke').tune,{from:160.5,to:165.0,gain:.42,fadeOut:.15});

    // Precision SFX on every tiptoe, chalk poof, stamp, stopwatch tick, and silent lockout
    const q=(r,at,o)=>s.q(r,at,o);
    const stamp=at=>{q('impact_thud',at,{gain:.42});q('clipboard_clack',at+.05,{gain:.38});q('microwave_ding',at+.12,{gain:.22})};

    // Cold Open & Title
    q('paper_rustle',4.8,{gain:.36});
    q('footstep_carpet',5.3,{gain:.3});
    q('footstep_carpet',6.0,{gain:.3});
    q('footstep_carpet',6.7,{gain:.3});
    q('riser_short',10.9,{gain:.36});
    q('impact_boom',11.6,{gain:.46});
    q('whoosh_fast',15.1,{gain:.35});

    // Act 1: Spotting
    q('paper_rustle',18.8,{gain:.32});
    q('whoosh_fast',25.0,{gain:.42});
    q('fabric_rustle',25.6,{gain:.4}); // silent chalk poof
    q('fabric_rustle',29.4,{gain:.4});
    q('whoosh_fast',34.5,{gain:.4});
    q('impact_thud',34.6,{gain:.38});
    q('clipboard_clack',46.5,{gain:.35});

    // Act 2: Tiptoe Book-Return Sprint
    q('whistle_blow',50.4,{gain:.18,rate:1.35}); // muffled taped whistle!
    q('gameshow_timer',59.2,{gain:.28});
    for(let i=0;i<8;i++)q('footstep_carpet',59.8+i*1.1,{gain:.28});
    q('sub_drop',69.0,{gain:.44}); // bullet-time freeze
    q('commercial_sparkle',70.2,{gain:.35});
    stamp(74.2);
    q('gameshow_correct',77.4,{gain:.3});

    // Act 3: Ethel Arrives
    q('footstep_wood',84.4,{gain:.32});
    q('footstep_wood',85.2,{gain:.32});
    q('crowd_gasp',88.6,{gain:.28});
    q('reverse_swell',93.5,{gain:.4});
    q('fabric_rustle',96.0,{gain:.42}); // Ethel chalks her hands
    q('impact_boom',103.5,{gain:.45});
    q('impact_boom',103.95,{gain:.4});
    q('impact_boom',104.4,{gain:.4});

    // Act 4: The 32-Volume Silent Deadlift Showstopper
    q('riser_long',114.5,{gain:.38});
    q('hull_groan',118.5,{gain:.28,rate:.85}); // oak barbell flexing softly
    q('riser_short',126.2,{gain:.42});
    // 129.0s: LOCKOUT AT 34.9 dB!
    q('impact_boom',129.0,{gain:.55});
    q('gameshow_jackpot',129.2,{gain:.36});
    q('commercial_sparkle',130.0,{gain:.38});
    // Silent air-clap ovation + PR card stamp
    q('fabric_rustle',137.8,{gain:.34});
    stamp(140.0);

    // Resolution, Credits & Post-Credits Stinger
    q('cup_set_down',150.2,{gain:.32});
    q('whoosh_slow',155.0,{gain:.32});
    q('whoosh_fast',160.8,{gain:.38});
    q('book_drop',162.3,{gain:.22,rate:1.4}); // softest catch in library history
    q('commercial_sparkle',162.5,{gain:.38});
  }
});
