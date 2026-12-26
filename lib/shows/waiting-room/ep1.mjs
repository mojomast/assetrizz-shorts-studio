// WAITING ROOM, episode one: "Nobody's Up at Three". A new night tech meets a hamster, a swallowed
// ring and a regular whose cat carrier is empty.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,dusk,night,day,grip} from '../kit.mjs';

const CU=cam(640,330,1.25,640,326,1.36),still=cam(640,360,1,640,356,1.06);
const solo=x=>cam(x,384,1.72),duo=(x,z=1.5)=>cam(x,384,z),all=cam(640,372,1.08);
// desk: t 380, v 620.  chair: t 500, m 800.
const cold=[
  ['ext',null,3,'',cam(640,360,1.04,610,370,1.2),{label:'ext'}],
  ['desk','t',2.8,'Hi! Theo. First night. I brought muffins.',duo(520),{label:'hello'}],
  ['desk','v',2.6,'Put them up high. The goose likes bran.',solo(620)],
  ['desk','t',1.6,"There's a goose?",solo(420)],
  ['goose',null,2.4,'',cam(640,400,1.3,640,420,1.55),{label:'goose'}],
  ['desk','v',2.2,"That's Gerald. He outranks you.",solo(620)],
  ['desk','v',3,'Rules. One: we never say "it\'s fine."',duo(520),{label:'rule1'}],
  ['desk','t',1.8,"Even when it's fine?",solo(420)],
  ['desk','v',1.6,'Especially then.',solo(620)],
  ['desk','v',2.6,'Two: every patient leaves with a sticker.',duo(520)],
  ['desk','t',1.6,"What's three?",solo(420)],
  ['desk','v',2.4,"You'll break it before you hear it.",solo(620)],
  ['chair',null,3,'',cam(640,360,1,660,368,1.1),{label:'arrive'}],
  ['chair','m',2.6,'Good evening. Number one, as usual.',solo(800)],
  ['chair','t',2.6,'Welcome in! Who have we got tonight?',solo(500)],
  ['chair','m',1.8,'This is Pickle.',solo(800)],
  ['chair','t',2.4,"Hello, Pickle! Let's have a peek.",duo(660)],
  ['empty',null,3.4,'',cam(640,360,1,640,372,1.18),{label:'empty'}],
  ['closeT',null,2,'',CU],
  ['desk','t',2.6,'Doctor. The carrier is empty.',duo(520),{label:'tell'}],
  ['desk','v',1.4,'Yes.',solo(620)],
  ['desk','t',1.8,'Does she know?',solo(420)],
  ['desk','v',3,"She's had six months to notice. Make her a tea.",solo(620),{label:'tea'}],
  ['title',null,4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
// gus: d 420, t 660, v 860.  ring: k 420, v 700, t 900.
const act1=[
  ['gus','d',2.6,"Help! It's Brutus! He isn't moving!",duo(520,1.45),{label:'gus',perf:{d:'nervous'}}],
  ['gus','t',2,"Okay! Okay. It's fine!",solo(660)],
  ['gus','v',1.6,'Rule one.',solo(860),{dir:{v:{gaze:'t'}}}],
  ['palm',null,3.4,'',cam(640,360,1,640,350,1.18),{label:'palm'}],
  ['gus','v',2,"He's asleep, Gus.",solo(860)],
  ['gus','d',2.4,"He's asleep with intent.",solo(420)],
  ['gus','v',1.6,'He is snoring.',solo(860)],
  ['gus','d',2.6,'He never used to snore.',solo(420)],
  ['gus','t',2,'How old is the little guy?',solo(660)],
  ['gus','d',2.8,"Two and a half. That's ninety, in big.",solo(420)],
  ['gus','v',3,"Then we'll listen properly. Sit with him.",duo(760),{label:'listen'}],
  ['gus','t',2.6,'And a sticker! "I was very brave."',duo(540),{label:'stick'}],
  ['gus','d',1.8,'He was not.',solo(420)],
  ['gus','d',1.6,"...I'll take it.",solo(420)],
  ['ring','k',2.8,'He ate it. Waffles ate the ring!',duo(540,1.35),{label:'kit',perf:{k:'present'}}],
  ['ring','t',1.6,'What ring?',solo(900)],
  ['ring','k',3,'THE ring. I propose at six. At sunrise.',solo(420)],
  ['ring','v',2.4,'Why did the dog have the ring?',solo(700)],
  ['ring','k',3.2,"I was practising. On one knee. He's that height.",duo(470,1.4)],
  ['ring',null,2,'',cam(420,470,1.55),{label:'waffles'}],
  ['xray',null,3.4,'',still,{label:'xray'}],
  ['xray','v',2,"There's your ring.",still,{offscreen:true}],
  ['xray','v',3,'Also a toy dinosaur. And a small key.',cam(640,356,1.06,640,330,1.2),{offscreen:true}],
  ['xray','t',2.2,"...That's my locker key.",cam(640,330,1.2),{offscreen:true}],
  ['ring','v',2.2,"You've worked here three hours.",solo(700),{dir:{v:{gaze:'t'}}}],
  ['ring','t',1.6,"He's very quick.",solo(900),{dir:{t:{gaze:'v'}}}],
  ['ring','k',2.2,'Can you get it out by six?',solo(420)],
  ['ring','v',3.6,'We wait. Nature does the rest. Nature has no schedule.',duo(560,1.45)],
  ['cutV','v',3.4,'People think the animals are the patients.',still,{label:'cutV'}],
  ['cutV','v',2.8,'The animals are mostly all right.',cam(640,356,1.1)],
  ['cutV',null,1.8,'',cam(640,356,1.14)]
];
// wait: k 330, d 530, m 750, t 960.  marj: v 420, t 600, m 860.
const act2=[
  ['wait',null,3.4,'',cam(640,360,1.05,640,366,1.14),{label:'wait'}],
  ['wait','d',2.6,"Is he still breathing? I can't tell.",solo(530)],
  ['wait','m',2.8,'Watch the whiskers, dear. Not the tummy.',duo(640,1.6)],
  ['wait','d',1.8,'...They twitched.',solo(530),{dir:{d:{gaze:'hamster',emotion:'warm'}}}],
  ['wait','k',2.6,'Can I practise my speech on someone?',duo(430,1.6)],
  ['wait','d',1.4,'Go ahead.',solo(530)],
  ['wait','k',3.4,'"Noor. You get up at five so the boats can leave."',duo(430,1.6),{label:'speech'}],
  ['wait','k',3.2,'"And you still fill the kettle for me."',cam(430,384,1.6,400,382,1.75)],
  ['wait',null,2.4,'',duo(560,1.55),{label:'moved',dir:{d:{emotion:'shy'}}}],
  ['wait','d',2.6,"I'm not crying. Brutus is crying.",solo(530)],
  ['cutT','t',2.8,'I\'ve said "it\'s fine" eleven times.',still,{label:'cutT'}],
  ['cutT','t',2.6,'Gerald bites me after every one.',cam(640,356,1.1)],
  ['cutT',null,1.8,'',cam(640,356,1.14),{label:'bite'}],
  ['marj','t',2.8,"Marjorie, I've had an idea. A really good one.",duo(730),{label:'idea'}],
  ['marj','m',1.4,'Oh?',solo(860)],
  ['marj','t',3,"There's a kitten out back who needs a home!",solo(600),{perf:{t:'present'}}],
  ['marj','t',2.8,'Same colour and everything. New Pickle!',solo(600),{perf:{t:'celebrate'}}],
  ['marj',null,3,'',cam(860,384,1.6,860,384,1.75),{label:'hurt',dir:{m:{emotion:'shy',gaze:'none'},t:{emotion:'nervous'}}}],
  ['marj','m',2.2,"...I'd better be going.",solo(860),{dir:{m:{emotion:'shy',gaze:'none'}}}],
  ['marj','v',1.8,'Theo. Rule three.',solo(420),{label:'rule3'}],
  ['marj','v',3,"You don't fill somebody's chair for them.",duo(520)],
  ['marj','t',3,"I'm sorry. I was trying to fix it.",solo(600),{dir:{t:{emotion:'shy'}}}],
  ['marj','m',2.4,"There's nothing broken, love.",solo(860)],
  ['marj','m',3.2,'Nineteen years, she woke me at three.',cam(860,384,1.6,860,384,1.75),{label:'pickle'}],
  ['marj','m',2.6,"She's gone. I still wake at three.",solo(860)],
  ['marj','m',2.4,"And nobody's up at three.",solo(860),{label:'nobody'}],
  ['marj',null,1.6,'',duo(730)],
  ['marj','t',1.8,'...We are.',solo(600),{label:'weare'}],
  ['marj','m',2.2,'Yes. You are.',solo(860),{dir:{m:{emotion:'warm'}}}]
];
// late: d 440, v 680, m 880.  noor: n 850, k 560, d 330, t 1080.
const act3=[
  ['late','d',2.6,'Doc. Be honest. Is it tonight?',solo(440),{label:'late'}],
  ['late','v',3,"Not tonight. He's old, and he's comfy.",solo(680)],
  ['late','d',3.2,"My wife did the checking. I'm no good at it.",cam(440,384,1.62,440,382,1.75),{label:'wife',dir:{d:{gaze:'none',emotion:'shy'}}}],
  ['late','v',2.6,'You drove here in your slippers.',solo(680)],
  ['late','v',2,"You're good at it.",solo(680),{label:'good'}],
  ['late','m',2.8,"I'll show you the whiskers again. Tuesday?",duo(760,1.6),{label:'tues'}],
  ['late','d',2.2,"I'll bring biscuits.",solo(440),{dir:{d:{gaze:'m',emotion:'warm'}}}],
  ['dawn',null,3,'',cam(640,360,1,660,372,1.14),{label:'dawn'}],
  ['dawn','t',2.4,'Come on, Waffles. Do it for love.',cam(700,460,1.4)],
  ['dawn',null,2.8,'',cam(720,460,1.4,740,480,1.55),{label:'strain'}],
  ['dawn','t',2,'...Oh! There it is.',cam(720,460,1.5),{label:'there',dir:{t:{emotion:'triumphant'}}}],
  ['closeT','t',2.8,'I HAVE THE RING! NOBODY HUG ME!',cam(640,330,1.3,640,324,1.42),{label:'shout'}],
  ['jar',null,3.6,'',cam(640,360,1,640,372,1.16),{label:'jar'}],
  ['noor','n',2.6,'Kit? Why is our dog at a vet?',solo(850),{label:'noor'}],
  ['noor','k',2.6,"He's fine! He's... recently emptied.",solo(560)],
  ['noor','k',3,'"Noor. You get up at five so the boats..."',duo(700),{label:'knee'}],
  ['noor','n',1.4,'Yes.',solo(850),{label:'yes'}],
  ['noor','k',2,"I haven't asked yet!",solo(560)],
  ['noor','n',2.8,"You're slow. I have a ferry. Yes.",solo(850),{dir:{n:{emotion:'warm'}}}],
  ['noor',null,3.4,'',cam(700,384,1.4,700,384,1.6),{label:'cheer'}],
  ['noor','n',2.8,'Why does my ring smell of lemon?',solo(850),{label:'lemon'}],
  ['noor','t',1.6,'No reason.',cam(914,384,1.75),{dir:{t:{gaze:'n'}}}],
  ['noor','d',2,'Several reasons.',cam(400,384,1.7),{dir:{d:{gaze:'n',emotion:'warm'}}}]
];
const tag=[
  ['chairNote',null,3.6,'',cam(640,360,1,645,350,1.18),{label:'noteShot'}],
  ['note',null,4.6,'',cam(640,360,1,640,352,1.1),{label:'note'}],
  ['step',null,3.4,'',cam(640,370,1.08,600,420,1.4),{label:'step'}],
  ['tortoise',null,4.6,'',cam(640,360,1,640,366,1.12),{label:'tortoise'}],
  ['closeV',null,2.6,'',CU,{label:'stare'}],
  ['closeV','v',3,'Lock the door. Put the kettle on.',cam(640,326,1.36,640,324,1.42),{label:'lock'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,60],[act1,75],[act2,74],[act3,66],[tag,25]];

function scenes(at){
  const room=(id,name,placements,props=[],o={})=>({id,name,...dusk,backdrop:W.waiting(o),placements,props});
  const insert=(id,name,art)=>({id,name,...dusk,backdrop:art,placements:[],props:[]});
  const desk=prop('desk',W.desk(),330,704,800),bird=(x,extra={})=>prop('gerald',W.goose(),x,702,760,extra);
  const hamster=prop('hamster',W.hamster(),70,-222,830,{ownerId:'d'});
  const sticky=(owner,x,y,extra)=>prop('sticker',W.sticker(),x,y,840,{ownerId:owner,...extra});
  const pet=(x,y=704,extra={})=>prop('waffles',W.dog(),x,y,810,{scale:.85,...extra});
  return [
    {id:'ext',name:'Half Moon',...night,backdrop:W.outside(),placements:[],props:[]},
    room('desk','Reception',[put('t',400,700,1.04,{z:500}),put('v',630,702,1.04,{z:501})],[desk,bird(880),prop('muffins',W.muffins(),300,520,810)]),
    room('goose','Gerald',[],[prop('gerald',W.goose(),640,610,700,{scale:2.2})]),
    room('chair','Number one',[put('t',500,700,1.04,{z:500}),put('m',800,702,1.04,{z:501,path:[{at:at.arrive,x:1090,y:702},{at:at.arrive+2.6,x:800,y:702}]})],[prop('carrier',W.carrier(),-84,-118,830,{ownerId:'m',scale:.85}),bird(200)]),
    insert('empty','Inside the carrier',W.emptyCarrier()),
    ...['t','v'].map(a=>({id:'close'+a.toUpperCase(),name:'Close',...dusk,backdrop:W.waiting(),placements:[put(a,640,1130,2.4,{z:500})],props:[]})),
    insert('title','Title card',W.title("Episode one: Nobody's up at three")),
    room('gus','A very still hamster',[put('d',420,702,1.05,{z:501}),put('t',660,700,1.04,{z:500}),put('v',870,702,1.04,{z:502})],[hamster,sticky('t',84,-190,{start:at.stick,end:at.stick+2.6})]),
    insert('palm','Brutus',W.palm()),
    {id:'ring',name:'Exam room',...day,backdrop:W.exam(),placements:[put('k',420,700,1.04,{z:501}),put('v',700,696,1.04,{z:500}),put('t',900,698,1.04,{z:502})],props:[prop('table',W.table(),420,704,800),prop('waffles',W.dog({cone:true}),420,540,820,{scale:.75}),prop('stetho',W.stetho(),0,-262,830,{ownerId:'v',scale:.8})]},
    insert('xray','The X-ray',W.xray()),
    {id:'cutV',name:'Dr. Harrow, to camera',...dusk,backdrop:W.tankCorner(),placements:[put('v',640,1000,1.95,{z:500})],props:[]},
    room('wait','2:40 a.m.',[put('k',330,702,1.04,{z:500}),put('d',530,704,1.04,{z:501}),put('m',750,702,1.04,{z:500}),put('t',960,700,1.04,{z:502})],[hamster,pet(180),bird(1140)],{hour:2.7}),
    {id:'cutT',name:'Theo, to camera',...dusk,backdrop:W.coneCloset(),placements:[put('t',640,1000,1.95,{z:500})],props:[prop('gerald',W.goose(),1080,704,800,{scale:1.4,path:[{at:at.bite,x:1080,y:704},{at:at.bite+1,x:900,y:704}]})]},
    room('marj','Three a.m.',[put('v',420,702,1.04,{z:500}),put('t',600,700,1.04,{z:501}),put('m',860,702,1.04,{z:502})],[prop('carrier',W.carrier(),-84,-118,830,{ownerId:'m',scale:.85})],{hour:3}),
    room('late','Nearly four',[put('d',440,704,1.05,{z:501}),put('v',680,700,1.04,{z:500}),put('m',880,702,1.04,{z:502})],[hamster],{hour:3.9}),
    {id:'dawn',name:'The step, nearly six',...day,backdrop:W.outside({dawn:true}),placements:[put('t',660,676,1.04,{z:500,path:[{at:at.dawn,x:600,y:676},{at:at.dawn+2.8,x:700,y:676}]})],props:[pet(820,650,{path:[{at:at.dawn,x:760,y:650},{at:at.dawn+2.8,x:860,y:650}]})]},
    {...insert('jar','Soak four',W.ringJar())},
    {id:'noor',name:'Six a.m.',...day,backdrop:W.waiting({hour:6}),placements:[put('d',340,704,1.02,{z:500}),put('k',560,702,1.04,{z:501}),put('n',850,702,1.04,{z:502,path:[{at:at.noor,x:1060,y:702},{at:at.noor+1.6,x:850,y:702}]}),put('t',1060,700,1,{z:499,path:[{at:at.noor,x:1180,y:700},{at:at.noor+1.6,x:1060,y:700}]})],props:[hamster,pet(720),prop('ringK',W.ring(),82,-214,840,{ownerId:'k',scale:.55,end:at.cheer})]},
    insert('chairNote','An empty chair',W.chairNote()),
    insert('note','The note',W.card([['Theo,',40],['I slept right through.',46],['First time since June.',40],['See you Tuesday. Bringing muffins.',32,'#8a5a78'],['- Marjorie',34]])),
    {id:'step',name:'On the step',...day,backdrop:W.outside({dawn:true}),placements:[],props:[prop('box',W.box(),590,640,700,{scale:1.1})]},
    insert('tortoise','Overdue',W.tortoise()),
    {id:'black',name:'Cut to black',...night,backdrop:black(),placements:[],props:[]}
  ];
}
const hold=(p,o=[0,0])=>({handTarget:grip(p,'right',o)});
const holdL=(p,o=[0,0])=>({handTarget:grip(p,'left',o)});
const gusHold=hold('hamster',[0,42]);
const looks={
  desk:{t:{gaze:'v'},v:{gaze:'t'}},
  chair:{t:{gaze:'m'},m:{gaze:'t',...holdL('carrier',[0,-68])}},
  closeT:{t:{gaze:'camera',emotion:'nervous'}},closeV:{v:{gaze:'camera',emotion:'nervous'}},
  gus:{d:{gaze:'v',...gusHold},t:{gaze:'d'},v:{gaze:'d'}},
  ring:{k:{gaze:'v'},v:{gaze:'k'},t:{gaze:'k',emotion:'neutral'}},
  cutV:{v:{gaze:'camera'}},cutT:{t:{gaze:'camera',emotion:'exhausted'}},
  wait:{k:{gaze:'d'},d:{gaze:'m',...gusHold},m:{gaze:'d'},t:{gaze:'k'}},
  marj:{v:{gaze:'t'},t:{gaze:'m'},m:{gaze:'t',...holdL('carrier',[0,-68])}},
  late:{d:{gaze:'v',...gusHold},v:{gaze:'d',emotion:'warm'},m:{gaze:'d'}},
  dawn:{t:{gaze:'waffles',emotion:'exhausted'}},
  noor:{d:{gaze:'k',emotion:'warm',...gusHold},k:{gaze:'n',emotion:'nervous',...hold('ringK',[0,30])},n:{gaze:'k'},t:{gaze:'k',emotion:'warm'}}
};

const make=()=>show.build({
  number:1,name:"Nobody's Up at Three",brief:"A new night tech's first shift at an all-night vet clinic.",acts,scenes,looks,
  overlays:at=>[
    {type:'lower-third',start:at.ext+.3,duration:2.6,title:'Half Moon Animal Clinic',detail:'11:02 p.m.'},
    {type:'lower-third',start:at.wait+.3,duration:2.8,title:'2:40 a.m.',detail:'Stickers issued: 1'},
    {type:'lower-third',start:at.cutV+.3,duration:3,title:'Night vet',detail:'31 years of nights'},
    {type:'lower-third',start:at.dawn+.3,duration:2.6,title:'5:51 a.m.',detail:'Nine minutes to sunrise'}
  ],
  sound:(at,{q,bed})=>{
    bed('amb_outdoor_street',0,at.hello,.8);bed('music_warm_pad',0,at.hello,.85,'music');
    bed('amb_studio_room',at.hello,at.dawn,.8);
    bed('music_mystery_pizzicato',at.hello,at.empty,.8,'music');
    bed('music_warm_pad',at.tell,at.title,.8,'music');
    bed('music_suspense_pulse',at.gus,at.palm,.8,'music');
    bed('music_mystery_pizzicato',at.palm+3,at.xray,.8,'music');
    bed('music_suspense_pulse',at.xray,at.cutV,.6,'music');
    bed('music_warm_pad',at.cutV,at.hurt,.7,'music');
    bed('music_warm_pad',at.rule3,at.late,.85,'music');
    bed('music_warm_pad',at.late,at.dawn,.85,'music');
    bed('amb_outdoor_park',at.dawn,at.noor,.8);bed('music_mystery_pizzicato',at.dawn,at.shout,.8,'music');
    bed('amb_studio_room',at.noor,at.noteShot,.8);bed('music_romantic_swell',at.yes,at.lemon,.7,'music');bed('music_warm_pad',at.noor,at.yes,.7,'music');
    bed('music_warm_pad',at.noteShot,at.tortoise,.9,'music');bed('amb_outdoor_park',at.noteShot,at.black,.7);
    bed('music_mystery_pizzicato',at.tortoise,at.black,.8,'music');
    q('door_open_creak',at.hello-.6,{gain:.4});q('goose_honk',at.goose+.4,{gain:.45});q('door_open_creak',at.arrive,{gain:.4});q('footsteps_walk',at.arrive+.2,{gain:.35,duration:2.4});
    q('music_suspense_stab',at.empty+.6,{gain:.35});q('cup_set_down',at.tea+2,{gain:.4});q('station_comedy_bumper',at.title,{gain:.6});
    q('door_slam',at.gus-.2,{gain:.35});q('commercial_pop',at.stick+.3,{gain:.4});q('door_open_creak',at.kit-.4,{gain:.3});q('camera_click',at.xray,{gain:.5});q('light_switch',at.xray+.1,{gain:.5});
    q('music_comedy_punctuation',at.cutV-.2,{gain:.4});q('goose_honk',at.bite+.9,{gain:.45});q('chair_scrape',at.hurt+2.6,{gain:.4});
    q('footstep_concrete',at.dawn+.4,{gain:.3});q('footstep_concrete',at.dawn+1.4,{gain:.3});q('gameshow_correct',at.there+.2,{gain:.35});q('music_fanfare_short',at.shout+1.2,{gain:.35});
    q('water_splash',at.jar+.4,{gain:.3});q('door_open_creak',at.noor,{gain:.4});q('crowd_applause_small',at.cheer,{gain:.4});
    q('paper_rustle',at.note,{gain:.4});q('door_knock',at.step-.4,{gain:.45});q('music_suspense_stab',at.tortoise+.3,{gain:.3});q('door_locked_rattle',at.black-.8,{gain:.35});
  }
});
export default make;
