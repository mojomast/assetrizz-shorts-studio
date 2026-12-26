// THE MOON'S LANDLORD: 1950s flying-saucer picture. He has come about the looking.
// Shot in cheap 4:3; widescreen arrives only when the boys can afford it.
import {defineFilm,rig,ease,clamp,mix,rnd} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import {moonProperty,telescope,receipt,rubberStamp,stars} from './moon-landlord-art.mjs';

const M=asset('character.matthew-carry-on'),K=asset('character.kyle-carry-on');
const cast={m:{...M,name:'Matthew'},k:{...K,name:'Kyle'},
  l:{...asset('character.cyclops'),name:'The Landlord'},r:{...asset('character.clockwork'),name:'Rent-O-Tron'}};

const lines=[
  {from:.3,to:2.3,who:'k',text:'Nice moon.'},
  {from:11,to:13.9,who:'l',text:'Evening. You looked at my moon.'},
  {from:14.2,to:16.6,who:'m',text:'Never seen it in my life.'},
  {from:16.9,to:19.6,who:'k',text:"I've seen it LOADS!"},
  {from:21,to:23.8,who:'l',text:'Four thousand and twelve looks.'},
  {from:24.2,to:26.4,who:'k',text:'And one wink!'},
  {from:32.6,to:35.2,who:'m',text:'New plan. Nobody looks up.'},
  {from:35.5,to:38.2,who:'k',text:"I'll describe it to you!"},
  {from:38.4,to:40.4,who:'l',text:'Descriptions are rent.'},
  {from:46.6,to:48.6,who:'m',text:'...Oh, come on.'},
  {from:50.4,to:53,who:'k',text:"Hang on. That's a big eye."},
  {from:53.3,to:55.6,who:'k',text:"Where's it been pointing?"},
  {from:55.9,to:57.2,who:'l',text:'...Nowhere.'},
  {from:64,to:66.4,who:'m',text:'Good news. We take moons.'},
  {from:66.8,to:69,who:'k',text:"I've raised the rent!"},
  {from:73,to:75.4,who:'k',text:'You looked, didn’t you?'}
];

const wear=(k,id,x,y,s,o={})=>place(k,id,x,y,{scale:s,...o});
function landlord(k,x,y,s,o={}){k.actor('l',x,y,s,{motion:'idle',emotion:'deadpan',...o});wear(k,'creature.top-hat',x,y,s,{dy:o.hatDy??6})}
// Face close-up: face lands at (x,fy).
const close=(k,id,s,o={},x=640,fy=300)=>k.actor(id,x,fy+345*s,s,{shadow:false,...o});
const nightSky=(k,n=150)=>{k.bg(k.lin(0,0,0,720,'#050505','#2b2b2b'));stars(k,{count:n})};

// 0-3: Kyle admires it. The meter starts.
function window_(k){
  const u=k.p(0,3,'linear');
  k.cam({x:640,y:360,zoom:1.04+u*.07},()=>{
    nightSky(k);moonProperty(k,430,215,125);
    // window frame
    k.rect(0,0,200,720,'#3c3c3c');k.rect(900,0,400,720,'#3c3c3c');k.rect(170,0,30,600,'#8a8a8a');k.rect(900,0,30,600,'#8a8a8a');k.rect(0,560,1280,160,'#565656');k.rect(160,556,780,26,'#a0a0a0');
    k.actor('k',850,1250,2.2,{motion:'idle',emotion:'warm',flip:true,shadow:false});
    telescope(k,610,720,{scale:1.5,tilt:-22,flip:true});
  });
  rubberStamp(k,'+1 LOOK   5¢',600,500,1.75,{size:66});
}

// 3-6: the Moon has a front door.
function door(k){
  const u=k.p(3,6,'inOut'),open=k.p(4,4.9,'back'),out=k.p(4.6,6,'out');
  k.stage3d({x:640,y:360,z:mix(0,330,u),focus:mix(520,1100,k.p(3.2,4,'inOut')),aperture:40},[
    {z:2600,draw:()=>{k.layer({x:640,y:360,scale:3},()=>{k.rect(-900,-600,1800,1200,'#070707');k.layer({x:-640,y:-360},()=>stars(k,{count:120}))})}},
    {z:1100,draw:()=>{moonProperty(k,640,360,310,{door:open});if(open>.3){const s=.34+out*.12;k.layer({alpha:clamp((open-.3)*2)},()=>landlord(k,648,465+out*26,s,{shadow:false}))}}},
    {z:560,draw:()=>{k.layer({x:330,y:520},()=>{for(let i=0;i<5;i++)k.ellipse(i*170-60,130+rnd(i,2)*40,110,60,'#141414')})}}
  ]);
}

// 6-10.5: title.
function saucer(k,x,y,s){
  k.poly([[x-40*s,y],[x+40*s,y],[x+190*s,y+520],[x-190*s,y+520]],k.lin(0,y,0,y+520,'#ffffff88','#ffffff00'));
  place(k,'prop.flying-saucer',x,y+10,{scale:s});
}
function title(k){
  const t=k.t,v=k.p(6,10.5,'linear');
  asset('shot.monster-title').run(k,{start:6.6,words:["THE MOON'S",'LANDLORD'],face:['#ffffff','#bdbdbd'],side:'#4a4a4a',back:()=>{
    nightSky(k);moonProperty(k,930,180,105,{door:0});
    place(k,'set.shopping-street',640,760,{scale:1.06,alpha:.75});k.rect(0,0,1280,720,'#000000',{alpha:.45});
    saucer(k,mix(120,420,ease.out(v))+Math.sin(t*3)*16,mix(-80,150,ease.out(clamp(v*2.4))),1.05);
  }});
  k.text('HE IS HERE ABOUT THE LOOKING',640,668,{size:36,font:'Courier 10 Pitch',weight:700,fill:'#ffffff',stroke:'#000000',width:9,alpha:k.p(8.4,8.8)});
}

// 10.5-20: at the door.
function kitchen(k){place(k,'set.home-kitchen',640,720)}
function doorstep(k){
  const t=k.t;
  if(t<14){const u=k.p(10.5,14,'out');
    k.stage3d({x:640,y:360,z:mix(0,200,u),focus:900,aperture:24},[
      {z:1800,draw:()=>k.layer({x:640,y:360,scale:2.1},()=>k.layer({x:-640,y:-360},()=>kitchen(k)))},
      {z:900,draw:()=>{k.castShadow(()=>landlord(k,690,690,1.34),{footY:690,skew:1,length:.8,alpha:.45});landlord(k,690,690,1.34,{motion:'present',from:11})}},
      {z:520,draw:()=>{k.actor('m',350,900,1.15,{motion:'idle',emotion:'suspicious',shadow:false})}}
    ]);
  }else if(t<16.8){
    k.cam({x:640,y:360,zoom:1+k.p(14,16.8,'linear')*.08,rot:-4},()=>{k.plate(()=>kitchen(k),{blur:7});close(k,'m',2.7,{motion:'idle',emotion:'confident',gaze:'camera'},560,300);
      telescope(k,960,780,{scale:1.7,tilt:-35});});
    k.text('(owns a telescope)',830,190,{size:30,font:'Courier 10 Pitch',fill:'#ffffff',stroke:'#000000',width:8,alpha:k.p(15.3,15.6)});
  }else{
    kitchen(k);
    landlord(k,900,700,1.3,{flip:true});
    k.actor('r',1055,700,1.1,{motion:t>18.4?'point-left':'idle',from:18.4});
    k.actor('m',290,700,1.25,{motion:'skeptical',emotion:'exhausted',from:17});
    const hop=Math.abs(Math.sin(k.p(16.9,19.6,'linear')*Math.PI*4))*34;
    k.actor('k',560,700-hop,1.3,{motion:'celebrate',from:16.9,emotion:'excited'});
    rubberStamp(k,'CONFESSION',640,460,18.9,{size:74,rot:8});
  }
}

// 20-28: the evidence, in Lunar Triple-Vision.
function evidence(k){
  const t=k.t;
  const panel=(i,fn)=>{const x0=160+i*320,u=k.p(20+i*.35,20.5+i*.35,'back');return {pts:[[x0+30,0+(1-u)*900],[x0+350,(1-u)*900],[x0+290,720+(1-u)*900],[x0-30,720+(1-u)*900]],draw:()=>{k.layer({y:(1-u)*900},fn)}}};
  k.bg('#000000');
  k.split([
    panel(0,()=>{place(k,'set.city-park',320,720);k.rect(0,0,1280,720,'#000000',{alpha:.45});moonProperty(k,330,150,62);k.actor('k',270,900,1.55,{motion:'point',emotion:'excited',from:20.6});}),
    panel(1,()=>{nightSky(k,90);moonProperty(k,650,190,110);telescope(k,585,720,{scale:1.6,tilt:-48});k.actor('k',690,1120,2,{motion:'idle',emotion:'warm',shadow:false});}),
    panel(2,()=>{place(k,'set.moonlit-bedsit',940,720);k.actor('k',955,1040,1.85,{motion:'idle',emotion:t>24.2?'confident':'warm',shadow:false});})
  ],{gap:12,color:'#ffffff'});
  ['1961: POINTED','LAST TUESDAY','IN PYJAMAS'].forEach((s,i)=>{if(t>20.8+i*.35){k.rr(195+i*320,470,250,52,6,'#000000e0');k.text(s,320+i*320,506,{size:28,font:'Courier 10 Pitch',fill:'#ffffff',max:232,quiet:true})}});
  const n=Math.round(mix(0,4012,k.p(21,23.6,'inOut')));
  k.rr(440,34,400,92,10,'#000000',{stroke:'#ffffff',width:4});k.text('LOOKS: '+String(n).padStart(4,'0'),640,100,{size:58,font:'Anton',weight:400,fill:'#ffffff',quiet:true});
  if(t>=24.2){rubberStamp(k,'+1 WINK',945,300,24.7,{size:60,rot:-12});}
}

// 28-32.4: the bill.
const items=[['GLANCE','5¢'],['GAZE','40¢'],['GAZE, WISTFUL','$2'],['HOWLING','$9'],['SONG ABOUT IT','$300'],['NAMED A PIE AFTER IT','$1,000'],['BEING "OVER" IT','YOUR HOUSE']];
function bill(k){
  const t=k.t,u=k.p(28,31,'linear'),scroll=k.keys([[28,0],[29.2,0],[31.3,-190]]);
  k.plate(()=>kitchen(k),{blur:8});k.rect(0,0,1280,720,'#000000',{alpha:.45});
  receipt(k,640,70+scroll,660,items,u,{title:'RENT: ONE (1) MOON, VIEWED'});
  k.actor('r',1010,1010,1.7,{motion:'typing',emotion:'deadpan',shadow:false});
}

// 32.4-40.4: the plan.
function mask(k,x,y,s,on){if(k.t>=on)wear(k,'creature.sleep-mask',x,y-(1-k.p(on,on+.25,'back'))*200,s)}
function plan(k){
  const t=k.t;
  if(t<35.3){
    k.cam({x:640,y:360,zoom:1+k.p(32.4,35.3,'linear')*.1},()=>{k.plate(()=>{place(k,'set.shopping-street',640,720);moonProperty(k,900,130,70)},{blur:5});
      close(k,'m',2.6,{motion:'idle',emotion:'confident'},640,310);mask(k,640,310+345*2.6,2.6,34);});
  }else{
    const u=k.p(35.3,40.4,'linear');
    k.cam({x:640+u*40,y:360,zoom:1.02},()=>{
      place(k,'set.shopping-street',640,720);moonProperty(k,400,120,72);
      const mx=mix(330,500,u);k.actor('m',mx,700,1.3,{motion:'walk',emotion:'confident'});mask(k,mx,700,1.3,0);
      k.actor('k',740,700,1.3,{motion:t<38.3?'point':'shrug',from:t<38.3?35.5:38.3,emotion:'excited',flip:true});
      if(t>38.2)landlord(k,mix(1250,980,k.p(38.2,38.8,'back')),700,1.3,{flip:true,motion:'idle'});
    });
    rubberStamp(k,'+1 DESCRIPTION',650,430,39.1,{size:58,rot:-7});
  }
}

// 40.4-50: it is everywhere. Puddle, spoon, kaleidoscope, dolly zoom.
function everywhere(k){
  const t=k.t;
  const puddle=()=>{
    k.bg('#3b3b3b');for(let i=0;i<60;i++)k.ellipse(rnd(i,1)*1280,rnd(i,2)*720,18+rnd(i,3)*30,8,'#4a4a4a');
    k.ellipse(640,430,420,190,'#101010',{stroke:'#9a9a9a',width:8});
    k.layer({clip:c=>c.ellipse(640,430,414,184,0,0,Math.PI*2)},()=>{moonProperty(k,640+Math.sin(t*2)*6,430,110,{glow:.3});for(let i=0;i<4;i++){const r=((t*90+i*110)%440);k.ellipse(640,430,r,r*.44,null,{stroke:'#ffffff',width:2,alpha:.4*(1-r/440)})}});
  };
  const soup=()=>{
    k.bg('#6a6a6a');k.circle(640,370,330,'#e8e8e8',{stroke:'#222222',width:8});k.circle(640,370,260,'#151515');
    moonProperty(k,640+Math.sin(t*3)*14,370+Math.cos(t*2)*9,105,{glow:.25});
    k.layer({x:960,y:520,rot:38},()=>{k.rr(-18,0,36,330,14,'#cfcfcf',{stroke:'#222222',width:5});k.ellipse(0,-30,70,92,'#e4e4e4',{stroke:'#222222',width:5});moonProperty(k,0,-30,34,{glow:0})});
  };
  if(t<43.4){k.whip(42,puddle,soup)}
  else if(t<46.4){
    k.kaleido(()=>{nightSky(k,60);moonProperty(k,880,300,120);k.actor('k',820,900,1.4,{motion:'idle',emotion:'excited',shadow:false})},{n:10,spin:(t-43.4)*.5,zoom:1+(t-43.4)*.12});
    k.circle(640,360,170,'#000000',{stroke:'#ffffff',width:8});
    k.layer({clip:c=>c.arc(640,360,164,0,Math.PI*2)},()=>{k.bg('#777777');close(k,'m',2.3,{motion:'idle',emotion:'nervous'},640,350);mask(k,640,350+345*2.3,2.3,0)});
  }else{
    // he peeks: dolly zoom as the sky rushes up behind him
    const u=k.p(46.4,49,'inOut');
    k.stage3d({x:640,y:360,...k.vertigo(u,{subject:1000,from:1500,to:520})},[
      {z:2400,draw:()=>k.layer({x:640,y:360,scale:3.4},()=>{k.rect(-900,-600,1800,1200,'#0c0c0c');k.layer({x:-640,y:-360},()=>{stars(k,{count:200});moonProperty(k,640,250,95,{door:0})})})},
      {z:1000,draw:()=>k.actor('m',640,1180,2.5,{motion:'surprised',from:46.4,emotion:'nervous',shadow:false})}
    ]);
    rubberStamp(k,'+1 PEEK',890,480,47.8,{size:66});
  }
}

// 50-63.8: the turn, and the dive into the eye.
const eyeX=640,eyeY=300;
function turn(k){
  const t=k.t;
  if(t<53.2){
    place(k,'set.city-park',640,720);
    k.actor('m',340,700,1.3,{motion:'idle',emotion:'exhausted'});
    k.actor('k',560,700,1.3,{motion:'think',emotion:'suspicious',from:50.4});
    landlord(k,880,700,1.45,{flip:true});
  }else if(t<55.8){
    const u=k.p(53.2,55.8,'linear');
    k.cam({x:640,y:360,zoom:1+u*.12,rot:6},()=>{k.plate(()=>place(k,'set.city-park',640,720),{blur:8});close(k,'k',3,{motion:'point',from:53.3,emotion:'suspicious'},560,310)});
  }else{
    // Extreme close-up of the eye, sweating.
    const s=6.4,u=k.p(55.8,57.6,'linear');
    k.plate(()=>place(k,'set.city-park',640,720),{blur:12});
    k.cam({x:640,y:360,zoom:1+u*.14,shake:u*4},()=>close(k,'l',s,{motion:'idle',emotion:'suspicious',gaze:'camera'},eyeX,eyeY));
    for(let i=0;i<3;i++){const q=(t-56-i*.4);if(q>0)k.ellipse(890+i*46,180+q*q*190+i*30,13,22,'#ffffff',{stroke:'#333333',width:3})}
  }
}
function insideEye(k){
  // The giant eye that has been looking: iris, pupil, and in the pupil, us.
  k.bg('#d9d9d9');
  for(let i=0;i<70;i++){const a=i/70*Math.PI*2;k.line([[640+Math.cos(a)*200,360+Math.sin(a)*200],[640+Math.cos(a+.07)*(330+rnd(i,4)*50),360+Math.sin(a+.07)*(330+rnd(i,4)*50)]],'#777777',8)}
  k.circle(640,360,300,null,{stroke:'#222222',width:26});k.circle(640,360,215,'#000000');
  k.layer({clip:c=>c.arc(640,360,212,0,Math.PI*2)},()=>{stars(k,{count:110});earth(k,640,400,130)});
  k.circle(540,265,34,'#ffffff');
}
function earth(k,x,y,r){
  k.circle(x,y,r,'#8c8c8c',{stroke:'#ffffff',width:3});
  k.layer({clip:c=>c.arc(x,y,r-2,0,Math.PI*2)},()=>{[[-.45,-.3,.45,.3],[.3,.1,.4,.5],[-.2,.6,.5,.22],[.55,-.6,.3,.25]].forEach(([a,b,c,d])=>k.ellipse(x+a*r,y+b*r,c*r,d*r,'#dddddd'))});
}
function showstopper(k){
  const t=k.t;
  if(t<60.2){
    // fall into the pupil: eye -> Earth -> one lit window -> Kyle, waving at it
    const u=k.p(57.4,60.2,'inOut');
    if(u<.55){const z=1+ease.in(u/.55)*11;k.cam({x:640,y:mix(360,398,u/.55),zoom:z,rot:u*40},()=>insideEye(k))}
    else{const q=(u-.55)/.45;
      k.bg('#000000');stars(k,{count:120});
      k.layer({x:640,y:360,scale:mix(.25,1,ease.out(q)),rot:(1-q)*-40},()=>k.layer({x:-640,y:-360},()=>{
        k.rr(-10,-10,1300,740,12,'#2c2c2c');nightSkyWindow(k);
      }));
      if(t>59.2){k.rr(390,588,500,56,8,'#000000e0');k.text('EARTH: ONE (1) KYLE, WAVING',640,626,{size:28,font:'Courier 10 Pitch',fill:'#ffffff',quiet:true});}
    }
  }else{
    // the reckoning: years of looking
    k.cam({x:640,y:360,zoom:1.02+k.p(60.2,63.8,'linear')*.08},()=>insideEye(k));
    k.rr(300,66,680,120,10,'#000000',{stroke:'#ffffff',width:4});
    const n=Math.floor(4500000000*k.p(60.3,62,'inOut'));
    k.text('NIGHTS SPENT LOOKING AT US',640,106,{size:26,font:'Courier 10 Pitch',fill:'#ffffff',quiet:true});
    k.text((n*365).toLocaleString('en-US'),640,166,{size:58,font:'Anton',weight:400,fill:'#ffffff',quiet:true});
    rubberStamp(k,'YOU OWE US',640,520,62.3,{size:110,rot:-8});
  }
}
function nightSkyWindow(k){
  k.rect(250,70,780,580,'#111111');k.layer({clip:[250,70,780,580]},()=>{
    k.rect(250,70,780,580,'#9d9d9d');k.actor('k',640,1030,2.1,{motion:'big-wave',emotion:'excited',shadow:false})});
  k.rect(630,70,20,580,'#dddddd');k.rect(250,70,780,580,null,{stroke:'#eeeeee',width:26});k.rect(215,648,850,30,'#cccccc');
}

// 63.8-69.6: new management. Widescreen, because they can afford it now.
function management(k){
  const t=k.t;
  k.cam({x:640,y:360,zoom:mix(1.12,1,k.p(63.8,65,'out'))},()=>{
    place(k,'set.moon-surface',640,720);
    for(const [id,x] of [['m',420],['k',680]]){k.actor(id,x,690,1.35,{motion:id==='m'?(t<66.6?'present':'arms-folded'):(t>66.8?'celebrate':'idle'),from:id==='m'?64:66.8,emotion:id==='m'?'confident':'excited'});wear(k,'creature.top-hat',x,690,1.35,{dy:7})}
    k.actor('l',1040,690,1.2,{motion:'carry',emotion:'exhausted',flip:true});
    place(k,'prop.cardboard-box',1022,540,{scale:.85});
  });
  k.text('NOW IN FULL WIDESCREEN (paid for)',640,70,{size:30,font:'Courier 10 Pitch',fill:'#ffffff',alpha:k.p(64.4,64.8)*(1-k.p(67,67.4))});
  if(t>67.6)rubberStamp(k,'RENT: DOUBLED',690,250,67.7,{size:56,rot:6});
}

// 69.6-78: THE END, then one last invoice.
function theEnd(k){
  asset('shot.end-iris').run(k,{start:69.6,x:680,y:240,title:'THE END',sub:'No moons were refunded.',close:.7,scene:()=>management(k)});
}
function postscript(k){
  const t=k.t;
  k.bg('#000000');
  k.spot([[640,330,600]],{dark:0});
  k.layer({clip:c=>c.arc(640,320,mix(0,800,k.p(72.4,73.2,'out')),0,Math.PI*2)},()=>{
    nightSky(k,90);moonProperty(k,320,180,80);
    close(k,'k',2.8,{motion:'point',from:73,emotion:'confident',gaze:'camera'},700,310);wear(k,'creature.top-hat',700,310+345*2.8,2.8,{dy:11});
  });
  rubberStamp(k,'VIEWER: +1 LOOK  5¢',640,500,75.5,{size:66});
}

export default defineFilm({
  id:'moon-landlord',title:"THE MOON'S LANDLORD",tagline:'Rent is due for everything you have looked at.',seconds:78,
  cast,ads:[],lines,
  draw(k){
    const t=k.t;
    k.captionStyle={size:32,accent:'#ffffff',bg:'#000000d0'};
    if(t<3)window_(k);
    else if(t<6)door(k);
    else if(t<10.5)title(k);
    else if(t<20)doorstep(k);
    else if(t<28)evidence(k);
    else if(t<32.4)bill(k);
    else if(t<40.4)plan(k);
    else if(t<50)everywhere(k);
    else if(t<57.4)turn(k);
    else if(t<63.8)showstopper(k);
    else if(t<69.6)management(k);
    else if(t<72.4)theEnd(k);
    else postscript(k);
    // one black-and-white stock over everything
    const c=k.ctx;c.save();c.globalCompositeOperation='color';c.fillStyle='#808080';c.fillRect(0,0,1280,720);c.restore();
    k.grain(.12);k.oldFilm(.55);
    // 4:3 until the boys own the moon
    const wide=t<63.8?0:t<72.4?k.p(64,65.2,'inOut'):0;
    k.letterbox(mix(4/3,16/9-.001,wide));
    if(t<.8)k.rect(0,0,1280,720,null,{stroke:'#000000',width:1400*(1-k.p(0,.8,'out'))});
  },
  sound(s){
    const theremin={bpm:92,chords:'Am F Am E',drums:{wood:'x.......',shaker:'....-...'},
      parts:[{voice:'organ',pattern:'x.......x.......',octave:3,mode:'chord',gain:.22,length:7},{voice:'bass',pattern:'x...x...',mode:'root',octave:2,gain:.4}],
      melody:[{voice:'whistle',notes:'A5:12 C6:4 B5:8 G#5:8 A5:12 E6:4 D#6:16',gain:.55,loop:true}]};
    s.music(theremin,{from:0,to:3,gain:.45});
    s.music(asset('music.kaiju-march').tune,{from:3,to:10.5,gain:.5});
    s.music(theremin,{from:10.5,to:16.7,gain:.35,fadeOut:.1});
    s.music(theremin,{from:19.8,to:28,gain:.4});
    s.music(asset('music.gameshow-villain').tune,{from:28,to:32.4,gain:.4});
    s.music(theremin,{from:32.4,to:40.4,gain:.35});
    s.music(asset('music.panic-strings').tune,{from:40.4,to:49.2,gain:.38,fadeOut:.1});
    s.music(asset('music.epic-cathedral').tune,{from:57.4,to:63.8,gain:.55});
    s.music(theremin,{from:63.8,to:72.4,gain:.45});
    s.music({bpm:92,chords:'Am',melody:[{voice:'whistle',notes:'A5:2 C6:2 E6:2 D#6:14'}]},{from:75.9,to:78,gain:.55});
    const q=(r,at,o)=>s.q(r,at,o),stamp=at=>{q('impact_thud',at,{gain:.55});q('microwave_ding',at+.08,{gain:.3})};
    [1.9,18.9,24.8,39.2,47.9,62.4,67.8,75.6].forEach(stamp);
    q('door_open_creak',4,{gain:.5});q('reverse_swell',5,{gain:.4});q('riser_short',6,{gain:.35});q('impact_boom',6.65,{gain:.5});q('impact_boom',7.1,{gain:.4});
    q('door_knock',10.6,{gain:.55});q('paper_rustle',15.3,{gain:.3});
    for(let i=0;i<8;i++)q('footstep_wood',17+i*.32,{gain:.25});
    [20,20.35,20.7].forEach(at=>q('whoosh_fast',at,{gain:.35}));q('gameshow_wheel_tick',21,{gain:.3});q('gameshow_wheel_tick',22.2,{gain:.3});
    q('keyboard_typing',28,{gain:.4});q('paper_rustle',29.4,{gain:.4});q('keyboard_typing',30,{gain:.35});q('music_sad_trombone',31.1,{gain:.25});
    q('commercial_pop',34.05,{gain:.5});for(let i=0;i<6;i++)q('footstep_concrete',35.6+i*.45,{gain:.25});q('whoosh_fast',38.2,{gain:.4});
    q('water_splash',40.5,{gain:.3});q('whoosh_fast',41.8,{gain:.45});q('glass_clink',42.3,{gain:.45});q('reverse_swell',43,{gain:.35});q('riser_long',44.4,{gain:.3});q('crowd_gasp',46.6,{gain:.4});q('sub_drop',46.5,{gain:.35});
    q('music_suspense_stab',55.9,{gain:.35});q('water_splash',56.6,{gain:.15,rate:1.8});q('sub_drop',57.4,{gain:.45});q('whoosh_slow',58.5,{gain:.4});q('gameshow_wheel_tick',60.3,{gain:.35});q('gameshow_wheel_tick',61.2,{gain:.35});
    q('gameshow_jackpot',62.6,{gain:.25});q('crowd_cheer',67,{gain:.2});q('whoosh_slow',69.7,{gain:.3});q('commercial_sparkle',72.6,{gain:.35});
    s.bed('wind_breeze',0,6,.2);s.bed('amb_kitchen_room',10.5,20,.15);s.bed('amb_outdoor_street',32.4,40.4,.15);s.bed('wind_breeze',49.2,57.4,.3);s.bed('wind_breeze',63.8,78,.18);
  }
});
