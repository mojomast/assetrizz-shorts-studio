// Art for GHOST TACOS: the truck, the taco, the salsa and the manners of the dead. Pure functions of k.t.
import {asset,place} from '../../assets/index.mjs';

// Permanent disclosure, top right (the station bug owns the top left).
export function disclosure(k){k.rr(1010,14,254,30,5,'#000000c0');k.text('FICTION · SYNTHETIC',1137,35,{size:17,weight:800,fill:'#ffffff',quiet:true,max:232})}

// Side view of a taco truck, origin at the road under its middle; serve(k) paints what stands in the hatch.
export function truck(k,x,y,scale=1,{sign='MIDNIGHT TACOS',lit=true,serve,rattle=0}={}){
  k.layer({x:x+Math.sin(k.t*47)*rattle,y,scale,rot:Math.sin(k.t*31)*rattle*.08},()=>{
    k.ellipse(0,0,470,22,'#00000066');
    k.rr(-440,-420,700,365,34,'#1fa39a',{stroke:'#0b2e33',width:7});
    k.rr(250,-330,190,275,[20,90,20,20],'#e8543f',{stroke:'#0b2e33',width:7});
    k.rr(285,-300,110,100,[10,60,6,6],'#bfe6f5',{stroke:'#0b2e33',width:5});
    k.rect(-436,-150,692,30,'#ffd23f');
    k.layer({clip:[-330,-330,450,170,12]},()=>{k.rect(-330,-330,450,170,lit?'#ffd98a':'#27333d');serve?.(k)});
    k.rr(-330,-330,450,170,12,null,{stroke:'#0b2e33',width:8});
    k.rr(-350,-168,490,24,8,'#8b5a32',{stroke:'#0b2e33',width:5});
    for(let i=0;i<9;i++)k.poly([[-350+i*55,-356],[-295+i*55,-356],[-305+i*55,-322],[-340+i*55,-322]],i%2?'#f4ecd8':'#e8543f',{stroke:'#0b2e33',width:3});
    k.rr(-340,-490,470,82,14,'#14202b',{stroke:'#ffd23f',width:5});
    k.text(sign,-105,-434,{size:46,font:'Anton',weight:400,fill:lit?'#ffe9a8':'#8a8f9c',max:440});
    for(const wx of [-300,300]){k.circle(wx,-48,62,'#14171c');k.circle(wx,-48,28,'#c9d3d8');k.circle(wx,-48,9,'#14171c')}
  });
}

// The inside of the truck behind the cooks: tiled wall, hatch onto the night, shelf of jars.
export function galley(k,{glow=0}={}){
  k.bg(k.lin(0,0,0,720,'#27605c','#123033'));
  for(let x=0;x<1280;x+=80)k.rect(x,0,3,520,'#ffffff12');
  for(let y=40;y<520;y+=60)k.rect(0,y,1280,3,'#ffffff12');
  k.layer({clip:[390,80,500,270,24]},()=>{k.layer({x:390,y:80,sx:500/1280,sy:270/720},()=>place(k,'set.night-bus-stop',640,720))});
  k.rr(390,80,500,270,24,null,{stroke:'#c9d3d8',width:14});
  for(const x of [60,990]){k.rect(x,190,230,14,'#8b5a32');[0,1,2].forEach(i=>place(k,'prop.ingredient-jar',x+40+i*75,190,{scale:.55,rows:[['CHILE','LIME','SALT'][i]]}))}
  place(k,'prop.pendant-lamp',250,150,{scale:.8});place(k,'prop.pendant-lamp',1030,150,{scale:.8});
  if(glow)k.bg(k.rad(640,520,720,`rgba(130,255,150,${.4*glow})`,'rgba(130,255,150,0)'));
}

// The steel counter, drawn in front of whoever is cooking.
export function counter(k,y=540){
  k.rect(0,y,1280,720-y,k.lin(0,y,0,720,'#b9c4c9','#59666e'));k.rect(0,y,1280,14,'#eef2f4');
  for(let x=90;x<1280;x+=220)k.rect(x,y+40,130,8,'#ffffff55');
}

// A loaded taco, origin at the middle of its base. neat:0 is a catastrophe.
export function taco(k,x,y,scale=1,{neat=1,sprig=false}={}){
  k.layer({x,y,scale},()=>{
    for(let i=0;i<22;i++){const u=k.rnd(i,4),spill=(1-neat)*(k.rnd(i,5)-.5)*220;
      k.circle(-80+u*160+spill,-52-k.rnd(i,6)*34+(1-neat)*k.rnd(i,7)*55,10+k.rnd(i,8)*9,['#6fbf4a','#e8543f','#8a4b2a','#ffe27a'][i%4],{stroke:'#3a2012',width:2})}
    k.ctx.beginPath();k.ctx.moveTo(-112,-52);k.ctx.bezierCurveTo(-100,34,100,34,112,-52);k.ctx.bezierCurveTo(60,-20,-60,-20,-112,-52);k.ctx.closePath();
    k.ink('#f2b84b',{stroke:'#7a4a14',width:5});
    for(let i=0;i<9;i++)k.circle(-64+i*16,-8+(i%3)*7,2.6,'#b9781f');
    if(sprig){k.line([[6,-78],[18,-128]],'#3c7a2c',5);for(const [dx,dy] of [[8,-130],[30,-126],[19,-145]])k.ellipse(dx,dy,13,9,'#6fbf4a',{stroke:'#2c5a20',width:2})}
  });
}

// A plate with a taco on it.
export function plated(k,x,y,scale=1,opts={}){k.layer({x,y,scale},()=>{place(k,'prop.dinner-plate',0,40,{scale:.8});taco(k,0,18,1,opts)})}

// The forbidden salsa jar, origin at its base; glow 0..1 wakes it, lid 0..1 pops off.
export function salsa(k,x,y,scale=1,{glow=0,lid=0,label=true}={}){
  k.layer({x:x+Math.sin(k.t*43)*glow*4,y,scale},()=>{
    if(glow)k.circle(0,-90,230,k.rad(0,-90,230,`rgba(150,255,160,${.75*glow})`,'rgba(150,255,160,0)'));
    k.rr(-78,-180,156,180,28,'#c9362b',{stroke:'#3a0f14',width:6});
    for(let i=0;i<14;i++){const u=(k.t*(.2+k.rnd(i,1)*.4)+k.rnd(i,2))%1;k.circle(-55+k.rnd(i,3)*110,-15-u*145,4+k.rnd(i,4)*5,glow>.3?'#b6ff9a':'#ff8a5a',{alpha:.8})}
    k.rr(-58,-205-lid*190,116,34,8,'#c9d3d8',{stroke:'#3a0f14',width:5});
    if(label){k.rr(-64,-128,128,70,8,'#f4e4bc',{stroke:'#3a0f14',width:4});k.text('SALSA',0,-95,{size:30,font:'Anton',weight:400,fill:'#8e2b26',quiet:true});k.text('est. 1887',0,-70,{size:19,font:'Lora',italic:true,fill:'#3a2012',small:true})}
  });
}

// Draw a studio actor as a floating, translucent, faintly glowing gentleperson; hat adds a top hat.
export function ghost(k,id,x,y,scale,{alpha=.8,hat=false,color='#a8fff0',...o}={}){
  if(alpha<=0)return;
  const bob=Math.sin(k.t*1.7+x*.01)*12*Math.min(2,scale);
  const body=()=>{k.actor(id,x,y+bob,scale,{...o,shadow:false});if(hat)place(k,'creature.top-hat',x,y+bob,{scale})};
  k.plate(body,{silhouette:color,blur:16,alpha:alpha*.75});
  k.plate(body,{alpha});
  k.plate(body,{silhouette:color,alpha:alpha*.22});
}

// A judge's scorecard on a stick, popping in at `at`.
export function scorecard(k,x,y,score,at){
  const u=k.p(at,at+.35,'back');if(k.t<at)return;
  k.layer({x,y,scale:u,rot:Math.sin(k.t*2+x)*3},()=>{k.rect(-7,40,14,90,'#8b5a32');k.rr(-70,-70,140,120,14,'#f4ecd8',{stroke:'#3a2012',width:6});k.text(score,0,18,{size:76,font:'Cardo',fill:'#8e2b26',small:true,max:122})});
}

// Green vapour pouring out of something.
export const vapour=(k,x,y,start,opts={})=>asset('shot.smoke-plume').run(k,{start,x,y,color:'#7dffb0',rise:620,spread:260,alpha:.5,...opts});
