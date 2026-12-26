import {place} from '../../assets/index.mjs';

export const INK='#11132c', CYAN='#50ffe7', PINK='#ff4a8b', GOLD='#ffe66b', WHITE='#fff8ed';
const TAU=Math.PI*2;
const red=['#ff537a','#a92359'], blue=['#4be4f8','#2676b9'], steel=['#d9effc','#6e88ac'];
const outline={stroke:INK,width:6};
const plate=(k,points,color,width=6)=>k.poly(points,color,{stroke:INK,width});
const block=(k,x,y,w,h,color)=>k.rr(x,y,w,h,5,color,outline);

export const DISPLAY='DejaVu Sans';

export function type(k,text,x,y,size,{fill=WHITE,max=1150,align='center',stroke=INK,width=Math.max(4,size*.1),font=DISPLAY,...rest}={}){
  k.text(text,x,y,{font,weight:900,size,fill,align,max,stroke,width,shadow:[5,8,0,'#18102d'],...rest});
}

export function label(k,text,x,y,w,{color=CYAN,dark=false}={}){
  plate(k,[[x-w/2+13,y-37],[x+w/2,y-37],[x+w/2-13,y+10],[x-w/2,y+10]],dark?INK:color);
  k.text(text,x,y-4,{font:DISPLAY,size:22,fill:dark?color:INK,max:w-36,weight:900,tracking:2});
}

// Radial wedges and parallel streaks share the same limited-animation cadence.
export function velocity(k,{base='#243379',light='#51c4ff',x=640,y=360,axis=null,seed=1}={}){
  k.bg(base);
  const f=Math.floor(k.t*12);
  if(axis!==null){
    k.layer({x:640,y:360,rot:axis},()=>{
      for(let i=0;i<76;i++){
        const a=k.rnd(i,seed),b=k.rnd(i,seed+4),xx=(a*2300+f*54)%2300-1150,yy=b*1580-790;
        k.poly([[xx,yy],[xx+190+410*a,yy-2],[xx+130*a,yy+2+8*b]],i%5?light:WHITE,{alpha:.25+.55*b});
      }
    });
  }else{
    for(let i=0;i<68;i++){
      const a=i/68*TAU+k.rnd(i,seed)*.06,c=Math.cos(a),s=Math.sin(a),r=180+k.rnd(i+(f%4)*71,seed+12)*480,d=3+k.rnd(i,seed+6)*13;
      k.poly([[x+c*r,y+s*r],[x+c*1600-s*d,y+s*1600+c*d],[x+c*1600+s*d,y+s*1600-c*d]],i%5?light:WHITE,{alpha:i%3?.65:.3});
    }
  }
}

export function burstShape(k,x,y,r,color,{seed=2,stroke=INK,n=24}={}){
  k.poly(Array.from({length:n*2},(_,i)=>{
    const a=i/(n*2)*TAU, rr=r*(i%2?.52+k.rnd(i,seed)*.18:.84+k.rnd(i,seed)*.35);
    return [x+Math.cos(a)*rr,y+Math.sin(a)*rr];
  }),color,{stroke,width:7});
}

export function diamond(k,x,y,r,color=WHITE,alpha=1){
  k.poly([[x,y-r],[x+r*.25,y-r*.24],[x+r*.77,y],[x+r*.22,y+r*.24],[x,y+r],[x-r*.22,y+r*.24],[x-r*.77,y],[x-r*.22,y-r*.24]],color,{alpha});
}

// Petals at dawn; hot metal flecks in the action shots.
export function drift(k,{color=PINK,amount=30,petals=false,seed=9}={}){
  for(let i=0;i<amount;i++){
    const a=k.rnd(i,seed),b=k.rnd(i,seed+2),c=k.rnd(i,seed+5);
    const x=((a*1400+k.t*(petals?21:85)*(b+.45))%1400)-60;
    const y=((b*840+k.t*(petals?34:60)*(c+.3))%840)-60;
    if(petals)k.layer({x:x+Math.sin(k.t*1.4+i)*18,y,rot:k.t*45+i*83,alpha:.38+b*.58},()=>k.poly([[-8,0],[-2,-5],[8,-6],[4,1],[8,4],[-3,5]],i%3?color:'#fff3df'));
    else if(i%3===0)diamond(k,x,y,6+15*c,color,.6+b*.4);
    else k.line([[x,y],[x-9-38*c,y+3+12*c]],color,1+4*b,{alpha:.35+a*.55});
  }
}

function panel(k,x,y,w,h,palette,dir=1){
  k.layer({x,y,sx:dir},()=>{
    plate(k,[[-w/2,-h*.3],[-w*.32,-h/2],[w*.37,-h/2],[w/2,-h*.15],[w*.38,h/2],[-w*.38,h/2]],palette[0]);
    k.poly([[w*.05,-h/2],[w*.37,-h/2],[w/2,-h*.15],[w*.38,h/2],[-w*.38,h/2],[-w*.44,h*.25],[w*.21,h*.09]],palette[1]);
    k.line([[-w*.36,-h*.22],[-w*.26,-h*.31],[-w*.03,-h*.31]],WHITE,3);
  });
}

function tyre(k,x,y,r,tone=steel[1]){
  k.circle(x,y,r,INK,{stroke:'#2d3250',width:3});
  k.circle(x,y,r*.72,'#262b4e',{stroke:tone,width:3});
  for(let i=0;i<8;i++){
    const a=i*TAU/8+k.t*9;
    k.line([[x+Math.cos(a)*r*.45,y+Math.sin(a)*r*.45],[x+Math.cos(a)*r*.72,y+Math.sin(a)*r*.72]],tone,3);
  }
  k.circle(x,y,r*.29,tone,{stroke:INK,width:3});
}

// Two recognisable wire-basket carts, each missing a different caster.
export function cart(k,x,y,s,{cold=false,flip=false,rot=0,glow=0,broken=true}={}){
  const [light,shade]=cold?blue:red;
  k.layer({x,y,scale:s,sx:flip?-1:1,rot},()=>{
    for(const wx of [-87,73])if(!broken||(cold?wx<0:wx>0))tyre(k,wx,3,15);
    k.line([[-93,0],[81,0],[111,-105],[145,-120]],INK,11);
    k.line([[-93,0],[81,0],[111,-105],[145,-120]],steel[0],5);
    k.line([[-106,-19],[76,-19],[92,-61]],INK,9);
    k.line([[-106,-19],[76,-19],[92,-61]],steel[1],4);
    plate(k,[[-126,-108],[108,-108],[72,-38],[-108,-38]],'#1a234c');
    k.poly([[-126,-108],[108,-108],[91,-80],[-117,-80]],'#313f68');
    for(let i=0;i<11;i++){
      const a=i/11;
      k.line([[-117+a*211,-101],[-104+a*165,-44]],i%2?steel[1]:steel[0],3);
    }
    for(let i=0;i<3;i++)k.line([[-119+i*5,-92+i*19],[97-i*9,-92+i*19]],steel[1],3);
    plate(k,[[-126,-109],[112,-109],[106,-94],[-122,-94]],light,5);
    plate(k,[[95,-75],[108,-94],[124,-120],[147,-122],[139,-110],[128,-106],[108,-66]],shade,4);
    k.line([[127,-120],[150,-125]],INK,12);k.line([[127,-120],[150,-125]],light,6);
    plate(k,[[-46,-91],[47,-91],[38,-66],[-29,-66]],shade,4);
    if(glow){
      const c=cold?CYAN:PINK;
      k.circle(0,-82,86,k.rad(0,-82,86,c+'bf',c+'00'),{alpha:glow*.72});
      k.line([[-31,-80],[28,-80]],c,5,{alpha:glow});
      diamond(k,0,-80,13,WHITE,glow);
    }
  });
}

function arm(k,side,x,y,lift){
  const paint=side===-1?red:blue;
  k.layer({x,y,rot:side*lift},()=>{
    tyre(k,side*34,3,49,paint[1]);
    panel(k,side*15,10,129,120,paint,side);
    block(k,-27,44,54,79,INK);
    panel(k,side*15,122,94,90,steel,side);
    for(let i=0;i<4;i++)k.line([[side*27,97+i*11],[side*50,91+i*11]],INK,3);
    panel(k,side*22,177,75,54,paint,side);
  });
}

function leg(k,side,x,y){
  k.layer({x,y},()=>{
    panel(k,0,16,102,94,steel,side);
    tyre(k,side*37,69,37,steel[1]);
    panel(k,side*12,104,120,123,side===-1?red:blue,side);
    plate(k,[[-56,138],[27,138],[79,165],[79,187],[-67,187],[-70,161]],'#393e76');
    k.poly([[-67,168],[79,168],[79,185],[-67,185]],INK);
    k.line([[-47,149],[27,149],[51,161]],WHITE,4);
  });
}

function grille(k,x,y,w,h){
  plate(k,[[x,y],[x+w,y],[x+w-18,y+h],[x+18,y+h]],'#263658');
  for(let i=1;i<9;i++)k.line([[x+w*i/9,y+4],[x+18+(w-36)*i/9,y+h-4]],steel[1],4);
  for(let i=1;i<4;i++)k.line([[x+i*4,y+i*h/4],[x+w-i*4,y+i*h/4]],steel[0],2);
}

// Hero silhouette: both wire baskets become the chest, with caster pauldrons.
export function giga(k,x,y,s,{rot=0,spread=0,lift=0,power=0,flip=false,visor=1,blade=false}={}){
  k.layer({x,y,scale:s,sx:flip?-1:1,rot},()=>{
    for(const side of [-1,1])leg(k,side,side*(77+spread*.58),88+spread*.38);
    for(const side of [-1,1])arm(k,side,side*(163+spread),-87-spread*.14,lift);
    if(blade)k.layer({x:163,y:-87,rot:lift},()=>{
      plate(k,[[-5,177],[42,158],[62,183],[6,211]],GOLD);
      plate(k,[[13,201],[40,184],[194,255],[222,301],[170,294]],CYAN);
      k.poly([[25,198],[42,191],[206,287],[171,278]],WHITE);
      for(let i=0;i<6;i++)k.line([[59+i*16,208+i*9],[49+i*16,218+i*9]],INK,i%2?4:2);
    });
    panel(k,0,64,193,91,steel);
    plate(k,[[-161-spread*.3,-141],[-59,-157],[0,-118],[57,-157],[161+spread*.3,-141],[124,46],[0,88],[-124,46]],INK);
    k.layer({x:-spread*.39},()=>{
      plate(k,[[-163,-148],[-63,-163],[0,-117],[0,63],[-123,35]],red[0]);
      k.poly([[-141,-61],[-54,-37],[0,-53],[0,61],[-120,35]],red[1]);
      grille(k,-139,-121,122,64);
    });
    k.layer({x:spread*.39},()=>{
      plate(k,[[163,-148],[63,-163],[0,-117],[0,63],[123,35]],blue[0]);
      k.poly([[141,-61],[54,-37],[0,-53],[0,61],[120,35]],blue[1]);
      grille(k,17,-121,122,64);
    });
    k.circle(0,-32,43,INK,{stroke:steel[0],width:5});
    k.circle(0,-32,31,power?GOLD:'#5e98aa',{stroke:INK,width:4});
    k.poly([[-6,-58],[15,-58],[6,-38],[24,-38],[-10,-3],[-3,-30],[-18,-30]],WHITE);
    k.layer({y:-spread*.68},()=>{
      plate(k,[[-57,-147],[-62,-215],[-45,-251],[39,-251],[63,-216],[57,-145],[24,-127],[-31,-127]],steel[0]);
      k.poly([[12,-251],[39,-251],[60,-215],[55,-148],[25,-130],[1,-131],[18,-171]],steel[1]);
      plate(k,[[-13,-239],[-37,-261],[-85,-272],[-69,-239],[-34,-218],[0,-227],[36,-213],[83,-254],[52,-246],[17,-239],[4,-258]],GOLD,5);
      plate(k,[[-48,-213],[-6,-199],[47,-215],[40,-180],[-42,-183]],INK,4);
      if(visor)k.poly([[-43,-208],[-6,-195],[42,-210],[36,-190],[-39,-190]],CYAN,{alpha:visor});
      plate(k,[[-25,-167],[25,-167],[15,-143],[-18,-143]],'#edf5ff',4);
    });
  });
}

// Corral-Omega is a municipal return bay on extending legs.
export function omega(k,x,y,s,{float=0,rot=0,beam=0,off=false}={}){
  k.layer({x,y:y+float,scale:s,rot},()=>{
    for(const d of [-1,1]){
      k.layer({sx:d},()=>{
        k.line([[94,112],[177,196],[218,253]],INK,42);
        k.line([[94,112],[177,196],[218,253]],'#775792',30);
        tyre(k,177,196,33,'#e785bc');
        plate(k,[[183,226],[258,226],[292,275],[162,275]],'#58345f');
        plate(k,[[107,-111],[213,-92],[240,-33],[224,81],[179,135],[153,85],[170,-34]],'#b771b2');
        k.poly([[213,-89],[237,-33],[222,77],[182,128],[178,82],[199,-22]],'#70376f');
        for(let i=0;i<4;i++)k.line([[198,-45+i*25],[224,-42+i*25]],INK,5);
      });
    }
    plate(k,[[-175,-158],[-104,-252],[109,-252],[179,-156],[165,108],[111,166],[-111,166],[-166,108]],'#d499ce',9);
    k.poly([[-169,-147],[175,-147],[162,105],[108,163],[-108,163],[-162,105]],'#79507e');
    plate(k,[[-134,-120],[134,-120],[145,-15],[-145,-15]],'#372348',7);
    for(let i=0;i<12;i++)k.rect(-128+i*22,-140,15,11,i%2?INK:GOLD);
    k.ellipse(0,-65,104,29,off?'#574963':PINK,{stroke:INK,width:7});
    k.poly([[-45,-82],[61,-85],[27,-54],[-3,-47]],off?steel[1]:WHITE);
    plate(k,[[-123,21],[123,21],[100,134],[-100,134]],'#2c233b',8);
    for(let i=0;i<12;i++)k.line([[-110+20*i,37],[-89+i*16,122]],'#aa729e',4);
    k.text('RETURN',0,-174,{font:DISPLAY,size:34,weight:900,fill:INK,quiet:true});
    if(beam){
      k.circle(0,65,170,k.rad(0,65,170,WHITE,'#ff5cadA8','#ff50af00'),{alpha:beam});
      k.ellipse(0,70,65,26,WHITE,{alpha:beam*.82});
    }
  });
}

// Low-lit stock aisle, dressed with library shelving and grocery products.
export function aisle(k,{dark=false,back=false}={}){
  const set=back?'set.night-loading-dock':'set.soup-store-room';
  k.bg(dark?'#131c3d':'#3a4074');
  place(k,set,640,720);
  k.rect(0,0,1280,720,dark?'#14143f':'#2c3781',{alpha:.42});
  k.poly([[0,720],[406,430],[876,430],[1280,720]],dark?'#20264d':'#414b77');
  for(let i=-3;i<=3;i++)k.line([[640+i*70,429],[640+i*250,720]],'#6575a1',3);
  for(const y of [456,510,603])k.line([[0,y],[1280,y]],'#172044',4);
  if(!back){
    for(const side of [-1,1]){
      const xx=x=>640+x*side;
      plate(k,[[xx(242),202],[xx(787),57],[xx(787),514],[xx(242),440]],'#222d58');
      for(let row=0;row<2;row++){
        k.line([[xx(242),326+row*102],[xx(787),214+row*185]],'#8c9fc4',11);
        for(let j=0;j<6;j++){
          const x=265+j*86,y=319+row*105-j*(17-row*10);
          const opts={scale:(.14+j*.03)*(1+row*.18),rot:-side*7};
          if((j+row)%3)place(k,'prop.cereal-box',xx(x),y,{...opts,line1:'MOON',line2:'FLAKES'});
          else place(k,'prop.juice-carton',xx(x),y,opts);
        }
      }
      for(const x of [242,477,784])k.line([[xx(x),253-(x-242)*.3],[xx(x),440+(x-242)*.135]],'#515e88',12);
    }
  }
  for(const [x,w] of [[520,240],[600,80]])k.rect(x,45+(240-w)*.35,w,7,dark?'#6fa9ca':'#b6faff',{alpha:.8});
}

// Neighborhood plates are reused at night and redressed for the credit roll.
export function district(k,{dawn=false,lot=true}={}){
  if(dawn){
    k.bg('#ffbc95');
    k.rect(0,0,1280,320,k.lin(0,0,0,320,'#605db4','#fc8c9d','#ffd2a0'));
    k.circle(866,280,118,'#ffdeb0');
    for(const [x,y,w] of [[70,140,270],[475,100,228],[925,192,300],[1050,72,220]])
      k.poly([[x,y],[x+w,y],[x+w-40,y+12],[x+48,y+16]],'#f5b6bf',{alpha:.65});
  }else{
    k.bg('#172657');
    place(k,'set.neon-city-night',640,720,{dx:0,moon:true});
    k.rect(0,0,1280,720,'#30265c',{alpha:.15});
  }
  for(let i=0;i<7;i++)place(k,'prop.city-block',i*205-14,429,{w:180,h:80+((i*89)%100),i,sign:'',scale:1.05,alpha:dawn?.6:.94});
  if(!lot)return;
  k.rect(0,421,1280,299,dawn?'#9a7c9c':'#272f58');
  k.poly([[0,481],[1280,481],[1280,521],[0,508]],dawn?'#705b82':'#191e40');
  for(let i=0;i<8;i++)k.line([[i*207-90,610],[i*228-158,710]],dawn?'#f5c8b0':'#7085aa',4);
  k.line([[0,472],[1280,472]],dawn?'#efc4b1':'#566a93',4);
}

export function market(k,x,y,s,{damaged=false}={}){
  k.layer({x,y,scale:s},()=>{
    plate(k,[[0,-163],[409,-163],[473,-193],[473,-26],[409,0],[0,0]],'#646b9b');
    k.poly([[409,-154],[470,-186],[470,-28],[409,-4]],'#41476f');
    for(let i=0;i<6;i++)block(k,13+i*65,-108,57,97,i%2?'#ffcfaa':'#8175aa');
    for(let i=0;i<6;i++)k.line([[40+i*65,-103],[40+i*65,-14]],INK,4);
    block(k,-10,-168,436,61,damaged?'#554e77':'#f3567f');
    type(k,'MEGA-MART 24H',205,-123,42,{fill:GOLD,max:405});
    if(damaged)k.line([[348,-164],[324,-147],[345,-132],[306,-103],[302,-76]],INK,7);
  });
}

// Glossy cutout irises, lifted from the palette of each pilot's cart.
export function eyes(k,x,y,s,{cold=false,narrow=false,solo=false}={}){
  k.layer({x,y,scale:s},()=>{
    for(const d of solo?[0]:[-1,1]){
      const xx=d*36;
      k.layer({x:xx,rot:d*(narrow?12:5)},()=>{
        const c=k.ctx,top=narrow?-14:-23;
        c.beginPath();c.moveTo(-26,2);c.quadraticCurveTo(-11,top-14,20,top);c.quadraticCurveTo(33,1,24,15);c.quadraticCurveTo(2,32,-26,2);c.closePath();
        k.ink(WHITE,{stroke:INK,width:5});
        c.save();c.clip();
        k.ellipse(3,2,15,22,cold?'#287ba1':'#8d324e');
        k.ellipse(3,8,12,14,cold?CYAN:PINK);
        k.ellipse(4,-2,7,13,INK);
        k.ellipse(-3,-10,7,6,WHITE);
        k.ellipse(11,11,3,4,WHITE);
        c.restore();
        k.line([[-26,2],[-19,-11],[-5,top]],INK,4);
        k.line([[-22,top-7],[5,top-14],[24,top-10]],INK,4);
      });
    }
  });
}

export function reaction(k,x,y,s,kind){
  k.layer({x,y,scale:s},()=>{
    if(kind==='sweat'){
      const c=k.ctx;
      c.beginPath();c.moveTo(0,-34);c.bezierCurveTo(12,-14,22,4,11,13);c.bezierCurveTo(-5,26,-26,14,-13,-7);c.closePath();
      k.ink('#75ecff',{stroke:INK,width:4});k.ellipse(-6,3,4,7,WHITE);
    }else if(kind==='anger'){
      for(let i=0;i<4;i++)k.layer({rot:i*90},()=>k.line([[4,23],[7,10],[22,5]],PINK,6));
    }else if(kind==='blush'){
      for(const d of [-1,1])for(let i=0;i<3;i++)k.line([[d*38+i*6,8],[d*38+i*6-4,17]],PINK,3);
    }else{
      diamond(k,0,0,24,GOLD);diamond(k,25,25,12,WHITE);
    }
  });
}
