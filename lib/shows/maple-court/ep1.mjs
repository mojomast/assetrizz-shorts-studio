// MAPLE COURT, episode one: "The Kettle". Item 47, and a very small cupboard.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,shake,day,dusk,night,grip} from '../kit.mjs';

const CU=cam(640,330,1.25,640,326,1.36);
const one=(x,z=1.7)=>cam(x,386,z,x,384,z+.05);
const wide=cam(640,372,1.02,640,376,1.1);

const cold=[
  ['dayWide',null,3,'',cam(640,360,1,650,366,1.08),{label:'open'}],
  ['day','d',2.6,'Morning, superstars! Ooh. What is THIS?',cam(820,384,1.5),{label:'found',perf:{d:'present'}}],
  ['day','v',2,"It's a kettle, Darren.",one(380)],
  ['day','d',2.6,"It's an unlicensed boiling device.",one(900)],
  ['day','v',2.8,'It has made nine thousand cups of tea.',one(380,1.75)],
  ['day','d',2.8,'And now it can have a lovely rest!',one(900,1.6)],
  ['day','d',2.6,"You've got the urn. The urn is for everybody.",cam(820,384,1.4)],
  ['day','s',2.2,'The urn is lukewarm.',one(640)],
  ['day','d',2,"It's SAFE warm.",one(900,1.75)],
  ['day','p',2.8,"You can't make tea with safe warm, love.",one(510)],
  ['ticket',null,3.4,'',cam(640,360,1,640,340,1.14),{label:'ticket'}],
  ['day','d',2.8,'Anyway! Kazoo sign-ups are on the board!',cam(700,384,1.15),{label:'bye'}],
  ['day',null,2.4,'',cam(380,386,1.5,380,384,1.75),{label:'gone'}],
  ['day','i',2.4,'Let it go, Vivian. It is only a kettle.',cam(300,386,1.55),{label:'letgo'}],
  ['closeV','v',2.6,"...He didn't give me a receipt.",CU,{label:'receipt'}],
  ['day','p',1.6,'Oh, no.',one(510)],
  ['closeV','v',2.4,"We're going to need a crew.",CU,{label:'crew'}],
  ['day','s',3,"It's the four of us. It's always the four of us.",cam(470,384,1.3)],
  ['closeV','v',2,'Then we are going to need US.',CU],
  ['title',null,4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['hq',null,3,'',cam(640,360,1,640,372,1.1),{label:'hq'}],
  ['hq','v',2.6,'Nineteen hundred hours. Lights low.',cam(640,376,1.15)],
  ['hq','v',2.4,'Mr. Ito. Locks.',cam(290,386,1.7),{label:'introI'}],
  ['hq','i',2.6,'Forty-one years a locksmith.',cam(290,386,1.75)],
  ['hq','i',3.4,'I once opened a bank for a man who was inside it.',cam(300,386,1.5)],
  ['hq','v',2.2,'Pearl. Forgery.',cam(780,386,1.7),{label:'introP'}],
  ['hq','p',2.4,"I knit. I can knit anything with an outside.",cam(780,386,1.7)],
  ['hq','p',3.2,'At Easter my grandson ate some of a knitted ham.',cam(780,386,1.55),{label:'ham'}],
  ['hq','v',2,'Stan. Wheels.',cam(770,386,1.3),{label:'introS'}],
  ['hq','s',2.4,'Mobility scooter. Six miles an hour.',cam(1020,386,1.7)],
  ['hq','s',2.8,'Eight, downhill, if I am frightened.',cam(1020,386,1.75)],
  ['hq','s',2,'And what do you do, Viv?',cam(890,386,1.4)],
  ['closeH','v',3,'Thirty years a school dinner lady.',CU,{label:'dinner'}],
  ['closeH','v',3.4,'Nobody ever got seconds who had not earned them.',CU],
  ['hq',null,2,'',cam(640,380,1.2),{label:'hush',dir:{s:{gaze:'v',emotion:'nervous'},p:{gaze:'v'},i:{gaze:'v'}}}],
  ['docS','s',3.6,'People look at us and they see four old people.',cam(640,376,1.15,640,374,1.22),{label:'docS'}],
  ['docS','s',2.8,'Good. Keep looking. Look slowly.',cam(640,372,1.3)],
  ['docS',null,2.6,'',cam(640,372,1.3,640,368,1.42),{label:'docStare'}],
  ['docD','d',3.6,'What I love about our residents? No secrets!',cam(640,376,1.15,640,374,1.22),{label:'docD'}],
  ['docD','d',3.2,"I've confiscated three hundred and six of them.",cam(640,372,1.3)],
  ['docD',null,2.4,'',cam(640,370,1.35,640,366,1.45),{label:'docDs'}]
];
const act2=[
  ['plan',null,3,'',cam(640,360,1,640,340,1.14),{label:'plan'}],
  ['hq','v',3,'The target. Activities Office. One cupboard.',cam(520,384,1.35),{label:'target'}],
  ['hq','v',2.6,'One shelf. Item forty-seven.',cam(500,386,1.7)],
  ['hq','i',3,'Brass lock. Five pins. I can hear it from here.',cam(290,386,1.7)],
  ['hq','s',2.2,"You can't hear a doorbell.",cam(1020,386,1.7)],
  ['hq','i',1.8,'I choose not to.',cam(290,386,1.75)],
  ['hq','v',2.8,'The cupboard key lives on his lanyard.',cam(500,386,1.6)],
  ['hq','p',2.6,'Then he needs to bend over my shortbread.',cam(780,386,1.7)],
  ['bake','p',2.6,'Darren, love. Smell my dough.',cam(720,388,1.35),{label:'bake'}],
  ['bake','d',2.4,'Raw? For me? So brave!',cam(800,388,1.5),{label:'smell'}],
  ['bake','p',2,'Lean right in. Lower.',cam(720,390,1.45),{label:'lower',perf:{d:'bow'}}],
  ['dough',null,3.2,'',cam(640,360,1,600,340,1.22),{label:'dough'}],
  ['knife',null,3.2,'',cam(640,360,1.04,640,340,1.18),{label:'knife'}],
  ['hq','v',3.2,'Thursday, two o\'clock. He runs Chair Disco.',cam(500,386,1.6),{label:'when'}],
  ['hq','v',2.6,'Stan keeps watch. Stan stays awake.',cam(640,382,1.2)],
  ['hq','s',2.8,'I only ever sleep at ten past two.',cam(1020,386,1.7),{label:'sleep'}],
  ['hq',null,1.8,'',cam(640,380,1.15),{dir:{v:{gaze:'s'},p:{gaze:'s'},i:{gaze:'s'}}}],
  ['hq','v',2.4,'...Stan keeps watch until nine minutes past.',cam(500,386,1.6)],
  ['hq','s',2.4,'Big cupboard, is it?',cam(1020,386,1.65),{label:'big'}],
  ['hq','i',3.4,'Small. One man, if he took everything out first.',cam(290,386,1.65),{label:'small'}],
  ['hq','s',2.6,'Why would a man get in a cupboard?',cam(1020,386,1.7)],
  ['closeH','v',3,"Let's not waste time on silly questions.",CU,{label:'silly'}],
  ['hq','v',2.6,'Memorise the plan. Then lose it.',cam(500,386,1.45)],
  ['hq','p',3,"I'll pop it back on the noticeboard.",cam(780,386,1.65),{label:'back'}],
  ['hq','i',1.6,'...BACK?',cam(290,386,1.75)],
  ['hq','p',2.6,'I drew it on the back of something.',cam(780,386,1.7)],
  ['signup',null,3.6,'',cam(640,350,1,640,330,1.14),{label:'signup'}],
  ['pin',null,3,'',cam(900,340,1.3,940,310,1.5),{label:'pin'}]
];
const act3=[
  ['time',null,2.4,'',cam(640,360,1,640,356,1.05),{label:'time'}],
  ['disco',null,3,'',cam(640,330,1.05,640,250,1.35),{label:'disco'}],
  ['corr','p',2.6,'Listen. Disco. He is busy.',cam(470,386,1.4),{label:'corr'}],
  ['corr','s',3,'Corridor clear. I am extremely awake.',cam(960,370,1.4),{label:'awake'}],
  ['off',null,3,'',cam(640,370,1.04,600,376,1.2),{label:'off'}],
  ['off','i',2.6,'First pin. Second pin.',cam(420,386,1.6),{label:'pins'}],
  ['off','i',2.2,'Third. Fourth. My knee.',cam(420,386,1.7)],
  ['off','p',3,'Kettle out, woolly one in. He will never know.',cam(330,386,1.45),{label:'wool'}],
  ['off','i',1.6,'Five.',cam(430,388,1.75),{label:'five'}],
  ['off','v',2,'Open it.',cam(880,386,1.7),{label:'openit'}],
  ['off',null,2.6,'',cam(640,380,1.1,640,380,1.4),{label:'creak'}],
  ['jack','d',2.4,'SUR-PRISE!',shake(640,372,1.3,9),{label:'boo',perf:{d:'celebrate',p:'surprised',i:'surprised'}}],
  ['jack','d',3.2,'You drew your heist on my kazoo sheet!',cam(640,380,1.25),{label:'drew'}],
  ['jack','d',3,'So clearly laid out. I got goosebumps.',cam(640,386,1.7)],
  ['jack','d',2.6,"I've been in here since one o'clock.",cam(640,386,1.75)],
  ['nap',null,3,'',cam(640,370,1.1,660,360,1.3),{label:'nap'}],
  ['jack','d',3.4,"Keys, please. And you're all joining kazoo.",cam(640,380,1.4),{label:'keys',perf:{d:'present'}}],
  ['jack','v',2.8,'How did you fit in there, Darren?',cam(910,386,1.65),{label:'how'}],
  ['jack','d',2.6,'Oh, easy! I took everything out.',cam(640,386,1.65)],
  ['jack','v',2.4,'And where did you put it?',cam(910,386,1.75)],
  ['jack','d',1.8,'...On my desk.',cam(640,386,1.75),{label:'ondesk'}],
  ['early',null,2.6,'',cam(640,360,1,640,356,1.05),{label:'early'}],
  ['flashD',null,3.4,'',cam(900,390,1.2,940,394,1.3),{label:'flashD'}],
  ['flashP',null,3.2,'',cam(900,390,1.25,930,394,1.35),{label:'flashP'}],
  ['flashP2',null,3,'',cam(880,388,1.4,800,386,1.3),{label:'flashP2'}],
  ['desk','d',2.4,"Ha! It's right here.",cam(900,388,1.35),{label:'here'}],
  ['desk',null,2,'',cam(930,390,1.45,930,390,1.55),{label:'feel'}],
  ['desk','d',2.4,'Viv. Why is it fluffy?',cam(900,388,1.5),{label:'fluffy'}],
  ['jack2','v',3,'I gave Pearl that sheet, Darren.',cam(900,386,1.65),{label:'gave'}],
  ['closeO','v',3.6,'I never needed to get in your cupboard.',CU,{label:'never'}],
  ['closeO','v',2.6,'I needed YOU in it.',cam(640,326,1.36,640,322,1.45),{label:'you'}],
  ['shut',null,2.6,'',cam(640,370,1.08,640,372,1.18),{label:'shut'}],
  ['shut','d',2.4,'...Am I locked in?',cam(640,370,1.3),{offscreen:true,label:'locked'}],
  ['shut','i',3,'No. But he is too polite to check.',cam(430,386,1.6)],
  ['shut','d',3,"I'll just wait to be let out! Great teamwork!",cam(640,370,1.25),{offscreen:true,label:'team'}]
];
const tag=[
  ['tea',null,3.2,'',cam(640,372,1.02,640,380,1.18),{label:'tea'}],
  ['tea','s',2,'To the job.',cam(1000,388,1.5),{label:'toast'}],
  ['tea','p',2.6,'Did anyone ever let him out?',cam(780,388,1.55)],
  ['note',null,4.2,'',cam(640,340,1,640,320,1.14),{label:'note'}],
  ['closeH','v',2.4,"...He's taken the remote.",CU,{label:'remote'}],
  ['tea',null,2.6,'',cam(640,380,1.12,640,382,1.22),{label:'looks',dir:{i:{gaze:'v'},p:{gaze:'v'},s:{gaze:'v'}}}],
  ['closeH','v',1.8,'Thursday.',cam(640,326,1.36,640,322,1.46),{label:'thu'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,54],[act1,66],[act2,79],[act3,78],[tag,23]];

const lan=(o={})=>prop('lanyard',W.lanyard(),0,-258,830,{ownerId:'d',scale:.8,...o});
const mugs=()=>[['#3f7a8a',440],['#c8402c',540],['#e8b04a',745],['#5f7f6a',845]].map(([c,x],n)=>prop('mug'+n,W.mug(c),x,534,820));

function scenes(at){
  const hqCast=[put('i',290,700,1.05,{z:500}),put('v',500,704,1.05,{z:501}),put('p',780,702,1.04,{z:502}),put('s',1020,700,1.05,{z:503})];
  const table=prop('hqtable',W.hqTable(),640,712,800);
  const dayCast=[put('i',190,696,1.02,{z:500}),put('v',380,704,1.05,{z:503}),put('p',520,696,1.03,{z:502}),put('s',660,690,1.04,{z:501}),put('d',900,706,1.08,{z:505})];
  const close=(id,a,light,backdrop)=>({id,name:'Close',...light,backdrop,placements:[put(a,640,1130,2.4,{z:500})],props:[]});
  const insert=(id,backdrop,props=[])=>({id,name:id,...day,backdrop,placements:[],props});
  const doorBack=W.office(),openBack=W.office({open:true});
  const desk=prop('desktop',W.deskTop(),1040,708,800);
  const onDesk=prop('loot',W.loot(),1100,528,810);
  return [
    {id:'dayWide',name:'Day room',...day,backdrop:W.dayroom(),placements:dayCast,props:[
      prop('kettle',W.kettle(),88,-190,840,{ownerId:'d'}),lan()]},
    {id:'day',name:'Confiscation',...day,backdrop:W.dayroom(),placements:[...dayCast.slice(0,4),
      {...dayCast[4],path:[{at:at.bye+1.4,x:900,y:706},{at:at.gone+1.8,x:1420,y:706}]}],props:[
      prop('kettle',W.kettle(),88,-190,840,{ownerId:'d'}),lan()]},
    insert('ticket',W.card([['MAPLE COURT  -  ITEM 47',26,'#8a6a30'],['ONE (1) KETTLE',54,'#1b2229'],['Held for your enjoyment and safety',26,'#26343b'],['CONFISCATED!  :)',40,'#a3241d']])),
    close('closeV','v',day,W.dayroom()),close('closeH','v',dusk,W.hq()),close('closeO','v',dusk,W.office()),
    insert('title',W.title('Episode one: The Kettle')),
    {id:'hq',name:'Viv\'s room, lights low',...dusk,backdrop:W.hq(),placements:hqCast,props:[table,
      prop('paper',W.planPaper(),640,534,810),
      prop('knit',W.knitting(),70,-200,840,{ownerId:'p',scale:.9,start:at.introP,end:at.introS}),
      prop('steth',W.stethoscope(),0,-285,830,{ownerId:'i',scale:.9})]},
    {id:'docS',name:'Stan, to camera',...dusk,backdrop:W.corridor(),placements:[put('s',640,838,1.55,{z:500})],props:[]},
    {id:'docD',name:'Darren, to camera',...day,backdrop:W.office(),placements:[put('d',640,838,1.55,{z:500})],props:[lan()]},
    insert('plan',W.plan()),
    {id:'bake',name:'Shortbread',...day,backdrop:W.dayroom(),placements:[put('p',640,700,1.05,{z:500}),put('d',860,706,1.08,{z:501,path:[{at:at.smell+1.6,x:860,y:706},{at:at.smell+2.6,x:830,y:724}]})],props:[
      prop('tray',W.tray(),92,-232,840,{ownerId:'p'}),lan()]},
    insert('dough',W.dough()),insert('knife',W.knifeKey()),insert('signup',W.signup()),
    {id:'pin',name:'Back on the board',...day,backdrop:W.dayroom(),placements:[put('p',830,704,1.06,{z:500})],props:[
      prop('sheet',W.noteProp(),1000,330,300,{scale:1.25,path:[{at:at.pin+.3,x:920,y:400},{at:at.pin+1.6,x:1008,y:230}]})]},
    insert('time',W.card([['THURSDAY',78,'#1b2229'],['14:00',120,'#a3241d'],['CHAIR DISCO: IN PROGRESS',28,'#26343b']])),
    {id:'disco',name:'Chair disco',...dusk,backdrop:W.dayroom({disco:true}),placements:[],props:[prop('boombox',W.boombox(),640,480,300,{scale:1.3}),prop('ball',W.mirrorBall(),640,230,310),prop('notes',W.speaker(),880,420,320),prop('beamA',W.beam(),360,140,200,{scale:2,rotation:14}),prop('beamB',W.beam(),920,140,200,{scale:2,rotation:-14})]},
    {id:'corr',name:'Corridor',...night,backdrop:W.corridor(),placements:[put('i',300,700,1.03,{z:500}),put('p',470,706,1.03,{z:501}),put('v',660,700,1.05,{z:502}),put('s',1010,610,1.02,{z:410})],props:[
      prop('scooter',W.scooter(),1052,630,420,{scale:1.2})]},
    {id:'nap',name:'Extremely awake',...night,backdrop:W.corridor(),placements:[put('s',640,660,1.15,{z:500,rotation:7})],props:[
      prop('scooter',W.scooter(),692,682,800,{scale:1.35}),prop('zzz',W.zzz(),730,280,820)]},
    {id:'off',name:'The office',...dusk,backdrop:doorBack,placements:[put('p',270,704,1.04,{z:500}),put('i',450,710,1.05,{z:503}),put('v',890,702,1.05,{z:502})],props:[
      prop('pkey',W.knifeProp(),96,-252,840,{ownerId:'i',scale:1.1}),
      prop('steth',W.stethoscope(),0,-285,830,{ownerId:'i',scale:.9}),
      prop('wool',W.woolKettle(),90,-230,840,{ownerId:'p',scale:.85}),desk,onDesk]},
    {id:'jack',name:'Surprise',...dusk,backdrop:openBack,placements:[put('p',270,704,1.04,{z:500}),put('i',420,712,1.04,{z:503}),put('d',640,690,1.08,{z:400}),put('v',910,704,1.05,{z:502})],props:[
      lan(),prop('torch',W.torch(),70,-240,840,{ownerId:'d',rotation:-12,end:at.drew}),
      prop('wool',W.woolKettle(),90,-230,840,{ownerId:'p',scale:.85})]},
    insert('early',W.card([['ONE HOUR EARLIER',58,'#1b2229'],['13:00',96,'#a3241d']])),
    {id:'flashD',name:'13:00',...day,backdrop:openBack,placements:[put('d',870,696,1.05,{z:500})],props:[desk,onDesk,lan(),
      prop('kettle',W.kettle(),90,-200,840,{ownerId:'d',end:at.flashD+1.8}),
      prop('kettleD',W.kettle(),975,520,815,{start:at.flashD+1.8})]},
    {id:'flashP',name:'13:01',...day,backdrop:doorBack,placements:[put('p',870,704,1.05,{z:500})],props:[desk,onDesk,
      prop('wool',W.woolKettle(),84,-194,840,{ownerId:'p'}),
      prop('kettleD',W.kettle(),975,520,815)]},
    {id:'flashP2',name:'The swap',...day,backdrop:doorBack,placements:[put('p',870,704,1.05,{z:500,path:[{at:at.flashP2+1,x:870,y:704},{at:at.flashP2End,x:640,y:704}]})],props:[desk,onDesk,
      prop('kettle',W.kettle(),84,-194,840,{ownerId:'p'}),
      prop('woolD',W.woolKettle(),975,520,815)]},
    {id:'desk',name:'The desk',...dusk,backdrop:openBack,placements:[put('d',870,696,1.05,{z:500}),put('v',640,704,1.05,{z:502})],props:[desk,onDesk,lan(),
      prop('woolD',W.woolKettle(),975,520,815,{end:at.feel+.6}),
      prop('woolH',W.woolKettle(),84,-240,840,{ownerId:'d',start:at.feel+.6})]},
    {id:'jack2',name:'The sheet',...dusk,backdrop:openBack,placements:[put('d',640,690,1.08,{z:400}),put('v',900,704,1.05,{z:502})],props:[
      lan(),prop('woolH',W.woolKettle(),84,-240,840,{ownerId:'d'})]},
    {id:'shut',name:'Closed',...dusk,backdrop:doorBack,placements:[put('i',430,706,1.05,{z:503}),put('v',890,702,1.05,{z:502})],props:[
      prop('steth',W.stethoscope(),0,-285,830,{ownerId:'i',scale:.9}),desk,onDesk]},
    {id:'tea',name:'Tea',...dusk,backdrop:W.hq(),placements:hqCast,props:[table,prop('kettleT',W.kettle(),640,540,815,{scale:1.1}),...mugs()]},
    insert('note',W.card([['GREAT HEIST, TEAM!',54,'#a3241d'],['Kettle: yours. You earned it.',32],['TV remote: MINE.',44,'#1b2229'],['See you Thursday!  Darren x',32,'#2f5fc0']],{w:760,h:420})),
    insert('black',black())
  ];
}
const dk=grip('kettle','right',[0,30]),wk=grip('wool','right',[0,30]);
const looks={
  dayWide:{d:{gaze:'kettle',handTarget:dk},v:{gaze:'d',emotion:'suspicious'},i:{gaze:'d'},p:{gaze:'d',emotion:'nervous'},s:{gaze:'d'}},
  day:{d:{gaze:'v',emotion:'excited',handTarget:dk},v:{gaze:'d'},i:{gaze:'v'},p:{gaze:'d',emotion:'nervous'},s:{gaze:'d'}},
  closeV:{v:{gaze:'camera'}},closeH:{v:{gaze:'camera'}},closeO:{v:{gaze:'camera',emotion:'confident'}},
  hq:{i:{gaze:'v'},v:{gaze:'camera'},p:{gaze:'v'},s:{gaze:'v'}},
  docS:{s:{gaze:'camera',emotion:'deadpan'}},docD:{d:{gaze:'camera',emotion:'excited'}},
  bake:{p:{gaze:'d',emotion:'warm',handTarget:grip('tray','right',[0,30])},d:{gaze:'tray',emotion:'excited'}},
  pin:{p:{gaze:'sheet',emotion:'warm'}},
  nap:{s:{gaze:'none',emotion:'neutral'}},
  corr:{i:{gaze:'s'},p:{gaze:'v',emotion:'warm'},v:{gaze:'s'},s:{gaze:'camera',emotion:'triumphant'}},
  off:{p:{gaze:'i',handTarget:wk},i:{gaze:'camera',emotion:'neutral',handTarget:grip('pkey','right',[0,26])},v:{gaze:'i'}},
  jack:{p:{gaze:'d',emotion:'nervous',handTarget:wk},i:{gaze:'d',emotion:'nervous'},d:{gaze:'v',emotion:'triumphant',handTarget:grip('torch','right',[0,30])},v:{gaze:'d'}},
  flashD:{d:{gaze:'kettleD',emotion:'excited',handTarget:grip('kettle','right',[0,30])}},
  flashP:{p:{gaze:'kettleD',emotion:'warm',handTarget:wk}},
  flashP2:{p:{gaze:'camera',emotion:'triumphant',handTarget:dk}},
  desk:{d:{gaze:'woolD',emotion:'triumphant'},v:{gaze:'d'}},
  jack2:{d:{gaze:'v',emotion:'nervous',handTarget:grip('woolH','right',[0,30])},v:{gaze:'d',emotion:'confident'}},
  shut:{i:{gaze:'camera'},v:{gaze:'i',emotion:'confident'}},
  tea:{i:{gaze:'p',emotion:'warm'},v:{gaze:'kettleT',emotion:'warm'},p:{gaze:'v',emotion:'warm'},s:{gaze:'v',emotion:'triumphant'}}
};
// Everyone keeps their arms down unless the scene says otherwise.
const rest=(a,b)=>({duration:5,loop:true,keys:[0,.5,1].map(at=>({at,left_wrist:at===.5?[-b,-b*.8]:[-a,-a*.8],right_wrist:at===.5?[b,-b*.6]:[a,-a*.6],head_angle:at===.5?2:-2}))});
const extraMotions=[{id:'rest',name:'Arms down',...rest(2,8)}];
const stance={};
for(const [id,c] of Object.entries(looks))for(const a of Object.keys(c))(stance[id]??={})[a]='rest';

const make=()=>show.build({
  number:1,name:'The Kettle',brief:'A confiscated kettle, four residents, one very small cupboard.',acts,scenes,looks,stance,extraMotions,
  overlays:at=>[
    {type:'lower-third',start:at.open+.3,duration:2.6,title:'Maple Court',detail:'Retirement living. Thursday.'},
    {type:'lower-third',start:at.introI+.1,duration:2.8,title:'Mr. Ito',detail:'The locks'},
    {type:'lower-third',start:at.introP+.1,duration:2.8,title:'Pearl',detail:'The forger'},
    {type:'lower-third',start:at.introS+.1,duration:2.8,title:'Stan',detail:'The wheelman'},
    {type:'lower-third',start:at.dinner+.1,duration:2.8,title:'Vivian Cole',detail:'The planner'},
    {type:'lower-third',start:at.docD+.2,duration:3,title:'Activities Director',detail:'Brings his own laminator'},
    {type:'lower-third',start:at.off+.2,duration:2.6,title:'Activities Office',detail:'14:04'},
    {type:'lower-third',start:at.nap+.2,duration:2.6,title:'The Lookout',detail:'14:10'},
    {type:'lower-third',start:at.flashP+.2,duration:2.8,title:'13:01',detail:'Pearl just popped in'}
  ],
  sound(at,{q,bed}){
    bed('amb_banquet_hall',0,at.title,.6);bed('music_mystery_pizzicato',.3,at.found,.8,'music',{fadeOut:.2});
    q('music_suspense_stab',at.found+.1,{kind:'music',gain:.45,duration:2.4});
    bed('music_mystery_pizzicato',at.found+2.6,at.ticket,.6,'music',{fadeOut:.2});
    q('clipboard_clack',at.ticket+.2,{gain:.5});q('paper_tear',at.ticket+.7,{gain:.35});
    q('footstep_wood',at.bye+1.6,{gain:.4});q('footstep_wood',at.bye+2.2,{gain:.35});q('door_close',at.gone+1.8,{gain:.35});
    bed('music_suspense_pulse',at.receipt,at.title,.8,'music',{fadeOut:.2});
    q('impact_boom',at.title,{gain:.4,duration:2.4});q('music_jazz_sting',at.title+.2,{kind:'music',gain:.7,duration:2.6});
    bed('amb_studio_room',at.title,at.disco,.7);
    bed('music_suspense_pulse',at.title+1.6,at.dinner,.75,'music',{fadeOut:.3});
    q('light_switch',at.hq+.2,{gain:.6});q('gameshow_round_intro',at.introI,{gain:.2,duration:1.2,kind:'music'});
    bed('music_mystery_pizzicato',at.hushEnd,at.docD,.7,'music',{fadeOut:.2});
    bed('music_news_bed',at.docD,at.docDs,.4,'music',{fadeOut:.1});
    bed('music_suspense_pulse',at.plan,at.bake,.8,'music',{fadeOut:.2});q('paper_rustle',at.plan+.2,{gain:.45});
    bed('music_warm_pad',at.bake,at.dough,.6,'music');q('impact_thud',at.dough+.4,{gain:.35});q('music_suspense_stab',at.knife+.2,{kind:'music',gain:.35,duration:2.4});
    q('drawer_metal',at.knife+.1,{gain:.4});
    bed('music_mystery_pizzicato',at.when,at.small,.75,'music',{fadeOut:.1});
    bed('music_suspense_pulse',at.back,at.signupEnd,.6,'music',{fadeOut:.1});
    q('paper_rustle',at.signup,{gain:.5});q('sub_drop',at.signup+.3,{gain:.35,duration:1.8});q('paper_rustle',at.pin+1.5,{gain:.4});
    q('whistle_blow',at.pinEnd-.2,{gain:.15,duration:.8});
    bed('music_suspense_pulse',at.time,at.disco,.85,'music');q('gameshow_timer',at.time+.3,{gain:.5});q('gameshow_timer',at.time+1.3,{gain:.5});
    bed('amb_banquet_hall',at.disco,at.corr,.4);bed('music_rock_1994_theme',at.disco,at.corr,.7,'music',{fadeOut:.2});
    bed('amb_studio_room',at.corr,at.tea,.8);bed('music_rock_1994_theme',at.corr,at.off,.18,'music',{fadeOut:.3});
    bed('music_suspense_pulse',at.off,at.creak,.7,'music',{fadeOut:.1});
    q('door_locked_rattle',at.pins+.3,{gain:.25});q('camera_click',at.pins+1.6,{gain:.5});q('camera_click',at.pinsEnd+.6,{gain:.5});q('camera_click',at.five+.3,{gain:.6});
    q('door_open_creak',at.creak+.5,{gain:.55,duration:1.4});
    q('music_fanfare_short',at.boo,{kind:'music',gain:.55,duration:2.2});q('crowd_gasp',at.boo+.05,{gain:.35});
    bed('music_mystery_pizzicato',at.drew,at.ondesk,.7,'music',{fadeOut:.1});
    q('reverse_swell',at.early-.8,{gain:.35});bed('music_suspense_pulse',at.early,at.here,.8,'music',{fadeOut:.1});
    q('cup_set_down',at.flashD+1.8,{gain:.5});q('whoosh_fast',at.flashPEnd-.2,{gain:.35});q('door_knock',at.flashP+.4,{gain:.18,duration:.8,pan:-.5});
    q('music_suspense_stab',at.fluffy+1.2,{kind:'music',gain:.35,duration:2});
    bed('music_suspense_pulse',at.gave,at.you,.75,'music',{fadeOut:.1});
    q('door_close',at.shut+.3,{gain:.55});q('impact_boom',at.shut+.35,{gain:.3,duration:2});
    bed('music_warm_pad',at.locked,at.tea,.7,'music');
    bed('amb_studio_room',at.tea,at.black,.7);bed('music_warm_pad',at.tea,at.note,.85,'music',{fadeOut:.2});
    q('pouring_water',at.tea+.2,{gain:.35,duration:3});q('glass_clink',at.toast+1,{gain:.4});q('paper_rustle',at.note,{gain:.45});
    q('music_sad_trombone',at.note+1.6,{kind:'music',gain:.3,duration:2.6});
    bed('music_suspense_pulse',at.remote+1,at.black,.8,'music',{fadeOut:.2});q('impact_boom',at.thu+1.2,{gain:.4,duration:2});
  }
});
export default make;
