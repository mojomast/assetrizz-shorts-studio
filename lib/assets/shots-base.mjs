// Shared helpers for the shot assets.
import {TAU,clamp,mix,rnd,ease} from '../originals/cine.mjs';
export {TAU,clamp,mix,rnd,ease};
export const shot=(slug,name,description,tags,source,run,preview)=>({id:'shot.'+slug,kind:'shot',name,description,tags,source,run,...(preview!=null?{preview}:{})});
// Stand-in scene used when a callback is not supplied.
export const demo=(hue,label='')=>k=>{
  k.rect(-200,-200,1680,1120,k.lin(0,0,0,720,`hsl(${hue},55%,62%)`,`hsl(${hue},55%,28%)`));
  k.ellipse(640,900,900,380,`hsl(${hue},40%,22%)`);
  k.circle(640,330,120,`hsl(${(hue+40)%360},80%,75%)`,{stroke:'#1b2229',width:8});
  for(const x of [600,680])k.circle(x,310,14,'#1b2229');
  k.arc(640,340,56,120,240,{stroke:'#1b2229',width:10});
  if(label)k.text(label,640,620,{size:64,font:'Anton',weight:400,fill:'#ffffff',quiet:true});
};
// Run fn (a full-frame 1280x720 drawing) scaled into a box.
export const inBox=(k,x,y,w,h,fn,radius=0)=>k.layer({clip:[x,y,w,h,radius]},()=>k.layer({x:x+w/2,y:y+h/2,scale:Math.max(w/1280,h/720)},()=>k.layer({x:-640,y:-360},()=>fn(k))));
