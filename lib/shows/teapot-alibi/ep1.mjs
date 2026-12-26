// THE TEAPOT ALIBI, episode one. The show cake vanishes during a half-hour power cut.
// Fair-play clues, all before the pause card: the lights were out 3:00 to 3:30; the holly went on at
// five to three; Lionel says he boiled an electric kettle at a quarter past; he knows about the holly;
// and there is a sunken cake on his dresser.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,day,dusk,night,grip} from '../kit.mjs';

const wide=cam(640,360,1,640,364,1.05),three=cam(640,370,1.15);
const dC=cam(330,384,1.75),bC=cam(560,384,1.75),sC=cam(930,384,1.72),pair=cam(445,384,1.55),dS=cam(640,380,1.2);
const hD=cam(300,384,1.75),hB=cam(520,384,1.75),hH=cam(950,384,1.72);
const cold=[
  ['village',null,3.4,'',cam(640,360,1,660,340,1.14),{label:'open'}],
  ['hall','h',3,'Eleven rosettes. Today makes twelve.',hH,{label:'rosettes'}],
  ['hall','d',2.6,"That's a handsome cake, Honor.",hD],
  ['hall','l',3.4,"Floor's swept. I'm off home, ladies.",cam(740,384,1.6),{label:'off'}],
  ['holly',null,2.8,'',cam(640,360,1,640,350,1.14),{label:'holly'}],
  ['hall','h',4.2,'Holly at five to three. Nobody sees it till judging.',hH,{label:'secret'}],
  ['clock',null,3,'',cam(640,360,1,640,330,1.16),{label:'clock'}],
  ['dark',null,2.2,'',wide,{label:'dark'}],
  ['dark','h',2.4,"Who's turned the lights out?",hH],
  ['dark','d',2.6,"Everybody's, by the look of it.",hD],
  ['gone',null,3.2,'',cam(640,370,1.15),{label:'gone'}],
  ['gone','h',2.4,'MY CAKE!',cam(950,384,1.75),{label:'scream'}],
  ['gone','b',3.2,'Nobody move! I have only just arrived!',hB,{label:'plum'}],
  ['gone','d',3,'Put the kettle on, Constable.',hD],
  ['gone','b',2.6,"I can't. Is that a clue?",hB],
  ['gone','d',2.2,"It's all the clue.",hD,{label:'allclue'}],
  ['title',null,4.4,'',cam(640,360,1,640,352,1.06),{label:'title'}]
];
const act1=[
  ['post','d',3.4,"Right. What do we know? Slowly, so it's true.",dC,{label:'post'}],
  ['post','b',4.4,'Power off at three exactly. Back at half past. Whole village.',bC,{label:'power'}],
  ['post','d',2.4,'And the cake?',dC],
  ['post','b',3.4,'There at three. Gone when the lights came back.',bC],
  ['post','b',2.8,"I've arrested the hall cat.",bC,{label:'cat'}],
  ['post','d',2,'Un-arrest her.',dC],
  ['post','b',2.6,'She did look very full.',bC],
  ['post','d',3.2,'She looks like that on Sundays. Who was about?',pair],
  ['list',null,4.4,'',cam(640,360,1,640,350,1.1),{label:'list'}],
  ['barnCut','b',3.8,'I have been a constable for nine days.',cam(640,360,1,640,360,1.06),{label:'barnCut'}],
  ['barnCut','b',3.6,'This is my biggest cake.',cam(640,362,1.12)],
  ['barnCut',null,2,'',cam(640,362,1.15)],
  ['monty','d',2.6,'Monty. Where were you at three?',dS,{label:'monty'}],
  ['monty','m',3.4,'Right here. Stirring soup in the dark.',sC,{label:'soup'}],
  ['monty','b',2.2,'Soup! With no power?',bC],
  ['monty','m',3.6,'Wood stove. It has never heard of electricity.',sC,{perf:{m:'present'}}],
  ['monty','d',2.4,'Any good?',dC],
  ['monty','m',2.6,'No. I couldn’t see the salt.',sC],
  ['monty','b',2.8,'Writing that down: "salty alibi".',bC,{perf:{b:'typing'}}]
];
const act2=[
  ['pet','p',3.2,'If it’s about the cake, I hope it was dry.',sC,{label:'pet'}],
  ['pet','d',2.6,'Did you boil anything, Pet?',dC],
  ['pet','p',4.4,'In a blackout? I sat with a cold cup and a grudge.',sC,{label:'grudge'}],
  ['pet','b',2.4,'A grudge against cake?',bC],
  ['pet','p',3.2,'Against December the twenty-sixth.',sC,{label:'twentysix'}],
  ['pet','d',2,"...That's today.",dC],
  ['pet','p',2.8,'Is it? I hadn’t noticed. Nobody has.',sC,{label:'noticed',dir:{p:{gaze:'none',emotion:'shy'}}}],
  ['kitchen','d',2.6,'Lionel. Lovely warm kitchen.',dS,{label:'kitchen'}],
  ['kitchen','l',3.6,'I was here all along. Home before three.',sC],
  ['kitchen','l',4.6,'Kettle on at quarter past three. Poured a nice pot.',sC,{label:'claim',perf:{l:'present'}}],
  ['kitchen','l',3,'Feel it. Still warm.',sC,{label:'feel'}],
  ['pot',null,3.6,'',cam(640,360,1,640,350,1.14),{label:'pot'}],
  ['kitchen','b',3.8,"Warm! That's a cast-iron alibi. Or china.",bC,{label:'china'}],
  ['kitchen','d',2.6,'A good cosy, that.',dC,{label:'cosy'}],
  ['kitchen','l',3,'My mother knitted it. It holds an hour.',sC],
  ['kitchen','b',3.2,'So he couldn’t have been at the hall.',bC],
  ['kitchen','l',4.2,"Exactly. Besides, who puts holly on a ginger cake?",sC,{label:'slip',dir:{l:{emotion:'confident'}}}],
  ['kitchen','b',2.4,'Ha! Who indeed?',bC],
  ['kitchen',null,2.8,'',dC,{label:'notice',dir:{d:{gaze:'l',emotion:'suspicious'}}}],
  ['kitchen','d',2.6,"I'll take that cup now, Lionel.",pair],
  ['pause',null,4.6,'',cam(640,360,1,640,356,1.06),{label:'pause'}],
  ['pause','d',4.2,'You’ve heard all I’ve heard. Who took it?',cam(640,356,1.06,640,352,1.1),{offscreen:true}],
  ['honorCut','h',4,"I'm not a competitive woman.",cam(640,360,1,640,360,1.06),{label:'honorCut'}],
  ['honorCut','h',3.6,'I simply want the others to lose.',cam(640,362,1.12)]
];
const act3=[
  ['reveal','d',3.4,'Gather round, everyone. The tea’s poured.',wide,{label:'reveal'}],
  ['reveal','d',4,'Lionel, you boiled your kettle at quarter past three.',pair],
  ['reveal','l',2,'I did.',sC],
  ['kettle',null,3,'',cam(640,360,1,640,350,1.14),{label:'kettle'}],
  ['reveal','d',3.2,'That kettle plugs into the wall.',dC,{label:'plug',perf:{d:'point'}}],
  ['reveal','b',3.4,'And the wall was off until half past!',bC,{label:'wall',perf:{b:'surprised'}}],
  ['reveal','d',4.4,'You made that pot before three, and put the cosy on.',dC,{label:'before'}],
  ['reveal','l',3,'...Anyone can muddle a time.',sC,{dir:{l:{emotion:'nervous'}}}],
  ['reveal','d',3.6,'They can. Now tell me about the holly.',dC],
  ['reveal','h',3.8,'It went on after he said goodbye!',cam(750,384,1.6),{label:'after',perf:{h:'point'}}],
  ['reveal','d',4.4,'Only someone who saw that cake in the dark would know.',dC],
  ['dresser',null,3.4,'',cam(640,360,1,640,350,1.16),{label:'dresser'}],
  ['reveal','d',3.4,'And that, I think, is not a doorstop.',dC,{label:'doorstop'}],
  ['reveal','l',4,'Mine went in at half past two. Then I went to sweep.',sC,{label:'confess',dir:{l:{emotion:'shy'}}}],
  ['reveal','l',3.6,'Three o’clock, everything went off. It sank.',sC],
  ['reveal','h',2.4,'So you pinched MINE?',cam(750,384,1.7),{perf:{h:'argue'}}],
  ['reveal','l',3.4,"It's her eightieth. Somebody had to have one.",sC,{label:'eightieth',dir:{l:{gaze:'d',emotion:'warm'}}}],
  ['reveal',null,2.6,'',cam(750,384,1.5),{label:'quiet',dir:{h:{gaze:'none',emotion:'shy'}}}],
  ['reveal','h',2.8,'You could have asked me.',cam(750,384,1.7),{dir:{h:{emotion:'warm'}}}],
  ['reveal','l',2.8,"You'd have said it was for judging.",sC],
  ['reveal','h',2.4,'...I would have.',cam(750,384,1.75)],
  ['party','d',3,'Then it had better be judged.',cam(640,370,1.1),{label:'party'}],
  ['party','p',3,'Is this for me?',cam(640,384,1.6),{label:'forme',dir:{p:{emotion:'shy'}}}],
  ['party','h',3,'Happy birthday, you old misery.',cam(810,384,1.6),{dir:{h:{emotion:'warm'}}}],
  ['party','p',3.4,"...It's not even dry.",cam(640,384,1.75),{label:'notdry',dir:{p:{emotion:'warm'}}}],
  ['party','b',3,'Do I arrest anybody?',cam(380,384,1.6)],
  ['party','d',2.4,'Have a slice, Constable.',cam(330,384,1.65)],
  ['party',null,3,'',cam(640,372,1.12,640,360,1),{label:'sing'}]
];
const tag=[
  ['before',null,3.6,'',cam(640,380,1.2,640,396,1.3),{label:'late'}],
  ['vanish',null,3.2,'',cam(640,380,1.2,640,400,1.35),{label:'vanish'}],
  ['late','b',3,'Mrs. Thistle. The marrow.',cam(560,384,1.65),{label:'marrow'}],
  ['late','d',2.4,'How big a marrow?',cam(360,384,1.7)],
  ['late','b',3,'Fourteen pounds. Heavier than the cat.',cam(560,384,1.7)],
  ['late',null,2.6,'',cam(460,380,1.5),{label:'stare'}],
  ['late','d',2.2,'...Fetch the cosy.',cam(360,384,1.75),{label:'fetch'}],
  ['note',null,4,'',cam(640,360,1,640,352,1.08),{label:'next'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,56],[act1,62],[act2,80],[act3,76],[tag,26]];

function scenes(at){
  const scene=(id,name,light,backdrop,placements=[],props=[])=>({id,name,...light,backdrop,placements,props});
  const insert=(id,name,backdrop,props=[],light=day)=>scene(id,name,light,backdrop,[],props);
  const D_=(x=330,o={})=>put('d',x,702,1.04,{z:503,...o}),B_=(x=560,o={})=>put('b',x,698,1.02,{z:502,...o}),S_=(id,x=930)=>put(id,x,698,1.03,{z:501});
  const helm=prop('helmet',W.helmet(),3,-372,830,{ownerId:'b',scale:.92});
  const book=prop('notebook',W.notebook(),-84,-185,830,{ownerId:'b'});
  const hallTable=prop('showtable',W.table(),740,704,800);
  const onTable=(art,o={})=>prop('cakething',art,740,528,815,o);
  const hallCast=()=>[put('d',300,702,1.04,{z:503}),put('h',950,698,1.03,{z:501})];
  const kettleProp=(x,y,o={})=>prop('kettle',W.kettle(),x,y,812,{scale:.8,...o});
  const kitchenProps=()=>[prop('ktable',W.table('#7e9a78',420),760,704,800),prop('teapot',W.teapot(),700,528,815,{scale:.85}),kettleProp(150,520),
    prop('counter',W.table('#c9925a',210),130,704,790),prop('sunk',W.sunkCake(),1112,412,320,{scale:.9}),helm,book];
  return [
    insert('village','Little Wimbling',W.village()),
    scene('hall','The show table',day,W.hall(),[...hallCast(),put('l',740,690,1,{z:500,end:at.holly,path:[{at:at.off+1.8,x:740,y:690},{at:at.holly,x:1070,y:690}]})],[hallTable,onTable(W.cake(false),{end:at.holly}),prop('hollycake',W.cake(),740,528,815,{start:at.holly}),prop('rosette',W.rosette(),30,-258,830,{ownerId:'h',scale:.7})]),
    insert('holly','Holly on top',W.closeUp('#a9bb9c'),[prop('bigcake',W.cake(),640,512,100,{scale:2.6})]),
    insert('clock','Three o’clock',W.clockFace()),
    scene('dark','Lights out',night,W.hall({night:true}),hallCast(),[hallTable,onTable(W.cake())]),
    scene('gone','Gone',dusk,W.hall(),[...hallCast(),B_(520,{start:at.plum-2,path:[{at:at.plum-2,x:100,y:698},{at:at.plum,x:520,y:698}]})],[hallTable,onTable(W.emptyStand()),helm]),
    insert('title','Sampler',W.title()),
    scene('post','The post office',day,W.post(),[D_(330),B_(560)],[prop('counter1',W.table('#8a4a5e',760),460,704,800),prop('cup1',W.cup(),250,528,815),helm,book]),
    insert('list','Who was about',W.sampler([['WHO WAS ABOUT',46,'#8a4a5e'],['MONTY REED, beekeeper',36],['MRS. GOSLING, retired',36],['LIONEL CRUMB, caretaker',36],['the hall cat (released)',28,'#5f7a5a']])),
    scene('barnCut','Constable, to camera',day,W.post(),[put('b',640,850,1.5,{z:500})],[prop('helmet',W.helmet(),3,-372,830,{ownerId:'b',scale:.92})]),
    scene('monty','Monty’s cottage',dusk,W.montyRoom(),[D_(),B_(),S_('m',900)],[helm,book]),
    scene('pet','Mrs. Gosling’s parlour',dusk,W.petRoom(),[D_(),B_(),S_('p')],[helm,book,prop('ptable',W.table('#c9925a',200),1120,704,800),prop('coldcup',W.cup(),1100,528,815)]),
    scene('kitchen','Lionel’s kitchen',day,W.kitchen(),[D_(),B_(),S_('l')],kitchenProps()),
    insert('pot','The warm pot',W.closeUp(),[prop('bigpot',W.teapot(),630,516,100,{scale:2.6})]),
    insert('pause','Your turn',W.sampler([['PAUSE HERE',70,'#8a4a5e'],['Who took the cake?',48],['Lights out 3:00 to 3:30',32,'#5f7a5a'],['Holly added 2:55',32,'#5f7a5a'],['Kettle on 3:15, says Lionel',32,'#5f7a5a']])),
    scene('honorCut','Honor, to camera',day,W.hall(),[put('h',640,850,1.5,{z:500})],[prop('rosette',W.rosette(),30,-258,830,{ownerId:'h',scale:.7})]),
    scene('reveal','The kitchen, everyone gathered',day,W.kitchen(),[D_(),B_(530),put('h',750,694,1,{z:499}),S_('l',930)],kitchenProps()),
    insert('kettle','The electric kettle',W.closeUp(),[prop('bigkettle',W.kettle(),720,512,100,{scale:2.4})]),
    insert('dresser','On the dresser',W.closeUp('#7e9a78'),[prop('bigsunk',W.sunkCake(),640,512,100,{scale:3})]),
    scene('party','Eighty',dusk,W.petRoom({lit:true}),[put('d',250,702,1.02,{z:503}),put('b',405,698,1,{z:502}),put('p',640,690,1,{z:500}),put('h',810,696,1,{z:501}),put('l',980,700,1,{z:502}),put('m',1130,698,1,{z:503})],
      [prop('ptable',W.table('#f6eedb',320),640,704,800),prop('partycake',W.cake(),640,536,815,{scale:.9}),helm]),
    scene('late','The hall, late',night,W.hall({night:true}),[put('d',360,702,1.04,{z:503}),put('b',560,698,1.02,{z:502})],[prop('showtable',W.table('#f6eedb',380),900,704,800),prop('plinth',W.plinth(),900,528,810),helm]),
    scene('before','The prize marrow',night,W.hall({night:true}),[],[prop('showtable',W.table(),640,704,800),prop('plinth',W.plinth(),640,528,810,{scale:1.2}),prop('marrow',W.marrow(),640,432,815)]),
    scene('vanish','No marrow',night,W.hall({night:true}),[],[prop('showtable',W.table(),640,704,800),prop('plinth',W.plinth(),640,528,810,{scale:1.2})]),
    insert('note','A note',W.sampler([[' ',30],['Found on the plinth:',34,'#5f7a5a'],['"SORRY. BACK',62,'#8a4a5e'],['BY TUESDAY."',62,'#8a4a5e'],['to be continued',30,'#b07d22']])),
    insert('black','Cut to black',black(),[],night)
  ];
}

const note={handTarget:grip('notebook','left',[0,10])};
const all=(map)=>map;
const trio=(s,extra={})=>({d:{gaze:s},b:{gaze:s,...note},[s]:{gaze:'d'},...extra});
const looks=all({
  hall:{d:{gaze:'h'},h:{gaze:'d',emotion:'confident'},l:{gaze:'h'}},
  dark:{d:{gaze:'h'},h:{gaze:'d',emotion:'nervous'}},
  gone:{d:{gaze:'b'},h:{gaze:'cakething',emotion:'angry'},b:{gaze:'d',emotion:'excited'}},
  post:{d:{gaze:'b'},b:{gaze:'d',...note}},
  barnCut:{b:{gaze:'camera',emotion:'neutral'}},honorCut:{h:{gaze:'camera',emotion:'neutral'}},
  monty:trio('m'),pet:trio('p'),kitchen:trio('l'),
  reveal:{d:{gaze:'l',emotion:'confident'},b:{gaze:'d'},h:{gaze:'l',emotion:'suspicious'},l:{gaze:'d'}},
  party:{d:{gaze:'p'},b:{gaze:'d'},p:{gaze:'partycake'},h:{gaze:'p'},l:{gaze:'p',emotion:'warm'},m:{gaze:'p'}},
  late:{d:{gaze:'b'},b:{gaze:'d',emotion:'nervous'}}
});

const make=()=>show.build({
  number:1,name:'The Teapot Alibi',brief:'A show cake vanishes in a power cut, and a warm teapot is not the alibi it looks like.',acts,scenes,looks,
  overlays:at=>[
    {type:'lower-third',start:at.open+.3,duration:2.8,title:'Little Wimbling',detail:'Midwinter Show day. 2:50 p.m.'},
    {type:'lower-third',start:at.clock+.2,duration:2.6,title:'Three o’clock',detail:'Exactly'},
    {type:'lower-third',start:at.barnCut+.3,duration:3,title:'Nine days on the job',detail:'Arrests: one cat'},
    {type:'lower-third',start:at.honorCut+.3,duration:3,title:'Show table veteran',detail:'Rosettes: eleven. Grudges: more'},
    {type:'lower-third',start:at.late+.4,duration:2.8,title:'The village hall',detail:'Later that evening'}
  ],
  sound(at,{q,bed}){
    bed('wind_breeze',0,at.rosettes,.7);bed('music_warm_pad',0,at.clock,.75,'music',{fadeOut:.5});
    bed('amb_studio_room',at.rosettes,at.title,.75);q('door_close',at.off+2.4,{gain:.4});
    q('impact_thud',at.dark,{gain:.4});bed('music_suspense_pulse',at.dark,at.scream,.5,'music',{fadeOut:.1});
    q('music_suspense_stab',at.scream+1,{kind:'music',gain:.4});q('door_open_creak',at.plum-1.8,{gain:.35});
    bed('music_mystery_pizzicato',at.plum,at.title,.7,'music',{fadeOut:.2});
    q('music_jazz_sting',at.title+.2,{kind:'music',gain:.7});bed('amb_studio_room',at.title,at.kitchen,.75);
    bed('music_mystery_pizzicato',at.title+3,at.barnCut,.75,'music',{fadeOut:.3});q('paper_rustle',at.list,{gain:.4});q('cup_set_down',at.post+1,{gain:.4});
    bed('music_warm_pad',at.barnCut,at.monty,.55,'music',{fadeOut:.3});
    bed('fuse_burn',at.monty,at.pet,.2,'ambience',{fadeOut:.3});bed('music_mystery_pizzicato',at.monty,at.pet,.7,'music',{fadeOut:.3});
    bed('music_warm_pad',at.pet,at.kitchen,.55,'music',{fadeOut:.3});
    bed('amb_kitchen_room',at.kitchen,at.pause,.75);bed('music_mystery_pizzicato',at.kitchen,at.slip,.65,'music',{fadeOut:.2});
    q('pouring_water',at.claim+1,{gain:.25});q('cup_set_down',at.pot+.5,{gain:.45});
    bed('music_suspense_pulse',at.notice,at.pause,.45,'music',{fadeOut:.2});
    bed('amb_studio_room',at.pause,at.reveal,.7);bed('music_warm_pad',at.pause,at.reveal,.7,'music',{fadeOut:.4});q('commercial_sparkle',at.pause+.3,{gain:.35});
    bed('amb_kitchen_room',at.reveal,at.party,.7);bed('music_suspense_pulse',at.reveal,at.doorstop,.5,'music',{fadeOut:.2});
    q('impact_thud',at.wall,{gain:.3});q('music_suspense_stab',at.after+2.4,{kind:'music',gain:.35});
    bed('music_warm_pad',at.confess,at.party,.75,'music',{fadeOut:.4});
    bed('amb_studio_room',at.party,at.late,.75);q('music_romantic_swell',at.party+.2,{kind:'music',gain:.6});bed('music_warm_pad',at.party+4,at.late,.75,'music',{fadeOut:.4});
    q('glass_clink',at.sing+.5,{gain:.4});q('crowd_applause_small',at.sing,{gain:.3,duration:3,fadeOut:.5});
    bed('wind_breeze',at.late,at.black,.75);q('door_open_creak',at.late+.5,{gain:.35});q('music_suspense_stab',at.vanish+1,{kind:'music',gain:.35});
    bed('music_mystery_pizzicato',at.marrow,at.black,.6,'music',{fadeOut:.2});q('paper_rustle',at.next,{gain:.4});q('music_comedy_punctuation',at.next+2.4,{kind:'music',gain:.55});
  }
});
export default make;
