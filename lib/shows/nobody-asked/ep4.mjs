// NOBODY ASKED, episode four: "Live". One night at the bingo hall, two identical
// betrayals, and an answer to a question from episode one.
import {show} from './world.mjs';
import * as W from './world.mjs';
import * as L from './ep4-art.mjs';
import * as A from '../../substandard-art.mjs';
import {cam,prop,put,day,dusk,night,grip} from '../kit.mjs';

const V1=cam(450,388,1.7),G1=cam(830,388,1.7);
const cold=[
  ['voss',null,2.4,'',cam(640,360,1,640,372,1.1),{label:'open'}],
  ['voss','v',1.9,'You will take the job.',V1],
  ['voss','m',1.8,'...I will take the job.',G1],
  ['voss','v',2.4,'Wonderful. Every Tuesday. The contract.',V1],
  ['voss','m',2.2,'It went through the wash. It shrank.',G1,{perf:{m:'sit-perch'}}],
  ['tiny',null,2.2,'',cam(640,366,1.15,600,366,1.5),{label:'tiny'}],
  ['voss','m',2.1,'Any questions for me?',G1,{label:'any'}],
  ['voss','v',3,"Eleven years on air. I've never had one.",cam(450,388,1.6,450,384,1.75)],
  ['voss','m',2,"It's an interview show.",G1],
  ['voss','m',2.5,"My co-host can't know. He'd be crushed.",G1,{label:'crushed',dir:{m:{gaze:'v',emotion:'shy'}}}],
  ['swap',null,3.6,'',cam(640,360,1),{label:'swap'}],
  ['voss2','k',2.4,"I'll take the job. Ooh. Warm chair.",G1,{label:'warm'}],
  ['voss2','v',1.2,'Thank you.',V1],
  ['voss2','v',2,'You have already signed.',V1],
  ['voss2','k',1.3,'...Did I?',G1],
  ['voss2','v',1.2,'Small.',V1],
  ['voss2','k',2.4,"Matthew can't know. He'd be crushed.",G1,{dir:{k:{gaze:'v',emotion:'shy'}}}],
  ['voss2','v',1.5,'So you said.',V1],
  ['vossEnd','v',3.2,'Nice chap. He came in twice.',cam(560,380,1.25,480,384,1.6),{label:'nice'}],
  ['title',null,4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const MK=cam(425,386,1.7),BX=cam(850,386,1.75),GD=cam(904,384,1.75);
const act1=[
  ['wings',null,2.2,'',cam(640,360,1,600,366,1.1),{label:'wings'}],
  ['wings','m',2.5,'Our first live show. What if nobody comes?',MK],
  ['wings','g',1.5,'FULL HOUSE!',cam(690,362,1.02,730,366,1.08),{label:'full',dir:{m:{gaze:'g',emotion:'excited'},k:{gaze:'g'}}}],
  ['wings','k',1.7,'A FULL HOUSE!',MK,{perf:{k:'celebrate',m:'celebrate'}}],
  ['wings','b',1.7,"That's bingo.",BX,{label:'bingo'}],
  ['cutaway','b',4.4,'We sold none. We gave away ten. Eleven came back.',cam(620,380,1.05,560,372,1.45),{label:'cutaway'}],
  ['cutaway',null,1.7,'',cam(560,366,1.68),{label:'stare'}],
  ['wings','m',2.6,"You know what? Open with 'Is It Damp?'",MK,{label:'kind',perf:{m:'present'}}],
  ['wings','k',1.8,"You HATE 'Is It Damp?'",cam(520,384,1.75)],
  ['wings','m',1.7,'I could hate it less.',cam(390,384,1.75)],
  ['wings','k',2,'Then YOU should do the Voice.',MK],
  ['wings','m',2.5,'You said it sounds like a haunted fridge.',MK],
  ['fridge','k',1.8,"It's a GOOD fridge.",cam(640,330,1.25,640,326,1.36)],
  ['wings','b',2.2,"You're being nice. Is somebody dying?",BX],
  ['wings','b',1.6,'Is somebody LEAVING?',cam(840,384,1.8),{label:'leaving'}],
  ['wings',null,2.4,'',cam(458,382,1.5,458,380,1.65),{label:'guilt',dir:{m:{gaze:'none',emotion:'nervous'},k:{gaze:'camera',emotion:'nervous'}},perf:{m:'nervous',k:'nervous'}}],
  ['wings','g',2.2,"All yours, lads. They've gone home.",cam(800,380,1.35),{label:'gord'}],
  ['wings','m',2,'Then who are we doing it FOR?',MK],
  ['wings','g',4,"Some nights it's me and the radiator. I still call the numbers.",GD],
  ['wings','k',1.1,'Why?',cam(520,384,1.75)],
  ['wings','g',2.8,"Well... they won't call themselves.",cam(904,384,1.75,920,380,1.8)]
];
const two=cam(560,384,1.5),SM=cam(420,384,1.75),SK=cam(700,384,1.75),CT=cam(640,330,1.25,640,326,1.36);
const out={m:{gaze:'camera'},k:{gaze:'camera'}};
const act2=[
  ['stage',null,2.4,'',cam(640,360,1,630,366,1.08),{label:'stage',dir:out}],
  ['stage','m',2.6,'Good evening, and welcome... everybody.',cam(420,384,1.6,420,384,1.75),{dir:out}],
  ['house',null,2.6,'',cam(640,360,1,640,366,1.08),{label:'empty'}],
  ['stage','m',1.9,"It's a listening crowd.",two,{perf:{m:'present'},dir:{k:{gaze:'camera'}}}],
  ['stage','k',2,'IS IT DAMP? (jingle)',SK,{label:'jingle',perf:{k:'dance'},dir:{k:{gaze:'camera'}}}],
  ['stage','m',1.7,'Beautiful. Do it again.',SM,{perf:{m:'nod'}}],
  ['bex',null,2.1,'',cam(560,430,1.5),{label:'card1'}],
  ['stage','k',2,"I've got nothing to say. You?",two,{perf:{k:'shrug'},dir:{m:{gaze:'camera',emotion:'nervous'},k:{gaze:'camera',emotion:'nervous'}}}],
  ['bex',null,2,'',cam(560,430,1.5,560,430,1.6),{label:'card2'}],
  ['stage','m',1.8,"I took Sterling's job.",SM,{label:'conf',dir:{m:{gaze:'k',emotion:'shy'}}}],
  ['stage','k',1.8,"I took Sterling's job.",SK,{dir:{k:{gaze:'m',emotion:'shy'}}}],
  ['stage',null,2.8,'',cam(698,393,1.1),{label:'both',dir:{m:{gaze:'ball14'},k:{gaze:'ball14'}}}],
  ['bex','b',1.5,'Fourteen.',cam(560,384,1.6),{label:'fourteen'}],
  ['stage','m',1.4,'How COULD you?',two,{label:'how',perf:{m:'argue'}}],
  ['stage','k',2.3,'On THURSDAY! At quarter past two!',two,{perf:{k:'argue'}}],
  ['stage','m',1.8,'...I was at two.',SM,{perf:{m:'think'}}],
  ['stage','k',1.8,'The chair was WARM.',SK,{perf:{k:'surprised'}}],
  ['stage','m',1.7,'That was me.',SM,{perf:{m:'concerned'},dir:{m:{gaze:'none',emotion:'shy'}}}],
  ['stage','m',2.3,'Well, go on, then. Go and be velvet.',two,{perf:{m:'point'}}],
  ['stage','k',2.4,"I can't. I rang him Friday and quit.",SK,{perf:{k:'shrug'}}],
  ['stage','m',2.4,'...I rang him Friday and quit.',SM,{perf:{m:'surprised'},label:'quit'}],
  ['vossCut','v',3.8,'He took the job twice. Then he resigned twice.',cam(760,380,1.05,800,372,1.4),{label:'vossCut'}],
  ['vossCut','v',2.4,'Thorough.',cam(800,366,1.65),{label:'thorough'}],
  ['closeM','m',3.3,'I did the Voice for him. He said it was perfect.',CT,{label:'closeM'}],
  ['closeK','k',1.4,'Oh, Matt.',CT],
  ['closeM','m',2.4,"I've never been so lonely.",cam(640,326,1.4)],
  ['stage','k',3.2,"I hummed 'Is It Damp?' in his lift. Nobody groaned.",SK,{label:'lift'}],
  ['stage','m',1.6,"I'd have groaned.",SM,{dir:{m:{gaze:'k',emotion:'warm'}}}],
  ['stage','k',1.8,'I KNOW you would.',SK,{dir:{k:{gaze:'m',emotion:'warm'}}}],
  ['stage','m',2,'And it was Tuesdays.',SM,{perf:{m:'shrug'},dir:{m:{gaze:'k',emotion:'shy'}}}],
  ['stage','k',2.2,'I know. Tuesdays are us.',two,{label:'tuesdays',dir:{m:{gaze:'k',emotion:'warm'},k:{gaze:'m',emotion:'warm'}}}],
  ['arrive',null,4,'',cam(640,330,1.12,640,360,1),{label:'arrive'}],
  ['arrive','p',1.9,'Is this one free?',cam(640,384,1.4),{label:'free',perf:{p:'point'}}]
];
const FP=cam(640,390,1.6),RW=cam(640,392,1.35),RB=cam(738,350,1.7),RL=cam(560,390,1.6),RR=cam(730,390,1.6);
const act3=[
  ['stage','m',2.5,"It's Mrs. Petrakis. It's about the RENT.",two,{perf:{m:'nervous'},label:'rent',dir:{m:{gaze:'k',emotion:'nervous'},k:{gaze:'camera',emotion:'nervous'}}}],
  ['stage','k',1.5,'Act like a podcast.',SK,{dir:{k:{gaze:'m',emotion:'nervous'}}}],
  ['stage','m',2.2,'Any... questions from the audience?',SM,{perf:{m:'present'},dir:out}],
  ['front','p',1.7,'I have an answer.',cam(640,388,1.3),{label:'front'}],
  ['front','p',2.2,"It is 'on' the bus.",FP],
  ['stage',null,1.9,'',two,{perf:{m:'triumphant'},label:'bus',dir:{m:{gaze:'k',emotion:'triumphant'},k:{gaze:'m',emotion:'nervous'}}}],
  ['stage','k',3.2,"'On' the bus or 'in' the bus? That was episode ONE!",SK,{perf:{k:'argue'},dir:out}],
  ['front','p',3,'I shouted it down. The vent only works one way.',FP],
  ['stage','m',1.3,'The VENT?',SM,{perf:{m:'surprised'},label:'vent',dir:out}],
  ['upstairs',null,2.4,'',cam(640,360,1,700,368,1.12),{label:'upstairs'}],
  ['upstairs','p',3.3,'I heard voices in my storage room. I put down traps.',cam(720,384,1.45)],
  ['upstairs','p',2.5,'Then I put down a chair.',cam(720,384,1.6,720,382,1.7),{label:'settle'}],
  ['upstairs','p',2,'(jingle)',cam(740,384,1.3,760,384,1.15),{label:'hum',dir:{p:{gaze:'none',emotion:'warm'}}}],
  ['stage','k',2.5,"YOU'RE our one listener! On the counter!",two,{perf:{k:'celebrate'},dir:out,label:'one'}],
  ['front','p',2.5,'I do not have a counter. I have a vent.',cam(640,388,1.4)],
  ['stage','m',1.5,"Then who's the one?",two,{perf:{m:'shrug'},dir:{m:{gaze:'k'}}}],
  ['phone',null,2,'',cam(560,384,1.4,560,384,1.55),{label:'phone'}],
  ['phone','b',2.3,"...I walk. It's a long walk.",cam(560,384,1.7)],
  ['front','p',2,'The first one was the best one.',FP,{label:'first1',dir:{p:{gaze:'camera',emotion:'warm'}}}],
  ['stage','k',3.2,'The first one never recorded. NOBODY heard it.',two,{perf:{k:'argue'},dir:out}],
  ['front','p',3.4,'Two small boys, on the last bus. All the lights back on.',cam(640,388,1.4,640,386,1.6),{label:'boys',dir:{p:{gaze:'camera',emotion:'warm'}}}],
  ['stage','k',2.4,'She drove a whole bus for two.',SK,{dir:{k:{gaze:'camera',emotion:'warm'}}}],
  ['front','p',2.3,'Eleven miles. The number 14.',cam(640,384,1.75),{dir:{p:{gaze:'camera',emotion:'warm'}}}],
  ['stage','m',2.3,'...We never said it was the 14.',SM,{perf:{m:'skeptical'},label:'never',dir:{m:{gaze:'camera',emotion:'suspicious'}}}],
  ['closeP','p',3,'I was driving it.',cam(640,330,1.25,640,326,1.34),{label:'driving',dir:{p:{gaze:'camera',emotion:'neutral'}}}],
  ['stage',null,2.8,'',cam(560,384,1.35,560,384,1.5),{label:'silence',dir:{m:{gaze:'camera',emotion:'shy'},k:{gaze:'camera',emotion:'shy'}},perf:{m:'hold-low',k:'hold-low'}}],
  ['front','p',2.1,'You ate half my sandwich.',cam(640,388,1.45),{label:'sandwich',dir:{p:{gaze:'camera',emotion:'deadpan'}}}],
  ['closeK','k',2.2,'...It was a GOOD sandwich.',CT,{label:'good',dir:{k:{gaze:'camera',emotion:'shy'}}}],
  ['closeP','p',3.2,'And you were not asleep. A driver has a mirror.',CT,{label:'mirror'}],
  ['stage',null,2,'',two,{dir:{m:{gaze:'k',emotion:'shy'},k:{gaze:'m',emotion:'shy'}},perf:{m:'hold-low',k:'hold-low'}}],
  ['closeP','p',2.6,'In a car, you sit where you are put.',CT,{label:'car'}],
  ['closeP','p',3.7,'ON a bus, you can get up and sit next to somebody.',cam(640,326,1.36,640,324,1.44),{label:'next'}],
  ['stage',null,2,'',two,{label:'look',dir:{m:{gaze:'k',emotion:'warm'},k:{gaze:'m',emotion:'warm'}},perf:{m:'hold-low',k:'hold-low'}}],
  ['row',null,3.6,'',cam(640,392,1.15,640,392,1.3),{label:'row'}],
  ['row','p',1.8,'How much is a ticket?',RL,{label:'ticket',dir:{p:{gaze:'m'}}}],
  ['row','m',1.7,'How much is the rent?',RL],
  ['row','p',1.7,'Two hundred and ten.',cam(640,388,1.7),{dir:{p:{gaze:'m',emotion:'deadpan'}}}],
  ['row','k',1.8,'What a coincidence.',RR],
  ['row',null,1.4,'',RW,{label:'env1',dir:{p:{gaze:'m',handTarget:grip('letter','left',[0,24])},m:{gaze:'letter',handTarget:grip('letter','right',[0,24])},k:{gaze:'letter'}}}],
  ['row',null,1.5,'',RW,{label:'env2',dir:{p:{gaze:'letter'},m:{gaze:'k',handTarget:grip('letter','right',[0,24])},k:{gaze:'letter',handTarget:grip('letter','left',[0,24])}}}],
  ['row',null,1.5,'',RW,{label:'env3',dir:{p:{gaze:'letter2',handTarget:grip('letter2','right',[0,24])},m:{gaze:'p'},k:{gaze:'p',handTarget:grip('letter2','left',[0,24])}}}],
  ['row','p',1.9,'Thank you. It was late.',RW,{label:'late'}],
  ['row','m',2.5,'Why did you do it? All that way, for two.',RL,{label:'whydid'}],
  ['row','p',3,'Two is not empty.',cam(640,388,1.6,640,386,1.7),{label:'two',dir:{p:{gaze:'ball14b',emotion:'warm'}}}],
  ['row','p',2.4,'Also, neither of you had a ticket.',cam(640,386,1.7),{label:'also',dir:{p:{gaze:'camera',emotion:'deadpan'}}}],
  ['row','b',1.2,'HA.',RB,{label:'ha',perf:{b:'laugh'},dir:{b:{gaze:'p',emotion:'warm'}}}],
  ['row',null,1.7,'',RW,{dir:{m:{gaze:'b',emotion:'nervous'},k:{gaze:'b',emotion:'excited'},p:{gaze:'b'},b:{gaze:'camera',emotion:'deadpan'}}}],
  ['row','b',1.9,'That was the radiator.',RB,{label:'rad'}],
  ['wide',null,3.4,'',cam(840,400,1.4,640,360,1),{label:'wide'}],
  ['row','k',1.6,'Nobody asked.',RW,{label:'off',dir:out}],
  ['row','m',1.7,'We told you anyway.',RW,{dir:out}],
  ['row','p',2.2,'Next week, sit closer to the vent.',cam(640,388,1.65),{dir:{p:{gaze:'camera',emotion:'deadpan'}}}],
  ['row','m',2.2,'Bex. Tell me you pressed record.',RL,{label:'rec',dir:{m:{gaze:'b',emotion:'nervous'},k:{gaze:'b',emotion:'nervous'},p:{gaze:'b'}}}],
  ['row','b',1.8,'Nobody asked.',RB,{label:'asked'}],
  ['row',null,1.9,'',RW,{label:'horror',dir:{m:{gaze:'camera',emotion:'nervous'},k:{gaze:'m',emotion:'nervous'},p:{gaze:'b'}}}],
  ['row','b',2.5,'I did it anyway.',cam(738,350,1.6,738,348,1.75),{label:'did',dir:{b:{gaze:'camera',emotion:'warm',handTarget:grip('recorder','right',[-6,46])},m:{gaze:'b',emotion:'warm'},k:{gaze:'b',emotion:'excited'},p:{gaze:'b',emotion:'warm'}}}]
];
const tag=[
  ['room',null,4.4,'',cam(640,360,1,800,300,1.36),{label:'room'}],
  ['alone',null,3.8,'',cam(640,360,1,600,370,1.16),{label:'alone'}],
  ['count1',null,1.4,'',cam(640,360,1.05),{label:'count1'}],
  ['count2',null,2,'',cam(640,360,1.05,640,356,1.12),{label:'count2'}],
  ['listen',null,2.2,'',cam(640,330,1.25,640,326,1.36),{label:'listen'}],
  ['listen','v',2.4,'...On? Or IN?',cam(640,326,1.36),{label:'why'}],
  ['listen',null,2.6,'',cam(640,326,1.36,640,324,1.44),{label:'first',dir:{v:{gaze:'camera',emotion:'nervous'}}}],
  ['airvent',null,3.6,'',cam(640,340,1,640,340,1.12),{label:'airvent'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,49],[act1,45],[act2,70],[act3,112],[tag,24]];

const cans=(id,c,drop=0,scale=.82)=>prop('cans-'+id,L.shifted(W.headphones(c),0,43),0,-380+drop,900,{ownerId:id,scale});
const chairV=prop('armchair-v',L.armchair(),420,700,400,{scale:1.05}),chairG=prop('armchair-g',L.armchair(),860,700,401,{scale:1.05});
const lounge=[chairV,chairG,prop('sidestand',L.sideTable(),640,694,600),prop('goldmic',L.goldMic(),640,562,820)];
const sterling=put('v',420,692,1.14,{z:500});
const deskSet=[prop('desk',W.desk(),545,704,800),prop('mic-m',W.mic(),500,530,820,{scale:.95}),prop('mic-k',W.mic(),610,530,820,{scale:.95}),prop('mug',W.mug(),270,530,821),cans('m'),cans('k','#8fe0ff')];

const make=()=>show.build({
  number:4,name:'Live',brief:'One live night at the bingo hall: no tickets sold, two identical betrayals, and an answer that has been upstairs the whole time.',acts,
  scenes:at=>[
    {id:'voss',name:'Sterling Conversations',...day,backdrop:L.velvet(),placements:[sterling,put('m',860,692,1.14,{z:501})],props:lounge},
    {id:'tiny',name:'The contract, washed',...day,backdrop:L.tiny(),placements:[],props:[prop('inkmark',L.ink(),566,418,40,{start:at.tiny+.7,scale:1})]},
    {id:'swap',name:'Two doors',...day,backdrop:L.velvet(),placements:[sterling,
      put('m',860,692,1.08,{z:501,end:at.swap+1.75,path:[{at:at.swap+.15,x:860,y:692},{at:at.swap+1.7,x:1160,y:596,scale:.92}]}),
      put('k',122,596,.92,{z:380,start:at.swap+1.3,path:[{at:at.swap+1.6,x:122,y:596,scale:.92},{at:at.swapEnd,x:690,y:650,scale:1}]})],props:lounge},
    {id:'voss2',name:'Sterling Conversations, again',...day,backdrop:L.velvet(),placements:[sterling,put('k',860,692,1.14,{z:501})],props:lounge},
    {id:'vossEnd',name:'Sterling, satisfied',...day,backdrop:L.velvet(),placements:[sterling],props:lounge},
    {id:'title',name:'Title card',...day,backdrop:W.title('Episode four: Live'),placements:[],props:[]},

    {id:'wings',name:'Behind the curtain',...dusk,backdrop:L.wings(),placements:[put('m',390,694,1.05,{z:500}),put('k',525,698,1.05,{z:501}),put('b',840,696,1.03,{z:500}),
      put('g',1050,690,1.04,{z:499,start:at.gord,path:[{at:at.gord+.1,x:1050,y:690},{at:at.gord+1.1,x:995,y:696}]})],
      props:[cans('b','#ffd76a'),prop('gordball',L.ball(8),85,-178,520,{ownerId:'g'})]},
    {id:'fridge',name:'Kyle, moved',...dusk,backdrop:L.wings(),placements:[put('k',640,1130,2.4,{z:500})],props:[]},
    {id:'cutaway',name:'Documentary corner',...dusk,backdrop:L.wings(),placements:[put('b',560,830,1.42)],props:[cans('b','#ffd76a')]},

    {id:'stage',name:'Live on stage',...day,backdrop:W.hall(),placements:[put('m',420,700,1.05,{z:500}),put('k',700,702,1.05,{z:501})],
      props:[...deskSet,prop('tumbler',L.tumbler(),1050,690,600,{scale:1.05}),
        prop('ball14',L.ball(14),1160,612,900,{start:at.both+.5,path:[{at:at.both+.5,x:1160,y:612},{at:at.both+.8,x:1168,y:694},{at:at.both+1,x:1150,y:668},{at:at.both+1.2,x:1130,y:694},{at:at.both+2.5,x:985,y:694}]})]},
    {id:'house',name:'The house',...night,backdrop:L.house(),placements:[],props:[]},
    {id:'bex',name:'Bex, in the wings',...dusk,backdrop:L.wings(),placements:[put('b',560,800,1.3,{z:500})],
      props:[cans('b','#ffd76a'),prop('cardA',L.cue('SAY IT.',44),0,-205,700,{ownerId:'b',end:at.card1End+.5}),prop('cardB',L.cue('BOTH OF YOU.',27),0,-205,701,{ownerId:'b',start:at.card1End+.5,end:at.card2End+1})]},
    {id:'vossCut',name:'Documentary corner, velvet',...day,backdrop:L.velvet(),placements:[put('v',800,830,1.42)],props:[]},
    {id:'closeM',name:'Matthew, close',...day,backdrop:W.hall(),placements:[put('m',640,1130,2.4,{z:500})],props:[cans('m')]},
    {id:'closeK',name:'Kyle, close',...day,backdrop:W.hall(),placements:[put('k',640,1130,2.4,{z:500})],props:[cans('k','#8fe0ff')]},
    {id:'arrive',name:'Somebody',...night,backdrop:L.house({open:true}),placements:[put('p',640,318,.4,{z:500,path:[{at:at.arrive+.9,x:640,y:318,scale:.4},{at:at.arriveEnd-.1,x:640,y:696,scale:1.12}]})],props:[]},

    {id:'front',name:'Front row, middle',...night,backdrop:L.front(),placements:[put('p',640,712,1.2,{z:500})],props:[prop('rowfront',L.rowFront(),640,690,450)]},
    {id:'upstairs',name:'The other end of the vent',...dusk,backdrop:L.upstairs(),placements:[put('p',720,690,1.16,{z:500})],props:[prop('armchair-p',L.armchair('#5d7d68','#456050'),720,698,400,{scale:1.05}),prop('teacup',L.teacup(),74,-186,900,{ownerId:'p'})]},
    {id:'phone',name:'The one',...dusk,backdrop:L.wings(),placements:[put('b',560,800,1.3,{z:500})],props:[cans('b','#ffd76a'),prop('onephone',L.oneOn(),104,-292,700,{ownerId:'b',scale:1.1})]},
    {id:'closeP',name:'Mrs. Petrakis, close',...night,backdrop:L.front(),placements:[put('p',640,1130,2.4,{z:500})],props:[]},
    {id:'row',name:'Next to somebody',...night,backdrop:L.front(),placements:[put('m',454,714,1.2,{z:500}),put('p',640,712,1.2,{z:502}),put('k',826,714,1.2,{z:501}),put('b',738,560,1,{z:400})],
      props:[prop('rowfront',L.rowFront(),640,690,450),cans('b','#ffd76a',10),
        prop('ball14b',L.ball(14),760,545,900,{path:[{at:at.row+1.5,x:760,y:545},{at:at.row+2.3,x:668,y:560}]}),
        prop('letter',L.envelope('TICKET'),590,560,910,{start:at.ticket,end:at.env2+1.15,path:[{at:at.env1+.3,x:590,y:560},{at:at.env1+.9,x:520,y:545},{at:at.env2+.3,x:520,y:545},{at:at.env2+.95,x:770,y:540}]}),
        prop('letter2',L.envelope('RENT'),770,540,910,{start:at.env2+1.15,path:[{at:at.env3+.35,x:770,y:540},{at:at.env3+1,x:690,y:560}]}),
        prop('recorder',L.shifted(W.recorder(),0,23),112,-330,700,{ownerId:'b',start:at.did,scale:.82})]},
    {id:'wide',name:'A listening crowd',...night,backdrop:L.house(),placements:[put('m',799,676,.86,{z:500}),put('p',937,676,.86,{z:501}),put('k',1075,676,.86,{z:502}),put('b',1010,560,.66,{z:400})],props:[prop('spot',L.pool(),937,690,300)]},

    {id:'room',name:'The back room, ready',...dusk,backdrop:W.studio({air:false}),placements:[],props:[prop('desk',W.desk(),640,704,800),prop('mic-m',W.mic(),560,530,820),prop('mic-k',W.mic(),720,530,820),prop('boomarm',L.shifted(L.boomArm(),0,-26),1150,190,790),prop('guest',L.guestNote(),1180,238,795),prop('ventlight',L.ventGlow(),1185,140,60,{start:at.room+2.2})]},
    {id:'alone',name:'Sterling, alone',...night,backdrop:L.velvet({night:true}),placements:[sterling],props:[...lounge,prop('phoneV',L.playPhone(),84,-190,830,{ownerId:'v',scale:.72}),cans('v','#e3b84c',31,.76)]},
    {id:'count1',name:'One listener',...day,backdrop:W.stats('1','listener','On the Bus or In the Bus?'),placements:[],props:[]},
    {id:'count2',name:'Two listeners',...day,backdrop:W.stats('2','listeners','On the Bus or In the Bus?'),placements:[],props:[]},
    {id:'listen',name:'Sterling, listening',...night,backdrop:L.velvet({night:true}),placements:[put('v',640,1130,2.4,{z:500})],props:[cans('v','#e3b84c')]},
    {id:'airvent',name:"Somebody is always upstairs",...night,backdrop:L.ventClose(),placements:[],props:[prop('lampup',L.shifted(L.ventCloseLight(),0,176),640,504,20,{start:at.airvent+1.1}),prop('slippers',L.slippers(),1000,478,30,{start:at.airvent+1.5,path:[{at:at.airvent+1.5,x:900,y:478},{at:at.airvent+2.5,x:600,y:478}]}),prop('slats',L.shifted(L.ventCloseSlats(),0,176),640,504,40)]},
    {id:'black',name:'Cut to black',...day,backdrop:A.black(),placements:[],props:[]}
  ],
  looks:{
    voss:{v:{gaze:'m'},m:{gaze:'v',emotion:'nervous'}},swap:{v:{gaze:'camera'},m:{gaze:'none',emotion:'shy'},k:{gaze:'v',emotion:'nervous'}},voss2:{v:{gaze:'k'},k:{gaze:'v',emotion:'nervous'}},vossEnd:{v:{gaze:'camera'}},
    wings:{m:{gaze:'k'},k:{gaze:'m'},b:{gaze:'k'},g:{gaze:'m',handTarget:grip('gordball','right')}},cutaway:{b:{gaze:'camera'}},fridge:{k:{gaze:'camera',emotion:'shy'}},
    stage:{m:{gaze:'k'},k:{gaze:'m'}},bex:{b:{gaze:'camera'}},vossCut:{v:{gaze:'camera'}},closeM:{m:{gaze:'camera',emotion:'shy'}},closeK:{k:{gaze:'camera',emotion:'warm'}},
    arrive:{p:{gaze:'camera',emotion:'neutral'}},front:{p:{gaze:'camera',emotion:'neutral'}},upstairs:{p:{gaze:'camera',emotion:'warm',handTarget:grip('teacup','right',[0,20])}},phone:{b:{gaze:'camera',emotion:'shy',handTarget:grip('onephone','right',[0,72])}},closeP:{p:{gaze:'camera',emotion:'warm'}},
    row:{m:{gaze:'p',emotion:'warm'},k:{gaze:'p',emotion:'warm'},p:{gaze:'m',emotion:'warm'},b:{gaze:'p'}},wide:{m:{gaze:'p',emotion:'warm'},k:{gaze:'p',emotion:'warm'},p:{gaze:'k',emotion:'warm'},b:{gaze:'p',emotion:'warm'}},
    alone:{v:{gaze:'phoneV',emotion:'neutral',handTarget:grip('phoneV','right',[0,52])}},listen:{v:{gaze:'none',emotion:'neutral'}}
  },
  stance:{voss:{v:'sit-perch',m:'sit-perch'},swap:{v:'sit-perch'},voss2:{v:'sit-perch',k:'sit-perch'},vossEnd:{v:'sit-perch'},alone:{v:'sit-perch'},
    wings:{b:'arms-folded'},cutaway:{b:'arms-folded'},stage:{m:'lean-mic',k:'lean-mic'},bex:{b:'carry'},front:{p:'sit-perch'},upstairs:{p:'sit-perch'},
    row:{m:'sit-perch',p:'sit-perch',k:'sit-perch',b:'sit-perch'},wide:{m:'sit-perch',p:'sit-perch',k:'sit-perch',b:'sit-perch'}},
  overlays:at=>[
    {type:'lower-third',start:at.open+.4,duration:2.2,title:'Sterling Conversations',detail:'The number one show in the city'},
    {type:'lower-third',start:at.wings+.2,duration:2,title:'The Bingo Hall',detail:'Tuesday, after bingo'},
    {type:'lower-third',start:at.cutaway+.3,duration:3.2,title:'Box Office',detail:'Also usher, lighting and complaints'},
    {type:'lower-third',start:at.vossCut+.3,duration:3,title:'Employer (Briefly)',detail:'Met two men. Noticed one.'},
    {type:'lower-third',start:at.first+.3,duration:2.2,title:'A Question',detail:'His first in eleven years'}
  ],
  sound:(at,{q,bed})=>{
    bed('amb_studio_room',0,at.title,.8);bed('music_mystery_pizzicato',.2,at.any,.75,'music',{fadeOut:.2});bed('music_mystery_pizzicato',at.crushed,at.nice,.8,'music',{fadeOut:.15});
    q('camera_click',at.tiny+.1,{gain:.35,duration:.25});q('paper_rustle',at.tiny,{gain:.4,duration:1.4});q('commercial_pop',at.tiny+.75,{gain:.3,duration:.35});
    q('footsteps_walk',at.swap+.2,{gain:.45,duration:1.4,pan:.5,fadeOut:.1});
    q('door_close',at.swap+1.7,{gain:.45,duration:.8,pan:.7});q('door_open_creak',at.swap+1.2,{gain:.3,duration:1.2,pan:-.7});
    q('footsteps_walk',at.swap+1.9,{gain:.45,duration:1.7,pan:-.3,fadeOut:.1});
    q('glass_clink',at.nice+.2,{gain:.25,duration:.8});q('station_comedy_bumper',at.title,{kind:'music',gain:.7,duration:2.4});bed('music_warm_pad',at.title+1.6,at.titleEnd,.5,'music',{fadeIn:.8});

    bed('amb_banquet_hall',at.title+3.4,at.cutaway,.75,'ambience',{fadeOut:.1});bed('amb_studio_room',at.cutaway,at.kind,.8);bed('amb_banquet_hall',at.kind,at.gord,.45,'ambience',{fadeOut:1.2});bed('amb_studio_room',at.gord-.5,at.stage,.8);
    q('crowd_gasp',at.full-.35,{gain:.3,duration:1.45,pan:.6});q('crowd_cheer',at.full+.3,{gain:.45,duration:3,pan:.5,fadeOut:.6});q('music_fanfare_short',at.full+1.3,{kind:'music',gain:.45,duration:1.75,fadeOut:.05});
    q('chair_scrape',at.stare+.4,{gain:.2,duration:1.1});
    bed('music_mystery_pizzicato',at.kind,at.leaving,.8,'music',{fadeOut:.15});q('music_comedy_punctuation',at.guilt+.3,{kind:'music',gain:.45,duration:1.2});
    q('footsteps_walk',at.gord+.1,{gain:.45,duration:1.1,pan:.4,fadeOut:.1});bed('music_warm_pad',at.gord+2.2,at.stage+.2,.6,'music');

    bed('amb_studio_room',at.stage,at.rent,.8);
    q('light_switch',at.stage+.15,{gain:.6,duration:.25});q('music_fanfare_short',at.stage+.3,{kind:'music',gain:.55,duration:2.2});
    q('dishwasher_steam',at.empty+.7,{gain:.22,duration:2.2,pan:-.6,fadeOut:.5});
    q('commercial_jingle_sting',at.jingle+.05,{gain:.45,duration:2.1});
    q('paper_rustle',at.card1+.2,{gain:.35,duration:1.2});q('paper_rustle',at.card2,{gain:.35,duration:1.2});q('music_suspense_stab',at.card2+.5,{kind:'music',gain:.35,duration:2});
    q('gameshow_wheel_tick',at.both-.2,{gain:.35,duration:1.2,pan:.5});q('commercial_pop',at.both+.5,{gain:.5,duration:.35,pan:.6});q('cup_set_down',at.both+.8,{gain:.4,duration:.5,pan:.6});q('cup_set_down',at.both+1.2,{gain:.22,duration:.5,pan:.5});
    bed('music_mystery_pizzicato',at.how,at.quit,.75,'music',{fadeOut:.1});q('glass_clink',at.thorough+.9,{gain:.25,duration:.8});
    bed('music_warm_pad',at.closeM,at.arrive,.85,'music',{fadeIn:.8,fadeOut:.8});
    q('door_open_creak',at.arrive+.05,{gain:.55,duration:1.4});q('footsteps_walk',at.arrive+.9,{gain:.5,duration:3.1,fadeIn:1.2});
    q('fabric_rustle',at.freeEnd-.4,{gain:.3,duration:.9});

    bed('amb_studio_room',at.rent,at.upstairs,.8);bed('music_suspense_pulse',at.rent,at.front,.4,'music',{fadeOut:.2});q('gameshow_correct',at.bus+.1,{gain:.28,duration:1.4});
    q('riser_short',at.upstairs-1.2,{gain:.25,duration:1.6});bed('amb_kitchen_room',at.upstairs,at.one,.55);bed('music_warm_pad',at.upstairs,at.one,.85,'music',{fadeIn:.3});q('cup_set_down',at.upstairs+1.4,{gain:.3,duration:.6});q('chair_scrape',at.settle+.9,{gain:.25,duration:1.1});q('commercial_jingle_sting',at.hum+.05,{gain:.24,duration:2});
    bed('amb_studio_room',at.one,at.row,.8);q('phone_mobile_buzz',at.phone+.2,{gain:.35,duration:1.2});
    bed('music_warm_pad',at.first1,at.never,.8,'music',{fadeIn:1,fadeOut:.4});q('music_romantic_swell',at.driving+1.6,{kind:'music',gain:.5,duration:5});bed('music_warm_pad',at.silence+1,at.sandwich,.85,'music',{fadeIn:1.2,fadeOut:.1});
    bed('music_warm_pad',at.good+.6,at.ticket,.9,'music',{fadeIn:.8});
    bed('amb_studio_room',at.row,at.room,.8);q('footsteps_walk',at.look+.6,{gain:.4,duration:1.5,fadeOut:.1});q('fabric_rustle',at.row+.1,{gain:.4,duration:.9});q('cup_set_down',at.row+2.3,{gain:.25,duration:.5});
    q('paper_rustle',at.env1+.2,{gain:.45,duration:1.2});q('paper_rustle',at.env2+.2,{gain:.45,duration:1.2});q('paper_rustle',at.env3+.2,{gain:.45,duration:1.2});q('microwave_ding',at.env3+1,{gain:.3,duration:1.6});
    bed('music_warm_pad',at.whydid,at.also,.85,'music',{fadeOut:.15});q('dishwasher_steam',at.rad+.9,{gain:.22,duration:1.8,pan:-.5});
    bed('music_warm_pad',at.wide,at.rec,1,'music',{fadeIn:.5,fadeOut:.2});q('crowd_laugh',at.wide+.6,{gain:.12,duration:2.6});q('music_jazz_sting',at.wide+.1,{kind:'music',gain:.35,duration:2.6});
    q('impact_thud',at.horror+.2,{gain:.3,duration:.7});q('clipboard_clack',at.did+.35,{gain:.5,duration:.5});q('music_fanfare_short',at.did+.8,{kind:'music',gain:.55,duration:2.2});

    bed('amb_studio_room',at.room,at.alone,.7);bed('music_warm_pad',at.room+.3,at.alone,.6,'music');q('light_switch',at.room+2.2,{gain:.45,duration:.25,pan:.6});q('chair_scrape',at.room+2.9,{gain:.3,duration:1.1,pan:.6});
    bed('amb_studio_room',at.alone,at.black,.75);q('glass_clink',at.alone+.6,{gain:.2,duration:.8});q('light_switch',at.alone+2.9,{gain:.4,duration:.25});q('radio_squelch',at.alone+3.2,{gain:.12,duration:.9});
    q('gameshow_reveal',at.count2,{gain:.4,duration:1.8});bed('music_mystery_pizzicato',at.listen,at.why,.55,'music',{fadeOut:.1});q('music_comedy_punctuation',at.first+.5,{kind:'music',gain:.35,duration:1.2});
    q('light_switch',at.airvent+1.1,{gain:.55,duration:.25});q('footsteps_walk',at.airvent+1.45,{gain:.45,duration:1,fadeOut:.1});q('chair_scrape',at.airvent+2.6,{gain:.45,duration:1.15,fadeOut:.1});
  }
});
export default make;
