// EXTREME COMMUTE: THE MUSICAL art. Highway, vehicles, Civic interior and Broadway sparkle.
import {place} from '../../assets/index.mjs';

const OUT='#1d1f24';

// Overcast Tuesday morning sky, grey sound wall, distant skyline. Anchored as a full 1280x720 backdrop.
export function skyWall(k,{musical=0}={}){
  const c=k.ctx;
  const g=c.createLinearGradient(0,0,0,470);
  if(musical>0){g.addColorStop(0,'#3b1d5e');g.addColorStop(.55,'#a23a78');g.addColorStop(1,'#f2a35a')}
  else{g.addColorStop(0,'#8d949b');g.addColorStop(.6,'#b3b6b4');g.addColorStop(1,'#c9c6ba')}
  c.fillStyle=g;c.fillRect(-2000,-2000,5280,2470);
  if(musical<=0){ // flat cloud bands
    for(let i=0;i<7;i++){const y=40+i*48,x=((i*311+k.t*3)%1900)-300;c.fillStyle=i%2?'#a4a8a8':'#9a9fa2';c.globalAlpha=.55;c.beginPath();c.ellipse(x,y,260,22,0,0,Math.PI*2);c.fill();c.globalAlpha=1}
  }else{ // musical sunburst
    c.save();c.translate(640,420);for(let i=0;i<18;i++){c.rotate(Math.PI/9);c.fillStyle=i%2?'#ffd36b33':'#ffffff22';c.beginPath();c.moveTo(0,0);c.lineTo(1800,-90);c.lineTo(1800,90);c.closePath();c.fill()}c.restore();
  }
  // distant skyline
  for(let i=0;i<16;i++){const x=-100+i*95,h=40+((i*53)%70);k.rect(x,400-h,70,h+20,musical>0?'#5a2a6a':'#8b9096')}
  // concrete sound wall
  k.rect(-2000,372,5280,110,musical>0?'#7a4a86':'#9b9a93');
  for(let x=-2000;x<3280;x+=64)k.rect(x,372,3,110,musical>0?'#5e3568':'#86857f');
  k.rect(-2000,372,5280,8,musical>0?'#9a64a6':'#aeada6');
}

// Asphalt with lane markings. scroll shifts the dashes (0 when stopped).
export function road(k,{top=470,scroll=0,musical=0}={}){
  k.rect(-2000,top,5280,1400,musical>0?'#3a3140':'#4a4b4d');
  k.rect(-2000,top,5280,10,musical>0?'#5a4a62':'#6a6b6c');
  for(const y of [top+78,top+168])for(let x=-2000-((scroll*60)%140);x<3280;x+=140)k.rect(x,y,78,8,musical>0?'#f4d77a':'#c9c7b8');
}

// Side-view sedan. Origin bottom centre (wheels on ground). dir 1 faces right.
export function sedan(k,x,y,{scale=1,color='#cbbf9f',flip=false,brake=true,label=null,roof=null}={}){
  k.layer({x,y,scale,sx:flip?-1:1},()=>{
    const c=k.ctx;
    k.ellipse(0,-4,250,14,'#00000055');
    // body
    c.beginPath();c.moveTo(-240,-34);c.lineTo(-236,-92);c.quadraticCurveTo(-230,-112,-200,-114);c.lineTo(-120,-120);c.lineTo(-70,-176);c.quadraticCurveTo(-50,-190,-10,-190);c.lineTo(70,-188);c.quadraticCurveTo(100,-186,118,-166);c.lineTo(160,-118);c.lineTo(222,-108);c.quadraticCurveTo(244,-102,242,-76);c.lineTo(240,-34);c.closePath();
    k.ink(color,{stroke:OUT,width:5});
    // windows
    c.beginPath();c.moveTo(-108,-124);c.lineTo(-64,-172);c.lineTo(-4,-174);c.lineTo(-4,-124);c.closePath();k.ink('#7f8d96',{stroke:OUT,width:4});
    c.beginPath();c.moveTo(8,-124);c.lineTo(8,-174);c.lineTo(66,-172);c.lineTo(104,-124);c.closePath();k.ink('#7f8d96',{stroke:OUT,width:4});
    k.rect(-236,-80,476,6,'#00000022');
    k.rect(-150,-70,60,6,OUT);k.rect(30,-70,60,6,OUT);
    // lights
    k.rr(226,-100,16,22,4,brake?'#ff2a22':'#8e1d1a',{stroke:OUT,width:3});
    k.rr(-240,-100,14,18,4,'#f4e7b0',{stroke:OUT,width:3});
    if(brake){c.save();c.globalCompositeOperation='screen';k.circle(236,-88,40,k.rad(236,-88,40,'#ff302888','#ff302800'));c.restore()}
    // wheels
    for(const wx of [-150,150]){k.circle(wx,-34,40,'#17181b',{stroke:OUT,width:3});k.circle(wx,-34,22,'#9a9da1');k.circle(wx,-34,7,'#4a4c50')}
    if(roof)k.rr(-60,-206,120,18,6,roof,{stroke:OUT,width:3});
    if(label)k.text(label,-20,-60,{size:22,weight:800,fill:'#5a5244',quiet:true});
  });
}

// Side-view minivan with sliding door. Origin bottom centre.
export function minivan(k,x,y,{scale=1,color='#6f7f8c',flip=false,door=0,brake=true}={}){
  k.layer({x,y,scale,sx:flip?-1:1},()=>{
    const c=k.ctx;
    k.ellipse(0,-4,270,14,'#00000055');
    c.beginPath();c.moveTo(-260,-34);c.lineTo(-258,-170);c.quadraticCurveTo(-256,-206,-220,-208);c.lineTo(120,-208);c.quadraticCurveTo(170,-206,196,-176);c.lineTo(246,-124);c.quadraticCurveTo(262,-112,260,-80);c.lineTo(258,-34);c.closePath();
    k.ink(color,{stroke:OUT,width:5});
    k.rr(-240,-192,90,64,6,'#7f8d96',{stroke:OUT,width:4});
    k.rr(-140,-192,100,64,6,'#7f8d96',{stroke:OUT,width:4});
    c.beginPath();c.moveTo(-30,-192);c.lineTo(112,-192);c.quadraticCurveTo(150,-190,170,-166);c.lineTo(196,-128);c.lineTo(-30,-128);c.closePath();k.ink('#7f8d96',{stroke:OUT,width:4});
    // sliding door, opens to the left
    const dx=-door*120;
    k.layer({x:dx},()=>{k.rr(-128,-124,150,86,4,color,{stroke:OUT,width:4});k.rect(-120,-70,30,6,OUT)});
    if(door>.05)k.rect(-128,-124,150*door+4,86,'#15161a');
    k.rr(236,-104,20,26,4,brake?'#ff2a22':'#8e1d1a',{stroke:OUT,width:3});
    for(const wx of [-160,160]){k.circle(wx,-34,40,'#17181b',{stroke:OUT,width:3});k.circle(wx,-34,22,'#9a9da1');k.circle(wx,-34,7,'#4a4c50')}
  });
}

// Inside the Civic, seen from the dashboard looking back at the driver.
export function cabinBack(k,{musical=0}={}){
  const c=k.ctx;
  k.rect(0,0,1280,720,'#b7ab90');
  // driver side window (left) with gridlock outside
  c.save();c.beginPath();c.moveTo(40,70);c.lineTo(470,50);c.quadraticCurveTo(490,220,490,400);c.lineTo(30,420);c.closePath();c.clip();
  const g=c.createLinearGradient(0,50,0,420);g.addColorStop(0,musical?'#c2558f':'#a9adb0');g.addColorStop(1,musical?'#f0a35c':'#c4c2b8');c.fillStyle=g;c.fillRect(0,0,520,440);
  k.rect(0,250,520,190,musical?'#4a3a55':'#8f8d86');
  minivan(k,250,420,{scale:.62,color:'#6f7f8c',flip:true});
  c.restore();
  k.line([[40,70],[470,50],[490,400],[30,420],[40,70]],'#8a7f68',10);
  // rear side window behind driver
  k.poly([[520,60],[760,66],[770,330],[520,330]],'#9aa0a2',{stroke:'#8a7f68',width:8});
  // passenger window far right
  k.poly([[1010,60],[1250,80],[1256,420],[1012,400]],'#9aa0a2',{stroke:'#8a7f68',width:8});
  // B pillar
  k.poly([[470,50],[520,60],[520,330],[490,400]],'#a99d82');
  // back seat
  k.rr(560,300,420,300,40,'#9c9078',{stroke:'#6b624f',width:5});
  k.rr(640,230,110,90,26,'#a89c82',{stroke:'#6b624f',width:5});
  k.rr(820,236,110,90,26,'#a89c82',{stroke:'#6b624f',width:5});
  // door panel left
  k.poly([[0,420],[500,400],[520,720],[0,720]],'#8d826b',{stroke:'#6b624f',width:4});
  k.rr(60,470,300,26,10,'#6e6553');
}

// The Civic's dashboard in the foreground right, with dead vents and the fan dial stuck on 4.
export function cabinDash(k,{dialTurn=0}={}){
  k.poly([[760,520],[1280,470],[1280,720],[700,720]],'#6f6654',{stroke:'#554e40',width:5});
  k.poly([[760,520],[1280,470],[1280,500],[770,548]],'#857a63');
  k.rr(1000,560,220,110,8,'#2e2c28',{stroke:'#151412',width:3});
  k.rr(1020,578,180,34,4,'#6f8a6a');k.text('FM  --',1110,604,{size:22,font:'DejaVu Sans Mono',fill:'#1d2a1c',quiet:true});
  for(const cx of [1040,1180])k.circle(cx,640,16,'#55514a',{stroke:'#151412',width:3});
  for(const [vx,vy] of [[820,590],[930,580]]){k.rr(vx-40,vy-24,80,48,8,'#3a3630');for(let i=0;i<4;i++)k.rect(vx-34,vy-18+i*11,68,4,'#6a645a')}
  k.circle(880,672,30,'#2c2a26',{stroke:'#111',width:3});
  k.layer({x:880,y:672,rot:dialTurn},()=>k.line([[0,0],[0,-22]],'#e8e2c8',4));
  k.text('4',916,650,{size:16,fill:'#cfc6ae',quiet:true});
}

// Sweat drops.
export function sweat(k,x,y,{n=3,seed=1}={}){
  for(let i=0;i<n;i++){const ph=(k.t*.35+k.rnd(i,seed))%1,px=x+(k.rnd(i,seed+2)-.5)*70,py=y+ph*60;k.ellipse(px,py,4,7,'#bfe6ff',{alpha:.75*(1-ph*.5)})}
}

// Steering wheel in front of the driver (use library prop).
export function wheel(k,x,y,scale=1){place(k,'prop.steering-wheel',x,y,{scale})}

// Documentary timestamp strap.
export function strap(k,text,{y=64}={}){
  const w=k.measure(text,{size:24,font:'DejaVu Sans Mono',weight:700})+56;
  k.rect(40,y-34,w,46,'#000000b0');k.rect(40,y-34,6,46,'#d9d4c2');
  k.circle(66,y-11,7,Math.floor(k.t*1.2)%2?'#d33':'#822');
  k.text(text,84,y,{size:24,font:'DejaVu Sans Mono',weight:700,fill:'#e8e4d6',align:'left',quiet:true});
}

// Handheld documentary frame: corner brackets and a tiny REC.
export function docFrame(k){
  const L=46,m=26;k.ctx.save();k.ctx.strokeStyle='#ffffffaa';k.ctx.lineWidth=3;
  for(const [x,y,sx,sy] of [[m,m,1,1],[1280-m,m,-1,1],[m,720-m,1,-1],[1280-m,720-m,-1,-1]]){k.ctx.beginPath();k.ctx.moveTo(x+sx*L,y);k.ctx.lineTo(x,y);k.ctx.lineTo(x,y+sy*L);k.ctx.stroke()}
  k.ctx.restore();
}

// Sparkles that twinkle around sequinned performers.
export function sparkles(k,x,y,{n=10,r=150,seed=1,alpha=1}={}){
  const c=k.ctx;c.save();c.globalCompositeOperation='screen';
  for(let i=0;i<n;i++){const a=k.rnd(i,seed)*Math.PI*2,d=r*(.4+k.rnd(i,seed+1)*.7),px=x+Math.cos(a)*d,py=y+Math.sin(a)*d*.9,tw=Math.max(0,Math.sin(k.t*7+i*1.7)),s=4+10*tw;
    c.globalAlpha=alpha*tw;c.fillStyle=i%3?'#fff6c8':'#ffffff';c.beginPath();c.moveTo(px,py-s*1.6);c.lineTo(px+s*.4,py-s*.4);c.lineTo(px+s*1.6,py);c.lineTo(px+s*.4,py+s*.4);c.lineTo(px,py+s*1.6);c.lineTo(px-s*.4,py+s*.4);c.lineTo(px-s*1.6,py);c.lineTo(px-s*.4,py-s*.4);c.closePath();c.fill()}
  c.restore();
}

// Follow spotlight cone from above.
export function spotCone(k,x,{color='#ffe7a0',alpha=.28,width=260}={}){
  const c=k.ctx;c.save();c.globalCompositeOperation='screen';c.globalAlpha=alpha;
  k.poly([[x-30,-20],[x+30,-20],[x+width,720],[x-width,720]],k.lin(x,0,x,720,color,color+'00'));
  c.restore();
}

// Marquee-style musical title card text.
export function marquee(k,text,x,y,{size=90,alpha=1}={}){
  k.text(text,x+5,y+6,{size,font:'Anton',fill:'#00000088',alpha,quiet:true});
  k.text(text,x,y,{size,font:'Anton',fill:'#ffd84a',stroke:'#7a1d4a',width:8,alpha,quiet:true});
}
