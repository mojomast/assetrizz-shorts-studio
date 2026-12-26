// SECOND FIDDLE, episode one: "The Deep End". A trained violinist wants the first chair
// from a man who plays it dreadfully, and finds out what the dreadful playing is for.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,shake,dusk,night,day,grip} from '../kit.mjs';

const CU=cam(640,330,1.25,640,326,1.36),CU2=cam(640,328,1.32,640,324,1.42);
const full=cam(640,366,1,640,370,1.05),one=(x,z=1.75)=>cam(x,384,z),push=(x,z=1.55,z2=1.75)=>cam(x,384,z,x,382,z2);

const cold=[
  ['ext',null,3.4,'',cam(640,360,1,640,330,1.2),{label:'ext'}],
  ['arrive','h',3,"You're the violin? Careful. It's deep this end.",cam(720,384,1.4),{label:'hello'}],
  ['arrive','t',2.6,'You rehearse in a swimming pool?',one(620)],
  ['arrive','h',3.2,"No water since spring. Lovely acoustics. Don't dive.",one(880,1.65),{perf:{h:'present'}}],
  ['arrive','o',2.4,'Play me something, young man.',one(310),{perf:{o:'present'}}],
  ['audition',null,5.5,'',cam(700,380,1.2,720,384,1.6),{label:'audition'}],
  ['audition','t',2.6,'That was eight years of lessons.',one(720,1.6)],
  ['arrive','o',2.4,'Lovely. Second violin.',push(300,1.6,1.75),{label:'verdict',dir:{o:{gaze:'t'}}}],
  ['arrive','t',1.8,'...Second?',one(620),{dir:{t:{emotion:'nervous'}}}],
  ['chair','o',2.2,'First violin is taken.',one(300,1.65)],
  ['chair','p',3.2,'Twenty years in that chair. I have worn a groove.',one(900,1.65),{label:'pascal'}],
  ['screech',null,3.4,'',shake(820,384,1.35,6),{label:'screech'}],
  ['chair','t',2,"He's very... loud.",one(560),{dir:{t:{emotion:'suspicious'}}}],
  ['tutti','h',2.8,'Everyone. A letter from the council.',one(970,1.6),{label:'council',perf:{h:'present'}}],
  ['letter',null,5,'',cam(640,360,1,640,350,1.12),{label:'letter'}],
  ['tutti','h',2.8,'Or they turn the water back on.',one(970,1.7),{label:'stakes'}],
  ['tutti','k',2.6,'Our record is thirty-one.',one(1110,1.7)],
  ['tutti','o',2.8,"Then we had better be very good.",one(215,1.7),{label:'good'}],
  ['title',null,4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['desk','t',3,"My conservatory application needs a first chair.",one(420,1.65),{label:'apply'}],
  ['desk','t',2.2,'It closes Friday week.',one(420)],
  ['desk','h',3,"So you're after Pascal's seat.",one(790,1.7)],
  ['desk','t',3,'I want a seat that matches my bowing.',one(420,1.65)],
  ['desk','k',2.6,"You don't ask for the chair. You earn it.",one(1120,1.65)],
  ['desk','t',1.4,'How?',one(420)],
  ['desk','k',2.8,"Nobody knows. Nobody's tried.",push(1120,1.65,1.75)],
  ['play','o',3.6,'Bar one. Softly. As if you are not sure.',one(215,1.6),{label:'bar',perf:{o:'present'}}],
  ['play',null,3.6,'',cam(490,384,1.45,480,384,1.55),{label:'saw'}],
  ['play','t',1.8,'She said softly.',one(590)],
  ['play','p',2.6,'She did! Marvellous, is it not?',one(400)],
  ['play','o',2.4,'Wonderful, Pascal.',one(215,1.75),{label:'wonderful'}],
  ['play','t',1.8,'Wonderful?',one(590),{dir:{t:{gaze:'m'}}}],
  ['play','m',2,'Play your part.',one(780),{dir:{m:{gaze:'t'}}}],
  ['play','t',2.6,'My part is two notes.',one(590),{dir:{t:{gaze:'m'}}}],
  ['play','m',2.4,'Then make them good ones.',one(780),{dir:{m:{gaze:'t'}}}],
  ['kenji','k',3.4,'Second violin is the hardest job in the building.',cam(640,360,1,640,362,1.08),{label:'cut'}],
  ['kenji','k',3,'You play the part nobody hums.',cam(640,362,1.12)],
  ['kenji','k',3,'I play timpani. People notice. It is very restful.',cam(640,362,1.14)],
  ['kenji',null,1.8,'',cam(640,362,1.16)],
  ['show',null,4,'',cam(560,384,1.2,590,384,1.45),{label:'showoff'}],
  ['show','o',2.8,'Tesfa. Why are you playing the tune?',one(215,1.65),{label:'tune'}],
  ['show','t',2.2,'Somebody should.',one(590),{dir:{t:{emotion:'confident'}}}],
  ['show',null,2.4,'',full,{label:'ouch',dir:{t:{gaze:'p',emotion:'nervous'},p:{gaze:'none',emotion:'shy'},m:{gaze:'t',emotion:'angry'}}}],
  ['show','p',2.8,'No, no. He is right. It is a good tune.',one(400,1.7)]
];
const act2=[
  ['bench','m',3,'Your bridge is leaning. Hold still.',cam(640,384,1.4),{label:'bench'}],
  ['bench','t',3,'Can she really not hear him?',one(820,1.65)],
  ['bench',null,2.4,'',cam(640,384,1.4,640,384,1.5),{label:'weigh',dir:{m:{gaze:'t',emotion:'suspicious'}}}],
  ['bench','m',3.4,'Try something. Play one wrong note. A big one.',one(470,1.7)],
  ['wrong',null,3.2,'',cam(590,384,1.75),{label:'wrong'}],
  ['wrong','o',2.8,'Gorgeous, Tesfa.',push(215,1.55,1.75),{label:'gorgeous'}],
  ['wrong',null,3.2,'',full,{label:'away',dir:{p:{gaze:'none',emotion:'shy'},m:{gaze:'none'},h:{gaze:'none',emotion:'nervous'},k:{gaze:'none'},t:{gaze:'m',emotion:'nervous'}}}],
  ['huddle','t',3,'That was a whole step out. She smiled.',one(640,1.65),{label:'huddle'}],
  ['huddle','m',3.4,'She lost the top of her hearing two winters ago.',one(380,1.65),{dir:{m:{emotion:'shy'}}}],
  ['huddle','k',3,'High notes go first. Violins are all high notes.',one(900,1.65)],
  ['huddle','t',2.4,'Then how is she conducting?',one(640)],
  ['huddle','m',3,"Don't listen to his sound. Watch his arm.",one(380,1.7),{label:'watch',perf:{m:'point'}}],
  ['arm',null,6,'',cam(400,384,1.35,330,384,1.45),{label:'arm'}],
  ['arm',null,4,'',cam(215,384,1.75),{label:'sees',dir:{o:{gaze:'p'}}}],
  ['closeT','t',3,"...He isn't playing badly.",CU,{label:'realise'}],
  ['huddle','m',2,'Oh, he is.',one(380)],
  ['huddle','m',2.8,"He's playing badly where she can see it.",push(380,1.6,1.75),{label:'visibly'}],
  ['talk','p',3.6,'When my bow is big, she finds the beat.',one(390,1.65),{label:'talk',perf:{p:'present'}}],
  ['talk','p',3.4,"When it's pretty, she is alone up there.",push(390,1.65,1.75)],
  ['talk','t',2,'Does she know you all know?',one(890,1.7)],
  ['talk','p',3.6,"We've been married thirty-one years. We don't discuss it.",one(390,1.7),{label:'married'}],
  ['talk',null,2,'',cam(640,384,1.35)],
  ['talk','t',2.2,'And the chair?',one(890,1.7)],
  ['talk','p',3.6,"Yours, when you can play that badly on purpose.",one(390,1.7)],
  ['talk','t',3,"I've spent eight years learning not to.",one(890,1.7)],
  ['talk','p',2.4,'Then you have a week.',one(390,1.75)]
];
const act3=[
  ['gigTalk',null,3.4,'',cam(640,360,1.08,640,366,1),{label:'gig'}],
  ['gigTalk','h',3.2,'Tickets sold: one hundred and ninety-one.',one(850,1.65),{label:'tickets'}],
  ['gigTalk','k',2.8,'Counting the two I sold to myself.',one(1070,1.65)],
  ['gigTalk','h',3,'Also, your conservatory sent somebody.',one(850,1.7),{dir:{h:{gaze:'t'}}}],
  ['gigTalk','t',1.8,'Tonight?',one(490,1.75),{dir:{t:{emotion:'nervous'}}}],
  ['wrist','p',3,"A small matter. The cubicle door and my hand.",one(390,1.65),{label:'wrist'}],
  ['wrist','t',1.8,"You can't bow.",one(890,1.7)],
  ['wrist','p',2.8,'Your chair, young man.',push(390,1.6,1.75),{perf:{p:'present'}}],
  ['nightT',null,2.6,'',CU,{label:'gulp',dir:{t:{emotion:'nervous'}}}],
  ['gigSmall','o',2.6,"Why isn't Pascal playing?",one(215,1.7),{label:'where'}],
  ['gigSmall','t',2.8,'His hand. I have the chair.',one(400,1.7)],
  ['gigSmall','o',2,'Good. Show me.',one(215,1.75),{perf:{o:'present'}}],
  ['gigSmall',null,6,'',cam(400,384,1.6,400,382,1.75),{label:'small'}],
  ['gigSmall',null,3.4,'',cam(215,384,1.75),{label:'lost',dir:{o:{gaze:'none',emotion:'nervous'}}}],
  ['gigStop','o',3,'...Where are we?',push(215,1.6,1.75),{label:'stop',dir:{o:{emotion:'nervous'}}}],
  ['gigStop',null,3,'',full,{label:'silence'}],
  ['nightO',null,2.8,'',CU2,{label:'fear'}],
  ['nightT','t',2.6,'From bar forty. Watch me.',CU,{label:'forty',dir:{t:{emotion:'confident'}}}],
  ['gigBig',null,5,'',shake(400,384,1.55,4),{label:'big'}],
  ['gigBig','o',2.4,'There you are.',push(215,1.55,1.75),{label:'there',dir:{o:{gaze:'t',emotion:'warm'}}}],
  ['gigBig',null,6,'',cam(560,378,1.35,640,366,1),{label:'all'}],
  ['applause',null,4,'',full,{label:'applause'}],
  ['applause','h',3.6,"They're coming in off the street. They heard him.",one(960,1.65),{label:'street'}],
  ['applause','k',3,'Two hundred and four.',one(1110,1.75),{perf:{k:'celebrate'}}],
  ['review',null,5,'',cam(640,360,1,640,350,1.12),{label:'review'}]
];
const tag=[
  ['after',null,2.6,'',cam(640,366,1.1,640,376,1.35),{label:'after'}],
  ['after','o',2.6,'You played dreadfully.',one(390,1.7),{label:'dreadful'}],
  ['after','t',2,'You heard that?',one(890,1.75)],
  ['after','o',2,'I saw it.',one(390,1.75)],
  ['after','o',3,"Don't tell them I know. They're so pleased.",push(390,1.6,1.75),{label:'secret'}],
  ['after','o',2.8,"Monday. Come early. I'm writing something.",one(390,1.75)],
  ['score',null,5,'',cam(640,360,1,640,348,1.18),{label:'score'}],
  ['closeT',null,2.4,'',CU,{label:'last',dir:{t:{emotion:'shy'}}}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,55],[act1,69],[act2,81],[act3,71],[tag,24]];

// A bow drawn back and forth along its own length, between two episode times.
function sawing(x,y,from,to,reach,period){
  const n=Math.max(2,Math.ceil((to-from)/(period/2)));
  return Array.from({length:n+1},(_,i)=>{const d=i%2?reach:-reach;return {at:Math.round((from+(to-from)*i/n+(i?0:.001))*1000)/1000,x:Math.round(x+d*.9),y:Math.round(y-d*.42)}});
}
const BOW={x:-70,y:-268};
const fiddle=(who,from,to,{big=false}={})=>[
  prop('violin_'+who,W.violin(),22,-306,830,{ownerId:who}),
  prop('bow_'+who,W.bow(),BOW.x,BOW.y,840,{ownerId:who,path:sawing(BOW.x,BOW.y,from,to,big?40:9,big?.8:1.1)})
];
const held=who=>prop('held_'+who,W.violinDown(),84,-186,830,{ownerId:who});
const stick=(o={})=>prop('baton',W.baton(),86,-186,845,{ownerId:'o',...o});

function scenes(at){
  const O_=(x=215,o={})=>put('o',x,696,1.02,{z:500,...o});
  const place=(id,x,y=700,s=1.02,z=501)=>put(id,x,y,s,{z});
  const stand=(id,x,z=600)=>prop('stand_'+id,W.stand(),x,704,z,{scale:.92});
  const band=[O_(),place('p',400),place('t',590),place('m',780),place('h',970),place('k',1135)];
  const kit=[prop('podium',W.podium(),215,704,480),stand('p',455),stand('t',645),stand('m',835),prop('bass',W.bass(),1040,704,520,{scale:.95}),prop('drum',W.timpani(),1155,704,610,{scale:.85})];
  const pool=(id,name,art,placements,props=[],o={})=>({id,name,...dusk,backdrop:art,placements,props,...o});
  const insert=(id,name,art)=>({id,name,...dusk,backdrop:art,placements:[],props:[]});
  const player=(id,from,to,o)=>fiddle(id,from,to,o);
  return [
    {id:'ext',name:'Tarn Street Baths',...dusk,backdrop:W.outside(),placements:[],props:[]},
    pool('arrive','The deep end',W.pool(),[O_(300),place('t',620),place('h',890)],[prop('podium',W.podium(),300,704,480),stick(),held('t')]),
    pool('audition','The audition',W.pool(),[O_(300),place('t',720)],[prop('podium',W.podium(),300,704,480),stick(),...player('t',at.audition,at.verdict)]),
    pool('chair','The first chair',W.pool(),[O_(300),place('t',560),place('p',900)],[prop('podium',W.podium(),300,704,480),stick(),held('t'),held('p')]),
    pool('screech','Twenty years of this',W.pool(),[place('t',620),place('p',900)],[...player('p',at.screech,at.screechEnd,{big:true}),held('t'),
      ...[0,1,2,3].map(i=>prop('n'+i,W.note(i%2?'#e8b64a':'#ff7a59'),960+i*44,300-i%2*60,700,{start:at.screech+i*.3,path:[{at:at.screech+i*.3+1.6,x:1010+i*50,y:190-i%2*40}]}))]),
    pool('tutti','The whole orchestra',W.pool(),band,[...kit,stick(),held('p'),held('t'),prop('letterH',W.letter(),-84,-190,840,{ownerId:'h'})]),
    insert('letter','The letter',W.card([['CITY OF MARLEND  -  PARKS AND BATHS',28,'#2f6f76'],['Tarn Street Baths will be REFILLED',40],['on the 31st of this month,',40],['unless the public is shown to want it:',34],['200 TICKETS.',60,'#b0362a']])),
    insert('title','Title card',W.title()),
    pool('desk','Tea at the deep end',W.pool(),[place('t',420),place('h',790),place('k',1130)],[held('t')]),
    pool('play','Bar one',W.pool(),band,[...kit,stick(),...player('p',at.saw,at.cut,{big:true}),...player('t',at.saw,at.cut)]),
    {id:'kenji',name:'Kenji, to camera',...day,backdrop:W.workshop(),placements:[put('k',640,860,1.5,{z:500})],props:[]},
    pool('show','Showing off',W.pool(),band,[...kit,stick(),...player('t',at.showoff,at.tune,{big:true}),held('p')]),
    pool('bench','The workshop',W.workshop(),[place('m',470),place('t',820)],[prop('bench',W.bench(),460,704,800),prop('violinM',W.violin(),60,-200,830,{ownerId:'m'})]),
    pool('wrong','One wrong note',W.pool(),band,[...kit,stick(),...player('p',at.wrong,at.huddle,{big:true}),...player('t',at.wrong,at.gorgeous),
      prop('sour',W.note('#9fbf3a'),660,290,700,{start:at.wrong+.5,end:at.gorgeous,path:[{at:at.gorgeous,x:700,y:200}]})]),
    pool('huddle','In the cubicles',W.workshop(),[place('m',380),place('t',640),place('k',900)],[held('t')]),
    pool('arm','Watch his arm',W.pool(),band,[...kit,stick(),...player('p',at.arm,at.realise,{big:true})]),
    ...[['closeT','t']].map(([id,a])=>pool(id,'Close',W.pool({empty:true}),[put(a,640,1130,2.4,{z:500})])),
    ...[['nightT','t'],['nightO','o']].map(([id,a])=>({id,name:'Close, concert',...night,backdrop:W.pool({concert:true}),placements:[put(a,640,1130,2.4,{z:500})],props:[]})),
    pool('talk','Pascal explains',W.pool(),[place('p',390),place('t',890)],[held('p'),held('t')]),
    {id:'gigTalk',name:'Concert night',...night,backdrop:W.pool({concert:true,crowd:30}),placements:[place('t',490),place('h',850),place('k',1070)],props:[held('t')]},
    {id:'wrist',name:'The hand',...night,backdrop:W.pool({concert:true,crowd:30}),placements:[place('p',390),place('t',890)],props:[held('t'),prop('bandage',W.bandage(),84,-186,840,{ownerId:'p'})]},
    {id:'gigSmall',name:'Playing beautifully',...night,backdrop:W.pool({concert:true,crowd:30}),placements:band,props:[...kit,stick(),...player('t',at.small,at.stop),prop('bandage',W.bandage(),84,-186,840,{ownerId:'p'})]},
    {id:'gigStop',name:'Lost',...night,backdrop:W.pool({concert:true,crowd:30}),placements:band,props:[...kit,stick(),held('t'),prop('bandage',W.bandage(),84,-186,840,{ownerId:'p'})]},
    {id:'gigBig',name:'Playing for her',...night,backdrop:W.pool({concert:true,crowd:34}),placements:band,props:[...kit,stick(),...player('t',at.big,at.applause,{big:true}),prop('bandage',W.bandage(),84,-186,840,{ownerId:'p'}),
      ...[0,1,2,3,4,5].map(i=>prop('g'+i,W.note(['#ffe39a','#ff7a59','#8fd3cc'][i%3]),330+i*130,300,700,{start:at.there+i*.35,path:[{at:at.there+i*.35+3,x:370+i*130,y:160+i%2*40}]}))]},
    {id:'applause',name:'Applause',...night,backdrop:W.pool({concert:true,crowd:34}),placements:band,props:[...kit,stick(),held('t'),prop('bandage',W.bandage(),84,-186,840,{ownerId:'p'})]},
    insert('review','A note from the conservatory',W.card([['CONSERVATORY OF MARLEND  -  VISITOR CARD',26,'#2f6f76'],['Applicant: T.  First chair.',36],['Intonation: alarming.',44,'#b0362a'],['Leadership: never seen better.',44],['Please apply.',44]])),
    {id:'after',name:'After everyone has gone',...night,backdrop:W.pool({concert:true}),placements:[place('o',390,696),place('t',890)],props:[stick(),held('t')]},
    insert('score','The manuscript',W.card([['SYMPHONY No. 1',50,'#2f6f76'],['for orchestra and second violin',32],[' ',60],[' ',60],['(finish while I can still hear it)',30,'#b0362a']],{staff:true})),
    {id:'black',name:'Cut to black',...night,backdrop:black(),placements:[],props:[]}
  ];
}

const bowHand=who=>({handTarget:grip('bow_'+who,'left',[0,28])});
const hold=who=>({handTarget:grip('held_'+who,'right',[0,28])});
const lead={handTarget:grip('baton','right',[0,28])};
const bandLook=(o={})=>({o:{gaze:'t',...lead},p:{gaze:'o'},t:{gaze:'o'},m:{gaze:'o'},h:{gaze:'o'},k:{gaze:'o'},...o});
const looks={
  arrive:{o:{gaze:'t',...lead},t:{gaze:'h',emotion:'nervous',...hold('t')},h:{gaze:'t'}},
  audition:{o:{gaze:'t',...lead},t:{gaze:'o',...bowHand('t')}},
  chair:{o:{gaze:'t',...lead},t:{gaze:'o',...hold('t')},p:{gaze:'t',emotion:'warm',...hold('p')}},
  screech:{p:{gaze:'t',emotion:'triumphant',...bowHand('p')},t:{gaze:'p',emotion:'nervous',...hold('t')}},
  tutti:bandLook({o:{gaze:'h',...lead},p:{gaze:'h',...hold('p')},t:{gaze:'h',...hold('t')},m:{gaze:'h'},h:{gaze:'t',emotion:'nervous',handTarget:grip('letterH','left',[0,28])},k:{gaze:'h'}}),
  desk:{t:{gaze:'h',emotion:'confident',...hold('t')},h:{gaze:'t'},k:{gaze:'t',emotion:'deadpan'}},
  play:bandLook({p:{gaze:'o',emotion:'triumphant',...bowHand('p')},t:{gaze:'p',emotion:'suspicious',...bowHand('t')}}),
  kenji:{k:{gaze:'camera'}},
  show:bandLook({p:{gaze:'t',...hold('p')},t:{gaze:'o',emotion:'triumphant',...bowHand('t')},m:{gaze:'t',emotion:'suspicious'}}),
  bench:{m:{gaze:'t',handTarget:grip('violinM','right',[0,28])},t:{gaze:'m'}},
  wrong:bandLook({p:{gaze:'o',...bowHand('p')},t:{gaze:'o',emotion:'suspicious',...bowHand('t')}}),
  huddle:{m:{gaze:'t'},t:{gaze:'m',emotion:'nervous',...hold('t')},k:{gaze:'t'}},
  arm:bandLook({o:{gaze:'p',...lead},p:{gaze:'o',emotion:'triumphant',...bowHand('p')},t:{gaze:'p',emotion:'neutral'}}),
  closeT:{t:{gaze:'camera',emotion:'neutral'}},
  nightT:{t:{gaze:'camera',emotion:'neutral'}},nightO:{o:{gaze:'none',emotion:'nervous'}},
  talk:{p:{gaze:'t',emotion:'warm',...hold('p')},t:{gaze:'p',emotion:'shy',...hold('t')}},
  gigTalk:{t:{gaze:'h',...hold('t')},h:{gaze:'t'},k:{gaze:'h'}},
  wrist:{p:{gaze:'t',emotion:'warm'},t:{gaze:'p',emotion:'nervous',...hold('t')}},
  gigSmall:bandLook({o:{gaze:'t',...lead},t:{gaze:'o',emotion:'shy',...bowHand('t')},p:{gaze:'t',emotion:'nervous'}}),
  gigStop:bandLook({o:{gaze:'none',...lead},p:{gaze:'t',emotion:'nervous'},t:{gaze:'o',emotion:'nervous',...hold('t')},m:{gaze:'t'},h:{gaze:'o',emotion:'nervous'},k:{gaze:'o'}}),
  gigBig:bandLook({o:{gaze:'t',emotion:'warm',...lead},p:{gaze:'t',emotion:'triumphant'},t:{gaze:'o',emotion:'triumphant',...bowHand('t')}}),
  applause:bandLook({o:{gaze:'t',emotion:'warm',...lead},p:{gaze:'t',emotion:'warm'},t:{gaze:'o',emotion:'exhausted',...hold('t')},m:{gaze:'t',emotion:'warm'},h:{gaze:'k',emotion:'excited'},k:{gaze:'h'}}),
  after:{o:{gaze:'t',emotion:'warm',...lead},t:{gaze:'o',emotion:'shy',...hold('t')}}
};
// The free hand on the neck of the violin while the other one bows.
const neck={id:'neck',name:'Holding a violin neck',duration:4,loop:true,keys:[0,.5,1].map(at=>({at,left_wrist:[0,0],right_wrist:[-4,-232],head_angle:at===.5?5:3}))};
const stance={audition:{t:'neck'},screech:{p:'neck'},play:{p:'neck',t:'neck'},show:{t:'neck'},wrong:{p:'neck',t:'neck'},arm:{p:'neck'},gigSmall:{t:'neck'},gigBig:{t:'neck'}};

const make=()=>show.build({
  number:1,name:'The Deep End',brief:'A new second violin wants the first chair, and learns what its owner has been doing with it.',acts,scenes,looks,stance,extraMotions:[neck],
  overlays:at=>[
    {type:'lower-third',start:at.ext+.3,duration:2.8,title:'Marlend, Lower Town',detail:'Rehearsal night'},
    {type:'lower-third',start:at.cut+.3,duration:3,title:'Timpani and tickets',detail:'Concerts missed: one (a wedding)'},
    {type:'lower-third',start:at.gig+.3,duration:2.8,title:'Friday week',detail:'Seats needed: 200'},
    {type:'lower-third',start:at.after+.2,duration:2.2,title:'Later',detail:'Water: still off'}
  ],
  sound(at,{q,bed}){
    bed('amb_outdoor_street',0,at.hello,.6);bed('music_warm_pad',0,at.audition,.65,'music',{fadeOut:.3});
    bed('amb_banquet_hall',at.hello,at.title,.45);
    q('music_romantic_swell',at.audition+.1,{kind:'music',gain:.8,duration:5});
    bed('music_mystery_pizzicato',at.verdict,at.screech,.7,'music',{fadeOut:.1});
    q('goose_honk',at.screech+.2,{gain:.35});q('goose_honk',at.screech+1.5,{gain:.3});
    bed('music_mystery_pizzicato',at.screechEnd,at.council,.5,'music',{fadeOut:.2});
    q('paper_rustle',at.council+.4,{gain:.4});bed('music_suspense_pulse',at.letter,at.good,.5,'music',{fadeOut:.2});
    q('music_fanfare_short',at.title+.2,{kind:'music',gain:.6});
    bed('amb_banquet_hall',at.title,at.bench,.45);bed('music_mystery_pizzicato',at.title+2.6,at.bar,.6,'music',{fadeOut:.2});
    bed('music_warm_pad',at.saw,at.wonderful,.8,'music',{fadeOut:.2});q('goose_honk',at.saw+.8,{gain:.25});
    bed('music_mystery_pizzicato',at.wonderful+1,at.showoff,.6,'music',{fadeOut:.2});
    q('music_fanfare_short',at.showoff+.2,{kind:'music',gain:.7});bed('music_romantic_swell',at.showoff+2,at.tune,.6,'music',{fadeOut:.1});
    bed('music_warm_pad',at.ouch+1,at.bench,.55,'music',{fadeOut:.3});
    bed('amb_studio_room',at.bench,at.gig,.75);bed('music_mystery_pizzicato',at.bench,at.wrong,.55,'music',{fadeOut:.1});
    q('goose_honk',at.wrong+.5,{gain:.4});q('crowd_groan',at.wrong+1.1,{gain:.2});
    bed('music_suspense_pulse',at.away,at.arm,.45,'music',{fadeOut:.2});
    bed('music_warm_pad',at.arm,at.talk,.85,'music',{fadeOut:.3});q('whoosh_slow',at.arm+.6,{gain:.3});q('whoosh_slow',at.arm+3,{gain:.3});
    bed('music_warm_pad',at.talk,at.gig,.6,'music',{fadeOut:.3});
    bed('amb_banquet_hall',at.gig,at.after,.6);bed('music_mystery_pizzicato',at.gig,at.gulp,.5,'music',{fadeOut:.1});
    q('door_slam',at.wrist,{gain:.3});
    q('music_romantic_swell',at.small+.1,{kind:'music',gain:.55,duration:5});bed('music_suspense_pulse',at.lost,at.stop,.4,'music',{fadeOut:.1});
    q('crowd_gasp',at.silence+.3,{gain:.3});
    q('riser_short',at.big-.2,{gain:.35});bed('music_news_bed',at.big,at.all,.55,'music',{fadeOut:.2});q('music_romantic_swell',at.there,{kind:'music',gain:.9,duration:5});
    bed('music_warm_pad',at.all,at.applause,.9,'music',{fadeOut:.4});
    q('crowd_applause_large',at.applause,{gain:.45});q('crowd_cheer',at.applause+1.2,{gain:.3});bed('music_warm_pad',at.street,at.after,.6,'music',{fadeOut:.3});
    q('paper_rustle',at.review,{gain:.4});
    bed('amb_studio_room',at.after,at.black+1,.65);bed('music_warm_pad',at.after,at.score,.55,'music',{fadeOut:.3});
    q('music_romantic_swell',at.score+.2,{kind:'music',gain:.75,duration:6});bed('music_warm_pad',at.last,at.blackEnd,.6,'music',{fadeOut:1.2});
  }
});
export default make;
