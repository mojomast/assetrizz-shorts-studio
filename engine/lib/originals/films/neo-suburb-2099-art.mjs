// The shared ink and spot colours of the Neon Suburb cels.
export const cel = Object.freeze({ ink:'#0d0b1a', night:'#0d0b24', violet:'#2b1b54', cyan:'#00f5ff', pink:'#ff2a85', gold:'#ffe600', white:'#fff8fc' });

const {ink,night,violet,cyan,pink,gold,white}=cel;
const outline={stroke:ink,width:4};
const tau=Math.PI*2;
const mod=(n,m)=>((n%m)+m)%m;
const display='DejaVu Sans';

// Draw a pair of glossy eye cels, or a single iris for an extreme insert.
export function animeEyes(k,x,y,scale=1,{color=cyan,gaze=0,single=false,narrow=false,size=1}={}){
  const path=c=>{c.moveTo(-36,4);c.quadraticCurveTo(-19,-27,11,-19);c.quadraticCurveTo(31,-17,36,2);c.quadraticCurveTo(14,21,-14,17);c.quadraticCurveTo(-29,15,-36,4);c.closePath()};
  for(const side of single?[0]:[-1,1])k.layer({x:x+side*43*scale,y,scale:scale*size,sx:side<0?-1:1,sy:narrow?.66:1},()=>{
    const c=k.ctx;
    c.beginPath();path(c);k.ink(white,outline);
    k.layer({clip:path},()=>{
      const a=gaze*(side<0?-1:1)*7;
      k.ellipse(a,0,18,24,color,outline);
      k.poly([[a-19,-13],[a+18,-17],[a+17,1],[a-17,7]],violet);
      k.ellipse(a+2,-1,6,12,ink);
      k.ellipse(a-7,-8,6,5,white);k.circle(a+9,9,3,white);
      k.line([[a-10,10],[a-4,14],[a+3,14]],white,1.6);
    });
    k.poly([[-40,-2],[-32,1],[-18,-16],[5,-24],[24,-19],[38,-2],[29,-5],[16,-15],[-6,-17],[-24,-9],[-35,7]],ink);
    k.line([[-34,5],[-44,-3],[-46,-10]],ink,3);
  });
}

// Paint radial rush or parallel tracking streaks behind an action cel.
export function speedLines(k,{mode='radial',x=640,y=330,color='#00f5ff67',thin='#fff8fc55',count=60,angle=-13,speed=1}={}){
  for(let i=0;i<count;i++){
    const a=k.rnd(i,22),b=k.rnd(i,23),u=mod(k.rnd(i,21)+k.t*speed*.95,1),fill=i%4?color:thin;
    if(mode==='parallel'){
      const px=u*1750-210,py=a*850-65,l=60+b*280,d=Math.tan(angle*Math.PI/180);
      k.poly([[px,py],[px-l,py-l*d],[px-l*.45,py-l*.45*d-2-b*6]],fill);
    }else{
      const r=125+u*970,l=55+b*270,t=(i+a)*tau/count,dx=Math.cos(t),dy=Math.sin(t);
      k.poly([[x+dx*r,y+dy*r],[x+dx*(r+l),y+dy*(r+l)],[x+dx*(r+l)-dy*(2+b*8),y+dy*(r+l)+dx*(2+b*8)]],fill);
    }
  }
}

// Hold a two-ink impact cel; the caller controls its cut-in and cut-out.
export function impactFrame(k,{x=640,y=345,light=gold,dark=ink,draw}={}){
  k.bg(dark);
  const burst=(inner,outer,fill,offset=0)=>k.poly(Array.from({length:40},(_,i)=>{
    const a=i*tau/40+offset,r=i%2?inner+k.rnd(i,15)*95:outer+k.rnd(i,16)*200;
    return [x+Math.cos(a)*r,y+Math.sin(a)*r*.68];
  }),fill);
  burst(300,1010,light);burst(170,460,dark,.08);burst(85,230,light,.14);
  draw?.(k,{light,dark});
}

// Stamp a cel-inked sweat drop, anger vein, sparkle, or blush.
export function animeMark(k,type,x,y,scale=1){
  k.layer({x,y,scale},()=>{
    const c=k.ctx;
    if(type==='sweat'){
      c.beginPath();c.moveTo(-3,-23);c.bezierCurveTo(24,-3,22,22,6,24);c.bezierCurveTo(-13,25,-18,9,-3,-23);c.closePath();k.ink(cyan,outline);
      k.poly([[8,-8],[15,3],[13,14],[6,18],[9,9]],'#3973ed');k.line([[-3,0],[-7,9],[-4,14]],white,3);
    }else if(type==='vein'){
      for(let i=0;i<4;i++)k.layer({rot:i*90},()=>{const arm=[[-18,-4],[-7,-8],[-4,-18]];k.line(arm,ink,8);k.line(arm,pink,4)});
    }else if(type==='sparkle'){
      k.star(0,0,25,white,{points:4,inner:.26,stroke:ink,width:3});
      k.poly([[0,0],[24,0],[5,5],[0,24]],gold);
    }else if(type==='blush'){
      for(let i=-2;i<=2;i++)k.line([[i*7-3,5],[i*7+3,-5]],pink,2.8);
    }
  });
}

// Project a clipped holographic panel with reticle, progress and live telemetry.
export function hackingHud(k,x,y,w,h,{title='DISTRICT LINK',status='SIGNAL LOCK',progress=.5,color=cyan}={}){
  k.layer({x,y,sx:w/460,sy:h/270},()=>{
    const frame=[[0,23],[23,0],[460,0],[460,247],[437,270],[0,270]];
    k.poly(frame,'#100c2bee',{stroke:ink,width:5});
    k.poly([[0,23],[23,0],[460,0],[460,13],[24,13],[0,39]],color);
    k.poly([[0,260],[435,260],[460,235],[460,247],[437,270],[0,270]],pink);
    k.text(title,24,45,{align:'left',size:24,max:412,font:display,weight:900,fill:color,small:true});
    k.line([[24,58],[435,58]],'#5b4488',2);
    const rx=120,ry=138;
    k.circle(rx,ry,53,null,{stroke:'#5b4488',width:2});
    k.arc(rx,ry,43,k.t*42,k.t*42+105,{stroke:color,width:5});
    k.arc(rx,ry,43,k.t*42+190,k.t*42+285,{stroke:pink,width:3});
    k.circle(rx,ry,28,null,{stroke:'#5b4488',width:2});
    k.line([[rx-18,ry],[rx+18,ry]],color,2);k.line([[rx,ry-18],[rx,ry+18]],color,2);
    k.layer({clip:[200,73,234,121]},()=>{
      for(let i=0;i<7;i++){
        const j=i+Math.floor(k.t*3),yy=83+i*22-mod(k.t*66,22);
        const code=String(Math.floor(k.rnd(j,60)*999999)).padStart(6,'0');
        k.text(`${['ROUTE','GATE','CELL'][mod(j,3)]}  /  ${code}`,205,yy,{size:14,font:'monospace',align:'left',fill:i%3?color:pink,alpha:.78,quiet:true});
        k.rect(355,yy-9,14+k.rnd(j,61)*55,3,i%3?color:pink);
      }
    });
    k.text(status,24,219,{align:'left',size:24,max:412,font:display,fill:white,small:true});
    for(let i=0;i<20;i++)k.rect(24+i*20.7,232,16,13,i/20<progress?(i>15?pink:color):'#352356');
  });
}

// Draw a side-on electric bike, with separately layered wheel halos and ribbon trails.
export function cyberBike(k,x,y,scale=1,{color=cyan,trail=1,lean=0,flip=false,phase=k.t}={}){
  k.layer({x,y,scale,sx:flip?-1:1,rot:lean},()=>{
    if(trail>0)for(let i=0;i<2;i++){
      const yy=-31+i*14,l=(540+i*94)*trail,tip=phase*10+i;
      const ribbon=[[92-i*210,yy],[-125,yy+4],[-205-l*.3,yy+7+Math.sin(tip)*8],[-170-l,yy+8+i*11],[-270-l*.49,yy+23+i*6],[-125,yy+17]];
      k.poly(ribbon,i?pink:color,{stroke:i?'#ff2a8544':'#00f5ff44',width:13});
      k.line(ribbon.slice(0,4),white,2.8);
    }
    for(const a of [-111,111]){
      k.circle(a,-40,52,color+'38');k.circle(a,-40,43,ink,{stroke:color,width:4});
      k.circle(a,-40,34,violet,{stroke:ink,width:4});k.circle(a,-40,25,ink,{stroke:white,width:2});
      for(let j=0;j<3;j++){const t=phase*24+j*tau/3;k.line([[a+Math.cos(t)*12,-40+Math.sin(t)*12],[a+Math.cos(t)*31,-40+Math.sin(t)*31]],color,3)}
      k.circle(a,-40,9,color,outline);
    }
    k.poly([[-114,-48],[-104,-75],[-38,-90],[-15,-114],[67,-109],[119,-139],[145,-130],[151,-105],[110,-69],[104,-47],[41,-30],[-55,-32]],color,outline);
    k.poly([[-111,-53],[-31,-63],[33,-61],[111,-91],[104,-47],[41,-32],[-55,-34]],violet);
    k.poly([[-92,-87],[-52,-100],[-17,-95],[4,-79],[-46,-74]],ink,outline);
    k.poly([[31,-99],[82,-107],[123,-134],[138,-129],[126,-108],[59,-82]],white,outline);
    k.poly([[60,-84],[140,-110],[117,-86],[91,-75]],gold,outline);
    k.line([[-86,-56],[-34,-55],[-5,-46],[46,-48]],pink,4);
    k.line([[38,-101],[35,-125],[68,-127]],ink,7);
  });
}

// Draw an elevated hover-tram with a route display and coloured underglow.
export function hoverTram(k,x,y,scale=1,{route='LOCAL: SECTOR 9',color=cyan,rail=true}={}){
  k.layer({x,y,scale},()=>{
    if(rail){
      k.poly([[-1120,30],[1120,30],[1120,54],[-1120,78]],violet,{stroke:ink,width:5});
      k.line([[-1120,37],[1120,37]],color,10,{alpha:.35});k.line([[-1120,37],[1120,37]],white,2);
    }
    k.poly([[-396,8],[372,8],[329,31],[-333,31]],color,{alpha:.45});
    k.poly([[-388,-132],[245,-132],[343,-111],[395,-62],[392,-14],[354,3],[-386,3],[-417,-26],[-417,-103]],'#edf4ff',{stroke:ink,width:5});
    k.poly([[-415,-40],[-328,-31],[360,-31],[394,-48],[391,-13],[354,1],[-386,1],[-416,-25]],violet);
    k.line([[-385,-26],[350,-26],[383,-42]],pink,6);
    for(let i=0;i<5;i++){
      const a=-385+i*109;
      k.rr(a,-109,93,62,8,'#153051',outline);
      k.poly([[a+6,-104],[a+47,-104],[a+18,-53],[a+6,-55]],'#357394');
    }
    k.poly([[177,-117],[241,-117],[329,-97],[371,-58],[175,-58]],night,outline);
    k.text(route,260,-75,{size:22,max:170,font:display,weight:900,fill:color,small:true});
    k.line([[333,-14],[368,-14],[382,-23]],white,4);
  });
}

// Hang an illustrated neon billboard over the skyline.
export function holoBillboard(k,x,y,w,h,text,color=cyan){
  const shape=[[x,y+h*.2],[x+w*.055,y],[x+w,y],[x+w,y+h*.8],[x+w*.945,y+h],[x,y+h]];
  k.poly(shape,'#100d2aed',{stroke:color,width:16,alpha:.52});
  k.poly(shape,'#17123a',{stroke:ink,width:5});
  k.poly([[x+8,y+h*.23],[x+w*.057,y+7],[x+w-7,y+7],[x+w*.92,y+h*.35],[x+8,y+h*.42]],violet);
  k.line([shape[0],shape[1],shape[2]],color,3);
  k.line([shape[3],shape[4],shape[5]],pink,3);
  k.line([[x+w*.09,y+h*.79],[x+w*.87,y+h*.79]],color,2,{alpha:.6});
  k.text(text,x+w*.5,y+h*.66,{size:h*.34,max:w*.84,font:display,weight:900,italic:true,fill:color,stroke:ink,width:4,small:true});
}

// Draw deterministic streaks in two sheets of slanting neon rain.
export function cyberRain(k,intensity=1){
  for(let i=0;i<Math.round(135*Math.max(0,intensity));i++){
    const close=i%4===0,v=close?950:480;
    const x=mod(k.rnd(i,8)*1430-k.t*v*.31,1430)-65,y=mod(k.rnd(i,9)*880+k.t*v,880)-85;
    const l=(close?42:17)+k.rnd(i,7)*25;
    k.line([[x,y],[x-l*.31,y+l]],close?'#aefaff9a':'#99b9ff63',close?2.5:1.15);
  }
}

// Drift hard-edged sakura-shaped light cels across a still without blur.
export function neonPetals(k,count=25){
  for(let i=0;i<count;i++){
    const x=mod(k.rnd(i,13)*1440+k.t*(19+k.rnd(i,14)*22),1440)-80,y=mod(k.rnd(i,12)*800+k.t*(12+k.rnd(i,17)*14),800)-40;
    k.layer({x,y,rot:i*117+k.t*(18+i%5),scale:.22+k.rnd(i,18)*.72},()=>{
      k.poly([[-15,-2],[-5,-10],[4,-9],[9,-4],[15,-7],[13,4],[3,9],[-7,7]],i%4?pink:cyan,{stroke:'#fa9ade6b',width:3});
      k.poly([[-11,-1],[2,-7],[9,-3],[-5,2]],white);
    });
  }
}
