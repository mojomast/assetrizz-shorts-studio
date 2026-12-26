// COLD NOSE, episode one: "Run Out of Manual". A surveyor goes missing looking for a hut
// that may not exist, and a new handler has to stop steering the dog.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {cam,prop,put,day,dusk,night,grip,shake} from '../kit.mjs';

const wide=cam(640,360,1,640,364,1.05);
// Hut blocking: Tess 250, Greta 470, Juniper 700, Amadou/Dawit 940.
const hT=cam(250,384,1.72),hG=cam(470,384,1.72),hR=cam(940,384,1.7),hTG=cam(360,384,1.6),hDog=cam(640,420,1.5);
// Trail blocking: Tess 420, Juniper 760.
const sT=cam(500,395,1.5),sTD=cam(590,400,1.4),sW=cam(640,360,1,610,370,1.1);
const rG=cam(640,384,1.7),rS=cam(640,384,1.72);
const DOG=cam(640,360,1,640,350,1.1);

const cold=[
  ['ext',null,3.4,'',cam(640,360,1,640,372,1.18),{label:'ext'}],
  ['hut','g',3,'Tess, this is Juniper. Your partner.',wide,{label:'meet'}],
  ['hut','t',3,"I've read the search manual. Twice.",hT],
  ['hut','g',2.8,'She ate it once. So you are about even.',hG],
  ['hut','d',3.6,'My 1911 map shows a hut above the col.',hR,{label:'map'}],
  ['oldmap',null,3.6,'',cam(640,360,1,640,340,1.14),{label:'oldmap'}],
  ['hut','g',3,'No survey since has shown that hut, Dawit.',hG],
  ['hut','d',3,"Then I'll be back by three to say so.",hR],
  ['station','s',4,'Larch Col. Snow at two. Whiteout at three.',rS,{label:'sefa'}],
  ['station','s',2.4,"Don't be interesting.",cam(640,382,1.8)],
  ['late',null,2.6,'',wide,{label:'late'}],
  ['late','g',2.8,"It's ten to four. He isn't back.",hG],
  ['late','g',3,'My knee says no. So it is you.',hTG],
  ['late','t',3,"I've only ever searched a car park.",hT],
  ['bark',null,2.4,'',DOG,{label:'bark'}],
  ['late','g',2.4,'She has searched everything.',hG],
  ['title',null,4.2,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['trail',null,3.4,'',sW,{label:'trail'}],
  ['trail','t',3.4,'Grid search. North side first, in strips.',sT],
  ['radioG','g',2.4,'Where does the dog want to go?',rG,{label:'where'}],
  ['trail','t',3,'He wants to go left. Downhill.',sTD],
  ['radioG','g',1.6,'She.',rG],
  ['trail','t',2.6,'She. But Dawit went up.',sT],
  ['radioG','g',3.4,'Listen. The dog is never lost.',rG,{label:'never'}],
  ['radioG','g',3,'You are lost near the dog.',cam(640,384,1.8)],
  ['find1',null,2.6,'',sW,{label:'dash'}],
  ['find1','t',2.8,"She's got something! She's digging!",sT],
  ['sandIns',null,3,'',cam(640,360,1,640,350,1.14),{label:'sand'}],
  ['find1','t',2.6,'It is a cheese sandwich.',sT,{label:'cheese'}],
  ['amaCut','a',3.6,'I hide one sandwich on that hill.',cam(640,360,1,640,360,1.06),{label:'amaCut'}],
  ['amaCut','a',3,'For morale. Hers.',cam(640,362,1.1)],
  ['amaCut',null,2,'',cam(640,362,1.14)],
  ['find1','t',3,"Great. I've got a sandwich dog.",sT,{label:'sdog'}],
  ['station','s',3.6,'You have about twenty minutes of horizon.',rS,{label:'horizon'}],
  ['station','s',2.6,'After that, it is all one colour.',cam(640,382,1.8)],
  ['ridgeUp',null,3,'',sW,{label:'up'}],
  ['ridgeUp','t',3.4,"We're going up. The map says ridge.",sT,{perf:{t:'point'}}],
  ['pull',null,2.8,'',cam(640,400,1.3),{label:'pull'}],
  ['ridgeUp','t',2.4,'Juniper. Heel.',sT],
  ['ridgeUp','t',2.6,'Heel, please?',sT]
];
const act2=[
  ['white',null,3.4,'',sW,{label:'white'}],
  ['white','t',3,"I can't see my own boots.",sT],
  ['white','t',3,'Fifty metres that way. Come on.',sTD],
  ['sits',null,3,'',DOG,{label:'sits'}],
  ['white','t',2,'Up.',sT],
  ['white','t',2.6,'Juniper. Up. Please.',sTD],
  ['edge',null,2.4,'',cam(640,370,1,660,390,1.14),{label:'edge'}],
  ['crack',null,3,'',shake(660,390,1.14,7),{label:'crack'}],
  ['edge','t',3.4,'...The map says there is ground there.',cam(430,384,1.6)],
  ['radioG','g',2,'Is she sitting?',rG,{label:'sitting'}],
  ['edge','t',1.6,'Yes.',cam(430,384,1.72)],
  ['radioG','g',2.2,'Then so are you.',cam(640,384,1.8)],
  ['rest',null,3.6,'',cam(640,400,1.2,610,410,1.4),{label:'rest'}],
  ['rest','t',3.6,"I don't know how to do this.",cam(500,450,1.55),{label:'dunno'}],
  ['rest','t',3.6,"I've just been doing the manual at her.",cam(500,450,1.55,520,450,1.7)],
  ['radioG','g',2.6,'Everybody does. I did it for a year.',rG],
  ['rest','t',2.4,'What happens after a year?',cam(500,450,1.6)],
  ['radioG','g',2.6,'You run out of manual.',cam(640,384,1.8),{label:'runout'}],
  ['gCut','g',3.6,'My first dog found me four times.',cam(640,360,1,640,360,1.06),{label:'gCut'}],
  ['gCut','g',3,'I was looking for other people.',cam(640,362,1.1)],
  ['gCut',null,2,'',cam(640,362,1.14)],
  ['unclip',null,3.4,'',sTD,{label:'unclip'}],
  ['unclip','t',2.6,'Okay. Your map.',sT,{label:'yourmap'}],
  ['unclip','t',2,'Find.',cam(420,384,1.8),{label:'find'}],
  ['run',null,3.6,'',cam(640,380,1.15),{label:'run'}],
  ['chase','t',3,'Wait! Wait for the slow one!',sT],
  ['gloveIns',null,3,'',cam(640,360,1,640,350,1.14),{label:'glove'}],
  ['chase','t',2.4,"That's his glove.",sT],
  ['passby',null,3.2,'',cam(640,380,1.15),{label:'passby'}],
  ['radioA','a',3,'She walked past a sandwich?',rG,{label:'past'}],
  ['radioG','g',2.4,'This is serious.',rG]
];
const act3=[
  ['dogBark',null,2.8,'',DOG,{label:'alert'}],
  ['hole','d',3,'Oh. A dog. That is not on the map either.',cam(640,360,1.02),{label:'hole'}],
  ['holeTop','t',2.6,'Dawit! Are you hurt?',cam(520,390,1.45)],
  ['hole','d',3.6,'My ankle. My pride. The pencil is fine.',cam(580,360,1.12)],
  ['holeTop','t',3,"Don't move. We're coming to you.",cam(520,390,1.45)],
  ['dig',null,3.4,'',cam(640,380,1.15,660,390,1.25),{label:'dig'}],
  ['dig','t',2.8,'Good girl. Good girl. Keep going.',sT],
  ['holeTop','t',3.4,'Found him. North side, under a snow bridge.',cam(520,390,1.45),{label:'found'}],
  ['holeTop','t',2.4,'Juniper found him.',cam(520,390,1.55)],
  ['station','s',3.4,'Clear sky in nine minutes. Use it.',rS,{label:'clear'}],
  ['sled',null,3.4,'',sW,{label:'sled'}],
  ['sled','a',3,'Splint, blanket, soup. In that order.',cam(960,384,1.65)],
  ['sled','a',2.8,'Did she eat my sandwich?',cam(960,384,1.7)],
  ['sled','t',1.8,'No.',cam(330,384,1.75)],
  ['sled','a',3,"Then you eat it. You've earned it.",cam(960,384,1.65),{label:'earned',perf:{a:'present'}}],
  ['soup',null,3.2,'',wide,{label:'soup'}],
  ['soup','d',3.4,'I have added something to the map.',hR],
  ['newmap',null,3.6,'',cam(640,360,1,640,340,1.14),{label:'newmap'}],
  ['soup','t',2.4,"You used ink.",hT],
  ['soup','d',3,'Some things should stay found.',hR],
  ['soup','d',3.6,'And the old hut. I saw it, before I fell.',cam(940,384,1.7,940,382,1.8),{label:'saw'}],
  ['soup','d',2.4,'It had a light on.',cam(940,384,1.8),{label:'light'}],
  ['soup','g',3.4,'Nobody has lit a lamp up there since 1961.',cam(470,384,1.75,470,382,1.8),{label:'1961'}]
];
const tag=[
  ['asleep',null,4,'',cam(640,370,1,660,400,1.2),{label:'asleep'}],
  ['wake',null,3,'',DOG,{label:'wake'}],
  ['window',null,3,'',cam(470,384,1.5,480,384,1.65),{label:'window'}],
  ['far',null,5,'',cam(640,340,1.1,640,322,1.8),{label:'far'}],
  ['boots',null,3.2,'',cam(440,390,1.4),{label:'boots'}],
  ['boots','t',2.8,'No lead. Show me.',cam(330,384,1.7),{label:'show'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,55],[act1,69],[act2,83],[act3,68],[tag,25]];

function scenes(at){
  const snowy={...day};
  const jd=(pose,x,y=640,o={})=>prop('dog',W.dog(pose),x,y,o.z??520,{scale:.95,...o});
  const crate=()=>prop('crate',W.crate(),700,704,505);
  const mapT=prop('mapT',W.mapSheet(),84,-190,830,{ownerId:'t'});
  const radioT=(o={})=>prop('radioT',W.radio(),-84,-200,830,{ownerId:'t',...o});
  const leadT=(o={})=>prop('lead',W.lead(),-84,-190,831,{ownerId:'t',...o});
  const insert=(id,name,art,props=[],o=dusk)=>({id,name,...o,backdrop:art,placements:[],props});
  const solo=(id,name,who,art,props=[],o=dusk)=>({id,name,...o,backdrop:art,placements:[put(who,640,700,1.04,{z:500})],props});
  const trailScene=(id,name,art,props,o={})=>({id,name,...snowy,backdrop:art,placements:[put('t',420,696,1.04,{z:500,...o})],props});
  const hutCast=[put('t',250,700,1.04,{z:501}),put('g',470,704,1.02,{z:502})];
  return [
    insert('ext','Larch Col',W.exterior(),[],day),
    {id:'hut',name:'The hut',...day,backdrop:W.hut(),placements:[...hutCast,put('d',940,700,1.04,{z:503})],props:[jd('sit',705,582),crate(),prop('mapD',W.mapSheet(),-84,-190,830,{ownerId:'d'})]},
    insert('oldmap','The 1911 sheet',W.card([['SHEET 9.  LARCH COL.  1911',34,'#7a3b32'],['North face. Snow bridge.',34],['^  HUT  ^',72],['(not on any later survey)',30,'#8a7458']])),
    solo('station','Valley weather','s',W.station()),
    {id:'late',name:'Ten to four',...dusk,backdrop:W.hut({late:true}),placements:hutCast,props:[jd('sit',705,582),crate()]},
    insert('bark','Juniper says yes',W.hut({late:true}),[prop('dog',W.dog('alert'),640,540,500,{scale:1.9})]),
    insert('title','Title card',W.title('Episode one: Run out of manual'),[],day),
    trailScene('trail','The climb',W.slope(),[jd('stand',765,596,{scale:.88}),mapT,leadT()],{path:[{at:at.trail,x:250,y:696},{at:at.trail+3,x:420,y:696}]}),
    solo('radioG','At the radio','g',W.hut({late:true}),[prop('radioG',W.radio(),84,-250,830,{ownerId:'g'})]),
    trailScene('find1','A find',W.slope(),[
      prop('dog',W.dog('run'),760,596,520,{scale:.88,end:at.dash+2,path:[{at:at.dash,x:560,y:590},{at:at.dash+1.9,x:800,y:600}]}),
      prop('dogDig',W.dog('dig'),800,600,520,{scale:.88,start:at.dash+2,end:at.cheese}),
      prop('dogSit',W.dog('sit'),800,600,520,{scale:.88,start:at.cheese}),
      prop('sand',W.sandwich(),84,-245,830,{ownerId:'t',start:at.cheese,scale:1.2}),radioT({end:at.cheese})]),
    insert('sandIns','The find',W.slope(),[prop('hump',W.snowMound(),640,520,400,{scale:1.2}),prop('sandBig',W.sandwich(),640,350,500,{scale:4.6})],day),
    {id:'amaCut',name:'Amadou, to camera',...dusk,backdrop:W.hut(),placements:[put('a',640,850,1.5,{z:500})],props:[prop('sandA',W.sandwich(),84,-245,830,{ownerId:'a',scale:1.2})]},
    trailScene('ridgeUp','Up the ridge',W.slope(),[jd('stand',765,596,{scale:.88}),mapT,leadT()]),
    {id:'pull',name:'Pulling',...day,backdrop:W.slope(),placements:[put('t',520,690,1.04,{z:500,path:[{at:at.pull,x:520,y:690},{at:at.pull+2.8,x:650,y:690}]})],props:[
      prop('dogL',W.dog('stand'),300,650,520,{scale:.95,flip:true,path:[{at:at.pull,x:330,y:650},{at:at.pull+2.8,x:250,y:650}]}),leadT()]},
    trailScene('white','Whiteout',W.slope({grey:true}),[jd('stand',765,596,{scale:.88,end:at.sits}),prop('dogW',W.dog('sit'),765,596,520,{scale:.88,start:at.sits}),mapT,leadT(),radioT({ownerId:'t',end:at.white})]),
    insert('sits','She sits',W.slope({grey:true}),[prop('dog',W.dog('sit'),640,545,500,{scale:1.9})],day),
    {id:'edge',name:'The edge',...day,backdrop:W.cornice(),placements:[put('t',430,690,1.04,{z:500})],props:[jd('sit',220,600,{scale:.88}),radioT()]},
    insert('crack','The lip goes',W.cornice({broken:true}),[prop('chunk',W.snowMound(),790,520,300,{scale:.5,path:[{at:at.crack,x:790,y:520},{at:at.crack+1.8,x:900,y:704}]})],day),
    {id:'rest',name:'Sitting it out',...day,backdrop:W.slope({grey:true}),placements:[put('t',500,800,1.04,{z:500})],props:[
      prop('mound',W.snowMound(),480,704,700,{scale:1.3}),jd('sit',720,650,{z:710,flip:true}),prop('radioR',W.radio(),-70,-250,830,{ownerId:'t'})]},
    {id:'gCut',name:'Greta, to camera',...dusk,backdrop:W.hut(),placements:[put('g',640,850,1.5,{z:500})],props:[]},
    trailScene('unclip','Off the lead',W.slope({grey:true}),[jd('sit',765,596,{scale:.88,end:at.find+1}),prop('dogGo',W.dog('run'),765,596,520,{scale:.88,start:at.find+1,path:[{at:at.find+1,x:765,y:596},{at:at.find+2,x:1150,y:570}]}),leadT()]),
    insert('run','Running',W.slope({grey:true}),[prop('dog',W.dog('run'),200,590,500,{scale:1.5,path:[{at:at.run,x:220,y:590},{at:at.run+3.6,x:1060,y:570}]})],day),
    trailScene('chase','After her',W.slope({grey:true}),[prop('dog',W.dog('stand'),900,620,520,{scale:.7,path:[{at:at.run+3.6,x:860,y:620},{at:at.passby,x:1000,y:610}]}),prop('gl',W.glove(),84,-190,830,{ownerId:'t',start:at.glove+2.8})],{path:[{at:at.run+3.6,x:250,y:696},{at:at.run+6,x:420,y:696}]}),
    insert('gloveIns','A glove',W.slope({grey:true}),[prop('hump',W.snowMound(),640,520,400,{scale:1.2}),prop('gloveBig',W.glove(),640,350,500,{scale:3.8,rotation:-18})],day),
    insert('passby','Past the sandwich',W.slope({grey:true}),[prop('sandOn',W.sandwich(),640,540,400,{scale:2}),prop('dog',W.dog('run'),160,590,500,{scale:1.35,path:[{at:at.passby,x:180,y:560},{at:at.passby+3.2,x:1120,y:560}]})],day),
    solo('radioA','Amadou at the radio','a',W.hut({late:true}),[prop('radioA',W.radio(),84,-250,830,{ownerId:'a'})]),
    insert('dogBark','She has him',W.slope(),[prop('dog',W.dog('alert'),640,545,500,{scale:1.9})],day),
    {id:'hole',name:'Under the bridge',...day,backdrop:W.hollow(),placements:[put('d',650,765,1,{z:400})],props:[
      prop('dogTop',W.dog('stand'),330,266,500,{scale:.75}),prop('drift',W.snowMound(),650,704,600,{scale:1})]},
    {id:'holeTop',name:'At the lip',...day,backdrop:W.slope(),placements:[put('t',360,694,1.04,{z:500})],props:[jd('dig',765,600,{scale:.9}),radioT()]},
    {id:'dig',name:'Digging',...day,backdrop:W.slope(),placements:[put('t',420,696,1.04,{z:500})],props:[jd('dig',765,600,{scale:.9}),prop('mound',W.snowMound(),900,690,540,{scale:.8})]},
    {id:'sled',name:'Help arrives',...day,backdrop:W.slope(),placements:[put('t',330,696,1.04,{z:500}),put('d',650,760,.95,{z:400}),put('a',960,700,1.04,{z:502})],props:[
      prop('mound',W.snowMound(),650,704,450,{scale:.9}),prop('sandA',W.sandwich(),-92,-255,830,{ownerId:'a',end:at.earned+1}),prop('sandT',W.sandwich(),84,-245,830,{ownerId:'t',start:at.earned+1}),
      prop('dog',W.dog('sit'),495,625,520,{scale:.75,flip:true})]},
    {id:'soup',name:'Soup',...dusk,backdrop:W.hut(),placements:[...hutCast,put('d',940,700,1.04,{z:503})],props:[jd('sleep',700,650),
      prop('soupT',W.soup(),84,-195,830,{ownerId:'t'}),prop('soupD',W.soup(),-84,-195,830,{ownerId:'d'}),prop('penc',W.pencil(),84,-200,830,{ownerId:'d',end:at.saw})]},
    insert('newmap','Added in ink',W.card([['SHEET 9.  LARCH COL.',34,'#7a3b32'],['North face. Snow bridge.',34],["JUNIPER'S HOLLOW",66,'#1f4f8a'],['found her way, first try',30,'#1f4f8a']])),
    {id:'asleep',name:'Late',...night,backdrop:W.hut({late:true}),placements:[],props:[prop('dog',W.dog('sleep'),700,560,500,{scale:1.5})]},
    insert('wake','Ears up',W.hut({late:true}),[prop('dogFace',W.dogHead(),590,290,500,{})],night),
    {id:'window',name:'At the window',...night,backdrop:W.hut({late:true}),placements:[put('g',470,704,1.04,{z:500})],props:[jd('stand',720,650,{flip:true})]},
    insert('far','The old hut',W.ridge(),[prop('lamp1',W.lantern(),640,308,500,{start:at.far+1.2,end:at.far+2}),prop('lamp2',W.lantern(),640,308,500,{start:at.far+2.6,end:at.far+3.4}),prop('lamp3',W.lantern(),640,308,500,{start:at.far+4})],night),
    {id:'boots',name:'Going out',...night,backdrop:W.hut({late:true}),placements:[put('t',330,700,1.04,{z:501})],props:[jd('stand',620,650,{flip:true}),
      leadT({ownerId:'t',end:at.show}),prop('lantT',W.radio(),84,-200,830,{ownerId:'t'}),prop('hung',W.lead(),960,180,200,{start:at.show,scale:1.4})]},
    insert('black','Cut to black',W.black(),[],night)
  ];
}
const holdL=id=>({handTarget:grip(id,'left',[0,0])}),holdR=id=>({handTarget:grip(id,'right',[0,0])});
const looks={
  hut:{t:{gaze:'g'},g:{gaze:'t'},d:{gaze:'g',...holdL('mapD')}},
  late:{t:{gaze:'g',emotion:'nervous'},g:{gaze:'t',emotion:'neutral'}},
  station:{s:{gaze:'camera'}},
  trail:{t:{gaze:'dog',emotion:'confident',...holdR('mapT')}},
  radioG:{g:{gaze:'none',...holdR('radioG')}},
  find1:{t:{gaze:'dog',emotion:'excited',...holdL('radioT')}},
  amaCut:{a:{gaze:'camera',...holdR('sandA')}},
  ridgeUp:{t:{gaze:'dog',emotion:'impatient',...holdL('lead')}},
  pull:{t:{gaze:'dogL',emotion:'angry',...holdL('lead')}},
  white:{t:{gaze:'dog',emotion:'nervous',...holdR('mapT')}},
  edge:{t:{gaze:'none',emotion:'nervous',...holdL('radioT')}},
  rest:{t:{gaze:'dog',emotion:'shy',...holdL('radioR')}},
  gCut:{g:{gaze:'camera',emotion:'warm'}},
  unclip:{t:{gaze:'dog',emotion:'warm',...holdL('lead')}},
  chase:{t:{gaze:'dog',emotion:'excited'}},
  radioA:{a:{gaze:'none',emotion:'suspicious',...holdR('radioA')}},
  hole:{d:{gaze:'dogTop',emotion:'warm'}},
  holeTop:{t:{gaze:'dog',emotion:'excited',...holdL('radioT')}},
  dig:{t:{gaze:'dog',emotion:'warm'}},
  sled:{t:{gaze:'a',emotion:'warm'},a:{gaze:'t',emotion:'warm',...holdL('sandA')},d:{gaze:'a',emotion:'exhausted'}},
  soup:{t:{gaze:'d',emotion:'warm',...holdR('soupT')},g:{gaze:'d',emotion:'warm'},d:{gaze:'t',emotion:'warm',...holdL('soupD')}},
  window:{g:{gaze:'camera',emotion:'suspicious'}},
  boots:{t:{gaze:'dog',emotion:'confident'}}
};

const make=()=>show.build({
  number:1,name:'Run Out of Manual',brief:'A new handler has to find a lost surveyor in a whiteout by letting the dog lead.',acts,scenes,looks,
  stance:{rest:{t:'sit-perch'}},
  overlays:at=>[
    {type:'lower-third',start:at.ext+.3,duration:2.8,title:'Larch Col Rescue Hut',detail:'2,600 metres. One dog.'},
    {type:'lower-third',start:at.sefa+.3,duration:3,title:'Valley weather station',detail:'Has never once said "lovely"'},
    {type:'lower-third',start:at.amaCut+.3,duration:3,title:'Hut medic',detail:'Sandwiches hidden: one'},
    {type:'lower-third',start:at.gCut+.3,duration:3,title:'Warden, 50 winters',detail:'Dogs trained by: eleven'}
  ],
  sound(at,{q,bed}){
    bed('wind_breeze',0,at.meet,.7);bed('music_warm_pad',0,at.map,.75,'music',{fadeOut:.5});
    bed('amb_studio_room',at.meet,at.title,.7);bed('music_mystery_pizzicato',at.map,at.sefa,.7,'music',{fadeOut:.2});
    q('paper_rustle',at.oldmap,{gain:.4});q('radio_squelch',at.sefa,{gain:.4});bed('music_suspense_pulse',at.late,at.title,.55,'music',{fadeOut:.2});
    q('impact_thud',at.bark+.2,{gain:.3});q('music_fanfare_short',at.title+.2,{kind:'music',gain:.7});
    bed('wind_breeze',at.title,at.amaCut,.7);bed('music_news_bed',at.trail,at.where,.45,'music',{fadeOut:.3});
    bed('music_mystery_pizzicato',at.where,at.sand,.6,'music',{fadeOut:.1});q('radio_squelch',at.where,{gain:.35});
    for(let i=0;i<5;i++)q('footstep_gravel',at.trail+.2+i*.55,{gain:.35});q('whoosh_fast',at.dash+.1,{gain:.35});
    q('music_sad_trombone',at.cheese+2,{kind:'music',gain:.35});
    bed('amb_studio_room',at.amaCut,at.sdog,.7);bed('wind_breeze',at.sdog,at.white,.75);q('radio_squelch',at.horizon,{gain:.35});
    bed('music_suspense_pulse',at.horizon,at.white,.55,'music',{fadeOut:.4});
    bed('wind_storm',at.white,at.sitting,.55);bed('wind_breeze',at.sitting,at.alert,.7);
    q('riser_short',at.edge+.6,{gain:.35});q('impact_crash',at.crack,{gain:.4});q('sub_drop',at.crack+.2,{gain:.3});q('radio_squelch',at.sitting,{gain:.35});
    bed('music_warm_pad',at.rest,at.unclip,.75,'music',{fadeOut:.4});
    q('clipboard_clack',at.unclip+1.6,{gain:.4});q('riser_long',at.yourmap,{gain:.3,duration:3});
    bed('music_rock_1994_theme',at.run,at.glove,.55,'music',{fadeOut:.2});q('whoosh_fast',at.run,{gain:.35});
    bed('music_suspense_pulse',at.glove,at.alert,.55,'music',{fadeOut:.1});q('whoosh_fast',at.passby+1,{gain:.35});
    q('music_fanfare_short',at.alert+.3,{kind:'music',gain:.55});
    bed('wind_breeze',at.alert,at.soup,.65);bed('music_warm_pad',at.hole,at.dig,.65,'music',{fadeOut:.3});
    bed('music_news_bed',at.dig,at.clear,.5,'music',{fadeOut:.2});q('fabric_rustle',at.dig+.3,{gain:.4});q('radio_squelch',at.found,{gain:.35});
    q('radio_squelch',at.clear,{gain:.35});bed('music_romantic_swell',at.sled,at.sled+5,.6,'music');bed('music_warm_pad',at.sled+5,at.soup,.65,'music',{fadeOut:.3});
    bed('amb_studio_room',at.soup,at.far,.7);bed('music_warm_pad',at.soup,at.saw,.7,'music',{fadeOut:.4});q('plate_clink',at.soup+.8,{gain:.35});q('paper_rustle',at.newmap,{gain:.4});
    bed('music_suspense_pulse',at.saw,at.asleep,.5,'music',{fadeOut:.3});q('music_suspense_stab',at['1961']+2.6,{kind:'music',gain:.35});
    bed('music_warm_pad',at.asleep,at.wake,.55,'music',{fadeOut:.2});bed('wind_breeze',at.far,at.boots,.8);
    bed('music_mystery_pizzicato',at.window,at.black,.75,'music',{fadeOut:.4});q('sonar_ping',at.far+1.2,{gain:.25,duration:1.2});
    bed('amb_studio_room',at.boots,at.black,.6);q('door_open_creak',at.show+1.6,{gain:.4});q('impact_thud',at.black,{gain:.35});bed('wind_breeze',at.black,at.blackEnd,.6);
  }
});
export default make;
