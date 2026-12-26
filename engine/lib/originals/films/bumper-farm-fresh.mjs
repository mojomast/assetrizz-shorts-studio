import {defineFilm} from '../cine.mjs';
import {farm} from './field-notes-mara-reed-art.mjs';

const ink='#2b3829', cream='#fff0c5', seconds=8;
const edge={stroke:ink,width:4};

function landscape(k){
  k.layer({sy:.58},()=>farm(k,'field',0,k.tween(0,4.4,-2.5,6,'linear'),0));
  k.line([[911,258],[912,200]],'#65543b',10);
  k.ellipse(916,229,23,37,'#4e6742');
  k.ellipse(900,215,15,22,'#687d49');
  k.ellipse(924,219,15,24,'#5b7144');
  k.ellipse(902,201,13,12,'#7a8a50');
  k.poly([[0,251],[1280,270],[1280,720],[0,720]],k.lin(0,250,0,720,'#78854d','#637341','#3e5437'));
  k.line([[0,250],[1280,269]],'#d8bc76',4);
  for(let i=0;i<25;i++){
    const top=46+i*51,bot=600+(top-600)*2;
    k.poly([[top,252+i*.77],[top+15,252+i*.77],[bot+42,720],[bot,720]],i%2?'#9da25645':'#2d503945');
    k.line([[top,254+i*.77],[bot,720]],'#c7b95d50',2);
  }
  for(let i=0;i<230;i++){
    const x=k.rnd(i,81)*1280,y=279+k.rnd(i,24)*441;
    k.line([[x-2,y],[x+2,y-4-k.rnd(i,50)*3]],i%2?'#d2c979':'#344c2f',1.7,{alpha:.38});
  }
}

function ploughedLogo(k,end){
  if(end<190)return;
  const c=k.ctx,y=491,opts={size:234,font:'Inter',weight:900,italic:true,tracking:-10,max:846};
  const soil=c.createLinearGradient(0,-175,0,8);
  for(let i=0;i<24;i++){
    const a=i/24,b=(i+1)/24;
    soil.addColorStop(a,i%2?'#e1a96a':'#f3c987');
    soil.addColorStop(a+.69/24,i%2?'#daa260':'#efbd7d');
    soil.addColorStop(b,'#ae7548');
  }
  k.layer({clip:[0,280,end,250]},()=>{
    k.text('RizzTV',637,y+3,{...opts,fill:'#513e2c',stroke:'#51482a',width:8,quiet:true});
    k.text('RizzTV',637,y,{...opts,fill:soil,stroke:'#987045',width:3});
    k.line([[244,519],[992,519],[1013,504]],'#473d2a',11);
    k.line([[244,515],[992,515],[1013,500]],'#e7b579',5);
  });
}

function tractor(k,x){
  const y=545+x*.029+Math.sin(k.t*24)*1.6;
  const dust=1-k.p(5.4,6.8);
  for(let i=0;i<28;i++){
    const u=(i/28+k.t*.93)%1;
    const dx=-(k.rnd(i,59)*110+49)*u-48,dy=-24-k.rnd(i,71)*189;
    k.ellipse(x+dx,y+dy-u*17,4+u*15,2+u*7,'#dfbb7f',{alpha:dust*(1-u)*.42});
  }
  k.layer({x,y},()=>{
    k.ellipse(-40,-4,109,11,'#303e2a',{alpha:.35});
    k.line([[-44,-23],[-85,-52],[-29,-222]],'#303a29',10);
    k.line([[-44,-26],[-85,-52],[-29,-222]],'#e5bb6a',4);
    for(let i=0;i<5;i++){
      const cx=-79+i*12,cy=-66-i*36;
      k.poly([[cx+12,cy-10],[cx-20,cy-4],[cx-29,cy+8],[cx+5,cy+7]],'#8d5333',edge);
      k.line([[cx-24,cy+4],[cx+8,cy-7]],'#f0c179',3);
    }
    k.rr(-50,-65,128,47,11,'#d99542',edge);
    k.rr(-18,-73,91,22,9,'#ecc770',edge);
    k.rr(-54,-107,60,74,9,'#547760',edge);
    k.poly([[-46,-99],[-6,-99],[-2,-69],[-46,-67]],k.lin(-46,-103,0,-69,'#c8e0c6','#81a89c'),edge);
    k.line([[-47,-103],[0,-103]],cream,3);
    k.line([[52,-73],[52,-101],[62,-105]],ink,5);
    k.rect(64,-65,11,8,cream);
    for(const [cx,r] of [[-36,32],[56,21]]){
      k.circle(cx,-r,r,'#27372f',{stroke:'#18281e',width:3});
      for(let i=0;i<9;i++){
        const a=i*40+k.t*170;
        k.arc(cx,-r,r-3,a,a+14,{stroke:'#57604a',width:4});
      }
      k.circle(cx,-r,r*.60,'#a59f72',edge);
      k.circle(cx,-r,r*.31,'#d49b54',edge);
    }
  });
}

function fieldStamp(k){
  k.rr(62,64,304,106,8,'#f8e9c4',{stroke:'#876b43',width:2});
  k.line([[80,132],[345,132]],'#9a8258',1);
  k.text('FIELD NOTES',82,119,{align:'left',size:40,font:'Lora',weight:700,fill:ink});
  k.text('FROM THE NORTH FIELD',83,155,{align:'left',size:18,small:true,font:'DejaVu Sans Mono',tracking:1.2,fill:'#514b38'});
  k.text('FICTION · SYNTHETIC',66,666,{align:'left',size:18,small:true,tracking:2,fill:cream});
}

export default defineFilm({
  id:'bumper-farm-fresh',title:'Farm Fresh',tagline:'Freshly turned television.',
  format:'bumper',seconds,editorial:{mode:'fiction'},
  draw(k){
    landscape(k);
    const x=k.tween(0,6.8,115,1400,'linear');
    ploughedLogo(k,x-84);
    tractor(k,x);
    fieldStamp(k);
    k.text('FRESHLY TURNED TELEVISION',639,614,{size:25,font:'DejaVu Sans Mono',tracking:3,fill:cream,
      stroke:'#3d4e34',width:5,alpha:k.p(5.65,6.15)});
  },
  sound(s){
    s.music({bpm:140,chords:'G6 C Em7 D G6',beatsPerChord:4,swing:.15,
      drums:{wood:'....x.......x...',shaker:'..x...x...x...x.'},drumGain:.24,drumTo:6.5,
      parts:[
        {voice:'uke',pattern:'x...x.x.x...x.x.',octave:3,gain:.44,to:6.8},
        {voice:'bass',mode:'fifth',pattern:'x.......x.......',octave:2,length:5,gain:.27,to:6.8}
      ],
      melody:[
        {voice:'pluck',notes:'G4:2 B4:2 D5:3 -:1 E5:2 D5:2 B4:4 C5:2 E5:2 G5:3 -:1 E5:4 C5:4',gain:.64},
        {voice:'whistle',at:4.52,notes:'D5:2 E5:2 G5:4 E5:2 D5:4 B4:4 G4:12',gain:.34},
        {voice:'uke',at:6.86,notes:'G3+B3+D4+E4:10',gain:.72}
      ]},{to:seconds,gain:.68,fadeOut:.17});
    s.q('truck_rev',.06,{gain:.29,pan:-.38,rate:1.2});
    s.q('truck_rev',2.72,{gain:.24,pan:.16,rate:1.05,to:5.85});
    for(const [at,pan] of [[.8,-.48],[1.6,-.29],[2.65,0],[3.6,.17],[4.65,.39]])s.q('footstep_gravel',at,{gain:.21,pan,rate:.72});
    s.q('gameshow_timer',3.04,{gain:.12,pan:.48,rate:1.27});
  }
});
