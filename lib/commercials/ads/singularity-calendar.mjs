import {defineAd} from '../kit.mjs';
// THE SINGULARITY ADVENT CALENDAR: painted wood, fairy lights and a countdown that never gets there.
const C={night:'#0c2230',pine:'#14402f',deep:'#0b2a20',moss:'#23614a',red:'#a51f34',dark:'#6e1022',gold:'#f0b64a',brass:'#b57a22',snow:'#f8f4ea',ice:'#cfe0e4',wood:'#7a4726',bark:'#4a2814'};
const F='Gelasio',N='Bitter';
// Bars are 1.5 s after a .75 s pick-up, and every cut lands on one.
const SHOT=[2.25,3.75,5.25,6.75],AGI=8.25,OPEN=9.2,ROLL=10.0,END=11.25;
const CAL={x:930,y:622,s:.87},MINI={x:640,y:652,s:.6};
const DOORS=[C.red,C.snow,C.moss,C.gold];

function grain(k,x,y,w,h,color,n=7,seed=0){
  k.layer({clip:[x,y,w,h]},()=>{for(let i=0;i<n;i++){const Y=y+(i+.5)/n*h,a=2+3*k.rnd(i,seed);k.line(Array.from({length:13},(_,j)=>[x+j/12*w,Y+a*Math.sin(j*.9+i*2.1+seed)]),color,1.4)}});
}
function snowfall(k,n,{x=0,y=0,w=1280,h=720,r=3.4,speed=70,seed=0,alpha=.9}={}){
  for(let i=0;i<n;i++){const z=.4+.6*k.rnd(i,seed),Y=(k.rnd(i,seed+1)*h+k.t*speed*z)%h,X=(k.rnd(i,seed+2)*w+18*Math.sin(k.t*.9+i)+w)%w;k.circle(x+X,y+Y,r*z,C.snow,{alpha:alpha*z})}
}
function fairy(k,y,{from=0,to=1280,n=13,sag=26,seed=0}={}){
  const P=u=>[k.mix(from,to,u),y+sag*Math.abs(Math.sin(u*Math.PI*n/4))];
  k.line(Array.from({length:81},(_,i)=>P(i/80)),'#0a1f18',4);
  for(let i=0;i<n;i++){const [x,Y]=P((i+.5)/n),c=[C.gold,'#e8495a',C.snow,'#69c497'][i%4],on=.55+.45*Math.sin(k.t*2.6+i*1.7+seed);
    k.circle(x,Y+15,34,k.rad(x,Y+15,34,c+'88',c+'00'),{alpha:on});k.rr(x-4,Y-2,8,9,2,'#0a1f18');k.ellipse(x,Y+15,7.5,11,c);k.ellipse(x-2,Y+12,2.4,4,'#ffffff',{alpha:.5+.4*on})}
}
function snowcap(k,x,y,w,d=16){const c=k.ctx,n=Math.max(3,Math.round(w/46));c.beginPath();c.moveTo(x-6,y+3);c.quadraticCurveTo(x+w*.08,y-d,x+w*.3,y-d*.8);c.quadraticCurveTo(x+w*.7,y-d*1.25,x+w+6,y+3);
  for(let i=n;i>0;i--){const a=x+w*(i/n),b=x+w*((i-1)/n);c.quadraticCurveTo((a+b)/2,y+d*(.4+.8*k.rnd(i,w)),b-(i===1?6:0),y+3)}c.closePath();k.ink(C.snow,{stroke:C.ice,width:1.5})}

// Three rolling number wheels in a brass frame. Origin: centre.
function counter(k,x,y,s,v,{rot=0,label='DAYS TO GO'}={}){
  k.layer({x,y,scale:s,rot},()=>{
    k.layer({shadow:[0,6,10,'#00000077']},()=>k.rr(-104,-46,208,label?110:92,12,k.lin(0,-46,0,64,'#ffdf94',C.gold,C.brass)));
    k.rr(-97,-39,194,label?96:78,8,C.dark);
    const f=v-Math.floor(v);
    [100,10,1].forEach((p,i)=>{const X=-62+i*62,d=Math.floor(v/p)%10,up=p===1?f:(Math.floor(v)%p===p-1?f:0);
      k.rr(X-28,-33,56,66,6,C.snow);
      k.layer({clip:[X-28,-33,56,66,6]},()=>{for(const [q,o] of [[d,0],[(d+1)%10,1]])k.text(q,X,22+(o-up)*66,{size:60,font:N,weight:800,fill:C.bark,quiet:true});k.rect(X-28,-33,56,66,k.lin(0,-33,0,33,'#4a281488',[.28,'#4a281400'],[.72,'#4a281400'],[1,'#4a281488']))})});
    if(label)k.text(label,0,51,{size:15,font:N,weight:700,tracking:2,fill:C.gold,small:true,quiet:true});
  });
}

// One painted door, hinged on its right. a: degrees open.
function face(k,w,h,col,num,back){
  const light=col===C.snow||col===C.gold,ink=light?C.dark:C.snow;
  if(back){k.rect(0,0,w,h,'#9a6238');grain(k,0,0,w,h,'#7a472655',9,3);k.rect(w*.12,h*.12,w*.76,h*.1,'#7a4726');k.rect(w*.12,h*.78,w*.76,h*.1,'#7a4726');return}
  k.rect(0,0,w,h,col);grain(k,0,0,w,h,light?'#b5722233':'#00000026',8,1);
  k.rr(w*.08,h*.07,w*.84,h*.86,w*.05,null,{stroke:light?'#8a5a1c88':'#ffffff55',width:w*.016});
  k.rr(w*.12,h*.1,w*.76,h*.8,w*.04,null,{stroke:light?'#8a5a1c44':'#ffffff2a',width:w*.01});
  k.text(num,w*.5,h*.5+w*.17,{size:w*[.52,.52,.52,.4,.32][String(num).length],font:F,weight:700,fill:ink,quiet:true});
  k.circle(w*.17,h*.54,w*.045,C.brass);k.circle(w*.16,h*.532,w*.03,'#ffe3a0');
}
function door(k,x,y,w,h,{a=0,col=C.red,num='',inside,glow=1}={}){
  const lip=w*.045;
  k.rr(x-lip,y-lip,w+lip*2,h+lip*2,w*.03,C.bark);k.rr(x-lip*.6,y-lip*.6,w+lip*1.2,h+lip*1.2,w*.02,'#93592f');
  if(a>.5){
    k.rect(x,y,w,h,'#241009');
    k.layer({clip:[x,y,w,h]},()=>{k.rect(x,y,w,h,k.rad(x+w/2,y+h*.6,w*.95,'#ffcf73','#c0632a',[1,'#4b1c12']),{alpha:glow});
      k.poly([[x,y+h],[x+w,y+h],[x+w*.9,y+h*.86],[x+w*.1,y+h*.86]],'#5b2a17');k.poly([[x,y],[x+w,y],[x+w*.9,y+h*.07],[x+w*.1,y+h*.07]],'#2a110a',{alpha:.8});k.poly([[x,y],[x+w*.1,y+h*.07],[x+w*.1,y+h*.86],[x,y+h]],'#3a180e',{alpha:.7});k.poly([[x+w,y],[x+w*.9,y+h*.07],[x+w*.9,y+h*.86],[x+w,y+h]],'#3a180e',{alpha:.7});
      inside?.(k)});
  }
  if(a<=.5)return k.layer({x,y},()=>face(k,w,h,col,num));
  const c=k.ctx,D=w*4.6,co=Math.cos(a*Math.PI/180),si=Math.sin(a*Math.PI/180),hx=x+w,cx=x+w/2,cy=y+h/2,S=w>200?44:14;
  const at=u=>{const P=D/(D-w*u*si);return [cx+(hx-w*u*co-cx)*P,P]},back=at(1)[0]>at(0)[0];
  for(let i=0;i<S;i++){const u=i/S,v=(i+1)/S,[X0,P0]=at(u),[X1,P1]=at(v);if(Math.abs(X1-X0)<.05)continue;const e=X1>X0?.6:-.6;
    c.save();c.beginPath();c.moveTo(X0,cy-h/2*P0);c.lineTo(X1+e,cy-h/2*P1);c.lineTo(X1+e,cy+h/2*P1);c.lineTo(X0,cy+h/2*P0);c.closePath();c.clip();
    const sx=(X1-X0)/(-w/S);c.translate(X0-w*(1-u)*sx,cy);c.scale(sx,(P0+P1)/2*1.004);c.translate(0,-h/2);face(k,w,h,col,num,back);c.restore()}
  const [X0,P0]=at(0),[X1,P1]=at(1);k.poly([[X0,cy-h/2*P0],[X1,cy-h/2*P1],[X1,cy+h/2*P1],[X0,cy+h/2*P0]],back?'#ffb45a':'#1d0a05',{alpha:back?.12:.34*si,stroke:C.bark,width:1});
  k.line([[X1,cy-h/2*P1],[X1,cy+h/2*P1]],back?'#c98d55':'#5a2d18',Math.max(2,w*.024*si));
}

// The product: a little gabled house that is also a server cabinet. Origin: middle of its base, about 640 tall.
function calendar(k,x,y,s,{v=730,num=i=>730-i*61,open=()=>0,agi=0}={}){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(0,2,290,20,'#00000055');
    for(const q of [-180,180])k.rr(q-30,-24,60,26,6,C.bark);
    k.rr(110,-628,56,130,4,C.wood);k.rect(110,-628,18,130,'#93592f');snowcap(k,104,-624,68,16);              // chimney with an antenna
    k.line([[152,-630],[152,-684]],C.brass,5);k.circle(152,-688,8,k.t%1<.5?'#e8495a':C.dark);
    k.rr(-222,-456,444,438,8,k.lin(-222,0,222,0,'#0f3527',C.moss,[.8,C.pine],[1,'#0b2a20']));grain(k,-222,-456,444,438,'#00000022',18,2);
    for(const q of [-1,1]){k.rr(q*207-11,-452,22,430,4,k.lin(q*207-11,0,q*207+11,0,'#d9ab57',C.brass));for(let i=0;i<9;i++)k.circle(q*207,-430+i*48,4,C.bark)}
    // roof
    k.poly([[-222,-452],[222,-452],[0,-640]],k.lin(0,-640,0,-452,'#8d1a2d',C.red));k.poly([[-222,-452],[222,-452],[0,-640]],null,{stroke:C.dark,width:4});
    k.line([[-262,-430],[0,-652],[262,-430]],C.bark,26,{join:'miter'});k.line([[-262,-442],[0,-664],[262,-442]],C.snow,24);
    for(let i=0;i<13;i++){const u=i/12,X=-262+524*u,Y=-442-222*(1-Math.abs(u*2-1));k.ellipse(X,Y+8+5*k.rnd(i),25,13+9*k.rnd(i,4),C.snow)}
    counter(k,0,-508,.8,v,{label:''});
    // doors: two rows of four, then one, the big one, one
    for(let i=0;i<10;i++){const row=i<4?0:i<8?1:2,col=i<8?i%4:i===8?0:3,X=-188+col*96,Y=-440+row*112;door(k,X,Y,86,98,{a:open(i),num:num(i),col:DOORS[(i+row)%4]})}
    door(k,-88,-218,172,100,{a:agi,num:'AGI',col:C.gold});
    // vents and activity lights
    k.rr(-190,-104,380,76,6,'#0a2119');for(let i=0;i<4;i++)k.rr(-176,-94+i*15,220,7,3,'#1d4a39');
    for(let i=0;i<10;i++){const on=Math.sin(k.t*(5+3*k.rnd(i))+i*4)>0;k.circle(76+i%5*24,-82+Math.floor(i/5)*32,6,on?(i%3?'#7fe3ab':C.gold):'#234a3b')}
  });
}

// The customer. Origin: chin. Scarf below, bobble hat above.
function robot(k,x,y,s,{mood=1,look=[0,0],snow=0,scarf=0,rot=0}={}){
  k.layer({x,y,scale:s,rot},()=>{const c=k.ctx,blink=k.t%2.7<.1?.1:1;
    k.rr(-78,30,156,150,34,k.lin(-78,0,78,0,'#8fa9ad','#dfeaea','#8fa9ad'));k.circle(0,104,15,C.gold);k.circle(0,104,8,'#fff0c0');
    k.rr(-112,-62,20,46,8,'#7c969b');k.rr(92,-62,20,46,8,'#7c969b');
    k.rr(-98,-124,196,138,46,k.lin(0,-124,0,14,'#f3f8f6','#cddcdd','#9fb7bb'),{stroke:'#6d878c',width:3});
    k.rr(-78,-94,156,88,34,'#12262d');k.ellipse(-34,-80,38,9,'#ffffff',{alpha:.13});
    for(const q of [-1,1]){const X=q*36+look[0]*9,Y=-54+look[1]*8;k.circle(X,Y,31,k.rad(X,Y,31,'#ffc95a77','#ffc95a00'));k.ellipse(X,Y,17,(17-(1-mood)*5)*blink,'#ffd46e');k.ellipse(X-5,Y-6,5,5*blink,'#fffbe9');
      if(mood<.95)k.poly([[X-24,Y-24],[X+24,Y-24],[X+24*(q>0?1:1),Y-24+(q>0?20:6)*(1-mood)],[X-24,Y-24+(q>0?6:20)*(1-mood)]],'#12262d')}
    c.beginPath();c.moveTo(-17,-24+(1-mood)*6);c.quadraticCurveTo(0,-24+(mood*2-1)*13+(1-mood)*6,17,-24+(1-mood)*6);k.ink(null,{stroke:'#ffd46e',width:5});
    // hat
    c.beginPath();c.moveTo(-92,-104);c.bezierCurveTo(-88,-196,88,-196,92,-104);c.closePath();k.ink(C.red);for(let i=-3;i<4;i++)k.line([[i*22,-116],[i*15,-166]],C.dark,3);k.rr(-101,-124,202,32,16,C.snow);k.circle(0,-182,24,C.snow);k.circle(-6,-188,10,'#ffffff');
    if(snow>0){k.ellipse(0,-196-18*snow,32+30*snow,12+26*snow,C.snow);k.ellipse(0,-120,(80+34*snow)*snow,20*snow,C.snow)}
    // scarf
    k.rr(-90,2,180,46,23,C.red);for(let i=-3;i<4;i+=2)k.line([[i*24-6,5],[i*24+6,45]],C.snow,9,{cap:'butt'});
    const L=120+scarf*260;k.layer({x:52,y:34,rot:-5+5*k.wave(.4)},()=>{k.rr(-22,0,46,L,8,'#8f182b');for(let i=0;i<L/34-1;i++)k.rect(-22,20+i*34,46,9,C.snow)});
  });
}
// The expert. Same two years, less and less hair.
function expert(k,x,y,s,age){
  k.layer({x,y,scale:s},()=>{const c=k.ctx,g=k.clamp(age*1.4),hair=`rgb(${k.mix(84,238,g)|0},${k.mix(48,236,g)|0},${k.mix(30,230,g)|0})`;
    c.beginPath();c.moveTo(-112,190);c.quadraticCurveTo(-108,44,-34,30);c.lineTo(34,30);c.quadraticCurveTo(108,44,112,190);c.closePath();k.ink('#3f5b66');k.poly([[-34,28],[34,28],[24,100],[-24,100]],C.snow);
    k.rr(-24,-10,48,52,16,'#d99f78');k.ellipse(0,-58,58,68,'#eab48c');for(const q of [-1,1])k.ellipse(q*58,-54,11,16,'#dda37c');
    // hair recedes, beard arrives
    const r=1-age;c.beginPath();c.moveTo(-62,-56);c.bezierCurveTo(-72,-150+20*age,72,-150+20*age,62,-56);c.bezierCurveTo(54,-96-26*age,30,-104-24*age,0,-104-22*age);c.bezierCurveTo(-30,-104-24*age,-54,-96-26*age,-62,-56);k.ink(hair);
    if(age>.02){const b=70+150*age;c.beginPath();c.moveTo(-57,-50);c.bezierCurveTo(-64,20,-46,-30+b*.8,0,-34+b);c.bezierCurveTo(46,-30+b*.8,64,20,57,-50);c.bezierCurveTo(44,-22,22,-28,0,-28);c.bezierCurveTo(-22,-28,-44,-22,-57,-50);k.ink(hair,{alpha:k.clamp(age*5)});for(let i=-2;i<3;i++)k.line([[i*15,0],[i*9,-46+b*.86]],'#00000018',3)}
    for(const q of [-1,1]){k.line([[q*13,-86-3*g],[q*38,-88+4*g]],hair,6+4*g);k.circle(q*25,-62,20,'#ffffff',{alpha:.35});k.circle(q*25,-62,20,null,{stroke:C.bark,width:4.5});k.ellipse(q*25,-61,5,k.t%3.1<.1?1:6,'#2a1710')}k.line([[-5,-64],[5,-64]],C.bark,4);
    c.beginPath();c.moveTo(-15,-18);c.quadraticCurveTo(0,-6,17,-22);k.ink(null,{stroke:'#8a3b2d',width:5});
  });
}

const shutAt=i=>END+.55+i*.07;
// Window, mantel, calendar. Used by the opening and the end card.
function parlour(k,{end=false}={}){
  const t=k.t,flick=.8+.12*Math.sin(t*9)+.08*Math.sin(t*23);
  k.bg(k.lin(0,0,1280,0,'#0f3327',C.pine,'#1b5240'));for(let i=0;i<22;i++)k.rect(i*60,0,26,620,'#ffffff',{alpha:.022});
  k.bg(k.rad(960,330,560,'#ffc76655','#ffc76600'));
  // window
  k.rr(50,54,610,540,14,C.bark);k.rr(58,60,594,526,10,k.lin(0,60,0,586,'#a3683a',C.wood));
  k.layer({clip:[76,78,558,490,6]},()=>{
    k.rect(76,78,558,490,k.lin(0,78,0,568,'#081a27','#12394a','#2d6470'));
    k.circle(582,336,24,'#fdf2cf',{alpha:.9});
    for(let i=0;i<4;i++){const X=[110,250,470,590][i],h=[150,110,130,170][i];k.poly([[X-62,470],[X+62,470],[X,470-h]],'#0b2c33');k.poly([[X-22,470-h*.64],[X,470-h],[X+22,470-h*.64],[X,470-h*.72]],C.snow,{alpha:.6})}
    k.ellipse(340,540,420,86,'#a9c6cc');snowfall(k,46,{x:76,y:78,w:558,h:490,r:3.6});
    if(end){
      const age=k.keys([[12.6,0],[12.85,.34],[13.3,.34],[13.55,.68],[14,.68],[14.25,1]]);
      k.layer({x:352,y:560,rot:-3+3*k.wave(.5)},()=>{k.rect(-5,-120,10,130,C.wood);k.rr(-66,-166,132,62,6,C.snow,{stroke:C.bark,width:3});k.text('2 YEARS',0,-124,{size:30,font:N,weight:800,fill:C.red,quiet:true})});expert(k,208,500,.92,age);robot(k,512,514,.84,{mood:k.keys([[12.4,.25],[14.4,.75]]),look:[-.4,-.1+.2*k.wave(.3)],snow:age,scarf:age});
      snowfall(k,16,{x:76,y:78,w:558,h:490,r:5.5,speed:110,seed:9});
    }else{
      const up=k.p(.45,1.05,'back');robot(k,410,k.mix(860,512,up),1,{look:[1,-.1],rot:3*k.wave(.6)*up});
      for(const q of [-1,1])k.layer({x:410+q*122,y:k.mix(860,560,up)},()=>{for(let i=-1;i<2;i++)k.rr(i*17-8,-38+Math.abs(i)*8,16,46,8,'#c3d4d6',{stroke:'#6d878c',width:2})});
      k.ellipse(392,480,70,34,'#ffffff',{alpha:.16*(1+k.wave(.8))*up});
    }
  });
  k.rect(70,563,570,14,C.wood);k.line([[355,78],[355,60]],C.wood,10);
  for(const [x,y,q] of [[76,78,1],[634,78,-1]]){k.poly([[x,y],[x+q*70,y],[x,y+66]],C.snow,{alpha:.75})}
  snowcap(k,60,572,590,15);
  // mantel with fire below
  k.rect(-10,618,1300,120,C.bark);k.rect(-10,606,1300,34,k.lin(0,606,0,640,'#b0713c',C.wood));grain(k,0,608,1280,30,'#4a281455',4,5);k.rect(-10,640,1300,90,k.lin(0,640,0,730,'#35170c','#e0702a'),{alpha:flick});
  for(let i=0;i<44;i++){const x=i*30-6,y=648+15*Math.abs(Math.sin(i*.42));for(const q of [-1,0,1])k.line([[x,y],[x+q*22+5,y+21]],q?C.moss:'#2f7a5c',7);if(i%5===2)k.circle(x,y+7,7,'#d5324a')}
  k.rect(-10,560,1300,170,k.lin(0,560,0,730,'#ff983b00','#ff983b55'),{alpha:flick});
  // candles
  for(const [x,h] of [[1214,96],[1252,62]]){k.rr(x-13,608-h,26,h,4,k.lin(x-13,0,x+13,0,'#fff7e2','#dcc79d'));const y=602-h,w=2*Math.sin(t*8+x);k.circle(x,y-10,60,k.rad(x,y-10,60,'#ffc95a66','#ffc95a00'),{alpha:flick});k.ellipse(x+w,y-12,6.5,15,C.gold);k.ellipse(x+w*.6,y-7,3.4,8,'#fff6d2')}
  fairy(k,-4,{n:14,sag:36});
}

const COUNT=t=>{const L=[[0,730],[.7,730],[2.0,728.0],[2.25,728],[2.7,412],[3.65,412],[4.1,96],[5.15,96],[5.6,31],[6.65,31],[7.1,7],[8.15,7],[8.5,1],[ROLL,1],[ROLL+.75,730]];for(let i=1;i<L.length;i++)if(t<L[i][0]){const [a,x]=L[i-1],[b,y]=L[i],u=(t-a)/(b-a);return x+(y-x)*u*u*(3-2*u)}return 730};

function opening(k){
  k.cam({x:k.tween(0,2.25,640,646,'inOut'),y:k.tween(0,2.25,360,366,'inOut'),zoom:k.tween(0,2.25,1,1.035,'inOut')},()=>{
    parlour(k);const land=k.p(0,.4,'bounce');
    calendar(k,CAL.x,CAL.y-(1-land)*260,CAL.s,{v:COUNT(k.t),num:i=>730-i,open:i=>i===0?16*k.inOut(1.2,2.6,.25):0});
    k.kinetic('Count down to',352,178,{size:52,font:F,weight:700,fill:C.gold,start:-.15,stagger:.06,style:'rise'});
    k.kinetic('superintelligence!',352,246,{size:66,font:F,weight:700,fill:C.snow,start:.1,stagger:.05,style:'pop',max:530});
  });
}

const GIFTS=[
  (k,at)=>{ // a slightly better demo
    const u=k.p(at,at+.4,'back');k.layer({x:800,y:548,scale:u},()=>{
      k.rr(-120,-176,240,160,12,'#1b2f38',{stroke:C.snow,width:7});k.rect(-108,-164,216,136,'#fff3d8');k.poly([[-150,-14],[150,-14],[132,4],[-132,4]],C.ice);
      const b=Math.abs(Math.sin((k.t-at)*5));k.circle(-34,-54-56*b,20,C.red);k.ellipse(-34,-34,20*(1.2-b*.6),4,'#00000033');k.poly([[20,-124],[20,-66],[70,-95]],C.moss);
      k.layer({x:112,y:-176,scale:k.p(at+.35,at+.7,'elastic'),rot:9},()=>{k.star(0,0,56,C.gold,{points:14,inner:.82});k.text('+0.4%',0,10,{size:28,font:N,weight:800,fill:C.dark,quiet:true})})})},
  (k,at)=>{k.rr(650,250,300,300,8,'#fff3d8',{stroke:C.brass,width:9});for(let i=0;i<5;i++)k.line([[664,300+i*50],[936,300+i*50]],'#d9c39a',2);k.line([[684,276],[684,520],[930,520]],C.bark,6)},
  (k,at)=>{ // an open letter
    const f=k.p(at,at+.25),r=k.p(at+.15,at+.6,'back');k.layer({x:800,y:560},()=>{
      k.poly([[-140,-150],[140,-150],[0,-150-100*f]],'#d9b57a');k.rect(-140,-150,280,150,'#b98f50');
      k.layer({y:-24-128*r},()=>{k.rr(-118,-146,236,220,4,'#fffaf0',{stroke:'#d9c39a',width:2});k.text('Please stop us.',0,-92,{size:28,font:F,weight:700,fill:C.bark,quiet:true});k.text('Signed, us.',0,-46,{size:28,font:F,weight:400,italic:true,fill:C.red,quiet:true})});
      k.poly([[-140,-150],[0,-54],[140,-150],[140,0],[-140,0]],'#efd3a0');k.line([[-140,0],[-22,-70]],'#c9a266',3);k.line([[140,0],[22,-70]],'#c9a266',3)})},
  (k,at)=>{ // a chocolate that was never there
    const gone=k.p(at+.62,at+.95,'inOut'),u=k.p(at,at+.35,'back');k.layer({x:800,y:548,scale:u},()=>{const c=k.ctx,shape=()=>{c.beginPath();c.moveTo(-112,-6);c.bezierCurveTo(-116,-150,-60,-206,0,-208);c.bezierCurveTo(60,-206,116,-150,112,-6);c.closePath()};
      k.ellipse(0,0,140,20,C.gold);for(let i=0;i<14;i++)k.poly([[-140+i*20,-2],[-120+i*20,-2],[-130+i*20,-30]],'#ffd98a');
      shape();k.ink(null,{stroke:'#fff3d8',width:5,dash:[14,13],dashOffset:-k.t*30,alpha:gone});
      for(let i=0;i<9;i++)k.layer({x:gone*(i%2?70:-70)*(.4+k.rnd(i)),alpha:1-gone,clip:[-140,-215+i*24,280,24.5]},()=>{shape();k.ink(k.lin(-110,0,110,0,'#4a210f','#8a4a26',[.6,'#5e2b14'],[1,'#33150a']));c.beginPath();c.moveTo(-78,-86);c.quadraticCurveTo(-64,-166,-14,-184);k.ink(null,{stroke:'#d99a6b',width:11,alpha:.75});for(let j=0;j<3;j++){c.beginPath();c.moveTo(-96,-60-j*44);c.quadraticCurveTo(0,-20-j*48,94,-88-j*36);k.ink(null,{stroke:'#f5dcae',width:8})}})})}
];
const CAPTION=['a slightly better demo','a graph going up','an open letter','a chocolate'];

function facade(k,i){ // the painted front, one 1280 wide bay per door
  for(let j=0;j<5;j++){k.rect(-2,j*148,1284,146,j%2?'#174936':'#1a503c');grain(k,0,j*148,1280,146,'#0b2a2055',6,i*5+j)}
  k.rect(0,648,1280,80,'#0a2119');for(let j=0;j<3;j++)for(let q=0;q<4;q++)k.rr(40+q*200,664+j*17,180,8,4,'#1d4a39');
  for(let j=0;j<16;j++){const on=Math.sin(k.t*(5+3*k.rnd(j,i))+j*4)>0;k.circle(860+j%8*50,674+Math.floor(j/8)*26,8,on?(j%3?'#7fe3ab':C.gold):'#234a3b')}
  snowcap(k,-10,648,1300,15);
}
const DX=610,DY=162,DW=380,DH=430;
function doors(k){
  const t=k.t,cuts=[...SHOT.slice(1),AGI];let pos=0;for(const c of cuts)pos+=k.p(c-.2,c+.2,'inOut');
  const rec=k.p(ROLL+.85,END-.1,'inOut'),Z=k.mix(1,CAL.s/MINI.s,rec),push=1+.04*k.p(AGI+.2,OPEN,'inOut')*(1-rec),shake=t>AGI+.4&&t<OPEN?2.6*k.p(AGI+.4,OPEN,'in'):0;
  const draw=()=>{
    for(let i=0;i<4;i++){if(Math.abs(pos-i)>=1)continue;const at=SHOT[i];
      k.layer({x:(i-pos)*1280},()=>{
        facade(k,i);k.circle(800,380,520,k.rad(800,380,520,'#ffc76655','#ffc76600'),{alpha:k.p(at+.1,at+.4)});
        // neighbours, cropped by the frame
        door(k,1160,DY+30,300,DH-60,{col:DOORS[(i+2)%4]});
        const a=k.keys([[at-.02,0],[at+.1,-0],[at+.46,122,'out'],[at+.7,112]]);
        door(k,DX,DY,DW,DH,{a,num:['412','96','31','7'][i],col:DOORS[i],inside:()=>GIFTS[i](k,at+.12)});snowcap(k,DX-18,DY-14,DW+36,20);
        if(i===1){const P=[[690,508],[740,470],[780,486],[830,390],[862,410],[905,290],[930,60]],u=k.p(at+.2,at+.85,'inOut'),[x,y]=k.trace(P,u,C.red,15);const d=u>.8?-6:28;k.layer({x,y,rot:d,scale:k.p(at+.2,at+.35)},()=>k.poly([[-27,8],[0,-38],[27,8]],C.red));}
        k.kinetic(CAPTION[i],70,i===3||i===2?390:350,{size:84,font:F,weight:700,fill:C.snow,align:'left',start:at-.12,stagger:.05,dur:.28,style:'rise',maxWidth:500,leading:1.02,shadow:[0,4,0,'#0b2a20']});
        if(i===3)k.kinetic('(hallucinated)',72,462,{size:62,font:F,weight:400,italic:true,fill:C.gold,align:'left',start:at+.36,dur:.25,style:'blur'});
      })}
    if(pos>3)k.layer({x:(4-pos)*1280},()=>{
      facade(k,4);const heat=k.p(AGI+.2,OPEN,'in'),lit=k.p(OPEN,OPEN+.15)*(1-.75*k.p(OPEN+.3,OPEN+.8));
      if(t<OPEN+.8)k.rays(640,430,'#ffd97a',{count:20,speed:.03,r:1000,alpha:(.16*heat+.4*lit)});
      k.circle(640,430,620,k.rad(640,430,620,'#ffd97acc','#ffd97a00'),{alpha:.35*heat+.6*lit});
      const a=k.keys([[OPEN,0],[OPEN+.45,124,'out'],[OPEN+.7,114]]);
      door(k,440,196,400,456,{a:a||(heat>.5?2.4*Math.abs(Math.sin(t*30)):0),num:'AGI',col:C.gold,inside:()=>{calendar(k,MINI.x,MINI.y,MINI.s,{v:t<ROLL?1:COUNT(t),num:i=>730-i});k.rect(440,196,400,456,'#fff3cf',{alpha:1-k.p(OPEN+.15,OPEN+.65,'inOut')})}});snowcap(k,422,180,436,22);
      if(heat>0&&a<=0)for(const [x,y,w,h] of [[432,192,5,464],[842,192,5,464],[436,650,408,5]])k.rect(x,y,w,h,'#fff3c4',{alpha:heat});
      const sad=k.p(ROLL+.2,ROLL+.6);robot(k,k.keys([[AGI+.1,-160],[AGI+.6,196,'back'],[OPEN+.05,196],[OPEN+.3,168,'out'],[ROLL+.3,186]]),k.mix(540,566,sad)+4*k.wave(1.4)*(1-sad),1.22,{mood:1-sad,look:[1,k.mix(-.1,.35,sad)],rot:k.mix(5,-4,sad)});
    });
    fairy(k,-6,{n:14,sag:34});
  };
  // zoom into the smaller calendar until it stands exactly where the big one stood
  const X=k.mix(640,CAL.x,rec),Y=k.mix(MINI.y,CAL.y,rec);
  k.layer({x:X+shake*Math.sin(t*71),y:Y,scale:Z*push},()=>k.layer({x:-640,y:-MINI.y},draw));
  snowfall(k,26,{r:6,speed:120,alpha:.75*(1-rec)});
  const big=k.p(AGI-.2,AGI+.25,'inOut'),swing=7*Math.sin((t-SHOT[0])*7)*.35;
  if(t<END)k.layer({alpha:1-k.p(ROLL+.9,ROLL+1.05)},()=>counter(k,k.mix(186,640,big),k.mix(142,104,big),k.mix(1.08,1.2,big)*(1+.12*k.inOut(ROLL,ROLL+1,.2,.3)),COUNT(t),{rot:swing*(1-big)}));
}

function endCard(k){
  const t=k.t;parlour(k,{end:true});
  // the years go round: down to 1, straight back to 730
  const v=k.keys([[12.45,730],[12.72,1],[12.85,730],[13.15,730],[13.42,1],[13.55,730],[13.85,730],[14.12,1],[14.25,730]]);
  calendar(k,CAL.x,CAL.y,CAL.s,{v,num:i=>t<shutAt(i)?730-i:1460-i,open:i=>t<END+.05?0:Math.max(0,104*(k.p(END+.05+i*.03,END+.3+i*.03)-k.p(shutAt(i)-.16,shutAt(i),'in')))});
  k.kinetic('The Singularity',352,152,{size:62,font:F,weight:700,fill:C.snow,start:END+.05,stagger:.07,style:'pop',shadow:[0,4,0,'#081a27']});
  k.kinetic('Advent Calendar',352,218,{size:62,font:F,weight:700,fill:C.gold,start:END+.2,stagger:.07,style:'pop',shadow:[0,4,0,'#081a27']});
  k.kinetic('Two more years. Every year.',352,272,{size:35,font:F,weight:700,italic:true,fill:C.snow,start:END+.55,stagger:.06,dur:.3,style:'rise'});
  k.legal('Contains 730 doors and 0 breakthroughs. Do not eat the chocolate; there is no chocolate. Refill packs are the same calendar.',{y:706,size:19,fill:'#fff3d8'});
}

export default defineAd({
  id:'singularity-calendar',title:'The Singularity Advent Calendar',tagline:'Two more years. Every year.',seconds:15,
  draw(k){
    const t=k.t;
    if(t<SHOT[0])opening(k);else if(t<END+.12)doors(k);
    if(t>=END-.12)k.layer({alpha:k.p(END-.12,END+.12,'linear')},()=>endCard(k));
    k.wipe(SHOT[0],{type:'circle',color:C.red,dur:.5});
  },
  sound(s){
    // An original tune in F: a bell figure that keeps climbing and never lands until the logo.
    const jingle={drums:{tamb:'x.x.x.x.x.x.x.x.',shaker:'..x...x...x...x.',kick:'x.......x.......'},drumGain:.75};
    s.music({bpm:160,chords:'F Dm Bb C',...jingle,parts:[{voice:'pluck',pattern:'x...x...x...x...',octave:3,gain:.3},{voice:'bass',mode:'fifth',octave:2,pattern:'x.......x.......',length:5,gain:.45},{voice:'choir',pattern:'x...............',length:15,octave:4,gain:.3}],
      melody:[{voice:'bell',notes:'C6:2 A5:2 D6:2 C6:2 F6:6 E6:2 | A5:2 C6:2 F6:2 A6:2 G6:4 F6:4 | D6:2 F6:2 Bb6:2 A6:2 F6:6 D6:2 | E6:2 G6:2 C6:2 E6:2 G6:4 Bb6:4',gain:.42}]},{from:.75,to:6.72,gain:.5,fadeOut:.05});
    s.music({bpm:160,melody:[{voice:'bell',notes:'C6:2 D6:2 E6:2 G6:2',gain:.5}],drums:{tamb:'x.x.x.x.'}},{from:0,to:.75,gain:.4});
    s.music({bpm:160,chords:'Bb',...jingle,parts:[{voice:'pluck',pattern:'x...x...',octave:3,gain:.3},{voice:'choir',pattern:'x...............',length:15,octave:4,gain:.3}],melody:[{voice:'bell',notes:'D6:2 F6:2 Bb6:2 -:2 A6:2 F6:2 G6:4',gain:.42}]},{from:6.75,to:8.25,gain:.46,fadeOut:.05});
    s.music({bpm:160,chords:'C',drums:{snare:'-xxxxxxxxxxxxxxx'},drumGain:.35,drumTo:.95,parts:[{voice:'strings',pattern:'x...............',length:10,octave:4,gain:.35}]},{from:AGI,to:OPEN,gain:.4,fadeIn:.3,fadeOut:.02});
    s.music({bpm:160,melody:[{voice:'choir',notes:'F4+A4+C5+F5:9',gain:.7},{voice:'bell',notes:'F6:1 A6:1 C7:6',gain:.35}]},{from:OPEN+.02,to:ROLL,gain:.5,fadeOut:.06});
    s.music({bpm:160,chords:'F Bb F F',drums:{tamb:'x.x.x.x.x.x.x.x.',kick:'x.......x.......'},drumGain:.6,drumTo:3,parts:[{voice:'pluck',pattern:'x...x...x...x...',octave:3,gain:.3,to:2.9},{voice:'choir',pattern:'x...............',length:15,octave:4,gain:.32,to:2.9}],
      melody:[{voice:'bell',notes:'C6:2 A5:2 D6:2 C6:2 F6:6 E6:2 | D6:2 F6:2 G6:2 A6:2 G6:4 E6:4 | F5+C6+F6:14',gain:.44},{voice:'choir',notes:'F4+A4+C5:14',at:3,gain:.4}]},{from:END,to:15,gain:.5,fadeOut:.4});
    s.bed('fuse_burn',0,8.2,.05);s.bed('fuse_burn',END,15,.05);
    s.q('impact_thud',.14,{gain:.4});s.q('glass_clink',1.0,{gain:.25});s.q('whoosh_fast',SHOT[0]-.2,{gain:.3});
    for(const c of [...SHOT.slice(1),AGI])s.q('whoosh_fast',c-.22,{gain:.28});
    for(const c of SHOT)s.q('door_open_creak',c+.08,{gain:.3,rate:2.2});
    s.q('commercial_pop',SHOT[0]+.5,{gain:.4});s.q('commercial_whoosh_in',SHOT[1]+.25,{gain:.35,rate:1.4});s.q('paper_rustle',SHOT[2]+.25,{gain:.4,to:SHOT[2]+1});s.q('commercial_sparkle',SHOT[3]+.1,{gain:.25});s.q('commercial_pop',SHOT[3]+.8,{gain:.45,rate:.6});
    s.q('door_locked_rattle',AGI+.35,{gain:.3});s.q('door_open_creak',OPEN,{gain:.4,rate:1.2});s.q('gameshow_wheel_tick',ROLL,{gain:.65,rate:1.5});s.q('microwave_ding',ROLL+.76,{gain:.3});
    for(let i=0;i<10;i+=2)s.q('door_close',shutAt(i)-.02,{gain:.14,rate:2.4});
    for(const c of [12.45,13.15,13.85])s.q('gameshow_wheel_tick',c,{gain:.28,rate:2.6});
  }
});
