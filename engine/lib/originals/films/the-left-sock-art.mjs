// Art for THE LEFT SOCK: the sock itself, deep space, a world, a very large ship and two feet.
// Everything is drawn straight onto the kit so it can be lit, spun and repeated.
import {rnd,TAU,clamp,mix} from '../cine.mjs';

const INK='#171226';
export const KYLE={body:['#fffaf0','#efe2c6','#b9a584'],stripe:'#c8303a',trim:'#e8b23f',patch:'#24406e',tag:"KYLE'S"};
export const THEIRS={body:['#d8fff4','#7fd9c8','#35887f'],stripe:'#7a3fb0',trim:'#ffe27a',patch:'#4a2470',tag:'◊ ◊ ◊'};

function outline(c){
  c.beginPath();c.moveTo(-58,-138);
  c.bezierCurveTo(-30,-146,22,-146,48,-137);
  c.bezierCurveTo(46,-80,42,-30,46,4);
  c.bezierCurveTo(58,34,96,42,126,58);
  c.bezierCurveTo(166,80,158,134,112,136);
  c.bezierCurveTo(72,138,28,128,-6,122);
  c.bezierCurveTo(-54,126,-84,92,-70,50);
  c.bezierCurveTo(-60,20,-54,-4,-55,-40);
  c.closePath();
}
// The sock. Centre of the leg at (x,y), about 300 units tall at scale 1.
export function sock(k,x,y,scale=1,{rot=0,flip=false,colors=KYLE,wave=.04,glow=0,turn=1,tag=true,shade=0}={}){
  if(scale<=0)return;const c=k.ctx;
  if(glow>0){k.layer({x,y,alpha:glow,blend:'screen'},()=>k.circle(0,0,300*scale,k.rad(0,0,300*scale,'#ffe7a8cc','#ffb34733','#ffb34700')))}
  c.save();c.translate(x,y);c.rotate(rot*Math.PI/180);
  const sx=(flip?-1:1)*(Math.abs(turn)<.08?.08:turn);c.scale(scale*sx,scale);
  c.transform(1,0,Math.sin(k.t*1.7)*wave,1,0,0);c.translate(-12,0);
  outline(c);c.fillStyle=k.lin(-70,-60,120,130,...colors.body);c.fill();
  c.save();outline(c);c.clip();
  // heel and toe
  k.circle(-62,96,58,colors.patch);k.ellipse(146,100,50,70,colors.patch);
  c.lineCap='round';
  for(const [cx,cy,r] of [[-62,96,66],[146,100,60]]){c.beginPath();c.ellipse(cx,cy,r,r*(cx>0?1.2:1),0,0,TAU);c.strokeStyle=colors.trim;c.lineWidth=3;c.setLineDash([9,9]);c.stroke();c.setLineDash([])}
  // stripes
  for(const [yy,h,col] of [[-94,22,colors.stripe],[-64,8,colors.trim],[-48,22,colors.stripe]]){c.beginPath();c.moveTo(-80,yy);c.quadraticCurveTo(0,yy+12,70,yy);c.lineTo(70,yy+h);c.quadraticCurveTo(0,yy+h+12,-80,yy+h);c.closePath();c.fillStyle=col;c.fill()}
  // knit: rows of little vees
  c.strokeStyle='#5a3d2a24';c.lineWidth=2;c.beginPath();
  for(let yy=-104;yy<140;yy+=13)for(let xx=-84;xx<166;xx+=13){c.moveTo(xx-4,yy-4);c.lineTo(xx,yy+2);c.lineTo(xx+4,yy-4)}
  c.stroke();
  // ribbed cuff
  k.rect(-70,-150,135,36,colors.body[1]);
  for(let i=0;i<15;i++){k.rect(-62+i*8,-150,3.4,36+Math.sin(i*.45)*2,colors.body[2]);k.rect(-58.4+i*8,-150,1.6,36,'#ffffff99')}
  k.rect(-70,-114,135,3,colors.body[2]);
  // the darn, a badge of service
  c.save();c.translate(52,108);c.rotate(-.2);k.rr(-20,-15,40,30,9,colors.trim+'aa');c.strokeStyle=colors.stripe;c.lineWidth=3;c.beginPath();for(let i=-14;i<=14;i+=7){c.moveTo(i,-13);c.lineTo(i,13);c.moveTo(-17,i*.8);c.lineTo(17,i*.8)}c.stroke();c.restore();
  // form shading and sheen
  k.rect(-100,-160,300,320,k.lin(-72,0,60,0,'#1a0f3055','#1a0f3000'));
  c.beginPath();c.moveTo(24,-130);c.bezierCurveTo(22,-60,16,-6,28,30);c.bezierCurveTo(44,56,92,56,122,74);c.strokeStyle='#ffffffaa';c.lineWidth=9;c.stroke();
  if(shade)k.rect(-100,-160,300,320,'#050816',{alpha:shade});
  c.restore();
  outline(c);c.strokeStyle=INK;c.lineWidth=5;c.lineJoin='round';c.stroke();
  if(tag&&!flip&&turn>.5){c.save();c.translate(-8,-4);c.rotate(-.06);k.rr(-36,-14,72,28,3,'#fdfbf4',{stroke:colors.stripe,width:2,dash:[5,3]});k.text(colors.tag,0,7,{size:19,font:'Courier 10 Pitch',weight:700,fill:colors.stripe,quiet:true});c.restore()}
  c.restore();
}

export function stars(k,{n=200,seed=1,x0=-700,y0=-500,w=2700,h=1800,size=1.6,color='#dfeaff',twinkle=true}={}){
  const c=k.ctx;c.fillStyle=color;
  for(let i=0;i<n;i++){const x=x0+rnd(i,seed)*w,y=y0+rnd(i,seed+1)*h,r=(.4+rnd(i,seed+2)**3*1.8)*size*(twinkle?.85+.15*Math.sin(k.t*2+i):1);
    if(r<1.6)c.fillRect(x,y,r*1.6,r*1.6);else{c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}}
}
export function space(k,{tint='#101c46'}={}){k.bg(k.lin(0,0,0,720,'#02030a','#060a1c',tint))}
export function nebula(k,x,y,r,color){k.circle(x,y,r,k.rad(x,y,r,color,color.slice(0,7)+'00'))}

// A whole planet with weather, a day side and a burning rim.
export function world(k,cx,cy,r,{spin=0,light=-.45}={}){
  const c=k.ctx;
  k.circle(cx,cy,r*1.09,k.rad(cx,cy,r*1.09,[0,'#5fc8ff00'],[.88,'#5fc8ff00'],[.92,'#8fdcff99'],[1,'#5fc8ff00']));
  k.circle(cx,cy,r,k.rad(cx+light*r,cy-r*.55,r*1.9,'#8fd6f5','#2a78b8','#0e2c58','#050d24'));
  c.save();c.beginPath();c.arc(cx,cy,r,0,TAU);c.clip();
  for(let i=0;i<13;i++){const u=((rnd(i,3)+spin*.02)%1+1)%1,x=cx+(u*2.6-1.3)*r,y=cy+(rnd(i,4)*1.8-1)*r,s=r*(.08+rnd(i,5)*.15);
    c.beginPath();for(let j=0;j<=14;j++){const a=j/14*TAU,q=s*(.6+rnd(i*20+j%14,6)*.8),px=x+Math.cos(a)*q*1.3,py=y+Math.sin(a)*q*.75;j?c.lineTo(px,py):c.moveTo(px,py)}c.closePath();c.fillStyle=i%3?'#4f9a6a':'#b0a368';c.fill()}
  c.strokeStyle='#ffffff55';c.lineCap='round';
  for(let i=0;i<22;i++){const u=((rnd(i,13)+spin*.033)%1+1)%1,x=cx+(u*2.6-1.3)*r,y=cy+(rnd(i,14)*1.9-.98)*r,l=r*(.1+rnd(i,15)*.25);c.lineWidth=r*(.008+rnd(i,16)*.022);c.beginPath();c.moveTo(x-l,y);c.quadraticCurveTo(x,y-l*.3,x+l,y+l*.06);c.stroke()}
  k.circle(cx,cy,r,k.rad(cx+light*r,cy-r*.6,r*2,[0,'#02040c00'],[.45,'#02040c00'],[.8,'#02040ccc'],[1,'#02040cf2']));
  c.restore();
}

export function helmet(k,x,y,r,rot=0){
  k.layer({x,y,rot},()=>{
    k.circle(0,0,r,k.rad(-r*.3,-r*.35,r*1.6,'#ffffff05','#bfe6f522','#bfe6f566'),{stroke:'#eef6fa',width:Math.max(2,r*.07)});
    k.arc(0,0,r*.78,-72,-10,{stroke:'#ffffffcc',width:r*.09});k.arc(0,0,r*.78,6,14,{stroke:'#ffffffcc',width:r*.09});
    k.rr(-r*.8,r*.82,r*1.6,r*.26,r*.12,'#c9d3d8',{stroke:INK,width:2});
  });
}

// Their ship: a vast slab of engineering with a great many windows and one laundry hatch.
export function ship(k,x,y,s=1,{lit=0}={}){
  const c=k.ctx;c.save();c.translate(x,y);c.scale(s,s);
  k.ellipse(0,60,1000,300,k.rad(0,60,1000,'#7a5cff33','#7a5cff00'));
  k.ellipse(0,-30,330,170,k.lin(0,-200,0,0,'#6a5f96','#2a2448'),{stroke:INK,width:4});
  k.ellipse(0,20,900,150,k.lin(0,-130,0,170,'#8b81b8','#45396e','#1a1533'),{stroke:INK,width:5});
  for(let i=-8;i<=8;i++)k.line([[i*38,-120],[i*108,30]],'#1a153388',3);
  k.ellipse(0,44,880,100,k.lin(0,-50,0,150,'#3b3163','#141029'));
  for(let row=0;row<3;row++)for(let i=0;i<44;i++){const u=(i+.5*(row%2))/44*2-1,wx=u*(840-row*90),wy=18+row*30+Math.sqrt(1-u*u)*(30+row*7);
    const on=rnd(i,row+20)<.45+lit;if(on)k.rect(wx-5,wy,10,6,lit?'#fff0b0':rnd(i,row+30)<.3?'#9ffff0':'#ffe39a')}
  k.ellipse(0,140,200,42,'#0b0819',{stroke:'#8b81b8',width:6});
  k.ellipse(0,142,160,30,k.rad(0,142,170,'#f4fffd','#8ff5e4','#2b6f8066'));
  for(let i=0;i<11;i++){const a=(i/10)*Math.PI;k.circle(Math.cos(a)*860,28+Math.sin(a)*132,11,(Math.floor(k.t*1.5)+i)%4?'#6a5f96':'#ff9ae0')}
  c.restore();
}

// Two grey feet, one of them dressed. The single most important shot in history.
export function feet(k,{reveal=1}={}){
  const skin=k.lin(-90,0,160,0,'#dfe6ee','#b4bccb','#7d849e');
  const leg=(x,flip)=>k.layer({x,y:0,sx:flip},()=>{
    const c=k.ctx;c.beginPath();c.moveTo(-62,-20);c.bezierCurveTo(-56,200,-40,380,-46,520);c.bezierCurveTo(-50,590,0,610,60,598);
    c.bezierCurveTo(100,590,150,586,176,610);c.bezierCurveTo(200,640,160,652,120,645);c.bezierCurveTo(170,670,120,690,86,668);c.bezierCurveTo(90,700,30,690,10,668);
    c.bezierCurveTo(-60,680,-92,640,-74,590);c.bezierCurveTo(-52,520,-80,300,-90,-20);c.closePath();k.ink(skin,{stroke:INK,width:6});
    k.line([[-60,100],[-48,300]],'#ffffff44',14);k.ellipse(-35,530,20,30,'#ffffff22');
  });
  leg(430,1);leg(850,1);
  if(reveal>0)sock(k,838,448,1.42,{colors:THEIRS,wave:.015,tag:true,glow:.35*reveal});
}
