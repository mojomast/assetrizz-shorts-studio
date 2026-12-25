// WRAPPER, the gum: a macro-glossy fresh-breath ad for a product that is only its packaging.
import {defineAd,rnd,clamp,mix,ease} from '../kit.mjs';

const INK='#05303b',DEEP='#04222c',MINT='#5ff0d2',ICE='#e6fbf8',PINK='#ff1f8f',WHITE='#ffffff',M='Montserrat',P='Poppins';
const T={tear:2,pro:2.5,ent:3.75,agent:5,open:6.25,cash:8.75,end:10.5,hike:12.5,gone:13.6,wrap:13.9};   // 120 bpm
const D2R=Math.PI/180;

// ---- foil: jittered facets looking up a chrome ramp ----
const SILVER=[[62,96,110],[150,190,200],[232,248,250],[255,255,255],[178,212,220],[98,138,152],[210,238,242],[255,255,255]];
const HOLO=[[255,31,143],[255,150,208],[255,255,255],[95,240,210],[190,255,240],[255,255,255],[170,150,255],[255,90,170]];
function ramp(v,set){v=(v%1+1)%1*set.length;const i=Math.floor(v),f=v-i,a=set[i],b=set[(i+1)%set.length];return `rgb(${a.map((q,j)=>Math.round(mix(q,b[j],f))).join()})`}
function foil(k,x,y,w,h,phase,{cell=30,set=SILVER,rough=.34,seed=0}={}){
  const nx=Math.max(1,Math.round(w/cell)),ny=Math.max(1,Math.round(h/cell)),c=k.ctx,at=(i,j)=>{const e=i%nx&&j%ny?1:0,n=i*37+j*101+seed;return [x+(i+(e?(rnd(n,1)-.5)*.8:0))*w/nx,y+(j+(e?(rnd(n,2)-.5)*.8:0))*h/ny]};
  c.save();c.lineWidth=.9;
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const q=[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)],flip=rnd(i*13+j*71+seed,5)>.5;
    (flip?[[0,1,2],[0,2,3]]:[[0,1,3],[1,2,3]]).forEach((tri,n)=>{const v=phase+(i/nx)*.55+(j/ny)*.35+(rnd(i*19+j*53+n*7+seed,3)-.5)*rough;c.fillStyle=c.strokeStyle=ramp(v,set);c.beginPath();tri.forEach((m,z)=>c[z?'lineTo':'moveTo'](...q[m]));c.closePath();c.fill();c.stroke()})}
  c.restore();
}
const SKINS={
  base:{paper:['#ffffff','#d9f7f2','#a9e6dc'],ink:INK,label:'WRAPPER',sub:'THE GUM',set:SILVER},
  pro:{paper:['#a9ffec',MINT,'#17b79b'],ink:INK,label:'PRO',sub:'NOW WITH MORE WRAPPER',set:SILVER},
  ent:{paper:['#2c6675','#0c4250',DEEP],ink:'#e9fbff',label:'ENTERPRISE',sub:'CONTACT US FOR FLAVOUR',set:SILVER},
  agent:{paper:null,ink:WHITE,label:'AGENTIC',sub:'CHEWS ITSELF',set:HOLO}
};
const TEARX=196;
// One face of the stick, drawn flat; the caller has already set the projection.
function face(k,skin,w,h,light,broad,strip=true){
  const s=SKINS[skin];foil(k,-w/2,-h/2,w,h,light,{cell:broad?13:15,rough:.26,set:s.set});
  const a=-w/2+44,b=w/2-44;
  if(s.paper)k.rect(a,-h/2,b-a,h,k.lin(0,-h/2,0,h/2,...s.paper));
  else{const u=light*1.7;k.rect(a,-h/2,b-a,h,k.lin(a+Math.sin(u)*120,-h/2,b+Math.sin(u)*120,h/2,'#ff1f8f','#c22bd8',[.45,'#5f5bff'],[.62,'#18c9c0'],[.8,'#ff5fb0'],[1,'#ff1f8f']))}
  if(!broad)return;
  k.layer({clip:[a,-h/2,b-a,h]},()=>{
    k.poly([[a,h/2],[a,-h/2+20],[a+180,h/2]],s.paper?'#ffffff40':'#ffffff30');k.poly([[a,h/2],[a,h/2-70],[a+110,h/2]],PINK);
    const cx=(a+TEARX-24)/2;k.text(s.label,cx+8,h*.13,{size:h*.44,font:M,weight:900,italic:true,fill:s.ink,tracking:-2,max:TEARX-a-66,quiet:true});k.text(s.sub,cx+8,h*.34,{size:h*.1,font:P,weight:600,fill:s.ink,tracking:3,max:TEARX-a-80,quiet:true});
    if(skin==='ent'){k.star(b-34,-h/2+38,26,'#d5e9ee',{points:14,inner:.82});k.star(b-34,-h/2+38,12,DEEP)}
    if(skin==='agent')for(let i=0;i<4;i++)k.star(a+30+i*110,-h/2+22+(i%2)*10,11,WHITE,{points:4,inner:.2,rot:light*200});
    const g=((light*1.1)%1+1)%1*(w+420)-w/2-210;k.poly([[g,-h/2],[g+92,-h/2],[g+20,h/2],[g-72,h/2]],'#ffffff70');k.poly([[g+112,-h/2],[g+128,-h/2],[g+56,h/2],[g+40,h/2]],'#ffffff70');
    k.rect(a,-h/2,b-a,h*.09,'#ffffff88');k.rect(a,h/2-h*.08,b-a,h*.08,'#00303a22');
  });
  if(strip){k.rect(TEARX-15,-h/2,30,h,k.lin(0,-h/2,0,h/2,'#ff7cc0',PINK,'#b8005c'));for(let i=0;i<9;i++)k.circle(TEARX-19,-h/2+(i+.5)*h/9,2,'#00303a55'),k.circle(TEARX+19,-h/2+(i+.5)*h/9,2,'#00303a55')}
  k.rect(a-3,-h/2,5,h,'#00303a33');k.rect(b-2,-h/2,5,h,'#00303a33');
}
// A true orthographic box, so every face is one affine transform. Angles in degrees.
function stick(k,{x=0,y=0,s=1,rx=0,ry=0,rz=0,skin='base',w=600,h=178,d=30,light=0,strip=true}={}){
  const cx=Math.cos(rx*D2R),sx=Math.sin(rx*D2R),cy=Math.cos(ry*D2R),sy=Math.sin(ry*D2R),rot=([a,b,c])=>{const X=a*cy+c*sy,Z=-a*sy+c*cy;return [X,b*cx-Z*sx,b*sx+Z*cx]};
  const F=[[[1,0,0],[0,1,0],[0,0,1],w,h,d,1],[[-1,0,0],[0,1,0],[0,0,-1],w,h,d,1],[[1,0,0],[0,0,1],[0,-1,0],w,d,h,0],[[1,0,0],[0,0,-1],[0,1,0],w,d,h,0],[[0,0,-1],[0,1,0],[1,0,0],d,h,w,2],[[0,0,1],[0,1,0],[-1,0,0],d,h,w,2]];
  k.layer({x,y,scale:s,rot:rz},()=>{for(const [u,v,n,fw,fh,depth,kind] of F){const N=rot(n);if(N[2]<=.004)continue;const U=rot(u),V=rot(v);
    k.ctx.save();k.ctx.transform(U[0],U[1],V[0],V[1],N[0]*depth/2,N[1]*depth/2);
    if(kind===2)foil(k,-fw/2,-fh/2,fw,fh,light+.4,{cell:12});else face(k,skin,fw,fh,light+N[1]*.5+N[0]*.3,kind===1,strip);
    k.rect(-fw/2,-fh/2,fw,fh,N[1]<0?'#ffffff':'#04222c',{alpha:clamp((1-N[2])*(N[1]<0?.45:.5))});k.ctx.restore()}});
}
const zig=(x,h=300)=>Array.from({length:25},(_,i)=>[x+(i%2?9:-9),-h+i*h/12]);
// The same stick in two torn halves, u 0..1 apart. `o` as for stick(), but upright.
function torn(k,u,o){const {x,y,s=1,rz=0}=o;
  for(const side of [-1,1])k.layer({x:x+side*u*(side<0?820:640),y:y+u*u*(side<0?260:-330),rot:rz+side*u*(side<0?38:64),scale:s},()=>{
    const z=zig(TEARX+side*2);k.layer({clip:c=>{z.forEach(([a,b],i)=>c[i?'lineTo':'moveTo'](a,b));c.lineTo(side*900,300);c.lineTo(side*900,-300);c.closePath()}},()=>{stick(k,{...o,x:0,y:0,s:1,rz:0,strip:false});k.line(zig(TEARX+side*2,96).map(([a,b],i)=>[TEARX+side*2+(i%2?7:-7),b]),WHITE,7)})});
}
// Magenta pull strip whipping off the pack.
function ribbon(k,x,y,s,u){if(u<=0||u>=1)return;const e=ease.out(u),pts=[];for(let i=0;i<=22;i++){const q=i/22;pts.push([x+(TEARX+e*330*q+Math.sin(q*7+u*9)*34*e*q)*s,y+(90-e*q*520-(1-q)*u*u*600-q*180*(1-e)+Math.cos(q*6+u*8)*20*e)*s])}
  k.line(pts,'#a80056',30*s,{alpha:1-u**4,cap:'butt'});k.line(pts.map(([a,b])=>[a-4*s,b-4*s]),PINK,24*s,{alpha:1-u**4,cap:'butt'});k.line(pts.map(([a,b])=>[a-9*s,b-6*s]),'#ff9fd0',5*s,{alpha:1-u**4,cap:'butt'})}

// ---- weather ----
function crystal(k,x,y,r,rot,a=1){k.layer({x,y,rot,scale:r/100,alpha:a},()=>{
  const p=[[0,-120],[34,-74],[40,70],[6,118],[-36,64],[-30,-70]];k.poly(p,k.lin(-40,-100,40,110,'#ffffffee','#bff5ec99','#ffffffcc'));k.poly([p[0],p[1],p[2],[8,60],[4,-62]],'#7fe3d566');k.poly([p[0],[4,-62],[8,60],p[4],p[5]],'#ffffff88');k.poly([p[2],p[3],[8,60]],'#ffffffdd');k.poly([p[3],p[4],[8,60]],'#4fc9ba66');k.poly(p,null,{stroke:'#ffffff',width:2})})}
function wind(k,{n=9,color='#ffffff',speed=900,alpha=.5}={}){for(let i=0;i<n;i++){const y=40+rnd(i,1)*640,u=((rnd(i,2)+k.t*speed*(.5+rnd(i,3))/2200)%1),x=u*2000-500,len=180+rnd(i,4)*260,c=k.ctx;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+len*.3,y-26,x+len*.6,y+26,x+len,y-6);k.ink(null,{stroke:color,width:2+rnd(i,5)*4,alpha:alpha*Math.sin(u*Math.PI)})}}
function frost(k,{front=false,speed=1,n=9}={}){for(let i=0;i<n;i++){const z=front?1:.35+rnd(i,3)*.3,u=(rnd(i,1+(front?9:0))+k.t*.07*speed*(front?1.7:1))%1,x=1400-u*1560,y=front?(i%2?650+rnd(i,6)*70:60+rnd(i,6)*50):90+rnd(i,2)*560;crystal(k,x,y,(front?74:38)*(z+rnd(i,4)*.5),rnd(i,5)*360+k.t*(front?44:24)*(i%2?1:-1),front?.95:.75)}
  for(let i=0;i<40;i++){const u=(rnd(i,7)+k.t*(.06+rnd(i,8)*.12)*speed)%1;k.circle(1320-u*1400,rnd(i,9)*720+20*Math.sin(k.t*2+i),1.5+rnd(i,10)*3,'#ffffff',{alpha:.85})}}
const shade=(k,x,y,s,c='#05303b')=>k.layer({x,y,sy:.13,scale:s},()=>k.circle(0,0,330,k.rad(0,0,330,c+'66',[.55,c+'2b'],[1,c+'00'])));
// Huge type cropped by the frame, drifting against the product.
function giant(k,str,y,size,fill,{from,dx=-60,x=640,dur=1.2,alpha=1}){const u=k.p(from,from+.3,'expoOut');k.text(str,x+k.tween(from,from+dur*1.6,60,dx,'linear'),y,{size,font:M,weight:900,italic:true,tracking:-size*.045,fill,alpha:alpha*u,scale:mix(1.25,1,u),quiet:true})}

function hero(k){const t=k.t;                                                                  // 0 - 2.5
  k.bg(k.lin(0,0,900,720,'#ffffff','#c9f7ee',MINT));k.bg(k.rad(640,330,560,'#ffffffdd','#ffffff00'));wind(k,{color:'#ffffff',alpha:.9});
  giant(k,'FRESH',520,470,'#ffffff',{from:-.3,dur:2.6});frost(k,{speed:2});
  const u=k.p(0,1.55,'inOut'),x=k.keys([[0,560],[1.6,640]],'out'),y=k.keys([[0,280],[1.6,340]],'out'),o={x,y,s:k.keys([[0,1.9],[1.55,1.4]]),rx:mix(-390,-12,u),ry:mix(-34,10,u),rz:mix(-24,-7,u),light:.15+t*.33};
  shade(k,640,640,1.3);
  if(t<T.tear)stick(k,o);else{const v=k.p(T.tear+.05,T.pro+.25,'in');stick(k,{x:640,y:340,s:k.tween(T.tear,T.pro,1.1,1.36,'out'),rx:-10,ry:-8,rz:-7,skin:'pro',light:.2+t*.4});torn(k,v,o);ribbon(k,x,y,1.4,k.p(T.tear-.15,T.pro,'linear'))}
  if(t<T.tear+.3)k.kinetic('The gum.',1190,640,{start:.75,stagger:.12,style:'rise',size:78,font:P,weight:600,fill:INK,align:'right',tracking:-2,end:T.tear+.35});
  frost(k,{front:true,n:5,speed:2});
}
function level(k,from,to,skin,next,bg,big,ink,cap,capInk){const t=k.t,u=t-from,cut=to-.42;
  k.bg(bg);wind(k,{alpha:.35,n:8});giant(k,big,k.mix(505,505,1),big.length>6?250:big.length>3?300:560,ink,{from,dx:-80,dur:to-from});frost(k,{speed:2.4,n:6});
  const o={x:640,y:352+6*k.wave(.6),s:k.tween(from,from+.35,1.3,1.46,'back'),rx:k.tween(from,to,-14,12,'inOut'),ry:k.tween(from,to,-9,14,'inOut'),rz:k.tween(from,to,-7,-3,'linear'),skin,light:.1+t*.42};
  shade(k,640,650,1.35,'#02161c');
  if(t<cut+.06)stick(k,o);else{const v=k.p(cut+.06,to+.12,'in');if(next)stick(k,{x:640,y:352,s:k.tween(cut,to,1.05,1.3),rx:-14,ry:-9,rz:-7,skin:next,light:.1+t*.42});torn(k,v,o)}
  ribbon(k,o.x,o.y,o.s,k.p(cut-.12,to,'linear'));k.burst(640+TEARX*1.4,330,cut,{color:'#ffffff',r0:120,r1:330,count:16,width:7});
  frost(k,{front:true,n:4,speed:2.5});
  if(cap)k.kinetic(cap,90,650,{start:from+.02,stagger:.04,dur:.26,style:'rise',size:60,font:P,weight:600,fill:capInk,align:'left',tracking:-1.5});
}
function nothing(k){const t=k.t,a=T.open;                                                        // the opened foil
  k.bg(k.lin(0,0,0,720,'#f3fdfb','#cfeee9'));
  const z=k.keys([[a,1],[a+.75,1.04],[a+1.45,3.05,'inOut'],[T.cash,3.3,'linear']]);
  k.cam({x:640,y:k.keys([[a+.75,360],[a+1.45,362]]),zoom:z,rot:k.keys([[a,-3],[T.cash,1]],'linear')},()=>{
    shade(k,650,610,1.5);const g=k.p(a-.05,a+.35,'back');
    k.layer({x:640,y:360,scale:mix(.5,1,g)},()=>{
      const edge=[];for(let i=0;i<=20;i++)edge.push([-470+i*47,-262+(i%2?9:-5)]);edge.push([478,-90],[470,40],[480,250]);for(let i=20;i>=0;i--)edge.push([-470+i*47,258+(i%2?-8:7)]);edge.push([-480,90],[-471,-70]);
      k.layer({x:12,y:18},()=>k.poly(edge,'#05303b33'));
      k.layer({clip:c=>{edge.forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](x,y));c.closePath()}},()=>{foil(k,-490,-275,980,550,.1+t*.05,{cell:17,rough:.3});
        k.rect(-490,-275,980,550,k.rad(0,0,520,'#ffffff80','#ffffff22',[1,'#2c667577']));
        for(let i=0;i<16;i++){const q=rnd(i,21)*980-490,w=rnd(i,22)*550-275,e=q+(rnd(i,23)-.5)*420,f=w+(rnd(i,24)-.5)*300;k.poly([[q,w],[e,f],[e+16,f+22]],'#ffffff66');k.line([[q,w+2],[e,f+2]],'#2c667566',1.6)}
        const sh=-700+(t-a)*520;k.poly([[sh,-275],[sh+190,-275],[sh+20,275],[sh-170,275]],'#ffffff66');
        for(const [q,v] of [[-105,1],[105,1],[-310,0],[310,0]])v?(k.rect(-490,q,980,3,'#ffffff'),k.rect(-490,q+3,980,3,'#2c667566')):(k.rect(q,-275,3,550,'#ffffff'),k.rect(q+3,-275,3,550,'#2c667566'));
        k.rr(-290,-88,580,176,16,'#0c425018',{stroke:'#ffffffcc',width:3})});
      // the entire product
      const n=k.p(a+.3,a+.6,'back');k.layer({rot:mix(-14,-2.5,n),y:mix(-40,0,n),alpha:k.p(a+.3,a+.42)},()=>{k.rr(-133+3,-25+5,266,54,3,'#05303b44');k.rr(-133,-25,266,54,3,WHITE);k.rect(-133,-25,6,54,PINK);k.text("Powered by someone else's gum.",4,7,{size:14,font:P,weight:600,fill:INK})});
    });
  });
  if(t<a+1)for(let i=0;i<26;i++){const u=(t-a)/.9,q=rnd(i,1)*6.28;if(u>0&&u<1)k.star(640+Math.cos(q)*(200+600*u*rnd(i,2)),340+Math.sin(q)*(120+330*u*rnd(i,3)),9*(1-u),'#ffffff',{points:4,inner:.25})}
}
const chrome=(k,s)=>k.lin(0,-s*.76,s*.25,s*.02,'#ffffff',[.3,'#d7eef2'],[.48,'#7ea7b3'],[.54,'#3f6876'],[.62,'#e9fbff'],[.85,'#ffffff'],[1,'#9cc6cf']);
function cash(k){const t=k.t,a=T.cash;
  k.bg(k.rad(420,300,900,'#ff5fb0',PINK,'#c4006a'));wind(k,{n:12,alpha:.35,speed:1600});
  const z=k.tween(a,T.end,1,1.06,'linear');k.cam({zoom:z,shake:k.tween(a+.45,a+.75,7,0)},()=>{
    for(let i=0;i<9;i++){const u=((t-a)*.55+rnd(i,31))%1;stick(k,{x:60+i*150+rnd(i,32)*60,y:-120+u*960,s:.24+rnd(i,33)*.16,rx:t*260+i*70,ry:20,rz:rnd(i,34)*180+t*70,light:t*.5+i})}
    const n=Math.round(k.tween(a,a+.45,1,40,'in'));k.text('$'+n,-14+44,478,{size:480,font:M,weight:900,italic:true,tracking:-34,align:'left',fill:'#7a0044',quiet:true});k.text('$'+n,26,465,{size:480,font:M,weight:900,italic:true,tracking:-34,align:'left',fill:chrome(k,480),quiet:true});
    k.kinetic('MILLION RAISED.',1196,624,{start:a+.4,stagger:.12,style:'slam',size:114,font:M,weight:900,italic:true,fill:WHITE,stroke:'#b8005c',width:16,align:'right',tracking:-5,maxWidth:1220});
  });
  for(let i=0;i<14;i++)k.star(rnd(i,1)*1280,60+rnd(i,2)*600,(6+rnd(i,3)*14)*Math.max(0,Math.sin(t*5+i)),WHITE,{points:4,inner:.16});
}
// Word-mark: letters printed on a serrated foil strip. It tears after "WRAP".
const LX=62,LY=302,LS={size:138,font:M,weight:900,italic:true,tracking:-6};
function mark(k){const t=k.t,wd=k.measure('WRAP',LS)+4,pw=k.measure('PER',LS),a=T.end,w1=wd+38,fall=t-T.wrap;
  const half=(x0,x1,l,r,str,tx,off=0)=>{const p=[];const tooth=(x,s,dir)=>{for(let i=0;i<=12;i++)p.push([x+(i%2?s:0),dir>0?-128+i*14.4:44.8-i*14.4])};tooth(x1,r,1);tooth(x0,l,-1);
    k.layer({x:8,y:12},()=>k.poly(p,'#05303b30'));k.layer({clip:c=>{p.forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](x,y));c.closePath()}},()=>{foil(k,-20-off,-132,w1+pw+80,180,.55+t*.09,{cell:15,rough:.24});k.rect(-20,-132,w1+pw+90,180,'#ffffff66')});
    k.text(str,tx+4,5,{...LS,align:'left',fill:'#ffffffcc',quiet:true});k.text(str,tx,0,{...LS,align:'left',fill:INK,quiet:true})};
  const u=k.p(a+.05,a+.4,'back');k.layer({x:LX,y:LY,scale:mix(.6,1,u),alpha:k.p(a+.05,a+.15),rot:-3},()=>{half(0,w1-6,-12,fall>0?12:0,'WRAP',30);
    const f=Math.max(0,fall),lag=f>0?Math.min(1,f/.22):0;k.layer({x:w1-6,y:-40+f*f*(f>.2?1500:200),rot:lag*22+Math.max(0,f-.2)*120},()=>k.layer({y:40},()=>half(0,pw+32,fall>0?12:0,12,'PER',-2,w1-6)))});
  return LX+w1;
}
function end(k){const t=k.t,a=T.end;
  k.bg(k.lin(0,0,900,720,'#ffffff','#c9f7ee',MINT));k.bg(k.rad(960,340,430,'#ffffffee','#ffffff00'));wind(k,{alpha:.9,n:7,speed:500});frost(k,{n:7});
  const price=t<T.hike+.25?1:Math.round(k.tween(T.hike+.25,T.gone,1,900,'in')),shrink=t<T.hike+.25?1:k.keys([[T.hike+.25,1],[T.hike+.5,.72],[T.hike+.62,.74],[T.hike+.85,.42],[T.gone-.14,.44],[T.gone,0]],'back');
  shade(k,1070,628,.75*shrink+.01);
  if(shrink>.01)stick(k,{x:1070+(t>T.hike+.25?4*Math.sin(t*60)*shrink:0),y:k.tween(a,a+.5,900,340,'back'),s:shrink*.98,rx:k.tween(a,a+1.1,-200,0,'out')+8*k.wave(.3),ry:22+14*k.wave(.25),rz:-76+3*k.wave(.4),light:t*.32,w:560,h:220,d:70});
  k.burst(1070,340,T.gone,{color:'#ffffff',r0:20,r1:170,count:14,width:8});k.ring(1070,340,T.gone,{color:MINT,r:180});
  for(let i=0;i<22;i++){const u=(t-T.gone)/1.1;if(u>0&&u<1)k.circle(1070+(rnd(i,1)-.5)*240*ease.out(u),340-160*u*rnd(i,2)+30*(rnd(i,3)-.5),(12+30*rnd(i,4))*(1-u),'#ffffff',{alpha:.8*(1-u)})}
  if(t>T.gone+.1)k.layer({x:1070,y:340,rot:14,alpha:k.p(T.gone+.1,T.gone+.35)},()=>{k.rr(-112,-268,224,536,14,'#ffffff55',{stroke:INK,width:4,dash:[16,13],dashOffset:-t*30});k.text('GUM',0,-8,{size:58,font:M,weight:900,italic:true,fill:INK});k.text('NOT FOUND',0,40,{size:30,font:M,weight:900,italic:true,fill:INK})});
  mark(k);
  if(t<T.hike)k.kinetic("It's what's outside\nthat counts.",70,448,{start:a+.3,stagger:.06,style:'rise',size:62,font:P,weight:600,fill:INK,align:'left',tracking:-2,maxWidth:680,end:T.hike,out:.2});
  else k.layer({x:350,y:480,rot:-3,scale:k.p(T.hike,T.hike+.28,'back')},()=>{k.rr(-282,-92,572,206,16,'#7a004440');k.rr(-290,-100,572,206,16,PINK);k.circle(-262,-72,9,ICE);k.text("Someone else's gum is now",-250,-26,{size:38,font:P,weight:600,fill:WHITE,align:'left',tracking:-1,max:500});k.text('$'+price,-254,84,{size:116,font:M,weight:900,italic:true,fill:WHITE,align:'left',tracking:-5,scale:1+.05*Math.abs(Math.sin(t*20))*(t>T.hike+.25&&t<T.gone?1:0)})});
  k.legal('Contains 0% gum. Flavour is a third-party service and may be discontinued. Do not chew the wrapper. It is all there is.',{y:700,size:19,fill:INK});
}
export default defineAd({id:'wrapper',title:'WRAPPER',tagline:"It's what's outside that counts.",seconds:15,
  draw(k){const t=k.t;
    if(t<T.pro)hero(k);
    else if(t<T.ent)level(k,T.pro,T.ent,'pro','ent',k.lin(0,0,1280,720,MINT,'#1fd0b1','#0d9f8a'),'PRO','#ffffff66','More wrapper!',INK);
    else if(t<T.agent)level(k,T.ent,T.agent,'ent','agent',k.lin(0,0,1280,720,'#0d4a59',DEEP),'ENTERPRISE','#ffffff1c','Even more!',WHITE);
    else if(t<T.open)level(k,T.agent,T.open,'agent',null,k.rad(640,340,800,'#ff6db7',PINK,'#c4006a'),'AGENTIC','#ffffff38','Ooh.',WHITE);
    else if(t<T.cash)nothing(k);else if(t<T.end)cash(k);else end(k);
    k.wipe(T.pro,{type:'flash',color:WHITE,dur:.16});k.wipe(T.cash,{type:'slide',color:DEEP,dur:.3});k.wipe(T.end,{type:'bars',colors:[WHITE,MINT],dur:.44})},
  sound(s){
    const kit={kick:'x...x...x...x..-',snap:'....x.......x...',clap:'............x...',hat:'..x...x...x.x.x.',shaker:'x-x-x-x-x-x-x-x-'},parts=[{voice:'bass',mode:'root',octave:2,pattern:'x..x..x...x.x...',length:1.4,gain:.55},{voice:'saw',pattern:'....x..x......x.',octave:4,length:.8,gain:.3},{voice:'pluck',mode:'arp',octave:5,pattern:'x.x.x.x.x.x.x.x.',gain:.2,pan:.3}];
    s.music({bpm:120,chords:'Em7 A7 Cmaj7',drums:kit,parts,melody:[{voice:'bell',gain:.3,notes:'B5:3 D6:3 E6:2 -:8 G6:3 E6:3 C#6:2 -:8 E6:3 G6:3 B6:2'}]},{to:T.open,gain:.55,fadeOut:.03});
    s.bed('wind_breeze',0,15,.16);
    s.music({bpm:120,chords:'Cmaj7 D',beatsPerChord:2,drums:{...kit,crash:'x...............................'},parts:[...parts,{voice:'brass',pattern:'x..x..x.',octave:4,gain:.35}]},{from:T.cash,to:T.end,gain:.55,fadeOut:.03});
    s.music({bpm:120,chords:'Em7 A7',drums:{kick:'x...x...x...x...',snap:'....x.......x...',hat:'..x...x...x...x.'},parts,melody:[{voice:'bell',gain:.4,notes:'E6:2 G6:2 B6:2 D7:6'}]},{from:T.end,to:T.gone,gain:.5,fadeOut:.03});
    s.music({bpm:120,chords:'Em7',melody:[{voice:'pluck',gain:.6,notes:'E4+B4:2 G4+D5:2 E5+B5:6'},{voice:'bass',gain:.5,notes:'E2:2 -:2 E2:6'}],drums:{snap:'....x...........'}},{from:14.25,gain:.5,fadeOut:.3});
    s.q('reverse_swell',.0,{gain:.15,to:1.2});s.q('commercial_sparkle',.55,{gain:.35});s.q('whoosh_slow',.1,{gain:.3,rate:1.3});
    for(const [i,t] of [T.tear,T.ent-.42,T.agent-.42,T.open-.42].entries()){s.q('paper_tear',t,{gain:.55,rate:1+i*.08});s.q('whoosh_fast',t+.12,{gain:.3,rate:1.1+i*.1});s.q('commercial_sparkle',t+.5>T.open?t-.3:t+.5,{gain:.2,rate:1+i*.12})}
    s.q('paper_rustle',T.open+.02,{gain:.35,to:T.open+.7});s.q('cup_set_down',T.open+.45,{gain:.2,rate:1.6});
    s.q('impact_punch',T.cash+.42,{gain:.5});s.q('gameshow_jackpot',T.cash+.4,{gain:.18,to:T.end});
    s.q('commercial_pop',T.hike,{gain:.5});for(let i=0;i<8;i++)s.q('gameshow_wheel_tick',T.hike+.27+i*.1,{gain:.2,to:T.hike+.4+i*.1,rate:1+i*.1});s.q('cork_pop',T.gone-.03,{gain:.6});s.q('paper_tear',T.wrap,{gain:.6});s.q('carton_thump',T.wrap+.5,{gain:.35});
  }});
