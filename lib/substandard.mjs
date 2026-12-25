// SUB-STANDARD, episode one: "The Morale Pool". A five minute pilot, authored as
// ordinary episode data so every line, prop and camera move stays editable.
import * as A from './substandard-art.mjs';
import {generateMotion} from './motions.mjs';

const id=s=>'rigchar_'+s;
const rig=(base,head,extra={})=>({base:id(base),fullBody:true,...(head?{parts:{head:id(head)}}:{}),...extra});
export const castRigs={
  m:rig('1271_average_postal','0564_athletic_mechanic'),
  k:rig('1271_average_postal','068_plussize_bohemian'),
  t:rig('1963_tall_tailored','176_petite_tailored'),
  cap:rig('0316_petite_aviation',null,{accessories:{head_top:'exp2_pilot_peaked_cap_head_top'}}),
  chief:rig('0276_broad_workwear','1292_broad_maritime'),
  to:rig('1759_broad_aviation'),
  o1:rig('0878_slim_aviation'),
  o2:rig('0594_broad_aviation'),
  s1:rig('0247_tall_maritime')
};
const names={m:['Matthew','confident'],k:['Kyle','excited'],t:['Tanaka-san','neutral'],cap:['The Captain','warm'],
  chief:['Chief Engineer','angry'],to:['Torpedo Officer','suspicious'],o1:['Lt. Vance','deadpan'],o2:['Lt. Cmdr. Holt','deadpan'],s1:['Seaman Osei','deadpan']};

const key=(at,left,right,head=0)=>({at,left_wrist:left,right_wrist:right,head_angle:head});
const motion=(id,name,duration,loop,keys)=>({id,name,duration,loop,keys});
const motions=[
  ...['bow','shrug','point','present','think','surprised','laugh','concerned','skeptical','impatient','celebrate','nod','nervous']
    .map(g=>generateMotion({id:g,name:g,gesture:g,duration:g==='bow'?3.2:2.4,loop:['impatient','nervous'].includes(g)})),
  generateMotion({id:'point-left',name:'Point left',gesture:'point',side:'left',duration:2.4}),
  motion('argue','Argue with both hands',1.5,true,[key(0,[-60,-190],[40,-150]),key(.25,[-150,-330],[60,-190],6),key(.5,[-40,-200],[150,-340],-5),key(.75,[-120,-260],[110,-290],4),key(1,[-60,-190],[40,-150])]),
  motion('sit-perch','Sitting politely',4,true,[key(0,[95,-60],[0,0]),key(.5,[95,-66],[0,-4],2),key(1,[95,-60],[0,0])]),
  motion('sit-bow','Seated bow',3,false,[key(0,[95,-60],[0,0]),key(.3,[110,-40],[-20,-10],24),key(.7,[110,-40],[-20,-10],22),key(1,[95,-60],[0,0])]),
  motion('sit-watch','Checks his watch',3,false,[key(0,[95,-60],[0,0]),key(.2,[231,-270],[0,0],13),key(.75,[231,-276],[0,0],15),key(1,[95,-60],[0,0])]),
  motion('sit-umbrella','Seated under the umbrella',4,true,[key(0,[150,-240],[0,0]),key(.5,[150,-246],[0,0],2),key(1,[150,-240],[0,0])]),
  motion('umbrella-bow','Bow under the umbrella',3.4,false,[key(0,[150,-240],[0,0]),key(.35,[152,-232],[-20,-10],24),key(.7,[152,-232],[-20,-10],22),key(1,[150,-240],[0,0])]),
  motion('flail','Airborne',.7,true,[key(0,[-190,-520],[170,-300],-14),key(.5,[-150,-250],[200,-540],14),key(1,[-190,-520],[170,-300],-14)]),
  motion('haul','Hauling the wheel',1.1,true,[key(0,[120,-300],[90,-330],-6),key(.5,[40,-250],[170,-290],8),key(1,[120,-300],[90,-330],-6)]),
  motion('breaststroke','Stiff breaststroke',2.4,true,[key(0,[90,-430],[-90,-430],-3),key(.3,[30,-470],[-30,-470],4),key(.6,[-220,-450],[220,-450],0),key(.85,[-60,-360],[60,-360],-2),key(1,[90,-430],[-90,-430],-3)]),
  motion('tread','Treading water',1.5,true,[key(0,[-170,-430],[60,-560],-4),key(.5,[-60,-560],[170,-430],4),key(1,[-170,-430],[60,-560],-4)]),
  motion('wade','Wading in with arms wide',2.2,true,[key(0,[-190,-330],[150,-360],-4),key(.5,[-150,-370],[190,-320],4),key(1,[-190,-330],[150,-360],-4)]),
  motion('hold-low','Hands busy',3,true,[key(0,[60,-80],[-60,-80]),key(.5,[66,-90],[-66,-84],2),key(1,[60,-80],[-60,-80])])
];

// Camera: cam(x,y,zoom) holds, cam(x,y,zoom,x2,y2,zoom2) travels over the line.
const cam=(x,y,zoom,x2,y2,zoom2)=>({easing:x2===undefined?'hold':'smooth',keyframes:[{at:0,x,y,zoom},...(x2===undefined?[]:[{at:1,x:x2,y:y2,zoom:zoom2}])]});
const prop=(id,art,x,y,z,o={})=>({id,kind:'vector',art,x,y,z,...o});
const put=(actorId,x,y,scale=1,o={})=>({actorId,x,y,scale,...o});

// [scene, speaker, seconds, text, camera, {perf, dir, label}]
const cold=[
  ['closet','m',2.4,'Okay. So. Full transparency.',cam(700,400,1.12,690,398,1.18),{label:'open'}],
  ['closet','m',3,'We found the lamp in the grease trap.',cam(480,385,1.75),{label:'lamp'}],
  ['closet','k',3.4,'Behind the grease trap. IN the grease trap would be unsanitary.',cam(650,385,1.8)],
  ['closet','m',2.8,'So I rubbed it. To get the grease off. And then, well.',cam(560,390,1.5),{label:'lampEnd',perf:{m:'present'}}],
  ['closet','t',5,'Hajimemashite. Please forgive the poor ventilation in this subway car.',cam(890,410,1.7,890,406,1.8),{perf:{t:'sit-bow'}}],
  ['closet','k',2,"It's a submarine, Tanaka-san.",cam(650,385,1.8)],
  ['closet','t',2.8,'Ah. And yet, no stations.',cam(890,410,1.8)],
  ['closet','k',6.2,'Three wishes. First one was mine. I wished the Captain would love us unconditionally, no matter how badly we mess up.',cam(560,390,1.45,600,388,1.7),{perf:{k:'present'}}],
  ['closet','m',4,'We drove into Portugal. He cried. He HUGGED us.',cam(480,385,1.75),{perf:{m:'laugh'}}],
  ['closet','m',2.8,'Best wish ever made. The second wish, however...',cam(560,390,1.5),{perf:{k:'skeptical'}}],
  ['closet','k',1.6,'Which you wasted.',cam(650,385,1.9)],
  ['closet','m',2.6,'Which YOU wasted. Tell them what it was.',cam(560,390,1.6),{perf:{m:'point'}}],
  ['closet','k',2,'YOU tell them what it was.',cam(560,390,1.6),{perf:{k:'point-left'}}],
  ['closet','t',5.4,'I must cite HR confidentiality. I can say only that it involved fourteen unlabelled geese.',cam(890,410,1.75,890,408,1.9)],
  ['closet',null,1.5,'',cam(560,385,1.75),{dir:{m:{gaze:'none',emotion:'shy'},k:{gaze:'none',emotion:'shy'}}}],
  ['closet','t',3.2,'And a non-refundable quantity of lukewarm mayonnaise.',cam(890,410,1.95)],
  ['closet','t',4.4,'You have one wish remaining. It expires at the end of the fiscal quarter.',cam(890,410,1.75),{perf:{t:'sit-watch'},label:'watch'}],
  ['closet','m',3.2,"So we're being very responsible with the last one. We are basically prof—",cam(480,385,1.6),{perf:{m:'present'}}],
  ['closet',null,2.4,'',cam(565,440,1.3,565,520,2.1),{label:'clink',dir:{m:{gaze:'bag'},k:{gaze:'bag'},t:{gaze:'bag'}}}],
  ['closet',null,2.9,'',cam(565,500,2.2,565,480,1.95),{label:'unzip',dir:{m:{gaze:'bag'},k:{gaze:'bag'},t:{gaze:'bag'}}}],
  ['closet','m',4.6,"Anyway, the crew's been a little tense. So we're doing a surprise morale show.",cam(500,390,1.7,480,372,2.25),{label:'whisper',dir:{m:{gaze:'camera',amplitude:.4}},text:'(whispering)'}],
  ['title',null,4.4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['bay',null,4.4,'',cam(640,360,1,700,368,1.14),{label:'bay'}],
  ['bay','o1',1.6,'Tube one. Secure.',cam(270,370,1.75)],
  ['bay','o2',1.6,'Tube two. Secure.',cam(560,370,1.75)],
  ['bay','to',1.3,'Morale?',cam(1010,370,1.75)],
  ['bay','o1',2.2,'Within tolerance, sir.',cam(270,370,1.9)],
  ['interview','chief',5.6,'Every day I pray the ocean takes us before those two touch a wrench.',cam(760,380,1.05,800,372,1.4),{label:'chief'}],
  ['interview',null,1.5,'',cam(800,362,1.55)],
  ['smuggle',null,4,'',cam(560,370,1.08,520,372,1.2),{label:'creep'}],
  ['smuggle','m',1.4,'Act natural.',cam(520,370,1.75)],
  ['smuggle','k',2.6,'I AM acting natural. This is what I look like.',cam(700,370,1.75)],
  ['smuggle','t',5.4,'Ah. Are these... the long Western hot dogs? Very aggressive packaging.',cam(370,400,1.5,370,405,1.7),{label:'hotdog',dir:{t:{gaze:'warhead'}}}],
  ['smuggle','m',2.6,'Those are torpedoes, Tanaka-san. Nuclear ones.',cam(450,370,1.5)],
  ['smuggle','t',2.4,'So, not for the lunch service.',cam(270,375,1.8),{dir:{t:{gaze:'m'}}}],
  ['smuggle','k',2.4,'Tube two. Better acoustics.',cam(620,365,1.55),{perf:{k:'point-left'}}],
  ['smuggle','m',3.2,"Tube THREE. It faces forward. That's basic showmanship.",cam(600,365,1.55),{perf:{m:'argue'}}],
  ['smuggle','k',2.8,"They ALL face forward, Matthew! It's a submarine!",cam(620,365,1.65),{perf:{k:'argue'}}],
  ['smuggle','t',2.6,'Perhaps we could form a subcommittee.',cam(270,375,1.8),{dir:{t:{gaze:'k'}}}],
  ['pov',null,3.4,'',cam(640,360,1,600,364,1.1),{label:'pov',perf:{m:'argue',k:'argue'},dir:{m:{gaze:'mop'},k:{gaze:'mop'},to:{gaze:'m'}}}],
  ['pov','k',2.2,'YOU stay out of this!',cam(480,380,1.35),{perf:{k:'point-left',m:'argue'},dir:{m:{gaze:'mop'},k:{gaze:'mop'},to:{gaze:'m'}}}],
  ['pov','m',2.4,"Stop bowing! You're making it worse!",cam(440,380,1.45),{perf:{m:'argue'},dir:{m:{gaze:'mop'},k:{gaze:'mop'},to:{gaze:'m'}}}],
  ['pov',null,2.6,'',cam(1080,366,1.7,1080,352,2.3),{label:'dread',dir:{to:{gaze:'camera',amplitude:.25}}}],
  ['pov',null,2.8,'',cam(1080,385,1.9),{label:'reach',dir:{to:{gaze:'m',handTarget:{prop:'radio',hand:'right',offset:[0,6]}}}}],
  ['pov','to',2.4,"...Chief. They're in here.",cam(1080,362,2.1),{label:'radio',dir:{to:{gaze:'m',handTarget:{prop:'radio',hand:'right',offset:[0,6]}}}}]
];
const act2=[
  ['tubeShut',null,1,'',cam(640,360,1,640,360,1.08),{label:'hatch'}],
  ['tubeOpen',null,1.2,'',cam(640,360,1.08,640,360,1)],
  ['load','m',2.6,'Roman candles. Bottle rockets.',cam(610,360,1.45),{label:'stuff1',dir:{m:{handTarget:{x:610,y:285,hand:'right'}}}}],
  ['load','k',3.6,"And this brick. It just says 'FUN' and then a phone number.",cam(700,360,1.5),{label:'stuff2',dir:{k:{handTarget:{x:680,y:285,hand:'left'}}}}],
  ['load','t',2.8,'There is no instruction leaflet. Most irregular.',cam(960,370,1.75)],
  ['load','k',5,'Okay. Wish three. Right now. I want the fireworks to sound like a monster truck rally.',cam(790,365,1.7,790,360,1.9),{perf:{k:'celebrate'}}],
  ['load','m',2.4,'Absolutely not. We are SAVING it.',cam(500,365,1.8)],
  ['load','k',3,'For what? A rainy day? We live UNDERWATER!',cam(640,360,1.35),{perf:{k:'argue'}}],
  ['load','m',2,'For an EMERGENCY, Kyle!',cam(500,365,1.85),{perf:{m:'argue'}}],
  ['load','k',3,"This is the good towels all over again. Mom's good towels!",cam(790,365,1.85),{perf:{k:'argue'}}],
  ['load','m',2.2,'They were DECORATIVE, Kyle!',cam(640,360,1.35),{perf:{m:'argue',k:'argue'}}],
  ['load','t',3.6,'I can offer a voucher for a smaller wish. Perhaps a pen.',cam(960,370,1.75)],
  ['load',null,2.6,'',cam(640,330,1.7,650,330,1.8),{label:'fuse',dir:{m:{gaze:'plug',handTarget:{x:664,y:392,hand:'right',window:[0,.45]}},k:{gaze:'plug'}}}],
  ['tubeSlam',null,1.3,'',cam(640,360,1.14,640,360,1),{label:'slam'}],
  ['shut','k',2,'Is that the launch lever?',cam(740,355,1.6)],
  ['shut','m',2.8,"It's big and it's red, Kyle. What else would it be?",cam(740,355,1.55),{label:'reachLever',dir:{m:{handTarget:{x:800,y:240,hand:'right'}}}}],
  ['leverIn',null,2.4,'',cam(640,360,1,640,360,1.15),{label:'yank'}],
  ['tubePfft',null,2.2,'',cam(640,360,1,640,360,1.06),{label:'pfft'}],
  ['shutAfter','k',1.5,'...Was that it?',cam(740,355,1.55)],
  ['blast1',null,1.5,'',cam(640,360,1.12,640,360,1),{label:'blast',perf:{m:'flail',k:'flail'}}],
  ['blast2',null,1.4,'',cam(640,360,1),{label:'fly',perf:{m:'flail',k:'flail'}}],
  ['panelIn',null,1.3,'',cam(640,360,1.06,640,360,1),{label:'panel'}],
  ['scramble','o1',2.2,'FLOODING IN THE BAY! FLOODING IN THE BAY!',cam(640,360,1.05),{label:'scramble'}],
  ['scramble','to',2,'Tube three! I KNEW it was tube three!',cam(640,360,1.15)],
  ['umbrella','t',5.2,'Is this... a Western team-building exercise? Very refreshing.',cam(640,370,1.35,640,362,1.7),{label:'umbrella',perf:{t:'sit-umbrella'}}],
  ['override','chief',1.4,'MOVE!',cam(600,365,1.25),{label:'override'}],
  ['override',null,2.8,'',cam(800,350,1.45,850,345,1.75),{label:'haul',perf:{chief:'haul'},dir:{chief:{gaze:'valve'}}}],
  ['override',null,2.2,'',cam(850,345,1.75,700,360,1.15),{label:'shut',dir:{chief:{gaze:'m'}}}]
];
const act3=[
  ['flooded',null,3.2,'',cam(640,360,1,640,364,1.06),{label:'silence'}],
  ['flooded',null,3,'',cam(1010,380,1.7,240,380,1.7),{label:'glares'}],
  ['flooded','k',1.5,'Say something.',cam(640,385,1.75)],
  ['flooded','m',1.5,'YOU say something.',cam(640,385,1.75)],
  ['flooded','chief',2.2,'The Captain. Is. Coming.',cam(250,380,1.85)],
  ['captain','cap',2.8,'Ha ha HAAAA!',cam(420,370,1.2,440,380,1.45),{label:'captain',perf:{cap:'wade'}}],
  ['captain','cap',3.2,'By God... you two geniuses.',cam(430,390,1.75,430,385,1.95),{label:'bygod',dir:{cap:{gaze:'m'}}}],
  ['captain','cap',5.4,"Everyone's been so high-strung. You built them a morale-boosting indoor swimming pool!",cam(520,385,1.4),{label:'pool',perf:{cap:'present'},dir:{cap:{gaze:'m'}}}],
  ['captain','chief',2,'Sir, that is the ocean.',cam(250,380,1.85),{dir:{chief:{gaze:'cap'}}}],
  ['captain','cap',2,'And it came to US, Chief!',cam(430,390,1.8),{dir:{cap:{gaze:'chief'}}}],
  ['captain','cap',5.8,'Attention all hands: effective immediately, everyone is off duty. Mandatory swim time!',cam(430,390,1.7,430,386,1.95),{label:'pa',dir:{cap:{gaze:'camera',handTarget:{prop:'handset',hand:'right',offset:[0,30]}}}}],
  ['captain',null,1.8,'',cam(1050,385,1.7),{label:'stare',dir:{to:{gaze:'camera'},o2:{gaze:'camera'}}}],
  ['swim',null,4.2,'',cam(640,360,1,640,366,1.1),{label:'swim'}],
  ['swim','to',2.4,"I have a master's degree.",cam(760,430,1.75)],
  ['swim','o2',2.2,'These are my good epaulettes.',cam(1060,430,1.75)],
  ['swim',null,2,'',cam(300,430,1.6,420,430,1.6)],
  ['supper','cap',5.6,"Wash up and join me in my quarters for supper. I'm having... boiled ham.",cam(640,385,1.45,640,382,1.6),{label:'supper',dir:{cap:{gaze:'m',handTarget:{actor:'m',hand:'right',anchor:[60,-285]}}}}],
  ['supper','m',1.8,'Best. Wish. Ever.',cam(760,385,1.8)],
  ['supper','t',4.4,'Congratulations on your promotion to poolside management.',cam(980,380,1.5,980,380,1.7),{label:'poolside',perf:{t:'umbrella-bow'}}]
];
const tag=[
  ['sonar',null,7.5,'',cam(640,360,1,640,340,1.12),{label:'sonar'}],
  ['sonarClose',null,7,'',cam(640,360,1,640,356,1.12),{label:'contacts'}],
  ['sonar',null,8.5,'',cam(640,352,1.12,640,364,1.02),{label:'mug'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,70],[act1,70],[act2,75],[act3,60],[tag,25]];
const round=n=>Math.round(n*100)/100;

function timing(){
  const at={},lines=[];let clock=0,edge=0;
  for(const [rows,seconds] of acts){
    edge+=seconds;
    const k=seconds/rows.reduce((s,r)=>s+r[2],0);
    rows.forEach((r,i)=>{
      const duration=i===rows.length-1?round(edge-clock):Math.max(1,round(r[2]*k));
      const label=r[5]?.label;if(label)at[label]=clock;
      lines.push({row:r,start:clock,duration});clock=round(clock+duration);
      if(label)at[label+'End']??=clock;
    });
  }
  at.end=clock;
  return {at,lines};
}

function scenes(at){
  const day={location:'studio',lighting:'day'};
  // Closet
  const closetT=(o={})=>put('t',890,775,1.34,{z:700,...o});
  const redLight=prop('alert',A.redAlert(),640,704,4000);
  const flood=(y,z=900,o={})=>prop('water',A.water(),640,y,z,o);
  const back=(y,o={})=>prop('waterback',A.backWater(),640,y,20,o);
  const tanakaKit=(n,o={})=>[prop('briefcase'+n,A.briefcase(),-6,-128,701,{ownerId:'t',scale:.72,...o}),prop('can'+n,A.can(),70,-196,702,{ownerId:'t',scale:.78,...o})];
  const tubeAt=A.TUBE3,lever=A.LEVER;
  const calm=A.bay(),red=A.bay({alarm:true}),redOpen=A.bay({alarm:true,open3:true});
  const riseTo=(a,b,y0,y1)=>({path:[{at:a,x:640,y:y0},{at:b,x:640,y:y1}]});
  const perch=(x,y,o={})=>[prop('bucketseat',A.bucket(),x,y,500,{scale:1.05,...o})];
  const dry=(z=1200)=>[prop('umbrella',A.umbrella(),-34,-176,z,{ownerId:'t',scale:.92}),prop('drips',A.dripRing(),-24,-366,z+1,{ownerId:'t'}),prop('can',A.can(),70,-196,z+2,{ownerId:'t',scale:.78})];
  return [
    {id:'closet',name:'Broom closet',...day,lighting:'dusk',backdrop:A.closet(),
      placements:[put('m',500,800,1.38,{z:610}),put('k',662,806,1.36,{z:620}),closetT()],
      props:[prop('bucketseat',A.bucket(),890,704,600,{scale:1.35}),...tanakaKit(''),
        prop('lamp',A.lamp(),94,-206,640,{ownerId:'m',scale:.72,start:at.lamp,end:at.lampEndEnd??at.watch}),
        prop('crate',A.crate(),565,704,800,{scale:.82}),
        prop('bag',A.bagClosed(),565,602,810,{scale:.9,end:at.clink}),
        prop('bagclink',A.bagClinking(),565,602,811,{scale:.9,start:at.clink,end:at.unzip}),
        prop('bagopen',A.bagOpen(),565,602,812,{scale:.9,start:at.unzip})]},
    {id:'title',name:'Title card',...day,backdrop:A.title(),placements:[],props:[
      prop('stick',A.sparkler(),985,640,10,{scale:.8}),
      prop('sparks',A.sparks(),1030,532,20,{scale:1,end:at.title+2.7,path:[{at:at.title+.9,x:1030,y:532,scale:1.05},{at:at.title+1.6,x:1030,y:532,scale:.35},{at:at.title+1.9,x:1030,y:532,scale:.6},{at:at.title+2.6,x:1030,y:532,scale:.08}]}),
      prop('smoke',A.smoke(),1030,532,21,{start:at.title+2.4})]},
    {id:'bay',name:'Torpedo bay',...day,backdrop:calm,
      placements:[put('o1',250,655,.98),put('o2',562,655,.98),put('to',1010,655,.98),put('s1',1170,640,.94)],
      props:[...['o1','o2','to'].map(o=>prop('board'+o,A.clipboard(),46,-176,660,{ownerId:o,scale:.8}))]},
    {id:'interview',name:'Documentary corner',...day,lighting:'dusk',backdrop:A.interview(),placements:[put('chief',800,830,1.42)],props:[]},
    {id:'smuggle',name:'Torpedo bay, smuggling',...day,backdrop:calm,
      placements:[put('k',745,662,1,{x:-60,path:[{at:at.creep+3,x:745,y:662}],z:662}),put('m',585,664,1,{x:-230,path:[{at:at.creep+3.1,x:585,y:664}],z:664}),put('t',265,660,1,{x:-430,path:[{at:at.creep+3.6,x:265,y:660}],z:660})],
      props:[prop('bag',A.bagClosed(),86,-88,670,{ownerId:'k',scale:.62}),...tanakaKit('w').map((p,i)=>i?p:{...p,x:-84,y:-96}),prop('warhead',A.pfft(),500,420,1,{scale:.01})]},
    {id:'pov',name:"Torpedo Officer's view",...day,backdrop:calm,
      placements:[put('m',500,664,1),put('k',690,662,1),put('to',1080,655,1)],
      props:[prop('mop',A.mopBucket(),265,662,662,{scale:.95}),prop('bag',A.bagClosed(),86,-88,670,{ownerId:'k',scale:.62}),
        prop('radio',A.radio(),76,-150,700,{ownerId:'to',scale:.8,path:[{at:at.reach,x:76,y:-150},{at:at.reach+2.4,x:34,y:-190}]})]},
    {id:'load',name:'Loading tube three',...day,backdrop:A.bay({open3:true}),
      placements:[put('m',500,690,1.02,{z:690}),put('k',790,692,1.02,{z:692}),put('t',965,672,1,{z:640})],
      props:[...tanakaKit('w').map((p,i)=>i?p:{...p,x:-84,y:-96}),
        prop('plugA',A.stuffed(2),tubeAt.x,tubeAt.y+22,30,{scale:.72,start:at.stuff1+.8,end:at.stuff2+1.6}),
        prop('plug',A.stuffed(6),tubeAt.x,tubeAt.y+22,31,{scale:.72,start:at.stuff2+1.6}),
        prop('fuse',A.fuse(),tubeAt.x+4,tubeAt.y+20,32,{scale:.8,start:at.fuse}),
        prop('fusespark',A.sparks(),670,384,720,{scale:.42,start:at.fuse+.8,path:[{at:at.fuse+.9,x:670,y:384},{at:at.fuse+1.7,x:690,y:312},{at:at.fuse+2.9,x:650,y:254}]})]},
    {id:'shut',name:'The big red lever',...day,backdrop:calm,
      placements:[put('m',700,690,1.02,{z:690,x:520,path:[{at:at.reachLever,x:520,y:690},{at:at.reachLever+1.4,x:690,y:690}]}),put('k',930,692,1.02,{z:692}),put('t',1110,672,1,{z:640})],
      props:[...tanakaKit('w').map((p,i)=>i?p:{...p,x:-84,y:-96}),
        prop('leverup',A.leverUp(),lever.x,lever.y+10,600,{scale:.92})]},
    {id:'shutAfter',name:'Anticlimax',...day,backdrop:calm,
      placements:[put('m',700,690,1.02,{z:690}),put('k',930,692,1.02,{z:692}),put('t',1110,672,1,{z:640})],
      props:[...tanakaKit('w').map((p,i)=>i?p:{...p,x:-84,y:-96}),prop('leverdown',A.leverDown(),lever.x,lever.y-10,600,{scale:.92})]},
    {id:'tubeShut',name:'Tube three, closed',...day,backdrop:A.bay({at:tubeAt,zoom:3}),placements:[],props:[]},
    {id:'tubeOpen',name:'Tube three, open',...day,backdrop:A.bay({open3:true,at:tubeAt,zoom:3}),placements:[],props:[]},
    {id:'tubeSlam',name:'Tube three, slammed',...day,backdrop:A.bay({at:tubeAt,zoom:3}),placements:[],props:[prop('puff',A.smoke(),800,330,30,{scale:1.6,end:at.slam+.9})]},
    {id:'leverIn',name:'Emergency flood valve',...day,backdrop:A.bay({at:{x:806,y:304},zoom:3}),placements:[],props:[
      prop('leverup',A.leverUp(),640,325,700,{scale:2.75,end:at.yank+1}),prop('leverdown',A.leverDown(),640,250,700,{scale:2.2,start:at.yank+1})]},
    {id:'tubePfft',name:'The show',...day,backdrop:A.bay({at:tubeAt,zoom:3}),placements:[],props:[
      prop('pfft',A.pfft(),640,300,30,{scale:1.5,start:at.pfft+.4,end:at.pfft+1.5}),prop('pffttext',A.pfftText(),760,250,31,{scale:1.8,start:at.pfft+.6,end:at.pfft+1.9})]},
    {id:'panelIn',name:'Control panel',...day,lighting:'dusk',backdrop:A.bay({alarm:true,at:{x:1030,y:245},zoom:2.6}),placements:[],props:[prop('panelsparks',A.panelSparks(),720,330,30,{scale:2.2}),redLight]},
    {id:'blast1',name:'Tube three opens',...day,lighting:'dusk',backdrop:redOpen,
      placements:[put('m',470,650,1.05,{z:700,rotation:-38,path:[{at:at.blast+.35,x:470,y:650},{at:at.blastEnd,x:60,y:470,scale:1.35}]}),put('k',850,650,1.05,{z:701,rotation:42,path:[{at:at.blast+.35,x:850,y:650},{at:at.blastEnd,x:1230,y:480,scale:1.35}]})],
      props:[prop('jet',A.jet(),640,240,4500,{scale:.12,path:[{at:at.blast+.45,x:640,y:290,scale:1.25},{at:at.blastEnd,x:640,y:320,scale:1.7}]}),redLight]},
    {id:'blast2',name:'Across the deck',...day,lighting:'dusk',backdrop:redOpen,
      placements:[put('m',240,520,1.05,{z:700,rotation:70,path:[{at:at.flyEnd,x:760,y:640}]}),put('k',120,420,1.05,{z:701,rotation:100,path:[{at:at.flyEnd,x:600,y:480}]})],
      props:[prop('stream',A.stream(),640,230,60),flood(640,900,riseTo(at.fly,at.flyEnd,640,610)),prop('foamA',A.foam(),300,640,910,{scale:2,path:[{at:at.flyEnd,x:900,y:610,scale:2.4}]}),redLight]},
    {id:'scramble',name:'Red alert',...day,lighting:'dusk',backdrop:redOpen,
      placements:[put('o1',350,660,1,{z:660,path:[{at:at.scramble,x:350,y:660},{at:at.umbrella,x:660,y:660}]}),put('s1',1190,650,.96,{z:650,path:[{at:at.scramble,x:1190,y:650},{at:at.umbrella,x:150,y:650}]}),put('o2',60,672,1,{z:672,path:[{at:at.scramble,x:60,y:672},{at:at.umbrella,x:1080,y:672}]}),put('to',900,664,1,{z:664})],
      props:[prop('panelsparks',A.panelSparks(),1075,260,30),prop('stream',A.stream(),640,230,60),back(600,riseTo(at.scramble,at.umbrella,600,540)),flood(630,900,riseTo(at.scramble,at.umbrella,630,580)),redLight]},
    {id:'umbrella',name:'Perfectly dry',...day,lighting:'dusk',backdrop:redOpen,
      placements:[put('t',640,640,1.08,{z:510})],
      props:[...perch(640,640,{z:500}),...dry(),prop('stream',A.stream(),40,190,60),back(520),flood(575,900,riseTo(at.umbrella,at.override,575,545)),prop('foamB',A.foam(),640,575,905,{scale:1.2,path:[{at:at.override,x:640,y:545,scale:1.2}]}),redLight]},
    {id:'override',name:'Manual override',...day,lighting:'dusk',backdrop:redOpen,
      placements:[put('chief',760,700,1.08,{z:700,x:120,path:[{at:at.haul,x:770,y:700}]}),put('m',420,712,1,{z:690}),put('k',285,716,1,{z:691})],
      props:[prop('valvestart',A.wheel(false),905,392,710,{end:at.haul}),prop('valve',A.wheel(true),905,392,710,{start:at.haul,end:at.shut}),prop('valveshut',A.wheel(false),905,392,710,{start:at.shut}),
        prop('stream',A.stream(),640,230,60,{end:at.shut+.3,path:[{at:at.haul+1.2,x:640,y:230,scale:1},{at:at.shut+.3,x:640,y:230,scale:.12}]}),
        back(500,riseTo(at.override,at.shut,500,430)),flood(560,900,riseTo(at.override,at.shut+.4,560,474)),redLight]},
    {id:'flooded',name:'Waist deep',...day,lighting:'dusk',backdrop:red,
      placements:[put('o1',95,700,.98,{z:690}),put('chief',250,704,1.02,{z:700}),put('m',570,706,1,{z:700}),put('k',715,708,1,{z:701}),put('t',880,600,.98,{z:510}),put('to',1040,700,.98,{z:690}),put('o2',1190,702,.98,{z:692})],
      props:[...perch(880,604),...dry(600),back(440),flood(474),prop('foamC',A.foam(),400,474,905,{path:[{at:at.captain,x:470,y:474}]})]},
    {id:'captain',name:'The verdict',...day,lighting:'dusk',backdrop:red,
      placements:[put('o1',95,700,.98,{z:690}),put('chief',250,704,1.02,{z:700}),put('m',590,706,1,{z:700}),put('k',730,708,1,{z:701}),put('t',885,600,.98,{z:510}),put('to',1040,700,.98,{z:690}),put('o2',1190,702,.98,{z:692}),
        put('cap',430,790,1.12,{z:760,x:20,path:[{at:at.captain,x:20,y:790},{at:at.captainEnd-.2,x:430,y:790}]})],
      props:[...perch(885,604),...dry(600),back(440),flood(474),prop('foamD',A.foam(),-120,476,905,{path:[{at:at.captain,x:24,y:476},{at:at.captainEnd-.2,x:430,y:476}]}),
        prop('handset',A.handset(),64,-300,780,{ownerId:'cap',scale:.72,start:at.pa,end:at.stare})]},
    {id:'swim',name:'Mandatory swim time',...day,backdrop:calm,
      placements:[put('o1',120,768,1.02,{z:810,rotation:7,path:[{at:at.supper,x:500,y:768}]}),put('chief',380,770,1,{z:760,path:[{at:at.supper,x:180,y:772}]}),put('to',660,772,1.05,{z:820,path:[{at:at.supper,x:850,y:772}]}),put('o2',1130,768,1.02,{z:812,path:[{at:at.supper,x:1000,y:768}]}),put('s1',860,740,.94,{z:740,path:[{at:at.supper,x:1140,y:740}]})],
      props:[back(430),flood(474),prop('ball',A.beachBall(),560,470,950,{path:[{at:at.supper,x:690,y:470}]}),prop('foamE',A.foam(),120,476,951,{path:[{at:at.supper,x:500,y:476}]}),prop('foamF',A.foam(),660,478,952,{path:[{at:at.supper,x:850,y:478}]}),prop('foamG',A.foam(),1130,476,953,{path:[{at:at.supper,x:1000,y:476}]})]},
    {id:'supper',name:'Boiled ham',...day,backdrop:calm,
      placements:[put('cap',560,790,1.12,{z:760}),put('m',700,706,1,{z:700}),put('k',830,708,1,{z:701}),put('t',1010,600,1.02,{z:510})],
      props:[...perch(1010,604),...dry(600),back(440),flood(474)]},
    {id:'sonar',name:'Sonar room',...day,backdrop:A.sonar(),placements:[],props:[
      ...pings(at,640,300,1),prop('chair',A.swivel(),470,704,600,{scale:1.05}),
      prop('floodwater',A.water(['#1b5a52d8','#04211df2'],'#6fe0ad'),640,622,700),
      prop('floatingcup',A.coffeeMug(),24,612,650,{start:at.mug,scale:1.1,path:[{at:at.mug,x:24,y:612},{at:at.black,x:1000,y:612}]})]},
    {id:'sonarClose',name:'Five contacts',...day,backdrop:A.sonar(true),placements:[],props:pings(at,640,352,1.62)},
    {id:'black',name:'Cut to black',...day,backdrop:A.black(),placements:[],props:[]}
  ];
}
// Five contacts closing on the centre across the whole tag, in both sonar framings.
function pings(at,cx,cy,s){
  return [[-150,-62],[-96,-128],[34,-158],[128,-92],[146,44]].map(([x,y],i)=>prop('contact'+(i+1),A.contact(),cx+x*s,cy+y*s,30+i,{
    scale:.56*s,start:at.sonar+1+i*.55,path:[{at:at.black,x:cx+x*s*.3,y:cy+y*s*.3,scale:.78*s}]}));
}

const crew=['cap','chief','to','o1','o2','s1'];
// Only Matthew and Kyle can see Tanaka-san, so nobody else may ever look at him.
const looks={
  closet:{m:{},k:{},t:{}},
  bay:{o1:{gaze:'boardo1',emotion:'deadpan'},o2:{gaze:'boardo2'},to:{gaze:'boardto'},s1:{gaze:'to'}},
  interview:{chief:{gaze:'camera',emotion:'deadpan'}},
  scramble:{o1:{gaze:'to'},o2:{gaze:'to'},s1:{gaze:'o1'},to:{gaze:'camera'}},
  override:{chief:{gaze:'k'},m:{gaze:'chief',emotion:'nervous'},k:{gaze:'chief',emotion:'nervous'}},
  flooded:{o1:{gaze:'m',emotion:'angry'},chief:{gaze:'m'},to:{gaze:'k',emotion:'angry'},o2:{gaze:'k',emotion:'angry'},m:{emotion:'nervous',gaze:'k'},k:{emotion:'nervous',gaze:'m'},t:{gaze:'camera'}},
  captain:{o1:{gaze:'cap'},chief:{gaze:'cap'},to:{gaze:'cap'},o2:{gaze:'cap'},m:{gaze:'cap',emotion:'shy'},k:{gaze:'cap',emotion:'warm'},t:{gaze:'camera'},cap:{gaze:'m',emotion:'warm'}},
  swim:Object.fromEntries(['o1','chief','to','o2','s1'].map(a=>[a,{gaze:'camera',emotion:'neutral'}])),
  supper:{cap:{gaze:'m',emotion:'warm'},m:{gaze:'cap',emotion:'warm'},k:{gaze:'cap',emotion:'warm'},t:{gaze:'m'}},
  umbrella:{t:{gaze:'camera'}},pov:{to:{gaze:'m'}},load:{},shut:{},shutAfter:{},smuggle:{}
};
const canScenes={closet:'can',smuggle:'canw',load:'canw',shut:'canw',shutAfter:'canw',umbrella:'can',flooded:'can',captain:'can',supper:'can'};
const stance={closet:{t:'sit-perch'},umbrella:{t:'sit-umbrella'},flooded:{t:'sit-umbrella'},captain:{t:'sit-umbrella'},supper:{t:'sit-umbrella'},
  bay:{o1:'hold-low',o2:'hold-low',to:'hold-low'},override:{},swim:{o1:'breaststroke',chief:'tread',to:'breaststroke',o2:'breaststroke',s1:'tread'}};

export function substandard(){
  const {at,lines}=timing();
  const list=scenes(at);
  const byId=new Map(list.map(s=>[s.id,s]));
  // Paths interpolate from time zero unless told otherwise: pin each one to the
  // moment its scene first appears, so entrances happen on camera.
  for(const scene of list){
    const from=lines.find(l=>l.row[0]===scene.id).start;
    for(const item of [...scene.placements,...scene.props]){
      if(!item.path||item.start!==undefined||item.path[0].at<=from)continue;
      item.path.unshift({at:from,x:item.x,y:item.y,scale:item.scale??1});
    }
  }
  const cues=[],q=(recipe,start,o={})=>{
    const {gain=1,kind='sfx',duration,loop,label=recipe.replaceAll('_',' '),...rest}=o;
    cues.push({id:`cue-${cues.length+1}`,kind,label,recipe,start:round(start),duration:round(duration??3),gain,...(loop?{loop:true}:{}),...rest});
  };
  const bed=(recipe,from,to,gain,kind='ambience',o={})=>q(recipe,from,{kind,gain,duration:to-from,loop:true,fadeIn:.4,fadeOut:.6,...o});
  // Beds
  bed('sub_hull_hum',0,at.title,.8);bed('sub_hull_hum',at.bay,at.blast,.75);
  bed('music_mystery_pizzicato',.3,at.clink,.85,'music',{fadeOut:.05});
  bed('music_mystery_pizzicato',at.creep,at.pov,.85,'music',{fadeOut:.1});
  bed('music_mystery_pizzicato',at.stuff1,at.fuse,.8,'music',{fadeOut:.1});
  bed('music_suspense_pulse',at.fuse,at.pfft,.8,'music',{fadeOut:.05});
  bed('music_suspense_pulse',at.scramble,at.shut,.5,'music');
  bed('klaxon_alarm',at.blast+.7,at.umbrella,.42,'sfx');bed('klaxon_alarm',at.umbrella,at.override,.13,'sfx');bed('klaxon_alarm',at.override,at.shut+1.4,.42,'sfx');
  bed('rain_heavy',at.fly,at.shut+.4,.55);
  bed('water_slosh',at.shut,at.sonar,1.1);
  bed('klaxon_alarm',at.silence,at.captain,.07,'sfx');
  bed('music_warm_pad',at.bygod,at.stare,.9,'music');
  bed('sub_hull_hum',at.sonar,at.black,.62,'ambience',{fadeOut:.05});bed('water_slosh',at.sonar,at.black,.3,'ambience',{fadeOut:.05});
  // Cold open
  q('faucet_run',.05,{duration:.7,gain:.18,fadeOut:.4});q('commercial_sparkle',at.lamp+.4,{gain:.4,duration:1});
  for(let i=0;i<7;i++)q('glass_clink',at.clink+.15+i*.32,{gain:.32,duration:.8,pan:.1});
  q('drawer_metal',at.unzip+.05,{gain:.5,duration:.8});q('music_suspense_stab',at.unzip+.5,{kind:'music',gain:.5,duration:2.2});
  q('music_jazz_sting',at.title,{kind:'music',gain:.65,duration:2.6});q('sparkler_fizzle',at.title+.1,{gain:.8,duration:3.6});
  // Act one
  for(const [i,s] of [.6,2.6].entries())q('clipboard_clack',at.bay+s,{gain:.3,duration:.5,pan:i?.4:-.4});
  q('hull_groan',at.chiefEnd,{gain:.3,duration:1.6,fadeOut:.4});
  for(let i=0;i<6;i++)q('footstep_metal',at.creep+.2+i*.52,{gain:.35,duration:.42,pan:-.6+i*.12});
  q('music_comedy_punctuation',at.pov,{kind:'music',gain:.45,duration:1.2});
  q('music_suspense_stab',at.dread,{kind:'music',gain:.35,duration:2.4});q('radio_squelch',at.radio-.7,{gain:.45,duration:.9});
  // Act two
  q('door_open_creak',at.hatch+.1,{gain:.6,duration:1.4});q('impact_metal_clang',at.hatch+1.2,{gain:.4,duration:1.8});
  q('carton_thump',at.stuff1+.8,{gain:.7,duration:.55});q('paper_rustle',at.stuff1+1.4,{gain:.4,duration:1.4});q('impact_thud',at.stuff2+1.6,{gain:.7,duration:.7});
  q('light_switch',at.fuse+.7,{gain:.7,duration:.25});q('fuse_burn',at.fuse+.8,{gain:.6,duration:2,loop:true});
  q('door_slam',at.slam+.05,{gain:.6,duration:1});q('impact_metal_clang',at.slam+.08,{gain:.35,duration:1.8});
  q('riser_short',at.yank-.6,{gain:.5,duration:1.6});q('drawer_metal',at.yank+1,{gain:.6,duration:.8});q('impact_metal_clang',at.yank+1.05,{gain:.4,duration:1});
  q('sparkler_fizzle',at.pfft+.35,{gain:.22,duration:1.1,region:{start:2.4,end:3.5}});
  q('water_blast',at.blast+.02,{gain:.62,duration:4});q('impact_boom',at.blast+.02,{gain:.4,duration:2.4});q('impact_crash',at.flyEnd-.2,{gain:.35,duration:1.8});
  for(const s of [0,.55,.95])q('impact_glass_break',at.panel+s,{gain:.28,duration:.7,fadeOut:.2});
  q('music_warm_pad',at.umbrella,{kind:'music',gain:.9,duration:at.override-at.umbrella,loop:true,fadeIn:.1,fadeOut:.1});
  q('water_splash',at.override+.2,{gain:.8,duration:1.6});q('door_open_creak',at.haul+.2,{gain:.7,duration:1.4});q('door_open_creak',at.haul+1.4,{gain:.8,duration:1.4});q('impact_metal_clang',at.shut,{gain:.5,duration:1.8});
  // Act three
  q('hull_groan',at.glares,{gain:.35,duration:3.4});
  for(const s of [0,.9,1.7])q('water_splash',at.captain+s,{gain:.6,duration:1.6,pan:-.6+s*.25});
  q('music_romantic_swell',at.captain+.6,{kind:'music',gain:.8,duration:5});q('radio_squelch',at.pa-.1,{gain:.5,duration:.9});q('radio_squelch',at.stare-.3,{gain:.4,duration:.9});
  q('music_sad_trombone',at.stare+.1,{kind:'music',gain:.42,duration:2.6});
  bed('music_jazz_sting',at.swim+.6,at.swim+3.2,.4,'music',{loop:false});
  for(const s of [.4,1.8,3.1,5.4,7.6,9.4])q('water_splash',at.swim+s,{gain:.32,duration:1.6,pan:s%2?.4:-.4});
  bed('music_warm_pad',at.supper,at.sonar,.9,'music');q('music_comedy_punctuation',at.sonar-1.2,{kind:'music',gain:.5,duration:1.2});
  // Tag: the sweep and the ping share a 2.5 second period.
  for(let t=at.sonar;t<at.black-.4;t+=2.5)q('sonar_ping',t,{gain:.5,duration:Math.min(3,at.black-t),fadeOut:.04});
  q('riser_long',at.black-4,{gain:.32,duration:4,fadeOut:.02});

  return {
    id:'substandard-101',title:'SUB-STANDARD',kind:'comedy',artDirection:undefined,
    editorial:{mode:'fiction'},
    studio:{version:1,masthead:'compact',headTurn:.3,brief:'Two submarine janitors, one corporate genie and a tube full of fireworks.'},
    sound:{duckOn:'none',targetLufs:-16,ceilingDb:-1},
    stage:{version:1,actors:Object.entries(castRigs).map(([id,rig])=>({id,name:names[id][0],emotion:names[id][1],rig})),scenes:list},
    motions,
    cues:[
      {type:'lower-third',start:at.bay+.5,duration:3.4,title:'Torpedo Bay',detail:'0600 hours. Silent running.'},
      {type:'lower-third',start:at.chief+.3,duration:3.4,title:'31 years without incident',detail:'Until recently'}
    ],
    transitions:[{sceneId:'title',type:'cut',duration:0},{sceneId:'sonar',type:'cut',duration:0}],
    soundCues:cues,
    lines:lines.map(({row:[sceneId,actorId,,text,camera,o={}],duration})=>{
      const scene=byId.get(sceneId),here=scene.placements.map(p=>p.actorId),direction={};
      for(const a of here){
        const d={...(looks[sceneId]?.[a]??{}),...(o.dir?.[a]??{})};
        if(a==='t'&&canScenes[sceneId])d.handTarget??={prop:canScenes[sceneId],hand:'right',offset:[0,22]};
        if(Object.keys(d).length)direction[a]=d;
      }
      const performances={...(stance[sceneId]??{}),...(o.perf??{})};
      for(const a of Object.keys(performances))if(!here.includes(a))delete performances[a];
      return {sceneId,actorId,text,duration,shot:'auto',camera,...(actorId?{}:{silent:true}),direction,performances};
    })
  };
}
export const timeline=()=>timing().at;
export {crew};
