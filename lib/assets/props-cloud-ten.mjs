// Props copied from lib/commercials/ads/cloud-ten.mjs (harvest: do not edit the original).

const P={font:'Poppins',weight:600},NIGHT='#3d3878',LAV='#8d86d0',BLUE='#bcd9f7',MOON='#ffe8a0',CREAM='#fffaf0',TAU=Math.PI*2;
function pillow(k,x,y,w,h,rot,[a,b,d]=['#ffffff','#dfe6fb','#a9a6de']){const c=k.ctx;k.layer({x,y,rot},()=>{
  const q=()=>{c.beginPath();c.moveTo(-w/2,-h/2);c.bezierCurveTo(-w*.25,-h*.62,w*.25,-h*.62,w/2,-h/2);c.bezierCurveTo(w*.56,-h*.2,w*.56,h*.2,w/2,h/2);c.bezierCurveTo(w*.25,h*.62,-w*.25,h*.62,-w/2,h/2);c.bezierCurveTo(-w*.56,h*.2,-w*.56,-h*.2,-w/2,-h/2);c.closePath()};
  k.layer({y:h*.12},()=>{q();k.ink('#2a236240')});q();k.ink(k.rad(-w*.14,-h*.2,w*.72,[0,a],[.5,b],[1,d]),{stroke:'#fffdf6',width:3});
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([i,j])=>{k.line([[i*w*.45,j*h*.42],[i*w*.3,j*h*.24]],d,2.5,{alpha:.7});k.line([[i*w*.46,j*h*.34],[i*w*.36,j*h*.16]],d,2,{alpha:.5})});
})}
function fence(k,x,y,s){k.layer({x,y,scale:s},()=>{for(let r=0;r<2;r++)k.rr(-78,-74+r*32,156,13,6,k.lin(0,-74+r*32,0,-61+r*32,'#fffdf6','#cfcaf0'));for(let i=-1;i<2;i++){k.rr(i*54-9,-98,18,100,9,k.lin(i*54-9,0,i*54+9,0,'#ffffff','#bdb8e8'));k.rr(i*54-9,-98,18,100,9,null,{stroke:'#8d86d0',width:1.5})}})}
const H=112,L=400;
function sleeper(k,{sink=0,mask=1,drop=0}={}){                                      // on his side, head to the left; hip on the hinge
  k.layer({x:292,y:-58+sink+drop,rot:-90},()=>{k.actor('m',0,0,1.56,{motion:'deadpan',emotion:'deadpan',shadow:false,feet:false,amplitude:0});
    if(mask>0)k.layer({scale:1.56,x:(1-mask)*-26},()=>{k.line([[-27,-361],[27,-361]],'#6c63b8',3);k.rr(-23,-370,46,18,8,k.lin(0,-370,0,-352,'#8d86d0','#5d54a8'),{stroke:'#4b4386',width:1.2});[-11,11].forEach(q=>k.arc(q,-364,6,115,245,{stroke:MOON,width:1.8}))});
  });
}
function half(k,d,ang,h,o){const c=k.ctx,puff=h/H,top=-h;k.layer({rot:-d*ang},()=>{
  const x0=d<0?-L:0,edge=d*L;
  // back edge of the pillow top
  k.rr(x0+(d<0?8:0),top-20*puff,L-8,40*puff+4,d<0?[18*puff,0,0,0]:[0,18*puff,0,0],k.lin(0,top-20,0,top+16,'#fffdf6','#d5d8f7'));
  if(d<0&&o.pillow!==0)pillow(k,-312,top-26*puff-6,190,88*k.mix(.55,1,puff),-4,['#fffef6','#ffeeb8','#d9b46a']);
  if(o.sleeper!==false)k.layer({clip:d<0?[-900,-900,745,900+(puff>.5?0:top+6)]:[232,-900,700,900+(puff>.5?0:top+6)]},()=>k.layer({y:top},()=>sleeper(k,o)));
  // duvet
  if(o.sleeper!==false)k.layer({y:top+(o.drop??0)},()=>{const by=(o.sink??0)*.55,e=d<0?-176:252,rise=-134+by+(o.breath??0);
    const lo=Math.min(40,h-6);const path=q=>{q.moveTo(0,lo);q.lineTo(0,rise);if(d<0){q.bezierCurveTo(-60,rise-6,-120,rise-26,e-6,rise-22);q.bezierCurveTo(e-26,rise+40,e-10,-10,e+8,lo)}else{q.bezierCurveTo(90,rise+4,170,rise+36,e,rise+48);q.bezierCurveTo(e+24,rise+90,e+16,-6,e+6,lo)}q.closePath()};
    c.beginPath();path(c);k.ink(k.lin(0,rise-26,0,30,[0,'#e8f4ff'],[.35,BLUE],[1,'#7f97d8']));
    k.layer({clip:path},()=>{for(let i=-6;i<8;i++){k.line([[i*62-90,rise-50],[i*62+90,50]],'#ffffff',2.4,{alpha:.65});k.line([[i*62+90,rise-50],[i*62-90,50]],'#ffffff',2.4,{alpha:.65});k.line([[i*62-87,rise-50],[i*62+93,50]],'#6f86c9',1.6,{alpha:.45});}
      for(let i=-5;i<6;i++)k.circle(i*62,-46+by,4,MOON);
      if(d<0)k.poly([[e-40,-200],[e+34,-200],[e+42,60],[e-20,60]],k.lin(e-20,0,e+42,0,'#ffffff','#e6ecff'))});
    c.beginPath();path(c);k.ink(null,{stroke:'#7d8fd2',width:1.5,alpha:.6});
  });
  // front face
  const r=Math.min(30,h*.42);k.rr(x0,top+2*puff,L,h,d<0?[r,0,0,r]:[0,r,r,0],k.lin(0,top,0,0,[0,'#ffffff'],[.4,'#eceeff'],[1,'#a29fdc']));
  if(puff>.35){k.layer({clip:[x0,top+2*puff,L,h,d<0?[r,0,0,r]:[0,r,r,0]]},()=>{
      for(let i=0;i<7;i++){const x=x0+i*62+(d<0?14:4),v=(o.wave??0)*Math.sin(k.t*7-(x+400)*.012)*7*puff;k.ellipse(x+28,top+h*.52+v,34,h*.36,k.rad(x+20,top+h*.36+v,44,'#ffffff','#e9ebff00'));k.circle(x+59,top+h*.52,3.5,'#8d86d0')}
      k.rect(x0,top+h*.16,L,2,'#8d86d0',{alpha:.45});k.rect(x0,top+h*.88,L,2,'#6f67b8',{alpha:.5})})}
  else k.rect(x0,-h+3,L,2,'#fff');
  k.rr(x0,top+2*puff-3,L,6,3,'#fffdf6');k.rr(x0,-5,L,7,3,d*1>0?'#8d86d0':'#8d86d0');
})}
function mattress(k,x,y,s,{l=1,r=1,al=0,ar=0,led,ledBad=false,...o}={}){k.layer({x,y,scale:s},()=>{
  const hl=Math.max(12,H*l),hr=Math.max(12,H*r);if(al<3&&ar<3){half(k,1,ar,hr,o);half(k,-1,al,hl,o)}
  else{const b=(ar-al)/2;for(const d of [1,-1])k.layer({clip:q=>{q.rotate(-b*Math.PI/180);q.rect(d<0?-900:-.5,-900,900,1100);q.rotate(b*Math.PI/180)}},()=>half(k,d,d<0?al:ar,d<0?hl:hr,o))}
  if(led&&l>.6&&r>.6){k.rr(-74,-H*.78,148,62,16,'#2b2560',{stroke:'#fffdf6',width:4});k.text(led,0,-H*.78+42,{font:'Poppins',weight:600,size:31,fill:ledBad?'#ff9db0':MOON,quiet:true})}
})}
export {pillow,fence,mattress};
