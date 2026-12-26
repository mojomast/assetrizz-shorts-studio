// Camera moves, layouts and transitions.
import {shot,demo,inBox,TAU,clamp,mix,rnd,ease} from './shots-base.mjs';

// Demo planes for the frozen orbit.
const debris=(n,seed,size)=>k=>{for(let i=0;i<n;i++){const x=rnd(i,seed)*1500-110,y=rnd(i,seed+1)*760;if(x>420&&x<860&&y>120&&y<620)continue;k.layer({x,y,rot:rnd(i,seed+2)*360},()=>k.rr(-size,-size/3,size*2,size*.66,6,['#f4e4bc','#e8b63f','#ffffff'][i%3],{stroke:'#3a2012',width:3}))}};
const PLANES=[
  {z:2000,draw:k=>k.rect(-900,-700,3100,2100,k.lin(0,0,0,720,'#3a1c40','#160a14'))},
  {z:1400,draw:k=>{for(let i=0;i<7;i++)k.rr(-300+i*290,230,190,520,8,'#5a3450')}},
  {z:1000,draw:k=>{k.rect(520,520,240,200,'#8a6a45',{stroke:'#2a1a10',width:6});k.circle(640,330,110,'#e8743b',{stroke:'#2a1a10',width:8});for(const x of [600,680])k.circle(x,310,14,'#2a1a10');k.ellipse(640,385,34,26,'#2a1a10')}},
  {z:780,draw:debris(16,4,30)},{z:620,blur:2,draw:debris(12,9,40)}
];
const SWEEP=[[0,[640,370,0,0]],[1,[640,370,100,0]],[2,[470,430,240,-6]],[3.4,[840,310,230,4]],[4.6,[640,360,-60,0]]];

export default [
  shot('bullet-time','Frozen-moment orbit with notes','Time stops at freeze while a 2.5D camera flies through the planes; labels are pinned to things through the moving lens. opts: start, freeze (scene time shown, default start), planes [{z,draw,blur}], moves [[t,[x,y,z,roll]]] relative to start, notes [{text,x,y,z,from,to,side}], aperture, bars.',
    ['bullet time','orbit','freeze','camera','3d'],'lib/originals/films/the-ham-job.mjs',
    (k,{start=0,freeze=start,planes=PLANES,moves=SWEEP,notes=[{text:'KYLE (HELPING)',x:640,y:330,z:1000,from:1,to:3,side:1},{text:'THE CRATE (WHY)',x:600,y:580,z:1000,from:3,to:4.6,side:-1}],aperture=9,bars=true}={})=>{
      if(k.t<start)return;const t=k.t-start;
      const key=i=>{let j=1;while(j<moves.length-1&&t>=moves[j][0])j++;const [a,p]=moves[j-1],[b,q]=moves[j];return mix(p[i],q[i],ease.inOut(clamp((t-a)/(b-a))))};
      const cam={x:key(0),y:key(1),z:key(2),roll:key(3),aperture,focus:1000};
      k.stage3d(cam,planes.map(p=>({...p,draw:()=>k.atTime(freeze,()=>p.draw(k))})));
      for(const n of notes){const u=k.inOut(start+n.from,start+n.to,.3,.15);if(u<=0)continue;
        const q=1000/(n.z-cam.z),a=cam.roll*Math.PI/180,dx=(n.x-cam.x)*q,dy=(n.y-cam.y)*q,tx=640+dx*Math.cos(a)-dy*Math.sin(a),ty=360+dx*Math.sin(a)+dy*Math.cos(a),
          w=k.measure(n.text,{size:34,font:'Anton',weight:400})+40,x=clamp(tx+(n.side??1)*300,w/2+30,1250-w/2),y=clamp(ty-150,145,560);
        k.line([[x,y],[tx,ty]],'#f4e4bc',5);k.circle(tx,ty,12,'#e8b63f',{stroke:'#3a2012',width:4});
        k.layer({x,y,scale:u},()=>{k.rr(-w/2,-34,w,58,8,'#3a2012',{stroke:'#f4e4bc',width:4});k.text(n.text,0,8,{size:34,font:'Anton',weight:400,fill:'#f4e4bc'})})}
      if(bars)k.letterbox(mix(1.78,2.39,k.p(start,start+.8,'inOut')));
    },2.2),
  shot('one-take','Continuous one-take move with cut counter','A single camera follows waypoints through one big world, with a CUTS: 0 counter. opts: start, path [[t,x,y,zoom,rot]] relative to start, world(k,cam) in world coordinates, counter=true, note.',['one take','camera','tracking','long take'],'lib/originals/films/one-take.mjs',
    (k,{start=0,path=[[0,640,360,1,0],[3,1900,360,1.25,-3],[5,1900,1080,.8,0],[8,3200,1080,1,3]],world,counter=true,note='still going'}={})=>{
      const t=k.t-start;let j=1;while(j<path.length-1&&t>=path[j][0])j++;const a=path[j-1],b=path[j],u=ease.inOut(clamp((t-a[0])/(b[0]-a[0]))),v=i=>mix(a[i]??(i===3?1:0),b[i]??(i===3?1:0),u);
      const cam={x:v(1),y:v(2),zoom:v(3),rot:v(4)};
      k.cam(cam,()=>{if(world)return world(k,cam);
        for(let i=-1;i<5;i++)for(let r=-1;r<3;r++)k.layer({x:i*1280,y:r*720},()=>{demo((i*70+r*140+400)%360,`ROOM ${i+2}-${r+2}`)(k);k.rect(0,0,1280,720,null,{stroke:'#1b1020',width:30})})});
      if(counter){k.rr(1086,14,172,46,8,'#000000d0',{stroke:'#d9a94a',width:2});k.text('CUTS: 0',1172,48,{size:28,font:'Cardo',fill:'#f4ecd8',quiet:true});
        k.text(note,1068,45,{size:22,font:'Lora',italic:true,weight:400,fill:'#d9a94a',align:'right',quiet:true})}
    },1.6),
  shot('handheld','Nervous handheld camera','Wraps a scene in layered breathing shake. opts: scene (fn), x, y, zoom, rot, amp.',['camera','handheld','found footage','shake'],'lib/originals/films/tape-four.mjs',
    (k,{scene=demo(150,'HANDHELD'),x=640,y=360,zoom=1.07,rot=0,amp=1}={})=>{const t=k.t;
      k.cam({x:x+amp*(9*Math.sin(t*1.7)+4*Math.sin(t*4.3)),y:y+amp*(6*Math.sin(t*2.3+1)+3*Math.sin(t*5.9)),zoom,rot:rot+amp*.7*Math.sin(t*1.1)},()=>scene(k))}),
  shot('stomp-quake','Stomp camera quake','Shakes the scene with a decaying jolt at each listed time and throws up dust. opts: scene (fn), hits=[times], amp, floor (y).',['camera','shake','impact','monster'],'lib/originals/films/big-honk.mjs',
    (k,{scene=demo(25,'STOMP'),hits=[1.9,3,4.1],amp=22,floor=640}={})=>{
      k.cam({shake:hits.reduce((a,s)=>a+(k.t>=s&&k.t<s+.5?amp*(1-(k.t-s)/.5):0),0),zoom:1.04},()=>scene(k));
      for(const s of hits){const u=(k.t-s)/.9;if(u<0||u>1)continue;for(let i=0;i<22;i++){const d=i%2?1:-1,x=640+d*(120+rnd(i)*560*ease.out(u));k.circle(x,floor-rnd(i,1)*90*ease.out(u),18+rnd(i,2)*46*u,'#d8c9ac',{alpha:.7*(1-u)})}}
    }),
  shot('triple-standoff','Three-way wedge split','Three slanted panels drop in one at a time on drum hits, with a slow push-in: the standoff. opts: start, panels=[fn x3], hits=[relative s], push, color.',['split screen','standoff','western','layout'],'lib/originals/films/high-noon-rinse.mjs',
    (k,{start=0,panels=[demo(20),demo(200),demo(45)],hits=[0,.6,1.2],push=.04,color='#f6e2b0'}={})=>{
      if(k.t<start)return;k.bg('#000');const P=[[0,470,390,0],[470,900,820,390],[900,1280,1280,820]],cx=[230,645,1050];
      panels.slice(0,3).forEach((draw,i)=>{const t=k.t-start-hits[i];if(t<0)return;const d=(1-ease.expoOut(clamp(t/.35)))*720*(i%2?-1:1),[a,b,c,e]=P[i];
        k.split([{pts:[[a,96+d],[b,96+d],[c,624+d],[e,624+d]],draw:()=>k.layer({x:cx[i],y:360+d,scale:.85*(1+t*push)},()=>k.layer({x:-640,y:-360},()=>draw(k)))}],{gap:12,color})});
      k.letterbox(2.45);
    }),
  shot('versus-split','Diagonal versus split','Two halves slam together on a slant with names and a VS badge. opts: start, left (fn), right (fn), names=[a,b], badge, color.',['split screen','versus','layout','phone call'],'lib/originals/films/big-honk.mjs',
    (k,{start=0,left=demo(210),right=demo(5),names=['CHALLENGER','CHAMPION'],badge='VS',color='#fff1c9'}={})=>{
      if(k.t<start)return;const d=(1-ease.expoOut(clamp((k.t-start)/.4)))*800;k.bg('#000');
      k.split([{pts:[[-d,0],[710-d,0],[570-d,720],[-d,720]],draw:()=>k.layer({x:-320-d},()=>left(k))},{pts:[[710+d,0],[1280+d,0],[1280+d,720],[570+d,720]],draw:()=>k.layer({x:320+d},()=>right(k))}],{gap:12,color});
      [[300,names[0]],[980,names[1]]].forEach(([x,n],i)=>k.text(n,x+(i?d:-d),660,{size:56,font:'Anton',weight:400,stroke:'#000',width:10,max:500}));
      const s=k.p(start+.45,start+.75,'back');if(s>0)k.layer({x:640,y:360,scale:s,rot:-8},()=>{k.star(0,0,120,'#ffd23f',{points:14,inner:.78,stroke:'#000',width:6});k.text(badge,0,30,{size:86,font:'Anton',weight:400,fill:'#1b2229'})});
    }),
  shot('monitor-wall','Security monitor wall','CCTV grid whose screens switch on one by one, then the camera can fall into one. opts: start, feeds=[[name,fn]], cols=3, count=9, dive (relative time, null=never), into=index.',['security','cctv','split screen','surveillance'],'lib/originals/films/tape-four.mjs',
    (k,{start=0,feeds=[['LOBBY',demo(100)],['CLOSET',demo(220)],['CANTEEN',demo(30)]],cols=3,count=9,dive=null,into=4}={})=>{
      if(k.t<start)return;const t=k.t-start,rows=Math.ceil(count/cols),w=954/cols,h=w*9/16,x0=163,y0=360-rows*(h+4)/2,at=i=>[x0+(i%cols)*(w+4),y0+Math.floor(i/cols)*(h+4)];
      const [ix,iy]=at(into),z=dive==null?0:k.p(start+dive,start+dive+1.4,'in'),zoom=mix(1,1280/w,z);
      k.bg('#050806');k.cam({x:mix(640,ix+w/2,z),y:mix(360,iy+h/2,z),zoom},()=>{for(let i=0;i<count;i++){const [x,y]=at(i),[name,fn]=feeds[i%feeds.length];
        if(t<rnd(i,6)*1.2){k.rect(x,y,w,h,'#111a14');k.text('NO SIGNAL',x+w/2,y+h/2+8,{size:22,font:'Courier 10 Pitch',fill:'#5fae7a',quiet:true});continue}
        inBox(k,x,y,w,h,fn);k.rect(x,y,w,h,'#2a8a50',{alpha:.22});const label=`CAM ${i+1} ${name}`;k.rect(x+8,y+8,k.measure(label,{size:17,font:'Courier 10 Pitch'})+18,26,'#000000cc');k.text(label,x+17,y+27,{size:17,font:'Courier 10 Pitch',fill:'#e8fff0',align:'left',quiet:true})}});
      k.scanlines(.25);
    }),
  shot('portal-reveal','Circle portal into the next scene','Camera dives at a round hole (porthole, washer, eye) from which the next scene spins up to fill the frame. opts: start, dur=2.4, x, y, r, from (fn), to (fn), rim.',['transition','portal','zoom','match cut'],'lib/originals/films/one-take.mjs',
    (k,{start=0,dur=2.4,x=880,y=420,r=110,from=demo(40,'THIS ROOM'),to=demo(215,'THAT ROOM'),rim='#c8ccd4'}={})=>{
      const u=k.p(start,start+dur,'inOut');if(u>=1)return to(k);
      const zoom=1+u*u*5,m=k.p(start,start+dur*.7,'inOut'),cx=mix(x,640,m),cy=mix(y,360,m),R=r*zoom*(1+u*u);
      k.bg('#000');k.cam({x:x+(640-cx)/zoom,y:y+(360-cy)/zoom,zoom},()=>{from(k);k.circle(x,y,r+14,rim,{stroke:'#1b2229',width:5})});
      k.layer({clip:c=>c.arc(cx,cy,Math.min(R,900),0,TAU)},()=>{k.bg('#04101c');k.layer({x:mix(cx,640,u),y:mix(cy,360,u),scale:mix(.25,1,u),rot:(1-u)*-200},()=>k.layer({x:-640,y:-360},()=>to(k)))});
    },1.3),
  shot('rim-iris','Brass-rimmed iris transition','Iris closes on one point and reopens on another, swapping scenes at time at. opts: at, dur, from (fn), to (fn), x, y, x2, y2, rim.',['transition','iris','vintage','musical'],'lib/originals/films/i-agree-art.mjs',
    (k,{at=2,dur=.9,from=demo(330),to=demo(140),x=640,y=330,x2=x,y2=y,rim='#f2c14e'}={})=>{
      const u=(k.t-at)/dur+.5;(u<.5?from:to)(k);if(u<=0||u>=1)return;const q=Math.abs(u*2-1),r=1500*q*q,c=k.ctx,cx=u<.5?x:x2,cy=u<.5?y:y2;
      c.save();c.beginPath();c.rect(-10,-10,1300,740);c.arc(cx,cy,r,0,TAU,true);c.fillStyle='#08030c';c.fill();c.restore();if(r>4)k.circle(cx,cy,r,null,{stroke:rim,width:9});
    },1.72),
  shot('velvet-curtain','Velvet theatre curtain','Folded stage curtain that parts (or closes) with valance and tassels. Draw the scene first, or pass it. opts: start, dur=2, close=false, scene (fn), color [dark,light,mid].',['curtain','stage','transition','musical'],'lib/originals/films/i-agree-art.mjs',
    (k,{start=0,dur=2,close=false,scene=demo(270,'SHOWTIME'),color=['#7d0a20','#d51f3f','#5a0616']}={})=>{
      scene(k);let open=k.p(start,start+dur,'inOut');if(close)open=1-open;
      for(const dir of [-1,1]){const w=mix(660,120,open),x0=dir<0?-20:1300,n=8;
        for(let i=n-1;i>=0;i--){const a=x0-dir*(i*w/n),b=x0-dir*((i+1)*w/n),sway=Math.sin(k.t*1.3+i)*5,pinch=open*Math.sin((i+1)/n*Math.PI/2)*90,c=k.ctx;
          c.beginPath();c.moveTo(a,-20);c.lineTo(b,-20);c.bezierCurveTo(b+dir*pinch*.3,250,b+dir*pinch,430,b+sway+dir*pinch*.2,740);c.quadraticCurveTo((a+b)/2+sway,768,a+sway,740);c.bezierCurveTo(a+dir*pinch,430,a+dir*pinch*.3,250,a,-20);c.closePath();
          k.ink(k.lin(a,0,b,0,color[2],color[1],color[0],color[2]),{stroke:'#00000066',width:2})}}
      for(let i=0;i<9;i++){const x=i*160-80,c=k.ctx;c.beginPath();c.moveTo(x,-20);c.lineTo(x+160,-20);c.lineTo(x+160,34);c.quadraticCurveTo(x+80,104,x,34);c.closePath();k.ink(k.lin(x,0,x+160,0,color[2],color[1],color[2]),{stroke:'#f2c14e',width:6});k.circle(x,42,11,'#f2c14e');k.rect(x-4,48,8,30,'#f2c14e')}
    },.9),
  shot('tape-tear','Tape-glitch cut','Horizontal slices of the picture jump sideways with white noise bars around a cut. opts: at, dur=.5, from (fn), to (fn), amount.',['transition','glitch','vhs','found footage'],'lib/originals/films/tape-four.mjs',
    (k,{at=2,dur=.5,from=demo(100),to=demo(330),amount=1}={})=>{
      (k.t<at?from:to)(k);const a=amount*clamp(1-Math.abs(k.t-at)/(dur/2));if(a<=0)return;
      const c=k.ctx,cv=c.canvas,s=cv.width/1280,i=Math.floor(k.t*18);c.save();c.setTransform(1,0,0,1,0,0);
      for(let n=0;n<9;n++){const y=Math.floor(rnd(i,n)*660*s),h=Math.floor((8+rnd(n,i)*46)*s),off=(rnd(i+n,3)-.5)*260*s*a;c.drawImage(cv,0,y,cv.width,h,off,y,cv.width,h)}
      c.restore();for(let n=0;n<5;n++)k.rect(0,rnd(i,n+20)*720,1280,2+rnd(n,i+5)*5,'#fff',{alpha:.3*a});
    },1.95)
];
