// Art for PARALLEL PARK '99: 1990s Olympic sports-broadcast props, vehicles and overlays.
import {TAU,clamp,mix,rnd,ease} from '../cine.mjs';

export const NAVY='#0d1e38';
export const NAVY2='#163058';
export const GOLD='#f5c43d';
export const LIME='#5aff8c';
export const CRIMSON='#e63946';
export const WHITE='#f7f9fc';
export const INK='#101828';
const O={stroke:INK,width:4};

/** A spoked 1990s alloy wheel centred at x,y; spin in radians. */
export function wheel(k,x,y,r,spin=0){
  k.layer({x,y},()=>{
    k.circle(0,0,r,'#1e232c',O);
    k.circle(0,0,r*.64,'#d8dee8',{stroke:INK,width:3});
    k.circle(0,0,r*.48,'#9ea9b8');
    for(let i=0;i<5;i++){
      const a=spin+i*TAU/5;
      k.line([[0,0],[Math.cos(a)*r*.58,Math.sin(a)*r*.58]],'#eef3f8',r*.13);
    }
    k.circle(0,0,r*.18,GOLD,{stroke:INK,width:2.5});
  });
}

/** Compact boxy 1990s hatchback in side view; ground at (x,y), ~420x195 at scale 1. */
export function hatchbackSide(k,x,y,{
  scale=1,color='#d63638',roof='#f7f9fc',stripe=GOLD,number='99',
  spin=0,rumble=0,reverse=false,headlights=false,flip=false,driver,rot=0
}={}){
  const jig=rumble?Math.abs(Math.sin(k.t*28))*3.2*rumble:0;
  k.layer({x,y:y-jig*scale,scale,rot,sx:flip?-1:1},()=>{
    // ground shadow
    k.ellipse(0,-6,204,18,'#090e18',{alpha:.42});
    // upper cabin greenhouse
    k.poly([[-154,-98],[-128,-178],[72,-178],[118,-98]],color,O);
    // contrasting roof cap
    k.poly([[-132,-178],[76,-178],[84,-164],[-138,-164]],roof,O);
    // interior backing + optional driver silhouette
    k.poly([[-140,-102],[-118,-164],[64,-164],[102,-102]],'#1c2940');
    if(driver)k.layer({clip:c=>{c.moveTo(-136,-102);c.lineTo(-116,-162);c.lineTo(62,-162);c.lineTo(98,-102);c.closePath()}},()=>driver(k));
    // window glazing tint & pillars
    k.poly([[-140,-102],[-118,-164],[64,-164],[102,-102]],'#8cc6f2',{alpha:.22});
    k.line([[-24,-166],[-24,-100]],INK,8);
    k.line([[-108,-164],[-122,-100]],INK,6);
    k.line([[64,-164],[102,-102]],INK,5);
    // side mirror
    k.rr(90,-116,24,18,5,color,{stroke:INK,width:3});
    // boxy lower body
    k.rr(-196,-104,394,68,[10,16,10,10],k.lin(0,-104,0,-36,color,'#9e2024'),O);
    // championship racing stripe
    if(stripe){
      k.rect(-192,-76,386,12,stripe);
      k.rect(-192,-63,386,4,NAVY);
    }
    // bumpers
    k.rr(-206,-62,30,28,6,'#262c36',O);
    k.rr(176,-62,32,28,6,'#262c36',O);
    // door seam & handle
    k.line([[-24,-102],[-24,-40]],INK,3);
    k.rr(8,-90,22,7,3,'#262c36');
    // racing number decal (tiny scenery)
    if(number){
      k.rr(-16,-78,54,32,5,WHITE,{stroke:INK,width:2.5});
      k.text(number,11,-54,{size:22,font:'Liberation Sans Narrow',weight:700,fill:NAVY,small:true,quiet:true});
    }
    // rear tail + reverse lamp
    k.rr(-198,-96,16,28,4,CRIMSON,{stroke:INK,width:2.5});
    k.rr(-198,-72,14,14,3,reverse?'#ffffff':'#a8b2c0',{stroke:INK,width:2});
    if(reverse){
      k.poly([[-198,-66],[-310,-104],[-310,-28]],k.lin(-198,-66,-310,-66,'#ffffffbb','#ffffff00'));
    }
    // front headlight
    k.rr(184,-96,16,26,4,'#fff4cc',{stroke:INK,width:2.5});
    if(headlights){
      k.poly([[200,-84],[360,-130],[360,-30]],k.lin(200,-84,360,-84,'#fff4ccaa','#fff4cc00'));
    }
    // wheel arches + wheels
    k.circle(-124,-38,44,'#12161e');
    k.circle(122,-38,44,'#12161e');
    wheel(k,-124,-38,37,spin);
    wheel(k,122,-38,37,spin);
  });
}

/** Compact boxy 1990s hatchback in overhead top-down view centred at (x,y). */
export function hatchbackTop(k,x,y,{
  scale=1,rot=0,color='#d63638',roof='#f7f9fc',stripe=GOLD,number='99',
  wheelAngle=0,reverse=false,headlights=false
}={}){
  k.layer({x,y,scale,rot},()=>{
    // drop shadow
    k.rr(-118,-56,238,118,22,'#070b12',{alpha:.38});
    // four tires (front tires turn by wheelAngle)
    for(const [wx,wy,ang] of [[-78,-58,0],[-78,58,0],[74,-58,wheelAngle],[74,58,wheelAngle]]){
      k.layer({x:wx,y:wy,rot:ang},()=>k.rr(-20,-10,40,20,5,'#191e26',{stroke:INK,width:2.5}));
    }
    // main chassis
    k.rr(-120,-56,240,112,18,color,O);
    // hood lines
    k.line([[58,-44],[110,-40]],INK,2.5);
    k.line([[58,44],[110,40]],INK,2.5);
    // front & rear windshields
    k.poly([[32,-44],[68,-38],[68,38],[32,44]],'#263954',{stroke:INK,width:3});
    k.poly([[-104,-40],[-74,-44],[-74,44],[-104,40]],'#263954',{stroke:INK,width:3});
    // roof panel
    k.rr(-74,-44,106,88,10,roof,{stroke:INK,width:3});
    if(stripe){
      k.rect(-116,-8,232,16,stripe);
      k.rect(-74,-8,106,16,NAVY,{alpha:.18});
    }
    // side mirrors
    k.rr(48,-66,14,14,4,color,{stroke:INK,width:2.5});
    k.rr(48,52,14,14,4,color,{stroke:INK,width:2.5});
    // roof race number
    if(number){
      k.rr(-44,-24,48,48,8,WHITE,{stroke:INK,width:2.5});
      k.text(number,-20,10,{size:28,font:'Liberation Sans Narrow',weight:700,fill:NAVY,small:true,quiet:true});
    }
    // reverse lamps + glow
    if(reverse){
      k.rect(-122,-42,8,18,'#ffffff');
      k.rect(-122,24,8,18,'#ffffff');
      k.poly([[-122,-40],[-215,-76],[-215,76],[-122,40]],k.lin(-122,0,-215,0,'#ffffffaa','#ffffff00'));
    }else{
      k.rect(-122,-42,8,18,CRIMSON);
      k.rect(-122,24,8,18,CRIMSON);
    }
    // headlights
    k.rect(114,-42,8,18,'#fff4cc');
    k.rect(114,24,8,18,'#fff4cc');
    if(headlights){
      k.poly([[122,-40],[230,-80],[230,80],[122,40]],k.lin(122,0,230,0,'#fff4cc99','#fff4cc00'));
    }
  });
}

/** An orange-and-white striped traffic cone with ground at (x,y); tilt in degrees. */
export function trafficCone(k,x,y,{scale=1,tilt=0}={}){
  k.layer({x,y,scale,rot:tilt},()=>{
    k.ellipse(0,2,30,9,'#090e18',{alpha:.38});
    k.rr(-28,-12,56,14,4,'#d94e1f',{stroke:INK,width:3});
    k.poly([[-20,-10],[20,-10],[7,-82],[-7,-82]],'#ff6a26',{stroke:INK,width:3});
    k.poly([[-15,-34],[15,-34],[12,-50],[-12,-50]],WHITE,{stroke:INK,width:2});
    k.poly([[-10,-62],[10,-62],[8,-72],[-8,-72]],WHITE,{stroke:INK,width:2});
  });
}

/** Suburban curb street backdrop with distant Olympic stadium floodlights, grandstands, hedge and Space #4B. */
export function stadiumCurb(k,{dusk=0,fireLane=false}={}){
  // sky
  k.rect(-200,-120,1680,500,k.lin(0,-80,0,380,dusk?'#12203f':'#1f487e',dusk?'#563458':'#689fd4',dusk?'#d47a56':'#cde2f5'));
  // distant Olympic grandstands & cheering crowd dots
  k.poly([[-120,350],[80,200],[1200,200],[1400,350]],'#1a2d4c');
  k.rect(80,200,1120,16,GOLD);
  for(let r=0;r<4;r++){
    k.line([[50-r*20,234+r*26],[1230+r*20,234+r*26]],'#29446e',3);
    for(let i=0;i<44;i++){
      const px=70+i*26+(r%2)*10,py=228+r*26;
      k.circle(px,py,5,['#f5c43d','#e63946','#5aff8c','#f7f9fc','#7ec8ff'][Math.floor(rnd(i+r*50,3)*5)],{alpha:.72});
    }
  }
  // stadium floodlight towers
  for(const tx of [185,1095]){
    k.line([[tx,350],[tx,78]],'#2b3d59',12);
    k.line([[tx-14,350],[tx-6,78]],'#3f577d',5);
    k.rr(tx-48,48,96,42,6,NAVY,{stroke:GOLD,width:3});
    for(let i=0;i<4;i++)k.circle(tx-30+i*20,69,7,'#fff9dc');
    k.poly([[tx-42,90],[tx+42,90],[tx+180,380],[tx-180,380]],k.lin(tx,90,tx,380,'#fff9dc38','#fff9dc00'));
  }
  // suburban trees & trimmed hedge behind curb
  for(let i=0;i<11;i++){
    k.circle(60+i*122,340+rnd(i,2)*18,52+rnd(i,4)*18,dusk?'#224136':'#2f6b47',{stroke:INK,width:3});
  }
  k.rect(-120,355,1520,55,dusk?'#1d382e':'#28593b',{stroke:INK,width:3});
  // white picket fence
  k.rect(-120,378,1520,10,'#eef2f7');
  k.rect(-120,404,1520,10,'#eef2f7');
  for(let x=-80;x<1360;x+=36){
    k.poly([[x,420],[x,368],[x+10,356],[x+20,368],[x+20,420]],'#f4f7fb',{stroke:'#9aa6b5',width:1.5});
  }
  // concrete sidewalk
  k.rect(-120,420,1520,84,k.lin(0,420,0,504,'#d8dde4','#bac2cc'));
  for(let x=-60;x<1380;x+=140)k.line([[x,420],[x-26,504]],'#949ea8',2.5);
  // curb face (red if fire lane)
  k.rect(-120,498,1520,26,fireLane?CRIMSON:'#9ba4b0',{stroke:INK,width:3});
  if(fireLane){
    k.text('NO PARKING — FIRE LANE',640,517,{size:16,font:'Liberation Sans Narrow',weight:700,fill:WHITE,tracking:2,small:true,quiet:true});
  }
  // asphalt road
  k.rect(-120,524,1520,260,k.lin(0,524,0,740,'#39404c','#252a33'));
  // subtle asphalt grain stripes
  for(let i=0;i<14;i++)k.rect(i*110-40,596,62,6,'#f5c43d',{alpha:.22});
  // Space #4B chalk lines on street
  k.line([[370,524],[318,710]],WHITE,7);
  k.line([[910,524],[962,710]],WHITE,7);
  k.text('SPACE #4B',640,680,{size:28,font:'Liberation Sans Narrow',weight:700,fill:WHITE,alpha:.45,small:true,quiet:true});
}

/** 1990s broadcast scorebug anchored top-right with event label, live/replay badge, attempt, and clock. */
export function scorebug(k,{
  heat='FINAL HEAT — SPACE #4B',clock='00:00',attempt='ATT 1',badge='LIVE',badgeColor=CRIMSON
}={}){
  k.layer({x:912,y:18},()=>{
    // gold outer trim & navy main plate
    k.rr(0,0,342,84,8,NAVY,{stroke:GOLD,width:3.5});
    // top header bar
    k.rr(3,3,336,30,[6,6,0,0],NAVY2);
    k.text(heat,171,24,{size:19,font:'Liberation Sans Narrow',weight:700,fill:GOLD,tracking:1,max:320,small:true,quiet:true});
    // bottom status row: badge + attempt + clock
    k.rr(10,41,84,32,5,badgeColor);
    k.text(badge,52,64,{size:19,font:'Liberation Sans Narrow',weight:700,fill:WHITE,small:true,quiet:true});
    k.rr(104,41,106,32,5,'#1d3a66');
    k.text(attempt,157,64,{size:19,font:'Liberation Sans Narrow',weight:700,fill:LIME,small:true,quiet:true});
    k.rr(220,41,112,32,5,'#091426');
    k.text(clock,276,64,{size:20,font:'DejaVu Sans Mono',weight:700,fill:WHITE,small:true,quiet:true});
  });
}

/** Animated telestrator chalk circle in broadcast lime with optional callout label. */
export function telestratorCircle(k,x,y,r,u=1,{color=LIME,label}={}){
  const q=clamp(u);
  if(q<=.01)return;
  k.layer({x,y},()=>{
    k.arc(0,0,r,0,360*q,{stroke:'#091426',width:12,alpha:.55});
    k.arc(0,0,r,0,360*q,{stroke:color,width:6});
    if(q>.6&&label){
      const a=clamp((q-.6)/.4);
      k.rr(-110,-r-50,220,38,6,NAVY,{stroke:color,width:3,alpha:a});
      k.text(label,0,-r-23,{size:22,font:'Liberation Sans Narrow',weight:700,fill:color,alpha:a,max:204});
    }
  });
}

/** Animated telestrator chalk polyline arrow in broadcast lime. */
export function telestratorArrow(k,pts,u=1,{color=LIME,width=7,dash=[16,10]}={}){
  const q=clamp(u);
  if(q<=.01||pts.length<2)return;
  const end=k.trace(pts,q,color,width,{dash});
  // compute tangent of the arc-length segment containing the traced tip
  const lens=pts.slice(1).map(([x,y],i)=>Math.hypot(x-pts[i][0],y-pts[i][1]));
  let left=lens.reduce((a,b)=>a+b,0)*q,seg=lens.length-1;
  for(let i=0;i<lens.length;i++){
    if(left<=lens[i]||i===lens.length-1){seg=i;break;}
    left-=lens[i];
  }
  const ang=Math.atan2(pts[seg+1][1]-pts[seg][1],pts[seg+1][0]-pts[seg][0])*180/Math.PI;
  if(q>.08){
    k.layer({x:end[0],y:end[1],rot:ang},()=>{
      k.poly([[14,0],[-14,-13],[-8,0],[-14,13]],color,{stroke:NAVY,width:2.5});
    });
  }
}

/** Deadpan Olympic judge's scorecard showing a bold score like "10.0". */
export function scorecard(k,x,y,score='10.0',{scale=1,rot=0}={}){
  k.layer({x,y,scale,rot},()=>{
    // handle stick
    k.rect(-10,80,20,130,'#c99c2c',O);
    // card body
    k.rr(-126,-110,252,204,14,WHITE,{stroke:GOLD,width:10});
    k.rr(-126,-110,252,204,14,null,{stroke:INK,width:4});
    k.rr(-114,-98,228,44,6,NAVY);
    k.text('OFFICIAL SCORE',0,-68,{size:22,font:'Liberation Sans Narrow',weight:700,fill:GOLD,tracking:2,small:true,quiet:true});
    k.text(score,0,58,{size:122,font:'Liberation Sans Narrow',weight:700,fill:NAVY,stroke:GOLD,width:4});
  });
}

/** Overhead glowing Olympic laser-caliper measuring gap from x1 to x2 at y. */
export function laserCaliper(k,x1,x2,y,u=1,label='1.42 METRES'){
  const q=clamp(u);
  if(q<=.01)return;
  const cx=mix(x1,x2,q);
  // glowing laser beam
  k.line([[x1,y],[cx,y]],LIME,14,{alpha:.28});
  k.line([[x1,y],[cx,y]],GOLD,6);
  k.line([[x1,y],[cx,y]],WHITE,2);
  // end caliper ticks
  k.line([[x1,y-36],[x1,y+36]],GOLD,5);
  k.line([[cx,y-36],[cx,y+36]],LIME,5);
  // subtle tick marks along beam
  const span=cx-x1;
  for(let d=30;d<span-12;d+=30)k.line([[x1+d,y-10],[x1+d,y+10]],GOLD,2.5);
  // measurement badge (mark intermediate rolling values quiet so --check evaluates final locked reading)
  const mx=(x1+x2)/2;
  const a=clamp((q-.35)/.4);
  if(a>.02){
    k.layer({x:mx,y:y-66,alpha:a,scale:ease.back(a)},()=>{
      k.rr(-150,-32,300,64,10,NAVY,{stroke:GOLD,width:4});
      k.text(label,0,12,{size:36,font:'Liberation Sans Narrow',weight:700,fill:LIME,tracking:2,quiet:q<.99});
    });
  }
}

/** Curbside Olympic medal podium (1st place) with ground at (x,y). */
export function podium(k,x,y,{scale=1}={}){
  k.layer({x,y,scale},()=>{
    // 2nd & 3rd side blocks
    k.rr(-230,-90,140,90,[8,8,0,0],NAVY2,O);
    k.text('2',-160,-30,{size:44,font:'Liberation Sans Narrow',weight:700,fill:WHITE,small:true,quiet:true});
    k.rr(90,-70,140,70,[8,8,0,0],NAVY2,O);
    k.text('3',160,-20,{size:44,font:'Liberation Sans Narrow',weight:700,fill:WHITE,small:true,quiet:true});
    // 1st place centre block
    k.rr(-96,-140,192,140,[10,10,0,0],NAVY,{stroke:GOLD,width:5});
    k.rect(-92,-136,184,18,GOLD);
    k.circle(0,-66,34,GOLD,{stroke:INK,width:3});
    k.text('1',0,-50,{size:48,font:'Liberation Sans Narrow',weight:700,fill:NAVY,small:true,quiet:true});
  });
}

/** Gleaming Olympic gold medal on a navy-and-red ribbon centred at (x,y). */
export function goldMedal(k,x,y,{scale=1}={}){
  k.layer({x,y,scale},()=>{
    k.poly([[-18,-56],[-4,-56],[2,0],[-12,0]],CRIMSON,{stroke:INK,width:2});
    k.poly([[18,-56],[4,-56],[-2,0],[12,0]],NAVY,{stroke:INK,width:2});
    k.circle(0,12,22,GOLD,{stroke:INK,width:3});
    k.circle(0,12,15,'#ffe17d');
    k.star(0,12,10,NAVY,{points:5});
  });
}

/** Fluttering yellow municipal parking ticket centred at (x,y). */
export function parkingTicket(k,x,y,{scale=1,rot=0}={}){
  k.layer({x,y,scale,rot},()=>{
    k.rr(-56,-76,112,152,6,'#ffe259',O);
    k.rect(-56,-76,112,30,CRIMSON,{stroke:INK,width:3});
    k.text('CITATION',0,-54,{size:17,font:'Liberation Sans Narrow',weight:700,fill:WHITE,small:true,quiet:true});
    k.text('PARKING',0,-22,{size:18,font:'Liberation Sans Narrow',weight:700,fill:NAVY,small:true,quiet:true});
    k.text('TICKET',0,0,{size:20,font:'Liberation Sans Narrow',weight:700,fill:NAVY,small:true,quiet:true});
    k.line([[-40,14],[40,14]],INK,2.5);
    k.text('$85 FINE',0,46,{size:24,font:'Liberation Sans Narrow',weight:700,fill:CRIMSON,small:true,quiet:true});
    k.rect(-38,56,76,7,INK,{alpha:.35});
  });
}

/** Red suburban fire hydrant with ground at (x,y). */
export function fireHydrant(k,x,y,{scale=1}={}){
  k.layer({x,y,scale},()=>{
    k.ellipse(0,2,32,9,'#090e18',{alpha:.38});
    k.rr(-26,-16,52,16,4,'#a81e28',O);
    k.rr(-20,-78,40,64,6,CRIMSON,O);
    k.rr(-30,-68,60,16,5,'#b8242f',O);
    k.circle(-30,-60,9,'#d8dee8',{stroke:INK,width:2.5});
    k.circle(30,-60,9,'#d8dee8',{stroke:INK,width:2.5});
    k.arc(0,-78,22,-90,90,{stroke:INK,width:4});
    k.ellipse(0,-78,22,16,'#b8242f',O);
    k.rr(-7,-102,14,14,4,'#d8dee8',{stroke:INK,width:2.5});
  });
}

/** 1990s network sports title lockup for PARALLEL PARK '99 with championship crest. */
export function titleLockup(k,t){
  // deep navy broadcast studio background
  k.rect(-80,-80,1440,880,k.lin(0,0,1280,720,'#081326',NAVY,'#16335e'));
  // subtle tactical grid
  for(let x=0;x<1280;x+=64)k.line([[x,0],[x,720]],'#ffffff',{alpha:.05,width:1.5});
  for(let y=0;y<720;y+=64)k.line([[0,y],[1280,y]],'#ffffff',{alpha:.05,width:1.5});
  // angled 90s sports speed bars slamming in
  const s1=ease.expoOut(clamp(t/.55)),s2=ease.expoOut(clamp((t-.18)/.55));
  k.layer({x:640,y:360,skew:-.22},()=>{
    k.rect(-900-(1-s1)*1400,-240,1800,140,GOLD,{alpha:.95});
    k.rect(-900+(1-s2)*1400,-80,1800,16,LIME);
    k.rect(-900+(1-s2)*1400,150,1800,88,CRIMSON,{alpha:.9});
  });
  // animated telestrator chalk S-curve behind title
  telestratorArrow(k,[[90,540],[260,520],[430,440],[620,420],[840,510],[1080,490]],clamp((t-.3)/1.4),{color:LIME,width:9,dash:[22,14]});
  // flashing championship crest top-centre (gentle pulse <= 1 Hz)
  const crest=ease.back(clamp((t-.35)/.55));
  k.layer({x:640,y:126,scale:crest},()=>{
    const pulse=1+.04*Math.sin(t*5);
    k.circle(0,0,62*pulse,NAVY,{stroke:GOLD,width:6});
    k.circle(0,0,46,NAVY2,{stroke:LIME,width:3});
    // stylized steering wheel inside crest
    k.circle(0,0,26,null,{stroke:GOLD,width:5});
    k.line([[-24,0],[24,0]],GOLD,4);
    k.line([[0,0],[0,24]],GOLD,4);
    k.circle(0,0,7,WHITE);
    for(const d of [-1,1]){
      k.star(d*84,0,15,GOLD,{stroke:INK,width:2.5});
      k.star(d*116,6,11,LIME,{stroke:INK,width:2});
    }
  });
  // main extruded title lockup
  const w1=ease.back(clamp((t-.6)/.48)),w2=ease.back(clamp((t-1.0)/.48));
  k.layer({x:640,y:322,scale:w1},()=>{
    k.text('PARALLEL',8,8,{size:146,font:'Liberation Sans Narrow',weight:700,fill:NAVY,stroke:NAVY,width:14,quiet:true});
    k.text('PARALLEL',0,0,{size:146,font:'Liberation Sans Narrow',weight:700,fill:WHITE,stroke:INK,width:6});
  });
  k.layer({x:640,y:464,scale:w2},()=>{
    k.text("PARK '99",8,8,{size:146,font:'Liberation Sans Narrow',weight:700,fill:NAVY,stroke:NAVY,width:14,quiet:true});
    k.text("PARK '99",0,0,{size:146,font:'Liberation Sans Narrow',weight:700,fill:GOLD,stroke:INK,width:6});
  });
  // subtitle strap
  const subA=clamp((t-1.6)/.45);
  if(subA>.01){
    k.layer({x:640,y:586,alpha:subA},()=>{
      k.rr(-410,-32,820,62,8,NAVY,{stroke:GOLD,width:3.5});
      k.text('WORLD PARALLEL PARKING CHAMPIONSHIPS',0,11,{size:32,font:'Liberation Sans Narrow',weight:700,fill:WHITE,tracking:3});
    });
  }
}
