// Reusable art for ORBITAL HOA: VIOLATION #402 (Suburbia Station Alpha).
import {rnd,TAU,clamp,mix} from '../cine.mjs';

// Twinkling low-Earth-orbit starfield with subtle blue/gold tint.
export function starfield(k,{count=160,seed=17,w=1280,h=720}={}){
  for(let i=0;i<count;i++){
    const sx=rnd(i,seed)*w,sy=rnd(i,seed+1)*h,r=.7+rnd(i,seed+2)*1.9;
    const col=i%7===0?'#ffe7a8':i%5===0?'#b5dcff':'#ffffff';
    const a=.32+.62*Math.abs(Math.sin(k.t*(.45+rnd(i,seed+3))+rnd(i,seed+4)*TAU));
    k.circle(sx,sy,r,col,{alpha:a});
  }
}

// Suburbia Station Alpha: orbital ring habitat with cul-de-sac airlock pods and white picket trim.
export function suburbiaStation(k,x,y,{scale=1,spin=.12,tangerine=true}={}){
  k.layer({x,y,scale},()=>{
    // Solar array wings extending left and right
    const wingCol=tangerine?'#ff7b29':'#d6c8ad';
    for(const dir of [-1,1]){
      k.rr(dir*150-65,-26,130,52,5,dir===1&&tangerine?wingCol:'#d6c8ad',{stroke:'#223042',width:3});
      for(let i=1;i<5;i++)k.line([[dir*150-65+i*26,-26],[dir*150-65+i*26,26]],'#2b3d54',2);
      k.line([[dir*150-65,0],[dir*150+65,0]],'#2b3d54',2);
      k.rect(dir>0?95:-110,-8,18,16,'#8fa3b8',{stroke:'#223042',width:2});
    }
    // Outer rotating cul-de-sac ring
    k.layer({rot:k.t*spin*360},()=>{
      k.circle(0,0,104,null,{stroke:'#cfd8e3',width:24});
      k.circle(0,0,104,null,{stroke:'#4b5f78',width:3});
      // Tiny white picket fence ticks along the ring rim
      for(let i=0;i<24;i++){
        const a=i/24*TAU;
        k.line([[Math.cos(a)*112,Math.sin(a)*112],[Math.cos(a)*122,Math.sin(a)*122]],'#ffffff',3);
      }
      // Four suburban airlock pods around the ring
      for(let i=0;i<4;i++){
        const a=i*TAU/4;
        k.layer({x:Math.cos(a)*104,y:Math.sin(a)*104,rot:a*180/Math.PI+90},()=>{
          k.rr(-22,-18,44,32,6,'#f1ede3',{stroke:'#223042',width:2.5});
          k.poly([[-25,-14],[0,-30],[25,-14]],'#c85a3a',{stroke:'#223042',width:2});
          k.rect(-6,-4,12,14,'#5aa7ff',{stroke:'#223042',width:1.5});
        });
      }
      // Central spokes
      for(let i=0;i<4;i++){
        const a=i*TAU/4;
        k.line([[0,0],[Math.cos(a)*92,Math.sin(a)*92]],'#9fb0c4',6);
      }
    });
    // Central HOA dome hub
    k.circle(0,0,34,'#e8eef5',{stroke:'#223042',width:3});
    k.circle(0,0,16,'#3c8dff',{stroke:'#ffffff',width:2});
    k.text('HOA',0,5,{size:12,font:'Anton',weight:400,fill:'#ffffff',quiet:true,small:true});
  });
}

// Official HOA inspector clipboard with checkmarks and optional red violation stamp.
export function hoaClipboard(k,x,y,{scale=1,rot=-6,code='402-A',item='SOLAR PAINT',stamped=false,stampAt=0}={}){
  k.layer({x,y,scale,rot},()=>{
    k.rr(-92,-124,184,248,14,'#7a4f2b',{stroke:'#2b1a0c',width:4});
    k.rr(-78,-102,156,210,6,'#fbf9f0',{stroke:'#c9c2ad',width:2});
    // Metallic clip at top
    k.rr(-38,-138,76,34,8,'#b8c4d1',{stroke:'#2c3847',width:3});
    k.circle(0,-126,6,'#4d5d70');
    // Header & lines
    k.rect(-68,-90,136,24,'#1e3554');
    k.text(`ORBITAL HOA #${code}`,0,-73,{size:13,font:'Anton',weight:400,fill:'#ffd23f',quiet:true,small:true});
    k.text(item,0,-48,{size:15,font:'Courier 10 Pitch',weight:700,fill:'#1c2533',max:132,quiet:true,small:true});
    for(let i=0;i<5;i++){
      const yy=-22+i*24;
      k.rr(-62,yy-10,14,14,3,'#ffffff',{stroke:'#1e3554',width:2});
      if(i<3)k.line([[-60,yy-3],[-55,yy+2],[-46,yy-9]],'#d93829',3);
      k.line([[-38,yy-2],[60,yy-2]],'#8f98a6',2.5);
    }
    if(stamped){
      const u=stampAt?k.p(stampAt,stampAt+.18,'in'):1;
      if(u>0){
        k.layer({x:0,y:42,rot:-12,scale:mix(2.2,1,u),alpha:u},()=>{
          k.rr(-64,-22,128,44,6,'#ffffffd8',{stroke:'#d92626',width:4});
          k.text('CITED',0,11,{size:28,font:'Anton',weight:400,fill:'#d92626',quiet:true,small:true});
        });
      }
    }
  });
}

// Glowing red laser tape measure between two points with precision millimeter readout.
export function laserTapeMeasure(k,x1,y1,x2,y2,{label='2.0 mm OFF',alpha=1}={}){
  if(alpha<=.01)return;
  const mx=(x1+x2)/2,my=(y1+y2)/2;
  k.layer({alpha},()=>{
    // Outer laser glow + crisp beam
    k.line([[x1,y1],[x2,y2]],'#ff2e4d',{width:10,alpha:.28});
    k.line([[x1,y1],[x2,y2]],'#ff3b5c',3,{dash:[12,6],dashOffset:-k.t*60});
    k.circle(x1,y1,6,'#ff5978',{stroke:'#ffffff',width:2});
    k.circle(x2,y2,7,'#ff2e4d',{stroke:'#ffffff',width:2});
    // Crosshair ticks at target
    k.line([[x2-14,y2],[x2+14,y2]],'#ff5978',2);
    k.line([[x2,y2-14],[x2,y2+14]],'#ff5978',2);
    // Readout pill
    const w=Math.max(150,k.measure(label,{size:20,font:'Courier 10 Pitch',weight:700})+28);
    k.rr(mx-w/2,my-38,w,34,7,'#111824e6',{stroke:'#ff4d6a',width:2.5});
    k.text(label,mx,my-15,{size:20,font:'Courier 10 Pitch',weight:700,fill:'#ff8fa3',quiet:true});
  });
}

// Bright yellow HOA violation citation slip that slams into view at time `at`.
export function citationSlip(k,x,y,{at=0,code='VIOLATION #402-A',reason='UNAPPROVED SOLAR TINT',fine='400 O2 CREDITS',rot=-6,scale=1}={}){
  if(k.t<at)return;
  const u=k.p(at,at+.22,'back');
  k.layer({x,y,rot,scale:scale*mix(2.1,1,clamp(u)),alpha:clamp(u*2)},()=>{
    k.rr(-190,-105,380,210,10,'#ffe55c',{stroke:'#1b2230',width:5,shadow:[4,6,10,'#00000066']});
    k.rect(-190,-105,380,44,'#1b2230');
    k.text(code,0,-75,{size:26,font:'Anton',weight:400,fill:'#ffe55c',quiet:true});
    k.text(reason,0,-20,{size:22,font:'Courier 10 Pitch',weight:700,fill:'#1b2230',max:350,quiet:true});
    k.line([[-160,6],[160,6]],'#1b2230',2,{dash:[8,6]});
    k.text(`FINE: ${fine}`,0,44,{size:24,font:'Anton',weight:400,fill:'#c91f1f',quiet:true});
    k.text('SUBURBIA STATION ALPHA · HOA',0,82,{size:15,font:'Courier 10 Pitch',weight:700,fill:'#3b4252',quiet:true,small:true});
  });
}

// Rogue zero-gravity pink plastic lawn flamingo tumbling gracefully through orbit.
export function zeroGFlamingo(k,x,y,{scale=1,rot=0,flip=false,sparkle=true}={}){
  k.layer({x,y,sx:(flip?-1:1)*scale,sy:scale,rot},()=>{
    // Wire legs
    k.line([[-6,14],[-12,96]],'#c5ced9',4);
    k.line([[8,14],[22,56],[4,76]],'#c5ced9',4);
    // Oval plastic body
    k.ellipse(0,0,46,28,'#ff5fa2',{stroke:'#991f58',width:3.5});
    k.ellipse(-6,-6,26,11,'#ff8cc0',{alpha:.75});
    // Tail feathers
    k.poly([[-38,-6],[-64,-16],[-56,10],[-36,12]],'#ff428e',{stroke:'#991f58',width:3});
    // S-curved neck
    k.line([[32,-8],[44,-44],[26,-78],[46,-96]],'#ff5fa2',13,{cap:'round',join:'round'});
    k.line([[32,-8],[44,-44],[26,-78],[46,-96]],'#991f58',3,{cap:'round',join:'round',alpha:.35});
    // Head + beak
    k.circle(50,-96,15,'#ff5fa2',{stroke:'#991f58',width:3});
    k.poly([[60,-100],[84,-92],[78,-78],[58,-88]],'#222222',{stroke:'#ffffff',width:1.5});
    k.poly([[60,-100],[72,-96],[68,-88],[58,-90]],'#ffffff');
    // Googly plastic eye
    k.circle(53,-99,4.5,'#ffffff');
    k.circle(54,-99,2.2,'#111111');
    if(sparkle){
      const a=.4+.6*Math.abs(Math.sin(k.t*5));
      k.star(76,-116,11,'#fff3a1',{points:4,inner:.3,alpha:a});
    }
  });
}

// Illegally parked chrome-and-orange escape pod with optional yellow HOA thruster boot.
export function escapePod(k,x,y,{scale=1,rot=-8,boot=false,bootAt=0}={}){
  k.layer({x,y,scale,rot},()=>{
    // Shadow under pod
    k.ellipse(0,72,115,20,'#00000044');
    // Landing struts
    k.line([[-64,28],[-88,68]],'#5c6b7a',9);
    k.line([[64,28],[88,68]],'#5c6b7a',9);
    k.rr(-102,62,32,12,4,'#3a4654');
    k.rr(70,62,32,12,4,'#3a4654');
    // Pod hull
    k.poly([[-106,30],[-84,-44],[0,-76],[84,-44],[106,30]],'#e6edf5',{stroke:'#243040',width:4});
    k.poly([[-84,-44],[0,-76],[84,-44],[68,-10],[-68,-10]],'#ff7b29',{stroke:'#243040',width:3});
    // Viewport window
    k.circle(0,-20,26,'#52c1ff',{stroke:'#243040',width:4});
    k.arc(-6,-26,16,-40,40,{stroke:'#ffffff',width:4,alpha:.7});
    // Side stripe & pod label
    k.rr(-74,10,148,16,5,'#1e3554');
    k.text('POD-04 · EMERGENCY',0,22,{size:12,font:'Courier 10 Pitch',weight:700,fill:'#ffd23f',quiet:true,small:true});
    // Thruster nozzles
    k.poly([[-52,30],[-64,54],[-28,54],[-36,30]],'#4a5666',{stroke:'#243040',width:2.5});
    k.poly([[36,30],[28,54],[64,54],[52,30]],'#4a5666',{stroke:'#243040',width:2.5});
    // Yellow HOA wheel/thruster boot
    if(boot){
      const u=bootAt?k.p(bootAt,bootAt+.25,'bounce'):1;
      if(u>0){
        k.layer({x:-88,y:58,scale:mix(1.7,1,clamp(u)),alpha:clamp(u*2)},()=>{
          k.rr(-28,-22,56,42,8,'#ffd23f',{stroke:'#1b2230',width:4});
          k.circle(0,0,10,'#d92626',{stroke:'#1b2230',width:3});
          k.text('HOA',0,-28,{size:16,font:'Anton',weight:400,fill:'#ffd23f',stroke:'#1b2230',width:4,quiet:true,small:true});
        });
      }
    }
  });
}

// Communal lunar cul-de-sac turf patch with white picket fence arc and regolith sign.
export function moonLawn(k,x,y,{scale=1}={}){
  k.layer({x,y,scale},()=>{
    // Artificial green turf oval laid over lunar regolith
    k.ellipse(0,0,460,115,'#3f8f54',{stroke:'#7ad18a',width:6});
    k.ellipse(0,4,420,92,'#49a360');
    // Subtle mown-lawn stripes
    for(let i=-5;i<=5;i+=2){
      k.rect(i*65,-75,40,150,'#5cb873',{alpha:.28});
    }
    // Curved white picket fence along back rim
    for(let i=-8;i<=8;i++){
      const px=i*48,py=-88+Math.abs(i)*3.2;
      k.poly([[px-11,py+44],[px-11,py],[px,py-16],[px+11,py],[px+11,py+44]],'#f8fafc',{stroke:'#94a3b8',width:2});
    }
    k.rect(-396,-64,792,9,'#ffffff',{stroke:'#94a3b8',width:1.5});
    k.rect(-396,-44,792,9,'#ffffff',{stroke:'#94a3b8',width:1.5});
    // Tiny lawn sign
    k.layer({x:-310,y:-12},()=>{
      k.rect(-4,0,8,54,'#cbd5e1',{stroke:'#334155',width:2});
      k.rr(-72,-38,144,44,6,'#ffffff',{stroke:'#1e3554',width:3});
      k.text('KEEP OFF',0,-19,{size:14,font:'Anton',weight:400,fill:'#c91f1f',quiet:true,small:true});
      k.text('MOON-LAWN',0,-2,{size:14,font:'Anton',weight:400,fill:'#1e3554',quiet:true,small:true});
    });
  });
}

// Solar array wing showing approved Beige Vacuum #4 vs unapproved Tangerine Sunrise paint.
export function solarArray(k,x,y,{scale=1,tangerine=1,rot=-10}={}){
  k.layer({x,y,scale,rot},()=>{
    k.rr(-240,-96,480,192,10,'#d6c8ad',{stroke:'#1e293b',width:5});
    // Tangerine Sunrise painted portion
    if(tangerine>0){
      k.rr(-240,-96,480*clamp(tangerine),192,10,'#ff7b29',{stroke:'#1e293b',width:4});
    }
    // Solar cell grid lines
    for(let i=1;i<8;i++)k.line([[-240+i*60,-96],[-240+i*60,96]],'#1e293b',3,{alpha:.65});
    for(let j=1;j<4;j++)k.line([[-240,-96+j*48],[240,-96+j*48]],'#1e293b',3,{alpha:.65});
    // Glint streak
    k.line([[-210,-68],[170,-68]],'#ffffff',6,{alpha:.35});
  });
}

// Menacing craggy asteroid with optional giant yellow Form 12-B citation stuck to its nose.
export function asteroidRock(k,x,y,r,{rot=0,glow=true,cited=false,citeAt=0,reversing=false}={}){
  k.layer({x,y,rot},()=>{
    if(glow){
      k.circle(0,0,r*1.35,k.rad(0,0,r*1.35,[0,'rgba(255,112,56,0.42)'],[.65,'rgba(255,70,40,0.16)'],[1,'rgba(255,70,40,0)']));
    }
    const pts=Array.from({length:12},(_,i)=>{
      const a=i/12*TAU,rad=r*(.82+.24*rnd(i,41));
      return [Math.cos(a)*rad,Math.sin(a)*rad];
    });
    k.poly(pts,k.rad(-r*.3,-r*.3,r*1.5,'#9c8d81','#695d54','#3b332d'),{stroke:'#211c18',width:Math.max(3,r*.03)});
    // Craters
    [[-.35,-.22,.2],[.28,-.36,.14],[.42,.18,.18],[-.22,.38,.15],[.05,.04,.1]].forEach(([a,b,s])=>{
      k.ellipse(a*r,b*r,s*r,s*r*.8,'#4f453e');
      k.ellipse(a*r+s*r*.14,b*r+s*r*.14,s*r*.7,s*r*.55,'#5e534b');
    });
    // Polite reverse-blinker lights when turning around in bureaucratic dread
    if(reversing){
      const blink=Math.sin(k.t*6)>0?1:.25;
      k.circle(-r*.65,-r*.3,r*.1,'#ffbe2e',{alpha:blink,stroke:'#ffffff',width:2});
      k.circle(-r*.65,r*.3,r*.1,'#ffbe2e',{alpha:blink,stroke:'#ffffff',width:2});
    }
    // Giant Form 12-B sticker slapped onto the nose
    if(cited){
      const u=citeAt?k.p(citeAt,citeAt+.2,'back'):1;
      if(u>0){
        k.layer({x:-r*.18,y:0,rot:-10,scale:mix(2.2,1,clamp(u)),alpha:clamp(u*2)},()=>{
          const w=r*1.1,h=r*.72;
          k.rr(-w/2,-h/2,w,h,8,'#ffe55c',{stroke:'#1b2230',width:4});
          k.rect(-w/2,-h/2,w,h*.3,'#c91f1f');
          k.text('FORM 12-B',0,-h*.27,{size:Math.max(16,r*.2),font:'Anton',weight:400,fill:'#ffffff',quiet:true});
          k.text('DENIED',0,h*.12,{size:Math.max(18,r*.26),font:'Anton',weight:400,fill:'#c91f1f',quiet:true});
          k.text('NO PERMIT',0,h*.38,{size:Math.max(12,r*.14),font:'Courier 10 Pitch',weight:700,fill:'#1b2230',quiet:true,small:true});
        });
      }
    }
  });
}

// Top-band sci-fi HOA HUD / asteroid alert bar (strictly y < 120, keeping bottom subtitle zone clear).
export function orbitalHud(k,{sector='AIRLOCK 4B · CUL-DE-SAC',status='HOA INSPECTION ACTIVE',alert=false,countdown=null}={}){
  const bg=alert?'#4a0f18e0':'#0f1c2ee0',accent=alert?'#ff4757':'#ffd23f';
  k.rr(240,16,800,52,10,bg,{stroke:accent,width:2.5});
  k.circle(268,42,8,accent,{alpha:alert?(.45+.55*Math.abs(Math.sin(k.t*3.14))):1});
  k.text(sector,290,48,{size:19,font:'Courier 10 Pitch',weight:700,fill:'#e2e8f0',align:'left',quiet:true});
  const rightText=countdown!=null?`IMPACT: ${countdown}`:status;
  k.text(rightText,1020,48,{size:19,font:'Anton',weight:400,fill:accent,align:'right',quiet:true});
}

// Close-up of Form 12-B: Unscheduled Celestial Entry Permit with red rubber stamp.
export function form12B(k,x,y,{scale=1,rot=-4,stamped=false,stampAt=0}={}){
  k.layer({x,y,scale,rot},()=>{
    k.rr(-175,-215,350,430,10,'#fcfaf2',{stroke:'#1e293b',width:5,shadow:[6,10,16,'#00000066']});
    k.rect(-175,-215,350,62,'#1e3554');
    k.text('FORM 12-B',0,-170,{size:38,font:'Anton',weight:400,fill:'#ffd23f',quiet:true});
    k.text('CELESTIAL ENTRY PERMIT',0,-124,{size:20,font:'Courier 10 Pitch',weight:700,fill:'#1e293b',quiet:true});
    k.line([[-145,-106],[145,-106]],'#1e3554',3);
    const rows=['APPLICANT: ROGUE ASTEROID','CUL-DE-SAC: SUBURBIA ALPHA','PAINT: BEIGE VACUUM #4','TRIPLICATE: REQUIRED'];
    rows.forEach((r,i)=>{
      k.text(r,-142,-68+i*42,{size:17,font:'Courier 10 Pitch',weight:700,fill:'#334155',align:'left',max:284,quiet:true,small:true});
      k.line([[-142,-58+i*42],[142,-58+i*42]],'#cbd5e1',2);
    });
    if(stamped){
      const u=stampAt?k.p(stampAt,stampAt+.2,'in'):1;
      if(u>0){
        k.layer({x:0,y:120,rot:-11,scale:mix(2.3,1,u),alpha:u},()=>{
          k.rr(-126,-38,252,76,8,'#ffffffea',{stroke:'#c91f1f',width:6});
          k.text('DENIED',0,18,{size:52,font:'Anton',weight:400,fill:'#c91f1f',quiet:true});
        });
      }
    }
  });
}
