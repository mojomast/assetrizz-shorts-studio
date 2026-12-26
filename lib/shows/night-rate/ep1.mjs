// NIGHT RATE, episode one: "Checkout Is At Eleven". A new clerk bills Room 7 for forty years,
// then finds out who has been keeping her waiting.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,dusk,night,grip,reach} from '../kit.mjs';

const CU=cam(640,330,1.25,640,326,1.36);
const wide=cam(640,360,1,640,364,1.06),two=cam(420,384,1.6),oC=cam(530,384,1.75),dC=cam(366,384,1.75),gC=cam(912,384,1.72),og=cam(726,382,1.45),all=cam(640,372,1.12);
const cold=[
  ['ext',null,3,'',cam(640,360,1.12,540,350,1.22),{label:'ext'}],
  ['desk','d',2.2,"You're the new night man.",two,{label:'hello'}],
  ['desk','o',2.6,"Owen Pruitt. I've read the manual.",oC],
  ['desk','d',1.8,'We have a manual?',dC],
  ['desk','o',3.4,'Page one. You greet me: "Good evening, associate."',two,{perf:{o:'present'}}],
  ['desk','d',1.8,'Good evening, hon.',dC],
  ['moth','m',2.8,'Do you have a room... with a lamp?',gC,{label:'moth'}],
  ['moth','o',2.2,'One lamp per room. Page twelve.',og],
  ['moth','d',2.8,"Take three, sugar. Don't tell him.",two,{label:'lamps',dir:{d:{gaze:'m'}}}],
  ['moth','o',1.4,"I'm right here.",oC,{dir:{o:{gaze:'d'}}}],
  ['moth','m',2,"...It's so beautiful.",gC,{dir:{m:{gaze:'lampB'}}}],
  ['desk','d',2.6,"Midnight. Ice run. Don't burn anything.",two,{label:'icerun'}],
  ['ray','r',3,'Evening. Is there a Lorraine staying here?',gC,{label:'ray'}],
  ['ray','o',3.2,'I can neither confirm nor deny that we have any guest.',oC,{perf:{o:'present'}}],
  ['ray','r',2.8,"...Right. I'll wait in the car.",gC,{dir:{r:{gaze:'none'}}}],
  ['ray','o',2,'The lot is for guests.',og],
  ['ray','r',1.8,"Then I won't be long.",gC],
  ['ray','o',1.8,'Textbook.',oC,{label:'textbook',dir:{o:{gaze:'camera',emotion:'triumphant'}}}],
  ['call',null,2.2,'',cam(420,384,1.5),{label:'ring'}],
  ['call','d',2.8,'Not yet, hon. No car.',dC,{label:'notyet'}],
  ['ledger',null,3.6,'',cam(640,360,1,640,350,1.14),{label:'ledger'}],
  ['call','o',2.8,'Room seven has not checked out since 1986.',oC],
  ['call','d',1.8,"She's particular.",dC],
  ['closeO','o',2.8,"Checkout is at eleven. I'm going to check her out.",CU,{label:'vow'}],
  ['closeD','d',2,'...Oh, honey.',CU],
  ['title',null,4.2,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['math','o',3,'Fourteen thousand, six hundred and ten nights.',oC,{label:'math',perf:{o:'typing'}}],
  ['bill',null,4,'',cam(640,360,1,640,350,1.12),{label:'bill'}],
  ['math','d',2,'At nineteen dollars?',dC],
  ['math','o',2.2,'Why IS it nineteen?',oC],
  ['math','d',3,'Rate locks when you check in. Page thirty.',two],
  ['math','o',1.6,'You READ it?',oC],
  ['math','d',2.4,'I wrote on it. Nice flat surface.',dC],
  ['vamp','v',2.6,'I require a room. Until dusk.',gC,{label:'vamp'}],
  ['vamp','o',1.6,'Photo ID.',oC],
  ['vamp','v',2,'I do not photograph.',gC],
  ['vamp','o',2.4,'Then a second form of ID.',og],
  ['vamp','v',2.8,'Also, I cannot enter unless I am invited.',gC],
  ['vamp','o',2.6,'I am not authorised to invite anyone.',oC],
  ['vamp','d',2.2,'Come on in, sweetie.',two,{label:'invite',perf:{d:'present'},dir:{d:{gaze:'v'}}}],
  ['vamp','o',1.8,"That's a liability.",oC,{dir:{o:{gaze:'d'}}}],
  ['vamp','d',1.8,"That's manners.",dC,{dir:{d:{gaze:'o'}}}],
  ['wolf','w',2,'Got any rooms?',gC,{label:'wolf'}],
  ['wolf','o',1.6,'No pets.',oC],
  ['wolf','w',1.8,"I'm not a pet.",gC],
  ['wolf','o',3,"Then you're a guest. Guests don't shed.",og],
  ['wolf','d',3,'Room nine. Washable sheets. Here, take the roller.',two,{label:'roller',dir:{d:{gaze:'w'}}}],
  ['wolf','w',2.4,'...Nobody ever gives me the roller.',gC],
  ['dotCut','d',4,'First week, a clerk counts the towels.',cam(640,360,1,640,360,1.06),{label:'dotCut'}],
  ['dotCut','d',3,'Then one night he stops. Then he works here.',cam(640,362,1.1)],
  ['dotCut',null,1.8,'',cam(640,362,1.14)],
  ['owenCut','o',3.6,"I'm not against kindness.",cam(640,360,1,640,360,1.06),{label:'owenCut'}],
  ['owenCut','o',2.8,"I'd just like it to be on a form.",cam(640,362,1.14)]
];
const act2=[
  ['knock','o',3.2,'Rule eight. Unpaid balances are delivered in person.',two,{label:'rule8',perf:{o:'present'}}],
  ['knock','d',2.2,"Nobody knocks on seven.",dC],
  ['knock','o',2,"That's not in the manual.",oC],
  ['knock','d',1.6,"It's in pencil.",dC],
  ['pencil',null,3.8,'',cam(640,360,1,640,352,1.14),{label:'pencil'}],
  ['door',null,3.4,'',cam(640,360,1.04,640,366,1.16),{label:'door'}],
  ['open','l',2,'Is it the car?',cam(640,380,1.5),{label:'car'}],
  ['open',null,1.8,'',cam(530,384,1.55),{label:'beat'}],
  ['open','o',1.8,"It's the bill.",cam(440,384,1.72)],
  ['open','l',1.4,'Oh.',cam(640,384,1.75),{dir:{l:{emotion:'nervous'}}}],
  ['open','o',4.8,'Two hundred and seventy-seven thousand, five hundred and ninety dollars.',cam(530,384,1.55)],
  ['open','l',2,'Is that a lot now?',cam(640,384,1.7)],
  ['open','o',2,'It was a lot THEN.',cam(440,384,1.72)],
  ['inside','l',2.6,"It's all right. I'm packed.",cam(640,368,1.12,640,372,1.2),{label:'inside'}],
  ['inside','o',1.4,'Since when?',cam(830,384,1.7)],
  ['inside','l',2,'Since the first night.',cam(520,384,1.7)],
  ['inside','l',3.4,"Ray went for gas. He said, wait here. Don't move.",cam(520,384,1.62,520,384,1.75),{label:'gas'}],
  ['inside','o',2.2,"...And you haven't.",cam(830,384,1.7)],
  ['inside','l',2,"I'm very good at it.",cam(520,384,1.7)],
  ['inside','o',2.4,"You haven't aged a day.",cam(675,384,1.45)],
  ['inside','l',2,"I haven't checked out.",cam(520,384,1.75)],
  ['inside','o',2.6,'Is it possible he... forgot?',cam(830,384,1.75),{dir:{o:{emotion:'shy'}}}],
  ['inside','l',3,'Ray forgot his shoes once. Never me.',cam(520,384,1.62),{label:'shoes'}],
  ['inside','l',2.8,"If he'd come asking, somebody would've told me.",cam(520,384,1.62,520,382,1.75),{label:'told'}],
  ['books','o',2.6,'How has nobody thrown her out?',oC,{label:'books'}],
  ['books','d',1.4,'She pays.',dC],
  ['paid',null,3.8,'',cam(640,360,1,640,350,1.14),{label:'paid'}],
  ['books','o',2.6,"That's you. Thirty years of you.",oC],
  ['books','d',3.4,'Nineteen a night. Some weeks I eat a lot of soup.',cam(366,384,1.62,366,382,1.75),{label:'soup'}],
  ['books',null,2,'',two],
  ['books','o',2,'And before you?',oC],
  ['books','d',3.2,'Pettibone. Very by the book. He left notes.',two]
];
const act3=[
  ['note',null,3,'',cam(640,360,1,640,356,1.06),{label:'note'}],
  ['note','o',3.6,'"Young man with a gas can asked for a Lorraine."',cam(640,356,1.06,640,352,1.1),{offscreen:true}],
  ['note','o',4.2,'"Told him I can neither confirm nor deny. Very proud."',cam(640,352,1.1,640,348,1.16),{offscreen:true}],
  ['closeO','o',2.6,'...I said that. Tonight. To a man.',CU,{label:'said'}],
  ['books','d',1.8,'What man, hon?',dC],
  ['memory',null,3,'',cam(880,380,1.45,940,400,1.75),{label:'memory'}],
  ['books','o',2.8,'He had a gas can, Dot.',oC],
  ['books','d',3,"I'm always out on the ice run...",dC,{dir:{d:{emotion:'nervous',gaze:'none'}}}],
  ['park',null,2.8,'',cam(640,360,1,660,366,1.08),{label:'park'}],
  ['park','r',2.4,"Still can't confirm?",cam(912,384,1.6)],
  ['park','o',3.2,"Guest presence is confidential. Rule five.",cam(420,384,1.6),{label:'rule5'}],
  ['park','d',2,'So break it! I would!',cam(340,384,1.7),{perf:{d:'argue'}}],
  ['park','o',2.2,"No. I don't break rules.",cam(480,384,1.75),{dir:{o:{gaze:'d'}}}],
  ['park',null,2.4,'',cam(420,384,1.5),{label:'think',dir:{o:{gaze:'none'},d:{gaze:'o',emotion:'suspicious'}}}],
  ['park','o',2.8,'Rule five protects GUESTS.',cam(480,384,1.75),{label:'protects',perf:{o:'point'}}],
  ['stampIt',null,3,'',cam(640,360,1.12,640,356,1),{label:'stamp'}],
  ['park','o',2.6,'She is no longer a guest.',cam(480,384,1.65)],
  ['park','o',2.4,'She is a woman in a building.',cam(420,384,1.5)],
  ['park','o',2.4,'I can confirm her all I like.',cam(480,384,1.75)],
  ['park','d',2.4,"Oh, that's filthy. I love it.",cam(340,384,1.7)],
  ['closeO','o',2.6,'LORRAINE IS HERE! CONFIRMED!',cam(640,330,1.3,640,324,1.42),{label:'shout'}],
  ['reunion',null,3.4,'',cam(640,360,1.05,700,370,1.2),{label:'reunion'}],
  ['reunion','r',2.2,'I got the gas.',cam(850,384,1.65)],
  ['reunion','l',2.2,'You took your time.',cam(690,384,1.65)],
  ['reunion','r',2.4,"They wouldn't confirm you.",cam(850,384,1.72)],
  ['reunion','l',2,'You got old.',cam(690,384,1.75),{label:'old'}],
  ['reunion','r',1.8,"You didn't.",cam(850,384,1.75)],
  ['reunion',null,3.6,'',cam(765,384,1.45,765,382,1.7),{label:'hold'}],
  ['front','r',2.6,"It's late. We'll need a room.",cam(890,384,1.5),{label:'front'}],
  ['front','o',3.2,'New stay, new rate. Eighty-nine dollars.',oC],
  ['front','l',2,"...Then we'll wait.",cam(890,384,1.55)],
  ['front','o',1.6,'NO.',oC,{perf:{o:'argue'}}],
  ['front',null,2,'',cam(420,384,1.5),{label:'weigh',dir:{o:{gaze:'d'},d:{gaze:'o'}}}],
  ['front','o',2.6,'Nineteen. I must have misread.',cam(530,384,1.65,530,382,1.75),{label:'nineteen'}],
  ['front','d',2.4,'Good evening, associate.',dC,{label:'assoc',dir:{d:{gaze:'o'}}}]
];
const tag=[
  ['alone',null,3.6,'',cam(640,366,1.05,560,376,1.3),{label:'alone'}],
  ['alone',null,2.6,'',cam(530,384,1.75),{label:'find',dir:{o:{gaze:'regcard'}}}],
  ['dotCard',null,5,'',cam(640,360,1,640,350,1.16),{label:'dotCard'}],
  ['back','d',2.4,'Ice! Anybody come by?',two,{label:'back'}],
  ['back','o',2.8,'Dot. Did you ever check out?',cam(530,384,1.75)],
  ['closeD',null,3,'',CU,{label:'stare'}],
  ['closeD','d',2.2,'...Ice?',cam(640,326,1.36,640,324,1.4)],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,62],[act1,68],[act2,77],[act3,69],[tag,24]];

function scenes(at){
  const O_=put('o',530,700,1.04,{z:500}),D_=put('d',300,704,1.04,{z:501});
  const guest=(id,o={})=>put(id,912,694,1.04,{z:502,...o});
  const deskProps=(o={})=>[prop('desk',W.desk(),410,704,800),prop('bell',W.bell(),232,530,820),prop('phone',W.phone(),660,532,815),...(o.ledger===false?[]:[prop('ledger',W.ledger(),420,532,818)])];
  const office=(id,name,placements,props=[],o={})=>({id,name,...dusk,backdrop:W.lobby(),placements,props:[...deskProps(o),...props]});
  const insert=(id,name,art,props=[])=>({id,name,...dusk,backdrop:art,placements:[],props});
  const manual=prop('manual',W.manual(),-80,-190,830,{ownerId:'o'});
  const can=prop('gascan',W.gascan(),92,-214,830,{ownerId:'r'});
  return [
    {id:'ext',name:'The Blue Moth',...night,backdrop:W.lot(),placements:[],props:[prop('car',W.car(),900,700,300,{scale:.9})]},
    office('desk','The front desk',[O_,D_],[manual]),
    office('moth','A moth at the desk',[O_,D_,guest('m')],[
      prop('lampA',W.lamp(),350,502,822,{end:at.lamps+.4}),prop('lampB',W.lamp(),912,460,830,{start:at.lamps+.4,path:[{at:at.lamps+1.2,x:858,y:488}]}),
      prop('lampC',W.lamp(),200,502,823,{end:at.lamps+.9}),prop('lampD',W.lamp(),990,480,830,{start:at.lamps+.9}),prop('lampE',W.lamp(),760,530,810,{start:at.lamps+1.3})]),
    office('ray','A man with a gas can',[O_,guest('r')],[can,manual]),
    office('call','Line seven',[O_,D_],[prop('light',W.lineLight(),660,458,840,{end:at.notyet}),prop('hand',W.handset(),86,-318,830,{ownerId:'d',start:at.notyet-.2,scale:.8})]),
    insert('ledger','The register',W.card([['GUEST REGISTER',34,'#7a2f36'],['ROOM 7',64],['IN:  DECEMBER 26, 1986',36],['OUT:  ______________',36,'#a3241d']])),
    ...['o','d'].map((a)=>({id:'close'+a.toUpperCase(),name:'Close',...dusk,backdrop:W.lobby(),placements:[put(a,640,1130,2.4,{z:500})],props:[]})),
    insert('title','Title card',W.title('Episode one: Checkout is at eleven')),
    office('math','The sums',[O_,D_],[manual]),
    insert('bill','The bill',W.card([['BLUE MOTH MOTOR INN',30,'#2f5fa0'],['ROOM 7',44],['14,610 nights  x  $19.00',40],['one (1) extra towel, 1991:  $0.00',26,'#7b8790'],['TOTAL  $277,590.00',56,'#a3241d']])),
    office('vamp','No photograph',[O_,D_,guest('v')]),
    office('wolf','No pets',[O_,D_,guest('w')],[prop('roller',W.lintRoller(),356,500,830,{scale:1.2,start:at.roller,end:at.roller+1.3,path:[{at:at.roller+1.25,x:850,y:500}]}),prop('rollerW',W.lintRoller(),-84,-185,830,{ownerId:'w',scale:1.2,start:at.roller+1.3})]),
    {id:'dotCut',name:'Dot, to camera',...dusk,backdrop:W.iceCorner(),placements:[put('d',640,850,1.5,{z:500})],props:[]},
    {id:'owenCut',name:'Owen, to camera',...dusk,backdrop:W.closet(),placements:[put('o',640,850,1.5,{z:500})],props:[]},
    office('knock','Rule eight',[O_,D_],[prop('billO',W.bill(),84,-185,830,{ownerId:'o'}),manual]),
    insert('pencil','In pencil',W.card([['HOUSE RULES, page 91',30,'#7b8790'],['(in pencil)',24,'#7b8790'],["DON'T KNOCK ON SEVEN.",48,'#4a4f55'],['She gets her hopes up.',40,'#4a4f55'],['- Dot',30,'#4a4f55']])),
    {id:'door',name:'Room 7',...night,backdrop:W.walkway(),placements:[put('o',420,690,1.04,{z:500,path:[{at:at.door,x:180,y:690},{at:at.door+2.4,x:420,y:690}]})],props:[prop('billO',W.bill(),84,-185,830,{ownerId:'o'})]},
    {id:'open',name:'The door opens',...night,backdrop:W.walkway({open:true}),placements:[put('o',410,694,1.04,{z:500}),put('l',660,668,1,{z:490})],props:[prop('billO',W.bill(),84,-185,830,{ownerId:'o'})]},
    {id:'inside',name:'Still 1986',...dusk,backdrop:W.room7(),placements:[put('l',520,696,1.04,{z:500}),put('o',830,700,1.04,{z:501})],props:[prop('case',W.suitcase(),300,468,520,{scale:1.1})]},
    office('books','The tip jar',[O_,D_]),
    insert('paid','Paid',W.card([['ROOM 7  PAYMENTS',34,'#7a2f36'],['Dec 23    $19    paid - tip jar - D.',34],['Dec 24    $19    paid - tip jar - D.',34],['Dec 25    $19    paid - tip jar - D.',34],['(10,957 more like this)',28,'#7b8790']])),
    insert('note','The note',W.card([['NIGHT LOG.  DEC 26, 1986.  2:10 A.M.',30,'#2f5fa0'],['Young man with a gas can',40],['asked for a Lorraine. Told him',40],['I can neither confirm nor deny.',40,'#a3241d'],['Followed procedure. Very proud.',40],['- Pettibone',30]])),
    office('memory','An hour ago',[guest('r')],[can],{ledger:false}),
    {id:'park',name:'The car park',...night,backdrop:W.lot(),placements:[put('d',300,704,1.04,{z:501}),put('o',500,700,1.04,{z:500}),put('r',912,696,1.04,{z:502})],props:[can,manual,prop('car',W.car(),1090,704,600,{scale:.8})]},
    insert('stampIt','Checked out',W.card([['REGISTRATION CARD',34,'#2f5fa0'],['ROOM 7:  LORRAINE',48],['arrived December 26, 1986',30]]),[
      prop('mark',{...W.stampMark()},640,455,40,{start:at.stamp+.9}),prop('stamper',W.stamp(),640,190,60,{scale:2.6,end:at.stamp+1.4,path:[{at:at.stamp+.8,x:640,y:430},{at:at.stamp+1.1,x:640,y:430},{at:at.stamp+1.4,x:900,y:180}]})]),
    {id:'reunion',name:'The car park, later',...night,backdrop:W.lot(),placements:[put('l',690,696,1.04,{z:501,path:[{at:at.reunion,x:480,y:696},{at:at.reunion+2.8,x:690,y:696}]}),put('r',850,696,1.04,{z:502})],props:[can,prop('car',W.car(),1090,704,600,{scale:.8}),prop('case',W.suitcase(),-80,-90,830,{ownerId:'l',scale:.9})]},
    office('front','A new stay',[O_,D_,put('l',830,696,1,{z:502}),put('r',978,694,1.02,{z:503})],[can,prop('key',W.roomKey(),92,-232,830,{ownerId:'o',start:at.nineteen+1})]),
    office('alone','The drawer',[O_],[prop('regcard',W.regCard(),84,-190,830,{ownerId:'o',start:at.find})]),
    insert('dotCard','A second card',W.card([['REGISTRATION CARD',34,'#2f5fa0'],['ROOM 12:  DOT',56],['arrived June 1996',34],['nights:  ONE',34],['checked out:  ______________',38,'#a3241d']])),
    office('back','Ice',[O_,D_],[prop('ice',W.iceBucket(),84,-180,830,{ownerId:'d'}),prop('regcard',W.regCard(),84,-190,830,{ownerId:'o'})]),
    {id:'black',name:'Cut to black',...night,backdrop:black(),placements:[],props:[]}
  ];
}
const book={handTarget:grip('manual','left',[0,10])};
const canHand={handTarget:grip('gascan','right',[0,0])};
const looks={
  desk:{o:{gaze:'d',...book},d:{gaze:'o'}},
  moth:{o:{gaze:'m',emotion:'impatient'},d:{gaze:'m',emotion:'warm'},m:{gaze:'o'}},
  ray:{o:{gaze:'r',emotion:'confident',...book},r:{gaze:'o',...canHand}},
  call:{o:{gaze:'d',emotion:'suspicious'},d:{gaze:'o',handTarget:grip('hand','right',[0,10])}},
  closeO:{o:{gaze:'camera',emotion:'triumphant'}},closeD:{d:{gaze:'camera',emotion:'nervous'}},
  math:{o:{gaze:'d',emotion:'confident'},d:{gaze:'o'}},
  vamp:{o:{gaze:'v',emotion:'suspicious'},d:{gaze:'o'},v:{gaze:'o'}},
  wolf:{o:{gaze:'w',emotion:'suspicious'},d:{gaze:'o'},w:{gaze:'o'}},
  dotCut:{d:{gaze:'camera'}},owenCut:{o:{gaze:'camera',emotion:'neutral'}},
  knock:{o:{gaze:'d',emotion:'confident',handTarget:grip('billO','right',[0,0])},d:{gaze:'o',emotion:'nervous'}},
  door:{o:{gaze:'none',handTarget:grip('billO','right',[0,0])}},
  open:{o:{gaze:'l',handTarget:grip('billO','right',[0,0])},l:{gaze:'o'}},
  inside:{o:{gaze:'l'},l:{gaze:'o'}},
  books:{o:{gaze:'d'},d:{gaze:'o'}},
  memory:{r:{gaze:'none',emotion:'shy',...canHand}},
  park:{o:{gaze:'r',emotion:'nervous',...book},d:{gaze:'o',emotion:'impatient'},r:{gaze:'o',...canHand}},
  reunion:{l:{gaze:'r',emotion:'warm',handTarget:grip('case','left',[0,-60])},r:{gaze:'l',emotion:'warm',...canHand}},
  front:{o:{gaze:'r',emotion:'confident',handTarget:grip('key','right',[0,0])},d:{gaze:'o',emotion:'suspicious'},l:{gaze:'o'},r:{gaze:'o',...canHand}},
  alone:{o:{gaze:'none'}},
  back:{d:{gaze:'o',handTarget:grip('ice','right',[0,0])},o:{gaze:'d',emotion:'suspicious',handTarget:grip('regcard','right',[0,0])}}
};

const make=()=>show.build({
  number:1,name:'Checkout Is At Eleven',brief:'A new night clerk bills Room 7 for forty years of nights.',acts,scenes,looks,
  overlays:at=>[
    {type:'lower-third',start:at.ext+.3,duration:2.6,title:'Blue Moth Motor Inn',detail:'Night shift. 11:58 p.m.'},
    {type:'lower-third',start:at.dotCut+.3,duration:3,title:'Night desk, 30 years',detail:'Rules broken: all, gently'},
    {type:'lower-third',start:at.owenCut+.3,duration:3,title:'Night desk, 40 minutes',detail:'Rules broken: none'},
    {type:'lower-third',start:at.memory+.2,duration:2.6,title:'One hour ago',detail:'Textbook.'}
  ],
  sound(at,{q,bed}){
    bed('wind_breeze',0,at.hello,.6);bed('amb_studio_room',at.hello,at.title,.7);
    bed('music_warm_pad',0,at.hello+4,.7,'music',{fadeOut:.6});
    q('door_open_creak',at.moth,{gain:.4});bed('music_mystery_pizzicato',at.moth,at.icerun,.8,'music',{fadeOut:.2});
    q('commercial_sparkle',at.lamps+1,{gain:.35});q('door_open_creak',at.ray,{gain:.35});
    bed('music_mystery_pizzicato',at.icerun,at.textbook,.55,'music',{fadeOut:.2});
    q('phone_ring_classic',at.ring,{gain:.4,duration:2.2});q('drawer_open',at.ledger,{gain:.35});q('paper_rustle',at.ledger+.4,{gain:.4});
    bed('music_suspense_pulse',at.ledger,at.vow,.5,'music',{fadeOut:.2});q('music_suspense_stab',at.vow+2,{kind:'music',gain:.35});
    q('music_jazz_sting',at.title+.2,{kind:'music',gain:.7});bed('amb_studio_room',at.title,at.door,.7);
    bed('music_mystery_pizzicato',at.title+3,at.vamp,.7,'music',{fadeOut:.2});
    q('keyboard_typing',at.math,{gain:.35});q('clipboard_clack',at.bill,{gain:.4});
    q('thunder_roll',at.vamp,{gain:.3,duration:3});bed('music_suspense_pulse',at.vamp,at.invite,.45,'music',{fadeOut:.2});
    bed('music_mystery_pizzicato',at.invite+1,at.dotCut,.7,'music',{fadeOut:.2});q('door_open_creak',at.wolf,{gain:.35});q('fabric_rustle',at.roller+.2,{gain:.4});
    bed('music_warm_pad',at.dotCut,at.door,.55,'music',{fadeOut:.4});q('paper_rustle',at.pencil,{gain:.4});
    bed('wind_breeze',at.door,at.inside,.65);for(let i=0;i<3;i++)q('footstep_concrete',at.door+.3+i*.6,{gain:.4});q('door_knock',at.door+2.4,{gain:.5});
    q('door_open_creak',at.car-.6,{gain:.45});
    bed('amb_studio_room',at.inside,at.park,.7);bed('music_warm_pad',at.inside,at.books,.65,'music',{fadeOut:.3});
    bed('music_mystery_pizzicato',at.books,at.paid,.5,'music',{fadeOut:.2});bed('music_warm_pad',at.paid,at.note,.75,'music',{fadeOut:.2});
    q('paper_rustle',at.note,{gain:.45});bed('music_suspense_pulse',at.note,at.said,.45,'music',{fadeOut:.15});q('music_suspense_stab',at.said+1.8,{kind:'music',gain:.4});
    bed('music_suspense_pulse',at.memory,at.park,.5,'music');
    bed('wind_breeze',at.park,at.front,.65);bed('music_mystery_pizzicato',at.park,at.think,.6,'music',{fadeOut:.15});q('riser_short',at.protects,{gain:.3});
    q('impact_thud',at.stamp+.82,{gain:.45});bed('music_news_bed',at.stamp+1,at.shout,.4,'music',{fadeOut:.1});
    q('music_romantic_swell',at.reunion+.2,{kind:'music',gain:.7});bed('music_warm_pad',at.reunion,at.front,.7,'music',{fadeOut:.3});
    bed('amb_studio_room',at.front,at.black,.7);bed('music_mystery_pizzicato',at.front,at.weigh,.6,'music',{fadeOut:.1});
    q('glass_clink',at.nineteen+1,{gain:.4});bed('music_warm_pad',at.nineteen+1,at.dotCard,.65,'music',{fadeOut:.2});
    q('drawer_open',at.alone+1,{gain:.45});q('paper_rustle',at.find,{gain:.4});bed('music_suspense_pulse',at.dotCard,at.back,.5,'music',{fadeOut:.1});
    q('door_close',at.back,{gain:.4});q('glass_clink',at.back+.5,{gain:.35});q('music_comedy_punctuation',at.blackEnd-2.6,{kind:'music',gain:.55});
  }
});
export default make;
