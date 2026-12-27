// Reusable lunar props. Origin is the centre except for saturn and the nest.
import {brush,rand,clamp} from './last-fry-art.mjs';
const midnight='#10102c',ivory='#fffbe6',peach='#ffad5a',honey='#ffd455';
export const rad=Math.PI*2;
export function glint(b,x,y,size,col=ivory){b.layer(x,y,0,size,()=>b.poly([0,-1,.13,-.13,.74,0,.13,.13,0,1,-.13,.13,-.74,0,-.13,-.13],col))}
export function glitter(b,t,x,y,w,h,n=24){
 for(let i=0;i<n;i++)glint(b,x+(rand(i+422)-.5)*w,y+(rand(i)-.5)*h+9*Math.cos(i+t*1.3),Math.max(.1,5+7*Math.sin(3*t+i)),i%4?honey:ivory);
}
export function moon(b,x,y,r,{fracture=0,open=0,dim=false,spin=0}={}){
 const {layer:A,oval:E,line:L,poly:P,c,glow}=b;
 A(x,y,spin,r/100,()=>{
  if(!dim)glow(0,0,220,'#ffc45c9e');
  const jag=[-103,5,-69,-13,-53,6,-32,-16,-1,13,14,-13,46,7,72,-12,103,3];
  function shell(half){
   c.save();c.beginPath();c.moveTo(-117,half*145);for(let j=0;j<jag.length;j+=2)c.lineTo(jag[j],jag[j+1]);c.lineTo(117,half*145);c.closePath();c.clip();
   const g=c.createRadialGradient(-41,-52,4,-21,-24,137);g.addColorStop(0,'#fffcde');g.addColorStop(.63,'#ffe776');g.addColorStop(.94,'#ffa440');g.addColorStop(1,'#db5b31');
   E(0,0,98,98,dim?'#343155':g,dim?'#a9a7da':ivory,3);
   E(0,0,93,93,null,'#fff4a58c',2);
   for(const [X,Y,rx,ry] of [[-57,-40,18,24],[-37,-67,8,7],[-7,-48,5,6],[40,39,24,20],[12,59,10,9],[40,67,4,3],[67,-35,8,16],[-55,32,9,10],[-38,43,4,4]]){
    E(X,Y+1.8,rx,ry,'#fff8b888');E(X,Y,rx,ry,'#b65e2b42');E(X+1,Y+1,rx-2,ry-2,'#efa2365c');
   }
   for(let i=0;i<63;i++){const a=rand(i)*rad,d=rand(i+111)*88;E(Math.cos(a)*d,Math.sin(a)*d,1,1,'#b4542935')}
   if(open)L(jag,ivory,5);c.restore();
  }
  if(open){A(-open*127,-open*209,-open*.8,1,()=>shell(-1));A(0,open*21,0,1,()=>shell(1))}
  else{shell(-1);shell(1);if(fracture){const jagged=jag.slice(0,Math.max(4,2*Math.ceil(fracture*9)));L(jagged,midnight,4);L(jagged,ivory,1.5);glint(b,jagged.at(-2),jagged.at(-1),8)}}
 });
}
export function chick(b,t,x,y,s,{open=0,eyes=true}={}){
 const {layer:A,glow,poly:P,oval:E,line:L,c}=b;
 A(x,y,Math.sin(t*4)*.055,s,()=>{
   glow(0,-32,215,'#ffc731ba');E(-14,4,91,68,honey,midnight,5);P([-67,-30,-133,-43,-94,1],honey,midnight,5);
   E(27,-57,70,70,'#ffed89',midnight,5);E(25,-73,60,49,'#fff8b874');
   P([1,-111,-23,-151,13,-135,24,-159,39,-131,59,-136,48,-118],honey,midnight,4);
   const a=9+open*12;P([77,-49,141,-34,84,-27+a],peach,midnight,4);P([78,-53,127,-55,145,-33,78,-35],peach,midnight,4);
   if(eyes&&t%2.9>.14){E(47,-65,14,18,midnight);E(51,-72,5,6,ivory);E(43,-59,3,3,'#8ae7ec')}
   else L([34,-65,45,-60,60,-66],midnight,5);
   E(23,-44,14,6,'#ff9f4f');
   A(-26,-14,.22*Math.sin(t*10),1,()=>{P([31,6,18,32,-18,43,-65,32,-78,2,-44,14,-40,-3,-18,7,-16,-12], '#ffbd31',midnight,4);L([-57,21,-38,26,-12,23],ivory,3)});
   for(let i=0;i<5;i++)glint(b, Math.cos(i*1.25+t*.32)*119,Math.sin(i*1.25+t*.32)*112-47,11+4*Math.cos(t*4+i));
 });
}
export function nest(b,x,y,s){
 b.layer(x,y,-.07,s,()=>{b.oval(0,-43,282,67,'#6e3650',midnight,6);b.oval(0,-47,250,40,'#2f163a');
  for(let j=0;j<39;j++){const a=rand(j+61)*3.2,X=Math.cos(a)*233,Y=-44+Math.sin(a)*41;
   b.layer(X,Y,(rand(j+10)-.5)*.57,1,()=>b.poly([-72,-6,9,-11,88,-29,45,-5,-8,5,-56,5],['#f97924','#dd462c','#ffa43a','#ffe886'][j%4],midnight,2.5));
  }
 });
}
export function saturn(b,t,x,y,r){
 const {layer:A,oval:E,c,rect:R}=b;
 A(x,y,-.25,r/100,()=>{
  for(const pass of [0,1]){
   if(pass===1){
    E(0,0,100,100,b.grad(-100,200,'#ffefbf','#d98b71','#584381'),ivory,2);c.save();c.beginPath();c.arc(0,0,99,0,rad);c.clip();
    for(let i=0;i<17;i++)R(-102,rand(i)*164-82,204,rand(i+22)*7+1,i%2?'#ffeb916e':'#a2425061');c.restore();
   }
   c.save();c.beginPath();c.rect(-235,pass?0:-120,470,120);c.clip();for(let i=0;i<8;i++)E(0,0,120+i*10,26+i*1.8,null,i%3?'#ffba6d':'#ffe8b1',i%3?2:4);c.restore();
  }
 });
}
export function logo(b,x,y,s){
 b.layer(x,y,-.083,s,()=>{
  const {poly:P,type:T,line:L}=b;
  P([-446,-111,407,-100,467,-46,397,131,-455,124,-392,49],midnight,'#ffcb61',6);
  for(const [text,dx,dy,w,h]of [['THE',-225,-92,212,53],['MOON',-118,64,529,147],['JOB',282,61,212,139]]){
    T(text,dx-6,dy+10,w,h,'#c93928',midnight);T(text,dx,dy,w,h,text==='JOB'?'#ff8144':ivory,midnight);
  }
  L([-374,95,374,95],honey,6);glint(b,393,-97,52);glint(b,-413,94,29);
 });
}
