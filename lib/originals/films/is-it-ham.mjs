// IS IT HAM?: a glittering prime-time game show with one question for everything Matthew owns.
import {defineFilm,W,H,clamp,mix,ease} from '../cine.mjs';
import * as HL from '../../shows/human-in-the-loop/world.mjs';
import {asset,place} from '../../assets/index.mjs';
import {items,sliced,knife,podium,glitter,marqueeTitle,stamp,hamFace} from './is-it-ham-art.mjs';

const L=(from,to,who,text)=>({from,to,who,text});
const lines=[
  L(.1,1.7,'h','For your toaster...'),
  L(9.1,11.9,'h','Everything Matthew owns is here tonight.'),
  L(12,14.7,'h','One question each. Get it wrong, it goes.'),
  L(14.8,16.8,'m','I know what I own. Easy.'),
  L(17,18.9,'k','I helped him pack!'),
  L(19.2,20.9,'h','Item one. Is it ham?'),
  L(21.2,22.8,'m',"It's a toaster."),
  L(25.6,26.8,'h','Ham.'),
  L(26.9,29,'m','I had breakfast out of that.'),
  L(29.1,30.5,'h','Lightning round!'),
  L(30.5,31.7,'m','Ham.'),
  L(33.2,34.4,'m','NOT ham.'),
  L(35.9,37.2,'m','Half ham?'),
  L(37.75,39.2,'h','There is no half.'),
  L(39.7,41.45,'m','Kyle. What did you do?'),
  L(41.5,44,'k',"I've been swapping your stuff for ham."),
  L(44.1,45.7,'k','Since March.'),
  L(45.9,47.8,'k','I forget which ones.'),
  L(48.2,50.4,'h','Final question. For your house.'),
  L(52,53.7,'k','(Say ham.)'),
  L(54.1,55.4,'m','...Ham.'),
  L(57,58.9,'m','I WIN! I keep my house!'),
  L(59,60.7,'k','You live in a ham.'),
  L(61,63,'h','Bonus question. Is it ham?'),
  L(63.2,65.5,'m','Finally. Yes. THAT is a ham.'),
  L(67,68,'h','No.'),
  L(68.2,70,'m',"THAT'S the toaster."),
  L(70.1,72,'k','Had to put it somewhere.'),
  L(75.2,77.6,'k','Oh. Also the telly.')
];

const bust=(k,id,x,scale,o={},face=300)=>k.actor(id,x,face+345*scale,scale,o);
const stage=(k,o={})=>place(k,'set.technicolor-soundstage',640,720,o);
const tint=(k,c,a)=>k.rect(-80,-80,1440,880,c,{alpha:a});
const beams=(k,a=.2)=>{k.godrays(180,-60,{color:'#ff8fd0',alpha:a,dir:1.15,count:5,spread:.7});k.godrays(1100,-60,{color:'#8fd8ff',alpha:a,dir:2,count:5,spread:.7})};
function backdrop(k,o){stage(k,o);tint(k,'#2a0648',.28);beams(k);glitter(k,{h:380})}
// A plinth with one of Matthew's things on it.
function onPlinth(k,item,u,{x=640,inside='ham',knifeOn=true}={}){
  place(k,'prop.museum-plinth',x,650,{scale:1.05});
  sliced(k,item,x,440,u,{inside,scale:.92,showKnife:knifeOn});
}

// 0-3 cold open: sweat, heartbeat, the question.
function coldOpen(k){
  if(k.t<1.75){
    k.bg('#12021c');
    k.cam({zoom:1+k.t*.06},()=>{backdrop(k);tint(k,'#08000f',.55);bust(k,'m',640,3.6,{motion:'nervous',emotion:'nervous'},300)});
    for(let i=0;i<3;i++){const u=(k.t*.7+i*.33)%1;k.ellipse(520+i*125,180+u*140,7,12,'#bfe8ff',{stroke:'#4a86b0',width:3,alpha:1-u})}
    k.spot([[640,310,520]],{dark:.8});
  }else{
    k.bg('#2a0432');k.rays(640,340,'#5c0d5e',{count:18,speed:.05});
    marqueeTitle(k,640,330,{size:220,scale:mix(2.4,1,ease.expoOut(clamp((k.t-1.75)/.35)))});
    glitter(k,{n:40,h:720,size:30});
  }
}
// 3-9 title sequence: the ham rises on its plinth, the logo lands, curtain parts.
function titles(k){
  const scene=()=>{
    place(k,'set.infomercial-sunburst',640,720);
    const u=ease.back(clamp((k.t-4)/1));
    k.layer({x:640,y:mix(900,600,u)},()=>{place(k,'prop.museum-plinth',0,120,{scale:1.1});k.layer({y:-95,sx:Math.cos((k.t-4)*1.7)*.25+1},()=>items.ham.draw(k))});
    marqueeTitle(k,640,220,{size:160,scale:ease.elastic(clamp((k.t-5)/1.1))});
    k.text("TONIGHT'S CONTESTANT: MATTHEW",640,676,{size:38,font:'Anton',weight:400,fill:'#fff3c0',stroke:'#4b0d3d',width:8,alpha:k.p(6.2,6.6)});
    glitter(k,{n:36,h:600,size:26});
  };
  asset('shot.velvet-curtain').run(k,{start:3.1,dur:1.4,scene});
  k.bloom(.25);
}
// 9-19 rules: wide studio, host presenting, podiums, then close on each star.
function wide(k){
  backdrop(k);
  k.layer({x:640,y:0},()=>{for(const [i,n] of [[0,'toaster'],[1,'chair'],[2,'gnome'],[3,'mug']]){const x=[-520,-330,330,520][i];place(k,'prop.museum-plinth',x,590,{scale:.6});k.layer({x,y:470,scale:.45},()=>items[n].draw(k))}});
  k.actor('h',640,590,1,{motion:'present',from:9});
  k.actor('m',370,640,.95,{motion:'arms-folded'});podium(k,370,500,'MATTHEW',0,'#1f8a9a');
  k.actor('k',910,640,.95,{motion:'celebrate',from:17});podium(k,910,500,'KYLE',99,'#e0338a');
}
function rules(k){
  if(k.t<12){k.cam({y:mix(250,360,k.p(9,11,'inOut')),zoom:mix(1.35,1,k.p(9,11.5,'inOut'))},()=>wide(k))}
  else if(k.t<14.7){backdrop(k);bust(k,'h',640,2.3,{motion:'point',from:12},270)}
  else if(k.t<16.9){backdrop(k,{sx:1.1});bust(k,'m',640,2.5,{motion:'shrug',from:14.8,emotion:'confident'},270)}
  else{backdrop(k);k.cam({rot:-7,zoom:1.12},()=>{bust(k,'k',540,2.2,{motion:'celebrate',from:17},300);k.layer({x:960,y:560,rot:8*k.wave(1.5)},()=>items.ham.draw(k))})}
}
// 19-29 the toaster.
const cutU=(k,at)=>clamp((k.t-at)/1.5);
function roundOne(k){
  if(k.t<21.1){k.cam({y:mix(400,350,k.p(19,21)),zoom:mix(1,1.18,k.p(19,21.1,'linear'))},()=>{backdrop(k);onPlinth(k,items.toaster,0,{knifeOn:false})});}
  else if(k.t<22.9){backdrop(k);bust(k,'m',640,2.6,{motion:'point-left',from:21.2,emotion:'confident'},280)}
  else if(k.t<25.5){
    // drum roll: bars close in, the lights go out, the knife comes down
    k.cam({zoom:mix(1.05,1.35,k.p(22.9,24.1,'in'))-.3*k.p(24.1,24.6),y:350},()=>{backdrop(k);tint(k,'#05000c',.45);onPlinth(k,items.toaster,cutU(k,23.9))});
    k.spot([[640,340,480]],{dark:.6*(1-k.p(24.4,24.8))});
    k.letterbox(mix(1.78,2.6,k.p(22.9,23.6)));
    stamp(k,'HAM!',1010,200,24.8,{size:120});
  }else{
    const u=k.p(25.5,25.9,'expoOut'),panel=(x,col,fn)=>()=>{k.bg(col);k.rays(x,300,'#ffffff18',{count:16});fn()};
    k.bg('#ffd86a');
    k.split([
      {pts:[[0,0],[470,0],[390,720],[0,720]],draw:()=>k.layer({y:(1-u)*-720},panel(220,'#1f6f86',()=>bust(k,'m',215,2,{motion:'flail',emotion:'nervous'},290)))},
      {pts:[[470,0],[890,0],[810,720],[390,720]],draw:()=>k.layer({y:(1-u)*720},panel(640,'#5c1a78',()=>bust(k,'h',640,2,{motion:'deadpan'},290)))},
      {pts:[[890,0],[1280,0],[1280,720],[810,720]],draw:()=>k.layer({y:(1-u)*-720},panel(1060,'#b0246a',()=>bust(k,'k',1060,2,{motion:'celebrate',from:25.5},290)))}
    ],{gap:14,color:'#ffd86a'});
  }
}
// 29-39 lightning round: three cuts, three wrong answers.
const quick=[{at:29,item:'chair',inside:'plain',verdict:'NOT HAM',col:'#0d5a6e'},{at:32,item:'mug',inside:'ham',verdict:'HAM',col:'#6e1650'},{at:34.7,item:'gnome',inside:'plain',verdict:'NOT HAM',col:'#3b2a86'}];
function lightning(k){
  if(k.t>=37.8){backdrop(k);bust(k,'h',640,3,{motion:'deadpan'},300);return}
  const i=k.t<32?0:k.t<34.7?1:2,q=quick[i],end=[32,34.7,37.8][i];
  const shot=()=>{
    k.bg(q.col);k.rays(800,330,'#ffffff14',{count:20,speed:.06});glitter(k,{h:600});
    onPlinth(k,items[q.item],clamp((k.t-q.at-1.6)/.9),{x:850,inside:q.inside});
    k.actor('m',290,830,1.6,{motion:k.t<q.at+2.1?'think':'concerned',emotion:k.t<q.at+2.1?'suspicious':'nervous'});
    k.text(`ITEM ${i+2}`,90,90,{size:54,font:'Anton',weight:400,fill:'#ffd86a',align:'left'});
    stamp(k,q.verdict,850,170,q.at+1.95,{color:'#2a0a5a',size:70,rot:-6});
    stamp(k,'WRONG',330,170,q.at+2.3,{size:80,rot:9});
  };
  if(i===0)shot();else k.whip(q.at,()=>k.atTime(q.at-.02,()=>{const p=quick[i-1];k.bg(p.col);onPlinth(k,items[p.item],1,{x:850,inside:p.inside})}),shot,{dur:.3});
}
// 39-48 sepia flashback: Kyle, in the night, swapping.
function flashback(k){
  if(k.t<41.45){backdrop(k);tint(k,'#05000c',.3);k.cam({zoom:mix(1,1.25,k.p(39.2,41.4,'linear')),rot:4,y:340},()=>bust(k,'m',640,2.8,{motion:'suspicious',emotion:'angry'},300));return}
  place(k,'set.home-kitchen',640,720);tint(k,'#0a1238',.5);
  const walk=k.p(41.5,43.6,'inOut'),swap=clamp((k.t-44)/.4);
  if(k.t<45.8){
    k.rect(640,520,420,30,'#8a5a3a');k.rect(660,550,380,170,'#6b4426');
    if(swap<1)k.layer({x:850,y:522,scale:.8,alpha:1-swap},()=>items.toaster.draw(k));
    if(k.t>=44)k.layer({x:850,y:522,scale:.72,alpha:swap},()=>items.ham.draw(k));
    const x=mix(-100,520,walk),hop=Math.abs(Math.sin(k.t*7))*14*(walk<1?1:0);
    k.actor('k',x,760-hop,1.5,{motion:'hold-low',emotion:'excited'});
    k.layer({x:x+(k.t<44?0:-20),y:500-hop,scale:.62},()=>(k.t<44?items.ham:items.toaster).draw(k));
    k.spot([[x,420,330],[850,450,280]],{dark:.55});
  }else{
    // a whole kitchen, every item under suspicion
    for(const [j,x,y,n,s] of [[0,200,650,'chair',.9],[1,470,640,'mug',.6],[2,720,660,'gnome',.9],[3,1010,640,'toaster',.8]]){
      const on=k.t>46+j*.4;k.layer({x,y,scale:s},()=>items[n].draw(k));k.text(on?'HAM?':'',x,300,{size:64,font:'Anton',weight:400,fill:'#ffd86a',stroke:'#2a0522',width:10,rot:(j%2?8:-8)})}
    k.actor('k',1180,900,1.7,{motion:'shrug',from:45.8});
  }
  k.grade('sepia',.75);k.grain(.14);k.vignette(.6);
}
// 48-60.9 the house.
function finalPlanes(k,u,focus,aperture){
  const v=k.vertigo(u,{from:1100,to:430});
  k.stage3d({...v,focus:focus??v.focus,aperture},[
    {z:2000,draw:()=>k.layer({x:640,y:360,scale:3.6},()=>{k.layer({x:-640,y:-360},()=>{stage(k);tint(k,'#3a0030',.4);glitter(k,{h:380})})})},
    {z:1550,draw:()=>{place(k,'prop.museum-plinth',-70,720,{scale:1.2});k.layer({x:-70,y:480,scale:.9},()=>items.house.draw(k))}},
    {z:1220,draw:()=>k.actor('k',990,900,1.7,{motion:'lean-mic',from:51.5,emotion:'excited'})},
    {z:1000,draw:()=>bust(k,'m',520,2.5,{motion:'nervous',emotion:'nervous'},310)}
  ]);
}
function theHouse(k){
  if(k.t<50.4){backdrop(k);k.cam({y:mix(250,360,k.p(48,50.4,'inOut')),zoom:mix(1.3,1.05,k.p(48,50.4,'inOut'))},()=>onPlinth(k,items.house,0,{knifeOn:false}));}
  else if(k.t<54){
    finalPlanes(k,k.p(50.4,54,'inOut'),k.t<51.9?1000:mix(1000,1220,k.p(51.9,52.5,'inOut')),38);
    k.letterbox(mix(1.78,2.5,k.p(50.4,52)));
    k.text(String(Math.max(1,Math.ceil(54-k.t))),110,200,{size:120,font:'Anton',weight:400,fill:'#ffd86a',stroke:'#2a0522',width:12,scale:1+.2*((54-k.t)%1)});
  }else if(k.t<55.5){k.bg('#0a0012');k.cam({zoom:mix(1,1.15,k.p(54,55.5,'linear'))},()=>bust(k,'m',640,4.6,{emotion:'nervous'},300));k.spot([[640,300,500]],{dark:.75});k.letterbox(2.5)}
  else if(k.t<57){
    k.cam({shake:k.t>56.1&&k.t<56.5?9:0},()=>{backdrop(k);tint(k,'#05000c',.3);onPlinth(k,items.house,cutU(k,55.7))});
    stamp(k,'HAM!',1040,210,56.6,{size:130,color:'#0f8a4a'});
  }else if(k.t<59){
    backdrop(k);k.actor('k',1050,660,1.1,{motion:'celebrate',from:57});
    k.actor('m',290,660,1.15,{motion:'celebrate',from:57,emotion:'triumphant'});onPlinth(k,items.house,1,{knifeOn:false});
    asset('shot.confetti-rain').run(k,{start:57});
  }else{
    // instant replay, very slow, very close
    const rt=56.1+(k.t-59)*.3;
    k.cam({x:640,y:330,zoom:1.7,rot:-5},()=>k.atTime(rt,()=>{backdrop(k);onPlinth(k,items.house,cutU(k,55.7))}));
    k.scanlines(.14);k.rr(930,40,310,62,12,'#e0243f');k.text('INSTANT REPLAY',1085,84,{size:36,font:'Anton',weight:400});
  }
}
// 60.9-72.2 the bonus ham, which is not a ham.
const toasterInside=k=>k.layer({y:-30,scale:.82},()=>{items.toaster.draw(k)});
function bonus(k){
  if(k.t<63.1){const u=k.p(60.9,62.4,'out');backdrop(k);k.actor('h',mix(1500,1040,u),660,1.15,{motion:'present',from:62});onPlinth(k,items.ham,0,{x:mix(-300,560,u),knifeOn:false});glitter(k,{x:380,y:160,w:380,h:280,n:16,size:26});}
  else if(k.t<65.6){
    k.split([
      {pts:[[0,0],[700,0],[560,720],[0,720]],draw:()=>{backdrop(k);bust(k,'m',320,2.5,{motion:'triumphant',emotion:'confident',from:63.2},290)}},
      {pts:[[700,0],[1280,0],[1280,720],[560,720]],draw:()=>{k.bg('#4b0d3d');k.rays(930,360,'#7a1a62',{count:20,speed:.05});k.layer({x:930,y:560,scale:1.35+.05*k.wave(1.6)},()=>items.ham.draw(k));glitter(k,{x:720,y:100,w:500,h:420,n:14,size:28})}}
    ],{gap:12,color:'#ffd86a'});
  }else{
    k.cam({zoom:k.t<66.9?mix(1.15,1.3,k.p(65.6,66.2)):1.12,y:350,shake:k.t>66.1&&k.t<66.4?8:0},()=>{if(k.t>=68.2&&k.t<70){backdrop(k);bust(k,'m',640,2.6,{motion:'point',from:68.2,emotion:'angry'},290)}else if(k.t>=70){backdrop(k);k.actor('k',900,860,1.8,{motion:'shrug',from:70.1,emotion:'excited'});k.layer({x:380,y:560},()=>items.toaster.draw(k))}else{backdrop(k);onPlinth(k,items.ham,cutU(k,65.6),{inside:toasterInside});}});
    if(k.t<68.2)stamp(k,'NOT HAM',1050,190,67.1,{size:80});
  }
}
// 72.2-78 end card, then the knife takes the whole picture.
function card(k){
  k.bg('#2a0432');k.rays(640,330,'#4a0b4e',{count:22,speed:.03});
  marqueeTitle(k,640,240,{size:180});
  k.text('All of Matthew’s belongings were harmed.',640,450,{size:34,font:'Lora',italic:true,weight:400,fill:'#fff3c0'});
  k.text('Most were already lunch.',640,498,{size:34,font:'Lora',italic:true,weight:400,fill:'#fff3c0'});
  glitter(k,{n:30,h:700,size:24});
}
function finale(k){
  const cut=74.4;
  if(k.t<cut){card(k);if(k.t>73.7)knife(k,640,mix(-20,740,k.p(73.9,cut,'in')),{scale:1.5});return}
  const u=ease.back(clamp((k.t-cut)/.8)),gap=330*u;
  // the inside of the television
  k.bg('#f3d9c4');hamFace(k,640,300,430,370);
  for(const d of [-1,1]){const c=k.ctx;c.save();c.beginPath();c.rect(d<0?-10:640+gap,-10,650-gap,740);c.clip();k.plate(()=>card(k),{dx:d*gap});c.restore();k.rect(640+d*gap-9,0,18,720,'#f3d9c4',{stroke:'#7a2a30',width:4})}
  if(k.t<75)knife(k,640,mix(740,1300,k.p(cut,75,'in')),{scale:1.5});
  if(k.t>=75.2)k.actor('k',450,930,1.25,{motion:'big-wave',from:75.2,emotion:'excited',shadow:false});
}

export default defineFilm({
  id:'is-it-ham',title:'IS IT HAM?',tagline:'One question for everything Matthew owns.',seconds:78,
  cast:{m:HL.cast.m,k:HL.cast.k,h:{...asset('character.tv-host'),name:'Host',emotion:'confident'}},
  lines,
  draw(k){
    k.captionStyle={size:34,fill:'#fff7dd',accent:'#ffd86a',bg:'#3a0a4ae8'};
    const t=k.t;
    if(t<3)coldOpen(k);else if(t<9)titles(k);else if(t<19)rules(k);else if(t<29)roundOne(k);else if(t<39.2)lightning(k);else if(t<48)flashback(k);else if(t<60.9)theHouse(k);else if(t<72.2)bonus(k);else finale(k);
    if(t>=8.7&&t<9.3)k.wipe(9,{type:'bars',colors:['#ffd86a','#e0338a']});
    k.wipe(39.2,{type:'circle',color:'#3a0a4a'});k.wipe(48,{type:'iris',color:'#1a0224'});k.wipe(60.9,{type:'bars',colors:['#ffd86a','#e0338a','#3a0a4a']});k.wipe(72.2,{type:'circle',color:'#2a0432'});
  },
  sound(s){
    const m=(id,from,to,gain=.5)=>s.music(asset('music.'+id).tune,{from,to,gain});
    const theme={bpm:128,chords:'C Am F G',drums:{kick:'x...x...x...x...',clap:'....x.......x...',hat:'..x...x...x...x.',tamb:'x.x.x.x.'},parts:[{voice:'bass',mode:'fifth',octave:2,pattern:'x..x..x.'},{voice:'strings',pattern:'x...............',length:16,gain:.3}],melody:[{voice:'brass',notes:'G4:2 C5:2 E5:4 G5:6 E5:2 A5:8 G5:8 F5:2 A5:2 C6:4 A5:8 G5:4 B5:4 D6:8',loop:true,gain:.55},{voice:'bell',notes:'C6:8 E6:8 A6:16 F6:16 G6:8 B6:8',loop:true,gain:.2}]};
    s.bed('amb_studio_room',0,78,.25);
    s.q('impact_boom',0,{gain:.4});s.q('impact_thud',.5,{gain:.4});s.q('impact_thud',1.1,{gain:.4});s.q('gameshow_reveal',1.75,{gain:.5});s.q('impact_crash',1.75,{gain:.3});
    s.music(theme,{from:3,to:9,gain:.55});s.q('crowd_applause_large',3.2,{gain:.4});s.q('commercial_sparkle',5,{gain:.5});
    m('gameshow-bonus',9,19,.35);s.q('crowd_applause_small',9,{gain:.35});s.q('crowd_cheer',17,{gain:.25});
    m('gameshow-thinking',19,23,.45);s.q('riser_long',22.3,{gain:.4,to:24.3});s.q('impact_metal_clang',24.3,{gain:.45});s.q('crowd_gasp',24.6,{gain:.55});s.q('music_suspense_stab',24.8,{gain:.5});
    for(let i=0;i<3;i++)s.q('whoosh_fast',25.5+i*.08,{gain:.3,pan:i-1});
    m('gameshow-villain',25.5,29,.4);
    s.music(theme,{from:29,to:37.6,gain:.3});
    for(const q of quick){s.q('whoosh_fast',q.at,{gain:.4});s.q('impact_metal_clang',q.at+1.85,{gain:.35,rate:1.3});s.q('gameshow_buzzer',q.at+2.45,{gain:.45})}
    s.q('crowd_groan',37,{gain:.4});
    m('sad-bells',41.4,48,.4);s.q('reverse_swell',39,{gain:.4});for(let i=0;i<5;i++)s.q('footstep_tile',41.6+i*.4,{gain:.3});s.q('commercial_pop',44,{gain:.5});for(let i=0;i<4;i++)s.q('commercial_pop',46+i*.4,{gain:.45,rate:1+i*.15});
    m('gameshow-villain',48,54,.45);for(let t=50.4;t<54;t+=.6){s.q('impact_thud',t,{gain:.35,rate:.7});s.q('gameshow_timer',t+.3,{gain:.25})}
    s.q('riser_long',53,{gain:.45,to:56.1});s.q('impact_metal_clang',56.1,{gain:.5});s.q('gameshow_jackpot',56.6,{gain:.55});s.q('crowd_cheer',56.7,{gain:.5});
    m('gameshow-winner',56.8,59,.55);s.q('station_channel_switch',59,{gain:.5});s.q('whoosh_slow',59.1,{gain:.5,rate:.6});s.q('impact_metal_clang',59.2,{gain:.3,rate:.5});
    s.music(theme,{from:60.9,to:63.1,gain:.4});m('gameshow-thinking',63.1,65.6,.45);
    s.q('riser_short',64.8,{gain:.45});s.q('impact_metal_clang',66.1,{gain:.5});s.q('gameshow_reveal',66.4,{gain:.45});s.q('crowd_gasp',66.5,{gain:.55});s.q('gameshow_wrong',67.1,{gain:.45});s.q('music_comedy_punctuation',70.1,{gain:.4});
    s.music(theme,{from:72.2,to:73.7,gain:.45});s.q('riser_short',73.3,{gain:.4,to:74.4});s.q('impact_metal_clang',74.4,{gain:.55});s.q('water_splash',74.45,{gain:.25,rate:.7});s.q('crowd_gasp',74.7,{gain:.35});s.q('music_fanfare_short',76.4,{gain:.45});
  }
});
