import {defineFilm,clamp,ease,mix,rnd,TAU} from '../cine.mjs';

const release=3.34, settle=4.52;
const ramp=(t,from,to)=>clamp((t-from)/(to-from));

function bakery(k){
  k.bg(k.rad(640,320,730,'#aa4b46','#66283b','#28192e'));
  for(let y=104;y<=504;y+=80){
    k.line([[0,y],[1280,y]],'#e88b6a26',2);
    for(let x=(y%160===24?-4:72);x<1280;x+=152)k.line([[x,y],[x,y+80]],'#e88b6a26',2);
  }
  const lift=ease.inOut(ramp(k.t,1.75,settle));
  const sunY=mix(428,315,lift);
  k.circle(640,sunY,259,k.rad(640,sunY,259,'#ffd07861','#ffad6550','#ff965000'));
  k.circle(640,sunY,225,k.lin(640,sunY-225,640,sunY+225,'#ffbe7077','#e9695d18'),{stroke:'#ffcc8b51',width:2});
  for(let i=0;i<24;i++){
    const a=i*TAU/24,x=Math.cos(a),y=Math.sin(a);
    k.line([[640+x*237,sunY+y*237],[640+x*247,sunY+y*247]],'#ffbd7977',2);
  }
  k.rect(0,520,1280,200,k.lin(0,520,0,720,'#9b5048','#5c2938','#391f30'));
  k.rect(0,520,1280,4,'#f3977966');
  for(let i=0;i<9;i++){
    const y=530+i*i*2.65;
    k.line([[0,y],[1280,y]],'#28192e35',2);
  }
}

function bowl(k,front){
  const {ctx:c}=k;
  if(!front){
    k.ellipse(640,603,276,61,k.rad(640,603,274,'#231725ad','#32172a00'));
    k.ellipse(640,499,217,54,'#173c43',{stroke:'#14252d',width:8});
    k.ellipse(640,496,201,41,k.lin(640,455,640,537,'#6da99b','#1d494d','#122f38'));
    return;
  }
  c.beginPath();c.moveTo(423,500);
  c.bezierCurveTo(444,579,511,622,640,624);
  c.bezierCurveTo(769,622,836,579,857,500);
  c.bezierCurveTo(806,552,474,552,423,500);
  c.closePath();
  k.ink(k.lin(435,493,815,622,'#284957','#72b5aa','#346d6f','#173b49'),{stroke:'#162b37',width:7});
  c.beginPath();c.moveTo(474,570);c.bezierCurveTo(555,611,726,611,806,570);
  k.ink(null,{stroke:'#ffd08a',width:5,alpha:.77});
  c.beginPath();c.moveTo(423,499);c.bezierCurveTo(470,562,810,562,857,499);
  k.ink(null,{stroke:'#142d36',width:16});
  k.ink(null,{stroke:'#a5d0af',width:8});
}

function starter(k){
  const t=k.t,u=ease.inOut(ramp(t,.45,release)),v=ease.out(ramp(t,release,4.18));
  const top=mix(466,310,u)+v*151,shoulder=mix(136,248,u)-v*118;
  const pulse=6*u*Math.sin(t*11)*(1-v),{ctx:c}=k;
  c.beginPath();c.moveTo(486,505);
  c.bezierCurveTo(471,top+46,640-shoulder,top+8,640-shoulder*.58,top-5+pulse);
  c.bezierCurveTo(580,top-26-pulse,700,top-36+pulse,640+shoulder*.63,top-7);
  c.bezierCurveTo(640+shoulder,top+4,810,top+49,794,506);
  c.bezierCurveTo(719,544,556,544,486,505);
  c.closePath();
  k.ink(k.lin(640,top-23,640,531,'#fff0c1','#f4b871','#ce733d','#84403b'),{stroke:'#85433a',width:5});
  c.save();c.clip();
  for(let i=0;i<46;i++){
    const x=640+(rnd(i,4)-.5)*(shoulder*2+24),y=top-12+rnd(i,7)*(527-top);
    const r=1.1+rnd(i,9)**2*5;
    k.ellipse(x,y,r*1.4,r,'#a24b3f48');
    k.ellipse(x-.4,y+1,r*.8,r*.42,'#ffe4ae7d');
  }
  c.restore();
}

function strands(k){
  const u=ramp(k.t,release,3.85);
  if(u<=0||u>=1)return;
  const {ctx:c}=k,alpha=Math.sin(Math.PI*u);
  for(const x of [-142,-67,42,135]){
    c.beginPath();c.moveTo(640+x*.62,417-u*43);
    c.bezierCurveTo(640+x*.55,355+u*20,640+x*.88,391-u*14,640+x,351+u*14);
    k.ink(null,{stroke:'#ad5736',width:(1-u)*16,alpha});
    k.ink(null,{stroke:'#ffcc83',width:(1-u)*9,alpha});
  }
}

function wordmark(k){
  const t=k.t,u=ease.out(ramp(t,2.92,settle)),separate=ease.inOut(ramp(t,release,4.18));
  if(u<=0)return;
  const y=mix(499,361,u)+Math.sin(t*19)*5*(1-separate);
  const scale=mix(.26,1,u)+Math.sin(separate*Math.PI)*.045;
  const paint={size:159,font:'DejaVu Serif',weight:700,tracking:-7,scale,alpha:Math.min(1,u*2)};
  k.text('RizzTV',640,y+15,{...paint,fill:'#8c3f36',stroke:'#552634',width:13,quiet:true});
  k.text('RizzTV',640,y+6,{...paint,fill:'#bb623c',stroke:'#8c3f36',width:9,quiet:true});
  k.text('RizzTV',640,y,{...paint,fill:k.lin(0,-124,0,0,'#fff8d5','#ffe2a3','#dc8c4b'),stroke:'#f5b46b',width:4});
  k.text('GOOD THINGS RISE.',640,421,{size:26,font:'DejaVu Sans',weight:700,tracking:6,fill:'#ffdc9b',alpha:ease.out(ramp(t,4.43,4.97))});
}

function flour(k){
  for(let i=0;i<83;i++){
    const age=k.t-release-rnd(i,12)*.32;
    if(age<0)continue;
    const life=1.1+rnd(i,13)*1.6,alpha=1-clamp(age/life);
    if(!alpha)continue;
    const dx=(rnd(i,14)-.5)*760;
    const x=640+dx*(.36+age*.64),y=363+rnd(i,15)*64-(80+rnd(i,16)*240)*age+121*age*age;
    const r=1+rnd(i,17)**2*7;
    k.circle(x,y,r,i%3?'#ffe3a3':'#ffac77',{alpha:alpha*.8});
  }
}

export default defineFilm({
  id:'bumper-sourdough-rise',
  format:'bumper',
  title:'Sourdough Rise',
  tagline:'Good things rise.',
  seconds:7.5,
  draw(k){
    bakery(k);
    const wobble=Math.sin((k.t-release)*24)*Math.exp(-7*Math.abs(k.t-release));
    k.layer({x:640,y:500,rot:wobble*2},()=>k.layer({x:-640,y:-500},()=>{
      bowl(k,false);
      starter(k);
      bowl(k,true);
    }));
    strands(k);
    wordmark(k);
    flour(k);
    k.text('FICTION · SYNTHETIC',42,682,{align:'left',size:20,tracking:2,stroke:'#11151e',width:5});
  },
  sound(s){
    s.music({
      bpm:120,swing:.11,chords:'F Dm Bb C F',drums:{wood:'x.....x...x.....',snap:'....x.......x...'},
      drumGain:.28,drumTo:3.1,
      parts:[{voice:'uke',pattern:'x.....x...x.....',length:3,gain:.34,to:3.15}],
      melody:[
        {voice:'marimba',notes:'F4:3 A4:2 C5:3 -:2 A4:2 D5:4 -:2 E5:2 F5:2 A5:3'},
        {voice:'bell',at:release,notes:'C5:2 F5:2 A5:3 C6:7',gain:.38},
        {voice:'pad',at:4.5,notes:'F3+C4+A4:20',gain:.34}
      ]
    },{gain:.6,to:7.5,fadeOut:.36});
    s.bed('amb_kitchen_room',0,7.5,.12);
    s.q('pouring_water',.82,{gain:.15,rate:.74,to:3.27});
    s.q('riser_short',1.8,{gain:.14,to:release});
    s.q('cork_pop',release,{gain:.39,rate:.8});
    s.q('commercial_sparkle',3.61,{gain:.19});
    s.q('plate_clink',4.18,{gain:.14,rate:.72});
  }
});
