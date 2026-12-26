// Reusable art for NOBODY CHEW: a red-lit submarine, an egg sandwich, and ways of seeing noise.
import {W,H,TAU,clamp,mix,rnd} from '../cine.mjs';

// Egg-and-cress triangle sandwich, origin at its centre; bites 0..3 chews the right corner away.
export function eggSandwich(k,x,y,s=1,{bites=0,rot=0}={}){
  k.layer({x,y,scale:s,rot},()=>{
    const c=k.ctx;c.save();
    if(bites>0){c.beginPath();c.rect(-300,-300,600,600);for(let i=0;i<Math.ceil(bites)*2;i++){const bx=104-i*19,by=62-(i%2)*44;c.moveTo(bx+30,by);c.arc(bx,by,30,0,TAU,true)}c.clip('evenodd')}
    const tri=(dy,fill)=>k.poly([[-100,50+dy],[100,50+dy],[-6,-72+dy]],fill,{stroke:'#4a2c12',width:5});
    tri(24,'#d9a760');tri(17,'#fff1cf');
    for(let i=0;i<9;i++){const px=-82+i*20.5;k.ellipse(px,56+(i%2)*6,15,10,'#fffdf2',{stroke:'#8a7a55',width:2});k.circle(px+3,58+(i%3)*4,6,'#ffc21f');k.circle(px-8,49,4,'#5fae3c')}
    tri(0,'#f8e3ae');
    k.poly([[-78,39],[77,39],[-5,-55]],'#fff0c8');
    for(let i=0;i<14;i++)k.circle(-45+rnd(i,3)*80,-8+rnd(i,4)*40,2.5,'#e6c88a');
    c.restore();
  });
}
// Crinkled wax paper; open 0..1 peels the flaps away.
export function waxPaper(k,x,y,s=1,open=0){
  k.layer({x,y,scale:s},()=>{for(const d of [-1,1]){k.layer({x:d*open*80,y:open*26,rot:d*open*34},()=>{
    k.poly([[0,-92],[d*62,-44],[d*124,40],[d*108,96],[0,104]],'#e9e4d6ee',{stroke:'#8f897a',width:3});
    k.line([[d*8,-70],[d*56,0],[d*30,52],[d*92,82]],'#b9b2a0',3);k.line([[d*50,-30],[d*96,46]],'#fff',3)})}});
}
// Beads of sweat running down a face whose centre is x,y; s is the actor scale.
export function sweat(k,x,y,s,{n=5,seed=1,speed=.45}={}){
  for(let i=0;i<n;i++){const u=(k.t*speed*(.7+rnd(i,seed))+rnd(i,seed+1))%1,dx=(i%2?1:-1)*(14+rnd(i,seed+2)*17)*s,yy=y-30*s+u*u*62*s;
    k.layer({x:x+dx,y:yy,scale:s*(.55+rnd(i,seed+3)*.3),alpha:clamp((1-u)*3)},()=>{const c=k.ctx;c.beginPath();c.moveTo(0,-11);c.quadraticCurveTo(8,2,0,6);c.quadraticCurveTo(-8,2,0,-11);k.ink('#cfefffdd',{stroke:'#4a86a8',width:1.4});k.circle(-2,0,1.6,'#fff')})}
}
// Emergency red over the whole picture.
export function redLight(k,a=1){
  const c=k.ctx;c.save();c.globalCompositeOperation='multiply';c.globalAlpha=.86*a;c.fillStyle='#ff4a3a';c.fillRect(0,0,W,H);
  c.globalCompositeOperation='screen';c.globalAlpha=a;c.fillStyle='#1c0000';c.fillRect(0,0,W,H);c.restore();
  k.vignette(.82*a,'10,0,0');
}
// Analogue noise meter, top right; level 0..1.
export function noiseMeter(k,level,{x=1150,y=108}={}){
  const l=clamp(level+Math.sin(k.t*23)*.012+Math.sin(k.t*7)*.01);
  k.layer({x,y},()=>{k.rr(-104,-84,208,116,12,'#120708ee',{stroke:l>.6?'#ff5a3a':'#5dffa8',width:3});
    for(let i=0;i<=10;i++){const a=Math.PI*(1.15+.7*i/10);k.line([[Math.cos(a)*66,Math.sin(a)*66+8],[Math.cos(a)*78,Math.sin(a)*78+8]],i>6?'#ff5a3a':'#5dffa8',4)}
    const a=Math.PI*(1.15+.7*l);k.line([[0,8],[Math.cos(a)*72,Math.sin(a)*72+8]],'#fff',4);k.circle(0,8,7,'#fff');
    k.text('NOISE',0,24,{size:17,weight:800,fill:'#ffd9d0',tracking:4,quiet:true})});
}
// What the hydrophones see: fn drawn as glowing green outlines, only as far as the sound from x,y has travelled.
export function echoVision(k,fn,{x=640,y=360,since=0,speed=900,bg='#010b07'}={}){
  k.bg(bg);const c=k.ctx,r=Math.max(1,(k.t-since)*speed);
  for(let i=0;i<9;i++){const q=((k.t-since)*1.6+i/9)%1;k.circle(x,y,30+q*900,null,{stroke:'#39ff9a',width:3,alpha:(1-q)*.45})}
  c.save();c.beginPath();c.arc(x,y,r,0,TAU);c.clip();
  for(const [dx,dy] of [[-4,0],[4,0],[0,-4],[0,4]])k.plate(fn,{silhouette:'#4dffa6',dx,dy});
  k.plate(fn,{silhouette:'#062a1a'});k.plate(fn,{alpha:.2,blend:'screen'});
  c.restore();k.scanlines(.3);
}
// Periscope eyepiece: black surround, reticle and range ticks.
export function periscope(k,{x=640,y=340,r=300}={}){
  const c=k.ctx;c.save();c.beginPath();c.rect(-20,-20,W+40,H+40);c.arc(x,y,r,0,TAU,true);c.fillStyle='#050000';c.fill();c.restore();
  k.circle(x,y,r,null,{stroke:'#3a1a16',width:18});k.line([[x-r,y],[x+r,y]],'#000a',2);k.line([[x,y-r],[x,y+r]],'#000a',2);
  for(let i=-8;i<=8;i++)k.line([[x+i*30,y-(i%2?6:12)],[x+i*30,y+(i%2?6:12)]],'#000b',2);
}
// Comic sound word that punches in at time `at`.
export function onomatopoeia(k,word,x,y,at,{size=110,fill='#ffffff',stroke='#b3150c',rot=-8,dur=1}={}){
  const u=k.t-at;if(u<0||u>dur)return;
  k.text(word,x+Math.sin(u*60)*4*(1-u/dur),y,{size,font:'Anton',weight:400,fill,stroke,width:size*.14,rot,scale:u<.12?1.7-u*5.8:1,alpha:clamp((dur-u)*5),quiet:true});
}
