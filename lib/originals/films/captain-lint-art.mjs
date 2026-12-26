// Storybook pirate kit for CAPTAIN LINT: basket ship, flood water, pirate hats, lint hoard, page turns.
import {TAU,clamp,mix,rnd,ease} from '../cine.mjs';

const INK='#2a160c';

// One band of flood water from height y to the bottom of the frame, with scalloped woodcut crests.
export function water(k,y,{color='#2f7f9c',amp=14,len=150,speed=40,alpha=1,foam='#e8fbff',phase=0}={}){
  const c=k.ctx,off=((k.t*speed+phase)%len+len)%len;
  c.save();c.globalAlpha*=alpha;c.beginPath();c.moveTo(-700,1100);c.lineTo(-700,y);
  for(let x=-700-off;x<2000;x+=len)c.quadraticCurveTo(x+len/2,y-amp*2,x+len,y);
  c.lineTo(2100,1100);c.closePath();c.fillStyle=color;c.fill();c.strokeStyle=foam;c.lineWidth=4;c.stroke();
  for(let i=0;i<34;i++){const x=((i*197+k.t*speed*.6+phase)%2400+2400)%2400-500,yy=y+22+(i*37)%180;c.beginPath();c.arc(x,yy,18+(i%3)*7,Math.PI*1.15,Math.PI*1.85);c.lineWidth=3;c.globalAlpha=alpha*.45;c.stroke()}
  c.restore();
}

// A pirate hat (brim bottom at 0,0, about 120 wide at scale 1). Put it at actor x, y-372*s, scale s.
export function pirateHat(k,x,y,s=1,{color='#1f2430',trim='#e8b63f',rot=0,badge='sock'}={}){
  k.layer({x,y,scale:s,rot},()=>{const c=k.ctx;
    c.beginPath();c.moveTo(-70,2);c.bezierCurveTo(-58,-18,-42,-20,-34,-24);c.bezierCurveTo(-30,-62,30,-62,34,-24);c.bezierCurveTo(42,-20,58,-18,70,2);c.bezierCurveTo(30,-12,-30,-12,-70,2);c.closePath();k.ink(color,{stroke:INK,width:3});
    k.line([[-64,0],[-30,-9],[0,-11],[30,-9],[64,0]],trim,4);
    if(badge==='sock'){k.rr(-6,-42,11,20,3,'#f4efe2');k.rr(-6,-29,20,10,4,'#f4efe2');k.rect(-6,-39,11,3,'#c23b33')}
  });
}

// The good ship Hamper: a wicker laundry basket with a mop mast and a pillowcase sail.
// (x,y) is the middle of the rim. crew(k) is drawn inside the basket, in the same coordinates.
export function basketShip(k,x,y,s=1,{crew,rot=0,sail=true,name='THE HAMPER'}={}){
  k.layer({x,y,scale:s,rot},()=>{
    k.ellipse(0,0,300,34,'#6a4218',{stroke:INK,width:5});
    if(sail){
      k.rect(-9,-470,18,480,'#a8773d',{stroke:INK,width:4});
      const puff=Math.sin(k.t*1.7)*10,c=k.ctx;
      c.beginPath();c.moveTo(-135,-425);c.quadraticCurveTo(0,-450,135,-425);c.quadraticCurveTo(165+puff,-340,128,-260);c.quadraticCurveTo(0,-232+puff,-128,-260);c.quadraticCurveTo(-105+puff,-340,-135,-425);k.ink('#f6eedb',{stroke:INK,width:4});
      k.rr(-22,-395,36,78,10,'#c23b33',{stroke:INK,width:3});k.rr(-22,-345,70,36,16,'#c23b33',{stroke:INK,width:3});k.rect(-22,-380,36,9,'#f6eedb');
      const f=Math.sin(k.t*6)*9;k.poly([[0,-470],[96,-462+f],[76,-440+f],[98,-420+f],[0,-428]],'#1f2430',{stroke:INK,width:3});k.circle(40,-447+f*.5,11,'#f6eedb');
    }
    crew?.(k);
    const c=k.ctx;c.beginPath();c.moveTo(-300,0);c.quadraticCurveTo(0,66,300,0);c.lineTo(238,168);c.quadraticCurveTo(0,214,-238,168);c.closePath();k.ink('#c8924a',{stroke:INK,width:5});
    c.save();c.clip();
    for(let r=0;r<7;r++)for(let i=-8;i<8;i++){k.rr(i*44+(r%2)*22,14+r*30,38,22,9,(i+r)%2?'#dcab62':'#b07c36',{stroke:'#6a4218',width:2})}
    c.restore();
    c.beginPath();c.moveTo(-308,-4);c.quadraticCurveTo(0,66,308,-4);c.strokeStyle=INK;c.lineWidth=30;c.lineCap='round';c.stroke();c.strokeStyle='#e0b068';c.lineWidth=20;c.stroke();
    if(name){k.rr(-112,92,224,44,8,'#f2e2b8',{stroke:INK,width:4});k.text(name,0,123,{size:28,font:'Cardo',weight:700,fill:INK,quiet:true})}
  });
}

// A heap of dryer lint with its base centred on (x,y).
export function lintHeap(k,x,y,s=1,{n=90,seed=3}={}){
  const shades=['#b9b4c2','#cfcad6','#a39fb0','#ded6dd','#b6c2cc','#c9b7c4'];
  k.layer({x,y,scale:s},()=>{for(let i=0;i<n;i++){const v=i/n,w=260*(1-v*.82),px=(rnd(i,seed)-.5)*2*w,py=-v*190-rnd(i,seed+1)*20;k.circle(px,py,24+rnd(i,seed+2)*26,shades[i%6])}
    for(let i=0;i<60;i++){const px=(rnd(i,seed+5)-.5)*420,py=-rnd(i,seed+6)*170*(1-Math.abs(px)/260);k.arc(px,py,10+rnd(i,7)*14,rnd(i,8)*360,rnd(i,8)*360+200,'#7d788c',2)}});
}

// A great lint beard; put it at actor x, y-318*s, scale s.
export function lintBeard(k,x,y,s=1){
  k.layer({x,y,scale:s},()=>{for(let i=0;i<46;i++){const v=rnd(i,21),w=40*(1-v*.6);k.circle((rnd(i,22)-.5)*2*w,v*86+Math.abs(rnd(i,22)-.5)*-14,9+rnd(i,23)*9,['#b9b4c2','#cfcad6','#a39fb0','#ded6dd'][i%4])}
    for(const d of [-1,1])for(let i=0;i<5;i++)k.circle(d*(8+i*9),-8+i*i*1.2,9-i,'#cfcad6')});
}

// The legendary Lint Trap: a great mesh drawer in a gilded frame. open 0..1 slides it up out of its slot.
export function lintTrap(k,x,y,open=0){
  k.layer({x,y},()=>{
    const h=open*190;
    k.rr(-330,-30,660,150,18,'#8b9aa3',{stroke:INK,width:6});k.rr(-290,-20,580,30,12,'#141c22');
    if(open>.02){lintHeap(k,0,-h+22,Math.min(1,open*1.2),{n:110});
      k.rr(-270,-h,540,h+6,8,'#d9b24a',{stroke:INK,width:5});
      for(let i=-250;i<260;i+=26)k.line([[i,-h+16],[i,-6]],'#8a6a1c',3);for(let j=-h+24;j<0;j+=26)k.line([[-255,j],[255,j]],'#8a6a1c',3)}
    k.rr(-310,8,620,100,14,'#c9d3d8',{stroke:INK,width:5});k.rr(-190,32,380,52,8,'#f2e2b8',{stroke:INK,width:4});k.text('LINT TRAP · CLEAN ME',0,68,{size:28,font:'Cardo',weight:700,fill:INK,quiet:true});
  });
}

// Storybook border: parchment margin, double gold rule, corner buttons. Call after the picture.
export function bookFrame(k,{page}={}){
  const c=k.ctx;c.save();c.beginPath();c.rect(-10,-10,1300,740);c.roundRect(34,30,1212,660,26);c.fillStyle='#ead7a6';c.fill('evenodd');c.restore();
  k.rr(34,30,1212,660,26,null,{stroke:'#6a3a14',width:7});k.rr(24,20,1232,680,32,null,{stroke:'#c99a34',width:4});
  for(const [x,y] of [[30,26],[1250,26],[30,694],[1250,694]]){k.circle(x,y,17,'#c23b33',{stroke:INK,width:3});for(const [a,b] of [[-5,-5],[5,-5],[-5,5],[5,5]])k.circle(x+a,y+b,2.4,'#f2e2b8')}
  if(page)k.text(page,1216,716,{size:17,font:'Cardo',italic:true,fill:'#6a3a14',align:'right',quiet:true});
}

// Turn a storybook page at time `at`: the old picture peels away to the left, uncovering the new one.
export function pageTurn(k,at,from,to,{dur=.8}={}){
  const u=(k.t-at)/dur+.5;if(u<=0)return from(k);if(u>=1)return to(k);
  const e=ease.inOut(u),edge=mix(1330,-260,e),curl=40+Math.sin(u*Math.PI)*190,c=k.ctx;
  to(k);
  c.save();c.beginPath();c.moveTo(-10,-10);c.lineTo(edge+90,-10);c.lineTo(edge-40,730);c.lineTo(-10,730);c.closePath();c.clip();from(k);c.restore();
  k.poly([[edge+90,-10],[edge+90+curl,-10],[edge-40+curl*1.6,730],[edge-40,730]],k.lin(edge,0,edge+curl*1.3,0,'#a98c58','#fff6da','#d8c08a'),{stroke:'#6a3a14',width:3});
  k.poly([[edge+90+curl,-10],[edge+150+curl,-10],[edge+20+curl*1.6,730],[edge-40+curl*1.6,730]],'#00000030');
}
