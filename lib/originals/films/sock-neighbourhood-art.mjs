// Art for SOCKBERRY LANE: cut-paper sock puppets, a mitten, placards, a paper sun, paper letters and hands.
// Everything is drawn straight onto the kit; a flat offset shadow under each piece sells the paper.
import {TAU,clamp,rnd} from '../cine.mjs';

const SHADE='#3a2b4a38',INK='#3a2b4a';

// One cut-paper shape: path(ctx) traced once for its shadow, once in colour.
export function cut(k,path,fill,{dx=6,dy=8,shade=SHADE,edge='#ffffff66'}={}){
  const c=k.ctx;
  if(shade){c.save();c.translate(dx,dy);c.beginPath();path(c);c.fillStyle=shade;c.fill();c.restore()}
  c.beginPath();path(c);c.fillStyle=fill;c.fill();
  if(edge){c.strokeStyle=edge;c.lineWidth=2;c.stroke()}
}
const box=(x,y,w,h,r=0)=>c=>c.roundRect(x,y,w,h,r);
const disc=(x,y,r)=>c=>c.arc(x,y,r,0,TAU);

export const SOCKS={
  dotty:{body:'#e8665f',stripe:'#ffd166',hat:'cap'},
  pip:{body:'#4fb59a',stripe:'#fff1c9',hat:'bow'},
  argyle:{body:'#7b6fd0',stripe:'#f3a8c4',hat:'specs'},
  bo:{body:'#f2a541',stripe:'#3d6fb6',hat:'tuft'},
  lou:{body:'#4a86c8',stripe:'#f7e08a',hat:'none'}
};

// Cut-paper hand-puppet sock, front on. Origin = bottom centre, about 290 tall. mouth 0..1, lid 0..1, look -1..1.
export function puppet(k,x,y,s=1,{who='dotty',mouth=0,look=0,lid=0,brow=0,rot=0,flip=false}={}){
  const p=SOCKS[who],c=k.ctx,o=mouth*38;
  k.layer({x,y,rot,sx:flip?-s:s,sy:s},()=>{
    cut(k,c=>{c.moveTo(-58,0);c.bezierCurveTo(-66,-60,-78,-110,-72,-150);c.lineTo(72,-150);c.bezierCurveTo(78,-110,66,-60,58,0);c.closePath()},p.body);
    for(const yy of [-86,-56])k.rect(-69,yy,138,13,p.stripe);
    k.rect(-58,-22,116,22,p.stripe);for(let i=-48;i<58;i+=14)k.rect(i,-22,3,22,'#3a2b4a33');
    if(mouth>.02){cut(k,c=>c.ellipse(0,-150-o/2,68,o/2+14,0,0,TAU),'#6d2140',{shade:null,edge:null});k.ellipse(0,-146,34,o*.28+2,'#f08a9b')}
    c.save();c.translate(0,-o);
    cut(k,c=>{c.moveTo(-72,-150);c.bezierCurveTo(-92,-250,-52,-286,0,-286);c.bezierCurveTo(52,-286,92,-250,72,-150);c.quadraticCurveTo(0,-132,-72,-150);c.closePath()},p.body,{shade:o>2?null:SHADE});
    k.ellipse(48,-184,17,11,'#ff9bb088');k.ellipse(-48,-184,17,11,'#ff9bb088');
    for(const side of [-1,1]){
      const ex=side*33,ey=-252;
      cut(k,disc(ex,ey,30),'#fffdf6',{dx:3,dy:5,edge:INK});
      k.circle(ex+look*13+side*Math.sin(k.t*3.1+side)*1.5,ey+5,13,INK);k.circle(ex+look*13-4,ey,4,'#fff');
      if(lid>0)k.layer({clip:c=>c.arc(ex,ey,31,0,TAU)},()=>k.rect(ex-32,ey-32,64,64*lid,p.body));
      if(brow)k.line([[ex-24,ey-38-side*brow*11],[ex+24,ey-38+side*brow*11]],INK,8);
    }
    if(p.hat==='cap'){cut(k,c=>{c.moveTo(-56,-282);c.bezierCurveTo(-46,-336,50,-336,58,-284);c.closePath()},'#5a4b6e');cut(k,box(-2,-292,84,13,6),'#40344f')}
    if(p.hat==='bow'){for(const side of [-1,1])cut(k,c=>{c.moveTo(0,-288);c.lineTo(side*48,-316);c.lineTo(side*48,-262);c.closePath()},'#ff7aa8');cut(k,disc(0,-288,11),'#ffd166')}
    if(p.hat==='specs')for(const side of [-1,1])k.circle(side*33,-252,37,null,{stroke:'#e8b23f',width:6});
    if(p.hat==='tuft')for(let i=-2;i<=2;i++)k.line([[i*9,-282],[i*19,-320-((i+2)%2)*10]],'#c8474a',7);
    c.restore();
  });
}

// Cut-paper mitten puppet with a thumb. Origin = bottom centre.
export function mitten(k,x,y,s=1,{color='#d8506a',mouth=0,rot=0,look=0}={}){
  k.layer({x,y,scale:s,rot},()=>{
    cut(k,c=>c.ellipse(78,-112,32,54,.7,0,TAU),color);
    cut(k,c=>{c.moveTo(-64,0);c.lineTo(-74,-170);c.bezierCurveTo(-76,-300,76,-300,74,-170);c.lineTo(64,0);c.closePath()},color);
    cut(k,box(-68,-42,136,42,10),'#fff1c9');for(let i=-54;i<60;i+=18)k.rect(i,-38,5,34,'#3a2b4a22');
    for(const side of [-1,1]){cut(k,disc(side*27,-200,23),'#fffdf6',{edge:INK});k.circle(side*27+look*9,-197,10,INK)}
    k.ellipse(0,-146,24,5+mouth*20,'#6d2140');
    k.star(0,-102,19,'#ffd166');
  });
}

// A placard on a lolly stick. Origin = bottom of the stick; the board is centred 'up' above it.
export function placard(k,x,y,text,{s=1,rot=0,w=250,h=92,up=170,fill='#fff6e3',ink=INK,size=34}={}){
  k.layer({x,y,scale:s,rot},()=>{
    cut(k,box(-7,-up,14,up,5),'#c99a63');
    cut(k,box(-w/2,-up-h/2,w,h,9),fill);
    const rows=k.wrap(text,w-22,{size,font:'Poppins',weight:800});
    rows.forEach((r,i)=>k.text(r,0,-up+size*.36+(i-(rows.length-1)/2)*size*1.08,{size,font:'Poppins',weight:800,fill:ink,max:w-20,quiet:true}));
  });
}

// Paper sun with a face and turning cut rays.
export function paperSun(k,x,y,r,{mood='happy',spin=.03}={}){
  k.layer({x,y,rot:k.t*spin*360},()=>{for(let i=0;i<11;i++){const a=i/11*TAU;cut(k,c=>{c.moveTo(Math.cos(a-.18)*r*1.12,Math.sin(a-.18)*r*1.12);c.lineTo(Math.cos(a)*r*1.62,Math.sin(a)*r*1.62);c.lineTo(Math.cos(a+.18)*r*1.12,Math.sin(a+.18)*r*1.12);c.closePath()},'#ffb347',{dx:4,dy:5})}});
  cut(k,disc(x,y,r),'#ffd166');
  for(const side of [-1,1]){k.circle(x+side*r*.34,y-r*.15,r*.09,INK);k.ellipse(x+side*r*.55,y+r*.18,r*.14,r*.09,'#ff8f8f99')}
  if(mood==='happy')k.arc(x,y+r*.05,r*.4,110,250,{stroke:INK,width:r*.07});
  else k.line([[x-r*.3,y+r*.38],[x+r*.3,y+r*.38]],INK,r*.07);
}

// Ransom-note paper letters that drop in one by one; centred on x.
export function paperWord(k,word,x,y,{at=0,size=96,stagger=.07}={}){
  const colors=['#e8665f','#4fb59a','#f2a541','#7b6fd0','#4a86c8'],w=size*.82,chars=[...word],x0=x-(chars.length-1)*w/2;
  chars.forEach((ch,i)=>{
    if(ch===' ')return;const u=clamp((k.t-at-i*stagger)/.55);if(!u)return;
    const yy=y-(1-k.ease.bounce(u))*520,rot=(rnd(i,4)-.5)*14+Math.sin(k.t*2+i)*1.6;
    k.layer({x:x0+i*w,y:yy,rot},()=>{cut(k,box(-w*.46,-size*.62,w*.92,size*1.18,10),colors[i%5]);k.text(ch,0,size*.31,{size:size*.86,font:'Poppins',weight:900,fill:'#fff6e3',quiet:true})});
  });
}

// A big cut-paper hand-less hand: an open palm on a sleeve. Origin = bottom of the sleeve.
export function paperHand(k,x,y,s=1,{rot=0,flip=false,sleeve='#4a86c8'}={}){
  k.layer({x,y,rot,sx:flip?-s:s,sy:s},()=>{
    const skin='#e9b48c';
    cut(k,box(-52,-110,104,110,8),sleeve);
    for(let i=0;i<4;i++)cut(k,box(-62+i*32,-292+[22,0,4,30][i],29,120,15),skin,{dx:3,dy:4});
    cut(k,c=>c.ellipse(72,-156,19,52,.65,0,TAU),skin);
    cut(k,box(-62,-214,125,112,34),skin,{dx:3,dy:4,edge:null});
  });
}

// Flat paper cloud.
export function paperCloud(k,x,y,s=1,color='#fffaf0'){
  k.layer({x,y,scale:s},()=>cut(k,c=>{c.moveTo(-120,0);c.bezierCurveTo(-150,-50,-80,-80,-52,-54);c.bezierCurveTo(-40,-112,56,-112,62,-58);c.bezierCurveTo(100,-84,156,-42,122,0);c.closePath()},color,{dy:12}));
}
