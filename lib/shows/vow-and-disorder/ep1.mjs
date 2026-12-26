// VOW AND DISORDER, episode one: "Two Planners, One Tent". A bride and a groom each hire a
// wedding planner without telling the other, and the planners have history.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,day,dusk,night,grip,reach} from '../kit.mjs';

// m at 420, r at 860, Mrs. Bett behind the pole.
const wide=cam(640,360,1,640,364,1.06),two=cam(640,376,1.25),mC=cam(420,384,1.75),rC=cam(860,384,1.75),bC=cam(640,384,1.75);
const jC=cam(400,384,1.75),tC=cam(880,384,1.75),couple=cam(640,384,1.5);
const CU=cam(640,330,1.25,640,326,1.36),ins=cam(640,360,1,640,350,1.14);
const cold=[
  ['ext',null,3.4,'',cam(640,360,1,640,340,1.18),{label:'ext'}],
  ['arriveM','m',2.6,'Nine a.m. Marquee. On schedule.',mC,{label:'nine'}],
  ['arriveM','m',3,'Sage here. White there. Nobody improvise.',cam(420,384,1.6,420,384,1.7)],
  ['arrive','r',2.4,'Good MORNING, beautiful tent!',rC,{label:'rafi',perf:{r:'celebrate'}}],
  ['arrive','m',1.6,'No.',mC],
  ['arrive','r',2,'Margot.',rC],
  ['arrive','m',2,'Rafi. You have the wrong field.',mC],
  ['arrive','r',2.8,"I have a wedding at two. In this marquee.",rC],
  ['arrive','m',2.8,"I have a wedding at two. In this marquee.",mC,{perf:{m:'point'}}],
  ['bett','b',3,"It's my marquee. I rented it to you both.",two,{label:'bett'}],
  ['bett','m',1.8,'For which couple?',mC],
  ['bett','b',2,'June and Teo.',bC,{label:'names'}],
  ['bett','m',1.8,'June hired me.',mC],
  ['bett','r',1.8,'Teo hired me.',rC],
  ['bett',null,2.6,'',two,{label:'stare',dir:{m:{gaze:'r',emotion:'nervous'},r:{gaze:'m',emotion:'nervous'}}}],
  ['bett','b',3,'Lovely. Two deposits.',bC,{label:'deposits'}],
  ['title',null,4.2,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['split',null,3,'',wide,{label:'split'}],
  ['split','m',2.8,'Down the middle. Your chaos stops at the tape.',mC],
  ['split','r',2.6,'My chaos has a lovely side of the tent.',rC],
  ['split','m',2.2,'Your side has the leak.',mC],
  ['split','r',2.4,'What leak?',rC],
  ['split','m',2.6,'I checked. I always check.',cam(420,384,1.65,420,384,1.75),{label:'check'}],
  ['split','r',2.6,'You used to check on me.',rC,{label:'used',dir:{r:{emotion:'shy'}}}],
  ['split',null,2,'',mC,{label:'nope',dir:{m:{gaze:'none',emotion:'shy'}}}],
  ['split','m',2,'Eight minutes behind. Move.',mC,{perf:{m:'point-left'}}],
  ['june','j',3,'Margot! Is it calm? Teo loves calm.',jC,{label:'june'}],
  ['june','m',2.6,'Extremely calm. Aggressively calm.',cam(640,384,1.6)],
  ['june','j',3.2,'He mustn\'t know I hired you. It\'s his present.',jC],
  ['teo','t',3,'Rafi! Is it LOUD? June loves loud.',tC,{label:'teo',perf:{t:'celebrate'}}],
  ['teo','r',2.6,'There is a drum. There are two drums.',cam(640,384,1.6)],
  ['teo','t',3,"Don't tell her about you. You're her present.",tC],
  ['pair','r',2.4,'They each bought the other a wedding.',two,{label:'pair',dir:{r:{gaze:'m'}}}],
  ['pair','m',2,'That is the problem.',mC],
  ['pair','r',2.2,'That is so romantic.',rC,{dir:{r:{emotion:'warm'}}}],
  ['pair','m',2.4,'It is two weddings in one tent.',mC,{perf:{m:'argue'}}],
  ['pair','r',2.6,'So we tell them.',rC],
  ['pair','m',3,'And be the planner who spoiled the surprise? You first.',mC],
  ['pair','r',1.8,'...No, you.',rC],
  ['cakes',null,3.4,'',cam(640,390,1.1,640,400,1.25),{label:'cakes'}],
  ['cakes','b',2.8,'Two cakes. One table. I charge per leg.',cam(640,384,1.4)],
  ['bettCut','b',3.6,'Forty-one years I have hired out that tent.',cam(640,360,1,640,360,1.06),{label:'bettCut'}],
  ['bettCut','b',2.8,'The tent always wins.',cam(640,362,1.14)],
  ['bettCut',null,1.8,'',cam(640,362,1.18)]
];
const act2=[
  ['clock','m',2.8,'One forty. Sage aisle, now.',mC,{label:'clock'}],
  ['clock','r',2.6,'One forty. Drum aisle, now.',rC],
  ['clock','m',2.8,'You cannot have an aisle. I have the aisle.',mC,{perf:{m:'argue'}}],
  ['clock','r',3,'It is a TENT. It can have two aisles.',rC,{perf:{r:'argue'}}],
  ['clock','b',2.4,'Hear that?',bC,{label:'hear',dir:{m:{gaze:'b'},r:{gaze:'b'}}}],
  ['clock',null,2,'',two,{label:'rumble',dir:{m:{gaze:'none',emotion:'nervous'},r:{gaze:'none',emotion:'nervous'}}}],
  ['storm',null,3.6,'',cam(640,360,1.12,640,350,1),{label:'storm'}],
  ['pole','m',2.6,'The pole is going! Grab it!',two,{label:'grab'}],
  ['pole','r',2,'Got it!',two],
  ['pole','m',1.8,"Don't let go.",cam(560,384,1.75)],
  ['pole','r',2.4,"I wasn't the one who let go.",cam(720,384,1.75),{label:'letgo'}],
  ['pole',null,2.2,'',two,{dir:{m:{gaze:'r',emotion:'shy'},r:{gaze:'m'}}}],
  ['pole','m',2.6,'Last August. You mean the dance.',cam(560,384,1.75)],
  ['pole','r',3.4,'You said "after the chairs." I stacked two hundred chairs.',cam(720,384,1.65),{label:'chairs'}],
  ['pole','r',2.6,'Then I looked up and you were gone.',cam(720,384,1.65,720,382,1.75)],
  ['pole','m',3,'I was at the east door. You said east door.',cam(560,384,1.75)],
  ['pole','r',2.6,"It's a tent. It has four doors.",cam(720,384,1.75)],
  ['pole','m',3,'I know that NOW. I waited fifty minutes.',cam(560,384,1.65,560,382,1.75),{label:'fifty'}],
  ['pole',null,2.6,'',two,{label:'soft',dir:{m:{gaze:'r',emotion:'warm'},r:{gaze:'m',emotion:'shy'}}}],
  ['pole','r',2.4,'...You waited?',cam(720,384,1.75)],
  ['pole','m',2.4,'It was on the schedule.',cam(560,384,1.75),{label:'sched',dir:{m:{gaze:'none'}}}],
  ['wallCut','m',3.4,'I do not have feelings on a Saturday.',cam(640,360,1,640,360,1.06),{label:'wallCut'}],
  ['wallCut','m',3,'Saturdays are fully booked.',cam(640,362,1.14)],
  ['wallCut',null,2,'',cam(640,362,1.18)],
  ['wet','j',2.8,'Teo? Why are you here? Why is there a drum?',jC,{label:'wet'}],
  ['wet','t',2.8,'June? Why is there... so much beige?',tC],
  ['wet','j',2,'It\'s sage. It\'s for YOU.',jC,{perf:{j:'argue'}}],
  ['wet','t',2.2,'The drum is for YOU!',tC,{perf:{t:'argue'}}],
  ['wet','j',2.6,'I hate drums.',cam(400,384,1.65,400,382,1.75),{label:'hate',dir:{j:{emotion:'exhausted'}}}],
  ['wet','t',2.6,'I fall asleep near sage.',cam(880,384,1.65,880,382,1.75),{dir:{t:{emotion:'exhausted'}}}],
  ['wet',null,2.4,'',couple,{label:'beat'}]
];
const act3=[
  ['mend','j',2.8,'You hired a whole drummer. For me.',jC,{label:'mend',dir:{j:{emotion:'warm'}}}],
  ['mend','t',2.8,'You planned a nap-coloured wedding. For me.',tC,{dir:{t:{emotion:'warm'}}}],
  ['mend','j',2.4,'Do you still want to marry me?',jC],
  ['mend','t',2.2,'In any colour.',cam(880,384,1.65,880,382,1.75)],
  ['plan','m',2.6,'Right. One wedding. New schedule.',mC,{label:'plan'}],
  ['plan','r',2.4,'One drum. Played gently.',rC],
  ['plan','m',2,'Sage, with marigolds.',mC],
  ['plan','r',2.6,'Marigolds, with a plan.',rC,{dir:{r:{emotion:'warm'}}}],
  ['plan','m',2,"...Hold this. Don't read it.",mC,{label:'hold'}],
  ['read',null,2.4,'',rC,{label:'readit'}],
  ['sheet',null,4.4,'',ins,{label:'sheet'}],
  ['under',null,4.6,'',cam(640,360,1.04,640,340,1.18),{label:'under'}],
  ['read','r',2.8,'"Eleven forty. Dance with R."',rC,{label:'quote'}],
  ['read','r',2,'"If."',cam(860,384,1.75)],
  ['read','m',2.6,'The tape was there for a reason.',mC,{label:'reason',dir:{m:{emotion:'nervous'}}}],
  ['read','r',2.6,'Margot. This is laminated.',rC],
  ['read','m',2.6,'I laminate things I mean.',cam(420,384,1.65,420,382,1.75),{label:'mean',dir:{m:{emotion:'shy'}}}],
  ['read',null,2.8,'',two,{label:'look'}],
  ['wed','b',3,'Two o\'clock. I am licensed. It came with the tent.',bC,{label:'wed'}],
  ['wed','j',2,'I do.',cam(470,384,1.7)],
  ['wed','t',2,'I do. Gently.',cam(810,384,1.7)],
  ['wed','b',2.6,'Then you are married. Mind the guy ropes.',bC,{label:'married'}],
  ['cheer',null,4,'',cam(640,370,1.2,640,360,1),{label:'cheer'}]
];
const tag=[
  ['late',null,3,'',cam(640,360,1.12,640,346,1),{label:'late'}],
  ['dance','r',2.4,"It's eleven forty.",cam(720,384,1.65),{label:'eleven'}],
  ['dance','m',2.6,'You may have one song.',cam(560,384,1.65)],
  ['dance',null,4,'',cam(640,384,1.4,640,380,1.6),{label:'dance'}],
  ['dance','b',3,'Lovely. Next Saturday I rented it to you both again.',wide,{label:'again'}],
  ['dance','m',2,'Same couple?',cam(560,384,1.7)],
  ['dance','b',2.8,'Two couples.',cam(960,384,1.75),{label:'twoC'}],
  ['dance','m',2.4,'...Dibs on the dry side.',cam(560,384,1.6,560,382,1.75),{label:'dibs'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,56],[act1,70],[act2,82],[act3,67],[tag,25]];

function scenes(at){
  const M=(x=420,o={})=>put('m',x,698,1.04,{z:501,...o}),R_=(x=860,o={})=>put('r',x,700,1.04,{z:502,...o});
  const J=(x=400,o={})=>put('j',x,700,1.04,{z:503,...o}),Te=(x=880,o={})=>put('t',x,700,1.04,{z:504,...o});
  const B=(x=640,o={})=>put('b',x,672,1,{z:495,...o});
  const board=prop('board',W.clipboard(),-84,-190,830,{ownerId:'m'});
  const flowers=prop('flowers',W.bouquet(),86,-196,830,{ownerId:'r'});
  const tent=(id,name,placements,props=[],o={})=>({id,name,...day,backdrop:W.marquee(o),placements,props});
  const insert=(id,name,art,props=[])=>({id,name,...day,backdrop:art,placements:[],props});
  const divider=[prop('tapeline',W.tapeLine(),640,704,300),prop('post',W.ribbon(),640,704,310)];
  const cakes=[prop('trestle',W.trestle(),640,704,700),prop('cakeA',W.cakeSage(),490,578,710),prop('cakeB',W.cakeGold(),790,578,710)];
  const sheetRows=[['THE SCHEDULE  -  MARGOT',34,'#5f7f64'],['2:00   Vows',36],['6:00   Dinner',36],['10:00  Chairs',36]];
  return [
    insert('ext','The field',W.field()),
    tent('arriveM','Sage and on time',[M()],[board]),
    tent('arrive','Enter Rafi',[M(),R_(860,{path:[{at:at.rafi,x:1140,y:700},{at:at.rafi+1.6,x:860,y:700}]})],[board,flowers]),
    tent('bett','The landlady',[M(),R_(),B()],[board,flowers]),
    insert('title','Title card',W.title()),
    tent('split','The line',[M(),R_()],[board,flowers,...divider,prop('pail',W.bucket(),1090,664,520)]),
    tent('june','The bride',[J(400),M(820,{flip:false})],[board,...divider.slice(0,0)]),
    tent('teo','The groom',[R_(430),Te(880)],[flowers]),
    tent('pair','Romantic, or a problem',[M(),R_()],[board,flowers]),
    tent('cakes','Two cakes',[B(640,{z:400})],cakes),
    {id:'bettCut',name:'Mrs. Bett, to camera',...day,backdrop:W.vanCorner(),placements:[put('b',640,850,1.5,{z:500})],props:[]},
    tent('clock','One forty',[M(),R_(),B(640,{z:495})],[board,flowers]),
    insert('storm','Weather',W.field({rain:true,lights:true})),
    tent('pole','Holding it up',[M(560),R_(722)],[prop('pole',W.pole(),640,704,900),prop('pail',W.bucket(),1000,664,520)],{wet:true,split:false}),
    {id:'wallCut',name:'Margot, to camera',...day,backdrop:W.planWall(),placements:[put('m',640,850,1.5,{z:500})],props:[]},
    tent('wet','Both halves',[J(400),Te(880)],[prop('pail',W.bucket(),640,664,520)],{wet:true}),
    tent('mend','In any colour',[J(400),Te(880)],[prop('heart',W.heart(),640,330,600,{start:at.mend+8})],{wet:true,split:false,joined:true}),
    tent('plan','New schedule',[M(),R_()],[prop('board',W.clipboard(),-84,-190,830,{ownerId:'m',end:at.hold+1.2}),prop('boardR',W.clipboard(),-84,-190,830,{ownerId:'r',start:at.hold+1.2}),flowers],{split:false,joined:true}),
    tent('read','The tape',[M(),R_()],[prop('boardR',W.clipboard(),-84,-190,830,{ownerId:'r'})],{split:false,joined:true}),
    insert('sheet','The schedule',W.card([...sheetRows,['11:00  Lights down',36]],{h:470}),[prop('tape',W.tape(),640,430,40)]),
    insert('under','Under the tape',W.card([...sheetRows,['11:00  Lights down',36],['11:40  Dance with R.  (if)',44,'#c4475c']],{h:470}),[prop('tapeOff',W.tape(),640,440,40,{scale:1,path:[{at:at.under+.5,x:640,y:440},{at:at.under+1.9,x:1220,y:160}],end:at.under+1.9})]),
    tent('wed','Two o\'clock',[J(470),Te(810),B(640,{z:495})],[],{split:false,joined:true}),
    tent('cheer','Married',[M(230),J(480),Te(800),R_(1050),B(640,{z:400})],[prop('heart',W.heart(),640,230,600)],{split:false,joined:true}),
    {id:'late',name:'That night',...night,backdrop:W.field({dusk:true}),placements:[],props:[]},
    {id:'dance',name:'Eleven forty',...dusk,backdrop:W.marquee({split:false,joined:true,night:true,pole:false}),placements:[
      M(575,{path:[{at:at.dance,x:575,y:698},{at:at.dance+1.3,x:600,y:698},{at:at.dance+2.7,x:555,y:698},{at:at.dance+4,x:585,y:698}]}),
      R_(705,{path:[{at:at.dance,x:705,y:700},{at:at.dance+1.3,x:730,y:700},{at:at.dance+2.7,x:685,y:700},{at:at.dance+4,x:715,y:700}]}),B(960)],
      props:[prop('lampL',W.lantern(),330,330,400),prop('lampR',W.lantern(),1120,330,400)]},
    {id:'black',name:'Cut to black',...night,backdrop:black(),placements:[],props:[]}
  ];
}
const bd={handTarget:grip('board','left',[0,40])},fl={handTarget:grip('flowers','right',[0,40])};
const boardR={handTarget:grip('boardR','left',[0,40])};
const looks={
  arriveM:{m:{gaze:'board',...bd}},
  arrive:{m:{gaze:'r',emotion:'suspicious',...bd},r:{gaze:'m',emotion:'warm',...fl}},
  bett:{m:{gaze:'b',...bd},r:{gaze:'b',...fl},b:{gaze:'m'}},
  split:{m:{gaze:'r',emotion:'impatient',...bd},r:{gaze:'m',...fl}},
  june:{j:{gaze:'m'},m:{gaze:'j',emotion:'confident',...bd}},
  teo:{r:{gaze:'t',emotion:'confident',...fl},t:{gaze:'r',emotion:'excited'}},
  pair:{m:{gaze:'r',emotion:'nervous',...bd},r:{gaze:'m',...fl}},
  cakes:{b:{gaze:'camera'}},bettCut:{b:{gaze:'camera'}},
  clock:{m:{gaze:'r',emotion:'angry',...bd},r:{gaze:'m',emotion:'impatient',...fl},b:{gaze:'camera'}},
  pole:{m:{gaze:'r',emotion:'nervous',handTarget:reach(636,455,'right')},r:{gaze:'m',emotion:'nervous',handTarget:reach(644,425,'left')}},
  wallCut:{m:{gaze:'camera',emotion:'deadpan'}},
  wet:{j:{gaze:'t',emotion:'nervous'},t:{gaze:'j',emotion:'nervous'}},
  mend:{j:{gaze:'t'},t:{gaze:'j'}},
  plan:{m:{gaze:'r',emotion:'confident',...bd},r:{gaze:'m',emotion:'confident',...fl}},
  read:{m:{gaze:'r',emotion:'shy'},r:{gaze:'boardR',emotion:'warm',...boardR}},
  wed:{j:{gaze:'t',emotion:'warm'},t:{gaze:'j',emotion:'warm'},b:{gaze:'camera'}},
  cheer:{m:{gaze:'r',emotion:'warm'},r:{gaze:'m',emotion:'warm'},j:{gaze:'t',emotion:'excited'},t:{gaze:'j',emotion:'excited'},b:{gaze:'camera'}},
  dance:{m:{gaze:'r',emotion:'warm',handTarget:reach(645,470,'right')},r:{gaze:'m',emotion:'warm',handTarget:reach(645,470,'left')},b:{gaze:'m'}}
};
const stance={cheer:{j:'celebrate',t:'celebrate',r:'celebrate'}};

const make=()=>{
  const e=show.build({
    number:1,name:'Two Planners, One Tent',brief:'A bride and a groom each hire a planner for the same marquee.',acts,scenes,looks,stance,
    overlays:at=>[
      {type:'lower-third',start:at.ext+.3,duration:2.8,title:'Saturday',detail:'Low Meadow. Rain: unlikely.'},
      {type:'lower-third',start:at.bettCut+.3,duration:3,title:'Tent hire, 41 years',detail:'Refunds given: none'},
      {type:'lower-third',start:at.wallCut+.3,duration:3,title:'Planner, sage side',detail:'Feelings scheduled: 0'}
    ],
    sound(at,{q,bed}){
      bed('amb_outdoor_park',0,at.title,.75);bed('music_warm_pad',0,at.rafi,.6,'music',{fadeOut:.2});
      q('whistle_blow',at.rafi,{gain:.2,duration:.6});bed('music_mystery_pizzicato',at.rafi+1,at.names,.75,'music',{fadeOut:.2});
      q('music_suspense_stab',at.stare,{kind:'music',gain:.35});q('glass_clink',at.deposits,{gain:.35});
      q('music_jazz_sting',at.title+.2,{kind:'music',gain:.75});
      bed('amb_outdoor_park',at.title,at.storm,.65);bed('music_mystery_pizzicato',at.split,at.used,.75,'music',{fadeOut:.2});
      bed('music_warm_pad',at.used,at.june,.6,'music',{fadeOut:.2});bed('music_mystery_pizzicato',at.june,at.bettCut,.7,'music',{fadeOut:.2});
      q('fabric_rustle',at.june,{gain:.4});q('impact_thud',at.teo,{gain:.3});q('plate_clink',at.cakes+.5,{gain:.4});
      bed('music_warm_pad',at.bettCut,at.clock,.5,'music',{fadeOut:.2});
      bed('music_suspense_pulse',at.clock,at.hear,.55,'music',{fadeOut:.1});q('thunder_roll',at.rumble,{gain:.4,duration:3});
      bed('rain_heavy',at.storm,at.letgo,.6,'ambience',{fadeOut:.5});bed('rain_light',at.letgo,at.plan,.75,'ambience',{fadeOut:.6});
      q('impact_crash',at.grab-.5,{gain:.25,duration:1});bed('music_suspense_pulse',at.storm,at.letgo,.6,'music',{fadeOut:.2});
      bed('music_warm_pad',at.chairs,at.wallCut,.75,'music',{fadeOut:.3});
      bed('music_mystery_pizzicato',at.wet,at.hate,.65,'music',{fadeOut:.1});
      bed('music_warm_pad',at.mend,at.readit,.75,'music',{fadeOut:.3});
      bed('amb_banquet_hall',at.plan,at.late,.55);
      q('paper_rustle',at.sheet,{gain:.45});q('paper_tear',at.under+.5,{gain:.45});
      q('music_romantic_swell',at.under+1.6,{kind:'music',gain:.75});bed('music_warm_pad',at.quote,at.wed,.6,'music',{fadeOut:.2});
      q('music_fanfare_short',at.married+1,{kind:'music',gain:.55});q('crowd_cheer',at.cheer,{gain:.4});q('crowd_applause_small',at.cheer+1.5,{gain:.35});
      bed('wind_breeze',at.late,at.black,.6);bed('music_warm_pad',at.late,at.again,.85,'music',{fadeOut:.15});
      q('music_comedy_punctuation',at.blackEnd-2.4,{kind:'music',gain:.6});
    }
  });
  return e;
};
export default make;
