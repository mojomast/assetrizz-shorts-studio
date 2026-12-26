// BRICK AND SHORTY: shared cast, garage, saucer, portals, worlds, gas and sound for every episode.
import {TAU,clamp,mix,rnd,rig} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';

const INK='#1b1622';
export const PURPLE={core:'#f4e6ff',hot:'#c65bff',mid:'#8b1fe0',deep:'#3b0a78'};
export const talking=(k,lines,who)=>lines.some(l=>l.who===who&&k.t>=l.from&&k.t<l.to);

// ---------- the family (rigs) ----------
// Brick and Shorty are drawn below and speak as who:'brick' / who:'shorty'. The family are cast rigs.
export const familyCast={
  dana:{name:'DANA',rig:rig('016_tall_dresses')},   // Brick's daughter, owner of the garage
  gil:{name:'GIL',rig:rig('0264_slim_tailored')},    // her husband
  mags:{name:'MAGS',rig:rig('1308_athletic_retrofuturist')} // Brick's sister
};
export function family(k,who,x,y,scale=1,o={}){k.actor(who,x,y,scale,o)}

// ---------- aliens and monsters (rigs) ----------
export const ALIENS={
  cyclops:['ZEEB','2202_petite_alien_cyclops'],grey:['OFFICER NIM','2215_stocky_alien_grey'],bug:['CHIRRIX','2222_petite_alien_insectoid_engineer'],
  crystal:['FACET','2228_broad_alien_crystalline'],frog:['CAPTAIN GLUP','2262_petite_alien_amphibian'],mushroom:['MOREL','2281_slim_alien_mushroom_folk'],
  mantis:['TIKTIK','2274_slim_alien_mantis_pilot'],glow:['LUMA','2293_stocky_alien_bioluminescent_nomad'],troll:['GRUB','2132_average_monster_troll'],
  gargoyle:['SPIKE','2176_average_monster_gargoyle'],skeleton:['CLATTER','2158_stocky_monster_skeleton'],mothman:['FUZZ','2101_plussize_monster_mothman']
};
// cast:{...familyCast,...alienCast('frog','bug')}; override a display name with {frog:'THE KING'}.
export function alienCast(...keys){const names=typeof keys.at(-1)==='object'?keys.pop():{};
  return Object.fromEntries(keys.map(key=>{const a=ALIENS[key];if(!a)throw Error(`Unknown alien "${key}" (${Object.keys(ALIENS).join(' ')})`);return [key,{name:names[key]??a[0],rig:rig(a[1])}]}))}
export function alien(k,key,x,y,scale=1,o={}){k.actor(key,x,y,scale,o)}

// ---------- Brick and Shorty (vector) ----------
const POSES=['stand','walk','run','point','shoot','drink','panic','cheer','shrug','slump'];
const FACES=['neutral','happy','angry','scared','smug','dazed'];
// Feet at (x,y). hold: 'gun' | 'flask' | 'none' (drink always holds the flask, shoot the gun).
function body(k,x,y,d,{scale=1,pose='stand',face,flip=false,talk=false,hold,alpha=1,rot=0,shadow=true,phase=0}={}){
  if(!POSES.includes(pose))throw Error(`Unknown pose "${pose}" (${POSES.join(' ')})`);
  const mood=face??({panic:'scared',cheer:'happy',drink:'dazed',shoot:'smug',slump:'dazed'}[pose]??d.face);
  if(!FACES.includes(mood))throw Error(`Unknown face "${mood}" (${FACES.join(' ')})`);
  const item=pose==='drink'?'flask':pose==='shoot'?'gun':hold??'none';
  const t=k.t+phase,moving=pose==='walk'||pose==='run',speed=pose==='run'?2.6:1.3,s=moving?Math.sin(t*speed*TAU):0;
  const sway=d.sway&&!moving?Math.sin(t*1.3)*2.5:0,lean=pose==='run'?10:pose==='slump'?14:pose==='drink'?-9:0;
  const hop=pose==='cheer'?-20*Math.abs(Math.sin(t*7)):moving?-8*Math.abs(Math.cos(t*speed*TAU)):Math.sin(t*2.1)*2;
  const limb=(pts,color,w)=>{k.line(pts,INK,w+7);k.line(pts,color,w)};
  const {hip,sh,neck}=d;
  k.layer({x,y,sx:(flip?-1:1)*scale,sy:scale,rot,alpha},()=>{
    if(shadow)k.ellipse(0,0,d.wide*1.5,13,'#10081c45');
    k.layer({y:hop},()=>{
      for(const q of [-1,1]){const step=moving?s*q:0,foot=[q*d.wide*.5+step*48,-10-Math.max(0,step*q)*30];limb([[q*d.wide*.4,hip],[q*d.wide*.5+step*24,(hip+foot[1])/2],foot],d.pants,d.leg);k.ellipse(foot[0]+10,foot[1]+4,25,13,d.shoe,{stroke:INK,width:3})}
      k.layer({y:hip,rot:lean+sway},()=>k.layer({y:-hip},()=>{
        const w=d.wide,rest=[[-w-16,hip+4],[w+16,hip+4]];
        const hands={stand:rest,walk:[[-w-14+s*30,hip-6],[w+14-s*30,hip-6]],run:[[-w-22+s*44,sh+56-s*24],[w+22-s*44,sh+56+s*24]],point:[rest[0],[w+96,sh+6]],
          shoot:[rest[0],[w+80,sh+28]],drink:[rest[0],[36,neck+38]],panic:[[-w-34,sh-68+Math.sin(t*14)*14],[w+34,sh-68-Math.sin(t*14)*14]],
          cheer:[[-w-28,sh-78+Math.sin(t*9)*10],[w+28,sh-78-Math.sin(t*9)*10]],shrug:[[-w-52,sh+34],[w+52,sh+34]],slump:[[-w+4,hip+22],[w+8,hip+22]]}[pose];
        const arm=i=>{const q=i?1:-1,a=[q*(w-6),sh+22],[hx,hy]=hands[i];limb([a,[(a[0]+hx)/2+q*16,(a[1]+hy)/2+14],[hx,hy]],d.sleeve,d.arm);k.circle(hx,hy,14,d.skin,{stroke:INK,width:3})};
        arm(0);d.torso(k,t);arm(1);
        k.layer({y:neck,rot:Math.sin(t*1.7)*(d.sway?3:1.5)},()=>d.head(k,t,mood,talk));
        const [hx,hy]=hands[1];
        if(item==='flask')k.layer({x:hx+(pose==='drink'?2:4),y:hy-16,rot:pose==='drink'?-105:0},()=>flask(k,0,0));
        if(item==='gun')portalGun(k,hx+6,hy,{charge:pose==='shoot'?1:.4});
      }));
    });
  });
}
function mouth(k,x,y,mood,talk,t,w=20){
  const open=talk?5+Math.abs(Math.sin(t*16))*13:mood==='scared'?16:0;
  if(open)k.ellipse(x,y,w*.75,open,'#4a1420',{stroke:INK,width:3});
  else if(mood==='happy'||mood==='smug'){k.ctx.beginPath();k.ctx.arc(x,y-w*.6,w,.2*Math.PI,.8*Math.PI);k.ink(null,{stroke:INK,width:4})}
  else if(mood==='dazed')k.line([[x-w,y],[x-w/3,y+6],[x+w/3,y-4],[x+w,y+3]],INK,4);
  else k.line([[x-w,y+4],[x,y-2],[x+w,y+4]],INK,4);
}
function eyes(k,xs,y,r,mood,t){
  for(const [i,x] of xs.entries()){const blink=Math.sin(t*1.9)>.985,lid=mood==='dazed'&&i?.55:mood==='smug'?.45:0;
    k.ellipse(x,y,r,blink?2:mood==='scared'?r*1.25:r,'#ffffff',{stroke:INK,width:3});
    if(!blink){k.circle(x+3+(mood==='dazed'?Math.sin(t*2+i*3)*3:0),y+1,mood==='scared'?3:5,INK);if(lid)k.rect(x-r-1,y-r-2,r*2+2,(r*2)*lid,'#c9a08a')}
  }
}
const BRICK={wide:54,hip:-132,sh:-262,neck:-308,leg:29,arm:24,pants:'#4b4438',shoe:'#5a3320',sleeve:'#eceee6',skin:'#e8b596',face:'neutral',sway:true,
  torso(k){
    k.poly([[-52,-266],[52,-266],[70,-84],[18,-92],[0,-112],[-18,-92],[-70,-84]],'#eceee6',{stroke:INK,width:4});
    k.poly([[-27,-264],[27,-264],[16,-130],[-16,-130]],'#7a8a3a',{stroke:INK,width:3});
    k.poly([[-6,-262],[8,-262],[20,-176],[8,-160],[-2,-176]],'#b8442e',{stroke:INK,width:3});
    for(const q of [-1,1])k.poly([[q*27,-264],[q*47,-224],[q*31,-210],[q*16,-132]],'#ffffff',{stroke:INK,width:3});
    k.rr(27,-176,30,34,4,null,{stroke:INK,width:3});k.line([[36,-176],[36,-190]],'#d33a3a',5);k.line([[47,-176],[47,-188]],'#2c6fd1',5);
    k.ellipse(-44,-118,11,8,'#b0c95a60');
  },
  head(k,t,mood,talk){
    for(const q of [-1,1])k.star(q*52,-4,34,'#c9c6bd',{points:9,inner:.62,rot:q*14,stroke:INK,width:3});
    k.ellipse(0,0,54,60,'#e8b596',{stroke:INK,width:4});k.ellipse(-14,-42,17,8,'#ffffff55');
    for(const q of [-1,1]){k.circle(q*23,-37,17,'#8fd6c8',{stroke:INK,width:5});k.circle(q*23-5,-42,5,'#ffffffaa')}
    k.line([[-7,-37],[7,-37]],INK,5);
    eyes(k,[-20,22],-6,13,mood,t);
    const tilt=mood==='angry'?8:mood==='scared'?-7:0;for(const q of [-1,1])k.line([[q*8,-22+tilt],[q*36,-23-tilt]],'#9d998e',8);
    k.ellipse(5,12,15,13,'#d9806e',{stroke:INK,width:3});
    for(let i=0;i<14;i++)k.circle(-34+rnd(i,11)*72,34+rnd(i,12)*20,1.5,'#6d625a');
    mouth(k,4,42,mood,talk,t);
    k.poly([[4,23],[-20,21],[-42,38],[-20,33],[4,31],[28,33],[50,38],[28,21]],'#d8d5cc',{stroke:INK,width:3});
  }};
const SHORTY={wide:36,hip:-72,sh:-148,neck:-188,leg:22,arm:17,pants:'#3567a8',shoe:'#d9483b',sleeve:'#ff8a2a',skin:'#f3c6a0',face:'happy',sway:false,
  torso(k){
    k.rr(-37,-154,74,88,22,'#ff8a2a',{stroke:INK,width:4});for(const y of [-134,-112])k.rect(-35,y,70,10,'#3fae5a');
    k.rr(-31,-112,62,48,9,'#3567a8',{stroke:INK,width:3});for(const q of [-1,1]){k.line([[q*22,-110],[q*27,-150]],'#3567a8',9);k.circle(q*22,-105,5,'#ffd23f')}
  },
  head(k,t,mood,talk){
    for(const q of [-1,1])k.ellipse(q*52,4,13,17,'#f3c6a0',{stroke:INK,width:3});
    k.ellipse(0,0,52,48,'#f3c6a0',{stroke:INK,width:4});
    eyes(k,[-17,21],-4,15,mood,t);
    k.circle(7,13,7,'#e59a80',{stroke:INK,width:2.5});for(const q of [-1,1])for(let i=0;i<3;i++)k.circle(q*(26+i*6),15+(i%2)*5,2,'#c47a55');
    mouth(k,6,30,mood,talk,t,17);k.rr(5,mood==='happy'&&!talk?27:23,11,11,2,'#ffffff',{stroke:INK,width:2});
    k.ctx.beginPath();k.ctx.arc(0,-20,49,Math.PI,0);k.ctx.closePath();k.ink('#2f9e63',{stroke:INK,width:4});k.rr(-52,-26,104,13,6,'#ffd23f',{stroke:INK,width:3});
    k.line([[0,-68],[0,-86]],INK,6);const spin=Math.cos(t*9);for(const q of [-1,1])k.ellipse(q*19*spin,-88,Math.abs(19*spin)+2,7,q>0?'#d9483b':'#3567a8',{stroke:INK,width:2.5});
  }};
// Brick is about 370 px tall at scale 1, Shorty about 280 with his propeller.
export const brick=(k,x,y,o={})=>body(k,x,y,BRICK,o);
export const shorty=(k,x,y,o={})=>body(k,x,y,SHORTY,o);

// ---------- gadgets and gas ----------
export function flask(k,x,y,{scale=1}={}){k.layer({x,y,scale},()=>{k.rr(-17,-24,34,48,9,'#b9c2cc',{stroke:INK,width:3});k.rect(-7,-36,14,12,'#8a939e');k.line([[-9,-16],[-9,12]],'#ffffffaa',5)})}
// Barrel points right; the muzzle is 72 px right of (x,y).
export function portalGun(k,x,y,{scale=1,flip=false,charge=.5}={}){k.layer({x,y,sx:(flip?-1:1)*scale,sy:scale},()=>{
  k.rr(-10,-2,20,34,6,'#5b6472',{stroke:INK,width:3});k.rr(-24,-26,76,32,12,'#d5dbe3',{stroke:INK,width:4});k.rr(48,-20,18,20,4,'#5b6472',{stroke:INK,width:3});
  k.circle(8,-32,14,PURPLE.hot,{stroke:INK,width:3});k.circle(4,-36,4,PURPLE.core);k.circle(72,-10,6+charge*5+Math.sin(k.t*13)*2,PURPLE.hot,{alpha:.55+charge*.45});
})}
// A green cartoon puff that drifts off from (x,y), starting at `at`.
export function fart(k,at,x,y,{scale=1,dir=-1,dur=1.4}={}){
  if(!k.on(at,at+dur))return;const u=k.p(at,at+dur,'linear'),grow=clamp(u*5);
  k.layer({x:x+dir*u*110*scale,y:y-u*u*60*scale,scale:scale*(.4+.6*grow+u*.3),alpha:1-u*u},()=>{
    for(let i=0;i<7;i++){const a=i/7*TAU+u*2;k.circle(Math.cos(a)*34,Math.sin(a)*18,22+rnd(i,3)*13,i%2?'#9ccf45':'#b6e05a',{stroke:'#4f7a1c',width:3})}
    k.ellipse(0,0,40,26,'#b6e05a');for(const q of [-1,0,1])k.line([[q*24,-26],[q*24+8,-40],[q*24-2,-54],[q*24+6,-68]],'#6f9e2a',4);
  });
}
// One puff at the start of each of Brick's lines and another halfway through long ones. Pair with gasSounds(s,lines).
export const gasTimes=lines=>lines.filter(l=>l.who==='brick').flatMap(l=>l.to-l.from>2.6?[l.from+.15,(l.from+l.to)/2]:[l.from+.15]);
export function gas(k,lines,x,y,o){for(const at of gasTimes(lines))fart(k,at,x,y,o)}

// ---------- portals ----------
// A swirling purple rift centred at (x,y), r px wide from the centre. open 0..1. inside(k) is clipped into the eye, in screen coordinates.
export function portal(k,x,y,{r=170,open=1,inside,squash=1.18}={}){
  if(open<=0)return;const t=k.t,R=r*open;
  k.circle(x,y,R*1.7,k.rad(x,y,R*1.7,'#b23cff77','#b23cff00'));
  k.layer({x,y,sy:squash},()=>{
    const rim=(rr,color,wob,n)=>k.poly(Array.from({length:60},(_,i)=>{const a=i/60*TAU,q=rr*(1+Math.sin(a*n+t*5)*wob+Math.sin(a*3-t*3)*wob*.6);return [Math.cos(a)*q,Math.sin(a)*q]}),color);
    rim(R*1.08,PURPLE.deep,.07,9);rim(R,PURPLE.mid,.06,7);
    for(let arm=0;arm<6;arm++)k.line(Array.from({length:22},(_,i)=>{const u=i/21,a=arm/6*TAU+u*4.2-t*3.2,q=R*.96*(1-u*.9);return [Math.cos(a)*q,Math.sin(a)*q]}),arm%2?PURPLE.hot:'#e3a6ff',Math.max(1,R*.075));
    k.circle(0,0,R*.26,k.rad(0,0,R*.3,PURPLE.core,'#c65bff00'));
    for(let i=0;i<18;i++){const u=(t*.8+rnd(i,5))%1,a=rnd(i,6)*TAU-t*2,q=R*(1.35-u*.9);k.circle(Math.cos(a)*q,Math.sin(a)*q,2+rnd(i,7)*5,PURPLE.core,{alpha:u})}
  });
  if(inside){const c=k.ctx;c.save();c.beginPath();c.ellipse(x,y,R*.6,R*.6*squash,0,0,TAU);c.clip();inside(k);c.restore()}
}
// The gun fires from (x,y) to (tx,ty) at `at`, then a portal grows there until `to`.
export function portalShot(k,at,to,{x,y,tx,ty,r=170,inside}){
  if(k.on(at,at+.3)){const u=k.p(at,at+.3,'linear');k.line([[mix(x,tx,Math.max(0,u-.35)),mix(y,ty,Math.max(0,u-.35))],[mix(x,tx,u),mix(y,ty,u)]],PURPLE.hot,16);k.circle(mix(x,tx,u),mix(y,ty,u),18,PURPLE.core)}
  if(k.on(at+.3,to))portal(k,tx,ty,{r,inside,open:Math.min(k.p(at+.3,at+.8,'back'),1-k.p(to-.4,to))});
}
// Full-screen purple wipe for travelling between scenes; swap scenes at `at`.
export function portalWipe(k,at,{dur=1}={}){
  if(!k.on(at-dur/2,at+dur/2))return;const u=1-Math.abs(k.t-at)/(dur/2);portal(k,640,360,{r:900*clamp(u*1.15),squash:1});
}

// ---------- the saucer ----------
// Brick's dented saucer, centred on (x,y), about 420 px wide at scale 1. crew: true shows both pilots. smoke and beam 0..1.
export function saucer(k,x,y,{scale=1,rot=0,flip=false,crew=true,talk,face,smoke=.6,beam=0,hover=1}={}){
  const t=k.t,dy=Math.sin(t*2.4)*8*hover;
  k.layer({x,y:y+dy,sx:(flip?-1:1)*scale,sy:scale,rot:rot+Math.sin(t*1.7)*2*hover},()=>{
    if(beam>0)k.poly([[-60,40],[60,40],[170,330],[-170,330]],'#d9a6ff',{alpha:beam*.4});
    for(let i=0;i<6;i++){const u=(t*.7+i/6)%1;if(smoke>0)k.circle(-190-u*130,-u*80+Math.sin(i*4)*14,12+u*34,'#6d6878',{alpha:(1-u)*smoke})}
    if(crew){
      k.ctx.save();k.ctx.beginPath();k.ctx.rect(-135,-240,270,226);k.ctx.clip();
      for(const [who,d,px,py] of [['shorty',SHORTY,-54,-78],['brick',BRICK,48,-90]])k.layer({x:px,y:py,scale:.68},()=>{k.rr(-d.wide,30,d.wide*2,90,20,d.sleeve,{stroke:INK,width:4});d.head(k,t,face?.[who]??d.face,talk===who)});
      k.ctx.restore();
    }
    k.ctx.beginPath();k.ctx.ellipse(0,-22,134,156,0,Math.PI,0);k.ink('#9fe8ff33',{stroke:INK,width:5});k.arc(0,-22,112,Math.PI*1.12,Math.PI*1.38,{stroke:'#ffffff99',width:9});
    k.ellipse(0,26,126,40,'#4a3f66',{stroke:INK,width:4});k.ellipse(0,0,212,48,'#8d86a8',{stroke:INK,width:5});k.ellipse(0,-13,150,26,'#aaa3c4');
    k.layer({x:-112,y:6,rot:-14},()=>{k.rr(-26,-15,52,30,3,'#b8a06a',{stroke:INK,width:2});for(const q of [-18,18])k.circle(q,0,3,INK)});
    k.layer({x:104,y:-8,rot:24},()=>{k.rect(-34,-7,68,14,'#c4c9cf');k.rect(-7,-26,14,52,'#c4c9cf')});
    k.line([[46,20],[62,9],[58,27],[76,18]],INK,3);
    for(let i=0;i<7;i++){const bx=-168+i*56;k.circle(bx,20+Math.abs(i-3),9,i===5?'#3a3348':(Math.floor(t*6)+i)%3?'#ffe27a':'#c65bff',{stroke:INK,width:2})}
    k.line([[-60,-160],[-84,-208]],INK,6);k.circle(-84,-212,9,'#d9483b',{stroke:INK,width:3});
  });
}
// Other traffic, from the asset library.
export function ufo(k,x,y,{scale=1}={}){place(k,'prop.flying-saucer',x,y+Math.sin(k.t*3+x)*6,{scale})}

// ---------- places ----------
// Brick's lab-garage. The floor is below y 540; stand people at y 660.
export function garage(k,{alarm=false}={}){
  k.rect(0,0,1280,540,'#8a5a4a');for(let r=0;r<14;r++)for(let i=-1;i<17;i++)k.rr(i*86+(r%2)*43,r*39+3,80,33,3,(i+r)%5?'#97654f':'#7f5244');
  k.rect(0,540,1280,180,k.lin(0,540,0,720,'#77767a','#4c4b52'));k.line([[0,540],[1280,540]],INK,5);k.ellipse(760,660,120,30,'#2f2a3a55');
  // roll-up door
  k.rr(30,120,300,420,6,'#c9c6bb',{stroke:INK,width:5});for(let i=1;i<9;i++)k.line([[36,120+i*46],[324,120+i*46]],'#8f8c82',4);k.rr(150,480,60,16,6,'#5b5750');
  // chalkboard
  k.rr(370,90,330,200,6,'#24463a',{stroke:'#9b6b3a',width:12});k.circle(450,180,40,null,{stroke:'#e9f4e9',width:3});k.ellipse(450,180,70,18,null,{stroke:'#e9f4e9',width:3});
  k.text('E = gas × c²',590,160,{size:28,font:'Lora',weight:400,fill:'#e9f4e9',small:true,quiet:true});k.line([[520,230],[560,205],[590,245],[650,200],[680,225]],'#e9f4e9',3);
  // pegboard
  k.rr(740,100,260,190,8,'#b98c56',{stroke:INK,width:4});for(let i=0;i<6;i++)for(let j=0;j<4;j++)k.circle(765+i*44,125+j*44,3,'#6a4a26');
  for(const [a,b,c,d] of [[780,130,790,240],[840,135,900,200],[950,125,950,250],[870,230,960,215]]){k.line([[a,b],[c,d]],INK,13);k.line([[a,b],[c,d]],'#c4c9cf',8);k.circle(a,b,13,'#c4c9cf',{stroke:INK,width:3})}
  // workbench and experiments
  k.rr(370,408,520,30,6,'#a06a3c',{stroke:INK,width:4});for(const x of [395,850]){k.rect(x,436,20,130,'#6f4626')}
  ['#6fe06a','#c65bff','#ff9a3c','#4ad3ff'].forEach((c,i)=>{const x=420+i*76,h=50+(i%2)*26;k.poly([[x-10,408-h],[x+10,408-h],[x+10,408-h*.6],[x+30,406],[x-30,406],[x-10,408-h*.6]],'#dff6ff66',{stroke:INK,width:3});k.poly([[x-18,385],[x+18,385],[x+28,404],[x-28,404]],c);
    for(let j=0;j<3;j++){const u=(k.t*.6+j/3+i*.2)%1;k.circle(x+Math.sin(u*9+j)*8,400-h*.6-u*80,3+u*4,c,{alpha:1-u})}});
  place(k,'prop.test-bench',800,408,{scale:.55});place(k,'prop.red-toolbox',660,566,{scale:1.1});
  // house door
  k.rr(1040,150,170,392,5,'#e8ddc4',{stroke:INK,width:5});k.rr(1064,176,122,120,4,'#f6d97a',{stroke:INK,width:3});k.circle(1064,372,10,'#c9a02a',{stroke:INK,width:3});
  k.rr(1072,108,106,30,5,'#2a2438');k.text('HOUSE',1125,130,{size:20,weight:800,small:true,quiet:true});
  // cot and empties
  k.line([[945,540],[950,585]],INK,10);k.line([[1245,540],[1240,585]],INK,10);k.rr(930,500,335,48,14,'#5f7a4a',{stroke:INK,width:4});k.rr(1180,474,78,34,15,'#e6e0d0',{stroke:INK,width:3});for(let i=0;i<5;i++)k.line([[970+i*45,504],[958+i*45,544]],'#476038',8);
  for(const [x,y,a] of [[350,566,0],[378,574,0],[900,596,80],[1225,610,-75]])k.layer({x,y,rot:a},()=>{k.rr(-10,-40,20,40,6,'#3d7a4ecc',{stroke:INK,width:3});k.rect(-4,-56,8,17,'#3d7a4ecc')});
  // lamp
  k.line([[640,0],[640,46]],INK,5);k.poly([[610,46],[670,46],[696,82],[584,82]],'#4a5a6a',{stroke:INK,width:4});k.poly([[592,84],[688,84],[830,540],[450,540]],'#fff2b018');
  if(alarm&&Math.floor(k.t*3)%2)k.rect(0,0,1280,720,'#ff2a3a40');
}
// The house from outside, the garage door on the left. Stand people at y 660.
export function house(k){
  place(k,'set.twilight-garden',640,720);
  k.rr(70,330,420,270,4,'#b9a58a',{stroke:INK,width:5});k.poly([[50,336],[280,230],[510,336]],'#6a3a4a',{stroke:INK,width:5});
  k.rr(120,390,320,210,4,'#c9c6bb',{stroke:INK,width:4});for(let i=1;i<5;i++)k.line([[124,390+i*42],[436,390+i*42]],'#8f8c82',3);
  const glow=.35+.3*Math.sin(k.t*4);k.line([[124,596],[436,596]],PURPLE.hot,8);k.ellipse(280,604,200,26,'#c65bff',{alpha:glow*.5});
}
export const WORLDS={
  mushroom:{sky:['#1d0f4a','#d0609a'],ground:['#3f9e8a','#17524a'],flora:'#ff6a5a'},
  crystal:{sky:['#04143a','#3aa0c8'],ground:['#7a6ad0','#2c2466'],flora:'#9ff4ff'},
  candy:{sky:['#ff9ac8','#ffe6a8'],ground:['#8fe0c0','#3fa88a'],flora:'#ff4f8a'},
  goo:{sky:['#0e2a18','#a8c83a'],ground:['#6a3a8a','#2a1240'],flora:'#b6ff4a'}
};
const SETS={space:'set.nebula-space',orbit:'set.planet-orbit',moon:'set.moon-surface',bridge:'set.spaceship-bridge',ramp:'set.alien-boarding-ramp',socks:'set.sock-galaxy',station:'set.space-station-module',neptune:'set.neptune-parking'};
export const WORLD_NAMES=[...Object.keys(WORLDS),...Object.keys(SETS)];
// Any planet or dimension. Stand characters at y 640-670 on the ground worlds. scroll moves the plants for chases.
export function world(k,name,{scroll=0}={}){
  if(SETS[name]){place(k,SETS[name],640,720);return}
  const w=WORLDS[name];if(!w)throw Error(`Unknown world "${name}" (${WORLD_NAMES.join(' ')})`);
  k.bg(k.lin(0,0,0,560,...w.sky));
  for(let i=0;i<45;i++)k.circle(rnd(i,1)*1280,rnd(i,2)*300,1+rnd(i,3)*2.5,'#ffffff',{alpha:.3+.6*Math.abs(Math.sin(k.t+i))});
  place(k,'prop.ringed-world',1060,250,{scale:.6});k.circle(220,130,52,'#fff0d0');k.circle(205,118,12,'#e0cca8');
  const hill=(base,amp,color,seed)=>k.poly([[0,720],...Array.from({length:17},(_,i)=>[i*80,base-rnd(i,seed)*amp]),[1280,720]],color,{stroke:INK,width:3});
  hill(500,130,w.ground[1],4);hill(560,40,k.lin(0,520,0,720,...w.ground),8);
  for(let i=0;i<9;i++){const x=(((i*193-scroll)%1740)+1740)%1740-200,s=.55+rnd(i,9)*.6,y=545+(i%3)*9;
    k.layer({x,y,scale:s,rot:Math.sin(k.t*1.4+i)*2},()=>{
      if(name==='mushroom'){k.rr(-18,-130,36,134,16,'#f2e2c4',{stroke:INK,width:4});k.ctx.beginPath();k.ctx.ellipse(0,-125,92,70,0,Math.PI,0);k.ctx.closePath();k.ink(w.flora,{stroke:INK,width:4});for(const [a,b] of [[-45,-150],[5,-172],[48,-142]])k.circle(a,b,13,'#fff4dc')}
      else if(name==='crystal')for(const [dx,h,l] of [[-36,110,-22],[0,190,0],[38,130,24]])k.poly([[dx-20,0],[dx+l-16,-h+30],[dx+l,-h],[dx+l+16,-h+30],[dx+20,0]],w.flora,{stroke:INK,width:4,alpha:.9});
      else if(name==='candy'){k.line([[0,0],[0,-130]],'#ffffff',16);k.circle(0,-165,56,w.flora,{stroke:INK,width:4});k.arc(0,-165,36,0,TAU*.8,{stroke:'#ffffff',width:12});k.arc(0,-165,16,Math.PI,TAU*1.3,{stroke:'#ffffff',width:10})}
      else{const b=Math.sin(k.t*2+i)*10;k.line([[0,0],[16,-60],[-8,-110-b]],'#7a3a9a',18);k.circle(-8,-125-b,38,w.flora,{stroke:INK,width:4});k.circle(-8,-125-b,16,'#ffffff',{stroke:INK,width:3});k.circle(-4,-125-b,7,INK)}
    });
  }
}

// ---------- titles ----------
export const DISCLAIMER='FICTION · SYNTHETIC';
export function logo(k,x=640,y=250,scale=1){k.layer({x,y,scale},()=>{
  const s={font:'Anton',weight:400,stroke:INK,width:16};
  k.text('BRICK',0,0,{...s,size:150,fill:'#eaffb0'});k.text('AND SHORTY',0,118,{...s,size:104,fill:'#ffb03a'});
})}
export const disclaimer=(k,y=690)=>k.text(DISCLAIMER,1240,y,{size:22,weight:800,align:'right',stroke:INK,width:6});
// Full-screen opening title; draw on top from `from` to `to`.
export function titleCard(k,from,to,{number,title}){
  if(!k.on(from,to))return;
  k.bg('#0d0626');for(let i=0;i<70;i++)k.circle(rnd(i,1)*1280,rnd(i,2)*720,1+rnd(i,3)*2,'#ffffff',{alpha:.7});
  portal(k,640,320,{r:330,open:k.p(from,from+.8,'back'),squash:.85});
  logo(k,640,285,Math.max(.01,k.p(from+.2,from+.9,'back')));
  saucer(k,mix(-300,1600,k.p(from,to,'linear')),130,{scale:.45,smoke:.8});
  k.text(`EPISODE ${number}: ${title.toUpperCase()}`,640,610,{size:44,font:'Anton',weight:400,stroke:INK,width:9,alpha:k.p(from+.8,from+1.2)});
  disclaimer(k);
}
export function endCard(k,from,{next='Next time: something worse'}={}){
  if(k.t<from)return;
  k.bg('#0d0626');portal(k,640,300,{r:300,open:k.p(from,from+.6,'back'),squash:.85});logo(k,640,260,.85);
  k.text(next,640,560,{size:38,weight:800,stroke:INK,width:8,alpha:k.p(from+.6,from+1)});
  k.text('An original cartoon. Everyone in it is made up.',640,620,{size:26,weight:700,stroke:INK,width:6,alpha:k.p(from+.6,from+1)});
  disclaimer(k);
}

// ---------- sound (call from film.sound) ----------
export function theme(s,from,to,{gain=.5}={}){
  s.music({bpm:118,chords:'Em C Am B7',drums:{kick:'x.....x.x.......',snare:'....x.......x...',hat:'x.x.x.x.x.x.x.x.'},
    parts:[{voice:'bass',mode:'root',octave:2,pattern:'x.x..x..x.x..x..'},{voice:'strings',pattern:'x.......',gain:.3}],
    melody:[{voice:'whistle',notes:'B5:6 G5:2 E5:4 F#5:4 | G5:6 E5:2 C5:8 | E5:6 A5:2 C6:4 B5:4 | D#5:4 F#5:4 B5:8',loop:true}]},{from,to,gain});
}
const MOODS={garage:'music.caper-stroll',space:'music.dreamy-float',wonder:'music.documentary-wonder',chase:'music.chiptune-chase',danger:'music.kaiju-march',sneak:'music.noir-sneak',sad:'music.tender-piano',triumph:'music.epic-triumph'};
export function music(s,mood,from,to,{gain=.4}={}){const id=MOODS[mood];if(!id)throw Error(`Unknown music mood "${mood}" (${Object.keys(MOODS).join(' ')})`);s.music(asset(id).tune,{from,to,gain})}
// A short raspberry: a very low honk, different for each n.
export function fartSound(s,at,{gain=.6,n=0}={}){const len=.22+(n%3)*.12;s.q('goose_honk',at,{gain,rate:.24+(n%4)*.035,to:at+len,fadeOut:.08})}
export function gasSounds(s,lines,{gain=.35}={}){gasTimes(lines).forEach((at,n)=>fartSound(s,at,{gain,n}))}
export function portalSound(s,at,{gain=.45}={}){s.q('riser_short',Math.max(0,at-.5),{gain:gain*.6,to:at+.3});s.q('whoosh_fast',at,{gain});s.q('sonar_ping',at+.15,{gain:gain*.5,rate:1.8,to:at+1})}
export function saucerSound(s,from,to,{gain=.16}={}){s.bed('sub_hull_hum',from,to,gain,{fadeIn:.3,fadeOut:.4})}
export function burp(s,at,{gain=.5}={}){s.q('goose_honk',at,{gain,rate:.55,to:at+.35,fadeOut:.1})}
export function gulp(s,at,{gain=.5}={}){s.q('cork_pop',at,{gain:gain*.7});for(let i=1;i<4;i++)s.q('water_slosh',at+i*.22,{gain,rate:1.8,to:at+i*.22+.16})}
