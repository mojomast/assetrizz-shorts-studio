// A silent picture: 4:3 gate, grey stock, scratches, intertitle cards and a pit piano.
import {anthology,prog,shape} from '../anthology.mjs';
import {mix,TAU} from '../cine.mjs';
const INK='#17130e',CREAM='#efe6d2',F='Lora';
const jit=u=>Math.sin(Math.floor(u*14)*91.7)*3;
const card=(k,text)=>{k.bg('#0c0a08');k.rr(230,96,820,500,8,null,{stroke:CREAM,width:4});k.rr(248,114,784,464,4,null,{stroke:CREAM,width:1.5});for(const [x,y] of [[248,114],[1032,114],[248,578],[1032,578]])k.star(x,y,20,CREAM,{points:4,inner:.3});
  k.wrap(text,660,{size:46,font:F,italic:true,weight:400}).forEach((r,i,a)=>k.text(r,640,362-(a.length-1)*32+i*64,{size:46,font:F,italic:true,weight:400,fill:CREAM}))};
const room=(k,floor=520)=>{k.bg('#b9b1a0');for(let x=170;x<1110;x+=90)k.rect(x,60,34,floor-60,'#a9a08e');k.rect(0,floor,1280,200,'#6b6253');for(let x=0;x<1300;x+=130)k.line([[x,floor],[x*1.6-380,720]],'#4c4539',3)};
const gent=(k,x,y,{lean=0,walk=0,brow=0,moustache=true,arm=0,hat=true,s=1,dress=false}={})=>k.layer({x,y,scale:s,rot:lean},()=>{
  const g=Math.sin(walk)*26;k.line([[-14,-100],[-14-g,0]],INK,22);k.line([[14,-100],[14+g,0]],INK,22);k.ellipse(-24-g,2,26,10,INK);k.ellipse(24+g,2,26,10,INK);
  dress?k.poly([[-78,-70],[78,-70],[26,-210],[-26,-210]],'#2a241c'):k.rr(-48,-216,96,128,30,'#2a241c');k.poly([[-12,-214],[12,-214],[0,-170]],CREAM);
  k.line([[-40,-196],[-86,-130]],'#2a241c',18);k.line([[40,-196],[96,mix(-130,-260,arm)]],'#2a241c',18);k.circle(-86,-130,13,CREAM);k.circle(96,mix(-130,-260,arm),13,CREAM);
  k.circle(0,-262,48,'#e8dfca',{stroke:INK,width:4});k.circle(-16,-270,6,INK);k.circle(16,-270,6,INK);k.line([[-28,-288+brow*8],[-6,-288-brow*8]],INK,5);k.line([[6,-288-brow*8],[28,-288+brow*8]],INK,5);
  if(moustache)shape(k,c=>{c.moveTo(0,-248);c.bezierCurveTo(-14,-262,-40,-250,-46,-232);c.bezierCurveTo(-26,-244,-10,-236,0,-238);c.bezierCurveTo(10,-236,26,-244,46,-232);c.bezierCurveTo(40,-250,14,-262,0,-248)},INK);
  if(hat){k.ellipse(0,-304,58,11,INK);k.rr(-32,-362,64,60,12,INK)}});
const bowler=(k,x,y,rot=0,s=1)=>k.layer({x,y,rot,scale:s},()=>{k.ellipse(0,0,70,14,INK);shape(k,c=>{c.moveTo(-42,0);c.bezierCurveTo(-46,-66,46,-66,42,0)},INK)});
const loaf=(k,x,y,s=1,face=true,veil=false)=>k.layer({x,y,scale:s},()=>{k.rr(-80,-96,160,96,44,'#d6cbb0',{stroke:INK,width:5});[-34,6,46].forEach(a=>k.line([[a-12,-88],[a+10,-60]],INK,4));if(face){k.circle(-24,-42,6,INK);k.circle(20,-42,6,INK);k.arc(-2,-34,16,110,250,{stroke:INK,width:4})}if(veil)k.poly([[-50,-92],[50,-92],[110,20],[-110,20]],'#ffffff66')});
// Each entry: [from,to,'card text'] or [from,to,shot].
const reel=(list)=>(k,u)=>{const e=list.find(([a,b])=>u>=a&&u<b)??list.at(-1);k.layer({x:jit(u),y:jit(u+7)*.5},()=>typeof e[2]==='string'?card(k,e[2]):e[2](k,u-e[0],u))};

const hat={title:'The Hat That Would Not',lines:[],
  draw:reel([[0,7,(k,v)=>{room(k);const x=mix(230,610,prog(v,2.8,6,'inOut'));gent(k,x,520,{walk:v<6?v*8:0,hat:false});bowler(k,x,v<6?170:170,0)}],
    [7,11,'Mr. Pettibone’s hat had opinions.'],
    [11,17,(k,v)=>{room(k);gent(k,610,520,{hat:false,brow:1,arm:prog(v,1,2)-prog(v,4,4.5)});bowler(k,610+prog(v,2,4,'inOut')*260,170-Math.sin(prog(v,2,4,'linear')*Math.PI)*60,prog(v,2,4)*30)}],
    [17,21,'It wished to see the sea.'],
    [21,28,(k,v)=>{k.bg('#cfc8b6');k.circle(940,180,70,CREAM);for(let i=0;i<6;i++)shape(k,c=>{c.moveTo(0,420+i*50);for(let x=0;x<=1280;x+=80)c.quadraticCurveTo(x+40,390+i*50+Math.sin(v*3+i+x)*16,x+80,420+i*50);c.lineTo(1280,720);c.lineTo(0,720)},`rgb(${120-i*16},${112-i*15},${96-i*13})`);bowler(k,mix(300,900,v/7),430+Math.sin(v*3)*14,Math.sin(v*3)*9,1.3);if(v>3.5)gent(k,160,520,{hat:false,arm:.9+Math.sin(v*9)*.1,brow:1})}],
    [28,30,'He never wore another.']]),
  sound(s,t){s.music({bpm:132,chords:'C G7 C G7 F C G7 C',parts:[{voice:'piano',pattern:'x...x...x...x...',mode:'root',octave:2,gain:.55},{voice:'piano',pattern:'..x...x...x...x.',octave:4,gain:.35}],melody:[{voice:'piano',notes:'E5:2 F5:2 G5:4 C6:4 G5:4 A5:2 G5:2 F5:4 D5:8',gain:.45,loop:true}]},{from:t,to:t+21,fadeOut:.4});
    s.music({bpm:72,chords:'F C Dm Bb',parts:[{voice:'piano',pattern:'x.x.x.x.x.x.x.x.',mode:'arp',octave:3,gain:.5}],melody:[{voice:'strings',notes:'A4:16 C5:16 F5:16 D5:16',gain:.3}]},{from:t+21,to:t+30,fadeOut:1.5})}};

const bread={title:'Love Among the Bread',lines:[],
  draw:reel([[0,6,(k,v)=>{room(k);k.rect(280,360,720,26,'#3b332a');gent(k,360,520,{dress:false,brow:-1,arm:.3+Math.sin(v*6)*.2});loaf(k,760,360,1.6,true)}],
    [6,10,'“Albert, I am already spoken for.”'],
    [10,15,(k,v)=>{room(k);k.rect(280,360,720,26,'#3b332a');gent(k,360,520,{brow:1});loaf(k,720,360,1.5,true);loaf(k,mix(1300,900,prog(v,0,2)),360,1.9,true)}],
    [15,19,'By the butter. Since Tuesday.'],
    [19,25,(k,v)=>{room(k);gent(k,660,520,{lean:-prog(v,.5,1.5,'bounce')*78,brow:1,moustache:true});k.rect(640,360,400,26,'#3b332a');loaf(k,780,360,1.4,true,true);loaf(k,930,360,1.7)}],
    [25,30,'Albert took up crackers.']]),
  sound(s,t){s.music({bpm:96,swing:.2,chords:'Am E7 Am Dm E7 Am',parts:[{voice:'piano',pattern:'x..xx...',mode:'arp',octave:3,gain:.5}],melody:[{voice:'strings',notes:'E5:6 D#5:2 E5:8 A5:12 G5:4 F5:8 E5:8',gain:.35,loop:true}]},{from:t,to:t+19,fadeOut:.3});s.q('music_sad_trombone',t+20,{gain:.45});
    s.music({bpm:120,chords:'C F G C',parts:[{voice:'piano',pattern:'x.x.x.x.',octave:4,gain:.5}]},{from:t+22,to:t+30,fadeOut:.6})}};

const nap={title:'The Great Nap',lines:[],
  draw:reel([[0,7,(k,v)=>{room(k);k.rr(420,410,440,90,30,'#3b332a');gent(k,500,450,{lean:prog(v,3,4.5,'in')*86,hat:v<3.5,brow:0})}],
    [7,11,'“Only ten minutes,” he said.'],
    [11,19,(k,v)=>{const y=Math.floor(v*1.6);room(k);k.rr(420,410,440,90,30,'#3b332a');gent(k,500,450,{lean:86,hat:false});
      for(let i=0;i<Math.min(y,9);i++)k.line([[180+i*30,480],[180+i*30,480-i*30],[210+i*30,450-i*30]],'#2a241c',5);k.circle(980,170,70,CREAM,{stroke:INK,width:5});k.line([[980,170],[980+Math.cos(v*9)*52,170+Math.sin(v*9)*52]],INK,6);k.line([[980,170],[980+Math.cos(v*.8)*34,170+Math.sin(v*.8)*34]],INK,8);
      k.text(String(1924+y*3),640,180,{size:72,font:F,fill:INK,small:true})}],
    [19,23,'He woke refreshed. Far too refreshed.'],
    [23,28,(k,v)=>{room(k);for(let i=0;i<40;i++){const a=i*.7;k.line([[640,330],[640+Math.cos(a)*700*prog(v,0,.6),330+Math.sin(a)*700*prog(v,0,.6)]],'#8d8473',3)}gent(k,640,520-Math.abs(Math.sin(v*5))*120,{arm:1,brow:-1,hat:false,s:1.1});
      shape(k,c=>{c.moveTo(600,270);c.bezierCurveTo(560,360,700,420,640,480)},'none',{stroke:CREAM,width:30})}],
    [28,30,'He is still doing chores.']]),
  sound(s,t){s.music({bpm:66,chords:'F Bb C F',parts:[{voice:'piano',pattern:'x.......x.......',mode:'arp',octave:4,gain:.4},{voice:'strings',pattern:'x...............',length:16,octave:3,gain:.3}]},{from:t,to:t+19,fadeOut:.5});
    s.music({bpm:168,chords:'D A7 D G A7 D',drums:{wood:'x.x.x.x.'},parts:[{voice:'piano',pattern:'x.x.x.x.',mode:'arp',octave:4,gain:.5}]},{from:t+19,to:t+30,fadeOut:.5})}};

export default anthology({id:'set-silent-reels',title:'THREE SILENT REELS',tagline:'Nobody says a word. The piano says plenty.',segments:[hat,bread,nap],
  card(k,title,i,u){card(k,title);k.text('REEL '+['ONE','TWO','THREE'][i],640,200,{size:28,font:F,tracking:8,fill:CREAM})},
  finish(k){k.grade('sepia',.75);k.oldFilm(1);k.grain(.22);k.vignette(.7);k.letterbox(4/3,'#050403')}});
