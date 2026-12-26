import {defineAd} from '../kit.mjs';

const INK='#17262d', NIGHT='#213641', BONE='#fff1d3', RUST='#be492d',
  PEACH='#ffa36f', ICE='#aee8e6', SLATE='#49717a';
const DISPLAY='Liberation Sans Narrow', TEXT='DejaVu Sans', TAG='Indoor voice. Outdoor weather.';
const POP=4, STRIKES=[4.5,6.5,8], WOW=8, LOGO=10, DROP=12.75;

function type(k,str,x,y,size,fill=INK,opts={}){
  k.text(str,x,y,{font:DISPLAY,size,fill,align:'left',weight:700,tracking:-1.5,...opts});
}
function caption(k,str,x,y,size,fill=INK,opts={}){
  k.text(str,x,y,{font:TEXT,size,fill,align:'left',weight:700,...opts});
}
function bolt(k,x,y,s,color){
  k.layer({x,y,scale:s},()=>k.poly([[9,-42],[-22,3],[-1,3],[-11,42],[24,-10],[4,-10]],color));
}
function stock(k,dark=false){
  k.bg(dark?INK:BONE);
  for(let i=0;i<620;i++){
    const x=k.rnd(i,1)*1280,y=k.rnd(i,2)*720;
    if(y<51&&x<321)continue;
    k.rect(x,y,1+k.rnd(i,3)*5,1,dark?'#f8ead117':'#552f1f25');
  }
  k.line([[64,70],[1216,70]],dark?'#aee8e64c':'#a4443070',2);
}
function printer(k,x,y,s,feed){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(2,6,226,29,'#633f3030');
    k.poly([[-172,-176],[105,-176],[182,-122],[-183,-122]],'#e0c6a1',{stroke:INK,width:4});
    k.rr(-185,-125,370,125,13,'#f5dfb9',{stroke:INK,width:4});
    k.rr(-162,-107,326,59,8,'#c5ab8b',{stroke:INK,width:3});
    k.rr(-111,-90,222,22,4,INK);
    k.rr(143,-33,19,9,4,RUST);
    k.poly([[-94,-79],[94,-79],[119,24*feed-78],[-119,24*feed-78]],BONE,{stroke:INK,width:2});
    k.poly([[-60,-73],[58,-73],[61,-67],[-62,-67]],'#a58c74');
    k.poly([[-131,-37],[129,-37],[155,-18],[-154,-18]],'#e0c6a1',{stroke:INK,width:3});
  });
}
function tin(k,x,y,s,open,{rot=0}={}){
  k.layer({x,y,scale:s,rot},()=>{
    k.ellipse(6,3,164,27,'#111d2855');
    k.rr(-144,-122,288,124,23,k.lin(0,-122,0,0,PEACH,[.33,RUST],[.78,'#a23621'],'#6d2b22'),{stroke:INK,width:5});
    k.rr(-131,-84,262,69,13,RUST,{stroke:'#fba57b',width:2});
    bolt(k,-96,-49,.49,BONE);
    caption(k,'POCKET THUNDER',-70,-39,17,BONE,{tracking:1.1,max:187,small:true});
    k.line([[-121,-12],[121,-12]],'#f69a72',2);
    k.ellipse(0,-117,143,36,k.lin(0,-153,0,-81,'#ffe3b7',PEACH,RUST),{stroke:INK,width:5});
    k.ellipse(0,-118,130,26,k.lin(0,-145,0,-92,INK,NIGHT,SLATE),{stroke:'#f7b68c',width:2});
    k.layer({x:0,y:-131-open*84,sy:1+open*.64,rot:open*-15},()=>{
      k.ellipse(0,8,144,37,RUST,{stroke:INK,width:5});
      k.ellipse(0,0,144,37,k.lin(-150,-38,105,37,BONE,PEACH,[.65,'#df714d'],RUST),{stroke:INK,width:5});
      k.ellipse(0,-1,129,27,null,{stroke:'#fff1d3a0',width:2});
      k.layer({sx:1.25,sy:.4},()=>bolt(k,0,-3,1.22,INK));
      k.rr(-100,-9,37,16,8,null,{stroke:'#fff1d3',width:4});
    });
  });
}
function cloud(k,x,y,s,light){
  k.layer({x,y,scale:s},()=>{
    const c=k.ctx;
    c.beginPath();
    c.moveTo(-158,34);
    c.bezierCurveTo(-225,31,-224,-61,-151,-64);
    c.bezierCurveTo(-145,-136,-57,-167,-9,-108);
    c.bezierCurveTo(38,-142,99,-108,108,-66);
    c.bezierCurveTo(193,-85,225,16,158,38);
    c.bezierCurveTo(90,59,-91,62,-158,34);
    c.closePath();
    k.ink(k.lin(0,-152,0,60,ICE,SLATE,[.73,NIGHT],INK),{stroke:INK,width:7});
    k.ink(ICE,{alpha:light*.55});
    c.beginPath();
    c.moveTo(-145,-76);
    c.bezierCurveTo(-126,-128,-70,-133,-45,-103);
    k.ink(null,{stroke:'#e2fffa',width:4});
    c.beginPath();
    c.moveTo(-9,-109);
    c.bezierCurveTo(4,-91,3,-68,-5,-59);
    c.moveTo(109,-66);
    c.bezierCurveTo(83,-58,75,-42,72,-31);
    k.ink(null,{stroke:'#d4fffaa0',width:4});
    for(let i=0;i<28;i++){
      const a=(k.rnd(i,5)-.5)*295,b=8+k.rnd(i,6)*24;
      k.line([[a,b],[a+6+k.rnd(i,7)*19,b]],'#aee8e63c',2);
    }
  });
}
function opening(k){
  stock(k);
  k.rect(0,521,1280,199,'#e5caa5');
  k.line([[0,521],[1280,521]],'#bb9476',3);
  const p=k.p(1.8,2.35,'inOut');
  printer(k,916+218*p,502-14*p,1.23-.16*p,k.p(.14,1.2));
  tin(k,787+118*p,593+22*p,.53+.60*p,0,{rot:-7+7*p-3*k.p(3.56,POP,'in')});
  if(k.t<2){
    caption(k,'OFFICE MEMO',67,181,20,RUST,{tracking:4});
    type(k,'I changed',62,299,102);
    type(k,'the toner.',62,405,102);
  }else{
    const u=k.p(2,2.35,'back');
    k.layer({y:(1-u)*24,alpha:k.p(2,2.2)},()=>{
      type(k,'Pop for',62,302,102);
      type(k,'emphasis.',62,408,102,RUST);
    });
    const a=k.tween(2.4,3.08,0,1);
    k.trace([[515,424],[596,424],[704,484],[767,485]],a,RUST,4);
    k.layer({x:767,y:485,scale:k.p(2.9,3.16,'back')},()=>k.poly([[0,-10],[21,0],[0,10]],RUST));
  }
}
function strike(k,at,i){
  const light=1-k.p(at,at+.44,'inOut');
  const x=946+(i===1?56:-22),start=190;
  const z=i===2?1.34:i===1?.83:1;
  k.layer({x,y:start,scale:z},()=>{
    const path=[[0,0],[-44,70],[6,73],[-54,151],[-13,142],[-91,281]];
    const length=k.tween(at,at+.08,.29,1);
    k.trace(path,length,ICE,25,{alpha:light*.23});
    k.trace(path,length,BONE,8,{alpha:light});
    k.trace([[-46,147],[-107,177],[-123,222]],k.p(at+.035,at+.14),ICE,4,{alpha:light});
    k.trace([[-5,74],[39,83],[54,121]],k.p(at+.02,at+.12),ICE,4,{alpha:light});
  });
}
function storm(k){
  stock(k,true);
  const peak=Math.max(...STRIKES.map(at=>k.on(at,at+.44)?1-k.p(at,at+.44):0));
  const w=k.p(POP,POP+.54,'back'),power=k.t>=WOW?1.16:1;
  const r=k.tween(POP+.12,WOW,225,282);
  k.circle(957,322,r,NIGHT,{stroke:'#aee8e64c',width:2});
  k.circle(957,322,r-24,null,{stroke:'#aee8e64c',width:2,dash:[3,9]});
  k.circle(957,322,r-63,null,{stroke:'#aee8e635',width:2});
  k.line([[957,322],[957+202*k.wave(.21),322-202*k.wave(.21,.25)]],'#aee8e653',2);
  k.layer({x:954,y:236+(1-w)*194,scale:w*power},()=>{
    for(let i=0;i<27;i++){
      const u=(k.t*(1.5+k.rnd(i,10)) + k.rnd(i,11))%1;
      const x0=(k.rnd(i,12)-.5)*304-u*52,y0=38+u*200;
      k.line([[x0,y0],[x0-5,y0+16]],ICE,2,{alpha:Math.sin(Math.PI*u)*.61});
    }
    cloud(k,0,7*k.wave(.63),1,peak);
  });
  STRIKES.forEach((at,i)=>{if(k.on(at,at+.44))strike(k,at,i)});
  const shake=peak*Math.sin((k.t-POP)*58);
  tin(k,943+shake*9,643,1.03,w,{rot:shake*3-4*w});
  const a=k.t<6?POP:k.t<WOW?6:WOW;
  const u=k.p(a,a+.26,'back'),v=k.p(a,a+.14);
  k.layer({x:65,y:284+(1-u)*38,alpha:v},()=>{
    if(a===POP){
      type(k,'I changed',0,0,114,BONE);
      type(k,'the toner.',0,121,114,ICE);
    }else if(a===6){
      type(k,'I changed',0,0,114,BONE);
      type(k,'the toner.',0,121,114,ICE);
      k.line([[4,149],[455,149]],PEACH,5);
    }else{
      type(k,'IT WAS',0,0,107,BONE);
      type(k,'BEIGE.',-5,164,194,PEACH,{max:580});
    }
  });
}
function drop(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.poly([[0,-12],[-7,2],[7,2]],ICE);
    k.circle(0,3,7,ICE);
  });
}
function endCard(k){
  stock(k);
  k.poly([[813,72],[1280,72],[1280,650],[702,650]],RUST);
  k.line([[834,104],[1218,104],[1218,616],[747,616]],'#ffa36fa0',2);
  const settle=k.p(LOGO,LOGO+.49,'out');
  const lock=k.p(LOGO,LOGO+.37,'back');
  k.layer({x:62,y:247+(1-lock)*33,alpha:k.p(LOGO,LOGO+.2)},()=>{
    type(k,'POCKET',0,0,127,INK,{max:445});
    type(k,'THUNDER',-2,132,141,INK,{max:583});
    k.layer({x:523,y:-45,rot:10,scale:k.p(LOGO+.14,LOGO+.51,'back')},()=>{
      k.circle(0,0,43,RUST);
      bolt(k,0,0,.72,BONE);
    });
    k.line([[4,166],[576,166]],RUST,4);
  });
  k.layer({y:16*(1-k.p(LOGO+.27,LOGO+.58)),alpha:k.p(LOGO+.27,LOGO+.53)},()=>{
    caption(k,TAG,66,463,32);
  });
  const shut=k.p(DROP-.48,DROP+.25,'backIn'),mist=k.p(LOGO,LOGO+.66,'out')*(1-k.p(DROP-.88,DROP-.26,'inOut'));
  tin(k,1013,575+(1-settle)*56,1.03,.74*(1-shut),{rot:-7});
  cloud(k,1024,241+12*k.wave(.55),.76*mist,0);
  cloud(k,1024,324+4*k.wave(.68),.24*k.p(DROP-.88,DROP-.4),0);
  const d=k.p(DROP-.19,DROP+.30,'in');
  if(k.on(DROP-.19,DROP+.3))drop(k,1024,341+121*d,1.16);
  const splash=k.p(DROP+.3,DROP+.65);
  if(k.on(DROP+.3,DROP+.65))for(let i=0;i<4;i++)drop(k,1024+(i-1.5)*21*splash,462-50*Math.sin(Math.PI*splash),.62*(1-splash));
  const g=k.p(DROP+.34,DROP+.65,'back');
  k.layer({x:66,y:526+(1-g)*14,alpha:k.p(DROP+.34,DROP+.6)},()=>{
    k.rr(0,-27,413,52,4,INK);
    caption(k,'Now with a drizzle setting.',17,8,25,BONE);
  });
  k.legal('Indoor weather only. Actual gravitas may vary.',{y:698,size:17,font:TEXT,fill:INK});
}

export default defineAd({
  id:'pocket-thunder',title:'Pocket Thunder',tagline:TAG,seconds:15,cast:{},
  draw(k){
    if(k.t<POP)opening(k);
    else if(k.t<LOGO)storm(k);
    else endCard(k);
  },
  sound(s){
    s.bed('amb_office',0,POP,.17);
    s.q('drawer_metal',.34,{gain:.23,rate:1.4});
    s.q('light_switch',3.56,{gain:.35});
    s.q('cork_pop',POP,{gain:.55,rate:1.22});
    s.music({bpm:120,chords:'Dm6 A7',parts:[
      {voice:'marimba',octave:4,mode:'arp',pattern:'x.....x...x.....',gain:.44,length:2},
      {voice:'pluck',octave:2,mode:'root',pattern:'x.......x.......',gain:.32,length:4}
    ]},{from:0,to:3.68,gain:.6});
    s.bed('rain_light',POP,LOGO,.26);
    s.music({bpm:120,chords:'Dm Bb A7',drums:{boom:'x.........x.....',tom:'......x.......x.'},drumGain:.42,parts:[
      {voice:'strings',octave:3,pattern:'x.......x.......',length:9,gain:.37},
      {voice:'brass',octave:3,mode:'fifth',pattern:'....x.....x...x.',length:2,gain:.28}
    ]},{from:POP,to:9.76,gain:.54});
    STRIKES.forEach((at,i)=>{
      s.q('impact_boom',at,{gain:i===2?.55:.35,to:at+.65,fadeOut:.36});
      s.q('thunder_roll',at,{gain:i===2?.76:.48,pan:i===1?.3:-.14,rate:i===2?.85:1.2,to:Math.min(at+1.6,LOGO),fadeOut:.54});
    });
    s.music({bpm:120,chords:'D6',melody:[
      {voice:'bell',notes:'A4:2 C#5:1 E5:1 D5:17',gain:.4},
      {voice:'pad',notes:'D3+A3+F#4+B4:21',gain:.35}
    ]},{from:LOGO,to:DROP-.16,gain:.6,fadeOut:.4});
    s.q('water_splash',DROP+.3,{gain:.45,rate:1.9,to:DROP+.66,fadeOut:.15});
    s.q('light_switch',DROP+.53,{gain:.26});
    s.music({bpm:120,chords:'D',melody:[
      {voice:'bell',notes:'A4:2 D5:12',gain:.4},
      {voice:'pad',notes:'D3+F#4:12',gain:.28}
    ]},{from:DROP+.67,to:15,gain:.55,fadeOut:.55});
  }
});
