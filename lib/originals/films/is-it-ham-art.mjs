// Art for IS IT HAM?: ham cross-sections, the ceremonial knife, the slice-open gag, podiums and marquee lettering.
import {W,H,TAU,clamp,mix,rnd,ease} from '../cine.mjs';
import {place} from '../../assets/index.mjs';

// A marbled ham cut face (ellipse) with fat rim and bone, centred at x,y.
export function hamFace(k,x,y,rx,ry){
  k.ellipse(x,y,rx,ry,'#f3d9c4',{stroke:'#7a2a30',width:5});
  k.ellipse(x,y,rx*.86,ry*.9,k.rad(x,y,Math.max(rx,ry),'#f59a9c','#d9566a'));
  k.layer({x,y,clip:c=>c.ellipse(0,0,rx*.84,ry*.88,0,0,TAU)},()=>{
    for(let i=0;i<9;i++){const a=rnd(i,4)*TAU,d=.25+rnd(i,5)*.6,px=Math.cos(a)*rx*d,py=Math.sin(a)*ry*d;k.ellipse(px,py,rx*(.08+rnd(i,6)*.16),ry*.025,'#f8cfc9')}
    k.ellipse(rx*.1,ry*.08,rx*.22,ry*.14,'#f6ead6',{stroke:'#c9a48c',width:4});k.ellipse(rx*.1,ry*.08,rx*.09,ry*.055,'#b98b76');
  });
}
// The not-ham cut face: dull grey insides with a spring and two cogs.
export function plainFace(k,x,y,rx,ry){
  k.ellipse(x,y,rx,ry,'#9aa4ad',{stroke:'#38424c',width:5});k.ellipse(x,y,rx*.8,ry*.86,'#c7ced4');
  k.line(Array.from({length:9},(_,i)=>[x+(i%2?1:-1)*rx*.4,y-ry*.55+i*ry*.08]),'#55616c',5);
  for(const [dy,r] of [[.3,.34],[.55,.22]])k.star(x,y+ry*dy,rx*r*1.5,'#6c7884',{points:8,inner:.72,rot:k.t*40});
}
// Gleaming ceremonial carving knife; tip at x,y, blade pointing down.
export function knife(k,x,y,{scale=1,rot=0}={}){
  k.layer({x,y,scale,rot},()=>{
    k.poly([[0,0],[-6,-40],[-34,-330],[34,-330],[30,-60]],k.lin(-34,0,34,0,'#8d99a8','#ffffff','#b7c2cf'),{stroke:'#323c48',width:4});
    k.rr(-52,-350,104,28,10,'#f2c14e',{stroke:'#6b4a10',width:4});k.rr(-26,-500,52,154,20,'#4a1630',{stroke:'#1c0812',width:4});
    for(let i=0;i<3;i++)k.circle(0,-470+i*46,7,'#f2c14e');
    const s=(k.t*.9)%1;k.star(8,-300+s*240,26*Math.sin(s*Math.PI),'#fff',{points:4,inner:.15});
  });
}
// Item {draw(k), w, h} at x,y (bottom centre), sliced by a knife. u 0..1: knife falls (0-.3), halves part (.3-1).
// inside: 'ham' | 'plain' | a draw function for something hidden between the halves.
export function sliced(k,item,x,y,u,{inside='ham',scale=1,showKnife=true}={}){
  const {w,h}=item,o=ease.out(clamp((u-.3)/.45)),b=ease.back(clamp((u-.3)/.55));
  k.layer({x,y,scale},()=>{
    k.ellipse(0,4,w*.5+o*90,16,'#00000055');
    if(u<.3)item.draw(k);
    else{
      if(typeof inside==='function')k.layer({scale:mix(.4,1,b)},()=>inside(k));
      for(const d of [-1,1]){
        const gap=typeof inside==='function'?w*.42:w*.13;
        k.layer({x:d*gap*b,y:0,rot:d*(typeof inside==='function'?16:7)*o},()=>{
          k.layer({clip:[d<0?-w-200:0,-h-200,w+200,h+260]},()=>item.draw(k));
          (inside==='plain'?plainFace:hamFace)(k,0,-h*.48,Math.min(w*.17,h*.2)*o,h*.42);
        });
      }
    }
    if(showKnife&&u<.75){const fall=ease.in(clamp(u/.3)),lift=ease.in(clamp((u-.4)/.35));knife(k,0,mix(-h-90,6,fall)-lift*900,{scale:.85})}
  });
  if(u>=.3&&u<.55)k.rect(x-3,0,6,y,'#ffffff',{alpha:(.55-u)*3});
}
// Glittering game-show podium with a score window.
export function podium(k,x,y,label,score,color='#e0338a'){
  k.layer({x,y},()=>{
    k.poly([[-130,0],[130,0],[110,190],[-110,190]],k.lin(-130,0,130,0,'#3a1056',color,'#3a1056'),{stroke:'#ffd86a',width:6});
    k.rr(-142,-18,284,26,10,'#ffd86a',{stroke:'#8a5a10',width:3});
    for(let i=0;i<9;i++)k.circle(-112+i*28,-5,6,(Math.floor(k.t*4)+i)%3?'#fff3c0':'#fff');
    k.text(label,0,50,{size:30,font:'Anton',weight:400,fill:'#fff',quiet:true});
    k.rr(-52,66,104,58,8,'#120418',{stroke:'#ffd86a',width:3});k.text(String(score),0,111,{size:44,font:'Anton',weight:400,fill:'#7dffb0',quiet:true});
  });
}
// Twinkling four-point glints scattered over a region.
export function glitter(k,{n=26,x=0,y=0,w=W,h=420,color='#fff6cf',size=16}={}){
  for(let i=0;i<n;i++){const a=(k.t*(.5+rnd(i,3)*.5)+rnd(i,4))%1;k.star(x+rnd(i,1)*w,y+rnd(i,2)*h,size*Math.sin(a*Math.PI)**3,color,{points:4,inner:.14})}
}
// Gold marquee lettering with a dark drop and chasing bulbs round it.
export function marqueeTitle(k,x,y,{size=190,text='IS IT HAM?',scale=1,bulbs=true}={}){
  k.layer({x,y,scale},()=>{
    const o={size,font:'Anton',weight:400},w=k.measure(text,o)+90,h=size*1.3;
    if(bulbs){k.rr(-w/2,-h*.7,w,h,36,'#4b0d3d',{stroke:'#ffd86a',width:10});
      const n=40,per=2*(w+h);for(let i=0;i<n;i++){let d=i/n*per,px,py;if(d<w){px=d;py=0}else if(d<w+h){px=w;py=d-w}else if(d<2*w+h){px=2*w+h-d;py=h}else{px=0;py=per-d}k.circle(px-w/2,py-h*.7,9,(i+Math.floor(k.t*3))%3?'#ffcf5a':'#ffffff')}}
    k.text(text,8,size*.22+10,{...o,fill:'#2a0522',quiet:true});
    k.text(text,0,size*.22,{...o,fill:k.lin(0,-size*.6,0,size*.25,'#fff8d0','#ffcf3f','#e0831a'),stroke:'#6a1a10',width:6});
  });
}
// Rubber-stamp verdict that slams on at time `at`.
export function stamp(k,text,x,y,at,{color='#ff3b5c',size=96,rot=-10}={}){
  if(k.t<at)return;const q=clamp((k.t-at)/.22),w=k.measure(text,{size,font:'Anton',weight:400})+60;
  k.layer({x,y,rot,scale:mix(2.6,1,ease.expoOut(q)),alpha:q},()=>{k.rr(-w/2,-size*.75,w,size*1.3,18,'#fff',{stroke:color,width:12});k.text(text,0,size*.32,{size,font:'Anton',weight:400,fill:color})});
}
// The things Matthew owns, each {draw, w, h} with origin at its bottom centre.
const prop=(id,scale,w,h,dx=0,dy=0)=>({w,h,draw:k=>place(k,'prop.'+id,dx,dy,{scale})});
export const items={
  toaster:prop('smart-toaster',.62,360,236,-13,-21),
  chair:prop('swivel-chair',1.15,210,308),
  mug:prop('goose-mug',3.4,300,240,-20,-26),
  gnome:prop('garden-gnome',2.6,140,306),
  house:prop('cottage',.82,420,320,0,-9),
  ham:prop('roast-ham',1.7,340,300,-10,0)
};
