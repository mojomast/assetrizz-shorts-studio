// Props copied from lib/commercials/ads/real-human.mjs (harvest: do not edit the original).

const PINK='#ff2f92',BLUE='#27b4ff',VIO='#a45bff',WHITE='#fff3fb',SER='Cardo';
const G={A:[60,'M0 100L30 0L60 100M12 62H48'],B:[58,'M30 48H0V0H30Q53 0 53 24Q53 48 30 48Q58 48 58 74Q58 100 30 100H0V48'],C:[62,'M62 22Q54 0 34 0Q0 0 0 50Q0 100 34 100Q54 100 62 78'],D:[62,'M0 0V100H24Q62 100 62 50Q62 0 24 0Z'],
  E:[50,'M50 0H0V100H50M0 48H42'],F:[48,'M48 0H0V100M0 48H40'],G:[62,'M62 22Q54 0 34 0Q0 0 0 50Q0 100 34 100Q62 100 62 56H38'],H:[58,'M0 0V100M58 0V100M0 48H58'],I:[4,'M2 0V100'],K:[56,'M0 0V100M54 0L2 56M20 38L56 100'],L:[46,'M0 0V100H46'],
  M:[72,'M0 100V0L36 62L72 0V100'],N:[58,'M0 100V0L58 100V0'],O:[68,'M34 0Q68 0 68 50Q68 100 34 100Q0 100 0 50Q0 0 34 0Z'],P:[56,'M0 100V0H30Q56 0 56 28Q56 56 30 56H0'],R:[56,'M0 100V0H30Q56 0 56 28Q56 56 30 56H0M28 56L56 100'],
  S:[56,'M53 18Q46 0 28 0Q2 0 2 25Q2 46 28 50Q56 54 56 76Q56 100 28 100Q6 100 0 80'],T:[56,'M0 0H56M28 0V100'],U:[58,'M0 0V66Q0 100 29 100Q58 100 58 66V0'],W:[84,'M0 0L21 100L42 26L63 100L84 0'],Y:[56,'M0 0L28 50L56 0M28 50V100'],
  0:[56,'M28 0Q56 0 56 50Q56 100 28 100Q0 100 0 50Q0 0 28 0Z'],1:[22,'M0 20L22 0V100'],5:[54,'M50 0H8L4 44Q16 36 28 36Q54 36 54 68Q54 100 26 100Q6 100 0 82'],9:[54,'M54 34Q54 66 28 66Q0 66 0 33Q0 0 28 0Q54 0 54 34Q54 82 22 100'],
  '?':[52,'M0 22Q4 0 26 0Q52 0 52 26Q52 44 26 56V72M26 98V100'],'!':[4,'M2 0V68M2 98V100'],'’':[4,'M2 0V20'],'.':[4,'M2 98V100'],'-':[28,'M0 52H28'],' ':[24,'']};
const paths={};const pathOf=ch=>paths[ch]??=new Path2D(G[ch]?.[1]??(()=>{throw Error('No tube letter '+ch)})());
const GAP=20,wide=s=>[...s].reduce((a,c)=>a+G[c][0]+GAP,-GAP);
function tube(k,path,color,on,w,bright=1){                                             // glass first, then the gas
  const c=k.ctx;c.lineCap='round';c.lineJoin='round';const st=(col,wd,a)=>{c.globalAlpha=base*a;c.strokeStyle=col;c.lineWidth=wd;c.stroke(path)},base=c.globalAlpha;
  st('#0a0618',w*1.35,.55);st('#6f5f92',w*.8,.4);st('#b9a9d8',w*.16,.35);
  if(on>.01){c.globalCompositeOperation='lighter';[[7,.05],[4.6,.08],[3,.13],[1.9,.24]].forEach(([m,a])=>st(color,w*m,a*on*bright));c.globalCompositeOperation='source-over';st(color,w*1.08,on);st(WHITE,w*.46,.95*on)}
  c.globalAlpha=base;
}
const strike=(k,at,i)=>{const u=k.t-at;if(u<0)return 0;if(u<.05)return .75;if(u<.1)return .15;if(u<.16)return .9;if(u<.2)return .4;return .93+.07*Math.sin(k.t*9+i*2.1)};
function neon(k,str,x,y,h,color,{at=0,stagger=.035,align='left',w=9,lazy=-1,off=Infinity}={}){
  const s=h/100,W=wide(str)*s;let cx=align==='center'?x-W/2:align==='right'?x-W:x;const x0=cx;
  [...str].forEach((ch,i)=>{let on=strike(k,at+i*stagger,i);if(i===lazy&&on)on*=.35+.65*Math.abs(Math.sin(k.t*2.3))**.4;if(k.t>=off)on=0;if(ch!==' ')k.layer({x:cx,y:y-h,scale:s},()=>tube(k,pathOf(ch),color,on,w));cx+=(G[ch][0]+GAP)*s});
  if(k.t>at+.15&&k.t<off)k.text(str,x0,y,{size:h*1.25,font:'Inter',align:'left',fill:'#00000000',max:W});return W;
}
const glow=(k,x,y,r,c,a=.5)=>k.layer({blend:'lighter',alpha:a},()=>k.circle(x,y,r,k.rad(x,y,r,[0,c],[.35,c+'66'],[1,c+'00'])));
function handset(k,x,y,s,rot,{lit=0}={}){k.layer({x,y,scale:s,rot},()=>{if(lit)glow(k,0,0,130,PINK,.4*lit);const c=k.ctx;c.beginPath();c.moveTo(-78,-8);c.bezierCurveTo(-60,-44,60,-44,78,-8);c.lineTo(82,20);c.bezierCurveTo(74,34,42,34,36,20);c.lineTo(32,2);c.bezierCurveTo(20,-8,-20,-8,-32,2);c.lineTo(-36,20);c.bezierCurveTo(-42,34,-74,34,-82,20);c.closePath();
  k.ink(k.lin(0,-38,0,32,[0,'#ff8cc4'],[.35,'#e01f78'],[1,'#5c0b46']),{stroke:'#1c0630',width:4});c.beginPath();c.moveTo(-66,-12);c.bezierCurveTo(-50,-33,50,-33,66,-12);k.ink(null,{stroke:'#ffe1f0',width:4,alpha:.85})})}
function phone(k,x,y,s,{off=true,ring=0}={}){k.layer({x,y,scale:s,rot:ring*Math.sin(k.t*60)*2},()=>{const c=k.ctx;k.ellipse(0,54,116,14,'#05020f99');c.beginPath();c.moveTo(-54,-40);c.lineTo(54,-40);c.bezierCurveTo(66,-10,98,16,104,52);c.lineTo(-104,52);c.bezierCurveTo(-98,16,-66,-10,-54,-40);c.closePath();k.ink(k.lin(-90,-40,90,52,[0,'#ff7dbb'],[.4,'#d81b70'],[1,'#4a083c']),{stroke:'#1c0630',width:4});
  [[-46,-58],[30,-58]].forEach(([a,b])=>k.rr(a,b,16,22,5,'#e94a93',{stroke:'#1c0630',width:3}));k.circle(0,8,34,'#fbe6f4',{stroke:'#1c0630',width:3});for(let i=0;i<10;i++){const a=(i*30-60)*Math.PI/180;k.circle(24*Math.cos(a),8+24*Math.sin(a),4.6,'#4a083c')}k.circle(0,8,12,'#d81b70');k.line([[-62,20],[-82,44]],'#ffd3ea',3,{alpha:.6});if(!off)handset(k,0,-62,1,0)})}
function table(k,x,y){k.rect(x-7,y,14,150,k.lin(x-7,0,x+7,0,'#ff8cc4','#2a0f4c'));k.ellipse(x,y+4,136,22,'#0c0522');k.ellipse(x,y,136,22,k.lin(x-136,0,x+136,0,'#6c2a94','#ff6cae','#3a1666'),{stroke:'#1c0630',width:3})}
function mug(k,x,y,s){k.layer({x,y,scale:s},()=>{k.arc(48,-40,24,0,180,{stroke:'#0b041c',width:19});k.arc(48,-40,24,0,180,{stroke:'#efe2f4',width:12});k.rr(-48,-86,96,90,[4,4,18,18],k.lin(-48,0,48,0,[0,'#9ad9ff'],[.2,'#fff8ff'],[.7,'#f1ddf0'],[1,'#ff8fc6']),{stroke:'#0b041c',width:4});k.ellipse(0,-86,48,11,'#fff8ff',{stroke:'#0b041c',width:4});k.ellipse(0,-85,39,7,'#5b2c1c');k.text('GREG',-1,-30,{size:29,weight:800,fill:'#4a1f86',quiet:true})});steam(k,x,y-96*s,s)}
function steam(k,x,y,s){for(let i=0;i<3;i++){const u=(k.t*.38+i/3)%1,c=k.ctx;c.beginPath();for(let q=0;q<=12;q++)c.lineTo(x+(i-1)*17*s+Math.sin(q*.55+k.t*2.2+i*2)*(5+q*.9)*s,y-(q*9+u*34)*s);k.ink(null,{stroke:k.lin(0,y,0,y-150*s,[0,'#ffd9f000'],[.35,'#ffe6f6aa'],[1,'#ffd9f000']),width:8*s,alpha:Math.sin(u*Math.PI)})}}
export {handset,phone,table,mug,neon};
