// HEX AND HOMEWORK, episode one: "Show Your Working". Three adults learn that a spell runs on the truth.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {cam,prop,put,dusk,night,grip} from '../kit.mjs';

// Speakers: t x=200, j x=500, g x=730, m x=960.
const wide=cam(640,360,1,640,364,1.05),all=cam(690,400,1.25),tC=cam(366,432,1.75),jC=cam(500,432,1.75),gC=cam(730,432,1.75),mC=cam(914,432,1.75);
const jg=cam(615,424,1.55),gm=cam(845,424,1.55),CU=cam(640,330,1.25,640,326,1.36),push=cam(640,360,1,640,350,1.12);
const G_={j:{gaze:'t'},g:{gaze:'t'},m:{gaze:'t'}};
const cold=[
  ['outside',null,4,'',cam(640,360,1.02,620,372,1.18),{label:'outside'}],
  ['outside','j',3.2,"Nine p.m. Witch school. Sure. Why not.",cam(560,400,1.45)],
  ['class','t',2.6,"You're in your pyjamas.",tC,{label:'hello',dir:{t:{gaze:'j'}}}],
  ['class','j',3.2,"I haven't slept properly in eight months.",jC],
  ['class','t',2.4,'Excellent. Stand there.',tC],
  ['class','m',3.4,"I've read the textbook. Twice. I made tabs.",mC,{label:'tabs',perf:{m:'present'}}],
  ['class','g',3.2,"I just want to find my glasses.",gC],
  ['specs',null,2.6,'',cam(640,330,1.25,640,322,1.38),{label:'specs'}],
  ['class','t',3.6,'One rule in this room. Magic runs on the truth.',tC,{label:'rule'}],
  ['class','t',3.4,'Say something false, and you get a frog.',tC],
  ['class','j',2,'A what?',jC],
  ['class','m',2.8,"I'm not nervous at all.",mC,{label:'fib'}],
  ['class',null,2.8,'',gm,{label:'frog1',dir:{m:{gaze:'frog1',emotion:'nervous'},g:{gaze:'frog1'},j:{gaze:'frog1'}}}],
  ['class','t',2.2,'That sort of frog.',tC,{dir:{t:{gaze:'frog1'}}}],
  ['title',null,4.2,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['class','t',3.4,'Lesson one. Light your candle. No matches.',wide,{label:'lesson',perf:{t:'present'}}],
  ['class','t',3.6,'Tell it one true thing you have not said today.',tC],
  ['class','m',3.6,'Water boils at one hundred degrees Celsius.',mC,{label:'boils',dir:{m:{gaze:'candleM',emotion:'confident'}}}],
  ['candle',null,2.4,'',push,{label:'dud'}],
  ['class','t',3.2,'It knows. It wants something of yours.',tC,{dir:{t:{gaze:'m'}}}],
  ['class','m',2.8,'...My water boils at one hundred degrees.',mC,{dir:{m:{gaze:'candleM',emotion:'nervous'}}}],
  ['class','g',3.2,'My turn. I know exactly where my glasses are.',gC,{label:'gus1',dir:{g:{gaze:'candleG'}}}],
  ['class',null,2.6,'',jg,{label:'frog2',dir:{g:{gaze:'frog2',emotion:'suspicious'},j:{gaze:'frog2'}}}],
  ['class','j',2.4,"They're on your head, Gus.",jC,{dir:{j:{gaze:'g'}}}],
  ['class','g',3,"Well, I can't see a blessed thing without them.",gC,{label:'gus2',dir:{g:{gaze:'candleG'}}}],
  ['class',null,2.8,'',jg,{label:'lit1',dir:{g:{gaze:'candleG',emotion:'triumphant'},j:{gaze:'candleG',emotion:'warm'}}}],
  ['class','g',2.6,'Would you look at that! I did a witch!',gC,{perf:{g:'celebrate'}}],
  ['class','t',2.4,'You did a candle.',tC,{dir:{t:{gaze:'g'}}}],
  ['mopIn','c',2.6,'Who left two frogs on my floor?',cam(830,424,1.55),{label:'crabbe'}],
  ['mopIn','t',2.2,'Education, Mrs. Crabbe.',cam(520,424,1.6),{dir:{t:{gaze:'c'}}}],
  ['mopIn','c',3.4,'Education can use the mat. I charge after ten.',cam(914,432,1.75)],
  ['cut','c',3.4,'First term, they fib. Second term, they cry.',cam(640,420,1.45,640,420,1.52),{label:'cut'}],
  ['cut','c',3.2,'Third term, I mostly get to sit down.',cam(640,420,1.55)],
  ['cut',null,2,'',cam(640,420,1.62)],
  ['class','m',3.6,"I'm really very happy for Gus.",mC,{label:'happy',dir:{m:{gaze:'g'}}}],
  ['class',null,2.4,'',gm,{label:'frog3',dir:{m:{gaze:'frog3',emotion:'angry'},g:{gaze:'m'},j:{gaze:'frog3'}}}],
  ['class','m',2.2,'I was mostly happy!',mC,{perf:{m:'argue'}}],
  ['class','t',2.6,'Mostly is a very small frog.',tC,{dir:{t:{gaze:'m'}}}]
];
const act2=[
  ['class','t',2.6,'Joy. You have been very quiet.',tC,{label:'turn',dir:{t:{gaze:'j'}}}],
  ['class','j',3.6,"I came for one spell. The one that makes you sleep.",jC],
  ['class','t',3.8,'There is no such spell. There is only what you mean.',tC,{dir:{t:{gaze:'j'}}}],
  ['class','j',2.6,'Fine. My feet are cold.',jC,{label:'feet',dir:{j:{gaze:'candleJ'}}}],
  ['spark',null,2.8,'',push,{label:'spark'}],
  ['class','t',3,'Small truth, small light. Try again.',tC],
  ['class','j',3.4,"I ate cereal for dinner. Standing up.",jC,{dir:{j:{gaze:'candleJ'}}}],
  ['class','g',2,'Oh, we all do that.',gC,{dir:{g:{gaze:'j'}}}],
  ['class','j',2.4,"I'm fine, though. Honestly.",jC,{label:'fine'}],
  ['class',null,2.8,'',jg,{label:'frog4',dir:{j:{gaze:'frog4',emotion:'nervous'},g:{gaze:'j',emotion:'shy'}}}],
  ['closeJ',null,2.4,'',CU,{label:'closeJ1'}],
  ['class','m',3.2,'Let me help. I have a chart of good truths.',mC,{label:'chart',perf:{m:'present'},dir:{m:{gaze:'j'}}}],
  ['class','j',2,'Marta. Why are you here?',jC,{dir:{j:{gaze:'m'},m:{gaze:'j'}}}],
  ['class','m',2.6,'To come top. Obviously.',mC,{dir:{m:{gaze:'j'}}}],
  ['class',null,2.6,'',mC,{label:'nofrog',dir:{m:{gaze:'none'}}}],
  ['class','g',2.4,'No frog. She means that.',gC,{dir:{g:{gaze:'m'}}}],
  ['class','m',3.6,'The library let me go in May. Twelve years.',mC,{label:'may',dir:{m:{emotion:'shy',gaze:'candleM'}}}],
  ['closeM','m',4,"I'm scared I'm only clever when there's an answer key.",CU,{label:'key'}],
  ['class',null,3.6,'',gm,{label:'lit2',dir:{m:{gaze:'candleM',emotion:'warm'},g:{gaze:'m',emotion:'warm'},j:{gaze:'m',emotion:'warm'}}}],
  ['class','t',2.6,'That was not in the textbook.',tC,{dir:{t:{gaze:'m'}}}],
  ['class','m',2.4,'No. I checked. Twice.',mC,{dir:{m:{gaze:'t',emotion:'warm'}}}],
  ['class','j',2.6,"Okay. Okay. Don't anybody look at me.",jC,{label:'okay',dir:{g:{gaze:'none'},m:{gaze:'none'}}}],
  ['closeJ','j',3.4,"When the flat goes quiet, I find out I'm lonely.",CU,{label:'lonely'}],
  ['closeJ','j',3.4,"So I keep the telly on. And I don't sleep.",CU],
  ['blaze',null,4.6,'',cam(640,360,1.12,640,356,1),{label:'blaze'}],
  ['class','g',2.8,"Well. That's a proper candle.",gC,{label:'proper',dir:{g:{gaze:'candleJ'}}}],
  ['sleep',null,3.8,'',cam(500,424,1.5,500,422,1.72),{label:'asleep'}],
  ['sleep','m',2.6,'Is she... asleep?',cam(760,424,1.55)],
  ['sleep','g',3,"Leave her. She's earned every minute.",cam(730,432,1.75)]
];
const act3=[
  ['office','t',3.6,'A good first night. I am not worried about anything.',tC,{label:'worry'}],
  ['office',null,2.4,'',cam(420,420,1.5),{label:'frog5',dir:{t:{gaze:'frog5',emotion:'nervous'},g:{gaze:'frog5'},m:{gaze:'frog5'}}}],
  ['office','m',2.4,'Professor. Was that yours?',mC,{dir:{m:{gaze:'t'}}}],
  ['office','t',2,'It was already there.',tC],
  ['office',null,2.4,'',cam(420,420,1.5),{label:'frog6',dir:{t:{gaze:'frog6',emotion:'nervous'},g:{gaze:'t'},m:{gaze:'t'}}}],
  ['closeT','t',3.6,'The college needs four names by Tuesday.',CU,{label:'four'}],
  ['closeT','t',3.8,'I have three. Or they give this room to spin class.',CU],
  ['register',null,3.6,'',push,{label:'reg'}],
  ['office','g',2.8,'Could one of the frogs sign?',gC,{dir:{g:{gaze:'t'}}}],
  ['office','t',2.2,'They have tried.',tC],
  ['crabbe','c',2.6,'Oh, move. Give me the pen.',cam(914,432,1.65),{label:'pen'}],
  ['crabbe','t',2.6,'Mrs. Crabbe. You are not a student.',tC,{dir:{t:{gaze:'c'}}}],
  ['crabbe','c',3,'I failed this class in 1971.',cam(914,432,1.75),{label:'failed'}],
  ['crabbe','m',2.6,'And you stayed to mop it?',cam(914,424,1.55),{offscreen:true}],
  ['crabbe','c',4,"I was waiting for a teacher who'd admit something.",cam(914,432,1.75,914,430,1.8),{label:'waiting'}],
  ['closeT',null,2.8,'',CU,{label:'closeT2',dir:{t:{emotion:'shy'}}}],
  ['closeT','t',3,'...Welcome back, Harriet.',CU],
  ['register2',null,3.6,'',push,{label:'reg2'}],
  ['board',null,4.4,'',push,{label:'homework'}],
  ['wake','j',2.6,'Did I sleep?',cam(500,432,1.75),{label:'wake',perf:{j:'surprised'}}],
  ['wake','g',2.2,'Eleven minutes.',cam(730,432,1.75),{dir:{g:{gaze:'j'}}}],
  ['wake','j',2.6,'ELEVEN! That is a personal best!',cam(500,432,1.65),{perf:{j:'celebrate'}}],
  ['wake','m',2.8,'Same time next week? I could bring soup.',cam(845,424,1.6),{dir:{m:{gaze:'j'},j:{gaze:'m'}}}],
  ['wake','j',2.6,"I'd like that. I really would.",cam(615,424,1.55),{label:'like',dir:{j:{gaze:'m'}}}]
];
const tag=[
  ['empty',null,4.4,'',cam(640,370,1.05,660,430,1.4),{label:'empty'}],
  ['pupil',null,4,'',cam(640,360,1.05,640,356,1.2),{label:'pupil'}],
  ['pupil',null,4.4,'',cam(640,360,1.2,640,350,1.3),{label:'flare'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,50],[act1,72],[act2,92],[act3,71],[tag,15]];

function scenes(at){
  const T_=put('t',200,704,1.04,{z:500}),J=put('j',500,700,1.02,{z:501}),G2=put('g',730,700,1.02,{z:502}),M=put('m',960,700,1.02,{z:503});
  const desk=prop('desk',W.desk(),730,704,800);
  // Candles and frogs stay wherever the evening has put them.
  const candles=(lit={})=>['J','G','M'].flatMap((k,i)=>{const x=[572,800,1030][i];return [prop('candle'+k,W.candle(),x,504,820),...(lit[k]!=null?[prop('flame'+k,W.flame(),x,444,830,{start:lit[k]})]:[])]});
  const spots={frog1:[885,508],frog2:[668,508],frog3:[962,510],frog4:[450,508]};
  const frogAt={frog1:at.frog1,frog2:at.frog2,frog3:at.frog3,frog4:at.frog4};
  const frogs=()=>Object.entries(spots).flatMap(([id,[x,y]],i)=>[prop(id,W.frog({specs:false}),x,y,825,{start:frogAt[id]+.3,scale:.9}),prop('poof'+i,W.poof(),x,y-4,900,{start:frogAt[id],end:frogAt[id]+.8})]);
  const specs=prop('specs',W.glasses(),-1,-362,830,{ownerId:'g',scale:.82});
  const book=prop('book',W.textbook(),1106,462,830,{scale:.9});
  const props=(o={})=>[desk,...candles(o),...frogs(),specs,book];
  const lit={G:at.lit1,M:at.lit2};
  const room=(id,name,placements,p,o={})=>({id,name,...dusk,backdrop:W.classroom(),placements,props:p});
  const solo=(id,who,p=[])=>({id,name:'Close',...dusk,backdrop:W.classroom(),placements:[put(who,640,1130,2.4,{z:500})],props:p});
  const insert=(id,name,backdrop,p=[])=>({id,name,...dusk,backdrop,placements:[],props:p});
  const bigCandle=(p=[])=>[prop('wax',W.candle(),640,560,10,{scale:2.6}),...p];
  const late={G:0,M:0,J:at.blaze};
  return [
    {id:'outside',name:'Rowan Street',...night,backdrop:W.outside(),placements:[put('j',560,700,.82,{z:500,path:[{at:0,x:220,y:700},{at:at.outside+3.6,x:520,y:700}]})],props:[]},
    room('class','Room 4B',[T_,J,G2,M],props({G:at.lit1,M:at.lit2,J:at.spark})),
    {id:'specs',name:'Gus',...dusk,backdrop:W.classroom(),placements:[put('g',640,1130,2.4,{z:500})],props:[prop('specsBig',W.glasses(),-1,-362,830,{ownerId:'g',scale:.82})]},
    {id:'title',name:'Title card',...dusk,backdrop:W.title('Episode one: Show your working'),placements:[],props:[]},
    insert('candle','Nothing',W.tabletop(),bigCandle()),
    insert('spark','A very small light',W.tabletop(),bigCandle([prop('tiny',W.flame(.5),640,292,20,{start:at.spark+.7})])),
    room('mopIn','Floor',[put('t',420,704,1.04,{z:500}),put('c',920,700,1.02,{z:501})],[prop('mop',W.mop(),84,-185,830,{ownerId:'c'}),desk,...candles({G:at.lit1}),...frogs()]),
    {id:'cut',name:'Mrs. Crabbe, to camera',...dusk,backdrop:W.cupboard(),placements:[put('c',640,850,1.5,{z:500})],props:[]},
    solo('closeJ','j'),
    solo('closeM','m'),
    solo('closeT','t'),
    {id:'blaze',name:'A proper candle',...dusk,backdrop:W.classroom(),placements:[J,G2,M],props:[...props(late).filter(p=>p.id!=='flameJ'),prop('blaze',W.bigFlame(),578,446,840,{scale:.55,start:at.blaze+.5}),prop('motes',W.motes(),640,420,850,{start:at.blaze+1.2})]},
    room('sleep','Asleep',[{...J,rotation:-7},G2,M],[...props(late),prop('zzz',W.snooze(),505,330,900)]),
    room('office','Three names',[T_,G2,M,put('j',500,700,1.02,{z:501})],[...props(late),
      prop('frog5',W.frog(),0,-372,860,{ownerId:'t',scale:.75,start:at.frog5+.3}),prop('p5',W.poof(),200,330,900,{start:at.frog5,end:at.frog5+.8}),
      prop('frog6',W.frog(),-58,-280,861,{ownerId:'t',scale:.65,start:at.frog6+.3}),prop('p6',W.poof(),142,424,900,{start:at.frog6,end:at.frog6+.8})]),
    insert('register','The register',W.register([['CLASS REGISTER',38,'#3a2150'],['1.  Joy',40,'#2f5fa0'],['2.  Gus',40,'#2f5fa0'],['3.  Marta  (in full, underlined)',34,'#2f5fa0'],['4.  ____________',40,'#a3485a'],['(frog footprint: not accepted)',26,'#3f9a6a']])),
    room('crabbe','A fourth name',[T_,G2,put('c',960,700,1.02,{z:503})],[desk,...candles(late),specs,prop('mop',W.mop(),84,-185,830,{ownerId:'c'})]),
    insert('register2','Four names',W.register([['CLASS REGISTER',38,'#3a2150'],['1.  Joy',40,'#2f5fa0'],['2.  Gus',40,'#2f5fa0'],['3.  Marta  (in full, underlined)',34,'#2f5fa0'],['4.  Harriet Crabbe',44,'#a3485a'],['(second attempt)',28,'#7b8790']])),
    insert('board','Homework',W.board([['HOMEWORK',56,'#ffe08a'],['Tell one person',44],['one true thing.',44],['Out loud.',44],['Bring your frog if it goes wrong.',30,'#8ff0b4']])),
    room('wake','Awake',[J,G2,M],props(late)),
    {id:'empty',name:'After class',...night,backdrop:W.classroom(),placements:[],props:[desk,...candles({}),prop('f1',W.frog(),500,508,825),prop('f2',W.frog(),668,508,825),prop('f3',W.frog({specs:true}),915,510,826),prop('f4',W.frog(),420,508,826),prop('f5',W.frog(),1070,508,826)]},
    insert('pupil','One more student',W.tabletop(),[prop('wax',W.candle(),790,600,10,{scale:2.2}),prop('pupil',W.frog({specs:true}),480,600,20,{scale:2.8}),prop('late',W.flame(1.9),790,370,30,{start:at.flare+.6}),prop('m2',W.motes(),640,420,40,{start:at.flare+1.2})]),
    insert('black','Black',W.board([]))
  ].map(s=>s.id==='black'?{...s,backdrop:{version:1,width:1280,height:720,items:[{kind:'rect',x:0,y:0,w:1280,h:720,fill:'#000000'}]}}:s);
}
const looks=()=>{const s={j:{gaze:'t'},g:{gaze:'t'},m:{gaze:'t'},t:{gaze:'j'}};return {
  class:s,office:s,sleep:{g:{gaze:'j',emotion:'warm'},m:{gaze:'j'},j:{gaze:'none',emotion:'exhausted'}},
  blaze:{j:{gaze:'candleJ',emotion:'shy'},g:{gaze:'candleJ',emotion:'warm'},m:{gaze:'candleJ',emotion:'warm'}},
  wake:{j:{emotion:'warm'},g:{gaze:'j'},m:{gaze:'j',emotion:'warm'}},
  mopIn:{t:{gaze:'c'},c:{gaze:'t',handTarget:grip('mop','right',[8,30])}},crabbe:{t:{gaze:'c'},g:{gaze:'c'},c:{gaze:'t',handTarget:grip('mop','right',[8,30])}},cut:{c:{gaze:'camera'}},
  closeJ:{j:{gaze:'none',emotion:'shy'}},closeM:{m:{gaze:'none',emotion:'shy'}},closeT:{t:{gaze:'camera',emotion:'shy'}},specs:{g:{gaze:'camera'}},outside:{j:{gaze:'none'}}
}};

const make=()=>show.build({
  number:1,name:'Show Your Working',brief:'Three grown-up beginners learn that a spell runs on the truth, and a night class needs a fourth name to survive.',acts,
  scenes,looks:looks(),
  stance:{sleep:{j:'sit-bow'}},
  overlays:at=>[{type:'lower-third',start:at.cut+.5,duration:4,title:'Frogs removed tonight: 2',detail:'Caretaker, Rowan Street College'}],
  sound:(at,{q,bed})=>{
    bed('amb_outdoor_park',0,at.hello,.8);bed('music_mystery_pizzicato',.2,at.fib,.8,'music');
    bed('amb_studio_room',at.hello,at.black,.8);
    bed('music_mystery_pizzicato',at.title,at.boils,.8,'music');bed('music_mystery_pizzicato',at.crabbe,at.turn,.7,'music');
    bed('music_warm_pad',at.turn,at.fine,.7,'music');bed('music_warm_pad',at.may,at.blaze,.85,'music');
    bed('music_romantic_swell',at.blaze,at.blaze+5,.8,'music');bed('music_warm_pad',at.blaze+4.6,at.worry,.8,'music');
    bed('music_mystery_pizzicato',at.worry,at.failed,.7,'music');bed('music_warm_pad',at.failed,at.black,.8,'music');
    bed('amb_studio_room',at.black,300,.5);
    q('footsteps_walk',.5,{gain:.5});q('door_open_creak',at.hello-.7,{gain:.5});
    q('commercial_sparkle',at.specs+.3,{gain:.4});
    for(const [i,k] of ['frog1','frog2','frog3','frog4','frog5','frog6'].entries()){q('commercial_pop',at[k],{gain:.6});q('goose_honk',at[k]+.45,{gain:.15,duration:.5,pan:i%2?.3:-.3})}
    q('station_comedy_bumper',at.title,{gain:.5});
    q('gameshow_wrong',at.dud+.6,{gain:.25});
    q('fuse_burn',at.lit1,{gain:.4,duration:1.2});q('commercial_sparkle',at.lit1+.2,{gain:.5});
    q('door_open_creak',at.crabbe-.3,{gain:.45});
    q('commercial_sparkle',at.spark+.7,{gain:.35});
    q('fuse_burn',at.lit2+.2,{gain:.4,duration:1.4});q('commercial_sparkle',at.lit2+.4,{gain:.5});
    q('riser_short',at.blaze-.6,{gain:.35});q('commercial_sparkle',at.blaze+.6,{gain:.5});
    q('paper_rustle',at.reg,{gain:.5});q('paper_rustle',at.reg2,{gain:.5});
    q('light_switch',at.empty+.3,{gain:.5});q('commercial_sparkle',at.flare+.6,{gain:.55});q('commercial_pop',at.pupil+.4,{gain:.35});
  }
});
export default make;
