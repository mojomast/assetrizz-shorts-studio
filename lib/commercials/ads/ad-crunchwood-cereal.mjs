import {defineAd} from '../kit.mjs';

const C={ink:'#35231f',berry:'#742e39',rose:'#edaa9a',paper:'#ffedcb',gold:'#ecab50',bark:'#914b32'};
const serif={font:'Bitstream Charter',weight:700};
const sans={font:'DejaVu Sans',weight:700};
const tagline='Breakfast with bite.';

function stock(k,fill){
  k.bg(fill);
  for(let i=0;i<430;i++){
    k.ellipse(k.rnd(i)*1280,k.rnd(i,1)*720,1+k.rnd(i,2)*2,.65,i%2?'#fff0ce33':'#35231f24');
  }
  k.rect(26,52,1228,620,null,{stroke:'#35231f50',width:2});
}

function chip(k,x,y,s,rot,seed=0){
  k.layer({x,y,scale:s,rot},()=>{
    const shape=[[-43,-24],[-23,-38],[18,-32],[42,-9],[31,33],[5,43],[-38,20]];
    k.poly(shape.map(([a,b])=>[a+4,b+7]),C.ink);
    k.poly(shape,k.lin(-42,-32,40,45,C.gold,C.bark),{stroke:C.ink,width:3});
    for(let j=0;j<4;j++){
      const q=(k.rnd(j,seed)-.5)*12;
      k.line([[-29+j*12,-24+j*3],[-33+j*15,q],[-15+j*13,28-j]],j%2?C.paper:C.berry,2.5,{alpha:.7});
    }
  });
}

function rings(k,x,y,s,rot){
  k.layer({x,y,scale:s,rot},()=>{
    k.poly([[-240,10],[-192,-68],[192,-68],[242,0],[212,91],[-208,91]],C.bark,{stroke:C.ink,width:5});
    for(let i=0;i<5;i++)k.line([[-207,35+i*10],[-50,57+i*4],[160,39+i*10]],C.ink,3,{alpha:.42});
    k.ellipse(0,0,240,88,C.gold,{stroke:C.ink,width:6});
    k.ellipse(0,-4,216,70,C.paper,{stroke:C.bark,width:4});
    for(let i=1;i<=7;i++)k.ellipse(-4-i,-4+i*.4,30*i,9*i,null,{stroke:i%2?C.bark:C.gold,width:i%3?2.5:5});
    k.line([[0,6],[29,11],[70,23],[105,51]],C.bark,3);
  });
}

function bowl(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(8,140,264,34,'#35231f38');
    const c=k.ctx;
    c.beginPath();c.moveTo(-251,0);c.bezierCurveTo(-220,170,220,170,251,0);c.closePath();
    k.ink(k.lin(0,0,0,130,C.berry,C.ink),{stroke:C.ink,width:5});
    c.beginPath();c.moveTo(-211,59);c.bezierCurveTo(-129,142,129,142,211,59);k.ink(null,{stroke:C.rose,width:4});
    k.ellipse(0,0,251,82,C.rose,{stroke:C.ink,width:5});
    k.ellipse(0,-1,228,65,C.paper,{stroke:C.berry,width:4});
    for(let i=0;i<19;i++)chip(k,(i%7-3)*57+(k.rnd(i)-.5)*26,-35+Math.floor(i/7)*27+k.rnd(i,1)*8,.36+k.rnd(i,2)*.24,k.rnd(i,3)*360,i);
    c.beginPath();c.ellipse(0,0,249,80,0,0,Math.PI);
    k.ink(null,{stroke:C.ink,width:5});
  });
}

function copy(k,text,x,y,start,size,fill,maxWidth,align='left'){
  k.kinetic(text,x,y,{...serif,size,fill,align,maxWidth,start,stagger:.075,dur:.34,style:'rise'});
}

function opener(k){
  stock(k,C.rose);
  k.circle(902,336,258,C.gold);
  for(let i=1;i<8;i++)k.circle(902,336,258+i*10,null,{stroke:'#742e3930',width:2});
  const drop=k.keys([[0,-38],[.5,-38],[.93,452,'in'],[1.12,416,'out'],[1.33,452,'in']]);
  const jiggle=k.keys([[.93,0],[1.01,12],[1.13,-7],[1.4,0]]);
  bowl(k,902,510+jiggle,1.12);
  rings(k,906,drop,1.03,-12+jiggle*.55);
  k.burst(905,474,.93,{color:C.paper,r0:130,r1:308,dur:.45});
  copy(k,'Oats too soft?',76,273,.03,111,C.ink,520);
}

function reveal(k){
  stock(k,C.paper);
  k.rect(26,52,605,620,C.gold);
  for(let i=0;i<9;i++)k.ellipse(320,362,72+i*29,53+i*26,null,{stroke:'#742e3935',width:2});
  const turn=k.tween(3,5.9,-19,12,'inOut');
  chip(k,322,356+9*k.wave(.7),4.3,turn,3);
  copy(k,'Artisanal bark.',690,279,3.17,108,C.berry,500);
  k.rect(693,436,448*k.p(3.35,3.94,'inOut'),5,C.berry);
  copy(k,'Flaked by hand.',690,514,3.95,50,C.ink,500);
}

function aged(k){
  stock(k,C.rose);
  const s=k.tween(6,8.9,1,1.18,'inOut');
  k.layer({x:920,y:401,scale:s,rot:-7},()=>{
    rings(k,0,0,1.04,0);
    for(let i=0;i<12;i++){
      const p=k.p(6.13+i*.105,6.4+i*.105,'out');
      k.arc(0,0,37+i*13,0,360*p,{stroke:i%2?C.berry:C.bark,width:2,alpha:p*.7});
    }
  });
  copy(k,'Aged 80 winters.',76,272,6.12,103,C.ink,540);
  copy(k,'Still fresh.',78,478,7.45,48,C.berry,480);
}

function carton(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(17,231,193,25,'#35231f44');
    k.poly([[-153,-219],[-94,-254],[164,-254],[153,-219]],C.rose,{stroke:C.ink,width:5});
    k.poly([[153,-219],[164,-254],[205,-224],[205,180],[153,222]],C.berry,{stroke:C.ink,width:5});
    k.rect(-153,-219,306,441,C.paper,{stroke:C.ink,width:5});
    k.rect(-138,-204,276,411,null,{stroke:C.berry,width:3});
    k.rect(-137,-169,274,72,C.berry);
    k.text('CRUNCHWOOD',0,-122,{...serif,fill:C.paper,size:31,max:245});
    k.circle(0,13,95,C.gold,{stroke:C.berry,width:3});
    rings(k,0,13,.33,-12);
    k.line([[-137,121],[137,121]],C.berry,3);
    k.text('ARTISANAL BARK',0,154,{...sans,fill:C.berry,size:22,tracking:1.25});
  });
}

function saw(k,x,y,s,rot){
  k.layer({x,y,scale:s,rot},()=>{
    const edge=Array.from({length:19},(_,i)=>[99-i*10,17+(i%2?12:0)]);
    k.poly([[-104,-17],[110,-22],[110,17],...edge,[-102,36]],k.lin(0,-24,0,36,'#fff5da','#b4a9a1'),{stroke:C.ink,width:4});
    k.line([[-87,-8],[97,-13]],'#fff5da',3);
    k.rr(95,-38,93,80,20,C.berry,{stroke:C.ink,width:5});
    k.rr(121,-16,47,35,11,C.gold,{stroke:C.ink,width:4});
    k.circle(109,3,4,C.paper);
  });
}

function end(k){
  stock(k,C.gold);
  for(let i=0;i<10;i++)k.ellipse(978,405,91+i*29,83+i*24,null,{stroke:'#742e3933',width:2});
  carton(k,k.tween(9,9.55,1350,1000,'back'),335,.99);
  bowl(k,847,557,.62);
  const settle=k.p(9.15,9.58,'back');
  k.layer({x:75,y:179,sx:settle,sy:1,alpha:settle},()=>{
    k.rr(0,0,567,140,5,C.berry,{stroke:C.ink,width:4});
    k.rect(11,10,545,120,null,{stroke:C.rose,width:2});
    k.text('CRUNCHWOOD',283,94,{...serif,size:77,fill:C.paper,max:515});
  });
  copy(k,tagline,77,399,9.7,57,C.ink,560);
  const u=k.p(11.65,12.18,'back');
  k.layer({alpha:u},()=>{
    k.rr(76,443,491,87,6,C.paper,{stroke:C.berry,width:3});
    k.text('Includes a tiny saw.',101,498,{...sans,size:33,fill:C.berry,align:'left'});
    saw(k,940+180*(1-u),614+64*(1-u),.88,-17+12*(1-u));
  });
  k.legal('May contain traces of a tree.',{y:699,fill:C.ink,size:19});
}

export default defineAd({
  id:'ad-crunchwood-cereal',title:'Crunchwood',tagline,seconds:15,editorial:{mode:'fiction'},
  draw(k){
    if(k.t<3)opener(k);
    else if(k.t<6)reveal(k);
    else if(k.t<9)aged(k);
    else end(k);
    k.wipe(3,{type:'bars',colors:[C.berry,C.gold],dur:.42});
    k.wipe(6,{type:'slide',color:C.berry,dur:.35});
    k.wipe(9,{type:'bars',colors:[C.paper,C.berry],dur:.42});
  },
  sound(s){
    s.music({bpm:120,swing:.16,chords:'Dm Gm A7 Dm',drums:{wood:'x..x..x.....x...',shaker:'..x...x...x...x.'},
      parts:[{voice:'bass',mode:'fifth',octave:2,pattern:'x.......x.......',length:5,gain:.45}],
      melody:[{voice:'marimba',notes:'D5:3 F5:3 A4:2 D5:5 -:3 Bb4:3 D5:3 G5:4 F5:6 A4:3 C#5:3 E5:4 D5:6',loop:true}]},
    {to:11.6,gain:.55,fadeOut:.12});
    s.music({bpm:120,chords:'Dm',melody:[{voice:'pluck',notes:'A4:3 F5:2 E5:3 D5:14'},{voice:'pad',notes:'-:8 D3+A3+F4:17',gain:.34}]},
    {from:11.83,to:15,gain:.53,fadeOut:.38});
    s.q('impact_thud',.93,{gain:.44,rate:.8});
    s.q('plate_clink',1.02,{gain:.26});
    s.q('paper_rustle',2.85,{gain:.25,rate:1.8});
    s.q('clipboard_clack',6.05,{gain:.29});
    s.q('carton_thump',9.44,{gain:.3});
    s.q('chair_scrape',11.62,{gain:.24,rate:1.65,to:11.91});
  }
});
