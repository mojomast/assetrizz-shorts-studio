// ORBITAL DMV: an Earthling, a hover-licence and a ticket dispenser. Original fiction.
import {defineFilm,ease,clamp,mix} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import {ticket,dispenser,ticketStorm,glyphChart,licenceCard} from './orbital-dmv-art.mjs';

const shot=(k,id,opts)=>asset('shot.'+id).run(k,opts);
const tune=id=>asset('music.'+id).tune;
const cue=(s,id,at,opts)=>asset('sound.'+id).cue(s,at,opts);
const person=(id,name)=>({...asset('character.'+id),...(name?{name}:{})});

export const DISCLOSURE='FICTION · SYNTHETIC';
const INK='#17202e',CREAM='#fff4d0',ORANGE='#ff9a4a',MINT='#7fffd4';

// ---- shared staging ----
function sign(k,text,x,y,{size=40,w,fill='#101a26',ink=CREAM,stroke=ORANGE}={}){
  const width=w??k.measure(text,{size,font:'Anton',weight:400})+56;
  k.rr(x-width/2,y-size,width,size*1.55,12,fill,{stroke,width:5});
  k.text(text,x,y+size*.14,{size,font:'Anton',weight:400,fill:ink,max:width-30});
}
function serving(k,num,x,y,scale=1){
  k.layer({x,y,scale},()=>{
    k.rr(-170,-66,340,150,16,'#0b121c',{stroke:'#8fa3bf',width:6});
    k.text('NOW SERVING',0,-28,{size:30,weight:800,fill:MINT});
    k.text(num,0,58,{size:82,font:'Courier 10 Pitch',fill:'#ff8a6a'});
  });
}
// Window Four: the clerk behind the counter. Feet of the counter at y.
function booth(k,x,y,{scale=1,motion='auto',emotion='impatient',from=0,shutter=0}={}){
  k.layer({x,y,scale},()=>{
    k.rr(-270,-560,540,430,20,'#22324e',{stroke:'#8fa3bf',width:8});
    k.actor('c',0,150,1.6,{motion,emotion,from,shadow:false});
    if(shutter>0)k.layer({clip:[-262,-552,524,414]},()=>{
      const h=414*shutter;k.rect(-262,-552,524,h,'#7b879c');
      for(let i=0;i<h;i+=34)k.rect(-262,-552+i,524,5,'#525d72');
    });
    sign(k,'WINDOW 4',0,-566,{size:36});
  });
  place(k,'prop.service-counter',x,y,{scale:scale*.92});
}
const lobby=(k,opts={})=>place(k,'set.space-station-module',640,720,{plants:false,...opts});
function queue(k,y=650,s=.62){
  k.actor('g',1010,y,s,{motion:'impatient',emotion:'impatient',gaze:'left'});
  k.actor('r',1110,y+4,s,{motion:'auto',gaze:'left'});
  k.actor('s',1195,y+10,s*.94,{motion:'arms-folded',emotion:'deadpan',gaze:'left'});
}

// ---- 1. cold open (0-4.6) ----
function coldOpen(k){
  const t=k.t;
  k.stage3d({x:640,y:360,z:ease.inOut(t/4.6)*120,focus:1000,aperture:26},[
    {z:1900,draw:k=>k.layer({x:640,y:360,scale:2.1},()=>k.layer({x:-640,y:-360},()=>lobby(k)))},
    {z:1000,draw:k=>{
      k.actor('m',330,1300,2.7,{motion:t>2?'surprised':'nervous',from:t>2?2:0,emotion:'nervous',gaze:'right'});
      dispenser(k,850,850,{scale:1.55,out:k.p(.4,1.6,'back'),num:'9,999,999'});
    }}
  ]);
  serving(k,'000,004',1060,170,.82);
}
// ---- 2. the station and the title (4.6-12.5) ----
function exterior(k){
  const u=k.t-4.6;
  k.cam({zoom:1.04+u*.02},()=>{
    place(k,'set.orbital-exterior',640,720);
    place(k,'prop.space-ship',mix(-300,760,ease.out(clamp(u/2.6))),250+Math.sin(k.t*3)*9,{scale:.55,lit:true});
    place(k,'prop.flying-saucer',mix(1500,1080,ease.out(clamp(u/3))),150,{scale:.5});
    sign(k,'ORBITAL DEPT. OF MOVING VEHICLES',640,590,{size:38});
  });
}
function title(k){
  shot(k,'retro-title',{start:7.4,small:'THE QUEUE IS LONG AT THE',big:'ORBITAL DMV',sub:'A RIZZTV ORIGINAL'});
  dispenser(k,150,720,{scale:.6,out:k.p(9,10,'back'),num:'1'});
  place(k,'prop.flying-saucer',1140+Math.sin(k.t*2)*20,660,{scale:.55});
}
// ---- 3. the waiting room (12.5-21) ----
function waitingRoom(k){
  const u=k.t-12.5;
  k.stage3d({x:mix(560,700,ease.inOut(u/8.5)),y:360,z:u*9},[
    {z:1500,draw:k=>k.layer({x:640,y:360,scale:1.6},()=>k.layer({x:-640,y:-360},()=>lobby(k)))},
    {z:1100,draw:k=>{serving(k,'000,004',640,190);place(k,'prop.waiting-bench',1060,640,{scale:.75});queue(k)}},
    {z:1000,draw:k=>{
      dispenser(k,230,690,{scale:.8});
      const x=mix(200,460,ease.out(clamp(u/2.4)));
      k.actor('m',x,700,.95,{motion:u<2.4?'walk':'nervous',from:u<2.4?12.5:14.9,emotion:'nervous'});
      k.actor('k',x+mix(-90,210,ease.out(clamp(u/3))),705,.95,{motion:u<3?'walk':'big-wave',from:u<3?12.5:15.5,emotion:'excited'});
    }},
    {z:720,draw:k=>ticket(k,940,540+Math.sin(k.t*2)*12,{num:'6',scale:1.1,rot:12}),blur:5}
  ]);
}
// ---- 4. introductions (21-27) ----
function introductions(k){
  const second=k.t>=24;
  if(!second){
    k.atTime(21,k=>{lobby(k);k.actor('m',430,1150,2.2,{motion:'nervous',emotion:'nervous'})});
    shot(k,'character-card',{start:21.1,name:'MATTHEW',role:'Earthling. Parks by ear.',side:'right'});
  }else{
    k.atTime(24,k=>{lobby(k,{alarm:false});k.actor('k',850,1150,2.2,{motion:'triumphant',from:23,emotion:'excited',flip:true})});
    shot(k,'character-card',{start:24.1,name:'KYLE',role:'Moral support. Allegedly.',side:'left',color:'#2f8f86'});
  }
}
// ---- 5. window four (27-41) ----
function windowFour(k){
  const t=k.t;
  if(t<31.5){
    lobby(k);
    booth(k,840,690,{motion:t>29.6?'point-left':'auto',from:29.6});
    k.actor('m',290,720,1.12,{motion:'present',from:27.4,emotion:'nervous',gaze:'right'});
  }else if(t<34.5){
    k.cam({zoom:1.02+(t-31.5)*.025},()=>{
      lobby(k);
      k.actor('m',520,1330,3,{motion:'hold-low',emotion:'nervous'});
      ticket(k,900,400,{num:'9,999,999',scale:2.7,rot:-8+Math.sin(t*3)*3});
    });
  }else if(t<38){
    k.stage3d({...k.vertigo(ease.inOut((t-34.5)/3),{from:1000,to:560}),x:640,y:360},[
      {z:1800,draw:k=>k.layer({x:640,y:360,scale:3},()=>k.layer({x:-640,y:-360},()=>lobby(k)))},
      {z:1000,draw:k=>booth(k,640,790,{scale:1.2,motion:'skeptical',emotion:'deadpan',from:34.5})}
    ]);
    serving(k,'000,004',1090,160,.82);
  }else{
    lobby(k);
    booth(k,840,690,{shutter:ease.bounce(clamp((t-38.8)/.7)),motion:'deadpan',emotion:'deadpan'});
    k.actor('m',290,720,1.12,{motion:t>39?'surprised':'nervous',from:t>39?39:38,emotion:'nervous',gaze:'right'});
    if(t>=39.5)sign(k,'LUNCH: BACK IN 11 YEARS',840,420,{size:36,fill:CREAM,ink:'#a8262a',stroke:INK});
  }
}
// ---- 6. vision test (41.5-51) ----
function visionTest(k){
  const t=k.t,reply=t>=46.6;
  k.bg(k.lin(0,0,0,720,'#3a2a5a','#171129'));
  if(!reply){
    k.cam({zoom:1.02+(t-41.5)*.012},()=>{
      glyphChart(k,900,320,{scale:1.05});
      k.rect(640,490+(t>43?0:-200),520,8,'#ff5a4a',{alpha:t>43?.9:0});
      k.actor('m',330,1150,2.2,{motion:'think',emotion:'nervous',gaze:'right'});
    });
    sign(k,'VISION TEST',300,110,{size:44});
  }else{
    lobby(k);
    k.actor('c',640,1300,2.9,{motion:t>48.8?'deadpan':'nod',from:t>48.8?48.8:46.6,emotion:'deadpan'});
    shot(k,'comic-balloon',{start:46.7,end:50.6,text:'CORRECT.',x:1010,y:190,tail:[790,300],size:58});
  }
}
// ---- 7. the wait (51-62) ----
function theWait(k){
  const t=k.t,u=t-51;
  place(k,'set.station-cupola',640,720);
  k.rect(0,0,1280,720,'#0a1020',{alpha:.25});
  place(k,'prop.waiting-bench',560,680,{scale:1.25});
  k.actor('m',260,690,1,{motion:t<56?'auto':'skeptical',from:t<56?0:56,emotion:'exhausted'});
  k.actor('k',720,690,1,{motion:t<56?'typing':'present',from:t<56?51:56,emotion:'excited'});
  for(let i=0;i<Math.min(30,Math.floor(u*4));i++)ticket(k,860+k.rnd(i,1)*190,690-k.rnd(i,2)*70,{num:String(i+10),scale:.55,rot:(k.rnd(i,3)-.5)*70});
  dispenser(k,1170,700,{scale:.62});
  shot(k,'loop-counter',{label:'ORBIT',steps:[[51,1],[52.4,7],[53.8,42],[55.2,311]],x:40,y:70});
  shot(k,'thought-bubble',{start:52,end:56,x:490,y:165,from:[300,340],text:'home',inner:k=>{
    k.circle(0,0,70,'#4a9ad8',{stroke:INK,width:5});k.ellipse(-20,-14,30,20,'#6cc070');k.ellipse(24,24,26,16,'#6cc070');
    place(k,'prop.flying-saucer',mix(-150,120,clamp((k.t-52)/4)),-40,{scale:.3});
  }});
}
// ---- 8. the standoff (62-68) ----
function standoff(k){
  const close=(id,motion,emotion)=>k=>{lobby(k);k.actor(id,640,1200,2.4,{motion,emotion,gaze:'camera'})};
  shot(k,'triple-standoff',{start:62,hits:[0,.7,1.4],color:ORANGE,panels:[
    close('k','shy','confident'),
    k=>{lobby(k);dispenser(k,640,900,{scale:1.8,out:.4,num:'5'})},
    close('c','arms-folded','angry')
  ]});
}
// ---- 9. the kick (68-71) ----
function kick(k){
  const u=k.t-68,hit=u>=1;
  k.cam({zoom:1.04,shake:hit?14*(1-clamp((u-1)/1.2)):0},()=>{
    lobby(k,{alarm:hit});
    dispenser(k,790,700,{scale:1.25,jam:hit?1:0,rot:hit?8:0});
    k.actor('k',mix(120,570,ease.in(clamp(u))),710,1.2,{motion:hit?'celebrate':'haul',from:hit?69:68,emotion:'excited',rot:hit?0:u*10});
  });
  if(!hit)shot(k,'speed-lines',{start:68,end:69,x:790,y:420,mode:'radial'});
  shot(k,'cartoon-boom',{start:69,x:790,y:330,size:.85,word:'SPROING'});
  shot(k,'spark-shower',{start:69,x:790,y:300,dur:2,rate:4});
}
// ---- 10. the flood, then time stops (71-85) ----
const floodPlanes=[
  {z:1500,draw:k=>k.layer({x:640,y:360,scale:1.9},()=>k.layer({x:-640,y:-360},()=>lobby(k,{alarm:true})))},
  {z:1200,draw:k=>{booth(k,220,640,{scale:.7,motion:'surprised',emotion:'angry',from:71});queue(k,660,.62)}},
  {z:1000,draw:k=>{
    dispenser(k,660,700,{scale:.95,jam:1});
    k.actor('m',440,710,1.05,{motion:'flail',from:71,emotion:'nervous'});
    k.actor('k',880,710,1.05,{motion:'triumphant',from:71,emotion:'excited'});
    ticketStorm(k,{start:71,x:660,y:420,count:120});
  }},
  {z:620,draw:k=>{for(let i=0;i<9;i++)ticket(k,-60+i*175+Math.sin(k.t+i)*30,(k.rnd(i,4)*800+(k.t-71)*170)%860-60,{num:String(5000+i),scale:.85,rot:k.t*40+i*50})},blur:4}
];
function flood(k){
  const u=k.t-71;
  k.stage3d({x:640,y:360,z:u*18,shake:6*(1-clamp(u/3))},floodPlanes);
  sign(k,'PLEASE TAKE ONE TICKET',640,110,{size:44,fill:'#a8262a'});
}
function frozen(k){
  shot(k,'bullet-time',{start:76,freeze:74.2,planes:floodPlanes,aperture:8,bars:true,
    moves:[[0,[640,360,0,0]],[3,[470,340,260,-4]],[6,[820,330,250,4]],[9,[640,360,0,0]]],
    notes:[
      {text:'MATTHEW: REGRET',x:440,y:330,z:1000,from:.6,to:3.8,side:-1},
      {text:'KYLE: PRIDE',x:880,y:330,z:1000,from:4.2,to:7.4,side:1},
      {text:'TICKETS: ALL OF THEM',x:660,y:420,z:1000,from:7.2,to:9,side:1}
    ]});
}
// ---- 11. the supervisor (85-101) ----
function drift(k,n=90){for(let i=0;i<n;i++)ticket(k,k.rnd(i,11)*1340-30,730-k.rnd(i,12)**2*190,{num:String(5+i),scale:.7+k.rnd(i,13)*.3,rot:(k.rnd(i,14)-.5)*80})}
function supervisor(k){
  const t=k.t;
  if(t<89){
    lobby(k);
    k.actor('m',430,700,.85,{motion:'shy',emotion:'nervous'});
    k.actor('k',640,700,.85,{motion:'big-wave',from:85,emotion:'excited'});
    k.actor('s',mix(1320,940,ease.out(clamp((t-85)/2))),700,.95,{motion:t<87?'walk':'arms-folded',from:t<87?85:87,emotion:'angry',gaze:'left'});
    dispenser(k,180,700,{scale:.65,jam:1});
    drift(k);
    shot(k,'cctv-overlay',{start:85,name:'LOBBY CAM 3',night:false});
  }else if(t<93){
    lobby(k);
    k.actor('s',640,1280,2.8,{motion:'point',from:89,emotion:'angry'});
    drift(k,30);
  }else{
    lobby(k);
    const next=t>=97;
    k.actor('s',1010,710,1.15,{motion:next?'nod':'deadpan',from:next?97:93,emotion:'deadpan',gaze:'left'});
    k.actor('k',590,710,1.15,{motion:'carry',from:93,emotion:'excited'});
    for(let i=0;i<34;i++)ticket(k,490+k.rnd(i,21)*200,400+k.rnd(i,22)*150,{num:String(i+5),scale:.55,rot:(k.rnd(i,23)-.5)*90});
    k.actor('m',240,710,1.15,{motion:next?'point-left':'think',from:next?98:93,emotion:next?'nervous':'suspicious',gaze:'right',flip:next});
    drift(k);
    if(t<97)sign(k,'RULE 8: MOST TICKETS GOES NEXT',640,140,{size:44});
  }
}
// ---- 12. the photograph (101-108.5) ----
function photo(k){
  const t=k.t,u=t-101,sneeze=t>=105.6;
  k.bg(k.lin(0,0,0,720,'#e58a5a','#b8553a'));
  k.cam({zoom:sneeze&&t<106.6?1.14:1+u*.008,shake:sneeze&&t<106.4?18:0},()=>{
    k.actor('m',640,1290,2.8,{motion:sneeze?'surprised':'nervous',from:sneeze?105.6:101,emotion:sneeze?'angry':'nervous',rot:sneeze&&t<107?9:0});
  });
  k.line([[110,720],[165,440],[225,720]],INK,14);k.rr(70,330,190,120,18,'#2a3346',{stroke:INK,width:6});k.circle(165,390,42,'#0b121c',{stroke:'#8fa3bf',width:8});
  if(t<103.5)sign(k,'DO NOT BLINK',1040,150,{size:52});
  else if(sneeze)sign(k,'CLICK',1040,180,{size:92,fill:CREAM,ink:INK});
  if(t>=105.6&&t<106)k.rect(0,0,1280,720,'#ffffff',{alpha:1-(t-105.6)/.4});
}
// ---- 13. the licence (108.5-118) ----
function licence(k){
  const u=k.t-108.5;
  place(k,'set.nebula-space',640,720);
  k.rays(640,360,'#ffd98a22',{speed:.02,count:18});
  k.layer({x:640,y:330,scale:ease.back(clamp(u/.6))*(1+u*.006),rot:-3+Math.sin(k.t)*1},()=>k.layer({x:-450,y:-240},()=>licenceCard(k,k=>
    k.atTime(105.8,k=>k.actor('m',40,765,1.75,{motion:'surprised',from:105.6,emotion:'angry',rot:8,shadow:false})))));
  shot(k,'confetti-rain',{start:108.8,count:60});
}
// ---- 14. the next ticket (118-124.5) ----
function renewal(k){
  const t=k.t;
  if(t<121){
    lobby(k);
    booth(k,840,690,{motion:'present',emotion:'deadpan',from:118});
    k.actor('m',290,720,1.12,{motion:'surprised',from:118,emotion:'angry',gaze:'right'});
    drift(k,40);
  }else{
    k.cam({zoom:1+(t-121)*.03},()=>{
      lobby(k);
      dispenser(k,840,880,{scale:1.65,out:k.p(121.2,122.4,'back'),num:'10,000,000'});
      k.actor('m',330,1300,2.7,{motion:'deadpan',from:121,emotion:'deadpan',gaze:'right'});
    });
  }
}
// ---- 15. the end (124.5-132) ----
function ending(k){
  if(k.t<127.5){
    shot(k,'end-iris',{start:124.5,x:850,y:380,title:'THE END',sub:'Now serving: five.',close:1.2,scene:k=>{
      lobby(k);serving(k,'000,005',850,190);
      k.actor('m',330,710,1.1,{motion:'deadpan',from:124.5,emotion:'deadpan'});
      dispenser(k,850,700,{scale:1,out:1,num:'10,000,000'});
    }});
  }else shot(k,'parade-credits',{start:127.5,dur:4.5,rows:['ORBITAL DMV','Nervous Earthling ........ Matthew','Worse Plan ........ Kyle','Window Four ........ Clerk Vrr','No tickets were honoured.'],
    walker:k=>dispenser(k,0,0,{scale:.34,out:1,num:'11'})});
}

const SHOTS=[[0,coldOpen],[4.6,exterior],[7.4,title],[12.5,waitingRoom],[21,introductions],[27,windowFour],[41.5,visionTest],[51,theWait],[62,standoff],[68,kick],[71,flood],[76,frozen],[85,supervisor],[101,photo],[108.5,licence],[118,renewal],[124.5,ending]];

export default defineFilm({
  id:'orbital-dmv',title:'ORBITAL DMV',tagline:'Please take a ticket. Please take only one.',seconds:132,
  editorial:{mode:'fiction'},
  cast:{
    m:person('matthew-station'),k:person('kyle-station'),
    c:person('cyclops','Clerk Vrr'),s:person('clause-13','Supervisor Hsss'),
    g:person('gary','Zone Two'),r:person('clockwork','Unit 6')
  },
  lines:[
    {from:.5,to:2,who:'m',text:'Nine million?'},
    {from:2.2,to:4.4,who:'m',text:'The sign says four.'},
    {from:13,to:16,who:'m',text:'My hover-licence expires at midnight.'},
    {from:16.4,to:19.4,who:'k',text:'Great news. There are nine midnights.'},
    {from:27.3,to:29.4,who:'m',text:'Hi! I’d like to renew?'},
    {from:29.7,to:31.3,who:'c',text:'Ticket.'},
    {from:31.7,to:34.2,who:'m',text:'I have one! A lovely big one.'},
    {from:34.7,to:36.6,who:'c',text:'We are on four.'},
    {from:37,to:39.3,who:'c',text:'Come back when you’re five.'},
    {from:41.8,to:43.8,who:'c',text:'Read the bottom line.'},
    {from:44.2,to:46.4,who:'m',text:'Is it… “soup”?'},
    {from:48.8,to:50.8,who:'c',text:'Unfortunately.'},
    {from:56,to:58.6,who:'k',text:'I have a worse plan.'},
    {from:59,to:61.2,who:'m',text:'Is it legal?'},
    {from:62.4,to:64.6,who:'k',text:'It’s one little kick.'},
    {from:65,to:67.8,who:'c',text:'Do NOT touch the Dispenser.'},
    {from:72,to:74.6,who:'m',text:'Make it stop printing!'},
    {from:76.5,to:79.5,who:'k',text:'Look how many turns we have!'},
    {from:85.6,to:88.6,who:'s',text:'Who has broken the Dispenser?'},
    {from:89.2,to:90.8,who:'m',text:'Define “broken”.'},
    {from:91,to:92.6,who:'k',text:'Define “who”.'},
    {from:93.6,to:96.8,who:'s',text:'You hold every ticket. You are next.'},
    {from:97.4,to:99.6,who:'m',text:'Could I borrow one?'},
    {from:101.4,to:103.4,who:'c',text:'Photo. Hold still.'},
    {from:103.8,to:105.5,who:'m',text:'Ah… ahh…'},
    {from:106,to:107.6,who:'m',text:'CHOO!'},
    {from:111.5,to:113.6,who:'c',text:'Valid. Congratulations.'},
    {from:114.5,to:117,who:'m',text:'It expires today!'},
    {from:118.3,to:120.8,who:'c',text:'So renew. Take a ticket.'},
    {from:122.6,to:124.4,who:'m',text:'No.'}
  ],
  draw(k){
    let fn=SHOTS[0][1];for(const [at,f] of SHOTS)if(k.t>=at)fn=f;
    fn(k);
    k.wipe(12.5,{type:'iris',color:INK});k.wipe(41.5,{type:'bars',colors:[ORANGE,'#2f8f86']});
    k.wipe(51,{type:'circle',color:INK});k.wipe(101,{type:'slide',color:ORANGE});
    if(k.t>=108.5&&k.t<118)k.captionStyle={accent:MINT};
    const x=k.t>=85&&k.t<89?640:1154;
    k.rr(x-112,14,224,30,6,'#000000c0');
    k.text(DISCLOSURE,x,35,{size:17,weight:800,fill:'#ffffff',max:204,small:true});
  },
  sound(s){
    s.music(tune('muzak-office'),{from:0,to:4.2,gain:.4});
    s.music(tune('jingle-local-organ'),{from:4.6,to:12.5,gain:.5});
    s.music(tune('muzak-office'),{from:12.5,to:41.5,gain:.3});
    s.music(tune('gameshow-thinking'),{from:41.5,to:48.6,gain:.4});
    s.music(tune('limp-uke'),{from:49,to:62,gain:.45});
    s.music(tune('gameshow-villain'),{from:62,to:68,gain:.4});
    s.music(tune('panic-strings'),{from:69.2,to:76,gain:.45});
    s.music(tune('dreamy-float'),{from:76,to:85,gain:.5});
    s.music(tune('gameshow-thinking'),{from:85,to:101,gain:.3});
    s.music(tune('muzak-office'),{from:101,to:105.4,gain:.25});
    s.music(tune('warm-resolution'),{from:108.5,to:118,gain:.45});
    s.music(tune('limp-uke'),{from:118,to:124.5,gain:.35});
    s.music(tune('muzak-office'),{from:124.5,to:132,gain:.45,fadeOut:1});
    s.bed('amb_office',0,132,.12);
    cue(s,'notification-pileup',.2,{count:3});
    s.q('commercial_whoosh_in',4.6,{gain:.5});s.q('station_ident',7.5,{gain:.35});
    for(const at of [21.1,24.1])s.q('commercial_pop',at,{gain:.5});
    cue(s,'stamp-approval',29.4);s.q('impact_metal_clang',38.8,{gain:.5});cue(s,'sitcom-fail',39.6);
    s.q('gameshow_correct',46.7,{gain:.4});
    for(const at of [51,52.4,53.8,55.2])s.q('gameshow_wheel_tick',at,{gain:.6});
    for(const at of [62,62.7,63.4])s.q('impact_boom',at,{gain:.45});
    s.q('riser_short',67.6,{gain:.4});cue(s,'explosion-thud',69);s.q('station_comedy_bumper',69.3,{gain:.3});
    cue(s,'alarm-red-alert',71,{length:4.6});cue(s,'office-fax-incident',72.5);
    cue(s,'record-scratch-stop',76);s.q('reverse_swell',83.6,{gain:.4});s.q('whoosh_fast',85,{gain:.5});
    cue(s,'rimshot-button',92.5);s.q('music_suspense_stab',93.5,{gain:.3});s.q('crowd_gasp',96.2,{gain:.35});
    s.q('riser_short',104,{gain:.3});s.q('camera_click',105.6,{gain:.8});s.q('impact_slap',106,{gain:.5});
    cue(s,'drum-roll-reveal',107.1);s.q('music_fanfare_short',110,{gain:.35});
    s.q('impact_thud',118,{gain:.4});cue(s,'stamp-approval',121);s.q('music_sad_trombone',122.6,{gain:.35});
    s.q('commercial_bumper',127.5,{gain:.35});
  }
});
