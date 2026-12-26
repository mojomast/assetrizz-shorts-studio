// DETENTION FM, episode one: "Dead Air".
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,day,dusk,grip} from '../kit.mjs';

const N=250,B=455,Th=690,J=895,Gx=1100;
const wide=cam(640,362,1,640,366,1.06),mid=cam(580,372,1.2);
const nC=cam(N,384,1.75),bC=cam(B,384,1.72),tC=cam(Th,384,1.75),jC=cam(J,384,1.75),gC=cam(1060,384,1.72);
const nt=cam(470,382,1.3),bt=cam(572,384,1.6),tj=cam(792,384,1.6),jg=cam(998,384,1.6);
const push=x=>cam(x,384,1.55,x,382,1.75);
const CU=cam(640,330,1.25,640,326,1.36);

const cold=[
  ['ext',null,3,'',cam(640,360,1.06,640,352,1.16),{label:'ext'}],
  ['booth','g',3.6,'Room fourteen is being painted. Detention is here now.',wide,{label:'intro'}],
  ['booth','g',2.4,'One rule. No talking.',gC],
  ['booth',null,2,'',wide,{label:'leave'}],
  ['kids','t',2.6,'I have never had a detention.',tC,{label:'never'}],
  ['kids','n',1.8,'No talking.',nC],
  ['kids','t',3,'My mom thinks I am at chess club.',tC],
  ['kids','b',2.2,'Do you even play chess?',bC],
  ['kids','t',3.2,'No! I have been lying since September!',push(Th),{label:'lie'}],
  ['kids','j',2.2,'Ooh. What is this switch?',jC,{label:'switch',perf:{j:'point-left'}}],
  ['kids','t',3,"I lied to my mom. I'm a chess fraud.",push(Th)],
  ['kids','n',2.4,'...Theo. Look up.',nC],
  ['lamp',null,3,'',cam(640,360,1,640,340,1.18),{label:'onair'}],
  ['kids','b',2.8,'Does your mom own a radio?',bC,{label:'radio'}],
  ['closeT','t',2.4,'She owns SEVERAL.',CU,{label:'several'}],
  ['title',null,4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['kids','t',2.8,'Turn it off. Turn it off right now.',tC,{label:'off'}],
  ['kids','j',2.6,'Wait. Who can even hear this?',jC],
  ['map',null,4,'',cam(640,360,1,640,350,1.12),{label:'map'}],
  ['kids','b',2.8,'So, the parking lot and one kitchen.',bC],
  ['kids','b',3,'People need things. Weather. Atmosphere.',bt,{perf:{b:'present'}}],
  ['window','j',3,'Weather! It is... outside. Very outside.',cam(470,384,1.3),{label:'weather'}],
  ['window','j',3,'There is one cloud. It looks committed.',cam(430,384,1.5)],
  ['foley','b',2.2,'And now, a light rain.',cam(640,384,1.55),{label:'rain'}],
  ['foley',null,3,'',cam(640,400,1.6,640,398,1.75),{label:'chips'}],
  ['foley','b',1.8,'Thunder.',cam(640,384,1.55),{label:'thunder'}],
  ['kids','t',2.4,'That is a cookie sheet.',tC],
  ['kids','b',2.2,'Not on the radio it is not.',bC],
  ['kids','n',2.6,"Theo. You're good at reading things.",nt,{label:'menuask',dir:{n:{gaze:'t'}}}],
  ['menu',null,3.6,'',cam(640,360,1,640,350,1.12),{label:'menu'}],
  ['kids','t',3.4,'Thursday. The meatloaf... returns.',push(Th),{label:'meatloaf',dir:{t:{gaze:'camera',emotion:'confident'}}}],
  ['kids','t',3.6,'Survivors of Monday are urged to choose the soup.',tC,{dir:{t:{gaze:'camera',emotion:'confident'}}}],
  ['kids','j',2,'THEO.',jC,{perf:{j:'surprised'}}],
  ['ring',null,2.4,'',wide,{label:'ring'}],
  ['ring','j',2.6,'Detention FM, you are on the... phone.',jC],
  ['ring','j',3.4,'A lady in the lot wants to know about the soup.',tj],
  ['ring','t',2,'We have a listener?',tC,{label:'listener'}],
  ['ring','j',2.6,'We have a SOUP listener.',jC,{perf:{j:'celebrate'}}],
  ['docT','t',3.6,'I want to be clear. I am still very upset.',cam(640,360,1,640,360,1.06),{label:'docT'}],
  ['docT','t',2.6,'...Did she say I was good?',cam(640,362,1.14)]
];
const act2=[
  ['pa','a',3.6,'Reminder. The old radio booth will be cleared Friday.',cam(640,360,1,640,356,1.1),{label:'pa',offscreen:true}],
  ['pa','a',3,'It will become storage for folding chairs.',cam(640,356,1.1,640,354,1.16),{offscreen:true}],
  ['kids','b',1.8,'Chairs.',bC,{label:'chairs',dir:{b:{emotion:'shy'}}}],
  ['kids','j',2.4,"That's tomorrow's tomorrow.",jC],
  ['kids','n',2.8,"So it doesn't matter. Switch it off.",nC,{label:'quit'}],
  ['kids','t',2.6,'You were having fun. I saw it.',tC],
  ['kids','n',3,"I have fourteen detentions. I don't get fun.",push(N)],
  ['shelf',null,3.4,'',cam(640,360,1,700,360,1.12),{label:'shelf'}],
  ['tape',null,3.6,'',cam(640,360,1,640,350,1.14),{label:'tape'}],
  ['deck','b',2.4,'"Gabby G." Who is Gabby G?',bt,{label:'who'}],
  ['deck',null,2.6,'',cam(640,400,1.25),{label:'play'}],
  ['tapePlay',null,4.6,'',cam(640,360,1,640,352,1.1),{label:'gabby'}],
  ['gable','g',2,'Where did you find that?',gC,{label:'found'}],
  ['gable','t',2.2,'Is that... you?',tC],
  ['gable','g',3.2,'Nineteen eighty-nine. I had a perm and a dream.',jg],
  ['gable','j',2.4,'How many people listened?',jC],
  ['gable','g',1.8,'One.',gC,{label:'one'}],
  ['gable','n',2.2,'Then why did you bother?',nC,{dir:{n:{emotion:'neutral'}}}],
  ['closeG','g',3.6,'Because one person was out there, needing a voice.',CU,{label:'because'}],
  ['closeG','g',3,"You don't get to know which day they need it.",cam(640,328,1.3,640,324,1.4)],
  ['gable',null,3,'',nC,{label:'think'}],
  ['closeN',null,2.6,'',CU,{label:'decide'}],
  ['gable','n',2,'...Is it still on?',nC],
  ['gable','g',1.8,'It never goes off.',gC],
  ['closeN','n',3,'Hi. This is for a kid on Alder Street.',CU,{label:'sami'}],
  ['closeN','n',3.6,"Sami, it's me. I'm not there at the door today.",CU],
  ['kitchen',null,3.6,'',cam(640,360,1,640,352,1.14),{label:'kitchen'}],
  ['closeN','n',3.4,'I leave class early so you never wait alone.',CU,{label:'why'}],
  ['closeN','n',3.6,"Today I got caught. Mrs. Ruiz next door has a key.",cam(640,328,1.3,640,324,1.4)],
  ['closeN','n',3,"You're okay. I'm right here. Just louder.",CU,{label:'louder'}]
];
const act3=[
  ['gable',null,3,'',mid,{label:'silence'}],
  ['gable','t',2.8,"You never told anyone that's why.",tC,{dir:{t:{emotion:'warm'}}}],
  ['gable','n',2,'Nobody asked nicely.',nC],
  ['ring',null,2,'',wide,{label:'ring2'}],
  ['ring','j',3,'It is Sami. He says he has crackers.',jC,{label:'crackers'}],
  ['ring','j',2.6,'He says you sound like a grown-up.',tj],
  ['ring',null,2.4,'',nC,{label:'smile'}],
  ['door','a',2.2,'Who authorized this?',cam(1060,384,1.72),{label:'ashby'}],
  ['door','g',2.4,'I did. It is supervised.',cam(945,384,1.6)],
  ['door','a',3,'Detention is meant to be silent, Lorna.',cam(1000,384,1.45)],
  ['door','t',3.6,'Handbook, section four. "Or supervised school service."',cam(580,384,1.75),{label:'section',perf:{t:'present'}}],
  ['book',null,3.4,'',cam(640,360,1,640,350,1.14),{label:'book'}],
  ['door','a',2.8,'Radio is not a school service.',cam(1060,384,1.72)],
  ['door','n',2.6,'You listened from your car.',nC,{label:'car'}],
  ['door','a',1.8,'I did not.',cam(1060,384,1.72)],
  ['car',null,4,'',cam(640,360,1,640,356,1.12),{label:'flash'}],
  ['door','b',3,"You honked when the meatloaf returned.",bC],
  ['door',null,2.6,'',cam(1060,384,1.55,1060,382,1.75),{label:'caught'}],
  ['door','a',3.4,'...My daughter used to leave the radio on.',cam(1060,384,1.72),{label:'soft',dir:{a:{emotion:'shy',gaze:'none'}}}],
  ['door','a',3.6,'Fine. It stays. As long as someone is in detention.',cam(1000,384,1.45),{label:'deal'}],
  ['door','n',2,'And early dismissal?',nC],
  ['door','a',3.2,'Bring me a note from your mother. We will fix it.',cam(1060,384,1.72)],
  ['door',null,2.4,'',mid,{label:'look',dir:{n:{gaze:'t'},b:{gaze:'t'},j:{gaze:'t'},g:{gaze:'t'},a:{gaze:'t'}}}],
  ['door','j',2.8,'My detention ends today. So does Benny\'s.',cam(765,384,1.7)],
  ['closeT','t',2.6,'...I am going to need a crime.',CU,{label:'crime'}],
  ['gumS','t',2.6,'Mrs. Gable. I am chewing gum.',cam(850,384,1.45),{label:'gum'}],
  ['gumS',null,2.4,'',cam(910,384,1.55,915,384,1.7),{label:'bubble'}],
  ['gumS','g',2.2,'Three weeks.',cam(1060,384,1.72),{label:'weeks'}],
  ['gumS','t',2,'Thank you.',tC,{perf:{t:'triumphant'},dir:{t:{emotion:'triumphant'}}}]
];
const tag=[
  ['next',null,3.4,'',wide,{label:'next'}],
  ['next','n',3.6,"This is Detention FM. You're not in trouble.",nC,{label:'signature'}],
  ['next',null,2.4,'',wide,{label:'ring3'}],
  ['next','j',2.6,'Request line. It is for... Gabby G.',jC],
  ['lastG','c',3.8,'"Tell her it is her one listener."',CU,{label:'onelis',offscreen:true}],
  ['closeG',null,3.4,'',CU,{label:'freeze'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,52],[act1,71],[act2,87],[act3,69],[tag,21]];

function scenes(at){
  const kids=()=>[put('n',N,704,1.04,{z:500}),put('b',B,706,1.02,{z:501}),put('t',Th,704,1.02,{z:502}),put('j',J,704,1.02,{z:503})];
  const G_=(o={})=>put('g',Gx,700,1.04,{z:504,...o});
  const lamp=(lit,o={})=>prop(lit?'lampOn':'lampOff',W.onAir(lit),640,292,100,o);
  const desk=()=>[prop('desk',W.desk(),575,704,800),prop('micA',W.mic(),352,546,820),prop('micB',W.mic(),792,546,820),prop('mixer',W.mixer(),575,540,815),prop('deck',W.tapeDeck(),990,542,815)];
  const room=(id,name,placements,props=[])=>({id,name,...dusk,backdrop:W.booth(),placements,props:[...desk(),...props]});
  const insert=(id,name,backdrop,props=[])=>({id,name,...dusk,backdrop,placements:[],props});
  const close=(id,a,props=[])=>({id,name:'Close',...dusk,backdrop:W.booth(),placements:[put(a,640,1130,2.4,{z:500})],props});
  const book=prop('book',W.handbook(),84,-185,830,{ownerId:'t'});
  return [
    {id:'ext',name:'Larkfield High, 3:15',...day,backdrop:W.windowWall(),placements:[],props:[]},
    room('booth','Detention',[...kids(),G_({path:[{at:at.leave,x:Gx,y:700},{at:at.leave+1.8,x:1340,y:700}]})],[lamp(false),prop('slip',W.slip(),84,-190,830,{ownerId:'g',end:at.leave})]),
    room('kids','The booth',kids(),[lamp(false,{end:at.switch+1}),lamp(true,{start:at.switch+1})]),
    insert('lamp','On air',W.lampInsert(true)),
    close('closeT','t'),close('closeN','n',[prop('micC',W.mic(),850,704,900,{scale:2.2})]),close('closeG','g'),
    insert('title','Title card',W.title('Episode one: Dead air')),
    insert('map','Range',W.card([['TRANSMITTER RANGE (approx.)',34,'#c4582f'],['1.  The school',46],['2.  The parking lot',46],['3.  One kitchen on Alder Street',46]])),
    {id:'window',name:'Weather',...day,backdrop:W.windowWall(),placements:[put('j',430,720,1.15,{z:500})],props:[]},
    {id:'foley',name:'Sound effects',...dusk,backdrop:W.booth(),placements:[put('b',640,706,1.05,{z:500})],props:[
      prop('chipbag',W.chips(),84,-200,830,{ownerId:'b',end:at.thunder}),prop('pan',W.sheetPan(),90,-205,830,{ownerId:'b',start:at.thunder})]},
    insert('menu','The menu',W.card([['CAFETERIA MENU',40,'#2f7f7a'],['Mon:  meatloaf',40],['Tue:  soup',40],['Wed:  soup (again)',40],['Thu:  meatloaf',40,'#c4582f']])),
    room('ring','The phone',kids(),[lamp(true),prop('handset',W.handset(),66,-322,830,{ownerId:'j',scale:.8})]),
    {id:'docT',name:'Theo, to camera',...dusk,backdrop:W.shelf(),placements:[put('t',640,850,1.5,{z:500})],props:[]},
    insert('pa','The announcement',W.speaker()),
    insert('shelf','The shelf',W.shelf(),[prop('tapeS',W.cassette(),760,420,50,{scale:2.2})]),
    insert('tape','The cassette',W.card([['GABBY G.',84,'#c4582f'],['THE LAST SHOW',48],['June 1989',40],['(do not tape over)',30,'#7b5a70']],{paper:'#f7ead0',w:700,h:380})),
    room('deck','Playing it',kids(),[lamp(true),prop('tapeH',W.cassette(),84,-190,830,{ownerId:'b',end:at.play+.6})]),
    insert('tapePlay','1989',W.card([['TAPE, SIDE A',30,'#2f7f7a'],['"Hey, night owl. It\'s Gabby."',42],['"I don\'t know if you\'re there."',42],['"I\'m going to talk anyway."',42]])),
    room('gable','Mrs. Gable',[...kids(),G_()],[lamp(true)]),
    insert('kitchen','A kitchen on Alder Street',W.card([['THE ONE KITCHEN',30,'#2f7f7a'],['A small radio on the counter.',38],['A backpack with a shark on it.',38],['A boy, 7, holding very still,',38],['listening.',38]])),
    room('door','The principal',[put('n',200,704,1.04,{z:500}),put('b',385,706,1.02,{z:501}),put('t',580,704,1.02,{z:502}),put('j',765,704,1.02,{z:503}),put('g',945,700,1.02,{z:504}),put('a',1125,704,1.06,{z:506})],[lamp(true),book]),
    insert('book','Section four',W.card([['STUDENT HANDBOOK, SECTION 4',32,'#2f7f7a'],['Detention shall consist of',40],['silent study, OR',40],['supervised school service.',44,'#c4582f']])),
    {id:'car',name:'Earlier, in the lot',...day,backdrop:W.carInside(),placements:[put('a',640,1090,2.2,{z:500})],props:[prop('wheel',W.wheel(),600,640,700),prop('dash',W.dash(),640,704,650)]},
    room('gumS','A crime',[...kids(),G_()],[lamp(true),prop('gum',W.gum(),Th+3,378,900,{scale:.55,start:at.bubble,end:at.weeks+1.4})]),
    room('next','The next day',[put('n',N,704,1.04,{z:500}),put('b',B,706,1.02,{z:501}),put('t',Th,704,1.02,{z:502}),put('j',J,704,1.02,{z:503}),G_()],[lamp(true),prop('handset2',W.handset(),66,-322,830,{ownerId:'j',scale:.8,start:at.ring3+1})]),
    {id:'lastG',name:'A voice on the line',...dusk,backdrop:W.card([['LINE ONE',54,'#c4582f'],['caller: unknown',40],['on hold since 1989?',34,'#7b5a70']],{w:640,h:300}),placements:[],props:[]},
    {id:'black',name:'Cut to black',...dusk,backdrop:black(),placements:[],props:[]}
  ];
}
const h=(p,off=[0,0])=>({handTarget:grip(p,'right',off)});
const g=(n,b,t,j)=>({n:{gaze:n},b:{gaze:b},t:{gaze:t},j:{gaze:j}});
const looks={
  booth:{...g('none','g','g','g'),g:{gaze:'t',...h('slip')}},
  kids:g('t','t','n','t'),
  closeT:{t:{gaze:'camera',emotion:'nervous'}},closeN:{n:{gaze:'micC',emotion:'shy'}},closeG:{g:{gaze:'camera',emotion:'warm'}},
  window:{j:{gaze:'camera'}},
  foley:{b:{gaze:'camera',emotion:'confident',handTarget:grip('chipbag','right',[0,0])}},
  ring:{...g('j','j','j','n'),j:{gaze:'t',emotion:'excited',...h('handset')}},
  docT:{t:{gaze:'camera'}},
  deck:{...g('b','n','b','b'),b:{gaze:'n',...h('tapeH')}},
  gable:{...g('g','g','g','g'),g:{gaze:'n',emotion:'warm'}},
  door:{...g('a','a','a','a'),t:{gaze:'a',emotion:'confident',...h('book')},a:{gaze:'g',emotion:'suspicious'},g:{gaze:'a'}},
  car:{a:{gaze:'none',emotion:'warm'}},
  gumS:{...g('t','t','g','t'),g:{gaze:'t',emotion:'deadpan'},t:{gaze:'g',emotion:'confident'}},
  next:{...g('camera','n','n','n'),n:{gaze:'micA',emotion:'warm'},g:{gaze:'n',emotion:'warm'}}
};

const make=()=>show.build({
  number:1,name:'Dead Air',brief:'Detention moves into the old radio booth, and the transmitter still works.',acts,scenes,looks,
  overlays:at=>[
    {type:'lower-third',start:at.ext+.3,duration:2.6,title:'Larkfield High',detail:'Detention, 3:15 p.m.'},
    {type:'lower-third',start:at.docT+.3,duration:3,title:'Detentions to date: one',detail:'Chess games to date: zero'},
    {type:'lower-third',start:at.flash+.3,duration:3,title:'Staff parking lot',detail:'Twelve minutes earlier'},
    {type:'lower-third',start:at.next+.3,duration:2.8,title:'Friday',detail:'No chairs.'}
  ],
  sound(at,{q,bed}){
    bed('amb_outdoor_park',0,at.intro,.6);bed('amb_studio_room',at.intro,at.title,.8);
    bed('music_warm_pad',0,at.never,.7,'music',{fadeOut:.5});q('door_close',at.leave+1.4,{gain:.4});
    bed('music_mystery_pizzicato',at.never,at.onair,.7,'music',{fadeOut:.15});q('light_switch',at.switch+1,{gain:.6});
    q('music_suspense_stab',at.onair,{kind:'music',gain:.35});
    q('station_ident',at.title+.1,{kind:'music',gain:.7});bed('amb_studio_room',at.title,at.black,.8);
    bed('music_mystery_pizzicato',at.off,at.rain,.8,'music',{fadeOut:.2});q('paper_rustle',at.map,{gain:.4});
    bed('rain_light',at.chips,at.thunder,.4,'sfx');q('fabric_rustle',at.chips,{gain:.45});q('thunder_roll',at.thunder+.6,{gain:.35,duration:2.4});
    bed('music_news_bed',at.menu,at.ring,.55,'music',{fadeOut:.1});
    q('phone_ring_office',at.ring,{gain:.4,duration:2.2});bed('music_mystery_pizzicato',at.ring+2.4,at.pa,.75,'music',{fadeOut:.2});
    q('radio_squelch',at.pa,{gain:.45});bed('music_suspense_pulse',at.chairs,at.shelf,.4,'music',{fadeOut:.3});
    q('drawer_open',at.shelf+.5,{gain:.4});q('light_switch',at.play+.8,{gain:.5});bed('hold_music',at.gabby,at.found,.4,'music',{fadeOut:.1});
    bed('music_warm_pad',at.because,at.sami,.7,'music',{fadeOut:.3});q('light_switch',at.sami-.3,{gain:.4});
    bed('music_warm_pad',at.sami+1,at.silence,.85,'music',{fadeOut:.6});
    q('phone_ring_office',at.ring2,{gain:.4,duration:1.8});bed('music_warm_pad',at.crackers,at.ashby,.7,'music',{fadeOut:.1});
    q('door_open_creak',at.ashby-.2,{gain:.45});bed('music_suspense_pulse',at.ashby,at.car,.4,'music',{fadeOut:.2});
    q('paper_rustle',at.book,{gain:.4});q('reverse_swell',at.flash-1.2,{gain:.3});
    bed('music_warm_pad',at.soft,at.crime,.7,'music',{fadeOut:.2});bed('music_mystery_pizzicato',at.gum,at.next,.8,'music',{fadeOut:.2});
    q('commercial_pop',at.bubble+.2,{gain:.45});q('commercial_pop',at.weeks+1.4,{gain:.55});
    bed('music_warm_pad',at.next,at.ring3,.8,'music',{fadeOut:.3});q('phone_ring_office',at.ring3,{gain:.4,duration:2});
    bed('music_suspense_pulse',at.onelis,at.black,.45,'music',{fadeOut:.2});q('music_jazz_sting',at.black,{kind:'music',gain:.5});
  }
});
export default make;
