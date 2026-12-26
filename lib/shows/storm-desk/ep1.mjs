// THE STORM DESK, episode one: "Before High Water". The forecast feed is dead,
// the model says sunshine, and somebody has to decide whether to wake the town.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,shake,dusk,night,day,grip} from '../kit.mjs';

const CU=cam(640,330,1.25,640,326,1.36),CU2=cam(640,328,1.32,640,322,1.48);
const still=(z=1,z2=1.08)=>cam(640,360,z,640,354,z2);
// duo: a 420, f 860. door: v 230, a 500, f 900. all: v 230, a 470, y 820, f 1050. av: v 390, a 760.
const two=cam(640,384,1.25),aD=cam(420,384,1.7),fD=cam(860,384,1.7),vE=cam(270,384,1.72),aE=cam(500,384,1.72),fE=cam(900,384,1.72);
const wide=cam(640,370,1.04,640,374,1.1),vA=cam(300,384,1.7),aA=cam(470,384,1.72),yA=cam(820,384,1.72),fA=cam(1010,384,1.72),yf=cam(910,384,1.55),va=cam(360,384,1.55);
const av=cam(575,384,1.4),vB=cam(390,384,1.72),aB=cam(760,384,1.72),mC=cam(560,384,1.6,560,382,1.72),zC=cam(500,384,1.55,500,382,1.66),yB=cam(520,384,1.55);

const cold=[
  ['ext',null,4,'',cam(640,360,1,610,370,1.2),{label:'ext'}],
  ['model',null,3,'',still(),{label:'model'}],
  ['duo','f',3,'"Saturday, mostly sunny." Go home, Abena.',two,{label:'hello'}],
  ['duo','a',2.2,"It's raining sideways.",aD],
  ['duo','f',2.2,'That is not my department.',fD],
  ['mai','m',3.2,"Weather desk, this is Mai at Cutler's Bridge.",mC,{label:'mai1'}],
  ['mai','m',3.2,"River's up forty centimetres since supper.",mC],
  ['duo','a',3,'Forty? The model says the rain has stopped.',aD],
  ['door',null,3,'',cam(520,370,1.2,480,374,1.28),{label:'door'}],
  ['door','v',2.2,'Your model is wrong.',vE],
  ['door','f',2.4,'Mrs. Joseph. You retired.',fE],
  ['door','v',2.8,'From the salary. Not from the sky.',vE],
  ['baro1',null,3,'',still(1,1.12),{label:'baro1'}],
  ['door','v',3,'My glass has been falling since tea.',vE],
  ['door','a',2.2,'The model would show that.',aE],
  ['model',null,2.6,'',cam(640,400,1.35,640,440,1.55),{label:'stale'}],
  ['closeA','a',3,'Last update... twelve oh four.',CU],
  ['door','f',2.6,'...The feed died at noon.',fE,{label:'died'}],
  ['closeA','a',2.6,"So nobody's been looking.",CU2],
  ['closeV','v',2.2,'Somebody is now.',CU],
  ['title',null,4.2,'',still(1,1.05),{label:'title'}]
];
const act1=[
  ['all','f',3,'Head office says turn it off and on again.',fA,{label:'office'}],
  ['all','a',1.6,'Did you?',aA],
  ['all','f',2.2,"Twice. Now it's off.",fA],
  ['all','y',3,"Yonas, Valley Radio. I'm on in four minutes.",yA,{label:'yonas'}],
  ['all','y',3,'What do I tell them? Umbrella or boat?',yf],
  ['all','a',2.6,"Tell them we're reviewing the data.",aA],
  ['all','y',1.8,'What data?',yA],
  ['booth','y',3.4,'Good evening, Wrenmouth. We are... reviewing.',yB,{label:'booth'}],
  ['booth','y',2.8,'In the meantime, here is some accordion.',yB],
  ['av','v',3,'No feed. Good. Now you have to look.',vB,{label:'look'}],
  ['av','a',2.6,"I can't forecast from a window.",aB],
  ['av','v',3,"You can start there. What's the wind doing?",av,{perf:{v:'point-left'}}],
  ['av','a',2.8,'Southwest. No. Backing south.',aB],
  ['av','v',1.8,'And the cloud?',vB],
  ['av','a',2.8,'Low. Fast. Folding under itself.',aB],
  ['av','v',2.2,'Now write it down.',vB],
  ['chart',null,3.6,'',still(1,1.14),{label:'chart'}],
  ['chart','a',3,'Nine hours of rain on the hills already.',still(1.14,1.18),{offscreen:true}],
  ['mai','m',2.6,'Correction. Sixty centimetres.',mC,{label:'mai2'}],
  ['mai','m',3,"There's a fence going past. All of it.",mC],
  ['all','f',3,'The old hill gauges still work. They phone in.',fA,{label:'gauges'}],
  ['all','a',2,'How long?',aA],
  ['all','f',3,'They have rotary manners. Give me an hour.',fA],
  ['all','a',2.2,'We may not have an hour.',aA],
  ['all','f',2,'Then stop talking to me.',fA],
  ['farid','f',3.6,'I told them to keep the old system. In writing.',cam(640,400,1.45,640,398,1.52),{label:'faridCut'}],
  ['farid','f',2.4,'Nobody reads my writing.',cam(640,398,1.52,640,396,1.58)],
  ['farid',null,1.6,'',cam(640,396,1.58,640,396,1.6)]
];
const act2=[
  ['quay',null,3,'',cam(760,370,1.05,620,380,1.25),{label:'quay'}],
  ['quay','z',2.4,'Desk? This is the Patience.',zC],
  ['quay','z',3,'I have slippers on. Do I need boots?',zC],
  ['av','a',2.4,'Stay by the radio, Captain.',aB,{label:'stay'}],
  ['quay','z',3.6,'I move for a red warning. Not for a feeling.',zC],
  ['av','a',3,'Last spring I called a red. Nothing came.',aB,{label:'dry'}],
  ['av','a',3,'They called it Dry Tuesday. There were shirts.',aB],
  ['av','v',2.6,'Did anyone drown on Dry Tuesday?',vB],
  ['av','a',1.8,"That isn't funny.",aB],
  ['av','v',2,"It wasn't a joke.",vB],
  ['all','f',3,'Hill gauges are in. Hold on to something.',fA,{label:'hill'}],
  ['all','f',3,'Ninety millimetres. All of it headed here.',fA],
  ['tide',null,3.2,'',still(1,1.12),{label:'tide'}],
  ['tide','a',3.6,'River crests around four. High tide is four ten.',still(1.12,1.16),{offscreen:true}],
  ['all','y',3.4,"So the river comes down and the sea won't take it.",yA],
  ['all','a',2.6,'And it goes into the Lower Quay.',aA],
  ['all','f',3,'Two hundred and twelve people. Mostly asleep.',yf],
  ['all','a',2.8,"If I'm wrong, they never listen again.",aA],
  ['all','f',2.4,"And if you're right quietly?",fA],
  ['all','a',3,'Twenty minutes. I want to be sure.',aA,{label:'sure'}],
  ['ledger',null,4,'',still(1,1.12),{label:'ledger'}],
  ['closeV','v',2.8,'I wanted to be sure, too.',CU,{label:'story'}],
  ['closeV','v',3,'I was sure at ten past three.',CU],
  ['closeV','v',2.8,'The Quay flooded at three.',CU2],
  ['closeA',null,2.6,'',CU],
  ['closeV','v',3,'Mr. Abbott. Ground floor, next to mine.',CU2],
  ['closeV','v',3,'He had his alarm set for six.',CU2],
  ['lamp',null,3,'',shake(640,370,1.08,3),{label:'out'}],
  ['lamp','f',2.6,"There goes the power. Phones are next.",cam(910,384,1.6)],
  ['mai','m',3,"Desk, water's over the second mark and—",mC,{label:'mai3'}],
  ['lamp','a',2.4,'Mai? Mai, say again.',cam(470,384,1.72)],
  ['lamp',null,3,'',cam(640,380,1.15,600,384,1.3),{label:'silence'}]
];
const act3=[
  ['closeA','a',3,"I don't have certain. I have enough.",CU,{label:'enough'}],
  ['lamp','a',3,'Red warning. Lower Quay. Sound it.',cam(470,384,1.65,470,382,1.75),{label:'sound',perf:{a:'point'}}],
  ['lamp','f',1.8,'Under whose name?',cam(1010,384,1.72)],
  ['lamp','a',2,'Mine.',cam(470,384,1.75)],
  ['siren',null,2.4,'',still(1,1.1),{label:'siren'}],
  ['onair','a',3,'This is the Weather Desk. Wake up.',cam(480,384,1.65),{label:'onair'}],
  ['onair','a',3.2,'The river will be in the Lower Quay by four.',cam(480,384,1.72)],
  ['onair','a',3.4,'Go up the hill now. Bang on a door as you go.',cam(480,384,1.75)],
  ['onair','y',2.6,'Say it again. No accordion.',cam(830,384,1.7)],
  ['quay','z',2.6,'A red, is it? Boots!',zC,{label:'boots'}],
  ['lamp','v',2.2,'Now the hard part.',cam(300,384,1.7),{label:'wait'}],
  ['lamp','a',1.8,"What's the hard part?",cam(470,384,1.72)],
  ['lamp','v',2.8,'Sitting here, no use to anyone.',cam(300,384,1.72)],
  ['lamp','y',3,"Three fifteen. Callers want to know if it's a joke.",cam(820,384,1.7)],
  ['lamp','a',2.2,'I hope it is.',cam(470,384,1.75)],
  ['lamp',null,3,'',wide,{label:'held'}],
  ['mai','m',3.6,'Desk. Still here. I am up a tree.',mC,{label:'mai4'}],
  ['mai','m',3.2,"It's over the bridge deck. Coming to you.",mC],
  ['gauge',null,3.2,'',still(1,1.1),{label:'gauge'}],
  ['quayH','z',3,'Last boatload. Thirty-one, and a rabbit.',zC,{label:'last'}],
  ['quayH','z',2.8,"Not a soul left in a bed down there.",zC],
  ['closeV',null,3.4,'',CU,{label:'relief'}]
];
const tag=[
  ['dawn',null,3.6,'',cam(560,390,1.2,640,360,1),{label:'dawn'}],
  ['morning','v',2.4,'Your ledger now.',cam(390,384,1.7),{label:'give'}],
  ['morning','a',2,'What do I write?',cam(760,384,1.72),{label:'write'}],
  ['morning','v',3,'What you saw. Then what you did.',av],
  ['morning',null,2.4,'',cam(760,384,1.6,760,382,1.75),{label:'writing',dir:{a:{gaze:'book2',emotion:'warm',handTarget:grip('pen','right',[0,30])}}}],
  ['live',null,3.4,'',cam(640,360,1,640,380,1.16),{label:'live'}],
  ['baro2',null,3.4,'',still(1,1.16),{label:'baro2'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,57],[act1,73],[act2,88],[act3,60],[tag,22]];

function scenes(at){
  const rm=W.room(),dk=W.room({dark:true});
  const sc=(id,name,art,placements=[],props=[],light=dusk)=>({id,name,...light,backdrop:art,placements,props});
  const p=(id,x,o={})=>put(id,x,700,1.04,{z:500,...o});
  const deskP=(o={})=>[prop('desk',W.desk(),650,704,800),prop('monitor',W.monitor({dead:o.dead}),650,544,820),...(o.mug===false?[]:[prop('mug',W.mug(),360,542,825)])];
  const radio=(who)=>prop('radio',W.radio(),70,-236,830,{ownerId:who});
  const lamp=prop('lantern',W.lantern(),650,546,830);
  const ledgerHeld=prop('book',W.book(),-80,-200,830,{ownerId:'v'});
  const close=(a,art)=>sc('close'+a.toUpperCase(),'Close',art,[put(a,640,1130,2.4,{z:500})],[],night);
  return [
    sc('ext','Above Wrenmouth',W.hill(),[],[],night),
    sc('model','The model',W.screen()),
    sc('duo','The desk',rm,[p('a',420),p('f',860)],deskP()),
    sc('mai',"Cutler's Bridge",W.bridge(),[p('m',560)],[radio('m')],night),
    sc('door','An old hand',rm,[p('v',230,{path:[{at:at.door,x:40,y:700},{at:at.door+2.4,x:270,y:700}]}),p('a',500),p('f',900)],deskP({dead:false})),
    sc('baro1','The glass',W.barometer('996',-118)),
    close('a',W.room({dark:true})),close('v',W.room({dark:true})),
    sc('title','Title',W.title('Episode one: Before high water')),
    sc('all','No feed',rm,[p('v',300),p('a',470),p('y',820),p('f',1010)],deskP({dead:true})),
    sc('booth','Valley Radio',W.booth(),[p('y',520)],[prop('bdesk',W.boothDesk(),640,704,800),prop('mic',W.mic(),650,566,820)]),
    sc('av','Looking',rm,[p('v',390),p('a',760)],deskP({dead:true})),
    sc('chart','The valley',W.plot()),
    sc('farid','Farid, to camera',dk,[put('f',640,850,1.5,{z:500})],[]),
    sc('quay','Lower Quay',W.quay(),[p('z',500)],[radio('z'),prop('wheel',W.wheel(),300,560,300)],night),
    sc('tide','Crest and tide',W.plot({tide:true})),
    sc('ledger','1979',W.card([['NIGHT LEDGER  ·  OCTOBER 1979',34,'#7d3b32'],['2:00   river rising',42],['2:30   one more reading',42],['2:50   wait to be sure',42],['3:10   sure.',48,'#b3362b'],['- V. Joseph, duty forecaster',28,'#56656c']])),
    sc('lamp','Lantern light',dk,[p('v',300),p('a',470),p('y',820),p('f',1010)],[prop('desk',W.desk(),650,704,800),prop('monitor',W.monitor({dead:true}),650,544,810),prop('lantern',W.lantern(),560,546,830)],night),
    sc('siren','Red warning',W.card([['RED WARNING',78,'#b3362b'],['FLOOD  ·  LOWER QUAY',44],['Expected by 4:00 a.m.',38],['Move uphill now.',48,'#b3362b'],['Issued 2:41 a.m. by A. Mensah, duty forecaster',26,'#56656c']]),[],[prop('horn',W.siren(),170,360,50,{scale:1.6}),prop('horn2',W.siren(),1110,360,50,{scale:1.6,flip:true})]),
    sc('onair','On air',W.booth({dark:true}),[p('a',480),p('y',830)],[prop('bdesk',W.boothDesk(),640,704,800),prop('mic',W.mic(),600,566,820),prop('lantern2',W.lantern(),760,570,830)],night),
    sc('gauge','At the quay steps',W.gauge(3.5,'3:58 a.m.')),
    sc('quayH','Last boat',W.quay({high:true}),[p('z',500)],[radio('z'),prop('wheel',W.wheel(),300,560,300)],night),
    sc('dawn','Morning',W.hill({morning:true}),[],[],day),
    sc('morning','The next page',W.room({morning:true}),[p('v',390),p('a',760)],[...deskP({mug:false}),
      prop('book',W.book(),86,-200,830,{ownerId:'v',end:at.write}),
      prop('book2',W.book(),565,500,830,{start:at.write}),
      prop('pen',W.pencil(),82,-214,831,{ownerId:'a',start:at.writing})],day),
    sc('live','Feed restored',W.screen({live:true}),[],[],day),
    sc('baro2','Again',W.barometer('988',-152),[],[],day),
    sc('black','Black',black(),[],[],night)
  ];
}
const talk=(a,b,extra={})=>({[a]:{gaze:b},[b]:{gaze:a},...extra});
const rad={handTarget:grip('radio','right',[0,32])};
const looks={
  duo:{a:{gaze:'f',emotion:'impatient'},f:{gaze:'a',emotion:'deadpan'}},
  mai:{m:{gaze:'camera',emotion:'neutral',...rad}},
  door:{v:{gaze:'a',emotion:'deadpan'},a:{gaze:'v',emotion:'suspicious'},f:{gaze:'v'}},
  closeA:{a:{gaze:'camera',emotion:'nervous'}},closeV:{v:{gaze:'camera',emotion:'neutral'}},
  all:{v:{gaze:'a'},a:{gaze:'f',emotion:'nervous'},y:{gaze:'a',emotion:'nervous'},f:{gaze:'a',emotion:'impatient'}},
  booth:{y:{gaze:'camera',emotion:'shy'}},
  av:{v:{gaze:'a',emotion:'deadpan'},a:{gaze:'v',emotion:'nervous'}},
  farid:{f:{gaze:'camera',emotion:'deadpan'}},
  quay:{z:{gaze:'camera',emotion:'deadpan',...rad}},
  lamp:{v:{gaze:'a'},a:{gaze:'v',emotion:'nervous'},y:{gaze:'a',emotion:'nervous'},f:{gaze:'a'}},
  onair:{a:{gaze:'camera',emotion:'confident'},y:{gaze:'a',emotion:'nervous'}},
  quayH:{z:{gaze:'camera',emotion:'warm',...rad}},
  morning:{v:{gaze:'a',emotion:'warm',handTarget:grip('book','right',[0,30])},a:{gaze:'v',emotion:'shy',handTarget:grip('pen','right',[0,30])}}
};

const make=()=>show.build({
  number:1,name:'Before High Water',brief:'With the forecast feed dead, a young forecaster must decide whether to wake the Lower Quay.',acts,scenes,looks,
  overlays:at=>[
    {type:'lower-third',start:at.ext+.4,duration:3.2,title:'Regional Weather Desk',detail:'Wrenmouth. 11:52 p.m.'},
    {type:'lower-third',start:at.mai1+.3,duration:2.8,title:"Cutler's Bridge",detail:'Twelve miles upriver'},
    {type:'lower-third',start:at.faridCut+.3,duration:3.2,title:'Systems, 22 years',detail:'Has put it in writing'},
    {type:'lower-third',start:at.quay+.2,duration:2.6,title:'Lower Quay ferry',detail:'12:50 a.m.'},
    {type:'lower-third',start:at.out+.2,duration:2.6,title:'Weather Desk',detail:'2:35 a.m.'},
    {type:'lower-third',start:at.dawn+.3,duration:3,title:'Wrenmouth',detail:'7:02 a.m.'}
  ],
  sound(at,{q,bed}){
    bed('rain_light',0,at.title,.55);bed('wind_breeze',0,at.hello,.6);bed('amb_studio_room',at.hello,at.title,.6);
    bed('music_suspense_pulse',0,at.hello,.7,'music',{fadeOut:.5});q('radio_squelch',at.mai1,{gain:.4});
    q('door_open_creak',at.door,{gain:.45});for(let i=0;i<3;i++)q('footstep_wood',at.door+.5+i*.6,{gain:.35});
    bed('music_suspense_pulse',at.door,at.died,.5,'music',{fadeOut:.2});q('thunder_roll',at.died+2,{gain:.35,duration:4});
    q('music_news_bed',at.title,{kind:'music',gain:.8,duration:4});
    bed('rain_light',at.title,at.quay,.55);bed('amb_office',at.title,at.booth,.45);bed('amb_studio_room',at.booth,at.quay,.6);
    bed('music_mystery_pizzicato',at.office,at.booth,.65,'music',{fadeOut:.2});q('light_switch',at.booth,{gain:.4});
    bed('music_warm_pad',at.look,at.mai2,.6,'music',{fadeOut:.3});q('paper_rustle',at.chart,{gain:.45});
    q('radio_squelch',at.mai2,{gain:.4});bed('music_suspense_pulse',at.mai2,at.faridCut,.55,'music',{fadeOut:.2});q('phone_dial_tone',at.gauges+1,{gain:.25});
    q('keyboard_typing',at.faridCut-2,{gain:.3});
    bed('rain_heavy',at.quay,at.dawn,.55);bed('wind_storm',at.quay,at.stay,.45);bed('amb_studio_room',at.stay,at.out,.5);q('radio_squelch',at.quay+3,{gain:.4});
    bed('music_warm_pad',at.dry,at.hill,.55,'music',{fadeOut:.3});bed('music_suspense_pulse',at.hill,at.ledger,.6,'music',{fadeOut:.3});
    q('phone_ring_office',at.hill-.8,{gain:.3,duration:1.4});q('paper_rustle',at.tide,{gain:.4});q('paper_rustle',at.ledger,{gain:.5});
    bed('music_warm_pad',at.ledger,at.out,.7,'music',{fadeOut:.3});
    q('thunder_roll',at.out,{gain:.5,duration:4});q('sub_drop',at.out+.2,{gain:.35});bed('wind_storm',at.out,at.wait,.5);
    q('radio_squelch',at.mai3,{gain:.45});q('radio_squelch',at.mai3+2.8,{gain:.45});
    bed('music_suspense_pulse',at.mai3,at.sound,.6,'music',{fadeOut:.2});
    q('klaxon_alarm',at.siren,{gain:.35,duration:2.4});bed('music_news_bed',at.siren,at.wait,.65,'music',{fadeOut:.4});
    q('truck_rev',at.boots+1,{gain:.25,duration:1.6});
    bed('music_suspense_pulse',at.wait,at.mai4,.4,'music',{fadeOut:.2});
    q('radio_squelch',at.mai4,{gain:.45});bed('water_slosh',at.gauge,at.relief,.5,'sfx');
    bed('music_warm_pad',at.mai4+2,at.black,.85,'music',{fadeOut:.5});q('music_romantic_swell',at.last,{kind:'music',gain:.55});
    bed('amb_outdoor_park',at.dawn,at.give,.6);bed('amb_studio_room',at.give,at.black,.6);
    q('paper_rustle',at.write,{gain:.4});q('music_suspense_stab',at.baro2+1,{kind:'music',gain:.35});
  }
});
export default make;
