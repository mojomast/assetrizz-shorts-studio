import {defineAd} from '../kit.mjs';

const INK='#091913', JADE='#305749', FOIL='#abc5ac', IVORY='#f1e8d7';
const SERIF='GFS Baskerville', SANS='Inter';
const TAGLINE='For people who already own everything.';
const SCENES=[
  ['Desire has','a weight.'],
  ['Sourced from','a single wall.'],
  ['Top note:','a hint of dust.'],
  ['Heart note:','more dust.'],
  ['Base note:','the wall.'],
  ['Wrapped by hand.','Still a brick.'],
  ['Apply to','absolutely nothing.'],
  ['Now available without','a spray nozzle.']
];

function point(k,[a,b,c,d],u,v){
  return a.map((x,i)=>k.mix(k.mix(x,b[i],u),k.mix(d[i],c[i],u),v));
}

function surface(k,q,{velvet=false,seed=0,light=1}={}){
  const [x,y]=q[0], [ex,ey]=q[2], reds=velvet?
    ['#c1516a','#79263e','#360d20']:['#e88b66','#a9523c','#592923'];
  k.poly(q,k.lin(x,y,ex,ey,...reds),{stroke:'#291916',width:1.4});
  k.layer({clip:c=>{q.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath()}},()=>{
    const glint=.5+.28*k.wave(.23);
    for(let i=0;i<(velvet?310:110);i++){
      const u=k.rnd(i,seed),v=k.rnd(i,seed+1),[a,b]=point(k,q,u,v);
      const alpha=(velvet?.17:.3)*(.3+.7*k.rnd(i,seed+2));
      if(velvet)k.line([[a,b],[a-2+6*k.rnd(i,seed+3),b-3]],i%3?'#ffd1bf':'#290b1b',1.4,{alpha});
      else k.ellipse(a,b,1+4*k.rnd(i,seed+3),.6+2*k.rnd(i,seed+4),i%4?'#5f2b28':'#ffd1a0',{alpha});
    }
    if(velvet){
      const lx=k.mix(x,ex,glint),ly=k.mix(y,ey,glint);
      k.ellipse(lx,ly,150,135,k.rad(lx,ly,130,'#ff899a50','#ff899a00'));
    }
    k.poly(q,'#160c15',{alpha:1-light});
  });
}

function brick(k,x,y,{scale=1,rot=0,depth=1,wrap=.76}={}){
  k.layer({x,y,scale,rot},()=>{
    const A=[-183,-34],B=[116,-10],C=[116,92],D=[-183,65];
    const E=[B[0]+96*depth,B[1]-67*depth],F=[E[0],E[1]+97],G=[A[0]+96*depth,A[1]-67*depth];
    const top=[A,B,E,G], front=[A,B,C,D], side=[B,E,F,C];
    const partial=q=>[q[0],point(k,q,wrap,0),point(k,q,wrap,1),q[3]];
    surface(k,side,{seed:20,light:.53});
    surface(k,top,{seed:30});surface(k,front,{seed:40,light:.84});
    if(wrap>0){
      const tv=partial(top),fv=partial(front);
      surface(k,tv,{velvet:true,seed:50});surface(k,fv,{velvet:true,seed:60,light:.9});
      k.line([tv[2],tv[1],fv[2]],'#300d21',6);
      k.line([tv[2],tv[1],fv[2]],'#e5828d',2);
      k.line([point(k,tv,.96,.95),point(k,tv,.96,.05),point(k,fv,.96,.95)],'#f0ab99',1.5,{dash:[2,5]});
      for(let i=0;i<64;i++){
        const q=i<32?tv:fv,[a,b]=point(k,q,1,k.rnd(i,64));
        k.line([[a-2,b+1],[a+2.5*k.rnd(i,65),b-2]],i%3?'#f1909b':'#68213a',1.2,{alpha:.55});
      }
      k.line([tv[3],tv[0],fv[3]],'#d37688',1.8,{alpha:.7});
      if(wrap>.42)k.layer({x:-183+140*wrap,y:18+11*wrap,rot:4.6,scale:Math.min(wrap/.76,1)},()=>{
        k.rr(-26,-18,52,36,5,k.lin(0,-18,0,18,'#c2cbb0','#797f68','#aeb69a'),{stroke:'#49382f',width:2});
        k.rr(-22,-14,44,28,3,null,{stroke:'#e8dfc0',width:1});
        monogram(k,0,0,.42,'#3f4237');
      });
    }
    k.line([G,E,B,C],'#ffb092',1.5,{alpha:.65});
    k.line([D,C,F],'#251c18',3);
  });
}

function monogram(k,x,y,scale,color=FOIL){
  k.layer({x,y,scale},()=>{
    k.poly([[0,-32],[24,0],[0,32],[-24,0]],null,{stroke:color,width:2});
    k.line([[-10,-10],[0,13],[10,-10]],color,2.6);
    k.line([[0,-18],[0,20]],color,1.4);
  });
}

function arch(k,x,y,r,color,width=1.5){
  const c=k.ctx;
  c.beginPath();c.moveTo(x-r,620);c.lineTo(x-r,y);
  c.arc(x,y,r,Math.PI,0);c.lineTo(x+r,620);
  k.ink(null,{stroke:color,width});
}

function stage(k,{x=858,night=false}={}){
  const light=x+28*k.wave(.12);
  k.bg(k.lin(0,0,1280,720,'#0b1816',night?'#102322':'#17372d','#081310'));
  k.bg(k.rad(light,342,620,night?'#3d555b':'#406954','#172f2940','#07171300'));
  k.layer({clip:[36,56,1208,608]},()=>{
    for(let i=0;i<4;i++)arch(k,x,345,214+i*17,i%3===0?'#abc5ac33':'#abc5ac18',i===0?2:1);
    k.ellipse(x,625,340,75,k.rad(x,625,230,'#8dad823a','#20302900'));
    k.line([[55,620],[1225,620]],'#abc5ac38',1);
  });
  k.line([[48,56],[1232,56],[1232,664],[48,664],[48,56]],'#abc5ac63',1);
  [[48,56],[1232,56],[48,664],[1232,664]].forEach(([a,b])=>k.poly([[a,b-4],[a+4,b],[a,b+4],[a-4,b]],FOIL));
}

function shadow(k,x,y,rx){
  k.layer({x,y,sy:.23},()=>k.circle(0,0,rx,k.rad(0,0,rx,'#050b09dd','#050b0900')));
}

function pedestal(k,x,y,w=290,h=95){
  k.rect(x-w/2,y,w,h,k.lin(x-w/2,0,x+w/2,0,'#152721',JADE,'#152721'));
  k.ellipse(x,y+h,w/2,29,k.lin(x-w/2,0,x+w/2,0,'#152721',JADE,'#152721'));
  k.ellipse(x,y,w/2,29,k.lin(x,y-29,x,y+29,'#263f34','#628373'),{stroke:'#abc5ac69',width:1.5});
  k.ctx.beginPath();k.ctx.ellipse(x,y+11,w/2,29,0,0,Math.PI);k.ink(null,{stroke:'#abc5ac58',width:1.5});
}

function motes(k,x,y,n,spread=260){
  for(let i=0;i<n;i++){
    const p=k.rnd(i,71),a=x+(p-.5)*spread+15*k.wave(.14,p);
    const b=y+(k.rnd(i,72)-.5)*300-16*k.wave(.18,p);
    const r=1+k.rnd(i,73)*3;
    k.circle(a,b,r,IVORY,{alpha:.13+.33*k.rnd(i,74)*(.65+.35*k.wave(.2,p))});
  }
}

function wall(k,x,y,missing=false){
  k.layer({x,y},()=>{
    for(let r=0;r<5;r++)for(let i=0;i<5;i++){
      const a=(i-2)*130+(r%2)*64,b=(r-2)*68;
      k.rr(a,b,122,60,5,'#081410');
      if(r===2&&i===2&&missing)continue;
      k.layer({alpha:.8},()=>{
        k.rr(a,b-2,122,58,4,k.lin(a,b,a+108,b+56,'#b06b57','#613c37','#3a2828'),{stroke:'#e7a38a55',width:1});
        for(let j=0;j<13;j++)k.circle(a+6+110*k.rnd(j+i*13,r+100),b+4+45*k.rnd(j+r*13,i+111),1.1,'#e9bfa0',{alpha:.44});
      });
    }
  });
}

function picture(k,i,at,x){
  const drift=k.wave(.18)*5, approach=k.p(at,at+.9,'out');
  if(i===0){
    motes(k,x,342,25,430);
    shadow(k,x,588,236);
    brick(k,x+85*(1-approach),386+drift,{scale:k.tween(at,at+3,1.58,1.37,'inOut'),rot:-14+4*approach});
  }else if(i===1||i===4){
    const pull=k.p(at+.49,at+1.48,'inOut');
    k.layer({clip:[x-300,140,600,376,12]},()=>{
      wall(k,x-40,329,i===1&&k.t>=at+.49);
      k.rect(x-300,140,600,376,k.rad(x,326,380,'#07100c00','#07100caa'));
    });
    if(i===1&&k.t>=at+.49){
      brick(k,x+42+38*pull,346+82*pull,{scale:.4+.48*pull,rot:-4-3*pull,depth:.24+.76*pull,wrap:0});
    }
  }else if(i===2||i===3){
    const heavy=i===3;
    const radius=heavy?190:157;
    k.circle(x,355,radius,k.rad(x-56,277,390,'#9fb5a254','#12362c9c','#0a1815'),{stroke:'#c0d2b57f',width:2});
    k.circle(x,355,radius-11,null,{stroke:'#abc5ac49',width:1});
    k.layer({clip:c=>c.arc(x,355,radius-12,0,Math.PI*2)},()=>{
      motes(k,x,356,heavy?165:22,heavy?404:260);
      if(heavy)k.ellipse(x-32,439,186,79,k.rad(x-32,439,158,'#d7bb8f78','#efc59d00'));
    });
    k.arc(x,355,radius+6,-130+drift,8+drift,{stroke:FOIL,width:2});
    k.arc(x,355,radius+6,43+drift,134+drift,{stroke:'#abc5ac62',width:1.5});
  }else if(i===5){
    shadow(k,x,573,267);
    pedestal(k,x,528,325,45);
    brick(k,x,423,{scale:1.15,rot:-6+3*approach,wrap:k.keys([[at,.08],[at+.21,.08],[at+1.14,.83,'out'],[at+1.55,.76]])});
  }else if(i===6){
    shadow(k,x,552,242);
    const lift=k.keys([[at,382],[at+.6,328],[at+1.07,328],[at+1.45,370,'in']]);
    k.ellipse(x,357,195+14*approach,161,null,{stroke:'#abc5ac54',width:1.5});
    k.line([[x-230,357],[x-173,357]],FOIL,1);
    k.line([[x+173,357],[x+230,357]],FOIL,1);
    brick(k,x,lift,{scale:.9,rot:-9+drift});
  }else{
    pedestal(k,x,502,292,57);shadow(k,x,487,175);
    brick(k,x,418+drift*.3,{scale:1,rot:-3,depth:1.18});
    k.line([[x+118,386],[x+190,263],[x+226,263]],FOIL,1.5);
    k.circle(x+118,386,4,FOIL);
    k.circle(x+251,263,24,null,{stroke:FOIL,width:2});
    k.line([[x+235,279],[x+267,247]],FOIL,2);
  }
}

function editorial(k,i){
  const at=i*3, left=i%2===0, x=left?110:711, hero=left?891:344;
  const alpha=k.p(at,at+.36)*(1-k.p(at+2.77,at+3,'in'));
  stage(k,{x:hero,night:i===2||i===3});
  picture(k,i,at,hero);
  k.layer({alpha,y:24*(1-k.p(at,at+.47,'out'))},()=>{
    const chapter=String(i+1).padStart(2,'0');
    k.text(chapter,x,224,{font:SANS,weight:500,size:19,tracking:4,fill:FOIL,align:'left',small:true});
    k.line([[x+49,217],[x+135,217]],FOIL,1.5);
    SCENES[i].forEach((line,j)=>{
      k.text(line,x,307+j*81,{font:SERIF,weight:400,size:85,max:463,italic:!!j,fill:j?FOIL:IVORY,align:'left'});
    });
  });
}

function endCard(k){
  const enter=k.p(24,24.55),x=913,bounce=k.keys([[26.48,440],[27,0,'in'],[27.17,18,'out'],[27.37,0]]);
  const jolt=k.keys([[27,0],[27.08,8,'out'],[27.19,-2],[27.34,0]]);
  stage(k,{x});
  pedestal(k,x,528+jolt,430,72);
  shadow(k,x,520+jolt,184);
  if(k.t>=26.48)k.layer({clip:[694,61,536,485]},()=>{
    brick(k,1012,397-bounce+jolt,{scale:.98,rot:6});
  });
  brick(k,855,437+jolt-16*(1-enter),{scale:1.13,rot:-8});
  k.layer({alpha:enter,y:19*(1-enter)},()=>{
    monogram(k,127,178,.77);
    k.line([[161,178],[239,178]],FOIL,1.4);
    k.text('Velvet',108,291,{font:SERIF,size:127,weight:400,fill:IVORY,align:'left'});
    k.text('Brick',124,393,{font:SERIF,size:129,weight:400,italic:true,fill:FOIL,align:'left'});
    k.text(TAGLINE,111,462,{font:SANS,size:23,weight:500,fill:IVORY,align:'left'});
  });
  k.text('Refills weigh exactly the same.',111,546,{font:SERIF,size:36,weight:400,fill:FOIL,align:'left',alpha:k.p(27.04,27.36)});
  k.legal('Not a fragrance. Do not stack ambitions.',{y:697,size:17,font:SANS,fill:'#c5d0bd'});
}

export default defineAd({
  id:'velvet-brick',title:'Velvet Brick',tagline:TAGLINE,seconds:30,cast:{},
  draw(k){
    if(k.t<24)editorial(k,Math.floor(k.t/3));else endCard(k);
  },
  sound(s){
    s.music({bpm:120,beatsPerChord:6,chords:'Dm7 Bbmaj7 Gm7 A7',
      parts:[{voice:'pad',pattern:'x.......................',length:25,octave:3,gain:.42},
        {voice:'sub',mode:'root',pattern:'x.......................',length:19,octave:2,gain:.25}],
      melody:[{voice:'piano',notes:'A4:5 F4:4 E5:7 -:8 | D5:5 A4:4 F4:7 -:8 | Bb4:5 G4:4 D5:7 -:8 | E5:5 C#5:4 G4:7 -:8',gain:.39,loop:true},
        {voice:'strings',notes:'D4+F4:22 -:2 | D4+A4:22 -:2 | G3+D4:22 -:2 | G3+C#4:22 -:2',gain:.23,loop:true}]},
    {to:24,gain:.63,fadeIn:.05,fadeOut:.2});
    s.music({bpm:120,melody:[
      {voice:'piano',notes:'A4:4 E5:4 F5:4 D5:10',gain:.64},
      {voice:'pad',notes:'D3+A3+E4+F4:21',gain:.46}]},
    {from:24,to:26.65,gain:.61,fadeOut:.13});
    s.music({bpm:120,melody:[{voice:'strings',notes:'D3+A3+D4+F4:24',gain:.43}]},
    {from:27.17,to:30,gain:.46,fadeIn:.11,fadeOut:.7});
    s.q('sub_drop',.08,{gain:.24});
    s.q('drawer_metal',3.49,{gain:.21,rate:.83});
    s.q('commercial_sparkle',6,{gain:.2,rate:.73});
    s.q('whoosh_slow',9,{gain:.19,rate:.84});
    s.q('carton_thump',12,{gain:.3,rate:.8});
    s.q('fabric_rustle',15.25,{gain:.32,rate:.85});
    s.q('whoosh_slow',18.06,{gain:.15,rate:1.2});
    s.q('light_switch',21,{gain:.25});
    s.q('impact_thud',27,{gain:.62,rate:.78});
  }
});
