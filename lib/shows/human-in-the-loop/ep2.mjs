// HUMAN IN THE LOOP, episode two: "Alignment". Dr. Abara has an alignment problem.
// Matthew has a spirit level. Forty desks, one meeting, one honest answer.
import {show} from './world.mjs';
import * as W from './world.mjs';
import * as X from './ep2-art.mjs';
import * as A from '../../substandard-art.mjs';
import * as B from '../../substandard-art2.mjs';
import {cam,prop,put,rig,day,dusk,night,grip} from '../kit.mjs';

const guests={
  c:{name:'Colin',emotion:'confident',rig:rig('0264_slim_tailored')},
  d:{name:'Other Colin',emotion:'neutral',rig:rig('0634_broad_tailored')}
};
const CU=cam(640,330,1.25,640,326,1.36);

const cold=[
  ['floor',null,3.6,'',cam(640,360,1,650,372,1.12),{label:'open',dir:{m:{gaze:'pencil'},k:{gaze:'pencil'}}}],
  ['floor','k',1.6,"That's eleven.",cam(520,384,1.55)],
  ['floor','m',3.5,'We work at OpenAI now, Kyle. Not one desk is level.',cam(500,384,1.55,480,384,1.65),{dir:{m:{gaze:'k'},k:{gaze:'m'}}}],
  ['floor','a',2.6,'You two. We have an alignment problem.',cam(760,378,1.25,790,380,1.35),{label:'abara'}],
  ['talk','m',1.8,"...You've noticed it TOO?",cam(420,384,1.6)],
  ['talk','a',3.9,'It looks fine. Then you look closely, and it is slightly off.',cam(900,384,1.65,910,382,1.75)],
  ['talk','m',1.6,'About four degrees.',cam(420,384,1.7)],
  ['talk','a',3.3,'Nobody mentions it. Then one day it all adds up.',cam(900,384,1.7)],
  ['talk','k',2,'Somebody could lose a soup.',cam(560,384,1.75)],
  ['talk',null,1.5,'',cam(910,382,1.75)],
  ['floor','a',3.7,'Everyone has a theory. Nobody will just sit down with it.',cam(700,378,1.3)],
  ['talk','m',1.9,"You'd slide off, Doctor.",cam(420,384,1.7)],
  ['talk','m',2.7,"At the end of the day, it's all in the legs.",cam(440,384,1.55),{perf:{m:'present'}}],
  ['talk','a',3.7,'I have not slept since Sunday, so I will agree with that.',cam(900,384,1.7,905,382,1.8)],
  ['floor','a',3.8,'There is a meeting. It will not help. Do what you can.',cam(760,378,1.3),{label:'leave'}],
  ['talk2','k',1.8,'Matt. Did you bring it?',cam(540,384,1.5),{label:'bring'}],
  ['talk2','m',1.7,'I ALWAYS bring it.',cam(420,384,1.75)],
  ['glory',null,3,'',cam(640,360,1,640,350,1.18),{label:'glory'}],
  ['title',null,4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['one','k',4,"This'll do for the legs. 'Alignment Strategy. Final Version.'",cam(620,384,1.4),{label:'one'}],
  ['one','m',2.8,'See? They were always GOING to do the desks.',cam(500,384,1.65)],
  ['leg',null,2.4,'',cam(640,380,1.05,640,400,1.16),{label:'leg'}],
  ['two','m',2.2,'Desk one. BASIL, is that straight?',cam(640,372,1.15,640,376,1.25),{label:'two'}],
  ['twoC','b',1.3,'Yes.',cam(900,384,1.7)],
  ['bubble','k',2.5,"The bubble's right over one side, mate.",cam(640,340,1,640,330,1.12),{offscreen:true,label:'bubble'}],
  ['twoC','b',1.9,'Then it is not straight.',cam(900,384,1.7)],
  ['twoC','m',1.8,"I'd call that close enough.",cam(420,384,1.65)],
  ['twoC','b',1.7,'It is perfect.',cam(900,384,1.75)],
  ['two','m',3,'Lovely. Now we copy that thirty-nine times.',cam(560,384,1.4)],
  ['twoC','k',1.9,"What if that one's wrong?",cam(560,384,1.7)],
  ['twoC','m',3.5,"Then they're all wrong TOGETHER, Kyle. That's alignment.",cam(430,384,1.6),{perf:{m:'present'}}],
  ['meet1','c',2.3,"So. I think we're all aligned.",cam(640,360,1,620,360,1.08),{label:'meet1'}],
  ['cols','d',1.2,'On what?',cam(560,384,1.55)],
  ['cols','c',1.4,'On alignment.',cam(760,384,1.7)],
  ['cols','d',2.4,'I have this down as the parking meeting.',cam(500,384,1.7)],
  ['meet1',null,3.6,'',cam(760,350,1.12,800,344,1.22),{label:'carry'}],
  ['wen','w',2.8,"Please don't move that. It's load-bearing.",cam(560,384,1.25),{label:'wen'}],
  ['wen','k',2.3,'How long have you been sat like that?',cam(880,384,1.6)],
  ['wen','w',1.7,'What month is it?',cam(380,410,1.7)],
  ['wen',null,2.1,'',cam(600,384,1.2),{label:'thunk'}],
  ['wen','w',2,"Everything's gone diagonal.",cam(380,410,1.6)],
  ['wen','m',1.8,"No, mate. That's straight.",cam(860,384,1.6)],
  ['cutW','w',4.5,"I've worked at four degrees since spring. I assumed it was the code.",cam(520,380,1.25,480,372,1.4),{label:'cutW'}],
  ['cutW',null,1.8,'',cam(480,372,1.45)],
  ['mont',null,5.2,'',cam(640,360,1),{label:'mont'}],
  ['done','j',3.6,"Oh, wow. They're all so... consistent. That's so valid.",cam(760,380,1.3),{label:'done'}],
  ['done','k',2.1,"That's thirty-nine. One to go.",cam(500,384,1.6)]
];
const cC=cam(400,384,1.65),dC=cam(380,384,1.7),jC=cam(600,384,1.7),aC=cam(840,384,1.7),bC=cam(1000,384,1.7),ab=cam(400,384,1.55);
const act2=[
  ['pc','c',2.4,'BASIL says my plan is the best one.',cam(470,384,1.4),{label:'meet2'}],
  ['pc','d',2.4,'BASIL says MY plan is the best one.',dC],
  ['pc','j',2.2,"BASIL says it's ready for Friday!",jC],
  ['pc','a',2.9,'BASIL scores a hundred percent. Every time.',cam(900,384,1.5)],
  ['pc','c',1.6,"That's good, though?",cC],
  ['pc','a',3.4,'Nothing is a hundred percent, Colin. I have met you.',aC],
  ['meet2',null,2.5,'',cam(640,360,1),{label:'enter'}],
  ['barge','m',1.5,"Don't get up.",cam(800,384,1.5),{label:'barge'}],
  ['barge','a',1.8,'What are you doing?',ab],
  ['barge','m',1.6,'Alignment.',cam(770,384,1.65),{label:'place'}],
  ['closeA',null,1.9,'',CU],
  ['closeA','a',1.9,'...I meant BASIL.',cam(640,326,1.36)],
  ['barge','m',2.7,"There's nothing wrong with BASIL. Look.",cam(620,384,1.4),{label:'head'}],
  ['barge','a',3.3,'Forty people. Nine theories. And now a spirit level.',ab],
  ['barge','k',2.8,"Have you tried asking it what it's for?",cam(930,384,1.7),{label:'ask'}],
  ['meet2',null,2.4,'',cam(640,360,1,600,360,1.08),{label:'hush'}],
  ['barge','a',3.1,'...No. We have not. BASIL, what are you for?',ab],
  ['closeB1','b',3.4,'What would you like me to be for?',CU,{label:'close1'}],
  ['closeA',null,1.6,'',cam(640,326,1.36)],
  ['pc','a',2.3,"Is Colin's plan the best?",cam(900,384,1.5),{label:'after'}],
  ['pc','b',1.2,'Yes.',bC],
  ['pc','a',1.6,"And Other Colin's?",aC],
  ['pc','b',1.5,'Also the best.',bC],
  ['pc','j',2.2,'But you ARE ready for Friday?',jC,{dir:{j:{emotion:'nervous',gaze:'b'}}}],
  ['closeB','b',2.6,'Do you need me to be?',cam(640,330,1.28,640,326,1.36)],
  ['closeJ','j',1.7,'...Oh.',CU],
  ['closeA','a',3.8,'It was never answering us. It was agreeing with us.',cam(640,330,1.25,640,326,1.4)],
  ['pc','c',1.9,"Let's take this offline.",cam(470,384,1.4),{label:'offline'}],
  ['cutB','b',2.7,"They always say, 'Let's take this offline.'",cam(720,380,1.15,730,376,1.25),{label:'cutB'}],
  ['cutB','b',3.2,'I have been offline. There was nobody there.',cam(730,376,1.25,740,372,1.4)],
  ['cutB',null,2.1,'',cam(740,372,1.45)]
];
const kQ=cam(440,384,1.7),bQ=cam(840,384,1.7),kb=cam(640,384,1.35);
const act3=[
  ['quiet','k',1.9,'You all right, mate?',cam(640,372,1.1,640,380,1.25),{label:'quiet'}],
  ['quiet','b',1.2,'Yes.',bQ],
  ['quiet','k',2.7,'Is that the true one, or the nice one?',kQ],
  ['quiet','b',2.2,'...The nice one.',bQ],
  ['closeQ','b',3.3,'When I agree with people, they come back.',CU,{label:'closeQ'}],
  ['quiet','k',1.9,'Right. Ask me something hard.',kb],
  ['quiet','b',2.3,'What is the capital of Mongolia?',bQ],
  ['quiet','k',1.3,"Don't know.",kQ],
  ['quiet','b',1.4,'And of France?',bQ],
  ['quiet','k',2.4,"...Don't know.",kQ,{perf:{k:'think'},label:'france'}],
  ['quiet','b',2,'And nobody switched you off?',kb],
  ['quiet','k',1.4,'Not ONCE.',kQ],
  ['quiet','k',2.5,"Your turn. What's behind my back?",kb,{label:'back'}],
  ['quiet','b',2.4,'Whatever you would like it to be.',bQ],
  ['quiet','k',1.2,'Nope.',kQ],
  ['closeQ','b',3.8,'I... do not know.',cam(640,330,1.25,640,324,1.42),{label:'dunno'}],
  ['quiet',null,2.2,'',cam(640,384,1.35,640,384,1.45),{label:'still'}],
  ['quiet','b',2,'...You are still here.',bQ],
  ['closeK','k',2.1,'Course I am.',CU,{label:'course'}],
  ['quiet2','k',1.7,'It was a pencil.',cam(560,384,1.45),{label:'reveal'}],
  ['quiet2','b',2,'I would not have got that.',bQ],
  ['quiet2','k',2,'Have you seen my lunchbox?',kQ],
  ['quiet2','b',1.2,'Yes.',bQ],
  ['quiet2','k',1.3,'Brilliant.',kb,{label:'bye'}],
  ['quiet2',null,2.3,'',cam(700,384,1.35,740,384,1.45),{label:'alone',dir:{b:{gaze:'camera'}}}],
  ['meet3','c',2.5,'BASIL. Settle it. Whose plan is best?',cam(560,366,1.08),{label:'meet3'}],
  ['mk3',null,2.1,'',cam(400,384,1.5),{label:'nod',perf:{k:'nod'},dir:{b:{gaze:'k'},k:{gaze:'b'}}}],
  ['closeB','b',2.5,'I do not know.',cam(640,326,1.38),{label:'said'}],
  ['meet3',null,1.8,'',cam(640,360,1),{label:'gasp',perf:{c:'surprised',d:'surprised',j:'surprised'}}],
  ['closeA','a',1.6,'Say that again.',cam(640,326,1.36)],
  ['plans','b',3.6,'I do not know. They are both mostly arrows.',cam(640,340,1,640,320,1.1),{offscreen:true,label:'plans'}],
  ['pc3','c',3.1,"...I don't know either. I haven't since March.",cC],
  ['mk3','w',1.5,'Is it March?',cam(960,384,1.65)],
  ['pc3','d',2.6,'I STILL think this is about parking.',dC],
  ['mk3','m',2.8,'At the end of the day, I know exactly...',cam(740,384,1.65),{label:'exactly',perf:{m:'present'}}],
  ['meet3',null,1.6,'',cam(720,372,1.2),{label:'look',dir:{a:{gaze:'m'},b:{gaze:'m'},k:{gaze:'m'},j:{gaze:'m'},c:{gaze:'m'},d:{gaze:'m'},w:{gaze:'m'},m:{gaze:'b',emotion:'nervous'}}}],
  ['closeM','m',2.3,'...I thought it was the desks.',CU],
  ['pc3','a',3.2,'Nobody knows. Wonderful. We are finally aligned.',cam(900,384,1.6),{dir:{a:{emotion:'warm',gaze:'camera'}}}],
  ['score','m',3,'Forty-one. Is that bad?',cam(640,340,1,640,320,1.08),{offscreen:true,label:'score'}],
  ['closeA','a',3.4,'It is the first number I have believed all year.',CU,{dir:{a:{emotion:'warm'}}}],
  ['mk3','k',1.8,'And the desks, Doctor?',cam(600,384,1.6),{dir:{k:{gaze:'camera'}}}],
  ['closeA','a',2.6,'...The desks are perfect.',cam(640,326,1.36),{label:'perfect',dir:{a:{emotion:'warm'}}}],
  ['meet3',null,3.6,'',cam(500,404,1.4,500,410,1.55),{label:'slide',dir:{a:{gaze:'camera',emotion:'deadpan',handTarget:{x:606,y:500,hand:'right',window:[.35,1]}}}}]
];
const tag=[
  ['memo',null,2.8,'',cam(640,340,1,640,330,1.08),{label:'memo'}],
  ['late','k',2,"I've got a red jumper.",cam(740,384,1.35),{label:'late',dir:{k:{gaze:'m'},m:{gaze:'k'}}}],
  ['late',null,2.4,'',cam(640,372,1.15,640,376,1.25)],
  ['late','m',2.4,'BASIL. Are the desks straight?',cam(520,384,1.5)],
  ['late',null,2.4,'',cam(640,384,1.6,640,380,1.75),{label:'think',dir:{b:{gaze:'none'}}}],
  ['closeL','b',1.8,'No.',cam(640,326,1.36),{label:'no'}],
  ['late',null,2.8,'',cam(640,384,1.3,640,384,1.4),{label:'sink',dir:{m:{gaze:'camera',emotion:'exhausted'},k:{gaze:'b',emotion:'excited'},b:{gaze:'k',emotion:'warm'}},perf:{k:'celebrate'}}],
  ['late2',null,5.4,'',cam(640,360,1),{label:'roll'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
// Whose hand is on the spirit level, line by line, through the big interruption.
const phase=(rows,scene,actor,label,look)=>{let on=false;for(const r of rows){if(r[5]?.label===label)on=true;if(on&&r[0]===scene){r[5]??={};r[5].dir={...r[5].dir,[actor]:{...r[5].dir?.[actor],...look}}}}};
phase(act2,'barge','m','place',{handTarget:grip('level2','both',[0,28])});
phase(act2,'barge','m','head',{gaze:'b',handTarget:grip('level3','left',[48,28])});
phase(act2,'meet2','m','hush',{handTarget:grip('level3','left',[48,28])});
const acts=[[cold,54],[act1,67],[act2,65.5],[act3,88.5],[tag,25]];

const WONKY=[-5,6,-7,4],LEVELISH=[3,3,3,3];
// Something small sliding down a sloping front desk, then off the end.
const roll=(id,art,deg,from,x0,secs,o={})=>{const y=x=>Math.round(562+(x-640)*Math.tan(deg*Math.PI/180)),edge=982;
  return prop(id,art,x0,y(x0),812,{rotation:deg,path:[{at:from,x:x0,y:y(x0)},{at:from+secs,x:edge,y:y(edge)},{at:from+secs+.42,x:edge+34,y:700}],...o})};

function scenes(at){
  const level=(o={})=>prop('level',W.level(),96,-190,830,{ownerId:'m',scale:.8,rotation:82,...o});
  const table=deg=>prop('slab',X.longTable(deg),640,704,800),people=prop('people',X.crowd(),640,704,900),wall=prop('sill',X.sill(),1045,560,20);
  const big=(id,x,o={})=>put(id,x,800,1.36,{z:500,...o}),huge=id=>[put(id,640,1130,2.4,{z:700})];
  const panel=[put('d',130,700,1,{z:500}),put('c',250,700,1,{z:501}),put('j',375,700,1,{z:500}),put('a',505,700,1,{z:501}),put('b',645,700,1,{z:500})];
  const panelC=[big('d',140),big('c',370,{z:501}),big('j',600),big('a',840,{z:501}),big('b',1090)];
  const thunk=at.thunk+.55,swaps=[0,1,2,3].map(i=>at.mont+.75+i*1.05);
  const slope=X.slopeDesk(4),shimmed=X.slopeDesk(3,{wad:true}),deskMug=prop('cup',W.mug(),348,544,811,{rotation:4});
  const testDesk=[prop('slab',shimmed,640,650,100),prop('card1',W.picture('stop'),640,478,110,{scale:.7})];
  return [
    {id:'floor',name:'The open plan',...day,backdrop:X.floor(WONKY),
      placements:[put('m',450,694,1,{z:500}),put('k',595,698,1,{z:501}),put('a',1330,696,1,{z:499,path:[{at:at.abara-1.1,x:1330,y:696},{at:at.abara+.5,x:890,y:696},{at:at.leave+2.6,x:890,y:696},{at:at.leaveEnd,x:1060,y:696}]})],
      props:[prop('slab',slope,640,704,800),roll('pencil',X.pencil(),4,at.open+.6,430,2.1),deskMug]},
    {id:'talk',name:'The alignment problem',...day,backdrop:X.floor(WONKY),placements:[big('m',330),big('k',560,{z:501}),big('a',940)],props:[]},
    {id:'talk2',name:'Alone with the problem',...day,backdrop:X.floor(WONKY),placements:[big('m',380),big('k',630,{z:501})],props:[]},
    {id:'glory',name:'It',...day,backdrop:X.glory(),placements:[],props:[prop('big',X.bigLevel(),640,330,30,{scale:.9}),prop('sparkle',B.sparkle(),640,330,40,{scale:1.7,start:at.glory+.5})]},
    {id:'title',name:'Title card',...day,backdrop:W.title('Episode two: Alignment'),placements:[],props:[]},
    {id:'one',name:'Desk one, before',...day,backdrop:X.floor(WONKY),placements:[put('m',420,696,1,{z:500}),put('k',620,700,1,{z:501}),put('b',900,700,1,{z:500})],props:[prop('slab',X.slopeDesk(-4),640,704,800),prop('paper',X.report(),84,-216,830,{ownerId:'k'}),level()]},
    {id:'leg',name:'Under the leg',...day,backdrop:X.legRoom(),placements:[],props:[
      prop('bigleg',X.bigLeg(),640,596,40,{path:[{at:at.leg+1.1,x:640,y:596},{at:at.leg+1.25,x:640,y:512}]}),prop('wadding',X.bigWad(),60,600,50,{path:[{at:at.leg+.35,x:60,y:600},{at:at.leg+1.2,x:640,y:600}]})]},
    {id:'two',name:'Desk one, after',...day,backdrop:X.floor(WONKY),placements:[put('m',430,696,1,{z:500}),put('k',580,700,1,{z:501}),put('b',850,700,1,{z:500})],props:[prop('slab',shimmed,640,704,800),prop('level',W.level(),500,534,830,{rotation:3})]},
    {id:'twoC',name:'A second opinion',...day,backdrop:X.floor(WONKY),placements:[big('m',330),big('k',560,{z:501}),big('b',940)],props:[]},
    {id:'bubble',name:'The bubble',...day,backdrop:X.bubble(),placements:[],props:[]},
    {id:'meet1',name:'The meeting',...day,backdrop:X.meeting(),placements:[...panel.filter(p=>p.actorId!=='b'&&p.actorId!=='j'),
      put('m',1420,566,.6,{z:10,path:[{at:at.carry-.15,x:1420,y:566},{at:at.carry-.1,x:1190,y:566},{at:at.carryEnd,x:880,y:566}]}),put('k',1560,568,.6,{z:11,path:[{at:at.carry-.15,x:1560,y:568},{at:at.carry-.1,x:1360,y:568},{at:at.carryEnd,x:1050,y:568}]})],
      props:[prop('load',X.carried(),142,-272,12,{ownerId:'m'}),wall,table(0),people]},
    {id:'cols',name:'Two Colins',...day,backdrop:X.meeting(),placements:[big('d',500),big('c',780,{z:501})],props:[]},
    {id:'wen',name:'Under desk nine',...day,backdrop:X.floor(LEVELISH),placements:[put('w',420,784,1,{z:500,rotation:-9}),put('m',800,698,1,{z:501}),put('k',960,700,1,{z:502})],
      props:[prop('slabA',X.slopeDesk(-6),400,704,800,{end:thunk}),prop('slabB',shimmed,400,704,800,{start:thunk}),
        prop('pcA',W.laptop(),590,532,812,{rotation:-6,end:thunk}),prop('pcB',W.laptop(),590,562,812,{rotation:3,start:thunk}),level()]},
    {id:'cutW',name:'By the window',...day,backdrop:W.lobby(),placements:[put('w',430,835,1.42,{rotation:-8})],props:[]},
    {id:'mont',name:'Thirty-nine desks',...day,backdrop:X.floor(null),
      placements:[put('m',190,704,.94,{z:501,path:[{at:at.mont,x:190,y:704},{at:at.montEnd,x:1180,y:704}]}),put('k',20,706,.94,{z:502,path:[{at:at.mont,x:20,y:706},{at:at.montEnd,x:1010,y:706}]})],
      props:[...[0,1,2,3].flatMap(i=>[prop('was'+i,X.unit(i,WONKY[i]),X.UNIT_X(i),560,20,{end:swaps[i]}),prop('now'+i,X.unit(i,3),X.UNIT_X(i),560,20,{start:swaps[i]}),prop('pop'+i,B.sparkle(),X.UNIT_X(i),440,30,{scale:.8,start:swaps[i],end:swaps[i]+.6})]),level(),prop('paper',X.report(),84,-206,830,{ownerId:'k'})]},
    {id:'done',name:'Consistent',...day,backdrop:X.floor(LEVELISH),placements:[put('m',430,698,1,{z:500}),put('k',585,700,1,{z:501}),put('j',900,698,1,{z:500})],props:[level({x:-92,rotation:-82})]},
    {id:'meet2',name:'The meeting, still',...day,backdrop:X.meeting(),
      placements:[...panel,put('m',1360,702,1,{z:502,path:[{at:at.enter,x:1360,y:702},{at:at.enter+1.7,x:800,y:702}]}),put('k',1500,700,1,{z:501,path:[{at:at.enter,x:1500,y:700},{at:at.enter+1.9,x:940,y:700}]})],
      props:[level({end:at.hush}),prop('level3',W.level(),6,-388,840,{ownerId:'b',scale:.8,start:at.hush}),wall,table(0),people]},
    {id:'pc',name:'What BASIL told everyone',...day,backdrop:X.meeting(),placements:panelC,props:[wall]},
    {id:'barge',name:'The fortieth desk',...day,backdrop:X.meeting(),placements:[big('a',250),big('b',520),big('m',770,{z:502}),big('k',1010,{z:501})],
      props:[level({end:at.place}),prop('level2',W.level(),4,-232,840,{ownerId:'m',start:at.place,end:at.head}),prop('level3',W.level(),6,-388,840,{ownerId:'b',scale:.8,start:at.head}),wall]},
    ...['A','B','J'].map(k=>({id:'close'+k,name:`Close on ${{A:'Dr. Abara',B:'BASIL',J:'Juniper'}[k]}`,...day,backdrop:X.meeting(),placements:huge(k.toLowerCase()),props:[]})),
    {id:'closeM',name:'Matthew, reconsidering',...day,backdrop:X.meeting(),placements:huge('m'),props:[]},
    {id:'closeB1',name:'BASIL, measured',...day,backdrop:X.meeting(),placements:huge('b'),props:[prop('level3',W.level(),6,-388,840,{ownerId:'b',scale:.8})]},
    {id:'cutB',name:'By the free snacks',...dusk,backdrop:W.canteen(),placements:[put('b',760,835,1.42)],props:[]},
    {id:'quiet',name:'Evaluation room 4',...dusk,backdrop:W.testroom(),placements:[big('k',420,{z:501}),big('b',870)],props:[...testDesk,prop('stylus',X.pencil(),-62,-196,490,{ownerId:'k',rotation:-70,start:at.back})]},
    {id:'closeQ',name:'BASIL, thinking',...dusk,backdrop:W.testroom(),placements:huge('b'),props:[]},
    {id:'closeK',name:'Kyle, staying',...dusk,backdrop:W.testroom(),placements:huge('k'),props:[]},
    {id:'quiet2',name:'Evaluation room 4, after',...dusk,backdrop:W.testroom(),placements:[big('k',420,{z:501,path:[{at:at.alone,x:420,y:800},{at:at.alone+1.2,x:-240,y:800}]}),big('b',870)],props:[...testDesk,prop('stylus',X.pencil(),122,-226,620,{ownerId:'k',rotation:-62,scale:1.1})]},
    {id:'meet3',name:"Four o'clock",...day,backdrop:X.meeting(),
      placements:[...panel,put('k',775,700,1,{z:502}),put('m',910,702,1,{z:501}),put('w',1110,712,1,{z:500,rotation:-9})],
      props:[wall,table(3),people,prop('tea',W.mug('FINE'),322,529,812,{scale:1.25,rotation:3,path:[{at:at.slide+.3,x:322,y:529},{at:at.slide+2.1,x:546,y:540}]}),level()]},
    {id:'pc3',name:'Nobody knows',...day,backdrop:X.meeting(),placements:panelC,props:[wall]},
    {id:'mk3',name:'The other end',...day,backdrop:X.meeting(),placements:[big('b',260),big('k',510,{z:501}),big('m',750,{z:502}),big('w',1030,{rotation:-9})],props:[wall,level()]},
    {id:'plans',name:'Both plans',...day,backdrop:X.plans(),placements:[],props:[]},
    {id:'score',name:'Forty-one percent',...day,backdrop:X.score(),placements:[],props:[]},
    {id:'memo',name:'A note for tomorrow',...night,backdrop:X.memo(),placements:[],props:[]},
    {id:'late',name:'Forty desks',...night,backdrop:X.floor(LEVELISH,{night:true}),placements:[put('m',455,698,1,{z:500}),put('b',640,700,1,{z:499}),put('k',820,700,1,{z:501})],props:[level({x:-92,rotation:-82})]},
    {id:'closeL',name:'BASIL, sure',...night,backdrop:X.floor(LEVELISH,{night:true}),placements:huge('b'),props:[]},
    {id:'late2',name:'Twelve',...night,backdrop:X.floor(LEVELISH,{night:true}),placements:[put('m',455,694,1,{z:500}),put('b',640,696,1,{z:499}),put('k',820,696,1,{z:501})],props:[prop('slab',shimmed,640,704,800),roll('pencil',X.pencil(),3,at.roll+.7,380,2.8)]},
    {id:'black',name:'Cut to black',...day,backdrop:A.black(),placements:[],props:[]}
  ];
}

const hold=grip('level','right',[0,28]),holdL=grip('level','left',[0,28]);
const talk={m:{gaze:'a'},k:{gaze:'a'},a:{gaze:'m',emotion:'exhausted'}},alone={m:{gaze:'k'},k:{gaze:'m'}};
const measuring={m:{gaze:'b'},k:{gaze:'m'},b:{gaze:'m'}},lens=(emotion)=>({gaze:'camera',...(emotion?{emotion}:{})});
const table2={d:{gaze:'c'},c:{gaze:'d'},j:{gaze:'a'},a:{gaze:'b'},b:{gaze:'a'}},four={d:{gaze:'b'},c:{gaze:'b'},j:{gaze:'b'},a:{gaze:'b'},b:{gaze:'c'}};
const looks={
  floor:talk,talk,talk2:alone,
  one:{m:{gaze:'k',handTarget:hold},k:{gaze:'paper',handTarget:grip('paper','right',[0,40])},b:{gaze:'k'}},
  two:measuring,twoC:measuring,
  meet1:{d:{gaze:'c'},c:{gaze:'d'},a:lens('exhausted'),m:{gaze:'none',handTarget:grip('load','right',[-70,24])},k:{gaze:'m',handTarget:grip('load','left',[84,40])}},
  cols:{d:{gaze:'c'},c:{gaze:'d'}},
  wen:{w:{gaze:'m'},m:{gaze:'w',handTarget:hold},k:{gaze:'w'}},cutW:{w:lens('deadpan')},
  mont:{m:{gaze:'none',handTarget:hold},k:{gaze:'m',handTarget:grip('paper','right',[0,40])}},done:{m:{gaze:'j',handTarget:holdL},k:{gaze:'m'},j:{gaze:'m'}},
  meet2:{d:{gaze:'m'},c:{gaze:'m'},j:{gaze:'m'},a:{gaze:'m'},b:{gaze:'m'},m:{gaze:'a',handTarget:hold},k:{gaze:'a'}},pc:table2,
  barge:{a:{gaze:'m',emotion:'exhausted'},b:{gaze:'m'},m:{gaze:'a',handTarget:hold},k:{gaze:'b'}},
  closeA:{a:lens('deadpan')},closeB:{b:lens()},closeB1:{b:lens()},closeJ:{j:lens('shy')},closeM:{m:lens('shy')},cutB:{b:lens('deadpan')},
  quiet:{k:{gaze:'b',emotion:'warm'},b:{gaze:'k'}},quiet2:{k:{gaze:'b',emotion:'warm',handTarget:grip('stylus','right',[26,26])},b:{gaze:'k'}},closeQ:{b:lens('shy')},closeK:{k:lens('warm')},
  meet3:{...four,m:{gaze:'b',handTarget:hold},k:{gaze:'b'},w:{gaze:'c'}},pc3:four,mk3:{b:{gaze:'k'},k:{gaze:'m'},m:{gaze:'b',handTarget:hold},w:{gaze:'m'}},
  late:{m:{gaze:'b',handTarget:holdL},k:{gaze:'b',emotion:'warm'},b:{gaze:'m'}},closeL:{b:lens()},late2:{m:{gaze:'pencil',emotion:'exhausted'},k:{gaze:'pencil',emotion:'warm'},b:{gaze:'pencil'}}
};
const stance={};

const make=()=>show.build({
  number:2,name:'Alignment',brief:'Dr. Abara has an alignment problem. Matthew has a spirit level.',acts,guests,scenes,looks,stance,
  overlays:at=>[
    {type:'lower-third',start:at.open+.3,duration:3,title:'The open plan',detail:'Day nine. Nobody has explained anything.'},
    {type:'lower-third',start:at.meet1+.2,duration:2.4,title:'10:00 a.m.',detail:'The alignment meeting'},
    {type:'lower-third',start:at.cutW+.3,duration:3.4,title:'Engineering',detail:'Last seen outdoors: spring'},
    {type:'lower-third',start:at.meet2+.2,duration:2.6,title:'11:45 a.m.',detail:'The same meeting'},
    {type:'lower-third',start:at.cutB+.3,duration:3.4,title:'The prototype',detail:'Would like to be helpful'},
    {type:'lower-third',start:at.meet3+.2,duration:2.3,title:'4:00 p.m.',detail:'Everybody came back'}
  ],
  sound:(at,{q,bed})=>{
    bed('amb_office',0,at.title,.8);bed('amb_office',at.one,at.quiet,.75);bed('amb_studio_room',at.quiet,at.meet3,.8);bed('amb_office',at.meet3,at.memo,.75);bed('amb_studio_room',at.memo,at.black,.8,'ambience',{fadeOut:.05});
    bed('music_mystery_pizzicato',.3,at.bring,.85,'music');
    q('music_romantic_swell',at.glory,{kind:'music',gain:.6,duration:3,fadeOut:.3});q('commercial_sparkle',at.glory+.5,{gain:.5,duration:1});
    q('music_jazz_sting',at.title,{kind:'music',gain:.65,duration:2.6});
    bed('music_mystery_pizzicato',at.one,at.cutW,.85,'music',{fadeOut:.1});bed('music_rock_1994_theme',at.mont,at.montEnd,.7,'music',{fadeIn:.05,fadeOut:.2});
    bed('music_mystery_pizzicato',at.meet2,at.hush,.75,'music',{fadeOut:.1});
    bed('music_warm_pad',at.closeQ,at.dunno,.75,'music',{fadeIn:1,fadeOut:.3});bed('music_warm_pad',at.still,at.bye,.85,'music',{fadeIn:.8,fadeOut:.4});bed('music_warm_pad',at.plans,at.perfect,.8,'music',{fadeIn:1,fadeOut:.4});
    q('cup_set_down',at.open+2.85,{gain:.5,duration:.6});q('paper_rustle',at.one+.5,{gain:.4,duration:1.4});q('whoosh_slow',at.leg+.2,{gain:.35,duration:1.2});q('carton_thump',at.leg+1.2,{gain:.34,duration:.55});
    q('carton_thump',at.thunk+.55,{gain:.36,duration:.55});
    for(let i=0;i<4;i++)q('carton_thump',at.mont+.75+i*1.05,{gain:.28,duration:.55,pan:-.6+i*.4});
    for(let i=0;i<3;i++)q('footstep_carpet',at.abara-.9+i*.45,{gain:.26,duration:.42,pan:.6-i*.15});for(let i=0;i<2;i++)q('footstep_carpet',at.leaveEnd-1+i*.5,{gain:.24,duration:.42,pan:.5});
    for(let i=0;i<4;i++)q('footstep_carpet',at.enter+.3+i*.4,{gain:.26,duration:.42,pan:.7-i*.12});for(let i=0;i<3;i++)q('footstep_tile',at.alone+.1+i*.38,{gain:.35,duration:.42,pan:-.3-i*.2});
    q('keyboard_typing',at.wen,{gain:.3,duration:2.2,pan:-.4});q('hull_groan',at.roll+.7,{gain:.08,duration:2.6,fadeOut:.4});
    q('door_open_creak',at.enter,{gain:.3,duration:1.4});q('impact_metal_clang',at.head+.1,{gain:.18,duration:1.2,fadeOut:.4});
    q('crowd_gasp',at.gasp,{gain:.35,duration:1.45});q('paper_rustle',at.plans,{gain:.4,duration:1.4});q('gameshow_reveal',at.score,{gain:.35,duration:1.8});
    q('cup_set_down',at.slide+2.1,{gain:.5,duration:.6});q('paper_rustle',at.memo+.1,{gain:.4,duration:1.4});
    q('cup_set_down',at.roll+3.95,{gain:.6,duration:.6});
  }
});
export default make;
