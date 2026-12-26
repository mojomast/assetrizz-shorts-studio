// Art for RETURN POLICY. All pure functions of k.t and arguments.
import {W,H,clamp,rnd,TAU} from '../cine.mjs';

// Abduction tractor beam from (x,top) widening down to the floor, with rising rings and motes.
export function tractorBeam(k,x,{top=90,bottom=690,w0=80,w1=330,color='#9fffe0',alpha=1}={}){
  if(alpha<=0)return;const c=k.ctx;c.save();c.globalCompositeOperation='screen';c.globalAlpha*=clamp(alpha);
  k.poly([[x-w0/2,top],[x+w0/2,top],[x+w1/2,bottom],[x-w1/2,bottom]],k.lin(0,top,0,bottom,color+'cc',color+'55'));
  for(let i=0;i<6;i++){const u=((i/6-k.t*.45)%1+1)%1,y=top+(bottom-top)*u,w=w0+(w1-w0)*u;k.ellipse(x,y,w/2,w*.07,null,{stroke:'#e8fff8',width:3,alpha:.55})}
  for(let i=0;i<34;i++){const u=((rnd(i,1)-k.t*(.2+rnd(i,2)*.3))%1+1)%1,w=w0+(w1-w0)*u;k.circle(x+(rnd(i,3)-.5)*w*.85,top+(bottom-top)*u,1.5+rnd(i,4)*3,'#ffffff')}
  k.ellipse(x,bottom,w1*.62,w1*.09,color+'aa');c.restore();
}
// Paper swing tag on a string, for merchandise (or a friend) being returned. (x,y) is the knot.
export function returnTag(k,x,y,{text='RETURN',sub='no receipt',scale=1,rot=8}={}){
  k.layer({x,y,scale,rot:rot+Math.sin(k.t*3)*4},()=>{k.line([[0,0],[10,34]],'#7a1f1a',3);
    k.poly([[10,28],[52,50],[52,128],[-32,128],[-32,50]],'#f3e2ae',{stroke:'#3a2a14',width:3});k.circle(10,44,6,'#3a2a14');
    k.text(text,10,86,{size:22,fill:'#a3241d',max:76,quiet:true});k.text(sub,10,112,{size:15,weight:600,fill:'#3a2a14',max:76,quiet:true})});
}
// Rubber stamp impression that slams on at time `at`.
export function slamStamp(k,text,x,y,at,{size=78,color='#d0342c',rot=-9,paper='#fff6'}={}){
  if(k.t<at)return;const u=clamp((k.t-at)/.16),s=2.4-1.4*u;
  k.layer({x,y,scale:s,rot,alpha:.3+.7*u},()=>{const w=k.measure(text,{size,font:'Anton',weight:400})+56;
    k.rr(-w/2,-size*.78,w,size*1.34,10,paper,{stroke:color,width:9});k.text(text,0,size*.34,{size,font:'Anton',weight:400,fill:color,quiet:true})});
}
// Hanging illuminated department sign on two chains.
export function deptSign(k,x,y,text,{w=420,color='#1f7a6d',ink='#fff6e0'}={}){
  k.line([[x-w/2+40,0],[x-w/2+40,y-40]],'#59636a',4);k.line([[x+w/2-40,0],[x+w/2-40,y-40]],'#59636a',4);
  k.rr(x-w/2,y-44,w,88,14,color,{stroke:'#12201e',width:5});k.text(text,x,y+19,{size:52,font:'Anton',weight:400,fill:ink,max:w-30,quiet:true});
}
// Brass counter bell; hit is the time it was last struck.
export function deskBell(k,x,y,hit=-9,{scale=1}={}){
  const d=k.t-hit,j=d>0&&d<.5?Math.sin(d*60)*6*(1-d*2):0;
  k.layer({x,y,scale},()=>{k.rr(-42,-10,84,12,4,'#3a2a1a');k.layer({rot:j},()=>{k.ctx.beginPath();k.ctx.arc(0,-10,34,Math.PI,TAU);k.ctx.closePath();k.ink('#e8b63f',{stroke:'#5a3d10',width:3});k.circle(0,-47,8,'#c9962a');k.ellipse(-12,-30,9,5,'#fff8')});
    if(d>0&&d<.6)for(let i=0;i<5;i++){const a=Math.PI+(i+.5)/5*Math.PI,r=50+d*60;k.line([[Math.cos(a)*r,-20+Math.sin(a)*r],[Math.cos(a)*(r+18),-20+Math.sin(a)*(r+18)]],'#e8b63f',4,{alpha:1-d/.6})}});
}
