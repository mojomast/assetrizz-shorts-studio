// Props copied from lib/commercials/ads/beta-air.mjs (harvest: do not edit the original).

const C={sky:'#8fcbd0',deep:'#4f9fae',pale:'#c9e4dc',coral:'#ea6549',rust:'#c4472f',gold:'#eeb244',ochre:'#d58f2a',cream:'#fbf0d8',sand:'#efdcb4',ink:'#1d3a55',mid:'#35597a',white:'#fffaf0'};
const D='Montserrat',S='Lora',T='DM Sans';
let dust;const stencils=new Map();
function stencil(k,w,h){
  const key=Math.round(w)+'x'+Math.round(h);let p=stencils.get(key);if(p)return p;p=new Path2D();const n=Math.min(9000,Math.round(w*h/46));
  for(let i=0;i<n;i++){const s=1.1+k.rnd(i,2)*1.7;p.rect(k.rnd(i,6)*w,h*k.rnd(i,1)**.42,s,s)}stencils.set(key,p);return p;
}
function grain(k,shape,[x,y,w,h],color,{alpha=1}={}){
  const c=k.ctx;c.save();c.beginPath();shape(c);c.clip();c.translate(x,y);c.globalAlpha*=alpha;c.fillStyle=color;c.fill(stencil(k,w,h));c.restore();
}
function cloud(k,x,y,s,color=C.cream,shade=C.sky){
  k.layer({x,y,scale:s},()=>{const shape=c=>{for(const [a,b,r] of [[-120,0,46],[-55,-34,64],[30,-52,78],[112,-12,54]]){c.moveTo(a+r,b);c.arc(a,b,r,0,7)}c.rect(-122,-6,236,52)};
    k.ctx.beginPath();shape(k.ctx);k.ink(color);grain(k,shape,[-170,-130,340,176],shade,{alpha:.7})});
}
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
function chair(k,x,y,s=1,roll=0){k.layer({x,y,scale:s},()=>{k.rr(-15,-64,30,40,5,C.mid);k.line([[-76,-12],[0,-30],[76,-12]],C.ink,15);k.line([[0,-34],[0,-10]],C.ink,15);for(const a of [-76,0,76]){k.circle(a,2,14,C.ink);k.layer({x:a,y:2,rot:roll},()=>k.line([[-8,0],[8,0]],C.gold,4))}k.rr(-78,-92,156,34,16,C.coral);grain(k,c=>c.roundRect(-78,-92,156,34,16),[-78,-92,156,34],C.rust);k.line([[62,-76],[104,-100],[104,-140]],C.ink,11);k.rr(92,-216,30,104,13,C.coral)})}
export {jet,cloud,chair,flaps,pod};
