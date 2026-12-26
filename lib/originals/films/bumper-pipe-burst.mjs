import {defineFilm,clamp,ease,mix,rnd} from '../cine.mjs';

const burst=2.36, reveal=3.05;
const ramp=(t,from,to)=>clamp((t-from)/(to-from));
const paths=[
  [[362,348],[362,227],[401,227],[427,233],[438,249],[438,271],[426,286],[404,293],[363,293],[442,348]],
  [[482,275],[482,348]],
  [[482,234],[482,235]],
  [[522,276],[581,276],[522,348],[584,348]],
  [[612,276],[671,276],[612,348],[674,348]],
  [[704,227],[794,227]],
  [[749,227],[749,348]],
  [[826,227],[872,348],[918,227]]
];
const starts=[0,.19,.23,.31,.43,.55,.62,.74];

function utilityWall(k){
  const {t}=k;
  k.bg(k.rad(640,327,730,'#295366','#16384c','#0b192e'));
  for(let y=80;y<720;y+=44)k.line([[0,y],[1280,y]],y%88===36?'#8bd2cf27':'#8bd2cf13',1);
  for(let x=24;x<1280;x+=44)k.line([[x,0],[x,720]],x%88===24?'#8bd2cf27':'#8bd2cf13',1);
  k.rr(87,92,1106,559,42,'#101f385e',{stroke:'#75b7bf75',width:2});
  k.rr(101,106,1078,531,32,null,{stroke:'#425e71',width:2});
  for(const x of [112,1168])for(const y of [119,624]){
    k.circle(x,y,8,'#0c1c2f',{stroke:'#91afb295',width:2});
    k.line([[x-3,y+3],[x+3,y-3]],'#91afb2',2);
  }
  const after=ease.out(ramp(t,burst,4.9));
  k.ellipse(640,343,511,269,k.rad(640,343,476,'#00b3d350','#05a7bc14','#05a7bc00'),{alpha:after});
  for(const x of [162,1118]){
    for(let i=0;i<15;i++){
      const y=177+i*22;
      k.line([[x,y],[x+(x>640?-1:1)*(i%4?11:24),y]],i%4?'#7dcad242':'#ecb6768a',2);
    }
  }
}

function plumbing(k){
  const {ctx:c,t}=k,hit=ease.out(ramp(t,burst,burst+.3)),pressure=ease.in(ramp(t,.2,burst));
  const shake=Math.sin(t*51)*6*pressure*(1-hit);
  const copper=k.lin(0,484,0,554,'#633548','#a24f44','#f0ae72','#f5c38a','#b66550','#62344a');
  for(const side of [-1,1]){
    const end=640+side*(9+36*hit),elbow=640+side*375, outer=640+side*431,dy=shake*side+side*hit*5;
    c.beginPath();c.moveTo(outer,730);c.lineTo(outer,583+dy);
    c.quadraticCurveTo(outer,520+dy,elbow,520+dy);c.lineTo(end,520+dy);
    k.ink(null,{stroke:'#0d1728',width:86});
    k.ink(null,{stroke:copper,width:70});
    c.beginPath();c.moveTo(outer+side*13,728);c.lineTo(outer+side*13,584+dy);
    c.quadraticCurveTo(outer+side*13,506+dy,elbow,506+dy);c.lineTo(end,506+dy);
    k.ink(null,{stroke:'#ffe0a575',width:4});
    const joint=640+side*217;
    k.rr(joint-24,477+dy,48,86,8,k.lin(0,477+dy,0,563+dy,'#60353e','#e29461','#fed29b','#a0544a','#3b293c'),{stroke:'#201e30',width:5});
    k.line([[joint-11,487+dy],[joint-11,553+dy]],'#ffd69a8a',3);
    const x=end-side*13;
    k.rr(x-15,481+dy,30,79,7,copper,{stroke:'#252234',width:5});
    if(hit>0){
      const mouthX=end-side*2;
      k.ellipse(mouthX,520+dy,9,30,'#102235',{stroke:'#f6b87d',width:3});
      k.poly([[mouthX,489+dy],[mouthX-side*13,508+dy],[mouthX+side*1,520+dy],[mouthX-side*9,536+dy],[mouthX,549+dy],[mouthX+side*9,536+dy],[mouthX+side*7,502+dy]],'#152638',{stroke:'#e39769',width:2});
    }
  }
  if(hit<1){
    k.rr(605-hit*24,472,70+hit*48,96,12,copper,{stroke:'#251d30',width:7,alpha:1-hit});
    k.line([[639,480],[642,497],[638,516],[642,538],[640,560]],'#633548',2+pressure*4,{alpha:1-hit});
    const leak=ramp(t,1.35,burst);
    for(let i=0;i<5&&leak>0;i++){
      const drop=((t-1.35)*1.6+i*.21)%1;
      k.ellipse(642+drop*18*Math.sin(i*3),556+drop**2*93,2+leak,3+drop*6,'#a5e8f5',{alpha:leak*(1-drop)*2*(1-hit)});
    }
  }
  const x=961,y=428;
  k.rr(x-11,y+35,22,50,5,'#b87557',{stroke:'#142335',width:5});
  k.circle(x,y,56,k.lin(x,y-56,x,y+56,'#ffd0a0','#a45d50','#36283b'),{stroke:'#142335',width:6});
  k.circle(x,y,45,k.rad(x,y+21,67,'#a64343','#153044'),{stroke:'#ffc889',width:2,alpha:pressure*(1-hit)});
  k.circle(x,y,45,'#153044',{stroke:'#ffc889',width:2,alpha:1-pressure*(1-hit)});
  for(let i=0;i<13;i++){
    const a=mix(Math.PI*.74,Math.PI*2.26,i/12);
    k.line([[x+31*Math.cos(a),y+31*Math.sin(a)],[x+39*Math.cos(a),y+39*Math.sin(a)]],i>9?'#ff836d':'#c9e9d3',i>9?3:2);
  }
  const a=mix(Math.PI*.77,Math.PI*2.19,pressure*(1-hit))+.09*Math.sin(t*26)*(1-hit);
  k.line([[x,y],[x+31*Math.cos(a),y+31*Math.sin(a)]],'#ff9679',4);
  k.circle(x,y,5,'#f7d798');
}

function spray(k){
  const t=k.t;
  if(t<burst)return;
  for(let i=0;i<112;i++){
    const age=t-burst-rnd(i,1)*.52,life=.95+rnd(i,2)*1.62;
    if(age<0||age>life)continue;
    const spread=(rnd(i,3)-.5)*600;
    const x=640+spread*age,y=507-(191+rnd(i,4)*510)*age+176*age*age;
    k.ellipse(x,y,1.4+rnd(i,5)**2*5,2+rnd(i,6)**2*9,i%5===0?'#dcfdff':'#72dfed',{alpha:.84*(1-age/life)});
  }
  paths.forEach((points,i)=>{
    if(i===2||i===6)return;
    const age=t-burst-i*.046,u=ease.out(clamp(age/.81)),fade=1-ease.inOut(ramp(t,3.63+i*.065,4.42+i*.065));
    if(u<=0||fade<=0)return;
    const [x,y]=points[0],c=k.ctx;
    const headX=mix(640,x,u),headY=mix(512,y,u);
    c.beginPath();c.moveTo(640+(i-3)*4,514);
    c.bezierCurveTo(mix(640,headX,.35),mix(514,headY,.84),headX+(i-4)*7,headY+24,headX,headY);
    const water=k.lin(0,headY,0,514,'#d8ffffe8','#51dbf4aa','#15b7e468');
    k.ink(null,{stroke:'#0585bd',width:15-i,alpha:fade*.79});
    k.ink(null,{stroke:water,width:8-i*.53,alpha:fade});
  });
}

function waterLetters(k){
  const t=k.t;
  const glass=k.lin(0,210,0,360,'#f0fff5','#a4f9ef','#52d9ef','#26a9e4');
  const progress=starts.map(start=>ease.inOut(ramp(t,reveal+start,reveal+start+.47)));
  const trace=(fill,width)=>paths.forEach((points,i)=>k.trace(points,progress[i],fill,width));
  k.layer({x:2,y:6},()=>trace('#09263c',34));
  trace('#0d78a6',31);
  trace(glass,22);
  k.layer({x:-3,y:-2},()=>trace('#e1fffbab',4));
  const glow=ease.out(ramp(t,4.51,4.9));
  for(let i=0;i<12;i++){
    const x=336+i*55,y=205+rnd(i,19)*164;
    const cycle=.35+.65*(.5+.5*Math.sin(t*3.1+i*1.9));
    k.star(x,y,3+cycle*7,'#c3fffb',{points:4,inner:.22,alpha:glow*cycle});
  }
  k.text('NOW FLOWING.',640,405,{size:26,font:'DejaVu Sans',weight:700,tracking:6,fill:'#ffd096',alpha:glow});
}

export default defineFilm({
  id:'bumper-pipe-burst',
  format:'bumper',
  title:'Pipe Burst',
  tagline:'Now flowing.',
  seconds:8,
  draw(k){
    utilityWall(k);
    const push=ease.inOut(ramp(k.t,0,burst))*(1-ease.out(ramp(k.t,burst,2.95)));
    k.cam({x:640+push*33,y:360+push*59,zoom:1+push*.24},()=>{
      plumbing(k);
      spray(k);
    });
    waterLetters(k);
    k.text('FICTION · SYNTHETIC',42,682,{align:'left',size:20,tracking:2,stroke:'#11151e',width:5});
  },
  sound(s){
    s.music({
      bpm:144,chords:'Dm Dm Gm A Dm',drums:{kick:'x.....x...x.....',wood:'....x.......x...'},
      drumGain:.37,drumTo:2.25,
      parts:[{voice:'bass',mode:'fifth',pattern:'x..x..x...x.....',octave:2,length:3,gain:.4,to:2.25}],
      melody:[
        {voice:'pluck',notes:'D4:3 F4:2 A4:3 C5:2 -:2 C5:2 Db5:2 D5:3 -:3'},
        {voice:'chip',at:reveal,notes:'D5:2 A5:2 G5:2 F5:2 D6:4 A5:4 D6:12',gain:.32},
        {voice:'pad',at:4.62,notes:'D3+A3+F4:24',gain:.32}
      ]
    },{gain:.55,fadeOut:.35});
    s.bed('amb_studio_room',0,8,.12);
    s.q('hull_groan',.47,{gain:.22,rate:1.3,to:burst});
    s.q('impact_metal_clang',burst,{gain:.35,to:3.02});
    s.q('water_blast',burst,{gain:.5,to:4.47,fadeOut:.35});
    s.q('water_splash',3.95,{gain:.21,pan:.24});
    s.q('sonar_ping',4.58,{gain:.16,rate:1.4});
  }
});
