// PARTLY KYLE: reusable marker-doodle, live-map and small-town art.
import {clamp,mix,rnd,TAU,ease} from '../cine.mjs';
import {place} from '../../assets/index.mjs';

export const INK='#1b2233',RED='#e0372f',BLUE='#1f62d0',ORANGE='#f4901e',GREEN='#1f8f4e';
// A hand-drawn marker stroke revealed 0..1 along its points, boiling gently; returns the tip.
export function marker(k,pts,u=1,color=INK,width=10,{seed=1,boil=2.2}={}){
  if(u<=0)return pts[0];const f=Math.floor(k.t*8);
  const fine=[];for(let i=0;i<pts.length-1;i++){const [a,b]=[pts[i],pts[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/22));for(let j=0;j<n;j++)fine.push([mix(a[0],b[0],j/n),mix(a[1],b[1],j/n)])}
  fine.push(pts.at(-1));
  const w=fine.map(([x,y],i)=>[x+(rnd(i*7+seed,f%3+1)-.5)*boil*2,y+(rnd(i*13+seed,f%3+5)-.5)*boil*2]);
  const n=clamp(u)*(w.length-1),m=Math.floor(n),out=w.slice(0,m+1);
  if(m<w.length-1)out.push([mix(w[m][0],w[m+1][0],n-m),mix(w[m][1],w[m+1][1],n-m)]);
  const c=k.ctx;c.save();c.lineCap='round';c.lineJoin='round';c.strokeStyle=color;c.lineWidth=width;c.beginPath();out.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.restore();
  return out.at(-1);
}
// A chunky marker pen with its tip at x,y.
export function pen(k,x,y,{color=INK,scale=1,rot=38}={}){k.layer({x,y,scale,rot},()=>{
  k.poly([[0,0],[-9,-22],[9,-22]],color);k.rr(-15,-42,30,22,4,'#d9dde3',{stroke:INK,width:4});k.rr(-22,-190,44,150,12,color,{stroke:INK,width:5});k.rect(-22,-140,44,56,'#ffffff');k.text('PERMANENT',0,-112,{size:13,fill:INK,rot:-90,quiet:true,small:true});})}
// Several strokes drawn one after another over u 0..1; returns the live tip. strokes: [[pts,color,width]]
export function doodle(k,strokes,u){let tip=null;const n=strokes.length;strokes.forEach(([p,c,w],i)=>{const q=clamp(u*n-i);if(q>0){const t=marker(k,p,q,c,w,{seed:i*31+3});if(q<1)tip=[...t,c]}});return tip}
const ring=(cx,cy,rx,ry,n=22,a0=0,turns=1)=>Array.from({length:n+1},(_,i)=>{const a=a0+i/n*TAU*turns;return [cx+Math.cos(a)*rx,cy+Math.sin(a)*ry]});

// ---- the four forecasts, in map space (1280x720) ----
export const sunStrokes=(x=1000,y=170)=>[[ring(x,y,85,85,24,-1.6,1.04),ORANGE,14],
  ...Array.from({length:8},(_,i)=>{const a=i/8*TAU+.2;return [[[x+Math.cos(a)*108,y+Math.sin(a)*108],[x+Math.cos(a)*152,y+Math.sin(a)*152]],ORANGE,14]}),
  [[[x-70,y-22],[x-12,y-22],[x-18,y+10],[x-58,y+10],[x-70,y-22]],INK,13],[[[x+12,y-22],[x+70,y-22],[x+58,y+10],[x+18,y+10],[x+12,y-22]],INK,13],
  [[[x-12,y-18],[x+12,y-18]],INK,10],[[[x-40,y+38],[x-15,y+52],[x+20,y+52],[x+44,y+34]],INK,10]];
export const gooseStrokes=(x=640,y=330)=>[[ring(x-20,y+40,120,66,22,0,1.03),INK,12],
  [[[x+60,y],[x+96,y-70],[x+86,y-118],[x+122,y-140],[x+152,y-112],[x+130,y-90],[x+118,y-40],[x+90,y+30]],INK,12],
  [[[x+150,y-118],[x+200,y-104],[x+146,y-94]],ORANGE,12],[[[x+118,y-118],[x+121,y-115]],INK,16],
  [[[x-50,y+104],[x-55,y+150],[x-82,y+158]],ORANGE,12],[[[x+20,y+102],[x+28,y+150],[x+56,y+154]],ORANGE,12]];
export const spiralStrokes=(x=660,y=330)=>[[Array.from({length:110},(_,i)=>{const u=i/109,a=u*TAU*6,r=mix(230,18,u);return [x+Math.cos(a)*r+Math.sin(u*7)*22,y-200+u*430+Math.sin(a)*r*.22]}),BLUE,13]];
// A child's idea of a bank, door on the roof.
export function crayonBank(k,x,y,u=1,s=1){k.layer({x,y,scale:s},()=>{
  if(u>=1)k.poly([[-112,0],[-86,-236],[104,-214],[126,0]],'#ffd54a');
  doodle(k,[[[[-112,0],[-86,-236],[104,-214],[126,0],[-112,0]],RED,11],[[[-104,-232],[14,-330],[122,-208]],BLUE,11],
    [[[-18,-285],[-18,-240],[30,-238],[32,-283],[-18,-285]],GREEN,9],[[[20,-262],[24,-261]],INK,13],
    [[[-70,-90],[-72,-40],[-28,-38],[-22,-92],[-70,-90]],BLUE,9],[[[44,-96],[46,-30],[96,-40],[86,-100],[44,-96]],BLUE,9]],u);
  if(u>.8)k.text('BNAK',6,-150,{size:66,font:'Comic Relief',weight:700,fill:RED,rot:-5,quiet:true});})}
// Seven-day forecast boxes; n = how many days have a goose drawn (fractional).
export function sevenDay(k,n){const days=['SAT','SUN','MON','TUE','WED','THU','FRI'];
  k.text('YOUR SEVEN DAY',640,130,{size:66,font:'Comic Relief',weight:700,fill:INK});
  days.forEach((d,i)=>{const x=40+i*174;marker(k,[[x,200],[x+154,204],[x+150,520],[x+4,516],[x,200]],1,BLUE,8,{seed:i});k.text(d,x+77,250,{size:40,font:'Comic Relief',weight:700,fill:INK});
    let tip;k.layer({x:x+68,y:385,scale:.43},()=>{tip=doodle(k,gooseStrokes(0,-10),clamp(n-i))});if(tip)pen(k,x+68+tip[0]*.43,385+tip[1]*.43,{color:tip[2],scale:.8})})}
// The blank Gravel Bay weather map that the doodles go on.
export function mapArt(k,{bank=true}={}){
  k.bg('#fbf7ea');k.grid({gap:64,color:'#1f62d014'});
  k.poly([[0,560],[180,540],[330,600],[520,575],[700,640],[920,600],[1100,650],[1280,610],[1280,720],[0,720]],'#bfe0f2');
  marker(k,[[0,560],[180,540],[330,600],[520,575],[700,640],[920,600],[1100,650],[1280,610]],1,BLUE,6,{boil:1});
  marker(k,[[40,470],[300,500],[640,455],[900,505],[1250,470]],1,'#8a8f99',5,{boil:1});
  const house=(x,y)=>{marker(k,[[x-30,y],[x-30,y-36],[x,y-62],[x+30,y-36],[x+30,y],[x-30,y]],1,INK,5,{boil:1,seed:x})};
  house(150,440);house(230,450);house(880,455);house(1110,440);
  if(bank){k.rect(370,390,100,70,'#e8e2cc');marker(k,[[365,390],[420,360],[475,390],[365,390],[370,460],[470,460],[470,390]],1,INK,5,{boil:1});k.text('BANK',420,436,{size:28,fill:INK,quiet:true})}
  k.text('GRAVEL BAY',150,80,{size:44,font:'Comic Relief',weight:700,fill:INK,quiet:true});
}
// The map as a physical board on a stand-up frame.
export function board(k,x,y,w,fn){const h=w*9/16;k.rr(x-14,y-14,w+28,h+28,14,'#c9ced8',{stroke:INK,width:5});k.layer({x,y,scale:w/1280,clip:[0,0,1280,720]},()=>fn(k));k.rr(x+w*.3,y+h+14,w*.4,14,6,'#8e95a3',{stroke:INK,width:3})}

// ---- the town, in four depth planes (bottom of the world is y=720) ----
export function townSky(k,{heat=0,dark=0}={}){
  k.rect(-1600,-1200,4480,2400,k.lin(0,-100,0,560,heat>.5?'#ff9a4a':dark>.5?'#39435c':'#6db8ee',heat>.5?'#ffe39a':dark>.5?'#8d95a8':'#d8f0ff'));
  for(let i=0;i<9;i++){const x=((i*397+k.t*14)%2800)-700,y=60+(i*83)%240;place(k,'prop.plastic-cloud',x,y,{scale:.6+rnd(i,2)*.7,alpha:.85})}
}
export function townHills(k){
  k.ctx.beginPath();k.ctx.moveTo(-1200,900);for(let x=-1200;x<=2500;x+=100)k.ctx.lineTo(x,430+Math.sin(x*.0051)*70+Math.sin(x*.013)*20);k.ctx.lineTo(2500,900);k.ctx.closePath();k.ink('#6fae72',{stroke:INK,width:4});
  for(let i=0;i<18;i++){const x=-900+i*190;place(k,'prop.storybook-tree',x,480+Math.sin(x*.0051)*60,{scale:.34})}
}
export function townStreet(k,{bank=true,crayon=0,erased=false}={}){
  k.rect(-1200,560,3700,600,'#8ac47e');k.rect(-1200,628,3700,70,'#59606e');for(let x=-1180;x<2500;x+=120)k.rect(x,660,60,7,'#f6e7a0');
  place(k,'prop.suburban-house',-60,600);place(k,'prop.suburban-house',150,590,{scale:.85});
  if(bank)place(k,'prop.city-block',420,600,{w:200,h:250,sign:'BANK',i:2,scale:1.05});
  place(k,'prop.city-block',690,590,{w:150,h:190,sign:'PIES',i:4});place(k,'prop.suburban-house',900,600);place(k,'prop.city-block',1130,596,{w:170,h:230,sign:'SOCKS',i:1});
  place(k,'prop.suburban-house',1380,600);place(k,'prop.city-block',1600,600,{w:160,h:260,i:5,sign:'HATS'});
  if(erased){ // a rubbed-out hole in reality
    k.ctx.beginPath();for(let i=0;i<=28;i++){const a=i/28*TAU,r=1+(i%2)*.14;k.ctx.lineTo(420+Math.cos(a)*165*r,455+Math.sin(a)*185*r)}k.ctx.closePath();k.ink('#fbf7ea',{stroke:'#d9b8c0',width:14})}
  if(crayon>0)crayonBank(k,420,610,crayon,1.05);
}
export function townFront(k){
  for(const x of [-160,330,980,1500]){k.rect(x,520,14,250,'#3a4152');k.circle(x+7,515,24,'#ffe9a0',{stroke:INK,width:5})}
  for(let x=-700;x<2000;x+=56)k.rr(x,712,30,100,8,'#f4f1e6',{stroke:INK,width:3});
}
// A solid news anchor desk with a station stripe; x,y = bottom centre.
export function anchorDesk(k,x,y){k.layer({x,y},()=>{k.rr(-290,-140,580,180,18,'#1b2f6e',{stroke:INK,width:5});k.rect(-290,-92,580,18,RED);k.rect(-290,-74,580,8,'#ffd23f');k.rr(-315,-165,630,34,10,'#c9a06a',{stroke:INK,width:5});
  k.text('4½',0,-10,{size:66,font:'Anton',weight:400,fill:'#ffffff',quiet:true})})}
// A curly handlebar moustache in marker ink, about 200 wide at scale 1, centred on x,y.
export function handlebar(k,x,y,s=1){k.layer({x,y,scale:s},()=>{const c=k.ctx;for(const d of [1,-1]){c.save();c.scale(d,1);c.beginPath();c.moveTo(0,-9);c.bezierCurveTo(30,-30,58,4,78,6);c.bezierCurveTo(96,8,106,-8,96,-22);c.bezierCurveTo(122,-10,112,30,78,30);c.bezierCurveTo(48,30,24,8,0,12);c.closePath();k.ink(INK,{stroke:'#ffffff',width:1.6});c.restore()}})}
