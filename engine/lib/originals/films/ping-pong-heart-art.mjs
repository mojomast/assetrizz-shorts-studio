import {clamp,mix,rnd,TAU} from '../cine.mjs';
import {place} from '../../assets/index.mjs';

export const INK='#141024', CREAM='#fff8e9', ROSE='#ff447a', GOLD='#ffe268', MINT='#56f8df', BLUE='#6489ff';
const edge={stroke:INK,width:5};

// Inked display lettering with a hard offset shadow.
export function type(k,str,x,y,{size=48,fill=CREAM,width=8,...opts}={}){
  const s={size,font:'DejaVu Sans',weight:900,italic:true,stroke:INK,width,...opts};
  k.text(str,x+5,y+6,{...s,fill:INK,quiet:true});
  k.text(str,x,y,{...s,fill});
}

// Angled placard for match stats and character names.
export function strip(k,str,x,y,w,fill=GOLD,{size=26,color=INK}={}){
  const shape=[[-w/2+15,-25],[w/2+15,-25],[w/2,25],[-w/2,25]];
  k.layer({x,y},()=>{
    k.layer({x:5,y:6},()=>k.poly(shape,INK,edge));
    k.poly(shape,fill,edge);
    k.text(str,5,9,{size,font:'DejaVu Sans',weight:800,fill:color,max:w-34});
  });
}

// Speed-line plates, radial or parallel, with a protected focal center.
export function speed(k,{bg='#2d287d',line=BLUE,x=640,y=330,parallel=false,dir=1,seed=0}={}){
  k.bg(bg);
  for(let i=0;i<49;i++){
    const a=i/49*TAU, u=rnd(i+seed,4), v=rnd(i+seed,7);
    if(parallel){
      const py=(v*1100+(k.t*38+i*4)%1100)%1100-180;
      const px=(u*1900+k.t*470*dir+190000)%1900-320;
      k.poly([[px,py],[px+dir*(180+530*u),py-105],[px+dir*32,py+4+v*11]],line,{alpha:.22+.51*u});
    }else{
      const inner=230+u*460+Math.sin(k.t*5+i)*24, outer=1100;
      k.poly([[x+Math.cos(a)*inner,y+Math.sin(a)*inner],
        [x+Math.cos(a-.007-v*.012)*outer,y+Math.sin(a-.007-v*.012)*outer],
        [x+Math.cos(a+.003+u*.011)*outer,y+Math.sin(a+.003+u*.011)*outer]],line,{alpha:.49+v*.4});
    }
  }
}

// Two- and three-frame ink impact plate.
export function impact(k,x,y,{bg=INK,ink=CREAM}={}){
  k.bg(bg);
  k.star(x,y,650,ink,{points:18,inner:.35,rot:9});
  k.star(x,y,420,bg,{points:13,inner:.49,rot:13});
  k.star(x,y,210,ink,{points:11,inner:.42});
  k.circle(x,y,27,bg);
}

// Graphic sakura petals or hot cinders drifting through a shot.
export function drift(k,{count=24,hot=false,seed=0}={}){
  for(let i=0;i<count;i++){
    const a=i+seed, s=.4+rnd(a,2), x=(rnd(a,1)*1450+k.t*(hot?60:25)*s)%1450-70;
    const y=hot?800-(rnd(a,3)*830+k.t*77*s)%830:(rnd(a,3)*830+k.t*32*s)%830-70;
    k.layer({x:x+Math.sin(k.t*1.3+a)*24,y,rot:a*29+k.t*33,scale:s},()=>{
      if(hot)k.poly([[0,-8],[5,0],[0,8],[-4,0]],i%3?GOLD:ROSE,{stroke:INK,width:2});
      else{
        k.poly([[0,7],[-9,1],[-10,-6],[-5,-9],[0,-6],[4,-10],[9,-5],[7,2]],i%3?'#ff94c2':'#ffd8df',{stroke:'#a33469',width:1.6});
        k.poly([[0,7],[-9,1],[-10,-6],[-6,0]],'#e34f8d');
      }
    });
  }
}

// Hard-edged aura flames with colored inner light and electric flecks.
export function aura(k,x,y,rx,ry,fill,shadow,{seed=0}={}){
  const crown=(s,phase)=>Array.from({length:44},(_,i)=>{
    const a=i/44*TAU, q=s*(i%2?.77:1.03+rnd(i+seed,3)*.16+Math.sin(k.t*6+i+phase)*.06);
    return [x+Math.cos(a)*rx*q,y+Math.sin(a)*ry*q];
  });
  k.poly(crown(1,0),shadow,{stroke:INK,width:6});
  k.poly(crown(.87,1),fill,{stroke:CREAM,width:3});
  k.poly(crown(.72,2),CREAM,{alpha:.51});
  for(let i=0;i<9;i++){
    const a=i/9*TAU+k.t*.7, dx=Math.cos(a)*rx*1.06, dy=Math.sin(a)*ry*1.08;
    k.line([[x+dx-12,y+dy+9],[x+dx+6,y+dy-8],[x+dx+4,y+dy+5],[x+dx+21,y+dy-13]],CREAM,3);
  }
}

function shine(k,x,y,r,fill=CREAM){
  k.star(x,y,r,fill,{points:4,inner:.24,stroke:INK,width:2});
}

// Glossy inked eyes for rig overlays and extreme inserts.
export function animeEyes(k,x,y,scale,iris,{gap=100,brow='firm',single=false}={}){
  k.layer({x,y,scale},()=>{
    for(const side of single?[1]:[-1,1])k.layer({x:single?0:side*gap/2,sx:side},()=>{
      const c=k.ctx;
      const outline=()=>{
        c.beginPath();c.moveTo(-43,-8);c.bezierCurveTo(-27,-42,15,-46,43,-18);
        c.bezierCurveTo(39,15,19,30,-5,28);c.bezierCurveTo(-26,26,-40,14,-43,-8);c.closePath();
      };
      outline();k.ink(CREAM,{stroke:INK,width:5});
      c.save();outline();c.clip();
      k.ellipse(1,-2,21,30,iris,{stroke:INK,width:4});
      k.poly([[-24,-31],[30,-27],[28,-5],[-24,2]],'#201945',{alpha:.73});
      k.ellipse(1,-5,10,20,INK);
      k.circle(-8,-15,9,CREAM);k.circle(12,11,5,CREAM);
      c.restore();
      k.poly([[-47,-11],[-33,-30],[-16,-38],[8,-40],[30,-32],[49,-20],[39,-12],[25,-26],[6,-31],[-19,-31],[-35,-18]],INK);
      if(brow!=='none')k.line(brow==='shock'?[[-31,-52],[-1,-66],[30,-55]]:[[-32,-39],[-6,-52],[32,-59]],INK,6);
    });
  });
}

// Comic reaction marks, independently anchored to a face.
export function marks(k,x,y,scale,kind){
  k.layer({x,y,scale},()=>{
    if(kind==='sweat'){
      const c=k.ctx;c.beginPath();c.moveTo(4,-33);c.bezierCurveTo(11,-18,29,4,19,17);
      c.bezierCurveTo(8,31,-13,19,-13,7);c.bezierCurveTo(-13,-4,-1,-22,4,-33);c.closePath();
      k.ink('#81eeff',edge);k.poly([[-3,1],[3,-14],[3,7],[-4,12]],CREAM);
    }else if(kind==='anger'){
      for(const rot of [0,90,180,270])k.layer({rot},()=>k.line([[5,-19],[7,-7],[18,-6]],ROSE,5));
    }else if(kind==='blush'){
      for(let i=0;i<4;i++)k.line([[i*9-18,-5],[i*9-22,6]],ROSE,4);
    }else shine(k,0,0,21,GOLD);
  });
}

// The club's blue regulation table, either side-on or from the rafters.
export function table(k,x,y,s=1,{top=false,net=true,wobble=0}={}){
  k.layer({x,y,scale:s,rot:wobble},()=>{
    if(top){
      k.rr(-349,-166,698,352,17,'#29284f',edge);
      k.rr(-350,-180,700,340,11,'#2177c8',edge);
      k.rect(-332,-164,664,308,null,{stroke:CREAM,width:5});
      k.line([[-330,-10],[330,-10]],CREAM,4);
      k.line([[2,-190],[2,173]],INK,14);
      k.line([[-4,-190],[-4,173]],CREAM,5);
      return;
    }
    for(const x of [-241,231]){
      k.poly([[x-22,-5],[x+11,-5],[x+33,121],[x+5,121]],'#354565',edge);
      k.circle(x+14,122,12,INK);
    }
    k.poly([[-338,3],[339,3],[355,22],[-354,22]],'#172d64',edge);
    k.poly([[-274,-94],[270,-94],[354,14],[-354,14]],'#267ace',edge);
    k.poly([[-272,-93],[270,-93],[296,-59],[-298,-59]],'#3159ac');
    k.line([[-263,-84],[263,-84],[328,5],[-328,5],[-263,-84]],CREAM,4);
    k.line([[-294,-43],[294,-43]],CREAM,3);
    if(net){
      k.poly([[-10,-132],[13,-132],[24,13],[-2,13]],'#b4dcf6',edge);
      for(let i=0;i<5;i++)k.line([[-8+i*5,-128],[-1+i*6,11]],'#555583',1.5);
      for(let i=0;i<10;i++)k.line([[-9+i*.8,-121+i*14],[15+i*.9,-121+i*14]],'#555583',1.5);
      k.line([[-10,-132],[13,-132]],CREAM,6);
      k.circle(-1,12,6,GOLD,edge);
    }
  });
}

// Reversible rubber blade, also usable as Kyle's makeshift frying pan.
export function paddle(k,x,y,s,rot=0,fill=ROSE,{pan=false}={}){
  k.layer({x,y,scale:s,rot},()=>{
    k.rr(-11,18,22,75,6,pan?'#373449':'#f5ac68',edge);
    k.rect(1,24,7,61,pan?'#242133':'#bd683f');
    k.ellipse(0,4,39,45,pan?'#353348':'#9f314c',edge);
    k.ellipse(0,-4,39,42,pan?'#77728d':fill,edge);
    k.ellipse(0,-4,31,33,null,{stroke:pan?'#d3cde2':CREAM,width:2,alpha:.66});
    k.poly([[-27,-19],[-4,-34],[14,-33],[-23,-8]],CREAM,{alpha:.57});
  });
}

// A humble forty-millimetre ball and its not-so-humble comet form.
export function ball(k,x,y,r,{angle=0,tail=0,fill=MINT}={}){
  if(tail>0){
    k.circle(x,y,r*5,k.rad(x,y,r*5,fill+'99',fill+'00'));
    k.layer({x,y,rot:angle},()=>{
      k.poly([[r*1.6,0],[r*.5,-r*1.6],[-tail*.38,-r*.83],[-tail,-r*.21],[-tail*.53,r*.24],[-tail*.2,r*.86],[0,r*1.48]],fill,{stroke:INK,width:4});
      k.poly([[r,0],[0,-r*.69],[-tail*.81,-r*.14],[-tail*.27,r*.38],[0,r*.73]],CREAM);
      k.line([[-tail*.55,r*1.2],[-tail*.23,r*1.1]],fill,3);
      k.line([[-tail*.72,-r],[-tail*.37,-r*.88]],CREAM,3);
    });
  }
  k.circle(x,y,r,CREAM,{stroke:INK,width:Math.max(2,r*.12)});
  k.arc(x,y,r*.74,65,195,{stroke:tail?fill:'#b8bad9',width:r*.24});
  k.circle(x-r*.3,y-r*.33,r*.22,'#fff');
}

// Cel-painted community gym with reused clock, benches and pendant fixtures.
export function gym(k,{sunset=false,furnished=true,light=true}={}){
  const wall=sunset?'#d67a8b':'#8ec2ef', beam=sunset?'#743756':'#3d518d';
  k.rect(-920,-640,3120,1870,wall);
  k.rect(-900,325,3080,143,sunset?'#924962':'#5271b0');
  k.rect(-900,454,3080,1170,sunset?'#e8a77d':'#ffc890');
  k.poly([[-900,454],[2180,454],[2180,510],[-900,622]],sunset?'#bc6c78':'#e3a078');
  for(let i=-8;i<=8;i++)k.line([[640+i*105,455],[640+i*360,1170]],sunset?'#bd7680':'#eda976',3);
  for(const y of [466,513,588,698,841])k.line([[-900,y],[2180,y]],sunset?'#bc6d78':'#e8a97d',3);
  k.poly([[300,464],[980,464],[1310,740],[-45,740]],null,{stroke:CREAM,width:8});
  k.line([[640,465],[640,745]],CREAM,5);
  for(const x of [-460,105,810,1375]){
    k.rect(x,82,366,221,beam,edge);
    k.rect(x+13,95,340,194,sunset?'#ffc48e':'#c7f7ff',edge);
    for(let i=0;i<3;i++)k.poly([[x+13+i*109,276],[x+101+i*112,96],[x+142+i*106,96],[x+52+i*111,276]],sunset?'#fff0bf':'#effdff',{alpha:.72});
    for(const d of [125,241])k.rect(x+d,96,9,193,beam);
    k.rect(x+10,192,347,8,beam);
  }
  for(const y of [60,321,448])k.rect(-900,y,3080,y===448?10:12,beam,edge);
  if(furnished){
    place(k,'prop.wall-clock',640,139,{scale:1.02});
    for(const x of [128,1152])place(k,'prop.waiting-bench',x,455,{scale:.61});
    for(const x of [420,860])place(k,'prop.pendant-lamp',x,98,{scale:.46});
  }
  if(sunset&&light)k.poly([[830,279],[1175,279],[1559,720],[380,720]],'#ffe3a0',{alpha:.27});
}

// Match flipboard: color-coded teams and explicit club tie-break rule.
export function scoreboard(k,x,y,left,right,s=1){
  k.layer({x,y,scale:s},()=>{
    k.rr(-147,-8,294,108,12,INK,{stroke:'#9c98cc',width:4});
    k.rr(-134,24,125,61,7,'#48254f');k.rr(9,24,125,61,7,'#21495f');
    k.text('MATTHEW + KYLE',-71,13,{size:14,max:112,font:'DejaVu Sans',small:true,fill:'#ff9dc3'});
    k.text('ARTHUR + EVELYN',70,13,{size:14,max:112,font:'DejaVu Sans',small:true,fill:MINT});
    type(k,String(left),-72,75,{size:56,fill:'#ff9dc3',width:4});
    type(k,String(right),72,75,{size:56,fill:MINT,width:4});
  });
}

// Varsity crest with its own paddle-and-comet insignia.
export function logo(k,x,y,s=1){
  k.layer({x,y,scale:s,rot:-5},()=>{
    k.poly([[-275,-144],[270,-144],[306,-99],[272,111],[0,192],[-275,111],[-306,-99]],INK,{stroke:CREAM,width:10});
    k.poly([[-266,-132],[260,-132],[288,-95],[258,101],[0,173],[-260,101],[-286,-95]],'#ef366c',{stroke:INK,width:7});
    k.poly([[-266,-132],[260,-132],[288,-95],[-283,-95]],'#ff8aac');
    k.poly([[-268,62],[269,62],[259,103],[0,172],[-260,103]],'#b92764');
    k.star(0,24,188,GOLD,{points:12,inner:.48,stroke:INK,width:6,rot:15});
    paddle(k,-213,89,.7,43,MINT);paddle(k,213,89,.7,-43,BLUE);
    ball(k,2,-112,18,{angle:-22,tail:114,fill:MINT});
    type(k,'PING PONG',0,-18,{size:94,fill:CREAM,max:529,width:13});
    type(k,'HEART',0,94,{size:152,fill:GOLD,max:489,width:17});
    shine(k,-305,-101,24,MINT);shine(k,304,33,31,CREAM);
  });
}

// An individually wrapped butterscotch from the champions' pocket.
export function sweet(k,x,y,s=1,rot=0){
  k.layer({x,y,scale:s,rot},()=>{
    for(const sx of [-1,1])k.layer({sx},()=>k.poly([[19,0],[43,-16],[40,-5],[47,9],[38,15],[19,7]],GOLD,edge));
    k.ellipse(0,0,25,18,'#f4ad46',edge);
    k.poly([[-22,5],[22,0],[18,11],[-15,14]],'#c26a30');
    k.line([[-12,-6],[7,-9]],CREAM,4);
  });
}

// A tiny foot wedge that pays off Matthew's childhood table repair.
export function wedge(k,x,y,s=1){
  k.layer({x,y,scale:s},()=>{
    k.poly([[-40,10],[0,-12],[38,10],[37,23],[-40,23]],'#e1ab78',edge);
    k.poly([[-40,10],[38,10],[37,23],[-40,23]],'#a36a59',edge);
    k.line([[-23,7],[0,-5],[18,5]],CREAM,2);
  });
}

// Project a piecewise, three-dimensional rally path with arcing lob segments.
export function rallyPoint(points,t){
  const i=Math.min(points.length-2,Math.max(0,points.findIndex(p=>p[0]>t)-1));
  const [a,x,y,z]=points[t>=points.at(-1)[0]?points.length-2:i];
  const [b,nx,ny,nz,arc=0]=points[t>=points.at(-1)[0]?points.length-1:i+1];
  const u=clamp((t-a)/(b-a));
  return [mix(x,nx,u),mix(y,ny,u)-4*u*(1-u)*arc,mix(z,nz,u)];
}
