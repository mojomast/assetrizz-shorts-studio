// Prehistoric suburb kit: dinosaur house hunters, a volcano next door and a fixer-upper cave.
import {rnd,TAU,clamp} from '../../commercials/kit.mjs';

const INK='#2a1c16';
const line={stroke:INK,width:5};
const path=(k,build,fill,o=line)=>{k.ctx.beginPath();build(k.ctx);k.ink(fill,o)};
const eye=(k,x,y,r,{lid=0,look=0,skin}={})=>{
  k.circle(x,y,r,'#fffdf2',{stroke:INK,width:4});k.circle(x+look*r*.4,y+r*.1,r*.45,INK);k.circle(x+look*r*.4-r*.14,y-r*.08,r*.14,'#fff');
  if(lid>0)path(k,c=>{c.arc(x,y,r,Math.PI,TAU);c.lineTo(x+r,y-r+r*2*lid);c.lineTo(x-r,y-r+r*2*lid);c.closePath()},skin,{stroke:INK,width:4});
};
const leg=(k,x,h,w,fill)=>{k.rr(x-w/2,-h,w,h,w*.35,fill,line);for(let i=-1;i<=1;i++)k.circle(x+i*w*.28,-7,w*.11,'#f4ead2',{stroke:INK,width:2})};

// A frilled house hunter with three horns; faces left. pearls or tie dress it for the suburbs.
export function trike(k,{mouth=0,skin='#7fae62',shade='#5d8a47',frill='#d9824b',pearls=false,tie=false,hat,lid=.15,look=-1,bob=0}={}){
  const y=Math.sin(k.t*2.2)*4*bob;
  leg(k,-70,115,62,shade);leg(k,120,115,62,shade);
  path(k,c=>{c.moveTo(130,-210+y);c.quadraticCurveTo(250,-190+y,285,-80+y);c.quadraticCurveTo(220,-110+y,130,-90+y);c.closePath()},skin);
  k.ellipse(30,-160+y,160,108,skin,line);k.ellipse(20,-112+y,115,52,'#d9d59a');
  leg(k,-30,105,66,skin);leg(k,95,105,66,skin);
  k.layer({x:-120,y:-215+y,rot:Math.sin(k.t*1.7)*2*bob},()=>{
    for(let i=0;i<9;i++){const a=Math.PI*(.8+i*.175);k.circle(20+Math.cos(a)*108,-20+Math.sin(a)*108,19,'#f0dfae',line)}
    k.circle(20,-20,110,frill,line);k.circle(20,-20,70,'#e8a468');
    if(mouth>.05)path(k,c=>{c.moveTo(-70,26);c.lineTo(-150,42);c.quadraticCurveTo(-118,58+mouth*46,-48,48+mouth*24);c.closePath()},'#8e3a3a');
    path(k,c=>{c.moveTo(-10,-70);c.quadraticCurveTo(-90,-78,-112,-8);c.quadraticCurveTo(-132,10,-168,26);c.quadraticCurveTo(-160,50,-126,42);c.quadraticCurveTo(-60,60,0,36);c.quadraticCurveTo(40,-20,-10,-70)},skin);
    path(k,c=>{c.moveTo(-135,4);c.lineTo(-168,-46);c.lineTo(-108,-12);c.closePath()},'#f4ead2');
    for(const [x,q] of [[-72,1],[-20,.85]])path(k,c=>{c.moveTo(x,-62);c.quadraticCurveTo(x-48*q,-120*q,x-96*q,-148*q);c.quadraticCurveTo(x-22,-128*q,x+28,-70);c.closePath()},'#f4ead2');
    eye(k,-55,-30,22,{lid,look,skin});k.circle(-140,24,4,INK);
    if(hat){k.ellipse(34,-124,66,14,hat,line);k.rr(6,-168,58,46,18,hat,line);k.circle(62,-132,11,'#fff1a8',line)}
  });
  if(pearls)for(let i=0;i<9;i++){const u=i/8;k.circle(-118+u*96,-150+y+Math.sin(u*Math.PI)*36,9,'#fdf6e8',{stroke:INK,width:2.5})}
  if(tie){k.poly([[-84,-150+y],[-60,-150+y],[-66,-132+y],[-78,-132+y]],'#2f5d9a',line);k.poly([[-78,-132+y],[-66,-132+y],[-52,-62+y],[-72,-42+y],[-90,-62+y]],'#2f5d9a',line)}
}

// A very large buyer with very small arms; faces left. reach 0..1 is the best it can do.
export function rex(k,{mouth=0,skin='#b4587e',shade='#8d3f62',reach=0,bag=true,lid=.3,look=-1,bob=0}={}){
  const y=Math.sin(k.t*2)*4*bob,wag=Math.sin(k.t*1.4)*14*bob;
  path(k,c=>{c.moveTo(40,-250+y);c.quadraticCurveTo(230,-210,300,-90+wag);c.quadraticCurveTo(190,-110,50,-100+y);c.closePath()},skin);
  leg(k,70,150,74,shade);
  path(k,c=>{c.moveTo(-90,-330+y);c.quadraticCurveTo(-150,-200+y,-90,-120+y);c.quadraticCurveTo(10,-60+y,100,-130+y);c.quadraticCurveTo(140,-240+y,40,-300+y);c.lineTo(10,-380+y);c.closePath()},skin);
  path(k,c=>{c.ellipse(-62,-185+y,48,92,.15,0,TAU)},'#efc7a4',{});
  leg(k,0,140,80,skin);
  k.layer({x:-40,y:-390+y,rot:-reach*8},()=>{
    path(k,c=>{c.moveTo(20,10);c.lineTo(-150,14+mouth*54);c.quadraticCurveTo(-130,62+mouth*66,30,66);c.closePath()},mouth>.05?'#7a2438':shade);
    path(k,c=>{c.moveTo(60,40);c.quadraticCurveTo(92,-92,-20,-96);c.quadraticCurveTo(-90,-96,-110,-58);c.quadraticCurveTo(-184,-52,-188,-6);c.quadraticCurveTo(-182,22,-140,18);c.lineTo(10,16);c.closePath()},skin);
    for(let i=0;i<7;i++){const x=-166+i*24;k.poly([[x,16],[x+10,36],[x+20,16]],'#fffdf2',{stroke:INK,width:2})}
    k.line([[-172,12],[-6,14]],'#d8223f',7);
    eye(k,-48,-52,21,{lid,look,skin});k.line([[-78,-92],[-22,-80]],INK,7);k.circle(-162,-28,5,INK);
    for(const q of [0,1,2])k.line([[-62+q*13,-72],[-70+q*15,-88]],INK,3);
  });
  for(const [dx,c] of [[26,shade],[0,skin]]){
    const sx=-100+dx,sy=-245+y,hx=sx-42-reach*26,hy=sy+34-reach*84+Math.sin(k.t*13+dx)*5*reach;
    k.line([[sx,sy],[sx-30,sy+28-reach*30],[hx,hy]],INK,30);k.line([[sx,sy],[sx-30,sy+28-reach*30],[hx,hy]],c,20);
    for(const q of [-1,1])k.line([[hx,hy],[hx-18,hy+q*10]],INK,6);
    if(bag&&!dx){k.arc(hx-4,hy+26,22,-90,90,{stroke:'#4a2a1a',width:6});k.rr(hx-38,hy+28,68,52,12,'#e0b04a',line);k.circle(hx-4,hy+44,6,'#fff1a8')}
  }
}

// The homeowners' association, plated and bespectacled; faces left.
export function stego(k,{mouth=0,skin='#5b8fa8',shade='#41708a',plate='#e2a13a',lid=.35,look=-1,bob=0,clipboard=true}={}){
  const y=Math.sin(k.t*1.8)*3*bob;
  leg(k,-60,95,56,shade);leg(k,130,95,56,shade);
  path(k,c=>{c.moveTo(120,-200+y);c.quadraticCurveTo(260,-170,330,-120+y);c.quadraticCurveTo(240,-90,130,-80+y);c.closePath()},skin);
  for(const [x,h] of [[300,1],[272,-.2]])k.poly([[x,-128+y],[x+30,-190*h-100+y],[x+22,-112+y]],'#f4ead2',line);
  for(let i=0;i<7;i++){const x=-90+i*42,h=40+Math.sin(i/6*Math.PI)*78,top=-228+Math.abs(i-3)*11+y;k.poly([[x-32,top+22],[x-6,top-h*.75],[x+12,top-h],[x+34,top+22]],plate,line)}
  path(k,c=>{c.moveTo(-150,-130+y);c.quadraticCurveTo(-120,-270+y,40,-250+y);c.quadraticCurveTo(200,-230+y,180,-110+y);c.quadraticCurveTo(20,-50+y,-150,-130+y)},skin);
  leg(k,-20,92,60,skin);leg(k,95,92,60,skin);
  k.layer({x:-160,y:-150+y},()=>{
    if(mouth>.05)path(k,c=>{c.moveTo(-20,14);c.lineTo(-108,18+mouth*40);c.quadraticCurveTo(-70,48+mouth*30,0,30);c.closePath()},'#7a2438');
    path(k,c=>{c.moveTo(34,-6);c.quadraticCurveTo(10,-62,-50,-58);c.quadraticCurveTo(-108,-40,-112,10);c.quadraticCurveTo(-60,34,30,34);c.closePath()},skin);
    eye(k,-46,-24,19,{lid,look,skin});
    k.circle(-46,-24,27,null,{stroke:INK,width:5});k.circle(10,-28,20,null,{stroke:INK,width:5});k.line([[-19,-26],[-10,-28]],INK,5);
    k.line([[-92,-4],[-66,4],[-44,-2]],'#e8e4da',9);
  });
  if(clipboard)k.layer({x:-150,y:-58+y,rot:-8},()=>{k.rr(-38,-52,76,100,8,'#a5713f',line);k.rect(-30,-40,60,80,'#fffdf2');for(let i=0;i<5;i++)k.rect(-22,-30+i*14,i%2?32:44,5,'#c23b33');k.rr(-18,-60,36,16,5,'#8a8f9c',line)});
}

// A neighbourhood pterodactyl on the way past; origin = body centre.
export function ptero(k,{flap=1,skin='#c9774a'}={}){
  const f=Math.sin(k.t*7*flap);
  for(const s of [-1,1])path(k,c=>{c.moveTo(0,-6);c.quadraticCurveTo(s*80,-70-f*60,s*170,-30-f*90);c.quadraticCurveTo(s*110,0-f*30,s*90,28-f*20);c.quadraticCurveTo(s*50,6,0,24);c.closePath()},skin);
  k.ellipse(0,6,34,42,skin,line);
  path(k,c=>{c.moveTo(-8,-26);c.lineTo(-104,-4);c.lineTo(-14,6);c.quadraticCurveTo(30,-14,70,-74);c.quadraticCurveTo(20,-60,-8,-26)},'#e39a62');
  eye(k,-8,-24,11,{look:-1});
}

// The volcano next door. erupt 0..1 opens the crater and runs lava down the sides.
export function volcano(k,x,y,s=1,{erupt=0,glow=1,smoke=true}={}){
  k.layer({x,y,scale:s},()=>{
    k.circle(0,-330,240,k.rad(0,-330,240,'#ff8a2a','#ff8a2a00'),{alpha:clamp(.3*glow+erupt*.7)});
    if(smoke)for(let i=0;i<14;i++){const u=(k.t*(.16+erupt*.3)+i/14)%1,r=26+u*(80+erupt*90);k.circle(Math.sin(i*2.1+k.t*.5)*30*u+u*u*(110+rnd(i)*80),-340-u*(260+erupt*260),r,erupt>.3?'#4a3430':'#8d8290',{alpha:(1-u)*.8*Math.min(1,u*7)})}
    k.poly([[-330,0],[-190,-150],[-84,-330],[-40,-312],[0,-338],[44,-310],[90,-332],[180,-170],[340,0]],'#6b4638',line);
    k.poly([[-190,-150],[-84,-330],[-60,-200],[-120,-90]],'#835846');
    for(let i=0;i<5;i++){const u=clamp(erupt*1.7-i*.12),x0=-64+i*32;if(u>0)k.trace([[x0,-318],[x0*1.6+14,-230],[x0*2.2-18,-140],[x0*3,-2]],u,i%2?'#ffb02a':'#ff5a1f',24-i*2)}
    k.ellipse(3,-322,84,17,erupt>0?'#ffd23f':'#ff6a2a',{stroke:INK,width:4});
    if(erupt>0)for(let i=0;i<34;i++){const u=(k.t*.8+rnd(i,1))%1,vx=(rnd(i,2)-.5)*620;k.circle(vx*u,-330-u*640*(.5+rnd(i,3)*.5)+u*u*620,(5+rnd(i,4)*13)*erupt,i%3?'#ff7a22':'#ffd23f',{alpha:1-u*u})}
  });
}

// The listing itself: a boulder with a doorway. Origin = bottom centre, about 620 by 420.
export function caveHouse(k,{sign='4',glow=0,windows=true}={}){
  path(k,c=>{c.moveTo(-320,0);c.quadraticCurveTo(-330,-190,-220,-270);c.quadraticCurveTo(-190,-400,-20,-390);c.quadraticCurveTo(120,-440,210,-300);c.quadraticCurveTo(330,-240,310,0);c.closePath()},'#a58b74');
  for(let i=0;i<22;i++){const x=(rnd(i,7)-.5)*500,y=-40-rnd(i,8)*(300-Math.abs(x)*.5);k.ellipse(x,y,10+rnd(i,9)*26,6+rnd(i,10)*13,i%2?'#8f765f':'#bba28a')}
  path(k,c=>{c.moveTo(-110,0);c.lineTo(-112,-140);c.quadraticCurveTo(-104,-258,0,-262);c.quadraticCurveTo(112,-250,108,-130);c.lineTo(112,0);c.closePath()},glow>0?'#7a2c10':'#1c120f');
  if(glow>0)k.ellipse(0,-20,96,60,'#ff8a2a',{alpha:glow*.8});
  if(windows)for(const x of [-215,210]){k.ellipse(x,-160,46,52,'#2c1d18',line);k.line([[x-44,-160],[x+44,-160]],'#8a5a34',8);k.line([[x,-210],[x,-110]],'#8a5a34',8);
    k.rr(x-54,-108,108,24,6,'#8a5a34',line);for(let i=0;i<5;i++)k.circle(x-38+i*19,-114-rnd(i,x)*8,9,i%2?'#e85d75':'#ffd23f',{stroke:INK,width:2})}
  if(sign){k.rr(-30,-318,60,46,10,'#f4ead2',line);k.text(sign,0,-283,{size:34,font:'Anton',weight:400,fill:INK,quiet:true})}
  for(let i=0;i<6;i++){const x=-320+i*125;for(let j=-2;j<=2;j++)k.line([[x,4],[x+j*16,-26-rnd(i,j+3)*30]],'#4f8a4a',7)}
}

// Inside the fixer-upper: paintings, stalactites, a fire pit and a lava crack that is "lighting".
export function caveRoom(k,{lava=.5,daylight=true,fire=true}={}){
  k.bg(k.lin(0,0,0,720,'#2b1c18','#5a3d30','#382620'));
  for(let i=0;i<40;i++)k.ellipse(rnd(i,21)*1400-60,rnd(i,22)*560,30+rnd(i,23)*90,18+rnd(i,24)*50,i%2?'#00000024':'#ffffff0c');
  if(daylight){path(k,c=>{c.moveTo(930,520);c.lineTo(934,300);c.quadraticCurveTo(1040,170,1160,290);c.lineTo(1168,520);c.closePath()},k.lin(0,200,0,520,'#8fd4ee','#f6d9a0'));k.ellipse(1050,520,130,26,'#6f9a4a')}
  const paint='#d9764a';
  for(const [x,y] of [[180,330],[232,344],[280,326]]){k.circle(x,y-46,11,null,{stroke:paint,width:5});k.line([[x,y-34],[x,y]],paint,5);k.line([[x-18,y-22],[x+18,y-26]],paint,5);k.line([[x-14,y+24],[x,y],[x+14,y+24]],paint,5)}
  k.ellipse(400,315,52,26,null,{stroke:paint,width:5});k.line([[444,300],[478,278],[494,290]],paint,5);for(const q of [-30,-8,18,36])k.line([[400+q,336],[400+q,362]],paint,5);
  k.poly([[-60,570],[260,540],[700,566],[1100,536],[1340,560],[1340,800],[-60,800]],'#4a332a',line);
  if(lava>0){const pts=[[540,720],[600,664],[572,628],[668,590],[640,566]];k.line(pts,'#ff5a1f',30*lava,{alpha:.95});k.line(pts,'#ffd23f',10*lava);k.circle(600,640,210,k.rad(600,640,210,'#ff6a2a88','#ff6a2a00'),{alpha:lava*(.8+.2*Math.sin(k.t*6))})}
  for(let i=0;i<13;i++){const x=i*108-20,h=50+rnd(i,31)*120;k.poly([[x-34,-70],[x+34,-70],[x+4,h]],'#241713',line);const u=(k.t*.7+rnd(i,32))%1;if(i%3===0)k.ellipse(x+4,h+u*u*440,4,8,'#8fd4ee',{alpha:1-u})}
  if(fire)k.layer({x:250,y:600},()=>{for(let i=0;i<7;i++)k.ellipse(Math.cos(i/7*TAU)*76,Math.sin(i/7*TAU)*22,28,18,'#8d8290',line);
    for(let i=0;i<9;i++){const x=(i-4)*13,h=56+34*Math.sin(k.t*9+i*2);k.poly([[x-18,6],[x+Math.sin(k.t*7+i)*9,-h],[x+18,6]],i%2?'#ffd23f':'#ff6a2a',{alpha:.9})}});
}

// A rising sheet of lava with bubbles; level is the y of its surface.
export function lavaFlood(k,level,{alpha=1}={}){
  const pts=[];for(let x=-80;x<=1360;x+=40)pts.push([x,level+Math.sin(x*.013+k.t*2.4)*12+Math.sin(x*.031-k.t*3)*6]);
  k.poly([...pts,[1360,900],[-80,900]],k.lin(0,level,0,level+260,'#ffb02a','#ff5a1f','#a8220c'),{alpha});
  k.line(pts,'#ffe27a',8,{alpha});
  for(let i=0;i<26;i++){const u=(k.t*.6+rnd(i,41))%1,x=rnd(i,42)*1280;k.circle(x,level+20+rnd(i,43)*140,4+u*15,null,{stroke:'#ffe27a',width:3,alpha:alpha*(1-u)})}
}

// A wooden yard sign on two posts with one or two short lines.
export function yardSign(k,x,y,top,bottom,{s=1,rot=0,fill='#c23b33'}={}){
  k.layer({x,y,scale:s,rot},()=>{for(const q of [-90,90])k.rect(q-9,-110,18,110,'#8a5a34',line);k.rr(-140,-230,280,134,14,fill,line);
    k.text(top,0,-168,{size:44,font:'Anton',weight:400,fill:'#fff6e0',max:250});if(bottom)k.text(bottom,0,-122,{size:30,font:'Anton',weight:400,fill:'#ffd23f',max:250})});
}
