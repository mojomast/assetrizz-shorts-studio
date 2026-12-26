import {defineAd,rig} from '../kit.mjs';
// CRUNCHWATER: 1990s extreme sports drink. It is tap water. It crunches.

const CYAN='#12c6da',PURPLE='#43198c',DEEP='#1d0a45',YELLOW='#ffe23d',WHITE='#ffffff';
const F='Anton',B='Archivo Black';
const T={bottle:2,sip:4.5,crunch:6,lab:8,hall:10,hallCrunch:10.7,end:12,drip:13.5};

const type=(size,o={})=>({size,font:F,weight:400,italic:true,fill:WHITE,...o});
const after=(k,at,rate)=>k.t<at?0:Math.exp(-(k.t-at)*rate);
// Headline with a hard offset shadow, slammed in from oversize.
function slam(k,str,x,y,size,at,{fill=WHITE,shade=DEEP,rot=-4,max=1180,font=F}={}){
  if(k.t<at)return;const u=k.p(at,at+.18,'expoIn');
  k.layer({x,y,rot,scale:k.mix(2.4,1,u),alpha:.25+.75*u},()=>{
    const o=type(size,{font,max}),d=size*.07;
    k.text(str,d,size*.35+d,{...o,fill:shade,quiet:true});
    k.text(str,0,size*.35,{...o,fill,stroke:shade,width:size*.05});
  });
}
function squiggle(k,x,y,s,color,rot=0){
  k.layer({x,y,scale:s,rot},()=>k.line(Array.from({length:7},(_,i)=>[i*34-102,i%2?-22:22]),color,15,{cap:'round'}));
}
// Mall-carpet backdrop: tilted band, squiggles, triangles, all drifting.
function backdrop(k,base,band,bits=[YELLOW,WHITE]){
  k.bg(base);
  k.poly([[-80,520],[1360,180],[1360,470],[-80,810]],band);
  for(let i=0;i<16;i++){
    const x=(k.rnd(i)*1500+k.t*(30+40*k.rnd(i,1)))%1500-110,y=60+k.rnd(i,2)*620,c=bits[i%bits.length],r=k.rnd(i,3)*360+k.t*40*(i%2?1:-1);
    if(i%3===0)squiggle(k,x,y,.45+.3*k.rnd(i,4),c,r);
    else if(i%3===1)k.layer({x,y,rot:r},()=>k.poly([[0,-24],[22,16],[-22,16]],null,{stroke:c,width:7}));
    else k.circle(x,y,7+9*k.rnd(i,4),c);
  }
}
function jag(k,x,y,rx,ry,fill,{points=18,inner=.72,seed=0,...o}={}){
  k.poly(Array.from({length:points*2},(_,i)=>{const a=i/points*Math.PI,q=i%2?inner:1+.22*k.rnd(i,seed);return [x+Math.cos(a)*rx*q,y+Math.sin(a)*ry*q]}),fill,o);
}
function cracks(k,x,y,at,seed=0){
  const u=k.p(at,at+.16,'out');if(u<=0)return;
  for(let i=0;i<11;i++){
    let a=i/11*Math.PI*2+k.rnd(i,seed)*.4,px=x,py=y;const pts=[[x,y]];
    for(let j=0;j<6;j++){const l=60+90*k.rnd(i*7+j,seed+1);a+=(k.rnd(i*7+j,seed+2)-.5)*.7;px+=Math.cos(a)*l;py+=Math.sin(a)*l;pts.push([px,py])}
    k.trace(pts,u,DEEP,9,{cap:'butt'});k.trace(pts,u,WHITE,3.5,{cap:'butt'});
  }
}
// Water that breaks like a crisp: hard-edged shards.
function shards(k,x,y,at,{count=46,power=900,size=1}={}){
  const u=k.t-at;if(u<0||u>1.5)return;
  for(let i=0;i<count;i++){
    const a=k.rnd(i,5)*Math.PI*2,v=power*(.35+.65*k.rnd(i,6)),q=1-Math.exp(-u*3),s=(12+28*k.rnd(i,7))*size;
    k.layer({x:x+Math.cos(a)*v*q*.8,y:y+Math.sin(a)*v*q*.55+420*u*u,rot:u*500*(k.rnd(i,8)-.5),alpha:k.clamp((1.5-u)*3)},()=>
      k.poly([[-s,-s*.3],[s*.2,-s*.7],[s*.8,s*.1],[-s*.1,s*.6]],i%3?'#bff6ff':WHITE,{stroke:PURPLE,width:3}));
  }
}
// Squeeze bottle. Origin: centre of the base, 470 tall.
function bottle(k,x,y,s,{rot=0,fill=.86,label=true}={}){
  k.layer({x,y,scale:s,rot},()=>{
    const c=k.ctx;
    const shape=()=>{c.beginPath();c.moveTo(-92,0);c.quadraticCurveTo(-116,-4,-112,-44);c.quadraticCurveTo(-92,-150,-108,-240);c.quadraticCurveTo(-124,-330,-62,-372);c.lineTo(-52,-396);c.lineTo(52,-396);c.lineTo(62,-372);c.quadraticCurveTo(124,-330,108,-240);c.quadraticCurveTo(92,-150,112,-44);c.quadraticCurveTo(116,-4,92,0);c.closePath()};
    shape();k.ink('#d8fbffcc');
    k.layer({clip:()=>shape()},()=>{
      const top=-390*fill;c.beginPath();c.moveTo(-140,10);c.lineTo(-140,top);
      for(let px=-140;px<=140;px+=20)c.lineTo(px,top+7*Math.sin(px/38+k.t*7));
      c.lineTo(140,10);c.closePath();k.ink(k.lin(-120,0,120,0,'#0b8fc4','#5fe4f2','#0a7fb8'));
      for(let i=0;i<14;i++){const by=-((k.t*(40+50*k.rnd(i,1))+k.rnd(i,2)*330)%(330*fill));k.circle(-90+180*k.rnd(i),by,3+6*k.rnd(i,3),'#ffffff99')}
      k.rect(-84,-400,24,410,'#ffffff66');k.rect(66,-400,10,410,'#ffffff55');
    });
    shape();k.ink(null,{stroke:DEEP,width:7});
    k.rr(-64,-430,128,40,8,k.lin(-64,0,64,0,'#e0a800',YELLOW,'#e0a800'),{stroke:DEEP,width:6});
    for(let i=-44;i<=44;i+=22)k.rect(i-3,-424,6,28,'#1d0a4566');
    k.rr(-24,-470,48,42,10,PURPLE,{stroke:DEEP,width:6});
    if(label){
      k.layer({clip:()=>shape()},()=>{
        k.poly([[-130,-258],[130,-292],[130,-96],[-130,-62]],PURPLE);
        k.poly([[-130,-258],[130,-292],[130,-278],[-130,-244]],YELLOW);
        k.poly([[-130,-76],[130,-110],[130,-96],[-130,-62]],YELLOW);
      });
      k.layer({y:-178,rot:-7},()=>{
        k.text('CRUNCH',4,4,{...type(76,{max:194}),fill:CYAN,quiet:true});
        k.text('CRUNCH',0,0,{...type(76,{max:194}),fill:YELLOW,quiet:true});
        k.text('WATER',0,58,{...type(62,{max:190}),quiet:true});
      });
    }
    for(let i=0;i<22;i++){const dx=-92+184*k.rnd(i,11),dy=-20-340*k.rnd(i,12);if(dy<-276||dy>-90)k.ellipse(dx,dy,3+3*k.rnd(i,13),4+5*k.rnd(i,13),'#ffffffbb',{stroke:'#0a5f8a',width:1.2})}
  });
}
// Fist wrapped round the bottle, sleeve running off frame.
function hand(k,x,y,s,skin='#c98a62'){
  k.layer({x,y,scale:s},()=>{
    k.line([[40,40],[210,300]],DEEP,92);k.line([[40,40],[210,300]],skin,76);
    k.line([[120,160],[260,390]],DEEP,120);k.line([[120,160],[260,390]],PURPLE,104);
    for(let i=0;i<4;i++)k.rr(-92,-62+i*36,150,38,19,skin,{stroke:DEEP,width:6});
  });
}

function hook(k){                                                     // 0 - 2
  backdrop(k,PURPLE,CYAN);
  k.rays(930,470,'#ffffff14',{count:18,speed:.1,r:1200});
  const s=k.tween(0,2,2.65,2.85,'linear');
  k.actor('a',k.tween(0,.4,1600,975,'back'),1330,s,{motion:'impatient',emotion:'exhausted'});
  for(let i=0;i<5;i++){const u=(k.t*1.3+i*.21)%1,side=i%2?1:-1;k.layer({x:975+side*(125+50*u),y:260+i*26+110*u*u,rot:-side*30,alpha:1-u},()=>jag(k,0,0,13,19,'#bff6ff',{points:6,inner:.8,stroke:DEEP,width:3}))}
  slam(k,'THIRSTY',405,230,230,.1,{fill:YELLOW,max:640});
  slam(k,'TO THE MAX?',420,450,132,.55,{max:640});
}
function reveal(k){                                                   // 2 - 4.5
  const a=T.bottle;
  backdrop(k,CYAN,PURPLE,[YELLOW,DEEP,WHITE]);
  k.rays(330,400,'#ffffff2e',{count:16,speed:.07,r:900});
  jag(k,330,390,270*k.p(a,a+.35,'back'),300*k.p(a,a+.35,'back'),YELLOW,{seed:3,stroke:DEEP,width:8});
  const drop=k.p(a+.05,a+.45,'bounce'),squash=after(k,a+.2,9)*Math.sin((k.t-a-.2)*24)*.08;
  k.layer({x:330,y:k.mix(-120,670,drop),sx:1+squash,sy:1-squash},()=>bottle(k,0,0,1.24,{rot:-7+2*k.wave(.5)}));
  slam(k,'CRUNCH',890,185,236,a+.4,{fill:YELLOW,max:640});
  slam(k,'WATER',920,388,200,a+.65,{max:600});
  k.layer({x:k.tween(a+1,a+1.35,1650,900,'back'),y:560,rot:-4},()=>{
    k.rect(-300,-58,600,116,DEEP);k.rect(-286,-46,572,92,null,{stroke:YELLOW,width:5});
    k.text('100% TAP WATER',0,26,{...type(72,{max:530})});
  });
  k.ring(330,660,a+.22,{color:WHITE,r:420,width:24});
}
function sip(k){                                                      // 4.5 - 8
  const bang=k.t>=T.crunch,a=T.sip;
  const shake=38*after(k,T.crunch,2.6)+14*after(k,T.crunch+.8,5)+14*after(k,T.crunch+1.3,5);
  if(bang)backdrop(k,YELLOW,CYAN,[PURPLE,WHITE,DEEP]);
  else{k.bg(k.lin(0,0,0,720,DEEP,PURPLE));k.circle(850,330,430,k.rad(850,330,430,'#12c6da66','#12c6da00'))}
  const zoom=bang?1+.12*after(k,T.crunch,6):k.tween(a,T.crunch,1,1.14,'inOut');
  k.cam({x:640+(bang?0:k.tween(a,T.crunch,0,60,'inOut')),y:360,zoom,shake},()=>{
    if(bang){const g=k.p(T.crunch,T.crunch+.2,'back');jag(k,850,330,520*g,390*g,WHITE,{points:22,seed:Math.floor(k.t*4)%2,stroke:DEEP,width:10})}
    const lift=k.p(a+.2,a+1.1,'inOut'),chew=bang?Math.abs(Math.sin((k.t-T.crunch)*9))*(k.t<T.crunch+1.7?1:0):0;
    k.actor('a',885,1430+chew*16,3.2,{motion:'idle',emotion:bang?'excited':'neutral',say:[T.crunch+.1,T.crunch+1.8,'munch crunch munch crunch munch'],shadow:false});
    const bx=k.mix(440,606,lift),by=k.mix(900,640,lift),rot=k.mix(0,46,lift)-(bang?k.p(T.crunch+.1,T.crunch+.5,'back')*20:0);
    const x=bang?k.tween(T.crunch+.1,T.crunch+.5,bx,500,'back'):bx,y=bang?k.tween(T.crunch+.1,T.crunch+.5,by,755,'back'):by;
    bottle(k,x,y,.95,{rot,fill:bang?.62:.86});
    const rad=rot*Math.PI/180;hand(k,x+Math.sin(rad)*40,y-Math.cos(rad)*40,1.1);
    if(bang)shards(k,885,430,T.crunch);
  });
  if(!bang){
    if(k.t>a+.15){slam(k,'ONE',270,290,190,a+.15,{rot:-6});slam(k,'SIP.',290,500,210,a+.5,{fill:CYAN,rot:-6})}
    return;
  }
  cracks(k,1140,130,T.crunch);
  k.layer({x:330+6*k.wave(9)*after(k,T.crunch,2),y:240},()=>slam(k,'KRRR-',0,0,250,T.crunch,{fill:YELLOW,shade:DEEP,rot:-11,max:520}));
  slam(k,'UNCH!',380,480,240,T.crunch+.12,{fill:CYAN,rot:-7,max:600});
  k.wipe(T.crunch,{type:'flash',color:WHITE,dur:.24});
}
function lab(k){                                                      // 8 - 10
  const a=T.lab;
  k.bg(WHITE);k.grid({gap:48,color:'#12c6da55',width:2,dx:k.t*12});
  k.rect(-80,600,1440,200,PURPLE);k.rect(-80,588,1440,16,YELLOW);
  // tumbler of water
  const c=k.ctx;const glass=()=>{c.beginPath();c.moveTo(170,190);c.lineTo(450,190);c.lineTo(418,620);c.lineTo(202,620);c.closePath()};
  glass();k.ink('#d8fbff');
  k.layer({clip:()=>glass()},()=>{c.beginPath();c.moveTo(150,640);c.lineTo(150,270);for(let x=150;x<=470;x+=20)c.lineTo(x,270+6*Math.sin(x/30+k.t*6));c.lineTo(470,640);c.closePath();k.ink(k.lin(170,0,450,0,'#0b8fc4','#62e6f4','#0b8fc4'));k.rect(206,190,22,440,'#ffffff77')});
  glass();k.ink(null,{stroke:DEEP,width:9});
  // magnifier sweeps the glass and finds only water
  const mx=k.keys([[a,240],[a+.7,390],[a+1.4,260],[a+2,350]]),my=k.keys([[a,330],[a+.7,450],[a+1.4,500],[a+2,380]]);
  k.line([[mx+78,my+78],[mx+190,my+190]],DEEP,40);
  k.circle(mx,my,108,'#5fe4f2');k.layer({clip:q=>q.arc(mx,my,108,0,Math.PI*2)},()=>{for(let i=0;i<5;i++)k.circle(mx-70+140*k.rnd(i,20),my+70-((k.t*60+i*37)%140),10+8*k.rnd(i,21),'#ffffffaa',{stroke:WHITE,width:3})});
  k.circle(mx,my,108,null,{stroke:DEEP,width:18});k.arc(mx,my,82,-70,-10,{stroke:WHITE,width:12});
  slam(k,'WE CHECKED.',870,150,108,a+.1,{fill:PURPLE,shade:CYAN,rot:-3,max:640});
  k.layer({x:870,y:324,scale:k.p(a+.35,a+.65,'back'),rot:2},()=>{
    k.rect(-290,-72,580,144,YELLOW,{stroke:DEEP,width:8});
    k.text('CHIPS FOUND: 0',0,30,{...type(84,{max:520}),fill:DEEP});
  });
  slam(k,'IT’S JUST LOUD.',860,500,116,a+.85,{fill:PURPLE,shade:YELLOW,rot:-5,max:660});
}
function hall(k){                                                     // 10 - 12
  const a=T.hall,at=T.hallCrunch,bang=k.t>=at,shake=30*after(k,at,2.8);
  k.cam({x:640,y:360,zoom:k.tween(a,a+2,1.04,1.1,'linear'),shake},()=>{
    k.bg('#efe6fb');
    for(let i=0;i<3;i++){const x=110+i*400;k.rr(x,90,260,310,[130,130,6,6],CYAN,{stroke:PURPLE,width:14});k.line([[x+130,96],[x+130,394]],PURPLE,8);k.line([[x+6,240],[x+254,240]],PURPLE,8)}
    k.rect(-80,520,1440,300,PURPLE);
    k.actor('l',990,930,1.75,{motion:bang?'surprised':'think',from:bang?at:a,emotion:bang?'angry':'neutral',shadow:false});
    k.actor('a',300,940,1.8,{motion:'idle',emotion:bang?'triumphant':'shy',shadow:false});
    k.rect(-80,590,1440,220,'#7b4ad1');k.rect(-80,578,1440,22,DEEP);
    bottle(k,545,592,.52,{rot:bang?0:k.keys([[a,0],[a+.25,-24],[at,-24]])});
    k.layer({x:1150,y:555,rot:bang?14*after(k,at,3)*Math.sin(k.t*30):0},()=>{['#12c6da','#ffe23d','#ffffff'].forEach((col,i)=>k.rr(-80+i*9,-i*34,150,32,4,col,{stroke:DEEP,width:4}))});
    for(let i=0;i<22&&bang;i++){const u=k.t-at;k.layer({x:640+(k.rnd(i,30)-.5)*1100*(.4+.6*k.p(at,at+1)),y:560-520*k.rnd(i,31)*k.p(at,at+.5)+190*u*u,rot:u*260*(k.rnd(i,32)-.5)},()=>{k.rect(-24,-32,48,64,WHITE,{stroke:DEEP,width:3});for(let j=0;j<4;j++)k.rect(-16,-20+j*12,32,4,'#43198c88')})}
    if(bang){shards(k,450,440,at,{count:30,power:700,size:.8});cracks(k,640,240,at,9)}
  });
  if(!bang){
    k.layer({x:640,y:160,rot:-1},()=>{k.rect(-200,-70,400,140,DEEP);k.text('SHHH.',0,38,type(108,{max:340}))});
    return;
  }
  k.layer({x:660,y:230},()=>{const g=k.p(at,at+.18,'back');jag(k,0,0,310*g,150*g,YELLOW,{seed:5,stroke:DEEP,width:9})});
  slam(k,'KRUNCH!',660,222,150,at,{fill:PURPLE,shade:WHITE,max:470});
  k.layer({x:640,y:k.tween(at,at+.22,860,650,'back'),rot:-2},()=>{k.rect(-430,-52,860,104,DEEP);k.text('HEARD IN 3 COUNTIES',0,27,{...type(74,{max:800}),fill:YELLOW})});
}
function tap(k,x,y){
  k.layer({x,y},()=>{
    const chrome=k.lin(0,-60,0,40,'#ffffff','#b9c9dc','#62718f');
    k.rr(70,-30,230,62,20,chrome,{stroke:DEEP,width:7});
    k.ctx.beginPath();k.ctx.moveTo(100,-30);k.ctx.quadraticCurveTo(-42,-44,-42,66);k.ctx.lineTo(24,66);k.ctx.quadraticCurveTo(24,30,100,32);k.ctx.closePath();k.ink(chrome,{stroke:DEEP,width:7});
    k.rr(-52,62,86,30,8,chrome,{stroke:DEEP,width:7});
    k.rr(142,-76,36,50,8,chrome,{stroke:DEEP,width:6});k.rr(96,-98,128,28,14,YELLOW,{stroke:DEEP,width:6});
  });
}
function endCard(k){                                                  // 12 - 15
  const a=T.end,d=T.drip,bang=k.t>=d,shake=34*after(k,d,3);
  k.cam({x:640,y:360,zoom:1.02,shake},()=>{
    backdrop(k,PURPLE,CYAN);
    k.circle(240,390,250,DEEP,{alpha:.35});
    bottle(k,235,k.tween(a,a+.45,1250,645,'back'),1.14,{rot:-8+(bang?10*after(k,d,4)*Math.sin((k.t-d)*28):0)});
    slam(k,'CRUNCHWATER',800,145,150,a+.15,{fill:YELLOW,rot:-4,max:750});
    k.layer({x:790,y:290,rot:-4,sx:k.p(a+.55,a+.85,'back')},()=>{k.rect(-290,-50,580,100,WHITE);k.text('HYDRATE LOUDLY.',0,27,{...type(72,{max:520}),fill:PURPLE})});
    // the sink: one drop, one last crunch
    tap(k,1000,410);
    k.rr(690,646,590,150,24,'#dce6f2',{stroke:DEEP,width:7});k.ellipse(985,648,240,16,'#8fa0bd',{stroke:DEEP,width:5});
    const swell=k.p(a+.7,d-.35),fall=k.p(d-.35,d,'in'),dy=k.mix(505+12*swell,640,fall);
    if(!bang&&swell>0)k.layer({x:991,y:dy,scale:swell},()=>{k.ctx.beginPath();k.ctx.moveTo(0,-30);k.ctx.bezierCurveTo(26,4,20,24,0,24);k.ctx.bezierCurveTo(-20,24,-26,4,0,-30);k.ink(CYAN,{stroke:DEEP,width:5})});
    if(bang){shards(k,991,640,d,{count:34,power:720});cracks(k,991,645,d,17)}
  });
  if(bang){
    const g=k.p(d,d+.2,'back');jag(k,730,480,230*g,115*g,YELLOW,{seed:8,stroke:DEEP,width:9});
    slam(k,'KRNCH!',730,475,116,d,{fill:PURPLE,shade:WHITE,rot:-9,max:350});
  }
  if(k.t>a+.75){
    k.layer({x:620,y:k.tween(a+.75,a+1.05,800,615,'back'),rot:-2},()=>{k.rect(-215,-42,430,84,DEEP);k.text('ALSO IN YOUR SINK.',0,19,{...type(50,{max:390}),fill:YELLOW})});
  }
  k.legal('CrunchWater is water. Do not sip during naps, exams, stealth missions or soufflés.',{y:706,size:19,fill:WHITE});
}

export default defineAd({
  id:'crunch-water',title:'CrunchWater',tagline:'Hydrate loudly.',seconds:15,
  cast:{
    a:{name:'Athlete',rig:rig('108_athletic_streetwear')},
    l:{name:'Librarian',rig:rig('0936_petite_academic')}
  },
  draw(k){
    const t=k.t;
    if(t<T.bottle)hook(k);else if(t<T.sip)reveal(k);else if(t<T.lab)sip(k);else if(t<T.hall)lab(k);else if(t<T.end)hall(k);else endCard(k);
    k.wipe(T.bottle,{type:'bars',colors:[YELLOW,PURPLE],dur:.45});
    k.wipe(T.sip,{type:'circle',color:DEEP,dur:.4});
    k.wipe(T.lab,{type:'bars',colors:[CYAN,YELLOW,PURPLE],dur:.45});
    k.wipe(T.hall,{type:'slide',color:CYAN,dur:.35});
    k.wipe(T.end,{type:'bars',colors:[PURPLE,CYAN],dur:.45});
  },
  sound(s){
    // A crunch is a burst of dense, uneven percussion layered with tearing and gravel.
    const crunch=(at,len,gain)=>{
      s.music({bpm:900,drums:{clap:'X.x-..Xx.-.x.X..-x.',snare:'..x..X-..x.-..X.x',wood:'x..-.x...X.-..x',hat:'xXx-xxX-.xX'}},{from:at,to:at+len,gain,fadeOut:len*.5});
      s.q('paper_tear',at,{gain,rate:.75,to:at+len});
      s.q('footstep_gravel',at,{gain,rate:.6});
      s.q('footstep_gravel',at+.09,{gain,rate:1.3});
      s.q('impact_crash',at,{gain:gain*.5,rate:1.2,to:at+len+.3,fadeOut:.3});
    };
    const rock={bpm:120,chords:'E5 G5 A5 E5',drums:{kick:'x.....x.x.......',snare:'....X.......X..x',hat:'x.x.x.x.x.x.x.x.'},
      parts:[{voice:'saw',octave:3,pattern:'x..x..x.x..x.x..',length:2,gain:.45},{voice:'bass',mode:'root',octave:2,pattern:'x.x.x.x.x.x.x.x.'}],
      melody:[{voice:'brass',notes:'E5:2 -:1 E5:1 G5:2 B5:4 -:2 A5:2 G5:2',loop:true,gain:.35}]};
    s.music(rock,{from:0,to:T.sip,gain:.5,fadeOut:.04});
    s.q('impact_boom',.1,{gain:.35});s.q('whoosh_fast',.45,{gain:.4});
    s.q('commercial_whoosh_in',T.bottle-.3,{gain:.4});s.q('impact_thud',T.bottle+.22,{gain:.6});
    s.q('impact_punch',T.bottle+.55,{gain:.4});s.q('impact_punch',T.bottle+.8,{gain:.4});s.q('whoosh_fast',T.bottle+1,{gain:.35});
    // the music drops out for the sip
    s.bed('amb_studio_room',T.sip,T.crunch,.25);
    s.q('pouring_water',T.sip+.15,{gain:.2,to:T.crunch-.25,fadeOut:.2});
    s.q('riser_short',T.crunch-1.5,{gain:.12,to:T.crunch-.15});
    crunch(T.crunch,.6,1.6);s.q('impact_boom',T.crunch,{gain:.8});s.q('impact_glass_break',T.crunch+.05,{gain:.45});
    crunch(T.crunch+.8,.3,.8);crunch(T.crunch+1.3,.3,.7);
    s.music(rock,{from:T.lab,to:T.hall,gain:.26,fadeOut:.05});
    s.q('commercial_pop',T.lab+.35,{gain:.6});s.q('impact_punch',T.lab+.95,{gain:.45});
    s.bed('amb_studio_room',T.hall,T.hallCrunch,.15);s.q('water_splash',T.hall+.15,{gain:.1,rate:1.8,to:T.hallCrunch});
    crunch(T.hallCrunch,.55,1.4);s.q('impact_glass_break',T.hallCrunch+.05,{gain:.6});s.q('crowd_gasp',T.hallCrunch+.3,{gain:.45});s.q('paper_rustle',T.hallCrunch+.5,{gain:.4});
    s.music(rock,{from:T.end,to:T.drip-.35,gain:.45,fadeOut:.04});
    s.bed('amb_studio_room',T.drip-.4,T.drip,.2);
    crunch(T.drip,.45,1.5);s.q('impact_boom',T.drip,{gain:.55});
    s.music({bpm:120,chords:'E5',drums:{crash:'x...............',kick:'x...............'},parts:[{voice:'saw',octave:3,pattern:'x...............',length:8,gain:.5},{voice:'bass',mode:'root',octave:2,pattern:'x...............',length:8}],
      melody:[{voice:'brass',notes:'B4:1 E5:1 B5:6',gain:.45}]},{from:T.drip+.5,to:15,gain:.45,fadeOut:.35});
  }
});
