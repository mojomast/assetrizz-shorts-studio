import {defineFilm,clamp,mix,rnd,ease} from '../cine.mjs';

const seconds=8;
const dotAt=2.12;
const logo=[
  {at:1.44,pts:[[299,268],[299,415]]},
  {at:1.63,pts:[[299,268],[367,268],[391,274],[406,288],[410,307],[405,326],[390,340],[367,345],[299,345]]},
  {at:2.04,pts:[[356,345],[415,415]]},
  {at:2.29,pts:[[469,324],[469,415]]},
  {at:2.49,pts:[[519,324],[603,324],[519,415],[603,415]]},
  {at:2.89,pts:[[649,324],[733,324],[649,415],[733,415]]},
  {at:3.29,pts:[[776,268],[899,268]]},
  {at:3.45,pts:[[838,268],[838,415]]},
  {at:3.75,pts:[[922,268],[981,415],[1040,268]]}
];
const feeds=[
  {x:299,y:268,at:1.44},{x:469,y:286,at:dotAt},{x:519,y:324,at:2.49},
  {x:649,y:324,at:2.89},{x:776,y:268,at:3.29},{x:922,y:268,at:3.75}
];
const lights=['#f5ac62','#df615e','#f5c78a','#478b9b','#996aa1'];

function city(k){
  const pan=k.t*5;
  k.bg(k.lin(0,0,0,720,'#080f20','#1a2939','#0b1321'));
  for(let i=0;i<16;i++){
    const x=i*100-135-pan*.7,y=124+rnd(i,8)*320,w=65+rnd(i,9)*88;
    k.rect(x,y,w,780-y,k.lin(0,y,0,y+200,'#101a2790','#0a1222b0'));
  }
  for(let i=0;i<74;i++){
    const x=1580*rnd(i,2)-150-pan,y=108+540*rnd(i,3),r=8+29*rnd(i,4);
    const color=lights[i%lights.length];
    k.circle(x,y,r*2.8,k.rad(x,y,r*2.8,color+'61',color+'1c',color+'00'));
    k.circle(x,y,r,k.rad(x,y,r,color+'9e',[.56,color+'6e'],color+'00'));
    if(i%6===0)k.ellipse(x,y+55,r*.55,70,k.rad(x,y+55,70,color+'3a',color+'00'));
  }
  k.bg(k.rad(660,338,620,'#0812236b',[.52,'#0812233b'],'#08122300'));
}

function bead(k,x,y,r,lit=false){
  const ink=lit?'#7be9ff':'#81abc8';
  k.ellipse(x+1,y+2,r*1.02,r*1.35,'#0209169e');
  k.ellipse(x,y,r,r*1.25,k.lin(x-r,y-r,x+r,y+r,ink+'87','#0916286b',ink+'db'));
  k.ellipse(x-r*.28,y-r*.52,r*.41,r*.22,lit?'#f2fdff':'#d2ecf9c0');
}

function rain(k){
  for(let i=0;i<155;i++){
    const x=rnd(i,0)*1350-34,phase=rnd(i,1),r=1.1+rnd(i,7)*3.5;
    const moving=i%3===0;
    const y=(phase*900+k.t*(moving?56+110*phase:4+phase*12))%900-85;
    const drift=Math.sin(y*.015+i)*2;
    const tail=moving?16+65*rnd(i,6):r*1.5;
    if(moving)k.line([[x-5,y-tail],[x-2,y-tail*.52],[x+drift,y]],
      k.lin(x,y-tail,x,y,'#6ca7cd00','#8cb7d97d'),r*.64);
    bead(k,x+drift,y,r);
  }
}

function wetLogo(k){
  const glow=k.p(3.78,4.75,'inOut');
  const pool=k.p(1.3,4.5,'inOut');
  k.circle(667,348,420,k.rad(667,348,420,'#288ccf21','#1c7baa00'),{alpha:pool});
  for(const {x,y,at} of feeds){
    const fall=k.p(at-.69,at,'in');
    if(fall===0)continue;
    const route=[[x-23,-38],[x-18,39],[x-23,99],[x-10,160],[x-12,y-52],[x,y]];
    const tip=k.trace(route,fall,k.lin(x,5,x,y,'#559ec923','#a0dcf39f'),3.5,
      {alpha:1-.64*k.p(at,at+.85,'inOut')});
    if(fall<1)bead(k,...tip,7,true);
  }
  for(const {at,pts} of logo){
    const u=clamp((k.t-at)/.76);
    if(!u)continue;
    const p=ease.inOut(u);
    k.trace(pts,p,'#52c8ff',50,{alpha:.055+glow*.045});
    k.trace(pts,p,'#4ebaff',29,{alpha:.12+glow*.13});
    k.trace(pts,p,'#040c1c',19,{alpha:.72});
    k.trace(pts,p,'#77e0fa',13);
    const tip=k.trace(pts,p,k.lin(0,268,0,415,'#fff5ed','#dcfbff','#dcf7ff'),6.5);
    if(u<1)bead(k,...tip,10,true);
  }
  if(k.t>=dotAt){
    const r=k.tween(dotAt,dotAt+.25,7,11,'back');
    k.circle(469,286,r*2.65,k.rad(469,286,r*2.65,'#b4f4ff9a','#64c5ff00'));
    bead(k,469,286,r,true);
  }
  for(let i=0;i<8;i++){
    const x=299+i*106,y=418+(i%3)*11;
    const drip=k.p(4.05+i*.21,5.45+i*.21,'in');
    if(drip>0&&drip<1)bead(k,x+2*Math.sin(drip*4),y+drip*184,6-drip*2,true);
  }
}

export default defineFilm({
  id:'bumper-rizz-rain',format:'bumper',title:'Rizz Rain',
  tagline:'Even the rain knows the station.',seconds,editorial:{mode:'fiction'},
  draw(k){
    city(k);
    k.layer({x:-k.t*3,y:-k.t*1.5,scale:1+k.t*.005},()=>{
      rain(k);
      wetLogo(k);
    });
    k.rect(0,630,1280,100,k.lin(0,630,0,728,'#090f1c00','#050911e8'));
    k.line([[0,669],[1280,680]],'#82695339',4);
    k.rect(0,680,1280,40,k.lin(0,680,0,720,'#10141f','#05070d'));
    k.rect(0,0,42,720,k.lin(0,0,42,0,'#04070e','#101726','#10172600'));
    k.rect(1234,0,46,720,k.lin(1234,0,1280,0,'#10172600','#101726','#04070e'));
    k.vignette(.55,'3,7,15');
    k.text('FICTION · SYNTHETIC',42,682,{align:'left',size:20,tracking:2,stroke:'#11151e',width:5});
  },
  sound(s){
    s.bed('rain_light',0,seconds,.32,{fadeIn:.06,fadeOut:.48});
    s.music({
      bpm:96,swing:.14,chords:'Dm Fmaj7 Gm Dm',
      melody:[
        {voice:'pad',notes:'D3+A3+E4:16 F3+C4+E4:16 G3+D4+A4:16 D3+A3+F4:4',gain:.4},
        {voice:'pluck',notes:'A4:3 -:5 C5:3 -:5 D5:3 -:3 A4:2 F5:5 -:3 E5:4 D5:12',gain:.41,pan:-.18},
        {voice:'bell',at:3.75,notes:'A5:2 D6:2 F6:4 D6:14',gain:.45,pan:.18}
      ]
    },{gain:.62,fadeIn:.13,fadeOut:.46});
    for(const [i,{at,x}] of feeds.entries()){
      s.q('commercial_pop',at,{gain:.09,pan:(x-640)/760,rate:1.45+i*.15});
    }
    s.q('commercial_sparkle',4.45,{gain:.14,rate:.85});
  }
});
