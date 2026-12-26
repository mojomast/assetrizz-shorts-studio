// COURT OF THE PAINTED BENCH — PART 4: CONTEMPT OF MIRACLES (120s, minutes 6:00–8:00).
// Browser-safe: no @napi-rs/canvas or node: imports.
import {defineFilm,clamp,mix,rnd,ease,W,H} from '../cine.mjs';
import {place} from '../../assets/index.mjs';
import {
  CAST,INK,PAPER,GOLD,NAVY,CRIMSON,FAY_RED,FAY_CYAN,
  courtRoomBg,hallwayBg,judgeActor,courtBench,gavelBlock,gavel,
  fayGlowBottle,chainsaw,lawnmowerExhibit,tvOverlay,
  COURT_BED,RAGE_THEME,gavelSlam,sodaChug,chainsawRev
} from './painted-bench-art.mjs';

const push=(k,from,to,a,b)=>mix(a,b,k.p(from,to,'linear'));

// Daytime courtroom TV framing & optional crimson rage atmosphere.
function courtLook(k,{rage=0,vig=.38,bars=0}={}){
  if(rage>0){
    const pulse=.75+.25*Math.sin(k.t*12);
    k.rect(0,0,W,H,CRIMSON,{alpha:.22*clamp(rage)*pulse});
    k.vignette(mix(vig,.78,clamp(rage)),'110,8,20');
  }else{
    k.vignette(vig);
  }
  if(bars)k.letterbox(bars);
  tvOverlay(k,{caseTitle:'HALVORSEN v. VOSS',docket:'DOCKET #409-B',live:true});
}

// Counsel podium / table helper.
function counselTable(k,x,y,w,h,label=''){
  k.rect(x,y,w,h,k.lin(0,y,0,y+h,'#6d3d1c','#34190a'),{stroke:INK,width:4});
  k.rr(x-10,y-14,w+20,18,4,'#8c5126',{stroke:INK,width:3.5});
  if(label){
    k.rr(x+w/2-76,y+16,152,26,4,NAVY,{stroke:GOLD,width:2});
    k.text(label,x+w/2,y+34,{size:14,font:'Inter',weight:800,fill:GOLD,quiet:true,small:true});
  }
}

// Flying papers when the bench gets slammed or Vance sprints.
function flyingPapers(k,x0,y0,u,seed=1,count=7){
  if(u<=0||u>=1)return;
  for(let i=0;i<count;i++){
    const a=(rnd(i,seed)-.5)*2.4-Math.PI/2;
    const spd=180+rnd(i,seed+2)*340;
    const px=x0+Math.cos(a)*spd*u;
    const py=y0+Math.sin(a)*spd*u+190*u*u;
    const rot=rnd(i,seed+4)*360+u*320*(i%2?1:-1);
    k.layer({x:px,y:py,rot,alpha:clamp((1-u)*2)},()=>{
      k.rr(-18,-24,36,48,2,PAPER,{stroke:INK,width:2});
      k.line([[-10,-12],[10,-12]],'#777',2);
      k.line([[-10,-2],[8,-2]],'#777',2);
      k.line([[-10,8],[10,8]],'#777',2);
    });
  }
}

// Neon-red Fay-Glow spray droplets flying across the frame.
function faySpray(k,x0,y0,intensity=1,seed=9){
  if(intensity<=0)return;
  const n=Math.round(16*intensity);
  for(let i=0;i<n;i++){
    const u=((k.t*2.9+rnd(i,seed))%1);
    const a=(rnd(i,seed+1)-.5)*2.6-Math.PI/2;
    const dist=30+u*(260+rnd(i,seed+2)*260)*intensity;
    const px=x0+Math.cos(a)*dist;
    const py=y0+Math.sin(a)*dist+130*u*u;
    const r=4+rnd(i,seed+3)*11*(1-u*.45);
    k.circle(px,py,r,i%3===0?'#ffd6e0':FAY_RED,{alpha:(1-u)*.85});
  }
}

// Comic speed lines for the chainsaw chase.
function speedLines(k,dir=1,alpha=.45){
  const step=Math.floor(k.t*24);
  for(let i=0;i<16;i++){
    const y=40+rnd(i,step%5+1)*600;
    const x=((rnd(i,step%5+7)*1280+k.t*1600*dir)%1480)-100;
    const len=110+rnd(i,3)*220;
    k.line([[x,y],[x+len,y]],i%3?PAPER:FAY_RED,2+rnd(i,4)*3,{alpha});
  }
}

// Grand mahogany courtroom double doors with brass handles and EXIT sign.
function doubleDoors(k,cx,floorY,openL=0,openR=0){
  const dw=170,dh=390,topY=floorY-dh;
  // Dark hallway opening revealed behind doors
  k.rect(cx-dw,topY,dw*2,dh,'#0c101b');
  k.layer({clip:[cx-dw,topY,dw*2,dh]},()=>{
    k.rect(cx-dw,topY,dw*2,dh,k.lin(cx,topY,cx,floorY,'#1d2740','#090c14'));
    k.circle(cx,topY+90,180,k.rad(cx,topY+90,180,'#fff0c255','#fff0c200'));
  });
  // Door casing
  k.rr(cx-dw-22,topY-24,dw*2+44,dh+24,6,null,{stroke:'#4b2810',width:22});
  k.rr(cx-dw-22,topY-24,dw*2+44,dh+24,6,null,{stroke:INK,width:4});
  // Glowing red EXIT sign above doors
  k.rr(cx-68,topY-86,136,44,6,'#181216',{stroke:GOLD,width:3});
  k.rr(cx-60,topY-78,120,28,4,'#38060d');
  k.text('EXIT',cx,topY-56,{size:24,font:'Anton',weight:400,fill:'#ff3648',quiet:true,small:true,tracking:4});
  // Left & right door leaves swinging inward (foreshortened by cos)
  const leaf=(side,open)=>{
    const w=Math.max(16,dw*Math.cos(clamp(open)*1.38));
    const x=side<0?cx-dw:cx+dw-w;
    k.rect(x,topY,w,dh,k.lin(x,topY,x+w,topY,side<0?'#6a3818':'#4f270e',side<0?'#4f270e':'#6a3818'),{stroke:INK,width:4});
    if(w>48){
      k.rr(x+14,topY+24,w-28,150,4,null,{stroke:'#a96b33',width:3,alpha:.7});
      k.rr(x+14,topY+198,w-28,162,4,null,{stroke:'#a96b33',width:3,alpha:.7});
      // Brass push bar & handle
      const hx=side<0?x+w-22:x+22;
      k.rr(hx-5,topY+188,10,56,4,GOLD,{stroke:INK,width:2});
    }
  };
  leaf(-1,openL);
  leaf(1,openR);
}

// ============================================================================
// SHOTS (0s – 120s)
// ============================================================================

// 0–5s: Wide courtroom establishing shot — calm, normal closing statements.
function shotWideOpen(k){
  k.cam({zoom:push(k,0,5,1.0,1.04)},()=>{
    courtRoomBg(k,{warm:.30});
    judgeActor(k,'jm',535,515,.92,{motion:'idle',emotion:'deadpan',angry:0});
    judgeActor(k,'jk',745,515,.92,{motion:'idle',emotion:'warm',angry:0});
    courtBench(k,375,380,530,170);
    gavelBlock(k,640,368,.38);gavel(k,640,366,.42,.85);
    k.actor('bailiff',1195,590,.92,{motion:'arms-folded',emotion:'deadpan',flip:true});
    lawnmowerExhibit(k,435,575,.72,{broken:true});
    k.actor('linda',245,675,1.05,{motion:'present',emotion:'confident'});
    k.actor('gord',120,660,.96,{motion:'idle',emotion:'nervous'});
    counselTable(k,60,575,260,115,'PLAINTIFF');
    k.actor('vance',985,675,1.05,{motion:'arms-folded',emotion:'confident',flip:true});
    k.actor('voss',1110,665,.96,{motion:'idle',emotion:'confident',flip:true});
    counselTable(k,930,575,260,115,'DEFENSE');
  });
  courtLook(k);
}

// 5–10.5s: Medium close-up — Atty. Linda Park beside Exhibit A.
function shotLindaClosing(k){
  k.cam({zoom:push(k,5,10.5,1.02,1.09),x:640,y:360},()=>{
    courtRoomBg(k,{zoom:1.18,x:520,y:380,warm:.32});
    lawnmowerExhibit(k,915,610,1.05,{broken:true});
    k.actor('linda',455,895,1.72,{motion:'present',emotion:'confident',from:5});
    counselTable(k,180,595,470,150,'PLAINTIFF');
  });
  courtLook(k);
}

// 10.5–15.5s: Two-shot — Both Judges calmly listening, nodding professionally.
function shotJudgesListen(k){
  const nod=Math.sin(k.t*2.4)*2.5;
  k.cam({zoom:push(k,10.5,15.5,1.02,1.07)},()=>{
    courtRoomBg(k,{zoom:1.25,y:250,warm:.30});
    judgeActor(k,'jm',475,850,1.62,{motion:'think',emotion:'deadpan',rot:nod*.4,angry:0});
    judgeActor(k,'jk',805,850,1.62,{motion:'idle',emotion:'warm',rot:-nod*.4,angry:0});
    courtBench(k,170,510,940,250);
    gavelBlock(k,640,496,.52);gavel(k,640,494,.58,.95);
  });
  courtLook(k);
}

// 15.5–20s: Medium — Judge Shaggy K compliments Linda's itemized closing.
function shotShaggyThanks(k){
  k.cam({zoom:push(k,15.5,20,1.04,1.11),x:660,y:355},()=>{
    courtRoomBg(k,{zoom:1.35,x:700,y:235,warm:.30});
    judgeActor(k,'jm',360,870,1.68,{motion:'idle',emotion:'deadpan',angry:0});
    judgeActor(k,'jk',760,880,1.76,{motion:'present',emotion:'warm',angry:0,from:15.5});
    courtBench(k,120,520,1040,240);
  });
  courtLook(k);
}

// 20–25s: Wide-medium — Judge Violent M invites Defense Counsel; Vance rises.
function shotVanceRises(k){
  const rise=k.p(21.2,23.2,'out');
  k.cam({zoom:push(k,20,25,1.0,1.06)},()=>{
    courtRoomBg(k,{warm:.30});
    judgeActor(k,'jm',470,515,.92,{motion:'present',emotion:'deadpan',angry:0,from:20});
    judgeActor(k,'jk',660,515,.92,{motion:'idle',emotion:'warm',angry:0});
    courtBench(k,330,380,470,165);
    k.actor('vance',935,mix(745,695,rise),1.28,{motion:rise>.7?'present':'idle',emotion:'confident',flip:true});
    k.actor('voss',1120,700,1.12,{motion:'idle',emotion:'confident',flip:true});
    counselTable(k,830,585,380,145,'DEFENSE');
  });
  courtLook(k);
}

// 25–30.5s: Slow push-in — Vance Vellum smugly lecturing on "basic physics."
function shotVanceLecture(k){
  k.cam({zoom:push(k,25,30.5,1.03,1.12),rot:1.5},()=>{
    courtRoomBg(k,{zoom:1.22,x:760,y:370,warm:.28});
    k.actor('vance',650,910,1.78,{motion:'present',emotion:'confident',flip:true,from:25});
    counselTable(k,420,605,520,145,'DEFENSE');
  });
  courtLook(k);
}

// 30.5–35.5s: Cutaway — Gord frowns, Linda takes notes, Voss smirks.
function shotLitigantsCutaway(k){
  k.cam({zoom:push(k,30.5,35.5,1.01,1.06)},()=>{
    courtRoomBg(k,{zoom:1.12,y:390,warm:.30});
    k.actor('gord',265,860,1.58,{motion:'concerned',emotion:'nervous'});
    k.actor('linda',525,865,1.62,{motion:'think',emotion:'deadpan'});
    counselTable(k,120,570,510,160,'PLAINTIFF');
    k.actor('voss',1010,860,1.58,{motion:'arms-folded',emotion:'confident',flip:true});
    counselTable(k,840,570,350,160,'DEFENSE');
  });
  courtLook(k);
}

// 35.5–40s: Medium — Vance gestures dismissively at Exhibit A.
function shotVanceDismisses(k){
  k.cam({zoom:push(k,35.5,40,1.04,1.11),rot:-1.5},()=>{
    courtRoomBg(k,{zoom:1.2,x:600,y:375,warm:.26});
    lawnmowerExhibit(k,365,615,1.0,{broken:true});
    k.actor('vance',835,900,1.74,{motion:'point-left',emotion:'confident',flip:true,from:35.5});
  });
  courtLook(k);
}

// 40–45.6s: Close-up — Vance drops the trigger line ("like magnets"). Music dies at 44s!
function shotTriggerPart1(k){
  const chill=k.p(43.8,45.6,'inOut');
  k.cam({zoom:push(k,40,45.6,1.05,1.16),rot:mix(0,3,chill)},()=>{
    courtRoomBg(k,{zoom:1.35,x:740,y:340,warm:mix(.28,0,chill)});
    k.actor('vance',640,1040,2.15,{motion:'present',emotion:'confident',flip:true,from:40});
  });
  if(chill>0)k.grade('cold',chill*.45);
  courtLook(k,{vig:mix(.38,.62,chill)});
}

// 45.6–50.5s: Tight Dutch-tilt close-up — Vance finishes mocking magnets.
function shotTriggerPart2(k){
  k.cam({zoom:push(k,45.6,50.5,1.12,1.22),rot:5},()=>{
    courtRoomBg(k,{zoom:1.45,x:760,y:330,warm:0});
    k.actor('vance',640,1150,2.45,{motion:'shrug',emotion:'confident',flip:true,from:45.6});
  });
  k.grade('cold',.5);
  courtLook(k,{vig:.68});
}

// 50.5–54.5s: SHOWSTOPPER DOLLY ZOOM (k.vertigo) on Judge Violent M!
function shotVertigoRage(k){
  const u=k.p(50.5,54.3,'inOut');
  const v=k.vertigo(u,{subject:1000,from:1220,to:370});
  k.stage3d({x:640,y:360,...v,shake:u*4.5},[
    {z:1950,draw:()=>{
      k.layer({x:640,y:360,scale:3.0},()=>k.layer({x:-640,y:-360},()=>{
        place(k,'set.courtroom',640,720);
        k.layer({x:640,y:152},()=>{
          k.circle(0,0,54,'#2b1a10',{stroke:GOLD,width:5});
          k.circle(0,0,42,'#162238',{stroke:GOLD,width:2});
          k.star(0,0,22,CRIMSON,{stroke:GOLD,width:2});
        });
      }));
    }},
    {z:1320,draw:()=>{
      judgeActor(k,'jk',1030,860,1.45,{motion:'concerned',emotion:'nervous',angry:0});
    }},
    {z:1000,draw:()=>{
      judgeActor(k,'jm',640,1040,2.15,{motion:'idle',emotion:'deadpan',angry:mix(0,.88,u),shadow:false});
      courtBench(k,140,565,1000,220,'HON. VIOLENT M');
    }}
  ]);
  k.grade('horror',u*.55);
  courtLook(k,{rage:u*.45,vig:.72,bars:2.1});
}

// 54.5–58.5s: Tight two-shot on bench — Shaggy K whispers urgent warning.
function shotShaggyWhispers(k){
  k.cam({zoom:push(k,54.5,58.5,1.06,1.12),rot:-2},()=>{
    courtRoomBg(k,{zoom:1.3,y:235,warm:.05});
    judgeActor(k,'jm',440,895,1.76,{motion:'idle',emotion:'deadpan',angry:.88});
    judgeActor(k,'jk',820,895,1.76,{motion:'concerned',emotion:'nervous',angry:0,from:54.5});
    courtBench(k,130,520,1020,240);
  });
  k.grade('cold',.35);
  courtLook(k,{rage:.28,vig:.6});
}

// 58.5–64s: Medium close-up — Vance obliviously doubles down on electron domains.
function shotVanceDoubleDown(k){
  const kick=k.p(59.8,61.0,'out');
  k.cam({zoom:push(k,58.5,64,1.06,1.16),rot:-3,shake:kick*3},()=>{
    courtRoomBg(k,{zoom:1.3,x:760,y:350,warm:0});
    k.actor('vance',640,965,1.95,{motion:'present',emotion:'excited',flip:true,from:58.5});
    counselTable(k,380,610,540,145,'DEFENSE');
  });
  courtLook(k,{rage:kick*.25,vig:.55});
}

// 64–68.5s: Horrified courtroom reaction cutaway while Vance keeps talking.
function shotCourtHorror(k){
  k.cam({zoom:push(k,64,68.5,1.02,1.08),shake:3.5},()=>{
    courtRoomBg(k,{zoom:1.15,y:380,warm:0});
    k.actor('gord',175,830,1.45,{motion:'hands-up',emotion:'nervous'});
    k.actor('linda',415,840,1.52,{motion:'concerned',emotion:'nervous'});
    k.actor('bailiff',740,830,1.5,{motion:'concerned',emotion:'nervous',flip:true});
    k.actor('voss',1065,835,1.48,{motion:'nervous',emotion:'nervous',flip:true});
    counselTable(k,60,575,460,150,'PLAINTIFF');
    counselTable(k,890,575,330,150,'DEFENSE');
  });
  courtLook(k,{rage:.42,vig:.62});
}

// 68.5–74s: Extreme close-up — Judge Violent M turns full crimson with throbbing vein!
function shotViolentMRage(k){
  const u=k.p(68.5,73.5,'in');
  k.cam({zoom:push(k,68.5,74,1.08,1.26),rot:mix(0,-4,u),shake:mix(4,12,u)},()=>{
    courtRoomBg(k,{zoom:1.5,y:280,warm:0});
    k.rays(640,340,'#ff1a3a',{count:18,speed:.12,r:950,alpha:.22+.18*u});
    judgeActor(k,'jm',640,1170,2.52,{motion:'idle',emotion:'deadpan',angry:1,shadow:false});
  });
  courtLook(k,{rage:.78+.22*u,vig:.75,bars:2.1});
}

// 74–78.5s: Bench slam + yanking the 2-liter neon-red Fay-Glow from under the bench!
function shotBenchSlam(k){
  const slamJolt=k.on(74.2,74.8)?20*(1-(k.t-74.2)/.6):3;
  const pull=k.p(75.1,76.4,'back');
  const papersU=k.p(74.2,76.2,'linear');
  k.cam({zoom:push(k,74,78.5,1.02,1.1),shake:slamJolt},()=>{
    courtRoomBg(k,{zoom:1.22,y:245,warm:0});
    judgeActor(k,'jm',500,845,1.65,{motion:k.t<75.1?'hands-up':'carry',emotion:'deadpan',angry:1});
    judgeActor(k,'jk',840,855,1.62,{motion:'hands-up',emotion:'nervous',angry:0});
    courtBench(k,160,515,960,245);
    // Bouncing gavel from the bench slam
    const bounce=k.on(74.2,75.0)?Math.abs(Math.sin((k.t-74.2)*18))*55*(1-(k.t-74.2)/.8):0;
    gavelBlock(k,640,500,.52);
    gavel(k,640,498-bounce,.58,k.t>74.2?1:.2);
    // Fay-Glow bottle yanked up from under the bench
    if(pull>0){
      fayGlowBottle(k,575,mix(680,495,pull),1.05,{tilt:mix(-24,14,pull),fizz:pull>.6?.95:0});
    }
    flyingPapers(k,520,490,papersU,4,8);
  });
  if(k.on(74.2,74.55))k.burst(520,500,74.2,{color:GOLD,count:14,r0:25,r1:180,dur:.35,width:7});
  courtLook(k,{rage:.72,vig:.68});
}

// 78.5–84.5s: SHOWSTOPPER — Furious Fay-Glow Chug #1 with neon-red foam spray!
function shotChugOne(k){
  const glug=Math.sin(k.t*16)*6;
  k.cam({zoom:push(k,78.5,84.5,1.08,1.18),rot:-5,shake:6.5},()=>{
    courtRoomBg(k,{zoom:1.42,x:580,y:220,warm:0});
    k.rays(640,320,FAY_RED,{count:16,speed:.16,r:900,alpha:.26});
    judgeActor(k,'jm',565,1105,2.30,{motion:'carry',emotion:'deadpan',angry:1,rot:-13+glug*.35,shadow:false});
    // Tilted 2-liter Fay-Glow cap aimed right into Violent M's mouth
    fayGlowBottle(k,755,248+glug,1.35,{tilt:-116+glug*.8,fizz:1.25});
    faySpray(k,585,320,1.25,11);
    courtBench(k,80,550,1120,220);
  });
  courtLook(k,{rage:.88,vig:.74});
}

// 84.5–89s: Split-screen horror — Bailiff Marchetti & Atty. Linda Park (with Gord ducking)!
function shotSplitHorror(k){
  const s0=(1-ease.expoOut(clamp((k.t-84.5)/.35)))*720;
  const s1=(1-ease.expoOut(clamp((k.t-84.75)/.35)))*720;
  k.bg(INK);
  k.split([
    {pts:[[0,0],[680,0],[600,720],[0,720]],draw:()=>k.layer({y:-s0},()=>{
      courtRoomBg(k,{zoom:1.3,x:960,y:360,warm:0});
      k.actor('bailiff',320,975,2.05,{motion:'hands-up',emotion:'nervous',flip:true,from:84.5});
      faySpray(k,520,240,.65,21);
    })},
    {pts:[[680,0],[1280,0],[1280,720],[600,720]],draw:()=>k.layer({y:s1},()=>{
      courtRoomBg(k,{zoom:1.3,x:320,y:360,warm:0});
      lawnmowerExhibit(k,1050,620,.82,{broken:true});
      k.actor('gord',1085,735,1.25,{motion:'nervous',emotion:'nervous'});
      k.actor('linda',875,975,2.02,{motion:'concerned',emotion:'nervous',from:84.5});
      faySpray(k,680,260,.65,29);
    })}
  ],{gap:10,color:INK});
  courtLook(k,{rage:.62,vig:.64});
}

// 89–96s: Dual-Bottle Chug Frenzy — Bottle #1 tossed, Bottle #2 chugged faster!
function shotChugTwo(k){
  const tossU=k.p(89.0,90.4,'out');
  const chugU=k.p(90.0,91.0,'back');
  const glug=Math.sin(k.t*22)*8;
  k.cam({zoom:push(k,89,96,1.04,1.16),rot:4,shake:9.5},()=>{
    courtRoomBg(k,{zoom:1.3,y:230,warm:0});
    k.rays(540,320,FAY_RED,{count:20,speed:-.2,r:960,alpha:.3});
    // Shaggy K ducking low behind the bench
    judgeActor(k,'jk',920,955,1.56,{motion:'hands-up',emotion:'nervous',angry:0});
    judgeActor(k,'jm',530,1010,2.05,{motion:'carry',emotion:'deadpan',angry:1,rot:-15+glug*.35,shadow:false});
    // Empty first bottle spinning off to the left
    if(tossU<1){
      fayGlowBottle(k,mix(460,-120,tossU),mix(360,120,tossU)+180*tossU*tossU,1.15,{tilt:-70-tossU*420,fizz:.3});
    }
    // Second bottle yanked up and chugged furiously (cap aimed right at mouth)
    if(chugU>0){
      fayGlowBottle(k,mix(500,720,chugU),mix(640,238,chugU)+glug,1.32,{tilt:mix(15,-118,chugU)+glug*.7,fizz:1.5});
      faySpray(k,555,315,1.55,37);
    }
    courtBench(k,100,525,1080,240);
  });
  courtLook(k,{rage:.94,vig:.76});
}

// 96–103s: THE SENTENCE — Wipes red foam, bellows "DEATH BY CHAINSAW!"
function shotSentence(k){
  const stampHit=k.t>=101.2;
  const stampU=k.p(101.2,101.55,'expoOut');
  const slamShake=k.on(101.2,101.8)?18*(1-(k.t-101.2)/.6):5;
  k.cam({zoom:push(k,96,103,1.06,1.22),rot:-2.5,shake:slamShake},()=>{
    courtRoomBg(k,{zoom:1.45,y:215,warm:0});
    k.rays(640,320,CRIMSON,{count:16,speed:.1,r:960,alpha:.28});
    judgeActor(k,'jm',640,1075,2.28,{motion:k.t>98.5?'point-left':'present',emotion:'deadpan',angry:1,shadow:false,from:96});
    // Neon-red soda foam droplets left on Violent M's facepaint & bench
    for(const [dx,dy,r] of [[-28,18,6],[32,12,7],[16,34,5],[-14,42,6],[44,28,4]]){
      k.circle(640+dx,296+dy,r,FAY_RED,{alpha:.82});
    }
    courtBench(k,100,535,1080,235);
    fayGlowBottle(k,260,520,.82,{tilt:78,fizz:.2});
  });
  // Bold verdict stamp at top-center-left (clears face, captions, and top-right TV bug!)
  if(stampHit){
    k.layer({x:510,y:96,rot:-2.5,scale:mix(2.4,1,stampU),alpha:stampU},()=>{
      k.rr(-295,-38,590,70,10,'#16060b',{stroke:FAY_RED,width:6});
      k.text('CONTEMPT OF MIRACLES',0,14,{size:46,font:'Anton',weight:400,fill:GOLD,stroke:INK,width:5,tracking:2,max:550});
    });
  }
  courtLook(k,{rage:.95,vig:.78});
}

// 103–107.5s: THE CHAINSAW REVEAL — Yellow gas chainsaw revving + terrified Vance!
function shotChainsawReveal(k){
  const pull=k.p(103.0,104.0,'back');
  k.cam({zoom:push(k,103,107.5,1.02,1.12),shake:8},()=>{
    courtRoomBg(k,{zoom:1.2,y:255,warm:0});
    judgeActor(k,'jm',440,835,1.62,{motion:'carry',emotion:'deadpan',angry:1});
    courtBench(k,120,505,640,240,'HON. VIOLENT M');
    // Revving yellow chainsaw hoisted high
    chainsaw(k,mix(420,515,pull),mix(580,425,pull),1.45,{rev:1});
    if(k.t>103.4)k.flare(640,390,{color:'#ffd23f',alpha:.45,width:540});
    // Terrified Vance on the right recoiling
    k.actor('vance',1045,860,1.62,{motion:'hands-up',emotion:'nervous',flip:true,from:103.2});
  });
  courtLook(k,{rage:.92,vig:.72});
}

// 107.5–111.5s: VAULTING THE BENCH — Violent M leaps over the mahogany rail with ghosts trail!
function shotBenchVault(k){
  const vaultU=k.p(107.8,109.6,'inOut');
  const landShake=k.on(109.5,110.2)?18*(1-(k.t-109.5)/.7):6;
  const runU=k.p(109.6,111.5,'linear');
  k.cam({zoom:push(k,107.5,111.5,1.0,1.07),shake:landShake},()=>{
    courtRoomBg(k,{warm:0});
    judgeActor(k,'jk',580,505,.94,{motion:'hands-up',emotion:'nervous',angry:0});
    courtBench(k,160,395,520,165);
    // Vance bolting right in panic
    const vx=mix(880,1360,k.p(107.7,111.3,'in'));
    const vbob=Math.abs(Math.sin(k.t*18))*16;
    k.actor('vance',vx,685-vbob,1.18,{motion:'walk',emotion:'nervous',flip:false});
    flyingPapers(k,900,520,k.p(107.9,110.4,'linear'),17,7);
    // Violent M vaulting over the bench and charging with motion ghosts!
    const drawJM=k2=>{
      const u1=k2.p(107.8,109.6,'inOut');
      const u2=k2.p(109.6,111.5,'linear');
      const arc=Math.sin(u1*Math.PI)*215;
      const jx=u1<1?mix(340,680,u1):mix(680,1040,u2);
      const jy=u1<1?mix(515,690,u1)-arc:690-Math.abs(Math.sin(k2.t*16))*14;
      const jrot=u1<1?mix(0,22,Math.sin(u1*Math.PI)):10;
      judgeActor(k2,'jm',jx,jy,1.18,{motion:'walk',emotion:'deadpan',angry:1,rot:jrot,shadow:u1>=1});
      chainsaw(k2,jx+48,jy-185,1.08,{rev:1});
    };
    k.ghosts(drawJM,{count:3,gap:.07,fade:.52});
  });
  if(k.on(109.5,109.95))k.burst(680,680,109.5,{color:PAPER,count:12,r0:20,r1:140,dur:.4,width:6});
  courtLook(k,{rage:.9,vig:.7});
}

// 111.5–115.5s: COURTROOM AISLE SPRINT — Side-tracking chase with ghosts & speed lines!
function shotAisleSprint(k){
  const u=k.p(111.5,115.5,'linear');
  k.cam({zoom:1.06,shake:9},()=>{
    courtRoomBg(k,{zoom:1.25,x:mix(540,760,u),y:390,warm:0});
    speedLines(k,-1,.48);
    // Bailiff & Linda leaping back in the background
    k.actor('bailiff',220-u*90,625,1.0,{motion:'hands-up',emotion:'nervous'});
    k.actor('linda',1050-u*120,625,1.0,{motion:'hands-up',emotion:'nervous',flip:true});
    // Both runners with motion ghost trails
    const drawChase=k2=>{
      const q=k2.p(111.5,115.5,'linear');
      const vx=mix(560,1180,q);
      const vbob=Math.abs(Math.sin(k2.t*22))*20;
      k2.actor('vance',vx,700-vbob,1.32,{motion:'walk',emotion:'nervous',rot:12});
      const jx=mix(140,860,q);
      const jbob=Math.abs(Math.sin(k2.t*20+1))*18;
      judgeActor(k2,'jm',jx,705-jbob,1.35,{motion:'walk',emotion:'deadpan',angry:1,rot:14});
      chainsaw(k2,jx+62,705-jbob-215,1.25,{rev:1});
    };
    k.ghosts(drawChase,{count:3,gap:.065,fade:.52});
    flyingPapers(k,mix(520,1080,u),460,(k.t*1.2)%1,43,6);
  });
  courtLook(k,{rage:.92,vig:.72});
}

// 115.5–120s: DOUBLE DOORS EXIT — Vance & Violent M burst out off-screen, doors slam, hard cut!
function shotDoubleDoorsExit(k){
  const vU=k.p(115.5,117.1,'in');
  const jU=k.p(116.5,118.4,'in');
  // Doors burst open as Vance hits them (116.5s), stay wide as Violent M bursts through (117.8s), then swing back shut!
  const openAmt=k.keys([
    [115.5,0],
    [116.3,0],
    [116.75,1,'expoOut'],
    [118.1,1],
    [119.25,.08,'bounce'],
    [120,.08]
  ]);
  const doorShake=(k.on(116.5,117.0)?14:0)+(k.on(117.7,118.2)?12:0)+(k.on(119.1,119.6)?16:4);
  k.cam({zoom:push(k,115.5,119.6,1.0,1.09),shake:doorShake},()=>{
    hallwayBg(k,{zoom:1.12,y:360});
    k.rect(-80,-80,W+160,H+160,'#2b160c',{alpha:.42});
    // Wood wainscoting & floor
    k.rect(-80,585,W+160,220,k.lin(0,585,0,720,'#5d3518','#2a1408'));
    k.line([[-80,585],[W+80,585]],GOLD,4);
    doubleDoors(k,640,590,openAmt,openAmt*.94);
    // Vance sprinting straight through the double doors and vanishing off-screen!
    if(k.t<117.15){
      const vs=mix(1.38,.72,vU);
      const vx=mix(260,640,vU);
      const vy=mix(715,590,vU)-Math.abs(Math.sin(k.t*24))*18;
      k.actor('vance',vx,vy,vs,{motion:'float-flail',emotion:'nervous',alpha:clamp((117.1-k.t)*4)});
    }
    // Judge Violent M charging right through the doors after him with ghosts trail!
    if(k.t<118.45){
      const drawJM=k2=>{
        const q=k2.p(116.5,118.4,'in');
        const js=mix(1.48,.74,q);
        const jx=mix(180,640,q);
        const jy=mix(735,590,q)-Math.abs(Math.sin(k2.t*21))*16;
        const a=clamp((118.4-k2.t)*3.5);
        k2.layer({alpha:a},()=>{
          judgeActor(k2,'jm',jx,jy,js,{motion:'walk',emotion:'deadpan',angry:1,rot:10});
          chainsaw(k2,jx+46*js,jy-195*js,1.18*js,{rev:1});
        });
      };
      k.ghosts(drawJM,{count:3,gap:.065,fade:.5});
    }
    // Loose legal papers fluttering to the floor after they vanish
    flyingPapers(k,640,470,k.p(116.6,119.5,'linear'),55,9);
  });
  if(k.on(116.5,116.95))k.burst(640,420,116.5,{color:GOLD,count:14,r0:30,r1:190,dur:.4,width:6});
  courtLook(k,{rage:.85,vig:.74});
  // Hard cut to black at 119.65–120s
  k.fade(119.65,119.95,{out:true,color:'#000'});
}

// ============================================================================
// FILM DEFINITION
// ============================================================================

const SHOTS=[
  [0,shotWideOpen],
  [5,shotLindaClosing],
  [10.5,shotJudgesListen],
  [15.5,shotShaggyThanks],
  [20,shotVanceRises],
  [25,shotVanceLecture],
  [30.5,shotLitigantsCutaway],
  [35.5,shotVanceDismisses],
  [40,shotTriggerPart1],
  [45.6,shotTriggerPart2],
  [50.5,shotVertigoRage],
  [54.5,shotShaggyWhispers],
  [58.5,shotVanceDoubleDown],
  [64,shotCourtHorror],
  [68.5,shotViolentMRage],
  [74,shotBenchSlam],
  [78.5,shotChugOne],
  [84.5,shotSplitHorror],
  [89,shotChugTwo],
  [96,shotSentence],
  [103,shotChainsawReveal],
  [107.5,shotBenchVault],
  [111.5,shotAisleSprint],
  [115.5,shotDoubleDoorsExit]
];

export default defineFilm({
  id:'painted-bench-ch04',
  title:'COURT OF THE PAINTED BENCH — PART 4: CONTEMPT OF MIRACLES',
  tagline:'Never mock magnetism in Department Nine.',
  seconds:120,
  cast:CAST,
  lines:[
    {from:0.5,to:4.6,who:'linda',text:'Your Honors, the repair invoice is plain as day.'},
    {from:5.2,to:10.2,who:'linda',text:'Mr. Voss borrowed a working MulchMaster and returned a pile of scrap.'},
    {from:10.8,to:15.2,who:'linda',text:'We ask only for $1,450 in documented damages. Plaintiff rests.'},
    {from:15.8,to:19.6,who:'jk',text:'Clear, itemized, no theatrics. Thank you, Counselor.'},
    {from:20.4,to:24.8,who:'jm',text:'Defense Counsel, you have two minutes for closing.'},
    {from:25.4,to:30.2,who:'vance',text:'Thank you, Your Honors. Let us apply basic physics and common sense.'},
    {from:30.8,to:35.2,who:'vance',text:'Grass grows, blades dull, and cheap steel fatigues under load.'},
    {from:35.8,to:39.8,who:'vance',text:'Plaintiff treats a snapped shaft like some supernatural event.'},
    {from:40.2,to:45.4,who:'vance',text:"There's no mystery to a mower blade, Your Honors. It's mundane engineering — like magnets."},
    {from:45.8,to:50.2,who:'vance',text:'Nobody with a functioning brain thinks magnets are a miracle.'},
    {from:54.6,to:58.3,who:'jk',text:'Oh no. Counselor, walk that back right now.'},
    {from:58.6,to:63.6,who:'vance',text:"They're just aligned iron electron domains, Your Honor! Fifth-grade science!"},
    {from:64.0,to:68.2,who:'vance',text:'Nothing magical about them! Read a textbook!'},
    {from:68.8,to:73.6,who:'jm',text:'Electron domains... You dare disrespect the miracle of magnetism?!'},
    {from:74.4,to:78.3,who:'jk',text:"Bailiff! Clear the front row! He's reaching for the Red Pop!"},
    {from:84.7,to:88.8,who:'bailiff',text:"That's a full two-liter! He didn't even pause to breathe!"},
    {from:89.4,to:93.4,who:'linda',text:'Is... is this still an admissible small-claims hearing?!'},
    {from:96.2,to:102.8,who:'jm',text:'Counselor Vance Vellum, this court finds you in contempt of miracles and sentences you to DEATH BY CHAINSAW!'},
    {from:103.4,to:107.2,who:'vance',text:"Wait— there's no statutory basis for a— AAAAAAH!"},
    {from:112.0,to:115.3,who:'jk',text:'Court is in a brief chainsaw recess! Stay seated!'}
  ],
  draw(k){
    k.captionStyle={y:652,size:30,bg:'#0e1320e0',fill:PAPER,accent:GOLD};
    // Whip pan right into the courtroom aisle chase at 111.5s
    if(k.on(111.32,111.68)){
      k.whip(111.5,shotBenchVault,shotAisleSprint,{dur:.36,dir:1,dist:1400});
      return;
    }
    let shot=SHOTS[0][1];
    for(const [at,fn] of SHOTS)if(k.t>=at)shot=fn;
    shot(k);
  },
  sound(s){
    // Act 1: Normal daytime courtroom bed (0–44s), drops dead on "like magnets"
    s.music(COURT_BED,{from:0,to:44.0,gain:.42,fadeIn:.2,fadeOut:.05});
    s.bed('amb_office',0,44.0,.18);
    s.q('paper_rustle',5.1,{gain:.28});
    s.q('chair_scrape',21.2,{gain:.32,pan:.35});
    s.q('paper_rustle',31.0,{gain:.22,pan:-.3});

    // Act 2: DEAD SILENCE in music (44–60s) — tense room tone + dramatic stabs
    s.bed('amb_office',44.0,60.0,.24,{fadeIn:.05,fadeOut:.2});
    s.bed('station_offair_hum',44.2,59.8,.16,{fadeIn:.2,fadeOut:.2});
    s.q('crowd_gasp',44.1,{gain:.5});
    s.q('sub_drop',45.6,{gain:.42});
    s.q('crowd_gasp',50.5,{gain:.55});
    s.q('reverse_swell',50.7,{gain:.48});
    s.q('music_suspense_stab',51.8,{gain:.52});
    s.q('sub_drop',54.2,{gain:.45});
    s.q('chair_scrape',56.0,{gain:.28,pan:-.2});

    // Act 3–5: RAGE_THEME kicks in at 60s and drives through the climax (60–120s)
    s.music(RAGE_THEME,{from:60.0,to:120.0,gain:.50,fadeIn:.15,fadeOut:.25});
    s.q('impact_boom',60.0,{gain:.45});
    s.q('crowd_gasp',64.2,{gain:.45});
    s.q('music_suspense_stab',68.6,{gain:.45});
    s.q('sub_drop',71.8,{gain:.42});

    // Act 4: Bench slam + furious dual Fay-Glow chugging (74–96s)
    gavelSlam(s,74.2,{gain:.6});
    s.q('impact_boom',74.2,{gain:.52});
    s.q('paper_rustle',74.4,{gain:.4});
    sodaChug(s,78.6,{gain:.55});
    sodaChug(s,81.8,{gain:.55});
    s.q('crowd_gasp',84.6,{gain:.48});
    s.q('whoosh_fast',89.1,{gain:.38,pan:-.5});
    sodaChug(s,90.0,{gain:.58});
    sodaChug(s,93.0,{gain:.58});

    // Act 5: Sentence, chainsaw reveal, bench vault, chase & double-doors exit (96–120s)
    s.q('impact_boom',101.2,{gain:.58});
    s.q('crowd_gasp',101.4,{gain:.52});
    chainsawRev(s,103.3,{gain:.56,dur:3.6,pan:-.2});
    s.q('whoosh_slow',107.8,{gain:.42});
    chainsawRev(s,107.8,{gain:.54,dur:3.4,pan:0});
    s.q('impact_boom',109.5,{gain:.52});
    s.q('whoosh_fast',111.5,{gain:.48});
    chainsawRev(s,111.6,{gain:.56,dur:3.8,pan:0});
    for(let t=111.8;t<116.2;t+=.34){
      s.q('footstep_gravel',t,{gain:.36,rate:1.35,pan:mix(-.4,.4,(t-111.8)/4.4)});
    }
    chainsawRev(s,115.8,{gain:.58,dur:3.9,pan:.35});
    s.q('impact_boom',116.5,{gain:.5});
    s.q('door_slam',116.55,{gain:.52,pan:.1});
    s.q('impact_thud',117.7,{gain:.46});
    s.q('door_slam',119.2,{gain:.62});
    s.q('impact_boom',119.25,{gain:.45});
  }
});
