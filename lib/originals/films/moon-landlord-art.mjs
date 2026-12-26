// Reusable art for The Moon's Landlord.
import {rnd,TAU} from '../cine.mjs';

// The Moon as a lettable property: cratered disc, radius r, with an optional front door (door 0..1 opens it).
export function moonProperty(k,x,y,r,{door=null,sign=false,glow=.35}={}){
  if(glow)k.circle(x,y,r*1.7,k.rad(x,y,r*1.7,[0,`rgba(255,255,255,${glow})`],[.55,`rgba(255,255,255,${glow*.5})`],[1,'rgba(255,255,255,0)']));
  k.circle(x,y,r,k.rad(x-r*.35,y-r*.35,r*1.6,'#ffffff','#e4e4e4','#9c9c9c'),{stroke:'#2a2a2a',width:Math.max(2,r*.012)});
  [[-.42,-.3,.2],[.36,-.46,.13],[.55,.12,.17],[-.6,.28,.11],[.12,.62,.14],[-.14,-.66,.07],[-.2,.34,.06],[.3,-.08,.05]].forEach(([a,b,s])=>{
    k.ellipse(x+a*r,y+b*r,s*r,s*r*.86,'#b4b4b4');k.ellipse(x+a*r+s*r*.16,y+b*r+s*r*.14,s*r*.72,s*r*.6,'#c9c9c9')});
  if(door!=null){const w=r*.34,h=r*.62,dx=x-w/2,dy=y-h*.45;
    k.rr(dx-r*.03,dy-r*.03,w+r*.06,h+r*.03,[w/2,w/2,0,0],'#555555');k.rr(dx,dy,w,h,[w/2,w/2,0,0],door>0?'#0a0a0a':'#6f6f6f');
    if(door>0)k.rr(dx,dy,w*(1-door*.82),h,[w/2*(1-door*.82),4,0,0],'#777777',{stroke:'#333333',width:3});
    else k.circle(dx+w*.8,dy+h*.6,r*.025,'#eeeeee');
    k.rect(dx-r*.08,dy+h,w+r*.16,r*.045,'#8a8a8a')}
  if(sign){k.rect(x+r*.5,y-r*1.28,r*.03,r*.5,'#999999');k.rr(x+r*.24,y-r*1.45,r*.6,r*.27,4,'#f4f4f4',{stroke:'#222222',width:3});k.text('TO LET',x+r*.54,y-r*1.26,{size:r*.15,font:'Anton',weight:400,fill:'#111111',quiet:true})}
}

// Brass-and-tripod amateur telescope; origin = tripod feet centre, tube aimed up and to the right.
export function telescope(k,x,y,{scale=1,tilt=-28,flip=false}={}){
  k.layer({x,y,sx:flip?-scale:scale,sy:scale},()=>{
    for(const fx of [-70,0,70])k.line([[0,-170],[fx,0]],'#3a3a3a',9);
    k.layer({x:0,y:-178,rot:tilt},()=>{k.rr(-110,-22,220,44,10,'#d8d8d8',{stroke:'#222222',width:4});k.rr(96,-34,60,68,8,'#a8a8a8',{stroke:'#222222',width:4});k.rr(-138,-13,34,26,5,'#555555');for(const q of [-60,30])k.rect(q,-22,10,44,'#666666')});
    k.circle(0,-172,14,'#444444');
  });
}

// An itemised receipt that unrolls downward. rows=[[label,price]], u 0..1 is how much has printed.
export function receipt(k,x,y,w,rows,u,{title='INVOICE',step=62}={}){
  const h=170+rows.length*step,shown=h*u;
  k.layer({x,y,clip:[-w/2-12,-20,w+24,shown+40]},()=>{
    k.rect(-w/2+10,10,w,h,'#00000066');k.rect(-w/2,0,w,h,'#f6f6f2');
    for(let i=0;i<w/20;i++)k.poly([[-w/2+i*20,h],[-w/2+i*20+10,h+14],[-w/2+i*20+20,h]],'#f6f6f2');
    k.text(title,0,66,{size:46,font:'Anton',weight:400,fill:'#111111',max:w-50,quiet:true});
    k.line([[-w/2+24,92],[w/2-24,92]],'#111111',3,{dash:[10,8]});
    rows.forEach(([a,b],i)=>{const yy=140+i*step;k.text(a,-w/2+30,yy,{size:31,font:'Courier 10 Pitch',fill:'#111111',align:'left',max:w*.66,quiet:true});k.text(b,w/2-30,yy,{size:31,font:'Courier 10 Pitch',fill:'#111111',align:'right',quiet:true})});
  });
  k.rr(x-w/2-22,y-24,w+44,30,12,'#8a8a8a',{stroke:'#222222',width:3});
}

// Rubber-stamp verdict that slams in at time `at`.
export function rubberStamp(k,text,x,y,at,{size=80,rot=-10,fill='#111111',paper='#ffffffe8'}={}){
  if(k.t<at)return;const u=k.p(at,at+.18,'in'),w=k.measure(text,{size,font:'Anton',weight:400})+50;
  k.layer({x,y,rot,scale:2.4-1.4*u,alpha:u},()=>{k.rr(-w/2,-size*.78,w,size*1.15,10,paper,{stroke:fill,width:8});k.text(text,0,size*.16,{size,font:'Anton',weight:400,fill,quiet:u<1})});
}

// Starfield with slow twinkle.
export function stars(k,{count=160,seed=3,w=1280,h=720}={}){
  for(let i=0;i<count;i++)k.circle(rnd(i,seed)*w,rnd(i,seed+1)*h,.6+rnd(i,seed+2)*1.8,'#ffffff',{alpha:.35+.6*Math.abs(Math.sin(k.t*(.4+rnd(i,seed+3))+rnd(i,seed+4)*TAU))});
}
