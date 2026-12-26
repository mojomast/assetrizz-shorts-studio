// MY FIRST STARTUP: a hyperactive toy commercial. Moulded plastic, thick outlines, no product.
import {defineAd,rnd,clamp,mix,ease} from '../kit.mjs';

const INK='#1d1650';
// base, shade, light
const C={red:['#ff3d3d','#c91c40','#ff9a86'],yellow:['#ffd21f','#f09a00','#fff3a0'],blue:['#1f8fff','#1059c9','#8fd0ff'],green:['#2fcb52','#128a45','#a4f59a'],white:['#ffffff','#c9d8f2','#ffffff'],orange:['#ff8a1f','#d65300','#ffcb85'],navy:['#33407f','#212a5c','#6f7fc4'],grey:['#aab6cf','#7583a5','#e4eaf6'],tan:['#d98b4a','#a55c28','#f6bd85']};
const LINE=6,B=.4;                                                                   // a beat at 150 bpm

function plastic(k,x,y,w,h,r,c,{line=LINE,shine=true}={}){
  const [base,dark,light]=C[c];
  k.rr(x,y,w,h,r,dark,{stroke:INK,width:line*2});
  k.rr(x,y,w,h-Math.min(16,h*.17),r,base);
  if(shine){k.rr(x+r*.5+3,y+6,Math.max(6,w-r-18),Math.min(9,h*.12),5,light);k.circle(x+w-r*.5-5,y+10.5,Math.min(4.5,h*.06),light)}
}
function dome(k,x,y,r,c){const [base,dark,light]=C[c];k.ctx.beginPath();k.ctx.arc(x,y,r,Math.PI,0);k.ctx.closePath();k.ink(base,{stroke:INK,width:LINE});k.ellipse(x-r*.35,y-r*.55,r*.24,r*.14,light)}
function cloud(k,x,y,s){k.layer({x,y,scale:s},()=>{const b=[[-70,0,38],[-26,-28,50],[34,-20,44],[74,4,32]];for(const [a,c,r] of b)k.circle(a,c,r+6,INK);k.rr(-112,-8,222,50,25,INK);k.rr(-106,-6,210,42,21,'#c4e4ff');for(const [a,c,r] of b)k.circle(a,c,r,'#c4e4ff');for(const [a,c,r] of b)k.circle(a-3,c-6,r-6,'#ffffff');k.rr(-98,-10,190,34,17,'#ffffff')})}
function toyBlock(k,x,y,s,c,glyph,rot=0){k.layer({x,y,scale:s,rot},()=>{plastic(k,-44,-44,88,88,16,c);k.rr(-28,-26,56,52,10,C[c][1]);k.text(glyph,0,19,{size:46,font:'Poppins',weight:900,fill:C[c][2],quiet:true})})}
// Sky, moulded clouds and a pegged base board.
function set(k,sky,floor,{y=590,rays,dx=0,clouds}={}){
  k.bg(sky[0]);if(rays!==false)k.rays(640,430,sky[1],{count:12,speed:.05});
  (clouds??[[60,330,.9,9],[1225,300,1,-9],[930,390,.5,12],[330,400,.5,-12]]).forEach(([x,cy,s,v],i)=>cloud(k,x+v*k.t+dx*.3,cy+Math.sin(k.t*3+i)*6,s));
  for(let x=-30;x<1340;x+=74)dome(k,x+((dx%74)+74)%74-37,y+2,21,floor);
  k.rect(-80,y,1440,220,C[floor][0],{stroke:INK,width:LINE});k.rect(-80,y+6,1440,12,C[floor][2]);k.rect(-80,y+72,1440,80,C[floor][1]);
}
// Inflated moulded lettering. Each character hops in; `limp` 0..1 lets the air out.
function bubble(k,str,x,y,{size=120,colors=['red'],start=0,stagger=.03,rot=0,scale=1,drip=false,limp=0,hop=true,track=.1}={}){
  if(k.t<start)return;
  const st={size,font:'Poppins',weight:900,tracking:size*track},chars=[...str],total=k.measure(str,st),fat=size*.085;
  k.layer({x,y,scale,rot},()=>{
    if(k.t>start+chars.length*stagger+.12&&limp<.02)k.text(str,0,0,{...st,fill:'#fff'});         // hidden under the plastic; lets --check time it
    let n=0;const list=chars.map((c,i)=>{const cx=-total/2+k.measure(chars.slice(0,i).join(''),{...st,tracking:0})+i*size*track+k.measure(c,st)/2,q=clamp((k.t-start-i*stagger)/.32);
      const j=hop?Math.max(0,Math.sin(k.t*Math.PI/B*1-i*.55))*size*.05:0;return {c,cx,i,q,s:q<=0?0:ease.back(q),y:-j+limp*(rnd(i,7)*size*.14),rot:limp*(rnd(i,3)-.5)*56+(1-q)*-40,color:C[colors[c===' '?0:n++%colors.length]]}});
    const pass=fn=>list.forEach(o=>{if(o.c!==' '&&o.s>0)k.layer({x:o.cx,y:o.y,scale:o.s,sy:1-limp*(.5+.25*rnd(o.i,5)),sx:1+limp*.12,rot:o.rot},()=>fn(o))});
    const drops=(o,w,fill)=>{if(!drip)return;const l=size*(.1+.24*rnd(o.i,2))*clamp((k.t-start-.35)*1.6);const px=(rnd(o.i,4)-.5)*size*.18;k.rr(px-w/2,-size*.12,w,size*.16+l+w/2,w/2,fill)};
    pass(o=>{k.text(o.c,0,size*.07,{...st,tracking:0,fill:INK,stroke:INK,width:fat*2.7,quiet:true});drops(o,size*.13+fat*1.5,INK)});
    pass(o=>{k.text(o.c,0,0,{...st,tracking:0,fill:o.color[1],stroke:o.color[1],width:fat*1.35,quiet:true});drops(o,size*.13,o.color[1])});
    pass(o=>{k.text(o.c,0,-size*.03,{...st,tracking:0,fill:o.color[0],stroke:o.color[0],width:fat*.95,quiet:true});drops(o,size*.085,o.color[0]);
      k.layer({x:-size*.17,y:-size*.62,rot:-28},()=>k.ellipse(0,0,size*.09,size*.04,'#ffffffe0'))});
  });
}
function sticker(k,x,y,s,rot,rows,{fill='#ffd21f',ink=INK,points=16,r=120}={}){k.layer({x,y,scale:s,rot},()=>{k.star(5,8,r+5,INK,{points,inner:.84});k.star(0,0,r,fill,{points,inner:.84,stroke:INK,width:LINE});rows.forEach(([str,yy,size])=>k.text(str,0,yy,{size,font:'Poppins',weight:900,fill:ink,max:r*1.5}))})}

// ---- the toys (feet at 0,0) ----
function founder(k,{turn=0,armL=20,armR=-20,press=0,base=true,face='grin',hold}={}){
  const c=Math.cos(turn),sx=Math.sign(c||1)*Math.max(.1,Math.abs(c)),front=c>=0;
  if(base){
    k.rr(66,-52+press*12,56,30,13,C.red[1],{stroke:INK,width:LINE});k.rr(70,-52+press*12,48,17,9,C.red[0]);k.ellipse(84,-45+press*12,8,3,C.red[2]);
    plastic(k,-92,-32,232,32,12,'yellow');
    k.text('PUSH',94,-8,{size:15,font:'Poppins',weight:900,fill:INK,small:true});
  }
  const y0=base?-32:0;
  k.layer({y:y0},()=>{
    plastic(k,-37,-74,74,74,14,'blue');k.line([[0,-42],[0,-6]],INK,5);
    k.rr(-42,-86,84,16,8,'#dfe6f5',{stroke:INK,width:LINE});
    k.layer({y:-86,sx},()=>{
      const arm=(side,a)=>k.layer({x:side*54,y:-88,rot:a},()=>{plastic(k,-14,-10,28,66,14,'white',{shine:false});k.circle(0,64,17,'#f3a673',{stroke:INK,width:LINE});k.circle(-4,59,5,'#ffd0a8');if(hold&&side===1&&front)hold(k)});
      arm(-1,armL);if(!hold)arm(1,armR);
      k.rr(-52,-112,104,112,28,'#ffffff',{stroke:INK,width:LINE*2});
      if(front){
        k.poly([[-16,-108],[16,-108],[0,-84]],'#f3a673');k.line([[0,-80],[0,-8]],'#c9d8f2',4);
        for(const s of [-1,1])k.layer({sx:s},()=>{k.ctx.beginPath();k.ctx.roundRect(15,-112,37,112,[8,28,28,6]);k.ink(C.navy[0],{stroke:INK,width:4});for(const y of [-84,-58,-32])k.line([[18,y],[49,y]],C.navy[1],5);k.rr(21,-104,18,7,3,C.navy[2])});
      }else{k.rr(-52,-112,104,112,28,C.navy[0],{stroke:INK,width:4});for(const y of [-84,-58,-32])k.line([[-46,y],[46,y]],C.navy[1],5);k.rr(-32,-105,60,7,3,C.navy[2])}
      if(hold)arm(1,armR);
      // Head
      k.rr(-14,-126,28,20,6,'#d9824c',{stroke:INK,width:LINE});
      k.circle(0,-168,50,front?'#f3a673':'#5a2f1c',{stroke:INK,width:LINE*1.6});
      if(front){
        k.ctx.save();k.ctx.beginPath();k.ctx.arc(0,-168,47,0,7);k.ctx.clip();k.circle(8,-150,54,'#ffbd8d',{alpha:.6});k.poly([[-60,-230],[60,-230],[56,-176],[30,-196],[-14,-184],[-44,-196],[-48,-160],[-60,-160]],'#5a2f1c');k.ctx.restore();
        k.ctx.beginPath();k.ctx.moveTo(-50,-186);k.ctx.bezierCurveTo(-56,-236,18,-250,54,-214);k.ctx.bezierCurveTo(36,-216,40,-196,48,-184);k.ctx.bezierCurveTo(10,-204,-24,-186,-50,-186);k.ink('#6e3b22',{stroke:INK,width:LINE});k.line([[-20,-216],[14,-222]],'#b0683d',6);
        for(const s of [-1,1]){k.ellipse(s*18,-164,7,9,INK);k.circle(s*18+2.5,-168,2.8,'#fff');k.circle(s*32,-148,7,'#ff7d6b',{alpha:.7})}
        if(face==='grin'){k.ctx.beginPath();k.ctx.arc(0,-150,17,0,Math.PI);k.ctx.closePath();k.ink('#ffffff',{stroke:INK,width:4})}else k.line([[-12,-138],[12,-138]],INK,5);
      }else k.line([[-22,-196],[10,-204]],'#8f5532',7);
    });
  });
}
function dog(k,{wag=0,sad=0}={}){
  k.layer({x:-70,y:-74,rot:-35+wag*30},()=>plastic(k,-7,-44,14,48,7,'tan',{shine:false,line:5}));
  plastic(k,-74,-88,132,56,24,'tan');
  for(const x of [-46,34]){k.circle(x,-18,19,C.red[0],{stroke:INK,width:LINE});k.circle(x,-18,6,'#ffd21f',{stroke:INK,width:3})}
  plastic(k,22,-142,78,68,26,'tan');k.rr(72,-112,42,28,13,'#f6bd85',{stroke:INK,width:LINE});k.ellipse(108,-108,8,7,INK);
  k.layer({x:36,y:-138,rot:12+sad*10},()=>k.rr(-13,-4,26,54,13,C.tan[1],{stroke:INK,width:LINE}));
  k.ellipse(70,-118,6,8,INK);k.circle(72,-121,2.5,'#fff');if(sad){k.line([[60,-134],[78,-130]],INK,5)}else k.line([[86,-90],[98,-90]],INK,4);
  k.rr(20,-84,40,12,6,C.blue[0],{stroke:INK,width:4});
}
function plane(k,{soot=0}={}){
  const c=soot?'grey':'red';
  k.poly([[-120,-84],[-150,-146],[-112,-146],[-72,-92]],C[c][0],{stroke:INK,width:LINE*1.4});
  k.rr(-134,-106,240,70,35,soot?'#5b5f73':C.white[1],{stroke:INK,width:LINE*2});k.rr(-130,-104,232,52,26,soot?'#7a7f95':'#ffffff');
  k.rr(-116,-66,196,12,6,C[c][0]);
  for(const x of [-34,46]){k.circle(x,-12,14,'#3a3f63',{stroke:INK,width:LINE});k.line([[x,-30],[x,-20]],INK,7)}
  k.poly([[-40,-60],[34,-60],[-6,-14],[-62,-14]],C[c][0],{stroke:INK,width:LINE});
  k.circle(56,-86,13,'#fff',{stroke:INK,width:4});k.circle(soot?56:60,-85,soot?4:6,INK);k.circle(24,-86,13,'#fff',{stroke:INK,width:4});k.circle(soot?24:28,-85,soot?4:6,INK);
  k.circle(108,-72,12,C.yellow[0],{stroke:INK,width:LINE});if(!soot)k.ellipse(120,-72,7,16+38*Math.abs(Math.cos(k.t*38)),C.blue[0],{stroke:INK,width:4});else k.layer({x:120,y:-60,rot:24},()=>k.rr(-5,-6,10,52,5,C.blue[0],{stroke:INK,width:4}));
}
function investor(k,{sq=0}={}){
  k.layer({sx:1-.34*sq,sy:1+.2*sq},()=>{
    k.ctx.beginPath();k.ctx.moveTo(-138,0);k.ctx.bezierCurveTo(-150,-130,-96,-176,-40,-184);k.ctx.lineTo(40,-184);k.ctx.bezierCurveTo(96,-176,150,-130,138,0);k.ctx.closePath();k.ink(C.green[1],{stroke:INK,width:LINE*2});
    k.ctx.beginPath();k.ctx.moveTo(-130,-22);k.ctx.bezierCurveTo(-136,-126,-90,-166,-36,-176);k.ctx.lineTo(36,-176);k.ctx.bezierCurveTo(88,-166,128,-126,122,-22);k.ctx.closePath();k.ink(C.green[0]);
    k.line([[-92,-120],[-104,-80]],C.green[2],12);
    k.poly([[-46,-190],[46,-190],[24,-152],[-24,-152]],C.green[1],{stroke:INK,width:LINE});k.line([[0,-154],[0,-80]],INK,8);k.line([[0,-150],[0,-84]],'#dfe6f5',3);k.rr(-7,-90,14,22,5,C.yellow[0],{stroke:INK,width:4});
    k.rr(-26,-212,52,34,10,'#d78a63',{stroke:INK,width:LINE});
    k.circle(-88,-276,18,'#f0b08c',{stroke:INK,width:LINE});k.circle(88,-276,18,'#f0b08c',{stroke:INK,width:LINE});
    k.rr(-86,-358,172,158,70,'#dd8e68',{stroke:INK,width:LINE*2});k.rr(-82,-356,164,140,66,'#f9c09c');
    k.ctx.beginPath();k.ctx.moveTo(-90,-292);k.ctx.bezierCurveTo(-104,-390,-20,-408,30,-392);k.ctx.bezierCurveTo(100,-392,100,-320,90,-292);k.ctx.bezierCurveTo(74,-336,20,-344,-10,-338);k.ctx.bezierCurveTo(-60,-340,-76,-320,-90,-292);k.ink('#e6ebf5',{stroke:INK,width:LINE*1.4});k.line([[-50,-366],[20,-376]],'#ffffff',9);
    for(const s of [-1,1]){k.rr(s*36-32,-310,64,42,16,'#262b52',{stroke:INK,width:LINE});k.line([[s*36-16,-300],[s*36-4,-286]],'#7fd0ff',6)}k.line([[-6,-296],[6,-296]],INK,7);
    if(sq>.35)k.ellipse(0,-236,17,22,'#7c1633',{stroke:INK,width:LINE});
    else{k.ctx.beginPath();k.ctx.arc(0,-248,32,.12,Math.PI-.12);k.ctx.closePath();k.ink('#ffffff',{stroke:INK,width:LINE});k.line([[0,-244],[0,-220]],'#c9d8f2',3)}
  });
}
function claw(k,x,y,side){k.layer({x,y,sx:side},()=>{for(let i=0;i<6;i++){const a=-60-i*74;k.line([[a,-26],[a-74,26]],INK,26);k.line([[a,26],[a-74,-26]],INK,26);k.line([[a,-26],[a-74,26]],C.blue[0],14);k.line([[a,26],[a-74,-26]],C.blue[2],14)}
  plastic(k,-66,-70,46,140,18,'yellow');plastic(k,-30,-86,40,172,20,'red')})}
function bill(k,x,y,rot,s=1){k.layer({x,y,rot,scale:s},()=>{k.rr(-34,-18,68,36,6,C.green[0],{stroke:INK,width:5});k.rr(-26,-11,52,22,4,C.green[2]);k.circle(0,0,8,C.green[1])})}
function office(k,at){                                                                 // blocks snap together, one per half beat
  const parts=[[0,-60,236,60,'blue'],[-60,-120,116,60,'yellow'],[59,-120,118,60,'red'],[0,-180,236,60,'white'],[-59,-240,118,60,'green'],[60,-240,116,60,'orange']];
  parts.forEach(([x,y,w,h,c],i)=>{const a=at+i*.1,q=clamp((k.t-a)/.24);if(q<=0)return;const drop=(1-ease.bounce(q))*-460;k.layer({x,y:y+drop,rot:(1-q)*(i%2?30:-30)},()=>{plastic(k,-w/2,0,w,h,10,c);const n=w>150?3:1;for(let j=0;j<n;j++){const wx=n===1?0:(j-1)*74;k.rr(wx-22,15,44,28,6,'#bfeaff',{stroke:INK,width:4});k.line([[wx-10,36],[wx+2,22]],'#ffffff',5)}})});
}
function blockWipe(k,at){                                                              // the screen is briefly made of blocks
  if(k.t<at-.24||k.t>at+.26)return;const cs=['red','yellow','blue','green'];
  for(let j=0;j<5;j++)for(let i=0;i<8;i++){const d=(i+j)*.009,a=ease.out(clamp((k.t-at+.24-d)/.12)),b=ease.in(clamp((k.t-at-d*.9)/.15)),s=k.t<at?a:1-b;if(s>0)k.layer({x:80+i*160,y:72+j*144,scale:s*1.03,rot:(1-s)*50},()=>{const c=cs[(i+j*3)%4];k.rect(-81,-73,162,146,C[c][0],{stroke:INK,width:5});k.circle(0,0,42,C[c][1]);k.circle(-3,-6,40,C[c][0]);k.ellipse(-16,-20,12,7,C[c][2])})}
}
const SKY={blue:['#4cc3ff','#6dd1ff'],yellow:['#ffd93a','#ffe468'],red:['#ff5a4d','#ff7261'],green:['#5edc6c','#7ae885'],dull:['#a9bccb','#b3c5d2']};

// ---- scenes ----
function title(k){
  k.cam({x:640,y:360,zoom:k.tween(0,2.4,1.06,1,'out'),rot:k.wave(.6)*.5},()=>{
    set(k,SKY.blue,'yellow',{clouds:[[150,120,.9,14],[770,110,.75,-14],[1250,210,.9,-8],[60,400,.6,8]]});
    toyBlock(k,76,612,.98,'red','A',-6);toyBlock(k,176,622,.98,'green','I',5+k.wave(1.25)*3);
    k.layer({x:1050,y:592,scale:1.18},()=>office(k,.15));
    const q=k.p(.75,1.15,'bounce');if(k.t>.75)k.layer({x:1050,y:mix(-60,310,q),scale:.86,rot:k.wave(1.25)*3},()=>founder(k,{base:false,armR:-150+k.wave(2.5)*22,armL:30}));
    bubble(k,'MY FIRST',420,250,{size:104,colors:['yellow','white'],start:.05,stagger:.025,rot:-5});
    bubble(k,'STARTUP',478,424,{size:148,colors:['red','orange','red','green'],start:.3,stagger:.035,rot:-5,drip:true});
    const s=k.p(1.05,1.35,'back');if(s>0)sticker(k,520,592,s*(1+.04*k.wave(2.5)),-10,[['AGES 4',-8,38],['TO SERIES B',28,26]],{r:112,fill:'#ffffff'});
    k.burst(500,400,.35,{color:'#fff',r0:200,r1:560,width:16,count:16});
  });
}
const PIV=[3.15,3.7,4.2];                                                                // button presses
function pivot(k){
  let turn=0,press=0,n=0;for(const p of PIV){turn+=Math.PI*2*k.p(p+.06,p+.4,'back');press=Math.max(press,k.inOut(p-.06,p+.16,.06,.1,'out'));if(k.t>=p+.2)n++}
  const names=['DOG APP','DOG BANK','DOG A.I.','JUST A.I.'];
  k.cam({x:640,y:360,zoom:1+.02*press},()=>{
    set(k,SKY.yellow,'red',{y:600});
    bubble(k,'PIVOT ACTION!',640,166,{size:112,colors:['blue','blue','red'],start:2.45,stagger:.018,rot:-2});
    // Company sign, reprinted on every pivot
    k.layer({x:1000,y:642},()=>{
      k.rr(-12,-160,24,160,8,'#dfe6f5',{stroke:INK,width:LINE*1.5});plastic(k,-70,-22,140,24,10,'green');
      const last=n?PIV[n-1]+.2:0,f=Math.min(...PIV.map(p=>Math.abs(k.t-p-.2)/.12),1);
      k.layer({y:-216,sy:Math.max(.05,f),rot:k.wave(1.25)*2},()=>{plastic(k,-178,-66,356,132,22,'white');k.text(names[n],0,20,{size:62,font:'Poppins',weight:900,fill:n===3?C.red[0]:INK,max:310,quiet:n<3})});
      if(n)k.burst(0,-216,last,{color:'#ffffff',r0:190,r1:270,width:9});
    });
    // The dog is no longer part of the vision.
    const out=PIV[2]+.2,u=clamp((k.t-out)/.55);
    if(u>0)k.layer({x:246,y:648},()=>{const h=mix(0,150,ease.elastic(clamp(u*1.2)));k.line(Array.from({length:13},(_,i)=>[i%2?26:-26,-i*h/12]),INK,14);k.line(Array.from({length:13},(_,i)=>[i%2?26:-26,-i*h/12]),'#dfe6f5',6)});
    k.layer({x:246-u*620,y:648-Math.sin(u*Math.PI*.62)*330,rot:-u*560,scale:1.25},()=>dog(k,{wag:k.wave(5),sad:u>0?1:0}));
    k.layer({x:600,y:640,scale:1.24,rot:k.wave(1.25)*1.5},()=>founder(k,{turn,press,armL:n%2?120:24,armR:n%2?-24:-130}));
    PIV.forEach(p=>k.burst(722,582,p,{color:'#ffffff',r0:44,r1:110,width:10,count:10}));
    const s=k.p(2.95,3.2,'back');if(s>0)k.layer({x:640,y:687,scale:s},()=>{k.rr(-300,-29,600,58,29,'#ffffff',{stroke:INK,width:LINE});k.text('Push button, new business!',0,11,{size:36,font:'Poppins',weight:800,fill:INK})});
  });
}
function runway(k){
  const u=k.p(5.45,6.9,'linear'),x0=70,x1=950,bx=mix(x0,x1,u),boom=k.t>=6.9;
  k.cam({x:640,y:360,zoom:k.tween(5.2,6.9,1,1.05,'in'),shake:boom?7*(1-k.p(6.9,7.5)):0},()=>{
    set(k,SKY.blue,'green',{y:566,dx:-k.t*220});
    bubble(k,'RUNWAY REALLY BURNS!',640,158,{size:80,colors:['yellow','orange','red'],start:5.25,stagger:.014,rot:2,track:.1});
    // Track
    plastic(k,40,560,1200,74,16,'navy');for(let i=0;i<11;i++)k.rr(80+i*106,592,56,11,5,i*106+80<bx-20?'#1a1f45':'#ffffff');
    k.rr(40,560,Math.max(0,bx-40),74,16,'#17132e',{alpha:.72});
    // Fuse and spark
    k.line([[bx,546],[x1+60,546]],INK,18);k.line([[bx,546],[x1+60,546]],'#f3e3c0',9);k.line([[bx,546],[x1+60,546]],'#c79f5c',9,{dash:[7,12],cap:'butt'});
    for(let i=0;i<9;i++){const a=(k.t*1.7+rnd(i))%1,fx=mix(x0,Math.max(x0,bx-30),rnd(i,1)),h=1-a;if(u>.05&&bx>150)k.circle(fx,548-a*70,h*17,['#ff3d3d','#ff8a1f','#ffd21f'][i%3])}
    if(!boom){k.star(bx,544,48+10*k.wave(9),'#ff8a1f',{points:9,inner:.5,rot:k.t*300,stroke:INK,width:4});k.star(bx,544,27,'#fff6b0',{points:7,inner:.5,rot:-k.t*420});for(let i=0;i<8;i++){const a=(k.t*3+rnd(i,4))%1,g=-40-rnd(i,5)*130;k.circle(bx+Math.cos(g/57)*110*a,544+Math.sin(g/57)*110*a+60*a*a,6*(1-a),i%2?'#ffd21f':'#fff')}}
    k.layer({x:1040,y:boom?560:558-Math.abs(k.wave(2.5))*18,rot:boom?6:-3+k.wave(5)*3,scale:1.12},()=>plane(k,{soot:boom}));
    if(boom){const v=k.p(6.9,7.6);[[-110,30,70],[100,40,64],[-60,-60,74],[60,-70,80],[0,0,96],[-150,-30,44],[150,-30,46]].forEach(([a,b,r],i)=>{const q=r*(1.25-v*.85);k.circle(1040+a*(1+v*.7),480+b-v*90,q+6,INK)});[[-110,30,70],[100,40,64],[-60,-60,74],[60,-70,80],[0,0,96],[-150,-30,44],[150,-30,46]].forEach(([a,b,r],i)=>{const q=r*(1.25-v*.85),x=1040+a*(1+v*.7),y=480+b-v*90;k.circle(x,y,q,'#8f95ab');k.circle(x-q*.1,y-q*.14,q*.82,i%2?'#d5dae6':'#ffffff')})}
    // Flip board
    const n=k.t<6.05?0:k.t<6.6?1:2,f=Math.min(Math.abs(k.t-6.05)/.1,Math.abs(k.t-6.6)/.1,1);
    k.layer({x:430,y:340,rot:-3,scale:k.p(5.3,5.6,'back')},()=>{plastic(k,-240,-104,480,196,26,'yellow');k.text('RUNWAY LEFT',0,-48,{size:36,font:'Poppins',weight:900,fill:INK});k.rr(-212,-32,424,100,14,INK);k.layer({y:18,sy:Math.max(.06,f)},()=>k.text(['18 MONTHS','6 WEEKS','TUESDAY'][n],0,25,{size:70,font:'Poppins',weight:900,fill:n===2?'#ff6b5e':'#ffffff',max:396,quiet:n<2}))});
  });
}
function squeeze(k){
  const S=[8.0,8.72],sq=Math.max(...S.map(s=>k.t<s?0:k.t<s+.1?ease.out((k.t-s)/.1):1-ease.elastic(clamp((k.t-s-.34)/.34)))),open=1-clamp(sq);
  set(k,SKY.red,'blue',{y:610});
  toyBlock(k,1190,570,.9,'yellow','V',4);toyBlock(k,1110,574,.8,'green','C',-7);
  const gap=112+open*56+(1-k.p(7.6,7.95,'out'))*500;
  k.layer({x:420,y:668,scale:1.16},()=>investor(k,{sq:clamp(sq,-.25,1.1)}));
  claw(k,420-gap-8,508,1);claw(k,420+gap+8,508,-1);
  S.forEach(s=>k.burst(420,360,s,{color:'#ffffff',r0:210,r1:330,width:13,count:14}));
  bubble(k,'SQUEEZE THE',890,150,{size:72,colors:['white'],start:7.62,stagger:.012,rot:-3,track:.12});
  bubble(k,'INVESTOR!',890,254,{size:98,colors:['yellow'],start:7.7,stagger:.014,rot:-3});
  const say=(at,x,y,s,rot)=>{const q=k.p(at,at+.22,'back');if(q>0)k.layer({x,y,scale:q*s,rot},()=>{k.rr(-192,-62,384,114,40,'#ffffff',{stroke:INK,width:LINE*2});k.poly([[-150,24],[-240,66],[-96,50]],'#ffffff',{stroke:INK,width:LINE});k.rr(-186,-58,372,106,36,'#ffffff');k.text('Circle back!',0,16,{size:58,font:'Poppins',weight:900,fill:INK,max:340})})};
  say(8.04,826,388,.98,-3);say(8.76,900,510,1.12,4);
}
function hose(k){
  set(k,SKY.green,'orange',{y:606});
  const nx=508,ny=446,on=k.t>9.4;
  // Hose coils off to the left
  const pts=Array.from({length:30},(_,i)=>{const u=i/29;return [mix(-60,360,u),650-Math.sin(u*9+k.t*13)*16*(1-u)-u*150-Math.sin(u*3.14)*40]});
  k.line(pts,INK,46);k.line(pts,C.blue[1],34);k.line(pts.map(([x,y])=>[x,y-6]),C.blue[0],20);
  // The plant declines to grow
  const wilt=k.p(9.8,10.7,'inOut');
  k.layer({x:1050,y:654},()=>{
    k.layer({y:-120},()=>{const tip=[mix(0,104,wilt),mix(-190,-44,wilt)],m=[mix(0,34,wilt),mix(-120,-196,wilt)];k.ctx.beginPath();k.ctx.moveTo(0,0);k.ctx.quadraticCurveTo(...m,...tip);k.ink(null,{stroke:INK,width:26});k.ctx.beginPath();k.ctx.moveTo(0,0);k.ctx.quadraticCurveTo(...m,...tip);k.ink(null,{stroke:C.green[1],width:14});
      k.layer({x:tip[0],y:tip[1],rot:wilt*130},()=>{for(let i=0;i<6;i++){const a=i/6*6.28;k.circle(Math.cos(a)*36,Math.sin(a)*36,22,wilt>.6?'#c9a06a':C.yellow[0],{stroke:INK,width:5})}k.circle(0,0,28,C.tan[0],{stroke:INK,width:5});k.circle(-9,-4,4,INK);k.circle(9,-4,4,INK);k.ctx.beginPath();k.ctx.arc(0,wilt>.5?16:4,9,wilt>.5?Math.PI:0,wilt>.5?0:Math.PI);k.ink(null,{stroke:INK,width:4})})});
    k.poly([[-104,-112],[104,-112],[80,0],[-80,0]],C.red[1],{stroke:INK,width:LINE*2});k.poly([[-98,-108],[98,-108],[78,-18],[-78,-18]],C.red[0]);plastic(k,-118,-140,236,42,14,'red');k.text('GROWTH',0,-40,{size:40,font:'Poppins',weight:900,fill:'#ffffff',small:true});
  });
  k.layer({x:330,y:672,scale:1.3,rot:on?-5+k.wave(9)*1.5:0},()=>founder(k,{armL:-70,armR:-78,base:false,hold:()=>k.layer({x:0,y:64,rot:78},()=>{plastic(k,-22,-20,92,40,12,'yellow');k.poly([[70,-14],[104,-26],[104,26],[70,14]],C.red[0],{stroke:INK,width:LINE});k.rr(4,18,18,34,7,C.red[0],{stroke:INK,width:5})})}));
  if(on)for(let i=0;i<46;i++){const life=.62,a=(k.t-9.4)-i*.03-(Math.floor((k.t-9.4-i*.03)/1.38)*1.38);if(k.t-9.4<i*.03||a>life+.45||a<0)continue;const u=a/life,sp=(rnd(i,1)-.5);let x=nx+u*470,y=ny+sp*150*u-120*u+190*u*u;if(u>1){const v=a-life;x=nx+470-v*(150+380*rnd(i,3));y=ny+sp*150+70-v*300+v*v*1500}bill(k,x,y,sp*200*u+a*300,.78+.4*u)}
  bubble(k,'MONEY HOSE!',650,176,{size:124,colors:['white','yellow'],start:9.22,stagger:.016,rot:-2});
  const s=k.p(9.95,10.15,'back');if(s>0)sticker(k,650,590,s,8,[['WATERS',-4,30],['NOTHING!',28,32]],{r:104,fill:'#ffd21f'});
}
function deflate(k){
  const d=k.p(11.55,12.35,'in'),g=k.p(11.1,12.3,'inOut');
  set(k,SKY.blue,'yellow',{y:596,rays:false,clouds:[[60,130,.7,8],[1220,140,.7,-8],[640,470,.5,6]]});k.bg(`rgba(128,142,168,${(g*.62).toFixed(3)})`);
  const sag=(x,s,i,fn)=>k.layer({x,y:662,scale:s,sx:1+g*.34,sy:1-g*(.66+.08*i),skew:g*(i%2?.9:-.9)+k.wave(7,i*.3)*.06*(1-g)},()=>fn(k));
  sag(180,1.05,0,k=>dog(k,{sad:1}));sag(455,.92,1,k=>founder(k,{base:false,face:'flat',armL:8,armR:-8}));sag(760,.6,1,k=>investor(k,{sq:.5}));sag(1060,1.05,0,k=>plane(k,{soot:1}));
  bubble(k,'REVENUE',640,190,{size:128,colors:['yellow'],start:10.8,stagger:0,limp:d,hop:false});
  bubble(k,'SOLD SEPARATELY',640,306,{size:80,colors:['white'],start:10.95,stagger:0,limp:d,hop:false,track:.1});
}
function endCard(k){
  set(k,SKY.yellow,'blue',{y:612,clouds:[[745,150,.9,10],[1190,580,.6,-6]]});
  const drop=k.p(12.4,12.75,'bounce'),x=304;
  // The box: a full-price window on to an empty tray
  k.layer({x,y:mix(-600,668,drop),scale:1.02,sy:1-.05*k.inOut(12.55,12.8,.08,.15,'out')},()=>{
    k.poly([[262,-556],[306,-584],[306,-24],[262,0]],C.red[1],{stroke:INK,width:LINE*2});k.poly([[-262,-556],[-218,-584],[306,-584],[262,-556]],C.red[2],{stroke:INK,width:LINE*2});
    k.rr(-262,-556,524,556,14,C.red[0],{stroke:INK,width:LINE*2});
    k.rr(-232,-342,464,300,26,'#bfe9ff',{stroke:INK,width:LINE*1.6});
    k.layer({clip:[-229,-339,458,294,24]},()=>{
      k.rect(-232,-342,464,300,k.lin(0,-342,0,-42,'#d8f3ff','#8ccdf2'));
      // Moulded hollows where the toys would be
      const hollow=(fn)=>{fn('#6fb2dc',0,0);fn('#a9dcf6',4,5)};
      hollow((c,a,b)=>{k.circle(-128+a,-268+b,34,c);k.rr(-166+a,-234+b,76,90,24,c);k.rr(-154+a,-150+b,52,74,12,c)});
      hollow((c,a,b)=>{k.rr(-34+a,-148+b,96,42,18,c);k.rr(36+a,-190+b,52,48,18,c);k.circle(-14+a,-100+b,14,c);k.circle(44+a,-100+b,14,c)});
      hollow((c,a,b)=>{k.rr(-26+a,-282+b,180,46,23,c);k.poly([[-20+a,-268+b],[-42+a,-312+b],[-10+a,-312+b],[14+a,-276+b]],c);k.poly([[30+a,-250+b],[86+a,-250+b],[58+a,-214+b],[14+a,-214+b]],c)});
      hollow((c,a,b)=>k.rr(118+a,-196+b,76,96,20,c));
      // Twist ties, holding nothing
      [[-128,-196],[-128,-116],[14,-128],[64,-262],[156,-150]].forEach(([a,b],i)=>k.layer({x:a,y:b,rot:-14+i*9+k.wave(1.25,i*.2)*5},()=>{k.line([[-26,8],[-8,0],[8,0],[26,-9]],INK,8);k.line([[-26,8],[-8,0],[8,0],[26,-9]],'#ffffff',4)}));
      // One moth
      const m=k.t-12.7,mx=-190+m*150,my=-150-Math.sin(m*3.4)*70;k.layer({x:mx,y:my,rot:20*Math.sin(m*5),scale:1.75},()=>{for(const s of [-1,1])k.layer({sx:s*(.45+.55*Math.abs(Math.sin(k.t*22)))},()=>{k.poly([[2,0],[28,-20],[32,4],[6,10]],'#e8d6b4',{stroke:INK,width:4});k.circle(20,-6,4,'#a5825a')});k.rr(-5,-12,10,26,5,'#8d6b48',{stroke:INK,width:3})});
      k.poly([[-160,-342],[-90,-342],[-210,-42],[-280,-42]],'#ffffff',{alpha:.34});k.poly([[-66,-342],[-44,-342],[-164,-42],[-186,-42]],'#ffffff',{alpha:.3});
    });
    bubble(k,'MY FIRST',0,-462,{size:56,colors:['yellow','white'],start:12.4,stagger:0,rot:-3});bubble(k,'STARTUP',0,-368,{size:88,colors:['white','yellow'],start:12.4,stagger:0,rot:-3});
    k.text('CONTENTS MAY NOT BE THERE',0,-14,{size:21,font:'Poppins',weight:900,fill:'#ffffff',small:true});
  });
  const s=k.p(12.95,13.2,'back');if(s>0)sticker(k,1130,148,s*.95,9+k.wave(1.25)*4,[['AGES 4',-4,38],['TO SERIES B',30,26]],{r:112,fill:'#ffffff'});
  bubble(k,'SOME ASSEMBLY.',930,322,{size:56,colors:['blue'],start:12.85,stagger:.018,hop:false,rot:-2});
  bubble(k,'NO',930,440,{size:112,colors:['red'],start:13.6,stagger:.03,hop:false,rot:-2});
  bubble(k,'PRODUCT.',944,552,{size:92,colors:['red'],start:13.68,stagger:.018,hop:false,rot:-2});
  k.burst(930,440,13.62,{color:'#ffffff',r0:250,r1:380,width:12,count:16});
  k.legal('Customers, exit and adult supervision not included. Founder may detach. Do not swallow the pitch. Contains one moth, vesting over four years.',{fill:'#ffffff',size:17,y:702,weight:700,maxWidth:1200});
}

export default defineAd({
  id:'my-first-startup',title:'My First Startup',tagline:'Some assembly. No product.',seconds:15,
  draw(k){
    if(k.on(0,2.4))title(k);else if(k.on(2.4,5.2))pivot(k);else if(k.on(5.2,7.6))runway(k);else if(k.on(7.6,9.2))squeeze(k);else if(k.on(9.2,10.8))hose(k);else if(k.on(10.8,12.4))deflate(k);else endCard(k);
    for(const at of [2.4,5.2,7.6,9.2])blockWipe(k,at);
  },
  sound(s){
    s.music({bpm:150,chords:'C C F G Am F G',drums:{kick:'x...x...x...x...',snare:'....x.......x.-x',hat:'x.xxx.xxx.xxx.xx',wood:'..x..x..x..x..x.',cow:'x...............'},
      parts:[{voice:'marimba',pattern:'xxx.xxx.xx.xxxx.',octave:5,mode:'arp',gain:.42,pan:.25},{voice:'bass',pattern:'x..xx..xx..xx.x.',octave:2,mode:'fifth',gain:.5},{voice:'chip',pattern:'..x...x...x...x.',octave:4,gain:.24,pan:-.3}],
      melody:[{voice:'chip',gain:.42,notes:'G5:2 E5:1 G5:1 C6:2 G5:2 A5:1 G5:1 E5:2 C5:2 E5:2 G5:2 G5:2 A5:2 B5:2 C6:4 -:2 E6:2 C6:2 A5:2 F5:2 A5:2 C6:2 A5:2 B5:2 G5:2 D6:2 B5:2 G5:4 A5:1 C6:1 E6:2 C6:2 A5:2 E5:2 A5:2 C6:4 F5:2 A5:2 C6:2 F6:2 E6:2 D6:2 C6:2 A5:2'}]},{from:0,to:10.8,gain:.55,fadeOut:.03});
    // The air comes out
    s.music({bpm:150,chords:'C',melody:[{voice:'saw',gain:.4,notes:'G4:1 F#4:1 F4:1 E4:1 Eb4:1 D4:1 C#4:1 C4:1 B3:2 Bb3:2 A3:3'}]},{from:10.95,to:12.4,gain:.24,fadeOut:.2});
    s.q('sparkler_fizzle',11.0,{gain:.4,rate:1.3,to:12.35,fadeOut:.2});
    // Mnemonic
    s.music({bpm:150,chords:'C',drums:{},melody:[{voice:'marimba',gain:.6,notes:'-:2 G5:2 E5:2 A5:2 G5:6 -:4 G4:2 C5+E5+G5+C6:8'},{voice:'chip',gain:.18,notes:'-:2 G5:2 E5:2 A5:2 G5:4 -:6 G4:2 C5+C6:3'},{voice:'bass',gain:.5,notes:'-:2 C3:4 F3:4 G3:4 -:6 C3:6'}]},{from:12.4,to:15,gain:.5,fadeOut:.4});
    [.15,.25,.35,.45,.55,.65].forEach((t,i)=>s.q('clipboard_clack',t+.1,{gain:.35,rate:1+i*.1}));s.q('commercial_whoosh_in',0,{gain:.3});s.q('impact_thud',.95,{gain:.35});s.q('commercial_pop',1.05,{gain:.5});
    for(const p of PIV){s.q('light_switch',p,{gain:.6});s.q('gameshow_wheel_tick',p+.05,{gain:.35,rate:1.6,to:p+.4});s.q('commercial_pop',p+.2,{gain:.4})}
    s.q('goose_honk',4.45,{gain:.35,rate:1.5});s.q('whoosh_fast',4.4,{gain:.35});
    s.q('fuse_burn',5.4,{gain:.55,to:6.9});s.q('clipboard_clack',6.05,{gain:.45});s.q('clipboard_clack',6.6,{gain:.5,rate:.8});s.q('impact_boom',6.9,{gain:.4,rate:1.5,to:7.7,fadeOut:.3});
    s.q('goose_honk',8.0,{gain:.4,rate:1.9});s.q('goose_honk',8.72,{gain:.42,rate:2.2});s.q('water_blast',9.4,{gain:.3,to:10.8,rate:1.3});s.q('commercial_pop',9.95,{gain:.4});
    for(const t of [2.4,5.2,7.6,9.2])s.q('plate_stack',t-.2,{gain:.16,rate:1.8,to:t+.2});
    s.q('carton_thump',12.52,{gain:.6});s.q('commercial_pop',12.85,{gain:.35});s.q('commercial_pop',13.6,{gain:.4,rate:.7});s.q('cork_pop',14.5,{gain:.3});
  }
});
