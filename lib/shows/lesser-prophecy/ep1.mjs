// THE LESSER PROPHECY, episode one: "Briefly".
import {show} from './world.mjs';
import * as W from './world.mjs';
import {cam,prop,put,day,dusk,night,grip,reach,shake} from '../kit.mjs';

const CU=cam(640,330,1.25,640,326,1.36);
const two=cam(490,400,1.55),mC=cam(330,392,1.72),pC=cam(640,420,1.75),kC=cam(890,385,1.7),pk=cam(760,395,1.5);
const cold=[
  ['hallWide',null,3.2,'',cam(640,360,1.12,640,366,1),{label:'hall'}],
  ['hall','m',2.6,'Pip Underbough? Pot-washer?',mC,{label:'who'}],
  ['hall','p',2,'Yes? Did I do something?',pC],
  ['hall','m',2.6,'Not yet. There is a prophecy about you.',two,{perf:{m:'present'}}],
  ['hall','p',2.4,'About ME? Is it the dragon?',pC,{perf:{p:'surprised'},dir:{p:{emotion:'excited'}}}],
  ['hall','m',1.8,'It is not the dragon.',mC],
  ['hall','p',1.6,'The lost crown?',pC,{dir:{p:{emotion:'excited'}}}],
  ['hall','m',2.6,'It was filed in the drawer, Pip.',two,{label:'drawer',perf:{m:'point-left'}}],
  ['read',null,4.6,'',cam(640,340,1,640,330,1.1),{label:'read'}],
  ['hall','m',3.8,'"At sundown on the fourth day, a small one shall hold a door."',mC,{label:'verse'}],
  ['hall',null,1.6,'',two],
  ['hall','m',1.6,'"Briefly."',mC],
  ['hall','p',2,'...Which door?',pC],
  ['hall','m',2.8,'The green one. At the end of the world.',two],
  ['hall','p',2.2,'And if nobody holds it?',pC,{dir:{p:{emotion:'nervous'}}}],
  ['hall','m',2,'It slams.',cam(330,388,1.75,330,384,1.8),{label:'slams'}],
  ['hall','p',1.8,'Is that bad?',pC],
  ['hall','m',3.4,"It doesn't say. We never funded an appendix.",mC],
  ['closeP','p',3,"...Then I'd better hold it.",CU,{label:'vow'}],
  ['title',null,4.2,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['yard','m',3,'Your escort. Dame Korga. She is on probation.',cam(640,372,1.12),{label:'yard'}],
  ['yard','k',2.2,'I slew a mighty wyrm.',kC,{perf:{k:'celebrate'}}],
  ['yard','m',2.2,'You slew the wrong wyrm.',mC],
  ['yard','k',2.4,'It was a very similar wyrm.',kC,{dir:{k:{emotion:'nervous'}}}],
  ['yard','k',2.6,'Now. What do I guard? A king? A relic?',kC,{label:'guard'}],
  ['yard','p',1.6,'Me. I hold a door.',pC],
  ['yard',null,2.4,'',pk,{label:'stareK',dir:{k:{gaze:'p'},p:{gaze:'k'}}}],
  ['yard','k',1.8,'A doorman.',kC],
  ['yard','p',2,'A door HOLDER. Briefly.',pC],
  ['bookIn','k',3,'Everything I know is in this book.',cam(640,385,1.3),{label:'bookShow'}],
  ['bookIn','k',3.4,'"How To Slay." Nineteen years, cover to cover.',cam(640,375,1.5)],
  ['bookIn','p',2.4,'Is that a library stamp?',cam(470,405,1.6),{label:'stampQ'}],
  ['bookIn','k',2,'It is a BATTLE stamp.',cam(760,385,1.65)],
  ['drill','k',2.6,'Fine. Stance wide. Weight on the back foot.',cam(640,390,1.35),{label:'drill',perf:{k:'present'}}],
  ['drill','k',2,'The door is your enemy.',kC],
  ['drill','p',2.2,"I don't think it is.",pC],
  ['drill','k',2,'Then the door is your shield!',kC,{perf:{k:'argue'}}],
  ['drill','p',2.8,"I think it's just a door someone needs.",pC,{label:'needs'}],
  ['drill',null,2,'',pk],
  ['kCut','k',3.4,'I have trained for war since I was a child.',cam(640,360,1,640,360,1.06),{label:'kCut'}],
  ['kCut','k',3,'Today I taught a very small man to lean.',cam(640,362,1.1)],
  ['kCut',null,2,'',cam(640,362,1.14)],
  ['lair','v',3,'A prophecy! Read it to me, me!',cam(640,370,1.15,640,372,1.25),{label:'lair',perf:{v:'celebrate'}}],
  ['slamCard',null,4,'',cam(640,340,1,640,330,1.1),{label:'slamCard'}],
  ['lair','v',2.6,'"Somebody shall see it slam."',cam(640,380,1.7)],
  ['lair','v',2.2,'I am somebody.',cam(640,378,1.75),{label:'somebody'}],
  ['lair','v',3.8,'Three hundred years a Dark Lord. Not one prophecy.',cam(640,375,1.4)],
  ['closeV','v',2.8,'That door is going to slam SO hard.',CU,{label:'vVow'}]
];
const act2=[
  ['road',null,4,'',cam(640,360,1,660,364,1.08),{label:'road'}],
  ['road','k',2.6,'Day two. Nothing has attacked us.',cam(560,385,1.6)],
  ['road','p',2,'That sounds nice.',cam(440,420,1.75)],
  ['road','k',2,'It is unbearable.',cam(640,385,1.7)],
  ['meet','v',2.6,'HALT! It is I! Vex! The Minor Dark Lord!',cam(640,372,1.12),{label:'halt',perf:{v:'celebrate'}}],
  ['meet','k',2.4,'At last! Something to hit!',cam(520,385,1.65),{perf:{k:'celebrate'}}],
  ['meet','v',2.2,'No hitting. I come with an offer.',cam(960,385,1.65),{perf:{v:'present'}}],
  ['meet','v',3.2,'A Major prophecy. Gold ends. A crown in it.',cam(960,385,1.5),{label:'offer'}],
  ['gold',null,4.6,'',cam(640,340,1,640,330,1.1),{label:'gold'}],
  ['meet','v',2.6,'Yours. Just be elsewhere at sundown.',cam(960,385,1.75),{label:'elsewhere'}],
  ['meet','k',2.4,'Take it. TAKE it, you potato!',cam(520,385,1.7),{perf:{k:'argue'}}],
  ['meet',null,3,'',cam(240,420,1.6,240,420,1.8),{label:'tempted',dir:{p:{gaze:'goldS',emotion:'shy'}}}],
  ['meet','p',3,'Nobody has ever written anything about me.',cam(260,420,1.7)],
  ['meet','v',2.6,'I know. Me neither. Awful, is it not?',cam(960,385,1.75),{label:'meneither',dir:{v:{emotion:'shy'}}}],
  ['meet','p',3,'Who gets the door, if I take the crown?',cam(260,420,1.75),{label:'whoGets'}],
  ['meet','v',2,'Nobody! It slams!',cam(960,385,1.7),{perf:{v:'celebrate'}}],
  ['camp','p',3.2,"Somebody's coming through it, Korga.",cam(640,390,1.3),{label:'camp'}],
  ['camp','p',3.6,"With their hands full. Or why would they need it held?",cam(470,415,1.7)],
  ['camp','p',3,'A crown can wait. They can\'t.',cam(470,415,1.75,470,412,1.8),{label:'wait'}],
  ['camp',null,3,'',cam(640,390,1.35,640,388,1.45),{label:'quiet'}],
  ['camp','k',3.2,'...Nobody held a door for me. At the academy.',cam(800,385,1.65),{label:'academy',dir:{k:{emotion:'shy',gaze:'none'}}}],
  ['camp','k',2.6,'I had my arms full of this book.',cam(800,385,1.75),{dir:{k:{emotion:'shy'}}}],
  ['camp','p',2,"I'd have held it.",cam(470,415,1.75)],
  ['camp','k',2.6,'Shut up. We march at dawn.',cam(800,385,1.65),{label:'dawn'}]
];
const act3=[
  ['arrive',null,4,'',cam(640,360,1.12,640,360,1),{label:'arrive'}],
  ['arrive','k',2.6,'Sun is nearly down. Where is this door-user?',cam(470,385,1.5)],
  ['arrive','p',2,'They\'ll come. Open it.',cam(470,400,1.6),{label:'openIt',dir:{p:{emotion:'confident'}}}],
  ['hold','p',2,'Holding!',cam(680,385,1.25),{label:'hold'}],
  ['hold','v',2.8,'Not for long! WINDS OF MILD INCONVENIENCE!',cam(850,385,1.15),{label:'wind',perf:{v:'celebrate'}}],
  ['hold',null,2.6,'',shake(640,370,1.12,7),{label:'gusting'}],
  ['hold','p',2.2,"It's pushing! I'm slipping!",cam(600,415,1.7),{dir:{p:{emotion:'nervous'}}}],
  ['hold','k',2.4,'Move. I will hold it for you.',cam(430,385,1.65),{label:'move'}],
  ['hold','p',3,'You can\'t! It says a SMALL one!',cam(600,415,1.75),{dir:{p:{gaze:'k',emotion:'angry'}}}],
  ['hold','k',2.2,'Then I will hold the holder.',cam(470,390,1.5),{label:'holder',perf:{k:'haul'},dir:{k:{gaze:'p'}}}],
  ['hold','v',2.4,'That is cheating! Is that cheating?',cam(1040,385,1.65),{dir:{v:{emotion:'nervous'}}}],
  ['hold','k',2.2,'Chapter nine. Brace your ally.',cam(470,390,1.6)],
  ['hold',null,2.4,'',cam(640,375,1.2,640,375,1.3),{label:'strain'}],
  ['through',null,4.4,'',cam(800,390,1.3,720,385,1.12),{label:'through'}],
  ['through','h',2.6,'Oh, bless you. I could not manage the latch.',cam(800,410,1.5),{label:'bless'}],
  ['through','h',2.2,"Nobody ever holds it, you know.",cam(800,410,1.65)],
  ['through','p',2,'What\'s in the pot?',cam(540,410,1.7)],
  ['through','h',3.6,'Soup. My grandson has a Great Prophecy tomorrow.',cam(800,410,1.65),{label:'grandson'}],
  ['through','h',3.2,"Dragon. He can't do it on an empty stomach.",cam(800,410,1.75)],
  ['through',null,2.8,'',cam(520,400,1.5),{label:'realise',dir:{p:{gaze:'k',emotion:'excited'},k:{gaze:'p',emotion:'excited'}}}],
  ['through','k',2.2,'...It WAS the dragon.',cam(340,385,1.75),{label:'wasDragon'}],
  ['after','v',2.6,'She is through? It has been briefly?',cam(880,385,1.45),{label:'after'}],
  ['after','p',2,"All yours, Mr. Vex.",cam(580,400,1.55),{label:'yours'}],
  ['after',null,2.6,'',cam(880,385,1.6,880,385,1.75),{label:'ready',dir:{v:{gaze:'leaf',emotion:'shy'}}}],
  ['slam',null,3,'',shake(720,370,1.12,12),{label:'slam'}],
  ['slam','v',3.2,'DID YOU SEE? I DID A PROPHECY!',cam(930,385,1.6),{label:'did',perf:{v:'dance'}}],
  ['slam','p',2.4,'I saw! It was a really good one.',cam(580,400,1.6)],
  ['slam','h',2.4,'Lovely slam, dear. Have some soup.',cam(410,390,1.65),{label:'soup'}],
  ['slam',null,2.8,'',cam(930,385,1.55,930,383,1.75),{label:'vSoup',dir:{v:{emotion:'warm',gaze:'h'}}}],
  ['closeV','v',2.6,"...Nobody's ever given me soup.",CU,{label:'gaveSoup'}]
];
const tag=[
  ['epilogue','m',3,'Filed. Fulfilled. Both of them.',cam(640,390,1.15),{label:'filed'}],
  ['epilogue','m',2.6,'Dame Korga. There is one for you.',cam(610,390,1.2,620,390,1.25)],
  ['epilogue','k',2,'Is it the dragon?',kC,{dir:{k:{emotion:'excited'}}}],
  ['libCard',null,6,'',cam(640,340,1,640,330,1.14),{label:'libCard'}],
  ['closeK',null,3,'',CU,{label:'stare'}],
  ['closeK','k',2.4,'...How overdue?',CU,{label:'how'}],
  ['epilogue','m',2.4,'Nineteen years.',mC],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,58],[act1,74],[act2,74],[act3,72],[tag,22]];

function scenes(at){
  const P_=(x,o={})=>put('p',x,700,.86,{z:520,...o}),K_=(x,o={})=>put('k',x,704,1.12,{z:505,...o});
  const scene=(id,name,backdrop,placements=[],props=[],light=dusk)=>({id,name,...light,backdrop,placements,props});
  const lectern=prop('lectern',W.lectern(),330,704,800);
  const noteM=prop('note',W.note(),82,-190,830,{ownerId:'m'});
  const bookK=(o={})=>prop('book',W.book(),86,-200,830,{ownerId:'k',...o});
  const ladle=prop('ladle',W.ladle(),86,-190,830,{ownerId:'p'});
  const hill=(id,name,placements,props)=>scene(id,name,W.hill(),placements,props,day);
  const open=prop('leaf',W.doorOpen(),628,648,200);
  const shut=(o={})=>prop('leaf',W.doorShut(),800,610,200,o);
  const hallCast=()=>[put('m',330,696,.94,{z:500}),P_(640)];
  return [
    scene('hallWide','The Hall of Prophecies',W.hall(),hallCast(),[lectern,noteM,ladle]),
    scene('hall','The MISC. drawer',W.hall(),hallCast(),[lectern,noteM,ladle]),
    scene('read','The small print',W.scroll([['MINOR PROPHECY  No. 4,117',30,'#2f5a48'],['At sundown on the fourth day,',44],['a small one shall hold a door.',44],[' ',20],['Briefly.',52,'#7a2f36']])),
    scene('closeP','Pip',W.hall(),[put('p',640,1100,2.3,{z:500})]),
    scene('title','Title card',W.title('Episode one: Briefly'),[],[],day),
    scene('yard','The training yard',W.yard(),[put('m',330,696,.94,{z:500}),P_(640),K_(900)],[noteM,ladle],day),
    scene('bookIn','The book',W.yard(),[P_(470),K_(760)],[bookK(),ladle],day),
    scene('drill','Door drill',W.yard(),[P_(560),K_(860)],[ladle,prop('practice',W.doorShut(),380,610,200,{scale:.92})],day),
    scene('kCut','Korga, to camera',W.yard(),[put('k',640,860,1.55,{z:500})],[],dusk),
    scene('lair','The Grotto',W.grotto(),[put('v',640,700,1.08,{z:500})],[prop('mug',W.skullMug(),90,-196,830,{ownerId:'v'})],day),
    scene('slamCard','The other scroll',W.scroll([['MINOR PROPHECY  No. 4,117 (b)',30,'#2f5a48'],['And on that selfsame evening',44],['somebody shall see it slam.',44],[' ',20],['(Any somebody.)',34,'#7a2f36']])),
    scene('closeV','Vex',W.grotto(),[put('v',640,1130,2.4,{z:500})],[],day),
    scene('road','The road',W.road(),[P_(440,{path:[{at:at.road,x:200,y:700},{at:at.road+3.8,x:440,y:700}]}),K_(640,{path:[{at:at.road,x:400,y:704},{at:at.road+3.8,x:640,y:704}]})],[ladle],day),
    scene('meet','A minor ambush',W.road(),[P_(260),K_(520),put('v',960,700,1.06,{z:510})],[ladle,prop('goldS',W.goldScroll(),-84,-196,830,{ownerId:'v',scale:1.1,start:at.offer})],day),
    scene('gold','The offer',W.scroll([['A GREAT PROPHECY',52,'#a8781a'],['(one careful owner)',26,'#6a5a48'],['The Chosen shall wear the Crown',40],['and be sung of for a thousand years.',40],['Name: ______________',40,'#7a2f36']])),
    scene('camp','Camp',W.road({dim:true}),[P_(470),K_(800)],[ladle,bookK()],day),
    hill('arrive','The Green Door',[P_(470,{path:[{at:at.arrive,x:160,y:700},{at:at.arrive+3.4,x:470,y:700}]}),K_(280,{path:[{at:at.arrive,x:80,y:704},{at:at.arrive+3.4,x:280,y:704}]})],
      [shut({end:at.openIt+1.2}),prop('leaf2',W.doorOpen(),628,648,200,{start:at.openIt+1.2})]),
    hill('hold','Holding',[P_(610),K_(430,{path:[{at:at.holder,x:430,y:704},{at:at.holder+.8,x:500,y:704}]}),put('v',1060,700,1.04,{z:510})],
      [open,prop('gust',W.gust(),930,330,600,{start:at.wind+1,flip:true,path:[{at:at.wind+1,x:960,y:330},{at:at.gusting+2.4,x:760,y:350}]}),prop('gust2',W.gust(),900,480,600,{start:at.gusting,flip:true})]),
    hill('through','Through the door',[P_(610),K_(340),put('h',800,640,.6,{z:500,path:[{at:at.through,x:800,y:610,scale:.55},{at:at.through+1,x:800,y:610,scale:.55},{at:at.through+4,x:800,y:698,scale:.96}]})],
      [open,prop('pot',W.pot(),0,-168,830,{ownerId:'h',scale:.85})]),
    hill('after','Still open',[P_(590),K_(340),put('h',130,698,.94,{z:500}),put('v',880,700,1.04,{z:510})],[open,prop('pot',W.pot(),0,-168,830,{ownerId:'h',scale:.85})]),
    hill('slam','Slam',[P_(590),K_(230),put('h',410,698,.94,{z:500}),put('v',930,700,1.04,{z:510})],
      [shut(),prop('bang',W.bang(),800,260,900,{end:at.did}),prop('bowl',W.bowl(),84,-196,840,{ownerId:'h'})]),
    scene('epilogue','The drawer, again',W.hall(),[put('m',330,696,.94,{z:500}),P_(600),K_(890)],[lectern,noteM,prop('bowl',W.bowl(),84,-196,840,{ownerId:'p'}),bookK()]),
    scene('libCard','Korga\'s prophecy',W.scroll([['MINOR PROPHECY  No. 4,118',30,'#2f5a48'],['One of considerable shoulder',44],['shall return a library book.',44],[' ',20],['Late.',52,'#7a2f36']])),
    scene('closeK','Korga',W.hall(),[put('k',640,1130,2.3,{z:500})]),
    scene('black','Cut to black',W.black(),[],[],night)
  ];
}
const lad={handTarget:grip('ladle','right',[0,40])},nt={handTarget:grip('note','right',[0,40])},bk={handTarget:grip('book','right',[0,40])};
const hallLooks={m:{gaze:'p',...nt},p:{gaze:'m',...lad}};
const looks={
  hallWide:hallLooks,hall:hallLooks,
  closeP:{p:{gaze:'camera',emotion:'confident'}},
  yard:{m:{gaze:'k',...nt},p:{gaze:'k',...lad},k:{gaze:'m',emotion:'confident'}},
  bookIn:{p:{gaze:'book',emotion:'suspicious',...lad},k:{gaze:'p',emotion:'confident',...bk}},
  drill:{p:{gaze:'k',...lad},k:{gaze:'p',emotion:'confident'}},
  kCut:{k:{gaze:'camera',emotion:'deadpan'}},
  lair:{v:{gaze:'camera',emotion:'excited',handTarget:grip('mug','right',[0,40])}},
  closeV:{v:{gaze:'camera',emotion:'triumphant'}},
  road:{p:{gaze:'k',emotion:'warm',...lad},k:{gaze:'p',emotion:'impatient'}},
  meet:{p:{gaze:'v',emotion:'nervous',...lad},k:{gaze:'v',emotion:'excited'},v:{gaze:'p',emotion:'confident'}},
  camp:{p:{gaze:'k',emotion:'warm',...lad},k:{gaze:'p',emotion:'neutral',...bk}},
  arrive:{p:{gaze:'leaf',emotion:'nervous'},k:{gaze:'p',emotion:'impatient'}},
  hold:{p:{gaze:'v',emotion:'confident',handTarget:reach(690,440)},k:{gaze:'v',emotion:'angry'},v:{gaze:'p',emotion:'excited'}},
  through:{p:{gaze:'h',emotion:'warm',handTarget:reach(690,440)},k:{gaze:'h',emotion:'neutral'},h:{gaze:'p',emotion:'warm'}},
  after:{p:{gaze:'v',emotion:'warm',handTarget:reach(690,440)},k:{gaze:'v'},h:{gaze:'v'},v:{gaze:'p',emotion:'nervous'}},
  slam:{p:{gaze:'v',emotion:'warm'},k:{gaze:'v',emotion:'warm'},h:{gaze:'v',handTarget:grip('bowl','right',[0,40])},v:{gaze:'camera',emotion:'triumphant'}},
  epilogue:{m:{gaze:'k',...nt},p:{gaze:'m',emotion:'warm',handTarget:grip('bowl','right',[0,40])},k:{gaze:'m',...bk}},
  closeK:{k:{gaze:'camera',emotion:'nervous'}}
};

const make=()=>show.build({
  number:1,name:'Briefly',brief:'A pot-washer is foretold to hold a door. A Minor Dark Lord is foretold to see it slam.',acts,scenes,looks,
  stance:{hold:{p:'present'},through:{p:'present',h:'hold-low'},after:{p:'present',h:'hold-low'}},
  overlays:at=>[
    {type:'lower-third',start:at.hall+.3,duration:2.6,title:'The Hall of Prophecies',detail:'Lesser wing'},
    {type:'lower-third',start:at.kCut+.3,duration:3,title:'Knight, 2nd class',detail:'Probation: day 212'},
    {type:'lower-third',start:at.lair+.3,duration:2.6,title:'The Grotto of Vex',detail:'Minor Dark Lord'},
    {type:'lower-third',start:at.arrive+.4,duration:3,title:'The end of the world',detail:'Day four. Nearly sundown.'}
  ],
  sound(at,{q,bed}){
    bed('wind_breeze',0,at.title,.55);bed('music_mystery_pizzicato',.2,at.read,.85,'music',{fadeOut:.2});
    q('drawer_open',at.drawer+.4,{gain:.45});q('paper_rustle',at.read,{gain:.45});bed('music_warm_pad',at.read,at.slams,.75,'music',{fadeOut:.2});
    q('door_slam',at.slams+.9,{gain:.35});bed('music_suspense_pulse',at.slams+1,at.vow,.5,'music',{fadeOut:.2});q('music_fanfare_short',at.vow+1.2,{kind:'music',gain:.55});
    q('music_fanfare_short',at.title+.2,{kind:'music',gain:.65});bed('amb_outdoor_park',at.title,at.lair,.65);
    bed('music_mystery_pizzicato',at.yard,at.stareK,.85,'music',{fadeOut:.1});q('music_sad_trombone',at.stareK+.2,{kind:'music',gain:.3});
    bed('music_mystery_pizzicato',at.bookShow,at.needs,.8,'music',{fadeOut:.2});q('book_drop',at.bookShow,{gain:.4});
    bed('music_warm_pad',at.needs,at.lair,.7,'music',{fadeOut:.2});
    bed('sub_hull_hum',at.lair,at.road,.5);q('thunder_roll',at.lair,{gain:.35,duration:3.5});bed('music_suspense_pulse',at.lair,at.somebody,.65,'music',{fadeOut:.15});
    q('paper_rustle',at.slamCard,{gain:.4});bed('music_suspense_pulse',at.somebody+2,at.road,.55,'music',{fadeOut:.2});q('music_suspense_stab',at.vVow+1.6,{kind:'music',gain:.35});
    bed('amb_outdoor_park',at.road,at.camp,.65);bed('music_mystery_pizzicato',at.road,at.halt,.85,'music',{fadeOut:.1});
    for(let i=0;i<5;i++)q('footstep_gravel',at.road+.3+i*.65,{gain:.4});
    q('impact_boom',at.halt,{gain:.3});bed('music_suspense_pulse',at.halt+.5,at.gold,.5,'music',{fadeOut:.2});q('commercial_sparkle',at.gold+.2,{gain:.45});
    bed('music_warm_pad',at.gold,at.whoGets,.6,'music',{fadeOut:.2});bed('music_suspense_pulse',at.whoGets,at.camp,.5,'music',{fadeOut:.2});
    bed('wind_breeze',at.camp,at.arrive,.6);bed('fuse_burn',at.camp,at.arrive,.3);bed('music_warm_pad',at.camp,at.arrive,.75,'music',{fadeOut:.4});
    bed('wind_breeze',at.arrive,at.filed,.65);bed('music_warm_pad',at.arrive,at.openIt,.65,'music',{fadeOut:.2});q('door_open_creak',at.openIt+1,{gain:.5});
    bed('music_suspense_pulse',at.openIt+1.5,at.through,.75,'music',{fadeOut:.2});bed('wind_storm',at.wind+1,at.through,.6);q('riser_long',at.strain-1.6,{gain:.35});
    q('music_romantic_swell',at.through+.3,{kind:'music',gain:.75});bed('music_warm_pad',at.bless,at.wasDragon,.7,'music',{fadeOut:.2});
    q('music_comedy_punctuation',at.wasDragon+.9,{kind:'music',gain:.5});bed('music_mystery_pizzicato',at.after,at.ready,.7,'music',{fadeOut:.1});
    q('riser_short',at.ready+1,{gain:.4});q('door_slam',at.slam+.05,{gain:.5});q('crowd_cheer',at.did,{gain:.35});bed('music_news_bed',at.did,at.soup,.55,'music',{fadeOut:.2});
    bed('music_warm_pad',at.soup,at.filed,.75,'music',{fadeOut:.3});
    bed('amb_studio_room',at.filed,at.black,.7);bed('music_mystery_pizzicato',at.filed,at.libCard,.8,'music',{fadeOut:.1});
    q('paper_rustle',at.libCard,{gain:.45});bed('music_suspense_pulse',at.libCard,at.how,.5,'music',{fadeOut:.2});q('music_sad_trombone',at.black-1.2,{kind:'music',gain:.4,duration:2.4});
  }
});
export default make;
