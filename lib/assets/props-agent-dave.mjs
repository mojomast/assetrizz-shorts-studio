// Props copied from lib/commercials/ads/agent-dave.mjs (harvest: do not edit the original).

const PAPER='#f6f3ec',INK='#14130f',HOT='#ff4b14',MID='#8d887b',SOFT='#e4dfd3',CARD='#ffffff';
const DISP='Archivo Black',UI='Inter';
function sandwich(k,x,y,s,bites=0){
  k.layer({x,y,scale:s},()=>k.layer({clip:c=>{const e=90-bites*42;c.moveTo(-95,-80);c.lineTo(e,-80);if(bites)for(let j=0;j<5;j++)c.quadraticCurveTo(e-30,-66+j*28,e,-52+j*28);c.lineTo(e,80);c.lineTo(-95,80);c.closePath()}},()=>{
    k.rr(-62,16,124,26,10,'#d99a4e',{stroke:INK,width:4});
    k.rr(-68,4,136,14,6,'#fff6e2',{stroke:INK,width:4});
    k.poly([[-60,4],[-30,20],[2,4]],'#ffc53d',{stroke:INK,width:3});
    k.rr(-66,-8,132,13,6,HOT,{stroke:INK,width:4});
    const c=k.ctx;c.beginPath();c.moveTo(-72,-10);for(let i=0;i<6;i++)c.quadraticCurveTo(-60+i*24,4,-48+i*24,-10);c.lineTo(66,-18);c.lineTo(-66,-18);c.closePath();k.ink('#7fb24a',{stroke:INK,width:3});
    c.beginPath();c.moveTo(-64,-18);c.quadraticCurveTo(-66,-52,-24,-52);c.lineTo(24,-52);c.quadraticCurveTo(66,-52,64,-18);c.closePath();k.ink('#e8ae62',{stroke:INK,width:4});
    for(let i=0;i<5;i++)k.ellipse(-36+i*18,-38+(i%2)*8,4,2.4,'#fff1cf');
  }));
}
function mug(k,x,y,s=1,color=PAPER){
  k.layer({x,y,scale:s},()=>{k.arc(27,-26,15,10,170,{stroke:INK,width:12});k.arc(27,-26,15,10,170,{stroke:color,width:6});
    k.rr(-28,-54,56,54,8,color,{stroke:INK,width:3.5});k.ellipse(0,-53,28,7,'#3b2113',{stroke:INK,width:3.5});k.rect(-26,-32,52,9,HOT);
    for(let i=0;i<2;i++){const c=k.ctx,q=k.t*1.4+i*2;c.beginPath();c.moveTo(-8+i*16,-66);c.bezierCurveTo(-16+i*16+6*Math.sin(q),-82,2+i*16+6*Math.sin(q+1),-92,-8+i*16+7*Math.sin(q+2),-110);k.ink(null,{stroke:'#ffffff99',width:4})}});
}
function lanyard(k,x,y,s,name){
  k.layer({x,y,scale:s},()=>{const w=2.5*k.wave(.45);k.line([[-21,-303],[w,-272]],HOT,6);k.line([[21,-303],[w,-272]],HOT,6);
    k.layer({x:w,y:-272,rot:w*1.4,scale:.82},()=>{k.rr(-23,0,46,58,5,PAPER,{stroke:INK,width:2.5});k.rect(-22,8,44,9,HOT);k.circle(0,28,8,'#b8b1a2');k.text(name,0,51,{size:13,font:UI,weight:800,fill:INK,small:true,quiet:true})})});
}
function mobile(k,x,y){                                             // the "orbiting nodes" from the dashboard, as built
  k.line([[x,24],[x,y-22]],'#2d2a20',2.5);
  const pts=[0,1,2,3,4].map(i=>{const a=(k.t*.13+i/5)*Math.PI*2;return [x+Math.cos(a)*150,y+Math.sin(a)*13,Math.sin(a),i]}).sort((a,b)=>a[2]-b[2]);
  k.ellipse(x,y-20,150,13,null,{stroke:'#6b5b3c',width:5});
  pts.forEach(([a,b,z,i])=>{const h=26+i%2*20;k.line([[a,b-20],[a,b+h]],'#2d2a20',2);k.circle(a,b+h+14,17+z*2,i===2?HOT:PAPER,{stroke:INK,width:3})});
}
export {sandwich,mug,lanyard,mobile};
