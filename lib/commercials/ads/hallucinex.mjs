// HALLUCINEX: a gentle prescription commercial for software that is never unsure.
import {defineAd,rig,TAU} from '../kit.mjs';

const PAPER='#fffaf1',INK='#3d4a5c',CORAL='#ef8a72',SERIF='Cardo',SANS='DM Sans';
const HOME=6,PRODUCT=10.5,CRAWL=14.4,END=23.25;

// ---- watercolour ----
function blobPath(k,cx,cy,rx,ry,seed,wob=.06,n=22){
  const c=k.ctx,pt=i=>{const j=((i%n)+n)%n,a=j/n*TAU,q=1+(k.rnd(j,seed)-.5)*2*wob;return [cx+Math.cos(a)*rx*q,cy+Math.sin(a)*ry*q]};
  for(let i=0;i<=n;i++){const [x,y]=pt(i),[x2,y2]=pt(i+1),mx=(x+x2)/2,my=(y+y2)/2;i?c.quadraticCurveTo(x,y,mx,my):c.moveTo(mx,my)}c.closePath();
}
function wash(k,cx,cy,rx,ry,color,seed=1,{alpha=.4,wob=.08,edge=.3}={}){
  for(let i=0;i<3;i++){k.ctx.beginPath();blobPath(k,cx,cy,rx*(1-i*.05),ry*(1-i*.05),seed+i*7,wob);k.ink(color,{alpha,...(i===0&&edge?{stroke:color,width:2.5}:{})})}
}
function grain(k){for(let i=0;i<170;i++)k.circle(k.rnd(i,3)*1280,k.rnd(i,4)*720,.6+k.rnd(i,5)*1.3,i%2?'#ffffff66':'#7a6a5a22')}
// Transition: the next scene blooms through the paper like wet pigment.
function bloom(k,at,x,y,color,fn,dur=.95){
  if(k.t<at)return;const u=k.p(at,at+dur,'inOut');if(u>=1)return fn();
  for(let i=0;i<3;i++){k.ctx.beginPath();blobPath(k,x,y,1500*u+40-i*14,1400*u+40-i*14,40+i,.09);k.ink(color,{alpha:.35})}
  k.layer({clip:()=>blobPath(k,x,y,1450*u,1350*u,40,.09)},fn);
}
function sky(k,top,mid,low){k.bg(k.lin(0,0,0,560,top,mid,low));for(let i=0;i<7;i++)wash(k,((i*233+k.t*7)%1600)-160,70+k.rnd(i,8)*190,120+k.rnd(i,9)*90,20+k.rnd(i,10)*20,'#ffffff',i*3,{alpha:.2,edge:0})}
function sun(k,x,y,r){for(let i=4;i>0;i--)wash(k,x,y,r*(1+i*.42)*(1+.015*k.wave(.3,i*.2)),r*(1+i*.42),'#ffd9a0',i,{alpha:.09,wob:.03,edge:0});wash(k,x,y,r,r,'#ffc27a',9,{alpha:.55,wob:.025})}
function hill(k,y,amp,color,shift,seed,low='#ffffff'){
  const c=k.ctx,f=x=>y+Math.sin((x+shift)/310+seed)*amp+Math.sin((x+shift)/127+seed*2)*amp*.28;
  for(let j=0;j<2;j++){c.beginPath();c.moveTo(-90,820);for(let x=-90;x<=1370;x+=20)c.lineTo(x,f(x)+j*9);c.lineTo(1370,820);c.closePath();k.ink(j?k.lin(0,y-amp,0,y+260,color,low):color,{alpha:j?.8:.55})}
}
function flowers(k,y,spread,shift,size,n,seed){
  const cols=['#f49ab0','#ffffff','#f7c65b','#b7a0e0','#ef8a72'];
  for(let i=0;i<n;i++){const x=((k.rnd(i,seed)*1500-shift)%1500+1500)%1500-110,yy=y+k.rnd(i,seed+1)*spread,s=size*(.7+k.rnd(i,seed+2)*.6),sw=6*k.wave(.35,i*.13);
    k.line([[x,yy],[x+sw*.4,yy-s*1.4],[x+sw,yy-s*2.6]],'#6fa07a',Math.max(1.5,s*.14));
    for(let p=0;p<5;p++){const a=p/5*TAU+i;k.circle(x+sw+Math.cos(a)*s*.42,yy-s*2.6+Math.sin(a)*s*.42,s*.36,cols[i%5],{alpha:.85})}k.circle(x+sw,yy-s*2.6,s*.26,cols[i%5]==='#f7c65b'?'#d98a3a':'#f7c65b')}
}

// ---- product ----
function pill(k,x,y,rot,word,s=1){k.layer({x,y,rot,scale:s},()=>{
  k.ellipse(3,20,44,8,'#7a5a4a22');k.layer({clip:[-46,-20,92,40,20]},()=>{k.rect(-46,-20,46,40,'#ffffff');k.rect(0,-20,46,40,'#f6a08b');k.rect(-46,8,92,14,'#8a4a4a1c')});
  k.rr(-46,-20,92,40,20,null,{stroke:'#b9695a',width:2.2});k.rr(-34,-14,64,6,3,'#ffffffb0');if(word)k.text(word,-22,7,{size:19,font:SANS,weight:700,fill:INK,small:true})})}
function bottle(k,x,y,s=1,rot=0){k.layer({x,y,scale:s,rot},()=>{   // base at 0,0; about 430 tall
  k.ellipse(12,0,150,17,'#8a5a4a30');
  k.rr(-122,-338,244,338,34,k.lin(-122,0,122,0,'#ea8560','#ffc39a','#f8a67e','#df7352'),{stroke:'#b85f46',width:3});
  k.layer({clip:[-116,-332,232,326,30]},()=>{for(let i=0;i<16;i++)k.layer({x:-94+(i*61)%190,y:-22-Math.floor(i/4)*24-(i%3)*6,rot:i*47,alpha:.6},()=>{k.rr(-30,-13,60,26,13,i%2?'#fff4ec':'#f6907a');k.rr(-20,-9,38,4,2,'#ffffffa0')})});
  k.rr(-122,-272,244,196,0,PAPER);k.rect(-122,-272,244,9,'#9fc9b5');k.rect(-122,-85,244,9,'#9fc9b5');
  k.layer({clip:[-122,-263,244,178]},()=>{k.circle(0,-206,30,'#ffc27a');for(let i=0;i<7;i++){const a=(180+i*30)*Math.PI/180;k.line([[Math.cos(a)*37,-206+Math.sin(a)*37],[Math.cos(a)*46,-206+Math.sin(a)*46]],'#f0a55e',4)}k.rect(-122,-206,244,130,PAPER);k.line([[-62,-204],[62,-204]],'#9fc9b5',3)});
  k.text('HALLUCINEX',0,-164,{size:33,font:SERIF,weight:700,fill:INK,small:true,max:214});k.text('(confidensitol)',0,-139,{size:20,font:SERIF,weight:400,italic:true,fill:CORAL,small:true});
  k.text('THE ONCE-DAILY MAYBE',0,-108,{size:13,font:SANS,weight:700,fill:'#6b8f80',tracking:1.2,small:true});
  k.rect(-122,-272,36,196,k.lin(-122,0,-86,0,'#a0604a40','#a0604a00'));k.rect(82,-272,40,196,k.lin(82,0,122,0,'#a0604a00','#a0604a55'));
  k.rr(-98,-318,14,300,7,'#ffffff70');
  k.rr(-134,-418,268,86,16,k.lin(-134,0,134,0,'#dfe6e8','#ffffff','#f4f7f7','#c9d4d8'),{stroke:'#9fb0b8',width:3});for(let i=0;i<19;i++)k.line([[-117+i*13,-402],[-117+i*13,-348]],'#a9b9c055',3);k.rr(-120,-411,236,8,4,'#ffffff');
})}
function speech(k,text,x,y,{scale=1,size=36,tip=1,fill='#ffffff',font=SERIF}={}){   // x,y is the tail tip; tip<0 puts the body to the left
  if(scale<=0)return;const w=k.measure(text,{size,font,weight:700})+56,h=size*1.9;
  k.layer({x,y,scale},()=>{const l=tip<0?-w+46:-46;k.poly([[0,0],[tip*10-14,-32],[tip*10+22,-32]],fill,{stroke:'#8fa0b4',width:2.5});k.rr(l,-28-h,w,h,h/2,fill,{stroke:'#8fa0b4',width:2.5});k.poly([[1,-5],[tip*10-11,-34],[tip*10+19,-34]],fill);k.text(text,l+w/2,-28-h/2+size*.33,{size,font,fill:INK})})}
function certainty(k,x,y,value,color,scale=1){k.layer({x,y,scale},()=>{
  k.rr(-104,-26,208,52,26,PAPER,{stroke:'#a9b6c2',width:2});k.text('CERTAINTY',-86,6,{size:16,font:SANS,weight:700,fill:'#6d7b8c',align:'left',tracking:.8,small:true});k.text(Math.round(value)+'%',88,9,{size:26,font:SANS,weight:800,fill:color,align:'right',small:true})})}

// ---- scenes ----
function home(k){
  k.bg(PAPER);
  k.cam({x:640,y:360,zoom:k.tween(0,6.9,1,1.05,'linear')},()=>{
    k.layer({clip:()=>blobPath(k,640,300,690,335,77,.035,30)},()=>{
      k.bg(k.lin(0,0,0,600,'#b9c7d6','#d5dbe2'));for(let i=0;i<9;i++)wash(k,90+i*145,120+k.rnd(i,1)*330,150,110,i%2?'#a5b6c9':'#e2e2e4',i,{alpha:.16,edge:0});
      // rainy window
      k.rr(486,84,300,330,6,'#f3f1ec',{stroke:'#8b9bad',width:3});k.layer({clip:[502,100,268,298]},()=>{k.rect(502,100,268,298,k.lin(0,100,0,398,'#8fa5bd','#c3ced9'));wash(k,560,400,130,60,'#7f98a0',4,{alpha:.4,edge:0});wash(k,720,410,120,80,'#8aa2a5',5,{alpha:.4,edge:0});for(let i=0;i<34;i++){const y=100+((k.rnd(i,1)*330+k.t*(150+k.rnd(i,2)*90))%330),x=502+k.rnd(i,3)*268;k.line([[x,y],[x-3,y+15]],'#ffffff90',2)}});k.rect(631,100,10,298,'#f3f1ec');k.rect(502,240,268,10,'#f3f1ec');
      // framed photo of the robot being just as sure at the seaside
      k.layer({x:1110,y:190,rot:2+k.wave(.12)},()=>{k.rr(-72,-58,144,116,4,'#c9a98c',{stroke:'#90755f',width:2.5});k.rect(-60,-46,120,92,'#e8efe9');k.rect(-60,12,120,34,'#9cc3cc');k.circle(28,-20,12,'#ffd08a');k.rr(-32,-14,28,22,4,'#8fd0b4');k.rr(-27,8,18,30,4,'#8fd0b4')});
      wash(k,180,250,95,130,'#f1d9b0',12,{alpha:.25,edge:0});k.poly([[140,210],[220,210],[246,286],[114,286]],'#ecc894',{stroke:'#b99566',width:2.5});k.rect(176,286,8,320,'#a58d78');
      k.actor('g',392,860,1.6,{motion:k.t<3.3?'concerned':'think',from:k.t<3.3?0:3.3,emotion:'nervous',gaze:'r'});
      k.actor('r',918,860+5*k.wave(.6),1.6,{motion:k.t<3?'triumphant':'celebrate',from:k.t<3?0:3,emotion:'confident',say:k.t<3?[.35,2.2,'The capital of France is seven']:[3.1,5,'You have eleven fingers'],gaze:'g',rot:1.5*k.wave(.5)});
      k.rect(-50,556,1400,120,k.lin(0,556,0,640,'#b8977c','#d3b79d'));k.line([[-50,556],[1340,556]],'#8f735d',3);
      // tea, going cold
      k.rr(610,520,62,44,10,'#f3f1ec',{stroke:'#8b9bad',width:2.5});k.arc(676,540,13,0,180,{stroke:'#8b9bad',width:5});for(let i=0;i<2;i++)k.line(Array.from({length:7},(_,j)=>[630+i*20+5*Math.sin(j*1.1+k.t*2+i),512-j*8]),'#ffffff88',3);
    });
    const a=k.inOut(.3,2.95,.35,.2),b=k.inOut(3.1,6.6,.35,.2);
    speech(k,'The capital of France is 7.',800,238,{scale:a,tip:-1,size:44});speech(k,'You have eleven fingers.',800,238,{scale:b,tip:-1,size:44});
    if(k.t>.8)certainty(k,1096,k.keys([[0,320],[6,316]]),k.t<3.3?k.tween(.8,1.5,0,100):k.tween(3.3,4.4,100,140),'#d8604a',k.p(.8,1.2,'back'));
  });
  k.kinetic('Is your chatbot wrong,',612,664,{start:.9,stagger:.09,style:'blur',align:'right',size:42,font:SERIF,weight:400,fill:INK});
  k.kinetic('but feeling great about it?',626,664,{start:3.3,stagger:.09,style:'blur',align:'left',size:42,font:SERIF,weight:700,italic:false,fill:CORAL});
}
function product(k){
  const t=k.t;sky(k,'#cfe3ee','#fde6dc','#fff3da');sun(k,1025,430,118);
  hill(k,520,26,'#c6dccb',t*9,1);hill(k,585,20,'#a9d0b4',t*18,3,'#e6f3dc');
  k.kinetic('HALLUCINEX',88,262,{start:6.55,by:'char',stagger:.045,dur:.6,style:'rise',align:'left',size:94,font:SERIF,weight:400,fill:INK,tracking:2});
  k.line([[92,292],[92+k.tween(7.1,7.9,0,560),292]],CORAL,2.5);
  k.kinetic('(confidensitol)',92,340,{start:7.3,style:'blur',align:'left',size:40,font:SERIF,weight:400,italic:true,fill:CORAL});
  // The pill nudges a full stop into a question mark.
  const s={size:48,font:SERIF,weight:700},line='The capital of France is 7',w=k.measure(line,s),x0=92,hit=9.15;
  if(t>7.9){k.layer({alpha:k.p(7.9,8.3)},()=>k.rr(x0-24,418,w+92,84,42,'#ffffffc8',{stroke:'#b9c9d2',width:2}));
    k.text(line+(t<hit?'.':''),x0,476,{...s,fill:INK,align:'left',alpha:k.p(7.9,8.3)});
    if(t>=hit){k.text('?',x0+w+14,476,{...s,size:62,fill:CORAL,scale:k.p(hit,hit+.55,'elastic')});k.burst(x0+w+14,458,hit,{color:'#f6a08b',r0:24,r1:78,width:5})}
    const px=t<hit?k.tween(8.3,hit,-80,x0+w-34,'in'):k.tween(hit,hit+.8,x0+w-34,x0+w-130),py=399-(t>hit?Math.abs(Math.sin((t-hit)*7))*30*(1-k.p(hit,hit+.9)):0);if(t>8.3)pill(k,px,py,t<hit?(px)*1.15%360:k.tween(hit,hit+.8,20,0),'hm')}
  const by=k.tween(6.25,7.15,1120,628,'back');bottle(k,1035,by,1.2,k.tween(6.3,7.6,-9,0,'elastic')+.8*k.wave(.25));
  const sh=((t-7.6)/.9);if(sh>0&&sh<1)k.star(1125,190,34*Math.sin(sh*Math.PI),'#ffffff',{points:4,inner:.18,rot:sh*60});
  flowers(k,700,40,t*30,17,26,11);
}
const effects=['shrugging','shorter answers','citing books that exist','mild humility','a healthy pause','fewer bullet points','one goose','several goose','a smaller robot','gentle levitation','damp Wi-Fi','the moon','the moon knowing your name','owing the goose money','inside-out Thursday','soup, but confidently','a temporary uncle','a permanent uncle','hearing fonts','reverse birthdays','spreadsheets from the sea','goose is driving','becoming a lamp','being a lamp','having been a lamp','do not wake the goose','beige thoughts','two Tuesdays','a third shoe','more moon','the goose was right','goodbye'];
function goose(k,x,y,s,ph){const a=Math.sin(k.t*9+ph),wad=4*a;k.layer({x,y,scale:s,rot:wad},()=>{
  for(const d of [-1,1]){k.line([[d*8,-22],[d*8+d*a*9,-1],[d*8+d*a*9+11,0]],'#e8873a',5)}
  k.ellipse(0,-46,42,27,'#fffdf8',{stroke:'#8b99a6',width:2.5});k.poly([[-34,-56],[-60,-66],[-36,-40]],'#fffdf8',{stroke:'#8b99a6',width:2.5});k.ellipse(-6,-46,24,14,'#e3e8ea');
  k.line([[28,-56],[37,-88],[36,-112]],'#8b99a6',19);k.line([[27,-55],[37,-88],[36,-112]],'#fffdf8',14);k.circle(38,-116,13,'#fffdf8',{stroke:'#8b99a6',width:2.5});k.poly([[48,-121],[70,-113],[48,-108]],'#e8873a',{stroke:'#b8642a',width:1.5});k.circle(42,-119,2.6,'#27313d')})}
function lampshade(k,x,y,s){k.layer({x,y,scale:s},()=>{k.poly([[-40,0],[40,0],[230,560],[-230,560]],k.lin(0,0,0,420,'#fff0b050','#fff0b000'));k.poly([[-52,-78],[52,-78],[86,14],[-86,14]],'#f6c98a',{stroke:'#b98a52',width:3});for(let i=-3;i<=3;i++)k.line([[i*14,-76],[i*23,12]],'#d9a45e66',3);k.rect(-88,10,176,8,'#ef8a72')})}
function meadow(k){
  const t=k.t,walk=(t-PRODUCT)*62;sky(k,'#bfe0f0','#fbe7dd','#fff4d8');sun(k,640,330,70);
  // The moon has dropped by.
  const m=k.p(19.3,21,'inOut');if(m>0)k.layer({x:640+m*70,y:k.mix(-190,150,m),rot:4*k.wave(.2),alpha:.92},()=>{wash(k,0,0,104,104,'#e9e2f4',5,{alpha:.75,wob:.02});k.circle(-52,30,15,'#cfc4e4');k.circle(52,-54,18,'#cfc4e4');k.circle(64,28,9,'#cfc4e4');for(const d of [-1,1])k.arc(d*28,-10,11,-80,80,{stroke:'#6f6590',width:4});k.arc(0,10,34,110,250,{stroke:'#6f6590',width:4});k.circle(-52,16,11,'#f4a9b8',{alpha:.6});k.circle(52,16,11,'#f4a9b8',{alpha:.6})});
  hill(k,430,34,'#cfe2dc',walk*.18,2);hill(k,492,28,'#bcdcc0',walk*.4,5);
  for(let i=0;i<5;i++){const x=((i*330-walk*.4)%1650+1650)%1650-150;k.rect(x-4,455,8,60,'#a58d78');wash(k,x,428,46,52,'#8fc4a0',i+3,{alpha:.45})}
  hill(k,556,14,'#a5d3a8',walk,4,'#dff0cf');flowers(k,600,45,walk,11,34,21);
  const lift=k.p(18.9,20.4,'inOut')*(88+12*k.wave(.3)),joy=t>=13.1&&t<14.2?Math.abs(Math.sin((t-13.1)*TAU*.9))*46:0;
  const close=k.keys([[10.5,1.26],[13.9,1.3],[14.9,1]]);
  k.cam({x:k.keys([[10.5,820],[13.9,820],[14.9,640]]),y:k.keys([[10.5,425],[13.9,425],[14.9,360]]),zoom:close},()=>{
    for(let i=0;i<7;i++){const at=i?17.7+i*.22:17.1,u=(t-at)/ (i?5.2:6.4);if(u>0)goose(k,k.mix(1380,700,Math.min(1,u*1.2))+i*52-(i%2)*30,i%2?566:594,.58+.1*(i%3),i*1.7)}
    if(t>18.3)k.actor('s',690,690-lift*.5,.42*k.p(18.3,18.8,'back'),{motion:'stroll',emotion:'excited'});
    const ry=672-lift-joy,gy=672-lift*.8;
    if(lift>4){k.ellipse(860,680,80,10,'#3d5a4a30');k.ellipse(1050,680,70,9,'#3d5a4a30')}
    k.actor('g',1050,gy,1.06,{motion:t<12.9?'warm':t<14.2?'laugh':'stroll',from:t<12.9?10.5:t<14.2?12.9:14.2,emotion:'warm',gaze:'r',shadow:lift<4,say:[11.1,12.3,'Capital of France']});
    k.actor('r',860,ry,1.06,{motion:t<12.8?'stroll':t<14.4?'celebrate':t<20.3?'stroll':'big-wave',from:t<12.8?10.5:t<14.4?12.8:t<20.3?14.4:20.3,emotion:'excited',gaze:'g',shadow:lift<4&&joy<4,say:[12.85,13.9,"I don't know"]});
    if(t>21.7)lampshade(k,860,ry-365-k.tween(21.7,22.1,190,0,'bounce'),.95);
    speech(k,'Capital of France?',1056,248,{scale:k.inOut(11,12.7,.3,.15),size:33,tip:-1});
    if(t>12.8){k.burst(620,275,12.85,{color:'#ffffff',count:18,r0:190,r1:330,dur:.7,width:7});speech(k,"I don't know.",772,352,{scale:k.inOut(12.8,14.6,.45,.2),size:56,tip:-1,fill:'#fffdf4'})}
  });
  if(t>12.9&&t<14.7)certainty(k,232,330,k.tween(12.95,13.7,140,3),'#4f9a7a',1.25*k.inOut(12.9,14.6,.3,.2));
  k.confetti(12.85,{x:760,y:260,count:60,power:620,colors:['#f49ab0','#ffffff','#f7c65b','#b7a0e0'],dur:2.6});
  flowers(k,716,20,walk*1.7,26,18,31);
  // The scroll. The picture never notices it.
  if(t>CRAWL){const u=t-CRAWL,S=10*u+2.05*u**3,a=k.p(CRAWL,CRAWL+.5);
    k.layer({alpha:a*.7},()=>{k.ctx.beginPath();blobPath(k,250,370,355,345,63,.04,28);k.ink('#fffaf1')});
    k.text('Side effects may include',72,130,{size:39,font:SERIF,weight:700,fill:CORAL,align:'left',alpha:a});
    effects.forEach((e,i)=>{const y=196+i*54-S;if(y<150||y>640)return;k.text(e,72,y,{size:35,font:SERIF,weight:400,fill:INK,align:'left',small:i>7,alpha:a*k.clamp((y-164)/28)*k.clamp((640-y)/70)*k.p(CRAWL+Math.min(i,8)*.12,CRAWL+.4+Math.min(i,8)*.12)})})}
}
function end(k){
  const t=k.t;sky(k,'#cbe4ef','#fde4d9','#fff1d2');sun(k,1010,350,150);hill(k,560,20,'#bcdcc0',t*8,2);hill(k,615,14,'#a5d3a8',t*16,5,'#dff0cf');
  bottle(k,1060,k.tween(23.4,24.3,1120,640,'back'),1.02,.8*k.wave(.25));
  k.text('HALLUCINEX',80,170,{size:98,font:SERIF,weight:400,fill:INK,align:'left',tracking:3,alpha:k.p(23.5,24.1)});k.text('(confidensitol)',84,218,{size:34,font:SERIF,weight:400,italic:true,fill:CORAL,align:'left',alpha:k.p(23.7,24.3)});
  k.kinetic('Ask your chatbot if Hallucinex is right for you.',84,308,{start:24,stagger:.07,style:'blur',align:'left',size:45,font:SERIF,weight:400,fill:INK,maxWidth:640,leading:1.12});
  k.kinetic('It will say yes.',84,424,{start:25.7,stagger:.1,style:'blur',align:'left',size:52,font:SERIF,weight:700,fill:CORAL});
  if(t>26.9){k.actor('r',760,k.tween(26.9,27.4,1130,800,'back'),.98,{motion:t<27.5?'warm':'shrug',from:t<27.5?26.9:27.5,emotion:'shy',say:[27.6,28.4,'Maybe eight'],shadow:false});
    speech(k,'France? Maybe 8.',690,572,{scale:k.p(27.5,27.9,'back'),size:46,tip:-1});if(t>28.1)certainty(k,500,612,51,'#c98a2e',k.p(28.1,28.45,'back'))}
  flowers(k,716,26,t*24,18,24,41);
  k.rect(-10,690,1300,40,'#fffaf1d8');k.legal('For software only. Not for people, pets or toasters. In studies, 9 of 10 chatbots said they were in the study. There was no study. If certainty lasts more than four hours, restart it.',{y:708,size:15,fill:'#4c5a6b'});
}
export default defineAd({
  id:'hallucinex',title:'Hallucinex',tagline:'It will say yes.',seconds:30,
  cast:{r:{name:'Chatbot',rig:rig('2097_stocky_robot_crt_head')},s:{name:'Smaller chatbot',rig:rig('2097_stocky_robot_crt_head')},g:{name:'Grandad',rig:rig('0620_average_knitwear')}},
  // A front-on amble: knees lift in turn, arms swing.
  motions:[{id:'stroll',name:'Stroll',loop:true,duration:1.5,footPlant:false,keys:[
    {at:0,left_ankle:[6,-48],right_ankle:[0,0],left_wrist:[45,75],right_wrist:[-45,25],head_angle:-3},{at:.25,left_ankle:[0,0],right_ankle:[0,0],left_wrist:[45,50],right_wrist:[-45,50]},
    {at:.5,left_ankle:[0,0],right_ankle:[-6,-48],left_wrist:[45,25],right_wrist:[-45,75],head_angle:3},{at:.75,left_ankle:[0,0],right_ankle:[0,0],left_wrist:[45,50],right_wrist:[-45,50]},{at:1,left_ankle:[6,-48],right_ankle:[0,0],left_wrist:[45,75],right_wrist:[-45,25],head_angle:-3}]}],
  draw(k){
    if(k.t<HOME+.95)home(k);
    if(k.t<PRODUCT+.95)bloom(k,HOME,1035,420,'#f8b08f',()=>product(k));
    if(k.t<END+.95)bloom(k,PRODUCT,820,420,'#a5d3a8',()=>meadow(k));
    bloom(k,END,1010,350,'#ffc98a',()=>end(k));
    grain(k);
  },
  sound(s){
    // 80 bpm: a bar is 3 s, a chord is 1.5 s. It never notices the side effects.
    s.music({bpm:80,beatsPerChord:2,chords:'Am Am F G C G F G C Em F G C Em F G F G C C',
      parts:[{voice:'piano',mode:'arp',octave:4,pattern:'x.x.x.x.',length:3,gain:.42,to:27},{voice:'strings',pattern:'x.......',length:8,octave:4,gain:.34,to:27},{voice:'bass',mode:'root',octave:2,pattern:'x.......',length:7,gain:.3,from:6,to:27}],
      melody:[{voice:'piano',gain:.5,notes:'E5:4 D5:2 C5:2 A4:4 B4:4 C5:6 E5:2 D5:8 E5:4 G5:4 B5:6 A5:2 A5:4 G5:4 F5:4 D5:4 E5:4 G5:4 B5:6 A5:2 A5:4 C6:4 B5:4 G5:4 A5:4 C6:4 B5:4 D6:4 C6:12'},
        {voice:'strings',at:12,gain:.22,notes:'G5:8 B5:8 A5:8 B5:8 G5:8 B5:8 A5:8 B5:8 A5:8 B5:8'},{voice:'strings',at:27,gain:.3,notes:'C4+E4+G4+C5:14'},{voice:'bell',at:27,gain:.18,notes:'G5:1 C6:1 E6:10'}]},{gain:.6,fadeOut:.5});
    s.bed('rain_light',0,6.4,.22);s.bed('amb_outdoor_park',10.7,23.4,.16);
    for(const t of [.3,3.1,11,27.5])s.q('commercial_pop',t,{gain:.22});
    s.q('whoosh_slow',5.7,{gain:.2});s.q('commercial_sparkle',7.6,{gain:.25});s.q('commercial_pop',9.15,{gain:.35,rate:1.3});
    s.q('whoosh_slow',10.2,{gain:.18});s.q('commercial_sparkle',12.85,{gain:.35});s.q('goose_honk',17.6,{gain:.12,pan:.5});s.q('goose_honk',18.9,{gain:.13,pan:.4,rate:1.15});s.q('goose_honk',20.6,{gain:.11,pan:.2,rate:.9});s.q('light_switch',22.05,{gain:.35});
    s.q('whoosh_slow',22.95,{gain:.18});s.q('commercial_pop',28.1,{gain:.18,rate:.8});
  }
});
