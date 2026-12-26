// Props copied from lib/commercials/ads/context-crunch.mjs (harvest: do not edit the original).

const PINK='#f9b9c6',ROSE='#ee7f9b',ORANGE='#f47a2c',TURQ='#1fb3ab',DEEP='#12807f',GOLD='#ffc845',CREAM='#fff4dc',INK='#2a1720',MILK='#fffdf6',TAU=Math.PI*2;
const HAND={font:'Comic Relief',weight:700,fill:INK},FAT={font:'Archivo Black',weight:400};
const boil=k=>Math.floor(k.t*8)%4;
function path(k,pts,{smooth=true,closed=true,seed=0,wob=2,dx=0,dy=0}={}){
  const c=k.ctx,b=boil(k),P=pts.map(([x,y],i)=>[x+dx+(k.rnd(i+seed,b)-.5)*wob*2,y+dy+(k.rnd(i+seed,b+9)-.5)*wob*2]),n=P.length;c.beginPath();
  if(!smooth){P.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(closed)c.closePath();return}
  const m=(a,d)=>[(a[0]+d[0])/2,(a[1]+d[1])/2];
  if(closed){c.moveTo(...m(P[n-1],P[0]));for(let i=0;i<n;i++)c.quadraticCurveTo(...P[i],...m(P[i],P[(i+1)%n]));c.closePath()}
  else{c.moveTo(...P[0]);for(let i=1;i<n-1;i++)c.quadraticCurveTo(...P[i],...(i===n-2?P[n-1]:m(P[i],P[i+1])))}
}
function shape(k,pts,fill,{w=7,slip=4,...o}={}){if(fill){path(k,pts,{...o,dx:slip,dy:slip*.7});k.ink(fill)}if(w){path(k,pts,o);k.ink(null,{stroke:INK,width:w})}}
const oval=(x,y,rx,ry,n=12)=>Array.from({length:n},(_,i)=>{const a=i/n*TAU;return [x+Math.cos(a)*rx*1.035,y+Math.sin(a)*ry*1.035]});
const box4=(x,y,w,h)=>[[x,y],[x+w/2,y-1],[x+w,y],[x+w+1,y+h/2],[x+w,y+h],[x+w/2,y+h+1],[x,y+h],[x-1,y+h/2]];
function dots(k,x,y,w,h,color,{gap=13,r=5,from=0,to=1,clip}={}){k.layer({clip:clip??[x,y,w,h]},()=>{for(let j=0;j*gap*.87<=h;j++){const v=k.mix(from,to,j*gap*.87/h);if(v>.06)for(let i=0;i*gap<=w+gap;i++)k.circle(x+i*gap+(j%2)*gap/2,y+j*gap*.87,r*v,color)}})}
function lettering(k,str,x,y,size,{start=-9,stagger=.035,arc=0,fill=CREAM,side=ROSE,depth=9,track=2,drop,max}={}){
  let w=k.measure(str,{...FAT,size})+track*(str.length-1);if(max&&w>max){size*=max/w;w=max}
  let q=x-w/2;const L=[...str].map((ch,i)=>{const cw=k.measure(ch,{...FAT,size}),cx=q+cw/2;q+=cw+track;const u=(cx-x)/(w/2),p=k.p(start+i*stagger,start+i*stagger+.3,'back'),d=drop?.(i)??0;return {ch,cx:cx+d*(i%2?40:-26),cy:y+arc*u*u+d*d*620,rot:u*arc*.16+(k.rnd(i,3)-.5)*4+1.4*Math.sin(k.t*7+i)+d*(i%2?170:-140),p:p*(d>=1?0:1)}});
  for(const pass of [0,1,2])for(const l of L)if(l.p>0)k.layer({x:l.cx,y:l.cy,rot:l.rot,scale:l.p},()=>{const S={...FAT,size,quiet:true};
    if(pass===0)for(let d=depth;d>0;d-=3)k.text(l.ch,d,size*.36-size*.36+d,{...S,fill:INK,stroke:INK,width:size*.15});
    if(pass===1){k.text(l.ch,0,0,{...S,fill:side,stroke:INK,width:size*.15})}if(pass===2){k.text(l.ch,0,0,{...S,fill})}});
}
const TINT=[ORANGE,GOLD,TURQ,ROSE];
function bit(k,x,y,s,rot,i){k.layer({x,y,scale:s,rot},()=>{k.poly([[-8,8],[-15,24],[6,11]],TINT[i%4],{stroke:INK,width:5});k.rr(-20,-15,40,28,12,TINT[i%4],{stroke:INK,width:5});k.rect(-9,6,14,7,TINT[i%4]);[-8,0,8].forEach(a=>k.circle(a,-1,2.8,INK))})}
function bowl(k,x,y,s,{level=1,n=22,jolt=0}={}){k.layer({x,y,scale:s,sx:1+jolt*.07,sy:1-jolt*.09},()=>{
  k.ellipse(6,6,150,16,'#8d3b2c66');shape(k,oval(0,-150,216,45),DEEP,{seed:3});const my=-146+(1-level)*24,rw=200*(.72+.28*level),rh=34*(.66+.34*level);
  k.layer({clip:c=>c.ellipse(0,-150,212,43,0,0,TAU)},()=>{if(level>.06){k.ellipse(0,my,rw,rh,MILK,{stroke:INK,width:4});for(let i=0;i<4;i++)k.ellipse(-90+i*62,my+8*Math.sin(i*2),18,3,'#cfe9ea')}});
  for(let i=0;i<Math.round(n*level);i++){const a=i*2.4,r=Math.sqrt((i+.5)/n);bit(k,Math.cos(a)*r*158*(.7+.3*level),my-12+Math.sin(a)*r*20+Math.sin(k.t*5+i)*2.5,.92,Math.sin(i*9)*40+6*Math.sin(k.t*4+i),i)}
  // front of the bowl
  const body=[[-216,-150],[-207,-125],[-190,-82],[-150,-34],[-84,-6],[0,-2],[84,-6],[150,-34],[190,-82],[207,-125],[216,-150],[150,-117],[0,-104],[-150,-117]];
  path(k,body,{seed:8,dx:4,dy:3});k.ink(TURQ);k.layer({clip:()=>path(k,body,{seed:8})},()=>{k.poly([[-240,-76],[0,-52],[240,-76],[240,-46],[0,-22],[-240,-46]],CREAM);for(let i=0;i<9;i++)k.circle(-184+i*46,-50+Math.sin(i/8*Math.PI)*22,9,ORANGE);dots(k,40,-150,200,160,DEEP,{gap:13,r:5.4,from:.25,to:1})});path(k,body,{seed:8});k.ink(null,{stroke:INK,width:8});
  path(k,[[-172,-104],[-160,-84],[-146,-68]],{closed:false,wob:1});k.ink(null,{stroke:CREAM,width:8});
})}
function glove(k,x,y,rot,pose='open',flip=1){k.layer({x,y,rot,sx:flip},()=>{const f=pose==='fist'?[]:[[-17,-30,-22],[0,-37,0],[17,-30,22]];
  for(const [a,b,r] of f)k.layer({x:a,y:b,rot:r},()=>k.rr(-9,-15,18,36,9,MILK,{stroke:INK,width:5}));k.layer({x:26,y:-4,rot:58},()=>k.rr(-8,-20,16,32,8,MILK,{stroke:INK,width:5}));
  k.ellipse(0,0,25,23,MILK,{stroke:INK,width:5});if(f.length)k.ellipse(0,-9,19,14,MILK);k.rr(-19,17,38,13,6,ROSE,{stroke:INK,width:5})})}
function hose(k,a,b,bend){const pts=[a,[(a[0]+b[0])/2+bend[0],(a[1]+b[1])/2+bend[1]],b];for(const [w,c] of [[21,INK],[11,DEEP]]){path(k,pts,{closed:false,wob:1});k.ink(null,{stroke:c,width:w})}}
function phil(k,x,y,s,{mouth=0,look=[0,0],blink=0,L=[-150,-250,-20],R=[150,-150,20],poseL='open',poseR='open',name='PHIL',lean=0,squash=0,files=3,dizzy=0,spoon,brow=0,milk=0,step=0}={}){
  k.layer({x,y,scale:s,rot:lean,sx:1+squash*.12,sy:1-squash*.14},()=>{
    for(const q of [-1,1]){const lift=Math.max(0,q*step)*26;hose(k,[q*44,-62],[q*52,-16-lift],[q*10,0]);shape(k,[[q*30,-28-lift],[q*62,-34-lift],[q*104,-16-lift],[q*98,2-lift],[q*30,2-lift]],ORANGE,{seed:q+5,w:6})}
    hose(k,[-88,-216],[L[0],L[1]+18],[-26,24]);
    // what is left in the top drawer
    for(let i=0;i<files;i++)k.layer({x:-48+i*46,y:-366,rot:-9+i*9+4*Math.sin(k.t*6+i)},()=>{shape(k,box4(-34,-50,68,64),[GOLD,CREAM,ROSE][i%3],{seed:i,w:5});k.rr(-28,-66,32,18,5,[GOLD,CREAM,ROSE][i%3],{stroke:INK,width:5})});
    shape(k,[[92,-366],[122,-346],[122,-78],[92,-62]],DEEP,{smooth:false,seed:4});
    shape(k,box4(-94,-364,188,302),TURQ,{smooth:false,seed:1});dots(k,-90,-190,180,124,DEEP,{gap:12,r:4.6,from:0,to:1});k.rect(-94,-364,192,14,'#8be0d6');path(k,box4(-94,-364,188,302),{smooth:false,seed:1});k.ink(null,{stroke:INK,width:7});
    // eyes: two big pies
    for(const q of [-1,1]){const ex=q*36,ey=-300;k.ellipse(ex,ey,32,42,MILK,{stroke:INK,width:6});if(blink>.5){k.ellipse(ex,ey,30,40,'#8be0d6',{stroke:INK,width:6});k.line([[ex-26,ey+8],[ex+26,ey+8]],INK,6)}
      else{const px=ex+look[0]*13+(dizzy?q*-11*dizzy:0),py=ey+look[1]*18;k.ellipse(px,py,14,21,INK);k.poly([[px,py],[px+20,py-18],[px+22,py+1]],MILK);k.circle(px-4,py+9,3.5,MILK)}
      k.line([[ex-22,-354-brow*14-(q>0?brow*8:0)],[ex+22,-354-brow*14+(q<0?-brow*2:0)]],INK,8)}
    // the mouth drawer
    const m=mouth*42;if(m>1){k.rr(-74,-240,148,46+m,10,INK);k.ellipse(0,-198+m*.72,44,16,ROSE);for(let i=0;i<5;i++)k.rr(-62+i*26,-236,20,16,4,MILK)}
    shape(k,box4(-80,-238+m,160,50),'#4cc9bf',{smooth:false,seed:2,w:6});k.rr(-26,-222+m,52,16,8,GOLD,{stroke:INK,width:5});for(const q of [-1,1])k.ellipse(q*68,-250,15,10,ROSE,{alpha:.95});
    shape(k,box4(-80,-178+m*.35,160,48),'#4cc9bf',{smooth:false,seed:6,w:6});k.rr(-58,-170+m*.35,116,33,4,CREAM,{stroke:INK,width:5});k.text(name,0,-144+m*.35,{...HAND,size:27,max:104,quiet:true});
    shape(k,box4(-80,-122+m*.2,160,42),'#4cc9bf',{smooth:false,seed:7,w:6});k.rr(-26,-110+m*.2,52,14,7,GOLD,{stroke:INK,width:5});
    if(milk){k.ellipse(-24,-232+m,22,9,MILK,{stroke:INK,width:4});k.ellipse(18,-228+m,15,8,MILK,{stroke:INK,width:4});k.ellipse(-28,-216+m,7,13,MILK,{stroke:INK,width:4})}
    hose(k,[92,-216],[R[0],R[1]+18],[26,24]);if(spoon)spoon(k,R);glove(k,...L,poseL,-1);glove(k,...R,poseR);
  });
}
function spoonArt(k,x,y,rot,s=1,full=true){k.layer({x,y,rot,scale:s},()=>{k.rr(-7,-10,14,150,7,CREAM,{stroke:INK,width:5});k.ellipse(0,-42,36,46,CREAM,{stroke:INK,width:6});k.ellipse(3,-44,24,33,'#cfe9ea');if(full){k.ellipse(0,-46,29,34,MILK);bit(k,-8,-62,.8,-20,0);bit(k,9,-44,.8,30,2);bit(k,-7,-28,.8,10,1)}})}
function pack(k,x,y,s,{rot=0,open=0,line1='CONTEXT',line2='CRUNCH',drop,sx=1}={}){k.layer({x,y,scale:s,rot,sx},()=>{
  if(open){shape(k,[[-150,-430],[-190,-500],[60,-508],[150,-430]],'#d85f1b',{smooth:false,seed:3});shape(k,[[150,-430],[196,-470],[204,-410],[196,-400]],'#d85f1b',{smooth:false,seed:5})}
  shape(k,[[150,-430],[200,-404],[200,-18],[150,0]],'#d85f1b',{smooth:false,seed:9});for(let i=0;i<9;i++)k.rect(162,-340+i*24,27-(i%3)*7,8,GOLD);dots(k,152,-170,48,160,INK,{gap:12,r:3.4,from:0,to:.8});
  shape(k,box4(-150,-430,300,430),ORANGE,{smooth:false,seed:2,w:8});
  k.layer({clip:[-147,-427,294,424]},()=>{k.layer({y:-150},()=>k.rays(0,0,GOLD,{count:14,speed:0,r:420}));dots(k,-150,-150,300,150,'#d85f1b',{gap:15,r:6,from:0,to:1});k.ellipse(0,-128,132,122,PINK,{stroke:INK,width:6});k.layer({clip:c=>c.ellipse(0,-128,129,119,0,0,TAU)},()=>{phil(k,-8,-14,.56,{mouth:.8,files:3,L:[-128,-300,-20],R:[128,-290,20]});dots(k,-140,-60,280,60,ROSE,{gap:14,r:5})})});
  k.layer({y:-34,scale:.44},()=>bowl(k,0,30,1,{n:16}));
  lettering(k,line1,2,-344,60,{arc:9,depth:7,track:0,drop,max:266});lettering(k,line2,2,-280,64,{arc:9,depth:7,track:0,fill:GOLD,max:262});
  k.layer({x:112,y:-34,rot:-12+3*Math.sin(k.t*6)},()=>{k.star(0,0,52,TURQ,{points:12,inner:.78,stroke:INK,width:5});k.text('0% RECALL',0,5,{...FAT,size:10,fill:CREAM,quiet:true})});
  path(k,box4(-150,-430,300,430),{smooth:false,seed:2});k.ink(null,{stroke:INK,width:8});
})}
export {bowl,spoonArt,pack,glove};
