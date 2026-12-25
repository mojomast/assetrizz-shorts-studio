// SUB-STANDARD, episode four: "White Glove". An inspection, a performance review,
// and the fireworks from episode one finally go off.
import * as A from './substandard-art.mjs';
import * as B from './substandard-art2.mjs';
import * as X from './substandard-art3.mjs';
import {assemble,cam,mixer,pinPaths,prop,put,rig,shake,timing} from './substandard-kit.mjs';
import {apron,back,bag,can,day,dry,dusk,flock,formation,gaze,officeActors,officeProps,ring,table,towel,water,whistle} from './substandard-common.mjs';

const guests={
  p:{rig:rig('1194_petite_tailored'),as:['Director Pryce','neutral']},
  n:{rig:rig('0339_athletic_tailored'),as:['A New Genie','neutral']}
};
const M=cam(500,385,1.8),K=cam(660,385,1.8),TT=cam(890,410,1.75,890,406,1.85),MK=cam(560,390,1.5);
const cold=[
  ['office','m',2.2,"There's an inspection. TODAY.",cam(700,400,1.12,690,398,1.2),{label:'open'}],
  ['office','k',2,'Which would be fine, normally.',K],
  ['pool',null,2.2,'',cam(640,360,1,640,366,1.1),{label:'pool'}],
  ['pool','o1',2.6,'The deep end is reserved for geese now.',cam(160,430,1.7)],
  ['office','m',2,'It would NOT be fine normally, Kyle.',M],
  ['office','t',2,'An... inspection.',TT],
  ['office','t',4,'At my company, inspection day is a festival. We iron our other shirt.',cam(890,406,1.85)],
  ['office','k',1.6,'Are you... EXCITED?',K],
  ['office','t',2.2,'I have had two coffees.',TT],
  ['office','m',2.8,'We just need the place to look normal for ten minutes.',MK,{perf:{m:'present'}}],
  ['office','k',1.7,'What did normal look like?',K,{perf:{k:'think'}}],
  ['memory',null,2.2,'',cam(640,360,1.05,640,360,1.12),{label:'memory'}],
  ['office','m',1.8,'...We need a different plan.',M],
  ['office','m',3.6,"The pool is 'ballast'. The ham is 'insulation'. The geese are 'crew'.",MK,{perf:{m:'argue'}}],
  ['office','t',2.2,'And I shall hide behind the mop.',TT],
  ['office','k',2,'Nobody can SEE you, Tanaka-san.',K],
  ['office','t',2,'I will hide politely anyway.',TT,{perf:{t:'sit-bow'}}],
  ['office',null,2,'',cam(700,392,1.2),{label:'knocks',dir:{m:{gaze:'camera'},k:{gaze:'camera'}}}],
  ['office','k',2.4,"That's the front door. We're UNDERWATER.",MK],
  ['title',null,4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const PP=cam(700,380,1.75),tMK=cam(480,385,1.6);
const act1=[
  ['tour',null,2.6,'',cam(640,360,1,660,366,1.12),{label:'tour'}],
  ['tour','m',2.6,'Welcome aboard! This is, uh... the ballast.',tMK,{perf:{m:'present'}}],
  ['tour','p',2.2,'It has a beach ball in it.',PP],
  ['tour','k',1.4,'SAFETY ballast.',tMK],
  ['tour','p',1.3,'Geese.',PP],
  ['tour','m',1.1,'Crew.',tMK],
  ['tour','p',1.6,'That one is asleep.',PP],
  ['tour','k',1.4,'Night shift.',tMK],
  ['tour','cap',2.4,'Marvellous day for it, boys!',cam(980,385,1.6),{label:'cap',perf:{cap:'breaststroke'}}],
  ['tour','p',1.8,'And that is your captain?',PP],
  ['tour','m',1.8,"He's very hands-off.",tMK],
  ['tour','p',1.6,'Hands. Off.',PP],
  ['galley','p',1.7,'And what is this?',cam(700,380,1.4),{label:'galley'}],
  ['galley','k',1.3,'Insulation.',cam(430,380,1.65)],
  ['galley','p',1.7,'It is on a plate.',cam(840,380,1.75)],
  ['galley','m',1.6,'LOOSE insulation.',cam(430,380,1.65)],
  ['tour2','p',2.8,'I see. And who is that, behind the mop?',cam(700,380,1.6),{label:'tour2'}],
  ['tour2',null,1.8,'',cam(400,385,1.4),{label:'gasp',perf:{m:'surprised',k:'surprised'},dir:{m:{gaze:'t'},k:{gaze:'t'}}}],
  ['tour2','k',1.8,'You can SEE him?',tMK,{dir:{k:{gaze:'p'}}}],
  ['tour2','p',3.4,'Of course I can see him. He is the one I am inspecting.',cam(700,378,1.8)],
  ['tour2','t',2,'...Director Pryce.',cam(250,370,1.8)],
  ['mops',null,3.2,'',cam(640,360,1,600,364,1.1),{label:'mops',perf:{m:'argue',k:'argue'}}],
  ['cutaway','to',5,'At nine hundred hours, the janitors gave a guided tour. To two mops.',cam(760,380,1.05,800,372,1.4),{label:'cutaway'}],
  ['cutaway',null,1.6,'',cam(800,362,1.65)]
];
const RP=cam(1080,384,1.8),RT=cam(860,410,1.75),RMK=cam(430,390,1.55),CT=cam(640,330,1.25,640,326,1.36);
const act2=[
  ['review','p',3.4,'Tanaka. Thirty years in Wishes. Let us look at the file.',cam(700,395,1.12,760,394,1.3),{label:'review'}],
  ['fileIn',null,3.8,'',cam(640,360,1,640,376,1.12),{label:'file'}],
  ['review','p',2.2,'Fourteen geese. Unlabelled.',RP],
  ['review','t',2.6,'I take full responsibility for the labels.',RT],
  ['review','p',1.9,'One submarine. Flooded.',RP],
  ['review','m',1.3,'That was us.',RMK],
  ['review','k',1.6,'That was TOTALLY us.',RMK],
  ['review','p',2.8,'And half a wish. We do not OFFER half a wish.',RP],
  ['closeT','t',2.6,'...I wanted to help them.',CT,{label:'closeA'}],
  ['review','p',2.6,'Helping is not in the plan, Tanaka.',RP],
  ['review','p',3.6,'You are recalled to Head Office. These gentlemen will be issued a kiosk.',cam(1080,382,1.8)],
  ['kioskIn',null,3.2,'',cam(640,360,1,640,366,1.1),{label:'kiosk'}],
  ['review','k',1.2,'A KIOSK?',RMK],
  ['review','m',1.6,'Does it drink coffee?',RMK],
  ['review','p',1.8,'It has a cup holder.',RP],
  ['closeT','t',3.6,'It has been an honour to be damp with you.',CT],
  ['review',null,2,'',RMK,{label:'beat',dir:{m:{gaze:'k'},k:{gaze:'m'}}}],
  ['review','k',2.2,'No. No! We want to KEEP him.',RMK],
  ['review','m',3,"We'd like to speak to the Retention Department.",RMK,{dir:{m:{gaze:'p'}}}],
  ['closeT','t',1.8,'...Speaking.',cam(640,326,1.4),{label:'speaking'}],
  ['review','p',4,'An agent may only stay if a customer is satisfied. No customer ever has been.',RP],
  ['review','m',1.2,'What, EVER?',RMK],
  ['review','t',3,'There was one in 1987. It was a clerical error.',RT],
  ['review','p',3.4,'One wish. Witnessed. Done properly. Then a survey.',RP],
  ['review','k',1.4,'We can do that!',RMK],
  ['review','p',1.4,'With no geese.',RP],
  ['review','k',1.8,'We can PROBABLY do that.',RMK]
];
const aMK=cam(520,385,1.65),GAL=cam(640,360,1.0,640,360,1.06);
const act3=[
  ['wish','m',2.6,'Okay. One wish. A GOOD one.',aMK,{label:'wish'}],
  ['wish','k',2.4,'Not for us, though. For everybody.',aMK],
  ['wish','to',1.3,'Morale?',cam(1130,380,1.75)],
  ['wish','o1',2.4,'There is a goose on my foot, sir.',cam(150,390,1.7)],
  ['wish','m',2,'...Kyle. The fireworks.',aMK,{dir:{m:{gaze:'k'}}}],
  ['wish','k',1.6,'They never went off.',aMK],
  ['wish','k',1.8,'Matt. Can I say the thing?',aMK],
  ['wish','m',1.3,'Say the thing.',aMK],
  ['closeK','k',5.4,'I wish our fireworks would go off. Outside. Safely. And sound like a MONSTER TRUCK RALLY!',CT,{label:'closeK'}],
  ['wish','t',2,'Granted. In full.',cam(300,370,1.75),{perf:{t:'umbrella-bow'}}],
  ['stampIn',null,1.8,'',cam(640,360,1.12,640,360,1),{label:'stamp'}],
  ['tubeShake',null,1.5,'',shake(640,360,1.1,10),{label:'rumble'}],
  ['sky',null,6.6,'',cam(640,360,1.06,640,360,1),{label:'sky'}],
  ['gallery',null,2.8,'',GAL,{label:'gallery'}],
  ['gallery','o1',1.3,'...Oh.',cam(260,360,1.5)],
  ['gallery','chief',4,"It's beautiful. I hate th... No. It's just beautiful.",cam(1010,360,1.6)],
  ['gallery','to',1.3,'Morale?',cam(1120,360,1.7)],
  ['gallery','o1',2.2,'ABOVE tolerance, sir.',cam(260,360,1.6)],
  ['gallery','cap',2,'MY BOYS!',cam(640,360,1.5),{perf:{cap:'celebrate'}}],
  ['sky2',null,3.8,'',cam(640,360,1,640,360,1.06),{label:'sky2'}],
  ['survey','p',2.8,'Please rate your experience, from one to five.',cam(860,384,1.6),{label:'survey'}],
  ['survey','k',1.2,"What's five?",aMK],
  ['survey','p',1.4,"'Adequate'.",cam(860,382,1.8)],
  ['survey','m',1.1,'FIVE.',aMK],
  ['survey','k',1.2,'FIVE!',aMK,{perf:{k:'celebrate'}}],
  ['stampB',null,1.9,'',cam(640,360,1.12,640,360,1),{label:'stampB'}],
  ['closeT2','t',4.2,'In thirty years, no one has ever called me adequate.',CT,{label:'closeB'}],
  ['survey','p',2.4,'Do not let it happen again.',cam(860,382,1.8)]
];
const tag=[
  ['trap',null,5,'',cam(640,360,1.1,560,366,1.25),{label:'trap'}],
  ['trapRub',null,5.4,'',cam(560,366,1.25,600,366,1.15),{label:'rub'}],
  ['trapPuff',null,2,'',shake(600,366,1.15,8),{label:'puffs'}],
  ['trapBow',null,6.4,'',cam(640,360,1.05,660,364,1.2),{label:'bow',perf:{n:'bow'}}],
  ['homeward',null,4.2,'',cam(640,360,1,640,360,1.05),{label:'homeward'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,55],[act1,60],[act2,76],[act3,83],[tag,26]];

const colours=[['#ff5a4a','#ffe05c'],['#5ec8ff','#ffffff'],['#ff6ac0','#ffd0ea'],['#6fe08a','#f0ffd0'],['#ffb03a','#ff5a4a'],['#b58cff','#ffe9ff']];
// Shells climb, burst and fall as embers. `box` keeps them inside a picture area.
function fireworks(from,to,count,{x0=120,x1=1160,y0=170,y1=370,scale=1,lift=true,z=40}={}){
  return Array.from({length:count},(_,i)=>{
    const t=from+.35+i*((to-from-1.4)/count),x=x0+((i*433)%1000)/1000*(x1-x0),y=y0+((i*617)%1000)/1000*(y1-y0),[a,b]=colours[i%6],s=scale*(.75+(i%3)*.22);
    return [...(lift?[prop('trail'+i,X.rocketTrail(),x,Math.min(704,y+300),z,{scale:.5,start:Math.max(from,t-.45),end:t,path:[{at:t,x,y}]})]:[]),
      prop('burst'+i,X.burst(a,b),x,y,z+1,{scale:.12*s,start:t,end:t+.75,path:[{at:t+.3,x,y,scale:1*s},{at:t+.75,x,y:y+6,scale:1.12*s}]}),
      prop('embers'+i,X.embers(a,b),x,y+6,z,{scale:1.12*s,start:t+.75,end:t+1.75,path:[{at:t+1.75,x,y:y+34,scale:1.2*s}]})];
  }).flat();
}

function scenes(at){
  const T3=A.TUBE3;
  const board=prop('board',X.board(),-46,-292,806,{ownerId:'p',scale:.9});
  const pool=[prop('bucketseat',A.bucket(),250,608,500,{scale:1.05}),...dry,back(),water(),whistle,ring];
  const tanaka=put('t',250,606,.98,{z:510}),mop=prop('mop',A.mopBucket(),236,600,620,{scale:.95});
  const hosts=[put('m',420,706,1,{z:700}),put('k',550,708,1,{z:701})],pryce=put('p',740,700,1.04,{z:702});
  const crewIn=[put('o1',80,768,1,{z:690}),put('chief',1050,704,1.02,{z:700}),put('to',1180,702,.98,{z:699})];
  const ball=prop('ball',A.beachBall(),905,470,950);
  const officeSet=officeProps.filter(p=>p.id!=='bucketseat'&&p.id!=='sign');
  const goosey=(to)=>flock(9,0,to,{skip:[]});
  const rubbing=prop('gerald',X.hatGoose(),290,560,40,{scale:.62});
  const lampAt=prop('lamp2',A.lamp(),560,612,30,{scale:.8});
  return [
    {id:'office',name:'Pool office',...dusk,backdrop:A.closet(),placements:officeActors,props:officeProps},
    {id:'pool',name:'The deep end',...day,backdrop:A.bay(),placements:[put('o1',160,768,1.02,{z:810}),put('o2',1130,768,1.02,{z:812})],props:[back(430),water(),...flock(12,at.pool,at.poolEnd+3)]},
    {id:'memory',name:'Normal, once',...day,backdrop:A.bay(),placements:[put('to',1010,655,.98)],props:[prop('shine',B.sparkle(),560,330,40,{scale:2.2})]},
    {id:'title',name:'Title card',...day,backdrop:B.title2(A.title,'EPISODE FOUR:  WHITE GLOVE'),placements:[],props:[prop('visitor',X.sleekSub(),1256,620,20,{scale:.3,flip:true,path:[{at:at.titleEnd,x:1000,y:620}]})]},
    {id:'tour',name:'The tour',...day,backdrop:A.bay(),placements:[tanaka,...hosts,{...pryce,x:880,path:[{at:at.tour+1.8,x:740,y:700}]},put('cap',1256,800,1.05,{z:760,path:[{at:at.cap,x:1240,y:800},{at:at.galley+6,x:860,y:800}]}),put('chief',1180,704,1,{z:640})],props:[...pool,mop,board,ball,...goosey(at.gasp)]},
    {id:'galley',name:'Insulation',...day,backdrop:B.quarters(),placements:[put('m',360,700,1,{z:500}),put('k',490,704,1,{z:501}),put('p',850,695,1.03,{z:500})],props:[...table,...[whistle,ring,board].map(p=>({...p,z:600}))]},
    {id:'tour2',name:'Behind the mop',...day,backdrop:A.bay(),placements:[tanaka,...hosts,pryce],props:[...pool,{...mop,path:[{at:at.gaspEnd,x:236,y:600},{at:at.gaspEnd+1.5,x:120,y:600}]},board,ball,...goosey(at.mops)]},
    {id:'mops',name:"Torpedo Officer's view",...day,backdrop:A.bay(),placements:[...hosts,put('to',1130,704,1,{z:700})],props:[back(),water(),whistle,ring,mop,prop('mop2',A.mopBucket(),760,600,620,{scale:.98}),prop('mopboard',X.board(),800,330,640,{scale:.9}),...flock(6,at.mops,at.mopsEnd)]},
    {id:'cutaway',name:'Documentary corner',...dusk,backdrop:A.interview(),placements:[put('to',800,830,1.42)],props:[]},
    {id:'review',name:'Performance review',...dusk,backdrop:A.closet(),placements:[put('m',360,800,1.34,{z:610}),put('k',512,806,1.32,{z:620}),put('t',850,775,1.32,{z:700}),put('p',1080,800,1.36,{z:720})],props:[prop('bucketseat',A.bucket(),850,704,600,{scale:1.35}),...officeSet,board]},
    {id:'fileIn',name:'The file',...day,backdrop:X.file(),placements:[],props:[]},
    {id:'kioskIn',name:'WishKiosk 2.0',...day,backdrop:X.kiosk(),placements:[],props:[]},
    {id:'closeT',name:'Tanaka-san, close',...dusk,backdrop:A.closet(),placements:[put('t',640,1130,2.45,{z:700})],props:[]},
    {id:'wish',name:'A good wish',...day,backdrop:A.bay(),placements:[tanaka,...hosts,{...pryce,x:800},...crewIn],props:[...pool,board,...flock(8,at.wish,at.stamp)]},
    {id:'closeK',name:'Kyle says the thing',...day,backdrop:A.bay({at:{x:560,y:300},zoom:1.5}),placements:[put('k',640,1140,2.45,{z:700})],props:[]},
    {id:'stampIn',name:'Granted in full',...day,backdrop:B.formClose(),placements:[],props:[prop('granted',B.stamped('GRANTED IN FULL','#2f9a50',36),640,380,30,{scale:2.6,start:at.stamp+.45,path:[{at:at.stamp+.6,x:640,y:380,scale:1.35}]}),prop('sparkle',B.sparkle(),640,360,40,{scale:1.9,start:at.stamp+.7})]},
    {id:'tubeShake',name:'Tube three, ready',...day,backdrop:A.bay({at:T3,zoom:3}),placements:[],props:[prop('sparks',A.sparks(),640,300,30,{scale:1.5})]},
    {id:'sky',name:'The morale show',...day,backdrop:B.ocean(true),placements:[],props:[prop('boat',B.sub(),640,600,60,{scale:.6}),...fireworks(at.sky,at.skyEnd,13)]},
    {id:'gallery',name:'Observation gallery',...dusk,backdrop:X.gallery(),placements:[put('o1',180,720,1,{z:700}),put('o2',330,724,1,{z:701}),put('cap',640,722,1.05,{z:702}),put('s1',820,724,.94,{z:699}),put('chief',990,724,1.02,{z:701}),put('to',1130,722,.98,{z:700})],
      props:[...fireworks(at.gallery-.3,at.sky2,17,{x0:150,x1:1130,y0:200,y1:300,scale:.62,lift:false}),prop('glowA',X.glow('#ffb03a'),640,704,3000),prop('hat',X.smallGoose(true),460,600,720,{scale:.36}),prop('chick',X.smallGoose(),1220,610,720,{scale:.34,flip:true})]},
    {id:'sky2',name:'Finale',...day,backdrop:B.ocean(true),placements:[],props:[prop('boat',B.sub(),640,600,60,{scale:.6}),...fireworks(at.sky2-.3,at.sky2End+.6,18,{scale:1.15}),...[[160,560,.5],[330,610,.42],[960,600,.44],[1120,555,.5]].map(([x,y,s],i)=>prop('watcher'+i,B.gooseSwim(),x,y,55,{scale:s,flip:x>640}))]},
    {id:'survey',name:'The survey',...day,backdrop:A.bay(),placements:[tanaka,...hosts,{...pryce,x:860},put('to',1180,702,.98,{z:699})],props:[...pool,board,...flock(8,at.survey,at.trap)]},
    {id:'stampB',name:'Adequate',...day,backdrop:X.file(),placements:[],props:[prop('granted',B.stamped('ADEQUATE','#2f7fc0',62),640,390,30,{scale:2.8,start:at.stampB+.45,path:[{at:at.stampB+.6,x:640,y:390,scale:1.5}]})]},
    {id:'closeT2',name:'Tanaka-san, adequate',...day,backdrop:A.bay({at:{x:560,y:300},zoom:1.5}),placements:[put('t',640,1130,2.45,{z:700})],props:[prop('glint',B.sparkle(),640,300,20,{scale:1.7})]},
    {id:'trap',name:'The grease trap',...dusk,backdrop:X.trap(),placements:[],props:[lampAt,prop('glint',A.sparks(),610,560,31,{scale:.3}),{...rubbing,x:30,path:[{at:at.trap+1.6,x:30,y:560},{at:at.trapEnd,x:290,y:560}]}]},
    {id:'trapRub',name:'Rub',...dusk,backdrop:X.trap(),placements:[],props:[lampAt,{...rubbing,path:Array.from({length:12},(_,i)=>({at:at.rub+.5+i*.38,x:i%2?290:345,y:i%2?560:572}))},prop('glint',B.sparkle(),570,570,41,{scale:.5,start:at.rub+2.6})]},
    {id:'trapPuff',name:'Not again',...dusk,backdrop:X.trap(),placements:[],props:[lampAt,rubbing,prop('cloud',X.puff(),700,560,60,{scale:.2,path:[{at:at.puffs+.5,x:700,y:560,scale:1.5},{at:at.puffsEnd,x:700,y:540,scale:1.9}]})]},
    {id:'trapBow',name:'A new customer',...dusk,backdrop:X.trap(),placements:[put('n',720,660,1.12,{z:50})],props:[lampAt,rubbing,prop('cloud',X.puff(),720,540,60,{scale:1.8,end:at.bow+1,path:[{at:at.bow+1,x:720,y:470,scale:.4}]}),prop('case2',A.briefcase(),-84,-96,55,{ownerId:'n',scale:.72}),prop('can2',A.can(),70,-196,56,{ownerId:'n',scale:.78})]},
    {id:'homeward',name:'Homeward',...day,backdrop:B.ocean(),placements:[],props:formation(at.homeward,at.homewardEnd,{y:385,step:[108,30]})},
    {id:'black',name:'Cut to black',...day,backdrop:A.black(),placements:[],props:[]}
  ];
}
// Matthew and Kyle can see the genies, and the genies can see each other. The crew
// never look at Tanaka-san or Director Pryce: to them, both are mops.
const tour={t:{gaze:'none'},m:{gaze:'p',emotion:'nervous'},k:{gaze:'p',emotion:'nervous'},p:{gaze:'k'},cap:{gaze:'m',emotion:'warm'},chief:{gaze:'gerald1'}};
const show=gaze(['o1','o2','cap','s1','chief','to'],'camera',{emotion:'warm'});
const looks={office:{m:{},k:{},t:{}},pool:gaze(['o1','o2'],'gerald1',{emotion:'neutral'}),memory:{to:{gaze:'camera',emotion:'deadpan'}},
  tour,tour2:{...tour,t:{gaze:'p'},m:{gaze:'t',emotion:'nervous'},k:{gaze:'t',emotion:'nervous'},p:{gaze:'t'}},galley:{m:{gaze:'p',emotion:'nervous'},k:{gaze:'p',emotion:'nervous'},p:{gaze:'k'}},
  mops:{m:{gaze:'mop2'},k:{gaze:'mop2'},to:{gaze:'k',emotion:'deadpan'}},cutaway:{to:{gaze:'camera',emotion:'deadpan'}},
  review:{t:{gaze:'p',emotion:'shy'},p:{gaze:'t'},m:{gaze:'p'},k:{gaze:'p'}},closeT:{t:{gaze:'camera',emotion:'shy'}},closeT2:{t:{gaze:'camera',emotion:'warm'}},closeK:{k:{gaze:'camera'}},
  wish:{t:{gaze:'k'},m:{gaze:'k'},k:{gaze:'m'},p:{gaze:'k'},o1:{gaze:'gerald2',emotion:'exhausted'},chief:{gaze:'to',emotion:'exhausted'},to:{gaze:'chief',emotion:'exhausted'}},
  gallery:show,survey:{t:{gaze:'k'},m:{gaze:'p'},k:{gaze:'p',emotion:'warm'},p:{gaze:'k'},to:{gaze:'camera',emotion:'warm'}},trapBow:{n:{gaze:'gerald'}}};
const stance={office:{t:'sit-perch'},pool:{o1:'tread',o2:'breaststroke'},tour:{t:'sit-umbrella',cap:'breaststroke'},tour2:{t:'sit-umbrella'},review:{t:'sit-perch'},wish:{t:'sit-umbrella',o1:'tread'},survey:{t:'sit-umbrella'}};
const canScenes={office:'can',tour:'can',tour2:'can',review:'can',wish:'can',survey:'can'};

export function substandard104(){
  const {at,lines}=timing(acts),{cues,q,bed}=mixer(),list=pinPaths(scenes(at),lines);
  for(const scene of ['tour','tour2','galley','review','wish','survey'])looks[scene].p={...looks[scene].p,handTarget:{prop:'board',hand:'left',offset:[-14,112]}};
  looks.trapBow.n.handTarget={prop:'can2',hand:'right',offset:[0,22]};
  bed('sub_hull_hum',0,at.title,.8);bed('sub_hull_hum',at.review,at.wish,.75);
  bed('music_mystery_pizzicato',.3,at.memory,.9,'music',{fadeOut:.1});bed('music_mystery_pizzicato',at.memoryEnd,at.knocks,.9,'music',{fadeOut:.1});
  bed('water_slosh',at.tour,at.cutaway,.9);bed('music_mystery_pizzicato',at.tour,at.tour2,.85,'music',{fadeOut:.1});
  bed('music_suspense_pulse',at.review,at.closeA,.45,'music',{fadeOut:.3});bed('music_warm_pad',at.closeA,at.review+38,.6,'music');
  bed('music_warm_pad',at.beat,at.wish,.8,'music');bed('water_slosh',at.wish,at.stamp,.9);bed('music_warm_pad',at.wish,at.closeK,.7,'music');
  bed('music_rock_1994_theme',at.sky+.2,at.survey,.75,'music',{fadeOut:1});bed('water_slosh',at.survey,at.trap,.8);
  bed('music_warm_pad',at.survey,at.trap,.7,'music');bed('sub_hull_hum',at.trap,at.black,.62,'ambience',{fadeOut:.05});
  q('water_splash',at.pool+.4,{gain:.4,duration:1.6});q('goose_honk',at.pool+1,{gain:.35,duration:1.5});q('commercial_sparkle',at.memory+.05,{gain:.6,duration:1});bed('music_warm_pad',at.memory,at.memoryEnd,1,'music',{fadeIn:.1,fadeOut:.1});
  q('door_knock',at.knocks+.3,{gain:.9,duration:1.19});q('music_jazz_sting',at.title,{kind:'music',gain:.65,duration:2.6});
  for(const s of [2.2,7.2,10.2])q('clipboard_clack',at.tour+s,{gain:.4,duration:.5});q('goose_honk',at.tour+8.6,{gain:.25,duration:1.5});q('water_splash',at.cap,{gain:.5,duration:1.6,pan:.6});
  q('music_suspense_stab',at.gasp,{kind:'music',gain:.55,duration:2.4});
  q('music_comedy_punctuation',at.mops+.2,{kind:'music',gain:.5,duration:1.2});q('hull_groan',at.cutaway+4.2,{gain:.3,duration:2.2,fadeOut:.4});
  q('paper_rustle',at.file,{gain:.6,duration:1.4});q('clipboard_clack',at.review+.3,{gain:.5,duration:.5});
  q('microwave_ding',at.kiosk+.1,{gain:.5,duration:1.8});q('phone_hangup',at.speaking+.1,{gain:.18,duration:.8});
  q('riser_short',at.stamp-1.2,{gain:.35,duration:1.6});q('impact_thud',at.stamp+.55,{gain:.8,duration:.7});q('commercial_sparkle',at.stamp+.75,{gain:.5,duration:1});
  q('truck_rev',at.rumble-.05,{gain:.5,duration:1.6,fadeOut:.1});q('fuse_burn',at.rumble,{gain:.5,duration:1.5});
  const boom=(from,to,n,g,sizes)=>{for(let i=0;i<n;i++){const t=from+.35+i*((to-from-1.4)/n);q(i%2?'truck_rev':'firework_burst',t,{gain:g*(i%2?.62:1),duration:i%2?2.4:2.6,pan:(i%3-1)*.5,params:i%2?{pitch:.8+(i%4)*.18}:{size:sizes}})}};
  boom(at.sky,at.skyEnd,13,.5,1.1);boom(at.gallery,at.sky2,8,.2,.8);boom(at.sky2-.3,at.sky2End+.6,12,.5,1.3);
  q('crowd_oooh',at.gallery+.4,{gain:.4,duration:1.8});q('crowd_cheer',at.sky2+.2,{gain:.35,duration:3.3});
  q('impact_thud',at.stampB+.55,{gain:.8,duration:.7});q('music_fanfare_short',at.stampB+.6,{kind:'music',gain:.5,duration:2.2});q('music_romantic_swell',at.closeB,{kind:'music',gain:.6,duration:5});
  q('faucet_run',at.trap+.2,{gain:.12,duration:3,fadeOut:.6});q('commercial_sparkle',at.trap+1,{gain:.3,duration:1});for(let i=0;i<4;i++)q('footstep_tile',at.trap+1.9+i*.7,{gain:.35,duration:.42});
  for(let i=0;i<5;i++)q('fabric_rustle',at.rub+.5+i*.76,{gain:.4,duration:.9});q('commercial_sparkle',at.rub+2.7,{gain:.4,duration:1});q('goose_honk',at.rub+.1,{gain:.25,duration:1.5});
  q('riser_short',at.puffs-1.5,{gain:.3,duration:1.6});q('whoosh_slow',at.puffs,{gain:.7,duration:1.5});q('impact_boom',at.puffs+.1,{gain:.35,duration:2.4});
  q('music_mystery_pizzicato',at.bow+.8,{kind:'music',gain:.8,duration:5,fadeOut:.3});q('goose_honk',at.bow+4.6,{gain:.55,duration:1.5});
  q('music_fanfare_short',at.homeward+.1,{kind:'music',gain:.5,duration:2.2});for(let i=0;i<3;i++)q('goose_honk',at.homeward+1.6+i*.6,{gain:.3,duration:1.5,pan:i-1,params:{size:1.6}});
  return assemble({id:'substandard-104',brief:'A guided tour, a performance review and one proper wish.',lines,scenes:list,looks,stance,canScenes,soundCues:cues,guests,
    overlays:[
      {type:'lower-third',start:at.tour+.3,duration:2.2,title:'Inspection',detail:'Expected duration: ten minutes'},
      {type:'lower-third',start:at.cutaway+.3,duration:3.4,title:'Torpedo Officer',detail:'Considering a desk job. On land.'}
    ],
    transitions:[{sceneId:'title',type:'cut',duration:0}]});
}
export const timeline=()=>timing(acts).at;
