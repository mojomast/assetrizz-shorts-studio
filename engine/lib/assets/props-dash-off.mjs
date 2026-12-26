// Props copied from lib/commercials/ads/dash-off.mjs (harvest: do not edit the original).

const BLUE='#0b3fd6',DEEP='#062487',YEL='#ffd400',RED='#ff2f2f',WHITE='#ffffff',INK='#14214d';
function bottle(k,x,y,s=1,rot=0,squeeze=0){k.layer({x,y,scale:s,rot},()=>{
  const o={stroke:DEEP,width:6},c=k.ctx;
  k.layer({x:86,y:34,rot:squeeze*20},()=>{c.beginPath();c.moveTo(-10,-6);c.quadraticCurveTo(-34,34,-20,82);c.lineTo(-2,84);c.quadraticCurveTo(-8,36,18,0);c.closePath();k.ink('#ff6a3d',o)});
  k.rr(104,44,58,62,6,WHITE,o);
  c.beginPath();c.moveTo(16,-26);c.lineTo(150,-34);c.quadraticCurveTo(206,-30,214,14);c.lineTo(196,28);c.lineTo(170,50);c.lineTo(96,50);c.lineTo(78,22);c.lineTo(16,22);c.closePath();k.ink(k.lin(0,-34,0,50,'#ff6b57',RED,'#c9152b'),o);k.rr(30,-18,130,8,4,'#ffffff80');
  k.rr(-4,-20,26,36,5,YEL,o);
  c.beginPath();c.moveTo(98,96);c.lineTo(168,96);c.bezierCurveTo(176,150,246,160,250,226);c.lineTo(250,476);c.quadraticCurveTo(250,500,226,500);c.lineTo(40,500);c.quadraticCurveTo(16,500,16,476);c.lineTo(16,226);c.bezierCurveTo(20,160,90,150,98,96);c.closePath();k.ink(k.lin(16,0,250,0,'#ffc400','#fff07a',YEL,'#f0a500'),o);
  k.rr(88,88,90,24,6,RED,o);
  k.rr(17,234,232,204,0,BLUE);k.star(133,336,112,WHITE,{points:18,inner:.82});k.star(133,336,99,'#2f7bff',{points:18,inner:.82});
  k.text('DASH',133,338,{size:62,font:'Anton',weight:400,fill:YEL,stroke:DEEP,width:9,rot:-6,small:true});k.text('OFF',137,396,{size:62,font:'Anton',weight:400,fill:WHITE,stroke:DEEP,width:9,rot:-6,small:true});
  k.text('LIFTS AI STAINS',133,466,{size:23,font:'Archivo Black',weight:400,fill:DEEP,small:true});
  k.rr(32,208,14,252,7,'#ffffff90');c.beginPath();c.moveTo(98,110);c.bezierCurveTo(90,150,40,166,32,214);k.ink(null,{stroke:'#ffffff90',width:9})})}
function glove(k,x,y,rot=0){k.layer({x,y,rot},()=>{   // sponge face at 0,0
  const o={stroke:DEEP,width:5};k.layer({x:10,y:70,rot:-28},()=>{k.rr(-46,0,92,420,30,k.lin(-46,0,46,0,'#ff5a7a','#ff8aa2','#e33a60'),o);k.rr(-58,170,116,40,14,'#ff9db1',o)});
  k.rr(-92,-60,184,112,20,k.lin(0,-60,0,52,'#ffe46a','#ffc21a'),o);for(let i=0;i<13;i++)k.ellipse(-76+k.rnd(i,1)*150,-44+k.rnd(i,2)*80,4+k.rnd(i,3)*6,3+k.rnd(i,4)*4,'#d98f00');k.rr(-92,-60,184,28,14,'#22b573',o);
  for(let i=0;i<4;i++)k.rr(-66+i*34,-22-(i%3?8:0),32,92,16,'#ff7f9a',o)})}
export {bottle,glove};
