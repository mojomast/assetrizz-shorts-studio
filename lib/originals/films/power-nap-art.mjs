// Reusable art for POWER NAP: bed, duvet, trophy, sports-movie type and training cards.
import {ease,clamp,mix,rnd,TAU} from '../cine.mjs';

// Side-view single bed; x = centre, y = mattress top, w = length. Headboard on the left.
export function bed(k,x,y,w=720,{frame='#8a4a2f',sheet='#f2ead8'}={}){
  const l=x-w/2,r=x+w/2;
  k.rr(l-34,y-150,42,300,14,frame,{stroke:'#3a1f16',width:4});k.rr(r-8,y-60,36,210,12,frame,{stroke:'#3a1f16',width:4});
  k.rect(l+4,y+52,w-8,42,frame,{stroke:'#3a1f16',width:4});k.rr(l,y,w,62,20,sheet,{stroke:'#8d8570',width:3});
  for(const p of [l+40,r-56])k.rect(p,y+94,18,46,'#3a1f16');
}
// Quilted duvet with a soft breathing top edge, from x0 to x1.
export function duvet(k,x0,x1,y,{h=130,color='#e4572e',fold='#ffd8a8',breath=0}={}){
  const c=k.ctx;c.beginPath();c.moveTo(x0,y+h);c.lineTo(x0,y+18);c.bezierCurveTo(x0+60,y-30-breath,(x0+x1)/2,y+6,x1-50,y+8-breath*.4);c.quadraticCurveTo(x1,y+14,x1,y+50);c.lineTo(x1,y+h);c.closePath();k.ink(color,{stroke:'#6b2412',width:4});
  for(let i=1;i<6;i++){const q=mix(x0,x1,i/6);k.line([[q,y+22],[q-22,y+h-6]],'#00000030',3)}
  k.rr(x0-12,y+10-breath*.5,46,h-10,18,fold,{stroke:'#8a5a2a',width:3});
}
// Golden cup trophy on a plinth with an engraved plate; origin = bottom centre.
export function trophy(k,x,y,s=1,{plate='BEST NAP'}={}){
  k.layer({x,y,scale:s},()=>{
    const g=k.lin(-90,0,90,0,'#a86b0c','#ffe27a','#c98b12','#fff1a8','#9a5f08');
    k.rr(-86,-52,172,52,6,'#3b241a',{stroke:'#1c100b',width:3});k.rr(-60,-42,120,30,4,g);k.text(plate,0,-20,{size:19,font:'Anton',weight:400,fill:'#3b241a',max:110,quiet:true});
    k.rect(-16,-104,32,54,g);k.ellipse(0,-52,50,10,g);
    for(const d of [-1,1])k.arc(d*78,-205,40,d<0?180:0,d<0?360:180,{stroke:g,width:14});
    const c=k.ctx;c.beginPath();c.moveTo(-86,-250);c.lineTo(86,-250);c.bezierCurveTo(80,-140,40,-104,0,-100);c.bezierCurveTo(-40,-104,-80,-140,-86,-250);c.closePath();k.ink(g,{stroke:'#7a4a06',width:4});
    k.ellipse(0,-250,86,13,'#8a5a0a',{stroke:'#ffe27a',width:4});k.star(0,-180,30,'#fff6c8');
  });
}
// Eighties sports-movie chrome lettering: extruded, two-tone, slanted.
export function chrome(k,text,x,y,size,{u=1,max,face=['#fff6d0','#ffb22e','#a01c4a','#ff8a3a'],edge='#2a0b33'}={}){
  if(u<=0)return;
  k.layer({x,y,scale:mix(2.2,1,ease.expoOut(clamp(u))),alpha:clamp(u*3),skew:-.2},()=>{
    const o={size,font:'Anton',weight:400,max};
    for(let i=12;i>0;i--)k.text(text,i*1.6,i*1.6,{...o,fill:edge,quiet:true});
    k.text(text,0,0,{...o,stroke:edge,width:14,fill:edge,quiet:true});
    k.text(text,0,0,{...o,fill:k.lin(0,-size*.78,0,0,[0,face[0]],[.45,face[1]],[.52,face[2]],[1,face[3]])});
  });
}
// Training-montage slam card: "DAY 9 / SHEEP DRILLS" on slanted bars, top left.
export function dayCard(k,start,day,name,{x=40,y=44}={}){
  const u=ease.expoOut(clamp((k.t-start)/.35));if(u<=0)return;
  k.layer({x:x-(1-u)*700,y,skew:-.2},()=>{
    k.rect(20,0,230,82,'#ffd23f');k.text(day,135,64,{size:62,font:'Anton',weight:400,fill:'#2a0b33',max:210});
    const w=k.measure(name,{size:42,font:'Anton',weight:400})+48;k.rect(20,88,w,58,'#c2185b');k.text(name,44,131,{size:42,font:'Anton',weight:400,fill:'#fff',align:'left'});
  });
}
// Big sports stopwatch; origin = centre of the dial. secs shown as MM:SS, sweep hand included.
export function stopwatch(k,x,y,r,secs,{label='NAP',hot=false}={}){
  k.layer({x,y},()=>{
    k.rr(-r*.16,-r*1.3,r*.32,r*.3,6,'#c9ced8',{stroke:'#222',width:3});k.circle(0,0,r,'#dfe3ea',{stroke:'#1b1b28',width:6});k.circle(0,0,r*.84,hot?'#ffe36e':'#17172a');
    for(let i=0;i<60;i+=5){const a=i/60*TAU;k.line([[Math.sin(a)*r*.7,-Math.cos(a)*r*.7],[Math.sin(a)*r*.8,-Math.cos(a)*r*.8]],hot?'#17172a':'#8f93b8',3)}
    const a=(secs%60)/60*TAU;k.line([[0,0],[Math.sin(a)*r*.68,-Math.cos(a)*r*.68]],'#ff4d5e',5);
    const s=Math.floor(secs),txt=`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
    k.rr(-r*.66,-r*.2,r*1.32,r*.46,8,'#000d');k.text(txt,0,r*.17,{size:r*.42,font:'DejaVu Sans Mono',fill:'#8dffb0',quiet:r<80});
    k.text(label,0,r*.5,{size:r*.16,fill:hot?'#17172a':'#fff',quiet:true});
  });
}
// Drifting sleep letters rising from x,y.
export function zzz(k,x,y,{s=1,color='#dfe6ff'}={}){for(let i=0;i<3;i++){const u=(k.t*.45+i/3)%1;k.text('Z',x+u*90*s+Math.sin(u*9)*14,y-u*150*s,{size:(24+u*46)*s,font:'Anton',weight:400,fill:color,alpha:Math.sin(u*Math.PI),rot:-12,stroke:'#2a0b33',width:4,quiet:true})}}
// Tumbling feathers, seeded so they can be frozen mid-air.
export function feathers(k,x,y,{n=14,spread=420,seed=0,t=k.t}={}){for(let i=0;i<n;i++){const u=rnd(i,seed)*TAU,d=Math.sqrt(rnd(i,seed+1))*spread;k.layer({x:x+Math.cos(u)*d,y:y+Math.sin(u)*d*.6+t*18*rnd(i,seed+2),rot:rnd(i,seed+3)*360+t*40,scale:.7+rnd(i,seed+4)},()=>{k.ellipse(0,0,30,9,'#fffdf5',{stroke:'#b9b3a0',width:1.5});k.line([[-36,3],[24,0]],'#9b947e',2)})}}
