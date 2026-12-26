// PARTLY KYLE: a live local forecast in which the map is legally binding.
import {defineFilm,fx,ease,clamp,mix,rnd,TAU} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import * as A from './local-weather-art.mjs';
const {INK,RED,BLUE,ORANGE}=A;

// ---- state of the world, a pure function of time ----
const T={sun:11,goose:28,erase:41.6,crayon:47.5,twist:53.5,twistEnd:62};
const sunU=t=>clamp((t-T.sun)/4.6),gooseU=t=>clamp((t-T.goose)/2.4),crayU=t=>clamp((t-T.crayon)/2.6);
const has=t=>({sun:t>=12.6&&t<T.twist,goose:t>=29.4&&t<T.erase+.5,erased:t>=T.erase+.5&&t<T.crayon+.4,bank:t<T.erase+.5,crayon:t<T.crayon?0:crayU(t)});

// The sun that turned up, wearing what Kyle drew.
function bigSun(k,x,y,s){const g=ease.back(clamp((k.t-12.6)/.7));if(g<=0)return;k.layer({x,y,scale:s*g},()=>{
  k.circle(0,0,260,k.rad(0,0,260,'#fff2a0cc','#ffb03000'));k.circle(0,0,100,'#ffd23f');
  A.doodle(k,A.sunStrokes(0,0),sunU(k.t));})}
function bigGoose(k,x,y,s){const t=k.t-29.4;if(!has(k.t).goose)return;const u=ease.back(clamp(t/1.1));
  place(k,'creature.goose-hero',x,y+(1-u)*600+Math.sin(k.t*2)*6,{scale:s*.82,pose:(k.t%4)<1.2?'honk':'stand'})}
// Planes for stage3d; extras are slotted between them.
const planes=(k,extra=[])=>{const s=has(k.t),heat=s.sun?1:0;return [
  {z:2600,draw:()=>k.layer({x:640,y:360,scale:2.7},()=>k.layer({x:-640,y:-360},()=>A.townSky(k,{heat,dark:k.t>=T.twist&&k.t<T.twistEnd?1:0})))},
  {z:1900,draw:()=>{if(s.sun)bigSun(k,1180,-20,1.7)}},
  {z:1500,draw:()=>k.layer({x:640,y:600,scale:1.5},()=>k.layer({x:-640,y:-600},()=>A.townHills(k)))},
  {z:1250,draw:()=>bigGoose(k,700,590,1.65)},
  {z:1000,draw:()=>A.townStreet(k,s)},
  {z:760,draw:()=>A.townFront(k)},...extra]};
const town=(k,cam={},extra)=>k.stage3d({x:640,y:360,...cam},planes(k,extra));
const windowView=(k,x,y,w,h)=>{k.rr(x-12,y-12,w+24,h+24,8,'#e8ecf4',{stroke:INK,width:5});k.layer({x,y,clip:[0,0,w,h]},()=>k.layer({x:w/2-640*h/720,y:0,scale:h/720},()=>town(k)));k.line([[x+w/2,y],[x+w/2,y+h]],'#e8ecf4',9);k.line([[x,y+h/2],[x+w,y+h/2]],'#e8ecf4',9)};

// What is on the map at this moment (map space).
function mapNow(k,{ownPen=true}={}){
  const t=k.t;let tip=null;
  if(t>=64){k.bg('#fbf7ea');A.sevenDay(k,clamp((t-64)/3.2)*7);return}
  A.mapArt(k,{bank:t<T.erase+.5});
  if(t>=T.sun&&t<T.goose)tip=A.doodle(k,A.sunStrokes(),sunU(t));
  if(t>=T.goose&&t<T.erase+1.4){if(t>=T.goose+2.4)A.doodle(k,A.sunStrokes(),1);tip=A.doodle(k,A.gooseStrokes(),gooseU(t))}
  if(t>=T.erase){const u=clamp((t-T.erase)/1.2),x=mix(250,860,ease.inOut(u))+Math.sin(u*38)*40,y=330+Math.sin(u*30)*120;
    if(u>0)k.ellipse(480,370,250*ease.out(u),180*ease.out(u),'#fbf7ea');
    if(t<T.erase+1.4&&ownPen){k.layer({x,y,rot:-14},()=>{k.rr(-90,-44,180,88,16,'#f28aa0',{stroke:INK,width:6});k.rect(-20,-44,60,88,'#3c66c4')})}}
  if(t>=T.crayon&&t<T.twist)A.crayonBank(k,420,455,crayU(t),.62);
  if(t>=T.twist&&t<64)tip=A.doodle(k,A.spiralStrokes(),clamp((t-T.twist)/1.8));
  if(tip&&ownPen)A.pen(k,tip[0],tip[1],{color:tip[2],scale:1.3});
}
const mapFull=(k,zoom=1,x=640,y=360,rot=0)=>{k.bg('#c9ced8');k.cam({x,y,zoom,rot},()=>mapNow(k))};

// ---- studio ----
function bug(k){k.rr(1010,24,240,56,8,'#10245e',{stroke:'#ffffff',width:3});k.text('ACTION WEATHER 4½',1130,60,{size:20,font:'Anton',weight:400,quiet:true,small:true})}
const stage=asset('set.local-tv-stage');
function backdrop(k){k.layer({x:640,y:360,scale:1.02},()=>place(k,stage,0,360))}
const kyle=(k,x,y,s,o={})=>{k.actor('k',x,y,s,{motion:'present',emotion:'excited',...o});};
function handPen(k,x,y,color=RED,rot=30){A.pen(k,x,y,{color,scale:.62,rot})}
function desk(k){A.anchorDesk(k,330,720);place(k,'prop.studio-mic',520,548,{scale:1.1})}
function studioWide(k,{mo={},ko={},win=true}={}){
  backdrop(k);if(win)windowView(k,60,120,360,230);
  A.board(k,660,120,500,mapNow);
  k.actor('m',310,800,1.28,{motion:'idle',...mo});desk(k);
  kyle(k,1170,720,1.12,{flip:true,motion:'point',...ko});handPen(k,1035,400,BLUE,-50);
}

// ---- shots ----
function title(k){const t=k.t;
  k.bg('#10245e');k.rays?.();backdrop(k);k.rect(0,0,1280,720,'#10245ecc');
  k.text('RTV 4½ · GRAVEL BAY ACTION WEATHER',640,160,{size:34,font:'Anton',weight:400,fill:'#ffd23f',tracking:3,max:1100});
  k.layer({x:640,y:380,rot:-4},()=>{k.rr(-520,-125,1040,240,20,'#fbf7ea',{stroke:INK,width:8});
    const u=k.p(.2,2.1,'linear');k.layer({clip:[-510,-125,1020*u,240]},()=>k.text('PARTLY KYLE',0,55,{size:160,font:'Comic Relief',weight:700,fill:BLUE,max:980}));
    A.marker(k,[[-430,85],[-150,100],[130,80],[430,92]],k.p(2.1,2.7),RED,14);
    if(u<1)A.pen(k,-490+980*u,10+Math.sin(t*30)*45,{color:BLUE,scale:1.1})});
  k.text('with a 90% chance of him',640,590,{size:36,font:'Lora',italic:true,weight:400,alpha:k.p(2.4,3)});
  k.vignette(.4);}
function open(k){ // 4..10.6 studio
  const z=mix(1.06,1,k.p(4,10.6,'inOut'));k.cam({zoom:z},()=>studioWide(k,{mo:{motion:'present',emotion:'confident'},ko:{motion:k.t<7.4?'idle':'celebrate'}}));bug(k);
  k.nameCard('MATTHEW','Anchor. Bought a real map.',4.4,7.6,{y:520,x:60});
  k.nameCard('KYLE','Meteorologist since lunch',7.9,10.5,{x:780,y:520});}
function drawSun(k){ // 10.6..15.8 the map, close
  mapFull(k,mix(1.45,1.15,k.p(10.6,15.6,'inOut')),mix(930,840,k.p(10.6,15.6)),mix(230,300,k.p(10.6,15.6)),mix(-2,1,k.p(10.6,15.8)));bug(k)}
function splitSun(k){ // 15.8..20.4 map and reality, same stroke
  k.split([{pts:[[0,0],[700,0],[560,720],[0,720]],draw:()=>{k.bg('#fbf7ea');k.cam({x:1210,y:270,zoom:1.3},()=>mapNow(k))}},
    {pts:[[700,0],[1280,0],[1280,720],[560,720]],draw:()=>k.layer({x:300},()=>town(k,{x:930,y:mix(470,170,k.p(15.8,19,'inOut')),z:-100}))}],{gap:12,color:INK});
  const tag=(s,x)=>{k.rr(x-110,30,220,54,8,INK);k.text(s,x,70,{size:34,font:'Anton',weight:400,quiet:true})};tag('THE MAP',200);tag('THE SKY',950);}
function window1(k){ // 20.4..23 Matthew notices the window
  backdrop(k);windowView(k,300,90,680,390);k.actor('m',k.tween(20.4,21,60,190),1040,2,{motion:'surprised',emotion:'nervous',gaze:[1,-.3]});bug(k);
  k.grade('golden',.35);}
function dolly(k){ // 23..27.6 vertigo on Matthew
  const u=k.p(23,27,'inOut'),v=k.vertigo(u,{from:1000,to:430});
  k.stage3d({x:640,y:360,...v},[{z:2000,draw:()=>k.layer({x:640,y:360,scale:2.6},()=>k.layer({x:-640,y:-360},()=>{backdrop(k);windowView(k,420,180,440,260)}))},
    {z:1000,draw:()=>k.actor('m',640,1180,2.3,{motion:'surprised',emotion:'nervous'})}]);
  k.grade('golden',.5);k.vignette(.5);bug(k)}
function drawGoose(k){ // 27.6..29.6
  mapFull(k,mix(1.3,1.55,k.p(27.6,29.6)),680,360,-2);bug(k)}
function gooseRises(k){ // 29.6..34
  const q=k.t<30.6?22*(1-k.p(29.6,30.6)):0;
  town(k,{x:mix(520,720,k.p(29.6,34,'inOut')),y:mix(400,200,k.p(29.6,32,'inOut')),z:mix(100,-260,k.p(29.6,33,'inOut')),shake:q,roll:-3});
  k.actor('m',150,900,1.4,{motion:'surprised',emotion:'nervous'});kyle(k,1150,900,1.4,{motion:'celebrate',flip:true});handPen(k,1235,480,INK,20);
  if(k.on(30.4,31.8))k.text('HONK',330,190,{size:130,font:'Anton',weight:400,fill:'#fff',stroke:INK,width:14,rot:-8,scale:ease.back(k.p(30.4,30.7)),quiet:true});
  bug(k)}
function field(k){ // 34..40.6 camcorder report
  k.cam({x:640+Math.sin(k.t*2.3)*14,y:360+Math.sin(k.t*3.1)*10,zoom:1.08,rot:Math.sin(k.t*1.7)*1.6},()=>{
    town(k,{x:760,y:250,z:-140});
    k.actor('m',k.tween(34,35,500,430),1000,1.8,{motion:'hold-low',emotion:'nervous'});
    place(k,'prop.hand-mic',515,600,{scale:1.7,rot:-22});
    const gx=k.tween(36,40.5,1500,-200,'linear');place(k,'creature.sheep',gx,470-Math.abs(Math.sin(k.t*4))*70,{scale:1.2,rot:k.t*200,mood:'running'});});
  asset('shot.camcorder-hud').run(k,{date:'DEC 25',time:'LIVE',battery:[20,40]});k.scanlines(.1);}
function erase(k){ // 40.6..43.2
  if(k.t<42.1){mapFull(k,1.35,520,360,2);handPen(k,1180,800)}
  else{town(k,{x:480,y:380,z:220,shake:8*(1-k.p(42.1,42.8))});const u=k.p(42.1,42.7);k.ring(480,360,42.1,{color:'#f28aa0',r:500,dur:.6,width:26});if(u<1)for(let i=0;i<40;i++)k.rect(480+(rnd(i,1)-.5)*500*(.3+u),350+(rnd(i,2)-.5)*400+u*u*300,16,8,'#f28aa0',{alpha:1-u})}
  bug(k)}
function replay(k){ // 43.2..45.4 instant replay, rewound then slow
  const tt=k.t<43.9?mix(43,41.7,k.p(43.2,43.9,'linear')):mix(41.7,42.9,k.p(43.9,45.4,'linear'));
  k.atTime(tt,()=>town(k,{x:430,y:420,z:380}));k.vhs({});
  k.rr(40,40,400,70,8,RED);k.text(k.t<43.9?'◀◀ REWIND':'INSTANT REPLAY',240,90,{size:40,font:'Anton',weight:400,quiet:true});}
function askBank(k){ // 45.4..47.6 two close-ups
  k.split([{pts:[[0,0],[690,0],[590,720],[0,720]],draw:()=>{backdrop(k);k.actor('m',320,1180,2.4,{motion:'idle',emotion:'deadpan'})}},
    {pts:[[690,0],[1280,0],[1280,720],[590,720]],draw:()=>{k.bg('#e0562f');k.rays?.();k.actor('k',950,1180,2.4,{motion:'think',emotion:'excited',flip:true});handPen(k,1140,560,RED,25)}}],{gap:14,color:'#fff'});bug(k)}
function crayon(k){ // 47.6..53.6
  if(k.t<49){mapFull(k,2.1,420,330,-3)}
  else{town(k,{x:mix(470,420,k.p(49,53)),y:mix(330,400,k.p(49,53)),z:mix(100,330,k.p(49,53.6,'inOut'))});
    k.actor('m',150,900,1.45,{motion:'skeptical',emotion:'deadpan'});
    if(k.t>51.4){kyle(k,1130,900,1.45,{flip:true,motion:'celebrate'});handPen(k,1230,470,RED,20)}}
  bug(k)}
function bigFinish(k){ // 53.6..55.6
  k.cam({rot:mix(0,-8,k.p(53.6,55.6)),zoom:1.1},()=>mapFull(k,mix(1,1.25,k.p(53.6,55.6)),660,330));bug(k)}
// Everything Gravel Bay owns, going round.
const debris=[['creature.sheep',.9,{mood:'running'}],['prop.suburban-house',.7,{}],['creature.gnome-alan',1,{}],['creature.suitcase-wild',.8,{mood:'startled'}],['prop.plank-desk',.45,{}],['creature.sheep',.7,{}],['prop.clear-umbrella',.7,{}],['creature.gnome-holiday',.9,{}],['prop.washing-machine',.8,{}],['prop.roast-ham',1,{}],['creature.suitcase-wild',.7,{color:'#d8453c'}],['prop.traffic-cone',1,{}],['creature.goose-hero',.35,{pose:'honk'}],['prop.orange-sofa',.6,{}],['prop.city-block',.5,{sign:'PIES'}],['prop.teacup',1,{}]];
function funnel(k,cx){for(let i=0;i<26;i++){const u=i/25,y=mix(640,-160,u),w=mix(50,470,u*u)+Math.sin(k.t*5+i)*20,x=cx+Math.sin(k.t*2+u*5)*60*u;
  k.ellipse(x,y,w,26+u*40,i%2?'#aab4c8':'#8c97ae',{alpha:.55});A.marker(k,Array.from({length:14},(_,j)=>{const a=k.t*7+i*.8+j/13*4;return [x+Math.cos(a)*w,y+Math.sin(a)*(20+u*36)]}),1,BLUE,6,{seed:i})}}
function swirl(k,front){const out=[];debris.forEach(([id,s,o],i)=>{const a=k.t*1.9+i*TAU/debris.length*1.0+(i%3),h=(i*.618)%1,r=200+h*380,z=1000+Math.sin(a)*330;if((z<1000)!==front)return;
  out.push({z,draw:()=>place(k,id,660+Math.cos(a)*r,mix(600,60,h)+Math.sin(k.t*3+i)*25,{scale:s,rot:(k.t*90*(i%2?1:-1)+i*40)%360,...o})})});return out}
function tornadoScene(k,cam){
  const spin=Math.sin(k.t*1.6);
  town(k,cam,[...swirl(k,false),{z:1001,draw:()=>funnel(k,660)},...swirl(k,true),
    {z:860,draw:()=>k.layer({x:330+spin*70,y:330+Math.cos(k.t*2)*30,rot:-12+spin*10},()=>{k.actor('m',0,250,1.05,{motion:'idle',emotion:'confident'});place(k,'prop.plank-desk',0,285,{scale:.55});place(k,'prop.studio-mic',90,208,{scale:.8})})},
    {z:900,draw:()=>k.layer({x:960-spin*60,y:250+Math.sin(k.t*2.4)*40,rot:k.t*40%360},()=>{k.actor('k',0,200,1,{motion:'celebrate',emotion:'excited'});handPen(k,70,-60,BLUE,30)})}]);
}
function tornado(k){ // 55.6..62: live, freeze and fly through, resume
  const freeze=58;
  if(k.t<freeze)tornadoScene(k,{x:660,y:300,z:mix(-400,-150,k.p(55.6,freeze,'inOut')),shake:6,roll:Math.sin(k.t*2)*3});
  else if(k.t<60.8){const u=k.p(freeze,60.8,'inOut'),cam={x:660+Math.sin(u*TAU*.75)*330,y:300-Math.sin(u*Math.PI)*90,z:mix(-150,60,Math.sin(u*Math.PI)),roll:Math.sin(u*TAU)*10};
    k.atTime(freeze,()=>tornadoScene(k,cam));k.grade('cold',.3);k.letterbox(mix(1.78,2.39,clamp((k.t-freeze)*3)));
    const tag=(s,x,y,from)=>{if(k.t<from)return;const w=k.measure(s,{size:28,font:'Courier 10 Pitch'})+30;k.rr(x-w/2,y-34,w,48,6,'#fbf7ea',{stroke:INK,width:4});k.text(s,x,y,{size:28,font:'Courier 10 Pitch',fill:INK,quiet:true})};
    tag('SHEEP: NOT FORECAST',290,150,58.4);tag('HAM: 40% CHANCE',990,180,59.2);tag('ANCHOR: CONTINUING',640,560,59.9)}
  else tornadoScene(k,{x:660,y:300,z:-150,shake:8,roll:Math.sin(k.t*2)*3});
  bug(k)}
function calm(k){ // 62..64 sudden quiet
  studioWide(k,{mo:{motion:'idle',emotion:'deadpan'},ko:{motion:'celebrate'}});
  place(k,'creature.sheep',320,330,{scale:.8});place(k,'prop.roast-ham',560,715,{scale:1.1});place(k,'creature.gnome-alan',850,715,{scale:.8,rot:14});bug(k)}
function seven(k){ // 64..68.4
  k.bg('#c9ced8');k.cam({zoom:mix(1.12,1,k.p(64,67.6,'inOut'))},()=>mapNow(k));bug(k)}
function geese(k){ // 68.4..71.4
  const cam={x:640,y:mix(420,290,k.p(68.4,70,'out')),z:-380};
  const many=[];for(let i=0;i<7;i++){const u=ease.back(k.p(68.5+i*.16,69.1+i*.16,'linear'));many.push({z:1180+(i%2)*90,draw:()=>place(k,'creature.goose-hero',-300+i*300,660+(1-u)*700,{scale:1.05,pose:k.t>70?'honk':'stand'})})}
  town(k,cam,many);bug(k)}
function signoff(k){ // 71.4..74 push in as the moustache goes on
  const z=mix(1,2.5,k.p(71.7,72.8,'inOut'));
  k.cam({x:mix(640,520,(z-1)/1.5),y:mix(360,370,(z-1)/1.5),zoom:z},()=>{
    backdrop(k);k.actor('m',520,1120,2.2,{motion:'idle',emotion:k.t>72.6?'deadpan':'confident'});
    const u=k.p(72.3,73.4,'linear');
    k.layer({clip:[456,300,128*u,120]},()=>A.handlebar(k,520,361,.5));
    if(u>0&&u<1)A.pen(k,456+128*u,361+Math.sin(k.t*40)*7,{color:INK,scale:.55,rot:55})});
  bug(k)}
function button(k){ // 74..end Kyle draws on your screen
  backdrop(k);k.actor('k',640,1100,2.15,{motion:'point-left',emotion:'excited',gaze:[0,0]});bug(k);
  const u=k.p(74.6,76.2,'linear');
  k.layer({clip:[180,0,920*u,720]},()=>A.handlebar(k,640,470,4.2));
  if(u>0&&u<1)A.pen(k,180+920*u,470+Math.sin(k.t*34)*60,{color:INK,scale:2.2});
  if(k.t>76.5){k.layer({x:640,y:150,rot:-4,scale:ease.back(k.p(76.5,76.9))},()=>{k.text('NOW YOU HAVE ONE TOO',0,0,{size:64,font:'Comic Relief',weight:700,fill:'#fff',stroke:INK,width:14})})}}

const cuts=[[0,title],[4,open],[10.6,drawSun],[15.8,splitSun],[20.4,window1],[23,dolly],[27.6,drawGoose],[29.6,gooseRises],[34,field],[40.6,erase],[43.2,replay],[45.4,askBank],[47.6,crayon],[53.6,bigFinish],[55.6,tornado],[62,calm],[64,seven],[68.4,geese],[71.4,signoff],[74,button]];
const shot=t=>{let f=title;for(const [at,fn] of cuts)if(t>=at)f=fn;return f};

export default defineFilm({
  id:'local-weather',title:'PARTLY KYLE',tagline:'Whatever he draws, you get.',seconds:78,
  cast:{m:asset('character.matthew-detective'),k:asset('character.kyle-detective')},
  lines:[
    {from:4.3,to:7.5,who:'m',text:'Big news, Gravel Bay. We got a real map.'},
    {from:7.8,to:10.5,who:'k',text:'And a permanent marker!'},
    {from:11,to:13.6,who:'m',text:'Just a sun. Nothing fancy.'},
    {from:13.8,to:16.2,who:'k',text:'A COOL sun.'},
    {from:20.7,to:23,who:'m',text:'Kyle. Look at the window.'},
    {from:23.6,to:27.2,who:'m',text:'Why is the sun wearing your glasses?'},
    {from:27.7,to:29.9,who:'k',text:'Low pressure system.'},
    {from:31.8,to:33.9,who:'k',text:'Low pressure goose.'},
    {from:34.3,to:37.3,who:'m',text:'Conditions out here are mostly goose.'},
    {from:37.6,to:40.6,who:'m',text:'ERASE IT, KYLE!'},
    {from:43.4,to:45.3,who:'m',text:'That was the bank.'},
    {from:45.5,to:47.5,who:'k',text:'Was it a good one?'},
    {from:47.8,to:49.6,who:'k',text:'I will draw it back.'},
    {from:49.8,to:51.6,who:'m',text:'That is worse.'},
    {from:51.8,to:53.6,who:'k',text:'It opens later!'},
    {from:53.8,to:55.6,who:'k',text:'BIG FINISH!'},
    {from:56.2,to:58.6,who:'m',text:'Turning now to traffic.'},
    {from:58.9,to:61.6,who:'m',text:'Traffic is also up here.'},
    {from:62.3,to:64,who:'m',text:'Never draw again.'},
    {from:64.2,to:66.6,who:'k',text:'Just the seven day!'},
    {from:69.4,to:71.3,who:'m',text:'...Kyle.'},
    {from:71.5,to:74,who:'m',text:'Stay safe. Goodnight.'},
    {from:74.3,to:76.4,who:'k',text:'Hold still, folks.'}
  ],
  draw(k){
    k.captionStyle={y:668,size:34,bg:'#10245ee6'};
    const t=k.t;
    if(t>=19.9&&t<20.9)k.whip(20.4,shot(19),shot(21));
    else shot(t)(k);
    if(t>=53.3&&t<53.6)k.grain(.3);
    k.wipe(4,{type:'bars',colors:['#ffd23f',RED]});
    if(t>=55.45&&t<55.75)asset('shot.tape-tear').run(k,{at:55.45,dur:.3,from:shot(55),to:shot(55.7)});
    if(t>=62&&t<62.25)k.rect(0,0,1280,720,'#fff',{alpha:1-k.p(62,62.25)});
    k.grain(.05);
  },
  sound(s){
    const tune=id=>asset(id).tune,m=(id,from,to,gain=.5)=>s.music(tune(id),{from,to,gain});
    m('music.jingle-local-organ',0,20.2,.45);m('music.panic-strings',23,27.4,.45);m('music.kaiju-march',29.6,42,.5);
    m('music.jingle-local-organ',47.6,53.6,.4);m('music.action-ostinato',55.6,62,.55);m('music.jingle-local-organ',64,68.4,.4);m('music.jingle-local-organ',74,78,.45);
    const q=(r,t,gain=.4,o={})=>s.q(r,t,{gain,...o});
    q('station_news_stinger',0,.4);q('commercial_whoosh_in',3.8);
    for(const t of [11,12,13.2,14.6,27.7,28.6,47.7,48.4,53.7,54.4,64.1,65.2,66.3,72,74.6,75.4])q('paper_rustle',t,.35,{rate:1.8});
    q('commercial_sparkle',12.6,.5);q('impact_thud',20.5,.4);q('crowd_gasp',20.9,.35);q('commercial_pop',22.2,.35);q('whoosh_fast',20.2,.5);q('riser_long',23,.35);q('music_suspense_stab',23.2,.35);
    q('goose_honk',30.4,.6,{rate:.6});q('impact_boom',29.8,.45);q('goose_honk',33,.4,{rate:.7});q('goose_honk',36.5,.35);
    s.bed('wind_storm',34,40.6,.45);q('radio_squelch',34,.4);
    q('fabric_rustle',41.6,.5);q('commercial_pop',42.1,.6);q('sub_drop',42.15,.4);q('whoosh_slow',43.2,.4,{rate:1.5});q('crowd_gasp',44.4,.4);
    q('commercial_pop',50,.5);q('music_fanfare_short',51.8,.35);
    s.bed('wind_storm',54,62,.6);q('thunder_roll',55.4,.4);q('goose_honk',56.8,.4);q('reverse_swell',56.6,.4);q('impact_boom',58,.45);q('whoosh_slow',59.3,.4);q('thunder_roll',60.8,.4);
    q('impact_thud',62.1,.5);
    for(let i=0;i<7;i++)q('goose_honk',68.6+i*.16,.25,{rate:.75+i*.07});q('goose_honk',70.2,.6,{rate:.6});
    q('station_signoff',71.5,.25);q('commercial_bumper',76.5,.45);
  }
});
