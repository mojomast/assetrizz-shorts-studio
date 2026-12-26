// Art for THE CHAIR WAITS: a red bentwood chair, a bare gallery room and long-wait dressing.
import {asset,place} from '../../assets/index.mjs';

// Run fn in black and white (actors, sets, anything), so a red thing drawn outside it stays red.
export function monochrome(k,fn,{contrast=1.12,bright=1,blur=0}={}){const c=k.ctx;c.save();c.filter=`grayscale(1) contrast(${contrast}) brightness(${bright})`;k.plate(()=>fn(k),{blur});c.restore()}

// Red bentwood cafe chair, origin = floor between the legs; about 190 x 320, seat at y -140.
export function redChair(k,x,y,s=1,{rot=0,sx=1}={}){
  const c=k.ctx;c.save();c.translate(x,y);c.rotate(rot*Math.PI/180);c.scale(s*sx,s);c.lineCap='round';c.lineJoin='round';
  const tube=(d,w,col='#c4161c')=>{c.beginPath();d();c.lineWidth=w+5;c.strokeStyle='#2a0305';c.stroke();c.lineWidth=w;c.strokeStyle=col;c.stroke();c.lineWidth=w*.22;c.strokeStyle='#ff6a62';c.stroke()};
  // back legs and hoop
  tube(()=>{c.moveTo(-66,-6);c.quadraticCurveTo(-58,-90,-62,-150);c.bezierCurveTo(-84,-350,84,-350,62,-150);c.quadraticCurveTo(58,-90,66,-6)},14,'#a81016');
  tube(()=>{c.moveTo(-34,-150);c.bezierCurveTo(-52,-290,52,-290,34,-150)},8,'#b31319');
  tube(()=>{c.moveTo(0,-253);c.bezierCurveTo(-26,-225,22,-195,0,-148)},7,'#b31319');
  tube(()=>{c.ellipse(0,-58,70,16,0,0,Math.PI*2)},6,'#96090f');
  // front legs
  tube(()=>{c.moveTo(-68,-134);c.quadraticCurveTo(-84,-70,-88,12)},15);
  tube(()=>{c.moveTo(68,-134);c.quadraticCurveTo(84,-70,88,12)},15);
  // seat
  c.beginPath();c.ellipse(0,-132,96,27,0,0,Math.PI*2);c.fillStyle='#7d070c';c.fill();c.lineWidth=4;c.strokeStyle='#2a0305';c.stroke();
  c.beginPath();c.ellipse(0,-144,96,27,0,0,Math.PI*2);c.fillStyle=k.lin(-96,-170,96,-118,'#f0433d','#c4161c','#8a0a10');c.fill();c.stroke();
  c.beginPath();c.ellipse(0,-145,72,18,0,0,Math.PI*2);c.lineWidth=3;c.strokeStyle='#ffffff40';c.stroke();
  c.restore();
}

// A bare gallery room: slatted window light on the wall, plank floor from y=520 down. Draw inside monochrome().
export function bareRoom(k,{open=.75,floorY=520,lightX=0}={}){
  k.rect(-900,-700,3100,floorY+700,'#3a3a3c');
  place(k,'set.noir-window-light',640+lightX,floorY+150,{scale:1.05,open});
  k.rect(-900,floorY,3100,900,k.lin(0,floorY,0,760,'#6e6a66','#2c2a29'));
  for(let i=-16;i<=16;i++)k.line([[640+i*78,floorY],[640+i*230,floorY+520]],'#1c1b1a',2,{alpha:.55});
  k.rect(-900,floorY-16,3100,16,'#202022');k.rect(-900,floorY,3100,3,'#a8a49e');
}

// A beard of the long wait: chin at x,y, len grows downward.
export function waitingBeard(k,x,y,len,w=46,{color='#e8e6e0'}={}){
  if(len<=1)return;const c=k.ctx;c.save();c.translate(x,y);c.beginPath();c.moveTo(-w/2,-8);
  c.bezierCurveTo(-w*.95,len*.45,-w*.35,len*.8,0,len);c.bezierCurveTo(w*.35,len*.8,w*.95,len*.45,w/2,-8);c.quadraticCurveTo(0,w*.34,-w/2,-8);
  c.fillStyle=color;c.fill();c.strokeStyle='#4a4844';c.lineWidth=2.5;c.stroke();
  for(let i=-3;i<=3;i++){c.beginPath();c.moveTo(i*w*.1,10);c.quadraticCurveTo(i*w*.19,len*.45,i*w*.04,len*.86);c.lineWidth=1.3;c.stroke()}
  c.restore();
}

// Corner cobweb strung between two points, u 0..1 density.
export function cobweb(k,x1,y1,x2,y2,u=1){
  const mx=(x1+x2)/2,my=(y1+y2)/2;
  for(let i=0;i<7*u;i++){const d=i*11;const c=k.ctx;c.save();c.beginPath();c.moveTo(x1,y1+d);c.quadraticCurveTo(mx,my+d*1.6+50,x2,y2+d);c.strokeStyle='#ffffff';c.globalAlpha=.4;c.lineWidth=1.5;c.stroke();c.restore()}
  for(let i=1;i<8;i++){const q=i/8,x=x1+(x2-x1)*q,y=y1+(y2-y1)*q+100*q*(1-q);k.line([[x,y],[x+(i%2?9:-9),y+70*u]],'#ffffff',1,{alpha:.3*u})}
}
