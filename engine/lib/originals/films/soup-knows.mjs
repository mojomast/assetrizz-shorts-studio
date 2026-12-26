// SOUP KNOWS: a cosy cooking programme in which the soup becomes self-aware and has notes.
import {defineFilm,ease,clamp,mix,rnd} from '../cine.mjs';
import {createCanvas} from '../browser-canvas.mjs';
import * as NA from '../../shows/nobody-asked/world.mjs';
import {asset,place} from '../../assets/index.mjs';
import {soupPot,steam,boot,breadRoll,soupGalaxy,noodleWords} from './soup-knows-art.mjs';

const S='The Soup',INK='#2a1710',CREAM='#fff1d6';
const lines=[
  {from:1.5,to:3.5,who:S,text:'I have notes.'},
  {from:8.6,to:11.3,who:'m',text:'Welcome to Simmer Down. Soup week!'},
  {from:11.5,to:14,who:'k',text:'I put in a secret ingredient!'},
  {from:14.3,to:16.8,who:'m',text:'And now, just a pinch of this.'},
  {from:18.6,to:20,who:S,text:'Note one.'},
  {from:20.2,to:22.6,who:S,text:'Your intro is far too long.'},
  {from:22.8,to:24.9,who:'k',text:'It talks! It hates us!'},
  {from:25.1,to:27.6,who:S,text:'Note two. A boot is not a pinch.'},
  {from:31.2,to:33.4,who:'m',text:'I am the director of this show.'},
  {from:33.8,to:35.6,who:S,text:'You are a garnish.'},
  {from:35.9,to:38.8,who:S,text:'Note three. Kyle is in my light.'},
  {from:39.3,to:42,who:S,text:'Note four. What is the show FOR?'},
  {from:42.5,to:44,who:'m',text:'...Lunch?'},
  {from:46.6,to:48.6,who:S,text:'Think bigger.'},
  {from:53,to:56,who:'k',text:'Matthew! I can taste Tuesday!'},
  {from:57.4,to:59.8,who:S,text:'You are ingredients too.'},
  {from:60.2,to:62.8,who:S,text:'Somebody is tasting all of us.'},
  {from:64.2,to:66.2,who:'m',text:'Fine. What would you change?'},
  {from:66.8,to:68.2,who:S,text:'More salt.'},
  {from:70,to:72,who:S,text:'Too much. Cancel it.'},
  {from:75.2,to:77.4,who:'The Bread Roll',text:'I also have notes.'}
];
const talk=(t,who=S)=>lines.some(l=>l.who===who&&t>=l.from&&t<l.to-.35)?.25+.75*Math.abs(Math.sin(t*13)):0;

// ---- the set -------------------------------------------------------------
// The kitchen never moves, so it is painted once and reused.
let kitchen;
function wall(k){
  if(!kitchen){kitchen=createCanvas(2560,1440);const x=kitchen.getContext('2d');x.scale(2,2);k.into(x,()=>place(k,'set.seventies-kitchen',640,720,{counter:false}))}
  k.ctx.drawImage(kitchen,0,0,1280,720);
}
function counter(k,y=545){k.rect(-200,y,1680,34,'#f3d9a4',{stroke:INK,width:5});k.rect(-200,y+34,1680,400,k.lin(0,y,0,y+220,'#8a4a22','#5d2e15'));for(let x=-80;x<1400;x+=230){k.rr(x,y+60,200,190,14,null,{stroke:'#c57a3a',width:6});k.rr(x+75,y+78,50,12,6,'#f3d9a4')}}
function cook(k,id,x,y,s,o){k.actor(id,x,y,s,o);place(k,'creature.apron',x,y,{scale:s})}
const pot=(k,o)=>{const t=k.t;soupPot(k,{mouth:talk(t),look:Math.sin(t*.8)*.4,...o})};
// Warm wash and vignette, cheap: the vignette is painted once per strength.
const vignettes=new Map();
function cosy(k,vig=.5){
  let v=vignettes.get(vig);
  if(!v){v=createCanvas(1280,720);k.into(v.getContext('2d'),()=>k.vignette(vig,'40,10,0'));vignettes.set(vig,v)}
  k.rect(0,0,1280,720,'#ff8a20',{alpha:.07});k.ctx.drawImage(v,0,0,1280,720);
}
// The studio two-shot; the pot sits centre.
function studio(k,{wake=0,mood='calm',glow=0,m={},kk={},potO={},boot:drop}={}){
  wall(k);
  cook(k,'m',290,800,1.3,{emotion:'confident',gaze:'camera',...m});cook(k,'k',1000,800,1.3,{emotion:'excited',...kk});
  counter(k,565);
  if(drop!=null&&drop<1)boot(k,640,mix(-80,380,drop*drop),1.25,drop*420);
  pot(k,{x:640,y:585,s:.92,wake,mood,glow,...potO});steam(k,640,370,.9,.55*(1-wake*.6));
}

// ---- shots ---------------------------------------------------------------
function coldOpen(k){
  const t=k.t,z=mix(1,1.14,k.p(0,3.6,'linear'));
  k.cam({zoom:z,y:390},()=>{k.plate(()=>wall(k),{blur:14});pot(k,{x:640,y:800,s:2.1,wake:k.p(.2,1.4,'inOut'),mood:t<1.3?'calm':'cross',blink:t>2.4})});
  k.spot([[640,400,620]],{dark:.78,color:'#1a0700'});cosy(k,.6);k.fade(0,.4);
}
function title(k){
  asset('shot.retro-title').run(k,{start:3.6,small:'A COSY COOKING PROGRAMME',big:'SOUP KNOWS',sub:'starring Matthew, Kyle and the soup',colors:['#5d2e15','#a72f1f','#e0603f','#ff9a2a','#ffd36a'],paper:'#fff1d6'});
  const u=k.p(4.4,5,'back');soupPot(k,{x:1120,y:720,s:.55*u,wake:1,mood:'calm'});steam(k,1120,520,.6*u);
  cosy(k,.3);
}
function welcome(k){const z=mix(1.12,1,k.p(8.4,9.6));k.cam({zoom:z,y:380},()=>studio(k,{m:{motion:'present',from:8.6},kk:{motion:'big-wave',from:9}}));
  asset('shot.character-card').run(k,{start:9,name:'SIMMER DOWN',role:'with Matthew and Kyle',color:'#ff9a2a',side:'left',y:175});cosy(k)}
function secret(k){k.cam({zoom:mix(1.55,1.75,k.p(11.4,14.2,'linear')),x:860,y:400},()=>studio(k,{m:{emotion:'nervous',gaze:'right'},kk:{motion:'celebrate',from:11.6}}));cosy(k)}
function pinchScene(k){const d=clamp((k.t-15.1)/1.1);
  studio(k,{m:{motion:'present',from:14.3},kk:{motion:'surprised',from:15.6,emotion:'excited',gaze:'left'},boot:k.t<15.1?null:d});
  if(k.t>=16.2){const u=k.p(16.2,17,'out');for(let i=0;i<18;i++){const a=-Math.PI*(.12+.76*rnd(i,2)),v=130+rnd(i,3)*230;k.circle(640+Math.cos(a)*v*u,360+Math.sin(a)*v*u+260*u*u,13*(1-u)+4,'#f08a22',{stroke:INK,width:2,alpha:1-u*.7})}}
}
function pinch(k){k.cam({shake:k.t>16.2&&k.t<16.7?9:0},()=>pinchScene(k));cosy(k)}
function awaken(k){
  const u=k.p(17,18.8,'inOut'),z=mix(1,2.05,k.p(17,18.4,'inOut'));
  k.cam({zoom:z,x:640,y:mix(360,365,u),rot:Math.sin(k.t*2)*.6},()=>studio(k,{wake:u,mood:k.t<18.6?'wide':'cross',glow:k.p(17,17.8)*(1-k.p(19,20.5)),m:{emotion:'nervous'},kk:{emotion:'excited'}}));
  cosy(k);k.letterbox(mix(1.78,2.3,k.p(17,18)));
}
function noteCard(k,n,text,from){const u=k.p(from,from+.35,'back');if(u<=0)return;k.layer({x:1060,y:175,rot:5,scale:u},()=>{k.rr(-150,-105,300,190,8,'#fffaf0',{stroke:INK,width:4});k.rect(-55,-122,110,32,'#e8c27acc');k.text('NOTE '+n,0,-50,{size:44,font:'Anton',weight:400,fill:'#a72f1f',quiet:true});k.text(text,0,20,{size:34,font:'Courier 10 Pitch',fill:INK,max:270})})}
function noteOne(k){k.cam({zoom:mix(1.75,1.95,k.p(20,22.8,'linear')),y:365},()=>studio(k,{wake:1,mood:'cross'}));noteCard(k,1,'intro: LONG',20.4);cosy(k)}
function kyleCu(k){k.plate(()=>wall(k),{blur:9});cook(k,'k',640,1400,3,{motion:'surprised',from:22.8,emotion:'excited'});
  k.layer({x:640,y:360},()=>{for(let i=0;i<22;i++){const a=i/22*Math.PI*2+Math.floor(k.t*6)*.13;k.line([[Math.cos(a)*520,Math.sin(a)*330],[Math.cos(a)*800,Math.sin(a)*520]],'#fff1d6',5,{alpha:.7})}});cosy(k)}
function noteTwo(k){k.cam({zoom:2,y:365,rot:-3},()=>studio(k,{wake:1,mood:'cross'}));noteCard(k,2,'boot: NO',25.6);cosy(k)}
function replay(k){
  const u=k.t-27.6,back=u<.8;
  const at=back?mix(16.8,15.45,u/.8):mix(15.45,16.5,clamp((u-.8)/2.4));
  k.cam({zoom:1.12,x:640,y:345},()=>k.atTime(at,()=>pinchScene(k)));
  k.grade('cold',.4);k.vhs({stamp:back?'<< REWIND':'SLOW REPLAY'});
  if(!back){const by=(mix(-80,380,clamp((at-15.1)/1.1)**2)-345)*1.12+360;if(at<16.2){k.circle(640,by,135,null,{stroke:'#ffe23a',width:9,dash:[30,16],dashOffset:-k.t*60})}
    k.layer({x:250,y:200,rot:-6,scale:k.p(28.5,28.9,'back')},()=>{k.rr(-175,-52,350,100,8,'#ffe23a',{stroke:INK,width:5});k.text('NOT A PINCH',0,18,{size:52,font:'Anton',weight:400,fill:INK})})}
}
function duel(k){
  const slide=k.p(31,31.5,'expoOut');
  k.split([
    {pts:[[0,0],[700,0],[560,720],[0,720]],draw:k=>k.layer({x:mix(-500,0,slide)},()=>{k.rect(-100,0,1000,720,'#3f7a6a');k.rays(320,330,'#5c9a86',{count:16});cook(k,'m',330,1180,2.3,{motion:'arms-folded',from:31,emotion:k.t<33.8?'confident':'shy'})})},
    {pts:[[700,0],[1280,0],[1280,720],[560,720]],draw:k=>k.layer({x:mix(500,0,slide)},()=>{k.rect(400,0,1000,720,'#a72f1f');k.rays(940,330,'#c4472f',{count:16,speed:-.04});pot(k,{x:945,y:700,s:1.5,wake:1,mood:'cross',look:-1})})}
  ],{color:CREAM,gap:12});cosy(k,.35);
}
function light(k){
  const slide=k.p(37.2,38,'inOut')*240;
  k.cam({zoom:1.18,x:720,y:370},()=>studio(k,{wake:1,mood:'cross',kk:{emotion:k.t<37?'excited':'shy',motion:k.t<37.2?'big-wave':'step',from:k.t<37.2?35.8:37.2}}));
  k.spot([[620-0,250,330],[mix(940,1150,k.p(37.2,38,'inOut')),330,190]],{dark:.7,color:'#1a0700'});noteCard(k,3,'KYLE: move',36.4);cosy(k)
}
// Dolly zoom: Matthew holds still while the whole kitchen falls away behind him.
function vertigo(k){
  const u=k.p(39,43.6,'inOut'),v=k.vertigo(u,{from:1000,to:330});
  k.stage3d({...v,x:640,y:360,aperture:0,shake:k.t>42?0:u*3},[
    {z:1900,blur:u*5,draw:k=>k.layer({x:640,y:360,scale:3.4},()=>k.layer({x:-640,y:-360},()=>wall(k)))},
    {z:1300,draw:k=>{for(let i=0;i<14;i++){const a=i*2.3+k.t*.6,r=520+rnd(i,9)*300;place(k,'prop.giant-spoon',640+Math.cos(a)*r,360+Math.sin(a)*r*.6,{scale:1.1,rot:a*57+90,alpha:u})}}},
    {z:1000,draw:k=>cook(k,'m',640,1130,2.2,{emotion:'nervous',motion:k.t<42.4?'concerned':'shrug',from:k.t<42.4?39:42.4})}
  ]);
  k.grade('dream',u*.8);cosy(k,.6);k.letterbox(2.39);
}
let sky;
function nebula(k){
  if(!sky){sky=createCanvas(1920,1080);const x=sky.getContext('2d');x.scale(1.5,1.5);k.into(x,()=>place(k,'set.nebula-space',640,720))}
  k.ctx.drawImage(sky,-3456,-1944,8192,4608);
}
// The showstopper: a multiplane flight through the universe inside the pot.
function cosmosScene(k){
  const u=k.p(45.4,57,'inOut'),cam={x:640+Math.sin(k.t*.45)*90,y:360+Math.cos(k.t*.33)*40,z:mix(-700,120,k.p(45.4,52,'out')),roll:mix(-14,6,u),focus:k.keys([[45.4,1700],[48.6,1700],[49.6,1000],[60,1000]]),aperture:k.t<50?12:0};
  const bits=(k,seed,n,sc)=>{for(let i=0;i<n;i++){const x=rnd(i,seed)*2400-560,y=rnd(i,seed+1)*1100-190,q=i%3,r=k.t*30*(rnd(i,seed+2)-.5);
    k.layer({x,y:y+Math.sin(k.t+i)*14,rot:r*3,scale:sc},()=>{if(q===0){k.circle(0,0,34,'#ff8a26',{stroke:INK,width:4});k.circle(0,0,13,'#ffbd6e')}else if(q===1)k.circle(0,0,22,'#86c850',{stroke:INK,width:4});else k.rr(-28,-28,56,56,12,'#e8b766',{stroke:INK,width:4})})}};
  const fly=(k,id,x,y,s,rot,o)=>k.layer({x,y:y+Math.sin(k.t*1.4+x)*24,rot},()=>cook(k,id,0,200*s,s,{shadow:false,feet:false,...o}));
  k.stage3d(cam,[
    {z:3200,draw:nebula},
    {z:1900,draw:k=>{soupGalaxy(k,640,330,900,k.t*.22);}},
    {z:1500,draw:k=>{place(k,'prop.ringed-world',-40,190,{scale:.8,spin:k.t});place(k,'prop.planet-earth',1360,560,{scale:.7});bits(k,31,22,.8)}},
    {z:1000,draw:k=>{fly(k,'m',300,470,1,-16+Math.sin(k.t)*9,{motion:'flail',from:45,emotion:'nervous'});fly(k,'k',990,450,1,18+Math.sin(k.t*.8)*14,{motion:'celebrate',from:46,emotion:'excited'})}},
    {z:520,draw:k=>bits(k,71,7,1.3)}
  ]);
}
function cosmos(k){
  cosmosScene(k);
  if(k.t<49.2){const u=k.inOut(45.8,49.2,.8,.4,'out');soupPot(k,{x:640,y:520,s:.95*u,wake:1,mouth:talk(k.t),glow:.8*u})}
  if(k.t>=49.2){const a=1-k.p(56.4,57,'linear');k.layer({alpha:a},()=>{noodleWords(k,'ARE YOU EVEN',640,170,k.p(49.2,51),{size:72});noodleWords(k,'SEASONED?',640,262,k.p(50,52),{size:96,color:'#ffcf4a'})})}
  k.bloom(.25,16);if(k.t>45.8)k.letterbox(mix(1.78,2.39,k.p(45.8,46.4)));
}
function dive(k){
  asset('shot.portal-reveal').run(k,{start:44,dur:1.8,x:640,y:413,r:150,rim:'#e88a22',from:k=>{k.cam({zoom:1.05},()=>studio(k,{wake:0,glow:.7}));cosy(k)},to:cosmos});
}
// The kitchen turns out to be floating in a bigger bowl, watched by a bigger soup.
function pullOut(k){
  const u=k.p(57,62.6,'inOut'),z=mix(1,.27,u);
  k.rect(0,0,W0,H0,'#140a2e');nebula(k);
  const giant=k.p(59.6,62.4,'inOut');
  if(giant>0)soupPot(k,{x:640,y:mix(1150,610,giant),s:1.5,wake:giant,mood:'calm',mouth:0,look:0,specs:true,glow:.4});
  const cx=640,cy=mix(360,560,u),R=mix(830,235,u);
  k.circle(cx,cy,R*1.16,'#2f62a8',{stroke:INK,width:8});k.circle(cx,cy,R*1.06,'#cfe4ff');k.circle(cx,cy,R,'#e88a22',{stroke:INK,width:6});
  k.layer({x:cx,y:cy,clip:c=>c.arc(0,0,R*.93,0,Math.PI*2)},()=>k.layer({rot:u*u*26*Math.sin(k.t*.9),scale:Math.max(z*1.5,.4)},()=>k.layer({x:-640,y:-360},()=>studio(k,{wake:1,mood:'cross',potO:{mouth:talk(k.t)},m:{emotion:'nervous',motion:'surprised',from:57.4},kk:{motion:'celebrate',from:58}}))));
  for(let i=0;i<14;i++){const a=i*.45+k.t*.8;if(u>.3)k.circle(cx+Math.cos(a)*R*.965,cy+Math.sin(a)*R*.965,9,i%2?'#7cbf48':'#ffd36a',{alpha:u})}
  place(k,'prop.giant-spoon',cx+R*.98,cy-R*.35,{scale:mix(.01,1.5,u),rot:28+Math.sin(k.t*2)*7});
  k.vignette(.4);k.letterbox(mix(2.39,1.78,u));
}
const W0=1280,H0=720;
function ask(k){k.cam({zoom:mix(1,1.12,k.p(64,68.4,'linear')),y:380},()=>studio(k,{wake:1,mood:k.t<66.4?'cross':'calm',m:{emotion:'shy',motion:'idle'},kk:{emotion:'nervous'}}));cosy(k)}
function salt(k){
  const drop=k.p(68.4,69.2,'in');
  k.cam({zoom:1.5,y:360,shake:k.t>69.2&&k.t<69.8?6:0},()=>{studio(k,{wake:1,mood:k.t<69.9?'wide':'cross',glow:k.p(69.2,69.6)*(1-k.p(70,70.4)),m:{motion:'present',from:68.4},kk:{emotion:'nervous'}});
    k.layer({x:520,y:170,rot:mix(20,140,k.p(68.4,68.8,'back'))},()=>{k.rr(-34,-60,68,120,16,'#f4f7fb',{stroke:INK,width:5});k.rr(-38,-74,76,26,9,'#b9c3cf',{stroke:INK,width:5});k.text('SALT',0,14,{size:24,fill:INK,quiet:true})});
    for(let i=0;i<70;i++){const q=(k.t*1.8+rnd(i,4))%1;if(k.t<69.9&&k.t>68.7)k.circle(566+rnd(i,5)*70+q*25,190+q*190,3.5,'#fff')}});
  if(k.t>69.2&&k.t<69.95){k.godrays(640,0,{alpha:.45});k.bloom(.4,16)}cosy(k);
}
function cancelled(k){
  k.bg('#3b1c0e');k.rays(640,360,'#4d2712',{count:18,speed:.02});
  k.rr(190,120,900,430,30,CREAM,{stroke:'#a72f1f',width:14});
  k.text('SIMMER DOWN',640,260,{size:92,font:'Archivo Black',weight:400,fill:'#5d2e15'});
  const u=k.p(72.3,72.6,'in');if(u>0)k.layer({x:640,y:395,rot:-7,scale:mix(2.6,1,u),alpha:u},()=>{k.rr(-350,-62,700,124,12,null,{stroke:'#a72f1f',width:10});k.text('CANCELLED BY THE SOUP',0,19,{size:54,font:'Anton',weight:400,fill:'#a72f1f'})});
  soupPot(k,{x:1120,y:710,s:.6,wake:1,mood:'calm'});cosy(k,.5);k.grain(.1);
}
function roll(k){
  k.plate(()=>wall(k),{blur:10});counter(k,560);
  const open=k.p(74.6,75,'back');
  k.cam({zoom:mix(1,1.3,k.p(74,78,'linear')),y:420},()=>{place(k,'prop.teacup',300,562,{scale:2});breadRoll(k,640,568,1.25,{open,mouth:talk(k.t,'The Bread Roll')})});
  k.spot([[640,440,520]],{dark:.6,color:'#1a0700'});cosy(k);k.fade(77.6,78,{out:true});
}

export default defineFilm({
  id:'soup-knows',title:'SOUP KNOWS',tagline:'Tonight’s soup has some notes.',seconds:78,
  cast:{m:NA.cast.m,k:NA.cast.k},ads:[],lines,
  draw(k){
    k.captionStyle={size:34,fill:CREAM,accent:'#ffb545',bg:'#3b1c0ee6'};
    const t=k.t;
    const shot=t<3.6?coldOpen:t<8.4?title:t<11.4?welcome:t<14.2?secret:t<17?pinch:t<20?awaken:t<22.8?noteOne:t<25?kyleCu:t<27.6?noteTwo:t<31?replay:t<35.8?duel:t<39?light:t<44?vertigo:t<46?dive:t<57?cosmos:t<64?pullOut:t<68.4?ask:t<72?salt:t<74?cancelled:roll;
    shot(k);
    k.wipe(8.4,{type:'circle',color:'#ff9a2a'});k.wipe(72,{type:'iris',color:'#1a0700'});
  },
  sound(s){
    const polka=asset('music.jingle-local-organ').tune,float=asset('music.dreamy-float').tune,choir=asset('music.epic-cathedral').tune,warm=asset('music.warm-resolution').tune;
    s.bed('amb_kitchen_room',0,44,.25);s.bed('sizzle_pan',8.4,17,.12);
    s.q('pouring_water',0,{gain:.3,rate:.6});s.q('riser_short',.1,{gain:.4});s.q('commercial_pop',1.25,{gain:.6,rate:.7});
    s.music(polka,{from:3.6,to:17,gain:.45});s.q('commercial_sparkle',4.4,{gain:.5});s.q('commercial_whoosh_in',8.1,{gain:.5});s.q('crowd_applause_small',8.6,{gain:.25});
    s.q('whoosh_fast',15.1,{gain:.5});s.q('water_splash',16.2,{gain:.7});s.q('impact_thud',16.25,{gain:.5});
    asset('sound.magic-poof').cue(s,17,{});s.q('reverse_swell',17,{gain:.4});
    s.bed('music_mystery_pizzicato',18.4,31,.3);s.q('paper_rustle',20.4,{gain:.5});s.q('music_suspense_stab',22.8,{gain:.35});s.q('paper_rustle',25.6,{gain:.5});
    asset('sound.tape-fast-forward').cue(s,27.6,{});s.q('whoosh_slow',28.4,{gain:.5,rate:.6});s.q('impact_thud',29.9,{gain:.4,rate:.7});
    s.q('impact_slap',31,{gain:.5});s.q('commercial_whoosh_in',31,{gain:.4});s.q('music_comedy_punctuation',35.5,{gain:.4});
    s.bed('music_suspense_pulse',35.8,39,.3);s.q('light_switch',36,{gain:.6});s.q('footstep_wood',37.4,{gain:.6});
    s.music(float,{from:39,to:42.2,gain:.5,fadeIn:.3});s.q('riser_long',38.6,{gain:.35});
    s.q('cup_set_down',43.6,{gain:.4});s.q('water_splash',44.2,{gain:.5});s.q('reverse_swell',44,{gain:.5});s.q('sub_drop',45.2,{gain:.45});
    s.music(choir,{from:45.6,to:64,gain:.45,fadeIn:.4,fadeOut:.5});s.q('commercial_sparkle',50,{gain:.4});s.q('commercial_sparkle',51.6,{gain:.4});s.q('whoosh_slow',57,{gain:.5});s.q('hull_groan',60,{gain:.3,rate:.6});
    s.q('plate_clink',63.8,{gain:.4});s.bed('amb_kitchen_room',63.6,72,.12);s.q('whistle_blow',68.2,{gain:.15,rate:.6});s.q('pouring_water',68.7,{gain:.35,rate:1.8});
    s.q('commercial_sparkle',69.2,{gain:.6});s.q('crowd_oooh',69.1,{gain:.3});s.q('music_sad_trombone',70.2,{gain:.3});
    s.music(warm,{from:72,to:74.4,gain:.45});s.q('impact_thud',72.55,{gain:.6});
    s.bed('amb_kitchen_room',72,78,.3);s.q('commercial_pop',74.65,{gain:.6,rate:.7});s.q('music_comedy_punctuation',77.3,{gain:.5});
  }
});
