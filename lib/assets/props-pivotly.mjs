// Props copied from lib/commercials/ads/pivotly.mjs (harvest: do not edit the original).

const Y='#eaff00',P='#ff3d92',K='#0b0b0b',Wt='#ffffff',TAU=Math.PI*2;
const SX=950,SY=352;                                             // the sandwich lives here. Always.
function slice(k,y,h,top){
  if(top){
    k.poly([[-198,y+6],[-158,y-40],[176,y-40],[198,y+6]],'#e59a3a',{stroke:K,width:7});
    for(let i=0;i<5;i++)k.line([[-126+i*62,y-10],[-104+i*58,y-28]],'#b9691c',7);
  }
  k.rr(-202,y,404,h,16,'#e59a3a',{stroke:K,width:7});
  k.rr(-188,y+11,376,h-22,9,'#fff0cf');
  for(let i=0;i<22;i++)k.ellipse(-172+i*16.4+k.rnd(i,3)*8,y+18+k.rnd(i,4)*(h-36),3+k.rnd(i,5)*3,2.4,'#e9cb94');
}
function wavy(k,y,amp,n,h,color,phase=0){
  const c=k.ctx,w=404,x0=-w/2;c.beginPath();c.moveTo(x0,y);
  for(let i=0;i<n;i++){const s=w/n;c.quadraticCurveTo(x0+s*(i+.5),y+h+((i+phase)%2?amp:amp*2),x0+s*(i+1),y+h*.25)}
  c.lineTo(-x0,y);c.closePath();k.ink(color,{stroke:K,width:6});
}
function layers(k){
  slice(k,76,56,false);
  k.rr(-206,48,412,30,14,'#ff8fbd',{stroke:K,width:6});k.line([[-180,60],[-60,66],[40,58],[178,64]],'#ffc4dc',5);
  k.rr(-198,24,396,30,14,P,{stroke:K,width:6});k.line([[-176,36],[-40,42],[90,34],[170,40]],'#ff9fc8',5);
  for(const x of [-112,2,116])k.rr(x-58,2,116,26,12,'#ff5130',{stroke:K,width:6});
  k.poly([[-204,-10],[204,-10],[196,4],[132,8],[96,50],[58,8],[-52,8],[-92,40],[-128,8],[-196,4]],'#ffd21c',{stroke:K,width:6});
  wavy(k,-26,6,9,22,'#4bd05c');
  slice(k,-92,68,true);
}
const outline=c=>{c.beginPath();c.roundRect(-214,-150,428,292,40)};
const BITES=[[208,-104,76],[150,-52,60],[208,24,62],[112,-128,46]];
function sandwich(k,bite=0){
  k.layer({x:SX,y:SY},()=>{
    // plate
    k.ellipse(9,152,268,30,K);k.ellipse(0,143,268,30,Wt,{stroke:K,width:7});k.ellipse(0,139,208,17,'#ececec',{stroke:K,width:3});
    const c=k.ctx,n=Math.round(bite*BITES.length),cut=g=>{g.beginPath();g.rect(-500,-400,1000,900);for(const [x,y,r] of BITES.slice(0,n)){g.moveTo(x+r,y);g.arc(x,y,r,0,TAU)}};
    c.save();if(n){for(const b of BITES.slice(0,n)){c.beginPath();c.rect(-500,-400,1000,900);c.arc(b[0],b[1],b[2],0,TAU);c.clip('evenodd')}}
    k.poly([[-190,-80],[-148,-123],[186,-123],[213,-80],[215,60],[213,140],[-190,142]],K);
    layers(k);c.restore();
    if(n){c.save();outline(c);c.clip();c.beginPath();c.rect(-208,-134,416,266);c.clip();
      for(let i=0;i<n;i++){c.save();BITES.slice(0,n).forEach((b,j)=>{if(j===i)return;c.beginPath();c.rect(-500,-400,1000,900);c.arc(b[0],b[1],b[2],0,TAU);c.clip('evenodd')});k.circle(...BITES[i],null,{stroke:K,width:8});c.restore()}c.restore()}
    // toothpick, olive, flag
    k.line([[-60,-212],[-60,-114]],K,12);k.line([[-60,-210],[-60,-116]],'#f3dfae',5);k.ellipse(-60,-152,20,16,'#9bbf2e',{stroke:K,width:5});k.circle(-54,-154,5,P);
    k.poly([[-57,-214],[26,-212],[10,-193],[26,-174],[-57,-174]],Wt,{stroke:K,width:5,join:'miter'});k.text('HAM',-22,-184,{size:23,font:'Archivo Black',weight:400,fill:K,small:true});
  });
}
export {sandwich};
