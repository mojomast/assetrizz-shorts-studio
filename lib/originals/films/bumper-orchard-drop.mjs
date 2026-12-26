import {defineFilm,TAU} from '../cine.mjs';

const cut=1.75;
const jam=4.375;
const fruitGrid=[
  ['11110','10001','10001','11110','10100','10010','10001'],
  ['0','1','0','1','1','1','1'],
  ['00000','00000','11111','00010','00100','01000','11111'],
  ['00000','00000','11111','00010','00100','01000','11111'],
  ['11111','00100','00100','00100','00100','00100','00100'],
  ['10001','10001','10001','10001','01010','01010','00100']
];
const fruit=fruitGrid.flatMap((rows,g)=>rows.flatMap((row,j)=>[...row].flatMap((cell,i)=>
  cell==='1'?[{x:[312,458,515,661,807,953][g]+i*23.5,y:289+j*23.5,g}]:[]
)));
const hits=[2.5,2.75,3,3.25,3.625,4];
const appleInk=['#ff915c','#ef5b36','#ad2c2b','#6b1f25'];

function apple(k,x,y,r,rot=0,variety=0,squash=1){
  k.layer({x,y,scale:r,rot,sy:squash},()=>{
    const c=k.ctx;
    c.beginPath();
    c.moveTo(0,-.69);
    c.bezierCurveTo(.46,-1.07,1.03,-.75,.99,-.13);
    c.bezierCurveTo(.93,.55,.52,1.03,.15,.83);
    c.bezierCurveTo(-.24,1.07,-.79,.76,-.97,.12);
    c.bezierCurveTo(-1.22,-.55,-.75,-1.08,0,-.69);
    c.closePath();
    k.ink(k.rad(-.34,-.4,1.43,variety===1?'#ffc270':appleInk[0],appleInk[1],appleInk[2]),{stroke:appleInk[3],width:.075});
    k.line([[0,-.68],[.06,-.97],[.15,-1.15]],'#643a29',.12);
    k.poly([[.07,-.95],[.34,-1.27],[.75,-1.23],[.48,-1],[.07,-.95]],'#d9db87');
    k.ellipse(-.52,-.32,.16,.075,'#ffd3a0',{alpha:.72});
  });
}

function branch(k){
  k.bg(k.lin(0,0,0,720,'#738d65','#dfba74','#ffe5ab'));
  k.circle(936,224,209,k.rad(936,224,209,'#fff5c6','#ffeeb600'));
  for(let j=0;j<3;j++){
    const ridge=Array.from({length:19},(_,i)=>[i*82-82,421+j*63+Math.sin(i*.58+j)*35]);
    k.poly([...ridge,[1400,790],[-90,790]],['#afb17c','#929662','#737640'][j]);
    for(let i=0;i<10;i++){
      const x=30+i*141-j*45,y=494+j*77+21*Math.sin(i*.69+j);
      k.line([[x,y],[x-4,y-61]],'#574b35',6+j*2);
      k.ellipse(x-8,y-56,24+j*5,26+j*4,['#8e8b54','#7d7948','#62643d'][j]);
    }
  }
  const release=k.p(.78,cut,'linear');
  k.cam({x:632,y:337,zoom:1+.07*k.p(0,cut)},()=>{
    const c=k.ctx;
    c.beginPath();
    c.moveTo(-120,340);
    c.bezierCurveTo(95,184,314,248,548,132);
    c.bezierCurveTo(752,34,1009,57,1340,-77);
    c.lineTo(1360,-124);
    c.bezierCurveTo(995,1,745,-29,513,70);
    c.bezierCurveTo(316,154,99,105,-120,197);
    c.closePath();
    k.ink(k.lin(0,0,0,340,'#9e653d','#492f27'));
    for(let j=0;j<4;j++)k.line([[-48,224+j*17],[167,168+j*12],[370,150+j*8],[553,93+j*8],[746,43+j*7]],'#d2915155',2.8);
    for(let i=0;i<44;i++){
      const x=k.rnd(i,8)*1500-110;
      const y=198-.175*x+k.rnd(i,9)*106;
      k.layer({x,y,rot:18*Math.sin(i+k.t*2)+36,alpha:.96},()=>{
        k.ellipse(0,0,18+k.rnd(i,2)*35,8+k.rnd(i,1)*11,['#4f5638','#6c6c37','#b18e42','#d2a949'][i%4]);
        k.line([[-16,0],[17,0]],'#f4ce765e',1.4);
      });
    }
    for(let i=0;i<8;i++){
      const u=k.p(.86+i*.085,cut,'linear'),x=166+i*138;
      apple(k,x+(i-3)*8*u,202-.13*x+22*Math.sin(i)+625*u*u,24+i%3*6,i*17+u*100,i%3);
    }
    apple(k,636+86*release,242+565*release*release,56,9+122*release,1);
  });
  k.rect(0,0,1280,720,k.rad(653,367,725,'#291b1400','#39271855'));
}

function clearing(k){
  k.bg(k.rad(662,346,775,'#5a6136','#323d29','#1a2c23'));
  for(let i=0;i<390;i++){
    const x=k.rnd(i,5)*1340-30,y=k.rnd(i,6)*780-30;
    const h=2+8*k.rnd(i,7);
    k.line([[x,y],[x+h*1.3,y-h*.6],[x+h*1.8,y-h]],['#c6be6c3f','#151f2266','#9b97613e'][i%3],1.5);
  }
  for(let i=0;i<42;i++){
    const x=k.rnd(i,20)*1300,y=i%2?40+k.rnd(i,21)*136:555+k.rnd(i,21)*174;
    k.layer({x,y,rot:k.rnd(i,22)*360},()=>{
      k.poly([[-12,0],[0,-5],[14,0],[1,6]],['#857346','#b38a4c','#706840'][i%3]);
      k.line([[-11,0],[10,0]],'#c9ae6566',1);
    });
  }
  for(const [i,{x,y,g}] of fruit.entries()){
    const hit=hits[g]+k.rnd(i,43)*.19;
    const u=k.p(hit-.84,hit,'linear');
    if(u<=0)continue;
    const age=Math.max(0,k.t-hit),bounce=age<.45?Math.abs(Math.sin(age*23))*Math.exp(-age*11)*17:0;
    const px=x+(1-u)*(k.rnd(i,12)-.5)*195,py=k.mix(-130-k.rnd(i,13)*135,y,u*u)-bounce;
    const r=12.1+k.rnd(i,16)*1.5;
    k.ellipse(x+4,y+6,r,r*.63,'#171b16',{alpha:.65*u**4});
    apple(k,px,py,r+9*(1-u),(k.rnd(i,14)-.5)*(56+350*(1-u)),i%4,1-.22*Math.exp(-age*24)*(u===1?1:0));
  }
  for(const [i,hit] of hits.entries()){
    const age=k.t-hit;
    if(age<0||age>.58)continue;
    const x=[354,458,558,705,854,995][i];
    for(let j=0;j<15;j++){
      const a=k.rnd(j,i+29)*TAU,d=(30+k.rnd(j,30)*84)*Math.sqrt(age);
      k.ellipse(x+Math.cos(a)*d,383+Math.sin(a)*d*1.6,4,2,'#ffcf85',{alpha:.64*(1-age/.58)});
    }
  }
  k.rect(0,0,1280,720,k.rad(640,356,728,'#18170b00','#18170b87'));
  const alpha=k.p(jam,jam+.6);
  for(const y of [226,488]){
    const w=k.tween(jam,jam+.75,12,445);
    k.line([[640-w,y],[640-12,y]],'#edcc80',1.5,{alpha:alpha*.8});
    k.line([[640+12,y],[640+w,y]],'#edcc80',1.5,{alpha:alpha*.8});
    k.poly([[632,y],[640,y-5],[648,y],[640,y+5]],'#ffe2a3',{alpha});
  }
  k.text('FRESH OFF THE BRANCH',640,551,{size:25,tracking:5,fill:'#ffe2a3',alpha});
}

export default defineFilm({
  id:'bumper-orchard-drop',title:'Orchard Drop',tagline:'Fresh off the branch.',seconds:7.5,
  format:'bumper',editorial:{mode:'fiction'},
  draw(k){
    if(k.t<cut)branch(k);
    else k.cam({zoom:k.tween(cut,4.4,1.13,1)},()=>clearing(k));
    k.text('FICTION · SYNTHETIC',42,682,{align:'left',size:20,tracking:2,stroke:'#11151e',width:5});
  },
  sound(s){
    s.bed('wind_breeze',0,7.5,.09);
    s.q('paper_rustle',.75,{gain:.16,to:cut,rate:1.26});
    s.q('whoosh_fast',1.42,{gain:.25,rate:1.2});
    hits.forEach((at,i)=>s.q('impact_thud',at,{gain:.24,pan:(i-2.5)*.27,rate:1.42+i*.12,to:at+.31}));
    s.q('commercial_pop',jam,{gain:.2,rate:1.16});
    s.music({
      bpm:120,
      melody:[
        {voice:'marimba',notes:'G4:3 D5:3 Bb4:2 G5:4 F5:2 -:6 G4:2 Bb4:2 C5:2 D5:2 F5:3 G5:3 A5:3 G5+D6:12 -:2 G5+Bb5+D6:9'},
        {voice:'pluck',notes:'G3+D4:6 -:2 C4+G4:6 -:6 G3:4 -:4 Eb3+Bb3:4 F3+C4:3 G3+D4+Bb4:22',gain:.27}
      ],
      drums:{shaker:'..x...x.x...x...'},drumGain:.18,drumTo:4.35
    },{gain:.62,fadeOut:.55});
  }
});
