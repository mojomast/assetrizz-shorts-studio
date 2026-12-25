// THE GRAVY JOB: a 1970s caper about one gravy boat.
import {defineFilm,rig,clamp,mix,ease} from '../cine.mjs';
import * as CO from '../../shows/carry-on/world.mjs';
import * as DW from '../../shows/dead-weight/world.mjs';
import * as HL from '../../shows/human-in-the-loop/world.mjs';
import * as SS from '../../substandard-art.mjs';
import * as S2 from '../../substandard-art2.mjs';
import * as S3 from '../../substandard-art3.mjs';
import * as CO1 from '../../shows/carry-on/ep1-art.mjs';
import * as NA2 from '../../shows/nobody-asked/ep2-art.mjs';
import * as NA3 from '../../shows/nobody-asked/ep3-art.mjs';
import * as NA4 from '../../shows/nobody-asked/ep4-art.mjs';
import {gravyBoat,blueprintBoat,P70,stripes,plinth,lasers,sunburst} from './the-ham-job-art.mjs';

// Sets and props are built once.
const A={
  warehouse:CO.warehouse(),lobby:HL.lobby(),canteen:HL.canteen(),closet:SS.closet(),sonar:S2.sonarRoom(),
  cottage:CO1.cottage(),garden:CO1.garden(),cupola:DW.cupola(),airlock:DW.airlock(),
  goose:S2.gooseSwim(),hatGoose:S3.hatGoose(),sub:S3.sleekSub(),saucer:DW.saucer(),truck:NA2.truck(),pile:NA2.pile(),
  button:HL.button('DO NOT'),van:NA3.van(),teacup:NA4.teacup(),gnome:CO.gnome(),dog:CO.dog(),sparks:SS.panelSparks(),
  table:CO1.cottageTable(),crate:SS.crate(),puff:S3.puff()
};
const F='Archivo Black';

const L=(from,to,who,text)=>({from,to,who,text});
const lines=[
  L(.5,2.6,'m','There she is.'),
  L(3.2,4.9,'k','Is it a good one?'),
  L(5,6.8,'m','It holds gravy.'),
  L(7.4,10.3,null,'Security was about what you would expect.'),
  L(34,36.3,'m','Dials opens the door.'),
  L(36.4,38.8,'m','Pete charms the goose.'),
  L(38.9,41.3,'m','Gary waits outside.'),
  L(41.4,43.8,'m','Margo stays in the van.'),
  L(43.9,45.9,'m','Kyle does nothing.'),
  L(46,48.4,'k','What if I do it really well?'),
  L(64.4,66.2,'k','I did something!'),
  L(72.2,74,'m','GOT IT!'),
  L(83.4,85.4,'k','Where is the boat?'),
  L(85.6,87.6,'m','Nobody move. Rewind.'),
  L(92.2,94.4,'v','Excuse me. May I?'),
  L(94.6,96.6,'s','Of course, madam.'),
  L(102.4,104.4,'k','We got away with it.'),
  L(104.5,106.5,'m','She got away with it.'),
  L(106.6,108.4,'k','We helped.'),
  L(115,117.4,'k','I did get the gravy.')
];

const actorBust=(k,id,x,scale,o={})=>k.actor(id,x,300+345*scale,scale,o);
const set=(k,a,o={})=>k.art(a,640,720,o);
const tint=(k,color,alpha=.3)=>k.rect(-80,-80,1440,880,color,{alpha});

// ---------------- cold open ----------------
function ecuBoat(k){
  k.bg('#160c08');
  k.cam({x:640,y:360,zoom:1+.12*k.p(0,3,'linear')},()=>{
    sunburst(k,640,330,['#2a140c','#3b1d10'],k.t*.02);
    k.circle(640,330,430,k.rad(640,330,430,'#ffcf6a88','#ffcf6a00'));
    k.rr(250,510,780,300,20,k.lin(0,510,0,720,'#8f2a2a','#4a1015'));
    gravyBoat(k,620,520,2.15);
  });
  for(let i=0;i<5;i++){const a=(k.t*1.1+i*.37)%1;k.star(420+i*120,200+((i*97)%180),22*Math.sin(a*Math.PI),'#fff6d0',{points:4,inner:.18})}
}
function splitAsk(k){
  const u=k.p(3,3.5,'expoOut'),v=k.p(4.8,5.3,'inOut'),edge=mix(720,520,v);
  k.bg(P70.brown);
  k.split([
    {pts:[[0,0],[mix(0,edge+80,u),0],[mix(0,edge-80,u),720],[0,720]],draw:()=>{sunburst(k,340,300,[P70.orange,'#c4551f'],k.t*.05);k.layer({x:(v-.5)*-90},()=>actorBust(k,'k',360,2.35))}},
    {pts:[[mix(1280,edge+80,u),0],[1280,0],[1280,720],[mix(1280,edge-80,u),720]],draw:()=>{sunburst(k,940,300,[P70.teal,'#27675f'],-k.t*.05);k.layer({x:(.5-v)*90},()=>actorBust(k,'m',940,2.35,{emotion:'confident'}))}}
  ],{gap:14,color:P70.cream});
}

// The gravy boat and everything that guards it. Used wide and in the showstopper.
function vaultBack(k){set(k,A.warehouse,{sx:1,sy:1});tint(k,'#2a1020',.25)}
function reveal(k){
  const u=k.p(6.8,10.2,'inOut'),z=mix(3.4,1,u);
  k.bg('#120b0b');
  k.cam({x:640,y:mix(400,360,u),zoom:z},()=>{
    vaultBack(k);
    k.art(A.sub,1010,150,{scale:.55});
    k.art(A.saucer,250,120+8*k.wave(.5),{scale:.9});
    k.actor('s',215,575,.98);k.actor('s2',1065,575,.98,{flip:true});
    k.actor('b',390,550,.9);
    plinth(k,640,575);gravyBoat(k,634,375,.55);
    lasers(k,300,980,[405,455,505]);
    k.art(A.goose,810,555,{scale:.66,flip:true});k.art(A.hatGoose,460,560,{scale:.6});
    k.art(A.dog,920,570,{scale:1.1});
  });
}

// ---------------- title ----------------
function title(k){
  const t=k.t-10.4;
  k.bg(P70.cream);
  if(t<2.2){
    // Sliding strips of trouble.
    const strip=(i,draw)=>{const u=ease.expoOut(clamp((t-i*.22)/.6)),out=ease.in(clamp((t-1.85)/.35)),dir=i%2?1:-1,x=i*320+6,dy=(1-u)*dir*740-out*dir*740;
      k.layer({y:dy},()=>k.layer({clip:[x,20,308,680]},()=>{k.rect(x,20,308,680,[P70.orange,P70.teal,P70.mustard,P70.rust][i]);k.layer({x:x+154-640},()=>draw())}))};
    strip(0,()=>actorBust(k,'m',640,2.1));
    strip(1,()=>gravyBoat(k,625,470,.95));
    strip(2,()=>k.art(A.goose,600,640,{scale:1.35}));
    strip(3,()=>actorBust(k,'k',640,2.1));
    return;
  }
  const u=t-2.2;
  sunburst(k,640,380,[P70.cream,'#ecd294'],k.t*.03);
  stripes(k,-60,660,1400,k.p(12.6,13.4,'inOut'),-7);
  stripes(k,-60,-20,1400,k.p(12.8,13.6,'inOut'),-7);
  const word=(txt,x,y,size,at)=>{const q=ease.back(clamp((k.t-at)/.45));if(q<=0)return;
    for(let i=5;i>0;i--)k.text(txt,x+i*7,y+i*7,{size:size*q,font:F,weight:400,fill:[P70.brown,P70.rust,P70.orange,P70.mustard,P70.teal][i-1],quiet:true});
    k.text(txt,x,y,{size:size*q,font:F,weight:400,fill:P70.cream,stroke:P70.brown,width:8})};
  word('THE',640,200,96,12.6);word('GRAVY JOB',640,370,170,12.85);
  gravyBoat(k,640,515,.65*ease.back(clamp((u-.9)/.5)));
  k.text('A RIZZTV ORIGINAL CAPER',640,585,{size:34,font:F,weight:400,fill:P70.brown,alpha:k.p(13.6,14),tracking:4});
}

// ---------------- the crew ----------------
const crew=[
  {from:16,id:'m',name:'MATTHEW',role:'Brains. Self-appointed.',col:P70.orange,set:'canteen',x:760,motion:'point'},
  {from:19,id:'k',name:'KYLE',role:'Also brains. Spare.',col:P70.teal,set:'closet',x:520,motion:'celebrate'},
  {from:22,id:'d',name:'DIALS',role:'Safecracker. Mostly a radio.',col:P70.rust,set:'sonar',x:790,motion:'think'},
  {from:25,id:'p',name:'PETE',role:'Charm. Wind-up.',col:P70.mustard,set:'cottage',x:500,motion:'big-wave'},
  {from:28,id:'z',name:'GARY',role:'Driver. Has never driven.',col:'#6a4a8c',set:'cupola',x:790,motion:'salute'},
  {from:31,id:'v',name:'MARGO',role:'Calm. Very calm.',col:'#4f7d3f',set:'garden',x:520,motion:'idle'}
];
function card(k,c,at){
  const u=ease.expoOut(clamp((k.t-at)/.4)),right=c.x<640,x=right?830:110;
  k.layer({x:x+(right?1:-1)*(1-u)*700,y:330,rot:-4},()=>{
    k.rr(-24,-108,420,190,14,P70.brown);k.rr(-32,-118,420,190,14,P70.cream,{stroke:P70.brown,width:5});
    k.text(c.name,178,-30,{size:66,font:F,weight:400,fill:c.col,max:380,stroke:P70.brown,width:3});
    k.rect(0,-8,356,6,c.col);
    k.text(c.role,178,38,{size:30,fill:P70.brown,max:390});
  });
}
function introScene(k,c){
  set(k,A[c.set]);
  if(c.id==='k'){k.art(A.gnome,890,690,{scale:1.5});k.art(A.gnome,1010,690,{scale:1.2})}
  if(c.id==='d'){k.art(A.sparks,420,330,{scale:1.1})}
  if(c.id==='p')k.art(A.teacup,760,560,{scale:1.4});
  if(c.id==='z')k.art(A.saucer,300,230+10*k.wave(.6),{scale:1.1,rot:-12});
  if(c.id==='v'){
    const q=clamp((k.t-c.from)/1.3);
    k.art(A.truck,mix(1500,950,ease.out(q)),650,{scale:1.7});
    k.art(A.pile,900,690,{scale:1.6*ease.back(clamp((k.t-c.from-.6)/.5))});
    for(let i=0;i<14;i++){const a=(k.t*1.3+k.rnd(i))%1;k.circle(800+k.rnd(i,1)*260,230+a*440,10+k.rnd(i,2)*14,'#8d9399',{stroke:'#3b4247',width:3})}
  }
  const enter=(1-ease.expoOut(clamp((k.t-c.from)/.5)))*(c.x<640?-500:500);
  k.actor(c.id,c.x+enter,1010,1.95,{motion:c.motion,from:c.from+.3});
  if(c.id==='v')k.art(A.teacup,c.x+enter+75,600,{scale:1.7});
}
function intro(i){return k=>{
  const c=crew[i],freeze=c.from+1.25;
  if(k.t<freeze){introScene(k,c);return}
  const z=1+.05*k.p(freeze,c.from+3,'linear');
  k.cam({zoom:z},()=>{
    sunburst(k,c.x,330,[c.col,'#00000022'],0,c.col);
    k.atTime(freeze,()=>{
      const who=()=>k.actor(c.id,c.x,1010,1.95,{motion:c.motion,from:c.from+.3});
      k.plate(who,{silhouette:P70.brown,dx:22,dy:8});k.plate(who,{silhouette:P70.cream,dx:-10,dy:-6});who();
      if(c.id==='v')k.art(A.teacup,c.x+75,600,{scale:1.7});
    });
  });
  stripes(k,-60,640,1400,k.p(freeze,freeze+.4),0,.55);
  card(k,c,freeze);
  k.text(`0${i+1}`,c.x<640?1190:90,110,{size:70,font:F,weight:400,fill:P70.cream,quiet:true});
}}
const intros=crew.map((_,i)=>intro(i));

// ---------------- the plan ----------------
const INKB='#dcefff';
function marker(k,pts,u,label,col){
  const [x,y]=k.trace(pts,u,col,7,{dash:[18,12]});
  k.circle(x,y,27,col,{stroke:'#ffffff',width:4});k.text(label,x,y+11,{size:30,font:F,weight:400,fill:'#10243f',quiet:true});
}
function plan(k){
  const t=k.t,zoom=k.keys([[34,2.6],[35.2,1],[43.6,1],[44.6,1.55],[45.9,1.55],[46.6,1]]),
    cx=k.keys([[34,640],[35.2,640],[43.6,640],[44.6,930],[45.9,930],[46.6,640]]),cy=k.keys([[34,330],[35.2,360],[43.6,360],[44.6,420],[45.9,420],[46.6,360]]);
  k.bg('#174173');
  k.cam({x:cx,y:cy+40,zoom:zoom*.86},()=>{
    k.grid({gap:40,color:'#ffffff14'});k.grid({gap:200,color:'#ffffff2a',width:2});
    const wall=(pts,a)=>k.trace(pts,k.p(a,a+1,'inOut'),INKB,6);
    wall([[180,110],[1100,110],[1100,540],[760,540]],34.1);wall([[640,540],[180,540],[180,110]],34.3);
    wall([[480,110],[480,300]],34.8);wall([[480,400],[480,540]],35);wall([[820,110],[820,260]],35.2);wall([[820,370],[820,540]],35.4);
    k.arc(480,400,100,0,90,{stroke:INKB+'99',width:3});k.arc(760,540,120,270,360,{stroke:INKB+'99',width:3});
    blueprintBoat(k,640,330,.7,k.p(34,34.6,'linear'));
    const room=(s,x,y)=>k.text(s,x,y,{size:24,font:'Courier 10 Pitch',fill:INKB,alpha:k.p(35,35.6)});
    room('DOOR',300,150);room('THE BOAT',650,150);room('GOOSE',960,150);
    k.art(A.goose,975,300,{scale:.42,alpha:.85*k.p(36.4,36.8)});
    if(t>34.2)marker(k,[[90,330],[470,350]],k.p(34.4,35.8,'inOut'),'D','#ffb347');
    if(t>36.4)marker(k,[[90,450],[480,350],[880,250]],k.p(36.5,38.2,'inOut'),'P','#ffe066');
    if(t>38.9)marker(k,[[1220,650],[720,640]],k.p(39,40,'inOut'),'G','#c9a6ff');
    if(t>41.4){k.rr(200,575,230,66,10,null,{stroke:INKB,width:5});k.text('THE VAN',315,619,{size:28,font:'Courier 10 Pitch',fill:INKB});marker(k,[[240,608],[240,608]],1,'?','#9fe08a');k.text('MARGO',315,673,{size:22,fill:'#9fe08a',quiet:true})}
    if(t>43.9){marker(k,[[930,430],[930,430]],1,'K','#ff8a6a');k.circle(930,430,64+6*k.wave(1.5),null,{stroke:'#ff8a6a',width:5,dash:[14,10]});
      k.text('NOTHING',930,530,{size:40,font:F,weight:400,fill:'#ff8a6a',scale:ease.back(clamp((t-44.3)/.4))})}
    if(t>37.6)marker(k,[[90,230],[560,215],[660,330]],k.p(37.8,39.6,'inOut'),'M','#ffffff');
  });
  k.rr(40,50,330,58,6,'#0d2b50',{stroke:INKB,width:3});k.text('THE PLAN',205,92,{size:38,font:F,weight:400,fill:INKB});
  const step=t<36.4?1:t<38.9?2:t<41.4?3:t<43.9?4:5;
  k.text(`STEP ${step} OF 5`,1220,92,{size:30,font:'Courier 10 Pitch',fill:INKB,align:'right'});
  if(t>46){const u=ease.expoOut(clamp((t-46)/.4));k.layer({x:(1-u)*-600},()=>k.layer({clip:[40,150,400,440]},()=>{sunburst(k,240,330,[P70.teal,'#27675f'],t*.1);k.layer({x:-400},()=>actorBust(k,'k',640,1.7,{motion:'shrug',from:46}))}));k.rr(40-(1-u)*600,150,400,440,4,null,{stroke:P70.cream,width:10})}
}
function thatNight(k){
  k.cam({zoom:1.25-.2*k.p(48.6,50.4,'linear'),x:640},()=>{vaultBack(k);tint(k,'#101a4a',.55);k.art(A.van,330,660,{scale:1.25})});
  const u=ease.expoOut(clamp((k.t-48.6)/.5));
  stripes(k,-60-(1-u)*1400,210,1400,1,0,.5);
  k.text('THAT NIGHT',640,400,{size:130,font:F,weight:400,fill:P70.cream,stroke:P70.brown,width:14,scale:u});
}

// ---------------- execution: the split screen ----------------
const P={
  dials(k,cx){ // at the door
    k.layer({x:cx-640},()=>{set(k,A.airlock);const loud=k.t>53.2;
      k.actor('d',520,990,1.85,{motion:loud?'celebrate':'think',from:loud?53.2:50});
      if(loud)for(let i=0;i<9;i++){const a=(k.t*.8+i/9)%1,x=640+Math.sin(i*2.4)*200,y=420-a*330;k.circle(x,y,15,P70.mustard,{stroke:P70.brown,width:3});k.rect(x+11,y-48,6,50,P70.brown);k.rect(x+11,y-48,24,11,P70.brown)}
    });
  },
  pete(k,cx){ // versus the goose
    k.layer({x:cx-640},()=>{set(k,A.lobby);const lunge=ease.in(clamp((k.t-57.3)/.5));
      const run=clamp((k.t-50)/3);const slump=ease.inOut(clamp((k.t-56)/1));
      k.actor('p',mix(380,520,run),690,1.15,{motion:run<1?'walk':slump>0?'bow':'big-wave',from:run<1?50:slump>0?56:53});
      if(k.t>56.2)k.text('click.',600,300-30*clamp((k.t-56.2)/2),{size:54,font:F,weight:400,fill:P70.cream,stroke:P70.brown,width:9,quiet:true});
      k.art(A.goose,mix(820,640,lunge),680-60*Math.sin(lunge*Math.PI),{scale:1+.35*lunge,flip:true,rot:-12*lunge});
    });
  },
  gary(k,cx){ // getaway, early
    k.layer({x:cx-640},()=>{vaultBack(k);
      const x=k.keys([[50,300],[59.2,300],[60.4,880,'in'],[61,790,'out']]),y=380+14*k.wave(.8);
      k.layer({clip:[x-150,y-260,300,292]},()=>k.actor('z',x,y+230,.8,{motion:k.t>60.4?'surprised':'salute',from:k.t>60.4?60.4:50,shadow:false}));
      k.art(A.saucer,x,y+50,{scale:1.35,rot:k.t>60.4?18*Math.exp(-(k.t-60.4)*2)*Math.cos((k.t-60.4)*14)+8:-5});
      if(k.t>60.4){k.art(A.puff,990,520,{scale:1.2,alpha:1-k.p(61.2,62.4)});k.burst(980,380,60.4,{color:P70.cream,r1:240,count:14,width:12})}
    });
  },
  margo(k,cx){ // exactly where she was told to be, apparently
    k.layer({x:cx-640},()=>{set(k,A.garden);tint(k,'#101a4a',.5);k.art(A.van,640,620,{scale:.95});k.rr(555,390,190,56,10,P70.cream,{stroke:P70.brown,width:4});k.text('(empty)',650,428,{size:30,fill:P70.brown,italic:true,quiet:true})});
  },
  kyle(k,cx){
    k.layer({x:cx-640},()=>{set(k,A.sonar);const press=k.t>64;
      k.actor('k',540,1050,2,{motion:press?'celebrate':k.t>62.6?'point':'impatient',from:press?64.2:k.t>62.6?62.6:61});
      k.art(A.button,800,590-(press?0:0),{scale:1.7,sy:press?.75:1});
      k.burst(800,540,64,{color:P70.mustard,r1:220,width:10});
    });
  }
};
function tag(k,text,x,y,col){k.layer({x,y,rot:-3},()=>{const w=k.measure(text,{size:28,font:F,weight:400})+34;k.rr(-w/2,-26,w,44,6,col,{stroke:P70.brown,width:4});k.text(text,0,7,{size:28,font:F,weight:400,fill:P70.cream,stroke:P70.brown,width:4})})}
const quad=(x0,x1,x2,x3)=>[[x0,0],[x1,0],[x2,720],[x3,720]];
function execution(k){
  const t=k.t;
  // Panel widths: whoever is currently ruining it gets the room.
  const W=k.keys([
    [50,[330,330,330,290]],[52.9,[330,330,330,290]],[53.4,[700,230,200,150]],[55.6,[700,230,200,150]],
    [56.1,[190,760,190,140]],[58.6,[190,760,190,140]],[59.1,[140,190,810,140]],[61.8,[140,190,810,140]],[62.3,[120,120,120,920]]
  ]);
  const slant=60,xs=[0];W.forEach(w=>xs.push(xs.at(-1)+w));
  k.bg(P70.brown);
  const names=['dials','pete','gary','margo'],tags=['DIALS','PETE','GARY','MARGO, IN VAN'],cols=[P70.rust,P70.mustard,'#6a4a8c','#4f7d3f'];
  const panels=names.map((n,i)=>{const l=i?xs[i]+slant:-10,r=i<3?xs[i+1]+slant:1290,enter=(1-ease.expoOut(clamp((t-50-i*.18)/.6)))*(i%2?720:-720);
    let who=n,label=tags[i],col=cols[i];if(i===3&&t>62){who='kyle';label='KYLE: NOTHING';col=P70.orange}
    return {pts:quad(l,r,i<3?r-slant*2:1290,i?l-slant*2:-10).map(([x,y])=>[x,y+enter]),draw:()=>{const cx=who==='kyle'?mix(1120,640,k.p(62,62.5,'inOut')):(xs[i]+xs[i+1])/2;k.layer({y:enter},()=>P[who](k,cx))},label,col,cx:(xs[i]+xs[i+1])/2,enter,w:W[i]}});
  k.split(panels,{gap:12,color:P70.cream});
  for(const p of panels)if(p.w>225)tag(k,p.label,clamp(p.cx,190,1110),64+p.enter,p.col);
}
function alarm(k){
  const pulse=.5+.5*Math.sin((k.t-66)*Math.PI*2*1.2);
  // The other side gets name cards too.
  const list=[
    {n:'THE GOOSE',r:'Knows.',col:P70.rust,draw:()=>k.art(A.goose,330,600,{scale:1.5})},
    {n:'OTHER GOOSE',r:'Has a hat. Has rank.',col:P70.teal,draw:()=>k.art(A.hatGoose,330,600,{scale:1.5})},
    {n:'SUBMARINE',r:'Indoors. Do not ask.',col:'#6a4a8c',draw:()=>k.art(A.sub,400,500,{scale:1.05,rot:-8})}
  ];
  const i=Math.min(2,Math.floor((k.t-66.4)/1.8)),at=66.4+i*1.8;
  if(k.t<66.4){execution(k);tint(k,'#d01818',.45*pulse);k.text('ALARM',640,400,{size:200,font:F,weight:400,fill:P70.cream,stroke:P70.brown,width:16});return}
  const u=ease.expoOut(clamp((k.t-at)/.35));
  k.cam({zoom:1+.07*k.p(at,at+1.8,'linear')},()=>{
    sunburst(k,400,360,[list[i].col,'#00000026'],k.t*.04,list[i].col);
    k.layer({x:(1-u)*-700},list[i].draw);
  });
  stripes(k,-60,640,1400,1,0,.55);
  card(k,{name:list[i].n,role:list[i].r,col:list[i].col,x:400},at+.1);
}

// ---------------- the showstopper: everything at once, held still ----------------
const FZ=73.6;
function grab(k){
  k.cam({zoom:1.1+.5*k.p(70.8+1,73.6,'in'),y:390},()=>{
    vaultBack(k);plinth(k,640,640);
    const u=k.p(72,72.8,'back');
    k.actor('m',mix(150,470,u),700,1.25,{motion:'celebrate',from:72.4,emotion:'excited'});
    gravyBoat(k,mix(634,625,k.p(72.3,72.9)),mix(440,345,k.p(72.3,72.9,'back')),.6,{tilt:-12*k.p(72.3,72.9)});
  });
}
function bullet(k){
  const keys=i=>k.keys([[73.6,[640,370,80,0]],[74.4,[640,370,100,0]],[75.4,[500,440,230,-6]],[76.6,[500,430,250,-4]],[77.2,[390,300,240,-2]],[78.4,[380,300,260,0]],
    [79,[900,300,240,5]],[80.2,[910,300,260,3]],[80.8,[830,310,220,2]],[82,[830,310,240,0]],[82.8,[640,360,-40,0]]])[i];
  const cam={x:keys(0),y:keys(1),z:keys(2),roll:keys(3),aperture:10,
    focus:k.keys([[73.6,1000],[75.4,800],[77.2,1420],[79,1420],[80.8,1000],[82.6,1000]])};
  const still=fn=>()=>k.atTime(FZ,fn);
  k.bg('#160a14');
  k.stage3d(cam,[
    {z:1900,draw:still(()=>k.layer({x:640,y:360,scale:2.4},()=>k.layer({x:-640,y:-360},()=>vaultBack(k))))},
    {z:1420,draw:still(()=>{k.art(A.sub,1050,250,{scale:.9,rot:-10});k.art(A.saucer,230,270,{scale:1.2,rot:22});k.actor('z',220,330,.6,{motion:'float-flail',shadow:false})})},
    {z:1200,draw:still(()=>{k.actor('s',120,760,1.2,{motion:'surprised',from:72.5});k.actor('s2',1190,760,1.2,{motion:'surprised',from:72.5,flip:true});k.actor('b',880,720,1.15,{motion:'hands-up',from:72.5})})},
    {z:1000,draw:still(()=>{
      plinth(k,640,690);
      k.actor('m',500,720,1.3,{motion:'celebrate',from:72.4,rot:-14,emotion:'excited'});
      gravyBoat(k,690,300,.62,{tilt:34,gravy:false});
      // The gravy, leaving.
      const arc=i=>[760+i*26,268-Math.sin(i/11*Math.PI)*120+i*i*1.6];
      k.line(Array.from({length:12},(_,i)=>arc(i)),'#7a3f16',24);k.line(Array.from({length:12},(_,i)=>arc(i)),'#b86a2a',12);
      for(let i=0;i<22;i++){const [x,y]=arc(4+k.rnd(i)*9);k.circle(x+(k.rnd(i,1)-.5)*110,y+(k.rnd(i,2)-.5)*90,4+k.rnd(i,3)*13,'#96531f',{stroke:'#4a2408',width:3})}
    })},
    {z:800,draw:still(()=>{
      k.art(A.goose,40,680,{scale:.7,rot:-24});k.art(A.hatGoose,1080,230,{scale:.62,flip:true,rot:18});
      k.actor('k',310,900,1.35,{motion:'float-flail',rot:24,shadow:false});k.actor('p',1020,830,1.05,{motion:'float-flail',rot:-38,shadow:false});
    })},
    {z:640,blur:2,draw:still(()=>{for(let i=0;i<26;i++){const x=k.rnd(i,4)*1500-110,y=k.rnd(i,5)*760;if(x>440&&x<860&&y>140&&y<600)continue;k.layer({x,y,rot:k.rnd(i,6)*360},()=>k.rr(-18,-6,36,13,4,[P70.cream,P70.mustard,'#ffffff'][i%3]))}})}
  ]);
  // Notes from the edit suite, pinned to the frozen world.
  // Each note is pinned to the thing itself, projected through the moving camera.
  const note=(text,wx,wy,pz,from,to,side)=>{const u=k.inOut(from,to,.3,.15,'back');if(u<=0)return;
    const q=1000/(pz-cam.z),a=cam.roll*Math.PI/180,dx=(wx-cam.x)*q,dy=(wy-cam.y)*q,tx=640+dx*Math.cos(a)-dy*Math.sin(a),ty=360+dx*Math.sin(a)+dy*Math.cos(a),
      w=k.measure(text,{size:34,font:F,weight:400})+40,x=clamp(tx+side*260,w/2+40,1240-w/2),y=clamp(ty-130,150,560);
    k.line([[x,y],[tx,ty]],P70.cream,5);k.circle(tx,ty,12,P70.mustard,{stroke:P70.brown,width:4});
    k.layer({x,y,scale:u},()=>{k.rr(-w/2,-34,w,58,8,P70.brown,{stroke:P70.cream,width:4});k.text(text,0,8,{size:34,font:F,weight:400,fill:P70.cream})})};
  note('KYLE (HELPING)',500,470,800,74.7,76.9,1);
  note('GARY (PARKING)',230,270,1420,76.9,78.7,1);
  note('SUBMARINE (WHY)',1050,235,1420,78.7,80.6,-1);
  note('THE GRAVY (LEAVING)',900,240,1000,80.6,82.6,-1);
  k.letterbox(mix(1.78,2.39,k.p(73.6,74.4,'inOut')));
  for(const x of [1186,1204])k.rect(x,34,11,34,P70.cream);
}
function caught(k){
  k.cam({zoom:k.keys([[83,1.35],[85.4,1.35],[87,1]]),y:k.keys([[83,400],[87,360]])},()=>{
    vaultBack(k);
    k.actor('s',170,690,1.3,{motion:'arms-folded',from:83});k.actor('s2',1110,690,1.3,{motion:'arms-folded',from:83,flip:true});
    plinth(k,640,640);
    k.text('?',640,400+8*k.wave(1),{size:120,font:F,weight:400,fill:P70.mustard,stroke:P70.brown,width:10,quiet:true});
    k.actor('k',420,720,1.25,{motion:'shrug',from:83.4});k.actor('m',870,720,1.25,{motion:k.t<85.5?'concerned':'point-left',from:k.t<85.5?83:85.6});
    k.art(A.goose,960,690,{scale:.7,flip:true});
    for(let i=0;i<14;i++)k.ellipse(300+k.rnd(i)*700,665+k.rnd(i,1)*40,18+k.rnd(i,2)*30,7,'#96531f');
  });
}
// Run the whole evening backwards through a tired tape machine.
function rewind(k){
  const u=k.p(87.8,90.6,'inOut'),then=k.keys([[87.8,85],[88.3,80],[88.8,72.4],[89.4,64.2],[90,56.8],[90.6,50.6]],'linear');
  k.atTime(then,()=>film.draw(k));
  k.vhs({});
  k.rr(470,50,340,70,8,'#000000c0');k.text('◀◀ REWIND',640,98,{size:40,font:'Courier 10 Pitch',fill:'#ffffff'});
  k.bar(240,560,800,14,1-u,{back:'#ffffff44',fill:P70.mustard});
}
function truth(k){
  k.bg(P70.cream);
  sunburst(k,640,360,[P70.cream,'#ecd294'],k.t*.04);
  const q=ease.back(clamp((k.t-90.6)/.4));
  k.text('WHAT REALLY',640,320,{size:96,font:F,weight:400,fill:P70.rust,stroke:P70.brown,width:8,scale:q});
  k.text('HAPPENED',640,440,{size:96,font:F,weight:400,fill:P70.teal,stroke:P70.brown,width:8,scale:q});
}
function asking(k){
  vaultBack(k);
  const reach=k.p(96.6,97.2,'inOut');
  k.actor('s',830,720,1.35,{motion:k.t>94.5?'bow':'idle',from:94.6,flip:true});
  plinth(k,640,690);
  const w=k.p(92,92.6,'out');
  k.actor('v',mix(-100,420,w),720,1.35,{motion:w<1?'walk':'idle',from:92});
  gravyBoat(k,mix(634,480,reach),mix(490,485,reach)-70*Math.sin(reach*Math.PI),.55);
  // Meanwhile, the masterminds, outside the window of attention.
  k.layer({x:905,y:40,rot:2},()=>{k.rr(-8,-8,336,216,8,P70.cream,{stroke:P70.brown,width:5});k.layer({clip:[0,0,320,180]},()=>k.layer({scale:.25},()=>k.atTime(46+((k.t-92)%2.4),()=>plan(k))));k.rr(30,188,260,40,6,P70.brown);k.text('MEANWHILE',160,217,{size:26,font:F,weight:400,fill:P70.cream})});
}
function stroll(k){
  // She leaves through everyone else's split screen.
  const s=k.t-97.4;
  k.bg(P70.brown);
  k.split([
    {pts:quad(-10,440,400,-10),draw:()=>k.atTime(54+s,()=>P.dials(k,230))},
    {pts:quad(440,890,850,400),draw:()=>k.atTime(57.2+s*.6,()=>P.pete(k,645))},
    {pts:quad(890,1290,1290,850),draw:()=>k.atTime(59.8+s,()=>P.gary(k,1080))}
  ],{gap:12,color:P70.cream});
  const x=mix(-180,1420,k.p(97.4,101.2,'linear'));
  const who=()=>{k.actor('v',x,790,1.5,{motion:'walk',from:97.4});gravyBoat(k,x+80,510,.45)};
  k.plate(who,{silhouette:P70.cream,dx:-12,dy:-4});who();
}
function dinner(k){
  const t=k.t;
  k.split([
    {pts:quad(-10,780,700,-10),draw:()=>{k.layer({x:-260},()=>{set(k,A.cottage);k.actor('v',640,830,1.5,{motion:'idle'});k.art(A.table,640,720,{scale:1.25});gravyBoat(k,800,570,.5,{tilt:8*Math.sin(t)});k.art(A.teacup,520,570,{scale:1.6})})}},
    {pts:quad(780,1290,1290,700),draw:()=>{k.layer({x:360},()=>{vaultBack(k);tint(k,'#101a4a',.35);
      k.actor('k',540,840,1.55,{motion:t>106.5?'celebrate':'idle',from:106.6});k.actor('m',740,840,1.55,{motion:t>104.5?'point-left':'arms-folded',from:104.5});
      k.art(A.crate,540,740,{scale:1.2});k.art(A.crate,760,740,{scale:1.2})});
      k.art(A.goose,1225,700,{scale:.7,flip:true})}}
  ],{gap:14,color:P70.cream});
}
const roll=['THE GRAVY JOB','','Matthew  .  Brains','Kyle  .  Also Brains','Dials  .  Radio','Pete  .  Ran Down','Gary  .  Parked','Margo  .  Dinner','','Geese  .  Unpaid','Submarine  .  Indoors','','No gravy boats were consulted.'];
function credits(k){
  sunburst(k,640,360,['#2a140c','#35190e'],k.t*.02);
  [P70.mustard,P70.orange,P70.rust].forEach((c,i)=>k.rect(60+i*14,0,15,720,c));
  roll.forEach((r,i)=>{const y=620-(k.t-108.6)*118+i*52;if(y>-30&&y<750)k.text(r,780,y,{size:i?30:52,font:i?'Poppins':F,weight:i?600:400,fill:i?P70.cream:P70.mustard,quiet:true,small:true})});
  k.layer({clip:[150,180,340,360,20]},()=>{k.rect(150,180,340,360,P70.teal);k.layer({x:-320},()=>actorBust(k,'v',640,1.5))});
  k.rr(150,180,340,360,20,null,{stroke:P70.cream,width:8});
}
function postCredit(k){
  const t=k.t;
  k.cam({zoom:k.keys([[113.4,1],[115,1],[115.3,1.18]]),y:400},()=>{
    set(k,A.closet);
    k.actor('k',640,890,1.85,{motion:t>115?'celebrate':'idle',from:115});
    const u=k.p(114.2,115,'back');
    if(u>0)for(const sx of [-1,1]){const x=640+sx*100,y=525;
      k.ellipse(x,y,58*u,30*u,'#96531f',{stroke:'#4a2408',width:5});
      for(const [dx,dy,q] of [[-38,14,24],[-5,28,30],[34,16,22],[12,-10,26]])k.circle(x+dx*u,y+dy*u,q*u,'#96531f');
      k.ellipse(x-12,y-6,22*u,8*u,'#c98240');
      for(let i=0;i<4;i++){const a=(t*.9+i/4+sx*.1)%1;k.ellipse(x+(i-1.5)*30,y+20+a*120,8*(1-a*.5),15*(1-a*.3),'#96531f')}}
  });
  if(t>117.6){k.bg(P70.brown);gravyBoat(k,640,420,.9);k.text('THE END',640,580,{size:80,font:F,weight:400,fill:P70.cream})}
}

const shots=[
  [0,ecuBoat],[3,splitAsk],[6.8,reveal],[10.4,title],
  ...crew.map((c,i)=>[c.from,intros[i]]),
  [34,plan],[48.6,thatNight],[50,execution],[65.6,alarm],[71.8,grab],[FZ,bullet],[83,caught],[87.8,rewind],[90.6,truth],[92,asking],[97.4,stroll],[101.4,dinner],[108.6,credits],[113.6,postCredit]
];

const film=defineFilm({
  id:'the-ham-job',title:'THE GRAVY JOB',tagline:'One gravy boat. Far too much security.',seconds:119,
  cast:{
    m:CO.cast.m,k:CO.cast.k,
    d:{name:'Dials',rig:rig('2047_petite_robot_cassette_futurism')},
    p:{name:'Pete',rig:rig('2064_stocky_robot_toy_windup')},
    z:{name:'Gary',rig:rig('2215_stocky_alien_grey')},
    v:{name:'Margo',rig:rig('052_petite_formal')},
    s:{name:'Sentry',rig:rig('2009_athletic_robot_security_sentry')},
    s2:{name:'Other Sentry',rig:rig('2009_athletic_robot_security_sentry')},
    b:{name:'Night Butler',rig:rig('2001_tall_robot_service_butler')}
  },
  lines,
  draw(k){
    k.captionStyle={fill:'#fff1c8',accent:'#ffb52e',bg:'#2b160cdd'};
    let i=shots.length-1;while(i&&k.t<shots[i][0])i--;
    const t=k.t;
    // Whip pans between the crew.
    const w=[19,22,25,28,31,34].find(at=>Math.abs(t-at)<.18);
    if(w){const j=shots.findIndex(s=>s[0]===w);k.whip(w,()=>shots[j-1][1](k),()=>shots[j][1](k),{dir:j%2?1:-1})}
    else shots[i][1](k);
    k.wipe(10.4,{type:'bars',colors:[P70.mustard,P70.orange,P70.rust]});
    k.wipe(48.6,{type:'circle',color:P70.brown,dur:.5});
    k.wipe(101.4,{type:'bars',colors:[P70.teal,P70.mustard,P70.orange]});
    if(t<87.8||t>=92){k.grade('golden',t>=73.6&&t<83?.25:.3);k.grain(.14)}
    k.fade(0,.35);k.fade(118.4,119,{out:true});
  },
  sound(s){
    const funk={bpm:112,chords:'Em7 Em7 Am7 B7',drums:{kick:'x.....x.x.......',snare:'....x.......x..-',hat:'x-x-x-x-x-x-x-xx'},
      parts:[{voice:'bass',mode:'root',octave:2,pattern:'x..x..-x..x.x...',gain:.7},{voice:'organ',octave:4,pattern:'..x...x...x..x..',gain:.22},{voice:'uke',mode:'arp',octave:4,pattern:'x.xx.xx.x.xx.x..',gain:.2}],
      melody:[{voice:'brass',notes:'E5:2 -:2 G5:2 A5:4 -:2 B5:3 A5:1 G5:4 -:4 E5:2 D5:2 E5:8 -:8',loop:true,gain:.35}]};
    s.music({bpm:112,chords:'Em7',parts:[{voice:'bass',mode:'root',octave:2,pattern:'x.......x.x.....'},{voice:'strings',pattern:'x...............',length:16,gain:.25}],drums:{hat:'x...x...x...x...'}},{from:0,to:6.8,gain:.45});
    s.music(funk,{from:6.8,to:34,gain:.55});
    s.music({bpm:112,chords:'Em7 Am7',drums:{wood:'x...x...x...x...',hat:'..x...x...x...x.'},parts:[{voice:'bass',mode:'root',octave:2,pattern:'x..x....x..x....'},{voice:'marimba',mode:'arp',octave:5,pattern:'x.x.x.x.x.x.x.x.',gain:.3}]},{from:34,to:46,gain:.45});
    s.music(funk,{from:48.6,to:63.9,gain:.55});
    s.music({...funk,bpm:140,chords:'Em Fdim Em B7'},{from:66.4,to:73.5,gain:.6});
    s.music({bpm:70,chords:'Em C Am B7',parts:[{voice:'choir',pattern:'x...............',length:16,gain:.4},{voice:'strings',pattern:'x...............',length:16,gain:.4},{voice:'sub',mode:'root',octave:2,pattern:'x.......x.......',length:8},{voice:'bell',mode:'arp',octave:5,pattern:'x...x...x...x...',gain:.2}]},{from:73.8,to:83,gain:.55,fadeIn:.3});
    const bossa={bpm:100,chords:'Cmaj7 Dm7',drums:{wood:'x..x..x...x.x...',shaker:'x.x.x.x.x.x.x.x.'},parts:[{voice:'bass',mode:'fifth',octave:2,pattern:'x..xx..xx..xx..x'},{voice:'piano',pattern:'x..x..x...x..x..',gain:.25}],melody:[{voice:'whistle',notes:'E5:6 G5:2 B5:8 A5:4 F5:4 D5:8',loop:true,gain:.3}]};
    s.music(bossa,{from:92,to:108.4,gain:.5,fadeIn:.3});
    s.music(funk,{from:108.6,to:113.6,gain:.55,fadeOut:.4});
    s.music({bpm:112,chords:'Em7',melody:[{voice:'brass',notes:'B4:2 D5:2 E5:12',gain:.5}],parts:[{voice:'bass',mode:'root',octave:2,pattern:'x...............',length:16}]},{from:117.5,to:119,gain:.6});

    s.q('commercial_sparkle',.2,{gain:.5});s.q('whoosh_fast',3,{gain:.4});s.q('whoosh_fast',4.8,{gain:.25});
    s.q('riser_short',6.6,{gain:.3});s.q('goose_honk',9,{gain:.35});s.q('commercial_whoosh_in',10.3,{gain:.4});
    for(const [i,at] of [10.4,10.62,10.84,11.06].entries())s.q('impact_thud',at+.35,{gain:.2,pan:-.6+i*.4});
    s.q('station_comedy_bumper',12.7,{gain:.35});
    crew.forEach(c=>{s.q('camera_click',c.from+1.25,{gain:.55});s.q('commercial_pop',c.from+1.35,{gain:.3})});
    for(const at of [19,22,25,28,31,34])s.q('whoosh_fast',at-.15,{gain:.4});
    s.q('crowd_cheer',20,{gain:.18,to:20.9});s.q('radio_squelch',22.2,{gain:.3});s.q('truck_rev',31,{gain:.35,to:32.4});s.q('impact_crash',31.7,{gain:.3,to:32.3});s.q('cup_set_down',32.3,{gain:.4});
    for(const at of [34.1,36.4,38.9,41.4,43.9])s.q('paper_rustle',at,{gain:.3});
    s.q('gameshow_wrong',44.4,{gain:.2});
    s.bed('wind_breeze',48.6,66,.15);s.q('commercial_whoosh_in',48.4,{gain:.4});s.q('impact_boom',48.8,{gain:.25});
    s.q('station_game_show_stinger',53.2,{gain:.3});s.q('whoosh_slow',52.9,{gain:.3});
    s.q('goose_honk',57.3,{gain:.55});s.q('impact_slap',57.7,{gain:.4});s.q('whoosh_slow',55.7,{gain:.3});
    s.q('impact_metal_clang',60.4,{gain:.45});s.q('whoosh_slow',58.7,{gain:.3});s.q('whoosh_slow',62,{gain:.3});
    s.q('impact_thud',64,{gain:.45});s.q('klaxon_alarm',64.3,{gain:.3,to:67});s.q('klaxon_alarm',69.4,{gain:.16,to:71.6});
    s.q('goose_honk',66.5,{gain:.5});s.q('goose_honk',68.3,{gain:.5,rate:.7});s.q('sonar_ping',70,{gain:.5});
    for(const at of [66.5,68.3,70.1])s.q('camera_click',at,{gain:.5});
    s.q('riser_short',72,{gain:.45});s.q('sub_drop',73.6,{gain:.5});s.q('camera_click',73.6,{gain:.5});
    for(const at of [74.9,76.9,78.7,80.5])s.q('commercial_pop',at,{gain:.45});
    s.q('impact_crash',83,{gain:.5});s.q('pouring_water',83.1,{gain:.25,to:84.5});s.bed('amb_studio_room',83,92,.2);
    s.q('reverse_swell',87.6,{gain:.5});for(let i=0;i<9;i++)s.q('gameshow_wheel_tick',87.8+i*.3,{gain:.25,rate:1.6,to:88.1+i*.3});s.q('whoosh_slow',88.6,{gain:.35,rate:1.5});
    s.q('music_jazz_sting',90.6,{gain:.4});s.q('commercial_sparkle',96.6,{gain:.4});s.q('plate_clink',97.1,{gain:.45});
    s.q('goose_honk',99.2,{gain:.25});s.q('cup_set_down',101.8,{gain:.35});s.q('pouring_water',102,{gain:.2,to:104});
    s.q('impact_slap',114.2,{gain:.4});s.q('water_splash',114.3,{gain:.25});s.bed('amb_studio_room',113.6,117.5,.3);s.q('music_comedy_punctuation',116.8,{gain:.35});
  }
});
export default film;
