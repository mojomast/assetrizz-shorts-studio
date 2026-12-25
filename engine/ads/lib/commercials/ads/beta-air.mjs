import {defineAd,rig} from '../kit.mjs';
// BETA AIR: a mid-century travel poster for an airline that is run like an app.
const C={sky:'#8fcbd0',deep:'#4f9fae',pale:'#c9e4dc',coral:'#ea6549',rust:'#c4472f',gold:'#eeb244',ochre:'#d58f2a',cream:'#fbf0d8',sand:'#efdcb4',ink:'#1d3a55',mid:'#35597a',white:'#fffaf0'};
const D='Montserrat',S='Lora',T='DM Sans';
// 128 bpm: a bar is 1.875 s, sixteen bars fill the ad.
const BAR=1.875,CUT={board:3.75,card:7.5,wing:14.0625,test:16.875,issues:20.625,end:24.375};
const head=(size,fill=C.ink)=>({size,fill,font:D,weight:900,italic:true});

// ---- print grain: specks that thicken downwards, like a spray stencil ----
let dust;const stencils=new Map();
function stencil(k,w,h){
  const key=Math.round(w)+'x'+Math.round(h);let p=stencils.get(key);if(p)return p;p=new Path2D();const n=Math.min(9000,Math.round(w*h/46));
  for(let i=0;i<n;i++){const s=1.1+k.rnd(i,2)*1.7;p.rect(k.rnd(i,6)*w,h*k.rnd(i,1)**.42,s,s)}stencils.set(key,p);return p;
}
function dustPath(k){if(dust)return;dust=new Path2D();for(let i=0;i<2600;i++){const s=.8+k.rnd(i,5)*1.4;dust.rect(k.rnd(i,3)*1280,k.rnd(i,4)*720,s,s)}}
function grain(k,shape,[x,y,w,h],color,{alpha=1}={}){
  const c=k.ctx;c.save();c.beginPath();shape(c);c.clip();c.translate(x,y);c.globalAlpha*=alpha;c.fillStyle=color;c.fill(stencil(k,w,h));c.restore();
}
function paperDust(k){const c=k.ctx;c.save();c.globalAlpha=.13;c.fillStyle='#fff6dc';c.fill(dust);c.translate(1280,720);c.rotate(Math.PI);c.fillStyle='#3b2a20';c.globalAlpha=.1;c.fill(dust);c.restore()}

// ---- scenery ----
function bank(k,y,color,shade,{off=0,r=90,seed=0}={}){       // a scalloped row of cloud
  const step=r*1.25,n=Math.ceil(1500/step)+2,o=((off%(step*8))+step*8)%(step*8),shape=c=>{for(let i=-9;i<n;i++){const j=((i%8)+8)%8,q=r*(.75+k.rnd(j,seed)*.6),x=i*step+o,cy=y+k.rnd(j,seed+1)*r*.35;c.moveTo(x+q,cy);c.arc(x,cy,q,0,7)}c.rect(-80,y+r*.2,1440,800)};
  k.ctx.beginPath();shape(k.ctx);k.ink(color);if(shade)grain(k,shape,[-60,y-r,1400,r*2.7],shade,{alpha:.55});
}
function cloud(k,x,y,s,color=C.cream,shade=C.sky){
  k.layer({x,y,scale:s},()=>{const shape=c=>{for(const [a,b,r] of [[-120,0,46],[-55,-34,64],[30,-52,78],[112,-12,54]]){c.moveTo(a+r,b);c.arc(a,b,r,0,7)}c.rect(-122,-6,236,52)};
    k.ctx.beginPath();shape(k.ctx);k.ink(color);grain(k,shape,[-170,-130,340,176],shade,{alpha:.7})});
}
function sun(k,x,y,r,fill=C.gold,shade=C.coral){k.circle(x,y,r,fill);grain(k,c=>c.arc(x,y,r,0,7),[x-r,y-r,r*2,r*2],shade,{alpha:.85})}
// Cloud wall that covers a cut.
function cloudWipe(k,at,color=C.cream,dur=.8){
  const u=(k.t-at)/dur+.5;if(u<=0||u>=1)return;const e=k.ease.inOut(u),L=k.mix(1500,-1900,e);
  const w=1680,c=k.ctx,shape=q=>{q.rect(L,-20,w,760);for(let i=0;i<8;i++){const r=78+k.rnd(i,9)*50,y=i*104;q.moveTo(L+r,y);q.arc(L,y,r,0,7);q.moveTo(L+w+r,y+40);q.arc(L+w,y+40,r,0,7)}};c.beginPath();shape(c);k.ink(color);
}
function spinner(k,x,y,r,color=C.cream,width=10){for(let i=0;i<10;i++){const a=i/10*6.283,b=((i-Math.floor(k.t*14))%10+10)%10;k.line([[x+Math.cos(a)*r*.58,y+Math.sin(a)*r*.58],[x+Math.cos(a)*r,y+Math.sin(a)*r]],color,width,{alpha:.22+.78*b/9})}}

// ---- the star: a long, elegant jet, nose to the right, about 920 long ----
function hull(c){c.moveTo(-452,-26);c.lineTo(-300,-54);c.lineTo(262,-54);c.bezierCurveTo(350,-52,408,-20,446,12);c.bezierCurveTo(424,40,340,52,240,54);c.lineTo(-150,54);c.bezierCurveTo(-270,50,-390,12,-452,-26);c.closePath()}
const NEAR=[[134,18],[-196,190],[-262,190],[-86,26]];
function pod(k,x,y,s=1){k.layer({x,y,scale:s},()=>{const q=c=>c.roundRect(-64,-19,128,38,[14,19,19,14]);k.rr(-64,-19,128,38,[14,19,19,14],C.coral);grain(k,q,[-64,-19,128,38],C.rust);k.ellipse(60,0,7,17,C.ink);k.poly([[-64,-12],[-84,-7],[-84,7],[-64,12]],C.mid)})}
function jet(k,{x,y,scale=1,rot=0,wing='full',flip=false,shadow=true}={}){
  k.layer({x,y,scale,rot,sx:flip?-1:1},()=>{
    k.poly([[96,-42],[-70,-150],[-118,-150],[-34,-44]],C.deep);                            // far wing
    const fin=c=>{c.moveTo(-216,-48);c.lineTo(-388,-218);c.lineTo(-466,-218);c.lineTo(-398,-30);c.closePath()};
    k.ctx.beginPath();fin(k.ctx);k.ink(C.coral);grain(k,fin,[-470,-220,260,190],C.rust);
    k.circle(-384,-124,37,C.gold);k.layer({x:-384,y:-124,sx:flip?-1:1},()=>k.text('β',0,17,{size:54,font:'Lora',weight:700,fill:C.ink,quiet:true}));
    k.ctx.beginPath();hull(k.ctx);k.ink(C.white);
    k.layer({clip:hull},()=>{k.ctx.beginPath();k.ctx.moveTo(-460,-22);k.ctx.quadraticCurveTo(-200,14,460,2);k.ctx.lineTo(460,20);k.ctx.quadraticCurveTo(-200,34,-460,-6);k.ctx.closePath();k.ink(C.coral);k.line([[-300,33],[20,38],[440,30]],C.gold,7)});
    grain(k,hull,[-460,-54,920,112],'#7ea7ae');
    for(let i=0;i<23;i++)k.rr(-262+i*22,-29,11,17,5,C.ink);
    k.poly([[312,-37],[352,-30],[378,-12],[330,-12]],C.ink);k.line([[344,-31],[350,-12]],C.white,3);
    k.rr(272,-32,24,58,7,null,{stroke:C.mid,width:2.5});k.rr(-318,-24,18,40,6,null,{stroke:C.mid,width:2.5});
    k.poly([[-350,-22],[-452,14],[-496,14],[-424,-26]],C.rust);
    if(wing==='full'){pod(k,-40,118);pod(k,-134,166,.9);const w=c=>{NEAR.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath()};k.poly(NEAR,C.gold);grain(k,w,[-270,10,410,190],C.ochre);k.poly([[-160,171],[-196,190],[-262,190],[-226,158]],C.coral);k.line([[128,20],[-196,189]],C.cream,4)}
  });
}
// ---- split-flap lettering ----
const AZ='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.';
function flaps(k,states,x,y,n,{cw=62,ch=84,gap=6,color=C.cream}={}){        // states: [[time,'TEXT',color?],...]
  for(let i=0;i<n;i++){
    let cur=' ',spin=false,col=color,frac=1;
    for(const [at,str,c2] of states){if(k.t<at)break;const old=cur,next=str[i]??' ',when=at+.06+i*.028+k.rnd(i,at)*.2;if(k.t<when&&!(old===' '&&next===' ')){spin=true;const f=(k.t-at)*17+i*.37;frac=f%1;cur=AZ[Math.floor(k.rnd(i*7+Math.floor(f),3)*AZ.length)]}else{cur=next;spin=false}col=c2??color}
    const X=x+i*(cw+gap);k.rr(X,y,cw,ch,8,C.ink);k.rr(X,y,cw,ch/2,[8,8,0,0],'#28496a');
    if(cur!==' ')k.text(cur,X+cw/2,y+ch*.76,{size:ch*.74,font:D,weight:800,fill:col,quiet:true});
    if(spin){const h=ch/2*Math.abs(Math.cos(frac*Math.PI));k.rr(X,frac<.5?y+ch/2-h:y+ch/2,cw,h,4,frac<.5?'#36597c':'#183049')}
    k.rect(X,y+ch/2-1.5,cw,3,'#0f2235');k.rect(X-2,y+ch/2-7,4,14,'#0f2235');k.rect(X+cw-2,y+ch/2-7,4,14,'#0f2235');
  }
}

// ==== 1. The glamour (and one small buffer) ====
const STALL=[2.34,2.93];
function opening(k){
  const T0=k.t<STALL[0]?k.t:k.t<STALL[1]?STALL[0]:k.t-(STALL[1]-STALL[0]),stuck=k.on(...STALL);
  k.bg(k.lin(0,0,0,720,C.deep,C.sky,C.pale));k.rays(890,470,'#fbf0d833',{count:18,speed:.006,r:1300});
  sun(k,890,k.tween(0,1.4,640,430),236);
  bank(k,500,C.pale,C.sky,{off:-T0*22,r:74,seed:3});cloud(k,1130-T0*34,190,.72,C.white);cloud(k,250-T0*26,420,.5,C.pale);
  bank(k,580,C.white,'#b4d3cc',{off:-T0*52,r:88,seed:6});
  const jx=k.keys([[0,-420],[1.5,690,'expoOut'],[STALL[0],748,'linear'],[STALL[1],748],[3.2,1010,'back'],[3.75,1090,'linear']]),jy=424+Math.sin(T0*2)*8-k.p(2.93,3.75)*46;
  jet(k,{x:jx,y:jy,scale:.98,rot:-7+Math.sin(T0*1.6)*.9});
  if(stuck){k.circle(jx+20,jy-6,92,'#1d3a55e0');spinner(k,jx+20,jy-6,56,C.cream,11)}
  bank(k,676,C.cream,C.sand,{off:-T0*120,r:104,seed:1});
  k.kinetic('The future of flight',74,158,{start:.12,stagger:.11,style:'rise',...head(84,C.cream),align:'left',maxWidth:1200});
  k.kinetic('is in beta.',78,238,{start:1.5,stagger:.1,style:'rise',size:70,font:S,weight:600,italic:true,fill:C.ink,align:'left'});
}
// ==== 2. Now boarding ====
function boarding(k){
  const t0=CUT.board;
  k.bg(C.sand);k.rect(-10,318,1300,250,C.sky);bank(k,520,C.pale,C.sky,{off:-k.t*10,r:60,seed:4});
  jet(k,{x:900+k.p(t0,t0+4,'linear')*30,y:452,scale:.6});
  for(let i=0;i<7;i++)k.rect(i*214-8,318,16,260,C.cream);k.rect(-10,308,1300,16,C.cream);
  k.rect(-10,560,1300,200,C.ochre);grain(k,c=>c.rect(-10,560,1300,170),[-10,560,1300,170],C.rust,{alpha:.7});k.rect(-10,556,1300,12,C.gold);
  // atomic wall clocks
  k.layer({x:1190,y:140},()=>{for(let i=0;i<12;i++)k.layer({rot:i*30},()=>{k.rect(-2,-62,4,62,C.ochre);k.circle(0,-64,i%3?5:9,i%3?C.gold:C.coral)});k.circle(0,0,36,C.cream);k.layer({rot:k.t*200},()=>k.line([[0,4],[0,-26]],C.ink,5));k.layer({rot:k.t*30},()=>k.line([[0,0],[0,-17]],C.ink,6))});
  const drop=k.tween(t0,t0+.55,-300,0,'back');
  k.layer({y:drop},()=>{for(const x of [220,960])k.rect(x,-300,10,360,C.mid);k.rr(68,52,1036,236,22,'#142b41');k.rr(78,62,1016,216,16,'#1a344f');
    flaps(k,[[t0+.12,'NOW BOARDING',C.gold]],103,80,12,{cw:74,ch:84,gap:7});
    flaps(k,[[t0+.6,'VERSION 0.9']],103,176,12,{cw:74,ch:84,gap:7,color:C.cream})});
  k.text('NOW BOARDING',-900,0,{size:20,alpha:0});
  // steward, desk and hopeful passengers
  k.actor('p2',94+k.p(t0,t0+3.7,'linear')*26,706,1.02,{motion:'auto',emotion:'warm',gaze:'steward'});
  k.actor('p1',270+k.p(t0,t0+3.7,'linear')*26,712,1.05,{motion:k.t>6.3?'surprised':'auto',from:6.3,emotion:'warm',gaze:'steward'});
  k.actor('steward',470,708,1.06,{motion:'present',from:t0+.4,emotion:'warm'});
  // boarding pass
  const a=5.35,u=k.p(a,a+.5,'back');if(u>0)k.layer({x:912+(1-u)*760,y:500,rot:-5+(1-u)*22+k.wave(.35)*.6},()=>{
    const o=c=>{c.roundRect(-330,-138,660,276,20)};k.layer({y:9,x:6},()=>k.rr(-330,-138,660,276,20,'#1d3a5540'));k.rr(-330,-138,660,276,20,C.cream);k.rr(-330,-138,660,60,[20,20,0,0],C.coral);
    k.text('BETA AIR',-300,-97,{size:30,...{font:D,weight:900,italic:true},fill:C.cream,align:'left',small:true});k.text('BOARDING PASS',300,-98,{size:21,font:T,weight:700,fill:C.cream,align:'right',small:true});
    k.line([[176,-70],[176,130]],C.ochre,4,{dash:[3,12]});k.circle(176,-138,15,C.sand);k.circle(176,138,15,C.ochre);
    k.text('SEAT',252,-30,{size:20,font:T,weight:700,fill:C.mid,small:true});k.text('14B',252,18,{size:50,font:D,weight:900,fill:C.ink,small:true});for(let i=0;i<17;i++)k.rect(200+i*6.3,44,2+k.rnd(i,8)*3,66,C.ink);
    k.text('Passenger',-296,16,{size:58,font:D,weight:800,fill:C.ink,align:'left'});
    k.trace([[-306,-2],[42,-8]],k.p(6.12,6.3),C.coral,10);
    const s=k.t>6.42;if(s)k.layer({x:-92,y:76,rot:-4,scale:k.tween(6.42,6.56,2.1,1,'in')},()=>{k.rr(-205,-42,410,84,12,null,{stroke:C.coral,width:7});k.text('Free tester',0,21,{size:60,font:D,weight:900,fill:C.coral,max:380})});
  });
}
// ==== 3. The safety card ====
function face(k,x,y,mood,top){                               // pictogram head
  k.circle(x,y,47,C.cream,{stroke:C.ink,width:9});k.layer({clip:c=>c.arc(x,y,43,0,7)},()=>k.rect(x-60,y-60,120,34,top));
  const b=Math.floor(k.t*1.3)%3===0&&(k.t*1.3)%1<.12?1:7;k.ellipse(x-16,y+2,6,mood==='wow'?9:b,C.ink);k.ellipse(x+16,y+2,6,mood==='wow'?9:b,C.ink);
  if(mood==='wow')k.ellipse(x,y+26,8,11,C.ink);else if(mood==='happy')k.arc(x,y+12,14,110,250,{stroke:C.ink,width:6});else if(mood==='sad')k.arc(x,y+36,13,-65,65,{stroke:C.ink,width:6});else k.line([[x-12,y+24],[x+12,y+24]],C.ink,6);
}
function sitter(k,x,y,{mood='flat',top=C.coral,arms=[[-78,40,-46,86],[78,40,46,86]],hair=C.ink,dy=0}={}){
  k.rr(x-104,y-120,208,350,44,C.mid);k.rr(x-60,y-150,120,90,26,C.mid);k.rr(x-90,y-100,180,300,34,C.ink,{alpha:.35});
  k.layer({y:dy},()=>{k.rr(x-60,y-2,120,170,42,top);for(const [a,b,c,d] of arms){k.line([[x+Math.sign(a)*46,y+30],[x+a,y+b],[x+c,y+d]],C.ink,37);k.line([[x+Math.sign(a)*46,y+30],[x+a,y+b],[x+c,y+d]],top,26);k.circle(x+c,y+d,17,C.cream,{stroke:C.ink,width:6})}face(k,x,y-52,mood,hair)});
  k.rr(x-74,y+142,66,120,26,C.ink);k.rr(x+8,y+142,66,120,26,C.ink);k.rr(x-122,y+66,34,120,16,C.deep);k.rr(x+88,y+66,34,120,16,C.deep);
}
function frame(k,fill,shade,n,fn,cap,at,size=60){
  k.rr(64,66,1152,484,34,fill,{stroke:C.ink,width:8});grain(k,c=>c.roundRect(68,70,1144,476,30),[68,70,1144,476],shade,{alpha:.55});
  k.layer({clip:[68,70,1144,476,30]},fn);k.circle(1156,126,38,C.ink);k.text(n,1156,143,{size:46,font:D,weight:900,fill:C.cream,quiet:true});
  k.kinetic(cap,640,640,{start:at,stagger:.045,dur:.25,style:'rise',...head(size),maxWidth:1220});
}
function safety(k){
  const A=CUT.card,B=A+BAR,Z=B+BAR,sx=k.keys([[B-.2,0],[B+.2,-1280,'inOut'],[Z-.2,-1280],[Z+.2,-2560,'inOut']]);
  k.bg(C.cream);k.layer({x:sx},()=>{
    if(k.t<B+.25)frame(k,C.sky,C.deep,1,()=>{
      const c=8.28,on=k.t>c;
      sitter(k,400,296,{mood:on?'sad':'flat',top:C.gold,arms:on?[[-80,44,-40,96],[86,20,58,96]]:[[-80,44,-40,96],[80,60,30+k.wave(3)*4,106]]});
      sitter(k,880,296,{mood:on?'happy':'flat',top:C.coral,arms:on?[[-78,44,-46,94],[104,14,118,-66+k.wave(2.6)*16]]:undefined,hair:C.rust});
      const u=k.p(7.85,c,'inOut'),ex=k.mix(440,866,u),ey=414-Math.sin(u*Math.PI)*110,q=k.ctx;
      k.line([[812,418],[884,418]],C.ink,30);k.line([[812,418],[884,418]],C.cream,18);
      for(const [w,col] of [[30,C.ink],[18,C.cream]]){q.beginPath();q.moveTo(320,414);q.bezierCurveTo(k.mix(350,470,u),k.mix(420,520,u),k.mix(410,700,u),k.mix(420,k.mix(300,500,k.p(c,c+.3,'back')),u),ex,on?418:ey);k.ink(null,{stroke:col,width:w})}
      k.rr(ex-28,(on?418:ey)-26,58,52,10,on?C.gold:C.pale,{stroke:C.ink,width:7});k.rr(ex-12,(on?418:ey)-9,24,18,4,on?C.coral:C.mid);
      if(on){k.burst(870,418,c,{color:C.cream,count:12,r0:44,r1:130,width:9});const s=k.p(c+.05,c+.35,'back');k.layer({x:640,y:154,scale:s},()=>{k.rr(-190,-42,380,84,42,C.ink);k.circle(-142,0,21,C.gold);k.line([[-151,0],[-144,8],[-132,-8]],C.ink,6);k.text('Paired: 14C',28,13,{size:38,font:T,weight:800,fill:C.cream})})}
    },'Pair your seat belt.',A+.02);
    k.layer({x:1280},()=>{if(k.on(B-.25,Z+.25))frame(k,C.gold,C.ochre,2,()=>{
      const hit=10.32,on=k.t>hit,j=on?Math.exp(-(k.t-hit)*9)*Math.sin((k.t-hit)*50)*9:0;
      k.rect(0,508,1280,60,C.ochre);
      k.layer({x:j},()=>{k.rr(742,108,300,404,[90,90,10,10],C.ink);k.rr(758,124,268,388,[76,76,4,4],C.cream);k.rr(826,170,132,116,44,C.deep,{stroke:C.ink,width:8});k.poly([[840,262],[900,188],[930,188],[866,272]],'#ffffff70');k.rr(784,360,60,16,8,C.coral,{stroke:C.ink,width:5});k.rr(838,122,110,34,8,C.coral);k.text('EXIT',893,147,{size:25,font:D,weight:900,fill:C.cream,small:true,quiet:true})});
      // walker
      const w=k.p(9.3,10.3,'linear'),x=k.mix(210,630,w),s=on?20:Math.sin(k.t*13)*34,by=on?0:-Math.abs(Math.cos(k.t*13))*9;
      const L=(p,c,wd)=>{k.line(p,C.ink,wd+11);k.line(p,c,wd)};
      k.layer({x:x-(on?34*k.p(hit,hit+.2):0),y:by,rot:0},()=>{L([[0,360],[s*.55,430],[s,496]],C.mid,26);L([[0,360],[-s*.55,430],[-s,496]],C.mid,26);k.rr(-46,226,92,160,40,C.coral,{stroke:C.ink,width:8});
        const h=on?[[34,262],[72,300],[64+8*k.wave(1.5),232]]:[[8,262],[46+s*.4,302],[84,284]];L(h,C.coral,24);if(on)L([[-34,262],[-76,300],[-70-8*k.wave(1.5),232]],C.coral,24);face(k,4,178,on?'sad':'happy',C.rust)});
      if(k.t>hit-.16){const y=k.tween(hit-.16,hit,-260,352,'in');k.layer({x:893+j,y,scale:1+.12*Math.exp(-Math.max(0,k.t-hit)*9)},()=>{k.arc(0,-46,48,-90,90,{stroke:C.ink,width:34});k.arc(0,-46,48,-90,90,{stroke:C.pale,width:18});k.line([[-48,-46],[-48,-20]],C.ink,34,{cap:'butt'});k.line([[48,-46],[48,-20]],C.ink,34,{cap:'butt'});k.line([[-48,-50],[-48,-20]],C.pale,18,{cap:'butt'});k.line([[48,-50],[48,-20]],C.pale,18,{cap:'butt'});k.rr(-88,-30,176,136,20,C.coral,{stroke:C.ink,width:9});k.star(0,38,42,C.gold,{stroke:C.ink,width:6})});k.burst(893,352,hit,{color:C.cream,count:14,r0:110,r1:230,width:10})}
    },'Exits are a premium feature.',B+.08)});
    k.layer({x:2560},()=>{if(k.t>Z-.25)frame(k,C.coral,C.rust,3,()=>{
      const hit=12.55,on=k.t>hit,v=k.t-hit,d=on?-34*Math.abs(Math.sin(v*7))*Math.exp(-v*1.8):Math.sin(k.t*30)*1.2;
      [[290,C.gold,C.ink],[640,C.sky,C.rust],[990,C.cream,C.ochre]].forEach(([x,top,hair],i)=>{const o=k.p(hit+i*.09,hit+.22+i*.09,'back'),up=k.wave(2.4,i*.3)*9*o,m=(a,b)=>k.mix(a,b,o);
        sitter(k,x,310,{top,hair,dy:d,mood:o>.4?'wow':'flat',arms:[[m(-78,-98),m(40,2),m(-46,-104),m(86,-104)+up],[m(78,98),m(40,2),m(46,104),m(86,-104)-up]]});
        if(o>0)k.text('!',x+(i-1)*0+68,176,{size:88*o,font:D,weight:900,fill:C.cream,rot:12,stroke:C.ink,width:10,quiet:true})});
    },'In the event of a landing, act surprised.',Z+.05,50)});
  });
  k.wipe(CUT.card,{type:'slide',color:C.coral,dur:.5});
}
// ==== 4. Wing loading ====
const POP=15.47;
function wingScene(k){
  k.bg(C.sand);grain(k,c=>c.rect(0,0,1280,720),[0,0,1280,720],C.ochre,{alpha:.35});
  for(const x of [452,1262])k.line([[x,-10],[x,560]],C.ochre,4);
  const done=k.t>POP,W=[506,58,700,486,130],b=k.p(POP,POP+.5,'back');
  k.rr(478,30,756,542,158,C.cream);k.rr(490,42,732,518,146,C.ochre);
  k.layer({clip:W},()=>{
    k.rect(400,0,900,620,k.lin(0,58,0,540,C.deep,C.sky,C.pale));sun(k,1070,170,66,C.gold);cloud(k,1240-((k.t-14)*150),300,.62,C.white);cloud(k,1580-((k.t-14)*170),196,.4,C.pale);
    // wing in perspective: root at the bottom right, tip far left
    const P=[[1230,420],[640,250],[592,262],[614,290],[900,600],[1230,600]],shape=c=>{P.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath()};
    if(!done){k.layer({clip:shape},()=>{for(let y=230;y<610;y+=32)for(let x=580;x<1240;x+=32)k.rect(x,y,32,32,(x/32+y/32|0)%2?'#e9e4d6':'#cfd3cd',{alpha:.9})});
      k.ctx.beginPath();shape(k.ctx);k.ink(null,{stroke:C.ink,width:6,dash:[22,16],dashOffset:-k.t*40});spinner(k,970,436,62,C.ink,13)}
    else k.layer({x:1230,y:600,scale:.7+.3*b,rot:(1-b)*-9},()=>k.layer({x:-1230,y:-600},()=>{
      k.layer({x:812,y:436,rot:14,scale:1.15},()=>pod(k,0,0,1.25));k.poly(P,C.gold);grain(k,shape,[590,250,640,350],C.ochre);
      k.poly([[640,250],[592,262],[614,290],[668,350],[742,280]],C.coral);k.line([[1230,424],[640,252]],C.cream,7);k.line([[1140,600],[742,360]],C.ochre,5);k.line([[1020,600],[700,384]],C.ochre,4);
      k.layer({x:985,y:462,rot:17,skew:-.3},()=>k.text('BETA',0,20,{size:78,font:D,weight:900,italic:true,fill:C.ink,small:true,quiet:true,alpha:.9}))}));
    bank(k,560,C.white,C.pale,{off:-k.t*200,r:44,seed:2});
    if(done)k.burst(900,400,POP,{color:C.cream,count:16,r0:120,r1:420,width:14,dur:.5});
    k.poly([[560,540],[760,58],[826,58],[626,540]],'#ffffff20');
  });
  k.actor('p1',250,1010,1.95,{motion:done?'celebrate':'concerned',from:done?POP:CUT.wing,emotion:done?'triumphant':'nervous',shadow:false,rot:done?0:k.wave(.6)*1.2,gaze:done?'camera':'none'});
  // headline on the seat back in front
  k.layer({y:k.tween(14.06,14.45,40,0,'back')},()=>{k.rr(-30,560,1340,220,[46,46,0,0],C.coral);grain(k,c=>c.roundRect(-30,560,1340,160,[46,46,0,0]),[-30,560,1340,160],C.rust);k.rect(0,574,1280,5,'#fbf0d870');
    if(!done){k.kinetic('Wing loading...',640,640,{start:14.12,stagger:.08,style:'rise',...head(66,C.cream)});k.bar(340,662,600,20,k.keys([[14.1,.04],[14.6,.62],[14.95,.62],[15.15,.98]]),{back:'#1d3a5560',fill:C.gold})}
    else k.kinetic('There it is.',640,660,{start:POP,stagger:.07,style:'pop',...head(80,C.cream)});
  });
}
// ==== 5. A/B testing up ====
function abTest(k){
  const t0=CUT.test,s=k.tween(17.75,18.2,760,0,'expoOut');
  k.bg(C.sky);cloud(k,190-(k.t-17)*20,560,.7,C.white);cloud(k,560-(k.t-17)*28,250,.42,C.pale);
  k.layer({clip:c=>{c.moveTo(672+s,-10);c.lineTo(1290,-10);c.lineTo(1290,730);c.lineTo(608+s,730);c.closePath()}},()=>{k.rect(500,0,800,720,C.sand);grain(k,c=>c.rect(500,0,800,720),[500,0,800,720],C.gold,{alpha:.8});cloud(k,1190-(k.t-17)*20,214,.45,C.white,C.ochre)});
  k.line([[672+s,-10],[608+s,730]],C.cream,12);
  const up=k.p(18.3,20.4,'in'),r=k.tween(18.2,18.8,0,-17,'inOut');
  k.layer({clip:c=>{c.moveTo(-10,-10);c.lineTo(666+s,-10);c.lineTo(602+s,730);c.lineTo(-10,730);c.closePath()}},()=>jet(k,{x:300+up*140,y:370+k.wave(.6)*5-up*330,scale:.58,rot:r}));
  // Group B considers it, then shakes its whole fuselage: no.
  const no=k.on(18.95,19.75)?Math.sin((k.t-18.95)*21)*5*Math.sin((k.t-18.95)/.8*Math.PI):0,dip=k.keys([[18.3,0],[18.7,7,'inOut'],[18.95,0,'back']]);
  if(s<400)jet(k,{x:978+s,y:330+k.wave(.6,.3)*4+dip,scale:.58,rot:dip+no});
  const lab=(x,at,a,b)=>{const u=k.p(at,at+.35,'back');if(u>0)k.layer({x,y:640,scale:u},()=>{k.rr(-176,-40,352,80,40,C.ink);k.circle(-134,0,30,C.coral);k.text(a,-134,14,{size:38,font:D,weight:900,fill:C.cream,quiet:true});k.text(b,30,15,{size:42,font:D,weight:800,fill:C.cream})})};
  lab(236,17.95,'A','Fly up');lab(1040,18.1,'B','Fly down');
  if(k.t>19.1)k.bubble('No, thank you.',870,492,{fill:C.cream,ink:C.ink,size:42,scale:k.p(19.1,19.4,'back'),font:T,weight:800,maxWidth:500});
  k.kinetic('Our pilot is A/B testing up.',652,112,{start:t0+.08,stagger:.07,style:'rise',...head(62),maxWidth:1240});
  // the captain, perfectly calm, at his switch
  const y=k.tween(t0+.05,t0+.6,1500,1150,'back');k.actor('captain',638,y,1.75,{motion:k.t<17.8?'salute':'nod',from:t0+.3,emotion:'confident',shadow:false});
}
// ==== 6. Known issues ====
function chair(k,x,y,s=1,roll=0){k.layer({x,y,scale:s},()=>{k.rr(-15,-64,30,40,5,C.mid);k.line([[-76,-12],[0,-30],[76,-12]],C.ink,15);k.line([[0,-34],[0,-10]],C.ink,15);for(const a of [-76,0,76]){k.circle(a,2,14,C.ink);k.layer({x:a,y:2,rot:roll},()=>k.line([[-8,0],[8,0]],C.gold,4))}k.rr(-78,-92,156,34,16,C.coral);grain(k,c=>c.roundRect(-78,-92,156,34,16),[-78,-92,156,34],C.rust);k.line([[62,-76],[104,-100],[104,-140]],C.ink,11);k.rr(92,-216,30,104,13,C.coral)})}
function issues(k){
  const t0=CUT.issues,fix=22.5,land=22.96,go=k.p(23.3,24.5,'in')*760,v=k.t-land;
  k.bg(C.pale);sun(k,1010,430,250,C.gold,C.coral);bank(k,508,C.white,C.sky,{off:-k.t*12,r:70,seed:5});
  k.rect(-10,596,1300,140,C.mid);grain(k,c=>c.rect(-10,596,1300,130),[-10,596,1300,130],C.ink);k.rect(-10,592,1300,9,C.cream);for(let i=0;i<8;i++)k.rr(i*200-60,662,110,12,4,C.gold);
  const y=k.keys([[t0,300],[21.3,378,'out'],[fix+.18,372],[land,430,'in']])+(v<0?k.wave(.7)*5:-Math.abs(Math.sin(v*9))*20*Math.exp(-v*4.2)),x=k.tween(t0,21.35,-260,700,'out')+go;
  k.ellipse(x,628,360,16,C.ink,{alpha:.22+.2*k.p(fix,land)});
  // belly doors: open, with nothing inside
  const d=k.p(21.55,21.8,'back')*(1-k.p(22.3,22.46));
  for(const gx of [-190,236])if(d>0){k.layer({x:x+gx,y:y+50},()=>{k.rr(-32,-8,64,14,4,C.ink);k.layer({x:-32,y:4,rot:78*d},()=>k.rr(0,-4,34,8,3,C.white,{stroke:C.mid,width:3}));k.layer({x:32,y:4,rot:-78*d},()=>k.rr(-34,-4,34,8,3,C.white,{stroke:C.mid,width:3}))})}
  if(k.t>fix){const r=k.p(fix+.02,fix+.35,'back');for(const gx of [-196,240])chair(k,x+gx,628-14+(1-r)*160,.98,go*3)}
  jet(k,{x,y,scale:1});
  if(k.on(21.75,22.45))for(const gx of [-190,236])for(let i=0;i<3;i++){const u=(k.t-21.75-i*.08)/.55;if(u>0&&u<1)k.circle(x+gx+(i-1)*20*u,y+72+u*70,9*(1-u)+3,C.sand)}
  if(v>0)for(const gx of [-196,240])k.burst(x+gx,600,land,{color:C.cream,count:9,r0:60,r1:130,width:8});
  if(k.t<fix+.02){k.kinetic('Known issues:',70,128,{start:t0+.12,stagger:.1,style:'rise',...head(66),align:'left'});k.kinetic('wheels.',610,128,{start:21.35,style:'slam',size:88,font:S,weight:700,italic:true,fill:C.coral,align:'left'})}
  else{k.kinetic('Workaround:',70,128,{start:fix+.02,stagger:.08,style:'rise',...head(66),align:'left'});k.kinetic('office chairs.',566,128,{start:land-.05,stagger:.08,style:'slam',size:88,font:S,weight:700,italic:true,fill:C.coral,align:'left'})}
}
// ==== 7. Arrivals ====
const BACK=28.55;
function endCard(k){
  const t0=CUT.end;
  k.bg(k.lin(0,0,0,720,C.deep,C.sky));k.rays(960,360,'#fbf0d82e',{count:20,speed:.008,r:1400});
  sun(k,960,k.tween(t0,t0+1,620,290,'back'),222);bank(k,520,C.pale,C.deep,{off:-k.t*16,r:78,seed:3});
  // the jet arrives, hovers, then is reverted
  const rev=k.t>BACK,jx=k.tween(t0,25.6,1800,962,'out')+k.p(BACK,29.7,'in')*900,jy=k.tween(t0,25.6,120,262,'out')+k.wave(.35)*6-k.p(BACK,29.7,'in')*70;
  jet(k,{x:jx,y:jy,scale:.62,rot:-5+k.wave(.3)+(rev?Math.sin((k.t-BACK)*40)*1.2*Math.exp(-(k.t-BACK)*3):0),flip:true});
  bank(k,618,C.white,'#b4d3cc',{off:-k.t*30,r:92,seed:6});
  // lock-up
  const L=(s,x,y,a,fill)=>k.layer({x:-160*(1-k.p(a,a+.4,'expoOut')),alpha:k.p(a,a+.12)},()=>k.text(s,x,y,{size:154,font:D,weight:900,italic:true,fill,align:'left',tracking:-3,quiet:true}));
  L('BETA',58,206,t0+.2,C.cream);L('AIR',58,338,t0+.34,C.cream);
  k.layer({x:438,y:286,scale:k.p(t0+.6,t0+.95,'back'),rot:-10+k.wave(.3)*3},()=>{k.circle(0,0,58,C.coral);grain(k,c=>c.arc(0,0,58,0,7),[-58,-58,116,116],C.rust);k.circle(0,0,49,null,{stroke:C.cream,width:3});k.text('v0.9',-2,14,{size:38,font:D,weight:900,italic:true,fill:C.cream})});
  k.kinetic('We’ll fix it in the next flight.',62,404,{start:t0+.75,stagger:.06,style:'rise',size:39,font:S,weight:700,italic:true,fill:C.ink,align:'left'});
  // arrival board
  const by=k.tween(25.55,26,330,0,'back');k.layer({y:by},()=>{for(const x of [180,1090])k.rect(x,640,14,120,C.mid);k.rr(46,446,1188,224,22,'#142b41');k.rr(54,454,1172,208,16,'#1a344f');
    flaps(k,[[26.25,'LANDED',C.gold],[BACK,'UPDATE',C.cream]],74,469,12,{cw:87,ch:84,gap:8});
    flaps(k,[[27.19,'(SOME USERS)',C.cream],[BACK+.1,'ROLLED BACK',C.gold]],74,563,12,{cw:87,ch:84,gap:8})});
  k.legal('Landing is rolling out gradually. Complaints are logged as feature requests. Snacks are open source.',{y:700,size:17,fill:C.ink});
}
export default defineAd({
  id:'beta-air',title:'BETA AIR',tagline:'We’ll fix it in the next flight.',seconds:30,
  cast:{steward:{name:'Steward',rig:rig('0287_average_aviation')},captain:{name:'Captain',rig:rig('0316_petite_aviation')},p1:{name:'Passenger',rig:rig('0662_average_loungewear')},p2:{name:'Passenger two',rig:rig('0402_broad_knitwear')}},
  draw(k){
    dustPath(k);
    if(k.t<CUT.board)opening(k);else if(k.t<CUT.card)boarding(k);else if(k.t<CUT.wing)safety(k);else if(k.t<CUT.test)wingScene(k);else if(k.t<CUT.issues)abTest(k);else if(k.t<CUT.end)issues(k);else endCard(k);
    cloudWipe(k,CUT.board);k.wipe(CUT.card,{type:'slide',color:C.coral,dur:.5});cloudWipe(k,CUT.wing,C.white,.7);k.wipe(CUT.test,{type:'circle',color:C.gold,dur:.5});cloudWipe(k,CUT.issues,C.white,.7);k.wipe(CUT.end,{type:'slide',color:C.coral,dur:.5});
    paperDust(k);
  },
  sound(s){
    // Swinging lounge at 128: one step is an eighth note, a bar is eight steps.
    const B=64,sw=.34,brush={hat:'x.xxx.xx',snap:'..x...x.',shaker:'-.x.-.x.',kick:'x.......x..-....'};
    const comp=[{voice:'pluck',pattern:'...x..x.',octave:4,gain:.26,length:1},{voice:'marimba',pattern:'x..x....',octave:4,gain:.3,length:2}];
    s.music({bpm:B,swing:sw,beatsPerChord:2,chords:'Fmaj7 Dm7',drums:brush,parts:comp,melody:[
      {voice:'bass',notes:'F2:2 A2:2 C3:2 E3:2 D3:2',gain:.55},{voice:'brass',notes:'A4+C5+E5:3 -:1 G4+C5:1 A4+C5+E5:3 F5:2',gain:.42},{voice:'bell',notes:'-:4 E6:1 C6:1 A5:2 C6:2',gain:.2}]},{from:0,to:2.34,gain:.5,fadeOut:.02});
    s.music({bpm:B,swing:sw,beatsPerChord:2,chords:'Dm7',drums:brush,parts:comp,melody:[{voice:'bass',notes:'A2:2 C3:2 D3:1',gain:.55},{voice:'brass',notes:'F5:1 A5:3',gain:.42}]},{from:2.93,to:3.75,gain:.5});
    // Boarding to the end of the safety card
    s.music({bpm:B,swing:sw,beatsPerChord:2,chords:'Gm7 C7 Fmaj7 Dm7 Gm7',drums:brush,parts:comp,melody:[
      {voice:'bass',notes:'G2:2 Bb2:2 D3:2 F3:2 E3:2 C3:2 G2:2 Bb2:2 A2:2 C3:2 E3:2 C3:2 D3:2 F3:2 A2:2 D3:2 G2:2 Bb2:2 D3:2 F3:2',gain:.55},
      {voice:'bell',notes:'D6:3 Bb5:1 G5:2 F5:2 E5:3 G5:1 Bb5:4 A5:3 C6:1 E6:2 C6:2 F6:2 D6:1 A5:1 C6:4 D6:3 Bb5:1 D6:4',gain:.26},
      {voice:'brass',notes:'-:6 G4+Bb4+D5:1 -:5 E4+G4+Bb4+D5:2 -:6 A4+C5+E5:1 -:7 F4+A4+C5:1 -:7 G4+Bb4+D5:1',gain:.36}]},{from:3.75,to:12.52,gain:.5,fadeOut:.03});
    s.music({bpm:B,swing:sw,beatsPerChord:2,chords:'C7',drums:{...brush,crash:'x.......'},parts:comp,melody:[{voice:'brass',notes:'E5+G5+Bb5:2 D5+F#5+A5:1 E5+G5+Bb5:3',gain:.45},{voice:'bass',notes:'C3:2 E3:2 G3:2',gain:.5}]},{from:12.65,to:14.06,gain:.5});
    // Hold music while the wing loads: one hopeful vibraphone.
    s.music({bpm:B,swing:sw,chords:'C7',melody:[{voice:'bell',notes:'G5:1 Bb5:1 G5:1 Bb5:1 G5:1 Bb5:1',gain:.4}],drums:{hat:'x.x.'}},{from:14.06,to:15.44,gain:.24});
    s.music({bpm:B,swing:sw,beatsPerChord:2,chords:'Fmaj7 Bbmaj7 Gm7 C7 Fmaj7',drums:brush,parts:comp,melody:[
      {voice:'brass',notes:'A4+C5+F5:4 -:2 A5:1 C6:1 D6:3 Bb5:1 A5:2 F5:2 G5:3 Bb5:1 D5:4 -:5 Bb4+D5:1 E5+G5:2',gain:.36},
      {voice:'bass',notes:'F2:2 A2:2 C3:2 A2:2 Bb2:2 D3:2 F3:2 D3:2 G2:2 Bb2:2 D3:2 G2:2',gain:.55},{voice:'bell',notes:'F6:4 -:8 F6:1 D6:1 Bb5:2 G5:4 Bb5:4',gain:.18}]},{from:15.47,to:21.53,gain:.5,fadeOut:.03});
    s.music({bpm:B,swing:sw,beatsPerChord:2,chords:'Gm7 C7',drums:{...brush,tamb:'..x...x.'},parts:comp,melody:[
      {voice:'bass',notes:'-:2 D3:2 G2:2 Bb2:2 C3:2 E3:1',gain:.55},{voice:'brass',notes:'-:2 F5+A5+D6:2 -:1 D5:1 F5:1 A5:1 Bb5:2 G5:1',gain:.42}]},{from:22.5,to:24.375,gain:.5});
    // Logo: big finish, then a held F6.
    s.music({bpm:B,swing:sw,beatsPerChord:2,chords:'Gm7 F6',drums:{hat:'x.xxx.xx........',snap:'..x...x.........',crash:'x.......x.......',kick:'x.......x.......'},melody:[
      {voice:'brass',notes:'Bb4+D5+F5:3 A5:1 G5+Bb5:2 E5+G5+C6:2 A4+C5+D5+F5:7',gain:.45},{voice:'bass',notes:'G2:2 D3:2 C3:2 E3:2 F2:7',gain:.55},{voice:'bell',notes:'-:9 C6:1 D6:1 F6:1 A6:5',gain:.24}]},{from:24.375,to:28.3,gain:.52,fadeOut:.5});
    s.music({bpm:B,swing:sw,chords:'F',melody:[{voice:'bell',notes:'A6:1 F6:1 D6:1 C6:1',gain:.35},{voice:'brass',notes:'-:4 F4+A4+C5:1',gain:.4},{voice:'bass',notes:'-:4 F2:1',gain:.5}]},{from:28.6,to:30,gain:.4});
    s.bed('wind_breeze',0,3.6,.14);s.q('whoosh_slow',.1,{gain:.35,pan:-.3});s.q('light_switch',2.34,{gain:.4});for(let i=0;i<4;i++)s.q('gameshow_wheel_tick',2.4+i*.13,{gain:.14,to:2.5+i*.13});s.q('whoosh_fast',2.93,{gain:.4});
    s.q('whoosh_slow',3.35,{gain:.25});s.q('gameshow_wheel_tick',3.9,{gain:.4,to:4.9});s.q('gameshow_wheel_tick',4.4,{gain:.3,to:5.1,rate:1.2});s.q('paper_rustle',5.35,{gain:.35});s.q('paper_tear',6.12,{gain:.2});s.q('impact_thud',6.54,{gain:.45});
    s.q('paper_rustle',7.4,{gain:.3});s.q('glass_clink',8.28,{gain:.35});s.q('commercial_pop',8.35,{gain:.3});s.q('whoosh_fast',9.2,{gain:.2});s.q('impact_metal_clang',10.32,{gain:.3});s.q('whoosh_fast',11.08,{gain:.2});
    s.q('crowd_gasp',12.55,{gain:.45});s.bed('wind_breeze',14.06,16.8,.12);s.q('commercial_pop',15.47,{gain:.5,rate:.8});s.q('commercial_sparkle',15.5,{gain:.25});
    s.q('commercial_pop',17.95,{gain:.25});s.q('commercial_pop',18.1,{gain:.25,rate:.85});s.q('whoosh_slow',18.4,{gain:.3,pan:-.4});s.q('hull_groan',18.95,{gain:.16,rate:1.8,pan:.4,to:19.9});
    s.q('impact_thud',21.4,{gain:.35});s.q('door_open_creak',21.55,{gain:.4,to:22.3,rate:1.3});s.q('commercial_pop',22.52,{gain:.4});s.q('chair_scrape',22.96,{gain:.35});s.q('fabric_rustle',22.98,{gain:.3});s.q('whoosh_slow',23.4,{gain:.25,pan:.4});
    s.q('whoosh_slow',24.5,{gain:.25,pan:.4});s.q('gameshow_wheel_tick',26.25,{gain:.35,to:26.7});s.q('gameshow_wheel_tick',27.19,{gain:.4,to:27.7});s.q('crowd_applause_small',26.4,{gain:.14,to:28.4});s.q('gameshow_wheel_tick',28.55,{gain:.4,to:29.1});s.q('whoosh_slow',28.6,{gain:.35,rate:.8,pan:-.2});
  }
});
