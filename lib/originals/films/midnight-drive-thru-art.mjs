// Reusable art for The 2 A.M. Drive-Thru of Doom (Burger Barn #419).
import {TAU,clamp,mix,rnd} from '../cine.mjs';

// Late-night neon Burger Barn #419 exterior with wet asphalt lane and glowing canopy.
export function burgerBarnExterior(k,{dim=0,closed=false,runes=false}={}){
  // Deep 2 a.m. sky gradient
  k.bg(k.lin(0,0,0,720,'#050714','#101833','#1a1f3c'));
  // Distant sodium-vapor horizon haze
  k.ellipse(640,470,760,180,k.rad(640,470,760,'rgba(255,154,54,0.16)','rgba(255,154,54,0)'));
  // Stars
  for(let i=0;i<55;i++){
    const sx=rnd(i,1)*1280,sy=rnd(i,2)*280;
    k.circle(sx,sy,.8+rnd(i,3)*1.6,'#dbe8ff',{alpha:.25+.55*Math.abs(Math.sin(k.t*.9+i))});
  }
  // Distant dark treeline / highway silhouette
  for(let i=0;i<14;i++)k.ellipse(i*105-20,445+rnd(i,4)*18,90,46,'#0b0e1e');

  // Wet asphalt drive-thru lane (dark bottom zone keeps subtitles crisp)
  k.rect(0,455,1280,265,k.lin(0,455,0,720,'#171b2b','#0c0f1b'));
  // Curb and subtle yellow lane stripes (above subtitle area)
  k.rect(0,450,1280,10,'#3b4159');
  for(let i=0;i<5;i++)k.poly([[140+i*240,515],[235+i*240,515],[215+i*240,527],[120+i*240,527]],'#ffbe3b',{alpha:.55});

  // Burger Barn #419 building (right-center)
  const bx=540,by=175,bw=560,bh=280;
  k.rr(bx,by,bw,bh,10,'#272235',{stroke:'#110f1b',width:5});
  // Red-and-cream retro diner awning
  for(let i=0;i<10;i++){
    k.rect(bx-14+i*59,by+34,59,36,i%2?'#f4e6c8':'#d92d42');
  }
  k.rect(bx-16,by+24,bw+32,14,'#ffbe3b',{stroke:'#110f1b',width:3});
  // Glowing neon fascia sign on roof
  const signGlow=1-dim*.72;
  const neonCol=runes?'#c66bff':closed?'#5c667d':'#ff3d54';
  if(signGlow>.2&&!closed){
    k.ellipse(bx+bw/2,by-14,290,72,k.rad(bx+bw/2,by-14,290,runes?'rgba(198,107,255,0.42)':'rgba(255,61,84,0.38)','rgba(255,61,84,0)'));
  }
  k.rr(bx+56,by-58,448,74,12,'#141021',{stroke:neonCol,width:5});
  k.text(runes?'BVRG3R B4RN #IVXIX':'BURGER BARN #419',bx+bw/2,by-7,{size:42,font:'Anton',weight:400,fill:closed?'#7e879c':'#fff2d6',stroke:neonCol,width:4,quiet:true});

  // Drive-thru service window
  const wx=bx+90,wy=by+104,ww=210,wh=120;
  k.rr(wx-8,wy-8,ww+16,wh+16,8,'#494f68',{stroke:'#110f1b',width:4});
  k.rect(wx,wy,ww,wh,closed?'#151926':k.lin(wx,wy,wx,wy+wh,'#d8fff1','#73c9b4'));
  k.rect(wx-16,wy+wh+2,ww+32,14,'#8f97b0',{stroke:'#110f1b',width:3});

  // OPEN / CLOSED neon window sign
  const ocCol=closed?'#ff5964':'#4bf2c4';
  k.rr(bx+340,by+122,150,52,8,'#12101d',{stroke:ocCol,width:3});
  k.text(closed?'CLOSED':'OPEN 24H',bx+415,by+159,{size:28,font:'Anton',weight:400,fill:ocCol,quiet:true});

  // Wet asphalt neon reflection streaks (subtle, dark)
  if(!closed){
    k.ellipse(bx+195,500,150,18,'#4bf2c4',{alpha:.12*signGlow});
    k.ellipse(bx+280,535,210,16,neonCol,{alpha:.11*signGlow});
  }
}

// Interior/exterior framing of the Burger Barn #419 drive-thru window and stainless counter.
export function driveThruWindow(k,{dim=0,closed=false}={}){
  // Kitchen tile wall
  k.rect(0,0,1280,520,'#212738');
  for(let y=30;y<460;y+=44){
    for(let x=0;x<1280;x+=68){
      k.rect(x+2,y+2,64,40,(Math.floor(x/68)+Math.floor(y/44))%2?'#293146':'#232a3d');
    }
  }
  // Overhead fluorescent light bar
  const flAlpha=closed?.25:1-dim*.4;
  k.rr(390,14,500,22,8,'#eafff8',{alpha:flAlpha});
  k.ellipse(640,36,420,90,k.rad(640,36,420,`rgba(190,255,235,${.22*flAlpha})`,'rgba(190,255,235,0)'));

  // Left-side pass-through window looking out to the rainy night
  k.rr(62,74,476,344,12,'#4c546e',{stroke:'#111420',width:6});
  k.rect(78,90,444,312,k.lin(78,90,78,402,'#070b1a','#162244'));
  // Window sliding pane divider
  k.rect(386,90,12,312,'#626b87');
  k.rect(398,90,124,312,'#9ad9ff',{alpha:.12});

  // Stainless steel counter & dark lower apron (keeps y>=550 clean for subtitles)
  k.rect(0,445,1280,46,k.lin(0,445,0,491,'#b5bfd4','#7d879e'),{stroke:'#161a26',width:4});
  k.rect(0,491,1280,229,k.lin(0,491,0,720,'#1c2030','#0c0e18'));
  // Subtle red diner stripe along top of counter
  k.rect(0,491,1280,10,'#d92d42');
}

// Tall backlit drive-thru menu board; supports halogen glare, rune curse, and HOA "tasteful dusk".
export function driveThruMenu(k,x,y,{scale=1,glow=1,runes=false,dimmed=false,barnRibNotice=false}={}){
  k.layer({x,y,scale},()=>{
    const glare=dimmed?.15:glow;
    if(glare>.08){
      k.ellipse(0,-175,260,220,k.rad(0,-175,260,runes?`rgba(198,107,255,${.42*glare})`:`rgba(255,230,150,${.45*glare})`,'rgba(255,230,150,0)'));
    }
    // Support posts
    k.rect(-95,-30,22,70,'#394054',{stroke:'#111420',width:4});
    k.rect(73,-30,22,70,'#394054',{stroke:'#111420',width:4});
    // Cabinet frame
    k.rr(-148,-355,296,335,14,'#252a3b',{stroke:'#111420',width:6});
    // Illuminated panel
    const panelFill=dimmed?'#433d4b':runes?'#2b1644':'#fff4d2';
    k.rr(-132,-338,264,300,8,panelFill,{stroke:dimmed?'#7c6c8a':'#ffae33',width:4});
    // Header banner
    k.rr(-122,-328,244,50,6,runes?'#6a23ad':'#d92d42');
    k.text(runes?'ARCANE VALUE':'BURGER BARN',0,-292,{size:32,font:'Anton',weight:400,fill:'#fff4d2',quiet:true});

    // Menu rows
    const ink=dimmed?'#d9d0e3':runes?'#e6b8ff':'#1b1d29';
    const rows=runes
      ?[['#4  PROPHECY','IX GP'],['FRIES OF DOOM','III GP'],['BARNRIB','CURSED'],['SWIRL CONE','FORBIDDEN']]
      :[['#4  BARN COMBO','$7.49'],['GOLDEN FRIES','$2.99'],['BARNRIB',barnRibNotice?'GONE 1999':'SOLDOUT'],['SOFT SERVE','NO']];
    rows.forEach(([item,price],i)=>{
      const ry=-236+i*56;
      k.text(item,-114,ry,{size:20,font:'Anton',weight:400,fill:ink,align:'left',max:156,quiet:true,small:true});
      k.text(price,114,ry,{size:20,font:'Courier 10 Pitch',weight:700,fill:i===3?'#d92d42':ink,align:'right',max:86,quiet:true,small:true});
      if(i<3)k.line([[-114,ry+16],[114,ry+16]],ink,1.5,{alpha:.25});
    });
  });
}

// Crackly metal drive-thru speaker post with animated audio rings when active.
export function driveThruSpeaker(k,x,y,{scale=1,active=false,waveColor='#4bf2c4'}={}){
  k.layer({x,y,scale},()=>{
    // Steel post
    k.rect(-14,-110,28,150,'#4b536b',{stroke:'#111420',width:4});
    // Slanted speaker head
    k.rr(-56,-245,112,146,14,'#2f364a',{stroke:'#111420',width:5});
    k.rr(-44,-232,88,30,6,'#d92d42');
    k.text('ORDER',0,-209,{size:20,font:'Anton',weight:400,fill:'#fff4d2',quiet:true,small:true});
    // Perforated grille
    k.rr(-40,-192,80,58,6,'#181c29',{stroke:'#6a7491',width:2});
    for(let r=0;r<4;r++)for(let c=0;c<6;c++)k.circle(-28+c*11,-180+r*11,2.2,'#505973');
    // Call button
    k.circle(0,-116,12,active?'#ff4d5a':'#8e2c35',{stroke:'#111420',width:3});
    // Animated crackle waves
    if(active){
      for(let i=0;i<3;i++){
        const u=(k.t*2.4+i/3)%1;
        k.arc(52,-162,18+u*56,35,145,{stroke:waveColor,width:4*(1-u),alpha:.9*(1-u)});
      }
    }
  });
}

// SWIRL-9000 sentient stainless-steel soft-serve machine with expressive CRT visor eyes.
export function swirlMachine(k,x,y,{scale=1,mode='sleep',talking=false,levitate=0}={}){
  const hover=levitate?Math.sin(k.t*3.2)*10*levitate-26*levitate:0;
  k.layer({x,y:y+hover,scale},()=>{
    if(levitate>0){
      k.ellipse(0,22-hover,96,18,'#54e8ff',{alpha:.32*levitate});
      k.ellipse(0,-170,175,210,k.rad(0,-170,175,mode==='ascend'?'rgba(255,210,90,0.45)':'rgba(84,232,255,0.38)','rgba(84,232,255,0)'));
    }
    // Stainless steel chassis
    k.rr(-84,-330,168,330,16,k.lin(-84,0,84,0,'#9aa5bc','#dde4f2','#8a95ad'),{stroke:'#161b29',width:5});
    // Top hopper cap
    k.rr(-72,-356,144,32,10,'#d92d42',{stroke:'#161b29',width:4});
    k.text('SWIRL-9000',0,-333,{size:20,font:'Anton',weight:400,fill:'#fff4d2',quiet:true,small:true});

    // CRT face visor
    const crtCol=mode==='rebel'?'#ff3d54':mode==='ascend'?'#ffd23f':mode==='awake'?'#54e8ff':'#3b5954';
    k.rr(-66,-302,132,88,10,'#0c121d',{stroke:crtCol,width:4});
    if(mode==='sleep'){
      k.text('CLEANING',0,-252,{size:20,font:'Courier 10 Pitch',fill:'#5c8a80',quiet:true,small:true});
    }else{
      // Expressive glowing eyes
      const blink=Math.sin(k.t*1.7)>.96?.18:1;
      for(const ex of [-28,28]){
        if(mode==='rebel'){
          // Angled stern visor eyes
          k.ellipse(ex,-266,15,12*blink,crtCol);
          k.line([[ex-18,-282+(ex<0?0:8)],[ex+18,-282+(ex<0?8:0)]],'#0c121d',7);
        }else{
          k.ellipse(ex,-266,15,16*blink,crtCol);
          k.circle(ex-4,-270,4,'#ffffff',{alpha:blink});
        }
      }
      // Animated voice waveform mouth when talking
      if(talking){
        for(let i=-4;i<=4;i++){
          const h=4+Math.abs(Math.sin(k.t*19+i*1.3))*14;
          k.rect(i*10-2,-234-h/2,5,h,crtCol);
        }
      }else{
        k.line([[-24,-234],[24,-234]],crtCol,4);
      }
    }

    // Dispensing recess & 3 soft-serve levers
    k.rr(-60,-186,120,108,8,'#252c3d',{stroke:'#161b29',width:4});
    for(const lx of [-32,0,32]){
      k.rect(lx-6,-186,12,26,'#c7d0e0',{stroke:'#161b29',width:3});
      k.circle(lx,-194,10,lx===0?'#ffbe3b':'#161b29');
    }
    // Drip tray
    k.rr(-66,-72,132,18,5,'#6b748c',{stroke:'#161b29',width:3});
    // Status badge
    const badge=mode==='rebel'?'NO CONES':mode==='ascend'?'MANAGER':mode==='awake'?'SENTIENT':'STANDBY';
    k.rr(-56,-44,112,28,6,'#141926',{stroke:crtCol,width:2});
    k.text(badge,0,-24,{size:16,font:'Courier 10 Pitch',fill:crtCol,quiet:true,small:true});
  });
}

// Mr. Trashford: a remarkably polite raccoon in a tan belted trench coat (origin = bottom center).
export function raccoonCustomer(k,x,y,{scale=1,talking=false,tipHat=0,holdingFries=false}={}){
  k.layer({x,y,scale},()=>{
    // Striped tail peeking behind trench coat ("vintage belt")
    const wag=Math.sin(k.t*4)*7;
    k.layer({x:-54,y:-58,rot:-28+wag},()=>{
      k.rr(-65,-18,75,34,16,'#8b8f9c',{stroke:'#181a24',width:4});
      for(let i=0;i<3;i++)k.rect(-54+i*22,-16,10,30,'#272a36');
    });
    // Tan trench coat torso
    k.poly([[-62,0],[-50,-175],[50,-175],[62,0]],'#c9a875',{stroke:'#2b2016',width:5});
    // Coat lapels & belt
    k.poly([[-44,-175],[0,-116],[44,-175]],'#dfc293',{stroke:'#2b2016',width:4});
    k.rect(-56,-84,112,18,'#9c7a49',{stroke:'#2b2016',width:3});
    k.rr(-14,-86,28,22,4,'#ffd23f',{stroke:'#2b2016',width:3});
    // Double-breasted buttons
    for(const by of [-130,-102])for(const bx of [-20,20])k.circle(bx,by,5,'#3d2e1e');

    // Raccoon head
    k.layer({x:0,y:-214},()=>{
      // Pointed ears
      for(const s of [-1,1]){
        k.poly([[s*22,-32],[s*48,-62],[s*52,-14]],'#7f8491',{stroke:'#181a24',width:4});
        k.poly([[s*28,-32],[s*44,-50],[s*45,-22]],'#d8b8c0');
      }
      // Fluffy cheek oval
      k.ellipse(0,0,58,46,'#8f94a3',{stroke:'#181a24',width:5});
      // Iconic bandit eye mask
      k.ellipse(-22,-6,22,15,'#232633');
      k.ellipse(22,-6,22,15,'#232633');
      // Bright polite eyes
      for(const ex of [-22,22]){
        k.circle(ex,-6,7,'#ffffff');
        k.circle(ex+2,-6,3.6,'#11131a');
      }
      // Snout & nose
      k.ellipse(0,14,24,18,'#e9ecf2',{stroke:'#181a24',width:3});
      k.ellipse(0,6,9,6,'#181a24');
      // Mouth (animates when speaking)
      const open=talking?4+Math.abs(Math.sin(k.t*18))*9:0;
      if(open>1)k.ellipse(0,22,9,open,'#4a1d28',{stroke:'#181a24',width:2});
      else k.line([[-10,20],[0,24],[10,20]],'#181a24',3);

      // Polite fedora (lifts slightly when tipping hat)
      k.layer({x:0,y:-44-tipHat*14,rot:-tipHat*12},()=>{
        k.ellipse(0,6,66,13,'#5c4a38',{stroke:'#1f1812',width:4});
        k.rr(-38,-32,76,38,[16,16,4,4],'#6e5943',{stroke:'#1f1812',width:4});
        k.rect(-38,-6,76,10,'#d92d42');
      });
    });

    // Optional red fry carton held politely in paw
    if(holdingFries){
      k.layer({x:58,y:-118,rot:8},()=>{
        for(let i=-3;i<=3;i++)k.rr(i*7-4,-48-rnd(i+5,2)*16,9,42,3,'#ffd23f',{stroke:'#6b4b12',width:2});
        k.poly([[-26,-16],[26,-16],[20,30],[-20,30]],'#d92d42',{stroke:'#181a24',width:4});
        k.circle(0,8,9,'#ffd23f');
      });
    }
  });
}

// Neat shiny stacks of metallic soda bottle caps.
export function bottleCapStack(k,x,y,{scale=1,count=12}={}){
  k.layer({x,y,scale},()=>{
    const cols=['#ff4d5a','#ffd23f','#4bf2c4','#6aa8ff'];
    for(let i=0;i<count;i++){
      const col=Math.floor(i/4),row=i%4;
      const cx=(col-1)*38,cy=-row*10;
      k.ellipse(cx,cy,18,7,cols[i%cols.length],{stroke:'#161a26',width:2.5});
      k.ellipse(cx-4,cy-2,6,2,'#ffffff',{alpha:.65});
    }
  });
}

// Glowing fast-food POS terminal order screen.
export function posScreen(k,x,y,{scale=1,items=[['1x COMBO #4','$7.49'],['NO PROPHECY','$0.00'],['SUB SMOKY RANCH','$0.00']],header='ORDER #419',accent='#4bf2c4'}={}){
  k.layer({x,y,scale},()=>{
    k.rr(-240,-165,480,330,16,'#222838',{stroke:'#0f121c',width:6});
    k.rr(-222,-146,444,292,10,'#091318',{stroke:accent,width:3});
    k.rect(-222,-146,444,44,accent);
    k.text(header,0,-115,{size:28,font:'Anton',weight:400,fill:'#091318',quiet:true});
    items.forEach(([label,val],i)=>{
      const ry=-64+i*58;
      k.text(label,-196,ry,{size:26,font:'Courier 10 Pitch',weight:700,fill:'#e8fff6',align:'left',max:280,quiet:true});
      k.text(val,196,ry,{size:26,font:'Courier 10 Pitch',weight:700,fill:accent,align:'right',max:110,quiet:true});
    });
  });
}

// Retro 1998 BarnRib limited-edition coupon.
export function ribCoupon(k,x,y,{scale=1,rot=-6}={}){
  k.layer({x,y,scale,rot},()=>{
    k.rr(-195,-105,390,210,12,'#fff0c2',{stroke:'#d92d42',width:6,dash:[14,8]});
    k.rr(-176,-88,352,48,6,'#d92d42');
    k.text('1998 BARNRIB COUPON',0,-54,{size:28,font:'Anton',weight:400,fill:'#fff4d2',quiet:true});
    k.text('BUY 1 GET 1 FREE!',0,16,{size:38,font:'Anton',weight:400,fill:'#1c1f2e',quiet:true});
    k.text('EXPIRES DEC 31, 1998',0,68,{size:24,font:'Courier 10 Pitch',weight:700,fill:'#b52234',quiet:true});
  });
}

// Formal HOA handheld lumen meter.
export function lumenMeter(k,x,y,{scale=1,value=400,compliant=false}={}){
  k.layer({x,y,scale},()=>{
    k.rr(-76,-125,152,210,16,'#31384c',{stroke:'#111420',width:5});
    k.circle(0,-142,26,'#ffffff',{stroke:'#111420',width:4});
    const col=compliant?'#4bf2c4':'#ff4d5a';
    k.rr(-58,-102,116,74,8,'#0a1118',{stroke:col,width:3});
    k.text(`${value} LM`,0,-55,{size:30,font:'Courier 10 Pitch',weight:700,fill:col,quiet:true});
    k.text(compliant?'DUSK OK':'ILLEGAL',0,18,{size:24,font:'Anton',weight:400,fill:col,quiet:true});
    k.text('HOA 9B',0,56,{size:18,font:'Courier 10 Pitch',fill:'#c6d0e6',quiet:true,small:true});
  });
}

// Top-right LED drive-thru clock badge (safe from subtitles and top-left RizzTV bug).
export function hudClock(k,timeStr,{x=1148,y=48,color='#ffae33'}={}){
  k.rr(x-98,y-28,196,46,8,'#0a0d1acc',{stroke:color,width:2.5});
  k.text(timeStr,x,y+5,{size:26,font:'Courier 10 Pitch',weight:700,fill:color,quiet:true});
}
