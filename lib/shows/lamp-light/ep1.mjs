// LAMP LIGHT, episode one: "The Ship That Stayed Out". A keeper has until sunrise to bring home
// a ship that has been circling for three years, and learns why it will not come in.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {cam,prop,put,night,dusk,grip} from '../kit.mjs';

const wide=cam(640,360,1,640,364,1.06),aC=cam(400,384,1.7),gC=cam(870,384,1.7),mC=cam(376,384,1.7),pC=cam(904,390,1.7),
  two=cam(635,386,1.42),left=cam(450,388,1.45),right=cam(880,386,1.6),still=cam(640,360,1,640,354,1.1);
const CU=cam(640,330,1.25,640,326,1.36);
const cold=[
  ['ext',null,3.2,'',cam(640,360,1.12,520,320,1.25),{label:'ext'}],
  ['ext','m',3,'From the top of Gannet Rock, to anyone still awake...',cam(520,320,1.25,500,310,1.3),{offscreen:true}],
  ['ext','m',2.4,'...and any ship still lost...',cam(500,310,1.3,480,300,1.4),{offscreen:true}],
  ['room','m',2.8,"IT'S LAMP LIGHT! With your keeper, Augusta Pell!",wide,{label:'intro',perf:{m:'celebrate'},dir:{m:{gaze:'camera'}}}],
  ['room','a',2.6,"Thank you. Please. There's only two of you.",aC,{label:'thanks'}],
  ['room','a',3,'Big week. I polished the lens. Then I told it all about it.',aC],
  ['room','a',2.6,'The tide is in. The tide is out. Pick a lane!',aC,{perf:{a:'shrug'}}],
  ['room','m',1.6,'HA!',mC,{label:'ha',perf:{m:'laugh'}}],
  ['room','a',3,'I tried dating again. My closest match is a buoy.',aC],
  ['room','a',2.6,'It ended. He kept bobbing the question.',left],
  ['room','m',1.8,'...Ha.',mC,{label:'ha2'}],
  ['room','p',2,'Augusta. The ship is back.',pC,{label:'ship'}],
  ['room','a',1.6,'Same one?',aC,{dir:{a:{gaze:'p',emotion:'nervous'}}}],
  ['sea',null,3,'',cam(560,380,1.1,520,400,1.3),{label:'sea1'}],
  ['room','p',2.8,'Three years. Round and round. Never comes in.',pC],
  ['room','p',3.4,'The Coast Office says if it is not in by sunrise...',pC],
  ['room','p',3,'...they switch off your lamp. And your show.',cam(904,390,1.7,904,388,1.78),{label:'threat'}],
  ['closeA','a',2.8,'Then tonight, we bring that ship home.',CU,{label:'vow'}],
  ['title',null,4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['harbour','a',3,'Captain! The harbour is two hundred yards to your left.',aC,{label:'hail',perf:{a:'point-left'}}],
  ['no',null,3,'',still,{label:'no'}],
  ['harbour','a',2.2,"Fine. We'll do the show AT him.",aC],
  ['harbour','m',3,'I could play something that sounds like a harbour.',mC],
  ['harbour','a',2,'What does a harbour sound like?',aC],
  ['harbour',null,3,'',mC,{label:'squeeze',perf:{m:'dance'}}],
  ['cyril','a',3.4,'My first guest has named nine thousand waves. Cyril Fane!',wide,{label:'cyril',perf:{a:'present'}}],
  ['cyril','a',2,'How do you name a wave?',aC],
  ['cyril','c',1.6,'Quickly.',gC],
  ['cyril','c',3,'You get six seconds before it is a puddle.',gC],
  ['cyril','a',2,'Any famous ones?',aC],
  ['cyril','c',3,'Gerald. Gerald was enormous. He took a pier.',gC,{label:'gerald'}],
  ['cyril','a',2.4,'Do you two keep in touch?',aC],
  ['cyril',null,2,'',gC,{label:'pause',dir:{c:{gaze:'none'}}}],
  ['cyril','c',3,"No. That's the thing about Gerald.",cam(870,384,1.7,870,380,1.78),{dir:{c:{gaze:'none'}}}],
  ['cyril','a',2,"...I'm so sorry.",aC,{dir:{a:{emotion:'shy'}}}],
  ['cyril','c',3,'They all break. Every one. I write to them anyway.',gC],
  ['cyril','c',3,'I have run out of names. I am on Also Gerald.',gC],
  ['wind','p',2,'Augusta. Wind the lamp.',pC,{label:'wind'}],
  ['wind','a',2.4,'Not now, Pip. The owl is opening up.',aC],
  ['wind','c',3.4,'My book is called Nine Thousand Goodbyes. It is a comedy.',right,{label:'book',perf:{c:'present'}}],
  ['next',null,3.4,'',still,{label:'next'}],
  ['wind','p',2.4,'He wants to know what happens next.',pC],
  ['wind','a',2.6,'Is it me, or is that ship interested?',aC,{dir:{a:{emotion:'suspicious'}}}],
  ['mossCut','m',3.2,'I am the announcer. I am also the band.',cam(640,360,1,640,362,1.08),{label:'mossCut'}],
  ['mossCut','m',2.6,'She pays me in soup.',cam(640,362,1.1)],
  ['mossCut',null,2.2,'',cam(640,362,1.14)]
];
const act2=[
  ['nerida','n',2.8,'DO YOU PEOPLE KNOW WHAT TIME IT IS?',cam(870,384,1.6),{label:'nerida',perf:{n:'argue'}}],
  ['nerida','a',2.4,'A surprise guest! Welcome to the show!',aC],
  ['nerida','n',2.8,"I'm not a guest. I live under the rock.",gC],
  ['nerida','n',3.4,'Every twelve seconds. In my bedroom. For sixty years.',gC,{label:'sixty'}],
  ['nerida','a',2,"Well... it's a lighthouse.",aC,{dir:{a:{emotion:'shy'}}}],
  ['nerida','n',1.8,"It's a RUDE house.",gC],
  ['nerida','n',1.8,'Turn it off.',cam(870,384,1.7,870,382,1.8)],
  ['nerida','a',2.8,'If I turn it off, that ship hits the rock.',aC,{dir:{a:{emotion:'nervous'}}}],
  ['nerida','n',3,"Good. I'll get some sleep and some lovely furniture.",gC],
  ['nerida','a',3,'Stay. Sit. Tell the nation what keeps you up.',two,{perf:{a:'present'}}],
  ['nerida','n',1.6,'YOU do.',gC,{label:'you'}],
  ['nerida',null,2,'',gC,{dir:{n:{gaze:'none',emotion:'shy'}}}],
  ['nerida','n',3,'...Nobody has asked me a question since the steamships.',gC,{label:'steam',dir:{n:{emotion:'shy'}}}],
  ['nerida','n',3,'I was a mermaid for a while. It did not suit me.',gC,{dir:{n:{emotion:'shy'}}}],
  ['nerida','n',2.4,'So much sitting on things.',gC,{dir:{n:{emotion:'deadpan'}}}],
  ['sitting',null,3.2,'',still,{label:'sitting'}],
  ['circle','a',2.6,"He isn't lost. He's RIVETED.",aC,{label:'riveted',perf:{a:'surprised'}}],
  ['circle','c',3.4,'Your signal stops at the harbour wall. I lost it rowing in.',gC],
  ['circle','c',2.6,'Any closer and he misses the show.',gC],
  ['circle','a',2.4,"So I've been keeping him out there?",aC,{dir:{a:{emotion:'nervous'}}}],
  ['circle','p',1.6,'By being good.',pC,{label:'good'}],
  ['circle','a',3,"That's a terrible thing to find out. Say it again.",aC],
  ['circle','p',1.6,'By being good.',pC],
  ['pipCut','p',3,'I wind the lamp every four hours.',cam(640,360,1,640,362,1.08),{label:'pipCut'}],
  ['pipCut','p',2.8,'She believes it is electric.',cam(640,362,1.1)],
  ['pipCut',null,2.6,'',cam(640,362,1.16)],
  ['plan','a',2.8,'Only one way to get him in. I have to be boring.',aC,{label:'plan'}],
  ['plan','m',2,'On purpose?',mC],
  ['closeA','a',2,'Hold my soup.',CU,{label:'hold'}]
];
const act3=[
  ['dull','a',3,'Tonight. A closer look. At lint.',aC,{label:'lint',dir:{a:{emotion:'deadpan'}}}],
  ['dull','m',1.6,'Ooh, lint.',mC],
  ['goon',null,2.4,'',still,{label:'goon'}],
  ['dull','a',3,'My tax return. In full. With the receipts.',aC,{dir:{a:{emotion:'deadpan'}}}],
  ['spell',null,2.4,'',still,{label:'spell'}],
  ['dull','c',3,"It's no use. You are simply a natural.",right],
  ['dull','a',2.2,'Then there is one thing left.',aC,{dir:{a:{emotion:'shy'}}}],
  ['dull','m',2.4,"Augusta. We've never gone off the air.",mC,{dir:{m:{emotion:'nervous'}}}],
  ['dull','a',2.6,'He needs home more than I need to be heard.',cam(400,384,1.7,400,382,1.8)],
  ['off',null,3.4,'',cam(640,360,1.06,520,375,1.25),{label:'off'}],
  ['off','a',3,"Captain, if you can hear me... you can't. Good.",aC,{label:'alone'}],
  ['off','a',3.4,'I started talking up here so the dark would answer.',cam(400,384,1.72,400,380,1.8)],
  ['off','a',3,'It did. For three years. I never said thank you.',cam(400,380,1.8)],
  ['off',null,3,'',cam(470,384,1.5,520,384,1.4),{label:'quiet'}],
  ['arrive','h',2,'You stopped.',gC,{label:'arrive'}],
  ['arrive','a',2,'You came in.',aC],
  ['arrive','h',3,'I rowed. I had to know about the sitting.',gC],
  ['arrive','n',2,'It was mostly rocks.',cam(1050,384,1.7),{label:'rocks'}],
  ['arrive','h',3,'Three years. Best seat on the whole sea.',gC],
  ['arrive','h',2.8,"I thought if I came in, it'd be over.",cam(870,384,1.7,870,382,1.8)],
  ['arrive','a',2.4,"It isn't over. It's got a floor.",aC,{dir:{a:{emotion:'warm'}}}],
  ['arrive','h',1.8,'...Is there soup?',gC],
  ['arrive','m',2,"There is MY soup.",mC,{label:'mysoup'}],
  ['fix',null,3,'',cam(640,360,1,660,340,1.25),{label:'sock'}],
  ['fix','n',2.6,"Oh. That's dark. I love it.",gC,{dir:{n:{emotion:'warm'}}}],
  ['fix','n',1.8,'I hate that I love it.',gC],
  ['finale','c',3,'The next wave, I shall call Augusta.',right,{label:'name'}],
  ['finale','a',2,'What happens to her?',aC],
  ['finale','c',2.6,'She breaks. Beautifully.',gC],
  ['finale','p',2.4,'Ship is in. Lamp stays. Back on in three...',cam(1040,390,1.6),{label:'back'}]
];
const tag=[
  ['night',null,3.6,'',cam(640,360,1.15,520,340,1.25),{label:'night'}],
  ['night','a',3.4,'Goodnight, to anyone still awake.',cam(520,340,1.25,500,330,1.3),{offscreen:true}],
  ['rival',null,3,'',cam(640,360,1,800,380,1.3),{label:'rival'}],
  ['reply',null,4,'',still,{label:'reply'}],
  ['look','a',2.6,'...Is that ANOTHER lighthouse?',aC,{label:'look'}],
  ['look','p',2,'It has a band.',pC],
  ['look','m',2.4,'They have TWO frogs.',mC,{label:'frogs'}],
  ['closeM',null,3,'',CU,{label:'stare'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,54],[act1,72],[act2,74],[act3,76],[tag,24]];

function scenes(at){
  const A=put('a',400,700,1.04,{z:500}),M=put('m',170,704,1.0,{z:501}),Pi=put('p',1110,704,.98,{z:502});
  const guest=(id,x=870,o={})=>put(id,x,698,1.04,{z:503,...o});
  const set=(id,name,placements,props=[],o={},look={})=>({id,name,...night,...look,backdrop:W.lampRoom(o),placements,
    props:[prop('desk',W.boatDesk(),400,704,800),prop('mug',W.mug(),262,534,820),prop('horn',W.horn(),520,536,822),...props]});
  const insert=(id,name,art,props=[])=>({id,name,...night,backdrop:art,placements:[],props});
  const box=prop('box',W.concertina(),0,-215,830,{ownerId:'m',scale:1.1});
  const card=(t)=>prop('cue',W.cueCard(t),-68,-250,830,{ownerId:'p'});
  const wheel=prop('crank',W.crank(),1220,520,400);
  const lit=(id,name,art,who,scale=1.55,y=860)=>({id,name,...dusk,backdrop:art,placements:[put(who,640,y,scale,{z:500})],props:[]});
  return [
    {id:'ext',name:'Gannet Rock',...night,backdrop:W.exterior(),placements:[],props:[]},
    set('room','The lamp room',[A,M,Pi],[box,card('TIDE'),wheel]),
    insert('sea','The ship',W.sea(),[prop('boat',W.ship(),300,540,300,{path:[{at:at.sea1,x:260,y:540},{at:at.sea1+3.4,x:520,y:540}]})]),
    {id:'closeA',name:'Augusta, close',...night,backdrop:W.lampRoom(),placements:[put('a',640,1130,2.4,{z:500})],props:[]},
    insert('title','Title card',W.title('Episode one: The ship that stayed out')),
    set('harbour','Hailing the ship',[A,M],[box,prop('hail',W.horn(),84,-205,830,{ownerId:'a'})]),
    insert('no','Reply',W.signal('NO THANK YOU.')),
    set('cyril','The wave namer',[A,M,guest('c')],[box]),
    set('wind','Wind the lamp',[A,guest('c'),Pi],[wheel,prop('book',W.bookProp(),-84,-255,830,{ownerId:'c',start:at.book})]),
    insert('next','Another signal',W.signal('AND THEN WHAT?')),
    lit('mossCut','Moss, on the stairs',W.stairs(),'m'),
    set('nerida','A visitor from below',[A,guest('n'),Pi],[card('STAY')]),
    insert('sitting','Another signal',W.signal('WHAT THINGS?')),
    set('circle','The penny drops',[A,guest('c'),guest('n',1010,{z:499}),Pi]),
    lit('pipCut','Pip, on the stairs',W.stairs(),'p',1.6,880),
    set('plan','The plan',[A,M],[box]),
    set('dull','Deliberately dull',[A,M,guest('c')],[box,prop('soupA',W.soup(),330,520,825)]),
    insert('goon','Reply',W.signal('OH, GO ON.')),
    insert('spell','Reply',W.signal('SPELLBINDING.')),
    set('off','Off the air',[A],[],{air:false}),
    set('arrive','The captain',[A,M,guest('h',870),guest('n',1070,{z:499})],[box],{},{}),
    set('fix','A sock for the lamp',[A,guest('n'),Pi],[],{sock:true}),
    set('finale','Back on',[A,guest('c',800),guest('h',970,{z:499}),put('p',1140,704,.98,{z:502})],[prop('bowl',W.soup(),-60,-235,830,{ownerId:'h'})],{sock:true}),
    {id:'night',name:'Late',...night,backdrop:W.exterior(),placements:[],props:[]},
    {id:'rival',name:'Across the water',...night,backdrop:W.exterior({rival:true}),placements:[],props:[]},
    insert('reply','A rival',W.signal('OUR SHOW IS BETTER.',{who:'FROM ACROSS THE BAY',color:'#a3241d'})),
    set('look','Competition',[A,M,Pi],[box,card('UH OH')],{sock:true}),
    {id:'closeM',name:'Moss, close',...night,backdrop:W.lampRoom({sock:true}),placements:[put('m',640,1130,2.3,{z:500})],props:[]},
    {id:'black',name:'Cut to black',...night,backdrop:W.black(),placements:[],props:[]}
  ];
}
const box={handTarget:grip('box','right',[0,0])};
const cue={handTarget:grip('cue','left',[0,40])};
const host={gaze:'camera',emotion:'confident'};
const looks={
  room:{a:host,m:{gaze:'a',...box},p:{gaze:'a',...cue}},
  closeA:{a:{gaze:'camera',emotion:'triumphant'}},
  harbour:{a:{gaze:'camera',emotion:'impatient',handTarget:grip('hail','right',[0,0])},m:{gaze:'a',...box}},
  cyril:{a:{gaze:'c',emotion:'warm'},m:{gaze:'c',...box},c:{gaze:'a'}},
  wind:{a:{gaze:'c',emotion:'warm'},c:{gaze:'a',handTarget:grip('book','left',[0,40])},p:{gaze:'a',emotion:'nervous'}},
  mossCut:{m:{gaze:'camera'}},pipCut:{p:{gaze:'camera',emotion:'deadpan'}},
  nerida:{a:{gaze:'n',emotion:'warm'},n:{gaze:'a',emotion:'angry'},p:{gaze:'n',...cue}},
  circle:{a:{gaze:'c',emotion:'excited'},c:{gaze:'a'},n:{gaze:'a',emotion:'neutral'},p:{gaze:'a'}},
  plan:{a:{gaze:'m'},m:{gaze:'a',emotion:'nervous',...box}},
  dull:{a:{gaze:'camera'},m:{gaze:'a',...box},c:{gaze:'a',emotion:'warm'}},
  off:{a:{gaze:'none',emotion:'shy'}},
  arrive:{a:{gaze:'h',emotion:'warm'},m:{gaze:'h',...box},h:{gaze:'a'},n:{gaze:'h',emotion:'neutral'}},
  fix:{a:{gaze:'n',emotion:'warm'},n:{gaze:'a'},p:{gaze:'n'}},
  finale:{a:{gaze:'c',emotion:'warm'},c:{gaze:'a',emotion:'warm'},h:{gaze:'c',emotion:'warm',handTarget:grip('bowl','left',[0,40])},p:{gaze:'a'}},
  look:{a:{gaze:'camera',emotion:'suspicious'},m:{gaze:'a',emotion:'nervous',...box},p:{gaze:'a',...cue}},
  closeM:{m:{gaze:'camera',emotion:'nervous'}}
};

const make=()=>show.build({
  number:1,name:'The Ship That Stayed Out',brief:'A lighthouse talk host has until sunrise to bring home a ship that will not stop listening.',acts,scenes,looks,
  overlays:at=>[
    {type:'lower-third',start:at.ext+.3,duration:2.8,title:'Gannet Rock Light',detail:'Broadcasting nightly. Mostly to water.'},
    {type:'lower-third',start:at.mossCut+.3,duration:3,title:'Announcer and band',detail:'Bowls of soup owed: 412'},
    {type:'lower-third',start:at.pipCut+.3,duration:3,title:'Lamp technician',detail:'It is not electric.'}
  ],
  sound(at,{q,bed}){
    bed('wind_breeze',0,at.intro,.7);bed('water_slosh',0,at.intro,.35,'sfx');
    bed('music_warm_pad',0,at.intro,.75,'music');q('station_ident',at.intro,{gain:.5,duration:2.6});q('crowd_applause_small',at.intro+1,{gain:.3,duration:2});
    bed('amb_studio_room',at.intro,at.title,.75);bed('music_mystery_pizzicato',at.thanks,at.ship,.55,'music',{fadeOut:.2});
    q('crowd_laugh',at.ha2+.6,{gain:.2,duration:1.4});q('sonar_ping',at.sea1,{gain:.3});bed('water_slosh',at.sea1,at.sea1+4,.6,'sfx');
    bed('music_suspense_pulse',at.ship,at.vow,.55,'music',{fadeOut:.2});q('music_suspense_stab',at.vow+1.8,{kind:'music',gain:.3});
    q('music_jazz_sting',at.title+.2,{kind:'music',gain:.7});
    bed('amb_studio_room',at.title,at.off,.7);bed('wind_breeze',at.title,at.off,.35);
    q('radio_squelch',at.no,{gain:.4});bed('music_mystery_pizzicato',at.title+3,at.no,.65,'music',{fadeOut:.1});
    bed('hold_music',at.squeeze,at.cyril,.55,'music',{fadeOut:.2});q('crowd_applause_small',at.cyril,{gain:.3,duration:2.4});
    bed('music_warm_pad',at.cyril,at.pause,.7,'music',{fadeOut:.15});bed('music_warm_pad',at.pause+4,at.wind,.6,'music',{fadeOut:.2});
    bed('music_mystery_pizzicato',at.wind,at.mossCut,.6,'music',{fadeOut:.2});q('radio_squelch',at.next,{gain:.4});
    bed('music_warm_pad',at.mossCut,at.nerida,.45,'music',{fadeOut:.2});
    for(let i=0;i<3;i++)q('footstep_stairs',at.nerida-1.3+i*.4,{gain:.45});q('door_slam',at.nerida,{gain:.35});
    bed('music_suspense_pulse',at.nerida,at.you,.5,'music',{fadeOut:.15});bed('music_warm_pad',at.steam,at.sitting,.65,'music',{fadeOut:.1});
    q('radio_squelch',at.sitting,{gain:.4});q('music_suspense_stab',at.riveted,{kind:'music',gain:.3});
    bed('music_mystery_pizzicato',at.riveted+1,at.pipCut,.6,'music',{fadeOut:.2});
    bed('music_warm_pad',at.pipCut,at.plan,.45,'music',{fadeOut:.2});bed('music_news_bed',at.plan,at.lint,.45,'music',{fadeOut:.2});
    bed('music_news_bed',at.lint,at.off,.25,'music',{fadeOut:.2});q('radio_squelch',at.goon,{gain:.4});q('radio_squelch',at.spell,{gain:.4});
    q('light_switch',at.off+.6,{gain:.6});bed('wind_breeze',at.off,at.arrive,.85);bed('water_slosh',at.off,at.arrive,.4,'sfx');
    bed('music_warm_pad',at.alone,at.arrive,.65,'music',{fadeOut:.3});
    q('door_knock',at.quiet+1.2,{gain:.45});q('door_open_creak',at.arrive-.6,{gain:.4});
    bed('amb_studio_room',at.arrive,at.night,.75);bed('music_romantic_swell',at.arrive+2,at.rocks,.6,'music',{fadeOut:.3});
    bed('music_mystery_pizzicato',at.rocks,at.sock,.55,'music',{fadeOut:.2});q('fabric_rustle',at.sock+.3,{gain:.5});
    bed('music_warm_pad',at.sock,at.night,.75,'music',{fadeOut:.3});
    bed('wind_breeze',at.night,at.look,.7);bed('music_warm_pad',at.night,at.rival,.7,'music',{fadeOut:.2});
    q('sonar_ping',at.rival+.4,{gain:.35});bed('music_suspense_pulse',at.rival,at.look,.55,'music',{fadeOut:.1});
    bed('amb_studio_room',at.look,at.black,.75);q('music_comedy_punctuation',at.frogs+2.2,{kind:'music',gain:.55});
    bed('wind_breeze',at.black,at.blackEnd,.6);
  }
});
export default make;
