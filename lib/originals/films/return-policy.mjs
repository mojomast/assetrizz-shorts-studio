import {defineFilm,rig,ease,clamp,mix,rnd,TAU} from '../cine.mjs';
import * as DW from '../../shows/dead-weight/world.mjs';
import {asset,place} from '../../assets/index.mjs';
import {tractorBeam,returnTag,slamStamp,deptSign,deskBell} from './return-policy-art.mjs';

const MINT='#8ff5d4',CREAM='#fff6e0',RED='#d0342c',TEAL='#1f7a6d',MONO='Courier 10 Pitch';
const lt=(k,a)=>k.t-a;

// ---- shared places ----
const yard=(k,o={})=>place(k,'set.back-yard-washing-line',640,720,{scale:o.scale??1});
const stars=(k,n=240)=>{for(let i=0;i<n;i++)k.circle(rnd(i,1)*2000-360,rnd(i,2)*900-90,.8+rnd(i,3)**3*2.6,'#dfeaff',{alpha:.5+.5*Math.sin(k.t*2+i)})};
const saucer=(k,x,y,s,rot=0)=>place(k,'prop.flying-saucer',x,y,{scale:s,rot});
function ship(k){place(k,'set.spaceship-bridge',640,720)}
// The returns counter: the existing next-please counter under a new sign.
function counter(k,x=640,{y=730,bell=-9,sign=true}={}){
  place(k,'prop.next-please-counter',x,y,{scale:1.5});
  deskBell(k,x+250,y-224,bell);
  if(sign)deptSign(k,x,82,'RETURNS',{w:360});
}
function serving(k,n,x=1110,y=262){
  k.rr(x-108,y-124,216,140,14,'#12201e');k.text('NOW SERVING',x,y-94,{size:24,fill:CREAM,quiet:true});
  const s=String(n).padStart(3,'0');[...s].forEach((d,i)=>place(k,'prop.split-flap-digit',x-64+i*64,y+4,{scale:.36,text:d}));
}

// ---- act 1: eerie ----
function eerieStock(k,amount=1){k.grain(.12*amount);k.letterbox(2.39)}
function arrive(k){
  const u=k.t,on=clamp((u-1.5)/.35);
  k.stage3d({x:640,y:mix(280,360,ease.inOut(u/3.2)),z:mix(-60,90,ease.inOut(u/3.2))},[
    {z:1000,draw:k=>{yard(k,{scale:1.14});k.rect(-200,-200,1700,1200,'#07122ecc');
      tractorBeam(k,640,{top:170,alpha:on*(.85+.15*Math.sin(u*25))});
      k.actor('k',640,690,.82,{emotion:on?'excited':'neutral',motion:on?'surprised':'idle',from:1.5});
      place(k,'prop.triangle-sandwich',692,520,{scale:1.1})}},
    {z:930,draw:k=>saucer(k,mix(1200,640,ease.out(u/1.5)),mix(60,185,ease.out(u/1.5)),1.15,Math.sin(u*3)*4)},
    {z:560,blur:6,draw:k=>{place(k,'prop.garden-gnome',250,690,{scale:2.2});place(k,'prop.hedge',1150,800,{scale:.8})}}
  ]);
  k.text('3:07 A.M.'.slice(0,Math.floor(u*9)),90,160,{size:34,font:MONO,fill:MINT,align:'left',quiet:true});
  eerieStock(k);k.fade(0,.5);
}
function rise(k){
  const u=lt(k,3.2);
  k.bg(k.lin(0,0,0,720,'#04101c','#0b2a2c'));stars(k,120);
  k.cam({zoom:1.02+u*.05,rot:-4+u*1.5},()=>{
    tractorBeam(k,640,{top:-60,bottom:900,w0:360,w1:900,alpha:.75});
    const y=1330-u*55;
    k.rim(k=>k.actor('k',640,y,2.6,{emotion:'excited',motion:'float',feet:false,shadow:false}),{color:MINT,dx:-10,dy:-6});
    place(k,'prop.triangle-sandwich',930+u*20,420-u*60,{scale:2.4,rot:u*50});
    place(k,'prop.garden-gnome',300-u*15,640-u*110,{scale:2,rot:-u*40});
  });
  eerieStock(k);
}
function takeMe(k){
  const u=lt(k,6.2),off=k.t>=8.7;
  k.cam({x:640,y:360,zoom:1.05+u*.03,rot:3},()=>{
    yard(k);k.rect(-100,-100,1500,900,off?'#040814ee':'#07122ecc');
    saucer(k,900,170,1,off?0:Math.sin(k.t*3)*4);
    if(!off){tractorBeam(k,900,{top:180,w1:240});k.actor('k',900,520-u*75,.6,{motion:'float',emotion:'excited',feet:false,shadow:false})}
    k.actor('m',430,890,1.55,{emotion:'confident',motion:off?'shrug':'arms-folded',from:off?8.8:6.2,gaze:'right'});
  });
  eerieStock(k);
}
function title(k){
  const u=lt(k,9.3);
  k.bg(k.rad(640,300,900,'#0f2f30','#04101a','#01030a'));stars(k,200);
  saucer(k,640,mix(250,215,ease.out(u/3)),.8+u*.05);
  tractorBeam(k,640,{top:235,bottom:720,w0:110,w1:640,alpha:.35});
  k.text('RETURN POLICY',640,435,{size:104,font:'Cardo',weight:400,fill:'#eafff6',tracking:mix(46,14,ease.out(u/2.6)),alpha:k.p(9.4,10.2),shadow:[0,0,30,MINT],max:1180});
  k.text('a RizzTV encounter of the refundable kind',640,500,{size:30,font:'Lora',italic:true,weight:400,fill:MINT,alpha:k.p(10,10.7)});
  slamStamp(k,'NO RECEIPT',940,300,11.3,{size:64,paper:'#0006'});
  eerieStock(k);
}
// POV from the examination table: two heads lean in.
function examPov(k){
  const u=lt(k,12.4),e=ease.inOut(u/3.2);
  k.bg(k.rad(640,200,800,'#d8fff2','#2f8a7a','#06141a'));
  k.godrays(640,-40,{color:'#c8fff4',alpha:.3,count:11,spread:2});
  k.cam({zoom:1.02+e*.1,rot:Math.sin(u*.8)*2},()=>{
    k.rim(k=>k.actor('a',mix(-260,40,e),1270,2.9,{rot:22,emotion:'deadpan',motion:'idle',shadow:false,gaze:'right'}),{color:MINT,dx:10,dy:-5});
    k.rim(k=>k.actor('b',mix(1540,1240,e),1240,2.9,{rot:-22,emotion:'deadpan',motion:'idle',shadow:false,gaze:'left'}),{color:MINT,dx:-10,dy:-5});
    k.line([[640,0],[640,mix(-60,210,e)]],'#26343b',12);place(k,'prop.space-vacuum',640,mix(0,270,e),{scale:1.7,rot:Math.sin(u*5)*5});
  });
  k.spot([[640,330,760]],{dark:.55});
  eerieStock(k);
}
function dolly(k){
  const u=lt(k,15.7),v=k.vertigo(ease.inOut(u/3.3),{from:1000,to:430});
  k.stage3d({x:640,y:360,...v},[
    {z:1800,draw:k=>k.layer({x:640,y:360,scale:3},()=>k.layer({x:-640,y:-360},()=>place(k,'set.alien-boarding-ramp',640,720)))},
    {z:1000,draw:k=>{
      k.actor('k',640,960,1.95,{emotion:'excited',motion:k.t>16?'present':'idle',from:16,shadow:false});
      place(k,'prop.steel-table',640,770,{scale:1.9});
    }}
  ]);
  k.grade('horror',.5);eerieStock(k);
}
function verdict(k){
  const u=lt(k,19);
  k.cam({zoom:1.02+u*.03},()=>{
    place(k,'set.alien-boarding-ramp',640,720);k.rect(0,0,1280,720,'#06141a88');
    k.rim(k=>k.actor('a',420,1000,2,{emotion:'nervous',motion:k.t>19.4?'concerned':'idle',from:19.4,gaze:'right'}),{color:MINT,dx:-10,dy:-4});
    k.rim(k=>k.actor('b',900,1010,2,{emotion:'nervous',motion:'nod',from:20.6,gaze:'left'}),{color:MINT,dx:10,dy:-4});
  });
  eerieStock(k);
}
// ---- act 2: customer service ----
// Clunk: the lights come on and the widescreen bars slide away.
function desk(k){
  const u=lt(k,22.3),open=ease.expoOut(clamp(u/.8));
  k.cam({zoom:mix(1.14,1,open)},()=>{
    yard(k);
    k.actor('m',520,720,1.12,{emotion:'confident',motion:k.t>23.4?'big-wave':'idle',from:23.4,shadow:false});
    counter(k,520,{bell:23.2});
    k.actor('a',960,705,.95,{emotion:'nervous',motion:'idle',flip:true,gaze:'left'});
    k.actor('k',1130,710,.95,{emotion:'excited',motion:'big-wave',from:22.8});
    returnTag(k,1150,480,{scale:.9});
  });
  serving(k,1,160,270);
  if(open<1)k.letterbox(mix(2.39,1.78,open));
  if(u<.18)k.rect(0,0,1280,720,'#fff',{alpha:1-u/.18});
}
function plea(k){
  const u=lt(k,26.2);
  k.cam({zoom:1.02+u*.03},()=>{
    k.plate(()=>yard(k,{scale:1.15}),{blur:7});
    k.actor('a',640,1230,2.7,{emotion:'impatient',motion:u>1?'present':'idle',from:27.2,shadow:false});
  });
  k.nameCard('ZIB','Abductor, Third Class',26.3,29.2,{x:80,y:520,color:MINT});
}
function noSale(k){
  const u=lt(k,29.4),z=k.t>=30.6;
  k.cam({x:640,y:z?330:360,zoom:z?1.35:1.02+u*.02},()=>{
    k.plate(()=>yard(k,{scale:1.15}),{blur:7});
    k.actor('m',640,1190,2.5,{emotion:'deadpan',motion:'shrug',from:29.7,shadow:false});
  });
  slamStamp(k,'NO.',1050,240,31,{size:120,paper:'#fff'});
}
function banner(k,n,text,at){
  const u=ease.back(clamp((k.t-at)/.35));
  k.layer({x:mix(-700,0,u),y:0},()=>{k.rr(40,56,600,96,12,'#12201ef2');k.text(`ATTEMPT ${n}`,66,98,{size:36,font:'Anton',weight:400,fill:'#ffd23f',align:'left'});k.text(text,66,134,{size:28,weight:600,fill:CREAM,align:'left'})});
}
function sneakYard(k){
  const u=lt(k,32.4),e=ease.inOut(u/1.8);
  yard(k);
  k.actor('k',330,690,1,{emotion:'warm',motion:'idle'});returnTag(k,350,450,{scale:.9});
  k.actor('a',mix(470,1010,e),690,.95,{emotion:'nervous',motion:'walk',gaze:'left'});
  k.actor('b',mix(590,1160,e),695,.95,{emotion:'nervous',motion:'walk',gaze:'left'});
  saucer(k,1090,230,.9,Math.sin(k.t*5)*3);tractorBeam(k,1090,{top:240,w1:300,alpha:k.p(33.6,34)});
  banner(k,2,'Tiptoe away',32.4);
}
function sneakShip(k){
  const pop=ease.back(clamp((k.t-34.9)/.3));
  k.cam({zoom:1.03,shake:k.t>34.9&&k.t<35.3?9:0},()=>{
    ship(k);
    if(k.t>34.9)k.actor('k',640,mix(1400,880,pop),1.7,{emotion:'excited',motion:'present',from:35,shadow:false});
    k.actor('a',300,800,1.45,{emotion:k.t>34.9?'nervous':'triumphant',motion:k.t>34.9?'surprised':'celebrate',from:k.t>34.9?34.9:34.3,gaze:'right'});
    k.actor('b',990,810,1.45,{emotion:k.t>34.9?'nervous':'triumphant',motion:k.t>34.9?'surprised':'celebrate',from:k.t>34.9?34.9:34.4,gaze:'left'});
  });
}
function parcel(k){
  const u=lt(k,36.7),pop=ease.back(clamp((k.t-39)/.3));
  const boxArt=(k,x,y,s)=>place(k,'prop.parcel',x,y,{scale:s});
  k.split([
    {pts:[[0,0],[690,0],[590,720],[0,720]],draw:k=>{yard(k);
      const fly=ease.in(clamp((k.t-38.1)/.7));
      k.actor('m',210,720,1.1,{emotion:'confident',motion:k.t>37.6?'point':'idle',from:37.6,shadow:false});
      place(k,'prop.next-please-counter',290,730,{scale:1.25});
      boxArt(k,410+fly*700,545-fly*320,2.6);
      slamStamp(k,'RETURN TO SENDER',350,250,37.6,{size:46,paper:'#fff'});}},
    {pts:[[690,0],[1280,0],[1280,720],[590,720]],draw:k=>{ship(k);
      k.actor('b',1150,760,1.3,{emotion:k.t>39?'nervous':'neutral',motion:k.t>39?'surprised':'idle',from:39,gaze:'left'});
      if(k.t>39)k.actor('k',890,mix(1050,800,pop),1.35,{emotion:'excited',motion:'celebrate',from:39,shadow:false});
      const land=ease.bounce(clamp((k.t-38.3)/.6));
      if(k.t>38.3)boxArt(k,890,mix(-60,700,land),3.6);}}
  ],{gap:12,color:'#12201e'});
  banner(k,3,'Post him',36.7);
}
// The showstopper: a multiplying wall of failed returns.
function cell(k,i){
  const speed=1.1+(i%5)*.22,u=((k.t*speed+rnd(i,9))%1+1)%1,mode=i%3;
  if(mode===0){yard(k);saucer(k,640,130,1.6);tractorBeam(k,640,{top:150,w1:420,alpha:u<.75?1:0});k.actor('k',640,u<.5?mix(330,700,u*2):mix(700,200,clamp((u-.55)*3)),1.1,{motion:'float',emotion:'excited',feet:false,shadow:false})}
  else if(mode===1){ship(k);k.actor('a',300,760,1.5,{motion:u>.5?'surprised':'celebrate',emotion:u>.5?'nervous':'triumphant',from:k.t-u/speed});if(u>.45)k.actor('k',780,mix(1300,820,ease.back(clamp((u-.45)*4))),1.8,{motion:'big-wave',emotion:'excited',shadow:false})}
  else{yard(k);k.actor('k',mix(-200,640,ease.out(u*1.5)),700,1.4,{motion:'walk',emotion:'excited'});place(k,'prop.next-please-counter',1000,720,{scale:1.2});slamStamp(k,'AGAIN',640,240,k.t-u/speed+.55/speed,{size:120,paper:'#fff'})}
}
const tries=t=>Math.round(k4(t));
const k4=t=>t<41?3:3+Math.pow(clamp((t-41)/5.4),2.4)*309;
function wall(k){
  const n=k.t<42.2?1:k.t<43.4?2:k.t<44.6?3:5;
  const w=1280/n,h=720/n;
  k.bg('#05100e');
  for(let r=0;r<n;r++)for(let c=0;c<n;c++){const i=r*n+c,x=c*w,y=r*h;
    k.layer({clip:[x+4,y+4,w-8,h-8,8]},()=>k.layer({x,y,scale:1/n},()=>k.atTime(k.t+i*.37,k=>cell(k,n===1?1:i))))}
  const big=k.t>45.3?ease.back(clamp((k.t-45.3)/.4)):0;
  k.rr(430-big*130,30,420+big*260,112+big*40,16,'#12201ef5',{stroke:'#ffd23f',width:4});
  k.text(`RETURNS: ${tries(k.t)}`,640,110+big*26,{size:62+big*26,font:'Anton',weight:400,fill:'#ffd23f',quiet:true});
}
// Kyle holding a picture of Kyle holding a picture.
function recurse(k){
  const u=lt(k,46.4);
  const inner=k=>{ship(k);k.actor('k',260,900,1.9,{emotion:'excited',motion:'present',from:46.4,shadow:false});k.actor('a',1100,830,1.5,{emotion:'exhausted',motion:'idle',gaze:'left'});k.rect(470,170,460,260,null,{stroke:'#ffd23f',width:14})};
  k.droste(inner,{x:700,y:300,w:450,n:4,phase:ease.in(u/1.6)*2%1});
}
// Infomercial: the aliens sweeten the deal.
function bundle(k){
  const u=lt(k,48),pop=(at)=>ease.back(clamp((k.t-at)/.35));
  place(k,'set.infomercial-sunburst',640,720);
  k.actor('a',190,720,1.2,{emotion:'nervous',motion:'present',from:48.2,shadow:false});
  k.actor('b',1100,720,1.2,{emotion:'nervous',motion:k.t>51?'hands-up':'nod',from:k.t>51?51:49,shadow:false,flip:true});
  k.rr(300,540,680,40,10,'#e8b63f',{stroke:'#3a2a10',width:4});
  k.actor('k',640,545,.78,{emotion:'excited',motion:'celebrate',from:48,shadow:false});
  if(k.t>48.9)place(k,'prop.roast-ham',430,545,{scale:pop(48.9)});
  if(k.t>49.6){k.layer({x:850,y:545,scale:pop(49.6)},()=>place(k,'prop.garden-gnome',0,0,{scale:1.7}));place(k,'prop.space-toilet',940,545,{scale:pop(49.9)*.9})}
  if(k.t>51.2){const d=ease.bounce(clamp((k.t-51.2)/.7));saucer(k,640,mix(-150,190,d),1.7)}
  const tag=(t,x,y,at)=>{if(k.t>at)k.layer({x,y,scale:pop(at),rot:-12},()=>{k.star(0,0,86,66,14,'#ffd23f');k.text(t,0,14,{size:40,font:'Anton',weight:400,fill:RED})})};
  tag('FREE!',420,330,49.2);tag('ALSO!',880,330,50);
}
function deal(k){
  const u=lt(k,54);
  k.cam({x:640,y:360,zoom:mix(1,1.3,ease.inOut(u/2.4)),rot:-5*ease.inOut(u/2.4)},()=>{
    k.plate(()=>yard(k,{scale:1.15}),{blur:7});
    k.actor('m',640,1190,2.5,{emotion:'triumphant',motion:'think',from:54.2,shadow:false});
  });
  k.spot([[640,300,700]],{dark:.4});
}
// Bullet time: everyone freezes mid-celebration while the camera swings round the stamp.
function accepted(k){
  const u=lt(k,56.6),f=56.6+Math.min(u,.5),sw=ease.inOut(clamp((u-.5)/2));
  k.stage3d({x:640+Math.sin(sw*Math.PI)*190,y:360,z:Math.sin(sw*Math.PI)*190,roll:Math.sin(sw*TAU)*4},[
    {z:1500,draw:k=>k.layer({x:640,y:360,scale:1.7},()=>k.layer({x:-640,y:-360},()=>yard(k)))},
    {z:1050,draw:k=>k.atTime(f,k=>{k.actor('a',300,740,1.15,{emotion:'triumphant',motion:'celebrate',from:56.1,shadow:false});k.actor('k',1000,740,1.15,{emotion:'excited',motion:'celebrate',from:56.2,shadow:false})})},
    {z:900,draw:k=>k.atTime(f,k=>{for(let i=0;i<50;i++)k.rect(rnd(i,1)*1400-60,rnd(i,2)*640,14,24,['#ffd23f',RED,MINT,CREAM][i%4])})},
    {z:760,blur:4,draw:k=>k.atTime(f,k=>{place(k,'prop.roast-ham',190,690,{scale:.9,rot:-20});place(k,'prop.stamped-form',1100,200,{scale:1.6,rot:18})})}
  ]);
  slamStamp(k,'RETURN ACCEPTED',640,185,56.75,{size:100,paper:'#fffd',color:'#1f8a4c'});
}
function cockpit(k){
  const u=lt(k,59.2),pop=ease.back(clamp((k.t-61.2)/.3));
  k.cam({zoom:1.03+u*.02,rot:Math.sin(k.t*2.2)*3,shake:3},()=>{
    ship(k);
    if(k.t>61.2)k.actor('k',930,mix(1500,1000,pop),2,{emotion:'excited',motion:'celebrate',from:61.2,shadow:false});
    k.actor('m',430,990,2,{emotion:'triumphant',motion:'triumphant',from:59.3,shadow:false});
  });
}
// The counter turns round: Matthew is now the customer.
function reverse(k){
  const u=lt(k,63.6),close=k.t>=66.2&&k.t<68.6;
  if(close){
    k.cam({zoom:1.05+lt(k,66.2)*.05},()=>{k.plate(()=>yard(k,{scale:1.15}),{blur:7});k.actor('a',640,1230,2.7,{emotion:'deadpan',motion:'arms-folded',from:66.2,shadow:false})});
    return;
  }
  k.cam({zoom:1+u*.012},()=>{
    yard(k);
    k.actor('a',760,720,1.12,{emotion:'deadpan',motion:'idle',gaze:'left',shadow:false});
    counter(k,760,{bell:68.7});
    k.actor('m',210,705,1.02,{emotion:k.t>68.6?'nervous':'impatient',motion:k.t>68.6?'surprised':'point',from:k.t>68.6?68.6:63.8,gaze:'right'});
    k.actor('k',380,710,1,{emotion:'excited',motion:'big-wave',from:64});
    returnTag(k,405,462,{scale:.9,sub:'no refunds'});
  });
  serving(k,313,1120,270);
}
function endCard(k){
  const u=lt(k,69.8);
  k.bg(TEAL);k.rays(640,320,{n:24,color:'#ffffff14',spin:u*.08});
  k.rr(170,70,940,470,24,CREAM,{stroke:'#12201e',width:7});
  k.text('RETURN POLICY',640,175,{size:86,font:'Cardo',weight:400,fill:'#12201e',tracking:8});
  k.rect(260,205,760,4,'#12201e');
  k.text('Items may be returned within 30 light years.',640,262,{size:30,font:MONO,fill:'#12201e'});
  k.text('Proof of abduction is not a receipt.',640,306,{size:30,font:MONO,fill:'#12201e'});
  slamStamp(k,'ALL KYLES ARE FINAL',640,420,70.7,{size:76});
  if(k.t>71.9){const p=ease.back(clamp((k.t-71.9)/.35));k.actor('k',1140,mix(1150,800,p),1.3,{emotion:'excited',motion:'big-wave',from:71.9,rot:-14,shadow:false})}
  deskBell(k,210,560,72.6);
}

const shots=[[0,arrive],[3.2,rise],[6.2,takeMe],[9.3,title],[12.4,examPov],[15.7,dolly],[19,verdict],[22.3,desk],[26.2,plea],[29.4,noSale],
  [32.4,sneakYard],[34.3,sneakShip],[36.7,parcel],[41,wall],[46.4,recurse],[48,bundle],[54,deal],[56.6,accepted],[59.2,cockpit],[63.6,reverse],[69.8,endCard]];

export default defineFilm({
  id:'return-policy',title:'RETURN POLICY',tagline:'All abductions are final.',seconds:74,
  cast:{m:DW.cast.m,k:DW.cast.k,
    a:{name:'Zib',emotion:'deadpan',rig:rig('2249_tall_alien_tall_greyling')},
    b:{name:'Pim',emotion:'deadpan',rig:rig('2276_petite_alien_grey')}},
  lines:[
    {from:3.6,to:5.8,who:'k',text:'Oh, brilliant.'},
    {from:6.4,to:9.1,who:'m',text:'Take me! I am the interesting one.'},
    {from:13,to:15.5,who:'a',text:'The specimen is prepared.'},
    {from:16,to:18.7,who:'k',text:'Ooh! Do my feet first.'},
    {from:19.3,to:22.1,who:'a',text:'...We have to take him back.'},
    {from:23.5,to:25.9,who:'m',text:'Hiya! Got a receipt?'},
    {from:26.5,to:29.1,who:'a',text:'We ABDUCTED him.'},
    {from:29.7,to:32,who:'m',text:'So that is a no.'},
    {from:35.1,to:36.7,who:'k',text:'Forgot my sandwich!'},
    {from:39.2,to:40.9,who:'k',text:'Again! Again!'},
    {from:48.3,to:50.7,who:'a',text:'We will include a ham.'},
    {from:51.2,to:53.8,who:'b',text:'And our only spaceship.'},
    {from:54.5,to:56.4,who:'m',text:'...Go on, then.'},
    {from:59.4,to:61.2,who:'m',text:'MY spaceship!'},
    {from:61.4,to:63.4,who:'k',text:'OUR spaceship!'},
    {from:63.9,to:66.1,who:'m',text:'I wish to return him.'},
    {from:66.5,to:68.5,who:'a',text:'Got a receipt?'}
  ],
  draw(k){
    let f=shots[0][1];for(const [at,fn] of shots)if(k.t>=at)f=fn;
    k.captionStyle=k.t<22.3?{fill:'#dffff2',accent:MINT,bg:'#021012cc'}:{fill:'#12201e',accent:'#a3241d',bg:'#fff6e0f2'};
    f(k);
    if(Math.abs(k.t-34.3)<.15)k.whip(34.3,sneakYard,sneakShip,{dur:.3});
    k.fade(73.4,74,{out:true});
  },
  sound(s){
    const tune=id=>asset(id).tune;
    s.music(tune('music.horror-creep'),{from:0,to:8.7,gain:.55});
    s.music(tune('music.horror-pulse'),{from:9.3,to:19,gain:.55});
    s.music(tune('music.muzak-office'),{from:22.6,to:29.2,gain:.4});
    s.music(tune('music.muzak-office'),{from:32.4,to:34.9,gain:.4});
    s.music(tune('music.muzak-office'),{from:36.7,to:41,gain:.4});
    s.music({...tune('music.muzak-office'),bpm:150},{from:41,to:43.4,gain:.45});
    s.music({...tune('music.muzak-office'),bpm:190},{from:43.4,to:46.4,gain:.5});
    s.music(tune('music.jingle-infomercial'),{from:48,to:53.9,gain:.45});
    s.music(tune('music.epic-triumph'),{from:59.2,to:63.4,gain:.4});
    s.music(tune('music.muzak-office'),{from:63.6,to:66.2,gain:.35});
    s.music(tune('music.muzak-office'),{from:69.8,to:74,gain:.45});
    s.bed('wind_breeze',0,9.3,.35);s.bed('sub_hull_hum',0,22.3,.35);s.bed('amb_outdoor_park',22.3,74,.22);
    const q=(r,t,g=.4,o={})=>s.q(r,t,{gain:g,...o});
    q('riser_short',0,.35);q('reverse_swell',1.1,.4);q('sub_drop',1.5,.5);q('commercial_sparkle',3.3,.3);
    q('light_switch',8.7,.6);q('whoosh_slow',9.3,.4);q('impact_boom',11.3,.45);
    q('sonar_ping',12.5,.35);q('impact_thud',13.6,.3,{rate:.7});q('riser_long',15.6,.35);q('music_suspense_stab',19.1,.35);
    q('light_switch',22.25,.7);q('microwave_ding',22.35,.45);q('microwave_ding',23.2,.4,{rate:1.4});
    q('impact_thud',31,.5);q('footstep_grass',32.6,.4);q('footstep_grass',33.1,.4);q('footstep_grass',33.6,.4);q('whoosh_fast',34.15,.5);
    q('commercial_pop',34.9,.5);q('crowd_gasp',35,.3);q('impact_thud',37.6,.5);q('whoosh_fast',38.1,.45);q('carton_thump',38.6,.5);q('commercial_pop',39,.5);
    for(let t=41.2,d=.6;t<46.3;t+=d,d=Math.max(.14,d*.86))q('impact_thud',t,.25,{rate:1.5});
    for(const t of [42.2,43.4,44.6])q('station_channel_switch',t,.35);
    q('gameshow_buzzer',45.3,.35);q('reverse_swell',46.4,.35);
    q('commercial_pop',48.9,.45);q('commercial_pop',49.6,.45);q('commercial_pop',49.9,.45);q('impact_metal_clang',51.6,.4);
    q('music_comedy_punctuation',54.1,.3);q('impact_boom',56.75,.45);q('whoosh_slow',57.2,.4);q('crowd_cheer',58.2,.3);
    q('commercial_pop',61.2,.45);q('microwave_ding',68.7,.45,{rate:1.4});q('music_sad_trombone',68.7,.35);
    q('impact_thud',70.7,.55);q('commercial_pop',71.9,.45);q('microwave_ding',72.6,.45,{rate:1.4});
  }
});
