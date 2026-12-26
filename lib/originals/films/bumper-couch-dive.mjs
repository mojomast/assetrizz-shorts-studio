import {defineFilm,clamp,ease,mix,rnd} from '../cine.mjs';

const impact=2.5, logoHit=2.75;
const ink='#202637', cream='#fff2c8', coral='#f9664e', green='#52d8b3';
const outline={stroke:ink,width:8};

function room(k){
  k.bg(k.lin(0,0,0,650,'#ffd27e','#fff0b6'));
  k.ellipse(730,303,362,286,'#ffbd6e');
  k.ellipse(730,303,320,247,'#ffd183');
  for(let y=54;y<529;y+=30)for(let x=27;x<1280;x+=30){
    if((x-730)**2/362**2+(y-303)**2/286**2>1)k.circle(x,y,2,'#ba624742');
  }
  k.rect(0,545,1280,175,'#e7a16e');
  k.line([[0,544],[1280,544]],ink,7);
  k.ellipse(684,620,496,65,'#b86a5e');
  k.ellipse(684,610,496,65,'#ff9d82',{stroke:ink,width:5});
  k.ellipse(684,610,438,47,'#f27e70',{stroke:'#ffbe98',width:4});
}

function couch(k,squash,front){
  k.layer({x:727,y:593,sx:1+squash*.09,sy:1-squash*.24},()=>{
    if(!front){
      k.poly([[-290,-53],[-227,-53],[-244,32],[-285,32]],'#69474c',outline);
      k.poly([[239,-53],[293,-53],[300,32],[262,32]],'#69474c',outline);
      k.rr(-325,-252,650,230,71,'#258e86',outline);
      k.rr(-305,-245,300,180,64,green,outline);
      k.rr(3,-245,299,180,64,green,outline);
      for(const x of [-159,148]){
        k.line([[x-88,-202],[x-23,-212],[x+42,-212]],'#a5f5cb',7);
        k.circle(x,-168,8,'#258e86');
      }
      k.rr(-292,-117,583,70,33,'#99efd1',outline);
    }else{
      k.rr(-316,-79,632,83,33,'#258e86',outline);
      k.rr(-293,-86,586,41,20,'#75e7be',{stroke:ink,width:6});
      for(const x of [-365,265]){
        k.rr(x,-151,102,133,43,green,outline);
        k.line([[x+28,-125],[x+62,-125]],'#a5f5cb',7);
      }
    }
  });
}

function viewer(k,pose){
  const {x,y,rot,sx=1,sy=1,air=0,blink=0}=pose;
  k.layer({x,y,rot,sx,sy},()=>{
    k.layer({x:-55,y:21,rot:-23*air},()=>{
      k.rr(-62,3,75,53,21,'#7260b0',outline);
      k.rr(-97,7,52,43,19,ink);
      k.rr(-98,31,55,15,7,cream);
    });
    k.rr(-123,-10,97,53,23,'#8b75d5',outline);
    k.rr(-151,-3,52,45,18,ink);
    k.rr(-151,26,52,16,7,cream);
    k.rr(-69,-59,157,108,47,coral,outline);
    k.line([[-34,-38],[13,-38],[31,-32]],'#ffb273',8);
    k.layer({x:21,y:10,rot:-32*air},()=>{
      k.rr(0,0,79,26,13,'#ffa676',{stroke:ink,width:7});
      k.ellipse(75,13,18,15,'#ffa676',{stroke:ink,width:6});
    });
    k.ellipse(89,-22,54,52,'#ffab79',outline);
    k.ellipse(67,-27,51,18,ink);
    k.ellipse(55,-56,30,21,ink);
    k.ellipse(82,-61,29,19,ink);
    k.circle(63,-21,14,'#ffab79',{stroke:ink,width:5});
    k.ellipse(108,-31,11,15*(1-blink),cream);
    k.ellipse(112,-31,5,8*(1-blink),ink);
    if(blink>.5)k.line([[99,-31],[116,-31]],ink,4);
    k.ellipse(129,-11,12,8,'#ffab79',{stroke:ink,width:5});
    k.line([[99,8],[110,12],[121,8]],ink,4);
    k.ellipse(90,-6,10,5,'#ed795f');
  });
}

function launchPose(t){
  const wind=clamp((t-.55)/.63);
  if(t<1.18)return {x:163+48*wind,y:424+22*ease.inOut(wind),rot:-91+26*wind,sx:1+.13*wind,sy:1-.14*wind};
  const u=clamp((t-1.18)/(impact-1.18));
  return {x:211+516*ease.inOut(u),y:446-275*Math.sin(Math.PI*u)+15*u,rot:mix(-65,2,ease.out(u)),air:Math.sin(Math.PI*u)};
}

function dive(k,squash){
  const age=k.t-impact;
  if(age<0){
    if(k.t>1.36){
      for(let i=0;i<3;i++){
        const trail=launchPose(k.t-.11*(i+1));
        k.line([[trail.x-171,trail.y+42+i*14],[trail.x-95,trail.y+42+i*14]],i===0?coral:'#a8616f',6,{alpha:.56-.14*i});
      }
    }
    viewer(k,launchPose(k.t));
  }else{
    const recoil=age<.58?Math.sin(Math.PI*clamp((age-.12)/.46))*34:0;
    const blink=clamp(1-Math.abs(k.t-4.8)/.15);
    viewer(k,{x:727+48*ease.out(clamp(age/.52)),y:461+31*squash-recoil,rot:3+4*squash,sx:1+.19*squash,sy:1-.28*squash,blink});
  }
}

function burst(k,at,x,y){
  const age=k.t-at;
  if(age<0||age>.76)return;
  for(let i=0;i<18;i++){
    const a=i*Math.PI/9, r=43+ease.out(age/.76)*mix(115,314,rnd(i,7));
    const p=[x+Math.cos(a)*r,y+Math.sin(a)*r*.46];
    const len=9+23*rnd(i,4);
    k.line([p,[p[0]+Math.cos(a)*len,p[1]+Math.sin(a)*len]],i%3?ink:cream,4,{alpha:1-age/.76});
  }
}

function logo(k){
  if(k.t<2.29)return;
  const drop=k.p(2.29,logoHit,'in');
  const bounce=k.t>=logoHit?Math.sin(Math.PI*k.p(logoHit,3.18,'linear'))*33:0;
  const turn=k.tween(2.29,3.18,-10,-4,'out');
  k.layer({x:644,y:mix(-180,213,drop)-bounce,rot:turn},()=>{
    const pts=[[-359,-88],[296,-101],[378,-35],[343,75],[-303,108],[-379,46]];
    k.layer({x:11,y:17},()=>k.poly(pts,ink,outline));
    k.poly(pts,coral,outline);
    k.line([[-337,-64],[274,-77],[342,-23]],'#ffad7a',5);
    k.text('RizzTV',-4,52,{font:'DejaVu Sans',weight:900,italic:true,size:144,fill:cream,stroke:ink,width:7});
    k.poly([[-330,-13],[-324,6],[-306,12],[-324,18],[-330,36],[-336,18],[-355,12],[-336,6]],cream);
    k.poly([[321,-21],[326,-4],[343,1],[326,6],[321,23],[316,6],[299,1],[316,-4]],cream);
  });
  const u=k.p(3.15,3.68,'back');
  k.layer({x:1011,y:335,scale:u,rot:7},()=>{
    k.rr(-187,-26,374,56,16,cream,{stroke:ink,width:6});
    k.text('LAND ON SOMETHING GOOD.',0,10,{font:'DejaVu Sans Mono',size:24,weight:700,fill:ink});
  });
}

export default defineFilm({
  id:'bumper-couch-dive',
  format:'bumper',
  title:'Couch Dive',
  tagline:'Land on something good.',
  seconds:6.5,
  editorial:{mode:'fiction'},
  draw(k){
    const age=k.t-impact;
    const squash=age<0?0:Math.exp(-age*8)*Math.cos(age*20);
    room(k);
    k.cam({shake:age<0?0:7*Math.exp(-age*8)},()=>{
      couch(k,squash,false);
      dive(k,squash);
      couch(k,squash,true);
      burst(k,impact,734,491);
    });
    burst(k,logoHit,642,220);
    logo(k);
    k.text('FICTION · SYNTHETIC',42,682,{align:'left',size:20,tracking:2,stroke:'#11151e',width:5});
  },
  sound(s){
    s.music({bpm:120,chords:'G Em',drums:{wood:'x..x..x.',snap:'....x...'},drumTo:2,
      melody:[{voice:'marimba',notes:'G4:3 B4:3 D5:2 -:2 B4:2 D5:2 E5:2 G5:3',gain:.72}],
      parts:[{voice:'bass',pattern:'x...x...',mode:'root',octave:2,length:3,gain:.44}]},{to:2.38,gain:.43,fadeOut:.12});
    s.q('whoosh_fast',1.52,{gain:.2,rate:.75,pan:-.24,to:2.45});
    s.q('impact_thud',impact,{gain:.63,rate:.83});
    s.q('impact_thud',logoHit,{gain:.34,rate:1.41,pan:.05});
    s.q('commercial_pop',3.2,{gain:.22,pan:.26});
    s.music({bpm:120,melody:[
      {voice:'brass',notes:'G4+D5:2 B4+E5:2 D5+G5:7',gain:.55},
      {voice:'marimba',notes:'G3:2 -:2 D4:2 E4:2 G4:8',gain:.55},
      {voice:'pad',notes:'-:4 G3+B3+D4+E4:25',gain:.32}
    ]},{from:logoHit,gain:.61,fadeOut:.52});
  }
});
