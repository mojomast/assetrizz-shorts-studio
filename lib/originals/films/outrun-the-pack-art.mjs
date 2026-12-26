// OUTRUN THE PACK: shared cast, arenas, animals, game-show furniture and sound for every episode.
import {TAU,clamp,mix,rnd} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';

const INK='#1b2229';

// ---------- people ----------
// The adult cast. Spread into film.cast; speak with who:'dash'.
export const hostCast={dash:{name:'DASH',rig:asset('character.tv-host').rig,emotion:'excited'}};
export function host(k,x=640,y=690,scale=1.2,o={}){k.actor('dash',x,y,scale,{emotion:'excited',motion:'present',...o})}

// The contestants. They are drawn here, not rigged; speak with who:'Pip' and so on.
export const KIDS={
  Pip:{shirt:'#ff5d5d',pants:'#2f4f7f',skin:'#f2c29b',hair:'#8a4a20',style:'tuft'},
  Juno:{shirt:'#3ddc97',pants:'#4a3a6a',skin:'#8d5a3b',hair:'#1d1512',style:'puffs'},
  Mo:{shirt:'#4aa3ff',pants:'#3a3f4a',skin:'#c68a5e',hair:'#221a18',style:'cap'},
  Bea:{shirt:'#ffd23f',pants:'#7a3a4a',skin:'#ffd9bd',hair:'#e8a23a',style:'pigtails',glasses:true},
  Ozzy:{shirt:'#c77dff',pants:'#2f5a4a',skin:'#e0aa7e',hair:'#2a2a3a',style:'bowl'},
  Tuck:{shirt:'#ff9a3c',pants:'#38506a',skin:'#6f432c',hair:'#161010',style:'crop',glasses:true}
};
export const talking=(k,lines,who)=>lines.some(l=>l.who===who&&k.t>=l.from&&k.t<l.to);

// Feet at (x,y); scale 1 is about 250 px tall (face about y-180). pose: stand run jump cheer cower climb point sneak.
// face: happy scared determined surprised. phase offsets the animation so kids do not move in step.
export function kid(k,name,x,y,{scale=1,pose='stand',face,flip=false,talk=false,phase=0,shadow=true,alpha=1,rot=0}={}){
  const d=KIDS[name];if(!d)throw Error(`Unknown kid "${name}" (${Object.keys(KIDS).join(' ')})`);
  if(!['stand','run','jump','cheer','cower','climb','point','sneak'].includes(pose))throw Error(`Unknown pose "${pose}"`);
  const t=k.t+phase,run=pose==='run'||pose==='sneak',speed=pose==='sneak'?1.2:2.6,s=run?Math.sin(t*speed*TAU):0;
  const mood=face??({cower:'scared',run:'determined',cheer:'happy',jump:'surprised'}[pose]??'happy');
  const hop=pose==='jump'?-60*Math.abs(Math.sin(t*3)):pose==='cheer'?-18*Math.abs(Math.sin(t*7)):run?-8*Math.abs(Math.cos(t*speed*TAU)):Math.sin(t*2.2)*2;
  const lean=pose==='run'?9:pose==='sneak'?14:0,crouch=pose==='cower'?28:pose==='sneak'?14:0,shake=pose==='cower'?Math.sin(t*47)*2.5:0;
  const limb=(pts,color,w)=>{k.line(pts,INK,w+6);k.line(pts,color,w)};
  k.layer({x:x+shake,y,sx:(flip?-1:1)*scale,sy:scale,rot,alpha},()=>{
    if(shadow)k.ellipse(0,0,56,10,'#10102038');
    k.layer({y:hop},()=>{
      const hip=-78+crouch,sh=hip-66;
      // legs
      for(const side of [-1,1]){
        const step=run?s*side:0,foot=[side*18+step*38,-8-Math.max(0,step*side)*26],knee=[side*16+step*20+(pose==='cower'?side*20:0),(hip+foot[1])/2];
        limb([[side*14,hip],knee,foot],d.pants,20);k.ellipse(foot[0]+7,foot[1]+4,18,10,'#f4f4f4',{stroke:INK,width:3});
      }
      k.layer({y:hip,rot:lean},()=>k.layer({y:-hip},()=>{
        // arms
        const arms={stand:[[-42,sh+58],[42,sh+58]],run:[[-46+s*34,sh+34-s*20],[46+s*34,sh+34+s*20]],jump:[[-58,sh-40],[58,sh-40]],
          cheer:[[-46,sh-62+Math.sin(t*9)*8],[46,sh-62-Math.sin(t*9)*8]],cower:[[-20,sh-18],[20,sh-18]],climb:[[-30,sh-70+Math.sin(t*6)*22],[30,sh-70-Math.sin(t*6)*22]],
          point:[[-42,sh+58],[88,sh+4]],sneak:[[40,sh+34],[58,sh+22]]}[pose];
        arms.forEach(([hx,hy],i)=>{const side=i?1:-1,a=[side*26,sh+14],elbow=[(a[0]+hx)/2+side*12,(a[1]+hy)/2+8];limb([a,elbow,[hx,hy]],d.shirt,15);k.circle(hx,hy,10,d.skin,{stroke:INK,width:3})});
        k.rr(-31,sh,62,72,20,d.shirt,{stroke:INK,width:3});
        k.rr(-17,sh+20,34,30,5,'#ffffff',{stroke:INK,width:2});k.layer({sx:flip?-1:1},()=>k.text(String(Object.keys(KIDS).indexOf(name)+1),0,sh+43,{size:24,font:'Archivo Black',weight:400,fill:INK,quiet:true}));
        // head
        k.layer({y:sh-40},()=>{
          if(d.style==='puffs')for(const q of [-1,1])k.circle(q*44,-30,22,d.hair,{stroke:INK,width:3});
          if(d.style==='pigtails')for(const q of [-1,1])k.ellipse(q*54,8+Math.sin(t*5+q)*3,13,26,d.hair,{stroke:INK,width:3});
          k.circle(0,0,46,d.skin,{stroke:INK,width:3});
          const hair=(pts)=>k.poly(pts,d.hair,{stroke:INK,width:3});
          if(d.style==='tuft')hair([[-46,-4],[-40,-36],[-14,-50],[-2,-66],[8,-50],[36,-42],[46,-8],[24,-24],[-4,-28],[-30,-20]]);
          else if(d.style==='bowl')hair([[-48,4],[-44,-30],[-22,-50],[22,-50],[44,-30],[48,4],[38,-18],[-38,-18]]);
          else if(d.style==='cap'){hair([[-46,-8],[-40,-20],[-30,-4]]);k.ctx.beginPath();k.ctx.arc(0,-16,46,Math.PI,0);k.ctx.closePath();k.ink(d.shirt,{stroke:INK,width:3});k.rr(14,-22,56,11,5,d.shirt,{stroke:INK,width:3})}
          else hair([[-46,-6],[-40,-34],[-18,-49],[18,-49],[40,-34],[46,-6],[28,-30],[-28,-30]]);
          const wide=mood==='scared'||mood==='surprised';
          for(const q of [-1,1]){const ex=q*16+5,blink=Math.sin(t*1.7+q*0)>.985;
            k.ellipse(ex,-4,wide?11:8,blink?1.5:wide?13:9,'#ffffff',{stroke:INK,width:2});if(!blink)k.circle(ex+2,-3,wide?3.5:4.5,INK);
            const tilt=mood==='determined'?q*-6:mood==='scared'?q*6:0;k.line([[ex-10,-21-tilt],[ex+10,-21+tilt]],INK,4);
            if(d.glasses)k.circle(ex,-4,15,null,{stroke:INK,width:3});
          }
          const open=talk?5+Math.abs(Math.sin(t*17))*9:0;
          if(open||wide)k.ellipse(5,21,10,open||11,'#5a1f24',{stroke:INK,width:2.5});
          else if(mood==='happy'){k.ctx.beginPath();k.ctx.arc(5,14,15,.15*Math.PI,.85*Math.PI);k.ink(null,{stroke:INK,width:4})}
          else k.line([[-7,23],[5,20],[17,23]],INK,4);
          if(mood==='scared')k.ellipse(-36,-12+((t*40)%26),4,7,'#8fd8ff');
        });
      }));
    });
  });
}
// A group of kids side by side. o may be a function (name,i) => options.
export function team(k,names,x,y,{gap=130,...o}={},per){names.forEach((n,i)=>kid(k,n,x+(i-(names.length-1)/2)*gap,y,{phase:i*.37,...o,...per?.(n,i)}))}

// ---------- the packs ----------
export const PACKS={
  wolves:{name:'TIMBER WOLVES',label:'WOLVES',danger:5,color:'#8a97b0',arena:'wolves'},
  lions:{name:'PRIDE OF LIONS',label:'LIONS',danger:5,color:'#d8952f',arena:'lions'},
  crocs:{name:'BASK OF CROCODILES',label:'CROCS',danger:5,color:'#4f8a3c',arena:'crocs'},
  hyenas:{name:'CACKLE OF HYENAS',label:'HYENAS',danger:4,color:'#b08a5a',arena:'lions'},
  geese:{name:'GAGGLE OF GEESE',label:'GEESE',danger:2,color:'#e8e8e8',arena:'geese'}
};
// Every animal: feet at (x,y), faces right (flip for left), scale 1 about 260 px long.
// run 0..1 gallops; mouth 0..1 opens the jaws; phase offsets the gait.
function beast(k,x,y,{scale=1,flip=false,run=0,mouth=0,phase=0,alpha=1},c){
  const t=k.t+phase,g=t*2.4*TAU,bob=run?Math.sin(g*2)*7*run:Math.sin(t*2)*2;
  const limb=(pts,color,w)=>{k.line(pts,INK,w+6);k.line(pts,color,w)};
  const leg=(lx,o,color)=>{const s=Math.sin(g+o)*run,lift=Math.max(0,Math.cos(g+o))*run*22;limb([[lx,-92+bob],[lx+s*22+(lx<0?-10:6),-48],[lx+s*48,-9-lift]],color,21);k.ellipse(lx+s*48+9,-7-lift,17,9,color,{stroke:INK,width:3})};
  k.layer({x,y,sx:(flip?-1:1)*scale,sy:scale,alpha},()=>{
    k.ellipse(0,0,130,13,'#10102040');
    leg(-62,Math.PI,c.shade);leg(62,.6+Math.PI,c.shade);
    // tail
    const wag=Math.sin(t*5)*10;limb([[-92,-118+bob],[-132,-126+bob+wag*.5],[-160,c.tailY+bob+wag]],c.coat,c.tailWidth);
    if(c.tuft)k.ellipse(-166,c.tailY+bob+wag,18,13,c.tuft,{stroke:INK,width:3});
    k.ellipse(0,-112+bob,108,54,c.coat,{stroke:INK,width:4});k.ellipse(6,-88+bob,70,24,c.belly);
    c.marks?.(k,bob);
    leg(-70,0,c.coat);leg(72,.6,c.coat);
    k.layer({x:96,y:-160+bob+(run?Math.sin(g)*4:0)},()=>{
      c.mane?.(k,t);
      for(const q of [-1,1])c.ear==='round'?k.circle(q*26+4,-40,17,c.coat,{stroke:INK,width:4}):k.poly([[q*24-16,-28],[q*32,-78],[q*24+20,-30]],c.coat,{stroke:INK,width:4});
      k.circle(8,-4,46,c.coat,{stroke:INK,width:4});
      const drop=mouth*30;
      if(mouth>.02){k.poly([[24,12],[c.snout,16],[c.snout-6,22+drop],[30,32+drop*.7]],'#5a1f24',{stroke:INK,width:4});for(let i=0;i<4;i++){const tx=40+i*(c.snout-52)/3;k.poly([[tx,14],[tx+6,25],[tx+12,15]],'#ffffff')}}
      k.rr(26,-8+0,c.snout-18,26,13,c.muzzle,{stroke:INK,width:4});
      k.ellipse(c.snout+7,-4,11,9,INK);
      k.rr(24,18+drop,c.snout-34,13,7,c.muzzle,{stroke:INK,width:3});
      for(const ex of [2,32]){k.ellipse(ex,-18,8,7,c.eye,{stroke:INK,width:2});k.ellipse(ex+2,-18,2.5,6,INK);k.line([[ex-11,-31],[ex+11,-24]],INK,5)}
    });
  });
}
export const wolf=(k,x,y,o={})=>beast(k,x,y,o,{coat:'#8a93a8',shade:'#5c6478',belly:'#c9cfdc',muzzle:'#b9c0d0',eye:'#ffd23f',snout:84,tailY:-104,tailWidth:28});
export const hyena=(k,x,y,o={})=>beast(k,x,y,o,{coat:'#c09a66',shade:'#8a6a44',belly:'#e0c79c',muzzle:'#5a4636',eye:'#ffb02e',snout:70,ear:'round',tailY:-78,tailWidth:14,tuft:'#3a2c22',
  marks:(k,bob)=>{for(let i=0;i<9;i++)k.ellipse(-70+i*17,-128+bob+rnd(i,4)*34,7,6,'#6a4c30')}});
export const lion=(k,x,y,o={})=>beast(k,x,y,o,{coat:'#e3a94a',shade:'#b57e2e',belly:'#f6d79a',muzzle:'#f6e0b4',eye:'#c8f06a',snout:68,ear:'round',tailY:-150,tailWidth:11,tuft:'#7a3f18',
  mane:o.lioness?undefined:(k,t)=>k.star(0,-4,82+Math.sin(t*3)*2,'#8a4a1c',{points:15,inner:.74,stroke:INK,width:4})});
// Long, low and patient. swim hides the legs and belly below the waterline at y.
export function croc(k,x,y,{scale=1,flip=false,run=0,mouth=0,phase=0,swim=false,alpha=1}={}){
  const t=k.t+phase,g=t*2*TAU,sway=Math.sin(t*3)*8;
  k.layer({x,y,sx:(flip?-1:1)*scale,sy:scale,alpha},()=>{
    const coat='#5a9a44',dark='#3c6e30',jaw=mouth*42;
    if(!swim){k.ellipse(0,0,170,13,'#10102040');for(const [lx,o] of [[-60,0],[62,Math.PI]]){const s=Math.sin(g+o)*run*24;k.line([[lx,-38],[lx+s,-6]],INK,30);k.line([[lx,-38],[lx+s,-6]],dark,23);k.ellipse(lx+s+10,-5,20,8,dark,{stroke:INK,width:3})}}
    k.poly([[-60,-78],[-150,-58+sway*.4],[-245,-46+sway],[-150,-22+sway*.3],[-60,-24]],coat,{stroke:INK,width:4});
    k.rr(-85,-84,180,66,32,coat,{stroke:INK,width:4});
    if(!swim)k.rr(-55,-38,130,18,9,'#cfe08a');
    for(let i=0;i<9;i++){const sx=-170+i*27,yy=i<4?-54+sway*(1-i/4)*.6-i*7:-82;k.poly([[sx-11,yy],[sx,yy-19],[sx+11,yy]],dark,{stroke:INK,width:3})}
    k.layer({x:80,y:-56},()=>{
      k.layer({rot:mouth*17},()=>{k.poly([[0,4],[140,8],[136,26],[0,30]],'#cfe08a',{stroke:INK,width:4});for(let i=0;i<6;i++)k.poly([[36+i*18,8],[41+i*18,-4],[46+i*18,8]],'#ffffff',{stroke:INK,width:1.5})});
      if(mouth>.02)k.poly([[10,2],[120,4-jaw*.5],[110,10+jaw*.5]],'#8a2f38');
      k.layer({rot:-mouth*17},()=>{k.poly([[-10,-28],[52,-20],[148,-14],[150,6],[0,8]],coat,{stroke:INK,width:4});for(let i=0;i<6;i++)k.poly([[30+i*19,6],[36+i*19,19],[42+i*19,6]],'#ffffff',{stroke:INK,width:1.5});k.ellipse(140,-16,9,7,dark,{stroke:INK,width:2});
        k.circle(22,-32,17,coat,{stroke:INK,width:4});k.circle(25,-34,9,'#ffd23f',{stroke:INK,width:2});k.ellipse(27,-34,2.5,8,INK);k.line([[6,-48],[40,-42]],INK,5)});
    });
    if(swim){k.rr(-260,-24,500,50,20,'#2f6f8ac8');for(let i=0;i<7;i++)k.line([[-250+i*72+sway,-24],[-215+i*72+sway,-24]],'#bfe8ff',4)}
  });
}
export function goose(k,x,y,{scale=1,flip=false,run=0,mouth=0,phase=0}={}){
  place(k,'creature.goose-hero',x,y+(run?-Math.abs(Math.sin((k.t+phase)*11))*12*run:0),{scale:scale*.45,flip,pose:mouth>.3?'honk':run?'walk':'stand'});
}
const ANIMALS={wolves:wolf,lions:lion,crocs:croc,hyenas:hyena,geese:goose};
export function animal(k,pack,x,y,o){const fn=ANIMALS[pack];if(!fn)throw Error(`Unknown pack "${pack}" (${Object.keys(PACKS).join(' ')})`);fn(k,x,y,o)}
// count animals in a loose formation trailing back from the leader at (x,y). Back rows are smaller and drawn first.
export function pack(k,id,x,y,{count=5,gap=150,depth=26,scale=1,flip=false,run=0,mouth,lioness=true,...o}={}){
  const list=Array.from({length:count},(_,i)=>({i,x:x-(flip?-1:1)*(i*gap+rnd(i,6)*40)*scale,y:y-(i%3)*depth*scale})).sort((a,b)=>a.y-b.y);
  for(const a of list)animal(k,id,a.x,a.y,{...o,scale:scale*(1-(a.i%3)*.09),flip,run,phase:a.i*.29,lioness:lioness&&a.i>0,mouth:mouth??Math.max(0,Math.sin(k.t*3+a.i*2.1))*.7});
}
// Glowing eyes in the dark before the pack shows itself.
export function eyes(k,points,{color='#ffd23f'}={}){points.forEach(([x,y],i)=>place(k,'creature.eyeshine',x,y,{color,alpha:clamp(Math.sin(k.t*1.3+i*2.4)*4+3)}))}

// ---------- places ----------
export function studio(k,{lights=true}={}){
  place(k,'set.local-tv-stage',640,720);
  if(!lights)return;
  for(let i=0;i<22;i++){const on=(Math.floor(k.t*2)+i)%2;k.circle(30+i*58,704,9,on?'#fff3a8':'#c79a2a',{stroke:INK,width:2})}
  for(const [x,d] of [[150,1],[1130,-1]])k.poly([[x,-20],[x+d*90+Math.sin(k.t*1.4)*150,600],[x+d*250+Math.sin(k.t*1.4)*150,600]],'#ffffff1c');
}
const pine=(k,x,y,s,color)=>k.layer({x,y,scale:s},()=>{k.rect(-12,-40,24,44,'#2a1c18');for(let i=0;i<4;i++)k.poly([[-95+i*16,-30-i*62],[0,-150-i*62],[95-i*16,-30-i*62]],color)});
// The escape course for each pack. Stand kids and animals at y 600-640. scroll moves the foreground right to left for chases.
// In 'crocs', y 580 and up is water (croc with swim:true at about y 560) and below it is the bank.
export function arena(k,name,{scroll=0}={}){
  const loop=(x,span=1600)=>(((x-scroll)%span)+span)%span-160;
  if(name==='wolves'){
    k.bg(k.lin(0,0,0,600,'#0e1440','#3a4a80'));k.circle(1010,140,66,'#f4f1d8');k.circle(1010,140,150,k.rad(1010,140,150,'#f4f1d855','#f4f1d800'));
    for(let i=0;i<40;i++)k.circle(rnd(i,1)*1280,rnd(i,2)*280,1+rnd(i,3)*2,'#ffffff',{alpha:.4+.5*Math.abs(Math.sin(k.t+i))});
    for(let i=0;i<14;i++)pine(k,loop(i*117)*1,500,.75+rnd(i,4)*.3,'#1d3350');
    k.rect(0,495,1280,225,k.lin(0,495,0,720,'#c4d2ee','#7d8fbe'));
    for(let i=0;i<5;i++)pine(k,loop(i*330+90),560,1.15,'#122238');
    for(let i=0;i<60;i++)k.circle((rnd(i,5)*1280+k.t*22)%1280,(rnd(i,6)*720+k.t*(40+rnd(i,7)*50))%720,2+rnd(i,8)*2,'#ffffffb0');
  }else if(name==='lions'){
    place(k,'set.mesa-desert',640,720);
    for(let i=0;i<4;i++)k.layer({x:loop(i*410+60),y:520+i%2*16,scale:.9+rnd(i,4)*.35},()=>{k.line([[0,0],[4,-120],[-40,-175]],'#5a3a22',14);k.line([[4,-120],[52,-180]],'#5a3a22',10);k.ellipse(-42,-188,86,24,'#56702c',{stroke:INK,width:3});k.ellipse(56,-192,96,26,'#66822f',{stroke:INK,width:3})});
    for(let i=0;i<50;i++){const x=loop(i*71,1500),y=545+rnd(i,9)*170;k.line([[x-7,y],[x-2,y-26-rnd(i,3)*20],[x+2,y],[x+9,y-22]],'#a8742c',4)}
  }else if(name==='crocs'){
    place(k,'set.lily-pond-evening',640,720);
    k.rect(0,500,1280,220,k.lin(0,500,0,720,'#3f8a9a','#15404f'));
    for(let i=0;i<30;i++){const x=loop(i*137+k.t*30,1500),y=510+rnd(i,2)*70;k.line([[x,y],[x+34+rnd(i,3)*40,y]],'#bfe8ff70',3)}
    for(let i=0;i<22;i++){const x=loop(i*83,1700),h=50+rnd(i,4)*70;k.line([[x,540],[x+Math.sin(k.t*1.5+i)*7,540-h]],'#2f5a2a',5);k.ellipse(x+Math.sin(k.t*1.5+i)*7,540-h,7,17,'#6a4424')}
    k.rect(0,580,1280,140,k.lin(0,580,0,720,'#8a6a44','#4a3524'));k.line([[0,580],[1280,580]],'#c9a878',7);
    for(let i=0;i<26;i++)k.ellipse(loop(i*71,1500),600+rnd(i,9)*110,8+rnd(i,3)*14,4+rnd(i,3)*4,'#3a2a1c90');
  }else if(name==='geese'){
    place(k,'set.city-park',640,720);
  }else throw Error(`Unknown arena "${name}" (wolves lions crocs geese)`);
}
// The way out: feet of the arch at (x,y), about 300 px tall. open 0..1.
export function exitGate(k,x,y,{open=0,scale=1}={}){
  k.layer({x,y,scale},()=>{
    k.rr(-112,-290,224,292,16,open>.05?'#fff6c8':'#20303a',{stroke:INK,width:6});
    for(const q of [-1,1]){const w=104*(1-open*.85);k.rr(q<0?-106:106-w,-280,w,278,6,'#2f9e63',{stroke:INK,width:4})}
    k.rr(-90,-348,180,54,10,'#1f7a48',{stroke:'#ffffff',width:4});k.text('SAFE ZONE',0,-311,{size:28,font:'Anton',weight:400});
    for(let i=0;i<9;i++)k.circle(-100+i*25,-290,6,(Math.floor(k.t*4)+i)%2?'#fff3a8':'#8a6a1a');
  });
}

// ---------- show furniture ----------
export const LOGO='OUTRUN THE PACK';
export function logo(k,x=640,y=300,scale=1){
  k.layer({x,y,scale},()=>{
    k.star(0,0,450,'#ff3d6e',{points:22,inner:.74,stroke:INK,width:6});k.rr(-360,-112,720,214,36,'#ffd23f',{stroke:INK,width:9});
    k.text('OUTRUN',0,-20,{size:100,font:'Anton',weight:400,fill:INK});k.text('THE PACK',0,82,{size:92,font:'Anton',weight:400,fill:'#ffffff',stroke:INK,width:10});
    for(const q of [-1,1])for(const [dx,dy,r] of [[0,12,24],[-26,-18,11],[-4,-30,11],[20,-22,11]])k.circle(q*310+dx,dy+r*0,r,INK);
  });
}
// Full-screen opening title. Draw it on top from `from` to `to`.
export function titleCard(k,from,to,{number,title}){
  if(!k.on(from,to))return;const u=k.p(from,from+.7,'back');
  k.bg('#2a1466');k.rays(640,300,'#3d1f8f',{count:18,speed:.03});
  logo(k,640,295,Math.max(.01,u));
  k.kinetic(`EPISODE ${number}: ${title.toUpperCase()}`,640,560,{start:from+.8,size:44,font:'Anton',weight:400,fill:'#ffffff',stroke:INK,width:8,style:'rise'});
  k.confetti(from+.55,{x:640,y:300});
}
// Spinning selector. Spins from `from`, lands on `pick` at `land` and stays. packs are PACKS ids.
export function wheel(k,{x=640,y=330,r=250,from,land,pick,packs=['wolves','geese','lions','crocs','hyenas']}){
  const n=packs.length,i=packs.indexOf(pick);if(i<0)throw Error(`"${pick}" is not on the wheel`);
  const step=360/n,u=k.p(from,land,'out'),angle=u*(360*5-(i+.5)*step);
  k.layer({x,y},()=>{
    k.circle(0,0,r+18,'#ffd23f',{stroke:INK,width:6});
    k.layer({rot:angle-90},()=>packs.forEach((p,j)=>{
      const c=k.ctx;c.beginPath();c.moveTo(0,0);c.arc(0,0,r,j*step*Math.PI/180,(j+1)*step*Math.PI/180);c.closePath();k.ink(PACKS[p].color,{stroke:INK,width:4});
      k.layer({rot:(j+.5)*step},()=>k.text(PACKS[p].label,r*.6,10,{size:30,font:'Anton',weight:400,fill:INK,small:true,quiet:true}));
    }));
    k.circle(0,0,36,'#ff3d6e',{stroke:INK,width:5});
    for(let j=0;j<16;j++){const a=j/16*TAU;k.circle(Math.cos(a)*(r+9),Math.sin(a)*(r+9),5,(Math.floor(k.t*5)+j)%2?'#ffffff':'#c79a2a')}
    k.poly([[-26,-r-40],[26,-r-40],[0,-r+22]],'#ff3d6e',{stroke:INK,width:5});
  });
  k.burst(x,y,land,{color:'#ffffff',r0:r,r1:r+150,count:18,width:10});
}
// Big warning card: pack name and 1-5 danger paws.
export function packCard(k,id,from,to,{x=640,y=130}={}){
  const u=k.inOut(from,to);if(u<=0)return;const p=PACKS[id];
  k.layer({x,y,scale:u},()=>{
    k.rr(-300,-70,600,150,20,'#15151fee',{stroke:p.color,width:8});
    k.text(p.name,0,-6,{size:54,font:'Anton',weight:400,max:560});k.text('DANGER',-150,52,{size:26,weight:800,fill:'#ff5a4a'});
    for(let i=0;i<5;i++){const px=-40+i*54;for(const [dx,dy,r] of [[0,6,12],[-13,-9,5.5],[0,-14,5.5],[13,-9,5.5]])k.circle(px+dx,42+dy,r,i<p.danger?'#ff5a4a':'#44445a')}
  });
}
// Countdown clock, top right. `seconds` shown at `from`, reaching 0 at `to`.
export function clock(k,from,to,{seconds=60,x=1180,y=86}={}){
  if(!k.on(from,to+1.2))return;const u=clamp((k.t-from)/(to-from)),left=Math.ceil(seconds*(1-u)),hot=u>.75;
  k.layer({x,y,scale:hot?1+.06*Math.abs(Math.sin(k.t*6)):1},()=>{
    k.circle(0,0,62,'#15151f',{stroke:'#ffffff',width:5});
    k.arc(0,0,49,-Math.PI/2,-Math.PI/2+TAU*(1-u),{stroke:hot?'#ff5a4a':'#3ddc97',width:12});
    k.text(String(left),0,17,{size:48,font:'Anton',weight:400});
  });
}
// Who is still running, across the top. status: {Pip:'in'|'safe'}.
export function hud(k,names,status={},{y=56,x=640}={}){
  names.forEach((n,i)=>{const bx=x+(i-(names.length-1)/2)*200,safe=status[n]==='safe';
    k.rr(bx-92,y-32,184,58,14,safe?'#1f7a48':'#15151fe0',{stroke:safe?'#ffffff':KIDS[n].shirt,width:4});
    k.circle(bx-64,y-3,16,KIDS[n].skin,{stroke:INK,width:3});k.ellipse(bx-64,y-14,17,8,KIDS[n].hair);
    k.text(n.toUpperCase(),bx-38,y-6,{size:22,weight:800,align:'left'});k.text(safe?'SAFE!':'RUNNING',bx-38,y+18,{size:19,weight:700,align:'left',fill:safe?'#d8ffe8':'#ffd23f'});
  });
}
// A rubber stamp that slams on, e.g. 'ESCAPED!'.
export function stamp(k,text,at,{x=640,y=300,color='#3ddc97',dur=2.2,size=130}={}){
  if(!k.on(at,at+dur))return;const u=k.p(at,at+.25,'expoIn');
  k.layer({x,y,scale:mix(2.4,1,u),rot:-9,alpha:clamp((k.t-at)*8)},()=>{const w=k.measure(text,{size,font:'Anton',weight:400})+70;
    k.rr(-w/2,-size*.72,w,size*1.28,18,'#15151fee',{stroke:color,width:10});k.text(text,0,size*.34,{size,font:'Anton',weight:400,fill:color})});
  k.ring(x,y,at+.25,{color,r:520,width:22});
}
// The prize podium: the winners cheer on it. y is the floor.
export function podium(k,names,{x=640,y=580,talk}={}){
  names.forEach((n,i)=>{const px=x+(i-(names.length-1)/2)*230,h=i===Math.floor(names.length/2)?130:90;
    k.rr(px-100,y-h,200,h+10,10,['#ff3d6e','#ffd23f','#4aa3ff'][i%3],{stroke:INK,width:5});
    kid(k,n,px,y-h,{pose:'cheer',phase:i*.3,talk:talk===n,shadow:false});
  });
}
// Closing card with a trophy line and a teaser.
export function endCard(k,from,{prize,next}){
  if(k.t<from)return;
  k.bg('#2a1466');k.rays(640,280,'#3d1f8f',{count:18,speed:.03});logo(k,640,250,.72*k.p(from,from+.6,'back'));
  k.kinetic(`PRIZE: ${prize}`,640,480,{start:from+.6,size:44,font:'Anton',weight:400,fill:'#ffd23f',stroke:INK,width:8});
  k.kinetic(next,640,560,{start:from+1.2,size:34,weight:800,fill:'#ffffff',stroke:INK,width:6,style:'rise'});
}

// ---------- sound (call from film.sound) ----------
// The show's own jingle: use it under the title and the end card.
export function theme(s,from,to,{gain=.55}={}){
  s.music({bpm:132,chords:'C F Am G',drums:{kick:'x...x...x...x...',clap:'....x.......x...',hat:'..x...x.',tamb:'x.x.x.x.'},
    parts:[{voice:'bass',mode:'root',octave:2,pattern:'x..x..x.x..x..x.'},{voice:'organ',pattern:'..x...x.',gain:.3}],
    melody:[{voice:'brass',notes:'G4:2 C5:2 E5:2 G5:4 E5:2 G5:4 | A5:2 G5:2 F5:2 A5:4 F5:2 C5:4',loop:true}]},{from,to,gain});
}
// mood: thinking villain chase bonus winner
export function music(s,mood,from,to,{gain=.45}={}){
  const id={thinking:'music.gameshow-thinking',villain:'music.gameshow-villain',chase:'music.chiptune-chase',bonus:'music.gameshow-bonus',winner:'music.gameshow-winner'}[mood];
  if(!id)throw Error(`Unknown music mood "${mood}"`);
  s.music(asset(id).tune,{from,to,gain});
}
export function wheelSound(s,from,land){for(let t=from,gap=.09;t<land-.1;t+=gap,gap*=1.09)s.q('gameshow_wheel_tick',t,{gain:.3,to:t+.09});s.q('gameshow_reveal',land,{gain:.5})}
export function countdown(s,to,n=5){for(let i=n;i>0;i--)s.q('gameshow_timer',to-i,{gain:.45});s.q('gameshow_time_up',to,{gain:.4})}
// A pitched-down honk reads as a growl; geese honk as themselves.
export function call(s,id,at,{gain=.45}={}){
  if(id==='geese')s.q('goose_honk',at,{gain});
  else if(id==='hyenas')for(let i=0;i<4;i++)s.q('goose_honk',at+i*.16,{gain:gain*.7,rate:1.5-i*.08,to:at+i*.16+.15});
  else s.q('goose_honk',at,{gain:gain*1.2,rate:id==='lions'?.24:id==='crocs'?.18:.38});
}
export function escaped(s,at){s.q('gameshow_correct',at,{gain:.55});s.q('crowd_cheer',at+.2,{gain:.45})}
export function footsteps(s,from,to,{gain=.3,recipe='footstep_grass'}={}){for(let t=from;t<to;t+=.24)s.q(recipe,t,{gain,pan:Math.sin(t*9)*.3})}
