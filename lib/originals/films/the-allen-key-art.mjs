// Custom vector art helpers for THE ALLEN KEY: flat-pack archaeology & Scandinavian manual graphics.
import {TAU,rnd,clamp,mix} from '../cine.mjs';

const INK='#111827';
const COBALT='#1646a0';
const DEEP='#0e2c6b';
const PAPER='#f5f8fd';
const KRAFT='#c99862';
const KRAFT_DARK='#9b6b3a';
const BIRCH='#e5c792';
const BIRCH_DARK='#b98f52';
const GOLD='#f7c948';
const GOLD_HI='#fff0a8';
const GOLD_DARK='#a67312';

/** Draw a living-room archaeological excavation rug with Nordic trim, chalk dig grid, and sector markers. */
export function excavationRug(k,x,y,w,h,{grid=true,markers=true}={}){
  k.layer({x,y},()=>{
    // Outer rug shadow and fringe
    k.rr(-w/2-6,-h/2+6,w+12,h+8,10,'#00000038');
    for(let i=0;i<16;i++){
      const fy=-h/2+10+(i/15)*(h-20);
      k.line([[-w/2-14,fy],[-w/2,fy]],'#dcd3be',2.5);
      k.line([[w/2,fy],[w/2+14,fy]],'#dcd3be',2.5);
    }
    // Woven rug body
    k.rr(-w/2,-h/2,w,h,8,'#d7cbb3',{stroke:'#8a795d',width:3});
    k.rr(-w/2+16,-h/2+14,w-32,h-28,4,'#e6dcc7',{stroke:COBALT,width:3});
    // Nordic diamond border
    const step=36;
    for(let px=-w/2+34;px<=w/2-34;px+=step){
      k.poly([[px,-h/2+24],[px+8,-h/2+30],[px,-h/2+36],[px-8,-h/2+30]],COBALT,{alpha:.55});
      k.poly([[px,h/2-36],[px+8,h/2-30],[px,h/2-24],[px-8,h/2-30]],COBALT,{alpha:.55});
    }
    // Archaeological chalk string grid
    if(grid){
      for(let i=1;i<=3;i++){
        const gx=-w/2+20+(i/4)*(w-40);
        k.line([[gx,-h/2+18],[gx,h/2-18]],'#ffffff99',1.8,{dash:[8,6]});
      }
      for(let j=1;j<=2;j++){
        const gy=-h/2+18+(j/3)*(h-36);
        k.line([[-w/2+20,gy],[w/2-20,gy]],'#ffffff99',1.8,{dash:[8,6]});
      }
    }
    if(markers){
      const tags=[['A1',-w/2+48,-h/2+52],['B2',w/2-68,-h/2+52],['4B',-w/2+48,h/2-40]];
      for(const [lbl,mx,my] of tags){
        k.rr(mx-18,my-12,36,20,4,GOLD,{stroke:INK,width:1.5});
        k.text(lbl,mx,my+3,{size:12,font:'DejaVu Sans Mono',weight:700,fill:INK,small:true,quiet:true});
      }
    }
  });
}

/** Draw the FJÄLLBÖK flat-pack corrugated cardboard slab with barcode and optional opening flap progress. */
export function flatPackBox(k,x,y,scale=1,{open=0,rot=0}={}){
  const u=clamp(open);
  k.layer({x,y,scale,rot},()=>{
    // Ground shadow
    k.rr(-235,-58,476,132,8,'#00000033');
    // Main corrugated slab
    k.poly([[-230,-62],[230,-62],[242,60],[-242,60]],KRAFT,{stroke:INK,width:4});
    // Side thickness edge
    k.poly([[-242,60],[242,60],[238,76],[-238,76]],KRAFT_DARK,{stroke:INK,width:3});
    // Inner contents revealed when flap opens
    if(u>.02){
      k.poly([[-210,-52],[210,-52],[216,46],[-216,46]],'#3c2a18');
      // Birch planks stacked inside
      k.rr(-196,-42,392,26,3,BIRCH,{stroke:INK,width:2});
      k.rr(-196,-10,392,26,3,'#d7b57c',{stroke:INK,width:2});
      // Hardware plastic bag glint
      k.rr(92,16,94,24,6,'#ffffffaa',{stroke:'#9ec5fe',width:2});
      for(let i=0;i<7;i++)k.circle(106+i*11,28,2.8,'#8592a6');
    }
    // Opening cardboard lid flap
    const lidY=mix(0,-84,u),lidSy=mix(1,-.35,u);
    k.layer({x:0,y:-62,sy:Math.max(.08,Math.abs(lidSy))},()=>{
      const flip=lidSy<0;
      k.poly([[-230,0],[230,0],[240,flip?-112:122],[-240,flip?-112:122]],flip?KRAFT_DARK:KRAFT,{stroke:INK,width:4});
      if(!flip){
        // Packaging tape seam
        k.rect(-232,54,464,14,'#d9b382',{alpha:.75});
        // Scandinavian shipping label
        k.rr(-195,14,225,84,4,PAPER,{stroke:INK,width:2.5});
        k.rect(-195,14,225,22,COBALT);
        k.text('FJÄLLBÖK',-184,30,{size:16,font:'Montserrat',weight:800,fill:'#fff',align:'left',small:true,quiet:true});
        k.text('48 SCREWS · 12 CAM LOCKS',-184,54,{size:11,font:'DejaVu Sans Mono',weight:700,fill:INK,align:'left',small:true,quiet:true});
        k.text('42 KG · 2 PERSONS',-184,72,{size:11,font:'DejaVu Sans Mono',weight:700,fill:COBALT,align:'left',small:true,quiet:true});
        // Barcode stripes
        for(let b=0;b<14;b++)k.rect(-184+b*8,79,b%3===0?4:2,12,INK);
        // Right side warning icons
        k.rr(62,18,136,76,4,'#b9834d',{stroke:INK,width:2});
        k.text('FJÄLLBÖK',130,52,{size:22,font:'Anton',weight:400,fill:INK,small:true,quiet:true});
        k.text('FLAT-PACK ARCHIVE',130,76,{size:11,font:'Inter',weight:800,fill:'#3b2612',small:true,quiet:true});
      }
    });
    if(u>.05)k.line([[-228,-62],[228,-62]],'#2a1a0a',3,{alpha:u});
    void lidY;
  });
}

/** Draw a labeled archaeological hardware sorting tray with screws, cam locks, and dowels. */
export function hardwareTray(k,x,y,scale=1,{label='48× SCREWS',filled=1,kind='screws'}={}){
  k.layer({x,y,scale},()=>{
    k.rr(-74,-40,148,80,10,'#00000028');
    k.rr(-72,-44,144,76,10,PAPER,{stroke:COBALT,width:3});
    k.rr(-62,-34,124,42,6,'#e3ebf7',{stroke:'#9fb6dc',width:1.5});
    const count=Math.max(0,Math.round(10*clamp(filled)));
    for(let i=0;i<count;i++){
      const px=-48+(i%5)*24,py=-22+Math.floor(i/5)*18;
      if(kind==='screws'){
        k.line([[px-7,py],[px+7,py]],'#4b5563',3.5);
        k.circle(px-7,py,4,'#94a3b8',{stroke:INK,width:1.4});
      }else if(kind==='cams'){
        k.circle(px,py,6.5,'#cbd5e1',{stroke:INK,width:1.6});
        k.line([[px-4,py],[px+4,py]],INK,1.6);
      }else{
        k.rr(px-9,py-3.5,18,7,2,BIRCH,{stroke:BIRCH_DARK,width:1.4});
      }
    }
    k.rr(-64,12,128,16,3,COBALT);
    k.text(label,0,24,{size:11,font:'DejaVu Sans Mono',weight:700,fill:'#fff',small:true,quiet:true});
  });
}

/** Draw the gleaming golden L-shaped hexagonal Allen key with chamfered specular highlights. */
export function allenKey(k,x,y,scale=1,{rot=0,glow=0,glint=true}={}){
  k.layer({x,y,scale,rot},()=>{
    if(glow>0){
      k.circle(0,0,120,k.rad(0,0,120,`rgba(255,232,140,${(.45*clamp(glow)).toFixed(2)})`,'rgba(255,232,140,0)'));
    }
    // Drop shadow
    k.poly([[-18,-122],[14,-122],[14,56],[98,56],[98,88],[-18,88]],'#00000033',{alpha:.6});
    // Outer L-shape body
    const body=[[-22,-128],[12,-128],[12,50],[96,50],[96,84],[-22,84]];
    k.poly(body,k.lin(-22,-128,96,84,GOLD_HI,GOLD,GOLD_DARK),{stroke:INK,width:4.5});
    // Inner hexagonal facet ridges
    k.line([[-10,-124],[-10,72],[92,72]],GOLD_HI,4);
    k.line([[2,-124],[2,60],[92,60]],GOLD_DARK,3);
    // Hexagonal tip face at short end
    k.poly([[92,50],[102,55],[102,79],[92,84],[86,78],[86,56]],GOLD_HI,{stroke:INK,width:3});
    // Top hex chamfer
    k.poly([[-22,-128],[-12,-136],[4,-136],[12,-128]],GOLD_HI,{stroke:INK,width:3});
    // Animated specular glint sweep
    if(glint){
      const gy=mix(-115,65,(Math.sin(k.t*2.4)+1)/2);
      k.star(-4,gy,14,'#ffffff',{points:4,inner:.22,rot:k.t*40,alpha:.85});
    }
  });
}

/** Draw an arrowhead at the exact arc-length tip of a polyline traced by k.trace(pts, u). */
function traceArrowHead(k,pts,u,color,size=14){
  const q=clamp(u);
  if(q<=.02||pts.length<2)return;
  const lens=pts.slice(1).map(([px,py],i)=>Math.hypot(px-pts[i][0],py-pts[i][1]));
  const total=lens.reduce((a,b)=>a+b,0);
  if(total<=0)return;
  let left=total*q,seg=0,frac=0;
  for(let i=0;i<lens.length;i++){
    if(left<=lens[i]||i===lens.length-1){seg=i;frac=lens[i]>0?clamp(left/lens[i]):1;break}
    left-=lens[i];
  }
  const [x0,y0]=pts[seg],[x1,y1]=pts[seg+1];
  const tx=mix(x0,x1,frac),ty=mix(y0,y1,frac),ang=Math.atan2(y1-y0,x1-x0);
  k.layer({x:tx,y:ty,rot:ang*180/Math.PI},()=>{
    k.poly([[size*.6,0],[-size*.8,-size*.55],[-size*.8,size*.55]],color);
  });
}

/** Draw a deadpan Scandinavian stick-figure pictogram inside a blueprint warning box. */
function stickPictogram(k,x,y,kind,{label=''}={}){
  k.layer({x,y},()=>{
    k.rr(-74,-58,148,116,8,'#ffffff',{stroke:COBALT,width:3});
    if(kind==='no-cry'){
      // Stick person sitting with tears + red slash circle
      k.circle(-8,-26,11,'none',{stroke:INK,width:3});
      k.line([[-8,-15],[-8,12]],INK,3);
      k.line([[-8,-6],[-22,6]],INK,3);
      k.line([[-8,-6],[6,6]],INK,3);
      k.line([[-8,12],[-20,28]],INK,3);
      k.line([[-8,12],[6,28]],INK,3);
      // Teardrops
      k.circle(10,-22,3,'#3d82f6');
      k.circle(15,-12,3.5,'#3d82f6');
      // Prohibition circle & slash
      k.circle(0,-4,36,'none',{stroke:'#d93829',width:4});
      k.line([[-25,-29],[25,21]],'#d93829',4);
    }else{
      // Two stick figures holding a plank + phone icon
      for(const dx of [-26,26]){
        k.circle(dx,-24,10,'none',{stroke:INK,width:3});
        k.line([[dx,-14],[dx,14]],INK,3);
        k.line([[dx,14],[dx-10,30]],INK,3);
        k.line([[dx,14],[dx+10,30]],INK,3);
        k.line([[dx,-4],[dx+(dx<0?16:-16),0]],INK,3);
      }
      // Shared shelf plank
      k.rr(-22,-6,44,10,2,COBALT);
      // Checkmark
      k.line([[-6,-40],[0,-34],[12,-46]],'#1f9d55',3.5);
    }
    if(label){
      k.text(label,0,49,{size:12,font:'Montserrat',weight:800,fill:DEEP,small:true,quiet:true});
    }
  });
}

/** Draw a crisp Scandinavian white-and-cobalt wordless assembly manual page (STEP 4) with pictograms. */
export function manualPage(k,x,y,scale=1,{step='4',traceProgress=1,showWarnings=true}={}){
  k.layer({x,y,scale},()=>{
    // Page drop shadow & sheet
    k.rr(-292,-216,596,444,10,'#00000033');
    k.rr(-296,-222,592,444,8,PAPER,{stroke:COBALT,width:4});
    // Blueprint header strip
    k.rect(-296,-222,592,56,COBALT);
    k.text('FJÄLLBÖK',-274,-184,{size:28,font:'Montserrat',weight:900,fill:'#fff',align:'left',small:true,quiet:true});
    k.text('48× SCREWS · 12× CAM · 1× HEX',274,-186,{size:14,font:'DejaVu Sans Mono',weight:700,fill:GOLD_HI,align:'right',small:true,quiet:true});
    // Giant step number
    k.text(step,-240,-98,{size:78,font:'Anton',weight:400,fill:DEEP,small:true,quiet:true});
    k.line([[-276,-78],[276,-78]],'#c7d7f0',2);
    // Diagram: Panel C joining vertical side frame with dowels
    k.layer({x:-40,y:45},()=>{
      // Vertical side panel
      k.poly([[-120,-86],[-94,-96],[-94,104],[-120,114]],'#dce8fb',{stroke:DEEP,width:3});
      // Horizontal Panel C
      k.poly([[-44,-14],[144,-54],[164,-40],[-24,0]],'#ffffff',{stroke:DEEP,width:3});
      k.text('PANEL C',62,-22,{size:16,font:'Montserrat',weight:800,fill:COBALT,rot:-12,small:true,quiet:true});
      // Exploded dowel pins & cam locks
      for(let i=0;i<3;i++){
        const dy=-46+i*44;
        k.rr(-76,dy-4,22,8,2,GOLD,{stroke:DEEP,width:2});
        k.circle(-106,dy,4.5,COBALT);
      }
      // Animated assembly trace arrow (arc-length-accurate arrowhead)
      const arrowPts=[[112,-76],[40,-76],[-32,-46],[-88,-46]];
      k.trace(arrowPts,traceProgress,COBALT,4,{dash:[10,6]});
      traceArrowHead(k,arrowPts,traceProgress,COBALT,13);
      // Part callout bubble
      k.circle(136,56,28,'#ffffff',{stroke:COBALT,width:3});
      k.rr(122,52,28,8,2,BIRCH,{stroke:DEEP,width:2});
      k.text('#101350',136,98,{size:13,font:'DejaVu Sans Mono',weight:700,fill:DEEP,small:true,quiet:true});
    });
    // Deadpan warning pictograms on the right
    if(showWarnings){
      stickPictogram(k,194,-118,'no-cry',{label:'NO CRYING ALONE'});
      stickPictogram(k,194,20,'call-friend',{label:'CALL FRIEND'});
    }
    // Footer page code
    k.text('AA-4812-REV.7  ·  DESIGNED IN NORDIA',0,204,{size:12,font:'DejaVu Sans Mono',weight:700,fill:'#5b76a8',small:true,quiet:true});
  });
}

/** Draw the FJÄLLBÖK Scandinavian birch bookshelf with build progress (0..1) and optional wobble tilt. */
export function bookshelf(k,x,y,scale=1,{build=1,wobble=0,upsideDownC=false}={}){
  const u=clamp(build);
  k.layer({x,y,scale,rot:wobble},()=>{
    const w=260,h=380;
    // Ground contact shadow
    k.ellipse(0,4,w*.56,16,'#00000035');
    // Backboard (appears after 0.55)
    if(u>.55){
      const a=clamp((u-.55)/.25);
      k.rect(-w/2+10,-h+10,w-20,h-20,'#d4b47e',{alpha:a});
    }
    // Left and right upright frames
    const sideH=h*clamp(u/.35);
    if(sideH>4){
      k.rr(-w/2,-sideH,22,sideH,3,BIRCH,{stroke:INK,width:3.5});
      k.rr(w/2-22,-sideH,22,sideH,3,BIRCH,{stroke:INK,width:3.5});
    }
    // Five horizontal shelves (bottom, 3 middle, top)
    const shelves=5;
    for(let i=0;i<shelves;i++){
      const threshold=.15+i*.17;
      const su=clamp((u-threshold)/.16);
      if(su<=0)continue;
      const sy=-16-(i/(shelves-1))*(h-34);
      const isC=i===2&&upsideDownC;
      k.layer({x:0,y:sy,scale:1,alpha:su,rot:isC?180:0},()=>{
        k.rr(-w/2+18,-9,w-36,18,2,isC?'#d9a55c':BIRCH,{stroke:INK,width:3});
        // Cam-lock silver dots
        k.circle(-w/2+32,0,4,'#cbd5e1',{stroke:INK,width:1.4});
        k.circle(w/2-32,0,4,'#cbd5e1',{stroke:INK,width:1.4});
        if(isC){
          k.text('PANEL C',0,5,{size:12,font:'Montserrat',weight:800,fill:DEEP,small:true,quiet:true});
        }
      });
    }
    // Decorative books & ceramic vase once fully built
    if(u>.92){
      const a=clamp((u-.92)/.08);
      k.layer({alpha:a},()=>{
        const books=[[-82,-220,22,64,COBALT],[-58,-212,18,56,'#c94a38'],[-38,-226,24,70,'#2b7a5b'],[36,-126,20,58,GOLD],[58,-132,22,64,DEEP]];
        for(const [bx,by,bw,bh,col] of books)k.rr(bx,by,bw,bh,2,col,{stroke:INK,width:2});
      });
    }
  });
}

/** Draw the documentary hardware screw counter HUD (e.g. SCREWS USED: 36/48). */
export function screwCounterHud(k,x,y,count,total=48,{stepLabel='ASSEMBLY LOG',quietCount=true}={}){
  const clamped=Math.round(clamp(count,0,total));
  const frac=total>0?clamped/total:0;
  k.layer({x,y},()=>{
    k.rr(-176,-48,352,96,12,'#0e2248e6',{stroke:GOLD,width:3});
    k.text(stepLabel,-156,-22,{size:14,font:'DejaVu Sans Mono',weight:700,fill:GOLD_HI,align:'left',small:true,quiet:true});
    k.text('SCREWS:',-156,12,{size:26,font:'Montserrat',weight:900,fill:'#cfe0ff',align:'left'});
    k.text(`${clamped}/${total}`,-20,12,{size:28,font:'Montserrat',weight:900,fill:'#ffffff',align:'left',quiet:quietCount});
    // Progress bar
    k.rr(-156,24,312,12,6,'#ffffff26');
    if(frac>0)k.rr(-156,24,Math.max(12,312*frac),12,6,frac>=1?'#34d399':GOLD);
    // Tiny screw icon on right
    k.circle(136,-4,14,'#1e3a6e',{stroke:GOLD,width:2});
    k.line([[128,-4],[144,-4]],GOLD_HI,3);
  });
}

/** Draw the hero grooved birch wooden dowel (PART #101350) with fluted ribs and orbiting shading. */
export function woodenDowel(k,x,y,scale=1,{rot=0,orbit=0,glow=0}={}){
  k.layer({x,y,scale,rot},()=>{
    if(glow>0){
      k.circle(0,0,110,k.rad(0,0,110,`rgba(255,232,140,${(.55*clamp(glow)).toFixed(2)})`,'rgba(255,232,140,0)'));
    }
    const len=138,rad=22;
    // Shadow beneath dowel
    k.ellipse(0,rad+14,len*.58,12,'#00000044');
    // Cylindrical dowel body
    const bodyGrad=k.lin(0,-rad,0,rad,'#f5deb3',BIRCH,BIRCH_DARK);
    k.rr(-len/2,-rad,len,rad*2,10,bodyGrad,{stroke:INK,width:3.5});
    // Fluted longitudinal grooves shifting slightly with orbit angle
    const shift=Math.sin(orbit)*5;
    for(let i=-2;i<=2;i++){
      const gy=i*7.5+shift*.5;
      if(Math.abs(gy)<rad-4){
        k.line([[-len/2+12,gy],[len/2-12,gy]],'#9c7238',2.2,{alpha:.7});
      }
    }
    // Chamfered elliptical end cap
    const endX=len/2-6;
    k.ellipse(endX,0,9,rad-2,'#f2d6a2',{stroke:INK,width:3});
    k.ellipse(endX,0,4,rad*.45,'#c89d60');
    // Subtle specular rim
    k.line([[-len/2+14,-rad+6],[len/2-14,-rad+6]],'#fff6de',3,{alpha:.65});
  });
}

/** Draw a crimson velvet museum spare-parts drawer holding 11 mystery Allen keys and the PART #101350 dowel. */
export function velvetDrawer(k,x,y,scale=1,{open=1,dowelIn=1}={}){
  const u=clamp(open);
  k.layer({x,y:y+(1-u)*220,scale},()=>{
    // Outer walnut cabinet frame
    k.rr(-410,-220,820,440,14,'#3b2314',{stroke:INK,width:6});
    // Crimson velvet interior
    k.rr(-384,-194,768,388,8,k.rad(0,-20,440,'#6e1838','#3c0b1e'),{stroke:GOLD_DARK,width:3});
    // Brass museum header plaque
    k.rr(-220,-176,440,42,6,k.lin(-220,-176,220,-134,GOLD_HI,GOLD,GOLD_DARK),{stroke:INK,width:2.5});
    k.text('ARCHIVE OF UNEXPLAINED HARDWARE',0,-148,{size:19,font:'Montserrat',weight:900,fill:INK,small:true,quiet:true});
    // 11 mystery Allen keys in neat brass-framed slots (2 rows: 6 top, 5 bottom + 1 dowel slot)
    for(let i=0;i<11;i++){
      const col=i%6,row=Math.floor(i/6);
      const sx=-300+col*120,sy=-62+row*148;
      // Recessed velvet cradle
      k.rr(sx-44,sy-52,88,104,8,'#260612',{stroke:GOLD_DARK,width:1.8});
      // Mini Allen key inside
      const ks=.24+rnd(i,7)*.05;
      allenKey(k,sx-6,sy+4,ks,{rot:-8+rnd(i,3)*16,glint:false});
      k.text(`KEY #${String(i+1).padStart(2,'0')}`,sx,sy+44,{size:11,font:'DejaVu Sans Mono',weight:700,fill:GOLD_HI,small:true,quiet:true});
    }
    // 12th slot: velvet shrine for PART #101350 wooden dowel
    const dx=300,dy=86;
    k.rr(dx-54,dy-54,108,108,10,'#260612',{stroke:GOLD,width:3});
    if(dowelIn>.05){
      k.layer({x:dx,y:dy-6,scale:clamp(dowelIn)*.52,alpha:clamp(dowelIn)},()=>{
        woodenDowel(k,0,0,1,{rot:-14,glow:.7});
      });
    }
    k.text('#101350',dx,dy+44,{size:12,font:'DejaVu Sans Mono',weight:700,fill:GOLD_HI,small:true,quiet:true});
    // Brass drawer pull handle at bottom
    k.rr(-84,198,168,26,12,GOLD,{stroke:INK,width:3});
  });
}

/** Draw a Nordic archaeological telemetry compass reticle using k.arc (0° = 12 o'clock clockwise). */
export function compassOverlay(k,x,y,r=54,{sweep=240,color=GOLD}={}){
  k.layer({x,y},()=>{
    k.circle(0,0,r,'#0e224888',{stroke:'#ffffff44',width:2});
    // k.arc measures degrees clockwise from 12 o'clock (0° = top, 90° = right)
    k.arc(0,0,r-7,0,sweep,{stroke:color,width:4});
    k.line([[0,-r-6],[0,-r+8]],color,3);
    k.line([[r-8,0],[r+6,0]],'#ffffff88',2);
    k.line([[-r-6,0],[-r+8,0]],'#ffffff88',2);
    k.line([[0,r-8],[0,r+6]],'#ffffff88',2);
    k.text('N',0,-r+22,{size:13,font:'DejaVu Sans Mono',weight:700,fill:color,small:true,quiet:true});
  });
}
