// GNOME ISLAND: a glossy reality dating show. Four singles, one birdbath. One single is Matthew.
import {defineFilm,clamp,mix,rnd,ease} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import {gnome,gnomeEyes} from './high-noon-rinse-art.mjs';
import {INK,PINK,AQUA,CREAM,GOLD,birdbath,gnomeBeard,booth,chyron,heart,heartWipe,worm} from './gnome-island-art.mjs';

const person=(id,name)=>({name,rig:asset(id).rig});

// ---- people --------------------------------------------------------------
// Matthew in the house uniform: pointed hat and beard. x,y are his feet.
function matt(k,x,y,s,o={},{disguise=true}={}){
  k.actor('m',x,y,s,o);
  if(disguise){place(k,'creature.pointed-hat',x,y-376*s*.3,{scale:s*.7,dy:3});gnomeBeard(k,x,y,s)}
}
const kyle=(k,x,y,s,o={})=>k.actor('k',x,y,s,o);
const G={
  clement:(k,x,y,s,o={})=>gnome(k,x,y,s,{squint:.7,...o}),
  alan:(k,x,y,s)=>place(k,'creature.gnome-alan',x,y,{scale:s}),
  derek:(k,x,y,s)=>place(k,'creature.gnome-holiday',x,y,{scale:s})
};
// ---- the house look --------------------------------------------------------
function gloss(k,{flare=true,warm=.35}={}){
  k.grade('technicolor',.7);if(warm)k.grade('golden',warm*.5);
  if(flare)k.flare(1120+Math.sin(k.t*.4)*60,70,{color:'#ff9ad0',alpha:.45,width:700});
  k.vignette(.32,'60,0,60');
}
function bug(k,text){k.poly([[1000,28],[1254,28],[1240,70],[986,70]],'#ffffff');heart(k,1020,49,13,PINK);k.text(text,1132,58,{size:24,font:'Anton',weight:400,fill:INK,quiet:true,max:190})}
const blurSet=(k,id,blur=9,zoom=1.15)=>k.plate(()=>k.cam({zoom},()=>place(k,id,640,720)),{blur});
const garden=(k,{blur=0,zoom=1,x=640,y=360}={})=>{const d=()=>k.cam({x,y,zoom},()=>place(k,'set.lily-pond-evening',640,720));blur?k.plate(d,{blur}):d()};

// ---- cold open -------------------------------------------------------------
function eyes(k){
  gnomeEyes(k,{squint:k.keys([[0,.9],[.7,.3],[3.4,.45]]),look:k.keys([[1.6,0],[2,.7],[2.8,.7],[3.1,0]]),zoom:mix(1.02,1.18,k.p(0,3.6,'linear'))});
  gloss(k,{flare:false});k.letterbox(2.39);
}
function hose(k){
  booth(k);const z=mix(1,1.09,k.p(3.6,7,'linear'));
  k.cam({zoom:z},()=>matt(k,640,1300,2.6,{motion:'think',emotion:'nervous'}));
  gloss(k,{flare:false});chyron(k,'MATTHEW, 34','Single? Technically.',3.9,{y:520});bug(k,'CONFESSIONAL');
}
// ---- titles ----------------------------------------------------------------
function title(k){
  const t=k.t-7;
  k.bg(k.lin(0,0,0,720,'#2a1a6e',PINK,GOLD));
  k.rays(640,400,'#ffffff1e',{count:18,speed:.03});
  for(let i=0;i<22;i++){const u=(k.t*.22+rnd(i,4))%1;heart(k,rnd(i,5)*1280,760-u*800,8+rnd(i,6)*22,i%2?'#ffffff':PINK,{alpha:.55})}
  const u=ease.back(clamp((t-.2)/.6)),v=ease.back(clamp((t-.7)/.6));
  const word=(w,y,size,s,fill)=>k.layer({x:640,y,scale:s,rot:-3},()=>{for(let i=12;i>0;i--)k.text(w,i*1.6,i*2,{size,font:'Anton',weight:400,fill:'#7a1060',quiet:true,tracking:8});k.text(w,0,0,{size,font:'Anton',weight:400,fill,stroke:INK,width:8,tracking:8,quiet:true})});
  word('GNOME',250,210,u,CREAM);word('ISLAND',450,190,v,AQUA);
  birdbath(k,640,790,1,{glow:1});
  [120,270,1010,1160].forEach((x,i)=>{const hop=Math.abs(Math.sin(k.t*6.3+i*1.4))*40,y=690-hop+(1-ease.back(clamp((t-.9-i*.12)/.5)))*300;
    if(i===0)G.clement(k,x,y,1.7,{arms:hop/40});else if(i===1)G.alan(k,x,y,1.9);else if(i===2)G.derek(k,x,y,1.9);else matt(k,x,y+10,.62,{motion:'celebrate',emotion:'excited'})});
  if(t>1.6){k.layer({x:640,y:525,sx:k.p(8.6,8.9,'back')},()=>{k.rr(-300,-28,600,50,25,'#ffffff');k.text('FOUR SINGLES. ONE BIRDBATH.',0,8,{size:30,font:'Anton',weight:400,fill:INK,quiet:true})})}
  gloss(k,{warm:0});
}
// ---- the host ----------------------------------------------------------------
function welcome(k){
  const u=k.p(11,15.5,'inOut');
  k.stage3d({x:mix(460,640,u),y:mix(190,360,u),z:mix(260,0,u),aperture:16,focus:1000},[
    {z:2000,draw:()=>k.layer({x:640,y:360,scale:2.3},()=>k.layer({x:-640,y:-360},()=>place(k,'set.sunset-beach-jetty',640,720,{jetty:false})))},
    {z:1100,draw:()=>{k.rect(-500,640,2300,400,k.lin(0,640,0,900,'#2f9c6a','#145040'));birdbath(k,880,670,1.25,{glow:.8});G.clement(k,1070,680,1.3);G.derek(k,720,690,1.4);G.alan(k,1180,690,1.3)}},
    {z:1000,draw:()=>{kyle(k,340,790,1.45,{motion:k.t<14?'present':'wave',emotion:'excited',from:11})}},
    {z:560,blur:4,draw:()=>{for(let i=0;i<10;i++){const x=i*190-200;k.circle(x,800+rnd(i,2)*40,90,'#175c45');heart(k,x+30,720+rnd(i,3)*40,20,PINK)}}}
  ]);
  gloss(k);bug(k,'DAY ONE');
  if(k.t>14.2)chyron(k,'KYLE','Host. Owns the birdbath.',14.3,{x:720,y:180,side:-1});
}
// ---- meet the singles -----------------------------------------------------------
function single(k,i){
  const hues=[PINK,'#1fa7c9','#d97b1f'];booth(k,{hue:hues[i],x:820,y:340});
  const bounce=Math.abs(Math.sin(k.t*3))*4;
  if(i===0){G.clement(k,820,720,5,{squint:.8});chyron(k,'CLEMENT, 340','Has not blinked since spring.',17.15)}
  if(i===1){G.alan(k,820,640-bounce,4.6);chyron(k,'ALAN, 52','Looking for someone damp.',19.75)}
  if(i===2){G.derek(k,820,640-bounce,4.6);chyron(k,'DEREK, 52','Alan, but on holiday.',21.9)}
  gloss(k,{flare:false});bug(k,'THE SINGLES');
}
function mattCard(k){
  booth(k,{hue:'#6a2fc9',x:820,y:340});
  matt(k,820,1160,2.3,{motion:'present',emotion:'concerned',from:24.2});
  gloss(k,{flare:false});chyron(k,'MATTHEW','Came round for a hose.',24.35,{y:480});bug(k,'THE SINGLES');
}
function vulnerable(k){
  const d=k.p(27.4,30,'linear');
  k.split([
    {pts:[[0,0],[700,0],[580,720],[0,720]],draw:()=>{blurSet(k,'set.back-yard-washing-line');matt(k,330,1180,2.4,{motion:'shrug',emotion:'nervous'})}},
    {pts:[[700,0],[1280,0],[1280,720],[580,720]],draw:()=>{blurSet(k,'set.sunset-beach-jetty');k.cam({zoom:1+.08*d},()=>{kyle(k,950,1180,2.4,{motion:'think',emotion:'warm',from:27.4});if(k.t>28.6)for(let i=0;i<5;i++){const u=(k.t*.6+i*.2)%1;heart(k,1110+Math.sin(u*9+i)*30,420-u*300,10+i*3,PINK,{alpha:1-u})}})}}
  ],{gap:14,color:'#ffffff'});
  gloss(k,{flare:false});
}
// ---- the pull of the bath: dolly zoom ----------------------------------------------
function pull(k){
  const u=k.p(33.4,37,'inOut'),v=k.vertigo(u,{subject:1000,from:1500,to:360});
  k.stage3d({x:640,y:360,...v},[
    {z:1800,draw:()=>k.layer({x:640,y:360,scale:3.2},()=>k.layer({x:-640,y:-360},()=>place(k,'set.lily-pond-evening',640,720)))},
    {z:1350,draw:()=>birdbath(k,870,800,1.6,{glow:.4+u*.6})},
    {z:1000,draw:()=>matt(k,420,1270,2.5,{motion:'idle',emotion:k.t<33.4?'deadpan':'surprised'})}
  ]);
  gloss(k,{flare:false,warm:.2});
  if(k.t>34.4){k.grade('dream',k.p(34.4,36));for(let i=0;i<12;i++){const q=(k.t*.4+i/12)%1;heart(k,760+rnd(i,9)*420,460-q*420,8+rnd(i,8)*20,PINK,{alpha:(1-q)*k.p(34.4,35)})}}
  bug(k,'CONFESSIONAL');
}
function alanSays(k){
  booth(k,{hue:'#1fa7c9'});k.cam({zoom:mix(1,1.14,k.p(37,40,'linear')),rot:-4},()=>G.alan(k,640,780,7));
  gloss(k,{flare:false});bug(k,'CONFESSIONAL');
}
// ---- the stillness challenge ---------------------------------------------------------
function challengeCard(k){
  k.bg(INK);k.rays(640,360,PINK+'55',{count:16,speed:.09});
  k.kinetic('THE STILLNESS',640,330,{start:40,size:120,font:'Anton',weight:400,fill:CREAM,style:'slam',by:'word'});
  k.kinetic('CHALLENGE',640,480,{start:40.4,size:150,font:'Anton',weight:400,fill:AQUA,style:'slam'});
}
function standoff(k){
  const snail=mix(-60,330,k.p(41.6,45.6,'linear'));
  asset('shot.triple-standoff').run(k,{start:41.6,hits:[0,.3,.6],color:'#ffffff',panels:[
    ()=>{garden(k,{blur:8});G.clement(k,640,790,5.2,{squint:.9,shadow:false});place(k,'creature.snail',mix(420,860,k.p(41.6,45.6,'linear')),215,{scale:1.7})},
    ()=>{blurSet(k,'set.back-yard-washing-line');matt(k,640,1330,2.8,{motion:'idle',emotion:'nervous'});
      place(k,'creature.bee',640+Math.sin(k.t*5)*mix(150,10,k.p(42,45,'linear')),mix(160,372,k.p(42,45,'linear')),{scale:1})},
    ()=>{blurSet(k,'set.sunset-beach-jetty');G.derek(k,640,620,4.4)}
  ]});
  const left=Math.max(0,45.6-k.t);
  k.rr(540,18,200,66,33,'#ffffff');k.text(`0:0${Math.ceil(left)}`,640,66,{size:44,font:'Anton',weight:400,fill:PINK,quiet:true});
  gloss(k,{flare:false,warm:0});
}
// The sneeze, then the replay department goes to work.
function sneezeShot(k,t0,zoom){
  const u=k.t-t0,boom=u>.45,jerk=boom?Math.exp(-(u-.45)*5):0;
  blurSet(k,'set.back-yard-washing-line',6);
  k.cam({zoom,y:330,shake:jerk*22},()=>{
    matt(k,640+jerk*70,1130,2.3,{motion:boom?'hands-up':'idle',emotion:boom?'surprised':'nervous',from:t0+.45,rot:boom?jerk*12:-u*6});
    if(boom){for(let i=0;i<60;i++){const a=rnd(i,31)*6.28,r=(u-.45)*(200+rnd(i,32)*700);k.circle(670+Math.cos(a)*r,400+Math.sin(a)*r*.6,3+rnd(i,33)*7,'#e8fbff',{alpha:clamp(1.6-u)})}
      place(k,'creature.bee',720+(u-.45)*700,380-(u-.45)*380,{rot:(u-.45)*900})}
  });
  if(boom&&u<1.5)k.text('CHOO!',320,230,{size:150*ease.back(clamp((u-.45)/.3)),font:'Anton',weight:400,fill:'#ffffff',stroke:PINK,width:18,rot:-10,quiet:true});
}
function sneeze(k){sneezeShot(k,45.6,1);gloss(k,{flare:false,warm:0})}
function replay(k){
  const n=k.t<48.4?0:k.t<50?1:2,t0=[46.8,48.4,50][n];
  const slow=45.6+Math.min(1.5,(k.t-t0)*[.8,.55,.5][n]);
  k.atTime(slow,()=>sneezeShot(k,45.6,[1.25,1.9,2.7][n]));
  gloss(k,{flare:false,warm:0});k.vhs();if(k.t-t0<.18)k.aberration(14);
  k.rr(60,70,520,74,8,PINK);k.text(['REPLAY','REPLAY: CLOSER','REPLAY: WAY TOO CLOSE'][n],82,122,{size:42,font:'Anton',weight:400,fill:'#ffffff',align:'left',quiet:true,max:480});
  if(n===2){k.circle(640,330,mix(400,170,k.p(50,50.5,'expoOut')),null,{stroke:'#ffe32e',width:12});k.text('HE MOVED',1000,560,{size:90,font:'Anton',weight:400,fill:'#ffe32e',stroke:INK,width:14,rot:-7,quiet:true})}
}
// ---- the worm ceremony -------------------------------------------------------------
function night(k){k.grade('night',.28);k.spot([[640,400,720],[240,520,360],[1090,520,360]],{dark:.35,color:'#14042c'});k.vignette(.45);k.letterbox(2.2)}
function torch(k,x,y){k.rect(x-9,y,18,260,'#7a4a2a',{stroke:INK,width:3});for(let i=0;i<3;i++){const f=Math.sin(k.t*11+i*2+x)*7;k.ellipse(x+f*.6,y-18-i*13,26-i*7,38-i*7,['#ff5a2a','#ffaa2e','#ffe98a'][i])}k.circle(x,y-30,110,k.rad(x,y-30,110,'#ffb34766','#ffb34700'))}
function ceremonyWide(k){
  const u=k.p(52,55,'linear');
  k.cam({zoom:mix(1.14,1,u),y:mix(400,360,u)},()=>{
    place(k,'set.lily-pond-evening',640,720);
    kyle(k,240,740,1.25,{motion:'present',emotion:'deadpan',from:52});worm(k,372,455,.9);
    G.clement(k,640,690,1.6);G.alan(k,780,690,1.7);G.derek(k,920,690,1.7);matt(k,1100,720,1.05,{motion:'nervous',emotion:'nervous'});
    torch(k,80,330);torch(k,1220,330);
  });
  night(k);bug(k,'WORM CEREMONY');
}
// Hard cuts round the circle, closer every beat.
function faces(k){
  const i=Math.min(3,Math.floor((k.t-55)/.6)),z=mix(1,1.12,((k.t-55)%.6)/.6);
  garden(k,{blur:10,zoom:1.3});
  k.cam({zoom:z,rot:[-7,7,-9,0][i]},()=>{
    if(i===0)G.clement(k,640,900,7,{squint:.95,shadow:false});
    if(i===1)G.alan(k,640,850,7.5);
    if(i===2)G.derek(k,640,850,7.5);
    if(i===3)matt(k,640,1800,4.2,{motion:'idle',emotion:'nervous'});
  });
  night(k);
}
function afterBreak(k){
  k.bg(k.lin(0,0,1280,720,PINK,'#6a2fc9'));
  for(let i=0;i<14;i++)heart(k,(i*211+k.t*60)%1400-60,90+(i*157)%560,24,'#ffffff',{alpha:.18});
  k.text('AFTER THE BREAK',640,330,{size:120,font:'Anton',weight:400,fill:'#ffffff',stroke:INK,width:10,quiet:false});
  k.text('(there is no break)',640,430,{size:40,font:'Lora',italic:true,weight:400,fill:CREAM});
  worm(k,640,540,1.6);
}
function winner(k){
  const u=k.p(59,61,'back');
  garden(k,{zoom:1.2,blur:3});
  k.cam({zoom:mix(1.25,1,k.p(59,62,'out')),shake:k.on(59,59.3)?8:0},()=>{
    kyle(k,270,760,1.35,{motion:'celebrate',emotion:'excited',from:59});worm(k,mix(420,850,u),mix(400,330,u)-Math.sin(u*Math.PI)*160,1);
    matt(k,880,710,1.3,{motion:'celebrate',emotion:'excited',from:59.6});
  });
  k.confetti(59.1,{x:640,y:260,count:130});gloss(k);bug(k,'A WINNER');
}
function inBath(k,{goose=0,splash=0}={}){
  place(k,'set.lily-pond-evening',640,720);
  k.godrays(640,-60,{color:'#fff0b0',alpha:.4});
  birdbath(k,640,700,1.5,{glow:1});
  const fly=clamp((k.t-68.2)/.9);
  if(fly<1)matt(k,640-fly*560,430+fly*260-Math.sin(fly*Math.PI)*330,.98,{motion:fly?'hands-up':'celebrate',emotion:fly?'surprised':'excited',rot:-fly*200,shadow:false,from:fly?68.2:62});
  if(goose>0)place(k,'creature.goose-hero',mix(1500,700,goose),mix(300,455,goose)-Math.sin(goose*Math.PI)*190,{scale:.62,flip:true,pose:k.t>69?'honk':'walk'});
  birdbath(k,640,700,1.5,{front:true,splash});
  for(const [x,f] of [[190,G.clement],[320,G.alan],[1010,G.derek]])f(k,x,700,1.4);
}
// Bliss: the shot repeats inside a heart-shaped mirror.
function bliss(k){
  const q=k.p(62.4,63.2)*(1-k.p(64.8,65.4));
  inBath(k);
  if(q>.01)k.droste(()=>{inBath(k);k.rect(0,0,1280,720,null,{stroke:PINK,width:44})},{x:640,y:250,w:mix(1280,430,q),n:3,phase:(k.t*.35)%1});
  gloss(k);bug(k,'TRUE LOVE');
}
function ex(k){
  const g=k.p(66.8,68.4,'in');
  k.cam({zoom:1.05,shake:k.on(68.3,68.8)?20:0},()=>inBath(k,{goose:g,splash:clamp((k.t-68.3)/1)}));
  gloss(k);
  if(k.t<68.2){const a=k.p(66,66.3);k.rect(0,0,1280,720,'#400018',{alpha:.25*a})}
  if(k.t>68.9){k.text('HONK',1000,210,{size:140*ease.back(clamp((k.t-68.9)/.3)),font:'Anton',weight:400,fill:'#ffffff',stroke:INK,width:16,rot:8,quiet:true})}
  bug(k,'THE EX');
}
// ---- final confessional -------------------------------------------------------------
function ceramic(k){
  const set=k.p(73.4,74.2,'linear');
  booth(k,{hue:'#1fa7c9'});
  const me=()=>k.atTime(Math.min(k.t,73.4),()=>matt(k,640,1240,2.4,{motion:'idle',emotion:'confident',shadow:false}));
  k.cam({zoom:mix(1,1.12,k.p(70.4,76,'linear'))},()=>{
    me();
    if(set>0){k.plate(me,{silhouette:'#e9c7a8',alpha:set*.42});k.line([[655,250],[625,300],[660,345],[640,390]],INK,4,{alpha:set})}
    for(let i=0;i<14;i++){const u=(k.t*.9+rnd(i,41))%1;if(k.t<73.4)k.ellipse(430+rnd(i,42)*420,330+u*380,4,9,'#c8fbff',{alpha:1-u})}
    if(k.t<73)place(k,'prop.daisy',760,290,{scale:.7});
  });
  gloss(k,{flare:false});bug(k,k.t>74?'3 DAYS LATER':'CONFESSIONAL');
}
function next(k){
  k.bg(k.lin(0,0,0,720,'#2a1a6e',PINK));k.rays(640,300,'#ffffff16',{count:18,speed:.02});
  k.text('NEXT TIME ON GNOME ISLAND',640,120,{size:56,font:'Anton',weight:400,fill:CREAM,stroke:INK,width:8,quiet:true});
  birdbath(k,640,690,1.15,{glow:1});
  matt(k,330,700,1.1,{motion:'idle',emotion:'confident',from:76});
  const wink=k.on(78.2,78.6);G.clement(k,970,690,2.6,{squint:wink?1:.3,arms:k.p(78.2,78.6)});
  if(wink)k.star(1010,515,34,'#ffffff',{points:4,inner:.2});
  k.text('A new single arrives. It is a hosepipe.',640,200,{size:36,font:'Lora',italic:true,weight:400,fill:'#ffffff',alpha:k.p(76.6,77)});
  gloss(k,{warm:0});
}

const SHOTS=[[0,eyes],[3.6,hose],[7,title],[11,welcome],[17,k=>single(k,0)],[19.6,k=>single(k,1)],[21.75,k=>single(k,2)],[24,mattCard],[27.4,vulnerable],[30.2,pull],[37,alanSays],[40,challengeCard],[41.6,standoff],[45.6,sneeze],[46.8,replay],[52,ceremonyWide],[55,faces],[57.4,afterBreak],[59,winner],[62,bliss],[65.6,ex],[70.4,ceramic],[76,next]];

export default defineFilm({
  id:'gnome-island',title:'GNOME ISLAND',tagline:'Four singles. One birdbath. One of them is Matthew.',seconds:79,
  cast:{m:person('character.matthew-podcast','Matthew'),k:person('character.kyle-detective','Kyle'),
    c:{name:'Clement',rig:asset('character.matthew-podcast').rig},a:{name:'Alan',rig:asset('character.matthew-podcast').rig}},
  lines:[
    {from:.3,to:3.4,who:'c',text:'I am not here to make friends.'},
    {from:4,to:6.8,who:'m',text:'I am here to borrow a hose.'},
    {from:11.2,to:14,who:'k',text:'Welcome to Gnome Island!'},
    {from:14.2,to:16.9,who:'k',text:'Who will win... the bath?'},
    {from:24.2,to:27.3,who:'m',text:'Kyle. I am a man. I live next door.'},
    {from:27.5,to:30.1,who:'k',text:'Love that you are being vulnerable.'},
    {from:30.4,to:33.2,who:'m',text:'I do not even care about the birdbath.'},
    {from:34.2,to:36.9,who:'m',text:'Has it always been that deep?'},
    {from:37.2,to:39.9,who:'a',text:'She is shallow. I like that in a bath.'},
    {from:42.2,to:45.4,who:'m',text:'Nobody move. I am winning. Ah... ah...'},
    {from:52.2,to:54.9,who:'k',text:'Singles. I have only one worm.'},
    {from:59.2,to:61.9,who:'k',text:'Matthew! Only you have hands!'},
    {from:62.5,to:65.4,who:'m',text:'I have never been this happy.'},
    {from:66,to:68.3,who:'k',text:'Uh oh. That is her ex.'},
    {from:70.6,to:73.4,who:'m',text:'I am playing the long game.'},
    {from:74.1,to:76,who:'k',text:'He has not moved since.'}
  ],
  draw(k){
    k.captionStyle={accent:'#ff8cc4',bg:'#2a1030dd',y:662};
    let i=0;while(i+1<SHOTS.length&&k.t>=SHOTS[i+1][0])i++;
    // whip pans round the singles
    const W=[[19.6,0,1],[21.75,1,2]].find(([at])=>Math.abs(k.t-at)<.18);
    if(W)k.whip(W[0],()=>single(k,W[1]),()=>single(k,W[2]),{dur:.36});else SHOTS[i][1](k);
    for(const at of [7,11,27.4,59,70.4])heartWipe(k,at);
    k.wipe(17,{type:'slide',color:AQUA,dur:.5});k.wipe(52,{type:'iris',color:'#14042c',dur:.8});k.wipe(76,{type:'circle',color:GOLD,dur:.5});
    for(const at of [40,41.6,55,57.4])k.wipe(at,{type:'flash',color:'#ffffff',dur:.16});
  },
  sound(s){
    const music=(id,from,to,gain=.4)=>s.music(asset(id).tune,{from,to,gain});
    music('music.gameshow-thinking',0,7,.22);
    music('music.sad-whistle',70.4,73.3,.3);
    music('music.party-bells',7,11,.5);
    music('music.jingle-handclap-uke',11,27.2,.36);
    music('music.gameshow-thinking',27.5,33.3,.3);
    music('music.dreamy-float',33.4,39.9,.4);
    music('music.gameshow-villain',40,45.4,.4);
    music('music.horror-creep',52,57.4,.45);
    music('music.gameshow-winner',59,62,.45);
    music('music.tender-piano',62,66,.5);
    music('music.gameshow-villain',66,70.3,.45);
    music('music.jingle-handclap-uke',76,79,.45);
    s.q('camera_click',0,.5);s.q('impact_boom',0,.25);
    for(const at of [3.6,11,27.4,59,70.4])s.q('commercial_whoosh_in',at-.2,.4);
    s.q('commercial_sparkle',7.3,.5);s.q('water_splash',8,.4);
    s.bed('amb_outdoor_park',11,39.9,.14);
    for(const at of [17.15,19.75,21.9,24.35]){s.q('commercial_pop',at,.5);s.q('gameshow_correct',at+.1,.2)}
    for(const at of [19.45,21.6])s.q('whoosh_fast',at,.6);
    s.q('crowd_oooh',28.6,.35);s.q('riser_long',32,.25);s.q('commercial_sparkle',34.4,.5);
    s.q('impact_boom',40,.5);s.q('impact_crash',40.4,.35);
    [41.6,41.9,42.2].forEach(at=>s.q('impact_thud',at,.55));
    for(let t=42.4;t<45.4;t+=.5)s.q('gameshow_wheel_tick',t,.35);
    s.q('reverse_swell',45,.4);s.q('impact_punch',46.05,.6);s.q('whoosh_fast',46.1,.6);s.q('crowd_gasp',46.2,.5);
    for(const [at,r] of [[46.8,.8],[48.4,.65],[50,.5]]){s.q('station_channel_switch',at,.3);s.q('impact_punch',at+.55/r,.45,{rate:r});s.q('crowd_oooh',at+.6,.25,{rate:r})}
    s.q('gameshow_wrong',51.1,.35);
    for(const at of [55,55.6,56.2,56.8])s.q('music_suspense_stab',at,.3);
    s.q('commercial_jingle_sting',57.4,.45);
    s.q('crowd_cheer',59.1,.45);s.q('gameshow_jackpot',59.1,.3);
    s.q('commercial_sparkle',62.4,.4);
    s.q('goose_honk',66.6,.5,{rate:.8});s.q('water_splash',68.3,.9);s.q('impact_boom',68.3,.4);s.q('goose_honk',68.9,.8);s.q('crowd_gasp',68.5,.3);
    s.q('impact_glass_break',73.5,.25,{rate:.7});s.q('clipboard_clack',73.4,.6);
    s.q('commercial_sparkle',78.2,.6);s.q('goose_honk',78.6,.3,{rate:1.4});
  }
});
