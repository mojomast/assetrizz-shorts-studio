import {defineAd,rig} from '../kit.mjs';
// One long dolly past the dream homes. The cream "sky" behind them is a wall.
const GREEN='#1d4a39',MID='#4d8460',LEAF='#8fb07f',CREAM='#f6ead2',WALL='#eadbbd',CLAY='#c9633f',PEACH='#e8a57e',DARK='#0c211d',BLACKOUT=14.1,TAU=Math.PI*2;
const SLAB={font:'Bitter',weight:800},SANS={font:'DM Sans',weight:600};
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const blend=(a,b,u)=>{const x=hex(a),y=hex(b);return `#${x.map((v,i)=>Math.round(v+(y[i]-v)*u).toString(16).padStart(2,'0')).join('')}`};
const night=k=>k.p(9.6,10.4,'inOut');
// The neighbourhood's share of the electricity: it dips when somebody somewhere asks something.
const power=k=>k.keys([[3.1,1],[3.22,.35],[3.32,.6],[3.45,.12],[3.95,.12],[4.15,1],[6.45,1],[6.55,.35],[6.65,.6],[6.78,.08],[7.3,.08],[7.5,1],[BLACKOUT,1],[BLACKOUT+.09,.3],[BLACKOUT+.17,.5],[BLACKOUT+.28,0]],'linear');
const track=k=>k.t*42+k.keys([[2.9,0],[4.2,1290],[6.3,1290],[7.5,2580],[9.6,2580],[10.5,3870]]);

// k.rr takes one radius only.
const corners=(k,x,y,w,h,r,fill)=>{k.ctx.beginPath();k.ctx.roundRect(x,y,w,h,r);k.ink(fill)};
function fan(k,x,y,r,spin,q,surge=0){
  k.circle(x,y,r+7,q('#cbb88f'));k.circle(x,y,r,q('#2b4a40'));
  k.layer({x,y,rot:spin},()=>{for(let i=0;i<6;i++){k.ctx.rotate(TAU/6);k.ctx.beginPath();k.ctx.moveTo(0,0);k.ctx.bezierCurveTo(r*.25,-r*.2,r*.55,-r*.95,r*.12,-r*.94);k.ctx.bezierCurveTo(-r*.3,-r*.9,-r*.2,-r*.3,0,0);k.ink(q('#6f8f7f'))}});
  for(const v of [.38,.7])k.circle(x,y,r*v,null,{stroke:q('#d9c9a3'),width:2});k.line([[x-r,y],[x+r,y]],q('#d9c9a3'),2);k.line([[x,y-r],[x,y+r]],q('#d9c9a3'),2);k.circle(x,y,r*.17,q('#d9c9a3'));
  if(surge>.02)k.circle(x,y,r+4,null,{stroke:'#9cf5b8',width:4,alpha:surge});
}
// The data centre: roof plant, a rank of fans, a great deal of wall.
function centre(k,cx,q,{surge=0,n=0,top=64,leds=true}={}){
  const off=cx*.2,first=off-200;k.rect(-80,-80,1440,200,q('#bcd8cb'));
  for(let i=Math.floor(first/330);i*330<off+1400;i++){const x=i*330-off;
    k.rr(x+20,top-34,118,60,4,q('#b9a77f'));k.rr(x+34,top-48,34,30,3,q('#a08e68'));k.rr(x+84,top-48,34,30,3,q('#a08e68'));
    for(let j=0;j<7;j++){const u=(k.t*.55+j/7+k.rnd(i,j))%1;k.circle(x+52-u*170,top-52-u*26,8+u*26,q('#f7f1e2'),{alpha:.6*(1-u)})}}
  k.rect(-80,top,1440,660,k.lin(0,top,0,600,q('#e2d0a9'),q(WALL)));k.rect(-80,top,1440,10,q('#c9b58a'));k.rect(-80,206,1440,6,q('#cfbd94'));
  for(let x=-((off)%36);x<1300;x+=36)k.rect(x,212,2,400,q('#dccba5'));
  for(let i=Math.floor(first/144);i*144<off+1400;i++)fan(k,i*144-off+72,140,52,k.t*330+i*37+surge*k.t*0,q,surge);
  for(let i=Math.floor(first/1150);i*1150<off+1400;i++)k.text('HALL '+(i*3+7)+' OF 212',i*1150-off+1120,262,{...SANS,weight:700,size:24,tracking:5,fill:q('#c2ae82'),small:true,quiet:true});
  if(leds){const tone=['#7dffa8','#7dffa8','#ffb648','#ff6a52','#7fd4ff','#7dffa8'],a=Math.max(n,surge*.9);
    // a strip by day, the whole firmament by night
    for(let i=Math.floor(first/23);i*23<off+1330;i++)for(let r=0;r<(n>.02?17:1);r++){const on=k.rnd(i,r+3);if(r&&on<.42)continue;const tw=.55+.45*Math.sin(k.t*(2+on*4)+on*60),x=i*23-off,y=222+r*20+(r?6*k.rnd(i,r+40):0);k.rr(x,y,r?7.5:5,r?7.5:5,1.8,tone[Math.floor(k.rnd(i,r+20)*6)],{alpha:(r?n:Math.max(.55,a))*tw});if(n>.3&&on>.93)k.circle(x+3,y+3,17,tone[Math.floor(k.rnd(i,r+20)*6)],{alpha:.28*n*tw})}}
}
// Everything that grows here leans the same way.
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
// The agent. His hair left for the coast some time ago.
function agent(k,x,y,s,o={}){
  k.actor('agent',x,y,s,{emotion:'confident',gaze:'camera',amplitude:.25,...o});
  const c=k.ctx;k.layer({x,y,scale:s},()=>{for(let i=0;i<9;i++){const u=i/8,L=78+34*Math.sin(i*2.3)+10*Math.sin(k.t*9+i),f=Math.sin(k.t*13+i*.8)*7,g=Math.sin(k.t*13+i*.8-1.4)*11,ax=17-u*30,ay=-383+Math.abs(u-.35)*12;
    c.beginPath();c.moveTo(ax+4,ay+17);c.bezierCurveTo(ax-6,ay-20,-L*.5,-397+u*26+f*.6,-L-14,-388+u*34+g);c.bezierCurveTo(-L*.55,-377+u*24+f*.6,-22,-366+u*6,ax-6,ay+19);c.closePath();k.ink(i%3===1?'#40352c':i%3===2?'#1c1713':'#28211b')}});
}
function gusts(k,q,a=.6){for(let i=0;i<7;i++){const u=(k.t*(.7+.3*k.rnd(i))+k.rnd(i,1))%1,x=1400-u*1700,y=250+k.rnd(i,2)*330;k.line([[x,y],[x+120+90*k.rnd(i,3),y]],'#fffaf0',3,{alpha:a*Math.sin(u*Math.PI)})}}
function question(k,at,to,str,x=640,y=300,size=46){
  const p=k.inOut(at,to,.28,.18);if(!p)return;const w=k.measure(str,{...SANS,size})+76;
  k.layer({x,y,scale:p,shadow:[0,8,18,'#00000055']},()=>{k.rr(-w/2,-52,w,96,48,'#fffaf0');k.poly([[w/2-66,30],[w/2-14,74],[w/2-24,14]],'#fffaf0')});
  k.layer({x,y,scale:p},()=>{k.text(str,0,14,{...SANS,size,fill:GREEN});k.rr(-w/2+18,-78,214,32,16,CLAY);k.text('SOMEONE, SOMEWHERE',-w/2+125,-56,{...SANS,weight:700,size:16,tracking:1,fill:'#ffffff',small:true})});
}
function steam(k,x,y,w,n,seed,q,h=150){for(let i=0;i<n;i++){const u=(k.t*(.45+.25*k.rnd(i,seed))+k.rnd(i,seed+1))%1;k.circle(x+(k.rnd(i,seed+2)-.5)*w-u*90,y-u*h,10+u*26,q('#fffaf0'),{alpha:.55*Math.sin(u*Math.PI)})}}

function estate(k){
  const n=night(k),q=c=>n<=0?c:blend(c,DARK,.84*n),pw=power(k),surge=(1-pw)*(k.t>8?0:1),cx=track(k),lit=Math.max(.25*pw,n*pw);
  const zoom=k.keys([[0,2.5],[.5,2.42],[1.65,1,'inOut']]),cam={x:k.mix(640,880,k.clamp(zoom-1)),y:k.mix(360,430,k.clamp(zoom-1)),zoom};
  k.cam({...cam,zoom:k.mix(1,zoom,.86)},()=>centre(k,cx,q,{surge,n}));
  if(n>.6)plug(k,cx,n);
  k.cam(cam,()=>{
    // distant hedges and wind-bent trees
    k.layer({x:-cx*.5},()=>{for(let i=-1;i<34;i++){k.ellipse(i*120+30*k.rnd(i,1),556,92,30+20*k.rnd(i,2),q(i%2?'#7ea67b':'#93b586'))}[60,1010,1270,1390,2030,2300,2690,3080].forEach((x,i)=>tree(k,x,560,.62+.12*k.rnd(i,5),q,i))});
    k.rect(-80,556,1440,260,k.lin(0,556,0,720,q('#a5c08d'),q('#6d9b6a')));
    k.layer({x:-cx},()=>{
      for(let i=0;i<30;i++)k.ellipse(i*210,640+40*(i%3),150,9,q('#b6cd9c'),{alpha:.35});
      // the lead from the wall runs along the whole estate
      k.ctx.beginPath();k.ctx.moveTo(-100,592);for(let x=-100;x<5800;x+=150)k.ctx.quadraticCurveTo(x+75,592+(x/150%2?26:4),x+150,592);k.ink(null,{stroke:q('#24453a'),width:9});
      if(k.t<4.6){k.poly([[985,566],[1035,566],[1110,740],[940,740]],q('#ecd9b2'));cottage(k,900,566,q,lit);tree(k,1270,600,1.15,q,3);agent(k,596,672,.92,{motion:'present',from:1.2,flip:true});mailbox(k,700,640,q,0)}
      if(k.t>2.9&&k.t<7.7)heated(k,1500,q,lit);
      if(k.t>6.2&&k.t<11)lake(k,2960,q);
      if(k.t>9.2)nightStreet(k,4300,q,pw);
    });
    // foreground
    k.layer({x:-cx*1.7},()=>{for(let i=0;i<11;i++){const x=1270+i*820;for(let j=0;j<8;j++)k.ellipse(x+j*46-150+Math.sin(k.t*4+j)*3,734-((j*5)%4)*9,48,38,q(j%2?'#2c5f49':GREEN));for(let j=0;j<5;j++)k.circle(x-120+j*62+Math.sin(k.t*4+j)*4,706-(j%2)*16,8,q(j%2?PEACH:CLAY))}});
  });
  gusts(k,q,.55*(1-n));
  if(surge>.01){k.layer({blend:'multiply'},()=>k.rect(0,212,1280,520,'#15352c',{alpha:.72*surge}));k.layer({blend:'multiply'},()=>k.rect(0,0,1280,212,'#15352c',{alpha:.3*surge}));
    for(let i=0;i<56;i++)k.rr(i*23+6,221,8,6,2,['#7dffa8','#ffb648','#7fd4ff'][i%3],{alpha:surge*(.6+.4*Math.sin(k.t*30+i*2))})}
}
function mailbox(k,x,y,q,droop){k.layer({x,y},()=>{k.rect(-5,-70,10,70,q('#8a5a3c'));k.layer({y:-70,rot:-droop},()=>{corners(k,-34,-34,66,38,[19,19,4,4],q(CLAY));corners(k,-34,-34,20,38,[16,4,2,4],q('#a84a2a'));k.rect(18,-52,4,24,q(GREEN));k.rect(18,-52,16,10,q(GREEN))})})}
function heated(k,x,q,lit){
  const t=k.t,toast=k.p(4.75,5.35),all=k.p(5.45,6.2);villa(k,x+728,566,q,lit);tree(k,x+1110,590,1.05,q,6);
  // lawn, medium rare
  k.layer({alpha:toast},()=>{k.poly([[x+90,612],[x+560,612],[x+520,720],[x+10,720]],q('#c98f53'));for(let i=0;i<8;i++)k.line([[x+130+i*56,614],[x+60+i*62,718]],q('#7c4527'),7,{alpha:.75})});
  // pool
  const c=k.ctx,px=x+790;k.ellipse(px,650,262,54,q('#fffaf0'));k.ellipse(px,652,240,43,q('#3f8f86'));k.ellipse(px+8,656,216,34,q('#63b3a4'));
  for(let i=0;i<30;i++){const u=(t*(1.1+k.rnd(i))+k.rnd(i,2))%1,a=k.rnd(i,3)*TAU,d=Math.sqrt(k.rnd(i,4));k.circle(px+Math.cos(a)*d*205,654+Math.sin(a)*d*28-u*5,3+u*9,null,{stroke:'#eafff6',width:2.4,alpha:1-u})}
  // the inflatable has had enough
  k.layer({x:px-60,y:650+Math.sin(t*9)*3,rot:Math.sin(t*7)*4,sy:1-.35*all},()=>{k.ellipse(0,0,56,19,q(CLAY));k.ellipse(0,-5,30,8,q('#3f8f86'));for(const a of [-44,-20,22,45])k.ellipse(a,2,8,13,q('#fffaf0'))});
  steam(k,px,640,400,20,11,q,170);
  // thermometer
  const v=k.tween(4.1,6.2,38,99,'out'),tx=x+1106;k.rr(tx-19,470,38,150,19,q('#fffaf0'),{stroke:q(GREEN),width:4});const h=104*v/100;k.rr(tx-7,598-h,14,h,7,CLAY);k.circle(tx,600,14,CLAY);k.rr(tx-46,424,92,42,8,q(GREEN));k.text(Math.round(v)+'°',tx+4,455,{...SANS,weight:800,size:31,fill:'#fffaf0',quiet:true});
  mailbox(k,x+520,646,q,62*all);k.ellipse(x+505,648,44*all,8*all,CLAY);
}
function lake(k,x,q){
  const t=k.t,d=k.p(7.8,8.5,'inOut'),lx=x+700,ly=640;k.ellipse(lx,ly,470,74,q('#b98a5e'));k.ellipse(lx,ly+4,446,64,q('#d3a273'));
  for(let i=0;i<13;i++){const a=i*2.4,r=.25+.7*k.rnd(i,8),p=[lx+Math.cos(a)*r*400,ly+Math.sin(a)*r*52];k.line([p,[p[0]+34*(k.rnd(i)-.2),p[1]+12],[p[0]+60*(k.rnd(i,1)-.3),p[1]+20]],q('#96653f'),3.5);k.line([p,[p[0]-36,p[1]+7]],q('#96653f'),3.5)}
  const w=1-d*.9;k.ellipse(lx+150*d,ly+4,446*w,64*w,k.lin(0,ly-60,0,ly+70,q('#8fd0b6'),q('#3f9484')));for(let i=0;i<9;i++)k.rr(lx+150*d+(k.rnd(i,4)-.5)*640*w+Math.sin(t*2+i)*14,ly-36*w+i*9*w,90*w,3,2,q('#eafff6'),{alpha:.7*w});
  // intake pipe
  const c=k.ctx;c.beginPath();c.moveTo(lx+470,400);c.lineTo(lx+470,560);c.quadraticCurveTo(lx+470,628,lx+400,628);c.lineTo(lx+300,628);k.ink(null,{stroke:q('#24453a'),width:52,cap:'butt'});c.beginPath();c.moveTo(lx+470,400);c.lineTo(lx+470,560);c.quadraticCurveTo(lx+470,628,lx+400,628);c.lineTo(lx+300,628);k.ink(null,{stroke:q('#e8dcc0'),width:42,cap:'butt'});
  for(let i=0;i<3;i++)if(d>0&&d<1){const u=(t*2.6+i/3)%1,y=628-u*230;k.ellipse(u<.3?lx+320+u*400:lx+470,u<.3?628:y+60,27,20,q('#8fd0b6'))}
  k.rr(lx+288,597,18,62,4,q(CLAY));k.rr(lx+436,470,68,20,4,q(CLAY));
  // rowing boat and duck, both newly ashore
  k.layer({x:lx-190,y:ly+10+d*26+(1-d)*Math.sin(t*2.4)*4,rot:-15*k.p(8.2,8.6,'bounce')+(1-d)*Math.sin(t*2)*2},()=>{k.poly([[-92,-26],[92,-26],[66,16],[-62,16]],q(CLAY));k.poly([[-92,-26],[92,-26],[88,-16],[-88,-16]],q('#fffaf0'));k.line([[-30,-24],[-74,12]],q('#8a5a3c'),7)});
  k.layer({x:lx+110,y:ly+6+d*18+(1-d)*Math.sin(t*3)*3,scale:1.25},()=>{const s=-1;k.ellipse(0,-12,28,15,q('#fffaf0'));k.poly([[20,-16],[38,-28],[30,-8]],q('#fffaf0'));k.circle(-22,-34,11,q('#fffaf0'));k.ellipse(-36,-31,8,4,q('#e79a3c'));k.circle(-25,-36,2.2,'#1b2a24');if(d>.6){k.rect(-8,2,3,10,q('#e79a3c'));k.rect(6,2,3,10,q('#e79a3c'))}});
  // jetty and agent
  k.rect(lx-20,574,330,13,q('#a9764e'));for(let i=0;i<6;i++){k.rect(lx-14+i*60,586,9,46,q('#8a5a3c'))}
  agent(k,lx+205,578,.86,{motion:t<8.4?'present':'warm',from:t<8.4?7.2:8.4,shadow:false});
}
// Constellations: the plug.
function plug(k,cx,n){const u=k.p(10.45,11.0,'inOut'),ox=800-cx*.02+80,p=[[60,0],[60,44],[20,44],[20,104],[52,140],[98,140],[130,104],[130,44],[90,44],[90,0]].map(([x,y])=>[ox+x*1.15,238+y*1.15]);
  k.trace(p,u,'#fff3cf',3.5,{alpha:.95});p.forEach(([x,y],i)=>{if(u>=i/9)k.star(x,y,13,'#fff3cf',{points:4,inner:.3})});const e=k.trace([[ox+86,400],[ox+86,452],[ox+150,470]],k.p(11.0,11.25),'#fff3cf',3.5,{alpha:.95});}
function nightStreet(k,x,q,pw){
  cottage(k,x+560,566,q,pw,{s:.86});villa(k,x+1130,570,q,pw);tree(k,x+240,590,1,q,2);
  // garden telescope, trained on the stars nearest the house
  k.layer({x:x+250,y:668},()=>{k.line([[0,-70],[-30,0]],'#b9a77f',6);k.line([[0,-70],[30,0]],'#b9a77f',6);k.line([[0,-70],[4,4]],'#b9a77f',6);k.layer({y:-76,rot:-32},()=>{k.rr(-44,-10,110,20,4,PEACH);k.rr(56,-14,18,28,4,CLAY);k.rr(-56,-6,14,12,3,'#fffaf0')})});
}
function copy(k){
  const t=k.t,L={...SLAB,align:'left',fill:GREEN};
  if(t<3.3){k.kinetic('Wake to the gentle sound of',74,300,{...L,size:40,maxWidth:360,leading:1.2,start:1.05,stagger:.05,style:'rise',end:3.2});if(t>1.35){const p=k.p(1.35,1.65,'back'),g=1-k.p(3.05,3.25,'in');k.layer({x:70,y:428,scale:.6+.4*p,alpha:g},()=>{k.text(k.count(1.35,2.0,0,40000,{e:'out'}),0,0,{...L,size:88,fill:CLAY,quiet:t<2.0});k.text('fans.',4,62,{...L,size:62,fill:CLAY})})}}
  [['Heated pool.',4.05],['Heated lawn.',4.6],['Heated everything.',5.1]].forEach(([s,at],i)=>k.kinetic(s,74,268+i*58,{...L,size:i===2?48:46,maxWidth:900,start:at,stagger:.09,style:'rise',end:6.85,fill:i===2?CLAY:GREEN}));
  if(t>7.3&&t<9.96){k.kinetic('Lake view*',70,352,{...L,size:104,maxWidth:900,start:7.35,stagger:.1,style:'rise',end:9.95});k.kinetic('*Lake was here in spring.',76,414,{...L,size:36,weight:400,italic:true,maxWidth:900,start:7.8,stagger:.03,dur:.2,style:'fade',end:9.8,fill:CLAY})}
  k.kinetic('Night skies in every shade of standby light.',74,296,{...L,size:50,maxWidth:600,leading:1.25,start:10.05,stagger:.03,dur:.3,style:'rise',fill:'#fff3cf',stroke:DARK,width:14});
}
function endCard(k){
  const t=k.t,pw=power(k),off=1-pw,u=t-11.75;const id=c=>c;
  k.cam({x:640+u*10,zoom:1.05-u*.012},()=>{
    centre(k,900+u*160,id,{surge:off,n:0});k.layer({x:-u*30},()=>{for(let i=0;i<14;i++)k.ellipse(i*120-20,610,96,60+20*k.rnd(i,2),i%2?'#7ea67b':'#93b586')});k.rect(-80,620,1440,200,'#6d9b6a');gusts(k,id,.6);for(let j=0;j<30;j++)k.ellipse(j*46-20+Math.sin(t*4+j)*3,742-((j*5)%4)*9,48,38,j%2?'#2c5f49':GREEN);for(let j=0;j<20;j++)if(j<4||j>14)k.circle(j*68+Math.sin(t*4+j)*4,716-(j%3)*10,8,j%2?PEACH:CLAY);
    if(off>.01){k.rect(-80,212,1440,600,'#06120f',{alpha:.93*off});k.rect(-80,-80,1440,292,'#06120f',{alpha:.62*off})}
    // the board
    const p=k.p(11.8,12.4,'elastic');k.layer({x:430,y:196,rot:(1-p)*-7+Math.sin(t*3.2)*.5},()=>{const a={alpha:1-.94*off};k.layer(a,()=>{
      k.rect(-300,20,20,560,'#8a5a3c');k.rect(300,20,20,560,'#8a5a3c');k.rr(-352,16,724,350,20,'#12352833');k.rr(-360,4,720,350,20,GREEN);k.rr(-346,18,692,322,12,null,{stroke:PEACH,width:3});
      // mark: a home that is also a rack unit
      k.poly([[-306,108],[-250,58],[-194,108]],CLAY);for(let i=0;i<3;i++){k.rr(-296,112+i*24,92,20,4,CREAM);for(let j=0;j<3;j++)k.circle(-284+j*12,122+i*24,3.4,['#4d8460','#e0a13a','#c9633f'][(i+j+Math.floor(t*3))%3]);k.rect(-244,120+i*24,32,4,'#b9a77f')}
      k.text('SERVER FARM',-168,112,{...SLAB,size:59,align:'left',fill:CREAM,tracking:1});k.text('ESTATES',-168,182,{...SLAB,size:66,align:'left',fill:PEACH,tracking:14.5});
      k.rect(-306,212,612,2.5,PEACH);k.kinetic('Live where the internet lives.',0,262,{...SLAB,weight:400,italic:true,size:37,start:12.0,stagger:.04,style:'rise',fill:CREAM});
      k.text('2, 3 and 4-bed homes from 1.2 megawatts',0,312,{...SANS,size:22,fill:'#b9d0ad',small:true});
      // sign lamps
      for(const x of [-190,190]){k.line([[x,4],[x,-22],[x+26,-22]],'#24453a',5);k.poly([[x+14,-28],[x+44,-28],[x+54,-8],[x+4,-8]],'#24453a')}});
      if(pw>.05)for(const x of [-161,219])k.poly([[x-24,-8],[x+24,-8],[x+130,200],[x-130,200]],k.lin(0,-8,0,200,'#ffe2a066','#ffe2a000'),{alpha:pw});
    });
    k.layer({},()=>{agent(k,1030,1010+(1-k.p(11.75,12.25,'back'))*120,2.05,{motion:t<BLACKOUT+.35?'warm':'deadpan',from:t<BLACKOUT+.35?12:BLACKOUT+.35,emotion:t<BLACKOUT+.35?'confident':'deadpan',shadow:false,gaze:t<BLACKOUT+.35?'camera':'up'})});
  });
  if(off>.01){k.layer({blend:'multiply'},()=>k.rect(0,212,1280,520,'#4a7d6c',{alpha:.7*off}));for(let i=0;i<56;i++)k.rr(i*23+6,221,8,6,2,['#7dffa8','#ffb648','#7fd4ff'][i%3],{alpha:off*(.6+.4*Math.sin(t*24+i*2))})}
  question(k,13.75,16,'thanks!',430,616,64);
  if(t>12.3)k.legal('Silence available as an optional extra. Birds are decorative. Do not ask the house anything after 9 p.m.',{fill:'#ffffffd0',y:704,size:16});
}
// A very expensive hedge passes the lens and hides the cut.
function hedge(k,at){const u=(k.t-at)/.75+.5;if(u<=0||u>=1)return;const x=k.mix(2350,-1100,u);k.rect(x-680,-60,1360,860,GREEN);for(let i=0;i<22;i++)for(const s of [-1,1])k.circle(x+s*(660+34*(i%3)),-40+i*38,74,i%2?GREEN:'#255744');for(let i=0;i<40;i++)k.ellipse(x+(k.rnd(i)-.5)*1300,k.rnd(i,1)*720,60,34,i%2?'#2c6049':'#17402f')}

export default defineAd({
  id:'server-farm-estates',title:'Server Farm Estates',tagline:'Live where the internet lives.',seconds:15,
  cast:{agent:{name:'Agent',rig:rig('0994_tall_tailored')}},
  draw(k){
    if(k.t<11.75){estate(k);copy(k);question(k,2.95,4.12,'is soup a drink?');question(k,6.3,7.42,'what day is it?')}else endCard(k);
    hedge(k,11.75);
  },
  sound(s){
    const uke={voice:'uke',pattern:'x.xx.xx.',octave:4,gain:.5},bass={voice:'bass',mode:'root',octave:2,pattern:'x.....x.',length:3,gain:.4},drums={shaker:'x-x-',snap:'....x...'};
    s.music({bpm:120,chords:'C G',drums,drumGain:.6,parts:[uke,bass],melody:[{voice:'whistle',notes:'E5:4 G5:2 A5:2 G5:6 -:2 D5:4 E5:4',gain:.34}]},{from:0,to:3.15,gain:.62,fadeOut:.06});
    s.music({bpm:120,chords:'F C',drums,drumGain:.6,parts:[uke,bass],melody:[{voice:'whistle',notes:'A5:4 C6:4 A5:4 F5:4 G5:4',gain:.34}]},{from:4.1,to:6.5,gain:.56,fadeOut:.06});
    s.music({bpm:120,chords:'Am F',drums,drumGain:.5,parts:[uke,bass],melody:[{voice:'whistle',notes:'C6:4 B5:2 A5:2 -:8 A5:4',gain:.34}]},{from:7.4,to:9.75,gain:.48,fadeOut:.1});
    s.music({bpm:120,chords:'F G',parts:[{voice:'uke',pattern:'x...x...',mode:'arp',octave:4,gain:.5},{voice:'pad',pattern:'x...............',length:15,octave:4,gain:.3}]},{from:9.75,to:11.8,gain:.42,fadeOut:.1});
    s.music({bpm:120,chords:'C',parts:[{...uke,pattern:'x.xx.xx.x...............',gain:.4},bass],melody:[{voice:'whistle',notes:'G5:2 A5:2 G5:2 E5:2 C6:10',gain:.4}]},{from:11.8,to:BLACKOUT,gain:.5,fadeOut:.05});
    // the hum, which has all the time in the world
    [[0,.9,.05],[.9,4,.2],[4,7.4,.26],[7.4,9.8,.32],[9.8,11.8,.4],[11.8,BLACKOUT,.46],[BLACKOUT,15,.72]].forEach(([a,b,g])=>{s.bed('station_offair_hum',a,b,g*.7,{fadeIn:.15,fadeOut:.15});s.bed('sub_hull_hum',a,b,g,{fadeIn:.15,fadeOut:.15});s.bed('dishwasher_hum',a,b,g*.6,{fadeIn:.15,fadeOut:.15})});
    [3.12,6.47,BLACKOUT].forEach((at,i)=>{s.q('light_switch',at,{gain:.6});s.q('sub_drop',at,{gain:i===2?.6:.3,to:i===2?15:at+1.1,fadeOut:.2})});
    [2.95,6.3,13.75].forEach(at=>s.q('commercial_pop',at,{gain:.5}));[4.08,7.42].forEach(at=>s.q('reverse_swell',at-.55,{gain:.12,to:at+.1}));
    s.q('whoosh_slow',.9,{gain:.25});s.q('sizzle_pan',4.75,{gain:.3,to:6.4,fadeOut:.3});s.q('impact_metal_clang',6.0,{gain:.1,rate:1.4});
    s.q('water_slosh',7.45,{gain:.25,to:8.1});s.q('pouring_water',7.75,{gain:.4,to:8.6,rate:.7,fadeOut:.1});s.q('hull_groan',8.25,{gain:.12,to:9.3});s.q('whoosh_fast',11.5,{gain:.25});
  }
});
