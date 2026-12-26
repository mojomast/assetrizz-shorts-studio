// Art for I AGREE: the proscenium, the soundstage, the overhead chorus and the button.
import {TAU,clamp,mix,rnd} from '../cine.mjs';

export const GOLD='#f2c14e',RED='#b3122f',INK='#1b1020',CREAM='#fff4d6';
export const BEAT=t=>t*2; // 120 bpm
export const hop=(t,h=18)=>-Math.abs(Math.sin(BEAT(t)*Math.PI))*h; // lands on every beat

// Velvet. open 0 = shut, 1 = parted to the wings.
export function curtain(k,open,{color=['#7d0a20','#d51f3f','#5a0616'],hem=740}={}){
  const half=(dir)=>{const w=mix(660,120,open),x0=dir<0?-20:1300,n=8;
    for(let i=n-1;i>=0;i--){const a=x0-dir*(i*w/n),b=x0-dir*((i+1)*w/n),sway=Math.sin(k.t*1.3+i)*5,pinch=open*Math.sin((i+1)/n*Math.PI/2)*90;
      const c=k.ctx;c.beginPath();c.moveTo(a,-20);c.lineTo(b,-20);c.bezierCurveTo(b+dir*pinch*.3,250,b+dir*pinch,430,b+sway+dir*pinch*.2,hem);c.quadraticCurveTo((a+b)/2+sway,hem+28,a+sway,hem);c.bezierCurveTo(a+dir*pinch,430,a+dir*pinch*.3,250,a,-20);c.closePath();
      k.ink(k.lin(a,0,b,0,color[2],color[1],color[0],color[2]),{stroke:'#3d0410',width:2})}};
  half(-1);half(1);
}
export function valance(k){
  for(let i=0;i<9;i++){const x=i*160-80;const c=k.ctx;c.beginPath();c.moveTo(x,-20);c.lineTo(x+160,-20);c.lineTo(x+160,34);c.quadraticCurveTo(x+80,104,x,34);c.closePath();k.ink(k.lin(x,0,x+160,0,'#5a0616','#c81b39','#5a0616'),{stroke:GOLD,width:6});k.circle(x,42,11,GOLD);k.rect(x-4,48,8,30,GOLD)}
}
// The old-studio soundstage: painted sunset cyclorama, deco fans, black mirror floor.
export function backdrop(k,{sky=['#2a1055','#c23a7a','#ffb35c'],floorY=560,fan=GOLD}={}){
  k.rect(-700,-700,2700,floorY+700,k.lin(0,-100,0,floorY,...sky));
  for(let i=0;i<60;i++){const x=rnd(i,1)*2200-460,y=rnd(i,2)*380-300;k.star(x,y,4+rnd(i,3)*7*(1+.4*Math.sin(k.t*4+i)),CREAM,{points:4,inner:.25,alpha:.8})}
  for(let i=0;i<15;i++){const a=Math.PI+(i+.5)/15*Math.PI;k.poly([[640,floorY],[640+Math.cos(a-.05)*760,floorY+Math.sin(a-.05)*520],[640+Math.cos(a+.05)*760,floorY+Math.sin(a+.05)*520]],fan,{alpha:.17+.1*Math.sin(BEAT(k.t)*Math.PI+i)})}
  for(const [x,h] of [[-260,500],[-80,400],[60,300],[1220,300],[1360,400],[1540,500]]){k.rr(x-46,floorY-h,92,h,[46,46,0,0],k.lin(x-46,0,x+46,0,'#6b2a7a','#e58bb0','#4a1a5c'),{stroke:GOLD,width:5});for(let j=-1;j<2;j++)k.line([[x+j*20,floorY-h+40],[x+j*20,floorY-10]],GOLD,3);k.circle(x,floorY-h-18,16,CREAM)}
}
export function floor(k,floorY=560,{tint='#1a0b2e'}={}){
  k.rect(-700,floorY,2700,800,k.lin(0,floorY,0,720,tint,'#05020a'));
  for(let i=-14;i<=14;i++)k.line([[640+i*70,floorY],[640+i*300,floorY+520]],'#ffffff',1.5,{alpha:.16});
  for(const y of [8,30,66,122])k.line([[-700,floorY+y],[2000,floorY+y]],'#ffffff',1.5,{alpha:.13});
  k.line([[-700,floorY],[2000,floorY]],GOLD,6);
}
export function footlights(k,y=705){for(let i=0;i<17;i++){const x=i*80;k.circle(x,y,46,k.rad(x,y,46,'#ffe9a8aa','#ffe9a800'));k.arc(x,y+14,26,-90,90,{stroke:GOLD,width:10})}}
export function beam(k,x,tx,ty,{color='#fff6cf',alpha=.22,w=170,y=-60}={}){const c=k.ctx;c.save();c.globalCompositeOperation='screen';k.poly([[x-14,y],[x+14,y],[tx+w,ty],[tx-w,ty]],k.lin(x,y,tx,ty,color+'ee',color+'22'),{alpha});k.ellipse(tx,ty,w,w*.16,color,{alpha:alpha*1.3});c.restore()}
// An iris that closes on (x,y) and reopens, with a brass rim. Centred on time `at`.
export function iris(k,at,x=640,y=360,x2=x,y2=y,dur=.9){
  const u=(k.t-at)/dur+.5;if(u<=0||u>=1)return;const q=Math.abs(u*2-1),r=1500*q*q,c=k.ctx,cx=u<.5?x:x2,cy=u<.5?y:y2;
  c.save();c.beginPath();c.rect(-10,-10,1300,740);c.arc(cx,cy,r,0,TAU,true);c.fillStyle='#08030c';c.fill();c.restore();if(r>4)k.circle(cx,cy,r,null,{stroke:GOLD,width:9});
}
export function bulbs(k,x,y,w,h,{gap=42,r=9}={}){const pts=[];for(let i=0;i<=w;i+=gap)pts.push([x+i,y]);for(let i=gap;i<=h;i+=gap)pts.push([x+w,y+i]);for(let i=w-gap;i>=0;i-=gap)pts.push([x+i,y+h]);for(let i=h-gap;i>0;i-=gap)pts.push([x,y+i]);
  pts.forEach(([px,py],i)=>{const on=(i+Math.floor(k.t*4))%3===0;if(on)k.circle(px,py,r*2.6,k.rad(px,py,r*2.6,'#fff0a0cc','#fff0a000'));k.circle(px,py,r,on?'#fffbe0':'#c98a2c',{stroke:'#5a3208',width:2})})}
// The Terms themselves: a parchment that never ends. len = how much has unrolled.
export function parchment(k,x,y,w,len,{title='TERMS',scroll=0}={}){
  k.rect(x-w/2,y,w,len,k.lin(x-w/2,0,x+w/2,0,'#d9c79a','#fff8e4','#fff8e4','#d9c79a'),{stroke:'#8a6a34',width:3});
  for(let i=Math.floor(scroll/18);i*18-scroll<len-70;i++){const yy=y+58+i*18-scroll;if(yy<y+52)continue;k.rect(x-w/2+22,yy,(w-44)*(i%5===4?.55:.85+.15*rnd(i,4)),5,'#7a6a58')}
  if(title)k.text(title,x,y+38,{size:Math.min(34,w/6),font:'Cardo',fill:'#5a2410',quiet:true,max:w-30});
  for(const yy of [y,y+len]){k.rr(x-w/2-20,yy-13,w+40,26,13,k.lin(0,yy-13,0,yy+13,'#fff1c8','#b9883a'),{stroke:'#5a3a10',width:3});k.circle(x-w/2-24,yy,10,GOLD);k.circle(x+w/2+24,yy,10,GOLD)}
}
export function topHat(k,x,y,s){k.layer({x,y,scale:s,rot:-8},()=>{k.rr(-52,-90,104,92,6,'#141018',{stroke:'#000',width:3});k.rect(-52,-22,104,18,RED);k.ellipse(0,0,86,14,'#141018')})}

// ---- the overhead chorus: everyone seen from the catwalk ----
export function topDancer(k,kind,x,y,rot,s,beat){
  const swing=Math.sin(beat*Math.PI),c=k.ctx;c.save();c.translate(x,y);c.rotate(rot);c.scale(s,s);
  k.ellipse(5,8,30,24,'#00000055');
  if(kind==='goose'){
    for(const d of [-1,1]){c.save();c.rotate(d*(.25+.35*Math.abs(swing)));k.ellipse(d*30,4,26,10,'#e9e6dd',{stroke:INK,width:2});c.restore()}
    k.ellipse(0,8,20,28,'#fffdf4',{stroke:INK,width:2.5});k.line([[0,-8],[swing*5,-30]],'#fffdf4',12);k.circle(swing*5,-33,11,'#fffdf4',{stroke:INK,width:2.5});k.poly([[swing*5-6,-41],[swing*6,-58],[swing*5+6,-41]],'#f28c28',{stroke:INK,width:2});
  }else{
    const skin=kind==='robot'?'#59c9bd':kind==='tin'?'#e8743b':kind==='alien'?'#b9c3d6':'#86b96a';
    for(const d of [-1,1]){const a=d*(1.15+swing*d*.55),ex=Math.sin(a)*40,ey=-Math.cos(a)*40;k.line([[d*14,0],[ex,ey]],skin,9);k.layer({x:ex,y:ey,rot:a*57},()=>k.rr(-9,-22,18,30,3,CREAM,{stroke:'#8a6a34',width:2}))}
    k.ellipse(0,4,26,15,skin,{stroke:INK,width:2.5});
    if(kind==='alien'){k.ellipse(0,-2,15,19,'#d8dfeb',{stroke:INK,width:2.5});for(const d of [-1,1])k.ellipse(d*6,-11,4,7,INK)}
    else{k.circle(0,0,14,kind==='lizard'?'#a9d682':'#dfe7ea',{stroke:INK,width:2.5});k.circle(0,0,5,kind==='lizard'?'#5d8a46':'#e8412f')}
  }
  c.restore();
}
// The finale of every good musical: a button.
export function agreeScreen(k,{glow=0,press=0,label='I AGREE'}={}){
  k.rect(-200,-200,1700,1200,k.rad(640,360,900,'#5b6b9a','#141830'));
  k.rr(190,40,900,640,26,'#f7f4ec',{stroke:'#22263a',width:14});k.rect(197,47,886,60,'#2b3050');k.text('Terms and Conditions of Absolutely Everything',640,87,{size:28,fill:'#fff',small:true});
  for(let i=0;i<14;i++)k.rect(250,136+i*22,i%5===4?420:720+rnd(i,3)*40,7,'#9a9ba6');
  k.rr(1040,130,14,310,7,'#d8d5cc');k.rr(1040,130,14,22,7,'#6a6f8a');
  const c=k.ctx;c.save();c.translate(640,535);const s=1-press*.06;c.scale(s,s);
  if(glow>0)k.ellipse(0,0,420,170,k.rad(0,0,420,'#8dffb0cc','#8dffb000'),{alpha:glow});
  k.rr(-270,-66,540,132,66,k.lin(0,-66,0,66,'#57e08a','#149a4a'),{stroke:'#0b5e2c',width:7});k.rr(-240,-56,480,36,18,'#ffffff44');
  k.text(label,0,30,{size:84,font:'Archivo Black',weight:400,fill:'#fff',quiet:true});c.restore();
}
export function finger(k,x,y,s=1){k.layer({x,y,scale:s,rot:-24},()=>{k.rr(-42,0,84,330,42,'#eab58f',{stroke:INK,width:6});k.rr(-24,12,48,62,22,'#f8d6c2',{stroke:'#a8715a',width:3});k.line([[-30,140],[30,134]],'#a8715a',4);k.line([[-30,162],[28,158]],'#a8715a',4);k.rr(-90,250,200,200,60,'#eab58f',{stroke:INK,width:6});k.rr(-100,380,220,400,20,'#2f7fc0',{stroke:INK,width:6})})}
