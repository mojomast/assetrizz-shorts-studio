// PAWN OF THE DEAD art: a dusty Nevada strip-mall pawn shop, its merchandise, black ooze and reality-TV furniture.
import {place} from '../../assets/index.mjs';
import {rnd,TAU,clamp,mix} from '../cine.mjs';

const INK='#1a120c';

// Interior of Harlan's Pawn: pegboard walls of junk, shelves, a barred window onto the desert glare.
export function pawnInterior(k,{night=false}={}){
  k.rect(-200,-200,1680,1120,k.lin(0,0,0,720,night?'#2a2118':'#6b5136','#3a2a1c'));
  // pegboard
  k.rect(0,60,1280,470,'#5a4630');
  for(let y=78;y<520;y+=26)for(let x=14;x<1280;x+=26)k.circle(x+((y/26)%2)*13,y,2.2,'#2c2016',{alpha:.7});
  // shelves
  for(const y of [210,360]){k.rect(0,y,1280,14,'#8a6238',{stroke:INK,width:3});k.rect(0,y+14,1280,6,'#3a2616')}
  // junk on shelves
  const junk=['#b5462f','#3d6f8c','#c9a24a','#6d8a4a','#8c5a8a','#cfc3a4','#444a55'];
  for(let s=0;s<2;s++){const y=s?360:210;for(let i=0;i<14;i++){const x=30+i*92+rnd(i,s+3)*20,h=34+rnd(i,s+7)*46,w=30+rnd(i,s+9)*36,c=junk[(i+s*3)%junk.length];
    if(i%4===0){k.rr(x,y-h,w,h,6,c,{stroke:INK,width:3});k.rect(x+6,y-h+10,w-12,8,'#ffffff55')}
    else if(i%4===1){k.ellipse(x+w/2,y-h/2,w/2,h/2,c,{stroke:INK,width:3})}
    else if(i%4===2){k.poly([[x,y],[x+w,y],[x+w*.8,y-h],[x+w*.2,y-h]],c,{stroke:INK,width:3})}
    else {k.rr(x,y-h*.6,w*1.2,h*.6,4,c,{stroke:INK,width:3});k.circle(x+w*.3,y-h*.3,5,'#222');k.circle(x+w*.8,y-h*.3,5,'#222')}}}
  // hanging guitars on the pegboard between shelves
  for(const [x,c] of [[150,'#a8342a'],[1110,'#2d4f7a'],[1000,'#c8a24b']])guitarHang(k,x,250,c);
  // barred window, desert light
  k.rect(520,80,250,120,night?'#1b2340':'#f3d79a',{stroke:'#2a1c10',width:8});
  if(!night){k.poly([[520,200],[600,80],[660,80],[560,200]],'#fff4cf',{alpha:.35})}
  for(let x=545;x<770;x+=36)k.rect(x,80,6,120,'#1d140d');
  k.rect(520,136,250,6,'#1d140d');
  // floor
  k.rect(-200,600,1680,320,k.lin(0,600,0,720,'#5b4632','#3b2c1f'));
  for(let i=-10;i<24;i++)k.line([[640+i*40,600],[640+i*120,920]],'#00000033',2);
  for(let i=0;i<5;i++){const y=600+i*i*6+8;k.line([[-200,y],[1480,y]],'#00000022',2)}
  // neon PAWN sign in window glow
  neon(k,645,52,'PAWN',night);
}
function guitarHang(k,x,y,c){
  k.layer({x,y,rot:-12},()=>{
    k.ellipse(0,30,34,42,c,{stroke:INK,width:3});k.ellipse(0,-8,26,30,c,{stroke:INK,width:3});
    k.rect(-5,-120,10,100,'#5a3a20',{stroke:INK,width:2});k.rect(-9,-146,18,28,'#3a2414',{stroke:INK,width:2});
    k.circle(0,22,9,'#1a100a');
  });
}
export function neon(k,x,y,text,night=false){
  const flick=Math.sin(k.t*23)>.93?.55:1;
  k.rr(x-110,y-34,220,62,10,'#120c10',{stroke:'#3a2a30',width:4});
  k.text(text,x,y+14,{size:46,font:'Anton',weight:400,fill:'#ff4f7a',alpha:flick,stroke:'#ff9fbb',width:1});
  k.circle(x,y,120,k.rad(x,y,120,'#ff3f6a44','#ff3f6a00'),{blend:'screen',alpha:flick*(night?1:.6)});
}

// Glass display counter across the foreground. top = y of the glass top.
export function glassCounter(k,{top=470,ooze=[]}={}){
  // back face / inside of case
  k.rect(-40,top,1360,250,'#2b3a40');
  k.rect(-40,top,1360,250,k.lin(0,top,0,top+250,'#6f8f9644','#1a262a'));
  // items inside the case
  for(let i=0;i<9;i++){const x=20+i*150;k.rr(x,top+70,90,60,6,['#c9a24a','#8a8f99','#b5462f','#3d6f8c'][i%4],{stroke:INK,width:3,alpha:.85});k.rect(x+10,top+140,70,14,'#f4ecd0',{alpha:.8})}
  // glass front sheen
  k.rect(-40,top+18,1360,232,'#bfe6ee',{alpha:.13});
  for(let i=0;i<4;i++)k.poly([[120+i*330,top+250],[200+i*330,top+250],[330+i*330,top+18],[250+i*330,top+18]],'#ffffff',{alpha:.07});
  // top slab
  k.rect(-40,top-16,1360,36,'#d9f1f4',{alpha:.55,stroke:'#eafcff',width:2});
  k.rect(-40,top+18,1360,8,'#8fb3ba');
  k.rect(-40,top+236,1360,30,'#4a3220',{stroke:INK,width:3});
  // ooze puddles on the glass: [{x,r,a}]
  for(const o of ooze)oozePuddle(k,o.x,top-2,o.r,o.a??1);
}
// Glossy black ooze puddle, origin centre.
export function oozePuddle(k,x,y,r=60,a=1){
  if(a<=0)return;
  k.layer({x,y,alpha:a},()=>{
    k.ellipse(0,0,r,r*.26,'#0b0d0a');
    k.ellipse(-r*.3,-r*.05,r*.5,r*.12,'#1d2418');
    k.ellipse(-r*.35,-r*.07,r*.18,r*.04,'#6f8a4a',{alpha:.7});
    for(let i=0;i<4;i++){const dx=(rnd(i,41)-.5)*r*1.8;k.circle(dx,r*.2+rnd(i,42)*6,3+rnd(i,43)*4,'#0b0d0a')}
  });
}
// Drips falling from a point (a chin, a hand). phase offsets.
export function drips(k,x,y,{n=3,len=70,color='#0b0d0a',speed=.7}={}){
  for(let i=0;i<n;i++){const u=((k.t*speed+i/n)%1),dx=(i-(n-1)/2)*9;k.ellipse(x+dx,y+u*len,3.2,6+u*3,color,{alpha:1-u*.6})}
}

// Old cash register on the counter, origin bottom centre.
export function register(k,x,y,s=1,{open=0}={}){
  k.layer({x,y,scale:s},()=>{
    if(open>0)k.rr(-70,0-10+open*0,150,26*open+4,4,'#2a2a2a',{stroke:INK,width:3});
    k.poly([[-80,0],[80,0],[66,-90],[-66,-90]],'#b9b1a0',{stroke:INK,width:4});
    k.rr(-52,-140,104,54,6,'#8d8578',{stroke:INK,width:4});
    k.rect(-42,-130,84,32,'#d8f0c8',{stroke:INK,width:2});
    k.text('$40.00',0,-106,{size:22,font:'DejaVu Sans Mono',fill:'#1d3a1a'});
    for(let r=0;r<3;r++)for(let c=0;c<5;c++)k.circle(-44+c*22,-76+r*20,7,['#e8e0cc','#d9534f','#e8e0cc'][(r+c)%3],{stroke:INK,width:2});
  });
}
// A shop rag, origin centre. wob = wipe phase.
export function rag(k,x,y,s=1,{rot=0}={}){
  k.layer({x,y,scale:s,rot},()=>{
    k.poly([[-40,-22],[36,-28],[44,18],[-30,26],[-46,4]],'#efe8cc',{stroke:'#5a5340',width:3});
    k.line([[-30,-10],[30,-14]],'#b3ac92',3);k.line([[-26,8],[34,4]],'#b3ac92',3);
    k.ellipse(10,4,12,6,'#15180f',{alpha:.6});
  });
}
// Dusty acoustic guitar lying/held, origin centre of body.
export function guitar(k,x,y,s=1,{rot=-20,dust=true}={}){
  k.layer({x,y,scale:s,rot},()=>{
    k.ellipse(0,40,62,76,'#b5763a',{stroke:INK,width:4});
    k.ellipse(0,-30,46,52,'#a86a32',{stroke:INK,width:4});
    k.rect(-11,-200,22,140,'#5a3a20',{stroke:INK,width:3});
    k.rr(-18,-250,36,54,6,'#3a2414',{stroke:INK,width:3});
    k.circle(0,30,20,'#2a180c',{stroke:'#e8c98a',width:4});
    k.rect(-24,92,48,10,'#3a2414');
    for(const dx of [-5,-2,1,4])k.line([[dx,-236],[dx,96]],'#e9e2c8',1.2);
    if(dust)for(let i=0;i<26;i++)k.circle((rnd(i,51)-.5)*110,(rnd(i,52)-.5)*300+(-60),2+rnd(i,53)*3,'#d8c9a0',{alpha:.45});
  });
}
// Signed baseball on a little stand.
export function baseball(k,x,y,s=1){
  k.layer({x,y,scale:s},()=>{
    k.poly([[-40,0],[40,0],[26,-18],[-26,-18]],'#3a2a1c',{stroke:INK,width:3});
    k.circle(0,-62,46,'#f4f0e4',{stroke:'#8a8474',width:3});
    k.line([[-30,-92],[-22,-70],[-30,-50],[-22,-34]],'#c0392b',2.5);
    k.line([[30,-92],[22,-70],[30,-50],[22,-34]],'#c0392b',2.5);
    k.layer({rot:-14},()=>k.text('H. Aarln',0,-58,{size:17,font:'Lora',italic:true,fill:'#1d3f8f'}));
  });
}
// Binder of 1990s holographic trading cards, origin bottom centre. open 0..1.
export function cardBinder(k,x,y,s=1,{open=1}={}){
  k.layer({x,y,scale:s},()=>{
    const w=150*open+20;
    k.rr(-w,-200,w*2,200,10,'#1f2a4a',{stroke:INK,width:4});
    k.rect(-4,-200,8,200,'#0e1428');
    if(open>.3)for(let side=-1;side<=1;side+=2)for(let r=0;r<3;r++)for(let c=0;c<3;c++){
      const cx=side*(18+c*42)+ (side<0?-30:0), cy=-190+r*62;
      const holo=k.lin(cx,cy,cx+34,cy+52,'#ff7ad9','#7af0ff','#fff27a','#9dff9d');
      k.rr(cx,cy,34,52,3,holo,{stroke:'#0e1428',width:2});
      k.ellipse(cx+17,cy+22,10,9,['#f2a33a','#4a90d9','#d94a4a'][(r+c)%3]);
    }
  });
}
// Wall-mounted shop phone / handset for the expert call.
export function handset(k,x,y,s=1,{rot=0}={}){
  k.layer({x,y,scale:s,rot},()=>{
    k.rr(-16,-70,32,140,16,'#222428',{stroke:'#050505',width:3});
    k.circle(0,-50,20,'#2e3136',{stroke:'#050505',width:3});k.circle(0,50,20,'#2e3136',{stroke:'#050505',width:3});
  });
}
// Reality-TV talking-head backdrop: dark, warm practical lamp, blurred shelves.
export function confessional(k){
  k.rect(-200,-200,1680,1120,k.rad(640,330,820,'#5a4636','#2a201a','#120d0a'));
  for(let i=0;i<5;i++){k.rect(60+i*260,120,200,420,'#00000033');for(let j=0;j<4;j++)k.rect(60+i*260,200+j*90,200,6,'#00000044')}
  k.circle(1080,160,260,k.rad(1080,160,260,'#ffb45a55','#ffb45a00'),{blend:'screen'});
}
// Handheld reality-TV camera bug.
export function realityBug(k,{label='PAWN OF THE DEAD'}={}){
  k.rr(1040,22,216,40,6,'#00000099');
  k.circle(1064,42,8,'#e50914',{alpha:Math.sin(k.t*4)>-.2?1:.35});
  k.text(label,1082,49,{size:17,weight:800,align:'left',tracking:1});
}
