// Custom vector art for THE SPEED OF SOUP: culinary hardware & F1 pit-crew telemetry.
import {TAU,clamp,mix,rnd,ease} from '../cine.mjs';

export const PAL={
  ink:'#181c22',
  slate:'#141920',
  slateMid:'#222c37',
  steel:'#c8d3dc',
  steelHi:'#eef3f7',
  steelLo:'#7f8e9b',
  brass:'#d4a23a',
  brassHi:'#f4cf74',
  brassLo:'#7d5616',
  cyan:'#38e8ff',
  cyanDim:'#0e6d85',
  hot:'#ff4b2b',
  broth:'#e89824',
  brothHi:'#ffd46e',
  cream:'#f7f0e0',
  red:'#c92c24'
};

const O={stroke:PAL.ink,width:3.5};

/** Rising warm broth steam curls anchored at (x, y). */
export function steamPlume(k,x,y,{scale=1,count=6,wind=0,alpha=.55,color='#fff6e2'}={}){
  k.layer({x,y,scale},()=>{
    for(let i=0;i<count;i++){
      const u=(k.t*.65+i/count)%1;
      const sx=Math.sin(k.t*2.8+i*1.9)*14*(.4+u)+wind*u*140;
      const sy=-u*120;
      const r=10+u*28;
      k.circle(sx,sy,r,color,{alpha:alpha*(1-u)*Math.min(1,u*4)});
    }
  });
}

/** Pleated Michelin chef toque hat; place at actor head or standalone with (x, y, scale). */
export function chefToque(k,x,y,scale=1,{stripe=true,rot=0}={}){
  k.layer({x,y,scale,rot},()=>{
    k.circle(-28,-46,24,PAL.cream,O);
    k.circle(28,-46,24,PAL.cream,O);
    k.circle(0,-58,30,PAL.cream,O);
    k.rr(-40,-44,80,32,8,PAL.cream);
    k.rr(-36,-18,72,22,5,PAL.cream,O);
    if(stripe){
      k.rect(-34,-8,68,5,PAL.cyan);
      k.rect(-34,-13,68,3,PAL.brass);
    }
    for(let i=-22;i<=22;i+=11)k.line([[i,-44],[i,-18]],'#d5cbb6',2);
  });
}

/** Aerodynamic Formula-1 porcelain soup bowl with front splitter, rear wing and simmering consommé. */
export function aeroBowl(k,x,y,{scale=1,rot=0,steam=1,speed=0,crouton=false,railShoes=true}={}){
  const vib=speed>0?Math.sin(k.t*64)*1.8*clamp(speed/210):0;
  k.layer({x,y:y+vib,scale,rot},()=>{
    if(steam>0)steamPlume(k,0,-68,{scale:.85,count:5,wind:speed/120,alpha:.45*steam});
    // Rear aerodynamic wing & brass struts
    k.line([[-88,-32],[-112,-88]],PAL.brassLo,7);
    k.line([[-74,-32],[-96,-88]],PAL.brass,5);
    k.poly([[-132,-92],[-82,-84],[-88,-68],[-138,-74]],PAL.slateMid,O);
    k.line([[-132,-92],[-82,-84]],PAL.cyan,3);
    k.rr(-138,-102,16,38,4,PAL.red,O);
    // Rail glide shoes
    if(railShoes){
      k.rr(-64,-6,42,14,4,PAL.brass,O);
      k.rr(24,-6,42,14,4,PAL.brass,O);
      k.rect(-56,2,26,5,PAL.steelHi);
      k.rect(32,2,26,5,PAL.steelHi);
    }
    // Front carbon splitter nose
    k.poly([[70,-16],[124,-6],[116,4],[64,0]],PAL.slateMid,O);
    k.line([[72,-14],[122,-6]],PAL.cyan,2.5);
    // Porcelain bowl body
    k.poly([[-86,-52],[86,-52],[66,-6],[-66,-6]],k.lin(-86,-52,86,-6,PAL.steelHi,PAL.cream,'#c9c2b2'),O);
    // Racing stripe & brass trim
    k.line([[-78,-34],[78,-34]],PAL.red,5);
    k.line([[-74,-26],[74,-26]],PAL.brass,3);
    k.text('01',-4,-15,{size:16,font:'Anton',weight:400,fill:PAL.slate,small:true,quiet:true});
    // Rim and simmering broth
    k.ellipse(0,-52,88,19,PAL.steelHi,O);
    k.ellipse(0,-52,76,13,k.rad(-10,-54,74,PAL.brothHi,PAL.broth,'#a35512'));
    // Broth shimmer & herb oil droplets
    const sh=Math.sin(k.t*8)*4;
    k.ellipse(-20+sh,-54,22,4,'#fff4c2',{alpha:.6});
    k.circle(24,-51,3.5,'#5c8d36');
    k.circle(-36,-49,2.8,'#5c8d36');
    if(crouton){
      giantCrouton(k,2,-58,{scale:.26,rot:-6});
    }
  });
}

/** Giant golden garlic-herb crouton with toasted bevels, crumb pores and butter glints. */
export function giantCrouton(k,x,y,{scale=1,rot=0,glow=0}={}){
  k.layer({x,y,scale,rot},()=>{
    if(glow>0){
      k.circle(0,0,118,k.rad(0,0,118,'#ffdf7a','#ffdf7a00'),{alpha:.45*glow});
    }
    // 3D toasted cube faces
    k.poly([[-68,-34],[8,-66],[74,-30],[0,2]],k.lin(-68,-66,74,2,'#ffe08a','#e09b2d'),O);
    k.poly([[-68,-34],[0,2],[0,66],[-68,30]],k.lin(-68,-34,0,66,'#c87b1e','#8c4a0d'),O);
    k.poly([[0,2],[74,-30],[74,34],[0,66]],k.lin(0,2,74,66,'#e39f34','#a95f14'),O);
    // Toasted crust highlights
    k.line([[-62,-32],[6,-60],[68,-28]],'#fff4c8',3.5,{alpha:.8});
    // Crumb pores
    for(const [px,py,r] of [[-28,-32,5],[12,-42,6],[34,-26,4],[-40,6,6],[-20,24,5],[26,18,6],[48,6,4],[18,40,5]]){
      k.ellipse(px,py,r,r*.7,'#6e370a',{alpha:.55});
    }
    // Garlic butter & parsley herb flecks
    for(const [hx,hy,a] of [[-12,-24,20],[22,-30,-35],[-34,18,45],[36,24,-15],[-4,38,10],[50,-6,60]]){
      k.layer({x:hx,y:hy,rot:a},()=>k.ellipse(0,0,7,3,'#4d8832',{stroke:'#244217',width:1.2}));
    }
    // Specular sparkle
    k.star(-26,-44,12,'#ffffff',{points:4,inner:.22,alpha:.85});
  });
}

/** Precision brass pit-stop stopwatch with 1.8s sogginess redline and 0.9s target marker. */
export function brassTimer(k,x,y,r=110,{seconds=0,target=.9,limit=1.8,label='PIT TIMER'}={}){
  k.layer({x,y},()=>{
    // Top crown & side pushers
    k.rr(-18,-r-32,36,28,6,PAL.brass,O);
    k.rr(-26,-r-42,52,14,5,PAL.brassHi,O);
    k.layer({rot:34},()=>k.rr(-10,-r-24,20,20,4,PAL.brassLo,O));
    k.layer({rot:-34},()=>k.rr(-10,-r-24,20,20,4,PAL.red,O));
    // Outer brass bezel
    k.circle(0,0,r+12,k.lin(-r,-r,r,r,PAL.brassHi,PAL.brass,PAL.brassLo),O);
    k.circle(0,0,r,PAL.slate,{stroke:PAL.brassLo,width:4});
    // Green target arc (0..0.9s) and red sogginess arc (1.8s..3.0s) on a 3.0s dial
    k.arc(0,0,r*.82,0,(target/3)*360,{stroke:PAL.cyan,width:9});
    k.arc(0,0,r*.82,(limit/3)*360,340,{stroke:PAL.hot,width:9});
    // Tick marks
    for(let i=0;i<30;i++){
      const a=(i/30)*TAU-Math.PI/2;
      const major=i%5===0;
      const r1=r*(major?.68:.74),r2=r*.88;
      k.line([[Math.cos(a)*r1,Math.sin(a)*r1],[Math.cos(a)*r2,Math.sin(a)*r2]],major?PAL.cream:PAL.steelLo,major?3:1.6);
    }
    // Tiny dial labels
    k.text(label,0,-r*.36,{size:Math.max(11,r*.12),font:'Inter',weight:800,fill:PAL.brassHi,tracking:2,small:true,quiet:true});
    k.text('0.9s',r*.52,-r*.06,{size:Math.max(10,r*.11),font:'Courier 10 Pitch',weight:700,fill:PAL.cyan,small:true,quiet:true});
    k.text('1.8s',-r*.48,r*.38,{size:Math.max(10,r*.11),font:'Courier 10 Pitch',weight:700,fill:PAL.hot,small:true,quiet:true});
    // Digital sub-readout
    k.rr(-r*.46,r*.22,r*.92,r*.3,5,'#091016',{stroke:PAL.cyanDim,width:2});
    k.text(`${seconds.toFixed(2)}s`,0,r*.44,{size:Math.max(14,r*.21),font:'Courier 10 Pitch',weight:700,fill:seconds>=limit?PAL.hot:PAL.cyan,small:true,quiet:true});
    // Sweeping hand
    const deg=(seconds/3)*360;
    k.layer({rot:deg},()=>{
      k.line([[0,r*.16],[0,-r*.78]],PAL.hot,4);
      k.circle(0,0,r*.09,PAL.brassHi,O);
    });
  });
}

/** Cyan-bezel culinary thermal telemetry monitor with heatmap bowl and live readouts. */
export function thermalMonitor(k,x,y,w=520,h=340,{speed=210,temp=94,timer=.9,status='OPTIMAL',title='THERMAL TELEMETRY'}={}){
  k.layer({x,y},()=>{
    // Chassis
    k.rr(0,0,w,h,14,PAL.slate,{stroke:PAL.steelLo,width:5});
    k.rr(10,10,w-20,h-20,8,'#07131c',{stroke:PAL.cyanDim,width:2});
    // Grid lines
    for(let gx=40;gx<w-20;gx+=42)k.line([[gx,14],[gx,h-14]],'#103447',1.2);
    for(let gy=44;gy<h-14;gy+=36)k.line([[14,gy],[w-14,gy]],'#103447',1.2);
    // Header bar
    k.rect(12,12,w-24,34,'#0d2635');
    k.circle(28,29,5,PAL.cyan);
    k.text(title,44,35,{size:16,font:'Courier 10 Pitch',weight:700,fill:PAL.cyan,align:'left',small:true,quiet:true});
    k.text(status,w-24,35,{size:15,font:'Courier 10 Pitch',weight:700,fill:temp<60?PAL.hot:PAL.brassHi,align:'right',small:true,quiet:true});
    // Left half: false-color thermal bowl silhouette
    const bx=w*.33,by=h*.58;
    const hotCol=temp<60?'#38a8ff':PAL.hot;
    const midCol=temp<60?'#1e5f99':'#ffae22';
    k.ellipse(bx,by-12,w*.22,h*.24,k.rad(bx,by-12,w*.22,hotCol,midCol,'#07131c00'),{alpha:.9});
    k.poly([[bx-66,by-14],[bx+66,by-14],[bx+48,by+24],[bx-48,by+24]],null,{stroke:PAL.cyan,width:2.5});
    k.ellipse(bx,by-14,66,14,null,{stroke:PAL.cyan,width:2.5});
    // Thermal airflow lines
    for(let i=0;i<4;i++){
      const yy=by-44+i*22;
      const off=(k.t*120+i*35)%90;
      k.line([[bx-96+off*.3,yy],[bx-56+off*.3,yy-4]],PAL.cyan,2,{alpha:.55});
    }
    // Right half: numeric telemetry stack
    const rx=w*.62;
    const metric=(yy,lbl,val,col)=>{
      k.rr(rx,yy,w*.33,52,6,'#0a1d2a',{stroke:PAL.cyanDim,width:1.5});
      k.text(lbl,rx+10,yy+17,{size:11,font:'Inter',weight:700,fill:PAL.steelLo,align:'left',small:true,quiet:true});
      k.text(val,rx+10,yy+42,{size:23,font:'Courier 10 Pitch',weight:700,fill:col,align:'left',small:true,quiet:true});
    };
    metric(58,'SPEED',`${Math.round(speed)} KM/H`,PAL.cyan);
    metric(120,'BROTH TEMP',`${Math.round(temp)}°C`,temp<60?'#6ec6ff':PAL.hot);
    metric(182,'DELIVERY',`${timer.toFixed(2)} s`,timer<=.95?PAL.brassHi:PAL.hot);
    // Bottom live waveform
    const pts=[];
    for(let i=0;i<=28;i++){
      const px=22+(w-44)*(i/28);
      const py=h-36+Math.sin(k.t*9+i*.65)*10*Math.sin(i/28*Math.PI);
      pts.push([px,py]);
    }
    k.line(pts,PAL.cyan,2.5,{alpha:.85});
    // Subtle scanline sweep
    const sy=14+((k.t*75)%(h-28));
    k.rect(12,sy,w-24,4,PAL.cyan,{alpha:.18});
  });
}

/** Michelin-style red-and-gold star plaque with optional 5-star sticker gag. */
export function michelinPlaque(k,x,y,{scale=1,stars=3,sticker=false}={}){
  k.layer({x,y,scale},()=>{
    k.rr(-110,-72,220,144,12,PAL.red,{stroke:PAL.brassHi,width:6});
    k.rr(-98,-60,196,120,7,null,{stroke:PAL.brass,width:2});
    for(const [rx,ry] of [[-94,-56],[94,-56],[-94,56],[94,56]])k.circle(rx,ry,4,PAL.brassHi);
    k.text('GUIDE CULINAIRE',0,-34,{size:14,font:'Lora',weight:700,fill:PAL.cream,tracking:2,small:true,quiet:true});
    const gap=46;
    for(let i=0;i<stars;i++){
      k.star((i-(stars-1)/2)*gap,6,18,PAL.brassHi,{points:6,inner:.48,stroke:PAL.ink,width:2});
    }
    k.text('HAUTE VITESSE',0,46,{size:13,font:'Inter',weight:800,fill:PAL.brassHi,tracking:3,small:true,quiet:true});
    if(sticker){
      k.layer({x:34,y:16,rot:-11},()=>{
        k.rr(-74,-28,148,56,8,'#fff4b8',{stroke:PAL.ink,width:3});
        k.text('5 STARS!',0,10,{size:28,font:'Anton',weight:400,fill:PAL.red,quiet:true});
      });
    }
  });
}

/** Greased brass launch rail with F1 start gantry lights and speed markers. */
export function brassRail(k,y=540,{lights=0,lightsOut=false,gantry=true,scroll=0}={}){
  // Rail bed & brass tracks
  k.rect(-120,y,1520,26,PAL.slateMid,{stroke:PAL.ink,width:3});
  k.rect(-120,y+4,1520,8,k.lin(0,y+4,0,y+12,PAL.brassHi,PAL.brassLo));
  k.rect(-120,y+18,1520,5,PAL.steel);
  // Speed ticks
  for(let i=0;i<24;i++){
    const tx=((i*90-scroll)%1600+1600)%1600-140;
    k.rect(tx,y+28,32,6,PAL.brass,{alpha:.7});
  }
  if(gantry){
    k.rr(440,56,400,66,10,PAL.slate,{stroke:PAL.steelLo,width:4});
    for(let i=0;i<5;i++){
      const lx=492+i*74;
      const on=!lightsOut&&i<lights;
      k.circle(lx,89,20,on?PAL.hot:'#2a1618',{stroke:PAL.ink,width:3});
      if(on)k.circle(lx,89,30,k.rad(lx,89,30,'#ff4b2b88','#ff4b2b00'));
    }
  }
}

/** Aerodynamic carbon-and-steel wind-tunnel ladle held by Kyle. */
export function windLadle(k,x,y,{scale=1,rot=0}={}){
  k.layer({x,y,scale,rot},()=>{
    k.line([[0,0],[0,-130]],PAL.slateMid,10);
    k.line([[0,0],[0,-130]],PAL.steelHi,3);
    // Stabiliser fin on handle
    k.poly([[4,-118],[28,-134],[24,-96],[4,-94]],PAL.red,O);
    // Deep aerodynamic scoop
    k.ellipse(0,12,32,20,PAL.steel,O);
    k.ellipse(0,8,24,10,PAL.broth);
    k.line([[-28,12],[28,12]],PAL.cyan,2);
  });
}

/** Stainless Michelin kitchen pass backdrop with copper pots and warm tungsten overhead lamps. */
export function kitchenBackdrop(k,{thermal=0}={}){
  k.bg(PAL.slate);
  // Brushed stainless wall panels
  k.rect(-100,0,1480,520,k.lin(0,0,0,520,'#2b3440','#1a2029'));
  for(let x=0;x<1360;x+=160)k.line([[x,0],[x,520]],'#0f141a',3);
  // Warm tungsten pass lights
  for(const lx of [260,640,1020]){
    k.line([[lx,0],[lx,70]],PAL.brassLo,5);
    k.poly([[lx-54,106],[lx+54,106],[lx+28,70],[lx-28,70]],PAL.brass,O);
    k.circle(lx,160,170,k.rad(lx,110,170,'#ffd98a44','#ffd98a00'));
  }
  // Hanging copper pots rack
  k.rect(80,146,1120,8,PAL.steelLo,{stroke:PAL.ink,width:2});
  for(let i=0;i<5;i++){
    const px=190+i*225;
    k.line([[px,154],[px,190]],PAL.steel,3);
    k.rr(px-34,190,68,48,10,k.lin(px-34,0,px+34,0,'#e08e52','#8e461d'),O);
  }
  // Stainless pass counter
  k.rect(-100,490,1480,250,k.lin(0,490,0,720,'#9aa8b4','#4d5a66'));
  k.rect(-100,490,1480,14,PAL.steelHi,{stroke:PAL.ink,width:3});
  if(thermal>0){
    k.rect(0,0,1280,720,PAL.cyan,{alpha:.08*thermal});
  }
}

/** Designed culinary-telemetry title sequence lock-up for THE SPEED OF SOUP (t = 0..7s). */
export function culinaryTitle(k,t){
  k.bg('#0d1218');
  // Subtle blueprint grid
  for(let x=0;x<1280;x+=64)k.line([[x,0],[x,720]],'#162432',1.2);
  for(let y=0;y<720;y+=64)k.line([[0,y],[1280,y]],'#162432',1.2);
  // Sweeping cyan thermal wave
  const wx=mix(-200,1480,ease.inOut(clamp(t/6.5)));
  k.rect(wx-90,0,180,720,k.lin(wx-90,0,wx+90,0,'#38e8ff00','#38e8ff28','#38e8ff00'));
  // Spinning brass stopwatch watermark behind title
  k.layer({alpha:.24},()=>brassTimer(k,640,340,230,{seconds:(t*1.2)%3,label:'CHRONO'}));
  // Gold framing rules
  const rw=ease.expoOut(clamp(t/.8))*980;
  k.rect(640-rw/2,162,rw,4,PAL.brassHi);
  k.rect(640-rw/2,448,rw,4,PAL.brassHi);
  // Main title lock-up
  const p1=ease.expoOut(clamp((t-.25)/.55));
  const p2=ease.back(clamp((t-.65)/.5));
  k.text('THE',640,224,{size:40,font:'Lora',italic:true,weight:700,fill:PAL.brassHi,tracking:14,alpha:p1});
  k.text('SPEED OF SOUP',640,356,{size:122,font:'Anton',weight:400,fill:PAL.cream,stroke:PAL.ink,width:10,scale:mix(.86,1,p2),alpha:clamp(p2*2)});
  // Tagline
  const p3=clamp((t-1.3)/.6);
  k.text('THREE STARS. ZERO SECONDS TO SPARE.',640,420,{size:30,font:'Inter',weight:800,fill:PAL.cyan,tracking:5,alpha:p3});
  // Plaque & streaking aeroBowl along bottom brass rail
  const p4=ease.back(clamp((t-1.7)/.5));
  michelinPlaque(k,1085,112,{scale:.55*p4,stars:3});
  brassRail(k,578,{gantry:false,scroll:t*420});
  const bx=mix(-180,1460,ease.inOut(clamp((t-1.2)/4.8)));
  aeroBowl(k,bx,574,{scale:.95,speed:210,crouton:true});
}
