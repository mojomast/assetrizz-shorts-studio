import {defineAd,rig} from '../kit.mjs';

const CN='Liberation Sans Narrow',TEAL='#7fd6c8',DIM='#3f7f79',RED='#e8372c',PALE='#d9efe9',INK='#04090a';
const TOP=92,BOT=628;
const CUT={summer:3,woman:4.5,nine:6.5,pole:9.5,timer:12.5,booth:14.5,regret:17.5,what:21,black:22.75,title:23.5,date:26,sting:27.5};

// ---------- the traffic light, in all its ambiguity ----------
function light(k,x,y,s=1,{pole=260,lit=0}={}){k.layer({x,y,scale:s},()=>{
  k.rect(-7,70,14,pole,k.lin(-7,0,7,0,'#8fa5a0','#2a3a3a'),{stroke:'#081011',width:2});
  k.rr(-36,-74,72,150,12,k.lin(-36,0,36,0,'#2c4644','#0d1a1b'),{stroke:'#050b0c',width:4});
  k.rr(-30,-68,60,138,9,null,{stroke:'#4b6f6a',width:1.5,alpha:.7});
  [RED,'#c99a3a','#49b392'].forEach((c,i)=>{const cy=-46+i*46;k.circle(0,cy,17,'#081112',{stroke:'#050b0c',width:3});
    k.circle(0,cy,15,i===lit?c:'#1c2f2f');if(i===lit){k.circle(-4,cy-5,5,'#ffffff',{alpha:.55});k.circle(0,cy,44,k.rad(0,cy,44,c+'88',c+'00'))}
    k.ctx.beginPath();k.ctx.arc(0,cy-1,19,Math.PI*1.03,Math.PI*1.97);k.ink(null,{stroke:'#030708',width:6})});
})}
const street=(k,hor=130)=>{k.rect(0,0,200,200,k.lin(0,0,0,hor,'#2c5553','#7ba69c'));k.rect(0,hor,200,200-hor,k.lin(0,hor,0,200,'#1f3333','#122021'))};
function blocks(k,seed,hor=130){for(let i=0;i<5;i++){const h=40+k.rnd(i,seed)*62,x=i*44-10;k.rect(x,hor-h,40,h,i%2?'#1b3535':'#234342');for(let j=0;j<8;j++)k.rect(x+6+(j%2)*16,hor-h+8+(j>>1)*15,9,8,k.rnd(i*9+j,seed)>.72?'#d8c98a':'#122526')}}
function wheel(k,x,y,r){k.circle(x,y,r,null,{stroke:'#0a1415',width:6});for(let i=0;i<6;i++){const a=i*Math.PI/6;k.line([[x-Math.cos(a)*r,y-Math.sin(a)*r],[x+Math.cos(a)*r,y+Math.sin(a)*r]],'#0a141599',1.3)}}
const T={
  light(k){street(k);blocks(k,1);light(k,104,78,.92)},
  corner(k){street(k);blocks(k,2);k.line([[0,30],[200,14]],'#0a1415',2);light(k,-17,78,.92,{pole:0})},
  bike(k){k.rect(0,0,200,200,'#34605b');for(let y=0;y<9;y++)for(let x=-1;x<5;x++)k.rect(x*50+(y%2)*25+2,y*17+2,46,13,'#2a504c');k.rect(0,152,200,48,'#182828');
    wheel(k,56,132,33);wheel(k,146,132,33);const c='#c6e2d8';k.line([[56,132],[84,88],[130,88],[98,134],[56,132]],c,6);k.line([[84,88],[98,134]],c,6);k.line([[146,132],[126,74],[110,70]],c,6);k.line([[82,88],[76,72]],c,5);k.line([[62,70],[90,70]],'#081112',9);k.circle(98,134,8,'#081112')},
  pole(k){street(k,150);blocks(k,4,150);k.rect(97,-5,13,180,k.lin(97,0,110,0,'#9db4ae','#2a3a3a'),{stroke:'#081011',width:2});k.ellipse(104,176,26,7,'#0a1415')},
  thing(k){k.rect(0,0,200,200,k.lin(0,0,0,200,'#1a3032','#426a64'));k.ellipse(100,176,78,12,'#081112aa');k.ctx.beginPath();k.ctx.moveTo(38,172);k.ctx.bezierCurveTo(20,90,58,96,66,56);k.ctx.bezierCurveTo(78,14,122,40,124,66);k.ctx.bezierCurveTo(130,96,176,84,166,172);k.ctx.closePath();k.ink(k.lin(40,40,160,170,'#a7b7a6','#2f3b38'),{stroke:'#0c1718',width:4});
    [[60,172],[96,178],[142,172]].forEach(([x,y],i)=>k.rr(x-9,y-6,18,i===1?10:22,5,'#26312f'));k.ellipse(98,74,15,10,'#0a1213');k.circle(102,73,3,'#dfeee6');k.line([[122,60],[158,30],[150,14]],'#8c9b8c',6);k.rect(74,112,54,6,'#51605a');k.rect(80,126,40,6,'#51605a')},
  bus(k){street(k);k.rr(26,38,148,122,12,'#4f827b',{stroke:'#0a1415',width:4});k.rr(38,62,124,48,6,'#102223');k.line([[50,104],[84,66]],'#ffffff44',9);k.rect(38,46,124,12,'#081112');k.text('NOT IN SERVICE',100,56,{size:10,font:CN,fill:'#d8c98a',small:true,quiet:true});[46,154].forEach(x=>k.circle(x,134,9,'#efe6b8'));k.rect(70,128,60,16,'#132626');[46,136].forEach(x=>k.rr(x,156,22,20,4,'#060c0d'))},
  walk(k){k.rect(0,0,200,200,'#1d3031');for(let i=0;i<6;i++)k.poly([[-20+i*44,200],[4+i*44,200],[54+i*22,60],[42+i*22,60]],'#bcd3ca');k.rect(0,0,200,60,'#2f5552');blocks(k,6,62)},
  stairs(k){k.rect(0,0,200,200,'#13282a');for(let i=0;i<7;i++)k.rect(20+i*13,176-i*25,190,25,i%2?'#4b7a73':'#5d8f86',{stroke:'#0a1415',width:2});k.line([[20,130],[120,-30]],'#0a1415',7)},
  shop(k){k.rect(0,0,200,200,'#23413f');k.rr(26,70,148,104,3,'#0c1a1b');k.rr(36,80,60,94,2,'#d8c98a55');for(let i=0;i<7;i++)k.poly([[18+i*24,40],[42+i*24,40],[44+i*24,74],[14+i*24,74]],i%2?'#a8c9bf':'#2f635e');k.rect(0,174,200,30,'#122021')},
  // ---- regret ----
  gym(k){k.rect(0,0,200,200,'#2a4b49');k.rect(0,160,200,40,'#14282a');k.circle(62,132,28,'#0c1819',{stroke:'#7a9a92',width:4});k.line([[62,132],[100,96],[140,150]],'#9db8b0',8);k.line([[40,164],[160,164]],'#0a1415',9);k.line([[100,96],[96,58]],'#9db8b0',8);k.line([[78,58],[118,52]],'#9db8b0',8);k.line([[136,150],[140,92]],'#9db8b0',8);
    k.poly([[78,48],[128,44],[140,122],[120,118],[114,142],[84,140],[72,112]],'#8d4038',{stroke:'#0a1415',width:3});k.poly([[122,80],[164,78],[172,140],[150,146],[128,138]],'#c9d8c4',{stroke:'#0a1415',width:3});k.line([[134,96],[160,95]],'#7a9a92',4);k.line([[136,110],[162,109]],'#7a9a92',4)},
  texts(k){k.rect(0,0,200,200,'#0c191a');['hey','hey?','nvm','miss u'].forEach((s,i)=>{const w=[56,66,60,86][i];k.rr(184-w,18+i*42,w,32,14,'#4fa798');k.text(s,184-w/2,41+i*42,{size:21,weight:600,fill:'#061011',quiet:true})});k.text('Seen',184,192,{size:13,weight:500,align:'right',fill:'#8fb5ad',quiet:true})},
  guitar(k){k.rect(0,0,200,200,'#20403f');k.layer({x:104,y:112,rot:14},()=>{k.rect(-6,-104,12,90,'#1a1512');k.rr(-10,-120,20,22,4,'#3a2a20');k.circle(0,46,40,'#a8683a',{stroke:'#160e09',width:4});k.circle(0,-4,29,'#a8683a',{stroke:'#160e09',width:4});k.circle(0,30,35,'#a8683a');k.circle(0,12,13,'#160e09');k.rect(-14,52,28,6,'#160e09');for(let i=-2;i<3;i++)k.line([[i*2.2,-100],[i*3,54]],'#e6e0cc',.9)});
    for(let i=0;i<5;i++)k.line([[0,0],[120-i*22,i*30+4]],'#dcebe5aa',1.5);for(let r=1;r<5;r++)k.line(Array.from({length:5},(_,i)=>[(120-i*22)*r/5,(i*30+4)*r/5]),'#dcebe599',1.3)},
  plant(k){k.rect(0,0,200,200,'#315a55');k.rect(0,150,200,50,'#172b2c');k.poly([[68,122],[132,122],[122,176],[78,176]],'#b0583d',{stroke:'#0a1415',width:4});k.rr(62,112,76,18,4,'#c46a4b',{stroke:'#0a1415',width:4});
    [[-1,46],[1,52],[-1,24]].forEach(([d,q],i)=>{k.ctx.beginPath();k.ctx.moveTo(100,114);k.ctx.bezierCurveTo(100,60-i*12,100+d*q,30+i*8,100+d*(q+14),104-i*16);k.ink(null,{stroke:'#6b6a3c',width:5});k.ellipse(100+d*(q+14),112-i*16,9,17,'#8a7a40',{stroke:'#0a1415',width:2.5})})},
  cake(k){k.rect(0,0,200,200,'#122526');k.circle(100,58,90,k.rad(100,58,90,'#e8c46a66','#e8c46a00'));k.rect(0,156,200,44,'#27403e');k.ellipse(100,160,66,11,'#8aa69f');k.rr(52,106,96,52,8,'#e2d6c2',{stroke:'#0a1415',width:4});k.rr(52,106,96,18,8,'#c5695c');k.rect(96,74,8,34,'#d9efe9');k.ellipse(100,64,5,10,'#ffd879');k.text('FOR 1',100,148,{size:20,font:CN,fill:'#7a3a33',quiet:true})},
  tattoo(k){k.rect(0,0,200,200,'#1e3a39');k.poly([[34,-5],[166,-5],[150,205],[52,205]],'#c79a7c',{stroke:'#0a1415',width:4});k.ctx.beginPath();k.ctx.moveTo(100,134);k.ctx.bezierCurveTo(30,84,64,44,100,72);k.ctx.bezierCurveTo(136,44,170,84,100,134);k.ink('#a33b33',{stroke:'#1a2426',width:4});k.poly([[48,86],[152,86],[146,112],[54,112]],'#e4d9b8',{stroke:'#1a2426',width:3});k.text('KEVIN',100,107,{size:22,font:CN,fill:'#1a2426',quiet:true});k.line([[60,102],[142,94]],'#1a2426',5);k.text('dave',100,156,{size:26,font:'Cardo',italic:true,fill:'#1a2426',quiet:true})},
  reply(k){k.rect(0,0,200,200,'#c9dcd6');k.rect(0,0,200,34,'#2c5553');k.text('To: everyone@work',10,23,{size:14,weight:500,align:'left',quiet:true});[60,150,120].forEach((w,i)=>k.rect(14,50+i*17,w+20,7,'#7f9f97'));k.rr(18,120,164,48,8,RED);k.text('REPLY ALL',100,153,{size:27,font:CN,fill:'#fff',quiet:true})},
  her(k){k.rect(0,0,200,200,'#0c1d1e');k.actor('w',100,722,1.8,{motion:'nervous',emotion:'nervous',shadow:false});k.rect(0,0,200,200,'#2f7d7355');k.circle(20,22,6,RED,{alpha:k.t%1<.5?1:.25});k.text('YOU',32,28,{size:16,font:CN,align:'left',quiet:true})}
};
const STREET=['light','corner','bike','pole','thing','bus','walk','shop','stairs'];
const REGRET=['gym','texts','guitar','plant','her','cake','tattoo','reply','pole'];

function tile(k,name,x,y,s,{sel=0,hover=0,show=1,dim=0}={}){
  if(show<=0)return;
  k.layer({x:x+s/2,y:y+s/2,sx:k.mix(.05,1,show),alpha:show},()=>k.layer({x:-s/2,y:-s/2,scale:s/200,clip:[0,0,200,200,3]},()=>{
    T[name](k);for(let i=0;i<50;i++)k.rect(0,i*4,200,1,'#00000022');if(dim)k.rect(0,0,200,200,INK,{alpha:dim});
    if(hover)k.rect(0,0,200,200,'#7fd6c8',{alpha:hover*.18});
  }));
  if(sel>.02){const i=6*sel;k.rect(x+i,y+i,s-2*i,s-2*i,null,{stroke:TEAL,width:5,join:'miter'});k.poly([[x+s-i-s*.27,y+i],[x+s-i,y+i],[x+s-i,y+i+s*.27]],TEAL);k.line([[x+s-i-s*.115,y+i+s*.075],[x+s-i-s*.08,y+i+s*.115],[x+s-i-s*.025,y+i+s*.035]],INK,s*.022)}
}
// The box. A tall instruction slab on the left, nine squares on the right.
function box(k,{names,small,big,sel=()=>0,show=()=>1,hover=()=>0,attempt,red=false,size=46}){
  const s=150,g=7,gx=566,gy=360-(s*3+g*2)/2;
  k.rr(252,gy-14,802,s*3+g*2+28,6,'#081213',{stroke:DIM,width:1.6});
  k.rect(252,gy-14,300,s*3+g*2+28,'#0e2222');k.rect(252,gy-14,6,s*3+g*2+28,red?RED:TEAL);
  // the maker's mark: a square that is watching
  k.rect(284,gy+14,34,34,null,{stroke:TEAL,width:3,join:'miter'});k.ellipse(301,gy+31,11,7,TEAL);k.circle(301+3*k.wave(.3),gy+31,4,INK);
  k.text('HUMANCHECK',330,gy+38,{size:20,font:CN,align:'left',tracking:3,fill:TEAL,small:true});
  k.text(small,284,gy+150,{size:25,font:CN,weight:400,align:'left',fill:'#a9c9c1',tracking:1});
  big.forEach((b,i)=>k.text(b,284,gy+156+size+i*size*1.08,{size,font:CN,align:'left',fill:red?RED:PALE,max:250,tracking:1}));
  if(attempt)k.text(attempt,284,gy+s*3-2,{size:20,font:CN,weight:400,align:'left',fill:'#7ea69d',tracking:2,small:true});
  names.forEach((n,i)=>tile(k,n,gx+(i%3)*(s+g),gy+Math.floor(i/3)*(s+g),s,{sel:sel(i),show:show(i),hover:hover(i)}));
}
const slotX=i=>566+(i%3)*157+75,slotY=i=>128+Math.floor(i/3)*157+75;

function checkbox(k,x,y,s,{tick=0,spin=false,label='I am human',extra='',press=null}={}){
  k.layer({x,y,scale:s},()=>{
    k.rr(-210,-46,420,92,4,'#0b1a1b',{stroke:DIM,width:1.5});k.rect(-210,-46,5,92,TEAL);
    const b=press!=null&&k.t>=press&&k.t<press+.14?.9:1;
    k.layer({x:-158,y:0,scale:b},()=>{k.rect(-23,-23,46,46,'#050c0d',{stroke:PALE,width:3,join:'miter'});
      if(spin)k.arc(0,0,13,k.t*420,k.t*420+250,{stroke:TEAL,width:4});
      if(tick>0)k.trace([[-13,1],[-4,11],[15,-13]],tick,TEAL,7)});
    const w=k.text(label,-112,13,{size:37,font:'Inter',weight:500,align:'left',fill:PALE});
    if(extra)k.text(extra,-112+w+4,13,{size:37,weight:600,align:'left',fill:RED,quiet:true});
  });
}
const card=(k,str,at,end,o={})=>{const u=(k.t-at)/(end-at);k.layer({x:640,y:360,scale:1+u*.07},()=>k.text(str,0,o.dy??30,{size:o.size??92,font:CN,weight:o.weight??400,tracking:(o.tracking??26)+u*8,fill:o.fill??PALE,alpha:k.p(at,at+.35),shadow:[0,0,22,'#7fd6c866'],max:1130}))};

function film(k){                                                                    // dust, grain, vignette, bars
  for(let i=0;i<34;i++){const v=8+k.rnd(i)*22,x=(k.rnd(i,1)*1400+k.t*v*(i%2?1:-1)+1400)%1400-60,y=(k.rnd(i,2)*640+k.t*v*.5)%640+60,r=1+k.rnd(i,3)*(i%9?2:9);k.circle(x,y,r,r>4?k.rad(x,y,r,'#a9e5da2a','#a9e5da00'):'#bfe9e0',{alpha:r>4?1:.1+.25*Math.abs(k.wave(.13,k.rnd(i,4)))})}
  k.vignette(.5);
  const f=Math.floor(k.t*15);for(let i=0;i<260;i++)k.rect(k.rnd(i,f%97)*1280,k.rnd(i,f%89+100)*720,2,2,i%2?'#ffffff16':'#00000040');
  k.rect(-80,-80,1440,TOP+80,'#000');k.rect(-80,BOT,1440,200,'#000');
}
const teal=(k,side=1)=>k.layer({blend:'multiply'},()=>k.bg(side>0?k.lin(120,0,1080,0,'#0b2222','#3f8f86','#c4fff2'):k.lin(120,0,1080,0,'#c4fff2','#3f8f86','#0b2222')));

function opening(k){
  k.bg(k.rad(640,380,700,'#0d2526','#030707'));
  k.cam({zoom:1.02+k.t*.035},()=>{
    const no=k.t>1.75;
    checkbox(k,640,330,2,{spin:k.t>1.05&&k.t<1.7,press:.95});
    if(no)k.kinetic('ARE YOU SURE?',640,520,{start:1.75,by:'char',stagger:.022,style:'fade',dur:.12,size:58,font:CN,weight:700,tracking:16,fill:RED});
    const [x,y]=k.keys([[0,[930,590]],[.85,[330,338]],[1.75,[330,338]],[2.5,[356,372]]]);k.cursor(x,y,{press:.95,scale:2});
  });
}
function summer(k){                                                                  // a traffic light, alone, in fog
  const u=k.t-CUT.summer;k.bg(k.lin(0,90,0,630,'#071314','#17383a'));
  k.cam({zoom:1.05+u*.06},()=>{for(let i=0;i<9;i++){const h=90+k.rnd(i,8)*190;k.rect(i*150-40,630-h,130,h+60,'#0a1b1c')}
    light(k,1010,300,1.75,{pole:300});k.circle(1010,220,300,k.rad(1010,220,300,'#e8372c55','#e8372c00'));
    for(let i=0;i<4;i++)k.ellipse(200+i*330+u*40*(i%2?1:-1),560,360,70,k.rad(200+i*330,560,360,'#5fa39a2a','#5fa39a00'))});
  k.layer({x:480,y:384,scale:1+u*.05},()=>k.text('THIS SUMMER',0,0,{size:98,font:CN,weight:400,tracking:22+u*7,fill:PALE,alpha:k.p(CUT.summer,CUT.summer+.3),max:800}));
}
function woman(k){
  const u=k.t-CUT.woman;k.bg(k.lin(0,0,1280,0,'#020606','#0c2324'));
  k.cam({x:640+u*14,zoom:1.02+u*.05},()=>{k.actor('w',890,1330,3,{motion:'deadpan',emotion:'nervous',shadow:false});teal(k);
    k.layer({blend:'screen',alpha:.5+.08*k.wave(1.6)},()=>k.bg(k.rad(1280,470,620,'#1f6e66','#00000000')))});
  k.layer({x:352,y:396,scale:1+u*.05},()=>k.text('ONE WOMAN',0,0,{size:104,font:CN,weight:400,tracking:16+u*5,alpha:k.p(CUT.woman,CUT.woman+.3),fill:PALE,max:570}));
}
function nine(k){
  const a=CUT.nine,u=k.t-a;k.bg(k.rad(760,360,760,'#0e2a2b','#020606'));
  const [cx,cy]=k.keys([[a+.9,[1130,560]],[a+1.35,[slotX(0),slotY(0)]],[a+1.75,[slotX(0),slotY(0)]],[a+2.2,[slotX(1)-34,slotY(1)+20]],[a+3,[slotX(1)-28,slotY(1)+24]]]);
  k.cam({x:640+u*10,y:360,zoom:1+u*.03},()=>{
    box(k,{names:STREET,small:'Select all with',big:['TRAFFIC','LIGHTS'],size:58,attempt:'ATTEMPT 41',show:i=>k.p(a+.06+i*.09,a+.34+i*.09),sel:i=>i===0?k.p(a+1.45,a+1.62,'back'):0,hover:i=>i===1&&u>2.1?1:0});
    if(u>.9)k.cursor(cx+(u>2.2?3*k.wave(7):0),cy,{press:a+1.45});
  });
  // the title type stands over the first second of the reveal, then clears out of the way
}
function pole(k){
  const a=CUT.pole,u=k.t-a;k.bg('#020606');
  const pan=k.keys([[a,0],[a+.5,0],[a+1.6,1]]);
  k.cam({x:640,y:360,zoom:1+u*.03},()=>{
    k.layer({x:120,y:k.mix(60,-330,pan)},()=>{                                     // two neighbouring tiles, huge
      const sky=k.lin(0,-60,0,900,'#24494a','#6f9b92');
      k.layer({clip:[0,-60,520,560]},()=>{k.rect(0,-60,520,560,sky);light(k,270,280,2.6,{pole:260})});
      k.rect(0,-60,520,560,null,{stroke:TEAL,width:12,join:'miter'});k.poly([[394,-60],[520,-60],[520,66]],TEAL);
      k.layer({clip:[0,520,520,620]},()=>{k.rect(0,520,520,620,sky);for(let i=0;i<4;i++)k.rect(i*150-40,760-k.rnd(i,5)*120,128,500,'#1d3a3a');k.rect(252,500,37,560,k.lin(252,0,289,0,'#a9c1ba','#26393a'),{stroke:'#081011',width:5})});
      k.rect(0,520,520,620,null,{stroke:u>1.7?RED:'#3f7f79',width:3,alpha:u>1.7?.55+.4*k.wave(1):1});
    });
    k.layer({blend:'multiply'},()=>k.bg(k.lin(0,0,900,0,'#5fa79d','#ffffff')));
    if(u>.8){const [x,y]=k.keys([[a+.8,[600,560]],[a+1.6,[424,400]],[a+2.05,[402,384]],[a+2.35,[470,440]],[a+3,[416,394]]]);k.cursor(x+4*k.wave(8),y+3*k.wave(6.3),{scale:2.2})}
  });
  const s={font:CN,weight:400,align:'left',tracking:10,fill:PALE};
  k.text('DOES THE',716,276,{...s,size:62,alpha:k.p(a+.25,a+.6)});
  k.layer({x:712,y:400,scale:1+u*.02},()=>k.text('POLE',0,0,{...s,size:142,weight:700,alpha:k.p(a+.45,a+.8),fill:u>1.7?RED:PALE}));
  k.text('COUNT?',716,480,{...s,size:62,alpha:k.p(a+.65,a+1)});
}
function timer(k){
  const a=CUT.timer,u=k.t-a,n=[9,8,7,4,2][Math.min(4,Math.floor(u/.4))],j=(u%.4)/.4;
  k.bg('#070304');
  k.cam({zoom:1.03+u*.04,shake:u>1.2?2:0},()=>{
    k.actor('w',330,1500,3.4,{motion:'nervous',emotion:'nervous',shadow:false});
    k.layer({blend:'multiply'},()=>k.bg(k.lin(60,0,900,0,'#1a1010','#b0554a','#ff8a78')));
    const y=262+u*52;k.ctx.beginPath();k.ctx.moveTo(377,y-17);k.ctx.bezierCurveTo(383,y-6,387,y+8,377,y+8);k.ctx.bezierCurveTo(367,y+8,371,y-6,377,y-17);k.ink('#ffc9c0');
    k.text('0:0'+n,900,462,{size:310,font:CN,tracking:-4,fill:RED,scale:1+.05*(1-k.ease.out(k.clamp(j*2))),shadow:[0,0,30,'#e8372c88']});
  });
  k.text('TILES EXPIRE IN',905,190,{size:40,font:CN,weight:400,tracking:12,fill:'#ffc9c0'});
  k.rect(650,500,510,6,'#3a1512');k.rect(650,500,510*(1-u/2),6,RED);
}
function booth(k){
  const a=CUT.booth,u=k.t-a,ok=u>.95;k.bg('#050d0e');
  k.cam({x:640,y:360,zoom:1+u*.025},()=>{
    k.rect(0,560,1280,120,'#0a1718');
    const room=(x,on,c,fn)=>k.layer({clip:[x,150,470,430]},()=>{k.rect(x,150,470,430,k.lin(0,150,0,580,'#17393a','#0a1a1b'));for(let i=1;i<6;i++)k.rect(x+i*78,150,2,430,'#0a1a1b');k.poly([[x+150,150],[x+320,150],[x+470,580],[x,580]],c+(on?'2e':'20'));fn()});
    room(130,0,RED,()=>{k.actor('w',365,740,1.22,{motion:ok?'deadpan':'hold-low',from:ok?a+.95:a,emotion:'exhausted',gaze:ok?'r':'camera',shadow:false});k.layer({blend:'multiply'},()=>k.rect(130,150,470,430,'#8fbdb3'))});
    const rx=k.keys([[a,1420],[a+.7,915],[a+1.9,915],[a+2.75,1300]],'inOut'),mov=u<.7||u>1.9;
    room(680,1,TEAL,()=>{k.actor('r',rx,740-(mov?Math.abs(k.wave(1.4))*12:0),1.22,{motion:mov?'step':ok?'salute':'deadpan',from:mov?a:a+.95,emotion:'confident',gaze:'camera',flip:u<.7,shadow:false});k.layer({blend:'multiply'},()=>k.rect(680,150,470,430,'#b5e0d6'))});
    // desks with the backs of two terminals
    [[365,RED],[915,TEAL]].forEach(([x,c],i)=>{k.rect(x-235,520,470,70,k.lin(0,520,0,590,'#2b4f4c','#122526'),{stroke:'#030707',width:3});k.rr(x-74,456,148,70,6,'#0d1c1d',{stroke:'#35605b',width:3});k.rect(x-30,484,60,14,'#081213');k.circle(x+56,510,4,c)});
    k.rect(600,120,80,480,k.lin(600,0,680,0,'#173030','#0a1718'));
    // verdict lamps
    k.rr(170,112,390,62,5,'#0a0505',{stroke:RED,width:3});k.text('ATTEMPT '+(41+Math.floor(u/1)),365,157,{size:42,font:CN,tracking:6,fill:RED,quiet:true});
    k.rr(720,112,390,62,5,ok?TEAL:'#071314',{stroke:TEAL,width:3});k.text(ok?'WELCOME, HUMAN':'NEXT',915,156,{size:38,font:CN,tracking:4,fill:ok?INK:TEAL,quiet:!ok});
    if(ok)k.ring(915,143,a+.95,{color:TEAL,r:300,width:8});
  });
}
function regret(k){
  const a=CUT.regret,u=k.t-a,push=k.p(a+1.9,a+3.5,'inOut');k.bg(k.rad(760,360,760,'#1b1f20','#020606'));
  const order=[1,7,0,6,3,2,5,8,4],at=i=>a+1.25+order.indexOf(i)*.14+(i===4?.45:0);
  k.cam({x:k.mix(640,slotX(4),push),y:360,zoom:k.mix(1,2.55,push)},()=>
    box(k,{names:REGRET,small:'Select all with',big:['REGRET'],size:74,red:true,attempt:'ATTEMPT 44',show:i=>k.p(a+.05+i*.05,a+.3+i*.05),sel:i=>k.p(at(i),at(i)+.16,'back')}));
}
function what(k){                                                                    // accelerating cuts under the riser
  const a=CUT.what,u=k.t-a;k.bg('#020606');
  if(u<.95){k.cam({x:640,y:360,zoom:1+u*.08},()=>k.layer({x:120,y:30,scale:3.3},()=>k.layer({clip:[0,0,200,200]},()=>T.thing(k))));k.layer({blend:'multiply'},()=>k.bg(k.lin(0,0,0,720,'#ffffff','#5d8a85')));['WHAT','IS IT'].forEach((w,i)=>k.text(w,850,350+i*110,{size:112,font:CN,tracking:10,align:'left',fill:RED}))}
  else if(u<1.4){k.cam({zoom:1+(u-.95)*.3},()=>{k.actor('w',640,2330,5.6,{motion:'deadpan',emotion:'nervous',shadow:false});teal(k,-1);k.layer({blend:'screen'},()=>k.bg(k.rad(380,330,420,'#2c8a7f66','#00000000')))})}
  else {const v=(u-1.4)/.35;k.cam({zoom:1+v*.6},()=>{for(let i=0;i<9;i++)k.layer({x:640+(i%3-1)*(190+v*260),y:360+(Math.floor(i/3)-1)*(190+v*200),rot:(k.rnd(i)-.5)*v*70},()=>tile(k,STREET[(i*4+3)%9],-88,-88,176,{dim:v*.4}))})}
}
function title(k){
  const a=CUT.title,u=k.t-a,str='SELECT ALL SQUARES',o={size:108,font:CN,weight:700},tr=8;
  k.bg(k.rad(640,360,720,'#0f2c2d','#020505'));
  k.cam({zoom:1+u*.022},()=>{
    for(let i=0;i<9;i++)k.rect(640+(i%3-1.5)*430+6,360+(Math.floor(i/3)-1.5)*182+4,418,174,'#7fd6c80a',{stroke:'#7fd6c822',width:2,join:'miter'});
    let x=640-(k.measure(str,o)+tr*(str.length-1))/2;const total=x;
    [...str].forEach((c,i)=>{const w=k.measure(c,o),n=[7,12].indexOf(i);
      if(n>=0){const q=k.p(a+.75+n*.28,a+.95+n*.28,'back');if(q>0){const s=(w+12),h=112;k.rect(x-6,367-h/2+(1-q)*20,s,h,'#7fd6c826',{stroke:TEAL,width:4,join:'miter',alpha:q});k.poly([[x-6+s-22,311],[x-6+s,311],[x-6+s,333]],TEAL,{alpha:q})}}
      k.text(c,x,406,{...o,align:'left',fill:PALE,quiet:true,shadow:[0,0,26,'#7fd6c855'],scale:1});x+=w+tr});
    k.text(str,640,406,{...o,tracking:tr,fill:'#ffffff01'});
    k.text('IF YOU CAN READ THIS, IT PROVES NOTHING',640,496,{size:32,font:CN,weight:400,tracking:9,fill:TEAL,alpha:k.p(a+.15,a+.5)});
  });
  const f=1-k.clamp(u/.5);if(f>0)k.bg(`rgba(190,240,228,${(f*.5).toFixed(3)})`);
}
function date(k){
  card(k,'IN CINEMAS FRIDAY',CUT.date,CUT.sting,{size:82,dy:-10,tracking:18,weight:700});
  k.text('SELECT ALL FRIDAYS',640,430,{size:34,font:CN,weight:400,tracking:12,fill:RED,alpha:k.p(CUT.date+.15,CUT.date+.4)});
}
function sting(k){
  const a=CUT.sting,u=k.t-a;k.bg(k.rad(640,360,700,'#0b2021','#020505'));
  k.cam({zoom:1+u*.05},()=>checkbox(k,640,360,2.1,{tick:1-k.p(a+1,a+1.32,'inOut'),extra:u>1.75?'?':''}));
}

export default defineAd({
  id:'select-all-squares',title:'Select All Squares',tagline:'If you can read this, it proves nothing.',seconds:30,
  cast:{w:{name:'One Woman',rig:rig('0662_average_loungewear')},r:{name:'Next Booth',rig:rig('2097_stocky_robot_crt_head')}},
  draw(k){
    const seq=[[0,opening],[CUT.summer,summer],[CUT.woman,woman],[CUT.nine,nine],[CUT.pole,pole],[CUT.timer,timer],[CUT.booth,booth],[CUT.regret,regret],[CUT.what,what],[CUT.black,null],[CUT.title,title],[CUT.date,date],[CUT.sting,sting]];
    k.bg('#000');
    for(let i=0;i<seq.length;i++){const from=seq[i][0],to=seq[i+1]?.[0]??30;if(!k.on(from,to)||!seq[i][1])continue;
      seq[i][1](k);const cut=i===0||i>8?0:.13;if(cut&&k.t>to-cut)k.bg('#000')}
    if(k.on(CUT.black,CUT.title)){k.rect(-80,-80,1440,900,'#000');return}
    film(k);
    if(k.on(CUT.nine,CUT.pole))k.text('NINE SQUARES',640,682,{size:40,font:CN,weight:400,tracking:24,fill:PALE,alpha:k.p(CUT.nine+.1,CUT.nine+.5)});
    if(k.on(CUT.date,CUT.sting))k.legal('A TRY AGAIN PICTURE · DIRECTED BY A HUMAN (PENDING) · TRAFFIC LIGHT CORNERS BY THE SECOND UNIT · THE THING IN TILE FIVE APPEARS AS ITSELF · CONTAINS MILD PERIL, STRONG CROSSWALKS',{y:680,size:16,maxWidth:900,fill:'#8fb5adcc'});
  },
  sound(s){
    s.music({bpm:60,chords:'Dm Dm Bb Dm',beatsPerChord:4,drums:{boom:'x...-...'},drumGain:.5,
      parts:[{voice:'pad',pattern:'x...............',octave:2,length:16,gain:.5},{voice:'sub',mode:'root',octave:1,pattern:'x.x.x.x.',length:1,gain:.55},{voice:'strings',pattern:'x...............',octave:3,length:15,gain:.22,from:9},{voice:'acid',mode:'root',octave:2,pattern:'xxxx',gain:.16,from:12.4}]},{from:0,to:22.7,gain:.55,fadeIn:.3,fadeOut:.04});
    for(const c of [CUT.summer,CUT.woman,CUT.nine,CUT.pole,CUT.timer,CUT.regret])s.q('impact_boom',c,{gain:.6,rate:.8});
    s.q('light_switch',.95,{gain:.8});s.q('gameshow_wrong',1.75,{gain:.3,rate:.6});
    for(let i=0;i<9;i++)s.q('camera_click',CUT.nine+.08+i*.09,{gain:.22,rate:.8});
    s.q('light_switch',CUT.nine+1.45,{gain:.7});s.q('reverse_swell',CUT.pole-1.5,{gain:.3});s.q('sub_drop',CUT.pole+1.6,{gain:.4});s.q('hull_groan',CUT.pole+.3,{gain:.22,rate:.7});
    for(let i=0;i<5;i++)s.q('gameshow_timer',CUT.timer+i*.4,{gain:.35,rate:.8,to:CUT.timer+i*.4+.3});
    s.q('microwave_ding',CUT.booth+.95,{gain:.75});for(const x of [.1,.4,2,2.3])s.q('footstep_metal',CUT.booth+x,{gain:.4,pan:.4});
    for(let i=0;i<8;i++)s.q('light_switch',CUT.regret+1.25+i*.14,{gain:.4,rate:.8});s.q('music_suspense_stab',CUT.regret+2.82,{gain:.5,to:CUT.what});
    s.q('riser_long',18.72,{gain:.6,to:22.72});for(const c of [21,21.95,22.4])s.q('impact_thud',c,{gain:.7,rate:.7});
    s.q('impact_boom',CUT.title,{gain:1,rate:.6});s.q('impact_metal_clang',CUT.title,{gain:.3,rate:.5});
    s.q('light_switch',CUT.title+.75,{gain:.45});s.q('light_switch',CUT.title+1.03,{gain:.45});
    s.music({bpm:60,chords:'Dm',parts:[{voice:'choir',pattern:'x...............',octave:3,length:12,gain:.3},{voice:'sub',mode:'root',octave:1,pattern:'x...............',length:12,gain:.5}]},{from:CUT.title,to:CUT.sting+.9,gain:.5,fadeOut:.7});
    s.q('impact_boom',CUT.date,{gain:.5,rate:.8});
    s.bed('sub_hull_hum',CUT.sting,30,.16);s.q('light_switch',CUT.sting+1.02,{gain:1});s.q('sonar_ping',CUT.sting+1.75,{gain:.45,rate:.7,to:30,fadeOut:.4});
  }
});
