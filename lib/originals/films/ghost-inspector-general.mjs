import {defineFilm,mix} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import {IVORY,BRASS,INK,MINT,OXBLOOD,serif,mono,candle,house,exitDoor,chandelier,apparition,breath} from './ghost-inspector-general-art.mjs';

const line=(from,to,who,text)=>({from,to,who,text});
const CHANDELIER_IMPACT=92.35;
const lines=[
  line(1.4,4.2,'k','Did it knock from our side?'),
  line(4.5,7.1,'m','From inside the clipboard.'),
  line(14.1,17.6,'m','Borough inspection. Is the owner in?'),
  line(18,21.7,'k','The deed says “missing, presumed upstairs.”'),
  line(23.5,26.9,'m','We can start without the owner.'),
  line(29.4,32.4,'k','The cold spot is following you.'),
  line(32.9,37.1,'m','Then it’s an unpermitted mobile cold spot.'),
  line(38.1,41.5,'k','Do I list that as heating or plumbing?'),
  line(42.1,44.7,'m','Put it down as weather.'),
  line(48,51.7,'m','Good evening. Are you the owner?'),
  line(52.3,55.9,'g','I am the thing that waits beyond the veil.'),
  line(56.3,60.2,'k','Could you wait a little to your left?'),
  line(60.8,64,'m','You’re blocking the fire exit.'),
  line(65.2,68.6,'g','I have stood here since the flood.'),
  line(69.2,72.7,'k','Then it’s probably not a warning anymore.'),
  line(75.6,79,'m','Is there a load rating on that chandelier?'),
  line(80,83.5,'g','It is held up by my unfinished business.'),
  line(84.3,87.6,'k','Does that include the weight of the candles?'),
  line(88.3,91.5,'g','My business was nearly finished.'),
  line(96.5,99.4,'m','Write down “intermittent support.”'),
  line(100.2,103.8,'k','And “fixture now at accessible height.”'),
  line(106.1,109.5,'m','Three violations. I’ll need a signature.'),
  line(110.4,113.9,'g','The last man who asked me that is dust.'),
  line(114.6,117.7,'k','Initials are fine if you’re in a hurry.'),
  line(119.3,122.5,'g','I wish to appeal. I own the house.'),
  line(123,126.6,'m','On what grounds?'),
  line(127.4,131.4,'g','Every night, two men with clipboards appear.'),
  line(131.8,135.4,'g','They won’t leave until I sign something.'),
  line(136,139.1,'k','Oh. We’re the haunting.'),
  line(139.7,143.4,'m','We’ll be back Tuesday to inspect ourselves.')
];
const speaking=(k,who)=>lines.some(l=>l.who===who&&k.on(l.from,l.to));
const set=(k,name,scale=1)=>k.layer({x:640,y:360,scale},()=>place(k,'set.'+name,0,360));
const prop=(k,name,x,y,scale,rot=0)=>place(k,'prop.'+name,x,y,{scale,rot});

function look(k,{lights=[[640,362,555]],night=false,dark=.34}={}){
  k.grade(night?'night':'horror',night?.54:.56);
  k.spot(lights,{dark,color:night?'#060d21':'#100c15'});
  k.vignette(.57);
  k.letterbox(2.25,'#090b10');
}

function manor(k,{door=true,open=0}={}){
  set(k,'heritage-portrait-curtain',1.16);
  k.rect(-350,-350,1980,1250,'#162024',{alpha:.56});
  k.rect(-350,502,1980,440,k.lin(0,502,0,850,'#2a2225','#4a3633','#211b20'));
  for(let i=-7;i<8;i++)k.line([[640+i*96,504],[640+i*217,910]],'#191920',3,{alpha:.65});
  k.line([[-300,514],[1580,514]],'#a98b66',4,{alpha:.46});
  if(door)exitDoor(k,640,352,1.03,{open});
  prop(k,'wingback-recliner',1090,647,.66);
  prop(k,'side-table',171,606,.82);
  candle(k,171,482,1.14);
}

function inspector(k,who,x,y,s,{motion='hold-low',from=0,emotion='deadpan',flip=false,board=true}={}){
  k.actor(who,x,y,s,{motion,from,emotion,flip,shadow:false});
  if(board){
    const side=flip?-1:1;
    prop(k,who==='m'?'clipboard':'mini-clipboard',x+side*38*s,y-(who==='m'?153:186)*s,1.06*s,side*8);
  }
}

function coldRoom(k){
  set(k,'moonlit-bedsit',1.18);
  k.rect(397,36,404,253,k.lin(397,0,798,0,'#635b50','#544c45'));
  for(let x=414;x<799;x+=96)k.rect(x,36,31,253,'#ece3c111');
  k.layer({clip:[440,77,328,196]},()=>k.layer({x:604,y:175,scale:.31},()=>k.layer({x:-640,y:-360},()=>house(k))));
  k.rect(440,77,328,196,null,{stroke:'#594134',width:15});
  k.rect(448,85,312,180,null,{stroke:'#987950',width:3});
  k.rect(-180,596,1640,300,k.lin(0,596,0,840,'#413536','#251e28'));
  for(let i=-7;i<8;i++)k.line([[640+i*105,596],[640+i*205,900]],'#2b242a',3);
}

function portrait(k,who,{x=630,y=300,size=2.6,room='heritage-portrait-curtain',flip=false,motion='hold-low',emotion='deadpan',rot=0}={}){
  k.cam({zoom:1.08,rot},()=>{
    if(room==='moonlit-bedsit')coldRoom(k);
    else set(k,room,1.26);
    inspector(k,who,x,y+342*size,size,{flip,motion,emotion});
  });
  look(k,{lights:[[x-55,y+36,440]]});
}

function ghost(k,x,y,s,opts={}){
  apparition(k,x,y,s,{talk:speaking(k,'g'),...opts});
}

function exterior(k,start,{night=true}={}){
  const u=k.p(start,start+5,'linear');
  k.cam({zoom:1+.075*u},()=>house(k));
  asset('shot.rain').run(k,{start,count:56,alpha:.24,wind:-48,color:'#c7d9ed',floor:634});
  look(k,{night,dark:.18,lights:[[650,363,550],[1000,150,230]]});
}

function title(k){
  exterior(k,7.5);
  k.rect(0,70,1280,580,k.lin(0,80,0,650,'#090a1195','#101218bd','#0b0c16d8'));
  k.layer({x:640,y:357,alpha:k.p(7.5,8.35)},()=>{
    k.rect(-436,-246,872,492,null,{stroke:'#ac8756',width:2});
    k.rect(-421,-232,842,464,null,{stroke:'#ac875677',width:1});
    for(const x of [-420,420])for(const y of [-231,231])k.layer({x,y,rot:45},()=>k.rect(-6,-6,12,12,BRASS));
    k.text('BOROUGH OF BRACKENWICK',0,-171,{...mono,size:24,tracking:3,fill:BRASS});
    k.text('GHOST',0,-36,{...serif,size:141,tracking:15,fill:IVORY});
    k.text('INSPECTOR GENERAL',0,57,{...serif,size:65,max:766,tracking:3,fill:IVORY});
    k.line([[-280,102],[280,102]],BRASS,1);
    k.text('A MUNICIPAL HORROR',0,148,{...mono,size:26,tracking:5,fill:BRASS});
    k.text('FICTION · SYNTHETIC',0,195,{...mono,size:19,tracking:2,fill:'#d4b99c'});
  });
}

function doorInsert(k){
  const t=k.t,from=t<8?0:22;
  k.cam({zoom:k.tween(from,from+4,1.08,1.25),rot:-8,x:638,y:357,shake:t<1.05?2:0},()=>{
    manor(k,{open:t<8?0:k.p(22.2,24.8,'inOut')});
    if(t<8){
      const throb=k.p(.42,.48)-k.p(.49,.76);
      prop(k,'clipboard',855,528-throb*54,3.6,-13+throb*13);
      k.ring(862,371,.45,{r:119,color:'#e9be79',dur:.45});
    }
  });
  look(k,{lights:[[655,358,500],[887,392,310]],dark:.48});
}

function threshold(k){
  k.cam({zoom:1.07,rot:3},()=>{
    manor(k,{open:k.p(14,17.8,'inOut')*.15});
    inspector(k,'m',350,660,1.24,{emotion:'confident'});
    inspector(k,'k',922,663,1.18,{flip:true,emotion:'warm'});
    candle(k,1084,549,1.2);
  });
  look(k,{lights:[[325,333,320],[920,333,325],[660,282,280]]});
}

function cold(k){
  const x=k.tween(26,33.2,280,886,'linear'),u=k.p(27,31),y=493;
  k.cam({zoom:1.05,rot:-4},()=>{
    coldRoom(k);
    k.ellipse(x,y,262,113,k.rad(x,y,250,'#a0e5f5ba','#83bdff36','#83bdff00'),{alpha:u});
    inspector(k,'m',k.tween(26,33.2,360,805,'linear'),647,1.25,{motion:'walk',emotion:'confident'});
    inspector(k,'k',1018,648,1.22,{flip:true,emotion:'suspicious'});
    if(k.t>=28.5)breath(k,x,y-137,1.4);
  });
  look(k,{night:true,lights:[[x,373,485],[1000,300,270]],dark:.24});
}

function thermometer(k){
  k.bg('#101c23');
  k.cam({zoom:1.16,rot:9},()=>{
    coldRoom(k);
    k.rect(-250,-180,1800,1080,'#142527',{alpha:.60});
    k.circle(476,310,265,k.rad(476,310,265,'#89c8d54e','#96e5fd00'));
    prop(k,'thermometer',476,410,2.22,-12);
    breath(k,440,389,2.4);
  });
  k.text('LOCAL TEMPERATURE',810,258,{...mono,size:25,tracking:2,fill:MINT});
  k.text(k.t<34.2?'−06 °C':'−13 °C',810,375,{...serif,size:93,fill:IVORY});
  k.line([[667,399],[950,399]],BRASS,2);
  k.text('MOVING EAST',810,448,{...mono,size:24,fill:IVORY,tracking:4});
  look(k,{night:true,dark:.18});
}

const VIOLATIONS=['UNPERMITTED COLD SPOT','BLOCKED FIRE EXIT','NO LOAD RATING'];
function citation(k,n,{summary=false,appeal=false}={}){
  set(k,'dot-grid-paper',1.16);
  k.rect(0,0,1280,720,'#231b20',{alpha:.94});
  const at=[40,70,101][n-1],stampAt=appeal?126:at+.65;
  k.layer({x:640,y:350,rot:-3},()=>{
    k.rr(-425,-238,850,468,32,'#71503a',{stroke:'#c39a65',width:4,shadow:[0,14,26,'#0009']});
    k.rect(-383,-207,766,402,'#ded0ac',{stroke:'#826a54',width:2});
    k.rr(-111,-231,222,48,9,k.lin(0,-235,0,-183,'#9c7f4f','#eed7a1','#8b7147'),{stroke:'#4f352c',width:3});
    k.line([[-338,-98],[338,-98]],'#796744',2);
    k.text('BRACKENWICK  /  BUILDING CONTROL',0,-137,{...mono,size:24,fill:INK,tracking:2});
    k.text(appeal?'NOTICE OF APPEAL':`CITATION 0${n}`,0,-38,{...serif,size:63,fill:INK});
    if(summary){
      VIOLATIONS.slice(0,n).forEach((v,i)=>k.text(`0${i+1}   ${v}`,-295,22+i*45,{...mono,size:24,fill:INK,align:'left'}));
    }else{
      k.text(VIOLATIONS[n-1],0,35,{...mono,size:34,max:650,fill:INK});
      k.text('SITE: BRACKEN HOUSE',-318,128,{...mono,size:24,tracking:4,fill:INK,align:'left'});
    }
    if(k.t>=stampAt){
      const u=k.p(stampAt,stampAt+.28,'expoOut');
      k.layer({x:summary?219:260,y:summary?110:114,rot:-12,scale:mix(1.24,1,u),alpha:u},()=>{
        k.rr(-107,-31,214,54,4,null,{stroke:OXBLOOD,width:4});
        k.text(appeal?'RECEIVED':'LOGGED',0,5,{...mono,size:28,fill:OXBLOOD,tracking:2});
      });
    }
    prop(k,'fountain-pen',478,182,2.1,10);
  });
  look(k,{lights:[[604,320,610]],dark:.21});
}

function exitReveal(k){
  const u=k.p(44.7,49.4,'inOut'),open=k.p(45,46.2,'inOut');
  k.bg('#151d24');
  k.stage3d({x:640,y:360,roll:mix(-2,6,u),...k.vertigo(u,{from:1250,to:440})},[
    {z:1810,draw:()=>k.layer({x:640,y:360,scale:3.25},()=>k.layer({x:-640,y:-360},()=>manor(k,{door:false})))},
    {z:1000,draw:()=>{
      exitDoor(k,640,355,1.02,{open});
      ghost(k,640,566,1.09,{alpha:k.p(46.1,48.4)});
    }}
  ]);
  look(k,{lights:[[640,330,415]],dark:.50});
}

function ghostReverse(k,{close=false,library=false,appeal=false,from=close?52:64}={}){
  const scale=close?1.53:1.1;
  k.cam({zoom:k.tween(from,from+5,1.03,1.13,'linear'),rot:close?6:-4},()=>{
    if(library)set(k,'law-library-shelves',1.12);
    else manor(k,{open:.83});
    const x=close?650:645+k.tween(64,66,0,-43);
    ghost(k,x,close?592:576,scale,{stern:k.t>=65,appeal});
  });
  look(k,{lights:[[635,330,480]],dark:.44});
}

function exitWide(k){
  k.cam({zoom:1.08,rot:-5},()=>{
    manor(k,{open:.83});
    ghost(k,642,566,1.02);
    inspector(k,'m',304,671,1.17,{emotion:'confident'});
    inspector(k,'k',978,661,1.17,{flip:true,emotion:'warm'});
  });
  look(k,{lights:[[310,353,295],[643,335,330],[973,350,285]],dark:.42});
}

function ceiling(k,{close=false}={}){
  const u=k.p(76,89,'linear'),swing=(2+14*u)*k.wave(.48);
  const scale=close?1.63:1.17,x=close?662:640,y=close?-27:11;
  k.bg('#202026');
  k.stage3d({x:640,y:318,z:75,lens:930,roll:close?-9:6,focus:close?1000:1480,aperture:18},[
    {z:1480,draw:()=>set(k,'marble-column-hall',1.84)},
    {z:1000,draw:()=>chandelier(k,x,y,scale,{swing})}
  ]);
  if(close){
    k.line([[744,427],[853,480],[929,480]],BRASS,2);
    k.text('RATING: NONE',940,488,{...mono,size:27,fill:IVORY,align:'left'});
  }
  look(k,{lights:[[638,288,493]],dark:.48});
}

function ballroomPlate(k,scale){
  k.layer({x:640,y:360,scale},()=>{
    place(k,'set.candlelit-restaurant',0,360);
    k.rect(-640,-360,1280,720,'#243e59',{alpha:.43});
    k.rect(-640,47,1280,313,k.lin(0,47,0,360,'#3d2e37','#251f28'));
    k.line([[-640,120],[640,120]],'#705247',3);
    for(let i=-7;i<8;i++)k.line([[i*81,122],[i*174,480]],'#2b222a',3);
  });
}

function ballroom(k){
  k.cam({zoom:1.09,rot:3},()=>{
    ballroomPlate(k,1.24);
    ghost(k,640,560,.83,{stern:k.t>=85});
    inspector(k,'m',320,650,1.21,{emotion:'suspicious'});
    inspector(k,'k',951,650,1.25,{flip:true});
    chandelier(k,640,-40,.86,{swing:(5+k.p(83,89)*9)*k.wave(.48)});
  });
  look(k,{lights:[[355,340,320],[641,270,300],[930,339,320]]});
}

function fall(k){
  const hit=k.t>=CHANDELIER_IMPACT;
  const u=k.p(91.6,CHANDELIER_IMPACT,'in'),dip=k.p(CHANDELIER_IMPACT,92.68,'out')-k.p(92.68,93.09);
  const down=hit?k.tween(CHANDELIER_IMPACT,93.1,539,668,'out'):539*u;
  k.bg('#382831');
  k.stage3d({x:640,y:mix(299,444,k.p(91.6,92.4,'inOut')),z:40,lens:960,roll:mix(7,-5,u),shake:17*dip},[
    {z:1570,draw:()=>ballroomPlate(k,1.82)},
    {z:1130,draw:()=>{
      inspector(k,'m',275,668,1.17,hit?{motion:'surprised',from:CHANDELIER_IMPACT}:{});
      inspector(k,'k',1000,659,1.16,{flip:true,emotion:'warm'});
    }},
    {z:1000,draw:()=>chandelier(k,600+k.tween(CHANDELIER_IMPACT,93.1,0,183),-184+down-35*dip,1.02,
      {swing:k.keys([[91.6,-12],[CHANDELIER_IMPACT,9],[92.72,57],[93.1,82]])+8*dip,chain:k.tween(CHANDELIER_IMPACT,93.1,176,144),lit:!hit})}
  ]);
  if(hit&&k.t<95)for(let i=0;i<30;i++){
    const d=k.t-CHANDELIER_IMPACT,x=640+(k.rnd(i,12)-.5)*800*(1+d*.45),y=592-k.rnd(i,4)*175*Math.sin(Math.min(1,d)*Math.PI/2)+d*18;
    k.circle(x,y,1+k.rnd(i,1)*3,'#f4dbae',{alpha:Math.max(0,1-d/2.65)});
  }
  look(k,{lights:[[294,363,322],[644,555,420],[986,373,326]],dark:.35});
}

function fallen(k){
  k.cam({zoom:k.tween(96,101,1.1,1.17),rot:-4},()=>{
    ballroomPlate(k,1.26);
    inspector(k,'m',330,664,1.15,{emotion:'confident'});
    inspector(k,'k',983,666,1.16,{flip:true,emotion:'warm'});
    chandelier(k,783,495,.81,{swing:80,lit:false,chain:145});
  });
  look(k,{lights:[[370,341,340],[908,347,335],[668,517,270]],dark:.30});
}

function signing(k){
  const u=k.p(108.6,110,'inOut'),v=k.p(118.1,119.3,'inOut');
  k.cam({zoom:1.075,rot:2},()=>{
    set(k,'law-library-shelves',1.24);
    ghost(k,644,543,1.06,{stern:true});
    inspector(k,'m',339,690,1.20,{emotion:'confident',board:false});
    inspector(k,'k',958,686,1.17,{flip:true,emotion:'warm'});
    prop(k,'side-table',642,674,1.03);
    candle(k,720,523,.88);
    prop(k,'clipboard',mix(390,614,u),mix(507,538,u),1.77,-9+12*u);
    prop(k,'fountain-pen',mix(562,625,v),mix(528,506,v),1.23,68-30*v);
  });
  look(k,{lights:[[345,338,280],[649,352,355],[938,345,284]],dark:.40});
}

function haunting(k){
  const u=k.p(127.2,131.4,'inOut');
  k.bg('#171e24');
  k.stage3d({x:640,y:366,roll:-6*u,...k.vertigo(u,{from:1250,to:465})},[
    {z:1680,draw:()=>{
      set(k,'noir-window-light',3.05);
      k.rect(-1350,-900,3980,2600,'#203332',{alpha:.75});
    }},
    {z:1310,draw:()=>exitDoor(k,640,367,1.46,{open:.89})},
    {z:1000,draw:()=>{
      const pair=()=>{inspector(k,'m',465,670,1.32);inspector(k,'k',813,670,1.32,{flip:true})};
      k.plate(pair,{silhouette:'#83e6c5',alpha:.40,dx:12+9*k.wave(.45),dy:-8});
      k.layer({alpha:.75},pair);
    }}
  ]);
  look(k,{night:true,lights:[[496,333,360],[832,338,340]],dark:.24});
}

function epilogue(k){
  exterior(k,144);
  k.rect(0,72,1280,576,'#12151dcc');
  k.line([[179,174],[1101,174]],BRASS,1);
  k.line([[179,553],[1101,553]],BRASS,1);
  k.text('BRACKENWICK BUILDING CONTROL',640,230,{...mono,size:25,fill:BRASS,tracking:3});
  k.text('APPEAL HEARING',640,340,{...serif,size:84,fill:IVORY});
  k.text('Tuesday  ·  Midnight  ·  Room B',640,412,{...serif,size:43,fill:IVORY});
  k.text('PLEASE HAUNT RESPONSIBLY',640,497,{...mono,size:25,fill:MINT,tracking:4,alpha:k.p(145.1,145.7)});
  k.fade(149.25,150,{out:true});
}

const SHOTS=[
  [0,doorInsert],[3.8,k=>portrait(k,'m',{rot:4})],[7.5,title],[13.5,threshold],
  [17.9,k=>portrait(k,'k',{x:705,flip:true,emotion:'warm',rot:-5})],[22,doorInsert],
  [26,cold],[33.2,thermometer],[38,k=>citation(k,1)],[42,k=>portrait(k,'m',{room:'moonlit-bedsit',rot:3})],
  [44.7,exitReveal],[49.5,exitWide],[52,k=>ghostReverse(k,{close:true})],[56,exitWide],
  [64,ghostReverse],[69,k=>citation(k,2)],[74,ceiling],[79.4,ballroom],
  [84,k=>ceiling(k,{close:true})],[88,ballroom],[91.6,fall],[96,fallen],
  [101,k=>citation(k,3,{summary:true})],[106,signing],[110,k=>ghostReverse(k,{close:true,library:true,from:110})],
  [114.3,k=>portrait(k,'k',{room:'law-library-shelves',flip:true,emotion:'warm',rot:-3})],
  [118,signing],[119.3,k=>ghostReverse(k,{close:true,library:true,appeal:true,from:119.3})],[123,k=>citation(k,3,{summary:true,appeal:true})],
  [127.2,haunting],[131.7,k=>ghostReverse(k,{close:true,library:true,appeal:true,from:131.7})],
  [136,k=>portrait(k,'k',{room:'law-library-shelves',flip:true,emotion:'nervous',rot:4})],
  [139.5,k=>portrait(k,'m',{room:'law-library-shelves',emotion:'confident'})],[144,epilogue]
];

const theme={bpm:72,chords:'Dm Bb Gm A',parts:[{voice:'pad',pattern:'x...............',length:16,octave:3,gain:.26}],
  melody:[{voice:'bell',notes:'D5:2 -:2 A4:1 Bb4:1 F4:2 -:8 G4:2 -:2 D5:1 C#5:1 A4:2 -:8',loop:true,gain:.49}]};
const closing={bpm:72,chords:'Gm Dm',parts:[{voice:'strings',pattern:'x...............',length:16,octave:3,gain:.20}],
  melody:[{voice:'bell',notes:'D5:3 A4:3 Bb4:4 C#5:6 D5:12',gain:.45}]};

export default defineFilm({
  id:'ghost-inspector-general',title:'GHOST INSPECTOR GENERAL',seconds:150,
  tagline:'Some things are not up to code.',
  editorial:{mode:'fiction'},
  cast:{m:asset('character.matthew-detective'),k:asset('character.kyle-detective'),g:{name:'Apparition'}},
  lines,
  draw(k){
    k.captionStyle={y:660,size:30,bg:'#101616f0',fill:IVORY,accent:speaking(k,'g')?MINT:BRASS};
    let shot=SHOTS[0][1];
    for(const [at,draw] of SHOTS){if(k.t<at)break;shot=draw}
    shot(k);
  },
  sound(s){
    const music=(id,from,to,gain)=>s.music(asset('music.'+id).tune,{from,to,gain,fadeIn:.4,fadeOut:.6});
    const cue=(id,at,opts)=>s.q(id,at,opts);
    s.bed('wind_breeze',0,150,.24);
    s.bed('wind_storm',0,14,.19);
    s.bed('wind_storm',144,150,.19);
    s.music(theme,{from:0,to:21.4,gain:.49,fadeOut:1});
    music('horror-music-box',22,43.5,.38);
    music('horror-creep',44.4,68.4,.38);
    s.music(theme,{from:69,to:84,gain:.45,fadeOut:.6});
    music('horror-chase',84,92.25,.33);
    music('horror-music-box',94,117.5,.40);
    s.music({...theme,chords:'Gm Eb Dm A',melody:[{...theme.melody[0],voice:'organ',gain:.30}]},{from:118,to:137,gain:.46,fadeOut:.45});
    s.music(closing,{from:143.8,to:150,gain:.51,fadeOut:.4});
    cue('door_knock',.45,{gain:.71,pan:.35,rate:1.11,to:1.4,fadeOut:.09});
    cue('paper_rustle',1.03,{gain:.48,pan:.35,to:1.95});
    asset('sound.haunted-house').cue(s,7.5,{gain:.86});
    cue('door_open_creak',22.2,{gain:.66,rate:.62});
    for(const t of [26.4,27.1,27.8,28.5,29.2,29.9,30.6,31.3,32])cue('footstep_wood',t,{gain:.31,pan:mix(-.65,.43,(t-26.4)/5.6)});
    cue('reverse_swell',30.2,{gain:.46,pan:-.2});
    for(const [t,pan] of [[40.65,.23],[70.65,.28],[101.65,.14],[126,.23]]){
      cue('impact_thud',t,{gain:.53,rate:1.24,pan,to:t+.35});
      cue('paper_rustle',t+.11,{gain:.4,pan,to:t+.72});
    }
    cue('door_open_creak',45,{gain:.55,rate:.72});
    cue('reverse_swell',46.1,{gain:.46});
    cue('sub_drop',48.4,{gain:.37});
    for(const t of [76.3,80.4,84.2,88.5,91.02])cue('glass_clink',t,{gain:.46,rate:.76});
    cue('whoosh_fast',91.64,{gain:.57,to:CHANDELIER_IMPACT});
    cue('impact_boom',CHANDELIER_IMPACT,{gain:.84,rate:.8});
    cue('impact_glass_break',92.39,{gain:.42,to:93.45});
    cue('paper_rustle',110.1,{gain:.49,pan:-.23});
    cue('reverse_swell',118.31,{gain:.3,to:119.35});
    cue('door_knock',127.4,{gain:.36,rate:.75,pan:-.27});
    cue('paper_rustle',131.85,{gain:.28,pan:.29});
    cue('thunder_roll',144.1,{gain:.42,to:148.5,fadeOut:.82});
  }
});
