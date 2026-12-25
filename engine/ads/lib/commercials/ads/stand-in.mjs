// STAND-IN: watch the bottom-right tile. The intern has had a hand up since the first frame.
import {defineAd,rig} from '../kit.mjs';

const CREAM='#f8f3e8',SAND='#ebe1cd',TEAL='#12897f',DEEP='#0c4a4c',MINT='#bfe3da',CORAL='#ff6b57',PEACH='#ffd0c2',W='#ffffff';
const F='Poppins';
// Grid order, left to right, top to bottom. `at` is when the tile flips to a robot.
const TILES=[
  {h:'h0',r:'r0',at:4.5,bg:MINT,motion:'nod',rs:1.42},
  {h:'h1',r:'r1',at:5.25,bg:PEACH,motion:'think',rs:1.3},
  {h:'h2',r:'r2',at:4.75,bg:'#dcebe4',motion:'lean-mic',rs:1.42},
  {h:'h3',r:'r3',at:5.5,bg:PEACH,motion:'auto',rs:1.22},
  {h:'me',r:'main',at:1.62,bg:MINT,motion:'nod',rs:1.3},
  {h:'h4',r:'r4',at:5,bg:'#ffe3c9',motion:'skeptical',rs:1.22},
  {h:'h5',r:'r5',at:5.75,bg:'#dcebe4',motion:'deadpan',rs:1.28},
  {h:'h6',r:'r6',at:6,bg:MINT,motion:'nod',rs:1.42},
  {h:'intern',bg:PEACH}
];
const TW=320,TH=186,GX=40,GY=62,GAP=12,pos=i=>[GX+(i%3)*(TW+GAP)+TW/2,GY+Math.floor(i/3)*(TH+GAP)+TH/2];

function tie(k,s,color=CORAL){                                     // in actor units, hung at the collar
  k.layer({y:-292*s,scale:s,rot:k.wave(.5)*2},()=>{k.poly([[-13,8],[13,8],[21,68],[0,90],[-21,68]],color);k.poly([[0,8],[13,8],[21,68],[0,90]],'#00000018');k.line([[-14,36],[15,24]],'#ffffffa0',5);k.line([[-17,56],[18,42]],'#ffffffa0',5);k.poly([[-14,-9],[14,-9],[9,11],[-9,11]],color);k.poly([[-9,11],[9,11],[8,7],[-8,7]],'#00000030')});
}
function robot(k,id,x,faceY,s,{from=0,i=0}={}){const y=faceY+345*s;k.actor(id,x,y,s,{motion:'nod',from,shadow:false});k.layer({x,y},()=>tie(k,s,i%2?DEEP:CORAL))}
function hand(k,x,y,s=1,rot=0){                                    // raised-hand badge
  k.layer({x,y,scale:s},()=>{k.circle(0,0,25,CORAL,{stroke:W,width:4});k.layer({rot},()=>{for(const [a,b,c] of [[-8,-11,4],[-2.7,-15,4],[2.7,-14,4],[8,-10,4]])k.line([[a,6],[a,b]],W,4.6);k.rr(-10.5,-3,21,17,7,W);k.line([[9,8],[15,1]],W,5)})});
}
function mic(k,x,y,off=true,s=1){k.layer({x,y,scale:s},()=>{k.circle(0,0,15,off?CORAL:TEAL);k.rr(-4,-9,8,13,4,W);k.arc(0,0,7.5,90,270,{stroke:W,width:2});if(off)k.line([[-8,-8],[8,8]],W,2.6)})}
function shell(k,w,h,bg,fn,{border=0,color=TEAL}={}){k.rr(-w/2,-h/2+6,w,h,26,'#0c4a4c22');k.layer({clip:[-w/2,-h/2,w,h,26]},()=>{k.rect(-w/2,-h/2,w,h,bg);k.circle(w*.3,h*.42,h*.62,'#ffffff55');k.circle(-w*.42,-h*.35,h*.3,'#ffffff40');fn()});if(border)k.rr(-w/2,-h/2,w,h,26,null,{stroke:color,width:border})}
function great(k,x,y,s,o={}){k.bubble('Great point.',x,y,{fill:o.fill??DEEP,ink:W,size:o.size??25,scale:s,font:F,weight:600,side:o.side??'left'})}
const night=k=>k.on(6.5,8.8)?k.clamp(-Math.sin((k.t-6.5)/2.3*Math.PI*4-.4)):0;   // two tidy nights

function tile(k,i){
  const T=TILES[i],[x,y]=pos(i),u=T.r?k.p(T.at,T.at+.34,'inOut'):0,sx=Math.max(.02,Math.abs(Math.cos(u*Math.PI))),bot=u>.5,lift=Math.sin(u*Math.PI);
  k.layer({x,y:y-lift*14,sx,scale:1+lift*.08},()=>{
    shell(k,TW,TH,bot?(i%2?PEACH:MINT):T.bg,()=>{
      if(bot)robot(k,T.r,0,-14,T.rs,{from:T.at+.2-(i%3)*.18,i});
      else if(i===8){k.actor('intern',0,-8+345*1.42,1.42,{motion:'auto',emotion:k.t>7.6?'exhausted':'nervous',shadow:false,rot:Math.sin(k.t*2.2)*1.2})}
      else k.actor(T.h,i===4?0:0,(i===4?-2+Math.max(0,k.wave(.45,.2))*7:-10)+345*1.42,1.42,{motion:i===4?'auto':T.motion,emotion:i===4?'exhausted':i%2?'impatient':'neutral',shadow:false,rot:i===4?k.wave(.45,.2)*1.4:0});
      const n=night(k);if(n)k.rect(-TW/2,-TH/2,TW,TH,'#0a2c48',{alpha:n*.62});
      if(i===8&&k.t>7.5){const g=k.p(7.5,8.2);for(let j=0;j<4;j++)k.line([[TW/2,-TH/2],[TW/2-78*g*Math.cos(j*.52),-TH/2+78*g*Math.sin(j*.52)]],'#ffffffd0',2);for(const r of [26,48,68])k.arc(TW/2,-TH/2,r*g,180,270,{stroke:'#ffffffd0',width:2})}
    },bot?{border:5}:{});
    mic(k,-TW/2+24,TH/2-23,!bot);
    if(i===4&&!bot){k.rr(TW/2-66,-TH/2+15,42,21,6,W,{stroke:DEEP,width:3.5});k.rr(TW/2-22,-TH/2+21,5,9,2,DEEP);k.rr(TW/2-62,-TH/2+19,7,13,2,CORAL,{alpha:.65+.35*k.wave(1.4)})}
  });
  if(i===8)hand(k,x+TW/2-34,y+TH/2-34+(k.t<6.5?k.wave(1.1)*2:0),1,k.wave(1.1)*(k.t<6.6?14:5)+(k.t>8?28:0));
  if(T.r)k.ring(x,y,T.at+.15,{color:CORAL,r:190,width:12});
}
function stat(k,y,label,v,color){k.rr(1050,y,190,122,24,W);k.text(label,1145,y+36,{size:20,font:F,weight:600,fill:DEEP,small:true});k.text(v,1145,y+104,{size:66,font:F,weight:800,fill:color,quiet:true})}
function room(k){
  k.bg(CREAM);k.circle(1210,640,240,PEACH);k.circle(30,700,210,MINT);k.circle(640,-190,300,SAND);
  const flipped=TILES.filter(T=>T.r&&k.t>=T.at+.17).length,days=k.t>8.2?'9d 04h':k.t>7.6?'3d 11h':k.t>6.6?k.count(6.6,7.4,1,6)+'h 02m':'58:'+String(Math.floor(k.t*3)%60).padStart(2,'0');
  k.text('Quick sync',330,42,{size:25,font:F,weight:700,fill:DEEP,align:'left',small:true});
  k.circle(1068,33,7,CORAL,{alpha:.6+.4*k.wave(.8)});k.text(days,1240,43,{size:27,font:F,weight:700,fill:CORAL,align:'right',quiet:true});
  const pop=a=>1+.25*Math.exp(-Math.max(0,k.t-a)*8);
  stat(k,62,'Humans',9-flipped,CORAL);stat(k,196,'Stand-Ins',flipped,TEAL);
  // the office plant, which is also in this meeting
  const wilt=k.p(6.6,8.6,'inOut');k.rr(1050,330,190,316,24,MINT);k.layer({clip:[1050,330,190,316,24]},()=>{k.circle(1145,450,88,'#ffffff70');
    for(let j=0;j<7;j++){const a=(-66+j*22)*(1+wilt*.75)+k.wave(.3,j*.1)*2;k.layer({x:1145,y:566,rot:a},()=>{const l=148-Math.abs(j-3)*16-wilt*34;k.ctx.beginPath();k.ctx.moveTo(0,0);k.ctx.quadraticCurveTo(-24,-l*.6,0,-l);k.ctx.quadraticCurveTo(24,-l*.6,0,0);k.ink(wilt>.6?'#b08a4b':j%2?TEAL:'#2aa392')})}
    k.poly([[1098,556],[1192,556],[1180,646],[1110,646]],CORAL);k.rr(1090,548,110,24,8,'#e85643');const n=night(k);if(n)k.rect(1050,330,190,316,'#0a2c48',{alpha:n*.62})});
  // toolbar
  for(let j=0;j<4;j++)k.rr(414+j*66,660,54,40,20,j===3?CORAL:W);
  mic(k,441,680,true,.86);k.rr(495,672,22,16,4,DEEP);k.poly([[518,680],[527,673],[527,687]],DEEP);for(let j=0;j<3;j++)k.circle(565+j*8,680,3,DEEP);k.line([[628,680],[650,680]],W,6);
  for(let i=0;i<9;i++)tile(k,i);
}

function hook(k){
  const z=k.tween(0,1.6,2.05,2.3,'inOut');
  k.cam({x:532,y:357+8,zoom:z},()=>room(k));
  k.layer({alpha:1},()=>k.bubble("Let's circle back.",52,96,{fill:DEEP,ink:W,size:37,scale:k.inOut(.02,1.62,.3,.12),font:F,weight:600,maxWidth:600}));
  const s=k.inOut(.35,2.15,.32,.15);if(s)k.layer({x:640,y:604,scale:s*(k.on(1.5,1.62)?.93:1)},()=>{k.rr(-222,-41,444,92,46,'#0c4a4c30');k.rr(-222,-46,444,92,46,CORAL);k.text('Send my Stand-In',0,14,{size:40,font:F,weight:700,fill:W})});
  k.ring(640,604,1.5,{color:CORAL,r:330,width:16});
  const c=k.keys([[.7,[1130,760]],[1.4,[790,612]]]);if(k.t<2)k.cursor(c[0],c[1],{scale:k.on(1.5,1.62)?1.9:2.2});
}
function relief(k){                                                // 2.15 to 4.1
  k.bg(CREAM);const u=k.p(2.0,2.55,'expoOut');
  k.layer({clip:[640+640*(1-u),-10,660,740]},()=>{
    k.rect(640,-10,660,740,'#22a99c');
    for(let j=0;j<9;j++){const c=k.ctx;c.beginPath();for(let x=620;x<=1300;x+=20){const y=44+j*88+Math.sin(x*.018+j*1.7+k.t*2)*11;x===620?c.moveTo(x,y):c.lineTo(x,y)}k.ink(null,{stroke:'#59c6b8',width:j%2?6:10})}
    k.layer({x:985+k.wave(.16)*12,y:462+k.wave(.22,.2)*8,rot:14+k.wave(.18)*4,scale:k.tween(2.15,2.7,1.08,.8,'back')},()=>{
      k.rr(-134,-262,292,580,70,'#0c4a4c30');k.rr(-146,-280,292,580,70,CORAL);for(let j=0;j<5;j++)k.rr(-122+j*52,-176,34,450,17,j%2?'#ff8a78':PEACH);k.rr(-112,-262,224,76,34,W);
      k.actor('me',0,262,1.22,{motion:'float',from:2,emotion:'warm',shadow:false,feet:false});
      k.layer({x:0,y:262-345*1.22-8},()=>{k.rr(-31,-8,28,20,8,DEEP);k.rr(3,-8,28,20,8,DEEP);k.line([[-6,-3],[6,-3]],DEEP,5);k.line([[-24,-3],[-16,-3]],MINT,3);k.line([[10,-3],[18,-3]],MINT,3)});
    });
    k.layer({x:1204,y:560+k.wave(.3)*8,rot:k.wave(.2)*8},()=>{k.circle(0,0,52,W);k.arc(0,0,39,0,360,{stroke:CORAL,width:18,dash:[31,31]});k.circle(0,0,22,'#22a99c')});
  });
  k.layer({x:330-700*(1-k.p(2.02,2.45,'back')),y:404},()=>{shell(k,492,372,MINT,()=>robot(k,'main',0,-10,2.45,{from:2.2}),{border:9});mic(k,-206,146,false,1.4)});
  k.kinetic('Here.',84,158,{start:2.25,style:'rise',size:104,font:F,weight:800,fill:DEEP,align:'left'});
  k.kinetic('Not here.',690,158,{start:2.65,style:'rise',size:104,font:F,weight:800,fill:W,align:'left',maxWidth:900});
  great(k,190,610,k.p(3,3.3,'back'),{size:36});
}
function cascade(k){
  const z=k.tween(4.1,4.9,1.75,1,'inOut'),x=k.tween(4.1,4.9,532,640,'inOut'),y=k.tween(4.1,4.9,357,360,'inOut');
  k.cam({x,y,zoom:z},()=>{room(k);
    TILES.forEach((T,i)=>{if(!T.r)return;const [a,b]=pos(i),at=i===4?4.35:T.at+.4,s=k.inOut(at,6.62+i*.02,.26,.16);if(s)great(k,a-TW/2+44,b+TH/2-62,s)})});
  // time passes
  const v=k.p(6.55,6.85,'back')*(1-k.p(8.62,8.8,'in'));
  if(v>0)k.layer({x:640,y:356,scale:v,rot:-3},()=>{
    k.rr(-392,-88,784,190,95,'#0c4a4c40');k.rr(-392,-98,784,190,95,CORAL);
    k.circle(-296,-3,66,W);for(let j=0;j<12;j++)k.layer({x:-296,y:-3,rot:j*30},()=>k.rect(-2,-58,4,10,DEEP));
    k.layer({x:-296,y:-3,rot:(k.t-6.55)*430},()=>k.line([[0,0],[0,-46]],DEEP,7));k.layer({x:-296,y:-3,rot:(k.t-6.55)*70},()=>k.line([[0,0],[0,-29]],DEEP,9));k.circle(-296,-3,7,CORAL);
    const s=k.t<7.55?['6 hours later',6.7]:k.t<8.15?['Day 3',7.55]:['Day 9',8.15];
    k.layer({clip:[-215,-92,580,178]},()=>k.text(s[0],72,26+(1-k.p(s[1],s[1]+.22,'back'))*110,{size:s[1]<7?70:104,font:F,weight:800,fill:W}));
  });
}
function mail(k){                                                  // 8.8 to 11
  k.bg(CREAM);k.cam({zoom:k.tween(8.8,9.3,1,.86),rot:0},()=>room(k));k.bg('rgba(12,74,76,.72)');
  const y=k.tween(8.8,9.2,900,0,'back');
  // envelope back, letter, envelope front
  k.layer({y,rot:0},()=>{
    k.rr(190,300,900,470,30,'#0a3b3d');k.poly([[196,318],[640,60],[1084,318]],'#0a3b3d');
    const up=k.tween(9.05,9.5,330,0,'back');
    k.layer({y:up},()=>{k.rr(238,66,804,600,26,W);k.rr(238,66,804,96,26,TEAL);k.rect(238,130,804,32,TEAL);k.text('Meeting summary',282,127,{size:38,font:F,weight:700,fill:W,align:'left',small:true});
      hand(k,0,-900);k.text('9 days',998,126,{size:27,font:F,weight:600,fill:MINT,align:'right',small:true});
      [['Points made','4,016'],['Great points','4,016'],['Decisions','0']].forEach(([a,b],i)=>{const q=k.p(9.3+i*.1,9.55+i*.1);k.layer({x:(1-q)*-40,alpha:q},()=>{k.text(a,282,212+i*46,{size:28,font:F,weight:500,fill:DEEP,align:'left',small:true});k.text(b,998,212+i*46,{size:28,font:F,weight:700,fill:i===2?CORAL:TEAL,align:'right',small:true});k.rect(282,226+i*46,716,2,SAND)})});
    });
    const c=k.ctx;c.beginPath();c.moveTo(190,520);c.lineTo(640,650);c.lineTo(1090,520);c.lineTo(1090,770);c.lineTo(190,770);c.closePath();k.ink(MINT);k.line([[190,520],[640,650],[1090,520]],'#8ccabd',5);
  });
  if(k.t>9.35)k.layer({x:640,y:424,scale:k.p(9.35,9.65,'back')},()=>{k.rr(-386,-70,772,150,30,'#0c4a4c30');k.rr(-386,-78,772,150,30,PEACH);k.rr(-362,-56,44,44,12,W,{stroke:CORAL,width:6});
    k.text('Action item:',-300,-23,{size:32,font:F,weight:600,fill:'#b93b2a',align:'left'});k.text('schedule another meeting.',-362,42,{size:49,font:F,weight:800,fill:DEEP,align:'left',max:724});
    if(k.t>10.25)k.trace([[-354,-36],[-341,-22],[-314,-58]],k.p(10.25,10.45),TEAL,10)});
}
function endCard(k){                                               // 11 to 15
  k.bg(CREAM);const u=k.p(10.95,11.4,'expoOut');k.circle(1110,390,520*u,TEAL);k.circle(1235,40,130*u,CORAL);k.circle(40,720,170*u,MINT);
  // lock-up: the I is wearing the tie
  const L=(s,x,y,a,fill=DEEP)=>k.layer({y:(1-k.p(a,a+.35,'back'))*60,alpha:k.p(a,a+.12)},()=>k.text(s,x,y,{size:168,font:F,weight:800,fill,align:'left',tracking:-4,quiet:true}));
  L('STAND',54,268,11.0);L('N',254,428,11.3);
  k.layer({x:92,y:370,sx:k.p(11.15,11.45,'back')},()=>k.rr(-34,-14,72,28,14,CORAL));
  k.layer({x:196,y:310,rot:k.t<11.35?0:Math.sin((k.t-11.35)*9)*13*Math.exp(-(k.t-11.35)*1.7),scale:k.p(11.2,11.5,'back')},()=>{k.poly([[-23,0],[23,0],[14,28],[-14,28]],CORAL);k.poly([[-14,31],[14,31],[33,96],[0,124],[-33,96]],CORAL);k.line([[-20,66],[23,50]],W,8);k.line([[-26,92],[29,72]],W,8)});
  k.kinetic('Be there.',58,518,{start:11.45,style:'rise',size:52,font:F,weight:700,fill:TEAL,align:'left',stagger:.06});
  k.kinetic("Don't be there.",58,582,{start:11.75,style:'rise',size:52,font:F,weight:700,fill:CORAL,align:'left',stagger:.06});
  // the call
  const w=k.p(11.05,11.5,'back');k.layer({x:950,y:350,scale:w},()=>{
    k.rr(-262,-212,540,440,38,'#06303240');k.rr(-270,-226,540,440,38,W);
    ['r1','r4','r3'].forEach((r,i)=>k.layer({x:-127+(i%2)*254,y:-108+Math.floor(i/2)*205},()=>shell(k,242,193,i%3?MINT:PEACH,()=>robot(k,r,0,-14,1.3,{from:11-i*.2,i}))));
    const v=k.p(12.45,12.8,'back');k.layer({x:127*(1-v),y:97*(1-v)-6*v,scale:k.mix(.46,1,v)},()=>{shell(k,516,410,PEACH,()=>{k.actor('intern',-10*v,k.mix(20,-62,v)+345*2.15,2.15,{motion:'auto',emotion:'nervous',shadow:false,say:[12.95,13.85,'Is anyone here real?'],gaze:'camera'})},{border:7,color:CORAL});
      hand(k,206,-142,1.6,k.wave(1.2)*12);if(v<.6)return;
      k.rr(-240,-188,330,42,21,DEEP);k.text('Hand up since 9:00 a.m.',-75,-159,{size:23,font:F,weight:600,fill:W})});
  });
  if(k.t>12.9)k.bubble('Is anyone here real?',800,58,{fill:DEEP,ink:W,size:37,scale:k.p(12.9,13.15,'back'),font:F,weight:700,maxWidth:520});
  // the answer
  ['r1','main','r3'].forEach((r,i)=>{const p=k.p(13.95+i*.06,14.25+i*.06,'back');if(p<=0)return;const s=[1.3,1.42,1.2][i],x=752+i*196;k.layer({y:(1-p)*330},()=>{robot(k,r,x,[590,560,600][i],s,{from:14.05,i});});});
  const a=k.p(14.12,14.34,'back');if(a>0)k.layer({x:1010,y:424,scale:a,rot:-2},()=>{k.rr(-190,-36,380,86,30,CORAL);k.poly([[-62,44],[-24,44],[-54,76]],CORAL);k.text('Great point.',0,24,{size:52,font:F,weight:800,fill:W})});
  k.text('Attendance is not the same as being there. That is the whole product.',60,690,{size:18,font:'Liberation Sans Narrow',weight:400,fill:DEEP,align:'left',small:true});
}

export default defineAd({
  id:'stand-in',title:'STAND-IN',tagline:"Be there. Don't be there.",seconds:15,
  cast:{
    me:{name:'Worker',rig:rig('1121_athletic_loungewear')},intern:{name:'Intern',rig:rig('0936_petite_academic')},
    h0:{rig:rig('0557_broad_formal')},h1:{rig:rig('0264_slim_tailored')},h2:{rig:rig('088_athletic_tailored')},h3:{rig:rig('0620_average_knitwear')},h4:{rig:rig('174_stocky_formal')},h5:{rig:rig('186_plussize_academic')},h6:{rig:rig('052_petite_formal')},
    main:{rig:rig('2097_stocky_robot_crt_head')},r0:{rig:rig('2009_athletic_robot_security_sentry')},r1:{rig:rig('2015_petite_robot_toy_windup')},r2:{rig:rig('2020_stocky_robot_courier')},r3:{rig:rig('2073_plussize_robot_cassette_futurism')},r4:{rig:rig('2047_petite_robot_cassette_futurism')},r5:{rig:rig('2099_broad_robot_crt_head')},r6:{rig:rig('2032_athletic_robot_retro_tin')}
  },
  draw(k){
    if(k.t<2.12)hook(k);else if(k.t<4.1)relief(k);else if(k.t<8.8)cascade(k);else if(k.t<10.98)mail(k);else endCard(k);
    k.wipe(2.12,{type:'slide',color:CORAL,dur:.36});k.wipe(4.1,{type:'circle',color:TEAL,dur:.5});k.wipe(10.98,{type:'bars',colors:[TEAL,CORAL,MINT],dur:.6});
  },
  sound(s){
    s.music({bpm:120,chords:'C Am F G C F',
      drums:{clap:'....x..x....x...',kick:'x.......x.......',shaker:'-.x.-.x.-.x.-.x.'},
      parts:[
        {voice:'uke',pattern:'x..xx.xxx..xx.xx',octave:4,gain:.55,length:2,to:5.5},
        {voice:'bass',mode:'root',octave:2,pattern:'x.....x.x.......',gain:.42,length:2,to:6},
        {voice:'chip',mode:'arp',octave:5,pattern:'x...x...x...x...',gain:.13,from:4.5,to:5.5},
        {voice:'chip',mode:'arp',octave:5,pattern:'x.x.x.x.x.x.x.x.',gain:.26,from:5.5},
        {voice:'chip',mode:'root',octave:3,pattern:'x...x...x...x...',gain:.4,from:6,length:2}],
      melody:[
        {voice:'whistle',gain:.42,notes:'G5:3 E5:1 G5:2 A5:2 G5:4 E5:4 C5:3 E5:1 A5:4 G5:4 E5:4 A5:3 G5:1 F5:4'},
        {voice:'chip',at:5,gain:.3,notes:'A5:2 G5:2 F5:2 C5:2 B4:2 D5:2 G5:2 D5:2 B4:2 D5:2 G5:4 C5:2 E5:2 G5:2 E5:2 C5:2 E5:2 G5:4 F5:2 A5:2 C6:2 A5:2'}]},{to:11,gain:.55,fadeOut:.05});
    s.music({bpm:120,chords:'G C',beatsPerChord:2,drums:{clap:'....x...........................',kick:'x.......x.......................'},
      parts:[{voice:'uke',pattern:'x.x.x.x.x.......................',gain:.45,length:6,to:1.3}],
      melody:[{voice:'chip',gain:.28,notes:'G4:2 B4:2 D5:2 G5:2 E5+C5:5'},{voice:'marimba',gain:.4,notes:'G5:2 B5:2 D6:2 B5:2 C6:6'}]},{from:11,to:12.85,gain:.55,fadeOut:.35});
    s.music({bpm:120,chords:'C',melody:[{voice:'chip',gain:.35,notes:'E5:1 G5:1 C6:4'},{voice:'marimba',gain:.4,notes:'E5:1 G5:1 C6:4'}]},{from:14.1,gain:.42});
    s.bed('amb_office',0,2.1,.12);s.bed('amb_office',12.5,15,.22);
    s.q('commercial_pop',.05,{gain:.3});s.q('light_switch',1.5,{gain:.6});s.q('whoosh_fast',1.6,{gain:.35});s.q('water_splash',2.2,{gain:.3});s.q('commercial_pop',3.02,{gain:.3});
    for(const T of TILES)if(T.r&&T.at>4){s.q('commercial_pop',T.at+.14,{gain:.36,rate:.85+(T.at-4.5)*.3});}
    s.q('whoosh_fast',6.5,{gain:.3});s.q('gameshow_wheel_tick',6.7,{gain:.35});s.q('commercial_pop',7.55,{gain:.3});s.q('commercial_pop',8.15,{gain:.3,rate:.8});
    s.q('paper_rustle',8.9,{gain:.4});s.q('impact_thud',9.38,{gain:.3});s.q('gameshow_correct',10.25,{gain:.18,to:10.9});s.q('commercial_whoosh_in',10.7,{gain:.3});
    s.q('commercial_pop',12.5,{gain:.35});s.q('commercial_pop',12.92,{gain:.3,rate:1.3});s.q('commercial_pop',14.12,{gain:.4,rate:.8});
  }
});
