// HIGH NOON RINSE: a laundromat western in 2.76:1.
import {createCanvas} from '../browser-canvas.mjs';
import {defineFilm,rig,ease,clamp,mix,rnd,TAU} from '../cine.mjs';
import * as N from '../../shows/nobody-asked/world.mjs';
import * as S3 from '../../substandard-art3.mjs';
import * as A from './high-noon-rinse-art.mjs';

const floor=N.laundromat({night:false}),goose=S3.hatGoose(),basket=N.basket();
const SERIF={font:'Bitter',weight:900};
const G='Clement';

const lines=[
  {from:.5,to:3.1,who:null,text:'Dry Gulch. Two minutes to noon.'},
  {from:3.6,to:7.6,who:null,text:'Nine dryers served this town. By Tuesday, one.'},
  {from:18.2,to:21.4,who:'m',text:'We walk in like we own that dryer.'},
  {from:21.8,to:25,who:'k',text:'And if that fails, I brought a goose.'},
  {from:25.2,to:27,who:'m',text:'Why the hat?'},
  {from:27.1,to:29.4,who:'k',text:"So they know he's serious."},
  {from:31.2,to:33.8,who:G,text:"Dryer's taken."},
  {from:38.6,to:41.4,who:'p',text:'Not at noon. Not in front of the socks.'},
  {from:41.7,to:44.6,who:'u',text:'Just measuring, sir. No reason.'},
  {from:44.8,to:46.8,who:'g',text:"I'm on lunch."},
  {from:47.2,to:50.2,who:'m',text:'Partner, we got one wet pair of jeans.'},
  {from:50.3,to:52.2,who:'k',text:'We share them.'},
  {from:52.5,to:54.8,who:G,text:'I got one wet hat.'},
  {from:98.2,to:100.4,who:'m',text:'It takes tokens?'},
  {from:100.6,to:104,who:G,text:'Why d’you think I been here since Tuesday?'},
  {from:104.6,to:107.6,who:null,text:'So they dried them the old way.'}
];

// ---------- helpers ----------
const bars=(k,r=2.76)=>k.letterbox(r);
const stock=(k,{gold=.55,grain=.13}={})=>{k.grade('golden',gold);k.vignette(.42,'40,14,0');k.grain(grain)};
// Put a character's eyes at (cx,cy). s is actor scale: 7 fills a panel, 14 fills the screen.
const eyesOf=(k,id,cx,cy,s,o={})=>k.actor(id,cx+(id==='m'?9*s:0),cy+356*s,s,{emotion:'suspicious',motion:'deadpan',shadow:false,...o});
const backdrop=(k,a='#e9b56a',b='#8a4a2a')=>k.rect(-100,-100,1480,920,k.lin(0,160,0,560,a,b));
let plate;
const inside=(k,{dim=0}={})=>{
  if(!plate){plate=createCanvas(1920,1080);const x=plate.getContext('2d');x.scale(1.5,1.5);k.into(x,()=>k.art(floor,640,720))}
  k.ctx.drawImage(plate,0,0,1280,720);if(dim)k.rect(-200,-200,1700,1100,'#2a1204',{alpha:dim})};

// The street, as depth planes. walkers(k) is drawn on the ground at z 1500.
function street(k,cam,{walkers,weed=true,sunX=640,sunY=190,front}={}){
  k.stage3d(cam,[
    {z:6000,draw:()=>k.layer({x:640,y:360,scale:6},()=>k.layer({x:-640,y:-360},()=>A.sky(k,{sunX,sunY})))},
    {z:3200,draw:()=>k.layer({x:640,y:470,scale:2.6},()=>k.layer({x:-640,y:-470},()=>A.mesas(k,{y:480})))},
    {z:2000,draw:()=>{k.layer({x:640,y:500,scale:1.7},()=>k.layer({x:-640,y:-500},()=>{
      A.ground(k,{y:500});
      A.front(k,-60,510,200,170,'FEED & FOLD');A.front(k,160,505,180,140,'BANK OF LINT',{wall:'#6b7a6a'});
      A.front(k,490,505,300,200,'SPIN CYCLE',{wall:'#6b4a4a',size:36});
      A.front(k,940,505,190,150,'UNDERTAKER',{wall:'#55505e'});A.front(k,1150,510,210,180,'SOCK SALOON',{wall:'#9a6a3a'});
    }))}},
    {z:1500,draw:()=>{walkers?.(k);if(weed){const x=mix(-200,1500,(k.t*.11)%1);A.lint(k,x,590-Math.abs(Math.sin(k.t*5))*26,30,k.t*240)}}},
    ...(front?[{z:560,draw:front,blur:5}]:[])
  ]);
}

// ---------- shots ----------
function coldOpen(k){
  A.gnomeEyes(k,{squint:k.tween(.2,2.6,.1,.62,'inOut'),look:k.keys([[0,-.5],[1.5,-.5],[1.75,.5],[3,.5]]),zoom:k.tween(0,3.2,1,1.14,'linear'),glint:k.inOut(2.2,3,.2,.3,'out')});
  stock(k,{gold:.3});
  bars(k,k.tween(0,1.4,9,3.4,'inOut'));
}
function vastWide(k){
  const u=k.p(3.2,8,'inOut');
  street(k,{x:640,y:mix(250,372,u),z:mix(-120,160,u)},{sunX:830,sunY:mix(130,170,u),walkers:()=>{
    for(const [id,x] of [['m',520],['k',600]]){k.castShadow(()=>k.actor(id,x,596,.26,{shadow:false}),{footY:596,skew:1.4,length:.5,alpha:.3,blur:2});k.actor(id,x,596,.26,{motion:'idle'})}
    k.art(basket,560,590,{scale:.3});
  }});
  A.woodSign(k,1060,540,'11:58',{w:150,h:52});
  stock(k);k.flare(830+mix(0,40,u),mix(150,220,u),{color:'#ffd98a',alpha:.6});
  bars(k,k.tween(3.2,4.4,3.4,2.76,'inOut'));
}
// Eight dead dryers and one alive, as one long dolly.
function outOfOrder(k){
  const x=k.keys([[8,640],[9.9,1500,'inOut'],[11.2,2420,'inOut'],[12,2420]]);
  const signs=['NO','DEAD','GONE','BEES','HAUNTED','NO','MOIST','DIVORCED'];
  k.stage3d({x,y:360},[
    {z:1500,draw:()=>{for(let i=-1;i<5;i++)k.layer({x:-540+i*1280,y:40},()=>inside(k))}},
    {z:1000,draw:()=>{
      for(let i=0;i<8;i++){const dx=300+i*260,at=8.15+i*.3;A.dryer(k,dx,585,.7,{label:`No. ${i+1}`,glow:0});
        k.rect(dx-106,286,212,296,'#241a1a',{alpha:.45});
        if(k.t>=at){const u=ease.back(clamp((k.t-at)/.2));k.layer({x:dx,y:420,scale:mix(2,1,u)},()=>A.woodSign(k,0,0,signs[i],{w:220,h:70,size:34,rot:(i%2?7:-6)}))}}
      A.dryer(k,2420,585,.82,{label:'No. 9',spin:3,glow:1});
      if(k.t>10.8)A.woodSign(k,2420,178,'WORKS',{w:220,h:66,size:36,fill:'#fff1c0'});
    }},
    {z:520,blur:7,draw:()=>{for(let i=0;i<5;i++)A.lint(k,500+i*900,640,60,i*40)}}
  ]);
  stock(k);bars(k);
}
function title(k){
  const u=k.p(12,18,'linear');
  A.sky(k,{dusk:1,sunX:640,sunY:420});A.mesas(k,{color:'#5a2338',y:560,seed:7});
  k.rect(-100,556,1480,300,'#2a0f1c');
  // Clement, very large against the sun, two tiny men far off
  k.plate(()=>A.gnome(k,mix(215,235,u),592,3.5,{shadow:false}),{silhouette:'#20081a'});
  for(const side of [-1,1])k.ellipse(mix(215,235,u)+side*25,592-64*3.5,9,mix(1,5,k.p(15.8,16.2)),'#fff3c4');
  k.plate(()=>{for(const [id,x] of [['m',1040],['k',1120]])k.actor(id,x,572,.36,{shadow:false,motion:'idle'})},{silhouette:'#20081a'});
  const word=(t,y,size,at)=>{if(k.t<at)return;const q=ease.expoOut(clamp((k.t-at)/.45));k.layer({x:690,y,scale:mix(2.4,1,q),alpha:clamp(q*2)},()=>{
    k.text(t,8,8,{size,...SERIF,fill:'#4a0f14',tracking:6,quiet:true});k.text(t,0,0,{size,...SERIF,fill:'#ffe9b0',stroke:'#8e2b26',width:12,tracking:6,max:760})})};
  word('HIGH NOON',290,116,12.5);word('RINSE',438,168,13.3);
  k.kinetic('A WASH WESTERN',690,508,{start:14.6,size:36,...SERIF,fill:'#fff3d8',tracking:8,style:'rise'});
  for(const [x,d] of [[330,0],[1050,.2]])k.star(x,268,k.inOut(13.9+d,19,.4,.2)*24,'#ffe9b0',{rot:k.t*30});
  k.vignette(.5,'30,0,10');k.grain(.16);k.flare(640,420,{color:'#ff9a5a',alpha:.35});
  bars(k);
}
function walkIn(k){
  const u=k.p(18,21.5,'linear');
  k.stage3d({x:640,y:360,z:mix(0,200,u),focus:1100},[
    {z:2200,draw:()=>k.layer({x:640,y:420,scale:2.4},()=>k.layer({x:-640,y:-420},()=>inside(k,{dim:.15})))},
    {z:1100,draw:()=>{const bob=Math.abs(Math.sin(k.t*5.4))*9;
      k.actor('m',480,1055-bob,1.9,{motion:'idle',emotion:'confident'});k.actor('k',820,1070-Math.abs(Math.cos(k.t*5.4))*9,1.9,{motion:'idle',emotion:'excited'});
      k.art(basket,650,585-bob,{scale:1.7});A.jeans(k,668,430-bob,.65,24)}},
    {z:600,blur:8,draw:()=>A.lint(k,mix(150,1100,u),520,70,k.t*200)}
  ]);
  stock(k);k.flare(1120,180,{color:'#ffd98a',alpha:.55});bars(k);
}
function gooseShot(k){
  const hat=k.t>=25.1&&k.t<27.05;
  backdrop(k);k.plate(()=>inside(k),{blur:7,alpha:.9});
  k.cam({zoom:k.tween(21.5,29.5,1,1.08,'linear'),x:hat?560:660,y:360},()=>{
    k.actor('m',350,1010,1.75,{emotion:hat?'suspicious':'deadpan',motion:hat?'skeptical':'idle'});
    k.actor('k',930,1030,1.75,{emotion:'excited',motion:'hold-low'});
    const rise=k.tween(22.6,23.2,420,0,'back');
    k.art(goose,880,640+rise,{scale:1.15,flip:true,rot:Math.sin(k.t*3)*2});
  });
  stock(k);bars(k);
  if(k.t>=28.3){const q=ease.expoOut(clamp((k.t-28.3)/.25));k.layer({x:760,y:250,scale:mix(2,1,q),rot:-4},()=>k.text('honk.',0,0,{size:54,...SERIF,fill:'#fff3d8',stroke:'#4a2416',width:10}))}
}
// Forced perspective: a colossus, two ants. Then the truth.
function colossus(k){
  const u=k.p(29.5,34.6,'inOut');
  k.stage3d({x:640,y:mix(372,360,u),z:mix(0,70,u),aperture:0},[
    {z:3000,draw:()=>k.layer({x:640,y:400,scale:3.3},()=>k.layer({x:-640,y:-400},()=>{A.sky(k,{sunX:860,sunY:250});A.mesas(k,{y:470});A.ground(k,{y:470})}))},
    {z:1600,draw:()=>{for(const [id,x] of [['m',800],['k',905]]){k.actor(id,x,640,.4,{emotion:'nervous'})}}},
    {z:1000,draw:()=>{A.gnome(k,330,660+mix(60,0,u),4.2,{squint:.55,look:.8,talk:k.on(31.2,33.8),shadow:false,lw:1.4})}}
  ]);
  stock(k);k.flare(930,210,{color:'#ffd98a',alpha:k.tween(29.5,31,.2,.8)});bars(k);
}
function truth(k){
  inside(k,{dim:.08});
  const zoom=k.keys([[34.6,1],[36.2,1],[37.4,1.9,'inOut'],[38.4,1.9]]);
  k.cam({zoom,x:k.keys([[36.2,640],[37.4,500,'inOut']]),y:k.keys([[36.2,430],[37.4,525,'inOut']])},()=>{
    A.dryer(k,1040,620,.95,{spin:2});
    k.actor('m',650,650,1.15,{emotion:'confident',motion:'arms-folded'});k.actor('k',800,656,1.15,{emotion:'excited'});
    A.gnome(k,430,650,.72,{squint:.5,look:1,arms:.1});
  });
  stock(k);bars(k);
  k.nameCard('CLEMENT','9 inches. Has not blinked since Tuesday.',35.3,38.5,{x:110,y:240,color:'#ffb347'});
}
function widowShot(k){
  inside(k,{dim:.2});
  const slam=k.p(39.3,39.55,'in');
  k.actor('p',520,1010,1.75,{emotion:'nervous',motion:'nervous'});
  // shutters
  for(const side of [-1,1]){const x=640+side*mix(760,470,slam);k.rect(x-150,120,300,480,'#6b4425',{stroke:'#1b2229',width:6});for(let i=0;i<10;i++)k.rect(x-130,140+i*46,260,20,'#3d2614')}
  A.woodSign(k,1050,230,'BOLT YOUR HAMPERS',{w:330,size:26,rot:4});
  stock(k);bars(k);
}
function undertaker(k){
  backdrop(k,'#8a7a8a','#3a3040');k.plate(()=>inside(k,{dim:.35}),{blur:6});
  k.actor('k',800,1020,1.75,{emotion:'excited',motion:'idle'});
  k.actor('u',420,950,1.75,{emotion:'deadpan',motion:'point'});
  const u=k.p(41.8,42.6,'out'),x1=520,x2=mix(530,880,u),y=470;
  k.rect(x1,y,x2-x1,24,'#ffd23f',{stroke:'#1b2229',width:3});for(let x=x1+10;x<x2;x+=18)k.rect(x,y,3,11,'#1b2229');
  k.circle(x1,y+12,24,'#c23b33',{stroke:'#1b2229',width:4});
  A.woodSign(k,1110,240,'HAMPERS & CASKETS',{w:300,size:24,rot:-3});
  stock(k,{gold:.3});bars(k);
}
function sheriff(k){
  inside(k,{dim:.15});
  k.actor('g',640,1030,1.75,{emotion:'warm',motion:'shrug',from:45});
  k.layer({x:706,y:500,sx:Math.cos(k.p(45.2,45.8,'inOut')*Math.PI)},()=>{k.star(0,0,52,'#ffd23f',{points:6,inner:.55,stroke:'#1b2229',width:4});k.text(k.t<45.5?'LAW':'BRB',0,9,{size:24,...SERIF,fill:'#4a2416',quiet:true})});
  // sandwich
  k.layer({x:470,y:520,rot:-8},()=>{k.poly([[-60,20],[60,20],[0,-44]],'#f4d9a0',{stroke:'#1b2229',width:4});k.line([[-52,14],[52,14]],'#5d9e63',9);k.line([[-56,24],[56,24]],'#e8543f',7)});
  stock(k);bars(k);
}
function parley(k){
  const gn=k.t>=52.35;
  if(!gn){
    // over the gnome's hat, up at the two of them
    k.stage3d({x:640,y:360,focus:1300,aperture:k.t>=50.2?14:14},[
      {z:2000,draw:()=>k.layer({x:640,y:360,scale:2.1},()=>k.layer({x:-640,y:-360},()=>inside(k,{dim:.15})))},
      {z:1300,draw:()=>{k.actor('m',760,1220,2.55,{emotion:'confident',motion:'present'});k.actor('k',1180,1240,2.55,{emotion:'excited'});
        A.jeans(k,960,330,1.25,Math.sin(k.t*2)*3);
        for(let i=0;i<5;i++){const u=(k.t*1.3+i*.2)%1;A.sweat(k,920+i*22,520+u*90,.35)}}},
      {z:620,draw:()=>A.gnome(k,390,600,2.1,{hat:true,shadow:false})}
    ]);
  }else{
    backdrop(k);k.plate(()=>inside(k),{blur:9});
    k.cam({zoom:k.tween(52.35,55,1,1.12,'linear'),y:360},()=>{
      A.gnome(k,480,745,4.6,{squint:.5,look:.6,talk:k.on(52.5,54.8),shadow:false,lw:1.3});
      // the hat in question: smaller, wetter
      k.layer({x:930,y:470},()=>{A.woodSign(k,0,80,'HIS SPARE',{w:230,size:28});k.poly([[0,-96],[46,36],[-46,36]],'#a8322c',{stroke:'#1b2229',width:5});
        for(let i=0;i<4;i++){const u=(k.t*.9+i*.25)%1;A.sweat(k,-30+i*20,48+u*100,.3)}});
    });
  }
  stock(k);bars(k);
}

// ---------- the showstopper: a split-screen standoff ----------
const P=(x0,x1,x2,x3,y0=128,y1=592)=>[[x0,y0],[x1,y0],[x2,y1],[x3,y1]];
function eyePanel(k,who,cx,cy,{push=1,look=0,squint=.5}={}){
  if(who==='c'){k.layer({x:cx,y:cy,scale:.5*push},()=>k.layer({x:-640,y:-375},()=>A.gnomeEyes(k,{squint,look})));return}
  if(who==='goose'){k.rect(-100,-100,1480,920,'#7fb8c4');k.art(goose,cx-206*4.2*push,cy+180*4.2*push,{scale:4.2*push});return}
  backdrop(k,who==='m'?'#d98a4a':'#e8b63f',who==='m'?'#6a2a1a':'#8a5a1a');
  eyesOf(k,who,cx,cy,8.6*push);
}
function triple(k){
  const t=k.t,push=1+k.p(55,60.5,'linear')*.22;
  // three wedges wipe in one at a time, on the drum hits
  const slide=at=>(1-ease.expoOut(clamp((t-at)/.35)))*640;
  k.bg('#000');
  const list=[['m',P(0,470,390,0),215,55],['c',P(470,900,820,390),640,55.6],['k',P(900,1280,1280,820),1060,56.2]];
  for(const [who,pts,cx,at] of list){if(t<at)continue;const d=slide(at)*(who==='c'?1:-0);
    k.split([{pts:pts.map(([x,y])=>[x,y+d]),draw:()=>k.layer({y:d},()=>eyePanel(k,who,who==='c'?645:cx,350,{push,look:who==='c'?k.keys([[55,0],[57.4,0],[57.55,-1],[58.3,-1],[58.45,1],[59.4,1],[59.6,0]]):0,squint:k.tween(56,60,.3,.62,'linear')}))}],{gap:12,color:'#f6e2b0'})}
  k.grain(.14);k.vignette(.3,'40,14,0');bars(k);
}
function hands(k){
  // three hips, three coin pouches
  const panel=(cx,color,pant,scale,who)=>{k.rect(cx-240,100,480,520,color);
    k.layer({x:cx,y:360,scale},()=>{k.rr(-110,-300,220,640,30,pant,{stroke:'#1b2229',width:6});k.rect(-112,-60,224,44,'#4a2416',{stroke:'#1b2229',width:5});k.rr(-26,-66,52,56,6,'#e8b63f',{stroke:'#1b2229',width:4});
      k.rr(46,-20,96,110,[10,10,46,46],'#8a5a3a',{stroke:'#1b2229',width:5});A.quarter(k,94,-20,26,.3);
      const tw=Math.sin(k.t*17+cx)*7*k.p(60.8,62.5);
      k.layer({x:200,y:-70+tw,rot:18},()=>{for(let i=0;i<4;i++)k.rr(-118+i*4,-34+i*27,110,23,11,who,{stroke:'#1b2229',width:4});k.rr(-20,-44,100,130,34,who,{stroke:'#1b2229',width:4})})});};
  const z=k.tween(60.5,62.7,1,1.14,'linear');
  k.bg('#000');
  k.split([{pts:P(0,470,390,0),draw:()=>panel(220,'#b5603a','#4b4f58',z,'#e0a883')},
    {pts:P(470,900,820,390),draw:()=>panel(645,'#2f7fc0','#b5482f',z*.95,'#eebd96')},
    {pts:P(900,1280,1280,820),draw:()=>panel(1060,'#c08a2a','#6a6a34',z,'#eab58c')}],{gap:12,color:'#f6e2b0'});
  stock(k,{gold:.3});bars(k);
}
function six(k){
  const t=k.t,push=1+k.p(62.7,64.6,'linear')*.15;
  k.bg('#000');
  const cells=[['m',0,0,62.7],['c',1,0,62.9],['k',2,0,63.1],['goose',0,1,63.4],['u',1,1,63.7],['p',2,1,64]];
  for(const [who,i,j,at] of cells){if(t<at)continue;const x=i*427,y=128+j*232;
    k.split([{pts:[[x,y],[x+427,y],[x+427,y+232],[x,y+232]],draw:()=>{
      if(who==='c')k.layer({x:x+213,y:y+116,scale:.4*push},()=>k.layer({x:-640,y:-370},()=>A.gnomeEyes(k,{squint:.6})));
      else if(who==='u'){k.rect(x,y,427,232,'#4a4258');k.actor('u',x+213,y+116+352*5*push,5*push,{shadow:false,motion:'deadpan'})}
      else if(who==='p'){k.rect(x,y,427,232,'#8a3a3a');k.actor('p',x+213,y+116+354*5*push,5*push,{shadow:false,emotion:'nervous'})}
      else if(who==='goose'){k.rect(x,y,427,232,'#7fb8c4');k.art(goose,x+213-206*2.4*push,y+116+180*2.4*push,{scale:2.4*push})}
      else{k.rect(x,y,427,232,who==='m'?'#a8522a':'#b8862a');eyesOf(k,who,x+213,y+116,5.6*push)}
    }}],{gap:10,color:'#f6e2b0'})}
  k.grain(.15);bars(k);
}
function overhead(k){
  // vast: the floor from very high up, long shadows
  const z=k.tween(64.8,67,1.25,1,'inOut');
  k.cam({zoom:z,rot:k.tween(64.8,67,-4,0,'inOut')},()=>{
    k.bg('#c9a070');for(let x=-200;x<1500;x+=90)for(let y=-60;y<800;y+=90)k.rect(x,y,86,86,((x+200)/90+(y+60)/90)%2?'#d8b684':'#c29a68');
    const shadow=(x,y,l,w)=>k.poly([[x-w,y],[x+w,y],[x+w*.4+l,y+l*.34],[x-w*.4+l,y+l*.34]],'#3a1a0860');
    const top=(x,y,r,a,b)=>{r*=1.6;k.ellipse(x,y,r*1.5,r,a,{stroke:'#1b2229',width:3});k.circle(x,y,r*.7,b,{stroke:'#1b2229',width:3})};
    shadow(300,360,330,24);top(300,360,26,'#a3342c','#5a3a22');
    shadow(990,330,300,30);top(990,330,28,'#c08a2a','#6a4424');
    shadow(640,480,120,9);k.circle(640,480,13,'#c23b33',{stroke:'#1b2229',width:3});
    for(const [t,x,y] of [['MATTHEW',300,430],['KYLE',990,405],['CLEMENT',640,525]])k.text(t,x,y,{size:30,font:'Bitter',weight:900,fill:'#4a2416',quiet:true});
    for(let i=0;i<5;i++)A.quarter(k,590+i*26,330+(i%2)*20,6,1);
    A.lint(k,mix(120,1150,k.p(64.8,67,'linear')),240,28,k.t*220);
    for(let i=0;i<8;i++)k.rr(70+i*150,135,110,60,8,'#eef2f4',{stroke:'#1b2229',width:3});
  });
  stock(k);bars(k);
}
// Dolly zoom: he stays put, the room runs away.
function zoomGnome(k){
  const v=k.vertigo(k.p(67,69.6,'inOut'),{from:1700,to:430});
  k.stage3d({x:640,y:360,...v},[
    {z:2100,draw:()=>k.layer({x:640,y:360,scale:5},()=>k.layer({x:-640,y:-360},()=>{k.rect(-200,-200,1700,1100,'#a9c0bc');inside(k,{dim:.15})}))},
    {z:1500,draw:()=>{for(const x of [130,1150])A.dryer(k,x,640,.8,{label:'DEAD',glow:0})}},
    {z:1000,draw:()=>A.gnome(k,640,610,3.4,{squint:k.p(67,69,'linear')*.8,shadow:true,lw:1.5})}
  ]);
  stock(k);bars(k);
}
function zoomMen(k){
  const v=k.vertigo(k.p(69.6,72,'inOut'),{from:430,to:1600});
  k.stage3d({x:640,y:360,...v},[
    {z:2100,draw:()=>k.layer({x:640,y:360,scale:5},()=>k.layer({x:-640,y:-360},()=>{k.rect(-200,-200,1700,1100,'#a9c0bc');inside(k,{dim:.15})}))},
    {z:1000,draw:()=>{k.actor('m',520,1100,2.1,{emotion:'nervous',motion:'deadpan'});k.actor('k',790,1115,2.1,{emotion:'excited',motion:'deadpan'})}}
  ]);
  stock(k);bars(k);
}
function clock(k){
  k.bg(k.rad(640,360,700,'#8a5a3a','#2b160a'));
  const s=k.tween(72,73.8,1,1.12,'linear');
  k.layer({x:640,y:360,scale:s},()=>{k.circle(0,0,205,'#e6c48a',{stroke:'#1b2229',width:14});k.circle(0,0,178,'#fff8e4',{stroke:'#8a5a12',width:6});
    for(let i=1;i<=12;i++){const a=i/12*TAU;k.text(String(i),Math.sin(a)*142,-Math.cos(a)*142+13,{size:36,...SERIF,fill:'#4a2416',quiet:true})}
    const hit=k.t>=72.8,a=hit?0:-6;
    k.layer({rot:a},()=>k.rr(-5,-150,10,165,4,'#1b2229'));k.rr(-8,-100,16,112,6,'#8e2b26');k.circle(0,0,16,'#1b2229')});
  if(k.t>=72.8){const q=ease.expoOut(clamp((k.t-72.8)/.3));k.ring(640,360,72.8,{color:'#ffe9b0',r:560,dur:.9,width:26});k.layer({x:1010,y:380,scale:mix(2.5,1,q),rot:6},()=>k.text('NOON',0,0,{size:100,...SERIF,fill:'#ffd76a',stroke:'#4a0f14',width:12}))}
  k.grain(.14);bars(k);
}

// ---------- THE PAUSE ----------
function pauseWide(k,{late=false}={}){
  k.cam({y:425},()=>pauseSet(k,late));
  stock(k);bars(k);
}
function pauseSet(k,late){
  inside(k,{dim:.12});
  A.dryer(k,640,585,.62,{spin:0,label:'No. 9'});
  k.actor('m',230,640,1.12,{motion:'deadpan',emotion:'suspicious',gaze:'camera'});k.actor('k',1090,644,1.12,{motion:'deadpan',emotion:'excited'});
  A.gnome(k,640,640,.95,{squint:.7});
  k.art(goose,900,646,{scale:.55,flip:true});
  if(late){
    // a great deal of time has passed
    for(let i=0;i<7;i++){const u=i/6;k.line([[260,240],[mix(250,470,u),mix(440,180,u)]],'#ffffffcc',2)}
    for(let r=1;r<5;r++)k.line(Array.from({length:7},(_,i)=>{const u=i/6;return [mix(260,mix(250,470,u),r/5),mix(240,mix(440,180,u),r/5)]}),'#ffffffaa',1.5);
    k.actor('p',430,642,.95,{motion:'hold-low',emotion:'nervous'});
    for(let i=0;i<19;i++)k.rr(440+i*19,470+Math.min(i*13,128)+Math.sin(i*.9)*7,22,32,4,i%2?'#e8543f':'#f4f0e4',{stroke:'#1b2229',width:2});
    A.woodSign(k,850,232,'STILL NOON',{w:220,size:28,rot:3});
  }else{const x=mix(-80,1360,k.p(73.8,78,'linear'));A.lint(k,x,600-Math.abs(Math.sin(k.t*4))*40,36,k.t*200)}
}
function counter(k){
  const s=Math.floor(k.t-73.8);
  k.text(`TENSE PAUSE  0:${String(k.t>=82.6?59:s).padStart(2,'0')}`,1230,160,{size:26,font:'Courier 10 Pitch',fill:'#fff3d8',align:'right',stroke:'#2b160a',width:6,quiet:true});
}
function pauseEyes(k,who){
  if(who==='c'){A.gnomeEyes(k,{squint:.65,look:0,zoom:1.02+k.p(78,79.4,'linear')*.05})}
  else{backdrop(k,who==='m'?'#d98a4a':'#e8b63f','#6a3a1a');eyesOf(k,who,who==='m'?600:640,who==='m'?325:305,13+k.p(75.5,79,'linear'));
    const u=((k.t-75.5)*.55)%1;A.sweat(k,who==='m'?960:330,230+u*u*240,1.3)}
  stock(k,{gold:.35});bars(k,3.5);
}
function gooseBlink(k){
  backdrop(k,'#8fc0c8','#d9a060');
  k.art(goose,600-206*3.6,360+180*3.6,{scale:3.6});
  if(k.on(80.3,80.55)){k.circle(600,360,24,'#f7f4ec');k.line([[578,364],[622,364]],'#1b2229',7)}
  stock(k);bars(k);
}
function intermission(k){
  k.bg('#3a0f14');k.rays(640,360,'#5a1a1c',{count:20,speed:.01});
  k.rr(250,160,780,400,18,'#f0e0bc',{stroke:'#e8b63f',width:12});
  k.kinetic('INTERMISSION',640,292,{start:81.1,size:92,...SERIF,fill:'#8e2b26',style:'slam',by:'char',stagger:.03});
  k.text('Please do not move.',640,368,{size:34,...SERIF,fill:'#4a2416'});
  k.text('They are still looking at each other.',640,416,{size:34,...SERIF,fill:'#4a2416'});
  k.art(basket,640,530,{scale:1.2});for(let i=0;i<3;i++)A.sock(k,590+i*50,452+Math.sin(k.t*4+i*2)*8,.55,Math.sin(k.t*3+i)*20);
  k.grain(.16);k.oldFilm(.7);bars(k);
}
// Something tiny.
function sockFall(k){
  const u=k.p(86,89.2,'linear'),land=k.t>=89.2;
  const y=land?480:mix(60,480,u),x=640+Math.sin(u*9)*120*(1-u);
  k.stage3d({x:640,y:360,z:k.tween(86,90,0,150),focus:1000,aperture:40},[
    {z:2400,draw:()=>k.layer({x:640,y:360,scale:2.6},()=>k.layer({x:-640,y:-360},()=>inside(k,{dim:.2})))},
    {z:1800,draw:()=>{k.actor('m',250,900,1.6,{emotion:'nervous',motion:'deadpan'});k.actor('k',1050,900,1.6,{emotion:'excited',motion:'deadpan'})}},
    {z:1000,draw:()=>{k.rect(-300,502,1900,300,'#b9915c');k.rect(-300,496,1900,8,'#1b2229');
      A.sock(k,x,y-20,land?1.3:1.3,land?k.tween(89.2,89.5,0,70,'bounce'):Math.sin(u*9)*35);
      if(land){k.ring(660,495,89.2,{color:'#fff3d8',r:240,dur:.8,width:10});k.burst(660,490,89.2,{color:'#fff3d8',count:9,r0:40,r1:110})}}}
  ]);
  if(land)k.text('pip.',830,430,{size:44,...SERIF,fill:'#fff3d8',stroke:'#4a2416',width:8});
  stock(k);bars(k);
}
// Bullet time: the brawl hangs in the air and the camera walks round it.
function brawl(k){
  const t=k.t;
  // sim time: fast, frozen, fast
  const tau=k.keys([[90,0],[90.55,.55,'linear'],[95.4,.72,'linear'],[96,1.35,'linear'],[97,1.6,'linear']]);
  const orbit=k.keys([[90,-240],[90.55,-240],[93,240,'inOut'],[95.4,-60,'inOut'],[97,0]]);
  const zoom=k.keys([[90,0],[92,170,'inOut'],[94,-40,'inOut'],[95.4,90,'inOut'],[97,0]]);
  const roll=k.keys([[90,0],[92,-7],[94,6],[95.4,0]]);
  const fly=(x,y,vx,vy,g=500)=>[x+vx*tau,y+vy*tau+g*tau*tau/2];
  k.stage3d({x:640+orbit,y:360,z:zoom,roll,focus:1000},[
    {z:2300,draw:()=>k.layer({x:640,y:360,scale:3},()=>k.layer({x:-640,y:-360},()=>inside(k,{dim:.2})))},
    {z:1500,draw:()=>{A.dryer(k,640,700,.95,{spin:0,label:'No. 9'});const [gx,gy]=fly(1050,520,-260,-420,420);k.art(goose,gx,gy,{scale:.8,flip:true,rot:-18})}},
    {z:1150,draw:()=>{const [mx,my]=fly(80,760,380,-280);k.actor('m',mx,my,1.3,{motion:'idle',emotion:'angry',rot:38,shadow:false});
      const [kx,ky]=fly(1210,720,-300,-240);k.actor('k',kx,ky,1.3,{motion:'celebrate',from:89,emotion:'excited',rot:-26,shadow:false})}},
    {z:1000,draw:()=>{const [x,y]=fly(560,620,180,-520,560);A.gnome(k,x,y,1.9,{rot:-22+tau*30,arms:1,squint:.6,shadow:false,talk:false});
      for(let i=0;i<16;i++){const [qx,qy]=fly(640,440,(rnd(i,1)-.5)*1300,-rnd(i,2)*520,420);A.quarter(k,qx,qy,14+rnd(i,3)*12,i+orbit*.02)}
      const [jx,jy]=fly(420,480,200,-430);A.jeans(k,jx,jy,.9,-60+tau*90)}},
    {z:680,draw:()=>{for(let i=0;i<7;i++){const [sx,sy]=fly(150+i*170,650,(rnd(i,4)-.5)*300,-300-rnd(i,5)*260);A.sock(k,sx,sy,.8,rnd(i,6)*360+tau*200)}}},
    {z:520,blur:6,draw:()=>{A.lint(k,120,240+tau*80,60,tau*200);A.lint(k,1180,560-tau*90,80,-tau*160);const [bx,by]=fly(330,760,-60,-200);k.art(basket,bx,by,{scale:1.8,rot:-30})}}
  ]);
  stock(k,{gold:.4});
  if(k.on(91,95.2))k.text('(it was about the sock)',640,170,{size:28,...SERIF,italic:true,fill:'#fff3d8',stroke:'#2b160a',width:7});
  bars(k,k.keys([[90,2.76],[90.8,2.2],[95.4,2.2],[96,2.76]]));
}
function tokens(k){
  const u=k.p(97,98,'out'),reveal=k.t>=100.55;
  if(!reveal){
    inside(k,{dim:.15});
    k.cam({zoom:mix(1.15,1,u),shake:12*(1-u)},()=>{
      A.dryer(k,640,640,1.02,{label:'No. 9',note:'TOKENS ONLY'});
      k.actor('m',310,800,1.45,{emotion:'exhausted',motion:'concerned'});k.actor('k',990,810,1.45,{emotion:'excited'});
      A.sock(k,310,265,.9,30);A.lint(k,990,260,40,20);
    });
  }else{
    backdrop(k);k.plate(()=>inside(k),{blur:8});
    k.cam({zoom:k.tween(100.55,104.5,1,1.14,'linear'),y:380},()=>A.gnome(k,640,750,4.7,{squint:.2,look:0,talk:k.on(100.6,104),shadow:false,lw:1.3}));
  }
  stock(k);bars(k);
}
function sunset(k){
  const u=k.p(104.5,110,'linear'),x=mix(0,50,u);
  A.sky(k,{dusk:1,sunX:640,sunY:mix(340,410,u)});A.mesas(k,{color:'#5a2338',y:516,seed:3});
  k.rect(-100,512,1480,320,k.lin(0,512,0,600,'#6a2a2a','#2a0f1c'));
  const who=()=>{
    k.actor('m',430+x,570,.92,{motion:'idle',emotion:'deadpan',shadow:false});
    k.actor('k',720+x,570,.92,{motion:'celebrate',from:104,emotion:'excited',shadow:false});
    const a=k.t*7;const hx=720+x,hy=208;
    k.ellipse(hx,hy,140,34,null,{stroke:'#e8b63f',width:4,dash:[14,12],dashOffset:-k.t*90});
    A.jeans(k,hx+Math.cos(a)*120,hy+Math.sin(a)*30,.6,a*57+90);
    A.gnome(k,585+x,574,.85,{shadow:false});
    k.art(goose,930+x,574,{scale:.55});
  };
  k.castShadow(who,{footY:570,skew:.2,length:.3,alpha:.35,blur:3});
  k.rim(who,{color:'#ffd27a',dx:5,dy:-3});
  k.grade('golden',.25);k.grain(.14);k.flare(640,mix(300,370,u),{color:'#ff9a5a',alpha:.35});
  if(k.t>108.6){const r=k.keys([[108.6,900],[109.4,120,'inOut'],[109.8,120],[110,0,'in']]);const c=k.ctx;c.save();c.beginPath();c.rect(-50,-50,1400,850);c.arc(585+x,510,r,0,TAU,true);c.fillStyle='#000';c.fill();c.restore()}
  bars(k);
}
function credits(k){
  k.bg('#1a0a08');A.mesas(k,{color:'#3a1620',y:720,seed:11});
  const rows=['HIGH NOON RINSE','','Matthew ........ himself','Kyle ........ also himself','Clement ........ 9 inches of pure waiting','Mrs. Petrakis ........ bolted hampers','Sheriff Gord ........ still on lunch','Undertaker ........ just measuring','Goose ........ kept his hat on','Dryers No. 1 to 8 ........ in our hearts','','One sock was harmed. It was already damp.','No quarters were accepted.'];
  const y=mix(590,-250,k.p(110,114.8,'linear'));
  rows.forEach((t,i)=>{if(t)k.text(t,640,y+i*51,{size:30,font:'Lora',weight:400,small:true,quiet:true})});
  bars(k);
}
// After the credits: somebody had a token.
function ding(k){
  const open=k.t>=116.6?1:0;
  inside(k,{dim:k.t<116.6?.55:.15});
  k.cam({zoom:k.tween(115.6,119.8,1,1.18,'inOut'),y:390,shake:k.t<116.6?3:0},()=>{
    A.dryer(k,640,640,1.08,{label:'No. 9',open,spin:open?0:9});
    if(open){const q=ease.back(clamp((k.t-116.9)/.5));k.layer({x:640,y:470,scale:q},()=>{
      for(let i=0;i<46;i++){const a=i/46*TAU;k.circle(Math.cos(a)*88,6+Math.sin(a)*68,28+rnd(i,3)*16,i%3?'#ffffff':'#eef2f4')}
      k.art(goose,-125,128,{scale:.74});
      A.quarter(k,118,40,24,.2,{token:true})});}
  });
  stock(k,{gold:.3});bars(k);
  if(k.on(116.6,117.9))k.text('DING',990,260,{size:90,...SERIF,fill:'#ffd76a',stroke:'#4a0f14',width:12,rot:8});
  if(k.on(117.9,120)){k.text('honk.',990,300,{size:60,...SERIF,fill:'#fff3d8',stroke:'#4a2416',width:10,rot:-6});
    k.text('(he had a token the whole time)',320,190,{size:30,...SERIF,italic:true,fill:'#fff3d8',stroke:'#2b160a',width:7})}
  k.fade(119.6,120,{out:true});
}

const shots=[[0,coldOpen],[3.2,vastWide],[8,outOfOrder],[12,title],[18,walkIn],[21.5,gooseShot],[29.5,colossus],[34.6,truth],[38.5,widowShot],[41.6,undertaker],[44.7,sheriff],[47,parley],
  [55,triple],[60.5,hands],[62.7,six],[64.8,overhead],[67,zoomGnome],[69.6,zoomMen],[72,clock],
  [73.8,k=>{pauseWide(k);counter(k)}],[75.5,k=>{pauseEyes(k,'k');counter(k)}],[76.8,k=>{pauseEyes(k,'m');counter(k)}],[78,k=>{pauseEyes(k,'c');counter(k)}],[79.4,k=>{gooseBlink(k);counter(k)}],
  [81,intermission],[83.6,k=>{pauseWide(k,{late:true});counter(k)}],[86,sockFall],[90,brawl],[97,tokens],[104.5,sunset],[110,credits],[115.6,ding]];

export default defineFilm({
  id:'high-noon-rinse',title:'HIGH NOON RINSE',tagline:'One dryer. Three wet men. One of them is nine inches tall.',seconds:120,
  cast:{m:N.cast.m,k:N.cast.k,p:N.cast.p,g:{...N.cast.g,name:'Sheriff Gord'},u:{name:'Undertaker',rig:rig('2001_tall_robot_service_butler')}},
  lines,
  draw(k){
    k.captionStyle={y:655,size:30,accent:'#ffb347',fill:'#fff3d8',bg:'#0b0503e6'};
    let shot=shots[0][1];for(const [at,fn] of shots)if(k.t>=at)shot=fn;
    shot(k);
  },
  sound(s){
    // an original whistled theme over a galloping pluck
    const ride={bpm:100,chords:'Am Am F E',drums:{wood:'x..xx...x..xx.x.',kick:'x.......x.......'},parts:[{voice:'pluck',mode:'arp',octave:3,pattern:'x.xxx.xx',gain:.45},{voice:'bass',mode:'root',octave:2,pattern:'x.......x...x...'}]};
    s.q('riser_short',0,{gain:.4});s.bed('wind_breeze',0,12,.5);
    s.music({bpm:100,chords:'Am',parts:[{voice:'strings',pattern:'x...............',octave:3,length:16}]},{from:0,to:3.2,gain:.3});
    s.music({...ride,melody:[{voice:'whistle',notes:'A5:2 E6:6 D6:2 C6:2 B5:4 A5:8 -:8 C6:2 D6:2 E6:8 G#5:4 B5:12'}]},{from:3.2,to:12,gain:.55});
    for(let i=0;i<8;i++)s.q('carton_thump',8.15+i*.3,{gain:.45,rate:.9+i*.03});
    s.q('gameshow_correct',10.8,{gain:.3});
    s.q('impact_boom',12.5,{gain:.45});s.q('impact_boom',13.3,{gain:.5,rate:1.2});
    s.music({bpm:100,chords:'Am F G E',drums:{boom:'x.......x.......',snare:'....x.......x.xx'},parts:[{voice:'brass',pattern:'x.......x..x....',octave:3,gain:.35},{voice:'bass',mode:'root',octave:2,pattern:'x..xx...'}],
      melody:[{voice:'brass',notes:'E5:6 A5:2 A5:8 G5:4 E5:4 F5:8 E5:16',gain:.5}]},{from:12.5,to:18,gain:.6});
    s.music(ride,{from:18,to:28.2,gain:.4,fadeOut:.05});s.bed('amb_studio_room',18,55,.25);
    for(let i=0;i<6;i++)s.q('footstep_wood',18.1+i*.55,{gain:.45});
    s.q('commercial_pop',22.7,{gain:.4});s.q('goose_honk',28.3,{gain:.55});
    s.q('impact_boom',29.5,{gain:.5,rate:.7});
    s.music({bpm:60,chords:'Am',parts:[{voice:'choir',pattern:'x...............',octave:3,length:16},{voice:'sub',mode:'root',octave:1,pattern:'x.......',length:6}]},{from:29.5,to:34.6,gain:.5});
    s.music({bpm:100,chords:'C',melody:[{voice:'marimba',notes:'E5:2 C5:2 G4:8'}]},{from:35.3,to:38.5,gain:.5});
    s.music(ride,{from:38.5,to:54.8,gain:.3});
    s.q('door_slam',39.5,{gain:.45});s.q('drawer_metal',41.8,{gain:.45});s.q('commercial_pop',45.5,{gain:.35});
    // standoff: every panel is a drum hit, then the clock speeds up
    for(const t of [55,55.6,56.2])s.q('impact_thud',t,{gain:.5});
    s.music({bpm:100,chords:'Am Bb Am E',drums:{wood:'x...x...x...x...',boom:'x...............',shaker:'x.x.x.x.'},parts:[{voice:'strings',pattern:'x.x.x.x.x.x.x.x.',mode:'root',octave:3,gain:.35},{voice:'sub',mode:'root',octave:1,pattern:'x.......'}],
      melody:[{voice:'whistle',notes:'-:8 E6:6 F6:2 E6:8 -:8 A5:2 E6:14 -:8 F6:4 E6:4 D#6:4 E6:12'}]},{from:55,to:67,gain:.55});
    for(const t of [62.7,62.9,63.1,63.4,63.7,64])s.q('camera_click',t,{gain:.5});
    s.q('riser_long',67,{gain:.45});s.q('reverse_swell',70.5,{gain:.45});
    s.music({bpm:120,chords:'E',drums:{wood:'xxxxxxxx'},parts:[{voice:'strings',pattern:'x...............',octave:4,length:32}]},{from:67,to:72.8,gain:.4,fadeOut:.02});
    s.q('impact_metal_clang',72.8,{gain:.5});
    // the pause: nothing but wind and small noises
    s.bed('wind_breeze',73.2,81,.5);s.q('water_splash',77.6,{gain:.12,rate:2});s.q('commercial_pop',80.3,{gain:.2,rate:1.8});
    s.music({bpm:112,chords:'C F G C',drums:{shaker:'x.x.'},parts:[{voice:'organ',pattern:'..x...x.',octave:4},{voice:'bass',mode:'root',octave:2,pattern:'x...x...'}],melody:[{voice:'marimba',notes:'G5:2 E5:2 C5:2 E5:2 A5:4 F5:4 B5:2 G5:2 D5:4 C6:8',loop:true}]},{from:81,to:83.55,gain:.4,fadeOut:.02});
    s.bed('wind_breeze',83.6,89.2,.35);s.q('whoosh_slow',86.2,{gain:.25,rate:.7});
    s.q('commercial_pop',89.2,{gain:.6,rate:1.6});s.q('crowd_gasp',89.6,{gain:.55});
    s.q('impact_crash',90,{gain:.45});s.q('whoosh_slow',90.6,{gain:.45,rate:.6});s.q('whoosh_slow',93,{gain:.4,rate:.5});s.q('goose_honk',92,{gain:.3,rate:.5});
    s.music({bpm:100,chords:'Am F C E',parts:[{voice:'choir',pattern:'x...............',octave:4,length:16},{voice:'strings',pattern:'x...............',octave:3,length:16}],melody:[{voice:'whistle',notes:'A5:8 E6:8 F6:8 E6:8 C6:8 B5:8'}]},{from:90,to:95.4,gain:.55});
    s.q('impact_crash',96,{gain:.55});s.q('impact_metal_clang',97,{gain:.45,rate:.8});s.bed('amb_studio_room',97,104.5,.3);
    s.q('music_sad_trombone',102.9,{gain:.3});
    s.music({bpm:92,chords:'C G Am F C G C C',drums:{wood:'x..xx...',kick:'x.......x.......'},parts:[{voice:'pluck',mode:'arp',octave:3,pattern:'x.xxx.xx'},{voice:'bass',mode:'root',octave:2,pattern:'x.......x.......'}],
      melody:[{voice:'whistle',notes:'E5:4 G5:4 C6:8 D6:4 B5:4 G5:8 C6:4 E6:4 A5:8 G5:6 F5:2 E5:8 G5:4 C6:12'}]},{from:104.5,to:115.4,gain:.55,fadeOut:1});
    for(let i=0;i<6;i++)s.q('whoosh_fast',104.8+i*.9,{gain:.18,rate:.7});
    s.bed('dishwasher_hum',115.6,116.6,.6);s.q('microwave_ding',116.6,{gain:.6});s.q('goose_honk',117.9,{gain:.6});
    s.music({bpm:100,chords:'C',melody:[{voice:'whistle',notes:'G5:2 C6:2 E6:2 G6:8'}]},{from:118.4,to:120,gain:.4});
  }
});
