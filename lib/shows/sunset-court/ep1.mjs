// SUNSET COURT, episode one: "Decaf". The director switches the coffee without asking.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,day,dusk,night,grip} from '../kit.mjs';

const CU=cam(640,330,1.25,640,326,1.36);
// Lounge marks: Hector 230, Augie 390, Ingrid 550, Bernice 710, Brent 920, Tyler 1060.
const full=cam(640,360,1,640,364,1.06),folk=cam(470,384,1.45),fF=cam(366,384,1.7),aF=cam(380,384,1.75),iF=cam(530,384,1.75),bF=cam(690,384,1.75),rF=cam(870,384,1.75),tF=cam(914,384,1.75);
// Two-handers: left 500, right 800.
const pair=cam(650,384,1.45),L=cam(500,384,1.72),Rt=cam(800,384,1.72);
// Card room marks: Hector 320, Augie 510, Ingrid 750, Bernice 950.
const tableW=cam(640,366,1.08,640,370,1.14),cf=cam(370,384,1.72),ca=cam(510,384,1.75),ci=cam(750,384,1.75),cb=cam(910,384,1.7);
const push=cam(640,360,1,640,350,1.12);

const cold=[
  ['ext',null,3,'',cam(640,360,1.1,640,372,1.2),{label:'ext'}],
  ['hello','t',2.8,'HI there! Are we having a good MORNING?',pair,{label:'hi',perf:{t:'big-wave'}}],
  ['hello','b',2,'We are.',L],
  ['hello','b',3.6,'Your lanyard is inside out and it rains at 2:15.',L,{label:'forecast'}],
  ['hello','t',2.4,"Aw. It's sunny, sweetie!",Rt],
  ['cuB','b',2,'For now.',CU,{label:'fornow'}],
  ['announce','r',2.8,'Friends! Exciting wellness news.',rF,{label:'news',perf:{r:'present'}}],
  ['announce','r',3.2,'For your hearts, the coffee is now decaf.',rF],
  ['announce',null,2.4,'',full,{label:'hush'}],
  ['announce','i',1.8,'Who decided this?',iF],
  ['announce','r',2,'The Wellness Committee.',rF],
  ['announce','a',1.8,'And who sits on it?',aF],
  ['announce','r',2.2,'...Me. It was unanimous.',rF],
  ['announce','r',3,"And I've locked the urn, so nobody gets confused.",rF,{label:'lock'}],
  ['announce',null,2,'',folk],
  ['cuF','f',2.6,'Confused. He said confused.',CU,{label:'war'}],
  ['title',null,4.2,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['cards','f',2.6,'Item one. Who gains from decaf?',cf,{label:'meet',perf:{f:'point'}}],
  ['cards','b',2.2,'Not the people drinking it.',cb],
  ['cards','f',2.6,'I went through the recycling.',cf],
  ['receipt',null,4.4,'',push,{label:'receipt'}],
  ['cards','a',2.4,'He saves forty-one dollars a month.',ca],
  ['cards','i',2.6,'And bought a six hundred dollar espresso machine.',ci],
  ['cards','f',1.8,'For his office.',cf],
  ['cards',null,2,'',tableW,{label:'glare'}],
  ['cards','i',2.6,'I say we open the urn. Percival?',ci,{label:'percy'}],
  ['percy',null,3.4,'',cam(640,360,1.1,660,370,1.3),{label:'roll'}],
  ['cards','b',2,'You named the tea cart?',cb],
  ['cards','i',2.6,'I built it. It named itself.',ci],
  ['cards','a',3,'No lock-picking. We do this properly.',ca,{label:'properly'}],
  ['cards','a',3.2,"I rebound the Residents' Charter in April.",ca,{label:'rebound'}],
  ['cards','a',2.4,'I read it while the glue dried.',ca],
  ['charter',null,5,'',push,{label:'charter'}],
  ['cards','f',2.2,'Do we have a Council?',cf],
  ['cards','b',2.4,'We will by lunch.',cb],
  ['cards','f',2.6,"And he'll sign whatever puts it on the calendar.",cf],
  ['cards',null,2.2,'',tableW],
  ['rain','t',3,'Okay. So it is two-fifteen.',Rt,{label:'rain',dir:{t:{emotion:'nervous'}}}],
  ['rain','b',2,'Sixteen. You were slow.',L],
  ['rain','t',2,'How did you DO that?',Rt],
  ['rain','b',3.4,'Thirty-four years of forecasting. On television.',L]
];
const act2=[
  ['office','r',3,'A Council vote. They want a Council vote.',L,{label:'office',perf:{r:'impatient'}}],
  ['office','t',2.4,'Is that bad? They seem organized.',Rt],
  ['office','r',3,"It needs a staff witness. That's you.",L],
  ['office','r',3.2,"And I pick the time. Five o'clock in the morning.",L,{label:'five',dir:{r:{emotion:'triumphant'}}}],
  ['office','t',2,"Won't they be asleep?",Rt],
  ['office','r',2,'That is the beauty of it.',L,{perf:{r:'present'}}],
  ['brentCut','r',3.6,'People think this job is hard. It is scheduling.',cam(640,350,1.3),{label:'brentCut'}],
  ['brentCut','r',2.6,'You just have to be up first.',cam(640,348,1.34)],
  ['brentCut',null,1.6,'',cam(640,346,1.38)],
  ['dawn',null,4,'',cam(640,360,1.14,640,362,1),{label:'dawn'}],
  ['dawn','r',2.4,"Why is everyone... here?",rF,{label:'why',dir:{r:{emotion:'nervous'}}}],
  ['dawn','a',2.4,"We've been up since three-forty.",aF],
  ['dawn','i',2,'I did a crossword.',iF],
  ['dawn','f',2.2,'I put out a newspaper.',fF],
  ['dawn','b',2.4,'I watched you park. Crooked.',bF],
  ['dawn','r',2.8,'Well. No witness, no vote. Tyler?',rF,{label:'witness',dir:{r:{gaze:'t'}}}],
  ['dawn','t',2,"Um. I'm supposed to say I'm busy.",tF],
  ['dawn','b',3,'Bring an umbrella on Saturday, baby.',bF,{label:'umbrella',dir:{b:{gaze:'t'}}}],
  ['dawn',null,2.6,'',tF,{label:'think',dir:{t:{gaze:'b',emotion:'nervous'}}}],
  ['dawn','t',2.2,'...Where do I sign?',tF,{label:'sign'}],
  ['dawn','r',1.8,'TYLER.',rF,{dir:{r:{gaze:'t',emotion:'angry'}}}],
  ['dawn','t',2.8,"She's been right about everything, Brent!",tF,{dir:{t:{gaze:'r'}}}],
  ['vote',null,4.4,'',push,{label:'vote'}],
  ['tylerCut','t',3.4,'At orientation they said, use small words.',cam(640,350,1.3),{label:'tylerCut'}],
  ['tylerCut','t',3,'Ingrid fixed my phone. While explaining it to me.',cam(640,348,1.34)],
  ['tylerCut',null,1.6,'',cam(640,346,1.38)]
];
const act3=[
  ['after','r',3,'Fine! Coffee. But I still have the only key.',rF,{label:'fine',perf:{r:'present'}}],
  ['after','i',1.8,'Not since Tuesday.',iF],
  ['after','i',2.8,'I changed the lock. You have been locking mine.',iF,{label:'mine'}],
  ['after',null,3,'',cam(430,384,1.45),{label:'opened'}],
  ['after','f',2.4,"Also, Saturday's front page.",fF,{label:'front'}],
  ['sentinel',null,4.4,'',push,{label:'sentinel'}],
  ['after','r',2.2,'You would not print that.',rF,{dir:{r:{gaze:'f',emotion:'nervous'}}}],
  ['after','f',2.2,'I have printed far worse about far bigger.',fF],
  ['after','r',2,'What do you want from me?',rF],
  ['after','a',2.6,'To be asked. Before, not after.',aF,{label:'asked'}],
  ['after',null,2,'',folk,{dir:{r:{emotion:'shy',gaze:'none'}}}],
  ['cuR','r',3.4,'They cut my budget by a third. I panicked.',CU,{label:'confess'}],
  ['after','b',2.4,'Why on earth did you not say?',bF],
  ['after','a',2.8,'Mrs. Abara in 4B audited banks for a living.',aF],
  ['after','i',2.4,'Mr. Lund in 2A wrote grants.',iF],
  ['after','f',2.6,'You run a building full of experts.',fF],
  ['after','r',2.8,'I thought I was running a building full of naps.',rF,{label:'naps'}],
  ['after','b',2,'Some of us do both.',bF],
  ['cheers',null,3,'',cam(640,360,1.04,640,372,1.18),{label:'cheers'}],
  ['cheers','r',2.4,'This is really good coffee.',cam(740,384,1.6)],
  ['cheers','a',2.6,"It's yours. We liberated the machine.",cam(380,384,1.7),{label:'liberated'}],
  ['cheers','r',1.8,'...Reasonable.',cam(740,384,1.75),{dir:{r:{emotion:'exhausted'}}}]
];
const tag=[
  ['memo',null,4.8,'',push,{label:'memo'}],
  ['late',null,3,'',cam(640,366,1.04,640,372,1.14),{label:'late'}],
  ['late',null,3.6,'',cam(560,384,1.4,640,384,1.5),{label:'cookie'}],
  ['late',null,2.4,'',cam(640,400,1.45),{label:'look'}],
  ['cuN','b',2.6,'Storm Friday. Nine a.m.',CU,{label:'storm'}],
  ['cuI','i',2.4,'Percival. Wake up.',CU,{label:'wake'}],
  ['percy',null,2.4,'',cam(660,370,1.2,670,380,1.6),{label:'beep'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,54],[act1,76],[act2,79],[act3,65],[tag,26]];

function scenes(at){
  const closeUp=(id,a,backdrop,o={})=>({id,name:'Close',...day,backdrop,placements:[put(a,640,1130,2.4,{z:500})],props:[],...o});
  const insert=(id,name,art,props=[])=>({id,name,...day,backdrop:art,placements:[],props});
  const board=prop('sideboard',W.sideboard(),110,704,300);
  const urn=(locked,o={})=>prop(locked?'urnLocked':'urn',W.urn({locked}),110,520,310,o);
  const residents=()=>[put('f',220,700,1.02,{z:500}),put('a',370,704,1.04,{z:501}),put('i',530,700,1,{z:502}),put('b',690,704,1.04,{z:503})];
  const clip=prop('clip',W.clipboard(),-84,-190,830,{ownerId:'r'});
  const table=prop('table',W.cardTable(),640,704,800);
  const four=()=>[put('f',320,700,1.02,{z:500}),put('a',510,690,1.04,{z:501}),put('i',750,690,1,{z:502}),put('b',950,700,1.04,{z:503})];
  return [
    insert('ext','Sunset Court',W.yard()),
    {id:'hello',name:'First morning',...day,backdrop:W.lounge(),placements:[put('b',500,700,1.04,{z:500}),put('t',800,700,1.04,{z:501})],props:[board,urn(false),prop('lanyard',W.lanyard(),0,-255,830,{ownerId:'t'})]},
    closeUp('cuB','b',W.lounge()),
    {id:'announce',name:'Wellness news',...day,backdrop:W.lounge(),placements:[...residents(),put('r',870,700,1.04,{z:504}),put('t',1040,704,1,{z:505})],props:[board,urn(true),clip]},
    closeUp('cuF','f',W.lounge()),
    insert('title','Title card',W.title('Episode one: Decaf')),
    {id:'cards',name:'The card room',...dusk,backdrop:W.cardroom(),placements:four(),props:[table]},
    insert('receipt','From the recycling',W.card([['SUNSET COURT  PURCHASES',30,TEALISH],['Decaf, bulk tin ....... saves $41 / month',32],['Padlock, small ................ $7',32],['Espresso machine, deluxe ... $600',36,'#a3241d'],['SHIP TO: DIRECTOR\'S OFFICE',34,'#a3241d']])),
    {id:'percy',name:'Percival',...dusk,backdrop:W.cardroom(),placements:[],props:[prop('percival',W.percival(),460,690,500,{scale:1.4,path:[{at:at.roll,x:340,y:690},{at:at.roll+2.4,x:660,y:690},{at:at.beep,x:660,y:690}]})]},
    insert('charter','The charter',W.card([["RESIDENTS' CHARTER",40,'#7a2f36'],['Page 14, clause 3',26,'#7b8790'],['Any change to food or drink',38],['needs a vote of the',38],["RESIDENTS' COUNCIL.",42,'#a3241d'],['(one staff witness required)',26,'#7b8790']])),
    {id:'rain',name:'Two-fifteen',...dusk,backdrop:W.yard({rain:true}),placements:[put('b',500,700,1.04,{z:500}),put('t',800,700,1.04,{z:501})],props:[prop('umbrella',W.umbrella(),84,-300,830,{ownerId:'b'}),prop('drips',W.drips(),0,-410,840,{ownerId:'t'})]},
    {id:'office',name:'The office',...day,backdrop:W.office(),placements:[put('r',500,690,1.04,{z:500}),put('t',800,690,1.04,{z:501})],props:[prop('desk',W.officeDesk(),640,704,800),prop('espresso',W.espresso(),650,548,810)]},
    {id:'brentCut',name:'Brent, to camera',...day,backdrop:W.office(),placements:[put('r',640,850,1.5,{z:500})],props:[]},
    {id:'dawn',name:'Five a.m.',...dusk,backdrop:W.lounge({dawn:true}),placements:[...residents(),put('r',870,700,1.04,{z:504,path:[{at:at.dawn,x:1150,y:700},{at:at.dawn+2.6,x:870,y:700}]}),put('t',1040,704,1,{z:505,path:[{at:at.dawn,x:1330,y:704},{at:at.dawn+3,x:1040,y:704}]})],props:[board,urn(true),clip,prop('paperF',W.paper(),-70,-190,830,{ownerId:'f'})]},
    insert('vote','The count',W.card([["RESIDENTS' COUNCIL, FIRST SITTING",30,TEALISH],['Motion: real coffee, today',36],['AYE ........... 43',52,'#2f7d4a'],['NAY ............. 0',52,'#a3241d'],['Witness: Tyler  (staff, brave)',34]])),
    {id:'tylerCut',name:'Tyler, to camera',...day,backdrop:W.yard(),placements:[put('t',640,850,1.5,{z:500})],props:[]},
    {id:'after',name:'After the vote',...day,backdrop:W.lounge(),placements:[...residents(),put('r',870,700,1.04,{z:504}),put('t',1040,704,1,{z:505})],props:[board,urn(true,{end:at.opened+1}),urn(false,{start:at.opened+1}),
      prop('percival',W.percival(),40,704,600,{scale:1.45,path:[{at:at.opened-1,x:40,y:704},{at:at.opened+.9,x:230,y:704}],start:at.opened-1,end:at.front}),
      prop('paperF',W.paper(),-70,-190,830,{ownerId:'f',start:at.front})]},
    insert('sentinel','Front page',W.card([['THE SUNSET SENTINEL',38],['Saturday edition',24,'#7b8790'],['DIRECTOR SIPS ESPRESSO',52,'#a3241d'],['AS RESIDENTS GET DECAF',52,'#a3241d'],['"It was unanimous," says committee of one',30]],{paper:'#f4f1e6'})),
    closeUp('cuR','r',W.lounge()),
    {id:'cheers',name:'One cup each',...day,backdrop:W.lounge(),placements:[put('a',260,700,1.04,{z:500}),put('i',420,704,1,{z:501}),put('b',580,700,1.04,{z:502}),put('r',740,704,1.04,{z:503}),put('t',900,700,1,{z:504})],
      props:[prop('espresso',W.espresso(),1090,522,310),prop('sideboard',W.sideboard(),1090,704,300),...['a','i','b','r','t'].map(a=>prop('mug_'+a,W.mug(),80,-200,830,{ownerId:a}))]},
    insert('memo','Friday',W.card([['FROM: REGIONAL HEAD OFFICE',30,TEALISH],['Inspection this Friday.',40],['New rule effective at once:',40],['NO CARDS AFTER 8 P.M.',54,'#a3241d']],{paper:'#ffffff'})),
    {id:'late',name:'That night',...night,backdrop:W.cardroom(),placements:[put('f',250,700,1.02,{z:500}),put('a',420,690,1.04,{z:501}),put('i',860,690,1,{z:502}),put('b',1030,700,1.04,{z:503})],props:[
      prop('percival',W.percival({cookies:true}),1256,704,850,{scale:1.3,path:[{at:at.late+1,x:1256,y:704},{at:at.cookie+2.6,x:640,y:704}]})]},
    closeUp('cuI','i',W.cardroom()),
    closeUp('cuN','b',W.cardroom()),
    insert('black','Black',black())
  ];
}
const TEALISH='#2f7d7a';

const looks={
  hello:{b:{gaze:'t'},t:{gaze:'b'}},
  cuB:{b:{gaze:'camera'}},
  cuN:{b:{gaze:'camera'}},
  announce:{f:{gaze:'r'},a:{gaze:'r'},i:{gaze:'r'},b:{gaze:'r'},r:{gaze:'b'},t:{gaze:'r'}},
  cuF:{f:{gaze:'camera',emotion:'angry'}},
  cuI:{i:{gaze:'camera',emotion:'confident'}},
  cuR:{r:{gaze:'none',emotion:'shy'}},
  cards:{f:{gaze:'i',handTarget:undefined},a:{gaze:'f'},i:{gaze:'f'},b:{gaze:'f'}},
  rain:{b:{gaze:'t',handTarget:grip('umbrella','right',[0,40])},t:{gaze:'b'}},
  office:{r:{gaze:'t'},t:{gaze:'r'}},
  brentCut:{r:{gaze:'camera',emotion:'confident'}},
  tylerCut:{t:{gaze:'camera',emotion:'shy'}},
  dawn:{f:{gaze:'r'},a:{gaze:'r'},i:{gaze:'r'},b:{gaze:'r'},r:{gaze:'b',handTarget:grip('clip','left',[0,40])},t:{gaze:'r'}},
  after:{f:{gaze:'r'},a:{gaze:'r'},i:{gaze:'r'},b:{gaze:'r'},r:{gaze:'i'},t:{gaze:'r'}},
  cheers:Object.fromEntries(Object.entries({a:'r',i:'r',b:'r',r:'a',t:'b'}).map(([a,g])=>[a,{gaze:g,emotion:'warm',handTarget:grip('mug_'+a,'right',[0,40])}])),
  late:{f:{gaze:'b'},a:{gaze:'i'},i:{gaze:'percival'},b:{gaze:'a'}}
};
delete looks.cards.f.handTarget;

const make=()=>show.build({
  number:1,name:'Decaf',brief:'The director switches the coffee without asking. The residents have read the charter.',acts,scenes,looks,
  overlays:at=>[
    {type:'lower-third',start:at.ext+.3,duration:2.6,title:'Sunset Court',detail:'Independent living. Very.'},
    {type:'lower-third',start:at.brentCut+.3,duration:3,title:'Acting director',detail:'Up since: 7:15'},
    {type:'lower-third',start:at.dawn+.4,duration:3,title:"Council meeting",detail:'5:00 a.m.'},
    {type:'lower-third',start:at.tylerCut+.3,duration:3,title:'Activities, day two',detail:'Small words used: fewer'}
  ],
  sound(at,{q,bed}){
    bed('amb_outdoor_park',0,at.hi,.8);bed('amb_studio_room',at.hi,at.title,.7);
    bed('music_warm_pad',0,at.fornow,.75,'music',{fadeOut:.3});q('music_comedy_punctuation',at.fornow+1,{kind:'music',gain:.5});
    bed('music_mystery_pizzicato',at.news,at.hush,.8,'music',{fadeOut:.1});bed('music_suspense_pulse',at.lock,at.title,.5,'music',{fadeOut:.2});
    q('music_jazz_sting',at.title+.2,{kind:'music',gain:.75});bed('amb_studio_room',at.title,at.rain,.7);
    bed('music_mystery_pizzicato',at.meet,at.glare,.75,'music',{fadeOut:.1});q('paper_rustle',at.receipt,{gain:.45});
    bed('music_suspense_pulse',at.glare,at.properly,.45,'music',{fadeOut:.2});q('commercial_pop',at.roll+2.4,{gain:.4});q('footsteps_walk',at.roll,{gain:.25,duration:2.4});
    bed('music_warm_pad',at.properly,at.rain,.65,'music',{fadeOut:.2});q('paper_rustle',at.charter,{gain:.45});
    bed('rain_heavy',at.rain,at.office,.55);q('thunder_roll',at.rain,{gain:.35,duration:3});
    bed('amb_office',at.office,at.dawn,.7);bed('music_mystery_pizzicato',at.office,at.brentCut,.75,'music',{fadeOut:.2});bed('music_news_bed',at.brentCut,at.dawn,.4,'music',{fadeOut:.1});
    bed('amb_studio_room',at.dawn,at.tylerCut,.75);q('door_open_creak',at.dawn,{gain:.35});bed('music_suspense_pulse',at.witness,at.sign,.5,'music',{fadeOut:.2});
    q('commercial_sparkle',at.sign+.8,{gain:.35});q('gameshow_correct',at.vote+1,{gain:.35});bed('music_warm_pad',at.vote,at.fine,.7,'music',{fadeOut:.2});
    bed('amb_outdoor_park',at.tylerCut,at.fine,.7);
    bed('amb_studio_room',at.fine,at.memo,.7);bed('music_mystery_pizzicato',at.fine,at.asked,.7,'music',{fadeOut:.2});
    q('drawer_metal',at.opened+1,{gain:.45});q('paper_rustle',at.sentinel,{gain:.45});
    bed('music_warm_pad',at.asked,at.memo,.8,'music',{fadeOut:.2});q('glass_clink',at.cheers+1,{gain:.45});
    q('music_suspense_stab',at.memo+2.2,{kind:'music',gain:.35});bed('amb_studio_room',at.memo,at.black,.65);
    bed('music_mystery_pizzicato',at.late,at.storm,.7,'music',{fadeOut:.1});q('thunder_roll',at.storm+1.8,{gain:.35,duration:2.5});
    bed('music_suspense_pulse',at.wake,at.black,.5,'music',{fadeOut:.2});q('commercial_pop',at.beep+1,{gain:.4});
  }
});
export default make;
