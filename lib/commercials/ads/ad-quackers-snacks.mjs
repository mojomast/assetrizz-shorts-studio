import {defineAd} from '../kit.mjs';

const INK='#391628', RED='#cf392c', PAPER='#fff0cc', GOLD='#ffb448', EDGE='#a75028';
const DISPLAY={font:'Liberation Sans Narrow',weight:700};
const LABEL={font:'Liberation Sans',weight:700};
const ROLL_CALL=[6.5,7,7.5,8.5];
const DIP=12.5;

function silhouette(c,bill){
  c.beginPath();
  c.moveTo(-92,-1);
  c.bezierCurveTo(-70,12,-37,1,-17,-21);
  c.bezierCurveTo(-15,-62,3,-77,28,-76);
  c.bezierCurveTo(52,-76,65,-61,66,-42);
  c.quadraticCurveTo(108,-41,96,-22);
  c.quadraticCurveTo(85,-14+bill,61,-17+bill);
  c.bezierCurveTo(54,32,28,52,-19,52);
  c.bezierCurveTo(-60,53,-85,34,-92,-1);
  c.closePath();
}

function cracker(k,x,y,scale,rot=0,call=0){
  k.layer({x,y,scale,rot,sx:1+.06*call,sy:1-.10*call},()=>{
    k.layer({y:10},()=>{silhouette(k.ctx,8*call);k.ink(EDGE,{stroke:INK,width:3})});
    silhouette(k.ctx,8*call);
    k.ink(k.lin(0,-80,0,52,'#ffe294',GOLD,'#df8033'),{stroke:EDGE,width:3});
    k.layer({clip:c=>silhouette(c,8*call)},()=>{
      for(let i=0;i<90;i++){
        const x=k.rnd(i,1)*198-96,y=k.rnd(i,2)*127-76;
        k.ellipse(x,y,1+k.rnd(i,3)*1.5,1,i%3?EDGE:PAPER,{alpha:.28});
      }
    });
    if(call>0)k.poly([[56,-26],[91,-30],[84,-23+9*call],[63,-23+6*call]],INK,{alpha:call});
    k.line([[54,-26],[67,-25+7*call],[85,-27+6*call]],EDGE,2.6);
    k.arc(-16,13,29,70,264,{stroke:EDGE,width:2.5,alpha:.7});
    for(const [a,b] of [[-29,9],[-14,15],[2,8],[-18,29]])k.circle(a,b,2.6,EDGE);
    k.circle(40,-48,5.2,INK);
    k.circle(41,-49,1.4,PAPER);
  });
}

function pulse(k,at){return k.p(at-.1,at+.08,'in')*(1-k.p(at+.08,at+.31))}

function waves(k,x,y,at,fill=INK){
  for(let i=0;i<3;i++){
    const u=k.p(at+i*.05,at+.47+i*.05,'out');
    if(u>0&&u<1)k.arc(x,y,18+i*18+u*23,50,130,{stroke:fill,width:6,alpha:1-u*.9});
  }
}

function sleeve(k,x,y,scale,rot){
  k.layer({x,y,scale,rot,shadow:[8,12,16,'#39162845']},()=>{
    k.poly([[-152,-202],[146,-202],[160,-156],[152,199],[-145,199],[-160,161]],RED,{stroke:INK,width:5});
    k.poly([[146,-202],[160,-156],[152,199],[120,173],[131,-171]],'#ac2c27');
    k.poly([[-152,-187],[145,-187],[145,-172],[-151,-172]],PAPER);
    k.poly([[-146,171],[149,171],[152,190],[-145,190]],PAPER);
    for(let i=0;i<27;i++){
      k.line([[-142+i*11,-200],[-142+i*11,-191]],INK,1.5,{alpha:.4});
      k.line([[-138+i*10.5,191],[-138+i*10.5,197]],INK,1.5,{alpha:.4});
    }
    k.text('QUACKERS',-6,-100,{...DISPLAY,fill:PAPER,size:63,max:266,rot:-6,quiet:true});
    k.circle(-4,17,80,PAPER,{stroke:INK,width:3});
    k.circle(-4,17,70,null,{stroke:RED,width:2});
    cracker(k,-5,22,.67,-12);
    k.text('DUCK CRACKERS',-5,131,{...LABEL,fill:PAPER,size:24,max:253,tracking:1});
  });
}

function pond(k,x,y,fill=RED){
  for(let i=0;i<7;i++)k.ellipse(x,y,86+i*47+k.wave(.23,i*.04)*8,25+i*18,null,{stroke:fill,width:2,alpha:.31-i*.031});
}

function opener(k){
  k.bg(RED);
  k.poly([[665,0],[1280,0],[1280,720],[523,720]],PAPER);
  pond(k,950,483);
  const lift=k.tween(0,.55,38,0,'back'),q=pulse(k,.65);
  k.ellipse(932,498,183,28,'#39162825');
  cracker(k,914,345+lift+k.wave(.64)*6,2.55,-11+q*8,q);
  waves(k,1152,237,.65,RED);
  k.text('YOUR SNACK',72,311,{...DISPLAY,size:98,fill:PAPER,align:'left',max:454});
  k.text('HAS A BEAK.',70,428,{...DISPLAY,size:113,fill:GOLD,align:'left',max:461});
}

function solo(k){
  k.bg(PAPER);
  const q=pulse(k,3.75),p=k.p(3,3.38,'back');
  k.circle(443,359,255+q*8,RED);
  for(let i=0;i<3;i++)k.circle(443,359,190+i*20,null,{stroke:PAPER,width:2,alpha:.39});
  cracker(k,443,380,2.5+.24*p,-13+q*9+k.wave(.6)*2,q);
  waves(k,689,261,3.75,RED);
  k.text('IT QUACKS.',777,400,{...DISPLAY,size:113,fill:INK,align:'left',max:432});
}

function flock(k){
  k.bg(INK);
  k.text('NOW IN SURROUND.',640,180,{...DISPLAY,size:99,fill:PAPER,max:1050});
  for(const [i,x] of [261,640,1019].entries()){
    const at=ROLL_CALL[i],q=Math.max(pulse(k,at),pulse(k,ROLL_CALL[3]));
    const y=415+k.tween(6+i*.09,6.38+i*.09,90,0,'back');
    k.circle(x,y,135,RED,{stroke:GOLD,width:2});
    k.circle(x,y,121,null,{stroke:PAPER,width:2,alpha:.55});
    cracker(k,x-9,y+12+k.wave(.65,i*.24)*5,1.12,-10+q*9,q);
    waves(k,x+105,y-24,at,GOLD);
    waves(k,x+105,y-24,ROLL_CALL[3],PAPER);
    for(let j=0;j<5;j++)k.rr(x-49+j*21,592-(j+1)*7,12,8+(j+1)*7,4,j<1+q*5?GOLD:'#744054');
  }
}

function endCard(k){
  k.bg(PAPER);
  k.poly([[750,0],[1280,0],[1280,720],[670,720]],GOLD);
  pond(k,969,542,INK);
  const p=k.p(10,10.5,'back'),q=pulse(k,DIP);
  sleeve(k,925,323+(1-p)*75,1.07,-9+k.wave(.38)*1.1);
  k.ellipse(1043,602,150,29,'#39162831');
  k.ellipse(1044,562,143,41,RED);
  k.ellipse(1044,548,143,41,INK);
  k.ellipse(1044,544,128,29,'#ffe8a6');
  const lift=k.tween(DIP-.12,DIP+.22,0,1,'back');
  if(k.t>DIP-.12)k.layer({clip:[907,423,268,133]},()=>cracker(k,1040,581-lift*57,.57,-9,q));
  waves(k,1092,510,DIP,INK);
  k.rr(64,208,547,140,27,RED,{stroke:INK,width:4});
  k.rr(76,220,523,116,19,null,{stroke:PAPER,width:2});
  k.text('QUACKERS',337,316,{...DISPLAY,size:118,fill:PAPER,max:491});
  k.text('The crunch that talks back.',68,409,{...LABEL,align:'left',fill:INK,size:36,max:540});
  k.text('Even the dip quacks.',69,519,{...LABEL,align:'left',fill:INK,size:38,alpha:k.p(DIP,DIP+.25)});
  k.legal('Net weight excludes echoes.',{fill:INK,y:687,size:20});
}

export default defineAd({
  id:'ad-quackers-snacks',title:'Quackers',tagline:'The crunch that talks back.',seconds:15,
  draw(k){
    if(k.t<3)opener(k);
    else if(k.t<6)solo(k);
    else if(k.t<10)flock(k);
    else endCard(k);
    k.wipe(3,{type:'slide',color:INK,dur:.36});
    k.wipe(10,{type:'slide',color:RED,dur:.42});
  },
  sound(s){
    s.music({bpm:120,chords:'F Bb Dm C',drums:{wood:'x.....x.........',snap:'....x.......x...'},drumGain:.56,
      parts:[{voice:'bass',mode:'fifth',octave:2,pattern:'x.....x.x....x..',length:3,gain:.58},{voice:'marimba',mode:'arp',pattern:'..x.x...x...x.x.',length:2,gain:.37}],
      melody:[{voice:'pluck',notes:'A4:3 C5:3 F5:2 -:4 C5:4 D5:3 Bb4:3 F5:6 -:4 A4:4 D5:2 E5:2 F5:4 -:4 G4:4 E5:2 D5:2 C5:8',loop:true,gain:.48}]
    },{from:0,to:10,gain:.68});
    s.music({bpm:120,chords:'F',parts:[{voice:'organ',pattern:'x...................',length:18,gain:.29}],
      melody:[{voice:'marimba',notes:'C5:3 A4:3 G4:2 F5:10',gain:.7}]
    },{from:10,to:12.3,gain:.74});
    const quack=(at,pan,rate,gain=.45)=>s.q('goose_honk',at,{pan,rate,gain,to:at+.32,fadeOut:.065});
    quack(.65,.37,1.48);quack(3.75,-.22,1.31,.57);
    ROLL_CALL.slice(0,3).forEach((at,i)=>quack(at,(i-1)*.8,1.36+i*.13));
    [-.75,0,.75].forEach((pan,i)=>quack(ROLL_CALL[3]+i*.025,pan,1.33+i*.16,.28));
    quack(DIP,.5,1.18,.6);
    s.q('water_slosh',DIP-.13,{pan:.4,gain:.23,to:13.35,fadeOut:.26});
    s.music({bpm:120,chords:'F',melody:[{voice:'marimba',notes:'C5:2 A4:2 G4:2 F4:9',gain:.55}],parts:[{voice:'bass',mode:'root',octave:2,pattern:'......x.........',length:8,gain:.4}]},{from:13.05,to:15,gain:.63});
  }
});
