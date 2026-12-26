// SUB-STANDARD, episode two: "Boiled Ham". Picks up with the bay still flooded,
// the whole crew off duty, five contacts on the sonar and one wish left.
import * as A from './substandard-art.mjs';
import * as B from './substandard-art2.mjs';
import {assemble,cam,mixer,pinPaths,prop,put,timing} from './substandard-kit.mjs';

const shake=(x,y,z,n=5)=>({easing:'linear',keyframes:Array.from({length:12},(_,i)=>({at:round3(i/11),x:x+(i<11?(i%2?n:-n)*(1-i/11):0),y:y+(i<11?(i%3-1)*n*(1-i/11):0),zoom:z}))});
const round3=n=>Math.round(n*1000)/1000;

const cold=[
  ['office','m',2.2,"So. We've been promoted.",cam(700,400,1.12,690,398,1.2),{label:'open'}],
  ['office','k',3.4,'Assistant Poolside Managers. BOTH of us. We get a whistle.',cam(660,385,1.8)],
  ['office','m',1.8,'We share the whistle.',cam(500,385,1.8)],
  ['office','t',3.8,'Congratulations. At my office, this honour takes thirty years.',cam(890,410,1.75,890,406,1.85),{perf:{t:'sit-bow'}}],
  ['office','m',2.6,'And crew morale has never been higher.',cam(560,390,1.5),{perf:{m:'present'}}],
  ['pool',null,1.8,'',cam(640,360,1,640,364,1.08),{label:'pool'}],
  ['pool','o1',1.8,'...Marco.',cam(300,430,1.7),{label:'marco'}],
  ['pool','to',1.6,'No.',cam(800,430,1.75)],
  ['office','k',2.8,"And tonight the Captain's making us supper. Boiled ham!",cam(660,385,1.75),{perf:{k:'celebrate'}}],
  ['office','m',1.8,'Boiled in WHAT, though?',cam(560,390,1.55)],
  ['office','t',4.4,'One reminder. Your final wish expires tonight, at midnight. It does not roll over.',cam(890,410,1.75),{perf:{t:'sit-watch'}}],
  ['office','m',2.8,'Relax. What could possibly come up between now and midnight?',cam(500,385,1.8),{perf:{m:'shrug'}}],
  ['office',null,2.2,'',cam(700,385,1.25,700,380,1.35),{label:'ping',dir:{m:{gaze:'lamp'},k:{gaze:'lamp'},t:{gaze:'lamp'}}}],
  ['office','k',2.2,"That's been going since yesterday.",cam(660,385,1.75)],
  ['office','m',3,'Smoke detector. I took care of it. I pulled the battery.',cam(500,385,1.75),{label:'pull'}],
  ['batteryIn',null,2.6,'',cam(640,360,1,640,360,1.16),{label:'battery'}],
  ['office','t',2.6,'In my office also, we do not remove that one.',cam(890,410,1.9)],
  ['office','m',2.6,"Anyway. We're late for supper.",cam(500,380,1.8,500,374,2.2),{dir:{m:{gaze:'camera',amplitude:.4}}}],
  ['title',null,4.2,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['quarters',null,3.2,'',cam(640,360,1,640,364,1.1),{label:'quarters'}],
  ['quarters','cap',3.2,"My boys! Sit, sit! I've been boiling since noon.",cam(560,380,1.35),{perf:{cap:'present'}}],
  ['quarters','chief',3.8,'Since noon YESTERDAY, sir. We could smell it through the bulkhead.',cam(960,380,1.7)],
  ['quarters','cap',2.6,'And you two came as well! Wonderful!',cam(640,380,1.75)],
  ['quarters','to',1.8,'It was an order, sir.',cam(1040,380,1.8)],
  ['hamIn',null,2.4,'',cam(640,360,1,640,372,1.18),{label:'ham'}],
  ['quarters','t',4.4,'Ah. The ceremonial grey meat. In the West, this is a formal apology?',cam(230,380,1.75),{dir:{t:{gaze:'roast'}}}],
  ['quarters','k',1.8,"No, no. It's a party.",cam(400,380,1.7),{dir:{k:{gaze:'t'}}}],
  ['quarters','to',2,'Who is he talking to?',cam(1040,380,1.8),{dir:{to:{gaze:'chief'}}}],
  ['quarters','cap',2.2,"Everyone! He's a people person!",cam(640,380,1.75)],
  ['cutaway','to',4.8,'I have served on nine submarines. This is the first one with a lifeguard.',cam(760,380,1.05,800,372,1.4),{label:'cutaway'}],
  ['cutaway',null,1.4,'',cam(800,362,1.6)],
  ['quarters','cap',5,'A toast! To Matthew and Kyle, who turned a catastrophic hull breach into a lifestyle.',cam(600,380,1.35,560,380,1.5),{perf:{cap:'celebrate'}}],
  ['quarters',null,1.8,'',shake(640,362,1.12,12),{label:'thud',perf:{m:'surprised',k:'surprised',chief:'surprised'}}],
  ['quarters','chief',1.4,'What was that?',cam(960,380,1.75)],
  ['quarters','cap',1.6,'More guests!',cam(640,380,1.8)],
  ['quarters','to',1.8,'Who is on sonar?',cam(1040,380,1.8),{dir:{to:{gaze:'chief'}}}],
  ['quarters','chief',2.8,"Nobody is on sonar. It's mandatory swim time.",cam(980,380,1.55)],
  ['quarters','to',2.6,'Then who would hear the PING?',cam(1040,380,1.8)],
  ['quarters',null,2.4,'',cam(400,380,1.7,400,376,1.8),{label:'hide',dir:{m:{gaze:'k'},k:{gaze:'m'}}}],
  ['quarters','k',1.3,'What ping?',cam(400,380,1.7),{dir:{k:{gaze:'to'}}}],
  ['quarters','m',1.5,"There's no ping.",cam(330,380,1.75),{dir:{m:{gaze:'to'}}}],
  ['quarters','to',3,'EXACTLY. There should ALWAYS be a ping.',cam(1040,380,1.8,1040,370,1.8)],
  ['quarters','cap',3,"Boys! You're good with your hands. Pop down and have a look!",cam(560,380,1.4)],
  ['quarters','chief',1.5,'Sir. No.',cam(960,380,1.8)],
  ['quarters','cap',1.8,'Take some ham!',cam(640,380,1.75)]
];
const act2=[
  ['dead',null,2.8,'',cam(640,360,1,640,362,1.1),{label:'dead'}],
  ['dead','k',1.6,'Looks fine to me.',cam(860,372,1.6)],
  ['dead','m',1.6,"It's OFF, Kyle.",cam(360,372,1.7)],
  ['slotIn',null,2.2,'',cam(640,360,1.05,640,360,1),{label:'slot'}],
  ['scopeA',null,2.6,'',cam(640,360,1,640,356,1.1),{label:'blips'}],
  ['room','k',1.8,'Ooh. Five dots.',cam(860,372,1.6),{label:'room'}],
  ['room','m',2,'Is that good? Are we winning?',cam(500,372,1.4)],
  ['room','t',4.2,'In my experience, when the dots come closer, it is a meeting.',cam(1080,372,1.7)],
  ['quartersRadio','to',2,'What do you see?',cam(1040,380,1.8),{label:'call'}],
  ['room','k',3.2,"Five big ones. Really moving. They've got... feet.",cam(860,372,1.65),{perf:{k:'think'}}],
  ['quartersRadio','to',1.4,'...Feet?',cam(1040,376,1.8)],
  ['periscope',null,3,'',cam(640,360,1),{label:'foot'}],
  ['room','m',2.6,"Good news. They're not submarines.",cam(360,372,1.7)],
  ['ocean',null,4.6,'',cam(640,360,1.1,640,360,1),{label:'reveal'}],
  ['room','k',2.2,'Are those OUR geese?',cam(860,372,1.7)],
  ['room','t',3.4,'I cannot comment. But I observe that they are unlabelled.',cam(1080,372,1.75)],
  ['room','m',2,'YOU asked for the geese!',cam(620,372,1.3),{perf:{m:'argue'},dir:{m:{gaze:'k'}}}],
  ['room','k',2.2,'YOU asked for the mayonnaise!',cam(620,372,1.35),{perf:{k:'argue'},dir:{k:{gaze:'m'}}}],
  ['room','t',2.6,'It was a joint application.',cam(1080,372,1.8)],
  ['room',null,1.3,'',cam(620,372,1.35),{dir:{m:{gaze:'camera',emotion:'shy'},k:{gaze:'camera',emotion:'shy'}}}],
  ['room','k',2,"They weren't that BIG, though!",cam(860,372,1.7)],
  ['room','t',3.6,'They have been living beside a nuclear reactor. It has been good for them.',cam(1080,372,1.75)],
  ['room',null,1.4,'',shake(640,362,1.12,14),{label:'bump',perf:{m:'surprised',k:'surprised'}}],
  ['room','m',2,'The wish! Use the wish!',cam(620,372,1.35),{perf:{m:'argue',k:'nervous'}}],
  ['room','t',3.4,'Of course. You have four minutes. Please complete Form 3-B.',cam(1080,372,1.75),{label:'offer'}],
  ['formIn',null,2.6,'',cam(640,340,1,640,380,1.2),{label:'form'}],
  ['room','k',2.2,"It needs a supervisor's signature!",cam(860,372,1.7)],
  ['room','m',3,"We don't HAVE a supervisor! We're ASSISTANT Poolside Managers!",cam(620,372,1.35),{perf:{m:'argue',k:'argue'}}]
];
const act3=[
  ['tubeKnock',null,1.4,'',shake(640,360,1.1,12),{label:'knock'}],
  ['burst',null,2,'',cam(640,360,1.08,640,360,1),{label:'burst'}],
  ['bay','o1',1.8,'Tube three. Not secure.',cam(150,390,1.7),{label:'bay'}],
  ['bay','cap',2.4,"Nobody move. She's MAGNIFICENT.",cam(900,380,1.5)],
  ['bay','chief',1.8,'Permission to fire, sir.',cam(1080,380,1.75)],
  ['bay','to',2.2,'Permission to fire EVERYONE, sir.',cam(1130,380,1.75)],
  ['bay','m',1.8,'Wish them away!',cam(500,385,1.6),{perf:{m:'argue'}}],
  ['bay','k',1.8,'Wish them SMALL!',cam(500,385,1.6),{perf:{k:'argue'}}],
  ['bay','m',2,'Small geese are WORSE, Kyle!',cam(500,385,1.65),{perf:{m:'argue',k:'argue'}}],
  ['bay','t',1.8,'Ten seconds.',cam(330,370,1.7)],
  ['bay','k',4.2,'I just wish everybody would CALM DOWN and have some HAM!',cam(560,385,1.5,560,378,1.75),{label:'wish',perf:{k:'celebrate'}}],
  ['stampIn',null,1.8,'',cam(640,360,1.12,640,360,1),{label:'stamp'}],
  ['calm',null,3.4,'',cam(640,360,1,640,364,1.08),{label:'calm'}],
  ['calm','to',2.2,'This is... very good ham.',cam(1130,380,1.75)],
  ['calm','chief',2.2,'I feel calm. I hate it.',cam(1080,380,1.75)],
  ['calm','cap',3.6,'A ceasefire! With POULTRY! You two are my ambassadors!',cam(840,380,1.45),{perf:{cap:'present'}}],
  ['calm','k',2.4,'So no more wishes. This is goodbye, Tanaka-san.',cam(480,385,1.55),{dir:{k:{gaze:'t'}}}],
  ['calm','t',5,'Not at all. Your free trial has ended. You have been enrolled automatically.',cam(330,370,1.6,330,366,1.8),{label:'enrol'}],
  ['calm','m',1.8,'Enrolled in WHAT?',cam(500,385,1.75),{dir:{m:{gaze:'t'}}}]
];
const tag=[
  ['scopeTag',null,7.5,'',cam(640,360,1,640,356,1.1),{label:'scope'}],
  ['sonarTag',null,7.5,'',cam(640,360,1,640,350,1.08),{label:'nine'}],
  ['deep',null,8,'',cam(640,360,1,640,360,1.14),{label:'deep'}],
  ['eye',null,2.6,'',cam(640,360,1,640,360,1.12),{label:'eye'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,58],[act1,72],[act2,82],[act3,60],[tag,28]];

function scenes(at){
  const day={location:'studio',lighting:'day'},dusk={location:'studio',lighting:'dusk'};
  const water=(y,o={})=>prop('water',A.water(),640,y,900,o),back=(y,o={})=>prop('waterback',A.backWater(),640,y,20,o);
  const whistle=prop('whistle',B.whistle(),0,-236,790,{ownerId:'m',scale:1}),ring=prop('ring',B.swimRing(),0,-190,795,{ownerId:'k',scale:.98});
  const can=prop('can',A.can(),70,-196,802,{ownerId:'t',scale:.78}),bag=prop('briefcase',A.briefcase(),-84,-96,801,{ownerId:'t',scale:.72});
  const lap=prop('briefcase',A.briefcase(),-6,-128,801,{ownerId:'t',scale:.72});
  const dry=[prop('umbrella',A.umbrella(),-34,-176,800,{ownerId:'t',scale:.92}),prop('drips',A.dripRing(),-24,-366,801,{ownerId:'t'}),can];
  const towels=[prop('towelC',B.towel(),0,-292,790,{ownerId:'chief',scale:.92}),prop('towelT',B.towel(),0,-292,790,{ownerId:'to',scale:.92})];
  const apron=prop('apron',B.apron(),0,-196,790,{ownerId:'cap',scale:1.02});
  const T3=A.TUBE3,calm=A.bay(),open=A.bay({open3:true}),q=B.quarters();
  // Five contacts (and later nine more) in stage coordinates around a scope centre.
  const five=[[-.83,-.34],[-.53,-.71],[.19,-.88],[.71,-.51],[.81,.24]],nine=[[-.95,.1],[-.86,-.42],[-.6,-.75],[-.22,-.93],[.2,-.95],[.58,-.78],[.86,-.44],[.95,.04],[.74,.6]];
  const blips=(set,cx,cy,r,from,to,a,b,s,n='contact')=>set.map(([x,y],i)=>prop(n+(i+1),A.contact(),cx+x*r*a,cy+y*r*a,30+i,{scale:s,start:from+.25+i*.16,path:[{at:to,x:cx+x*r*b,y:cy+y*r*b}]}));
  const diners=(extra=[])=>[put('t',215,700,1,{z:440}),put('m',345,700,1,{z:500}),put('k',470,704,1,{z:501}),put('cap',650,690,1.04,{z:480}),put('chief',930,700,1.03,{z:500}),put('to',1070,700,1,{z:501})];
  const table=[prop('spread',B.spread(),650,628,700),prop('roast',B.ham(),650,532,710,{scale:.92})];
  const watchers=[put('m',470,690,1.04,{z:690,x:330}),put('k',860,692,1.04,{z:691}),put('t',1090,676,1.02,{z:640})];
  watchers[0].x=350;
  const party=[put('o1',80,768,1,{z:690}),put('o2',200,770,1,{z:691}),put('t',330,606,.98,{z:510}),put('m',470,706,1,{z:700}),put('k',600,708,1,{z:701}),put('cap',900,730,1.06,{z:705}),put('chief',1050,704,1.02,{z:700}),put('to',1180,702,.98,{z:699})];
  const bay=[prop('bucketseat',A.bucket(),330,608,500,{scale:1.05}),...dry,back(440),water(474),whistle,ring,apron];
  return [
    {id:'office',name:'Pool office (broom closet)',...dusk,backdrop:A.closet(),
      placements:[put('m',500,800,1.38,{z:610}),put('k',662,806,1.36,{z:620}),put('t',890,775,1.34,{z:700})],
      props:[prop('bucketseat',A.bucket(),890,704,600,{scale:1.35}),lap,can,whistle,ring,prop('sign',B.sign(),906,262,2,{rotation:-3}),prop('lamp',B.slice(),720,150,1,{scale:.02})]},
    {id:'pool',name:'Mandatory swim time, day two',...day,backdrop:calm,
      placements:[put('o1',160,768,1.02,{z:810,path:[{at:at.poolEnd+3.4,x:300,y:768}]}),put('chief',470,772,1,{z:760}),put('to',800,772,1.05,{z:820}),put('o2',1130,768,1.02,{z:812,path:[{at:at.poolEnd+3.4,x:1040,y:768}]})],
      props:[back(430),water(474),prop('ball',A.beachBall(),620,470,950,{path:[{at:at.poolEnd+3.4,x:680,y:470}]}),prop('foamA',A.foam(),160,476,951,{path:[{at:at.poolEnd+3.4,x:300,y:476}]}),prop('foamB',A.foam(),800,478,952)]},
    {id:'batteryIn',name:'The battery',...day,backdrop:B.batteryClose(),placements:[],props:[]},
    {id:'title',name:'Title card',...day,backdrop:B.title2(A.title),placements:[],props:[prop('goose',B.gooseSwim(),24,640,10,{scale:.24,path:[{at:at.titleEnd,x:300,y:610}]})]},
    {id:'quarters',name:"Captain's quarters",...day,backdrop:q,placements:diners(),props:[prop('bucketseat',A.bucket(),215,700,430,{scale:1.05}),...table,...[whistle,ring,apron,...towels].map(p=>({...p,z:600})),can]},
    {id:'hamIn',name:'The ham',...day,backdrop:B.hamClose(),placements:[],props:[]},
    {id:'cutaway',name:'Documentary corner',...dusk,backdrop:A.interview(),placements:[put('to',800,830,1.42)],props:[towels[1]]},
    {id:'dead',name:'Sonar room, switched off',...dusk,backdrop:B.sonarRoom(false),
      placements:[{...watchers[0],x:-110,path:[{at:at.dead+1.7,x:350,y:690}]},{...watchers[1],x:-280,path:[{at:at.dead+2.4,x:860,y:692}]},{...watchers[2],x:-480,path:[{at:at.dead+2.8,x:1090,y:676}]}],props:[can,bag,whistle,ring]},
    {id:'slotIn',name:'Sonar power',...day,backdrop:B.slot(false),placements:[],props:[prop('battery',B.battery(),640,704,30,{scale:2.9,path:[{at:at.slot+.3,x:640,y:704},{at:at.slot+1,x:640,y:350}]}),prop('green',B.sparkle(),900,170,40,{scale:.4,start:at.slot+1.05})]},
    {id:'scopeA',name:'Five contacts',...day,backdrop:A.sonar(true),placements:[],props:blips(five,640,352,290,at.blips-.2,at.blipsEnd,.72,.62,.95)},
    {id:'room',name:'Sonar room',...day,backdrop:B.sonarRoom(true),placements:watchers,
      props:[can,bag,whistle,ring,...blips(five,640,254,150,at.room-1.2,at.form,.72,.2,.46),prop('sheet',B.formSheet(),-66,-190,803,{ownerId:'t',start:at.offer+.6,end:at.form})]},
    {id:'quartersRadio',name:'Radio call',...day,backdrop:q,placements:diners().slice(3),props:[...table,...[apron,...towels].map(p=>({...p,z:600})),prop('radio',A.radio(),30,-205,803,{ownerId:'to',scale:.8})]},
    {id:'periscope',name:'Through the periscope',...day,backdrop:B.ocean(),placements:[],props:[prop('foot',B.bigFoot(),200,300,20,{scale:1.05,path:[{at:at.foot+.4,x:200,y:300},{at:at.foot+1.7,x:620,y:430},{at:at.footEnd,x:1080,y:300}]}),prop('ring',B.scopeRing(),640,704,900)]},
    {id:'ocean',name:'Five geese',...day,backdrop:B.ocean(),placements:[],props:[
      ...[[90,250,.85,1],[210,520,1.05,40],[1010,190,.8,2],[1130,470,1.05,41],[560,640,.92,42]].map(([x,y,s,z],i)=>prop('goose'+(i+1),B.gooseSwim({label:i===1}),x,y,z,{scale:s*.72,flip:x>700,path:[{at:at.revealEnd,x:x+(x>700?-120:120),y:y-8,scale:s*.84}]})),
      prop('boat',B.sub(),640,330,20,{scale:.5})]},
    {id:'formIn',name:'Form 3-B',...day,backdrop:B.formClose(),placements:[],props:[]},
    {id:'tubeKnock',name:'Something in tube three',...day,backdrop:A.bay({at:T3,zoom:3}),placements:[],props:[]},
    {id:'burst',name:'Tube three opens',...day,backdrop:A.bay({open3:true,at:T3,zoom:2}),placements:[],props:[prop('gooseneck',B.gooseNeck(),640,300,30,{scale:.3,path:[{at:at.burst+.35,x:640,y:300,scale:1.95}]}),prop('foam',A.foam(),640,340,40,{scale:2.4,end:at.burst+1.2})]},
    {id:'bay',name:'A goose in the bay',...day,backdrop:open,placements:party,props:[...bay,prop('gooseneck',B.gooseNeck(),T3.x,T3.y,30,{scale:1.02}),prop('plate',B.ham(),58,-262,806,{ownerId:'cap',scale:.62})]},
    {id:'stampIn',name:'Granted',...day,backdrop:B.formClose(),placements:[],props:[prop('granted',B.stamped(),640,380,30,{scale:2.6,start:at.stamp+.45,path:[{at:at.stamp+.6,x:640,y:380,scale:1.35}]}),prop('sparkle',B.sparkle(),640,360,40,{scale:1.8,start:at.stamp+.7})]},
    {id:'calm',name:'Everybody has some ham',...day,backdrop:open,placements:party,props:[...bay,prop('gooseneck',B.gooseCalm(),T3.x,T3.y,30,{scale:1.02}),prop('heart',B.heart(),880,150,31),prop('sparkle',B.sparkle(),640,300,850,{scale:1.5,end:at.calm+1.8}),prop('plate',B.hamBites(),58,-262,806,{ownerId:'cap',scale:.62}),
      ...['o1','o2','chief','to','m','k'].map(o=>prop('slice'+o,B.slice(),44,-258,807,{ownerId:o,scale:.95}))]},
    {id:'scopeTag',name:'Five contacts, leaving',...day,backdrop:A.sonar(true),placements:[],props:blips(five,640,352,290,at.scope-1,at.scopeEnd,.4,1.02,.8)},
    {id:'sonarTag',name:'Nine more',...day,backdrop:A.sonar(),placements:[],props:[...blips(nine,640,300,180,at.nine+1.4,at.nineEnd,.97,.6,.56,'late'),prop('stool',A.swivel(),470,704,600,{scale:1.05}),prop('water',A.water(['#1b5a52d8','#04211df2'],'#6fe0ad'),640,622,700),prop('mayo',B.jar(),24,616,650,{path:[{at:at.nineEnd,x:900,y:616}],scale:1.15})]},
    {id:'deep',name:'Something behind them',...day,backdrop:B.ocean(true),placements:[],props:[
      ...[[250,250,.6],[520,200,.52],[790,215,.55],[1040,260,.62],[150,420,.78],[430,400,.7],[860,410,.72],[1130,440,.8],[640,560,.95]].map(([x,y,s],i)=>prop('shade'+(i+1),B.gooseShadow(),x,y,10+i,{scale:s*.5,flip:x>640,start:at.deep+.8+i*.45,path:[{at:at.deepEnd,x:x+(x>640?-40:40),y:y,scale:s*.82}]})),
      prop('boat',B.sub(),640,350,5,{scale:.36})]},
    {id:'eye',name:'The eye',...day,backdrop:B.ocean(true),placements:[],props:[prop('gooseeye',B.bigEye(),640,360,10,{scale:1.25}),prop('ring',B.scopeRing(),640,704,900)]},
    {id:'black',name:'Cut to black',...day,backdrop:A.black(),placements:[],props:[]}
  ];
}

// Only Matthew and Kyle can see Tanaka-san, so nobody else may ever look at him.
const supper={t:{gaze:'roast'},m:{gaze:'cap'},k:{gaze:'cap'},cap:{gaze:'m',emotion:'warm'},chief:{gaze:'cap',emotion:'angry'},to:{gaze:'cap'}};
const goose={o1:{gaze:'gooseneck'},o2:{gaze:'gooseneck'},t:{gaze:'k'},m:{gaze:'k',emotion:'nervous'},k:{gaze:'m',emotion:'nervous'},cap:{gaze:'gooseneck',emotion:'warm'},chief:{gaze:'cap'},to:{gaze:'cap'}};
const looks={office:{m:{},k:{},t:{}},pool:Object.fromEntries(['o1','chief','to','o2'].map(a=>[a,{gaze:'camera',emotion:'neutral'}])),quarters:supper,
  quartersRadio:{cap:{gaze:'roast',emotion:'warm'},chief:{gaze:'to',emotion:'angry'},to:{gaze:'radio',handTarget:{prop:'radio',hand:'right',offset:[0,6]}}},
  cutaway:{to:{gaze:'camera',emotion:'deadpan'}},dead:{},room:{},bay:goose,
  calm:{...goose,m:{gaze:'k',emotion:'warm'},k:{gaze:'m',emotion:'warm'},cap:{gaze:'m',emotion:'warm'},chief:{gaze:'camera',emotion:'exhausted'},to:{gaze:'plate',emotion:'warm'}}};
const stance={office:{t:'sit-perch'},quarters:{t:'sit-perch'},pool:{o1:'breaststroke',chief:'tread',to:'tread',o2:'breaststroke'},bay:{t:'sit-umbrella',o1:'tread',o2:'tread'},calm:{t:'sit-umbrella'}};
const canScenes={office:'can',quarters:'can',dead:'can',room:'can',bay:'can',calm:'can'};

export function substandard102(){
  const {at,lines}=timing(acts),{cues,q,bed}=mixer(),list=pinPaths(scenes(at),lines);
  // Hands that carry something for a whole scene.
  looks.bay.cap.handTarget={prop:'plate',hand:'right',offset:[0,34]};
  looks.calm.cap.handTarget={prop:'plate',hand:'right',offset:[0,34]};
  for(const a of ['o1','o2','chief','to','m','k'])looks.calm[a]={...looks.calm[a],handTarget:{prop:'slice'+a,hand:'right',offset:[0,52]}};
  // Beds
  bed('sub_hull_hum',0,at.title,.8);bed('sub_hull_hum',at.quarters,at.scope,.7);
  bed('music_mystery_pizzicato',.3,at.pool,.85,'music',{fadeOut:.1});bed('water_slosh',at.pool,at.poolEnd+3.4,1);
  bed('music_mystery_pizzicato',at.poolEnd+3.5,at.ping,.85,'music',{fadeOut:.05});
  bed('music_warm_pad',at.quarters,at.ham,.8,'music');bed('music_warm_pad',at.hamEnd,at.thud,.7,'music',{fadeOut:.05});
  bed('music_mystery_pizzicato',at.hide,at.dead,1.1,'music');bed('music_suspense_pulse',at.blips,at.reveal,.7,'music',{fadeOut:.1});
  bed('music_mystery_pizzicato',at.revealEnd,at.bump,1.4,'music',{fadeOut:.05});bed('music_suspense_pulse',at.bump,at.knock,.6,'music');
  bed('klaxon_alarm',at.bump+.3,at.knock,.14,'sfx');
  bed('water_slosh',at.knock,at.scope,1);bed('music_suspense_pulse',at.bay,at.stamp,.5,'music',{fadeOut:.05});
  bed('music_warm_pad',at.calm,at.scope,.95,'music');
  bed('sub_hull_hum',at.scope,at.black,.62,'ambience',{fadeOut:.05});bed('water_slosh',at.nine,at.deep,.35);
  // Cold open
  q('whistle_blow',3.6,{gain:.22,duration:.8});q('water_splash',at.marco,{gain:.3,duration:1.6});
  for(const t of [at.ping+.1,at.ping+2.3])q('sonar_ping',t,{gain:.3,duration:3});
  q('light_switch',at.battery+.1,{gain:.6,duration:.25});q('music_suspense_stab',at.battery+.2,{kind:'music',gain:.5,duration:2.4});
  q('music_jazz_sting',at.title,{kind:'music',gain:.65,duration:2.6});q('whistle_blow',at.title+1.9,{gain:.32,duration:1.8,params:{sag:1}});q('goose_honk',at.title+3.3,{gain:.12,duration:.9});
  // Supper
  q('plate_clink',at.quarters+1,{gain:.5,duration:.7});q('music_suspense_stab',at.ham,{kind:'music',gain:.4,duration:2.4});q('sizzle_pan',at.ham,{gain:.18,duration:2.3,fadeOut:.4});
  q('hull_groan',at.cutaway+3.8,{gain:.3,duration:2.2,fadeOut:.4});
  q('impact_boom',at.thud,{gain:.5,duration:2.4});q('tray_drop',at.thud+.15,{gain:.35,duration:1.3});q('hull_groan',at.thud+.4,{gain:.4,duration:3.4});
  q('music_comedy_punctuation',at.hide+.2,{kind:'music',gain:.5,duration:1.2});
  // Sonar room
  for(let i=0;i<5;i++)q('footstep_metal',at.dead+.2+i*.5,{gain:.35,duration:.42,pan:-.6+i*.2});
  q('drawer_metal',at.slot+.9,{gain:.6,duration:.8});q('light_switch',at.slot+1.05,{gain:.7,duration:.25});q('riser_short',at.slot+1,{gain:.25,duration:1.4});
  for(const t of [at.blips+.1,at.call-2.2,at.foot-3,at.revealEnd+.2])q('sonar_ping',t,{gain:.42,duration:3});
  for(const t of [at.call-.1,at.foot-1.5])q('radio_squelch',t,{gain:.4,duration:.9});
  q('whoosh_slow',at.foot+.5,{gain:.5,duration:1.5});q('sub_drop',at.foot+1.2,{gain:.4,duration:1.8});
  q('music_fanfare_short',at.reveal,{kind:'music',gain:.6,duration:2.2});for(const [i,s] of [.5,1.7,2.7].entries())q('goose_honk',at.reveal+s,{gain:.5,duration:1.5,pan:[-.5,.5,0][i],params:{size:2+i*.3}});
  q('impact_boom',at.bump,{gain:.5,duration:2.4});q('goose_honk',at.bump+.4,{gain:.3,duration:1.5,params:{size:2.4}});
  q('paper_rustle',at.form,{gain:.6,duration:1.4});q('music_sad_trombone',at.form+.2,{kind:'music',gain:.45,duration:2.4});
  // The bay
  for(const s of [.05,.5,.95])q('impact_metal_clang',at.knock+s,{gain:.4,duration:1});
  q('impact_crash',at.burst,{gain:.4,duration:1.8});q('water_splash',at.burst+.1,{gain:.6,duration:1.6});q('goose_honk',at.burst+.45,{gain:.75,duration:1.5,params:{size:1.8}});
  q('goose_honk',at.bay+5.6,{gain:.35,duration:1.5,params:{size:1.6}});q('riser_short',at.stamp-1.6,{gain:.35,duration:1.6});
  q('impact_thud',at.stamp+.55,{gain:.8,duration:.7});q('clipboard_clack',at.stamp+.56,{gain:.6,duration:.5});q('commercial_sparkle',at.stamp+.75,{gain:.5,duration:1});
  q('music_romantic_swell',at.calm,{kind:'music',gain:.6,duration:5});q('goose_honk',at.calm+1.6,{gain:.22,duration:1.5,params:{size:1.2}});
  q('phone_hangup',at.enrol+.2,{gain:.2,duration:.8});q('music_comedy_punctuation',at.scope-.9,{kind:'music',gain:.5,duration:.9});
  // Tag
  for(let t=at.scope;t<at.eye-.4;t+=2.5)q('sonar_ping',t,{gain:.45,duration:3});
  q('hull_groan',at.nine+1.6,{gain:.35,duration:3.4});q('riser_long',at.eye-4,{gain:.34,duration:4});
  q('goose_honk',at.eye+.5,{gain:.8,duration:1.5,params:{size:2.8}});q('impact_boom',at.eye,{gain:.45,duration:2.4});
  return assemble({id:'substandard-102',brief:'A supper invitation, an unplugged sonar and five very large contacts.',lines,scenes:list,looks,stance,canScenes,soundCues:cues,
    overlays:[
      {type:'lower-third',start:at.quarters+.4,duration:3,title:"Captain's Quarters",detail:'Supper is served. Attendance is not optional.'},
      {type:'lower-third',start:at.cutaway+.3,duration:3.2,title:'19 years of service',detail:'One day of pool'}
    ],
    transitions:[{sceneId:'title',type:'cut',duration:0},{sceneId:'scopeTag',type:'cut',duration:0}]});
}
export const timeline=()=>timing(acts).at;
