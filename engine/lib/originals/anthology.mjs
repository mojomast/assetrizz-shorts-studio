// A set of three 30-second pieces sharing one visual technique, packaged as one Original.
import {defineFilm,clamp,ease} from './cine.mjs';
export const SEGMENT=30;
// Progress of local time u between a and b, eased.
export const prog=(u,a,b,e='out')=>(ease[e]??(x=>x))(clamp((u-a)/(b-a)));
// A free path: build with the raw canvas, then fill and/or stroke.
export function shape(k,build,fill,o){const c=k.ctx;c.beginPath();build(c);k.ink(fill,o)}

export function anthology({id,title,tagline,segments,card,captionStyle,finish}){
  const lines=segments.flatMap((s,i)=>s.lines.map(([from,to,text])=>({from:i*SEGMENT+from,to:i*SEGMENT+to,who:null,text})));
  const film=defineFilm({id,title,tagline,seconds:segments.length*SEGMENT,lines,
    draw(k){
      const i=Math.min(segments.length-1,Math.floor(k.t/SEGMENT)),u=k.t-i*SEGMENT;
      segments[i].draw(k,u);
      if(u<2.8)card(k,segments[i].title,i,u);
      finish?.(k,u,i);
      if(captionStyle)k.captionStyle=captionStyle;
    },
    sound(s){segments.forEach((seg,i)=>seg.sound(s,i*SEGMENT))}
  });
  return {...film,segments:segments.map(s=>s.title)};
}
