import {defineFilm,clamp,mix} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import {INK,CYAN,PINK,GOLD,WHITE,DISPLAY,type,label,velocity,burstShape,diamond,drift,cart,giga,omega,aisle,district,market,eyes,reaction} from './cart-giga-drive-art.mjs';

const TITLE='CART GIGA-DRIVE';
const person=id=>{const {name,rig}=asset('character.'+id);return {name,rig}};
const cast={m:person('matthew-hoodie'),k:person('kyle-hoodie'),boss:{...person('mr-vellum'),name:'Manager'}};
const line=(from,to,who,text)=>({from,to,who,text,hidden:true});
const lines=[
  line(.3,2.8,'k','Matthew. The cart has a heartbeat.'),
  line(27,30.2,'m','Last two carts. Tag both for scrap.'),
  line(30.5,34.7,'k','The red one pulls left. The blue one pulls toward destiny.'),
  line(35.4,39.1,'m','That is not a fault code.'),
  line(39.3,43.8,'k','Then why does it say TWO PILOTS REQUIRED?'),
  line(46.2,49.3,'m','The return bay just took a parked car.'),
  line(50.3,54.6,'k','Next on its list: every block in town.'),
  line(60.5,64.1,'k','Do we need a licence for this?'),
  line(64.4,68.3,'m','It takes a loyalty card. Get in.'),
  line(69,73,'m','I have the left half of a steering wheel.'),
  line(73.4,76.8,'k','I have a cup holder and a feeling.'),
  line(79.5,83.3,'m','Baskets together! Don’t let go!'),
  line(87.8,91,'k','Oh good. The wheels are on our shoulders.'),
  line(96.9,99.95,'m','Push down on both handles.'),
  line(100.5,103.8,'k','I’ve never left the store this fast.'),
  line(105.5,109.2,'m','Cut the beam. Leave the town attached.'),
  line(116.7,120.2,'k','That thing is still scanning us!'),
  line(125.9,129.7,'m','Its return sensor thinks everything is a cart.'),
  line(130,133,'k','Print it a receipt for zero carts!'),
  line(140.4,144.8,'boss','Town saved. Would you like a bag for the damages?'),
  line(172.5,176.6,'k','Matthew. The self-checkout wants a third pilot.'),
];

const lyrics=[
  [3.7,7.1,'When the last light leaves the lane'],
  [7.3,10.7,'Hear the wheels sing through the rain'],
  [10.9,14.2,'Two sparks racing side by side'],
  [14.4,17.7,'Let the checkout thunder ride'],
  [17.9,21.1,'Broken doesn’t mean we’re done'],
  [21.3,25.6,'Lock the wheels and chase the sun!'],
];

function subtitles(k){
  const st=k.captionStyle;
  const l=lines.find(({from,to})=>k.on(from,to));
  if(l){
    k.text(cast[l.who].name.toUpperCase(),640,st.y-42,{font:DISPLAY,size:21,fill:st.accent,stroke:st.stroke,width:5,weight:900,tracking:2});
    k.text(l.text,640,st.y,{font:DISPLAY,size:st.size,fill:st.fill,stroke:st.stroke,width:st.width,max:1150,weight:850});
  }
  const lyric=lyrics.find(([from,to])=>k.on(from,to));
  if(!lyric)return;
  const [from,to,text]=lyric;
  const style={font:DISPLAY,size:36,weight:900,stroke:st.stroke,width:10};
  const width=k.measure(text,style),x=640-width/2,u=k.p(from,to-.18,'linear');
  k.poly([[x-52,620],[x+width+52,620],[x+width+35,682],[x-69,682]],'#151432e0');
  diamond(k,x-29,647,10,CYAN);
  k.text(text,x,660,{...style,align:'left',fill:st.fill});
  k.layer({clip:[x,619,width*u,53]},()=>k.text(text,x,660,{...style,align:'left',fill:GOLD,stroke:null,quiet:true}));
}

function logo(k,x,y,s=1){
  k.layer({x,y,scale:s,rot:-7},()=>{
    k.poly([[-485,41],[-349,-119],[289,-97],[495,-164],[373,5],[503,32],[295,165],[-404,163]],INK,{stroke:CYAN,width:12});
    k.poly([[-485,41],[-274,9],[489,-150],[362,23],[475,39],[280,149],[-425,148]],'#7234a7');
    k.poly([[-484,41],[-165,29],[395,-129],[181,59],[299,40],[-314,150],[-412,144]],'#d4387e');
    type(k,'CART',-207,-16,117,{fill:GOLD,width:13,tracking:4,italic:true});
    type(k,'GIGA-DRIVE',0,111,174,{fill:WHITE,width:16,max:927,tracking:2,italic:true});
    for(const [dx,dy,r] of [[347,-48,23],[-409,38,16],[406,90,18],[-292,-98,13]])diamond(k,dx,dy,r,GOLD);
  });
}

function face(k,who,x,y,s,{narrow=false,emote='sweat',flip=false,held=false}={}){
  const emotion=narrow?'confident':emote==='sweat'?'nervous':'excited';
  const draw=()=>k.actor(who,0,345*s,s,{motion:held?'idle':narrow?'arms-folded':'idle',emotion,shadow:false,amplitude:0});
  k.layer({x,y,sx:flip?-1:1},()=>{
    draw();
    eyes(k,who==='k'?-.8*s:-1.5*s,-15*s,.46*s,{cold:who==='k',narrow});
    if(emote==='blush')reaction(k,0,2*s,s,emote);
    else if(emote)reaction(k,65*s,-51*s,.72*s,emote);
  });
}

function cockpit(k,who,x,y,s,{narrow=false,emote='sweat'}={}){
  const cold=who==='k',c=cold?CYAN:PINK;
  velocity(k,{axis:cold?9:-9,base:cold?'#194786':'#6d245f',light:cold?'#469de1':'#e4559c',seed:cold?6:3});
  k.poly([[x-435*s,y-420*s],[x+460*s,y-420*s],[x+304*s,y-170*s],[x-269*s,y-168*s]],INK);
  k.line([[x-465*s,y+240*s],[x-284*s,y-174*s],[x+293*s,y-174*s],[x+482*s,y+186*s]],c,7);
  face(k,who,x,y,s*3.4,{narrow,emote,flip:cold,held:true});
  k.poly([[x-440*s,y+207*s],[x-205*s,y+135*s],[x+209*s,y+166*s],[x+393*s,y+258*s],[x+393*s,y+422*s],[x-440*s,y+422*s]],INK);
  k.line([[x-330*s,y+183*s],[x-204*s,y+139*s],[x+207*s,y+168*s],[x+291*s,y+202*s]],c,9);
  for(let i=0;i<9;i++)k.rect(x-134*s+i*34*s,y+184*s+i*2*s,19*s,9*s,i%3===0?GOLD:c,{alpha:i%2?.5:1});
}

function pilots(k,{narrow=false,emote='sweat',push=0}={}){
  k.bg(INK);
  k.split([
    {pts:[[0,0],[734,0],[526,720],[0,720]],draw:()=>cockpit(k,'m',315,342,1+push,{narrow,emote})},
    {pts:[[734,0],[1280,0],[1280,720],[526,720]],draw:()=>cockpit(k,'k',962,347,1+push,{narrow,emote:narrow?'sparkle':emote})}
  ],{gap:13,color:INK});
  label(k,'LEFT BASKET',200,553,237,{color:PINK});
  label(k,'RIGHT BASKET',1063,553,240);
}

function cold(k){
  aisle(k,{dark:true});
  k.rect(0,0,1280,720,'#060b21',{alpha:.45});
  const u=k.p(0,3,'linear'),x=635,y=508+40*u,s=2.2+.64*u;
  k.ellipse(x,590,355,32,'#080c23');
  cart(k,x,y,s,{cold:true,rot:-5,glow:clamp(u*1.4)*(.66+.33*Math.cos(k.t*7))});
  k.line([[110,530],[484,461],[815,463],[1190,546]],CYAN,2,{alpha:u*.55});
  k.vignette(.6);
}

function opening(k){
  const t=k.t;
  if(t<7.3){
    district(k,{lot:false});
    k.poly([[0,620],[0,718],[1280,718],[1280,494]],'#232452');
    k.line([[0,620],[1280,494]],PINK,8);
    const u=k.p(3,7.3,'linear');
    cart(k,280+390*u,535-80*u,.85,{rot:-10,glow:1});
    cart(k,1040-280*u,417+40*u,.79,{cold:true,flip:true,rot:14,glow:1});
    drift(k,{color:CYAN});
    label(k,'OPENING THEME',249,126,324);
    type(k,'CHASE THE SUN',313,210,75,{align:'center',max:444,fill:GOLD});
  }else if(t<10.9){
    pilots(k,{narrow:true,emote:'sparkle',push:.05*k.p(7.3,10.9,'linear')});
  }else if(t<14.4){
    velocity(k,{base:'#26275f',light:'#f8499a',x:790,y:315});
    k.circle(807,315,254,'#7d3478',{stroke:'#d98fce',width:6});
    omega(k,815,316,.91,{beam:.74});
    giga(k,340,492,.63,{rot:-12,spread:3,lift:21});
    drift(k,{color:GOLD});
  }else if(t<21.3){
    velocity(k,{base:'#2a2f87',light:'#39c3e7',axis:-22});
    const u=k.p(14.4,21.3,'linear');
    giga(k,928-152*u,282,1.03+.2*u,{lift:35,rot:-13,power:1});
    logo(k,432,352,.79);
    drift(k,{color:GOLD,amount:17});
  }else{
    velocity(k,{base:'#853683',light:'#ff75ac',y:318});
    burstShape(k,637,361,517,'#ff655a');
    logo(k,640,354,1.07);
    label(k,'RIZZTV ANIME HOUR',640,572,375,{color:GOLD});
  }
}

function stock(k){
  aisle(k);
  place(k,'prop.cardboard-box',127,650,{scale:1.02});
  place(k,'prop.cereal-box',1124,643,{scale:.64,line1:'MOON',line2:'FLAKES'});
  k.actor('m',458,626,1.28,{motion:'present',from:26,emotion:'confident'});
  k.actor('k',819,626,1.24,{motion:'hold-low',from:26,emotion:'excited'});
  cart(k,281,590,.85,{rot:-4});
  cart(k,1055,574,.8,{cold:true,flip:true,rot:6});
  label(k,'03:07 AM  /  AISLE 9',640,120,389,{color:GOLD});
}

function scrap(k){
  aisle(k,{back:true});
  k.cam({x:640,y:398,zoom:1+.12*k.p(30.35,35,'linear')},()=>{
    k.actor('m',248,653,1.17,{motion:'arms-folded',from:30.35,emotion:'suspicious'});
    k.actor('k',1029,622,1.24,{motion:'point-left',from:30.35,emotion:'excited'});
    cart(k,462,530,1.17,{rot:-8});
    cart(k,753,530,1.21,{cold:true,flip:true,rot:6,glow:k.p(33,34.9)*.7});
    k.layer({x:422,y:408,rot:-10},()=>label(k,'SCRAP',0,13,113,{color:GOLD}));
    place(k,'prop.red-toolbox',103,605,{scale:.82});
  });
}

function discovery(k){
  aisle(k,{dark:true,back:true});
  if(k.t<39.15){
    k.cam({zoom:1+.11*k.p(35,39.15,'linear'),x:640,y:361},()=>{
      cart(k,465,560,1.43,{rot:-7,glow:1});
      cart(k,824,546,1.55,{cold:true,flip:true,rot:2,glow:1});
      place(k,'prop.traffic-cone',1026,588,{scale:.67});
      drift(k,{color:CYAN,amount:14});
    });
  }else{
    k.cam({zoom:1+.1*k.p(39.15,44,'linear')},()=>{
      face(k,'k',416,336,3.09,{emote:'sparkle'});
      k.poly([[641,229],[1162,229],[1139,416],[610,416]],'#172549',{stroke:CYAN,width:8});
      type(k,'TWO PILOTS',887,306,67,{fill:CYAN});
      type(k,'REQUIRED',886,383,71,{fill:WHITE});
    });
  }
}

function tractor(k,x,y,targetX,targetY){
  k.poly([[x-30,y],[x+26,y],[targetX+128,targetY],[targetX-123,targetY]],'#ff6088',{alpha:.34});
  k.poly([[x-13,y],[x+11,y],[targetX+38,targetY],[targetX-36,targetY]],'#ffb7d5',{alpha:.65});
  for(let i=0;i<7;i++){
    const u=(i/7+.8*k.t)%1,xx=mix(x,targetX,u),yy=mix(y,targetY,u);
    k.ellipse(xx,yy,14+120*u,4+13*u,null,{stroke:WHITE,width:3,alpha:1-u*.7});
  }
}

function rising(k){
  const u=k.p(44,48.2,'out');
  district(k);
  market(k,57,524,.91);
  omega(k,850,560-234*u,1.03,{beam:k.p(47,48.5)});
  if(k.t>=47)tractor(k,850,397,620,584);
  const capture=k.p(47,51,'inOut');
  if(capture<1)place(k,'prop.night-coupe',mix(625,850,capture),mix(562,397,capture),{
    scale:mix(.7,.2,capture),rot:mix(0,26,capture),alpha:1-k.p(50.5,51,'in'),
  });
  if(k.t>=47)cart(k,1110-(k.t-47)*30,540-(k.t-47)*13,.39,{rot:18,cold:true,broken:false});
  label(k,'CORRAL-OMEGA',880,111,358,{color:PINK});
  if(k.t>=50.1)label(k,'RETURN ZONE: WHOLE TOWN',801,572,469,{color:GOLD,dark:true});
  drift(k,{color:PINK,amount:20});
}

function eyecatch(k){
  const u=k.p(55,55.6,'out');
  k.bg('#ff6195');
  k.poly([[0,0],[1060,0],[610,720],[0,720]],'#16bcce');
  k.poly([[0,416],[1280,110],[1280,247],[0,554]],'#343572');
  k.halftone('#fff3e240',{gap:30,r:7});
  burstShape(k,958,324,380,GOLD);
  giga(k,936,317,1.08,{rot:8,lift:32,power:1});
  logo(k,443,289,.74+.07*u);
  label(k,'RETURN AFTER THE BREAK',338,542,451,{color:WHITE,dark:true});
  k.actor('m',655,657,.68,{motion:'salute',from:55,emotion:'confident'});
  k.actor('k',1134,637,.88,{motion:'celebrate',from:55,emotion:'excited'});
  drift(k,{color:WHITE,amount:14});
}

function cardScan(k){
  velocity(k,{base:'#272b61',light:'#7d74be',axis:9});
  k.layer({x:604+62*k.p(60,68.4,'out'),y:354,rot:mix(-15,3,k.p(60,68.4,'linear'))},()=>{
    k.rr(-363,-212,726,416,48,'#eacffe',{stroke:INK,width:14});
    k.poly([[-349,-18],[349,-176],[349,149],[301,188],[-328,188]],'#ae69d8');
    k.rect(-344,53,689,41,INK);
    type(k,'MEGA-MART 24H',0,-106,60,{fill:INK,stroke:'#f5cbea',width:5});
    type(k,'NIGHT SHIFT REWARDS',0,-6,51,{fill:GOLD});
    for(let i=0;i<18;i++)k.rect(-136+i*16,112,5+(i*7)%9,42,INK);
    const u=k.p(63,65.8,'linear');
    if(k.t>=63)k.line([[mix(-270,275,u),-44],[mix(-270,275,u),171]],CYAN,10,{alpha:.86});
  });
  if(k.t>=65.8)label(k,'PILOT ACCESS GRANTED',638,597,440);
  drift(k,{color:CYAN,amount:18});
}

function buckle(k){
  aisle(k,{dark:true,back:true});
  const u=k.p(60,63,'linear');
  k.cam({x:640,y:385,zoom:1+u*.105},()=>{
    k.actor('m',388,602,1.1,{motion:'hold-low',from:60,emotion:'confident'});
    k.actor('k',884,600,1.14,{motion:'nervous',from:60,emotion:'nervous'});
    cart(k,397,538,1.34,{rot:-4,glow:1});
    cart(k,880,538,1.34,{cold:true,rot:4,flip:true,glow:1});
    for(const [x,c] of [[397,PINK],[880,CYAN]])k.poly([[x-82,414],[x+84,414],[x+174,115],[x-175,115]],c,{alpha:.14});
  });
}

function dock(k){
  const u=k.p(76.8,83.8,'inOut');
  velocity(k,{base:'#25245c',light:'#8a83e4',x:640,y:358});
  k.ellipse(640,431,195+82*u,55+30*u,null,{stroke:CYAN,width:5,alpha:.65});
  k.ellipse(640,431,223+88*u,65+33*u,null,{stroke:PINK,width:10,alpha:.53});
  cart(k,mix(252,557,u),mix(410,398,u),1.35-.23*u,{rot:mix(-21,49,u),glow:1});
  cart(k,mix(1032,727,u),mix(410,398,u),1.35-.23*u,{cold:true,flip:true,rot:mix(21,-49,u),glow:1});
  for(const [x,c] of [[253,PINK],[1027,CYAN]])k.line([[x,502],[mix(x,640,u)*.96,522]],c,6,{alpha:.8});
  label(k,'01  /  BASKET DOCKING',640,140,455,{color:GOLD});
  drift(k,{color:GOLD});
}

function impact(k,at,{color=CYAN,x=640,y=360,hero=false}={}){
  if(!k.on(at,at+3/24))return;
  k.bg(INK);
  burstShape(k,x,y,660,color,{seed:16,stroke:color,n:16});
  if(hero){
    const body=[[-195,67],[-170,-89],[-85,-111],[-59,-159],[-69,-232],[-16,-203],[2,-220],[22,-203],[65,-241],[57,-154],[89,-111],[176,-96],[199,73],[139,99],[106,59],[137,171],[107,215],[27,215],[5,108],[-29,219],[-112,219],[-140,172],[-106,59],[-154,106]];
    k.layer({x,y,rot:-8},()=>{
      k.poly(body,INK,{stroke:color,width:10});
      k.poly([[-42,-165],[-6,-153],[43,-171],[37,-145],[-38,-143]],color);
      diamond(k,0,4,70,color);
    });
  }else{
    burstShape(k,x,y,380,INK,{seed:12,stroke:INK,n:13});
    burstShape(k,x,y,178,color,{seed:12,stroke:color,n:10});
  }
}

function build(k){
  const t=k.t,u=k.p(85.8,92.8,'inOut');
  velocity(k,{base:'#30317e',light:'#7378e9',x:640,y:334,axis:t<90?90:null});
  k.circle(640,329,266,k.rad(640,329,266,'#74ffee77','#74ffee00'));
  if(t<89.3){
    for(let i=0;i<20;i++){
      const a=i/20*Math.PI*2+jitter(i,t),v=(t-85.8)*.33+i/23;
      const r=326-180*(v%1),x=640+Math.cos(a)*r,y=346+Math.sin(a)*r*.77;
      k.line([[x,y],[x+Math.cos(a)*(21+(i%3)*8),y+Math.sin(a)*28]],i%2?CYAN:GOLD,4,{alpha:.58});
    }
    giga(k,640,375,.89,{spread:mix(111,40,u),lift:mix(24,4,u),power:1,visor:0});
    label(k,'02  /  CASTER LOCK',259,143,357,{color:GOLD});
  }else if(t<92.8){
    giga(k,640,657,2.11,{spread:mix(36,0,u),lift:7,power:1,visor:k.p(90.6,91.45)});
    label(k,'03  /  IGNITION',640,143,310,{color:CYAN});
    k.flare(640,242,{color:'#60ffe8',alpha:.43*k.p(90.65,91.4),width:765});
  }else{
    const v=k.p(92.8,96.4,'linear');
    for(let i=0;i<3;i++)k.ellipse(640,341,186+i*52+v*18,214+i*29,null,{stroke:i%2?PINK:CYAN,width:5,alpha:.65});
    giga(k,640,343,1.02+.1*v,{lift:45-14*v,power:1});
    type(k,'COMBINATION COMPLETE',640,675,64,{fill:GOLD});
  }
  drift(k,{color:CYAN,amount:27});
  impact(k,85.8,{hero:true});impact(k,92.8,{color:GOLD,hero:true});
}

const jitter=(i,t)=>Math.sin(i*5.91+Math.floor(t*12)*.34)*.22;

function glove(k,d,v){
  k.layer({x:d*139,y:-34+30*v,sx:d,rot:d*5},()=>{
    k.poly([[-45,-79],[22,-72],[44,-28],[37,13],[1,26],[-42,8],[-56,-22]],'#e7f6fc',{stroke:INK,width:7});
    k.poly([[-50,-17],[-9,-26],[35,-14],[37,13],[1,26],[-42,8]],'#79a6c7');
    for(const x of [-26,-5,16])k.line([[x,-35],[x+6,-10]],INK,3);
    k.poly([[-49,-25],[-30,-35],[-8,-23],[-15,3],[-42,10],[-55,-3]],'#c8e3f5',{stroke:INK,width:4});
    k.line([[-27,-60],[15,-56],[26,-41]],WHITE,4);
  });
}

function launch(k){
  const t=k.t,u=k.p(100,104.8,'in');
  if(t<100){
    velocity(k,{base:'#2c2259',light:'#ba64ba',axis:-12});
    const v=k.p(96.4,100,'linear');
    k.cam({x:640,y:344,zoom:1+.24*v},()=>{
      k.layer({x:640,y:381,scale:2.15},()=>{
        k.ellipse(0,36,151,59,'#182043',{stroke:CYAN,width:5});
        k.line([[-136,3],[-113,-25],[111,-25],[139,4]],INK,46);
        k.line([[-136,0],[-113,-25],[111,-25],[139,0]],PINK,28);
        for(const d of [-1,1])glove(k,d,v);
      });
      label(k,'THROTTLE  /  BOTH HANDLES',640,536,454);
    });
  }else{
    const street=t<101.65;
    velocity(k,{base:'#1e4b98',light:'#63edfe',axis:95});
    if(street){
      district(k,{lot:false});
      k.layer({alpha:.48},()=>velocity(k,{base:'#1e4b9855',light:'#63edfe',axis:95}));
      market(k,427,715,.93,{damaged:t>=100.12});
    }
    const x=631+32*u,y=490-121*k.p(100,101.65,'out')-519*k.p(101.65,104.8,'in');
    for(const d of [-1,1])k.poly([[x+d*77-42,y+166],[x+d*77+51,y+166],[x+d*100,880]],d===-1?PINK:CYAN,{alpha:.87});
    k.poly([[x-193,y+137],[x+182,y+137],[872,803],[421,795]],'#9dfcf97d');
    giga(k,x,y,1.08-.52*u,{rot:-11,lift:13,power:1});
    if(street){
      const spread=k.p(100,101.65,'out');
      for(let i=0;i<15;i++){
        const dx=(k.rnd(i,18)-.5)*889*spread,dy=56+390*k.rnd(i,23)*spread;
        k.layer({x:x+dx,y:431+dy,rot:k.rnd(i,24)*360+spread*158},()=>k.poly([[0,-13],[18,-8],[13,5],[-10,8]],i%3?INK:'#e981a9'));
      }
    }
    drift(k,{color:WHITE,amount:40});
    if(t<103.7)type(k,'LAUNCH!',990,249,98,{fill:GOLD,max:456,rot:-10});
    impact(k,100,{color:CYAN,y:368,hero:true});
  }
}

function duel(k){
  k.bg(INK);
  k.split([
    {pts:[[0,0],[754,0],[525,720],[0,720]],draw:()=>{
      velocity(k,{axis:12,base:'#15538b',light:CYAN,seed:15});
      giga(k,360,592,1.7,{rot:-11,power:1});
    }},
    {pts:[[754,0],[1280,0],[1280,720],[525,720]],draw:()=>{
      velocity(k,{axis:-9,base:'#622b71',light:PINK,seed:12});
      omega(k,997,499,1.72,{beam:.48,rot:8});
    }}
  ],{gap:15,color:INK});
  diamond(k,640,356,90,GOLD);
  type(k,'VS',640,372,69);
  drift(k,{color:WHITE,amount:17});
}

function attack(k,name,{accent=GOLD,sub,y=547}={}){
  k.poly([[42,y-38],[1237,y-94],[1189,y+49],[67,y+80]],INK,{stroke:accent,width:8});
  if(sub)label(k,sub,1049,y-84,323,{color:accent});
  type(k,name,640,y+28,107,{fill:accent,max:1082,rot:-3,italic:true});
}

function slash(k){
  const u=k.p(110,114.1,'inOut'),x=mix(352,925,u),y=mix(408,373,u);
  velocity(k,{base:'#244185',light:'#80f5fc',axis:169});
  omega(k,1005,357,.96,{rot:8,beam:.49});
  k.poly([[108,505],[1037,153],[1102,172],[180,542]],CYAN,{stroke:INK,width:8});
  k.poly([[169,521],[1042,153],[991,189]],WHITE);
  giga(k,x,y,.95,{rot:-17,lift:-59,power:1,blade:true});
  drift(k,{color:CYAN,amount:31});
  attack(k,'BARCODE SLASH!',{sub:'ATTACK 01'});
  impact(k,114.1,{x:923,y:294,color:CYAN});
}

function recoil(k){
  district(k);
  market(k,48,500,.77);
  const u=k.p(115.5,119.7,'out');
  omega(k,894,315,1.11,{rot:-6+10*u,beam:1});
  tractor(k,902,382,423,598);
  giga(k,432+116*u,394,.74,{rot:-17-16*u,lift:38,power:1});
  place(k,'prop.traffic-cone',247,620,{scale:.62,rot:-13});
  drift(k,{color:PINK});
}

function overdrive(k){
  const u=k.p(120,124.5,'inOut'),x=mix(361,779,u),y=mix(466,327,u);
  velocity(k,{base:'#6c2580',light:'#e784ff',axis:-27});
  k.poly([[0,411],[x,y-69],[x+70,y+21],[0,700]],'#f477b8',{alpha:.82});
  k.poly([[74,472],[x,y-32],[x,y+56],[0,656]],GOLD);
  omega(k,1000,338,.87,{rot:5,beam:.52});
  giga(k,x,y,1.02,{rot:-24,lift:48,power:1});
  drift(k,{color:GOLD,amount:32});
  attack(k,'AISLE 9 OVERDRIVE!',{accent:CYAN,sub:'ATTACK 02'});
  impact(k,124.5,{x:846,y:350,color:GOLD});
}

function insight(k){
  velocity(k,{base:'#4f347b',light:PINK,x:615,y:345});
  const u=k.p(125.5,129.8,'linear');
  if(k.t<129.8){
    k.cam({zoom:1+u*.18},()=>{
      face(k,'m',638,456,10.1,{narrow:true,emote:null});
      k.poly([[0,0],[1280,0],[1280,201],[0,125]],INK);
      k.poly([[0,448],[1280,406],[1280,720],[0,720]],INK);
      k.line([[0,124],[1280,200]],GOLD,7);k.line([[0,450],[1280,406]],PINK,7);
    });
  }else{
    pilots(k,{narrow:true,emote:'anger',push:.08*k.p(129.8,133.2)});
  }
}

function receipt(k,x,y,w,h,{damage=false}={}){
  const points=[[x,y],[x+w,y],[x+w,y+h]];
  for(let i=13;i>=0;i--)points.push([x+i*w/13,y+h+(i%2?11:0)]);
  k.poly(points,'#fff3d6',{stroke:INK,width:6});
  k.text(damage?'MEGA-MART 24H':'RETURN RECEIPT',x+w/2,y+46,{font:DISPLAY,size:30,fill:INK,weight:900,max:w-25});
  for(let i=0;i<7;i++)k.rect(x+19,y+65+i*12,w*(.36+(i*73%40)/100),3,'#938596',{alpha:.84});
  if(damage){
    k.text('DAMAGE TOTAL',x+w/2,y+181,{font:DISPLAY,size:23,fill:INK,weight:900});
    k.text('$4,892,410.99',x+w/2,y+240,{font:DISPLAY,size:69,fill:'#bd195e',weight:900,max:w-38});
  }else{
    k.text('0 CARTS',x+w/2,y+126,{font:DISPLAY,size:49,fill:INK,weight:900,max:w-26});
  }
}

function cannon(k){
  const t=k.t,u=k.p(135.4,137.75,'out');
  velocity(k,{base:'#44368e',light:'#c98bf3',axis:175});
  omega(k,1000,371,1.04,{rot:mix(8,24,u),beam:1-u,off:u>.8});
  giga(k,326,356,1.12,{rot:-10,lift:50,power:1});
  if(t>=135.4){
    const x=mix(431,860,u);
    k.poly([[358,304],[x+35,242],[x+49,351],[365,348]],'#c2fff0e7',{stroke:CYAN,width:10});
    k.layer({x,y:298,rot:-11+26*u,scale:.58+u*.46},()=>receipt(k,-117,-86,234,168));
  }else{
    const v=k.p(133.2,135.4);
    k.circle(331,317,57+41*v,k.rad(331,317,100,WHITE,CYAN,'#50ffe700'));
    diamond(k,331,317,28+29*v,GOLD);
  }
  drift(k,{color:CYAN,amount:31});
  attack(k,'GIGA-RECEIPT CANNON!',{accent:GOLD,sub:'FINAL CHECKOUT',y:560});
  impact(k,137.75,{x:975,y:330,color:GOLD});
}

function victory(k){
  district(k,{dawn:true});
  market(k,55,511,1,{damaged:true});
  omega(k,944,548,.66,{off:true,rot:73});
  giga(k,703,382,.89,{lift:27,power:1});
  label(k,'RETURN COMPLETE',640,112,363,{color:CYAN,dark:true});
  place(k,'prop.night-coupe',1130,619,{scale:.54});
  drift(k,{color:'#ffc1d4',petals:true,amount:27});
}

function damages(k){
  aisle(k,{back:true});
  k.actor('boss',626,590,1.32,{motion:'present',from:140.1,emotion:'deadpan'});
  face(k,'m',276,369,2.62,{emote:'sweat'});
  face(k,'k',1001,374,2.69,{emote:'blush',flip:true});
  const u=k.p(140.1,141.2,'out');
  k.layer({x:639,y:mix(495,314,u),rot:-3},()=>receipt(k,-214,0,428,312,{damage:true}));
}

const credits=[
  ['STARRING','Matthew & Kyle'],
  ['SPECIAL APPEARANCE','Corral-Omega'],
  ['OPENING THEME','Chase the Sun'],
  ['ENDING THEME','First Light in Aisle 9'],
  ['RETURNS DEPARTMENT','Closed for repairs'],
  ['A RIZZTV ORIGINAL','Fiction • Synthetic'],
];

function ending(k){
  district(k,{dawn:true});
  market(k,629,482,1.21,{damaged:true});
  k.ellipse(1008,618,223,24,'#64537f',{alpha:.59});
  cart(k,889,575,.9,{rot:-6});
  cart(k,1099,591,.83,{cold:true,rot:5,flip:true});
  k.actor('m',788,586,.71,{motion:'sit-perch',from:145,emotion:'exhausted',amplitude:0});
  k.actor('k',1158,584,.72,{motion:'idle',from:145,emotion:'warm',amplitude:0});
  drift(k,{color:'#ff97ba',petals:true,amount:44});
  k.poly([[0,0],[654,0],[609,720],[0,720]],'#292249cc');
  k.line([[655,0],[610,720]],'#ffc3bc',4,{alpha:.88});
  k.layer({clip:[40,193,553,459]},()=>{
    const y=mix(710,-261,k.p(145,170,'linear'));
    credits.forEach(([role,name],i)=>{
      k.text(role,316,y+113*i,{font:DISPLAY,size:21,fill:GOLD,weight:900,tracking:2,small:true});
      type(k,name,316,y+113*i+47,44,{max:505,small:true});
    });
  });
  type(k,'FIRST LIGHT',316,125,83,{fill:'#ffd4c0',max:550});
  label(k,'ENDING THEME',316,178,290,{color:GOLD,dark:true});
}

function preview(k){
  velocity(k,{base:'#31398a',light:'#7c7de6',axis:13});
  if(k.t<176.8){
    k.poly([[0,0],[1280,0],[1280,253],[0,149]],'#121a47',{stroke:CYAN,width:7});
    label(k,'NEXT EPISODE',640,109,329,{color:GOLD});
    type(k,'THE EXPRESS LANE OF DOOM!',640,214,86,{fill:WHITE,max:1159});
    face(k,'k',327,419,3.12,{emote:'sweat'});
    k.layer({x:946,y:472,rot:Math.sin(k.t*3)*5},()=>{
      k.poly([[-175,-154],[113,-154],[149,-105],[132,143],[-147,143]],'#59dce8',{stroke:INK,width:9});
      k.poly([[113,-147],[144,-104],[127,139],[53,139],[84,-86]],'#2a75a9');
      k.rr(-138,-120,253,143,20,INK,{stroke:CYAN,width:7});
      k.ellipse(-48,-61,55,19,PINK);k.ellipse(31,-61,52,19,PINK);
      k.rect(-117,-17,214,9,GOLD);
      k.text('PILOT 03?',-13,76,{font:DISPLAY,size:42,fill:INK,weight:900,max:235});
    });
  }else{
    burstShape(k,640,452,526,PINK,{n:19});
    type(k,'TO BE CONTINUED',640,470,134,{fill:GOLD,rot:-6});
    diamond(k,1076,549,51,CYAN);
    diamond(k,211,521,35,WHITE);
  }
  drift(k,{color:GOLD,amount:17});
}

const shots=[
  [0,cold],[3,opening],[26,stock],[30.35,scrap],[35,discovery],[44,rising],[55,eyecatch],[60,buckle],[63,cardScan],
  [68.4,k=>pilots(k,{push:.09*k.p(68.4,76.8,'linear')})],[76.8,dock],[85.8,build],[96.4,launch],
  [104.8,duel],[110,slash],[115.5,recoil],[120,overdrive],[125.5,insight],[133.2,cannon],
  [138.25,victory],[140.1,damages],[145,ending],[170,preview],
];

const motif='E5:2 G5:2 A5:3 C6:1 B5:4 G5:4 A5:2 G5:2 E5:3 D5:1 E5:6 -:2';
const openingTune={
  bpm:146,chords:'Am F C G',drums:{kick:'x.x.x..x',snare:'..x...x.',hat:'xxxxxxxx',open:'......x.',crash:'x...............'},
  parts:[{voice:'bass',mode:'root',octave:2,pattern:'x.xx.x.x',gain:.58},{voice:'saw',octave:4,pattern:'x..x..x.',gain:.23,pan:-.32},{voice:'pluck',mode:'arp',octave:5,pattern:'.x.x.x.x',gain:.21,pan:.45}],
  melody:[{voice:'chip',notes:motif,loop:true,gain:.53},{voice:'brass',notes:'A4:4 C5:4 E5:4 A5:16',at:20.3,gain:.48}],
};
const battleTune={
  bpm:152,chords:'Am Ab F E',drums:{boom:'x...x...',snare:'..x...x.',hat:'.xxx.xxx',tom:'......xx'},
  parts:[{voice:'bass',mode:'root',octave:2,pattern:'xx.x.x.x',gain:.62},{voice:'saw',octave:3,pattern:'x..xxx.x',gain:.26,pan:.35},{voice:'strings',octave:4,pattern:'x.......',gain:.47}],
  melody:[{voice:'brass',notes:'E4:2 G4:2 A4:6 -:2 C5:2 B4:6 G4:4 E4:8',loop:true,gain:.4,pan:-.36}],
};
const endingTune={
  bpm:83,chords:'C G Am F',drumGain:.2,drums:{shaker:'..x.'},
  parts:[{voice:'pad',octave:3,pattern:'x.......',gain:.4},{voice:'piano',mode:'arp',octave:4,pattern:'x.x.x.x.',gain:.4,pan:-.3}],
  melody:[{voice:'piano',notes:'E5:4 G5:4 A5:6 C6:2 B5:8 G5:8 A5:4 G5:4 E5:6 D5:2 E5:10 -:6',loop:true,gain:.57,pan:.22}],
};

export default defineFilm({
  id:'cart-giga-drive',title:TITLE,tagline:'Two broken carts. One night shift. No refunds.',seconds:180,
  editorial:{mode:'fiction'},cast,lines,
  draw(k){
    k.captionStyle={size:32,y:664,fill:WHITE,accent:CYAN,stroke:INK,width:9};
    shots.findLast(([at])=>k.t>=at)[1](k);
    subtitles(k);
  },
  sound(s){
    s.bed('amb_office',0,3,.37);
    s.q('impact_boom',.12,{gain:.63,rate:.7,to:2.95,fadeOut:.19});
    s.music(openingTune,{from:3,to:26,gain:.74});
    s.music({...endingTune,bpm:106,chords:'Am F Dm E',melody:[]},{from:26,to:44,gain:.40});
    s.music(battleTune,{from:44,to:55,gain:.47});
    s.music({...openingTune,melody:[{voice:'chip',notes:'E5:2 G5:2 A5:4 C6:4 A5:12',gain:.62}]},{from:55,to:60,gain:.61});
    s.music({...battleTune,bpm:134},{from:60,to:85.8,gain:.48,fadeIn:.15});
    s.music({...openingTune,chords:'Am F Am G',drums:battleTune.drums},{from:85.8,to:104.8,gain:.64});
    s.music(battleTune,{from:104.8,to:138.15,gain:.69});
    s.bed('amb_office',138.15,145,.38,{fadeIn:.05,fadeOut:.12});
    s.music(endingTune,{from:145,to:170,gain:.59,fadeIn:.22,fadeOut:.45});
    s.music({...battleTune,bpm:144},{from:170,to:180,gain:.53,fadeOut:.35});
    const hits=[
      ['oven_timer_beep',1.62,.42,1],['commercial_whoosh_in',2.65,.34,1.3],
      ['commercial_sparkle',14.4,.48,1],['commercial_sparkle',21.3,.6,1.1],
      ['drawer_metal',26.4,.35,.83],['commercial_sparkle',35,.52,.8],['oven_timer_beep',39.15,.6,.85],
      ['impact_boom',44,.62,.8],['riser_long',46.2,.43,.91],['impact_crash',47.2,.47,.84],
      ['commercial_whoosh_in',54.8,.56,1.2],['commercial_sparkle',55,.65,1.07],
      ['oven_timer_beep',63,.63,1.17],['commercial_sparkle',65.8,.55,1],['drawer_metal',68.4,.45,1.24],
      ['whoosh_slow',76.8,.47,1],['riser_long',81.8,.53,1,85.8],
      ['impact_metal_clang',85.8,.68,.74],['impact_metal_clang',89.3,.52,1.16],['commercial_sparkle',90.6,.49,1.26],
      ['impact_boom',92.8,.63,1],['truck_rev',96.4,.62,.77],['impact_boom',100,.77,.89],['whoosh_fast',100.04,.64,.65],
      ['impact_thud',104.8,.64,.87],['whoosh_fast',110,.65,1],['impact_metal_clang',114.1,.64,1.13],
      ['riser_short',115.5,.49,.92],['whoosh_slow',120,.49,1.25],['impact_boom',124.5,.64,1.08],
      ['sub_drop',125.5,.54,1.04],['oven_timer_beep',130.1,.5,.87],['riser_short',133.4,.6,.9],
      ['whoosh_fast',135.4,.73,.63],['impact_boom',137.75,.79,.84],['oven_timer_beep',138.9,.42,1.13],
      ['paper_rustle',140.1,.6,.75],['paper_tear',141.27,.38,.86],['commercial_sparkle',144.6,.35,1.1],
      ['commercial_whoosh_in',169.8,.52,1.29],['oven_timer_beep',173,.65,.7],['impact_thud',176.8,.7,1.17],
    ];
    for(const [id,at,gain,rate,to=at+2.55] of hits)s.q(id,at,{gain,rate,pan:at%2<1?-.23:.23,to:Math.min(to,180)});
  },
});
