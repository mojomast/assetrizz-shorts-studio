// RizzTV station ident: a city at night wakes up and spells the station's name.
import {defineFilm,clamp,mix,rnd,ease} from '../cine.mjs';

const LETTERS=[...'RizzTV'],COLORS=['#ff3d9a','#ffd23f','#3df2ff','#7dff6a','#b56cff','#ff7a3d'];
export const LIT=[1.1,1.65,2.2,2.75,3.4,3.95];   // when each letter catches
const DONE=4.6,FONT={size:250,font:'Poppins',weight:700};

// A tube stutters once as it catches, then holds.
const power=(t,at)=>{const u=t-at;return u<0?0:u<.07?.75:u<.15?.15:u<.22?.9:u<.28?.45:1};

function sky(k){
  k.rect(-1600,-900,4500,2400,k.lin(0,-200,0,900,'#060720','#1b1147','#4a1d5e'));
  for(let i=0;i<220;i++)k.circle(-1400+rnd(i,1)*4100,-600+rnd(i,2)*1100,1.5+rnd(i,3)*3,'#dfe6ff',{alpha:.35+.4*Math.abs(Math.sin(k.t*1.4+i))});
  k.circle(1900,-270,120,k.rad(1900,-270,120,'#fff6d8','#ffd9a8'));
}
// A row of towers whose windows switch on in a wave from left to right.
function towers(k,{seed,base,from,to,w,h,body,edge,wake}){
  for(let i=0,x=from;x<to;i++){
    const bw=w*(.7+rnd(i,seed)*.7),bh=h*(.45+rnd(i,seed+1)*.75),top=base-bh;
    k.rect(x,top,bw,bh+900,body);k.rect(x,top,bw,5,edge);
    if(rnd(i,seed+2)<.35){k.rect(x+bw/2-3,top-60,6,60,body);k.circle(x+bw/2,top-62,6,'#ff4a6a',{alpha:.6+.4*Math.sin(k.t*4+i)})}
    const on=clamp((k.t-wake-(x-from)/(to-from)*1.4)*3);
    for(let r=0,y=top+22;y<base-20;r++,y+=34)for(let c=0,wx=x+16;wx<x+bw-24;c++,wx+=30){
      const q=rnd(i*97+r*13+c,seed+3);
      k.rect(wx,y,13,18,q<.42?['#ffd98a','#8fe8ff','#ff9ccf'][Math.floor(q*7)%3]:'#ffffff',{alpha:q<.42?.08+.77*on:.05});
    }
    x+=bw+8;
  }
}
function wordmark(k){
  const widths=LETTERS.map(c=>k.measure(c,FONT)+26),total=widths.reduce((a,b)=>a+b,0);
  let x=640-total/2;
  return LETTERS.map((c,i)=>{const cx=x+widths[i]/2;x+=widths[i];return {c,x:cx,w:widths[i],color:COLORS[i],at:LIT[i]}});
}
function sign(k){
  const marks=wordmark(k),left=marks[0].x-marks[0].w/2-34,right=marks.at(-1).x+marks.at(-1).w/2+34;
  for(let x=left+40;x<right;x+=(right-left-80)/4)k.rect(x-7,450,14,500,'#15102c');
  k.rr(left,170,right-left,300,26,'#0d0a22',{stroke:'#3a2c6e',width:8});
  const beat=k.t>=DONE?Math.exp(-((k.t-DONE)%.6)*5):0;
  for(const [i,m] of marks.entries()){
    const p=power(k.t,m.at),o={...FONT,quiet:true};
    k.text(m.c,m.x,400,{...o,fill:null,stroke:'#3b3362',width:15});
    if(p){
      k.circle(m.x,320,210,k.rad(m.x,320,210,m.color+'55',m.color+'00'),{alpha:p});
      k.text(m.c,m.x,400,{...o,fill:m.color+'30',stroke:m.color,width:15+beat*5,alpha:p,shadow:[0,0,30+beat*22,m.color]});
      k.text(m.c,m.x,400,{...o,fill:null,stroke:'#ffffff',width:4,alpha:p});
      k.burst(m.x,320,m.at,{color:m.color,r0:120,r1:230,count:10,dur:.4,width:8});
    }
    // bulbs chase round the frame once their letter is live
    for(let j=0;j<5;j++)for(const y of [184,456])k.circle(m.x-m.w/2+(j+.5)*m.w/5,y,6,p&&(j+i*5+Math.floor(k.t*5))%3?'#fff1b8':'#4a3f6e');
  }
  // antenna on top broadcasts when the word is complete
  k.line([[640,170],[640,100]],'#3a2c6e',10);k.line([[640,120],[596,68]],'#3a2c6e',6);k.line([[640,120],[684,68]],'#3a2c6e',6);
  k.circle(640,98,11,k.t>=DONE?'#ff3d9a':'#4a3f6e');
  for(let i=0;i<4;i++)k.ring(640,98,DONE+i*.45,{color:COLORS[(i*2)%6],r:420,dur:1.1,width:12});
}
function street(k){
  towers(k,{seed:40,base:800,from:-700,to:100,w:190,h:300,body:'#070512',edge:'#2a1e55',wake:.55});
  towers(k,{seed:60,base:800,from:1190,to:2000,w:190,h:300,body:'#070512',edge:'#2a1e55',wake:1});
  k.rect(-700,690,2700,500,'#070512');k.rect(-700,686,2700,6,'#ff3d9a',{alpha:.55});
  for(const [i,c] of COLORS.entries()){
    const on=power(k.t,LIT[i]);
    for(let j=0;j<6;j++)k.rr(250+i*155+Math.sin(k.t*3+j+i)*14-48+j*4,708+j*17,96-j*9,5,3,c,{alpha:on*(.6-j*.08)});
  }
  for(let i=0;i<8;i++){const dir=i%2?1:-1,x=((rnd(i,7)*2000+dir*k.t*(220+rnd(i,8)*160))%2000+2000)%2000-360;k.rr(x,790+(i%2)*26,70,7,4,dir>0?'#fff1b8':'#ff4a6a',{alpha:.8})}
}

export default defineFilm({
  id:'bumper-neon-city',title:'RIZZTV: CITY LIGHTS',tagline:'The whole city is tuned in.',seconds:8,format:'bumper',
  lines:[{from:5.2,to:8,who:null,text:'The whole city is tuned in.'}],
  draw(k){
    const u=ease.inOut(clamp(k.t/DONE)),push=clamp((k.t-DONE)/3.4);
    k.stage3d({x:mix(575,640,u),y:mix(520,405,u)-push*5,lens:mix(1000,1040,push)},[
      {z:2600,draw:sky},
      {z:1700,draw:k=>towers(k,{seed:10,base:760,from:-900,to:2200,w:130,h:470,body:'#241650',edge:'#5b3a9a',wake:0})},
      {z:1250,draw:k=>towers(k,{seed:20,base:760,from:-800,to:2100,w:150,h:300,body:'#140d33',edge:'#43307e',wake:.25})},
      {z:1000,draw:sign},
      {z:850,draw:street}
    ]);
    k.confetti(DONE,{x:640,y:250,count:110,power:850,colors:COLORS,dur:3.4});
    k.vignette(.45);k.grain(.08);
    k.fade(0,.5);
    k.text('FICTION · SYNTHETIC',42,682,{align:'left',size:20,tracking:2,stroke:'#11151e',width:5});
    k.captionStyle={y:672,size:36,bg:'#0d0a22d0'};
  },
  sound(s){
    s.bed('amb_outdoor_street',0,8,.12);
    s.music({bpm:104,chords:'Am F C G',parts:[{voice:'pad',pattern:'x...............',length:15,gain:.4},{voice:'sub',mode:'root',octave:2,pattern:'x.......',length:6}]},{from:0,to:DONE,gain:.35,fadeIn:.4});
    // one rising note per letter, then the five-note station call
    ['A4','C5','E5','G5','A5','C6'].forEach((note,i)=>{
      s.q('light_switch',LIT[i],{gain:.55,pan:-.6+i*.24});
      s.music({bpm:120,melody:[{voice:'bell',notes:`${note}:6`,gain:.6}]},{from:LIT[i],to:LIT[i]+1.2,gain:.55});
    });
    s.q('riser_short',3.5,{gain:.3});
    s.q('impact_boom',DONE,{gain:.35});s.q('commercial_sparkle',DONE+.1,{gain:.45});
    s.music({bpm:120,chords:'F G C C',drums:{kick:'x...x...x...x...',clap:'....x.......x...',hat:'..x.'},parts:[{voice:'bass',mode:'root',octave:2,pattern:'x.x.x.x.',gain:.5}]},{from:DONE,to:6.6,gain:.4});
    s.music({bpm:120,chords:'C',melody:[{voice:'saw',notes:'G4:2 C5:2 E5:2 D5:2 G5:10',gain:.3},{voice:'bell',notes:'G5:2 C6:2 E6:2 D6:2 G6:10',gain:.3}],parts:[{voice:'pad',pattern:'x...............',length:16,gain:.4}]},{from:5.6,to:8,gain:.55,fadeOut:.4});
  }
});
