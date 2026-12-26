// Props copied from lib/commercials/ads/my-first-startup.mjs (harvest: do not edit the original).

const INK='#1d1650';
const C={red:['#ff3d3d','#c91c40','#ff9a86'],yellow:['#ffd21f','#f09a00','#fff3a0'],blue:['#1f8fff','#1059c9','#8fd0ff'],green:['#2fcb52','#128a45','#a4f59a'],white:['#ffffff','#c9d8f2','#ffffff'],orange:['#ff8a1f','#d65300','#ffcb85'],navy:['#33407f','#212a5c','#6f7fc4'],grey:['#aab6cf','#7583a5','#e4eaf6'],tan:['#d98b4a','#a55c28','#f6bd85']};
const LINE=6,B=.4;                                                                   // a beat at 150 bpm
function plastic(k,x,y,w,h,r,c,{line=LINE,shine=true}={}){
  const [base,dark,light]=C[c];
  k.rr(x,y,w,h,r,dark,{stroke:INK,width:line*2});
  k.rr(x,y,w,h-Math.min(16,h*.17),r,base);
  if(shine){k.rr(x+r*.5+3,y+6,Math.max(6,w-r-18),Math.min(9,h*.12),5,light);k.circle(x+w-r*.5-5,y+10.5,Math.min(4.5,h*.06),light)}
}
function cloud(k,x,y,s){k.layer({x,y,scale:s},()=>{const b=[[-70,0,38],[-26,-28,50],[34,-20,44],[74,4,32]];for(const [a,c,r] of b)k.circle(a,c,r+6,INK);k.rr(-112,-8,222,50,25,INK);k.rr(-106,-6,210,42,21,'#c4e4ff');for(const [a,c,r] of b)k.circle(a,c,r,'#c4e4ff');for(const [a,c,r] of b)k.circle(a-3,c-6,r-6,'#ffffff');k.rr(-98,-10,190,34,17,'#ffffff')})}
function toyBlock(k,x,y,s,c,glyph,rot=0){k.layer({x,y,scale:s,rot},()=>{plastic(k,-44,-44,88,88,16,c);k.rr(-28,-26,56,52,10,C[c][1]);k.text(glyph,0,19,{size:46,font:'Poppins',weight:900,fill:C[c][2],quiet:true})})}
function sticker(k,x,y,s,rot,rows,{fill='#ffd21f',ink=INK,points=16,r=120}={}){k.layer({x,y,scale:s,rot},()=>{k.star(5,8,r+5,INK,{points,inner:.84});k.star(0,0,r,fill,{points,inner:.84,stroke:INK,width:LINE});rows.forEach(([str,yy,size])=>k.text(str,0,yy,{size,font:'Poppins',weight:900,fill:ink,max:r*1.5}))})}
function plane(k,{soot=0}={}){
  const c=soot?'grey':'red';
  k.poly([[-120,-84],[-150,-146],[-112,-146],[-72,-92]],C[c][0],{stroke:INK,width:LINE*1.4});
  k.rr(-134,-106,240,70,35,soot?'#5b5f73':C.white[1],{stroke:INK,width:LINE*2});k.rr(-130,-104,232,52,26,soot?'#7a7f95':'#ffffff');
  k.rr(-116,-66,196,12,6,C[c][0]);
  for(const x of [-34,46]){k.circle(x,-12,14,'#3a3f63',{stroke:INK,width:LINE});k.line([[x,-30],[x,-20]],INK,7)}
  k.poly([[-40,-60],[34,-60],[-6,-14],[-62,-14]],C[c][0],{stroke:INK,width:LINE});
  k.circle(56,-86,13,'#fff',{stroke:INK,width:4});k.circle(soot?56:60,-85,soot?4:6,INK);k.circle(24,-86,13,'#fff',{stroke:INK,width:4});k.circle(soot?24:28,-85,soot?4:6,INK);
  k.circle(108,-72,12,C.yellow[0],{stroke:INK,width:LINE});if(!soot)k.ellipse(120,-72,7,16+38*Math.abs(Math.cos(k.t*38)),C.blue[0],{stroke:INK,width:4});else k.layer({x:120,y:-60,rot:24},()=>k.rr(-5,-6,10,52,5,C.blue[0],{stroke:INK,width:4}));
}
function claw(k,x,y,side){k.layer({x,y,sx:side},()=>{for(let i=0;i<6;i++){const a=-60-i*74;k.line([[a,-26],[a-74,26]],INK,26);k.line([[a,26],[a-74,-26]],INK,26);k.line([[a,-26],[a-74,26]],C.blue[0],14);k.line([[a,26],[a-74,-26]],C.blue[2],14)}
  plastic(k,-66,-70,46,140,18,'yellow');plastic(k,-30,-86,40,172,20,'red')})}
function bill(k,x,y,rot,s=1){k.layer({x,y,rot,scale:s},()=>{k.rr(-34,-18,68,36,6,C.green[0],{stroke:INK,width:5});k.rr(-26,-11,52,22,4,C.green[2]);k.circle(0,0,8,C.green[1])})}
export {toyBlock,plane,bill,sticker,cloud,claw};
