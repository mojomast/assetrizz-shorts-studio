// Props copied from lib/commercials/ads/vibe-a-code.mjs (harvest: do not edit the original).
import {rnd,TAU} from '../commercials/kit.mjs';

const INK='#43200d',TAN='#ff7a1a',HOT='#ee4a12',MUS='#ffc12e',AVO='#7d8f1f',OLIVE='#55661a',CREAM='#fff1cf',WHITE='#fffaf0',P='Poppins',B='Bitter';
const O={stroke:INK,width:5};
const V={font:P,weight:900,italic:true};
function price(k,x,y,r,fill,{rot=0,points=22,scale=1}={}){if(scale<=.01)return;k.layer({x,y,rot,scale},()=>{k.star(8,12,r*1.05,'#43200d66',{points,inner:.86});k.star(0,0,r*1.05,WHITE,{points,inner:.86,stroke:INK,width:5});k.star(0,0,r*.95,fill,{points,inner:.86})})}
function machine(k,x,y,s=1,{crank=0,shake=0,open=0,look=[0,0],blink=0,squash=0,label='VIBE-A-CODE',steam=0,lift=0,rot=0,spin=0,flap=0}={}){
  const t=k.t,c=k.ctx,jx=shake*Math.sin(t*67),jy=shake*.6*Math.cos(t*83);
  k.layer({x,y,sy:.12,scale:s*(1-Math.min(.4,lift/500))},()=>k.circle(0,0,215,k.rad(0,0,215,'#43200d99',[.7,'#43200d55'],[1,'#43200d00'])));
  k.layer({x:x+jx,y:y-lift+jy,scale:s,sx:1+squash*.2,sy:1-squash*.24,rot:rot+shake*.12*Math.sin(t*41)},()=>{
    // crank: the far half of its circle passes behind the body
    const a=crank*TAU,kx=214+16*Math.cos(a),ky=-176+82*Math.sin(a);
    for(const q of [-112,112])k.rr(q-34,-22,68,24,9,INK);
    const body=()=>{c.beginPath();c.moveTo(-166,-40);c.bezierCurveTo(-186,-140,-174,-268,-128,-300);c.quadraticCurveTo(0,-326,128,-300);c.bezierCurveTo(174,-268,186,-140,166,-40);c.quadraticCurveTo(160,-14,130,-14);c.lineTo(-130,-14);c.quadraticCurveTo(-160,-14,-166,-40);c.closePath()};
    // hopper
    c.beginPath();c.moveTo(-54,-300);c.lineTo(-70,-334);c.bezierCurveTo(-84,-372,-126,-388,-134,-430);c.lineTo(134,-430);c.bezierCurveTo(126,-388,84,-372,70,-334);c.lineTo(54,-300);c.closePath();k.ink(k.lin(-134,0,134,0,'#a9bb3c',[.3,'#d7e37a'],[.45,AVO],[1,OLIVE]),O);
    k.ellipse(0,-430,136,24,'#e9efe6',O);k.ellipse(0,-428,116,16,'#2d1407');k.ellipse(0,-420,92,8,MUS,{alpha:.35+.3*Math.sin(t*8)*Math.min(1,shake)});
    k.rr(-80,-318,160,26,11,k.lin(0,-318,0,-292,'#ffffff','#b9c0b4','#7d8579'),O);
    body();k.ink(k.lin(-170,0,170,0,'#ff9d45',[.18,'#ffb263'],[.34,TAN],[.75,HOT],[1,'#a92c05']),O);
    k.layer({clip:()=>body()},()=>{k.ellipse(-120,-240,20,70,'#ffffff77');k.ellipse(-138,-120,10,40,'#ffffff44');k.rect(-200,-68,400,60,k.lin(0,-68,0,-14,'#94a62d',OLIVE));k.rect(-200,-71,400,6,CREAM)});body();k.ink(null,O);
    // face
    k.rr(-124,-272,248,192,52,k.lin(0,-272,0,-80,WHITE,CREAM,'#f3d9a0'),O);
    for(const q of [-1,1]){const ex=q*56,ey=-210;k.circle(ex,ey,43,k.lin(0,ey-43,0,ey+43,'#ffffff','#9ba396'),O);k.circle(ex,ey,33,WHITE,{stroke:INK,width:3});
      for(let i=0;i<9;i++){const g=(-210+i*30)*Math.PI/180;k.line([[ex+27*Math.cos(g),ey+27*Math.sin(g)],[ex+32*Math.cos(g),ey+32*Math.sin(g)]],i>6?HOT:INK,3)}
      const r=spin?spin*TAU*q:0,px=ex+(spin?13*Math.cos(r):look[0]*13),py=ey+(spin?13*Math.sin(r):look[1]*13);k.circle(px,py,14,INK);k.circle(px-5,py-5,5,WHITE);
      if(blink>0)k.layer({clip:[ex-43,ey-43,86,86*blink]},()=>{k.circle(ex,ey,41,TAN);k.line([[ex-43,ey-43+86*blink-2],[ex+43,ey-43+86*blink-2]],INK,5)})}
    // chute = mouth
    const mh=36+open*26;k.rr(-82,-152,164,mh+10,24,k.lin(0,-152,0,-90,'#ffffff','#a7afa2'),O);k.rr(-68,-143,136,mh-8,17,'#2d1407');if(open>.3)k.ellipse(0,-143+mh-12,42,9,HOT);k.rr(-60,-143,120,10,5,'#fffaf0');
    k.circle(-106,-104,9,HOT,{stroke:INK,width:3});k.circle(106,-104,9,Math.sin(t*6)>0?MUS:AVO,{stroke:INK,width:3});
    k.text(label,0,-29,{size:33,...V,fill:CREAM,max:290,small:true,quiet:true});
    // crank arm
    k.rr(164,-192,40,32,9,k.lin(0,-192,0,-160,'#ffffff','#8b9386'),O);k.line([[202,-176],[kx,ky]],INK,25);k.line([[202,-176],[kx,ky]],'#d9dfd5',15);k.circle(202,-176,13,'#ffffff',{stroke:INK,width:4});
    k.rr(kx-8,ky-19,62,38,17,k.lin(0,ky-19,0,ky+19,'#e59a4c','#8a4414'),O);k.rr(kx+2,ky-12,38,7,3,'#ffffff66');
  });
  if(steam>0)for(let i=0;i<14;i++){const u=(t*1.4+rnd(i,1))%1,q=i%2?1:-1;k.circle(x+q*(150*s+u*120*s),y-(280+u*170)*s,(12+30*u)*s,WHITE,{alpha:steam*.8*(1-u)})}
  return [x+jx+(214+16*Math.cos(crank*TAU))*s,y-lift+(-176+82*Math.sin(crank*TAU))*s];
}
function mitt(k,x,y,s=1,rot=0,flip=false){k.layer({x,y,scale:s,rot,sx:flip?-1:1},()=>{const c=k.ctx;                      // palm at 0,0, arm down
  k.poly([[-42,70],[46,70],[78,520],[-60,520]],k.lin(-50,0,70,0,'#fff6df','#e8cf9d'),O);k.rr(-58,56,116,42,14,AVO,O);
  c.beginPath();c.moveTo(-48,62);c.bezierCurveTo(-64,0,-62,-74,-14,-78);c.bezierCurveTo(28,-80,44,-40,42,-8);c.bezierCurveTo(60,-34,92,-22,82,6);c.bezierCurveTo(74,30,56,36,48,62);c.closePath();k.ink(k.lin(-60,-70,60,60,'#ffd766',MUS,'#e08f12'),O);
  for(const q of [-30,-6,18])k.line([[q-8,-50],[q+8,44]],'#c97b1077',3);for(const q of [-30,0,30])k.line([[-48,q],[36,q+4]],'#c97b1077',3)})}
function jar(k,x,y,s,rot,rows){k.layer({x,y,scale:s,rot},()=>{k.rr(-104,-140,208,290,40,k.lin(-104,0,104,0,'#ffe7a5','#ffd15e','#f2a21e'),O);for(let i=0;i<26;i++)k.star(-82+rnd(i,1)*164,-104+rnd(i,2)*230,9+rnd(i,3)*8,[HOT,AVO,WHITE][i%3],{points:5,rot:i*40});
  k.rr(-86,-186,172,54,12,k.lin(-86,0,86,0,'#ff8b3a',HOT),O);for(let i=0;i<8;i++)k.line([[-70+i*20,-178],[-70+i*20,-140]],'#8f240277',4);k.rr(-104,-74,208,166,6,WHITE,O);k.rect(-104,-74,208,20,HOT);rows.forEach((r,i)=>k.text(r,0,-4+i*46+(rows.length<2?14:0),{...V,size:46,fill:INK,max:188,small:true}));
  k.rr(-90,-118,14,236,7,'#ffffff99')})}
function carton(k,x,y,s,rot,rows){k.layer({x,y,scale:s,rot},()=>{k.poly([[-116,-110],[-78,-186],[78,-186],[116,-110]],k.lin(0,-186,0,-110,'#a9bb3c',AVO),O);k.rr(-84,-216,168,34,5,CREAM,O);k.rect(-116,-110,232,270,k.lin(-116,0,116,0,'#95a72c',AVO,OLIVE),O);k.rect(-116,-66,232,166,CREAM,O);rows.forEach((r,i)=>k.text(r,0,-14+i*47,{...V,size:45,fill:i?HOT:INK,max:208,small:true}));k.text('NET WT: VIBES',0,136,{size:20,font:P,weight:700,fill:CREAM,small:true,quiet:true})})}
function plate(k,x,y,s){k.layer({x,y,scale:s},()=>{k.ellipse(6,20,230,44,'#43200d55');k.ellipse(0,0,230,46,WHITE,O);k.ellipse(0,-3,196,35,null,{stroke:HOT,width:9});k.ellipse(0,-4,150,25,'#f5e3bd')})}
function knife(k,x,y){k.layer({x,y},()=>{k.poly([[-22,-330],[84,-330],[84,-40],[30,0],[-22,0]],k.lin(-22,0,84,0,'#ffffff','#cfd6cc',[.6,'#f7faf5'],[1,'#8f978a']),O);k.rr(-14,-520,58,200,22,k.lin(-14,0,44,0,'#c06a24','#7a3a10'),O);for(const q of [-480,-430,-370])k.circle(15,q,7,MUS,{stroke:INK,width:3})})}
function rack(k,x,y){const t=k.t;k.layer({x,y},()=>{k.rr(-130,-370,260,372,16,k.lin(-130,0,130,0,'#fff6dd',CREAM,'#d9b878'),O);k.rr(-112,-300,224,280,8,'#2d1407',O);for(let i=0;i<6;i++){k.rr(-102,-292+i*45,204,37,5,k.lin(0,-292+i*45,0,-255+i*45,'#7a4a2a','#4d2a14'));for(let j=0;j<4;j++)k.circle(-84+j*18,-273+i*45,5.5,Math.sin(t*9+i*2+j*1.7)>-.2?(j%3?'#b8e04a':MUS):'#1a0b04');k.rr(0,-281+i*45,90,14,4,'#2d1407')}
  k.rr(-112,-360,224,48,8,HOT,{stroke:INK,width:4});k.text('PRODUCTION',0,-325,{...V,size:32,fill:WHITE,max:204,small:true})})}
function bug(k,x,y,s,rot,i=0){const t=k.t,c=[HOT,AVO,'#8c1f5e',MUS][i%4];k.layer({x,y,scale:s,rot},()=>{for(const q of [-1,1])for(let j=0;j<3;j++){const w=8*Math.sin(t*26+j*2+(q>0?0:3)+i);k.line([[q*16,-14+j*16],[q*36,-22+j*18+w],[q*48,-8+j*20+w]],INK,5)}
  k.line([[-7,-34],[-20,-58]],INK,4);k.line([[7,-34],[20,-58]],INK,4);k.circle(0,-30,17,INK);k.ellipse(0,4,28,34,c,{stroke:INK,width:5});k.line([[0,-26],[0,36]],INK,4);for(const [a,b] of [[-13,-6],[13,-6],[-12,16],[12,16]])k.circle(a,b,5,INK);k.circle(-7,-36,6,WHITE);k.circle(7,-36,6,WHITE);k.circle(-7,-38,2.8,INK);k.circle(7,-38,2.8,INK);k.ellipse(-12,-10,5,9,'#ffffff77')})}
function digits(k,x,y,n,broken){k.layer({x,y,rot:broken?3*Math.sin(k.t*40):0},()=>{k.rr(-190,-112,380,206,20,k.lin(0,-112,0,94,HOT,'#a92c05'),O);k.text('BUGS',0,-58,{...V,size:46,fill:CREAM,tracking:8,small:true});const v=n%10000;for(let i=0;i<4;i++){const p=10**(3-i),raw=v/p,d=Math.floor(raw)%10,f=i===3?raw%1:Math.floor(v)%p===p-1?v%1:0,bx=-168+i*86;
  k.layer({clip:[bx,-40,78,112,8]},()=>{k.rect(bx,-40,78,112,k.lin(0,-40,0,72,'#1d0d05','#5a3118','#1d0d05'));for(const [z,o] of [[d,0],[(d+1)%10,1]])k.text(z,bx+39,50+(o-f)*108,{...V,italic:false,size:96,fill:CREAM,quiet:true});k.rect(bx,14,78,3,'#00000066')})}})}
export {machine,jar,carton,price,plate,knife,rack,bug,digits,mitt};
