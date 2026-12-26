// Art for SOFA SO GOOD: a motorised three-seater and the road furniture around it.
import {TAU,clamp,mix,rnd} from '../cine.mjs';
const INK='#3a1c10';
const O={stroke:INK,width:4};

/** A spoked road wheel centred on x,y. spin in radians. */
export function wheel(k,x,y,r,spin=0){k.layer({x,y},()=>{k.circle(0,0,r,'#2b201c',O);k.circle(0,0,r*.66,'#efe2c4',{stroke:INK,width:3});k.circle(0,0,r*.5,'#c9b48a');for(let i=0;i<5;i++){const a=spin+i*TAU/5;k.line([[0,0],[Math.cos(a)*r*.6,Math.sin(a)*r*.6]],INK,r*.11)}k.circle(0,0,r*.2,'#e8682f',{stroke:INK,width:3})})}

/** A chrome outboard engine with air filter and two pipes; origin at its mounting point, about 130 x 190. rumble 0..1 shakes it. */
export function engine(k,x,y,s=1,{rumble=0,flip=false}={}){k.layer({x:x+Math.sin(k.t*83)*3*rumble,y:y+Math.cos(k.t*97)*3*rumble,sx:flip?-s:s,sy:s},()=>{
  for(const dy of [-30,8]){k.line([[0,dy],[70,dy],[96,dy-70]],INK,24);k.line([[0,dy],[70,dy],[96,dy-70]],'#d8dde0',16)}
  k.rr(-14,-96,86,128,14,k.lin(-14,0,72,0,'#f4f6f7','#8d979d','#dfe4e7'),O);
  for(let i=0;i<5;i++)k.rect(-6,-70+i*19,70,8,'#4a4f55');
  k.ellipse(30,-110,54,22,'#e8682f',O);k.ellipse(30,-122,42,14,'#f2b23a',O);k.circle(30,-128,8,'#d8dde0',{stroke:INK,width:3});
  k.circle(62,18,22,'#5a4a42',O);k.circle(62,18,9,'#d8dde0')})}

/** Matthew's and Kyle's mustard corduroy sofa. (x,y) is the floor under it, about 640 x 300 at scale 1.
 *  riders(k) is drawn between the backrest and the seat, in sofa coordinates (seat top at y -150).
 *  wheels false = a parlour sofa; motor = draw the engine; bed 0..1 unfolds the mattress into wings. */
export function sofa(k,x,y,{scale=1,riders,spin=0,rumble=0,motor=true,wheels=true,bed=0,rot=0,flip=false}={}){
  const jig=Math.abs(Math.sin(k.t*19))*5*rumble;
  k.layer({x,y:y-jig*scale,scale,rot,sx:flip?-1:1},()=>{
    if(bed>0){for(const d of [-1,1]){const flap=Math.sin(k.t*6+d)*22*bed;k.layer({x:d*290,y:-130,rot:d*(-8)+flap*d*.3},()=>{const w=d*360*bed;
      k.poly([[0,-28],[w,-78+flap],[w,-6+flap],[0,42]],'#f4ead2',O);for(let i=1;i<5;i++){const px=w*i/5;k.line([[px,-28-50*i/5+flap*i/5],[px,42-48*i/5+flap*i/5]],'#c7553a',8)}})}}
    // backrest
    k.rr(-290,-330,580,230,[70,70,10,10],k.lin(0,-330,0,-100,'#e8a63a','#b86a1e'),O);
    for(let i=-270;i<280;i+=22)k.line([[i,-312],[i,-150]],'#8a4a1038',5);
    k.rr(-262,-300,120,64,20,'#f6e3bc',{stroke:'#8a4a10',width:3});for(let i=0;i<4;i++)k.rect(-262,-290+i*14,120,6,i%2?'#c7553a':'#6d7a32',{alpha:.7});
    if(riders)k.layer({clip:[-700,-900,1400,775]},()=>riders(k));
    // seat, front and arms
    k.rr(-300,-156,600,54,22,k.lin(0,-156,0,-102,'#f2bc55','#d8912e'),O);k.line([[0,-152],[0,-106]],INK,3);
    k.rr(-312,-108,624,62,14,k.lin(0,-108,0,-46,'#c8782a','#9c5418'),O);
    for(let i=-290;i<300;i+=22)k.line([[i,-100],[i,-54]],'#5a2a0838',5);
    k.rect(-312,-78,624,11,'#e8682f');k.rect(-312,-66,624,8,'#f2d27a');
    for(const d of [-1,1]){k.rr(d*346-48,-214,96,168,[40,40,12,12],k.lin(d*346-48,0,d*346+48,0,'#e8a63a','#a85e1c'),O);k.rr(d*346-56,-224,112,44,22,'#f2bc55',O)}
    if(wheels){wheel(k,-258,-36,38,spin);wheel(k,258,-36,38,spin)}else for(const d of [-1,1])k.rr(d*290-14,-48,28,48,4,'#5a3018',O);
    if(motor){engine(k,-384,-112,.92,{rumble,flip:true});k.rr(-58,-52,116,34,5,'#f6e3bc',{stroke:INK,width:3});k.text('SOFA 1',0,-27,{size:24,font:'Bitter',weight:900,fill:INK,quiet:true})}
  })}

/** A roadside billboard on two posts; (x,y) is the ground. */
export function billboard(k,x,y,rows,{s=1,w=420,fill='#f6e3bc'}={}){k.layer({x,y,scale:s},()=>{const h=80+rows.length*56;
  for(const d of [-1,1])k.rect(d*w*.33-10,-130,20,130,'#6a4020',O);k.rr(-w/2,-130-h,w,h,12,fill,O);k.rr(-w/2+12,-130-h+12,w-24,h-24,8,null,{stroke:'#e8682f',width:7});
  rows.forEach((r,i)=>k.text(r,0,-130-h+78+i*56,{size:i?38:46,font:'Bitter',weight:900,fill:i?'#c7553a':INK,max:w-60}))})}

/** A saguaro cactus, ground at (x,y). */
export function cactus(k,x,y,s=1){k.layer({x,y,scale:s},()=>{const c='#5f7a3a';for(const [p,w] of [[[[0,0],[0,-190]],46],[[[0,-70],[-52,-70],[-52,-130]],30],[[[0,-100],[50,-100],[50,-164]],30]]){k.line(p,INK,w+7);k.line(p,c,w)}})}

/** Title lettering with a four-colour seventies drop stack. */
export function groovy(k,text,x,y,{size=150,fill='#fff1cf',rot=-4,scale=1}={}){k.layer({x,y,rot,scale},()=>{const s={size,font:'Bitter',weight:900,italic:true};['#4a1f14','#b23a22','#e8682f','#f2b23a'].forEach((c,i)=>k.text(text,(4-i)*7,(4-i)*8,{...s,fill:c,stroke:c,width:14,quiet:true}));k.text(text,0,0,{...s,fill,stroke:INK,width:5})})}

/** A stovetop kettle that rattles and steams; (x,y) is its base. */
export function kettle(k,x,y,s=1){k.layer({x,y,scale:s},()=>{const j=Math.sin(k.t*40)*3;k.layer({rot:j},()=>{k.rr(-60,-100,120,100,[50,50,12,12],'#c7553a',O);k.poly([[55,-70],[112,-108],[118,-94],[60,-40]],'#c7553a',O);k.arc(0,-100,44,-80,80,{stroke:INK,width:12});k.circle(0,-106,10,'#2b201c')});
  for(let i=0;i<6;i++){const u=(k.t*.9+i/6)%1;k.circle(118+u*70,-108-u*110,10+u*28,'#ffffff',{alpha:.7*(1-u)})}})}
