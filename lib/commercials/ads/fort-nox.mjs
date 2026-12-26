import {defineAd} from '../kit.mjs';
// FORT NOX: a password manager, as told by a manuscript that has been waiting at the gate for years.
const C={ink:'#2a1710',page:'#ecd8a9',pale:'#f8ecc8',stain:'#b98a4a',ultra:'#1f3f9c',night:'#152a6b',sky:'#5c86cf',red:'#cf3b22',wine:'#8f2116',gold:'#e2ab35',leaf:'#f7d774',brass:'#9a6a17',green:'#3f7a45',steel:'#aab6bf',dim:'#6f7d88',skin:'#f0c69a',stone:'#e9dcc6',shade:'#cdb892'};
const T='Crimson Text',O={stroke:C.ink,width:3.5};
// Three beats to the bar, 1.5 s a bar; cuts fall on bars and half bars.
const S={ask:1.5,scroll:3,no:6.75,horse:9,end:11.25};
const M=[92,60,1096,582];                                              // the painted miniature: x y w h
const AGE=[[0,0],[S.scroll+.4,0],[S.scroll+3.4,.32],[S.no,.36],[S.no+2,.6],[S.horse,.66],[S.horse+2,.9],[S.end,1]];
const curve=(k,fn,fill,o=O)=>{k.ctx.beginPath();fn(k.ctx);k.ink(fill,o)};

// ---------- the page ----------
function leafAt(k,x,y,r,s,col,vein=C.ink){k.layer({x,y,rot:r,scale:s},()=>{curve(k,c=>{c.moveTo(0,0);c.bezierCurveTo(4,-14,22,-16,34,-2);c.bezierCurveTo(24,12,8,12,0,0)},col,{stroke:C.ink,width:2.2});k.line([[3,0],[26,-2]],vein,1.5)})}
function flower(k,x,y,s,col){k.layer({x,y,scale:s,rot:k.t*8},()=>{for(let i=0;i<5;i++){const a=i/5*6.283;k.circle(11*Math.cos(a),11*Math.sin(a),8,col,{stroke:C.ink,width:2})}k.circle(0,0,6.5,C.leaf,{stroke:C.ink,width:2})})}
function vine(k,x0,y0,x1,y1,n,at,age,seed){
  const len=Math.hypot(x1-x0,y1-y0),ux=(x1-x0)/len,uy=(y1-y0)/len,P=u=>{const w=15*Math.sin(u*n*Math.PI+seed);return [x0+ux*len*u-uy*w,y0+uy*len*u+ux*w]},g=k.p(at,at+1.1,'inOut');
  k.trace(Array.from({length:n*10+1},(_,i)=>P(i/n/10)),g,C.ink,7.5);k.trace(Array.from({length:n*10+1},(_,i)=>P(i/n/10)),g,age>.8?'#8b8a72':C.green,4);
  // The border keeps the calendar: spring, autumn, then snow.
  for(let i=0;i<n;i++){const u=(i+.5)/n,[x,y]=P(u),q=k.p(at+u*1.1,at+u*1.1+.35,'back');if(q<=0)continue;const turn=k.clamp((age-.15-.3*k.rnd(i,seed))*6),late=k.clamp((age-.72-.12*k.rnd(i,seed+1))*8),dir=(uy?0:90)+(i%2?0:180)+8*k.wave(.35,i*.2);
    const col=late>.5?'#dfe6ea':turn>.5?[C.red,C.gold][i%2]:[C.green,'#7fae58'][i%2];
    leafAt(k,x,y,dir-28,.95*q,col);leafAt(k,x,y,dir+38,.72*q,late>.5?'#c3d2dc':col);
    if(i%3===1)late>.5?k.circle(x,y,8*q,C.pale,{stroke:C.ink,width:2}):flower(k,x,y,.95*q,i%2?C.red:C.ultra)}
}
function snail(k,x,y,s,{flip=false}={}){k.layer({x,y,scale:s,sx:flip?-1:1},()=>{const g=k.wave(1.1)*3;
  curve(k,c=>{c.moveTo(-50-g,0);c.quadraticCurveTo(-20,-13,18,-12);c.quadraticCurveTo(34,-16,36,-38);c.quadraticCurveTo(48,-46,56,-34);c.quadraticCurveTo(62,-4,40+g,0);c.closePath()},'#e8b98a');
  k.line([[44,-40],[42+g,-58]],C.ink,3);k.line([[52,-38],[58+g,-55]],C.ink,3);k.circle(42+g,-59,3.6,C.ink);k.circle(58+g,-56,3.6,C.ink);
  k.circle(-6,-30,27,C.red,O);k.line(Array.from({length:40},(_,i)=>{const a=i*.36,r=24-i*.56;return [-6+r*Math.cos(a),-30+r*Math.sin(a)]}),C.leaf,4)})}
function page(k,age){
  k.bg(k.lin(0,0,1280,720,'#f0dfb4',C.page,'#e2c78d'));
  for(let i=0;i<26;i++)k.circle(k.rnd(i)*1280,k.rnd(i,1)*720,20+60*k.rnd(i,2),k.rad(k.rnd(i)*1280,k.rnd(i,1)*720,20+60*k.rnd(i,2),'#b98a4a22','#b98a4a00'));
  for(let i=0;i<150;i++)k.circle(k.rnd(i,5)*1280,k.rnd(i,6)*720,.8+1.4*k.rnd(i,7),'#8a5a2a55');
  vine(k,46,96,46,650,6,.1,age,0);vine(k,1234,96,1234,650,6,.3,age,2);vine(k,340,30,1200,30,10,0,age,1);vine(k,96,682,1190,682,12,.2,age,4);
}
function frame(k){
  const [x,y,w,h]=M;k.rr(x-7,y-7,w+14,h+14,3,null,{stroke:C.ink,width:19});k.rr(x-7,y-7,w+14,h+14,3,null,{stroke:k.lin(x,y,x+w,y+h,C.leaf,C.gold,[.45,'#fff3bd'],[.55,C.gold],C.brass),width:13});
  const gl=(k.t*.22)%1.4;k.layer({clip:c=>{c.rect(x-14,y-14,w+28,h+28);c.rect(x+w,y,-w,h)}},()=>k.poly([[gl*1500-160,0],[gl*1500-90,0],[gl*1500-240,720],[gl*1500-310,720]],'#ffffff99'));
  k.rr(x+1,y+1,w-2,h-2,2,null,{stroke:C.red,width:3});
  for(const [a,b] of [[x-4,y+h+4],[x+w+4,y-4],[x+w+4,y+h+4]]){k.circle(a,b,21,C.gold,O);k.circle(a,b,14,C.ultra,{stroke:C.ink,width:2});k.star(a,b,11,C.leaf,{points:4,inner:.35,rot:k.t*20})}
}
function diaper(k,a,b,dot,gap=58){k.rect(80,50,1120,600,a);for(let j=-1;j<13;j++)for(let i=-1;i<21;i++){const x=80+i*gap+(j%2?gap/2:0),y=50+j*gap;k.poly([[x,y-gap*.36],[x+gap*.36,y],[x,y+gap*.36],[x-gap*.36,y]],b);k.circle(x,y,4,dot);k.circle(x+gap/2,y,2.6,dot,{alpha:.7})}}
const mini=(k,fn)=>k.layer({clip:M},()=>fn(k));

// ---------- people ----------
function knight(k,x,y,s,{age=0,walk=0,knock=0,sit=false,sad=0,flip=false}={}){
  const w=Math.sin(k.t*11)*walk,stoop=5+17*age,hair=`rgb(${k.mix(122,240,age)|0},${k.mix(62,236,age)|0},${k.mix(28,226,age)|0})`;
  k.layer({x,y:y-Math.abs(w)*5,scale:s,sx:flip?-1:1},()=>{
    for(const q of [-1,1])k.layer({x:q*15,y:-78,rot:q*w*24},()=>{k.rr(-11,0,22,70,8,q<0?C.dim:C.steel,O);curve(k,c=>{c.moveTo(-11,62);c.lineTo(11,62);c.lineTo(34,78);c.lineTo(-11,78);c.closePath()},q<0?C.dim:C.steel)});
    k.layer({y:-74,rot:stoop},()=>{
      k.layer({x:-34,y:-52,rot:-12},()=>{curve(k,c=>{c.moveTo(-26,-36);c.lineTo(26,-36);c.quadraticCurveTo(28,18,0,42);c.quadraticCurveTo(-28,18,-26,-36)},C.ultra);k.line([[0,-32],[0,34]],C.leaf,7);k.line([[-23,-10],[23,-10]],C.leaf,7)});
      curve(k,c=>{c.moveTo(-29,-92);c.quadraticCurveTo(0,-104,29,-92);c.lineTo(40,24);c.lineTo(20,16);c.lineTo(0,26);c.lineTo(-20,16);c.lineTo(-40,24);c.closePath()},C.red);k.line([[-33,-26],[33,-26]],C.brass,9);
      // heraldic key
      k.circle(2,-66,9,null,{stroke:C.leaf,width:5});k.line([[2,-57],[2,-38],[11,-38]],C.leaf,5,{cap:'butt'});
      // head
      k.layer({y:-98,rot:-stoop*.55},()=>{
        k.rr(-27,-52,56,58,22,C.skin,O);k.circle(28,-22,8,'#e8a77c',O);k.rect(18,-29,8,14,C.skin);
        curve(k,c=>{c.moveTo(-34,8);c.lineTo(-32,-40);c.bezierCurveTo(-30,-84,34,-84,34,-40);c.lineTo(-2,-40);c.lineTo(-8,8);c.closePath()},C.steel);k.line([[-31,-40],[34,-40]],C.ink,3.5);for(let i=0;i<3;i++)k.circle(-22,-30+i*13,2.6,C.ink);
        curve(k,c=>{c.moveTo(-10,-74);c.quadraticCurveTo(-34,-112,-62,-84+4*k.wave(.7));c.quadraticCurveTo(-40,-88,-22,-66);c.closePath()},C.red);
        const blink=k.t%2.3<.1;k.ellipse(13,-25,3.6,blink?1:5,C.ink);k.line([[4,-36+sad*2],[21,-37-3*age+sad*5]],hair,5+3*age);
        const L=14+158*age;curve(k,c=>{c.moveTo(-4,-10);c.quadraticCurveTo(12,-18,28,-9);c.bezierCurveTo(38,6+L*.4,30+6*k.wave(.5),L*.8,16,L);c.bezierCurveTo(2,L*.8,-10,L*.45,-4,-10)},hair,{stroke:C.ink,width:3});for(let i=0;i<3;i++)k.line([[4+i*8,2],[8+i*5,L*.78]],C.ink,1.5,{alpha:.45});
        k.line([[12,-5],[22,-6+sad*3]],C.wine,3);
      });
      // arm, reaching for a door that will not open
      k.layer({x:4,y:-80,rot:age>.6?38:-knock*78},()=>{k.rr(-10,-6,24,62,11,C.steel,O);k.layer({x:2,y:52,rot:-30-knock*26},()=>{k.rr(-10,-4,21,46,10,C.steel,O);k.circle(1,46,12,C.skin,O)})});
    });
    if(age>.6)k.line([[62,0],[58,-88]],C.ink,11),k.line([[62,0],[58,-88]],'#a9713a',6);
  });
}
// Guard robot from the waist up. Origin: where the battlement cuts it off.
function guard(k,x,y,s,{shout=0,halberd=true,look=0,rot=0}={}){k.layer({x,y,scale:s,rot},()=>{
  if(halberd){k.line([[84,30],[84,-215]],C.ink,13);k.line([[84,30],[84,-215]],'#a9713a',7);curve(k,c=>{c.moveTo(80,-206);c.lineTo(84,-262);c.lineTo(92,-206);c.quadraticCurveTo(128,-214,138,-186);c.quadraticCurveTo(118,-168,92,-172);c.lineTo(80,-172);c.closePath()},C.steel)}
  k.rr(-52,-74,104,110,14,C.dim,O);k.rr(-34,-54,68,46,6,C.leaf,O);for(let i=0;i<3;i++)k.circle(-18+i*18,-31,6,[C.red,C.ultra,C.green][i],{stroke:C.ink,width:2});for(const q of [-1,1])k.circle(q*56,-56,18,C.steel,O);
  k.rr(-15,-92,30,22,4,C.dim,O);
  k.layer({y:-86,rot:3*k.wave(.6)},()=>{const j=shout*(6+5*Math.abs(Math.sin(k.t*13)));
    k.rr(-46,-34+j,92,32,8,C.dim,O);k.rr(-48,-96,96,72,10,C.steel,O);
    for(const q of [-1,1]){k.circle(q*23+look*5,-55,15,C.night,O);k.circle(q*23+look*8,-55,7.5,C.leaf);k.line([[q*42,-80],[q*9,-73]],C.ink,5)}
    k.rr(-28,-31+j,56,14,4,C.ink);for(let i=0;i<4;i++)k.rect(-23+i*12.5,-29+j,8.5,10,C.leaf);
    curve(k,c=>{c.moveTo(-60,-82);c.bezierCurveTo(-54,-148,-20,-150,0,-172);c.bezierCurveTo(20,-150,54,-148,60,-82);c.closePath()},k.lin(-60,0,60,0,'#d8e0e4',C.steel,C.dim));k.rr(-64,-92,128,16,7,C.gold,O);k.rr(-8,-90,16,50,5,C.gold,O);for(let i=0;i<6;i++)k.circle(-50+i*20,-84,2.8,C.ink);
  })})}
function raider(k,x,y,s,walk){const w=Math.sin(k.t*9)*walk;k.layer({x,y:y-Math.abs(w)*6,scale:s},()=>{
  for(const q of [-1,1])k.layer({x:q*13,y:-64,rot:q*w*26},()=>{k.rr(-11,0,22,52,8,'#7b5a34',O);k.rr(-11,44,34,18,8,C.ink)});
  k.layer({x:-40,y:-96,rot:-8+w*4},()=>{curve(k,c=>{c.moveTo(0,-40);c.bezierCurveTo(-70,-40,-66,52,-10,50);c.bezierCurveTo(26,48,24,-20,0,-40)},'#c9a870');k.text('SWAG',-23,17,{size:20,font:T,weight:700,fill:C.ink,small:true,quiet:true})});
  curve(k,c=>{c.moveTo(-30,-138);c.lineTo(30,-138);c.lineTo(38,-52);c.lineTo(-38,-52);c.closePath()},C.green);k.line([[-35,-78],[35,-78]],C.ink,8);
  k.rr(-28,-192,56,58,22,C.skin,O);curve(k,c=>{c.moveTo(-26,-164);c.quadraticCurveTo(6,-172,30,-164);c.quadraticCurveTo(34,-116,6,-108);c.quadraticCurveTo(-26,-116,-26,-164)},'#d9822b');k.circle(17,-154,5,C.wine);k.circle(29,-170,8,'#e8a77c',O);k.ellipse(14,-176,3.6,5,C.ink);
  for(const q of [-1,1])curve(k,c=>{c.moveTo(q*26,-198);c.quadraticCurveTo(q*58,-200,q*54,-236);c.quadraticCurveTo(q*40,-216,q*18,-214);c.closePath()},C.pale);curve(k,c=>{c.moveTo(-33,-184);c.bezierCurveTo(-32,-234,32,-234,33,-184);c.closePath()},C.steel);k.rr(-36,-191,72,11,5,C.gold,O);
  k.layer({x:8,y:-128,rot:-w*22},()=>{k.rr(-9,0,20,54,9,'#346338',O);k.circle(1,56,10,C.skin,O)});
})}
function goose(k,x,y,s,shock=0){k.layer({x,y,scale:s},()=>{
  for(const q of [-8,16]){k.line([[q,-22],[q,0],[q+15,0]],'#e07b28',6)}
  curve(k,c=>{c.moveTo(-84,-74);c.quadraticCurveTo(-52,-12,6,-18);c.bezierCurveTo(56,-24,50,-84,38,-104);c.lineTo(38,-176-14*shock);c.lineTo(10,-176-14*shock);c.lineTo(8,-104);c.quadraticCurveTo(-34,-104,-84,-74)},'#fffaf0');curve(k,c=>{c.moveTo(-52,-68);c.quadraticCurveTo(-22,-92,16,-70);c.quadraticCurveTo(-4,-36,-52,-68)},'#d9e1e6');
  k.layer({x:22,y:-184-14*shock,rot:-8*shock},()=>{k.ellipse(0,0,24,21,'#fffaf0',O);curve(k,c=>{c.moveTo(18,-8);c.lineTo(52,-6-6*shock);c.lineTo(20,3);c.closePath()},'#e07b28');curve(k,c=>{c.moveTo(16,3);c.lineTo(46,6+10*shock);c.lineTo(14,11);c.closePath()},'#e07b28');k.circle(5,-5,4+4*shock,'#ffffff',{stroke:C.ink,width:2.5});k.circle(6,-5,2.6,C.ink)});
})}

// ---------- lettering that speaks: a curling banderole ----------
function banderole(k,x,y,w,h,at,rows,{tip,size=56,font=T,color=C.ink,end=99,rot=-1.5,fill=C.pale}={}){
  const u=k.p(at,at+.38,'back')*(1-k.p(end-.18,end,'in'));if(u<=0)return;
  if(tip){const a=k.p(at-.1,at+.15);curve(k,c=>{c.moveTo(k.mix(tip[0],x+tip[2],a),k.mix(tip[1],y+(tip[1]>y?h/2:-h/2),a));c.lineTo(tip[0],tip[1]);c.lineTo(k.mix(tip[0],x+tip[2]+44,a),k.mix(tip[1],y+(tip[1]>y?h/2:-h/2),a))},fill)}
  k.layer({x,y,rot,sx:u},()=>{const b=9+2*k.wave(.4),W=w/2,H=h/2;
    for(const q of [-1,1]){curve(k,c=>{c.moveTo(q*(W-26),-H+16*q);c.lineTo(q*(W+44),-H+18*q+10);c.lineTo(q*(W+24),16*q);c.lineTo(q*(W+44),H+16*q);c.lineTo(q*(W-26),H+16*q);c.closePath()},C.red);curve(k,c=>{c.moveTo(q*W,q>0?H:-H);c.lineTo(q*(W-26),(q>0?H:-H)+q*16);c.lineTo(q*(W-26),q>0?H-6:-H+6);c.closePath()},C.wine)}
    curve(k,c=>{c.moveTo(-W,-H);c.bezierCurveTo(-W*.4,-H-b,W*.4,-H+b,W,-H);c.lineTo(W,H);c.bezierCurveTo(W*.4,H+b,-W*.4,H-b,-W,H);c.closePath()},fill);
    curve(k,c=>{c.moveTo(-W+10,-H+9);c.bezierCurveTo(-W*.4,-H-b+9,W*.4,-H+b+9,W-10,-H+9)},null,{stroke:C.gold,width:3});curve(k,c=>{c.moveTo(-W+10,H-9);c.bezierCurveTo(-W*.4,H+b-9,W*.4,H-b-9,W-10,H-9)},null,{stroke:C.gold,width:3});
    const lead=size*1.02;rows.forEach(([s,t0,col],i)=>k.text(s,0,size*.31+(i-(rows.length-1)/2)*lead,{size,font,weight:700,fill:col??color,alpha:k.p(t0??at+.1,(t0??at+.1)+.12),max:w-44}));
  });
}

// ---------- the castle ----------
const GX=806,GROUND=596;
function merlons(k,x,y,w,n,fill){const q=w/(n*2-1);k.ctx.beginPath();k.ctx.moveTo(x,y+26);for(let i=0;i<n;i++){k.ctx.lineTo(x+i*2*q,y);k.ctx.lineTo(x+(i*2+1)*q,y);k.ctx.lineTo(x+(i*2+1)*q,y+26);if(i<n-1)k.ctx.lineTo(x+(i*2+2)*q,y+26)}k.ctx.lineTo(x+w,y+44);k.ctx.lineTo(x,y+44);k.ctx.closePath();k.ink(fill,O)}
function bricks(k,x,y,w,h,seed){k.layer({clip:[x,y,w,h]},()=>{for(let i=0;i<w*h/2100;i++){const X=x+Math.floor(k.rnd(i,seed)*w/30)*30,Y=y+8+Math.floor(k.rnd(i,seed+1)*h/20)*20;k.rr(X,Y,24,12,2,null,{stroke:'#a5885a',width:2,alpha:.7})}})}
function cone(k,x,y,w,h,col){curve(k,c=>{c.moveTo(x-w/2,y);c.quadraticCurveTo(x-w*.12,y-h*.5,x,y-h);c.quadraticCurveTo(x+w*.12,y-h*.5,x+w/2,y);c.quadraticCurveTo(x,y+12,x-w/2,y)},col);k.line([[x-w*.2,y+3],[x-3,y-h*.8]],'#ffffff66',4);k.line([[x,y-h],[x,y-h-34]],C.ink,4);const f=5*k.wave(1.2);k.poly([[x,y-h-34],[x+34,y-h-26+f],[x,y-h-14]],C.red,{stroke:C.ink,width:3})}
function castle(k,{up=1,shout=0,side=0,sign=0,snow=0,look=-1}={}){
  k.rect(1000,238,56,200,C.stone,O);cone(k,1028,240,82,92,C.red);
  k.rect(660,372,600,240,C.stone,O);bricks(k,660,410,600,190,3);merlons(k,660,352,600,10,C.stone);
  // side tower, with a little door nobody mentions
  k.rect(1050,222,128,390,'#f1e6d3',O);bricks(k,1050,230,128,220,7);cone(k,1114,224,160,132,C.ultra);k.rr(1100,262,28,52,[14,14,0,0],C.night,O);
  k.rr(1066,466,94,134,[46,46,0,0],C.shade,O);k.rr(1074,476,78,124,[38,38,0,0],side>.02?k.lin(0,476,0,600,'#ffd978','#f0a840'):C.ink,O);
  const a=Math.cos(side*2.0);k.layer({x:1152,y:600,sx:a||.01},()=>{k.rr(-78,-124,78,124,[38,38,0,0],a>0?'#a9713a':'#7d4f27',O);for(const q of [-90,-34])k.line([[-6,q],[-60,q]],C.ink,5);k.circle(-64,-60,5,C.leaf,{stroke:C.ink,width:2})});
  // gatehouse
  guard(k,GX,k.mix(400,268,up),.86,{shout,look});
  k.rect(GX-104,280,208,330,'#f1e6d3',O);bricks(k,GX-104,300,208,130,9);merlons(k,GX-116,252,232,5,'#f1e6d3');
  k.rr(GX-70,424,140,180,[70,70,0,0],C.shade,O);k.rr(GX-56,438,112,166,[56,56,0,0],C.night,O);k.layer({clip:c=>c.roundRect(GX-56,438,112,166,[56,56,0,0])},()=>{for(let i=0;i<5;i++)k.line([[GX-44+i*22,430],[GX-44+i*22,604]],C.gold,6);for(let i=0;i<6;i++)k.line([[GX-60,456+i*28],[GX+60,456+i*28]],C.gold,6)});
  k.circle(GX,520,19,C.red,O);k.circle(GX,516,5,C.ink);k.rect(GX-2,516,4,13,C.ink);
  if(snow>0)for(const [x,y,w] of [[GX-116,250,46],[GX-12,250,46],[GX+70,250,46],[1060,222,108]])k.ellipse(x+w/2,y,w/2+4,9*snow,'#ffffff',{stroke:C.ink,width:2});
  // the sign
  if(sign>0)k.layer({x:1113,y:440,scale:sign,rot:4*k.wave(.9)},()=>{for(const q of [-60,60])k.line([[q,-96],[q,-60]],C.ink,4);k.rr(-100,-64,200,72,6,C.red,O);k.rr(-93,-57,186,58,4,null,{stroke:C.leaf,width:2.5});k.text('Guest Wi-Fi',0,-15,{size:39,font:T,weight:700,fill:C.pale,max:174})});
}
function ground(k,snow=0){
  curve(k,c=>{c.moveTo(60,GROUND+6);for(let i=0;i<=22;i++)c.quadraticCurveTo(60+i*54-27,GROUND-12,60+i*54,GROUND+4);c.lineTo(1260,700);c.lineTo(60,700);c.closePath()},snow>.5?'#e8eef0':C.green);
  for(let i=0;i<20;i++){const x=108+i*56,y=GROUND+18+16*k.rnd(i,8);if(snow>.5)k.line([[x,y],[x+18,y]],'#a9bcc8',3);else{k.line([[x-6,y-8],[x,y],[x+7,y-10]],'#235029',3);if(i%3===0)k.circle(x+22,y,5,i%2?C.red:C.leaf,{stroke:C.ink,width:2})}}
}

// ---------- scenes ----------
function arrive(k){
  const t=k.t,wx=k.keys([[0,120],[1.25,632,'linear'],[1.4,640]]),lat=t<1.3?1:0;
  mini(k,()=>{diaper(k,C.ultra,C.night,C.leaf);k.circle(176,132,46,C.leaf,O);k.rays(176,132,'#f7d774',{count:16,speed:.02,r:78,alpha:.8});k.circle(176,132,40,C.gold,O);k.ellipse(162,128,4,6,C.ink);k.ellipse(190,128,4,6,C.ink);k.arc(176,132,18,130,230,{stroke:C.ink,width:4});
    castle(k,{up:k.p(S.ask-.12,S.ask+.2,'back'),shout:t>S.ask&&t<S.ask+.9?1:0});ground(k);
    knight(k,wx,GROUND+8,1.18,{walk:lat,knock:t<S.ask-.05?0:.0,sad:k.p(S.ask+.3,S.ask+.6)});
  });frame(k);
  banderole(k,370,262,380,104,.15,[['Home at last.',.15,C.ultra]],{size:64,tip:[wx-10,390,60],end:S.ask+.02});
  banderole(k,392,244,440,142,S.ask+.05,[['Password?',S.ask+.1,C.red]],{size:106,tip:[738,214,170]});
}
const RULES=[['It must contain',C.ultra],['a capital'],['a numeral'],['a rune'],['the blood type','of a goose']];
function scrollScene(k){
  const t=k.t,at=S.scroll,age=k.keys(AGE);
  mini(k,()=>{diaper(k,C.wine,C.red,C.leaf);ground(k);
    knight(k,206,GROUND+14,1.35,{age,sad:1});
    const gs=k.p(5.25,5.4,'back');goose(k,1050,GROUND+20,1.32,gs);});
  frame(k);
  // the scroll runs out of his hands, down the page, over the frame and away
  const L=k.keys([[at-.1,30],[at+.35,96],[at+.65,166],[at+1.1,232],[at+1.6,298],[at+2.1,372],[at+2.5,430],[at+3.6,640]]),X=640,W=520,y0=176;
  k.layer({x:X,y:y0},()=>{
    guard(k,0,-6,.58,{shout:t<5.9?.8:0,halberd:false,look:-1});
    k.rect(-W/2+10,6,W,L,'#2a171044');k.rect(-W/2,0,W,L,k.lin(-W/2,0,W/2,0,'#dcc083',C.pale,[.85,C.pale],[1,'#d4b474']),O);
    for(const q of [-1,1])k.line([[q*(W/2-16),0],[q*(W/2-16),L]],C.gold,3);
    k.layer({clip:[-W/2,0,W,Math.max(1,L-8)]},()=>{
      k.kinetic('It must contain',0,68,{size:56,font:T,weight:700,fill:C.ultra,start:at+.12,stagger:.05,style:'rise'});
      const row=(i,s,y,icon)=>{const a=at+.55+i*.5;if(t<a)return;k.kinetic(s,-118,y,{size:52,font:T,weight:700,fill:C.ink,align:'left',start:a,stagger:.05,dur:.25,style:'rise'});k.layer({x:-186,y:y-17,scale:.85*k.p(a,a+.3,'back')},()=>{k.rr(-34,-34,68,68,5,C.leaf,O);k.rr(-27,-27,54,54,3,[C.ultra,C.red,C.green,C.ultra][i],{stroke:C.ink,width:2});icon()})};
      const g={font:T,weight:700,fill:C.leaf,quiet:true};
      row(0,'a capital',140,()=>k.text('A',0,15,{...g,size:48}));row(1,'a numeral',206,()=>k.text('IX',0,14,{...g,size:40}));
      row(2,'a rune',272,()=>k.line([[-9,20],[-9,-20],[11,-8],[-9,3],[13,20]],C.leaf,6));row(3,'the blood type',338,()=>{curve(k,c=>{c.moveTo(0,-22);c.bezierCurveTo(24,8,16,22,0,22);c.bezierCurveTo(-16,22,-24,8,0,-22)},C.red,{stroke:C.leaf,width:4})});
      k.kinetic('of a goose',-118,388,{size:52,font:T,weight:700,fill:C.red,align:'left',start:at+2.25,stagger:.06,dur:.25,style:'pop'});
      for(let i=0;i<4;i++)k.line([[-190,440+i*22],[150-i*40+60*k.rnd(i),440+i*22]],'#8a6a3f',4);
    });
    for(const yy of [0,L]){k.rr(-W/2-22,yy-15,W+44,30,13,k.lin(0,yy-15,0,yy+15,'#fff6d8','#e2c88e','#a9854a'),O);for(const q of [-1,1])k.circle(q*(W/2+28),yy,13,C.gold,O)}
    for(const q of [-1,1])k.rr(q*170-20,-24,40,34,9,C.steel,O);
  });
}
function refuse(k){
  const t=k.t,at=S.no,age=k.keys(AGE);
  mini(k,()=>{k.cam({x:k.tween(at,S.horse,640,650,'inOut'),y:364,zoom:k.tween(at,S.horse,1,1.05,'inOut')},()=>{
    diaper(k,C.gold,'#cf9527',C.wine);castle(k,{shout:t<at+1.9?1:0,look:-1});ground(k);
    for(let i=0;i<14;i++){const u=(t*.32+k.rnd(i))%1;leafAt(k,180+k.rnd(i,1)*1000-u*120,100+u*520,u*400+i*50,.7,[C.red,'#e07b28',C.leaf][i%3])}
    knight(k,618,GROUND+8,1.18,{age,knock:.75+.25*Math.sin(t*18)*(t<at+.7?1:0),sad:1});
  })});frame(k);
  banderole(k,390,190,520,176,at+.02,[['It cannot be your',at+.06],['old password.',at+.16]],{size:64,tip:[744,216,205]});
  banderole(k,304,392,350,96,at+1.05,[['Or any word.',at+1.1,C.red]],{size:60,rot:2});
}
// Six medieval horses, by people who had horses described to them once.
function horse(k,i,x,y,s){k.layer({x,y,scale:s},()=>{const col=['#b06a35','#f4ead4','#6f7d88','#d79a4a','#8a4a2a','#e8dcc0'][i];
  if(i===4)return snail(k,-4,56,1.65);
  const long=i===3?34:0,legs=i===2?[-52,-30,-8,14,36,56]:[-44-long,-24-long,26+long,46+long],h=i===1?34:58;
  legs.forEach((q,j)=>{k.rr(q-6,14,12,h,4,col,O);k.rect(q-8,8+h,17,9,C.ink)});
  curve(k,c=>{c.moveTo(-58-long,-8);c.bezierCurveTo(-86-long,-2,-84-long,34,-70-long,50);c.bezierCurveTo(-74-long,24,-64-long,16,-54-long,14)},C.ink);
  curve(k,c=>c.ellipse(-2,2,62+long,30,0,0,6.3),col);
  const hx=48+long;if(i===5){k.line([[hx-6,-10],[hx+4,-40]],C.ink,30);k.line([[hx-6,-10],[hx+4,-40]],col,23);k.circle(hx+8,-54,27,C.skin,O);k.circle(hx-1,-58,3.4,C.ink);k.circle(hx+18,-58,3.4,C.ink);k.arc(hx+8,-54,12,120,240,{stroke:C.ink,width:3});curve(k,c=>{c.moveTo(hx-20,-58);c.bezierCurveTo(hx-20,-96,hx+36,-96,hx+36,-58);c.bezierCurveTo(hx+24,-74,hx-6,-74,hx-20,-58)},'#d9822b')}
  else{curve(k,c=>{c.moveTo(hx-26,-14);c.lineTo(hx-6,-66);c.lineTo(hx+2,-80);c.lineTo(hx+10,-66);c.lineTo(hx+46,-42);c.lineTo(hx+40,-26);c.lineTo(hx+12,-32);c.lineTo(hx+8,4);c.closePath()},col);k.line([[hx-28,-14],[hx-10,-62]],C.ink,8);k.circle(hx+10,-54,i===3?8:3.6,i===3?'#fff':C.ink,i===3?{stroke:C.ink,width:2.5}:{});if(i===3)k.circle(hx+12,-54,3,C.ink);if(i===1)k.line([[hx+6,-72],[hx+22,-116]],C.leaf,8)}
})}
function horses(k){
  const t=k.t,at=S.horse,age=k.keys(AGE),poke=at+1.45;
  mini(k,()=>{diaper(k,'#5b7fae','#4d6f9e','#e8eef0');ground(k,1);for(let i=0;i<30;i++)k.circle(90+(k.rnd(i,3)*1100+20*Math.sin(t+i))%1100,60+(k.rnd(i,4)*580+t*70)%580,2.5+3*k.rnd(i,5),'#ffffff');
    knight(k,214,GROUND+16,1.5,{age,sad:1})});
  frame(k);
  banderole(k,720,140,820,128,at-.04,[['Prove you are you.',at,C.ultra],['Which was your first horse?',at+.12]],{size:55,rot:-.6});
  for(let i=0;i<6;i++){const x=536+i%3*226,y=310+Math.floor(i/3)*192,u=k.p(at+.12+i*.05,at+.42+i*.05,'back'),hit=i===4&&t>poke;
    k.layer({x,y,scale:u*(hit?1+.05*k.inOut(poke,poke+.4,.1,.2):1)},()=>{k.rr(-106,-88,212,176,5,C.gold,O);k.layer({clip:[-97,-79,194,158,3]},()=>{k.rect(-97,-79,194,158,[C.red,C.ultra,C.green,C.ultra,C.leaf,C.red][i]);for(let j=0;j<24;j++)k.circle(-90+j%6*36+(Math.floor(j/6)%2)*18,-68+Math.floor(j/6)*42,2.5,'#ffffff66');k.poly([[-97,72],[97,72],[97,90],[-97,90]],'#235029');k.layer({y:4*Math.abs(k.wave(1.3,i*.17))},()=>horse(k,i,0,0,.86))});k.rr(-97,-79,194,158,3,null,{stroke:C.ink,width:3});if(hit)k.rr(-104,-86,208,172,5,null,{stroke:C.red,width:9})})}
  // manicule: the scribe's pointing hand is the cursor
  const [hx,hy]=k.keys([[at+.4,[330,650]],[at+.9,[560,480]],[at+1.15,[700,420]],[poke,[738,520]],[poke+.3,[722,528]]]);
  k.layer({x:hx+3*k.wave(4),y:hy+3*k.wave(5.3),rot:-14,scale:t>poke&&t<poke+.12?1.2:1.35},()=>{k.poly([[-104,-24],[-64,-20],[-64,30],[-108,34]],C.red,O);curve(k,c=>{c.moveTo(-66,-18);c.quadraticCurveTo(-40,-32,-18,-15);c.lineTo(8,-13);c.quadraticCurveTo(15,-6,8,1);c.lineTo(-18,2);c.lineTo(-14,10);c.quadraticCurveTo(-18,30,-42,30);c.lineTo(-66,28);c.closePath()},C.skin);k.line([[-20,2],[-38,3]],C.ink,3);k.line([[-18,14],[-36,14]],C.ink,2.5)});
  k.ring(762,502,poke,{color:C.red,r:120});
  if(t>poke+.12){const u=k.p(poke+.12,poke+.32,'expoOut');k.layer({x:772,y:410,rot:-9,scale:k.mix(2.4,1,u),alpha:u},()=>{k.rr(-190,-90,380,170,12,C.pale,{stroke:C.red,width:12});k.rr(-174,-74,348,138,7,null,{stroke:C.red,width:4});k.text('Nay.',0,43,{size:160,font:T,weight:700,fill:C.red})})}
}
function finale(k){
  const t=k.t,at=S.end,rx=k.keys([[at+.75,60],[at+2.35,1112,'linear']]),inn=k.p(at+2.35,at+2.6),side=k.p(at+1.7,at+2.05,'back');
  mini(k,()=>{diaper(k,C.leaf,C.gold,C.wine);k.layer({x:-42},()=>{
    castle(k,{side,sign:k.p(at+1.2,at+1.5,'back'),snow:1,look:t>at+1.1?k.mix(-1,1,k.p(at+1.1,at+2.2)):-1});ground(k,1);
    knight(k,654,GROUND+8,1.18,{age:1,sad:1});
    if(inn<1)k.layer({clip:[60,40,1084,640]},()=>raider(k,rx+inn*10,GROUND+14-inn*12,k.mix(.76,.56,inn),1-inn));
    if(t>at+2.6)for(let i=0;i<3;i++)k.arc(1113,352,16+i*13,-46,46,{stroke:C.ultra,width:7,alpha:k.p(at+2.6+i*.12,at+2.7+i*.12)});
    // and there he is, on the battlements, home at last
    const pop=k.p(at+2.8,at+3.05,'back');if(pop>0)k.layer({clip:[900,180,136,186]},()=>raider(k,968,k.mix(640,462,pop)+3*k.wave(1.5),.86,0));
  })});frame(k);
  // lock-up: two illuminated initials and the rest of each word
  [['F','ORT',C.ultra,C.wine],['N','OX',C.red,C.ink]].forEach(([a,rest,bg,ink],i)=>{const y=138+i*124;
    k.layer({x:178,y,scale:k.p(at+i*.14,at+.38+i*.14,'back')},()=>{k.rr(-65,-61,130,122,5,C.ink);k.rr(-61,-57,122,114,4,k.lin(-60,-57,60,57,'#fff3bd',C.gold,C.leaf));k.rr(-51,-47,102,94,2,bg,O);
      for(let j=0;j<4;j++){const q=j*90+45+5*k.wave(.3);leafAt(k,30*Math.cos(q/57.3),28*Math.sin(q/57.3),q,.6,j%2?C.green:C.gold)}k.text(a,0,37,{size:116,font:T,weight:700,fill:C.pale,stroke:C.ink,width:9,quiet:true})});
    k.kinetic(rest,256,y+45,{size:138,font:T,weight:700,tracking:4,fill:ink,align:'left',by:'char',start:at+.1+i*.14,stagger:.05,style:'rise'})});
  k.layer({x:104,y:328,sx:k.p(at+.35,at+.65)},()=>{k.rr(0,0,436,100,4,C.pale,O);k.rr(6,6,424,88,2,null,{stroke:C.gold,width:2.5})});
  k.kinetic('Keeps everyone out.',122,371,{size:46,font:T,weight:700,fill:C.ink,align:'left',start:at+.4,stagger:.05,dur:.28,style:'rise'});k.kinetic('Including you.',122,413,{size:46,font:T,weight:700,fill:C.wine,align:'left',start:at+.65,stagger:.07,dur:.28,style:'rise'});
  k.rr(306,664,668,38,8,C.pale,{stroke:C.ink,width:2.5});k.text('Lost thy password? Send a pigeon to the address inside the fort. Allow forty winters.',640,690,{size:20,font:T,weight:600,fill:C.ink,small:true,max:640});
}
// Page turn: a parchment leaf sweeps right to left.
function turn(k,at){const u=(k.t-at)/.5+.5;if(u<=0||u>=1)return;const e=k.ease.inOut(u),x=k.mix(1420,-1420,e),b=90*Math.sin(u*Math.PI);
  curve(k,c=>{c.moveTo(x,-20);c.quadraticCurveTo(x-b,360,x,740);c.lineTo(x+1330,740);c.quadraticCurveTo(x+1330-b*.6,360,x+1330,-20);c.closePath()},k.lin(x,0,x+1330,0,'#a9854a',[.05,C.pale],[.5,C.page],[.96,C.pale],[1,'#a9854a']),{stroke:C.ink,width:4});
  k.layer({x:x+660,y:360},()=>{k.circle(0,0,170,null,{stroke:C.gold,width:14});k.circle(0,0,186,null,{stroke:C.ink,width:3});k.circle(0,0,152,null,{stroke:C.ink,width:3});k.circle(0,-38,42,null,{stroke:C.red,width:22});k.line([[0,4],[0,104],[40,104]],C.red,22,{cap:'butt'});k.line([[0,72],[30,72]],C.red,20,{cap:'butt'})})}

export default defineAd({
  id:'fort-nox',title:'Fort Nox',tagline:'Keeps everyone out. Including you.',seconds:15,
  draw(k){
    const t=k.t;page(k,k.keys(AGE));
    if(t<S.scroll)arrive(k);else if(t<S.no)scrollScene(k);else if(t<S.horse)refuse(k);else if(t<S.end)horses(k);else finale(k);
    if(!(t>S.scroll+2.4&&t<S.no))snail(k,k.keys([[0,110],[S.end,1030,'linear'],[15,1190,'linear']]),706,.8);
    for(const c of [S.scroll,S.no,S.horse,S.end])turn(k,c);
  },
  sound(s){
    // Original tune in D dorian, three in a bar, for uke-as-lute, hand drum and whistle.
    const band=(o={})=>({bpm:120,beatsPerChord:3,drums:{tom:'x.....-...x.',tamb:'....x...x...',...o.drums},drumGain:.8,parts:[{voice:'uke',pattern:'x...x.x.x...',octave:3,gain:.42},{voice:'strings',mode:'fifth',pattern:'x...........',length:12,octave:3,gain:.16},...(o.parts??[])]});
    s.music({...band(),chords:'Dm C',melody:[{voice:'whistle',notes:'D5:4 A5:4 G5:2 F5:2 | E5:4 C5:4 E5:4',gain:.36}]},{from:0,to:S.scroll,gain:.5,fadeOut:.05});
    s.music({...band(),chords:'Dm F C Dm',melody:[{voice:'whistle',notes:'D5:2 E5:2 F5:4 A5:4 | C6:4 A5:2 G5:2 F5:4 | G5:2 F5:2 E5:2 F5:2 G5:4',gain:.36},{voice:'pluck',notes:'D4:2 F4:2 A4:2 D5:2 A4:2 F4:2',loop:true,gain:.3}]},{from:S.scroll,to:S.no,gain:.5,fadeOut:.05});
    s.music({bpm:120,beatsPerChord:3,chords:'Bb C Dm',drums:{tom:'x.....x.....',tamb:'....x...x...'},drumGain:.8,parts:[{voice:'uke',pattern:'x.....x.....',octave:3,gain:.42},{voice:'strings',pattern:'x...........',length:12,octave:3,gain:.24}],melody:[{voice:'whistle',notes:'F5:6 D5:6 | E5:4 G5:2 E5:6',gain:.3}]},{from:S.no,to:S.horse,gain:.44,fadeOut:.05});
    s.music({bpm:120,beatsPerChord:3,chords:'Dm A7',drums:{wood:'x...x...x...'},drumGain:.6,parts:[{voice:'pluck',mode:'arp',pattern:'x.x.x.x.x.x.',octave:4,gain:.35},{voice:'strings',pattern:'x...........',length:12,octave:3,gain:.2}]},{from:S.horse,to:S.horse+1.55,gain:.42,fadeOut:.03});
    s.music({...band({parts:[{voice:'brass',pattern:'x...........',length:9,octave:3,gain:.2,to:.7}]}),chords:'D G D',melody:[{voice:'whistle',notes:'A5:2 F#5:2 A5:2 D6:6 | B5:2 A5:2 G5:2 F#5:2 E5:4',gain:.4},{voice:'uke',notes:'D3+A3+D4+F#4+A4:6',at:3,gain:.7},{voice:'whistle',notes:'D5+D6:5',at:3,gain:.35}]},{from:S.end,to:15,gain:.5,fadeOut:.5});
    s.bed('wind_breeze',0,15,.12);
    for(let i=0;i<4;i++)s.q('footstep_gravel',.1+i*.3,{gain:.35});s.q('impact_metal_clang',S.ask-.05,{gain:.28,rate:1.5,to:S.ask+.6});s.q('commercial_pop',S.ask+.08,{gain:.35,rate:.7});
    for(const c of [S.scroll,S.no,S.horse,S.end])s.q('paper_rustle',c-.25,{gain:.45,rate:1.6});
    for(let i=0;i<4;i++)s.q('commercial_pop',S.scroll+.55+i*.5,{gain:.35,rate:.9+i*.12});s.q('goose_honk',5.27,{gain:.5});s.q('gameshow_wheel_tick',5.75,{gain:.35,rate:1.3});
    s.q('door_knock',S.no+.1,{gain:.4,to:S.no+.8});s.q('gameshow_wrong',S.no+1.05,{gain:.25,rate:.7});
    s.q('impact_thud',S.horse+1.6,{gain:.6});s.q('gameshow_buzzer',S.horse+1.62,{gain:.22,rate:.7});
    s.q('commercial_sparkle',S.end+.1,{gain:.3});s.q('door_open_creak',S.end+1.7,{gain:.4,rate:1.6});for(let i=0;i<5;i++)s.q('footstep_gravel',S.end+.9+i*.32,{gain:.28});s.q('gameshow_correct',S.end+2.6,{gain:.3});s.q('commercial_pop',S.end+2.85,{gain:.4});
  }
});
