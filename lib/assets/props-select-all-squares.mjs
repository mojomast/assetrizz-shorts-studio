// Props copied from lib/commercials/ads/select-all-squares.mjs (harvest: do not edit the original).

const CN='Liberation Sans Narrow',TEAL='#7fd6c8',DIM='#3f7f79',RED='#e8372c',PALE='#d9efe9',INK='#04090a';
const CUT={summer:3,woman:4.5,nine:6.5,pole:9.5,timer:12.5,booth:14.5,regret:17.5,what:21,black:22.75,title:23.5,date:26,sting:27.5};
function light(k,x,y,s=1,{pole=260,lit=0}={}){k.layer({x,y,scale:s},()=>{
  k.rect(-7,70,14,pole,k.lin(-7,0,7,0,'#8fa5a0','#2a3a3a'),{stroke:'#081011',width:2});
  k.rr(-36,-74,72,150,12,k.lin(-36,0,36,0,'#2c4644','#0d1a1b'),{stroke:'#050b0c',width:4});
  k.rr(-30,-68,60,138,9,null,{stroke:'#4b6f6a',width:1.5,alpha:.7});
  [RED,'#c99a3a','#49b392'].forEach((c,i)=>{const cy=-46+i*46;k.circle(0,cy,17,'#081112',{stroke:'#050b0c',width:3});
    k.circle(0,cy,15,i===lit?c:'#1c2f2f');if(i===lit){k.circle(-4,cy-5,5,'#ffffff',{alpha:.55});k.circle(0,cy,44,k.rad(0,cy,44,c+'88',c+'00'))}
    k.ctx.beginPath();k.ctx.arc(0,cy-1,19,Math.PI*1.03,Math.PI*1.97);k.ink(null,{stroke:'#030708',width:6})});
})}
function checkbox(k,x,y,s,{tick=0,spin=false,label='I am human',extra='',press=null}={}){
  k.layer({x,y,scale:s},()=>{
    k.rr(-210,-46,420,92,4,'#0b1a1b',{stroke:DIM,width:1.5});k.rect(-210,-46,5,92,TEAL);
    const b=press!=null&&k.t>=press&&k.t<press+.14?.9:1;
    k.layer({x:-158,y:0,scale:b},()=>{k.rect(-23,-23,46,46,'#050c0d',{stroke:PALE,width:3,join:'miter'});
      if(spin)k.arc(0,0,13,k.t*420,k.t*420+250,{stroke:TEAL,width:4});
      if(tick>0)k.trace([[-13,1],[-4,11],[15,-13]],tick,TEAL,7)});
    const w=k.text(label,-112,13,{size:37,font:'Inter',weight:500,align:'left',fill:PALE});
    if(extra)k.text(extra,-112+w+4,13,{size:37,weight:600,align:'left',fill:RED,quiet:true});
  });
}
function pole(k){
  const a=CUT.pole,u=k.t-a;k.bg('#020606');
  const pan=k.keys([[a,0],[a+.5,0],[a+1.6,1]]);
  k.cam({x:640,y:360,zoom:1+u*.03},()=>{
    k.layer({x:120,y:k.mix(60,-330,pan)},()=>{                                     // two neighbouring tiles, huge
      const sky=k.lin(0,-60,0,900,'#24494a','#6f9b92');
      k.layer({clip:[0,-60,520,560]},()=>{k.rect(0,-60,520,560,sky);light(k,270,280,2.6,{pole:260})});
      k.rect(0,-60,520,560,null,{stroke:TEAL,width:12,join:'miter'});k.poly([[394,-60],[520,-60],[520,66]],TEAL);
      k.layer({clip:[0,520,520,620]},()=>{k.rect(0,520,520,620,sky);for(let i=0;i<4;i++)k.rect(i*150-40,760-k.rnd(i,5)*120,128,500,'#1d3a3a');k.rect(252,500,37,560,k.lin(252,0,289,0,'#a9c1ba','#26393a'),{stroke:'#081011',width:5})});
      k.rect(0,520,520,620,null,{stroke:u>1.7?RED:'#3f7f79',width:3,alpha:u>1.7?.55+.4*k.wave(1):1});
    });
    k.layer({blend:'multiply'},()=>k.bg(k.lin(0,0,900,0,'#5fa79d','#ffffff')));
    if(u>.8){const [x,y]=k.keys([[a+.8,[600,560]],[a+1.6,[424,400]],[a+2.05,[402,384]],[a+2.35,[470,440]],[a+3,[416,394]]]);k.cursor(x+4*k.wave(8),y+3*k.wave(6.3),{scale:2.2})}
  });
  const s={font:CN,weight:400,align:'left',tracking:10,fill:PALE};
  k.text('DOES THE',716,276,{...s,size:62,alpha:k.p(a+.25,a+.6)});
  k.layer({x:712,y:400,scale:1+u*.02},()=>k.text('POLE',0,0,{...s,size:142,weight:700,alpha:k.p(a+.45,a+.8),fill:u>1.7?RED:PALE}));
  k.text('COUNT?',716,480,{...s,size:62,alpha:k.p(a+.65,a+1)});
}
export {light,checkbox};
