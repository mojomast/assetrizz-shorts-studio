// Props copied from lib/commercials/ads/wrapper.mjs (harvest: do not edit the original).
import {rnd,clamp,mix} from '../commercials/kit.mjs';

const INK='#05303b',DEEP='#04222c',MINT='#5ff0d2',ICE='#e6fbf8',PINK='#ff1f8f',WHITE='#ffffff',M='Montserrat',P='Poppins';
const D2R=Math.PI/180;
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
function stick(k,{x=0,y=0,s=1,rx=0,ry=0,rz=0,skin='base',w=600,h=178,d=30,light=0,strip=true}={}){
  const cx=Math.cos(rx*D2R),sx=Math.sin(rx*D2R),cy=Math.cos(ry*D2R),sy=Math.sin(ry*D2R),rot=([a,b,c])=>{const X=a*cy+c*sy,Z=-a*sy+c*cy;return [X,b*cx-Z*sx,b*sx+Z*cx]};
  const F=[[[1,0,0],[0,1,0],[0,0,1],w,h,d,1],[[-1,0,0],[0,1,0],[0,0,-1],w,h,d,1],[[1,0,0],[0,0,1],[0,-1,0],w,d,h,0],[[1,0,0],[0,0,-1],[0,1,0],w,d,h,0],[[0,0,-1],[0,1,0],[1,0,0],d,h,w,2],[[0,0,1],[0,1,0],[-1,0,0],d,h,w,2]];
  k.layer({x,y,scale:s,rot:rz},()=>{for(const [u,v,n,fw,fh,depth,kind] of F){const N=rot(n);if(N[2]<=.004)continue;const U=rot(u),V=rot(v);
    k.ctx.save();k.ctx.transform(U[0],U[1],V[0],V[1],N[0]*depth/2,N[1]*depth/2);
    if(kind===2)foil(k,-fw/2,-fh/2,fw,fh,light+.4,{cell:12});else face(k,skin,fw,fh,light+N[1]*.5+N[0]*.3,kind===1,strip);
    k.rect(-fw/2,-fh/2,fw,fh,N[1]<0?'#ffffff':'#04222c',{alpha:clamp((1-N[2])*(N[1]<0?.45:.5))});k.ctx.restore()}});
}
function crystal(k,x,y,r,rot,a=1){k.layer({x,y,rot,scale:r/100,alpha:a},()=>{
  const p=[[0,-120],[34,-74],[40,70],[6,118],[-36,64],[-30,-70]];k.poly(p,k.lin(-40,-100,40,110,'#ffffffee','#bff5ec99','#ffffffcc'));k.poly([p[0],p[1],p[2],[8,60],[4,-62]],'#7fe3d566');k.poly([p[0],[4,-62],[8,60],p[4],p[5]],'#ffffff88');k.poly([p[2],p[3],[8,60]],'#ffffffdd');k.poly([p[3],p[4],[8,60]],'#4fc9ba66');k.poly(p,null,{stroke:'#ffffff',width:2})})}
export {stick,crystal};
