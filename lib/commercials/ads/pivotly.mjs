// PIVOTLY: everything on the page is replaced on the beat, except the sandwich,
// which does not move by a single pixel for the whole ad.
import {defineAd} from '../kit.mjs';

const Y='#eaff00',P='#ff3d92',K='#0b0b0b',Wt='#ffffff',TAU=Math.PI*2;
const SX=950,SY=352;                                             // the sandwich lives here. Always.
const NOUNS=[
  {at:0,word:'BLOCKCHAIN',a:'A',bg:Wt,box:K,ink:Wt,tilt:0,value:212000},
  {at:2,word:'METAVERSE',a:'A',bg:Y,box:P,ink:K,tilt:-2,value:40e6},
  {at:3,word:'WEB3',a:'A',bg:P,box:Y,ink:K,tilt:1.6,value:900e6},
  {at:4,word:'AI',a:'AN',bg:Wt,box:Y,ink:K,tilt:-1.4,value:12e9},
  {at:5,word:'AGENTIC',a:'AN',bg:Y,box:K,ink:Y,tilt:1.2,value:88e9}
];
const JUNK=['CLOUD','BIG DATA','SMART','5G','SYNERGY','NANO','SOCIAL','CYBER'];
const now=k=>NOUNS.findLastIndex(n=>k.t>=n.at-.1);

function slab(k,x,y,w,h,fill,{off=9,border=6,rot=0,scale=1}={},fn){
  k.layer({x:x+w/2,y:y+h/2,rot,scale},()=>{k.rect(-w/2+off,-h/2+off,w,h,K);k.rect(-w/2,-h/2,w,h,fill,{stroke:K,width:border,join:'miter'});fn?.(w,h)});
}
// A word stretched until it fills its box: blocky on purpose.
function fill(k,word,w,h,ink,{pad=26,most=2.1,quiet=true}={}){
  const cap=h-pad*2,size=cap/.73,natural=k.measure(word,{size,font:'Archivo Black',weight:400}),sx=Math.min(most,(w-pad*2)/natural);
  k.layer({y:cap/2,sx},()=>k.text(word,0,0,{size,font:'Archivo Black',weight:400,fill:ink,quiet}));
}

// ---------------------------------------------------------------- the product
function slice(k,y,h,top){
  if(top){
    k.poly([[-198,y+6],[-158,y-40],[176,y-40],[198,y+6]],'#e59a3a',{stroke:K,width:7});
    for(let i=0;i<5;i++)k.line([[-126+i*62,y-10],[-104+i*58,y-28]],'#b9691c',7);
  }
  k.rr(-202,y,404,h,16,'#e59a3a',{stroke:K,width:7});
  k.rr(-188,y+11,376,h-22,9,'#fff0cf');
  for(let i=0;i<22;i++)k.ellipse(-172+i*16.4+k.rnd(i,3)*8,y+18+k.rnd(i,4)*(h-36),3+k.rnd(i,5)*3,2.4,'#e9cb94');
}
function wavy(k,y,amp,n,h,color,phase=0){
  const c=k.ctx,w=404,x0=-w/2;c.beginPath();c.moveTo(x0,y);
  for(let i=0;i<n;i++){const s=w/n;c.quadraticCurveTo(x0+s*(i+.5),y+h+((i+phase)%2?amp:amp*2),x0+s*(i+1),y+h*.25)}
  c.lineTo(-x0,y);c.closePath();k.ink(color,{stroke:K,width:6});
}
function layers(k){
  slice(k,76,56,false);
  k.rr(-206,48,412,30,14,'#ff8fbd',{stroke:K,width:6});k.line([[-180,60],[-60,66],[40,58],[178,64]],'#ffc4dc',5);
  k.rr(-198,24,396,30,14,P,{stroke:K,width:6});k.line([[-176,36],[-40,42],[90,34],[170,40]],'#ff9fc8',5);
  for(const x of [-112,2,116])k.rr(x-58,2,116,26,12,'#ff5130',{stroke:K,width:6});
  k.poly([[-204,-10],[204,-10],[196,4],[132,8],[96,50],[58,8],[-52,8],[-92,40],[-128,8],[-196,4]],'#ffd21c',{stroke:K,width:6});
  wavy(k,-26,6,9,22,'#4bd05c');
  slice(k,-92,68,true);
}
const outline=c=>{c.beginPath();c.roundRect(-214,-150,428,292,40)};
const BITES=[[208,-104,76],[150,-52,60],[208,24,62],[112,-128,46]];
function sandwich(k,bite=0){
  k.layer({x:SX,y:SY},()=>{
    // plate
    k.ellipse(9,152,268,30,K);k.ellipse(0,143,268,30,Wt,{stroke:K,width:7});k.ellipse(0,139,208,17,'#ececec',{stroke:K,width:3});
    const c=k.ctx,n=Math.round(bite*BITES.length),cut=g=>{g.beginPath();g.rect(-500,-400,1000,900);for(const [x,y,r] of BITES.slice(0,n)){g.moveTo(x+r,y);g.arc(x,y,r,0,TAU)}};
    c.save();if(n){for(const b of BITES.slice(0,n)){c.beginPath();c.rect(-500,-400,1000,900);c.arc(b[0],b[1],b[2],0,TAU);c.clip('evenodd')}}
    k.poly([[-190,-80],[-148,-123],[186,-123],[213,-80],[215,60],[213,140],[-190,142]],K);
    layers(k);c.restore();
    if(n){c.save();outline(c);c.clip();c.beginPath();c.rect(-208,-134,416,266);c.clip();
      for(let i=0;i<n;i++){c.save();BITES.slice(0,n).forEach((b,j)=>{if(j===i)return;c.beginPath();c.rect(-500,-400,1000,900);c.arc(b[0],b[1],b[2],0,TAU);c.clip('evenodd')});k.circle(...BITES[i],null,{stroke:K,width:8});c.restore()}c.restore()}
    // toothpick, olive, flag
    k.line([[-60,-212],[-60,-114]],K,12);k.line([[-60,-210],[-60,-116]],'#f3dfae',5);k.ellipse(-60,-152,20,16,'#9bbf2e',{stroke:K,width:5});k.circle(-54,-154,5,P);
    k.poly([[-57,-214],[26,-212],[10,-193],[26,-174],[-57,-174]],Wt,{stroke:K,width:5,join:'miter'});k.text('HAM',-22,-184,{size:23,font:'Archivo Black',weight:400,fill:K,small:true});
  });
}

// ---------------------------------------------------------------- scenery that changes with the noun
function props(k,i){
  const n=NOUNS[i],u=k.p(n.at-.05,n.at+.35,'back'),t=k.t-n.at;
  if(i===0)for(const [y,d] of [[160,1],[524,-1]])for(let j=0;j<8;j++){const x=640+((j*104+d*t*46)%832+832)%832;
    k.rr(x+22,y-13,60,26,13,null,{stroke:K,width:15});k.rr(x+22,y-13,60,26,13,null,{stroke:'#bdbdbd',width:5});}
  if(i===0)for(const [y,d] of [[160,1],[524,-1]])for(let j=0;j<8;j++){const x=640+((j*104+d*t*46)%832+832)%832;k.rect(x-23,y-23,60,60,K);k.rect(x-30,y-30,60,60,j%3?'#e4e4e4':'#bdbdbd',{stroke:K,width:6,join:'miter'})}
  if(i===1){for(let j=0;j<6;j++){const s=((j/6+t*.32)%1)**1.7;k.layer({x:SX,y:SY-10,rot:0},()=>k.rect(-560*s,-330*s,1120*s,660*s,null,{stroke:K,width:3+9*s}))}
    for(let j=0;j<8;j++){const a=j/8*TAU+.4;k.line([[SX,SY],[SX+700*Math.cos(a),SY+430*Math.sin(a)]],K,3)}}
  if(i===2)[[752,176,62],[1168,206,74],[736,480,52],[1176,486,60]].forEach(([x,y,r],j)=>k.layer({x,y:y+Math.sin(t*6+j)*10,scale:u},()=>{const s=Math.cos(t*5+j*1.4);k.ellipse(8,8,r*Math.max(.16,Math.abs(s)),r,K);k.ellipse(0,0,r*Math.max(.14,Math.abs(s)),r,j%2?Wt:Y,{stroke:K,width:7});k.layer({sx:Math.abs(s)},()=>k.text('3',0,r*.44,{size:r*1.25,font:'Archivo Black',weight:400,fill:K,quiet:true}))}));
  if(i===3)[[742,190,74],[1172,170,58],[1186,470,88],[728,486,46],[860,140,30],[1094,134,26]].forEach(([x,y,r],j)=>{const s=r*u*(1+.16*Math.sin(t*TAU*1.0+j));k.star(x+7,y+7,s,K,{points:4,inner:.3});k.star(x,y,s,j%2?Y:P,{points:4,inner:.3,stroke:K,width:6,join:'miter'})});
  if(i===4)for(let j=0;j<9;j++){const a=j/9*TAU+t*1.5,x=SX+258*Math.cos(a),y=SY-6+196*Math.sin(a);k.layer({x,y,scale:2.1*u,rot:a*180/Math.PI+100},()=>k.poly([[0,0],[0,26],[6,20],[11,31],[16,29],[11,18],[20,18]],j%3?Wt:P,{stroke:K,width:2.6,join:'miter'}))}
}
function backdrop(k){
  k.bg(NOUNS[0].bg);
  NOUNS.slice(1).forEach((n,i)=>{const u=k.p(n.at-.12,n.at+.14,'expoOut');if(!u)return;const d=i%4;
    if(d===0)k.rect(0,0,1280*u,720,n.bg);else if(d===1)k.rect(0,720*(1-u),1280,720,n.bg);else if(d===2)k.rect(1280*(1-u),0,1280,720,n.bg);else k.rect(0,0,1280,720*u,n.bg)});
}

// ---------------------------------------------------------------- the valuation
const STEPS=[[0,212000],...NOUNS.slice(1).map(n=>[n.at,n.value]),[6.1,96e9],[8.5,11],[13.1,140e9]];
function value(k){
  let i=STEPS.findLastIndex(([a])=>k.t>=a);const [a,v]=STEPS[i],b=i?STEPS[i-1][1]:260000,dur=i===0?1.6:v===11?.65:v===96e9?1.7:v===140e9?1:.42;
  const u=k.p(a,a+dur,v===11?'in':'out');let x=Math.exp(k.mix(Math.log(b),Math.log(v),u));
  if(u>=1&&v>1e6)x=v+Math.floor((k.t-a-dur)*v*.0007);
  return Math.round(x);
}
function ticker(k,{plain=false}={}){
  const v=value(k),s='$'+String(v).replace(/\B(?=(\d{3})+$)/g,','),big=k.t>=NOUNS[1].at;
  const hit=Math.max(...STEPS.slice(1).map(([a])=>k.t>=a?Math.exp(-(k.t-a)*9):0)),fin=k.t>=9.9,y=(fin?590:602)+(k.t>8.4&&k.t<9.4?k.wave(12)*7*Math.exp(-((k.t-9.15)**2)*60):0);
  k.rect(0,y-(fin?0:8),1280,fin?84:150,K);if(!fin)k.layer({x:0,y:16},()=>tick());else tick();function tick(){
  k.text('VALUATION',40,y+53,{size:29,font:'Archivo Black',weight:400,fill:plain?'#ffffff':Y,align:'left',small:true});
  let x=262;for(const c of s){const w=c===','?18:44;if(c!==','){k.rect(x,y+10,w-3,64,plain?'#2a2a2a':'#242424');}
    k.text(c,x+(w-3)/2,y+66,{size:58,font:'Anton',weight:400,fill:v===11?P:Wt,quiet:true,scale:1+hit*.1});
    if(c!==',')k.rect(x,y+41,w-3,2.5,K);x+=w}
  if(k.t>=8&&k.t<12.9)return;
  // stair chart
  const lv=k.clamp((Math.log(v)-Math.log(2e5))/(Math.log(96e9)-Math.log(2e5)));
  for(let j=0;j<9;j++){const h=8+j*7.2,on=lv*9>=j+.2;k.rect(952+j*33,y+76-h,27,h,on?(j===8?P:Y):'#333333')}
  if(big&&k.t<8&&lv<.99)k.layer({x:952+lv*8*33+14,y:y-24+k.wave(3)*3,rot:0},()=>{k.poly([[-22,14],[0,-18],[22,14]],P,{stroke:K,width:5,join:'miter'})});
  }
}
function chrome(k,color=Wt){
  k.rect(0,0,1280,56,K);k.rect(0,56,1280,46,color);k.rect(0,100,1280,6,K);
  for(let i=0;i<3;i++)k.rect(24+i*30,69,20,20,[P,Y,Wt][i],{stroke:K,width:4,join:'miter'});
  k.rect(130,65,760,28,Wt,{stroke:K,width:4,join:'miter'});k.text("dougs-sandwiches.example",146,86,{size:18,font:'DejaVu Sans Mono',weight:700,fill:K,align:'left',small:true});
  k.text("DOUG'S",1250,88,{size:27,font:'Archivo Black',weight:400,fill:K,align:'right',small:true});
  k.text('PIVOTLY',1250,39,{size:26,font:'Archivo Black',weight:400,fill:Y,align:'right',small:true});
}

// ---------------------------------------------------------------- scenes
function site(k){
  backdrop(k);const i=now(k),n=NOUNS[i],enter=k.p(0,.35,'back');
  props(k,i);
  const hit=k.t>=n.at&&i?Math.exp(-(k.t-n.at)*8):0;
  // first tag
  k.layer({y:-160*(1-enter)},()=>slab(k,56,130,i>2?296:270,66,Wt,{off:7,rot:i%2?2:-1},()=>k.text('WE ARE '+n.a,0,17,{size:45,font:'Archivo Black',weight:400,fill:K,quiet:true})));
  // the slot
  const W=622,H=212,x=56,y=208;
  k.layer({x:-760*(1-k.p(.05,.42,'back'))},()=>slab(k,x,y,W,H,n.box,{off:13,border:9,rot:n.tilt,scale:1+hit*.07},()=>{
    k.layer({clip:[-W/2+4,-H/2+4,W-8,H-8]},()=>{
      const next=NOUNS.find(m=>k.t<m.at&&k.t>=m.at-.3),land=i&&k.t<n.at+.2;
      if(next&&k.t<next.at-.1){const u=k.ease.in(k.clamp((k.t-next.at+.3)/.2));k.layer({y:-H*1.6*u},()=>{fill(k,n.word,W,H,n.ink);k.layer({y:H},()=>fill(k,JUNK[i*2],W,H,n.ink))});}
      else if(land){const u=k.ease.back(k.clamp((k.t-n.at+.1)/.26));k.layer({y:H*(1-u)},()=>{fill(k,n.word,W,H,n.ink,{quiet:false});k.layer({y:-H},()=>fill(k,JUNK[i*2-1],W,H,n.ink))});}
      else fill(k,n.word,W,H,n.ink,{quiet:false});
      k.rect(-W/2,-1.5,W,3,n.box==='#0b0b0b'?'#3a3a3a':K,{alpha:.55});
    });
    for(const s of [-1,1])k.poly([[s*(W/2-2),-16],[s*(W/2-24),0],[s*(W/2-2),16]],n.box===K?P:K);
  }));
  // second tag
  k.layer({y:240*(1-k.p(.12,.5,'back'))},()=>slab(k,56,436,480,64,K,{off:0,border:0,rot:i%2?-1:0},()=>k.text('SANDWICH COMPANY',0,14,{size:41,max:448,font:'Archivo Black',weight:400,fill:Wt,quiet:k.t>1.8})));
  sandwich(k);
  // stale stamp
  if(k.t>.95&&k.t<1.95)k.layer({x:470,y:236,rot:-11,scale:k.tween(.95,1.12,2.6,1,'expoOut')},()=>{k.rect(-150,-40,300,80,P,{stroke:K,width:8,join:'miter'});k.text('SO 2021',0,20,{size:56,font:'Archivo Black',weight:400,fill:Wt})});
  // the only button
  if(k.t>1.3){const last=[2,3,4,5].findLast(a=>k.t>=a-.14),down=last!=null&&k.t<last+.06?9:0,s=k.p(1.3,1.55,'back');
    k.layer({x:556+62,y:542,scale:s},()=>{k.rect(-112+10,-34+10,224,68,K);k.layer({x:down,y:down},()=>{k.rect(-112,-34,224,68,P,{stroke:K,width:7,join:'miter'});k.text('PIVOT',0,18,{size:50,font:'Archivo Black',weight:400,fill:Wt})})});
    const cx=k.tween(1.45,1.8,980,668,'inOut'),cy=k.tween(1.45,1.8,700,548,'inOut');k.cursor(cx+down*.6,cy+down*.6,{scale:2})}
  ticker(k);chrome(k,i===2?Y:Wt);
}
function zero(k){                                                // 6 to 7.8
  k.bg(Y);const u=k.p(5.9,6.15,'expoOut');k.poly([[1280*(1-u),0],[1280,0],[1280,720],[1280*(1-u)-140*u,720]],P);
  k.layer({clip:c=>{c.rect(0,106,1280,484)}},()=>{for(let j=0;j<14;j++){const a=j/14*TAU+k.t*.25;k.poly([[SX,SY],[SX+900*Math.cos(a),SY+900*Math.sin(a)],[SX+900*Math.cos(a+.22),SY+900*Math.sin(a+.22)]],j%2?Y:Wt,{alpha:u})}});
  // inspection brackets
  const g=k.tween(6.1,6.5,90,0,'back');for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const x=SX+a*(288+g),y=SY-20+b*(212+g*.4);k.line([[x-a*54,y],[x,y],[x,y-b*54]],K,14,{join:'miter',cap:'butt'})}
  const scan=SY-20+Math.sin((k.t-6)*3.6)*190;
  sandwich(k);k.rect(SX-284,scan,568,7,K);
  k.layer({x:-700*(1-k.p(5.95,6.3,'back'))},()=>slab(k,56,132,560,290,K,{off:0,border:0,rot:-2},()=>{const sx=1.18;k.layer({sx},()=>k.text('0%',0,104,{size:290,font:'Archivo Black',weight:400,fill:Y}))}));
  k.layer({y:360*(1-k.p(6.2,6.55,'back'))},()=>slab(k,56,448,560,96,Wt,{off:11,border:8,rot:1},()=>k.text('SANDWICH CHANGES',0,17,{size:50,max:508,font:'Archivo Black',weight:400,fill:K})));
  ticker(k);chrome(k);
}
function honest(k){                                              // 7.8 to 10: an unstyled page
  const s={font:'Gelasio',weight:400,fill:'#000000',align:'left'};
  k.bg('#ffffff');sandwich(k);
  const on=k.p(8,8.14,'inOut');
  k.layer({y:0},()=>{k.text('Honest mode',56,176,{...s,font:'Inter',weight:600,size:30});k.toggle(300,166,on,{w:78,h:42,off:'#bdbdbd',color:'#111111'})});
  if(k.t>=8.1){k.text('We make sandwiches.',56,300,{...s,size:58});k.line([[56,330],[600,330]],'#999999',1.5);k.text('Ham',56,376,{...s,size:32,small:true});k.text('$11',600,376,{...s,size:32,align:'right',small:true})}
  if(k.t>=9.3){const down=k.t>=9.8?8:0;k.layer({x:172,y:452,scale:k.p(9.3,9.5,'back')},()=>{k.rect(-106,-34,232,84,K);k.layer({x:down,y:down},()=>{k.rect(-116,-44,232,84,P,{stroke:K,width:7,join:'miter'});k.text('UNDO!',0,16,{size:54,font:'Archivo Black',weight:400,fill:Wt})})})}
  const c=k.keys([[7.8,[330,560]],[7.98,[322,172]],[9.2,[336,190]],[9.55,[250,470],'inOut'],[9.62,[240,462]]]),j=k.t>9.25&&k.t<9.55?k.wave(14)*5:0;k.cursor(c[0]+j,c[1],{scale:2});
  ticker(k,{plain:true});
  k.rect(0,0,1280,56,K);k.rect(0,56,1280,46,'#e3e3e3');k.rect(0,101,1280,1.5,'#777777');k.text('dougs-sandwiches.example',146,86,{size:18,font:'DejaVu Sans Mono',weight:400,fill:'#333333',align:'left',small:true});
}
function endCard(k){
  k.bg(Y);const u=k.p(9.95,10.25,'expoOut');
  k.poly([[1280-560*u,0],[1280,0],[1280,720],[1280-700*u,720]],Wt);k.line([[1280-560*u,0],[1280-700*u,720]],K,12);
  k.layer({clip:c=>{c.beginPath();c.moveTo(730,0);c.lineTo(1280,0);c.lineTo(1280,590);c.lineTo(620,590);c.closePath()}},()=>{for(let x=0;x<17;x++)for(let y=0;y<13;y++){const r=9*k.clamp((x+y)/26)*(1+.25*k.wave(.5,(x+y)*.06));k.circle(650+x*40+(y%2)*20,60+y*42,r,P)}});
  // split-flap logo
  [...'PIVOTLY'].forEach((c,i)=>{
    const land=10+i*.0625+.12,w=82,x=54+i*92,y=132,h=196,cyc='ZQXKWJV';
    k.layer({y:-420*(1-k.p(9.95+i*.03,10.12+i*.05,'out'))},()=>{
      k.rect(x,y,w,h,i===4?P:K,{stroke:K,width:4,join:'miter'});
      const spin=k.t<land,ch=spin?cyc[(Math.floor(k.t*20)+i)%7]:c,q=spin?(k.t*20)%1:k.p(land,land+.16,'back');
      k.layer({x:x+w/2,y:y+h/2,sy:Math.max(.08,spin?Math.abs(Math.cos(q*Math.PI)):q)},()=>{const s={size:150,font:'Archivo Black',weight:400},m=k.measure(ch,s);k.layer({sx:Math.min(1.7,72/m),y:76,sy:1.4},()=>k.text(ch,0,0,{...s,fill:i===4?K:Wt,quiet:true}))});
      k.rect(x,y+h/2-2,w,4,i===4?K:'#444444');k.rect(x-1,y+h/2-11,7,22,Y);k.rect(x+w-6,y+h/2-11,7,22,Y);
    });
  });
  if(k.t>10.7)k.layer({x:-700*(1-k.p(10.7,10.98,'back'))},()=>slab(k,52,362,500,82,Wt,{off:9,border:7},()=>k.text('Same company.',0,17,{size:54,font:'Archivo Black',weight:400,fill:K})));
  if(k.t>11.2)k.layer({x:-700*(1-k.p(11.2,11.48,'back'))},()=>slab(k,150,464,420,86,P,{off:9,border:7,rot:-2},()=>k.text('New noun.',0,19,{size:62,font:'Archivo Black',weight:400,fill:Wt})));
  const bite=k.t<12.5?0:k.t<12.62?.5:1;sandwich(k,bite);
  if(bite)for(let i=0;i<14;i++){const q=k.t-12.5,vx=60+k.rnd(i)*230,vy=-260*k.rnd(i,1)-60,x=SX+170+vx*q,y=SY-40+vy*q+900*q*q;if(y<588)k.layer({x,y,rot:q*500*(k.rnd(i,2)-.5)},()=>k.rect(-7,-7,8+k.rnd(i,3)*10,12,i%4?'#f3b356':P,{stroke:K,width:3}))}
  if(k.t>=13)k.layer({x:SX-30,y:SY+72,rot:-7,scale:k.tween(13,13.18,3,1,'expoOut')},()=>{k.rect(-256+10,-54+10,512,108,K);k.rect(-256,-54,512,108,K,{stroke:Y,width:8,join:'miter'});k.text('DISRUPTED',0,27,{size:76,font:'Archivo Black',weight:400,fill:Y})});
  ticker(k);
  k.legal('Pivotly does not affect the sandwich. Nouns may go down as well as up. Honest mode is being removed in the next release.',{fill:'#000000',y:702,size:17});
}

export default defineAd({
  id:'pivotly',title:'PIVOTLY',tagline:'Same company. New noun.',seconds:15,
  draw(k){
    const jolt=[2,3,4,5,6,10,13].reduce((a,b)=>k.t>=b?Math.exp(-(k.t-b)*16)*5:a,0);
    k.layer({y:jolt},()=>{if(k.t<5.92)site(k);else if(k.t<7.75)zero(k);else if(k.t<9.9)honest(k);else endCard(k)});
  },
  sound(s){
    const stab='E4+G4+C5:2 -:2 E4+G4+C5:1 -:3';
    s.music({bpm:120,chords:'C C F G',beatsPerChord:2,
      drums:{kick:'X..x..x.X..x..x.',clap:'....X.......X.xx',hat:'x.xxx.xxx.xxx.xx',cow:'..............x.'},
      parts:[{voice:'acid',mode:'root',octave:2,pattern:'X..x.xx.X..x.xx.',gain:.62,length:1.3},{voice:'pluck',mode:'arp',octave:5,pattern:'x.x.x.x.x.x.x.x.',gain:.2,from:2}],
      melody:[{voice:'brass',at:2,gain:.34,notes:`${stab} F4+A4+C5:2 -:2 F4+A4+C5:1 -:3 G4+B4+D5:2 -:2 G4+B4+D5:1 -:3 C5+E5+G5:2 -:2 C5+E5+G5:1 -:3 F4+A4+C5:2 -:2 F4+A4+C5:2 -:2 G4+B4+F5:2 -:2 G4+B4+F5:1`}]},{to:7.9,gain:.6,fadeOut:.04});
    s.music({bpm:120,chords:'C C F G C',beatsPerChord:2,
      drums:{kick:'X..x..x.X..x..x.X..x..x.X.......................',clap:'....X.......X.......X...X.......................',hat:'x.xxx.xxx.xxx.xxx.xxx.xx........................'},
      parts:[{voice:'acid',mode:'root',octave:2,pattern:'X..x.xx.X..x.xx.',gain:.6,to:2.45},{voice:'acid',mode:'root',octave:2,pattern:'X..x.xx.',gain:.6,from:3.1,to:4}],
      melody:[{voice:'brass',gain:.4,notes:'C5:1 E5:1 G5:2 E5:2 C5+G5:4 -:14 C4+E4+G4+C5:1 -:3 E4+G4+B4+E5:3 -:1 C4+E4+G4+C5:9'},{voice:'bell',at:4,gain:.25,notes:'C6:8'}]},{from:10,gain:.62,fadeOut:.4});
    s.q('impact_slap',.97,{gain:.4});s.q('commercial_pop',1.32,{gain:.4});
    for(const [i,a] of [2,3,4,5].entries()){s.q('clipboard_clack',a-.13,{gain:.45,rate:1+i*.08});s.q('whoosh_fast',Math.max(0,a-.32),{gain:.22,rate:1.2});s.q('commercial_sparkle',a+.05,{gain:.12+i*.05,rate:.9+i*.15})}
    s.q('impact_boom',5.98,{gain:.3});
    s.bed('fridge_groan',7.9,9.9,.05);
    s.q('light_switch',7.99,{gain:.6});s.q('sub_drop',8.45,{gain:.42,to:9.2,fadeOut:.1});s.q('cup_set_down',9.14,{gain:.55});
    s.q('commercial_pop',9.32,{gain:.3});s.q('light_switch',9.8,{gain:.6});s.q('impact_boom',10,{gain:.35});
    for(let i=0;i<7;i++)s.q('light_switch',10.1+i*.0625,{gain:.3,rate:1.1+i*.05});
    s.q('impact_slap',10.85,{gain:.25});s.q('impact_slap',11.35,{gain:.3});
    s.q('carton_thump',12.5,{gain:.6,rate:1.5});s.q('paper_tear',12.52,{gain:.35,rate:1.6});s.q('impact_metal_clang',13,{gain:.18});s.q('gameshow_jackpot',13.15,{gain:.16,to:14.6,fadeOut:.4});
  }
});
