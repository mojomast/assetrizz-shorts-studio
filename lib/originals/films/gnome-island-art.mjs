// Reality-dating-show dressing for GNOME ISLAND.
import {rnd,TAU,clamp} from '../cine.mjs';
export const INK='#2a1030',PINK='#ff3d93',AQUA='#2fe6d6',CREAM='#fff4e6',GOLD='#ffd15c';

// A stone birdbath, origin at the foot; the bowl rim sits about y-190. splash 0..1.
export function birdbath(k,x,y,s=1,{glow=0,splash=0,front=false}={}){
  k.layer({x,y,scale:s},()=>{
    const stone=k.lin(-120,0,120,0,'#9d93a8','#f1eaf2','#8d829a');
    if(!front){
      if(glow)k.circle(0,-190,230,k.rad(0,-190,230,`rgba(255,235,170,${.75*glow})`,'rgba(255,235,170,0)'));
      k.ellipse(0,0,100,16,'#00000040');
      k.poly([[-62,0],[62,0],[44,-30],[-44,-30]],stone,{stroke:INK,width:4});
      k.poly([[-30,-30],[30,-30],[18,-90],[28,-150],[-28,-150],[-18,-90]],stone,{stroke:INK,width:4});
      k.ellipse(0,-190,135,30,'#b9afc4',{stroke:INK,width:4});
      k.ellipse(0,-190,114,20,k.lin(0,-210,0,-170,'#9ff6ee','#2a9fc4'));
      for(let i=0;i<3;i++){const u=(k.t*.5+i/3)%1;k.ellipse(-20+i*22,-190,8+u*70,2+u*13,null,{stroke:'#ffffff',width:2,alpha:1-u})}
    }
    // front lip of the bowl, so a bather can stand inside it
    const c=k.ctx;c.beginPath();c.ellipse(0,-190,135,30,0,0,Math.PI);c.bezierCurveTo(-118,-148,-50,-140,0,-140);c.bezierCurveTo(50,-140,118,-148,135,-190);c.closePath();k.ink(stone,{stroke:INK,width:4});
    for(let i=0;i<5;i++){const u=(k.t*.9+i*.21)%1;k.star(-90+i*45,-196-Math.sin(u*Math.PI)*8,9*Math.sin(u*Math.PI),'#ffffff',{points:4,inner:.25})}
    if(splash>0&&splash<1)for(let i=0;i<34;i++){const a=-Math.PI*(.1+.8*rnd(i,3)),v=150+rnd(i,4)*330;k.circle(Math.cos(a)*v*splash,-195+Math.sin(a)*v*splash+360*splash*splash,(4+rnd(i,5)*9)*(1-splash*.6),'#c8fbff',{stroke:'#2a9fc4',width:2})}
  });
}
// A gnome's white beard, worn by a studio actor: draw after the actor with the same x,y,scale.
export function gnomeBeard(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    const c=k.ctx;c.beginPath();c.moveTo(-24,-342);c.bezierCurveTo(-40,-300,-14,-276,0,-258);c.bezierCurveTo(14,-276,40,-300,24,-342);c.bezierCurveTo(12,-326,-12,-326,-24,-342);c.closePath();k.ink('#ffffff',{stroke:INK,width:1.6});
    for(const q of [-12,0,12])k.line([[q,-316],[q*.6,-290]],'#cfd6e4',1.4);
    k.poly([[0,-336],[-9,-340],[-22,-335],[-10,-330],[0,-333],[10,-330],[22,-335],[9,-340]],'#f4f6fb',{stroke:INK,width:1});
  });
}
// The confessional: hot pink bokeh garden with a ring light and fairy lights behind the sitter.
export function booth(k,{hue=PINK,x=640,y=300}={}){
  k.bg(k.lin(0,0,0,720,'#3a1357',hue,'#ff9a6b'));
  for(let i=0;i<46;i++){const px=rnd(i,21)*1360-40,py=rnd(i,22)*760-20,r=14+rnd(i,23)*46;k.circle(px,py+Math.sin(k.t+i)*6,r,[AQUA,GOLD,'#ffffff','#7dff8a'][i%4],{alpha:.08+rnd(i,24)*.13})}
  for(let i=0;i<9;i++){const px=i*170-60;for(let j=0;j<7;j++)k.circle(px+Math.sin(i*3+j)*40,640-j*22+rnd(i*9,j)*30,46-j*3,j%2?'#1f7a5c':'#155c4a',{alpha:.9})}
  k.circle(x,y,285,null,{stroke:'#ffffff',width:40,alpha:.16});k.circle(x,y,285,null,{stroke:'#fff7ea',width:15});
  for(let i=0;i<26;i++){const px=i*52,py=46+Math.sin(i*.9)*18;k.circle(px,py,7,GOLD,{alpha:.6+.4*Math.sin(k.t*3+i)})}
}
// Glossy name strap.
export function chyron(k,name,fact,from,{x=70,y=500,side=1}={}){
  if(k.t<from)return;const u=k.ease.expoOut(clamp((k.t-from)/.4));
  k.layer({x:x-(1-u)*700*side,y},()=>{
    const w=Math.max(k.measure(name,{size:46,font:'Anton',weight:400}),k.measure(fact,{size:24}))+60;
    k.poly([[0,-52],[w,-52],[w-24,8],[-24,8]],PINK,{stroke:'#ffffff',width:4});
    k.text(name,18,-8,{size:46,font:'Anton',weight:400,fill:'#ffffff',align:'left'});
    k.poly([[-28,14],[w-30,14],[w-46,52],[-44,52]],'#ffffff');
    k.text(fact,0,42,{size:24,fill:INK,align:'left'});
  });
}
export function heartPath(c,x,y,r){c.moveTo(x,y+r*.9);c.bezierCurveTo(x-r*1.6,y-r*.1,x-r*.8,y-r*1.25,x,y-r*.45);c.bezierCurveTo(x+r*.8,y-r*1.25,x+r*1.6,y-r*.1,x,y+r*.9);c.closePath()}
export function heart(k,x,y,r,fill,o){const c=k.ctx;c.beginPath();heartPath(c,x,y,r);k.ink(fill,o)}
// Heart-shaped iris transition centred on time `at`.
export function heartWipe(k,at,{dur=.7,color=PINK,x=640,y=340}={}){
  const u=(k.t-at)/dur+.5;if(u<=0||u>=1)return;const r=1500*Math.pow(Math.abs(u*2-1),1.6),c=k.ctx;
  c.save();c.beginPath();c.rect(-10,-10,1300,740);if(r>1)heartPath(c,x,y,r);c.fillStyle=color;c.fill('evenodd');c.restore();
  if(r>1)heart(k,x,y,r,null,{stroke:'#ffffff',width:12});
}
// A single eligible earthworm, origin at its middle.
export function worm(k,x,y,s=1){
  k.layer({x,y,scale:s},()=>{
    const pts=Array.from({length:13},(_,i)=>[-60+i*10,Math.sin(i*.8+k.t*7)*11]);
    k.line(pts,INK,24);k.line(pts,'#f48fa0',18);for(let i=2;i<12;i+=2)k.line([[pts[i][0],pts[i][1]-8],[pts[i][0],pts[i][1]+8]],'#d86a80',2);
    const [hx,hy]=pts[12];for(const q of [-4,5]){k.circle(hx+q,hy-7,4,'#ffffff',{stroke:INK,width:1.5});k.circle(hx+q+1,hy-7,1.8,INK)}
  });
}
