// Art for ELEVATOR PITCH: a lift that can close in, its floor dial, long-wait beards and top-down heads.
import {place} from '../../assets/index.mjs';

const INK='#171d1c';
// A lift car in one-point perspective with doors on the back wall. squeeze 0..1 narrows it, open 0..1 parts the doors, outside(k) is what they show.
export function liftCar(k,{squeeze=0,open=0,outside,floor='1',warn=false}={}){
  const hw=340-squeeze*110,top=118+squeeze*20,bot=566,l=640-hw,r=640+hw,far=1500;
  k.rect(-far,-far,1280+far*2,720+far*2,'#59645c');
  // ceiling, side walls, floor
  k.poly([[-far,-far],[1280+far,-far],[r,top],[l,top]],k.lin(0,0,0,top,'#2d3530','#6d786c'));
  k.poly([[-far,720+far],[1280+far,720+far],[r,bot],[l,bot]],k.lin(0,bot,0,720,'#4a4a38','#23241c'));
  for(const s of [-1,1]){
    const edge=s<0?l:r,o=640+s*(640+far);
    k.poly([[o,-far],[edge,top],[edge,bot],[o,720+far]],k.lin(edge,0,edge+s*420,0,'#8f9a86','#465047'),{stroke:INK,width:4});
    for(let i=1;i<5;i++){const u=i/5,x=edge+s*u*u*(800-hw*.5);k.line([[x,top-u*u*top*2.2],[x,bot+u*u*330]],'#2b332c',3+u*5)}
    k.line([[edge,430],[640+s*760,600]],'#c9c6a0',14);k.line([[edge,438],[640+s*760,612]],'#5d5b45',5);
  }
  // back wall and doorway
  k.rect(l,top,hw*2,bot-top,k.lin(l,0,r,0,'#8a9581','#c3c8ab','#8a9581'),{stroke:INK,width:5});
  const dw=Math.min(hw-60,204),dt=bot-372;
  k.rect(640-dw,dt,dw*2,372,'#101412');
  k.layer({clip:[640-dw,dt,dw*2,372]},()=>{
    if(open>0&&outside)outside(k);
    for(const s of [-1,1]){const x=640+s*(dw/2+open*dw);k.layer({x,y:bot+2,sx:dw/204,sy:374/520},()=>place(k,'prop.lift-door',0,0))}
  });
  k.rect(640-dw-10,dt-10,dw*2+20,382,null,{stroke:'#d8d3a8',width:9});
  dial(k,640,top+60,floor,warn);
  // button panel
  const bx=r-46;k.rr(bx-26,300,52,150,8,'#3c463e',{stroke:INK,width:3});
  for(let i=0;i<4;i++)k.circle(bx,322+i*26,8,i===3?'#ffcf5a':'#c9c6a0',{stroke:INK,width:2});
  k.circle(bx,430,11,'#d8392b',{stroke:INK,width:3});
  // strip light
  k.rr(520,top-34,240,18,9,'#f4ffd8',{alpha:.75+.2*Math.sin(k.t*11)*Math.sin(k.t*2.3)});
  k.ellipse(640,top,300,70,k.rad(640,top,300,'#f4ffd855','#f4ffd800'));
}
export function dial(k,x,y,floor,warn){
  k.rr(x-74,y-36,148,62,10,'#11150f',{stroke:'#d8d3a8',width:5});
  k.text(floor,x,y+15,{size:42,font:'DejaVu Sans Mono',fill:warn?'#ff5a3c':'#ffcf5a',quiet:true});
}
// A lost-track-of-time beard. Place at an actor's x,y,scale; grow 0..1.
export function beard(k,x,y,s,grow,color='#6b4a2c',dx=0){
  if(grow<=.02)return;
  k.layer({x:x+dx*s,y:y-322*s,scale:s},()=>{const h=14+grow*92,w=17+grow*13;
    const c=k.ctx;c.beginPath();c.moveTo(-17,-12);c.bezierCurveTo(-w-9,h*.45,-w*.5,h*.8,0,h);c.bezierCurveTo(w*.5,h*.8,w+9,h*.45,17,-12);c.quadraticCurveTo(9,3,0,-1);c.quadraticCurveTo(-9,3,-17,-12);c.closePath();k.ink(color,{stroke:INK,width:2.5});
    for(let i=-2;i<=2;i++)k.line([[i*6,8],[i*4,h*(.75-Math.abs(i)*.1)]],'#00000055',2);
  });
}
// A head and shoulders seen from the ceiling camera.
export function topHead(k,x,y,hair,shirt,{rot=0,r=34,bald=false}={}){
  k.layer({x,y,rot},()=>{k.ellipse(0,8,r*1.7,r*.95,'#0006');k.ellipse(0,0,r*1.6,r*.85,shirt,{stroke:INK,width:4});k.circle(0,0,r,bald?'#c99a75':hair,{stroke:INK,width:4});if(bald)k.arc(0,0,r*.8,120,240,{stroke:hair,width:10});else k.arc(0,0,r*.55,-60,120,{stroke:'#ffffff44',width:5});k.ellipse(0,-r*.98,7,6,'#c99a75')});
}
