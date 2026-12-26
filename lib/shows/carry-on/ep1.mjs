// CARRY ON 1: "Light Lifting". A job interview, a health and safety video, and one
// suitcase in a room full of the same suitcase.
import {show} from './world.mjs';
import * as W from './world.mjs';
import * as X from './ep1-art.mjs';
import * as A from '../../substandard-art.mjs';
import {cam,prop,put,rig,day,dusk,grip} from '../kit.mjs';

const guests={
  toft:{name:'Mr. Toft',emotion:'warm',rig:rig('1806_broad_cottagecore','1866_stocky_tailored')},
  p1:{name:'Tourist',emotion:'warm',rig:rig('0930_petite_knitwear')},
  p2:{name:'Other tourist',emotion:'neutral',rig:rig('1578_broad_academic')}
};

// ---- cold open: the interview ----
const M=cam(390,384,1.75),K=cam(480,384,1.75),MK=cam(428,384,1.5),L=cam(900,384,1.75),G=cam(914,366,1.7),LG=cam(853,372,1.5);
const cold=[
  ['ad',null,3.2,'',cam(640,360,1,640,350,1.14),{label:'open'}],
  ['office','l',2.6,'Thank you both for coming. Did you find us all right?',cam(640,360,1,660,364,1.08),{label:'office'}],
  ['office','k',1.7,'There was no sign.',MK],
  ['office','l',1.8,'No. There would not be.',L],
  ['office','m',1.5,'Say no more.',M,{perf:{m:'nod'}}],
  ['office','l',2.4,'It is an interview, Matthew. I have to say more.',L],
  ['office','l',3.2,'Have you ever carried something without asking what it was?',cam(860,378,1.55,900,380,1.7)],
  ['office','k',1.6,"My nan's shopping.",K],
  ['office','l',2.2,'And how are you around uniforms?',L,{label:'note'}],
  ['office','m',1.4,'Invisible.',M],
  ['office','k',1.2,'I wave.',K,{perf:{k:'big-wave'}}],
  ['office','l',2.4,'Where do you see yourselves in five years?',L],
  ['closeM','m',1.6,'Out in three.',cam(640,330,1.25,640,328,1.3)],
  ['office','k',1.3,'Greece.',K],
  ['office','m',2.6,'Kyle. You DO know what this job is?',MK,{dir:{m:{gaze:'k'},k:{gaze:'m'}}}],
  ['closeK','k',2.6,"'Course I do. We're TOUR GUIDES.",cam(640,330,1.25,640,326,1.36),{label:'guides'}],
  ['office',null,2.2,'',cam(640,360,1.04,640,360,1.1),{label:'stare',dir:{l:{gaze:'m'},m:{gaze:'l'},g:{gaze:'k'},k:{gaze:'camera'}}}],
  ['office','g',2.4,'Leave him. Look at his little face.',G,{dir:{g:{gaze:'l'}}}],
  ['closeL','l',2.6,'...Yes. Welcome to the Organisation.',cam(640,330,1.25,640,326,1.34),{label:'yes'}],
  ['office','k',1.5,'WHICH organisation?',K],
  ['office','l',2.4,'Very good, Kyle. Exactly like that.',L],
  ['title',null,4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];

// ---- act one: induction ----
const iMK=cam(440,384,1.5),iM=cam(380,384,1.75),iK=cam(520,384,1.75),iG=cam(820,366,1.7),iL=cam(914,384,1.75);
const V1=cam(640,360,1,640,366,1.04);
const PK=cam(700,440,1.35),pL=cam(900,430,1.5),pMK=cam(474,440,1.4);
const act1=[
  ['induct','l',2.8,'This is Douglas, our enforcer. He also does wellbeing.',cam(720,376,1.15,760,376,1.25),{label:'induct',perf:{l:'present'}}],
  ['induct','g',1.7,"It's mostly wellbeing.",iG],
  ['induct','g',2.2,'How are we feeling today, out of ten?',iG],
  ['induct','k',1,'TEN.',iK,{perf:{k:'celebrate'}}],
  ['induct','m',2.2,'Feelings are for the police, Dougie.',iM],
  ['induct','g',1.6,"...I'll put six.",iG,{label:'six'}],
  ['induct','m',3,'And no real names on the lanyards. Call me REX DANGER.',iM,{perf:{m:'argue'}}],
  ['passes',null,3,'',cam(640,366,1.04,640,374,1.16),{label:'passes'}],
  ['worn','k',2.1,'That is beautiful handwriting, Dougie.',iMK,{label:'worn',dir:{k:{gaze:'pass2'}}}],
  ['worn','g',1.9,'Thank you. It has to hold up.',iG,{perf:{g:'shy'}}],
  ['worn','k',1.4,'Hold up to what?',iK],
  ['worn','g',2.2,'...Laminating.',iG,{label:'laminating',dir:{g:{gaze:'none',emotion:'nervous'}}}],
  ['cutaway','l',5,'Everybody wants to do the crime. Nobody wants to do the organised.',cam(760,380,1.05,800,372,1.4),{label:'cutaway'}],
  ['cutaway',null,1.6,'',cam(800,362,1.65)],
  ['video',null,2.4,'',V1,{label:'video'}],
  ['film','g',1.9,'Always bend the knees.',V1,{label:'film',perf:{g:'sit-perch'}}],
  ['film','g',1.9,'Never bend the rules.',V1,{label:'lift',perf:{g:'carry'}}],
  ['film','g',2.1,'OUR rules. Not the other ones.',V1,{perf:{g:'carry'}}],
  ['pack','l',2.8,'This is the package. It goes in this case.',PK,{label:'pack',perf:{l:'present'}}],
  ['pack','k',1.5,'Is it brochures?',pMK,{label:'brochures',dir:{k:{gaze:'l'}}}],
  ['pack','l',1.5,'...Yes.',pL,{label:'yes2'}],
  ['pack','l',2.8,'Get a receipt for everything. No receipt, it did not happen.',pL],
  ['pack','m',1.2,'Perfect.',pMK,{perf:{m:'nod'}}],
  ['pack','l',2,'No, Matthew. The opposite.',pL],
  ['pack','l',2.8,'And do not, for one second, lose sight of the case.',cam(780,440,1.35,730,440,1.45),{perf:{l:'point'}}],
  ['pack','m',2.6,"It's bright blue, Linda. How could we?",pMK,{label:'bright',perf:{m:'shrug'}}]
];

// ---- act two: departures ----
const dMK=cam(470,440,1.4),dA=cam(800,440,1.42);
const gM=cam(480,440,1.4),TR=cam(760,384,1.35),T2=cam(720,430,1.18);
const act2=[
  ['cases',null,4.6,'',cam(640,470,1.7,640,360,1),{label:'cases'}],
  ['cases','k',1.9,'Eleven. I counted twice.',cam(660,400,1.5),{dir:{k:{gaze:'m'}}}],
  ['cases','m',2,'Relax. Ours is the blue one.',cam(620,400,1.5),{label:'relax'}],
  ['cases',null,2,'',cam(640,380,1.15,640,370,1.05),{label:'look',dir:{m:{gaze:'b7'},k:{gaze:'b3'}}}],
  ['desk','a',2.6,'Good morning! Two for Nowhere. And you are?',cam(660,400,1.1,690,410,1.2),{label:'desk',perf:{a:'warm'}}],
  ['desk','m',1.8,'Danger. Rex Danger.',dMK],
  ['desk','a',3,"Lovely! I've got 'Rex Danger, brackets, Matthew'.",dA],
  ['desk','m',1.7,'That is my full name.',dMK],
  ['desk','a',2,'And did you pack this case yourself?',dA],
  ['desk','k',1.6,'No! Linda did it.',dMK,{dir:{m:{gaze:'k',emotion:'nervous'}}}],
  ['desk','a',1.7,'How lovely of Linda!',dA],
  ['desk','a',3.2,"They all come in this blue. Shall I tie a ribbon on yours?",dA,{label:'ribbon',dir:{a:{handTarget:grip('bow','left',[0,34])}}}],
  ['desk','k',1,'Ooh, y...',dMK],
  ['desk','m',2.4,'NO ribbon. We do not want to stand out.',dMK,{perf:{m:'argue'}}],
  ['gate','m',2.6,'I have not blinked in nine minutes.',gM,{label:'gate'}],
  ['gate','k',2.4,'Shall I start the tour, then?',cam(700,420,1.3)],
  ['gate','m',1.5,'Just act natural.',gM],
  ['tour','k',2.4,'And on your left... some chairs.',cam(640,366,1.05,600,372,1.2),{label:'tour',perf:{k:'point-left'}}],
  ['tour','toft',2.4,'Marvellous. How old are they?',cam(790,384,1.6),{dir:{toft:{gaze:'k'}}}],
  ['tour','k',2.4,'No questions, please. It was in the advert.',cam(470,384,1.7)],
  ['gate2','k',2.6,'And here is Matthew, guarding a suitcase.',cam(700,400,1.08,680,410,1.16),{label:'gate2',perf:{k:'present'}}],
  ['gate2','toft',3.3,'Might I pop mine beside it? The lads are heavy.',cam(690,430,1.35),{label:'pop'}],
  ['gate2','m',1.4,'Shh. Guarding.',cam(500,430,1.4),{label:'shh'}],
  ['eyes',null,2.2,'',cam(640,330,1.25,640,326,1.4),{label:'eyes'}],
  ['pov',null,1.9,'',cam(640,360,1.02),{label:'pov'}],
  ['swap','toft',2.8,'Best tour I have been on in years.',cam(860,400,1.35),{label:'fiver',dir:{toft:{handTarget:grip('note','right',[0,28])}}}],
  ['swap',null,5,'',cam(720,380,1.12,560,380,1.12),{label:'swap',dir:{k:{handTarget:grip('note2','right',[0,28])},toft:{gaze:'none',handTarget:grip('keepsake','right',[0,40])}}}],
  ['swap','m',2,'Still there.',cam(560,430,1.4),{label:'still',dir:{k:{gaze:'note2',handTarget:grip('note2','right',[0,28])}}}],
  ['ribbons','a',3.8,'I offer everybody a ribbon.',cam(760,380,1.05,800,372,1.4),{label:'ribbons'}],
  ['ribbons',null,1.8,'',cam(800,362,1.65)]
];

// ---- act three: the case ----
const cb=cam(640,400,1.22),fMK=cam(440,410,1.45),fL=cam(880,410,1.45),fG=cam(900,386,1.4);
const act3=[
  ['cabin','k',2.6,'And on your right: quite a lot of wing.',cam(640,380,1.05,660,390,1.15),{label:'cabin'}],
  ['cabin','m',2,'I never took my eyes off it.',cam(520,400,1.4)],
  ['cabin','k',2.4,"Matt? I think I'm good at this.",cam(760,400,1.4),{label:'good',dir:{k:{gaze:'m',emotion:'warm'},m:{gaze:'k'}}}],
  ['cabin','m',2.6,"Kyle, we're the best there has ever been.",cb,{dir:{m:{gaze:'k',emotion:'warm'},k:{gaze:'m',emotion:'warm'}}}],
  ['back','l',1.7,'Open it, please.',cam(660,410,1.12,690,420,1.2),{label:'back'}],
  ['back','m',2,"It's all there, Linda. Every bit.",fMK,{label:'bit'}],
  ['gnomes',null,3.4,'',cam(640,300,1.05,640,372,1.12),{label:'gnomes'}],
  ['back2',null,2.2,'',cam(680,390,1.18),{label:'back2'}],
  ['back2','g',1.8,"They're all smiling at me.",fG],
  ['back2','m',2.2,'...It is UNDER the gnomes.',fMK],
  ['forty','g',3,'Thirty-eight. Thirty-nine. Forty.',cam(640,360,1),{label:'forty'}],
  ['forty','g',2.4,'Under the gnomes, there were more gnomes.',fG],
  ['forty','l',2.4,'Did anybody offer you a ribbon?',fL],
  ['forty','m',1.1,'No.',cam(400,410,1.6),{label:'no'}],
  ['forty','k',1.1,'Yes.',cam(470,410,1.6)],
  ['closeL2','l',1.7,'I am not angry.',cam(640,330,1.25),{label:'angry'}],
  ['closeL2','l',2.3,'I am going to fill in a form.',cam(640,328,1.28,640,324,1.38)],
  ['forty','m',1.6,'Please just shout.',cam(400,410,1.6),{label:'shout',perf:{m:'nervous'}}],
  ['forty','l',2.4,'Packages: minus one. Income: nil.',fL,{label:'writing'}],
  ['forty','k',2.8,'Oh! The old gentleman gave me five pounds for the tour.',cam(470,410,1.55),{label:'oh'}],
  ['receipt',null,3,'',cam(640,340,1.02,640,372,1.12),{label:'receipt'}],
  ['closeL3','l',4,'In eleven months, nobody has ever brought me a receipt.',cam(640,330,1.25,640,324,1.38),{label:'touched'}],
  ['forty2','g',2.2,"That's our first ever profit, Linda.",fG,{label:'profit'}],
  ['forty2','l',2,'Right. You are both on the rota.',fL],
  ['forty2','m',1.4,'CRIMINALS!',cam(400,410,1.6),{label:'crims',perf:{m:'triumphant'}}],
  ['forty2','k',1.4,'TOUR GUIDES!',cam(500,410,1.6),{perf:{k:'laugh'}}],
  ['forty2','l',1.4,'...Yes.',fL,{label:'yes3'}],
  ['forty2','l',2.2,'Douglas, go and find the old gentleman.',cam(880,396,1.35),{dir:{l:{gaze:'g'}}}],
  ['forty2','g',1.6,'How cross should I be?',fG,{dir:{g:{gaze:'l'}}}],
  ['closeL2','l',1.6,'Take a cake.',cam(640,330,1.25,640,328,1.3)],
  ['forty2','l',1.9,'And tomorrow, you two do customs.',fL,{label:'customs'}],
  ['closeK2','k',2.1,'Ooh! LOCAL customs.',cam(640,330,1.25,640,326,1.36),{label:'local'}]
];

// ---- tag: somewhere ----
const tag=[
  ['cottage',null,3.8,'',cam(640,360,1,640,372,1.12),{label:'cottage'}],
  ['pkg',null,3.2,'',cam(640,310,1.04,640,380,1.14),{label:'pkg'}],
  ['cottage2',null,3.2,'',cam(640,372,1.2),{label:'shut'}],
  ['pond',null,4.6,'',cam(640,360,1,560,390,1.26),{label:'pond'}],
  ['garden',null,4.2,'',cam(640,360,1.02,660,360,1.08),{label:'garden'}],
  ['garden','toft',2.4,'Ah! Are you with the tour?',cam(560,380,1.25),{label:'with'}],
  ['garden','g',2.2,'...Yes.',cam(780,370,1.3),{label:'yes4'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,54],[act1,66],[act2,79],[act3,75],[tag,26]];

const interview=[put('m',316,702,1,{z:700}),put('k',486,706,1,{z:701}),put('l',890,696,1,{z:500}),put('g',1080,712,1.2,{z:490})];
const deskAt=prop('desk',W.desk(),900,704,800);
const lany=(id,who)=>prop(id,X.lanyard(),0,-268,900,{ownerId:who,scale:.86});
const lanyards=[lany('pass1','m'),lany('pass2','k')];
const wool=prop('wool',X.knitting(),0,-214,820,{ownerId:'g',scale:.86});
const pad=(who,x=-66,y=-262)=>prop('pad',A.clipboard(),x,y,830,{ownerId:who,scale:.9});
const blue=(id,x,y,z,o={})=>prop(id,W.suitcase(),x,y,z,o);

const scenes=at=>{
  const S=at.swap,blinds=X.officeNear(-1152,-92,1.9),poster=X.officeNear(-160,-20,1.6),officeCase=blue('case',700,556,810),bench=prop('bench',X.bench(),640,704,600);
  // Forty, exactly: nine on the desk, three on the filing, one on the water cooler,
  // twelve along the wall, thirteen at the front and one each for Dougie and Kyle.
  const gnomes=[prop('row1',X.gnomeRow(9,64,.72),900,556,812),prop('row2',X.gnomeRow(3,36,.5),1175,252,20),prop('row3',X.gnomeRow(1,60,.5),935,278,20),
    prop('row4',X.gnomeRow(12,104,.8),640,584,30),prop('row5',X.gnomeRow(13,96,.92),640,704,1000),prop('mine',W.gnome(),78,-206,690,{ownerId:'k',scale:.7}),prop('his',W.gnome(),0,-196,840,{ownerId:'g',scale:.72})];
  const others=[[54,690,.96],[150,610,.8],[262,700,1],[372,612,.8],[820,612,.8],[930,704,1.02],[1030,612,.8],[1112,700,.98],[1222,690,1],[470,700,1]];
  return [
    {id:'ad',name:'The advert',...day,backdrop:X.smallAd(),placements:[],props:[]},
    {id:'office',name:'The interview',...day,backdrop:W.office(),placements:interview,props:[deskAt,wool,pad('l')]},
    {id:'closeL',name:'Linda decides',...day,backdrop:blinds,placements:[put('l',640,1130,2.42,{z:700})],props:[]},
    {id:'closeM',name:'Matthew, five years on',...day,backdrop:poster,placements:[put('m',640,1130,2.42,{z:700})],props:[]},
    {id:'closeK',name:'Kyle, delighted',...day,backdrop:poster,placements:[put('k',640,1130,2.42,{z:700})],props:[]},
    {id:'title',name:'Title card',...day,backdrop:W.title('Episode one: Light Lifting'),placements:[],props:[]},
    {id:'induct',name:'Induction',...day,backdrop:W.office(),placements:[put('m',330,702,1,{z:700}),put('k',500,706,1,{z:701}),put('g',800,712,1.2,{z:640}),put('l',1010,700,1,{z:660})],props:[pad('g',-62,-250),prop('pen',X.biro(),74,-232,832,{ownerId:'g',scale:.8})]},
    {id:'passes',name:'The lanyards',...day,backdrop:X.passes(),placements:[],props:[]},
    {id:'worn',name:'Lanyards on',...day,backdrop:W.office(),placements:[put('m',330,702,1,{z:700}),put('k',500,706,1,{z:701}),put('g',800,712,1.2,{z:640}),put('l',1010,700,1,{z:660})],props:[...lanyards,pad('g',-62,-250)]},
    {id:'cutaway',name:'Linda, on organisation',...dusk,backdrop:X.archive(),placements:[put('l',800,830,1.42)],props:[]},
    {id:'video',name:'Lifting And You',...day,backdrop:X.videoTitle(),placements:[],props:[prop('tele',X.bezel(),640,656,2000)]},
    {id:'film',name:'Lifting And You, continued',...day,backdrop:X.videoSet(),placements:[put('g',640,676,1.18,{z:500})],props:[prop('tele',X.bezel(),640,656,2000),
      prop('load',X.boxUp(),830,600,700,{path:[{at:at.film+.6,x:830,y:600},{at:at.lift,x:640,y:560},{at:at.lift+.7,x:640,y:500}]})]},
    {id:'pack',name:'The package',...day,backdrop:W.office(),placements:interview,props:[deskAt,...lanyards,wool,blue('case',700,556,813,{start:at.yes2-.2}),prop('lid',X.caseLid(),700,556,809,{end:at.yes2-.2}),prop('front',X.caseFront(),700,556,812,{end:at.yes2-.2}),
      prop('package',W.parcel(),880,521,811,{end:at.yes2-.2,path:[{at:at.brochures-1,x:880,y:521},{at:at.brochures-.4,x:760,y:420},{at:at.brochures+.1,x:700,y:430},{at:at.brochures+.5,x:700,y:506}]})]},
    {id:'cases',name:'Departures',...day,backdrop:W.terminal(),placements:[put('m',560,702,1,{z:700}),put('k',740,706,1,{z:701}),put('p1',200,690,.94,{z:560}),put('p2',1060,688,.98,{z:560})],
      props:[...lanyards,blue('ours',650,704,760),...others.map(([x,y,s],i)=>blue('b'+i,x,y,y<650?300:770,{scale:s})),prop('lunch',W.sandwich(),86,-196,790,{ownerId:'k',scale:.8})]},
    {id:'desk',name:'Check-in',...day,backdrop:W.terminal(),placements:[put('m',380,702,1,{z:700}),put('k',530,706,1,{z:701}),put('a',930,696,1,{z:500})],
      props:[...lanyards,prop('counter',X.checkin(),900,704,800),blue('case',780,556,810),prop('bow',X.ribbon(),-92,-236,820,{ownerId:'a',scale:.72,start:at.ribbon,end:at.ribbonEnd}),prop('bow2',X.ribbon(),1040,528,812,{scale:.7,end:at.ribbon}),prop('bow3',X.ribbon(),1040,528,812,{scale:.7,start:at.ribbonEnd})]},
    {id:'gate',name:'The gate',...day,backdrop:W.terminal(),placements:[put('m',400,700,1,{z:500}),put('k',860,704,1,{z:700})],props:[...lanyards,bench,blue('case',560,556,610),prop('tourflag',X.flag(),100,-290,820,{ownerId:'k'})]},
    {id:'tour',name:'The tour',...day,backdrop:W.terminal(),placements:[put('k',470,704,1,{z:700}),put('toft',700,700,1,{z:690}),put('p1',870,702,.96,{z:680}),put('p2',1030,700,1,{z:670})],props:[lany('pass2','k'),prop('tourflag',X.flag(),100,-290,820,{ownerId:'k'}),blue('his',-88,-58,695,{ownerId:'toft',scale:.92})]},
    {id:'gate2',name:'Guarding',...day,backdrop:W.terminal(),placements:[put('m',400,700,1,{z:500}),{...put('toft',840,704,1,{z:710}),path:[{at:at.pop+.2,x:840,y:704},{at:at.pop+1,x:816,y:704}]},put('k',975,706,1,{z:700}),put('p1',1155,702,.96,{z:680}),put('p2',1246,700,1,{z:670})],
      props:[...lanyards,bench,blue('case',560,556,610),prop('tourflag',X.flag(),100,-290,820,{ownerId:'k'}),blue('held',-88,-58,712,{ownerId:'toft',scale:.96,end:at.pop+1}),blue('other',742,560,611,{start:at.pop+1,path:[{at:at.pop+1.5,x:710,y:556}]})]},
    {id:'eyes',name:'Not blinking',...day,backdrop:W.terminal(),placements:[put('m',640,1130,2.42,{z:700})],props:[]},
    {id:'pov',name:'Blinking',...day,backdrop:W.terminal(),placements:[],props:[prop('bench',X.bench(),640,704,600,{scale:1.7}),blue('case',450,452,610,{scale:2}),blue('other',830,452,610,{scale:2}),
      prop('upper',X.lidTop(),640,140,900,{start:at.pov+.7,end:at.pov+1.6,path:[{at:at.pov+.95,x:640,y:520},{at:at.pov+1.35,x:640,y:520},{at:at.pov+1.6,x:640,y:140}]}),prop('lower',X.lidBottom(),640,704,901,{start:at.pov+.7,end:at.pov+1.6,path:[{at:at.pov+.95,x:640,y:360},{at:at.pov+1.35,x:640,y:360},{at:at.pov+1.6,x:640,y:704}]})]},
    {id:'swap',name:'The wrong blue one',...day,backdrop:W.terminal(),placements:[put('m',400,700,1,{z:500}),{...put('toft',835,706,1,{z:900}),path:[{at:S+.4,x:835,y:706},{at:S+1.5,x:650,y:706},{at:S+2.2,x:650,y:706},{at:S+5,x:60,y:706}]},put('k',975,706,1,{z:700}),put('p1',1155,702,.96,{z:680}),put('p2',1246,700,1,{z:670})],
      props:[...lanyards,bench,blue('case',560,556,610,{end:S+2}),blue('other',710,556,611),blue('taken',-88,-58,905,{ownerId:'toft',scale:.96,start:S+2}),prop('tourflag',X.flag(),100,-290,820,{ownerId:'k',end:at.fiver+1.5}),prop('keepsake',X.flag(),100,-318,910,{ownerId:'toft',start:at.fiver+1.5}),
        prop('note',X.fiver(),92,-222,910,{ownerId:'toft',end:at.fiver+1.5}),prop('note2',X.fiver(),98,-196,830,{ownerId:'k',start:at.fiver+1.5})]},
    {id:'ribbons',name:'Philippa, on ribbons',...dusk,backdrop:X.ribbonWall(),placements:[put('a',800,830,1.42)],props:[]},
    {id:'cabin',name:'The flight',...day,backdrop:W.cabin(),placements:[put('m',420,742,1.08,{z:500}),put('k',860,746,1.08,{z:501})],props:[...lanyards,blue('case',640,560,520,{scale:1.15}),prop('strap',X.belt(),640,520,530,{scale:1.1}),prop('lunch',W.sandwich(),-84,-214,790,{ownerId:'k',scale:.8})]},
    {id:'back',name:'Back at the depot',...dusk,backdrop:W.office(),placements:interview,props:[deskAt,...lanyards,wool,officeCase]},
    {id:'gnomes',name:'The contents',...dusk,backdrop:X.gnomesIn(),placements:[],props:[]},
    {id:'back2',name:'The silence',...dusk,backdrop:W.office(),placements:interview,props:[deskAt,...lanyards,wool,prop('lid',X.caseLid(),700,556,809),prop('case',X.hats(),700,556,810),prop('front',X.caseFront(),700,556,811)]},
    {id:'forty',name:'All of them',...dusk,backdrop:W.office(),placements:interview,props:[deskAt,...lanyards,...gnomes,pad('l',-62,-270)]},
    {id:'closeL2',name:'Linda is not angry',...dusk,backdrop:blinds,placements:[put('l',640,1130,2.42,{z:700})],props:[]},
    {id:'receipt',name:'The receipt',...day,backdrop:X.receipt(),placements:[],props:[]},
    {id:'closeL3',name:'Linda is moved',...dusk,backdrop:blinds,placements:[put('l',640,1130,2.42,{z:700})],props:[prop('slip',X.slip(),66,-284,900,{ownerId:'l',scale:.8})]},
    {id:'forty2',name:'The rota',...dusk,backdrop:W.office(),placements:interview,props:[deskAt,...lanyards,...gnomes,pad('l',-62,-270)]},
    {id:'closeK2',name:'Kyle, still delighted',...dusk,backdrop:poster,placements:[put('k',640,1130,2.42,{z:700})],props:[]},
    {id:'cottage',name:'Somewhere',...dusk,backdrop:X.cottage(),placements:[put('toft',640,770,1.28,{z:500})],props:[prop('table',X.cottageTable(),640,704,800),blue('case',640,592,810,{end:at.cottage+2.2}),prop('case2',X.openCase(),640,592,810,{start:at.cottage+2.2})]},
    {id:'pkg',name:'Not a gnome',...dusk,backdrop:X.packageIn(),placements:[],props:[]},
    {id:'cottage2',name:'He closes it again',...dusk,backdrop:X.cottage(),placements:[put('toft',640,770,1.28,{z:500})],props:[prop('table',X.cottageTable(),640,704,800),blue('case',640,592,810,{start:at.shut+1.5}),prop('case2',X.openCase(),640,592,810,{end:at.shut+1.5})]},
    {id:'pond',name:'The pond',...dusk,backdrop:X.pond(),placements:[],props:[prop('g1',W.gnome(),330,560,40,{scale:1.7}),prop('g2',W.gnome(),1120,640,40,{scale:1.7,flip:true}),prop('package',W.parcel(),530,560,50,{scale:1.8}),prop('rod',X.rod(),590,566,60,{scale:1.5}),prop('tourflag',X.flag(),180,640,45,{scale:1.1})]},
    {id:'garden',name:'Over the hedge',...dusk,backdrop:X.garden(),placements:[put('toft',330,720,1.04,{z:700}),{...put('g',900,1130,1.24,{z:200}),path:[{at:at.garden+1.2,x:900,y:1130},{at:at.garden+3.4,x:900,y:722}]}],
      props:[prop('hedge',X.hedge(),640,600,300),prop('lawn',X.lawn(),640,566,301),prop('gardenchair',X.gardenChair(),330,704,690),prop('teatable',X.teaTable(),480,704,705),prop('package',W.parcel(),600,600,720,{scale:.9}),prop('rod',X.rod(),630,602,721,{scale:.75}),prop('g1',W.gnome(),950,640,720,{scale:.95}),prop('tourflag',X.flag(),1050,650,719,{scale:.9}),
        prop('cup',X.mug(),86,-196,830,{ownerId:'toft',scale:.8}),prop('gift',X.cake(),0,-262,210,{ownerId:'g',scale:.9})]},
    {id:'black',name:'Cut to black',...day,backdrop:A.black(),placements:[],props:[]}
  ];
};

const looks={
  office:{m:{gaze:'l'},k:{gaze:'l'},l:{gaze:'k',handTarget:grip('pad','left',[-10,70])},g:{gaze:'k',handTarget:grip('wool','both',[0,30])}},
  closeL:{l:{gaze:'camera',emotion:'deadpan'}},closeM:{m:{gaze:'camera',emotion:'confident'}},closeK:{k:{gaze:'camera',emotion:'excited'}},closeK2:{k:{gaze:'camera',emotion:'excited'}},
  induct:{m:{gaze:'g'},k:{gaze:'g'},g:{gaze:'k',handTarget:grip('pen','right',[0,40])},l:{gaze:'m'}},
  worn:{m:{gaze:'g'},k:{gaze:'g'},g:{gaze:'k',handTarget:grip('pad','left',[-10,70])},l:{gaze:'g'}},
  cutaway:{l:{gaze:'camera',emotion:'deadpan'}},film:{g:{gaze:'camera',emotion:'warm'}},
  pack:{m:{gaze:'l'},k:{gaze:'package'},l:{gaze:'k'},g:{gaze:'k',handTarget:grip('wool','both',[0,30])}},
  cases:{m:{gaze:'k'},k:{gaze:'b3',handTarget:grip('lunch','right',[0,40])},p1:{gaze:'b1'},p2:{gaze:'b6'}},
  desk:{m:{gaze:'a'},k:{gaze:'a'},a:{gaze:'m'}},
  gate:{m:{gaze:'case',emotion:'exhausted'},k:{gaze:'m',handTarget:grip('tourflag','right',[0,40])}},
  tour:{k:{gaze:'toft',handTarget:grip('tourflag','right',[0,40])},toft:{gaze:'k',handTarget:grip('his','left',[0,-90])},p1:{gaze:'k'},p2:{gaze:'k'}},
  gate2:{m:{gaze:'case',emotion:'exhausted'},toft:{gaze:'m'},k:{gaze:'m',handTarget:grip('tourflag','right',[0,40])},p1:{gaze:'m'},p2:{gaze:'m'}},
  eyes:{m:{gaze:'camera',emotion:'exhausted'}},
  swap:{m:{gaze:'other',emotion:'exhausted'},toft:{gaze:'k'},k:{gaze:'toft',handTarget:grip('tourflag','right',[0,40])},p1:{gaze:'toft'},p2:{gaze:'k'}},
  ribbons:{a:{gaze:'camera',emotion:'warm'}},
  cabin:{m:{gaze:'case'},k:{gaze:'camera',handTarget:grip('lunch','left',[0,40])}},
  back:{m:{gaze:'l'},k:{gaze:'l'},l:{gaze:'m'},g:{gaze:'case',handTarget:grip('wool','both',[0,30])}},
  back2:{m:{gaze:'case',emotion:'nervous'},k:{gaze:'case',emotion:'warm'},l:{gaze:'m',emotion:'deadpan'},g:{gaze:'case',handTarget:grip('wool','both',[0,30])}},
  forty:{m:{gaze:'l',emotion:'nervous'},k:{gaze:'l',handTarget:grip('mine','right',[0,20])},l:{gaze:'m',emotion:'deadpan',handTarget:grip('pad','left',[-10,70])},g:{gaze:'l',handTarget:grip('his','both',[0,14])}},
  closeL2:{l:{gaze:'camera',emotion:'deadpan'}},closeL3:{l:{gaze:'camera',emotion:'warm',handTarget:grip('slip','right',[0,36])}},
  forty2:{m:{gaze:'l'},k:{gaze:'l',emotion:'excited',handTarget:grip('mine','right',[0,20])},l:{gaze:'k',emotion:'warm',handTarget:grip('pad','left',[-10,70])},g:{gaze:'k',emotion:'warm',handTarget:grip('his','both',[0,14])}},
  cottage:{toft:{gaze:'case',emotion:'warm'}},cottage2:{toft:{gaze:'camera',emotion:'neutral'}},
  garden:{toft:{gaze:'g',emotion:'warm',handTarget:grip('cup','right',[0,34])},g:{gaze:'toft',emotion:'shy',handTarget:grip('gift','both',[0,58])}}
};
const stance={cabin:{m:'sit-perch',k:'sit-perch'},film:{g:'carry'},garden:{toft:'sit-perch'}};

const overlays=at=>[
  {type:'lower-third',start:at.office+.3,duration:2.2,title:'The Interview',detail:'Bring two forms of identification, ideally your own'},
  {type:'lower-third',start:at.induct+.3,duration:2.6,title:'Day One: Induction',detail:'Nine until twenty past nine'},
  {type:'lower-third',start:at.cutaway+.3,duration:3.6,title:'Regional Manager',detail:'Also: fridge monitor'},
  {type:'lower-third',start:at.ribbons+.3,duration:3,title:'Airline Desk',detail:'Ribbons issued this year: none'},
  {type:'lower-third',start:at.back+.2,duration:1.8,title:'That Evening',detail:'To Nowhere and back, on time'}
];

const sound=(at,{q,bed})=>{
  const mus='music';
  // Cold open
  bed('amb_office',0,at.title,.75);bed('music_mystery_pizzicato',.2,at.guides,.85,mus,{fadeOut:.2});
  q('paper_rustle',.2,{gain:.3,duration:1.4});q('phone_hangup',at.stare+.3,{gain:.14,duration:.8});q('chair_scrape',at.stare+1.1,{gain:.18,duration:1.1});
  bed('music_warm_pad',at.yes,at.title,.6,mus,{fadeOut:.1});q('clipboard_clack',at.note,{gain:.26,duration:.5});
  q('music_jazz_sting',at.title,{kind:mus,gain:.7,duration:2.6});bed('wind_breeze',at.title,at.induct,.5);q('station_comedy_bumper',at.title+1.7,{kind:mus,gain:.45,duration:2.4});
  // Induction
  bed('amb_office',at.induct,at.cutaway,.75);bed('music_mystery_pizzicato',at.induct,at.worn+3.8,.8,mus,{fadeOut:.2});q('clipboard_clack',at.six+.4,{gain:.3,duration:.5});q('commercial_sparkle',at.passes+.1,{gain:.35,duration:1});
  q('light_switch',at.laminating+.9,{gain:.3});bed('amb_studio_room',at.cutaway,at.video,.9);q('drawer_metal',at.cutaway+5.5,{gain:.15,duration:.8});
  bed('music_news_bed',at.video,at.pack,.7,mus,{fadeIn:.05,fadeOut:.08});bed('station_offair_hum',at.video,at.pack,.12,'ambience',{fadeIn:.05,fadeOut:.05});q('station_channel_switch',at.video,{gain:.4,duration:.6});q('commercial_jingle_sting',at.video+.2,{kind:mus,gain:.4,duration:2.2});q('carton_thump',at.lift+.2,{gain:.26,duration:.55});q('station_channel_switch',at.pack-.1,{gain:.35,duration:.6});
  bed('amb_office',at.pack,at.cases,.75);bed('music_suspense_pulse',at.pack+.2,at.bright,.5,mus,{fadeOut:.2});q('carton_thump',at.brochures-.6,{gain:.26,duration:.55});
  // Departures: the muzak never stops
  bed('amb_banquet_hall',at.cases,at.ribbons,.75);q('music_suspense_stab',at.cases+.3,{kind:mus,gain:.5,duration:2.4});bed('hold_music',at.cases+2.6,at.eyes,.6,mus,{fadeOut:.1});
  q('microwave_ding',at.look+.3,{gain:.25,duration:1.8});q('keyboard_typing',at.desk+4.4,{gain:.3,duration:2.2});q('fabric_rustle',at.ribbon,{gain:.3,duration:.9});q('microwave_ding',at.gate+.2,{gain:.22,duration:1.8});
  for(let i=0;i<4;i++)q('footstep_tile',at.tour+.2+i*.42,{gain:.18,duration:.42,pan:.2});
  q('carton_thump',at.pop+1.5,{gain:.29,duration:.55});q('riser_short',at.eyes+.6,{gain:.35,duration:1.6});q('whoosh_fast',at.pov+.65,{gain:.3,duration:.6});q('whoosh_fast',at.pov+1.3,{gain:.2,duration:.6});
  bed('hold_music',at.fiver,at.still,.7,mus,{fadeIn:.05,fadeOut:.05});q('paper_rustle',at.fiver+1.2,{gain:.21,duration:1.2});
  for(const t of [.5,.9,1.3,2.4,2.8,3.2,3.6,4,4.4,4.8])q('footstep_tile',at.swap+t,{gain:.24,duration:.42,pan:-Math.min(.6,t/8)});q('fabric_rustle',at.swap+1.9,{gain:.3,duration:.9});
  bed('amb_studio_room',at.ribbons,at.cabin,.9);
  // The flight, and the contents
  bed('sub_hull_hum',at.cabin,at.back,.7);bed('wind_breeze',at.cabin,at.back,.35);bed('music_warm_pad',at.good-.2,at.back,.8,mus);q('microwave_ding',at.cabin+.2,{gain:.25,duration:1.8});
  bed('amb_office',at.back,at.cottage,.8);bed('music_suspense_pulse',at.back,at.gnomes,.5,mus,{fadeOut:.05});q('drawer_metal',at.gnomes-.2,{gain:.24,duration:.8});q('commercial_sparkle',at.gnomes+.35,{gain:.45,duration:1});q('music_sad_trombone',at.gnomes+.9,{kind:mus,gain:.4,duration:2.6});
  q('plate_clink',at.forty+.1,{gain:.3,duration:.7});q('plate_clink',at.forty+1.1,{gain:.3,duration:.7});q('plate_clink',at.forty+2.1,{gain:.35,duration:.7});
  q('fridge_groan',at.angry+.2,{gain:.35,duration:3.2});q('clipboard_clack',at.writing+.2,{gain:.3,duration:.5});
  q('paper_rustle',at.receipt,{gain:.3,duration:1.4});bed('music_warm_pad',at.receipt+.3,at.crims,.8,mus);q('music_romantic_swell',at.touched,{kind:mus,gain:.6,duration:5});
  q('music_fanfare_short',at.crims,{kind:mus,gain:.5,duration:2.2});bed('music_mystery_pizzicato',at.yes3,at.local,.8,mus,{fadeOut:.15});q('music_comedy_punctuation',at.local+1.1,{kind:mus,gain:.5,duration:1.2});
  // Somewhere
  bed('amb_outdoor_park',at.pond,at.black,.8,'ambience',{fadeOut:.05});bed('amb_studio_room',at.cottage,at.pond,.8);bed('music_warm_pad',at.cottage,at.garden+1.4,.85,mus,{fadeOut:.8});
  q('drawer_metal',at.cottage+2,{gain:.24,duration:.8});q('drawer_close',at.shut+1.4,{gain:.25,duration:.55});q('water_splash',at.pond+1.2,{gain:.22,duration:1.6});
  q('fabric_rustle',at.garden+1.5,{gain:.38,duration:.9});q('fabric_rustle',at.garden+2.3,{gain:.34,duration:.9});q('cup_set_down',at.with+2,{gain:.35,duration:.6});q('music_comedy_punctuation',at.yes4+1,{kind:mus,gain:.55,duration:1.2});
};

const make=()=>show.build({number:1,name:'Light Lifting',brief:'Two men answer an advert. One of them thinks it is a tour-guide job, and nobody has the heart to tell him.',acts,scenes,looks,stance,overlays,sound,guests});
export default make;
