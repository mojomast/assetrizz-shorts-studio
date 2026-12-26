// Hand-drawn western bits for HIGH NOON RINSE: the gnome, the town, the last dryer.
import {TAU,clamp,mix,rnd} from '../cine.mjs';

const INK='#1b2229';
const path=(k,d,fill,stroke=INK,width=3)=>{const c=k.ctx,p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke(p)}};

// Clement. About 130 units tall, feet at (x,y). Same hat and beard as his cousin Alan from Carry On.
export function gnome(k,x,y,s=1,{squint=0,look=0,talk=false,hat=true,arms=0,rot=0,shadow=true,lw=2.2}={}){
  k.layer({x,y,scale:s,rot},()=>{
    if(shadow)k.ellipse(0,0,34,6,'#2a120840');
    const mouth=talk?Math.abs(Math.sin(k.t*13))*4:0;
    path(k,'M-22 0 C-24 -12 -8 -14 -3 -8 L-3 0Z M22 0 C24 -12 8 -14 3 -8 L3 0Z','#5a3a24',INK,lw);
    path(k,'M-24 -7 C-27 -52 27 -52 24 -7Z','#2f7fc0',INK,lw);
    // serape
    path(k,'M-27 -42 L27 -42 L19 -16 L0 -8 L-19 -16Z','#b5482f',INK,lw);
    path(k,'M-24 -30 L24 -30 M-22 -22 L22 -22',null,'#e8b63f',3);
    for(const side of [-1,1])k.layer({x:side*25,y:-38,rot:-side*arms*65},()=>{path(k,'M-5 0 L-5 20 C-5 26 5 26 5 20 L5 0Z','#2f7fc0',INK,lw);k.circle(0,25,5,'#eebd96',{stroke:INK,width:lw})});
    k.circle(0,-60,18,'#eebd96',{stroke:INK,width:lw});
    path(k,'M-18 -57 C-21 -22 -6 -20 0 -14 C6 -20 21 -22 18 -57 C10 -44 -10 -44 -18 -57Z','#ffffff',INK,lw);
    if(mouth)k.ellipse(0,-43,4,mouth/2+1,'#5a2a22');
    path(k,'M0 -53 C-6 -44 -18 -46 -20 -52 C-12 -52 -8 -58 0 -55 C8 -58 12 -52 20 -52 C18 -46 6 -44 0 -53Z','#f1f3f4',INK,lw*.7);
    k.circle(0,-57,4.5,'#e59a7c',{stroke:INK,width:lw*.6});
    for(const side of [-1,1]){
      const ex=side*7+look*2;k.ellipse(ex,-64,2.6,Math.max(.5,2.8*(1-squint*.8)),INK);
      path(k,`M${side*2.5} ${-68+squint*2} L${side*13} ${-70-squint}`,null,'#ffffff',3.4);
    }
    if(hat){
      path(k,'M0 -130 C8 -112 18 -90 24 -70 L-24 -70 C-16 -92 -8 -112 0 -130Z','#c23b33',INK,lw);
      path(k,'M-31 -70 C-12 -77 12 -77 31 -70 C14 -66 -14 -66 -31 -70Z','#8e2b26',INK,lw);
      path(k,'M-19 -83 C-6 -87 6 -87 19 -83',null,'#e8b63f',4);
      k.star(0,-85,6,'#ffd76a',{stroke:INK,width:1});
    }
  });
}

// Extreme close-up of Clement's eyes. Fills the frame.
export function gnomeEyes(k,{squint=.35,look=0,zoom=1,glint=0}={}){
  k.layer({x:640,y:360,scale:zoom},()=>{k.layer({x:-640,y:-360},()=>{
    k.rect(-100,-100,1480,920,k.rad(640,380,800,'#f6c9a0','#dd9a72','#9c5a3c'));
    for(let i=0;i<90;i++)k.circle(rnd(i,1)*1280,200+rnd(i,2)*340,1.5+rnd(i,3)*3,'#a8603f55');
    for(const side of [-1,1]){
      const ex=640+side*315,ey=374,open=82*(1-squint*.62);
      const eye=`M${ex-190} ${ey} C${ex-100} ${ey-open*1.35} ${ex+100} ${ey-open*1.35} ${ex+190} ${ey} C${ex+100} ${ey+open} ${ex-100} ${ey+open} ${ex-190} ${ey}Z`;
      const c=k.ctx;c.save();c.clip(new Path2D(eye));
      k.rect(ex-200,ey-120,400,240,'#fbf4e8');
      const ix=ex+look*55-side*8;
      k.circle(ix,ey,68,k.rad(ix,ey,68,'#8fd0f0','#2f7fc0','#123a5c'));
      for(let i=0;i<30;i++){const a=i/30*TAU;k.line([[ix+Math.cos(a)*32,ey+Math.sin(a)*32],[ix+Math.cos(a)*62,ey+Math.sin(a)*62]],'#d6f2ff55',2)}
      k.circle(ix,ey,31,'#0b1218');
      // the only thing he can see: the dryer
      k.rr(ix-19,ey-17,26,30,4,'#e8b63f',{alpha:.85});k.circle(ix-6,ey,8,'#3b2a18',{alpha:.9});
      k.circle(ix+21,ey-24,11,'#ffffff');k.circle(ix-26,ey+22,4,'#ffffffaa');
      k.rect(ex-200,ey-130,400,60,'#7a3a2233');c.restore();
      path(k,eye,null,'#4a2416',9);
      path(k,`M${ex-205} ${ey-12} C${ex-100} ${ey-open*1.35-34} ${ex+100} ${ey-open*1.35-34} ${ex+205} ${ey-12}`,null,'#a8603f',9);
      // crow's feet and bags
      for(let j=0;j<3;j++)path(k,`M${ex+side*205} ${ey-10+j*24} q${side*40} ${j*14-12} ${side*78} ${j*26-18}`,null,'#a8603f',6);
      path(k,`M${ex-130} ${ey+open+20} q130 34 260 0`,null,'#a8603f',6);
      // brow: a whole hedge
      const by=ey-118+squint*30;
      for(let i=0;i<70;i++){const u=i/69,bx=ex-side*205+side*u*410,yy=by+side*0+(u-.5)*-30+(1-u)*squint*42+Math.sin(u*3.1)*-18;
        k.line([[bx,yy+rnd(i,4)*26],[bx+side*(30+rnd(i,5)*30),yy-24-rnd(i,6)*26]],i%3?'#ffffff':'#dfe4e8',9+rnd(i,7)*6)}
    }
    path(k,'M585 330 C600 430 530 500 560 540 C600 580 680 580 720 540 C750 500 680 430 695 330',null,'#a8603f',7);
    path(k,'M640 545 C560 500 420 540 300 640 C460 610 560 660 640 600 C720 660 820 610 980 640 C860 540 720 500 640 545Z','#f4f6f7','#8a939a',5);
    path(k,'M-60 -60 H1340 V150 C900 215 380 215 -60 150Z','#8e2b26',INK,7);
  })});
  if(glint){const x=640+315+look*55+13,y=350;k.star(x,y,90*glint,'#ffffff',{points:4,inner:.08,rot:glint*40})}
}

export function sky(k,{sunY=150,sunX=640,dusk=0}={}){
  k.rect(-1600,-1100,4500,1900,k.lin(0,-100,0,520,...(dusk?['#2a1c4a','#a8406a','#ff9a3c','#ffd76a']:['#3f86b0','#7fb8c4','#f2dba6','#ffe2a0'])));
  k.circle(sunX,sunY,230,k.rad(sunX,sunY,230,'#fff7d0cc','#ffe08a00'));k.circle(sunX,sunY,dusk?92:52,dusk?'#ffe28a':'#fffbe6');
}
export function mesas(k,{color='#b8704a',y=520,seed=1}={}){
  for(let i=0;i<9;i++){const x=-900+i*370+rnd(i,seed)*140,w=170+rnd(i,seed+1)*170,h=70+rnd(i,seed+2)*140;
    k.poly([[x-60,y],[x,y-h*.35],[x+18,y-h],[x+w,y-h],[x+w+22,y-h*.4],[x+w+90,y]],color);
    for(let j=1;j<4;j++)k.rect(x+8,y-h+j*h*.2,w,5,'#00000018')}
}
export function ground(k,{y=520,color=['#d99a55','#a8662f']}={}){
  k.rect(-1600,y,4500,900,k.lin(0,y,0,y+260,...color));
  for(let i=0;i<160;i++){const yy=y+6+rnd(i,2)**2*380,s=1+(yy-y)/50;k.ellipse(-700+rnd(i,3)*2700,yy,3*s,s,i%3?'#8a5128':'#f0c27e')}
}
// A false-front building; (x,y) bottom left.
export function front(k,x,y,w,h,sign,{wall='#8a5a3a',trim='#5c3a22',size=26,door=true}={}){
  k.poly([[x,y],[x,y-h],[x+w*.18,y-h],[x+w*.26,y-h-34],[x+w*.74,y-h-34],[x+w*.82,y-h],[x+w,y-h],[x+w,y]],wall,{stroke:INK,width:3});
  for(let i=1;i<w/22;i++)k.rect(x+i*22,y-h+3,2,h-3,'#00000022');
  k.rr(x+14,y-h-6,w-28,52,4,'#f0e0bc',{stroke:INK,width:3});k.text(sign,x+w/2,y-h+31,{size,font:'Bitter',weight:900,fill:trim,max:w-44,small:true});
  k.rect(x-14,y-h*.55,w+28,14,trim,{stroke:INK,width:2});for(const px of [x-6,x+w-2])k.rect(px,y-h*.55,9,h*.55,trim);
  for(const wx of [x+22,x+w-66]){k.rect(wx,y-h*.42,44,56,'#2b1b14',{stroke:'#f0e0bc',width:4});k.rect(wx+21,y-h*.42,3,56,'#f0e0bc')}
  if(door){k.rect(x+w/2-26,y-h*.4,52,h*.4,'#2b1b14');for(const side of [-1,1])k.rr(x+w/2+(side<0?-26:2),y-h*.3,24,h*.17,4,'#c08a4e',{stroke:INK,width:2})}
}
export function lint(k,x,y,r,spin){k.layer({x,y,rot:spin},()=>{k.circle(0,0,r*.8,'#a9a0a8cc');for(let i=0;i<34;i++){const a=i/34*TAU,q=r*(.45+rnd(i,4)*.55);k.line([[Math.cos(a)*q,Math.sin(a)*q],[Math.cos(a+2.1)*r*.9,Math.sin(a+2.1)*r*.9]],i%4?'#8d8590':'#e7dfe6',Math.max(1.5,r*.05))}
  k.circle(r*.2,-r*.1,r*.12,'#ff7ab8');k.rect(-r*.4,r*.1,r*.22,r*.1,'#4aa3ea')})}

// The last working dryer. (x,y) is the floor under it; 300 x 420 at s=1.
export function dryer(k,x,y,s=1,{open=0,spin=0,inside,glow=.6,label='LAST ONE',note}={}){
  k.layer({x,y,scale:s},()=>{
    if(glow)k.circle(0,-210,380,k.rad(0,-210,380,`rgba(255,214,110,${glow*.55})`,'rgba(255,214,110,0)'));
    k.ellipse(0,0,180,18,'#1b0c0455');
    k.rr(-150,-420,300,412,18,k.lin(-150,0,150,0,'#ffd257','#f0ae2c','#b87318'),{stroke:INK,width:6});
    k.rr(-132,-404,264,78,8,'#f6e8c4',{stroke:INK,width:4});k.text(label,0,-352,{size:36,font:'Bitter',weight:900,fill:'#8e2b26',max:240,quiet:true});
    k.circle(0,-175,112,'#8b9aa3',{stroke:INK,width:6});k.circle(0,-175,90,k.rad(0,-175,90,'#6d5a40','#1b130c'),{stroke:INK,width:4});
    const c=k.ctx;c.save();c.beginPath();c.arc(0,-175,88,0,TAU);c.clip();
    if(spin)for(let i=0;i<6;i++){const a=k.t*spin+i*TAU/6;k.ellipse(Math.cos(a)*50,-175+Math.sin(a)*50,28,16,['#4aa3ea','#e8543f','#f4f0e4'][i%3])}
    inside?.(k);c.restore();
    if(open<.5){k.circle(0,-175,90,'#bfe6f51c');k.arc(0,-175,72,-60,10,{stroke:'#ffffff99',width:9});k.rr(80,-196,22,44,8,'#c9d3d8',{stroke:INK,width:3})}
    else k.layer({x:-112,y:-175,sx:.28},()=>{k.circle(-100,0,108,'#8b9aa3',{stroke:INK,width:12});k.circle(-100,0,80,'#bfe6f566')});
    for(const lx of [-124,104])k.rect(lx,-10,20,14,'#3b4550');
    k.rr(-36,-48,72,26,5,'#3b4550',{stroke:INK,width:3});k.rect(-18,-39,36,7,'#0b0f12');
    if(note){k.layer({x:40,y:-290,rot:-6},()=>{k.rr(-118,-34,236,68,6,'#fffbe8',{stroke:INK,width:4});k.text(note,0,12,{size:34,font:'Bitter',weight:900,fill:'#a3241d',max:210})})}
  });
}
export function jeans(k,x,y,s=1,rot=0){k.layer({x,y,scale:s,rot},()=>{
  path(k,'M-46 0 H46 L56 150 H16 L0 52 L-16 150 H-56Z','#3f6ea5');
  path(k,'M-46 18 H46 M0 18 V52 M-34 20 q4 22 26 20 M34 20 q-4 22 -26 20',null,'#e8b63f',2.5);
  k.rect(-46,0,92,13,'#2d5482',{stroke:INK,width:3})})}
export function quarter(k,x,y,r,spin=0,{token=false}={}){k.layer({x,y,sx:.25+.75*Math.abs(Math.cos(spin))},()=>{k.circle(0,0,r,token?'#e8b63f':'#cfd8de',{stroke:INK,width:Math.max(2,r*.1)});k.circle(0,0,r*.72,null,{stroke:token?'#8a5a12':'#7d8b94',width:r*.1});k.star(0,0,r*.42,token?'#8a5a12':'#7d8b94')})}
export function sock(k,x,y,s=1,rot=0){k.layer({x,y,scale:s,rot},()=>{path(k,'M-12 -40 H14 V4 C14 14 34 12 36 26 C38 40 14 42 0 38 C-14 34 -12 20 -12 8Z','#f4f0e4',INK,3);path(k,'M-12 -28 H14 M-12 -19 H14',null,'#e8543f',5);path(k,'M18 40 C38 40 38 18 24 14',null,'#e8543f',3)})}
export function sweat(k,x,y,s=1){k.layer({x,y,scale:s},()=>{path(k,'M0 -22 C10 -4 14 2 14 10 C14 20 8 25 0 25 C-8 25 -14 20 -14 10 C-14 2 -10 -4 0 -22Z','#bfe6f5','#3f7f9c',3);k.circle(-5,9,4,'#ffffff')})}
export function woodSign(k,x,y,text,{w=230,h=66,size=28,rot=0,fill='#e6c48a',ink='#4a2416'}={}){k.layer({x,y,rot},()=>{k.rr(-w/2,-h/2,w,h,7,fill,{stroke:INK,width:4});for(let i=1;i<3;i++)k.rect(-w/2+6,-h/2+i*h/3,w-12,2,'#00000022');for(const q of [-1,1])k.circle(q*(w/2-12),0,4,INK);k.text(text,0,size*.36,{size,font:'Bitter',weight:900,fill:ink,max:w-44})})}
export {mix,clamp};
