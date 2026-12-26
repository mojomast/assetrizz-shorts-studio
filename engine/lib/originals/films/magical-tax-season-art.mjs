import {TAU,clamp,mix,rnd} from '../../commercials/kit.mjs';

export const INK='#201039', GOLD='#ffe465', PINK='#ff429e', MINT='#58ffdd', WHITE='#fff5e4';
export const TYPE='DejaVu Sans';
export const colors={k:[PINK,'#a72b79',GOLD],m:[MINT,'#247cb0','#c5faff']};
const edge={stroke:INK,width:5};
const spin=(x,y,r,a)=>[x+r*Math.cos(a),y+r*Math.sin(a)];

// Slanted show lettering with hard ink and an offset print shadow.
export function display(k,word,x,y,size,{fill=WHITE,max=1140,align='center',width=8,...opts}={}){
  k.text(word,x,y,{font:TYPE,weight:900,italic:true,fill,max,align,stroke:INK,width,shadow:[5,6,0,INK],size,...opts});
}

// Alternating tapered radial ink and translation streaks for fast moves.
export function speed(k,x,y,{base='#4323af',ray='#8260ff',ink='#f3caff',parallel=false,dir=1}={}){
  k.bg(base);
  if(parallel){
    for(let i=0;i<32;i++){
      const yy=rnd(i,2)*770-25, xx=((rnd(i)*2200+k.t*1000*dir)%2200+2200)%2200-450;
      const n=70+390*rnd(i,3);
      k.poly([[xx,yy],[xx+n,yy-10],[xx+n*.28,yy+2]],i%4?ray:ink);
    }
  }else{
    for(let i=0;i<38;i++){
      const a=(i+rnd(i,8)*.65)/38*TAU,r=130+330*rnd(i,4)+28*Math.sin(k.t*12+i);
      k.poly([spin(x,y,r,a),spin(x,y,1570,a-.012),spin(x,y,1570,a+.022+rnd(i,3)*.028)],i%5?ray:ink);
    }
  }
}

// An offset double ring, register ticks and a four-point ledger seal.
export function seal(k,x,y,r,rot=0,color=GOLD){
  k.layer({x,y,rot},()=>{
    k.circle(0,0,r,null,{stroke:color,width:3});
    k.circle(0,0,r*.86,null,{stroke:color,width:1.7});
    for(let i=0;i<12;i++){
      const a=i*TAU/12;
      k.line([spin(0,0,r*.89,a),spin(0,0,r*1.07,a)],color,i%3?2:5);
    }
    k.poly([[0,-r*.75],[r*.48,0],[0,r*.75],[-r*.48,0]],null,{stroke:color,width:3});
    k.line([[-r*.27,0],[-r*.08,r*.19],[r*.26,-r*.24]],color,5);
  });
}

// Blossom petals and crystalline glints on deterministic looping trails.
export function petals(k,{n=32,seed=1,alpha=1,glints=false}={}){
  k.layer({alpha},()=>{for(let i=0;i<n;i++){
    const x=((rnd(i,seed)*1400+33*k.t+50*Math.sin(k.t*.9+i))%1400)-60;
    const y=((rnd(i,seed+1)*830+k.t*(16+55*rnd(i,seed+2)))%830)-55;
    const s=.35+1.2*rnd(i,seed+3);
    k.layer({x,y,scale:s,rot:k.t*(26+rnd(i)*40)+i*43},()=>{
      if(glints){spark(k,0,0,5+rnd(i,3)*11,i%3?GOLD:WHITE);return}
      k.poly([[-10,0],[-5,-5],[5,-6],[12,-1],[8,1],[9,4],[1,6],[-5,4]],i%2?'#ff9aca':'#ffe0df');
      k.poly([[-10,0],[8,1],[9,4],[1,6],[-5,4]],'#ed649e');
    });
  }});
}

// Hard-edged four-point lens glint.
export function spark(k,x,y,r,fill=WHITE){
  k.poly([[x-r,y],[x-r*.2,y-r*.2],[x,y-r*1.35],[x+r*.2,y-r*.2],[x+r,y],[x+r*.2,y+r*.2],[x,y+r*1.35],[x-r*.2,y+r*.2]],fill);
}

// Original calculator sceptre, with cel-shaded enamel and a numbered keypad.
export function wand(k,x,y,s,{rot=0,charge=1,sign='='}={}){
  k.layer({x,y,scale:s,rot},()=>{
    if(charge){
      k.circle(0,-45,115,k.rad(0,-45,115,'#ffef9199','#ff8dd64d','#ff8dd600'),{alpha:charge});
      seal(k,0,-45,83,-k.t*28,'#ffeeb699');
    }
    k.rr(-12,13,24,121,11,GOLD,edge);
    k.poly([[1,23],[10,23],[10,119],[1,128]],'#d76c61');
    k.circle(0,124,12,PINK,edge);
    k.poly([[-76,-52],[-95,-77],[-47,-72],[0,-126],[47,-72],[96,-77],[76,-52],[83,-19],[43,-26],[0,29],[-43,-26],[-83,-19]],GOLD,edge);
    k.poly([[0,-126],[9,-94],[47,-72],[0,-78],[-47,-72]],'#fff3ab');
    k.rr(-48,-86,96,110,13,PINK,edge);
    k.poly([[27,-84],[43,-78],[45,11],[34,21],[-38,21],[22,4]],'#ad2c80');
    k.rr(-34,-71,68,31,6,MINT,{stroke:INK,width:4});
    k.text(sign,0,-47,{font:'Inter',size:26,fill:INK,quiet:true});
    for(let i=0;i<9;i++)k.rr(-31+(i%3)*22,-30+Math.floor(i/3)*14,16,9,3,i===8?GOLD:WHITE,{stroke:INK,width:2});
    if(charge){
      for(let i=0;i<7;i++){const a=i*TAU/7+k.t*1.8;const [sx,sy]=spin(0,-44,104+12*Math.sin(k.t*4+i),a);spark(k,sx,sy,(5+4*Math.sin(k.t*5+i))*charge)}
      spark(k,-45,-78,11+5*Math.sin(k.t*5));
    }
  });
}

// Serrated receipts with flat folds and item lines.
export function receipt(k,x,y,s,{rot=0,fill=WHITE,shadow='#e7afd6'}={}){
  k.layer({x,y,scale:s,rot},()=>{
    k.poly([[-23,-43],[22,-43],[32,-29],[30,42],[22,36],[15,43],[7,36],[0,43],[-8,36],[-16,43],[-24,36],[-30,43],[-30,-38]],fill,{stroke:INK,width:3});
    k.poly([[22,-42],[22,-28],[31,-28],[29,39],[22,34],[15,41],[9,35],[6,36],[18,-6]],shadow);
    for(let i=0;i<5;i++)k.line([[-19,-22+i*10],[i%2?8:15,-22+i*10]],INK,i===0?4:2);
  });
}

// Paper-kaiju built from a single readable silhouette and fluttering receipt scales.
export function monster(k,x,y,s,{rage=0,rot=0,shadow=false}={}){
  k.layer({x,y,scale:s,rot},()=>{
    const swell=rage?9*Math.sin(k.t*5):3*Math.sin(k.t*2);
    const shape=[[-227,153],[-200,44],[-160,-38],[-241,-144],[-119,-101],[-104,-174],[-49,-146],[0,-199],[56,-134],[125,-171],[123,-91],[242,-151],[168,-22],[205,62],[226,151],[136,145],[102,176],[16,145],[-54,179],[-106,144],[-171,174]];
    k.layer({y:swell},()=>{
      k.poly(shape,shadow?INK:'#372052',{stroke:INK,width:12});
      if(!shadow){
        k.poly([[-224,150],[-113,43],[-97,-72],[-4,-179],[-49,-52],[-7,56],[-73,154],[-119,143],[-174,165]],'#66366f');
        for(let i=0;i<28;i++){
          const xx=(rnd(i,7)-.5)*(i<13?270:365),yy=i<13?-126+rnd(i,3)*52:58+rnd(i,6)*81;
          receipt(k,xx,yy,.36+rnd(i,4)*.39,{rot:(rnd(i,5)-.5)*118+Math.sin(k.t*3+i)*8,fill:['#a581bc','#d196b1','#f6bcdd','#755291'][i%4],shadow:'#633c82'});
        }
      }
      for(const d of [-1,1])k.poly([[d*11,-12],[d*94,-59],[d*81,-12],[d*40,2]],rage?GOLD:MINT,{stroke:INK,width:6});
      k.poly([[-75,19],[-41,27],[1,19],[52,27],[76,13],[46,63],[4,78],[-39,57]],INK);
      if(!shadow)k.poly([[-57,25],[-31,37],[-13,28],[-1,45],[20,29],[32,38],[58,24],[46,44],[4,59],[-40,45]],WHITE);
    });
  });
}

// Glossy anime eye on an inked almond; lid angle changes with expression.
export function eye(k,x,y,s,iris,{sharp=false,look=0}={}){
  k.layer({x,y,scale:s},()=>{
    const c=k.ctx;c.beginPath();c.moveTo(-55,0);
    c.bezierCurveTo(-31,sharp?-29:-44,24,sharp?-26:-44,56,-10);
    c.bezierCurveTo(36,32,-25,38,-55,0);c.closePath();k.ink(WHITE,{stroke:INK,width:6});
    c.save();c.clip();
    k.ellipse(look,2,25,31,iris,{stroke:INK,width:4});
    k.ellipse(look,-2,17,22,'#381f5a');k.ellipse(look,-5,9,17,INK);
    k.ellipse(look-9,-13,9,11,'#fffdfa');k.circle(look+11,15,5,WHITE);
    k.poly([[look-16,22],[look-6,28],[look+7,28],[look+14,23],[look+2,25]],GOLD);
    c.restore();
    k.poly([[-58,0],[-67,-11],[-49,-6],[-38,-16],[-45,-3]],INK);
  });
}

// Readable manga marks at small sizes: blush, sweat or an anger vein.
export function mark(k,x,y,s,type){
  k.layer({x,y,scale:s},()=>{
    if(type==='sweat'){
      k.poly([[0,-30],[15,-9],[17,4],[11,16],[0,20],[-9,15],[-15,5],[-13,-7]],'#78edff',edge);
      k.line([[-4,-9],[-7,0],[-5,8]],WHITE,3);
    }else if(type==='anger'){
      [[[-22,-11],[-7,-11],[-7,-25]],[[8,-27],[8,-11],[24,-11]],[[24,6],[8,6],[8,22]],[[-8,22],[-8,6],[-23,6]]].forEach(pts=>{k.line(pts,INK,9);k.line(pts,PINK,5)});
    }else for(let i=0;i<5;i++)k.line([[-24+i*10,7],[-17+i*10,-8]],PINK,3);
  });
}

// Costuming overlays for both rigs: ribbon cape, collar, cuffs and buckle.
export function cape(k,x,y,s,id,{flip=false,wave=0}={}){
  const [a,b]=colors[id];
  k.layer({x,y,scale:s,sx:flip?-1:1},()=>{
    k.poly([[-50,-256],[61,-258],[104,-215],[183,-128+wave],[150,-42+wave],[113,-72],[70,-49],[10,-120],[-66,-173]],b,edge);
    k.poly([[45,-242],[105,-202],[169,-131+wave],[148,-102+wave],[72,-153]],a);
  });
}
export function uniform(k,x,y,s,id,{flip=false,level=1}={}){
  const [a,b,c]=colors[id];
  k.layer({x,y,scale:s,sx:flip?-1:1},()=>{
    if(level>.65){
      k.poly([[-52,-255],[54,-255],[67,-191],[55,-147],[30,-131],[0,-144],[-31,-131],[-61,-149],[-70,-192]],a,edge);
      k.poly([[28,-246],[53,-250],[64,-193],[54,-149],[29,-134],[0,-147],[18,-184]],b);
      k.poly([[-57,-158],[56,-158],[56,-142],[28,-130],[0,-142],[-30,-129],[-57,-141]],b,{stroke:INK,width:4});
      k.poly([[-12,-163],[16,-163],[14,-141],[-13,-141]],c,{stroke:INK,width:3});
      k.poly([[-49,-60],[-15,-60],[-18,-18],[-9,-6],[-18,0],[-52,0],[-54,-9]],a,edge);
      k.poly([[19,-60],[53,-62],[56,-19],[66,-6],[59,0],[23,0],[18,-11]],a,edge);
      k.poly([[-30,-59],[-17,-58],[-19,-15],[-12,-6],[-22,-2],[-29,-15]],b);
      k.poly([[39,-59],[52,-60],[54,-19],[63,-5],[52,-2],[41,-15]],b);
    }
    if(level>.25){
      k.poly([[-70,-253],[-42,-277],[2,-250],[41,-277],[70,-251],[49,-227],[2,-238],[-44,-227]],WHITE,edge);
      k.poly([[-42,-269],[2,-247],[40,-268],[49,-254],[4,-231],[-51,-253]],a);
      k.poly([[-31,-233],[-43,-212],[-15,-204],[2,-220],[17,-203],[44,-214],[33,-234],[11,-235]],b,edge);
      k.poly([[2,-253],[22,-232],[2,-211],[-17,-231]],GOLD,{stroke:INK,width:4});
      spark(k,2,-232,7);
    }
  });
}

// Cel-shaded gloved grip for close wand poses.
export function grip(k,x,y,s,id,rot){
  const [a,b]=colors[id];
  k.layer({x,y,scale:s,rot},()=>{
    k.poly([[-19,10],[-18,-2],[-13,-10],[-7,-9],[-2,-14],[7,-13],[10,-9],[18,-10],[23,-3],[19,11],[10,18],[-12,18]],a,{stroke:INK,width:4});
    k.poly([[-16,5],[-5,11],[18,4],[18,11],[10,16],[-11,16]],b);
    k.line([[-7,-7],[-4,1],[3,2],[2,-10]],INK,2);
    k.line([[9,-8],[7,2],[14,3],[18,-8]],INK,2);
  });
}

// Translucent cel ribbons orbit in front of or behind a transformation pose.
export function ribbons(k,x,y,s,{front=true,phase=0,id='k'}={}){
  const [a,,c]=colors[id];
  for(let j=0;j<3;j++){
    const p=phase+j*1.8,n=24;
    const point=(i,offset)=>{
      const u=i/n*Math.PI+(front?0:Math.PI);
      return [x+s*Math.cos(u+p)*(.35+.65*i/n)*199,y+s*((i/n-.5)*257+Math.sin(u+p)*51+offset)];
    };
    const pts=Array.from({length:n+1},(_,i)=>point(i,0));
    const back=Array.from({length:n+1},(_,i)=>point(n-i,(13+j*3)*Math.sin((n-i)/n*Math.PI)));
    k.poly([...pts,...back],a,{alpha:.87});
    k.line(pts,c,3*s);
  }
}

// Jagged one-beat impact card, held for exactly three 24 fps frames.
export function impact(k,x,y,{base=INK,burst=GOLD}={}){
  const pts=Array.from({length:42},(_,i)=>spin(x,y,i%2?110+rnd(i,15)*210:610+rnd(i,16)*350,i*TAU/42));
  k.bg(base);k.poly(pts,burst);
  k.poly(Array.from({length:32},(_,i)=>spin(x,y,i%2?55:200,i*TAU/32)),base);
  spark(k,x,y,47,burst);
}

// Stapled print-badges, used for the show's recurring filing motif.
export function badge(k,str,x,y,{fill=GOLD,max=490,rot=0,size=27}={}){
  const w=Math.min(max,k.measure(str,{size,font:TYPE,weight:900,tracking:1})+60);
  k.layer({x,y,rot},()=>{
    k.poly([[-w/2+12,-size],[w/2,-size],[w/2-11,size*.52],[-w/2,size*.52]],fill,{stroke:INK,width:4});
    k.text(str,0,0,{size,max:w-24,font:TYPE,weight:900,fill:INK,tracking:1});
  });
}

// Filing trays stamped with large colored category tabs.
export function trays(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    for(const [i,label,fill] of [[0,'RENT',PINK],[1,'SUPPLIES',MINT],[2,'SNACKS',GOLD]]){
      const d=(i-1)*220;
      k.poly([[d-100,-47],[d-79,-89],[d+87,-89],[d+101,-47],[d+87,28],[d-85,28]],'#654985',edge);
      for(let j=0;j<5;j++)receipt(k,d-55+j*26,-65+(j%2)*7,.63,{rot:-10+j*3});
      k.poly([[d-99,-47],[d+100,-47],[d+87,28],[d-85,28]],fill,edge);
      k.poly([[d-89,13],[d+89,13],[d+87,27],[d-85,27]],'#30184842');
      display(k,label,d,5,28,{max:158,width:5});
    }
  });
}

// A hard-lit “paper sunrise” credits illustration, built over any skyline.
export function dawn(k){
  k.bg('#ff9bb1');
  k.rect(0,275,1280,445,'#ffc59f');k.circle(385,393,179,'#ffe09f');
  for(let i=0;i<14;i++){
    const x=i*102-35,h=45+rnd(i,3)*143;
    k.poly([[x,575],[x,575-h],[x+72,575-h],[x+89,575]],i%2?'#926494':'#af779f');
    for(let j=0;j<3;j++)k.rect(x+15+j*17,590-h,7,12,'#ffd3a6');
  }
  k.poly([[0,594],[1280,556],[1280,720],[0,720]],'#563b6c');
  k.poly([[0,634],[1280,595],[1280,622],[0,673]],'#916196');
  k.poly([[0,37],[87,103],[172,133],[266,92],[271,99],[181,148],[281,166],[345,149],[349,155],[281,178],[168,164],[73,136],[0,83]],'#553a67');
  for(let i=0;i<18;i++){
    const x=30+i*17,y=62+x*.31+(rnd(i,6)-.5)*65,s=4+10*rnd(i,7);
    for(let j=0;j<5;j++){const [px,py]=spin(x,y,s*.66,j*TAU/5);k.circle(px,py,s*.65,i%3?'#ffd2d5':'#ec649d')}
    k.circle(x,y,s*.38,'#9d5b82');
  }
  k.line([[114,112],[131,69],[152,55]],'#553a67',6);
  k.line([[215,161],[243,203],[253,209]],'#553a67',5);
}

export const snap=(k,at,frames=3)=>k.on(at,at+frames/24);
export const glide=(k,from,to,x,y)=>mix(x,y,clamp((k.t-from)/(to-from)));
