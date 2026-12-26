// DEAD WEIGHT, episode four: "First Contact". The visitor is here about the parking.
import {show} from './world.mjs';
import * as W from './world.mjs';
import * as F from './ep4-art.mjs';
import * as A from '../../substandard-art.mjs';
import * as B from '../../substandard-art2.mjs';
import * as X from '../../substandard-art3.mjs';
import {cam,prop,put,rig,shake,day,dusk,night,grip,drift} from '../kit.mjs';

const guests={v:{name:'Mr. Vrell',emotion:'deadpan',rig:rig('2287_tall_alien_reptilian_diplomat')}};
const CU=cam(640,330,1.25,640,326,1.36),CUH=cam(640,326,1.36);
const one=(x,z=1.75)=>cam(x,384,z),push=(x,a=1.6,b=1.78)=>cam(x,388,a,x,384,b);

const cold=[
  ['sign','k',2.5,'Does this number go any higher?',cam(860,392,1.45,880,400,1.6),{label:'open'}],
  ['sign','c',1.7,'In theory.',one(640)],
  ['sign','k',2.2,"I'd love to see that one day.",cam(880,400,1.6)],
  ['window',null,3.2,'',cam(640,360,1,640,350,1.1),{label:'window'}],
  ['window','k',2.2,'It has its hazards on.',one(910)],
  ['window','c',4,'First contact. I have had a speech ready since I was nine.',push(370)],
  ['window','m',2,'What do you need from us?',cam(840,384,1.5)],
  ['window','c',1.6,'Distance.',one(370)],
  ['store','k',2.3,'So we are the backup plan.',cam(640,384,1.45),{label:'store'}],
  ['store','m',2.4,'We are behind the soup, Kyle.',cam(640,384,1.6)],
  ['hatch','c',2.8,'Whatever comes through that door, stay calm.',cam(640,360,1,560,366,1.15),{label:'hatch'}],
  ['hatch','u',2.8,'It knocked. Some people on board never do.',one(1080)],
  ['deck',null,2.9,'',cam(640,360,1,640,350,1.14),{label:'deck'}],
  ['closeV',null,2.2,'',CU,{label:'face'}],
  ['deck','c',3.2,'On behalf of every living thing on the planet Ear...',one(366),{label:'speech',perf:{c:'present'}}],
  ['closeV','v',2.4,'Is this your vehicle?',CUH,{label:'vehicle'}],
  ['title',null,4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const VV=cam(640,372,1.6),CC=one(366),DD=one(914);
const act1=[
  ['deck','v',2.5,'You are in a permit-only zone.',cam(640,360,1.12,640,366,1.25),{label:'permit'}],
  ['deck','c',1.5,'This is SPACE.',CC],
  ['deck','v',1.8,'There is a sign.',VV],
  ['deck','c',1.2,'WHERE?',CC,{perf:{c:'argue'}}],
  ['neptune',null,3.2,'',cam(640,360,1,640,330,1.14),{label:'neptune'}],
  ['deck','v',2.1,'It is very clear from Neptune.',VV],
  ['deck','v',3.4,'The fine is one moon a year. You owe twenty-eight.',cam(500,380,1.35)],
  ['deck','c',1.8,'We only have the ONE.',CC],
  ['deck','v',2.4,'I saw it. It has damage.',cam(640,370,1.7)],
  ['deck','v',2.8,'So I tow. The pound is behind Saturn.',cam(500,380,1.35)],
  ['deck','v',3.4,'Unless you live here. Do you have proof of address?',VV],
  ['deck','c',2.2,'I have a forty-page speech.',CC],
  ['deck','v',1.8,'Is your address on it?',VV],
  ['deck','c',1.5,"It says 'Earth'.",CC,{perf:{c:'shy'}}],
  ['deck','v',3,'That is not a street. Does ANYONE live here?',cam(760,380,1.35)],
  ['deck','d',1.4,'The tomatoes.',DD],
  ['deck','v',1.4,'Can they sign?',VV],
  ['deck','d',1.5,'Not yet.',DD],
  ['cut1','d',4.6,'I was sent forty tomatoes and two men. The men are ripening slower.',cam(760,384,1.15,790,376,1.4),{label:'cut1'}],
  ['cut1',null,1.6,'',cam(790,368,1.55)],
  ['deck','v',2.8,'Abandoned, then. I tow in one hour.',cam(640,360,1.05,640,366,1.2),{label:'cone',perf:{v:'drop'}}],
  ['store','k',2.5,'Matt. He wants a FORM filled in.',cam(640,384,1.5),{label:'store2'}],
  ['closeM','m',2.8,'Kyle... Get my clipboard.',CU,{label:'hero'}]
];
// In the module: Matthew 270, Kyle 400, Vrell 590, Reyes 790, Lind 920; the sign shows on the right.
const MK=cam(427,384,1.5),Mm=one(366),VT=one(664,1.65),CT=one(800),DT=one(905),ALL=cam(640,360,1.06);
const act2=[
  ['arrive','k',2.4,'Morning, officer!',cam(640,360,1),{label:'arrive'}],
  ['arrive','m',1.7,'Kyle. Other way up.',cam(560,360,1.12)],
  ['talk','c',2.4,'This was not in your simulator!',CT,{label:'talk',perf:{c:'argue'}}],
  ['talk','m',3,'It was at a mall. It was ALL parking.',MK],
  ['talk','m',1.5,'Long shift?',cam(430,384,1.45),{dir:{m:{gaze:'v'}}}],
  ['talk','v',2.3,'It began in your Bronze Age.',VT],
  ['talk','k',2.3,'Oof. Here. Tea. Squeeze the end.',cam(490,384,1.5),{label:'tea',dir:{k:{handTarget:grip('teaK','right',[0,40])},v:{gaze:'teaK'}}}],
  ['closeT','v',3.9,'In eleven thousand stops, nobody has offered me tea.',CU,{label:'closeT'}],
  ['talk','k',2,'Who shouted at you today?',MK,{label:'jupiter'}],
  ['talk','v',1.4,'Jupiter.',VT],
  ['talk','v',2,'It was mostly the tone.',cam(650,380,1.75)],
  ['talk','c',1.4,'What is he DOING?',cam(853,384,1.5),{dir:{c:{gaze:'d'}}}],
  ['talk','d',1.3,'Admin.',DT,{dir:{d:{gaze:'m'}}}],
  ['talk','m',3.7,"We haven't got the form. Is there a form for THAT?",MK,{perf:{m:'present'}}],
  ['talk','v',2.8,'...Nobody has ever asked for that one.',cam(600,388,1.4,664,384,1.7),{label:'form9'}],
  ['form',null,3.6,'',cam(640,360,1.02,640,348,1.14),{label:'form'}],
  ['upkeep','v',2.4,'Box one, upkeep. Open a panel.',cam(640,360,1.08,640,366,1.2),{label:'upkeep',perf:{v:'point'}}],
  ['upkeep','c',2.2,'Nobody cleans BEHIND the panels.',one(800),{perf:{c:'nervous'}}],
  ['panel',null,3,'',cam(640,360,1.05,560,376,1.25),{label:'panel'}],
  ['upkeep','k',2.6,"Well, it's still there when you shut it.",one(400)],
  ['cut2','c',4.9,'I have two doctorates. I could not find a spoon. Kyle had labelled it.',cam(480,384,1.15,450,376,1.4),{label:'cut2'}],
  ['cut2',null,1.6,'',cam(450,368,1.55)],
  ['upkeep','v',2.9,'This is the cleanest vessel in the sector.',VT],
  ['closeC','c',2.8,'I thought it just... stayed clean.',CU,{label:'closeC'}],
  ['upkeep','m',2.2,"No. It doesn't do that.",MK],
  ['closeC',null,1.8,'',CUH],
  ['witness','v',3.2,'Box two. A witness who is not fond of you.',cam(640,360,1.08,680,366,1.2),{label:'witness'}],
  ['witness','u',1.6,'I qualify.',one(860),{label:'qualify'}],
  ['log','u',4,'Day one: soup. Day sixty: toilet, repaired.',cam(640,360,1.03,640,348,1.14),{label:'log',offscreen:true}],
  ['closeU','u',2.8,'Day ninety. Kyle asked if I was tired.',CU,{label:'closeU'}],
  ['closeU','u',3.2,'I cannot be tired. I still think about it.',CUH],
  ['witness','v',2.2,'This witness is fond of you.',cam(664,380,1.7)],
  ['witness','u',1.8,'I have logged that.',one(860)],
  ['witness','v',3,'Accepted. Box three. Will you be staying?',cam(500,384,1.45)],
  ['witness','u',3.2,'The relief capsule is here. It has two seats.',shake(684,366,1.16,9),{label:'bump'}],
  ['msg',null,4.4,'',cam(640,360,1.02,640,350,1.12),{label:'msg'}],
  ['witness','v',3,'You are leaving. Then nobody lives here.',cam(500,384,1.35,510,384,1.5),{label:'leaving'}]
];
const takesMop={handTarget:grip('mopV','right',[0,20])};
const Q=cam(640,384,1.35),QK=one(810,1.7),QM=one(470,1.7);
const act3=[
  ['witness','c',3.6,'Go home, gentlemen. I shall try him with the speech.',cam(560,376,1.25),{label:'gohome'}],
  ['quiet',null,2.8,'',cam(640,360,1,640,372,1.12),{label:'quiet'}],
  ['quiet','m',1.9,'Real floors, Kyle.',Q],
  ['quiet','k',1.9,"It's what you wanted.",QK],
  ['quiet','m',2,'What do YOU want?',QM,{dir:{m:{gaze:'k'}}}],
  ['quiet','k',1.9,'Whatever you want, Matt.',QK],
  ['quiet','m',2.6,'No. You did that one already.',QM,{dir:{m:{gaze:'k'}}}],
  ['closeK','k',2.8,"...I'd like to see the sign say one.",CU,{label:'closeK'}],
  ['closeK','k',2.4,'One day where nothing went wrong.',CUH],
  ['closeM2','m',2.4,'That could take YEARS, Kyle.',CU,{label:'closeM2'}],
  ['closeK','k',1.8,'I know.',CUH],
  ['closeM2','m',2,'...Get the mop.',CUH],
  ['tow',null,2.8,'',cam(640,360,1,640,366,1.08),{label:'tow'}],
  ['final','m',2.2,"Box three. Put 'yes'.",cam(500,380,1.3),{label:'final'}],
  ['final','v',2.6,"I have you down as 'dead weight'.",VT],
  ['final','k',3,'Nobody weighs anything up here, though.',MK],
  ['final','c',1.8,'Give me that pen.',CT,{label:'pen'}],
  ['list',null,4,'',cam(640,360,1.02,640,352,1.2),{label:'list'}],
  ['final','c',2,'That was out of date.',CT],
  ['final','v',1.6,'Length of stay?',VT],
  ['final','m',2.2,'Until it says one.',MK,{label:'until',dir:{m:{gaze:'num'},v:{gaze:'num'}}}],
  ['stamp',null,2.8,'',cam(640,360,1.01,640,366,1.07),{label:'stamp'}],
  ['bye','v',3.5,'Commander. One minute left, if you have a speech.',cam(520,372,1.3),{label:'bye'}],
  ['bye','c',2.6,'...Thank you for coming.',push(366),{label:'thanks'}],
  ['closeV2','v',2.8,'Nobody has ever said that to me.',CU,{label:'closeV2'}],
  ['bye','k',1.6,'Here. For the road.',cam(780,378,1.45),{label:'gift',dir:{v:{gaze:'k'}}}],
  ['bye','v',1.6,'What does it do?',cam(700,372,1.6),{dir:{v:{gaze:'mopV',...takesMop}}}],
  ['bye','k',1.8,'Mostly you lean on it.',one(890,1.7),{dir:{v:{gaze:'k',...takesMop}}}],
  ['leave',null,3.2,'',cam(640,360,1,640,360,1.05),{label:'leave'}],
  ['vigil','k',2.2,'Nobody touch ANYTHING.',cam(640,360,1.02),{label:'vigil'}],
  ['vigil','c',1.8,'I am not breathing.',one(430)],
  ['flip',null,3.2,'',cam(640,360,1.05,640,366,1.2),{label:'flip'}],
  ['one','k',1.7,'...One.',cam(880,396,1.55),{label:'one'}],
  ['one','u',2.6,'No incidents. I have nothing to log.',cam(400,384,1.5),{label:'nothing'}],
  ['one','u',2,'...I have logged that.',one(366),{label:'logged'}],
  ['one',null,3.2,'',cam(640,360,1.12,660,360,1.02),{label:'salute',dir:{c:{gaze:'m'},m:{gaze:'c'},k:{gaze:'c'}},perf:{c:'salute',m:'nod',k:'salute'}}]
];
const tag=[
  ['proud',null,3.8,'',cam(860,392,1.4,880,400,1.55),{label:'proud'}],
  ['queue',null,8,'',cam(640,360,1),{label:'queue'}],
  ['queue',null,1.5,'',shake(640,360,1.03,9),{label:'clonk'}],
  ['unflip',null,2.8,'',cam(640,360,1.12),{label:'unflip'}],
  ['after',null,2.2,'',cam(840,392,1.4),{label:'after',dir:{m:{gaze:'camera'},k:{gaze:'camera'}}}],
  ['after','k',2.2,'It was a good day, though.',cam(840,392,1.4,860,396,1.5),{label:'good'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,48],[act1,53],[act2,92],[act3,83],[tag,24]];

const zero='#ff6a55',green='#67d391';
const num=(n,o={})=>prop('num',F.wallNumber(n,n?green:zero),1100,466,20,o);
const vboard=prop('vboard',W.clipboard(),-88,-150,910,{ownerId:'v',scale:1.05});
const mops=prop('mop',F.mop(),92,-196,906,{ownerId:'k',scale:.95,rotation:8});
const mopHeld={...mops,x:-88,y:-196,rotation:3,z:504};
const mboard=prop('mboard',W.clipboard(),-86,-150,907,{ownerId:'m'});
const tea=prop('tea',F.tea(),84,-206,908,{ownerId:'v'});
const wipeCloth=prop('cloth',F.cloth(),1040,496,520);
const pages=o=>prop('pages',F.pages(),84,-206,905,{ownerId:'c',...o});

const scenes=at=>{
  const five=[put('m',235,700,1,{z:510}),put('k',404,704,1,{z:512}),put('v',590,700,1.06,{z:505,still:true}),put('c',790,700,1,{z:508}),put('d',920,704,1,{z:506})];
  const deckCast=[put('c',330,700,1,{z:510}),put('v',640,704,1.12,{z:505,still:true}),put('d',930,704,1.02,{z:508}),put('u',1100,700,1,{z:507})];
  const sucky=(x,y,from,to,o={})=>prop('sucky',W.vacuum(),x,y,30,{scale:.8,...drift(x,y,from,to,{amp:10,period:6}),...o});
  const parked=(i,x,y,s=.44)=>prop('ship'+i,W.saucer(),x,y,40+i,{scale:s,...drift(x,y,at.queue,at.unflip,{amp:3,period:5})});
  const back=[[at.queue+1.4,190,452],[at.queue+2.4,190,452],[at.queue+3.7,310,470],[at.queue+4.6,310,470],[at.queue+5.9,424,488],[at.queue+6.8,424,488],[at.clonk+.06,506,500],[at.clonk+.4,490,498],[at.clonkEnd,488,498]].map(([t,x,y])=>({at:t,x,y}));
  return [
    {id:'sign',name:'The sign',...day,backdrop:W.module(),placements:[put('k',880,762,1,{z:510}),put('c',620,700,1,{z:508})],props:[num(0),wipeCloth,sucky(250,300,at.open,at.window)]},
    {id:'window',name:'The window',...night,backdrop:W.cupola(),placements:[put('c',330,704,1,{z:510}),put('m',800,704,1,{z:509}),put('k',930,700,1,{z:511})],props:[prop('ship',W.saucer(),610,330,20,{scale:.9,...drift(610,330,at.window,at.store,{amp:8,period:6})})]},
    {id:'store',name:'Storage',...dusk,backdrop:F.store(),placements:[put('m',570,704,1,{z:510}),put('k',715,706,1,{z:511})],props:[]},
    {id:'hatch',name:'Airlock',...day,backdrop:W.airlock(),placements:[put('c',420,700,1,{z:510}),put('d',860,704,1.02,{z:508}),put('u',1090,700,1,{z:507})],props:[pages()]},
    {id:'deck',name:'First contact',...dusk,backdrop:W.airlock({open:true}),placements:deckCast,props:[pages(),vboard,prop('fog',A.smoke(),560,700,600,{scale:1.6,end:at.face}),prop('fog2',A.smoke(),700,700,601,{scale:1.8,end:at.face}),prop('cone',F.cone(),752,482,700,{scale:1.1,start:at.cone+.5,path:[{at:at.cone+.9,x:752,y:478},{at:at.coneEnd,x:790,y:400}]})]},
    {id:'closeV',name:'Mr. Vrell, close',...dusk,backdrop:W.airlock({open:true}),placements:[put('v',640,1130,2.4,{z:700,still:true})],props:[]},
    {id:'title',name:'Title card',...day,backdrop:W.title('Episode four: First Contact'),placements:[],props:[prop('ship',W.saucer(),1130,230,20,{scale:.42,path:[{at:at.titleEnd,x:1010,y:236}]})]},
    {id:'neptune',name:'The sign on Neptune',...night,backdrop:F.neptune(),placements:[],props:[]},
    {id:'cut1',name:'Greenhouse interview',...day,backdrop:W.module({plants:true}),placements:[put('d',780,830,1.42,{z:510,still:true})],props:[prop('tomato',F.tomato(),88,-252,600,{ownerId:'d',scale:.9}),prop('loose',F.tomato(),470,300,30,{scale:.9,...drift(470,300,at.cut1,at.cone,{amp:16,period:5})}),prop('loose2',F.tomato(),1010,220,30,{scale:.7,...drift(1010,220,at.cut1,at.cone,{amp:14,period:4,phase:2})})]},
    {id:'closeM',name:'Matthew, resolved',...dusk,backdrop:F.store(),placements:[put('m',640,1130,2.4,{z:700,still:true})],props:[]},
    {id:'arrive',name:'The experts arrive',...day,backdrop:W.module(),placements:[put('m',50,700,1,{z:510,path:[{at:at.arrive+1.8,x:215,y:700}]}),put('k',280,104,1,{z:512,rotation:180,path:[{at:at.arrive+1.5,x:392,y:104}]}),...five.slice(2)],props:[num(0),vboard,mboard,{...mops,x:88,y:-200},sucky(130,250,at.arrive,at.talk)]},
    {id:'talk',name:'Negotiations',...day,backdrop:W.module(),placements:five,props:[num(0),vboard,mboard,prop('teaK',F.tea(),82,-272,930,{ownerId:'k',start:at.tea,end:at.teaEnd}),{...tea,start:at.teaEnd},mopHeld,sucky(1160,200,at.talk,at.form)]},
    {id:'closeT',name:'Mr. Vrell has tea',...day,backdrop:W.module(),placements:[put('v',640,1130,2.4,{z:700,still:true})],props:[{...tea,x:74,y:-292}]},
    {id:'form',name:'Form nine',...day,backdrop:F.form(),placements:[],props:[]},
    {id:'upkeep',name:'Box one',...day,backdrop:W.module({plants:true}),placements:five,props:[num(0),vboard,mboard,tea,mopHeld]},
    {id:'panel',name:'Behind the panel',...day,backdrop:F.behindPanel(),placements:[],props:[prop('shine',B.sparkle(),700,330,30,{scale:1.7,start:at.panel+.5})]},
    {id:'cut2',name:'Unofficial log',...night,backdrop:W.cupola(),placements:[put('c',460,830,1.42,{z:510,still:true})],props:[prop('spoon',F.spoon(),88,-270,600,{ownerId:'c',scale:.9})]},
    {id:'closeC',name:'Commander Reyes, close',...day,backdrop:W.module({plants:true}),placements:[put('c',640,1130,2.4,{z:700,still:true})],props:[]},
    {id:'witness',name:'Box two',...day,backdrop:W.module(),placements:[...five.slice(0,3),put('c',752,700,1,{z:503}),put('u',896,704,1.02,{z:508})],props:[num(0),vboard,mboard,tea,sucky(1160,200,at.witness,at.quiet)]},
    {id:'log',name:"MAUDE's log",...night,backdrop:F.logScreen(),placements:[],props:[]},
    {id:'closeU',name:'MAUDE, close',...day,backdrop:W.module(),placements:[put('u',640,1130,2.4,{z:700,still:true})],props:[]},
    {id:'msg',name:'Message from the ground',...night,backdrop:W.card([['HALCYON GROUND CONTROL',30,'#2f7fc0'],['Matthew and Kyle:',34],['So sorry about the mix-up.',34],['The museum kept your jobs open.',38,'#a3241d'],['Real floors. Start Monday.',38]],{w:760,h:310}),placements:[],props:[]},
    {id:'quiet',name:'The window, later',...night,backdrop:W.cupola(),placements:[put('m',470,704,1,{z:510}),put('k',810,704,1,{z:511})],props:[prop('ride',F.relief(),640,330,20,{scale:.9,...drift(640,330,at.quiet,at.tow,{amp:7,period:6})})]},
    {id:'closeK',name:'Kyle wants something',...night,backdrop:W.cupola(),placements:[put('k',640,1130,2.4,{z:700,still:true})],props:[]},
    {id:'closeM2',name:'Matthew hears it',...night,backdrop:W.cupola(),placements:[put('m',640,1130,2.4,{z:700,still:true})],props:[]},
    {id:'tow',name:'On the hook',...night,backdrop:W.exterior(),placements:[],props:[prop('line',F.towLine(),270,390,30,{path:[{at:at.tow+.9,x:270,y:390},{at:at.tow+1.3,x:262,y:384},{at:at.towEnd,x:260,y:384}]}),prop('ship',W.saucer(),230,360,40,{path:[{at:at.tow+.9,x:230,y:360},{at:at.tow+1.3,x:222,y:354},{at:at.towEnd,x:220,y:354}]}),prop('ride',F.relief(),770,494,20,{scale:.8})]},
    {id:'final',name:'Box three',...day,backdrop:W.module(),placements:five,props:[num(0),vboard,mboard,tea,mopHeld]},
    {id:'list',name:'The crew list',...night,backdrop:F.crewList(),placements:[],props:[prop('cross',F.strike(120),366,394,30,{start:at.list+.7,end:at.list+1}),prop('cross2',F.strike(270),366,394,31,{start:at.list+1}),prop('crew',F.inkLine('Crew',46),656,406,32,{start:at.list+1.8})]},
    {id:'stamp',name:'Resident',...night,backdrop:F.form(),placements:[],props:[...[199,271,343].map((y,i)=>prop('tick'+i,F.tick(),370,y,30)),prop('who',F.inkLine('Matthew + Kyle',34),474,432,30),prop('where',F.inkLine('Halcyon (the clean one)',32),474,488,30),prop('waived',F.strike(124),470,538,31),prop('none',F.inkLine('none',32),614,546,30),prop('mark',F.stampMark(),800,602,40,{scale:2.2,start:at.stamp+.7,path:[{at:at.stamp+.85,x:800,y:602,scale:1}]})]},
    {id:'bye',name:'Goodbye',...dusk,backdrop:W.airlock({open:true}),placements:[put('c',340,700,1,{z:510}),put('v',640,704,1.12,{z:505,still:true}),put('k',890,704,1,{z:511}),put('m',1030,700,1,{z:509})],props:[pages({end:at.thanks}),...[0,1,2,3,4,5].map(i=>prop('sheet'+i,F.page(),424,500,480+i,{rotation:i*37-60,start:at.thanks,path:[{at:at.thanksEnd,x:230+i*54,y:430-(i*53)%190},{at:at.leave,x:130+i*76,y:310-(i*61)%150}]})),vboard,{...mops,x:-92,rotation:-6,end:at.giftEnd},prop('mopV',F.mop(),94,-190,906,{ownerId:'v',rotation:6,scale:.95,start:at.giftEnd})]},
    {id:'closeV2',name:'Mr. Vrell, thanked',...dusk,backdrop:W.airlock({open:true}),placements:[put('v',640,1130,2.4,{z:700,still:true})],props:[]},
    {id:'leave',name:'Off he goes',...night,backdrop:W.exterior(),placements:[],props:[prop('mopOut',F.mop(),420,250,39,{scale:.7,rotation:14,path:[{at:at.leave+.6,x:420,y:250},{at:at.leaveEnd,x:120,y:160,scale:.28}]}),prop('ship',W.saucer(),400,330,40,{path:[{at:at.leave+.6,x:400,y:330},{at:at.leaveEnd,x:112,y:192,scale:.4}]}),prop('ride',F.relief(),560,470,20,{scale:.7,path:[{at:at.leave+.8,x:560,y:470},{at:at.leaveEnd,x:330,y:640,scale:.5}]})]},
    {id:'vigil',name:'One day later',...day,backdrop:W.module(),placements:[put('u',150,700,1,{z:507,still:true}),put('d',292,704,1,{z:508,still:true}),put('c',430,700,1,{z:510,still:true}),put('m',620,700,1,{z:511,still:true}),put('k',780,704,1,{z:512,still:true})],props:[num(0),prop('sucky',W.vacuum(),900,240,30,{scale:.8}),prop('hat',F.partyHat(),892,202,31)]},
    {id:'flip',name:'The number',...day,backdrop:F.signClose(),placements:[],props:[prop('digit',F.bigDigit(0,zero),640,371,20,{end:at.flip+1.5}),prop('turn',F.flap(),640,371,21,{start:at.flip+1.5,end:at.flip+1.65}),prop('digit1',F.bigDigit(1,green),640,371,20,{start:at.flip+1.65}),prop('glint',B.sparkle(),640,371,30,{scale:1.7,start:at.flip+1.8})]},
    {id:'one',name:'One',...day,backdrop:W.module(),placements:[put('u',250,700,1,{z:507}),put('d',392,704,1,{z:508}),put('c',540,700,1,{z:510}),put('m',718,700,1,{z:511}),put('k',884,704,1,{z:512})],props:[num(1),sucky(170,250,at.one,at.proud),prop('hat',F.partyHat(),162,212,31,drift(162,212,at.one,at.proud,{amp:10,period:6}))]},
    {id:'proud',name:'Still one',...day,backdrop:W.module(),placements:[put('m',710,715,1,{z:509}),put('k',880,762,1,{z:510})],props:[num(1),wipeCloth,prop('teaM',F.tea(),-84,-206,908,{ownerId:'m',flip:true})]},
    {id:'queue',name:'Visitor parking',...night,backdrop:W.exterior(),placements:[put('v',800,566,.62,{z:60,still:true})],props:[prop('mopV',F.mop(),94,-160,62,{ownerId:'v',rotation:6}),parked(0,110,190),parked(1,290,190),parked(2,470,190),parked(3,650,190),...[200,380,560].map((x,i)=>prop('cone'+i,F.cone(),x,226,30+i,{scale:.42})),prop('plate',F.visitorSign(),1000,500,50,{scale:1}),prop('ship9',W.saucer(),70,452,70,{scale:.62,path:back})]},
    {id:'unflip',name:'The number, again',...day,backdrop:F.signClose(),placements:[],props:[prop('digit1',F.bigDigit(1,green),640,371,20,{end:at.unflip+1.2}),prop('turn',F.flap(),640,371,21,{start:at.unflip+1.2,end:at.unflip+1.35}),prop('digit',F.bigDigit(0,zero),640,371,20,{start:at.unflip+1.35})]},
    {id:'after',name:'Zero',...day,backdrop:W.module(),placements:[put('m',710,715,1,{z:509}),put('k',880,762,1,{z:510})],props:[num(0),wipeCloth,prop('teaM',F.tea(),-84,-206,908,{ownerId:'m',flip:true})]},
    {id:'black',name:'Cut to black',...night,backdrop:A.black(),placements:[],props:[]}
  ];
};
const wipe={gaze:'num',emotion:'warm',handTarget:grip('cloth','right',[0,30])},board={handTarget:grip('vboard','left',[4,10])},clip={handTarget:grip('mboard','left',[4,10])};
const held=(id,hand,o)=>({handTarget:grip(id,hand,o??[0,40])}),mopL=held('mop','left',[0,40]);
const looks={
  sign:{k:wipe,c:{gaze:'k',emotion:'exhausted'}},
  window:{c:{gaze:'ship',emotion:'confident'},m:{gaze:'c'},k:{gaze:'ship'}},
  store:{m:{gaze:'k'},k:{gaze:'m'}},
  hatch:{c:{gaze:'d',emotion:'nervous',...held('pages','right')},d:{gaze:'c'},u:{gaze:'camera'}},
  deck:{c:{gaze:'v',emotion:'nervous',...held('pages','right')},v:{gaze:'c',...board},d:{gaze:'v'},u:{gaze:'v'}},
  closeV:{v:{gaze:'camera',emotion:'deadpan'}},
  cut1:{d:{gaze:'camera',emotion:'deadpan',...held('tomato','right')}},
  closeM:{m:{gaze:'camera',emotion:'confident'}},
  arrive:{m:{gaze:'k',...clip},k:{gaze:'v',...held('mop','right')},v:{gaze:'k',...board},c:{gaze:'k',emotion:'angry'},d:{gaze:'k'}},
  talk:{m:{gaze:'c',...clip},k:{gaze:'v',...mopL},v:{gaze:'m',...board},c:{gaze:'m',emotion:'angry'},d:{gaze:'v'}},
  closeT:{v:{gaze:'camera',emotion:'shy',...held('tea','right')}},
  upkeep:{m:{gaze:'c',emotion:'warm',...clip},k:{gaze:'v',emotion:'warm',...mopL},v:{gaze:'k',...held('tea','right')},c:{gaze:'v',emotion:'nervous'},d:{gaze:'v'}},
  cut2:{c:{gaze:'camera',emotion:'exhausted',...held('spoon','right')}},
  closeC:{c:{gaze:'camera',emotion:'shy'}},
  witness:{m:{gaze:'u',...clip},k:{gaze:'u'},v:{gaze:'u',...held('tea','right')},c:{gaze:'m',emotion:'exhausted'},u:{gaze:'v'}},
  closeU:{u:{gaze:'camera',emotion:'shy'}},
  quiet:{m:{gaze:'ride',emotion:'warm'},k:{gaze:'m',emotion:'warm'}},
  closeK:{k:{gaze:'camera',emotion:'shy'}},closeM2:{m:{gaze:'camera',emotion:'warm'}},
  final:{m:{gaze:'v',emotion:'confident',...clip},k:{gaze:'v',emotion:'warm',...mopL},v:{gaze:'m',...board},c:{gaze:'v',emotion:'confident'},d:{gaze:'v'}},
  bye:{c:{gaze:'v',emotion:'warm',...held('pages','right')},v:{gaze:'c',...board},k:{gaze:'v',emotion:'warm',...mopL},m:{gaze:'v',emotion:'warm'}},
  closeV2:{v:{gaze:'camera',emotion:'shy'}},
  vigil:Object.fromEntries(['u','d','c','m','k'].map(a=>[a,{gaze:'num',emotion:'nervous'}])),
  one:{u:{gaze:'camera',emotion:'warm'},d:{gaze:'num'},c:{gaze:'num',emotion:'warm'},m:{gaze:'k',emotion:'warm'},k:{gaze:'num',emotion:'warm'}},
  proud:{k:wipe,m:{gaze:'num',emotion:'warm',...held('teaM','left')}},
  queue:{v:{gaze:'ship9',emotion:'warm',...held('mopV','right')}},
  after:{k:{...wipe,emotion:'exhausted'},m:{gaze:'num',emotion:'exhausted',...held('teaM','left')}}
};
const stance={vigil:Object.fromEntries(['u','d','c','m','k'].map(a=>[a,'deadpan'])),deck:{v:'deadpan'},arrive:{k:'float-flail'}};

function sound(at,{q,bed}){
  bed('sub_hull_hum',0,at.title,.8);bed('sub_hull_hum',at.permit,at.black,.7,'ambience',{fadeOut:.05});
  bed('music_mystery_pizzicato',.3,at.window,.85,'music',{fadeOut:.1});bed('music_warm_pad',at.window,at.store,.8,'music');
  bed('music_suspense_pulse',at.hatch,at.speech,.6,'music',{fadeOut:.1});
  bed('music_mystery_pizzicato',at.permit,at.cut1,.8,'music',{fadeOut:.1});bed('music_mystery_pizzicato',at.store2,at.hero,.7,'music',{fadeOut:.1});
  bed('music_mystery_pizzicato',at.arrive+.4,at.form9,.85,'music',{fadeOut:.1});bed('music_mystery_pizzicato',at.upkeep,at.cut2,.75,'music',{fadeOut:.1});
  bed('music_warm_pad',at.closeC,at.witness,.85,'music');bed('music_mystery_pizzicato',at.witness,at.closeU,.7,'music');bed('music_warm_pad',at.closeU,at.bump,.8,'music',{fadeOut:.1});
  bed('music_warm_pad',at.msg,at.tow,.95,'music');bed('music_suspense_pulse',at.tow,at.final+1,.6,'music');
  bed('music_warm_pad',at.pen,at.stamp,.8,'music');bed('music_warm_pad',at.bye,at.vigil,.95,'music');
  bed('music_suspense_pulse',at.vigil,at.flip+1.4,.4,'music',{fadeOut:.1});bed('music_warm_pad',at.one,at.queue,.95,'music');bed('music_mystery_pizzicato',at.queue,at.clonk,.8,'music',{fadeOut:.05});
  q('fabric_rustle',at.open+.5,{gain:.35,duration:.9});q('fabric_rustle',at.open+1.6,{gain:.3,duration:.9});q('sonar_ping',at.window+.3,{gain:.35,duration:3});
  q('door_knock',at.hatch+2.9,{gain:.42,duration:1.19});q('gameshow_door_open',at.deck,{gain:.4,duration:1.6});q('music_suspense_stab',at.face-.1,{kind:'music',gain:.5,duration:2.4});
  q('music_jazz_sting',at.title,{kind:'music',gain:.6,duration:2.6});
  q('commercial_sparkle',at.neptune+.1,{gain:.3,duration:1});q('music_comedy_punctuation',at.cut1-1.3,{kind:'music',gain:.4,duration:1.2});q('hull_groan',at.cut1+4.6,{gain:.2,duration:1.8,fadeOut:.4});
  q('carton_thump',at.cone+.55,{gain:.5,duration:.55});q('commercial_whoosh_in',at.cone+1,{gain:.2,duration:.8});q('music_fanfare_short',at.hero+1.5,{kind:'music',gain:.5,duration:2.2});
  q('whoosh_slow',at.arrive,{gain:.4,duration:1.5});q('fabric_rustle',at.tea+.3,{gain:.4,duration:.9});q('clipboard_clack',at.form9+.5,{gain:.4,duration:.5});
  q('paper_rustle',at.form,{gain:.36,duration:1.4});q('drawer_metal',at.panel-.25,{gain:.35,duration:.8});q('commercial_sparkle',at.panel+.5,{gain:.38,duration:1});q('music_comedy_punctuation',at.cut2+4.6,{kind:'music',gain:.35,duration:1.2});
  q('keyboard_typing',at.log+.1,{gain:.35,duration:2.2});q('gameshow_correct',at.qualify+.1,{gain:.18,duration:1.4});
  q('impact_metal_clang',at.bump,{gain:.4,duration:1.8});q('hull_groan',at.bump+.2,{gain:.3,duration:3});q('microwave_ding',at.msg,{gain:.35,duration:1.8});
  q('hull_groan',at.tow+.9,{gain:.4,duration:3});q('klaxon_alarm',at.tow+1.2,{gain:.16,duration:2.4});
  q('paper_rustle',at.list,{gain:.28,duration:1.4});q('paper_tear',at.list+.7,{gain:.16,duration:.5});q('keyboard_typing',at.list+1.8,{gain:.12,duration:.7});
  q('impact_thud',at.stamp+.8,{gain:.42,duration:.7});q('music_fanfare_short',at.stamp+.95,{kind:'music',gain:.45,duration:2.2});
  q('paper_rustle',at.thanks,{gain:.34,duration:1.4});q('whoosh_slow',at.leave+.6,{gain:.34,duration:1.5});q('sparkler_fizzle',at.leave+.7,{gain:.15,duration:2.4,fadeOut:.6});
  for(let i=0;i<3;i++)q('gameshow_wheel_tick',at.flip+.1+i*.45,{gain:.2,duration:.4,fadeOut:.1});
  q('clipboard_clack',at.flip+1.5,{gain:.4,duration:.5});q('commercial_sparkle',at.flip+1.8,{gain:.36,duration:1});q('music_romantic_swell',at.logged,{kind:'music',gain:.55,duration:5});
  q('fabric_rustle',at.proud+.5,{gain:.35,duration:.9});q('fabric_rustle',at.proud+1.8,{gain:.35,duration:.9});
  for(let i=0;i<8;i++)q('oven_timer_beep',at.queue+.8+i*.95,{gain:.22,duration:.5});
  q('impact_metal_clang',at.clonk+.05,{gain:.45,duration:1.8});q('hull_groan',at.clonk+.3,{gain:.25,duration:2.5});
  q('clipboard_clack',at.unflip+1.2,{gain:.38,duration:.5});q('music_sad_trombone',at.unflip+1.4,{kind:'music',gain:.35,duration:2.6});
}

const make=()=>show.build({
  number:4,name:'First Contact',brief:'First contact is a parking officer. Halcyon has been in a permit-only zone since 1998, and somebody has to prove they live there.',
  acts,guests,scenes,looks,stance,sound,
  overlays:at=>[
    {type:'lower-third',start:at.permit+.2,duration:2.4,title:'Parking Enforcement',detail:'Zone 4. Permit holders only.'},
    {type:'lower-third',start:at.cut1+.4,duration:3.2,title:'The Greenhouse',detail:'Tomatoes: 40. Men: 2.'},
    {type:'lower-third',start:at.cut2+.4,duration:3.4,title:"Commander's Log",detail:'Unofficial. Do not play this back.'},
    {type:'lower-third',start:at.vigil+.15,duration:1.9,title:'One Day Later',detail:'23 hours, 59 minutes. No incidents.'}
  ]
});
export default make;
