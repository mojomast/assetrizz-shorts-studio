import {defineFilm,mix,rnd} from '../cine.mjs';

const INK='#321019',CREAM='#fff1cc',GOLD='#ffbe4c';
const GLYPHS=[
  ['11110','10001','10001','11110','10100','10010','10001'],
  ['1','0','1','1','1','1','1'],
  ['00000','00000','11111','00010','00100','01000','11111'],
  ['00000','00000','11111','00010','00100','01000','11111'],
  ['11111','00100','00100','00100','00100','00100','00100'],
  ['10001','10001','10001','10001','10001','01010','00100']
];
const CELL=33;
let col=0;
const kernels=GLYPHS.flatMap((rows,letter)=>{
  const x0=col;
  col+=rows[0].length+1;
  return rows.flatMap((row,y)=>[...row].flatMap((bit,x)=>{
    if(bit!=='1')return [];
    const dx=letter===5?mix(x,2,y/6):x;
    return [{x:640+(x0+dx-15)*CELL,y:224+y*CELL,letter,dot:letter===1&&y===0}];
  }));
}).map((kernel,i)=>({
  ...kernel,i,
  land:kernel.dot?4.48:.86+kernel.letter*.35+rnd(i,9)*.53,
  flight:kernel.dot?.71:.72+rnd(i,2)*.48
}));

function popcorn(k,x,y,size,rot){
  k.layer({x,y,scale:size,rot},()=>{
    const c=k.ctx;
    c.lineJoin='round';
    c.beginPath();
    c.moveTo(-11,10);
    c.bezierCurveTo(-18,7,-19,-2,-13,-5);
    c.bezierCurveTo(-17,-14,-5,-20,1,-13);
    c.bezierCurveTo(7,-19,16,-13,14,-6);
    c.bezierCurveTo(22,-4,18,9,11,10);
    c.bezierCurveTo(7,17,-4,18,-11,10);
    c.closePath();
    k.ink(k.lin(0,-15,0,15,'#fffdf0','#ffe5a0','#eaa14c'),{stroke:INK,width:2});
    k.ellipse(-5,-7,5,3,'#ffffff');
    k.line([[-6,8],[-1,4],[5,5]],'#b35729',2);
  });
}

function poster(k){
  k.bg(k.lin(0,0,0,720,'#b52c3f','#70142b'));
  for(let x=-280;x<1500;x+=72)k.poly([[x,0],[x+32,0],[x+273,720],[x+241,720]],'#ffb2a821');
  k.rr(76,75,1128,567,50,'#440f206e');
  k.rr(69,65,1142,567,50,CREAM,{stroke:INK,width:5});
  k.rr(81,77,1118,543,40,k.rad(640,323,580,'#94223b','#691528',INK));
  k.rr(95,91,1090,515,30,null,{stroke:'#f6b65496',width:2});
  for(const x of [122,1158])for(const y of [119,576]){
    k.circle(x,y,6,GOLD);
    k.circle(x,y,2,INK);
  }
  k.text('FRESH FROM THE CHANNEL',640,135,{size:19,font:'DejaVu Sans Mono',fill:GOLD,tracking:4});
}

function curtainCall(k){
  const u=k.p(.22,.65,'out');
  k.layer({x:640,y:530+21*(1-u),alpha:u},()=>{
    k.rr(-230,-46,460,78,39,CREAM);
    k.rr(-221,-38,442,62,31,null,{stroke:'#af3345',width:2});
    k.text('COMING UP NEXT',0,6,{size:32,font:'DejaVu Sans',weight:800,fill:INK,tracking:2});
    for(const x of [-192,178])k.poly([[x,-17],[x+13,-7],[x,3]],'#af3345');
  });
}

function fallingLogo(k){
  for(const {x,y,i,dot,land,flight} of kernels){
    const u=k.p(land-flight,land,'linear');
    if(u<=0)continue;
    const drift=(rnd(i,6)-.5)*(dot?175:285);
    const settle=k.t-land;
    const hop=settle>0?-Math.abs(Math.sin(settle*24))*Math.max(0,1-settle*4)*10:0;
    const px=x+drift*(1-u)+Math.sin(Math.PI*u)*drift*.38;
    const py=mix(-35-rnd(i,4)*260,y,u*u)+hop;
    popcorn(k,px,py,(.89+rnd(i,3)*.17)*(1+(1-u)*.25),(rnd(i,1)-.5)*(34+265*(1-u)));
  }
  const shine=k.p(4.48,5.15,'linear');
  if(shine>0&&shine<1)k.layer({alpha:Math.sin(Math.PI*shine)},()=>{
    const x=kernels.find(kernel=>kernel.dot).x;
    k.star(x-21-shine*25,202-shine*12,12,CREAM,{points:4,inner:.3});
    k.star(x+22+shine*30,217+shine*8,9,GOLD,{points:4,inner:.3});
  });
}

export default defineFilm({
  id:'bumper-coming-up-next',
  title:'Coming Up Next',
  tagline:'Fresh from the channel.',
  format:'bumper',
  seconds:7,
  editorial:{mode:'fiction'},
  draw(k){
    poster(k);
    k.layer({clip:[96,153,1088,318]},()=>fallingLogo(k));
    curtainCall(k);
    k.text('FICTION · SYNTHETIC',42,682,{align:'left',size:20,tracking:2,stroke:'#11151e',width:5});
  },
  sound(s){
    s.music({
      bpm:144,chords:'F Dm Bb C F',beatsPerChord:3,
      drums:{wood:'X..x..x.x...',shaker:'..x...x...x.'},drumGain:.4,drumTo:4.2,
      parts:[
        {voice:'bass',mode:'fifth',pattern:'x...x...x...',octave:2,gain:.43,to:4.24},
        {voice:'uke',pattern:'..x...x.x...',octave:4,gain:.25,to:4.24}
      ],
      melody:[
        {voice:'marimba',notes:'F5:2 A5:2 C6:3 -:5 D5:2 F5:2 A5:3 -:5 Bb5:2 A5:2 F5:3 -:5 G5:2 E5:2 C5:5'},
        {voice:'bell',at:4.48,notes:'F5:2 C6:2 A5+F6:16',gain:.45}
      ]
    },{gain:.6,fadeOut:.35});
    for(const [i,t] of [.86,1.15,1.48,1.83,2.16,2.61,3.04,4.48].entries()){
      s.q('commercial_pop',t,{gain:i===7?.35:.22,pan:i===7?-.3:(i-3)*.16,rate:1+i*.08});
    }
    s.q('commercial_sparkle',4.52,{gain:.2,rate:.9});
  }
});
