// LOW TIDE, episode one: "Above the Shells". Four castaways camp on the wrong side of
// a line of shells, and deliver a letter six years late.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,day,dusk,night,grip,reach} from '../kit.mjs';

const one=(x,z=1.7,y=382)=>{const h=640/z+2,c=Math.round(Math.min(1280-h,Math.max(h,x)));return cam(c,y,z,c,y-2,z+.04)};
const wide=cam(640,360,1,640,364,1.06),group=cam(580,372,1.1,580,374,1.15),CU=cam(640,330,1.25,640,326,1.36),ins=cam(640,360,1,640,352,1.12);
// Standing marks: Silas, Bette, Juno, Fennimore; Odile has the far right.
const S=one(250),B=one(450),J=one(660),F=one(880),Od=one(1060),SB=one(350,1.45),BJ=one(555,1.45),JF=one(770,1.45);

const cold=[
  ['wreck',null,4,'',cam(640,360,1.14,560,352,1.04),{label:'wreck'}],
  ['shore','s',2.6,'Nobody panic. I am a survival guide.',S,{label:'hello',perf:{s:'present'}}],
  ['shore','f',2.6,'You were selling sunglasses on the ferry.',F],
  ['shore','s',2.2,'Between expeditions.',S],
  ['shore','j',2.4,'The mail made it. All of it!',J,{perf:{j:'celebrate'}}],
  ['shore','f',2.6,'Wonderful. Can we drink the mail?',F],
  ['shore','b',3.4,'We can drink that cask. One day. Two, if nobody sings.',B,{label:'cask',perf:{b:'point'}}],
  ['shore','s',3.2,'Then rule one. Make camp at once, on soft, flat ground.',S,{perf:{s:'present'}}],
  ['shore','b',2.4,'Why is the soft flat ground wet?',B,{label:'wet'}],
  ['shore','s',1.6,'Dew.',S],
  ['shore','b',2,'At noon?',B],
  ['shore','s',2,'Confident dew.',one(250,1.75),{dir:{s:{emotion:'triumphant',gaze:'camera'}}}],
  ['crabwalk',null,4.2,'',ins,{label:'crab1'}],
  ['closeB','b',3,"That crab's moving house.",CU],
  ['title',null,4.2,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['camp',null,2.8,'',wide,{label:'camp'}],
  ['camp','s',2.6,'Behold. Shelter in under an hour.',SB,{perf:{s:'present'}}],
  ['camp','f',2.6,'I paid for a cabin. This is a salad.',F],
  ['camp','b',2.8,'Inventory. One cask. One pot. One spoon.',B],
  ['camp','s',2.6,'And one crate of possible supplies.',S,{perf:{s:'point'}}],
  ['camp','j',1.6,'No.',J,{label:'no'}],
  ['camp','f',2.8,'There could be food in there. Cookies!',F],
  ['camp','j',3.2,'Every one of those is somebody waiting.',J],
  ['camp','f',2.6,"Somebody's waiting for a hat catalogue?",F],
  ['camp','j',2.4,"You don't know their head.",JF,{perf:{j:'argue'}}],
  ['cutS','s',3.6,"I've survived a great many situations.",cam(640,360,1,640,362,1.08),{label:'cutS'}],
  ['cutS','s',3,'Mostly on video. Mostly to the end.',cam(640,362,1.12)],
  ['cutS',null,2,'',cam(640,362,1.16)],
  ['camp','s',3,"The book says: next, we find the island's secret.",S,{label:'bookSays'}],
  ['pages',null,4.2,'',ins,{label:'pages'}],
  ['camp','b',2.4,'That book is only knots.',B],
  ['camp','s',2.4,"It's Part One. Knots are first.",S,{dir:{s:{emotion:'nervous'}}}],
  ['shells','b',3.2,'See this line of shells? The sea drops those.',B,{label:'shells',perf:{b:'point'}}],
  ['shellsI',null,3,'',ins,{label:'shellsI'}],
  ['shells','f',2.4,'And where is the camp?',F],
  ['shells','b',1.8,'Under it.',B],
  ['shells','s',2.8,"That's an old line. Ancient.",S],
  ['shells','f',1.8,'How ancient?',F],
  ['shells','b',2,'Twelve hours.',B,{label:'twelve'}],
  ['shells','s',3,"We'll vote. Who wants to move my shelter?",SB,{dir:{s:{gaze:'b'}}}],
  ['shells',null,2.2,'',group,{label:'vote',perf:{b:'hands-up'}}],
  ['shells','s',2.6,'Motion fails. I vote twice. I have the book.',S]
];
const act2=[
  ['night',null,3.4,'',wide,{label:'night'}],
  ['night','f',2.2,'Why are my socks swimming?',F,{label:'socks'}],
  ['night','s',2,'Stay calm! It is only dew!',S,{perf:{s:'flail'}}],
  ['night','b',2,'Grab the water!',B,{label:'grab',perf:{b:'point'}}],
  ['night','j',2,'Grabbing the mail!',J,{perf:{j:'carry'}}],
  ['night','b',2,'THE WATER, Juno!',B,{perf:{b:'argue'}}],
  ['drift',null,4.4,'',cam(640,360,1.05,760,370,1.3),{label:'drift'}],
  ['night','f',2.6,"There goes Tuesday's drinking.",F,{label:'gone'}],
  ['night','b',2.8,'You saved bills over water.',BJ,{dir:{b:{gaze:'j',emotion:'angry'}}}],
  ['night','j',3,"They're not all bills. Some are birthdays.",J,{dir:{j:{gaze:'b',emotion:'nervous'}}}],
  ['night','f',2.8,'Can anyone here actually keep us alive?',F],
  ['night',null,2.4,'',S,{label:'hush',dir:{s:{gaze:'none',emotion:'shy'}}}],
  ['closeS','s',2.8,"I can't. I sell sunglasses.",CU,{label:'confess'}],
  ['closeS','s',3.4,'I bought the book to look good beside the rack.',CU],
  ['night','b',2.6,'...Can you tie things together?',B],
  ['night','s',2.4,'Twenty-six different ways.',S,{dir:{s:{emotion:'confident'}}}],
  ['night','b',3,"Then you're useful. Rope up the crate.",SB,{dir:{b:{gaze:'s',emotion:'warm'}}}],
  ['crabrock',null,4,'',ins,{label:'crab2'}],
  ['night','b',2,'Follow that crab.',B,{label:'follow',perf:{b:'point'}}],
  ['climb',null,4.2,'',wide,{label:'climb'}],
  ['ridge','j',2.4,'Is that... a roof?',J,{label:'roof',dir:{j:{gaze:'o'}}}],
  ['ridge','o',1.8,'No.',Od,{label:'odile'}],
  ['ridge','f',2.4,'Madam, we are shipwrecked.',F],
  ['ridge','o',3,'I saw. You camped below the shells.',Od],
  ['ridge','b',2.4,'We took a vote.',B,{dir:{b:{gaze:'s'}}}],
  ['ridge','f',3,'I can offer you a handsome sum for water.',F,{perf:{f:'present'}}],
  ['ridge','o',2.4,'And I would spend it where?',Od],
  ['ridge','o',3.4,'Six years. People wash up, people leave.',Od,{label:'six'}],
  ['ridge','o',2.8,"I've stopped learning names.",one(1060,1.75),{dir:{o:{gaze:'none',emotion:'deadpan'}}}]
];
const act3=[
  ['ridge','j',3,"That's all right. Mine's Juno. What's yours?",J,{label:'ask'}],
  ['ridge','o',2.2,'...Odile Marr.',Od],
  ['ridge',null,2.6,'',J,{label:'freeze',perf:{j:'surprised'},dir:{j:{emotion:'excited'}}}],
  ['envelope',null,4.4,'',ins,{label:'envelope'}],
  ['ridge','j',2.4,'I have a delivery for you.',JF,{label:'deliver',perf:{j:'present'}}],
  ['closeO',null,2.6,'',CU,{label:'see'}],
  ['ridge','o',2,"That's my daughter's hand.",Od,{label:'hand'}],
  ['letterI',null,6,'',ins,{label:'letterI'}],
  ['closeO','o',3.2,'"First Sunday of every month."',CU,{label:'read'}],
  ['closeO','o',3.6,'"If you want me, Mum, make smoke."',CU],
  ['closeO','o',2.8,"I've been putting my fires OUT.",CU,{label:'out'}],
  ['ridge','f',2.4,'What is today?',F,{label:'today'}],
  ['notches',null,3.8,'',ins,{label:'notches'}],
  ['signal','b',2.6,'First Sunday. Wood is soaked.',B,{label:'sunday'}],
  ['signal','s',2.4,'Stand back. Timber hitch!',S,{label:'hitch',perf:{s:'carry'}}],
  ['signal','f',3.2,'Burn these. Claim forms. Every one blank.',F,{label:'forms',perf:{f:'present'}}],
  ['signal','o',2.6,'Not enough. It needs more paper.',Od],
  ['signal',null,2.4,'',J,{label:'choose',dir:{j:{gaze:'none',emotion:'nervous'}}}],
  ['signal','j',3,"...Catalogues aren't waiting for anyone.",J,{label:'burn'}],
  ['signal','f',2,'What about their heads?',F],
  ['signal','j',2.2,"Don't. This is hard.",J,{dir:{j:{gaze:'f'}}}],
  ['blaze',null,4.6,'',cam(640,368,1.14,640,350,1),{label:'blaze'}],
  ['blaze','o',3,"Six years. What if she's given up?",cam(940,382,1.6),{label:'givenup'}],
  ['blaze','b',2.8,'Then someone would have written.',cam(450,382,1.6)],
  ['sail',null,4,'',cam(640,360,1,600,330,1.5),{label:'sail'}],
  ['blaze','o',2.4,"That's her. That's my girl!",cam(940,382,1.7),{label:'her',perf:{o:'celebrate'},dir:{o:{emotion:'excited'}}}],
  ['blaze','s',2.4,"We're saved! Twenty-six knots!",one(380,1.45),{perf:{s:'celebrate'}}]
];
const tag=[
  ['arrive',null,6,'',cam(640,360,1.04,700,366,1.16),{label:'arrive'}],
  ['arrive','f',2.8,'How many seats does that have?',cam(700,372,1.14,720,374,1.2),{label:'seats'}],
  ['arrive',null,3,'',cam(640,372,1.14,640,372,1.2),{label:'read1'}],
  ['arrive','s',2,'...One.',one(230,1.7),{label:'one'}],
  ['arrive',null,3.4,'',cam(640,372,1.1,640,372,1.22),{label:'stare'}],
  ['crabboat',null,4,'',cam(640,360,1.1,700,370,1.35),{label:'crab3'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,55],[act1,72],[act2,80],[act3,70],[tag,23]];

function scenes(at){
  const P=(id,x,o={})=>put(id,x,692,1.04,{z:500,...o});
  const four=()=>[P('s',250),P('b',450),P('j',660),P('f',880)];
  const five=()=>[P('s',230),P('b',420),P('j',640),P('f',850),P('o',1060,{z:501})];
  const sc=(id,name,light,backdrop,placements=[],props=[])=>({id,name,...light,backdrop,placements,props});
  const close=(id,a,light,backdrop)=>sc(id,'Close',light,backdrop,[put(a,640,1130,2.4,{z:500})]);
  const crate=(x=760,o={})=>prop('crate',W.crate(),x,704,600,o);
  const cask=(x=130)=>prop('cask',W.cask(),x,704,600);
  const book=()=>prop('book',W.book(),86,-190,830,{ownerId:'s',scale:.8});
  return [
    sc('wreck','The morning after',day,W.beach('day'),[],[crate(470,{scale:1.2}),prop('cask',W.cask(),770,640,610,{rotation:64}),prop('crab',W.crab(),980,600,620)]),
    sc('shore','The beach',day,W.beach('day'),four(),[cask(1070),crate(760,{scale:.9}),book()]),
    sc('crabwalk','A crab, leaving',day,W.shellInsert(),[],[prop('crab',W.crab(),560,640,600,{scale:3,path:[{at:at.crab1,x:560,y:650},{at:at.crab1+4,x:760,y:180}]})]),
    close('closeB','b',day,W.beach('day',{palmAt:180})),
    sc('title','Title card',day,W.title('Episode one: Above the shells')),
    sc('camp','Camp one',day,W.beach('day'),four(),[prop('shelter',W.shelter(),560,650,300,{scale:1.5}),cask(100),crate(1090),prop('pot',W.pot(),700,690,620),book()]),
    sc('cutS','Silas, to camera',day,W.beach('day',{palmAt:180}),[put('s',640,850,1.5,{z:500})]),
    sc('pages','Contents',day,W.card([['SURVIVE!  PART ONE',52,'#9c3d2a'],['1.  Knots',38],['2.  More knots',38],['3.  Knots for friends',38],['For water, fire and food, see Part Two.',28,'#6b7a8a']])),
    sc('shells','The line',day,W.beach('day'),four(),[crate(1090),cask(100),book()]),
    sc('shellsI','Shells',day,W.shellInsert()),
    sc('night','High water',night,W.beach('night',{shellLine:false}),four(),[
      prop('tide1',W.tide(610),640,704,700,{end:at.grab}),prop('tide2',W.tide(560),640,704,700,{start:at.grab,end:at.confess}),prop('tide3',W.tide(520),640,704,700,{start:at.confess}),
      prop('crate',W.crate(),-80,-150,830,{ownerId:'j',start:at.grab+1.6,scale:.75}),
      prop('cask',W.cask(),1070,650,720,{end:at.gone,path:[{at:at.grab,x:1070,y:650},{at:at.gone,x:1230,y:560}]})]),
    sc('drift','The cask leaves',night,W.beach('night',{shellLine:false,palmAt:180}),[],[prop('tide',W.tide(440),640,704,500),
      prop('cask',W.cask(),420,530,600,{scale:1.3,rotation:28,path:[{at:at.drift,x:420,y:540},{at:at.drift+1.4,x:620,y:515},{at:at.drift+2.8,x:830,y:520},{at:at.drift+4.4,x:1080,y:480}]})]),
    close('closeS','s',night,W.beach('night',{shellLine:false,palmAt:1150})),
    sc('crabrock','The crab knows',night,W.shellInsert({wet:true}),[],[prop('crab',W.crab(),640,600,600,{scale:2.6,path:[{at:at.crab2,x:420,y:640},{at:at.crab2+3.8,x:900,y:190}]})]),
    sc('climb','Uphill',dusk,W.rock('night'),[put('b',330,692,.95,{z:503,path:[{at:at.climb,x:120,y:700},{at:at.climb+4,x:660,y:692}]}),put('j',200,696,.95,{z:502,path:[{at:at.climb,x:-20,y:700},{at:at.climb+4,x:470,y:696}]}),put('s',100,700,.95,{z:501,path:[{at:at.climb,x:-160,y:700},{at:at.climb+4,x:290,y:700}]})],[prop('crab',W.crab(),500,670,800,{path:[{at:at.climb,x:420,y:680},{at:at.climb+4,x:920,y:600}]})]),
    sc('ridge','The high ground',day,W.rock('dawn'),five(),[crate(120,{scale:.9}),prop('letter',W.letter(),86,-188,830,{ownerId:'j',start:at.deliver,end:at.see}),prop('letterO',W.letter(),-84,-188,830,{ownerId:'o',start:at.see})]),
    sc('envelope','The address',day,W.card([['TO:  ODILE MARR',56],['The Little Island',38],['(the one that goes under)',32],['If found. Please find her.',38,'#9c3d2a']],{band:'#e8563f',w:800,h:400})),
    close('closeO','o',day,W.rock('dawn')),
    sc('letterI','The letter',day,W.card([['Mum,',42],['I sail past on the first Sunday',38],['of every month, until you answer.',38],['If you want me, make smoke.',42,'#9c3d2a'],['Ines',36],['(postmarked six years ago)',26,'#6b7a8a']],{h:460})),
    sc('notches','Count the notches',day,W.card([["ODILE'S WALL",36,'#6b4128'],['||||  ||||  ||||  ||||  ||||  ||||',42],['SUNDAY  the  3rd',60],['(the first one this month)',34,'#9c3d2a']],{paper:'#d8b48a',band:'#8a5a3a'})),
    sc('signal','Building the signal',dusk,W.rock('gold'),five(),[prop('wood',W.woodpile(),1190,660,620,{scale:.8}),prop('forms',W.forms(),84,-190,830,{ownerId:'f',start:at.forms}),prop('hats',W.catalogue(),84,-190,830,{ownerId:'j',start:at.burn}),prop('rope',W.rope(),86,-188,830,{ownerId:'s',start:at.hitch})]),
    sc('blaze','Smoke',dusk,W.rock('gold'),[P('s',230),P('j',560),P('b',420),P('o',940,{z:501}),P('f',1100)].map(p=>p),[prop('fire',W.fire(),750,668,450),prop('smoke',W.smoke(),750,520,440,{scale:1.3})]),
    sc('sail','On the horizon',dusk,W.beach('gold',{sail:true,shellLine:false,palmAt:1150})),
    sc('arrive','The rescue',dusk,W.beach('gold'),[P('s',150),P('b',300),P('j',450),P('f',600),P('o',750,{z:501})],[
      prop('boat',W.rowboat(),1110,560,450,{path:[{at:at.arrive,x:1250,y:440},{at:at.arrive+4.5,x:1030,y:600}]}),prop('tide',W.tide(640),640,704,700)]),
    sc('crabboat','First aboard',dusk,W.beach('gold',{palmAt:180}),[],[prop('boat',W.rowboat(),700,640,450,{scale:1.5}),prop('tide',W.tide(590),640,704,500),
      prop('crab',W.crab(),430,600,800,{scale:1.6,path:[{at:at.crab3,x:340,y:650},{at:at.crab3+1.6,x:520,y:560},{at:at.crab3+2.8,x:640,y:405}]})]),
    sc('black','Cut to black',night,black())
  ];
}
const hold=(p,h='right')=>({handTarget:grip(p,h,[0,0])});
const looks={
  shore:{s:{gaze:'b',...hold('book')},b:{gaze:'s'},j:{gaze:'f',emotion:'excited'},f:{gaze:'j'}},
  closeB:{b:{gaze:'camera',emotion:'suspicious'}},
  camp:{s:{gaze:'f',...hold('book')},b:{gaze:'s'},j:{gaze:'f'},f:{gaze:'j'}},
  cutS:{s:{gaze:'camera',emotion:'confident'}},
  shells:{s:{gaze:'b',...hold('book')},b:{gaze:'f'},j:{gaze:'b'},f:{gaze:'b',emotion:'suspicious'}},
  night:{s:{gaze:'b',emotion:'nervous'},b:{gaze:'j',emotion:'impatient'},j:{gaze:'b',emotion:'nervous'},f:{gaze:'b',emotion:'angry'}},
  closeS:{s:{gaze:'camera',emotion:'shy'}},
  ridge:{s:{gaze:'o'},b:{gaze:'o'},j:{gaze:'o',emotion:'warm'},f:{gaze:'o'},o:{gaze:'j'}},
  closeO:{o:{gaze:'camera',emotion:'shy'}},
  signal:{s:{gaze:'o',...hold('rope')},b:{gaze:'o',emotion:'nervous'},j:{gaze:'o'},f:{gaze:'o'},o:{gaze:'b'}},
  blaze:{s:{gaze:'o',emotion:'excited'},j:{gaze:'o'},b:{gaze:'o',emotion:'warm'},o:{gaze:'b',emotion:'nervous'},f:{gaze:'o'}},
  arrive:{s:{gaze:'f',emotion:'nervous'},b:{gaze:'boat',emotion:'deadpan'},j:{gaze:'boat'},f:{gaze:'boat',emotion:'suspicious'},o:{gaze:'boat',emotion:'warm'}}
};

const make=()=>show.build({
  number:1,name:'Above the Shells',brief:'Four castaways, one day of water, one crate of mail, and an island that shrinks.',acts,scenes,looks,
  overlays:at=>[
    {type:'lower-third',start:at.wreck+.4,duration:3.2,title:'Somewhere off the ferry route',detail:'Water remaining: one day'},
    {type:'lower-third',start:at.cutS+.3,duration:3.2,title:'Expedition leader',detail:'Expeditions led: this one'}
  ],
  sound(at,{q,bed}){
    bed('water_slosh',0,at.title,.45,'ambience');bed('wind_breeze',0,at.night,.6);bed('music_warm_pad',0,at.hello+3,.8,'music',{fadeOut:.6});
    bed('music_mystery_pizzicato',at.hello+3,at.wet,.7,'music',{fadeOut:.2});bed('music_suspense_pulse',at.crab1,at.title,.5,'music',{fadeOut:.1});
    q('music_fanfare_short',at.title+.2,{kind:'music',gain:.65});
    bed('music_mystery_pizzicato',at.camp,at.cutS,.75,'music',{fadeOut:.2});q('fabric_rustle',at.camp+.3,{gain:.45});
    bed('music_warm_pad',at.cutS,at.bookSays,.5,'music',{fadeOut:.2});bed('music_mystery_pizzicato',at.bookSays,at.shells,.7,'music',{fadeOut:.2});
    q('paper_rustle',at.pages,{gain:.45});bed('water_slosh',at.shells,at.night,.45,'ambience');bed('music_suspense_pulse',at.shells,at.twelve,.45,'music',{fadeOut:.15});
    q('music_comedy_punctuation',at.twelveEnd,{kind:'music',gain:.55});bed('music_mystery_pizzicato',at.twelveEnd+1,at.night,.6,'music',{fadeOut:.2});
    bed('wind_storm',at.night,at.climb,.4);bed('water_slosh',at.night,at.climb,.6,'ambience');bed('music_suspense_pulse',at.night,at.confess,.6,'music',{fadeOut:.3});
    q('water_splash',at.grab+.3,{gain:.45});q('music_sad_trombone',at.gone,{kind:'music',gain:.45});
    bed('music_warm_pad',at.confess,at.crab2,.7,'music',{fadeOut:.3});bed('music_mystery_pizzicato',at.crab2,at.roof,.7,'music',{fadeOut:.2});
    for(let i=0;i<6;i++)q('footstep_gravel',at.climb+.3+i*.6,{gain:.4});
    bed('wind_breeze',at.climb,at.black,.65);bed('music_suspense_pulse',at.roof,at.six,.4,'music',{fadeOut:.3});bed('music_warm_pad',at.six,at.freeze,.65,'music',{fadeOut:.2});
    q('riser_short',at.freeze,{gain:.3});q('paper_rustle',at.envelope,{gain:.45});bed('music_warm_pad',at.envelope,at.today,.85,'music',{fadeOut:.3});q('paper_tear',at.hand+1.6,{gain:.35});
    bed('music_suspense_pulse',at.today,at.choose,.55,'music',{fadeOut:.15});bed('music_warm_pad',at.choose,at.blaze,.6,'music',{fadeOut:.3});
    q('whoosh_slow',at.blaze,{gain:.45});bed('sizzle_pan',at.blaze,at.sail,.3,'sfx');bed('music_suspense_pulse',at.blaze,at.sail,.4,'music',{fadeOut:.3});
    q('music_romantic_swell',at.sail,{kind:'music',gain:.75});bed('music_warm_pad',at.sail,at.seats,.7,'music',{fadeOut:.2});
    bed('water_slosh',at.sail,at.black,.45,'ambience');q('music_jazz_sting',at.one+1.4,{kind:'music',gain:.55});
    bed('music_mystery_pizzicato',at.crab3,at.black,.7,'music',{fadeOut:.2});q('water_splash',at.crab3+2.8,{gain:.35});q('music_comedy_punctuation',at.black+.1,{kind:'music',gain:.55});
  }
});
export default make;
