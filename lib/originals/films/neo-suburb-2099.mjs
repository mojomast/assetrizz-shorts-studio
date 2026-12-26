import {defineFilm,rig} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import * as W from '../../shows/dead-weight/world.mjs';
import {cel,animeEyes,speedLines,impactFrame,animeMark,hackingHud,cyberBike,hoverTram,holoBillboard,cyberRain,neonPetals} from './neo-suburb-2099-art.mjs';

const {ink,night,violet,cyan,pink,gold,white}=cel;
const skyline=asset('set.neon-city-night'), shelter=asset('set.night-bus-stop');
const highway=asset('set.coast-highway-dusk'), suburb=asset('set.server-farm-suburb');
const umbrella=asset('prop.clear-umbrella'), house=asset('prop.suburban-house'), tower=asset('prop.city-block');
const logoFont='DejaVu Sans';
const label=(k,text,x,y,{size=26,fill=cyan,max=840,align='center',small=false}={})=>
  k.text(text,x,y,{size,fill,max,align,small,font:logoFont,weight:900,stroke:ink,width:3.5});
const headline=(k,text,x,y,size,fill=white,max=1110)=>
  k.text(text,x,y,{size,max,font:logoFont,weight:900,italic:true,fill,stroke:ink,width:Math.max(5,size*.1),shadow:[5,6,0,pink]});
const wrap=(x,w)=>((x%w)+w)%w;

const lyrics=[
  'Run where the rooftop rivers go',
  'Turn every red light into gold',
  'Hold to the little things we find',
  'Carry the storm across the sky',
  'One more rail and one more ride',
  'Meet me on the dry side of the night'
];
const lines=[
  [.46,2.91,'m','Three minutes till the rain stops!'],
  ...lyrics.map((text,i)=>[3.25+i*3.75,6.75+i*3.75,null,text]),
  [28,31.1,'m','One lost umbrella. One last delivery.'],
  [32.1,35,'k','Sector Nine. Cul-de-sac four-oh-four.'],
  [37.2,40.3,'k','The HOA firewall wants a lawn photo.'],
  [41.35,44.2,'m','Send it the moon. It looks mowed.'],
  [45.45,48.5,'k','Accepted. We are now a model lawn.'],
  [50.7,53.5,'m','Can a model lawn catch that tram?'],
  [58.8,61.9,'r','Passengers must enter through doors.'],
  [63.2,66.4,'m','What if the roof is a very flat door?'],
  [67.8,70.6,'r','I have issued a citation for the sky.'],
  [72.6,75.45,'k','Look alive. I found the express switch.'],
  [78.2,81.7,'r','Recalculating. Welcome, priority lawn.'],
  [83,85,'m','That stop is ours!'],
  [91.6,94.7,'k','This bike has a rain mode and a worse mode.'],
  [95.8,98.6,'m','Which one makes the lights do that?'],
  [99.3,102,'k','Neither. That is the warranty leaving.'],
  [104.2,107.2,'k','The bridge ends before the cul-de-sac.'],
  [110.1,113.5,'m','The billboard does not know it is a ramp.'],
  [115.6,118.3,'k','Down to the last cloud. Make it count.'],
  [121.1,124.2,'m','Hold the umbrella. I need both hands.'],
  [129.2,132,'k','Confirmed. We are airborne lawn.'],
  [133.2,136.1,'m','Cul-de-sac four-oh-four! On the dot.'],
  [139.3,142.65,'m','Mr. Henderson. One umbrella, still wet.'],
  [145.55,148.65,'o',"That's not my umbrella."],
  [150,153.4,'o','Mine is the plaid one.'],
  [174.6,177.65,'k','Matthew. Why does the plaid have a map?']
].map(([from,to,who,text])=>({from,to,who,text,hidden:true}));

const cast={m:W.cast.m,k:W.cast.k,o:{name:'Mr. Henderson',rig:rig('1817_tall_retrofuturist')},
  r:{name:'Hover-Tram Inspector',rig:rig('2099_broad_robot_crt_head')}};
const captionStyle={y:655,size:30,fill:'#ffffff',accent:'#00f5ff',bg:'#0d0b24d8'};
function caption(k){
  const l=lines.find(({from,to})=>k.on(from,to));
  if(!l)return;
  const {y,size,fill,accent,bg}=k.captionStyle,w=k.measure(l.text,{size,font:logoFont,weight:800});
  k.rr(640-w/2-27,y-(l.who?54:44),w+54,l.who?74:62,8,bg,{stroke:'#7758a375',width:2});
  const style={size,font:logoFont,weight:800,fill,width:6,stroke:ink};
  if(l.who)k.text(cast[l.who].name.toUpperCase(),640,y-35,{size:16,font:logoFont,weight:800,fill:accent,stroke:ink,width:3,small:true});
  k.text(l.text,640,y,style);
  if(!l.who){
    const turn=k.p(l.from,l.to,'linear'),left=640-w/2;
    k.layer({clip:[left-3,y-36,(w+6)*turn,44]},()=>k.text(l.text,640,y,{...style,fill:gold,quiet:true}));
    k.rect(left,y+10,w,2,'#a89ac9');k.rect(left,y+10,w*turn,3,pink);
  }
}

function city(k,{pan=0,scale=1,tint='#23144a44'}={}){
  place(k,skyline,640,720,{scale,dx:pan,hor:497,moon:1});
  k.bg(tint);
  k.poly([[0,70],[1280,27],[1280,151],[0,187]],'#10102a47');
  k.line([[0,178],[1280,112]],'#9358cf30',3);
  for(let i=0;i<12;i++){
    const x=wrap(i*139-pan*.11,1668)-168,w=65+k.rnd(i,81)*72,h=90+k.rnd(i,82)*200,y=488-h;
    k.poly([[x,491],[x,y+20],[x+18,y],[x+w-12,y],[x+w,y+18],[x+w,491]],i%2?'#241b44':'#221b3e');
    k.line([[x+2,483],[x+2,y+20],[x+18,y+2],[x+w-12,y+2]],i%2?'#9c5bc33e':'#67bce13e',2);
    for(let j=0;j<3;j++)k.rect(x+14+(j%2)*w*.32,y+31+j*21,w*.19,3,j%2?'#ff5f9869':'#4fcedd69');
  }
}
function darkTower(k,x,y,scale,w,h,i){
  k.layer({x,y,scale},()=>{
    place(k,tower,0,0,{w,h,i,sign:''});
    k.rect(-w/2,-h,w,h,'#171137',{alpha:.75});
    k.line([[w/2,-h],[-w/2,-h],[-w/2,0]],'#5a3f83',3);
    for(let n=0;n<6;n++){
      const px=-w/2+16+n%3*(w-37)/3,py=-h+23+Math.floor(n/3)*28;
      k.rect(px,py,w/8,4,(n+i)%3?cyan:pink,{alpha:.72});
    }
  });
}
function district(k,code,title){
  k.poly([[38,61],[400,61],[431,92],[38,92]],'#170e38',{stroke:ink,width:4});
  k.rect(38,61,7,31,pink);label(k,code,56,83,{size:17,align:'left',small:true});
  label(k,title,39,124,{size:25,align:'left',fill:white});
}
function umbrellaCel(k,x,y,scale=1,{rot=0,tag=false}={}){
  k.layer({x,y,rot,scale},()=>{
    const edge=[[-88,-215],[-64,-260],[-29,-280],[15,-279],[54,-268],[84,-232]];
    k.ellipse(0,-172,126,116,'#00f5ff29');
    k.line(edge,ink,9);
    place(k,umbrella,0,0,{scale:.9});
    k.line(edge,cyan,4);
    k.line([[7,-215],[6,-48]],white,2,{alpha:.55});
    animeMark(k,'sparkle',-58,-248,.43);animeMark(k,'sparkle',63,-211,.38);
    if(tag){
      k.line([[11,-113],[34,-88],[49,-84]],pink,3);
      k.poly([[47,-87],[116,-99],[139,-76],[133,-43],[45,-32],[32,-59]],gold,{stroke:ink,width:4});
      k.text('404',84,-53,{size:25,weight:900,fill:night,font:logoFont,small:true});
    }
  });
}
function flashUmbrella(k,x,y,scale=1){
  k.layer({x,y,scale},()=>{
    k.poly([[-172,0],[-141,-66],[-72,-119],[0,-141],[74,-117],[139,-67],[172,0],[89,-23],[0,0],[-86,-23]],ink);
    k.line([[0,-139],[0,111],[16,133],[44,121]],ink,12);
    k.line([[-130,-34],[-85,-79],[-36,-102]],gold,5);
  });
}
function rooftop(k,{pan=0,dash=false}={}){
  city(k,{pan});
  for(let i=0;i<4;i++)darkTower(k,wrap(i*315-pan*.39,1380)-40,486,.73,200,125+(i%3)*55,i);
  k.poly([[-60,522],[1045,479],[1370,546],[1370,735],[-60,735]],'#29204d',{stroke:ink,width:5});
  k.poly([[-40,547],[1100,497],[1330,552],[1330,584],[-40,598]],'#534881');
  k.line([[-30,522],[1045,479],[1310,535]],cyan,4);k.line([[-25,589],[1120,525],[1320,567]],pink,3,{alpha:.5});
  for(let i=0;i<11;i++){
    const x=wrap(i*170-pan,1530)-110;
    k.line([[x,608],[x-100,714]],'#7465a1',2,{alpha:.55});
    k.line([[x+17,612],[x+102,609]],i%2?pink:cyan,3,{alpha:.45});
  }
  if(dash)speedLines(k,{mode:'parallel',count:55,color:'#00f5ff74'});
}
function close(k,id,x,y,scale,{color=cyan,motion='idle',mark,emotion='confident',flip=false}={}){
  k.actor(id,x,y+369*scale,scale,{emotion,motion,flip,shadow:false});
  animeEyes(k,x,y+12*scale,scale*.28,{color,narrow:emotion==='angry',size:.83,gaze:flip?-1:1});
  if(mark)animeMark(k,mark,x+(flip?-1:1)*scale*40,y-15,scale*.46);
}
function visor(k,x,y,scale=1){
  k.layer({x,y,scale},()=>{
    k.poly([[-65,-15],[67,-15],[57,18],[18,23],[0,12],[-22,23],[-57,17]],'#00f5ff66',{stroke:ink,width:4});
    k.line([[-59,-9],[57,-9]],cyan,3);k.line([[-31,0],[-12,0]],white,3);k.line([[24,0],[41,0]],white,3);
  });
}
function aura(k,x,y,scale=1){
  for(let i=0;i<14;i++){
    const u=i/14,a=(u-.5)*Math.PI*1.65,hh=155+k.rnd(i,40)*85;
    const w=(19+k.rnd(i,41)*16)*scale,h=hh*(.84+.13*Math.sin(k.t*3+i))*scale;
    const ax=x+Math.sin(a)*165*scale,ay=y-Math.cos(a)*35*scale;
    k.poly([[ax-w,ay],[ax-w*.84,ay-h*.48],[ax+Math.cos(i)*34*scale,ay-h],[ax+w*.9,ay-h*.35],[ax+w,ay]],i%3?'#00f5ff63':'#ff2a8572');
  }
}
function lockup(k,y=370,scale=1){
  k.layer({x:640,y,scale},()=>{
    k.poly([[-475,-53],[495,-53],[430,83],[-523,83]],night,{stroke:ink,width:5});
    k.line([[-477,-54],[496,-54]],cyan,6);k.line([[-523,83],[432,83]],pink,7);
    headline(k,'NEO-SUBURB 2099',0,49,108,white,960);
  });
}

function cold(k){
  rooftop(k,{pan:38});
  const push=k.tween(0,3,1.62,1.95);
  k.cam({x:640,y:322,zoom:push},()=>umbrellaCel(k,640,493,1.1,{rot:15}));
  speedLines(k,{count:28,x:640,y:283,color:'#04f4ff3e',speed:.4});cyberRain(k,1.12);
  district(k,'SECTOR 09 / 20:59','RAIN WINDOW: THREE MINUTES');
  if(k.on(.3,.41))impactFrame(k,{draw:()=>flashUmbrella(k,640,342,1.03)});
}
function opening(k){
  if(k.t<7){
    rooftop(k,{pan:k.t*165,dash:true});
    k.actor('m',k.tween(3,7,160,920,'linear'),553,1.02,{motion:'walk',from:3,rot:10,emotion:'triumphant'});
    umbrellaCel(k,k.tween(3,7,227,987,'linear'),408,.65,{rot:25});
    district(k,'OPENING THEME','DRY SIDE OF THE NIGHT');
  }else if(k.t<11){
    city(k,{pan:-k.t*260});
    holoBillboard(k,37,234,398,144,'HYPER-NOODLE 99',pink);
    holoBillboard(k,864,118,352,139,'CYBER-LAWN',gold);
    hoverTram(k,k.tween(7,11,-90,1370,'linear'),470,.92);
    speedLines(k,{mode:'parallel',color:'#ff99d97d',angle:-4});
  }else if(k.t<15){
    k.bg(violet);k.circle(429,340,260,'#483779');speedLines(k,{x:420,y:325,color:'#ff2a8580'});
    close(k,'k',420,280,2.4,{color:pink,motion:'typing'});
    hackingHud(k,685,180,526,305,{title:'KYLE / SIGNAL PILOT',status:'CATCH THE STORM',progress:k.p(11,15)});
  }else if(k.t<19){
    highwayStage(k,{drift:.18,rideDraw:()=>ride(k,k.tween(15,19,450,965),511,1.31,{lean:-9,trail:1.1})});
  }else{
    city(k,{pan:k.t*19,tint:'#3e1a6273'});
    k.circle(640,302,214,'#ff2a857d');k.circle(640,302,192,null,{stroke:pink,width:4});
    speedLines(k,{count:65,color:'#ffe6008a',y:330,speed:.23});neonPetals(k,26);
    label(k,'RIZZTV ANIME HOUR',640,230,{size:30,fill:gold});
    lockup(k,351,k.tween(19,19.5,.74,1,'back'));
    label(k,'EPISODE 01   /   THE RAIN WINDOW',640,499,{size:28,fill:cyan});
  }
  if(k.t<19)cyberRain(k,.6);
}

function dataTag(k){
  rooftop(k,{pan:63});
  k.poly([[72,159],[578,95],[906,503],[97,602]],'#412a69',{stroke:ink,width:5});
  umbrellaCel(k,370,567,1.72,{rot:-16,tag:true});
  k.poly([[635,212],[1179,212],[1206,240],[1206,445],[662,445],[635,416]],gold,{stroke:ink,width:5});
  k.poly([[642,395],[1202,330],[1202,443],[662,443],[642,421]],'#f99549');
  k.text('RETURN ADDRESS',695,266,{size:22,fill:night,align:'left',font:logoFont,weight:900});
  headline(k,'SECTOR 9',909,334,66,white,454);
  k.text('CUL-DE-SAC 404',911,401,{size:47,fill:night,max:470,font:logoFont,weight:900});
  cyberRain(k,.64);
}
function hoa(k){
  if(k.on(41.2,44.6)){
    k.bg(night);k.circle(646,369,220,'#cf7abb',{stroke:ink,width:5});
    k.circle(646,369,198,'#e89ec4',{stroke:ink,width:4});
    k.poly([[457,416],[478,355],[555,317],[630,332],[685,296],[762,316],[831,378],[827,440],[769,512],[642,559],[521,516]],'#ab66a4');
    for(let i=0;i<6;i++)k.line([[489,357+i*24],[808,296+i*31]],'#ffc7e270',4);
    for(const [x,y,sx,sy] of [[470,215,1,1],[820,215,-1,1],[470,512,1,-1],[820,512,-1,-1]])
      k.layer({x,y,sx,sy},()=>k.line([[0,53],[0,0],[52,0]],cyan,5));
    label(k,'UPLOAD PREVIEW',646,145,{size:27,fill:cyan});label(k,'MOON / FRESHLY MOWED',646,585,{size:26,fill:gold});
    animeMark(k,'sparkle',753,238,.88);return;
  }
  city(k,{pan:210,tint:'#220a4d9a'});speedLines(k,{x:290,y:305,count:48,color:'#ff2a8556',speed:.35});
  close(k,'k',302,291,2,{motion:'typing',color:pink});
  const accept=k.t>=44.8;
  hackingHud(k,563,127,628,367,{title:'HOA FIREWALL',status:accept?'BREACH COMPLETE / MODEL LAWN':'UPLOAD REQUIRED / LAWN PHOTO',progress:k.p(36,45,'linear'),color:accept?gold:cyan});
  if(accept)animeMark(k,'sparkle',1149,169,1.1);
  cyberRain(k,.4);
}
function faceoff(k){
  const split=[[[0,0],[770,0],[536,720],[0,720]],[[770,0],[1280,0],[1280,720],[536,720]]];
  k.split(split.map((pts,i)=>({pts,draw:()=>{
    k.bg(i?'#481942':'#17375c');
    speedLines(k,{x:i?976:318,y:271,color:i?'#ff2a8579':'#00f5ff79',count:58,speed:.55});
    close(k,i?'k':'m',i?948:332,277,2.06,{color:i?pink:cyan,motion:i?'think':'point',flip:!!i});
    label(k,i?'MODEL LAWN':'DEADLINE COURIER',i?950:320,503,{size:30,fill:i?gold:cyan});
  }})),{gap:11,color:ink});
  cyberRain(k,.42);
}
function sprint(k){
  rooftop(k,{pan:k.t*405,dash:true});
  const x=k.tween(50,55,195,1020,'linear'),jump=k.p(52,55,'in')*135;
  k.actor('m',x,554-jump+Math.abs(k.wave(3))*7,1,{from:50,motion:'walk',rot:15,feet:false});
  k.actor('k',x-216,564-jump+Math.abs(k.wave(3,.18))*9,.92,{from:50,motion:'walk',rot:14,feet:false});
  umbrellaCel(k,x+57,410-jump,.53,{rot:26});
  hoverTram(k,1100,295,.45);cyberRain(k,.92);
}
function tramLeap(k){
  city(k,{pan:k.t*160});
  holoBillboard(k,46,158,329,115,'HYPER-NOODLE 99',pink);
  holoBillboard(k,895,94,327,124,'MEGA-DRI 2099',gold);
  const u=k.p(55,59,'linear'),x=k.mix(326,712,u),y=k.mix(540,413,u)-145*Math.sin(Math.PI*u);
  hoverTram(k,k.mix(927,583,u),508,1.18);
  speedLines(k,{x,y:y-126,color:'#00f5ff88'});
  k.actor('k',x-147,y+5,.76,{motion:'float-flail',from:55,feet:false,rot:9,shadow:false});
  k.actor('m',x,y,.82,{motion:'float',from:55,feet:false,rot:12,shadow:false});
  umbrellaCel(k,x+64,y-94,.47,{rot:44});cyberRain(k,1);
}
function carriage(k,{express=false}={}){
  k.bg(violet);
  k.poly([[0,29],[1280,29],[1280,157],[959,205],[308,205],[0,150]],'#463a76',{stroke:ink,width:5});
  k.poly([[0,513],[1330,513],[1330,720],[0,720]],'#211845',{stroke:ink,width:5});
  for(let i=0;i<4;i++){
    const x=23+i*325;
    k.rr(x,174,288,330,30,ink,{stroke:'#5a4b90',width:5});
    k.layer({clip:[x+11,185,266,307,22]},()=>{
      city(k,{pan:k.t*(express?415:100),tint:'#18103d40'});speedLines(k,{mode:'parallel',angle:-3,count:35,color:'#3095bd95'});
    });
    k.line([[x+14,468],[x+271,468]],i%2?pink:cyan,4);
  }
  k.line([[30,550],[1250,550]],pink,4);
  if(express)holoBillboard(k,408,46,465,105,'EXPRESS: SUBURB 9',cyan);
}
function inspection(k){
  carriage(k);
  k.actor('r',935,569,1.2,{motion:'point',from:59,emotion:'angry'});
  k.actor('m',430,580,1.02,{motion:'shrug',from:59,emotion:'confident'});
  k.actor('k',214,580,.84,{motion:'think',from:59,emotion:'nervous'});
  umbrellaCel(k,528,569,.66,{rot:8});
  district(k,'INTERCEPT / DOOR CONTROL','HOVER-TRAM INSPECTION');
}
function eyeDuel(k){
  const robot=k.t<70.35,c=robot?pink:cyan,x=robot?680:570;
  k.bg(robot?'#621d51':'#1c456c');
  speedLines(k,{x,y:326,color:robot?'#ffa3cd98':'#00f5ff9a',count:66,speed:.5});
  k.cam({x:640,y:360,zoom:k.tween(robot?65.8:70.35,robot?70.35:73,1,1.16)},()=>{
    k.poly([[110,284],[228,242],[1120,260],[1197,286],[1132,420],[228,435],[95,393]],robot?'#343055':'#e98e83',{stroke:ink,width:5});
    k.poly([[111,285],[228,255],[1120,267],[1186,296],[1085,326],[192,326]],robot?'#25152e':'#96596e');
    animeEyes(k,x,338,5.25,{single:true,color:c,narrow:robot,gaze:robot?-1:1});
    if(robot){
      k.ctx.save();k.ctx.setLineDash([35,6]);
      k.line([[176,390],[1123,390]],'#ff2a857c',2);k.ctx.restore();
    }
    animeMark(k,robot?'vein':'sweat',robot?1018:266,235,1.55);
  });
  if(k.on(70.25,70.36))impactFrame(k,{light:'#e7ffff',draw:()=>k.poly([[486,319],[745,260],[845,314],[745,360],[628,377]],ink)});
}
function express(k){
  if(k.t<79.9){
    carriage(k,{express:k.t>=76.4});
    close(k,'k',325,293,1.77,{motion:'typing',color:pink});
    hackingHud(k,637,192,563,330,{title:'HOVER-TRAM CONTROL',status:k.t>=76.4?'EXPRESS: SUBURB 9':'REQUESTING EXPRESS OVERRIDE',progress:k.p(73,76.4,'linear'),color:k.t>=76.4?gold:cyan});
    if(k.t>=76.4)animeMark(k,'sparkle',1186,176,.9);
  }else{
    city(k,{pan:k.t*215});
    holoBillboard(k,40,126,420,126,'CYBER-LAWN',gold);
    hoverTram(k,k.tween(79.9,85,400,1125,'linear'),457,1.12,{route:'EXPRESS: SUBURB 9'});
    speedLines(k,{mode:'parallel',count:64,angle:-5,color:'#00f5ff87'});cyberRain(k,.76);
  }
}

function eyecatch(k){
  k.bg('#35206f');
  k.poly([[0,513],[1300,8],[1300,440],[921,721],[0,721]],'#4367da');
  k.poly([[0,527],[1300,76],[1300,121],[0,587]],pink);
  k.circle(640,306,261,'#ff2a85',{stroke:ink,width:5});k.circle(640,306,227,gold,{stroke:ink,width:5});
  speedLines(k,{x:640,y:328,color:'#fff4aeaa',speed:.18,count:52});
  k.atTime(85.9,()=>{
    k.actor('m',416,560,1.28,{motion:'point',from:85,emotion:'triumphant'});
    k.actor('k',857,564,1.23,{motion:'present',from:85,emotion:'confident'});
  });
  visor(k,857,132,.5);
  umbrellaCel(k,609,156,.78,{rot:105});
  for(let i=0;i<12;i++)animeMark(k,'sparkle',100+i*97,180+k.rnd(i,60)*312,.25+.4*Math.abs(k.wave(.5,i*.13)));
  label(k,'RIZZTV ANIME HOUR',640,94,{size:28,fill:white});
  lockup(k,543,.8);
}

function bridge(k,{drift=0,broken=false}={}){
  const x=640+drift*340;
  k.poly([[x-82,365],[x+139,365],[1390,738],[-170,738]],'#292746',{stroke:ink,width:5});
  k.poly([[x-62,379],[x+114,379],[1017,720],[181,720]],'#42416d');
  k.line([[x-82,365],[-75,704]],pink,7);k.line([[x+139,365],[1360,674]],cyan,7);
  for(let i=0;i<15;i++){
    const z=wrap(i/15+k.t*.91,1),v=z*z;
    k.poly([[x+12+55*v,366+354*v],[x+19+72*v,366+354*v],[x+20+75*v,370+371*v],[x+11+55*v,370+371*v]],gold);
    const tx=x-92-610*v,ty=363+225*v;
    k.line([[tx,ty],[tx-8*v,ty-82*v]],violet,4+5*v);
    k.line([[tx-8*v,ty-82*v],[tx+34*v,ty-82*v]],pink,1+4*v);
  }
  if(broken){
    k.poly([[x-130,353],[x+68,361],[x+166,345],[x+234,363],[x+344,395],[x+222,408],[x+100,394],[x+31,407],[x-161,395]],night,{stroke:ink,width:5});
    k.line([[x-161,395],[x+31,407],[x+100,394],[x+222,408],[x+344,395]],pink,5);
  }
}
function ride(k,x,y,scale,{lean=0,trail=1}={}){
  k.layer({x,y,scale,rot:lean},()=>{
    k.layer({clip:[-210,-305,330,178]},()=>{
      k.actor('k',-63,-52,.44,{motion:'sit-perch',from:90,rot:19,shadow:false,feet:false,emotion:'nervous'});
      k.actor('m',17,-60,.5,{motion:'sit-perch',from:90,rot:22,shadow:false,feet:false,emotion:'confident'});
    });
    umbrellaCel(k,-104,-110,.34,{rot:-42});
    cyberBike(k,0,0,1,{trail});
    for(const [a,color] of [[-63,pink],[9,cyan]]){
      k.layer({x:a},()=>{
        k.poly([[-9,-132],[16,-130],[41,-106],[37,-89],[17,-48],[-6,-49],[7,-80],[5,-98],[-15,-106]],'#565587',{stroke:ink,width:4});
        k.poly([[-12,-129],[-12,-108],[6,-99],[9,-80],[-3,-51],[7,-51],[29,-94],[29,-105]],violet);
        k.line([[21,-124],[42,-106],[35,-89]],color,3);
        k.poly([[-4,-58],[16,-58],[13,-48],[28,-43],[27,-36],[-10,-36],[-14,-46]],ink);
        k.line([[-9,-43],[25,-40]],color,3);
      });
    }
    k.line([[54,-153],[46,-127],[65,-125]],ink,9);
    k.line([[54,-153],[46,-127]],'#83c6fc',5);
  });
}
function highwayStage(k,{drift=0,broken=false,billboard=false,rideDraw}={}){
  k.bg(night);
  k.stage3d({x:640+drift*63,y:360,z:19,roll:drift*5},[
    {z:1540,draw:()=>k.layer({x:640,y:360,scale:1.79},()=>{
      k.layer({x:-640,y:-360},()=>place(k,highway,640,720,{speed:1.6}));
    })},
    {z:1260,draw:()=>{
      for(let i=0;i<6;i++)darkTower(k,wrap(i*308-k.t*57,1848)-250,428,.89,180,150+(i%3)*86,i);
      if(billboard)holoBillboard(k,749,138,502,175,'MEGA-DRI 2099',pink);
    }},
    {z:997,draw:()=>bridge(k,{drift,broken})},
    {z:918,draw:()=>{speedLines(k,{mode:'parallel',angle:drift*19-9,count:56,color:'#66f5ff75'});rideDraw?.()}}
  ]);
}
function sparkSkid(k,x,y,amount=1){
  for(let i=0;i<30;i++){
    const u=wrap(k.t*(2+k.rnd(i,37)*2)+k.rnd(i,36),1),d=u*(90+k.rnd(i,35)*234)*amount;
    const dx=x-d,dy=y-u*(11+k.rnd(i,34)*109);
    k.poly([[dx,dy],[dx-14-u*25,dy-7],[dx+11,dy+2]],i%3?gold:pink);
  }
}
function pursuit(k){
  if(k.t<97){
    rooftop(k,{pan:k.t*94});place(k,shelter,640,720,{alpha:.43});
    const x=k.tween(90,97,425,830,'in');
    speedLines(k,{mode:'parallel',angle:-9,color:'#00f5ff76'});ride(k,x,552,1.24,{lean:-6,trail:k.tween(90,97,.26,1.05)});
    district(k,'WARRANTY VOID / IN MOTION','WORSE MODE');
  }else if(k.t<102.5){
    const drift=k.wave(.16)*.31;
    highwayStage(k,{drift,rideDraw:()=>{
      const x=660+105*k.wave(.22),y=520+22*k.wave(.34);
      ride(k,x,y,1.14,{lean:drift*24-4,trail:1.11});
    }});
    district(k,'AERIAL CAUSEWAY 09','RESIDENTIAL SPEED LIMIT: YES');
  }else if(k.t<106){
    k.bg('#183351');
    k.poly([[0,0],[493,0],[1170,720],[552,720]],'#402455');
    speedLines(k,{mode:'parallel',angle:11,color:'#00f5ff8e',thin:'#ff2a85cf',count:84,speed:.42});
    const push=k.tween(102.5,106,1,1.12);
    k.cam({x:640,y:360,zoom:push},()=>{
      close(k,'m',715,290,2.38,{color:cyan,emotion:'angry'});
      close(k,'k',312,360,1.72,{color:pink,mark:'sweat',emotion:'nervous'});
      cyberBike(k,843,681,1.93,{lean:-12,trail:.61});
    });
    label(k,'BRIDGE GAP AHEAD',925,140,{size:37,fill:gold});
  }else if(k.t<114){
    const u=k.p(106,114,'linear'),drift=.8*Math.sin(u*Math.PI);
    highwayStage(k,{drift,broken:true,rideDraw:()=>{
      const move=()=>{const v=k.p(106,114,'linear');ride(k,517+460*v,548+9*Math.sin(v*9),1.18,{lean:-5-23*Math.sin(v*Math.PI),trail:.8})};
      k.ghosts(move,{count:3,gap:.19,fade:.48});
      sparkSkid(k,365+460*u,545,1.3);
    }});
    if(k.on(109.48,109.59))impactFrame(k,{light:'#75fffb',draw:()=>k.poly([[416,384],[512,309],[622,323],[739,285],[865,332],[805,365],[693,400],[549,420]],ink)});
    label(k,'POWER SLIDE',984,157,{size:36,fill:gold});
  }else if(k.t<121){
    highwayStage(k,{drift:-.34,billboard:true,rideDraw:()=>ride(k,541,531,1.05,{lean:-7,trail:.97})});
    const rain=Math.max(0,Math.ceil(137.55-k.t));
    hackingHud(k,711,171,486,283,{title:'RAIN WINDOW',status:`LAST CLOUD / ${rain} SECONDS`,progress:k.p(114,132,'linear'),color:gold});
  }else{
    const u=k.p(121,132,'linear'),x=k.mix(328,1053,u),y=k.mix(575,434,u)-225*Math.sin(u*Math.PI);
    highwayStage(k,{drift:-.38,billboard:false,rideDraw:()=>{
      k.layer({x:101,y:518,rot:-17},()=>holoBillboard(k,0,-95,603,116,'MEGA-DRI 2099',pink));
      speedLines(k,{x,y:y-122,count:65,color:'#ffe600a3',thin:'#00f5ff94'});
      const leap=()=>{
        const v=k.p(121,132,'linear');
        ride(k,k.mix(328,1053,v),k.mix(575,434,v)-225*Math.sin(v*Math.PI),1.08,{lean:k.mix(-24,19,v),trail:1.14});
      };
      k.ghosts(leap,{count:2,gap:.2,fade:.52});
      if(u<.38)sparkSkid(k,x-90,y-8,.85);
    }});
    if(k.on(124.86,124.97))impactFrame(k,{light:'#fff49a',draw:()=>k.poly([[410,387],[474,322],[595,330],[689,292],[817,308],[869,339],[764,371],[591,409]],ink)});
  }
  cyberRain(k,k.tween(90,132,.95,.07,'linear'));
}

function culdesac(k,{clear=false}={}){
  place(k,suburb,640,720,{night:true});
  k.bg(clear?'#37235a77':'#20154d88');
  k.poly([[-20,546],[1300,520],[1300,720],[-20,720]],'#211a38',{stroke:ink,width:5});
  k.line([[-20,575],[1310,551]],cyan,4,{alpha:.68});
  k.line([[-20,582],[1300,561]],pink,3,{alpha:.5});
  place(k,house,1001,560,{scale:1.34});
  place(k,'prop.neon-sign',1075,603,{scale:.83,text:'SECTOR 9',h:21,color:cyan});
  for(let i=0;i<11;i++){
    const ax=54+i*113,ay=603+k.rnd(i,70)*109;
    k.line([[ax,ay],[ax+54+k.rnd(i,71)*92,ay-4]],i%2?'#00f5ff55':'#ff2a8566',2);
  }
}
function doorstep(k,{owner=false}={}){
  k.bg(violet);
  k.poly([[0,0],[830,0],[795,522],[0,584]],'#342956',{stroke:ink,width:5});
  for(let i=0;i<5;i++)k.line([[0,111+i*91],[837,111+i*91]],'#6b4a7a',3);
  k.poly([[842,0],[1280,0],[1280,529],[820,529]],'#79518b',{stroke:ink,width:5});
  k.poly([[909,47],[1180,47],[1180,552],[901,552]],'#ffd17e',{stroke:ink,width:5});
  if(owner){
    k.poly([[912,51],[1131,51],[1131,551],[910,551]],'#40264a',{stroke:ink,width:5});
    k.poly([[1131,51],[1248,114],[1245,515],[1131,551]],'#ffd17e',{stroke:ink,width:5});
    k.poly([[1153,114],[1228,153],[1226,440],[1153,474]],'#b26770',{stroke:ink,width:4});
  }else{
    k.rr(948,145,176,197,26,'#493067',{stroke:ink,width:5});
    k.line([[1036,150],[1036,338]],cyan,4);k.line([[954,242],[1119,242]],cyan,4);
    k.circle(1129,425,12,gold,{stroke:ink,width:4});
  }
  k.rect(882,551,329,29,'#52345e',{stroke:ink,width:4});
  label(k,'404',1051,112,{size:29,fill:cyan});
}
function presentUmbrella(k){
  k.atTime(141,()=>k.actor('m',474,566,1.33,{motion:'present',from:138,emotion:'triumphant',say:false}));
  umbrellaCel(k,666,168,.78,{rot:112});
}
function payoff(k){
  if(k.t<138){
    culdesac(k);
    const x=k.tween(132,134.6,160,677),y=552;
    if(k.t<135)speedLines(k,{mode:'parallel',count:37,color:'#00f5ff65',speed:.7});
    ride(k,x,y,1.15,{lean:k.tween(132,134.8,-23,0),trail:k.tween(132,135,1,0)});
    if(k.t<135)sparkSkid(k,x-146,y,k.tween(132,135,1.25,.16));
    const u=k.p(135,137.55,'in'),dy=k.mix(46,537,u);
    if(k.on(135,137.55))animeMark(k,'sweat',850,dy,.6);
    k.ring(850,575,137.55,{color:cyan,r:45,dur:.41,width:4});
    cyberRain(k,k.tween(132,135,.25,0));
    district(k,'DELIVERY / ON TIME','CUL-DE-SAC 404');
  }else if(k.t<145.55){
    doorstep(k,{owner:k.t>=143.8});
    aura(k,542,513,1.56);
    k.cam({x:640,y:360,zoom:k.tween(138,145.55,1,1.09)},()=>{
      k.actor('k',198,568,1,{motion:'arms-folded',from:138,emotion:'confident'});
      presentUmbrella(k);
      if(k.t>=143.8)k.actor('o',1004,551,.93,{motion:'idle',from:143.8,emotion:'deadpan'});
    });
    for(let i=0;i<6;i++)animeMark(k,'sparkle',528+i*51,190+k.rnd(i,80)*231,.3+.3*Math.abs(k.wave(.4,i*.2)));
  }else{
    doorstep(k,{owner:true});
    if(k.t<150){
      presentUmbrella(k);
      k.actor('o',1001,552,1.05,{motion:'deadpan',from:145.55,emotion:'deadpan'});
      animeMark(k,'sweat',550,189,1.18);
    }else{
      k.poly([[0,50],[555,50],[630,538],[0,538]],'#451f58',{stroke:ink,width:5});
      close(k,'m',312,292,2.04,{color:cyan,mark:'blush',emotion:'exhausted'});
      k.actor('o',1001,552,1.05,{motion:'arms-folded',from:150,emotion:'deadpan'});
      animeMark(k,'sweat',431,203,1.03);
    }
  }
}

function ending(k){
  culdesac(k,{clear:true});
  k.poly([[0,0],[1280,0],[1280,311],[0,279]],'#141234');
  k.circle(206,143,123,'#5a326b');k.circle(206,143,101,'#a75a95');
  for(let i=0;i<65;i++){
    const x=k.rnd(i,91)*1280,y=37+k.rnd(i,92)*260;
    k.circle(x,y,i%12===0?2.2:1,i%5?white:cyan);
  }
  for(let i=0;i<10;i++)k.line([[74,120+i*15],[336,120+i*15]],'#542d6b',2,{alpha:.63});
  k.poly([[0,351],[1280,488],[1280,720],[0,720]],'#1c163a90');
  k.poly([[24,494],[525,489],[620,519],[602,573],[0,594],[0,533]],'#4c3a6a',{stroke:ink,width:5});
  k.poly([[0,533],[620,519],[602,573],[0,594]],'#2e234a');
  k.line([[0,533],[620,519]],'#b976b5',4);
  k.atTime(158.2,()=>{
    k.actor('k',305,566,.95,{motion:'sit-perch',from:154,emotion:'warm'});
    k.actor('m',483,566,1.04,{motion:'sit-perch',from:154,emotion:'exhausted'});
    umbrellaCel(k,204,560,.98,{rot:-13});
  });
  neonPetals(k,26);
  const rows=[['NEO-SUBURB 2099',gold],['RAIN WINDOW',cyan],['MATTHEW / DEADLINE COURIER',white],['KYLE / SIGNAL PILOT',white],
    ['MR. HENDERSON / HOMEOWNER',white],['HOVER-TRAM INSPECTOR / INSPECTION',white],['OPENING: DRY SIDE OF THE NIGHT',cyan],
    ['ENDING: AFTER THE WEATHER',cyan],['A RIZZTV ANIME HOUR ORIGINAL',gold]];
  k.poly([[664,65],[1216,65],[1249,98],[1249,565],[694,565],[664,535]],'#171130dc',{stroke:ink,width:5});
  k.line([[664,65],[1216,65],[1249,98]],pink,3);
  k.layer({clip:[681,78,550,466]},()=>{
    const y=k.tween(154,172,562,-470,'linear');
    rows.forEach(([name,color],i)=>label(k,name,956,y+i*52,{size:i===0?33:23,fill:color,max:514,small:true}));
  });
  label(k,'AFTER THE WEATHER',363,615,{size:27,fill:cyan});
}
function plaid(k,x,y,scale){
  k.layer({x,y,scale,rot:-9},()=>{
    const canopy=[[ -219,15],[-183,-62],[-108,-120],[0,-143],[92,-121],[179,-62],[219,15],[112,-9],[0,14],[-116,-9]];
    const path=c=>{canopy.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath()};
    k.poly(canopy,pink,{stroke:ink,width:5});
    k.layer({clip:path},()=>{
      for(let i=-5;i<=5;i++){k.rect(i*53,-160,22,197,'#581b50ac');k.rect(-240,i*35,480,14,'#ffe600a0')}
      k.poly([[-210,-12],[0,-27],[220,3],[220,31],[-220,31]],'#6a2051a0');
    });
    k.line([[0,-137],[0,118],[17,138],[48,130]],ink,8);
  });
}
function preview(k){
  k.bg('#291852');speedLines(k,{x:819,y:380,count:78,color:'#ff2a8596',thin:'#00f5ff93',speed:.44});
  if(k.t<177.8){
    k.poly([[0,51],[1280,51],[1280,178],[0,208]],night,{stroke:ink,width:5});
    label(k,'NEXT EPISODE:',640,105,{size:27,fill:gold});
    headline(k,'THE PLAID UMBRELLA PROTOCOL',640,165,63,white,1120);
    plaid(k,820,391,1.36);
    close(k,'k',348,380,1.45,{color:pink,mark:'sweat',emotion:'nervous'});
    hackingHud(k,914,353,282,175,{title:'PLAID MAP',status:'ROUTE FOUND',progress:1});
  }else{
    k.poly([[32,255],[1248,211],[1248,474],[32,516]],gold,{stroke:ink,width:5});
    k.line([[36,267],[1240,221]],pink,7);
    headline(k,'TO BE CONTINUED →',640,401,98,white,1110);
    animeMark(k,'sparkle',1142,289,1.25);
  }
}

const shots=[[0,cold],[3,opening],[27,dataTag],[36,hoa],[48.5,faceoff],[50,sprint],[55,tramLeap],[59,inspection],
  [65.8,eyeDuel],[73,express],[85,eyecatch],[90,pursuit],[132,payoff],[154,ending],[172,preview]];

const op={
  bpm:160,chords:'Am F C G Am F Dm E Am F C G Am F Dm E',
  drums:{kick:'X...x.x.X...x.x.',snare:'....X.......X...',hat:'X.x.x.x.X.x.x.xx',open:'..x.......x.....'},
  drumGain:.87,
  parts:[{voice:'bass',mode:'root',octave:2,pattern:'X.xxX.xxX.xxX.xx',gain:.56},
    {voice:'saw',mode:'chord',octave:4,pattern:'x...x.x.x...x.x.',gain:.2,pan:-.3},
    {voice:'pluck',mode:'arp',octave:4,pattern:'x.x.xxx.x.x.xxx.',gain:.21,pan:.31}],
  melody:[{voice:'chip',notes:'E5:2 A5:2 G5:2 E5:2 C6:3 B5:1 A5:4 F5:2 A5:2 C6:2 E6:2 D6:3 C6:1 A5:4 G5:2 C6:2 E6:2 D6:2 C6:2 A5:2 G5:4 B5:2 D6:2 E6:2 D6:2 B5:2 A5:2 E5:4',loop:true,to:22.5,gain:.55},
    {voice:'saw',notes:'A4+A5+C6:4 E5+E6:4 A4+A5:8',at:22.5,gain:.48}]
};
const battle={
  bpm:156,chords:'Am F Dm E Am Am F E',
  drums:{kick:'X.x...x.X..x.xx.',snare:'....x.......X...',hat:'x.x.xx.xx.x.xx.x',tom:'...........x...x'},
  drumGain:.8,
  parts:[{voice:'bass',mode:'root',octave:2,pattern:'X.xx...xX.xx...x',gain:.52},
    {voice:'acid',mode:'arp',octave:3,pattern:'x.xx.x.xx.x.x..x',gain:.23,pan:-.28},
    {voice:'pad',mode:'chord',octave:3,pattern:'X...............',gain:.24,pan:.27}],
  melody:[{voice:'saw',notes:'E4:2 A4:2 G4:2 E4:2 C5:3 B4:1 A4:4 F4:4 A4:4 D5:2 C5:2 A4:4',loop:true,gain:.34}]
};
const after={
  bpm:80,chords:'Am F C G Am F Dm E Am C F Am',
  parts:[{voice:'pad',mode:'chord',octave:3,pattern:'X...............',gain:.29},
    {voice:'piano',mode:'arp',octave:3,pattern:'X...x.x...x.x...',gain:.46,pan:-.2}],
  melody:[{voice:'bell',notes:'E5:2 A5:2 G5:4 E5:4 -:4 C6:3 B5:1 A5:8 F5:4 E5:4 G5:4 C6:4 A5:8',loop:true,gain:.39,pan:.22}]
};

export default defineFilm({
  id:'neo-suburb-2099',title:'NEO-SUBURB 2099',seconds:180,
  tagline:'One umbrella. One rain window. One suburb with a firmware problem.',
  cast,lines,
  draw(k){
    k.captionStyle=captionStyle;
    const [,shot]=shots.findLast(([start])=>k.t>=start)??shots[0];
    shot(k);
    k.wipe(85,{type:'bars',dur:.31,colors:[cyan,pink,gold]});
    caption(k);
  },
  sound(s){
    s.bed('rain_heavy',0,27,.22);
    s.bed('rain_light',27,85,.18);
    s.bed('rain_light',90,134,.18);
    s.bed('amb_outdoor_street',134,154,.17);
    s.music(op,{from:3,to:27,gain:.67,fadeOut:.15});
    s.music({...battle,drumGain:.46},{from:27,to:55,gain:.45,fadeOut:.29});
    s.music(battle,{from:55,to:85,gain:.51,fadeOut:.15});
    s.music({...op,melody:[{voice:'chip',notes:'E5:2 A5:2 G5:2 E5:2 C6:3 B5:1 A5:4 F5:4 C6:4 A5:16',gain:.55}]},{from:85,to:90,gain:.57,fadeOut:.2});
    s.music(battle,{from:90,to:132,gain:.68,fadeOut:.27});
    s.music({...op,drumGain:.34},{from:132,to:145.55,gain:.48,fadeOut:.09});
    s.music(after,{from:154,to:172,gain:.66,fadeOut:.65});
    s.music(battle,{from:172,to:180,gain:.48,fadeOut:.16});
    const q=(recipe,time,gain,opts)=>s.q(recipe,time,{gain,...opts});
    q('impact_punch',.3,.43);q('thunder_roll',.38,.44,{to:2.98,fadeOut:.15});q('commercial_sparkle',1.31,.43);
    q('whoosh_fast',3,.53);q('whoosh_fast',7,.43,{pan:.47});q('keyboard_typing',11,.34);
    q('truck_rev',15,.28,{to:17,fadeOut:.4,rate:1.3});q('impact_thud',19,.45);q('commercial_sparkle',24.75,.44);
    q('paper_rustle',29.8,.27);q('keyboard_typing',36,.52);q('phone_mobile_buzz',40,.21);
    q('gameshow_correct',44.8,.45);q('commercial_whoosh_in',48.5,.34);
    q('footsteps_walk',50,.47,{rate:1.32,pan:-.22});q('whoosh_slow',54.8,.56);
    q('impact_metal_clang',58.17,.37,{to:59.2,fadeOut:.1});q('radio_squelch',62.9,.29);
    q('riser_short',68.9,.41,{to:70.25,fadeOut:.05});q('impact_punch',70.25,.5);
    q('keyboard_typing',73.54,.45);q('gameshow_correct',76.38,.5);q('whoosh_fast',79.85,.44,{pan:.45});
    q('commercial_bumper',85,.27,{to:86.7,fadeOut:.13});q('commercial_sparkle',87.9,.34);
    for(const [t,pan] of [[90,-.5],[94,.24],[98,-.19],[102,.38],[106,-.42],[112,.58],[117,.09],[122,-.29],[127,.41],[132,.47]])
      q('truck_rev',t,.31,{pan,rate:t>=106?1.28:1.12,to:t+2.32,fadeOut:.35});
    q('sparkler_fizzle',106.3,.44,{to:110,fadeOut:.23});q('impact_punch',109.48,.48);q('sub_drop',110.1,.27);
    q('gameshow_timer',115.4,.38);q('gameshow_timer',118.4,.36);q('riser_long',121,.51,{to:124.86,fadeOut:.04});
    q('impact_punch',124.86,.53);q('whoosh_slow',124.98,.51);q('impact_metal_clang',132.1,.32,{to:133.38,fadeOut:.12});
    q('sparkler_fizzle',132.5,.43,{to:135,fadeOut:.15});q('cup_set_down',137.55,.44,{rate:1.34});
    q('door_knock',138.15,.42);q('door_open_creak',143.78,.49);q('commercial_sparkle',144.4,.3,{to:145.55});
    q('fabric_rustle',148.9,.22);q('commercial_sparkle',154,.29);q('station_channel_switch',172,.5);
    q('gameshow_reveal',175,.34,{to:177.8});q('impact_thud',177.83,.57);q('commercial_sparkle',178.26,.37);
  }
});
