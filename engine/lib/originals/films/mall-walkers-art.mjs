export const pink='#ff57ba', cyan='#63f8f5', ink='#180d31';
const mono='DejaVu Sans Mono';
const scenery={font:mono,small:true,quiet:true};

/** Draw an anodized chrome wordmark with a hard horizon reflected in the lettering. */
export function chrome(k,text,x,y,size,{max=1130,depth=7}={}){
  const style={size,font:'Archivo Black',weight:400,italic:true,max};
  k.text(text,x+depth,y+depth,{...style,fill:'#7e2f9e',stroke:'#2b113c',width:8,quiet:true});
  k.text(text,x,y,{...style,stroke:'#3e2159',width:5,fill:k.lin(0,-size*.76,0,0,
    [0,'#53489e'],[.24,'#bdb7ff'],[.46,'#ffffff'],[.49,'#94f7ff'],[.51,'#8d3692'],
    [.69,'#452064'],[.88,'#ffb3e8'],[1,'#fff2fa'])});
}

/** Paint a sunset disk interrupted by progressively wider scanline stripes. */
export function sunset(k,x,y,r){
  k.circle(x,y,r*1.65,k.rad(x,y,r*1.65,'#ff6ebb7a','#fc4ba700'));
  k.layer({clip:c=>c.arc(x,y,r,0,Math.PI*2)},()=>{
    const g=k.lin(x,y-r,x,y+r,'#fff0a5','#ff8bad','#f934ad');
    k.rect(x-r,y-r,2*r,1.05*r,g);
    for(let i=0;i<8;i++){
      const a=i/8,b=(i+1)/8,top=y+r*(.075+.95*a**1.45);
      k.rect(x-r,top,2*r,r*.95*(b**1.45-a**1.45)*(.68-i*.05),g);
    }
  });
}

/** Draw a palm silhouette with separately cut and illuminated fronds. */
export function palm(k,x,y,scale=1,flip=false){
  k.layer({x,y,scale,sx:flip?-1:1},()=>{
    const c=k.ctx;
    c.beginPath();c.moveTo(-15,0);c.quadraticCurveTo(-12,-116,31,-217);
    c.quadraticCurveTo(4,-116,6,0);c.closePath();
    k.ink('#221039',{stroke:'#8c428d',width:1.5});
    for(const [a,len,w] of [[-148,105,24],[-117,120,29],[-87,106,25],[-56,85,21],[-23,111,25],[3,120,27],[27,85,19],[58,62,15]]){
      k.layer({x:30,y:-215,rot:a},()=>{
        const edge=Array.from({length:7},(_,i)=>{
          const u=(i+1)/8;
          return [[len*u,-Math.sin(u*Math.PI)*w],[len*(u+.03),-Math.sin(u*Math.PI)*w*.68]];
        }).flat();
        k.poly([[0,0],...edge,[len,-2],[len*.83,11],[len*.57,14],[len*.26,9]],'#221039');
        k.line([[1,0],[len*.5,-4],[len,-2]],'#c13d8a',1.2,{alpha:.6});
      });
    }
  });
}

/** Place a faceted, veined Greek marble bust on a fluted plinth. */
export function bust(k,x,y,scale=1,flip=false){
  k.layer({x,y,scale,sx:flip?-1:1},()=>{
    const marble=k.lin(-90,0,90,-175,'#7966a0','#c1b0d9','#fff1f7','#a7a4d4');
    k.poly([[-81,0],[81,0],[67,-20],[-67,-20]],'#a194bd');
    k.rect(-52,-96,104,77,marble);
    for(let i=-44;i<=44;i+=11)k.rect(i,-91,3,69,'#9383ad',{alpha:.7});
    k.rect(-63,-100,126,11,'#decde8');
    k.poly([[-81,-100],[-66,-131],[-35,-148],[-23,-171],[-26,-203],[-19,-238],[19,-246],
      [38,-228],[40,-209],[53,-195],[40,-189],[37,-169],[26,-162],[12,-160],[13,-146],
      [57,-133],[72,-100]],marble);
    k.poly([[-31,-149],[-14,-155],[12,-160],[13,-146],[57,-133],[32,-123],[-1,-133],
      [-30,-118],[-66,-131]],'#a49bc9');
    k.poly([[16,-228],[38,-228],[40,-209],[53,-195],[35,-196],[35,-188],[25,-190],
      [23,-205],[31,-212],[17,-214]],'#f5ecf5');
    k.poly([[37,-169],[26,-162],[12,-160],[-8,-177],[7,-183],[21,-173]],'#b7abd3');
    k.line([[20,-210],[29,-213],[36,-211]],'#756590',2.3);
    k.line([[28,-182],[38,-182]],'#7f6c9a',1.8);
    for(let i=0;i<10;i++){
      const a=i*2.39,px=-5+22*Math.cos(a),py=-221+19*Math.sin(a);
      k.circle(px,py,8,k.rad(px-3,py-3,11,'#faeaf6','#9183ae'));
      k.arc(px,py,4,50,288,{stroke:'#9789b4',width:1.3});
    }
    k.line([[-64,-118],[-50,-122],[-38,-116],[-21,-120],[-15,-112]],'#e6c1e2',1.5);
    k.line([[-46,-70],[-28,-62],[-36,-48],[-13,-36]],'#d5bbdf',1.5);
  });
}

/** Paint a neon tile floor converging at a movable vanishing point. */
export function gridFloor(k,{x=640,y=382,speed=0}={}){
  k.rect(-300,y,1880,1040,k.lin(0,y,0,740,'#561d68','#37134f','#110d2e'));
  const g=k.lin(0,y,0,740,'#ff84d9','#ef4bce','#662aae');
  for(let i=-13;i<=13;i++)k.line([[x+i*5,y],[x+i*238,1150]],g,2.1);
  for(let i=0;i<17;i++){
    const z=(i+(k.t*speed)%1)/13, yy=y+z**3*410;
    k.line([[-300,yy],[1580,yy]],g,1+2*z);
  }
  k.line([[-300,y],[1580,y]],'#ffaddf',2);
}

/** Orbit a triangulated wireframe sculpture around a vertical axis. */
export function wireframe(k,x,y,r,{speed=.38,phase=0,color=cyan}={}){
  const a=k.t*speed+phase, points=Array.from({length:6},(_,i)=>{
    const p=a+i*Math.PI/3;
    return [x+Math.cos(p)*r,y+Math.sin(p)*r*.29,Math.sin(p)];
  });
  for(let i=0;i<points.length;i++){
    const p=points[i],q=points[(i+1)%points.length],alpha=p[2]<0?.29:.88;
    k.line([[x,y-r*.78],p,[x,y+r*.78],q,p],color,1.5,{alpha});
  }
}

/** Build the abandoned atrium around its pink skylight and shuttered shopfronts. */
export function atrium(k,{vanish=640,speed=0}={}){
  k.rect(-300,-200,1880,1620,k.lin(0,-10,0,450,'#130a2e','#502564','#fa80b7'));
  sunset(k,vanish,227,138);
  palm(k,vanish-245,376,1.12);
  palm(k,vanish+225,377,.87,true);
  for(const side of [-1,1]){
    const x=vanish+side*333, outer=vanish+side*1080;
    k.poly([[outer,26],[x,175],[x,382],[outer,507]],'#1a102f');
    k.line([[outer,64],[x,192],[x,378],[outer,448]],pink,4);
    k.line([[outer,102],[x,213]],cyan,2);
    k.line([[outer,248],[x,266]],'#a552b5',3);
    k.line([[outer,386],[x,351]],'#624185',2);
    for(let i=0;i<8;i++){
      const f=(i/8)**1.7,px=x+(outer-x)*f;
      k.line([[px,192-125*f],[px,378+70*f]],i%2?'#56376a':'#784d8f',2);
    }
  }
  gridFloor(k,{x:vanish,speed});
}

/** Animate thin illuminated jets and ripples in a stepped marble fountain. */
export function fountain(k,x,y,scale=1){
  k.layer({x,y,scale},()=>{
    k.ellipse(0,4,264,61,'#150b33');
    k.ellipse(0,-12,264,68,k.lin(0,-64,0,51,'#cfc3e4','#49447e','#2b1552'),{stroke:pink,width:3});
    k.ellipse(0,-26,251,50,'#251a59',{stroke:'#fdb3e3',width:4});
    k.ellipse(0,-23,222,35,k.lin(-220,0,220,0,'#382973','#279da8','#382973'));
    for(let i=0;i<4;i++){
      const n=(i+k.t*.9%1)/4;
      k.ellipse(0,-26,25+207*n,4+29*n,'none',{stroke:cyan,width:1.8,alpha:.8*(1-n)});
    }
    bust(k,0,-31,.87);
    for(let i=0;i<8;i++){
      const px=(i<4?-1:1)*(60+(i%4)*39);
      const py=-70-Math.abs(px)*.52,c=k.ctx;
      c.beginPath();c.moveTo(px*.26,-58);c.quadraticCurveTo(px*.62,py*1.65,px,-26);
      k.ink(null,{stroke:cyan,width:2.2,alpha:.68});
      const u=(k.t*.8+i*.37)%1;
      k.circle(px*(.26+.74*u),-58*(1-u)**2+2*py*1.65*u*(1-u)-26*u*u,3,'#e2ffff');
    }
  });
}

/** Draw a bank of purple escalators with moving chrome stair treads. */
export function escalators(k,x,y,scale=1){
  k.layer({x,y,scale},()=>{
    for(const d of [117,0]){
      k.poly([[d-317,30],[d-215,30],[d+250,-270],[d+152,-270]],'#261c48',
        {stroke:'#c3a6dc',width:3});
      k.layer({clip:c=>{c.moveTo(d-317,30);c.lineTo(d-215,30);c.lineTo(d+250,-270);c.lineTo(d+152,-270);c.closePath()}},()=>{
        for(let i=-1;i<25;i++){
          const u=(i+(k.t*.67+d*.01)%1)/23, px=d-317+469*u, py=30-300*u;
          k.line([[px-5,py],[px+111,py]],'#9a7fc5',3);
          k.line([[px-5,py+4],[px+111,py+4]],'#1c1038',3);
        }
      });
      for(const [j,color] of [[0,cyan],[101,pink]]){
        const rail=[[d+j-345,4],[d+j-311,-30],[d+j+151,-330],[d+j+190,-331],[d+j+216,-298]];
        k.poly([...rail,[d+j+165,-270],[d+j-316,26]],'#4b2c7355');
        k.line(rail,'#1c0c36',13);
        k.line(rail,color,4);
      }
    }
  });
}

/** Draw the kiosk and its main clock; lift its chrome grille with an opening fraction. */
export function kiosk(k,x,y,{scale=1,clock='9:59 AM',open=0}={}){
  k.layer({x,y,scale},()=>{
    k.ellipse(0,6,300,42,'#190d2b99');
    k.rect(-260,-306,520,306,k.lin(-260,0,260,0,'#532962','#e1589d','#3d225b'),
      {stroke:pink,width:3});
    k.rect(-236,-222,472,168,'#200f36',{stroke:cyan,width:4});
    k.circle(0,-145,98,k.rad(0,-145,98,'#ff9b8b88','#d233b800'));
    k.rect(-108,-99,216,42,'#18112d');
    k.text('NO ATTENDANT',0,-76,{...scenery,size:16,fill:'#f1b0ec'});
    const h=166*(1-open);
    k.layer({clip:[-234,-221,468,h]},()=>{
      k.rect(-234,-221,468,166,k.lin(-234,0,234,0,'#623b84','#9b76ad','#3f245e'));
      for(let i=0;i<12;i++){
        k.rect(-234,-221+i*14,468,3,'#e4addd');
        k.rect(-234,-217+i*14,468,2,'#381949');
      }
    });
    k.rect(-265,-56,530,10,'#ffc0dc');
    k.rect(-265,-46,530,37,'#492863');
    k.rect(-258,-308,516,82,'#231537',{stroke:'#ffe0b9',width:3});
    k.circle(-196,-268,23,k.lin(-215,-290,-183,-249,'#fff1ac','#ff7a66'));
    k.arc(-196,-268,16,23,280,{stroke:'#fff5c6',width:2});
    k.text('ORANGE JULIUS',26,-254,{font:'Archivo Black',weight:400,size:40,max:405,fill:'#ffe5b1'});
    k.rect(-105,-362,210,41,'#20132e',{stroke:'#b171be',width:2});
    k.text(clock,0,-333,{font:mono,size:24,fill:cyan});
  });
}

/** Lay a checkered timing strip flat across the tile floor. */
export function finishLine(k,y,{offset=0,tilt=0}={}){
  for(let row=0;row<2;row++)for(let i=-1;i<23;i++){
    const d=62*i+offset, top=y+d*tilt+row*13;
    k.poly([[d,top],[d+62,top+62*tilt],[d+66,top+13+62*tilt],[d+4,top+13]],
      (i+row)%2===0?'#fff1f9':'#432063');
  }
}

/** Draw a square-bevel desktop dialog with a blue title bar and raised button. */
export function dialog(k,x,y,w,{title,body,button,accent='#30247f'}){
  const h=button?190:124, bevel=(a,b,c,d)=>{
    k.rect(a,b,c,d,'#d7cedd',{stroke:'#251433',width:2});
    k.line([[a+2,b+d-2],[a+2,b+2],[a+c-2,b+2]],'#fff5ff',3);
    k.line([[a+3,b+d-2],[a+c-2,b+d-2],[a+c-2,b+2]],'#806e91',3);
  };
  k.rect(x+8,y+9,w,h,'#150b28a8');
  bevel(x,y,w,h);
  k.rect(x+7,y+7,w-14,38,k.lin(x,y,x+w,y,accent,'#806ac9'));
  k.text(title,x+20,y+33,{font:mono,size:20,align:'left',fill:'#fff'});
  k.rect(x+w-40,y+13,24,24,'#e8d7eb');
  k.line([[x+w-34,y+19],[x+w-22,y+31]],ink,2);
  k.line([[x+w-22,y+19],[x+w-34,y+31]],ink,2);
  k.text(body,x+w/2,y+91,{font:mono,size:30,max:w-36,fill:'#251735'});
  if(button){
    bevel(x+w/2-96,y+122,192,46);
    k.text(button,x+w/2,y+153,{font:mono,size:21,fill:'#251735'});
  }
}

/** Recolor a performer into a two-color tape image with an offset neon edge. */
export function neonWalker(k,id,x,y,scale,opts={}){
  const color=id==='m'?cyan:pink, shadow=id==='m'?'#223969':'#572458';
  const actor=()=>k.actor(id,x,y,scale,{shadow:false,feet:opts.motion!=='walk',...opts});
  k.plate(actor,{silhouette:color,dx:id==='m'?-4:4,dy:-3,alpha:.95});
  k.plate(()=>{
    actor();
    const c=k.ctx;
    c.save();c.globalCompositeOperation='source-atop';
    k.rect(x-360*scale,y-500*scale,720*scale,550*scale,k.lin(x,y-375*scale,x,y,
      id==='m'?'#8bf3fa':'#ffc4e9',shadow),{alpha:.46});
    c.restore();
  });
}

/** Add thin tape scanlines, drifting head noise and optional RGB separation. */
export function tape(k,{split=false}={}){
  if(split)k.aberration(4);
  k.scanlines(.14);
  const y=50+(k.t*37)%620;
  k.rect(0,y,1280,2,'#fb95e6',{alpha:.26});
  k.rect(0,y+3,1280,1,cyan,{alpha:.23});
}
