// KNIGHT'S MOVE, episode one: "Table One". A skater finishes a game that two old
// friends have spent eleven years not finishing.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,day,dusk,night,grip} from '../kit.mjs';

const CU=cam(640,330,1.25,640,326,1.36);
const still=cam(640,360,1,640,356,1.07);
// lawn blocking: Vera 230, Bao 440, Gulya 640, Ms. Tesfaye 840, Anton 1060
const vC=cam(300,384,1.72),bC=cam(440,384,1.72),iC=cam(640,384,1.72),tC=cam(840,384,1.72),aC=cam(1000,384,1.72);
const wide=cam(640,362,1,640,366,1.05),vb=cam(400,384,1.45),ia=cam(850,384,1.4);

const cold=[
  ['ext',null,3,'',cam(640,362,1.14,600,366,1.02),{label:'ext'}],
  ['lawn','i',3,'Good morning. Day four thousand and nineteen.',iC,{label:'hello'}],
  ['lawn','v',2.4,'Gulya. Tell him it is his move.',vC,{dir:{v:{gaze:'i'}}}],
  ['lawn','i',2.2,'Anton. It is your move.',ia,{dir:{i:{gaze:'a'}}}],
  ['lawn','a',2.6,'Tell her I am thinking.',aC,{dir:{a:{gaze:'i'}}}],
  ['lawn','i',2.4,'He is thinking.',iC,{dir:{i:{gaze:'v'}}}],
  ['lawn','v',3,'He has been thinking for eleven years.',vC,{label:'eleven'}],
  ['lawn',null,2,'',wide,{label:'pause',dir:{v:{gaze:'a'},a:{gaze:'none'},i:{gaze:'camera',emotion:'deadpan'}}}],
  ['roll',null,3.4,'',wide,{label:'roll'}],
  ['roll','b',2.6,'Is anyone using this? I need to sit.',bC,{label:'sit'}],
  ['roll','v',2.4,'Nobody touches table one.',vC],
  ['roll','b',2.6,'Oh, wait. White has mate in one.',bC,{label:'see',perf:{b:'surprised'},dir:{b:{gaze:'board',emotion:'excited'}}}],
  ['roll','a',1.8,'Young man. Do not.',aC,{dir:{a:{gaze:'b',emotion:'nervous'}}}],
  ['diag',null,3.6,'',still,{label:'move'}],
  ['closeB','b',2,'Boom. You are welcome.',CU,{label:'boom'}],
  ['closeV',null,2.4,'',CU,{label:'glare'}],
  ['title',null,4.2,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['fuss','v',2.4,'Put. It. Back.',vC,{label:'back',perf:{v:'point'}}],
  ['fuss','b',2.4,'But it wins! He wins!',bC,{perf:{b:'argue'}}],
  ['fuss','v',2.6,'Yes. We know.',vC,{label:'know',dir:{v:{gaze:'b',emotion:'deadpan'}}}],
  ['fuss',null,2,'',vb,{dir:{b:{gaze:'v',emotion:'suspicious'}}}],
  ['fuss','a',2.8,'You saw nothing. There is nothing there.',aC],
  ['fuss','b',2.4,'It is right there. It is a horse.',bC],
  ['fuss','i',2.6,'I am writing this down. In ink.',iC,{label:'ink',dir:{i:{gaze:'logI'}}}],
  ['notice','t',2.6,'Morning. Parks Department. I am sorry.',tC,{label:'tesfaye'}],
  ['notice','v',2.4,'You were sorry in April.',vC],
  ['notice','t',3.2,'The tables come out Friday at five.',tC,{label:'friday'}],
  ['rule',null,4,'',still,{label:'rule'}],
  ['notice','i',2.8,'Our youngest member is seventy-three.',iC],
  ['notice','a',1.8,'Thank you.',aC],
  ['notice',null,2.4,'',wide,{label:'look',dir:{v:{gaze:'b'},i:{gaze:'b'},t:{gaze:'b'},a:{gaze:'b'},b:{gaze:'camera',emotion:'nervous'}}}],
  ['notice','b',2.2,'...Why is everybody looking at me?',bC],
  ['notice','v',2.6,'How old are you, horse thief?',vC,{dir:{v:{gaze:'b'}}}],
  ['notice','b',1.6,'Nineteen.',bC],
  ['notice','v',2,'Welcome to the club.',vC,{dir:{v:{emotion:'warm'}}}],
  ['notice','b',2.4,'No way. What is in it for me?',bC,{perf:{b:'skeptical'}}],
  ['notice','i',2,'There is soup.',iC,{label:'soup'}],
  ['notice',null,1.8,'',bC,{dir:{b:{gaze:'i'}}}],
  ['notice','b',2,'...What kind of soup?',bC,{dir:{b:{gaze:'i'}}}],
  ['idrisCut','i',4,'We had a junior member once. Very promising.',cam(640,360,1,640,360,1.06),{label:'idrisCut'}],
  ['idrisCut','i',3,'Then he turned forty-six.',cam(640,362,1.1)],
  ['idrisCut',null,1.8,'',cam(640,362,1.14)]
];
const act2=[
  ['lesson','v',2.8,'Sit. A board is a map. Read it.',cam(440,384,1.6),{label:'lesson'}],
  ['lesson','b',2.6,'I play like three hundred games a week.',cam(700,384,1.72),{perf:{b:'shrug'}}],
  ['lesson','v',2.4,'How many do you remember?',cam(440,384,1.72)],
  ['lesson',null,2.2,'',cam(570,384,1.45),{dir:{b:{gaze:'none'}}}],
  ['lesson','b',1.8,'...One. This one.',cam(700,384,1.72),{dir:{b:{emotion:'shy'}}}],
  ['lesson','v',2.8,'Good. Now hands in your lap, and look.',cam(440,384,1.72)],
  ['lesson','b',2,'For how long?',cam(700,384,1.72)],
  ['lesson','v',2.2,'Until it gets interesting.',cam(440,384,1.6,440,382,1.75),{dir:{v:{emotion:'warm'}}}],
  ['carve','i',2.8,'We lost a knight in the snow. I made another.',cam(520,384,1.6),{label:'carve',perf:{i:'present'}}],
  ['horse',null,3.4,'',cam(640,360,1,640,340,1.14),{label:'horse'}],
  ['carve','b',2.2,'That is a chair leg.',cam(780,384,1.72)],
  ['carve','i',2.4,'It was. Now it has ambitions.',cam(520,384,1.72)],
  ['tree','b',2.4,'You saw it. The horse move.',cam(780,384,1.72),{label:'tree'}],
  ['tree','a',2.2,'The first week.',cam(520,384,1.72),{label:'first'}],
  ['tree','b',2.4,'The first week of eleven YEARS?',cam(780,384,1.72),{dir:{b:{emotion:'excited'}}}],
  ['tree','a',3.2,'We had a quarrel. I no longer know what about.',cam(520,384,1.62,520,382,1.75)],
  ['tree','a',3.4,'After it, the game was the only thing left.',cam(520,384,1.75),{label:'only'}],
  ['tree','a',3.2,'If I win, she folds up the board and goes home.',cam(520,384,1.75)],
  ['tree',null,2.4,'',cam(650,384,1.45),{label:'quiet'}],
  ['tree','b',2.4,'You could just ask her for coffee.',cam(780,384,1.72)],
  ['tree','a',2,'Are you out of your mind?',cam(520,384,1.62),{label:'coffee',perf:{a:'surprised'}}],
  ['stand','b',2.4,'Can you not just lose the paperwork?',cam(770,384,1.72),{label:'stand'}],
  ['stand','t',3,'I learned on table two. I was eight.',cam(500,384,1.72)],
  ['stand','t',3,'She beat me thirty-seven times. Never let me win.',cam(500,384,1.72),{dir:{t:{emotion:'warm'}}}],
  ['stand','b',2,'That sounds awful.',cam(770,384,1.72)],
  ['stand','t',3.2,'It was the only place anyone waited for me to think.',cam(500,384,1.62,500,382,1.75),{label:'waited'}],
  ['stand',null,2,'',cam(635,384,1.45),{dir:{b:{gaze:'t',emotion:'shy'}}}],
  ['tCut','t',3.6,'I do not make the rules.',cam(640,360,1,640,360,1.06),{label:'tCut'}],
  ['tCut','t',3,'I have simply never beaten one.',cam(640,362,1.12)]
];
const act3=[
  ['clock1',null,3,'',still,{label:'clock'}],
  ['fri','t',2.6,'Nine minutes. I have your junior.',tC,{label:'nine'}],
  ['fri','t',3.4,'He also needs to take part in a finished match.',tC,{label:'finished'}],
  ['fri','v',1.6,'Finished?',vC],
  ['fri','i',3,'We have not finished anything since the flood.',iC],
  ['fri','b',2.6,'Play me. Fast. Three minutes.',bC,{perf:{b:'argue'}}],
  ['fri','v',2.4,'I do not do anything fast.',vC],
  ['fri',null,2.6,'',wide,{label:'allLook',dir:{b:{gaze:'a'},v:{gaze:'board'},t:{gaze:'a'},i:{gaze:'a'},a:{gaze:'board',emotion:'nervous'}}}],
  ['fri','a',1.8,'No.',aC],
  ['fri','i',2.6,'Then the boy can move it again.',iC],
  ['fri','b',3,'No. It is not my game.',bC,{label:'notmine',dir:{b:{gaze:'a',emotion:'warm'}}}],
  ['fri',null,2,'',ia,{dir:{a:{gaze:'b'}}}],
  ['closeV','v',2.6,'Make your move, Anton.',CU,{label:'make'}],
  ['closeV','v',2.8,'I saw it too. The first week.',CU,{label:'saw'}],
  ['closeA',null,2.8,'',CU,{label:'stun'}],
  ['closeA','a',2.8,'Then why did you keep coming?',CU],
  ['closeV','v',3,'Why did you keep not moving?',cam(640,328,1.3,640,324,1.4)],
  ['closeA',null,2.4,'',cam(640,328,1.3,640,324,1.4),{label:'long'}],
  ['closeA','a',2.6,'...Would you have coffee? After?',CU,{label:'ask',dir:{a:{emotion:'shy'}}}],
  ['closeV','v',2.6,'After. Not instead.',CU,{dir:{v:{emotion:'warm'}}}],
  ['diag2',null,4.2,'',cam(640,360,1,640,340,1.12),{label:'mate'}],
  ['endgame','v',2.2,'Well played.',cam(360,384,1.7),{label:'well'}],
  ['endgame','a',2.2,'It was his move.',cam(720,384,1.7),{dir:{a:{gaze:'b'}}}],
  ['log','i',3.6,'"Monday. Knight to f7. Played by a stranger."',cam(640,356,1,640,350,1.08),{label:'log',offscreen:true}],
  ['fri','t',2.8,'A junior took part. The match is finished.',tC,{label:'took'}],
  ['stampIt',null,3.2,'',still,{label:'stamp'}],
  ['fri','b',2.4,'So we keep the tables?',bC,{dir:{b:{emotion:'excited'}}}],
  ['fri','t',2.6,'You keep the tables.',tC,{label:'keep',dir:{t:{emotion:'warm'}}}]
];
const tag=[
  ['next',null,3.6,'',cam(640,362,1.12,600,372,1.25),{label:'next'}],
  ['next','b',2.4,'Hang on. Anton has mate in two.',cam(900,384,1.6),{label:'two'}],
  ['next','v',2,'We know.',cam(360,384,1.7)],
  ['next','a',2,'Drink your soup.',cam(640,384,1.7),{dir:{a:{gaze:'b'}}}],
  ['next',null,3.4,'',cam(500,384,1.45,500,382,1.6),{label:'look2',dir:{a:{gaze:'v',emotion:'warm'},v:{gaze:'a',emotion:'warm'}}}],
  ['letter',null,4.6,'',cam(640,360,1,640,350,1.12),{label:'letter'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,56],[act1,69],[act2,80],[act3,73],[tag,22]];

function scenes(at){
  const who=(id,x,o={})=>put(id,x,id==='b'?698:702,1.04,{z:500,...o});
  const V_=who('v',230),B_=who('b',440),I_=who('i',640),T_=who('t',840),A_=who('a',1060);
  const t1=(x=290,o={})=>prop('board',W.table(o),x,704,800);
  const t2=prop('tableTwo',W.table({board:false}),1040,704,800);
  const lawn=(id,name,placements,props,o={})=>({id,name,...day,backdrop:W.park(o),placements,props});
  const insert=(id,name,backdrop,props=[])=>({id,name,...day,backdrop,placements:[],props});
  const close=(id,who,backdrop=W.park())=>({id,name:'Close',...day,backdrop,placements:[put(who,640,1130,2.4,{z:500})],props:[]});
  const logI=prop('logI',W.logbook(),78,-190,830,{ownerId:'i',scale:.75});
  const soup=prop('thermos',W.thermos(),-86,-190,830,{ownerId:'i',scale:.75});
  const paper=prop('paper',W.notice(),84,-190,830,{ownerId:'t'});
  const from=square=>W.square(square);
  const kn=(a,b,t)=>prop('knight',W.knight(),a.x,a.y,50,{scale:1,path:[{at:t,...a},{at:t+.7,...b}]});
  return [
    {id:'ext',name:'Linden Park',...day,backdrop:W.park(),placements:[],props:[t1(330,{covered:true}),prop('tableThree',W.table({board:false}),680,704,800),t2]},
    lawn('lawn','The club meets',[V_,I_,A_],[t1(),t2,soup]),
    lawn('roll','A visitor',[V_,who('b',440,{path:[{at:at.roll,x:860,y:698},{at:at.roll+2.8,x:440,y:698}]}),who('i',660),A_],[t1(),t2,soup,
      prop('skate',W.skateboard(),860,690,520,{path:[{at:at.roll,x:860,y:690},{at:at.roll+2.8,x:500,y:690}]})]),
    insert('diag','The position',W.diagram(),[kn(from('e5'),from('f7'),at.move+2)]),
    close('closeB','b'),close('closeV','v',W.park({evening:true})),close('closeA','a',W.park({evening:true})),
    insert('title','Title card',W.title('Episode one: Table One')),
    lawn('fuss','Outrage',[V_,B_,I_,A_],[t1(),t2,logI]),
    lawn('notice','The notice',[V_,B_,I_,T_,A_],[t1(),t2,paper,soup]),
    insert('rule','The rule',W.card([['PARKS DEPARTMENT  -  NOTICE',34,'#2f5d4a'],['Game tables: removal Friday, 5 p.m.',38],['UNLESS the club has one member',38],['UNDER TWENTY-FIVE',56,'#a3241d'],['(see subsection 9)',26,'#7b8790']])),
    {id:'idrisCut',name:'Gulya, to camera',...dusk,backdrop:W.shed(),placements:[put('i',640,850,1.5,{z:500})],props:[]},
    lawn('lesson','The first lesson',[who('v',360),who('b',720)],[t1(540)]),
    lawn('carve','The new knight',[who('i',520),who('b',780)],[prop('tableC',W.table({board:false}),650,704,800),
      prop('horseI',W.horseSmall(),84,-205,830,{ownerId:'i',scale:1.3}),prop('soupB',W.bowl(),-70,-190,830,{ownerId:'b'})]),
    insert('horse','The left knight',W.horseInsert()),
    {id:'tree',name:'Under the linden',...dusk,backdrop:W.underTree(),placements:[who('a',520),who('b',780)],props:[prop('cupA',W.cup(),84,-190,830,{ownerId:'a'})]},
    {id:'stand',name:'By the bandstand',...day,backdrop:W.bandstand(),placements:[who('t',500),who('b',770)],props:[prop('paper',W.notice(),84,-190,830,{ownerId:'t'})]},
    {id:'tCut',name:'Ms. Tesfaye, to camera',...day,backdrop:W.hedge(),placements:[put('t',640,850,1.5,{z:500})],props:[]},
    insert('clock1','Friday',W.clockInsert(4,51)),
    lawn('fri','Friday, almost five',[V_,B_,I_,T_,A_],[t1(),t2,paper,logI],{evening:true}),
    insert('diag2','Mate',W.diagram({mark:['f7','h8'],caption:'CHECKMATE'}),[kn(from('e5'),from('f7'),at.mate+.8)]),
    lawn('endgame','Table one',[who('v',360),who('a',720),who('b',960)],[t1(540)],{evening:true}),
    insert('log','The club log',W.card([['LINDEN CHESS CLUB  -  LOG',34,'#2f5d4a'],['Mon.  Move 41.',40],['Knight e5 to f7.',48],['Played by: A STRANGER (19).',40,'#a3241d'],['Taken back under protest.',32],['- G.',30]])),
    insert('stampIt','Approved',W.card([['PARKS DEPARTMENT',34,'#2f5d4a'],['LINDEN CHESS CLUB',52],['Junior member:  BAO',40],['Match: FINISHED',40],['.',40,'#f6eed8']]),[
      prop('mark',W.stampMark(),640,440,40,{start:at.stamp+.9})]),
    lawn('next','The next Monday',[who('v',360),who('a',640),who('b',900)],[t1(500),
      prop('cupV',W.cup(),84,-190,830,{ownerId:'v'}),prop('cupA2',W.cup(),84,-190,830,{ownerId:'a'}),prop('soupB2',W.bowl(),-70,-190,830,{ownerId:'b'})]),
    insert('letter','A letter',W.card([['PARKS DEPARTMENT',34,'#2f5d4a'],['To the Linden Chess Club,',36],['Re:  THE TREE',60,'#a3241d'],['I am sorry.',40],['- Tesfaye',30]])),
    {id:'black',name:'Cut to black',...night,backdrop:black(),placements:[],props:[]}
  ];
}
const tess={handTarget:grip('paper','right',[0,0])},log={handTarget:grip('logI','right',[0,0])},flask={handTarget:grip('thermos','left',[0,0])};
const looks={
  lawn:{v:{gaze:'i'},i:{gaze:'v',...flask},a:{gaze:'none'}},
  roll:{v:{gaze:'b',emotion:'suspicious'},b:{gaze:'v'},i:{gaze:'b',...flask},a:{gaze:'b'}},
  closeB:{b:{gaze:'camera',emotion:'triumphant'}},closeV:{v:{gaze:'camera',emotion:'deadpan'}},closeA:{a:{gaze:'camera',emotion:'nervous'}},
  fuss:{v:{gaze:'b',emotion:'angry'},b:{gaze:'v',emotion:'confident'},i:{gaze:'b',emotion:'deadpan',...log},a:{gaze:'b',emotion:'nervous'}},
  notice:{v:{gaze:'t',emotion:'impatient'},b:{gaze:'t'},i:{gaze:'t',...flask},t:{gaze:'v',emotion:'shy',...tess},a:{gaze:'t'}},
  idrisCut:{i:{gaze:'camera',emotion:'neutral'}},tCut:{t:{gaze:'camera',emotion:'neutral'}},
  lesson:{v:{gaze:'b'},b:{gaze:'v'}},
  carve:{i:{gaze:'b',emotion:'confident',handTarget:grip('horseI','right',[0,0])},b:{gaze:'i',emotion:'suspicious',handTarget:grip('soupB','left',[0,0])}},
  tree:{a:{gaze:'b',emotion:'shy',handTarget:grip('cupA','right',[0,0])},b:{gaze:'a'}},
  stand:{t:{gaze:'b',handTarget:grip('paper','right',[0,0])},b:{gaze:'t'}},
  fri:{v:{gaze:'t'},b:{gaze:'t',emotion:'nervous'},i:{gaze:'t',...log},t:{gaze:'b',...tess},a:{gaze:'t',emotion:'nervous'}},
  endgame:{v:{gaze:'a',emotion:'warm'},a:{gaze:'v',emotion:'warm'},b:{gaze:'a',emotion:'warm'}},
  next:{v:{gaze:'board',emotion:'warm',handTarget:grip('cupV','right',[0,0])},a:{gaze:'board',emotion:'warm',handTarget:grip('cupA2','right',[0,0])},b:{gaze:'a',emotion:'confident',handTarget:grip('soupB2','left',[0,0])}}
};

const make=()=>show.build({
  number:1,name:'Table One',brief:'A skater makes the winning move in a game two old friends have refused to finish for eleven years.',acts,scenes,looks,
  overlays:at=>[
    {type:'lower-third',start:at.ext+.3,duration:2.6,title:'Linden Park',detail:'Monday. The stone tables.'},
    {type:'lower-third',start:at.idrisCut+.3,duration:3,title:'Club treasurer, luthier',detail:'Also: soup, horses'},
    {type:'lower-third',start:at.tCut+.3,duration:3,title:'Parks Department',detail:'Career record vs. Vera: 0-37'},
    {type:'lower-third',start:at.clock+.3,duration:2.5,title:'Friday',detail:'4:51 p.m.'},
    {type:'lower-third',start:at.next+.3,duration:2.8,title:'The next Monday',detail:'Table one. New game.'}
  ],
  sound(at,{q,bed}){
    bed('amb_outdoor_park',0,at.title,.8);
    bed('music_warm_pad',0,at.hello+3,.7,'music',{fadeOut:.6});
    bed('music_mystery_pizzicato',at.hello+3,at.pause,.7,'music',{fadeOut:.2});
    for(let i=0;i<4;i++)q('footstep_gravel',at.roll+.2+i*.65,{gain:.35});
    bed('music_suspense_pulse',at.see,at.move+2,.5,'music',{fadeOut:.15});q('clipboard_clack',at.move+2.7,{gain:.45});
    q('crowd_gasp',at.glare+.2,{gain:.3});
    q('music_jazz_sting',at.title+.2,{kind:'music',gain:.7});
    bed('amb_outdoor_park',at.title,at.idrisCut,.8);
    bed('music_suspense_pulse',at.back,at.know,.45,'music',{fadeOut:.15});
    q('paper_rustle',at.tesfaye,{gain:.4});bed('music_mystery_pizzicato',at.ink,at.soup,.6,'music',{fadeOut:.15});q('paper_rustle',at.rule,{gain:.4});
    q('music_comedy_punctuation',at.look,{kind:'music',gain:.5});
    bed('amb_studio_room',at.idrisCut,at.lesson,.7);
    bed('amb_outdoor_park',at.lesson,at.tree,.8);bed('music_warm_pad',at.lesson,at.carve,.55,'music',{fadeOut:.3});
    bed('music_mystery_pizzicato',at.carve,at.tree,.7,'music',{fadeOut:.2});q('cup_set_down',at.horse,{gain:.4});
    bed('wind_breeze',at.tree,at.stand,.6);bed('music_warm_pad',at.first,at.coffee,.75,'music',{fadeOut:.2});
    bed('amb_outdoor_park',at.stand,at.black,.75);bed('music_warm_pad',at.stand,at.tCut,.6,'music',{fadeOut:.3});
    bed('music_mystery_pizzicato',at.tCut,at.clock,.55,'music',{fadeOut:.2});
    q('gameshow_timer',at.clock+.4,{gain:.35});q('gameshow_timer',at.clock+1.6,{gain:.35});
    bed('music_suspense_pulse',at.clock,at.make,.55,'music',{fadeOut:.2});
    bed('music_warm_pad',at.saw,at.mate+1,.7,'music',{fadeOut:.3});q('clipboard_clack',at.mate+1.5,{gain:.5});
    q('music_romantic_swell',at.mate+1.8,{kind:'music',gain:.7});
    q('paper_rustle',at.log,{gain:.45});bed('music_warm_pad',at.well,at.stamp,.6,'music',{fadeOut:.2});
    q('impact_thud',at.stamp+.9,{gain:.45});q('crowd_applause_small',at.keep+1,{gain:.35});
    bed('music_warm_pad',at.keep,at.letter,.7,'music',{fadeOut:.2});
    q('cup_set_down',at.next+1,{gain:.4});q('paper_rustle',at.letter,{gain:.45});q('music_suspense_stab',at.letter+2,{kind:'music',gain:.35});
  }
});
export default make;
