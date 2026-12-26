// CAPTAIN LINT: a storybook pirate voyage across a flooded laundromat.
import {defineFilm,ease,clamp,mix,rnd,TAU} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import * as A from './captain-lint-art.mjs';

const SERIF={font:'Cardo',weight:700};
const lines=[
  {from:.6,to:2,who:'k',text:'Land ho!'},
  {from:2.2,to:4.2,who:'m',text:'That is a dryer.'},
  {from:4.6,to:7.2,who:null,text:'In the year the washer overflowed,'},
  {from:7.4,to:9.9,who:null,text:'two heroes set sail. Indoors.'},
  {from:10.6,to:13.2,who:'m',text:"I'm captain. I have the hat."},
  {from:13.5,to:16.4,who:'k',text:"I'm also captain. Bigger hat."},
  {from:17.4,to:20,who:null,text:'The map, drawn by Kyle from memory.'},
  {from:20.3,to:23.2,who:'k',text:'X marks the Lint Trap.'},
  {from:23.8,to:25.9,who:'k',text:'I hereby mutiny.'},
  {from:26.1,to:28.1,who:'m',text:"You can't. You're rowing."},
  {from:28.3,to:30.4,who:'k',text:'I can do both.'},
  {from:30.7,to:33.2,who:null,text:'Then came the Spin Cycle.'},
  {from:35,to:37.4,who:'m',text:'Hold on to the captain!'},
  {from:37.7,to:39.8,who:'k',text:'Which captain?!'},
  {from:41.3,to:44,who:null,text:'From the deep rose a terrible Sock.'},
  {from:44.3,to:46.2,who:'m',text:'Run him through!'},
  {from:46.5,to:49,who:'k',text:'He just misses his other one.'},
  {from:49.6,to:52.4,who:null,text:'They dove to a depth of nine inches.'},
  {from:56.6,to:59,who:'m',text:'Behold. The treasure.'},
  {from:60.4,to:62.2,who:'m',text:"It's lint."},
  {from:62.5,to:64.8,who:'k',text:"It's ALL lint!"},
  {from:65.6,to:68.2,who:null,text:'And so they were rich beyond measure.'},
  {from:70.4,to:72.8,who:'p',text:'Who flooded my laundromat?'},
  {from:73,to:74.8,who:'k',text:'The captain.'}
];

// ---------- helpers ----------
const feet=(k,id,x,y,s,o={})=>k.actor(id,x,y,s,{shadow:false,...o});
const headX=(id,x,s)=>id==='m'?x-9*s:x;
const hatted=(k,id,x,y,s,o={},h={})=>{feet(k,id,x,y,s,o);A.pirateHat(k,headX(id,x,s),y-(h.lift??373)*s,s*(h.size??.78),h)};
// Both captains, standing in the ship. Kyle's hat is the bigger one.
const crew=(k,{m={},k:kk={},big=1.5,helmets=false}={})=>{
  hatted(k,'m',-135,170,1.05,{emotion:'confident',motion:'present',...m},{size:.75});
  hatted(k,'k',140,178,1.05,{emotion:'excited',...kk},{size:.75*big,color:'#8e2b26',lift:368});
};
const sea=(k,y,o)=>A.water(k,y,o);
const hall=(k,{dy=0,scale=1}={})=>place(k,'set.laundromat',640,720+dy,{scale});
const islands=(k,y,list,t=0)=>{for(const [x,s,r] of list)place(k,'prop.washing-machine',x,y+Math.sin(k.t*1.6+x)*4+t,{scale:s,rot:r??0})};
const finish=(k,page,{gold=.22}={})=>{k.grade('golden',gold);k.vignette(.34,'40,18,0');k.grain(.1);A.bookFrame(k,{page})};

// ---------- 1. through the spyglass ----------
function flooded(k,pan){
  k.cam({x:pan,y:400,zoom:1.5},()=>{
    hall(k,{scale:1.25,dy:40});
    sea(k,525,{color:'#3f93ab',amp:7,len:90,speed:22});
    islands(k,548,[[230,.8,-8],[640,.55,6],[1060,1.15,-4]]);
    place(k,'creature.goose-captain',690+k.t*6,560,{scale:.38,flip:true});
    place(k,'prop.striped-sock',430,520+Math.sin(k.t*2)*5,{scale:.7,rot:60});
    sea(k,562,{color:'#2b748f',amp:9,len:120,speed:36,phase:40});
  });
}
function spyglass(k){
  const pan=k.keys([[0,420],[1.3,560],[2.2,800,'inOut'],[2.7,850,'inOut'],[4.2,850]]);
  flooded(k,pan);
  const r=k.keys([[0,60],[.55,305,'back'],[4.2,315]]),sx=640+Math.sin(k.t*2.3)*12,sy=350+Math.sin(k.t*3.1)*8,c=k.ctx;
  c.save();c.beginPath();c.rect(-20,-20,1320,760);c.arc(sx,sy,r,0,TAU,true);c.fillStyle='#0d0704';c.fill();c.restore();
  k.circle(sx,sy,r,null,{stroke:'#c99a34',width:22});k.circle(sx,sy,r+15,null,{stroke:'#6a3a14',width:8});
  k.line([[sx-26,sy],[sx+26,sy]],'#00000088',2);k.line([[sx,sy-26],[sx,sy+26]],'#00000088',2);
  k.arc(sx,sy,r-30,200,250,'#ffffff55',8);
  if(k.t>2.2)k.text('NOT LAND',sx+250,150,{size:34,...SERIF,fill:'#f2e2b8',rot:8,alpha:k.p(2.2,2.5),quiet:true});
  k.grain(.12);
}

// ---------- 2. the pop-up title ----------
function title(k){
  const rise=(at,fn,base=620)=>{const u=ease.back(clamp((k.t-at)/.7));if(u<=0)return;k.layer({x:640,y:base,sy:u},()=>k.layer({x:-640,y:-base},fn))};
  const push=k.tween(4.2,10,0,130,'inOut'),sway=k.tween(4.2,10,-50,50,'inOut');
  k.stage3d({x:640+sway,y:360,z:push,focus:1000},[
    {z:1700,draw:()=>k.layer({x:640,y:360,scale:2},()=>k.layer({x:-640,y:-360},()=>place(k,'set.manuscript-page',640,720,{painted:false})))},
    {z:1350,draw:()=>rise(4.3,()=>{k.circle(640,330,210,'#f2c14e');for(let i=0;i<18;i++){const a=i/18*TAU+k.t*.12;k.line([[640+Math.cos(a)*235,330+Math.sin(a)*235],[640+Math.cos(a)*330,330+Math.sin(a)*330]],'#d99a2a',12)}})},
    {z:1180,draw:()=>rise(4.6,()=>{for(const [x,s] of [[170,1.5],[1100,1.8]])place(k,'prop.washing-machine',x,590,{scale:s})})},
    {z:1000,draw:()=>rise(5,()=>{A.basketShip(k,640,565,.6,{crew:kk=>crew(kk,{m:{motion:'point'},k:{motion:'celebrate',from:5}})})})},
    {z:900,draw:()=>rise(5.4,()=>{sea(k,628,{color:'#3f93ab',amp:18,len:170,speed:50})},720)},
    {z:760,draw:()=>rise(5.8,()=>{sea(k,690,{color:'#24637e',amp:22,len:210,speed:-60})},760)}
  ]);
  if(k.t>6.1){
    const q=ease.back(clamp((k.t-6.1)/.55));
    k.layer({x:640,y:136,scale:q},()=>{k.rr(-400,-86,800,150,14,'#f2e2b8',{stroke:'#6a3a14',width:8});k.rr(-386,-72,772,122,10,null,{stroke:'#c99a34',width:3});
      k.text('CAPTAIN LINT',0,32,{size:98,...SERIF,fill:'#8e2b26',stroke:'#2a160c',width:4,tracking:4,max:740})});
    k.kinetic('A TALE OF THE LOW SEAS',640,246,{start:7,size:30,...SERIF,fill:'#3a2010',tracking:6,style:'rise'});
    for(const d of [-1,1])k.star(640+d*440,150,22*q,'#e8b63f',{rot:k.t*40*d});
  }
  finish(k,'page i');
}

// ---------- 3. under sail ----------
function voyage(k){
  const big=k.t<13.4?1:mix(1,2.5,ease.elastic(clamp((k.t-13.4)/.9)));
  const bob=Math.sin(k.t*2.2)*10,cx=k.keys([[10,520],[13.2,640,'inOut'],[13.6,760,'inOut'],[17,760]]),zoom=k.keys([[10,1],[13.2,1.06],[13.7,1.22,'inOut'],[17,1.28]]);
  k.stage3d({x:cx,y:k.keys([[13.2,360],[13.7,300,'inOut']]),z:mix(0,1,0),focus:1000,aperture:0},[
    {z:2000,draw:()=>k.layer({x:640,y:470,scale:2.2},()=>k.layer({x:-640,y:-470},()=>hall(k,{dy:-20})))},
    {z:1500,draw:()=>{sea(k,520,{color:'#6fb3c2',amp:8,len:110,speed:25});islands(k,545,[[-60,.8,-10],[1240,1,9]])}},
    {z:1000,draw:()=>k.layer({x:640,y:360,scale:zoom},()=>k.layer({x:-640,y:-360},()=>A.basketShip(k,640,480+bob,.95,{rot:Math.sin(k.t*1.5)*3,crew:kk=>crew(kk,{big,m:{motion:k.t<13.4?'present':'skeptical',emotion:k.t<13.4?'confident':'suspicious'},k:{motion:k.t<13.4?'idle':'arms-folded'}})})))},
    {z:930,draw:()=>sea(k,628,{color:'#2f7f9c',amp:16,len:180,speed:70})},
    {z:640,blur:3,draw:()=>{sea(k,690,{color:'#1f5a75',amp:20,len:230,speed:110});place(k,'prop.striped-sock',mix(1300,100,k.p(10,17,'linear')),620,{scale:1.5,rot:70+Math.sin(k.t*3)*8})}}
  ]);
  finish(k,'page ii');
}

// ---------- 4. the map ----------
const route=[[230,520],[330,440],[470,480],[560,330],[700,300],[760,450],[900,420],[1010,250]];
function chart(k){
  const z=k.keys([[17,1],[20.2,1.08],[21.4,2.3,'inOut'],[23.5,2.6]]),x=k.keys([[20.2,640],[21.4,990,'inOut']]),y=k.keys([[20.2,360],[21.4,270,'inOut']]);
  k.cam({x,y,zoom:z,rot:k.keys([[17,-3],[20.2,1],[23.5,3]])},()=>{
    k.rect(-100,-100,1480,920,'#4a2a14');place(k,'set.manuscript-page',640,720,{painted:false,scale:1.04});
    const word=(t,x,y,s=28,o={})=>k.text(t,x,y,{size:s,...SERIF,italic:true,fill:'#4a2410',quiet:true,...o});
    word('THE SEA OF SUDS',450,180,48,{italic:false});
    place(k,'prop.washing-machine',250,500,{scale:.8,rot:-6});word('Home (soggy)',240,560);
    for(let i=0;i<18;i++){const wx=150+(i*263)%960,wy=230+(i*131)%380;k.arc(wx,wy,16,200,340,'#2f6a86',3);k.arc(wx+30,wy,16,200,340,'#2f6a86',3)}
    place(k,'creature.goose-waddle',520,310,{scale:.9});word('Here be goose',520,345);
    place(k,'prop.mop-bucket',830,570,{scale:.45});word('Mop of No Return',840,610);
    place(k,'prop.striped-sock',625,400,{scale:.6});word('Sock Deep',650,500);
    const u=k.p(17.4,20.4,'linear')*(route.length-1),n=Math.floor(u),pts=route.slice(0,n+1);
    if(n<route.length-1){const [a,b]=[route[n],route[n+1]];pts.push([mix(a[0],b[0],u-n),mix(a[1],b[1],u-n)])}
    if(pts.length>1)k.line(pts,'#a3241d',7,{dash:[18,14]});
    A.basketShip(k,...pts.at(-1),.12,{name:''});
    if(k.t>20.3){const q=ease.back(clamp((k.t-20.3)/.4));k.layer({x:1010,y:250,scale:q},()=>{k.line([[-34,-34],[34,34]],'#a3241d',16);k.line([[34,-34],[-34,34]],'#a3241d',16)});
      word('LINT TRAP',1010,310,30,{italic:false,fill:'#a3241d',alpha:k.p(20.8,21.2)});word('(also snacks)',1010,336,18,{alpha:k.p(21.6,22)})}
  });
  finish(k,'page iii');
}

// ---------- 5. mutiny, in split panels ----------
function portrait(k,id,cx,s,o,h){
  k.rect(-100,-100,1480,920,k.rad(cx,300,520,id==='m'?'#f0c978':'#e59a7a',id==='m'?'#9a5a2a':'#7a2a2a'));
  k.rays(cx,300,'#ffffff18',{count:16,speed:.03});
  hatted(k,id,cx+(id==='m'?9*s:0),300+345*s,s,o,h);
}
const spoon=(k,x,y,rot,s=2)=>place(k,'prop.giant-spoon',x,y,{scale:s,rot,full:false});
function mutiny(k){
  const t=k.t,slide=at=>(1-ease.expoOut(clamp((t-at)/.4)));
  const row=Math.sin(t*6)*16;
  const kyle=o=>{portrait(k,'k',o,2.3,{emotion:t>28.3?'triumphant':'excited',motion:t>28.3?'celebrate':'hold-low',from:28.3},{size:1.15,color:'#8e2b26',lift:368});spoon(k,o+90,660,-52+row*.6)};
  const matt=o=>{portrait(k,'m',o,2.3,{emotion:t>26?'deadpan':'suspicious',motion:t>26?'point':'skeptical',from:26},{size:.78});};
  k.bg('#2a160c');
  if(t<26){k.cam({zoom:k.tween(23.5,26,1,1.14,'linear'),y:330},()=>kyle(640))}
  else{
    const a=slide(26)*-700,b=slide(26.15)*700;
    k.split([{pts:[[a,0],[a+700,0],[a+580,720],[a,720]],draw:()=>k.layer({x:a},()=>matt(320))},
      {pts:[[b+700,0],[b+1280,0],[b+1280,720],[b+580,720]],draw:()=>k.layer({x:b},()=>kyle(940))}],{gap:14,color:'#f2e2b8'});
    if(t>28.6){const q=ease.back(clamp((t-28.6)/.35));k.layer({x:640,y:150,scale:q,rot:-6},()=>{k.rr(-230,-52,460,92,10,'#f2e2b8',{stroke:'#8e2b26',width:8});k.text('ROWING MUTINY',0,12,{size:46,...SERIF,fill:'#8e2b26',quiet:true})})}
  }
  finish(k,'page iv');
}

// ---------- 6. the Spin Cycle ----------
function storm(k){
  const u=k.p(30.5,34,'linear'),roll=Math.sin(k.t*2.4)*mix(4,11,u),bob=Math.sin(k.t*3.3)*36;
  k.stage3d({x:640,y:360,z:mix(0,90,u),roll,shake:4,focus:1000},[
    {z:2000,draw:()=>k.layer({x:640,y:420,scale:2.5},()=>k.layer({x:-640,y:-420},()=>{hall(k);k.rect(-200,-200,1700,1100,'#182044',{alpha:.6})}))},
    {z:1500,draw:()=>{sea(k,470+Math.sin(k.t*2)*30,{color:'#2b5f86',amp:40,len:260,speed:180})}},
    {z:1250,draw:()=>{place(k,'prop.washing-machine',640,560,{scale:2.4});const c={x:640,y:560-2.4*62};k.circle(c.x,c.y,82,'#0c2236',{stroke:'#c9d3d8',width:14});for(let i=0;i<4;i++)k.arc(c.x,c.y,20+i*15,k.t*400+i*80,k.t*400+i*80+210,'#bfe6f5',7)}},
    {z:1000,draw:()=>A.basketShip(k,360+u*120,520+bob,.62,{rot:Math.sin(k.t*3)*12,crew:kk=>crew(kk,{big:1.9,m:{motion:'flail',emotion:'nervous'},k:{motion:'celebrate',from:30}})})},
    {z:850,draw:()=>sea(k,620+Math.sin(k.t*3)*20,{color:'#1d4a6c',amp:44,len:300,speed:-260})}
  ]);
  k.grade('cold',.55);
  asset('shot.rain').run(k,{start:30.4,count:160,wind:-420,alpha:.5,floor:660});
  finish(k,'page v',{gold:0});
}
// Inside the drum: everything goes round.
function drum(k,{boat=true}={}){
  const t=k.t,spin=(t-33)*(t-33)*.09+(t-33)*.7;
  k.bg('#0c2236');
  k.layer({x:640,y:360,rot:spin*57.3},()=>{
    k.circle(0,0,760,k.rad(0,0,760,'#0f3550','#5f8aa0','#c9d3d8'));
    for(let r=1;r<8;r++)for(let i=0;i<r*9;i++){const a=i/(r*9)*TAU+r*.35;k.circle(Math.cos(a)*r*98,Math.sin(a)*r*98,6+r*2.4,'#0b1d2c')}
    for(let i=0;i<3;i++){const a=i/3*TAU;k.layer({rot:a*57.3},()=>k.rr(200,-30,520,60,28,'#dfe7ea',{stroke:'#2a160c',width:5}))}
  });
  for(let i=0;i<14;i++){const a=spin*1.5+i*.45,r=210+(i%4)*85,x=640+Math.cos(a)*r*1.25,y=360+Math.sin(a)*r*.8;
    if(i%3===0)place(k,'prop.quarter',x,y,{scale:.35,spin:t*3+i});else place(k,'prop.striped-sock',x,y,{scale:1,rot:a*120})}
  if(!boat)return;
  const a=spin*1.1+1.6;
  A.basketShip(k,640+Math.cos(a)*190,380+Math.sin(a)*90,.56,{rot:Math.sin(a)*35+Math.sin(t*4)*8,crew:kk=>crew(kk,{big:1.9,m:{motion:'flail',emotion:'nervous'},k:{motion:'celebrate',from:33}})});
}
function whirl(k){
  if(k.t<36.2){drum(k);finish(k,'page vi',{gold:0});return}
  // the whirlpool swallows itself: drums inside drums, the ship still going round in front
  const phase=((k.t-36.2)*.7)%1,open=k.p(36.2,36.8,'out');
  drum(k,{boat:false});
  for(let i=1;i<=3;i++){const r=.56**(i-phase),R=430*r*open;if(R<4)continue;
    k.layer({clip:c=>c.arc(640,360,R,0,TAU)},()=>k.layer({x:640,y:360,scale:r,rot:(i-phase)*38},()=>k.layer({x:-640,y:-360},()=>drum(k,{boat:false}))));
    k.circle(640,360,R,null,{stroke:'#e8fbff',width:12*r+2})}
  const a=k.t*3.1;
  A.basketShip(k,640+Math.cos(a)*300,400+Math.sin(a)*130,.56+Math.sin(a)*.14,{rot:a*57.3+90,crew:kk=>crew(kk,{big:1.9,m:{motion:'flail',emotion:'nervous'},k:{motion:'celebrate',from:33}})});
  finish(k,'page vi',{gold:0});
}

// ---------- 7. the Sock ----------
function kraken(k){
  const t=k.t,up=ease.back(clamp((t-41.2)/1.1)),love=t>47.6;
  const mood=love?'happy':t>44.3?'shocked':'sad';
  const v=k.tween(41,44,1.14,1,'out');
  k.cam({zoom:t<46.4?v:k.keys([[46.4,1],[47.2,1.15,'inOut'],[49.5,1.2]]),y:k.keys([[46.4,360],[47.2,390,'inOut']]),shake:t<42.4?9:0},()=>{
    hall(k,{scale:1.1,dy:20});k.rect(-200,-200,1700,1100,'#2a1a50',{alpha:.45});
    sea(k,500,{color:'#2b6f8c',amp:12,len:130,speed:30});
    const sx=900,sy=mix(1100,575,up)+Math.sin(t*2)*10;
    place(k,'creature.sock-feelings',sx,sy,{scale:3.7,mood,rot:Math.sin(t*1.8)*4});
    sea(k,575,{color:'#25657f',amp:22,len:200,speed:60});
    A.basketShip(k,330,520+Math.sin(t*2.4)*8,.6,{crew:kk=>crew(kk,{big:1.9,m:{motion:love?'deadpan':'point',emotion:love?'deadpan':'angry',from:44.3},k:{motion:t>46.5?'present':'nervous',emotion:t>46.5?'warm':'excited',from:46.5}})});
    // the other one
    if(t>46.8){const u=ease.inOut(clamp((t-46.8)/1));place(k,'creature.sock-feelings',mix(470,690,u),mix(430,540,u)-Math.sin(u*Math.PI)*190,{scale:1.9,mood:'happy',flip:true,rot:(1-u)*360})}
    sea(k,660,{color:'#1d4f68',amp:18,len:230,speed:-80});
  });
  if(love){for(let i=0;i<9;i++){const q=((t-47.6)*.45+i*.111)%1,x=700+i*45+Math.sin(q*9+i)*20,y=420-q*300;k.layer({x,y,scale:.6+rnd(i,3)*.6,alpha:1-q},()=>{k.circle(-11,0,14,'#d9455a');k.circle(11,0,14,'#d9455a');k.poly([[-24,6],[24,6],[0,32]],'#d9455a')})}}
  finish(k,'page vii');
}

// ---------- 8. the dive ----------
function dive(k){
  const t=k.t,u=k.p(49.5,55.5,'inOut');
  const diver=(id,x,y,s,{rot=0,...o})=>k.layer({x,y:y-200,rot},()=>{feet(k,id,0,200,s,o);place(k,'creature.dive-helmet',headX(id,0,s),200+18*s,{scale:s*1.05})});
  k.stage3d({x:640,y:mix(230,470,u),z:mix(-40,120,u),focus:k.keys([[49.5,1000],[52.6,1000],[53.8,1900,'inOut']]),aperture:30},[
    {z:2600,draw:()=>k.layer({x:640,y:360,scale:3},()=>k.layer({x:-640,y:-360},()=>place(k,'set.underwater-ocean',640,720)))},
    {z:1900,draw:()=>{A.lintTrap(k,640,700,0);k.circle(640,690,420,k.rad(640,690,420,'#ffe08a88','#ffe08a00'));for(let i=0;i<10;i++)place(k,'prop.quarter',200+i*105,830+(i%3)*14,{scale:.3,spin:i})}},
    {z:1000,draw:()=>{diver('m',440+Math.sin(t)*20,mix(450,760,u),1,{motion:'idle',emotion:'confident',rot:-9});diver('k',830-Math.sin(t*1.3)*20,mix(400,780,u)+Math.sin(t*2)*14,1,{motion:'celebrate',from:49,emotion:'excited',rot:13});
      place(k,'creature.goose-captain',mix(-150,1400,k.p(49.8,55.5,'linear')),mix(330,260,u),{scale:.55})}},
    {z:620,draw:()=>{for(let i=0;i<34;i++){const x=(i*173)%1500-100,y=900-((t*(60+i%5*30)+i*97)%1000);k.circle(x,y,4+(i%5)*5,'#ffffff18',{stroke:'#d8f6ff',width:2.5})}}}
  ]);
  finish(k,'page viii',{gold:0});
}

// ---------- 9. the treasure ----------
function cavern(k,open){
  k.rect(-500,-300,2300,1400,k.rad(640,470,900,'#5a7a70','#1c3440','#08141c'));
  for(let i=0;i<9;i++)place(k,'prop.washing-machine',-260+i*225,480+(i%2)*30,{scale:1.1,rot:(i%3-1)*14,alpha:.3});
  k.godrays(640,470,{dir:-Math.PI/2,spread:2.4,alpha:.5*open,count:13});
  k.rect(-500,590,2300,500,'#6a5a3a');
  A.lintTrap(k,640,510,open);
  for(let i=0;i<16;i++)k.star(320+rnd(i,1)*640,190+rnd(i,2)*330,open*(5+9*Math.abs(Math.sin(k.t*2.5+i))),'#fff3c4',{points:4,inner:.25});
}
function reveal(k){
  const open=ease.inOut(clamp((k.t-55.9)/1.7));
  k.cam({zoom:k.tween(55.5,59.5,1.18,1,'inOut'),y:k.tween(55.5,59.5,440,360,'inOut'),shake:k.on(55.9,57.4)?5:0},()=>{
    cavern(k,open);
    hatted(k,'m',240,700,1,{motion:k.t>56.6?'present':'idle',from:56.6,emotion:'triumphant'},{size:.75});
    hatted(k,'k',1045,706,1,{motion:'idle',emotion:'excited'},{size:1.3,color:'#8e2b26',lift:368});
  });
  k.bloom(.4*open);
  finish(k,'page ix');
}
// The dolly zoom of realisation.
function realise(k){
  const v=k.vertigo(k.p(59.5,62.2,'inOut'),{from:1900,to:460});
  k.stage3d({x:640,y:360,...v},[
    {z:2000,draw:()=>k.layer({x:640,y:360,scale:4},()=>k.layer({x:-640,y:-360},()=>{cavern(k,1)}))},
    {z:1000,draw:()=>{hatted(k,'m',649,1100,2.1,{motion:'deadpan',emotion:k.t<60.4?'triumphant':'deadpan'},{size:.75})}}
  ]);
  finish(k,'page ix');
}
function rich(k){
  k.cam({zoom:k.tween(62.2,65,1.05,1.16,'out'),y:340},()=>{
    cavern(k,1);
    hatted(k,'k',640,1010,1.85,{motion:'celebrate',from:62.3,emotion:'triumphant'},{size:1.2,color:'#8e2b26',lift:368});
    for(let i=0;i<60;i++){const q=(k.t*.45+rnd(i,4))%1;k.circle(rnd(i,5)*1280+Math.sin(q*8+i)*30,-40+q*800,6+rnd(i,6)*14,['#cfcad6','#b9b4c2','#ded6dd'][i%3],{alpha:.9})}
  });
  finish(k,'page ix');
}

// ---------- 10. the illustrated ending ----------
function plateArt(k){
  k.rect(-100,-100,1480,920,'#e9d29a');k.rays(640,330,'#d8b46a',{count:24,speed:.012});
  A.lintHeap(k,640,640,1.7,{n:150});
  feet(k,'m',420,640,1.15,{motion:'arms-folded',emotion:'deadpan'});A.pirateHat(k,420-10,640-373*1.15,.9);
  feet(k,'k',820,640,1.15,{motion:'present',from:60,emotion:'triumphant'});A.pirateHat(k,820,640-368*1.15,1.6,{color:'#8e2b26'});A.lintBeard(k,820,640-326*1.15,1.2);
  place(k,'creature.goose-captain',1080,640,{scale:.7,flip:true});
}
function ending(k){
  const freeze=Math.min(k.t,66.2),q=k.p(66.2,66.7,'out');
  k.cam({zoom:mix(1,.86,q),rot:-2*q,y:mix(360,385,q)},()=>{
    k.rect(-200,-200,1700,1100,'#4a2a14');
    k.atTime(freeze,()=>{k.ctx.save();k.ctx.beginPath();k.ctx.rect(0,0,1280,720);k.ctx.clip();plateArt(k);k.ctx.restore()});
    k.grade('sepia',.75*q);
    k.rect(0,0,1280,720,null,{stroke:'#c99a34',width:22*q});
  });
  if(q>0){k.rr(330,62,620,84,10,'#f2e2b8',{stroke:'#6a3a14',width:6,alpha:q});k.text('Plate IX. Captain Lint, Rich.',640,116,{size:38,...SERIF,italic:true,fill:'#3a2010',alpha:q,quiet:true})}
  finish(k,'page x',{gold:.1});
}

// ---------- 11. low tide ----------
function lowTide(k){
  const u=k.p(69.6,71.2,'inOut'),lvl=mix(500,790,u);
  k.cam({zoom:k.tween(69.6,74.8,1,1.08,'linear'),y:370},()=>{
    hall(k,{scale:1.06,dy:6});
    A.basketShip(k,700,Math.min(lvl,520),.6,{rot:u*7,crew:kk=>crew(kk,{big:1.9,m:{motion:k.t>73?'point':'deadpan',emotion:'nervous',from:73},k:{motion:k.t>73?'point':'idle',emotion:'excited',from:73}})});
    place(k,'creature.goose-captain',1070,660,{scale:.62,flip:true});
    sea(k,lvl,{color:'#3f93ab',amp:12,len:140,speed:90,alpha:.9});
    feet(k,'p',250,700,1.25,{motion:k.t<73?'arms-folded':'skeptical',emotion:'angry'});
  });
  finish(k,'page xi');
}
function honk(k){
  k.bg(k.rad(640,330,700,'#f0c978','#7a3a1a'));k.rays(640,330,'#ffffff20',{count:18,speed:.03});
  const s=2;k.cam({zoom:k.tween(74.8,76.6,1,1.1,'out'),y:360},()=>{place(k,'creature.goose-captain',250,920,{scale:s})});
  if(k.t>75.3){const q=ease.back(clamp((k.t-75.3)/.3));k.layer({x:1000,y:200,scale:q,rot:-8},()=>k.text('honk.',0,0,{size:110,...SERIF,fill:'#f2e2b8',stroke:'#2a160c',width:12}))}
  finish(k,'page xii');
}
function theEnd(k){
  honk(k);
  const r=k.keys([[76.6,900],[77.2,190,'inOut'],[77.5,190],[77.9,0,'in']]),c=k.ctx;
  c.save();c.beginPath();c.rect(-10,-10,1300,740);c.arc(640,360,r,0,TAU,true);c.fillStyle='#1a0c06';c.fill();c.restore();
  if(k.t>77){k.text('THE END',640,k.t<77.9?640:370,{size:90,...SERIF,fill:'#f2e2b8',tracking:8,alpha:k.p(77,77.4)});
    if(k.t>78)k.text('(the goose kept the hat)',640,440,{size:34,...SERIF,italic:true,fill:'#e8b63f',alpha:k.p(78,78.4),quiet:true})}
}

// ---------- edit ----------
const turn=(at,a,b)=>[at,k=>A.pageTurn(k,at,a,b)];
const cuts=[[0,spyglass],[3.8,k=>A.pageTurn(k,4.2,spyglass,title)],[4.6,title],
  [9.6,k=>A.pageTurn(k,10,title,voyage)],[10.4,voyage],
  [16.6,k=>A.pageTurn(k,17,voyage,chart)],[17.4,chart],
  [23.5,mutiny],
  [30.4,storm],[33,k=>asset('shot.portal-reveal').run(k,{start:33,dur:1.3,x:640,y:411,r:82,from:storm,to:whirl})],[34.3,whirl],
  [40.6,k=>A.pageTurn(k,41,whirl,kraken)],[41.4,kraken],
  [49.5,dive],[55.5,reveal],[59.5,realise],[62.3,rich],
  [65,k=>A.pageTurn(k,65.3,rich,ending)],[65.7,ending],
  [69.2,k=>A.pageTurn(k,69.6,ending,lowTide)],[70,lowTide],
  [74.8,honk],[76.6,theEnd]];

export default defineFilm({
  id:'captain-lint',title:'CAPTAIN LINT',tagline:'Two captains. One basket. Nine inches of open sea.',seconds:79,
  cast:{m:asset('character.matthew-podcast'),k:asset('character.kyle-podcast'),p:asset('character.mrs-petrakis')},
  lines,
  draw(k){
    k.captionStyle={y:652,size:30,accent:'#8e2b26',fill:'#2a160c',bg:'#f2e2b8f2'};
    let shot=cuts[0][1];for(const [at,fn] of cuts)if(k.t>=at)shot=fn;
    shot(k);
  },
  sound(s){
    const shanty=asset('music.folk-ominous').tune,quest=asset('music.epic-quest').tune;
    s.bed('water_slosh',0,79,.35);
    s.q('commercial_whoosh_in',.1,{gain:.4});s.q('whistle_blow',.6,{gain:.25});s.q('gameshow_wrong',2.3,{gain:.25});
    s.music(shanty,{from:3.8,to:23.4,gain:.55,fadeIn:.3,fadeOut:.3});
    for(const at of [4,9.7,16.7,40.7,65,69.3])s.q('paper_rustle',at,{gain:.55});
    for(const at of [4.3,4.6,5,5.4,5.8])s.q('commercial_pop',at,{gain:.4});
    s.q('commercial_sparkle',6.1,{gain:.45});s.q('commercial_pop',13.4,{gain:.6,rate:.7});
    s.q('gameshow_correct',20.3,{gain:.3});s.q('whoosh_slow',20.3,{gain:.35});
    s.music(shanty,{from:23.6,to:30.2,gain:.3});
    s.q('impact_slap',23.8,{gain:.4});s.q('whoosh_fast',26,{gain:.5});s.q('impact_thud',28.6,{gain:.5});
    s.music(quest,{from:30.4,to:40.8,gain:.55,fadeOut:.4});
    s.bed('rain_heavy',30.4,40.8,.45);s.q('thunder_roll',30.6,{gain:.45});
    s.q('riser_long',33,{gain:.35});s.q('water_blast',34,{gain:.3});s.q('whoosh_slow',36.2,{gain:.45});s.q('whoosh_slow',38.2,{gain:.45,rate:.8});
    s.q('impact_boom',41.2,{gain:.5});s.q('water_splash',41.3,{gain:.55});
    s.music({bpm:70,chords:'Dm',parts:[{voice:'strings',pattern:'x...............',length:16,octave:2},{voice:'brass',pattern:'x.......x.x.....',octave:2}]},{from:41.3,to:46.4,gain:.4});
    s.q('whoosh_fast',46.8,{gain:.45});
    s.music(asset('music.documentary-wonder').tune,{from:47.6,to:55.6,gain:.5,fadeOut:.4});
    s.q('commercial_sparkle',47.6,{gain:.5});s.q('water_splash',49.4,{gain:.45});s.q('sonar_ping',50.4,{gain:.25});s.q('sonar_ping',53.4,{gain:.3});
    s.q('door_open_creak',55.9,{gain:.5,rate:.7});
    s.music(asset('music.epic-triumph').tune,{from:56,to:60.2,gain:.55});
    s.q('reverse_swell',59,{gain:.35});s.q('sub_drop',60.3,{gain:.4});
    s.music(shanty,{from:62.3,to:69.6,gain:.55,fadeOut:.3});
    s.q('crowd_cheer',62.4,{gain:.3});s.q('camera_click',66.2,{gain:.6});
    s.q('water_blast',69.7,{gain:.3,rate:.7});
    s.q('goose_honk',75.3,{gain:.6});
    s.music({bpm:120,chords:'D',parts:[{voice:'brass',pattern:'x...............',length:14},{voice:'bell',mode:'arp',pattern:'x.x.x.x.........',octave:5}],drums:{boom:'x...............'}},{from:76.6,to:79,gain:.5});
    s.q('goose_honk',78.3,{gain:.3,rate:1.25});
  }
});
