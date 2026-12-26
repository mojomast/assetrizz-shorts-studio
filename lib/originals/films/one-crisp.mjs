// ONE CRISP: a RizzTV photoplay. Sepia 4:3, intertitles and irises until the
// crunch, which is loud enough to invent colour and widescreen.
import {defineFilm,ease,clamp,mix,rnd} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import {crisp,pinch,earTrumpet,readingTable,bubbleHelmet,celery,intertitle,iris,book} from './one-crisp-art.mjs';

const who=(id,name)=>({name,rig:asset(id).rig});
const hidden=(from,to,w,text)=>({from,to,who:w,text,hidden:true});
const CRUNCH=56.6,TALKIE_END=63.4;

// ---- stock -----------------------------------------------------------------
// The whole silent picture: hand-cranked weave, sepia, scratches, 4:3 gate.
function silent(k,fn,{vig=.75}={}){
  const f=Math.floor(k.t*14);
  k.cam({x:640+(rnd(f,1)-.5)*4,y:360+(rnd(f,2)-.5)*4,zoom:1.012},()=>fn(k));
  const c=k.ctx;c.save();c.globalCompositeOperation='color';c.globalAlpha=.92;c.fillStyle='#96744c';c.fillRect(0,0,1280,720);c.restore();k.vignette(vig);k.oldFilm(.8);k.grain(.2);
  k.rect(0,0,1280,720,'#000',{alpha:.05*rnd(f,3)});
}
const gate=k=>k.letterbox(4/3,'#000');
const card=(k,rows,o)=>{silent(k,()=>intertitle(k,rows,o),{vig:.45})};
const hall=(k,s=1,x=640,y=720)=>place(k,'set.library-hall',x,y,{scale:s});
function sign(k,x,y,top,big,s=1){k.layer({x,y,scale:s},()=>{k.line([[-70,-90],[0,-130],[70,-90]],'#222',4);k.rr(-150,-90,300,150,8,'#efe6cf',{stroke:'#2a1a0c',width:7});k.text(top,0,-52,{size:24,font:'Cardo',weight:700,fill:'#241608',max:270});k.text(big,0,36,{size:76,font:'GFS Baskerville',weight:400,fill:'#241608'})})}
const readers=(k,startle=0)=>{const m=startle?'hands-up':'idle',e=startle?'excited':'deadpan';
  k.actor('o',265,690,.8,{motion:startle?m:'think',emotion:e});k.actor('p',1025,690,.8,{motion:startle?m:'typing',emotion:e,flip:true});
};

// ---- shots -----------------------------------------------------------------
// Kyle, enormous, and the crisp.
function faceAndCrisp(k,{z=1,bite=0}={}){
  k.cam({zoom:z,x:640,y:360},()=>{
    k.plate(()=>hall(k,1.8,640,1000),{blur:9});
    k.actor('k',640,1540,3.5,{emotion:'excited',shadow:false});
    pinch(k,752,500,1.05);crisp(k,740,492,1.55,{glint:true,bite});
  });
}
function coldOpen(k){
  silent(k,()=>faceAndCrisp(k,{z:mix(1.12,1,k.p(0,3.4,'out'))}));
  iris(k,mix(740,640,k.p(1.1,2.2,'inOut')),mix(492,360,k.p(1.1,2.2,'inOut')),k.keys([[0,0],[.7,150,'out'],[1.2,150],[2.4,820,'inOut'],[3,820],[3.4,0,'in']]));
}
function titleCard(k){
  silent(k,()=>{intertitle(k,[[' ',96],[' ',40,true]],{start:3.4});
    k.kinetic('ONE CRISP',640,372,{start:3.6,by:'char',stagger:.07,style:'spin',size:128,font:'GFS Baskerville',weight:400,fill:'#ece3cc',tracking:6});
    k.text('a RizzTV photoplay in one mouthful',640,450,{size:34,font:'Lora',italic:true,weight:400,fill:'#ece3cc',alpha:k.p(4.6,5.2)});
    crisp(k,640,205,1.1*k.p(5,5.4,'back'),{rot:-12+Math.sin(k.t*3)*8});
  },{vig:.4});
}
function wide(k){
  const u=k.p(10.6,15,'inOut');
  silent(k,()=>k.cam({x:mix(560,700,u),y:mix(330,390,u),zoom:mix(1.02,1.18,u)},()=>{
    hall(k);readers(k);
    const lx=mix(430,720,k.p(10.6,15,'linear'));
    k.actor('l',lx,705,.92,{motion:'walk',emotion:'deadpan'});earTrumpet(k,lx+22,391,.48,{dir:1});
    sign(k,640,190,'DAYS SINCE A NOISE','9,131',.82);
  }));
}
// The librarian meets a falling feather.
function librarian(k){
  const caught=k.t>17.2;
  silent(k,()=>{
    k.plate(()=>hall(k,1.5,760,900),{blur:7});
    k.actor('l',600,1200,2.45,{emotion:'impatient',shadow:false});
    earTrumpet(k,668,362,1.35,{dir:1,rot:Math.sin(k.t*2)*4});
    const fx0=caught?905:905+Math.sin(k.t*4)*50,fy=caught?470:k.tween(15,17.2,60,470,'linear');
    k.layer({x:fx0,y:fy,rot:caught?10:Math.sin(k.t*4)*35},()=>{k.ellipse(0,0,52,14,'#f4f0e4',{stroke:'#6b6250',width:3});k.line([[-66,4],[50,-2]],'#6b6250',3)});
    if(caught){pinch(k,fx0-18,fy,.75,{sleeve:'#24262c'});k.ring(fx0,fy,17.2,{r:110,color:'#fff'})}
  });
}
function kyleProduces(k){
  const u=k.p(18.2,19.2,'back');
  silent(k,()=>{
    k.plate(()=>hall(k,1.25,520,790),{blur:3});
    k.actor('m',385,1000,1.75,{emotion:'nervous',motion:k.t>19.4?'concerned':'idle',from:19.4,shadow:false});
    k.actor('k',865,1000,1.75,{motion:'present',from:18.2,emotion:'triumphant',shadow:false});
    readingTable(k,610);
    crisp(k,735,mix(650,430,u),1.05,{glint:true});
  });
  k.spot([[735,430,230],[865,390,260],[400,390,230]],{dark:.45*k.p(19,19.6)});
}
function notWithout(k){
  silent(k,()=>k.cam({zoom:mix(1,1.1,k.p(23.6,26,'linear')),rot:-3},()=>{
    hall(k,1.4,900,880);
    k.actor('m',600,1320,2.85,{motion:'point',from:23.6,emotion:'suspicious',shadow:false});
  }));
}
// Plan one: pillows, one per beat, undercranked.
const pillows=[[-90,-20,-28],[95,-10,30],[0,-108,4],[-118,88,-70],[122,92,70],[-6,142,2],[-72,-80,-42],[80,-78,44]];
function pillowPlan(k){
  const chew=k.p(31,32.8,'inOut');
  silent(k,()=>k.cam({x:640,y:360,zoom:mix(1,1.14,chew)},()=>{
    hall(k,1.15,640,760);
    k.actor('m',325,900,1.45,{motion:k.t<31?'haul':'triumphant',from:28,emotion:'confident',shadow:false});
    k.actor('k',760,1050,2,{emotion:k.t<31?'deadpan':'excited',shadow:false});
    pillows.forEach(([dx,dy,r],i)=>{const at=28.2+i*.3;if(k.t<at)return;const u=k.p(at,at+.25,'out');
      place(k,'prop.plump-pillow',760+dx*1.25,mix(-100,400+dy,u),{rot:r,scale:.62*(1+.25*Math.sin(clamp((k.t-at-.25)*4)*Math.PI))});
    });
    readingTable(k,640,{w:1000});
    const px=mix(930,790,chew),py=mix(600,412,chew);pinch(k,px+12,py+6,.6);crisp(k,px,py,.8);
  }));
}
// Three vertical panels: the ear, the jaw, the crisp. Nothing moves but the trumpet.
function tension(k){
  const panel=(x0,x1,at,fn)=>{const u=k.p(at,at+.25,'expoOut');if(!u)return;k.ctx.save();k.ctx.translate(0,(1-u)*-720);k.split([{pts:[[x0,0],[x1,0],[x1-30,720],[x0-30,720]],draw:fn}],{gap:12,color:'#000'});k.ctx.restore()};
  silent(k,()=>{k.bg('#000');
    panel(175,520,33,()=>{k.bg('#8a7a62');k.actor('l',270,1470,3.2,{emotion:'suspicious',shadow:false});earTrumpet(k,356,372,1.3,{dir:1,rot:k.tween(33.6,34.6,30,-12,'back')})});
    panel(520,850,33.45,()=>{k.bg('#5c4c3a');k.actor('k',665,1660,3.9,{emotion:'nervous',shadow:false});place(k,'prop.plump-pillow',665,70,{scale:1.1});const d=k.tween(34,36,0,1,'linear');k.circle(770,mix(120,330,d),11,'#dff0ff',{stroke:'#456',width:2})});
    panel(850,1145,33.9,()=>{k.bg('#39302a');pinch(k,985,395,1);crisp(k,965+Math.sin(k.t*40)*2,385,1.6,{rot:-12+Math.sin(k.t*33)*2})});
  });
}
function spaceWalk(k,{tink=false}={}){
  const lift=k.p(40.6,42.4,'inOut'),x=690,y=930,s=1.75;
  const hy=y-347*s,cx=mix(x+150,x+112,lift),cy=mix(640,hy+10,lift);
  k.cam({x:640,y:mix(360,330,lift),zoom:mix(1,1.12,lift),shake:k.on(42.5,42.9)?10:0},()=>{
    hall(k,1.15,640,780);
    k.actor('m',320,720,1.05,{motion:k.t<42.5?'celebrate':'concerned',from:k.t<42.5?38.4:42.5,emotion:k.t<42.5?'triumphant':'nervous'});
    k.actor('s',x,y,s,{emotion:k.t<42.5?'confident':'nervous',shadow:false});
    bubbleHelmet(k,x,hy,122);
    pinch(k,cx+16,cy+10,.6,{sleeve:'#dfe6ee'});crisp(k,cx,cy,.75);
  });
  if(k.t>=42.5){k.ring(x+110,hy+15,42.5,{r:260,width:14});k.ring(x+110,hy+15,42.75,{r:420,width:8});k.burst(x+105,hy+15,42.5,{r1:150})}
}
function spacePlan(k){
  silent(k,()=>{spaceWalk(k);
    if(k.on(42.5,44.4))k.text('tink.',925,190,{size:110*k.p(42.5,42.75,'back'),font:'GFS Baskerville',italic:true,weight:400,fill:'#fff',stroke:'#000',width:10,rot:-8});
  });
}
// The librarian turns, far too quickly.
function snap(k){
  silent(k,()=>k.whip(44.55,()=>spaceWalk(k),()=>{
    k.bg('#2b2118');k.rays(640,330,'#4a3a28',{count:24,speed:.02});
    k.cam({zoom:mix(1,1.3,k.p(44.7,46,'expoOut')),x:640,y:340},()=>{k.actor('l',600,1520,3.4,{emotion:'angry',shadow:false});earTrumpet(k,692,370,1.7,{dir:1})});
  },{dur:.34}));
}
// Plan three: dolly zoom, slow motion, Matthew airborne.
function lunge(k){
  const u=k.p(49,55.6,'linear'),dive=ease.out(u),shut=k.t>=55.6;
  silent(k,()=>{
    const v=k.vertigo(ease.inOut(u),{subject:1000,from:1100,to:430});
    const matt=()=>{const t=ease.out(k.p(49,55.6,'linear'));k.actor('m',mix(20,215,t),mix(1000,990,t),1.6,{motion:'flail',from:49,emotion:'excited',rot:mix(6,36,t),shadow:false})};
    const kx=800,ky=1330,s=2.9,my=ky-327*s;
    k.stage3d({x:640,y:360,...v,aperture:24,shake:shut?0:u*3},[
      {z:1900,draw:()=>hall(k,3.2,640,1350)},
      {z:1000,draw:()=>{k.actor('k',kx,ky,s,{emotion:'excited',shadow:false});const cx=mix(kx+260,kx+40,dive),cy=mix(my+150,my+8,dive);pinch(k,cx+14,cy+8,.8);crisp(k,cx,cy,1.05,{glint:!shut});k.ghosts(matt,{count:3,gap:.22,fade:.55})}}
    ]);
  },{vig:.75+.2*u});
  iris(k,mix(800,690,k.p(52.5,55.6,'inOut')),390,mix(900,390,k.p(52.5,55.6,'inOut')));
}
// ---- the talkie ------------------------------------------------------------
const BOOKS=['#b8322a','#2a6f8f','#3f7d3a','#d9952b','#6b3f8f','#c4503a'];
function flying(k,at){const d=Math.max(0,k.t-at);for(let i=0;i<44;i++){const a=rnd(i,1)*Math.PI*2,v=260+rnd(i,2)*620,x=640+Math.cos(a)*v*d*.8,y=360+Math.sin(a)*v*d*.6+110*d*d;book(k,x,y,.6+rnd(i,3)*.8+d*.12*rnd(i,4),rnd(i,5)*360+d*(rnd(i,6)-.5)*500,BOOKS[i%6])}}
function bang(k){
  const d=k.t-CRUNCH;
  k.cam({x:640,y:360,zoom:1.12,shake:26*Math.exp(-d*1.1)+3,rot:Math.sin(d*22)*3*Math.exp(-d*2)},()=>{
    faceAndCrisp(k,{bite:1});
    k.rays(740,492,'#fff3a055',{count:18,speed:.12});
    for(let i=0;i<5;i++)k.ring(750,490,CRUNCH+i*.16,{r:900,color:['#ff4d6d','#ffd23f','#3ddc97','#4aa3ff','#fff'][i],width:34,dur:.9});
    for(let i=0;i<22;i++){const a=rnd(i,7)*Math.PI*2,v=200+rnd(i,8)*500;crisp(k,750+Math.cos(a)*v*d,490+Math.sin(a)*v*d+180*d*d,.22,{rot:d*400+i*40})}
  });
}
function crunchShot(k){
  const d=k.t-CRUNCH;
  if(d<1.9){bang(k);if(d<1.1)k.aberration(16*(1-d/1.1)+2)}
  else if(d<4.1){
    // The shelves give way like dominoes while everybody's hair goes backwards.
    k.cam({zoom:1.08,rot:-4,shake:14},()=>{
      k.bg('#2b1a10');
      for(let i=0;i<4;i++){const fall=ease.in(clamp((d-2-i*.32)/.75));k.layer({x:120+i*360,y:640,rot:fall*(62-i*6)},()=>k.layer({clip:[-170,-560,340,560]},()=>place(k,'set.law-library-shelves',0,0,{scale:.82,pillars:false})))}
      k.rect(-100,640,1500,200,'#6b4527');
      const fly=(id,x,o={})=>k.actor(id,x+(d-1.9)*o.v,700,1.05,{motion:o.m??'hands-up',emotion:'excited',rot:o.r});
      fly('o',150,{v:-25,r:-24});fly('l',420,{v:-12,r:-16,m:'flail'});fly('p',1120,{v:30,r:24});fly('k',800,{v:8,r:8,m:'celebrate'});fly('m',600,{v:-8,r:-20,m:'flail'});
      flying(k,CRUNCH+1.9);
    });
  }else{
    // Kaleidoscope: the crunch as a religious experience.
    k.kaleido(()=>{k.bg('#3a1d6e');k.rays(640,360,'#ff4d6d',{count:16,speed:.2});flying(k,k.t-1.1);crisp(k,900,430,2.6,{rot:k.t*90,glint:true})},{n:10,spin:d*.7,zoom:1.1});
  }
  const word=d<1.9?[0,200,250]:d<4.1?[1.9,640,170]:[4.1,640,390];
  if(d>=word[0]){const u=ease.expoOut(clamp((d-word[0])/.35)),x=d<1.9?430:640,y=d<1.9?200:word[2],size=d>=4.1?230:190;
    k.layer({x,y,scale:mix(3,1,u),rot:-7+Math.sin(k.t*40)*1.5},()=>{for(let i=5;i>0;i--)k.text('CRUNCH',i*5,i*6,{size,font:'Anton',weight:400,fill:['#4aa3ff','#3ddc97','#ff4d6d','#7b2ff7','#2a1040'][i-1],quiet:true});k.text('CRUNCH',0,0,{size,font:'Anton',weight:400,fill:'#ffd23f',stroke:'#2a1040',width:8})});
  }
  if(d<.35)k.rect(0,0,1280,720,'#fff8d0',{alpha:1-d/.35});
}
// ---- after -----------------------------------------------------------------
function dust(k){for(let i=0;i<60;i++){const y=(rnd(i,1)*720+k.t*(20+rnd(i,2)*40))%720;book(k,160+rnd(i,3)*960,y,.08+rnd(i,4)*.08,k.t*40+i*30,'#f3ead2')}}
function aftermath(k){
  silent(k,()=>{
    k.cam({zoom:mix(1.06,1,k.p(63.4,65,'out')),rot:5},()=>{hall(k,1.25,640,800);
      k.actor('l',640,1180,2.4,{emotion:'deadpan',motion:'think',from:63.4,shadow:false});earTrumpet(k,708,362,1.2,{dir:1,rot:40});
      book(k,610,205,1.6,14,'#8a3a2a');
    });dust(k);
  });
}
function celeryShot(k){
  silent(k,()=>{
    hall(k,1.3,520,800);
    k.actor('k',850,1060,1.95,{emotion:k.t>68.6?'nervous':'warm',motion:k.t>68.6?'concerned':'idle',from:68.6,shadow:false});
    k.actor('m',430,1060,1.95,{motion:'present',from:67.8,emotion:'triumphant',shadow:false});
    celery(k,595,mix(900,560,k.p(68,68.6,'back')),1.15,{rot:14});
    dust(k);
  });
}
function finalIris(k){
  silent(k,()=>{
    hall(k,1.3,640,800);
    k.actor('k',640,1250,2.6,{emotion:'nervous',shadow:false});
    celery(k,405,770,1.45,{rot:14+Math.sin(k.t*3)*3});
  });
  const r=k.keys([[71.6,800],[72.5,185,'out'],[74.1,185],[74.6,0,'in']]);
  iris(k,640,350,r);
  if(k.t>73)earTrumpet(k,mix(1150,752,k.p(73,73.5,'back')),350,1.25,{dir:1});
}
function theEnd(k){
  silent(k,()=>{intertitle(k,[['The End',130,true],['No crisp was enjoyed quietly.',36]],{start:74.6});celery(k,640,215,.42,{rot:20})},{vig:.4});
}

export default defineFilm({
  id:'one-crisp',title:'ONE CRISP',tagline:'The quietest library on earth. The loudest snack.',seconds:78,
  cast:{m:who('character.matthew-carry-on','Matthew'),k:who('character.kyle-carry-on','Kyle'),s:who('character.kyle-spacesuit','Kyle'),
    l:who('character.director-pryce','Librarian'),o:who('character.greg','Reader'),p:who('character.dr-abara','Reader')},
  lines:[hidden(19.2,21,'k','I shall have just one.'),hidden(23.8,25.8,'m','Not without a plan.'),
    hidden(63.6,65,'l','Shh.'),hidden(67.7,69.7,'m','Anyway. I brought celery.')],
  draw(k){
    const t=k.t;
    // Silent footage is hand cranked at 16 frames a second; the talkie runs smooth.
    const talkie=t>=CRUNCH&&t<TALKIE_END;
    const shot=k=>{
      const at=k.t;
      if(at<3.4)coldOpen(k);
      else if(at<7.4)titleCard(k);
      else if(at<10.6)card(k,[['The quietest library on Earth.',54],['Last noise: a sigh, in 1911.',44,true]],{start:7.4});
      else if(at<15)wide(k);
      else if(at<18.2)librarian(k);
      else if(at<21)kyleProduces(k);
      else if(at<23.6)card(k,[['“I shall have just one.”',62,true]],{who:'KYLE',start:21});
      else if(at<26)notWithout(k);
      else if(at<28)card(k,[['Plan the First:',44,true],['UPHOLSTERY',84]],{who:'MATTHEW',start:26});
      else if(at<33)pillowPlan(k);
      else if(at<36.2)tension(k);
      else if(at<38.4)card(k,[['Plan the Second:',44,true],['OUTER SPACE',84],['(sound cannot cross it)',36,true]],{start:36.2});
      else if(at<44.4)spacePlan(k);
      else if(at<46.4)snap(k);
      else if(at<49)card(k,[['“Plan the Third.',50,true],['I simply eat it.”',66,true]],{who:'KYLE',start:46.4});
      else if(at<CRUNCH)lunge(k);
      else if(at<TALKIE_END)crunchShot(k);
      else if(at<64.9)aftermath(k);
      else if(at<66.6)card(k,[['“...shh.”',80,true]],{who:'THE LIBRARIAN',start:64.9});
      else if(at<67.6)aftermath(k);
      else if(at<71.6){if(at<69)celeryShot(k);else card(k,[['“Anyway.',52,true],['I brought celery.”',68,true]],{who:'MATTHEW',start:69})}
      else if(at<74.6)finalIris(k);
      else theEnd(k);
    };
    if(talkie){shot(k);
      // The aspect ratio is blown open by the noise, then creeps shut again.
      const ratio=t<62.6?mix(4/3,16/9,k.p(CRUNCH,CRUNCH+.3,'back')):mix(16/9,4/3,k.p(62.6,TALKIE_END,'in'));
      if(ratio<1.76)k.letterbox(ratio,'#000');
      return;
    }
    k.atTime(Math.floor(t*16)/16,shot);
    // Iris out and in around the joins.
    for(const c of [10.6,18.2,28,38.4]){const d=t-c;if(d>-.35&&d<.35)iris(k,640,360,820*Math.abs(d)/.35)}
    gate(k);
  },
  sound(s){
    const rag={bpm:132,swing:.18,chords:'C C A7 A7 D7 G7 C G7',beatsPerChord:2,
      parts:[{voice:'piano',mode:'root',octave:2,pattern:'x.......x.......',gain:.6},{voice:'piano',pattern:'....x.......x...',octave:4,gain:.45}],
      melody:[{voice:'piano',notes:'E5:3 G5:1 -:2 E5:2 C5:3 D5:1 E5:4 C#5:3 E5:1 -:2 A5:2 G5:3 E5:1 C#5:4 D5:3 F#5:1 -:2 A5:2 B5:3 A5:1 G5:4 C6:2 -:2 G5:2 -:2 D5:2 F5:2 B4:4',loop:true,gain:.55}]};
    const sneak={bpm:96,chords:'Am Am E7 Am',parts:[{voice:'piano',mode:'root',octave:2,pattern:'x...x...x...x...',gain:.55}],
      melody:[{voice:'piano',notes:'A4:2 -:2 C5:2 -:2 E5:2 -:2 D#5:2 -:2 E5:2 -:2 C5:2 -:2 B4:2 -:2 A4:2 -:2',loop:true,gain:.45}]};
    const trem={bpm:180,chords:'Dm Dm Eb Eb E7 E7 F7 F7',beatsPerChord:2,parts:[{voice:'piano',pattern:'xxxxxxxxxxxxxxxx',octave:4,gain:.35},{voice:'piano',mode:'root',octave:1,pattern:'x...x...',gain:.5}]};
    s.music(rag,{from:0,to:14.9,gain:.5});
    s.music(sneak,{from:15,to:17.2,gain:.4});
    s.music(rag,{from:18.3,to:28,gain:.45});
    s.music(asset('music.sprint-piano').tune,{from:28,to:31,gain:.45});
    s.music(sneak,{from:31,to:36,gain:.45});
    s.music(rag,{from:36.2,to:42.4,gain:.45});
    s.music(sneak,{from:46.4,to:49,gain:.4});
    s.music(trem,{from:49,to:55.4,gain:.5,fadeIn:2});
    s.music({bpm:150,chords:'C F G C',drums:{kick:'x...x...x...x...',snare:'....x.......x...',crash:'x...............................'},
      parts:[{voice:'brass',pattern:'x..x..x.',octave:4,gain:.6},{voice:'bass',mode:'root',octave:2,pattern:'x.x.x.x.'}],
      melody:[{voice:'brass',notes:'C5:2 E5:2 G5:2 C6:6 -:4 C6:2 B5:2 C6:8',loop:true,gain:.6}]},{from:CRUNCH+.3,to:TALKIE_END,gain:.55});
    s.music(rag,{from:67.6,to:71.5,gain:.35});
    s.music({bpm:100,chords:'C G7 C',parts:[{voice:'piano',pattern:'x...',octave:4,gain:.4}],melody:[{voice:'piano',notes:'G5:2 E5:2 C5:2 D5:2 G4:4 C5+E5+G5:12',gain:.6}]},{from:71.6,to:78,gain:.55});
    s.q('sparkler_fizzle',.5,{gain:.15,duration:1.2});
    s.q('commercial_pop',5,{gain:.4});
    s.q('commercial_sparkle',17.2,{gain:.4});
    s.q('whoosh_fast',18.2,{gain:.3});
    for(let i=0;i<8;i++)s.q('carton_thump',28.45+i*.3,{gain:.35,rate:1.2-i*.05});
    s.q('riser_short',33,{gain:.3});
    s.q('glass_clink',42.5,{gain:.6,rate:1.5});
    s.q('whoosh_fast',44.4,{gain:.6});s.q('music_suspense_stab',44.6,{gain:.4});
    s.q('riser_long',51.6,{gain:.35});
    s.q('impact_boom',CRUNCH,{gain:.6});s.q('impact_crash',CRUNCH,{gain:.55,rate:.8});s.q('paper_tear',CRUNCH,{gain:.5,rate:.6});
    s.q('kitchen_crash',CRUNCH+2,{gain:.45});for(let i=0;i<4;i++)s.q('book_drop',CRUNCH+2.4+i*.32,{gain:.55,rate:.8});
    s.q('crowd_gasp',CRUNCH+1,{gain:.4});s.q('reverse_swell',62,{gain:.35});
    s.bed('rain_light',63.4,67.6,.05);s.q('book_drop',64.3,{gain:.4});
    s.q('commercial_pop',68,{gain:.5});s.q('commercial_pop',73.1,{gain:.4,rate:.7});s.q('book_drop',74.5,{gain:.3});
  }
});
