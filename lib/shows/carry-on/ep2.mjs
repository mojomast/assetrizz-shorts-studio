// CARRY ON, episode two: "Nothing to Declare". One green door, one honest man,
// and four hours of paperwork.
import * as A from '../../substandard-art.mjs';
import {cam,day,dusk,grip,night,prop,put,shake} from '../kit.mjs';
import {show} from './world.mjs';
import * as W from './world.mjs';
import * as N from './ep2-art.mjs';

// Standing shots at the counter: Matthew 290, Kyle 430, Marchetti 1010.
const MK=cam(430,384,1.5),M=cam(368,384,1.75),K=cam(430,384,1.75),OO=cam(913,384,1.75),WIDE=cam(640,360,1,652,364,1.06);
const CLOSE=cam(640,330,1.25,640,326,1.36);
const cold=[
  ['brief','l',4,'Douglas has recovered the package. It came with a note.',cam(700,372,1.08,720,376,1.18),{label:'brief'}],
  ['noteIn',null,4.6,'',cam(640,360,1,640,366,1.08),{label:'note'}],
  ['brief','m',1.4,'Textbook.',cam(398,384,1.7),{perf:{m:'triumphant'}}],
  ['brief','l',3,'There is a textbook, Matthew. You are not in it.',cam(880,384,1.7)],
  ['brief','l',3.7,'Today you walk through one green door. That is the entire job.',cam(760,376,1.25)],
  ['brief','k',2.2,'What if somebody asks us a question?',cam(398,384,1.7)],
  ['brief','l',2,'Nobody will ask you a question.',cam(870,384,1.75)],
  ['brief','k',1.8,'What if they ask NICELY?',cam(398,384,1.75),{label:'nicely'}],
  ['hall',null,3,'',cam(640,360,1,650,364,1.05),{label:'hall'}],
  ['hall','m',2.7,'Nine seconds, door to door. Just act normal.',cam(840,384,1.5)],
  ['hall','k',2.4,'Is that why the suitcase says NORMAL?',cam(880,384,1.7)],
  ['labelIn',null,2.4,'',cam(640,360,1,640,352,1.1),{label:'labelled'}],
  ['hall',null,2.6,'',cam(720,372,1.12,560,376,1.2),{label:'walk'}],
  ['hall','k',1.9,'Matt. Read the small sign.',cam(560,384,1.5)],
  ['signIn',null,2.4,'',cam(310,150,2.4,310,166,2.4),{label:'sign'}],
  ['hall','m',2.3,"It's a door, Kyle. It's being rhetorical.",cam(500,384,1.65)],
  ['hall','k',1.7,"But I'm NOT sure.",cam(600,384,1.75)],
  ['closeK','k',3.2,"Excuse me, officer? I'd like to declare something.",CLOSE,{label:'declare'}],
  ['title',null,4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['desk1','o',2.2,'Of course, sir. How can I help?',cam(640,360,1,680,366,1.1),{label:'desk'}],
  ['desk1','k',1.7,'She asked NICELY.',K,{dir:{k:{gaze:'m'}}}],
  ['desk1','o',1.4,'Names, please.',OO],
  ['signPan',null,2.8,'',cam(415,350,1.55,866,350,1.55),{label:'pan'}],
  ['desk1','m',2.5,'Nathan. Nathan Todeclare.',M],
  ['desk1','k',1.4,'Kyle!',K,{perf:{k:'big-wave'}}],
  ['desk1','o',2,'And what are you declaring, Kyle?',OO],
  ['desk1','k',2.5,'When I was nine, I kept a library book.',MK,{label:'book'}],
  ['closeOd','o',2.6,'Does it contain any plants, seeds or soil?',CLOSE],
  ['desk1','k',1.6,"It's about boats.",K],
  ['desk1','o',2.2,"That's fine, sir. You may go through.",OO,{perf:{o:'point-left'}}],
  ['desk1','m',1.8,'LOVELY. Thank you. Goodbye.',MK,{perf:{m:'big-wave'},dir:{m:{gaze:'k'}}}],
  ['closeK','k',1.8,"There's more.",CLOSE,{label:'more'}],
  ['desk1','k',3,'I told a hairdresser I loved it. I did not love it.',cam(640,364,1.08)],
  ['desk1','k',2.8,"And I took two mints. The sign said 'take one'.",K],
  ['desk1','m',2,'You gave ME one of those mints!',MK,{dir:{m:{gaze:'k'},k:{gaze:'m'}}}],
  ['desk1','k',1.8,"That's called receiving, Matt.",MK,{dir:{k:{gaze:'m'},m:{gaze:'k'}}}],
  ['desk1','o',1.8,'May I lean on this?',cam(800,384,1.45),{label:'lean'}],
  ['leanIn',null,3,'',cam(590,380,1.36,590,382,1.46),{label:'leaning'}],
  ['cutaway','o',4,'Twenty years. I once opened a trombone case and found a swan.',cam(700,380,1.05,790,372,1.4),{label:'cutaway'}],
  ['cutaway','o',2.3,'It was a shorter conversation.',cam(790,372,1.55)],
  ['cutaway',null,2.4,'',cam(740,368,1.6),{label:'swan'}],
  ['dogIn',null,3.2,'',cam(640,360,1),{label:'dog'}],
  ['dogIn','o',2.9,'Biscuit only sits when he has found something.',OO],
  ['dogIn',null,2.2,'',cam(560,384,1.3,560,384,1.4),{label:'dread',dir:{m:{gaze:'case',emotion:'nervous'},k:{gaze:'case'},o:{gaze:'k'}}}],
  ['dogIn','o',2,'Sir. What is in your jacket?',OO],
  ['dogIn','k',2.5,"...I don't want to say it in front of him.",K],
  ['ham','k',1.9,'Ham.',CLOSE,{label:'ham'}]
];
const CL=cam(560,384,1.65);
const act2=[
  ['desk2','k',3.4,'And this is Alan. There were forty gnomes. I kept one.',cam(640,360,1,600,370,1.14),{label:'alan'}],
  ['desk2','o',2.6,'The gnome is fine. The sandwich is a problem.',OO],
  ['desk2','m',1.9,'The SANDWICH is the problem?',M,{perf:{m:'surprised'}}],
  ['desk2','k',1.7,'Could Biscuit have it?',K],
  ['desk2','o',1.6,'Biscuit is working.',OO],
  ['dogTalk',null,4.4,'',cam(660,360,1.05,690,370,1.12),{label:'dogTalk'}],
  ['desk2','o',2.6,"Biscuit. Get off the gentlemen's suitcase.",cam(800,384,1.45),{label:'off'}],
  ['desk2','m',1.6,"No, no. He's FINE there.",MK,{perf:{m:'present'}}],
  ['desk2b','k',2.4,"Hi, Linda! We're still at customs.",K,{label:'phone'}],
  ['call','l',2.2,'Still? It is one DOOR, Kyle.',CL,{label:'call'}],
  ['desk2b','k',2.8,"The officer's lovely. We're doing the long form.",MK],
  ['call','l',2.8,'...Keep the pink copy. The yellow one fades.',CL],
  ['call','l',4,'Then check the bag in for the eight o\'clock. Airlines have a system.',CL],
  ['call','g',1.6,'Have they eaten?',cam(760,384,1.6)],
  ['desk2b','k',1.8,"It's under review.",K,{dir:{k:{gaze:'sandwich'}}}],
  ['desk2c','o',2.1,'What is your line of work, exactly?',OO,{label:'work'}],
  ['desk2c','k',1.1,'Travel.',MK],
  ['desk2c','m',1.1,'Soup.',MK],
  ['desk2c','o',2.1,'Travelling... soup.',OO,{label:'soup'}],
  ['desk2c','k',1.8,"I've been driving a bus.",K,{label:'bus'}],
  ['closeOd','o',1.8,'Are you a bus driver?',CLOSE],
  ['desk2c','k',2.1,"That's the bit I'm declaring.",K],
  ['desk2c','m',1.1,'WHEN?',M,{dir:{m:{gaze:'k'}}}],
  ['closeK','k',1.6,'Tuesdays.',cam(640,330,1.36)],
  ['desk2c','k',3.3,'I was also mayor of a village, briefly. There was a sash.',cam(640,364,1.08),{label:'sashy'}],
  ['desk2c','m',1.4,'WHERE WAS I?',M,{dir:{m:{gaze:'k'}},perf:{m:'argue'}}],
  ['closeK','k',1.6,'Parking.',cam(640,330,1.36)],
  ['closeM','m',2.6,"...I've done terrible things too.",CLOSE,{label:'terrible'}],
  ['closeM','m',2.4,'I once parked for two whole hours.',cam(640,326,1.4)],
  ['desk2c','o',1.6,'What was the limit?',OO],
  ['closeM','m',1.8,'...Three.',cam(640,326,1.4)],
  ['desk2c','k',2.6,'He went back and paid again, to be safe.',MK],
  ['desk2c','m',2.1,'I am a very dangerous man.',M,{perf:{m:'arms-folded'},label:'danger'}],
  ['desk2c','o',2.3,'Of course you are, sir.',cam(913,384,1.65,913,384,1.75),{label:'kindly'}]
];
const act3=[
  ['desk3',null,2.4,'',cam(640,360,1,650,364,1.06),{label:'late3'}],
  ['desk3','o',2.4,'The book. The bus. The sash.',OO],
  ['desk3','o',2.4,'Is there anything left? Anything at all?',cam(913,384,1.75)],
  ['desk3',null,2.2,'',cam(540,384,1.35,540,384,1.42),{label:'look',dir:{m:{gaze:'case'},k:{gaze:'case'}}}],
  ['desk3','m',1.7,'...2011.',M,{dir:{m:{gaze:'k'}}}],
  ['closeM2','m',3.4,"I told you the concert was cancelled. It wasn't.",CLOSE,{label:'concert'}],
  ['desk3','k',2.6,'I know. I was two rows behind you.',MK,{label:'knew'}],
  ['desk3','m',1.9,'...That was YOU singing?',M,{dir:{m:{gaze:'k'}}}],
  ['desk3','m',2,"Why didn't you say something?",MK],
  ['closeK2','k',3.4,'You were having such a nice time.',cam(640,330,1.25,640,324,1.42),{label:'nice'}],
  ['desk3',null,2,'',cam(430,384,1.55)],
  ['closeO','o',3.2,'They told me this job was mostly fruit.',CLOSE,{label:'fruit'}],
  ['desk3','m',2.8,"Kyle. There's one more thing I should tell you.",MK,{label:'onemore'}],
  ['desk3','m',2,"It's about the suitcase.",cam(500,384,1.6),{dir:{m:{gaze:'case'}}}],
  ['shift',null,2,'',cam(640,360,1,640,356,1.08),{label:'shift'}],
  ['desk3b','m',1.9,"It isn't really a travel com-",M,{label:'isnt'}],
  ['stampIn',null,2.4,'',shake(640,380,1.1,7),{label:'stamp'}],
  ['closeO','o',1.4,'No.',cam(640,330,1.36),{label:'no'}],
  ['desk3b','o',3.8,'If one more feeling lands on this counter, I have to X-ray it.',OO],
  ['desk3b','m',1.9,"But I'm trying to CONFESS.",M,{perf:{m:'argue'}}],
  ['desk3b','o',2.1,'And I am trying to go home.',OO],
  ['desk3b','o',3.3,'You have nothing to declare. Green door, Mr. Todeclare.',cam(640,364,1.08),{perf:{o:'point-left'}}],
  ['desk3b','k',1.7,'And the sandwich?',K],
  ['desk3b','o',2,'...Biscuit. Break.',OO,{label:'break'}],
  ['eat',null,2.6,'',cam(640,360,1.05,640,366,1.12),{label:'eat'}],
  ['exit',null,3.6,'',cam(640,360,1,560,364,1.1),{label:'exit'}],
  ['after','k',2.5,'We told the truth for FOUR HOURS!',cam(620,376,1.35),{label:'after',perf:{k:'celebrate'}}],
  ['after','m',1.5,'Textbook.',cam(540,384,1.75)],
  ['after','k',2.1,'What was the one more thing?',cam(620,384,1.6)],
  ['after','m',2.4,'...I ate your yoghurt.',cam(540,384,1.75),{dir:{m:{gaze:'camera'}}}],
  ['after','k',1.4,'I KNOW.',cam(700,384,1.75)],
  ['after','k',2.2,'Shall I take the suitcase for a bit?',cam(620,384,1.5)],
  ['after','m',2,"YOU'VE got the suitcase.",cam(620,384,1.5)],
  ['after',null,2.8,'',cam(620,372,1.2,620,376,1.32),{label:'hands',perf:{m:'shrug',k:'shrug'},dir:{m:{gaze:'camera',emotion:'nervous'},k:{gaze:'camera',emotion:'nervous'}}}]
];
const tag=[
  ['late',null,3.4,'',cam(640,360,1,680,366,1.1),{label:'late'}],
  ['late',null,3,'',cam(640,360,1.02),{label:'back',dir:{o:{handTarget:grip('case','left',[60,0])}}}],
  ['late',null,3.4,'',cam(640,360,1.02),{label:'take',dir:{k:{handTarget:grip('carried','right',[0,-88])}}}],
  ['formIn',null,4.8,'',cam(640,257,1.4,640,286,1.4),{label:'form'}],
  ['formIn',null,2.4,'',cam(560,560,2.2,560,560,2.3),{label:'crime'}],
  ['closeO3',null,3,'',cam(640,330,1.25,640,326,1.42),{label:'stare'}],
  ['traysIn',null,4,'',cam(640,360,1,680,380,1.08),{label:'trays'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,53],[act1,65],[act2,76],[act3,80],[tag,26]];

function scenes(at){
  const counter=prop('inspection',N.counter(),800,704,800),clock=t=>prop('clock',N.clock(t),640,142,5);
  const kase=prop('case',N.flatCase(),690,492,805),men=[put('m',290,704,1.02,{z:810}),put('k',430,706,1.02,{z:811})],o=put('o',1010,692,1.02,{z:700});
  const held=prop('case',N.normalCase(),-92,-62,820,{ownerId:'m'});
  const book=prop('book',N.book(),545,492,804,{scale:.9}),gnome=prop('alan',W.gnome(),835,492,804,{scale:.72});
  const sandwich=prop('sandwich',N.exhibit(),568,492,806,{scale:.95}),dogUp=prop('biscuit',N.sitDog(),690,384,806,{scale:.9});
  const phoneK=prop('mobile',W.phone(),46,-322,830,{ownerId:'k',scale:.72,rotation:-10}),sash=prop('sash',N.sash(),0,0,812,{ownerId:'k',scale:1});
  const wheel=prop('wheel',N.wheel(),900,492,803,{scale:.8}),pile=[counter,kase,prop('book',N.book(),500,492,803,{scale:.8}),gnome,sandwich,dogUp];
  const heap=prop('formB',N.paperwork(14),1075,492,804),cups=prop('cups',N.cups(4),975,492,805),slumped={...counter,art:N.counter(true)},tired=[slumped,...pile.slice(1),wheel,cups,heap];
  const alan=prop('alan',W.gnome(),100,-178,816,{ownerId:'k',scale:.62});
  const door=prop('door',N.doorPanel(),310,560,900),light=prop('doorway',N.doorway(),310,560,3);
  const close=(id,name,who,o={})=>({id,name,...(o.light??day),backdrop:W.customs(),placements:[put(who,640,1130,2.4,{z:700})],props:o.props??[]});
  return [
    {id:'brief',name:'Head office',...day,backdrop:W.office(),placements:[put('m',330,704,1.04,{z:810}),put('k',480,706,1.04,{z:811}),put('l',838,690,1.02,{z:700}),put('g',1110,694,1.04,{z:690})],
      props:[prop('deskfront',W.desk(),900,704,800),prop('returned',W.suitcase('#2f7fc0'),680,556,805),prop('letter',N.paperwork(1),900,552,806),prop('wool',N.knitting(),0,-232,695,{ownerId:'g',scale:.8})]},
    {id:'noteIn',name:'A note',...day,backdrop:N.note(),placements:[],props:[]},
    {id:'hall',name:'Customs hall',...day,backdrop:W.customs(),placements:[
      put('m',800,704,1.02,{z:810,path:[{at:at.walk+.1,x:800,y:704},{at:at.walkEnd-.3,x:470,y:704}]}),put('k',960,706,1.02,{z:811,path:[{at:at.walk+.3,x:960,y:706},{at:at.walkEnd-.6,x:640,y:706}]}),put('o',1150,690,1,{z:600})],
      props:[held,clock('14:02'),prop('smallprint',N.signSpot(),310,160,2)]},
    {id:'labelIn',name:'The label',...day,backdrop:N.labelClose(),placements:[],props:[]},
    {id:'signIn',name:'The sign',...day,backdrop:W.customs(),placements:[],props:[]},
    close('closeK','Kyle has a conscience','k'),
    {id:'title',name:'Title card',...day,backdrop:W.title('Episode two: Nothing to Declare'),placements:[],props:[]},
    {id:'desk1',name:'The counter',...day,backdrop:W.customs(),placements:[...men,o],props:[counter,kase,clock('14:12'),{...book,start:at.book+.4},]},
    {id:'leanIn',name:'Leaning on it',...day,backdrop:W.customs(),placements:[...men,put('o',830,692,1.02,{z:700})],props:[counter,kase,clock('14:20'),book,prop('formA',N.paperwork(1),700,441,806),prop('pen',N.pen(),728,420,830,{scale:.9})]},
    {id:'signPan',name:"Matthew's inspiration",...day,backdrop:N.signClose(),placements:[],props:[]},
    {id:'cutaway',name:'Confiscations',...dusk,backdrop:N.stores(),placements:[put('o',830,830,1.42)],props:[prop('trombone',N.tromboneCase(),470,470,30),prop('swan',N.swan(),610,430,20,{scale:.3,start:at.swan+.6,path:[{at:at.swan+.6,x:610,y:430,scale:.3},{at:at.swan+1.1,x:610,y:404,scale:1}]})]},
    {id:'dogIn',name:'Biscuit reports for duty',...day,backdrop:W.customs(),placements:[...men,o],props:[counter,kase,clock('14:31'),book,prop('formA',N.paperwork(3),690,441,806),prop('biscuitIn',W.dog(),1240,642,830,{end:at.dog+2.2,path:[{at:at.dog+.2,x:1240,y:642},{at:at.dog+2.1,x:560,y:642}]}),prop('biscuit',N.sitDog(),560,642,830,{start:at.dog+2.2})]},
    close('ham','Exhibit A','k',{props:[prop('sandwich',W.sandwich(),72,-292,720,{ownerId:'k',scale:.8})]}),
    {id:'desk2',name:'The counter, later',...day,backdrop:W.customs(),placements:[...men,o],props:[...pile,clock('15:41'),prop('cups',N.cups(1),965,492,804),prop('formB',N.paperwork(5),1065,492,804)]},
    {id:'desk2b',name:'A call from work',...day,backdrop:W.customs(),placements:[...men,o],props:[...pile,clock('16:05'),prop('cups',N.cups(1),965,492,804),prop('formB',N.paperwork(6),1065,492,804),phoneK]},
    {id:'desk2c',name:'The counter, later still',...day,backdrop:W.customs(),placements:[...men,o],props:[...pile,clock('16:20'),prop('cups',N.cups(2),965,492,804),prop('formB',N.paperwork(8),1065,492,804),{...wheel,start:at.bus+1}]},
    {id:'dogTalk',name:'Biscuit, on the record',...dusk,backdrop:N.stores(),placements:[],props:[prop('trombone',N.tromboneCase(),470,470,30),prop('swan',N.swan(),610,404,20),prop('plinth',N.counter(),840,704,35,{scale:.6}),prop('biscuitL',N.sitDog(),840,466,40,{scale:1.75,end:at.dogTalk+2.7}),prop('biscuitR',N.sitDog(),840,466,40,{scale:1.75,flip:true,start:at.dogTalk+2.7}),
      prop('trolley',N.trolley(),30,700,60,{scale:1.35,path:[{at:at.dogTalk+1.1,x:30,y:700},{at:at.dogTalk+4.1,x:1250,y:700}]})]},
    {id:'call',name:'Head office, waiting',...dusk,backdrop:W.office(),placements:[put('l',560,690,1.04,{z:700}),put('g',800,694,1.06,{z:699})],
      props:[prop('deskfront',W.desk(),600,704,800),prop('mobile',W.phone(),40,-318,830,{ownerId:'l',scale:.72,rotation:-10}),prop('wool',N.knitting(),0,-232,705,{ownerId:'g',scale:.85})]},
    close('closeM','Matthew, wounded','m'),
    close('closeOd','Officer Marchetti, checking','o'),
    ...[['desk3','The counter, much later','17:46'],['desk3b','The counter, at closing time','17:59']].map(([id,name,time])=>({id,name,...dusk,backdrop:W.customs(),placements:[...men,o],props:[...tired,clock(time),sash]})),
    close('closeM2','Matthew, honest','m',{light:dusk}),
    close('closeK2','Kyle, kind','k',{light:dusk,props:[{...sash,z:720}]}),
    close('closeO','Officer Marchetti has had enough','o',{light:dusk}),
    {id:'shift',name:'One minute to six',...dusk,backdrop:N.shiftClock(),placements:[],props:[]},
    {id:'stampIn',name:'Case closed',...dusk,backdrop:N.formPage(false),placements:[],props:[prop('verdict',N.stamp(),640,430,30,{scale:2.4,start:at.stamp+.3,path:[{at:at.stamp+.31,x:640,y:430,scale:2.4},{at:at.stamp+.45,x:640,y:430,scale:1.05}]})]},
    {id:'eat',name:'A well-earned break',...dusk,backdrop:W.customs(),placements:[],props:[prop('inspection',N.counter(true),640,704,20,{scale:1.05}),prop('biscuit',N.sitDog(),720,374,40,{scale:1.75}),prop('sandwich',W.sandwich(),540,466,60,{scale:1.5,end:at.eat+1,path:[{at:at.eat+.6,x:540,y:466},{at:at.eat+1,x:575,y:400,scale:.7}]}),prop('crumbs',N.crumbs(),540,474,60,{start:at.eat+1}),...[[600,240],[690,200],[780,250]].map(([x,y],i)=>prop('love'+i,N.heart(1.9),x,y,70,{start:at.eat+1.1+i*.3}))]},
    {id:'exit',name:'The green door',...dusk,backdrop:W.customs(),placements:[
      put('m',430,704,1.02,{z:810,path:[{at:at.exit+.2,x:430,y:704},{at:at.exit+2,x:275,y:566,scale:.74}]}),put('k',580,706,1.02,{z:809,path:[{at:at.exit+.4,x:580,y:706},{at:at.exit+2.4,x:352,y:564,scale:.74}]}),put('o',1010,692,1.02,{z:700})],
      props:[{...light,end:at.exit+2.7},{...door,start:at.exit+2.7},slumped,{...kase,x:760},clock('18:00'),cups,heap,sash,alan]},
    {id:'after',name:'The other side',...dusk,backdrop:W.terminal(),placements:[put('m',540,704,1.04,{z:700}),put('k',700,706,1.04,{z:701})],props:[sash,alan]},
    {id:'late',name:'After hours',...night,backdrop:W.customs(),placements:[
      put('k',310,562,.74,{z:810,start:at.back+.5,end:at.take+2.3,path:[{at:at.back+.6,x:310,y:562,scale:.74},{at:at.back+1.8,x:425,y:706,scale:1.02},{at:at.take+.7,x:425,y:706,scale:1.02},{at:at.take+2.1,x:310,y:562,scale:.74}]}),{...o,x:900}],
      props:[{...light,start:at.back+.5,end:at.take+2.3},{...door,end:at.back+.5},{...door,id:'doorAgain',start:at.take+2.3},slumped,{...kase,x:765,end:at.take,path:[{at:at.back+1.7,x:765,y:492},{at:at.back+2.6,x:585,y:492}]},prop('carried',N.normalCase(),92,-62,812,{ownerId:'k',start:at.take,end:at.take+2.3}),
        {...sash,start:at.back+.5,end:at.take+2.3},clock('18:04'),{...cups,x:985},{...heap,x:900}]},
    {id:'formIn',name:'The long form',...night,backdrop:N.formPage(),placements:[],props:[]},
    close('closeO3','Officer Marchetti, thinking about it','o',{light:night}),
    {id:'traysIn',name:'Filing',...night,backdrop:N.trays(),placements:[],props:[prop('formC',N.sheet(),60,240,40,{path:[{at:at.trays+.5,x:200,y:200},{at:at.trays+1.7,x:930,y:200},{at:at.trays+2.1,x:930,y:244}]})]},
    {id:'black',name:'Cut to black',...day,backdrop:A.black(),placements:[],props:[]}
  ];
}
const onCase=grip('case','left',[0,-88]);
const atDesk={m:{gaze:'o',emotion:'nervous'},k:{gaze:'o',emotion:'warm'},o:{gaze:'k'}};
const wilted={m:{gaze:'o',emotion:'exhausted'},k:{gaze:'m',emotion:'warm'},o:{gaze:'m',emotion:'exhausted'}};
const looks={
  brief:{m:{gaze:'l'},k:{gaze:'l'},l:{gaze:'m'},g:{gaze:'l'}},
  hall:{m:{gaze:'k',handTarget:onCase},k:{gaze:'m'},o:{gaze:'camera',emotion:'deadpan'}},
  closeK:{k:{gaze:'camera',emotion:'shy'}},desk1:atDesk,dogIn:{...atDesk,k:{gaze:'o',emotion:'shy'}},cutaway:{o:{gaze:'camera',emotion:'deadpan'}},leanIn:{m:{gaze:'case',emotion:'nervous'},k:{gaze:'case',emotion:'warm'},o:{gaze:'formA',handTarget:grip('pen','left',[0,24])}},closeOd:{o:{gaze:'camera',emotion:'suspicious'}},
  ham:{k:{gaze:'camera',emotion:'shy',handTarget:grip('sandwich','right',[0,110])}},
  desk2:{...atDesk,k:{gaze:'o',emotion:'warm'}},desk2c:atDesk,desk2b:{...atDesk,k:{gaze:'camera',emotion:'excited',handTarget:grip('mobile','right',[14,52])}},
  call:{l:{gaze:'camera',handTarget:grip('mobile','right',[14,52])},g:{gaze:'l'}},
  closeM:{m:{gaze:'camera',emotion:'shy'}},closeM2:{m:{gaze:'camera',emotion:'shy'}},closeK2:{k:{gaze:'camera',emotion:'warm'}},closeO:{o:{gaze:'camera',emotion:'exhausted'}},closeO3:{o:{gaze:'camera',emotion:'deadpan'}},
  desk3:wilted,desk3b:wilted,
  exit:{o:{gaze:'none',emotion:'exhausted'},k:{handTarget:grip('alan','right',[0,32])}},after:{m:{gaze:'k',emotion:'triumphant'},k:{gaze:'m',emotion:'excited',handTarget:grip('alan','right',[0,32])}},late:{o:{gaze:'formB',emotion:'exhausted'},k:{gaze:'o',emotion:'shy'}}
};
const stance={brief:{g:'hold-low'},call:{g:'hold-low'}};

const make=()=>show.build({
  number:2,name:'Nothing to Declare',brief:'One green door, one honest man, and four hours of paperwork.',acts,scenes,looks,stance,
  overlays:at=>[
    {type:'lower-third',start:at.hall+.3,duration:2.6,title:'Customs',detail:'Time required: nine seconds'},
    {type:'lower-third',start:at.cutaway+.4,duration:3.2,title:'Twenty years in customs',detail:'Has seen everything. Until today.'},
    {type:'lower-third',start:at.dogTalk+.4,duration:3.4,title:'Biscuit, K-9',detail:'Declined to comment'},
    {type:'lower-third',start:at.late3+.2,duration:2.1,title:'Nothing to Declare',detail:'Time elapsed: three hours, forty-four minutes'}
  ],
  sound:(at,{q,bed})=>{
    const M='music';
    // Room tone
    bed('amb_office',0,at.hall,.75);bed('amb_banquet_hall',at.hall,at.title,.5);bed('amb_newsroom',at.desk,at.cutaway,.5);bed('dishwasher_hum',at.cutaway,at.dog,.5);
    bed('amb_newsroom',at.dog,at.dogTalk,.5);bed('dishwasher_hum',at.dogTalk,at.off,.5);bed('amb_newsroom',at.off,at.late3,.5);bed('amb_studio_room',at.late3,at.after,.9);bed('amb_banquet_hall',at.after,at.late,.5);bed('amb_studio_room',at.late,at.black,.9);
    // Cold open: a scheme, until Kyle reads the small print
    bed('music_mystery_pizzicato',.3,at.nicely+.9,.85,M,{fadeOut:.1});bed('music_mystery_pizzicato',at.hall,at.sign,.85,M,{fadeOut:.1});
    q('drawer_open',.3,{gain:.35,duration:.7});q('paper_rustle',at.note+.1,{gain:.36,duration:1.4});q('commercial_whoosh_in',at.hall-.2,{gain:.25,duration:.8});
    q('footsteps_walk',at.walk+.2,{gain:.34,duration:2.2,fadeOut:.2});
    q('fabric_rustle',at.labelled+.05,{gain:.4,duration:.9});q('music_comedy_punctuation',at.labelled+.4,{kind:M,gain:.4,duration:1.2});q('music_suspense_stab',at.sign+.2,{kind:M,gain:.4,duration:2.2});
    q('music_jazz_sting',at.title,{kind:M,gain:.65,duration:2.6});
    // Act one
    bed('music_mystery_pizzicato',at.desk+1.6,at.more-.1,.6,M,{fadeOut:.1});bed('music_mystery_pizzicato',at.more+1.6,at.leaning,.6,M,{fadeOut:.1});
    q('whoosh_slow',at.pan+.1,{gain:.25,duration:1.5});q('book_drop',at.book+.5,{gain:.4,duration:.8});
    q('paper_rustle',at.leaning+.1,{gain:.4,duration:1.4});
    q('camera_click',at.cutaway,{gain:.4,duration:.25});q('music_comedy_punctuation',at.swan+.6,{kind:M,gain:.45,duration:1.2});q('goose_honk',at.swan+1.25,{gain:.28,duration:1.1,params:{size:1.5}});
    q('footsteps_walk',at.dog+.25,{gain:.35,duration:1.9,fadeOut:.15,pan:.3});
    q('music_suspense_stab',at.dread+.1,{kind:M,gain:.5,duration:2.4});bed('music_suspense_pulse',at.dread,at.ham-.15,.6,M,{fadeOut:.05});
    q('music_romantic_swell',at.ham+.4,{kind:M,gain:.45,duration:3.4,fadeOut:1});
    // Act two
    q('glass_clink',at.alan+.3,{gain:.35,duration:.8});bed('music_mystery_pizzicato',at.alan+1.6,at.dogTalk,.55,M,{fadeOut:.1});
    q('camera_click',at.dogTalk,{gain:.4,duration:.25});q('music_romantic_swell',at.dogTalk+1,{kind:M,gain:.6,duration:3.4,fadeOut:.4});
    q('phone_mobile_buzz',at.phone-1.1,{gain:.36,duration:1.3});bed('music_mystery_pizzicato',at.call,at.work,.5,M,{fadeOut:.2});q('phone_hangup',at.work-.35,{gain:.25,duration:.8});
    q('keyboard_typing',at.soup+.5,{gain:.12,duration:1.2});q('clipboard_clack',at.soup+1.5,{gain:.4,duration:.5});
    bed('music_mystery_pizzicato',at.bus,at.terrible-1.7,.6,M,{fadeOut:.1});q('carton_thump',at.bus+1,{gain:.36,duration:.55});q('truck_rev',at.bus+.95,{gain:.1,duration:1.4,fadeOut:.5});q('music_fanfare_short',at.sashy+1.2,{kind:M,gain:.28,duration:2.1});
    bed('music_warm_pad',at.terrible,at.danger,.7,M);q('music_comedy_punctuation',at.danger+1.3,{kind:M,gain:.4,duration:1.2});q('music_sad_trombone',at.kindly+1.3,{kind:M,gain:.32,duration:2.4});
    // Act three
    bed('music_warm_pad',at.look+.2,at.fruit+.3,.85,M,{fadeOut:.2});q('music_romantic_swell',at.nice+.2,{kind:M,gain:.45,duration:5});q('cup_set_down',at.late3+.6,{gain:.4,duration:.6});q('paper_rustle',at.late3+1.1,{gain:.35,duration:1.2});
    bed('music_suspense_pulse',at.onemore,at.stamp-.1,.75,M,{fadeOut:.05});q('light_switch',at.shift+.9,{gain:.4,duration:.25});q('riser_short',at.stamp-1.5,{gain:.35,duration:1.5});
    q('impact_thud',at.stamp+.42,{gain:.26,duration:.7});q('clipboard_clack',at.stamp+.45,{gain:.26,duration:.5});
    bed('music_mystery_pizzicato',at.no+1.5,at.break-.1,.55,M,{fadeOut:.1});q('music_romantic_swell',at.break+1.3,{kind:M,gain:.6,duration:3.6,fadeOut:.5});q('carton_thump',at.eat+1,{gain:.26,duration:.55});q('commercial_pop',at.eat+1.1,{gain:.3,duration:.35});
    q('footsteps_walk',at.exit+.3,{gain:.32,duration:2.2,fadeOut:.2,pan:-.4});q('door_close',at.exit+2.65,{gain:.36,duration:.8});q('music_fanfare_short',at.after+.1,{kind:M,gain:.45,duration:2.2});
    bed('music_mystery_pizzicato',at.after+2.6,at.hands-1.9,.65,M,{fadeOut:.1});q('music_suspense_stab',at.hands+.3,{kind:M,gain:.45,duration:2.4});
    // Tag: the one thing this job exists to prevent
    q('door_open_creak',at.back+.35,{gain:.3,duration:1.2});q('footsteps_walk',at.back+.6,{gain:.32,duration:1.3,fadeOut:.1,pan:-.3});q('fabric_rustle',at.back+1.75,{gain:.35,duration:.9});q('music_comedy_punctuation',at.take,{kind:M,gain:.4,duration:1.2});q('footsteps_walk',at.take+.8,{gain:.32,duration:1.4,fadeOut:.1,pan:-.4});q('door_close',at.take+2.25,{gain:.32,duration:.8});
    q('paper_rustle',at.form+.1,{gain:.35,duration:1.4});q('music_mystery_pizzicato',at.form+.3,{kind:M,gain:.7,duration:at.crime-at.form-.35,fadeOut:.05});q('music_suspense_stab',at.crime+.05,{kind:M,gain:.5,duration:2.4});
    q('whoosh_fast',at.trays+.6,{gain:.3,duration:.6});q('paper_rustle',at.trays+1.9,{gain:.35,duration:1.2});q('music_comedy_punctuation',at.trays+2.2,{kind:M,gain:.5,duration:1.2});q('light_switch',at.black-.05,{gain:.45,duration:.25});q('door_close',at.black+.5,{gain:.18,duration:.8});
  }
});
export default make;
