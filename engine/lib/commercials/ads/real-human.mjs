import {defineAd,rig} from '../kit.mjs';
// Midnight neon for the last great luxury: a man called Greg who picks up. All signs are drawn as real bent tubes.
const PINK='#ff2f92',BLUE='#27b4ff',VIO='#a45bff',WHITE='#fff3fb',SER='Cardo';
const CUT={hear:3,line:6,ask:9,end:11.25};
const SWIVEL=12.4;

// ---------- a single-stroke tube alphabet, 100 units tall ----------
const G={A:[60,'M0 100L30 0L60 100M12 62H48'],B:[58,'M30 48H0V0H30Q53 0 53 24Q53 48 30 48Q58 48 58 74Q58 100 30 100H0V48'],C:[62,'M62 22Q54 0 34 0Q0 0 0 50Q0 100 34 100Q54 100 62 78'],D:[62,'M0 0V100H24Q62 100 62 50Q62 0 24 0Z'],
  E:[50,'M50 0H0V100H50M0 48H42'],F:[48,'M48 0H0V100M0 48H40'],G:[62,'M62 22Q54 0 34 0Q0 0 0 50Q0 100 34 100Q62 100 62 56H38'],H:[58,'M0 0V100M58 0V100M0 48H58'],I:[4,'M2 0V100'],K:[56,'M0 0V100M54 0L2 56M20 38L56 100'],L:[46,'M0 0V100H46'],
  M:[72,'M0 100V0L36 62L72 0V100'],N:[58,'M0 100V0L58 100V0'],O:[68,'M34 0Q68 0 68 50Q68 100 34 100Q0 100 0 50Q0 0 34 0Z'],P:[56,'M0 100V0H30Q56 0 56 28Q56 56 30 56H0'],R:[56,'M0 100V0H30Q56 0 56 28Q56 56 30 56H0M28 56L56 100'],
  S:[56,'M53 18Q46 0 28 0Q2 0 2 25Q2 46 28 50Q56 54 56 76Q56 100 28 100Q6 100 0 80'],T:[56,'M0 0H56M28 0V100'],U:[58,'M0 0V66Q0 100 29 100Q58 100 58 66V0'],W:[84,'M0 0L21 100L42 26L63 100L84 0'],Y:[56,'M0 0L28 50L56 0M28 50V100'],
  0:[56,'M28 0Q56 0 56 50Q56 100 28 100Q0 100 0 50Q0 0 28 0Z'],1:[22,'M0 20L22 0V100'],5:[54,'M50 0H8L4 44Q16 36 28 36Q54 36 54 68Q54 100 26 100Q6 100 0 82'],9:[54,'M54 34Q54 66 28 66Q0 66 0 33Q0 0 28 0Q54 0 54 34Q54 82 22 100'],
  '?':[52,'M0 22Q4 0 26 0Q52 0 52 26Q52 44 26 56V72M26 98V100'],'!':[4,'M2 0V68M2 98V100'],'’':[4,'M2 0V20'],'.':[4,'M2 98V100'],'-':[28,'M0 52H28'],' ':[24,'']};
const paths={};const pathOf=ch=>paths[ch]??=new Path2D(G[ch]?.[1]??(()=>{throw Error('No tube letter '+ch)})());
const GAP=20,wide=s=>[...s].reduce((a,c)=>a+G[c][0]+GAP,-GAP);
function tube(k,path,color,on,w,bright=1){                                             // glass first, then the gas
  const c=k.ctx;c.lineCap='round';c.lineJoin='round';const st=(col,wd,a)=>{c.globalAlpha=base*a;c.strokeStyle=col;c.lineWidth=wd;c.stroke(path)},base=c.globalAlpha;
  st('#0a0618',w*1.35,.55);st('#6f5f92',w*.8,.4);st('#b9a9d8',w*.16,.35);
  if(on>.01){c.globalCompositeOperation='lighter';[[7,.05],[4.6,.08],[3,.13],[1.9,.24]].forEach(([m,a])=>st(color,w*m,a*on*bright));c.globalCompositeOperation='source-over';st(color,w*1.08,on);st(WHITE,w*.46,.95*on)}
  c.globalAlpha=base;
}
// Each letter strikes, stutters twice and catches; afterwards it only breathes.
const strike=(k,at,i)=>{const u=k.t-at;if(u<0)return 0;if(u<.05)return .75;if(u<.1)return .15;if(u<.16)return .9;if(u<.2)return .4;return .93+.07*Math.sin(k.t*9+i*2.1)};
function neon(k,str,x,y,h,color,{at=0,stagger=.035,align='left',w=9,lazy=-1,off=Infinity}={}){
  const s=h/100,W=wide(str)*s;let cx=align==='center'?x-W/2:align==='right'?x-W:x;const x0=cx;
  [...str].forEach((ch,i)=>{let on=strike(k,at+i*stagger,i);if(i===lazy&&on)on*=.35+.65*Math.abs(Math.sin(k.t*2.3))**.4;if(k.t>=off)on=0;if(ch!==' ')k.layer({x:cx,y:y-h,scale:s},()=>tube(k,pathOf(ch),color,on,w));cx+=(G[ch][0]+GAP)*s});
  if(k.t>at+.15&&k.t<off)k.text(str,x0,y,{size:h*1.25,font:'Inter',align:'left',fill:'#00000000',max:W});return W;
}
const glow=(k,x,y,r,c,a=.5)=>k.layer({blend:'lighter',alpha:a},()=>k.circle(x,y,r,k.rad(x,y,r,[0,c],[.35,c+'66'],[1,c+'00'])));

// ---------- the city that never picks up ----------
function city(k,{dx=0,hor=560,moon=[930,190]}={}){
  k.bg(k.lin(0,0,0,hor,[0,'#0a0628'],[.5,'#2a0f5c'],[.82,'#8a1f80'],[1,'#ff4f93']));
  for(let i=0;i<60;i++)k.circle(k.rnd(i,1)*1280,k.rnd(i,2)*330,.8+k.rnd(i,3)*1.4,'#ffffff',{alpha:.25+.4*Math.abs(k.wave(.2,k.rnd(i)))});
  if(moon){glow(k,moon[0],moon[1],230,'#ff7ac0',.4);const [mx,my,mr=78]=moon;k.circle(mx,my,mr,k.lin(mx-mr,my-mr,mx+mr,my+mr,'#fff4e2','#ff9ccb'));[[-.35,-.3,.2],[.3,.1,.27],[-.15,.45,.15],[.42,-.45,.11]].forEach(([a,b,q])=>k.circle(mx+a*mr,my+b*mr,q*mr,'#e9729f',{alpha:.28}))}
  [[.35,'#4a1a78',300,.35,64],[.7,'#220d4e',360,.5,84],[1.2,'#0d0726',250,.75,112]].forEach(([par,col,tall,lit,step],l)=>{if(l)k.rect(-80,hor-60+l*40,1440,400,['','#1c0a42','#150a36'][l]);for(let i=-2;i<24;i++){const w=step*(.75+.5*k.rnd(i+9,l+3)),h=tall*(.3+.7*k.rnd(i+9,l+6)),x=((i*step+dx*par)%(step*24)+step*24)%(step*24)-step*2;
      k.rect(x,hor-h+l*46,w,h+300,col);if(k.rnd(i+9,l+9)>.7)k.rect(x+w*.48,hor-h+l*46-34,3,34,col);
      if(l)for(let r=0;r<Math.floor((h-20)/19);r++)for(let q=0;q<Math.floor((w-14)/15);q++){const n=k.rnd(r*13+q*7+i*31,l+12);if(n>lit)k.rect(x+9+q*15,hor-h+l*46+14+r*19,7,10,n>.93?'#ff7ab8':n>.86?'#5ccfff':'#ffd9a0',{alpha:.35+.6*(n-lit)/(1-lit)})}}});
  k.rect(-80,hor-120,1440,200,k.lin(0,hor-120,0,hor+80,'#ff4f9300','#ff4f9340'));
}
function smoke(k,{y=520,n=9,color='#c98bff',alpha=.16,seed=0}={}){for(let i=0;i<n;i++){const x=((k.rnd(i,seed)*1700+k.t*(14+20*k.rnd(i,seed+1)))%1700)-200,r=130+130*k.rnd(i,seed+2);k.layer({x,y:y+k.wave(.08,k.rnd(i))*26+(k.rnd(i,seed+3)-.5)*150,sy:.42,alpha},()=>k.circle(0,0,r,k.rad(0,0,r,color+'cc',color+'00')))}}
function room(k,lit){                                                                 // tall window, sill, floor
  k.layer({clip:[0,0,1280,560]},()=>k.cam({zoom:1.02},()=>city(k,{dx:-k.t*5,hor:540,moon:null})));
  k.rect(-80,540,1440,260,k.lin(0,540,0,720,'#1a0b3c','#070314'));k.rect(-80,534,1440,12,k.lin(0,534,0,546,'#ff5aa8','#3a1360'));
  for(let i=0;i<9;i++)k.line([[640+(i-4)*150,546],[640+(i-4)*330,740]],'#ff5aa8',1.4,{alpha:.13});
  k.rect(-20,-20,44,570,'#0b051e');k.rect(1256,-20,60,570,'#0b051e');k.rect(692,-20,16,560,'#0b051e');k.line([[709,-20],[709,534]],'#ff5aa8',1.5,{alpha:.6});k.line([[25,-20],[25,534]],'#27b4ff',1.5,{alpha:.5});
}
// ---------- furniture ----------
const CORD=(k,a,b,sag,color,{n=46,amp=7,w=5,wob=0}={})=>{const c=k.ctx,pt=u=>[k.mix(a[0],b[0],u),k.mix(a[1],b[1],u)+sag*4*u*(1-u)+Math.sin(u*9+k.t*3)*wob];c.beginPath();for(let i=0;i<=n*8;i++){const u=i/(n*8),[x,y]=pt(u),q=u*n*Math.PI*2;c.lineTo(x+Math.cos(q)*amp,y+Math.sin(q)*amp)}k.ink(null,{stroke:'#16082e',width:w+3});k.ink(null,{stroke:color,width:w});k.ink(null,{stroke:'#ffd3ea',width:w*.25,alpha:.7})};
function handset(k,x,y,s,rot,{lit=0}={}){k.layer({x,y,scale:s,rot},()=>{if(lit)glow(k,0,0,130,PINK,.4*lit);const c=k.ctx;c.beginPath();c.moveTo(-78,-8);c.bezierCurveTo(-60,-44,60,-44,78,-8);c.lineTo(82,20);c.bezierCurveTo(74,34,42,34,36,20);c.lineTo(32,2);c.bezierCurveTo(20,-8,-20,-8,-32,2);c.lineTo(-36,20);c.bezierCurveTo(-42,34,-74,34,-82,20);c.closePath();
  k.ink(k.lin(0,-38,0,32,[0,'#ff8cc4'],[.35,'#e01f78'],[1,'#5c0b46']),{stroke:'#1c0630',width:4});c.beginPath();c.moveTo(-66,-12);c.bezierCurveTo(-50,-33,50,-33,66,-12);k.ink(null,{stroke:'#ffe1f0',width:4,alpha:.85})})}
function phone(k,x,y,s,{off=true,ring=0}={}){k.layer({x,y,scale:s,rot:ring*Math.sin(k.t*60)*2},()=>{const c=k.ctx;k.ellipse(0,54,116,14,'#05020f99');c.beginPath();c.moveTo(-54,-40);c.lineTo(54,-40);c.bezierCurveTo(66,-10,98,16,104,52);c.lineTo(-104,52);c.bezierCurveTo(-98,16,-66,-10,-54,-40);c.closePath();k.ink(k.lin(-90,-40,90,52,[0,'#ff7dbb'],[.4,'#d81b70'],[1,'#4a083c']),{stroke:'#1c0630',width:4});
  [[-46,-58],[30,-58]].forEach(([a,b])=>k.rr(a,b,16,22,5,'#e94a93',{stroke:'#1c0630',width:3}));k.circle(0,8,34,'#fbe6f4',{stroke:'#1c0630',width:3});for(let i=0;i<10;i++){const a=(i*30-60)*Math.PI/180;k.circle(24*Math.cos(a),8+24*Math.sin(a),4.6,'#4a083c')}k.circle(0,8,12,'#d81b70');k.line([[-62,20],[-82,44]],'#ffd3ea',3,{alpha:.6});if(!off)handset(k,0,-62,1,0)})}
function table(k,x,y){k.rect(x-7,y,14,150,k.lin(x-7,0,x+7,0,'#ff8cc4','#2a0f4c'));k.ellipse(x,y+4,136,22,'#0c0522');k.ellipse(x,y,136,22,k.lin(x-136,0,x+136,0,'#6c2a94','#ff6cae','#3a1666'),{stroke:'#1c0630',width:3})}
const chairPath=c=>{c.beginPath();c.moveTo(-190,330);c.bezierCurveTo(-206,120,-214,-20,-176,-150);c.bezierCurveTo(-150,-236,150,-236,176,-150);c.bezierCurveTo(214,-20,206,120,190,330);c.closePath()};
function chairBack(k){const c=k.ctx;chairPath(c);k.ink(k.lin(-200,0,200,0,[0,'#2a8fe0'],[.07,'#4a1f86'],[.5,'#2b1160'],[.92,'#6d1a78'],[1,'#ff5aa8']),{stroke:'#0b041c',width:6});
  k.layer({clip:q=>chairPath(q)},()=>{for(let r=0;r<6;r++)for(let i=-4;i<5;i++){const x=i*62+(r%2)*31,y=-150+r*74;k.line([[x,y],[x+31,y+74]],'#120530',3,{alpha:.7});k.line([[x,y],[x-31,y+74]],'#120530',3,{alpha:.7});k.circle(x,y,6,'#c06cff',{alpha:.8})}});
  c.beginPath();c.moveTo(-176,-150);c.bezierCurveTo(-150,-236,150,-236,176,-150);k.ink(null,{stroke:'#ff9ccf',width:5,alpha:.8})}
function chairFront(k,who){const c=k.ctx;chairPath(c);k.ink(k.lin(-200,0,200,0,[0,'#2a8fe0'],[.07,'#54239a'],[.5,'#3a1878'],[.92,'#7c1f88'],[1,'#ff5aa8']),{stroke:'#0b041c',width:6});k.layer({clip:q=>chairPath(q)},()=>k.circle(0,40,220,k.rad(0,40,220,'#1a083a','#1a083a00')));
  who();
  c.beginPath();c.moveTo(-160,330);c.bezierCurveTo(-150,214,-90,196,0,204);c.bezierCurveTo(90,196,150,214,160,330);c.closePath();k.ink('#c9428a',{stroke:'#0b041c',width:5});k.layer({clip:q=>{q.beginPath();q.moveTo(-160,330);q.bezierCurveTo(-150,214,-90,196,0,204);q.bezierCurveTo(90,196,150,214,160,330);q.closePath()}},()=>{for(let i=-6;i<7;i++)k.rect(i*42-6,180,12,170,'#ffd36e',{alpha:.6});for(let j=0;j<4;j++)k.rect(-200,214+j*34,400,10,'#4a1f86',{alpha:.7})});
  [-1,1].forEach(d=>{c.beginPath();c.moveTo(d*140,340);c.lineTo(d*146,150);c.bezierCurveTo(d*150,104,d*238,104,d*240,150);c.lineTo(d*236,340);c.closePath();k.ink(k.lin(d*140,0,d*240,0,'#3a1878',d<0?'#2a8fe0':'#ff5aa8'),{stroke:'#0b041c',width:6});k.line([[d*158,136],[d*222,132]],'#ffc4e2',4,{alpha:.7})})}
function mug(k,x,y,s){k.layer({x,y,scale:s},()=>{k.arc(48,-40,24,0,180,{stroke:'#0b041c',width:19});k.arc(48,-40,24,0,180,{stroke:'#efe2f4',width:12});k.rr(-48,-86,96,90,[4,4,18,18],k.lin(-48,0,48,0,[0,'#9ad9ff'],[.2,'#fff8ff'],[.7,'#f1ddf0'],[1,'#ff8fc6']),{stroke:'#0b041c',width:4});k.ellipse(0,-86,48,11,'#fff8ff',{stroke:'#0b041c',width:4});k.ellipse(0,-85,39,7,'#5b2c1c');k.text('GREG',-1,-30,{size:29,weight:800,fill:'#4a1f86',quiet:true})});steam(k,x,y-96*s,s)}
function steam(k,x,y,s){for(let i=0;i<3;i++){const u=(k.t*.38+i/3)%1,c=k.ctx;c.beginPath();for(let q=0;q<=12;q++)c.lineTo(x+(i-1)*17*s+Math.sin(q*.55+k.t*2.2+i*2)*(5+q*.9)*s,y-(q*9+u*34)*s);k.ink(null,{stroke:k.lin(0,y,0,y-150*s,[0,'#ffd9f000'],[.35,'#ffe6f6aa'],[1,'#ffd9f000']),width:8*s,alpha:Math.sin(u*Math.PI)})}}
const say=(k,str,x,y,o)=>k.kinetic(str,x,y,{font:SER,italic:true,weight:400,size:58,align:'left',style:'blur',dur:.35,stagger:.06,fill:'#fff3fb',shadow:[0,0,18,'#ff2f92'],...o});

// ---------- shots ----------
function lonely(k){
  k.cam({x:640-k.t*7,y:360,zoom:1.01+k.t*.02},()=>{
    room(k,false);smoke(k);glow(k,300,190,420,PINK,.22);
    neon(k,'LONELY?',74,232,142,PINK,{at:.12,stagger:.05,lazy:4});
    neon(k,'STUCK IN A',76,342,58,BLUE,{at:1.1,stagger:.025});neon(k,'PHONE MENU?',76,428,58,BLUE,{at:1.3,stagger:.025});
    table(k,650,590);phone(k,650,540,1);CORD(k,[700,566],[838,560],70,'#ff4f9a',{n:22});
    k.layer({x:1020,y:392,scale:1.12,rot:k.wave(.18)*1.2},()=>chairBack(k));
    // the menu, offering itself again
    for(let i=0;i<12;i++){const x=650+(i%3-1)*46,y=316+Math.floor(i/3)*38+k.wave(.25)*4,on=Math.floor(k.t*4)%12===(i*5)%12;k.rr(x-19,y-15,38,30,7,on?BLUE:'#160a38',{stroke:BLUE,width:2});k.text('123456789*0#'[i],x,y+7,{size:19,fill:on?'#ffffff':'#8fdcff',quiet:true,small:true})}
  });
}
function hear(k){
  const u=k.t-3,talk=k.t>4.35,open=k.p(5.72,6,'in');
  k.cam({x:640-u*8,zoom:1.03+u*.03},()=>{
    k.bg(k.lin(0,0,1280,0,'#15072f','#3a0f5a'));k.rect(640,-60,600,700,k.lin(0,0,0,640,[0,'#7b2ae0'],[.5,'#ff3f97'],[1,'#ffb07a']));glow(k,940,330,420,'#ff8fc6',.5);
    k.layer({x:940,y:930,scale:1},()=>{k.ctx.filter='brightness(0.07)';k.actor('greg',0,60,2.05,{motion:'hold-low',from:2.4,emotion:'neutral',gaze:'left',shadow:false,amplitude:.7});k.ctx.filter='none'});
    k.layer({x:760,y:600,scale:1},()=>{k.ctx.filter='brightness(0.1)';mug(k,0,0,1);k.ctx.filter='none'});steam(k,760,500,1.5);
    for(let i=0;i<19;i++){const y=-40+i*36;k.rect(632,y,612,k.mix(9,2,open),k.lin(0,y,0,y+9,'#2a0f52','#12062a'));k.line([[632,y+k.mix(9,2,open)],[1244,y+k.mix(9,2,open)]],'#ff9ccf',1,{alpha:.5})}[740,1130].forEach(x=>k.line([[x,-60],[x,640]],'#12062a',3));
    k.rect(616,-60,24,760,'#0b041c');k.rect(1240,-60,60,760,'#0b041c');k.rect(616,630,700,26,k.lin(0,630,0,656,'#ff6cae','#1c0a3c'));smoke(k,{y:600,seed:4,alpha:.2});
    neon(k,'HEAR HIM',70,192,94,PINK,{at:3.08,stagger:.03});neon(k,'BREATHE.',70,316,94,PINK,{at:3.3,stagger:.03});
    // his voice, as a tube: slow tide while he breathes, small hills while he talks
    const p=new Path2D(),br=Math.sin((k.t-3)*Math.PI*1.33);for(let i=0;i<=160;i++){const q=i/160,env=Math.sin(q*Math.PI),x=70+q*430;p.lineTo(x,418+env*(talk?Math.sin(q*62-k.t*20)*30*(.45+.55*Math.abs(Math.sin(k.t*7+q*5))):Math.sin(q*9-k.t*2.4)*28*br))}tube(k,p,BLUE,1,8);
    if(talk){const o={size:62,shadow:[0,0,16,'#27b4ff']};say(k,'“Let me check',70,532,{start:4.4,...o});say(k,'in the back.”',70,600,{start:4.72,...o})}
  });
}
function onLine(k){
  const u=k.t-6,trans=k.p(6.95,7.55,'inOut'),bounce=Math.sin((k.t-7.3)*11)*24*Math.exp(-Math.max(0,k.t-7.3)*3)*(k.t>7.3?1:0),land=k.p(6.02,6.5,'bounce'),sag=k.mix(0,86,land)+bounce;
  k.cam({x:640,y:362-u*2,zoom:1.01},()=>{
    city(k,{dx:-u*26-300,hor:600,moon:[640,318,150]});smoke(k,{y:640,seed:8,alpha:.24,n:11});
    const p=new Path2D(),A=[176,476],B=[1104,476],pt=q=>[k.mix(A[0],B[0],q),k.mix(A[1],B[1],q)+sag*(1-Math.abs(q*2-1)**1.7)];for(let i=0;i<=60;i++)p.lineTo(...pt(i/60));tube(k,p,PINK,1,9);
    if(trans>0&&trans<1)[0,.03,.06].forEach((d,i)=>{const [x,y]=pt(k.clamp(trans-d));glow(k,x,y,70-i*16,'#ffffff',.8);k.circle(x,y,13-i*3,'#ffffff')});
    handset(k,150,464,1.35,-62,{lit:1-trans});handset(k,1130,464,1.35,62,{lit:trans});
    const [gx,gy]=pt(.5);k.actor('greg',gx,k.mix(-60,gy+74,land),.98,{motion:'sit-perch',from:5.5,emotion:'warm',shadow:false,feet:false});
    neon(k,'HE’LL TRANSFER YOU',640,120,70,BLUE,{at:6.08,stagger:.02,align:'center'});neon(k,'AND STAY ON THE LINE.',640,676,58,PINK,{at:7.3,stagger:.022,align:'center'});
  });
}
function ask(k){
  const u=k.t-9,no=k.t>=10.2;
  k.cam({x:640-u*4,zoom:1.01+u*.02},()=>{
    k.bg(k.lin(0,0,1280,720,'#0b0626','#451163'));for(let i=0;i<13;i++)k.rect(i*108-40,-60,3,760,'#ff5aa8',{alpha:.08});glow(k,930,300,470,no?PINK:BLUE,.42);
    k.layer({x:930,y:286,scale:1},()=>{const r=new Path2D();r.arc(0,0,262,0,Math.PI*2);tube(k,r,no?PINK:BLUE,strike(k,9.05,2),12)});
    if(no)[[1172,132,12],[1176,520,14]].forEach(([x,y,r],i)=>k.layer({x,y:y+k.wave(.3,i*.3)*9,rot:r},()=>neon(k,'?',0,0,[70,60][i],i%2?PINK:VIO,{at:10.25+i*.08,align:'center'})));
    k.actor('greg',930,1010,2.15,{motion:no?'shrug':'nod',from:no?9.5:8.9,emotion:no?'warm':'confident',shadow:false});
    smoke(k,{y:600,seed:6,alpha:.18});k.rect(-80,626,1440,200,k.lin(0,626,0,720,'#3a1666','#0b041c'));k.rect(-80,620,1440,8,'#ff6cae');
    phone(k,214,600,.98,{off:false});mug(k,700,652,1.15);
    if(!no){neon(k,'ASK HIM',70,232,116,BLUE,{at:9.0,stagger:.02});neon(k,'ANYTHING.',70,382,96,BLUE,{at:9.08,stagger:.02})}
    else{neon(k,'HE DOESN’T',70,214,78,PINK,{at:10.2,stagger:.02});neon(k,'KNOW!',70,392,140,PINK,{at:10.32,stagger:.03})}
  });
}
function endCard(k){
  const u=k.t-CUT.end,sw=k.p(SWIVEL,SWIVEL+.6,'inOut'),front=sw>.5,turn=Math.max(.06,Math.abs(Math.cos(sw*Math.PI)));
  k.cam({zoom:1.02+u*.006},()=>{
    room(k,true);smoke(k);glow(k,320,240,520,PINK,.25);k.rect(24,-20,668,554,'#0b0520',{alpha:.45});
    neon(k,'1-900',72,112,46,BLUE,{at:11.3,stagger:.03});k.trace([[232,91],[600,91]],k.p(11.45,11.9),BLUE,5);
    neon(k,'REAL',70,256,122,PINK,{at:11.4,stagger:.05});neon(k,'HUMAN',70,398,122,PINK,{at:11.6,stagger:.05,lazy:3});
    neon(k,'1-900-555-0199',74,466,44,BLUE,{at:12.0,stagger:.018,w:10});
    table(k,652,612);phone(k,652,562,.9);
    k.layer({x:1000,y:402,scale:1.14,sx:turn},()=>{if(!front)chairBack(k);else chairFront(k,()=>{const bob=k.wave(.45)*3;k.layer({x:0,y:bob},()=>{k.actor('bot',0,506,1.6,{motion:'shy',from:12.6,emotion:k.t<13.85?'nervous':'warm',shadow:false,amplitude:.35});handset(k,92,-36,.8,-82,{lit:1})})})});
    CORD(k,[700,590],front&&sw>.9?[1094,440]:[838,576],front&&sw>.9?96:60,'#ff4f9a',{n:front&&sw>.9?48:20,amp:6,w:4});
  });
  k.rect(0,480,1280,240,k.lin(0,480,0,720,'#07031400','#070314d8'));
  say(k,'“I just wanted to\ntalk to someone.”',70,550,{start:12.62,size:56,stagger:.03,dur:.22,shadow:[0,0,16,'#27b4ff']});
  say(k,'“Aw. Me too.”',70,672,{start:13.75,size:56,fill:'#ffb3d9'});
  if(k.t>11.8)k.legal('Greg is one man. If Greg is on his break, press 1 for Greg. Calls may be remembered fondly for quality purposes. Greg does not have a supervisor. Greg has a sandwich.',{y:705,size:16,fill:'#d9c4f0c8'});
}
function vhs(k){
  k.scanlines(.13);const y=(k.t*96)%900-90;k.rect(0,y,1280,46,k.lin(0,y,0,y+46,'#ffffff00','#ffffff12','#ffffff00'));for(let i=0;i<12;i++)k.rect((k.rnd(i,Math.floor(k.t*12)%50)*1500)-120,712+k.rnd(i,3)*6,60+k.rnd(i,2)*140,2,'#ffffff',{alpha:.3});
  k.text(k.t%1<.7?'● 1:47 AM':'1:47 AM',1246,42,{size:21,font:'DejaVu Sans Mono',weight:700,align:'right',fill:'#e9dcff',alpha:.75,small:true,quiet:true});k.vignette(.5,'5,1,20');
}

export default defineAd({
  id:'real-human',title:'1-900-REAL-HUMAN',tagline:'A man called Greg will pick up.',seconds:15,
  cast:{greg:{name:'Greg',rig:rig('179_stocky_knitwear')},bot:{name:'Caller',rig:rig('2099_broad_robot_crt_head')}},
  draw(k){
    if(k.t<CUT.hear)lonely(k);else if(k.t<CUT.line)hear(k);else if(k.t<CUT.ask)onLine(k);else if(k.t<CUT.end)ask(k);else endCard(k);
    // slow light passes across the cuts, like a car turning in the street below
    [CUT.hear,CUT.line,CUT.ask,CUT.end].forEach((at,i)=>{const u=(k.t-at)/.7+.5;if(u<=0||u>=1)return;const x=k.mix(-1500,2780,k.ease.inOut(u)),c=i%2?BLUE:PINK;k.poly([[x-820,-10],[x+980,-10],[x+820,730],[x-980,730]],k.lin(x-980,0,x+980,0,[0,'#12062a00'],[.14,'#12062a'],[.44,'#2a0f52'],[.5,c],[.56,'#2a0f52'],[.86,'#12062a'],[1,'#12062a00']))});
    vhs(k);
  },
  sound(s){
    const parts=[{voice:'pad',pattern:'x...............',octave:3,length:16,gain:.5},{voice:'bass',mode:'root',octave:1,pattern:'x.....x.x.....-.',length:3,gain:.7},{voice:'piano',pattern:'....x.....x.....',octave:4,length:2,gain:.2}];
    const drums={snap:'....x.......x...',kick:'x.........-.....',shaker:'..-...-...-...-.'};
    // The tune stops dead at 10.15 s, exactly where he does not know.
    s.music({bpm:80,swing:.16,chords:'Am7 Dm7 Fmaj7 E7',drums,parts,
      melody:[{voice:'brass',gain:.34,notes:'E4:3 G4:1 A4:6 C5:2 B4:4 | A4:3 F4:1 D4:8 -:4 | C5:3 D5:1 E5:5 D5:1 C5:2 A4:4 | B4:3 G#4:2'},{voice:'whistle',gain:.09,notes:'E5:3 G5:1 A5:6 C6:2 B5:4 | A5:3 F5:1 D5:8 -:4 | C6:3 D6:1 E6:5 D6:1 C6:2 A5:4 | B5:3 G#5:2'}]},{from:0,to:10.15,gain:.6,fadeOut:.12});
    s.music({bpm:80,swing:.16,chords:'E7 Am7 Am7',beatsPerChord:2,drums:{snap:'....x.......'},parts:[parts[0]],melody:[{voice:'brass',gain:.34,notes:'-:4 G#4:1 A4:1 B4:2'}]},{from:10.3,to:11.25,gain:.2,fadeIn:.5,fadeOut:.05});
    s.music({bpm:80,swing:.16,chords:'Fmaj7 Am7',beatsPerChord:2,drums:{snap:'....x...',kick:'x.......'},parts:[{voice:'pad',pattern:'x.......',octave:3,length:8,gain:.5},{voice:'bass',mode:'root',octave:1,pattern:'x.......',length:6,gain:.7},{voice:'piano',pattern:'x.......',octave:4,length:6,gain:.25}],
      melody:[{voice:'brass',gain:.32,notes:'A4:2 C5:2 E5:4 | D5:2 B4:2 A4:12'},{voice:'bell',gain:.16,notes:'-:8 -:4 E6:1 B6:7'}]},{from:11.25,to:15,gain:.55,fadeOut:.6});
    s.bed('fridge_groan',0,3.2,.03);s.bed('amb_outdoor_street',0,15,.13);
    [.12,1.1,3.08,6.08,7.3,9.05,10.2,11.4,12.0].forEach((at,i)=>{s.q('light_switch',at,{gain:.2,pan:i%2?.2:-.3});s.q('sparkler_fizzle',at,{gain:.1,to:at+.32,rate:1.4})});
    [[.5,1.1],[1.0,1.3],[1.5,1.0],[2.0,1.4],[2.5,1.2]].forEach(([at,rate])=>s.q('gameshow_timer',at,{gain:.04,rate:rate*1.6,to:at+.12,pan:.6}));
    s.q('wind_breeze',3.15,{gain:.3,to:3.95,fadeOut:.4});s.q('wind_breeze',4.0,{gain:.2,to:4.4,fadeOut:.2});s.q('drawer_open',5.2,{gain:.22,pan:.5});
    [3,6,9,11.25].forEach(at=>s.q('whoosh_slow',at-.42,{gain:.16,rate:1.3}));
    s.q('commercial_sparkle',7.0,{gain:.2});s.q('phone_ring_classic',7.6,{gain:.13,pan:.7,to:8.4,fadeOut:.1});s.q('cup_set_down',9.4,{gain:.25});
    s.q('chair_scrape',12.4,{gain:.2,rate:.8});s.q('radio_squelch',12.6,{gain:.05,to:12.85});
  }
});
