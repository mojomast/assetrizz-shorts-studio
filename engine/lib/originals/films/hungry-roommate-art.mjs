export const colors={paper:'#f7f1e3',ink:'#493b38',rose:'#9e4747',sage:'#778b6b',night:'#353d59'};
const {paper,ink,rose}=colors;
const tau=Math.PI*2, clamp=v=>Math.max(0,Math.min(1,v));

function grain(k,x,y,w,h,seed,count=270){
  const c=k.ctx;
  c.save();
  for(let pass=0;pass<3;pass++){
    c.fillStyle=['#67433118','#fffaf06e','#7b61531a'][pass];
    c.beginPath();
    for(let i=pass;i<count;i+=3){
      const n=i+seed*271;
      c.rect(x+k.rnd(n,1)*w,y+k.rnd(n,2)*h,.5+k.rnd(n,3)*(pass===2?9:3),.5+k.rnd(n,4)*2.4);
    }
    c.fill();
  }
  c.restore();
}

/** Lay down flecked cream rag paper with an optional open-book gutter. */
export function paperBg(k,{gutter=false,tint=paper}={}){
  k.bg(tint);
  const c=k.ctx, g=c.createRadialGradient(618,327,255,618,327,758);
  g.addColorStop(0,'#80634a00');g.addColorStop(1,'#68524538');
  k.rect(0,0,1280,720,g);
  grain(k,0,0,1280,720,2);
  if(gutter)bookGutter(k);
}

/** Shade the soft crease between two leaves of paper. */
export function bookGutter(k){
  const g=k.ctx.createLinearGradient(597,0,681,0);
  g.addColorStop(0,'#98785c00');g.addColorStop(.47,'#71543c39');
  g.addColorStop(.52,'#6c53334b');g.addColorStop(.60,'#fffaf4a6');g.addColorStop(1,'#fffaf400');
  k.rect(597,0,84,720,g);
}

function puddle(c,k,seed,wobble){
  const points=Array.from({length:18},(_,i)=>{
    const a=i*tau/18,r=1+wobble*(k.rnd(seed+i,7)-.5);
    return [r*Math.cos(a),r*Math.sin(a)];
  });
  c.beginPath();
  const last=points.at(-1),first=points[0];
  c.moveTo((last[0]+first[0])/2,(last[1]+first[1])/2);
  points.forEach(([x,y],i)=>{
    const [nx,ny]=points[(i+1)%points.length];
    c.quadraticCurveTo(x,y,(x+nx)/2,(y+ny)/2);
  });
  c.closePath();
}

/** Pool translucent pigment in a soft, irregular bloom with a drying rim. */
export function wcBloom(k,x,y,rx,ry,color,alpha=.6,seed=1){
  const c=k.ctx;
  c.save();c.translate(x,y);c.scale(rx,ry);c.globalAlpha*=alpha;
  for(let i=0;i<3;i++){
    const g=c.createRadialGradient(-.24,.16,.02,0,0,1.09);
    g.addColorStop(0,color);g.addColorStop(.59,color);g.addColorStop(1,'transparent');
    c.fillStyle=g;c.globalAlpha*=i?.71:.75;
    puddle(c,k,seed+23*i,.44);
    if(i===0){
      c.save();c.globalAlpha*=.30;c.strokeStyle=g;c.lineWidth=.024;c.stroke();c.restore();
    }
    c.fill();
    c.translate(.10-i*.16,-.10+i*.13);c.rotate(.24);c.scale(.78,.81);
  }
  c.restore();
}

/** Draw a broken, softly doubled graphite line through a series of points. */
export function pencilLine(k,pts,{color=ink,width=1.6,alpha=.44,seed=9}={}){
  if(pts.length<2)return;
  const c=k.ctx;
  c.save();c.strokeStyle=color;c.lineCap='round';c.lineJoin='round';
  for(let pass=0;pass<2;pass++){
    c.save();c.globalAlpha*=alpha*(pass?.36:1);c.lineWidth=width*(pass?.64:1);
    c.beginPath();c.moveTo(pts[0][0],pts[0][1]);
    for(let i=1;i<pts.length;i++){
      const [x,y]=pts[i], [px,py]=pts[i-1],length=Math.hypot(x-px,y-py)||1;
      const off=(k.rnd(seed+i,pass+31)-.5)*Math.min(length*.14,7)*width;
      c.quadraticCurveTo((px+x)/2-(y-py)/length*off,(py+y)/2+(x-px)/length*off,x,y);
    }
    c.stroke();c.restore();
  }
  c.restore();
}

/** Sketch a lightly uneven rectangular border. */
export function pencilRect(k,x,y,w,h,opts){
  pencilLine(k,[[x,y+4],[x+w-5,y],[x+w,y+h-3],[x+3,y+h],[x,y+4]],opts);
}

/** Sketch a loose graphite circle. */
export function pencilCircle(k,x,y,r,opts){
  pencilLine(k,Array.from({length:15},(_,i)=>[x+Math.cos(i*tau/14)*r,y+Math.sin(i*tau/14)*r]),opts);
}

/** Letter a storybook title or quiet, diegetic annotation. */
export function letter(k,value,x,y,{hand=false,...opts}={}){
  const style={font:'GFS Baskerville',weight:400,italic:true,fill:ink,size:36,...opts};
  if(!hand){k.text(value,x,y,style);return}
  const glyphs=[...value], widths=glyphs.map(g=>k.measure(g,style));
  const total=widths.reduce((sum,w)=>sum+w,0), s=Math.min(1,(style.max??Infinity)/total);
  let left=x-total*s/2;
  glyphs.forEach((g,i)=>{
    const offset=(k.rnd(i+value.length,71)-.5)*style.size*.085;
    const angle=(k.rnd(i+value.length,72)-.5)*6;
    k.text(g,left,y+offset,{...style,max:undefined,size:style.size*s,rot:angle,align:'left',quiet:true});
    left+=widths[i]*s;
  });
}

/** Apply a handwritten name label to a shelf, dish or folded page. */
export function wcLabel(k,x,y,scale=1){
  k.layer({x,y,scale,rot:-5},()=>{
    k.poly([[-29,-12],[29,-13],[27,11],[-28,13]],'#edce8f');
    wcBloom(k,-9,5,21,11,'#b7814d',.25,91);
    pencilLine(k,[[-28,11],[13,11],[26,9]],{alpha:.28});
    letter(k,'KYLE',0,5,{size:16,fill:'#583b32',small:true,quiet:true});
  });
}

/** Sweep the paper across the cut, leaving a dimensional curled edge. */
export function pageTurn(k,at,dur=.92){
  const p=(k.t-at)/dur+.5;
  if(p<=0||p>=1)return;
  const x=1400*(.5+.5*Math.cos(Math.PI*2*p))-105;
  const curl=72+28*Math.sin(Math.PI*p), c=k.ctx;
  c.save();c.translate(x,0);
  const shadow=c.createLinearGradient(-99,0,58,0);
  shadow.addColorStop(0,'#352c2900');shadow.addColorStop(1,'#352c2968');
  c.beginPath();c.moveTo(-100,-12);c.quadraticCurveTo(-54,307,-100,733);
  c.lineTo(98,733);c.quadraticCurveTo(54,360,98,-12);c.fillStyle=shadow;c.fill();
  const face=c.createLinearGradient(1,0,curl+110,0);
  face.addColorStop(0,'#c2a17c');face.addColorStop(.30,'#fff8e7');face.addColorStop(.66,paper);face.addColorStop(1,'#efe3cf');
  c.beginPath();c.moveTo(28,-12);c.bezierCurveTo(-31,221,95,509,26,733);
  c.lineTo(1610,733);c.lineTo(1610,-12);c.closePath();c.fillStyle=face;c.fill();c.clip();
  grain(k,0,0,1400,720,9,184);
  pencilLine(k,[[53,-6],[39,179],[63,431],[61,561],[45,726]],{color:'#866449',alpha:.22});
  c.restore();
}

function silhouette(k,shape,base,stain,box,seed){
  const c=k.ctx;
  c.save();c.beginPath();shape(c);c.fillStyle=base;c.fill();c.clip();
  const [x,y,w,h]=box;
  wcBloom(k,x+w*.66,y+h*.68,w*.73,h*.72,stain,.82,seed);
  wcBloom(k,x+w*.26,y+h*.24,w*.52,h*.52,'#fff2cf',.44,seed+7);
  grain(k,x,y,w,h,seed,32);c.restore();
  c.save();c.strokeStyle='#64514b69';c.lineWidth=1.2;c.beginPath();shape(c);c.stroke();c.restore();
}
const ellipse=(x,y,rx,ry,angle=0)=>c=>{c.ellipse(x,y,rx,ry,angle,0,tau)};
const box=(x,y,w,h,r)=>c=>{c.roundRect(x,y,w,h,r)};
const poly=pts=>c=>{pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath()};

/** Paint Matthew or Kyle, with pose, wardrobe, expression and speech driven by the shot. */
export function wcCharacter(k,who,x,y,scale=1,{expression='proud',flip=false,pose='idle',say=false,apron=false,prop}={}){
  const m=who==='m', base=m?'#c38f73':'#a5ab86', shade=m?'#9c5249':'#607960',
    skin=m?'#e8b58d':'#dcb18a', hair=m?'#775141':'#413e3c';
  const bounce=Math.sin(k.t*2.4)*1.7;
  k.layer({x,y:y+bounce,scale,sx:flip?-1:1},()=>{
    const c=k.ctx;
    wcBloom(k,0,0,69,13,'#645651',.35,53);
    for(const i of [-1,1]){
      silhouette(k,box(i*25-15,-106,30,101,14),'#797e82','#474857',[i*25-15,-106,30,101],67+i);
      silhouette(k,ellipse(i*25+5,-7,23,8),'#5e504a','#44373b',[i*25-18,-15,46,16],66+i);
    }
    const torso=p=>{p.moveTo(-31,-200);p.bezierCurveTo(-68,-193,-67,-144,-62,-99);
      p.quadraticCurveTo(-4,-83,59,-102);p.bezierCurveTo(65,-154,56,-190,25,-199);p.closePath()};
    silhouette(k,torso,base,shade,[-64,-201,129,115],77);
    c.save();c.beginPath();torso(c);c.clip();
    if(m){
      for(let i=0;i<4;i++){
        const yy=-185+i*23;
        wcBloom(k,3,yy,82,6,'#813f43',.65,38+i);
        pencilLine(k,[[-67,yy+3],[-17,yy+5],[38,yy+2],[61,yy]],{color:'#7b413d',alpha:.30,width:.8});
      }
    }else{
      pencilLine(k,[[0,-193],[6,-161],[3,-96]],{width:3,color:'#485f4a'});
      for(let i=0;i<4;i++)k.circle(10,-175+i*22,2.3,'#667358');
      pencilLine(k,[[-43,-161],[-38,-142],[-23,-144]],{color:'#45624a'});
    }
    c.restore();
    if(apron){
      silhouette(k,poly([[-23,-178],[24,-177],[30,-130],[49,-93],[-49,-95],[-31,-130]]),
        '#e7dbbd','#a1a3ae',[-50,-180,100,88],80);
      pencilLine(k,[[-22,-174],[-22,-197],[20,-199],[22,-176]],{alpha:.55});
      pencilLine(k,[[-21,-125],[-19,-110],[18,-109],[21,-125]],{color:'#9b725b'});
      for(let i=0;i<17;i++)k.circle(-40+k.rnd(i,61)*80,-147+k.rnd(i,62)*48,1+k.rnd(i,63)*2,'#fff8e3b8');
    }
    silhouette(k,box(-17,-219,34,31,12),skin,'#bb7d66',[-17,-219,34,31],84);
    silhouette(k,ellipse(-43,-244,11,16),skin,'#b97568',[-54,-260,22,32],87);
    silhouette(k,ellipse(44,-245,11,15),skin,'#b97568',[33,-260,22,30],88);
    silhouette(k,ellipse(0,-252,48,52,.075),skin,'#bb7865',[-48,-305,97,107],92);
    const hairline=p=>{
      p.moveTo(-46,-241);p.bezierCurveTo(-66,-274,-48,-314,-25,-313);
      if(m){p.quadraticCurveTo(-31,-329,-5,-316);p.quadraticCurveTo(28,-337,23,-310);p.quadraticCurveTo(58,-322,50,-287)}
      else p.bezierCurveTo(-3,-330,56,-316,49,-277);
      p.quadraticCurveTo(54,-267,44,-242);p.quadraticCurveTo(44,-274,26,-284);
      p.quadraticCurveTo(5,-266,-22,-278);p.quadraticCurveTo(-42,-279,-46,-241);p.closePath();
    };
    silhouette(k,hairline,hair,m?'#432f33':'#262b34',[-55,-324,112,88],95);
    for(let i=0;i<5;i++)pencilLine(k,[[-39+i*12,-291],[-30+i*11,-304],[-14+i*11,-302]],{color:m?'#b98561':'#777a77',alpha:.34,width:1});
    for(const side of [-1,1]){
      wcBloom(k,side*30,-231,15,8,'#be5d5b',.50,102+side);
      const xx=14*side, yy=-255+(side===1?2:0);
      const glance=expression==='suspicious'?-3:expression==='guilty'?3:1;
      k.ellipse(xx+glance,yy,2.5,expression==='forgiving'?2.7:3.9,'#493439');
      pencilLine(k,[[xx-7,yy-10],[xx,yy-(expression==='guilty'?17:13)],[xx+7,yy-11+(expression==='suspicious'?side*4:0)]],{width:2,alpha:.71});
      if(m)for(let i=0;i<3;i++)k.circle(side*(19+i*4),yy+13+(i%2)*3,.8,'#9e625b');
    }
    pencilLine(k,[[2,-251],[8,-240],[4,-237]],{color:'#a3675e',width:1.25,alpha:.53});
    if(say||expression==='hungry'){
      const mouth=say?3+7*Math.abs(Math.sin(k.t*13))+2*Math.sin(k.t*21):10;
      k.ellipse(12,-224,expression==='hungry'?10:7,mouth,'#74464b');
      k.ellipse(13,-223+mouth*.53,4,mouth*.28,'#d59184');
    }else pencilLine(k,[[4,-224],[12,-221],[21,-226+(expression==='guilty'?6:0)]],{alpha:.85,width:1.9,color:'#78484a'});
    const reach=pose==='reach'||pose==='switch', bite=pose==='bite', hold=pose==='hold', whisk=pose==='whisk';
    const hand=bite?[47,-224]:reach?[105,pose==='switch'?-181:-161]:hold?[53,-135]:whisk?[56+Math.sin(k.t*8)*12,-140+Math.cos(k.t*8)*6]:[61,-111];
    for(const [side,[hx,hy]] of [[-1,whisk?[-24,-117]:[-56,-111]],[1,hand]]){
      const sx=side*40, mx=(sx+hx)/2+side*20, my=(-170+hy)/2+15;
      pencilLine(k,[[sx,-174],[mx,my],[hx,hy]],{width:24,color:shade,alpha:.84,seed:63+side});
      pencilLine(k,[[sx-3,-175],[mx-3,my-1],[hx-3,hy-2]],{width:17,color:base,alpha:.95,seed:63+side});
      silhouette(k,ellipse(hx,hy,11,10),skin,'#ba8367',[hx-11,hy-10,22,20],120+side);
    }
    if(prop)prop(k,...hand);
  });
}

/** Paint an enamel refrigerator or its lamp-lit interior, with shelf contents drawn in place. */
export function wcFridge(k,x,y,w,h,{open=false,light=1,labels=true,contents,door=true}={}){
  const shell=open?'#b3b6a6':'#c7c7ab';
  silhouette(k,box(x,y,w,h,24),shell,'#828f87',[x,y,w,h],164);
  if(!open){
    pencilLine(k,[[x+3,y+h*.29],[x+w*.52,y+h*.293],[x+w-4,y+h*.285]],{width:3});
    for(const q of [.16,.42])silhouette(k,box(x+w*.16,y+h*q,10,h*.09,4),'#e2d7b7','#88897e',[x+w*.16,y+h*q,10,h*.09],166);
    if(labels)wcLabel(k,x+w*.65,y+h*.42,Math.min(1.2,w/210));
    return;
  }
  const ix=x+w*.065, iy=y+h*.058, iw=w*.865, ih=h*.88;
  silhouette(k,box(ix,iy,iw,ih,16),'#e9d9b5','#aa8e72',[ix,iy,iw,ih],165);
  if(light>0){
    const g=k.ctx.createLinearGradient(0,iy,0,iy+ih);
    g.addColorStop(0,'#fff4c5');g.addColorStop(.48,'#fbe3a5cc');g.addColorStop(1,'#ecdba15c');
    k.layer({alpha:light},()=>k.rr(ix+3,iy+3,iw-6,ih-6,13,g));
    wcBloom(k,ix+iw*.58,iy+20,iw*.32,24,'#fff9d0',light,169);
  }
  const shelves=[.31,.57,.82].map(q=>iy+ih*q);
  shelves.forEach((sy,i)=>{
    k.poly([[ix+5,sy],[ix+iw-6,sy-2],[ix+iw-3,sy+7],[ix+8,sy+8]],'#f9edcf');
    pencilLine(k,[[ix+7,sy+7],[ix+iw*.5,sy+9],[ix+iw-6,sy+6]],{width:2,alpha:.39});
    if(labels)wcLabel(k,ix+iw*(i%2?.28:.70),sy+13,Math.min(.8,w/250));
  });
  contents?.(k,{x:ix,w:iw,shelves});
  if(door){
    const ox=x+w-5;
    silhouette(k,poly([[ox,y+4],[ox+w*.25,y+h*.115],[ox+w*.25,y+h*.87],[ox,y+h-5]]),
      '#c9c6ac','#969786',[ox,y,w*.25,h],175);
    for(const sy of shelves)pencilLine(k,[[ox+7,sy+12],[ox+w*.23,sy+6]],{alpha:.43,width:3});
  }
}

/** Paint an individual snack, cake, slice or scatter of cake crumbs around its base. */
export function wcFood(k,kind,x,y,scale=1,{label=false,bite=false,slice=false,seed=1}={}){
  k.layer({x,y,scale},()=>{
    const paint=(shape,base,shade,bounds,i=0)=>silhouette(k,shape,base,shade,bounds,seed+i*13);
    if(kind!=='crumbs')wcBloom(k,0,1,kind==='cake'?70:29,8,'#77604b',.36,seed);
    if(kind==='yogurt'){
      paint(poly([[-25,-47],[26,-47],[18,-3],[-17,-4]]),'#ede3d4','#bda8c5',[-26,-47,52,46]);
      paint(ellipse(0,-47,28,7),'#e1adbb','#ab728c',[-28,-55,56,15],1);
      wcBloom(k,0,-23,13,13,'#c47d9a',.77,seed+3);
      pencilLine(k,[[-11,-12],[5,-11],[11,-13]],{color:'#9f607e',alpha:.53});
    }else if(kind==='pickle'){
      paint(ellipse(0,-15,31,12,-.20),'#a8a76b','#5b7c50',[-32,-31,65,32]);
      for(let i=0;i<8;i++)k.circle(-22+k.rnd(i+seed,45)*44,-10-k.rnd(i+seed,46)*11,1,'#5766439b');
    }else if(kind==='dumpling'){
      paint(c=>{c.moveTo(-27,-7);c.quadraticCurveTo(-28,-24,-7,-37);c.quadraticCurveTo(0,-42,8,-34);
        c.quadraticCurveTo(33,-22,27,-7);c.quadraticCurveTo(3,7,-27,-7)},'#f4dbab','#c38b61',[-29,-41,58,45]);
      for(let i=0;i<5;i++)pencilLine(k,[[-21+i*10,-11],[-16+i*8,-24],[-11+i*6,-28]],{color:'#9b7050',alpha:.38});
    }else if(kind==='strawberry'){
      paint(c=>{c.moveTo(-22,-31);c.bezierCurveTo(-23,-46,22,-48,24,-32);
        c.quadraticCurveTo(20,-17,0,-2);c.quadraticCurveTo(-13,-10,-22,-31)},'#dd9a88','#af4e63',[-23,-44,48,43]);
      paint(poly([[-15,-43],[-2,-41],[3,-51],[9,-43],[18,-43],[11,-34],[2,-37],[-5,-32]]),'#8a9966','#567a55',[-16,-51,34,20],1);
      for(let i=0;i<9;i++)k.ellipse(-12+k.rnd(seed+i,32)*24,-33+k.rnd(seed+i,33)*16,1,1.7,'#f8da9d');
    }else if(kind==='cheese'){
      paint(poly([[-25,-31],[3,-39],[26,-29],[22,-5],[-5,1],[-24,-8]]),'#efcf83','#cd9152',[-26,-40,53,42]);
      pencilLine(k,[[-25,-31],[-3,-23],[26,-29]],{alpha:.36});
      pencilLine(k,[[-3,-23],[-5,1]],{alpha:.36});
      for(let i=0;i<5;i++)k.ellipse(-18+i*8,i%2?-24:-13,2.5,1.6,'#aa744e58');
    }else if(kind==='grape'){
      paint(ellipse(0,-15,15,17,.24),'#ac8cab','#6e547f',[-16,-33,32,34]);
      pencilLine(k,[[0,-30],[3,-36],[10,-39]],{color:'#66724e',alpha:.65});
    }else if(kind==='cake'){
      if(slice){
        paint(poly([[-33,-39],[30,-46],[27,-10],[-29,-4]]),'#d7a579','#98634d',[-34,-47,65,44]);
        pencilLine(k,[[-28,-20],[0,-23],[27,-27]],{color:'#ffe2b6',alpha:.87,width:5});
        paint(poly([[-33,-39],[3,-58],[30,-46],[-5,-34]]),'#f0d3b2','#db969a',[-34,-59,65,26],1);
      }else{
        paint(ellipse(0,0,75,11),'#c1c6b4','#8a9b94',[-76,-11,152,23]);
        paint(c=>{c.moveTo(-60,-63);c.quadraticCurveTo(0,-92,60,-63);c.lineTo(60,-16);
          c.quadraticCurveTo(2,13,-60,-16);c.closePath()},'#d2a17c','#9d6353',[-62,-82,124,88],1);
        pencilLine(k,[[-59,-29],[-26,-19],[17,-16],[59,-28]],{width:6,alpha:.9,color:'#f6d7a7'});
        paint(c=>{c.ellipse(0,-63,60,23,0,0,tau)},'#f4d8bd','#d79799',[-61,-87,122,46],2);
        for(let i=0;i<5;i++){
          const xx=(i-2)*20, yy=-64+Math.cos(i*1.1)*9;
          paint(ellipse(xx,yy,5,4),'#bf656a','#97495a',[xx-5,yy-4,10,8],3+i);
        }
        if(bite){
          k.circle(56,-56,9,'#f7e4c9');k.circle(61,-47,9,'#f7e4c9');
          pencilLine(k,[[51,-63],[47,-54],[50,-49],[54,-47],[52,-41],[58,-38]],{color:'#9f6553',alpha:.74});
        }
      }
    }else if(kind==='crumbs'){
      for(let i=0;i<9;i++){
        const xx=(k.rnd(seed+i,21)-.5)*49,yy=-k.rnd(seed+i,22)*24,r=1.1+k.rnd(seed+i,23)*2.1;
        k.poly([[xx-r,yy],[xx,yy-r],[xx+r,yy+1],[xx,yy+r]],i%2?'#e4b775':'#a86f52');
      }
    }
    if(label)wcLabel(k,kind==='cake'?38:24,kind==='cake'?-13:-8,.60);
  });
}

/** Paint a calendar leaf with a hand-lettered day and tally. */
export function wcCalendar(k,day,num,x,y,scale=1){
  k.layer({x,y,scale,rot:-5},()=>{
    silhouette(k,box(-83,-70,166,146,5),'#fbefda','#d9b78d',[-83,-70,166,146],207);
    k.rect(-79,-66,158,32,'#be8180');
    pencilLine(k,[[-79,-34],[5,-36],[80,-35]],{color:'#9e4747'});
    for(const xx of [-53,53])pencilLine(k,[[xx,-75],[xx+3,-62]],{color:'#69594d',width:3,alpha:.7});
    letter(k,day,0,-43,{size:21,fill:'#fff7e7',small:true,quiet:true});
    letter(k,String(num),0,51,{size:82,fill:rose,small:true,quiet:true});
  });
}

/** Place the closed linen-bound storybook on a warm bedside table. */
export function wcBookCover(k,u=0){
  paperBg(k,{tint:'#d6ab88'});
  wcBloom(k,201,123,385,336,'#ffdfa2',.89,222);
  wcBloom(k,1215,608,585,344,'#78586a',.56,225);
  for(let i=0;i<8;i++)pencilLine(k,[[0,i*93+38],[410,i*93+63],[850,i*93+10],[1280,i*93-14]],{color:'#875d51',alpha:.24,width:1.2,seed:226+i});
  wcBloom(k,641,613,460,53,'#5b4343',.65,239);
  k.layer({x:642,y:345,scale:1+u*.09,rot:-5+u*2},()=>{
    silhouette(k,box(-336,-242,670,506,20),'#ded0af','#99735c',[-336,-242,670,506],230);
    for(let i=0;i<5;i++)pencilLine(k,[[-300,244+i*4],[56,248+i*3],[315,241+i*3]],{color:'#9b7860',alpha:.30,width:1});
    silhouette(k,box(-353,-260,690,500,20),'#bd7774','#86495c',[-353,-260,690,500],231);
    const c=k.ctx;
    c.save();c.beginPath();c.roundRect(-350,-258,684,496,20);c.clip();
    grain(k,-350,-260,684,496,17,350);c.restore();
    k.rect(-341,-244,42,466,'#75424c46');
    pencilRect(k,-284,-228,588,420,{color:'#f4dfb0',alpha:.82,width:2});
    wcBloom(k,10,-25,235,171,'#f4d6a7',.90,233);
    letter(k,'The Very Hungry',10,-91,{size:51,fill:'#492b35',hand:true});
    letter(k,'Roommate',10,-26,{size:76,fill:'#492b35',hand:true});
    wcFood(k,'cake',10,131,1.08,{label:true});
    for(const side of [-1,1]){
      pencilLine(k,[[side*87,136],[side*147,112],[side*199,74],[side*216,40]],{color:'#f4dfb0',alpha:.75,width:2});
      for(let i=0;i<4;i++)wcBloom(k,side*(132+i*22),119-i*15,17,5,'#ecc596',.78,241+i);
    }
  });
}
