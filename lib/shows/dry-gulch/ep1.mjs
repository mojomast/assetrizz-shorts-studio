// DRY GULCH, episode one: "You're Welcome". A new marshal hunts whoever keeps breaking in and fixing things.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,day,dusk,night,grip} from '../kit.mjs';

const CU=cam(640,330,1.25,640,326,1.36),one=x=>cam(x,384,1.72),mid=x=>cam(x,384,1.45),wide=cam(640,362,1,640,366,1.06);
// Saloon marks: Nell 300, Marshal 540, Mayor 780, Otis 990.
const cold=[
  ['ext',null,3.4,'',cam(640,360,1,600,360,1.1),{label:'ext'}],
  ['meet','b',3,'Marshal Boone. New in town. Ready for trouble.',one(560),{label:'hello'}],
  ['meet','n',2.2,"Oh, good. We've had some.",one(320)],
  ['meet','b',2.8,'Rustlers? Bandits? A shootout?',one(560),{dir:{b:{emotion:'excited'}}}],
  ['meet','n',1.6,'Listen.',one(320),{label:'listen'}],
  ['hinge',null,3.6,'',cam(640,360,1,600,360,1.14),{label:'hinge'}],
  ['meet','b',2,"I don't hear anything.",mid(430)],
  ['meet','n',3,'Forty years that door has squeaked.',one(320)],
  ['all','t',2.8,"Somebody broke in last night... and OILED it.",one(780),{label:'oiled'}],
  ['all','b',2,'Broke in. To oil a door.',one(540)],
  ['all','s',2.4,"And my stool don't wobble no more.",one(990)],
  ['all','t',2,'They left this.',mid(720),{label:'left',perf:{t:'present'}}],
  ['calling',null,3.8,'',cam(640,360,1,640,350,1.14),{label:'calling'}],
  ['closeB','b',3,"Oh. This one's cold-blooded.",CU,{label:'blood'}],
  ['title',null,4.2,'',cam(640,360,1.06,640,356,1),{label:'title'}]
];
const act1=[
  ['mayor','t',3,"Marshal, you don't understand. I ran on that door.",one(780),{label:'poster0'}],
  ['poster',null,4,'',cam(640,360,1,640,350,1.12),{label:'poster'}],
  ['mayor','b',2.4,'Six elections? You never fixed it?',one(540)],
  ['mayor','t',3,'If I fix it, what do I run on?',one(780)],
  ['mayorCut','t',3.6,"A good problem is one you can point at.",cam(640,360,1,640,360,1.06),{label:'mayorCut'}],
  ['mayorCut','t',3.2,'I have been pointing at that one since I was thin.',cam(640,362,1.12)],
  ['otis','b',2.4,"Otis. You're the town handyman.",one(540),{label:'otis'}],
  ['otis','s',2,'I am the handyman, yes.',one(790)],
  ['otis','b',2.2,'Where were you last night?',one(540)],
  ['otis','s',2.8,'Home. Not finishing a birdhouse.',one(790),{label:'bird'}],
  ['otis','b',1.6,'Since when?',one(540)],
  ['otis','s',2.8,'April. The bird has made other plans.',one(790)],
  ['otis','b',2.6,"So it can't be you. It got DONE.",mid(665)],
  ['otis','s',2,"...That's hurtful. And fair.",one(790)],
  ['table','n',2.8,'Table three is level now.',cam(540,390,1.25),{label:'table'}],
  ['table','b',1.8,"Isn't that good?",cam(620,390,1.35)],
  ['table','n',3.6,'Folks complained about the wobble. Now they complain about each other.',mid(440)],
  ['nellCut','n',3.2,"I don't want him hanged.",cam(640,360,1,640,360,1.06),{label:'nellCut'}],
  ['nellCut','n',3.4,'I want him to look at my stove.',cam(640,362,1.1)],
  ['nellCut',null,1.8,'',cam(640,362,1.14)],
  ['granny','a',2.6,'Morning, dears. Scone?',one(800),{label:'granny'}],
  ['granny','b',3.2,"Ma'am, stay indoors. There's a repairman at large.",one(540)],
  ['granny','a',2,'How dreadful.',one(800)],
  ['granny','a',3,"You've lost a button, by the way.",mid(690),{label:'button'}],
  ['granny','b',2.6,'Evidence can wait, ma\'am.',one(540)]
];
const act2=[
  ['clue','b',3,'Sawdust, swept into a neat pile. This is a professional.',one(560),{label:'clue'}],
  ['clue','n',3.4,'Only one soul was ever that quiet. The Midnight Kid.',one(320)],
  ['wanted',null,4,'',cam(640,360,1,640,350,1.14),{label:'wanted'}],
  ['clue','s',2.6,'Retired. Or dead. Or someplace with trees.',one(780)],
  ['clue','b',3,'Then we set a trap. Something broken he cannot resist.',mid(560),{label:'trap'}],
  ['bait',null,3.4,'',cam(700,380,1.1,860,420,1.5),{label:'bait'}],
  ['bait','s',2.4,"That's the saddest chair I ever saw.",one(560)],
  ['bait','b',2,'Nobody could walk past it.',one(370)],
  ['bait','s',2.4,'I could fix it while we wait.',one(560)],
  ['bait','b',1.8,"Don't you dare.",one(370)],
  ['bait','s',2.2,"I wasn't going to finish.",one(560)],
  ['hide','b',3.4,'Stay sharp. I have never once slept on duty.',mid(520),{label:'hide'}],
  ['hide','s',2.6,'How long you been on duty?',one(650)],
  ['hide','b',2,'Since this morning.',one(400)],
  ['hide',null,3,'',cam(525,390,1.45,525,390,1.6),{label:'doze'}],
  ['black',null,2,'',cam(640,360,1),{label:'night'}],
  ['morning',null,3.8,'',cam(640,366,1.05,760,400,1.3),{label:'morning'}],
  ['morning','s',2.4,'Marshal. Somebody tucked us in.',one(560)],
  ['morning','b',2.6,'The chair. Fixed. SANDED.',cam(640,390,1.15),{label:'sanded',perf:{b:'point'}}],
  ['morning','s',2.6,"And you've got your button back.",one(560)],
  ['closeB',null,2.4,'',CU,{label:'realise'}],
  ['pinned',null,4.4,'',cam(640,360,1,640,350,1.14),{label:'pinned'}],
  ['morning','b',2.8,'Who in this town carries thread and scones?',one(370)],
  ['morning','s',1.8,'...Oh, no.',one(560)],
  ['morning','b',1.8,'Oh, yes.',one(370)]
];
const act3=[
  ['porch','b',3,'Adelaide Finch. Or should I say... the Midnight Kid.',one(560),{label:'porch',perf:{b:'point'}}],
  ['porch','a',2.8,"Say Adelaide, dear. The kettle's on.",one(320)],
  ['porch','a',3.4,'I gave it up. Thirty years without one train.',mid(440),{label:'gave'}],
  ['closeA','a',3.6,'But my hands still want a lock to pick.',CU,{label:'hands'}],
  ['closeA','a',3.6,'So at night I let them in somewhere, and give them a hinge.',cam(640,328,1.32,640,326,1.4)],
  ['porch','b',2.4,"That's breaking and entering.",one(560)],
  ['porch','a',2.8,'Entering. The breaking I fix.',one(320)],
  ['porchAll','t',2.6,'Arrest her! Or make her un-fix my door!',one(800),{label:'arrest'}],
  ['porchAll','a',2.8,"I couldn't sleep, knowing it was broken.",one(320)],
  ['porchAll','s',3,"I can't finish a thing. She can't leave one be.",one(1010),{label:'finish'}],
  ['porchAll',null,2.6,'',cam(640,372,1.12),{label:'think',dir:{b:{gaze:'s'}}}],
  ['porchAll','b',3.6,'Then Otis starts it, and Adelaide finishes it.',one(560),{label:'ruling'}],
  ['porchAll','s',2.6,'I start WONDERFUL things.',one(1010),{dir:{s:{emotion:'triumphant'}}}],
  ['porchAll','b',3.2,'Adelaide, I sentence you to everything he begins.',mid(440),{label:'sentence'}],
  ['porchAll','a',2.6,"That's a life sentence. How lovely.",one(320)],
  ['porchAll','t',2,'And MY door?',one(800)],
  ['porchAll','b',2.6,'Otis. Go fix it.',one(560)],
  ['fix',null,3.6,'',cam(880,380,1.2,960,390,1.45),{label:'fix'}],
  ['fix',null,2.8,'',cam(960,390,1.5),{label:'squeak'}],
  ['happy','n',2,'...There she is.',one(320),{label:'there'}],
  ['happy','t',3,'My fellow citizens. That door is a disgrace.',one(780),{label:'speech',perf:{t:'present'}}],
  ['happy',null,2.8,'',wide,{label:'cheer',perf:{n:'celebrate',s:'celebrate',b:'nod'}}]
];
const tag=[
  ['jail',null,4,'',cam(640,366,1.05,600,376,1.3),{label:'jail'}],
  ['jail',null,2.6,'',one(560),{label:'read',dir:{b:{gaze:'wire'}}}],
  ['telegram',null,5.4,'',cam(640,360,1,640,350,1.16),{label:'wire'}],
  ['closeB',null,2.6,'',CU,{label:'stare'}],
  ['closeB','b',2.4,'...Paint?',cam(640,328,1.34,640,324,1.42),{label:'paint'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,57],[act1,73],[act2,75],[act3,72],[tag,23]];

function scenes(at){
  const B=(x=540,o={})=>put('b',x,698,1.04,{z:500,...o}),N=put('n',300,700,1.02,{z:490}),Tm=put('t',780,702,1.03,{z:501}),S=(x=990)=>put('s',x,700,1.04,{z:502}),A=(x=800)=>put('a',x,702,1.02,{z:503});
  // The marshal's hat and star ride on the marshal.
  const gear=[prop('hat',W.hat(),-3,-370,830,{ownerId:'b',scale:.72}),prop('star',W.badge(),26,-258,831,{ownerId:'b',scale:.8})];
  const bar=prop('barfront',W.bar(),260,704,800);
  const room=(id,name,placements,props=[])=>({id,name,...day,backdrop:W.saloon(),placements,props:[bar,...gear.filter(()=>placements.some(p=>p.actorId==='b')),...props]});
  const out=(id,name,light,backdrop,placements,props=[])=>({id,name,...light,backdrop,placements,props:[...gear.filter(()=>placements.some(p=>p.actorId==='b')),...props]});
  const insert=(id,name,art)=>({id,name,...day,backdrop:art,placements:[],props:[]});
  const bird=prop('bird',W.birdhouse(),84,-190,830,{ownerId:'s'});
  const scones=prop('scones',W.scones(),-88,-188,830,{ownerId:'a'});
  const barrel=prop('barrel',W.barrel(),405,704,800,{scale:1.2}),barrel2=prop('barrel2',W.barrel(),655,704,801,{scale:1.2});
  const closeGear=[prop('hat',W.hat(),-3,-370,830,{ownerId:'b',scale:.72}),prop('star',W.badge(),26,-258,831,{ownerId:'b',scale:.8})];
  return [
    {id:'ext',name:'Dry Gulch',...day,backdrop:W.street(),placements:[],props:[prop('weed',W.tumbleweed(),60,620,300,{scale:1.3,path:[{at:at.ext,x:80,y:620},{at:at.ext+1,x:400,y:590},{at:at.ext+1.8,x:640,y:630},{at:at.extEnd,x:1200,y:605}]})]},
    room('meet','The saloon',[N,B()]),
    insert('hinge','The hinge',W.hinge()),
    room('all','The scene of the crime',[N,B(),Tm,S()],[prop('held',W.smallCard(),-78,-190,840,{ownerId:'t',start:at.left})]),
    insert('calling','A calling card',W.card([["YOU'RE WELCOME.",72,'#a8412a'],['(The hinge was dry.)',34]],{w:700,h:320})),
    {id:'closeB',name:'Close on the marshal',...dusk,backdrop:W.corner('#8a5a44'),placements:[put('b',640,1130,2.4,{z:500})],props:closeGear},
    {id:'closeA',name:'Close on Adelaide',...dusk,backdrop:W.porch(),placements:[put('a',640,1130,2.4,{z:500})],props:[]},
    insert('title','Title card',W.title("Episode one: You're welcome")),
    room('mayor','The mayor explains',[N,B(),Tm]),
    insert('poster','Campaign poster',W.card([['RE-ELECT TUTTLE',60,'#a8412a'],['"I WILL FIX',56],['THAT DOOR."',56],['(seventh time asking)',28]],{w:640})),
    {id:'mayorCut',name:'The mayor, to camera',...dusk,backdrop:W.corner('#6a4a70'),placements:[put('t',640,1010,1.95,{z:500})],props:[]},
    room('otis','The handyman',[B(),put('s',790,700,1.04,{z:502})],[bird]),
    room('table','Table three',[N,B()],[prop('table3',W.table(),770,704,790,{scale:1.4})]),
    {id:'nellCut',name:'Nell, to camera',...dusk,backdrop:W.corner(),placements:[put('n',640,1010,1.95,{z:500})],props:[]},
    room('granny','A scone',[N,B(),A()],[scones]),
    room('clue','Clues',[N,B(560),put('s',780,700,1.04,{z:502})],[prop('dust',W.paper(),-76,-190,830,{ownerId:'b'})]),
    insert('wanted','An old poster',W.card([['WANTED',76,'#a8412a'],['THE MIDNIGHT KID',46],['40 trains. Not one person woken.',32],['Reward: $500, or a quiet evening.',28]],{w:700})),
    out('bait','The trap',night,W.street({night:true}),[B(370),put('s',560,700,1.04,{z:502})],[prop('chairbait',W.chair({broken:true}),880,704,600,{scale:1.05})]),
    out('hide','The stakeout',night,W.street({night:true}),[put('b',400,716,1.04,{z:500}),put('s',650,718,1.04,{z:502})],[barrel,barrel2,prop('chairbait',W.chair({broken:true}),960,704,400,{scale:.9})]),
    {id:'black',name:'Cut to black',...night,backdrop:black(),placements:[],props:[]},
    out('morning','Morning',day,W.street(),[B(370),put('s',560,700,1.04,{z:502})],[prop('chairfixed',W.chair(),780,704,600,{scale:1.2}),prop('quilt',W.blanket(),84,-188,840,{ownerId:'s'}),prop('button',W.badge(),-14,-230,832,{ownerId:'b',scale:.35})]),
    insert('pinned','A note',W.card([["YOU'LL CATCH COLD.",54,'#a8412a'],['Button sewn on. Chair glued.',36],["Don't sit for an hour.",36]],{w:720,h:340})),
    out('porch','Adelaide at home',dusk,W.porch(),[put('a',320,702,1.02,{z:503}),B(560)],[prop('yarn',W.knitting(),80,-195,830,{ownerId:'a'})]),
    out('porchAll','The whole town',dusk,W.porch(),[put('a',320,702,1.02,{z:503}),B(560),put('t',800,702,1.03,{z:501}),S(1010)],[prop('yarn',W.knitting(),80,-195,830,{ownerId:'a'})]),
    room('fix','Otis fixes it',[put('s',930,700,1.04,{z:502,path:[{at:at.fix,x:680,y:700},{at:at.fix+2.6,x:930,y:700}]})],[prop('can',W.oilcan(),84,-200,830,{ownerId:'s'}),prop('eek',W.squeak(),1080,240,840,{start:at.squeak+.2})]),
    room('happy','Order restored',[N,B(),Tm,S()]),
    out('jail','The office, late',night,W.jail(),[B(560)],[prop('wire',W.paper(),80,-200,840,{ownerId:'b',start:at.read-.6})]),
    insert('telegram','A telegram',W.card([['TELEGRAM',40,'#a8412a'],['MIDNIGHT GANG ALL RETIRED. STOP.',38],['COMING TO VISIT FRIDAY. STOP.',38],['ALL NINE. STOP.',38],['BRINGING PAINT.',54,'#a8412a']],{paper:'#e8d49a',w:820}))
  ];
}
const nail={handTarget:grip('bird','right',[0,0])};
const plate={handTarget:grip('scones','left',[0,0])};
const knit={handTarget:grip('yarn','right',[0,0])};
const looks={
  meet:{b:{gaze:'n'},n:{gaze:'b'}},
  all:{n:{gaze:'b'},b:{gaze:'t',emotion:'suspicious'},t:{gaze:'b',handTarget:grip('held','left',[0,0])},s:{gaze:'b'}},
  closeB:{b:{gaze:'camera',emotion:'suspicious'}},closeA:{a:{gaze:'camera',emotion:'shy'}},
  mayor:{n:{gaze:'t'},b:{gaze:'t'},t:{gaze:'b'}},
  mayorCut:{t:{gaze:'camera',emotion:'confident'}},nellCut:{n:{gaze:'camera'}},
  otis:{b:{gaze:'s',emotion:'suspicious'},s:{gaze:'b',...nail}},
  table:{n:{gaze:'b'},b:{gaze:'n'}},
  granny:{n:{gaze:'a'},b:{gaze:'a'},a:{gaze:'b',...plate}},
  clue:{n:{gaze:'b'},b:{gaze:'n',emotion:'confident',handTarget:grip('dust','left',[0,0])},s:{gaze:'b'}},
  bait:{b:{gaze:'s',emotion:'confident'},s:{gaze:'b'}},
  hide:{b:{gaze:'s',emotion:'confident'},s:{gaze:'b',emotion:'exhausted'}},
  morning:{b:{gaze:'s',emotion:'nervous'},s:{gaze:'b',handTarget:grip('quilt','right',[0,0])}},
  porch:{a:{gaze:'b',...knit},b:{gaze:'a',emotion:'suspicious'}},
  porchAll:{a:{gaze:'b',...knit},b:{gaze:'a'},t:{gaze:'b',emotion:'angry'},s:{gaze:'b'}},
  fix:{s:{gaze:'none',emotion:'confident',handTarget:grip('can','right',[0,0])}},
  happy:{n:{gaze:'t',emotion:'warm'},b:{gaze:'t',emotion:'warm'},t:{gaze:'camera',emotion:'triumphant'},s:{gaze:'t',emotion:'warm'}},
  jail:{b:{gaze:'none',handTarget:grip('wire','right',[0,0])}}
};

const make=()=>show.build({
  number:1,name:"You're Welcome",brief:'A new marshal hunts whoever keeps breaking in at night and fixing things.',acts,scenes,looks,
  overlays:at=>[
    {type:'lower-third',start:at.ext+.3,duration:2.8,title:'Dry Gulch',detail:'A frontier town. Population: nice.'},
    {type:'lower-third',start:at.mayorCut+.3,duration:3,title:'Elected six times',detail:'Doors fixed: none'},
    {type:'lower-third',start:at.nellCut+.3,duration:3,title:'Saloon keeper',detail:'Stove: broken since winter'},
    {type:'lower-third',start:at.morning+.3,duration:3,title:'The next morning',detail:'Very well rested'},
    {type:'lower-third',start:at.jail+.3,duration:3,title:'Friday is tomorrow',detail:'Marshal on duty. Awake.'}
  ],
  sound(at,{q,bed}){
    bed('wind_breeze',0,at.hello,.7);bed('amb_studio_room',at.hello,at.title,.6);
    bed('music_mystery_pizzicato',0,at.listen,.8,'music',{fadeOut:.2});q('footsteps_walk',at.hello-.6,{gain:.35,duration:1.4});
    bed('music_suspense_pulse',at.oiled,at.calling,.5,'music',{fadeOut:.2});q('crowd_gasp',at.oiled+1.9,{gain:.3});
    q('paper_rustle',at.calling,{gain:.4});q('music_suspense_stab',at.blood+1.4,{kind:'music',gain:.35});
    q('music_jazz_sting',at.title+.2,{kind:'music',gain:.75});bed('wind_breeze',at.title,at.poster0,.6);
    bed('amb_studio_room',at.poster0,at.bait,.65);bed('music_mystery_pizzicato',at.poster0,at.mayorCut,.75,'music',{fadeOut:.2});
    q('paper_rustle',at.poster,{gain:.4});bed('music_warm_pad',at.mayorCut,at.otis,.6,'music',{fadeOut:.3});
    bed('music_mystery_pizzicato',at.otis,at.nellCut,.7,'music',{fadeOut:.2});q('cup_set_down',at.table+.2,{gain:.45});
    bed('music_warm_pad',at.nellCut,at.granny,.55,'music',{fadeOut:.2});bed('music_mystery_pizzicato',at.granny,at.clue,.75,'music',{fadeOut:.2});
    q('commercial_sparkle',at.button+.6,{gain:.3});bed('music_suspense_pulse',at.clue,at.bait,.45,'music',{fadeOut:.2});q('paper_rustle',at.wanted,{gain:.4});
    bed('wind_breeze',at.bait,at.porch,.65);q('chair_scrape',at.bait+.6,{gain:.4});bed('music_mystery_pizzicato',at.bait,at.hide,.55,'music',{fadeOut:.2});
    bed('music_warm_pad',at.hide,at.night,.55,'music',{fadeOut:.8});q('music_fanfare_short',at.morning+.1,{kind:'music',gain:.45});
    bed('music_mystery_pizzicato',at.morning+2.4,at.realise,.6,'music',{fadeOut:.1});q('paper_rustle',at.pinned,{gain:.4});bed('music_suspense_pulse',at.pinned,at.porch,.45,'music',{fadeOut:.2});
    bed('amb_studio_room',at.porch,at.porchEnd,.45);bed('music_warm_pad',at.porch,at.arrest,.7,'music',{fadeOut:.3});
    bed('wind_breeze',at.porchEnd,at.fix,.6);bed('music_mystery_pizzicato',at.arrest,at.finish,.65,'music',{fadeOut:.2});
    bed('music_warm_pad',at.finish,at.fix,.65,'music',{fadeOut:.3});
    bed('amb_studio_room',at.fix,at.jail,.65);for(let i=0;i<4;i++)q('footstep_wood',at.fix+.3+i*.6,{gain:.4});
    q('door_open_creak',at.squeak+.2,{gain:.55});q('door_open_creak',at.squeak+1.6,{gain:.45});
    q('crowd_applause_small',at.cheer,{gain:.4,duration:2.6});bed('music_news_bed',at.there+.5,at.jail,.4,'music',{fadeOut:.4});
    bed('wind_breeze',at.jail,at.black,.6);q('paper_rustle',at.read,{gain:.45});bed('music_suspense_pulse',at.wire,at.paint,.5,'music',{fadeOut:.1});
    q('music_comedy_punctuation',at.paint+1.6,{kind:'music',gain:.55});q('door_open_creak',at.black+.3,{gain:.35});
  }
});
export default make;
