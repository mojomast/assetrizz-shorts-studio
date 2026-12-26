import {defineFilm,mix} from '../cine.mjs';
import {place} from '../../assets/index.mjs';
import * as B from './brick-and-shorty-art.mjs';

const INK='#21172f', MINT='#a5ffd7', GOLD='#ffda83', PLUM='#3c2255';
const lines=[
  [0.4,3.7,'dana','My prize casserole. Not a lab sample.'],
  [4.2,7.7,'brick','Relax. I set the portal gun to Warm.'],
  [8.3,10.8,'shorty','Is Warm supposed to have teeth?'],
  [17.3,20.4,'gil','Should I tell the bake-off we withdrew?'],
  [21,24,'mags','Tell them it entered in another galaxy.'],
  [24.5,27.4,'brick','Get in, Shorty. Follow the cheese.'],
  [29.7,32.5,'shorty','Left at the moon that smells burnt!'],
  [36.1,39.5,'shorty','There it is! It landed right-side up.'],
  [40.2,43.3,'mushroom','You dropped dinner on my witness stand.'],
  [44,47.1,'brick','In my defense, it was a soft landing.'],
  [48.1,51.4,'frog','Then why is Exhibit A still moving?'],
  [52,54.8,'shorty','Uh, the gravy is going uphill.'],
  [55.6,58.4,'mushroom','It breached the orbital courthouse!'],
  [61.2,64.3,'shorty','Can you give a casserole a speeding ticket?'],
  [66.4,69.7,'frog','All rise. The evidence already has.'],
  [70.3,73.5,'mushroom','Two counts of unlawful dish delivery.'],
  [74.1,77.2,'brick','I teach science. I demand a fair test.'],
  [78.2,81.1,'shorty','Do we get a word bank?'],
  [82.2,85.6,'mushroom','The court calls the garage security camera.'],
  [86.1,89.4,'frog','Freeze it there. What is that green cloud?'],
  [90.3,93.5,'brick','That is, uh, a control group.'],
  [94.1,97.3,'shorty','Grandpa, your butt set the gun off twice.'],
  [98.1,101.5,'brick','Pressure waves! Get me a test crumb.'],
  [102.2,105.3,'shorty','One crumb. I ate the backup.'],
  [106.1,109.6,'brick','Observe: same pulse, same purple hole.'],
  [111,114.5,'mushroom','Accidental. But you still owe us a bench.'],
  [115.2,118.6,'frog','And the court will keep one corner piece.'],
  [119.2,122.4,'shorty','I knew I should have asked for a jury.'],
  [125.3,128.2,'gil','They landed in the recycling again.'],
  [129.1,132.4,'dana','My casserole! Where is the crunchy corner?'],
  [133,136.1,'brick','Classified. It went to a higher court.'],
  [136.8,139.7,'mags','Next time, just use the oven.'],
  [140.4,143.5,'shorty','Does the oven need bail money too?'],
].map(([from,to,who,text])=>({from,to,who,text}));

const cast={
  brick:{name:'Brick'},shorty:{name:'Shorty'},...B.familyCast,
  ...B.alienCast('frog','mushroom',{frog:'Judge Glup',mushroom:'Judge Morel'}),
};
const speaking=(k,who)=>B.talking(k,lines,who);
const glide=(k,from,to,a,b,style='inOut')=>mix(a,b,k.p(from,to,style));
function brick(k,x,y,{scale=1,flip=false,...pose}={}){
  B.brick(k,x,y,{scale,flip,talk:speaking(k,'brick'),...pose});
  B.gas(k,lines,x+(flip?62:-62)*scale,y-132*scale,{scale:scale*.76,dir:flip?1:-1});
}
function shorty(k,x,y,pose={}){
  B.shorty(k,x,y,{talk:speaking(k,'shorty'),...pose});
}
function plate(k,label,x,y,{w=270,color=GOLD}={}){
  k.rr(x-w/2,y-28,w,37,9,'#1b142be8',{stroke:color,width:2});
  k.text(label,x,y,{font:'Inter',size:20,weight:800,tracking:1.1,fill:color,max:w-22});
}
function dish(k,x,y,{scale=1,rot=0,corner=false,steam=true}={}){
  k.layer({x,y,scale,rot},()=>{
    k.rr(-140,-9,280,24,10,'#b8f0ee',{stroke:INK,width:5});
    k.poly([[-114,-25],[114,-25],[94,38],[-94,38]],'#75b3cf',{stroke:INK,width:5});
    k.rr(-120,-46,240,68,24,'#dd933f',{stroke:INK,width:5});
    k.rr(-110,-42,220,52,19,'#f9bb50');
    for(let i=0;i<38;i++){
      const a=k.rnd(i,11)*194-97,b=k.rnd(i,29)*39-36;
      k.ellipse(a,b,2+k.rnd(i,8)*6,2+k.rnd(i,6)*4,i%3?'#b66830':'#fff0a6');
    }
    if(corner)k.poly([[64,-41],[103,-39],[118,-27],[118,0],[89,-3],[93,-15],[70,-18]],'#39516e',{stroke:INK,width:3});
    k.line([[-79,29],[79,29]],'#c9feff',4);
    if(steam)for(let i=0;i<3;i++){
      const u=(k.t*.58+i/3)%1,dx=(i-1)*56;
      k.line(Array.from({length:13},(_,j)=>[dx+Math.sin(j*.5+k.t*3+i)*9,-45-u*42-j*3]),'#fff4d7',4,{alpha:(1-u)*.75});
    }
  });
}
function dais(k,x,y,w,{front='#563764',name}={}){
  k.poly([[x-w/2,y],[x+w/2,y],[x+w*.44,y+130],[x-w*.44,y+130]],front,{stroke:INK,width:5});
  k.rr(x-w/2-14,y-15,w+28,26,8,'#b495b8',{stroke:INK,width:4});
  k.line([[x-w*.39,y+112],[x+w*.39,y+112]],'#231633',4);
  if(name)plate(k,name,x,y+62,{w:Math.min(w-25,234),color:MINT});
}
function bench(k,x,y,w=310){
  k.ellipse(x,y+93,w*.57,19,'#12243055');
  for(const d of [-.37,.37])k.rr(x+d*w-12,y,24,91,8,'#673951',{stroke:INK,width:4});
  k.rr(x-w/2,y-10,w,30,13,'#e79a82',{stroke:INK,width:5});
  for(let i=0;i<7;i++)k.circle(x+(i-3)*w*.125,y+3,4,'#fff0c3');
}

function warning(k){
  B.garage(k);
  B.family(k,'dana',882,578,.96,{motion:'arms-folded',emotion:'impatient',flip:true});
  brick(k,291,585, k.t<4?{scale:1.03,pose:'drink'}:{scale:1.03,pose:'shoot'});
  shorty(k,1069,586,{scale:.86,pose:'shrug',flip:true});
  dish(k,630,418,{scale:.75});
  if(k.t>=4)plate(k,'PORTAL SETTING: WARM',619,110,{w:340});
}
function launch(k){
  const u=k.p(9.1,11.35,'inOut');
  B.garage(k);
  brick(k,291,585,{scale:1.03,pose:k.t<8.8?'shoot':'panic'});
  shorty(k,1069,586,{scale:.94,pose:'panic',flip:true,face:'scared'});
  B.portalShot(k,8.15,11.8,{x:495,y:335,tx:782,ty:329,r:156,inside:q=>B.world(q,'mushroom')});
  dish(k,mix(628,781,u),mix(418,328,u),{scale:mix(.75,.035,u),rot:90*u});
  for(let i=0;i<13;i++){
    const p=(k.t*.8+i/13)%1;
    if(k.t>9)k.circle(mix(620+k.rnd(i,5)*230,782,p),mix(350+k.rnd(i,2)*180,330,p),5*(1-p),GOLD,{alpha:.7});
  }
}
function driveway(k){
  B.house(k);
  if(k.t<24.35){
    B.family(k,'gil',789,602,1.12,{motion:'concerned',flip:true});
    B.family(k,'mags',1035,593,1.06,{motion:'arms-folded',flip:true,emotion:'deadpan'});
    B.family(k,'dana',563,603,.9,{motion:'impatient',flip:true});
    B.saucer(k,299,493,{scale:.71,crew:false,hover:0,smoke:0});
  }else{
    const u=k.p(25.7,28.2,'in');
    B.saucer(k,mix(355,1210,u),mix(492,171,u),{scale:mix(1.25,.56,u),rot:-16*u,talk:speaking(k,'brick')?'brick':null});
    B.gas(k,lines,mix(250,1080,u),mix(475,155,u),{scale:.68});
    B.family(k,'dana',1000,603,.77,{motion:'hands-up',flip:true});
  }
}
function flight(k){
  B.world(k,'orbit');
  const u=k.p(28.2,33.5,'linear'),x=mix(323,946,u),y=mix(388,418,u);
  for(let i=0;i<32;i++){
    const p=(k.rnd(i,1)+k.t*.39)%1,xx=1280*(1-p),yy=k.rnd(i,3)*720;
    k.line([[xx,yy],[xx-20-k.rnd(i,5)*80,yy+9]],'#c0cbff',2,{alpha:.22});
  }
  B.ufo(k,1170,285,{scale:.44});
  B.saucer(k,x,y,{scale:1.42,rot:mix(-10,5,u),talk:speaking(k,'shorty')?'shorty':null});
}
function landing(k){
  B.world(k,'mushroom',{scroll:35*k.p(33.5,36)});
  const u=k.p(33.5,35.5,'out');
  const drop=k.p(33.9,35.05,'in');
  B.portal(k,808,220,{r:99,open:k.p(33.5,34,'out')*(1-k.p(34.2,35))});
  B.saucer(k,mix(180,257,u),mix(221,490,u),{scale:.78,beam:(1-u)*.85,crew:k.t<35.4,hover:1-u});
  bench(k,818,476,427);
  dish(k,808,mix(220,439,drop),{scale:mix(.22,.83,drop),rot:14*(1-drop)});
  if(k.t>=35.5){
    shorty(k,glide(k,35.5,38,395,585),602,{scale:.93,pose:k.t<38?'run':'point'});
    brick(k,glide(k,35.5,39,330,453),598,{scale:.94,pose:k.t<39?'walk':'stand'});
  }
  plate(k,'MUSHROOM PLANET',641,130,{w:306,color:MINT});
}
function planetCourt(k){
  const frog=k.t>=47.7;
  B.world(k,'mushroom');
  if(frog){
    B.alien(k,'frog',949,575,1.29,{motion:'point-left',flip:true,emotion:'deadpan'});
    bench(k,588,511,631);
    dish(k,568,452+Math.sin(k.t*3)*8,{scale:1.58,rot:Math.sin(k.t*3)*4});
    return;
  }
  B.alien(k,'mushroom',915,548,1.05,{motion:'point-left',flip:true,emotion:'impatient'});
  bench(k,787,486,440);
  dish(k,774,444,{scale:.86});
  brick(k,331,579,{scale:1.08,pose:speaking(k,'brick')?'shrug':'stand',face:'smug'});
  shorty(k,508,599,{scale:.87,pose:'stand',face:'scared'});
  if(k.t<44)plate(k,'WITNESS STAND',766,564,{w:225,color:MINT});
}
function gravy(k){
  B.world(k,'mushroom');
  const u=k.p(54.8,57.8,'in');
  bench(k,655,485,578);
  B.portalShot(k,54.45,59.2,{x:647,y:391,tx:794,ty:263,r:174,inside:q=>B.world(q,'station')});
  dish(k,mix(650,804,u),mix(421,261,u),{scale:mix(1.29,.04,u),rot:-310*u});
  for(let i=0;i<19;i++){
    const p=(k.rnd(i,4)+k.t*.9)%1;
    if(k.t>52.3)k.circle(666+Math.sin(p*8+i)*27+p*111,396-143*p,7*(1-p)+2,GOLD,{alpha:.88});
  }
  shorty(k,357,587,{scale:1.13,pose:k.t<54.8?'point':'panic',face:'scared'});
  B.alien(k,'mushroom',1096,581,1.06,{flip:true,motion:'flail',emotion:'nervous'});
}
function pursuit(k){
  B.world(k,'space');
  const u=k.p(59.2,66.1,'linear');
  B.portal(k,1000,289,{r:212,open:glide(k,59.2,60.5,.7,1),inside:q=>B.world(q,'station')});
  const x=mix(284,997,u),y=mix(473,300,u);
  dish(k,mix(740,996,k.p(59.2,63.5)),mix(391,290,k.p(59.2,63.5)),{scale:glide(k,62,63.5,.46,.02),rot:-k.t*68});
  B.saucer(k,x,y,{scale:glide(k,63.8,66.1,1.07,.12),rot:-12,talk:speaking(k,'shorty')?'shorty':null});
}
function station(k){
  B.world(k,'station');
  k.rect(0,0,1280,720,'#230d5130');
  k.poly([[0,485],[1280,485],[1280,720],[0,720]],'#1d244de3');
  for(let i=0;i<9;i++)k.line([[640+(i-4)*105,485],[640+(i-4)*264,720]],'#56638d66',3);
  for(const y of [512,551,609])k.line([[0,y],[1280,y]],'#6e81a350',3);
}
function judges(k,{wide=false}={}){
  const x1=wide?719:378,x2=wide?1008:901,y=wide?489:545;
  const order=k.t<110.5;
  B.alien(k,'frog',x1,y,wide?.96:1.26,{motion:speaking(k,'frog')?'present':'idle',emotion:'deadpan'});
  B.alien(k,'mushroom',x2,y,wide?.91:1.15,{motion:speaking(k,'mushroom')?'present':'idle',emotion:order?'impatient':'warm',flip:true});
  dais(k,x1,y-133,wide?248:416,{name:'JUDGE GLUP'});
  dais(k,x2,y-133,wide?248:416,{name:'JUDGE MOREL'});
}
function tribunal(k){
  const wide=k.t<70||k.on(73.7,82)||k.t>=118.9;
  station(k);
  if(wide){
    judges(k,{wide:true});
    brick(k,235,590,{scale:1.05,pose:k.on(74,77.3)?'point':k.on(117.9,123)?'drink':'stand'});
    shorty(k,438,590,{scale:1.04,pose:speaking(k,'shorty')?'shrug':'stand'});
    dais(k,799,550,266,{front:'#332e5f'});
    dish(k,796,glide(k,66.1,66.5,239,523,'in'),{scale:.76,corner:k.t>=118.2});
    if(k.t<70)plate(k,'ORBITAL SPORE COURT',661,110,{w:352,color:MINT});
  }else{
    judges(k);
    if(k.t>=110.5){
      dais(k,640,563,266,{front:'#332e5f'});
      dish(k,640,535,{scale:.87,corner:k.t>=118.2});
      if(k.t>=118.2){
        const u=k.p(118.2,118.9,'out');
        k.layer({x:mix(710,398,u),y:mix(514,246,u),rot:-75*u},()=>{
          k.poly([[-10,-12],[14,-6],[17,8],[-15,10]],GOLD,{stroke:'#9d5b35',width:4});
        });
      }
    }else plate(k,'THE PEOPLE v. ONE HOT DISH',640,133,{w:454,color:MINT});
  }
}
function replay(k){
  const freeze=k.t>=87.8;
  station(k);
  k.rr(121,113,1038,465,24,'#100c22',{stroke:MINT,width:5});
  k.layer({clip:[134,126,1012,398,14]},()=>{
    k.layer({x:134,y:105,sx:1012/1280,sy:.71},()=>{
      k.atTime(freeze?6.45:glide(k,85.7,87.8,4.1,6.45,'linear'),()=>warning(k));
    });
    k.scanlines(.13);
    if(freeze){
      k.ellipse(294,417,78,61,null,{stroke:MINT,width:4});
      k.line([[363,391],[521,260],[853,260]],MINT,3);
      plate(k,'PRESSURE PULSE 02',723,244,{w:298,color:MINT});
    }
  });
  plate(k,freeze?'FRAME HELD':'GARAGE CAMERA 01',640,553,{w:302,color:MINT});
}
function deposition(k){
  station(k);
  if(k.t<94){
    brick(k,499,648,{scale:1.39,pose:'shrug',face:'dazed'});
    shorty(k,818,630,{scale:1.12,face:'scared',flip:true});
  }else{
    shorty(k,472,687,{scale:1.67,pose:speaking(k,'shorty')?'point':'stand'});
    brick(k,874,647,{scale:1.11,pose:speaking(k,'brick')?'point':'stand',flip:true,face:'neutral'});
  }
}
function testCrumb(k){
  station(k);
  k.rr(393,130,508,363,43,'#141527',{stroke:'#79d5d5',width:5});
  for(let i=0;i<15;i++)k.line([[420+i*32,154],[420+i*32,468]],'#344369',1);
  for(let i=0;i<8;i++)k.line([[414,157+i*44],[879,157+i*44]],'#344369',1);
  const pulse=k.p(106.25,107.65,'out'),pass=k.p(107.6,109.1,'in');
  for(let i=0;i<3;i++)if(pulse>0&&pulse<1){
    const r=16+190*pulse-i*21;
    k.circle(467,326,r,null,{stroke:MINT,width:4,alpha:1-pulse});
  }
  B.portalGun(k,457,328,{scale:.69,charge:pulse});
  B.portal(k,776,313,{r:101,open:k.p(107,107.6,'back')*(1-k.p(109.25,110.4)),squash:1.02});
  k.layer({x:mix(614,776,pass),y:mix(322,313,pass),scale:mix(1,.03,pass),rot:k.t*98},()=>{
    k.poly([[-21,8],[-12,-20],[13,-17],[23,3],[10,20],[-15,17]],GOLD,{stroke:'#9d5b35',width:4});
    k.circle(3,-5,4,'#ae6b3d');
  });
  plate(k,k.t<106.25?'CONTROL: ONE CRUMB':'RESULT: PORTAL',641,531,{w:328,color:MINT});
  shorty(k,253,593,{scale:1.2,pose:'point'});
  brick(k,1060,585,{scale:1.04,flip:true,pose:k.t<106?'stand':'point'});
}
function home(k){
  B.house(k);
  const u=k.p(123.2,125.2,'out');
  if(k.t<129){
    B.saucer(k,mix(955,315,u),mix(199,538,u),{scale:mix(.57,.87,u),rot:12*(1-u),hover:1-u,crew:k.t<127.3});
    for(const [x,y,rot] of [[180,550,-23],[400,579,54]])k.layer({x,y,rot},()=>{
      k.poly([[-31,-63],[31,-63],[24,13],[-24,13]],'#2f807a',{stroke:INK,width:4});
      k.rr(-34,-69,68,12,4,'#72cbb5',{stroke:INK,width:3});
      k.text('RECYCLE',0,-22,{size:12,weight:800,fill:MINT,small:true});
    });
    B.family(k,'gil',897,597,1.16,{motion:'point-left',flip:true});
    if(k.t>=127.3)shorty(k,553,583,{scale:.91,pose:'run'});
  }else{
    B.family(k,'dana',368,581,1.14,{motion:'arms-folded',emotion:'impatient'});
    B.family(k,'mags',948,581,1.15,{motion:'shrug',flip:true,emotion:'deadpan'});
    B.family(k,'gil',1106,592,.87,{motion:'idle',flip:true});
    brick(k,600,597,{scale:.98,pose:speaking(k,'brick')?'shrug':'stand'});
    shorty(k,771,595,{scale:.92,pose:'stand',face:'happy'});
    bench(k,416,512,231);
    dish(k,421,482,{scale:.68,corner:true});
  }
}
function oven(k){
  place(k,'set.home-kitchen',640,720);
  k.rr(446,224,386,364,26,'#adbec4',{stroke:INK,width:6});
  k.rr(468,305,342,244,20,'#172135',{stroke:INK,width:5});
  k.rr(472,304,332,18,9,'#e9f8fa',{stroke:INK,width:4});
  for(const x of [690,740,790])k.circle(x,263,12,'#60788d',{stroke:INK,width:3});
  B.portal(k,639,428,{r:95,open:k.p(139,140.2,'back'),squash:.8});
  if(k.t>=140){
    const u=k.p(140,142.2,'out');
    k.layer({x:640,y:mix(428,387,u),scale:u,rot:-9},()=>{
      k.rr(-87,-35,174,70,9,'#fbefce',{stroke:INK,width:4});
      k.text('SUMMONS',0,9,{size:28,weight:900,fill:'#862b61'});
    });
  }
  shorty(k,329,595,{scale:1.31,pose:'panic',face:'scared'});
  B.family(k,'mags',987,598,1.17,{motion:'arms-folded',flip:true,emotion:'deadpan'});
}

const shots=[
  [8.1,warning],[11.65,launch],[17,k=>B.titleCard(k,11.65,17,{number:3,title:'Spore Court'})],
  [28.2,driveway],[33.5,flight],[40,landing],[51.8,planetCourt],[59.2,gravy],[66.1,pursuit],
  [85.7,tribunal],[90,replay],[101.9,deposition],[110.5,testCrumb],[123.2,tribunal],
  [139,home],[144,oven],[150,k=>B.endCard(k,144,{next:'Next time: Contempt of Oven'})],
];

export default defineFilm({
  id:'brick-and-shorty-mushroom-court',
  title:'Brick and Shorty: Spore Court',
  tagline:'Two defendants. Three dimensions. One missing corner piece.',
  seconds:150,
  editorial:{mode:'fiction'},
  cast,lines,
  draw(k){
    const shot=shots.find(([to])=>k.t<to)??shots.at(-1);
    shot[1](k);
    for(const at of [11.65,33.5,59.2,66.1,123.2,144])B.portalWipe(k,at,{dur:.8});
    if(k.t<11.65||k.on(17,144)){
      k.rr(990,15,264,32,8,'#1b142bd9');
      B.disclaimer(k,39);
    }
    k.captionStyle={y:679,size:31,accent:GOLD,bg:'#131022ed'};
  },
  sound(s){
    s.bed('sub_hull_hum',0,150,.09);
    B.music(s,'garage',0,11.8,{gain:.43});
    B.theme(s,11.65,17,{gain:.6});
    B.music(s,'garage',16.9,28.3,{gain:.38});
    B.music(s,'space',28.2,40,{gain:.51});
    B.music(s,'sneak',39.9,55,{gain:.41});
    B.music(s,'chase',54.6,66.3,{gain:.43});
    B.music(s,'danger',66.1,85.8,{gain:.31});
    B.music(s,'sneak',85.7,98,{gain:.34});
    B.music(s,'wonder',98,110.4,{gain:.42});
    B.music(s,'triumph',110.5,123.3,{gain:.37});
    B.music(s,'garage',123.2,139.2,{gain:.4});
    B.music(s,'sneak',139,144.1,{gain:.36});
    B.theme(s,144,149.5,{gain:.49});
    s.music({bpm:118,chords:'Em',melody:[{voice:'bell',notes:'B5:1 G5:1 E5:4'}]},{from:149,to:150,gain:.32});
    B.gasSounds(s,lines,{gain:.49});
    B.gulp(s,.7,{gain:.36});
    B.gulp(s,119,{gain:.33});
    for(const t of [8.15,11.65,33.5,54.45,59.2,66.1,107,123.2,139,144])B.portalSound(s,t,{gain:.39});
    for(const [a,b] of [[24.35,35.5],[59.2,66.1],[123.2,125.8]])B.saucerSound(s,a,b);
    for(const t of [35.05,35.5,66.5,111,125.2])s.q('impact_thud',t,{gain:.37});
    for(const t of [9.2,25.7,55,62.7,106.25])s.q('whoosh_fast',t,{gain:.3});
    s.q('sonar_ping',87.8,{gain:.45,rate:1.4});
    s.q('impact_metal_clang',125.2,{gain:.29,rate:1.3});
    s.q('microwave_ding',140,{gain:.44});
  },
});
