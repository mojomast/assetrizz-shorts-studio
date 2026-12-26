// HONK COURT: a sweaty courtroom drama. Kyle said bread was fine. The jury is geese.
import {defineFilm,clamp,mix,rnd,ease} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import {goose,headAt,loaf,wig,gavel,block,fan,sweat,haze,panel,jury} from './honk-court-art.mjs';

const INK='#22150e',PAPER='#f2e6c8',RED='#8c2b1c';
const person=id=>{const a=asset(id);return {name:a.name,rig:a.rig}};

// ---- light ---------------------------------------------------------------
// The house look: tobacco-gold, fan shadow sweeping the room, grain, 2:1 bars.
function stuffy(k,{shade=.16,bars=2,vig=.72,gold=.62}={}){
  k.grade('golden',gold);
  if(shade)k.layer({alpha:shade,blend:'multiply'},()=>fan(k,640,120,2.6,1.9,'#3a1800'));
  k.vignette(vig);k.grain(.15);if(bars)k.letterbox(bars);
}
const push=(k,from,to,a,b)=>mix(a,b,k.p(from,to,'linear'));
// Extreme close-up of an actor's face with sweat. Face centre lands at (x,y).
function face(k,who,s,{x=640,y=330,emotion='nervous',motion='idle',wet=1,rot=0,flip=false}={}){
  k.actor(who,x,y+345*s,s,{emotion,motion,shadow:false,flip,rot});
  if(wet)sweat(k,x,y-4*s,25*s,{n:Math.round(9*wet),seed:who==='k'?3:11});
}
const wall=(k,id,{zoom=1,x=640,y=360,rot=0}={})=>k.cam({x,y,zoom,rot},()=>place(k,id,640,720));

// ---- shots ---------------------------------------------------------------
function confession(k){
  const z=push(k,0,3.6,1,1.16);
  k.cam({zoom:z,rot:-5},()=>{wall(k,'set.noir-window-light');face(k,'k',5.4,{y:345,emotion:k.t<2.2?'warm':'nervous',motion:k.t>2.2?'think':'idle'})});
  stuffy(k,{shade:.25,vig:.85});haze(k,2.5);
}
function jurySnap(k){
  const hit=k.t>4.05,u=k.p(4.05,4.35,'expoOut');
  k.cam({y:370,zoom:hit?mix(.98,1.12,u):1.04,shake:k.on(4.05,4.6)?14:0},()=>{
    wall(k,'set.law-library-shelves',{zoom:1.2});
    jury(k,{y:565,turned:n=>k.t>3.75+rnd(n,3)*.25,look:hit?'honk':'calm'});
  });
  stuffy(k,{shade:.1});
  if(hit)k.text('HONK',1020,190,{size:150*u,font:'Anton',weight:400,fill:PAPER,stroke:INK,width:14,rot:8,quiet:true});
}
// Title: three gavel blows, one word each, on three slabs.
function title(k){
  const t=k.t-6.6,hits=[.35,1.15,1.95];
  const n=hits.filter(h=>t>=h).length,jolt=hits.reduce((a,h)=>a+(t>=h&&t<h+.3?22*(1-(t-h)/.3):0),0);
  k.cam({shake:jolt,zoom:push(k,6.6,11.4,1.02,1.1)},()=>{
    wall(k,'set.marble-column-hall');k.rect(-80,-80,1440,880,'#2a0e06',{alpha:.55});
    const word=(w,x,y,size,h,fill,rot)=>{if(t<h)return;const u=ease.expoOut(clamp((t-h)/.3));
      k.layer({x,y,scale:mix(2.4,1,u),rot},()=>{for(let i=10;i>0;i--)k.text(w,i*1.8,i*1.8,{size,font:'Anton',weight:400,fill:'#3b1608',quiet:true,tracking:6});
        k.text(w,0,0,{size,font:'Anton',weight:400,fill,stroke:INK,width:7,tracking:6,quiet:true})})};
    word('HONK',455,330,220,hits[0],PAPER,-4);word('COURT',830,510,200,hits[1],'#e8b63f',-4);
    if(t>hits[2]){k.layer({x:640,y:600,sx:k.p(8.55,8.85,'back')},()=>{k.rect(-430,-30,860,52,RED,{stroke:INK,width:4});k.text('THE FLOCK  v.  KYLE, WHO SAID "FINE"',0,8,{size:31,font:'Cardo',fill:PAPER,quiet:true})})}
    const next=hits.find(h=>t<h)??9,last=[...hits].reverse().find(h=>t>=h);
    const sw=last!=null&&t-last<.25?1:clamp(1-(next-t)/.16);
    block(k,1050,230,1);gavel(k,1050,228,1.1,sw);
  });
  stuffy(k,{shade:.2,bars:2.39});
}
// The room: crane down past the fan to the Honourable Justice.
function courtWide(k){
  const u=k.p(11.4,15,'inOut'),talk=k.on(13,16.8),slam=k.on(12.4,12.65);
  k.stage3d({x:640,y:mix(150,360,u),z:mix(0,90,u),lens:1000,aperture:14,focus:1000},[
    {z:1000,draw:()=>{
      k.rect(-200,-400,1680,420,k.lin(0,-260,0,0,'#2a180e','#8a5a34'));place(k,'set.courtroom',640,720);
      goose(k,540,555,.46,{open:talk?.35+.35*Math.abs(Math.sin(k.t*13)):0,lid:.8});
      const [hx,hy]=headAt(540,555,.46);wig(k,hx,hy,.46);
      panel(k,425,420,430,160,'JUSTICE GOOSE');
      block(k,790,398,.45);gavel(k,790,396,.5,slam?1:k.on(12.1,12.4)?0:.6);
      k.actor('m',190,690,1,{motion:'nervous',emotion:'nervous'});k.actor('k',330,700,1,{motion:k.t>14?'wave':'idle',emotion:'warm'});
      panel(k,90,600,330,140);
      for(let i=0;i<4;i++)goose(k,1010+i*72,600-(i%2)*22,.24,{flip:true,head:[0,Math.sin(k.t*3+i)*5]});
      panel(k,875,565,360,120);
    }},
    {z:520,draw:()=>fan(k,640,mix(150,20,u),.62,2.4)}
  ]);
  stuffy(k,{shade:.12});
}
// Split dioptre: the defence enormous and sharp in the foreground, the jury sharp behind.
function diopter(k){
  const d=k.p(17,22,'inOut');
  k.cam({zoom:1.02+.05*d,rot:2},()=>{
    wall(k,'set.law-library-shelves',{zoom:1.2});
    jury(k,{x:900,y:540,s:.66,look:'calm',turned:()=>true});
    face(k,'m',4.3,{x:mix(290,340,d),y:330,emotion:'confident',motion:'present',wet:1.2});
  });
  k.rect(652,0,7,720,'#ffffff',{alpha:.12});
  stuffy(k);haze(k,1.5);
}
function mediumOpinions(k){
  k.cam({zoom:push(k,22,25,1.08,1.15),rot:-7},()=>{
    wall(k,'set.marble-column-hall');
    k.actor('m',350,1010,2.1,{motion:'concerned',emotion:'nervous',flip:false});
    k.actor('k',900,1010,2.1,{motion:'present',emotion:'excited',from:22});
    sweat(k,350,285,55,{n:6,seed:11});
    panel(k,-40,610,1360,200);
  });
  stuffy(k);
}
// Exhibit A: rack focus from the loaf to the man who tasted it.
function exhibit(k){
  const u=k.p(27.3,28.5,'inOut');
  k.stage3d({x:push(k,25,31,600,690),y:360,aperture:44,focus:mix(640,1500,u),lens:1000},[
    {z:2100,draw:()=>k.layer({x:640,y:360,scale:2.3},()=>k.layer({x:-640,y:-360},()=>place(k,'set.courtroom',640,720)))},
    {z:1500,draw:()=>{k.actor('k',1020,1010,2.1,{emotion:'warm',motion:'think'});sweat(k,1020,285,55,{n:5,seed:3})}},
    {z:1100,draw:()=>k.actor('p',190,880,1.75,{motion:'present',emotion:'deadpan',from:25})},
    {z:640,draw:()=>{panel(k,300,470,460,460,'EXHIBIT A');loaf(k,530,452,1,{glow:.8})}}
  ]);
  stuffy(k,{shade:.1});
}
function allRight(k){
  k.cam({zoom:push(k,31,33.6,1,1.12),rot:6},()=>{wall(k,'set.noir-window-light',{zoom:1.1});face(k,'k',3.9,{emotion:'warm',motion:k.t>32?'shrug':'idle',y:310})});
  stuffy(k,{vig:.8});
}
// Dolly zoom on one deeply offended juror.
function vertigoGoose(k){
  const u=k.p(33.6,36.2,'inOut'),v=k.vertigo(u,{subject:1000,from:1300,to:330});
  k.stage3d({x:640,y:360,...v},[
    {z:1900,draw:()=>k.layer({x:640,y:360,scale:3.4},()=>k.layer({x:-640,y:-360},()=>place(k,'set.law-library-shelves',640,720)))},
    {z:1350,draw:()=>{for(let i=0;i<4;i++)goose(k,[40,300,1000,1260][i],760,.62,{flip:i>1,open:u,head:[0,-u*40],lid:0})}},
    {z:1000,draw:()=>goose(k,400,1330,1.75,{open:u,lid:0,head:[0,-u*20]})}
  ]);
  stuffy(k,{shade:.08});k.text('(an intake of goose)',990,130,{size:34,font:'Lora',italic:true,weight:400,fill:PAPER,stroke:INK,width:6,alpha:k.p(34.2,34.6)});
}
// Court reporter rewinds the tape and finds something worse.
const testimony=(k,u)=>{k.cam({zoom:1.06+u*.02,rot:3},()=>{wall(k,'set.marble-column-hall');
  const up=clamp((u-1.3)/.5);
  k.actor('k',640,1280,2.9,{emotion:'warm',motion:u>1.3?'shrug':'idle',from:k.t-Math.max(0,u-1.3),say:u<1.3&&u>.2?[k.t-u,k.t-u+1.3,'It is all right']:undefined});
  sweat(k,640,275,75,{n:5,seed:3});
})};
function replay(k){
  const a=36.4;
  if(k.t<38.4){ // the request
    k.cam({zoom:push(k,a,38.4,1.05,1.12),rot:-4},()=>{wall(k,'set.law-library-shelves',{zoom:1.15});face(k,'m',3.4,{x:560,emotion:'confident',motion:'point-left',wet:1});});
    stuffy(k);return;
  }
  if(k.t<40){ // rewind
    const u=(40-k.t)/1.6*2.4;k.atTime(k.t,()=>testimony(k,u));stuffy(k,{shade:0,bars:0});k.vhs();k.aberration(7);
    k.text('◄◄ STENOGRAPHER REWINDING',640,110,{size:44,font:'Courier 10 Pitch',fill:'#ffffff',stroke:INK,width:8,quiet:true});return;
  }
  const u=(k.t-40)*.62,frozen=k.t>42.6;
  testimony(k,frozen?1.75:u);stuffy(k,{shade:0,bars:0,gold:.3});if(!frozen)k.vhs();
  k.text(frozen?'❚❚ PAUSE':'► SLOW REPLAY',80,90,{size:40,font:'Courier 10 Pitch',fill:'#ffffff',stroke:INK,width:8,align:'left',quiet:true});
  if(frozen){const q=k.p(42.6,43,'back');for(const x of [478,802])k.ellipse(x,470,88*q,70*q,null,{stroke:'#e02a1a',width:10});
    k.line([[835,400],[930,230]],'#e02a1a',8,{alpha:q});k.layer({x:990,y:190,rot:-6,scale:q},()=>{k.rr(-170,-55,340,90,10,PAPER,{stroke:RED,width:7});k.text('THE SHRUG',0,12,{size:54,font:'Anton',weight:400,fill:RED,quiet:true})})}
}
// The demonstration: Matthew tastes the evidence, in triptych.
function tasting(k){
  if(k.t<46.5){
    const bitten=k.t>45.6;
    k.cam({zoom:push(k,44,46.5,1,1.1),rot:-3},()=>{wall(k,'set.marble-column-hall');
      k.actor('m',600,1150,2.6,{motion:'present',emotion:'confident'});sweat(k,600,255,66,{n:6,seed:11});
      const up=k.p(45,45.6,'inOut');loaf(k,mix(900,690,up),mix(720,400,up),.85,{bite:bitten?1:0});
      panel(k,-40,650,1360,160)});
    stuffy(k);return;
  }
  const slide=i=>(1-ease.expoOut(clamp((k.t-46.5-i*.45)/.4)))*760;
  const chew=Math.abs(Math.sin(k.t*6))*14;
  k.bg(INK);
  k.split([
    {pts:[[0,0],[470,0],[390,720],[0,720]],draw:()=>k.layer({y:-slide(0)},()=>{wall(k,'set.law-library-shelves',{zoom:1.3});
      face(k,'m',5.6,{x:215,y:300+chew,emotion:k.t>49?'nervous':'confident',wet:1.3});loaf(k,330,650-chew,.55,{bite:1})})},
    {pts:[[470,0],[920,0],[840,720],[390,720]],draw:()=>k.layer({y:slide(1)},()=>{k.bg('#6b3a1a');goose(k,650-228*2.6,360+540*2.6,2.6,{lid:mix(.3,1,k.p(47,50,'linear'))});
      k.circle(650+14*2.6,324,26,null,{stroke:'#e8b63f',width:4,alpha:k.wave(1.4)*.5+.5})})},
    {pts:[[920,0],[1280,0],[1280,720],[840,720]],draw:()=>k.layer({y:-slide(2)},()=>{wall(k,'set.noir-window-light',{zoom:1.2});face(k,'k',4.6,{x:1070,y:320,emotion:'excited',wet:1})})}
  ],{gap:12,color:INK});
  stuffy(k,{shade:0,bars:0});haze(k,2);
}
function dryShot(k){
  k.cam({zoom:push(k,50,52.4,1.1,1.14)},()=>{wall(k,'set.noir-window-light');face(k,'m',4.6,{y:340,emotion:'exhausted',wet:1.4})});
  stuffy(k,{vig:.85,gold:.4});
}
// ---- the riot, frozen ------------------------------------------------------
function flyer(k,x,y,s,flip,rot,i){k.layer({x,y,rot},()=>{goose(k,0,300*s,s,{flip,open:1,lid:.9,head:[20,30]});
  // wings, mid-flap
  for(const side of [-1,1])k.poly([[side*20*s,10*s],[side*330*s,-260*s-((i%3)*40)*s],[side*290*s,-130*s],[side*250*s,-90*s],[side*200*s,-20*s],[side*60*s,60*s]],'#f8f6ee',{stroke:INK,width:3});
})}
function feathers(k,n,seed){for(let i=0;i<n;i++)k.layer({x:rnd(i,seed)*1700-200,y:rnd(i,seed+1)*800-40,rot:rnd(i,seed+2)*360},()=>{k.ellipse(0,0,30,9,'#fffdf5',{stroke:'#8d877a',width:2});k.line([[-30,0],[34,0]],'#8d877a',2)})}
const RIOT=[
  {z:1900,draw:k=>k.layer({x:640,y:360,scale:2.2},()=>k.layer({x:-640,y:-360},()=>place(k,'set.courtroom',640,720)))},
  {z:1350,draw:k=>{flyer(k,120,150,.34,false,-18,0);flyer(k,1150,90,.3,true,22,1);flyer(k,760,60,.26,true,-8,2);k.actor('p',1180,800,1.25,{motion:'deadpan',emotion:'deadpan'});feathers(k,18,4)}},
  {z:1000,draw:k=>{k.actor('m',360,900,1.7,{motion:'hands-up',emotion:'nervous'});loaf(k,440,330,.6,{bite:1});k.actor('k',900,900,1.7,{motion:'celebrate',emotion:'excited',from:k.t-.6});
    flyer(k,640,250,.4,false,14,3);for(const [x,y,r] of [[230,230,-30],[660,470,50],[1090,400,130],[520,120,200]])place(k,'prop.golden-toast',x,y,{scale:1.2,rot:r})}},
  {z:640,draw:k=>{flyer(k,200,580,.34,false,24,4);place(k,'prop.golden-toast',930,560,{scale:1.1,rot:-24});feathers(k,9,9)},blur:1}
];
function riot(k){
  asset('shot.bullet-time').run(k,{start:52.4,freeze:52.4,planes:RIOT,aperture:7,bars:false,
    moves:[[0,[640,360,0,0]],[1.6,[420,380,260,-8]],[3.6,[860,400,300,9]],[5.4,[640,300,120,-4]],[7.2,[640,360,-90,0]]],
    notes:[{text:'MATTHEW (STILL CHEWING)',x:360,y:310,z:1000,from:.5,to:2.3,side:1},{text:'KYLE (HAVING A LOVELY TIME)',x:900,y:320,z:1000,from:2.7,to:4.5,side:-1},{text:"JUROR 4: THE BAKER'S AUNT",x:640,y:240,z:1000,from:5,to:6.9,side:1}]});
  stuffy(k,{shade:0,bars:2.39,gold:.45});
}
// ---- the verdict, as drawn by the court artist --------------------------------
function sketchScene(k){
  place(k,'set.courtroom',640,720);
  goose(k,540,555,.46,{open:.5,lid:1});const [hx,hy]=headAt(540,555,.46);wig(k,hx,hy,.46);
  panel(k,425,420,430,160);gavel(k,800,396,.6,k.t>63.6?1:.1);
  k.actor('m',230,800,1.5,{motion:'hands-up',emotion:'exhausted'});k.actor('k',1030,800,1.5,{motion:'wave',emotion:'warm'});
}
function sketch(k){
  const step=Math.floor(k.t*6),jx=(rnd(step,1)-.5)*5,jy=(rnd(step,2)-.5)*5;
  k.bg('#e9dcbc');
  k.cam({zoom:push(k,59.8,65,1,1.08),x:640+jx,y:360+jy},()=>{
    k.layer({x:40,y:24,sx:.94,sy:.94},()=>{
      k.plate(()=>sketchScene(k),{alpha:.85});
      k.plate(()=>sketchScene(k),{silhouette:'#5a2a18',alpha:.14,dx:7+jx,dy:4});
    });
    const c=k.ctx;c.save();c.globalCompositeOperation='screen';for(let i=0;i<80;i++){const x=rnd(i,step%3+3)*1500-150,y=rnd(i,7)*760;k.line([[x,y],[x+46,y-34]],'#fff4d8',2+rnd(i,8)*4,{alpha:.42})}c.restore();
    for(let i=0;i<60;i++){const x=rnd(i,step%3+13)*1280,y=rnd(i,17)*720;k.line([[x,y],[x+30,y+22]],'#4a2a1a',1.5,{alpha:.4})}
  });
  k.vignette(.45);k.grain(.3);
  k.layer({x:1060,y:80,rot:4},()=>{k.rr(-175,-36,350,66,4,PAPER,{stroke:INK,width:3});k.text("COURT ARTIST'S IMPRESSION",0,6,{size:22,font:'Courier 10 Pitch',fill:INK,quiet:true})});
  if(k.t>63.6){const u=k.p(63.6,63.9,'expoOut');k.layer({x:640,y:300,rot:-12,scale:mix(3,1,u),alpha:u},()=>{k.rr(-270,-85,540,160,14,null,{stroke:RED,width:14});k.text('GUILTY',0,45,{size:150,font:'Anton',weight:400,fill:RED,quiet:true,tracking:8})})}
}
function sentence(k){
  const t=k.t;
  if(t<69){const talk=t<68.6;
    k.cam({zoom:push(k,65,69,1,1.14),rot:8},()=>{wall(k,'set.marble-column-hall');
      goose(k,640-228*1.25,300+540*1.25,1.25,{open:talk?.3+.4*Math.abs(Math.sin(t*12)):0,lid:.9});wig(k,640,300,1.25);panel(k,60,600,1160,200)});
    stuffy(k);return}
  if(t<72.4){k.cam({zoom:t<71.3?1.04:1.22,rot:t<71.3?-3:0},()=>{wall(k,'set.noir-window-light');face(k,'k',4.4,{emotion:t<71.3?'warm':'nervous',motion:t>71.3?'idle':'shrug',y:320})});stuffy(k,{vig:.85});return}
  // every juror, in silence
  k.cam({zoom:push(k,72.4,74,1.08,1.2),y:380},()=>{wall(k,'set.law-library-shelves',{zoom:1.2});jury(k,{y:565,turned:n=>n%6>2,look:'calm'})});
  stuffy(k,{vig:.85,shade:0});
}
function ending(k){
  asset('shot.end-iris').run(k,{start:74,x:640,y:320,close:1.3,title:'RETRIAL MONDAY',sub:'Charge: "I guess."',
    scene:k2=>{k2.cam({zoom:1.22},()=>{wall(k2,'set.noir-window-light');face(k2,'k',4.4,{emotion:'nervous',y:320})});stuffy(k2,{shade:0})}});
  if(k.t>77.4){const u=k.p(77.4,77.8,'back'),open=k.on(77.9,79)?.6+.4*Math.abs(Math.sin(k.t*20)):0;
    goose(k,1500-u*300,900,.62,{flip:true,open,lid:.8});const [hx,hy]=headAt(1500-u*300,900,.62,true);wig(k,hx,hy,.62,true)}
}

const SHOTS=[[0,confession],[3.6,jurySnap],[6.6,title],[11.4,courtWide],[17,diopter],[22,mediumOpinions],[25,exhibit],[31,allRight],[33.6,vertigoGoose],[36.4,replay],[44,tasting],[50,dryShot],[52.4,riot],[59.8,sketch],[65,sentence],[74,ending]];

export default defineFilm({
  id:'honk-court',title:'HONK COURT',tagline:'Twelve angry geese. One medium opinion.',seconds:79.4,
  cast:{m:person('character.matthew-detective'),k:person('character.kyle-detective'),p:{...person('character.mr-vellum'),name:'Prosecutor'},j:{name:'Justice Goose',rig:asset('character.mr-vellum').rig}},
  lines:[
    {from:.5,to:3.4,who:'k',text:"Bread? Bread's... fine, I guess."},
    {from:13,to:16.8,who:'j',text:'HONK. (You stand accused of faint praise of bread.)'},
    {from:17.3,to:21.8,who:'m',text:'My client has never had a strong opinion in his life.'},
    {from:22.1,to:24.9,who:'k',text:'I have loads! All medium.'},
    {from:25.3,to:30.6,who:'p',text:"Exhibit A. Baked at dawn by a juror's own aunt."},
    {from:31,to:33.5,who:'k',text:"Oh, that one. Yeah. It's all right."},
    {from:36.6,to:38.4,who:'m',text:'Read that back!'},
    {from:40.2,to:42.4,who:'k',text:"It's... aaall... riiight."},
    {from:44.1,to:46.6,who:'m',text:'One bite will prove it is delicious.'},
    {from:50.3,to:52.3,who:'m',text:"...It's a bit dry."},
    {from:60.2,to:63.6,who:'j',text:'HONK. (Guilty. Him, and also the lawyer.)'},
    {from:65.2,to:68.8,who:'j',text:'HONK. (You will bring us bread. Daily. Forever.)'},
    {from:69.2,to:70.8,who:'k',text:"Yeah, that's fine."},
    {from:71.3,to:72.45,who:'k',text:'...I guess.'}
  ],
  draw(k){
    k.captionStyle={y:652,size:31,bg:'#f2e6c8f2',fill:INK,accent:RED};
    let shot=SHOTS[0][1];for(const [at,fn] of SHOTS)if(k.t>=at)shot=fn;
    shot(k);
  },
  sound(s){
    const m=(id,from,to,gain=.5)=>s.music(asset('music.'+id).tune,{from,to,gain});
    s.bed('amb_office',0,6.4,.25);m('noir-held-breath',0,3.6,.6);
    s.q('goose_honk',4.05,{gain:.5});s.q('goose_honk',4.2,{gain:.3,rate:.8,pan:-.5});s.q('goose_honk',4.35,{gain:.3,rate:1.2,pan:.5});s.q('impact_boom',4.05,{gain:.35});
    m('kaiju-title',6.6,11.4,.5);for(const h of [.35,1.15,1.95]){s.q('impact_thud',6.6+h,{gain:.5});s.q('door_knock',6.6+h,{gain:.25,rate:.7})}
    m('noir-held-breath',11.4,25,.55);s.q('impact_thud',12.4,{gain:.45});s.bed('amb_office',11.4,33,.2);
    s.q('goose_honk',13,{gain:.4,rate:.75});s.q('commercial_whoosh_in',17,{gain:.3});s.q('chair_scrape',22,{gain:.3});
    m('noir-threat',25,31,.45);s.q('riser_short',27.2,{gain:.3});s.q('commercial_sparkle',28.4,{gain:.3});
    s.q('crowd_gasp',33.6,{gain:.5});s.q('reverse_swell',33.8,{gain:.35});s.q('music_suspense_stab',34.4,{gain:.45});s.q('goose_honk',35.6,{gain:.35,rate:1.3});
    m('gameshow-thinking',36.4,38.4,.35);s.q('radio_squelch',38.4,{gain:.4});s.q('whoosh_slow',38.5,{gain:.4,rate:1.6});s.q('camera_click',42.6,{gain:.6});s.bed('station_offair_hum',40,42.6,.2);s.q('crowd_gasp',42.8,{gain:.5});
    m('noir-sneak',44,46.5,.5);s.q('paper_tear',45.6,{gain:.5,rate:.8});
    m('gameshow-thinking',46.5,50,.55);for(let t=46.8;t<50;t+=.52)s.q('footstep_gravel',t,{gain:.45,rate:1.3});
    s.q('goose_honk',51.95,{gain:.55,rate:1.1});s.q('impact_boom',52.4,{gain:.45});
    m('epic-battle',52.4,59.8,.55);s.q('goose_honk',52.5,{gain:.35,rate:.55});s.q('whoosh_slow',54,{gain:.3});s.q('whoosh_slow',56.2,{gain:.3});s.q('whoosh_fast',59.3,{gain:.4});
    m('noir-held-breath',59.8,63.5,.5);s.q('paper_rustle',59.9,{gain:.5});s.q('impact_thud',63.6,{gain:.55});s.q('crowd_gasp',63.8,{gain:.45});
    m('luxury-requiem',64.6,68.8,.45);s.q('goose_honk',65.2,{gain:.35,rate:.75});
    s.q('crowd_gasp',72.4,{gain:.4});s.q('sub_drop',72.4,{gain:.35});
    m('noir-last-word',74,77.4,.6);s.q('goose_honk',77.9,{gain:.6});s.q('impact_thud',79,{gain:.3});
  }
});
