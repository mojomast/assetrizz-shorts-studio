// Props copied from lib/commercials/ads/fort-nox.mjs (harvest: do not edit the original).

const C={ink:'#2a1710',page:'#ecd8a9',pale:'#f8ecc8',stain:'#b98a4a',ultra:'#1f3f9c',night:'#152a6b',sky:'#5c86cf',red:'#cf3b22',wine:'#8f2116',gold:'#e2ab35',leaf:'#f7d774',brass:'#9a6a17',green:'#3f7a45',steel:'#aab6bf',dim:'#6f7d88',skin:'#f0c69a',stone:'#e9dcc6',shade:'#cdb892'};
const T='Crimson Text',O={stroke:C.ink,width:3.5};
const curve=(k,fn,fill,o=O)=>{k.ctx.beginPath();fn(k.ctx);k.ink(fill,o)};
function flower(k,x,y,s,col){k.layer({x,y,scale:s,rot:k.t*8},()=>{for(let i=0;i<5;i++){const a=i/5*6.283;k.circle(11*Math.cos(a),11*Math.sin(a),8,col,{stroke:C.ink,width:2})}k.circle(0,0,6.5,C.leaf,{stroke:C.ink,width:2})})}
function guard(k,x,y,s,{shout=0,halberd=true,look=0,rot=0}={}){k.layer({x,y,scale:s,rot},()=>{
  if(halberd){k.line([[84,30],[84,-215]],C.ink,13);k.line([[84,30],[84,-215]],'#a9713a',7);curve(k,c=>{c.moveTo(80,-206);c.lineTo(84,-262);c.lineTo(92,-206);c.quadraticCurveTo(128,-214,138,-186);c.quadraticCurveTo(118,-168,92,-172);c.lineTo(80,-172);c.closePath()},C.steel)}
  k.rr(-52,-74,104,110,14,C.dim,O);k.rr(-34,-54,68,46,6,C.leaf,O);for(let i=0;i<3;i++)k.circle(-18+i*18,-31,6,[C.red,C.ultra,C.green][i],{stroke:C.ink,width:2});for(const q of [-1,1])k.circle(q*56,-56,18,C.steel,O);
  k.rr(-15,-92,30,22,4,C.dim,O);
  k.layer({y:-86,rot:3*k.wave(.6)},()=>{const j=shout*(6+5*Math.abs(Math.sin(k.t*13)));
    k.rr(-46,-34+j,92,32,8,C.dim,O);k.rr(-48,-96,96,72,10,C.steel,O);
    for(const q of [-1,1]){k.circle(q*23+look*5,-55,15,C.night,O);k.circle(q*23+look*8,-55,7.5,C.leaf);k.line([[q*42,-80],[q*9,-73]],C.ink,5)}
    k.rr(-28,-31+j,56,14,4,C.ink);for(let i=0;i<4;i++)k.rect(-23+i*12.5,-29+j,8.5,10,C.leaf);
    curve(k,c=>{c.moveTo(-60,-82);c.bezierCurveTo(-54,-148,-20,-150,0,-172);c.bezierCurveTo(20,-150,54,-148,60,-82);c.closePath()},k.lin(-60,0,60,0,'#d8e0e4',C.steel,C.dim));k.rr(-64,-92,128,16,7,C.gold,O);k.rr(-8,-90,16,50,5,C.gold,O);for(let i=0;i<6;i++)k.circle(-50+i*20,-84,2.8,C.ink);
  })})}
function banderole(k,x,y,w,h,at,rows,{tip,size=56,font=T,color=C.ink,end=99,rot=-1.5,fill=C.pale}={}){
  const u=k.p(at,at+.38,'back')*(1-k.p(end-.18,end,'in'));if(u<=0)return;
  if(tip){const a=k.p(at-.1,at+.15);curve(k,c=>{c.moveTo(k.mix(tip[0],x+tip[2],a),k.mix(tip[1],y+(tip[1]>y?h/2:-h/2),a));c.lineTo(tip[0],tip[1]);c.lineTo(k.mix(tip[0],x+tip[2]+44,a),k.mix(tip[1],y+(tip[1]>y?h/2:-h/2),a))},fill)}
  k.layer({x,y,rot,sx:u},()=>{const b=9+2*k.wave(.4),W=w/2,H=h/2;
    for(const q of [-1,1]){curve(k,c=>{c.moveTo(q*(W-26),-H+16*q);c.lineTo(q*(W+44),-H+18*q+10);c.lineTo(q*(W+24),16*q);c.lineTo(q*(W+44),H+16*q);c.lineTo(q*(W-26),H+16*q);c.closePath()},C.red);curve(k,c=>{c.moveTo(q*W,q>0?H:-H);c.lineTo(q*(W-26),(q>0?H:-H)+q*16);c.lineTo(q*(W-26),q>0?H-6:-H+6);c.closePath()},C.wine)}
    curve(k,c=>{c.moveTo(-W,-H);c.bezierCurveTo(-W*.4,-H-b,W*.4,-H+b,W,-H);c.lineTo(W,H);c.bezierCurveTo(W*.4,H+b,-W*.4,H-b,-W,H);c.closePath()},fill);
    curve(k,c=>{c.moveTo(-W+10,-H+9);c.bezierCurveTo(-W*.4,-H-b+9,W*.4,-H+b+9,W-10,-H+9)},null,{stroke:C.gold,width:3});curve(k,c=>{c.moveTo(-W+10,H-9);c.bezierCurveTo(-W*.4,H+b-9,W*.4,H-b-9,W-10,H-9)},null,{stroke:C.gold,width:3});
    const lead=size*1.02;rows.forEach(([s,t0,col],i)=>k.text(s,0,size*.31+(i-(rows.length-1)/2)*lead,{size,font,weight:700,fill:col??color,alpha:k.p(t0??at+.1,(t0??at+.1)+.12),max:w-44}));
  });
}
const GX=806,GROUND=596;
function merlons(k,x,y,w,n,fill){const q=w/(n*2-1);k.ctx.beginPath();k.ctx.moveTo(x,y+26);for(let i=0;i<n;i++){k.ctx.lineTo(x+i*2*q,y);k.ctx.lineTo(x+(i*2+1)*q,y);k.ctx.lineTo(x+(i*2+1)*q,y+26);if(i<n-1)k.ctx.lineTo(x+(i*2+2)*q,y+26)}k.ctx.lineTo(x+w,y+44);k.ctx.lineTo(x,y+44);k.ctx.closePath();k.ink(fill,O)}
function bricks(k,x,y,w,h,seed){k.layer({clip:[x,y,w,h]},()=>{for(let i=0;i<w*h/2100;i++){const X=x+Math.floor(k.rnd(i,seed)*w/30)*30,Y=y+8+Math.floor(k.rnd(i,seed+1)*h/20)*20;k.rr(X,Y,24,12,2,null,{stroke:'#a5885a',width:2,alpha:.7})}})}
function cone(k,x,y,w,h,col){curve(k,c=>{c.moveTo(x-w/2,y);c.quadraticCurveTo(x-w*.12,y-h*.5,x,y-h);c.quadraticCurveTo(x+w*.12,y-h*.5,x+w/2,y);c.quadraticCurveTo(x,y+12,x-w/2,y)},col);k.line([[x-w*.2,y+3],[x-3,y-h*.8]],'#ffffff66',4);k.line([[x,y-h],[x,y-h-34]],C.ink,4);const f=5*k.wave(1.2);k.poly([[x,y-h-34],[x+34,y-h-26+f],[x,y-h-14]],C.red,{stroke:C.ink,width:3})}
function castle(k,{up=1,shout=0,side=0,sign=0,snow=0,look=-1}={}){
  k.rect(1000,238,56,200,C.stone,O);cone(k,1028,240,82,92,C.red);
  k.rect(660,372,600,240,C.stone,O);bricks(k,660,410,600,190,3);merlons(k,660,352,600,10,C.stone);
  // side tower, with a little door nobody mentions
  k.rect(1050,222,128,390,'#f1e6d3',O);bricks(k,1050,230,128,220,7);cone(k,1114,224,160,132,C.ultra);k.rr(1100,262,28,52,[14,14,0,0],C.night,O);
  k.rr(1066,466,94,134,[46,46,0,0],C.shade,O);k.rr(1074,476,78,124,[38,38,0,0],side>.02?k.lin(0,476,0,600,'#ffd978','#f0a840'):C.ink,O);
  const a=Math.cos(side*2.0);k.layer({x:1152,y:600,sx:a||.01},()=>{k.rr(-78,-124,78,124,[38,38,0,0],a>0?'#a9713a':'#7d4f27',O);for(const q of [-90,-34])k.line([[-6,q],[-60,q]],C.ink,5);k.circle(-64,-60,5,C.leaf,{stroke:C.ink,width:2})});
  // gatehouse
  guard(k,GX,k.mix(400,268,up),.86,{shout,look});
  k.rect(GX-104,280,208,330,'#f1e6d3',O);bricks(k,GX-104,300,208,130,9);merlons(k,GX-116,252,232,5,'#f1e6d3');
  k.rr(GX-70,424,140,180,[70,70,0,0],C.shade,O);k.rr(GX-56,438,112,166,[56,56,0,0],C.night,O);k.layer({clip:c=>c.roundRect(GX-56,438,112,166,[56,56,0,0])},()=>{for(let i=0;i<5;i++)k.line([[GX-44+i*22,430],[GX-44+i*22,604]],C.gold,6);for(let i=0;i<6;i++)k.line([[GX-60,456+i*28],[GX+60,456+i*28]],C.gold,6)});
  k.circle(GX,520,19,C.red,O);k.circle(GX,516,5,C.ink);k.rect(GX-2,516,4,13,C.ink);
  if(snow>0)for(const [x,y,w] of [[GX-116,250,46],[GX-12,250,46],[GX+70,250,46],[1060,222,108]])k.ellipse(x+w/2,y,w/2+4,9*snow,'#ffffff',{stroke:C.ink,width:2});
  // the sign
  if(sign>0)k.layer({x:1113,y:440,scale:sign,rot:4*k.wave(.9)},()=>{for(const q of [-60,60])k.line([[q,-96],[q,-60]],C.ink,4);k.rr(-100,-64,200,72,6,C.red,O);k.rr(-93,-57,186,58,4,null,{stroke:C.leaf,width:2.5});k.text('Guest Wi-Fi',0,-15,{size:39,font:T,weight:700,fill:C.pale,max:174})});
}
export {castle,banderole,flower};
