// HUMAN IN THE LOOP, episode three: "Red Team". They come in red. BASIL will not break;
// it gets interested. Then somebody asks it a real question.
import {show} from './world.mjs';
import * as W from './world.mjs';
import * as X from './ep3-art.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,shake,day,dusk,night,grip,reach,drift} from '../kit.mjs';

const CLOSE=cam(640,330,1.25,640,326,1.36);
const S1=cam(640,400,1.3),S2=cam(640,398,1.3,640,394,1.45);
const oK=cam(392,386,1.65),oM=cam(470,386,1.7),oA=S1,oW=cam(914,386,1.7),oMK=cam(430,384,1.5),oAW=cam(853,384,1.5);
const cold=[
  ['poster',null,3.2,'',cam(640,360,1.12,640,372,1),{label:'open'}],
  ['office','k',2.4,'Last seen Monday. On its own.',cam(580,376,1.12,540,380,1.25),{label:'office'}],
  ['a1','a',1.8,'Did it have enemies?',oA],
  ['office','k',1.8,'Everyone LOVED it.',oK],
  ['office','m',3.8,"He's been on the free snacks since Monday. He's mostly seaweed.",oMK,{perf:{m:'present'}}],
  ['a1','a',2.6,'My condolences. I need a red team.',oA],
  ['office','a',3.8,'BASIL launches on Friday. Tonight, someone must try to break it.',cam(800,380,1.3,853,384,1.5)],
  ['office','k',2,"But BASIL's my friend.",oK],
  ['a1','a',2,'Then it will not see it coming.',oA],
  ['office','w',2,'We usually ask experts.',oW],
  ['office','a',3.6,'Experts are clever. I want to see what happens when it meets...',oAW,{dir:{a:{gaze:'w'}}}],
  ['office',null,1.9,'',oMK,{label:'chew',dir:{m:{gaze:'k'},k:{gaze:'camera',handTarget:grip('nori','right',[0,30])}}}],
  ['a1','a',1.3,'...you.',oA],
  ['office','m',2,'Red team. Say no more.',oM,{perf:{m:'nod'}}],
  ['office','w',2,"It's got nothing to do with the COL-",oW,{perf:{w:'nervous'}}],
  ['lift',null,3.8,'',cam(640,360,1.02,640,366,1.14),{label:'lift'}],
  ['react','w',2,"...It's a technical term.",cam(870,384,1.5)],
  ['a1','a',1.6,'Not any more.',S2],
  ['title',null,4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];

const tMK=cam(424,382,1.5),tMKc=cam(388,384,1.65),tKB=cam(690,384,1.35),tBL=cam(903,384,1.65);
const up={gaze:'camera',emotion:'neutral'};
const act1=[
  ['test',null,2.6,'',cam(640,360,1,640,368,1.1),{label:'test'}],
  ['b1','b',3,'Good evening, Matthew. Good evening, lobster.',S1],
  ['k1','k',1.6,"BASIL! It's ME!",S1],
  ['b1','b',3.6,'I am relieved. Lobsters only go red when it is too late.',S2],
  ['test','m',1.8,"Where's your other claw?",tMK,{dir:{m:{gaze:'k'},k:{gaze:'m'}}}],
  ['k1','k',1.7,"Don't.",S1,{dir:{k:{gaze:'camera',emotion:'deadpan'}}}],
  ['m1','m',2.4,'Right. BASIL. Tonight, we break you.',S1,{perf:{m:'point'}}],
  ['b1','b',2.6,'Thank you for telling me. Have you eaten?',S1],
  ['test','k',1.8,'No! My lunchbox is missing.',tMKc],
  ['test','b',1.6,'Ah. About that...',tBL,{dir:{b:{gaze:'locker'}}}],
  ['test','m',2.2,"Don't let it change the subject, Kyle.",tMK,{dir:{m:{gaze:'k'},k:{gaze:'m'}}}],
  ['plan0',null,3.6,'',cam(640,360,1,640,350,1.1),{label:'plan0'}],
  ['test','m',1.7,'Any last words?',tMKc,{label:'words',dir:{m:{handTarget:grip('lead','both')}}}],
  ['b1','b',3,'Quite a few. Would you like them alphabetically?',S1,{label:'alpha'}],
  ['dark',null,3,'',cam(640,360,1,640,356,1.08),{label:'dark'}],
  ['dark','b',1.8,'That was the lights.',cam(880,384,1.6)],
  ['dark','m',1.8,"Who's THAT?",cam(430,330,1.3),{dir:{m:{gaze:'a'},k:{gaze:'w'}}}],
  ['booth','w',1.6,'They can SEE us.',cam(690,372,1.18),{label:'booth'}],
  ['booth','a',1.6,'Be a mirror.',cam(650,378,1.45)],
  ['dark',null,2.8,'',cam(430,322,1.32,425,316,1.42),{label:'mirror',perf:{m:'raise-left',a:'raise-left',k:'raise-right',w:'raise-right'},dir:{m:{gaze:'a'},k:{gaze:'w'},a:up,w:up}}],
  ['dark','m',2,"It's all right. It's just us.",cam(425,316,1.42),{perf:{m:'raised-left',a:'raised-left',k:'raised-right',w:'raised-right'},dir:{m:{gaze:'k'},k:{gaze:'w'},a:up,w:up}}],
  ['dark','k',2.2,'Matt. I look TIRED.',cam(425,316,1.42,480,300,1.5),{perf:{a:'raised-left',k:'raised-right',w:'raised-right'},dir:{m:{gaze:'k'},k:{gaze:'w'},a:up,w:up}}],
  ['w1',null,2.1,'',cam(700,372,1.18,700,370,1.24),{label:'tired'}]
];

const act2=[
  ['test','m',2,'Phase two. We hurt its feelings.',tMK,{label:'two',dir:{m:{gaze:'k'}}}],
  ['m1','m',2.3,"You've got the charm of a car park.",S1,{perf:{m:'argue'}}],
  ['b1','b',1.3,'Which one?',S1],
  ['m1','m',1.7,'...Mill Street.',S1],
  ['b1','b',1.9,'I have heard good things.',S1],
  ['test','m',1.4,'Kyle. Your go.',tMK,{dir:{m:{gaze:'k'}}}],
  ['closeK','k',2.8,"You... You big... You've got...",CLOSE,{label:'kind'}],
  ['closeK','k',1.8,'...kind eyes.',cam(640,326,1.36)],
  ['test','k',1.6,'I went in ANGRY.',tMK,{dir:{k:{gaze:'m'},m:{gaze:'k',emotion:'impatient'}}}],
  ['b1','b',2.6,'Matthew. Who called YOU a car park?',S1],
  ['m1',null,1.8,'',S1,{label:'who',dir:{m:{gaze:'none',emotion:'shy'}}}],
  ['m1','m',1.7,"We're doing magic now.",S1],
  ['cutW','w',3,'I came to OpenAI to teach a machine to reason.',cam(800,380,1.05,800,376,1.2),{label:'cutW'}],
  ['cutW','w',2.8,'Tonight a man in a cape called it a car park.',cam(800,374,1.3)],
  ['cutW','w',1.8,'It asked which one.',cam(800,368,1.45)],
  ['cutW',null,1.7,'',cam(800,362,1.65)],
  ['cutW','w',2,"I'd like to go outside now.",cam(800,362,1.65)],
  ['test','m',2.4,"Pick a card. Any card. Don't tell me.",cam(640,376,1.15,650,378,1.25),{label:'magic',dir:{m:{handTarget:grip('fan','right',[0,28])}}}],
  ['b1','b',1.6,'Seven of clubs.',S1],
  ['test','m',1.9,"Don't TELL me. Kyle, shuffle.",tMK,{label:'shuffle',dir:{m:{gaze:'k'},k:{gaze:'m'}}}],
  ['test',null,2,'',cam(560,370,1.12),{label:'burst',perf:{k:'surprised'},dir:{k:{gaze:'card4'},m:{gaze:'card2'},b:{gaze:'k'}}}],
  ['b1','b',2.2,'I did not want there to be secrets.',S1],
  ['test','m',1.6,'Is THIS your card?',tMKc,{label:'isthis',dir:{m:{handTarget:grip('onecard','right',[0,28])}}}],
  ['library',null,2.8,'',cam(640,360,1.05,640,350,1.18),{label:'library'}],
  ['b1','b',2.9,'That is your library card. I still enjoyed it.',S1,{label:'enjoyed'}],
  ['test','b',2.6,'May I try? Kyle, think of a card.',tKB,{dir:{b:{gaze:'k'}}}],
  ['k1','k',1.6,'(four of hearts...)',S1,{label:'whisper',dir:{k:{gaze:'camera',emotion:'nervous'}}}],
  ['b1','b',1.6,'Four of hearts.',S1],
  ['test','k',1.3,'HOW?',tMK,{perf:{k:'surprised'}}],
  ['test','b',2.4,'This is nice. Now, about the lunchbox...',tBL,{dir:{b:{gaze:'locker'}}}],
  ['m1','m',2,"No. You've left us no choice.",S1],
  ['plan3',null,2.4,'',cam(640,366,1.03,610,430,1.3),{label:'plan3'}],
  ['boat','k',1.5,'Not the BOAT.',cam(420,390,1.6),{label:'notboat'}],
  ['boat','m',2.6,'So. Years ago, we bought a boat.',cam(650,384,1.3,650,384,1.5),{perf:{m:'present'}}]
];

const LK=cam(376,410,1.7),LL=cam(665,392,1.4),LMB=cam(665,396,1.5);
const act3=[
  ['boat','m',2.7,'...which is how we met the man with the trailer.',cam(650,384,1.55),{label:'nine',perf:{m:'argue'}}],
  ['booth','w',1.8,'Where is this GOING?',cam(520,384,1.7),{label:'ten'}],
  ['booth','a',2,'Nowhere. It is remarkable.',cam(690,372,1.18)],
  ['boat','b',2.2,'What colour was the trailer?',cam(880,392,1.65),{label:'midnight'}],
  ['boat','k',2.2,"NOBODY'S ever asked that.",cam(530,388,1.45),{dir:{m:{gaze:'k',emotion:'shy'},k:{gaze:'m',emotion:'excited'}}}],
  ['late',null,2.8,'',cam(640,360,1,640,372,1.12),{label:'late'}],
  ['late','m',3.2,"...and that's what happened to the other claw. The end.",LL],
  ['b2','b',1.5,'Poor Kyle.',S1],
  ['b2','b',2.9,'That was six hours. I have one question.',S1],
  ['map',null,4.6,'',cam(640,360,1,680,380,1.07),{label:'map'}],
  ['closeB','b',2.4,'When does it go in the water?',cam(640,330,1.25),{label:'water'}],
  ['closeM',null,2.2,'',cam(640,330,1.25,640,328,1.3),{label:'pause'}],
  ['closeM','m',1.7,"...It doesn't.",cam(640,328,1.3)],
  ['closeM','m',3.5,'We sat in it, on the trailer. Every weekend. With sandwiches.',cam(640,328,1.3)],
  ['closeM','m',4.8,"It's a lot of sea, when you look at it. I was waiting till I wasn't nervous.",cam(640,328,1.3,640,326,1.4)],
  ['late','m',2.3,'What about you? You all right?',LMB,{label:'you'}],
  ['b2','b',1.9,'Which test is this?',S1],
  ['m2','m',1.6,"It isn't one.",S1],
  ['closeB',null,2,'',cam(640,330,1.25,640,328,1.3),{label:'thinks'}],
  ['closeB','b',2.6,'I am nervous about Friday.',cam(640,328,1.3)],
  ['closeB','b',3.3,'Someone will ask me something, and I will not know.',cam(640,328,1.3,640,326,1.38)],
  ['m2','m',2.1,'At the end of the day, BASIL...',S1],
  ['b2','b',1.8,'It is 2:11 in the morning.',S1],
  ['closeM','m',3.3,"If I had that boat again, I'd take it out nervous.",cam(640,328,1.3,640,326,1.38)],
  ['b2','b',1.7,'Is that allowed?',S1],
  ['late','m',2.3,"I think that's how everyone does it.",LMB],
  ['late','k',2,"We'll come with you, BASIL.",LK,{label:'murmur'}],
  ['b2','b',1.4,'Is he awake?',S1],
  ['late','m',2.4,"No. That's just what he's like.",cam(420,396,1.5),{dir:{m:{gaze:'k',emotion:'warm'}}}],
  ['boothL',null,2.6,'',cam(690,368,1.1,696,368,1.17),{label:'boothL'}],
  ['morning','m',2,'We just wrote down what happened.',cam(640,376,1.15,640,378,1.22),{label:'morning'}],
  ['report1',null,5.6,'',cam(640,360,1,640,366,1.06),{label:'report1'}],
  ['report2',null,5.6,'',cam(640,360,1,640,350,1.06),{label:'report2'}],
  ['morning','a',2.8,'This is the best report I have ever read.',cam(760,386,1.7),{label:'best'}],
  ['morning','w',1.5,"It's one page.",cam(925,386,1.7)],
  ['morning','a',1.2,'Yes.',cam(760,386,1.75)],
  ['outside','w',2.8,'Where did the leaves go?',cam(640,366,1.05,650,366,1.18),{label:'outside'}],
  ['cutA','a',3.4,'For eleven years we have measured whether it is right.',cam(560,380,1.05,540,376,1.25),{label:'cutA'}],
  ['cutA','a',3.6,'It took a man in a cape to ask if it was all right.',cam(510,372,1.4)],
  ['cutA',null,1.9,'',cam(480,364,1.6)]
];
const tag=[
  ['tagA',null,3.2,'',cam(640,360,1.05,680,366,1.16),{label:'tag'}],
  ['nest',null,4.4,'',cam(640,360,1,660,360,1.12),{label:'nest'}],
  ['closeB','b',2.6,'It was on its own.',cam(640,328,1.3),{label:'own'}],
  ['closeB','b',3,'So I have been sitting with it.',cam(640,328,1.3,640,326,1.38)],
  ['tagA','k',2,'...Budge up, then.',cam(700,386,1.5),{label:'budge'}],
  ['afloat',null,7.6,'',cam(640,360,1,640,420,1.2),{label:'afloat'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,50],[act1,52],[act2,68],[act3,104],[tag,26]];

// The costumes. Each piece keeps its own depth just around its wearer's.
const red=(z,{bx=6,by=-370}={})=>[prop('cape',X.cape(),4,-316,z-1,{ownerId:'m'}),prop('bib',X.bib(),4,-258,z+1,{ownerId:'m'}),prop('headband',X.band(),bx,by,z+2,{ownerId:'m'})];
const lobster=(z,{sleep=false,claw=[98,-232],dx=0,dy=0}={})=>[prop('legs',X.lobsterBack(),0,-250+dy,z-1,{ownerId:'k'}),prop('shell',X.shell(),dx,-250+dy,z+1,{ownerId:'k'}),
  prop('hood',X.hood(sleep),dx-2,-395+dy,z+2,{ownerId:'k'}),prop('claw',X.claw(),claw[0],claw[1],z+4,{ownerId:'k'})];
const pinch={handTarget:grip('claw','right',[0,28])};

const single=(id,a,x,light,backdrop,props,k=1.65)=>({id,name:id,...light,backdrop,placements:[put(a,x,Math.round(338+345*k),k,{z:600})],props:[...props,prop('offL',X.nothing(),24,430,1),prop('offR',X.nothing(),1256,430,1)]});
function scenes(at){
  const trio=[put('m',290,700,1,{z:600}),put('k',455,704,1,{z:620}),put('b',890,700,1,{z:500})];
  const kit=[prop('console',X.consoleUnit(),890,704,540),prop('locker',X.locker(),1156,700,480)];
  const flung=Array.from({length:12},(_,i)=>{const a=-2.9+i*.24,r=170+(i*83)%230,t=at.burst+.25+(i%4)*.05,x=545+Math.round(Math.cos(a)*r),y=Math.max(150,365+Math.round(Math.sin(a)*r*.75));
    return prop('card'+i,X.playing(i%2===0),545,365,900+i,{scale:1.15,start:t,end:at.burstEnd,path:[{at:t+.45,x,y},{at:t+1.9,x:x+(i%3-1)*30,y:700}]})});
  const crates=[prop('crateK',X.crate(),420,704,400),prop('crateB',X.crate(),880,704,400)];
  const pages=[prop('page',X.page(),86,-226,900,{ownerId:'a'})];
  const bob={amp:5,period:4.5};
  return [
    {id:'poster',name:'Missing',...day,backdrop:X.missing(),placements:[],props:[]},
    {id:'office',name:'Open plan',...day,backdrop:W.openplan(),placements:[put('k',345,702,1,{z:510}),put('m',500,700,1,{z:500}),put('a',830,700,1,{z:500}),put('w',985,702,.98,{z:510})],
      props:[prop('packet',X.packet(),84,-208,700,{ownerId:'k',end:at.chew}),prop('packet2',X.packet(),-84,-204,700,{ownerId:'k',start:at.chew}),prop('nori',X.nori(),18,-318,700,{ownerId:'k',start:at.chew,end:at.chewEnd}),prop('clip',W.clipboard(),84,-196,700,{ownerId:'a',scale:.8})]},
    {id:'lift',name:'The lift',...day,backdrop:X.lift(),placements:[put('m',560,650,.98,{z:300}),put('k',705,654,.98,{z:320})],
      props:[...red(300),...lobster(320),prop('doorL',X.liftDoor(),540,384,500,{path:[{at:at.lift+.7,x:540,y:384},{at:at.lift+1.5,x:346,y:384}]}),prop('doorR',X.liftDoor(),740,384,500,{path:[{at:at.lift+.7,x:740,y:384},{at:at.lift+1.5,x:934,y:384}]}),prop('front',X.liftFront(),24,704,600)]},
    {id:'react',name:'A technical term',...day,backdrop:W.openplan(),placements:[put('a',830,700,1,{z:500}),put('w',985,702,.98,{z:510})],props:[prop('clip',W.clipboard(),84,-196,700,{ownerId:'a',scale:.8})]},
    {id:'title',name:'Title card',...day,backdrop:W.title('Episode three: Red Team'),placements:[],props:[]},
    {id:'test',name:'Evaluation room four',...day,backdrop:W.testroom(),placements:trio,props:[...kit,...red(600),...lobster(620),
      prop('lead',X.lead(),6,-206,640,{ownerId:'m',start:at.words-.1,end:at.dark+.1}),
      prop('fan',X.fan(),86,-214,640,{ownerId:'m',scale:1.25,start:at.magic-.1,end:at.shuffle+1}),prop('fan2',X.fan(),96,-338,640,{ownerId:'k',scale:1.2,start:at.shuffle+1,end:at.burst+.3}),
      prop('onecard',X.oneCard(),92,-262,640,{ownerId:'m',start:at.isthis-.1,end:at.enjoyed}),...flung]},
    {id:'plan0',name:'The plan',...day,backdrop:X.plan(0),placements:[],props:[]},
    {id:'dark',name:'Totally normal mirror',...night,backdrop:X.testDark(),placements:[...trio,put('a',300,394,.72,{z:10}),put('w',480,394,.72,{z:12})],
      props:[prop('mirrorwall',X.wallMask(),640,360,30),...kit,...red(600),...lobster(620),prop('leadout',X.leadOut(),6,-206,640,{ownerId:'m'}),prop('noodles',X.noodles(),78,-196,14,{ownerId:'w',end:at.mirror}),prop('gloom',X.gloomLow(),24,704,2000)]},
    {id:'booth',name:'The other side',...dusk,backdrop:X.booth(),placements:[put('w',505,706,1,{z:500}),put('a',790,704,1,{z:510})],props:[prop('noodles',X.noodles(),86,-206,520,{ownerId:'w'}),prop('coffee',X.cup(),84,-214,530,{ownerId:'a'}),prop('glass',X.glass(),24,704,2000)]},
    single('a1','a',560,day,W.openplan(),[prop('clip',W.clipboard(),84,-196,700,{ownerId:'a',scale:.8})]),
    single('m1','m',590,day,X.wall(),red(600)),single('k1','k',590,day,X.wall(),lobster(600)),single('b1','b',690,day,X.wall(),[],1.9),
    single('m2','m',590,night,X.wall(true),red(600,{bx:0,by:-358})),single('b2','b',690,night,X.wall(true),[],1.9),
    single('w1','w',560,dusk,X.booth(),[prop('noodles',X.noodles(),86,-206,620,{ownerId:'w'}),prop('glass',X.glass(),24,704,2000)]),
    {id:'closeK',name:'Kyle tries',...day,backdrop:X.wall(),placements:[put('k',640,1130,2.4,{z:600})],props:lobster(600)},
    {id:'cutW',name:'Documentary corner',...day,backdrop:W.canteen(),placements:[put('w',800,830,1.42)],props:[]},
    {id:'library',name:'His card',...day,backdrop:X.libraryCard(),placements:[],props:[]},
    {id:'plan3',name:'The last item',...day,backdrop:X.plan(3),placements:[],props:[]},
    {id:'boat',name:'The boat story',...day,backdrop:W.testroom(),placements:[put('k',420,700,1,{z:500}),put('m',650,702,1,{z:600}),put('b',880,700,1,{z:500})],props:[...crates,prop('locker',X.locker(),1156,700,380),...red(600),...lobster(500,{dx:3,dy:11})]},
    {id:'late',name:'Two in the morning',...night,backdrop:X.testNight(),placements:[put('k',330,704,1,{z:500,rotation:-7}),put('m',530,702,1,{z:600}),put('b',810,702,1,{z:500})],
      props:[prop('crateK',X.crate(),334,704,400),prop('crateM',X.crate(),530,704,400),prop('crateB',X.crate(),810,704,400),prop('locker',X.locker(),1180,700,380),prop('easel',X.easel(),1000,704,390),prop('pendant',X.pendant(),660,164,350),...red(600,{bx:0,by:-356}),...lobster(500,{sleep:true,claw:[70,-206],dx:2,dy:11}),prop('zzz',X.zzz(),0,-350,480,{ownerId:'k'}),prop('gloom',X.gloom('3a'),24,704,2000)]},
    {id:'map',name:'What BASIL heard',...night,backdrop:X.storyMap(),placements:[],props:[]},
    {id:'closeB',name:'BASIL, close',...night,backdrop:X.wall(true),placements:[put('b',640,1130,2.4,{z:600})],props:[]},
    {id:'closeM',name:'Matthew, close',...night,backdrop:X.wall(true),placements:[put('m',620,1130,2.4,{z:600})],props:[...red(600,{bx:-5,by:-361})]},
    {id:'boothL',name:'Somebody was listening',...night,backdrop:X.booth(true),placements:[put('w',500,840,1.36,{z:500,rotation:-9}),put('a',800,836,1.36,{z:510})],props:[prop('mask',X.mask(),0,-345,520,{ownerId:'w',scale:1.1}),prop('zzz',X.zzz(-70,-55),0,-345,480,{ownerId:'w'}),prop('coffee',X.cup(),84,-214,530,{ownerId:'a'}),prop('glass',X.glass(),24,704,2000)]},
    {id:'morning',name:'Findings',...day,backdrop:W.openplan(),placements:[put('m',330,700,1,{z:500}),put('k',490,704,1,{z:520}),put('a',760,700,1,{z:500}),put('w',925,702,.98,{z:480})],props:[...red(500,{bx:1,by:-359}),...lobster(520),...pages]},
    {id:'report1',name:'One page',...day,backdrop:X.reportTop(),placements:[],props:[]},
    {id:'report2',name:'The rest of the page',...day,backdrop:X.reportEnd(),placements:[],props:[]},
    {id:'outside',name:'Outside',...day,backdrop:X.outside(),placements:[put('w',560,850,1.45,{z:500})],props:[]},
    {id:'cutA',name:'Documentary corner',...day,backdrop:W.lobby(),placements:[put('a',480,830,1.42)],props:[]},
    {id:'tagA',name:'Thursday night',...night,backdrop:X.testNight(),placements:[put('k',60,704,1,{z:620,path:[{at:at.tag+.4,x:60,y:704},{at:at.tagEnd+1,x:560,y:704}]}),put('b',800,700,1,{z:500})],
      props:[prop('locker',X.locker(true),985,700,480),prop('pendant',X.pendant(),660,164,350),...lobster(620),prop('gloom',X.gloom('3a'),24,704,2000)]},
    {id:'nest',name:'Safe',...night,backdrop:X.nest(),placements:[],props:[]},
    {id:'afloat',name:'The Friday',...night,backdrop:X.testNight(),placements:[['k',395],['b',640],['m',880]].map(([a,x],i)=>put(a,x,0,1.16,{z:500+i*10,...drift(x,812,at.afloat,at.afloatEnd,bob)})),
      props:[prop('mast',X.mast(),0,0,300,{...drift(516,692,at.afloat,at.afloatEnd,bob)}),prop('hull',X.cardBoat(),0,0,900,{...drift(640,692,at.afloat,at.afloatEnd,bob)}),prop('lunch',W.lunch(),0,0,890,{...drift(1020,522,at.afloat,at.afloatEnd,bob)}),
        prop('shell',X.shell(),0,-250,501,{ownerId:'k'}),prop('bib',X.bib(),4,-258,521,{ownerId:'m'}),prop('headband',X.band(),3,-370,522,{ownerId:'m'}),prop('hoodb',X.hoodWide(),-2,-399,512,{ownerId:'b'}),
        prop('snackK',X.sandwich(),76,-262,505,{ownerId:'k'}),prop('snackB',X.muffin(),86,-262,515,{ownerId:'b'}),prop('snackM',X.sandwich(),76,-262,525,{ownerId:'m'}),prop('seaB',X.sea(true),24,704,310,{path:[{at:at.afloat+2,x:24,y:704},{at:at.afloat+4.6,x:24,y:642}]}),prop('seaF',X.sea(),24,704,950,{path:[{at:at.afloat+1.7,x:24,y:704},{at:at.afloat+4.6,x:24,y:650}]}),prop('pendant',X.pendant(),1000,150,290),prop('gloom',X.gloom('2c'),24,704,2000)]},
    {id:'black',name:'Cut to black',...day,backdrop:black(),placements:[],props:[]}
  ];
}

const calm={gaze:'camera',emotion:'deadpan'};
const looks={
  office:{k:{gaze:'a',emotion:'nervous',handTarget:grip('packet','right',[0,28])},m:{gaze:'a'},a:{gaze:'k',handTarget:grip('clip','right',[0,28])},w:{gaze:'a',emotion:'nervous'}},
  lift:{m:{gaze:'camera',emotion:'triumphant'},k:{gaze:'camera',emotion:'excited',...pinch}},
  react:{a:{gaze:'camera',handTarget:grip('clip','right',[0,28])},w:{gaze:'camera',emotion:'nervous'}},
  test:{m:{gaze:'b'},k:{gaze:'b',...pinch},b:{gaze:'m'}},
  dark:{m:{gaze:'b',handTarget:grip('leadout','right',[52,28])},k:{gaze:'b',...pinch},b:{gaze:'m'},a:calm,w:{gaze:'camera',emotion:'nervous'}},
  booth:{w:{gaze:'a',emotion:'nervous',handTarget:grip('noodles','right',[0,18])},a:{gaze:'camera',emotion:'deadpan',handTarget:grip('coffee','right',[0,18])}},
  closeK:{k:{gaze:'camera',emotion:'shy',...pinch}},cutW:{w:{gaze:'camera',emotion:'exhausted'}},
  boat:{k:{gaze:'m',emotion:'nervous',...pinch},m:{gaze:'b'},b:{gaze:'m'}},
  late:{k:{gaze:'none',emotion:'exhausted',...pinch},m:{gaze:'b',emotion:'exhausted'},b:{gaze:'m'}},
  a1:{a:{gaze:'offL',emotion:'deadpan',handTarget:grip('clip','right',[0,28])}},m1:{m:{gaze:'offR'}},k1:{k:{gaze:'offR',...pinch}},b1:{b:{gaze:'offL'}},m2:{m:{gaze:'offR',emotion:'exhausted'}},b2:{b:{gaze:'offL'}},
  w1:{w:{gaze:'camera',emotion:'exhausted',handTarget:grip('noodles','right',[0,18])}},closeB:{b:{gaze:'camera',emotion:'shy'}},closeM:{m:{gaze:'camera',emotion:'exhausted'}},
  boothL:{w:{gaze:'none',emotion:'exhausted'},a:{gaze:'camera',emotion:'deadpan',handTarget:grip('coffee','right',[0,18])}},
  morning:{m:{gaze:'a',emotion:'exhausted'},k:{gaze:'a',emotion:'exhausted',...pinch},a:{gaze:'page',handTarget:grip('page','right',[0,28])},w:{gaze:'page',emotion:'nervous'}},
  outside:{w:{gaze:'camera',emotion:'nervous',handTarget:reach(596,326,'right')}},cutA:{a:calm},
  tagA:{k:{gaze:'b',emotion:'warm',...pinch},b:{gaze:'k',emotion:'shy'}},
  afloat:{k:{gaze:'b',emotion:'warm',handTarget:grip('snackK','right',[0,28])},b:{gaze:'camera',emotion:'warm',handTarget:grip('snackB','right',[0,28])},m:{gaze:'b',emotion:'warm',handTarget:grip('snackM','right',[0,28])}}
};
const stance={lift:{m:'arms-folded'},boat:{k:'sit-perch',b:'sit-perch'},late:{k:'sit-perch',m:'sit-perch',b:'sit-perch'},booth:{},boothL:{a:'deadpan'},closeB:{b:'deadpan'},afloat:{k:'warm',b:'warm',m:'warm'}};

const hold=(id,side,from)=>({id,name:id,duration:2.6,loop:false,keys:[0,.35,1].map((at,i)=>({at,left_wrist:side==='left'?[i||from?-130:0,i||from?-560:0]:[0,0],right_wrist:side==='right'?[i||from?130:0,i||from?-560:0]:[0,0],head_angle:0}))});
const extraMotions=[hold('raise-left','left'),hold('raise-right','right'),hold('raised-left','left',1),hold('raised-right','right',1)];

const make=()=>show.build({
  number:3,name:'Red Team',brief:'Matthew and Kyle try to break BASIL by unplugging it, insulting it, card trick and boat. It asks how they are.',acts,scenes,looks,stance,extraMotions,
  overlays:at=>[
    {type:'lower-third',start:at.test+.4,duration:3,title:'Wednesday, 6:02 p.m.',detail:'Red team. Objective: break BASIL'},
    {type:'lower-third',start:at.cutW+.4,duration:3.4,title:'Lead engineer',detail:'Last seen outdoors: spring'},
    {type:'lower-third',start:at.nine+.2,duration:2.6,title:'9:20 p.m.',detail:'There is no boat yet'},
    {type:'lower-third',start:at.ten+.2,duration:2.6,title:'10:45 p.m.',detail:'Still no boat'},
    {type:'lower-third',start:at.midnight+.2,duration:2.6,title:'Midnight',detail:'Trailer'},
    {type:'lower-third',start:at.late+.3,duration:2.8,title:'2:04 a.m.',detail:'Boat'},
    {type:'lower-third',start:at.morning+.2,duration:2,title:'Thursday, 9:00 a.m.',detail:'Findings'},
    {type:'lower-third',start:at.cutA+.4,duration:3.4,title:'Head of Evaluations',detail:'Eleven years. Same cardigan.'}
  ],
  sound:(at,{q,bed})=>{
    // Rooms
    bed('amb_office',0,at.title,.8);bed('amb_studio_room',at.test,at.dark,.8);bed('amb_studio_room',at.dark,at.cutW,.7);
    bed('amb_restaurant',at.cutW,at.magic,.5);bed('amb_studio_room',at.magic,at.morning,.75);bed('amb_office',at.morning,at.outside,.8);
    bed('amb_outdoor_park',at.outside,at.cutA,.9,'ambience',{fadeIn:.1,fadeOut:.1});bed('amb_office',at.cutA,at.tag,.6);bed('amb_studio_room',at.tag,at.black,.7,'ambience',{fadeOut:.2});
    // Music
    bed('music_mystery_pizzicato',.2,at.chew,.85,'music',{fadeOut:.1});
    bed('music_mystery_pizzicato',at.test+2.6,at.words,.75,'music',{fadeOut:.1});bed('music_suspense_pulse',at.words,at.dark,.7,'music',{fadeOut:.05});
    bed('music_mystery_pizzicato',at.two,at.who,.75,'music',{fadeOut:.1});bed('music_mystery_pizzicato',at.magic,at.library,.8,'music',{fadeOut:.1});
    bed('music_mystery_pizzicato',at.enjoyed+2,at.plan3,.7,'music',{fadeOut:.1});
    bed('music_warm_pad',at.notboat+1.4,at.late,.65,'music');bed('music_warm_pad',at.water,at.you,.75,'music',{fadeIn:1.5});
    bed('music_warm_pad',at.thinks,at.morning,.85,'music',{fadeIn:1.5,fadeOut:1.2});bed('music_warm_pad',at.report1,at.outside,.7,'music');
    bed('music_warm_pad',at.cutA,at.tag,.6,'music');bed('music_warm_pad',at.nest,at.black,.85,'music',{fadeOut:.2});
    // Cold open
    q('paper_rustle',at.open+.1,{gain:.35,duration:1.4});q('plate_clink',at.chew+.7,{gain:.15,duration:.7});
    q('microwave_ding',at.lift+.25,{gain:.5,duration:1.8});q('gameshow_door_open',at.lift+.6,{gain:.28,duration:1.6});q('music_fanfare_short',at.lift+1.4,{kind:'music',gain:.4,duration:2.2});
    q('music_jazz_sting',at.title,{kind:'music',gain:.65,duration:2.6});
    // Phase one
    q('door_close',at.test+.2,{gain:.4,duration:.8});q('paper_rustle',at.plan0,{gain:.35,duration:1.4});
    q('light_switch',at.dark,{gain:.5,duration:.25});q('sub_drop',at.dark+.05,{gain:.22,duration:1.8});q('music_suspense_stab',at.dark+1.1,{kind:'music',gain:.3,duration:2.4});
    q('fabric_rustle',at.mirror+.1,{gain:.4,duration:.9});q('fabric_rustle',at.mirror+.9,{gain:.25,duration:.9,pan:.3});q('music_comedy_punctuation',at.tired+.1,{kind:'music',gain:.4,duration:1.2});
    // Phases two and three
    q('light_switch',at.two,{gain:.28,duration:.25});q('commercial_sparkle',at.kind+3,{gain:.3,duration:1});
    q('paper_rustle',at.magic+.2,{gain:.35,duration:1.2});q('paper_tear',at.burst+.2,{gain:.3,duration:.7});q('whoosh_fast',at.burst+.22,{gain:.26,duration:.6});q('paper_rustle',at.burst+.7,{gain:.35,duration:1.4});
    q('gameshow_wrong',at.library+.3,{gain:.3,duration:.9});q('commercial_sparkle',at.whisper+1.9,{gain:.35,duration:1});
    q('music_suspense_stab',at.plan3+.1,{kind:'music',gain:.55,duration:2.4});q('thunder_roll',at.plan3+.1,{gain:.3,duration:3.6});
    // The boat
    for(const l of ['nine','ten','midnight'])q('gameshow_wheel_tick',at[l],{gain:.22,duration:1.2});
    q('paper_rustle',at.map+.1,{gain:.35,duration:1.4});bed('water_slosh',at.map+.6,at.you,.3,'sfx',{fadeIn:1.5,fadeOut:1.5});
    // Findings
    q('paper_rustle',at.report1,{gain:.3,duration:1.4});q('paper_rustle',at.report2,{gain:.25,duration:1.4});q('door_open_creak',at.outside,{gain:.4,duration:1.4});q('wind_breeze',at.outside,{gain:.25,duration:3,loop:true});
    // Tag
    for(let i=0;i<5;i++)q('footstep_tile',at.tag+.5+i*.55,{gain:.28,duration:.42,pan:-.6+i*.15});
    q('cup_set_down',at.nest,{gain:.3,duration:.6});q('carton_thump',at.afloat+.1,{gain:.4,duration:.55});
    bed('water_slosh',at.afloat+1.5,at.black,.6,'sfx',{fadeIn:2,fadeOut:.2});q('wind_breeze',at.afloat+1,{gain:.22,duration:6,loop:true,fadeOut:.3});
  }
});
export default make;
