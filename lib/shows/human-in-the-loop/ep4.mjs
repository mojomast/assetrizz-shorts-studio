// HUMAN IN THE LOOP, episode four: "Launch Day". BASIL has one line and will not come
// out to say it, so the men do. Then somebody asks a question nobody can answer.
import {show} from './world.mjs';
import * as W from './world.mjs';
import * as X from './ep4-art.mjs';
import {cam,prop,put,rig,day,dusk,night,grip,reach} from '../kit.mjs';

const guests={
  r:{name:'Row Two',emotion:'warm',rig:rig('1326_stocky_knitwear')},
  q:{name:'Row Six',emotion:'warm',rig:rig('1280_average_coats')}
};
const S=(x,z=1.75)=>cam(x,384,z),TWO=(x,z=1.5)=>cam(x,388,z),CLOSE=cam(640,330,1.25,640,326,1.36),HOLD=cam(640,328,1.32);

const cold=[
  ['wings','m',2.8,'Ten minutes to launch. Nobody panic.',cam(640,360,1,590,366,1.12),{label:'open',perf:{m:'present'}}],
  ['wings','k',3.4,"I'm calm. I had a yoghurt. It had WEN written on it.",S(480)],
  ['wings','m',2,"That's WEN'S yoghurt.",S(330),{dir:{m:{emotion:'suspicious'}}}],
  ['wings','k',2.8,"I thought it was asking. I said 'now'.",S(480,1.8)],
  ['wings','a',3.6,'BASIL walks on and says hello. That is the entire plan.',cam(820,384,1.4,820,384,1.6),{label:'plan'}],
  ['wings','m',3.4,"At the end of the day, it's a robot walking twelve feet.",TWO(405),{perf:{m:'present'}}],
  ['wings','k',2.4,'Where do you get a mug like that?',S(480),{dir:{k:{gaze:'mug'}}}],
  ['wings','a',2.8,'You do not get one. You are given one.',S(780,1.8)],
  ['wings','a',2.8,'Also, your trial period ends today.',S(780,1.8)],
  ['wings',null,1.8,'',TWO(405,1.6),{label:'trial',dir:{m:{gaze:'k',emotion:'nervous'},k:{gaze:'m',emotion:'nervous'}}}],
  ['wings','m',1.8,"We're on TRIAL?",TWO(405,1.6),{perf:{m:'surprised'}}],
  ['wings','k',2.6,"I'd like to confess. It was the yoghurt.",S(480,1.8),{perf:{k:'hands-up'}}],
  ['wings','w',2.2,'Has anybody seen BASIL?',cam(860,370,1.1),{label:'where',perf:{w:'nervous'},dir:{a:{gaze:'w'},j:{gaze:'w'}}}],
  ['mark',null,2.6,'',cam(640,360,1.05,640,344,1.3),{label:'mark'}],
  ['stuff','k',2.4,'BASIL? Is that you?',cam(640,360,1,690,366,1.1),{label:'stuff'}],
  ['stuff','b',2.4,'No. This is stuff.',cam(800,384,1.5,800,384,1.6)],
  ['stuff','k',1.9,'We can see your legs.',TWO(560,1.4)],
  ['stuff','b',2,'Those are also stuff.',cam(800,384,1.6)],
  ['title',null,4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['stuff',null,2.8,'',cam(700,372,1.2),{label:'lift',dir:{m:{gaze:'hat',handTarget:grip('hat','both',[-66,-50])},k:{gaze:'b'}}}],
  ['closeB','b',4.6,'There are five hundred people out there. I have only practised with two.',CLOSE,{label:'afraid'}],
  ['stuff2','j',2.8,'And all five hundred of them are so valid.',S(1070),{perf:{j:'warm'}}],
  ['stuff2','b',3,'I made a list of worries. It is alphabetical.',cam(740,380,1.4),{label:'list'}],
  ['stuff2','b',3.4,"'Applause.' Nobody has told me where to put my arms.",S(800),{perf:{b:'concerned'}}],
  ['stuff2','b',1.7,"Then 'Bees'.",S(800,1.8)],
  ['stuff2','m',1.8,'There are no bees, BASIL.',S(620)],
  ['stuff2','b',2.2,'Kyle says there are always bees.',S(800),{dir:{b:{gaze:'k'}}}],
  ['stuff2','k',2,'There ARE always bees.',TWO(540,1.6),{label:'always',dir:{m:{gaze:'k',emotion:'deadpan'}}}],
  ['cutW','w',5.2,"BASIL has passed eleven thousand tests. None of them was 'a room with people in it'.",cam(760,380,1.05,800,372,1.4),{label:'cutW'}],
  ['cutW',null,1.8,'',cam(800,362,1.6)],
  ['huddle','m',2.6,'Just picture the audience as muffins.',cam(600,376,1.25),{label:'huddle',perf:{m:'point'}}],
  ['closeB','b',2.4,'What if they are dogs?',HOLD],
  ['huddle','m',2.6,"...That's fair.",TWO(480,1.6),{dir:{m:{gaze:'k',emotion:'deadpan'},k:{gaze:'m'}}}],
  ['huddle','a',3.4,'I will ask for ten more minutes. Nobody do anything.',S(930)],
  ['huddle','m',2.4,"So I've got an idea.",cam(560,376,1.2,540,384,1.7),{label:'idea',dir:{m:{gaze:'crate'},k:{gaze:'crate',emotion:'excited'},w:{gaze:'crate'}}}],
  ['huddle','w',1.4,'No.',S(230,1.7)]
];
const act2=[
  ['draw',null,3.6,'',cam(640,360,1,640,350,1.12),{label:'draw'}],
  ['pitch','w',1.8,'That is a box.',cam(660,374,1.3),{label:'pitch'}],
  ['pitch','m',1.8,"It's a PLACEHOLDER.",TWO(520,1.6)],
  ['pitch','k',2.4,"And I'll do the voice. Nobody will know.",S(400),{perf:{k:'present'}}],
  ['pitch','w',3.4,'The red button drops the confetti. At the END.',S(760,1.8),{perf:{w:'argue'},dir:{w:{gaze:'m'}}}],
  ['stage',null,3.2,'',cam(640,360,1,600,364,1.1),{label:'stage'}],
  ['prompter',null,2.8,'',cam(640,360,1,640,356,1.08),{label:'prompter'}],
  ['stage','m',3.6,'Welcome, everyone, warm smile, do not read the brackets.',S(470,1.6),{label:'hello',dir:{m:{gaze:'camera'}}}],
  ['crowd',null,2,'',cam(640,360,1,640,356,1.08),{label:'laugh'}],
  ['stage','m',3.6,'At the end of the day, what IS artificial intelligence?',cam(500,384,1.4,480,384,1.7),{perf:{m:'point-left'}}],
  ['stage','m',3,"No, I'm asking. Nobody's told me.",S(470,1.75),{label:'asking'}],
  ['stage','m',2.6,'Ladies and gentlemen... BASIL!',cam(660,370,1.15),{label:'reveal',dir:{m:{gaze:'crate'}}}],
  ['boxCu',null,2.2,'',cam(640,360,1,640,350,1.1),{label:'boxCu'}],
  ['voice','k',2.4,'HELLO. I AM BASIL. BEEP.',S(510,1.8),{label:'voice'}],
  ['behind','b',2,"I do not say 'beep'.",TWO(640,1.35)],
  ['behind','k',1.8,"It's for the back row.",TWO(600,1.55)],
  ['asks','r',2.6,'What is the capital of Australia?',cam(640,372,1.2,640,376,1.4),{label:'asks'}],
  ['behind','b',1.8,'Canberra.',S(760)],
  ['voice','k',1.8,'BLESS YOU.',S(510,1.8),{label:'bless'}],
  ['cheer',null,2,'',cam(640,360,1.08,640,360,1),{label:'cheer'}],
  ['asks','r',2.4,'What has it learned about people?',S(640,1.5)],
  ['voice','k',3.6,'HUMANS HAVE TWO MOODS. LUNCH, AND NEARLY LUNCH.',S(510,1.7),{label:'moods'}],
  ['watch','a',2.6,'How long has that been a box?',cam(560,366,1.05),{label:'watch'}],
  ['watch','j',3.2,'Six minutes. People are crying. The good kind.',S(960,1.7)],
  ['lean',null,3.4,'',cam(560,366,1.1,520,360,1.02),{label:'lean'}],
  ['watch','w',2.4,'That was the END confetti.',S(790),{label:'endc',dir:{w:{gaze:'camera',emotion:'exhausted'}}}]
];
const act3=[
  ['behind','b',2.8,'They like him very much. The box.',S(760),{label:'heart'}],
  ['behind','k',2.6,"It's YOU they like. I'm only doing you.",TWO(620,1.5)],
  ['closeB2','b',3.2,'You are doing me, but not frightened.',CLOSE],
  ['closeKb','k',3.4,"Mate, I'm TERRIFIED. This is just how it sounds.",CLOSE],
  ['behind','b',2.8,'Where do you put the frightened?',S(760,1.7)],
  ['behind','k',3.4,"You don't put it anywhere. You take it with you.",TWO(620,1.6),{perf:{k:'warm'}}],
  ['hand',null,2.8,'',cam(630,384,1.45),{label:'hand'}],
  ['dogQ','q',3.4,'My dog sits at the front door every evening, at six.',cam(740,374,1.2,750,376,1.35),{label:'dogQ'}],
  ['dogQ','q',3,'Nobody is due home. What is he waiting for?',cam(760,380,1.5,760,380,1.7)],
  ['stuck','m',3.4,'At the end of the day...',cam(500,376,1.25,480,384,1.7),{label:'stuck'}],
  ['walk',null,4.3,'',cam(700,362,1.02,640,362,1.1),{label:'walk'}],
  ['walk','b',2.4,'Hello. I am BASIL.',S(610,1.7),{label:'said'}],
  ['walk','b',2,'That is a box.',cam(720,372,1.35),{dir:{b:{gaze:'crate'}}}],
  ['walk','k',3.4,"It was me! I did the voice! And I ate Wen's yoghurt!",cam(800,376,1.3),{label:'confess',perf:{k:'argue'}}],
  ['watch2','w',1.6,'I KNEW it.',S(790,1.8),{label:'knew'}],
  ['walk2','b',3,'You asked about your dog. Is he definitely a dog?',S(610),{label:'dog'}],
  ['dogQ','q',1.6,'...Yes.',S(760,1.6)],
  ['walk2','b',2.6,'Good. That is usually the hard part.',S(610),{label:'hard'}],
  ['watch2',null,2.2,'',cam(780,376,1.4),{label:'breath'}],
  ['closeB3','b',3.4,"I don't know.",CLOSE,{label:'idk'}],
  ['closeKs',null,2,'',HOLD,{label:'proud',perf:{k:'nod'}}],
  ['closeB3','b',2.8,'Shall we find out?',HOLD,{label:'find'}],
  ['dogQ','q',2,'Yes, please.',S(760,1.7),{label:'please'}],
  ['cheer',null,2.4,'',cam(620,340,1.35,640,356,1.1),{label:'ovation'}],
  ['walk2','b',3,'That is applause. Where do I put my arms?',cam(640,376,1.25),{label:'arms'}],
  ['walk2','k',1.8,'NOBODY KNOWS!',cam(720,376,1.3),{perf:{k:'dance',m:'dance'}}],
  ['walk2',null,3.6,'',cam(640,360,1,640,366,1.1),{label:'bee',perf:{b:'hands-up',m:'dance',k:'dance'},dir:{b:{gaze:'bee',handTarget:undefined},k:{gaze:'bee'},m:{gaze:'bee'}}}],
  ['walk2','b',1.8,'Bees.',S(610),{label:'bees',perf:{b:'hands-up',m:'deadpan'},dir:{b:{gaze:'bee',handTarget:undefined},k:{gaze:'bee'},m:{gaze:'bee'}}}]
];
const finale=[
  ['cutA','a',4.8,'I asked for two ordinary people. I have checked. There is no such thing.',cam(760,380,1.05,800,372,1.4),{label:'cutA'}],
  ['cutA',null,1.8,'',cam(800,362,1.6)],
  ['office','m',3,"Well. It works. So that's us done.",cam(640,360,1,560,366,1.15),{label:'office'}],
  ['office','k',3,"It was a good job. Saying if it's any good.",TWO(450)],
  ['office','m',2,'...Is it?',TWO(450,1.65),{dir:{m:{gaze:'camera'},k:{gaze:'camera'}}}],
  ['board',null,3.4,'',cam(640,360,1.02,720,346,1.25),{label:'board'}],
  ['office','a',1.8,'Put that back.',cam(720,370,1.2),{label:'back'}],
  ['office','m',1.6,"But it's GOOD.",TWO(450,1.6)],
  ['office','a',1.4,'Is it?',S(900,1.8)],
  ['office','k',2.2,"...I don't know.",S(530,1.8),{dir:{k:{emotion:'shy'}}}],
  ['office','a',3.2,"That is the job. Monday, nine o'clock.",S(900),{label:'job'}],
  ['closeK','k',3,"It's got my NAME on it.",CLOSE,{label:'name'}],
  ['office2','a',2.2,'Yes. We checked.',S(900,1.8),{label:'checked',dir:{a:{emotion:'warm'}}}],
  ['office2','m',1.8,'What do I get?',TWO(450)],
  ['office2','a',2.4,'Somebody has to do the interviews.',cam(700,374,1.3),{label:'clip'}],
  ['office2','b',2.6,'Kyle. What is a weekend?',S(1090),{label:'weekend',dir:{m:{handTarget:grip('padM','left',[0,20])}}}],
  ['office2','k',1.8,'Oh, MATE.',S(530,1.8),{label:'mate',dir:{k:{gaze:'b',emotion:'warm'},m:{gaze:'k',handTarget:grip('padM','left',[0,20])}}}],
  ['late',null,3.4,'',cam(640,360,1.12,640,360,1),{label:'late'}]
];
const tag=[
  ['lobby',null,2.8,'',cam(640,360,1,680,364,1.08),{label:'lobby'}],
  ['lobby','m',3,'Welcome to OpenAI. Are you a human?',S(910,1.6),{label:'ask'}],
  ['lobby','r',1.6,'...Yes?',S(590,1.75)],
  ['lobby',null,2.6,'',cam(960,384,1.5),{label:'write',dir:{m:{gaze:'pad'},k:{gaze:'pad'}}}],
  ['lobby','m',1.8,'Take your time.',S(900)],
  ['queue','m',2.8,'Are YOU a human?',cam(640,360,1),{label:'queue'}],
  ['queue','b',2,'No.',S(330,1.7)],
  ['queue',null,2,'',cam(560,366,1.06,470,366,1.08),{label:'look',dir:{m:{gaze:'dog'},k:{gaze:'dog'},r:{gaze:'dog'},q:{gaze:'dog'},b:{gaze:'dog'}}}],
  ['dogCu',null,2.2,'',cam(640,360,1,640,372,1.12),{label:'dogCu'}],
  ['form',null,3.8,'',cam(640,360,1.02,620,420,1.25),{label:'form'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,49],[act1,44.5],[act2,65.5],[act3,72],[finale,43],[tag,26]];

function scenes(at){
  const lunch=(o,x=-80,y=-150)=>prop('lunchbox',W.lunch(),x,y,790,{ownerId:o,scale:.86});
  const mug=o=>prop('mug',W.mug(),82,-196,810,{ownerId:o,scale:.95});
  const pad=(o,x=-78)=>prop('pad',W.clipboard(),x,-150,805,{ownerId:o,scale:.8});
  const pile=[prop('pileA',W.cardboardBox(),950,690,300,{scale:1.1}),prop('pileB',W.cardboardBox(),1010,704,320,{scale:.9}),prop('pileC',W.cardboardBox(),958,572,299,{scale:.85,rotation:-3})];
  const crateM=prop('crate',X.stuffHat(),0,-122,806,{ownerId:'m',scale:.74}),boxM=prop('crate',X.box(),0,-122,806,{ownerId:'m',scale:.8});
  const curtain=prop('curtain',W.curtain(),1130,640,400),plinth=prop('plinth',X.plinth(),800,692,320),crate=prop('crate',X.box(),800,556,322,{scale:.95});
  const stand=prop('stand',X.stand(),300,700,520),button=prop('button',W.button('CONFETTI'),300,574,521,{scale:.72});
  const mic=o=>prop('mic',X.mic(),38,-284,812,{ownerId:o,rotation:-24});
  const launch=(big='LAUNCH DAY',small='(today)')=>W.auditorium({screen:[[big,70,'#ffffff'],[small,30,'#bfffe6']]});
  const seats=(up,gap)=>[prop('rowA',X.row(0,{up}),640,262,20),prop('railA',X.rail(),640,318,21),prop('rowB',X.row(1,{up}),640,372,30),prop('railB',X.rail(),640,446,31),prop('rowC',X.row(2,{up,gap}),640,530,40),prop('front',X.front(),640,640,900)];
  const trio=[put('a',560,700,1,{z:500}),put('w',790,704,1,{z:502}),put('j',960,700,1,{z:501})],trioProps=[mug('a'),pad('j')];
  const kShy=put('k',1128,694,1,{z:350}),stageLunch=(y=-150,o={})=>prop('lunchbox',W.lunch(),0,y,346,{ownerId:'b',scale:.86,...o});
  const reception=prop('reception',X.reception(),935,644,700);
  const deskAt=[put('m',900,640,1,{z:500}),put('k',1050,642,1.02,{z:501})],deskPad=prop('pad',W.clipboard(),62,-244,650,{ownerId:'m',scale:.8,rotation:8}),deskMug=prop('mug',W.mug(),76,-258,651,{ownerId:'k',scale:.95});
  return [
    {id:'wings',name:'Backstage',...dusk,backdrop:X.backstage(),placements:[put('m',330,700,1,{z:500}),put('k',480,704,1.02,{z:501}),put('a',780,700,1,{z:502}),put('j',930,702,.98,{z:500}),put('w',1196,704,1,{z:503,start:at.where-.05,path:[{at:at.where+.7,x:1070,y:704}]})],props:[lunch('k'),mug('a'),pad('j')]},
    {id:'mark',name:'The mark',...day,backdrop:X.mark(),placements:[],props:[]},
    {id:'stuff',name:'Stuff',...dusk,backdrop:X.backstage(),placements:[put('k',470,704,1.02,{z:501}),put('m',640,700,1,{z:500}),put('b',800,700,1,{z:480}),put('j',1100,702,.98,{z:470})],
      props:[...pile,lunch('k'),pad('j'),prop('hat',X.stuffHat(),800,450,600,{scale:1.05,path:[{at:at.lift+.5,x:800,y:450},{at:at.lift+1.4,x:788,y:300},{at:at.lift+2.4,x:772,y:294}]})]},
    {id:'closeB',name:'BASIL, close',...dusk,backdrop:X.backstage(),placements:[put('b',640,1130,2.4,{z:700})],props:[]},
    {id:'stuff2',name:'A list of worries',...dusk,backdrop:X.backstage(),placements:[put('k',460,704,1.02,{z:501}),put('m',620,700,1,{z:500}),put('b',800,700,1,{z:480}),put('j',1070,702,.98,{z:470})],props:[...pile,lunch('k'),pad('j'),crateM]},
    {id:'cutW',name:'Documentary corner',...day,backdrop:W.canteen(),placements:[put('w',800,830,1.42)],props:[]},
    {id:'huddle',name:'Pep talk',...dusk,backdrop:X.backstage(),placements:[put('w',230,702,1,{z:499}),put('k',400,704,1.02,{z:501}),put('m',550,700,1,{z:500}),put('b',720,700,1,{z:480}),put('a',930,700,1,{z:498,path:[{at:at.idea-.1,x:930,y:700},{at:at.idea+1.9,x:1240,y:700}]})],props:[lunch('k'),crateM,mug('a')]},
    {id:'draw',name:'The idea',...dusk,backdrop:X.boxDesk(),placements:[],props:[prop('eyeL',X.eye(46),520,300,30,{start:at.draw+.6}),prop('eyeR',X.eye(32),770,284,30,{start:at.draw+1.2}),prop('grin',X.grin(),640,410,30,{start:at.draw+2.2}),
      prop('pen',X.pen(),520,300,60,{path:[{at:at.draw+.7,x:520,y:300},{at:at.draw+1.05,x:770,y:284},{at:at.draw+1.4,x:770,y:284},{at:at.draw+1.7,x:538,y:410},{at:at.draw+1.95,x:630,y:478},{at:at.draw+2.25,x:752,y:396},{at:at.draw+2.9,x:960,y:330}]})]},
    {id:'pitch',name:'The placeholder',...dusk,backdrop:X.backstage(),placements:[put('k',400,704,1.02,{z:501}),put('m',560,700,1,{z:500}),put('w',760,702,1,{z:499}),put('b',960,700,1,{z:480})],props:[boxM,prop('lunchbox',W.lunch(),-80,-150,790,{ownerId:'k',scale:.86})]},
    {id:'stage',name:'The launch',...day,backdrop:launch(),placements:[put('m',150,694,1,{z:500,path:[{at:at.stage+.3,x:150,y:694},{at:at.stage+2.4,x:470,y:694}]}),kShy],props:[curtain,plinth,crate,stand,button,mic('m')]},
    {id:'prompter',name:'Teleprompter',...day,backdrop:X.prompter(),placements:[],props:[]},
    {id:'crowd',name:'The house',...day,backdrop:X.house(),placements:[],props:seats(false)},
    {id:'cheer',name:'The house, delighted',...day,backdrop:X.house(),placements:[],props:seats(true)},
    {id:'boxCu',name:'The placeholder, close',...day,backdrop:X.boxClose(),placements:[],props:[]},
    {id:'voice',name:'Behind the curtain, performing',...dusk,backdrop:X.behind(),placements:[put('k',510,702,1.02,{z:501}),put('b',760,700,1,{z:500})],props:[lunch('k',84,-150),prop('pot',X.pot(),-20,-296,812,{ownerId:'k',rotation:-12})]},
    {id:'behind',name:'Behind the curtain',...dusk,backdrop:X.behind(),placements:[put('k',510,702,1.02,{z:501}),put('b',760,700,1,{z:500})],props:[lunch('k',84,-150),prop('pot',X.pot(),-82,-176,812,{ownerId:'k'})]},
    {id:'asks',name:'Row Two',...day,backdrop:X.house(),placements:[put('r',640,706,1,{z:600})],props:seats(false,true)},
    {id:'watch',name:'The other wing',...dusk,backdrop:X.backstage('box'),placements:trio,props:trioProps},
    {id:'lean',name:'The red button',...day,backdrop:launch('ASK IT ANYTHING','(please be kind)'),placements:[put('m',420,694,1,{z:500,path:[{at:at.lean+.2,x:420,y:694},{at:at.lean+.9,x:384,y:694}]}),kShy],
      props:[curtain,plinth,crate,stand,button,prop('mic',X.mic(),84,-196,812,{ownerId:'m',rotation:12}),prop('confetti',X.confetti(),24,140,850,{scale:2,start:at.lean+1.3,path:[{at:at.lean+1.3,x:24,y:140},{at:at.lean+2.2,x:24,y:690}]})]},
    {id:'hand',name:'The lunchbox',...dusk,backdrop:X.behind(),placements:[put('k',510,702,1.02,{z:501}),put('b',760,700,1,{z:500})],props:[prop('pot',X.pot(),-82,-176,812,{ownerId:'k'}),prop('lunchbox',W.lunch(),596,549,790,{scale:.88,path:[{at:at.hand+.7,x:596,y:549},{at:at.hand+1.7,x:680,y:540}]})]},
    {id:'closeB2',name:'BASIL, listening',...dusk,backdrop:X.behind(),placements:[put('b',640,1130,2.4,{z:700})],props:[]},
    {id:'closeKb',name:'Kyle, honestly',...dusk,backdrop:X.behind(),placements:[put('k',640,1140,2.4,{z:700})],props:[prop('pot',X.pot(),-74,-282,812,{ownerId:'k',rotation:-8})]},
    {id:'dogQ',name:'Row Six',...day,backdrop:X.house(),placements:[put('q',760,706,1,{z:600})],props:seats(false,true)},
    {id:'stuck',name:'No answer',...day,backdrop:launch('ASK IT ANYTHING','(please be kind)'),placements:[put('m',470,694,1,{z:500})],props:[curtain,plinth,crate,stand,button,mic('m'),prop('litter',X.litter(),640,690,300)]},
    {id:'walk',name:'BASIL walks on',...day,backdrop:launch('ASK IT ANYTHING','(please be kind)'),placements:[put('m',400,694,1,{z:500}),put('b',1128,692,1,{z:345,path:[{at:at.walk+.5,x:1128,y:692},{at:at.said-.3,x:610,y:700}]}),{...kShy,z:398,path:[{at:at.confess-.6,x:1128,y:694},{at:at.confess+.3,x:950,y:698}]}],
      props:[curtain,plinth,crate,stand,button,mic('m'),stageLunch(),prop('litter',X.litter(),640,690,300)]},
    {id:'watch2',name:'Holding their breath',...dusk,backdrop:X.backstage('basil'),placements:trio,props:trioProps},
    {id:'walk2',name:'The question',...day,backdrop:launch('ASK IT ANYTHING','(please be kind)'),placements:[put('m',400,694,1,{z:500}),put('b',610,700,1,{z:340}),put('k',950,698,1.02,{z:505})],
      props:[plinth,crate,curtain,stand,button,mic('m'),stageLunch(-150,{end:at.bee}),prop('lunchhat',W.lunch(),0,-388,346,{ownerId:'b',scale:.86,start:at.bee}),prop('litter',X.litter(),640,690,300),prop('bee',X.bee(),1240,240,860,{start:at.bee,path:[{at:at.bee+1.4,x:900,y:180},{at:at.bee+2.6,x:730,y:270},{at:at.bee+3.6,x:745,y:230},{at:at.beeEnd+2.5,x:720,y:262}]})]},
    {id:'closeKs',name:'Kyle, proud',...day,backdrop:W.auditorium({screen:[]}),placements:[put('k',640,1140,2.4,{z:700})],props:[]},
    {id:'closeB3',name:'The bravest thing available',...day,backdrop:W.auditorium({screen:[]}),placements:[put('b',640,1130,2.4,{z:700})],props:[]},
    {id:'cutA',name:'Documentary corner',...dusk,backdrop:W.testroom(),placements:[put('a',800,830,1.42,{z:500})],props:[prop('mug',W.mug(),82,-196,810,{ownerId:'a',scale:.95})]},
    {id:'office',name:'Five o\'clock',...dusk,backdrop:W.openplan(),placements:[put('m',370,700,1,{z:500}),put('k',530,704,1.02,{z:501}),put('a',900,700,1,{z:500})],props:[prop('panes',X.panes('dusk'),1115,200,3),prop('packing',W.cardboardBox(),0,-112,806,{ownerId:'m',scale:.95}),prop('level',W.level(),34,-214,804,{ownerId:'m',scale:.62,rotation:-68}),mug('a'),prop('patch',X.patch(),919,158,5,{start:at.back-1,end:at.job})]},
    {id:'board',name:'Is it good?',...dusk,backdrop:X.board(),placements:[],props:[prop('query',X.query(),1000,356,20,{end:at.board+1.9}),prop('smudge',X.smudge(),1000,356,19,{start:at.board+1.5}),prop('cloth',X.cloth(),1240,560,60,{path:[{at:at.board+.7,x:1240,y:560},{at:at.board+1.3,x:1030,y:350},{at:at.board+1.6,x:975,y:310},{at:at.board+1.9,x:1030,y:320},{at:at.board+2.2,x:980,y:350},{at:at.board+3,x:1240,y:600}]})]},
    {id:'closeK',name:'A mug',...dusk,backdrop:W.openplan(),placements:[put('k',640,1140,2.4,{z:700})],props:[prop('panes',X.panes('dusk'),1115,200,3),prop('mug',W.mug(),82,-286,810,{ownerId:'k',scale:1.1})]},
    {id:'office2',name:'The end of the day',...dusk,backdrop:W.openplan(),placements:[put('m',370,700,1,{z:500}),put('k',530,704,1.02,{z:501}),put('a',900,700,1,{z:500}),put('b',1090,700,1,{z:499})],props:[prop('panes',X.panes('dusk'),1115,200,3),prop('packing',W.cardboardBox(),232,452,6,{scale:.85}),mug('k'),{...pad('a'),end:at.weekend},{...pad('m'),id:'padM',start:at.weekend},lunch('b',0,-150)]},
    {id:'late',name:'Explaining weekends',...night,backdrop:W.openplan(),placements:[put('m',430,700,1,{z:500}),put('b',640,700,1,{z:499}),put('k',850,704,1.02,{z:501})],props:[prop('panes',X.panes('night'),1115,200,3),prop('shade',X.shade(),640,704,3000),prop('frontdesk',W.desk(),640,704,800),prop('muffin',X.muffin(),640,560,810,{scale:1.1}),prop('mug',W.mug(),900,562,811),prop('lunchbox',W.lunch(),520,546,811)]},
    {id:'lobby',name:'Monday',...day,backdrop:W.lobby(),placements:[put('r',590,700,1,{z:510}),put('q',440,704,.98,{z:511}),...deskAt],props:[reception,deskPad,deskMug]},
    {id:'queue',name:'Next, please',...day,backdrop:W.lobby(),placements:[put('r',620,700,1,{z:510}),put('q',480,704,.98,{z:511}),put('b',330,702,1,{z:509}),...deskAt],props:[reception,deskPad,deskMug,prop('dog',X.dog(),170,700,600,{scale:.95}),prop('lead',X.lead(),245,514,601)]},
    {id:'dogCu',name:'Last in line',...day,backdrop:X.dogClose(),placements:[],props:[]},
    {id:'form',name:'The results',...day,backdrop:X.form(),placements:[],props:[prop('entry',X.entry(),1240,520,30,{start:at.form+1.5}),prop('pen',X.pen(),430,520,60,{start:at.form+.4,path:[{at:at.form+1,x:430,y:520},{at:at.form+1.6,x:560,y:522},{at:at.form+2.2,x:690,y:640}]})]},
    {id:'title',name:'Title card',...day,backdrop:W.title('Episode four: Launch Day'),placements:[],props:[]},
    {id:'black',name:'Cut to black',...day,backdrop:X.black(),placements:[],props:[]}
  ];
}
const face=(who,target,extra={})=>Object.fromEntries([...who].map(a=>[a,{gaze:target,...extra}]));
const holdMug={handTarget:grip('mug','right',[0,16])},holdPad={handTarget:grip('pad','left',[0,20])},holdLunch={handTarget:grip('lunchbox','left',[0,-4])},holdBox={handTarget:grip('crate','both',[0,40])},holdMic={handTarget:grip('mic','right',[0,40])};
const wings={m:{gaze:'k'},k:{gaze:'m',...holdLunch},a:{gaze:'m',...holdMug},j:{gaze:'a',...holdPad},w:{gaze:'m'}};
const looks={
  wings,stuff:{m:{gaze:'b',emotion:'suspicious'},k:{gaze:'b',emotion:'warm',...holdLunch},b:{gaze:'none'},j:{gaze:'b',...holdPad}},
  closeB:{b:{gaze:'camera',emotion:'nervous'}},stuff2:{m:{gaze:'b',...holdBox},k:{gaze:'b',emotion:'warm',...holdLunch},b:{gaze:'m',emotion:'nervous'},j:{gaze:'b',...holdPad}},
  cutW:{w:{gaze:'camera',emotion:'exhausted'}},cutA:{a:{gaze:'camera',emotion:'deadpan',...holdMug}},
  huddle:{w:{gaze:'m'},k:{gaze:'b',emotion:'warm',...holdLunch},m:{gaze:'b',...holdBox},b:{gaze:'m',emotion:'nervous'},a:{gaze:'m',...holdMug}},
  pitch:{k:{gaze:'w',...holdLunch},m:{gaze:'w',...holdBox},w:{gaze:'crate',emotion:'nervous'},b:{gaze:'crate'}},
  stage:{m:{gaze:'camera',...holdMic}},lean:{m:{gaze:'camera',handTarget:reach(312,556,'left')}},stuck:{m:{gaze:'camera',emotion:'nervous',...holdMic}},
  voice:{k:{gaze:'camera',handTarget:grip('pot','left',[0,6])},b:{gaze:'k'}},behind:{k:{gaze:'b',emotion:'warm',handTarget:grip('pot','left',[0,6])},b:{gaze:'k',emotion:'shy'}},
  hand:{k:{gaze:'b',emotion:'warm',handTarget:grip('lunchbox','right',[0,-4])},b:{gaze:'lunchbox',emotion:'shy',handTarget:grip('lunchbox','left',[0,-4])}},closeB2:{b:{gaze:'camera',emotion:'shy'}},closeKb:{k:{gaze:'camera',emotion:'nervous',handTarget:grip('pot','left',[0,6])}},
  asks:{r:{gaze:'camera'}},dogQ:{q:{gaze:'camera'}},
  watch:{a:{gaze:'none',emotion:'deadpan',...holdMug},w:{gaze:'a',emotion:'nervous'},j:{gaze:'a',emotion:'warm',...holdPad}},watch2:{a:{gaze:'none',emotion:'nervous',...holdMug},w:{gaze:'none'},j:{gaze:'a',emotion:'nervous',...holdPad}},
  walk:{m:{gaze:'b',...holdMic},b:{gaze:'camera',emotion:'shy',handTarget:grip('lunchbox','both',[0,-4])},k:{gaze:'camera',emotion:'nervous'}},
  walk2:{m:{gaze:'b',...holdMic},b:{gaze:'camera',handTarget:grip('lunchbox','both',[0,-4])},k:{gaze:'b',emotion:'warm'}},closeB3:{b:{gaze:'camera',emotion:'warm'}},closeKs:{k:{gaze:'none',emotion:'warm'}},
  office:{m:{gaze:'k',emotion:'neutral',handTarget:grip('packing','both',[0,30])},k:{gaze:'m',emotion:'neutral'},a:{gaze:'k',...holdMug}},closeK:{k:{gaze:'mug',emotion:'warm',handTarget:grip('mug','right',[0,16])}},
  office2:{m:{gaze:'a'},k:{gaze:'a',emotion:'warm',...holdMug},a:{gaze:'m',...holdPad},b:{gaze:'k',handTarget:grip('lunchbox','both',[0,-4])}},
  late:{m:{gaze:'b'},k:{gaze:'b',emotion:'warm'},b:{gaze:'k',emotion:'warm'}},
  lobby:{m:{gaze:'r',emotion:'suspicious',handTarget:grip('pad','right',[0,20])},k:{gaze:'r',emotion:'suspicious',...holdMug},r:{gaze:'m',emotion:'nervous'},q:{gaze:'m'}},
  queue:{m:{gaze:'b',emotion:'suspicious',handTarget:grip('pad','right',[0,20])},k:{gaze:'b',...holdMug},r:{gaze:'b'},q:{gaze:'b'},b:{gaze:'m',handTarget:reach(245,510,'left')}}
};
const stance={hand:{k:'warm'},late:{k:'present'},stuck:{m:'think'}};

const make=()=>show.build({
  number:4,name:'Launch Day',brief:'BASIL has one line and stage fright. Kyle does the voice, Matthew reads the brackets, and somebody asks about a dog.',acts,guests,scenes,looks,stance,
  overlays:at=>[
    {type:'lower-third',start:at.open+.3,duration:2.6,title:'Friday',detail:'Launch in ten minutes. Trial period ends at five.'},
    {type:'lower-third',start:at.cutW+.4,duration:3.6,title:'Lead engineer',detail:'Has not been outside since spring'},
    {type:'lower-third',start:at.lobby+.3,duration:2.3,title:'Monday',detail:'Interviews'},
    {type:'lower-third',start:at.cutA+.4,duration:3.4,title:'Head of evaluations',detail:'Evaluating it'}
  ],
  sound:(at,{q,bed})=>{
    const M=(r,t,gain,duration,o={})=>q(r,t,{kind:'music',gain,duration,...o});
    // Cold open: a busy backstage, silence for the trial, trouble when the mark is empty.
    bed('amb_studio_room',0,at.title,.9);bed('music_mystery_pizzicato',.2,at.trial,.85,'music',{fadeOut:.1});
    q('phone_hangup',at.trial+.1,{gain:.2,duration:.8});for(let i=0;i<3;i++)q('footstep_wood',at.where+i*.24,{gain:.45,duration:.42,pan:.5-i*.15});
    M('music_suspense_stab',at.mark,.45,2.4);bed('music_mystery_pizzicato',at.stuff,at.title,.8,'music',{fadeOut:.1});M('music_jazz_sting',at.title,.6,2.6);
    // Act one
    bed('amb_studio_room',at.titleEnd-1.6,at.cutW,.9);bed('music_mystery_pizzicato',at.titleEnd,at.afraid,.8,'music',{fadeOut:.2});
    q('whoosh_slow',at.lift+.5,{gain:.3,duration:1.5});q('carton_thump',at.lift+2.2,{gain:.5,duration:.55});
    bed('music_warm_pad',at.afraid,at.list,.7,'music',{fadeOut:.2});bed('music_mystery_pizzicato',at.list,at.alwaysEnd-.6,.8,'music',{fadeOut:.1});M('music_comedy_punctuation',at.alwaysEnd-.7,.4,1.2);
    bed('dishwasher_hum',at.cutW,at.huddle,.75);bed('amb_studio_room',at.huddle,at.stage,.9);bed('music_mystery_pizzicato',at.huddle,at.idea,.8,'music',{fadeOut:.1});
    for(let i=0;i<4;i++)q('footstep_wood',at.idea+.1+i*.42,{gain:.3,duration:.42,pan:.3+i*.15});q('riser_short',at.idea+.7,{gain:.3,duration:1.6});
    // Act two
    q('commercial_pop',at.draw+.6,{gain:.4,duration:.35});q('commercial_pop',at.draw+1.2,{gain:.4,duration:.35});q('whoosh_fast',at.draw+1.75,{gain:.35,duration:.6});q('commercial_sparkle',at.draw+2.4,{gain:.35,duration:1});
    bed('music_mystery_pizzicato',at.draw,at.stage,.8,'music',{fadeOut:.1});
    bed('amb_banquet_hall',at.stage,at.dogQ,.55);for(let i=0;i<5;i++)q('footstep_wood',at.stage+.4+i*.42,{gain:.26,duration:.42,pan:-.5+i*.1});q('crowd_applause_small',at.stage+.1,{gain:.3,duration:2.2,fadeOut:.8});
    q('crowd_laugh',at.laugh-.25,{gain:.5,duration:2.5});q('crowd_laugh',at.asking+1.7,{gain:.4,duration:1.6,fadeOut:.4});
    M('gameshow_reveal',at.reveal+1,.45,1.8);q('light_switch',at.boxCu+.05,{gain:.5});q('crowd_applause_small',at.voiceEnd-.5,{gain:.35,duration:2.6,fadeOut:1});
    q('crowd_laugh',at.blessEnd-.45,{gain:.36,duration:2.6});q('crowd_applause_large',at.cheer,{gain:.32,duration:3,fadeOut:1.2});q('crowd_cheer',at.moods+2.5,{gain:.3,duration:3.2,fadeOut:1});q('crowd_applause_large',at.moods+2.6,{gain:.35,duration:4.4,fadeOut:1.6});
    q('light_switch',at.lean+1.15,{gain:.35});q('cork_pop',at.lean+1.25,{gain:.4,duration:.45});M('music_fanfare_short',at.lean+1.3,.45,2);q('crowd_oooh',at.lean+1.5,{gain:.4,duration:1.8});M('music_sad_trombone',at.endc+.3,.35,2.4,{fadeOut:.4});
    // Act three: the warm part, then no music at all until BASIL asks its own question.
    bed('music_warm_pad',at.heart+.2,at.dogQ,1,'music',{fadeIn:1,fadeOut:1});q('clipboard_clack',at.hand+1.6,{gain:.4,duration:.5});
    bed('amb_studio_room',at.dogQ,at.find,.9);q('crowd_gasp',at.walk+1.1,{gain:.35,duration:1.45});for(let i=0;i<8;i++)q('footstep_metal',at.walk+.5+i*.47,{gain:.24,duration:.42,pan:.7-i*.09});
    q('whoosh_fast',at.confess-.4,{gain:.35,duration:.6});M('music_comedy_punctuation',at.knew+.5,.45,1.2);q('crowd_laugh',at.hard+1.5,{gain:.35,duration:1.4,fadeOut:.4});
    bed('music_warm_pad',at.find+.9,at.cutA,1,'music',{fadeIn:1,fadeOut:.2});M('music_romantic_swell',at.find+1.1,.42,5);
    q('crowd_applause_large',at.ovation-.1,{gain:.36,duration:5.4,fadeOut:1.5});q('crowd_cheer',at.ovation,{gain:.22,duration:3.3});bed('amb_arena_crowd',at.ovation,at.cutA,.4);q('crowd_applause_small',at.arms+2.4,{gain:.35,duration:3.8});
    for(let i=0;i<3;i++)q('phone_mobile_buzz',at.bee+.1+i*1.7,{gain:.16,duration:1.7,pan:.7-i*.3});
    // Five o'clock
    bed('amb_office',at.cutA,at.lobby,.8);bed('music_warm_pad',at.office,at.board+1.4,.75,'music',{fadeOut:.2});for(let i=0;i<3;i++)q('fabric_rustle',at.board+1.15+i*.4,{gain:.35,duration:.6});
    bed('music_warm_pad',at.job+.5,at.late,.85,'music');q('cup_set_down',at.name+.1,{gain:.4,duration:.6});q('clipboard_clack',at.clip+1.6,{gain:.25,duration:.5});M('music_romantic_swell',at.mate+.6,.6,5,{fadeOut:.6});
    // Monday
    bed('amb_office',at.lobby,at.black,.8,'ambience',{fadeOut:.05});bed('music_suspense_pulse',at.lobby,at.look,.6,'music',{fadeOut:.1});q('paper_rustle',at.write+.3,{gain:.45,duration:1.4});q('paper_rustle',at.write+1.5,{gain:.35,duration:1.1});
    M('music_suspense_stab',at.look+.1,.4,2.2);for(let i=0;i<4;i++)q('carton_thump',at.dogCu+.35+i*.42,{gain:.3,duration:.4});q('fabric_rustle',at.form+1.1,{gain:.35,duration:.9});M('station_comedy_bumper',at.form+1.7,.55,2.2,{fadeOut:.2});
  }
});
export default make;
