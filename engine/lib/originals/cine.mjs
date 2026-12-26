// Film kit for RizzTV Originals: the commercial kit plus lenses, camera moves,
// grades and editing tricks. A film is a pure function of time. See GUIDE.md.
import {createCanvas} from '../browser-canvas.mjs';
import {makeKit,castEpisode,W,H,TAU,clamp,mix,rnd,ease} from '../commercials/kit.mjs';
export {rig,draw,art,fx,W,H,TAU,clamp,mix,rnd,ease} from '../commercials/kit.mjs';

export function defineFilm(film){
  for(const f of ['id','title','tagline','seconds'])if(!film[f])throw Error(`A film needs "${f}"`);
  const bumper=film.format==='bumper';
  const minSeconds=bumper?5:60,maxSeconds=bumper?10:film.format==='special'?600:180;
  if(film.seconds<minSeconds||film.seconds>maxSeconds)throw Error(`An Original runs ${minSeconds} to ${maxSeconds} seconds`);
  const lines=film.lines??[];
  for(const l of lines)if(!(l.to>l.from)||typeof l.text!=='string')throw Error(`Bad line ${JSON.stringify(l)}`);
  return {cast:{},ads:[],...film,lines};
}

export const grades={ // [composite, colour, strength] passes
  noir:[['saturation','#808080',1],['soft-light','#101820',.6],['overlay','#404040',.35]],
  tealOrange:[['soft-light','#0d8f8f',.55],['overlay','#ff8a2a',.18]],
  golden:[['soft-light','#ffb347',.6],['multiply','#ffe8c2',.45]],
  cold:[['soft-light','#2a66c8',.55],['multiply','#cfe0ff',.45]],
  bleach:[['saturation','#808080',.55],['overlay','#8a8a8a',.55]],
  sepia:[['saturation','#808080',1],['multiply','#d9b382',.85],['screen','#2a1a08',.5]],
  technicolor:[['saturation','#ff0000',.35],['soft-light','#ff2a55',.2],['overlay','#2050ff',.12]],
  nightVision:[['saturation','#808080',1],['multiply','#46ff7a',.95],['screen','#06240c',.8]],
  night:[['multiply','#35457e',.75],['screen','#080c20',.6]],
  horror:[['saturation','#808080',.6],['multiply','#8fb59a',.55],['soft-light','#200000',.4]],
  dream:[['screen','#3a2a50',.45],['soft-light','#ffb0e0',.4]]
};

export function makeCine(ctx,film,episode,{log,ads={}}={}){
  const k=makeKit(ctx,film,episode,{log});
  const pool=[];let depth=0;
  // A scratch canvas the size of the output, carrying the current transform.
  function buffer(){
    const main=k.ctx,c=main.canvas;let b=pool[depth];
    if(!b||b.width!==c.width||b.height!==c.height){b=createCanvas(c.width,c.height);pool[depth]=b}
    const x=b.getContext('2d');x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over';x.filter='none';x.clearRect(0,0,b.width,b.height);x.setTransform(main.getTransform());
    return {b,x};
  }
  const smalls=[];
  function small(src,f){const i=smalls.length,w=Math.max(2,Math.round(src.width/f)),h=Math.max(2,Math.round(src.height/f)),c=createCanvas(w,h),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(src,0,0,w,h);return c}
  const put=(img,{alpha=1,blend,dx=0,dy=0}={})=>{const x=k.ctx,m=x.getTransform(),s=Math.hypot(m.a,m.b);x.save();x.setTransform(1,0,0,1,0,0);x.globalAlpha*=clamp(alpha);if(blend)x.globalCompositeOperation=blend;x.imageSmoothingQuality='high';x.drawImage(img,dx*s,dy*s,x.canvas.width,x.canvas.height);x.restore()};
  const outScale=()=>{const m=k.ctx.getTransform();return Math.hypot(m.a,m.b)};
  function paintPlate(fn){const {b,x}=buffer();depth++;try{k.into(x,fn)}finally{depth--}return b}
  const defocus=(b,px)=>{const f=1+px*outScale()/2.4;return f<1.25?b:small(f>5?small(b,f/2):b,f>5?2:f)};

  Object.assign(k,{
    // ---- optics ----
    // Draw fn on its own layer, then composite it: blurred (cheap, any amount), tinted to a flat silhouette, offset.
    plate(fn,{blur=0,silhouette,alpha=1,blend,dx=0,dy=0}={}){
      if(alpha<=.002)return;const {b,x}=buffer();depth++;try{k.into(x,fn);if(silhouette){x.save();x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-in';x.fillStyle=silhouette;x.fillRect(0,0,b.width,b.height);x.restore()}put(blur>.4?defocus(b,blur):b,{alpha,blend,dx,dy})}finally{depth--}
    },
    // 2.5D multiplane camera. planes: [{z, draw(k), blur?}] in world coordinates; a plane at z=1000 is 1:1 when cam.z=0 and lens=1000.
    // Nearer planes (smaller z) move and grow faster: parallax, dolly, crane, rack focus. aperture 0 = everything sharp.
    stage3d({x=640,y=360,z=0,lens=1000,focus=1000,aperture=0,roll=0,shake=0}={},planes){
      const jx=shake*Math.sin(k.t*71),jy=shake*Math.cos(k.t*57);
      for(const p of [...planes].sort((a,b)=>b.z-a.z)){
        const d=p.z-z;if(d<40)continue;const s=lens/d,blur=(p.blur??0)+(aperture?Math.min(34,aperture*Math.abs(1/d-1/Math.max(41,focus-z))*1000):0);
        const paint=()=>{const c=k.ctx;c.save();c.translate(640+jx,360+jy);c.rotate(roll*Math.PI/180);c.scale(s,s);c.translate(-x,-y);try{p.draw(k)}finally{c.restore()}};
        blur>.8?k.plate(paint,{blur}):paint();
      }
    },
    // Dolly zoom: the subject at depth `subject` keeps its size while the background stretches. Spread into stage3d.
    vertigo(u,{subject=1000,from=1000,to=420}={}){const dist=mix(from,to,clamp(u));return {z:subject-dist,lens:dist,focus:subject}},
    // Split screen: panels [{pts:[[x,y],...], draw(k)}]; each draws the full frame and is clipped to its shape.
    split(panels,{gap=8,color='#000'}={}){for(const p of panels){const c=k.ctx;c.save();c.beginPath();p.pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();try{p.draw(k)}finally{c.restore()}k.line([...p.pts,p.pts[0]],color,gap)}},
    // Whip pan centred on time `at`: draws the outgoing then incoming shot smeared sideways.
    whip(at,before,after,{dur=.36,dir=1,dist=1500}={}){
      const u=(k.t-at)/dur+.5;if(u<=0)return before(k);if(u>=1)return after(k);
      const e=ease.inOut(u),b=paintPlate(u<.5?before:after),off=(u<.5?-e:1-e)*dist*dir,smear=Math.sin(u*Math.PI)*150;
      k.bg('#000');const n=9;for(let i=0;i<n;i++){const d=off+(i/(n-1)-.5)*smear;for(const w of [0,W,-W])put(b,{alpha:i?1/(i+1):1,dx:d+w})}
    },
    // Repeat a shot through a kaleidoscope: n mirrored wedges about the centre.
    kaleido(fn,{n=8,spin=0,zoom=1}={}){const b=paintPlate(fn),c=k.ctx,s=outScale(),a=TAU/n;k.bg('#000');for(let i=0;i<n;i++){c.save();c.translate(640,360);c.rotate(i*a+spin);if(i%2){c.scale(1,-1);c.rotate(-a)}c.beginPath();c.moveTo(0,0);c.arc(0,0,900,-.01,a+.01);c.closePath();c.clip();c.scale(zoom,zoom);c.drawImage(b,-640,-360,b.width/s,b.height/s);c.restore()}},
    // Picture inside picture inside picture.
    droste(fn,{x=640,y=360,w=360,n=4,phase=0}={}){const b=paintPlate(fn),c=k.ctx,r=w/W;put(b);for(let i=1;i<=n;i++){const s=r**(i-phase),px=x-x*s/1,py=y-y*s;c.save();c.translate(px,py);c.scale(s,s);c.drawImage(b,0,0,W,H);c.restore()}},
    // Show fn as it looked at another time (instant replay, ghosts, freeze frames, bullet time).
    atTime(time,fn){const now=k.t;k.at(Math.max(0,time));try{fn(k)}finally{k.at(now)}},
    ghosts(fn,{count=4,gap=.08,fade=.55}={}){for(let i=count;i>0;i--)k.atTime(k.t-i*gap,()=>k.plate(fn,{alpha:fade**i}));fn(k)},
    // A shape flat on the floor below the subject (fn drawn with feet on footY), skewed by the light.
    castShadow(fn,{footY=690,skew=.7,length=.55,alpha=.35,blur=5}={}){k.plate(()=>{const c=k.ctx;c.save();c.translate(0,footY);c.transform(1,0,skew,-length,0,0);c.translate(0,-footY);try{fn(k)}finally{c.restore()}},{silhouette:'#000',alpha,blur})},
    reflection(fn,{y=660,alpha=.28,blur=4,squash=.7}={}){k.plate(()=>{const c=k.ctx;c.save();c.translate(0,y);c.scale(1,-squash);c.translate(0,-y);try{fn(k)}finally{c.restore()}},{alpha,blur})},
    rim(fn,{color='#ffd9a0',dx=-7,dy=-3,alpha=.9}={}){k.plate(fn,{silhouette:color,dx,dy,alpha});fn(k)},

    // ---- light and film stock (call after the picture) ----
    grade(name,amount=1){const passes=grades[name];if(!passes)throw Error(`Unknown grade "${name}" (${Object.keys(grades).join(' ')})`);const c=k.ctx;for(const [op,colour,a] of passes){c.save();c.globalCompositeOperation=op;c.globalAlpha*=clamp(a*amount);c.fillStyle=colour;c.fillRect(0,0,W,H);c.restore()}},
    bloom(amount=.45,size=14){const b=small(k.ctx.canvas,size/2),c=b.getContext('2d');c.globalCompositeOperation='multiply';c.drawImage(b,0,0);put(small(b,3),{alpha:amount,blend:'screen'})},
    aberration(px=5){const src=small(k.ctx.canvas,1),layer=colour=>{const c=createCanvas(src.width,src.height),x=c.getContext('2d');x.drawImage(src,0,0);x.globalCompositeOperation='multiply';x.fillStyle=colour;x.fillRect(0,0,c.width,c.height);return c};const r=layer('#ff0000'),g=layer('#00ff00'),bl=layer('#0000ff');k.bg('#000');put(g,{blend:'lighter'});put(r,{blend:'lighter',dx:-px});put(bl,{blend:'lighter',dx:px})},
    grain(amount=.16){const tiles=makeCine.noise??=Array.from({length:4},(_,n)=>{const c=createCanvas(320,320),x=c.getContext('2d'),d=x.createImageData(320,320);for(let i=0;i<320*320;i++){const v=Math.floor(rnd(i,n+11)*255);d.data.set([v,v,v,255],i*4)}x.putImageData(d,0,0);return c});const i=Math.floor(k.t*24),t=tiles[i%4],c=k.ctx;c.save();c.globalCompositeOperation='overlay';c.globalAlpha*=clamp(amount);for(let y=-Math.floor(rnd(i,1)*320);y<H;y+=320)for(let x=-Math.floor(rnd(i,2)*320);x<W;x+=320)c.drawImage(t,x,y);c.restore()},
    // Projector scratches, dust and a slight exposure flutter.
    oldFilm(amount=1){const i=Math.floor(k.t*12);for(let n=0;n<3;n++)if(rnd(i,n)<.5)k.rect(rnd(i,n+3)*W,0,1.5,H,'#fff',{alpha:.25*amount});for(let n=0;n<14;n++)k.circle(rnd(i*31+n,4)*W,rnd(i*31+n,5)*H,1+rnd(n,i)*3,'#000',{alpha:.45*amount});k.rect(0,0,W,H,'#000',{alpha:(.03+.025*Math.sin(k.t*9))*amount})},
    vhs({stamp}={}){const b=small(k.ctx.canvas,1),s=outScale(),c=k.ctx,roll=(k.t*140)%(H+200)-100;c.save();c.setTransform(1,0,0,1,0,0);for(let i=0;i<22;i++){const y=(roll+i*4)*s,off=Math.sin(i*2.3+k.t*31)*(22-i)*s*.8;if(y>=0&&y<b.height-4*s)c.drawImage(b,0,y,b.width,4*s,off,y,b.width,4*s)}c.restore();k.scanlines(.16);if(stamp){k.text('● REC',1190,70,{size:28,font:'Courier 10 Pitch',fill:'#ff5a4a',align:'right',quiet:true});k.text(stamp,60,650,{size:28,font:'Courier 10 Pitch',align:'left',quiet:true})}},
    flare(x,y,{color='#8fc8ff',alpha=.7,width=900}={}){const c=k.ctx;c.save();c.globalCompositeOperation='screen';c.globalAlpha*=clamp(alpha);k.layer({x,y,sy:.012},()=>k.circle(0,0,width,k.rad(0,0,width,color,color+'00')));k.circle(x,y,90,k.rad(x,y,90,'#ffffff',color+'00'));for(let i=1;i<=4;i++){const q=i*.45,px=x+(640-x)*q*1.3,py=y+(360-y)*q*1.3;k.circle(px,py,18+i*14,color+'44')}c.restore()},
    leak(u,{colors=['#ff6a2a','#ffd23f'],alpha=.6}={}){const c=k.ctx;c.save();c.globalCompositeOperation='screen';c.globalAlpha*=clamp(alpha*Math.sin(clamp(u)*Math.PI));colors.forEach((col,i)=>{const x=mix(-300,W+300,clamp(u+i*.12)),y=180+i*360;k.circle(x,y,520,k.rad(x,y,520,col,col+'00'))});c.restore()},
    // Darkness with soft pools of light: [[x,y,radius],...]
    spot(lights,{dark=.85,color='#04040a'}={}){const {b,x}=buffer();x.fillStyle=color;x.fillRect(0,0,W,H);x.globalCompositeOperation='destination-out';for(const [lx,ly,r] of lights){const g=x.createRadialGradient(lx,ly,0,lx,ly,r);g.addColorStop(0,'#000');g.addColorStop(.55,'#000d');g.addColorStop(1,'#0000');x.fillStyle=g;x.beginPath();x.arc(lx,ly,r,0,TAU);x.fill()}put(b,{alpha:dark})},
    blinds({angle=-22,alpha=.55,gap=76,drift=6}={}){k.layer({x:640,y:360,rot:angle},()=>{for(let y=-800+((k.t*drift)%gap);y<800;y+=gap)k.rect(-1000,y,2000,gap*.48,'#000',{alpha})})},
    godrays(x,y,{color='#fff3c4',alpha=.25,count=9,spread=1.6,dir=Math.PI/2}={}){const c=k.ctx;c.save();c.globalCompositeOperation='screen';for(let i=0;i<count;i++){const a=dir+(i/(count-1)-.5)*spread+Math.sin(k.t*.3+i)*.04,w=.03+rnd(i,8)*.06;k.poly([[x,y],[x+Math.cos(a-w)*1500,y+Math.sin(a-w)*1500],[x+Math.cos(a+w)*1500,y+Math.sin(a+w)*1500]],k.rad(x,y,900,color,color+'00'),{alpha:alpha*(.6+.4*Math.sin(k.t*.7+i*2))})}c.restore()},
    // Black bars. ratio 2.39 is widescreen epic, 1.33 is old TV; animate it to open up a moment.
    letterbox(ratio=2.39,color='#000'){if(ratio>W/H){const h=(H-W/ratio)/2;k.rect(0,0,W,h,color);k.rect(0,H-h,W,h,color)}else{const w=(W-H*ratio)/2;k.rect(0,0,w,H,color);k.rect(W-w,0,w,H,color)}},
    fade(from,to,{out=false,color='#000'}={}){const u=k.p(from,to,'linear'),a=out?u:1-u;if(k.t>=from-(out?0:99)&&a>0&&(out||k.t<to))k.rect(0,0,W,H,color,{alpha:a})},

    // ---- story ----
    slate(title,sub,{at=0,dur=4,font='Anton',color='#fff',bg='#000'}={}){if(!k.on(at,at+dur))return;if(bg)k.bg(bg);k.kinetic(title,640,370,{start:at+.15,size:110,font,weight:400,fill:color,style:'blur',stagger:.14,end:at+dur});k.text(sub,640,450,{size:30,font:'Lora',italic:true,weight:400,fill:color,alpha:k.p(at+1,at+1.6)*(1-k.p(at+dur-.4,at+dur))})},
    // Lower-third name card.
    nameCard(name,role,from,to,{x=90,y=560,color='#ffd23f'}={}){const u=k.inOut(from,to,.45,.3,'expoOut');if(u<=0)return;k.layer({x:x-(1-u)*500,y,alpha:u},()=>{const w=Math.max(k.measure(name,{size:36}),k.measure(role,{size:22,weight:400}))+44;k.rr(0,-46,w,86,6,'#000c');k.rect(0,-46,8,86,color);k.text(name,24,-6,{size:36,align:'left'});k.text(role,24,26,{size:22,weight:400,fill:color,align:'left'})})},
    credits(rows,from,to,{size=30}={}){if(!k.on(from,to))return;const h=rows.length*size*1.7,y=mix(H+40,-h,k.p(from,to,'linear'));rows.forEach((r,i)=>{const yy=y+i*size*1.7;if(yy>-40&&yy<H+40)k.text(r,640,yy,{size,font:'Lora',weight:400,small:true,quiet:true})})},
    // Subtitles for film.lines. The producer calls this last; a film may set k.captionStyle per frame.
    captions(){const l=film.lines.find(l=>k.t>=l.from&&k.t<l.to);if(!l||l.hidden)return;const st=k.captionStyle??{},who=l.who?(film.cast[l.who]?.name??l.who):'',size=st.size??32,rows=k.wrap(l.text,900,{size,weight:600}),y=st.y??650,top=y-(rows.length-1)*size*1.25;
      const w=Math.max(...rows.map(r=>k.measure(r,{size,weight:600})),k.measure(who,{size:19}))+44,h=rows.length*size*1.25+(who?34:14);k.rr(640-w/2,top-size-(who?27:6),w,h,12,st.bg??'#000000b8');if(who)k.text(who.toUpperCase(),640,top-size-4,{size:19,weight:800,fill:st.accent??'#ffd23f',quiet:true});rows.forEach((r,i)=>k.text(r,640,top+i*size*1.25,{size,weight:600,fill:st.fill??'#fff'}))},
    // Play one of the RizzTV commercials (listed in film.ads) on a screen inside the picture.
    tv(id,time,x,y,w,h,{radius=0}={}){const ad=ads[id];if(!ad)throw Error(`List "${id}" in film.ads to put it on a screen`);const c=k.ctx;c.save();c.beginPath();c.roundRect(x,y,w,h,radius);c.clip();c.translate(x,y);c.scale(w/W,h/H);c.fillStyle='#000';c.fillRect(0,0,W,H);ad.kit.into(c,a=>{a.at(clamp(time,0,ad.ad.seconds-.02));ad.ad.draw(a)});c.restore()}
  });
  // Characters mouth their own subtitle lines unless told otherwise.
  const actor=k.actor;
  k.actor=(id,x,y,scale,o={})=>{const l=o.say===undefined&&film.lines.find(l=>l.who===id&&k.t>=l.from&&k.t<l.to);return actor(id,x,y,scale,l?{...o,say:[l.from,l.to,l.text]}:o)};
  return k;
}
export {castEpisode,makeKit};
