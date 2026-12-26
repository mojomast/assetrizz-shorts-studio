import {defineAd,rig} from '../kit.mjs';
// A charity appeal. Every set is painted in warm dusk colours and then graded down to wet slate;
// the ticket is what lifts the grade, so hope is literally the colour coming back.
const SLATE='#26323c',MIST='#dfe7ea',PAPER='#f8f3e7',AMBER='#f2a63b',GOLD='#ffd68c',RUST='#8a4420',INK='#2b2420',TAU=Math.PI*2;
const T={herd:3.333,wild:6.667,unroll:9.35,bolt:10.45,price:11.667,flip:14.35,bloom:15,small:16.75,typo:18.333,weep:20,post:21.667,logo:24.167,update:27.25};
const SERIF={font:'Gelasio',weight:500},TYPE={font:'Courier 10 Pitch',weight:700,fill:INK,small:true};
const say=(k,str,x,y,o)=>k.kinetic(str,x,y,{...SERIF,size:64,align:'left',fill:PAPER,stagger:.09,dur:.7,style:'blur',shadow:[0,2,12,'#0c1318aa'],...o});

// Drain the picture. hole:[x,y,r] is where colour has come back.
function grade(k,a=1,hole){
  if(a<=.01)return;const c=k.ctx;
  for(const [mode,fill,v] of [['saturation','#808080',.86],['multiply','#a9bac6',.8]])k.layer({blend:mode,alpha:v*a},()=>{c.beginPath();c.rect(-80,-80,1440,880);if(hole)c.arc(hole[0],hole[1],Math.max(1,hole[2]),0,TAU,true);k.ink(fill)});
}
function rain(k,a=.3,n=90){for(let i=0;i<n;i++){const v=1.5+k.rnd(i,1),u=(k.t*v+k.rnd(i))%1,L=26+30*k.rnd(i,2),x=k.rnd(i,3)*1420-20-u*70,y=u*820-60;k.line([[x,y],[x-L*.1,y+L]],'#e6f1f6',1.2+k.rnd(i,4)*1.3,{alpha:a*(.4+.6*k.rnd(i,5))})}}
// A print with a white border. fn draws with 0,0 in the middle of the picture.
function photo(k,x,y,w,h,{rot=0,scale=1,foot=54,pin=true,alpha=1}={},fn){
  k.layer({x,y,rot,scale,alpha},()=>{
    k.layer({shadow:[0,16,30,'#0a0f13b0']},()=>k.rect(-w/2-18,-h/2-18,w+36,h+36+foot-18,'#f4f1ea'));
    k.layer({clip:[-w/2,-h/2,w,h]},()=>fn(k));k.rect(-w/2,-h/2,w,h,null,{stroke:'#00000030',width:2});
    if(pin){k.ellipse(5,-h/2-4,12,6,'#00000040');k.circle(0,-h/2-14,11,'#b8482f');k.circle(-3,-h/2-17,4,'#f0a48e')}
  });
}
function tag(k,x,y,rows,{rot=0,scale=1,w=300}={}){
  const h=30+rows.length*27;k.layer({x,y,rot,scale},()=>{k.layer({shadow:[0,6,12,'#0a0f1380']},()=>k.poly([[-w/2+20,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2+20,h/2],[-w/2,0]],'#e9d9b4'));k.circle(-w/2+24,0,6,'#4b4238');
    rows.forEach((r,i)=>k.text(r,-w/2+44,-h/2+34+i*27,{...TYPE,size:i?19:25,italic:i===1,align:'left',max:w-60}))});
}
function laptop(k,x,y,s,rot=0){k.layer({x,y,scale:s,rot},()=>{k.rr(-72,-52,144,98,9,k.lin(-72,-52,72,46,'#aab5bd','#76838d'),{stroke:'#2b343b',width:3});k.circle(-40,-24,14,AMBER);k.rr(-14,-34,58,22,5,'#e8efe9');k.text('hello',15,-18,{size:15,font:'Comic Relief',weight:700,fill:INK,quiet:true});k.star(38,18,15,'#d7683f');k.rr(-50,6,52,24,12,'#5a9c97');k.text('{ }',-24,24,{size:17,font:'Inter',fill:PAPER,quiet:true})})}

// ---- habitat: an office at dusk, gone to grass ----
function grass(k,y,n,h,seed,colors,{dx=0,push=0,part}={}){
  const c=k.ctx;for(let i=0;i<n;i++){const x=(i+.2+.6*k.rnd(i,seed))/n*1440-80+dx,H=h*(.55+.6*k.rnd(i,seed+1));let lean=(k.rnd(i,seed+2)-.5)*70+Math.sin(k.t*1.5+i*.6+x*.006)*10+push*Math.sin(k.t*22+i);
    if(part){const d=x-part;if(Math.abs(d)<90)lean+=Math.sign(d)*(90-Math.abs(d))*.8}
    const col=colors[Math.floor(k.rnd(i,seed+3)*colors.length)],tx=x+lean,ty=y-H;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+lean*.1,y-H*.65,tx,ty);k.ink(null,{stroke:col,width:4.5+k.rnd(i,seed+4)*2.5});
    // seed heads: network plugs, power plugs
    if(i%2===0)k.layer({x:tx,y:ty,rot:lean*.5},()=>{if(i%4){k.rr(-7,-20,14,22,3,'#e8d9b8',{stroke:'#4a3a30',width:1.5});for(let j=0;j<4;j++)k.rect(-5+j*3,-20,1.5,6,'#b17a27')}else{k.rr(-9,-15,18,18,5,col,{stroke:'#2a2320',width:1.5});k.rect(-6,-25,3,11,'#e9c77a');k.rect(3,-25,3,11,'#e9c77a')}});
  }
}
function lampTree(k,x,y,s,flip=1){k.layer({x,y,scale:s,sx:flip},()=>{k.ellipse(0,0,46,9,'#241a1c');k.line([[0,0],[-22,-120],[34,-222]],'#2c2023',11);k.circle(-22,-120,10,'#4a3532');k.poly([[4,-214],[112,-214],[78,-264],[34,-264]],'#3a2a2b');k.ellipse(58,-214,54,8,'#ffd58a');k.poly([[4,-212],[112,-212],[190,-10],[-60,-10]],k.lin(0,-212,0,0,'#ffdc9a55','#ffdc9a00'))})}
function skyline(k,shift=0){
  k.rect(-80,-80,1440,640,k.lin(0,0,0,520,'#6a4560',[.4,'#c4674f'],[.75,'#f0a14b'],'#ffd48a'));
  k.circle(420-shift,410,86,k.rad(420-shift,410,86,'#fff3cb','#ffd98a'));k.circle(420-shift,410,210,k.rad(420-shift,410,210,'#ffe6a866','#ffe6a800'));
  for(let i=0;i<17;i++){const h=70+170*k.rnd(i,60),x=i*92-90-shift*1.4;k.rect(x,520-h,84,h+20,'#8b4f50');for(let j=0;j<h/26-1;j++)for(let q=0;q<3;q++)if(k.rnd(i*9+q,j+70)>.55)k.rect(x+12+q*24,530-h+j*26,12,13,'#ffcf7d',{alpha:.75})}
  for(let x=-40;x<1340;x+=276)k.rect(x-shift*.5,-80,13,640,'#33262d');k.rect(-80,148,1440,8,'#33262d');k.rect(-80,496,1440,26,'#33262d');
}
function coffee(k,x,y,s=1){k.layer({x,y,scale:s},()=>{
  // rocks of the watering hole
  k.ellipse(-70,56,280,46,'#3c2b2a');k.ellipse(-70,52,262,37,'#6d3d22');k.ellipse(-74,50,238,29,k.lin(0,20,0,80,'#a9642f','#4c2817'));for(let i=0;i<3;i++){const u=(k.t*.4+i/3)%1;k.ellipse(-70,50,20+u*200,3+u*24,null,{stroke:'#f4c27c',width:2.5,alpha:.7*(1-u)})}
  [[-300,64,46,26],[-250,82,34,18],[150,66,60,32],[196,46,38,26]].forEach(([a,b,w,h],i)=>{k.ellipse(a,b,w,h,'#57464a');k.ellipse(a-5,b-6,w*.7,h*.5,'#7d6666')});
  k.rr(-104,-292,208,316,20,k.lin(-104,0,104,0,'#4a3a3e','#8a7073',[.3,'#6a5458'],'#382b30'),{stroke:'#241b1f',width:4});k.rr(-90,-278,180,74,11,'#231b1f');k.rr(-76,-264,86,46,6,'#f0b45c');k.text('READY',-33,-234,{size:19,font:'DejaVu Sans Mono',fill:'#4a2a12',quiet:true});[34,62].forEach((a,i)=>k.circle(a,-241,11,i?'#d6603c':'#8fb98a'));
  k.rr(-76,-190,152,150,10,'#1c1518');k.rr(-26,-190,52,24,5,'#9a8587');k.line([[0,-166],[0,-88]],'#a5622d',6);k.rr(-30,-88,60,48,[4,4,16,16],PAPER);k.rr(28,-78,16,24,8,null,{stroke:PAPER,width:6});k.rect(-66,-40,132,8,'#8a7073');
  for(let i=0;i<5;i++){const u=(k.t*.45+i/5)%1;k.circle(Math.sin(u*7+i)*13,-94-u*120,7+u*16,'#fff6e4',{alpha:.32*(1-u)})}
  k.line([[-40,-6],[-40,40],[-60,46]],'#2a2023',9);
})}
function habitat(k,{shift=0}={}){
  skyline(k,shift);k.rect(-80,522,1440,300,k.lin(0,522,0,720,'#8f5a37','#4d2f26'));
  for(let i=0;i<4;i++){const x=70+i*330-shift*2;k.rect(x,470,170,12,'#4a3130');k.rect(x+12,482,9,60,'#3a2628');k.rect(x+148,482,9,60,'#3a2628');k.rr(x+44,404,84,58,5,'#33262d');k.rr(x+50,410,72,46,3,'#d98f4a');k.rect(x+80,460,12,12,'#33262d')}
  lampTree(k,212-shift*2,548,1.05);lampTree(k,1236-shift*2,552,1.25,-1);
}
const FIELD=['#7a5a34','#96703c','#5e4a36','#b5884a'],NEAR=['#30252a','#443238','#3a2b2c'];

// ---- 1. This is Kevin ----
function kevin(k){
  const t=k.t;k.bg(k.lin(0,0,1280,720,'#3d4d59','#1b252d'));
  photo(k,900,338,540,540,{rot:k.tween(0,3.6,3.4,1.6,'out'),scale:k.tween(0,3.6,.98,1.07,'linear')},()=>{
    k.layer({scale:k.tween(0,3.6,1,1.12,'linear')},()=>{
      k.rect(-400,-400,800,800,k.lin(0,-300,0,300,'#6e5a64','#a57a5e'));
      // the warm side of a locked glass door
      k.rect(-330,-330,460,700,k.lin(0,-330,0,330,'#e6a65b','#8c5535'));for(let i=0;i<4;i++){k.rr(-310+i*106,-250+20*(i%2),84,62,5,'#5a3a30');k.rr(-304+i*106,-244+20*(i%2),72,50,3,'#ffdf9d')}
      k.rect(-108,-330,16,700,'#3d3236');k.rect(122,-330,18,700,'#3d3236');k.poly([[-330,-60],[-60,-330],[10,-330],[-330,30]],'#ffffff',{alpha:.14});
      k.layer({x:-152,y:-146,rot:-3+Math.sin(t*1.3)*1.2},()=>{k.line([[-50,-44],[0,-70],[50,-44]],'#3d3236',3);k.rr(-82,-46,164,92,6,PAPER,{stroke:'#5b2f22',width:4});k.text('SENIORS',0,-6,{...TYPE,size:31,fill:'#8b2f22',max:140,quiet:true});k.text('ONLY',0,28,{...TYPE,size:31,fill:'#8b2f22',quiet:true})});
      for(let i=0;i<8;i++)k.circle(170+k.rnd(i)*180,-240+k.rnd(i,1)*330,14+k.rnd(i,2)*24,'#ffd49a',{alpha:.3});
      k.actor('kevin',52,560,1.72,{motion:'shy',emotion:'nervous',from:-2,amplitude:.5,shadow:false});laptop(k,52,206+Math.sin(t*2)*2,1.18,-4);
    });
    k.layer({y:-360,x:-640},()=>rain(k,.75,120));
  });
  tag(k,1062,628,['KEVIN','Programmator minor','Status: open to work'],{rot:-3,w:310,scale:k.p(.7,1.1,'back')});
  grade(k,1);rain(k,.22);
  say(k,'This is Kevin.',78,350,{size:78,start:.15,end:T.herd});say(k,'He is 23.',78,442,{size:78,start:1.45,end:T.herd,fill:GOLD});
}
// ---- 2. Herds ----
const HERD=[['j2',-520,34,.62],['j3',-330,28,.6],['j4',-140,36,.63],['j5',60,28,.6],['j2',250,34,.62],['j4',430,30,.61],['j3',-430,128,.86],['j5',-210,136,.88],['j4',250,132,.87],['j2',455,138,.88],['kevin',20,150,.94]];
function herd(k){
  const t=k.t-T.herd;k.bg(k.lin(0,0,1280,720,'#33424d','#1b252d'));
  photo(k,640,296,1090,430,{rot:-1.2+t*.2,scale:1+t*.012},()=>{
    k.layer({scale:1.06+t*.02},()=>{
      k.rect(-700,-300,1400,600,k.lin(0,-220,0,140,'#d08a52','#ffdca0'));k.circle(330,-70,60,'#fff4cf');for(let i=0;i<8;i++){k.poly([[-720+i*200,60],[-620+i*200,-50-60*k.rnd(i,4)],[-540+i*200,-46-60*k.rnd(i,4)],[-430+i*200,60]],'#b98058')}
      // the careers fair, on the horizon
      for(let i=0;i<5;i++){const x=-470+i*170;k.poly([[x-54,8],[x,-34],[x+54,8]],i%2?'#c75d3a':PAPER);k.rect(x-46,8,92,42,'#8f5e40')}
      k.rect(-700,46,1400,300,k.lin(0,46,0,220,'#dcae62','#96682f'));
    });
    const walk=t*46;HERD.forEach(([id,x,y,s],i)=>{const kev=id==='kevin',gone=1.75+((i*7)%10)*.1,a=kev?1:1-k.p(T.herd+gone,T.herd+gone+.2,'out');if(a<=0)return;
      const stop=2.55,dx=kev?Math.min(t,stop)*46-70:walk-70,moving=!kev||t<stop;
      k.actor(id,x+dx,y+52-(moving?Math.abs(Math.sin(t*7+i))*4:0),s,{motion:moving?'walk':'suspicious',from:moving?T.herd-i*.23:T.herd+stop,emotion:moving?'excited':'nervous',alpha:a});
      if(moving)for(let j=0;j<3;j++){const u=(t*1.6+j/3+i*.17)%1;k.circle(x+dx-30-u*50,y+48-u*12,5+u*13,'#f3d6a0',{alpha:.45*(1-u)*a})}});
    for(let i=0;i<70;i++){const x=-560+i*16.5;k.line([[x,222],[x+12*Math.sin(t*2+i)+6,170-26*k.rnd(i,8)]],i%2?'#6b4a26':'#8a6232',4)}
  });
  tag(k,1020,560,['Careers fair, 2019'],{rot:2,w:290,scale:k.p(T.herd+.5,T.herd+.9,'back')});
  grade(k,1);rain(k,.14,60);
  say(k,'He used to roam in herds.',86,650,{size:68,start:T.herd+.25,end:T.wild});
}
// ---- 3. The posting ----
function posting(k,x,y){
  const u=k.p(T.unroll,T.unroll+.38,'back'),h=126+190*u,sway=Math.sin(k.t*2)*.8+(k.t>T.unroll?6*Math.exp(-(k.t-T.unroll)*4)*Math.sin((k.t-T.unroll)*24):0);
  k.layer({x,y,rot:sway},()=>{k.rr(-8,-372,16,392,4,'#4b322a');k.rr(-142,-398,284,24,6,'#6a4532');
    k.layer({shadow:[0,8,14,'#00000060']},()=>k.rect(-124,-380,248,h,PAPER));k.layer({clip:[-124,-380,248,h]},()=>{
      k.text('WE ARE HIRING',0,-342,{...TYPE,size:22,fill:'#7a675a',quiet:true});k.text('ENTRY LEVEL',0,-300,{size:35,font:'Archivo Black',weight:400,fill:INK,small:true,max:222});
      k.rect(-100,-264,200,3,'#c9b99c');k.text('9 YEARS',0,-196,{size:53,font:'Archivo Black',weight:400,fill:'#b6402a',max:222,quiet:true});k.text('EXPERIENCE',0,-162,{size:28,font:'Archivo Black',weight:400,fill:'#b6402a',max:222,quiet:true});
      k.text('in a tool that',0,-118,{...TYPE,size:23,quiet:true});k.text('came out in March',0,-90,{...TYPE,size:23,quiet:true,max:222});
    });k.rr(-132,-386+h,264,18,9,'#e0d3b8',{stroke:'#a08f72',width:2})});
}
function wild(k){
  const t=k.t,z=k.keys([[T.wild,1.02],[8.1,1.05],[T.unroll-.1,1.18],[T.unroll+.35,1.2],[T.bolt+.1,1.2],[11.0,1.06]]),kx=k.keys([[T.wild,120],[7.4,190],[7.8,190],[9.1,430,'inOut'],[T.unroll+.05,440],[T.unroll+.3,405,'out'],[T.bolt,400],[T.bolt+.7,-330,'in']]);
  const startled=t>T.unroll+.08,bolt=t>T.bolt,hop=k.on(T.unroll+.08,T.unroll+.5)?Math.sin((t-T.unroll-.08)/.42*Math.PI)*36:0;
  k.cam({x:k.mix(640,610,(z-1)/.2),y:k.mix(360,396,(z-1)/.2),zoom:z,shake:k.on(T.unroll,T.unroll+.3)?5:0},()=>{
    habitat(k,{shift:(t-T.wild)*4});grass(k,590,52,120,11,FIELD);coffee(k,1040,592,.96);k.layer({x:676,y:634,scale:.94},()=>posting(k,0,0));
    const walking=k.on(T.wild,7.4)||k.on(7.8,9.1);
    k.actor('kevin',kx,650-hop-(bolt?Math.abs(Math.sin(t*24))*16:0),.98,bolt?{motion:'flail',from:T.bolt,emotion:'nervous',flip:true,rot:-9}:startled?{motion:'surprised',from:T.unroll+.08,emotion:'nervous'}:{motion:walking?'walk':'suspicious',from:T.wild,emotion:t>8.4?'excited':'shy'});
    if(bolt)for(let i=0;i<14;i++){const a=T.bolt+.03+i*.04,u=(t-a)/.65;if(u>0&&u<1)k.circle(390-i*46+u*30,642-u*34,10+u*30,'#e0b982',{alpha:.7*(1-u)})}
    // the flask he was going to fill
    if(bolt){const u=k.p(T.bolt,T.bolt+.75,'bounce');k.layer({x:470,y:k.mix(430,654,u),rot:u*430},()=>{k.rr(-12,-24,24,40,5,'#5a9c97',{stroke:'#22393a',width:2.5});k.rr(-8,-33,16,11,3,PAPER,{stroke:'#22393a',width:2})})}
    grass(k,742,46,150,21,FIELD,{part:kx,push:bolt?9*Math.exp(-(t-T.bolt)*2):0});
  });
  k.layer({x:-(t-T.wild)*14},()=>grass(k,790,24,200,31,NEAR));
  grade(k,.92);k.vignette(.5,'14,20,26');
  k.rect(-80,-80,1440,350,k.lin(0,60,0,270,'#141d24e0','#141d2400'));
  say(k,"Today, every entry-level job asks for nine years' experience.",640,98,{size:47,align:'center',maxWidth:760,leading:1.18,start:T.wild+.2,stagger:.07,dur:.5,end:10.4});
}
// ---- 4. The ticket ----
function ticket(k,x,y,s,{rot=0,sx=1,back=false}={}){k.layer({x,y,scale:s,rot,sx},()=>{const c=k.ctx;
  const shape=()=>{c.beginPath();c.moveTo(-210,-125);c.lineTo(210,-125);for(let i=0;i<5;i++)c.arc(210,-100+i*50,12,-Math.PI/2,Math.PI/2,true);c.lineTo(210,125);c.lineTo(-210,125);for(let i=0;i<5;i++)c.arc(-210,100-i*50,12,Math.PI/2,-Math.PI/2,true);c.closePath()};
  if(back){k.layer({shadow:[0,14,26,'#0008']},()=>k.rr(-210,-125,420,250,24,k.lin(-210,-125,210,125,'#7f8d9b','#4a5866')));k.rr(108,-104,76,50,16,'#ffffff30');k.poly([[122,-58],[116,-38],[142,-56]],'#ffffff30');[130,146,162].forEach(x=>k.circle(x,-79,5,PAPER));k.rr(-176,-52,54,40,7,'#d9c48d');k.text('CHATBOT PLUS',-176,-78,{size:28,weight:700,fill:PAPER,align:'left',tracking:2,quiet:true});k.text('$20',-180,72,{size:88,weight:300,font:'Inter',fill:PAPER,align:'left',small:true});k.text('a month',0,72,{size:32,weight:400,fill:PAPER,align:'left',small:true});k.text('RENEWS FOREVER',-176,106,{size:17,weight:600,tracking:3,fill:'#d3dde5',align:'left',quiet:true});return}
  k.layer({shadow:[0,14,26,'#5a2a0a80']},()=>{shape();k.ink(k.lin(-210,-125,210,125,'#fff0c4','#f7c263'))});k.line([[118,-112],[118,112]],RUST,3,{dash:[3,10]});
  k.text('TICKET',-174,-72,{size:32,font:'Archivo Black',weight:400,fill:RUST,align:'left',tracking:4,quiet:true});k.text('KEV-1',92,-74,{...TYPE,size:24,align:'right',fill:RUST,quiet:true});k.text('Fix a typo',-176,8,{...SERIF,weight:700,size:60,fill:INK,align:'left',small:true,max:280});k.text('Priority: low',-174,54,{...TYPE,size:24,align:'left',quiet:true});k.text('Estimate: his best',-174,86,{...TYPE,size:24,align:'left',quiet:true});
  for(let i=0;i<17;i++)k.rect(140,-96+i*11.6,42,2+5*k.rnd(i,5),INK);
})}
function give(k){
  const t=k.t,f=k.p(T.flip,T.bloom,'inOut'),a=Math.cos(f*Math.PI),open=k.p(T.bloom-.08,T.bloom+1.7,'inOut'),land=k.p(15.7,16.5,'inOut'),tiny=k.p(T.small,T.small+.45,'back');
  const hx=930,hy=486,x=k.mix(330,hx,land),y=k.mix(262,hy,land)-Math.sin(land*Math.PI)*110+Math.sin(t*1.7)*7*(1-land),s=k.mix(k.mix(1.12,.62,land),.17,tiny);
  k.cam({x:640+30*open,zoom:1.03+.03*k.p(T.price,T.typo,'linear')},()=>{
    habitat(k,{shift:30});grass(k,600,50,150,11,FIELD);
    if(open>0)k.rays(x,y,'#fff0bd',{count:16,speed:.015,r:1100,alpha:.28*open});
    if(open>0)k.circle(x,y,360*(1-.35*land),k.rad(x,y,360*(1-.35*land),'#fff3caee','#ffdf9600'),{alpha:open*(1-.5*tiny)});
    const joy=t>16.2;k.actor('kevin',hx,970+(joy?Math.sin(Math.min(1,(t-16.2)*2.6)*Math.PI)*-16:0),1.95,{motion:joy?'warm':'shy',from:joy?16.2:T.price-2,emotion:joy?'excited':t>T.bloom?'warm':'exhausted',gaze:joy?'camera':'camera',shadow:false,amplitude:.5});
    ticket(k,x,y,s,{rot:k.mix(-6+Math.sin(t*1.1)*2,-3,land),sx:Math.max(.03,Math.abs(a)),back:f<.5});
    // cupped hands
    if(land>.85)for(const q of [-1,1])k.layer({x:hx+q*k.mix(140,48,tiny),y:hy+k.mix(56,30,tiny),sx:q,alpha:k.p(16.38,16.5)},()=>{k.rr(-30,-20,86,44,20,'#e2ab82',{stroke:'#5d3524',width:3});for(let j=0;j<3;j++)k.line([[-22,-10+j*11],[8,-10+j*11]],'#a86c49',2.5)});
    k.burst(hx,hy,T.small+.2,{color:'#fff3ca',r0:60,r1:130,width:5});
    if(open>0)for(let i=0;i<34;i++){const u=(t*(.12+.1*k.rnd(i))+k.rnd(i,1))%1;k.circle(k.rnd(i,2)*1280+Math.sin(t+i)*20,740-u*760,2+4*k.rnd(i,3),'#ffe9ad',{alpha:open*.8*Math.sin(u*Math.PI)})}
  });
  grade(k,1,open>0?[x,y,open*1350]:null);if(open<1)rain(k,.24*(1-open),70);
  k.layer({alpha:.9},()=>k.rect(-80,440,1440,380,k.lin(0,440,0,720,'#1a171700','#1a1717d8')));
  say(k,'For the price of one\nchatbot subscription\na month,',78,560,{size:52,maxWidth:600,leading:1.18,start:T.price+.15,stagger:.08,end:T.flip+.25});
  say(k,'you can give Kevin a ticket.',78,566,{size:64,maxWidth:470,leading:1.14,start:14.72,dur:.4,stagger:.07,end:T.small-.02,fill:'#fff4d6'});
  say(k,'A small one.',78,612,{size:88,start:T.small+.05,dur:.35,end:T.typo,fill:GOLD});
}
// ---- 5. The typo ----
function typo(k){
  const t=k.t,hit=19.17,done=t>=hit,e=k.p(hit,hit+.35,'back');k.bg(k.lin(0,0,1280,720,'#f7bd62','#c8662f'));k.rays(470,330,'#ffe2a0',{alpha:.3,speed:.01});
  k.cam({x:k.tween(T.typo,T.weep,640,600,'inOut'),y:k.tween(T.typo,T.weep,360,345,'inOut'),zoom:k.tween(T.typo,T.weep,1,1.06,'inOut')},()=>{
    k.actor('kevin',1062,1000,2.02,{motion:done?'celebrate':'typing',from:done?hit:T.typo,emotion:done?'triumphant':'nervous',shadow:false});
    k.layer({shadow:[0,20,30,'#5a240d88']},()=>k.rr(70,104,800,480,26,'#3a2a2b'));k.rr(94,128,752,412,10,PAPER);k.rect(94,128,752,46,'#ead9ba');[0,1,2].forEach(i=>k.circle(122+i*24,151,7,['#c75d3a',AMBER,'#8fb98a'][i]));k.rr(210,138,430,26,13,'#fff');
    k.rr(394,584,150,60,4,'#33262d');k.rr(300,638,340,18,9,'#33262d');
    const S={...SERIF,weight:700,size:92,fill:INK,align:'left',small:true},w1=k.measure('Welcom',S),we=k.measure('e',S)*e,w2=k.measure(' back',S),x0=470-(w1+we+w2)/2;
    k.text('Welcom',x0,330,S);if(e>0)k.text('e',x0+w1,330,{...S,fill:'#d65f24',scale:e});k.text(' back',x0+w1+we,330,S);
    if(!done)k.poly([[x0+w1-10,352],[x0+w1+14,352],[x0+w1+2,338]],'#d65f24');if(Math.floor(t*3)%2||done)k.rect(x0+w1+we,246,6,100,'#d65f24');
    k.rr(260,396,420,60,12,'#fff',{stroke:'#cdb994',width:3});for(let i=0;i<8;i++)k.circle(290+i*24,426,6,'#8d7a66');k.rr(260,472,420,46,12,done?'#7fa870':'#cdb994');k.text(done?'SHIPPED':'SAVE',470,504,{size:26,fill:'#fff',weight:800,tracking:3,quiet:true});
    k.burst(x0+w1+22,290,hit,{color:'#f2a63b',r0:50,r1:170,width:9});k.ring(x0+w1+22,290,hit,{color:'#d65f24',r:230});
  });
}
const STAFF=[['s1',150,690,1.12,'hands-up'],['s2',352,650,1.0,'bow'],['s3',895,650,1.0,'laugh'],['s4',1112,690,1.12,'celebrate'],['s5',1010,640,.96,'hands-up']];
function weep(k){
  const t=k.t-T.weep,gush=k.p(T.weep+.1,T.weep+.5);
  k.cam({zoom:k.tween(T.weep,T.post,1.12,1,'out'),y:380,x:640,shake:t<.3?4:0},()=>{
    habitat(k,{});k.rays(640,360,'#fff0bd',{alpha:.32,count:18,speed:.02});
    // bunting
    const c=k.ctx;for(let s=0;s<3;s++){const x0=-60+s*470,pts=Array.from({length:9},(_,i)=>[x0+i*58.7,182+Math.sin(i/8*Math.PI)*62+Math.sin(t*3+i)*2]);k.line(pts,'#fff3d2',3);pts.slice(0,-1).forEach(([x,y],i)=>k.poly([[x+6,y+3],[x+50,y+7],[x+28,y+52]],['#d65f24',PAPER,'#5a9c97','#ffd68c'][(i+s)%4]))}
    const cry=([id,x,y,s],i)=>{for(const q of [-1,1])for(let j=0;j<12;j++){const u=(t*1.4+j/12+k.rnd(j,q+i)*.09)%1,X=x+q*(14*s+u*(78+34*k.rnd(j,i+9))*s),Y=y-346*s-(215*u-560*u*u)*s*.62;if(Y<y+30)k.layer({x:X,y:Y,rot:q*-(60-u*75),scale:.55+u*.75+.3*k.rnd(j,i+4)},()=>{c.beginPath();c.moveTo(0,-13);c.quadraticCurveTo(8,0,7,5);c.arc(0,5,7,0,Math.PI);c.quadraticCurveTo(-8,0,0,-13);k.ink('#8fd0e2',{alpha:gush*(1-u*.25),stroke:'#ffffff',width:1.5})})}};
    for(const s of [STAFF[4],STAFF[1],STAFF[2]]){k.actor(s[0],s[1],s[2],s[3],{motion:s[4],from:T.weep-.2,emotion:'warm'});cry(s,s[1])}
    k.rr(502,590,276,22,6,'#8a4f2e');k.rect(524,612,14,90,'#6a3b24');k.rect(742,612,14,90,'#6a3b24');
    k.actor('kevin',640,594-Math.abs(Math.sin(t*5))*10,.98,{motion:'shy',from:T.weep,emotion:'warm'});
    for(const s of [STAFF[0],STAFF[3]]){k.actor(s[0],s[1],s[2],s[3],{motion:s[4],from:T.weep-.2,emotion:'warm'});cry(s,s[1])}
    // it is getting damp
    const lvl=k.p(T.weep+.4,T.post+.2,'linear')*52;c.beginPath();c.moveTo(-80,820);for(let x=-80;x<=1360;x+=40)c.lineTo(x,728-lvl+Math.sin(x*.02+t*6)*5);c.lineTo(1360,820);c.closePath();k.ink('#7fc4d8',{alpha:.78,stroke:'#e6f7fb',width:4});
    k.confetti(T.weep+.05,{y:300,colors:['#f2a63b','#fff3d2','#d65f24','#5a9c97'],count:70});
  });
  k.text('You did that.',640,136,{...SERIF,weight:700,size:88,fill:'#fff7e0',stroke:'#7a3519',width:14,scale:k.p(T.weep+.12,T.weep+.55,'back')});
}
// ---- 6. In the post ----
function wood(k){k.bg('#a9632f');for(let j=0;j<6;j++){k.rect(-80,j*128-10,1440,126,['#b56c34','#a9622d','#bb743b'][j%3]);for(let i=0;i<5;i++)k.line(Array.from({length:12},(_,q)=>[-60+q*125,j*128+16+i*21+Math.sin(q*.9+i*2+j*5)*6]),'#8a4a20',2,{alpha:.35})}k.bg(k.rad(420,160,1000,'#ffe3a088','#ffb95000'))}
const drop=(k,at,rot)=>{const u=k.p(at-.16,at+.12,'in');return {s:k.mix(1.7,1,u),a:k.clamp(u*3),rot:k.mix(rot*2.5,rot,u)}};
function letterCard(k,x,y,w,h,rot,scale,alpha,fn){k.layer({x,y,rot,scale,alpha},()=>{k.layer({shadow:[0,12,22,'#4a1f0890']},()=>k.rect(-w/2,-h/2,w,h,PAPER));for(let i=0;i<Math.floor(h/36)-2;i++)k.rect(-w/2+18,-h/2+68+i*36,w-36,2,'#b9cdd2');k.rect(-w/2+44,-h/2,2,h,'#e0a08e');fn(k)})}
function thumb(k,x,y,s,rot=0){k.layer({x,y,scale:s,rot},()=>{const o={stroke:'#5d3524',width:4},c=k.ctx,skin='#e8b48c';
  k.rr(-46,64,96,120,12,PAPER,{stroke:INK,width:4});for(let i=0;i<4;i++)k.rect(-44,78+i*26,92,12,'#2f3a44');
  c.beginPath();c.moveTo(-44,66);c.lineTo(-50,-6);c.bezierCurveTo(-48,-40,-20,-46,-18,-104);c.bezierCurveTo(-16,-136,24,-134,24,-100);c.bezierCurveTo(24,-66,14,-46,14,-26);c.lineTo(20,66);c.closePath();k.ink(skin,o);
  for(let i=0;i<4;i++)k.rr(-6,-32+i*25,68-(i===3?8:0),27,13,skin,o);k.ellipse(4,-108,11,8,'#f8d9c0')})}
function post(k){
  const t=k.t,a=T.post+.12,b=22.4,c=22.9;wood(k);
  k.cam({x:640,y:360,zoom:k.tween(T.post,T.logo,1.02,1.07,'linear')},()=>{
    if(t>a-.16){const d=drop(k,a,-6);letterCard(k,238,310,350,420,d.rot,d.s,d.a,()=>{const S={font:'Comic Relief',weight:700,size:31,fill:'#33506b',align:'left',quiet:true};['Dear sponsor,','Today I had','a meeting.','I was asked','to share my','screen!!!'].forEach((r,i)=>k.text(r,-116,-114+i*36,S));k.star(100,152,28,AMBER);k.circle(60,164,3,INK)})}
    if(t>b-.16){const d=drop(k,b,4);photo(k,640,292,330,330,{rot:d.rot,scale:d.s,alpha:d.a,pin:false},()=>{k.rect(-200,-200,400,400,k.lin(0,-200,0,200,'#f8c46c','#c9763c'));for(let i=0;i<3;i++)k.rr(-150+i*110,-150,84,60,5,'#fff0c4');k.actor('kevin',0,440,1.3,{motion:'warm',from:b-1,emotion:'excited',shadow:false});k.rr(-34,80,64,66,[4,4,14,14],PAPER,{stroke:INK,width:3});k.rr(28,92,20,34,9,null,{stroke:INK,width:4});k.text('MY MUG',-2,119,{size:12,font:'Archivo Black',weight:400,fill:'#d65f24',quiet:true})})}
    if(t>c-.16){const d=drop(k,c,5);k.layer({x:1042,y:306,rot:d.rot,scale:d.s,alpha:d.a},()=>{k.layer({shadow:[0,12,22,'#4a1f0890']},()=>k.rect(-188,-196,376,392,'#d99a35'));k.rect(-176,-184,352,368,'#7a4a1a');k.rect(-164,-172,328,344,'#fbf8f0');k.text('small fix',-140,-118,{size:40,weight:800,fill:INK,align:'left',small:true});k.text('kevin wants to merge',-140,-84,{size:20,weight:500,fill:'#6b6258',align:'left',quiet:true});
      k.text('+'+k.count(c,c+.6,1,41206),-140,-20,{size:47,font:'DejaVu Sans Mono',weight:700,fill:'#3c8a4c',align:'left',small:true,quiet:t<c+.6});k.text('−1',-140,34,{size:47,font:'DejaVu Sans Mono',weight:700,fill:'#c2432c',align:'left',quiet:true});for(let i=0;i<5;i++)k.rect(40+i*20,12,16,16,'#3c8a4c');k.rr(-140,84,280,56,10,'#3c8a4c');k.text('Approve?',0,122,{size:29,weight:700,fill:'#fff',quiet:true})})}
  });
  k.rect(-80,560,1440,260,k.lin(0,560,0,720,'#4a200a00','#4a200ae0'));
  const S={size:54,start:0,style:'rise',dur:.35,stagger:.05,fill:'#fff4d6'};say(k,'A letter.',238,655,{...S,align:'center',start:a});say(k,'A photo.',640,655,{...S,align:'center',start:b-.05});say(k,'A pull request.',1042,655,{...S,align:'center',start:c-.05,fill:GOLD});
}
// ---- 7. Lock-up, then Kevin's news ----
function sprout(k,x,y,s,u){k.layer({x,y,scale:s},()=>{const c=k.ctx,w=Math.sin(k.t*2)*3;
  for(const q of [-1,1])k.layer({sx:q},()=>{c.beginPath();c.moveTo(66,-112);c.bezierCurveTo(112,-112,86,-40,124,-22);c.bezierCurveTo(86,-4,112,68,66,68);k.ink(null,{stroke:RUST,width:19})});
  c.beginPath();c.ellipse(0,60,52,20,0,Math.PI,0);k.ink('#6a3b24');c.beginPath();c.moveTo(0,44);c.quadraticCurveTo(-6,-10*u,w,-62*u);k.ink(null,{stroke:'#5f8a4e',width:9});
  for(const q of [-1,1])k.layer({x:w,y:-54*u,sx:q,scale:Math.max(.01,u)},()=>{c.beginPath();c.moveTo(0,0);c.bezierCurveTo(6,-46,46,-52,64,-46);c.bezierCurveTo(58,-10,30,6,0,0);k.ink(q>0?'#7fa85c':'#5f8a4e')})})}
function logo(k){
  const t=k.t,L=T.logo,broke=k.p(T.update+.75,T.update+1.35,'bounce');
  k.bg(k.lin(0,0,1280,720,'#ffe2a2','#f2a348'));k.rays(300,240,'#fff3cb',{alpha:.45,speed:.008,count:18});
  k.layer({x:-20},()=>grass(k,760,60,90,41,['#c8792f','#dc9440','#a65c24']));
  k.actor('kevin',1050,1010+(1-k.p(L,L+.5,'back'))*140,1.95,{motion:'big-wave',from:L+.3,emotion:'warm',shadow:false});
  sprout(k,206,262,1.12,k.p(L+.1,L+1,'elastic'));
  const N={font:'Gelasio',weight:700,align:'left',fill:RUST};
  k.layer({x:0,rot:broke*5,y:broke*46},()=>{k.kinetic('Sponsor',372,232,{...N,size:92,start:L+.12,style:'rise'});k.kinetic('a Junior',372,330,{...N,size:112,start:L+.24,style:'rise',fill:'#b5481f'})});
  k.trace([[372,362],[850,362]],k.p(L+.5,L+1),AMBER,6);
  k.kinetic('Where did you think',84,470,{...SERIF,italic:true,size:56,align:'left',fill:INK,start:L+.75,stagger:.05,style:'rise'});k.kinetic('seniors came from?',84,536,{...SERIF,italic:true,size:56,align:'left',fill:INK,start:L+.95,stagger:.05,style:'rise'});
  k.block('Your Kevin may vary. Kevins are not allowed near the database until spring. Please do not tap the glass.',86,590,{size:19,weight:500,align:'left',maxWidth:640,leading:1.25,fill:'#6b3413',small:true});
}
function update(k){
  const t=k.t,U=T.update,u=k.p(U,U+.4,'back');k.rect(-80,-80,1440,880,'#3a1a08',{alpha:.62*k.p(U,U+.35)});
  letterCard(k,404,k.mix(1100,366,u),590,500,-3.5,1,1,()=>{const S={font:'Comic Relief',weight:700,fill:'#33506b',align:'left',style:'fade',dur:.15};k.kinetic('Dear sponsor,',-226,-140,{...S,size:50,start:U+.3,stagger:.07});k.kinetic('I have broken',-226,-34,{...S,size:68,start:U+.65,stagger:.1});k.kinetic('everything.',-226,54,{...S,size:86,start:U+.95,fill:'#c2432c'});k.kinetic('love, Kevin',-226,158,{...S,size:46,start:U+1.45});k.trace([[-222,76],[-60,70],[90,78],[222,71]],k.p(U+1.1,U+1.4),'#c2432c',6)});
  const p=k.p(U+.75,U+1.15,'back');
  if(p>0)photo(k,968,k.mix(1100,340,p),440,460,{rot:4,pin:false},()=>{
    k.rect(-300,-300,600,700,k.lin(0,-250,0,260,'#5a3a40','#c9632f'));
    for(let i=0;i<4;i++){const x=-215+i*112;k.rr(x,-200,96,420,6,'#2d2428');for(let j=0;j<8;j++){k.rr(x+9,-186+j*36,78,26,3,'#4a3a3e');k.circle(x+22,-173+j*36,4.5,Math.sin(t*5+i*3+j)>0?'#ff5c3a':'#5a2a20')}}
    for(let i=0;i<18;i++){const v=(t*(.5+.3*k.rnd(i))+k.rnd(i,1))%1;k.circle(-200+k.rnd(i,2)*400+v*30,-60-v*230,14+v*46,i%3?'#8d7a78':'#ffb14a',{alpha:.5*(1-v)})}
    k.actor('kevin',-26,520,1.66,{motion:'triumphant',from:U,emotion:'triumphant',shadow:false,amplitude:.25});
    thumb(k,138,k.mix(330,110,k.p(U+1.25,U+1.65,'back')),1.12,8);
  });
}

export default defineAd({
  id:'sponsor-a-junior',title:'Sponsor a Junior',tagline:'Where did you think seniors came from?',seconds:30,
  cast:{kevin:{name:'Kevin',rig:rig('1510_average_streetwear','1315_athletic_retro_computing')},j2:{rig:rig('1310_average_vintage00s')},j3:{rig:rig('0809_average_vintage90s')},j4:{rig:rig('1721_slim_vintage00s')},j5:{rig:rig('108_athletic_streetwear')},
    s1:{rig:rig('1259_slim_retro_computing')},s2:{rig:rig('0443_slim_academic')},s3:{rig:rig('0366_average_retro_computing')},s4:{rig:rig('0716_athletic_academic')},s5:{rig:rig('0505_slim_retro_computing')}},
  draw(k){
    const t=k.t;
    if(t<T.herd)kevin(k);else if(t<T.wild)herd(k);else if(t<T.price)wild(k);else if(t<T.typo)give(k);else if(t<T.weep)typo(k);else if(t<T.post)weep(k);else if(t<T.logo)post(k);else{logo(k);if(t>=T.update)update(k)}
    // slow dips between photographs, warm ones once there is hope
    for(const at of [T.herd,T.wild,T.price])k.wipe(at,{type:'flash',color:'#18222a',dur:.5});
    k.wipe(T.typo,{type:'flash',color:'#ffe9b8',dur:.45});k.wipe(T.post,{type:'slide',color:'#7fc4d8',dur:.5});k.wipe(T.logo,{type:'circle',color:'#ffe2a2',dur:.6});
    if(t<.5)k.rect(-80,-80,1440,880,'#18222a',{alpha:1-k.p(0,.5)});
  },
  sound(s){
    const slow={bpm:72,chords:'Dm Bb F C'};
    s.music({...slow,parts:[{voice:'piano',pattern:'x...x...x...x...',mode:'arp',octave:3,length:4,gain:.34}],melody:[{voice:'piano',notes:'A5:6 F5:2 E5:4 D5:4 | F5:6 D5:2 C5:8 | A4:4 C5:4 F5:4 A5:4 | G5:6 E5:2',gain:.6}]},{from:0,to:T.unroll,gain:.62,fadeOut:.06});
    s.music({bpm:72,chords:'Dm C',parts:[{voice:'piano',pattern:'x.......',mode:'chord',octave:3,length:8,gain:.4}],melody:[{voice:'piano',notes:'F5:6 E5:2 D5:4 C5:2 E5:2',gain:.55}]},{from:T.price,to:T.bloom,gain:.5,fadeOut:.2});
    s.music({bpm:72,chords:'F C Dm Bb F C',drums:{shaker:'..x.'},drumGain:.25,drumFrom:3.33,parts:[{voice:'strings',pattern:'x...............',length:16,octave:4,gain:.55},{voice:'bass',pattern:'x.......x.......',mode:'root',octave:2,length:7,gain:.35},{voice:'piano',pattern:'x.x.x.x.',mode:'arp',octave:4,length:2,gain:.3}],
      melody:[{voice:'strings',notes:'C5:4 F5:4 A5:6 G5:2 | G5:4 E5:4 C6:8 | A5:4 D6:4 C6:4 A5:4 | Bb5:6 A5:2',gain:.6},{voice:'bell',notes:'F6:4 -:12 E6:4 -:12 D6:4 -:12 D6:4',gain:.14}]},{from:T.bloom,to:T.logo,gain:.62,fadeIn:.1,fadeOut:.12});
    s.music({bpm:72,chords:'F',parts:[{voice:'strings',pattern:'x...............',length:14,octave:4,gain:.5},{voice:'bass',pattern:'x...............',mode:'root',octave:2,length:14,gain:.35}],melody:[{voice:'piano',notes:'C5:2 F5:2 G5:2 A5:2 C6:8',gain:.5},{voice:'bell',notes:'-:8 F6:8',gain:.2}]},{from:T.logo,to:T.update+.05,gain:.58,fadeOut:.1});
    // the letter gets silence, then an entirely unearned flourish
    s.music({bpm:72,chords:'F',melody:[{voice:'strings',notes:'F4+A4+C5+F5:8',gain:.6},{voice:'brass',notes:'C5:1 F5:1 A5:6',gain:.3},{voice:'bell',notes:'-:2 C6:6',gain:.2}]},{from:28.5,to:30,gain:.55,fadeOut:.4});
    s.bed('rain_light',0,T.bloom+.7,.42,{fadeOut:1.2});s.bed('amb_office',T.wild,T.price,.25);s.bed('sparkler_fizzle',T.update+.8,30,.12);s.bed('amb_studio_room',T.update,30,.4);
    [0.02,...[1.75,1.95,2.15,2.35].map(x=>T.herd+x)].forEach(a=>s.q('camera_click',a,{gain:.4}));s.q('footsteps_walk',T.herd,{gain:.25,to:T.herd+2.4});
    s.q('footstep_carpet',7.9,{gain:.35});s.q('footstep_carpet',8.3,{gain:.35});s.q('footstep_carpet',8.7,{gain:.35});s.q('pouring_water',7,{gain:.12});
    s.q('paper_rustle',T.unroll-.02,{gain:.6,rate:1.4});s.q('music_suspense_stab',T.unroll+.05,{gain:.4});s.q('goose_honk',T.unroll+.2,{gain:.28,rate:1.25,to:T.unroll+.9});s.q('whoosh_fast',T.bolt,{gain:.5});s.q('footsteps_walk',T.bolt,{gain:.45,rate:2.4,to:11.2});s.q('cup_set_down',T.bolt+.33,{gain:.4});s.q('cup_set_down',T.bolt+.6,{gain:.25,rate:1.2});
    s.q('whoosh_slow',T.flip-.2,{gain:.3});s.q('reverse_swell',T.bloom-1.3,{gain:.3});s.q('commercial_sparkle',T.bloom,{gain:.45});s.q('commercial_pop',T.small+.15,{gain:.5,rate:1.6});
    s.q('keyboard_typing',T.typo+.1,{gain:.3,to:19.05});s.q('keyboard_typing',19.12,{gain:.6,to:19.24});s.q('gameshow_correct',19.17,{gain:.3});s.q('crowd_cheer',T.weep,{gain:.5,to:22.2,fadeOut:.6});s.q('crowd_groan',T.weep+.1,{gain:.3,rate:1.5});s.q('water_splash',T.post-.3,{gain:.35});
    [T.post+.12,22.4,22.9].forEach((a,i)=>s.q(['paper_rustle','camera_click','carton_thump'][i],a,{gain:.5,to:a+.7}));s.q('commercial_sparkle',T.logo+.2,{gain:.3});
    s.q('phone_mobile_buzz',T.update-.05,{gain:.4,to:T.update+.5});s.q('paper_rustle',T.update+.1,{gain:.4,to:T.update+.8});s.q('impact_crash',T.update+1.0,{gain:.28});s.q('commercial_pop',T.update+1.35,{gain:.5});
  }
});
