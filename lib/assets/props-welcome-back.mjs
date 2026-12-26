// Props copied from lib/originals/films/welcome-back.mjs (harvest: do not edit the original).
import {rnd} from '../originals/cine.mjs';

function earth(k,x,y,r){
  k.circle(x,y,r*1.08,k.rad(x,y,r*1.08,[0,'#6fc3f000'],[.9,'#8fd8ff66'],[1,'#8fd8ff00']));
  k.circle(x,y,r,k.rad(x-r*.3,y-r*.4,r*1.5,'#7cc7ee','#2f7fb8','#0d3357'));
  k.layer({x,y,clip:c=>c.arc(0,0,r,0,Math.PI*2)},()=>{for(let i=0;i<7;i++){const a=((rnd(i,1)+k.t*.015)%1)*2.6-1.3;k.ellipse(a*r,(rnd(i,2)-.5)*1.5*r,r*(.12+rnd(i,3)*.2),r*(.08+rnd(i,4)*.1),'#5fa866')}});
}
export {earth};
