// NOBODY ASKED, episode one: "Pilot". The best hour of radio ever made, and what
// happened after it turned out that nobody had recorded it.
import {show} from './world.mjs';
import * as W from './world.mjs';
import * as Z from './ep1-art.mjs';
import * as A from '../../substandard-art.mjs';
import {cam,prop,put,shake,day,dusk,night,grip,reach} from '../kit.mjs';

// Bex works the left end of the desk, Kyle has the middle, Matthew is nearest the door.
const B=cam(366,384,1.75),K=cam(540,384,1.75),M=cam(800,384,1.75),KM=cam(670,384,1.5),BK=cam(430,384,1.5),WIDE=cam(640,360,1),CU=cam(640,330,1.25,640,326,1.36);
const cold=[
  ['hour','k',3.6,'...and we slept through every single stop. I was six.',cam(640,360,1,650,364,1.14),{label:'open'}],
  ['hour','m',3.5,"The driver stands up. She says, 'Boys. This is the depot.'",cam(800,384,1.6,800,384,1.75)],
  ['hour','k',2.4,'She gave me half her sandwich.',K],
  ['hour','m',3.6,'Then she put every light back on, and drove us home.',KM],
  ['hour','k',3.6,'A whole bus. Eleven miles. For two passengers.',cam(540,384,1.6,540,384,1.78)],
  ['closeM','m',4,"I've never said this. I wasn't asleep. I saw our stop go by.",CU],
  ['closeK','k',3,"...I know. I wasn't asleep either.",CU],
  ['hour',null,2.4,'',cam(366,384,1.5,366,384,1.7),{label:'pause'}],
  ['hour','m',1.7,'Nobody asked.',KM],
  ['hour','k',2.2,'We told you anyway.',KM,{label:'signoff'}],
  ['off',null,1.8,'',cam(640,360,1.1,640,360,1.16),{label:'off'}],
  ['off','k',2.4,"That is going to change somebody's life.",K],
  ['off','m',2.4,'One hour. One take. Bex, play it back.',M,{perf:{m:'present'},dir:{m:{gaze:'b'}}}],
  ['off','b',1.6,'Play what back?',B,{label:'what'}],
  ['off','m',1.9,'...You did RECORD it.',KM,{dir:{m:{gaze:'b',emotion:'nervous'},k:{gaze:'b',emotion:'nervous'}}}],
  ['off',null,2,'',cam(366,384,1.6,366,384,1.75),{label:'stare',dir:{b:{gaze:'camera'}}}],
  ['closeB0','b',2,'Nobody asked.',CU,{label:'nobody'}],
  ['title',null,4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['plan','b',2.6,"You said, 'Sit there and touch nothing.'",cam(640,360,1,630,364,1.1),{label:'plan'}],
  ['closeM0','m',1.9,'...That does sound like me.',CU],
  ['plan','b',3.4,"It was very good, if that helps. There's no evidence.",B],
  ['plan','m',2.8,'We do it again. Exactly the same, but recorded.',KM,{perf:{m:'argue'}}],
  ['plan','k',1.8,'With the same feelings?',K],
  ['closeM0','m',2.4,'The same feelings. In the same order.',CU],
  ['plan','m',2.8,'And Bex. From now on, record EVERYTHING.',cam(800,384,1.75),{perf:{m:'point-left'},dir:{m:{gaze:'b'}}}],
  ['plan','m',4,"When I say 'Thank you, and goodnight', publish it. Instantly.",cam(550,384,1.3),{dir:{m:{gaze:'b'}},perf:{m:'point-left'}}],
  ['plan','k',2.6,"Don't let him hear it first. He gets scared.",BK,{dir:{k:{gaze:'b'}},perf:{k:'nod'}}],
  ['jobs',null,3.4,'',cam(640,350,1,640,344,1.12),{label:'jobs'}],
  ['coats','b',4.2,'I trained in sound for three years. They pay me in dryer tokens.',cam(700,380,1.05,690,374,1.25),{label:'coats'}],
  ['coats',null,1.8,'',cam(690,374,1.3),{label:'coat'}],
  ['coats','b',2.2,'This was a full-length coat.',cam(690,374,1.3,690,370,1.42)],
  ['take','m',2.2,'Good EVENING.',cam(640,360,1.05,680,366,1.2),{label:'take'}],
  ['take','k',2,"What's happened to your voice?",K],
  ['closeM','m',1.9,'This is my radio voice.',CU,{dir:{m:{emotion:'confident'}}}],
  ['closeB','b',2.9,'The software thinks you are a washing machine.',CU],
  ['closeM','m',1.4,'...Which one?',CU,{dir:{m:{emotion:'nervous'}}}],
  ['closeB','b',1.6,'Number Four.',CU],
  ['take','k',2.2,'(jingle)',KM,{label:'jingle',perf:{k:'dance'}}],
  ['take','k',3.2,"That's the jingle for my segment. 'Is It Damp?'",K,{perf:{k:'present'}}]
];
const act2=[
  ['take','k',2.8,"I pick a thing up. Then I say if it's damp.",KM],
  ['take','m',1.6,'On the RADIO?',M],
  ['sock',null,2.4,'',CU,{label:'sock'}],
  ['sock','k',1.7,'...Damp.',cam(640,326,1.36),{label:'damp'}],
  ['take','m',1.8,"Kyle, it's a LAUNDROMAT.",KM,{perf:{m:'argue'}}],
  ['take','b',2.9,"The app needs a category. What's the show about?",BK],
  ['take','m',2.8,'Ideas. History. Commerce. The sea.',M,{perf:{m:'present'},dir:{m:{gaze:'camera'}}}],
  ['take','k',1.3,'Damp.',K],
  ['take','b',2.9,"It says 'Comedy', 'Crime', 'Nature' or 'Other'.",B,{dir:{b:{gaze:'laptop'}}}],
  ['take','m',1.6,"Put 'Important'.",M,{dir:{m:{gaze:'b'}}}],
  ['take','b',1.4,"It isn't there.",B],
  ['story','m',3.1,"Then we do the story. The story is what it's about.",cam(640,360,1.02,660,366,1.16),{label:'story'}],
  ['story',null,1.8,'',cam(366,384,1.6,366,384,1.72),{label:'feelings'}],
  ['story','m',3,'It was raining. We were on the bus.',cam(800,384,1.6,800,384,1.78),{label:'onbus'}],
  ['story','k',1.4,'IN the bus.',K,{label:'inbus'}],
  ['story',null,1.7,'',KM,{label:'frozen'}],
  ['story','k',2.8,"If we were ON the bus, we'd be on the roof.",K,{perf:{k:'point'}}],
  ['story','m',2.1,"Nobody says 'in the bus'.",M,{perf:{m:'argue'}}],
  ['story','k',2.8,"You're IN a car. IN a taxi. But ON a bus?",K,{perf:{k:'argue'}}],
  ['story','m',1.6,"Because it's BIGGER.",M],
  ['closeK','k',2.8,'A house is bigger. Are you ON your house?',CU],
  ['closeM',null,2,'',CU,{label:'house',dir:{m:{emotion:'nervous'}}}],
  ['story','m',1.6,'Bex. On, or in?',cam(550,384,1.3),{dir:{m:{gaze:'b'},k:{gaze:'b'}}}],
  ['closeB','b',1.6,'I walk.',CU],
  ['story','m',3,'We ask the listeners, then. On, or in? Write in.',M,{dir:{m:{gaze:'camera'}}}],
  ['story','k',1.9,"HA! He said 'write IN'!",KM,{perf:{k:'celebrate'}}],
  ['lease','p',4.6,"The lease says 'storage'. I ask: storage of what? He says: 'Content'.",cam(700,376,1.05,720,372,1.2),{label:'lease'}],
  ['lease','p',2.4,'I have put down traps.',cam(720,372,1.3),{label:'traps'}],
  ['lease',null,1.8,'',cam(720,372,1.3,720,368,1.42)]
];
const act3=[
  ['later','m',1.5,'ON.',cam(640,360,1.06),{label:'later'}],
  ['later','k',1.4,'IN.',KM],
  ['later','k',2.9,"You don't want a co-host. You want an audience.",K,{perf:{k:'point'}}],
  ['later','m',3.4,'It is a MICROPHONE, Kyle. What did you think it was for?',M,{perf:{m:'argue'}}],
  ['closeK','k',2.4,'I thought it was for us.',CU,{label:'us',dir:{k:{emotion:'shy'}}}],
  ['dial',null,2,'',cam(640,340,1.05,640,336,1.2),{label:'dial'}],
  ['spin','m',2,'NOT NOW, NUMBER FOUR!',shake(660,372,1.25,13),{label:'spin',perf:{m:'flail'}}],
  ['spin','k',2.4,'WHY DID YOU EVEN ASK ME TO DO THIS?',shake(540,384,1.7,11),{perf:{k:'argue'}}],
  ['hush','m',3,'BECAUSE YOU STOPPED COMING ROUND ON TUESDAYS!',cam(800,384,1.7),{label:'hush'}],
  ['hush',null,3,'',cam(640,360,1.02,630,362,1.1),{label:'silence'}],
  ['closeK','k',1.8,'...Tuesdays?',CU],
  ['hush','m',2.8,'...Well. Thank you, and goodnight.',M,{label:'bye',dir:{m:{gaze:'camera',emotion:'nervous'}}}],
  ['hush',null,2.8,'',cam(640,360,1.06,560,366,1.2),{label:'walk',dir:{k:{gaze:'m'},b:{gaze:'laptop',handTarget:grip('laptop','right',[0,-30])}}}],
  ['posted',null,3,'',cam(640,346,1.02,640,342,1.14),{label:'posted'}],
  ['gone',null,1.9,'',cam(640,366,1.12),{label:'snap',perf:{k:'surprised'}}],
  ['back','m',2.2,'Somebody has put down TRAPS.',cam(853,384,1.5),{label:'back'}],
  ['closeK0','k',2.4,'You could have just rung me.',CU,{dir:{k:{emotion:'warm'}}}],
  ['back','m',2.9,"I panicked. I've eaten forty-two eggs.",cam(914,384,1.75)],
  ['eggs',null,2,'',cam(560,360,1.15,700,360,1.15),{label:'eggs'}],
  ['back','k',1.8,"...I'm free Tuesdays.",cam(853,384,1.42,853,384,1.5)],
  ['backB','b',3,"It's published, by the way. You said the words.",B,{label:'words'}],
  ['back','m',2.6,'How many people have heard about TUESDAYS?',cam(914,384,1.75),{perf:{m:'nervous'},dir:{m:{emotion:'nervous'}}}],
  ['backB','b',1.2,'None.',B],
  ['back','m',1.8,'Oh, thank goodness.',cam(853,384,1.5)],
  ['zero',null,2.2,'',cam(640,356,1,640,350,1.12),{label:'zero'}],
  ['closeK0','k',1.5,'...NONE?',CU],
  ['wait',null,2.4,'',cam(640,360,1.05,630,364,1.14),{label:'wait'}],
  ['closeK0','k',2.8,'She drove a whole bus for two.',CU,{label:'two'}],
  ['closeM0','m',2.1,"I'd have settled for one.",CU,{dir:{m:{emotion:'shy'}}}],
  ['wait',null,1.9,'',cam(560,372,1.25),{label:'phone'}],
  ['one',null,2.4,'',cam(640,350,1,640,340,1.2),{label:'one'}],
  ['joy','k',1.3,'ONE!',cam(670,378,1.4),{label:'joy',perf:{k:'celebrate',m:'surprised'}}],
  ['joy',null,2.8,'',cam(640,360,1.05),{label:'dancing'}],
  ['close',null,1.7,'',cam(640,350,1.04,640,348,1.08),{label:'cheek'}],
  ['close','k',1.8,'...Damp.',cam(640,348,1.08,640,346,1.12)],
  ['close','m',2.2,"It's a laundromat, Kyle.",cam(640,346,1.12)],
  ['last','m',2,'Bex. Are you recording?',KM,{label:'last',dir:{m:{gaze:'b'},k:{gaze:'b'}}}],
  ['closeB','b',1.8,'Nobody asked.',CU],
  ['last',null,1.8,'',cam(366,384,1.6,366,384,1.72),{label:'yes'}],
  ['last','m',2.8,'It was raining. We were on the bus.',cam(800,384,1.65,800,384,1.76),{label:'again'}],
  ['last','k',1.6,'IN the bus.',KM,{label:'inagain'}]
];
const tag=[
  ['last',null,3,'',cam(660,364,1.2,640,360,1),{label:'tag',perf:{m:'argue',k:'argue'}}],
  ['vent',null,6,'',cam(640,360,1.05,640,350,1.14),{label:'vent'}],
  ['vent',null,5.6,'',cam(640,350,1.14,640,344,1.22),{label:'settle'}],
  ['last','k',2.4,'(jingle)',K,{label:'jingle2',perf:{k:'dance'}}],
  ['hum',null,5.4,'',cam(640,344,1.22,640,350,1.05),{label:'hum'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,52],[act1,54],[act2,70],[act3,98],[tag,26]];

const desk=prop('desk',W.desk(),640,704,800);
const mics=[prop('mic1',W.mic(),540,530,820),prop('mic2',W.mic(),800,530,820)];
const laptop=prop('laptop',W.laptop(),330,526,822),deckRec=prop('recorder',W.recorder(),668,528,821);
const mugK=prop('mugk',W.mug('#2'),610,530,823),mugM=prop('mugm',W.mug('#1'),884,530,823);
const cans=['k','m'].map(id=>prop('cans-'+id,W.headphones(id==='k'?'#8fe0ff':'#ff7ab8'),0,-345,830,{ownerId:id,scale:.82}));
const kit=[desk,...mics,laptop,deckRec,mugK,mugM];
const hosts=(m={},k={})=>[put('b',300,692,.98,{z:500}),put('k',540,700,1.04,{z:501,...k}),put('m',800,700,1.05,{z:502,...m})];
// A cue card in Bex's hand for one beat.
const card=(id,rows,from,to)=>prop(id,Z.cue(rows),116,-232,830,{ownerId:'b',start:from,end:to});
const holding=id=>({b:{gaze:'camera',handTarget:grip(id,'right',[0,28])}});
// Vent artwork hangs off the bottom-left corner, out of shot, along with its floor shadow.
const FAR=doc=>Z.away(doc,616,-374);
const jitter=(p,from,to,n=5)=>({...p,path:Array.from({length:Math.ceil((to-from)/.12)},(_,i)=>({at:from+i*.12,x:p.x+(i%2?n:-n),y:p.y-(i%3)*n*.7}))});

function scenes(at){
  const on=W.studio(),dark=W.studio({air:false});
  const mess=[prop('mug3',W.mug('#3'),936,530,824),prop('mug4',W.mug('#4'),440,530,824),prop('mug5',W.mug('#5'),480,532,825),prop('mug6',W.mug('#6'),720,532,824)];
  const phone=prop('handy',W.phone(),64,-246,830,{ownerId:'b',scale:.95});
  return [
    {id:'hour',name:'The perfect hour',...dusk,backdrop:on,placements:hosts(),props:[...kit,...cans,card('pausecard',['LONG','PAUSE'],at.pause,at.pauseEnd)]},
    {id:'closeM',name:'Matthew, close',...dusk,backdrop:Z.closer(on,800,300,1.9),placements:[put('m',640,1130,2.4,{z:500})],props:[cans[1]]},
    {id:'closeK',name:'Kyle, close',...dusk,backdrop:Z.closer(on,430,300,1.9),placements:[put('k',640,1130,2.4,{z:500})],props:[cans[0]]},
    {id:'closeB0',name:'Bex, close',...dusk,backdrop:Z.closer(dark,330,300,1.9),placements:[put('b',640,1130,2.4,{z:500})],props:[]},
    {id:'closeB',name:'Bex, close, on air',...dusk,backdrop:Z.closer(on,330,300,1.9),placements:[put('b',640,1130,2.4,{z:500})],props:[]},
    {id:'closeK0',name:'Kyle, waiting',...dusk,backdrop:Z.closer(dark,430,300,1.9),placements:[put('k',640,1130,2.4,{z:500})],props:[]},
    {id:'closeM0',name:'Matthew, off air',...dusk,backdrop:Z.closer(dark,800,300,1.9),placements:[put('m',640,1130,2.4,{z:500})],props:[]},
    {id:'off',name:'Off air',...dusk,backdrop:dark,placements:hosts(),props:kit},
    {id:'title',name:'Title card',...day,backdrop:W.title('Episode one: Pilot'),placements:[],props:[]},
    {id:'plan',name:'The plan',...dusk,backdrop:dark,placements:hosts(),props:kit},
    {id:'jobs',name:"Bex's list",...day,backdrop:W.card([['BEX: JOBS',30,'#8b7a96'],['1. Record EVERYTHING',50],["2. 'Thank you, and goodnight' = PUBLISH",34],['3. New coat',50,'#c8407f']],{w:800,h:290}),placements:[],props:[]},
    {id:'coats',name:'Documentary corner',...night,backdrop:W.laundromat(),placements:[put('b',690,838,1.42,{z:500})],props:[prop('coat',Z.coat(),76,-292,520,{ownerId:'b',start:at.coat})]},
    {id:'take',name:'Take two',...dusk,backdrop:on,placements:hosts(),props:[...kit,...cans,prop('notes',Z.away(Z.notes(),46,-332),0,-60,835,{ownerId:'k',start:at.jingle,end:at.jingleEnd})]},
    {id:'sock',name:'Is it damp?',...dusk,backdrop:Z.closer(on,430,300,1.9),placements:[put('k',640,1130,2.4,{z:500})],props:[cans[0],prop('sock',Z.sock(),82,-354,540,{ownerId:'k',scale:.56})]},
    {id:'story',name:'The story, again',...dusk,backdrop:on,placements:hosts(),props:[...kit,...cans,card('feelcard',['FEELINGS'],at.feelings,at.feelingsEnd)]},
    {id:'lease',name:'The landlady',...day,backdrop:W.laundromat({night:false}),placements:[put('p',720,834,1.42,{z:500})],props:[prop('trap',Z.trap(),106,-232,520,{ownerId:'p'})]},
    {id:'later',name:'Forty minutes later',...dusk,backdrop:on,placements:hosts(),props:[...kit,...mess,...cans]},
    {id:'dial',name:'Number Four',...day,backdrop:Z.panel(),placements:[],props:[prop('soak',Z.pointer(),640,300,30,{rotation:58,end:at.dial+.8}),prop('spinning',Z.pointer(),640,300,30,{rotation:180,start:at.dial+.8})]},
    {id:'spin',name:'Spin cycle',...dusk,backdrop:on,placements:hosts(),props:[desk,...cans,...[...mics,laptop,deckRec,mugK,mugM,...mess].map(p=>jitter(p,at.spin,at.hush)),prop('suds',Z.away(W.bubble(),0,-195),978,704,60,{scale:1.2})]},
    {id:'hush',name:'It stops',...dusk,backdrop:on,placements:hosts({path:[{at:at.walk+.3,x:800,y:700},{at:at.walk+2.7,x:1235,y:700}]}),props:[...kit,...mess,{...cans[0]},{...cans[1],end:at.walk},prop('cans-off',W.headphones(),1000,524,826,{scale:.82,rotation:180,start:at.walk}),prop('suds',Z.away(W.bubble(),0,-195),978,704,60,{scale:1.2}),card('pausecard',['LONG','PAUSE'],at.silence+1.1,at.silenceEnd)]},
    {id:'posted',name:'Published',...day,backdrop:W.card([['PUBLISHED!',64,'#c8407f'],["'On the Bus or In the Bus?'",44],['47 minutes. No edits.',30,'#5b6a72'],['Category: Nature',34,'#2f7a46']],{w:800,h:320}),placements:[],props:[]},
    {id:'gone',name:'Snap',...dusk,backdrop:on,placements:[put('b',300,692,.98,{z:500}),put('k',620,700,1.04,{z:501})],props:[...kit,...mess,cans[0],prop('cans-off',W.headphones(),1000,524,826,{scale:.82,rotation:180}),prop('snapped',Z.snap(),1010,390,840,{scale:.3,start:at.snap+.5,end:at.snap+1.5,path:[{at:at.snap+.62,x:1010,y:390,scale:1.15},{at:at.snap+.8,x:1010,y:390,scale:1}]})]},
    {id:'back',name:'The corridor bites back',...dusk,backdrop:dark,placements:[put('k',800,700,1.04,{z:501}),put('m',1130,702,1.05,{z:502})],props:[...kit.filter(p=>p.id!=='mic2'),...mess,prop('mic2',W.mic(),930,530,820),prop('shoe',Z.trapped(),-84,-262,830,{ownerId:'m',scale:.9})]},
    {id:'backB',name:'Bex has news',...dusk,backdrop:dark,placements:[put('b',300,692,.98,{z:500})],props:[...kit,...mess]},
    {id:'eggs',name:'Forty-two eggs',...dusk,backdrop:Z.closer(dark,272,190,2.6),placements:[],props:[]},
    {id:'zero',name:'No listeners',...day,backdrop:W.stats(0,'listeners','Tell a friend!'),placements:[],props:[]},
    {id:'wait',name:'Waiting',...dusk,backdrop:dark,placements:hosts(),props:[...kit,...mess,phone]},
    {id:'one',name:'One listener',...day,backdrop:W.stats(1,'listener','Listening now'),placements:[],props:[]},
    {id:'joy',name:'One!',...dusk,backdrop:on,placements:hosts(),props:[...kit,...mess,prop('suds',Z.away(W.bubble(),0,-195),978,704,60,{scale:1.3}),prop('suds2',Z.away(W.bubble(),0,-130),690,704,60,{scale:1.5})]},
    {id:'close',name:'Is it damp?',...dusk,backdrop:Z.closer(on,560,300,1.7),placements:[put('k',428,1010,1.95,{z:500}),put('m',800,1010,1.95,{z:499})],props:[prop('tear',Z.tear(),13,-350,520,{ownerId:'m',scale:.75})]},
    {id:'last',name:'Take three',...dusk,backdrop:on,placements:hosts(),props:[...kit,...mess,...cans,card('yescard',['YES.'],at.yes,at.yesEnd),prop('notes',Z.away(Z.notes(),46,-332),0,-60,835,{ownerId:'k',start:at.jingle2,end:at.jingle2End})]},
    {id:'vent',name:'The vent',...night,backdrop:Z.duct(),placements:[],props:[
      prop('lamplight',FAR(Z.lamplight()),24,704,10,{start:at.vent+2.4}),prop('armchair-shape',Z.armchair(),560,400,20,{start:at.vent+2.4}),
      prop('somebody',Z.somebody(),1240,300,22,{start:at.vent+2.4,path:[{at:at.vent+3.4,x:1240,y:300},{at:at.vent+5.8,x:566,y:290},{at:at.settle+.5,x:560,y:292},{at:at.settle+1.3,x:560,y:384},{at:at.settle+1.6,x:560,y:374}]}),
      prop('grille',FAR(Z.grille()),24,704,40),prop('spill',FAR(Z.spill()),24,704,50,{start:at.vent+2.4})]},
    {id:'hum',name:'Somebody hums it back',...night,backdrop:Z.duct(),placements:[],props:[prop('lamplight',FAR(Z.lamplight()),24,704,10),prop('armchair-shape',Z.armchair(),560,400,20),prop('somebody',Z.somebody(),560,374,22,{path:[1,1.6,2.2,2.8,3.4,4].map((d,i)=>({at:at.hum+d,x:[560,572,550,570,552,560][i],y:i%2?370:375}))}),
      prop('grille',FAR(Z.grille()),24,704,40),prop('spill',FAR(Z.spill()),24,704,50),prop('notes',Z.away(Z.notes(),374,-237),24,704,60,{scale:1.7,start:at.hum+1})]},
    {id:'black',name:'Cut to black',...day,backdrop:A.black(),placements:[],props:[]}
  ];
}
const talk={b:{gaze:'m'},k:{gaze:'m'},m:{gaze:'k'}},still={b:{gaze:'camera'}};
const looks={
  hour:{b:{gaze:'k',emotion:'warm'},k:{gaze:'m',emotion:'warm'},m:{gaze:'k',emotion:'warm'}},closeM:{m:{gaze:'camera',emotion:'shy'}},closeK:{k:{gaze:'camera',emotion:'warm'}},closeK0:{k:{gaze:'camera',emotion:'exhausted'}},closeM0:{m:{gaze:'camera',emotion:'nervous'}},closeB:{b:{gaze:'camera',emotion:'deadpan'}},closeB0:{b:{gaze:'camera',emotion:'deadpan'}},
  off:{b:{gaze:'m'},k:{gaze:'m',emotion:'warm'},m:{gaze:'k',emotion:'triumphant'}},plan:{b:{gaze:'m'},k:{gaze:'m',emotion:'nervous'},m:{gaze:'k'}},
  coats:{b:{gaze:'camera',emotion:'deadpan'}},take:talk,story:talk,sock:{k:{gaze:'sock',emotion:'suspicious',handTarget:reach(812,408)}},
  lease:{p:{gaze:'camera',emotion:'suspicious',handTarget:grip('trap','right',[0,28])}},
  later:{b:{gaze:'camera',emotion:'exhausted'},k:{gaze:'m',emotion:'angry'},m:{gaze:'k',emotion:'angry'}},spin:{b:{gaze:'laptop'},k:{gaze:'m',emotion:'angry'},m:{gaze:'k',emotion:'angry'}},
  hush:{b:{gaze:'camera'},k:{gaze:'m',emotion:'nervous'},m:{gaze:'k',emotion:'nervous'}},gone:{b:{gaze:'laptop'},k:{gaze:'camera',emotion:'nervous'}},
  back:{k:{gaze:'m',emotion:'warm'},m:{gaze:'k',emotion:'exhausted',handTarget:grip('shoe','left',[0,28])}},backB:{b:{gaze:'laptop'}},
  wait:{b:{gaze:'handy',handTarget:grip('handy','right',[0,28])},k:{gaze:'laptop',emotion:'exhausted'},m:{gaze:'laptop',emotion:'exhausted'}},
  joy:{b:{gaze:'camera',emotion:'deadpan'},k:{gaze:'m',emotion:'excited'},m:{gaze:'k',emotion:'triumphant'}},close:{k:{gaze:'m',emotion:'warm',handTarget:reach(730,338)},m:{gaze:'k',emotion:'shy'}},
  last:{b:{gaze:'camera'},k:{gaze:'m',emotion:'warm'},m:{gaze:'k',emotion:'warm'}}
};
for(const [rows,label,id] of [[cold,'pause','pausecard'],[act2,'feelings','feelcard'],[act3,'silence','pausecard'],[act3,'yes','yescard']]){const row=rows.find(r=>r[5]?.label===label);row[5].dir={...row[5].dir,...holding(id)}}
act1.filter(r=>r[0]==='coats'&&r[5]?.label!=='coats').forEach(r=>{(r[5]??=(r[5]={})).dir={b:{handTarget:grip('coat','right',[0,28])}}});
const stance={hour:{m:'lean-mic',k:'lean-mic'},joy:{m:'dance',k:'dance'},later:{b:'arms-folded'}};

const make=()=>show.build({
  number:1,name:'Pilot',brief:'The best hour of radio ever made, and the argument that replaced it.',acts,scenes,looks,stance,
  overlays:at=>[
    {type:'lower-third',start:at.coats+.4,duration:3.4,title:'Producer',detail:'Also engineer, writer and Accounts'},
    {type:'lower-third',start:at.lease+.4,duration:3.6,title:'Landlady',detail:'Lives upstairs. Prefers quiet.'},
    {type:'lower-third',start:at.later+.1,duration:3.4,title:'Forty minutes later',detail:'Still the bus'}
  ],
  sound:(at,{q,bed})=>{
    const room=(a,b,g=.7)=>{bed('amb_studio_room',a,b,g);bed('dishwasher_hum',a,b,.16)};
    room(0,at.title);bed('music_warm_pad',.1,at.what,.95,'music',{fadeOut:.08});
    q('light_switch',at.off+.1,{gain:.42});q('fabric_rustle',at.off+.5,{gain:.35});q('music_jazz_sting',at.title,{kind:'music',gain:.65,duration:2.6});
    room(at.title,at.jobs);bed('music_mystery_pizzicato',at.plan+.4,at.jobs,.8,'music');q('paper_rustle',at.jobs+.1,{gain:.5,duration:1.4});bed('amb_studio_room',at.jobs,at.coats,.6);
    bed('dishwasher_hum',at.coats,at.take,.7);q('fabric_rustle',at.coat+.1,{gain:.5,duration:.9});
    room(at.take,at.lease);q('light_switch',at.take+.05,{gain:.5});bed('music_mystery_pizzicato',at.take+2,at.jingle,.7,'music',{fadeOut:.1});
    q('commercial_jingle_sting',at.jingle+.05,{gain:.45,duration:2.2});bed('music_suspense_pulse',at.sock,at.damp,.7,'music',{fadeOut:.05});q('commercial_jingle_sting',at.damp+1.1,{gain:.35,duration:1.6,fadeOut:.4});
    bed('music_mystery_pizzicato',at.damp+2,at.story,.7,'music');bed('music_warm_pad',at.feelings,at.inbus,.95,'music',{fadeOut:.06});bed('music_mystery_pizzicato',at.frozen+1.7,at.lease,.7,'music');
    bed('dishwasher_hum',at.lease,at.later,.6);q('impact_slap',at.traps+2.1,{gain:.3,duration:.3});
    room(at.later,at.dial);bed('music_suspense_pulse',at.later,at.us,.4,'music');q('drawer_metal',at.dial+.7,{gain:.35,duration:.8});bed('dishwasher_hum',at.dial,at.spin,.9);
    bed('dishwasher_hum',at.spin,at.hush+.9,.75,'sfx',{fadeIn:.1,fadeOut:.05});bed('truck_rev',at.spin,at.hush+.9,.15,'sfx',{fadeIn:.1,fadeOut:.05});
    for(let i=0;i<4;i++)q('plate_clink',at.spin+.4+i*1.1,{gain:.15,duration:.7});q('impact_metal_clang',at.hush+.85,{gain:.16,duration:1.8});
    bed('amb_studio_room',at.hush+.8,at.posted,.62);q('paper_rustle',at.silence+1,{gain:.25,duration:1.4});for(let i=0;i<5;i++)q('footstep_wood',at.walk+.4+i*.45,{gain:.36,duration:.42,pan:.1+i*.15});q('keyboard_typing',at.walk+1.2,{gain:.3,duration:1,fadeOut:.2});
    q('commercial_sparkle',at.posted+.1,{gain:.45,duration:1});room(at.posted,at.zero);q('impact_slap',at.snap+.45,{gain:.42,duration:.3,pan:.6});q('impact_thud',at.snap+.7,{gain:.34,duration:.7,pan:.6});
    bed('music_warm_pad',at.back+2.4,at.words,.6,'music');q('music_comedy_punctuation',at.eggs+.2,{kind:'music',gain:.4,duration:1.2});
    bed('amb_studio_room',at.zero,at.one,.6);q('gameshow_wrong',at.zero+.2,{gain:.25,duration:.9});bed('music_warm_pad',at.wait+1,at.phone,.6,'music');q('phone_mobile_buzz',at.phone+.5,{gain:.2,duration:.8,pan:-.4});
    q('microwave_ding',at.one+.15,{gain:.6,duration:1.8});room(at.one,at.tag);q('riser_short',at.one+1,{gain:.3,duration:1.6});bed('music_rock_1994_theme',at.joy,at.cheek,.8,'music',{fadeIn:.05,fadeOut:.4});
    bed('music_warm_pad',at.cheek,at.inagain,.85,'music',{fadeOut:.06});q('paper_rustle',at.yes+.1,{gain:.35,duration:1.4});
    bed('amb_studio_room',at.tag,at.black,.65,'ambience',{fadeOut:.05});bed('dishwasher_hum',at.tag,at.vent,.2);bed('music_mystery_pizzicato',at.tag,at.vent,.55,'music');
    for(let i=0;i<4;i++)q('footstep_carpet',at.vent+.7+i*.45,{gain:.5,duration:.42});q('light_switch',at.vent+2.35,{gain:.45});for(let i=0;i<4;i++)q('footstep_carpet',at.vent+3.8+i*.5,{gain:.55,duration:.42,pan:.5-i*.15});
    q('door_open_creak',at.settle+.6,{gain:.24,duration:1.1,fadeOut:.2});q('fabric_rustle',at.settle+1,{gain:.45,duration:.9});q('pouring_water',at.settle+2.2,{gain:.25,duration:1.6,fadeOut:.2});q('cup_set_down',at.settle+4.2,{gain:.5,duration:.6});
    q('commercial_jingle_sting',at.jingle2+.05,{gain:.45,duration:2.2});q('commercial_jingle_sting',at.hum+1,{gain:.2,duration:2.2});q('music_romantic_swell',at.hum+.3,{kind:'music',gain:.45,duration:5});
  }
});
export default make;
