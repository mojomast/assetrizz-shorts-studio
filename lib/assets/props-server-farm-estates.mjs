// Props copied from lib/commercials/ads/server-farm-estates.mjs (harvest: do not edit the original).

const GREEN='#1d4a39',MID='#4d8460',LEAF='#8fb07f',CREAM='#f6ead2',WALL='#eadbbd',CLAY='#c9633f',PEACH='#e8a57e',DARK='#0c211d',BLACKOUT=14.1,TAU=Math.PI*2;
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const blend=(a,b,u)=>{const x=hex(a),y=hex(b);return `#${x.map((v,i)=>Math.round(v+(y[i]-v)*u).toString(16).padStart(2,'0')).join('')}`};
const corners=(k,x,y,w,h,r,fill)=>{k.ctx.beginPath();k.ctx.roundRect(x,y,w,h,r);k.ink(fill)};
function fan(k,x,y,r,spin,q,surge=0){
  k.circle(x,y,r+7,q('#cbb88f'));k.circle(x,y,r,q('#2b4a40'));
  k.layer({x,y,rot:spin},()=>{for(let i=0;i<6;i++){k.ctx.rotate(TAU/6);k.ctx.beginPath();k.ctx.moveTo(0,0);k.ctx.bezierCurveTo(r*.25,-r*.2,r*.55,-r*.95,r*.12,-r*.94);k.ctx.bezierCurveTo(-r*.3,-r*.9,-r*.2,-r*.3,0,0);k.ink(q('#6f8f7f'))}});
  for(const v of [.38,.7])k.circle(x,y,r*v,null,{stroke:q('#d9c9a3'),width:2});k.line([[x-r,y],[x+r,y]],q('#d9c9a3'),2);k.line([[x,y-r],[x,y+r]],q('#d9c9a3'),2);k.circle(x,y,r*.17,q('#d9c9a3'));
  if(surge>.02)k.circle(x,y,r+4,null,{stroke:'#9cf5b8',width:4,alpha:surge});
}
function tree(k,x,y,s,q,i=0){const sway=Math.sin(k.t*5+i*1.7)*5;k.layer({x,y,scale:s},()=>{const c=k.ctx;c.beginPath();c.moveTo(-8,0);c.quadraticCurveTo(-6,-70,-44+sway,-128);c.lineTo(-32+sway,-130);c.quadraticCurveTo(6,-70,9,0);k.ink(q('#8a5a3c'));
  [[-52,-138,52],[-96,-152,40],[-20,-160,40],[-70,-178,40],[-134,-158,24]].forEach(([a,b,r],j)=>k.ellipse(a+sway*(1+j*.2),b,r*1.18,r,q(j%2?'#5f9670':MID)));k.ellipse(-60+sway,-172,30,16,q(LEAF),{alpha:.7});for(let j=0;j<4;j++){const u=(k.t*.9+j/4+i*.13)%1;k.layer({x:-130-u*170,y:-150+Math.sin(u*9+j)*14+u*40,rot:u*500,alpha:1-u},()=>k.ellipse(0,0,8,4,q(MID)))}})}
function win(k,x,y,w,h,q,lit){const L=blend(q('#5d8a7f'),'#ffd98a',lit);k.rr(x-5,y-5,w+10,h+10,3,q('#fffaf0'));k.rect(x,y,w,h,k.lin(x,y,x+w,y+h,L,blend(q('#40695f'),'#ffbf5c',lit)));k.poly([[x,y+h*.7],[x+w*.55,y],[x+w*.8,y],[x,y+h]],'#ffffff',{alpha:.16+.1*lit});k.rect(x+w/2-2,y,4,h,q('#fffaf0'));k.rect(x,y+h*.45,w,4,q('#fffaf0'));k.rr(x-9,y+h+5,w+18,8,2,q(CLAY));for(let i=0;i<5;i++)k.circle(x+4+i*(w-8)/4+Math.sin(k.t*7+i)*1.5-3,y+h+2,6,q(i%2?PEACH:LEAF))}
function roof(k,pts,x0,x1,y0,y1,q){k.layer({clip:c=>{pts.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath()}},()=>{k.rect(x0,y0,x1-x0,y1-y0,q(CLAY));for(let y=y0,r=0;y<y1;y+=15,r++)for(let x=x0-(r%2)*13;x<x1;x+=26){k.rr(x+1,y,24,19,8,q(['#c9633f','#d1704b','#bd5936'][Math.floor(k.rnd(Math.round((x-x0)/13),r)*3)]));}k.rect(x0,y0,x1-x0,16,'#000000',{alpha:.1})})}
function cottage(k,x,y,q,lit,{s=1}={}){k.layer({x,y,scale:s},()=>{
  k.ellipse(0,4,300,16,'#17352a',{alpha:.22});
  k.rr(120,-330,38,110,3,q('#b5532f'));k.rr(114,-338,50,14,3,q('#8f3f22'));for(let j=0;j<8;j++){const u=(k.t*.8+j/8)%1;k.circle(136-u*230,-350-Math.sin(u*3)*16,8+u*20,q('#fffaf0'),{alpha:.7*(1-u)})}
  k.rect(-225,-178,450,178,q('#fbf3e2'));k.rect(-225,-178,450,16,'#7a5a3a',{alpha:.2});
  roof(k,[[-256,-168],[-196,-286],[196,-286],[256,-168]],-262,262,-286,-166,q);
  // front gable
  k.poly([[-190,0],[-190,-186],[-100,-296],[-10,-186],[-10,0]],q('#fffaf0'));k.poly([[-190,-186],[-100,-296],[-10,-186],[-10,-162],[-100,-272],[-190,-162]],'#7a5a3a',{alpha:.18});
  k.line([[-212,-168],[-100,-306],[12,-168]],q('#a84a2a'),17,{join:'miter'});k.circle(-100,-222,17,q(GREEN));k.circle(-100,-222,11,blend(q('#5d8a7f'),'#ffd98a',lit));
  win(k,-150,-150,100,78,q,lit);win(k,18,-142,58,64,q,lit);win(k,164,-142,46,64,q,lit);
  corners(k,96,-120,48,120,[22,22,0,0],q(GREEN));k.circle(131,-54,3.5,q('#f0c869'));k.rect(90,-4,60,6,q('#cbb88f'));k.circle(120,-78,10,null,{stroke:q(LEAF),width:6});
  for(let i=0;i<15;i++)k.circle(-232+i*4.5%40+Math.sin(i*4)*10,-6-i*11,13-i*.45,q(i%3?MID:LEAF));
  [-180,-140,-60,-20,40,190,216].forEach((a,i)=>k.ellipse(a,-6,27,17,q(i%2?MID:'#5f9670')));
  // a flag which has never once been still
  k.rect(236,-250,5,250,q('#fffaf0'));const c=k.ctx;c.beginPath();c.moveTo(238,-246);for(let i=0;i<=8;i++)c.lineTo(238-i*12,-246+Math.sin(k.t*14-i*.9)*i*1.1);for(let i=8;i>=0;i--)c.lineTo(238-i*12,-200+Math.sin(k.t*14-i*.9)*i*1.1);c.closePath();k.ink(q(CLAY));
})}
function villa(k,x,y,q,lit){k.layer({x,y},()=>{
  k.ellipse(0,4,330,14,'#17352a',{alpha:.2});k.rect(-250,-150,500,150,q('#fbf3e2'));k.rect(-70,-262,330,116,q('#fffaf0'));k.rect(-90,-276,370,20,q(CLAY));k.rect(-280,-164,370,20,q(CLAY));k.rect(-70,-256,330,12,'#7a5a3a',{alpha:.18});k.rect(-250,-144,340,12,'#7a5a3a',{alpha:.18});
  win(k,-30,-232,120,62,q,lit);win(k,130,-232,90,62,q,lit);
  const L=blend(q('#5d8a7f'),'#ffd98a',lit);for(let i=0;i<4;i++){k.rect(-226+i*74,-122,68,122,q('#fffaf0'));k.rect(-221+i*74,-117,58,117,k.lin(0,-117,0,0,L,blend(q('#40695f'),'#ffbf5c',lit)));k.poly([[-221+i*74,-40],[-180+i*74,-117],[-168+i*74,-117],[-221+i*74,-12]],'#ffffff',{alpha:.18})}
  k.rr(130,-112,52,112,3,q(GREEN));k.circle(172,-54,3.5,q('#f0c869'));win(k,204,-104,30,58,q,lit);[-245,-262,100,240,262].forEach((a,i)=>k.ellipse(a,-8,26,20,q(i%2?MID:'#5f9670')));
})}
function mailbox(k,x,y,q,droop){k.layer({x,y},()=>{k.rect(-5,-70,10,70,q('#8a5a3c'));k.layer({y:-70,rot:-droop},()=>{corners(k,-34,-34,66,38,[19,19,4,4],q(CLAY));corners(k,-34,-34,20,38,[16,4,2,4],q('#a84a2a'));k.rect(18,-52,4,24,q(GREEN));k.rect(18,-52,16,10,q(GREEN))})})}
export {fan,cottage,tree,mailbox,villa};
