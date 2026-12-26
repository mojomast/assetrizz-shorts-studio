// HARD SWEEP, episode one: "The Last Stone". A bus driver gets signed up to save a curling club.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,day,dusk,night,grip} from '../kit.mjs';

const CU=cam(640,330,1.25,640,326,1.36),full=cam(640,360,1,640,364,1.06),top=cam(640,360,1,700,340,1.08);
const L=cam(430,384,1.75),Rt=cam(850,384,1.75),two=cam(640,384,1.4),one=x=>cam(x,384,1.75);
const cold=[
  ['flash',null,4,'',top,{label:'flash'}],
  ['flash','g',2.6,'Sweep! SWEEP!',top,{offscreen:true}],
  ['flash',null,3,'',cam(760,330,1.1,800,320,1.2),{label:'short'}],
  ['lost',null,3,'',cam(640,360,1,640,350,1.08),{label:'lost'}],
  ['town',null,3.4,'',cam(640,360,1.14,620,350,1),{label:'town'}],
  ['flood','w',3.4,'Morning, ice. You look terrible.',cam(560,400,1.3),{label:'flood'}],
  ['flood','w',3,"Don't take it personally. So do I.",cam(560,384,1.6)],
  ['door','c',2.8,'Nadine. Council voted last night.',two,{label:'door'}],
  ['door','n',2,'On the roof?',one(500)],
  ['door','c',3,'On the building. It becomes storage lockers.',one(780)],
  ['notice',null,4.4,'',cam(640,360,1,640,350,1.12),{label:'notice'}],
  ['door','n',2.8,'"Unless Pinch Lake wins a match at District."',one(500),{dir:{n:{gaze:'none'}}}],
  ['door','c',2.8,'You would need a team. Do you have a team?',one(780)],
  ['door','n',2.4,'I drive a school bus, Celeste.',one(500)],
  ['door','g',2.4,'She has a team!',cam(300,384,1.7),{label:'burst',perf:{g:'celebrate'}}],
  ['door','n',1.8,'I do not.',one(500),{dir:{n:{gaze:'g'}}}],
  ['door','g',3,'I signed us up this morning. You are skip.',two,{label:'skip'}],
  ['closeN','n',2.8,'Gus. I have not thrown a stone in nine years.',CU],
  ['title',null,4.2,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['bakery','g',3,'A curling team needs four people.',two,{label:'bakery'}],
  ['bakery','n',1.6,'We have two.',one(480)],
  ['bakery','g',2.8,'We have one and a half. You keep saying no.',one(800)],
  ['bakery','p',2.6,'Hi. Is this where the hope is free?',cam(1010,384,1.7),{label:'priya'}],
  ['bakery','g',2,'New pharmacist! Ever curled?',one(800)],
  ['bakery','p',3.2,"I've read about it. Forty pages. Some diagrams.",cam(1010,384,1.7),{perf:{p:'think'}}],
  ['bakery','g',2,"You're our lead.",one(800),{perf:{g:'point'}}],
  ['bakery','p',2.4,'Is that good? It sounds good.',cam(1010,384,1.75)],
  ['bus','n',3,'Tilly. Last stop was ten minutes ago.',two,{label:'bus'}],
  ['bus','t',2.6,"I know. It's quiet on here.",one(800)],
  ['bus','n',2.2,"Your mom's working late?",one(450)],
  ['bus','t',1.8,'Every night.',one(800),{dir:{t:{gaze:'none'}}}],
  ['bus',null,2.4,'',cam(640,384,1.35),{label:'offer'}],
  ['bus','n',2.6,'You any good with a broom?',one(450),{dir:{n:{gaze:'t',emotion:'warm'}}}],
  ['bus','t',2.6,"Is this a chore or a team?",one(800)],
  ['bus','n',2,'Honestly? Both.',one(450),{dir:{n:{emotion:'warm'}}}],
  ['bus','t',1.8,"...Okay. I'm in.",one(800),{label:'in',dir:{t:{emotion:'warm'}}}],
  ['icehouse','n',3,'We need a coach, Walt.',two,{label:'coach'}],
  ['icehouse','w',1.8,'You need ice.',one(800)],
  ['icehouse','n',2,'We need both.',one(450)],
  ['icehouse','w',3.2,"I make ice. I don't make promises.",cam(800,384,1.65,800,382,1.78)],
  ['icehouse','g',2.4,'There is pie in this for you.',cam(280,384,1.7),{label:'pie',perf:{g:'present'}}],
  ['icehouse',null,2.4,'',cam(800,384,1.75),{dir:{w:{gaze:'loaf'}}}],
  ['icehouse','w',2,'...Practice is at five.',one(800)],
  ['gusCut','g',4,'Nadine was the best skip this lake ever had.',cam(640,360,1,640,360,1.06),{label:'gusCut'}],
  ['gusCut','g',3.6,"Then one night she wasn't. We don't mention it.",cam(640,362,1.1)],
  ['gusCut','g',2.4,"I've mentioned it nine times today.",cam(640,362,1.14),{dir:{g:{emotion:'nervous'}}}]
];
const act2=[
  ['practice','w',3,'Lead throws first. Sweepers listen to the skip.',cam(640,372,1.15),{label:'practice'}],
  ['practice','p',3.2,'Ten degrees left, two point one metres a second.',one(420),{perf:{p:'think'}}],
  ['practice','w',2,'Or you could just throw it.',one(1080)],
  ['pThrow',null,3.8,'',cam(600,455,1.15,700,460,1.2),{label:'pthrow'}],
  ['pTop',null,3.4,'',top,{label:'ptop'}],
  ['pTop','p',2,'Oh. That was in the middle.',cam(820,320,1.15),{offscreen:true}],
  ['pTop','w',2,'...Huh.',cam(880,300,1.3),{offscreen:true}],
  ['brooms','g',3.2,'So then my cousin, who is not a doctor, says...',cam(420,384,1.6),{label:'brooms'}],
  ['brooms','t',2,'Gus. The stone left.',one(700)],
  ['brooms','g',1.8,'Without me?',one(420),{perf:{g:'surprised'}}],
  ['snap',null,2.8,'',cam(640,380,1.25),{label:'snap'}],
  ['snap','t',2.4,'I broke it. Am I off the team?',one(640),{dir:{t:{emotion:'nervous'}}}],
  ['snap','w',3.4,'Nobody sweeps hard enough to break one. Keep her.',cam(900,384,1.7)],
  ['waltCut','w',3.6,'Ice remembers everything you do to it.',cam(640,360,1,640,360,1.06),{label:'waltCut'}],
  ['waltCut','w',2.8,'People should be so lucky.',cam(640,362,1.14)],
  ['warm','p',3.2,'The book says the skip throws last.',cam(330,384,1.65),{label:'warm'}],
  ['warm','n',2.8,"Not this skip. Priya, you'll throw last.",one(560)],
  ['warm','p',2.6,"I've been curling for six days.",cam(330,384,1.7)],
  ['warm','g',2.2,'She has a point, Nad.',cam(780,384,1.7)],
  ['warm','n',2.6,'My arm quits on the last one. You saw it.',one(560),{perf:{n:'argue'}}],
  ['warm','w',2.8,'Nine years you have been blaming that arm.',cam(1000,384,1.65),{label:'arm'}],
  ['warm','n',2.4,'Whose arm should I blame?',one(560),{dir:{n:{gaze:'w'}}}],
  ['warm',null,3.2,'',cam(1000,384,1.65,1000,380,1.8),{label:'quiet',dir:{w:{gaze:'none',emotion:'shy'}}}],
  ['warm','w',1.8,'...Ice needs flooding.',cam(1000,384,1.75)],
  ['lockup','t',3,'You know what you tell us on the bus?',two,{label:'lockup'}],
  ['lockup','n',2,'Sit down?',one(470)],
  ['lockup','t',3.4,'"Look where you\'re going, not where you were."',cam(790,384,1.65,790,382,1.75)],
  ['lockup','n',2.4,"I got that off a mud flap.",one(470)],
  ['lockup','t',2.2,"It's still true.",one(790)],
  ['lockup',null,2.6,'',cam(470,384,1.6,470,380,1.8),{label:'decide',dir:{n:{gaze:'none'}}}],
  ['lockup','n',2.2,"...Fine. I'll throw last.",one(470),{dir:{n:{emotion:'confident'}}}]
];
const act3=[
  ['match','c',2.8,'Good luck, Pinch Lake. I mean that.',cam(980,384,1.6),{label:'match'}],
  ['match','n',2,'You want us to lose.',one(380)],
  ['match','c',3.2,'I want a locker. I also want a good game.',cam(980,384,1.7)],
  ['board',null,3.2,'',cam(640,360,1,640,350,1.08),{label:'board'}],
  ['house',null,3,'',top,{label:'house'}],
  ['huddle','g',2.8,'Their stone is sitting right on the button.',two,{label:'huddle',perf:{g:'point'}}],
  ['huddle','p',2.8,'You have to stop closer than that. By anything.',one(800)],
  ['huddle','n',2,'No pressure, then.',one(530)],
  ['huddle','w',2.8,"Ice is slow on the left. I'd know.",cam(1040,384,1.7)],
  ['hackS',null,3.6,'',cam(420,440,1.35,420,430,1.5),{label:'hack'}],
  ['closeN','n',2.6,'Look where you are going.',CU,{label:'look'}],
  ['deliver',null,3,'',cam(480,450,1.3,620,455,1.15),{label:'release'}],
  ['run','n',2.4,"Wait... wait...",cam(640,384,1.15),{offscreen:true,label:'run'}],
  ['run','g',2,"It's heavy! It's light!",cam(690,384,1.17)],
  ['run','n',2,'HARD! SWEEP HARD!',cam(750,384,1.19),{offscreen:true,label:'hard'}],
  ['run','t',2,'SWEEPING!',cam(820,384,1.21),{label:'sweeping'}],
  ['final','g',2,'Off! Off!',cam(720,320,1.12),{offscreen:true,label:'final'}],
  ['final',null,3.8,'',cam(820,310,1.2,900,292,1.5),{label:'creep'}],
  ['final',null,3,'',cam(900,292,1.6),{label:'stop'}],
  ['measure','c',2.4,"That's too close to call.",cam(800,384,1.5),{label:'measure'}],
  ['measure','w',2,'Not for me.',cam(450,384,1.75)],
  ['gap',null,3.6,'',cam(640,360,1,640,340,1.12),{label:'gap'}],
  ['measure','w',3,'Pinch Lake. By the width of a quarter.',cam(450,384,1.65),{label:'verdict'}],
  ['win','t',2,'WE WON?',cam(640,384,1.5),{label:'win',perf:{t:'celebrate',g:'celebrate',p:'celebrate'}}],
  ['win','c',3,'Well thrown. I will store my boat elsewhere.',cam(1040,384,1.65),{perf:{c:'bow'}}],
  ['win','g',2.8,'Nine years, Nad! Ten mentions today!',cam(330,384,1.6),{perf:{g:'celebrate'}}],
  ['win','n',2.4,"...My arm didn't quit.",cam(520,384,1.7,520,382,1.8),{label:'arm2',perf:{n:'warm'},dir:{n:{gaze:'none',emotion:'warm'}}}]
];
const tag=[
  ['late',null,4,'',cam(640,366,1.05,520,376,1.35),{label:'late'}],
  ['book',null,6,'',cam(640,360,1,640,350,1.14),{label:'book'}],
  ['ask','n',2.2,'Walt? What are you reading?',two,{label:'ask'}],
  ['ask',null,2.4,'',cam(780,384,1.6),{label:'close'}],
  ['ask','w',2.6,'...Old ice.',cam(780,384,1.75)],
  ['ask','n',2.6,"Next match is Saturday. Don't be late.",cam(500,384,1.7),{dir:{n:{emotion:'warm'}}}],
  ['alone',null,3.4,'',cam(780,384,1.5,780,378,1.8),{label:'alone'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,58],[act1,72],[act2,83],[act3,64],[tag,23]];

const GR=[0,28];
function scenes(at){
  const sc=(id,name,backdrop,placements=[],props=[],o=dusk)=>({id,name,...o,backdrop,placements,props});
  const p=(id,x,o={})=>put(id,x,692,o.scale??1.04,{z:500,...o});
  // A broom in an actor's hand. swing animates it; flip points the pad to the left.
  const br=(owner,o={})=>prop('broom_'+owner,W.broom(o.pad??W_PAD[owner],!!o.swing),o.flip?-84:84,-190,520,{ownerId:owner,...(o.flip?{flip:true}:{}),...o.extra});
  const close=(id)=>sc('close'+id.toUpperCase(),'Close',W.rink(),[put(id,640,1130,2.4,{z:500})]);
  const red=W.stone('#b8372f');
  const path=(...k)=>k.map(([t,x,y])=>({at:t,x,y}));
  const run=[at.run,at.final];
  const sweeper=(id,off)=>put(id,330+off,545,1.0,{z:id==='g'?500:490,path:[{at:run[0],x:330+off,y:545},{at:run[1],x:720+off,y:545}]});
  return [
    sc('flash','Nine winters ago',W.sheet(),[],[
      prop('yel',W.puck('#2f6f9f'),930,268,300),
      prop('short',W.puck(),120,330,310,{path:path([at.flash+1,120,330],[at.short+1,600,306],[at.short+2.8,668,302])})],night),
    sc('lost','Final score',W.board({pinch:'5',vail:'6',note:'DISTRICT FINAL, NINE WINTERS AGO'}),[],[],night),
    sc('town','Pinch Lake',W.town(),[],[],day),
    sc('flood','Dawn',W.rink(),[put('w',300,692,1.04,{z:500,path:path([at.flood,260,692],[at.floodEnd+3,600,692])})],[br('w',{pad:'#6d7b8a'})],day),
    sc('door','The front door',W.door(),[p('g',300),p('n',500),p('c',780)],[prop('bread',W.bread(),84,-190,520,{ownerId:'g'})],day),
    sc('notice','The notice',W.card([['TOWN OF PINCH LAKE',30,'#14284b'],['The curling hall will be SOLD',42],['January 1 (storage lockers).',34],['UNLESS a Pinch Lake rink',34,'#b8372f'],['wins one match at District.',34,'#b8372f'],['District: December 28.',28,'#7b8790']]),[],[],day),
    close('n'),
    sc('title','Title card',W.title('Episode one: The last stone'),[],[],night),
    sc('bakery','The bakery',W.bakery(),[p('n',480),p('g',800),put('p',1180,692,1.02,{z:502,path:path([at.priya-1,1200,692],[at.priya+1,1010,692])})],[prop('bread2',W.bread(),-84,-190,520,{ownerId:'g'}),prop('rx',W.paper(),-70,-200,530,{ownerId:'p'})],day),
    sc('bus','Bus 14',W.bus(),[p('n',450),p('t',800)],[],dusk),
    sc('icehouse','The ice maker',W.rink(),[p('g',280),p('n',470),p('w',800)],[br('w',{pad:'#6d7b8a'}),prop('loaf',W.bread(),96,-214,520,{ownerId:'g',start:at.pie-.1})],day),
    sc('gusCut','Gus, to camera',W.bakery(),[put('g',640,850,1.5,{z:500})],[],day),
    sc('practice','Practice',W.rink(),[p('p',420),p('n',640),p('g',820),p('t',950),p('w',1100)],[br('p'),br('g'),br('t'),br('w',{pad:'#6d7b8a'})]),
    sc('pThrow','Priya throws',W.rink(),[put('p',260,640,1.02,{z:500,rotation:14})],[prop('hk',W.hack(),130,652,300),
      prop('ps',red,390,648,600,{path:path([at.pthrow+.8,390,648],[at.pthrowEnd,1000,624])})]),
    sc('pTop','On the button',W.sheet(),[],[prop('pp',W.puck(),360,292,310,{path:path([at.ptop,360,292],[at.ptop+2.8,896,292])})]),
    sc('brooms','Sweeping talk',W.rink(),[p('g',420),p('t',700)],[br('g'),br('t',{swing:true}),prop('gone',red,800,650,600,{path:path([at.brooms,760,650],[at.brooms+4,1180,630])})]),
    sc('snap','Snap',W.rink(),[p('t',640),p('w',900)],[br('t',{swing:true,extra:{end:at.snap+1.6}}),prop('broke',W.snapped(),84,-190,520,{ownerId:'t',start:at.snap+1.6}),br('w',{pad:'#6d7b8a'})]),
    sc('waltCut','Walt, to camera',W.rink(),[put('w',640,850,1.5,{z:500})],[],day),
    sc('warm','The warm room',W.warmroom(),[p('p',330),p('n',560),p('g',780),p('w',1000)],[prop('mug',W.mug(),82,-190,520,{ownerId:'g'}),prop('notes',W.paper(),-76,-200,520,{ownerId:'p'})],night),
    sc('lockup','Locking up',W.warmroom(),[p('n',470),p('t',790)],[prop('mug2',W.mug(),-82,-190,520,{ownerId:'n'})],night),
    sc('match','District, match one',W.rink(),[p('n',380),p('p',210),p('c',980)],[br('n'),br('c',{flip:true,pad:'#2f6f9f'})],day),
    sc('board','Scoreboard',W.board(),[],[],day),
    sc('house','The house',W.sheet(),[],[prop('v1',W.puck('#2f6f9f'),948,292,310),prop('v2',W.puck(),786,200,300),prop('v3',W.puck('#2f6f9f'),1036,420,300),prop('v4',W.puck(),600,380,300)]),
    sc('huddle','Huddle',W.rink(),[p('g',270),p('n',530),p('p',800),p('w',1040)],[br('g'),br('n'),br('p'),br('w',{pad:'#6d7b8a'})]),
    sc('hackS','In the hack',W.rink(),[put('n',300,640,1.06,{z:500,rotation:14})],[prop('hk',W.hack(),170,652,300),prop('hs',red,450,650,600)]),
    sc('deliver','Release',W.rink(),[put('n',300,640,1.06,{z:500,rotation:16,path:path([at.release,300,640],[at.release+1.8,440,640])})],[prop('hk',W.hack(),170,652,300),
      prop('ds',red,450,650,600,{path:path([at.release,450,650],[at.release+1.8,590,650],[at.releaseEnd,900,644])})]),
    sc('run','Sweeping',W.rink(),[sweeper('g',190),sweeper('t',390)],[br('g',{flip:true,swing:true}),br('t',{flip:true,swing:true}),
      prop('rs',red,330,555,600,{path:path([run[0],330,555],[run[1],720,555])})]),
    sc('final','The last stone',W.sheet(),[],[prop('v1',W.puck('#2f6f9f'),948,292,300),prop('v2',W.puck(),786,190,300),prop('v4',W.puck(),600,390,300),
      prop('last',W.puck(),300,292,320,{path:path([at.final,330,292],[at.creep,640,292],[at.stop-.4,862,292])})]),
    sc('measure','The measure',W.rink(),[p('w',450),p('c',800),p('n',250),p('t',1020)],[br('w',{pad:'#6d7b8a'}),br('n')]),
    sc('gap','By a quarter',W.sheet(),[],[prop('g1',W.puck(),600,292,300,{scale:2.6}),prop('g2',W.puck('#2f6f9f'),860,292,300,{scale:2.6}),prop('q',W.coin(),730,292,320,{scale:1.1,start:at.gap+1.4})]),
    sc('win','Pinch Lake wins',W.rink(),[p('g',330),p('n',520),p('t',690),p('p',860),p('c',1040)],[br('g'),br('c',{flip:true,pad:'#2f6f9f'})],day),
    sc('late','After',W.warmroom(),[p('w',780)],[prop('nb',W.notebook(),-84,-200,520,{ownerId:'w'})],night),
    sc('book',"Walt's notebook",W.card([["ICE LOG.  SHEET 2.",30,'#2f6f9f'],['District final, nine winters ago.',34],['Flooded late. Left a ridge',40],['at the hog line.',40],['Her arm was fine.',52,'#b8372f'],['- W.',30]]),[],[],night),
    sc('ask','Lights out',W.warmroom(),[put('n',300,692,1.04,{z:501,path:path([at.ask,260,692],[at.ask+1.4,500,692])}),p('w',780)],[prop('nb',W.notebook(),-84,-200,520,{ownerId:'w'})],night),
    sc('alone','Walt',W.warmroom(),[p('w',780)],[prop('nb',W.notebook(),-84,-200,520,{ownerId:'w'})],night),
    sc('black','Cut to black',black(),[],[],night)
  ];
}
const W_PAD={n:'#b8372f',g:'#f2b134',p:'#2f6f9f',t:'#3f9a6c',w:'#6d7b8a',c:'#2f6f9f'};
const hold=(a,hand='right')=>({handTarget:grip('broom_'+a,hand,GR)});
const nb={handTarget:grip('nb','left',[0,0])};
const looks={
  flood:{w:{gaze:'none',...hold('w')}},
  door:{g:{gaze:'n',handTarget:grip('bread','right',[0,28])},n:{gaze:'c'},c:{gaze:'n'}},
  closeN:{n:{gaze:'camera',emotion:'nervous'}},
  bakery:{n:{gaze:'g'},g:{gaze:'n',emotion:'excited',handTarget:grip('bread2','left',[0,28])},p:{gaze:'g',handTarget:grip('rx','left',[0,20])}},
  bus:{n:{gaze:'t',emotion:'warm'},t:{gaze:'n'}},
  icehouse:{g:{gaze:'w'},n:{gaze:'w'},w:{gaze:'n',...hold('w')}},
  gusCut:{g:{gaze:'camera',emotion:'warm'}},waltCut:{w:{gaze:'camera',emotion:'deadpan'}},
  practice:{p:{gaze:'w',...hold('p')},n:{gaze:'p'},g:{gaze:'p',...hold('g')},t:{gaze:'p',...hold('t')},w:{gaze:'p',...hold('w')}},
  pThrow:{p:{gaze:'ps',emotion:'nervous'}},
  brooms:{g:{gaze:'t',...hold('g')},t:{gaze:'g',...hold('t')}},
  snap:{t:{gaze:'w',...hold('t')},w:{gaze:'t',...hold('w')}},
  warm:{p:{gaze:'n',handTarget:grip('notes','left',[0,20])},n:{gaze:'p',emotion:'nervous'},g:{gaze:'n',emotion:'neutral',handTarget:grip('mug','right',[0,28])},w:{gaze:'n'}},
  lockup:{n:{gaze:'t',handTarget:grip('mug2','left',[0,28])},t:{gaze:'n',emotion:'warm'}},
  match:{n:{gaze:'c',emotion:'suspicious',...hold('n')},p:{gaze:'c'},c:{gaze:'n',...hold('c','left')}},
  huddle:{g:{gaze:'n',emotion:'nervous',...hold('g')},n:{gaze:'p',...hold('n')},p:{gaze:'n',...hold('p')},w:{gaze:'n',...hold('w')}},
  hackS:{n:{gaze:'hs',emotion:'nervous'}},deliver:{n:{gaze:'ds',emotion:'confident'}},
  run:{g:{gaze:'rs',emotion:'excited',...hold('g','left')},t:{gaze:'rs',emotion:'confident',...hold('t','left')}},
  measure:{w:{gaze:'c',...hold('w')},c:{gaze:'w',emotion:'nervous'},n:{gaze:'w',...hold('n')},t:{gaze:'w'}},
  win:{g:{gaze:'n',emotion:'triumphant',...hold('g')},n:{gaze:'g',emotion:'warm'},t:{gaze:'n',emotion:'excited'},p:{gaze:'n',emotion:'warm'},c:{gaze:'n',emotion:'warm',...hold('c','left')}},
  late:{w:{gaze:'nb',emotion:'shy',...nb}},ask:{n:{gaze:'w'},w:{gaze:'n',emotion:'nervous',...nb}},alone:{w:{gaze:'none',emotion:'shy',...nb}}
};
const stance={pThrow:{p:'deliver'},hackS:{n:'deliver'},deliver:{n:'deliver'}};
const key=(t,left,right,head=0)=>({at:t,left_wrist:left,right_wrist:right,head_angle:head});
const extraMotions=[{id:'deliver',name:'Down in the hack',duration:4,loop:true,keys:[key(0,[-80,-120],[190,-230],4),key(.5,[-86,-124],[196,-236],4),key(1,[-80,-120],[190,-230],4)]}];

const make=()=>show.build({
  number:1,name:'The Last Stone',brief:'A bus driver must win one curling match or her town sells the ice.',acts,scenes,looks,stance,extraMotions,
  overlays:at=>[
    {type:'lower-third',start:at.flash+.3,duration:3,title:'Nine winters ago',detail:'District final. Last stone.'},
    {type:'lower-third',start:at.town+.3,duration:2.8,title:'Pinch Lake',detail:'Pop. 1,140. Two sheets of ice.'},
    {type:'lower-third',start:at.gusCut+.3,duration:3.2,title:'Second stone, first mouth',detail:'Baker. 4 a.m. starts.'},
    {type:'lower-third',start:at.waltCut+.3,duration:3,title:'Ice maker, 46 years',detail:'Has never once said "good job"'},
    {type:'lower-third',start:at.match+.2,duration:2.6,title:'District, match one',detail:'December 28'},
    {type:'lower-third',start:at.late+.4,duration:3,title:'That night',detail:'Lights mostly off'}
  ],
  sound(at,{q,bed}){
    bed('amb_arena_crowd',0,at.town,.5);bed('music_suspense_pulse',0,at.short+2.6,.7,'music',{fadeOut:.2});
    q('crowd_groan',at.short+2.6,{gain:.45});bed('amb_studio_room',at.short+2.6,at.town,.6);
    bed('wind_breeze',at.town,at.flood,.6);bed('music_warm_pad',at.town,at.door,.7,'music',{fadeOut:.4});
    bed('amb_studio_room',at.flood,at.door,.6);bed('wind_breeze',at.door,at.title,.55);
    bed('music_mystery_pizzicato',at.door,at.notice,.55,'music',{fadeOut:.2});q('paper_rustle',at.notice,{gain:.4});bed('music_suspense_pulse',at.notice,at.burst,.45,'music',{fadeOut:.2});
    q('door_open_creak',at.burst-.3,{gain:.35});q('music_suspense_stab',at.skip+2,{kind:'music',gain:.35});
    q('music_fanfare_short',at.title+.2,{kind:'music',gain:.6});bed('amb_studio_room',at.title,at.bus,.6);
    bed('music_mystery_pizzicato',at.bakery,at.bus,.75,'music',{fadeOut:.3});q('oven_timer_beep',at.bakery+.4,{gain:.3});q('door_open_creak',at.priya-.8,{gain:.35});
    bed('amb_studio_room',at.bus,at.match,.65);bed('music_warm_pad',at.bus,at.coach,.65,'music',{fadeOut:.3});
    bed('music_mystery_pizzicato',at.coach,at.gusCut,.65,'music',{fadeOut:.2});bed('music_warm_pad',at.gusCut,at.practice,.55,'music',{fadeOut:.3});
    bed('music_rock_1994_theme',at.practice,at.waltCut,.55,'music',{fadeOut:.4});
    q('water_slosh',at.pthrow+.8,{gain:.3,duration:3});q('impact_thud',at.ptop+2.8,{gain:.3});q('impact_crash',at.snap+1.6,{gain:.3,duration:1});
    bed('music_warm_pad',at.waltCut,at.warm,.6,'music',{fadeOut:.3});bed('music_mystery_pizzicato',at.warm,at.arm,.55,'music',{fadeOut:.15});
    bed('wind_breeze',at.arm,at.lockup,.45);bed('music_warm_pad',at.lockup,at.match,.75,'music',{fadeOut:.3});q('cup_set_down',at.decide,{gain:.35});
    bed('amb_arena_crowd',at.match,at.late,.55);bed('music_news_bed',at.match,at.huddle,.5,'music',{fadeOut:.2});
    bed('music_suspense_pulse',at.huddle,at.release,.7,'music',{fadeOut:.2});bed('water_slosh',at.release,at.stop,.35,'sfx');
    q('riser_long',at.run,{gain:.35});q('crowd_oooh',at.creep+1,{gain:.4});q('impact_thud',at.stop,{gain:.25});
    bed('music_suspense_pulse',at.measure,at.verdict,.55,'music',{fadeOut:.1});q('glass_clink',at.gap+1.4,{gain:.35});
    q('crowd_cheer',at.win,{gain:.45});q('music_fanfare_short',at.win+.2,{kind:'music',gain:.7});bed('music_warm_pad',at.win+2,at.late,.75,'music',{fadeOut:.4});
    bed('wind_breeze',at.late,at.black,.6);q('paper_rustle',at.book,{gain:.45});bed('music_warm_pad',at.late,at.book+1,.65,'music',{fadeOut:.3});
    bed('music_suspense_pulse',at.book+2,at.ask,.45,'music',{fadeOut:.3});q('door_open_creak',at.ask,{gain:.35});bed('music_warm_pad',at.ask,at.black,.7,'music',{fadeOut:.4});
    q('light_switch',at.alone+1.6,{gain:.5});q('music_jazz_sting',at.blackEnd-2.4,{kind:'music',gain:.5});
  }
});
export default make;
