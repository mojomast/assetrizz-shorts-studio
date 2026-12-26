// Ink-wash (sumi-e) kit for THE LAST MUFFIN: paper, brush strokes, seasonal trees, baguettes and samurai extras.
import {createCanvas} from '../browser-canvas.mjs';

export const INK='#17130f',RED='#b3261e',PAPER='#f1e9d6';
const R=(i,c=0)=>{const s=Math.sin(i*91.7+c*47.3+11.1)*43758.5453;return s-Math.floor(s)};

let tex;
function paperTexture(){
  if(tex)return tex;tex=createCanvas(1280,720);const x=tex.getContext('2d');
  x.fillStyle=PAPER;x.fillRect(0,0,1280,720);
  for(let i=0;i<900;i++){x.fillStyle=R(i,1)<.5?'#b9a98414':'#ffffff30';x.beginPath();x.ellipse(R(i,2)*1280,R(i,3)*720,4+R(i,4)*40,3+R(i,5)*18,R(i,6)*3,0,7);x.fill()}
  x.strokeStyle='#7a6a4a30';x.lineWidth=1;for(let i=0;i<2400;i++){const a=R(i,7)*7,px=R(i,8)*1280,py=R(i,9)*720,l=3+R(i,10)*14;x.beginPath();x.moveTo(px,py);x.quadraticCurveTo(px+Math.cos(a+.6)*l/2,py+Math.sin(a+.6)*l/2,px+Math.cos(a)*l,py+Math.sin(a)*l);x.stroke()}
  const g=x.createRadialGradient(640,360,300,640,360,820);g.addColorStop(0,'#0000');g.addColorStop(1,'#5a452a66');x.fillStyle=g;x.fillRect(0,0,1280,720);
  return tex;
}
// Turn everything drawn so far into ink on washi paper (draw red seals and the muffin afterwards).
// One pixel loop (grey, contrast curve, paper) instead of four full-screen blend passes.
let scratch,paperData;const luts=new Map();
export function inkPass(k,{contrast=.45,wash=0}={}){
  const main=k.ctx.canvas,w=main.width,h=main.height;
  if(!scratch||scratch.width!==w||scratch.height!==h){scratch=createCanvas(w,h);const x=scratch.getContext('2d');x.drawImage(paperTexture(),0,0,w,h);paperData=x.getImageData(0,0,w,h).data}
  const key=contrast+':'+wash;let lut=luts.get(key);
  if(!lut){lut=Uint8Array.from({length:256},(_,i)=>{let v=i/255;if(contrast){const o=v<.5?v*.82:1-2*(1-v)*.59;v+=(o-v)*contrast;v=1-(1-v)*(1-(.12+wash)*.54)}return Math.max(0,Math.min(255,Math.round(v*255)))});luts.set(key,lut)}
  const img=k.ctx.getImageData(0,0,w,h),d=img.data,p=paperData;
  for(let i=0;i<d.length;i+=4){const v=lut[(d[i]*77+d[i+1]*150+d[i+2]*29)>>8];d[i]=(v*p[i]+255)>>8;d[i+1]=(v*p[i+1]+255)>>8;d[i+2]=(v*p[i+2]+255)>>8;d[i+3]=255}
  scratch.getContext('2d').putImageData(img,0,0);
  const c=k.ctx;c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(scratch,0,0);c.restore();
}
// A tapered, ragged brush stroke along points; u draws it on (0..1).
export function brush(k,pts,width,{u=1,color=INK,alpha=1,seed=1,dry=true}={}){
  if(u<=0)return;const P=[];
  for(let i=0;i<pts.length-1;i++)for(let j=0;j<10;j++){const t=j/10;P.push([pts[i][0]+(pts[i+1][0]-pts[i][0])*t,pts[i][1]+(pts[i+1][1]-pts[i][1])*t])}
  P.push(pts.at(-1));const n=Math.max(2,Math.ceil(P.length*Math.min(1,u))),L=[],Rr=[];
  for(let i=0;i<n;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/d,ny=(b[0]-a[0])/d,q=i/(P.length-1),w=width/2*(Math.min(1,.35+q*6)*(1-q*q*.8))*(.85+R(i,seed)*.3);
    L.push([P[i][0]+nx*w,P[i][1]+ny*w]);Rr.push([P[i][0]-nx*w,P[i][1]-ny*w])}
  k.poly([...L,...Rr.reverse()],color,{alpha});
  if(dry)for(let s=0;s<3;s++){const off=(s-1)*width*.42;k.line(P.slice(Math.floor(n*(.3+R(s,seed)*.3)),n).map(([x,y],i)=>[x+off*.3,y+off+R(i,s+seed)*3]),color,1.5,{alpha:alpha*.6})}
}
// Layered ink-wash mountains with mist.
export function mountains(k,{y=430,seed=3,dx=0,snow=false,width=1280}={}){
  for(let layer=0;layer<3;layer++){const pts=[[-200,720]],base=y+layer*60;
    for(let x=-200;x<=width+200;x+=55){const i=Math.round(x/55)+layer*40+seed*100;pts.push([x+dx*(layer+1)*.3,base-Math.abs(Math.sin(x*.0048+layer*2.1+seed))*(190-layer*55)-R(i,2)*22])}
    pts.push([width+200+dx,720]);const shade=['#8d8a84','#76736d','#5d5a55'][layer];
    k.poly(pts,k.lin(0,base-200,0,base+110,shade,shade+'00'),{alpha:.55+layer*.1});
    if(snow&&layer===0)k.line(pts.slice(1,-1),'#ffffff',9,{alpha:.9});
  }
}
// A gnarled ink tree. season: spring (blossom), summer, autumn, winter.
export function tree(k,x,y,s=1,season='spring',{seed=2,flip=false}={}){
  k.layer({x,y,sx:flip?-s:s,sy:s},()=>{
    brush(k,[[0,10],[-18,-110],[14,-210],[-6,-300]],62,{seed});
    const br=[[[0,-170],[80,-240],[170,-250],[235,-300]],[[5,-250],[-70,-310],[-150,-315]],[[-4,-295],[30,-370],[110,-405]],[[-6,-300],[-50,-380],[-60,-430]]];
    br.forEach((b,i)=>brush(k,b,24,{seed:seed+i+1}));
    const tips=[[235,-300],[170,-255],[-150,-315],[110,-405],[-60,-430],[70,-240],[-80,-315],[40,-375]];
    if(season==='winter')tips.forEach(([a,b],i)=>{k.ellipse(a,b-6,34,11,'#fdfcf8');brush(k,[[a,b],[a+25-R(i,4)*50,b-45]],7,{seed:i})});
    else tips.forEach(([a,b],i)=>{for(let j=0;j<16;j++){const px=a+(R(i*20+j,seed)-.5)*130,py=b+(R(i*20+j,seed+1)-.5)*80,r=8+R(i*20+j,3)*14;
      if(season==='spring'){for(let p=0;p<5;p++)k.circle(px+Math.cos(p*1.256)*r*.45,py+Math.sin(p*1.256)*r*.45,r*.4,'#e9e2d8',{stroke:'#4a443d',width:1});k.circle(px,py,r*.22,INK)}
      else if(season==='summer')k.ellipse(px,py,r*1.7,r*1.1,INK,{alpha:.28});
      else if(j<7)k.star(px,py,r*.9,'#3b342c',{points:5,inner:.45,rot:j*40,alpha:.65})}});
  });
}
// Drifting petals or leaves.
export function drift(k,kind,{count=40,speed=1,seed=5}={}){
  for(let i=0;i<count;i++){const x=((R(i,seed)*1500+k.t*(40+R(i,1)*70)*speed)%1400)-60,y=((R(i,seed+1)*800+k.t*(50+R(i,2)*60)*speed)%780)-30,a=k.t*(1+R(i,3)*2)+i;
    k.layer({x:x+Math.sin(a)*18,y,rot:a*50,sy:.35+Math.abs(Math.sin(a))*.65},()=>{if(kind==='leaf')k.star(0,0,13,'#3f372e',{points:5,inner:.5});else k.ellipse(0,0,10,6,'#fbf6ee',{stroke:'#4a443d',width:1.5})})}
}
// A baguette held like a sword: origin at the grip, pointing up. half: snapped-off length.
export function baguette(k,x,y,{rot=0,len=270,w=38,half=false,color=true}={}){
  k.layer({x,y,rot},()=>{const L=half?len*.45:len;
    k.ctx.beginPath();k.ctx.moveTo(-w*.42,48);k.ctx.quadraticCurveTo(-w*.62,-L*.5,-w*.36,-L+w*.3);
    if(half){k.ctx.lineTo(-w*.1,-L-14);k.ctx.lineTo(w*.08,-L+6);k.ctx.lineTo(w*.38,-L-10)}else k.ctx.quadraticCurveTo(0,-L-w*.7,w*.36,-L+w*.3);
    k.ctx.quadraticCurveTo(w*.62,-L*.5,w*.42,48);k.ctx.quadraticCurveTo(0,70,-w*.42,48);k.ctx.closePath();
    k.ink(color?k.lin(-w/2,0,w/2,0,'#8a5a23','#e6b05e','#a86f2c'):'#d8d2c4',{stroke:INK,width:4});
    for(let i=0;i<Math.floor((L-30)/44);i++){const yy=-30-i*44;k.line([[-w*.3,yy+10],[w*.05,yy-4],[w*.3,yy-20]],color?'#f7deaa':INK,color?8:3)}
    k.rr(-w*.55,4,w*1.1,48,6,color?'#2a2320':INK,{stroke:INK,width:3});for(let i=0;i<3;i++)k.line([[-w*.5,12+i*14],[w*.5,22+i*14]],'#d9cfb8',3);
  });
}
// Red headband with fluttering tails, in actor units (origin at the feet, face about y-350).
export function headband(k,color=RED,dir=-1){
  const f=Math.sin(k.t*7)*9;
  k.poly([[-22,-372],[22,-373],[22,-365],[-22,-364]],color,{stroke:INK,width:1.5});
  brush(k,[[dir*20,-369],[dir*40,-370+f*.6],[dir*60,-359-f*.6]],9,{color,dry:false});brush(k,[[dir*20,-367],[dir*36,-353-f*.6],[dir*52,-342+f*.6]],7,{color,dry:false});
}
// A very long white beard of great age, in actor units. u 0..1 grows it.
export function elderBeard(k,u=1){
  if(u<=0)return;const s=Math.sin(k.t*2)*4;
  k.poly([[-15,-344],[-6,-347],[0,-345],[6,-347],[15,-344],[14,-326],[21*u,-314+16*(1-u)],[9+s,-326+52*u],[s,-328+74*u],[-9+s,-326+50*u],[-20*u,-310],[-14,-326]],'#fbfaf5',{stroke:INK,width:2});
  for(const d of [-7,0,7])k.line([[d*.6,-338],[d,-328+24*u],[d*.6+s,-328+52*u]],'#8d877b',1.2);
}
// A square red seal stamp bearing a tiny muffin.
export function seal(k,x,y,s=1,{alpha=1}={}){
  k.layer({x,y,scale:s,alpha,rot:-4},()=>{k.rr(-38,-38,76,76,8,RED);k.rr(-31,-31,62,62,4,null,{stroke:PAPER,width:3});
    k.ctx.beginPath();k.ctx.moveTo(-21,0);k.ctx.bezierCurveTo(-28,-28,28,-28,21,0);k.ctx.closePath();k.ink(PAPER);k.poly([[-15,4],[15,4],[10,23],[-10,23]],PAPER);for(const d of [-6,0,6])k.line([[d,6],[d*.8,21]],RED,2.5)});
}
// A flat ink boulder to put precious things on.
export function boulder(k,x,y,s=1){
  k.layer({x,y,scale:s},()=>{k.poly([[-150,40],[-128,-28],[-70,-56],[60,-58],[124,-30],[158,40]],k.lin(0,-60,0,40,'#8c877d','#35302a'),{stroke:INK,width:6});
    brush(k,[[-126,-24],[-60,-50],[50,-52],[122,-28]],17);brush(k,[[-60,-30],[-40,20]],9,{seed:4});brush(k,[[50,-35],[90,10]],12,{seed:7})});
}
// Rain-slicked puddle rings.
export function ripples(k,{y=660,count=14}={}){
  for(let i=0;i<count;i++){const u=(k.t*1.3+R(i,2))%1,x=R(i,3)*1280,yy=y+R(i,4)*60;k.ellipse(x,yy,8+u*44,(8+u*44)*.22,null,{stroke:INK,width:2,alpha:(1-u)*.7})}
}
