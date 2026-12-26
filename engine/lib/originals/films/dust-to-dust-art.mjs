// Reusable art from DUST TO DUST: a robot vacuum, its sensor HUD, a perspective floor and dust.
import {rnd,TAU,clamp,mix} from '../cine.mjs';

// Low front view of a robot vacuum, origin = floor under its centre, 330 x 140 at scale 1. opts: led colour, roll (brush spin), squash, turret.
export function robotVacuum(k,x,y,{scale=1,led='#4fd8ff',squash=0,turret=true,glow=1,rot=0}={}){
  k.layer({x,y,sx:scale*(1+squash*.12),sy:scale*(1-squash*.16),rot},()=>{
    const c=k.ctx;
    k.ellipse(0,0,182,20,'#00000066');
    for(const d of [-1,1]){k.layer({x:d*138,y:-6},()=>{for(let i=0;i<9;i++){const a=k.t*13*d+i*TAU/9;k.line([[0,0],[Math.cos(a)*48,Math.sin(a)*11]],'#c9b37a',3)}k.circle(0,0,7,'#333a40')})}
    c.beginPath();c.moveTo(-165,-70);c.lineTo(-165,-32);c.ellipse(0,-32,165,30,0,Math.PI,0,true);c.lineTo(165,-70);c.closePath();k.ink(k.lin(-165,0,165,0,'#171b20','#4a545d','#2a3138','#121519'),{stroke:'#07090b',width:5});
    k.ellipse(0,-70,165,46,k.lin(0,-116,0,-24,'#8d9aa5','#39424a'),{stroke:'#07090b',width:5});
    k.ellipse(0,-74,118,30,null,{stroke:'#c4ced6',width:3,alpha:.5});
    if(turret){k.rr(-42,-126,84,42,14,'#22282e',{stroke:'#07090b',width:4});k.ellipse(0,-126,42,13,'#56626c',{stroke:'#07090b',width:4});const a=k.t*7;k.circle(Math.cos(a)*26,-108,4,led)}
    k.rr(-86,-52,172,36,18,'#080a0c',{stroke:'#6c7882',width:3});
    for(const d of [-1,1]){const ex=d*36;k.circle(ex,-34,34,k.rad(ex,-34,34,led+'aa',led+'00'),{alpha:glow});k.ellipse(ex,-34,17,10,led,{alpha:glow});k.circle(ex-5,-38,4,'#ffffff',{alpha:glow})}
  });
}
// The same robot seen from directly above, centre origin, radius r. heading in radians (0 = up).
export function vacuumTop(k,x,y,r,{heading=0,led='#ff3b30'}={}){
  k.layer({x,y,rot:heading*180/Math.PI},()=>{
    k.circle(8,12,r,'#00000055');for(const d of [-1,1])for(let i=0;i<7;i++){const a=k.t*12*d+i*TAU/7;k.line([[d*r*.72,-r*.7],[d*r*.72+Math.cos(a)*r*.45,-r*.7+Math.sin(a)*r*.45]],'#c9b37a',3)}
    k.circle(0,0,r,'#39424a',{stroke:'#07090b',width:5});k.circle(0,0,r*.7,'#545f69',{stroke:'#c4ced6',width:2});k.circle(0,r*.15,r*.28,'#20262c',{stroke:'#07090b',width:3});
    k.rr(-r*.5,-r*.93,r,r*.22,r*.1,'#080a0c');for(const d of [-1,1])k.circle(d*r*.22,-r*.82,r*.09,led);
  });
}
// Floorboards in one-point perspective from a horizon down to the bottom of the frame. scroll slides the boards toward the camera.
export function floorboards(k,{horizon=420,vx=640,scroll=0,near='#8a5a34',far='#3b2416'}={}){
  k.rect(-200,horizon,1680,720-horizon+200,k.lin(0,horizon,0,720,far,near));
  for(let i=-16;i<=16;i++)k.line([[vx+i*14,horizon],[vx+i*210,900]],'#00000055',3);
  for(let i=0;i<9;i++){const u=((i+scroll)%9)/9,y=horizon+u*u*(760-horizon);k.line([[-200,y],[1480,y]],'#00000030',1+u*3)}
  k.rect(-200,horizon-7,1680,9,'#2a1a10');
}
// Drifting motes of household dust lit from one side.
export function dust(k,{count=60,color='#ffe9c0',alpha=.5,speed=1,top=90,bottom=620}={}){
  for(let i=0;i<count;i++){const x=((rnd(i,1)*1400+k.t*speed*(8+rnd(i,2)*22))%1400)-60,y=top+rnd(i,3)*(bottom-top)+Math.sin(k.t*(.5+rnd(i,4))+i)*14;k.circle(x,y,.8+rnd(i,5)*2.6,color,{alpha:alpha*(.3+.7*rnd(i,6))})}
}
// A fluffy dust bunny with two worried eyes, origin = bottom centre.
export function dustBunny(k,x,y,s=1,{eyes=true}={}){
  k.layer({x,y,scale:s},()=>{
    for(let i=0;i<46;i++){const a=rnd(i,21)*TAU,r=rnd(i,22)*52;k.circle(Math.cos(a)*r,-42+Math.sin(a)*r*.7,9+rnd(i,23)*13,['#9a938c','#aaa39b','#857e78'][i%3],{alpha:.8})}
    for(let i=0;i<26;i++){const a=i/26*TAU;k.line([[Math.cos(a)*48,-42+Math.sin(a)*34],[Math.cos(a+.2)*84,-42+Math.sin(a+.2)*58]],'#b8b1a9',1.5,{alpha:.8})}
    if(eyes)for(const d of [-1,1]){k.circle(d*17,-52,12,'#fff');k.circle(d*17+Math.sin(k.t*2)*3,-50,5,'#15151a')}
  });
}
// A single potato crisp, centre origin.
export function crisp(k,x,y,s=1,rot=0){
  k.layer({x,y,scale:s,rot},()=>{k.poly([[-46,-8],[-28,-32],[6,-38],[40,-22],[48,8],[24,30],[-14,34],[-42,18]],k.lin(-40,-30,40,30,'#ffe08a','#d99a2b'),{stroke:'#7a4a10',width:4});k.line([[-30,6],[-4,-10],[28,-6]],'#fff2b8',5,{alpha:.8});for(let i=0;i<8;i++)k.circle(-28+rnd(i,31)*56,-22+rnd(i,32)*44,2.5,'#8a5a14')});
}
// A jar of craft glitter, origin = bottom centre.
export function glitterJar(k,x,y,s=1,{rot=0,lid=true}={}){
  k.layer({x,y,scale:s,rot},()=>{k.rr(-44,-116,88,116,16,'#bfe6f566',{stroke:'#1b2229',width:5});for(let i=0;i<60;i++)k.circle(-34+rnd(i,41)*68,-8-rnd(i,42)*76,3.5,['#ff4fa3','#ffd23f','#4fd8ff','#8aff7a'][i%4]);
    if(lid)k.rr(-36,-134,72,22,5,'#ff4fa3',{stroke:'#1b2229',width:4});k.rr(-38,-72,76,30,5,'#fff',{stroke:'#1b2229',width:3});k.text('GLITTER',0,-50,{size:18,font:'Anton',weight:400,fill:'#1b2229',quiet:true})});
}
// Glitter thrown from a point at time `at`; it lands on the floor line and stays for ever.
export function glitterBurst(k,x,y,at,{count=420,floor=600,spread=640}={}){
  const u=k.t-at;if(u<0)return;const cols=['#ff4fa3','#ffd23f','#4fd8ff','#8aff7a','#ffffff'];
  for(let i=0;i<count;i++){const vx=(rnd(i,51)-.5)*spread*1.7,vy=-120-rnd(i,52)*520,fl=floor+(rnd(i,53)-.35)*170,g=900;
    let px=x+vx*u,py=y+vy*u+.5*g*u*u;const tl=(-vy+Math.sqrt(vy*vy+2*g*Math.max(1,fl-y)))/g;if(u>tl){px=x+vx*tl;py=fl}
    const tw=.5+.5*Math.sin(k.t*5+i);k.rect(px,py,3+rnd(i,54)*6,3+tw*4,cols[i%5],{alpha:.95})}
}
// Robot sensor overlay: green-amber scan lines, corner brackets and a status line. opts: color, status, mode.
export function sensorHud(k,{color='#ffb54a',status='PEBBLE 3',mode='PATROL',top=104,bottom=610}={}){
  for(let y=top;y<bottom;y+=5)k.rect(0,y,1280,1.4,'#000',{alpha:.18});
  for(const [x,y,dx,dy] of [[40,top+12,1,1],[1240,top+12,-1,1],[40,bottom-12,1,-1],[1240,bottom-12,-1,-1]])k.line([[x,y+dy*46],[x,y],[x+dx*46,y]],color,5);
  const o={size:24,font:'DejaVu Sans Mono',fill:color,quiet:true};
  k.text(status,64,top+48,{...o,align:'left'});k.text(mode,1216,top+48,{...o,align:'right'});
  const sweep=top+((k.t*190)%(bottom-top));k.rect(0,sweep,1280,3,color,{alpha:.35});
}
// A targeting box with a label that snaps onto something from a given time.
export function lockOn(k,x,y,w,h,label,at,{color='#ffb54a',sub}={}){
  if(k.t<at)return;const u=clamp((k.t-at)/.25),s=mix(1.9,1,1-(1-u)**3);
  k.layer({x,y,scale:s,alpha:u},()=>{for(const [dx,dy] of [[-1,-1],[1,-1],[-1,1],[1,1]])k.line([[dx*w/2,dy*h/2-dy*24],[dx*w/2,dy*h/2],[dx*w/2-dx*24,dy*h/2]],color,4);
    const tw=k.measure(label,{size:24,font:'DejaVu Sans Mono'})+20;k.rect(-w/2,-h/2-38,tw,30,color);k.text(label,-w/2+10,-h/2-16,{size:24,font:'DejaVu Sans Mono',fill:'#111',align:'left',quiet:true});
    if(sub)k.text(sub,-w/2,h/2+28,{size:20,font:'DejaVu Sans Mono',fill:color,align:'left',quiet:true,stroke:'#000',width:4})});
}
