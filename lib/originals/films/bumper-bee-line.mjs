import {defineFilm,mix,rnd,TAU} from '../cine.mjs';
import {comb,hex,yard} from './hive-minded-art.mjs';

const ink='#39261d',gold='#ffbf4c',cream='#fff6dc',honey='#efac37';
const takeoff=1.7,lock=4.65,seconds=8;
const lettering=[
  ['1110','1001','1001','1110','1010','1001','1001'],
  ['111','010','010','010','010','010','111'],
  ['1111','0001','0010','0010','0100','1000','1111'],
  ['1111','0001','0010','0010','0100','1000','1111'],
  ['11111','00100','00100','00100','00100','00100','00100'],
  ['10001','10001','10001','01010','01010','00100','00100']
];
const pitch=27;
const columns=lettering.reduce((n,glyph)=>n+glyph[0].length,lettering.length-1);
const targets=[];
let col=0;
for(const glyph of lettering){
  glyph.forEach((row,y)=>[...row].forEach((cell,x)=>{
    if(cell==='1')targets.push([640+(col+x-(columns-1)/2)*pitch,352+(y-3)*pitch]);
  }));
  col+=glyph[0].length+1;
}

function bee(k,x,y,scale,angle,seed){
  const flap=.36+.64*Math.abs(Math.sin(k.t*55+seed*2.4));
  k.layer({x,y,scale,rot:angle},()=>{
    k.layer({x:-5,y:-7,rot:-28},()=>k.ellipse(0,0,7,9*flap,'#fff6dcc9',{stroke:'#a28063',width:1}));
    k.layer({x:3,y:-7,rot:24},()=>k.ellipse(0,0,6,9*flap,'#fff6dcc9',{stroke:'#a28063',width:1}));
    k.poly([[-8,-3],[-15,0],[-8,3]],ink);
    k.ellipse(0,0,12,7,seed%4===0?'#ffe187':gold,{stroke:ink,width:1.7});
    k.line([[-5,-5],[-5,5]],ink,3);
    k.line([[1,-6],[1,6]],ink,2.5);
    k.circle(7,-1.5,1.25,ink);
  });
}

function apiary(k){
  yard(k,'apiary',k.t,0);
  k.rr(64,158,510,265,20,'#39261df2',{stroke:honey,width:3});
  k.layer({clip:[67,161,504,259,17]},()=>comb(k,86,170,12,8,26));
  hex(k,128,215,21,honey);
  hex(k,128,215,10,ink);
  k.text('FROM THE HOME APIARY',164,224,{align:'left',size:22,tracking:2,fill:gold});
  k.text('HIVE MINDED',105,335,{align:'left',size:73,weight:900,fill:cream,max:423});
  k.text('FICTION · SYNTHETIC',105,382,{align:'left',size:22,tracking:2,fill:gold});
  for(let i=0;i<12;i++){
    const d=k.p(.08+i*.02,takeoff,'in'),a=k.t*(1.8+rnd(i,1))+i*2.4,r=26+rnd(i,2)*78;
    const x=884+Math.cos(a)*r+d*(420+i*12);
    const y=360+Math.sin(a)*r*.58-d*(45+i*12);
    bee(k,x,y,1.1+rnd(i,3)*1.5,Math.sin(a)*28,i);
  }
}

function receiver(k,alpha){
  k.layer({alpha},()=>{
    k.line([[489,110],[635,193],[753,103]],gold,6);
    k.circle(489,110,7,gold);
    k.circle(753,103,7,gold);
    k.line([[326,526],[290,558],[369,558]],honey,6);
    k.line([[954,526],[990,558],[911,558]],honey,6);
    k.rr(150,190,980,338,66,'#332217',{stroke:honey,width:5});
    k.rr(171,209,938,300,49,null,{stroke:'#946842',width:2});
    for(let y=234;y<494;y+=12)k.line([[219,y],[1061,y]],'#ffe0a311',1);
  });
}

function swarm(k){
  k.bg(k.rad(640,335,730,'#754823','#2d1d18','#201513'));
  comb(k,-16,44,20,12,38);
  receiver(k,k.p(4,lock,'inOut'));
  targets.forEach(([tx,ty],i)=>{
    const angle=k.t*(1.3+rnd(i,1)*.7)+TAU*rnd(i,2);
    const r=.45+.55*rnd(i,3),delay=rnd(i,4);
    const ingress=k.p(takeoff+delay*.39,3.3+delay*.3,'out');
    const settle=k.p(2.86+delay*.45,lock-delay*.45,'inOut');
    const orbitX=640+Math.cos(angle)*510*r,orbitY=344+Math.sin(angle)*236*r;
    const flyX=mix(-75-delay*300,orbitX,ingress),flyY=mix(440+delay*160,orbitY,ingress);
    const hoverX=Math.sin(k.t*5+i*2.4)*1.1,hoverY=Math.cos(k.t*6+i)*1.3;
    const x=mix(flyX,tx+hoverX,settle),y=mix(flyY,ty+hoverY,settle);
    if(x<-40||y>750)return;
    if(settle<.8)k.line([[x-19*(1-settle),y+4],[x,y]],'#ffce6e75',2);
    bee(k,x,y,mix(.54+delay*.28,.89,settle),mix(Math.sin(angle)*50-12,Math.sin(i)*8,settle),i);
  });
  k.ring(640,351,lock,{r:540,color:'#ffd77e',width:4,dur:.42});
  const alpha=k.p(lock,lock+.35);
  k.text('RizzTV  /  STATION IDENT',640,626,{size:25,tracking:3,fill:cream,alpha});
  k.text('FICTION · SYNTHETIC',640,662,{size:20,tracking:2,fill:gold,alpha});
}

export default defineFilm({
  id:'bumper-bee-line',title:'Bee Line',tagline:'The Hive Minded bees form the RizzTV logo.',
  format:'bumper',seconds,editorial:{mode:'fiction'},
  draw(k){
    const edge=k.tween(takeoff-.15,takeoff+.15,-28,1308,'inOut');
    if(edge<1280)apiary(k);
    if(edge>0)k.layer({clip:[0,0,edge,720]},()=>swarm(k));
    k.rect(edge-14,0,28,720,honey);
  },
  sound(s){
    s.bed('wind_breeze',0,2.04,.095);
    s.music({bpm:144,chords:'D G Bm A',drums:{shaker:'x.x.x.x.x.x.x.x.',wood:'....x.......x...'},drumGain:.17,
      parts:[{voice:'uke',pattern:'x.....x.x...x...',octave:3,gain:.22},
        {voice:'saw',mode:'fifth',pattern:'x.....x.x...x...',octave:2,length:4,from:takeoff,gain:.15,pan:-.21}],
      melody:[{voice:'marimba',notes:'A4:2 D5:2 F#5:3 E5:1 D5:4 -:4 B4:2 D5:2 G5:4 F#5:4 D5:4 F#5:2 A5:2 B5:4 E5:2 F#5:4',gain:.36}]},
      {to:lock,gain:.46,fadeOut:.12});
    s.q('whoosh_fast',takeoff-.18,{gain:.2,rate:.8,pan:.28});
    s.q('fabric_rustle',2.38,{gain:.15,rate:1.55,pan:-.35});
    s.q('commercial_pop',lock,{gain:.2,rate:.86});
    s.q('commercial_sparkle',lock+.07,{gain:.15});
    s.music({bpm:144,chords:'D',melody:[
      {voice:'marimba',notes:'D5:2 F#5:2 B5:3 A5:3 F#5:2 D5:10',gain:.32},
      {voice:'bell',notes:'D5+A5:12 -:2 D5+F#5:13',gain:.18},
      {voice:'pad',notes:'D3+A3+F#4:32',gain:.23}
    ]},{from:lock,gain:.41,fadeOut:.4});
  }
});
