// Art for THE QUIET CAR: Hitchcockian commuter-train interior, analog decibel meter,
// crinkly foil mint, industrial Velcro wallet, PA speaker and noir title lockup.
import {TAU,clamp,mix,rnd} from '../cine.mjs';

const INK='#0b1016';
const SLATE='#1b2634';
const STEEL='#314154';
const BRASS='#c69c4d';
const RED='#e63946';
const CREAM='#edf2f7';
const O={stroke:INK,width:3.5};

/** A rain-streaked commuter train window with passing tunnel walls and sodium light shafts. */
export function rainWindow(k,x,y,w,h,{speed=720,tunnel=.55,radius=18}={}){
  k.layer({x,y},()=>{
    k.rr(0,0,w,h,radius,'#070c12',{stroke:INK,width:5});
    k.layer({clip:[3,3,w-6,h-6,Math.max(2,radius-3)]},()=>{
      k.rect(0,0,w,h,k.lin(0,0,0,h,'#09111c','#152233','#0a1018'));
      // Passing tunnel concrete ribs and sodium lights
      const span=260,off=-((k.t*speed)%span);
      for(let px=off-span;px<w+span;px+=span){
        k.rect(px,0,34,h,'#05080d',{alpha:.72*tunnel+.15});
        k.rect(px+90,h*.18,74,10,'#ffd88a',{alpha:.42*tunnel});
        k.ellipse(px+127,h*.22,68,26,'#ffd88a',{alpha:.16*tunnel});
      }
      // Distant blurred city horizon lights when between tunnel ribs
      for(let i=0;i<10;i++){
        const lx=((i*137-k.t*speed*.22)%((w+160)))+w+160;
        const rx=(lx%(w+160))-80,ly=h*.55+rnd(i,2)*h*.3;
        k.circle(rx,ly,3+rnd(i,3)*4,i%3?'#8ecae6':'#ffb703',{alpha:.28});
      }
      // Diagonal rain streaks on glass
      for(let i=0;i<22;i++){
        const rx=rnd(i,11)*w,ry=((rnd(i,12)*h+k.t*(110+rnd(i,13)*90))%(h+40))-20;
        k.line([[rx,ry],[rx-10,ry+24]],'#cfe4f7',{width:1.6,alpha:.28});
      }
      // Subtle glass sheen
      k.poly([[w*.1,0],[w*.28,0],[w*.08,h],[0,h]],'#ffffff',{alpha:.06});
      k.poly([[w*.72,0],[w*.8,0],[w*.6,h],[w*.52,h]],'#ffffff',{alpha:.04});
    });
    k.rr(0,0,w,h,radius,null,{stroke:STEEL,width:3});
  });
}

/** Stark enamel overhead placard reading "CARRIAGE 4 — QUIET CAR" with 50 dB limit badge. */
export function quietPlacard(k,x,y,s=1,{alert=0}={}){
  k.layer({x,y,scale:s},()=>{
    k.rect(-6,-52,12,24,'#222c38',O);
    k.rr(-235,-32,470,74,8,'#e8eef2',{stroke:INK,width:4});
    k.rr(-227,-24,454,58,5,null,{stroke:SLATE,width:2});
    k.rect(-227,-24,454,18,alert>.5?RED:'#162230');
    k.text('CARRIAGE 4 — QUIET CAR',0,-10,{size:14,font:'Montserrat',weight:800,fill:CREAM,tracking:2,small:true,quiet:true});
    k.text('SILENCE ENFORCED  |  LIMIT 50 dB',0,20,{size:20,font:'Anton',weight:400,fill:alert>.5?RED:INK,tracking:1.5,small:true,quiet:true});
  });
}

/** Full commuter train interior of Carriage 4 with ceiling lights, windows, seats and aisle. */
export function carriageInterior(k,{speed=720,placard=true,pa=false,paBlast=0,alert=0}={}){
  k.rect(-240,-120,1760,960,k.lin(0,0,0,720,'#131c27','#1d2a3a','#0c121a'));
  // Curved upper bulkhead & fluorescent strip
  k.rect(-200,0,1680,148,k.lin(0,0,0,148,'#0d141d','#233244'));
  k.rect(-200,144,1680,8,INK);
  for(const lx of [220,640,1060]){
    k.rr(lx-120,18,240,18,6,'#d8ecff',{alpha:.82});
    k.ellipse(lx,46,160,34,'#9fd0ff',{alpha:.11});
  }
  // Luggage rack rails
  k.line([[-100,132],[1380,132]],'#4b5e73',5);
  k.line([[-100,118],[1380,118]],'#2a394a',3);
  // Row of rain-streaked windows
  for(const wx of [-120,160,490,820,1150])rainWindow(k,wx,176,290,224,{speed});
  // Lower wall wainscoting
  k.rect(-200,420,1680,160,k.lin(0,420,0,580,'#243242','#141d27'));
  k.rect(-200,418,1680,6,'#4d6175');
  // Commuter seats along the wall
  for(const sx of [60,380,700,1020]){
    k.rr(sx,405,230,175,[18,18,4,4],k.lin(0,405,0,580,'#2a3c52','#182330'),O);
    k.rr(sx+14,418,202,42,10,'#39506b',{stroke:INK,width:2});
    for(let i=0;i<5;i++)k.line([[sx+34+i*40,468],[sx+34+i*40,564]],'#101923',2);
  }
  // Floor & aisle runner
  k.rect(-200,578,1680,220,k.lin(0,578,0,740,'#17202b','#0b1017'));
  k.rect(-200,576,1680,5,INK);
  if(placard)quietPlacard(k,640,132,.72,{alert});
  if(pa)paSpeaker(k,1050,148,{scale:.55,blast:paBlast});
}

/** A foreground commuter seatback silhouette for multiplane depth framing. */
export function seatBack(k,x,y,s=1){
  k.layer({x,y,scale:s},()=>{
    k.rr(-130,-320,260,340,[32,32,6,6],k.lin(0,-320,0,20,'#223142','#101822'),O);
    k.rr(-104,-296,208,58,14,'#2d4157',{stroke:INK,width:2.5});
    k.line([[-96,-218],[96,-218]],'#0a1017',4);
  });
}

/** Analog brass-and-slate decibel meter with live needle, 50 dB redline and readout. */
export function decibelMeter(k,x,y,{scale=1,db=18,shake=0,label='dB SPL'}={}){
  const clamped=clamp(db,0,100);
  const jx=shake*Math.sin(k.t*67),jy=shake*Math.cos(k.t*53);
  const danger=clamped>=48;
  k.layer({x:x+jx,y:y+jy,scale},()=>{
    // Outer brass bezel & dark slate housing
    k.rr(-150,-115,300,225,22,k.lin(-150,-115,150,110,'#394859','#141c26'),{stroke:INK,width:5});
    k.rr(-140,-105,280,205,16,null,{stroke:BRASS,width:4});
    // Dial face
    k.rr(-124,-90,248,132,10,'#f2efe4',{stroke:INK,width:3});
    // Danger zone arc (50..100 dB); k.arc measures degrees clockwise from 12 o'clock
    const cx=0,cy=26,r=92;
    k.arc(cx,cy,r,-62,0,{stroke:'#2a3c52',width:9});
    k.arc(cx,cy,r,0,62,{stroke:RED,width:11});
    // Tick marks 0..100
    for(let i=0;i<=10;i++){
      const ang=(-152+i*12.4)*Math.PI/180;
      const r1=i%2===0?r-18:r-11;
      k.line([[cx+Math.cos(ang)*r1,cy+Math.sin(ang)*r1],[cx+Math.cos(ang)*(r+3),cy+Math.sin(ang)*(r+3)]],i>=5?RED:INK,i%2===0?3:1.8);
    }
    k.text('0',-84,18,{size:14,font:'DeJaVu Sans Mono',weight:700,fill:INK,small:true,quiet:true});
    k.text('50',0,-66,{size:16,font:'Anton',weight:400,fill:RED,small:true,quiet:true});
    k.text('100',82,18,{size:14,font:'DeJaVu Sans Mono',weight:700,fill:RED,small:true,quiet:true});
    k.text(label,0,-24,{size:13,font:'Montserrat',weight:800,fill:'#4a5a6a',small:true,quiet:true});
    // Live needle with subtle micro-tremor
    const tremor=(danger?1.8:.35)*Math.sin(k.t*43);
    const needleDeg=-152+(clamped/100)*124+tremor;
    const rad=needleDeg*Math.PI/180;
    k.line([[cx,cy],[cx+Math.cos(rad)*(r-8),cy+Math.sin(rad)*(r-8)]],RED,4.5);
    k.circle(cx,cy,11,BRASS,{stroke:INK,width:3});
    k.circle(cx,cy,4,INK);
    // Digital numeric readout bar
    k.rr(-114,50,228,40,6,'#090e14',{stroke:STEEL,width:2.5});
    const txt=`${clamped>=90?Math.round(clamped):clamped.toFixed(1)} dB`;
    k.text(txt,0,78,{size:26,font:'Courier 10 Pitch',weight:700,fill:danger?'#ff4d5a':'#8be9fd',small:true,quiet:true});
    // Warning LED
    k.circle(114,-74,7,danger?'#ff2a3a':'#2b3a4a',{stroke:INK,width:2});
    if(danger)k.circle(114,-74,16,'#ff2a3a',{alpha:.32});
  });
}

/** Crinkly silver foil mint wrapper in close-up; twist 0..1 animates the unwrap attempt. */
export function foilMint(k,x,y,{scale=1,twist=0,crinkle=0}={}){
  k.layer({x,y,scale},()=>{
    const t=clamp(twist);
    const jitter=crinkle*Math.sin(k.t*55)*3;
    // Left and right twisted foil tails
    for(const d of [-1,1]){
      k.layer({x:d*96,y:jitter*d,rot:d*(8+t*26)},()=>{
        k.poly([[0,-24],[d*92,-56],[d*104,-18],[d*86,0],[d*104,22],[d*90,56],[0,24]],
          k.lin(0,-50,0,50,'#eef4f8','#9db0c0','#dce6ee'),O);
        k.line([[d*16,-14],[d*76,-34]],'#ffffff',{width:3,alpha:.7});
        k.line([[d*18,12],[d*74,28]],'#54687a',{width:2.5,alpha:.6});
      });
    }
    // Central mint pillow
    k.rr(-102,-64,204,128,44,k.lin(-100,-64,100,64,'#f8fbff','#b4c5d4','#eef5fa'),O);
    k.rr(-84,-46,168,92,32,null,{stroke:'#ffffff',width:3,alpha:.65});
    // Crinkle facets
    k.poly([[-44,-54],[-8,-18],[-58,10]],'#ffffff',{alpha:.45});
    k.poly([[22,-48],[68,-12],[18,22]],'#7d92a6',{alpha:.35});
    k.text('MINT',0,10,{size:32,font:'Montserrat',weight:900,fill:'#2c465e',tracking:5,small:true,quiet:true});
    // Acoustic crinkle spikes when twisting
    if(crinkle>.05){
      for(let i=0;i<6;i++){
        const a=(i/6)*TAU+k.t*2.5,r1=122,r2=142+crinkle*28*Math.abs(Math.sin(k.t*19+i));
        k.line([[Math.cos(a)*r1,Math.sin(a)*r1*.68],[Math.cos(a)*r2,Math.sin(a)*r2*.68]],'#ff6b6b',{width:3,alpha:.7*crinkle});
      }
    }
  });
}

/** Crisp cream-and-red commuter rail paper ticket. */
export function paperTicket(k,x,y,{scale=1,rot=0}={}){
  k.layer({x,y,scale,rot},()=>{
    k.rr(-82,-42,164,84,6,'#f6f1e1',{stroke:INK,width:3});
    k.rect(-82,-42,164,18,RED);
    k.text('CENTRAL EXPRESS',0,-28,{size:11,font:'Montserrat',weight:800,fill:'#fff',small:true,quiet:true});
    k.text('CARRIAGE 4',0,4,{size:18,font:'Anton',weight:400,fill:INK,small:true,quiet:true});
    k.text('VALID ONE WAY',0,26,{size:11,font:'Courier 10 Pitch',weight:700,fill:'#4a5568',small:true,quiet:true});
  });
}

/** Heavy-duty tactical industrial Velcro wallet; open 0..1 peels the flap and exposes nylon hooks. */
export function velcroWallet(k,x,y,{scale=1,open=0,stress=0}={}){
  const u=clamp(open);
  const jx=stress*Math.sin(k.t*61)*2.5,jy=stress*Math.cos(k.t*47)*2.5;
  k.layer({x:x+jx,y:y+jy,scale},()=>{
    // Wallet main canvas body
    k.rr(-150,-86,300,196,16,k.lin(0,-86,0,110,'#3b4636','#252d22'),{stroke:INK,width:5});
    k.rr(-138,-74,276,172,10,null,{stroke:'#5a6953',width:2});
    // Paper ticket peeking out when flap opens
    if(u>.15)paperTicket(k,18,-78-u*38,{scale:.9,rot:-6});
    // Lower loop strip on wallet body
    k.rr(-126,18,252,44,5,'#14181d',{stroke:INK,width:2.5});
    for(let i=-116;i<=116;i+=12)k.circle(i,40,3,'#38414d');
    // Stretching interlocking nylon hooks & loops in the gap!
    if(u>.04){
      const gapY=mix(18,-62,u);
      const hooks=18;
      for(let i=0;i<hooks;i++){
        const hx=-110+i*(220/(hooks-1));
        const pull=Math.sin((i/hooks)*Math.PI)*u;
        const broken=u>.75&&i%3===0;
        if(!broken){
          k.line([[hx,24],[hx+Math.sin(k.t*30+i)*2*stress,gapY+8-pull*10]],'#ff4d5a',{width:2.8,alpha:.95});
          k.circle(hx,gapY+6-pull*10,3,'#ffe5ec');
        }
      }
    }
    // Upper peeling Velcro flap
    const flapTop=mix(-86,-168,u);
    const flapH=mix(152,110,u);
    k.rr(-150,flapTop,300,flapH,[16,16,10,10],k.lin(0,flapTop,0,flapTop+flapH,'#4b5944','#2e382a'),{stroke:INK,width:5});
    // Exposed underside hook strip as it lifts
    if(u>.08){
      k.rr(-126,flapTop+flapH-34,252,26,4,'#181d24',{stroke:INK,width:2});
      for(let i=-116;i<=116;i+=10)k.line([[i,flapTop+flapH-26],[i+3,flapTop+flapH-14]],'#8d99ae',2);
    }
    // Tactical patch on flap
    k.rr(-92,flapTop+20,184,42,5,'#141a14',{stroke:'#7c8f73',width:2});
    k.text('GRADE 9 VELCRO',0,flapTop+47,{size:18,font:'Anton',weight:400,fill:'#d8e2dc',tracking:1.5,small:true,quiet:true});
  });
}

/** Overhead brushed-steel train PA speaker; blast 0..1 radiates violent red soundwaves. */
export function paSpeaker(k,x,y,{scale=1,blast=0}={}){
  const b=clamp(blast);
  k.layer({x,y,scale},()=>{
    // Mounting bracket
    k.rect(-18,-105,36,44,'#2b3847',O);
    // Speaker housing
    k.poly([[-120,-64],[120,-64],[144,62],[-144,62]],k.lin(0,-64,0,62,'#5d7085','#2a3745'),{stroke:INK,width:5});
    k.rr(-112,-46,224,90,8,'#131b24',{stroke:INK,width:3});
    // Grille slats
    for(let gy=-34;gy<=34;gy+=11)k.rect(-98,gy,196,5,'#3c4e63');
    // Status LED
    k.circle(100,-54,6,b>.1?'#ff2a3a':'#34495e',{stroke:INK,width:2});
    // Concentric shockwaves when blaring
    if(b>.02){
      for(let i=0;i<5;i++){
        const phase=((k.t*3.2+i/5)%1);
        const r=80+phase*340;
        k.arc(0,48,r,20,160,{stroke:i%2?'#ff4d5a':'#fff1cf',width:mix(12,3,phase),alpha:(1-phase)*b*.9});
      }
    }
  });
}

/** Noir espionage title lockup for THE QUIET CAR with dossier styling. */
export function noirTitle(k,x,y,{u=1,sub='Speak softly. Do not open the mint.'}={}){
  const a=clamp(u);
  k.layer({x,y,alpha:a},()=>{
    k.rr(-390,-130,780,248,6,'#070c12',{alpha:.82,stroke:'#2b3d52',width:2.5});
    k.rect(-360,-94,720,4,RED);
    k.text('CARRIAGE 4  /  COMMUTER DOSSIER',0,-104,{size:17,font:'Courier 10 Pitch',weight:700,fill:'#9db4c8',tracking:3,small:true,quiet:true});
    k.text('THE QUIET CAR',0,10,{size:108,font:'Anton',weight:400,fill:CREAM,tracking:6,stroke:INK,width:8});
    k.rect(-360,34,720,3,RED);
    k.text(sub,0,82,{size:28,font:'Lora',italic:true,weight:400,fill:'#cfdbe6'});
  });
}
