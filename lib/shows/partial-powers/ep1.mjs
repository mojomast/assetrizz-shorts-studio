// PARTIAL POWERS, episode one: "Four Centimetres". One act of heroism by five o'clock,
// or the Office of Minor Abilities becomes storage for Parking.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,day,dusk,night,grip,reach} from '../kit.mjs';

const wide=cam(640,360,1,640,364,1.06),one=(x,z=1.72)=>cam(x,384,z),mid=(x,z=1.42)=>cam(x,382,z),CU=cam(640,330,1.25,640,326,1.36),push=cam(640,360,1,640,352,1.14);
// Office marks
const mX=300,dX=500,xX=780,gX=900;

const cold=[
  ['door',null,3.2,'',cam(640,360,1,640,340,1.18),{label:'sign'}],
  ['kitchen','d',2.6,"Hi. Dana. I'm the new... one of these.",mid(520),{label:'hello'}],
  ['kitchen','m',2.4,'Marjorie. What can you do?',one(360)],
  ['kitchen','d',3.4,'I can tell if a door is push or pull.',one(640)],
  ['kitchen','m',1.8,'Every time?',one(360)],
  ['kitchen','d',2.6,"It's not really a power.",one(640)],
  ['kitchen','m',3,'It is down here. Three. Two. One.',mid(420,1.55),{label:'count',perf:{m:'point'}}],
  ['nuke',null,2.4,'',cam(640,330,1.1,700,300,1.3),{label:'ding'}],
  ['kitchen','d',2.2,'You timed that?',one(640)],
  ['kitchen','m',2.6,'I just know. Only microwaves.',one(360)],
  ['lyle','l',3,'Lyle. I fly.',mid(760,1.45),{label:'ifly',perf:{l:'present'}}],
  ['gap',null,3.2,'',cam(640,360,1,700,380,1.25),{label:'gap'}],
  ['lyle','d',1.8,'...You hover.',one(500)],
  ['lyle','l',2.4,'It is NOT hovering.',one(760),{perf:{l:'argue'}}],
  ['audit','g',3,'Graves. City efficiency. Who is in charge?',one(gX),{label:'graves'}],
  ['audit','m',1.6,'Unfortunately.',one(340)],
  ['audit','g',3.4,'Last documented act of heroism: three years ago.',mid(760)],
  ['audit','m',2,'Hollis got a bee out.',one(340)],
  ['audit','g',2,'With a spoon?',one(gX)],
  ['audit','m',1.8,'With a spoon.',one(340)],
  ['notice',null,4,'',push,{label:'notice'}],
  ['audit','g',2.2,'You have until five o\'clock.',cam(900,378,1.75,900,374,1.8),{label:'deadline'}],
  ['title',null,4.2,'',cam(640,360,1,640,352,1.06),{label:'title'}]
];
const act1=[
  ['team','m',3,'One act of heroism. Six hours. Ideas?',cam(620,370,1.12),{label:'team',perf:{m:'present'}}],
  ['team','l',2.2,'I fly over something.',one(610)],
  ['team','m',2,'Over what?',one(366)],
  ['team','l',2.6,'Something very, very flat.',one(610),{perf:{l:'triumphant'}}],
  ['team','h',2.6,'I could summon the spoon.',one(820)],
  ['team','d',1.8,'What spoon?',one(440)],
  ['spoonShot','h',2.6,'THE spoon.',one(720,1.6),{label:'spoon'}],
  ['spoonShot','d',2.2,'Can you summon other things?',one(500)],
  ['spoonShot','h',1.8,'No.',one(720)],
  ['spoonShot','d',2,'Other spoons?',one(500)],
  ['spoonShot','h',2.4,'Please. One is plenty.',one(720)],
  ['hollisCut','h',3.4,"It's not a good spoon.",cam(640,360,1,640,360,1.08),{label:'hollisCut'}],
  ['hollisCut','h',3.6,"It's not even my favourite spoon.",cam(640,362,1.14)],
  ['hollisCut',null,2.2,'',cam(640,362,1.18)],
  ['chat','d',2.4,'And Priya? What does Priya do?',one(500),{label:'priya'}],
  ['chat','p',3,"I turn invisible when nobody's looking.",one(xX)],
  ['chat','d',2,'Can I see?',one(500)],
  ['chat','p',1.6,'...No.',one(xX)],
  ['chat','m',2.2,'Look away, Dana.',one(340),{label:'away'}],
  ['gone',null,3.4,'',cam(640,392,1.14,700,420,1.35),{label:'gone'}],
  ['gone','p',2.4,"I'm doing it right now.",one(780,1.5),{offscreen:true,label:'voice'}],
  ['chat','d',2.6,'That is amazing!',one(500),{label:'amazing',perf:{d:'celebrate'},dir:{d:{emotion:'excited'}}}],
  ['chat','p',2.8,'Nobody can prove it. Including me.',one(xX),{label:'prove'}]
];
const act2=[
  ['drill','m',2.8,'Practice rescue. Save the biscuits.',mid(470,1.3),{label:'drill',perf:{m:'point'}}],
  ['drill','l',2.4,'Stand back. Liftoff.',one(760,1.55),{label:'liftoff',perf:{l:'present'}}],
  ['drill',null,3,'',cam(830,360,1.35,840,340,1.45),{label:'reach'}],
  ['drill','l',3,'Got it. By exactly four centimetres.',one(780,1.55),{label:'got',perf:{l:'triumphant'}}],
  ['drill','d',3,'Couldn\'t you just stand on your toes?',one(470)],
  ['drill','l',2,'...Toes are cheating.',one(780,1.55),{dir:{l:{emotion:'nervous'}}}],
  ['lyleCut','l',3.6,"People say four centimetres isn't flying.",cam(640,360,1,640,360,1.08),{label:'lyleCut'}],
  ['lyleCut','l',3.4,'Then name the thing it is.',cam(640,362,1.14)],
  ['lyleCut','l',2.2,"Don't say hovering.",cam(640,362,1.18)],
  ['quiet','d',3,"Has it ever worked? Any of it? Out there?",one(500),{label:'quiet'}],
  ['quiet','m',3.4,'I once saved a man from cold soup.',one(mX,1.75)],
  ['quiet','d',1.8,'Really?',one(500)],
  ['quiet','m',3.2,'He did not want it documented.',cam(366,384,1.7,366,382,1.8)],
  ['quiet','d',3.2,'I spent fifty years pretending I guessed. About doors.',one(500),{label:'guess'}],
  ['quiet','m',2.6,'Down here you can stop guessing.',one(366),{dir:{m:{emotion:'warm'}}}],
  ['clock',null,3.2,'',push,{label:'clock'}],
  ['vault','g',2.8,"I'll just file my report in your vault.",mid(900,1.4),{label:'enter',perf:{g:'present'}}],
  ['vault','d',2.2,"Careful, that door isn't—",one(280),{label:'careful'}],
  ['shut',null,3,'',cam(640,360,1.08,640,356,1),{label:'slam'}],
  ['trapped','g',2.6,'The handle came off.',mid(640,1.4),{label:'handle'}],
  ['trapped','g',3.4,'My nephew is a tree in a play at half five.',one(640)],
  ['trapped','g',3.2,'Also, I am not good in small rooms.',one(640),{dir:{g:{emotion:'nervous'}}}],
  ['shut','m',2.8,"It's a very large room.",one(330,1.45)],
  ['trapped','g',3,"It's getting smaller. Personally.",cam(640,378,1.75,640,372,1.8),{label:'smaller',dir:{g:{emotion:'nervous',gaze:'camera'}}}]
];
const act3=[
  ['shut','l',2.6,'Marjorie. This is it. A rescue.',mid(700,1.4),{label:'rescue',perf:{l:'celebrate'}}],
  ['lockCard',null,4,'',push,{label:'lockCard'}],
  ['shut','m',3.2,'That lock is a microwave timer.',one(366),{label:'timer',perf:{m:'point'}}],
  ['shut','m',2.6,'The city never throws anything away.',one(366)],
  ['shut','h',2.8,'The spare crank is under the camera.',one(880,1.55),{label:'camera'}],
  ['shut','d',3,'If it sees anyone, it locks all weekend.',one(520,1.6)],
  ['shut','m',2.6,'Then nobody gets seen. Priya.',one(366)],
  ['shut','m',2.4,'Everybody close your eyes.',mid(600,1.2),{label:'close'}],
  ['dark',null,2.6,'',cam(640,360,1),{label:'dark'}],
  ['dark','h',2,'Is she doing it?',cam(640,360,1),{offscreen:true}],
  ['dark','l',2.2,"How would we know?",cam(640,360,1),{offscreen:true}],
  ['dark','p',2.6,'Ow. Filing cabinet. Still going.',cam(640,360,1),{offscreen:true,label:'ow'}],
  ['crankUp','p',2.4,'Got it. Did anyone look?',mid(640,1.4),{label:'gotCrank',perf:{p:'triumphant'},dir:{p:{emotion:'triumphant'}}}],
  ['socketS','m',2.6,'Crank goes up top. Lyle.',one(366),{label:'top'}],
  ['socketS','l',2.4,"I'm four centimetres short.",one(700,1.55),{label:'short',dir:{l:{emotion:'nervous'}}}],
  ['socketS',null,2,'',cam(700,370,1.45),{label:'beat'}],
  ['gap',null,2.8,'',cam(640,360,1.05,700,380,1.3),{label:'lift'}],
  ['socketS','l',2,"I'm NOT four centimetres short!",cam(700,340,1.22),{label:'up',dir:{l:{emotion:'triumphant'}}}],
  ['pin',null,3,'',push,{label:'pin'}],
  ['socketS','h',2.6,'It needs a pin. Something small.',one(960,1.55)],
  ['socketS','h',2.6,'...Fine. Spoon.',one(960,1.55),{label:'summon',perf:{h:'present'}}],
  ['socketS','m',2.8,'Lock releases in three. Two. One. NOW.',one(366),{label:'now',perf:{m:'point'}}],
  ['push',null,3,'',cam(640,366,1.1,640,362,1.18),{label:'push'}],
  ['push','l',1.8,"It won't budge!",one(820,1.5),{dir:{l:{emotion:'nervous'}}}],
  ['push','d',2,'Stop pushing.',one(360,1.55),{label:'stop'}],
  ['push','d',3.4,"It's not push. It's not pull.",cam(380,384,1.6,380,378,1.75),{dir:{d:{emotion:'confident'}}}],
  ['closeD','d',2.4,"It's a slide.",CU,{label:'slide'}],
  ['open',null,4.6,'',cam(640,360,1,640,366,1.14),{label:'open'}],
  ['open','g',2.4,'...Who did that?',one(640,1.55)],
  ['open','m',2,'All of us. A bit.',one(366)],
  ['open','g',3.4,'I will have to write down "heroic".',one(640,1.65),{label:'heroic',dir:{g:{emotion:'warm'}}}]
];
const tag=[
  ['form',null,4.4,'',push,{label:'form'}],
  ['after','d',2.4,'Is that good?',one(500),{label:'after'}],
  ['after','m',2.6,"That's funding until spring.",one(340),{dir:{m:{emotion:'warm'}}}],
  ['tea',null,3,'',mid(720,1.35),{label:'tea'}],
  ['tea',null,2.4,'',cam(720,374,1.7),{label:'forkIn',dir:{h:{handTarget:grip('forkH','right',[0,0]),gaze:'forkH'}}}],
  ['forkShot',null,3.4,'',push,{label:'forkShot'}],
  ['closeH','h',2.8,"That is not my spoon.",CU,{label:'notmine'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,62],[act1,62],[act2,76],[act3,77],[tag,23]];

function scenes(at){
  const set=(id,name,backdrop,placements,props=[],o=day)=>({id,name,...o,backdrop,placements,props});
  const insert=(id,name,art,props=[])=>set(id,name,art,[],props);
  const office=(id,name,placements,props=[])=>set(id,name,W.office(),placements,props);
  const kit=()=>[prop('counterTop',W.counter(),150,704,400),prop('oven',W.microwave(),150,540,410)];
  const P_=(a,x,o={})=>put(a,x,700,1.04,{z:500,...o});
  const float=(x,o={})=>put('l',x,678,1.04,{z:500,...o}),under=(x,id='shade')=>prop(id,W.shadow(),x,700,200);
  const board=prop('board',W.clipboard(),-84,-188,830,{ownerId:'g'});
  const mugP=prop('cup',W.mug(),86,-196,830,{ownerId:'m'});
  const vd=(o={})=>prop('vaultdoor',W.vaultDoor(),640,600,300,o);
  const hall=(id,name,placements,props=[])=>set(id,name,W.corridor(),placements,props,dusk);
  return [
    insert('door','The door',W.door()),
    office('kitchen','Break corner',[P_('m',360),P_('d',640,{path:[{at:at.hello,x:760,y:700},{at:at.hello+1.6,x:640,y:700}]})],[...kit(),mugP]),
    insert('nuke','Microwave',W.microwaveFace(),[
      prop('t3',W.digits('0:01'),920,180,20,{end:at.ding+.9}),prop('t0',W.digits('END'),920,180,20,{start:at.ding+.9}),
      prop('dingBurst',W.burst('DING'),430,230,40,{start:at.ding+.9,scale:.9})]),
    office('lyle','Lyle',[P_('m',mX),P_('d',dX),float(760)],[under(760)]),
    insert('gap','Four centimetres',W.gap()),
    office('audit','The auditor',[P_('m',340),P_('d',570),P_('g',gX,{path:[{at:at.graves,x:1080,y:700},{at:at.graves+1.4,x:gX,y:700}]})],[board]),
    insert('notice','Notice of closure',W.card([['NOTICE OF REVIEW',40,'#a3241d'],['Office of Minor Abilities',34],['One (1) documented act of heroism',34],['by 5:00 p.m. today, or this room',34],['becomes STORAGE FOR PARKING.',42,'#a3241d']])),
    insert('title','Title card',W.title('Episode one: Four centimetres')),
    office('team','The team',[P_('m',250),P_('d',430),float(610),P_('h',820),P_('p',1010)],[under(610)]),
    office('spoonShot','The spoon',[P_('d',500),P_('h',720)],[prop('spoonH',W.spoon(),86,-214,830,{ownerId:'h',start:at.spoon+.5}),
      prop('glint',W.burst('TING!','#1f8a8a'),900,240,840,{start:at.spoon+.5,end:at.spoon+1.8,scale:.6})]),
    {id:'hollisCut',name:'Hollis, to camera',...day,backdrop:W.confessional('#4b2450','#63306a'),placements:[put('h',640,850,1.5,{z:500})],props:[prop('spoonC',W.spoon(),86,-214,830,{ownerId:'h',scale:.9})]},
    office('chat','Priya',[P_('m',340),P_('d',500),P_('p',xX)],[prop('seat',W.chair(),940,704,300)]),
    office('gone','Nobody looking',[P_('m',300,{flip:true}),P_('d',480,{flip:true})],[prop('seat',W.chair(),780,704,300),
      prop('floater',W.mug(),780,450,520,{path:[{at:at.gone,x:780,y:480},{at:at.gone+1.6,x:780,y:420},{at:at.voice+1.2,x:800,y:440}]}),
      prop('warmth',W.steam(),780,420,530,{path:[{at:at.gone,x:780,y:450},{at:at.gone+1.6,x:780,y:390},{at:at.voice+1.2,x:800,y:410}]})]),
    set('drill','Biscuit rescue',W.office({board:false}),[P_('m',250),P_('d',470),float(760,{path:[{at:at.liftoff,x:760,y:700},{at:at.liftoff+1.4,x:760,y:678}]})],[
      under(760),prop('ledge',W.shelf(),930,268,250),prop('biscuits',W.tin(),920,236,260,{end:at.got}),
      prop('biscuitsL',W.tin(),86,-196,830,{ownerId:'l',start:at.got})]),
    {id:'lyleCut',name:'Lyle, to camera',...day,backdrop:W.confessional(),placements:[put('l',640,840,1.5,{z:500})],props:[]},
    office('quiet','A quiet word',[P_('m',mX),P_('d',500)],[...[],mugP]),
    insert('clock','Twenty to five',W.card([['4 : 40',150,'#a3241d'],['twenty minutes left',40]],{w:620,h:360})),
    hall('vault','The vault, open',[P_('d',280),P_('g',900,{path:[{at:at.enter,x:1000,y:700},{at:at.careful,x:900,y:700},{at:at.slam,x:700,y:700}]})],[
      prop('vaultdoor',W.vaultDoor(),290,600,300),board]),
    hall('shut','The vault, shut',[P_('m',300),P_('d',500),float(700),P_('h',900)],[under(700),
      vd({path:[{at:at.slam,x:330,y:600},{at:at.slam+.5,x:640,y:600}]})]),
    set('trapped','Inside the vault',W.inside(),[P_('g',640)],[prop('knob',W.handle(),86,-214,830,{ownerId:'g'})],night),
    insert('lockCard','The lock',W.card([['CITY RECORDS VAULT',34,'#2f5fa0'],['Emergency release:',34],['1. Fit spare crank (top socket)',34],['2. Insert pin',34],['3. Turn when timer ends. Exactly.',34,'#a3241d'],['Timer salvaged 1974 (microwave)',28,'#7b8790']])),
    set('dark','Eyes closed',W.eyesShut(),[],[],night),
    hall('crankUp','Priya returns',[P_('p',640)],[prop('crankP',W.crank(),86,-214,830,{ownerId:'p'})]),
    hall('socketS','The top socket',[P_('m',300),float(700,{path:[{at:at.top,x:700,y:700},{at:at.lift+.2,x:700,y:700},{at:at.up,x:700,y:678}]}),P_('h',960)],[
      vd(),under(700),prop('hole',W.socket(),770,162,340),
      prop('crankL',W.crank(),86,-214,830,{ownerId:'l',end:at.up+1}),prop('crankIn',W.crank(),770,150,350,{start:at.up+1}),
      prop('spoonS',W.spoon(),86,-214,830,{ownerId:'h',start:at.summon+1,end:at.now+1}),prop('spoonIn',W.spoon(),800,160,360,{start:at.now+1,rotation:70}),
      prop('ting',W.burst('TING!','#1f8a8a'),1040,200,840,{start:at.summon+1,end:at.summon+2.2,scale:.6})]),
    insert('pin','The pin hole',W.card([['CRANK ASSEMBLY',34,'#2f5fa0'],['PIN MISSING',64,'#a3241d'],['substitute nothing',34],['(city property)',28,'#7b8790']],{w:680,h:380})),
    hall('push','Everybody push',[P_('d',360),float(820),P_('h',960,{z:501}),P_('m',180)],[vd(),under(820),prop('crankIn2',W.crank(),770,150,350),prop('spoonIn2',W.spoon(),800,160,360,{rotation:70})]),
    set('closeD','Dana',W.corridor(),[put('d',640,1130,2.4,{z:500})],[],dusk),
    hall('open','The vault slides',[P_('m',300),P_('g',640,{z:250}),float(980),P_('d',460,{z:502})],[under(980),
      vd({path:[{at:at.open+.6,x:640,y:600},{at:at.open+3,x:990,y:600}]}),
      prop('slideBurst',W.burst('SLIDE!'),640,170,840,{start:at.open+.8,end:at.open+3.2}),
      prop('knob2',W.handle(),86,-214,830,{ownerId:'g'})]),
    insert('form','The report',W.card([['ACT OF HEROISM: FORM 1-A',34,'#2f5fa0'],['Persons rescued:  1 (me)',40],['Heroes:  5, partially',40],['Flight altitude:  4 cm',40],['Description:  HEROIC',52,'#a3241d']])),
    set('after','Funded',W.office({days:'0'}),[P_('m',340),P_('d',500)],[mugP]),
    set('tea','Tea',W.office({days:'0'}),[P_('h',720)],[prop('counterT',W.counter(),560,704,400),prop('cupT',W.mug(),560,540,410),prop('cupSteam',W.steam(),560,510,420),prop('forkH',W.fork(),86,-214,830,{ownerId:'h',start:at.forkIn+.6}),
      prop('ting2',W.burst('TING?','#4b2450'),930,220,840,{start:at.forkIn+.6,end:at.forkIn+2,scale:.6})]),
    insert('forkShot','A fork',W.card([],{w:420,h:420}),[prop('bigFork',W.fork(),612,300,30,{scale:3.6})]),
    set('closeH','Hollis',W.office({days:'0'}),[put('h',640,1130,2.4,{z:500})],[]),
    set('black','Cut to black',black(),[],[],night)
  ];
}
const on=(id,o=[0,0])=>({handTarget:grip(id,'right',o)});
const clip={handTarget:grip('board','left',[0,0])};
const cup={handTarget:grip('cup','right',[0,10])};
const looks={
  kitchen:{m:{gaze:'d',...cup},d:{gaze:'m'}},
  lyle:{m:{gaze:'l'},d:{gaze:'l',emotion:'suspicious'},l:{gaze:'d'}},
  audit:{m:{gaze:'g'},d:{gaze:'g'},g:{gaze:'m',...clip}},
  team:{m:{gaze:'l'},d:{gaze:'h'},l:{gaze:'m'},h:{gaze:'m'},p:{gaze:'m'}},
  spoonShot:{d:{gaze:'h'},h:{gaze:'d',...on('spoonH')}},
  hollisCut:{h:{gaze:'camera',...on('spoonC')}},
  chat:{m:{gaze:'d'},d:{gaze:'p'},p:{gaze:'d'}},
  gone:{m:{gaze:'none'},d:{gaze:'none'}},
  drill:{m:{gaze:'l'},d:{gaze:'l',emotion:'neutral'},l:{gaze:'d'}},
  lyleCut:{l:{gaze:'camera',emotion:'impatient'}},
  quiet:{m:{gaze:'d',...cup},d:{gaze:'m'}},
  vault:{d:{gaze:'g'},g:{gaze:'none',emotion:'neutral',...clip}},
  shut:{m:{gaze:'d'},d:{gaze:'m'},l:{gaze:'m'},h:{gaze:'m'}},
  trapped:{g:{gaze:'camera',...on('knob')}},
  crankUp:{p:{gaze:'camera',...on('crankP')}},
  socketS:{m:{gaze:'l'},l:{gaze:'m'},h:{gaze:'m'}},
  push:{m:{gaze:'d'},d:{gaze:'l',emotion:'nervous'},l:{gaze:'d'},h:{gaze:'d'}},
  closeD:{d:{gaze:'camera',emotion:'triumphant'}},
  open:{m:{gaze:'g',emotion:'warm'},d:{gaze:'g',emotion:'warm'},l:{gaze:'g'},g:{gaze:'m',emotion:'neutral',...on('knob2')}},
  after:{m:{gaze:'d',...cup},d:{gaze:'m',emotion:'warm'}},
  tea:{h:{gaze:'cupT'}},
  closeH:{h:{gaze:'camera',emotion:'suspicious'}}
};
const stance={push:{l:'argue',h:'argue'}};

const make=()=>show.build({
  number:1,name:'Four Centimetres',brief:'An office of very minor superpowers has until five to do one heroic thing.',acts,scenes,looks,stance,
  overlays:at=>[
    {type:'lower-third',start:at.sign+.3,duration:2.6,title:'City Hall, Sub-basement B',detail:'Monday. Barely.'},
    {type:'lower-third',start:at.hollisCut+.3,duration:3,title:'Power: one teaspoon',detail:'Range: unknown. Unhelpful.'},
    {type:'lower-third',start:at.lyleCut+.3,duration:3,title:'Altitude: 4 cm',detail:'Personal best: 4 cm'}
  ],
  sound(at,{q,bed}){
    bed('amb_office',0,at.title,.7);
    bed('music_mystery_pizzicato',0,at.count,.85,'music',{fadeOut:.3});
    q('microwave_ding',at.ding+.9,{gain:.45});
    bed('music_comedy_punctuation',at.ifly,at.ifly+1.2,.6,'music');q('whoosh_slow',at.gap,{gain:.35});
    bed('music_mystery_pizzicato',at.gap+1,at.graves,.6,'music',{fadeOut:.2});
    q('door_close',at.graves,{gain:.4});bed('music_suspense_pulse',at.graves,at.deadline,.5,'music',{fadeOut:.2});q('paper_rustle',at.notice,{gain:.4});q('music_suspense_stab',at.deadline+1,{kind:'music',gain:.35});
    q('music_fanfare_short',at.title+.1,{kind:'music',gain:.75});
    bed('amb_office',at.title,at.enter,.7);
    bed('music_news_bed',at.team,at.spoon,.7,'music',{fadeOut:.2});q('glass_clink',at.spoon+.5,{gain:.45});
    bed('music_mystery_pizzicato',at.spoon+1,at.away,.8,'music',{fadeOut:.3});
    q('commercial_sparkle',at.gone+.4,{gain:.4});bed('music_warm_pad',at.gone,at.amazing,.55,'music');
    bed('music_mystery_pizzicato',at.amazing,at.drill,.7,'music',{fadeOut:.2});
    bed('music_news_bed',at.drill,at.got,.65,'music',{fadeOut:.1});q('riser_short',at.liftoff,{gain:.3});q('commercial_pop',at.got,{gain:.45});
    bed('music_mystery_pizzicato',at.got+1,at.quiet,.7,'music',{fadeOut:.3});
    bed('music_warm_pad',at.quiet,at.clock,.7,'music',{fadeOut:.2});q('gameshow_timer',at.clock+.3,{gain:.4});q('gameshow_timer',at.clock+1.5,{gain:.4});
    bed('amb_studio_room',at.enter,at.after,.75);
    bed('music_suspense_pulse',at.clock,at.slam,.45,'music',{fadeOut:.1});q('door_slam',at.slam+.4,{gain:.45});q('impact_metal_clang',at.handle,{gain:.3});
    bed('music_suspense_pulse',at.handle+1,at.smaller,.45,'music',{fadeOut:.2});
    bed('music_news_bed',at.rescue,at.close,.6,'music',{fadeOut:.2});q('paper_rustle',at.lockCard,{gain:.4});
    bed('music_suspense_pulse',at.dark,at.gotCrank,.4,'music',{fadeOut:.1});for(let i=0;i<3;i++)q('footstep_tile',at.dark+.4+i*.7,{gain:.35});q('impact_thud',at.ow,{gain:.35});
    q('gameshow_correct',at.gotCrank,{gain:.35});
    bed('music_suspense_pulse',at.gotCrank+1,at.lift,.5,'music',{fadeOut:.2});bed('music_romantic_swell',at.lift,at.pin,.7,'music',{fadeOut:.3});q('impact_metal_clang',at.up+1,{gain:.3});
    bed('music_suspense_pulse',at.pin,at.now,.45,'music',{fadeOut:.1});q('glass_clink',at.summon+1,{gain:.45});q('gameshow_wheel_tick',at.now,{gain:.4});q('impact_metal_clang',at.now+1,{gain:.3});
    q('hull_groan',at.push,{gain:.3,duration:2.4});bed('music_suspense_pulse',at.push,at.stop,.45,'music',{fadeOut:.1});
    q('reverse_swell',at.slide,{gain:.3});q('whoosh_slow',at.open+.6,{gain:.45});q('music_fanfare_short',at.open+1,{kind:'music',gain:.8});q('crowd_cheer',at.open+2.4,{gain:.25,duration:2});
    bed('music_warm_pad',at.open+3,at.tea,.7,'music',{fadeOut:.2});
    bed('amb_office',at.after,at.black,.7);q('paper_rustle',at.form,{gain:.4});q('pouring_water',at.tea,{gain:.35,duration:2.4});
    q('glass_clink',at.forkIn+.6,{gain:.45});q('music_suspense_stab',at.forkShot,{kind:'music',gain:.35});q('music_comedy_punctuation',at.notmine+2.2,{kind:'music',gain:.6});
  }
});
export default make;
