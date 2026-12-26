// Reusable medieval workplace-comedy artwork for YE OLDE HELPDESK (medieval-tech-support).
import {clamp,mix,rnd,TAU} from '../cine.mjs';

const STONE='#4b4852',STONE_D='#312f38',STONE_L='#6b6775',WOOD='#6e4326',WOOD_D='#482914',WOOD_L='#945e36';
const PARCH='#f4e6c6',PARCH_D='#d8c196',GOLD='#f2c14e',GOLD_D='#b58322',CRIMSON='#b52b2b',INK='#1f1916';

// Gothic castle helpdesk interior with stone arches, stained glass, torches, and ticket board.
export function castleHelpdeskSet(k,{ticket='001',alert=0,grate=0}={}){
  // Stone wall base
  k.bg(k.lin(0,0,0,720,'#2b2833','#1e1c24'));
  for(let row=0;row<10;row++){
    const y=row*68,off=(row%2)*64;
    for(let col=-1;col<12;col++){
      const x=col*128+off,shade=rnd(row*17+col,3);
      k.rr(x+2,y+2,124,64,4,shade>.55?STONE:shade>.25?'#413e48':STONE_D,{stroke:'#222029',width:2});
    }
  }
  // Grand gothic window (left-center)
  k.layer({x:250,y:175},()=>{
    k.poly([[-95,120],[-95,-45],[0,-135],[95,-45],[95,120]],'#1b2845',{stroke:STONE_L,width:10});
    k.poly([[-82,110],[-82,-40],[0,-120],[82,-40],[82,110]],k.lin(0,-120,0,110,alert>.2?'#7c2222':'#4f79b8',alert>.2?'#d95f2b':'#c8d8f0'));
    // Mullions
    k.line([[0,-120],[0,110]],STONE_D,7);
    k.line([[-82,-10],[82,-10]],STONE_D,6);
    k.line([[-82,55],[82,55]],STONE_D,6);
    // Optional iron "fire-wall" grate
    if(grate>0.01){
      const drop=mix(-240,0,clamp(grate));
      k.layer({y:drop},()=>{
        for(let gx=-70;gx<=70;gx+=28)k.rect(gx-3,-115,6,228,'#2c303a',{stroke:'#111',width:1.5});
        for(let gy=-80;gy<=90;gy+=42)k.rect(-84,gy-3,168,6,'#2c303a',{stroke:'#111',width:1.5});
        k.rr(-62,-12,124,26,5,'#1d222b',{stroke:GOLD,width:2});
        k.text('FIRE-WALL',0,6,{size:14,weight:800,fill:GOLD,small:true,quiet:true});
      });
    }
  });
  // Right-side gothic archway leading to the castle corridor
  k.layer({x:1035,y:250},()=>{
    k.poly([[-125,250],[-125,-90],[0,-185],[125,-90],[125,250]],'#1a1720',{stroke:STONE_L,width:12});
    k.poly([[-110,245],[-110,-82],[0,-168],[110,-82],[110,245]],k.lin(0,-160,0,240,'#221d2b','#392d27'));
  });
  // Flickering wall torches
  for(const tx of [430,855]){
    const fl=Math.sin(k.t*14+tx)*.12;
    k.rect(tx-5,225,10,56,'#3a2a1e',{stroke:INK,width:2});
    k.poly([[tx-14,225],[tx+14,225],[tx+9,240],[tx-9,240]],'#524d59',{stroke:INK,width:2});
    k.circle(tx,206,68,k.rad(tx,206,68,'#ff9e3b55','#ff9e3b00'));
    k.poly([[tx,178-fl*26],[tx+15,212],[tx,226],[tx-15,212]],'#ff7b1c');
    k.poly([[tx,192-fl*16],[tx+8,214],[tx,224],[tx-8,214]],'#ffe066');
  }
  // Wooden "NOW SERVING" queue board centered high above desk
  k.layer({x:640,y:86},()=>{
    k.rr(-145,-48,290,96,10,WOOD,{stroke:GOLD_D,width:4});
    k.rr(-133,-36,266,72,6,WOOD_D);
    k.text('ROYAL HELPDESK',0,-12,{size:18,weight:800,fill:GOLD,small:true,quiet:true});
    k.rr(-114,2,228,30,6,'#181310',{stroke:GOLD_D,width:2});
    k.text(`NOW SERVING #${ticket}`,0,23,{size:19,font:'DejaVu Sans Mono',weight:700,fill:alert>.2?'#ff6b6b':'#f8e4a8',small:true,quiet:true});
  });
  // Flagstone floor
  k.rect(-100,485,1480,280,k.lin(0,485,0,720,'#3b3842','#232028'));
  for(let i=0;i<9;i++)k.line([[i*170-60,485],[i*205-180,720]],'#1b1820',3);
  if(alert>.05){
    const pulse=(.5+.5*Math.sin(k.t*6))*alert;
    k.rect(0,0,1280,720,'#ff2a2a',{alpha:.16*pulse});
  }
}

// Heavy oak helpdesk counter with hourglass, crystal ball monitor, and parchment spike.
export function oakCounter(k,{x=640,y=540,crystalText='ONLINE',crystalColor='#5eead4',glow=.8}={}){
  k.layer({x,y},()=>{
    // Front timber panel
    k.rr(-390,-10,780,170,8,WOOD,{stroke:INK,width:4});
    for(let px=-340;px<=340;px+=170)k.rr(px-65,12,130,122,5,WOOD_D,{stroke:WOOD_L,width:2});
    // Desk top ledge
    k.rr(-410,-26,820,26,6,WOOD_L,{stroke:INK,width:3.5});
    // Brass plaque (kept well above bottom subtitle band y>=550)
    k.rr(-130,18,260,36,6,GOLD_D,{stroke:INK,width:2.5});
    k.text('YE OLDE IT DESK',0,42,{size:19,font:'Lora',weight:700,fill:INK,small:true,quiet:true});
    // Crystal ball "monitor" on left side of desk
    k.layer({x:-250,y:-76},()=>{
      k.poly([[-32,50],[32,50],[22,32],[-22,32]],'#4b3a2e',{stroke:INK,width:2.5});
      k.circle(0,0,46,k.rad(-14,-14,54,'#ffffff',crystalColor,'#1c3b4d'),{stroke:GOLD_D,width:3});
      k.circle(0,0,58,k.rad(0,0,58,crystalColor+'55',crystalColor+'00'),{alpha:glow});
      k.text(crystalText,0,6,{size:14,font:'DejaVu Sans Mono',weight:700,fill:'#0f172a',small:true,quiet:true});
    });
    // Hourglass "loading cursor" on right side of desk
    k.layer({x:275,y:-66},()=>{
      k.rect(-20,-34,40,6,WOOD_D,{stroke:INK,width:2});
      k.rect(-20,34,40,6,WOOD_D,{stroke:INK,width:2});
      k.line([[-15,-28],[-15,34]],GOLD_D,3);
      k.line([[15,-28],[15,34]],GOLD_D,3);
      k.poly([[-12,-28],[12,-28],[2,2],[-2,2]],'#d8eef5aa',{stroke:INK,width:1.5});
      k.poly([[-2,4],[2,4],[12,34],[-12,34]],'#d8eef5aa',{stroke:INK,width:1.5});
      const sand=(k.t*.25)%1;
      k.poly([[-9*(1-sand),-24+sand*22],[9*(1-sand),-24+sand*22],[0,1]],GOLD);
      k.poly([[-10*sand,32],[10*sand,32],[0,32-sand*24]],GOLD);
    });
  });
}

// Starry indigo wizard hat wearable for Aldous (place at actor x,y,scale).
export function wizardHat(k,x,y,scale=1,{dy=0,flip=false}={}){
  k.layer({x,y,sx:(flip?-1:1)*scale,sy:scale},()=>{
    k.layer({y:-352+dy},()=>{
      k.ellipse(0,8,58,14,'#25316d',{stroke:INK,width:3});
      k.poly([[-38,4],[6,-88],[38,4]],'#2d3c85',{stroke:INK,width:3});
      k.poly([[-34,2],[34,2],[28,-10],[-28,-10]],GOLD,{stroke:INK,width:2});
      k.star(-4,-38,9,GOLD,{points:5,inner:.45});
      k.star(14,-18,6,'#fff4b8',{points:5,inner:.45});
    });
  });
}

// Plumed steel knight helm wearable for Sir Reginald (place at actor x,y,scale).
export function knightHelm(k,x,y,scale=1,{dy=0,flip=false}={}){
  k.layer({x,y,sx:(flip?-1:1)*scale,sy:scale},()=>{
    k.layer({y:-346+dy},()=>{
      // Crimson plume
      k.poly([[-8,-38],[18,-76],[46,-54],[22,-28]],CRIMSON,{stroke:INK,width:2.5});
      // Steel dome & visor rim
      k.rr(-40,-42,80,34,[28,28,6,6],'#9ea6b5',{stroke:INK,width:3});
      k.rect(-44,-14,88,12,'#cbd2df',{stroke:INK,width:2.5});
      k.line([[-30,-28],[30,-28]],'#edf2f7',3);
    });
  });
}

// Jewelled golden royal crown wearable for King Roderick (place at actor x,y,scale).
export function royalCrown(k,x,y,scale=1,{dy=0}={}){
  k.layer({x,y,scale},()=>{
    k.layer({y:-352+dy},()=>{
      k.poly([[-40,12],[-46,-30],[-18,-8],[0,-38],[18,-8],[46,-30],[40,12]],GOLD,{stroke:INK,width:3});
      k.rect(-40,4,80,10,GOLD_D,{stroke:INK,width:2});
      k.circle(0,-14,6,CRIMSON,{stroke:INK,width:1.5});
      k.circle(-24,-2,4.5,'#38bdf8',{stroke:INK,width:1.5});
      k.circle(24,-2,4.5,'#38bdf8',{stroke:INK,width:1.5});
    });
  });
}

// Sir Reginald's "cursed" scroll tied with an absurdly obvious crimson silk ribbon.
export function ribbonScroll(k,x,y,scale=1,{open=0,ribbonPull=0}={}){
  k.layer({x,y,scale},()=>{
    const u=clamp(open),w=mix(150,480,u),h=mix(84,290,u);
    // Wooden scroll rollers
    k.rr(-w/2-22,-h/2-10,24,h+20,8,WOOD,{stroke:INK,width:3.5});
    k.rr(w/2-2,-h/2-10,24,h+20,8,WOOD,{stroke:INK,width:3.5});
    // Parchment body
    k.rr(-w/2,-h/2,w,h,6,PARCH,{stroke:INK,width:3.5});
    if(u>.35){
      const a=clamp((u-.35)/.4);
      k.text('ROYAL GROCERY LIST',0,-h/2+54,{size:28,font:'Lora',weight:700,fill:CRIMSON,alpha:a,quiet:true});
      k.line([[-150,-h/2+68],[150,-h/2+68]],GOLD_D,2.5,{alpha:a});
      k.text('1. Twelve Turnips',-145,-h/2+114,{size:24,font:'Lora',weight:600,fill:INK,align:'left',alpha:a,quiet:true});
      k.text('2. Bigger Shield',-145,-h/2+156,{size:24,font:'Lora',weight:600,fill:INK,align:'left',alpha:a,quiet:true});
      k.text('3. Polish Broadsword',-145,-h/2+198,{size:24,font:'Lora',weight:600,fill:INK,align:'left',alpha:a,quiet:true});
    }
    // Red silk ribbon & bow (unties and slides away as ribbonPull -> 1)
    if(ribbonPull<0.98){
      const p=clamp(ribbonPull),ry=p*160,ra=1-p;
      k.layer({y:ry,alpha:ra},()=>{
        k.rect(-18,-h/2-4,36,h+8,CRIMSON,{stroke:INK,width:3});
        // Giant obvious bow loops
        k.ellipse(-34,-8,30,18,'#d93838',{stroke:INK,width:3});
        k.ellipse(34,-8,30,18,'#d93838',{stroke:INK,width:3});
        k.poly([[-12,6],[-46,66-p*20],[-22,74-p*20],[0,14]],CRIMSON,{stroke:INK,width:2.5});
        k.poly([[12,6],[46+p*40,66-p*10],[22+p*40,74-p*10],[0,14]],CRIMSON,{stroke:INK,width:2.5});
        k.circle(0,-4,14,'#ef4444',{stroke:INK,width:3});
      });
    }
  });
}

// Suspicious medieval carrier-pigeon phishing scroll with a clickable wax seal.
export function phishingScroll(k,x,y,scale=1,{broken=0}={}){
  k.layer({x,y,scale},()=>{
    k.rr(-290,-185,580,370,12,PARCH,{stroke:GOLD_D,width:6});
    k.rr(-274,-169,548,338,8,'#fbf2dc',{stroke:CRIMSON,width:2.5});
    k.text('URGENT ROYAL DECREE!',0,-124,{size:28,font:'Anton',weight:400,fill:CRIMSON,quiet:true});
    k.text('YOU HAVE WON 10,000 GOLD FLORINS',0,-76,{size:24,font:'Lora',weight:700,fill:INK,quiet:true});
    k.text('FROM A FARAWAY DUKE!',0,-42,{size:22,font:'Lora',weight:700,fill:GOLD_D,quiet:true});
    k.text('Simply send 1 sheep & your castle crest',0,8,{size:19,font:'Lora',italic:true,weight:600,fill:'#4a3b2c',quiet:true});
    k.text('for immediate cart-processing fees.',0,36,{size:19,font:'Lora',italic:true,weight:600,fill:'#4a3b2c',quiet:true});
    // Wax seal "CLICK HERE" button
    const s=broken>0?1.12:1+.04*Math.sin(k.t*8);
    k.layer({y:106,scale:s},()=>{
      k.circle(0,0,46,broken>0?'#7f1d1d':CRIMSON,{stroke:'#6b1111',width:4});
      k.circle(0,0,36,null,{stroke:GOLD,width:2,dash:[6,4]});
      k.text(broken>0?'SEAL BROKEN':'BREAK SEAL',0,6,{size:14,weight:800,fill:'#fff5d6',small:true,quiet:true});
    });
  });
}

// Plump medieval carrier pigeon holding a wax-sealed phishing letter.
export function carrierPigeon(k,x,y,scale=1,{flip=false,flap=0,bandit=false}={}){
  const wing=Math.sin(k.t*18+flap)*26;
  k.layer({x,y,sx:(flip?-1:1)*scale,sy:scale},()=>{
    // Back wing
    k.poly([[-6,-8],[-38,-32-wing],[-14,-4]],'#64748b',{stroke:INK,width:2.5});
    // Body
    k.ellipse(0,0,34,22,'#94a3b8',{stroke:INK,width:3});
    k.ellipse(26,-16,16,14,'#cbd5e1',{stroke:INK,width:3});
    // Beak
    k.poly([[39,-18],[54,-14],[39,-10]],GOLD,{stroke:INK,width:2});
    // Tiny velvet cap or bandit mask
    if(bandit){
      k.rect(18,-23,20,7,'#111827');
      k.circle(31,-19,2.5,'#ffffff');
    }else{
      k.circle(31,-19,3.5,INK);
      k.poly([[14,-27],[28,-40],[38,-26]],CRIMSON,{stroke:INK,width:2});
    }
    // Front wing
    k.poly([[-4,0],[-44,-14+wing],[-10,12]],'#cbd5e1',{stroke:INK,width:2.5});
    // Phishing envelope dangling from beak
    k.layer({x:48,y:2,rot:Math.sin(k.t*9+flap)*10},()=>{
      k.rr(-16,-10,32,22,3,PARCH,{stroke:INK,width:2});
      k.line([[-16,-10],[0,3],[16,-10]],'#9a8466',1.8);
      k.circle(0,3,5,CRIMSON);
    });
  });
}

// Barnaby: extraordinarily polite emerald moat dragon with spectacles, bow tie, and teacup.
export function politeDragon(k,x,y,scale=1,{flip=false,mouth=0,ticket=false,teacup=true,bob=1}={}){
  const sway=bob*Math.sin(k.t*2.4)*6;
  k.layer({x,y:y+sway,sx:(flip?-1:1)*scale,sy:scale},()=>{
    // Tail curving out behind
    k.poly([[-60,45],[-145,10],[-175,-45],[-138,-18],[-78,12]],'#1f7a4c',{stroke:INK,width:4});
    // Friendly folded wings
    k.poly([[-25,-30],[-115,-120],[-130,-30],[-55,15]],'#166534',{stroke:INK,width:4});
    k.poly([[-18,-26],[-95,-95],[-102,-32],[-42,10]],'#22c55e',{stroke:INK,width:2.5});
    // Torso & cream belly
    k.ellipse(-10,30,78,66,'#1f7a4c',{stroke:INK,width:4});
    k.ellipse(14,36,46,50,'#d9f99d',{stroke:INK,width:3});
    for(let by=8;by<=66;by+=18)k.line([[-20,by],[46,by]],'#84cc16',2.5);
    // Long polite neck & snout
    k.poly([[8,-18],[46,-115],[86,-102],[52,-6]],'#1f7a4c',{stroke:INK,width:4});
    // Horns
    k.poly([[44,-118],[32,-154],[58,-126]],'#fde68a',{stroke:INK,width:3});
    k.poly([[64,-120],[62,-156],[78,-122]],'#fde68a',{stroke:INK,width:3});
    // Head
    k.rr(36,-132,96,54,22,'#228b54',{stroke:INK,width:4});
    // Snout jaw / polite talking mouth
    const open=clamp(mouth)*16;
    k.rr(76,-94+open*.4,54,18+open,8,'#155e3b',{stroke:INK,width:3});
    if(open>3)k.ellipse(104,-84+open*.5,18,open*.45,'#fda4af');
    // Brass spectacles
    k.circle(78,-112,13,'#e0f2feaa',{stroke:GOLD,width:3.5});
    k.circle(106,-112,13,'#e0f2feaa',{stroke:GOLD,width:3.5});
    k.line([[91,-112],[93,-112]],GOLD,3.5);
    k.circle(80,-112,4,INK);
    k.circle(108,-112,4,INK);
    // Polite crimson bow tie
    k.layer({x:48,y:-34},()=>{
      k.poly([[-18,-10],[0,0],[-18,10]],CRIMSON,{stroke:INK,width:2.5});
      k.poly([[18,-10],[0,0],[18,10]],CRIMSON,{stroke:INK,width:2.5});
      k.circle(0,0,6,'#ef4444',{stroke:INK,width:2});
    });
    // Polite teacup in right claw
    if(teacup){
      k.layer({x:88,y:24},()=>{
        k.ellipse(0,14,22,7,'#f8fafc',{stroke:INK,width:2.5});
        k.rr(-14,-8,28,22,[2,2,12,12],'#ffffff',{stroke:INK,width:2.5});
        k.arc(14,2,7,0,180,{stroke:INK,width:2.5});
        // Tiny steam curl
        const st=Math.sin(k.t*4)*3;
        k.line([[-3,-14],[-3+st,-26],[2-st,-36]],'#ffffff99',2.5);
      });
    }
    // Queue ticket #004
    if(ticket){
      k.layer({x:108,y:-18,rot:-10},()=>{
        k.rr(-28,-18,56,36,4,PARCH,{stroke:INK,width:2.5});
        k.text('#004',0,7,{size:18,font:'DejaVu Sans Mono',weight:800,fill:CRIMSON,small:true,quiet:true});
      });
    }
  });
}

// Stone drawbridge PASS-STONE rune keypad for the climax password sequence.
export function passStoneKeypad(k,x,y,scale=1,{typed='',status='ENTER PASS-WORD',error=0,ok=0}={}){
  k.layer({x,y,scale},()=>{
    k.rr(-240,-210,480,420,24,'#47444f',{stroke:INK,width:6});
    k.rr(-220,-190,440,380,16,'#37343e',{stroke:STONE_L,width:3});
    k.text('ROYAL DRAWBRIDGE PASS-STONE',0,-152,{size:18,font:'Lora',weight:700,fill:GOLD,small:true,quiet:true});
    // Display stone
    const scrBg=ok>.5?'#14532d':error>.5?'#7f1d1d':'#1a1d24';
    k.rr(-192,-130,384,68,8,scrBg,{stroke:ok>.5?'#4ade80':error>.5?'#f87171':GOLD_D,width:3});
    k.text(typed||'••••••••',0,-86,{size:30,font:'DejaVu Sans Mono',weight:700,fill:'#ffffff',quiet:true});
    k.text(status,0,-40,{size:16,font:'DejaVu Sans Mono',weight:700,fill:ok>.5?'#86efac':error>.5?'#fca5a5':'#cbd5e1',small:true,quiet:true});
    // Rune stone keys
    const keys=['S','W','O','R','D','1','2','3','!','IV','⚔','★'];
    keys.forEach((ch,i)=>{
      const col=i%4,row=Math.floor(i/4);
      const kx=-132+col*88,ky=8+row*62;
      k.rr(kx-34,ky-22,68,44,8,'#5b5666',{stroke:INK,width:3});
      k.text(ch,kx,ky+8,{size:22,font:'DejaVu Sans Mono',weight:800,fill:PARCH,small:true,quiet:true});
    });
  });
}

// Moat water & lowering wooden drawbridge exterior foreground.
export function drawbridgeMoat(k,{lower=0}={}){
  // Moat water across lower frame
  k.rect(-100,530,1480,220,k.lin(0,530,0,720,'#1e4e68','#123244'));
  for(let i=0;i<14;i++){
    const wx=((i*120+k.t*28)%1440)-80,wy=565+(i%3)*36;
    k.line([[wx,wy],[wx+56,wy]],'#7dd3fc55',3);
  }
  // Stone castle bank on left & right
  k.rr(-40,460,340,280,10,STONE,{stroke:INK,width:4});
  k.rr(980,460,340,280,10,STONE,{stroke:INK,width:4});
  // Drawbridge wooden deck pivoting down from right castle wall
  const angle=mix(-78,0,clamp(lower));
  k.layer({x:980,y:495,rot:angle},()=>{
    k.rr(-680,-18,680,32,4,WOOD,{stroke:INK,width:4});
    for(let px=-650;px<=-30;px+=52)k.line([[px,-16],[px,12]],WOOD_D,3);
    // Iron chains
    k.line([[-620,-16],[0,-210]],'#94a3b8',4,{dash:[10,6]});
  });
}

// Subtle permanent top-right disclosure badge (clear of top-left RizzTV ORIGINAL bug & bottom subtitles).
export function disclosureBadge(k){
  k.rr(1058,14,206,28,6,'#000000b8',{stroke:'#f2c14e88',width:1.5});
  k.text('FICTION · SYNTHETIC',1161,33,{size:14,weight:800,fill:'#f4e6c6',small:true,quiet:false});
}
