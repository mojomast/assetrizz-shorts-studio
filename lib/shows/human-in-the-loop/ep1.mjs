// HUMAN IN THE LOOP, episode one: "Onboarding". One question, one stop sign,
// one dog called Blueberry, and the first thing BASIL ever asked anybody.
import {show} from './world.mjs';
import * as W from './world.mjs';
import * as X from './ep1-art.mjs';
import * as A from '../../substandard-art.mjs';
import {cam,prop,put,day,dusk,night,grip,reach} from '../kit.mjs';

const CLOSE=cam(640,330,1.25,640,326,1.36);
const iMK=cam(430,408,1.48),iM=cam(376,408,1.7),iK=cam(470,408,1.7),iJ=cam(900,400,1.7);
const SNACK=grip('crisp','right',[0,36]);
const cold=[
  ['ad',null,3,'',cam(640,360,1,632,330,1.14),{label:'open'}],
  ['lobby','m',2.4,'Kyle. We have never been this qualified.',cam(640,360,1,600,368,1.1),{label:'lobby'}],
  ['lobby','k',1.9,"I've been practising for YEARS.",cam(570,384,1.7),{dir:{k:{gaze:'m',emotion:'triumphant'}}}],
  ['interview','j',3.2,"Welcome to OpenAI! I'm Juniper, from the People team.",cam(640,360,1,650,364,1.06),{label:'interview',perf:{j:'sit-perch'}}],
  ['interview','j',2.8,"There's just the one question. Are you a human?",iJ],
  ['interview',null,2.9,'',iMK,{label:'pause',dir:{m:{gaze:'k'},k:{gaze:'m'}}}],
  ['interview','m',2,'Could you use it in a sentence?',iM],
  ['interview','j',1.9,'...Are YOU a human?',iJ],
  ['interview','k',1.9,"Careful, Matt. It's a trick.",iMK,{dir:{k:{gaze:'m',emotion:'suspicious'},m:{gaze:'k'}}}],
  ['interview','m',2.8,'We would describe ourselves as human-adjacent.',iM,{label:'adjacent'}],
  ['interview','j',2.5,"That is SO valid. I just can't tick it.",iJ],
  ['interview','k',1.7,'I brought a reference.',iK,{label:'reference'}],
  ['letter',null,4.2,'',cam(640,360,1.04,640,350,1.12),{label:'letter'}],
  ['interview','m',1.9,"...I haven't got a letter.",iM,{label:'noletter',dir:{m:{emotion:'shy',gaze:'none'}}}],
  ['interview','k',2.6,'I can vouch for him. He once cried at a lamp.',iMK,{dir:{m:{emotion:'shy',gaze:'none'}}}],
  ['closeM0','m',2.9,'It was the last one in the shop.',CLOSE,{label:'lamp'}],
  ['interview','j',2.1,"...You're hired.",iJ,{label:'hired',dir:{j:{emotion:'shy',handTarget:grip('tissue','right',[0,40])}}}],
  ['interview','m',1.6,'Excellent. As what?',iMK,{dir:{m:{emotion:'triumphant'}}}],
  ['interview','j',1.5,'As humans.',cam(900,398,1.8),{label:'humans',dir:{j:{handTarget:grip('tissue','right',[0,40])}}}],
  ['title',null,4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const pMK=cam(650,352,1.4),pA=cam(904,384,1.7);
const act1=[
  ['plan','j',3,'This is where everyone does the extremely complicated part.',cam(640,360,1,680,360,1.08),{label:'plan'}],
  ['plan','m',2.7,"'Is it good?' Strong graph. What's along the bottom?",cam(720,322,1.3),{dir:{m:{gaze:'boardspot'},k:{gaze:'boardspot'}},perf:{m:'point'}}],
  ['plan','a',1.2,'Time.',pA,{label:'time'}],
  ['plan','m',1.5,'And up the side?',pMK],
  ['plan','a',2.1,'There is a meeting about that.',pA],
  ['plan','j',3.2,"Dr. Abara leads evaluations! You're going to be his humans.",cam(640,360,1.04)],
  ['plan','a',2.2,'How ordinary would you say you are?',pA],
  ['plan','m',1.5,'World class.',cam(560,384,1.75),{label:'world'}],
  ['values',null,3.6,'',cam(640,360,1.02,640,350,1.1),{label:'values'}],
  ['canteen','j',2,'And all of the snacks are free!',cam(640,360,1,600,362,1.06),{label:'canteen'}],
  ['canteen','k',2.7,'Matt. This is EXACTLY how they get bears.',cam(440,384,1.55),{dir:{k:{emotion:'suspicious',gaze:'m'}}}],
  ['canteen','m',1.9,"Then I'm a bear, Kyle.",cam(400,384,1.7),{label:'bear'}],
  ['canteen','w',2.2,'Have you two come from... outside?',cam(880,384,1.7),{label:'wen'}],
  ['canteen','k',1.8,"Just now! It's raining.",cam(520,384,1.7),{dir:{k:{gaze:'w',emotion:'warm'}}}],
  ['canteen','w',1.7,'...Wow.',cam(880,384,1.7,880,380,1.8)],
  ['badge',null,3.2,'',cam(640,360,1.02,640,372,1.12),{label:'badge'}],
  ['canteen','k',2.6,'On TRIAL? It was HIM. He had eleven.',cam(440,384,1.55),{label:'trial',perf:{k:'point-left'},dir:{k:{gaze:'j',emotion:'nervous'},m:{gaze:'k',handTarget:SNACK}}}],
  ['canteen','m',1.7,'...Nine.',cam(376,384,1.78),{label:'nine',dir:{m:{gaze:'camera',emotion:'nervous',handTarget:SNACK}}}],
  ['canteen','j',2.1,"It's a trial PERIOD.",cam(376,384,1.6),{label:'period',dir:{m:{gaze:'none',emotion:'nervous',handTarget:SNACK},k:{gaze:'none',emotion:'nervous'}}}],
  ['cutA','a',4.2,'Four hundred people got that question. They all said yes.',cam(760,380,1.05,790,374,1.3),{label:'cutA'}],
  ['cutA','a',2.8,'These two asked for clarification.',cam(790,374,1.35)],
  ['cutA',null,1.9,'',cam(800,362,1.65),{label:'stareA'}]
];
const tMK=cam(440,384,1.5),tB=cam(830,384,1.7),tA=cam(904,384,1.7);
const act2=[
  ['test','a',4.2,"This is BASIL. It answers. You say if the answer's any good.",cam(640,360,1,650,364,1.08),{label:'test'}],
  ['test','a',2.3,'It has broken two statisticians.',tA],
  ['test','k',2.3,"Hi, BASIL! I'm Kyle. Are you comfy?",tMK,{label:'comfy',perf:{k:'big-wave'}}],
  ['test','b',2,'Would you like me to be?',tB],
  ['test','a',2.2,'BASIL. Is this a stop sign?',cam(852,384,1.5),{label:'isit',dir:{b:{gaze:'pic'},a:{gaze:'b'}}}],
  ['test','b',1.2,'Yes.',tB,{dir:{b:{gaze:'pic'}}}],
  ['test','m',2.9,"Hang on. That's a PICTURE of a stop sign.",tMK,{label:'hangon',perf:{m:'point'}}],
  ['test','b',1.2,'Then no.',tB],
  ['test','k',2,"Don't let him bully you, buddy.",tMK],
  ['test','b',1.4,'Then yes.',tB],
  ['hours',null,3,'',cam(640,360,1,640,364,1.05),{label:'hours'}],
  ['hours','m',2.6,'At the end of the day, what IS stopping?',cam(480,384,1.6),{label:'whatis',perf:{m:'think'}}],
  ['hours','b',1.8,'Is it the end of the day?',cam(830,384,1.7)],
  ['hours','a',1.7,'It is ten past eleven.',cam(904,392,1.7)],
  ['hours','a',2.2,'Kyle. Why are you all the way over there?',cam(640,360,1),{dir:{a:{gaze:'k'}}}],
  ['hours','k',2.4,"I can't come over. There's a sign.",cam(380,384,1.6),{label:'cant'}],
  ['hours',null,3.4,'',cam(560,370,1.15),{label:'turn',dir:{m:{gaze:'sign',handTarget:grip('sign','left',[60,28])},b:{gaze:'sign'},a:{gaze:'sign'}}}],
  ['hours','m',2.4,"It stopped Kyle. It's a stop sign.",cam(520,384,1.5),{label:'proof',perf:{m:'present'},dir:{m:{gaze:'a',emotion:'triumphant'}}}],
  ['hours','a',2.2,'That is annoyingly rigorous.',cam(904,392,1.7),{perf:{a:'nod'}}],
  ['muffins','a',2,'Next. Muffin, or dog?',cam(852,384,1.5),{label:'next'}],
  ['pic','b',1.5,'Muffin.',cam(640,340,1.05),{label:'p1',offscreen:true}],
  ['muffins','m',1.8,'Easy. Let me have a go.',cam(400,384,1.7),{label:'easy',perf:{m:'present'}}],
  ['pic','m',1.5,'Muffin.',cam(640,340,1.05),{label:'p2',offscreen:true}],
  ['pic','b',1.3,'Dog.',cam(640,340,1.05),{label:'p3',offscreen:true}],
  ['pic','m',1.7,'...Dog.',cam(640,340,1.05),{label:'p4',offscreen:true}],
  ['pic','b',1.3,'Muffin.',cam(640,340,1.05),{label:'p5',offscreen:true}],
  ['muffins','m',1.6,'That one BLINKED.',cam(400,384,1.7),{label:'blinked',perf:{m:'point'},dir:{m:{emotion:'nervous'}}}],
  ['closeM','m',2.5,'I HAD a dog, Kyle. Eleven years.',CLOSE,{label:'closeM'}],
  ['muffins','k',1.7,'What was he called?',cam(470,384,1.7),{dir:{k:{gaze:'m',emotion:'warm'}}}],
  ['closeM','m',2,'...Blueberry.',cam(640,328,1.3),{label:'blueberry'}],
  ['muffins',null,1.9,'',cam(640,366,1.1),{label:'allstare',dir:{a:{gaze:'m'},b:{gaze:'m'},k:{gaze:'m'},m:{gaze:'none',emotion:'exhausted'}}}],
  ['closeM','m',2.4,'He never barked, Kyle.',cam(640,326,1.36,640,324,1.44),{label:'barked'}],
  ['cutB','b',2.4,'Humans are sixty percent water.',cam(760,380,1.05,790,374,1.3),{label:'cutB'}],
  ['cutB','b',2.8,"The rest is 'at the end of the day'.",cam(790,374,1.35)],
  ['cutB',null,1.8,'',cam(800,362,1.65),{label:'stareB'}]
];
const lK=cam(570,384,1.7),lB=cam(800,384,1.7),lKB=cam(680,384,1.5);
const sK=cam(500,412,1.7),sB=cam(760,412,1.7),sKB=cam(625,410,1.45);
const act3=[
  ['lunch','a',2,"That's lunch. One hour.",cam(640,360,1),{label:'lunch'}],
  ['lunch',null,3.2,'',cam(640,360,1,680,376,1.12),{label:'alone'}],
  ['lunch','b',2.6,'Kyle. May I ask a question?',lB,{label:'mayI'}],
  ['mirror1','w',2.4,"...I didn't put that in.",cam(640,360,1,680,364,1.08),{label:'mirror1'}],
  ['lunch','k',1.8,'Course you can, buddy.',lK],
  ['lunch','b',2.2,'What is lunch?',cam(800,384,1.7,800,382,1.8),{label:'whatlunch'}],
  ['closeK','k',3,'...Oh, BUDDY.',CLOSE,{label:'closeK'}],
  ['lunch','k',2.5,'Lunch is when everybody stops.',lK,{label:'stops'}],
  ['lunch','b',1.8,'Is there a sign?',lB],
  ['lunch','k',1.7,'There really should be.',lKB],
  ['lunch','k',3.4,'You stop, you sit down with somebody, you have a nice thing.',cam(570,384,1.6,570,382,1.7),{perf:{k:'present'}}],
  ['lunch','b',3.6,'I am with people all day. None of them has sat down.',cam(800,384,1.7,800,382,1.8),{label:'none'}],
  ['picnic',null,2.6,'',cam(640,360,1.02,630,364,1.06),{label:'fetch',perf:{k:'carry',b:'deadpan'}}],
  ['picnic',null,2.2,'',cam(630,372,1.15),{label:'sit'}],
  ['box','k',2.4,"Half's yours.",cam(640,350,1.05,640,340,1.12),{label:'box',offscreen:true}],
  ['picnic','b',1.7,'I cannot eat it.',sB,{label:'cannot'}],
  ['picnic','k',3,"You don't have to eat it. You just have to have it.",sKB],
  ['closeB',null,2.8,'',cam(640,410,1.22,640,416,1.32),{label:'closeB'}],
  ['picnic','b',3.6,'What is it called, when you have half and I have half?',sKB,{label:'called'}],
  ['picnic','k',1.7,'Mmf. Muffin.',sK,{label:'mmf'}],
  ['picnic','b',2.2,'Muffin.',cam(760,410,1.7,760,408,1.8),{label:'learned'}],
  ['mirror2','w',2.4,"That's wrong. Should I correct it?",cam(850,376,1.45),{label:'mirror2'}],
  ['mirror2','a',1.8,"Don't you dare.",cam(430,376,1.45)],
  ['mirror2','w',2.1,'When did WE last have lunch?',cam(850,376,1.45)],
  ['mirror2','a',2.1,'...What month is it?',cam(430,376,1.45,430,374,1.5)],
  ['party',null,2.4,'',cam(560,362,1.14,640,360,1),{label:'party'}],
  ['party','m',2.8,'I feel much better. Whose dog is that?',cam(904,400,1.6),{label:'whose'}],
  ['party','b',2,'Half mine.',cam(640,408,1.7),{label:'mine'}],
  ['evening','a',2.4,'Last question. Was it any good today?',cam(640,360,1,660,364,1.08),{label:'evening'}],
  ['evening','m',2,'Well. At the end of the day...',tMK,{label:'eotd'}],
  ['evening','b',1.8,'Is it the end of the day?',tB],
  ['evening','a',1.9,'It is now, BASIL.',tA,{label:'now'}],
  ['form',null,4,'',cam(640,360,1.02,640,372,1.12),{label:'form'}],
  ['evening','k',2.4,'Are we still on trial? Can I have the mug?',tMK,{label:'mugask',dir:{k:{gaze:'mug',emotion:'excited'}}}],
  ['evening','a',1.8,'Yes. No.',tA,{label:'yesno'}]
];
const tag=[
  ['night',null,5.4,'',cam(640,360,1,690,378,1.14),{label:'night',dir:{b:{gaze:'crumbspot',handTarget:reach(672,526,'left')}}}],
  ['nightbox',null,3.6,'',cam(640,360,1.02,640,350,1.1),{label:'nightbox'}],
  ['night',null,4.4,'',cam(740,392,1.5,730,394,1.6),{label:'place',dir:{b:{gaze:'crumbspot',handTarget:reach(752,506,'left')}}}],
  ['closeN',null,2.6,'',cam(640,336,1.25,640,332,1.3),{label:'closeN'}],
  ['closeN','b',3.2,'Muffin.',cam(640,332,1.3,640,328,1.36),{label:'word'}],
  ['night',null,3.6,'',cam(690,376,1.12,640,360,1),{label:'out'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,54],[act1,58],[act2,79],[act3,83],[tag,26]];

function scenes(at){
  const box=(x,y,z,o={})=>prop('lunchbox',W.lunch(),x,y,z,o),held=box(92,-150,540,{ownerId:'k'});
  const worn=(a,o={})=>prop('badge_'+a,X.lanyard(),0,-258,530,{ownerId:a,...o}),badges=(o={})=>['m','k'].map(a=>worn(a,o)),visitors=(o={})=>['m','k'].map(a=>prop('visitor_'+a,X.lanyard(true),0,-258,530,{ownerId:a,...o}));
  const desk=(x=780,z=800)=>prop('desk',W.desk(),x,704,z);
  const top=[prop('laptop',W.laptop(),1010,562,810),prop('mug',W.mug(),925,563,811)];
  const room=W.testroom(),roomIn=X.zoomed(room,{x:700,y:190},2.4),kNear=put('k',570,694,1.05,{z:501});
  const big=(id,art,s,e)=>prop(id,art,640,310,40,{scale:1.42,rotation:id.length%2?-2:2,start:s,end:e});
  const heldPic=(id,art,s,e)=>prop(id,art,-120,-232,700,{ownerId:'a',scale:.46,start:s,end:e});
  const behind=(o={})=>[prop('wall',X.glassWall(),640,430,300)];
  const watchers=[put('a',250,800,1.25,{z:700}),put('w',1030,800,1.25,{z:701})];
  const stools=(xs,o={})=>xs.map((x,i)=>prop('stool'+i,X.stool(),x,700,400,o));
  return [
    {id:'ad',name:'Humans wanted',...day,backdrop:X.ad(),placements:[],props:[]},
    {id:'lobby',name:'Reception',...day,backdrop:W.lobby(),placements:[put('m',430,692,1.05,{z:500}),put('k',580,696,1.05,{z:501})],props:[held,...visitors()]},
    {id:'interview',name:'The interview',...day,backdrop:X.interviewRoom(),placements:[put('m',325,700,1.05,{z:500}),put('k',480,702,1.05,{z:501}),put('j',935,700,1.05,{z:500})],
      props:[...visitors(),prop('tissue',X.tissue(),30,-296,570,{ownerId:'j',start:at.hired}),prop('sofa',X.sofa(),400,700,300,{scale:1.05}),prop('armchair',X.armchair(),935,700,300,{scale:1.05}),box(10,-112,540,{ownerId:'k'}),prop('jboard',W.clipboard(),-60,-150,560,{ownerId:'j'})]},
    {id:'closeM0',name:'The lamp',...day,backdrop:X.zoomed(X.interviewRoom(),{x:300,y:250},1.7),placements:[put('m',640,1130,2.4,{z:700})],props:[visitors({z:730})[0]]},
    {id:'letter',name:'A reference',...day,backdrop:X.letter(),placements:[],props:[]},
    {id:'title',name:'Title card',...day,backdrop:W.title('Episode one: Onboarding'),placements:[],props:[]},
    {id:'plan',name:'The open plan',...day,backdrop:W.openplan(),placements:[put('j',300,694,1.02,{z:500}),put('m',540,694,1.05,{z:501}),put('k',690,698,1.05,{z:502}),put('a',1000,696,1.05,{z:500})],
      props:[held,...visitors(),prop('boardspot',X.redGlow(),790,190,1,{scale:.05}),prop('aboard',W.clipboard(),-64,-160,560,{ownerId:'a'})]},
    {id:'values',name:'Our values',...day,backdrop:X.values(),placements:[],props:[]},
    {id:'canteen',name:'Free snacks',...day,backdrop:W.canteen(),placements:[put('j',210,694,1.02,{z:500}),put('m',380,694,1.05,{z:501}),put('k',530,698,1.05,{z:502}),put('w',880,694,1.04,{z:500})],
      props:[held,...visitors({end:at.badge}),...badges({start:at.badge}),prop('snacks',X.snackPile(),6,-196,570,{ownerId:'m',start:at.canteen+.1,end:at.badge}),prop('crisp',X.crisp(),80,-206,571,{ownerId:'m',start:at.badge}),prop('glass',X.glass(),70,-206,560,{ownerId:'w'})]},
    {id:'badge',name:'On trial',...day,backdrop:X.badges(),placements:[],props:[]},
    {id:'cutA',name:'Documentary corner',...dusk,backdrop:X.corner(),placements:[put('a',800,830,1.42,{z:500})],props:[]},
    {id:'test',name:'Evaluation room 4',...day,backdrop:room,placements:[put('m',290,694,1.05,{z:500}),put('k',450,698,1.05,{z:501}),put('b',830,690,1.05,{z:500}),put('a',1090,694,1.05,{z:502})],
      props:[desk(),...top,...badges(),prop('pic',W.picture('stop'),-120,-226,700,{ownerId:'a',start:at.isit-.05})]},
    {id:'hours',name:'Hour three',...day,backdrop:room,placements:[put('k',130,696,1.04,{z:480,path:[{at:at.turn+1.3,x:130,y:696},{at:at.turn+3,x:640,y:690}]}),put('m',455,698,1.05,{z:700}),put('b',830,690,1.05,{z:500}),put('a',1100,694,1.05,{z:499})],
      props:[desk(),...top,...[[560,'TEA'],[604,'TEA 2'],[650,'NO']].map(([x,t],i)=>prop('cup'+i,W.mug(t),x,563,812+i)),...badges(),prop('easel',X.easel(),300,702,600),prop('sign',W.picture('stop'),300,520,610,{scale:1.05,end:at.turn+.95}),prop('blank',X.back(),300,520,610,{scale:1.05,start:at.turn+.95})]},
    {id:'muffins',name:'Muffin or dog',...day,backdrop:room,placements:[put('m',290,694,1.05,{z:500}),put('k',450,698,1.05,{z:501}),put('b',830,690,1.05,{z:500}),put('a',1090,694,1.05,{z:502})],
      props:[desk(),...top,...badges(),heldPic('picA',X.bigMuffin(),at.next,at.p2),heldPic('picB',X.bigDog(),at.p2,at.p4),heldPic('picC',X.bigMuffin(),at.p4)]},
    {id:'pic',name:'The picture',...day,backdrop:room,placements:[],props:[big('one',X.bigMuffin(),at.p1,at.p1End),big('four',X.bigDog(),at.p2,at.p4),big('six',X.bigMuffin(),at.p4,at.p5End)]},
    {id:'closeM',name:'Eleven years',...day,backdrop:roomIn,placements:[put('m',640,1130,2.4,{z:700})],props:[worn('m',{z:730})]},
    {id:'cutB',name:'Documentary corner',...dusk,backdrop:X.corner(),placements:[put('b',800,830,1.42,{z:500})],props:[]},
    {id:'lunch',name:'Lunch',...day,backdrop:room,placements:[kNear,put('b',800,690,1.05,{z:500}),put('m',290,694,1.05,{z:502,path:[{at:at.lunch+1,x:290,y:694},{at:at.alone+1.7,x:-120,y:694}]}),put('a',1090,694,1.05,{z:502,path:[{at:at.alone+.2,x:1090,y:694},{at:at.alone+2.1,x:1420,y:694}]})],
      props:[desk(),...top,...badges(),box(690,547,812)]},
    {id:'mirror1',name:'Behind the mirror',...night,backdrop:X.beyond(),placements:[put('k',520,590,.76,{z:100}),put('b',720,588,.76,{z:100}),...watchers],props:[...behind(),worn('k',{z:110})]},
    {id:'closeK',name:'Oh, buddy',...day,backdrop:roomIn,placements:[put('k',640,1130,2.4,{z:700})],props:[worn('k',{z:730})]},
    {id:'picnic',name:'Somebody sits down',...day,backdrop:room,placements:[put('k',470,700,1.05,{z:500,path:[{at:at.fetch+.1,x:230,y:700},{at:at.fetch+1.9,x:470,y:700}]}),put('b',780,700,1.05,{z:500})],
      props:[prop('desk',W.desk(),660,650,200,{scale:.9}),worn('k'),prop('crate',X.crate(),625,702,450),box(625,592,452,{end:at.box}),prop('openbox',X.openBox(true),625,592,452,{start:at.box}),...[-104,104].map((x,i)=>prop('carried'+i,X.stool(),x,-120,540,{ownerId:'k',end:at.fetch+1.95})),...[470,780].map((x,i)=>prop('stool'+i,X.stool(),x,702,400,{start:at.fetch+1.95})),
        prop('halfK',X.half(),88,-214,560,{ownerId:'k',start:at.cannot,end:at.mmf}),prop('halfB',X.half(),-88,-206,560,{ownerId:'b',flip:true,start:at.cannot})]},
    {id:'box',name:'Half',...day,backdrop:X.box(),placements:[],props:[prop('mL',X.half(),636,306,40,{scale:3,path:[{at:at.box+.9,x:636,y:306},{at:at.box+1.7,x:578,y:298}]}),prop('mR',X.half(),644,306,41,{scale:3,flip:true,path:[{at:at.box+.9,x:644,y:306},{at:at.box+1.7,x:706,y:298}]})]},
    {id:'closeB',name:'Having it',...day,backdrop:roomIn,placements:[put('b',640,1080,2.2,{z:700})],props:[prop('halfB',X.half(),-78,-236,720,{ownerId:'b',scale:1.15,flip:true})]},
    {id:'mirror2',name:'Behind the mirror, still',...night,backdrop:X.beyond(),placements:[put('k',540,600,.76,{z:100}),put('b',730,600,.76,{z:100}),...watchers],props:[...behind(),worn('k',{z:110}),prop('halfB',X.half(),-88,-206,120,{ownerId:'b',flip:true})]},
    {id:'party',name:'Everybody stops',...day,backdrop:room,placements:[put('j',180,700,1.02,{z:500}),put('w',330,700,1.04,{z:501}),put('k',480,702,1.05,{z:502}),put('b',670,700,1.05,{z:500}),put('a',850,700,1.05,{z:501}),put('m',1040,700,1.05,{z:500,path:[{at:at.party,x:1400,y:700},{at:at.party+1.3,x:1040,y:700}]})],
      props:[prop('crate',X.crate(),575,702,450),prop('openbox',X.openBox(true),575,592,452),...stools([180,330,480,670,850]),...badges(),prop('halfB',X.half(),-88,-206,560,{ownerId:'b',flip:true}),...['j','w','a'].map(a=>prop('muffin_'+a,X.muffin(),a==='j'?-82:82,-204,560,{ownerId:a}))]},
    {id:'evening',name:'The end of the day',...dusk,backdrop:room,placements:[put('m',290,694,1.05,{z:500}),put('k',450,698,1.05,{z:501}),put('b',830,690,1.05,{z:500}),put('a',1090,694,1.05,{z:502})],
      props:[desk(),...top,...badges(),box(690,547,812),prop('amber',X.amber(),640,704,2000),prop('aboard',W.clipboard(),-64,-160,560,{ownerId:'a'})]},
    {id:'form',name:'Is it good?',...day,backdrop:X.form(),placements:[],props:[prop('tick',X.tick(),500,704,30,{start:at.form+1}),prop('strike',X.strike(),730,704,31,{start:at.form+2.5}),prop('pen',X.pen(),900,560,40,{scale:1.3,path:[{at:at.form+.4,x:900,y:560},{at:at.form+.8,x:470,y:496},{at:at.form+.9,x:492,y:520},{at:at.form+1.05,x:542,y:448},{at:at.form+1.9,x:690,y:524},{at:at.form+2.3,x:690,y:524},{at:at.form+2.5,x:772,y:452},{at:at.form+3.1,x:900,y:560}]})]},
    {id:'night',name:'After hours',...night,backdrop:room,placements:[put('b',830,690,1.05,{z:500})],
      props:[prop('crumbspot',X.redGlow(),640,540,1,{scale:.05}),desk(),prop('mug',W.mug(),925,563,811),box(640,547,812,{end:at.night+3.5}),prop('openbox',X.openBox(),640,547,812,{start:at.night+3.5}),prop('laptop',W.laptop(),1010,562,810),prop('sign',W.picture('stop'),-92,-196,814,{ownerId:'b',scale:.76,start:at.place,end:at.place+1.6}),prop('signDown',W.picture('stop'),738,519,811,{scale:.8,start:at.place+1.6}),prop('dark',X.nightfall(),760,704,2000,{end:at.out+1.4}),prop('darker',X.nightfall(true),820,704,2000,{start:at.out+1.4}),prop('screen',X.faceGlow(),0,-330,2001,{ownerId:'b'})]},
    {id:'nightbox',name:'Empty',...night,backdrop:X.box({night:true,empty:true}),placements:[],props:[]},
    {id:'closeN',name:'BASIL, alone',...night,backdrop:roomIn,placements:[put('b',640,1130,2.4,{z:700})],props:[prop('dark',X.nightfall(),640,704,2000),prop('screen',X.faceGlow(),0,-330,2001,{ownerId:'b'})]},
    {id:'black',name:'Cut to black',...day,backdrop:A.black(),placements:[],props:[]}
  ];
}
const CARRY=grip('lunchbox','right',[0,-8]);
const looks={closeM0:{m:{gaze:'camera',emotion:'shy'}},
  lobby:{m:{gaze:'k',emotion:'triumphant'},k:{gaze:'m',handTarget:CARRY}},
  interview:{m:{gaze:'j'},k:{gaze:'j'},j:{gaze:'m',handTarget:grip('jboard','left',[-10,60])}},
  plan:{j:{gaze:'m'},m:{gaze:'a'},k:{gaze:'a',emotion:'warm',handTarget:CARRY},a:{gaze:'m',handTarget:grip('aboard','left',[-10,60])}},
  canteen:{j:{gaze:'m'},m:{gaze:'k'},k:{gaze:'j',emotion:'suspicious',handTarget:CARRY},w:{gaze:'k',handTarget:grip('glass','right',[0,30])}},
  cutA:{a:{gaze:'camera',emotion:'deadpan'}},
  test:{m:{gaze:'b'},k:{gaze:'b'},b:{gaze:'k'},a:{gaze:'k',handTarget:grip('pic','left',[60,28])}},
  hours:{m:{gaze:'b'},k:{gaze:'sign',emotion:'nervous'},b:{gaze:'m'},a:{gaze:'m',emotion:'exhausted'}},
  muffins:{m:{gaze:'a'},k:{gaze:'b'},b:{gaze:'a'},a:{gaze:'m',emotion:'deadpan'}},
  closeM:{m:{gaze:'camera',emotion:'exhausted'}},cutB:{b:{gaze:'camera'}},
  lunch:{k:{gaze:'b',emotion:'warm'},b:{gaze:'k'},a:{gaze:'k'}},
  mirror1:{k:{gaze:'b'},b:{gaze:'k'},a:{gaze:'b',emotion:'neutral'},w:{gaze:'b',emotion:'nervous'}},
  mirror2:{k:{gaze:'b'},b:{gaze:'k'},a:{gaze:'w',emotion:'warm'},w:{gaze:'a',emotion:'nervous'}},
  closeK:{k:{gaze:'camera',emotion:'warm'}},
  picnic:{k:{gaze:'b',emotion:'warm',handTarget:grip('halfK','right',[0,40])},b:{gaze:'k',handTarget:grip('halfB','left',[0,40])}},
  closeB:{b:{gaze:'halfB',handTarget:grip('halfB','left',[0,96])}},
  party:{...Object.fromEntries(['j','w','a'].map(a=>[a,{gaze:'b',emotion:'warm',handTarget:grip('muffin_'+a,a==='j'?'left':'right',[0,40])}])),k:{gaze:'b',emotion:'warm'},b:{gaze:'k',handTarget:grip('halfB','left',[0,40])},m:{gaze:'b',emotion:'confident'}},
  evening:{m:{gaze:'a'},k:{gaze:'a',emotion:'warm'},b:{gaze:'m'},a:{gaze:'m',emotion:'warm',handTarget:grip('aboard','left',[-10,60])}},
  night:{b:{gaze:'crumbspot'}},closeN:{b:{gaze:'camera'}}
};
const stance={
  interview:{m:'sit-perch',k:'sit-perch',j:'sit-perch'},picnic:{k:'sit-perch',b:'sit-perch'},mirror2:{k:'sit-perch',b:'sit-perch'},
  party:{j:'sit-perch',w:'sit-perch',k:'sit-perch',b:'sit-perch',a:'sit-perch'},closeB:{b:'deadpan'},night:{b:'deadpan'},closeN:{b:'deadpan'}
};
const make=()=>show.build({
  number:1,name:'Onboarding',brief:'Two humans are hired for being human, and BASIL asks its first question.',acts,scenes,looks,stance,
  overlays:at=>[
    {type:'lower-third',start:at.pause+.15,duration:2.5,title:'Question one of one',detail:'Minute forty'},
    {type:'lower-third',start:at.cutA+.4,duration:3.4,title:'Head of Evaluations',detail:'Has not finished a hot drink since March'},
    {type:'lower-third',start:at.hours+.15,duration:2,title:'The stop sign',detail:'Hour three'},
    {type:'lower-third',start:at.cutB+.4,duration:3.2,title:'Prototype',detail:'Learning about people from these two'}
  ],
  sound:(at,{q,bed})=>{
    const music=(name,from,to,gain,o)=>bed(name,from,to,gain,'music',o),walk=(from,n,gain=.3,step=.4)=>{for(let i=0;i<n;i++)q('footstep_tile',from+i*step,{gain,duration:.42})};
    // Cold open: one question, and the silence after it.
    bed('amb_outdoor_street',0,at.lobby,.55);bed('amb_office',at.lobby,at.interview,.75);bed('amb_studio_room',at.interview,at.title,.9);
    q('paper_tear',.9,{gain:.4,duration:.7});q('paper_tear',1.6,{gain:.35,duration:.7});
    music('music_mystery_pizzicato',at.lobby,at.pause,.85,{fadeOut:.1});music('music_mystery_pizzicato',at.pauseEnd,at.letter,.7,{fadeOut:.3});
    q('chair_scrape',at.pause+1.3,{gain:.18,duration:1.1});q('paper_rustle',at.reference+.6,{gain:.4,duration:1.4});
    music('music_warm_pad',at.letter,at.humans-1.6,.75);q('fabric_rustle',at.hired+.1,{gain:.35,duration:.9});q('clipboard_clack',at.humans-1.7,{gain:.4,duration:.5});
    q('music_jazz_sting',at.title,{kind:'music',gain:.65,duration:2.6});
    // Act one.
    bed('amb_office',at.title,at.canteen,.8);q('keyboard_typing',at.plan+.4,{gain:.25,duration:2.2,pan:-.5});q('phone_ring_office',at.world-2.4,{gain:.1,duration:2.2,pan:.6,fadeOut:.4});
    music('music_mystery_pizzicato',at.titleEnd-.6,at.wen,.8,{fadeOut:.2});q('commercial_sparkle',at.values+.3,{gain:.4,duration:1});q('impact_slap',at.values+2.1,{gain:.25,duration:.3});
    bed('amb_kitchen_room',at.canteen,at.cutA,.8);q('paper_rustle',at.canteen+.3,{gain:.4,duration:1.4});q('paper_rustle',at.bear,{gain:.45,duration:1.4});q('pouring_water',at.wen-.6,{gain:.25,duration:2.4,pan:.4,fadeOut:.4});
    music('music_warm_pad',at.wen,at.badge,.55,{fadeOut:.1});q('clipboard_clack',at.badge+.1,{gain:.45,duration:.5});q('clipboard_clack',at.badge+.5,{gain:.45,duration:.5});q('music_suspense_stab',at.badge+.6,{kind:'music',gain:.45,duration:2.4});
    q('paper_rustle',at.nine+.7,{gain:.4,duration:1.1});music('music_mystery_pizzicato',at.period,at.cutA,.7,{fadeOut:.1});
    // Act two: BASIL answers.
    bed('amb_studio_room',at.cutA,at.night,.9);bed('station_offair_hum',at.test,at.lunch,.18);
    music('music_mystery_pizzicato',at.test,at.isit,.75,{fadeOut:.2});
    q('commercial_pop',at.comfyEnd+.1,{gain:.35,duration:.35});for(const t of [at.isitEnd,at.hangonEnd,at.hours-1.4])q('commercial_pop',t+.05,{gain:.35,duration:.35});
    music('music_suspense_pulse',at.hours,at.turn,.55,{fadeOut:.2});q('oven_timer_beep',at.hours+.1,{gain:.2,duration:.65});q('commercial_pop',at.whatisEnd+.05,{gain:.35,duration:.35});
    q('clipboard_clack',at.turn+.95,{gain:.6,duration:.5});walk(at.turn+1.4,4);music('music_mystery_pizzicato',at.proof,at.p2,.8,{fadeOut:.1});
    for(const t of [at.p1,at.p2,at.p4])q('camera_click',t,{gain:.5,duration:.25});q('gameshow_correct',at.p1+.2,{gain:.2,duration:1.2});q('gameshow_wrong',at.p3,{gain:.25,duration:.9});q('gameshow_wrong',at.p5,{gain:.25,duration:.9});
    music('music_suspense_pulse',at.p2,at.closeM,.4,{fadeOut:.3});music('music_warm_pad',at.closeM,at.blueberry,.7,{fadeOut:.2});q('music_sad_trombone',at.barked+1.2,{kind:'music',gain:.3,duration:2.4});
    q('fridge_groan',at.stareB-.1,{gain:.12,duration:1.8,fadeOut:.4});
    // Act three: BASIL asks.
    walk(at.lunch+1.1,6,.25,.42);q('door_close',at.alone+2.1,{gain:.4,duration:.8});
    bed('station_offair_hum',at.mirror1,at.mirror1End,.5,'ambience',{fadeIn:.1,fadeOut:.1});q('music_suspense_stab',at.mirror1,{kind:'music',gain:.3,duration:2.4});
    q('commercial_pop',at.mayI,{gain:.3,duration:.35});q('commercial_pop',at.whatlunch,{gain:.3,duration:.35});
    music('music_warm_pad',at.closeK,at.mmf,.7,{fadeOut:.2});walk(at.fetch+.2,4,.3,.44);q('chair_scrape',at.fetch+1.9,{gain:.4,duration:1.1});q('chair_scrape',at.sit+.5,{gain:.2,duration:1});
    q('drawer_metal',at.box,{gain:.25,duration:.8});q('fabric_rustle',at.box+.9,{gain:.4,duration:.9});q('music_romantic_swell',at.closeB,{kind:'music',gain:.35,duration:4,fadeOut:.8});
    music('music_warm_pad',at.learned,at.whose,.7,{fadeOut:.2});bed('station_offair_hum',at.mirror2,at.party,.45,'ambience',{fadeIn:.1,fadeOut:.1});
    q('door_open_creak',at.party+.4,{gain:.25,duration:1.4,pan:.6});walk(at.party+1,3,.28,.4);
    music('music_warm_pad',at.evening,at.mugask,.7,{fadeOut:.3});q('paper_rustle',at.form+.05,{gain:.4,duration:1});q('fabric_rustle',at.form+.9,{gain:.6,duration:.4});q('fabric_rustle',at.form+2.4,{gain:.6,duration:.4});
    q('music_comedy_punctuation',at.yesno+1.1,{kind:'music',gain:.4,duration:1.2});
    // Tag: one more thing learned.
    bed('station_offair_hum',at.night,at.black,.24,'ambience',{fadeOut:.1});bed('amb_studio_room',at.night,at.black,.9,'ambience',{fadeOut:.1});
    q('light_switch',at.night+.05,{gain:.5,duration:.25});q('fridge_groan',at.night+2,{gain:.1,duration:3,fadeOut:.6});q('clipboard_clack',at.night+3.5,{gain:.35,duration:.5});q('fabric_rustle',at.place+.2,{gain:.3,duration:.9});q('clipboard_clack',at.place+1.6,{gain:.45,duration:.5});
    music('music_warm_pad',at.wordEnd-1.4,at.black,.75,{fadeIn:.8,fadeOut:.4});q('light_switch',at.out+1.4,{gain:.6,duration:.25});
  }
});
export default make;
