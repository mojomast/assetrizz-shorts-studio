// Props copied from lib/commercials/ads/tokens.mjs (harvest: do not edit the original).

const SERIF={font:'Noto Serif CJK JP',weight:200},GOLD='#e0ad35',INK='#0b0b0c',PAPER='#f1f0ed',TAU=Math.PI*2;
const PROSE='certainly great question as a large language model i cannot leather bergamot it is important to note that delve ';
function cursorBar(k,x,y,w,h,on,{ghost='#ffffff66'}={}){
  if(!on){k.rr(x-w/2,y-h,w,h,3,'#ffffff10',{stroke:ghost,width:1.6});return}
  k.circle(x,y-h/2,h*1.15,k.rad(x,y-h/2,h*1.15,[0,'rgba(224,173,53,.38)'],[1,'rgba(224,173,53,0)']));
  k.rr(x-w/2,y-h,w,h,3,k.lin(x-w/2,0,x+w/2,0,[0,'#8a5f12'],[.22,'#f7dc8c'],[.45,GOLD],[.8,'#b27c1b'],[1,'#f0c65c']));
  k.rect(x-w*.27,y-h+5,w*.09,h-10,'#fff6d8',{alpha:.85});
}
const blink=t=>(t%.75)<.5;
function bottle(k,x,y,scale,{rot=0,light=false,t=k.t,on=blink(t),label=true}={}){
  const c=k.ctx;k.layer({x,y,scale,rot},()=>{
    // foot, neck and collar
    k.poly([[-74,136],[74,136],[92,172],[-92,172]],k.lin(-92,0,92,0,[0,'#3c3d40'],[.2,'#f4f4f4'],[.42,'#77787b'],[.62,'#e9e9e9'],[.8,'#54555a'],[1,'#c9c9cb']),{stroke:light?'#17181a':'#ffffff',width:1.6});
    k.rr(-26,-180,52,40,4,k.lin(-26,0,26,0,[0,'#4a4b4e'],[.3,'#ffffff'],[.55,'#8a8b8e'],[1,'#2b2c2e']));
    k.circle(0,0,150,k.rad(-40,-50,230,[0,'#fbfbfb'],[.55,'#9b9ca0'],[1,'#2a2b2e']));
    // facets: light slides round the rim
    for(let i=0;i<36;i++){const a=i/36*TAU,b=(i+1)/36*TAU,m=(a+b)/2,v=.5+.5*Math.sin(a*5+(i%2)*2.3+t*.9),d=.5+.5*Math.cos(a+2.2);
      c.beginPath();c.moveTo(Math.cos(a)*112,Math.sin(a)*112);c.lineTo(Math.cos(m)*129,Math.sin(m)*129);c.lineTo(Math.cos(a)*148,Math.sin(a)*148);c.arc(0,0,148,a,b);c.lineTo(Math.cos(m)*129,Math.sin(m)*129);c.lineTo(Math.cos(b)*112,Math.sin(b)*112);c.closePath();
      const g=Math.round(22+225*v*(.35+.65*d));k.ink(`rgb(${g},${g},${g+2})`,{alpha:.92});
      c.beginPath();c.moveTo(Math.cos(a)*112,Math.sin(a)*112);c.lineTo(Math.cos(m)*129,Math.sin(m)*129);c.lineTo(Math.cos(b)*112,Math.sin(b)*112);c.closePath();const h=Math.round(40+200*(1-v)*d);k.ink(`rgb(${h},${h},${h+2})`)}
    k.circle(0,0,150,null,{stroke:light?'#121214':'#ffffff',width:2.4});
    // the liquid, with loose letters in it
    k.layer({clip:q=>q.arc(0,0,112,0,TAU)},()=>{
      k.rect(-112,-112,224,224,k.lin(0,-112,0,112,'#dcdcdd','#8f9093'));
      c.beginPath();c.moveTo(-120,120);for(let q=-120;q<=120;q+=8)c.lineTo(q,-58+Math.sin(q*.03+t*2.2)*5+rot*q*.004);c.lineTo(120,120);c.closePath();k.ink(k.lin(-80,-60,90,112,[0,'#38393d'],[.5,'#101012'],[1,'#2c2d30']));
      for(let i=0;i<22;i++){const u=(k.rnd(i)+t*(.05+.05*k.rnd(i,1)))%1,px=(k.rnd(i,2)-.5)*190+Math.sin(t+i)*8;k.text(PROSE[(i*7)%PROSE.length],px,112-u*165,{...SERIF,size:13+10*k.rnd(i,3),fill:'#ffffff',alpha:.42*Math.sin(u*Math.PI),rot:Math.sin(t*.8+i)*40,quiet:true})}
    });
    k.circle(0,0,112,null,{stroke:'#ffffff',width:1.8,alpha:.8});
    if(label){k.text('TOKENS',0,16,{...SERIF,weight:400,size:40,tracking:4,fill:'#ffffff',quiet:true});k.line([[-44,32],[44,32]],'#ffffff',1.2);k.text('eau de prompt',0,54,{...SERIF,weight:400,size:17,tracking:1.5,fill:'#ffffff',quiet:true})}
    // reflections
    c.beginPath();c.arc(0,0,103,2.7,4.25);c.arc(14,12,103,4.1,2.85,true);c.closePath();k.ink('#ffffff',{alpha:.55});
    c.beginPath();c.arc(0,0,101,.35,1.1);k.ink(null,{stroke:'#ffffff',width:4,alpha:.35});
    k.star(-104,-104,16+8*Math.sin(t*3),'#ffffff',{points:4,inner:.16});
    cursorBar(k,0,-184,44,104,on,{ghost:light?'#00000055':'#ffffff77'});
  });
}
function scarf(k,x,y,dir,{len=900,rows=9,s=1,fill='#0b0b0c'}={}){
  const c=k.ctx,mid=q=>y-q*150*s+Math.sin(k.t*2.6-q*6)*70*q*s,half=q=>(20+74*q+18*Math.sin(k.t*2-q*9))*s,N=30;
  c.beginPath();for(let i=0;i<=N;i++){const q=i/N;c.lineTo(x+dir*q*len*.62,mid(q*.62)-half(q*.62)*(1-q**6*.9))}for(let i=N;i>=0;i--){const q=i/N;c.lineTo(x+dir*q*len*.62,mid(q*.62)+half(q*.62)*(1-q**6*.9))}c.closePath();
  k.ink(k.lin(x,y,x+dir*len*.62,y,[0,fill],[.25,'#4a4b4e'],[.42,fill],[.66,'#5c5d61'],[.85,fill],[1,fill+'00']));
  c.save();c.fillStyle=fill;for(let r=0;r<rows;r++)for(let i=0;i<34;i++){const q=.42+((i/34+k.t*.12+r*.013)%1)*.78,v=(r/(rows-1)-.5)*2,o=k.clamp((q-.42)*5)*k.clamp((1.2-q)*2.4);if(o<.03)continue;c.save();c.globalAlpha*=o;c.translate(x+dir*q*len,mid(q)+half(q)*v*(1+q*.5));c.rotate(Math.sin(q*9+r+k.t)*.6*q);c.font=`400 ${20*s}px "Noto Serif CJK JP"`;c.fillText(PROSE[(i*5+r*11)%PROSE.length],0,0);c.restore()}c.restore();
}
export {bottle,scarf};
