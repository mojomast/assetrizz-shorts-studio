// Props copied from lib/commercials/ads/prompt-and-sons.mjs (harvest: do not edit the original).

const AB='Archivo Black',CO='Comic Relief';
const BLUE='#1238c8',NAVY='#071654',RED='#e0141e',YEL='#ffe600',WHITE='#ffffff';
function bevel(k,str,x,y,size,{top='#fffbd0',mid=YEL,low='#ff8a00',side='#7a0008',line=WHITE,depth=9,max,align='center',rot=0,scale=1,font=AB,tracking=0,quiet=false}={}){
  if(scale<=.01)return;const w=k.measure(str,{size,font,weight:400,tracking});if(max&&w>max){size*=max/w}
  k.layer({x,y:y-size*.36,scale,rot},()=>{const o={size,font,weight:400,align,tracking,quiet:true},b=size*.36;
    for(let i=depth;i>0;i--)k.text(str,i*.9,b+i,{...o,fill:i>depth-2?'#000000':side,stroke:i>depth-2?'#000000':side,width:size*.07});
    k.text(str,0,b,{...o,fill:line,stroke:line,width:size*.085});
    k.text(str,0,b,{...o,quiet,fill:k.lin(0,-size*.74,0,size*.02,[0,top],[.46,mid],[.52,low],[.8,mid],[1,top])});
  });
}
function van(k,x,y,s,go){k.layer({x,y,scale:s},()=>{
  k.ellipse(0,4,330,20,'#00000066');
  // ladder, on top, as is traditional
  k.layer({y:Math.abs(k.wave(3))*go*-5},()=>{const L=k.lin(0,-392,0,-350,'#fff3a8','#e09a10');[-216,-60,120].forEach(q=>k.rect(q,-352,10,26,'#333'));k.rect(-300,-392,500,11,L,{stroke:'#111',width:3});k.rect(-300,-360,500,11,L,{stroke:'#111',width:3});for(let i=0;i<13;i++)k.rect(-288+i*39,-382,8,22,L,{stroke:'#111',width:2})});
  k.layer({y:Math.abs(k.wave(4,.2))*go*-3},()=>{
    k.ctx.beginPath();k.ctx.moveTo(-318,-44);k.ctx.lineTo(-318,-312);k.ctx.quadraticCurveTo(-318,-330,-298,-330);k.ctx.lineTo(120,-330);k.ctx.quadraticCurveTo(150,-330,168,-306);k.ctx.lineTo(232,-196);k.ctx.lineTo(302,-168);k.ctx.quadraticCurveTo(322,-160,322,-138);k.ctx.lineTo(322,-44);k.ctx.closePath();k.ink(k.lin(0,-330,0,-44,'#ffffff','#f2f5fb','#b9c2d4'),{stroke:'#111',width:6});
    k.layer({clip:c=>{c.moveTo(-315,-47);c.lineTo(-315,-327);c.lineTo(125,-327);c.lineTo(165,-300);c.lineTo(230,-193);c.lineTo(319,-160);c.lineTo(319,-47)}},()=>{k.poly([[-330,-108],[340,-132],[340,-96],[-330,-72]],RED);k.poly([[-330,-72],[340,-96],[340,-74],[-330,-50]],BLUE)});
    k.poly([[62,-300],[132,-300],[200,-190],[62,-190]],'#8fd4ff',{stroke:'#111',width:5});
    k.layer({clip:c=>{c.moveTo(66,-297);c.lineTo(130,-297);c.lineTo(194,-193);c.lineTo(66,-193)}},()=>{k.rect(60,-300,150,120,'#24466a');k.actor('dad',108,20,.72,{motion:'warm',emotion:'confident',shadow:false});k.poly([[90,-300],[112,-300],[72,-190],[50,-190]],'#ffffff44')});
    k.line([[46,-318],[46,-56]],'#8d97aa',3);k.rr(66,-172,34,9,4,'#333');k.rr(296,-144,26,34,8,'#fff6b0',{stroke:'#111',width:4});k.rr(286,-62,48,20,6,'#444',{stroke:'#111',width:4});k.rr(-330,-62,40,20,6,'#444',{stroke:'#111',width:4});
    bevel(k,'PROMPT',-136,-248,64,{depth:5,side:NAVY,mid:RED,low:'#9a0008',top:'#ff8080',quiet:true});bevel(k,'& SONS',-136,-180,64,{depth:5,side:NAVY,mid:RED,low:'#9a0008',top:'#ff8080',quiet:true});
    k.text('No job too vague',-136,-134,{size:32,font:CO,fill:NAVY});
  });
  [-200,206].forEach(q=>{k.circle(q,-42,58,'#111');k.layer({x:q,y:-40,rot:x*.9},()=>{k.circle(0,0,46,'#1c1c1c',{stroke:'#000',width:4});k.circle(0,0,28,'#d8dde8',{stroke:'#777',width:3});for(let i=0;i<5;i++)k.circle(16*Math.cos(i*1.257),16*Math.sin(i*1.257),4,'#555');k.circle(0,0,7,'#888')})});
})}
export {van};
