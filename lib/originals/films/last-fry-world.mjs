import {cream,blue,red,ink,gold,rand,clamp,mix} from './last-fry-art.mjs';
const tau=Math.PI*2;
export function sky(b,t,alt=0,travel=0){
 const {rect:R,poly:P,oval:E,line:L,layer:A,grad:G,glow}=b;
 R(-1800,-1700,4900,4000,alt>.48?G(-120,1030,'#0b0731','#373080','#ec5e8d','#ffd877'):G(-160,950,'#291852','#a63363','#f87152','#ffcd74'));
 const sx=884-195*alt-Math.sin(t*.18)*38;
 glow(sx,317,380,'#ffe7589c');E(sx,317,151,151,G(168,310,'#ffffcd','#ffc074','#f26d5d'));
 for(let j=0;j<9;j++)R(sx-164,351+j*13,328,j+.6,'#ed6b6773');
 for(let i=0;i<60;i++){
   const x=(rand(i+327)*4100+4100*100-t*12-travel*.25)%4100-1500,y=rand(i+51)*1130-290;
   const w=rand(i+723)*355+60;P([x,y,x+w*.17,y-4,x+w*.54,y-7,x+w*.6,y-23,x+w*.71,y-13,x+w*.84,y-14,x+w,y-9,x+w*.44,y+5],i%2?'#ffc29452':'#59165447');
 }
 for(let j=0;j<3;j++){
  const base=427+80*j+alt*(532+j*90),color=['#713456','#422651','#211738'][j];
  for(let i=-18;i<=32;i++){
   const w=70+j*10,x=i*w-((travel*(j+1)*.25)%w),y=base-182*rand(i*7+j*158);
   R(x,y,w-3,700,color);R(x,y,w-4,4,'#ff926586');R(x+7,y-15,w*.35,16,color);
   if(i%4===0){L([x+w*.7,y,x+w*.7,y-76],color,3);E(x+w*.7,y-76,2,2,'#ffc696')}
   for(let l=0;l<6;l++)if(rand(l+i*109+j)> .4)R(x+7+(l%3)*19,y+10+Math.floor(l/3)*16,12,5,j===2?'#ffa76a':'#ff9d675e');
  }
 }
 if(alt>.3)for(let i=0;i<20;i++){
  const x=(rand(i+660)*3900+390000-t*43-travel)%3900-1400,y=502+rand(33+i)*364;
  E(x,y,183,64,'#845486');E(x-48,y-28,130,64,'#ad648e');E(x-89,y-46,84,55,'#f89b8d');E(x-88,y-55,76,40,'#ffbd96');
 }
}
export function roof(b,t,broken=false){
 const {rect:R,poly:P,oval:E,line:L,layer:A,grad:G,type}=b;
 R(-2000,475,5400,150,'#18102c');R(-2100,475,5480,8,'#ffa06f');
 for(let i=-8;i<15;i++){R(i*137,410,8,86,ink);R(i*137,410,2,73,'#b75961')}
 L([-1700,409,3010,409],ink,7);L([-1700,404,3010,404],'#ff9760',2);
 R(-1700,503,4600,2000,G(503,337,'#77516b','#402b58','#19162e'));L([-1580,504,3160,504],'#e48271',3);
 for(let j=-20;j<21;j++)L([640+j*95,504,640+j*700,1230],'#1b142d',2);
 for(const y of [516,539,580,651,778]){L([-1800,y,2970,y],ink,4);L([-1800,y+3,2970,y+3],'#ed847850',2)}
 for(let i=0;i<38;i++){const x=rand(i)*1620-150,y=rand(i+44)*324+521;P([x,y,x+rand(i+12)*75,y-3,x-21,y+3],'#150d2c68')}
 A(100,356,broken?-.36:0,1,()=>{
  R(-167,-78,309,160,ink);R(-156,-66,287,129,'#c53243');R(-148,-58,274,112,ink);
  type('FRY',-21,29,193,72,'#ffdf8c');R(-134,67,18,144,ink);R(83,63,18,138,ink);
  for(let i=0;i<11;i++){E(-140+i*27,-69,3.7,3.7,'#ffcc6f');E(-140+i*27,64,3.7,3.7,'#ffcc6f')}
 });
 for(const x of [1070,1173]){R(x,388,99,126,ink);R(x+6,394,84,112,'#373151');E(x+48,449,37,37,ink);A(x+48,449,t*2,1,()=>{for(let i=0;i<4;i++)A(0,0,i*tau/4,1,()=>P([1,2,3,-30,19,-22,10,0],'#615379'))});E(x+48,449,6,6,'#ff9c6c')}
 if(broken){E(634,594,264,51,'#110e24');for(let i=0;i<35;i++){const a=tau*i/35,d=150+142*rand(i*12);A(632+Math.cos(a)*d,590+Math.sin(a)*d*.22,a,.8+rand(i),()=>{P([-38,0,2,-16,35,1,3,8],'#34233d',ink,2);L([-26,-6,1,-15,24,-5],'#df7464',2);L([0,0,36,7,57,-2,107,16],ink,2)})}}
}
export function speed(b,t,x,y,opacity=.6,direction=0){
 const {c,layer:A,poly:P}=b;c.save();c.globalAlpha*=opacity;
 for(let i=0;i<76;i++){
  const a=rand(i+29)*tau,d=(rand(i+141)+t*2.3)%1,clr=i%4?cream:ink;
  if(direction){const X=direction>0?1280-2100*d:2100*d-150,Y=rand(i*43)*741;P([X,Y,X+direction*415,Y-2,X+direction*497,Y+rand(i)*5],clr)}
  else A(x,y,a,1,()=>{const v=227+d*569;P([v,0,v+540,-2-i%6,v+530,i%5],clr)});
 }c.restore();
}
export function aura(b,x,y,r,t,k,power){
 const {c,layer:A,poly:P,line:L,glow,oval:E}=b;const col=k?red:blue;
 A(x,y,0,r,()=>{c.globalAlpha*=power;glow(0,-45,350,col+'b5');
  for(let j=0;j<3;j++){
   const points=[-30,169,-103,151,-143,71];
   for(let i=0;i<=30;i++){const angle=Math.PI+i*Math.PI/30;const d=1-.14*j+(i%2?-.23:rand(i+Math.floor(t*17)*83)*.24);points.push(Math.cos(angle)*d*162+Math.sin(i*3+t*16)*13,54+Math.sin(angle)*d*365)}
   P([...points,126,116,68,152],j===0?col+'bd':j===1?(k?'#ffb12ddb':'#85fcffde'):'#ffffd6',j===0?cream:null,2);
  }
  for(let j=0;j<18;j++){const px=rand(j*31)*362-181,py=180-580*((t*1.5+rand(j))%1);P([px,py,px+4,py-4,px+7,py-38],j%2?cream:col)}
  for(let j=0;j<3;j++){const a=rand(j+Math.floor(t*12));const p=[];for(let i=0;i<10;i++)p.push((j%2?-1:1)*(129+rand(i+11*j+Math.floor(t*14))*69),152-i*43-a*84);L(p,col,5);L(p,cream,1.5)}
 });
}
export function burst(b,x,y,age,k,amp=1){
 if(age<0||age>.64)return;
 const {layer:A,poly:P,line:L,oval:E,c,glow}=b;const col=k?red:blue;
 A(x,y,age*.57,amp,()=>{
  c.globalAlpha*=1-clamp(age/.64);const radius=18+age*610;
  glow(0,0,Math.max(8,163-age*430),'#fffed9ec');E(0,0,radius,radius*.78,null,cream,Math.max(1,10-age*23));
  if(age<.22)for(let j=0;j<2;j++){
   let pts=[];for(let i=0;i<28;i++){let a=i*tau/28,len=(i%2?19:78+124*rand(i+11))*[1,.67][j]*(1-age*2);pts.push(Math.cos(a)*len,Math.sin(a)*len)}P(pts,j?'#fffde8':col,j?gold:ink,2)
  }
  for(let i=0;i<24;i++)A(0,0,rand(233+i)*tau,1,()=>{
    const d=radius*(.31+rand(88+i)*1.63);P([d,0,d+44+118*rand(i),-8,d+24,5],i%2?cream:gold);
  });
 });
}
export function smoke(b,t,x,y,n=17,s=1){
 const {c,layer:A,oval:E}=b;if(t<=0||t>2.7)return;
 A(x,y,0,s,()=>{c.globalAlpha*=1-clamp((t-.5)/2.2);
 for(let i=0;i<n;i++){const d=(2*rand(i*47)-1)*Math.sqrt(t)*421,h=rand(59+i)*146*t,R=(18+55*rand(i+201))*Math.min(2.1,Math.sqrt(t)*1.4);E(d,-h,R,R*.71,'#b4656d');E(d-6,-h-R*.24,R*.88,R*.62,'#ffc790');E(d-11,-h-R*.63,R*.51,R*.27,'#fff0b9')}
 for(let i=0;i<28;i++){A((rand(i*23)-.5)*816*t,420*t*t-rand(i+36)*830*t,t*i*2,.48+rand(i),()=>{b.poly([-13,-4,-3,-16,16,-1,4,19,-16,6],'#573147',ink,2);b.poly([-13,-4,-3,-16,16,-1,7,0],'#ff9567')})}
 });
}
export function fry(b,x,y,a,s,split=0){
 b.layer(x,y,a,s,()=>{b.glow(0,0,193,'#ffc22d5a');for(let i of [-1,1])b.layer(0,(7+split)*i,i*split*.002,1,()=>{
  b.poly([-87,-5,-53,-9,-6,-6,24,-10,90,-6,83,6,7,9,-88,7],gold,ink,split?2:1);b.line([-84,-4,-33,-6,-8,-3,19,-6,86,-4],cream,3);
  for(let j=0;j<9;j++)b.oval(rand(j*13+i)*156-78,rand(j+3)*7-2,1.7,1.4,cream);
 })});
}
export function tray(b,x,y,s){b.layer(x,y,0,s,()=>{b.oval(7,36,219,37,'#190b29aa');b.poly([-223,-10,-161,-84,168,-84,223,-10,205,29,-199,30],'#db3031',ink,6);b.poly([-215,-9,-159,-77,160,-77,211,-9,185,1,-197,1],'#ffcc8a',ink,3);for(let i=0;i<9;i++)b.poly([-170+i*42,-66,-148+i*42,-66,-162+i*42,-49,-184+i*42,-49],'#e84832');b.line([-208,4,205,4],cream,5)})}
export function gull(b,x,y,s,t){b.layer(x,y,0,s,()=>{
 const {poly:P,oval:E,line:L,layer:A}=b;const h=Math.sin(t*14)*.64;
 P([-78,-1,-151,-22,-127,0,-151,21,-54,12],'#c1c9db',ink,4);E(0,0,101,48,cream,ink,4);E(70,-29,52,47,cream,ink,5);
 P([98,-29,146,-13,166,9,101,-5],gold,ink,5);E(91,-43,8,9,ink);L([70,-61,107,-42],ink,6);
 A(-5,-2,h,1,()=>{P([48,-6,-34,-93,-175,-159,-129,-90,-185,-113,-122,-54,-156,-55,-68,-11,-81,-4,-35,18],cream,ink,5);P([-174,-158,-97,-119,-119,-81],'#282538')});
 fry(b,139,12,.67,.64,6)
})}
