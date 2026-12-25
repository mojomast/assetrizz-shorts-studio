// Motion-graphics kit for RizzTV commercials. An ad is a pure function of time:
// draw(k) paints one 1280x720 frame using the helpers below; sound(s) lays down
// music and effects. See GUIDE.md.
import {drawVectorArt,normalizeVectorArt} from '../vector-art.mjs';
import {stageAt} from '../../public/core/tv-stage.mjs';
import {drawRigSeat} from '../../public/core/tv-rigs.mjs';
import {motions as raw} from '../shows/kit.mjs';
import {normalizeMotion,stockClips} from '../motions.mjs';
import {renderRecipe} from '../sound-library.mjs';
import {sequence,RATE} from './music.mjs';
export {rig} from '../shows/kit.mjs';
export {draw,art,fx} from '../substandard-art.mjs';

const motions=raw.map(normalizeMotion);
export const W=1280,H=720,TAU=Math.PI*2;
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,u)=>a+(b-a)*u;
// Deterministic 0..1 noise for particles: rnd(index, channel).
export const rnd=(i,c=0)=>{const s=Math.sin(i*127.1+c*311.7+74.7)*43758.5453;return s-Math.floor(s)};
export const ease={
  linear:u=>u,in:u=>u*u*u,out:u=>1-(1-u)**3,inOut:u=>u<.5?4*u*u*u:1-(-2*u+2)**3/2,
  expoOut:u=>u>=1?1:1-2**(-10*u),expoIn:u=>u<=0?0:2**(10*u-10),
  back:u=>1+2.70158*(u-1)**3+1.70158*(u-1)**2,backIn:u=>2.70158*u**3-1.70158*u*u,
  elastic:u=>u<=0?0:u>=1?1:2**(-10*u)*Math.sin((u*10-.75)*TAU/3)+1,
  bounce:u=>{const n=7.5625,d=2.75;return u<1/d?n*u*u:u<2/d?n*(u-=1.5/d)*u+.75:u<2.5/d?n*(u-=2.25/d)*u+.9375:n*(u-=2.625/d)*u+.984375}
};
const E=e=>typeof e==='function'?e:ease[e]??(()=>{throw Error(`Unknown ease "${e}" (${Object.keys(ease).join(' ')})`)})();

export function defineAd(ad){
  if(![15,30].includes(ad.seconds))throw Error('An ad runs 15 or 30 seconds');
  for(const f of ['id','title','tagline'])if(!ad[f])throw Error(`An ad needs "${f}"`);
  return {cast:{},...ad};
}
// A hidden one-scene episode lets the studio's own animated characters be drawn anywhere.
export function castEpisode(ad){
  const ids=Object.keys(ad.cast);
  const actors=ids.map(id=>({id,name:ad.cast[id].name??id,emotion:ad.cast[id].emotion??'neutral',rig:ad.cast[id].rig}));
  return {id:'ad-'+ad.id,title:ad.title,kind:'comedy',cast:actors.map(a=>a.name),rigs:actors.map(a=>a.rig),studio:{version:1,headTurn:.3},motions:[...motions,...(ad.motions??[]).map(normalizeMotion)],lines:[],
    stage:{version:1,actors,scenes:[{id:'s',placements:ids.map((id,i)=>({actorId:id,x:640,y:700,scale:1,z:500+i})),props:[]}]}};
}

export function makeKit(ctx,ad,episode,{log}={}){
  const lines=new Map();let t=0;
  const k={
    ctx,W,H,seconds:ad.seconds,clamp,mix,rnd,ease,
    at(time){t=k.t=time},
    // Run fn with every helper painting on another canvas (used by the film kit for lenses and effects).
    into(target,fn){const prev=ctx;ctx=k.ctx=target;try{return fn(k)}finally{ctx=k.ctx=prev}},
    // ---- time ----
    on:(from,to=Infinity)=>t>=from&&t<to,
    p:(from,to,e='out')=>E(e)(clamp((t-from)/Math.max(1e-6,to-from))),           // progress 0..1 between two times
    tween:(from,to,a,b,e='out')=>mix(a,b,k.p(from,to,e)),
    keys(list,e='inOut'){                                                            // [[time,value],...]; value is a number or array
      if(t<=list[0][0])return list[0][1];
      for(let i=1;i<list.length;i++)if(t<list[i][0]){const [a,x]=list[i-1],[b,y,f]=list[i],u=E(f??e)(clamp((t-a)/(b-a)));return Array.isArray(x)?x.map((v,j)=>mix(v,y[j],u)):mix(x,y,u)}
      return list.at(-1)[1];
    },
    inOut:(from,to,a=.35,b=.3,e='back')=>t<from||t>to?0:E(e)(clamp((t-from)/a))*(1-ease.in(clamp((t-(to-b))/b))), // grow in, shrink out
    wave:(speed=1,phase=0)=>Math.sin((t*speed+phase)*TAU),
    // ---- space ----
    layer({x=0,y=0,scale=1,sx=1,sy=1,rot=0,alpha=1,blend,shadow,blur,clip,skew=0}={},fn){
      if(alpha<=.002||!scale||!sx||!sy)return;
      ctx.save();ctx.translate(x,y);if(rot)ctx.rotate(rot*Math.PI/180);if(skew)ctx.transform(1,0,skew,1,0,0);ctx.scale(scale*sx,scale*sy);ctx.globalAlpha*=clamp(alpha);
      if(blend)ctx.globalCompositeOperation=blend;if(blur>.05)ctx.filter=`blur(${blur.toFixed(2)}px)`;
      if(shadow){const [dx,dy,b,c]=shadow;ctx.shadowOffsetX=dx*1.5;ctx.shadowOffsetY=dy*1.5;ctx.shadowBlur=b*1.5;ctx.shadowColor=c}
      if(clip){ctx.beginPath();if(typeof clip==='function')clip(ctx);else{const [a,b,w,h,r=0]=clip;r?ctx.roundRect(a,b,w,h,r):ctx.rect(a,b,w,h)}ctx.clip()}
      try{fn(k)}finally{ctx.restore()}
    },
    cam({x=640,y=360,zoom=1,rot=0,shake=0}={},fn){const a=shake*Math.sin(t*71),b=shake*Math.cos(t*59);ctx.save();ctx.translate(640+a,360+b);ctx.rotate(rot*Math.PI/180);ctx.scale(zoom,zoom);ctx.translate(-x,-y);try{fn(k)}finally{ctx.restore()}},
    // ---- paint ----
    lin(x1,y1,x2,y2,...stops){const g=ctx.createLinearGradient(x1,y1,x2,y2);stops.forEach((c,i)=>Array.isArray(c)?g.addColorStop(c[0],c[1]):g.addColorStop(i/(stops.length-1),c));return g},
    rad(x,y,r,...stops){const g=ctx.createRadialGradient(x,y,0,x,y,Math.max(.01,r));stops.forEach((c,i)=>Array.isArray(c)?g.addColorStop(c[0],c[1]):g.addColorStop(i/(stops.length-1),c));return g},
    ink(fill,o={}){ctx.save();if(o.alpha!=null)ctx.globalAlpha*=clamp(o.alpha);if(o.dash)ctx.setLineDash(o.dash);if(o.dashOffset)ctx.lineDashOffset=o.dashOffset;if(fill&&fill!=='none'){ctx.fillStyle=fill;ctx.fill()}if(o.stroke){ctx.strokeStyle=o.stroke;ctx.lineWidth=o.width??3;ctx.lineJoin=o.join??'round';ctx.lineCap=o.cap??'round';ctx.stroke()}ctx.restore()},
    bg(fill){ctx.fillStyle=fill;ctx.fillRect(-80,-80,W+160,H+160)},
    rect(x,y,w,h,fill,o){ctx.beginPath();ctx.rect(x,y,w,h);k.ink(fill,o)},
    rr(x,y,w,h,r,fill,o){if(w<=0||h<=0)return;ctx.beginPath();ctx.roundRect(x,y,w,h,Array.isArray(r)?r.map(q=>Math.min(q,w/2,h/2)):Math.min(r,w/2,h/2));k.ink(fill,o)},
    circle(x,y,r,fill,o){if(r<=0)return;ctx.beginPath();ctx.arc(x,y,r,0,TAU);k.ink(fill,o)},
    ellipse(x,y,rx,ry,fill,o){if(rx<=0||ry<=0)return;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);k.ink(fill,o)},
    arc(x,y,r,from,to,o){ctx.beginPath();ctx.arc(x,y,r,(from-90)*Math.PI/180,(to-90)*Math.PI/180);k.ink(null,o)},                 // degrees clockwise from 12 o'clock
    poly(pts,fill,o){ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();k.ink(fill,o)},
    line(pts,color,width=3,o={}){ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));k.ink(null,{stroke:color,width,...o})},
    trace(pts,u,color,width=4,o={}){                                                 // draw a polyline on, u 0..1
      const len=pts.slice(1).map(([x,y],i)=>Math.hypot(x-pts[i][0],y-pts[i][1]));let left=len.reduce((a,b)=>a+b,0)*clamp(u);if(left<=0)return pts[0];
      const out=[pts[0]];for(let i=0;i<len.length&&left>0;i++){const v=Math.min(1,left/len[i]);out.push([mix(pts[i][0],pts[i+1][0],v),mix(pts[i][1],pts[i+1][1],v)]);left-=len[i]}k.line(out,color,width,o);return out.at(-1);
    },
    star(x,y,r,fill,{points=5,inner=.45,rot=0,...o}={}){k.poly(Array.from({length:points*2},(_,i)=>{const a=(i/points*180-90+rot)*Math.PI/180,q=i%2?r*inner:r;return [x+q*Math.cos(a),y+q*Math.sin(a)]}),fill,o)},
    // ---- type ----
    font(size,family='Inter',weight=700,italic=false){return `${italic?'italic ':''}${weight} ${size}px "${family}"`},
    measure(text,{size=48,font='Inter',weight=700,italic,tracking=0}={}){ctx.save();ctx.font=k.font(size,font,weight,italic);const w=ctx.measureText(text).width+tracking*Math.max(0,[...text].length-1);ctx.restore();return w},
    text(text,x,y,{size=48,font='Inter',weight=700,italic=false,fill='#ffffff',align='center',base='alphabetic',tracking=0,max,stroke,width=6,alpha=1,rot=0,scale=1,shadow,blur=0,small=false,quiet=false}={}){
      text=String(text);if(!text||alpha<=.002||scale<=0)return 0;
      let w=k.measure(text,{size,font,weight,italic,tracking});if(max&&w>max){size*=max/w;tracking*=max/w;w=max}
      ctx.save();ctx.translate(x,y);if(rot)ctx.rotate(rot*Math.PI/180);ctx.scale(scale,scale);ctx.globalAlpha*=clamp(alpha);ctx.font=k.font(size,font,weight,italic);ctx.textBaseline=base;ctx.textAlign='left';
      if(blur>.05)ctx.filter=`blur(${blur.toFixed(2)}px)`;
      if(shadow){const [dx,dy,b,c]=shadow;ctx.shadowOffsetX=dx*1.5;ctx.shadowOffsetY=dy*1.5;ctx.shadowBlur=b*1.5;ctx.shadowColor=c}
      const x0=align==='center'?-w/2:align==='right'?-w:0;
      const put=m=>{if(!tracking)return ctx[m](text,x0,0);let q=x0;for(const c of text){ctx[m](c,q,0);q+=ctx.measureText(c).width+tracking}};
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.lineJoin='round';put('strokeText');ctx.shadowColor='transparent'}
      if(fill){ctx.fillStyle=fill;put('fillText')}
      if(log&&!quiet){const m=ctx.getTransform(),s=Math.hypot(m.b,m.a);log({text,alpha:ctx.globalAlpha,size:size*s,x1:m.a*x0+m.e,x2:m.a*(x0+w)+m.e,y:m.f,small})}
      ctx.restore();return w;
    },
    wrap(text,maxWidth,style){const out=[];for(const para of String(text).split('\n')){let row='';for(const w of para.split(' ')){const next=row?row+' '+w:w;if(row&&k.measure(next,style)>maxWidth){out.push(row);row=w}else row=next}out.push(row)}return out},
    block(text,x,y,{maxWidth=900,leading=1.15,...style}={}){const rows=k.wrap(text,maxWidth,style),h=(style.size??48)*leading;rows.forEach((r,i)=>k.text(r,x,y+i*h,style));return rows.length*h},
    // Kinetic headline: each word (or character) enters on its own beat. style: pop slam rise drop slide blur spin type fade
    kinetic(text,x,y,{start=0,stagger=.09,dur=.38,by='word',style='pop',end,out=.25,maxWidth=1100,leading=1.08,align='center',colors,...s}={}){
      if(t<start||(end!=null&&t>=end))return;
      const size=s.size??48,rows=k.wrap(text,maxWidth,s),gone=end==null?0:ease.in(clamp((t-(end-out))/out)),space=k.measure(' ',s)+(s.tracking??0);let n=0;
      rows.forEach((row,r)=>{
        const units=by==='char'?[...row]:row.split(' '),wide=units.map(u=>k.measure(u,s)+(s.tracking??0)),total=wide.reduce((a,b)=>a+b,0)+(by==='char'?0:space*(units.length-1));
        let cx=align==='center'?x-total/2:align==='right'?x-total:x;const yy=y+r*size*leading;
        units.forEach((u,i)=>{
          const at=start+n*stagger,q=clamp((t-at)/dur),w=wide[i],mx=cx+w/2;cx+=w+(by==='char'?0:space);
          const fill=colors?colors[n%colors.length]:s.fill;n++;if(t<at||u===' ')return;
          const o=ease.out(q),b=ease.back(q),cy=size*.36,f={
            pop:{scale:b},slam:{scale:mix(2.6,1,ease.expoOut(q)),alpha:clamp(q*4)},rise:{dy:mix(size*.9,0,o),alpha:clamp(q*2.5)},drop:{dy:mix(-size*1.6,0,ease.bounce(q)),alpha:clamp(q*5)},
            slide:{dx:mix(-160,0,ease.expoOut(q)),alpha:clamp(q*3)},blur:{blur:mix(14,0,o),alpha:o,scale:mix(1.12,1,o)},spin:{rot:mix(-120,0,b),scale:o},type:{alpha:1},fade:{alpha:o}
          }[style];if(!f)throw Error(`Unknown kinetic style "${style}"`);
          k.layer({x:mx+(f.dx??0),y:yy-cy+(f.dy??0)-gone*30,scale:(f.scale??1),rot:f.rot??0,alpha:(f.alpha??1)*(1-gone)},()=>k.text(u,0,cy,{...s,fill,align:'center',blur:f.blur??0,quiet:true}));
        });
        if(log){const m=ctx.getTransform(),sc=Math.hypot(m.a,m.b),done=start+(n-1)*stagger+dur*.6;if(t>=done&&!gone)log({text:row,alpha:ctx.globalAlpha,size:size*sc,x1:m.a*(align==='center'?x-total/2:align==='right'?x-total:x)+m.e,x2:m.a*(align==='center'?x+total/2:align==='right'?x:x+total)+m.e,y:m.d*yy+m.f,small:s.small})}
      });
    },
    typed(text,x,y,{start=0,cps=22,cursor='▍',align='left',...s}={}){                // typewriter; returns true when finished
      if(t<start)return false;const n=Math.floor((t-start)*cps),done=n>=text.length,shown=text.slice(0,n);
      const x0=align==='center'?x-k.measure(text,s)/2:x;k.text(shown,x0,y,{...s,align:'left',quiet:!done});
      if(cursor&&(!done||Math.floor(t*2.4)%2===0))k.text(cursor,x0+k.measure(shown,s)+3,y,{...s,align:'left',quiet:true});return done;
    },
    count(from,to,a,b,{e='out',digits=0,prefix='',suffix='',sep=','}={}){const v=k.tween(from,to,a,b,e).toFixed(digits),[i,d]=v.split('.');return prefix+i.replace(/\B(?=(\d{3})+(?!\d))/g,sep)+(d?'.'+d:'')+suffix},
    // ---- studio characters and vector art ----
    // Feet at (x,y); scale 1 is 390 px tall (face about y-345). say:[from,to,'text'] moves the mouth.
    actor(id,x,y,scale=1,{motion='auto',from=0,emotion,say,gaze='camera',flip=false,rot=0,alpha=1,shadow=true,feet=true,amplitude,sx=1,sy=1}={}){
      if(!ad.cast[id])throw Error(`"${id}" is not in this ad's cast`);
      if(!stockClips.includes(motion)&&!episode.motions.some(m=>m.id===motion))throw Error(`Unknown motion "${motion}"`);
      const talking=!!say&&t>=say[0]&&t<say[1],key=JSON.stringify([id,motion,from,emotion,gaze,feet,amplitude,talking?say:0]);let line=lines.get(key);
      if(!line){const direction={...(emotion?{emotion}:{}),gaze,...(feet?{}:{footPlant:false}),...(amplitude!=null?{amplitude}:{}),blend:0};
        line={sceneId:'s',duration:talking?say[1]-say[0]:ad.seconds,text:talking?say[2]:'',actorId:talking?id:null,...(talking?{}:{silent:true}),direction:{[id]:direction},performances:motion==='auto'?{}:{[id]:motion},_from:talking?say[0]:from};lines.set(key,line)}
      const {items,world}=stageAt(episode,line,t),item=items.find(i=>i.id===id),start=motion==='auto'||!talking?line._from:from;
      k.layer({x,y,scale,rot,alpha,sx:flip?-sx:sx,sy},()=>{if(shadow&&feet)k.ellipse(0,0,101,14,'#15132d40');
        // While talking the mouth follows the line, but the gesture keeps its own clock.
        const progress=clamp((t-(talking?line._from:start))/line.duration,0,.9999);drawRigSeat(ctx,episode,item.seat,line,progress,t,item,world)});
    },
    // art() pictures hang from their bottom centre; pass anchor:'top' for top-left.
    art(doc,x,y,{scale=1,rot=0,alpha=1,anchor='bottom',flip=false,sx=1,sy=1}={}){let d=normal.get(doc);if(!d){d=normalizeVectorArt(doc);normal.set(doc,d)}k.layer({x,y,scale,rot,alpha,sx:flip?-sx:sx,sy},()=>drawVectorArt(ctx,d,t,{anchor}))},
    // ---- effects ----
    rays(x,y,color,{count=14,speed=.04,r=1000,alpha=1}={}){ctx.save();ctx.globalAlpha*=alpha;ctx.translate(x,y);ctx.rotate(t*speed*TAU);ctx.fillStyle=color;for(let i=0;i<count;i++){const a=i/count*TAU,b=a+TAU/count/2;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(r*Math.cos(a),r*Math.sin(a));ctx.lineTo(r*Math.cos(b),r*Math.sin(b));ctx.fill()}ctx.restore()},
    burst(x,y,at,{color='#fff',count=12,r0=30,r1=130,dur=.45,width=6}={}){const u=(t-at)/dur;if(u<0||u>1)return;const o=ease.out(u);for(let i=0;i<count;i++){const a=i/count*TAU,c=Math.cos(a),s=Math.sin(a),p=mix(r0,r1,o),q=mix(r0,r1,ease.out(clamp(u*.72)));k.line([[x+c*q,y+s*q],[x+c*p,y+s*p]],color,width*(1-u*.7))}},
    ring(x,y,at,{color='#fff',r=160,dur=.6,width=10}={}){const u=(t-at)/dur;if(u<0||u>1)return;k.circle(x,y,r*ease.out(u),null,{stroke:color,width:width*(1-u),alpha:1-u})},
    confetti(at,{x=640,y=300,count=90,power=720,colors=['#ff5d5d','#ffd23f','#3ddc97','#4aa3ff','#c77dff'],dur=3}={}){const u=t-at;if(u<0||u>dur)return;for(let i=0;i<count;i++){const a=rnd(i)*TAU,v=power*(.35+rnd(i,1)*.65),q=1-Math.exp(-u*2.4),px=x+Math.cos(a)*v*q*.8,py=y+Math.sin(a)*v*q*.6-120*q+260*u*u;k.layer({x:px,y:py,rot:rnd(i,2)*360+u*400*(rnd(i,3)-.5),sy:Math.cos(u*9+i),alpha:clamp((dur-u)*2)},()=>k.rect(-7,-4,14,8,colors[i%colors.length]))}},
    grid({gap=64,color='#ffffff22',width=1,dx=0,dy=0}={}){for(let x=((dx%gap)+gap)%gap;x<=W;x+=gap)k.rect(x,0,width,H,color);for(let y=((dy%gap)+gap)%gap;y<=H;y+=gap)k.rect(0,y,W,width,color)},
    halftone(color,{gap=26,r=10,angle=0}={}){for(let y=0,j=0;y<=H;y+=gap,j++)for(let x=(j%2)*gap/2;x<=W;x+=gap){const v=clamp((Math.cos(angle)*(x-640)/640+Math.sin(angle)*(y-360)/360+1)/2);if(v>.05)k.circle(x,y,r*v,color)}},
    vignette(strength=.5,color='0,0,0'){k.bg(k.rad(640,360,800,[0,`rgba(${color},0)`],[.55,`rgba(${color},0)`],[1,`rgba(${color},${strength})`]))},
    scanlines(alpha=.12){for(let y=0;y<H;y+=4)k.rect(0,y,W,1.6,`rgba(0,0,0,${alpha})`)},
    // Full-screen transitions centred on time `at`: cover the cut inside your draw() at exactly that time.
    wipe(at,{type='bars',color='#111',colors,dur=.6}={}){const u=(t-at)/dur+.5;if(u<=0||u>=1)return;const cs=colors??[color];
      if(type==='circle'){const v=u<.5?ease.out(u*2):1-ease.in(u*2-1);k.circle(640,360,760*v,cs[0])}
      else if(type==='bars')for(let i=0;i<6;i++){const d=i*.035,a=ease.inOut(clamp((u-d)/.42)),b=ease.inOut(clamp((u-.4-d)/.42));k.rect(0,i*120,W,121,cs[i%cs.length],{alpha:0});if(a>b)k.rect(W*b,i*120-.5,W*(a-b),121,cs[i%cs.length])}
      else if(type==='slide'){const a=ease.inOut(clamp(u*2)),b=ease.inOut(clamp(u*2-1));if(a>b)k.rect(W*b,0,W*(a-b),H,cs[0])}
      else if(type==='flash')k.rect(0,0,W,H,cs[0],{alpha:1-Math.abs(u*2-1)});
      else if(type==='iris'){ctx.save();ctx.beginPath();ctx.rect(0,0,W,H);ctx.arc(640,360,760*Math.abs(ease.inOut(u)*2-1),0,TAU,true);ctx.fillStyle=cs[0];ctx.fill();ctx.restore()}
      else throw Error(`Unknown wipe "${type}"`)},
    // ---- interface pieces ----
    phone(x,y,scale,fn,{body='#15171c',screen='#ffffff',rot=0}={}){k.layer({x,y,scale,rot},()=>{k.rr(-150,-310,300,620,44,body,{stroke:'#000000',width:2});k.layer({clip:[-138,-298,276,596,34]},()=>{k.rect(-138,-298,276,596,screen);k.layer({x:-138,y:-298},()=>fn(k))});k.rr(-42,-288,84,20,10,body)})},   // screen is 276x596, origin top-left
    window(x,y,w,h,title,fn,{bar='#e9ecf1',body='#ffffff',ink='#3a4252',radius=14}={}){k.rr(x,y,w,h,radius,body,{stroke:'#00000022',width:2});k.layer({clip:[x,y,w,h,radius]},()=>{k.rect(x,y,w,38,bar);['#ff6158','#ffbd2e','#29c940'].forEach((c,i)=>k.circle(x+22+i*20,y+19,6,c));k.text(title,x+w/2,y+25,{size:16,weight:600,fill:ink,small:true});k.layer({x,y:y+38},()=>fn?.(k))})},
    button(x,y,w,h,label,{fill='#2f6bff',ink='#ffffff',press,size=24,radius=12,font='Inter'}={}){const s=press!=null&&t>=press&&t<press+.18?.93:1;k.layer({x,y,scale:s},()=>{k.rr(-w/2,-h/2,w,h,radius,fill);k.text(label,0,size*.36,{size,font,fill:ink})});if(press!=null)k.ring(x,y,press,{color:fill,r:w*.7})},
    toggle(x,y,on,{w=84,h=46,off='#c5cad3',color='#34c759'}={}){k.rr(x-w/2,y-h/2,w,h,h/2,on>.5?color:off);k.circle(x-w/2+h/2+(w-h)*clamp(on),y,h/2-4,'#ffffff')},
    bar(x,y,w,h,u,{back='#00000022',fill='#34c759',radius=h/2}={}){k.rr(x,y,w,h,radius,back);if(u>0)k.rr(x,y,Math.max(h,w*clamp(u)),h,radius,fill)},
    bubble(text,x,y,{fill='#e9ecf1',ink='#1b2229',size=24,maxWidth=420,side='left',scale=1,font='Inter',weight=500}={}){const s={size,font,weight},rows=k.wrap(text,maxWidth,s),w=Math.max(...rows.map(r=>k.measure(r,s)))+36,h=rows.length*size*1.25+24;if(scale<=0)return h;k.layer({x,y,scale},()=>{const l=side==='left'?0:-w;k.rr(l,0,w,h,18,fill);side==='left'?k.poly([[2,h-24],[-12,h],[22,h-4]],fill):k.poly([[-2,h-24],[12,h],[-22,h-4]],fill);rows.forEach((r,i)=>k.text(r,l+18,12+size*.98+i*size*1.25,{...s,fill:ink,align:'left'}))});return h},
    cursor(x,y,{press,scale=1.4}={}){if(press!=null)k.ring(x,y,press,{color:'#1b2229',r:46,width:6});k.layer({x,y,scale:press!=null&&t>=press&&t<press+.15?scale*.82:scale},()=>k.poly([[0,0],[0,26],[6,20],[11,31],[16,29],[11,18],[20,18]],'#ffffff',{stroke:'#111111',width:2.4}))},
    // Fine print. Small on purpose: exempt from the reading-speed check, so never put a needed joke only here.
    legal(text,{y=704,size=15,fill='#ffffffb0',maxWidth=1120,font='Liberation Sans Narrow',weight=400}={}){const s={size,font,weight,fill,small:true},rows=k.wrap(text,maxWidth,s);rows.forEach((r,i)=>k.text(r,640,y-(rows.length-1-i)*size*1.2,s))}
  };
  const normal=makeKit.normal??=new WeakMap();
  return k;
}
// Permanent, small disclosure plus the station bug.
export function chip(k){k.rr(16,12,292,28,5,'#000000b8');k.text('RizzTV · FAKE AD · NOT A REAL PRODUCT',162,31,{size:13.5,weight:700,fill:'#ffffff',quiet:true,max:276})}

export function mixAd(ad){
  const n=Math.ceil(ad.seconds*RATE),L=new Float32Array(n),R=new Float32Array(n),events=[];
  const add=(left,right,at,{gain=1,pan=0,to=Infinity,loop=false,fadeIn=0,fadeOut=.02,rate=1}={})=>{
    const i0=Math.round(at*RATE),src=left.length,len=Math.min(n-i0,Math.round(((Number.isFinite(to)?to:loop?ad.seconds:at+src/RATE/rate)-at)*RATE));
    for(let i=0;i<len;i++){let q=i*rate;if(q>=src){if(!loop)break;q%=src}const j=Math.floor(q),f=q-j,j2=j+1<src?j+1:loop?0:j;if(i0+i<0)continue;
      let g=gain;if(fadeIn&&i<fadeIn*RATE)g*=i/(fadeIn*RATE);const left_=len-i;if(fadeOut&&left_<fadeOut*RATE)g*=left_/(fadeOut*RATE);
      L[i0+i]+=(left[j]*(1-f)+left[j2]*f)*g*Math.min(1,1-pan);R[i0+i]+=(right[j]*(1-f)+right[j2]*f)*g*Math.min(1,1+pan)}
  };
  const s={
    seconds:ad.seconds,
    music(tune,{from=0,to=ad.seconds,gain=.5,fadeIn=0,fadeOut=.15}={}){const m=sequence({...tune,seconds:to-from});add(m.left,m.right,from,{gain,to,fadeIn,fadeOut})},
    q(recipe,at,{gain=.5,pan=0,rate=1,to,fadeOut=.02}={}){const r=renderRecipe(recipe);events.push([recipe,at]);add(r.left,r.right,at,{gain,pan,rate,to:to??Infinity,fadeOut})},   // rate .5 = octave down
    bed(recipe,from=0,to=ad.seconds,gain=.3,{fadeIn=.2,fadeOut=.3}={}){const r=renderRecipe(recipe);add(r.left,r.right,from,{gain,to,loop:true,fadeIn,fadeOut})}
  };
  ad.sound?.(s);
  for(const [name,at] of events)if(at<0||at>=ad.seconds)throw Error(`Sound ${name} at ${at}s is outside the ad`);
  let sum=0;for(let i=0;i<n;i++)sum+=L[i]*L[i]+R[i]*R[i];
  const rms=Math.sqrt(sum/(2*n)),g=rms?.115/rms:1;
  // Soft-clip so one loud hit cannot pull the whole ad down.
  for(let i=0;i<n;i++){L[i]=.89*Math.tanh(L[i]*g/.89);R[i]=.89*Math.tanh(R[i]*g/.89)}
  const levels=[];for(let a=0;a<n;a+=RATE){let e=0,c=0;for(let i=a;i<Math.min(n,a+RATE);i+=3){e+=L[i]*L[i];c++}levels.push(Math.round(10*Math.log10(e/c+1e-10)))}
  return {left:L,right:R,levels};
}
