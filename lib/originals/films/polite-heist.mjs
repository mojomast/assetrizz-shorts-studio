import {defineFilm,mix} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import {ember,feedback,galleryDoor,thankYou} from './polite-heist-art.mjs';

const INK='#071316', MINT='#aee6db', AMBER='#ffba70', PAPER='#f3e2c7';
const MONO='DejaVu Sans Mono';
const WALLS=new Map(['marble-column-hall','corridor-glass-door','laser-vault','noir-window-light','blueprint-floor-plan','neon-loft-window','night-loading-dock'].map(id=>[id,asset('set.'+id)]));
const wall=(k,id,opts)=>place(k,WALLS.get(id),640,720,opts);
const prop=(k,id,x,y,opts)=>place(k,'prop.'+id,x,y,opts);
const shot=(k,id,opts)=>asset('shot.'+id).run(k,opts);
const push=(k,a,b,z1=1,z2=1.09)=>k.tween(a,b,z1,z2,'inOut');

function label(k,text,x,y,{align='left',fill=MINT,size=23,alpha=1}={}){
  k.text(text,x,y,{font:MONO,weight:700,size,align,fill,alpha});
}
function face(k,id,x,y,{scale=2.85,motion='idle',emotion='suspicious',flip=false,from=0}={}){
  k.actor(id,x,y+scale*334,scale,{motion,emotion,flip,from,shadow:false});
}
function grade(k){
  k.grade('tealOrange',.92);
  k.vignette(.52,'0,9,10');
}
function gallery(k){wall(k,'marble-column-hall');k.rect(0,0,1280,720,'#112d2f',{alpha:.25});}
function vault(k){
  wall(k,'laser-vault',{lasers:false,plinth:false});
  k.rect(0,0,1280,720,'#073539',{alpha:.28});
  k.rect(0,0,1280,720,k.lin(0,0,1280,0,'#071316','#07131600','#07131600','#071316'));
  k.rr(518,151,244,51,3,'#162c30',{stroke:'#8b805f',width:2});
  label(k,'GALLERY 01',640,185,{align:'center',size:21,fill:'#d9c8a2'});
}
function exhibit(k,x,y,s,{jewel=true,note=false}={}){
  prop(k,'museum-plinth',x,y,{scale:s});
  if(jewel)ember(k,x,y-246*s,s*.85);
  if(note)thankYou(k,x+99*s,y-194*s,s*.52);
}

function macro(k,{at,until,take=false}){
  k.bg(k.lin(0,0,1280,720,'#081c20','#204a49','#080e11'));
  k.godrays(670,2,{color:'#ffe2a8',alpha:.19,count:6,spread:.67});
  const z=push(k,at,until,1,1.14),u=take?k.p(100.9,102.3,'inOut'):0;
  k.cam({zoom:z,y:330},()=>{
    prop(k,'velvet-display-cushion',640,645,{scale:1.32});
    k.ellipse(640,466,151,22,'#2a151bd0',{alpha:1-u});
    const gx=640+270*u,gy=361-154*u;
    ember(k,gx,gy,2.75-.6*u,{rot:-8+24*u});
    if(take&&u>0){
      k.layer({x:gx+66,y:gy+23,rot:-11},()=>{
        k.rr(50,10,600,100,22,'#26393e',{stroke:'#121c20',width:5});
        k.rr(-18,-18,132,92,38,k.lin(0,-18,0,74,'#667975','#354747'),{stroke:'#152221',width:4});
        k.line([[-13,14],[37,10],[60,16]],'#82908a',4);
      });
    }
  });
  shot(k,'lint-motes',{count:17,color:'#ffdfa4'});
  if(!take){
    k.rect(60,479,352,77,'#132727f0',{stroke:'#bc975f',width:2});
    label(k,'VELLUM MUSEUM  /  OBJECT 01',78,507,{fill:AMBER,size:19});
    label(k,'THE EMBER OF VELLUM',78,537,{fill:PAPER,size:26});
  }
}

function cold(k){macro(k,{at:0,until:4});}
function setupClose(k,id,at,end,{motion='think',emotion='confident',rot=0}={}){
  k.cam({zoom:push(k,at,end,1,1.075),rot},()=>{
    wall(k,'noir-window-light',{open:.28});
    k.rect(0,0,1280,720,'#11777b',{alpha:.17});
    face(k,id,id==='m'?529:742,319,{scale:3.9,motion,emotion,from:at,flip:id==='k'});
    k.rect(0,510,1280,160,k.lin(0,510,0,650,'#251d1800','#291812'));
  });
}
function coldCrew(k){
  k.split([
    {pts:[[0,0],[743,0],[580,720],[0,720]],draw:()=>{wall(k,'noir-window-light',{open:.26});face(k,'m',382,286,{scale:3.05,emotion:'confident'});}},
    {pts:[[743,0],[1280,0],[1280,720],[580,720]],draw:()=>{wall(k,'neon-loft-window');face(k,'k',906,293,{scale:3.18,motion:'think',emotion:'excited',flip:true,from:4});}}
  ],{color:INK,gap:11});
}
function title(k){
  k.bg(INK);
  k.layer({clip:c=>{c.moveTo(0,0);c.lineTo(595,0);c.lineTo(464,720);c.lineTo(0,720);c.closePath();}},()=>{
    wall(k,'blueprint-floor-plan',{rooms:false});
    k.rect(0,0,680,720,'#09504f',{alpha:.62});
    const u=k.p(10,13,'out');
    for(let i=0;i<4;i++)k.circle(247,343,(70+42*i)*u,null,{stroke:'#b9f5e882',width:i===3?3:1});
    k.line([[57,343],[435,343]],'#b9f5e885',2);
    k.line([[247,146],[247,536]],'#b9f5e885',2);
    ember(k,247,339,1.95+.09*k.wave(.65),{rot:-13});
  });
  const u=k.p(9.1,10,'expoOut');
  k.rect(540,245,692*u,5,AMBER);
  label(k,'RIZZTV ORIGINAL  /  FICTION · SYNTHETIC',552,220,{size:21,alpha:u});
  k.text('THE POLITE',552,351,{font:'Liberation Sans Narrow',weight:700,size:114,tracking:2,fill:PAPER,align:'left',alpha:u,max:652});
  k.text('HEIST',548,488,{font:'Liberation Sans Narrow',weight:700,size:168,tracking:3,fill:AMBER,align:'left',alpha:u});
  label(k,'A CRIME OF GOOD MANNERS',556,548,{alpha:u});
}

const PLAN_ROOMS=[['GALLERY DOORS',330,204],['THE EMBER',650,204],['EXIT',960,204]];
function blueprint(k,opts){
  k.bg('#174173');
  k.layer({y:47,sy:.89},()=>shot(k,'blueprint-plan',opts));
}
function plan(k){
  blueprint(k,{start:15,title:'THE PERFECT PLAN',rooms:PLAN_ROOMS,
    routes:[[[[245,480],[388,374],[652,374]],'M','#b1f4e5',1,2],[[[250,517],[435,463],[656,461],[984,378]],'K',AMBER,4,2.4]]});
  if(k.t>=20){
    const u=k.p(20,21,'out');
    k.line([[778,464],[983,464],[983,500]],AMBER,4,{alpha:u});
    label(k,'OPTIONAL: COMMENT CARD',983,538,{align:'center',fill:AMBER,alpha:u,size:20});
  }
}
function table(k){
  k.cam({zoom:push(k,28,33),y:350},()=>{
    wall(k,'neon-loft-window');
    face(k,'m',368,274,{scale:2.28,motion:'arms-folded',emotion:'confident'});
    face(k,'k',891,266,{scale:2.34,motion:'present',emotion:'excited',flip:true,from:28});
    prop(k,'plank-desk',640,818,{scale:2.35});
    prop(k,'clipboard',648,564,{scale:1.32,rot:16});
  });
}
function arrival(k){
  k.cam({zoom:push(k,33,38,1.03,1.12),x:640,y:360},()=>{
    gallery(k);
    k.bg(k.lin(0,0,0,720,'#111c28b0','#07525644','#10171999'));
    k.line([[458,190],[822,190]],AMBER,3);
    k.text('VELLUM',640,265,{font:'Lora',size:76,weight:600,fill:PAPER});
    label(k,'M U S E U M',640,310,{align:'center',fill:AMBER});
    const u=k.p(33.4,37.4,'inOut');
    k.actor('m',mix(-135,474,u),639,.92,{motion:'walk',from:33.4,emotion:'suspicious'});
    k.actor('k',mix(-342,279,u),641,.9,{motion:'walk',from:33.65,emotion:'excited'});
  });
}

function corridor(k,open){
  wall(k,'corridor-glass-door');
  k.rect(0,0,1280,720,'#15474d',{alpha:.38});
  galleryDoor(k,open);
  k.rr(155,112,250,66,4,'#233b3a',{stroke:'#c5a576',width:2});
  label(k,'GALLERY 01',280,155,{align:'center',fill:PAPER,size:25});
}
function hold(k,{open=1,cross=0,robot=false,reverse=false,waiting=true}={}){
  corridor(k,open);
  k.actor('k',257,613,1.14,{emotion:waiting?'impatient':'warm',motion:waiting?'arms-folded':'idle'});
  k.actor('m',553,617,1.29,{emotion:'warm',motion:open>.25?'present':'idle',from:39.4});
  if(robot||cross>0){
    const x=reverse?mix(1150,838,cross):mix(831,1150,cross);
    k.actor(robot?'r':'g',x,538+cross*67,.78+cross*.43,{motion:'walk',from:robot?50:45,flip:reverse,emotion:'deadpan'});
  }
}
function doorApproach(k){hold(k,{open:k.p(39.4,41,'inOut'),waiting:false});}
function firstGuard(k){hold(k,{cross:k.p(42.5,48.6,'inOut'),waiting:false});}
function guardTraffic(k){
  const cuts=k.t<53?[49,53,true,false]:[53,57,false,true];
  const [a,b,robot,reverse]=cuts;
  hold(k,{cross:k.p(a,a+(b-a)*.89,'inOut'),robot,reverse});
  k.rr(991,138,219,53,3,INK);
  label(k,k.t<53?'DOORS HELD: 02':'DOORS HELD: 03',1100,173,{align:'center',fill:AMBER,size:20});
}
function doorPayoff(k){
  k.cam({zoom:push(k,57,62,1.12,1.2),x:505,y:337},()=>{
    corridor(k,1-.68*k.p(60.5,61.5,'inOut'));
    face(k,'m',507,256,{scale:2.45,emotion:'exhausted',motion:'nervous',from:57});
  });
}

const BEAMS=[[[84,395],[1180,262]],[[110,488],[1200,368]],[[76,534],[1150,483]]];
function beams(k,{bright=1,back=false}={}){
  const pts=back?BEAMS.slice(0,1):BEAMS.slice(1);
  for(const p of pts){
    k.line(p,'#e6513980',18,{alpha:.21*bright});
    k.line(p,'#ff6a55',5,{alpha:.87*bright});
    k.line(p,'#ffd1a3',1.7,{alpha:.9*bright});
    for(const [x,y] of p){
      k.rr(x-14,y-15,28,30,4,'#445757',{stroke:'#172c29',width:3});
      k.circle(x,y,5,'#ff9167',{alpha:bright});
    }
  }
}
function vaultCrane(k,{returning=false}={}){
  const u=returning?k.p(119,124,'inOut'):k.p(62,67,'inOut');
  k.bg('#111e20');
  k.stage3d({x:mix(710,635,u),y:mix(265,389,u),z:mix(-86,26,u),roll:mix(-4,0,u)},[
    {z:1510,draw:()=>k.layer({x:640,y:380,scale:1.98},()=>k.layer({x:-640,y:-380},()=>{vault(k);k.godrays(655,40,{count:7,spread:.57,alpha:.22});}))},
    {z:1070,draw:()=>{beams(k,{back:true,bright:returning?.32:1});exhibit(k,665,575,1.03,{jewel:!returning});}},
    {z:930,draw:()=>{k.actor('m',mix(272,397,u),595,1.15,{motion:'walk',from:returning?119:62,emotion:'suspicious'});k.actor('k',mix(196,912,u),619,.98,{motion:'walk',from:returning?119:62,emotion:'nervous'});}},
    {z:830,draw:()=>beams(k,{bright:returning?.33:1})}
  ]);
  if(!returning)label(k,'THE EMBER GALLERY',82,125);
}
function apologising(k){
  const u=k.p(71.8,75.8,'inOut'),late=k.t>=72;
  k.cam({zoom:push(k,67,77,1.02,1.12),rot:late?-3:0},()=>{
    vault(k);
    beams(k,{back:true});
    exhibit(k,850,580,.92);
    k.actor('m',251,604,1.24,{motion:'hold-low',emotion:'nervous',from:67});
    k.actor('k',mix(464,650,u),603,late?1.16:1.25,{motion:late?'bow':'shrug',emotion:'nervous',from:late?72:67});
    beams(k);
  });
}
function laserClose(k){
  k.cam({zoom:push(k,77,82,1,1.14),rot:-6},()=>{
    vault(k);
    face(k,'k',430,290,{scale:3.2,motion:'bow',emotion:'warm',from:77});
    k.line([[0,470],[1113,362]],'#ff523777',16);
    k.line([[0,470],[1113,362]],'#ffb079',3);
    k.rr(1068,317,109,92,7,'#344444',{stroke:'#879893',width:4});
    k.circle(1096,363,12,k.t>=79?'#9cffab':'#ff825b');
  });
  if(k.t>=79)label(k,'COURTESY ACKNOWLEDGED',1160,485,{align:'right',fill:MINT});
}

function desk(k){
  const u=k.p(82.3,86.4,'inOut');
  vault(k);
  k.actor('m',327,665,1.37,{motion:'hold-low',emotion:'suspicious',from:82});
  k.actor('k',mix(961,829,u),688,1.33,{motion:'walk',emotion:'excited',from:82.3});
  prop(k,'plank-desk',855,775,{scale:1.72});
  prop(k,'clipboard',803,504,{scale:1.42,rot:13});
  k.rr(756,92,430,55,2,INK,{stroke:'#768c7b',width:2});
  label(k,'TELL US HOW WE DID',970,128,{align:'center',fill:PAPER});
}
function formInsert(k,{at=87,reply=false}={}){
  const u=k.p(at,at+5,'inOut');
  k.bg(k.lin(0,0,1280,720,'#11272b','#483829','#0c1618'));
  k.cam({zoom:mix(1,1.1,u),x:640,y:335},()=>{
    const written=reply?1:k.p(96.1,97.85,'linear');
    feedback(k,628,335,.99,{rot:-6,selected:reply||k.t>=93.1,write:written,reply:reply?k.p(146,147.35,'linear'):0});
    if(!reply){
      const x=k.t<95?k.tween(90.5,93.1,1002,809,'out'):mix(503,793,written);
      const y=k.t<95?k.tween(90.5,93.1,448,308,'out'):mix(446,413,written);
      prop(k,'pencil',x+57,y+25,{scale:1.78,rot:198});
    }
  });
}
function formSplit(k){
  k.split([
    {pts:[[0,0],[618,0],[486,720],[0,720]],draw:()=>{vault(k);face(k,'m',268,278,{scale:2.74,motion:'hold-low',emotion:'impatient',from:92});}},
    {pts:[[618,0],[1280,0],[1280,720],[486,720]],draw:()=>k.layer({x:506,y:37,scale:.79},()=>formInsert(k))}
  ],{color:INK,gap:10});
}
function takeaway(k){macro(k,{at:99,until:104,take:true});}
function exit(k){
  const u=k.p(104.3,108,'inOut');
  k.cam({zoom:push(k,104,109,1,1.09),x:640,y:375},()=>{
    wall(k,'night-loading-dock');
    k.actor('m',mix(290,535,u),628,1.21,{motion:k.t<107.5?'walk':'hold-low',from:104.3,emotion:'suspicious'});
    k.actor('k',mix(115,795,u),631,1.11,{motion:k.t<107.5?'walk':'idle',from:104.5,emotion:'warm'});
    const x=mix(340,559,u);
    ember(k,x,462,.41,{rot:15});
    k.rr(x-15,441,22,28,8,'#25383d',{stroke:'#131c20',width:2});
  });
}
function rethink(k){
  k.split([
    {pts:[[0,0],[685,0],[595,720],[0,720]],draw:()=>{wall(k,'noir-window-light',{open:.25});face(k,'k',307,291,{emotion:'nervous',motion:'think',scale:3.05,from:109});}},
    {pts:[[685,0],[1280,0],[1280,720],[595,720]],draw:()=>{vault(k);face(k,'m',933,293,{emotion:'exhausted',motion:'arms-folded',scale:3.15,from:109});}}
  ],{color:INK,gap:10});
}
function reversePlan(k){
  blueprint(k,{start:114,title:'THE PERFECT RETURN',rooms:PLAN_ROOMS,
    routes:[[[[997,402],[840,420],[652,374]],'K',AMBER,.7,2.25],[[[1008,493],[837,492],[650,420]],'M','#b1f4e5',1,2.6]]});
  label(k,'RETURN IT BEFORE ANYONE HAS TO ASK',640,540,{align:'center',fill:AMBER});
}
function returning(k){vaultCrane(k,{returning:true});}
function returned(k){
  const placed=k.p(124.3,126.5,'inOut');
  k.bg(k.lin(0,0,1280,720,'#163639','#2a5550','#141e20'));
  k.godrays(640,0,{color:'#ffe9be',alpha:.3,count:7,spread:.83});
  prop(k,'velvet-display-cushion',612,632,{scale:1.41});
  ember(k,459+112*placed,266+95*placed,2.45,{rot:-9+9*placed});
  const card=k.p(126.1,127.1,'out');
  thankYou(k,956-110*card,470-41*card,1.08);
  shot(k,'lint-motes',{count:13,color:'#ffe5b4'});
}
function guardFinds(k){
  k.cam({zoom:push(k,130,135,1,1.09),x:620,y:345},()=>{
    gallery(k);
    k.actor('g',519,704,1.55,{motion:'think',emotion:'deadpan',from:130});
    exhibit(k,868,606,.99,{note:true});
  });
}
function credits(k){
  k.bg(k.lin(0,0,1280,900,'#142f32',INK));
  k.layer({clip:[0,72,490,576,0]},()=>{
    k.grid({gap:36,color:'#6bbdb235'});
    k.circle(235,349,157,null,{stroke:'#a5e7da65',width:2});
    k.circle(235,349,127,null,{stroke:'#a5e7da65',width:2});
    ember(k,235,346,2.05,{rot:6*k.wave(.6)});
  });
  k.line([[490,139],[490,546]],'#cba871',2);
  label(k,'THE POLITE HEIST  /  END OF FILE',552,181,{fill:AMBER});
  const rows=k.t<139.5?[['THE MASTER PLAN','Matthew'],['PUBLIC RELATIONS','Kyle']]:
    [['THE EMBER OF VELLUM','Returned'],['DOOR DUTY','Ongoing']];
  rows.forEach(([role,name],i)=>{
    label(k,role,554,292+i*129);
    k.text(name,553,348+i*129,{font:'Lora',weight:600,size:58,fill:PAPER,align:'left'});
  });
  label(k,'RIZZTV ORIGINAL  /  FICTION · SYNTHETIC',554,554,{size:19,fill:'#9aada7'});
}
function tag(k){
  const u=k.p(148.55,149.65,'inOut');
  k.cam({zoom:mix(1,1.06,u)},()=>formInsert(k,{at:144.5,reply:true}));
  if(k.t>=148.15)label(k,'LASERS NOW ON LOW',1158,555,{align:'right',fill:AMBER});
  k.fade(149.65,150,{out:true,color:INK});
}

const shots=[
  [0,cold],[4,coldCrew],[9,title],[15,plan],
  [23,k=>setupClose(k,'m',23,28,{rot:-3})],[28,table],[33,arrival],
  [38,doorApproach],[43,firstGuard],[49,guardTraffic],[57,doorPayoff],
  [62,vaultCrane],[67,apologising],[77,laserClose],[82,desk],
  [87,formInsert],[92,formSplit],[95,formInsert],[99,takeaway],
  [104,exit],[109,rethink],[114,reversePlan],[119,returning],[124,returned],
  [130,guardFinds],[135,credits],[144,tag]
];
const lines=[
  [1,3.65,'m','That is the Ember of Vellum.'],
  [4.2,6.65,'k','We taking the little plaque too?'],
  [6.8,8.9,'m','We are not animals.'],
  [16.3,18.9,'m','In, jewel, out. Ninety seconds.'],
  [19.25,22.2,'k','I added time for the comment card.'],
  [23.35,26.15,'m','No detours. We leave no trace.'],
  [28.25,30.35,'k','Can I leave a compliment?'],
  [30.5,32.8,'m','Only if it is untraceable.'],
  [39.1,41.45,'m','After you, officer.'],
  [43.05,45.36,'g','Why, thank you, sir.'],
  [46,48.35,'k','Matthew. We were here first.'],
  [54.05,56.2,'m','Take your time.'],
  [57.3,60.48,'m','I think that was the whole night shift.'],
  [63.1,65.4,'m','We are back on schedule.'],
  [67.25,69.51,'m','Kyle. Those are lasers.'],
  [72.6,75.05,'k','Oh, terribly sorry. After you.'],
  [77.2,79.6,'k','No, really. I insist.'],
  [82.7,85.4,'k','Look. They do want feedback.'],
  [88.25,90.7,'m','How many questions?'],
  [92.15,94.85,'m','Kyle, this is the robbery.'],
  [95.3,97.9,'k','Five stars. One small note.'],
  [102.45,104,'m','Got it.'],
  [106.45,108.8,'k','Should we tell them?'],
  [109.1,111.35,'k','They will worry.'],
  [111.5,113.95,'m','Back to the jewel. Quietly.'],
  [119.3,121.88,'k','I brought a thank-you card.'],
  [124.63,126.65,'m','Set it down gently.'],
  [131.7,134.75,'g','Finally. Constructive feedback.']
].map(([from,to,who,text])=>({from,to,who,text}));

const pulse={
  bpm:120,chords:'Dm Eb Dm Bb',
  drums:{kick:'x.......x.......',hat:'..x...x...x...x.'},
  parts:[{voice:'bass',mode:'root',octave:2,pattern:'x..x..x.x..x..x.'},{voice:'pluck',octave:4,pattern:'..x....x..x.....'}],
  melody:[{voice:'bell',notes:'D5:2 A4:2 C5:4 Eb5:2 D5:6',loop:true}]
};
const returnTheme={
  bpm:120,chords:'Dm Bb Gm Dm',
  parts:[{voice:'strings',mode:'chord',octave:3,pattern:'x.......'},{voice:'piano',octave:4,pattern:'x.x...x.'}],
  melody:[{voice:'bell',notes:'D5:2 A4:2 C5:4 Eb5:2 D5:6',loop:true}]
};

export default defineFilm({
  id:'polite-heist',title:'THE POLITE HEIST',tagline:'A crime of good manners.',seconds:150,
  editorial:{mode:'fiction'},
  cast:{
    m:asset('character.matthew-detective'),k:asset('character.kyle-detective'),
    g:{...asset('character.officer-marchetti'),name:'Gallery Guard'},
    r:{...asset('character.mr-vellum'),name:'Gallery Sentry'}
  },
  lines,
  draw(k){
    k.captionStyle={y:662,size:29,fill:PAPER,accent:AMBER,bg:'#09171af7'};
    let paint=shots[0][1];
    for(const [at,fn] of shots){if(k.t<at)break;paint=fn;}
    paint(k);
    grade(k);
    k.letterbox(2.16,INK);
  },
  sound(s){
    const music=(id,from,to,gain)=>s.music(asset('music.'+id).tune,{from,to,gain,fadeOut:.25});
    s.bed('amb_office',0,150,.19);
    music('noir-held-breath',0,9,.5);
    s.music(pulse,{from:9,to:38,gain:.52});
    music('noir-stakeout',38,62,.5);
    s.music(pulse,{from:62,to:79,gain:.62,fadeOut:.6});
    music('night-pulse',80.8,99,.37);
    music('action-ostinato',99,109,.45);
    music('noir-held-breath',109,114,.43);
    s.music(returnTheme,{from:114,to:135,gain:.55,fadeIn:.3});
    s.music(pulse,{from:135,to:144,gain:.48});
    music('sting-two-note',148.25,150,.54);
    const cues=[
      ['commercial_sparkle',.65,.34],['impact_boom',9,.40],['paper_rustle',15,.52],
      ['radio_squelch',20,.25],['footstep_tile',33.8,.32],['footstep_tile',34.45,.34],
      ['door_open_creak',39.4,.4],['footstep_tile',44.8,.32],['footstep_tile',45.4,.38],
      ['footstep_tile',47.3,.36],['footstep_metal',50,.4],['footstep_metal',50.7,.36],
      ['footstep_tile',53.6,.36],['footstep_tile',54.1,.35],['door_close',61,.34],
      ['whoosh_slow',62,.44],['commercial_sparkle',65,.25],['radio_squelch',71.8,.31],
      ['oven_timer_beep',79,.33],['paper_rustle',87,.44],['footstep_tile',92,.29],
      ['paper_rustle',96.05,.29],['commercial_sparkle',100.9,.45],['footstep_concrete',105,.38],
      ['footstep_concrete',105.65,.39],['footstep_concrete',106.3,.34],['paper_rustle',114,.35],
      ['whoosh_slow',119,.37],['commercial_sparkle',126.5,.34],['paper_rustle',127.1,.46],
      ['footstep_tile',130.7,.29],['impact_thud',135,.34],['paper_rustle',144,.45],
      ['oven_timer_beep',148.25,.28]
    ];
    for(const [recipe,at,gain] of cues)s.q(recipe,at,{gain});
    s.q('music_suspense_pulse',77.2,{gain:.19,to:79,fadeOut:.2});
    s.q('music_suspense_pulse',144.1,{gain:.22,to:148.1,fadeOut:.48});
  }
});
