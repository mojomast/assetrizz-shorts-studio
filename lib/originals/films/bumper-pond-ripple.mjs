import {defineFilm,TAU} from '../cine.mjs';
import {place} from '../../assets/index.mjs';

const touch=1.25;
const resolve=3.5;
const duration=8;
const lagoon='#b9f6df';
const pearl='#ffedb6';
const logoStyle={font:'DejaVu Sans',size:169,weight:900};

function drop(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    const c=k.ctx;
    c.beginPath();
    c.moveTo(0,-29);
    c.bezierCurveTo(3,-15,15,-8,15,2);
    c.bezierCurveTo(15,20,-15,20,-15,2);
    c.bezierCurveTo(-15,-8,-3,-15,0,-29);
    c.closePath();
    k.ink(k.lin(-12,-15,12,13,'#f8ffcc','#8fe7d6','#237b7a'),{stroke:'#174b54',width:2});
    k.ellipse(-5,-1,3,6,'#e8ffe9');
  });
}

function dusk(k){
  k.cam({x:793,y:553,zoom:k.tween(0,touch,3.9,4.3)},()=>place(k,'set.lily-pond-evening'));
  k.rect(0,0,1280,720,k.lin(0,70,0,685,'#103a43ad','#1e685eb0','#0d3542d4'));
  k.ellipse(609,393,579,235,k.rad(609,393,400,'#83cdbb3c','#5fae9e00'));
  for(let i=0;i<20;i++){
    const x=82+k.rnd(i,21)*1113,y=196+k.rnd(i,16)*393,w=10+k.rnd(i,15)*35;
    k.ellipse(x+8*Math.sin(k.t*2+i),y,w,1.8,lagoon,{alpha:.22+k.rnd(i,8)*.26});
  }
  const fall=k.p(.13,touch,'linear')**2;
  k.ellipse(640,360,32*fall+3,5,pearl,{alpha:fall*.38});
  drop(k,640,-43+385*fall,1+.35*fall);
}

function water(k){
  k.bg(k.rad(610,319,775,'#307e79','#175456','#092f39'));
  for(let i=0;i<182;i++){
    const y=k.rnd(i,6)*720,x=k.rnd(i,7)*1350-50+Math.sin(k.t*.93+i)*12;
    const w=(.26+y/850)*(8+k.rnd(i,8)*84);
    k.ellipse(x,y,w,1.2+k.rnd(i,16)*1.4,i%4?lagoon:'#093b43',{alpha:.07+k.rnd(i,23)*.15});
  }
  for(const side of [-1,1]){
    k.layer({x:side<0?0:1280,y:side<0?0:720,sx:-side,sy:-side},()=>{
      const shore=Array.from({length:31},(_,i)=>{
        const y=-10+i*14;
        return [326-1.1*y+Math.sin(i*.32)*27,y];
      });
      k.poly([[-20,-20],...shore,[-20,453]],k.lin(0,0,310,250,'#19372e','#2b5650','#45664e'));
      k.line(shore,'#a5bd8c8a',3);
      for(let i=0;i<27;i++){
        const y=k.rnd(i,16+side)*318,x=Math.max(0,322-y*1.1)-k.rnd(i,30)*99;
        const sway=Math.sin(k.t*1.7+i)*13;
        k.poly([[x,y],[x+11,y-15],[x+26+sway,y-38-i%5*4],[x+19,y-12],[x+5,y+2]],['#638356','#75935d','#225045'][i%3]);
        if(i%4===0)k.ellipse(x+26+sway,y-41-i%5*4,3.7,9,'#ac885c');
      }
    });
  }
}

function crest(k,rx,ry,phase,power,width,color,alpha){
  const pts=Array.from({length:145},(_,i)=>{
    const a=i/144*TAU,c=Math.cos(a),s=Math.sin(a);
    const swell=1+.014*Math.sin(5*a+phase)+.012*Math.cos(7*a-phase);
    return [640+rx*Math.sign(c)*Math.abs(c)**power*swell,360+ry*Math.sign(s)*Math.abs(s)**power*swell];
  });
  k.line(pts,color,width,{alpha});
}

function overhead(k){
  water(k);
  const lock=k.p(resolve,5.25,'inOut'),mark=k.p(resolve+.24,5.2,'inOut');
  for(let i=0;i<5;i++){
    const age=k.t-touch-i*.23;
    if(age<0)continue;
    const travel=k.p(touch+i*.23,resolve+1.05+i*.24,'linear');
    const x=k.mix(10+travel*598,441+i*16,lock),y=k.mix(5+travel*258,137+i*15,lock);
    const alpha=Math.min(1,age*8)*(1-mark*.76)*(1-i*.11);
    crest(k,x+4,y+4,k.t*1.8+i,1-.49*lock,7,'#123f46',alpha*.68);
    crest(k,x,y,k.t*1.8+i,1-.49*lock,4.1,lagoon,alpha*.85);
  }
  const impact=k.t-touch;
  if(impact<.64){
    for(let i=0;i<12;i++){
      const a=i/12*TAU+k.rnd(i,9),d=27+184*impact;
      k.ellipse(640+Math.cos(a)*d,360+Math.sin(a)*d*.54-65*Math.sin(impact/.64*Math.PI),
        2+k.rnd(i,6)*3,3+k.rnd(i,9)*5,pearl,{alpha:1-impact/.64});
    }
  }
  if(mark>0){
    k.text('RizzTV',640,411,{...logoStyle,fill:k.lin(0,265,0,413,'#ffffdf','#c2ffe7','#7cdbbb'),
      stroke:'#073538',width:10,alpha:mark,shadow:[0,5,13,'#0a393d']});
    k.plate(()=>{
      k.text('RizzTV',640,411,{...logoStyle,fill:'#fff',quiet:true});
      k.ctx.save();
      k.ctx.globalCompositeOperation='source-in';
      k.rect(0,0,1280,720,'#297976');
      const sweep=k.p(resolve+.24,5.2,'linear');
      for(let i=0;i<8;i++){
        crest(k,79+i*65+214*sweep,7+i*17+68*sweep,k.t*2+i*.7,1,9+i%3*4,'#e5ffe3',1);
      }
      k.ctx.restore();
    },{alpha:mark*(.91-.77*lock)});
  }
  const line=k.p(5.1,5.7);
  k.line([[365,546],[461,546]],pearl,1.4,{alpha:.75*line});
  k.line([[819,546],[915,546]],pearl,1.4,{alpha:.75*line});
  k.text('STILL WATERS RUN DEEP',640,553,{size:21,weight:700,tracking:3.5,fill:pearl,alpha:line});
  k.rect(0,0,1280,720,k.rad(640,356,732,'#102d3900','#061f2d8b'));
}

export default defineFilm({
  id:'bumper-pond-ripple',title:'Pond Ripple',tagline:'Still waters run deep.',seconds:duration,
  format:'bumper',editorial:{mode:'fiction'},
  draw(k){
    if(k.t<touch)dusk(k);
    else overhead(k);
    k.text('FICTION · SYNTHETIC',42,682,{align:'left',size:20,tracking:2,stroke:'#11151e',width:5});
  },
  sound(s){
    s.bed('wind_breeze',0,duration,.085);
    s.q('water_splash',touch,{gain:.22,rate:2.1,to:touch+.55});
    s.q('commercial_pop',touch,{gain:.26,rate:.93});
    s.q('whoosh_slow',resolve-.67,{gain:.14,rate:1.02});
    s.q('commercial_sparkle',5.1,{gain:.17,rate:.82});
    s.music({
      bpm:96,
      melody:[
        {voice:'bell',notes:'A5:2 F5:3 -:3 D5:4 A4:2 E5:3 G5:4 -:1 F5:2 A5:2 C6:3 D6:3 A5+D6:12',gain:.44},
        {voice:'pad',notes:'D3+A3+E4:12 C3+G3+D4:12 Bb2+F3+A3:8 D3+A3+F4:17',gain:.22}
      ]
    },{gain:.62,fadeOut:.65});
  }
});
