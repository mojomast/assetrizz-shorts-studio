// Reusable art for FLAT-PACK PHANTOM (haunted-ikea): Scandinavian showroom,
// wordless stick-figure manual, Allen key, dowels, cam-lock screw, ghost aura,
// SKRÄPBLÖK bookcase (with cafeteria portal), and steaming meatball plate.
import {TAU,clamp,mix,rnd} from '../cine.mjs';

const INK='#1f2630';
const O={stroke:INK,width:3.5};
const BLUE='#0d4f9c';
const YELLOW='#f6c927';
const BIRCH='#e6c38d';
const BIRCH_DARK='#b88b52';
const ECTO='#6ef7d2';

/** Nordic blue-and-yellow showroom sign banner; (x,y) is its top-centre. */
export function warehouseBanner(k,x=640,y=42,{title='BJÖRNMARK',sub='FLAT-PACK WAREHOUSE · AISLE 13',scale=1}={}){
  k.layer({x,y,scale},()=>{
    k.rr(-330,0,660,104,10,BLUE,{stroke:INK,width:4});
    k.rr(-316,12,632,80,6,null,{stroke:YELLOW,width:4});
    k.text(title,0,58,{size:44,font:'Archivo Black',weight:400,fill:YELLOW,tracking:4,quiet:true});
    k.text(sub,0,84,{size:16,font:'Inter',weight:800,fill:'#eef5ff',tracking:2,small:true,quiet:true});
  });
}

/** Flat-pack cardboard box for SKRÄPBLÖK; (x,y) is its bottom centre. */
export function flatPackBox(k,x,y,{scale=1,glow=0,open=0,rot=0}={}){
  k.layer({x,y,scale,rot},()=>{
    if(glow>0){
      k.ellipse(0,-48,210,72,k.rad(0,-48,210,`rgba(110,247,210,${.45*glow})`,'rgba(110,247,210,0)'));
    }
    // Box body (flat wide Scandinavian flat-pack carton)
    k.rr(-190,-86,380,86,6,k.lin(0,-86,0,0,'#c99c63','#9f723c'),O);
    k.rect(-190,-52,380,10,'#7e582a',{alpha:.45});
    // Blue/yellow label strip
    k.rr(-150,-74,210,56,4,'#f5efe0',{stroke:INK,width:2.5});
    k.rect(-150,-74,210,18,BLUE);
    k.text('SKRÄPBLÖK',-45,-60,{size:15,font:'Archivo Black',weight:400,fill:YELLOW,small:true,quiet:true});
    k.text('BOOKCASE · 1x ALLEN',-45,-34,{size:13,font:'Inter',weight:800,fill:INK,small:true,quiet:true});
    // Price badge
    k.rr(78,-74,94,56,4,YELLOW,{stroke:INK,width:2.5});
    k.text('$14.99',125,-48,{size:22,font:'Anton',weight:400,fill:BLUE,small:true,quiet:true});
    k.text('NO RETURNS',125,-28,{size:11,font:'Inter',weight:800,fill:'#9a1f1f',small:true,quiet:true});
    if(open>0){
      const lift=open*48;
      k.poly([[-190,-86],[-140,-86-lift],[140,-86-lift],[190,-86]],'#d8af78',O);
    }
  });
}

/** Wordless Scandinavian stick-figure manual card; (x,y) is its centre. step 1..5. */
export function manualCard(k,x,y,{step=1,scale=1,rot=0,ghost=false}={}){
  k.layer({x,y,scale,rot},()=>{
    // Paper sheet with soft shadow
    k.rr(-168,-206,336,412,8,'#00000033',{alpha:.45});
    k.rr(-175,-215,336,412,8,'#f8f6ef',{stroke:INK,width:4});
    // Top bar with big step number and icon
    k.rect(-175,-215,336,56,'#1f2630');
    k.circle(-132,-187,20,'#f8f6ef');
    k.text(String(step),-132,-179,{size:24,font:'Archivo Black',weight:400,fill:INK,small:true,quiet:true});
    k.text('SKRÄPBLÖK',12,-179,{size:22,font:'Archivo Black',weight:400,fill:YELLOW,tracking:2,small:true,quiet:true});

    // Helper: minimalist Scandinavian stick figure
    const stick=(sx,sy,s=1,{frown=false,arms='down',hat=false}={})=>{
      k.layer({x:sx,y:sy,scale:s},()=>{
        k.circle(0,-58,18,hat?'#d8fff4':'#f8f6ef',{stroke:INK,width:4});
        k.circle(-6,-62,2.5,INK);k.circle(6,-62,2.5,INK);
        if(frown)k.arc(0,-44,7,-55,55,{stroke:INK,width:3});
        else k.arc(0,-55,7,125,235,{stroke:INK,width:3});
        if(hat){
          k.rect(-18,-80,36,6,INK);k.rect(-12,-104,24,24,INK);
          // Wavy ghost tail
          k.poly([[-16,-36],[16,-36],[20,18],[8,8],[0,20],[-8,8],[-20,18]],'#d8fff4',{stroke:INK,width:3.5});
        }else{
          k.line([[0,-40],[0,14]],INK,4.5);
          k.line([[0,14],[-16,54]],INK,4.5);k.line([[0,14],[16,54]],INK,4.5);
        }
        if(arms==='up'){k.line([[0,-28],[-28,-50]],INK,4.5);k.line([[0,-28],[28,-50]],INK,4.5)}
        else if(arms==='point'){k.line([[0,-28],[-22,-10]],INK,4.5);k.line([[0,-28],[34,-28]],INK,4.5)}
        else{k.line([[0,-28],[-22,4]],INK,4.5);k.line([[0,-28],[22,4]],INK,4.5)}
      });
    };

    // Panel border
    k.rr(-148,-138,282,226,6,'#ffffff',{stroke:INK,width:2.5});

    if(step===1){
      // Step 1: 1 person + 1x Allen key + question mark
      stick(-66,18,1,{arms:'point'});
      k.line([[22,-20],[74,-20],[74,40]],INK,10);
      k.text('?',24,-70,{size:54,font:'Archivo Black',weight:400,fill:BLUE,small:true,quiet:true});
      k.text('1x  ALLEN  ·  0x  HELP',-7,138,{size:17,font:'Inter',weight:800,fill:INK,small:true,quiet:true});
    }else if(step===2){
      // Step 2: Dowel + ghost critiquing with spirit level
      stick(-78,18,.9,{frown:true,arms:'down'});
      stick(54,8,.95,{frown:true,arms:'point',hat:true});
      k.rect(-24,-10,48,14,'#d8b074',{stroke:INK,width:3});
      k.line([[0,-46],[0,-16]],'#c92a2a',3,{dash:[5,4]});
      k.text('≠ 0.03 mm',-7,138,{size:18,font:'Inter',weight:800,fill:'#b02020',small:true,quiet:true});
    }else if(step===3){
      // Step 3: 1x Cam-lock falling into vortex
      k.circle(-48,-46,24,'#d0d6dc',{stroke:INK,width:4});
      k.line([[-58,-46],[-38,-46]],INK,3);k.line([[-48,-56],[-48,-36]],INK,3);
      k.line([[-48,-12],[-48,28]],INK,3,{dash:[5,4]});
      k.ellipse(-48,48,44,14,'#6d3bb8',{stroke:INK,width:3});
      stick(62,18,.9,{frown:true,arms:'up'});
      k.text('1x CAM-LOCK (DO NOT DROP)',-7,138,{size:16,font:'Inter',weight:800,fill:INK,small:true,quiet:true});
    }else if(step===4){
      // Step 4: Upside-down shelf debate
      k.layer({x:-42,y:-24,rot:180},()=>{
        k.rr(-44,-54,88,108,4,BIRCH,{stroke:INK,width:3.5});
        for(const yy of [-18,18])k.line([[-44,yy],[44,yy]],INK,3);
        k.rect(-48,42,96,12,BIRCH_DARK,{stroke:INK,width:3});
      });
      k.arc(52,-24,34,-40,210,{stroke:BLUE,width:5});
      k.poly([[82,-42],[96,-20],[72,-20]],BLUE);
      k.text('THIS WAY UP (?)',-7,138,{size:18,font:'Inter',weight:800,fill:INK,small:true,quiet:true});
    }else{
      // Step 5: Completed shelf opens meatball portal
      k.rr(-74,-100,136,164,4,BIRCH,{stroke:INK,width:4});
      k.ellipse(-6,-18,46,56,BLUE,{stroke:YELLOW,width:5});
      for(const [mx,my] of [[-18,-10],[6,-14],[-4,-28],[12,-2]])k.circle(mx,my,9,'#7a3b1a',{stroke:INK,width:2});
      k.text('STEP 5: MEATBALLS',-7,138,{size:18,font:'Archivo Black',weight:400,fill:BLUE,small:true,quiet:true});
    }

    if(ghost){
      k.rr(-148,102,282,64,6,'#d8fff440',{stroke:'#24a88a',width:2});
    }
  });
}

/** Chrome L-shaped hex Allen key; (x,y) is the bend. */
export function allenKey(k,x,y,{scale=1,rot=0,glow=0}={}){
  k.layer({x,y,scale,rot},()=>{
    if(glow>0)k.circle(0,0,90,k.rad(0,0,90,`rgba(110,247,210,${.6*glow})`,'rgba(110,247,210,0)'));
    k.line([[-14,132],[-14,-10],[62,-10]],INK,24);
    k.line([[-14,132],[-14,-10],[62,-10]],'#cfd6de',16);
    k.line([[-17,128],[-17,-13],[58,-13]],'#f5f8fc',5);
  });
}

/** Fluted birch wooden dowel; (x,y) is its centre. */
export function dowel(k,x,y,{scale=1,rot=0,glow=0}={}){
  k.layer({x,y,scale,rot},()=>{
    if(glow>0)k.circle(0,0,54,k.rad(0,0,54,`rgba(246,201,39,${.55*glow})`,'rgba(246,201,39,0)'));
    k.rr(-36,-11,72,22,8,k.lin(0,-11,0,11,'#f2d5a4','#b8874a'),{stroke:INK,width:3});
    for(let i=-24;i<=24;i+=12)k.line([[i,-9],[i,9]],'#9c6d35',2);
  });
}

/** Round zinc cam-lock fastener; (x,y) is its centre. */
export function camLockScrew(k,x,y,{scale=1,rot=0,glow=0}={}){
  k.layer({x,y,scale,rot},()=>{
    if(glow>0)k.circle(0,0,66,k.rad(0,0,66,`rgba(167,112,255,${.7*glow})`,'rgba(167,112,255,0)'));
    k.circle(0,0,28,k.lin(-28,-28,28,28,'#eef2f6','#8a94a0'),{stroke:INK,width:3.5});
    k.circle(0,0,19,null,{stroke:'#5a6470',width:2});
    k.line([[-12,0],[12,0]],INK,4.5);
    k.line([[0,-12],[0,12]],INK,4.5);
    k.poly([[16,-8],[28,-14],[28,14],[16,8]],'#5a6470');
  });
}

/** Spectral Victorian ghost aura & floating tail drawn around Sir Barnaby; (x,y) is his floor/float anchor. */
export function ghostAura(k,x,y,{scale=1,alpha=1}={}){
  const bob=Math.sin(k.t*3.2)*12;
  k.layer({x,y:y+bob,scale,alpha},()=>{
    // Soft ectoplasm halo
    k.ellipse(0,-200,145,210,k.rad(0,-200,210,'rgba(110,247,210,0.34)','rgba(110,247,210,0)'));
    // Wavy spectral tail below the actor's coat
    const w=Math.sin(k.t*5.4)*14;
    k.poly([
      [-58,-48],[58,-48],[70,20+w*.3],[32,4],[12,38-w*.4],[-14,10],[-36,42+w*.3],[-68,14]
    ],'rgba(140,255,228,0.52)',{stroke:'#48c8a8',width:3});
    // Orbiting ectoplasm sparks
    for(let i=0;i<6;i++){
      const a=k.t*1.9+i*TAU/6;
      const px=Math.cos(a)*118,py=-210+Math.sin(a*1.3)*120;
      k.circle(px,py,5+Math.sin(k.t*6+i)*2,ECTO,{alpha:.7});
    }
  });
}

/** The SKRÄPBLÖK birch bookshelf; (x,y) is its floor centre.
 *  stage: 'planks' | 'crooked' | 'upsideDown' | 'complete'. portal: 0..1 opens the meatball portal. */
export function bookshelf(k,x,y,{stage='complete',portal=0,wobble=0,scale=1}={}){
  const sway=wobble*Math.sin(k.t*14)*4;
  k.layer({x,y,scale,rot:sway},()=>{
    if(stage==='planks'){
      // Flat pile of birch planks & hardware on the rug
      for(let i=0;i<5;i++){
        const dy=-i*14,dx=(i%2?1:-1)*12;
        k.rr(-165+dx,dy-18,330,18,3,i%2?BIRCH:'#d9b277',O);
      }
      dowel(k,-130,-86,{scale:.55,rot:-18});
      dowel(k,-88,-84,{scale:.55,rot:24});
      camLockScrew(k,126,-84,{scale:.48});
      return;
    }

    const flipY=stage==='upsideDown'?-1:1;
    const skew=stage==='crooked'?.11:0;
    k.layer({y:stage==='upsideDown'?-410:0,sy:flipY,skew},()=>{
      // Back panel
      k.rr(-132,-410,264,410,6,'#9e7342',O);
      // Outer birch frame
      k.rr(-138,-414,20,414,4,BIRCH,O);
      k.rr(118,-414,20,414,4,BIRCH,O);
      k.rr(-142,-418,284,22,4,BIRCH,O);
      // Thick bottom plinth (noticeable when upside down!)
      k.rr(-146,-36,292,36,4,BIRCH_DARK,O);
      k.rect(-138,-22,276,6,'#7d582d');

      // Three interior shelves
      for(const sy of [-302,-196,-94]){
        k.rr(-120,sy,240,16,3,BIRCH,O);
      }

      // Little decorative books on top & bottom shelves when complete
      if(stage==='complete'){
        const cols=['#c94a38','#2c6e9b','#d4a02c','#48825a','#7d4b8c'];
        for(let i=0;i<5;i++){
          k.rr(-106+i*22,-366-(i%2)*10,18,64+(i%2)*10,2,cols[i],{stroke:INK,width:2});
        }
        for(let i=0;i<4;i++){
          k.rr(24+i*21,-76-(i%2)*8,18,40+(i%2)*8,2,cols[(i+2)%5],{stroke:INK,width:2});
        }
      }

      // Swirling Nordic Meatball Cafeteria Portal in the center bays!
      if(portal>0){
        const pr=clamp(portal);
        k.layer({x:0,y:-196,scale:pr},()=>{
          // Outer blue/gold vortex
          k.ellipse(0,0,108,142,k.rad(0,0,145,'#fff4c2',[.35,YELLOW],[.72,BLUE],'#071b3d'));
          for(let i=0;i<10;i++){
            const a=k.t*2.4+i*TAU/10;
            k.arc(0,0,36+i*10,a*57.3,a*57.3+115,{stroke:i%2?YELLOW:ECTO,width:4,alpha:.75});
          }
          // Glowing cafeteria hint inside the portal
          k.ellipse(0,0,72,96,k.rad(0,0,96,'#fff8e0',[.6,'#ffd97d'],'#0d4f9c00'),{alpha:.85});
          // Floating tiny golden sparkles
          for(let i=0;i<8;i++){
            const a=-k.t*2.1+i*TAU/8;
            k.star(Math.cos(a)*82,Math.sin(a)*106,10,YELLOW,{points:4,inner:.35,rot:k.t*90+i*20});
          }
        });
      }
    });
  });
}

/** Steaming plate of Björnmark meatballs with gravy and lingonberry jam; (x,y) is the plate base. */
export function meatballPlate(k,x,y,{scale=1,steam=true}={}){
  k.layer({x,y,scale},()=>{
    // Plate
    k.ellipse(0,0,94,26,'#eef2f5',O);
    k.ellipse(0,-4,72,16,'#d8dfe6');
    // Mashed potato mound
    k.ellipse(-28,-14,34,18,'#fff4cf',{stroke:INK,width:2.5});
    // Lingonberry jam dollop
    k.ellipse(36,-10,20,10,'#b81d3a',{stroke:INK,width:2});
    // Meatballs + creamy gravy
    const balls=[[-14,-22],[8,-26],[24,-18],[-2,-12],[16,-10],[-20,-8]];
    for(const [bx,by] of balls)k.circle(bx,by,13,'#7a3b1a',{stroke:INK,width:2.5});
    k.ellipse(4,-20,26,11,'#d4a26a',{alpha:.85});
    // Tiny Björnmark toothpick flag
    k.line([[8,-26],[14,-74]],'#d8c39e',3);
    k.rect(14,-74,34,20,BLUE,{stroke:INK,width:2});
    k.rect(14,-66,34,5,YELLOW);
    k.rect(24,-74,5,20,YELLOW);
    if(steam){
      for(let i=0;i<4;i++){
        const u=(k.t*.7+i*.25)%1;
        k.circle(-24+i*18+Math.sin(k.t*4+i)*6,-34-u*66,8+u*14,'#ffffff',{alpha:.55*(1-u)});
      }
    }
  });
}

/** Cosmic Astral Plane of Lost Hardware backdrop. */
export function astralVoid(k,{camX=0}={}){
  k.bg(k.lin(0,0,0,720,'#11092b','#22124d','#0b243b'));
  // Concentric blueprint astral rings
  for(let i=1;i<=5;i++){
    k.circle(640-camX*.15,340,95*i+Math.sin(k.t*1.6+i)*10,null,{stroke:i%2?'#6ef7d233':'#a770ff33',width:2.5,dash:[14,10]});
  }
  // Twinkling hardware constellations
  for(let i=0;i<42;i++){
    const sx=((rnd(i,1)*1500-camX*.25)%1400+1400)%1400-60;
    const sy=rnd(i,2)*640+20;
    k.circle(sx,sy,1.5+rnd(i,3)*3,'#e8fff8',{alpha:.35+.55*Math.sin(k.t*3+i)**2});
  }
  // Orbiting lost Allen keys and dowels
  for(let i=0;i<6;i++){
    const a=k.t*.45+i*TAU/6;
    const px=640+Math.cos(a)*(320+i*32),py=310+Math.sin(a)*(150+i*14);
    if(i%2)allenKey(k,px,py,{scale:.42,rot:k.t*38+i*50,glow:.35});
    else dowel(k,px,py,{scale:.6,rot:-k.t*32+i*40,glow:.3});
  }
}
