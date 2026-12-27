// Local plates for NIGHT MAIL. Run with node press.mjs cover / backdrop / card.
import {createCanvas,Path2D} from '@napi-rs/canvas';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {title} from './title.mjs';
import {normalizeVectorArt,inspectVectorArt,drawVectorArt} from '../../vector-art.mjs';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const pi=Math.PI, tau=pi*2;
const indigo='#0a112d',milk='#fff4c5',white='#fffde3',sand='#ffcb5e',coral='#ff6236',coal='#170f24';
let c,seed,W,H=900,wide;
const rand=(k=1)=>(seed=seed*16807%2147483647)/2147483647*k;
const sym=n=>rand(2*n)-n;
const pick=(...f)=>f[Math.floor(rand(f.length))];
function many(n,f){for(let k=0;k<n;k++) f(k)}
function space(f){c.save();f();c.restore()}
function frame(x,y,angle,s,f,t=s){space(()=>{c.translate(x,y);c.rotate(angle*pi/180);c.scale(s,t);f()})}
function alpha(a,f){space(()=>{c.globalAlpha=a;f()})}
function wash(f){space(()=>{c.globalCompositeOperation='screen';f()})}
function stops(g,v){v.forEach((a,i)=>Array.isArray(a)?g.addColorStop(...a):g.addColorStop(i/(v.length-1),a));return g}
const G=(x,y,X,Y,...v)=>stops(c.createLinearGradient(x,y,X,Y),v),V=(a,b,...v)=>G(0,a,0,b,...v),U=(a,b,...v)=>G(a,0,b,0,...v),O=(x,y,r,...v)=>stops(c.createRadialGradient(x,y,0,x,y,r),v);
function render(d,f,s,w){if(f){c.fillStyle=f;c.fill(d)}if(s&&w>0){c.strokeStyle=s;c.lineWidth=w;c.stroke(d)}}
function p(d,...v){render(typeof d==='string'?new Path2D(d):d,...v)}
function l(d,s,w=1){p(d,null,s,w)}
function box(x,y,w,h,f,r=0,s,z=1){const d=new Path2D;d.roundRect(x,y,w,h,r);render(d,f,s,z)}
function e(x,y,a,b,...v){const d=new Path2D;d.ellipse(x,y,a,b,0,0,tau);render(d,...v)}
function o(x,y,r,...v){e(x,y,r,r,...v)}
function clip(d,fn){space(()=>{c.clip(typeof d==='string'?new Path2D(d):d);fn()})}
function glow(x,y,r,f,opacity=1){alpha(opacity,()=>o(x,y,r,O(x,y,r,f,f.slice(0,7)+'00')))}
function soft(x,y,a,b,f,alpha=1,ang=0){frame(x,y,ang,1,()=>glow(0,0,a,f,alpha),b/a)}
function spark(x,y,r,f=white,t=0){frame(x,y,t,r/10,()=>p('M0 -14Q1 -1 9 0Q1 1 0 14Q-1 1 -9 0Q-1 -1 0 -14Z',f))}
function star(x,y,r,k,f,a=0,z=.48){let d=new Path2D;for(let i=0;i<k*2;i++){const v=(i/k+a/180)*pi,b=i%2?r*z:r;d.lineTo(x+Math.sin(v)*b,y-Math.cos(v)*b)}d.closePath();p(d,f)}
function glint(x,y,r,ang=0,tint='#ffd576'){
  wash(()=>{glow(x,y,r*1.5,tint,.67);soft(x,y,r*3,.07*r,tint,.8,ang);spark(x,y,r,white,ang);spark(x,y,r*.45,'#ffe69e',ang+45);o(x,y,r*.16,white)});
}
function brass(x,X){return U(x,X,'#963032',[.18,'#faab41'],[.3,'#fffab2'],[.52,'#ffc24a'],[.72,'#ea7525'],[.94,'#ffe676'],'#fffdd5')}
function rim(r){return V(-r,r,'#fffec8','#ffc356','#942b23','#ed8a26','#fff196')}

// Spoked drivers, eccentrics and sills. The wheel origins recede to a single vanishing point.
function driver(x,y,s){frame(x,y,-6,s,()=>{
  o(7,2,36,'#0b0b20');o(0,0,35,'#301729');o(0,0,32,rim(32));o(0,0,28,indigo);o(0,0,24,'#46152b','#d13b20',3);
  many(13,i=>frame(0,0,360*i/13,1,()=>p('M-1 -8L-3 -23H3L1 -8Z','#dd3b21','#f48237',.65)));
  o(0,0,11,'#7f2322','#ff7521',3);o(0,0,7,rim(8));o(0,0,3,indigo);
  l('M-23 -22Q-39 0 -22 22',milk,1.8);l('M16 20Q-5 32 -18 19','#fa672e',2);
},s*1.46)}

function coach(x,X,tint=0){
  const n=(x+490)/220,N=(X+490)/220,y=(a,b)=>113+(b-113)*a;
  const B=(a,b,w=0,h=0)=>`M${x+w*n} ${y(n,a)}L${X-h*N} ${y(N,a)}L${X-h*N} ${y(N,b)}L${x+w*n} ${y(n,b)}Z`;
  p(B(80,136),'#0c1026');
  const size=1+(X-x)/27,k=Math.max(3,Math.round(7*size/5));
  for(let f of [0,.1,.74,.87]){let z=x+(X-x)*f;driver(z,y((z+490)/220,128),(z+490)/220*.33)}
  p(B(16,122),G(x,4,X,120,'#ff7244','#a51935','#5e1636'),coal,1);
  p(`M${x} ${y(n,35)}Q${x-3*n} ${y(n,9)} ${x+9*n} ${y(n,2)}L${X-7*N} ${y(N,2)}Q${X+1*N} ${y(N,11)} ${X} ${y(N,35)}Z`,G(x,y(n,4),x+11,y(n,4)+34,'#ffe695','#ab5038','#34213a','#e63e25'),coal,.95*N);
  p(B(31,84),'#251634');p(B(30,33),sand);p(B(82,87),'#f3a537');p(B(92,95),'#ffe498');p(B(100,103),'#ff7330');p(B(110,123),'#341332');p(B(116,119),'#b05636');
  for(let i=0;i<k;i++){
    let r=(Math.pow(1.6,i/k)-1)/.6,u=(Math.pow(1.6,(i+1)/k)-1)/.6;
    const a=x+(X-x)*r,b=x+(X-x)*u,w=b-a,g=(a+490)/220;
    frame(a,y(g,47),0,1,()=>{c.transform(1,-.27,0,1,0,0);
      box(w*.1,-6*g,w*.83,g*36,'#a43927',1.8*g);box(w*.18,-5*g,w*.64,g*32,V(-3*g,29*g,'#ff6723','#ffbc37','#fffac6'),1.1*g);
      box(w*.1,3*g,w*.85,.9*g,'#a73920');box(w*.2,24*g,w*.6,2*g,white);
      if(i%3===0)box(w*.7,-4*g,w*.12,30*g,'#ad3431');
    });glow(a+w/2,y(g,63),21*g,'#ff980dad',.33);
  }
  box(x,y(n,14),n*3,n*106,indigo);p(B(109,116),'#12122a');
  let body=B(28,140);p(body,'#0a1955'+['05','30','44','55','65'][tint]);
}

function letterBadge(){
  // Raised, scalloped wings sweep around the round nose.
  const raised=[
    'M-13 34Q-45 32 -86 7L-74 23Q-45 37 -13 40Z M-13 44Q-45 40 -65 32L-54 44Q-34 50 -13 50Z M-13 54L-46 50L-34 59L-13 60Z',
    'M37 34Q67 32 85 11L83 24Q66 37 37 40Z M37 44Q65 40 79 32L75 42Q60 49 37 50Z M37 54L68 50L60 59L37 60Z',
  ];
  for(const d of raised){frame(0,2.5,0,1,()=>p(d,'#6f131f','#7d191b',3));p(d,brass(-69,64),milk,.85)}
  frame(13,46,1,1,()=>{
    box(-25,-17,50,36,'#6d1622',3,'#711527',2);box(-24,-18,48,34,brass(-21,25),3,milk,1);
    p('M-20 -13H20V12H-20Z','#fff3bb','#7e1e17',1.8);
    p('M-20 12L0 -5L20 12Z','#fbb347','#9e381d',1.5);
    p('M-20 -13L0 4L20 -13Z',white,'#a83220',1.8);
    o(0,3,4.7,'#da2719');star(0,3,3.4,5,milk);
  });
  glint(-10,29,5,-8);
}

function lamp(x,y,r,skew=0){
  frame(x,y,skew,r/33,()=>{
    e(-3,4,39,41,'#531220');o(0,0,39,rim(39),coal,1.3);o(0,0,36,'#921d1e');o(0,0,34,brass(-30,32));o(0,0,30,'#10102c');o(0,0,27,rim(28));o(0,0,24,'#c34118');o(0,0,22,'#fffbc2');
    many(12,i=>frame(0,0,30*i,1,()=>{o(0,32,1.2,'#a1321d');o(0,31.3,.8,white)}));
    l('M-26 -25Q-5 -42 18 -31',white,2);
  },r/33*1.11);
  wash(()=>{
    glow(x,y,r*3.5,'#ff9c0d',.35);glow(x,y,r*1.35,'#ff8102');glow(x,y,r,'#fffda7');o(x,y,r*.56,'#fffee1');
    soft(x,y,r*3.3,r*.07,'#fffaa0',.95,6);soft(x,y,r*.04,r*1.8,'#ffce4e',.75,6);
  });
}

function locomotive(){
  // Carriage train and foreshortened running gear.
  [[-483,-466],[-465,-441],[-440,-411],[-410,-361],[-359,-268]].forEach(([a,b],i)=>coach(a,b,4-i));
  p('M-273 29L-249 26L-221 121L-270 125Z',indigo);
  p('M-260 85L-35 74L70 104L50 143L1 160L-240 132L-267 123Z','#0e1024',coal,3);
  for(let [x,y,r] of [[-246,126,.47],[-217,127,.59],[-177,128,.73],[-131,130,.85],[-78,132,.88]])driver(x,y,r);
  l('M-246 129L-80 146L-116 119',indigo,9);l('M-246 129L-80 146L-116 119',brass(-257,-72),5.4);l('M-245 128L-81 145','#fff0a7',1.2);
  for(let x of [-244,-219,-174,-128,-80]){let y=129+(x+244)/10;o(x,y,4.5,'#431632',sand,1.2);o(x-1,y,2,'#ff942d')}
  // Folded roof cowling and horn.
  p('M-237 18L-230 -5L-204 -21L-180 -23L-172 -11Z',U(-237,-179,'#f28047','#451539','#c52c21'),coal,1.6);
  p('M-185 -24L-175 -47L-143 -67L-127 -54Z',brass(-186,-145),coal,2);
  p('M-193 -38L-119 -75L-117 -67L-189 -29Z',rim(51),indigo,1.6);
  p('M-190 -37L-120 -76L-124 -70L-191 -34Z',milk);
  p('M-161 -38L-124 -82Q-119 -89 -96 -89L-79 -73Z','#f12c1d',indigo,2);
  l('M-135 -67Q-118 -92 -98 -88',milk,2.8);
  p('M-104 -95L-84 -111L-68 -114L-52 -105Z',brass(-107,-65),indigo,1.8);
  const body='M-265 28Q-265 8 -249 0L-84 -95C-19 -133 41 -120 69 -77Q88 -51 88 1L90 75Q91 113 68 129Q22 154 -73 115L-265 111Z';
  p(body,G(-121,-81,-43,134,'#ff9249','#f7311e','#cf1722','#8c1126','#3c1131'),indigo,3.3);
  clip(body,()=>{
    p('M-294 33L-44 -112L-51 14L-290 88Z',G(-137,-57,-107,32,'#f03724','#aa1326','#ef261b','#fa5828'));
    p('M-300 68Q-187 49 -96 11L-64 68L-300 86Z','#92132d');
    p('M-290 81L-101 61L-30 123L-269 112Z',G(-185,60,-183,119,'#5c132f','#270f2d','#241129','#71122c'));
    // Side vents, rivets, portholes.
    for(let i=0;i<11;i++){
      const x=-170+6*i,y=31-(x+170)*.24;
      l(`M${x} ${y}l-3 22`,'#761527',3.5);l(`M${x+1.8} ${y}l-3 22`,'#ff7b34',1);
    }
    for(let i=0;i<17;i++){let x=-254+i*9,y=74-(x+254)*.113;o(x,y,1.35,'#931124');o(x-.35,y-.64,.84,'#ffce78')}
    for(let i=0;i<3;i++){
      let x=-239+i*23,y=48-(x+239)*.29;
      frame(x,y,5,.64,()=>{o(0,0,12,indigo,'#721129',3);o(0,0,10,'#36162a','#ffaf37',2.3);o(0,0,7,V(-5,5,'#eb5323','#ffe862'));l('M-7 -1H7','#af2124',1.3)},1);
    }
    // Sweep of the chrome on the side of the boiler.
    p('M-288 70L-65 31L-54 42L-288 73Z',brass(-266,-54));
    p('M-288 78L-65 44L-55 51L-288 80Z',brass(-198,-59));
    p('M-288 86L-65 62L-53 68L-288 88Z','#ff8f31');
    p('M-276 89L-59 79L-67 94L-280 94Z',G(-264,0,-59,0,'#961632','#ed301f','#ff4024'));
    l('M-265 102L-63 105',coral,4);l('M-270 106L-65 114','#ffdd82',2.3);
    // Lip of roof in reflected sky light.
    p('M-297 13L-46 -131L75 -93L70 -61Q32 -107 -61 -79L-280 30Z',G(-144,-68,-115,-32,'#ffd37b','#fc4223','#bb1320','#521032'));
    p('M-263 14L-71 -94L-46 -99L-248 12Z','#ffb452');
    l('M-258 8L-92 -92Q-34 -128 19 -105','#fff0a0',4);
    l('M-261 6L-84 -97Q-20 -132 32 -104','#affdea',2);
    // Raised central cowl.
    p('M-114 33C-85 -112 -27 -123 22 -107Q86 -96 99 -35L101 137L-78 108Z',O(33,-64,173,'#ff9a33','#ff4a1e','#fa2415','#c8111f','#5d0e26'));
    p('M-121 76Q-95 -19 -72 -37L-29 71L-76 90Z','#c81122');
    p('M-90 2L-69 64L-35 86L-100 64Z','#99111d');
    p('M43 -120Q102 -26 70 84L99 85V-72Z','#ff8333');
    l('M68 -80Q90 -50 88 12L82 88','#ffec86',6);
    // Windshield. Gold uprights taper with the leading edge.
    let windows='M-251 22L-66 -75Q-14 -102 54 -81Q75 -74 77 -37L-89 -7L-255 42Z';
    p(windows,indigo,'#721029',6);l(windows,brass(-182,74),2.4);
    clip(windows,()=>{
      p('M-275 24L-100 -62L-48 -89L-68 -23L-290 72Z',G(-169,-32,-149,19,'#170f2d','#87222b','#fe8024','#ffc243'));
      p('M-74 -70Q-13 -100 43 -79L49 -52Q-24 -55 -90 -21Z',V(-83,-34,'#182644','#254975','#3a76a0','#8ed3c8'));
      p('M-83 -51L-7 -96H14L-68 -29Z M-55 -32L21 -91L25 -88Z','#aafbe661');
      p('M14 -51L48 -75L72 -71L39 -47Z','#fff2a150');
      p('M-72 -19L-42 -37Q13 -60 81 -52L81 -33Z',V(-53,-24,'#f55726','#ff9828','#ffe477'));
      p('M52 -86L80 -74V-40L63 -50Z',V(-79,-44,'#b32424','#ffb536','#fffb9b'));
      for(let x of [-231,-208,-180,-147,-109,-64,-10,42]){
        const y=Math.max(-100,-113-x*.5),dx=x<0?-6:7;
        l(`M${x} ${y}l${dx} 81`,coal,x<-90?8:10);l(`M${x+3} ${y}l${dx} 81`,'#f4622a',x<-90?2.1:2.4);
      }
      p('M-255 36L-110 -21L-116 -14L-262 47Z',milk);
    });
    const hood='M-107 38Q-91 -17 -56 -40C-25 -63 38 -67 67 -46Q78 -39 86 -16L96 78Q12 111 -97 52Z';
    p(hood,O(59,-28,168,'#ff4d19','#ff2e14','#eb100e','#c40c1c','#720f28'),'#811324',1.8);
    p('M-106 35Q-90 -17 -55 -41C-25 -63 38 -68 68 -46Q24 -67 -17 -48Q-66 -34 -106 35Z',V(-53,27,'#fff997','#ffbc51','#f32b1a'));
    l('M-105 28Q-90 -15 -53 -42C-22 -63 38 -67 64 -49','#fff4a1',2.6);
    p('M-93 21L-47 -16L-60 3L-79 18Z','#ff5f27');
    p('M57 -47Q88 -31 85 18Q75 -24 57 -47Z','#ffbe3c');
    l('M80 -29Q97 -1 86 66',milk,5.5);
    l('M-267 16L-267 123','#ff8649',8);
    l('M-262 30L-260 110','#ee321a',2.5);
  });
  l('M-261 11Q-253 -1 -238 -6L-84 -95Q5 -145 62 -87',milk,1.5);
  // Large fluted pilot and bumper.
  let skirt='M-99 74Q-25 91 87 66L93 88L99 133Q68 154 14 166Q-2 169 -25 160L-89 133Z';
  p(skirt,U(-86,103,'#64132b','#d22422','#29102d','#741127','#e64524'),coal,3);
  p('M-87 101Q-2 127 88 97L94 134Q53 151 6 161Q-40 154 -81 133Z','#140e24');
  many(17,i=>{
    const u=i/16,x=-77+159*u,y=108+10*Math.sin(u*pi)-9*u,h=29+16*Math.sin(u*pi);
    p(`M${x} ${y}l-3 ${h-5}l6 3l3 ${-h}Z`,V(y,y+h,'#451532','#b53125','#ff8631','#6d1a21'));
    l(`M${x} ${y+6}l-1.3 ${h-10}`,'#ffcf5f',1.4);
  });
  p('M-92 127Q-37 148 9 151Q59 141 97 123L101 137Q53 159 10 166Q-19 166 -92 135Z',brass(-99,101),coal,2);
  l('M-85 131Q-38 149 9 153Q60 142 98 126',milk,2.2);
  p('M-117 65Q-23 96 89 63L96 79Q52 111 10 113Q-37 113 -118 86Z',brass(-118,96),coal,2.1);
  p('M-117 76Q-32 105 9 101Q58 98 94 73L98 82Q48 116 14 118Q-30 119 -120 88Z','#270e26',coal,2);
  p('M-118 85Q-18 121 15 113Q60 108 96 79L97 88Q50 122 16 125Q-26 128 -115 94Z',brass(-119,97));
  l('M-110 69Q-19 98 87 65',milk,2.3);l('M-116 89Q5 131 48 108','#ffbb3a',1.6);
  for(let i=0;i<15;i++){let x=-108+i*13;o(x,90+16*Math.sin((x+108)/189*pi)-.022*x,1.25,'#e89330')}
  // One narrow golden prow runs off the star-stamped envelope.
  p('M6 67L23 67L17 152L9 160Z',brass(5,21),coal,1.2);l('M11 73L13 149',milk,1.6);
  box(-1,92,31,23,'#4a1428',6,sand,2);box(3,96,24,15,'#150f20',4,'#e57a24',1.7);box(8,99,14,8,'#611526',2);
  letterBadge();lamp(-67,77,13,-4);lamp(73,72,12,4);lamp(12,-11,29,-6);
  glint(-42,-46,6);glint(-107,71,5,27);glint(73,137,7,10);glint(-157,-51,4,4);
}

function posterTitle(){
  // Stacked impression of the same hand-drawn type as the title card.
  let [a,b]=card.items.filter(o=>o.transform?.y===246);
  function type(group,x,y,w,h){
    const letters=group.items[4].d;
    frame(x,y,0,w,()=>{
      c.transform(1,0,-.085,1,13,0);
      frame(-4,18,0,1,()=>p(letters,'#09102c','#09102c',9));
      for(let k=12;k>=0;k--)frame(-k*.35,k,0,1,()=>p(letters,k>10?'#87252e':k>5?'#e33820':k>3?'#ff6834':'#b74d2a',k>=11?sand:null,1.4));
      p(letters,V(0,150,'#ffffe4','#fff8d5','#fff2b2','#ffd879','#ffc054'),'#fffaad',1.3);
      clip(letters,()=>{
        p('M-40 32Q214 79 615 1L624 -40H-30Z','#ffffe859');
        l(letters,U(0,600,'#fedf7c',milk,'#fff1bf','#ffffe3',sand),5.5);
        l(group.items[5].d,'#d57935b3',1.45);
      });
      l(letters,'#ffffdc',1.45);
    },h);
  }
  frame(280,145,-4.5,.984,()=>{
    for(let s of [-1,1])frame(1,0,0,s,()=>{
      // Three stepped ribbons peeking past the second line.
      p('M168 21L262 7L245 24L168 33Z M168 40L238 33L218 47L168 51Z M168 58L212 55L192 67L168 68Z',V(5,71,milk,sand,'#fd8731'));
      p('M170 19L262 7L257 12Z M170 40L238 33L233 37Z M170 58L212 55L208 59Z',milk);
      l('M184 78L206 74','#fd902a',1.4);
    },1);
    type(a,-229,-102,.857,.67);type(b,-164,18,.764,.71);
    glint(-218,-102,10,4);glint(196,-78,7,4);glint(151,124,9,4);
  });
}

function aurora(x0,x1,fun,tone,opacity=1){
  // Build the curtain from drifting vertical slivers that share a lower edge.
  let d='',point=(t)=>[x0+t*(x1-x0),fun(t)];
  const wave=t=>.5+.15*Math.sin(26*t)+.14*Math.sin(61*t+2.4)+.19*Math.cos(10*t)+.12*Math.sin(136*t);
  wash(()=>{
    for(let i=0;i<=770;i++){
      const t=i/770,[x,y]=point(t),a=wave(t),h=90+228*a;
      d+=(i?'L':'M')+x+' '+y;
      const tilt=wide?(x-830)/7:-.16*(x-60);
      const ray=V(y-h,y,tone+'00',tone+'12',tone+'44',tone+'88',tone+'e4');
      alpha(Math.min(1,(a+.24)*(.4+rand(.6))*opacity),()=>p(`M${x} ${y}l${tilt} ${-h}h${(x1-x0)/500}L${x+1+(x1-x0)/760} ${y+rand(2)}Z`,ray));
      if(i%3===0)glow(x,y,15+rand(20),tone+'0b',opacity);
      if(i%11===0)glow(x,y,74,tone+'16',opacity);
    }
    alpha(opacity*.72,()=>l(d,'#bfffe788',1.8));
    for(let a=1;a<7;a++){
      let offset='';many(161,i=>{let t=i/160,[x,y]=point(t);offset+=(i?'L':'M')+x+' '+(y+a*(6+Math.sin(t*9+a*.15)*5))});
      l(offset,tone+pick('26','30','14','21'),.7+rand(1.7));
    }
  });
}

function sky(){
  box(0,0,W,H,V(-40,900,'#080d28',[.15,'#101846'],[.35,'#142e65'],[.51,'#164975'],[.68,'#162c61'],[.79,'#1f2056'],'#101330'));
  glow(wide?1100:470,390,wide?670:348,'#39abd680');
  glow(wide?412:80,256,298,'#27175899');
  // Broad Milky Way. Broken-up airbrush fades and pinprick stars.
  frame(wide?834:260,205,wide?-14:-19,wide?1.5:1,()=>{
    for(let i=0;i<140;i++){let x=sym(620),y=(sym(32)+sym(76));glow(x,y,9+rand(80),pick('#e69fff','#3966f9','#95ffff'),.014+rand(.04))}
    for(let i=0;i<700;i++){let x=sym(610),y=(sym(28)+sym(78));o(x,y,.23+rand(.57),pick('#d7f9ff5e','#e3e8f644','#e6bca040'))}
  });
  if(wide){
    aurora(-20,1610,t=>210+96*Math.sin(t*7-1.2)+109*Math.sin(t*4)-68*Math.sin(t*12)+310*t**5,'#1cdacd',.35);
    aurora(-20,1610,t=>310+142*Math.sin(t*8-1.6)-89*Math.cos(t*12)+72*Math.sin(t*16+1)-80*t,'#3ff79a',.9);
    aurora(-20,1610,t=>202+135*Math.sin(t*8.2-1.1)-53*Math.cos(t*14)-133*t,'#37c9d4',.4);
  }else{
    aurora(-24,638,t=>317+41*Math.sin(t*11+1)-36*Math.sin(t*5), '#1499ac',.63);
    aurora(-50,654,t=>282+73*Math.cos(t*9+.14)+191*t-290*t**2+30*Math.sin(13*t-1),'#37fe9b',.92);
    aurora(-30,659,t=>370+18*Math.sin(t*15)+236*t-307*t**2,'#1be6c5',.55);
  }
  if(!wide)box(0,0,W,330,V(0,330,'#070f2f87','#0b1240ad','#07103270','#07103200'));
  wash(()=>{
    many(Math.floor(W*1.76),()=>{
      let x=rand(W),y=rand(835),r=rand()**3*1.08+.29,f=pick('#93eaf9','#ffd580','#e5e2fa','#91ecff','#fffcea');
      if(r>1.2)glow(x,y,r*5,f,.21);
      o(x,y,r,f+(r>1.15?'e6':pick('ec','a4','56')));
    });
    many(Math.floor(W/13),()=>{let x=rand(W),y=rand(696),r=rand(5)+1.5;glow(x,y,r*2,'#86daffab');spark(x,y,r,pick(milk,'#fdfae9','#a9ffef'))});
  });
  let flares=wide?[[218,89,8],[345,335,8],[639,263,12],[714,87,21],[1061,73,8],[1445,216,23],[1527,336,8],[576,397,6],[428,468,6]]:[[38,195,8],[96,317,14],[333,23,9],[515,74,17],[464,213,8],[233,337,5],[566,566,11]];
  for(let [x,y,r] of flares)glint(x,y,r);
  for(let [x,y,w] of (wide?[[330,112,200],[474,264,158],[1042,117,307],[1177,70,168]]:[[525,102,145],[543,166,100],[147,330,116]])){
    frame(x,y,-30,w/116,()=>{
      p('M0 -1.5L116 0L0 1.5Z',U(0,116,white,'#ffe3a488','#ffe3a400'));glow(0,0,11,'#ffcf7399');spark(0,0,3);
    });
  }
}

// Faceted banks of alto-cumulus lit by the falling sun below the islands.
const peaches=[['#fff6b7','#ffcc8c','#ff966e','#da5c61','#734269','#403265'],['#ffefaa','#ffb077','#d36c61','#9a4e71','#58396b','#212356'],['#ffc590','#f68164','#b95769','#764071','#423060','#181e48'],['#f49276','#a04e6a','#603b6c','#373466','#1e2858','#141837']];
function cloud(x,y,s,facing=1,tone=0,stretch=1){
  frame(x,y,0,s*facing,()=>{
    let [a,b,d,k,v,z]=peaches[tone];
    const shape='M-237 4Q-195 -1 -175 -10Q-167 -22 -140 -20Q-114 -51 -75 -51C-92 -75 -50 -109 -18 -86C-1 -127 58 -143 82 -89Q96 -90 103 -74Q149 -96 160 -41Q184 -49 196 -31Q223 -42 239 -10Q264 -17 285 -6L327 0Q242 16 201 11Q158 29 95 22Q-47 29 -83 18Q-119 22 -146 10Z';
    p(shape,V(-118,19,a,b,d,k,v,z));
    clip(shape,()=>{
      p('M-99 0V-57Q-87 -67 -57 -62Q-40 -78 -23 -64Q-26 -83 5 -82Q27 -124 65 -98Q50 -100 43 -86Q90 -88 92 -52Q133 -90 157 -42Q170 -29 176 -18Q201 -24 219 -11Q222 -23 246 -9L318 3L-36 54Z',V(-99,26,b,d,k,v,z));
      p('M-39 -48Q-28 -60 -12 -56Q12 -91 47 -62Q55 -76 69 -62Q64 -81 43 -85Q92 -96 97 -54Q130 -82 150 -44Q118 -63 96 -26Q79 -44 69 -40Q53 -46 41 -34Q18 -61 2 -57Z',V(-85,-29,a,b,d));
      p('M-56 -28Q-37 -46 -13 -27Q2 -55 32 -39Q74 -42 81 -18Q114 -44 124 -26Q136 -62 161 -26Q174 -31 186 -15Q209 -25 215 -10Q241 -16 254 -5L207 0L45 9L-57 -8Z',V(-44,15,d,k,v));
      p('M-160 3Q-137 -53 -89 -36Q-63 -71 -31 -53Q-22 -65 -2 -54Q22 -61 37 -39Q12 -54 -1 -39Q-21 -48 -49 -21Q0 -44 17 -17Q23 -23 41 -11Q61 -12 73 0Q145 -26 201 -9L325 4L164 35L-166 53Z',V(-47,26,k,v,z,z));
      l('M-237 4Q-195 -1 -175 -10Q-167 -22 -140 -20Q-114 -51 -75 -51C-92 -75 -50 -109 -18 -86C-1 -127 58 -143 82 -89Q96 -90 103 -74Q149 -96 160 -41Q184 -49 196 -31Q223 -42 239 -10Q264 -17 285 -6L327 0',a,5);
      p('M218 0L337 0L293 36H-150V1L70 6Z',V(-3,30,v,z,z));
      many(14,()=>{let x=rand(277)-88,y=-31+rand(47);e(x,y,5+rand(52),.5+rand(2),pick(milk+'26',d+'4e',z+'32'))});
    });
    p('M-24 -81C-24 -113 28 -144 64 -108Q15 -122 -4 -80Q-17 -89 -24 -81Z',a+'8c');
    many(9,()=>{let x=122+rand(183),y=-4+rand(32);p(`M${x} ${y}l${42+rand(116)} -1l-72 ${1+rand(2)}Z`,pick(milk+'b0',k+'a8',b+'99'))});
  },s*stretch);
}

function farClouds(){
  const off=wide?1.6:1;
  soft(W-68,wide?462:448,341*off,258,'#f99d6c',.37);
  soft(W/3,692,410*off,223,'#ef655d',.26);
  const map=wide?[[8,423,.83,1,3],[275,563,.55,1,1],[541,541,.45,-1,1],[1532,366,.85,-1,0],[1596,536,1.65,-1,0],[1432,570,1.19,-1,0],[1194,597,.58,-1,1],[285,695,1.11,1,1],[550,722,1.1,1,0],[1302,677,1.6,-1,2]]:
    [[2,434,.42,1,1],[105,468,.41,1,1],[548,488,.44,-1,0],[593,543,.81,-1,1],[491,554,.57,-1,0],[448,616,.51,-1,0],[107,607,.61,1,1],[577,657,.68,-1,2],[474,720,.86,-1,1]];
  map.forEach(a=>cloud(...a));
}

function pine(x,y,h,tone='#0d1936',side=-1){
  frame(x,y,0,side*h/100,()=>{
    let d='M0 -100L4 -82L3 -81L8 -69L4 -70L12 -55L9 -56L15 -44L11 -45L21 -27L14 -29L24 -12L3 -17L2 3H-2L-3 -16L-24 -11L-16 -26L-22 -24L-10 -46L-15 -44L-8 -61L-11 -58L-5 -74L-7 -72Z';
    p(d,tone);
    p('M0 -99L4 -82L3 -81L8 -69L3 -72L11 -55L5 -57L15 -43L5 -48L20 -27L11 -33L24 -12L5 -29L11 -25L0 -50L5 -47L0 -65L3 -63Z',V(-100,0,'#ffcb6ca0','#fb81505c','#7ec4b20d'));
  },h/100);
}

function lodge(x,y,s,side=1){
  frame(x,y,0,s*side,()=>{
    box(0,-23,29,23,'#9b4545');box(3,-36,4,18,'#372136');
    p('M-12 -22L0 -38L30 -37L43 -20Z','#9b2b31');p('M-19 -19L-13 -32L0 -43L19 -18Z','#211834');
    l('M-16 -21L0 -41L30 -39L42 -20',sand,2.1);
    p('M-14 -21L0 -35L14 -21V0H-14Z','#301e3b');
    box(13,-22,27,22,'#702940');l('M15 -22L41 -21',coal,3);
    for(let a of [-10,4,17,27,35]){box(a,-17,4,7,V(-20,-10,'#ff581c','#ffef73'),.8);glow(a,-14,8,'#ff972c86')}
    box(-2,-10,5,10,'#ffc348',1);o(0,-24,3,'#ffc540');glow(0,-21,10,'#ff722383');
  },s);
}

function lighthouse(){
  // Terracotta and porcelain stripes; copper pagoda cap.
  const shaft='M-12 -94H12L21 1Q0 7 -21 1Z';
  p(shaft,U(-20,20,milk,'#fffbe1','#ffe9ab','#b69a86','#745b71'),indigo,2);
  clip(shaft,()=>{
    for(let i=0;i<3;i++){
      let y=-87+i*35;
      p(`M-20 ${y}q16 6 41 0v17q-19 8 -41 0Z`,U(-21,20,'#ff9c33','#ff4222','#da1320','#921231','#4a1a32'));
    }
    for(let [x,y] of [[-4,-79],[6,-60],[-9,-43],[3,-26],[-9,-10]]){
      box(x-2.5,y-4,5,9,'#531929',2);box(x-1.1,y-2,2.5,6,sand,1);glow(x,y,6,'#ffc44888');
    }
    p('M-20 -93L-10 -93L-15 2H-23Z','#fffde373');l('M-13 -85L-20 0',milk,2.5);
  });
  box(-23,0,46,4,coal,1);box(3,-13,9,16,'#31142d',3);box(5,-10,5,12,'#ffb332',2);
  p('M-20 -97Q2 -94 20 -97L12 -86H-12Z',V(-94,-85,'#251732','#862733','#fb972f'));
  l('M-22 -96Q0 -92 22 -96',indigo,3.6);l('M-22 -98Q0 -94 22 -98',sand,1.7);
  l('M-20 -105Q0 -102 20 -105',coal,1.7);
  for(let x=-20;x<=20;x+=5)l(`M${x} -104v8`,indigo,1.1);
  box(-13,-121,26,21,'#ff9714',1,'#452131',2);
  box(-11,-119,22,17,white,1);
  for(let x of [-12,-7,7,12])box(x-.9,-121,1.8,19,'#763220');
  p('M-18 -120Q-9 -127 -7 -130Q0 -136 7 -130Q11 -125 18 -120Z',U(-18,18,'#ffb732','#fe4827','#ba1d2a','#401430'),indigo,1.6);
  box(-18,-121,36,2.6,'#371832',1);l('M-14 -124Q-3 -132 0 -130',sand,1.4);
  box(-.85,-150,1.7,20,indigo);o(0,-145,2.2,sand);p('M0 -149L-19 -145L0 -141Z','#d13226');
  wash(()=>{
    glow(0,-110,72,'#ffb100',.64);glow(0,-110,38,'#ffba22');glow(0,-110,20,'#fffbc2');soft(0,-110,89,2,'#fffdb3');
    glint(0,-110,15,0);
  });
}

function island(x,y,s,lamp=false,mirror=1){
  frame(x,y,0,s*mirror,()=>{
    const rock='M-91 8L-64 0L-20 -4L32 -4L80 5L89 16L75 26L71 43L57 51L47 50L31 75L24 76L22 93L9 98L0 126L-15 98L-20 80L-29 88L-48 63L-50 52L-65 46L-77 26L-90 19Z';
    soft(5,45,108,115,'#5bc0b755',.8);
    p(rock,V(-4,126,'#132c49','#17274b','#29204b','#733651','#d65f54'),'#2f2850',1.1);
    clip(rock,()=>{
      p('M-100 23L-42 4L-49 26L-34 16L-28 55L-16 30L5 43L10 31L31 18L20 49L28 53L8 94L-4 112L-25 87L-66 92Z','#161c3e');
      p('M-91 10L-69 21L-55 51L-50 32L-32 26L-25 69L-15 77L-7 112L3 124L-50 96L-105 27Z',V(30,105,'#4b4170','#963f5b','#ff9564'));
      p('M-89 8L-73 22L-63 42L-54 48L-43 31L-47 54L-28 84L-19 71L-16 91L-6 111L-14 92L-2 112L0 126L-43 99L-90 38Z',V(0,93,'#83eccd','#f98d51','#ffa354'));
      p('M19 33L57 14L43 33L46 42L22 71L18 92L3 110L26 59L11 71Z M62 21L80 19L61 52L51 49Z','#3e335c');
      many(34,i=>{
        let x=sym(84),y=14+rand(85),k=rand(20);p(`M${x} ${y}l${k*.34} ${-k*.4}l${-k*.26} ${k}l-3 4Z`,pick('#06113367','#e2674839','#5078a641','#e8a96e40'));
      });
    });
    // Water spills out of a little gap through the firs.
    for(let [x,w,h] of [[-52,10,174],[-38,4,137],[46,6,103]]){
      p(`M${x} 9h${w}l-3 ${h}h-${w-1}Z`,V(10,h,'#fff5ba','#95e3db','#40b9d2a1','#89cee600'));
      l(`M${x+1} 11l-1 ${h*.66}`,V(14,h,'#fff8c8','#bffffb00'),1.5);
      for(let n=0;n<6;n++){let x1=x+rand(w),y1=10+rand(h*.5);l(`M${x1} ${y1}l-1 ${15+rand(39)}`,'#d5ffea66',.9)}
    }
    for(let [x,y,r] of [[91,33,7],[71,71,4],[-71,56,3],[-18,126,4],[19,109,4],[28,81,3],[44,113,2]]){
      p(`M${x} ${y}l${r} ${r*.85}l${-.8*r} ${r*1.56}l${-1.15*r} ${-1.73*r}Z`,'#233059');
    }
    p('M-97 11Q-61 -10 -38 -7L-20 -12L21 -6Q48 -8 95 11Q83 15 75 20L43 17L12 20L-28 13L-71 15Z',V(-14,22,'#ffac53','#834755','#0d2f47','#122449'));
    l('M-93 9Q-80 4 -64 1L-50 -4L-20 -9',sand,1.5);
    for(let i=0;i<21;i++){
      const x=sym(85),y=3+Math.abs(x)*.05;
      pine(x,y,(14+rand(44))*(90-Math.abs(x))/72,pick('#102449','#16374d','#151935'));
    }
    if(lamp){lodge(-30,4,.54,-1);lodge(33,7,.47);lighthouse()}
    else if(s<.61){for(let i of [-47,-27,21,24,13,42])pine(i,7,32+rand(30),'#102446');lodge(-9,5,1)}
    else{lodge(-39,4,.91);lodge(6,3,.71);lodge(34,7,.53)}
    for(let i=0;i<9;i++){let x=(63+sym(19))*pick(-1,1);pine(x,11,9+rand(27),indigo)}
    p('M-91 10L-42 12L-8 7L23 9L71 13L53 16L16 13L-9 12L-34 14Z','#143647');
    for(let i=0;i<22;i++){
      let x=sym(73),y=6+rand(7);o(x,y,rand(1.4),pick('#ffb441','#df4324','#f68a34'));glow(x,y,3+rand(5),'#ff962135');
    }
  },s);
}

function islands(){
  if(wide){
    alpha(.65,()=>island(128,262,.43));island(288,412,1.03,false,-1);alpha(.8,()=>island(511,371,.39));
    alpha(.8,()=>island(1532,236,.54));island(1447,511,.64,false,-1);
  }else{
    island(56,368,.63);alpha(.75,()=>island(181,343,.26,false,-1));alpha(.75,()=>island(536,610,.38));
  }
  const x=wide?1197:536,y=wide?364:343,s=wide?1.54:.92;
  frame(x,y-s*110,0,s,()=>{
    wash(()=>{
      p('M0 -4L-294 -9L-272 77L0 3Z',U(-288,-4,'#ffc65800','#ffd78e6e','#fff3adbe'));
      p('M0 -4L159 -91L188 -47L0 4Z',U(0,165,'#ffec9f9c','#ffb44100'));
      p('M-2 0L-237 55L-225 39Z M-1 -1L-289 18L-279 11Z',U(-271,0,'#ffd76600','#fff990b9'));
    });
  });
  island(x,y,s,true);
}

function finishClouds(){
  let list=wide?[[28,741,1.55,1,3],[381,855,1.6,1,1],[120,858,1.69,1,3],[620,876,.63,1,1],[1373,731,.75,-1,1],[1490,828,1.8,-1,1],[1242,831,.85,-1,2],[1446,942,1.97,-1,3],[276,976,2.23,1,3]]:
    [[-43,754,.69,1,1],[4,818,.96,1,2],[137,861,.51,1,1],[0,904,1,1,3],[536,754,.57,-1,0],[625,790,1.01,-1,1],[464,858,.73,-1,1],[563,885,.99,-1,3],[151,913,.68,1,3]];
  list.forEach(a=>cloud(...a));
}

function foreground(){
  function bank(x,y,s,mirror){
    frame(x,y,0,s*mirror,()=>{
      p('M-52 -119L47 -93L65 -65L94 -59L107 -30L177 -11L282 35L-14 140Z',V(-82,22,'#202143','#0c1333','#090f2c'));
      for(let i=0;i<26;i++){
        let x=rand(223),y=-99+x*.55,h=20+rand(105)*(1-x/225);pine(x,y,h,pick('#0a142e','#111438','#101534'),1);
      }
      lodge(72,-17,.87);lodge(119,-13,.55);lodge(19,-35,1.14);
      for(let i=0;i<13;i++){
        let x=rand(192),y=-26+x*.25,h=10+rand(65)*(1-x/192);pine(x,y,h,'#09132d',1);
      }
      soft(124,-3,147,8,'#e48737a5');many(57,()=>{let x=rand(187),y=-54+x*.32+rand(21);o(x,y,rand(1.6),pick('#f95520','#ffce68','#faca72'))});
    },s);
  }
  bank(-12,910,wide?1.37:.82,1);bank(W+11,916,wide?1.5:.88,-1);
}

function letter(){
  // Folded ivory laid paper; pinched seams and hand-pressed star wax.
  frame(wide?867:278,wide?729:730,wide?-13:-16,wide?1.35:.92,()=>{
    c.transform(1,0,.1,1,0,0);
    soft(-2,10,188,116,'#ffbc2b',.54);
    soft(0,2,149,75,'#fffb99',.68);
    frame(0,5,0,1,()=>box(-92,-54,184,110,V(-54,54,'#ffc55d','#c75720'),2,'#fcb744',2));
    box(-92,-55,184,110,V(-55,55,'#feb04a','#ffe5a6','#fff8bf'),2,white,2.7);
    p('M-91 -53L0 4L89 -53L88 50H-92Z',U(-80,80,'#fff9d7','#f7c472','#ffedab'),'#f8ca75',1);
    p('M-91 55L-12 -13Q0 -21 14 -13L92 55Z',G(0,-11,3,56,'#fec34c','#ffebb2',white),'#d58a32',1.9);
    p('M-89 -53L-10 24Q-1 33 8 29L92 -50Z','#cb63328a');
    p('M-93 -54L-8 16Q0 25 10 17L93 -54Z',V(-53,19,white,'#fff6ce','#ffdb8b'),'#c56a21',1.7);
    l('M-92 -53L-10 14Q-1 23 10 15L92 -54L-91 -54',white,3);
    l('M-83 -49L-5 10L4 10L84 -49Z','#e89e35',1.15);
    l('M-86 52L-36 9M86 52L38 10','#fffdcc',2);
    l('M-86 49L-86 -34M87 49L87 -34','#f1b86a',1.3);
    l('M-79 50H78','#f1b86a',.9);
    frame(1,9,4,1,()=>{
      let wax='M-24 1Q-28 -10 -19 -15C-16 -21 -14 -24 -7 -23Q3 -28 9 -23C17 -22 21 -21 22 -15Q29 -5 24 4Q27 14 21 17Q18 27 7 24C0 29 -7 29 -12 25Q-22 26 -22 16Q-29 8 -24 1Z';
      frame(0,3,0,1,()=>p(wax,'#941d15','#bd571d',2.5));
      p(wax,O(-9,-12,35,'#ff9e41','#fa3720','#d7080e','#9c141c'),'#951b17',1.4);
      o(0,0,20,'#790b18','#ff7330',2);o(0,1,17,V(-16,19,'#c40915','#f41a0c','#bc0a15'));
      l('M-24 -6Q-24 -12 -18 -15Q-16 -22 -10 -22M5 -22Q16 -22 18 -14M-19 17L-17 19','#ffbd62',2.2);
      star(0,2.5,16,5,'#942111');star(0,0,16,5,white,0,.48);star(0,-.5,14.5,5,V(-9,12,'#fff3a7','#ffc340','#f69222'));
    });
    glint(-88,-48,9);glint(90,56,7);glint(-16,-10,4);
  });
}

function stardust(){
  let path=wide?[[483,624],[104,677],[341,796],[805,759]]:[[138,595],[-61,621],[18,777],[259,741]];
  const spline=(q,d=0)=>{
    let [a,b,e,f]=path.map(p=>p[q]),y=q?d:0;
    return t=>(1-t)**3*a+3*t*(1-t)**2*(b-y*.8)+3*t*t*(1-t)*(e+y)+t**3*f;
  };
  const outline=(shift)=>{
    const x=spline(0),y=spline(1,shift);let d=`M${x(0)} ${y(0)}`;
    for(let i=1;i<=84;i++){let u=i/84;d+=`L${x(u)} ${y(u)}`}
    return d;
  };
  const s=wide?1.48:1;
  let d=outline(0);
  wash(()=>{
    for(let i=0;i<4;i++)l(d,['#ff672721','#ff7b2248','#ffa31f7c','#ffdc3a95'][i],s*[39,24,16,9][i]);
    for(let i=0;i<12;i++)l(outline(sym(82)*s),pick('#fff1a3','#ffba33','#ffe264')+pick('52','ae','6a'),rand(2.5)*s);
    l(d,'#fff6b7',3.2*s);
    for(let i=0;i<400*s;i++){
      const t=rand(1),x=spline(0)(t)+sym(26)*s,y=spline(1)(t)+sym(38)*s,r=rand(1.6)*s;
      glow(x,y,r*4,'#ff9012',.48);o(x,y,r,pick(white,milk,'#ffdd82','#ffc037'));
      if(i%25===0)spark(x,y,3+rand(7)*s,milk);
    }
    for(let i=0;i<10;i++){
      let t=(i+.5)/10;glint(spline(0)(t),spline(1)(t)+sym(14),s*(3+rand(8)));
    }
    let [x,y]=wide?[893,736]:[278,729];
    frame(x,y,-14,s,()=>{
      p('M0 -4Q195 26 354 -89Q188 36 -1 8Z',U(0,320,'#ffe979','#ff963433','#ffda5900'));
      for(let i=0;i<7;i++){
        let u=rand(310);l(`M${u/3} ${sym(21)}Q197 ${sym(36)} ${314+u/3} ${-114+sym(25)}`,U(0,326,'#ffd642e8','#ffb535b3','#ffcb3600'),.6+rand(2.2));
      }
      for(let i=0;i<139;i++){
        let a=rand(266),b=-a*a*.0009+sym(38),r=.24+rand(1.67);
        glow(a,b,5*r,'#ff9717a0');o(a,b,r,pick(white,sand));if(i%20===1)glint(a,b,3+rand(9));
      }
    });
  });
}

function express(){
  // Fine slashes of light in the slipstream.
  wash(()=>{
    many(36,i=>{
      let x=rand(290)-460,y=(-.56*x-135)+sym(34);
      frame(x,y,-29+sym(4),1,()=>{
        let r=rand(86)+13;
        p(`M0 -1.5L-${r} 0L0 .6Z`,U(-r,0,'#ff9d1a00',pick('#fee798a8','#f1773477','#85fde876')));
        if(i%3===0)glint(0,0,1.6+rand(2.2),5);
      });
    });
    many(200,i=>{
      let x=rand(359)-478,y=161+x*.094+rand(44);
      let f=pick('#ff9f10','#ffcc64','#ff6211');
      glow(x,y,2+rand(9),f,.29);o(x,y,.42+rand(1.6),milk);
    });
    for(let i=0;i<3;i++){
      let x=-306+i*59,y=126+i*12;soft(x,y,68,26,'#ff880a',.32);soft(x,y,108,9,'#ffcf4a',.41);
    }
  });
  locomotive();
  wash(()=>{
    p('M16 -19L268 -60L271 18L12 -4Z',U(23,257,'#ffe97d99','#ffb72555','#ffbe4d00'));
    p('M15 -14L276 -46L262 -20L20 -10Z',U(18,239,'#fffeeea6','#ffcb5831','#ffcc8500'));
    soft(14,-11,108,12,'#ff9d05a8');glow(14,-11,67,'#ffab125e');
    frame(-67,77,6,1,()=>soft(0,0,90,2,'#ffae3cc8'));
    soft(-175,12,85,4,'#ff81216c',1,-25);
    soft(-187,-28,68,3,'#ffe64ab2',1,-29);
    glint(-196,-30,5);glint(-217,44,3);
    for(let i=0;i<11;i++){
      let x=rand(168)-312,y=137+x*.029+rand(26);
      let w=20+rand(62);p(`M${x} ${y}l-${w} -6l${w} 4Z`,U(x-w,x,'#ff7f1600','#ffde6fc5'));
    }
  });
}

function print(){
  sky();farClouds();islands();finishClouds();
  stardust();
  frame(wide?881:363,wide?340:424,-15,wide?1.48:1,express);
  foreground();letter();
  if(!wide)posterTitle();
  else box(0,0,W,H,U(0,736,'#030d2dd4','#080f2a76','#11133315','#13113600'));
  box(0,0,W,H,O(W*.54,427,wide?890:617,'#25113900','#24103700','#1e0c343e'));
}

const card=normalizeVectorArt(title());
function make(name){
  if(name==='card'){
    console.log(inspectVectorArt(card));const cv=createCanvas(1280,720);drawVectorArt(cv.getContext('2d'),card,1.7);fs.writeFileSync('check.png',cv.toBuffer('image/png'));return;
  }
  wide=name==='backdrop';W=wide?1600:600;seed=8521;
  const s=wide?2:3;
  let cv=createCanvas(W*s,H*s);c=cv.getContext('2d');c.scale(s,s);c.lineJoin='round';c.lineCap='round';
  print();
  const out=createCanvas(W,H);c=out.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(cv,0,0,W,H);
  // A little uncoated stock showing through the inks.
  let field=c.getImageData(0,0,W,H),a=field.data;
  for(let i=0;i<a.length;i+=4){
    const tooth=(sym(5.8)+sym(4.4))*(1-.38*a[i+1]/255);
    a[i]+=tooth+1;a[i+1]+=tooth;a[i+2]+=tooth-1;
  }
  c.putImageData(field,0,0);
  const bytes=out.toBuffer('image/webp',wide?84:88);fs.writeFileSync(name+'.webp',bytes);console.log(name,bytes.length);
}
for(const arg of process.argv.slice(2))make(arg);
