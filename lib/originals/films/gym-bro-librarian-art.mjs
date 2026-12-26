// Reusable art helpers for SHUSH & LIFT (gym-bro-librarian).
import {clamp,mix,ease,rnd,TAU} from '../cine.mjs';

// Top-right live decibel meter HUD (kept well above the y >= 550 subtitle zone).
export function decibelHud(k,{db=22.4,limit=35,zone='MAIN READING ROOM',whisper=false}={}){
  const ratio=clamp(db/limit,0,1.08);
  const danger=db>=33.5,warn=db>=30;
  const barCol=danger?'#ff5a36':warn?'#facc15':'#a3e635';
  const pulse=danger?(.75+.25*Math.sin(k.t*10)):1;
  k.layer({x:972,y:16},()=>{
    k.rr(0,0,288,82,10,'#0e1510d8',{stroke:danger?'#ff5a36':'#a3e63588',width:danger?2.5:1.5});
    k.text(zone,14,22,{size:13,font:'Courier 10 Pitch',weight:700,fill:'#cbd5e1',align:'left',quiet:true,small:true});
    k.text(`${db.toFixed(1)} dB`,14,52,{size:28,font:'Anton',weight:400,fill:barCol,align:'left',quiet:true,alpha:pulse});
    k.text(`/ ${limit} dB MAX`,126,50,{size:14,font:'Courier 10 Pitch',weight:700,fill:'#94a3b8',align:'left',quiet:true,small:true});
    // Segmented decibel meter bar
    const segs=16,bw=14,gap=2.2;
    for(let i=0;i<segs;i++){
      const lit=(i+1)/segs<=ratio;
      const sc=i>=13?'#ff5a36':i>=10?'#facc15':'#a3e635';
      k.rr(14+i*(bw+gap),61,bw,11,2,lit?sc:'#1e293b',{alpha:lit?1:.45});
    }
    if(whisper){
      k.rr(200,8,76,20,5,'#a3e63526',{stroke:'#a3e635',width:1});
      k.text('WHISPER',238,22,{size:12,font:'Courier 10 Pitch',weight:700,fill:'#a3e635',quiet:true,small:true});
    }
  });
}

// Vintage brass-and-mahogany library plaque with acid-lime gym tape stuck across it.
export function shushSign(k,x,y,{scale=1,rot=0,top='QUIET PLEASE',bottom='NO GRUNTING ABOVE 35 dB'}={}){
  k.layer({x,y,scale,rot},()=>{
    k.rr(-150,-54,300,108,10,'#3b2014',{stroke:'#d4a24c',width:4});
    k.rr(-140,-44,280,88,6,'#522d1c',{stroke:'#8b5a2b',width:1.5});
    k.text(top,0,-10,{size:24,font:'GFS Baskerville',weight:700,fill:'#f7e6c4',quiet:true});
    // Acid-lime gym tape slapped diagonally across the lower half
    k.layer({y:22,rot:-2.5},()=>{
      k.rr(-136,-17,272,34,4,'#a3e635',{stroke:'#1a2e05',width:2});
      k.text(bottom,0,6,{size:16,font:'Anton',weight:400,fill:'#0f1a04',quiet:true,small:true});
    });
  });
}

// Silent lifting chalk / archival dust cloud drifting gently upward.
export function chalkCloud(k,x,y,{progress=.5,scale=1,seed=1}={}){
  const p=clamp(progress,0,1);
  if(p<=0||p>=1)return;
  const alpha=Math.sin(p*Math.PI)*.78;
  k.layer({x,y,scale,alpha},()=>{
    for(let i=0;i<14;i++){
      const ang=rnd(i,seed)*TAU;
      const dist=(18+rnd(i,seed+3)*72)*ease.out(p);
      const cx=Math.cos(ang)*dist;
      const cy=Math.sin(ang)*dist*.55-p*48;
      const r=(10+rnd(i,seed+7)*18)*(0.6+p*.7);
      k.circle(cx,cy,r,'#f8fafc',{alpha:.42*(1-p*.45)});
    }
  });
}

// Stack of leather-bound gold-embossed encyclopedia volumes.
export function encyclopediaStack(k,x,y,{count=8,scale=1,tilt=0,strapped=false}={}){
  const palette=['#6b1d1d','#1d3b2a','#1e3054','#4a2511','#3d1f47','#5c3a17'];
  k.layer({x,y,scale,rot:tilt},()=>{
    const bh=18;
    for(let i=0;i<count;i++){
      const w=118+(i%3)*8-((i%2)*4);
      const ox=(rnd(i,19)-.5)*10;
      const by=-(i+1)*bh;
      const col=palette[i%palette.length];
      k.rr(-w/2+ox,by,w,bh-1.5,3,col,{stroke:'#1c1008',width:1.4});
      // Gilt page edges and spine ribs
      k.rect(-w/2+ox+8,by+3,w-16,2.5,'#e5c158',{alpha:.85});
      k.rect(-w/2+ox+8,by+bh-6,w-16,2,'#e5c158',{alpha:.7});
      k.rect(-w/2+ox+22,by+2,3,bh-5,'#d4a24c');
      k.rect(w/2+ox-25,by+2,3,bh-5,'#d4a24c');
    }
    if(strapped){
      const totalH=count*bh;
      k.rect(-42,-totalH-3,12,totalH+6,'#a3e635',{stroke:'#1a2e05',width:1.5});
      k.rect(30,-totalH-3,12,totalH+6,'#a3e635',{stroke:'#1a2e05',width:1.5});
    }
  });
}

// Showstopper prop: oak-and-brass barbell loaded with 32 Unabridged Encyclopaedia volumes (A-M / N-Z).
export function encyclopediaBarbell(k,x,y,{scale=1,bend=0,rot=0,chalk=false}={}){
  k.layer({x,y,scale,rot},()=>{
    const c=k.ctx;
    // Flexing brass-and-oak bar
    c.save();
    c.beginPath();
    c.moveTo(-225,bend*14);
    c.quadraticCurveTo(0,-bend*18,225,bend*14);
    c.lineWidth=13;
    c.lineCap='round';
    c.strokeStyle='#8c6239';
    c.stroke();
    c.lineWidth=4;
    c.strokeStyle='#e5c158';
    c.stroke();
    c.restore();

    // Knurled acid-lime grip wraps
    k.rr(-88,-8-bend*6,36,16,4,'#a3e635',{stroke:'#1a2e05',width:1.5});
    k.rr(52,-8-bend*6,36,16,4,'#a3e635',{stroke:'#1a2e05',width:1.5});

    // Left & right 16-volume strapped encyclopedia crates (A-M and N-Z)
    const drawCrate=(sx,label)=>{
      k.layer({x:sx,y:bend*13},()=>{
        // Brass collar clamp
        k.rr(sx<0?56:-72,-14,16,28,3,'#d4a24c',{stroke:'#3b240c',width:1.8});
        // Mahogany carrier frame
        k.rr(-58,-64,116,128,8,'#3a1f12',{stroke:'#d4a24c',width:3});
        // 8 visible leather spines stacked in 2 tiers (= 16 volumes per side)
        const cols=['#7a1f1f','#1e3f2b','#1e335c','#542b14','#442152','#6b441a','#244242','#5e1a2a'];
        for(let row=0;row<2;row++){
          for(let i=0;i<8;i++){
            const bx=-48+i*12,by=-54+row*54;
            k.rect(bx,by,10.5,48,cols[(i+row*3)%cols.length],{stroke:'#140b06',width:1});
            k.rect(bx+1.5,by+6,7.5,3,'#e5c158');
            k.rect(bx+1.5,by+38,7.5,2.5,'#e5c158');
          }
        }
        // Heavy lime-green lifting strap & badge
        k.rect(-58,-9,116,18,'#a3e635',{stroke:'#1a2e05',width:1.5});
        k.text(label,0,5,{size:14,font:'Anton',weight:400,fill:'#0f1a04',quiet:true,small:true});
      });
    };
    drawCrate(-182,'VOLS A–M · 24 KG');
    drawCrate(182,'VOLS N–Z · 24 KG');

    if(chalk){
      chalkCloud(k,-70,-16,{progress:(k.t*0.7)%1,scale:.8,seed:4});
      chalkCloud(k,70,-16,{progress:((k.t*0.7)+.45)%1,scale:.8,seed:9});
    }
  });
}

// Digital chrome-and-lime stopwatch overlay for the Book-Return Sprint trials.
export function stopwatchOverlay(k,x,y,{seconds=0,split='TIPTOE SPRINT',scale=1}={}){
  const s=Math.max(0,seconds);
  const mins=Math.floor(s/60);
  const secs=Math.floor(s%60);
  const hund=Math.floor((s%1)*100);
  const str=`${String(mins).padStart(2,'0')}:${String(secs).padStart(2,'0')}.${String(hund).padStart(2,'0')}`;
  k.layer({x,y,scale},()=>{
    // Top crown button
    k.rr(-16,-78,32,20,5,'#94a3b8',{stroke:'#1e293b',width:2});
    k.rr(-24,-84,48,10,4,'#a3e635',{stroke:'#1a2e05',width:1.8});
    // Outer bezel
    k.circle(0,0,66,'#334155',{stroke:'#e2e8f0',width:4});
    k.circle(0,0,55,'#0f172a',{stroke:'#a3e635',width:2.5});
    // LCD readout
    k.rr(-44,-22,88,36,6,'#182914',{stroke:'#a3e63588',width:1.5});
    k.text(str,0,4,{size:20,font:'Courier 10 Pitch',weight:700,fill:'#a3e635',quiet:true,small:true});
    k.text(split,0,32,{size:10,font:'Anton',weight:400,fill:'#cbd5e1',quiet:true,small:true});
  });
}

// Trembling whisper speech callout placed in the upper frame for Coach Brick's terrified whispers.
export function whisperBubble(k,x,y,{text='(feel the dewey burn)',scale=1,tremble=1}={}){
  const jx=Math.sin(k.t*43)*2.2*tremble;
  const jy=Math.cos(k.t*37)*1.6*tremble;
  k.layer({x:x+jx,y:y+jy,scale},()=>{
    const w=Math.max(220,text.length*11.5+44);
    const c=k.ctx;
    c.save();
    c.setLineDash([7,5]);
    k.rr(-w/2,-28,w,56,16,'#101912e0',{stroke:'#a3e635',width:2.5});
    c.restore();
    // Little quiet-pointer triangle
    k.poly([[-12,28],[0,42],[12,28]],'#101912e0');
    k.text(text,0,7,{size:21,font:'Lora',italic:true,weight:700,fill:'#d9f99d',quiet:true});
  });
}

// Mahogany library shelf retrofitted as a Dewey Decimal squat rack.
export function deweyRack(k,x,y,{scale=1,code='500–599',label='HEAVY SCIENCE'}={}){
  k.layer({x,y,scale},()=>{
    // Upright mahogany frame
    k.rr(-130,-310,260,310,6,'#3d2113',{stroke:'#1f1008',width:3});
    k.rect(-116,-294,232,278,'#26130a');
    // 4 shelves of books
    const cols=['#7a1f1f','#1e3f2b','#1d3557','#6b441a','#4a235a','#5c3317'];
    for(let row=0;row<4;row++){
      const sy=-235+row*68;
      k.rect(-116,sy,232,9,'#5c3317');
      for(let i=0;i<12;i++){
        const bh=40+(i*7+row*11)%16;
        k.rect(-110+i*18.5,sy-bh,16,bh,cols[(i+row*2)%cols.length],{stroke:'#140b06',width:1});
        k.rect(-107+i*18.5,sy-bh+6,10,2.5,'#e5c158',{alpha:.75});
      }
    }
    // Gym J-hook steel pegs bolted to the uprights
    k.rr(-138,-175,18,32,3,'#94a3b8',{stroke:'#1e293b',width:2});
    k.rr(120,-175,18,32,3,'#94a3b8',{stroke:'#1e293b',width:2});
    // Top Dewey / Gym header plate
    k.rr(-118,-342,236,38,6,'#1a2e05',{stroke:'#a3e635',width:2.5});
    k.text(`${code} · ${label}`,0,-317,{size:17,font:'Anton',weight:400,fill:'#a3e635',quiet:true,small:true});
  });
}

// Official Oakhollow Public Library PR (Personal Record) Card.
export function libraryCardBadge(k,x,y,{scale=1,patron='ETHEL M.',pr='32 VOLUMES · 34.9 dB',stamped=false,stampAt=0}={}){
  k.layer({x,y,scale},()=>{
    k.rr(-155,-95,310,190,10,'#f8f1dc',{stroke:'#8b5a2b',width:3.5});
    k.rect(-155,-60,310,6,'#a3e635');
    k.text('OAKHOLLOW PUBLIC LIBRARY',0,-70,{size:17,font:'Anton',weight:400,fill:'#2c1a0e',quiet:true,small:true});
    k.text('SILENT PR RECORD CARD',0,-34,{size:15,font:'Courier 10 Pitch',weight:700,fill:'#4d7c0f',quiet:true,small:true});
    k.text(`PATRON: ${patron}`,0,4,{size:20,font:'Courier 10 Pitch',weight:700,fill:'#1e293b',quiet:true});
    k.text(pr,0,38,{size:22,font:'Anton',weight:400,fill:'#14532d',quiet:true});
    // Ruled checkout lines
    for(let i=0;i<2;i++)k.line([[-132,58+i*18],[132,58+i*18]],'#cbd5e1',1.5);
    if(stamped){
      const u=stampAt?k.p(stampAt,stampAt+.22,'back'):1;
      k.layer({x:48,y:44,rot:-14,scale:mix(2.1,1,u),alpha:u},()=>{
        k.rr(-82,-22,164,44,6,'#15803d22',{stroke:'#15803d',width:3.5});
        k.text('SILENT PR!',0,8,{size:24,font:'Anton',weight:400,fill:'#15803d',quiet:true});
      });
    }
  });
}

// Close-up resume insert showing Linda's hiring mix-up ("M.S. IN HEAVY LIFTING" vs "M.L.S.").
export function resumeDoc(k,x,y,{scale=1,rot=0}={}){
  k.layer({x,y,scale,rot},()=>{
    k.rr(-130,-165,260,330,8,'#fbf8ee',{stroke:'#94a3b8',width:2.5});
    k.text('COACH BRICK',0,-128,{size:26,font:'Anton',weight:400,fill:'#0f172a',quiet:true});
    k.text('APPLICANT — HEAD LIBRARIAN',0,-104,{size:13,font:'Courier 10 Pitch',weight:700,fill:'#475569',quiet:true,small:true});
    k.line([[-105,-90],[105,-90]],'#cbd5e1',2);
    // Highlighted degree line
    k.rr(-110,-72,220,40,5,'#bef264',{alpha:.85});
    k.text('M.S. HEAVY LIFTING',0,-46,{size:20,font:'Anton',weight:400,fill:'#1a2e05',quiet:true});
    // Fake body lines
    for(let i=0;i<5;i++){
      k.rr(-104,-14+i*24,160+(i%2)*42,9,3,'#cbd5e1');
    }
    // Red circle around "M.S." with Linda's scribbled note
    k.rr(-96,112,192,34,6,'#dcfce7',{stroke:'#15803d',width:2});
    k.text('HIRED! (M.L.S.?)',0,135,{size:18,font:'Anton',weight:400,fill:'#15803d',quiet:true});
  });
}
