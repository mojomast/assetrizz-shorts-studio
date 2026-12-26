// THE QUIET HOUR WITH GREG: reusable art. A candlelit woodworking bench up front,
// a roaring teppanyaki restaurant (grill, onion volcano, flying shrimp) far behind.
import {clamp,mix,rnd,TAU} from '../cine.mjs';

// Night-time teppanyaki dining room: warm wood panels, shoji, paper lanterns, booths.
export function restaurant(k){
  const t=k.t;
  k.rect(-400,-300,2100,1100,k.lin(0,-300,0,760,'#2a1410','#4a2218','#3a1a12'));
  // wood panelling
  for(let x=-400;x<1700;x+=90){k.rect(x,-300,4,1000,'#1e0e0a',{alpha:.55});k.rect(x+6,-300,2,1000,'#6a3a24',{alpha:.25})}
  // shoji screens
  for(const sx of [60,980]){
    k.rect(sx,40,250,300,'#f3d9a4',{alpha:.55});
    for(let x=sx;x<=sx+250;x+=50)k.rect(x,40,4,300,'#3a2014');
    for(let y=40;y<=340;y+=60)k.rect(sx,y,250,4,'#3a2014');
    k.rect(sx-8,32,266,10,'#2a160e');
  }
  // noren curtain over the kitchen pass
  k.rect(470,-10,340,26,'#1a0c08');
  for(let i=0;i<4;i++){const x=474+i*84,sw=Math.sin(t*1.3+i)*.0;k.poly([[x,16],[x+78,16],[x+78+sw*20,150],[x+sw*20,150]],i%2?'#8e1d1d':'#a3261f');}
  k.text('\u9244\u677f',640,100,{size:54,fill:'#f6e2b8',font:'Lora',quiet:true,small:true});
  // lanterns
  for(const [lx,ly,s] of [[150,-20,.9],[380,-40,1.1],[900,-40,1.1],[1130,-20,.9],[640,-70,.8]])lantern(k,lx,ly,s);
  // back booths with diners' silhouettes are drawn by the film (actors)
  k.rect(-400,330,2100,40,'#2b1710');
}

export function lantern(k,x,y,s=1){
  const t=k.t,sway=Math.sin(t*.8+x)*2.5;
  k.layer({x,y,scale:s,rot:sway},()=>{
    k.rect(-1.5,0,3,60,'#1a0c08');
    const glow=.85+.15*Math.sin(t*3+x);
    k.circle(0,120,110,k.rad(0,120,110,'#ffb24a55','#ff7a1a00'));
    k.ellipse(0,120,46,58,'#e8452c');
    for(let j=-2;j<=2;j++)k.ellipse(0,120+j*20,46*Math.sqrt(Math.max(.05,1-(j*20/58)**2)),3,'#a8241a',{alpha:.7});
    k.rect(-16,58,32,8,'#1a0c08');k.rect(-16,172,32,8,'#1a0c08');
    k.rect(-3,180,6,22,'#d8a23a');
    k.circle(0,120,60,k.rad(0,120,60,'#ffd27a'+Math.round(glow*60).toString(16).padStart(2,'0'),'#ffd27a00'),{blend:'screen'});
  });
}

// The long flat teppanyaki grill table, seen from the dining side. Origin: centre of the grill surface front edge.
export function grill(k,{fire=0,volcano=0,lava=0}={}){
  const t=k.t;
  // table body
  k.poly([[-470,-10],[470,-10],[520,70],[-520,70]],'#6b4226');
  k.rect(-520,70,1040,120,'#4a2c1a');
  k.rect(-520,70,1040,8,'#8a5a34');
  // steel griddle
  k.poly([[-440,-70],[440,-70],[470,-10],[-470,-10]],k.lin(0,-70,0,-10,'#8d939b','#c3c8ce','#7b818a'));
  k.poly([[-440,-70],[440,-70],[436,-64],[-436,-64]],'#e3e7ea',{alpha:.7});
  // grease sheen
  for(let i=0;i<7;i++){const x=-380+i*120+Math.sin(t*.7+i)*8;k.ellipse(x,-40,40,6,'#ffffff',{alpha:.12})}
  steam(k,-250,-60,.8,1);steam(k,40,-62,1,2);steam(k,300,-58,.7,3);
  if(volcano>0)onionVolcano(k,150,-30,volcano,fire,lava);
  // food bits
  k.ellipse(-300,-36,26,9,'#f4efe6');k.ellipse(-250,-30,22,8,'#f1c27d');k.ellipse(-200,-38,18,7,'#7fbf5a');
  for(let i=0;i<3;i++)shrimp(k,-120+i*36,-34+((i%2)*6),0,1.1);
}

export function steam(k,x,y,s=1,seed=1){
  const t=k.t;
  for(let i=0;i<5;i++){
    const ph=((t*.35+i/5+rnd(seed,i))%1),yy=y-ph*150*s,xx=x+Math.sin(ph*6+i+seed)*18*s;
    k.ellipse(xx,yy,(10+ph*26)*s,(16+ph*30)*s,'#ffffff',{alpha:.22*(1-ph)});
  }
}

// Stacked onion rings shaped like a volcano, with a flame in the crater. u = build 0..1.
export function onionVolcano(k,x,y,u=1,fire=0,lava=0){
  k.layer({x,y},()=>{
    const rings=7;
    for(let i=0;i<rings;i++){
      const uu=clamp(u*rings-i);if(uu<=0)break;
      const yy=-i*15,rx=(78-i*8)*uu,ry=(16-i*1.2)*uu;
      k.ellipse(0,yy+4,rx,ry,'#c9a36a');
      k.ellipse(0,yy,rx,ry,'#f1e3c4',{stroke:'#b98a4e',width:3});
      k.ellipse(0,yy,rx*.62,ry*.55,'#d9bf90');
    }
    if(lava>0){
      const L=clamp(lava);
      k.poly([[-8,-100],[8,-100],[20+10*L,-40],[34,-6],[22,-4],[10,-50],[-10,-50],[-24,-4],[-36,-6],[-20-10*L,-40]],'#f2c14e',{alpha:L});
    }
    if(fire>0){
      const f=clamp(fire);
      k.circle(0,-120,150*f,k.rad(0,-120,150*f,'#ffb34788','#ff5a1a00'),{blend:'screen'});
      for(let i=0;i<7;i++){
        const ph=rnd(i,4),h=(90+rnd(i,7)*90)*f*(.8+.2*Math.sin(k.t*13+i*2)),w=(16+rnd(i,3)*14)*f;
        const xx=(i-3)*11+Math.sin(k.t*9+i)*5;
        flame(k,xx,-96,w,h,i%2?'#ff7a1a':'#ffc23a',ph);
      }
      for(let i=0;i<4;i++){const h=(50+rnd(i,9)*50)*f;flame(k,(i-1.5)*9,-98,9,h,'#fff3b0',0)}
    }
  });
}
export function flame(k,x,y,w,h,color){
  const wob=Math.sin(k.t*17+x)*w*.25;
  k.poly([[x-w,y],[x-w*.6,y-h*.45],[x-w*.2+wob,y-h*.7],[x+wob*1.4,y-h],[x+w*.35+wob,y-h*.62],[x+w*.7,y-h*.4],[x+w,y],[x,y+w*.3]],color,{alpha:.92});
}

// A shrimp. rot in degrees.
export function shrimp(k,x,y,rot=0,s=1){
  k.layer({x,y,rot,scale:s},()=>{
    k.poly([[-22,4],[-14,-10],[4,-16],[20,-8],[24,2],[14,-2],[4,-6],[-8,-2],[-16,8]],'#f58f6b',{stroke:'#c9573a',width:2});
    k.poly([[-22,4],[-32,12],[-26,-2],[-30,-12],[-18,-4]],'#f7a98a',{stroke:'#c9573a',width:2});
    for(let i=0;i<3;i++)k.line([[-10+i*9,-8+i*-1],[-8+i*9,2]],'#d9664a',2);
  });
}

// A tossed egg.
export function egg(k,x,y,rot=0,s=1){
  k.layer({x,y,rot,scale:s},()=>{k.ellipse(0,0,16,12,'#fffdf4',{stroke:'#d8c9a0',width:2});k.circle(2,0,6,'#f6b52a')});
}

// Crossed spatulas clanging, sparkle at the cross point.
export function spatulas(k,x,y,u,s=1){
  const a=mix(50,8,clamp(u));
  k.layer({x,y,scale:s},()=>{
    for(const sgn of [-1,1])k.layer({rot:sgn*a},()=>{k.rr(-7,-10,14,70,4,'#2a1a12');k.poly([[-26,-12],[26,-12],[30,-78],[-30,-78]],'#c9ced4',{stroke:'#6d737a',width:3});k.rect(-26,-20,52,8,'#8d939b')});
    if(u>.8){const p=(u-.8)/.2;for(let i=0;i<6;i++){const an=i/6*TAU;k.line([[Math.cos(an)*10,-40+Math.sin(an)*10],[Math.cos(an)*(10+26*p),-40+Math.sin(an)*(10+26*p)]],'#fff1a8',3,{alpha:1-p})}}
  });
}

// Foreground woodworking bench with candle, tools, sandpaper. Top surface at y=520.
export function bench(k){
  k.rect(-200,520,1700,40,'#a8703e');
  k.rect(-200,520,1700,8,'#d39a5e');
  k.rect(-200,560,1700,260,'#6e4526');
  for(let x=-200;x<1500;x+=140)k.line([[x,566],[x+30,800]],'#5a371d',3,{alpha:.6});
  // bench dog holes
  for(let x=-120;x<1500;x+=110)k.circle(x,540,5,'#4a2c16');
  // shavings
  for(let i=0;i<26;i++){const x=rnd(i,21)*1400-60,y=526+rnd(i,22)*26;k.ellipse(x,y,10+rnd(i,23)*10,3,'#e8c48e',{alpha:.9})}
}

export function candle(k,x,y,s=1){
  const t=k.t,fl=Math.sin(t*11)*.08+Math.sin(t*23)*.05;
  k.layer({x,y,scale:s},()=>{
    k.circle(0,-70,150,k.rad(0,-70,150,'#ffc46a55','#ff9a3000'),{blend:'screen'});
    k.ellipse(0,0,44,12,'#8a6a3a');k.rect(-40,-10,80,10,'#6e5228');
    k.rr(-20,-120,40,112,6,'#f6ecd2');k.rect(-20,-120,40,8,'#fffaf0');
    k.rect(-1.5,-132,3,14,'#2a1a12');
    k.layer({x:0,y:-134,sx:1+fl,sy:1-fl},()=>{k.ellipse(0,-16,9,22,'#ffb13a');k.ellipse(0,-12,5,13,'#fff4b0');k.ellipse(0,-2,3,6,'#6aa0ff',{alpha:.7})});
  });
}

// The tiny cedar birdhouse, front view. stage 0..1 builds it: base, walls, roof, door, perch. Origin: bottom centre.
export function birdhouse(k,x,y,stage=1,s=1,{oil=0}={}){
  k.layer({x,y,scale:s},()=>{
    const cedar=oil>0?'#c8703a':'#d99a62',dark=oil>0?'#9a4e22':'#b5763f',edge='#6e3f1e',lite=oil>0?'#e08a4a':'#e8b27c';
    k.ellipse(0,4,80,10,'#000',{alpha:.28});
    k.poly([[-66,-8],[66,-8],[72,0],[-72,0]],dark,{stroke:edge,width:2});
    if(stage>.2){
      const u=clamp((stage-.2)/.25),h=92*u,top=-8-h;
      k.rect(-56,top,112,h,cedar,{stroke:edge,width:3});
      k.poly([[56,top],[68,top-8],[68,-16],[56,-8]],dark,{stroke:edge,width:2});
      for(const bx of [-28,0,28])if(h>10)k.line([[bx,top+3],[bx,-10]],dark,2,{alpha:.6});
      for(let i=0;i<4;i++){const yy=top+12+i*20;if(yy<-14)k.line([[-50,yy],[50,yy+Math.sin(i*2)*2]],lite,2,{alpha:.45})}
      if(stage>.72){
        k.circle(0,top+38,17,'#241208',{stroke:edge,width:3});
        k.circle(-4,top+34,6,'#3a2014',{alpha:.8});
      }
      if(stage>.85){
        k.layer({x:0,y:top+60},()=>{k.rr(-4,-3,8,30,3,'#c89a62',{stroke:edge,width:2});k.ellipse(0,27,6,4,'#e0b680',{stroke:edge,width:2})});
      }
      if(stage>.5){
        const r=clamp((stage-.5)/.2),dy=(1-easeOut(r))*-50;
        k.layer({y:dy,alpha:r},()=>{
          k.poly([[-56,top],[0,top-44],[56,top]],cedar,{stroke:edge,width:3});
          for(let i=1;i<3;i++)k.line([[-40+i*8,top-6-i*8],[40-i*8,top-6-i*8]],dark,2,{alpha:.4});
          k.poly([[-76,top+6],[-6,top-58],[2,top-50],[-66,top+12]],dark,{stroke:edge,width:3});
          k.poly([[76,top+6],[6,top-58],[-2,top-50],[66,top+12]],dark,{stroke:edge,width:3});
          k.poly([[56,top],[68,top-8],[16,top-56],[6,top-50]],'#8a5228',{stroke:edge,width:2});
        });
      }
    }
  });
}
const easeOut=u=>1-(1-u)*(1-u);

// Sandpaper sheet.
export function sandpaper(k,x,y,rot=0,s=1){
  k.layer({x,y,rot,scale:s},()=>{k.rr(-34,-24,68,48,3,'#c8b48a',{stroke:'#8a7650',width:2});for(let i=0;i<40;i++)k.circle(-30+rnd(i,31)*60,-20+rnd(i,32)*40,1,'#6e5a38',{alpha:.6})});
}

// Cedar oil tin and cloth.
export function oilTin(k,x,y,s=1){
  k.layer({x,y,scale:s},()=>{k.rr(-30,-60,60,60,5,'#d8a23a',{stroke:'#7a5a1a',width:3});k.ellipse(0,-60,30,8,'#f0c860',{stroke:'#7a5a1a',width:3});k.rr(-22,-48,44,30,3,'#f6ecd2');k.text('CEDAR',0,-30,{size:12,fill:'#7a3a1a',quiet:true,small:true});k.text('OIL',0,-20,{size:11,fill:'#7a3a1a',quiet:true,small:true})});
}

// Small hand saw, mallet, brass pins jar on the bench.
export function tools(k){
  k.layer({x:1010,y:520,rot:-6},()=>{k.poly([[0,-6],[150,-6],[150,-30],[10,-34]],'#c9ced4',{stroke:'#6d737a',width:2});for(let i=0;i<14;i++)k.poly([[14+i*10,-6],[19+i*10,-6],[16+i*10,2]],'#c9ced4');k.rr(-50,-40,64,40,8,'#8a4a24')});
  k.layer({x:250,y:512,rot:14},()=>{k.rr(-8,-10,90,14,5,'#b98a55');k.rr(-30,-34,34,60,6,'#6e4526',{stroke:'#3e2614',width:2})});
  k.layer({x:1180,y:520},()=>{k.rr(-22,-50,44,50,6,'#cfe6f0',{alpha:.7,stroke:'#7a9aaa',width:2});for(let i=0;i<7;i++)k.rect(-16+rnd(i,41)*30,-16-rnd(i,42)*20,3,14,'#d8a23a',{rot:rnd(i,43)*80-40})});
}
