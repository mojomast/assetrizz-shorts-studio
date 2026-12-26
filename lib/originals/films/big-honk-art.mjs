// Art for THE BIG HONK: one poseable goose, a cardboard miniature city and props.
import {clamp,mix,rnd,TAU} from '../cine.mjs';

const INK='#1b2229';

// The goose. Feet at (x,y), about 620 units tall at s=1, faces right unless flip.
// head:[dx,dy] moves the head; open 0..1 beak; walk = step phase; lift = how high feet go.
export function goose(k,{x=640,y=600,s=1,flip=false,head=[0,0],open=0,lid=.35,walk=null,lift=40,sleep=false,shut=false,ow=5,card=false,shine=0}={}){
  const c=k.ctx,white=card?'#c9a06a':'#f8f6ee',shade=card?'#a98250':'#d8dbd4',orange=card?'#b07c3e':'#f08a2c',dark=card?'#8d6231':'#cc6a18';
  const hx=sleep?318:228+head[0],hy=sleep?-128:-540+head[1],o=ow/s;
  c.save();c.translate(x,y);c.scale(flip?-s:s,s);c.lineJoin='round';c.lineCap='round';
  const bob=walk==null?0:Math.abs(Math.sin(walk*Math.PI))*-10;
  const leg=(lx,phase,col)=>{const u=walk==null?0:Math.sin((walk+phase)*Math.PI),up=Math.max(0,u)*lift,fx=walk==null?0:Math.cos((walk+phase)*Math.PI)*-34;
    c.beginPath();c.moveTo(lx,-130+bob);c.lineTo(lx+fx-6,-62-up*.5);c.lineTo(lx+fx+6,-16-up);
    c.strokeStyle=INK;c.lineWidth=26+o*2;c.stroke();c.strokeStyle=col;c.lineWidth=26;c.stroke();
    k.poly([[lx+fx-14,-26-up],[lx+fx+72,-4-up],[lx+fx+44,-6-up],[lx+fx+54,6-up],[lx+fx+16,-2-up],[lx+fx+14,8-up],[lx+fx-22,0-up]],col,{stroke:INK,width:o})};
  leg(-54,1,dark);leg(32,0,orange);
  c.translate(0,bob);
  const body=()=>{c.beginPath();c.moveTo(-228,-292);c.bezierCurveTo(-180,-262,-170,-288,-132,-304);c.bezierCurveTo(-60,-342,70,-338,150,-290);c.bezierCurveTo(232,-236,215,-130,120,-104);c.bezierCurveTo(30,-72,-110,-90,-158,-150);c.bezierCurveTo(-180,-186,-188,-250,-228,-292);c.closePath()};
  const neck=()=>{c.beginPath();c.moveTo(105,-226);if(sleep)c.bezierCurveTo(250,-290,200,-110,hx-12,hy);else c.bezierCurveTo(240+head[0]*.2,-300,110+head[0]*.6,hy+130,hx-12,hy+12)};
  const skull=()=>{c.beginPath();c.ellipse(hx,hy,72,60,0,0,TAU)};
  // outline pass, then fill pass, so the parts join into one silhouette
  c.strokeStyle=INK;body();c.lineWidth=o*2;c.stroke();neck();c.lineWidth=92+o*2;c.stroke();skull();c.lineWidth=o*2;c.stroke();
  neck();c.strokeStyle=white;c.lineWidth=92;c.stroke();
  body();c.fillStyle=k.lin(0,-330,0,-80,white,white,shade);c.fill();
  skull();c.fillStyle=white;c.fill();
  // wing and feather ticks
  c.beginPath();c.moveTo(-140,-240);c.bezierCurveTo(-80,-292,40,-290,100,-238);c.bezierCurveTo(56,-190,-40,-168,-112,-190);c.quadraticCurveTo(-78,-196,-62,-208);c.quadraticCurveTo(-106,-204,-140,-240);c.closePath();k.ink(shade,{stroke:INK,width:o*.8});
  for(let i=0;i<7;i++){const px=-60+i*27,py=-150+Math.sin(i*2.1)*18;c.beginPath();c.arc(px,py,13,.3,2.4);k.ink(null,{stroke:shade,width:4})}
  // beak
  const a=open*.42;
  c.save();c.translate(hx+52,hy+6);
  c.save();c.rotate(a);k.poly([[0,6],[96,12],[60,30],[2,30]],dark,{stroke:INK,width:o});c.restore();
  if(open>.15)k.poly([[4,6],[70,4],[60,26*open+8]],'#8c3a46');
  c.rotate(-a*.6);c.beginPath();c.moveTo(-2,-30);c.bezierCurveTo(40,-30,104,-8,112,6);c.bezierCurveTo(90,18,40,16,2,14);c.closePath();k.ink(orange,{stroke:INK,width:o});
  k.line([[10,0],[94,6]],INK,o*.5);c.restore();
  if(card){k.circle(hx+14,hy-14,12,INK);k.text('BIGGER GOOSE',-20,-190,{size:34,font:'Comic Relief',fill:INK,quiet:true})}
  else if(sleep||shut){c.beginPath();c.arc(hx+14,hy-14,14,.15*Math.PI,.85*Math.PI);k.ink(null,{stroke:INK,width:7})}
  else{k.circle(hx+14,hy-14,15,'#ffffff',{stroke:INK,width:o*.5});k.circle(hx+17,hy-13,10,INK);k.circle(hx+21,hy-17,3.4+shine*3,'#ffffff');
    k.line([[hx-8,hy-40+lid*4],[hx+36,hy-32+lid*24]],INK,9)}
  c.restore();
}
// World position of the beak tip and the eye for a goose drawn with these options.
export const beakAt=({x,y,s,flip,head=[0,0]})=>[x+(flip?-1:1)*(228+head[0]+150)*s,y+(-540+head[1]+10)*s];

const PAL=['#d97a66','#e8b45c','#7fb0a5','#8d93c4','#c9c0a8','#b56f8c','#6f9fc0'];
// One cardboard miniature building, standing on (x,y).
export function block(k,x,y,w,h,i,{lit=.5,sign,squash=0,dim=0}={}){
  const hh=h*(1-squash*.75),col=PAL[i%PAL.length];
  k.layer({x,y,rot:squash*(rnd(i,4)-.5)*14},()=>{
    k.rect(w/2,-hh+8,12,hh-8,'#00000055');k.rect(-w/2,-hh,w,hh,col,{stroke:INK,width:2.5});k.rect(-w/2,-hh,w*.14,hh,'#ffffff30');
    const roof=i%4;
    if(roof===0)k.poly([[-w/2-6,-hh],[0,-hh-w*.34],[w/2+6,-hh]],'#8a4a44',{stroke:INK,width:2.5});
    else if(roof===1){k.rect(-w/2-5,-hh-10,w+10,12,'#4d4a5e',{stroke:INK,width:2})}
    else if(roof===2){k.rect(-w*.2,-hh-30,w*.4,30,'#8b6b4a',{stroke:INK,width:2});k.poly([[-w*.24,-hh-30],[0,-hh-52],[w*.24,-hh-30]],'#5c452c',{stroke:INK,width:2})}
    else k.line([[0,-hh],[0,-hh-46]],INK,3);
    const cols=Math.max(2,Math.floor(w/38)),rows=Math.max(1,Math.floor((hh-46)/46)),gx=w/cols;
    for(let r=0;r<rows;r++)for(let q=0;q<cols;q++){const on=rnd(i*97+r*13+q,2)<lit;k.rect(-w/2+q*gx+gx*.24,-hh+18+r*46,gx*.52,24,on?'#ffe9a0':'#35405e')}
    k.rect(-12,-30,24,30,'#4a3428');
    if(sign){k.rr(-w/2+4,-58,w-8,24,3,'#fff6de',{stroke:INK,width:2});k.text(sign,0,-41,{size:17,font:'Anton',weight:400,fill:'#a3241d',max:w-16,quiet:true})}
    if(dim)k.rect(-w/2,-hh,w+12,hh,'#1a1440',{alpha:dim});
  });
}
const SIGNS={2:'BANK',5:'SPIN CYCLE',8:'GORD & SON',11:'BINGO',13:'MORE BANK',16:'PIES',19:'PARKING'};
// A street of them from x0 to x1. hit(x) returns 0..1 squash.
export function row(k,{x0=-200,x1=1480,y=600,min=90,max=250,seed=1,lit=.45,signs=false,hit,dim=0}){
  let x=x0,i=seed;
  while(x<x1){const w=74+rnd(i,6)*80,h=min+rnd(i,7)*(max-min);block(k,x+w/2,y,w,h,i,{lit,dim,sign:signs?SIGNS[i%21]:null,squash:hit?hit(x+w/2):0});x+=w+14;i++}
  // the model base board
  k.rect(x0-60,y,x1-x0+120,14,'#7a5a3a',{stroke:INK,width:2.5});k.rect(x0-60,y+14,x1-x0+120,900,'#3a2a2c');
}
export function sky(k,{top='#2a1f5e',mid='#b4507a',low='#ffb066',moon=true,stars=0}={}){
  k.bg(k.lin(0,0,0,600,top,mid,low));
  for(let i=0;i<stars;i++)k.circle(rnd(i,1)*1280,rnd(i,2)*560,1+rnd(i,3)*1.6,'#ffffff',{alpha:.4+.5*Math.sin(k.t*2+i)**2});
  if(moon){k.circle(1060,130,90,k.rad(1060,130,90,'#fff3c466','#fff3c400'));k.circle(1060,130,44,'#fff1c9')}
  // painted backdrop clouds
  for(let i=0;i<6;i++){const x=((i*260+k.t*5)%1600)-160,y=150+rnd(i,5)*210;for(let j=0;j<4;j++)k.ellipse(x+j*44,y+Math.sin(j*2)*9,58,18,'#ffffff1c')}
}
export function searchlights(k,{y=640,alpha=.3,xs=[170,520,930]}={}){
  const c=k.ctx;c.save();c.globalCompositeOperation='screen';
  xs.forEach((x,i)=>{const a=Math.sin(k.t*(.7+i*.23)+i*2.1)*.5,dx=Math.sin(a),dy=-Math.cos(a);
    k.poly([[x-7,y],[x+7,y],[x+dx*900+110,y+dy*900],[x+dx*900-110,y+dy*900]],k.lin(x,y,x+dx*800,y+dy*800,'#fff3c4','#fff3c400'),{alpha});
    k.ellipse(x+dx*760,y+dy*760,70,28,'#fff3c4',{alpha:alpha*.35})});
  c.restore();
}
export function toast(k,x,y,s=1,{rot=0}={}){
  k.layer({x,y,scale:s,rot},()=>{const c=k.ctx,path=()=>{c.beginPath();c.moveTo(-42,40);c.lineTo(-42,-14);c.bezierCurveTo(-66,-30,-50,-56,-22,-52);c.lineTo(22,-52);c.bezierCurveTo(50,-56,66,-30,42,-14);c.lineTo(42,40);c.closePath()};
    path();k.ink('#f2c176',{stroke:'#8a4f1e',width:11});k.rr(-18,-22,36,28,6,'#ffe56b');k.line([[-10,-16],[6,-16]],'#fff7c0',5)});
}
export function muffin(k,x,y,s=1,{glow=true,bite=false}={}){
  k.layer({x,y,scale:s},()=>{
    if(glow){k.circle(0,-20,110+8*Math.sin(k.t*7),k.rad(0,-20,115,'#9dff6acc','#9dff6a00'))}
    k.poly([[-42,-20],[42,-20],[30,40],[-30,40]],'#e9c98a',{stroke:INK,width:4});for(let i=-2;i<=2;i++)k.line([[i*15,-16],[i*11,36]],'#b99355',3);
    k.ctx.beginPath();k.ctx.moveTo(-54,-18);k.ctx.bezierCurveTo(-72,-70,-20,-92,0,-78);k.ctx.bezierCurveTo(28,-96,76,-62,54,-18);k.ctx.closePath();k.ink('#c98a46',{stroke:INK,width:4});
    for(let i=0;i<6;i++)k.circle(-34+i*13,-38-rnd(i,3)*28,5,i%2?'#3d2a6b':'#7dff58');
    if(bite)k.circle(46,-52,26,'#f8f6ee');
  });
}
export function helmet(k,x,y,s=1){k.layer({x,y,scale:s},()=>{k.ctx.beginPath();k.ctx.arc(0,0,34,Math.PI,0);k.ctx.closePath();k.ink('#5d7a45',{stroke:INK,width:3});k.rect(-42,-2,84,9,'#47602f',{stroke:INK,width:2.5});k.star(0,-16,9,'#ffd23f')})}
export function balloons(k,x,y,s=1){
  const cols=['#e8453c','#ffd23f','#4aa3ff','#3ddc97','#c77dff','#ff8ac2','#ff9d2e'];
  for(let i=0;i<13;i++){const bx=x+((i%5)-2)*46*s+rnd(i,1)*24*s+Math.sin(k.t*1.7+i)*7,by=y-(170+Math.floor(i/5)*56+rnd(i,2)*30)*s;
    k.line([[x,y],[bx,by+34*s]],'#ffffffaa',1.6);k.ellipse(bx,by,28*s,35*s,cols[i%7],{stroke:INK,width:2.5});k.ellipse(bx-9*s,by-11*s,6*s,10*s,'#ffffff88')}
}
