// CSI: FOOD COURT art: props and forensic graphics for the blue-tinted procedural.
import {clamp,mix,rnd} from '../cine.mjs';

// Indoor sunglasses. Centre between the lenses at (x,y); s = actor scale.
export function shades(k,x,y,s,{glint=0}={}){
  k.layer({x,y,scale:s*0.40},()=>{
    k.rr(-47,-12,41,25,6,'#04060c'); k.rr(6,-12,41,25,6,'#04060c');
    k.rect(-7,-5,14,4,'#04060c'); k.rect(-64,-7,18,4,'#04060c'); k.rect(46,-7,18,4,'#04060c');
    k.poly([[-41,-9],[-25,-9],[-35,9],[-41,9]],'#8fd8ff',{alpha:.42});
    k.poly([[12,-9],[28,-9],[18,9],[12,9]],'#8fd8ff',{alpha:.42});
    if(glint>0){const gx=mix(-44,40,glint);k.rect(gx,-11,5,23,'#ffffff',{alpha:.75*Math.sin(glint*Math.PI)})}
  });
}
export const EYE={m:362,k:356};

// A fast-food tray seen from above-ish, with orange chicken and a sauce spill.
export function tray(k,x,y,s=1,{spilled=true,rot=0}={}){
  k.layer({x,y,scale:s,rot},()=>{
    if(spilled){k.ellipse(120,40,150,46,'#e8741a',{alpha:.85});k.ellipse(170,52,70,22,'#ff9a2e',{alpha:.8})}
    k.rr(-120,-70,240,140,16,'#b5432a');k.rr(-108,-60,216,120,12,'#d9603f');
    k.rr(-100,-52,130,104,8,'#f4efe4');
    const pcs=spilled?[[-70,-20],[-40,10],[-62,28]]:[[-72,-30],[-40,-22],[-66,2],[-34,12],[-58,30],[-28,36]];
    for(const [px,py] of pcs){k.ellipse(px,py,22,16,'#f08a1e');k.ellipse(px-5,py-4,10,6,'#ffc15a',{alpha:.8})}
    k.rr(38,-50,60,104,8,'#f4efe4');
    for(let i=0;i<7;i++)k.rr(44+((i*9)%44),-44+i*14,30,5,2,'#f7f3e8');
    if(spilled){k.ellipse(-10,78,26,12,'#f08a1e');k.ellipse(60,84,18,9,'#f08a1e')}
  });
}

// Yellow evidence marker tent with a number.
export function marker(k,x,y,n,s=1){
  k.layer({x,y,scale:s},()=>{
    k.poly([[-26,0],[0,-62],[26,0]],'#f5c518');k.poly([[0,-62],[26,0],[8,0]],'#d9a90c');
    k.text(String(n),-6,-20,{size:30,weight:900,fill:'#111'});
  });
}

// Diagonal crime-scene tape across the frame.
export function tape(k,{y=520,rot=-6,label='CRIME SCENE  DO NOT CROSS'}={}){
  k.layer({x:640,y,rot},()=>{
    k.rect(-900,-26,1800,52,'#f2c81d');
    for(let x=-900;x<900;x+=70)k.poly([[x,-26],[x+26,-26],[x+6,26],[x-20,26]],'#151515',{alpha:.9});
    k.text(label,0,2,{size:28,weight:900,fill:'#f2c81d',bg:'#151515'});
  });
}

// Napkin dispenser on a table.
export function dispenser(k,x,y,s=1){
  k.layer({x,y,scale:s},()=>{
    k.rr(-46,-70,92,70,8,'#2b2f3a');k.rr(-40,-64,80,40,5,'#c9ced8');
    k.poly([[-18,-30],[18,-30],[12,-6],[-12,-6]],'#ffffff');
    k.rect(-46,-8,92,8,'#15171e');
  });
}

// Forensic HUD frame: corner brackets, scan line, label.
export function hud(k,x,y,w,h,{label='ENHANCE',color='#5fd3ff',scan=true}={}){
  const L=Math.min(w,h)*.18;
  for(const [cx,cy,sx,sy] of [[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]]){
    k.line([[cx+sx*L,cy],[cx,cy],[cx,cy+sy*L]],color,4);
  }
  if(scan){const yy=y+((k.t*90)%h);k.rect(x,yy,w,3,color,{alpha:.55})}
  k.text(label,x+8,y-18,{size:22,weight:800,fill:color,align:'left',font:'Courier 10 Pitch'});
}

// Fingerprint ridges, drawn procedurally.
export function fingerprint(k,x,y,s=1,{color='#7fe0ff',reveal=1,sauce=false}={}){
  k.layer({x,y,scale:s},()=>{
    for(let i=1;i<=11;i++){
      const r=i*9;if(i/11>reveal)break;
      k.arc(0,0,r,-150+i*3,35-i*2,{stroke:sauce?'#ff9a2e':color,width:3.2,alpha:.9});
      k.arc(0,6,r*.92,50,170-i*2,{stroke:sauce?'#ff9a2e':color,width:3.2,alpha:.85});
    }
  });
}

// DNA helix scrolling, with match readouts.
export function dna(k,x,y,w,h,{color='#6fe3ff',label='SAUCE DNA'}={}){
  k.layer({},()=>{
    const n=Math.floor(w/26);
    for(let i=0;i<n;i++){
      const px=x+i*26, ph=k.t*3+i*.55, a=Math.sin(ph), b=Math.sin(ph+Math.PI);
      const y1=y+h/2+a*h*.38, y2=y+h/2+b*h*.38;
      k.line([[px,y1],[px,y2]],i%3?'#9fb6d8':'#ffb347',3,{alpha:.8});
      k.circle(px,y1,6,a>0?color:'#2d6fa8');k.circle(px,y2,6,b>0?'#ffd27a':'#c46a1a');
    }
    k.text(label,x,y-16,{size:22,weight:800,fill:color,align:'left',font:'Courier 10 Pitch'});
  });
}

// Ballistics board: tray trajectory arc with angle annotations.
export function ballistics(k,x,y,w,h,{u=1}={}){
  k.rr(x,y,w,h,10,'#071a33',{alpha:.92});
  k.ctx.save();k.ctx.beginPath();k.ctx.rect(x,y,w,h);k.ctx.clip();
  for(let gx=x;gx<x+w;gx+=32)k.line([[gx,y],[gx,y+h]],'#1d4f86',1,{alpha:.6});
  for(let gy=y;gy<y+h;gy+=32)k.line([[x,gy],[x+w,gy]],'#1d4f86',1,{alpha:.6});
  const pts=[];const N=40;
  for(let i=0;i<=N*clamp(u);i++){const q=i/N;pts.push([x+40+q*(w-90),y+h-60-Math.sin(q*Math.PI)*h*.55+q*40])}
  if(pts.length>1)k.line(pts,'#ffb02e',5);
  k.line([[x+40,y+h-60],[x+40+(w-90)*.35,y+h-60-(w-90)*.35*Math.tan(11*Math.PI/180)]],'#5fd3ff',2,{alpha:.8});
  k.text('11°',x+120,y+h-84,{size:22,fill:'#5fd3ff'});
  tray(k,x+50,y+h-80,.22,{spilled:false});
  if(u>.95){tray(k,x+w-70,y+h-46,.26,{rot:140});k.text('SAUCE SIDE DOWN',x+w-150,y+40,{size:20,fill:'#ffb02e'})}
  k.text('TRAY TRAJECTORY  //  BALLISTICS',x+16,y+28,{size:22,weight:800,fill:'#5fd3ff',align:'left',font:'Courier 10 Pitch'});
  k.ctx.restore();
}

// Swinging interrogation lamp on a cord.
export function swingLamp(k,x,top,{len=230,amp=14,speed=1.6}={}){
  const a=Math.sin(k.t*speed)*amp;
  k.layer({x,y:top,rot:a},()=>{
    k.rect(-2,0,4,len,'#1a1a1a');
    k.poly([[-60,len+50],[60,len+50],[26,len],[ -26,len]],'#2d4a3a');
    k.ellipse(0,len+50,60,12,'#1b2d24');
    k.circle(0,len+56,12,'#fff3c4');
  });
  const bx=x+Math.sin(a*Math.PI/180)*(len+70), by=top+Math.cos(a*Math.PI/180)*(len+70);
  return [bx,by,a];
}

// Location / time chyron in the CSI style.
export function chyron(k,place,time,u=1){
  if(u<=0)return;
  const w=560*clamp(u);
  k.rect(60,540,w,8,'#e23b2f');
  k.rect(60,548,w,62,'#04101fcc');
  if(u>.6){k.text(place,80,570,{size:28,weight:900,fill:'#ffffff',align:'left'});k.text(time,80,596,{size:20,weight:700,fill:'#7fd0ff',align:'left',font:'Courier 10 Pitch'})}
}

// Blue CSI grade with grain and widescreen bars.
export function csiLook(k,{flare=null,vig=.7,bars=2.2}={}){
  k.grade('cold',.85);
  k.layer({alpha:.22,blend:'multiply'},()=>k.rect(0,0,1280,720,'#0a2a66'));
  if(flare)k.flare(flare[0],flare[1],{color:'#7cc8ff',alpha:flare[2]??.55});
  k.vignette(vig);k.grain(.14);if(bars)k.letterbox(bars);
}

// Camera flash: brief white frame, kept short and not strobing.
export function flash(k,at,dur=.18){
  if(k.t>=at&&k.t<at+dur)k.rect(0,0,1280,720,'#ffffff',{alpha:.85*(1-(k.t-at)/dur)});
}
