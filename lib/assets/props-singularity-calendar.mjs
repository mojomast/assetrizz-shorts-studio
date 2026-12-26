// Props copied from lib/commercials/ads/singularity-calendar.mjs (harvest: do not edit the original).

const C={night:'#0c2230',pine:'#14402f',deep:'#0b2a20',moss:'#23614a',red:'#a51f34',dark:'#6e1022',gold:'#f0b64a',brass:'#b57a22',snow:'#f8f4ea',ice:'#cfe0e4',wood:'#7a4726',bark:'#4a2814'};
const F='Gelasio',N='Bitter';
const DOORS=[C.red,C.snow,C.moss,C.gold];
function grain(k,x,y,w,h,color,n=7,seed=0){
  k.layer({clip:[x,y,w,h]},()=>{for(let i=0;i<n;i++){const Y=y+(i+.5)/n*h,a=2+3*k.rnd(i,seed);k.line(Array.from({length:13},(_,j)=>[x+j/12*w,Y+a*Math.sin(j*.9+i*2.1+seed)]),color,1.4)}});
}
function snowcap(k,x,y,w,d=16){const c=k.ctx,n=Math.max(3,Math.round(w/46));c.beginPath();c.moveTo(x-6,y+3);c.quadraticCurveTo(x+w*.08,y-d,x+w*.3,y-d*.8);c.quadraticCurveTo(x+w*.7,y-d*1.25,x+w+6,y+3);
  for(let i=n;i>0;i--){const a=x+w*(i/n),b=x+w*((i-1)/n);c.quadraticCurveTo((a+b)/2,y+d*(.4+.8*k.rnd(i,w)),b-(i===1?6:0),y+3)}c.closePath();k.ink(C.snow,{stroke:C.ice,width:1.5})}
function counter(k,x,y,s,v,{rot=0,label='DAYS TO GO'}={}){
  k.layer({x,y,scale:s,rot},()=>{
    k.layer({shadow:[0,6,10,'#00000077']},()=>k.rr(-104,-46,208,label?110:92,12,k.lin(0,-46,0,64,'#ffdf94',C.gold,C.brass)));
    k.rr(-97,-39,194,label?96:78,8,C.dark);
    const f=v-Math.floor(v);
    [100,10,1].forEach((p,i)=>{const X=-62+i*62,d=Math.floor(v/p)%10,up=p===1?f:(Math.floor(v)%p===p-1?f:0);
      k.rr(X-28,-33,56,66,6,C.snow);
      k.layer({clip:[X-28,-33,56,66,6]},()=>{for(const [q,o] of [[d,0],[(d+1)%10,1]])k.text(q,X,22+(o-up)*66,{size:60,font:N,weight:800,fill:C.bark,quiet:true});k.rect(X-28,-33,56,66,k.lin(0,-33,0,33,'#4a281488',[.28,'#4a281400'],[.72,'#4a281400'],[1,'#4a281488']))})});
    if(label)k.text(label,0,51,{size:15,font:N,weight:700,tracking:2,fill:C.gold,small:true,quiet:true});
  });
}
function face(k,w,h,col,num,back){
  const light=col===C.snow||col===C.gold,ink=light?C.dark:C.snow;
  if(back){k.rect(0,0,w,h,'#9a6238');grain(k,0,0,w,h,'#7a472655',9,3);k.rect(w*.12,h*.12,w*.76,h*.1,'#7a4726');k.rect(w*.12,h*.78,w*.76,h*.1,'#7a4726');return}
  k.rect(0,0,w,h,col);grain(k,0,0,w,h,light?'#b5722233':'#00000026',8,1);
  k.rr(w*.08,h*.07,w*.84,h*.86,w*.05,null,{stroke:light?'#8a5a1c88':'#ffffff55',width:w*.016});
  k.rr(w*.12,h*.1,w*.76,h*.8,w*.04,null,{stroke:light?'#8a5a1c44':'#ffffff2a',width:w*.01});
  k.text(num,w*.5,h*.5+w*.17,{size:w*[.52,.52,.52,.4,.32][String(num).length],font:F,weight:700,fill:ink,quiet:true});
  k.circle(w*.17,h*.54,w*.045,C.brass);k.circle(w*.16,h*.532,w*.03,'#ffe3a0');
}
function door(k,x,y,w,h,{a=0,col=C.red,num='',inside,glow=1}={}){
  const lip=w*.045;
  k.rr(x-lip,y-lip,w+lip*2,h+lip*2,w*.03,C.bark);k.rr(x-lip*.6,y-lip*.6,w+lip*1.2,h+lip*1.2,w*.02,'#93592f');
  if(a>.5){
    k.rect(x,y,w,h,'#241009');
    k.layer({clip:[x,y,w,h]},()=>{k.rect(x,y,w,h,k.rad(x+w/2,y+h*.6,w*.95,'#ffcf73','#c0632a',[1,'#4b1c12']),{alpha:glow});
      k.poly([[x,y+h],[x+w,y+h],[x+w*.9,y+h*.86],[x+w*.1,y+h*.86]],'#5b2a17');k.poly([[x,y],[x+w,y],[x+w*.9,y+h*.07],[x+w*.1,y+h*.07]],'#2a110a',{alpha:.8});k.poly([[x,y],[x+w*.1,y+h*.07],[x+w*.1,y+h*.86],[x,y+h]],'#3a180e',{alpha:.7});k.poly([[x+w,y],[x+w*.9,y+h*.07],[x+w*.9,y+h*.86],[x+w,y+h]],'#3a180e',{alpha:.7});
      inside?.(k)});
  }
  if(a<=.5)return k.layer({x,y},()=>face(k,w,h,col,num));
  const c=k.ctx,D=w*4.6,co=Math.cos(a*Math.PI/180),si=Math.sin(a*Math.PI/180),hx=x+w,cx=x+w/2,cy=y+h/2,S=w>200?44:14;
  const at=u=>{const P=D/(D-w*u*si);return [cx+(hx-w*u*co-cx)*P,P]},back=at(1)[0]>at(0)[0];
  for(let i=0;i<S;i++){const u=i/S,v=(i+1)/S,[X0,P0]=at(u),[X1,P1]=at(v);if(Math.abs(X1-X0)<.05)continue;const e=X1>X0?.6:-.6;
    c.save();c.beginPath();c.moveTo(X0,cy-h/2*P0);c.lineTo(X1+e,cy-h/2*P1);c.lineTo(X1+e,cy+h/2*P1);c.lineTo(X0,cy+h/2*P0);c.closePath();c.clip();
    const sx=(X1-X0)/(-w/S);c.translate(X0-w*(1-u)*sx,cy);c.scale(sx,(P0+P1)/2*1.004);c.translate(0,-h/2);face(k,w,h,col,num,back);c.restore()}
  const [X0,P0]=at(0),[X1,P1]=at(1);k.poly([[X0,cy-h/2*P0],[X1,cy-h/2*P1],[X1,cy+h/2*P1],[X0,cy+h/2*P0]],back?'#ffb45a':'#1d0a05',{alpha:back?.12:.34*si,stroke:C.bark,width:1});
  k.line([[X1,cy-h/2*P1],[X1,cy+h/2*P1]],back?'#c98d55':'#5a2d18',Math.max(2,w*.024*si));
}
function calendar(k,x,y,s,{v=730,num=i=>730-i*61,open=()=>0,agi=0}={}){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(0,2,290,20,'#00000055');
    for(const q of [-180,180])k.rr(q-30,-24,60,26,6,C.bark);
    k.rr(110,-628,56,130,4,C.wood);k.rect(110,-628,18,130,'#93592f');snowcap(k,104,-624,68,16);              // chimney with an antenna
    k.line([[152,-630],[152,-684]],C.brass,5);k.circle(152,-688,8,k.t%1<.5?'#e8495a':C.dark);
    k.rr(-222,-456,444,438,8,k.lin(-222,0,222,0,'#0f3527',C.moss,[.8,C.pine],[1,'#0b2a20']));grain(k,-222,-456,444,438,'#00000022',18,2);
    for(const q of [-1,1]){k.rr(q*207-11,-452,22,430,4,k.lin(q*207-11,0,q*207+11,0,'#d9ab57',C.brass));for(let i=0;i<9;i++)k.circle(q*207,-430+i*48,4,C.bark)}
    // roof
    k.poly([[-222,-452],[222,-452],[0,-640]],k.lin(0,-640,0,-452,'#8d1a2d',C.red));k.poly([[-222,-452],[222,-452],[0,-640]],null,{stroke:C.dark,width:4});
    k.line([[-262,-430],[0,-652],[262,-430]],C.bark,26,{join:'miter'});k.line([[-262,-442],[0,-664],[262,-442]],C.snow,24);
    for(let i=0;i<13;i++){const u=i/12,X=-262+524*u,Y=-442-222*(1-Math.abs(u*2-1));k.ellipse(X,Y+8+5*k.rnd(i),25,13+9*k.rnd(i,4),C.snow)}
    counter(k,0,-508,.8,v,{label:''});
    // doors: two rows of four, then one, the big one, one
    for(let i=0;i<10;i++){const row=i<4?0:i<8?1:2,col=i<8?i%4:i===8?0:3,X=-188+col*96,Y=-440+row*112;door(k,X,Y,86,98,{a:open(i),num:num(i),col:DOORS[(i+row)%4]})}
    door(k,-88,-218,172,100,{a:agi,num:'AGI',col:C.gold});
    // vents and activity lights
    k.rr(-190,-104,380,76,6,'#0a2119');for(let i=0;i<4;i++)k.rr(-176,-94+i*15,220,7,3,'#1d4a39');
    for(let i=0;i<10;i++){const on=Math.sin(k.t*(5+3*k.rnd(i))+i*4)>0;k.circle(76+i%5*24,-82+Math.floor(i/5)*32,6,on?(i%3?'#7fe3ab':C.gold):'#234a3b')}
  });
}
export {counter,calendar,door};
