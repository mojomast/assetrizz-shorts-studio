// ONE CONTINUOUS PACKAGE. Matthew and Kyle carry one parcel across the whole
// RizzTV universe in one unbroken shot. One long world, one travelling camera,
// no cuts: every change of place happens behind something, through something or
// under the camera's own feet.
import {defineFilm,rig,draw,art,fx,ease,clamp,mix,rnd} from '../cine.mjs';
import * as CO from '../../shows/carry-on/world.mjs';
import * as DW from '../../shows/dead-weight/world.mjs';
import * as HL from '../../shows/human-in-the-loop/world.mjs';
import * as NA from '../../shows/nobody-asked/world.mjs';
import * as CO3 from '../../shows/carry-on/ep3-art.mjs';
import * as SS from '../../substandard-art.mjs';
import * as S2 from '../../substandard-art2.mjs';
import * as S3 from '../../substandard-art3.mjs';

const TAU=Math.PI*2,P=1997,H1=1123;                 // zone pitch across and down
const SPACE=3*P,SUBY=360+4*H1,HALL=4*P;
const GOLD='#e6c37a',IVORY='#f7f0df';

const SET={
  office:CO.office(),terminal:CO.terminal(),laundry:NA.laundromat({night:true}),module:DW.module(),
  exterior:DW.exterior({station:false}),ocean:S2.ocean(),sub:SS.bay(),
  hall:HL.auditorium({screen:[['DELIVERY DAY',84,'#ffffff'],['one parcel. one take.',40,'#bff0e0']]})
};
const PROP={
  dog:CO.dog(),gnome:CO.gnome(),keith:CO3.hatted(),goose:S3.hatGoose(),plainGoose:S3.smallGoose(),saucer:DW.saucer(),
  toilet:DW.toilet(),washer:NA.washerProp(),lunch:HL.lunch(),sandwich:CO.sandwich(),blob:DW.blob('#e8643f'),
  helmet:DW.helmet(),toolbox:DW.toolbox(),vacuum:DW.vacuum()
};

// ---------------------------------------------------------------- the route
// Where the walkers are. The camera follows this, plus offsets of its own.
const PATH_X=[[0,0],[11,0],[14,200],[21,P-130],[24,P],[29,P+120],[37,2*P-60],[40,2*P],[44.5,2*P],[44.51,SPACE],
  [72,SPACE],[82,SPACE+120],[88,HALL],[106,HALL],[108.2,SPACE],[111,SPACE-500],[112.6,SPACE-640],[115.4,0],[120,0]];
const PATH_Y=[[0,360],[44.5,360],[60.5,360],[63.4,360+H1],[66.2,360+2*H1],[69,360+3*H1],[72.4,SUBY],[106.6,SUBY],[110,360],[120,360]];
function track(list,t){
  if(t<=list[0][0])return list[0][1];
  for(let i=1;i<list.length;i++)if(t<list[i][0]){const [a,x]=list[i-1],[b,y]=list[i];return mix(x,y,ease.inOut(clamp((t-a)/(b-a))))}
  return list.at(-1)[1];
}
const px=t=>track(PATH_X,t);
// Height: the drop through five worlds is one smooth fall, not a stop at every floor.
function py(t){
  if(t>=60.5&&t<72.4){const u=(t-60.5)/11.9,s=u<.5?2*u*u:1-2*(1-u)**2;return mix(360,SUBY,mix(u,s,.65))}
  return track(PATH_Y,t);
}
const smooth=(t,a,b)=>ease.inOut(clamp((t-a)/(b-a)));
const bump=(t,a,b,c,d)=>smooth(t,a,b)*(1-smooth(t,c,d));

// Camera offsets: [time, dx, dy, lens] relative to the walkers.
const RIG=[
  [0,-150,90,3300],[1.2,-150,90,3100],[3.6,-20,0,1000],[7.4,120,-20,1080],[10.4,0,0,1050],[11,170,-100,1800],[12.6,170,-100,1850],
  [14,0,0,930],[20,0,0,930],[23.5,60,0,1060],[26.4,60,0,1060],[28,-525,165,1550],[30.4,-525,165,1600],[31.8,0,0,1000],
  [37,0,0,1000],[40,120,0,1000],[44.5,120,0,1000],[44.6,0,0,1000],[49,0,0,1000],[56,0,0,1050],[57.3,-240,-20,1420],[59.2,-240,-20,1460],[60.5,0,0,1000],
  [63,0,0,900],[71,0,0,900],[73,0,0,1000],[76,70,-20,1250],[79,70,-20,1250],[81,-40,0,960],[86,0,0,960],[88,0,0,1000],
  [91,190,-20,1320],[93.4,190,-20,1380],[94.2,0,0,1000],[97,0,0,1000],[101.6,0,0,1000],[102.9,-70,0,1200],[104,40,-10,1240],[105.4,0,0,1000],[108,0,0,930],[115,0,0,930],[116.4,30,20,1150],[120,30,20,1220]
];
function camera(t){
  let i=1;while(i<RIG.length-1&&t>=RIG[i][0])i++;
  const [a,ax,ay,al]=RIG[i-1],[b,bx,by,bl]=RIG[i],u=ease.inOut(clamp((t-a)/(b-a)));
  const o={x:px(t)+mix(ax,bx,u),y:py(t)+mix(ay,by,u),lens:mix(al,bl,u),roll:0};
  // Weightless: one full barrel roll, pushing in so the set always fills the frame.
  if(t>50&&t<57){const r=smooth(t,50,57);o.roll=360*r;o.lens*=1+.8*Math.min(1,Math.min(r,1-r)*5)}
  // The camera refuses to be cut.
  const dodge=(at,dx,dy,rl)=>{const q=bump(t,at-.34,at,at+.45,at+.95);o.x+=dx*q;o.y+=dy*q;o.roll+=rl*q};
  dodge(97.7,-430,0,-13);dodge(99.3,0,-170,9);dodge(100.9,380,60,15);
  o.lens*=1+.3*Math.max(bump(t,97.4,97.8,98.2,98.8),bump(t,99,99.4,99.8,100.4),bump(t,100.6,101,101.4,102));
  return o;
}

// ---------------------------------------------------------------- drawing help
// Art centred at world (x,y) on a plane at depth z, sized to read at `screen` scale.
const place=(k,doc,x,y,scale,{rot=0,alpha=1,flip=false,anchor='bottom'}={})=>k.art(doc,x,y,{scale,rot,alpha,flip,anchor});
const Z=1300;
function setAt(k,doc,x,y){place(k,doc,x,y+561.6,1.56)}
const near=(c,x,y,rx=2400,ry=1700)=>Math.abs(c.x-x)<rx&&Math.abs(c.y-y)<ry;

function sky(k,x,y){
  const top=y-H1/2-4,h=H1+8;
  k.rect(x-1000,top,2000,h,k.lin(0,top,0,top+h,'#0a1730','#3f78b8','#9fd4ea','#f7d9a8'));
  for(let i=0;i<16;i++){const cx=x-860+rnd(i,1)*1720,cy=top+260+rnd(i,2)*780,r=50+rnd(i,3)*80,dx=Math.sin(k.t*.4+i)*30;
    for(let j=0;j<4;j++)k.ellipse(cx+dx+j*r*.8-r,cy+(j%2)*-24,r,r*.55,'#ffffff',{alpha:.75})}
}
function seam(k,x,y,kind){ // the floor between two storeys
  if(kind==='hatch'){k.rect(x-1000,y-34,2000,68,'#4a5b66',{stroke:'#1b2229',width:6});for(let i=0;i<20;i++)k.circle(x-960+i*101,y,9,'#c9d3d8')
  }else if(kind==='waves'){for(let n=0;n<3;n++){const pts=[[x-1000,y+240]];for(let i=0;i<=40;i++)pts.push([x-1000+i*50,y-30+n*34+Math.sin(i*.9+k.t*3+n)*18]);pts.push([x+1000,y+240]);k.poly(pts,['#5fb3c4cc','#2f8098cc','#1d6078'][n])}
  }else{k.rect(x-1000,y-60,2000,120,k.lin(0,y-60,0,y+60,'#8b9aa3','#4a5b66','#2b3a44'),{stroke:'#10181d',width:6});for(let i=0;i<22;i++){k.circle(x-960+i*92,y-34,8,'#c9d3d8');k.circle(x-960+i*92,y+34,8,'#c9d3d8')}}
}
function sets(k,c){
  const z0=[[SET.office,0,360],[SET.terminal,P,360],[SET.laundry,2*P,360],[SET.module,SPACE,360],[SET.exterior,SPACE,360+H1],[SET.ocean,SPACE,360+3*H1],[SET.sub,SPACE,SUBY],[SET.hall,HALL,SUBY]];
  if(near(c,SPACE,360+2*H1,1900,1100))sky(k,SPACE,360+2*H1);
  for(const [doc,x,y] of z0)if(near(c,x,y,1900,1100))setAt(k,doc,x,y);
  if(near(c,SPACE,360+H1*.5,1900,800))seam(k,SPACE,360+H1*.5,'hatch');
  if(near(c,SPACE,360+H1*2.5,1900,800))seam(k,SPACE,360+H1*2.5,'waves');
  if(near(c,SPACE,360+H1*3.5,1900,800))seam(k,SPACE,360+H1*3.5,'hull');
  // Walls where zones meet.
  for(const [x,y,col,lip] of [[.5*P,360,'#8a7a5c','#c9b98e'],[1.5*P,360,'#5b6a72','#aebcc4'],[2.5*P,360,'#4a5b66','#c9d3d8'],[3.5*P,SUBY,'#2b393b','#8b9aa3']]){
    if(!near(c,x,y,1700,1100))continue;
    k.rect(x-95,y-640,190,1280,col,{stroke:'#10181d',width:6});k.rect(x-95,y-640,26,1280,lip);k.rect(x+69,y-640,26,1280,lip);
    for(let i=0;i<9;i++)k.circle(x,y-520+i*130,9,lip);
  }
}

// ---------------------------------------------------------------- people
const PIPE=SPACE+720;
const suited=(t,id)=>t>=44.5&&!(t>80&&(t>=88||640+(PIPE-camera(t).x)*1000/520<=(id==='m'?500:800)));
const carrying=t=>t<93.4;
const walking=t=>(t>12.4&&t<26.6)||(t>30.4&&t<40)||(t>72.4&&t<88.4)||(t>106.8&&t<115.4);
// Screen-space home positions of the two leads at lens 1000.
function leads(t){
  const bob=walking(t)?Math.abs(Math.sin(t*5.6))*9:0,bob2=walking(t)?Math.abs(Math.sin(t*5.6+1.5))*9:0;
  const m={x:500,y:642-bob,rot:0},k={x:800,y:646-bob2,rot:0};
  const float=bump(t,44.5,46,59.6,60.5),fall=bump(t,60.6,62,71,72.6);
  if(float){m.y-=float*(70+28*Math.sin(t*1.3));m.rot+=float*9*Math.sin(t*.8);k.y-=float*(95+34*Math.sin(t*1.1+2));k.rot+=float*(-14*Math.sin(t*.7+1))}
  if(fall){m.y-=fall*40;m.rot+=fall*14*Math.sin(t*2.1);k.y-=fall*60;k.rot-=fall*22*Math.sin(t*1.7);m.x-=fall*30;k.x+=fall*40}
  return {m,k};
}
function emotionFor(t,id){
  if(t<12.5)return id==='m'?'confident':'excited';
  if(t>27&&t<31)return 'nervous';
  if(t>61&&t<72)return id==='m'?'confident':'excited';
  if(t>93.5&&t<103)return 'nervous';
  return id==='m'?'confident':'excited';
}
function lead(k,c,id){
  const t=k.t,h=leads(t)[id],who=suited(t,id)?id+'x':id,x=px(t)+h.x-640,y=py(t)+h.y-360;
  const float=(t>44.5&&t<60.6)?'float':(t>=60.6&&t<72.4)?'float-flail':null;
  let motion=float??(id==='m'&&carrying(t)?(walking(t)?'stride':'carry'):(walking(t)?'march':'auto'));
  if(id==='k'&&!float){
    if(t>26.6&&t<29.4)motion='point-left';else if(t>40.2&&t<42.6)motion='point';else if(t>93.5&&t<100)motion='surprised';
    else if(t>104.6&&t<106.6)motion='celebrate';else if(t>117.2)motion='shrug';
  }
  if(id==='m'&&t>93.6&&t<103)motion='surprised';
  if(!float&&t>=115.4&&id==='m')motion='surprised';
  // Kyle's mid-crisis stroll: he alone moves while the world is frozen.
  let ox=0;if(id==='k'){ox=-bump(t,101.7,102.5,103.3,104.1)*150}
  k.actor(who,x+ox,y,1.2,{motion,emotion:emotionFor(t,id),feet:!float&&t<60,shadow:!float,rot:h.rot,gaze:'camera'});
}
function parcel(k,x,y,s=1,rot=0){
  k.layer({x,y,scale:s,rot},()=>{
    k.rr(-78,-52,156,104,9,k.lin(0,-52,0,52,'#d9ae74','#b4844c'),{stroke:'#1b2229',width:4});
    k.rect(-13,-52,26,104,'#ecd6a2');k.rect(-78,-7,156,14,'#ecd6a2');
    k.rr(-62,-40,124,44,4,'#fffaf0',{stroke:'#1b2229',width:2});
    k.text('TO: THE EDITOR',0,-22,{size:13.5,weight:800,fill:'#1b2229',quiet:true});k.text('DO NOT CUT',0,-5,{size:15,weight:900,fill:'#a3241d',quiet:true});
  });
}
function package_(k){
  const t=k.t;if(!carrying(t))return;const {m}=leads(t),x=px(t)+m.x-640,y=py(t)+m.y-360;
  let dx=0,dy=-228,rot=0;
  const loose=bump(t,46,48,58.6,60.2),fall=bump(t,60.8,62.4,70.6,72.4);
  if(loose){dx+=loose*(190+40*Math.sin(t*.9));dy-=loose*(70+40*Math.sin(t*1.4));rot=loose*(t-46)*38}
  if(fall){dx+=fall*150;dy+=fall*(70+30*Math.sin(t*2));rot+=fall*Math.sin(t*1.9)*40}
  parcel(k,x+dx,y+dy,1.05,rot%360);
}

// The growing procession behind them: [kind, joins at, screen x, screen y]
const FOLLOW=[['keith',32,60,560],['toilet',55,60,470],['bex',76,160,600],['officer',30,255,600],['editorless',47,405,515],['gnomes',36,60,645],['dog',21,325,620],['goose',26.2,185,628],['saucer',64,300,200]];
function follower(k,kind,x,y){
  const t=k.t,hop=Math.abs(Math.sin(t*7+x))*(walking(t)&&t<106?16:4);
  if(kind==='dog')place(k,PROP.dog,x,y-44-hop,1.15,{anchor:'bottom'});
  if(kind==='goose')place(k,PROP.goose,x,y-hop,.62,{rot:Math.sin(t*7)*4});
  if(kind==='keith')place(k,PROP.keith,x,y-hop*.5,1.1,{rot:Math.sin(t*5)*5});
  if(kind==='gnomes')for(let i=0;i<4;i++)place(k,PROP.gnome,x-90+i*56,y-Math.abs(Math.sin(t*7+i*1.3))*22,.9);
  if(kind==='editorless')k.actor('c',x-40,y+55,1,{motion:t>84?'march':'float',emotion:'angry',feet:false,shadow:false,rot:t<72?Math.sin(t)*25:0});
  if(kind==='toilet')place(k,PROP.toilet,x-20,y+(t>72?80:Math.sin(t*1.6)*30),.95,{rot:t>72?0:Math.sin(t)*30});
  if(kind==='saucer'){const yy=y+Math.sin(t*2.2)*20;place(k,PROP.saucer,x,yy,1);k.actor('al',x,yy+18,.3,{shadow:false,feet:false,motion:'big-wave',from:64})}
  if(kind==='bex')k.actor('bx',x,y+6-hop*.4,.92,{motion:'march',emotion:'deadpan'});
  if(kind==='officer')k.actor('o',x,y-hop*.4,.95,{motion:t>84||walking(t)?'march':'auto',emotion:'suspicious'});
}
function procession(k,bx=px(k.t),by=py(k.t)){
  const t=k.t;
  const afloat=bump(t,44.5,46,59.6,60.5)+bump(t,60.6,62,71,72.6);
  
  for(const [kind,at,sx,sy] of FOLLOW){
    if(t<at)continue;
    const enter=(1-ease.out(clamp((t-at)/2.2)))*-520;
    // On plane z 1150, so they are a step behind the leads and drift in parallax.
    const x=bx+(sx-640+enter)*1.15,y=by+(sy-360-afloat*(60+45*Math.sin(t*1.2+sx)))*1.15;
    k.layer({x,y,rot:afloat*12*Math.sin(t*.9+sx),scale:kind==='officer'||kind==='bex'||kind==='editorless'||kind==='saucer'?1.15:1.55},()=>follower(k,kind,0,0));
  }
}

// Set pieces that live in the world at the walkers' depth.
function fixtures(k,c){
  const t=k.t;
  // Linda hands it over.
  if(t<22)k.actor('l',490,650,1.15,{motion:t<8?'present':'auto',emotion:'impatient'});
  // The washing machine that is also a corridor.
  if(near(c,2*P,360,1800,900)&&t<46){
    const x=2*P+430,y=470;
    k.rr(x-190,y-225,380,440,26,k.lin(x-190,0,x+190,0,'#f7faf9','#c3d0d4'),{stroke:'#1b2229',width:6});
    k.rr(x-166,y-204,332,60,10,'#26343b');k.text('SHORTCUT (WOOL)',x,y-163,{size:28,weight:900,fill:'#ffd23f',quiet:true});
    k.circle(x,y+25,148,'#8b9aa3',{stroke:'#1b2229',width:6});k.circle(x,y+25,118,k.rad(x,y+25,118,'#2f6f96','#0d2a44','#04101c'),{stroke:'#1b2229',width:4});
    for(let i=0;i<5;i++){const a=t*5+i*TAU/5;k.ellipse(x+Math.cos(a)*76,y+25+Math.sin(a)*76,22,12,['#e8543f','#ffd23f','#f4f0e4','#5eb7e6','#c8407f'][i])}
  }
  // The Editor and his lectern.
  if(near(c,HALL,SUBY,1900,900)&&t>84&&t<112){
    const x=HALL+1060-640,y=SUBY+650-360;
    k.actor('e',x,y-10,1.28,{motion:t>93.4&&t<101?'present':t>104.4?'think':'auto',emotion:'deadpan',flip:false});
    k.poly([[x-92,y-150],[x+92,y-150],[x+66,y+90],[x-66,y+90]],k.lin(x-92,0,x+92,0,'#7a5030','#4a2f1c'),{stroke:'#1b120c',width:5});
    k.rr(x-108,y-172,216,28,6,'#a87448',{stroke:'#1b120c',width:4});k.rr(x-78,y-116,156,42,5,GOLD,{stroke:'#1b120c',width:3});k.text('THE EDITOR',x,y-87,{size:22,weight:900,fill:'#1b120c',quiet:true});
  }
  // Lunch, left behind since the first scene.
  if(near(c,0,360,1800,900)){
    if(t<12||t>=108){const x=330,y=600,gone=t>=116.6;
      k.rect(x-80,y,160,16,'#8a5a3a',{stroke:'#1b2229',width:3});k.rect(x-64,y+16,12,90,'#5c3d26');k.rect(x+52,y+16,12,90,'#5c3d26');
      if(!gone)place(k,PROP.lunch,x,y-28,1.3,{anchor:'bottom'});}
  }
  if(t>=115&&near(c,0,360)){k.actor('l',470,650,1.15,{motion:t>117.6?'present':'arms-folded',emotion:'impatient'})}
}

// Scissors, golden, jaws open 0..1, pointing left.
function scissors(k,x,y,s,open,rot=0){
  k.layer({x,y,scale:s,rot},()=>{
    for(const d of [1,-1])k.layer({rot:d*(4+open*26)},()=>{
      k.poly([[-250,-4*d],[-20,-24*d],[20,-6*d],[10,12*d],[-60,10*d]],k.lin(0,-24*d,0,12*d,'#fff0b8','#b8862f'),{stroke:'#3b2a0c',width:4});
      k.line([[0,0],[86,24*d]],'#c99a3c',22);k.ellipse(120,42*d,48,34,null,{stroke:'#3b2a0c',width:28});k.ellipse(120,42*d,48,34,null,{stroke:'#d9a94a',width:20});
    });
    k.circle(0,0,13,'#5c4316',{stroke:'#fff0b8',width:4});
  });
}
function props(k){
  const t=k.t;
  // Scissors come out of the parcel on the lectern.
  if(t>=93.4&&t<106){
    const lx=HALL+420,ly=SUBY+110;
    parcel(k,lx,ly-6,.95);
    for(const d of [-1,1])k.layer({x:lx+d*62,y:ly-56,rot:d*(20+smooth(t,93.4,94)*95)},()=>k.rect(d<0?0:-70,-8,70,16,'#d9ae74',{stroke:'#1b2229',width:3}));
    if(t<96.8){const u=ease.back(clamp((t-93.7)/1.4));scissors(k,lx-20,ly-40-u*235,.3+u*.65,Math.abs(Math.sin(t*5))*(t>95.6?1:.25),90);
      if(t>94.6)k.burst(lx-20,ly-280,94.7,{color:'#ffe9a4',count:16,r0:80,r1:250,dur:1})}
  }
  // Kyle's sandwich, and what becomes of it.
  // Lunch, recovered.
  if(t>=116.6){const h=leads(t).k;place(k,PROP.lunch,px(t)+h.x-640+62,py(t)+h.y-360-150,1.5)}
  if(t>=101.8&&t<106){
    const x=HALL-30,y=SUBY-30;
    if(t<104){const u=smooth(t,101.8,102.6);place(k,PROP.sandwich,mix(HALL+10,x,u),mix(SUBY+60,y,u),2.6)}
    else{const u=ease.out(clamp((t-104)/.8));for(const d of [-1,1])k.layer({x:x+d*u*85,y:y+u*u*45,rot:d*u*40,clip:[d<0?-120:0,-90,120,180]},()=>place(k,PROP.sandwich,0,0,2.6))}
  }
}

// Foreground: things that pass close to the lens and hide the joins.
function foreground(k,c){
  const at=(x,y,fn)=>{if(near(c,x,y,800,700))k.layer({x,y},fn)};
  // 1: a filing cabinet.
  at(.5*P,360,()=>{k.rr(-105,-330,210,700,14,k.lin(-105,0,105,0,'#3b4248','#6f7a80','#2b3136'),{stroke:'#0c0f11',width:8});for(let i=0;i<4;i++){k.rr(-80,-290+i*160,160,130,8,'#59636a',{stroke:'#1b2229',width:5});k.rr(-34,-250+i*160,68,20,6,'#c9d3d8')}});
  // 2: a potted palm.
  at(1.5*P,360,()=>{for(let i=0;i<9;i++){const a=-2.9+i*.36+Math.sin(k.t*1.4+i)*.04;k.ctx.beginPath();k.ctx.moveTo(0,-10);k.ctx.quadraticCurveTo(Math.cos(a)*190,-10+Math.sin(a)*260,Math.cos(a)*270,-10+Math.sin(a)*170+90);k.ink(null,{stroke:i%2?'#14482c':'#1f5c38',width:44})}k.rect(-22,-30,44,300,'#4a3420');k.poly([[-100,180],[100,180],[70,380],[-70,380]],'#7c3f28',{stroke:'#1b0c06',width:6})});
  // 3: a fat drain pipe in the submarine, where the spacesuits come off.
  at(PIPE,SUBY,()=>{k.rect(-105,-460,210,920,k.lin(-90,0,90,0,'#3a2412','#c08a4e','#5c3a1f'),{stroke:'#140c06',width:8});for(const y of [-250,0,240]){k.rr(-128,y,256,44,10,'#8d5c30',{stroke:'#140c06',width:6});for(let i=0;i<5;i++)k.circle(-84+i*42,y+22,7,'#e8c08a')}});
  // 4: a washer, tumbling past on the way home.
  at(1.45*P,360,()=>{if(k.t>108)place(k,PROP.washer,0,170,3.2,{rot:k.t*40%20-10})});
}

// Things falling with them down through five worlds.
function debris(k,c){
  const t=k.t;if(t<61||t>72.6)return;
  const items=[[PROP.toilet,120,1.3,1.1],[PROP.gnome,1060,1.2,.6],[PROP.plainGoose,200,.7,.8],[PROP.washer,1130,1.3,1.4],[PROP.gnome,340,.9,1.7],[PROP.toolbox,930,1.4,.9],[PROP.keith,1010,1.1,2.1],[PROP.vacuum,260,1.6,1.3]];
  items.forEach(([doc,sx,s,sp],i)=>{
    const u=((t-61)*.22*sp+rnd(i,5))%1.3,y=c.y-560+u*900,x=c.x+sx-640+Math.sin(t*1.5+i)*40;
    place(k,doc,x,y,s,{rot:(t*(40+i*13))%360*(i%2?1:-1)});
  });
}
function bubbles(k,c){
  const t=k.t;if(t<67||t>84)return;
  for(let i=0;i<60;i++){const y=c.y+420-((t*(90+rnd(i,2)*180)+rnd(i,3)*900)%900),x=c.x-700+rnd(i,1)*1400+Math.sin(t*3+i)*12;
    if(y>360+2.5*H1)k.circle(x,y,3+rnd(i,4)*11,'#ffffff22',{stroke:'#cfefff99',width:2,alpha:bump(t,67,68,79,84)})}
}
// Splash where sky meets sea.
function splash(k,c){
  const t=k.t,y=360+2.5*H1;if(Math.abs(c.y-y)>900||t<62)return;
  const u=clamp((t-66.9)/1.6);if(u<=0||u>=1)return;
  for(let i=0;i<70;i++){const a=-Math.PI*(.08+rnd(i,1)*.84),v=300+rnd(i,2)*600,q=u*1.4;
    k.circle(SPACE+Math.cos(a)*v*q+(rnd(i,3)-.5)*240,y+Math.sin(a)*v*q+500*q*q,(5+rnd(i,4)*16)*(1-u),'#e8fbff')}
}

// While the blades hang open, everyone but Kyle holds perfectly still.
function still(k,fn){if(k.t>101.6&&k.t<104)k.atTime(101.6,fn);else fn()}

// ---------------------------------------------------------------- the shot
function world(k,c){
  const t=k.t;
  k.stage3d({x:c.x,y:c.y,lens:c.lens},[
    {z:Z,draw:()=>{sets(k,c)}},
    {z:1160,draw:()=>{}},
    {z:1150,draw:()=>{still(k,()=>k.t>=106?procession(k,HALL,SUBY):procession(k))},blur:bump(t,88.6,90.4,93.2,94)*7},
    {z:1000,draw:()=>{still(k,()=>{fixtures(k,c);lead(k,c,'m');package_(k)});debris(k,c);splash(k,c);lead(k,c,'k');props(k);bubbles(k,c)},blur:bump(t,27.6,28.8,30.2,31.2)*9},
    {z:520,draw:()=>{if(t>12&&t<112){const fc={x:c.x,y:c.y};foreground(k,fc)}}}
  ]);
  // Red alert, breathing slowly.
  if(t>72&&t<87)k.rect(0,0,1280,720,'#ff2a1a',{alpha:bump(t,72,73,85,87)*(.07+.07*Math.sin(t*TAU*.6))});
  // Water sloshing about the knees.
  const wl=bump(t,73,77,83,87);
  if(wl>0){const y=720-wl*150,pts=[[-20,740]];for(let i=0;i<=26;i++)pts.push([i*51-20,y+Math.sin(i*.8+t*3)*10]);pts.push([1300,740]);k.poly(pts,'#4aa3c066');k.line(pts.slice(1,-1),'#d9f4ff',4,{alpha:.7})}
}
// The push into the washer: the next world is already waiting inside the drum.
function portal(k){
  const t=k.t,u=smooth(t,42.2,45.6),c={x:2*P+120,y:360,lens:1000,roll:0};
  const zoom=1+u*u*8,sx=640+(2*P+430-c.x),sy=495;
  const cx=mix(sx,640,smooth(t,42.2,44.6)),cy=mix(sy,360,smooth(t,42.2,44.6)),r=118*zoom;
  k.cam({x:sx+(640-cx)/zoom,y:sy+(360-cy)/zoom,zoom},()=>world(k,c));
  const reveal=smooth(t,42.6,43.6);
  k.layer({clip:ctx=>ctx.arc(cx,cy,Math.min(r,900),0,TAU),alpha:reveal},()=>{
    k.rect(0,0,1280,720,'#04101c');
    const s=Math.max(u,.02);
    k.layer({x:mix(cx,640,u),y:mix(cy,360,u),scale:mix(.3,1,s),rot:(1-u)*-200},()=>k.layer({x:-640,y:-360},()=>{
      const c2={x:SPACE,y:360,lens:1000,roll:0},h=leads(t);
      k.stage3d(c2,[{z:Z,draw:()=>setAt(k,SET.module,SPACE,360)},{z:1150,draw:()=>procession(k,SPACE,360)},
        {z:1000,draw:()=>{for(const id of ['m','k'])k.actor(id+'x',SPACE+h[id].x-640,h[id].y,1.2,{motion:'float',feet:false,shadow:false,rot:h[id].rot,emotion:id==='m'?'confident':'excited'});
          parcel(k,SPACE+h.m.x-640,h.m.y-228,1.05)}}]);
    }));
  });
  if(r<900)k.circle(cx,cy,r,null,{stroke:'#c9d3d8',width:10*zoom*.6});
}
function shot(k){
  const t=k.t;
  if(t>=42.2&&t<45.6)return portal(k);
  const c=camera(t);
  if(c.roll)k.cam({rot:c.roll},()=>world(k,c));else world(k,c);
}

// ---------------------------------------------------------------- titles and counter
function title(k){
  const t=k.t;if(t<13.2||t>20.6)return;
  const out=smooth(t,19.6,20.6),a=1-out;
  k.rect(0,0,1280,720,'#0a0806',{alpha:.5*bump(t,13.2,14,19.4,20.4)});
  k.layer({y:-out*60,alpha:a},()=>{
    const w=ease.out(clamp((t-13.4)/5));
    k.text('ONE CONTINUOUS',640,190,{size:66,font:'Cardo',weight:400,fill:IVORY,tracking:6+w*14,alpha:clamp((t-13.4)/.8),shadow:[0,3,12,'#000c']});
    k.line([[640-430*w,222],[640+430*w,222]],GOLD,2);
    k.kinetic('PACKAGE',640,380,{start:14.1,stagger:.11,dur:.6,by:'char',style:'rise',size:180,font:'GFS Baskerville',weight:400,fill:GOLD,tracking:10,shadow:[0,5,20,'#000e']});
    k.line([[640-430*w,416],[640+430*w,416]],GOLD,2);
    k.text('filmed entirely in one take, against advice',640,462,{size:32,font:'Lora',italic:true,weight:400,fill:IVORY,alpha:clamp((t-15.4)/.6),shadow:[0,2,10,'#000']});
  });
}
const NOTES=[[0,'so far, so good'],[9,'do not blink'],[20,'since the title'],[33,'a personal best'],[45,'washing machine included'],[57,'gravity not included'],[66,'still dry-ish'],[78,'unbelievable'],[88,'call our mums'],[98,'dodged: 1'],[99.6,'dodged: 2'],[101.2,'dodged: 3'],[105,'sandwiches do not count'],[111,'we are very tired']];
function counter(k){
  const t=k.t,note=NOTES.findLast(n=>n[0]<=t)[1],since=NOTES.findLast(n=>n[0]<=t)[0];
  k.rr(1086,12,172,46,8,'#000000d0',{stroke:GOLD,width:2});
  k.text('CUTS:',1140,45,{size:27,font:'Cardo',weight:700,fill:IVORY,quiet:true,tracking:2});
  // A drum that trembles towards 1 at frightening moments and thinks better of it.
  const wob=Math.max(bump(t,29,29.3,29.6,30),bump(t,96.2,96.8,97,97.4),bump(t,117.9,118.2,118.4,118.8));
  k.layer({clip:[1188,16,56,38]},()=>{k.rect(1188,16,56,38,'#f4ecd8');k.text('0',1216,47-wob*24,{size:36,font:'Cardo',fill:'#14100a',quiet:true});k.text('1',1216,85-wob*24,{size:36,font:'Cardo',fill:'#a3241d',quiet:true})});
  k.text(note,1068,43,{size:22,font:'Lora',italic:true,weight:400,fill:GOLD,align:'right',alpha:clamp((t-since)/.3)});
}
const CREDITS=[['ONE CONTINUOUS PACKAGE',106.6],['Editor ..... unemployed',108.4],['Camera ..... please send water',110.1],['No cuts were harmed',112.2]];
function credits(k){
  const t=k.t;if(t<106.6||t>114.8)return;
  const row=CREDITS.findLast(r=>r[1]<=t),i=CREDITS.indexOf(row),end=CREDITS[i+1]?.[1]??114.8;
  const a=bump(t,row[1],row[1]+.25,end-.25,end);
  k.rr(240,100,800,74,8,'#000000a8',{alpha:a});k.text(row[0],640,150,{size:40,font:'Cardo',weight:400,fill:i?IVORY:GOLD,alpha:a,max:760});
}

export default defineFilm({
  id:'one-take',title:'ONE CONTINUOUS PACKAGE',tagline:'Two couriers. One parcel. Zero cuts.',seconds:120,
  cast:{
    m:CO.cast.m,k:CO.cast.k,mx:DW.cast.mx,kx:DW.cast.kx,l:CO.cast.l,o:CO.cast.o,c:DW.cast.c,bx:NA.cast.b,
    e:{name:'The Editor',rig:rig('2001_tall_robot_service_butler')},
    al:{name:'Visitor',rig:rig('2215_stocky_alien_grey')}
  },
  motions:[
    // Legs that step on the spot while the world goes by, with and without a parcel.
    {id:'stride',name:'Walking with a load',duration:1.12,loop:true,keys:[0,.25,.5,.75,1].map((at,i)=>({at,left_wrist:[120,-170-(i%2)*8],right_wrist:[-120,-170-(i%2)*8],left_ankle:i===1?[-14,-70]:[0,0],right_ankle:i===3?[14,-70]:[0,0]}))},
    {id:'march',name:'Walking',duration:1.12,loop:true,keys:[0,.25,.5,.75,1].map((at,i)=>({at,left_wrist:i===1?[-40,-40]:i===3?[30,-20]:[0,0],right_wrist:i===3?[40,-40]:i===1?[-30,-20]:[0,0],left_ankle:i===1?[-14,-70]:[0,0],right_ankle:i===3?[14,-70]:[0,0]}))}
  ],
  lines:[
    {from:.8,to:3.2,who:'l',text:'One package.'},
    {from:3.8,to:7.2,who:'l',text:'Across everything. In one take.'},
    {from:7.6,to:10.2,who:'m',text:'I will not even blink.'},
    {from:10.6,to:13,who:'k',text:'I am gonna blink SO much.'},
    {from:21.6,to:23.8,who:'o',text:'Anything to declare?'},
    {from:24,to:26.2,who:'m',text:'Zero cuts.'},
    {from:26.7,to:29.2,who:'k',text:'That goose is following us.'},
    {from:29.6,to:33.6,who:'m',text:'Do not look. Looking is how you get cuts.'},
    {from:35,to:37.8,who:'k',text:'Now there are gnomes.'},
    {from:39.8,to:42.6,who:'k',text:'Shortcut! Through the wool wash!'},
    {from:46,to:48.6,who:'m',text:'See? Saved us a minute.'},
    {from:49,to:51.4,who:'k',text:'The package is floating.'},
    {from:52,to:54.6,who:'m',text:'The package is leading.'},
    {from:57,to:59.6,who:'c',text:'Why is there a goose on my station?'},
    {from:61.4,to:63.4,who:'k',text:'We are falling!'},
    {from:63.8,to:67.4,who:'m',text:'Falling is just walking downwards. Keep going.'},
    {from:74.4,to:77.2,who:'k',text:'Is everyone still behind us?'},
    {from:77.6,to:79.6,who:'m',text:'Do. Not. Look.'},
    {from:88.6,to:91,who:'m',text:'Delivery for The Editor.'},
    {from:91.4,to:94.4,who:'e',text:'At last. My scissors.'},
    {from:95,to:97.4,who:'e',text:'Now... we CUT.'},
    {from:97.8,to:99.6,who:'m',text:'Camera! Duck!'},
    {from:101.8,to:104,who:'k',text:'Here. Cut this instead.'},
    {from:104.6,to:106.8,who:'e',text:'...Triangles. Lovely.'},
    {from:110.6,to:113.4,who:'m',text:'It was NEXT DOOR?!'},
    {from:115.2,to:117.2,who:'k',text:'Got my lunch.'},
    {from:117.5,to:119.9,who:'l',text:'Great. Take two?'}
  ],
  draw(k){
    const t=k.t;
    k.captionStyle={y:696,size:28,accent:GOLD,fill:IVORY,bg:'#000000c4'};
    shot(k);
    // One grade that changes its mind as slowly as the camera changes rooms.
    const g=(name,a)=>{if(a>.01)k.grade(name,a)};
    g('golden',.32*(1-smooth(t,16,23))+.3*smooth(t,114,116));
    g('tealOrange',.4*bump(t,18,24,38,44));
    g('cold',.34*bump(t,45,48,60,63)+.22*bump(t,66,70,82,87));
    g('technicolor',.35*bump(t,86,90,105,107));
    // Prestige light.
    if(t>88&&t<106)k.spot([[640,430,640],[1070,400,380],[330,420,380]],{dark:.45*bump(t,88,90,104,106)});
    if(t>61&&t<68)k.flare(1010,150,{alpha:.45*bump(t,61,62,66,68),color:'#ffd9a0'});
    if(t>93.6&&t<97)k.godrays(560,60,{alpha:.22*bump(t,93.6,94.4,96,97),color:'#ffe9a4'});
    // The snips: enormous blades close on the lens, and miss.
    for(const [at,x,y,rot] of [[97.7,1120,330,0],[99.3,660,640,-90],[100.9,170,300,180]]){
      if(t<at-.55||t>at+.5)continue;
      const u=ease.expoOut(clamp((t-(at-.55))/.5)),away=smooth(t,at+.1,at+.5),a=rot*Math.PI/180;
      scissors(k,x+Math.cos(a)*(1-u+away)*700,y+Math.sin(a)*(1-u+away)*700,2.3,t<at?1:0,rot);
      k.burst(x-Math.cos(a)*420,y-Math.sin(a)*420,at,{color:'#fff0b8',count:14,r0:30,r1:200});
    }
    // The fourth snip, held in mid air while Kyle makes lunch arrangements.
    if(t>=101.6&&t<105){
      const inU=ease.out(clamp((t-101.6)/.6)),shut=t>=104;
      scissors(k,mix(1500,850,inU),325,1.05,shut?0:.95);
      k.burst(600,330,104,{color:'#fff0b8',count:18,r0:60,r1:260,dur:.7});
    }
    k.grain(.07);
    k.letterbox(2.2);
    title(k);
    counter(k);
    credits(k);
    k.fade(0,.5);
    k.fade(119.3,120,{out:true});
  },
  sound(s){
    // The theme: a patient walking figure that never stops, because neither can we.
    const walk={bpm:108,chords:'Dm Bb F C',drums:{wood:'x...x...x...x...',shaker:'..x...x...x...x.'},
      parts:[{voice:'bass',mode:'root',octave:2,pattern:'x.......x.....x.',gain:.6},{voice:'pluck',mode:'arp',octave:4,pattern:'x.x.x.x.x.x.x.x.',gain:.3},{voice:'strings',octave:3,pattern:'x...............',length:15,gain:.28}],
      melody:[{voice:'piano',notes:'D5:6 F5:2 A5:8 G5:6 F5:2 D5:8 C5:6 E5:2 F5:8 E5:12 -:4',loop:true,gain:.38}]};
    s.music(walk,{from:0,to:27.6,gain:.45,fadeIn:.3});
    s.music({bpm:108,chords:'Dm Gm Dm A',parts:[{voice:'strings',octave:3,pattern:'x...............',length:15,gain:.4},{voice:'marimba',mode:'root',octave:3,pattern:'x..x..x...x.x...',gain:.4}],drums:{wood:'x.....x.........'}},{from:27.6,to:33.6,gain:.4});
    s.music(walk,{from:33.8,to:42.4,gain:.48});
    s.music({bpm:90,chords:'Bbmaj7 F Gm7 F',parts:[{voice:'pad',octave:4,pattern:'x...............',length:16,gain:.5},{voice:'bell',mode:'arp',octave:5,pattern:'x..x..x..x..x...',gain:.22}],
      melody:[{voice:'choir',notes:'F5:16 A5:16 G5:16 C5:16',loop:true,gain:.3}]},{from:44,to:60.6,gain:.5,fadeIn:1});
    s.music({bpm:144,chords:'Dm C Bb A',drums:{kick:'x...x...x...x...',tom:'....x.......x.x.',crash:'x...............................'},
      parts:[{voice:'brass',octave:3,pattern:'x.......x.......',length:6,gain:.45},{voice:'strings',mode:'arp',octave:5,pattern:'xxxxxxxxxxxxxxxx',gain:.28},{voice:'bass',mode:'root',octave:2,pattern:'x.x.x.x.x.x.x.x.'}]},{from:61,to:72.4,gain:.48,fadeIn:.5});
    s.music(walk,{from:72.8,to:88,gain:.45,fadeIn:.4});
    s.music({bpm:96,chords:'Dm Bb Gm A',parts:[{voice:'strings',octave:3,pattern:'x...............',length:16,gain:.4},{voice:'bass',mode:'root',octave:2,pattern:'x...x...x...x...'}]},{from:88,to:95,gain:.3});
    s.music({bpm:152,chords:'Dm Dm Eb Eb',drums:{kick:'x..x..x.x..x..x.',snare:'....x.......x...'},parts:[{voice:'saw',mode:'root',octave:2,pattern:'xxxxxxxxxxxxxxxx',gain:.35},{voice:'strings',octave:4,pattern:'x.......x.......',length:3,gain:.45}]},{from:96.8,to:101.5,gain:.5});
    s.music({bpm:144,chords:'F C Dm Bb',drums:{kick:'x...x...',hat:'..x.'},parts:[{voice:'pluck',mode:'arp',octave:4,pattern:'xxxxxxxx',gain:.35},{voice:'bass',mode:'root',octave:2,pattern:'x.x.x.x.'}],melody:[{voice:'piano',notes:'D5:3 F5:1 A5:4 G5:3 F5:1 D5:4 C5:3 E5:1 F5:4 E5:8',loop:true,gain:.45}]},{from:106.4,to:110.4,gain:.48});
    s.music(walk,{from:113.4,to:117.3,gain:.42});
    s.music({bpm:60,chords:'D',parts:[{voice:'strings',octave:3,pattern:'x',length:8,gain:.5}],melody:[{voice:'bell',notes:'D5:2 F#5:2 A5:2 D6:6',gain:.5}]},{from:118.6,to:120,gain:.4});
    for(let t=12.6;t<40;t+=.56)if(t<26.4||t>30.6)s.q('footstep_tile',t,{gain:.16,pan:Math.round(t/.56)%2?-.3:.3});
    for(let t=72.8;t<88;t+=.56)s.q('footstep_metal',t,{gain:.14,pan:Math.round(t/.56)%2?-.3:.3});
    s.bed('amb_office',0,19,.25);s.bed('amb_restaurant',19,33,.12);s.bed('dishwasher_hum',33,43,.3);s.bed('station_offair_hum',44,60,.1);s.bed('wind_storm',60.5,67,.45);s.bed('water_slosh',67,87,.3);s.bed('sub_hull_hum',72,87,.25);s.bed('klaxon_alarm',73,76,.12);s.bed('amb_banquet_hall',87,106,.18);s.bed('wind_breeze',106,115,.4);s.bed('amb_office',115,120,.25);
    s.q('camera_click',.1,{gain:.6});s.q('paper_rustle',2,{gain:.4});s.q('commercial_whoosh_out',2.6,{gain:.4});
    s.q('commercial_sparkle',14.2,{gain:.3});s.q('whoosh_slow',16.4,{gain:.4});s.q('goose_honk',26.4,{gain:.5,pan:-.6});s.q('goose_honk',29.3,{gain:.45,pan:-.2});
    s.q('commercial_pop',36,{gain:.45,pan:-.5});s.q('riser_short',41,{gain:.4});s.q('water_splash',42.8,{gain:.45});s.q('whoosh_slow',44,{gain:.5});
    s.q('commercial_whoosh_in',50,{gain:.5,rate:.6});s.q('commercial_whoosh_out',54,{gain:.45,rate:.6});s.q('goose_honk',57.2,{gain:.4,pan:-.4});
    s.q('impact_metal_clang',60.3,{gain:.45});s.q('whoosh_fast',61,{gain:.6});s.q('sub_drop',66.4,{gain:.45});s.q('water_splash',67,{gain:.7});s.q('impact_thud',72.4,{gain:.6});s.q('sonar_ping',73.4,{gain:.35});
    s.q('crowd_gasp',94,{gain:.5});s.q('commercial_sparkle',93.8,{gain:.5});s.q('riser_short',95.6,{gain:.45});
    for(const at of [97.7,99.3,100.9,104]){s.q('whoosh_fast',at-.45,{gain:.45});s.q('impact_metal_clang',at,{gain:.45,rate:1.7})}
    s.q('crowd_oooh',101.6,{gain:.35});s.q('crowd_applause_small',104.6,{gain:.35});s.q('whoosh_slow',106.6,{gain:.55});s.q('whoosh_slow',108.4,{gain:.5,rate:1.4});s.q('whoosh_fast',112.8,{gain:.55,rate:.6});
    s.q('impact_thud',115.3,{gain:.45});s.q('cork_pop',116.6,{gain:.5});s.q('gameshow_wrong',118,{gain:.2});
  }
});
