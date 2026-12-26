// UNDER THE HEDGE, episode one: "Nine Forty". A hedgehog who is never late is late,
// and a wildlife presenter who never interferes picks up a saw.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,dusk,night,day,grip} from '../kit.mjs';

const wide=cam(640,360,1,640,364,1.06),hC=cam(520,384,1.75),bC=cam(300,384,1.75),sC=cam(840,384,1.75),qC=cam(1040,384,1.7),
  hb=cam(420,384,1.55),hs=cam(680,384,1.5),hq=cam(770,384,1.3),CU=cam(640,330,1.25,640,326,1.36),
  push=cam(640,360,1,640,356,1.18),insert=cam(640,360,1,640,350,1.12);
const cold=[
  ['dark',null,2.6,'',cam(640,360,1.1,560,372,1.3),{label:'dark'}],
  ['stake','h',3.2,'Quiet now. Very, very quiet.',hC,{label:'hello'}],
  ['stake','h',4,'Somewhere out there is one of the shyest animals in the garden.',wide,{perf:{h:'present'}}],
  ['stake','b',2,'Is it you? Are you the shy one?',bC],
  ['stake','h',1.6,'Bex. Rolling?',hb],
  ['stake','b',2.2,'Since Tuesday.',bC],
  ['stake','s',2.8,'I have a rustle. Two metres. Low down.',sC,{label:'rustle'}],
  ['stake','h',3.4,"And there. Do you see him? Don't breathe.",hC,{perf:{h:'point'}}],
  ['boot',null,3,'',push,{label:'boot'}],
  ['boot','h',4,'Note the bristles. Note the total stillness.',cam(640,356,1.18,640,352,1.3),{offscreen:true}],
  ['boot','s',2.4,"That's a boot brush.",cam(640,352,1.3),{offscreen:true,label:'brushline'}],
  ['boot','h',2.8,"It's a boot brush at rest.",cam(640,352,1.3),{offscreen:true}],
  ['lit',null,2,'',wide,{label:'flood'}],
  ['lit','q',2.8,"Yoo-hoo! I've done soup!",qC,{label:'soup'}],
  ['lit','h',3,'...And everything within a mile has left.',hC],
  ['lit','q',2.4,'Leek and potato. Was that wrong?',qC],
  ['title',null,4.2,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['morn','h',3.6,"Morning. This is Mrs. Quill's back garden.",wide,{label:'morn',perf:{h:'present'}}],
  ['morn','h',4,'Eight metres by twelve. To its residents, a continent.',hC],
  ['snail',null,2.6,'',push,{label:'snail'}],
  ['snail','h',3.6,'The garden snail has thousands of teeth.',insert,{offscreen:true}],
  ['snail','h',3.2,'All on its tongue. It files its lettuce.',insert,{offscreen:true}],
  ['lice',null,2,'',push,{label:'lice'}],
  ['lice','h',3.8,'Under this pot: woodlice. Not insects at all.',insert,{offscreen:true}],
  ['lice','h',3.4,'Crustaceans. Cousins of the crab.',insert,{offscreen:true}],
  ['lice','s',2.6,'Do they know?',insert,{offscreen:true}],
  ['lice','h',2.6,"They don't keep in touch.",insert,{offscreen:true}],
  ['bexCut','b',3.6,'Nine years in wildlife.',cam(640,360,1,640,360,1.06),{label:'bexCut'}],
  ['bexCut','b',3.8,"I've filmed a lot of the backs of things.",cam(640,362,1.12)],
  ['bexCut',null,1.8,'',cam(640,362,1.15)],
  ['chat','q',3.6,"You'll want Alderman. My hedgehog.",qC,{label:'alder'}],
  ['chat','h',3.2,'Mrs. Quill, a wild animal is nobody’s hedgehog.',hC],
  ['chat','q',3.8,'He comes at nine forty. Every night. Three years.',qC],
  ['chat','h',2,'...My hedgehog.',hC,{label:'mine',dir:{h:{gaze:'camera'}}}],
  ['chat','q',2.6,'I put him out a nice saucer of milk.',hq],
  ['chat','h',1.8,'Not milk!',hC,{label:'nomilk',perf:{h:'argue'}}],
  ['chat','h',3.8,"Hedgehogs can't digest it. It gives them a bad stomach.",hq],
  ['chat','q',3,'Oh. So that was what that was.',qC],
  ['pour',null,2.6,'',push,{label:'pour'}],
  ['pour','h',3,'Water. Always water.',insert,{offscreen:true}],
  ['chat','q',2.6,"He'll think I've fallen on hard times.",qC]
];
const act2=[
  ['rules','h',3.6,'Nine thirty. Rules. No light. No noise. No soup.',hb,{label:'rules',perf:{h:'present'}}],
  ['rules','s',2,'Understood.',sC],
  ['crisps',null,2.6,'',cam(840,384,1.7,840,384,1.8),{label:'crinkle'}],
  ['crisps','s',2.2,"It's a quiet sandwich.",sC],
  ['crisps','h',2,'It is not.',hs],
  ['frog',null,2.4,'',push,{label:'frog'}],
  ['frog','h',3.8,'A frog. He drinks through his skin.',insert,{offscreen:true}],
  ['frog','s',2.6,'Could I eat through mine?',insert,{offscreen:true}],
  ['frog','h',1.8,'No.',insert,{offscreen:true}],
  ['robin',null,2.4,'',push,{label:'robin'}],
  ['robin','h',4,'A robin, singing by the porch lamp. At night.',insert,{offscreen:true}],
  ['robin','h',3.6,'Street lights can keep them at it for hours.',insert,{offscreen:true}],
  ['watch',null,2.6,'',insert,{label:'late'}],
  ['wait','q',3,"Nine fifty-eight. He's never late.",qC,{label:'never'}],
  ['wait','h',3,'Nature does not wear a watch.',hC],
  ['wait','q',2.6,"He's not been late in three years.",hq],
  ['wait','h',3.6,'A hedgehog can walk two kilometres in a night.',hC,{label:'walk'}],
  ['wait','h',3.2,'He has a great many appointments.',hC],
  ['wait','q',3.2,'He comes from next door. Under the fence.',qC],
  ['wait','s',2.4,'What fence?',sC],
  ['wait','q',3.2,'The new one. I had it put up on Monday.',qC,{label:'monday'}],
  ['wait',null,3,'',wide,{label:'beat'}],
  ['fence',null,3.4,'',cam(640,360,1,640,372,1.12),{label:'fence'}],
  ['fence','h',3.6,'No gap. Not one. Lovely workmanship.',cam(640,372,1.12),{offscreen:true}],
  ['hogSide',null,3.2,'',push,{label:'other'}],
  ['fenceTalk','q',3,"I've shut him out, haven't I?",qC],
  ['fenceTalk',null,2,'',hq]
];
const act3=[
  ['fenceTalk','b',3.2,"Say something nice, Hollis. You're the voice.",bC,{label:'nice'}],
  ['fenceTalk','h',3.4,'We observe. We never interfere.',hC],
  ['fenceTalk','h',3,"That's the first rule of the programme.",hC],
  ['fenceTalk','q',2.8,"Well, it's my fence. And I've got a saw.",qC,{label:'saw'}],
  ['fenceTalk','h',2.6,'I cannot watch you do that.',hq],
  ['fenceTalk','q',2.4,"Don't, then, dear.",qC],
  ['sawing',null,3,'',cam(640,420,1.2),{label:'sawing'}],
  ['sawing','q',3.2,"I can't get down there. It's my knees.",cam(640,420,1.2),{offscreen:true}],
  ['hollisCU','h',3,'...Give me the saw.',CU,{label:'give'}],
  ['cut',null,3.6,'',cam(640,400,1.15,640,460,1.4),{label:'cut'}],
  ['cut','h',3.8,'Thirteen centimetres square. A hedgehog highway.',cam(640,460,1.4),{offscreen:true}],
  ['hollisCU','h',3.2,'You did not see me do that.',CU],
  ['bexCU','b',2.6,'I got it from three angles.',CU],
  ['hush','h',3.2,'Now. This time, nobody talks.',hb,{label:'hush'}],
  ['hush','q',2.4,'Not even you?',qC],
  ['hush','h',2.4,'...Not even me.',hC,{label:'noteven'}],
  ['hush',null,3.4,'',wide,{label:'silence'}],
  ['gapWait',null,4,'',cam(640,400,1.15,640,460,1.4),{label:'gapwait'}],
  ['arrive',null,5,'',cam(640,420,1.15,590,475,1.45),{label:'arrive'}],
  ['hogCU',null,3.6,'',cam(640,360,1,610,372,1.25),{label:'hogcu'}],
  ['watchers','q',2.6,"There's my boy.",qC,{label:'boy'}],
  ['watchers','h',2.6,"There's OUR boy.",hC,{dir:{h:{gaze:'camera'}}}],
  ['anoint',null,4,'',cam(640,360,1,600,372,1.2),{label:'anoint'}],
  ['anoint','h',4,"He's chewing my hat. Now he's foaming.",cam(600,372,1.2),{offscreen:true}],
  ['anoint','h',4,"He'll spread that foam over his own spines.",cam(600,372,1.2),{offscreen:true}],
  ['anoint','h',3.4,'Science does not know why.',cam(600,372,1.2),{offscreen:true}],
  ['watchers','s',2.4,"It's a very strong hat.",sC,{label:'strong'}],
  ['watchers','b',2.6,'Best thing that hat has ever done.',bC]
];
const tag=[
  ['late',null,3.2,'',cam(640,360,1,640,364,1.08),{label:'late2'}],
  ['late','h',3.2,'And so the garden sleeps.',cam(640,364,1.08),{offscreen:true}],
  ['fox',null,6,'',cam(640,360,1.04,560,372,1.14),{label:'fox'}],
  ['fox','s',2.8,"Hollis. Something's got your hat.",cam(560,372,1.14),{offscreen:true,label:'gothat'}],
  ['foxCU',null,4,'',cam(640,360,1,610,360,1.2),{label:'foxcu'}],
  ['foxCU','h',2.8,'...Bex. Rolling?',cam(610,360,1.2),{offscreen:true}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,55],[act1,72],[act2,76],[act3,72],[tag,25]];

function scenes(at){
  const H=put('h',520,696,1.04,{z:502}),B=put('b',300,704,1.04,{z:501}),S=put('s',840,700,1.02,{z:500}),Q=put('q',1040,694,1,{z:499});
  const cameraProp=prop('cam',W.camera(),74,-222,830,{ownerId:'b',scale:.95});
  const boomProp=prop('boom',W.boom(-1),-84,-190,495,{ownerId:'s'});
  const crew=(id,name,art,extra=[],props=[],o={})=>({id,name,...(o.light??dusk),backdrop:art,placements:[H,B,S,...extra],props:[cameraProp,boomProp,...props]});
  const insert=(id,name,art,props=[],light=day)=>({id,name,...light,backdrop:art,placements:[],props});
  const frame=prop('finder',W.finder(),640,360,900);
  const one=(id,who,art,props=[])=>({id,name:'Close on '+who,...dusk,backdrop:art,placements:[put(who,640,1130,2.4,{z:500})],props});
  const hatDown=()=>[prop('stump',W.stump(),668,566,200),prop('hat',W.hat(),668,520,210,{scale:.85})];
  return [
    insert('dark','The garden at night',W.garden({night:true}),[],night),
    crew('stake','The stake-out',W.garden({night:true}),[],[...hatDown()]),
    insert('boot','The subject',W.under({night:true}),[prop('brush',W.brush(),600,520,400,{scale:3}),frame],night),
    crew('lit','Soup',W.garden({night:true,door:true}),[Q],[prop('flood',W.floodlight(),640,704,100),prop('soupQ',W.soup(),84,-190,830,{ownerId:'q'}),...hatDown()]),
    insert('title','Title card',W.title('Episode one: Nine forty')),
    crew('morn','Morning',W.garden(),[],[...hatDown()],{light:day}),
    insert('snail','A snail',W.under(),[prop('snail',W.snail(),760,540,400,{scale:2.6,path:[{at:at.snail,x:780,y:540},{at:at.lice,x:600,y:540}]}),frame]),
    insert('lice','Under a pot',W.under({stone:false}),[
      prop('louseA',W.woodlouse(),470,530,402,{scale:2.4,path:[{at:at.lice,x:520,y:530},{at:at.bexCut,x:400,y:530}]}),
      prop('louseB',W.woodlouse(),800,480,401,{scale:1.8,path:[{at:at.lice,x:780,y:480},{at:at.bexCut,x:900,y:470}]}),
      prop('louseC',W.woodlouse(),980,545,403,{scale:1.4,flip:true}),prop('pot',W.pot(),270,525,395,{scale:1.9}),frame]),
    {id:'bexCut',name:'Bex, to camera',...day,backdrop:W.barrow(),placements:[put('b',560,850,1.5,{z:500})],props:[prop('cam',W.camera(),74,-222,830,{ownerId:'b'})]},
    crew('chat','Alderman',W.garden({door:true}),[Q],[prop('milk',W.bottle(),84,-195,830,{ownerId:'q',end:at.pour}),...hatDown()],{light:day}),
    insert('pour','Water',W.under({stone:false}),[
      prop('saucer',W.saucer(),600,520,400,{scale:4}),
      prop('jug',W.jug(),760,270,500,{scale:2.4,rotation:-48}),
      prop('stream',W.stream(),678,300,450,{scale:1.25})]),
    crew('rules','Rules',W.garden({night:true}),[],[prop('board',W.clipboard(),84,-190,830,{ownerId:'h'}),...hatDown()]),
    crew('crisps','A quiet sandwich',W.garden({night:true}),[],[prop('packet',W.packet(),84,-190,830,{ownerId:'s'}),...hatDown()]),
    insert('frog','A frog',W.under({night:true}),[prop('frog',W.frog(),620,525,400,{scale:2.6}),frame],night),
    insert('robin','A robin',W.under({night:true,stone:false}),[
      prop('lampGlow',W.floodlight(),640,704,200),prop('post',W.post(),650,590,390,{scale:1}),
      prop('robin',W.robin(),640,440,400,{scale:2.4}),frame],night),
    insert('watch','Nine fifty-eight',W.card([['FIELD LOG',34,'#4f7f30'],['9:40 p.m.  Hedgehog expected.',40],['9:45 p.m.  Snail.',40],['9:52 p.m.  Same snail.',40],['9:58 p.m.  NO HEDGEHOG.',46,'#a9472c']]),[],dusk),
    crew('wait','Still waiting',W.garden({night:true}),[Q],[...hatDown()]),
    insert('fence','The new fence',W.fence(),[],night),
    insert('hogSide','The other side',W.under({night:true}),[prop('hog',W.hedgehog(),640,525,400,{scale:2.4}),prop('label',W.finder('NEXT'),640,360,900)],night),
    crew('fenceTalk','At the fence',W.fence(),[Q],[prop('saw',W.saw(),84,-185,830,{ownerId:'q',start:at.saw})],{light:night}),
    insert('sawing','The saw',W.fence(),[prop('sawBig',W.saw(),600,500,400,{scale:2,path:[{at:at.sawing,x:590,y:500},{at:at.sawing+.7,x:650,y:510},{at:at.sawing+1.4,x:590,y:520},{at:at.sawing+2.1,x:650,y:530},{at:at.sawing+2.8,x:600,y:535}]})],night),
    one('hollisCU','h',W.fence()),
    insert('cut','The highway',W.fence({gap:true}),[prop('sawDown',W.saw(),820,600,400,{scale:1.4,rotation:8})],night),
    one('bexCU','b',W.fence({gap:true}),[prop('cam',W.camera(),74,-222,830,{ownerId:'b'})]),
    crew('hush','Nobody talks',W.garden({night:true}),[Q],[...hatDown()]),
    insert('gapWait','The gap',W.fence({gap:true}),[],night),
    insert('arrive','He arrives',W.fence({gap:true}),[prop('hog',W.hedgehog(),640,590,400,{scale:1,path:[{at:at.arrive+.6,x:640,y:590},{at:at.arrive+4.6,x:520,y:650}]})],night),
    insert('hogCU','Alderman',W.under({night:true}),[prop('hog',W.hedgehog(),640,525,400,{scale:2.8}),prop('water',W.saucer(),330,535,420,{scale:2.2}),frame],night),
    crew('watchers','The crew',W.garden({night:true}),[Q],[...hatDown()]),
    insert('anoint','The hat',W.under({night:true,stone:false}),[
      prop('hat',W.hat(),400,520,410,{scale:2.6}),prop('hog',W.hedgehog(),720,525,400,{scale:2.2}),
      ...[[540,470,1],[575,500,2],[600,450,3],[690,370,4],[760,350,5],[830,380,6]].map(([x,y,i])=>prop('foam'+i,W.foam(),x,y,500+i,{start:at.anoint+1+i*1.3})),frame],night),
    insert('late','The garden sleeps',W.garden({night:true}),[prop('hat',W.hat(),640,520,400,{scale:1.2}),prop('zzz',W.zzz(),180,200,500)],night),
    insert('fox','A visitor',W.garden({night:true}),[
      prop('fox',W.fox(),1200,540,450,{scale:1.1,path:[{at:at.fox,x:1210,y:540},{at:at.fox+3,x:800,y:540},{at:at.fox+4.4,x:800,y:540},{at:at.foxcu,x:420,y:540}]}),
      prop('hat',W.hat(),640,540,460,{scale:1.1,path:[{at:at.fox+3.6,x:640,y:540},{at:at.fox+4.4,x:694,y:486},{at:at.foxcu,x:314,y:486}]})],night),
    insert('foxCU','The thief',W.under({night:true,stone:false}),[
      prop('fox',W.fox(),660,540,400,{scale:2.2}),prop('hat',W.hat(),455,450,410,{scale:1.6,rotation:-14}),frame],night),
    insert('black','Cut to black',black(),[],night)
  ];
}
const cm={handTarget:grip('cam','right',[0,0])},bm={handTarget:grip('boom','left',[0,0])};
const crewLooks=(h={},b={},s={},extra={})=>({h:{gaze:'camera',...h},b:{gaze:'h',...cm,...b},s:{gaze:'h',...bm,...s},...extra});
const looks={
  stake:crewLooks(),
  lit:crewLooks({gaze:'q',emotion:'deadpan'},{gaze:'q'},{gaze:'q'},{q:{gaze:'h',emotion:'warm',handTarget:grip('soupQ','right',[0,0])}}),
  morn:crewLooks(),
  bexCut:{b:{gaze:'camera',...cm}},
  chat:crewLooks({gaze:'q'},{gaze:'q'},{gaze:'q'},{q:{gaze:'h',handTarget:grip('milk','right',[0,0])}}),
  rules:crewLooks({gaze:'s',emotion:'impatient',handTarget:grip('board','right',[0,0])}),
  crisps:crewLooks({gaze:'s',emotion:'suspicious'},{gaze:'s'},{gaze:'h',emotion:'shy',handTarget:grip('packet','right',[0,0])}),
  wait:crewLooks({gaze:'q'},{gaze:'q'},{gaze:'q'},{q:{gaze:'h',emotion:'nervous'}}),
  fenceTalk:crewLooks({gaze:'q',emotion:'nervous'},{gaze:'h'},{gaze:'q'},{q:{gaze:'h',emotion:'nervous'}}),
  hollisCU:{h:{gaze:'camera',emotion:'nervous'}},
  bexCU:{b:{gaze:'camera',emotion:'deadpan',...cm}},
  hush:crewLooks({gaze:'q',emotion:'shy'},{gaze:'h'},{gaze:'h'},{q:{gaze:'h'}}),
  watchers:crewLooks({gaze:'q',emotion:'warm'},{gaze:'h'},{gaze:'h'},{q:{gaze:'camera',emotion:'warm'}})
};

const make=()=>show.build({
  number:1,name:'Nine Forty',brief:'A hedgehog who is never late is late.',acts,scenes,looks,
  overlays:at=>[
    {type:'lower-third',start:at.dark+.3,duration:2.3,title:'Under the Hedge',detail:'Night three'},
    {type:'lower-third',start:at.morn+.4,duration:3,title:'Hollis, presenter',detail:'Whispers professionally'},
    {type:'lower-third',start:at.bexCut+.3,duration:3,title:'Bex, camera',detail:'Hours of snail: 4'},
    {type:'lower-third',start:at.late2+.3,duration:2.6,title:'11:52 p.m.',detail:'Hat: unattended'}
  ],
  sound(at,{q,bed}){
    bed('wind_breeze',0,at.title,.6);bed('music_mystery_pizzicato',at.hello,at.rustle,.6,'music',{fadeOut:.2});
    q('paper_rustle',at.rustle,{gain:.35});bed('music_suspense_pulse',at.rustle,at.brushline,.5,'music',{fadeOut:.05});
    q('light_switch',at.flood,{gain:.6});q('music_sad_trombone',at.soup+2.4,{kind:'music',gain:.35});
    q('music_jazz_sting',at.title+.2,{kind:'music',gain:.7});bed('amb_outdoor_park',at.title,at.rules,.8);
    bed('music_warm_pad',at.title+3,at.bexCut,.6,'music',{fadeOut:.3});
    bed('music_mystery_pizzicato',at.alder,at.nomilk,.7,'music',{fadeOut:.05});q('water_splash',at.pour+.4,{gain:.2,duration:1});
    q('pouring_water',at.pour,{gain:.5});bed('music_mystery_pizzicato',at.pour,at.rules,.6,'music',{fadeOut:.3});
    bed('wind_breeze',at.rules,at.late2,.6);bed('music_mystery_pizzicato',at.rules,at.crinkle,.6,'music',{fadeOut:.05});
    q('paper_rustle',at.crinkle+.2,{gain:.6});q('paper_tear',at.crinkle+1.4,{gain:.35});
    bed('music_warm_pad',at.frog,at.late,.6,'music',{fadeOut:.2});
    bed('music_suspense_pulse',at.late,at.beat,.45,'music',{fadeOut:.05});q('music_suspense_stab',at.fence+.6,{kind:'music',gain:.4});
    bed('music_warm_pad',at.other,at.nice,.6,'music',{fadeOut:.3});bed('music_suspense_pulse',at.nice,at.give,.4,'music',{fadeOut:.2});
    q('riser_short',at.give+1,{gain:.3});for(let i=0;i<4;i++)q('whoosh_fast',at.sawing+i*.7,{gain:.3});
    for(let i=0;i<3;i++)q('whoosh_fast',at.cut+i*.6,{gain:.3});q('carton_thump',at.cut+2,{gain:.45});
    bed('music_news_bed',at.cut+2.2,at.hush,.45,'music',{fadeOut:.2});
    q('footstep_grass',at.arrive+.8,{gain:.35});q('footstep_grass',at.arrive+2,{gain:.35});
    bed('music_warm_pad',at.arrive,at.anoint,.75,'music',{fadeOut:.3});bed('music_mystery_pizzicato',at.anoint,at.strong,.6,'music',{fadeOut:.1});
    q('commercial_pop',at.anoint+2.3,{gain:.35});q('commercial_pop',at.anoint+4.9,{gain:.35});
    bed('music_warm_pad',at.strong,at.fox,.65,'music',{fadeOut:.3});bed('wind_breeze',at.late2,at.black,.6);
    bed('music_suspense_pulse',at.fox,at.gothat,.5,'music',{fadeOut:.1});q('footstep_grass',at.fox+1,{gain:.35});
    q('music_comedy_punctuation',at.blackEnd-2.4,{kind:'music',gain:.55});
  }
});
export default make;
