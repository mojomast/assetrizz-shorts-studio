// WELCOME BACK: a time-loop thriller in eight-second instalments.
// Kyle remembers every loop. Matthew keeps a RETAKE button on the desk.
import {defineFilm,draw,fx,ease,clamp,mix,rnd} from '../cine.mjs';
import * as NA from '../../shows/nobody-asked/world.mjs';
import * as NA2 from '../../shows/nobody-asked/ep2-art.mjs';
import * as DW from '../../shows/dead-weight/world.mjs';
import * as HL from '../../shows/human-in-the-loop/world.mjs';
import * as CO from '../../shows/carry-on/world.mjs';
import * as CO1 from '../../shows/carry-on/ep1-art.mjs';
import * as SS from '../../substandard-art.mjs';
import * as S2 from '../../substandard-art2.mjs';

const K=NA.cast.k,M=NA.cast.m;
const cast={
  m:M,k:K,kx:{...DW.cast.kx,name:'Kyle'},
  c:{...K,name:'Chair Kyle'},k2:{...K,name:'Kyle (Minutes)'},k3:{...K,name:'Kyle (Loop 3)'},a:{...K,name:'All the Kyles'}
};

const lines=[
  {from:.4,to:2.9,who:'m',text:'Welcome back to Nobody Asked.'},
  {from:3.1,to:5.1,who:'m',text:"I'm Matthew. That's Kyle."},
  {from:5.3,to:7.2,who:'k',text:'Great to be here!'},
  {from:9.7,to:11.9,who:'m',text:'Welcome back to Nobody Asked.'},
  {from:12.1,to:13.6,who:'k',text:'We just did that.'},
  {from:13.7,to:15.3,who:'k',text:'Matt. MATT.'},
  {from:20.5,to:22,who:'m',text:'Welcome back...'},
  {from:22.1,to:23.6,who:'k',text:'THE DOOR.'},
  {from:25.6,to:27.6,who:'m',text:'...to Nobody Asked.'},
  {from:28.8,to:30.8,who:'k',text:'No sign, no show.'},
  {from:32.2,to:34.6,who:'m',text:'Welcome back to Nobody Asked.'},
  {from:35.8,to:38,who:'m',text:'Welcome back.'},
  {from:39,to:41.2,who:'m',text:'Welcome back.'},
  {from:42,to:43.6,who:'m',text:'Welcome back.'},
  {from:44.4,to:46.4,who:'kx',text:'Loop me NOW.'},
  {from:47,to:49.4,who:'m',text:'Welcome back to Nobody Asked.'},
  {from:51.8,to:54,who:'m',text:'Welcome back to Nobody Asked.'},
  {from:54.2,to:56.2,who:'k',text:'(I do his bit now.)'},
  {from:56.4,to:58.8,who:'k',text:'I need a second opinion.'},
  {from:66.2,to:67.9,who:'a',text:'Oh, thank goodness.'},
  {from:68.4,to:71,who:'c',text:'This Committee of Kyles is in session.'},
  {from:71.2,to:73,who:'k2',text:'Motion: we get out.'},
  {from:73.2,to:74.8,who:'k3',text:'Amendment: snacks.'},
  {from:76.6,to:79,who:'c',text:'Plan: he never finishes the sentence.'},
  {from:79.3,to:80.6,who:'m',text:'Welcome ba-'},
  {from:91,to:92.8,who:'c',text:'NINE SECONDS.'},
  {from:93,to:94.6,who:'m',text:'Great intro, guys.'},
  {from:94.8,to:96.8,who:'m',text:'One more for safety.'},
  {from:96.9,to:98.1,who:'a',text:'NOOOOO-'},
  {from:111,to:113.2,who:'m',text:'Welcome back to Nobody Asked.'},
  {from:113.4,to:115,who:'a',text:'Great to be here.'},
  {from:115.6,to:117.8,who:'m',text:'Is it warm in here?'}
];

// ---------- artwork, built once ----------
const {R,RR,C,E,T,V,O,line}=draw;
const A={
  studio:NA.studio(),dead:NA.studio({air:false}),desk:NA.desk(),mic:NA.mic(),mug:NA.mug('#1'),
  button:HL.button('RETAKE'),ham:S2.ham(),goose:S2.gooseSwim(),bag:SS.bagOpen(),gnome:CO.gnome(),knit:CO1.knitting(),drum:NA2.drum(),
  space:DW.exterior({station:false}),sparks:SS.sparks(90),clipboard:DW.clipboard(),
  moustache:fx([draw.D('M0 0 C-14 -16 -44 -12 -62 10 C-40 6 -22 24 0 8 C22 24 40 6 62 10 C44 -12 14 -16 0 0Z',{fill:'#2a1a12',...line('#120a06',3)})])
};

const AMBER='#ffb02e',MONO='DejaVu Sans Mono';

// ---------- the loop counter ----------
const loops=[[0,1],[8,2],[22.1,2],[25.4,3],[28.4,4],[35.5,5],[37.1,9],[38.7,17],[40.3,23],[41.9,38],[43.5,42],[51,108],[59,214],[60.6,388],[62.2,771],[63.8,1502],[65.4,4096],[68,4097],[98,1],[110,4098]];
function counter(k){
  const t=k.t;if(t>=15.4&&t<20.3||t>=98.2&&t<110.4||t>=89&&t<91)return;
  let i=0;while(i+1<loops.length&&t>=loops[i+1][0])i++;
  const [since,n]=loops[i],u=clamp((t-since)/.35),prev=i?loops[i-1][1]:n;
  k.rr(1036,16,222,84,10,'#07060ae6',{stroke:AMBER,width:2});
  k.text('LOOP',1052,66,{size:22,weight:800,fill:'#ffffff',align:'left',quiet:true});
  k.layer({clip:[1122,24,126,54]},()=>{
    const pad=v=>String(v).padStart(4,'0'),dy=(1-ease.out(u))*54;
    if(u<1&&prev!==n)k.text(pad(prev),1185,66-54+dy,{size:40,font:MONO,fill:AMBER,quiet:true});
    k.text(pad(n),1185,66+(prev!==n?dy:0),{size:40,font:MONO,fill:AMBER,quiet:true});
  });
  // eight-second fuse
  let e=((t-since)%8)/8;if(t>=79.3&&t<89)e=t<86?.93:mix(.93,1,clamp((t-86)/3));
  if(t>=91&&t<98)e=1;
  k.bar(1050,85,194,6,e,{back:'#ffffff22',fill:e>.85?'#ff4a3a':AMBER});
}

// ---------- the room ----------
const room=(k,doc=A.studio)=>k.art(doc,640,720);
// Desk and its furniture. `press` is the time the RETAKE button goes down.
function deskSet(k,{press,mics=true,button=true,mug=true}={}){
  k.art(A.desk,640,704);
  if(mics){k.art(A.mic,610,530,{scale:1.5});k.art(A.mic,720,530,{scale:1.5,flip:true})}
  if(mug)k.art(A.mug,330,530,{scale:1.7});
  if(button){const down=press!=null&&k.t>=press&&k.t<press+.3;k.art(A.button,955,526,{scale:1,sy:down?.62:1});if(press!=null)k.ring(955,505,press,{color:'#ff5a4a',r:90,width:8})}
}
// The standard take. Everything about it is identical every time, which is the point.
function take(k,{kyle={},matt={},noKyle=false,press,bg=A.studio,behind,front,desk={}}={}){
  room(k,bg);behind?.(k);
  if(!noKyle)k.actor('k',kyle.x??450,kyle.y??712,1.12,{motion:'idle',emotion:'excited',...kyle});
  k.actor('m',matt.x??830,712,1.12,{motion:'lean-mic',emotion:'confident',...matt});
  deskSet(k,{press,...desk});front?.(k);
}
const two=(k,fn,z=1.42,x=640,y=392)=>k.cam({x,y,zoom:z},fn);
const closeM=(k,fn,z=2.25)=>k.cam({x:822,y:356,zoom:z},fn);
const closeK=(k,fn,z=2.25)=>k.cam({x:458,y:356,zoom:z},fn);
// Extreme close-up on one face, over a soft studio.
function ecu(k,id,o={},scale=3.9,push=0){
  k.plate(()=>k.cam({x:id==='m'?820:420,y:300,zoom:2.1},()=>room(k)),{blur:9});
  const s=scale+push;k.actor(id,640,330+345*s,s,{motion:'idle',shadow:false,...o});
}

function insertButton(k,t0){
  k.bg('#160f18');k.spot([[640,330,520]],{dark:.5});
  const down=k.t>=t0+.35;
  k.rect(0,500,1280,220,'#8a6237');k.rect(0,500,1280,14,'#b98d58');
  k.art(A.button,640,470,{scale:3.4,sy:down?.8:1});
  k.ring(640,400,t0+.35,{color:'#ff5a4a',r:330,width:16});
}

// Loop one. Frame-for-frame reusable.
function loopOne(k){
  const t=k.t;
  if(t<3)closeM(k,()=>take(k),2.25+t*.05);
  else if(t<5.2)two(k,()=>take(k),1.4+(t-3)*.02);
  else if(t<7)closeK(k,()=>take(k,{kyle:{emotion:'excited',motion:'triumphant',from:5.2}}),2.2);
  else insertButton(k,7);
}

function scanRewind(k,from,to,a,b,fn){
  const u=(k.t-from)/(to-from),src=mix(a,b,ease.inOut(clamp(u)));
  k.atTime(src,fn);
  for(let i=0;i<5;i++){const y=(rnd(i,Math.floor(k.t*14))*720);k.rect(0,y,1280,3+rnd(i,3)*16,'#ffffff',{alpha:.18})}
  k.vhs();
  k.text('◀◀ REWIND',640,150,{size:96,font:'Anton',weight:400,fill:'#ffffff',stroke:'#000000',width:10,quiet:true});
}

// Loop two: the same shots, with one man who knows.
function loopTwo(k){
  const t=k.t;
  if(t<12)closeM(k,()=>take(k),2.25+(t-9.6)*.05);
  else if(t<13.6)two(k,()=>take(k,{kyle:{emotion:'nervous',motion:'idle',gaze:'camera'}}),1.4);
  else{
    const u=k.p(13.6,15.4,'in');
    k.cam({x:640,y:360,rot:-9*u,shake:6*u},()=>ecu(k,'k',{emotion:'nervous',motion:'surprised',from:13.6},5.6,u*2));
    k.vignette(.6+u*.3);
  }
}

// ---------- title: the studio inside the studio inside the studio ----------
function titles(k){
  const t=k.t,z=(t-15.4)*.55;
  k.droste(()=>{
    two(k,()=>take(k,{kyle:{emotion:'nervous'}}),1.02,640,360);
    k.rr(410,104,460,262,8,null,{stroke:'#120d18',width:22});k.rr(410,104,460,262,8,null,{stroke:AMBER,width:4});
  },{x:640,y:235/(1),w:460,n:5,phase:z%1});
  k.grade('cold',.8);k.rect(0,0,1280,720,'#05030a',{alpha:.22});
  const drift=(1-k.p(15.5,17.5,'expoOut'))*90;
  for(const [dx,colour,a] of [[-drift-7,'#ff3d6e',.85],[drift+7,'#35d6ff',.85],[0,'#ffffff',1]])
    k.kinetic('WELCOME BACK',640+dx,535,{start:15.7,stagger:.05,by:'char',style:'slam',size:178,font:'Anton',weight:400,fill:colour,maxWidth:1180,alpha:a});
  k.text('you have been here before',640,600,{size:36,font:'Lora',italic:true,weight:400,fill:AMBER,stroke:'#05030a',width:8,alpha:k.p(17,17.6)});
  k.text('A RIZZTV THRILLER',640,84,{size:28,weight:800,tracking:12,alpha:k.p(17.6,18.2)});
  k.aberration(2+6*Math.max(0,1-(t-15.7)/.8));
  k.fade(19.8,20.4,{out:true});
}

// ---------- loop three: the door (2.39, teal and orange, speed ramp) ----------
const run=[[22.1,0],[22.7,.5],[23.3,.62,'linear'],[24.2,.7,'linear'],[24.7,1,'in']];
function doorLoop(k){
  const t=k.t;
  if(t<22.1)two(k,()=>take(k,{kyle:{emotion:'nervous'}}),1.42);
  else if(t<24.7){
    const u=k.keys(run,'out'),x=mix(450,985,u),lift=Math.sin(clamp((u-.3)/.55)*Math.PI)*120,slow=t>=22.9&&t<24.2;
    k.cam({x:mix(600,860,u),y:mix(392,255,u),zoom:slow?1.5:1.3,rot:slow?-7:0},()=>{
      take(k,{noKyle:true});
      const body=()=>k.atTime(22+u*2.4,()=>k.actor('k',x,712-lift,1.12,{motion:'walk',emotion:'excited',say:false,rot:u*14,shadow:false}));
      for(let i=4;i>0;i--)k.plate(()=>k.actor('k',x-i*46*(slow?.6:1.5),712-lift,1.12,{motion:'walk',emotion:'excited',say:false,rot:u*14,shadow:false}),{alpha:.1*(5-i)/2});
      body();
    });
    if(slow)k.text('SLOW MOTION  ×0.2',80,190,{size:24,font:MONO,align:'left',fill:'#ffffff'});
  }else if(t<25.4){
    // Out of the right of one frame...
    two(k,()=>take(k,{noKyle:true}),1.1,640,372);
    const u=k.p(24.7,25.4,'linear');k.rect(0,0,1280,720,'#fff3d0',{alpha:.5*(1-u)});
  }else{
    // ...and in at the left of the same one.
    const u=k.p(25.4,27,'out'),x=mix(60,450,u),lift=Math.sin(u*Math.PI)*130;
    two(k,()=>take(k,{noKyle:true,front:()=>{},press:27.7,behind:()=>{},desk:{press:27.7}}),1.2,640,372);
    two(k,()=>{
      k.actor('k',x,712-lift,1.12,{motion:u<1?'float-flail':'idle',emotion:u<1?'nervous':'deadpan',say:false,rot:-(1-u)*300*(u<1?1:0),shadow:false});
      deskSet(k,{press:27.7});
    },1.2,640,372);
  }
  k.grade('tealOrange',.9);
  k.letterbox(mix(16/9,2.39,k.p(20.4,21.4,'inOut')));
}

// ---------- loop four: kill the sign (noir, Dutch) ----------
function signLoop(k){
  const t=k.t;
  if(t<31){
    const u=k.p(28.6,30.8,'inOut');
    k.cam({x:mix(500,640,u),y:mix(392,240,u),zoom:mix(1.5,2.5,u),rot:8},()=>take(k,{kyle:{emotion:'confident',motion:'point',from:29,gaze:'camera'}}));
    k.grade('noir',.8);k.blinds({alpha:.3});
  }else if(t<32.2){
    k.bg('#000');
    k.text('click.',640,370,{size:44,font:'Lora',italic:true,weight:400,fill:'#d8d4e0'});
  }else{
    two(k,()=>take(k,{bg:A.dead,kyle:{emotion:'triumphant',motion:t<34?'triumphant':'deadpan',from:32.2}}),1.42+(t-32.2)*.03);
    const glow=k.p(32.2,32.7);
    k.spot([[880,310,230*glow+1],[410,320,t>33.6?190:1]],{dark:.93});
    k.grade('cold',.6);
  }
  k.letterbox(2.39);
}

// ---------- montage: five loops, one locked frame, five aspect ratios ----------
function prop(k,doc,x,y,scale,o){k.art(doc,x,y,{scale,...o})}
const tries=[
  {at:35.5,name:'BRIBERY',ratio:1.33,grade:'golden',emotion:'shy',front:k=>{prop(k,A.ham,545,545,1.25)}},
  {at:37.1,name:'GOOSE',ratio:1.85,grade:'technicolor',emotion:'confident',front:k=>{const h=Math.abs(Math.sin((k.t-37.1)*9))*26;prop(k,A.goose,585,525-h,.85,{flip:true});k.text('HONK',690,300,{size:44,font:'Anton',weight:400,fill:'#fff',stroke:'#000',width:8,rot:8})}},
  {at:38.7,name:'FIREWORKS',ratio:2.39,grade:'horror',emotion:'excited',front:k=>{prop(k,A.bag,560,535,1.1);for(let i=0;i<4;i++)prop(k,A.sparks,330+i*160,230+(i%2)*90,1+.4*Math.sin(k.t*20+i))}},
  {at:40.3,name:'WITNESSES',ratio:1,grade:'sepia',emotion:'suspicious',front:k=>{for(let i=0;i<5;i++)prop(k,A.gnome,300+i*78+(i>2?10:0),530,.95,{rot:Math.sin(k.t*5+i)*4})}},
  {at:41.9,name:'DISGUISE',ratio:.8,grade:'bleach',emotion:'deadpan',front:k=>{}}
];
function montage(k){
  const t=k.t;let i=0;while(i+1<tries.length&&t>=tries[i+1].at)i++;
  const s=tries[i],dt=t-s.at,z=2.05+dt*.07;
  k.cam({x:458,y:375,zoom:z},()=>{
    take(k,{kyle:{emotion:s.emotion,motion:'idle'},front:s.front,desk:{mics:false,mug:false,button:false}});
    if(s.name==='DISGUISE')k.art(A.moustache,450,712-327*1.12,{scale:.34});
  });
  k.grade(s.grade,.75);
  k.letterbox(s.ratio,'#000');
  k.layer({x:640,y:130,scale:1+.25*(1-ease.expoOut(clamp(dt/.35))),rot:-2},()=>{
    k.rr(-220,-44,440,66,6,'#f4efe0');k.text('TRIED: '+s.name,0,4,{size:40,font:'Anton',weight:400,fill:'#1b1626',max:410});
  });
  if(dt<.12)k.rect(0,0,1280,720,'#000');
}

// ---------- loop 38: the washing machine, match cut to the planet ----------
function washerToPlanet(k){
  k.art(A.drum,640,720);
  const u=k.p(42,43.4,'inOut');
  k.layer({x:640,y:360,clip:c=>c.arc(0,0,262,0,Math.PI*2)},()=>{
    k.layer({rot:(k.t-42)*260*(1-u*.4)},()=>k.actor('k',0,250,1.05,{motion:'float-flail',emotion:'excited',say:false,shadow:false}));
  });
  k.letterbox(1.33);
  k.layer({x:640,y:100},()=>{k.rr(-220,-44,440,66,6,'#f4efe0');k.text('TRIED: LAUNDRY',0,4,{size:40,font:'Anton',weight:400,fill:'#1b1626'})});
}
function earth(k,x,y,r){
  k.circle(x,y,r*1.08,k.rad(x,y,r*1.08,[0,'#6fc3f000'],[.9,'#8fd8ff66'],[1,'#8fd8ff00']));
  k.circle(x,y,r,k.rad(x-r*.3,y-r*.4,r*1.5,'#7cc7ee','#2f7fb8','#0d3357'));
  k.layer({x,y,clip:c=>c.arc(0,0,r,0,Math.PI*2)},()=>{for(let i=0;i<7;i++){const a=((rnd(i,1)+k.t*.015)%1)*2.6-1.3;k.ellipse(a*r,(rnd(i,2)-.5)*1.5*r,r*(.12+rnd(i,3)*.2),r*(.08+rnd(i,4)*.1),'#5fa866')}});
}
// ---------- loop 42: space (2.76, dolly zoom, a face over the horizon) ----------
function spaceLoop(k){
  const t=k.t;
  if(t<46.4){
    const u=k.p(43.5,45.2,'inOut');
    k.bg('#04070f');k.art(A.space,640,720,{alpha:u});
    earth(k,640,mix(360,1180,u),mix(343,760,u));
    k.actor('kx',mix(640,560,u)+Math.sin(t*.9)*30,mix(520,560,u)+Math.sin(t*1.3)*18,mix(.55,.95,u),{motion:'float',emotion:'triumphant',rot:Math.sin(t*.7)*9,shadow:false});
  }else{
    const u=k.p(46.4,50.4,'inOut'),v=k.vertigo(u,{subject:1000,from:1150,to:430});
    k.stage3d({x:640,y:360,...v},[
      {z:2600,draw:()=>{k.art(A.space,640,1800,{scale:4.2})}},
      {z:2100,draw:()=>{const rise=k.p(46.6,48.6,'out');k.actor('m',1450,mix(3500,2560,rise),7,{motion:'idle',emotion:'warm',shadow:false,gaze:'camera'})}},
      {z:1700,draw:()=>earth(k,640,1900,1300)},
      {z:1000,draw:()=>k.actor('kx',640,800,1.35,{motion:t>48?'float-flail':'float',emotion:'nervous',rot:Math.sin(t*1.1)*5,shadow:false})}
    ]);
  }
  k.grade('cold',.35);
  k.flare(1100,150,{alpha:.45});
  k.letterbox(2.76);
  if(t>50.7)k.rect(0,0,1280,720,'#ffffff',{alpha:k.p(50.7,51,'linear')*.8});
}

// ---------- loop 108: acceptance (4:3, sepia, projector) ----------
function accept(k){
  const t=k.t,mouthing=t>=51.8&&t<54;
  const scene=()=>take(k,{noKyle:t<56.2,matt:{},behind:null,front:()=>{
    if(t<56.2){
      // Kyle, stretched across the desk, knitting.
      k.layer({x:560,y:505,rot:-90},()=>k.actor('k',0,190,1,{motion:'idle',emotion:'deadpan',shadow:false,say:mouthing?[51.8,54,'Welcome back to Nobody Asked.']:false}));
      k.art(A.knit,500,440,{scale:1.2,rot:Math.sin(t*5)*9});
    }
  },desk:{mics:false}});
  if(t<54)two(k,scene,1.45+(t-51)*.04);
  else if(t<56.2)two(k,scene,1.9,560,430);
  else{
    closeK(k,()=>take(k,{kyle:{emotion:'confident',motion:'think',from:56.2}}),2.2+(t-56.2)*.12);
  }
  k.grade('sepia',.85);k.oldFilm(.8);k.letterbox(4/3);
  k.text('much later',190,110,{size:26,font:'Lora',italic:true,weight:400,fill:'#f4e8cc',alpha:t<56?k.p(51.2,51.6):0});
}

// ---------- the split: 2, 4, 9, 16 ----------
const tints=[null,'#ff3d6e','#35d6ff','#ffd23f','#7dff9a','#b07dff','#ff8a2a','#ffffff'];
const moods=['nervous','excited','deadpan','suspicious','triumphant','shy','angry','confident'];
const gestures=['idle','argue','think','shrug','celebrate','concerned','salute','dance'];
// One whole loop, drawn into a cell. `v` picks the timeline.
function cell(k,v,x,y,w,h,stare){
  const s=Math.max(w/1280,h/720);
  k.layer({x,y,clip:[0,0,w,h]},()=>k.layer({x:(w-1280*s)/2,y:(h-720*s)/2,scale:s},()=>{
    two(k,()=>take(k,{kyle:{emotion:stare?'excited':moods[v%8],motion:stare?'big-wave':gestures[v%8],from:stare?65.6:59+(v%5)*.3},desk:{mics:v%3!==1,mug:v%2===0}}),1.55,640,392);
    const c=tints[v%8];if(c){k.ctx.save();k.ctx.globalCompositeOperation='soft-light';k.rect(0,0,1280,720,c,{alpha:.85});k.ctx.restore()}
    if(v%5===3){k.ctx.save();k.ctx.globalCompositeOperation='saturation';k.rect(0,0,1280,720,'#808080');k.ctx.restore()}
  }));
}
function grid(k,n,stare){
  const w=1280/n,h=720/n;
  for(let r=0;r<n;r++)for(let c=0;c<n;c++){
    const v=r*n+c;cell(k,v,c*w,r*h,w,h,stare);
  }
  for(let i=1;i<n;i++){k.rect(i*w-3,0,6,720,'#000');k.rect(0,i*h-3,1280,6,'#000')}
}
function splits(k){
  const t=k.t;
  if(t<60.6){
    const u=k.p(59,59.6,'expoOut');
    k.split([
      {pts:[[0,0],[mix(1280,720,u),0],[mix(1280,560,u),720],[0,720]],draw:()=>k.cam({x:640+160*u,y:360},()=>two(k,()=>take(k,{kyle:{emotion:'nervous',motion:'think',from:59}}),1.55))},
      {pts:[[mix(1280,720,u),0],[1280,0],[1280,720],[mix(1280,560,u),720]],draw:()=>{k.cam({x:640-430*u,y:360},()=>two(k,()=>take(k,{kyle:{emotion:'excited',motion:'big-wave',from:59.4}}),1.55));k.rect(0,0,1280,720,'#35d6ff',{alpha:.18})}}
    ],{gap:10,color:AMBER});
  }else if(t<62.2)grid(k,2);
  else if(t<63.8)grid(k,3);
  else if(t<66)grid(k,4,t>=65.4);
  else{
    // Pull out: the wall of loops is itself on a screen, on a screen...
    const u=k.p(66,68,'inOut');
    k.droste(()=>{grid(k,4,true);k.rect(435,245,410,230,'#000',{stroke:AMBER,width:6})},{x:640,y:360,w:410,n:3,phase:u*1.0});
  }
  if(t>=59&&t<59.1)k.rect(0,0,1280,720,'#fff',{alpha:.5});
}

// ---------- the committee ----------
const seats=[
  {x:115,id:'k',plate:'LEGAL',mood:'suspicious',m:'arms-folded'},
  {x:275,id:'k2',plate:'MINUTES',mood:'deadpan',m:'think'},
  {x:435,id:'k',plate:'VIBES',mood:'excited',m:'dance'},
  {x:595,id:'c',plate:'CHAIR',mood:'confident',m:'idle'},
  {x:755,id:'k3',plate:'LOOP 3',mood:'nervous',m:'concerned'},
  {x:915,id:'k',plate:'SNACKS',mood:'warm',m:'idle'}
];
function council(k){
  const t=k.t,vote=t>=74.9&&t<76.6;
  room(k,A.studio);
  seats.forEach((s,i)=>k.actor(s.id,s.x,704+(i===3?-14:0),1.05,{motion:vote?'hands-up':s.m,from:vote?74.9:68+i*.13,emotion:vote?'excited':s.mood,...(s.id==='k'?{say:false}:{})}));
  k.actor('m',1150,712,1.05,{motion:t>=79.3?'present':'idle',from:79.3,emotion:'confident'});
  // the long table
  k.rect(30,522,1000,26,'#c29a66',{stroke:'#1b2229',width:3});k.rect(46,548,968,172,k.lin(0,548,0,720,'#7a4a2c','#3a2014'),{stroke:'#1b2229',width:3});
  // chair's party hat, the minutes, the snacks
  k.poly([[566,304],[624,296],[590,226]],'#e8543f',{stroke:'#1b2229',width:3});k.circle(590,224,10,'#ffd76a',{stroke:'#1b2229',width:2});
  k.art(A.clipboard,275,524,{scale:.8});k.art(A.ham,915,520,{scale:.8});
  seats.forEach((s,i)=>{k.rr(s.x-66,556,132,44,5,i===3?AMBER:'#f4efe0',{stroke:'#1b2229',width:3});k.text(s.plate,s.x,586,{size:22,weight:900,fill:'#1b1626',max:122})});
  k.rect(1052,540,200,180,'#6b4426',{stroke:'#1b2229',width:3});k.rect(1040,522,224,22,'#c29a66',{stroke:'#1b2229',width:3});
  k.art(A.mic,1085,524,{scale:1.4});k.art(A.button,1205,522,{scale:.9});
}
function committee(k){
  const t=k.t;
  if(t<71.1){const u=k.p(68,71.1,'inOut');k.cam({x:mix(595,610,u),y:mix(435,370,u),zoom:mix(1.4,1,u)},()=>council(k))}
  else if(t<73.1)k.cam({x:300,y:420,zoom:2},()=>council(k));
  else if(t<74.9)k.cam({x:790,y:420,zoom:2},()=>council(k));
  else if(t<76.6){k.cam({x:590,y:380,zoom:1.12},()=>council(k));const u=k.p(75.6,75.9,'back');k.layer({x:640,y:250,scale:u*1.0,rot:-7},()=>{k.rr(-230,-62,460,112,10,'#0000',{stroke:'#ff4a3a',width:10});k.text('CARRIED 6–0',0,20,{size:66,font:'Anton',weight:400,fill:'#ff4a3a',stroke:'#fff',width:8})})}
  else if(t<79.3)k.cam({x:595,y:435,zoom:1.34+(t-76.6)*.03},()=>council(k));
  else k.cam({x:1100,y:368,zoom:2.1+(t-79.3)*.2},()=>council(k));
  k.grade('golden',.35);
  k.letterbox(2.39);
  k.spot([[600,300,900],[1150,330,420]],{dark:.45});
}

// ---------- bullet time ----------
const leap=[ // x, y (feet), z, rot, scale
  [260,760,820,28,1.1],[470,560,1180,52,1.05],[380,930,1010,70,1.1],[700,500,1350,38,1.05],[620,820,900,58,1.15],[150,560,1420,16,1.05]
];
const STOP=81.4;
function bulletTime(k){
  const t=k.t,enter=k.p(80.6,STOP,'out'),orbit=k.p(STOP,85.4,'inOut'),resume=k.p(85.6,86,'in');
  const freeze=t<STOP?t:t<85.6?STOP:STOP+(t-85.6);
  const cx=t<STOP?640:mix(640,1010,Math.sin(orbit*Math.PI)*.9+orbit*.25)-Math.sin(orbit*Math.PI*2)*260;
  const cz=Math.sin(orbit*Math.PI)*330,roll=Math.sin(orbit*Math.PI*2)*9;
  const reach=clamp(enter*.82+resume*.18);
  k.stage3d({x:cx,y:360-Math.sin(orbit*Math.PI)*40,z:cz,roll,focus:1000,aperture:14},[
    {z:2000,draw:()=>k.art(A.studio,640,1224,{scale:2.4})},
    {z:1120,draw:()=>{k.atTime(freeze,()=>k.actor('m',900,830,1.55,{motion:'surprised',from:80.8,emotion:'nervous',say:[80,86,'Welcome back'],shadow:false}))}},
    ...leap.map(([x,y,z,rot,s],i)=>({z,draw:()=>k.atTime(freeze+i*.19,()=>{
      const px=mix(x-700,x,reach),py=y-Math.sin(reach*Math.PI*.7)*90;
      k.actor('k',px,py,s,{motion:i%2?'float-flail':'celebrate',from:80,emotion:i%3?'excited':'angry',say:false,rot,shadow:false});
    })})),
    // the mug, the ham, the goose and the button, all hanging in the air
    {z:760,draw:()=>k.art(A.mug,560,250,{scale:2.6,rot:-40+orbit*30})},
    {z:1250,draw:()=>k.art(A.goose,470,230,{scale:.75,rot:-18})},
    {z:880,draw:()=>k.art(A.ham,1010,640,{scale:1.7,rot:24})},
    {z:700,draw:()=>k.art(A.mic,300,600,{scale:2.2,rot:70})},
    {z:940,draw:()=>{for(let i=0;i<26;i++)k.layer({x:rnd(i,1)*1700-200,y:rnd(i,2)*640+40,rot:rnd(i,3)*360+orbit*80},()=>k.rect(-14,-18,28,36,'#f4efe0',{stroke:'#1b2229',width:2}))}}
  ]);
  if(t>=STOP&&t<85.6){k.grade('cold',.55);k.vignette(.6)}
  k.letterbox(2.39);
}

// ---------- the ninth second ----------
function ninth(k){
  const t=k.t;
  if(t<89){
    // Six pairs of hands. Silence. The clock.
    k.cam({x:830,y:372,zoom:1.9+(t-86)*.1},()=>{
      room(k);
      k.actor('k',690,730,1.2,{motion:'present',from:85,emotion:'nervous',say:false});
      k.actor('k',980,730,1.2,{motion:'present',from:85,emotion:'angry',say:false,flip:true});
      k.actor('m',835,730,1.15,{motion:'surprised',from:86,emotion:'nervous'});
      k.actor('k',765,835,1.1,{motion:'hands-up',from:85,emotion:'suspicious',say:false});
      // one mitten over the mouth
      k.ellipse(835,730-318*1.15,40,25,'#e3a97f',{stroke:'#1b2229',width:3});for(let i=0;i<3;i++)k.line([[815,351+i*10],[862,353+i*10]],'#b97f5c',3);
    });
    k.grade('bleach',.7);k.vignette(.8);
    const s=t<86.8?'7.7':t<87.6?'7.8':t<88.4?'7.9':'8.0';
    k.text('0:0'+s,640,190,{size:130,font:MONO,fill:'#ffffff',stroke:'#000000',width:10});
    k.letterbox(2.39);
  }else if(t<91){
    k.bg('#000');
    const u=k.p(89.5,89.8,'back');
    if(t<89.5)k.text('0:08.0',640,420,{size:200,font:MONO,fill:'#ffffff'});
    else{k.rays(640,360,'#ffb02e33',{count:18,speed:.05});k.layer({x:640,y:360,scale:mix(2.4,1,u)},()=>k.text('0:09',0,90,{size:260,font:MONO,fill:AMBER,stroke:'#000',width:14}));k.confetti(89.5,{y:330,power:900})}
  }else if(t<93){
    two(k,()=>{
      take(k,{noKyle:true,matt:{motion:'idle'}});
      [250,390,530].forEach((x,i)=>k.actor(i===1?'c':'k',x,712,1.12,{motion:'celebrate',from:91+i*.1,emotion:'triumphant',...(i===1?{}:{say:false})}));
      deskSet(k,{});
    },1.25,640,372);
    k.confetti(89.5,{y:200,dur:4});k.grade('technicolor',.6);
  }else if(t<96.8){
    closeM(k,()=>take(k,{matt:{motion:t<94.8?'warm':'point',from:t<94.8?93:95,emotion:'warm'},desk:{press:null}}),t<94.8?2.1:1.75);
    if(t>=94.8){const u=k.p(94.8,95.2,'back');k.ring(955,505,95,{color:'#ff5a4a',r:110});k.cam({x:822,y:356,zoom:1.75},()=>{k.circle(955,505,80*u,null,{stroke:'#ff4a3a',width:5,alpha:.5+.5*Math.sin(t*8)})})}
  }else if(t<97.6){
    // every Kyle at once
    const u=k.p(96.8,97.6,'out');
    grid(k,3,false);
    k.text('NO',640,470,{size:300+u*200,font:'Anton',weight:400,fill:'#ff3a3a',stroke:'#fff',width:14,rot:-6,quiet:true});
  }else insertButton(k,97.45);
}

// ---------- credits, then the after-credits gag ----------
const roll=['WELCOME BACK','','Kyle . . . . . . . . . . . Kyle','Second Kyle . . . . . . also Kyle','Kyles 3 through 4,096 . . . Kyle','Matthew . . . . . . . did not notice','','Continuity . . . . . . . nobody','Snacks . . . . . . . Kyle (amended)','Retake button . . . . . . one (1)','','No loops were harmed.','Several were repeated.'];
function ending(k){
  const t=k.t;
  if(t<100){scanRewind(k,98,100,97,.5,()=>picture(k));return}
  if(t<110.4){
    k.bg('#07060a');
    k.credits(roll,100,108.6,{size:34});
    if(t>=108.6){
      k.text('LOOP 4098',640,370,{size:90,font:MONO,fill:AMBER});
      k.text('(they stayed)',640,440,{size:34,font:'Lora',italic:true,weight:400});
    }
    return;
  }
  // A full house.
  const scene=()=>{
    room(k);
    [[150,.98,610],[330,.98,600],[520,.98,610],[690,.98,600],[1060,.98,610],[1200,.98,600]].forEach(([x,s,y],i)=>k.actor('k',x,y+40,s,{motion:'idle',emotion:moods[i],say:t>=113.4&&t<115?[113.4,115,'Great to be here.']:false}));
    [[220,720],[420,724],[1110,724]].forEach(([x,y],i)=>k.actor(i===1?'c':'k',x,y,1.12,{motion:t>=113.4?'big-wave':'idle',from:113.4,emotion:'excited',say:t>=113.4&&t<115?[113.4,115,'Great to be here.']:false}));
    k.actor('m',830,712,1.12,{motion:t>=115.4?'concerned':'lean-mic',from:115.4,emotion:'confident'});
    deskSet(k,{press:118});
  };
  if(t<113.2)closeM(k,scene,2.2-(t-110.4)*.04);
  else if(t<115.4)k.cam({x:640,y:360,zoom:1},scene);
  else if(t<117.9)closeM(k,scene,1.9);
  else insertButton(k,117.75);
}

function picture(k){
  const t=k.t;
  if(t<8)loopOne(k);
  else if(t<9.6)scanRewind(k,8,9.6,7.9,.2,()=>loopOne(k));
  else if(t<15.4)loopTwo(k);
  else if(t<20.4)titles(k);
  else if(t<28.4)doorLoop(k);
  else if(t<35.5)signLoop(k);
  else if(t<42)montage(k);
  else if(t<43.5)washerToPlanet(k);
  else if(t<51)spaceLoop(k);
  else if(t<59)accept(k);
  else if(t<68)splits(k);
  else if(t<80.6)committee(k);
  else if(t<86)bulletTime(k);
  else if(t<98)ninth(k);
  else ending(k);
}

export default defineFilm({
  id:'welcome-back',title:'WELCOME BACK',tagline:'Same eight seconds. More Kyles every time.',seconds:119,
  cast,lines,
  draw(k){
    k.captionStyle={accent:AMBER,bg:'#07060ad9'};
    picture(k);
    counter(k);
  },
  sound(s){
    // The loop motif: four bell notes that start every take.
    const motif={bpm:120,chords:'Am',melody:[{voice:'bell',notes:'A5:2 E5:2 F5:2 D#5:6',gain:.55}]};
    const theme={bpm:120,chords:'Am F Dm E',parts:[{voice:'marimba',mode:'arp',octave:4,pattern:'x.x.x.x.x.x.x.x.',gain:.32},{voice:'bass',mode:'root',octave:2,pattern:'x.....x.x.......'}],drums:{wood:'x...x...x...x...'}};
    for(const [from,to] of [[0,6.9],[9.6,13.6]]){s.music(motif,{from,to:from+2,gain:.4});s.music(theme,{from,to,gain:.38})}
    s.bed('amb_studio_room',0,31,.45);
    for(const at of [7.35,27.7,97.8,117.95]){s.q('light_switch',at,{gain:.9});s.q('commercial_pop',at+.02,{gain:.5,rate:.6})}
    for(const at of [8,98]){s.q('reverse_swell',at,{gain:.6});s.q('commercial_whoosh_in',at+.5,{gain:.5,rate:1.6});s.q('commercial_whoosh_out',at+1.1,{gain:.5,rate:1.4})}
    s.q('riser_short',13.8,{gain:.6});s.q('impact_boom',15.6,{gain:.55});
    // title
    s.music({bpm:120,chords:'Am F Dm E',parts:[{voice:'strings',pattern:'x...............',octave:3,length:16,gain:.6},{voice:'marimba',mode:'arp',pattern:'xxxxxxxxxxxxxxxx',octave:5,gain:.25},{voice:'sub',mode:'root',octave:2,pattern:'x.......x.......'}],drums:{boom:'x...............',hat:'..x...x...x...x.'},melody:[{voice:'brass',notes:'A4:8 E5:8 F5:8 E5:8',gain:.45}]},{from:15.6,to:20.4,gain:.55});
    // the chase
    const chase={bpm:140,chords:'Am Am F E',parts:[{voice:'saw',mode:'arp',octave:3,pattern:'xxxxxxxxxxxxxxxx',gain:.24},{voice:'bass',mode:'root',octave:2,pattern:'x.x.x.x.x.x.x.x.'}],drums:{kick:'x...x...x...x...',snare:'....x.......x...',hat:'xxxxxxxxxxxxxxxx'}};
    s.music(motif,{from:20.4,to:22,gain:.4});s.music(chase,{from:22.1,to:22.9,gain:.5});
    s.q('whoosh_slow',22.9,{gain:.8,rate:.6});s.q('sub_drop',22.9,{gain:.5});
    s.music(chase,{from:24.2,to:25.4,gain:.55});s.q('whoosh_fast',24.4,{gain:.9});s.q('door_open_creak',24.6,{gain:.4,rate:1.8});
    s.q('whoosh_fast',25.5,{gain:.7});s.q('impact_thud',27.2,{gain:.7});
    // the sign
    s.music(motif,{from:28.4,to:30.4,gain:.4});s.bed('music_suspense_pulse',28.6,31,.4);
    s.q('light_switch',31,{gain:1});s.q('sub_drop',31.05,{gain:.5});
    s.music(motif,{from:32.2,to:34.4,gain:.4});
    // montage: one stab per attempt
    s.music({bpm:150,chords:'Am G F E',parts:[{voice:'chip',mode:'arp',octave:4,pattern:'x.xx.x.xx.xx.x.x',gain:.4},{voice:'bass',mode:'root',octave:2,pattern:'x...x...x...x...'}],drums:{kick:'x...x...',clap:'....x...',hat:'..x.'}},{from:35.5,to:43.4,gain:.45});
    for(const x of tries){s.q('camera_click',x.at,{gain:.8});s.q('commercial_whoosh_in',x.at,{gain:.35,rate:1.5})}
    s.q('goose_honk',37.4,{gain:.6});s.q('goose_honk',38.3,{gain:.45,rate:1.2});s.q('firework_burst',38.9,{gain:.4});s.q('water_slosh',42,{gain:.5,to:43.4});s.q('riser_short',42,{gain:.5});
    // space
    s.music({bpm:60,chords:'Fmaj7 Am Dm E',parts:[{voice:'pad',pattern:'x...............',octave:4,length:16,gain:.7},{voice:'bell',mode:'arp',pattern:'x.......x.......',octave:5,gain:.25}]},{from:43.5,to:50.9,gain:.5,fadeIn:.8});
    s.q('radio_squelch',46.5,{gain:.6});s.q('riser_long',47,{gain:.55});s.q('impact_boom',50.9,{gain:.5});
    // acceptance
    s.music({bpm:90,swing:.2,chords:'Am Dm E Am',parts:[{voice:'piano',pattern:'x..x..x.....x...',octave:4,gain:.35},{voice:'bass',mode:'root',octave:2,pattern:'x.......x.......'}],melody:[{voice:'whistle',notes:'A5:4 E5:4 F5:4 D#5:12 -:8',gain:.3,loop:true}]},{from:51,to:56.3,gain:.5});
    s.bed('rain_light',51,56.3,.2);s.q('reverse_swell',57.6,{gain:.6});
    // the split: a layer per grid
    const split=(from,to,extra)=>s.music({bpm:120,chords:'Am F Dm E',parts:[{voice:'marimba',mode:'arp',octave:4,pattern:'xxxxxxxxxxxxxxxx',gain:.3},{voice:'bass',mode:'root',octave:2,pattern:'x..x..x.x..x..x.'},...extra],drums:{kick:'x...x...x...x...',clap:'....x.......x...',hat:'x.xxx.xx'}},{from,to,gain:.5});
    split(59,60.6,[]);split(60.6,62.2,[{voice:'chip',mode:'arp',octave:5,pattern:'x.x.x.x.',gain:.2}]);split(62.2,63.8,[{voice:'saw',pattern:'x.......',octave:4,gain:.25}]);split(63.8,66,[{voice:'choir',pattern:'x...............',octave:4,length:16,gain:.6},{voice:'saw',mode:'arp',pattern:'xxxxxxxx',octave:5,gain:.2}]);
    for(const at of [59,60.6,62.2,63.8])s.q('commercial_pop',at,{gain:.8});
    s.q('crowd_cheer',65.5,{gain:.35});s.music({bpm:60,chords:'Am',parts:[{voice:'choir',pattern:'x...............',octave:4,length:16}]},{from:66,to:68,gain:.45});
    // the committee: a very official march
    s.music({bpm:100,chords:'C Am F G',parts:[{voice:'brass',pattern:'x...x.x.x...x...',octave:3,gain:.3},{voice:'bass',mode:'root',octave:2,pattern:'x...x...x...x...'}],drums:{snare:'x..xx.x.x..xxxxx',kick:'x.......x.......'},melody:[{voice:'organ',notes:'C5:4 E5:4 G5:8 A5:4 G5:4 E5:8',gain:.3,loop:true}]},{from:68,to:74.9,gain:.45});
    s.q('clipboard_clack',68.2,{gain:.8});s.q('clipboard_clack',75.7,{gain:1});s.q('crowd_cheer',75,{gain:.3});
    s.bed('music_suspense_pulse',76.6,80.4,.55);
    // bullet time
    s.q('whoosh_fast',80.6,{gain:.9});s.q('sub_drop',STOP,{gain:.6});
    s.music({bpm:60,chords:'Am F',parts:[{voice:'choir',pattern:'x...............',octave:4,length:16},{voice:'sub',mode:'root',octave:2,pattern:'x.......'},{voice:'bell',mode:'arp',pattern:'x...x...x...x...',octave:5,gain:.3}]},{from:STOP,to:85.6,gain:.55});
    s.q('riser_short',84.4,{gain:.5});s.q('impact_crash',85.9,{gain:.55});
    // the ninth second
    for(const at of [86,86.8,87.6,88.4])s.q('gameshow_wheel_tick',at,{gain:.35,to:at+.15});
    s.q('gameshow_jackpot',89.5,{gain:.5});s.q('crowd_cheer',91,{gain:.5});
    s.music({bpm:130,chords:'C F G C',parts:[{voice:'brass',pattern:'x.x.x...',octave:4,gain:.35},{voice:'bass',mode:'root',octave:2,pattern:'x...x...'}],drums:{kick:'x...x...',clap:'....x...',tamb:'x.x.'}},{from:89.6,to:93,gain:.5});
    s.bed('amb_studio_room',93,96.8,.45);
    s.q('crowd_gasp',96.8,{gain:.7});s.q('klaxon_alarm',96.8,{gain:.4,to:97.6});
    // credits and coda
    s.music(theme,{from:100,to:108.6,gain:.5,fadeIn:.5});s.music(motif,{from:108.7,to:110.4,gain:.55});
    s.bed('amb_studio_room',110.4,119,.45);s.music(motif,{from:110.4,to:112.4,gain:.35});
    s.q('crowd_laugh',116.8,{gain:.2});s.music(motif,{from:118,to:119,gain:.55});
  }
});
