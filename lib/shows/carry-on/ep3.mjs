// CARRY ON, episode three: "Lost Luggage". The Organisation, feared in four
// counties, telephones an airline.
import {show} from './world.mjs';
import * as W from './world.mjs';
import * as L from './ep3-art.mjs';
import {black} from '../../substandard-art.mjs';
import {headset} from '../../substandard-art3.mjs';
import {cam,prop,put,day,dusk,grip} from '../kit.mjs';

const wide=cam(640,360,1),bM=cam(490,384,1.7),bK=cam(735,384,1.7);
const xM=cam(480,372,1.5),xK=cam(800,372,1.5),xMK=cam(640,368,1.2);
const cold=[
  ['belt',null,2.8,'',cam(640,360,1,640,372,1.12),{label:'open'}],
  ['belt','m',2.8,'Act natural. Act like two men waiting for a bag.',cam(605,384,1.4)],
  ['belt','k',2.2,'We ARE two men waiting for a bag.',bK],
  ['belt','k',2.7,'Everyone else left three hours ago, Matt.',bK],
  ['belt','m',1.3,'Amateurs.',bM],
  ['beltIn',null,2.8,'',cam(640,360,1.02,620,360,1.08),{label:'gnome'}],
  ['belt','k',2.5,"That's sixty laps for the gnome.",bK,{perf:{k:'big-wave'},dir:{k:{gaze:'gnomeB'}}}],
  ['belt','m',1.6,'Stop waving at it.',bM],
  ['belt','k',1.3,'He started it.',bK],
  ['belt',null,2.4,'',cam(640,360,1.05),{label:'stop',dir:{m:{gaze:'gnomeB'},k:{gaze:'gnomeB'}}}],
  ['beltB','k',2.3,"...Matt? Where's our suitcase?",xMK,{dir:{k:{emotion:'nervous'}}}],
  ['beltB','m',3.4,'Linda gave us ONE instruction. Do not lose sight of it.',xM,{label:'one',dir:{m:{emotion:'nervous'}}}],
  ['beltB','k',2.4,"WE didn't. The airline did.",xK],
  ['beltB','m',2.3,'Lost Baggage. What number are we?',xM],
  ['beltB','k',1.1,'Two.',xK],
  ['numberA',null,2,'',cam(640,360,1.02,640,360,1.08),{label:'numberA'}],
  ['beltB','k',3.1,'They called us an hour ago. I was watching the gnome.',xK,{dir:{k:{emotion:'shy'}}}],
  ['beltB','m',1.8,"It's Linda.",xM,{label:'buzz',dir:{m:{gaze:'phone',emotion:'nervous'}}}],
  ['textIn',null,3.6,'',cam(640,360,1.02,640,350,1.12),{label:'text'}],
  ['beltB','m',1.5,'What do I SAY?',xM,{dir:{m:{emotion:'nervous'}}}],
  ['beltB','k',2.2,"Say it's travelling.",xK,{dir:{k:{emotion:'warm'}}}],
  ['title',null,4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const dM=cam(405,384,1.75),dMK=cam(478,384,1.5);
const hM=cam(460,372,1.5),hK=cam(790,372,1.5),hMK=cam(620,368,1.2),hP=cam(720,372,1.45),hP2=cam(730,366,1.6);
const act1=[
  ['help','a',3.8,"Welcome to Customer Happiness. I'm Philippa. How can I delight you?",cam(690,370,1.05,720,376,1.18),{label:'help',perf:{a:'present'}}],
  ['help','m',1.9,'You lost our suitcase.',dM],
  ['helpP','a',4,"Oh, we never say 'lost'. We say 'enjoying a longer journey'.",hP],
  ['helpP','a',1.5,'And the name?',hP2,{label:'name'}],
  ['helpM','m',2.2,'...Noah. Noah Crimes.',hM],
  ['helpP','a',2.2,'Is that one Crime, or several?',hP2,{label:'several'}],
  ['helpM','k',1.6,'Oh, several.',hK],
  ['helpP','a',2.2,'Did you pack the bag yourself?',hP],
  ['helpM','k',1.7,'No. Linda did.',hK],
  ['helpM','m',2.2,'...My MOTHER. Linda.',hMK,{dir:{m:{emotion:'nervous'},k:{gaze:'m'}}}],
  ['helpP','a',3.2,'Linda Crimes. Lovely. And what does the bag look like?',hP,{label:'mother'}],
  ['help','k',2.4,"Blue. And it's wearing a little hat.",cam(550,384,1.7)],
  ['help','m',1.6,"It's wearing a WHAT?",dMK,{dir:{m:{gaze:'k',emotion:'angry'},k:{gaze:'m'}}}],
  ['help','k',3.4,'All the blue ones look the same, Matt. So I gave it a hat.',dMK,{dir:{k:{gaze:'m'},m:{gaze:'k'}}}],
  ['drawIn',null,3,'',cam(640,360,1.02,640,356,1.1),{label:'drawing'}],
  ['helpP','a',2,'And does it answer to a name?',hP2],
  ['helpM','k',1.3,'Keith.',hK],
  ['helpM','m',3,'Listen. We work for some VERY serious people.',cam(460,372,1.4,460,370,1.55),{label:'lean',perf:{m:'suspicious'},dir:{m:{emotion:'suspicious'}}}],
  ['helpP','a',3.6,"Then you want our Serious People line. It's the same number.",hP2,{label:'same'}],
  ['asideA','a',4.4,'A man once threw a shoe at me. He is now a Gold member.',cam(740,376,1.22,750,370,1.4),{label:'asideA'}],
  ['asideA',null,2,'',cam(760,364,1.55)]
];
const oMK=cam(350,384,1.5),oM=cam(290,384,1.75),oK=cam(420,384,1.75),oG=cam(1105,384,1.75),oLG=cam(985,384,1.4);
const cL=cam(640,372,1.4),cL2=cam(650,368,1.55),pA=cam(740,372,1.15),pC=cam(740,366,1.32),pD=cam(750,362,1.5);
const act2=[
  ['office','l',2.7,'Welcome back, boys. Where is the package?',cam(660,370,1.05,700,374,1.15),{label:'office'}],
  ['office','m',2.7,"It's... enjoying a longer journey.",oM],
  ['office',null,2,'',oLG,{label:'glare',dir:{l:{gaze:'m',emotion:'deadpan'},g:{gaze:'m',emotion:'nervous'}}}],
  ['office','k',1.8,"The gnome's well, though.",oK],
  ['boss','l',3.2,'This Organisation is feared in four counties, Matthew.',cL,{label:'feared'}],
  ['office','g',1.6,'And the retail park.',oG],
  ['boss','l',3,'Nobody loses OUR things. Dougie. The phone.',cL2],
  ['office','m',2.1,'Oh, this is going to be TERRIFYING.',oMK,{perf:{m:'celebrate'},dir:{m:{gaze:'k',emotion:'excited'},k:{gaze:'m'}}}],
  ['hang','a',3.4,'Your call is important to us. Please hold.',cam(640,372,1.3,650,368,1.5),{label:'hold',offscreen:true}],
  ['later',null,3.6,'',cam(640,360,1,650,364,1.06),{label:'later'}],
  ['hang','a',3.2,'Thank you for waiting. You have moved back two places.',cL,{offscreen:true}],
  ['later','k',2.4,"Just say 'agent'. It skips the queue.",oK],
  ['hang','l',1.3,'AGENT.',cL2,{label:'agent'}],
  ['later','g',1.3,'Yes?',oG,{label:'yes',dir:{g:{gaze:'l',emotion:'neutral'}}}],
  ['later',null,2.1,'',cam(700,372,1.12),{dir:{l:{gaze:'g'},m:{gaze:'g'},k:{gaze:'g'},g:{gaze:'camera',emotion:'nervous'}}}],
  ['later','g',2.6,'...Yes. Good tip, I meant. Carry on.',oG,{dir:{g:{gaze:'k',emotion:'nervous'}}}],
  ['line','a',2.8,'Thank you for holding! This is Philippa.',cam(640,360,1.02,680,366,1.15),{label:'line'}],
  ['line','a',2.7,'For security: what is your favourite sandwich?',pC],
  ['hang','l',2.6,'I do not HAVE a favourite sandwich.',cL],
  ['later','k',1.3,'...Ham.',oK],
  ['line','a',2.4,'Lovely. Welcome back, Mrs. Crimes!',pC,{perf:{a:'nod'}}],
  ['later',null,2.1,'',cam(560,378,1.15),{label:'mrs',dir:{l:{gaze:'m',emotion:'deadpan'},g:{gaze:'m'},k:{gaze:'m'},m:{gaze:'camera',emotion:'nervous'}}}],
  ['hang','l',2.3,'I know where you work, Philippa.',cL,{label:'threat',dir:{l:{emotion:'suspicious'}}}],
  ['line','a',2.7,'Well done! Most people can never find us.',pC],
  ['hang','l',3.3,'It would be a shame if something happened to that desk.',cam(645,370,1.45,650,366,1.6),{dir:{l:{emotion:'suspicious'}}}],
  ['line','a',2.6,"How thoughtful. It's bolted down.",pD],
  ['line','a',2.9,"And I've NOTICED you're a Bronze member.",pA,{label:'noticed'}],
  ['later',null,2.3,'',cam(560,372,1.12,540,366,1.2),{label:'poster',dir:{l:{gaze:'poster',emotion:'nervous'},g:{gaze:'poster',emotion:'nervous'},m:{gaze:'poster'},k:{gaze:'poster'}}}],
  ['later','g',1.4,'Does that count?',oG],
  ['hang','l',1.6,'It does NOT count.',cL2],
  ['line','a',4,'To release a bag, I need form 11-C. In person. In triplicate.',pC,{label:'form'}],
  ['closeL','l',2.4,'...In triplicate?',cam(640,330,1.25,640,326,1.36),{label:'trip'}],
  ['closeL','l',2.6,'Dougie. Fetch my good scarf.',cam(640,326,1.36)]
];
const qA=cam(985,384,1.7),qL=cam(690,384,1.75),qK=cam(545,384,1.75),qM=cam(395,384,1.75);
const fL=cam(470,372,1.5),fA=cam(830,372,1.5),fB=cam(640,366,1.15);
const act3=[
  ['march',null,4.8,'',cam(640,360,1,640,366,1.08),{label:'march'}],
  ['numberB',null,2,'',cam(640,360,1.02,640,360,1.08),{label:'numberB'}],
  ['queue','m',2.7,"What are we DOING? We're CRIMINALS!",cam(470,380,1.35),{label:'queue',perf:{m:'argue'}}],
  ['queue','l',2.6,'We are not ANIMALS, Matthew.',cam(700,384,1.75),{dir:{l:{gaze:'m',emotion:'impatient'}}}],
  ['queue',null,2.4,'',cam(640,372,1.12),{label:'ding'}],
  ['duel','l',1.6,'Philippa.',cam(820,376,1.15,840,380,1.25),{label:'duel'}],
  ['face','a',1.6,'Linda.',fB,{label:'face'}],
  ['face','l',2.7,'Form 11-C. White, yellow and pink.',fL],
  ['face','a',1.6,'Section nine?',fA],
  ['face','l',2,'Initialled. Both sides.',cam(470,368,1.6)],
  ['closeA','a',2.8,'...Nobody has ever done both sides.',cam(640,330,1.25,640,326,1.36),{label:'both'}],
  ['face','a',3.4,"I just need the bag tag. Without it, the bag doesn't exist.",fA],
  ['face','l',2,'The bag... tag.',fL,{label:'notag',dir:{l:{gaze:'none',emotion:'nervous'}}}],
  ['duel','k',2.8,'You said keep receipts. Is it one of these?',cam(590,384,1.6),{label:'keep',dir:{k:{gaze:'l',emotion:'shy'},l:{gaze:'k'}}}],
  ['slips',null,3.8,'',cam(640,360,1,650,356,1.1),{label:'slips'}],
  ['closeT','l',2.4,'...Even for the hat.',cam(640,330,1.25,640,326,1.36),{label:'hat'}],
  ['duel','a',2.6,'There he is! Keith is Elsewhere.',cam(985,384,1.5),{label:'found',perf:{a:'celebrate'}}],
  ['duel','m',2.3,"We KNOW he's elsewhere. WHERE?",qM,{perf:{m:'argue'}}],
  ['duel','a',2.8,"Elsewhere, sir. The airport. It's very sunny.",qA,{dir:{a:{gaze:'m'}}}],
  ['duel','k',1.7,"He's on HOLIDAY.",qK,{dir:{k:{gaze:'m',emotion:'warm'},m:{gaze:'k'}}}],
  ['face','a',2.6,'And for your trouble, a voucher.',fB],
  ['voucherIn',null,3,'',cam(640,360,1.02,640,356,1.08),{label:'voucher'}],
  ['face','l',2.7,'Philippa. If you ever want a new job...',fL,{label:'job',dir:{l:{emotion:'warm'}}}],
  ['face','a',3,"How kind. But I'm used to somewhere more ruthless.",fA],
  ['duel','a',2.8,'Your boys are a credit to you, Mrs. Crimes.',cam(880,382,1.35),{label:'credit'}],
  ['duel',null,2,'',cam(560,378,1.35),{dir:{l:{gaze:'k',emotion:'neutral'},k:{gaze:'l',emotion:'warm'},m:{gaze:'l',emotion:'shy'}}}],
  ['closeT','l',1.7,'...Thank you.',cam(640,326,1.36)],
  ['duel','m',1.4,'Thanks, Mom.',qM,{label:'mum',dir:{m:{gaze:'l',emotion:'warm'}}}],
  ['duel','l',1.2,"Don't.",qL,{label:'dont',dir:{l:{gaze:'m',emotion:'deadpan'}}}],
  ['asideL','l',4.6,'Two hours on hold. Then she THANKED me. I went home and practised.',cam(790,376,1.22,810,370,1.4),{label:'asideL'}],
  ['asideL',null,2,'',cam(820,364,1.55)]
];
const tag=[
  ['abroad',null,6,'',cam(640,360,1,650,372,1.12),{label:'abroad'}],
  ['abroadIn',null,4.6,'',wide,{label:'keith'}],
  ['abroad','a',5.4,'For easy identification, every blue bag now has a little hat.',cam(640,360,1.08,640,360,1),{label:'pa',offscreen:true}],
  ['abroadEnd',null,8,'',wide,{label:'train'}],
  ['black',null,2,'',wide,{label:'black'}]
];
const acts=[[cold,54],[act1,55],[act2,83],[act3,82],[tag,26]];

// The belt runs by sliding one slat spacing, over and over.
const run=(from,to,x,y,step,speed)=>{const s=step/speed,path=[];for(let t=from;t+s<=to+s;t+=s){const a=Math.round((t+s)*1000)/1000;path.push({at:a-.003,x:x-step,y},{at:a,x,y})}return {x,y,path}};
const belt=(id,from,to,z,speed=100)=>{const {x,y,path}=run(from,to,640,540,L.SLAT,speed);return prop(id,L.slats(),x,y,z,{path})};
const mouths=(w,h)=>[prop('mouthL',L.beltMouth(w,h),w?122:132,562,120),prop('mouthR',L.beltMouth(w,h),w?1158:1148,562,120,{flip:true})];
// Something rides from one end to the other, starting at `from`.
const ride=(id,art,from,z,{speed=100,scale=1,y=522}={})=>prop(id,art,1140,y,z,{scale,start:from,end:from+1000/speed,path:[{at:from+1000/speed,x:140,y}]});

const scenes=at=>{
  const scarf=a=>prop('scarf-'+a,L.neckScarf(a==='g'?100:84),0,-306,900,{ownerId:a}),four=['l','g','m','k'].map(scarf);
  const sandwich=prop('sandwich',W.sandwich(),74,-206,760,{ownerId:'k',scale:.8}),biscuit=(x,y=664)=>prop('biscuit',W.dog(),x,y,740,{scale:.86});
  const desk=prop('desk',W.desk(),860,704,800),unit=(x)=>prop('counter',L.helpdesk(),x,704,800);
  const receiver=prop('receiver',L.receiver(),50,-322,830,{ownerId:'l'}),eye=(x,y)=>prop('eye',L.mark(),x,y,1),base=prop('deskset',L.deskPhone(),1010,556,815),pinned=prop('poster',L.poster(),355,286,5);
  const stopAt=at.stop+.7;
  const office=[put('m',290,704,1,{z:700}),put('k',425,706,1,{z:701}),put('l',860,696,1.02,{z:690}),put('g',1120,704,1.12,{z:680})];
  const rail=[put('g',250,706,1.12,{z:690}),put('m',400,706,1,{z:700}),put('k',545,708,1,{z:702}),put('l',690,704,1.02,{z:704})];
  const bag=L.hatted(),slatsIn=(id,label,end)=>{const {x,y,path}=run(at[label],end,640,560,150,150);return prop(id,L.slatsClose(),x,y,20,{path})};
  return [
    {id:'belt',name:'Baggage reclaim, three hours in',...day,backdrop:W.carousel(),placements:[put('m',470,704,1,{z:500}),put('k',745,706,1,{z:501})],props:[
      belt('slats',0,stopAt,70),...mouths(),prop('gnomeA',W.gnome(),1010,522,110,{scale:.82,end:12.4,path:[{at:12.4,x:142,y:522}]}),
      prop('gnomeB',W.gnome(),1140,522,110,{scale:.82,start:stopAt-7.6,path:[{at:stopAt,x:608,y:522}]}),
      ]},
    {id:'beltB',name:'Baggage reclaim, the reckoning',...day,backdrop:W.carousel(),placements:[put('m',450,832,1.42,{z:500}),put('k',830,836,1.42,{z:501})],props:[...mouths(),prop('gnomeB',W.gnome(),640,522,110,{scale:.95}),prop('phone',W.phone(),58,-232,760,{ownerId:'m',scale:.72,start:at.buzz-.1})]},
    {id:'beltIn',name:'Lap sixty',...day,backdrop:L.beltClose(),placements:[],props:[slatsIn('slats','gnome',at.gnomeEnd),prop('gnome',W.gnome(),900,536,30,{scale:2.5,path:[{at:at.gnomeEnd,x:900-150*(at.gnomeEnd-at.gnome),y:536}]})]},
    {id:'numberA',name:'Two',...day,backdrop:L.number(2),placements:[],props:[]},
    {id:'textIn',name:'Kind regards',...day,backdrop:L.message(),placements:[],props:[]},
    {id:'title',name:'Title card',...day,backdrop:W.title('Episode three: Lost Luggage'),placements:[],props:[]},
    {id:'help',name:'Customer Happiness',...day,backdrop:W.terminal(),placements:[put('m',405,704,1,{z:700}),put('k',550,706,1,{z:701}),put('a',900,692,1,{z:690})],props:[unit(930),sandwich]},
    {id:'helpM',name:'Two men with nothing to hide',...day,backdrop:W.terminal(),placements:[put('m',430,832,1.42,{z:700}),put('k',800,836,1.42,{z:701})],props:[sandwich,eye(1250,350)]},
    {id:'helpP',name:'A woman with a computer',...day,backdrop:W.terminal(),placements:[put('a',720,830,1.42,{z:690})],props:[prop('counter',L.closer(L.helpdesk()),760,704,800),eye(30,350)]},
    {id:'drawIn',name:'An official description',...day,backdrop:L.drawing(),placements:[],props:[]},
    {id:'asideA',name:'Philippa, on her break',...day,backdrop:W.cabin(),placements:[put('a',760,830,1.42)],props:[]},
    {id:'office',name:'The depot',...day,backdrop:W.office(),placements:office,props:[desk,base,pinned,prop('knit',L.knitting(84),0,-196,760,{ownerId:'g',scale:.9})]},
    {id:'boss',name:'Linda, reasonable',...day,backdrop:W.office(),placements:[put('l',640,832,1.42,{z:690})],props:[prop('desk',L.closer(W.desk()),640,704,800),eye(30,380)]},
    {id:'hang',name:'Linda, holding',...day,backdrop:W.office(),placements:[put('l',640,832,1.42,{z:690})],props:[prop('desk',L.closer(W.desk()),640,704,800),receiver]},
    {id:'later',name:'Two hours of scarf',...dusk,backdrop:W.office(),placements:office,props:[desk,base,pinned,receiver,scarf('m'),scarf('k'),prop('knit',L.knitting(196),0,-196,760,{ownerId:'g',scale:.9}),
      prop('scarfRun',L.longScarf([[0,0],[-80,146,24,150],[-540,132,-320,186],[-666,-26,-664,112]]),1118,540,840)]},
    {id:'line',name:'The other end',...day,backdrop:L.callDesk(),placements:[put('a',740,830,1.36,{z:500})],props:[prop('counter',L.callTop(),640,704,800),prop('headset',headset(),0,-352,820,{ownerId:'a',scale:.8})]},
    {id:'closeL',name:'Linda, moved',...dusk,backdrop:W.office(),placements:[put('l',640,1130,2.4,{z:700})],props:[]},
    {id:'march',name:'The Organisation arrives',...day,backdrop:W.terminal(),placements:[['l',640,.72,650,1.12,704],['g',740,.8,835,1.2,703],['m',545,.7,470,1.08,702],['k',455,.7,300,1.06,701]].map(([a,x,s,x2,s2,z])=>put(a,x,612,s,{z,path:[{at:at.marchEnd-.7,x:x2,y:704,scale:s2}]})),props:four},
    {id:'numberB',name:'Four',...day,backdrop:L.number(4),placements:[],props:[]},
    {id:'queue',name:'A very orderly queue',...day,backdrop:W.terminal(),placements:rail,props:[...four,sandwich,biscuit(696)]},
    {id:'duel',name:'Linda and Philippa',...day,backdrop:W.terminal(),placements:[...rail,put('a',985,692,1,{z:690})],props:[...four,unit(1000),sandwich,biscuit(696),prop('forms',L.forms(),76,-206,830,{ownerId:'l',end:at.both}),prop('formsB',L.forms(),900,502,830,{start:at.both,scale:.9})]},
    {id:'face',name:'Two professionals',...day,backdrop:W.terminal(),placements:[put('l',430,832,1.42,{z:704}),put('a',860,826,1.4,{z:690})],props:[scarf('l'),prop('counter',L.closer(L.helpdesk()),910,704,800),prop('forms',L.forms(),70,-214,830,{ownerId:'l',end:at.both}),prop('formsB',L.forms(),690,570,830,{start:at.both,scale:1.2})]},
    {id:'closeA',name:'Philippa, moved',...day,backdrop:W.terminal(),placements:[put('a',640,1130,2.4,{z:700})],props:[]},
    {id:'slips',name:'Everything Kyle has ever bought',...day,backdrop:L.receipts(),placements:[],props:[]},
    {id:'closeT',name:'Linda, reconsidering',...day,backdrop:W.terminal(),placements:[put('l',640,1130,2.4,{z:700})],props:[scarf('l')]},
    {id:'voucherIn',name:'Compensation',...day,backdrop:L.voucher(),placements:[],props:[]},
    {id:'asideL',name:'Linda, off the record',...dusk,backdrop:W.office(),placements:[put('l',820,830,1.42)],props:[scarf('l')]},
    {id:'abroad',name:'Elsewhere',...day,backdrop:L.abroad(),placements:[],props:[belt('slats',at.abroad,at.paEnd,100),...mouths(176,236),ride('keith',bag,at.abroad+.5,110),...[-4.6,-2.6,-.6,1.4,3.4].map((s,i)=>ride('bag'+i,bag,at.pa+s,110+i))]},
    {id:'abroadIn',name:'Keith',...day,backdrop:L.beltClose(true),placements:[],props:[slatsIn('slats','keith',at.keithEnd),prop('keith',bag,980,540,30,{scale:2.4,path:[{at:at.keithEnd,x:980-150*(at.keithEnd-at.keith),y:540}]})]},
    {id:'abroadEnd',name:'Keith, Keith, Keith and Keith',...day,backdrop:L.beltClose(true),placements:[],props:[slatsIn('slats','train',at.trainEnd),prop('train',L.train([[bag,-880],[bag,-500],[bag,-120],[bag,260],[L.gnomeOnHoliday(),620]],2.4),1256,540,30,{path:[{at:at.train+1232/150,x:24,y:540}]})]},
    {id:'black',name:'Cut to black',...day,backdrop:black(),placements:[],props:[]}
  ];
};
const eat={handTarget:grip('sandwich','right',[0,40])},hush={handTarget:grip('receiver','right',[-2,76])};
const looks={belt:{m:{gaze:'k'},k:{gaze:'m'}},beltB:{m:{gaze:'k'},k:{gaze:'m'}},help:{m:{gaze:'a'},k:{gaze:'a',...eat},a:{gaze:'m'}},helpM:{m:{gaze:'eye'},k:{gaze:'eye',...eat}},helpP:{a:{gaze:'eye'}},asideA:{a:{gaze:'camera'}},
  office:{m:{gaze:'l',emotion:'nervous'},k:{gaze:'l'},l:{gaze:'m'},g:{gaze:'l'}},boss:{l:{gaze:'eye',emotion:'deadpan'}},hang:{l:{gaze:'camera',emotion:'deadpan',...hush}},
  later:{m:{gaze:'l',emotion:'exhausted'},k:{gaze:'l',emotion:'exhausted'},l:{gaze:'camera',emotion:'deadpan',...hush},g:{gaze:'l'}},
  line:{a:{gaze:'camera'}},closeL:{l:{gaze:'camera',emotion:'shy'}},march:Object.fromEntries(['l','g','m','k'].map(a=>[a,{gaze:'camera',emotion:a==='k'?'warm':'deadpan'}])),
  queue:{l:{gaze:'camera',emotion:'neutral'},g:{gaze:'camera'},m:{gaze:'l',emotion:'impatient'},k:{gaze:'biscuit',emotion:'warm',...eat}},
  duel:{l:{gaze:'a',emotion:'deadpan'},a:{gaze:'l'},g:{gaze:'a'},m:{gaze:'a'},k:{gaze:'a',emotion:'neutral',...eat}},
  face:{l:{gaze:'a',emotion:'deadpan'},a:{gaze:'l'}},closeA:{a:{gaze:'camera',emotion:'shy'}},closeT:{l:{gaze:'camera',emotion:'shy'}},asideL:{l:{gaze:'camera',emotion:'deadpan'}}};
const stance={office:{g:'carry'},boss:{l:'arms-folded'},later:{g:'carry'}};

const sound=(at,{q,bed})=>{
  const music=(id,a,b,gain,o={})=>bed(id,a,b,gain,'music',{fadeIn:.15,fadeOut:.12,...o}),hit=(id,t,gain,duration,o={})=>q(id,t,{gain,duration,...o}),sting=(id,t,gain,duration,o={})=>q(id,t,{kind:'music',gain,duration,...o});
  const stopAt=at.stop+.7;
  // Reclaim: the belt hums until it does not.
  bed('amb_studio_room',0,at.title,.95);bed('dishwasher_hum',0,stopAt,.7,'ambience',{fadeOut:.08});music('music_mystery_pizzicato',.3,at.gnome,.9);music('music_mystery_pizzicato',at.gnomeEnd,stopAt-.1,.8);
  bed('dishwasher_hum',at.gnome,at.gnomeEnd,.4,'ambience',{fadeIn:.05,fadeOut:.05});hit('impact_metal_clang',stopAt-.05,.35,1.5,{fadeOut:.4});hit('hull_groan',stopAt+.1,.25,1.6,{fadeOut:.4});
  music('music_suspense_pulse',at.one,at.numberA,.65);hit('gameshow_wrong',at.numberA+.25,.35,.9);hit('phone_mobile_buzz',at.buzz-.25,.6,1.79);
  for(const s of [.25,1.1,1.95])hit('commercial_pop',at.text+s,.5,.35);music('music_suspense_pulse',at.text,at.textEnd,.7);sting('music_jazz_sting',at.title-.02,.75,2.6);
  // Customer Happiness.
  bed('amb_banquet_hall',at.title,at.asideA,.6);bed('amb_office',at.help,at.asideA,.5);hit('microwave_ding',at.help+.05,.4,1.8);music('music_mystery_pizzicato',at.help+2.2,at.lean,.55);
  for(const [t,d] of [[at.nameEnd+1.2,1],[at.several-.35,.7],[at.mother+.2,1.4]])hit('keyboard_typing',t,.5,d,{fadeOut:.15});hit('paper_rustle',at.drawing,.5,1.4);sting('music_comedy_punctuation',at.drawing+.3,.6,1.2);
  music('music_suspense_pulse',at.lean,at.same,.8);bed('amb_studio_room',at.asideA,at.office,1);
  // The depot, and the hold music.
  bed('amb_office',at.office,at.march,.85);music('music_suspense_pulse',at.office,at.glare,.6);music('music_suspense_pulse',at.feared,at.hold-.2,.7);hit('drawer_open',at.hold-2.6,.35,.7);hit('phone_dial_tone',at.hold-.35,.3,.7,{fadeOut:.1});hit('keyboard_typing',at.hold-.9,.35,.5);
  music('hold_music',at.hold+1.6,at.agent+.25,.75,{fadeOut:.04});hit('phone_hangup',at.agent+.25,.3,.6);sting('music_comedy_punctuation',at.yesEnd+.5,.4,1.2);
  bed('amb_newsroom',at.line,at.lineEnd,.4);music('music_mystery_pizzicato',at.line+.2,at.mrs,.6);hit('keyboard_typing',at.mrs-3,.35,.8,{fadeOut:.1});hit('hull_groan',at.mrs+.3,.25,1.6,{fadeOut:.4});
  music('music_suspense_pulse',at.threat,at.noticed,.75);sting('music_suspense_stab',at.poster,.55,2.3);music('music_mystery_pizzicato',at.form,at.trip,.55);sting('music_romantic_swell',at.trip,.8,4.8,{fadeOut:.3});
  // Four people in scarves.
  music('music_rock_1994_theme',at.march,at.numberB+.05,.95,{fadeOut:.03});bed('amb_banquet_hall',at.march,at.asideL,.6);bed('amb_office',at.numberB,at.asideL,.5);for(let i=0;i<8;i++)hit('footstep_tile',at.march+.3+i*.5,.35,.42,{pan:(i%3-1)*.3});
  hit('paper_tear',at.numberB+.05,.5,.7);hit('microwave_ding',at.numberB+.55,.35,1.4);music('hold_music',at.queue-.6,at.dingEnd-.6,.5);hit('gameshow_correct',at.dingEnd-.7,.4,1.4);
  music('music_suspense_pulse',at.duel,at.both,.85);hit('paper_rustle',at.faceEnd+.2,.5,1.2);sting('music_romantic_swell',at.both,.8,4.6,{fadeOut:.8});hit('hull_groan',at.notag+.2,.3,1.8,{fadeOut:.5});
  hit('fabric_rustle',at.keep+.4,.45,.9);hit('fabric_rustle',at.keep+1.4,.4,.9);for(let i=0;i<4;i++)hit('paper_rustle',at.slips+i*.35,.4,.8,{fadeOut:.2});hit('commercial_sparkle',at.slips+1.9,.5,1);music('music_warm_pad',at.slips+1.5,at.found,1);
  hit('keyboard_typing',at.found-.5,.4,.8,{fadeOut:.1});hit('gameshow_correct',at.found+.3,.4,1.4);music('music_mystery_pizzicato',at.found+1.4,at.voucher,.65);sting('music_fanfare_short',at.voucher+.05,.6,2.2);
  music('music_warm_pad',at.job,at.credit,.6);music('music_warm_pad',at.credit,at.dont,1.05,{fadeOut:.05});bed('amb_studio_room',at.asideL,at.abroad,1);
  // Elsewhere has the same hold music.
  bed('water_slosh',at.abroad,at.black,.75,'ambience',{fadeOut:.05});bed('wind_breeze',at.abroad,at.black,.4,'ambience',{fadeOut:.05});bed('dishwasher_hum',at.abroad,at.black,.35,'ambience',{fadeOut:.05});music('hold_music',at.abroad+.2,at.pa-.4,.7);
  hit('gameshow_correct',at.pa-.35,.4,1.4);music('hold_music',at.pa+4.2,at.black,.8,{fadeOut:.04});hit('commercial_sparkle',at.trainEnd-2.2,.5,1);hit('impact_metal_clang',at.black-.05,.3,1.2,{fadeOut:.5});
};
const make=()=>show.build({number:3,name:'Lost Luggage',brief:'The most feared organisation in four counties telephones an airline.',acts,scenes,looks,stance,sound,
  overlays:at=>[
    {type:'lower-third',start:at.open+.2,duration:2.4,title:'Baggage Reclaim 4',detail:'Time since last bag: three hours'},
    {type:'lower-third',start:at.asideA+.4,duration:3.4,title:'Customer Happiness Desk',detail:'Fourteen years. No raised voices.'},
    {type:'lower-third',start:at.later+.3,duration:3,title:'On hold: 2 hours 14 minutes',detail:'Scarf: also 2 hours 14 minutes'},
    {type:'lower-third',start:at.asideL+.4,duration:3.6,title:'Regional Manager',detail:'Feared in four counties and a retail park'}
  ]});
export default make;
