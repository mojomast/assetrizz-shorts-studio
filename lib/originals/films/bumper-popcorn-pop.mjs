import {defineFilm,clamp,ease,mix,rnd} from '../cine.mjs';

const seconds=6.5,firstPop=.75,beat=.5,finalBeat=4;
const letters=[
  ['11110','10001','10001','11110','10100','10010','10001'],
  ['00100','00000','01100','00100','00100','00100','01110'],
  ['00000','00000','11111','00010','00100','01000','11111'],
  ['00000','00000','11111','00010','00100','01000','11111'],
  ['11111','00100','00100','00100','00100','00100','00100'],
  ['10001','10001','10001','10001','10001','10001','00100']
];
const groups=letters.map((rows,g)=>rows.flatMap((row,y)=>[...row].flatMap((on,x)=>{
  if(on==='0')return [];
  const seed=g*35+y*5+x;
  const spread=g===5?mix(26,0,y/6):26;
  return [{seed,x:(x-2)*spread,y:260+y*26,sx:(rnd(seed,1)-.5)*97,sy:493+(rnd(seed,2)-.5)*35,
    spin:rnd(seed,3)*300-150,arc:72+rnd(seed,4)*132}];
})));

function kernel(k,x,y,rot,cooked,scale, tv){
  k.layer({x,y,rot,scale},()=>{
    if(!cooked){
      k.ellipse(1,3,5,7,'#44160e');
      k.ellipse(0,0,5,7,'#f6ac26');
      k.ellipse(-1,-2,2,3,'#ffdf7d');
      return;
    }
    const edge=tv?'#f9aa38':'#edba6f', face=tv?'#ffd86c':'#fff4c7';
    k.ellipse(1,4,13,9,'#43130f');
    k.ellipse(0,2,12,10,edge);
    k.circle(-6,-1,7,face);
    k.circle(2,-5,8,face);
    k.circle(7,2,6,face);
    k.ellipse(1,3,5,3,edge);
    k.circle(-3,-5,2,'#fffbe3');
  });
}

function draw(k){
  const t=k.t;
  k.bg(k.rad(640,322,740,'#b93d2a','#681b20','#441421'));
  for(let i=-8;i<16;i++){
    const x=i*135;
    k.poly([[x,0],[x+55,0],[x+350,720],[x+295,720]],'#ff844018');
  }
  k.rr(100,132,1080,469,88,'#471522');
  k.rr(100,114,1080,469,88,k.lin(0,114,0,583,'#ffe1a1','#b95931','#ffbe60'));
  k.rr(112,126,1056,445,78,'#8c3026',{stroke:'#fce0a0',width:2});
  k.rr(126,140,1028,417,68,k.rad(640,325,570,'#602224','#411a21'),{stroke:'#4d1b22',width:4});
  for(const x of [154,1126])k.rr(x-6,289,12,117,6,'#fecc7b');
  for(let row=0;row<11;row++)for(let col=0;col<25;col++)k.circle(190+col*37,166+row*37,1.3,'#ce805035');

  groups.forEach((batch,g)=>{
    const x=275+g*146,pop=firstPop+g*beat;
    k.ellipse(x,505,52,9,'#2b141d55');
    k.burst(x,477,pop,{color:'#ffd27c',r0:20,r1:65,dur:.29,count:8,width:4});
    batch.forEach(p=>{
      const u=clamp((t-pop-(p.seed%5)*.017)/.57);
      const settle=clamp((u-.86)/.14);
      const height=Math.sin(Math.PI*u)*p.arc+Math.sin(Math.PI*settle)*11;
      const cooked=u>0;
      const shiver=t<pop ? Math.sin(t*30+p.seed)*3*clamp(1-(pop-t)*4) : 0;
      kernel(k,x+mix(p.sx,p.x,ease.inOut(u))+shiver,mix(p.sy,p.y,u)-height,
        p.spin*mix(1,.14,u)+u*360,cooked,cooked?mix(.65,1,ease.out(u)):1,g>=4);
    });
  });

  k.text('FICTION · SYNTHETIC',42,682,{align:'left',size:20,tracking:2,stroke:'#11151e',width:5});
  const reveal=ease.out(clamp((t-finalBeat)/.32));
  if(reveal>0){
    for(const dx of [-1,1]){
      k.line([[640+dx*191,504],[640+dx*(191+135*reveal),504]],'#e89a58',2);
      k.circle(640+dx*(191+135*reveal),504,4,'#ffd26f');
    }
    k.text('POPPED TO ORDER',640,513-6*(1-reveal),{size:32,weight:800,tracking:3,fill:'#ffdc98',alpha:reveal});
    const shine=clamp((t-finalBeat)/.62);
    if(shine<1)k.layer({alpha:Math.sin(shine*Math.PI)},()=>k.star(895+78*shine,237-22*shine,17,'#fff9d3',{points:4,inner:.24}));
  }
}

export default defineFilm({
  id:'bumper-popcorn-pop',title:'Popcorn Pop',tagline:'Popped to order.',format:'bumper',seconds,
  editorial:{mode:'fiction'},
  draw,
  sound(s){
    s.music({bpm:120,chords:'C F C',drumTo:finalBeat,drumGain:.35,
      drums:{kick:'x...x...',snap:'......x.',shaker:'.x.x'},
      parts:[{voice:'bass',mode:'fifth',octave:2,pattern:'x..x..x.',to:finalBeat,gain:.48}],
      melody:[
        {voice:'marimba',notes:'C5:2 G4:2 -:2 E5:4 G5:4 A5:4 G5:4 C6:4 E6:4 -:2 C5+G5+C6:12',gain:.7},
        {voice:'bell',at:finalBeat,notes:'G5:2 A5:2 C6:12',gain:.28},
        {voice:'pad',at:finalBeat,notes:'C3+G3+E4:18',gain:.34}
      ]},{to:seconds,gain:.49,fadeOut:.35});
    for(let g=0;g<groups.length;g++){
      const at=firstPop+g*beat,pan=(g-2.5)*.25;
      s.q('cork_pop',at,{gain:.27,rate:1.15+g*.09,pan,to:at+.18});
      s.q('commercial_pop',at+.16,{gain:.13,rate:1.35,pan,to:at+.31});
    }
    s.q('commercial_sparkle',finalBeat,{gain:.19,rate:1.12});
  }
});
