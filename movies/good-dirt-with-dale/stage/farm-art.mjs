// Good Dirt with Dale: farm world art (drawn with the PR #42 film kit helpers).
import {place} from '../../../engine/lib/assets/index.mjs';
const TAU = Math.PI*2;

// ---------- sky & land ----------
export function sky(k) {
  k.rect(-3000,-2400,6000,3000, k.lin(0,-600,0,420, '#4f9fe0', '#9fd0f0', '#f6e3b8'));
  k.circle(1180,120,210,k.rad(1180,120,210,'#fff6cfcc','#ffe39a33','#ffe39a00'));
  k.circle(1180,120,58,'#fff4c2');
  for (let i=0;i<7;i++){
    const x = ((i*470 + k.t*6) % 3000) - 900, y = 70 + (i%3)*55, s = 0.8 + (i%3)*0.25;
    k.layer({x,y,scale:s,alpha:.85},()=>{
      k.ellipse(0,0,90,30,'#ffffff'); k.ellipse(-40,-14,50,28,'#ffffff'); k.ellipse(25,-22,58,34,'#ffffff'); k.ellipse(60,-6,40,22,'#f4f8ff');
    });
  }
}
export function hills(k) {
  k.poly([[-3000,400],[-900,300],[-500,360],[-100,270],[300,350],[700,290],[1100,360],[1500,280],[2000,350],[3000,300],[3000,560],[-3000,560]], '#8fb56a');
  k.poly([[-3000,430],[-800,360],[-300,410],[200,350],[800,420],[1400,360],[2000,420],[3000,370],[3000,580],[-3000,580]], '#79a457');
  for (let i=0;i<60;i++){ const x=-2900+i*100, y=405+Math.sin(i*1.7)*14; k.ellipse(x,y,34,26, i%2?'#4f7f3e':'#5b8d45'); }
}
export function fields(k, {crop='corn'}={}) {
  k.rect(-3000,440,6000,140,'#86b04f');
  k.rect(-3000,520,6000,1600, k.lin(0,520,0,1300,'#6f9a3f','#4f7a2c'));
  const vx = 760;
  for (let i=-40;i<=40;i++){
    const xb = vx + i*150;
    k.poly([[vx + i*16, 522],[vx + i*16 + 7, 522],[xb + 60, 2100],[xb, 2100]], i%2 ? '#5f8c34' : '#7aa843', {alpha:.75});
  }
  const col = crop==='soy' ? '#4f8a35' : crop==='wheat' ? '#d8b85a' : crop==='rye' ? '#7fae55' : '#5d9a36';
  for (let r=0;r<9;r++){
    const y = 540 + r*r*7 + r*12; const n = 26 + r*4;
    for (let i=0;i<n;i++){
      const x = -1300 + i*(4000/n) + (r%2)*30;
      const h = 8 + r*5;
      const sway = Math.sin(k.t*1.3 + i*0.7 + r)*1.5;
      k.line([[x,y],[x-2+sway,y-h]], col, 2+r*0.4);
      k.line([[x,y],[x+3+sway,y-h*0.8]], col, 2+r*0.4);
      if (crop==='wheat' && r>3) k.ellipse(x-2+sway,y-h,2.5,5,'#e6cc78');
    }
  }
}

// ---------- structures (origin = bottom centre) ----------
export function barn(k, x, y, s=1) {
  k.layer({x,y,scale:s},()=>{
    k.ellipse(0,6,250,16,'#00000033');
    k.rect(-200,-230,400,230,'#a8281f');
    k.poly([[-220,-230],[0,-360],[220,-230]],'#8e2019');
    k.poly([[-200,-230],[0,-345],[200,-230]],'#b5302a');
    k.rect(-200,-236,400,8,'#f3efe4'); k.rect(-206,-8,412,10,'#d9d2c2');
    for (let i=-180;i<=180;i+=40) k.line([[i,-228],[i,-4]],'#8c1f18',2);
    k.rect(-70,-160,140,160,'#f3efe4'); k.rect(-62,-152,60,152,'#8f231c'); k.rect(2,-152,60,152,'#8f231c');
    k.line([[-62,-152],[0,-2]],'#f3efe4',5); k.line([[0,-152],[-62,-2]],'#f3efe4',5);
    k.line([[2,-152],[62,-2]],'#f3efe4',5); k.line([[62,-152],[2,-2]],'#f3efe4',5);
    k.rect(-26,-300,52,52,'#f3efe4'); k.rect(-20,-294,40,40,'#3b2a22');
    k.rect(-160,-170,40,50,'#f3efe4'); k.rect(-154,-164,28,38,'#5b7f9a');
    k.rect(120,-170,40,50,'#f3efe4'); k.rect(126,-164,28,38,'#5b7f9a');
  });
}
export function silo(k, x, y, s=1) {
  k.layer({x,y,scale:s},()=>{
    k.ellipse(0,4,80,12,'#00000033');
    k.rect(-70,-380,140,380,k.lin(-70,0,70,0,'#8f9aa3','#d5dde2','#9aa5ad'));
    for (let i=-350;i<-10;i+=32) k.line([[-70,i],[70,i]],'#7d8890',2,{alpha:.6});
    k.poly([[-78,-380],[0,-470],[78,-380]],'#6f7b84');
    k.ellipse(0,-380,78,16,'#8a959d');
    k.rect(-14,-440,28,40,'#5d676e');
  });
}
export function tractor(k, x, y, s=1, {flip=false}={}) {
  k.layer({x,y,scale:s,sx:flip?-1:1},()=>{
    k.ellipse(0,4,150,12,'#00000033');
    k.circle(-70,-62,62,'#1d1d1f'); k.circle(-70,-62,40,'#e0b323'); k.circle(-70,-62,12,'#8a7010');
    for (let a=0;a<12;a++){const t=a*Math.PI/6; k.line([[-70+Math.cos(t)*52,-62+Math.sin(t)*52],[-70+Math.cos(t)*62,-62+Math.sin(t)*62]],'#3a3a3c',4);}
    k.circle(95,-36,36,'#1d1d1f'); k.circle(95,-36,22,'#e0b323');
    k.rr(-30,-120,150,60,10,'#2f8a36');
    k.rect(-120,-150,100,80,'#2f8a36');
    k.poly([[-120,-150],[-100,-175],[-30,-175],[-20,-150]],'#2f8a36');
    k.rect(-112,-142,80,8,'#f2d23a');
    k.rect(70,-175,10,58,'#333'); k.rect(66,-180,18,8,'#222');
    k.rect(-70,-190,30,14,'#222'); k.line([[-55,-176],[-55,-150]],'#222',5);
    k.line([[-10,-150],[6,-186]],'#222',5); k.ellipse(8,-190,14,5,'#111');
    k.rect(-128,-110,20,40,'#256e2b');
  });
}
export function hayBale(k, x, y, s=1) {
  k.layer({x,y,scale:s},()=>{
    k.ellipse(0,4,70,10,'#00000033');
    k.circle(0,-62,62,'#d9b45a'); k.circle(0,-62,62,'none',{stroke:'#b08c3a',width:3});
    for (let r=14;r<60;r+=13) k.circle(0,-62,r,'none',{stroke:'#c29f48',width:2});
    k.line([[-60,-80],[60,-80]],'#8a6a2a',3); k.line([[-60,-44],[60,-44]],'#8a6a2a',3);
  });
}
export function trough(k, x, y, s=1) {
  k.layer({x,y,scale:s},()=>{
    k.ellipse(0,3,80,8,'#00000033');
    k.poly([[-75,-50],[75,-50],[66,0],[-66,0]],'#8d9499');
    k.ellipse(0,-50,75,12,'#a7aeb3'); k.ellipse(0,-50,66,8,'#5aa0c8');
    k.line([[-40,-50],[30,-52]],'#bfe3f5',2);
  });
}
export function greenhouse(k, x, y, s=1) {
  k.layer({x,y,scale:s},()=>{
    k.ellipse(0,3,150,10,'#00000033');
    k.rect(-140,-110,280,110,'#d7eef0cc');
    k.poly([[-150,-110],[0,-190],[150,-110]],'#e6f6f7cc');
    k.rect(-140,-110,280,110,'none',{stroke:'#f4f4f4',width:5});
    k.poly([[-150,-110],[0,-190],[150,-110]],'none',{stroke:'#f4f4f4',width:5});
    for (let i=-100;i<=100;i+=40) k.line([[i,-110],[i,0]],'#f4f4f4',3);
    k.line([[0,-190],[0,-110]],'#f4f4f4',3);
    k.rect(-22,-70,44,70,'#cfe6e8',{stroke:'#f4f4f4',width:4});
    for (let i=-120;i<130;i+=30) k.ellipse(i,-14,12,16,'#4f9a3a',{alpha:.8});
  });
}
export function fence(k, x, y, s=1, posts=6) {
  k.layer({x,y,scale:s},()=>{
    for (let i=0;i<posts;i++){ k.rect(i*70-4,-90,9,90,'#8a6640'); k.poly([[i*70-4,-90],[i*70+0.5,-98],[i*70+5,-90]],'#8a6640'); }
    k.rect(-6,-74,(posts-1)*70+12,6,'#9c7650'); k.rect(-6,-40,(posts-1)*70+12,6,'#9c7650');
  });
}
export function shed(k, x, y, s=1) {
  k.layer({x,y,scale:s},()=>{
    k.ellipse(0,3,100,9,'#00000033');
    k.rect(-90,-120,180,120,'#b9a27a');
    for (let i=-80;i<90;i+=20) k.line([[i,-118],[i,-2]],'#9c865f',2);
    k.poly([[-104,-120],[0,-170],[104,-120]],'#5e6a70');
    k.rect(-30,-85,60,85,'#6e5636'); k.line([[-30,-85],[30,0]],'#4e3c24',3);
  });
}
export function auger(k, x, y, s=1) {
  k.layer({x,y,scale:s},()=>{
    k.line([[-90,0],[-20,-170]],'#c9a227',14);
    k.line([[-40,0],[10,-120]],'#555',4);
    k.circle(-70,-14,14,'#222'); k.circle(-30,-14,14,'#222');
    k.poly([[-30,-176],[-4,-190],[0,-160],[-26,-150]],'#b8911f');
  });
}
export function scarecrow(k, x, y, s=1) {
  k.layer({x,y,scale:s},()=>{
    k.rect(-4,-150,8,150,'#7a5a34'); k.rect(-60,-120,120,8,'#7a5a34');
    k.poly([[-30,-120],[30,-120],[24,-50],[-24,-50]],'#b5433a');
    k.circle(0,-140,20,'#e2c58a'); k.ellipse(0,-156,36,7,'#c9a55a'); k.rect(-18,-172,36,18,'#c9a55a');
    k.circle(-7,-143,2.5,'#222'); k.circle(7,-143,2.5,'#222');
  });
}
export function mailbox(k, x, y, s=1) { place(k,'prop.mailbox',x,y,{scale:s}); }
export function tree(k, x, y, s=1) { place(k,'prop.storybook-tree',x,y,{scale:s}); }
export function nurseTank(k, x, y, s=1) {
  k.layer({x,y,scale:s},()=>{
    k.ellipse(0,3,120,9,'#00000033');
    k.rr(-110,-70,220,50,24,'#f1f1ee',{stroke:'#b9b9b4',width:3});
    k.rect(-100,-24,12,24,'#555'); k.rect(88,-24,12,24,'#555');
    k.circle(-70,-8,12,'#222'); k.circle(70,-8,12,'#222');
    k.rect(-20,-84,40,16,'#c9c9c4');
    k.text('NH₃',0,-38,{size:26,fill:'#c0392b',weight:800});
  });
}

// ---------- the distant background gag ----------
// Small, far-away cartoon figure: skin-toned, with a classic TV black censor bar over the midsection.
// mode: 'run' | 'hump' | 'climb' | 'peek'
const SKIN = '#e8b08a', SKIN_D = '#c98f6a', HAIR = '#4a3322';
export function bgGuy(k, x, y, s=1, {mode='run', flip=false, phase=0}={}) {
  const t = k.t + phase;
  k.layer({x,y,scale:s,sx:flip?-1:1},()=>{
    const thrust = mode==='hump' ? Math.sin(t*TAU*2.4) : 0;
    const bob = mode==='run' ? Math.abs(Math.sin(t*TAU*3.2))*5 : mode==='hump' ? Math.max(0,thrust)*2 : Math.sin(t*3)*1.5;
    const lean = mode==='hump' ? 62 : mode==='run' ? 14 : mode==='climb' ? 4 : 0;
    const dx = mode==='hump' ? thrust*5 : 0;
    k.ellipse(dx,2,18,3.5,'#00000033');
    k.layer({x:dx, y:-bob, rot:lean},()=>{
      const sw = mode==='run' ? Math.sin(t*TAU*3.2) : 0;
      const limb=(ang,len,w,col,ox=0,oy=-34)=>{ k.layer({x:ox,y:oy,rot:ang},()=>{ k.rr(-w/2,0,w,len,w/2,col); }); };
      if (mode==='hump') {
        // bent forward at the hips, knees slightly bent, legs braced
        limb(18, 20, 8, SKIN_D, -3); limb(-6, 18, 8, SKIN_D, -3, -16);
        limb(8, 20, 8.5, SKIN, 3); limb(-14, 18, 8.5, SKIN, 3, -16);
      } else {
        limb(sw*38, 34, 8, SKIN_D, -2);
      }
      // torso
      k.rr(-9,-66,18,34,8,SKIN);
      // arms
      if (mode==='hump') { k.layer({x:4,y:-60,rot:-78},()=>k.rr(-3.5,0,7,26,3.5,SKIN)); k.layer({x:-2,y:-60,rot:-70},()=>k.rr(-3.5,0,7,26,3.5,SKIN_D)); }
      else if (mode==='run') { k.layer({x:2,y:-60,rot:40+sw*50},()=>k.rr(-3.5,0,7,24,3.5,SKIN)); k.layer({x:-2,y:-60,rot:-30-sw*50},()=>k.rr(-3.5,-22,7,24,3.5,SKIN_D)); }
      else if (mode==='climb') { k.layer({x:3,y:-62,rot:170+Math.sin(t*8)*15},()=>k.rr(-3.5,0,7,24,3.5,SKIN)); k.layer({x:-3,y:-62,rot:190-Math.sin(t*8)*15},()=>k.rr(-3.5,0,7,24,3.5,SKIN_D)); }
      else { k.layer({x:3,y:-60,rot:10},()=>k.rr(-3.5,0,7,24,3.5,SKIN)); }
      if (mode!=='hump') limb(-sw*38, 34, 8.5, SKIN, 2);
      // censor bar (classic broadcast pixelation stand-in)
      for (let i=0;i<4;i++) k.rect(-12+i*6.5,-41,6.5,12, i%2 ? '#1e1e1e' : '#050505');
      k.rect(-12,-41,26,12,'none',{stroke:'#000',width:1.5});
      // head
      k.circle(1,-75,10,SKIN); k.ellipse(-1,-82,10,6,HAIR); k.circle(5,-75,1.4,'#222');
    });
  });
}

// Scripted background action: beats [{t, x, y, mode, s, tx, ty, until, hide}] in farm-plane coords.
export function guyAt(beats, t) {
  let cur = null, idx = -1;
  for (let i=0;i<beats.length;i++) { if (t >= beats[i].t) { cur = beats[i]; idx = i; } else break; }
  if (!cur || cur.hide) return null;
  if (cur.mode === 'run' || cur.mode === 'climb') {
    const next = beats[idx+1];
    const end = cur.until ?? (next ? next.t : cur.t + 3);
    const u = Math.max(0, Math.min(1, (t - cur.t) / Math.max(0.01, end - cur.t)));
    const tx = cur.tx ?? (next ? next.x : cur.x), ty = cur.ty ?? (next ? next.y : cur.y);
    return {...cur, x: cur.x + (tx - cur.x)*u, y: cur.y + (ty - cur.y)*u, flip: tx < cur.x};
  }
  return cur;
}
