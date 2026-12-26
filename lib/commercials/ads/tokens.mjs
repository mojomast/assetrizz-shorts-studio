import {defineAd,rig} from '../kit.mjs';
// A perfume film in black, white and one gold text cursor, which is also the bottle's stopper.
const SERIF={font:'Noto Serif CJK JP',weight:200},GOLD='#e0ad35',INK='#0b0b0c',PAPER='#f1f0ed',TAU=Math.PI*2;
const PROSE='certainly great question as a large language model i cannot leather bergamot it is important to note that delve ';
// Everything after the sentence is cut off is frozen.
const CUT=13.7;
const LEATHER=[[7.1,'Notes of leather,'],[7.85,'bergamot,'],[8.35,'and leather,'],[8.95,'and leather,'],[9.45,'and leather,'],[9.85,'and leather,']];
const BARS=[4,1,6,2,5,0,3].map((row,i)=>({row,at:10.1+i*.125}));

// Folded cloth woven from letters: the slope of the wave sets each letter's angle and brightness.
function silk(k,{t=k.t,y=0,rows=24,gap=32,size=26,amp=46,speed=.16,alpha=1,dark=false,seed=0,x0=-40,x1=1320}={}){
  const c=k.ctx,step=size*.74;c.save();c.font=`300 ${size}px "Noto Serif CJK JP"`;c.textBaseline='alphabetic';c.fillStyle=dark?'#000':'#fff';const base=c.globalAlpha;
  for(let r=0;r<rows;r++)for(let i=0,x=x0-((t*26+r*9)%step);x<x1;x+=step,i++){
    const n=i+Math.floor((t*26+r*9)/step),ch=PROSE[(n+r*17)%PROSE.length];if(ch===' ')continue;
    const p=x*.0052+r*.21+seed+t*speed*TAU+Math.sin(x*.0023+r*.13-t*.5)*1.6,s=Math.cos(p),q=Math.max(0,s*.5+.5)**3.2;
    const a=alpha*(.05+.95*q);if(a<.03)continue;
    c.globalAlpha=base*a;c.save();c.translate(x,y+r*gap+Math.sin(p)*amp);c.rotate(s*.32);c.scale(1,.55+.45*Math.abs(Math.sin(p*.5+.6)));c.fillText(ch,0,0);c.restore();
  }
  c.restore();
}
// The same letters lying flat as water, with rings spreading from (cx, cy).
function water(k,cx,cy,horizon,{t=k.t,alpha=1}={}){
  const c=k.ctx,base=c.globalAlpha;c.save();c.fillStyle='#fff';c.textAlign='center';
  for(let r=0;r<17;r++){const d=(r+1)/17,y=horizon+(760-horizon)*d**1.7,size=7+34*d,step=size*.9;c.font=`300 ${size}px "Noto Serif CJK JP"`;
    for(let x=640-Math.ceil(700/step)*step,i=0;x<1320;x+=step,i++){const ch=PROSE[(i*3+r*13)%PROSE.length];if(ch===' ')continue;
      const dist=Math.hypot((x-cx)*(1.5-d*.7),(y-cy)*4.2),v=Math.sin(dist*.026-t*4.4),a=alpha*(.05+.85*Math.max(0,v)**2.4*Math.exp(-dist/900));if(a<.03)continue;
      c.globalAlpha=base*a;c.save();c.translate(x,y-v*5*d);c.scale(1,.5);c.fillText(ch,0,0);c.restore()}}
  c.restore();
}
// Take the colour out of whatever is already painted, so that only gold drawn later is gold.
const mono=k=>k.layer({blend:'saturation'},()=>k.bg('#808080'));
function cursorBar(k,x,y,w,h,on,{ghost='#ffffff66'}={}){
  if(!on){k.rr(x-w/2,y-h,w,h,3,'#ffffff10',{stroke:ghost,width:1.6});return}
  k.circle(x,y-h/2,h*1.15,k.rad(x,y-h/2,h*1.15,[0,'rgba(224,173,53,.38)'],[1,'rgba(224,173,53,0)']));
  k.rr(x-w/2,y-h,w,h,3,k.lin(x-w/2,0,x+w/2,0,[0,'#8a5f12'],[.22,'#f7dc8c'],[.45,GOLD],[.8,'#b27c1b'],[1,'#f0c65c']));
  k.rect(x-w*.27,y-h+5,w*.09,h-10,'#fff6d8',{alpha:.85});
}
const blink=t=>(t%.75)<.5;
// Round cut-crystal flacon, centre at (x,y), radius 150 at scale 1.
function bottle(k,x,y,scale,{rot=0,light=false,t=k.t,on=blink(t),label=true}={}){
  const c=k.ctx;k.layer({x,y,scale,rot},()=>{
    // foot, neck and collar
    k.poly([[-74,136],[74,136],[92,172],[-92,172]],k.lin(-92,0,92,0,[0,'#3c3d40'],[.2,'#f4f4f4'],[.42,'#77787b'],[.62,'#e9e9e9'],[.8,'#54555a'],[1,'#c9c9cb']),{stroke:light?'#17181a':'#ffffff',width:1.6});
    k.rr(-26,-180,52,40,4,k.lin(-26,0,26,0,[0,'#4a4b4e'],[.3,'#ffffff'],[.55,'#8a8b8e'],[1,'#2b2c2e']));
    k.circle(0,0,150,k.rad(-40,-50,230,[0,'#fbfbfb'],[.55,'#9b9ca0'],[1,'#2a2b2e']));
    // facets: light slides round the rim
    for(let i=0;i<36;i++){const a=i/36*TAU,b=(i+1)/36*TAU,m=(a+b)/2,v=.5+.5*Math.sin(a*5+(i%2)*2.3+t*.9),d=.5+.5*Math.cos(a+2.2);
      c.beginPath();c.moveTo(Math.cos(a)*112,Math.sin(a)*112);c.lineTo(Math.cos(m)*129,Math.sin(m)*129);c.lineTo(Math.cos(a)*148,Math.sin(a)*148);c.arc(0,0,148,a,b);c.lineTo(Math.cos(m)*129,Math.sin(m)*129);c.lineTo(Math.cos(b)*112,Math.sin(b)*112);c.closePath();
      const g=Math.round(22+225*v*(.35+.65*d));k.ink(`rgb(${g},${g},${g+2})`,{alpha:.92});
      c.beginPath();c.moveTo(Math.cos(a)*112,Math.sin(a)*112);c.lineTo(Math.cos(m)*129,Math.sin(m)*129);c.lineTo(Math.cos(b)*112,Math.sin(b)*112);c.closePath();const h=Math.round(40+200*(1-v)*d);k.ink(`rgb(${h},${h},${h+2})`)}
    k.circle(0,0,150,null,{stroke:light?'#121214':'#ffffff',width:2.4});
    // the liquid, with loose letters in it
    k.layer({clip:q=>q.arc(0,0,112,0,TAU)},()=>{
      k.rect(-112,-112,224,224,k.lin(0,-112,0,112,'#dcdcdd','#8f9093'));
      c.beginPath();c.moveTo(-120,120);for(let q=-120;q<=120;q+=8)c.lineTo(q,-58+Math.sin(q*.03+t*2.2)*5+rot*q*.004);c.lineTo(120,120);c.closePath();k.ink(k.lin(-80,-60,90,112,[0,'#38393d'],[.5,'#101012'],[1,'#2c2d30']));
      for(let i=0;i<22;i++){const u=(k.rnd(i)+t*(.05+.05*k.rnd(i,1)))%1,px=(k.rnd(i,2)-.5)*190+Math.sin(t+i)*8;k.text(PROSE[(i*7)%PROSE.length],px,112-u*165,{...SERIF,size:13+10*k.rnd(i,3),fill:'#ffffff',alpha:.42*Math.sin(u*Math.PI),rot:Math.sin(t*.8+i)*40,quiet:true})}
    });
    k.circle(0,0,112,null,{stroke:'#ffffff',width:1.8,alpha:.8});
    if(label){k.text('TOKENS',0,16,{...SERIF,weight:400,size:40,tracking:4,fill:'#ffffff',quiet:true});k.line([[-44,32],[44,32]],'#ffffff',1.2);k.text('eau de prompt',0,54,{...SERIF,weight:400,size:17,tracking:1.5,fill:'#ffffff',quiet:true})}
    // reflections
    c.beginPath();c.arc(0,0,103,2.7,4.25);c.arc(14,12,103,4.1,2.85,true);c.closePath();k.ink('#ffffff',{alpha:.55});
    c.beginPath();c.arc(0,0,101,.35,1.1);k.ink(null,{stroke:'#ffffff',width:4,alpha:.35});
    k.star(-104,-104,16+8*Math.sin(t*3),'#ffffff',{points:4,inner:.16});
    cursorBar(k,0,-184,44,104,on,{ghost:light?'#00000055':'#ffffff77'});
  });
}
// Loose hair and a scarf in a wind that never explains itself.
function strands(k,x,y,s,n,{len=430,tone=[90,235],lift=0,spread=1}={}){
  const c=k.ctx;for(let i=0;i<n;i++){const u=i/(n-1),lock=Math.floor(u*7),a=k.rnd(i,4),b=k.rnd(lock,8),L=len*(.5+.35*b+.25*a)*s,w=q=>Math.sin(k.t*2.7-q*3.2+lock*.55+a*.35)*(16+46*q)*s*q;
    const y0=y+(u-.46)*176*s,x0=x-Math.sin(u*Math.PI)*62*s,tip=(b-.5)*120*s*spread+(u-.5)*70*s,g=Math.round(k.mix(tone[0],tone[1],k.rnd(i,6)));
    c.beginPath();c.moveTo(x0+(-34+70*Math.sin(u*Math.PI))*s,y0-6);c.bezierCurveTo(x0-L*.3,y0-20*s+w(.3)-lift*.3,x0-L*.62,y0+tip*.35+w(.62)-lift*.75,x0-L,y0+tip+w(1)-lift);
    k.ink(null,{stroke:k.lin(x0,0,x0-L,0,[0,`rgb(${g},${g},${g})`],[.55,`rgba(${g},${g},${g},.85)`],[1,`rgba(${g},${g},${g},0)`]),width:(.7+1.5*k.rnd(i,5))*s})}
}
function scarf(k,x,y,dir,{len=900,rows=9,s=1,fill='#0b0b0c'}={}){
  const c=k.ctx,mid=q=>y-q*150*s+Math.sin(k.t*2.6-q*6)*70*q*s,half=q=>(20+74*q+18*Math.sin(k.t*2-q*9))*s,N=30;
  c.beginPath();for(let i=0;i<=N;i++){const q=i/N;c.lineTo(x+dir*q*len*.62,mid(q*.62)-half(q*.62)*(1-q**6*.9))}for(let i=N;i>=0;i--){const q=i/N;c.lineTo(x+dir*q*len*.62,mid(q*.62)+half(q*.62)*(1-q**6*.9))}c.closePath();
  k.ink(k.lin(x,y,x+dir*len*.62,y,[0,fill],[.25,'#4a4b4e'],[.42,fill],[.66,'#5c5d61'],[.85,fill],[1,fill+'00']));
  c.save();c.fillStyle=fill;for(let r=0;r<rows;r++)for(let i=0;i<34;i++){const q=.42+((i/34+k.t*.12+r*.013)%1)*.78,v=(r/(rows-1)-.5)*2,o=k.clamp((q-.42)*5)*k.clamp((1.2-q)*2.4);if(o<.03)continue;c.save();c.globalAlpha*=o;c.translate(x+dir*q*len,mid(q)+half(q)*v*(1+q*.5));c.rotate(Math.sin(q*9+r+k.t)*.6*q);c.font=`400 ${20*s}px "Noto Serif CJK JP"`;c.fillText(PROSE[(i*5+r*11)%PROSE.length],0,0);c.restore()}c.restore();
}

function shotModel(k){
  const z=k.tween(0,3,1,1.09,'linear');k.bg(k.lin(0,0,1280,720,'#050506','#26272a'));silk(k,{alpha:.8,y:-10,amp:64,size:30,gap:36});
  k.cam({x:640+k.t*14,y:360,zoom:z},()=>{
    k.kinetic('large',-34,520,{...SERIF,size:560,align:'left',start:.45,style:'blur',dur:.6,fill:'#ffffff',maxWidth:3000,tracking:-18});
    const x=k.tween(0,1.4,1010,950,'out');strands(k,x-30,330,1.5,230,{len:430,lift:50});
    k.actor('model',x,1560,3.55,{motion:'deadpan',emotion:k.t<1.7?'deadpan':'suspicious',gaze:k.t<1.7?'down':'camera',rot:k.tween(1.2,2.2,-3.5,1,'inOut'),amplitude:.6,shadow:false});
  });
  mono(k);k.rect(0,0,1280,720,k.lin(0,0,1280,0,[0,'#00000000'],[.72,'#00000000'],[1,'#000000d0']));k.rect(0,540,1280,180,k.lin(0,540,0,720,'#00000000','#000000d0'));
  k.kinetic('As a',74,150,{...SERIF,size:78,align:'left',start:.1,style:'blur',dur:.4,fill:'#ffffff'});
  const s={...SERIF,size:78,weight:300};k.kinetic('language model...',74,650,{...s,align:'left',start:1.0,stagger:.2,style:'blur',dur:.4,fill:'#ffffff'});
  if(k.t>1.3)cursorBar(k,74+k.measure('language model...',s)+30,664,15,74,blink(k.t));
}
function shotSmell(k){
  const u=k.t-3;k.bg(PAPER);k.layer({alpha:.16},()=>silk(k,{dark:true,amp:70,seed:2}));
  k.cam({x:640-u*22,zoom:1.02+u*.02},()=>{
    k.kinetic('smell.',-30,628,{...SERIF,size:404,align:'left',start:3.3,style:'blur',dur:.4,fill:INK,maxWidth:3000,tracking:-14});
    const x=1122-u*12;scarf(k,x-20,322,-1,{len:1150});
    k.layer({},()=>k.actor('model',x,985,2.15,{motion:'arms-folded',from:2.6,emotion:u<.75?'deadpan':'exhausted',gaze:u<.75?'right':'down',shadow:false,rot:k.tween(3,4.5,2,-2,'inOut')}));
    // wrapped neck of the scarf
    [[0,336,64,27,4],[3,316,56,22,-7]].forEach(([dx,y,rx,ry,r])=>k.layer({x:x+dx-u*3,y,rot:r},()=>{k.ctx.beginPath();k.ctx.moveTo(-rx,-10);k.ctx.bezierCurveTo(-rx*.5,ry*.5,rx*.5,ry*.5,rx,-12);k.ctx.bezierCurveTo(rx*1.16,ry*.9,rx*.4,ry*1.5,0,ry*1.45);k.ctx.bezierCurveTo(-rx*.5,ry*1.5,-rx*1.16,ry*.8,-rx,-10);k.ink(k.lin(-rx,0,rx,0,[0,'#0b0b0c'],[.3,'#66676b'],[.55,'#1a1a1c'],[.8,'#515256'],[1,'#0b0b0c']),{stroke:'#000',width:1})}));
  });
  mono(k);
  k.kinetic('I cannot',74,150,{...SERIF,weight:300,size:88,stroke:PAPER,width:18,align:'left',start:3.05,stagger:.12,style:'blur',dur:.3,fill:INK});
  cursorBar(k,74+k.measure('I cannot',{...SERIF,weight:300,size:88})+34,166,15,80,blink(k.t),{ghost:'#00000040'});
}
function shotPredict(k){
  const u=k.t-4.5;k.bg(k.lin(0,0,0,720,[0,'#1b1c1f'],[.55,'#060607'],[1,'#000000']));
  k.cam({x:640+u*18,zoom:1.03+u*.025},()=>{
    k.circle(930,300,420,k.rad(930,300,420,[0,'#6a6b70'],[1,'#6a6b7000']));
    for(let i=0;i<44;i++){const v=(k.rnd(i)+k.t*(.22+.25*k.rnd(i,1)))%1,s=16+22*k.rnd(i,3);k.text(PROSE[(i*3)%PROSE.length],k.rnd(i,2)*1340-30,-30+v*640,{...SERIF,size:s,fill:'#ffffff',alpha:.28,quiet:true})}
    k.layer({alpha:.35,sy:-1,y:1296},()=>k.actor('robot',930,640,1.62,{motion:'deadpan',emotion:'deadpan',shadow:false}));
    water(k,930,650,580);
    k.actor('robot',930,656,1.62,{motion:k.t<5.45?'deadpan':'present',from:5.45,emotion:'deadpan',gaze:k.t<5.2?'down':'camera',shadow:false});
  });
  mono(k);
  k.kinetic('But I can',74,200,{...SERIF,weight:300,size:96,align:'left',start:4.55,stagger:.1,style:'blur',dur:.3,fill:'#ffffff'});
  // next-word reel
  const words=['perspire','pretend','print','perspire','pretend','predict.'],pos=k.p(4.9,5.55,'back')*5,S={...SERIF,weight:200,size:172,align:'left'};
  k.layer({clip:[0,216,1280,200]},()=>words.forEach((w,i)=>{const d=i-pos;if(Math.abs(d)<1.4&&k.t>4.85&&(i===5||k.t<5.5))k.text(w,66,372+d*190,{...S,fill:'#ffffff',alpha:1-Math.abs(d)*.6,quiet:d!==0,max:640})}));
  if(k.t>5.55)cursorBar(k,66+Math.min(640,k.measure('predict.',S))+34,388,20,150,blink(k.t));
  [['predict',97],['pretend',2],['perspire',1]].forEach(([w,n],i)=>{const a=5.5+i*.12,p=k.p(a,a+.45);k.layer({alpha:p},()=>{const y=472+i*44;k.text(w,78,y,{...SERIF,weight:400,size:27,align:'left',fill:i?'#a9aaad':'#ffffff',small:true});k.rect(214,y-10,300,2,'#ffffff30');k.rect(214,y-12,300*Math.max(.012,n/100)*p,5,i?'#a9aaad':GOLD);k.text(n+'%',540,y,{...SERIF,weight:400,size:24,align:'left',fill:i?'#a9aaad':'#ffffff',small:true})})});
}
function shotNotes(k){
  const t=k.t,push=[[9.45,20],[9.85,46]].concat(BARS.map((b,i)=>[b.at+.05,60+i*26])).reduce((s,[a,d])=>s+d*k.p(a,a+.22,'back'),0),tilt=[[9.85,5]].concat(BARS.map((b,i)=>[b.at+.05,i%2?12:-3])).reduce((s,[a,d])=>s+d*k.p(a,a+.25,'back'),0);
  k.bg(PAPER);k.layer({alpha:.17},()=>silk(k,{dark:true,amp:60,seed:4}));
  k.text('T',560,900,{...SERIF,size:1150,fill:'#0b0b0c',alpha:.055,quiet:true});
  const bx=950+push*1.15,by=392;k.ellipse(bx,by+262,190,17,k.rad(bx,by+262,190,'#00000055','#00000000'));
  const S={...SERIF,size:88,align:'left',fill:INK};let end=null;
  LEATHER.forEach(([at,str],i)=>{if(t<at)return;const y=158+i*106,x=74+(i>3?(i-3)*70:0),shown=Math.min(str.length,Math.floor((t-at)*34)),size=88+(i>3?(i-3)*26:0);
    k.text(str.slice(0,shown),x,y,{...S,size,rot:i>3?(i-3)*-1.8:0,quiet:shown<str.length});end=[x+k.measure(str.slice(0,shown),{...S,size})+22,y,size]});
  bottle(k,bx,by+26,1.2,{rot:tilt,light:true,on:t<6.98});
  BARS.forEach((b,i)=>{const p=k.p(b.at,b.at+.2,'expoOut');if(t<b.at)return;const y=b.row*103,dark=b.row%2===0;k.rect(0,y,1290*p,103.5,dark?INK:PAPER);
    k.layer({clip:[0,y,1290*p,103.5]},()=>{const s={...SERIF,weight:300,size:96};const w=k.measure('and leather, ',s),dx=((t-b.at)*(dark?-190:190))%w;for(let q=-2;q<4;q++)k.text('and leather, ',q*w+dx+b.row*83%w-40,y+80,{...s,align:'left',fill:dark?'#ffffff':INK,quiet:true})});
    end=[Math.min(1262,1290*p-8),y+92,88]});
  if(!end){const q=k.p(6.98,7.1,'inOut');if(t>=6.98)cursorBar(k,k.mix(bx,96,q),k.mix(by-190,170,q),k.mix(50,15,q),k.mix(124,82,q),true)}
  if(end)cursorBar(k,end[0],end[1]+8,15+(t>10?6:0),end[2]*.92,blink(t)||t>8.3,{ghost:'#00000040'});
}
function endCard(k){
  const t=Math.min(k.t,CUT),dead=k.t>=CUT,u=t-11.25;k.bg('#030304');
  k.layer({alpha:1},()=>water(k,300,480,420,{t}));k.rect(0,400,1280,320,k.lin(0,400,0,720,[0,'#03030400'],[.3,'#03030499'],[1,'#030304b8']));
  const S={...SERIF,size:276},wT=k.measure('T',S),wK=k.measure('KENS.',S),r=104,g=14,total=wT+2*r+g*2+wK,x=640-total/2,base=384,o=k.p(11.25,12.1,'expoOut');
  k.layer({x:640,y:300,scale:k.mix(1.12,1,o)*(1+u*.006),alpha:k.clamp(u*6)},()=>k.layer({x:-640,y:-300},()=>{
    k.text('T',x,base,{...S,align:'left',fill:'#ffffff',quiet:true});k.text('KENS.',x+wT+2*r+2*g,base,{...S,align:'left',fill:'#ffffff',quiet:true});
    k.text('TOKENS.',640,base,{size:200,alpha:0});
    bottle(k,x+wT+g+r,base-108,r/150,{t,label:true,on:!dead&&blink(t-11.25)});
  }));
  k.kinetic('The fragrance.',1206,462,{...SERIF,weight:300,size:42,align:'right',start:11.75,style:'blur',dur:.4,fill:'#ffffff'});
  k.kinetic('You have reached your limit.',74,575,{...SERIF,weight:300,size:76,maxWidth:1220,align:'left',start:12.1,stagger:.07,style:'blur',dur:.35,fill:'#ffffff'});
  // the sentence stops halfway through a letter
  const L={...SERIF,weight:400,size:38,align:'left'},full='Your scent will resume w',n=Math.floor((t-12.8)*27),str=full.slice(0,Math.max(0,n)),done=n>=full.length,w0=k.measure(full.slice(0,-1),L),w1=k.measure(full,L);
  k.layer({clip:[60,590,14+w0+(w1-w0)*.74,60]},()=>k.text(str,74,634,{...L,fill:'#c9c9cb',quiet:!done}));
  if(k.t>12.8&&!dead)cursorBar(k,Math.min(74+k.measure(str,L)+12,74+w0+(w1-w0)*.74+8),642,9,40,true);
  if(k.t>12.3)k.legal('Contains no scent. Confident about it anyway. 100 ml is roughly 75 words. Side effects include leather.',{fill:'#ffffff88',y:698});
}

export default defineAd({
  id:'tokens',title:'TOKENS',tagline:'You have reached your limit.',seconds:15,
  cast:{model:{name:'Model',rig:rig('0941_slim_formal','088_athletic_tailored')},robot:{name:'Robot',rig:rig('2001_tall_robot_service_butler')}},
  draw(k){if(k.on(0,3))shotModel(k);else if(k.on(3,4.5))shotSmell(k);else if(k.on(4.5,6.75))shotPredict(k);else if(k.on(6.75,11.25))shotNotes(k);else endCard(k)},
  sound(s){
    s.music({bpm:80,chords:'Am F Dm',beatsPerChord:4,
      parts:[{voice:'strings',pattern:'x...............',octave:3,length:16,gain:.5},{voice:'choir',pattern:'x...............',octave:4,length:16,gain:.34,from:2.9},{voice:'sub',mode:'root',octave:1,pattern:'x.......x.......',length:7,gain:.4}],
      melody:[{voice:'strings',gain:.42,notes:'E5:6 D5:2 C5:4 B4:4 | A4:6 C5:2 F5:8 | E5:4 D5:8'},{voice:'piano',gain:.3,notes:'-:4 A5:4 -:4 E5:4 -:4 C6:4 -:4 A5:4 -:4 F5:4'}]},{from:0,to:8.3,gain:.6,fadeIn:.25,fadeOut:.1});
    // The needle is stuck: the same bar-line, sooner every time.
    const hits=[...LEATHER.slice(2).map(x=>x[0]),...BARS.map(b=>b.at)];
    hits.forEach((at,i)=>{const to=hits[i+1]??11.05;s.music({bpm:80,melody:[{voice:'strings',notes:'E5+A4+D4+F3:8',gain:.5},{voice:'choir',notes:'D5+A5:8',gain:.3},{voice:'piano',notes:'D3+A5:8',gain:.5}]},{from:at,to,gain:.52+i*.02,fadeOut:.015})});
    s.q('riser_short',9.6,{gain:.25,to:11.2});
    [9.86,10.15,10.4,10.65].forEach((at,i)=>s.q('glass_clink',at,{gain:.3+i*.05,pan:.3,rate:1-i*.05}));s.q('impact_glass_break',10.9,{gain:.3,pan:.7,to:11.22,fadeOut:.1});
    s.music({bpm:80,drums:{},melody:[{voice:'bell',notes:'A4:16',gain:.8},{voice:'choir',notes:'-:1 A3+E4+B4+C5:20',gain:.4},{voice:'strings',notes:'-:1 A2+E3+A3:20',gain:.4}]},{from:11.25,to:CUT,gain:.62,fadeOut:.008});
    s.q('sub_drop',11.25,{gain:.3});s.bed('wind_breeze',0,6.75,.16);
    [[.35,.5],[2.95,.3],[4.45,.3]].forEach(([at,rate])=>s.q('whoosh_slow',at,{gain:.13,rate:rate+.4}));
    s.q('gameshow_wheel_tick',4.9,{gain:.16,to:5.5,rate:1.3});s.q('commercial_sparkle',5.55,{gain:.14,rate:.6});s.q('keyboard_typing',12.8,{gain:.16,to:CUT});s.q('light_switch',CUT,{gain:.3});
  }
});
