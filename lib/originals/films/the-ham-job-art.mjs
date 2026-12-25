// Hand-drawn pieces for THE GRAVY JOB: the boat itself and some 1970s furniture.
export const P70={cream:'#fbeac0',mustard:'#e6a82a',orange:'#db6a2a',rust:'#a8381f',brown:'#35190d',teal:'#2f7d74'};
const TAU=Math.PI*2;

function hull(c){ // body with a long pouring lip to the right
  c.beginPath();c.moveTo(-112,-118);c.bezierCurveTo(-30,-92,60,-96,186,-150);
  c.bezierCurveTo(176,-128,140,-118,126,-90);c.bezierCurveTo(104,-30,60,-20,0,-20);
  c.bezierCurveTo(-70,-20,-120,-48,-112,-118);c.closePath();
}
// Origin: centre of the saucer's underside. About 320 x 160 at scale 1.
export function gravyBoat(k,x,y,s=1,{tilt=0,gravy=true}={}){
  if(s<=0)return;
  k.layer({x,y,scale:s,rot:tilt},()=>{
    const c=k.ctx,edge={stroke:P70.brown,width:6};
    k.ellipse(8,-4,176,22,k.lin(0,-26,0,18,'#fff8e6','#cdb98c'),edge);k.ellipse(8,-9,130,11,null,{stroke:P70.orange,width:5});
    // handle
    c.beginPath();c.moveTo(-100,-108);c.bezierCurveTo(-182,-132,-178,-40,-86,-52);k.ink(null,{stroke:P70.brown,width:28});
    c.beginPath();c.moveTo(-100,-108);c.bezierCurveTo(-182,-132,-178,-40,-86,-52);k.ink(null,{stroke:'#f4e6c2',width:16});
    k.poly([[-42,-26],[42,-26],[56,-6],[-56,-6]],'#e8d6a8',edge);
    hull(c);k.ink(k.lin(-110,0,180,0,'#fffdf2',[.55,'#f6e7bd'],'#bfa56e'),edge);
    c.save();hull(c);c.clip();
    [[P70.mustard,-78],[P70.orange,-66],[P70.rust,-54]].forEach(([col,yy])=>k.rect(-140,yy,360,12,col));
    k.ellipse(-62,-72,16,34,'#ffffff99');c.restore();
    // mouth and contents
    c.beginPath();c.moveTo(-112,-118);c.bezierCurveTo(-60,-148,80,-138,186,-150);c.bezierCurveTo(60,-96,-30,-92,-112,-118);c.closePath();
    k.ink(gravy?k.lin(0,-140,0,-95,'#b86a2a','#6a3410'):'#d9c48e',edge);
    if(gravy){k.ellipse(-30,-119,34,5,'#e9a45a88');
      for(let i=0;i<3;i++){const a=(k.t*.45+i/3)%1;c.beginPath();const bx=-40+i*55,by=-140-a*75;c.moveTo(bx,by);c.bezierCurveTo(bx-16,by-18,bx+16,by-34,bx,by-52);k.ink(null,{stroke:'#ffffff',width:6,alpha:.45*Math.sin(a*Math.PI)})}}
    c.beginPath();c.moveTo(-112,-118);c.bezierCurveTo(-30,-92,60,-96,186,-150);k.ink(null,{stroke:'#d69a20',width:7});
  });
}
// The same outline, drawn on as a blueprint.
export function blueprintBoat(k,x,y,s,u){
  k.layer({x,y:y+70*s,scale:s},()=>{const c=k.ctx;c.setLineDash([900*u,900]);
    hull(c);k.ink(null,{stroke:'#ffe066',width:7});
    c.beginPath();c.moveTo(-100,-108);c.bezierCurveTo(-182,-132,-178,-40,-86,-52);k.ink(null,{stroke:'#ffe066',width:7});
    c.beginPath();c.ellipse(8,-6,176,22,0,0,TAU);k.ink(null,{stroke:'#ffe066',width:7});c.setLineDash([])});
}
export function stripes(k,x,y,w,u,rot=0,size=1){
  if(u<=0)return;
  k.layer({x:x+w/2,y,rot},()=>[P70.mustard,P70.orange,P70.rust,P70.brown].forEach((c,i)=>k.rect(-w/2,i*26*size,w*u,26*size+1,c)));
}
export function sunburst(k,x,y,[a,b],spin=0,base=a){
  k.bg(base);
  const c=k.ctx;c.save();c.translate(x,y);c.rotate(spin);c.fillStyle=b;
  for(let i=0;i<18;i++){const q=i/18*TAU;c.beginPath();c.moveTo(0,0);c.arc(0,0,1700,q,q+TAU/36);c.closePath();c.fill()}
  c.restore();
}
// Velvet-topped pedestal; x,y is its foot. The top surface sits 200 above.
export function plinth(k,x,y){
  k.layer({x,y},()=>{const edge={stroke:P70.brown,width:5};
    k.ellipse(0,0,120,18,'#0006');k.rr(-92,-24,184,26,6,'#c9b48a',edge);
    k.rr(-62,-176,124,156,4,k.lin(-62,0,62,0,'#f7ecd0','#a8936a'),edge);
    for(const q of [-30,0,30])k.rect(q-4,-164,8,132,'#00000022');
    k.rr(-104,-202,208,32,10,k.lin(0,-202,0,-170,'#b5343a','#6c141c'),edge);k.rect(-104,-180,208,6,P70.mustard);
  });
}
export function lasers(k,x0,x1,ys){
  for(const [i,y] of ys.entries()){const yy=y+10*Math.sin(k.t*2+i*2);
    k.line([[x0,yy],[x1,yy]],'#ff3b3b44',14);k.line([[x0,yy],[x1,yy]],'#ff6a5a',4);
    for(const x of [x0,x1])k.rr(x-13,yy-17,26,34,6,'#3b4550',{stroke:P70.brown,width:4});}
}
