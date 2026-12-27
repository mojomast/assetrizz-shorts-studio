import {brush} from '../../originals/films/last-fry-art.mjs';
import {moon,chick,nest,saturn,glitter} from '../../originals/films/the-moon-job-art.mjs';
const episode='the-moon-job';
const source='lib/originals/films/the-moon-job-art.mjs';
function part(kind,key,name,description,size,paint){
  return {id:`${kind}.${episode}-${key}`,kind,episode,source,name,description,size,tags:['moon job','space','cel',key],
    draw(k,opts={}){paint(brush(k.ctx),k.t,opts)}};
}
export default [
  part('prop','moon','Hatching moon','Cel-shaded moon with craters. fracture and open: 0–1; spin in radians.',[206,206],(b,t,o)=>moon(b,0,-104,100,o)),
  part('creature','gosling','Lunar gosling','Blinking, glowing gosling. eyes:false for sleep, open:0–1 for beak.',[290,245],(b,t,o)=>chick(b,t,0,-75,1,o)),
  part('prop','nest','Orbital nest','Woven nest, suitable for a very large egg.',[650,165],b=>nest(b,0,-16,1)),
  part('prop','saturn','Ringed planet','Amber gas giant with a striped atmosphere.',[408,222],(b,t)=>saturn(b,t,0,-112,100)),
  {id:'shot.the-moon-job-glitter',kind:'shot',episode,source,name:'Moonlight dust',description:'Animated sparkles. x, y, w, h, count.',tags:['sparkles','space','moon job'],
    run(k,{x=640,y=360,w=920,h=480,count=47}={}){glitter(brush(k.ctx),k.t,x,y,w,h,count)}}
];
