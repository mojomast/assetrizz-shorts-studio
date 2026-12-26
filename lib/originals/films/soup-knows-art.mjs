// Reusable art for SOUP KNOWS: a sentient pot of soup, a boot, an opinionated bread roll and soup-space bits.
import {TAU,clamp,mix,rnd} from '../cine.mjs';
const INK='#2a1710';

// Pot of soup, origin = bottom centre, about 440x230. wake 0..1 raises a soup head with eyes; mouth 0..1; mood 'calm'|'cross'|'wide'; glow 0..1; specs: onion-ring glasses.
export function soupPot(k,{x=640,y=600,s=1,wake=0,mouth=0,mood='calm',look=0,glow=0,specs=true,blink=true,ripple=1}={}){k.layer({x,y,scale:s},()=>{const c=k.ctx,t=k.t;
  if(glow>0){k.circle(0,-240,430,k.rad(0,-240,430,'#ffe58acc','#ffe58a00'),{alpha:glow})}
  for(const d of [-1,1])k.rr(d*190-42,-170,84,44,20,'#9e2f22',{stroke:INK,width:7});
  k.ellipse(0,-200,205,58,'#d9563d',{stroke:INK,width:7});
  k.ellipse(0,-200,184,46,'#e88a22',{stroke:INK,width:4});
  for(let i=0;i<9;i++){const a=i*2.4+t*.25*ripple,r=40+rnd(i,3)*120;k.ellipse(Math.cos(a)*r,-200+Math.sin(a)*r*.22,13,6,i%3?'#ffb545':'#5f9c3a')}
  if(wake>0){const h=120*wake+Math.sin(t*3)*4;
    c.beginPath();c.moveTo(-140,-198);c.bezierCurveTo(-112,-206,-118,-200-h*1.35,0,-200-h*1.35);c.bezierCurveTo(118,-200-h*1.35,112,-206,140,-198);c.bezierCurveTo(70,-172,-70,-172,-140,-198);c.closePath();k.ink(k.lin(0,-200-h,0,-180,'#ffb53f','#e2801c'),{stroke:INK,width:6});
    k.ellipse(-44,-190-h*1.12,22,11,'#ffd98a',{alpha:.8});
    if(wake>.55){const ey=-205-h*.72,a=clamp((wake-.55)*3),shut=blink&&(t%3.7)<.13;
      for(const d of [-1,1]){const ex=d*40;
        if(shut)k.line([[ex-17,ey],[ex+17,ey]],INK,7,{alpha:a});
        else{k.ellipse(ex,ey,19,mood==='wide'?25:19,'#fff8e6',{stroke:INK,width:4,alpha:a});k.circle(ex+look*8,ey+2,mood==='wide'?6:9,INK,{alpha:a})}
        if(mood==='cross')k.line([[ex-d*24,ey-18],[ex+d*22,ey-34]],INK,8,{alpha:a});
        if(specs){k.circle(ex,ey+2,29,null,{stroke:'#f6e7c4',width:7,alpha:a});k.circle(ex,ey+2,33,null,{stroke:'#a8743a',width:2,alpha:a})}}
      if(specs)k.line([[-12,ey],[12,ey]],'#f6e7c4',6,{alpha:a});
      const my=-200-h*.26;
      if(mouth>.05)k.ellipse(0,my,30-mouth*6,5+mouth*20,'#5c2010',{stroke:INK,width:4,alpha:a});else k.line(mood==='cross'?[[-28,my+8],[0,my-3],[28,my+8]]:[[-28,my-3],[0,my+6],[28,my-3]],INK,6,{alpha:a});
    }
  }
  // front of the pot
  c.beginPath();c.moveTo(-205,-200);c.bezierCurveTo(-190,-122,190,-122,205,-200);c.lineTo(180,-34);c.quadraticCurveTo(170,0,130,0);c.lineTo(-130,0);c.quadraticCurveTo(-170,0,-180,-34);c.closePath();k.ink(k.lin(-200,0,200,0,'#a72f1f','#e0603f','#8f2619'),{stroke:INK,width:7});
  for(let i=0;i<7;i++){const fx=-132+i*44;k.circle(fx,-62,9,'#ffe9c9');for(let p=0;p<6;p++)k.circle(fx+Math.cos(p)*15,-62+Math.sin(p)*15,5,'#ffcf66')}
});}
// Lazy curls of steam above (x,y).
export function steam(k,x,y,s=1,alpha=.5){for(let i=0;i<4;i++){const u=(k.t*.35+i*.25)%1;k.line(Array.from({length:8},(_,j)=>[x+(i-1.5)*70*s+Math.sin(j*.9+k.t*2+i)*16*s,y-(u*170+j*15)*s]),'#fff4e0',11*s*(1-u),{alpha:alpha*Math.sin(u*Math.PI)})}}
// A single old boot, origin = centre.
export function boot(k,x,y,s=1,rot=0){k.layer({x,y,scale:s,rot},()=>{const c=k.ctx;c.beginPath();c.moveTo(-48,-78);c.lineTo(20,-78);c.lineTo(24,-6);c.quadraticCurveTo(88,0,90,38);c.lineTo(90,52);c.lineTo(-52,52);c.closePath();k.ink('#6b4226',{stroke:INK,width:6});k.rect(-54,50,146,16,'#2f2018',{stroke:INK,width:4});for(let i=0;i<4;i++)k.line([[-14,-62+i*19],[20,-52+i*19]],'#e8c27a',5);k.ellipse(-14,-79,34,9,'#3c2416',{stroke:INK,width:4})})}
// A bread roll that wakes up with its own opinions, origin = bottom centre. open 0..1 eyes, mouth 0..1.
export function breadRoll(k,x,y,s=1,{open=1,mouth=0}={}){k.layer({x,y,scale:s},()=>{const c=k.ctx;c.beginPath();c.moveTo(-170,0);c.bezierCurveTo(-200,-210,200,-210,170,0);c.closePath();k.ink(k.lin(0,-160,0,0,'#e9a54c','#b96f2a'),{stroke:INK,width:7});
  for(const d of [-60,0,60])k.line([[d-22,-128],[d+22,-150]],'#f8d69a',10);
  for(const d of [-1,1]){if(open>.05){k.ellipse(d*46,-76,22,22*open,'#fff8e6',{stroke:INK,width:4});k.circle(d*46,-76,9*open,INK)}else k.line([[d*46-18,-76],[d*46+18,-76]],INK,6);k.line([[d*22,-112-d*0],[d*72,-100]],INK,7,{alpha:open})}
  if(mouth>.05)k.ellipse(0,-34,26,4+mouth*18,'#5c2010',{stroke:INK,width:4});else k.line([[-26,-32],[26,-32]],INK,6)})}
// Spiral of soup in space with croutons, peas and carrot coins, centred at (x,y), radius r.
export function soupGalaxy(k,x,y,r,spin=0){k.layer({x,y,sy:.55,rot:-8},()=>{k.circle(0,0,r,k.rad(0,0,r,[0,'#fff0b8'],[.25,'#ffa532'],[.7,'#c2451a66'],[1,'#c2451a00']));
  for(let arm=0;arm<4;arm++)for(let i=0;i<46;i++){const u=i/46,a=arm*TAU/4+u*5.2+spin,d=u*r*.95+rnd(i,arm)*26,px=Math.cos(a)*d,py=Math.sin(a)*d,q=(i+arm)%7;
    if(q===0)k.rr(px-11,py-11,22,22,5,'#e8b766',{stroke:'#8a5a22',width:2});else if(q===1)k.circle(px,py,10,'#7cbf48');else if(q===2){k.circle(px,py,14,'#ff7a1f');k.circle(px,py,5,'#ffb066')}else k.circle(px,py,3+rnd(i,7)*5,'#ffe6a0')}})}
// Alphabet-noodle constellation: letters drift in from all over and settle into the text centred on (x,y). u 0..1.
export function noodleWords(k,text,x,y,u,{size=74,color='#ffe2a0'}={}){const o={size,font:'Archivo Black',weight:400},w=k.measure(text,o);let cx=x-w/2;
  [...text].forEach((ch,i)=>{const cw=k.measure(ch,o),q=clamp(u*1.6-i/text.length*.6),e=1-(1-q)**3,sx=rnd(i,21)*1600-160,sy=rnd(i,22)*900-90;
    if(ch!==' ')k.text(ch,mix(sx,cx+cw/2,e),mix(sy,y,e)+Math.sin(k.t*2+i)*4*e,{...o,fill:color,stroke:'#7a3410',width:9,rot:(1-e)*(rnd(i,23)*500-250),quiet:true});cx+=cw});
  if(u>.85)k.text(text,x,y,{...o,fill:color,alpha:.01});}
