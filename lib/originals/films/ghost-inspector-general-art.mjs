import {place} from '../../assets/index.mjs';

export const IVORY='#f2e5c9', BRASS='#c69e61', INK='#151a1c', MINT='#a6dfd0', OXBLOOD='#973f39';
export const serif={font:'Cardo',weight:700};
export const mono={font:'Courier 10 Pitch',weight:700};

// A candle with a slow draft and a warm pool of reflected light.
export function candle(k,x,y,scale=1,{lit=true}={}){
  k.layer({x,y,scale},()=>{
    k.ellipse(0,0,27,7,'#533725',{stroke:BRASS,width:2});
    k.rr(-7,-47,14,46,4,k.lin(-7,0,7,0,'#9f784d','#f2d69e','#b1854f'));
    k.line([[0,-45],[0,-52]],'#34271d',2);
    if(!lit)return;
    const lean=3*k.wave(.64,x*.013), h=13+2*k.wave(.79,y*.017);
    k.circle(0,-56,45,k.rad(0,-56,45,'#ed963c51','#fda13400'));
    k.poly([[0,-49],[-4,-55],[lean,-56-h],[5,-56]],'#ffc366');
    k.ellipse(0,-54,2,5,'#fff2c4');
  });
}

// Leaded Gothic arch, clipped so its tracery can be backlit.
function arch(c,w,h){
  c.moveTo(-w,h);c.lineTo(-w,-h*.14);
  c.quadraticCurveTo(-w,-h*.7,0,-h);
  c.quadraticCurveTo(w,-h*.7,w,-h*.14);c.lineTo(w,h);c.closePath();
}

// Bracken House, built over the library's nighttime garden plate.
export function house(k){
  place(k,'set.twilight-garden',640,720,{scale:1.32});
  k.rect(-300,-270,1900,1200,k.lin(0,0,0,225,'#0a1324c9','#142035','#142b2d'));
  k.circle(1000,150,102,k.rad(1000,150,102,'#d6e6c785','#8cb3b900'));
  k.circle(1000,150,35,'#c9dfd8');
  k.poly([[-250,681],[130,560],[545,524],[900,543],[1470,653],[1570,940],[-250,940]],'#102528');
  for(const [x,y,w,h] of [[640,375,254,195],[445,438,108,142],[856,405,93,171]]){
    k.rect(x-w,y-h*.5,w*2,h*1.58,k.lin(x-w,0,x+w,0,'#1f3039','#47515c','#283740'),{stroke:'#657782',width:2});
    k.poly([[x-w-27,y-h*.5],[x,y-h*1.43],[x+w+27,y-h*.5]],'#223140',{stroke:'#7d8b94',width:3});
    k.line([[x,y-h*1.43],[x,y-h*1.43-36]],'#65737b',3);
    k.line([[x-w,y+h*.7],[x+w,y+h*.7]],'#0b171d',7);
    for(let i=0;i<7;i++)k.line([[x-w,y-h*.39+i*h*.2],[x+w,y-h*.39+i*h*.2]],'#a1abb41d',2);
  }
  for(const [x,y,s] of [[640,286,1],[480,425,.87],[793,413,.8],[855,323,.73],[640,491,1.12]]){
    k.layer({x,y,scale:s},()=>{
      k.layer({clip:c=>arch(c,34,53)},()=>{
        k.rect(-35,-54,70,108,k.lin(0,-50,0,54,'#574953','#d48c52','#e4b47d'));
        k.line([[-27,54],[0,-49],[27,54]],'#3e3c40',4);
        k.line([[-35,6],[35,6]],'#3e3c40',4);
      });
      const c=k.ctx;c.beginPath();arch(c,34,53);k.ink(null,{stroke:'#9d8c72',width:3});
    });
  }
  k.poly([[605,550],[674,550],[797,810],[482,810]],'#465159');
  for(const x of [105,1180])k.layer({x,y:568,sx:x<500?1:-1},()=>{
    k.line([[0,125],[23,-65],[-7,-168],[34,-279]],'#10191f',17);
    k.line([[21,-44],[92,-142],[151,-233]],'#10191f',11);
    k.line([[2,-115],[-82,-157],[-104,-233]],'#10191f',8);
    k.line([[102,-155],[158,-150],[197,-173]],'#10191f',5);
  });
  for(let i=0;i<6;i++){
    const y=547+i*28,x=640+130*k.wave(.035,i*.183);
    k.ellipse(x,y,425+i*37,28,k.rad(x,y,425+i*37,'#bbd5cd32','#bbd5cd00'));
  }
}

// A pointed timber exit with a contemporary code-compliance sign.
export function exitDoor(k,x,y,scale=1,{open=0,sign=true}={}){
  k.layer({x,y,scale},()=>{
    const c=k.ctx;
    c.beginPath();arch(c,112,197);k.ink('#675447',{stroke:'#201f22',width:12});
    k.layer({clip:ctx=>arch(ctx,98,181)},()=>{
      k.rect(-100,-184,201,370,k.lin(-96,0,96,0,'#162827','#48695e','#131f24'));
      k.layer({x:-96,sx:1-open*.82},()=>{
        k.rect(0,-185,197,373,k.lin(0,0,197,0,'#382b28','#665448','#3e302f'),{stroke:'#241e1e',width:5});
        for(const xx of [24,64,105,146])k.rect(xx,-42,21,210,'#a08b6324',{stroke:'#241e1e',width:3});
        k.circle(166,61,8,BRASS,{stroke:INK,width:2});
      });
    });
    c.beginPath();arch(c,98,181);k.ink(null,{stroke:'#ac9070',width:3});
    if(sign){
      k.circle(0,-226,110,k.rad(0,-226,110,'#91ffba47','#91ffba00'));
      k.rr(-49,-244,98,35,4,'#2f5f48',{stroke:'#a3dcb1',width:2});
      k.text('EXIT',0,-220,{...mono,size:24,fill:'#ddfce0',small:true});
    }
  });
}

// A brass chandelier with a loose chain and five individual flames.
export function chandelier(k,x,y,scale=1,{swing=0,chain=150,lit=true}={}){
  k.layer({x,y,scale,rot:swing},()=>{
    k.line([[0,0],[0,chain+123]],'#191a20',11);
    for(let i=0;i<chain;i+=15)k.ellipse(0,i,5,9,null,{stroke:BRASS,width:2});
    k.ellipse(0,chain+71,17,49,'#675140',{stroke:BRASS,width:3});
    k.circle(0,chain+124,9,BRASS);
    for(const [xx,yy] of [[-140,chain+56],[-76,chain+88],[140,chain+56],[76,chain+88],[0,chain+105]]){
      const c=k.ctx;c.beginPath();c.moveTo(0,chain+98);c.bezierCurveTo(xx*.72,chain+147,xx,yy+44,xx,yy);
      k.ink(null,{stroke:'#2a2227',width:10});k.ink(null,{stroke:BRASS,width:4});
      candle(k,xx,yy,.77,{lit});
      k.poly([[xx,yy+7],[xx+6,yy+26],[xx,yy+41],[xx-6,yy+26]],'#bbd8d3ba',{stroke:'#7c827d',width:1.5});
    }
  });
}

// The resident apparition, lit from within; its trailing hem never touches the floor.
export function apparition(k,x,y,scale=1,{alpha=1,talk=false,stern=false,appeal=false}={}){
  const drift=k.wave(.34)*10,tail=k.wave(.44,.2)*18;
  k.layer({x,y:y+drift,scale,alpha},()=>{
    k.ellipse(0,-140,172,252,k.rad(0,-140,245,'#78d6bc42','#78d6bc00'));
    const c=k.ctx;
    c.beginPath();c.moveTo(-99,-55);
    c.bezierCurveTo(-76,-106,-101,-218,-62,-271);
    c.bezierCurveTo(-29,-318,56,-314,76,-255);
    c.bezierCurveTo(92,-213,69,-153,108,-108);
    c.bezierCurveTo(132,-79,94+tail,-28,105+tail,14);
    c.bezierCurveTo(60+tail,-12,29+tail,27,6+tail,4);
    c.bezierCurveTo(-26+tail,-33,-61+tail,18,-121+tail,12);
    c.quadraticCurveTo(-137,-18,-99,-55);c.closePath();
    k.ink(k.lin(0,-285,0,37,'#d9fff0','#7fc6b8ba','#60a9aa10'),{stroke:'#b9f6e8a0',width:3});
    c.beginPath();c.moveTo(-54,-192);c.quadraticCurveTo(-62,-78,-89+tail,0);
    c.moveTo(45,-197);c.quadraticCurveTo(80,-140,63+tail,-44);
    k.ink(null,{stroke:'#ecfff23b',width:4});
    k.ellipse(-23,-236,9,14,'#294649');k.ellipse(25,-236,9,14,'#294649');
    k.circle(-20,-239,2,'#e9ffee');k.circle(28,-239,2,'#e9ffee');
    if(stern){
      k.line([[-33,-260],[-13,-255]],'#385859',4);k.line([[15,-255],[35,-260]],'#385859',4);
    }
    if(talk)k.ellipse(1,-199,10,4+Math.abs(k.wave(3.1))*9,'#294649');
    else k.line([[-8,-197],[8,-197]],'#385859',3);
    if(appeal)place(k,'prop.stamped-form',94,-107,{scale:1.1,rot:-12});
  });
}

// Condensation drifting through a light shaft.
export function breath(k,x,y,scale=1){
  for(let i=0;i<11;i++){
    const u=(k.t*.8+i*.376)%1,px=x+(i%2?1:-1)*u*77*scale,py=y-u*34*scale+i%3*8;
    const r=(9+u*27)*scale;
    k.circle(px,py,r,k.rad(px,py,r,'#cbf6ff76','#95ceef00'),{alpha:Math.sin(u*Math.PI)});
  }
}
