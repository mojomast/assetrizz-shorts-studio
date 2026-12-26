import {defineAd,rig} from '../kit.mjs';
// A hi-fi launch for a root vegetable: hot pink studio, brown ink, very serious potatoes.
const PINK='#ff6f91',BLUSH='#ffc2cf',SOIL='#3a1f18',CREAM='#fff3dc',TAN='#d9a45b',GREEN='#3f9d4f',F='Anton';
const CUT={soil:2.6,wear:5.2,pantry:8.4,end:10.8,sprout:12.7};
const EAR={x:653,y:250,dx:113};
const big=(size,o={})=>({font:F,weight:400,size,fill:SOIL,...o});

function studio(k){
  k.bg(PINK);k.bg(k.rad(820,300,700,'#ffa3b9','#ff6f9100'));
  for(let i=0;i<9;i++)k.circle(1110,640,120+i*105+(k.t*40)%105,null,{stroke:'#ffffff30',width:14});
}
// Origin: centre of the potato. The stem is an earbud nozzle with a soft tip. blink 0..1 shuts the eyes.
function bud(k,x,y,s,{flip=1,rot=0,face=true,blink=0,sy=1,shadow=true}={}){
  k.layer({x,y,scale:s,rot,sx:flip,sy},()=>{const c=k.ctx;
    const body=()=>{c.beginPath();c.moveTo(-96,-38);c.bezierCurveTo(-72,-112,48,-122,94,-60);c.bezierCurveTo(130,-10,112,76,40,92);c.bezierCurveTo(-24,108,-106,70,-108,20);c.bezierCurveTo(-110,0,-106,-18,-96,-38);c.closePath()};
    // stalk and tip
    k.layer({x:54,y:58,rot:34},()=>{k.rr(-25,0,50,112,22,k.lin(-25,0,25,0,'#b97f3c',TAN,'#a86e2e'),{stroke:SOIL,width:7});k.rr(-21,86,42,14,7,'#c9ced6',{stroke:SOIL,width:5});k.ellipse(0,121,34,28,SOIL);k.ellipse(0,126,17,13,'#7a5347')});
    k.layer(shadow?{shadow:[0,14,24,'#3a1f1855']}:{},()=>{body();k.ink('#c98f48')});
    body();k.ink(k.rad(-30,-50,190,'#f7d596',TAN,[1,'#a86e2e']),{stroke:SOIL,width:8});
    for(let i=0;i<14;i++)k.ellipse(-78+k.rnd(i,5)*160,-70+k.rnd(i,6)*140,2+k.rnd(i,7)*5,2+k.rnd(i,8)*3,'#8a5524aa');
    k.ellipse(-44,-58,34,16,'#ffffff80');
    if(face){[-34,30].forEach(q=>{if(blink>.5)k.line([[q-17,-8],[q+17,-8]],SOIL,7);else{k.ellipse(q,-10,19,22,'#fff',{stroke:SOIL,width:5});k.circle(q+4,-7,9,SOIL);k.circle(q+7,-11,3,'#fff')}});
      c.beginPath();c.moveTo(-20,32);c.quadraticCurveTo(0,44,22,31);k.ink(null,{stroke:SOIL,width:6})}
  });
}
const blinkAt=(t,...at)=>at.some(a=>t>a&&t<a+.13)?1:0;
function sprout(k,x,y,u,s=1){
  if(u<=.01)return;
  k.layer({x,y,scale:s},()=>{const pts=[[0,0],[10,-40],[-8,-82],[6,-124],[0,-160]],tip=k.trace(pts,u,GREEN,13);
    if(u>.45)k.layer({x:-4,y:-78,scale:k.clamp((u-.45)*2.4),rot:-25+6*k.wave(.8)},()=>k.ellipse(-30,0,32,16,'#63c25a',{stroke:SOIL,width:5}));
    k.layer({x:tip[0],y:tip[1],rot:18*k.wave(.6)},()=>{k.ellipse(24,-10,28*u,14*u,'#63c25a',{stroke:SOIL,width:5});k.ellipse(-24,-8,24*u,12*u,'#63c25a',{stroke:SOIL,width:5})});
  });
}

function hero(k){                                                     // 0 - 2.6
  const t=k.t;studio(k);
  [[970,310,1.35,1,-12,.18],[1120,515,.95,-1,14,.42]].forEach(([x,y,s,flip,rot,at])=>{
    const u=k.p(at,at+.3,'in'),squash=k.on(at+.3,at+.55)?Math.sin((t-at-.3)/.25*Math.PI)*.16:0;
    bud(k,x,k.mix(-260,y,u),s,{flip,rot:rot+(1-u)*60*flip,sy:1-squash,blink:blinkAt(t,1.55,2.1)});
    k.burst(x,y+100*s,at+.3,{color:CREAM,r0:110*s,r1:190*s,width:12});
  });
  k.kinetic('EARBUDS.',70,330,{...big(190),align:'left',start:.3,stagger:.04,by:'char',style:'slam',dur:.3});
  k.kinetic('ALSO POTATOES.',76,450,{...big(84,{fill:CREAM}),align:'left',start:1.2,stagger:.12,style:'pop'});
}
function soil(k){                                                     // 2.6 - 5.2
  const t=k.t,a=CUT.soil,pull=a+1.15;
  k.bg(k.lin(0,0,0,300,BLUSH,'#ffe3e8'));
  k.rect(-80,330,1440,470,k.lin(0,330,0,720,'#6b3b26',SOIL));k.rect(-80,322,1440,16,GREEN);
  for(let i=0;i<120;i++)k.ellipse(k.rnd(i)*1280,350+k.rnd(i,1)*360,4+k.rnd(i,2)*14,3+k.rnd(i,3)*8,i%3?'#2a150f':'#8d5636');
  const u=k.p(pull,pull+.45,'back'),y=k.mix(525,215,u),j=t<pull?Math.sin(t*44)*5*k.p(a+.5,pull):0;
  [[780,-10,1],[1060,12,-1]].forEach(([x,rot,flip],i)=>{
    if(t<pull)k.ellipse(x,520,160,120,SOIL);
    k.line([[x,y-90*1.15],[x+j,y-190]],GREEN,12);k.ellipse(x+j+28,y-196,34,16,'#63c25a',{stroke:SOIL,width:5});k.ellipse(x+j-28,y-192,30,14,'#63c25a',{stroke:SOIL,width:5});
    bud(k,x+j,y,1.15,{flip,rot,blink:t<pull?1:blinkAt(t,a+2),shadow:false});
    k.burst(x,330,pull+.08,{color:CREAM,r0:60,r1:190,width:14,count:14});
    for(let n=0;n<14;n++){const q=t-pull-.05;if(q<0||q>1)continue;const v=n+i*20;k.circle(x+(k.rnd(v)-.5)*520*q,330-(180+k.rnd(v,1)*260)*q+620*q*q,6+k.rnd(v,2)*10,'#6b3b26')}
  });
  k.kinetic('GROWN UNDERGROUND.',62,150,{...big(68),align:'left',start:a+.15,stagger:.12,style:'rise'});
  if(t>a+.8)k.rr(46,520,540,104,14,CREAM);
  k.kinetic('VERY QUIET DOWN THERE.',74,590,{...big(48),align:'left',start:a+.8,stagger:.07,style:'rise'});
}
function listener(k,{motion='idle',emotion='warm',from=0}={}){k.actor('l',640,1680,4,{motion,from,emotion,shadow:false})}
function worn(k,s=.42){
  bud(k,EAR.x-EAR.dx,EAR.y,s,{rot:-55});bud(k,EAR.x+EAR.dx,EAR.y,s,{flip:-1,rot:55});
}
function wear(k){                                                     // 5.2 - 8.4
  const t=k.t,a=CUT.wear,z=k.tween(a,a+3.2,1,1.08,'linear');
  k.bg('#8b3f5c');k.bg(k.rad(640,300,640,'#c45a7a','#8b3f5c00'));
  k.cam({x:640,y:360,zoom:z},()=>{listener(k,{emotion:'warm'});worn(k)});
  [['CAN YOU HEAR ME?',150,200,-6,a+.25],['HELLO??',1105,170,7,a+.7],['YOUR CAR IS ON FIRE.',1045,400,-4,a+1.15]].forEach(([s,x,y,rot,at])=>{
    const w=k.measure(s,big(34))+52;
    k.layer({x,y:y+5*k.wave(.7,at),rot,scale:k.p(at,at+.25,'back')},()=>{k.rr(-w/2,-40,w,72,36,CREAM,{stroke:SOIL,width:5});k.poly([[x<640?40:-40,28],[x<640?84:-84,58],[x<640?70:-70,24]],CREAM);k.text(s,0,9,big(34))});
  });
  if(t>a+1.7){k.layer({x:640,y:610,scale:k.p(a+1.7,a+1.95,'back')},()=>{k.rr(-430,-64,860,122,18,SOIL);k.text('ACTIVE NOISE BLOCKING',0,28,big(68,{fill:CREAM}))})}
  if(t>a+2.1){k.layer({x:900,y:520,rot:-5,scale:k.p(a+2.1,a+2.3,'back')},()=>{k.rr(-165,-33,330,60,10,PINK,{stroke:SOIL,width:5});k.text('(IT IS A POTATO)',0,10,big(34))})}
}
function sack(k,x,y,s){
  k.layer({x,y,scale:s},()=>{const c=k.ctx;
    k.ellipse(0,4,220,24,'#3a1f1840');
    c.beginPath();c.moveTo(-190,0);c.bezierCurveTo(-240,-120,-170,-250,-90,-290);c.lineTo(90,-290);c.bezierCurveTo(170,-250,240,-120,190,0);c.closePath();k.ink(k.lin(-220,0,220,0,'#b98a52','#e3bd83','#a87a45'),{stroke:SOIL,width:8});
    for(let i=0;i<9;i++)k.line([[-170+i*6,-30-i*27],[170-i*6,-30-i*27]],'#8a623644',3);
    k.ellipse(0,-290,100,26,SOIL);
    k.rr(-120,-190,240,120,14,CREAM,{stroke:SOIL,width:6});k.text('SpudBuds',0,-128,big(52));k.text('CHARGING SACK',0,-94,big(24,{small:true}));
  });
}
function pantry(k){                                                   // 8.4 - 10.8
  const t=k.t,a=CUT.pantry;k.bg(CREAM);
  for(let x=0;x<1280;x+=128)k.rect(x,0,64,720,'#ffe6c4');
  k.rect(-80,610,1440,200,'#a8623a');k.rect(-80,610,1440,18,'#c97e4e');
  [0,1].forEach(i=>{const at=a+.25+i*.3,u=k.p(at,at+.55,'in');bud(k,850+i*170,k.mix(-160,330,u),.62,{flip:i?-1:1,rot:(1-u)*200,blink:t>at+.6?1:0})});
  sack(k,940,620,1.2);
  k.kinetic('CHARGES IN',76,230,{...big(132),align:'left',start:a+.1,stagger:.1,style:'slide'});
  k.kinetic('ANY PANTRY.',76,380,{...big(132,{fill:'#c4365c'}),align:'left',start:a+.4,stagger:.1,style:'slide'});
  if(t>a+1.1)for(let i=0;i<3;i++){const q=((t-a)*.8+i/3)%1;k.text('z',1100+q*70,330-q*150,big(36+q*34,{alpha:1-q,quiet:true}))}
  k.bar(80,450,460,46,k.p(a+.8,a+2.2),{back:'#3a1f1822',fill:GREEN});
  [1,2,3].forEach(i=>sprout(k,80+i*130,450,k.p(a+.8+i*.3,a+1.3+i*.3,'back'),.3));
}
function endCard(k){                                                  // 10.8 - 15
  const t=k.t,a=CUT.end,s=CUT.sprout;studio(k);
  k.layer({x:960,y:0},()=>k.layer({x:-640},()=>{
    listener(k,{from:a,emotion:t<s+.5?'warm':'nervous'});worn(k);
    sprout(k,EAR.x+EAR.dx+4,EAR.y-36,k.p(s,s+.8,'back'),1.15);
    sprout(k,EAR.x-EAR.dx-4,EAR.y-36,k.p(s+.45,s+1.2,'back'),.9);
  }));
  bud(k,150,116,.55,{rot:-15+6*k.wave(.5),blink:blinkAt(t,a+1.4,s+.4)});
  k.kinetic('SpudBuds',74,350,{...big(180),align:'left',start:a+.15,stagger:.05,by:'char',style:'drop'});
  k.kinetic('HEAR LESS.',80,450,{...big(70,{fill:CREAM}),align:'left',start:a+.7,stagger:.1,style:'rise'});
  k.kinetic('BE MORE POTATO.',80,530,{...big(70,{fill:CREAM}),align:'left',start:a+1,stagger:.1,style:'rise'});
  if(t>s+.6){k.layer({x:330,y:610,rot:-2,scale:k.p(s+.6,s+.85,'back')},()=>{k.rr(-254,-40,508,76,12,SOIL);k.text('REMOVE BEFORE SPRING.',0,15,big(42,{fill:CREAM}))})}
  k.rect(-80,676,1440,120,BLUSH);
  k.legal('SpudBuds may sprout, soften or attract a roast dinner. Do not mash. Left and right potatoes are not on speaking terms.',{y:700,size:19,fill:SOIL});
}

export default defineAd({
  id:'ad-spud-buds-earbuds',title:'SpudBuds',tagline:'Hear less. Be more potato.',seconds:15,
  cast:{l:{name:'Listener',rig:rig('0662_average_loungewear')}},
  draw(k){
    const t=k.t;
    if(t<CUT.soil)hero(k);else if(t<CUT.wear)soil(k);else if(t<CUT.pantry)wear(k);else if(t<CUT.end)pantry(k);else endCard(k);
    k.wipe(CUT.soil,{type:'slide',color:SOIL,dur:.4});k.wipe(CUT.wear,{type:'circle',color:CREAM,dur:.45});k.wipe(CUT.pantry,{type:'bars',colors:[PINK,SOIL],dur:.45});k.wipe(CUT.end,{type:'circle',color:SOIL,dur:.5});
  },
  sound(s){
    const funk={bpm:120,chords:'Em7 A7',drums:{kick:'x..x..x.x.......',clap:'....x.......x...',hat:'x.x.x.x.x.x.x.x-'},
      parts:[{voice:'bass',mode:'root',octave:2,pattern:'x..x..x..xx.x...',gain:.55},{voice:'organ',pattern:'..x...x...x...x.',gain:.22}]};
    s.music(funk,{from:0,to:CUT.wear,gain:.5,fadeOut:.04});
    s.music({...funk,drums:{kick:'x.......x.......'},parts:[{voice:'sub',mode:'root',octave:2,pattern:'x.......x.......',length:6}]},{from:CUT.wear,to:CUT.pantry,gain:.25});
    s.music(funk,{from:CUT.pantry,to:CUT.sprout,gain:.5,fadeOut:.05});
    s.music({bpm:120,chords:'E',melody:[{voice:'marimba',notes:'B4:2 G#4:2 E4:2 B4:2 E5:8',gain:.6},{voice:'bass',notes:'E2:2 -:6 E2:8',gain:.4}]},{from:13.5,to:15,gain:.55,fadeOut:.3});
    s.bed('amb_studio_room',0,15,.2);
    for(const at of [.48,.72])s.q('carton_thump',at,{gain:.6});
    s.q('whoosh_fast',1.2,{gain:.3});s.q('footstep_gravel',CUT.soil+.6,{gain:.4});s.q('cork_pop',CUT.soil+1.15,{gain:.7,rate:.7});
    for(const d of [.25,.7,1.15])s.q('commercial_pop',CUT.wear+d,{gain:.4,rate:.7});
    s.q('impact_thud',CUT.wear+1.7,{gain:.5});s.q('commercial_pop',CUT.wear+2.25,{gain:.55,rate:1.4});
    for(const d of [.8,1.1])s.q('carton_thump',CUT.pantry+d,{gain:.4,rate:1.4});
    s.q('commercial_sparkle',CUT.end+.3,{gain:.35});s.q('reverse_swell',CUT.sprout-.3,{gain:.3,rate:1.5,to:CUT.sprout+.4,fadeOut:.1});
    s.q('door_open_creak',CUT.sprout,{gain:.45,rate:1.7,to:13.5,fadeOut:.1});s.q('commercial_pop',CUT.sprout+.6,{gain:.5});
  }
});
