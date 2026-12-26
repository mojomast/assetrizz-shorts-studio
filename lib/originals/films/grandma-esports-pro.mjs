// NANA'S CLUTCH: a knitting champion takes a wrong turning into a pro gaming
// final. Cosy wool and tea against arena neon, with every callout in knitting.
import {defineFilm,clamp,mix,rnd,ease} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';

const INK='#1b1430',CREAM='#fff3da',WOOL='#e2476a',TEAL='#3ed6c5',GOLD='#ffd23f',VOID='#8b5cff';
const who=(id,name)=>({...asset('character.'+id),name});

// ---- shared pieces -------------------------------------------------------
const disclosure=k=>{k.rr(994,12,268,34,6,'#000000cc');k.text('FICTION · SYNTHETIC',1248,36,{size:19,weight:800,fill:'#ffffff',align:'right'})};
const wear=(k,x,y,s,piece,o)=>place(k,'creature.'+piece,x,y,{scale:s,...o});

function glasses(k,x,y,s){
  k.layer({x:x-2.5*s,y:y-356*s,scale:s},()=>{for(const d of [-8.5,8.5])k.circle(d,0,7,'#cfefff22',{stroke:'#c22f55',width:1.8});k.line([[-1.5,-1],[1.5,-1]],'#c22f55',1.8)});
}
function nana(k,x,y,s,{headset=false,scarf=true,...o}={}){
  k.actor('n',x,y,s,o);
  if(scarf)wear(k,x,y,s,'neck-scarf',{length:120});
  glasses(k,x,y,s);
  if(headset)wear(k,x,y,s,'headset');
}

// A strand of wool that pays out along its points as u runs 0..1.
function yarn(k,pts,u,{color=WOOL,width=7,wobble=9}={}){
  if(u<=0)return;const path=[],steps=18,total=(pts.length-1)*steps,end=Math.max(1,Math.round(total*clamp(u)));
  for(let i=0;i<=end;i++){const j=Math.min(pts.length-2,Math.floor(i/steps)),q=i/steps-j,[ax,ay]=pts[j],[bx,by]=pts[j+1],w=Math.sin(i*.9)*wobble*Math.sin(q*Math.PI);
    path.push([mix(ax,bx,q)+w*.4,mix(ay,by,q)+w])}
  k.line(path,'#00000055',width+5);k.line(path,color,width);k.line(path,'#ffffff66',width*.25,{dash:[6,9]});
}
function ball(k,x,y,r,color=WOOL,spin=0){
  k.circle(x,y,r,color,{stroke:INK,width:4});
  k.layer({x,y,rot:spin},()=>{for(let i=-2;i<=2;i++)k.ellipse(0,i*r*.2,r*.93,r*.38,null,{stroke:'#ffffff66',width:3})});
}
// Cross-stitch lettering: a word with a dashed thread outline.
function stitched(k,text,x,y,size,fill=CREAM,o={}){
  k.text(text,x,y,{size,font:'Anton',weight:400,fill,stroke:INK,width:size*.14,...o});
  const c=k.ctx;c.save();c.setLineDash([size*.07,size*.06]);c.font=k.font(size,'Anton',400);c.textAlign='center';c.strokeStyle=WOOL;c.lineWidth=Math.max(2,size*.025);c.strokeText(text,x,y);c.restore();
}
// A callout knitted onto a swatch of wool.
function callout(k,from,to,text,x,y,color=WOOL){
  if(!k.on(from,to))return;const u=k.p(from,from+.3,'back');
  k.layer({x,y,scale:u,rot:Math.sin(from)*5},()=>{const w=k.measure(text,{size:54,font:'Anton',weight:400})+80;
    k.rr(-w/2,-56,w,88,26,color,{stroke:INK,width:6});k.rr(-w/2+9,-47,w-18,70,19,null,{stroke:CREAM,width:3,dash:[10,8]});
    k.text(text,0,8,{size:54,font:'Anton',weight:400,fill:CREAM})});
  yarn(k,[[x,y+36],[x-90,y+120],[x-210,y+150]],k.p(from,from+.5),{color,width:5});
}
function trophy(k,x,y,s,{wool=0}={}){
  k.layer({x,y,scale:s},()=>{
    for(const d of [-1,1])k.ellipse(d*88,-190,40,52,null,{stroke:'#e2a918',width:18});
    k.poly([[-92,-260],[92,-260],[66,-150],[24,-112],[-24,-112],[-66,-150]],GOLD,{stroke:INK,width:6});
    k.rect(-16,-112,32,56,'#e2a918',{stroke:INK,width:5});k.rr(-70,-60,140,60,8,'#5a3a22',{stroke:INK,width:5});
    k.text('CHAMPION',0,-21,{size:24,fill:GOLD,small:true});
    [[-44,-264,WOOL],[42,-266,TEAL],[0,-292,VOID]].forEach(([bx,by,c],i)=>{if(wool>i/3)ball(k,bx,by,38,c,i*40)});
  });
}

// ---- the game: SKYFORT SIEGE --------------------------------------------
const foes=[[360,250],[560,180],[790,300],[980,210],[1080,420]];
function sprite(k,x,y,color,{s=1,knit=0}={}){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(0,44,44,10,'#00000066');k.rr(-32,-30,64,70,14,color,{stroke:INK,width:5});
    k.rect(-20,-14,14,14,'#fff');k.rect(8,-14,14,14,'#fff');k.rect(-14,-10,7,9,INK);k.rect(12,-10,7,9,INK);
    k.poly([[-32,-30],[-20,-58],[-8,-30]],color,{stroke:INK,width:4});k.poly([[8,-30],[20,-58],[32,-30]],color,{stroke:INK,width:4});
    if(knit>0){k.rr(-35,8,70,36*knit,8,WOOL,{stroke:INK,width:4});for(let i=-26;i<=26;i+=13)k.line([[i-5,14],[i,8+24*knit],[i+5,14]],CREAM,3)}
  });
}
// The arena floor; pop[i] is the moment foe i is knocked out.
function skyfort(k,pop=[],{hero=[220,470]}={}){
  k.bg(k.lin(0,0,0,720,'#120a35','#2b1466','#0b2a4a'));
  for(let i=0;i<60;i++)k.rect(rnd(i,1)*1280,rnd(i,2)*720,3,3,'#ffffff77');
  for(let i=-8;i<=8;i++)k.line([[640+i*55,330],[640+i*240,760]],TEAL+'55',2);
  for(let i=0;i<8;i++){const q=((i/8+k.t*.12)%1)**2;k.line([[-20,330+q*420],[1300,330+q*420]],TEAL+'55',2)}
  for(const x of [90,1190]){k.rect(x-60,210,120,190,'#3b2a7a',{stroke:INK,width:5});for(let i=-1;i<=1;i++)k.rect(x+i*42-15,185,30,30,'#3b2a7a',{stroke:INK,width:4})}
  foes.forEach(([x,y],i)=>{const at=pop[i];
    if(at==null||k.t<at)sprite(k,x+Math.sin(k.t*1.7+i*2)*55,y+Math.cos(k.t*2.3+i)*24,VOID);
    else{k.burst(x,y,at,{color:GOLD,r1:150,width:10});k.ring(x,y,at,{color:CREAM});const u=k.t-at;if(u<1.6)ball(k,x,y+u*u*170,30,WOOL,u*300)}
  });
  sprite(k,hero[0]+Math.sin(k.t*3)*20,hero[1],'#ff8fb0',{s:1.25,knit:1});
  pop.forEach((at,i)=>{if(at!=null&&k.t>=at-.35&&k.t<at+.25)yarn(k,[hero,foes[i]],(k.t-at+.35)/.35)});
}
function hud(k,score){
  k.rr(440,58,400,62,14,'#000000aa',{stroke:TEAL,width:3});
  k.text(String(Math.round(score)).padStart(6,'0'),640,104,{size:44,font:'DejaVu Sans Mono',fill:GOLD,quiet:true});
}
// Nana's webcam, pinned in the corner of the match.
function webcam(k,o={}){
  k.layer({clip:[34,66,270,230,18]},()=>{k.rect(34,66,270,230,'#3a2450');nana(k,170,712,1.6,{headset:true,...o})});
  k.rr(34,66,270,230,18,null,{stroke:WOOL,width:8});
  k.rr(64,276,210,36,8,INK);k.text('NANA CLUTCH',169,302,{size:24,font:'Anton',weight:400,fill:CREAM});
}

// ---- shots ---------------------------------------------------------------
function bingoHall(k){
  place(k,'set.bingo-hall-stage');
  k.rr(385,88,510,150,10,'#2a1238',{stroke:GOLD,width:6});
  stitched(k,'BINGO NIGHT',640,190,70,CREAM);
}
function coldOpen(k){
  bingoHall(k);place(k,'prop.lottery-tumbler',230,600,{scale:1.5});
  k.cam({zoom:mix(1,1.12,k.p(0,4,'linear'))},()=>{nana(k,720,1500,3.1,{emotion:'deadpan'})});
  asset('shot.comic-balloon').run(k,{start:.3,end:4,text:'EIGHTY EIGHT!',x:1050,y:250,tail:[1240,80],shout:true,size:48,maxWidth:250});
  k.grade('golden',.45);
}
function dabber(k){
  k.bg('#5b2240');const hits=[4.5,5,5.4,5.7,5.95];
  k.layer({x:640,y:380,rot:-4},()=>{
    k.rr(-300,-300,600,590,18,CREAM,{stroke:INK,width:7});
    ['B','I','N','G','O'].forEach((ch,i)=>k.text(ch,-228+i*114,-215,{size:72,font:'Anton',weight:400,fill:WOOL,quiet:true}));
    for(let r=0;r<4;r++)for(let c=0;c<5;c++){const x=-228+c*114,y=-130+r*114;k.rect(x-52,y-52,104,104,null,{stroke:INK,width:3});k.text(String(c*15+r*3+4),x,y+15,{size:40,fill:INK,quiet:true})}
    hits.forEach((at,i)=>{const x=-228+i*114,y=-130+[0,2,1,3,2][i]*114;if(k.t<at)return;k.circle(x,y,42*ease.back(clamp((k.t-at)/.15)),'#2fb8a6cc');k.burst(x,y,at,{color:INK,r0:40,r1:80})});
  });
  if(k.t>6){k.rr(330,560,620,80,16,INK);k.text('REACTION TIME 0.004 SECONDS',640,614,{size:38,font:'Anton',weight:400,fill:GOLD,max:590})}
}
function meetNana(k){
  k.cam({zoom:mix(1.08,1,k.p(8,13,'linear')),x:640,y:360},()=>{
    place(k,'set.homecoming-cottage');
    nana(k,780,690,1.35,{motion:'hold-low'});
    place(k,'prop.knitting-red',780,480,{scale:1.3,rot:Math.sin(k.t*14)*5});
    place(k,'prop.tea-table',1050,690,{scale:1.2});place(k,'prop.teacup',1050,492);
    for(let i=0;i<3;i++)ball(k,940+i*62,668-(i===1?26:0),30,[WOOL,TEAL,GOLD][i],k.t*40);
    yarn(k,[[780,450],[860,640],[940,668]],1,{width:4});
  });
  asset('shot.character-card').run(k,{start:8.4,name:'NANA ODETTE, 78',role:'Knitting champion, eleven years running',color:WOOL,side:'left',y:520});
}
function title(k){
  place(k,'set.knitted-tunnel');k.rect(0,0,1280,720,'#1b143066');
  const u=k.p(13.2,14.1,'back');
  k.layer({x:640,y:330,scale:u,rot:-3},()=>{stitched(k,"NANA'S",0,-60,150);stitched(k,'CLUTCH',0,130,210,GOLD)});
  yarn(k,[[-60,560],[300,510],[640,570],[980,500],[1340,550]],k.p(13.5,16),{width:12,wobble:22});
  if(k.t>15){k.rr(350,590,580,56,28,INK);k.text('One wrong turning. No survivors.',640,628,{size:30,font:'Lora',italic:true,fill:CREAM})}
}
function wrongHall(k){
  const zoom=k.keys([[19,1],[22.5,1],[23.5,1.7],[27,1.75]]),x=k.keys([[19,640],[22.5,640],[23.5,830],[27,830]]),y=k.keys([[19,360],[22.5,360],[23.5,280],[27,280]]);
  k.cam({x,y,zoom},()=>{
    place(k,'set.neon-city-night');
    place(k,'prop.neon-sign',330,190,{text:'ARCADE DOME',h:90,color:TEAL});
    k.rect(940,250,22,460,'#6b5a7a');
    [['HALL B: WOOL EXPO',250,TEAL,-1],['HALL 8: PRO GAMING',350,GOLD,1]].forEach(([label,py,c,d])=>{k.poly([[720,py-40],[1100,py-40],[1100+(d>0?50:0),py],[1100,py+40],[720,py+40],[720-(d<0?50:0),py]],c,{stroke:INK,width:6});k.text(label,910,py+12,{size:34,font:'Anton',weight:400,fill:INK,max:360})});
    nana(k,k.tween(19,22.5,-80,520,'linear'),700,1.15,{motion:k.t<22.5?'walk':'think'});
    place(k,'prop.tool-bag',k.tween(19,22.5,-20,580,'linear'),640,{scale:.6});
  });
}
function signIn(k){
  place(k,'set.launch-auditorium',640,720,{screen:[['PIXEL BRAWL',88,TEAL],['WORLD FINAL',70,CREAM],['PRIZE: 500,000 BUTTONS',40,GOLD]]});
  k.actor('r',1140,700,1.3,{motion:k.t<31.5?'present':'point-left'});
  nana(k,150,700,1.3,{motion:'auto'});
  place(k,'prop.clipboard',1078,470,{scale:1.1});
  place(k,'prop.stamped-form',320,480,{scale:1});
}
function coaches(k){
  k.cam({zoom:mix(1,1.07,k.p(36,47,'linear'))},()=>{
    place(k,'set.backstage');
    k.actor('m',250,705,1.4,{motion:k.t<40.5?'point':'nod',emotion:'confident'});
    k.actor('k',1040,705,1.4,{motion:k.t<40.5?'nervous':'celebrate',from:40.5,emotion:'excited'});
    nana(k,650,705,1.35,{headset:k.t>43,motion:k.t>43?'think':'auto',from:43});
    if(k.t<43)place(k,'prop.headphones',k.tween(42,43,330,650,'inOut'),k.tween(42,43,430,260,'inOut'));
    place(k,'prop.banknote',1120,400,{scale:1.8,rot:Math.sin(k.t*6)*12});
  });
}
function versus(k){
  const side=(c,draw)=>k2=>{k2.bg(c);k2.rays(640,330,'#ffffff18',{count:18});draw(k2)};
  asset('shot.versus-split').run(k,{start:47,names:['',''],color:CREAM,
    left:side('#35147a',k2=>{k2.actor('v',640,1060,2.3,{motion:'arms-folded',emotion:'confident'});wear(k2,640,1060,2.3,'headset')}),
    right:side('#a82c52',k2=>nana(k2,640,1060,2.3,{headset:true,emotion:'warm'}))});
  if(k.t>47.4)[['VOIDREAPER',290],['NANA CLUTCH',970]].forEach(([name,x])=>k.text(name,x,112,{size:56,font:'Anton',weight:400,fill:CREAM,stroke:INK,width:10}));
}
const round1=[[59,0],[63,1],[66.5,2],[76,3],[78,4]].reduce((a,[t,i])=>(a[i]=t,a),[]);
function match(k){
  skyfort(k,round1);
  hud(k,k.keys([[56,0],[59,1200],[63,4800],[66.5,9900],[76,22000],[79,48000]],'out'));
  webcam(k,{emotion:'deadpan'});
  callout(k,58.2,61,'PURL LEFT!',760,470);
  callout(k,62,65,'DROP A STITCH!',760,470,'#2a8f86');
  callout(k,65.6,68,'GARTER THE FLANK!',720,470,'#7a4ac0');
  callout(k,75.2,77.5,'RIB TWO, BOTTOM!',760,470);
  asset('shot.speed-lines').run(k,{start:76,end:76.6,x:980,y:210,color:'#ffffff99'});
}
function casters(k){
  place(k,'set.local-tv-stage');
  k.actor('c',420,700,1.4,{motion:'surprised',emotion:'excited'});
  k.actor('k',880,700,1.4,{motion:'present',emotion:'confident'});
  place(k,'prop.podcast-desk',640,740,{scale:1.05});
  k.rr(470,590,340,135,12,INK,{stroke:TEAL,width:4});k.text('SKYFORT LIVE',640,704,{size:32,font:'Anton',weight:400,fill:CREAM});
  place(k,'prop.gold-mic',480,575,{scale:1.3});place(k,'prop.gold-mic',800,575,{scale:1.3});
}
function translation(k){
  asset('shot.blueprint-plan').run(k,{start:71,title:"KYLE'S TRANSLATION GUIDE",walls:[[[130,140],[1150,140],[1150,560],[130,560],[130,140]],[[640,140],[640,560]]],
    rooms:[['PURL = GO ROUND',385,215],['STITCH = DUCK',385,285],['CAST OFF = END IT',895,215],['TEA = PAUSE',895,285]],
    routes:[[[[240,520],[520,330],[760,500],[1040,330]],'A',WOOL,1,2]]});
  ball(k,k.tween(72,75,240,1040,'inOut'),520,28,WOOL,k.t*300);
}
function confiscated(k){
  place(k,'set.launch-auditorium',640,720,{screen:[['RULE 9:',80,GOLD],['NO POINTY THINGS',58,CREAM],['AT THE DESK',58,CREAM]]});
  k.actor('r',1110,700,1.35,{motion:'hold-low'});
  nana(k,170,700,1.35,{headset:true,motion:k.t<85?'surprised':'deadpan',from:80,emotion:'shy'});
  const u=k.p(81,82.2,'inOut');place(k,'prop.knitting-red',mix(190,1090,u),mix(470,450,u)-Math.sin(u*Math.PI)*120,{rot:u*360});
  k.grade('cold',.7);
}
function losing(k){
  skyfort(k,[],{hero:[220+Math.sin(k.t*9)*8,490]});
  hud(k,k.tween(86,94,48000,300,'linear'));
  webcam(k,{emotion:'shy',motion:'deadpan'});
  k.rr(420,150,520,70,14,'#3a0b18dd');k.text('VOIDREAPER TAKES THE LEAD',680,198,{size:34,font:'Anton',weight:400,fill:'#ff8fa0',max:490});
  k.grade('bleach',.8);
}
function breadsticks(k){
  place(k,'set.backstage');
  const close=k.t>=99;
  k.cam(close?{x:640,y:360,zoom:mix(1.25,1.35,k.p(99,103,'linear'))}:{},()=>{
    k.actor('m',close?300:420,710,1.45,{motion:'present',emotion:'triumphant'});
    nana(k,close?750:880,710,1.45,{headset:true,motion:k.t>99?'celebrate':'deadpan',from:99});
    const x=close?k.tween(99,99.8,430,750,'inOut'):540;
    for(const d of [-1,1])k.layer({x,y:420,rot:d*(close?38:8)+d*4},()=>{k.rr(-9,-110,18,220,9,'#d99a4e',{stroke:INK,width:4});for(let i=-80;i<90;i+=34)k.circle(d*2,i,3,CREAM)});
  });
  if(k.t>=100.2){k.rr(920,150,300,70,35,GOLD,{stroke:INK,width:5});k.text('SIZE NINE',1070,198,{size:40,font:'Anton',weight:400,fill:INK})}
}
// The showstopper: a multiplane orbit while one strand ties up the whole team.
function castOff(k){
  const t=k.t,u=k.p(103,113,'inOut'),done=k.p(112,113.5,'back');
  const spots=[[250,330],[470,230],[680,370],[900,240],[1090,350]];
  k.stage3d({x:640+Math.sin(u*Math.PI*2)*170,y:360-Math.sin(u*Math.PI)*60,z:k.keys([[103,0],[109,260],[113,120],[118,200]]),roll:Math.sin(u*Math.PI*2)*5},[
    {z:1900,draw:()=>k.layer({x:640,y:360,scale:2.6},()=>k.layer({x:-640,y:-360},()=>{place(k,'set.hype-stripes');k.rays(640,360,'#3ed6c522',{count:20,speed:.08})}))},
    {z:1300,draw:()=>{for(let i=0;i<14;i++)ball(k,rnd(i,1)*1700-200,rnd(i,2)*700+Math.sin(t*2+i)*30,18+rnd(i,3)*26,[WOOL,TEAL,GOLD][i%3],t*80+i*50)}},
    {z:1000,draw:()=>{
      spots.forEach(([x,y],i)=>sprite(k,mix(x,640+(i-2)*78,done),mix(y+Math.sin(t*3+i)*20,330+(i%2)*40,done),VOID,{s:1.5,knit:k.p(105+i*1.4,106+i*1.4)}));
      yarn(k,[[140,640],...spots.map(([x,y],i)=>[mix(x,640+(i-2)*78,done),mix(y,330+(i%2)*40,done)]),[1180,620],[140,640]],k.p(103.5,112,'inOut'),{width:11});
    }},
    {z:760,draw:()=>{nana(k,330,1000,1.9,{headset:true,motion:'point',emotion:'confident',from:103});for(const d of [-1,1])k.layer({x:420,y:580,rot:d*32+Math.sin(t*16)*d*14},()=>k.rr(-8,-130,16,200,8,'#d99a4e',{stroke:INK,width:4}))}}
  ]);
  asset('shot.speed-lines').run(k,{start:103,end:105,x:640,y:330,color:'#ffffff66'});
  callout(k,105,108,'KNIT ONE!',980,140,'#2a8f86');
  callout(k,108.2,111,'PURL TWO!',320,140,'#7a4ac0');
  callout(k,112,117,'CAST OFF!',640,150);
  if(t>113.5){k.rr(360,500,560,62,12,INK);k.text('ENEMY TEAM: NOW ONE CARDIGAN',640,543,{size:32,font:'Anton',weight:400,fill:GOLD,max:530})}
}
function victory(k){
  place(k,'set.glory-rays');
  asset('shot.fireworks').run(k,{start:118,sky:null,count:14});
  trophy(k,900,610,1.25,{wool:k.p(123,126,'linear')*1.2});
  nana(k,440,705,1.45,{headset:k.t<123,motion:k.t<123?'celebrate':'present',from:k.t<123?118:123,emotion:'triumphant'});
  k.actor('m',150,700,1.05,{motion:'celebrate',from:118});k.actor('k',1140,700,1.05,{motion:'dance',from:118});
  asset('shot.confetti-rain').run(k,{start:118,count:110});
  if(k.t<123){k.rr(330,66,620,86,16,INK);k.text('WORLD CHAMPION',640,128,{size:58,font:'Anton',weight:400,fill:GOLD})}
}
function lesson(k){
  place(k,'set.homecoming-cottage');
  k.actor('v',450,690,1.3,{motion:'hold-low',emotion:'nervous'});
  place(k,'prop.knitting-red',450,480,{scale:1.3,rot:Math.sin(k.t*5)*14});
  nana(k,800,690,1.3,{motion:'nod'});
  place(k,'prop.tea-table',1070,690,{scale:1.2});place(k,'prop.teacup',1070,492);
  yarn(k,[[450,450],[380,640],[560,560],[300,500],[520,400],[420,600],[640,660]],1,{width:4,wobble:20});
  k.rr(40,66,330,50,10,'#000000bb');k.text('ONE WEEK LATER',205,101,{size:28,font:'Anton',weight:400,fill:CREAM});
}
function credits(k){
  k.bg('#1b1430');
  for(let i=0;i<12;i++)ball(k,(i*137+k.t*70)%1420-70,650+Math.sin(k.t*3+i)*14,30,[WOOL,TEAL,GOLD,VOID][i%4],k.t*130);
  asset('shot.card-credits').run(k,{start:134,hold:2,y:300,color:CREAM,rows:["NANA'S CLUTCH",'No needles were harmed','Approved by the Wool Expo']});
  if(k.t>=140){k.rect(0,0,1280,590,'#1b1430');stitched(k,'THE END',640,300,140,GOLD);k.text('Nana is still looking for Hall B.',640,420,{size:36,font:'Lora',italic:true,fill:CREAM})}
}

const shots=[[0,coldOpen],[4,dabber],[8,meetNana],[13,title],[19,wrongHall],[27,signIn],[36,coaches],[47,versus],[56,match],[68,casters],[71,translation],[75,match],[80,confiscated],[86,losing],[94,breadsticks],[103,castOff],[118,victory],[127,lesson],[134,credits]];
export const shotStarts=shots.map(([t])=>t);

export default defineFilm({
  id:'grandma-esports-pro',title:"NANA'S CLUTCH",tagline:'She came for the wool. She stayed for the win.',seconds:144,
  cast:{
    n:who('grandma','Nana'),m:who('matthew-hoodie','Matthew'),k:who('kyle-hoodie','Kyle'),
    v:who('bex','Voidreaper'),r:who('sentry','Referee'),c:who('tv-host','Caster')
  },
  lines:[
    {from:1.6,to:3.9,who:'n',text:'Got it.'},
    {from:9.6,to:12.8,who:null,text:'She had never lost. She had never plugged in.'},
    {from:23.4,to:26.8,who:'n',text:'Hall B. Wool Expo. Lovely.'},
    {from:27.8,to:31.2,who:'r',text:'Solo entrant? You are in seat five.'},
    {from:32,to:35.6,who:'n',text:'Seat five. Is there a tea urn?'},
    {from:36.4,to:40.2,who:'m',text:'I have a plan. We are her coaches now.'},
    {from:40.5,to:43.8,who:'k',text:'Better. I bet the snack money on her.'},
    {from:44,to:46.9,who:'n',text:'Which end takes the wool?'},
    {from:48.4,to:51.6,who:'v',text:'Log off, grandma.'},
    {from:52,to:55.6,who:'n',text:'Sweetheart, I never logged on.'},
    {from:68.1,to:70.9,who:'c',text:'What is she even saying?!'},
    {from:71.2,to:74.8,who:'k',text:'Relax. I made a chart.'},
    {from:82.5,to:85.8,who:'r',text:'Needles are confiscated.'},
    {from:87,to:90.4,who:'n',text:'Without them I am just old.'},
    {from:90.8,to:93.8,who:'v',text:'Finally. It is over.'},
    {from:95,to:98.6,who:'m',text:'I have found breadsticks.'},
    {from:100,to:102.8,who:'n',text:'Oh, you clever boy.'},
    {from:113.8,to:117.6,who:'v',text:'It is... actually very warm.'},
    {from:119,to:122.6,who:'c',text:'Nana Clutch wins by one sleeve!'},
    {from:123.2,to:126.8,who:'n',text:'What a lovely wool bowl.'},
    {from:127.6,to:130.4,who:'v',text:'Is there a ranked mode?'},
    {from:130.8,to:133.8,who:'n',text:'Knit two, purl two, love.'}
  ],
  draw(k){
    const t=k.t;let shot=shots[0][1];for(const [from,fn] of shots)if(t>=from)shot=fn;
    k.captionStyle={accent:t>=47&&t<127?TEAL:GOLD,bg:'#1b1430dd',fill:CREAM};
    shot(k);
    for(const at of [13,19,56,103,127])k.wipe(at,{type:'bars',colors:[WOOL,CREAM,TEAL],dur:.5});
    k.fade(0,.4);
    disclosure(k);
  },
  sound(s){
    const tune=(id,from,to,gain=.4)=>s.music(asset('music.'+id).tune,{from,to,gain,fadeIn:.1,fadeOut:.2});
    const cue=(id,at,o)=>asset('sound.'+id).cue(s,at,o);
    s.bed('amb_banquet_hall',0,13,.3);tune('jingle-oompah',0,13,.3);
    for(const at of [4.5,5,5.4,5.7,5.95])s.q('impact_slap',at,{gain:.45,rate:1.5});s.q('gameshow_correct',6.1,{gain:.4});
    for(let t=8.5;t<12.8;t+=.5)s.q('camera_click',t,{gain:.12,rate:1.8});
    tune('epic-triumph',13,19,.5);cue('product-reveal',13.2);
    s.bed('amb_outdoor_street',19,27,.35);tune('caper-marimba',19,27,.35);s.q('commercial_pop',23.4,{gain:.6});
    s.bed('amb_arena_crowd',27,80,.22);tune('gameshow-thinking',27,47,.35);
    s.q('paper_rustle',28,{gain:.4});cue('rimshot-button',35.3,{gain:.7});s.q('light_switch',43,{gain:.6});
    tune('gameshow-villain',47,56,.45);s.q('impact_boom',47.4,{gain:.6});s.q('crowd_oooh',55.6,{gain:.5});
    tune('chiptune-chase',56,68,.4);
    for(const at of [59,63,66.5,76,78]){s.q('whoosh_fast',at-.35,{gain:.4});s.q('commercial_pop',at,{gain:.6});s.q('gameshow_correct',at+.05,{gain:.3})}
    for(let t=56.5;t<68;t+=1.5)s.q('keyboard_typing',t,{gain:.18,to:t+1});
    s.q('crowd_gasp',68,{gain:.5});tune('caper-marimba',68,75,.35);s.q('paper_rustle',71,{gain:.5});
    tune('chiptune-chase',75,80,.4);cue('record-scratch-stop',79.9,{gain:.7});
    s.q('whistle_blow',80.2,{gain:.35});s.q('whoosh_slow',81,{gain:.4});
    tune('sad-bells',81,94,.45);s.bed('wind_breeze',80,94,.18);s.q('music_sad_trombone',92.5,{gain:.35});s.q('crowd_groan',86.2,{gain:.35});
    s.bed('amb_studio_room',94,103,.5);s.q('riser_short',98,{gain:.4});cue('product-reveal',99.8);s.q('glass_clink',100.2,{gain:.5});
    tune('epic-battle',103,113,.55);s.bed('amb_arena_crowd',103,127,.25);
    for(const at of [105,106.4,107.8,109.2,110.6]){s.q('whoosh_fast',at,{gain:.5});s.q('impact_thud',at+.3,{gain:.35})}
    cue('drum-roll-reveal',110.6,{gain:.6});s.q('impact_boom',112,{gain:.8});tune('epic-triumph',113,127,.45);
    cue('celebration-fireworks',118);cue('crowd-ovation',118.4,{gain:.6});s.q('commercial_sparkle',123.4,{gain:.5});
    tune('warm-resolution',127,144,.45);s.bed('amb_studio_room',127,144,.2);s.q('cup_set_down',128,{gain:.4});s.q('commercial_jingle_sting',140,{gain:.45});
  }
});
