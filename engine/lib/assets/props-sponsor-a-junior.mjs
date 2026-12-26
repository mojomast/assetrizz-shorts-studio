// Props copied from lib/commercials/ads/sponsor-a-junior.mjs (harvest: do not edit the original).

const SLATE='#26323c',MIST='#dfe7ea',PAPER='#f8f3e7',AMBER='#f2a63b',GOLD='#ffd68c',RUST='#8a4420',INK='#2b2420',TAU=Math.PI*2;
const SERIF={font:'Gelasio',weight:500},TYPE={font:'Courier 10 Pitch',weight:700,fill:INK,small:true};
function laptop(k,x,y,s,rot=0){k.layer({x,y,scale:s,rot},()=>{k.rr(-72,-52,144,98,9,k.lin(-72,-52,72,46,'#aab5bd','#76838d'),{stroke:'#2b343b',width:3});k.circle(-40,-24,14,AMBER);k.rr(-14,-34,58,22,5,'#e8efe9');k.text('hello',15,-18,{size:15,font:'Comic Relief',weight:700,fill:INK,quiet:true});k.star(38,18,15,'#d7683f');k.rr(-50,6,52,24,12,'#5a9c97');k.text('{ }',-24,24,{size:17,font:'Inter',fill:PAPER,quiet:true})})}
function lampTree(k,x,y,s,flip=1){k.layer({x,y,scale:s,sx:flip},()=>{k.ellipse(0,0,46,9,'#241a1c');k.line([[0,0],[-22,-120],[34,-222]],'#2c2023',11);k.circle(-22,-120,10,'#4a3532');k.poly([[4,-214],[112,-214],[78,-264],[34,-264]],'#3a2a2b');k.ellipse(58,-214,54,8,'#ffd58a');k.poly([[4,-212],[112,-212],[190,-10],[-60,-10]],k.lin(0,-212,0,0,'#ffdc9a55','#ffdc9a00'))})}
function coffee(k,x,y,s=1){k.layer({x,y,scale:s},()=>{
  // rocks of the watering hole
  k.ellipse(-70,56,280,46,'#3c2b2a');k.ellipse(-70,52,262,37,'#6d3d22');k.ellipse(-74,50,238,29,k.lin(0,20,0,80,'#a9642f','#4c2817'));for(let i=0;i<3;i++){const u=(k.t*.4+i/3)%1;k.ellipse(-70,50,20+u*200,3+u*24,null,{stroke:'#f4c27c',width:2.5,alpha:.7*(1-u)})}
  [[-300,64,46,26],[-250,82,34,18],[150,66,60,32],[196,46,38,26]].forEach(([a,b,w,h],i)=>{k.ellipse(a,b,w,h,'#57464a');k.ellipse(a-5,b-6,w*.7,h*.5,'#7d6666')});
  k.rr(-104,-292,208,316,20,k.lin(-104,0,104,0,'#4a3a3e','#8a7073',[.3,'#6a5458'],'#382b30'),{stroke:'#241b1f',width:4});k.rr(-90,-278,180,74,11,'#231b1f');k.rr(-76,-264,86,46,6,'#f0b45c');k.text('READY',-33,-234,{size:19,font:'DejaVu Sans Mono',fill:'#4a2a12',quiet:true});[34,62].forEach((a,i)=>k.circle(a,-241,11,i?'#d6603c':'#8fb98a'));
  k.rr(-76,-190,152,150,10,'#1c1518');k.rr(-26,-190,52,24,5,'#9a8587');k.line([[0,-166],[0,-88]],'#a5622d',6);k.rr(-30,-88,60,48,[4,4,16,16],PAPER);k.rr(28,-78,16,24,8,null,{stroke:PAPER,width:6});k.rect(-66,-40,132,8,'#8a7073');
  for(let i=0;i<5;i++){const u=(k.t*.45+i/5)%1;k.circle(Math.sin(u*7+i)*13,-94-u*120,7+u*16,'#fff6e4',{alpha:.32*(1-u)})}
  k.line([[-40,-6],[-40,40],[-60,46]],'#2a2023',9);
})}
function ticket(k,x,y,s,{rot=0,sx=1,back=false}={}){k.layer({x,y,scale:s,rot,sx},()=>{const c=k.ctx;
  const shape=()=>{c.beginPath();c.moveTo(-210,-125);c.lineTo(210,-125);for(let i=0;i<5;i++)c.arc(210,-100+i*50,12,-Math.PI/2,Math.PI/2,true);c.lineTo(210,125);c.lineTo(-210,125);for(let i=0;i<5;i++)c.arc(-210,100-i*50,12,Math.PI/2,-Math.PI/2,true);c.closePath()};
  if(back){k.layer({shadow:[0,14,26,'#0008']},()=>k.rr(-210,-125,420,250,24,k.lin(-210,-125,210,125,'#7f8d9b','#4a5866')));k.rr(108,-104,76,50,16,'#ffffff30');k.poly([[122,-58],[116,-38],[142,-56]],'#ffffff30');[130,146,162].forEach(x=>k.circle(x,-79,5,PAPER));k.rr(-176,-52,54,40,7,'#d9c48d');k.text('CHATBOT PLUS',-176,-78,{size:28,weight:700,fill:PAPER,align:'left',tracking:2,quiet:true});k.text('$20',-180,72,{size:88,weight:300,font:'Inter',fill:PAPER,align:'left',small:true});k.text('a month',0,72,{size:32,weight:400,fill:PAPER,align:'left',small:true});k.text('RENEWS FOREVER',-176,106,{size:17,weight:600,tracking:3,fill:'#d3dde5',align:'left',quiet:true});return}
  k.layer({shadow:[0,14,26,'#5a2a0a80']},()=>{shape();k.ink(k.lin(-210,-125,210,125,'#fff0c4','#f7c263'))});k.line([[118,-112],[118,112]],RUST,3,{dash:[3,10]});
  k.text('TICKET',-174,-72,{size:32,font:'Archivo Black',weight:400,fill:RUST,align:'left',tracking:4,quiet:true});k.text('KEV-1',92,-74,{...TYPE,size:24,align:'right',fill:RUST,quiet:true});k.text('Fix a typo',-176,8,{...SERIF,weight:700,size:60,fill:INK,align:'left',small:true,max:280});k.text('Priority: low',-174,54,{...TYPE,size:24,align:'left',quiet:true});k.text('Estimate: his best',-174,86,{...TYPE,size:24,align:'left',quiet:true});
  for(let i=0;i<17;i++)k.rect(140,-96+i*11.6,42,2+5*k.rnd(i,5),INK);
})}
function thumb(k,x,y,s,rot=0){k.layer({x,y,scale:s,rot},()=>{const o={stroke:'#5d3524',width:4},c=k.ctx,skin='#e8b48c';
  k.rr(-46,64,96,120,12,PAPER,{stroke:INK,width:4});for(let i=0;i<4;i++)k.rect(-44,78+i*26,92,12,'#2f3a44');
  c.beginPath();c.moveTo(-44,66);c.lineTo(-50,-6);c.bezierCurveTo(-48,-40,-20,-46,-18,-104);c.bezierCurveTo(-16,-136,24,-134,24,-100);c.bezierCurveTo(24,-66,14,-46,14,-26);c.lineTo(20,66);c.closePath();k.ink(skin,o);
  for(let i=0;i<4;i++)k.rr(-6,-32+i*25,68-(i===3?8:0),27,13,skin,o);k.ellipse(4,-108,11,8,'#f8d9c0')})}
function sprout(k,x,y,s,u){k.layer({x,y,scale:s},()=>{const c=k.ctx,w=Math.sin(k.t*2)*3;
  for(const q of [-1,1])k.layer({sx:q},()=>{c.beginPath();c.moveTo(66,-112);c.bezierCurveTo(112,-112,86,-40,124,-22);c.bezierCurveTo(86,-4,112,68,66,68);k.ink(null,{stroke:RUST,width:19})});
  c.beginPath();c.ellipse(0,60,52,20,0,Math.PI,0);k.ink('#6a3b24');c.beginPath();c.moveTo(0,44);c.quadraticCurveTo(-6,-10*u,w,-62*u);k.ink(null,{stroke:'#5f8a4e',width:9});
  for(const q of [-1,1])k.layer({x:w,y:-54*u,sx:q,scale:Math.max(.01,u)},()=>{c.beginPath();c.moveTo(0,0);c.bezierCurveTo(6,-46,46,-52,64,-46);c.bezierCurveTo(58,-10,30,6,0,0);k.ink(q>0?'#7fa85c':'#5f8a4e')})})}
export {laptop,coffee,lampTree,ticket,thumb,sprout};
