// Reusable art for APPRAISAL NIGHTMARE (antique-roadshow-scam):
// daytime TV broadcast graphics, appraisal desk, valuation banners, and absurd artifacts.
import {clamp,mix,rnd,TAU,ease} from '../cine.mjs';
import {place} from '../../assets/index.mjs';

const INK='#1f140d';
const GOLD='#e5b84b';
const GOLD_DARK='#9b701d';
const BURGUNDY='#6c1824';
const CREAM='#f7eed6';

// Upper-right live daytime TV broadcast bug; stays in y 18..86 so it never touches subtitles or top-left RizzTV bug.
export function broadcastBug(k,{segment='',live=true}={}){
  const pulse=.55+.45*Math.sin(k.t*4.5);
  k.layer({x:1254,y:22},()=>{
    k.rr(-332,0,332,42,8,'#1a0d10d9',{stroke:GOLD,width:2});
    if(live){
      k.circle(-310,21,7,'#e5322d',{alpha:pulse});
      k.text('LIVE',-295,28,{size:19,weight:800,fill:'#ff6b61',align:'left',quiet:true});
      k.rect(-244,8,2,26,GOLD,{alpha:.55});
      k.text('TREASURES IN YOUR ATTIC',-232,27,{size:17,font:'Cardo',weight:700,fill:CREAM,align:'left',small:true,quiet:true});
    }else{
      k.text('TREASURES IN YOUR ATTIC',-166,27,{size:18,font:'Cardo',weight:700,fill:CREAM,align:'center',small:true,quiet:true});
    }
    if(segment){
      k.rr(-240,48,240,28,6,'#52131ed9',{stroke:GOLD_DARK,width:1.5});
      k.text(segment,-120,67,{size:16,weight:700,fill:GOLD,align:'center',small:true,quiet:true});
    }
  });
}

// Ornate mahogany and burgundy-velvet appraisal table; keeps y >= 550 dark and free of lettering for subtitles.
export function appraisalDesk(k,{y=470,label='APPRAISAL DESK'}={}){
  // Velvet cloth drape on top surface
  k.rect(-40,y,1360,46,k.lin(0,y,0,y+46,'#8d2232','#57111c'),{stroke:INK,width:4});
  // Gold braided fringe along front lip
  k.rect(-40,y+40,1360,10,k.lin(0,y+40,0,y+50,GOLD,GOLD_DARK),{stroke:INK,width:2});
  // Deep mahogany front apron extending below frame (solid dark tone in subtitle band y >= 550)
  k.rect(-40,y+50,1360,760-y,k.lin(0,y+50,0,720,'#462213','#1b0c06'),{stroke:INK,width:4});
  // Subtle recessed wood moulding panels (kept dim so captions stay crisp)
  for(let i=0;i<4;i++){
    k.rr(48+i*306,y+68,266,110,8,null,{stroke:'#6e3b1f',width:3,alpha:.38});
  }
  if(label&&y<475){
    const w=Math.max(220,k.measure(label,{size:20,font:'Cardo'})+34);
    k.rr(640-w/2,y+60,w,32,5,k.lin(0,y+60,0,y+92,GOLD,'#b68424'),{stroke:INK,width:2.5});
    k.text(label,640,y+82,{size:20,font:'Cardo',weight:700,fill:INK,quiet:true});
  }
}

// Prestige valuation card placed in upper-right/upper-center (y 105..220), never colliding with subtitles.
export function valuationBanner(k,label,amount,{x=980,y=158,start=0,sub='',revised='',accent=GOLD}={}){
  const u=k.p(start,start+.42,'back');
  if(u<=.01)return;
  k.layer({x,y,scale:u,alpha:clamp(u*1.4)},()=>{
    k.rr(-225,-62,450,126,12,'#190d10ee',{stroke:accent,width:4});
    k.rr(-215,-52,430,106,8,null,{stroke:GOLD_DARK,width:1.5,alpha:.7});
    k.text(label.toUpperCase(),0,-26,{size:19,weight:700,fill:GOLD,tracking:2,quiet:true});
    k.text(amount,0,26,{size:52,font:'Anton',weight:400,fill:CREAM,stroke:INK,width:5,quiet:true});
    if(sub)k.text(sub,0,50,{size:17,font:'Lora',italic:true,fill:'#e9cfa0',small:true,quiet:true});
    if(revised){
      k.line([[-155,14],[155,4]],'#d93228',7);
      k.layer({x:130,y:-44,rot:8},()=>{
        k.rr(-84,-20,168,38,6,'#b8221a',{stroke:CREAM,width:2.5});
        k.text(revised,0,6,{size:20,font:'Anton',weight:400,fill:CREAM,quiet:true});
      });
    }
  });
}

// Faded 1994 translucent plastic food tub ("BurpSeal '94") with marinara stains; origin at bottom centre.
export function mingTub(k,x,y,s=1,{flipped=false,glow=0}={}){
  k.layer({x,y,scale:s},()=>{
    const c=k.ctx;
    if(glow)k.circle(0,-65,160,k.rad(0,-65,160,'#ffd985aa','#ffd98500'),{alpha:glow});
    if(flipped){
      // Bottom of tub tilted toward camera showing embossed "BURPSEAL 1994"
      k.rr(-108,-146,216,136,26,k.lin(-100,-140,100,-10,'#f2c9a0','#df9c6c'),{stroke:INK,width:4});
      k.rr(-88,-128,176,100,18,'#e8ad7f',{stroke:'#b87144',width:3});
      k.ellipse(0,-78,52,26,'#c9582a',{alpha:.42});
      k.text('BURPSEAL',0,-86,{size:23,font:'Anton',weight:400,fill:'#7b3a1c',quiet:true});
      k.text('EST. 1994 · MICROWAVE SAFE',0,-58,{size:14,weight:700,fill:'#7b3a1c',small:true,quiet:true});
      return;
    }
    // Translucent stained plastic tub body
    c.beginPath();
    c.moveTo(-98,-112);c.lineTo(98,-112);c.lineTo(78,-8);
    c.quadraticCurveTo(0,8,-78,-8);c.closePath();
    k.ink(k.lin(0,-112,0,0,'#f7dfbe','#df9a63'),{stroke:INK,width:4});
    // Spaghetti-sauce orange patina inside
    c.beginPath();
    c.moveTo(-88,-82);c.quadraticCurveTo(0,-68,88,-84);
    c.lineTo(74,-12);c.quadraticCurveTo(0,2,-74,-12);c.closePath();
    k.ink('#d95a26',{alpha:.55});
    // Specular plastic sheen
    k.poly([[-72,-104],[-46,-104],[-36,-18],[-56,-18]],'#ffffff',{alpha:.32});
    // Warped teal snap-on lid (slightly askew)
    k.layer({x:6,y:-118,rot:-4},()=>{
      k.rr(-110,-18,220,26,9,k.lin(0,-18,0,8,'#49b8aa','#267d73'),{stroke:INK,width:4});
      k.rr(-96,-24,192,10,5,'#6fd3c6',{stroke:INK,width:2.5});
      // Corner pull tab
      k.rr(88,-14,32,16,6,'#3a9f92',{stroke:INK,width:3});
    });
  });
}

// Slightly chewed yellow rubber chicken signed "Dave" in black marker; origin at bottom centre.
export function rubberChicken(k,x,y,s=1,{squeeze=0,rot=0}={}){
  k.layer({x,y,scale:s,rot},()=>{
    const c=k.ctx;
    const sq=clamp(squeeze);
    // Feet sticking out left
    for(const dy of [-10,10]){
      k.line([[-96,-26+dy],[-138,-32+dy]],'#e8a620',9);
      k.line([[-138,-32+dy],[-154,-44+dy]],'#e8a620',5);
      k.line([[-138,-32+dy],[-156,-28+dy]],'#e8a620',5);
    }
    // Plump rubber belly (squishes when squeezed)
    k.layer({sx:1+sq*.08,sy:1-sq*.18},()=>{
      k.ellipse(-18,-44,86,44,k.lin(-20,-90,-20,0,'#ffe14d','#e09f1f'),{stroke:INK,width:4});
      // Rubber wing flap
      k.ellipse(-28,-46,36,16,'#f4c430',{stroke:INK,width:3,rot:-12});
      // Smudged marker signature "Dave"
      k.layer({x:2,y:-36,rot:-9},()=>{
        k.text('Dave',0,6,{size:28,font:'Comic Relief',weight:700,fill:'#1c1c26',quiet:true});
        k.line([[-32,12],[34,10]],'#1c1c26',2.5,{alpha:.7});
      });
    });
    // Long floppy neck with dog tooth marks
    c.beginPath();
    c.moveTo(46,-54);c.bezierCurveTo(88,-74,98,-128,118,-154);
    c.lineTo(142,-142);c.bezierCurveTo(124,-108,114,-56,64,-24);c.closePath();
    k.ink(k.lin(46,-154,142,-24,'#ffe14d','#d8961c'),{stroke:INK,width:4});
    // Chewed bite marks on neck
    for(const [bx,by] of [[86,-92],[96,-106],[104,-82]]){
      k.circle(bx,by,5.5,'#b97414',{stroke:INK,width:2});
    }
    // Goofy panicked head + red comb + beak
    k.layer({x:132,y:-154,rot:-10+sq*16},()=>{
      // Red comb
      for(let i=0;i<3;i++)k.circle(-12+i*11,-24-Math.sin(i)*5,10,'#d93126',{stroke:INK,width:3});
      k.ellipse(0,0,26,22,'#ffe14d',{stroke:INK,width:4});
      // Bulging eye
      k.circle(6,-4,11,'#ffffff',{stroke:INK,width:3});
      k.circle(9,-4,4.5,INK);
      // Open screaming beak
      k.poly([[20,-8],[58,-14-sq*14],[22,4]],'#e85324',{stroke:INK,width:3});
      k.poly([[20,4],[54,14+sq*16],[16,12]],'#c93f18',{stroke:INK,width:3});
      if(sq>.2)k.ellipse(26,3,8,6+sq*6,'#7a1212');
    });
  });
}

// Scorched slice of toast bearing the stern portrait of Barnaby's ex-boss Reginald Crump.
export function bossToast(k,x,y,s=1,{caption='UNIMPRESSIVE',glow=.7,rot=0}={}){
  k.layer({x,y,scale:s,rot},()=>{
    const c=k.ctx;
    if(glow>0){
      k.circle(0,-72,115,k.rad(0,-72,115,'#66ff9988','#66ff9900'),{alpha:glow});
    }
    // Toast crust silhouette
    c.beginPath();
    c.moveTo(-66,0);c.lineTo(-66,-98);
    c.bezierCurveTo(-78,-132,-38,-148,0,-144);
    c.bezierCurveTo(38,-148,78,-132,66,-98);
    c.lineTo(66,0);c.closePath();
    k.ink(k.lin(0,-144,0,0,'#c68a46','#8d5220'),{stroke:'#3d1f0a',width:5});
    // Inner toasted bread face
    k.rr(-54,-128,108,116,18,k.lin(0,-128,0,-12,'#e5b776','#b6793b'));
    // Burned portrait of Reginald Crump (stern comb-over, bushy brows, monocle, frown)
    const BURN='#2f1708';
    k.ellipse(0,-72,36,44,'#6b3b18',{alpha:.55});
    // Comb-over hair
    k.arc(0,-94,30,-75,75,{stroke:BURN,width:6});
    k.line([[-24,-102],[18,-108]],BURN,5);
    k.line([[-20,-96],[22,-100]],BURN,4);
    // Angry eyebrows
    k.line([[-24,-84],[-6,-78]],BURN,5);
    k.line([[24,-84],[6,-78]],BURN,5);
    // Eyes + monocle on right eye
    k.circle(-14,-70,4.5,BURN);
    k.circle(14,-70,4.5,BURN);
    k.circle(14,-70,12,null,{stroke:BURN,width:3});
    k.line([[26,-68],[32,-42]],BURN,2);
    // Stern moustache + frown
    k.poly([[-18,-52],[0,-56],[18,-52],[14,-44],[-14,-44]],BURN);
    k.arc(0,-34,14,-55,55,{stroke:BURN,width:4});
    if(caption){
      k.text(caption,0,-16,{size:13,font:'Anton',weight:400,fill:BURN,small:true,quiet:true});
    }
  });
}

// Petrified 12-year-old meatloaf masquerading as a "priceless meteorite"; sliced 0..1 exposes peas & foil pan.
export function meatloafRock(k,x,y,s=1,{sliced=0,shimmer=0}={}){
  k.layer({x,y,scale:s},()=>{
    const c=k.ctx;
    if(shimmer>0){
      k.circle(0,-70,175,k.rad(0,-70,175,'#a8c8ff99','#a8c8ff00'),{alpha:shimmer});
    }
    const sl=clamp(sliced);
    // 2014 crinkled aluminum foil pan peeking out once revealed
    if(sl>.05){
      k.layer({alpha:sl},()=>{
        k.poly([[-132,-12],[132,-12],[118,12],[-118,12]],k.lin(-130,0,130,0,'#c9d1d8','#7e8891','#dce3ea'),{stroke:INK,width:3});
        k.text('2014',0,6,{size:16,font:'Courier 10 Pitch',weight:700,fill:'#2c333a',small:true,quiet:true});
      });
    }
    // Gnarled dark crusty meteorite/meatloaf loaf
    c.beginPath();
    c.moveTo(-118,-10);
    c.bezierCurveTo(-132,-88,-82,-142,-10,-146);
    c.bezierCurveTo(68,-150,126,-96,118,-10);
    c.quadraticCurveTo(0,8,-118,-10);c.closePath();
    k.ink(k.lin(0,-148,0,0,'#4f342b','#2a1a16'),{stroke:INK,width:5});
    // Craters / burnt glaze patches
    for(const [cx,cy,rx,ry] of [[-58,-76,22,13],[18,-108,26,14],[62,-62,20,12],[-12,-50,24,11]]){
      k.ellipse(cx,cy,rx,ry,'#231310',{stroke:'#6a4538',width:2});
    }
    // Dried ketchup glaze streak along top ridge
    c.beginPath();
    c.moveTo(-76,-106);c.quadraticCurveTo(-10,-136,70,-102);
    c.quadraticCurveTo(10,-94,-76,-106);c.closePath();
    k.ink('#7e2017',{alpha:.8});
    // Sliced cross-section showing fossilized green peas and onion flecks
    if(sl>.05){
      k.layer({x:mix(0,56,sl),y:mix(0,-6,sl),rot:sl*10,alpha:sl},()=>{
        k.ellipse(36,-62,48,54,'#8f573d',{stroke:'#3a1e15',width:5});
        k.ellipse(36,-62,38,44,'#a86e52');
        // Fossilized garden peas
        for(const [px,py] of [[20,-80],[44,-74],[28,-54],[52,-46],[22,-38],[46,-60]]){
          k.circle(px,py,6.5,'#5e8f3b',{stroke:'#2b4a18',width:2});
          k.circle(px-2,py-2,2,'#a7d67e');
        }
        // Diced onion specks
        for(const [ox,oy] of [[34,-90],[14,-62],[48,-82],[36,-34]]){
          k.rr(ox,oy,7,5,2,'#efe5c8',{alpha:.85});
        }
      });
    }
  });
}

// Barnaby's daydream: an ornate Ming Dynasty cobalt vase and a gleaming heirloom sword on a museum plinth.
export function mingFantasy(k,x,y,s=1,{alpha=1}={}){
  k.layer({x,y,scale:s,alpha},()=>{
    const c=k.ctx;
    k.circle(0,-130,190,k.rad(0,-130,190,'#ffe7a0aa','#ffe7a000'));
    place(k,'prop.museum-plinth',0,10,{scale:.55});
    // Ornate cobalt-and-white Ming vase
    c.beginPath();
    c.moveTo(-36,-106);c.bezierCurveTo(-76,-150,-64,-218,-26,-236);
    c.lineTo(-32,-268);c.lineTo(32,-268);c.lineTo(26,-236);
    c.bezierCurveTo(64,-218,76,-150,36,-106);c.closePath();
    k.ink(k.lin(-55,-200,55,-160,'#ffffff','#dbe7f7','#a8c1e2'),{stroke:INK,width:4});
    // Cobalt dragon wave bands
    for(const by of [-228,-178,-132]){
      k.ellipse(0,by,by===-178?48:32,9,null,{stroke:'#1c4796',width:6});
    }
    k.circle(0,-178,18,null,{stroke:'#1c4796',width:4});
    // Heirloom broadsword angled behind vase
    k.layer({x:70,y:-150,rot:28},()=>{
      k.poly([[-7,-120],[0,-152],[7,-120],[7,35],[-7,35]],k.lin(-7,0,7,0,'#f4f7fb','#8b99a8'),{stroke:INK,width:3});
      k.rr(-32,30,64,12,4,GOLD,{stroke:INK,width:3});
      k.rr(-7,42,14,34,4,'#6d1a26',{stroke:INK,width:3});
      k.circle(0,80,10,GOLD,{stroke:INK,width:3});
    });
  });
}

// Brass jeweller's magnifying glass for theatrical antique inspections.
export function magnifier(k,x,y,s=1,{rot=-24}={}){
  k.layer({x,y,scale:s,rot},()=>{
    k.rr(-10,48,20,96,8,'#4f2714',{stroke:INK,width:4});
    k.rr(-12,42,24,14,4,GOLD,{stroke:INK,width:3});
    k.circle(0,0,50,'#d7f0ff',{alpha:.32});
    k.arc(-12,-14,28,-70,10,{stroke:'#ffffff',width:6,alpha:.65});
    k.circle(0,0,50,null,{stroke:GOLD,width:11});
    k.circle(0,0,55,null,{stroke:INK,width:3});
  });
}

// Hand-lettered studio cue card held up by Floor Director Wen.
export function cueCard(k,x,y,text,{s=1,rot=-4,color='#1d1714'}={}){
  k.layer({x,y,scale:s,rot},()=>{
    const w=Math.max(230,k.measure(text,{size:34,font:'Anton'})+44);
    k.rr(-w/2,-46,w,92,8,'#faf4e4',{stroke:INK,width:4});
    k.line([[-w/2+14,-30],[w/2-14,-30]],'#d6c9aa',2);
    k.text(text,0,12,{size:34,font:'Anton',weight:400,fill:color,quiet:true});
  });
}

// Animated beads of nervous sweat around Barnaby's brow.
export function sweatBeads(k,x,y,r,{n=6,seed=7,speed=.42}={}){
  for(let i=0;i<n;i++){
    const u=(k.t*speed*(.65+rnd(i,seed))+rnd(i,seed+1))%1;
    const side=i%2?1:-1;
    const px=x+side*r*(.35+rnd(i,seed+2)*.65);
    const py=y-r*.9+u*r*1.85;
    const d=r*(.065+rnd(i,seed+3)*.045)*Math.min(1,u*5);
    const c=k.ctx;
    c.beginPath();
    c.moveTo(px,py-d*2.2);
    c.bezierCurveTo(px+d*.3,py-d,px+d,py-d*.4,px+d,py);
    c.arc(px,py,d,0,Math.PI);
    c.bezierCurveTo(px-d,py-d*.4,px-d*.3,py-d,px,py-d*2.2);
    c.closePath();
    k.ink('#d8f3ffcc',{stroke:'#4c7f99',width:Math.max(1,d*.18)});
    k.circle(px-d*.3,py-d*.2,d*.25,'#ffffff');
  }
}
