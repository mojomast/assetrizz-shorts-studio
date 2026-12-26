// Copied (not moved) from productions whose drawing functions are private.
import {TAU,clamp,mix,rnd,ease} from '../originals/cine.mjs';
import * as S2 from '../substandard-art2.mjs';
import * as SS from '../substandard-art.mjs';

// copied from lib/commercials/ads/fort-nox.mjs
export const fortNox=(()=>{
const C={ink:'#2a1710',page:'#ecd8a9',pale:'#f8ecc8',stain:'#b98a4a',ultra:'#1f3f9c',night:'#152a6b',sky:'#5c86cf',red:'#cf3b22',wine:'#8f2116',gold:'#e2ab35',leaf:'#f7d774',brass:'#9a6a17',green:'#3f7a45',steel:'#aab6bf',dim:'#6f7d88',skin:'#f0c69a',stone:'#e9dcc6',shade:'#cdb892'};
const T='Crimson Text',O={stroke:C.ink,width:3.5};
const curve=(k,fn,fill,o=O)=>{k.ctx.beginPath();fn(k.ctx);k.ink(fill,o)};
function leafAt(k,x,y,r,s,col,vein=C.ink){k.layer({x,y,rot:r,scale:s},()=>{curve(k,c=>{c.moveTo(0,0);c.bezierCurveTo(4,-14,22,-16,34,-2);c.bezierCurveTo(24,12,8,12,0,0)},col,{stroke:C.ink,width:2.2});k.line([[3,0],[26,-2]],vein,1.5)})}
function snail(k,x,y,s,{flip=false}={}){k.layer({x,y,scale:s,sx:flip?-1:1},()=>{const g=k.wave(1.1)*3;
  curve(k,c=>{c.moveTo(-50-g,0);c.quadraticCurveTo(-20,-13,18,-12);c.quadraticCurveTo(34,-16,36,-38);c.quadraticCurveTo(48,-46,56,-34);c.quadraticCurveTo(62,-4,40+g,0);c.closePath()},'#e8b98a');
  k.line([[44,-40],[42+g,-58]],C.ink,3);k.line([[52,-38],[58+g,-55]],C.ink,3);k.circle(42+g,-59,3.6,C.ink);k.circle(58+g,-56,3.6,C.ink);
  k.circle(-6,-30,27,C.red,O);k.line(Array.from({length:40},(_,i)=>{const a=i*.36,r=24-i*.56;return [-6+r*Math.cos(a),-30+r*Math.sin(a)]}),C.leaf,4)})}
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
function horse(k,i,x,y,s){k.layer({x,y,scale:s},()=>{const col=['#b06a35','#f4ead4','#6f7d88','#d79a4a','#8a4a2a','#e8dcc0'][i];
  if(i===4)return snail(k,-4,56,1.65);
  const long=i===3?34:0,legs=i===2?[-52,-30,-8,14,36,56]:[-44-long,-24-long,26+long,46+long],h=i===1?34:58;
  legs.forEach((q,j)=>{k.rr(q-6,14,12,h,4,col,O);k.rect(q-8,8+h,17,9,C.ink)});
  curve(k,c=>{c.moveTo(-58-long,-8);c.bezierCurveTo(-86-long,-2,-84-long,34,-70-long,50);c.bezierCurveTo(-74-long,24,-64-long,16,-54-long,14)},C.ink);
  curve(k,c=>c.ellipse(-2,2,62+long,30,0,0,6.3),col);
  const hx=48+long;if(i===5){k.line([[hx-6,-10],[hx+4,-40]],C.ink,30);k.line([[hx-6,-10],[hx+4,-40]],col,23);k.circle(hx+8,-54,27,C.skin,O);k.circle(hx-1,-58,3.4,C.ink);k.circle(hx+18,-58,3.4,C.ink);k.arc(hx+8,-54,12,120,240,{stroke:C.ink,width:3});curve(k,c=>{c.moveTo(hx-20,-58);c.bezierCurveTo(hx-20,-96,hx+36,-96,hx+36,-58);c.bezierCurveTo(hx+24,-74,hx-6,-74,hx-20,-58)},'#d9822b')}
  else{curve(k,c=>{c.moveTo(hx-26,-14);c.lineTo(hx-6,-66);c.lineTo(hx+2,-80);c.lineTo(hx+10,-66);c.lineTo(hx+46,-42);c.lineTo(hx+40,-26);c.lineTo(hx+12,-32);c.lineTo(hx+8,4);c.closePath()},col);k.line([[hx-28,-14],[hx-10,-62]],C.ink,8);k.circle(hx+10,-54,i===3?8:3.6,i===3?'#fff':C.ink,i===3?{stroke:C.ink,width:2.5}:{});if(i===3)k.circle(hx+12,-54,3,C.ink);if(i===1)k.line([[hx+6,-72],[hx+22,-116]],C.leaf,8)}
})}
return {snail,knight,guard,raider,goose,horse};
})();

// copied from lib/commercials/ads/hallucinex.mjs
export const hallucinex=(()=>{
const PAPER='#fffaf1',INK='#3d4a5c',CORAL='#ef8a72',SERIF='Cardo',SANS='DM Sans';
function goose(k,x,y,s,ph){const a=Math.sin(k.t*9+ph),wad=4*a;k.layer({x,y,scale:s,rot:wad},()=>{
  for(const d of [-1,1]){k.line([[d*8,-22],[d*8+d*a*9,-1],[d*8+d*a*9+11,0]],'#e8873a',5)}
  k.ellipse(0,-46,42,27,'#fffdf8',{stroke:'#8b99a6',width:2.5});k.poly([[-34,-56],[-60,-66],[-36,-40]],'#fffdf8',{stroke:'#8b99a6',width:2.5});k.ellipse(-6,-46,24,14,'#e3e8ea');
  k.line([[28,-56],[37,-88],[36,-112]],'#8b99a6',19);k.line([[27,-55],[37,-88],[36,-112]],'#fffdf8',14);k.circle(38,-116,13,'#fffdf8',{stroke:'#8b99a6',width:2.5});k.poly([[48,-121],[70,-113],[48,-108]],'#e8873a',{stroke:'#b8642a',width:1.5});k.circle(42,-119,2.6,'#27313d')})}
function lampshade(k,x,y,s){k.layer({x,y,scale:s},()=>{k.poly([[-40,0],[40,0],[230,560],[-230,560]],k.lin(0,0,0,420,'#fff0b050','#fff0b000'));k.poly([[-52,-78],[52,-78],[86,14],[-86,14]],'#f6c98a',{stroke:'#b98a52',width:3});for(let i=-3;i<=3;i++)k.line([[i*14,-76],[i*23,12]],'#d9a45e66',3);k.rect(-88,10,176,8,'#ef8a72')})}
return {goose,lampshade};
})();

// copied from lib/commercials/ads/cloud-ten.mjs
export const cloudTen=(()=>{
const P={font:'Poppins',weight:600},NIGHT='#3d3878',LAV='#8d86d0',BLUE='#bcd9f7',MOON='#ffe8a0',CREAM='#fffaf0',TAU=Math.PI*2;
function sheep(k,x,y,s,{rot=0,run=0,blink=false}={}){k.layer({x,y,scale:s,rot},()=>{
  const g=Math.sin(run*TAU)*9;[[-26,g],[-12,-g],[16,g],[30,-g]].forEach(([q,d])=>k.line([[q,-26],[q+d,-2]],'#4b4386',7));
  const puff=[[-34,-46,22],[-14,-62,24],[12,-64,24],[34,-50,20],[22,-34,22],[-4,-32,24],[-28,-30,18],[-50,-50,10]];
  puff.forEach(([a,b,r])=>k.circle(a+2,b+4,r+1,'#a7a4de'));puff.forEach(([a,b,r])=>k.circle(a,b,r,k.rad(a-r*.3,b-r*.45,r*1.5,'#ffffff','#f2f5ff','#c3c6ef')));
  k.layer({x:50,y:-56,rot:8},()=>{k.ellipse(-11,-10,10,5,'#4b4386');k.ellipse(4,2,16,19,k.lin(0,-16,0,20,'#6a61ae','#463d80'));[[-6,-16,9],[4,-19,10],[13,-15,8]].forEach(([a,b,r])=>k.circle(a,b,r,'#fff'));if(blink)k.line([[5,0],[12,0]],'#fff',2);else{k.circle(9,-1,3.4,'#fff');k.circle(10,-1,1.8,'#241d55')}});
})}
return {sheep};
})();

// copied from lib/commercials/ads/my-first-startup.mjs
export const toyShow=(()=>{
const INK='#1d1650';
const C={red:['#ff3d3d','#c91c40','#ff9a86'],yellow:['#ffd21f','#f09a00','#fff3a0'],blue:['#1f8fff','#1059c9','#8fd0ff'],green:['#2fcb52','#128a45','#a4f59a'],white:['#ffffff','#c9d8f2','#ffffff'],orange:['#ff8a1f','#d65300','#ffcb85'],navy:['#33407f','#212a5c','#6f7fc4'],grey:['#aab6cf','#7583a5','#e4eaf6'],tan:['#d98b4a','#a55c28','#f6bd85']};
const LINE=6,B=.4;                                                                   // a beat at 150 bpm
function plastic(k,x,y,w,h,r,c,{line=LINE,shine=true}={}){
  const [base,dark,light]=C[c];
  k.rr(x,y,w,h,r,dark,{stroke:INK,width:line*2});
  k.rr(x,y,w,h-Math.min(16,h*.17),r,base);
  if(shine){k.rr(x+r*.5+3,y+6,Math.max(6,w-r-18),Math.min(9,h*.12),5,light);k.circle(x+w-r*.5-5,y+10.5,Math.min(4.5,h*.06),light)}
}
function founder(k,{turn=0,armL=20,armR=-20,press=0,base=true,face='grin',hold}={}){
  const c=Math.cos(turn),sx=Math.sign(c||1)*Math.max(.1,Math.abs(c)),front=c>=0;
  if(base){
    k.rr(66,-52+press*12,56,30,13,C.red[1],{stroke:INK,width:LINE});k.rr(70,-52+press*12,48,17,9,C.red[0]);k.ellipse(84,-45+press*12,8,3,C.red[2]);
    plastic(k,-92,-32,232,32,12,'yellow');
    k.text('PUSH',94,-8,{size:15,font:'Poppins',weight:900,fill:INK,small:true});
  }
  const y0=base?-32:0;
  k.layer({y:y0},()=>{
    plastic(k,-37,-74,74,74,14,'blue');k.line([[0,-42],[0,-6]],INK,5);
    k.rr(-42,-86,84,16,8,'#dfe6f5',{stroke:INK,width:LINE});
    k.layer({y:-86,sx},()=>{
      const arm=(side,a)=>k.layer({x:side*54,y:-88,rot:a},()=>{plastic(k,-14,-10,28,66,14,'white',{shine:false});k.circle(0,64,17,'#f3a673',{stroke:INK,width:LINE});k.circle(-4,59,5,'#ffd0a8');if(hold&&side===1&&front)hold(k)});
      arm(-1,armL);if(!hold)arm(1,armR);
      k.rr(-52,-112,104,112,28,'#ffffff',{stroke:INK,width:LINE*2});
      if(front){
        k.poly([[-16,-108],[16,-108],[0,-84]],'#f3a673');k.line([[0,-80],[0,-8]],'#c9d8f2',4);
        for(const s of [-1,1])k.layer({sx:s},()=>{k.ctx.beginPath();k.ctx.roundRect(15,-112,37,112,[8,28,28,6]);k.ink(C.navy[0],{stroke:INK,width:4});for(const y of [-84,-58,-32])k.line([[18,y],[49,y]],C.navy[1],5);k.rr(21,-104,18,7,3,C.navy[2])});
      }else{k.rr(-52,-112,104,112,28,C.navy[0],{stroke:INK,width:4});for(const y of [-84,-58,-32])k.line([[-46,y],[46,y]],C.navy[1],5);k.rr(-32,-105,60,7,3,C.navy[2])}
      if(hold)arm(1,armR);
      // Head
      k.rr(-14,-126,28,20,6,'#d9824c',{stroke:INK,width:LINE});
      k.circle(0,-168,50,front?'#f3a673':'#5a2f1c',{stroke:INK,width:LINE*1.6});
      if(front){
        k.ctx.save();k.ctx.beginPath();k.ctx.arc(0,-168,47,0,7);k.ctx.clip();k.circle(8,-150,54,'#ffbd8d',{alpha:.6});k.poly([[-60,-230],[60,-230],[56,-176],[30,-196],[-14,-184],[-44,-196],[-48,-160],[-60,-160]],'#5a2f1c');k.ctx.restore();
        k.ctx.beginPath();k.ctx.moveTo(-50,-186);k.ctx.bezierCurveTo(-56,-236,18,-250,54,-214);k.ctx.bezierCurveTo(36,-216,40,-196,48,-184);k.ctx.bezierCurveTo(10,-204,-24,-186,-50,-186);k.ink('#6e3b22',{stroke:INK,width:LINE});k.line([[-20,-216],[14,-222]],'#b0683d',6);
        for(const s of [-1,1]){k.ellipse(s*18,-164,7,9,INK);k.circle(s*18+2.5,-168,2.8,'#fff');k.circle(s*32,-148,7,'#ff7d6b',{alpha:.7})}
        if(face==='grin'){k.ctx.beginPath();k.ctx.arc(0,-150,17,0,Math.PI);k.ctx.closePath();k.ink('#ffffff',{stroke:INK,width:4})}else k.line([[-12,-138],[12,-138]],INK,5);
      }else k.line([[-22,-196],[10,-204]],'#8f5532',7);
    });
  });
}
function dog(k,{wag=0,sad=0}={}){
  k.layer({x:-70,y:-74,rot:-35+wag*30},()=>plastic(k,-7,-44,14,48,7,'tan',{shine:false,line:5}));
  plastic(k,-74,-88,132,56,24,'tan');
  for(const x of [-46,34]){k.circle(x,-18,19,C.red[0],{stroke:INK,width:LINE});k.circle(x,-18,6,'#ffd21f',{stroke:INK,width:3})}
  plastic(k,22,-142,78,68,26,'tan');k.rr(72,-112,42,28,13,'#f6bd85',{stroke:INK,width:LINE});k.ellipse(108,-108,8,7,INK);
  k.layer({x:36,y:-138,rot:12+sad*10},()=>k.rr(-13,-4,26,54,13,C.tan[1],{stroke:INK,width:LINE}));
  k.ellipse(70,-118,6,8,INK);k.circle(72,-121,2.5,'#fff');if(sad){k.line([[60,-134],[78,-130]],INK,5)}else k.line([[86,-90],[98,-90]],INK,4);
  k.rr(20,-84,40,12,6,C.blue[0],{stroke:INK,width:4});
}
function plane(k,{soot=0}={}){
  const c=soot?'grey':'red';
  k.poly([[-120,-84],[-150,-146],[-112,-146],[-72,-92]],C[c][0],{stroke:INK,width:LINE*1.4});
  k.rr(-134,-106,240,70,35,soot?'#5b5f73':C.white[1],{stroke:INK,width:LINE*2});k.rr(-130,-104,232,52,26,soot?'#7a7f95':'#ffffff');
  k.rr(-116,-66,196,12,6,C[c][0]);
  for(const x of [-34,46]){k.circle(x,-12,14,'#3a3f63',{stroke:INK,width:LINE});k.line([[x,-30],[x,-20]],INK,7)}
  k.poly([[-40,-60],[34,-60],[-6,-14],[-62,-14]],C[c][0],{stroke:INK,width:LINE});
  k.circle(56,-86,13,'#fff',{stroke:INK,width:4});k.circle(soot?56:60,-85,soot?4:6,INK);k.circle(24,-86,13,'#fff',{stroke:INK,width:4});k.circle(soot?24:28,-85,soot?4:6,INK);
  k.circle(108,-72,12,C.yellow[0],{stroke:INK,width:LINE});if(!soot)k.ellipse(120,-72,7,16+38*Math.abs(Math.cos(k.t*38)),C.blue[0],{stroke:INK,width:4});else k.layer({x:120,y:-60,rot:24},()=>k.rr(-5,-6,10,52,5,C.blue[0],{stroke:INK,width:4}));
}
function investor(k,{sq=0}={}){
  k.layer({sx:1-.34*sq,sy:1+.2*sq},()=>{
    k.ctx.beginPath();k.ctx.moveTo(-138,0);k.ctx.bezierCurveTo(-150,-130,-96,-176,-40,-184);k.ctx.lineTo(40,-184);k.ctx.bezierCurveTo(96,-176,150,-130,138,0);k.ctx.closePath();k.ink(C.green[1],{stroke:INK,width:LINE*2});
    k.ctx.beginPath();k.ctx.moveTo(-130,-22);k.ctx.bezierCurveTo(-136,-126,-90,-166,-36,-176);k.ctx.lineTo(36,-176);k.ctx.bezierCurveTo(88,-166,128,-126,122,-22);k.ctx.closePath();k.ink(C.green[0]);
    k.line([[-92,-120],[-104,-80]],C.green[2],12);
    k.poly([[-46,-190],[46,-190],[24,-152],[-24,-152]],C.green[1],{stroke:INK,width:LINE});k.line([[0,-154],[0,-80]],INK,8);k.line([[0,-150],[0,-84]],'#dfe6f5',3);k.rr(-7,-90,14,22,5,C.yellow[0],{stroke:INK,width:4});
    k.rr(-26,-212,52,34,10,'#d78a63',{stroke:INK,width:LINE});
    k.circle(-88,-276,18,'#f0b08c',{stroke:INK,width:LINE});k.circle(88,-276,18,'#f0b08c',{stroke:INK,width:LINE});
    k.rr(-86,-358,172,158,70,'#dd8e68',{stroke:INK,width:LINE*2});k.rr(-82,-356,164,140,66,'#f9c09c');
    k.ctx.beginPath();k.ctx.moveTo(-90,-292);k.ctx.bezierCurveTo(-104,-390,-20,-408,30,-392);k.ctx.bezierCurveTo(100,-392,100,-320,90,-292);k.ctx.bezierCurveTo(74,-336,20,-344,-10,-338);k.ctx.bezierCurveTo(-60,-340,-76,-320,-90,-292);k.ink('#e6ebf5',{stroke:INK,width:LINE*1.4});k.line([[-50,-366],[20,-376]],'#ffffff',9);
    for(const s of [-1,1]){k.rr(s*36-32,-310,64,42,16,'#262b52',{stroke:INK,width:LINE});k.line([[s*36-16,-300],[s*36-4,-286]],'#7fd0ff',6)}k.line([[-6,-296],[6,-296]],INK,7);
    if(sq>.35)k.ellipse(0,-236,17,22,'#7c1633',{stroke:INK,width:LINE});
    else{k.ctx.beginPath();k.ctx.arc(0,-248,32,.12,Math.PI-.12);k.ctx.closePath();k.ink('#ffffff',{stroke:INK,width:LINE});k.line([[0,-244],[0,-220]],'#c9d8f2',3)}
  });
}
return {founder,dog,plane,investor};
})();

// copied from lib/commercials/ads/singularity-calendar.mjs
export const calendar=(()=>{
const C={night:'#0c2230',pine:'#14402f',deep:'#0b2a20',moss:'#23614a',red:'#a51f34',dark:'#6e1022',gold:'#f0b64a',brass:'#b57a22',snow:'#f8f4ea',ice:'#cfe0e4',wood:'#7a4726',bark:'#4a2814'};
const F='Gelasio',N='Bitter';
function robot(k,x,y,s,{mood=1,look=[0,0],snow=0,scarf=0,rot=0}={}){
  k.layer({x,y,scale:s,rot},()=>{const c=k.ctx,blink=k.t%2.7<.1?.1:1;
    k.rr(-78,30,156,150,34,k.lin(-78,0,78,0,'#8fa9ad','#dfeaea','#8fa9ad'));k.circle(0,104,15,C.gold);k.circle(0,104,8,'#fff0c0');
    k.rr(-112,-62,20,46,8,'#7c969b');k.rr(92,-62,20,46,8,'#7c969b');
    k.rr(-98,-124,196,138,46,k.lin(0,-124,0,14,'#f3f8f6','#cddcdd','#9fb7bb'),{stroke:'#6d878c',width:3});
    k.rr(-78,-94,156,88,34,'#12262d');k.ellipse(-34,-80,38,9,'#ffffff',{alpha:.13});
    for(const q of [-1,1]){const X=q*36+look[0]*9,Y=-54+look[1]*8;k.circle(X,Y,31,k.rad(X,Y,31,'#ffc95a77','#ffc95a00'));k.ellipse(X,Y,17,(17-(1-mood)*5)*blink,'#ffd46e');k.ellipse(X-5,Y-6,5,5*blink,'#fffbe9');
      if(mood<.95)k.poly([[X-24,Y-24],[X+24,Y-24],[X+24*(q>0?1:1),Y-24+(q>0?20:6)*(1-mood)],[X-24,Y-24+(q>0?6:20)*(1-mood)]],'#12262d')}
    c.beginPath();c.moveTo(-17,-24+(1-mood)*6);c.quadraticCurveTo(0,-24+(mood*2-1)*13+(1-mood)*6,17,-24+(1-mood)*6);k.ink(null,{stroke:'#ffd46e',width:5});
    // hat
    c.beginPath();c.moveTo(-92,-104);c.bezierCurveTo(-88,-196,88,-196,92,-104);c.closePath();k.ink(C.red);for(let i=-3;i<4;i++)k.line([[i*22,-116],[i*15,-166]],C.dark,3);k.rr(-101,-124,202,32,16,C.snow);k.circle(0,-182,24,C.snow);k.circle(-6,-188,10,'#ffffff');
    if(snow>0){k.ellipse(0,-196-18*snow,32+30*snow,12+26*snow,C.snow);k.ellipse(0,-120,(80+34*snow)*snow,20*snow,C.snow)}
    // scarf
    k.rr(-90,2,180,46,23,C.red);for(let i=-3;i<4;i+=2)k.line([[i*24-6,5],[i*24+6,45]],C.snow,9,{cap:'butt'});
    const L=120+scarf*260;k.layer({x:52,y:34,rot:-5+5*k.wave(.4)},()=>{k.rr(-22,0,46,L,8,'#8f182b');for(let i=0;i<L/34-1;i++)k.rect(-22,20+i*34,46,9,C.snow)});
  });
}
function expert(k,x,y,s,age){
  k.layer({x,y,scale:s},()=>{const c=k.ctx,g=k.clamp(age*1.4),hair=`rgb(${k.mix(84,238,g)|0},${k.mix(48,236,g)|0},${k.mix(30,230,g)|0})`;
    c.beginPath();c.moveTo(-112,190);c.quadraticCurveTo(-108,44,-34,30);c.lineTo(34,30);c.quadraticCurveTo(108,44,112,190);c.closePath();k.ink('#3f5b66');k.poly([[-34,28],[34,28],[24,100],[-24,100]],C.snow);
    k.rr(-24,-10,48,52,16,'#d99f78');k.ellipse(0,-58,58,68,'#eab48c');for(const q of [-1,1])k.ellipse(q*58,-54,11,16,'#dda37c');
    // hair recedes, beard arrives
    const r=1-age;c.beginPath();c.moveTo(-62,-56);c.bezierCurveTo(-72,-150+20*age,72,-150+20*age,62,-56);c.bezierCurveTo(54,-96-26*age,30,-104-24*age,0,-104-22*age);c.bezierCurveTo(-30,-104-24*age,-54,-96-26*age,-62,-56);k.ink(hair);
    if(age>.02){const b=70+150*age;c.beginPath();c.moveTo(-57,-50);c.bezierCurveTo(-64,20,-46,-30+b*.8,0,-34+b);c.bezierCurveTo(46,-30+b*.8,64,20,57,-50);c.bezierCurveTo(44,-22,22,-28,0,-28);c.bezierCurveTo(-22,-28,-44,-22,-57,-50);k.ink(hair,{alpha:k.clamp(age*5)});for(let i=-2;i<3;i++)k.line([[i*15,0],[i*9,-46+b*.86]],'#00000018',3)}
    for(const q of [-1,1]){k.line([[q*13,-86-3*g],[q*38,-88+4*g]],hair,6+4*g);k.circle(q*25,-62,20,'#ffffff',{alpha:.35});k.circle(q*25,-62,20,null,{stroke:C.bark,width:4.5});k.ellipse(q*25,-61,5,k.t%3.1<.1?1:6,'#2a1710')}k.line([[-5,-64],[5,-64]],C.bark,4);
    c.beginPath();c.moveTo(-15,-18);c.quadraticCurveTo(0,-6,17,-22);k.ink(null,{stroke:'#8a3b2d',width:5});
  });
}
return {robot,expert};
})();

// copied from lib/commercials/ads/vibe-a-code.mjs
export const gadget=(()=>{
const INK='#43200d',TAN='#ff7a1a',HOT='#ee4a12',MUS='#ffc12e',AVO='#7d8f1f',OLIVE='#55661a',CREAM='#fff1cf',WHITE='#fffaf0',P='Poppins',B='Bitter';
function bug(k,x,y,s,rot,i=0){const t=k.t,c=[HOT,AVO,'#8c1f5e',MUS][i%4];k.layer({x,y,scale:s,rot},()=>{for(const q of [-1,1])for(let j=0;j<3;j++){const w=8*Math.sin(t*26+j*2+(q>0?0:3)+i);k.line([[q*16,-14+j*16],[q*36,-22+j*18+w],[q*48,-8+j*20+w]],INK,5)}
  k.line([[-7,-34],[-20,-58]],INK,4);k.line([[7,-34],[20,-58]],INK,4);k.circle(0,-30,17,INK);k.ellipse(0,4,28,34,c,{stroke:INK,width:5});k.line([[0,-26],[0,36]],INK,4);for(const [a,b] of [[-13,-6],[13,-6],[-12,16],[12,16]])k.circle(a,b,5,INK);k.circle(-7,-36,6,WHITE);k.circle(7,-36,6,WHITE);k.circle(-7,-38,2.8,INK);k.circle(7,-38,2.8,INK);k.ellipse(-12,-10,5,9,'#ffffff77')})}
return {bug};
})();

// copied from lib/commercials/ads/context-crunch.mjs
export const crunch=(()=>{
const PINK='#f9b9c6',ROSE='#ee7f9b',ORANGE='#f47a2c',TURQ='#1fb3ab',DEEP='#12807f',GOLD='#ffc845',CREAM='#fff4dc',INK='#2a1720',MILK='#fffdf6',TAU=Math.PI*2;
const HAND={font:'Comic Relief',weight:700,fill:INK},FAT={font:'Archivo Black',weight:400};
const boil=k=>Math.floor(k.t*8)%4;
function path(k,pts,{smooth=true,closed=true,seed=0,wob=2,dx=0,dy=0}={}){
  const c=k.ctx,b=boil(k),P=pts.map(([x,y],i)=>[x+dx+(k.rnd(i+seed,b)-.5)*wob*2,y+dy+(k.rnd(i+seed,b+9)-.5)*wob*2]),n=P.length;c.beginPath();
  if(!smooth){P.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(closed)c.closePath();return}
  const m=(a,d)=>[(a[0]+d[0])/2,(a[1]+d[1])/2];
  if(closed){c.moveTo(...m(P[n-1],P[0]));for(let i=0;i<n;i++)c.quadraticCurveTo(...P[i],...m(P[i],P[(i+1)%n]));c.closePath()}
  else{c.moveTo(...P[0]);for(let i=1;i<n-1;i++)c.quadraticCurveTo(...P[i],...(i===n-2?P[n-1]:m(P[i],P[i+1])))}
}
function shape(k,pts,fill,{w=7,slip=4,...o}={}){if(fill){path(k,pts,{...o,dx:slip,dy:slip*.7});k.ink(fill)}if(w){path(k,pts,o);k.ink(null,{stroke:INK,width:w})}}
const box4=(x,y,w,h)=>[[x,y],[x+w/2,y-1],[x+w,y],[x+w+1,y+h/2],[x+w,y+h],[x+w/2,y+h+1],[x,y+h],[x-1,y+h/2]];
function dots(k,x,y,w,h,color,{gap=13,r=5,from=0,to=1,clip}={}){k.layer({clip:clip??[x,y,w,h]},()=>{for(let j=0;j*gap*.87<=h;j++){const v=k.mix(from,to,j*gap*.87/h);if(v>.06)for(let i=0;i*gap<=w+gap;i++)k.circle(x+i*gap+(j%2)*gap/2,y+j*gap*.87,r*v,color)}})}
function hose(k,a,b,bend){const pts=[a,[(a[0]+b[0])/2+bend[0],(a[1]+b[1])/2+bend[1]],b];for(const [w,c] of [[21,INK],[11,DEEP]]){path(k,pts,{closed:false,wob:1});k.ink(null,{stroke:c,width:w})}}
function glove(k,x,y,rot,pose='open',flip=1){k.layer({x,y,rot,sx:flip},()=>{const f=pose==='fist'?[]:[[-17,-30,-22],[0,-37,0],[17,-30,22]];
  for(const [a,b,r] of f)k.layer({x:a,y:b,rot:r},()=>k.rr(-9,-15,18,36,9,MILK,{stroke:INK,width:5}));k.layer({x:26,y:-4,rot:58},()=>k.rr(-8,-20,16,32,8,MILK,{stroke:INK,width:5}));
  k.ellipse(0,0,25,23,MILK,{stroke:INK,width:5});if(f.length)k.ellipse(0,-9,19,14,MILK);k.rr(-19,17,38,13,6,ROSE,{stroke:INK,width:5})})}
function phil(k,x,y,s,{mouth=0,look=[0,0],blink=0,L=[-150,-250,-20],R=[150,-150,20],poseL='open',poseR='open',name='PHIL',lean=0,squash=0,files=3,dizzy=0,spoon,brow=0,milk=0,step=0}={}){
  k.layer({x,y,scale:s,rot:lean,sx:1+squash*.12,sy:1-squash*.14},()=>{
    for(const q of [-1,1]){const lift=Math.max(0,q*step)*26;hose(k,[q*44,-62],[q*52,-16-lift],[q*10,0]);shape(k,[[q*30,-28-lift],[q*62,-34-lift],[q*104,-16-lift],[q*98,2-lift],[q*30,2-lift]],ORANGE,{seed:q+5,w:6})}
    hose(k,[-88,-216],[L[0],L[1]+18],[-26,24]);
    // what is left in the top drawer
    for(let i=0;i<files;i++)k.layer({x:-48+i*46,y:-366,rot:-9+i*9+4*Math.sin(k.t*6+i)},()=>{shape(k,box4(-34,-50,68,64),[GOLD,CREAM,ROSE][i%3],{seed:i,w:5});k.rr(-28,-66,32,18,5,[GOLD,CREAM,ROSE][i%3],{stroke:INK,width:5})});
    shape(k,[[92,-366],[122,-346],[122,-78],[92,-62]],DEEP,{smooth:false,seed:4});
    shape(k,box4(-94,-364,188,302),TURQ,{smooth:false,seed:1});dots(k,-90,-190,180,124,DEEP,{gap:12,r:4.6,from:0,to:1});k.rect(-94,-364,192,14,'#8be0d6');path(k,box4(-94,-364,188,302),{smooth:false,seed:1});k.ink(null,{stroke:INK,width:7});
    // eyes: two big pies
    for(const q of [-1,1]){const ex=q*36,ey=-300;k.ellipse(ex,ey,32,42,MILK,{stroke:INK,width:6});if(blink>.5){k.ellipse(ex,ey,30,40,'#8be0d6',{stroke:INK,width:6});k.line([[ex-26,ey+8],[ex+26,ey+8]],INK,6)}
      else{const px=ex+look[0]*13+(dizzy?q*-11*dizzy:0),py=ey+look[1]*18;k.ellipse(px,py,14,21,INK);k.poly([[px,py],[px+20,py-18],[px+22,py+1]],MILK);k.circle(px-4,py+9,3.5,MILK)}
      k.line([[ex-22,-354-brow*14-(q>0?brow*8:0)],[ex+22,-354-brow*14+(q<0?-brow*2:0)]],INK,8)}
    // the mouth drawer
    const m=mouth*42;if(m>1){k.rr(-74,-240,148,46+m,10,INK);k.ellipse(0,-198+m*.72,44,16,ROSE);for(let i=0;i<5;i++)k.rr(-62+i*26,-236,20,16,4,MILK)}
    shape(k,box4(-80,-238+m,160,50),'#4cc9bf',{smooth:false,seed:2,w:6});k.rr(-26,-222+m,52,16,8,GOLD,{stroke:INK,width:5});for(const q of [-1,1])k.ellipse(q*68,-250,15,10,ROSE,{alpha:.95});
    shape(k,box4(-80,-178+m*.35,160,48),'#4cc9bf',{smooth:false,seed:6,w:6});k.rr(-58,-170+m*.35,116,33,4,CREAM,{stroke:INK,width:5});k.text(name,0,-144+m*.35,{...HAND,size:27,max:104,quiet:true});
    shape(k,box4(-80,-122+m*.2,160,42),'#4cc9bf',{smooth:false,seed:7,w:6});k.rr(-26,-110+m*.2,52,14,7,GOLD,{stroke:INK,width:5});
    if(milk){k.ellipse(-24,-232+m,22,9,MILK,{stroke:INK,width:4});k.ellipse(18,-228+m,15,8,MILK,{stroke:INK,width:4});k.ellipse(-28,-216+m,7,13,MILK,{stroke:INK,width:4})}
    hose(k,[92,-216],[R[0],R[1]+18],[26,24]);if(spoon)spoon(k,R);glove(k,...L,poseL,-1);glove(k,...R,poseR);
  });
}
return {phil};
})();

// copied from lib/commercials/ads/nobody.mjs
export const lonely=(()=>{
function bag(k,x,y,s){const w=Math.sin(k.t*3.1),c=k.ctx;k.layer({x:x+w*5,y:y+Math.cos(k.t*2.3)*4,rot:w*14,scale:s},()=>{
  k.ellipse(8,12,26,20,'#00000040');c.beginPath();c.moveTo(-20,-12);c.bezierCurveTo(-30,4,-26,24+w*3,-6,24);c.bezierCurveTo(14,28,30,16,24,-4);c.bezierCurveTo(22,-14,18,-15,14,-12);c.lineTo(12,-27);c.bezierCurveTo(8,-34,3,-28,4,-13);c.lineTo(-6,-14);c.bezierCurveTo(-6,-30,-14,-34,-16,-26);c.closePath();k.ink(k.lin(-24,-20,24,24,'#ffffff','#c9d3f2'),{stroke:'#8c98c8',width:1.8});
  k.line([[-14,-4],[-8,8],[-13,18]],'#a9b4da',1.6);k.line([[6,-4],[2,10],[10,18]],'#a9b4da',1.6)})}
return {bag};
})();

// copied from lib/commercials/ads/please-cover.mjs
export const cover=(()=>{
const N={ink:'#0f1d3a',deep:'#182b52',mid:'#24406f',soft:'#3f6096',pale:'#9fb4cc',cream:'#fbf3e2',sand:'#eedcbd',red:'#dd4335'};
function eye(k,x,y,r,at,[tx,ty],shut=99){
  const open=Math.max(0,k.p(at,at+.22,'back')*(1-k.p(shut,shut+.2))),look=k.p(at+.24,at+.5,'back'),a=Math.atan2(ty-y,tx-x);
  k.circle(x,y,r*1.35,N.cream);k.circle(x,y,r*1.08,N.ink);
  if(open<=.02)return k.line([[x-r*.55,y],[x+r*.55,y]],N.soft,Math.max(2,r*.16));
  k.ellipse(x+Math.cos(a)*r*.42*look,y+Math.sin(a)*r*.42*look,r*.56,r*.56*Math.min(1.1,open),look>.5?N.red:N.sand);
  k.circle(x+Math.cos(a)*r*.42*look-r*.17,y+Math.sin(a)*r*.42*look-r*.17,r*.13,N.cream);
}
return {eye};
})();

// copied from lib/commercials/ads/wingbot.mjs
export const wing=(()=>{
const C={wine:'#4a1230',deep:'#6d1a41',rasp:'#b8285a',pink:'#e8628a',blush:'#f7a08f',peach:'#ffc79f',cream:'#fff2e3',gold:'#ffb454',amber:'#e98a3c',teal:'#2f8f8d'};
function bowTie(k,x,y,s){k.layer({x,y:y-289*s,scale:s},()=>{k.poly([[0,0],[-34,-17],[-34,17]],C.rasp);k.poly([[0,0],[34,-17],[34,17]],C.rasp);k.rr(-9,-9,18,18,5,C.deep)})}
function veilBack(k,x,y,s){k.ctx.save();k.ctx.translate(x,y);k.ctx.scale(s,s);k.ctx.beginPath();k.ctx.moveTo(-38,-378);k.ctx.bezierCurveTo(-90,-300,-120+k.wave(.5)*8,-150,-128+k.wave(.5)*12,-20);k.ctx.lineTo(128+k.wave(.5,.2)*12,-20);k.ctx.bezierCurveTo(120,-150,90,-300,38,-378);k.ctx.closePath();k.ink('#fff8f0',{alpha:.82});for(const d of [-70,-36,36,70])k.line([[d*.45,-350],[d*1.4,-24]],'#f3cdbd',2.5);k.ctx.restore()}
function flowers(k,x,y,s){k.layer({x,y:y-372*s,scale:s},()=>{for(let i=0;i<5;i++){const a=(i-2)*19,b=Math.abs(i-2)*6;k.circle(a,b,12,i%2?C.cream:C.pink);k.circle(a,b,4.5,C.gold)}})}
return {bowTie,veilBack,flowers};
})();

// copied from lib/commercials/ads/stand-in.mjs
export const standIn=(()=>{
const CREAM='#f8f3e8',SAND='#ebe1cd',TEAL='#12897f',DEEP='#0c4a4c',MINT='#bfe3da',CORAL='#ff6b57',PEACH='#ffd0c2',W='#ffffff';
function tie(k,s,color=CORAL){                                     // in actor units, hung at the collar
  k.layer({y:-292*s,scale:s,rot:k.wave(.5)*2},()=>{k.poly([[-13,8],[13,8],[21,68],[0,90],[-21,68]],color);k.poly([[0,8],[13,8],[21,68],[0,90]],'#00000018');k.line([[-14,36],[15,24]],'#ffffffa0',5);k.line([[-17,56],[18,42]],'#ffffffa0',5);k.poly([[-14,-9],[14,-9],[9,11],[-9,11]],color);k.poly([[-9,11],[9,11],[8,7],[-8,7]],'#00000030')});
}
return {tie};
})();

// copied from lib/originals/films/goose-noir.mjs
export const gooseNoir=(()=>{
const goose=S2.gooseSwim();
const INK='#14171c',ORANGE='#f08a2c',CREAM='#f4efe0',PINK='#e59a8f',MUSTARD='#e8b820';
function hat(k,x,y,s,tilt=-6){k.layer({x:x+2*s,y:y-375*s,scale:s*.74,rot:tilt},()=>{
  k.ellipse(0,0,54,11,'#2b2e35',{stroke:INK,width:3});
  k.ctx.beginPath();k.ctx.moveTo(-31,0);k.ctx.bezierCurveTo(-32,-44,-18,-42,0,-33);k.ctx.bezierCurveTo(18,-42,32,-44,31,0);k.ctx.closePath();k.ink('#3a3e47',{stroke:INK,width:3});
  k.rect(-31,-12,62,10,'#15171c');
})}
function bird(k,x,y,s,{honk=0,fedora=false,flip=false}={}){k.layer({x,y,sx:flip?-s:s,sy:s},()=>{
  if(honk){k.poly([[232,-164],[292,-138+honk*18],[282,-130+honk*22],[230,-148]],ORANGE,{stroke:INK,width:3});k.poly([[236,-164],[284,-160],[282,-142+honk*14]],'#3a1410')}
  k.art(goose,0,0);
  if(fedora)k.layer({x:196,y:-206,rot:-12},()=>{k.ellipse(0,0,56,11,'#2b2e35',{stroke:INK,width:3});k.rr(-30,-38,60,38,12,'#3a3e47',{stroke:INK,width:3});k.rect(-30,-13,60,10,'#15171c')});
})}
return {hat,bird};
})();

// copied from lib/originals/films/wild-baggage.mjs
export const wild=(()=>{
let doc;const mop=()=>doc??=SS.mopBucket();
function bucket(k,x,y,s,{rot=0,eyes=true,chomp=0,flip=false}={}){
  k.ellipse(x,y+3,70*s,10*s,'#0006');
  k.layer({x,y,rot,sx:flip?-s:s,sy:s},()=>{k.art(mop(),0,0);
    if(eyes)for(const e of [-27,27]){k.ellipse(e,-84-chomp*6,15,12,'#fff6a0',{stroke:'#1b2229',width:3});k.circle(e+4,-82-chomp*6,6,'#1b2229');k.line([[e-e*.75,-110],[e+e*.6,-99]],'#1b2229',7)}
    for(let i=0;i<7;i++)k.poly([[-52+i*15,-64],[-44+i*15,-48+chomp*16],[-37+i*15,-64]],'#fffaf0',{stroke:'#1b2229',width:2});
  });
}
return {bucket};
})();
