// GHOST TACOS: two broke line cooks, one secret salsa, three Victorian ghosts with notes on the plating.
import {defineFilm,clamp,mix,ease} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import {disclosure,truck,galley,counter,taco,plated,salsa,ghost,scorecard,vapour} from './haunted-food-truck-art.mjs';

const L=(from,to,who,text)=>({from,to,who,text});
const lines=[
  L(.3,3.4,'a','That garnish is a disgrace.'),
  L(12.4,15.6,'m','Zero tacos sold. A personal best.'),
  L(15.8,19,'k','A moth looked at the menu!'),
  L(19.2,22.6,'m',"Rent's due at dawn. I have a plan."),
  L(22.8,26,'k',"Is it the jar? Say it's the jar."),
  L(26.6,29.8,'m','Secret salsa. Never opened.'),
  L(30,33.6,'k',"The label says 'never at midnight'."),
  L(33.8,36.6,'m',"It's a suggestion."),
  L(48.2,51.2,'a','Lady Plumm. Deceased. Peckish.'),
  L(51.4,54.4,'c','Colonel Bramble. Also deceased.'),
  L(54.6,57.4,'g','Grimsby. I carry the forks.'),
  L(57.8,60.6,'k','Table for three? We have a kerb!'),
  L(64.2,66.6,'a','What is this?'),
  L(66.8,69,'m',"Al pastor. It's our best."),
  L(69.2,72.6,'a','It is leaning. Food must never lean.'),
  L(72.8,76.2,'c','The lime is facing the wrong county!'),
  L(76.4,79.4,'g','I have seen tidier shipwrecks.'),
  L(80.4,82.6,'m','Fine. We plate fancy.'),
  L(89.2,92,'a','A tower of tacos? Vulgar.'),
  L(95,97.8,'c','We shall haunt until it is correct.'),
  L(98,100.4,'g','We have no other plans. Ever.'),
  L(101,103.6,'m','Kyle. This is the last shell.'),
  L(103.8,106.4,'k',"Relax. I've got very steady..."),
  L(109.6,112,'a','...Who did this?'),
  L(112.2,114.6,'k','Gravity. He works nights.'),
  L(115,118.6,'a','Rustic. Honest. Utterly ruined. Ten.'),
  L(118.8,122.4,'c',"It's how Mother used to drop it."),
  L(124.2,127.4,'m',"Ghost money. It's worth nothing."),
  L(127.6,131,'g','We also haunted your landlord.'),
  L(131.2,133.6,'k','Best. Customers. Ever.')
];

const sh=(k,id,o)=>asset('shot.'+id).run(k,o);
const bust=(k,id,x,scale,o={},face=290)=>k.actor(id,x,face+345*scale,scale,{shadow:false,...o});
const spook=(k,id,x,scale,o={},face=290)=>ghost(k,id,x,face+345*scale,scale,{hat:id==='c',...o});
const apron=(k,x,y,s)=>place(k,'creature.apron',x,y,{scale:s});
// A cook in his apron, feet at x,y.
function cook(k,id,x,y,s,o={}){k.actor(id,x,y,s,o);apron(k,x,y,s)}
function closeCook(k,id,x,s,o={},face=290){const y=face+345*s;k.actor(id,x,y,s,{shadow:false,...o});apron(k,x,y,s)}
function street(k){place(k,'set.night-high-street',640,720);k.rect(0,0,1280,720,'#08102a',{alpha:.35})}
function kerb(k){k.rect(0,620,1280,100,'#1a2030');for(let x=0;x<1280;x+=190)k.rect(x,668,90,10,'#ffd23f55')}
function hatch(k,{m='nervous',kk='celebrate',from=12}={}){cook(k,'m',-190,70,.9,{motion:m,from});if(kk)cook(k,'k',-20,70,.9,{motion:kk,from})}
function bokeh(k){for(let i=0;i<40;i++){const u=(k.rnd(i,1)+k.t*.02*(1+k.rnd(i,2)))%1;k.circle(k.rnd(i,3)*1280,720-u*720,2+k.rnd(i,4)*4,'#b6ffd6',{alpha:.45*Math.sin(u*Math.PI)})}}

// 0-4 cold open: a ghost in extreme close-up over a taco.
function coldOpen(k){
  k.bg('#030a10');
  k.cam({zoom:1+k.t*.05},()=>spook(k,'a',640,3.4,{motion:'skeptical',emotion:'suspicious',alpha:.85},260));
  bokeh(k);
  plated(k,1050,560-k.p(.5,3,'out')*20,.8,{neat:.3});
  k.spot([[640,300,520],[1050,540,240]],{dark:.75});
}
// 4-12 title: the truck rolls in under the neon skyline, then the title rises.
function titles(k){
  if(k.t<7.4){
    place(k,'set.neon-city-night',640,720,{dx:k.t*14});kerb(k);
    truck(k,mix(-500,640,ease.out(clamp((k.t-4)/2.6))),650,.95,{serve:()=>hatch(k,{m:'idle',kk:'big-wave',from:4}),rattle:k.t<6.6?3:0});
    k.text('A STREET CORNER. 11:58 PM.',640,110,{size:44,font:'Anton',weight:400,fill:'#ffe9a8',stroke:'#14202b',width:8,alpha:k.p(5,5.4)});
  }else{
    sh(k,'monster-title',{start:7.4,words:['GHOST','TACOS'],back:()=>{place(k,'set.nebula-space',640,720);bokeh(k);for(const [x,s] of [[140,1],[1140,-1]])taco(k,x,360+Math.sin(k.t*3+x)*24,1.1*Math.abs(s))},face:['#eaffd0','#4fe08a'],side:'#14563f'});
    k.text('a RizzTV original about table manners',640,120,{size:32,font:'Lora',italic:true,fill:'#f4ecd8',alpha:k.p(8.8,9.2)});
  }
}
// 12-26 broke: the empty kerb, the two cooks, and the plan.
function broke(k){
  if(k.t<15.7){
    street(k);kerb(k);truck(k,640,660,1.05,{serve:()=>hatch(k,{m:'deadpan',kk:'idle'})});
    place(k,'prop.wooden-sign',1150,640,{scale:.8,text:'SOLD: 0'});
  }else if(k.t<19.1){galley(k);closeCook(k,'k',640,2.3,{motion:'celebrate',from:15.8,emotion:'excited'},250);counter(k,600);sh(k,'character-card',{start:16.2,name:'KYLE',role:'Line cook. Thrilled. Why?',side:'right',y:420,color:'#e0338a'})}
  else if(k.t<22.7){galley(k);closeCook(k,'m',640,2.3,{motion:'point',from:19.2,emotion:'confident'},250);counter(k,600);sh(k,'character-card',{start:19.6,name:'MATTHEW',role:'Line cook. Has a plan.',side:'left',y:420,color:'#1f8a9a'})}
  else{
    k.split([
      {pts:[[0,0],[700,0],[580,720],[0,720]],draw:()=>{galley(k);closeCook(k,'m',330,2,{motion:'nod',from:23},250)}},
      {pts:[[700,0],[1280,0],[1280,720],[580,720]],draw:()=>{galley(k);closeCook(k,'k',950,2,{motion:'surprised',from:23,emotion:'excited'},250)}}
    ],{color:'#ffd23f'});
  }
}
// 26-40 the jar: an insert, the warning, the lid.
function jar(k){
  if(k.t<30){
    galley(k,{glow:.3});counter(k,560);
    k.cam({zoom:mix(1,1.35,k.p(26,30,'inOut')),y:400},()=>{salsa(k,640,590,1.7,{glow:.25});cook(k,'m',270,800,1.2,{motion:'present',from:26.4});place(k,'prop.tomato',920,590,{scale:1.2});place(k,'prop.tomato',1010,600,{scale:.9})});
  }else if(k.t<33.7){
    galley(k,{glow:.4});closeCook(k,'k',370,2.2,{motion:'concerned',from:30,emotion:'nervous'},280);counter(k,590);salsa(k,920,640,2,{glow:.45});
    k.text('NEVER AT MIDNIGHT',920,150,{size:52,font:'Anton',weight:400,fill:'#ffe27a',stroke:'#3a0f14',width:9,alpha:k.p(30.4,30.8),rot:-4});
  }else if(k.t<36.8){
    galley(k,{glow:.5});closeCook(k,'m',640,2.7,{motion:'shrug',from:33.8,emotion:'confident'},270);counter(k,610);
    place(k,'prop.digital-clock',1080,230,{scale:2,text:'11:59'});
  }else{
    galley(k,{glow:clamp(k.t-37)});counter(k,560);
    const pop=k.p(38,38.5,'expoOut');
    salsa(k,640,590,1.7,{glow:clamp((k.t-36.8)/1.2),lid:pop});
    vapour(k,640,300,38);
    place(k,'prop.digital-clock',1080,230,{scale:2,text:'12:00'});
    sh(k,'cartoon-boom',{start:38,x:640,y:270,size:.85,word:'POP!',bits:['#c9362b','#7dffb0','#f4e4bc']});
  }
}
// 40-48 the arrival: fog, moon, the truck shaking, three shapes.
function arrival(k){
  if(k.t<44){
    place(k,'set.twilight-garden',640,720);k.rect(0,0,1280,720,'#06102a',{alpha:.45});
    k.godrays(940,100,{color:'#b6ffd6',alpha:.3});
    truck(k,520,650,.85,{rattle:6,serve:()=>hatch(k,{m:'surprised',kk:'celebrate',from:40})});
    vapour(k,400,430,39,{rise:460});
    for(const [i,id,x] of [[0,'a',930],[1,'c',1070],[2,'g',1190]])ghost(k,id,x,mix(900,640,k.p(41+i*.5,42.4+i*.5,'out')),.75,{alpha:.75*k.p(41+i*.5,42+i*.5),hat:id==='c'});
  }else{
    const panel=id=>()=>{place(k,'set.moonlit-bedsit',640,720);k.rect(0,0,1280,720,'#04202a',{alpha:.6});spook(k,id,640,2.3,{motion:'arms-folded'},280)};
    sh(k,'triple-standoff',{start:44,panels:[panel('a'),panel('c'),panel('g')],hits:[0,.8,1.6],color:'#7dffb0'});
  }
  k.grade('cold',.4);
}
// 48-64 introductions, then Kyle offers the kerb.
function intros(k){
  const room=()=>{place(k,'set.heritage-portrait-curtain',640,720);k.rect(0,0,1280,720,'#04202a',{alpha:.45});bokeh(k)};
  if(k.t<51.3){room();spook(k,'a',640,2.1,{motion:'bow',from:48.2},260);k.text('LADY AGATHA PLUMM  1841-1887',640,100,{size:44,font:'Cardo',fill:'#f4e4bc',stroke:'#14202b',width:8})}
  else if(k.t<54.5){room();spook(k,'c',640,2.1,{motion:'salute',from:51.4},270);k.text('COLONEL BRAMBLE  1819-1887',640,80,{size:44,font:'Cardo',fill:'#f4e4bc',stroke:'#14202b',width:8})}
  else if(k.t<57.6){room();spook(k,'g',640,2.1,{motion:'present',from:54.6},260);place(k,'prop.giant-spoon',930,590,{scale:1.2,rot:-14});k.text('GRIMSBY  BUTLER, STILL',640,100,{size:44,font:'Cardo',fill:'#f4e4bc',stroke:'#14202b',width:8})}
  else{
    street(k);kerb(k);truck(k,330,650,.75,{serve:()=>hatch(k,{m:'nervous',kk:null})});
    cook(k,'k',640,660,1.05,{motion:'present',from:57.8});
    ghost(k,'a',860,650,1,{motion:'skeptical',from:58});ghost(k,'c',1020,650,1,{hat:true});ghost(k,'g',1170,650,1,{});
    k.text('KERB FOR 3 (NO CHAIRS)',300,110,{size:34,font:'Anton',weight:400,fill:'#ffe9a8',stroke:'#14202b',width:7});
  }
}
// 64-80 the first tasting: overhead plate, and three complaints.
function overhead(k){
  k.bg('#6b4526');for(let y=0;y<720;y+=90)k.rect(0,y,1280,4,'#4a2c14');
  place(k,'prop.dinner-plate',640,480,{scale:2.4});
  k.layer({x:640,y:420,rot:-13},()=>taco(k,0,0,2.3,{neat:.75}));
  place(k,'prop.teacup',210,520,{scale:1.6});place(k,'prop.giant-spoon',1080,600,{scale:1.1,rot:30});
}
function tasting(k){
  const set=()=>{street(k);k.rect(0,0,1280,720,'#04202a',{alpha:.35})};
  if(k.t<66.7){k.cam({zoom:mix(1.25,1,k.p(64,66.7,'out'))},()=>overhead(k))}
  else if(k.t<69.1){galley(k);closeCook(k,'m',640,2.4,{motion:'present',from:66.8},260);counter(k,600);plated(k,1040,590,.8,{neat:.75})}
  else if(k.t<72.7){
    set();spook(k,'a',420,2.4,{motion:'point',emotion:'angry'},260);plated(k,960,520,1.1,{neat:.75});
    const u=k.p(70.6,72,'inOut');k.line([[960,250],[960,450]],'#ffffff',4,{alpha:u});k.line([[960,450],[960+90*u,260]],'#ff5a4a',7,{alpha:u});
    k.text('LEAN: 11 DEGREES',960,190,{size:40,font:'Anton',weight:400,fill:'#ff8a7a',stroke:'#14202b',width:7,alpha:k.p(70.8,71.1)});
  }else if(k.t<76.3){
    set();k.cam({rot:6,zoom:1.1},()=>spook(k,'c',480,2.5,{motion:'argue',emotion:'angry'},270));
    k.rr(850,300,380,214,12,null,{stroke:'#f4ecd8',width:14});k.layer({clip:[850,300,380,214,12]},()=>k.layer({x:850,y:300,sx:380/1280,sy:214/720},()=>place(k,'set.mesa-desert',640,720)));taco(k,1040,470,.6);
    k.text('WRONG COUNTY',1040,270,{size:46,font:'Anton',weight:400,fill:'#d8ff7a',stroke:'#14202b',width:8,rot:5,alpha:k.p(73.6,73.9)});
  }else{
    set();spook(k,'g',640,2.6,{motion:'deadpan'},260);
    scorecard(k,190,400,'2',77);scorecard(k,1090,400,'1',77.5);
  }
}
// 80-95 plating montage: tweezers, towers, a candlelit disaster.
function montage(k){
  if(k.t<82.8){galley(k);closeCook(k,'m',640,2.2,{motion:'arms-folded',from:80.4,emotion:'confident'},250);counter(k,600);place(k,'prop.chef-knife',980,620,{scale:2,rot:-20})}
  else if(k.t<89){
    const n=Math.min(2,Math.floor((k.t-82.8)/2.05)),u=k.t-82.8-n*2.05;
    if(n===0){galley(k);counter(k,500);cook(k,'m',300,760,1.25,{motion:'typing',from:82.8});plated(k,800,520,1.3,{neat:1,sprig:u>.8})}
    else if(n===1){place(k,'set.candlelit-restaurant',640,720);plated(k,640,540,1.2,{sprig:true});cook(k,'k',1060,720,1.1,{motion:'carry',from:84.9})}
    else{galley(k);counter(k,600);cook(k,'m',250,760,1.2,{motion:'haul',from:86.9});for(let i=0;i<7;i++)if(u>i*.2)taco(k,700+Math.sin(i*2+k.t*3)*i*3,590-i*62,1.05,{neat:1})}
    k.text(['ATTEMPT 4: ONE SPRIG','ATTEMPT 19: MOOD LIGHTING','ATTEMPT 46: ARCHITECTURE'][n],640,100,{size:46,font:'Anton',weight:400,fill:'#ffe9a8',stroke:'#14202b',width:8});
    sh(k,'loop-counter',{label:'PLATES',steps:[[82.8,4],[84.85,19],[86.9,46]],x:990,y:170});
  }else{
    const fall=k.p(91.6,92.6,'in');
    street(k);spook(k,'a',360,2,{motion:'skeptical',emotion:'deadpan'},270);
    k.layer({x:920,y:640,rot:fall*75},()=>{for(let i=0;i<6;i++)taco(k,0,-i*70,1,{neat:1-fall*.6})});
    sh(k,'comic-balloon',{start:92.6,end:95,text:'PLOP!',x:920,y:250,tail:[920,520],shout:true,size:64});
  }
}
// 95-101 the threat: the truck is properly haunted.
function haunting(k){
  if(k.t<97.9){
    sh(k,'stomp-quake',{hits:[95.3,96.2,97.1],amp:24,floor:660,scene:()=>{galley(k,{glow:.6});cook(k,'m',300,700,1,{motion:'flail',from:95});cook(k,'k',980,700,1,{motion:'celebrate',from:95});spook(k,'c',640,1.8,{motion:'argue',emotion:'angry'},230);
      for(let i=0;i<9;i++){const a=k.t*2.2+i*.7;k.layer({x:640+Math.cos(a)*480,y:330+Math.sin(a)*210,rot:a*60},()=>i%3===0?taco(k,0,0,.5):place(k,i%3===1?'prop.teacup':'prop.tomato',0,30,{scale:.8}))}}});
  }else{
    place(k,'set.nebula-space',640,720);bokeh(k);
    k.kaleido(()=>{k.bg('#06202a');ghost(k,'g',850,560,.8,{alpha:.7})},{n:8,spin:(k.t-98)*.15});
    spook(k,'g',640,2.4,{motion:'deadpan'},260);
  }
}
// 101-115 the last shell: suspense, the fumble, bullet time, silence.
function fallingTaco(k,u){
  k.layer({x:mix(520,780,u),y:mix(250,560,u*u),rot:u*360},()=>taco(k,0,0,1.5,{neat:1-u*.4}));
}
function lastShell(k){
  if(k.t<103.7){galley(k);closeCook(k,'m',640,3,{motion:'nervous',emotion:'nervous'},260);counter(k,620);taco(k,1040,640,1.4);k.letterbox(mix(1.78,2.39,k.p(101,102)))}
  else if(k.t<106.5){galley(k);closeCook(k,'k',420,2.4,{motion:'carry',from:103.8},260);counter(k,600);plated(k,800,470+Math.sin(k.t*19)*k.p(104.8,106.4)*16,.9);k.letterbox(2.39)}
  else if(k.t<109.4){
    const u=.5*k.p(106.5,109.4,'linear')+.1;
    galley(k);k.cam({zoom:1+(k.t-106.5)*.12,rot:(k.t-106.5)*4},()=>{ghost(k,'a',220,760,1.3,{motion:'surprised',from:106.5});ghost(k,'c',1090,760,1.3,{hat:true,motion:'surprised',from:106.5});fallingTaco(k,u)});
    k.text('N O O O O',640,190,{size:80,font:'Anton',weight:400,fill:'#ffffff',stroke:'#14202b',width:9,alpha:k.p(106.8,107.2)});
    k.letterbox(2.39);
  }else if(k.t<112.1){galley(k);spook(k,'a',640,2.8,{motion:'surprised',emotion:'suspicious'},270);plated(k,1030,570,.8,{neat:0})}
  else{galley(k);closeCook(k,'k',640,2.3,{motion:'shrug',from:112.2,emotion:'excited'},260);counter(k,590);plated(k,1030,600,.8,{neat:0})}
}
// 115-124 the verdict: perfect scores and a weeping colonel.
function verdict(k){
  if(k.t<118.7){
    place(k,'set.velvet-stage-curtain',640,720,{open:.55});
    ghost(k,'a',640,640,1.25,{motion:'celebrate',from:115,alpha:.9});ghost(k,'c',320,650,1.1,{hat:true});ghost(k,'g',960,650,1.1,{});
    for(const [i,x] of [320,640,960].entries())scorecard(k,x,430,'10',116.6+i*.3);
    sh(k,'confetti-rain',{start:117,count:90});
  }else{
    place(k,'set.sunset-beach-jetty',640,720);spook(k,'c',520,2.5,{motion:'concerned',emotion:'warm'},270);
    for(let i=0;i<4;i++){const u=(k.t*.8+i*.25)%1;k.ellipse(470+(i%2)*110,290+u*200,7,12,'#bfe8ff',{stroke:'#4a86b0',width:3,alpha:1-u})}
    plated(k,1000,520,1,{neat:0});k.grade('golden',.35);
  }
}
// 124-134 payment, and the best customers ever.
function payment(k){
  if(k.t<127.5){
    galley(k);closeCook(k,'m',400,2.2,{motion:'deadpan',emotion:'deadpan'},250);counter(k,560);
    for(let i=0;i<26;i++){const d=124+i*.07,u=k.p(d,d+.5,'in');if(k.t>d)place(k,'prop.gold-coin',760+k.rnd(i,1)*360,mix(-60,640-k.rnd(i,2)*70,u),{scale:.8,turn:i+k.t})}
    k.text('LEGAL TENDER UNTIL 1887',930,170,{size:36,font:'Anton',weight:400,fill:'#ffe27a',stroke:'#14202b',width:7,alpha:k.p(124.6,125)});
  }else if(k.t<131.1){
    street(k);kerb(k);spook(k,'g',330,2,{motion:'present',from:127.6},270);
    place(k,'prop.smiling-clipboard',900,560,{scale:2});
    k.text('RENT: FORGIVEN (SCREAMING)',890,160,{size:40,font:'Anton',weight:400,fill:'#9dffc4',stroke:'#14202b',width:8,alpha:k.p(128.4,128.8)});
  }else{
    place(k,'set.toy-city-sunset',640,720,{night:true});kerb(k);truck(k,450,660,.95,{sign:'GHOST TACOS',serve:()=>hatch(k,{m:'triumphant',kk:'celebrate',from:131})});
    for(let i=0;i<4;i++)ghost(k,['a','c','g','a'][i],900+i*105,650-i*6,.8-i*.05,{hat:i===1,alpha:.8*k.p(131.2+i*.3,131.8+i*.3)});
  }
}
// 134-146 credits with a ghost walking past, then the salsa's last word.
function ending(k){
  if(k.t<140){
    sh(k,'parade-credits',{start:134,dur:6,rows:['GHOST TACOS','Cooks ........ Matthew & Kyle','Plating notes ........ the deceased','Salsa ........ unlicensed'],walker:()=>{taco(k,0,-10,1);place(k,'creature.top-hat',0,285,{scale:.9})}});
  }else if(k.t<143.6){
    galley(k,{glow:1});counter(k,560);salsa(k,640,590,1.7,{glow:1,lid:k.p(141,141.4,'expoOut')});vapour(k,640,300,141);
    k.text('NEXT SEATING: THE ROMANS',640,130,{size:54,font:'Anton',weight:400,fill:'#d8ff7a',stroke:'#14202b',width:9,alpha:k.p(141.3,141.7)});
  }else{
    sh(k,'end-iris',{start:143.6,close:.8,scene:()=>{galley(k,{glow:1});salsa(k,640,590,1.7,{glow:1})},x:640,y:460,title:'THE END',sub:'No tacos were leaning.'});
  }
}

const shots=[[4,coldOpen],[12,titles],[26,broke],[40,jar],[48,arrival],[64,intros],[80,tasting],[95,montage],[101,haunting],[115,lastShell],[124,verdict],[134,payment],[Infinity,ending]];

export default defineFilm({
  id:'haunted-food-truck',title:'GHOST TACOS',tagline:'The dead have notes on your plating.',seconds:147,
  cast:{
    m:{...asset('character.matthew-carry-on'),name:'Matthew'},
    k:{...asset('character.kyle-carry-on'),name:'Kyle'},
    a:{...asset('character.coder'),name:'Lady Plumm'},
    c:{...asset('character.air-captain'),name:'Colonel Bramble'},
    g:{...asset('character.claims-agent'),name:'Grimsby'}
  },
  lines,
  draw(k){
    shots.find(([to])=>k.t<to)[1](k);
    for(const at of [4,12,26,40,48,64,80,95,101,115,124,134])k.wipe(at,{type:'bars',colors:['#14563f','#7dffb0','#14202b'],dur:.36});
    k.grain(.05);
    disclosure(k);
  },
  sound(s){
    const music=(id,from,to,gain=.4,o={})=>s.music(asset('music.'+id).tune,{from,to,gain,...o});
    const cue=(id,at,o)=>asset('sound.'+id).cue(s,at,o);
    music('horror-music-box',0,4,.5);music('jingle-oompah',4,12,.45);music('limp-uke',12,26,.35);
    music('caper-case-joint',26,38,.35);music('horror-creep',38,48,.45);music('horror-music-box',48,64,.35);
    music('gameshow-thinking',64,80,.3);music('caper-marimba',80,92,.4);music('sad-bells',92,95,.35);
    music('horror-chase',95,101,.4);music('noir-held-breath',101,106.4,.45);music('epic-awakening',106.4,109.4,.45);
    music('noir-held-breath',109.4,115,.2);music('epic-triumph',115,118.7,.3);music('tender-piano',118.7,124,.4);
    music('jingle-oompah',124,134,.35);music('hymn-jaunty',134,140,.4);music('horror-music-box',140,147,.45,{fadeOut:.6});
    s.bed('amb_outdoor_street',0,147,.12);
    cue('haunted-house',0,{gain:.5});
    s.q('door_close',6.6,{gain:.5});
    for(const at of [7.5,8.1])s.q('impact_thud',at,{gain:.7});
    cue('rimshot-button',17.8,{gain:.4});
    cue('magic-poof',37.1,{gain:.8});cue('explosion-thud',38,{gain:.5});
    for(const [i,at] of [44,44.8,45.6].entries())s.q('commercial_pop',at,{gain:.45,rate:.6+i*.15});
    for(const at of [48.1,51.3,54.5])s.q('whoosh_fast',at,{gain:.4});
    cue('stamp-approval',77,{gain:.6});cue('stamp-approval',77.5,{gain:.6,pan:.4});
    for(const at of [82.8,84.85,86.9])s.q('commercial_sparkle',at,{gain:.35});
    cue('slapstick-tumble',91.6,{gain:.5});
    for(const at of [95.3,96.2,97.1])s.q('impact_thud',at,{gain:.8});
    cue('kitchen-disaster',109.4,{gain:.6});
    cue('crowd-ovation',116.6,{gain:.35});
    for(let i=0;i<10;i++)s.q('commercial_pop',124+i*.16,{gain:.35,rate:1.4+i*.05});
    cue('magic-poof',140.4,{gain:.7});
    s.q('impact_thud',143.8,{gain:.6});
  }
});
