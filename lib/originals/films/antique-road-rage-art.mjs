// Art for ANTIQUE ROAD RAGE: an ugly goose lamp, mobility scooters, a village hall and both sets of broadcast graphics.
import {TAU,clamp,mix,rnd} from '../cine.mjs';

export const INK='#241a1c',CREAM='#fbf1da',TEAL='#1f6f6a',ROSE='#c4546a',GOLD='#d9a63f',RALLY='#ffd400',RED='#e3342f',NAVY='#121a2e';

function shape(k,path,fill,o){const c=k.ctx;c.beginPath();path(c);k.ink(fill,o)}

// The heirloom: a squint-eyed ceramic goose wearing its own lampshade. Origin bottom centre, about 230 wide and 360 tall.
export function gooseLamp(k,x,y,s=1,{lit=1,wink=0,rot=0,flip=false}={}){k.layer({x,y,rot,sx:flip?-s:s,sy:s},()=>{
  if(lit)k.circle(20,-270,210,k.rad(20,-270,210,'#fff0a8cc','#fff0a800'),{alpha:lit});
  shape(k,c=>{c.moveTo(60,-18);c.bezierCurveTo(150,-6,150,26,190,4)},null,{stroke:'#4a3a32',width:6});
  k.ellipse(0,-20,106,24,'#6d4a86',{stroke:INK,width:5});k.ellipse(0,-30,86,17,'#8b63a6',{stroke:INK,width:4});
  shape(k,c=>{c.moveTo(-70,-40);c.bezierCurveTo(-150,-70,-120,-150,-84,-150);c.lineTo(-120,-190);c.bezierCurveTo(-60,-190,-30,-160,0,-150);c.bezierCurveTo(30,-160,36,-190,16,-225);c.lineTo(62,-236);c.bezierCurveTo(96,-190,84,-150,88,-130);c.bezierCurveTo(128,-90,90,-30,30,-32);c.closePath()},k.lin(-100,-200,90,-30,'#f4f0cf','#cfd59a','#a9a15c'),{stroke:INK,width:5});
  shape(k,c=>{c.moveTo(-66,-112);c.bezierCurveTo(-20,-140,30,-122,44,-82);c.bezierCurveTo(6,-70,-34,-70,-66,-112)},'#9fbf9a',{stroke:'#5d7a54',width:4});
  for(const [a,b,r] of [[-58,-62,19],[52,-92,15],[8,-48,12]]){for(let i=0;i<5;i++)k.circle(a+Math.cos(i*TAU/5)*r*.6,b+Math.sin(i*TAU/5)*r*.6,r*.55,'#e2708d');k.circle(a,b,r*.45,'#8d2f55');k.ellipse(a+r,b+r*.7,r*.7,r*.3,'#4f8a46')}
  for(const [a,b,h] of [[-96,-112,34],[70,-112,46],[30,-175,28]])shape(k,c=>{c.moveTo(a-9,b);c.quadraticCurveTo(a-3,b+h,a,b+h);c.arc(a,b+h-4,7,Math.PI/2,0,true);c.quadraticCurveTo(a+4,b+8,a+10,b)},'#7d6a2c',{alpha:.75});
  k.ellipse(38,-258,56,48,'#f1edc8',{stroke:INK,width:5});
  shape(k,c=>{c.moveTo(74,-262);c.lineTo(156,-246);c.quadraticCurveTo(166,-228,142,-226);c.lineTo(78,-232);c.closePath()},'#f08a2c',{stroke:INK,width:5});
  shape(k,c=>{c.moveTo(78,-230);c.lineTo(134,-206);c.lineTo(76,-214);c.closePath()},'#c8611c',{stroke:INK,width:4});
  k.ellipse(94,-240,12,16,'#e9dfae',{stroke:'#8f8252',width:3});
  k.circle(22,-268,22,'#fff',{stroke:INK,width:4});k.circle(31,-264,9,INK);
  if(wink)k.line([[52,-268],[62,-260],[76,-268]],INK,5);else{k.circle(65,-268,15,'#fff',{stroke:INK,width:4});k.circle(59,-271,7,INK)}
  k.line([[6,-294],[36,-288]],INK,6);k.line([[54,-292],[76,-302]],INK,6);
  k.ellipse(56,-238,13,8,'#e86a7a',{alpha:.6});
  k.layer({x:22,y:-304,rot:-12},()=>{
    k.poly([[-56,-78],[52,-78],[92,6],[-96,6]],k.lin(0,-78,0,6,'#d9a321','#b8741c'),{stroke:INK,width:5});
    for(let i=-3;i<=3;i++)k.line([[i*14,-76],[i*25,4]],'#8a4f14',3);
    for(let i=0;i<13;i++){const a=-92+i*15;k.line([[a,8],[a+Math.sin(k.t*3+i)*3,28]],'#7a2e62',5);k.circle(a+Math.sin(k.t*3+i)*3,31,5,'#7a2e62')}
    k.circle(-2,-86,10,'#7a2e62',{stroke:INK,width:3});
  });
})}

function wheel(k,x,y,r,spin){k.circle(x,y,r,'#22232b',{stroke:INK,width:4});k.circle(x,y,r*.52,'#c9ced8',{stroke:INK,width:3});for(let i=0;i<5;i++){const a=spin+i*TAU/5;k.line([[x,y],[x+Math.cos(a)*r*.5,y+Math.sin(a)*r*.5]],'#6d7380',4)}k.circle(x,y,r*.12,INK)}
// A rider from the waist up, sat so that the belt line lands on y.
function seated(k,who,x,y,s,emotion,motion){const c=k.ctx;c.save();c.beginPath();c.rect(x-300,y-600,600,600);c.clip();k.actor(who,x,y+HIP*s,s,{motion,emotion,shadow:false,gaze:'camera'});c.restore()}
const HIP=186,TROUSERS={m:'#b09064',k:'#565b66',a:'#6f6258'};
function seatedLegs(k,who,j){const leg=(dx,dy)=>{const p=[[-76+dx,-112+dy+j],[-4+dx,-116+dy+j],[18+dx,-66+j]];k.line(p,INK,32);k.line(p,TROUSERS[who],25);k.ellipse(30+dx,-64+j,24,11,'#4a3328',{stroke:INK,width:3})};leg(20,-4);leg(0,4)}
// A mobility scooter facing right with its rider perched on it. Origin is the ground under the middle, about 340 wide.
export function scooter(k,who,x,y,s=1,{color='#c8322c',number='7',emotion='confident',flip=false,rot=0,spin=k.t*9,lamp=false,bob=1}={}){k.layer({x,y,rot,sx:flip?-s:s,sy:s},()=>{
  const j=Math.sin(k.t*23+(number==='7'?0:2))*2.2*bob;
  k.ellipse(0,0,185,16,'#00000040');
  k.layer({y:j},()=>{
    k.rr(-132,-182,30,126,14,'#2e3038',{stroke:INK,width:4});k.rr(-150,-196,66,30,13,'#454853',{stroke:INK,width:4});
    k.line([[-146,-170],[-146,-330]],'#8d93a0',4);k.poly([[-146,-330],[-214,-314+Math.sin(k.t*14)*6],[-146,-296]],color,{stroke:INK,width:3});
  });
  if(who)seated(k,who,-76,-104+j,1,emotion,'haul');
  k.layer({y:j},()=>{
    k.rr(-122,-106,88,20,9,'#454853',{stroke:INK,width:4});
    shape(k,c=>{c.moveTo(-166,-44);c.quadraticCurveTo(-166,-104,-112,-104);c.lineTo(-62,-100);c.lineTo(-34,-62);c.lineTo(62,-62);c.lineTo(82,-126);c.quadraticCurveTo(150,-128,172,-62);c.lineTo(172,-34);c.lineTo(-166,-34);c.closePath()},k.lin(0,-128,0,-34,color,color),{stroke:INK,width:5});
    k.line([[-150,-56],[154,-56]],'#ffffffaa',7);
    k.circle(-116,-73,23,CREAM,{stroke:INK,width:3});k.layer({x:-116,y:-63,sx:flip?-1:1},()=>k.text(number,0,0,{size:28,font:'Anton',weight:400,fill:INK,small:true,quiet:true}));
    k.line([[112,-118],[82,-212]],'#3a3d47',17);k.line([[52,-222],[104,-206]],INK,13);k.circle(52,-222,10,'#17181e');
    k.rr(118,-196,62,46,6,'#b98a52',{stroke:INK,width:4});for(let i=1;i<4;i++)k.line([[118+i*15.5,-194],[118+i*15.5,-152]],'#7d5a30',3);
    k.circle(160,-96,13,'#ffe98a',{stroke:INK,width:3});
    if(who)seatedLegs(k,who,0);
  });
  if(lamp)gooseLamp(k,150,-168+j,.34,{lit:.6});
  wheel(k,-112,-32,34,spin);wheel(k,118,-32,34,spin);
})}

// Head-on view of a scooter and rider. Origin is the ground, about 260 wide.
export function scooterHead(k,who,x,y,s=1,{color='#c8322c',number='7',emotion='confident',lean=0,lamp=false}={}){k.layer({x,y,scale:s,rot:lean},()=>{
  const j=Math.sin(k.t*25+x)*2.5;
  k.ellipse(0,0,150,20,'#00000045');
  for(const side of [-1,1])k.rr(side*108-22,-70,44,70,18,'#22232b',{stroke:INK,width:4});
  if(who)seated(k,who,0,-150+j,1.05,emotion,'hold-low');
  k.layer({y:j},()=>{
    shape(k,c=>{c.moveTo(-108,-38);c.quadraticCurveTo(-96,-170,0,-172);c.quadraticCurveTo(96,-170,108,-38);c.closePath()},color,{stroke:INK,width:5});
    k.circle(0,-132,19,'#ffe98a',{stroke:INK,width:4});k.circle(0,-78,30,CREAM,{stroke:INK,width:4});k.text(number,0,-65,{size:36,font:'Anton',weight:400,fill:INK,small:true,quiet:true});
    k.line([[-112,-222],[-40,-200],[40,-200],[112,-222]],'#3a3d47',13);for(const side of [-1,1])k.circle(side*112,-222,13,'#17181e');
    if(lamp){k.rr(30,-192,86,56,8,'#b98a52',{stroke:INK,width:4});gooseLamp(k,72,-162,.33,{lit:.6})}
  });
  wheel(k,0,-30,32,k.t*9);
})}

// Bunting swag from x1 to x2.
export function bunting(k,x1,x2,y,{sag=50,n=14}={}){const at=u=>[mix(x1,x2,u),y+Math.sin(u*Math.PI)*sag];k.line(Array.from({length:21},(_,i)=>at(i/20)),'#5a4a44',3);
  for(let i=0;i<n;i++){const [a,b]=at((i+.5)/n),w=Math.abs(x2-x1)/n*.36,f=Math.sin(k.t*2.4+i)*5;k.poly([[a-w,b],[a+w,b],[a+f,b+w*2.1]],[ROSE,GOLD,TEAL,'#6f8fd0',CREAM][i%5],{stroke:INK,width:2})}}

// The village hall inside, by day. 1280 wide around x 0..1280, floor from y 470; scroll repeats it sideways.
export function hallInside(k,{scroll=0}={}){
  const span=640,off=-(((scroll%span)+span)%span);
  k.rect(-400,-300,2100,800,k.lin(0,-100,0,500,'#f3dfb4','#e7c98f'));
  for(let i=-1;i<4;i++){const x=off+i*span;
    k.rr(x+90,90,200,250,[100,100,6,6],'#bfe3f2',{stroke:'#8a5a3c',width:12});k.line([[x+190,92],[x+190,340]],'#8a5a3c',7);k.line([[x+92,210],[x+288,210]],'#8a5a3c',7);
    k.ellipse(x+160,320,90,42,'#6fa35c');
    k.rr(x+380,160,190,140,6,'#a97c50',{stroke:'#6e4a2c',width:8});for(let n=0;n<6;n++)k.rect(x+396+(n%3)*58,174+Math.floor(n/3)*62,44,50,[CREAM,'#cfe8d8','#f6d3da'][n%3],{stroke:INK,width:1.5});
    bunting(k,x,x+span,40,{sag:56,n:10});
  }
  k.rect(-400,360,2100,110,'#2f7f76');k.rect(-400,352,2100,14,CREAM);
  k.rect(-400,466,2100,460,k.lin(0,466,0,720,'#b9854f','#8a5a30'));
  for(let y=490;y<740;y+=34)k.line([[-400,y],[1700,y]],'#7a4c28',2,{alpha:.6});
  for(let i=-2;i<12;i++){const x=i*180-(((scroll%180)+180)%180);k.line([[x+90,466],[640+(x+90-640)*1.7,740]],'#7a4c28',2,{alpha:.5})}
}

// The village hall from the lane, with sky. Fills the frame.
export function hallOutside(k){
  k.bg(k.lin(0,0,0,480,'#8fcbee','#e8f5f4'));
  for(let i=0;i<4;i++){const x=((i*390+k.t*9)%1600)-160,y=80+rnd(i,4)*90;for(let n=0;n<4;n++)k.ellipse(x+n*42,y-(n%2)*18,52,30,'#ffffffd0')}
  k.ellipse(120,560,520,210,'#7fae62');k.ellipse(1180,570,560,240,'#6d9d57');
  k.rect(330,300,620,260,'#c67b5a',{stroke:INK,width:5});
  for(let y=322;y<556;y+=24)for(let x=334+((y/24)%2)*22;x<930;x+=46)k.rect(x,y,40,18,'#b56c4d',{alpha:.6});
  k.poly([[290,310],[640,130],[990,310]],'#5b4656',{stroke:INK,width:6});k.circle(640,250,34,CREAM,{stroke:INK,width:5});k.line([[640,250],[640,228]],INK,5);k.line([[640,250],[658,258]],INK,5);
  k.rr(568,410,144,150,[72,72,0,0],'#2f7f76',{stroke:INK,width:6});k.line([[640,414],[640,558]],INK,4);
  for(const x of [380,470,760,850])k.rr(x,380,56,104,[28,28,4,4],'#cfeaf4',{stroke:CREAM,width:8});
  k.rr(486,324,308,50,8,CREAM,{stroke:INK,width:4});k.text('VILLAGE HALL',640,361,{size:36,font:'Cardo',fill:INK,small:true,quiet:true});
  bunting(k,180,640,246,{sag:46,n:11});bunting(k,640,1100,246,{sag:46,n:11});
  k.rect(-80,556,1440,250,'#8db56b');k.poly([[590,560],[690,560],[880,800],[400,800]],'#d8c9a6');
  for(let i=0;i<40;i++){const x=rnd(i,5)*1280,y=575+rnd(i,6)*130;if(x<440||x>840)k.circle(x,y,6,[ROSE,CREAM,GOLD][i%3])}
}

// Trestle table with a cloth; origin at the middle of the table top, legs reach down h.
export function trestle(k,x,y,w=520,{cloth=CREAM,trim=ROSE,h=260}={}){
  k.rect(x-w/2,y,w,h,k.lin(0,y,0,y+h,cloth,'#d9c9a8'),{stroke:INK,width:4});
  for(let i=1;i<8;i++)k.line([[x-w/2+i*w/8,y+22],[x-w/2+i*w/8+Math.sin(i*3)*10,y+h]],'#bba880',3,{alpha:.7});
  k.rect(x-w/2-14,y-16,w+28,30,trim,{stroke:INK,width:4});for(let i=0;i<w/40;i++)k.circle(x-w/2+20+i*40,y+22,9,trim);
}
export function cake(k,x,y,s=1,color='#f3a6bd'){k.layer({x,y,scale:s},()=>{k.ellipse(0,0,66,12,'#e9eef4',{stroke:INK,width:3});k.rr(-48,-52,96,50,8,'#d99a55',{stroke:INK,width:3});k.rect(-48,-34,96,9,'#b23a48');k.rr(-50,-66,100,24,12,color,{stroke:INK,width:3});k.circle(0,-72,10,RED,{stroke:INK,width:3})})}
export function cup(k,x,y,s=1,rot=0){k.layer({x,y,scale:s,rot},()=>{k.ellipse(0,0,34,7,'#e9eef4',{stroke:INK,width:3});k.rr(-20,-32,40,32,[4,4,16,16],'#ffffff',{stroke:INK,width:3});k.arc(22,-18,9,10,170,{stroke:INK,width:4});k.line([[-18,-22],[18,-22]],TEAL,5)})}
// Tea trolley with an urn; origin on the floor, about 280 wide and 300 tall.
export function teaTrolley(k,x,y,s=1){k.layer({x,y,scale:s},()=>{
  k.ellipse(0,0,160,16,'#00000040');for(const a of [-120,120]){k.line([[a,-22],[a,-190]],'#aab2c0',10);wheel(k,a,-20,20,0)}
  for(const b of [-70,-185])k.rr(-140,b,280,20,8,'#d8dde6',{stroke:INK,width:4});
  k.rr(-96,-300,90,112,14,'#b9c2d0',{stroke:INK,width:5});k.ellipse(-51,-300,46,11,'#8e98a8',{stroke:INK,width:4});k.circle(-51,-316,9,INK);k.line([[-6,-222],[14,-222],[14,-208]],INK,8);
  for(const a of [36,100])cup(k,a,-186);for(const a of [-80,0,80])cup(k,a,-72,.9);
})}

// A daytime-television lower third. u is 0..1 of its entrance.
export function lowerThird(k,title,sub,u,{y=548}={}){if(u<=0)return;const w=Math.max(k.measure(title,{size:36,font:'Cardo'}),k.measure(sub,{size:22,font:'Lora',weight:400}))+80;
  k.layer({x:54-(1-u)*(w+80),y},()=>{k.rr(0,-48,w,88,[4,44,44,4],CREAM,{stroke:TEAL,width:5});k.rect(0,-48,14,88,ROSE);k.text(title,34,-7,{size:36,font:'Cardo',fill:INK,align:'left'});k.text(sub,34,26,{size:22,font:'Lora',weight:400,italic:true,fill:TEAL,align:'left'})})}

// Rally broadcast furniture: live tag, lap clock, speed dial and the running order.
export function rallyHud(k,{lap='LAP 1',clock=0,speed=4,lead='MATTHEW'}={}){
  const slab=(x,y,w,h,fill)=>k.poly([[x+14,y],[x+w,y],[x+w-14,y+h],[x,y+h]],fill,{stroke:'#ffffff30',width:2});
  slab(30,52,250,42,RED);k.text('LIVE  RALLY',154,82,{size:28,font:'Anton',weight:400,fill:'#fff'});
  slab(30,100,250,62,NAVY);k.text(lap,52,128,{size:22,font:'Anton',weight:400,fill:RALLY,align:'left'});
  const m=Math.floor(clock/60),sec=(clock%60).toFixed(2).padStart(5,'0');k.text(`${m}:${sec}`,256,152,{size:32,font:'DejaVu Sans Mono',fill:'#fff',align:'right',small:true,quiet:true});
  const trail=lead==='MATTHEW'?'KYLE':'MATTHEW';
  [lead,trail].forEach((n,i)=>{slab(1010,52+i*46,240,40,i?NAVY:'#2b3a66');k.rect(1026,58+i*46,28,28,n==='KYLE'?'#2f7fd8':'#c8322c');k.text(String(i+1),1040,80+i*46,{size:22,font:'Anton',weight:400,fill:'#fff',small:true,quiet:true});k.text(n,1070,81+i*46,{size:25,font:'Anton',weight:400,fill:'#fff',align:'left'})});
  const cx=1150,cy=520,u=clamp(speed/8);
  k.circle(cx,cy,84,'#121a2ee8',{stroke:'#fff',width:4});k.arc(cx,cy,68,-135,135,{stroke:'#ffffff30',width:12});k.arc(cx,cy,68,-135,-135+270*u,{stroke:RALLY,width:12});
  k.text(speed.toFixed(1),cx,cy+12,{size:44,font:'Anton',weight:400,fill:'#fff',small:true,quiet:true});k.text('MPH',cx,cy+46,{size:20,weight:800,fill:RALLY});
}

export function banner(k,text,x,y,{size=54,fill=RALLY,ink=NAVY,rot=-3,u=1}={}){if(u<=0)return;const w=k.measure(text,{size,font:'Anton',weight:400})+70;
  k.layer({x:x+(1-u)*900,y,rot},()=>{k.poly([[-w/2+20,-size*.82],[w/2+20,-size*.82],[w/2-20,size*.42],[-w/2-20,size*.42]],fill,{stroke:INK,width:4});k.text(text,0,size*.12,{size,font:'Anton',weight:400,fill:ink})})}

export function chequer(k,x,y,cols,rows,s){for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)k.rect(x+i*s,y+j*s,s,s,(i+j)%2?'#fff':'#111')}

export function speedStreaks(k,{alpha=.6,color='#fff',n=26,speed=2400,y0=60,y1=600}={}){for(let i=0;i<n;i++){const x=1500-((k.t*speed*(.6+rnd(i,1))+rnd(i,2)*1700)%1800),y=mix(y0,y1,rnd(i,3));k.line([[x,y],[x+90+rnd(i,4)*180,y]],color,2+rnd(i,5)*3,{alpha})}}
