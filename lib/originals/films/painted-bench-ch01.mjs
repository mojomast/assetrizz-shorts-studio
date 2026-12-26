// COURT OF THE PAINTED BENCH — PART 1: ALL RISE (0:00–2:00)
// Two face-painted Juggalo judges roar into Department Nine on choppers, then immediately
// run a 100% straight, deadpan daytime small-claims hearing (Halvorsen v. Voss, Docket #409-B).
// Browser-safe: no @napi-rs/canvas or node: imports.
import {defineFilm,clamp,mix,rnd,ease} from '../cine.mjs';
import {place} from '../../assets/index.mjs';
import {
  CAST,INK,PAPER,GOLD,NAVY,CRIMSON,
  courtRoomBg,hallwayBg,judgeActor,motorcycle,courtBench,
  gavelBlock,gavel,lawnmowerExhibit,tvOverlay,
  COURT_THEME,COURT_BED,motorRev,gavelSlam
} from './painted-bench-art.mjs';

const push=(k,from,to,a,b)=>mix(a,b,k.p(from,to,'linear'));

// Daytime TV grade & framing helper (lightweight so frame render stays fast).
function courtLook(k,{overlay=true,caseTitle='HALVORSEN v. VOSS',docket='DOCKET #409-B',vig=.36}={}){
  if(vig>0)k.vignette(vig);
  if(overlay)tvOverlay(k,{caseTitle,docket,live:true});
}

// Counsel table (mahogany front panel with brass trim + optional legal pads).
function counselTable(k,x,y,w,h,label=''){
  k.rect(x,y,w,h,k.lin(0,y,0,y+h,'#6d3d1d','#381d0d'),{stroke:INK,width:4});
  k.rr(x-10,y-14,w+20,18,5,'#8d5228',{stroke:INK,width:3.5});
  k.rr(x+14,y+18,w-28,h-34,6,null,{stroke:'#c98a46',width:2.5,alpha:.5});
  if(label){
    const tw=Math.min(w-24,k.measure(label,{size:16,font:'Inter',weight:800})+24);
    k.rr(x+w/2-tw/2,y+22,tw,26,4,NAVY,{stroke:GOLD,width:2});
    k.text(label,x+w/2,y+40,{size:14,font:'Inter',weight:800,fill:GOLD,quiet:true,small:true});
  }
}

// Legal folder / pad on a desk or bench.
function legalPad(k,x,y,s=1,{rot=0,color='#f7e48a'}={}){
  k.layer({x,y,scale:s,rot},()=>{
    k.rr(-32,-20,64,40,4,color,{stroke:INK,width:2.5});
    k.rect(-32,-20,64,8,CRIMSON,{stroke:INK,width:2});
    for(let i=0;i<3;i++)k.line([[-22,-4+i*8],[22,-4+i*8]],'#7a6d48',1.8);
  });
}

// Judge riding a chopper motorcycle (origin at wheel bottom center).
function judgeOnBike(k,who,x,y,s=1,{flip=false,wheelSpin=0,headlight=1,exhaust=1,color='#b81d38',bounce=0}={}){
  const dir=flip?-1:1;
  k.layer({x,y:y+bounce},()=>{
    // Rider positioned on the leather seat so torso and painted face rise cleanly above the tank.
    judgeActor(k,who,-48*dir*s,16*s,s*.82,{motion:'present',emotion:'deadpan',flip,shadow:false});
    motorcycle(k,0,0,s,{flip,wheelSpin,headlight,exhaust,color});
  });
}

// Flying courtroom papers stirred up by the motorcycle wake.
function flyingPapers(k,start,n=10){
  const dt=Math.max(0,k.t-start);
  for(let i=0;i<n;i++){
    const px=(160+rnd(i,3)*980+dt*(110+rnd(i,4)*90))%1400-60;
    const py=180+rnd(i,5)*340+Math.sin(k.t*5+i)*26-dt*22;
    const rot=rnd(i,6)*360+k.t*120*(i%2?1:-1);
    k.layer({x:px,y:py,rot},()=>{
      k.rect(-14,-18,28,36,PAPER,{stroke:INK,width:1.8,alpha:.9});
      k.line([[-9,-8],[9,-8]],'#998c70',1.5);
      k.line([[-9,0],[9,0]],'#998c70',1.5);
    });
  }
}

// ---- SHOTS -----------------------------------------------------------------

// 0.0–4.2s: Syndicated daytime Judge-TV cold open.
function coldOpen(k){
  const u=k.p(0,4.2,'inOut');
  k.stage3d({x:640,y:mix(310,360,u),z:mix(-90,80,u),lens:1000,focus:1000},[
    {z:1200,draw:()=>{
      k.layer({x:640,y:360,scale:1.25},()=>k.layer({x:-640,y:-360},()=>courtRoomBg(k,{warm:.34})));
    }},
    {z:1000,draw:()=>{
      courtBench(k,330,400,620,175);
      gavelBlock(k,640,378,.55);
      gavel(k,640,376,.58,0.85);
      legalPad(k,490,382,.9,{rot:-5});
      legalPad(k,790,382,.9,{rot:4});
    }},
    {z:760,draw:()=>{
      counselTable(k,95,565,310,165,'PLAINTIFF');
      counselTable(k,875,565,310,165,'DEFENSE');
    }}
  ]);
  // Broadcast lower-middle teaser banner (clears bottom 130px)
  const a=k.inOut(0.4,3.9,.35,.35,'expoOut');
  if(a>0){
    k.layer({x:640,y:500,alpha:a},()=>{
      k.rr(-360,-34,720,66,8,'#0d1628dd',{stroke:GOLD,width:3});
      k.text('REAL CASES.  REAL RULINGS.  TWO JUDGES.',0,9,{size:28,font:'Anton',weight:400,fill:PAPER,tracking:2});
    });
  }
  courtLook(k,{caseTitle:'SYNDICATED DAYTIME',docket:'DEPT. 9',vig:.35});
  k.fade(0,.45);
}

// 4.2–14.0s: Animated Judge-TV title sequence with 3 gavel slams + split teaser.
function titleSeq(k){
  const t=k.t-4.2;
  const hits=[.4,1.6,2.8];
  const jolt=hits.reduce((acc,h)=>acc+(t>=h&&t<h+.28?18*(1-(t-h)/.28):0),0);

  if(k.t<10.8){
    k.cam({zoom:push(k,4.2,10.8,1.0,1.08),shake:jolt},()=>{
      hallwayBg(k,{zoom:1.15});
      k.rect(-80,-80,1440,880,NAVY,{alpha:.72});
      // Golden sunburst / broadcast rays behind emblem
      k.godrays(640,260,{color:GOLD,alpha:.22,count:8,spread:1.9});
      // Giant court seal backdrop
      k.layer({x:640,y:245,scale:1.45},()=>{
        k.circle(0,0,82,'#22140c',{stroke:GOLD,width:6,alpha:.85});
        k.circle(0,0,66,NAVY,{stroke:GOLD,width:2.5,alpha:.85});
        k.line([[-36,-8],[36,-8]],GOLD,4);
        k.line([[0,-36],[0,32]],GOLD,4);
        k.line([[-22,32],[22,32]],GOLD,5);
        k.star(0,-36,5,13,6,CRIMSON,{stroke:GOLD,width:2});
      });

      const slamText=(txt,x,y,size,h,fill)=>{
        if(t<h)return;
        const u=ease.expoOut(clamp((t-h)/.28));
        k.layer({x,y,scale:mix(2.2,1,u)},()=>{
          for(let i=7;i>0;i--)k.text(txt,i*1.8,i*1.8,{size,font:'Anton',weight:400,fill:'#180c08',quiet:true,tracking:4});
          k.text(txt,0,0,{size,font:'Anton',weight:400,fill,stroke:INK,width:6,tracking:4});
        });
      };
      slamText('COURT OF THE',640,265,98,hits[0],PAPER);
      slamText('PAINTED BENCH',640,395,126,hits[1],GOLD);

      if(t>=hits[2]){
        const u=ease.back(clamp((t-hits[2])/.32));
        k.layer({x:640,y:490,sx:u},()=>{
          k.rr(-330,-30,660,58,6,CRIMSON,{stroke:GOLD,width:3.5});
          k.text('PART 1: ALL RISE',0,10,{size:34,font:'Cardo',fill:PAPER,tracking:3});
        });
      }

      // Animated gavel slamming top-right
      const next=hits.find(h=>t<h)??9,last=[...hits].reverse().find(h=>t>=h);
      const sw=last!=null&&t-last<.22?1:clamp(1-(next-t)/.18);
      gavelBlock(k,1085,205,.85);
      gavel(k,1085,203,.92,sw);
    });
    k.vignette(.48);
    return;
  }

  // 10.8–14.0s: Broadcast split teaser introducing the presiding judges & docket.
  const u=k.p(10.8,11.3,'expoOut');
  k.bg(INK);
  k.split([
    {pts:[[0,0],[660,0],[600,720],[0,720]],draw:()=>{
      courtRoomBg(k,{zoom:1.25,x:520,y:340});
      judgeActor(k,'jm',310,920,1.9,{motion:'idle',emotion:'deadpan',shadow:false});
      courtBench(k,-20,470,700,260,'HON. VIOLENT M');
    }},
    {pts:[[660,0],[1280,0],[1280,720],[600,720]],draw:()=>{
      courtRoomBg(k,{zoom:1.25,x:760,y:340});
      judgeActor(k,'jk',960,920,1.9,{motion:'idle',emotion:'deadpan',flip:true,shadow:false});
      courtBench(k,580,470,720,260,'HON. SHAGGY K');
    }}
  ],{gap:10,color:GOLD});
  k.layer({x:640,y:100,scale:u},()=>{
    k.rr(-260,-30,520,56,6,'#0d1628e0',{stroke:GOLD,width:3});
    k.text('DEPARTMENT NINE · SMALL CLAIMS',0,8,{size:26,font:'Anton',weight:400,fill:PAPER,tracking:2});
  });
  k.vignette(.38);
}

// 14.0–18.0s: Deadpan Bailiff Marchetti calls court to order.
function bailiffCall(k){
  k.cam({zoom:push(k,14.0,18.0,1.02,1.1)},()=>{
    courtRoomBg(k,{zoom:1.12,x:600,y:350});
    courtBench(k,640,425,680,190);
    k.actor('bailiff',520,910,1.85,{motion:'present',emotion:'deadpan',shadow:false});
  });
  k.nameCard('BAILIFF MARCHETTI','Court Officer · Dept. 9',14.3,17.6,{x:80,y:510,color:GOLD});
  courtLook(k);
}

// 18.0–22.2s: Everyone stands respectfully; distant chopper rumble starts vibrating the room.
function courtRises(k){
  const rumble=k.t>20.8?mix(0,5.5,k.p(20.8,22.2,'linear')):0;
  k.cam({zoom:push(k,18.0,22.2,1.0,1.05),shake:rumble},()=>{
    courtRoomBg(k);
    courtBench(k,370,395,540,165);
    gavelBlock(k,640,375,.48);
    gavel(k,640,373,.5,.85);
    k.actor('bailiff',320,585,.88,{motion:'present',emotion:'deadpan'});
    // Plaintiff side standing
    k.actor('linda',175,665,1.05,{motion:'idle',emotion:'confident'});
    k.actor('gord',315,670,1.05,{motion:'idle',emotion:'warm'});
    counselTable(k,80,555,340,175,'PLAINTIFF');
    // Defense side standing
    k.actor('vance',965,665,1.05,{motion:'idle',emotion:'confident',flip:true});
    k.actor('voss',1105,670,1.05,{motion:'idle',emotion:'deadpan',flip:true});
    counselTable(k,860,555,340,175,'DEFENSE');
  });
  courtLook(k);
}

// 22.2–26.0s: SHOWSTOPPER PART 1 — Double doors burst open, twin choppers charge down the aisle!
function doorsBurst(k){
  const u=k.p(22.2,26.0,'inOut');
  const doorOpen=ease.expoOut(clamp((k.t-22.2)/.55));
  const spin=k.t*26;
  const shake=k.t<22.8?16*(1-(k.t-22.2)/.6):6.5;

  k.stage3d({x:640,y:360,z:mix(-40,140,u),lens:1000,shake},[
    {z:1350,draw:()=>{
      k.layer({x:640,y:360,scale:1.38},()=>k.layer({x:-640,y:-360},()=>hallwayBg(k)));
      // Bright exterior hallway backlight flooding through burst doors
      k.rect(360,90,560,520,k.lin(0,90,0,610,'#fff6cc','#ffd27a'),{alpha:.72});
    }},
    {z:1120,draw:()=>{
      // Courtroom rear mahogany double doors swinging violently open
      k.rect(-100,-40,490,760,'#4c2812',{stroke:INK,width:4});
      k.rect(890,-40,490,760,'#4c2812',{stroke:INK,width:4});
      k.rect(370,-40,540,130,'#3b1f0e',{stroke:INK,width:4});
      // Left swinging door leaf
      k.layer({x:390,y:360,sx:mix(1,.22,doorOpen)},()=>{
        k.rect(0,-270,250,550,'#7b4520',{stroke:INK,width:5});
        k.rr(24,-230,200,210,8,null,{stroke:GOLD,width:3});
        k.rr(24,20,200,210,8,null,{stroke:GOLD,width:3});
      });
      // Right swinging door leaf
      k.layer({x:890,y:360,sx:mix(1,.22,doorOpen)},()=>{
        k.rect(-250,-270,250,550,'#7b4520',{stroke:INK,width:5});
        k.rr(-224,-230,200,210,8,null,{stroke:GOLD,width:3});
        k.rr(-224,20,200,210,8,null,{stroke:GOLD,width:3});
      });
    }},
    {z:mix(1060,720,u),draw:()=>{
      // Both choppers blasting forward and fanning out through the burst doors!
      const b1=Math.sin(k.t*34)*4,b2=Math.cos(k.t*31)*4;
      judgeOnBike(k,'jm',mix(530,360,u),mix(555,630,u),mix(.78,1.16,u),{flip:true,wheelSpin:spin,headlight:1,exhaust:1,color:'#b81d38',bounce:b1});
      judgeOnBike(k,'jk',mix(750,920,u),mix(555,630,u),mix(.78,1.16,u),{flip:false,wheelSpin:spin,headlight:1,exhaust:1,color:'#1d4fb8',bounce:b2});
    }}
  ]);
  // Twin blinding headlight flares as they fan out through the doors
  k.flare(mix(470,250,u),mix(460,500,u),{color:'#fff2a6',alpha:.65,width:720});
  k.flare(mix(810,1030,u),mix(460,500,u),{color:'#a8d8ff',alpha:.6,width:720});
  courtLook(k,{vig:.4});
}

// 26.0–30.5s: SHOWSTOPPER PART 2 — Whip pan into side-tracking roar down the courtroom aisle.
function aisleRoarScene(k){
  const u=k.p(26.0,30.5,'linear');
  const spin=k.t*34;
  k.stage3d({x:mix(560,740,u),y:360,z:0,lens:1000,shake:5.5},[
    {z:1300,draw:()=>{
      k.layer({x:640,y:360,scale:1.35},()=>k.layer({x:-640,y:-360},()=>courtRoomBg(k,{warm:.35})));
    }},
    {z:1100,draw:()=>{
      // Gallery spectators / litigants ducking slightly as choppers roar past
      k.actor('linda',260,575,.85,{motion:'nervous',emotion:'nervous'});
      k.actor('gord',410,580,.85,{motion:'hands-up',emotion:'nervous'});
      k.actor('bailiff',640,565,.85,{motion:'idle',emotion:'deadpan'});
      k.actor('vance',870,575,.85,{motion:'nervous',emotion:'nervous',flip:true});
      k.actor('voss',1020,580,.85,{motion:'concerned',emotion:'nervous',flip:true});
    }},
    {z:920,draw:()=>{
      // Speed streaks across the courtroom
      for(let i=0;i<10;i++){
        const lx=((1400-(k.t*1100+i*180)%1600));
        const ly=250+rnd(i,9)*360;
        k.line([[lx,ly],[lx+160,ly]],'#ffffff',{alpha:.24},4);
      }
      // Lead chopper: Judge Violent M roaring left-to-right, Judge Shaggy K right behind
      const x1=mix(140,1090,u);
      const x2=mix(-170,760,u);
      judgeOnBike(k,'jm',x1,635,1.06,{wheelSpin:spin,headlight:1,exhaust:1,color:'#b81d38',bounce:Math.sin(k.t*38)*5});
      judgeOnBike(k,'jk',x2,655,1.06,{wheelSpin:spin+1.2,headlight:1,exhaust:1,color:'#1d4fb8',bounce:Math.cos(k.t*36)*5});
      flyingPapers(k,26.0,12);
    }}
  ]);
  courtLook(k,{vig:.42});
}

function aisleRoar(k){
  k.whip(26.15,doorsBurst,aisleRoarScene,{dur:.34,dir:1});
}

// 30.5–34.5s: SHOWSTOPPER PART 3 — Diagonal split-screen close-ups of both painted judges riding deadpan.
function chopperSplit(k){
  const bounce1=Math.sin(k.t*36)*5,bounce2=Math.cos(k.t*34)*5;
  k.bg(INK);
  k.split([
    {pts:[[0,0],[670,0],[610,720],[0,720]],draw:()=>{
      k.cam({zoom:push(k,30.5,34.5,1.04,1.14),shake:4.5},()=>{
        courtRoomBg(k,{zoom:1.3,x:480});
        // Speed lines
        for(let i=0;i<8;i++){
          const ly=80+i*80,lx=700-((k.t*900+i*140)%900);
          k.line([[lx,ly],[lx+180,ly]],'#ffd27a',3,{alpha:.32});
        }
        judgeActor(k,'jm',320,860+bounce1,1.72,{motion:'present',emotion:'deadpan',shadow:false});
        // Foreground handlebars & chrome mirror
        k.line([[110,640],[190,465],[310,480]],'#dce4ec',10);
        k.line([[530,640],[450,465],[330,480]],'#dce4ec',10);
        k.rr(165,455,48,22,8,'#18191e',{stroke:INK,width:3});
        k.rr(425,455,48,22,8,'#18191e',{stroke:INK,width:3});
      });
      k.flare(510,560,{color:'#fff2a6',alpha:.42,width:450});
    }},
    {pts:[[670,0],[1280,0],[1280,720],[610,720]],draw:()=>{
      k.cam({zoom:push(k,30.5,34.5,1.04,1.14),shake:4.5},()=>{
        courtRoomBg(k,{zoom:1.3,x:800});
        for(let i=0;i<8;i++){
          const ly=90+i*80,lx=600+((k.t*900+i*140)%900);
          k.line([[lx,ly],[lx-180,ly]],'#8fc8ff',3,{alpha:.32});
        }
        judgeActor(k,'jk',960,860+bounce2,1.72,{motion:'present',emotion:'deadpan',flip:true,shadow:false});
        k.line([[750,640],[830,465],[950,480]],'#dce4ec',10);
        k.line([[1170,640],[1090,465],[970,480]],'#dce4ec',10);
        k.rr(805,455,48,22,8,'#18191e',{stroke:INK,width:3});
        k.rr(1065,455,48,22,8,'#18191e',{stroke:INK,width:3});
      });
      k.flare(770,560,{color:'#a8d8ff',alpha:.42,width:450});
    }}
  ],{gap:10,color:GOLD});
  courtLook(k,{vig:.36});
}

// 34.5–39.0s: SHOWSTOPPER PART 4 — Whip pan into skid-parking both choppers behind the bench!
function skidParkScene(k){
  const u=k.p(34.5,37.4,'expoOut');
  const stopped=k.t>=37.4;
  const spin=stopped?0:k.t*28*(1-u);
  const shake=k.t<37.5?mix(8,0,u):0;

  k.cam({zoom:push(k,34.5,39.0,1.0,1.06),shake},()=>{
    courtRoomBg(k);
    courtBench(k,355,405,570,175);
    gavelBlock(k,640,383,.5);
    gavel(k,640,381,.52,.85);

    // Both choppers fishtail-skidding right up beside the bench in full view!
    const x1=mix(60,315,u),x2=mix(1220,965,u);
    const tilt1=stopped?0:mix(-12,0,u),tilt2=stopped?0:mix(12,0,u);
    k.layer({x:x1,y:585,rot:tilt1},()=>{
      judgeOnBike(k,'jm',0,0,.9,{wheelSpin:spin,headlight:stopped?.15:1,exhaust:stopped?.18:1,color:'#b81d38'});
    });
    k.layer({x:x2,y:585,rot:tilt2},()=>{
      judgeOnBike(k,'jk',0,0,.9,{flip:true,wheelSpin:spin,headlight:stopped?.15:1,exhaust:stopped?.18:1,color:'#1d4fb8'});
    });

    // Tire smoke clouds rising around the rear tires as they brake hard
    const smokeFade=1-k.p(37.2,39.0,'linear');
    if(smokeFade>0){
      for(let i=0;i<10;i++){
        const side=i<5?190+i*42:890+(i-5)*42;
        const sy=565-k.p(35.0,39.0,'linear')*48+(i%2)*14;
        k.circle(side,sy,24+rnd(i,2)*22,'#dce2ea',{alpha:.46*smokeFade});
      }
    }
  });
  courtLook(k);
}

function skidPark(k){
  k.whip(34.65,chopperSplit,skidParkScene,{dur:.34,dir:-1});
}

// 39.0–44.9s: Dismount, adjust judicial robes, sit behind the bench, and SLAM the gavel.
function dismountGavel(k){
  const step=k.p(39.0,40.8,'inOut');
  const slam=k.t>=42.1;
  const gSwing=slam?1:k.t>=41.7?ease.inOut(clamp((k.t-41.7)/.4)):0.15;
  const jolt=k.on(42.1,42.4)?11*(1-(k.t-42.1)/.3):0;

  k.cam({zoom:push(k,39.0,44.9,1.02,1.12),shake:jolt},()=>{
    courtRoomBg(k,{zoom:1.08});
    // Parked choppers resting quietly behind them on kickstands
    motorcycle(k,235,540,.76,{wheelSpin:0,headlight:0,exhaust:0,color:'#b81d38'});
    motorcycle(k,1045,540,.76,{flip:true,wheelSpin:0,headlight:0,exhaust:0,color:'#1d4fb8'});

    // Both judges step cleanly into their center seats and straighten robes
    const jmX=mix(445,515,step),jkX=mix(835,765,step);
    const seatY=mix(625,655,step);
    judgeActor(k,'jm',jmX,seatY,1.12,{motion:slam?'present':'idle',emotion:'deadpan',shadow:false});
    judgeActor(k,'jk',jkX,seatY,1.12,{motion:'idle',emotion:'deadpan',flip:true,shadow:false});

    courtBench(k,280,425,720,210);
    gavelBlock(k,640,403,.58);
    gavel(k,640,401,.62,gSwing);
    legalPad(k,455,406,.9,{rot:-4});
    legalPad(k,825,406,.9,{rot:5});
  });
  courtLook(k);
}

// 44.9–49.3s: Straight courtroom procedure begins — Bailiff swears in Plaintiff & Defendant.
function swearIn(k){
  k.cam({zoom:push(k,44.9,49.3,1.0,1.06)},()=>{
    courtRoomBg(k,{zoom:1.06});
    courtBench(k,380,385,520,150);
    k.actor('bailiff',640,655,1.18,{motion:'present',emotion:'deadpan'});
    // Gord & Voss standing with right hands raised
    k.actor('gord',265,695,1.2,{motion:'hands-up',emotion:'warm'});
    k.actor('voss',1015,695,1.2,{motion:'hands-up',emotion:'deadpan',flip:true});
    counselTable(k,90,570,330,170,'PLAINTIFF');
    counselTable(k,860,570,330,170,'DEFENSE');
  });
  courtLook(k);
}

// 49.3–54.1s: Two-shot of Plaintiff Gord Halvorsen & Defendant Sterling Voss answering the oath.
function oathReply(k){
  k.bg(INK);
  k.split([
    {pts:[[0,0],[640,0],[640,720],[0,720]],draw:()=>{
      k.cam({zoom:push(k,49.3,54.1,1.02,1.08)},()=>{
        courtRoomBg(k,{zoom:1.25,x:480});
        k.actor('gord',320,865,1.72,{motion:'hands-up',emotion:'warm',shadow:false});
        counselTable(k,-20,565,680,190,'PLAINTIFF · G. HALVORSEN');
      });
    }},
    {pts:[[640,0],[1280,0],[1280,720],[640,720]],draw:()=>{
      k.cam({zoom:push(k,49.3,54.1,1.02,1.08)},()=>{
        courtRoomBg(k,{zoom:1.25,x:800});
        k.actor('voss',960,865,1.72,{motion:'idle',emotion:'deadpan',flip:true,shadow:false});
        counselTable(k,620,565,680,190,'DEFENDANT · S. VOSS');
      });
    }}
  ],{gap:8,color:GOLD});
  courtLook(k);
}

// 54.1–59.5s: Over-bench two-shot of the two painted judges reviewing Docket #409-B.
function benchDocket(k){
  k.cam({zoom:push(k,54.1,59.5,1.02,1.09)},()=>{
    courtRoomBg(k,{zoom:1.15,y:340});
    judgeActor(k,'jm',475,785,1.45,{motion:'present',emotion:'deadpan',shadow:false});
    judgeActor(k,'jk',805,785,1.45,{motion:'think',emotion:'deadpan',flip:true,shadow:false});
    courtBench(k,180,455,920,275,'');
    gavelBlock(k,640,432,.6);
    gavel(k,640,430,.62,.9);
    legalPad(k,430,436,1.05,{rot:-5});
    legalPad(k,850,436,1.05,{rot:6});
  });
  k.nameCard('HON. VIOLENT M & HON. SHAGGY K','Presiding Judges · Small Claims',54.4,58.8,{x:70,y:495,color:GOLD});
  courtLook(k);
}

// 59.5–64.8s: stage3d parallax shot featuring Exhibit A (wrecked MulchMaster 3000) & Judge Shaggy K.
function exhibitIntro(k){
  const u=k.p(59.5,64.8,'inOut');
  k.stage3d({x:mix(600,670,u),y:360,z:mix(0,55,u),lens:1000,focus:1000},[
    {z:1320,draw:()=>{
      k.layer({x:640,y:360,scale:1.35},()=>k.layer({x:-640,y:-360},()=>courtRoomBg(k)));
    }},
    {z:1120,draw:()=>{
      judgeActor(k,'jm',740,665,1.08,{motion:'idle',emotion:'deadpan',shadow:false});
      judgeActor(k,'jk',960,665,1.08,{motion:'present',emotion:'deadpan',flip:true,shadow:false});
      courtBench(k,560,425,620,210);
    }},
    {z:840,draw:()=>{
      lawnmowerExhibit(k,330,520,1.18,{broken:true});
    }}
  ]);
  courtLook(k);
}

// 64.8–69.4s: Voss sighs -> Judge Violent M enforces strict courtroom decorum.
function noSighing(k){
  if(k.t<66.3){
    // Brief reaction close-up on Voss sighing impatiently
    k.cam({zoom:push(k,64.8,66.3,1.05,1.12)},()=>{
      courtRoomBg(k,{zoom:1.3,x:820});
      k.actor('voss',640,970,2.05,{motion:'shrug',emotion:'exhausted',flip:true,shadow:false});
      counselTable(k,260,575,760,180,'DEFENDANT · S. VOSS');
    });
    courtLook(k);
    return;
  }
  // Stern close-up on Judge Violent M behind the bench
  k.cam({zoom:push(k,66.3,69.4,1.06,1.14)},()=>{
    courtRoomBg(k,{zoom:1.25,x:560,y:330});
    judgeActor(k,'jm',640,910,1.88,{motion:'point-left',emotion:'deadpan',shadow:false});
    courtBench(k,140,490,1000,240,'HON. VIOLENT M');
    gavelBlock(k,915,468,.62);
    gavel(k,915,466,.65,.9);
  });
  courtLook(k);
}

// 69.4–74.0s: Wide courtroom establishing shot as Judge Shaggy K invites Plaintiff's opening.
function courtWideOpen(k){
  k.cam({zoom:push(k,69.4,74.0,1.0,1.05)},()=>{
    courtRoomBg(k);
    judgeActor(k,'jm',560,575,.86,{motion:'idle',emotion:'deadpan',shadow:false});
    judgeActor(k,'jk',720,575,.86,{motion:'present',emotion:'deadpan',flip:true,shadow:false});
    courtBench(k,385,395,510,165);
    gavelBlock(k,640,375,.45);
    gavel(k,640,373,.48,.9);
    // Exhibit A cart in center well (above subtitle bar)
    lawnmowerExhibit(k,640,565,.58,{broken:true});
    // Plaintiff side
    k.actor('linda',165,675,1.06,{motion:'idle',emotion:'confident'});
    k.actor('gord',305,685,1.04,{motion:'idle',emotion:'warm'});
    counselTable(k,65,560,340,175,'PLAINTIFF');
    // Defense side
    k.actor('vance',975,675,1.06,{motion:'idle',emotion:'confident',flip:true});
    k.actor('voss',1115,685,1.04,{motion:'idle',emotion:'deadpan',flip:true});
    counselTable(k,875,560,340,175,'DEFENSE');
  });
  courtLook(k);
}

// 74.0–79.6s: Medium-close on Atty. Linda Park giving Plaintiff's crisp opening statement.
function lindaOpen1(k){
  k.cam({zoom:push(k,74.0,79.6,1.02,1.09)},()=>{
    courtRoomBg(k,{zoom:1.2,x:460});
    k.actor('gord',865,830,1.52,{motion:'idle',emotion:'warm',shadow:false});
    k.actor('linda',465,880,1.76,{motion:'present',emotion:'confident',shadow:false});
    counselTable(k,140,565,980,185,'PLAINTIFF COUNSEL');
    legalPad(k,590,552,1.0,{rot:-3});
  });
  k.nameCard('ATTY. LINDA PARK','Counsel for Plaintiff',74.3,78.6,{x:70,y:490,color:GOLD});
  courtLook(k);
}

// 79.6–85.2s: Atty. Linda Park beside Exhibit A (the wrecked MulchMaster 3000).
function lindaExhibit(k){
  const u=k.p(79.6,85.2,'inOut');
  k.stage3d({x:mix(620,660,u),y:360,z:mix(0,45,u),lens:1000},[
    {z:1280,draw:()=>{
      k.layer({x:640,y:360,scale:1.32},()=>k.layer({x:-640,y:-360},()=>courtRoomBg(k)));
    }},
    {z:1040,draw:()=>{
      k.actor('linda',435,765,1.42,{motion:'present',emotion:'confident'});
    }},
    {z:920,draw:()=>{
      lawnmowerExhibit(k,810,535,1.18,{broken:true});
    }}
  ]);
  courtLook(k);
}

// 85.2–89.8s: Two-shot behind the bench — both painted judges taking calm notes.
function judgesNotes(k){
  k.cam({zoom:push(k,85.2,89.8,1.04,1.1)},()=>{
    courtRoomBg(k,{zoom:1.18,y:345});
    judgeActor(k,'jm',470,795,1.48,{motion:'present',emotion:'deadpan',shadow:false});
    judgeActor(k,'jk',810,795,1.48,{motion:'think',emotion:'deadpan',flip:true,shadow:false});
    courtBench(k,180,455,920,275);
    legalPad(k,465,436,1.1,{rot:-6});
    legalPad(k,815,436,1.1,{rot:5});
    gavelBlock(k,640,432,.58);
    gavel(k,640,430,.6,.9);
  });
  courtLook(k);
}

// 89.8–93.3s: Close-up on Linda Park referencing Exhibits B and C.
function lindaReceipts(k){
  k.cam({zoom:push(k,89.8,93.3,1.04,1.1)},()=>{
    courtRoomBg(k,{zoom:1.25,x:480});
    k.actor('linda',560,925,1.92,{motion:'present',emotion:'confident',shadow:false});
    // Crisp evidence folders held up on the right
    k.layer({x:840,y:445,rot:6},()=>{
      k.rr(-65,-85,130,170,6,'#e8d5a8',{stroke:INK,width:3.5});
      k.rr(-58,-95,55,18,4,GOLD,{stroke:INK,width:2.5});
      k.text('EX. B / C',0,-10,{size:20,font:'Anton',weight:400,fill:INK,quiet:true,small:true});
      k.text('RECEIPTS',0,18,{size:15,font:'Inter',weight:800,fill:CRIMSON,quiet:true,small:true});
    });
    counselTable(k,120,575,960,180);
  });
  courtLook(k);
}

// 93.3–97.4s: Over-bench medium shot of Judge Shaggy K turning to Defense counsel.
function benchToDefense(k){
  k.cam({zoom:push(k,93.3,97.4,1.04,1.1)},()=>{
    courtRoomBg(k,{zoom:1.22,x:710,y:335});
    judgeActor(k,'jk',640,865,1.72,{motion:'present',emotion:'deadpan',flip:true,shadow:false});
    courtBench(k,160,470,960,260,'HON. SHAGGY K');
    legalPad(k,420,450,1.05,{rot:4});
  });
  courtLook(k);
}

// 97.4–103.2s: Medium-close on Atty. Vance Vellum giving Defense's polite opening statement.
function vanceOpen1(k){
  k.cam({zoom:push(k,97.4,103.2,1.02,1.09)},()=>{
    courtRoomBg(k,{zoom:1.2,x:820});
    k.actor('voss',415,830,1.52,{motion:'idle',emotion:'deadpan',flip:true,shadow:false});
    k.actor('vance',815,880,1.76,{motion:'present',emotion:'confident',flip:true,shadow:false});
    counselTable(k,160,565,980,185,'DEFENSE COUNSEL');
    legalPad(k,690,552,1.0,{rot:4});
  });
  k.nameCard('ATTY. VANCE VELLUM','Counsel for Defense',97.7,102.0,{x:70,y:490,color:GOLD});
  courtLook(k);
}

// 103.2–108.7s: Closer shot on Atty. Vance Vellum arguing pre-existing deck fracture.
function vanceClose(k){
  k.cam({zoom:push(k,103.2,108.7,1.04,1.12)},()=>{
    courtRoomBg(k,{zoom:1.3,x:840});
    k.actor('vance',640,945,1.98,{motion:'present',emotion:'confident',flip:true,shadow:false});
    counselTable(k,180,575,920,180);
  });
  courtLook(k);
}

// 108.7–114.0s: Gord shakes his head -> Judge Shaggy K taps gavel and keeps order.
function gordReaction(k){
  if(k.t<110.8){
    k.bg(INK);
    k.split([
      {pts:[[0,0],[640,0],[640,720],[0,720]],draw:()=>{
        courtRoomBg(k,{zoom:1.28,x:480});
        k.actor('gord',320,895,1.8,{motion:'concerned',emotion:'nervous',shadow:false});
        counselTable(k,-20,570,680,180,'PLAINTIFF');
      }},
      {pts:[[640,0],[1280,0],[1280,720],[640,720]],draw:()=>{
        courtRoomBg(k,{zoom:1.28,x:800});
        k.actor('voss',960,895,1.8,{motion:'idle',emotion:'confident',flip:true,shadow:false});
        counselTable(k,620,570,680,180,'DEFENSE');
      }}
    ],{gap:8,color:GOLD});
    courtLook(k);
    return;
  }
  const tap=k.t>=110.95;
  const gSw=tap?1:ease.inOut(clamp((k.t-110.8)/.15));
  const jolt=k.on(110.95,111.2)?8*(1-(k.t-110.95)/.25):0;
  k.cam({zoom:push(k,110.8,114.0,1.04,1.1),shake:jolt},()=>{
    courtRoomBg(k,{zoom:1.22,x:680,y:340});
    judgeActor(k,'jk',640,870,1.76,{motion:'present',emotion:'deadpan',flip:true,shadow:false});
    courtBench(k,160,475,960,255,'HON. SHAGGY K');
    gavelBlock(k,380,453,.6);
    gavel(k,380,451,.64,gSw);
  });
  courtLook(k);
}

// 114.0–120.0s: Clean Chapter 1 ending — Judge Violent M calls Plaintiff's first witness.
function callWitness(k){
  const tap=k.t>=119.1;
  const gSw=tap?1:k.t>=118.75?ease.inOut(clamp((k.t-118.75)/.35)):0.25;
  const jolt=k.on(119.1,119.35)?9*(1-(k.t-119.1)/.25):0;

  k.cam({zoom:push(k,114.0,120.0,1.02,1.1),shake:jolt},()=>{
    courtRoomBg(k,{zoom:1.12,y:335});
    // Parked choppers subtly visible in the background behind the bench
    motorcycle(k,225,535,.68,{wheelSpin:0,headlight:0,exhaust:0,color:'#b81d38'});
    motorcycle(k,1055,535,.68,{flip:true,wheelSpin:0,headlight:0,exhaust:0,color:'#1d4fb8'});

    judgeActor(k,'jm',485,780,1.46,{motion:'present',emotion:'deadpan',shadow:false});
    judgeActor(k,'jk',795,780,1.46,{motion:'idle',emotion:'deadpan',flip:true,shadow:false});
    courtBench(k,210,450,860,275);
    gavelBlock(k,640,428,.6);
    gavel(k,640,426,.64,gSw);
    legalPad(k,435,432,1.0,{rot:-4});
    legalPad(k,845,432,1.0,{rot:4});
  });
  courtLook(k);
}

const SHOTS=[
  [0,coldOpen],
  [4.2,titleSeq],
  [14.0,bailiffCall],
  [18.0,courtRises],
  [22.2,doorsBurst],
  [26.0,aisleRoar],
  [30.5,chopperSplit],
  [34.5,skidPark],
  [39.0,dismountGavel],
  [44.9,swearIn],
  [49.3,oathReply],
  [54.1,benchDocket],
  [59.5,exhibitIntro],
  [64.8,noSighing],
  [69.4,courtWideOpen],
  [74.0,lindaOpen1],
  [79.6,lindaExhibit],
  [85.2,judgesNotes],
  [89.8,lindaReceipts],
  [93.3,benchToDefense],
  [97.4,vanceOpen1],
  [103.2,vanceClose],
  [108.7,gordReaction],
  [114.0,callWitness]
];

export default defineFilm({
  id:'painted-bench-ch01',
  title:'COURT OF THE PAINTED BENCH — PART 1: ALL RISE',
  tagline:'Two painted judges. Two choppers. One small-claims docket.',
  seconds:120,
  cast:CAST,
  lines:[
    {from:14.2,to:17.6,who:'bailiff',text:'All rise! Department Nine is now in session.'},
    {from:17.8,to:22.1,who:'bailiff',text:'The Honorable Violent M and the Honorable Shaggy K presiding.'},
    {from:42.2,to:44.9,who:'jm',text:'Court is in session. Be seated.'},
    {from:45.1,to:49.2,who:'bailiff',text:'Raise your right hands. Do you swear to tell the whole truth?'},
    {from:49.4,to:51.3,who:'gord',text:'I do, Your Honors.'},
    {from:51.5,to:53.9,who:'voss',text:"I do. Let's make this quick."},
    {from:54.3,to:59.3,who:'jm',text:'Docket 409-B: Halvorsen versus Voss. Small claims for $1,450.'},
    {from:59.6,to:64.6,who:'jk',text:'One borrowed MulchMaster 3000 lawnmower, returned in three pieces.'},
    {from:65.0,to:69.2,who:'jm',text:'No sighing at my bench, Mr. Voss. Keep your posture square.'},
    {from:69.6,to:73.8,who:'jk',text:'Ms. Park, opening statement for the Plaintiff. Keep it brief.'},
    {from:74.2,to:79.4,who:'linda',text:'Thank you, Your Honors. On May fourth, my client lent a mint MulchMaster 3000.'},
    {from:79.7,to:85.0,who:'linda',text:'Two days later, it came back with a bent axle, duct tape, and gravel in the blade.'},
    {from:85.4,to:89.6,who:'jm',text:'Noted. You have the repair invoice and original receipt, Counselor?'},
    {from:89.9,to:93.1,who:'linda',text:'Both filed as Exhibits B and C, Your Honor.'},
    {from:93.5,to:97.2,who:'jk',text:'Very tidy. Mr. Vellum, opening statement for the Defense.'},
    {from:97.6,to:103.0,who:'vance',text:'Thank you, Your Honors. Mr. Voss borrowed that mower to trim an ordinary lawn.'},
    {from:103.3,to:108.5,who:'vance',text:'The MulchMaster 3000 had a pre-existing deck fracture. My client owes nothing.'},
    {from:108.9,to:113.8,who:'jk',text:'Stop shaking your head, Mr. Halvorsen. We rule on receipts, not eyebrows.'},
    {from:114.2,to:119.2,who:'jm',text:'Opening statements are concluded. Ms. Park, call your first witness.'}
  ],
  draw(k){
    k.captionStyle={y:654,size:30,bg:'#0d1628eb',fill:PAPER,accent:GOLD};
    let shot=SHOTS[0][1];
    for(const [at,fn] of SHOTS)if(k.t>=at)shot=fn;
    shot(k);
  },
  sound(s){
    // 0–14.2s: Syndicated Judge-TV brass fanfare + gavel slams
    s.music(COURT_THEME,{from:0,to:14.2,gain:.42});
    s.bed('amb_office',0,14.2,.15);
    s.q('commercial_whoosh_in',4.1,{gain:.35});
    gavelSlam(s,4.6,{gain:.52});
    gavelSlam(s,5.8,{gain:.52});
    gavelSlam(s,7.0,{gain:.56});
    s.q('commercial_whoosh_in',10.75,{gain:.3});

    // 14–22.2s: Bailiff call & courtroom rising
    s.bed('amb_banquet_hall',14.0,44.0,.22);
    s.music(COURT_BED,{from:14.0,to:21.9,gain:.24});
    s.q('chair_scrape',18.2,{gain:.28,pan:-.4});
    s.q('chair_scrape',18.6,{gain:.28,pan:.4});
    motorRev(s,20.8,{gain:.28});

    // 22.2–44s: Chopper entrance showstopper
    s.music(COURT_THEME,{from:22.2,to:41.6,gain:.44});
    s.q('door_slam',22.2,{gain:.55});
    s.q('crowd_gasp',22.4,{gain:.45});
    motorRev(s,22.3,{gain:.5,pan:-.4});
    motorRev(s,23.6,{gain:.48,pan:.4});
    s.q('whoosh_fast',25.95,{gain:.35});
    motorRev(s,26.1,{gain:.52,pan:-.5});
    motorRev(s,28.1,{gain:.5,pan:.5});
    motorRev(s,30.6,{gain:.48,pan:-.4});
    motorRev(s,32.5,{gain:.48,pan:.4});
    s.q('whoosh_fast',34.45,{gain:.35});
    motorRev(s,34.6,{gain:.48,pan:0});
    motorRev(s,36.2,{gain:.4,pan:0});
    s.q('impact_thud',37.2,{gain:.42});
    s.q('crowd_gasp',37.4,{gain:.32});
    s.q('paper_rustle',39.8,{gain:.3});
    gavelSlam(s,42.1,{gain:.58});

    // 43–120s: Straight, dry Judge-Judy courtroom procedure
    s.bed('amb_office',43.0,120.0,.24);
    s.bed('amb_banquet_hall',43.0,120.0,.12);
    s.music(COURT_BED,{from:43.8,to:114.0,gain:.22});
    s.music(COURT_THEME,{from:114.0,to:120.0,gain:.32});
    s.q('chair_scrape',44.9,{gain:.25});
    s.q('paper_rustle',54.2,{gain:.35});
    s.q('paper_rustle',59.6,{gain:.28});
    s.q('chair_scrape',65.0,{gain:.22});
    s.q('paper_rustle',74.0,{gain:.3});
    s.q('paper_rustle',85.4,{gain:.28});
    s.q('paper_rustle',89.9,{gain:.34});
    s.q('paper_rustle',97.5,{gain:.3});
    gavelSlam(s,110.95,{gain:.44});
    gavelSlam(s,119.1,{gain:.5});
  }
});
