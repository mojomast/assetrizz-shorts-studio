// Ink and cel planes for The Last Fry. All coordinates are local to the hip.
export const ink='#100e25',cream='#fff4ce',gold='#ffb432',blue='#36edff',red='#ff5931';
const tau=Math.PI*2;
export const mix=(a,b,u)=>a+(b-a)*u,clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x));
export function rand(i){const f=Math.sin(i*781.723+10.63)*17372.291;return f-Math.floor(f)}
export function brush(c){
 function layer(x,y,r,s,fn,sy=s){c.save();c.translate(x,y);c.rotate(r);c.scale(s,sy);fn();c.restore()}
 function paint(f,s,w=3){if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}}
 function poly(a,f,s,w){c.beginPath();for(let i=0;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);c.closePath();paint(f,s,w)}
 function line(a,s,w=2){c.beginPath();for(let i=0;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);paint(null,s,w)}
 function oval(x,y,a,b,f,s,w=3){c.beginPath();c.ellipse(x,y,a,b,0,0,tau);paint(f,s,w)}
 function rect(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
 function grad(y,h,...cols){const g=c.createLinearGradient(0,y,0,y+h);cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));return g}
 function glow(x,y,r,col){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');oval(x,y,r,r,g)}
 function type(text,x,y,w,h,color,stroke=ink,tilt=-.14){layer(x,y,0,1,()=>{c.font='1000 100px Impact,"Arial Black",sans-serif';c.textAlign='center';c.textBaseline='alphabetic';const m=c.measureText(text);c.transform(w/m.width,0,tilt*h/73,h/(m.actualBoundingBoxAscent||73),0,0);c.lineWidth=10;c.strokeStyle=stroke;c.fillStyle=color;if(stroke)c.strokeText(text,0,0);c.fillText(text,0,0)})}
 return {c,poly,line,oval,grad,glow,layer,rect,type};
}
const skin='#ffc18a',shade='#c96045',rim='#fff2bc',dark='#763547';
const palettes=[['#103c65','#1b74a1','#62ecf5','#0e203c'],['#9b1e2b','#e54723','#ffb330','#4b1630']];

// Matthew's beard, swept-back copper curls; Kyle's shaved sides and chestnut crest.
export function head(b,k,t,expression='angry',talk=0,power=0){
 const {poly:P,line:L,oval:E,layer:A,glow}=b;
 const hair=k?'#4c2025':'#76412b',lit=k?'#b94422':'#be743a',color=k?red:blue;
 const blink=(t+k*.93)%4.7<.105,ouch=expression==='hurt',shock=expression==='shock';
 P([-27,-7,-18,39,6,51,26,42,30,7],shade,ink,4);
 P([-32,-29,-15,-48,20,-45,42,-33,46,-4,53,5,47,9,47,26,27,43,8,43,-25,25,-37,8],skin,ink,3.6);
 P([-33,-20,-2,-36,10,-24,-3,-3,0,14,20,31,47,20,46,28,29,42,8,42,-31,23],shade);
 P([42,-27,46,-4,51,5,45,6,42,1],rim);
 P([11,1,25,6,13,10,3,8],'#e9895c');L([39,-3,48,5,41,7],dark,1.6);
 if(!k){
  P([-21,-5,-7,11,12,22,27,13,38,13,45,16,45,9,49,19,47,34,40,33,38,42,25,48,20,45,9,46,-13,36,-10,30,-20,27,-27,4],hair,ink,2.6);
  P([-11,17,9,34,28,40,24,45,-2,37,-16,27],ink);L([2,22,11,29,10,24,18,30],lit,1.9);
 }
 E(-24,3,10,14,skin,ink,3);L([-30,2,-25,-4,-20,3,-24,6],dark,2);
 const fringe=k?[-33,0,-44,-19,-41,-40,-49,-48,-26,-49,-33,-60,1,-54,-2,-66,18,-58,36,-68,32,-57,55,-59,45,-47,59,-43,38,-26,18,-22,24,-31,3,-25,-10,-18,-12,3,-19,-5,-26,-10]:[-33,0,-50,-6,-45,-16,-64,-22,-44,-32,-58,-45,-35,-43,-42,-58,-20,-52,-13,-68,6,-61,22,-68,24,-59,51,-62,42,-50,57,-44,39,-28,34,-18,28,-33,10,-16,13,-33,-4,-25,-16,-3,-21,-13];
 A(0,-20,Math.sin(t*8)*(.01+power*.04),1,()=>{
  P(fringe.map((v,i)=>i%2?v+20:v),hair,ink,3.6);
  P([-41,-22,-17,-24,-25,-32,2,-28,-4,-39,18,-31,30,-38,27,-30,49,-35,30,-22,9,-25,16,-18,-7,-23,-28,-15],lit);
  L([-43,-23,-27,-22,-32,-29,-18,-26],rim,1.5);
  if(!k)for(let i=0;i<3;i++)L([-26+i*19,-17,-15+i*19,-14,-20+i*19,-8],ink,2);
  else{P([-44,-16,-13,-9,-14,15,-25,8,-37,9],'#2a1524');L([-36,-6,-18,0],lit,2.5)}
 });
 if(blink||ouch)L([3,-7,28,-2,11,1],ink,3.6);
 else {
  const upper=shock?-19:-11;
  P([2,upper,20,upper+1,32,-4,24,2,12,2],cream,ink,2.3);
  E(22,shock?-7:-3.6,shock?3.3:4.6,shock?5.2:5.6,power>.5?color:ink,ink,1.4);E(23,-5,1.3,1.3,'white');
  P(shock?[0,-22,16,-28,32,-19,13,-22]:[0,-20,28,-10,35,-12,31,-6,14,-9],ink);
  L([36,-8,40,-14,44,-12],ink,2.6);
  if(power>.6)glow(24,-5,21,color+'a0');
 }
 if(talk||ouch){const h=ouch?7:3+talk*10;P([16,19,42,15,40,18+h,27,20+h],dark,ink,2.3);P([19,19,41,16,39,19,24,21],'#fff6dc');if(h>7)P([27,18+h,34,14+h,39,15+h,38,17+h],'#ff7057')}
 else L([22,expression==='smile'?16:22,30,21,42,18],ink,2.6);
 for(let i=0;i<3;i++)L([3+i*4,6,0+i*4,11],dark,1.3);
 L([-35,-45,-41,-58,-21,-52],power>.4?color:'#ffbd76',2.1);
}

// Absolute joints avoid inverse-kinematic flips at full extension. Pelvis is (0,0).
// neck, rear elbow/fist, front elbow/fist, rear knee/foot, front knee/foot, chin pitch
export const poses={
 guard:[13,-112,-49,-62,3,-81,66,-75,82,-124,-55,63,-105,149,61,49,76,147,.015],
 wind:[-36,-103,-100,-57,-90,-3,32,-79,86,-128,-72,61,-106,132,43,55,82,132,-.22],
 cross:[66,-93,6,-39,-62,-34,126,-99,209,-118,-75,36,-146,107,74,27,57,106,.15],
 jab:[47,-109,0,-57,43,-88,117,-113,192,-128,-65,52,-121,127,64,35,67,126,.08],
 hook:[68,-87,13,-33,-49,-31,137,-58,186,-99,-77,37,-127,112,75,25,57,111,.22],
 elbow:[41,-103,-29,-53,-31,-123,130,-91,65,-124,-62,55,-92,139,63,42,89,135,.15],
 upper:[71,-92,1,-25,-65,-31,137,-71,164,-159,-76,25,-148,81,72,24,87,98,-.34],
 kick:[-86,-80,-129,-21,-187,1,-8,-93,39,-139,-31,79,-81,150,94,-51,192,-107,-.28],
 axe:[-27,-105,-98,-71,-151,-111,43,-103,66,-173,-52,65,-115,133,91,11,167,85,-.05],
 evade:[-78,-83,-90,-29,-139,16,-16,-57,42,-99,-68,53,-117,117,77,31,111,117,-.42],
 block:[0,-101,-14,-61,44,-126,68,-57,64,-147,-59,62,-93,134,72,43,84,134,.24],
 hit:[-60,-93,-106,-39,-166,-61,12,-73,71,-49,-62,67,-44,138,66,40,111,107,-.56],
 curl:[66,-69,-5,-21,34,14,100,-7,48,27,-9,76,-53,138,75,22,49,97,.5],
 fly:[83,-65,10,-91,-55,-80,133,-65,198,-86,-65,47,-149,53,61,37,-8,91,.35],
 thrust:[42,-101,103,-81,179,-103,104,-53,177,-80,-75,48,-132,91,63,66,22,124,.22],
 gather:[6,-111,-67,-51,-12,-75,84,-54,40,-115,-62,56,-106,139,57,52,80,139,.16],
 power:[0,-125,-73,-53,-86,12,85,-67,96,-3,-52,69,-84,148,56,61,92,148,-.15],
 fall:[-21,-119,-75,-141,-107,-208,68,-112,123,-134,-21,84,30,155,74,18,98,97,.28],
 kneel:[68,-85,4,-25,-42,8,109,-26,84,35,-52,60,-120,48,76,-22,101,54,.47],
 rest:[6,-122,-43,-47,-53,12,58,-43,64,28,-30,78,-54,161,38,77,45,161,.06]
};
export const interp=(from,to,u)=>from.map((a,i)=>mix(a,to[i],u));
function limb(b,from,mid,end,width,k,boot,near){
 const {layer:A,poly:P,line:L,oval:E}=b;const [base,light,trim,deep]=palettes[k];
 const fabric=boot?(near?'#2c3256':'#20203e'):(near?base:deep);
 function part(x,y,X,Y,w,hand){const len=Math.hypot(X-x,Y-y);A(x,y,Math.atan2(Y-y,X-x),1,()=>{
  P([-6,-w*.68,10,-w,len*.6,-w*.92,len+4,-w*.58,len+7,w*.59,len*.73,w*.91,len*.43,w*.73,4,w,-9,w*.5],fabric,ink,4);
  P([0,w*.2,len*.53,w*.41,len*.44,0,len*.99,w*.48,len,w*.68,len*.64,w*.79,0,w*.65],ink);
  P([7,-w*.84,len*.57,-w*.84,len*.87,-w*.5,len*.48,-w*.42,11,-w*.17],boot?'#454d72':light);
  L([3,-w*.8,len*.48,-w*.91,len*.63,-w*.77],trim,2.6);
  if(hand){P([len-24,-w*.89,len,-w*.65,len,w*.59,len-24,w*.87],trim,ink,3);for(let i=0;i<3;i++)L([len-20+6*i,-w*.62,len-15+i*6,w*.54],deep,1.7)}
 })}
 part(...from,...mid,width,false);part(...mid,...end,width*.86,true);
 const [x,y]=end;
 if(boot){A(x,y,clamp((70-y)/140)*-.67,1,()=>{
   P([-18,-13,10,-17,23,-4,48,2,54,14,50,20,-17,18,-23,9],deep,ink,4);
   P([-20,10,50,10,53,17,-18,18],cream,ink,2);P([-13,-8,0,-11,30,3,13,4],trim);L([0,1,7,-6,13,3,19,-2],cream,2.5);
 })}else{A(x,y,Math.atan2(y-mid[1],x-mid[0]),1,()=>{
   P([-9,-13,4,-21,20,-18,25,-11,25,11,12,18,-4,15,-12,7],skin,ink,3.7);P([1,0,24,-5,24,9,9,15,-5,10],shade);
   P([-7,11,5,-2,18,2,13,9,4,9,1,16],skin,ink,2.2);L([8,-16,19,-14,19,-9],rim,3);
   for(let i=0;i<3;i++)L([18,-7+i*5,25,-7+i*5],ink,1.5);
 })}
}
export function fighter(b,k,t,x,y,size,facing,pose,{angle=0,power=0,talk=0,face='angry',alpha=1,headTilt=0}={}){
 const {c,layer:A,poly:P,line:L,oval:E}=b;const p=typeof pose==='string'?poses[pose]:pose;
 const [base,light,trim,deep]=palettes[k],at=i=>[p[i],p[i+1]],n=at(0),axis=Math.atan2(n[0],-n[1]);
 const shoulder=side=>[n[0]+side*33*Math.cos(axis)-14*Math.sin(axis),n[1]+side*33*Math.sin(axis)+14*Math.cos(axis)];
 A(x,y,angle,size*facing,()=>{
  c.globalAlpha*=alpha;c.lineJoin='round';c.lineCap='round';
  limb(b,[-16,0],at(10),at(12),27,k,true,false);
  limb(b,shoulder(-1),at(2),at(4),20,k,false,false);
  limb(b,[13,0],at(14),at(16),26,k,true,true);
  A(0,0,axis,1,()=>{
   const h=Math.hypot(...n);
   const flutter=Math.sin(t*16+k)*14;
   P([-20,-h,-93,-h-15+flutter,-116,-h-4+flutter,-168,-h+18+flutter,-107,-h+22+flutter,-36,-h+26],trim,ink,3);
   P([-33,-h,-92,-h+flutter,-165,-h+18+flutter,-97,-h+11+flutter],light);
   P([-36,14,-32,-28,-51,-74,-41,-h+5,-13,-h-9,29,-h-4,49,-94,39,-51,29,-31,37,8,0,23],base,ink,5);
   P([-33,6,-24,-21,-43,-75,-34,-h+7,-13,-h+18,6,-54,-20,-62,15,-29,-13,-36,26,3],deep);
   P([0,-h+10,36,-h+12,41,-81,20,-47,8,-61,21,-68,-2,-75],light);
   P([-38,-h,-12,-h-15,28,-h-12,43,-h+3,12,-h+25,-20,-h+18],trim,ink,4);
   P([-30,-h,1,-h+4,27,-h,11,-h+17],base);
   P([-38,-16,34,-19,36,-1,-38,7],ink);P([-38,-10,32,-16,34,-9,-38,0],trim);
   L([0,-h+23,10,-68,5,-26],trim,2.3);L([-33,-40,-21,-30,8,-26],ink,3.3);
   E(-13,-70,14,14,cream,ink,2);P(k?[-19,-81,-19,-58,-12,-67,-6,-60,-8,-69,-5,-78,-13,-72]:[-22,-63,-18,-78,-13,-71,-7,-78,-4,-63,-9,-64,-9,-70,-13,-66,-17,-71,-17,-63],ink);
  });
  A(n[0]+4,n[1]-34,p[18]+headTilt,.92,()=>head(b,k,t,face,talk,power));
  limb(b,shoulder(1),at(6),at(8),20,k,false,true);
 },size);
}
