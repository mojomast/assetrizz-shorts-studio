// SUB-STANDARD, episode three: "Terms and Conditions". The free trial is over, the
// geese have adopted the submarine, and half a wish turns out to be plenty.
import * as A from './substandard-art.mjs';
import * as B from './substandard-art2.mjs';
import * as X from './substandard-art3.mjs';
import {assemble,cam,mixer,pinPaths,prop,put,shake,timing} from './substandard-kit.mjs';
import {apron,back,bag,blips,can,day,dry,dusk,flock,formation,gaze,officeActors,officeProps,ring,sonarActors,table,towel,water,wedge,whistle} from './substandard-common.mjs';

const M=cam(500,385,1.8),K=cam(660,385,1.8),TT=cam(890,410,1.75,890,406,1.85),MK=cam(560,390,1.5);
const cold=[
  ['office','m',2.2,'Okay. So. We read the contract.',cam(700,400,1.12,690,398,1.2),{label:'open'}],
  ['office','k',2,'We read SOME of the contract.',K],
  ['office','t',4.4,"You have read the word 'Contract'. There are four hundred metres remaining.",TT,{label:'scroll'}],
  ['termsIn',null,4,'',cam(640,360,1,640,380,1.1),{label:'terms'}],
  ['office','m',2.6,'One wish a month. With ADS.',M,{perf:{m:'argue'}}],
  ['office','k',2,'And we can cancel any time!',K,{perf:{k:'celebrate'}}],
  ['office','t',3.8,'Any time between two and four in the morning, on a Tuesday, by fax.',TT],
  ['office','m',2.2,'What did we even SIGN?',MK,{perf:{m:'shrug'}}],
  ['office','t',2.8,'Kyle provided a signature, in mayonnaise.',TT],
  ['office','k',2.2,'I thought that was for the SANDWICH!',K,{perf:{k:'surprised'}}],
  ['office','t',4,'There is a premium plan. The wishes are identical, but I wear a tie clip.',TT],
  ['office','k',1.4,'How much is THAT?',K],
  ['office','m',1.2,'KYLE.',M],
  ['office','m',2.4,'Look. At least the geese are gone.',MK],
  ['office',null,1.6,'',shake(690,398,1.2,14),{label:'turn',perf:{m:'surprised',k:'surprised'}}],
  ['office','k',1.8,'...Did we just TURN?',K],
  ['vee',null,4.6,'',cam(640,360,1.08,640,360,1),{label:'vee'}],
  ['title',null,4.2,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const CAP=cam(640,380,1.75),CH=cam(960,380,1.75),TO=cam(1040,380,1.8),US=cam(400,380,1.7);
const act1=[
  ['quarters','cap',2.8,'Good morning, all! Have you met Gerald?',cam(640,360,1,700,366,1.15),{label:'quarters',perf:{cap:'present'}}],
  ['window',null,2.2,'',cam(640,360,1,640,356,1.12),{label:'window'}],
  ['quarters','chief',2,'Which one is Gerald, sir?',CH],
  ['quarters','cap',2.4,"They're ALL Gerald. It saves time.",CAP],
  ['quarters','to',2.8,'Sir, we are four hundred miles off course.',TO],
  ['quarters','cap',2.4,'South! Lovely this time of year.',CAP],
  ['quarters','chief',1.8,'Our orders are NORTH.',CH],
  ['compassS',null,2.4,'',cam(640,360,1,640,366,1.12),{label:'compass'}],
  ['quarters','to',3.4,'The geese have imprinted on us, sir. They believe we are one of them.',TO],
  ['quarters','chief',3.4,"We are not caught in a migration. We are LEADING it.",CH],
  ['quarters','k',2,"Aww. They think we're their mom.",US],
  ['quarters','cap',2.2,'Then we must not let them down!',CAP,{perf:{cap:'celebrate'}}],
  ['cutaway','o1',5,'I joined up to see the world. I did not expect the world to start following us.',cam(760,380,1.05,800,372,1.4),{label:'cutaway'}],
  ['cutaway',null,1.4,'',cam(800,362,1.6)],
  ['quarters','to',2,'Someone has to turn us round.',TO],
  ['quarters','m',1.4,'We could do it!',US,{perf:{m:'point'}}],
  ['quarters','chief',1.1,'No.',CH],
  ['quarters','cap',1.2,'Splendid!',CAP],
  ['quarters','chief',1.8,'No. No no no no.',cam(960,376,1.8)],
  ['quarters','t',2.6,'Your monthly wish is now available.',cam(230,380,1.75)],
  ['quarters','k',1.4,'The WISH!',US,{perf:{k:'celebrate'},dir:{k:{gaze:'t'}}}],
  ['quarters','to',1.4,'What wish?',TO],
  ['quarters','m',2,'FISH. He said fish.',US,{dir:{m:{gaze:'to'}}}],
  ['quarters','cap',2.2,'No thank you, I had ham.',CAP]
];
const rk=cam(860,372,1.65),rm=cam(360,372,1.7),rt=cam(1080,372,1.75),rmk=cam(620,372,1.35);
const act2=[
  ['room','k',2.8,'Right. Wish one. Geese, go away. Done.',cam(640,360,1.05,700,366,1.2),{label:'room'}],
  ['room','t',2.8,'Of course. But first, a word from our sponsor.',rt],
  ['adIn',null,3.6,'',cam(640,360,1,640,360,1.08),{label:'ad'}],
  ['room','t',3.6,'Do you file? Do you wish that you filed... more quietly?',rt],
  ['room','m',1.5,'Skip. SKIP!',rm,{perf:{m:'argue'}}],
  ['room','t',3,'You may skip in five. ... Four. ...',cam(1080,372,1.8)],
  ['room','k',2.4,"Can't we just have the old deal back?",rk],
  ['room','t',3,'For that, you must telephone the Retention Department.',rt],
  ['call',null,1.6,'',rmk,{label:'call'}],
  ['call','m',1.6,"It's hold music.",rm],
  ['call','k',2,"This is quite good, actually.",rk,{perf:{k:'nod'}}],
  ['call',null,2.4,'',rmk,{label:'ringing',dir:{m:{gaze:'t'},k:{gaze:'t'}}}],
  ['desk','t',3.2,'Retention Department. This is Tanaka speaking.',cam(1080,372,1.8),{label:'desk'}],
  ['desk','m',1.7,"You're RIGHT THERE.",cam(700,372,1.25)],
  ['desk','t',1.3,'Please hold.',cam(1080,372,1.8)],
  ['desk',null,2.6,'',cam(700,366,1.2),{label:'hold',dir:{m:{gaze:'camera'},k:{gaze:'t'}}}],
  ['desk','t',4.8,'Thank you for holding. I hear that you are unhappy. I can offer you... half a wish.',cam(1080,372,1.8)],
  ['desk','m',1.6,"What's HALF a wish?",rm],
  ['desk','t',2.2,'It is granted at fifty per cent.',cam(1080,372,1.8)],
  ['desk','k',1.4,"We'll TAKE it!",rk,{perf:{k:'celebrate'}}],
  ['desk','m',2.4,'Kyle, wait. Think about the WORDING.',rmk,{perf:{m:'argue'}}],
  ['desk','k',2.6,'I wish the geese would all GO HOME!',cam(860,372,1.7),{perf:{k:'celebrate'}}],
  ['stampIn',null,2,'',cam(640,360,1.12,640,360,1),{label:'stamp'}],
  ['scopeGone',null,2.8,'',cam(640,360,1,640,356,1.08),{label:'gone'}],
  ['room2','m',2.6,"They're gone. Kyle. It WORKED.",rmk,{label:'room2'}],
  ['room2','t',1.3,'Half.',rt],
  ['room2','k',1.6,'...Which half?',rk],
  ['room2','m',2.8,'Kyle. Where do the geese think home IS?',cam(620,372,1.3,520,372,1.45),{dir:{m:{gaze:'camera'}}}],
  ['tubeKnock',null,1.5,'',shake(640,360,1.05,4),{label:'knock'}]
];
const bM=cam(500,385,1.65);
const act3=[
  ['spill',null,2.8,'',cam(640,360,1.05,640,360,1),{label:'spill'}],
  ['swarm',null,3,'',cam(640,360,1,640,366,1.1),{label:'swarm'}],
  ['swarm','o1',2.4,'Fourteen of them. Regular size.',cam(150,390,1.7)],
  ['swarm','chief',2,'Small geese are WORSE.',cam(1080,380,1.75)],
  ['swarm','m',1.6,"That's what I SAID!",bM,{perf:{m:'argue'}}],
  ['swarm','o2',2,'One of them has my hat.',cam(200,390,1.7)],
  ['swarm','to',2.2,'One of them has my JOB.',cam(1130,380,1.75)],
  ['gooseSonar',null,2.8,'',cam(640,360,1,600,366,1.15),{label:'job'}],
  ['muster','cap',1.5,'RECRUITS!',cam(840,380,1.5),{label:'muster',perf:{cap:'celebrate'}}],
  ['muster','chief',1.8,'Sir. They are GEESE.',cam(1080,380,1.75)],
  ['muster','cap',4.8,'They hold formation, they never complain, and they finished the ham!',cam(900,380,1.6),{perf:{cap:'present'}}],
  ['muster','to',2.2,'That is three more than us.',cam(1130,380,1.75)],
  ['muster','cap',3,"I'm swearing them all in. Raise your right wings!",cam(840,380,1.45)],
  ['muster',null,2.2,'',cam(640,366,1.12),{label:'salute'}],
  ['cutaway2','chief',4.4,'I report to a goose now. In many ways it is an improvement.',cam(760,380,1.05,800,372,1.4),{label:'cutaway2'}],
  ['cutaway2',null,1.3,'',cam(800,362,1.6)],
  ['compassN',null,1.8,'',cam(640,360,1.1,640,360,1),{label:'north'}],
  ['muster','to',2.8,'We are back on course, sir. The geese did it.',cam(1130,380,1.75),{label:'course'}],
  ['muster','chief',1,'How?',cam(1080,380,1.75)],
  ['muster','to',1.4,'Competence.',cam(1130,376,1.8)],
  ['muster','k',1.6,'So... we fixed it?',bM],
  ['muster','t',4.8,'Congratulations. Your agreement has been renewed for ninety-nine years.',cam(330,370,1.7),{label:'renew'}],
  ['muster','m',1.8,'With ADS?',bM,{dir:{m:{gaze:'t'}}}],
  ['muster','t',2,'...Do you file?',cam(330,366,1.8)]
];
const tag=[
  ['gooseSonar',null,6.4,'',cam(600,366,1.1,640,360,1),{label:'scope'}],
  ['newContact',null,5.6,'',cam(640,360,1,640,356,1.1),{label:'contact'}],
  ['approach',null,7,'',cam(640,360,1.06,640,360,1),{label:'approach'}],
  ['telex',null,5,'',cam(640,330,1,640,330,1.12),{label:'telex'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,57],[act1,62],[act2,83],[act3,72],[tag,26]];

function scenes(at){
  const T3=A.TUBE3,q=B.quarters();
  const diners=[put('t',215,700,1,{z:440}),put('m',345,700,1,{z:500}),put('k',470,704,1,{z:501}),put('cap',650,690,1.04,{z:480}),put('chief',930,700,1.03,{z:500}),put('to',1070,700,1,{z:501})];
  const party=[put('o1',80,768,1,{z:690}),put('o2',200,770,1,{z:691}),put('t',330,606,.98,{z:510}),put('m',470,706,1,{z:700}),put('k',600,708,1,{z:701}),put('chief',1050,704,1.02,{z:700}),put('to',1180,702,.98,{z:699})];
  const pool=[prop('bucketseat',A.bucket(),330,608,500,{scale:1.05}),...dry,back(),water(),whistle,ring];
  const room=[can,bag,whistle,ring];
  return [
    {id:'office',name:'Pool office',...dusk,backdrop:A.closet(),placements:officeActors,props:[...officeProps,prop('scroll',X.scroll(),-52,-250,803,{ownerId:'t',scale:.9,start:at.scroll+.4,end:at.turn})]},
    {id:'termsIn',name:'The small print',...day,backdrop:X.terms(),placements:[],props:[]},
    {id:'vee',name:'Migration',...day,backdrop:B.ocean(),placements:[],props:formation(at.vee,at.veeEnd,{y:385,step:[108,30]})},
    {id:'title',name:'Title card',...day,backdrop:B.title2(A.title,'EPISODE THREE:  TERMS AND CONDITIONS'),placements:[],props:[1,2,3].map(i=>prop('goose'+i,B.gooseSwim(),24,640+(i-2)*22,10+i,{scale:.17,path:[{at:at.titleEnd,x:460-i*105,y:632+(i-2)*22}]}))},
    {id:'quarters',name:"Captain's quarters",...day,backdrop:q,placements:diners,props:[prop('peep',B.bigEye(),1110,214,2,{scale:.235}),prop('bucketseat',A.bucket(),215,700,430,{scale:1.05}),...table,...[whistle,ring].map(p=>({...p,z:600})),apron,towel('chief'),towel('to'),can]},
    {id:'window',name:'Gerald',...day,backdrop:B.ocean(),placements:[],props:[prop('bigface',B.gooseSwim(),130,704,10,{scale:2.2,path:[{at:at.window+1,x:200,y:704}]}),prop('frame',B.scopeRing(),640,704,900)]},
    {id:'compassS',name:'Heading south',...day,backdrop:X.compass('S'),placements:[],props:[]},
    {id:'compassN',name:'Heading north',...day,backdrop:X.compass('N'),placements:[],props:[]},
    {id:'cutaway',name:'Documentary corner',...dusk,backdrop:A.interview(),placements:[put('o1',800,830,1.42)],props:[]},
    {id:'cutaway2',name:'Documentary corner',...dusk,backdrop:A.interview(),placements:[put('chief',800,830,1.42)],props:[prop('boss',X.smallGoose(true),1010,560,900,{scale:.62,flip:true})]},
    {id:'room',name:'Sonar room',...day,backdrop:B.sonarRoom(true),placements:sonarActors,props:[...room,...blips(wedge,690,254,150,at.room-3,at.call,1,1,.3)]},
    {id:'adIn',name:'A word from our sponsor',...day,backdrop:X.ad(),placements:[],props:[]},
    {id:'call',name:'On hold',...day,backdrop:B.sonarRoom(true),placements:sonarActors,props:[...room,...blips(wedge,690,254,150,at.call-3,at.ringingEnd,1,1,.3),prop('phone',X.phone(),44,-318,806,{ownerId:'m',scale:1})]},
    {id:'desk',name:'The Retention Department',...day,backdrop:B.sonarRoom(true),placements:sonarActors,props:[...room,...blips(wedge,690,254,150,at.desk-3,at.stamp,1,1,.3),prop('phone',X.phone(),44,-318,806,{ownerId:'m',scale:1}),prop('headset',X.headset(),0,-347,806,{ownerId:'t',scale:.98})]},
    {id:'stampIn',name:'Half granted',...day,backdrop:B.formClose(),placements:[],props:[prop('granted',B.stamped('HALF GRANTED','#d9861b',42),640,380,30,{scale:2.6,start:at.stamp+.5,path:[{at:at.stamp+.65,x:640,y:380,scale:1.35}]}),prop('sparkle',B.sparkle(),640,360,40,{scale:1.2,start:at.stamp+.8})]},
    {id:'scopeGone',name:'Contacts lost',...day,backdrop:A.sonar(true),placements:[],props:wedge.map(([x,y],i)=>prop('contact'+(i+1),A.contact(),690+x*290,352+y*290,30+i,{scale:.55,end:at.gone+.5+((i*5)%14)*.12}))},
    {id:'room2',name:'Sonar room, quiet',...day,backdrop:B.sonarRoom(true),placements:sonarActors,props:room},
    {id:'tubeKnock',name:'A small honk',...day,backdrop:A.bay({at:T3,zoom:3}),placements:[],props:[prop('tinyhonk',X.tinyHonk(),800,330,30,{scale:1.7,start:at.knock+.5})]},
    {id:'spill',name:'Home',...day,backdrop:A.bay({open3:true}),placements:[],props:[back(),water(),...Array.from({length:14},(_,i)=>{const go=at.spill+.1+i*.15,x=300+((i*283)%800);
      return prop('gerald'+(i+1),X.smallGoose(i===1),640,240,300+i,{scale:.1,start:go,flip:x<640,rotation:x<640?20:-20,path:[{at:go+.3,x:(640+x)/2,y:200-(i%3)*12,scale:.24},{at:go+.85,x,y:470,scale:.24}]})})]},
    {id:'swarm',name:'Fourteen geese',...day,backdrop:A.bay(),placements:party,props:[...pool,...flock(14,at.swarm,at.musterEnd)]},
    {id:'gooseSonar',name:'New sonar operator',...day,backdrop:B.sonarRoom(true),placements:[],props:[prop('operator',X.hatGoose(),440,560,30,{scale:.92}),prop('stool',A.swivel(),420,704,20,{scale:1})]},
    {id:'muster',name:'New recruits',...day,backdrop:A.bay(),placements:[...party,put('cap',850,730,1.06,{z:705})],props:[...pool,...flock(14,at.muster,at.scope,{skip:[6]})]},
    {id:'newContact',name:'One new contact',...day,backdrop:A.sonar(true),placements:[],props:[prop('blade',X.straightContact(),900,200,30,{scale:1,start:at.contact+.7,path:[{at:at.contactEnd,x:710,y:312}]})]},
    {id:'approach',name:'Somebody tidy',...day,backdrop:B.ocean(true),placements:[],props:[prop('boat',B.sub(),300,470,20,{scale:.42}),prop('visitor',X.sleekSub(),1256,290,30,{scale:.95,flip:true,path:[{at:at.approachEnd,x:800,y:320}]})]},
    {id:'telex',name:'A message',...day,backdrop:X.teleNote('INSPECTION','TODAY'),placements:[],props:[]},
    {id:'black',name:'Cut to black',...day,backdrop:A.black(),placements:[],props:[]}
  ];
}
// Only Matthew and Kyle can see Tanaka-san, so nobody else may ever look at him.
const swim={...gaze(['o1','o2'],'gerald1'),t:{gaze:'k'},m:{gaze:'k',emotion:'nervous'},k:{gaze:'m'},chief:{gaze:'gerald4',emotion:'angry'},to:{gaze:'gerald4'}};
const looks={office:{m:{},k:{},t:{}},quarters:{t:{gaze:'m'},m:{gaze:'cap'},k:{gaze:'cap'},cap:{gaze:'m',emotion:'warm'},chief:{gaze:'cap',emotion:'angry'},to:{gaze:'cap'}},
  cutaway:{o1:{gaze:'camera',emotion:'deadpan'}},cutaway2:{chief:{gaze:'camera',emotion:'deadpan'}},room:{},room2:{},
  call:{m:{gaze:'camera',handTarget:{prop:'phone',hand:'right',offset:[0,50]}},k:{gaze:'m'},t:{gaze:'camera'}},
  desk:{m:{gaze:'t',handTarget:{prop:'phone',hand:'right',offset:[0,50]}},k:{gaze:'t'},t:{gaze:'camera'}},
  swarm:swim,muster:{...swim,cap:{gaze:'gerald4',emotion:'warm'},chief:{gaze:'cap',emotion:'angry'},to:{gaze:'cap'},m:{gaze:'cap'},k:{gaze:'cap',emotion:'warm'}}};
const stance={office:{t:'sit-perch'},quarters:{t:'sit-perch'},swarm:{t:'sit-umbrella',o1:'tread',o2:'tread'},muster:{t:'sit-umbrella',o1:'tread',o2:'tread'}};
const canScenes={office:'can',quarters:'can',room:'can',room2:'can',call:'can',desk:'can',swarm:'can',muster:'can'};

export function substandard103(){
  const {at,lines}=timing(acts),{cues,q,bed}=mixer(),list=pinPaths(scenes(at),lines);
  bed('sub_hull_hum',0,at.vee,.8);bed('sub_hull_hum',at.quarters,at.knock,.7);
  bed('music_mystery_pizzicato',.3,at.turn,.9,'music',{fadeOut:.05});
  bed('music_warm_pad',at.quarters,at.compass,.8,'music');bed('music_mystery_pizzicato',at.compass,at.ad,.9,'music',{fadeOut:.1});
  bed('music_news_bed',at.ad,at.adEnd+4.2,.5,'music',{fadeOut:.1});bed('music_mystery_pizzicato',at.adEnd+5.5,at.call,.9,'music',{fadeOut:.1});
  bed('hold_music',at.call+.6,at.desk,.5,'music',{fadeIn:.05,fadeOut:.05});bed('hold_music',at.hold,at.holdEnd,.5,'music',{fadeIn:.05,fadeOut:.05});
  bed('music_suspense_pulse',at.holdEnd+7,at.stamp,.6,'music');bed('music_warm_pad',at.gone,at.room2+3.5,.9,'music',{fadeOut:.1});
  bed('water_slosh',at.spill,at.scope,1);bed('music_mystery_pizzicato',at.swarm,at.job,.9,'music');
  bed('music_warm_pad',at.muster,at.scope,.85,'music');
  bed('sub_hull_hum',at.scope,at.black,.62,'ambience',{fadeOut:.05});
  q('paper_rustle',at.scroll+.3,{gain:.6,duration:1.4});q('music_suspense_stab',at.terms+.1,{kind:'music',gain:.45,duration:2.4});
  q('hull_groan',at.turn,{gain:.7,duration:3.4});q('impact_boom',at.turn,{gain:.4,duration:2.4});
  q('music_fanfare_short',at.vee+.1,{kind:'music',gain:.6,duration:2.2});for(const [i,s] of [1,1.9,2.8,3.5].entries())q('goose_honk',at.vee+s,{gain:.35,duration:1.5,pan:-.6+i*.35,params:{size:1.8+i*.2}});
  q('music_jazz_sting',at.title,{kind:'music',gain:.65,duration:2.6});q('goose_honk',at.title+2.6,{gain:.25,duration:1.4,params:{size:1.3}});
  q('goose_honk',at.window+.5,{gain:.55,duration:1.5,params:{size:2.4}});q('music_comedy_punctuation',at.compass+.1,{kind:'music',gain:.45,duration:1.2});
  q('hull_groan',at.cutaway+4,{gain:.3,duration:2.2,fadeOut:.4});
  q('microwave_ding',at.ad,{gain:.4,duration:1.8});q('drawer_metal',at.ad+1.6,{gain:.4,duration:.8});
  q('phone_dial_tone',at.call-.6,{gain:.12,duration:1.1,fadeOut:.1});q('phone_ring_office',at.ringing+.5,{gain:.55,duration:1.9});q('phone_hangup',at.desk-.1,{gain:.5,duration:.8});q('phone_hangup',at.hold-.2,{gain:.4,duration:.8});
  q('riser_short',at.stamp-1.2,{gain:.35,duration:1.6});q('impact_thud',at.stamp+.6,{gain:.8,duration:.7});q('clipboard_clack',at.stamp+.61,{gain:.6,duration:.5});q('music_sad_trombone',at.stamp+.8,{kind:'music',gain:.4,duration:1.6});
  for(const s of [.6,1,1.4,1.8])q('cork_pop',at.gone+s,{gain:.35,duration:.45});
  q('goose_honk',at.knock+.5,{gain:.3,duration:1.1,params:{size:.7}});
  for(let i=0;i<5;i++)q('water_splash',at.spill+.9+i*.42,{gain:.4,duration:1.6,pan:(i%3-1)*.6});for(let i=0;i<4;i++)q('goose_honk',at.spill+.2+i*.6,{gain:.4,duration:1.5,pan:(i%3-1)*.5,params:{size:.8+i*.1}});
  for(const [i,s] of [.6,1.9,5.2,8.6,12].entries())q('goose_honk',at.swarm+s,{gain:.2,duration:1.5,pan:i%2?.6:-.6,params:{size:.8+(i%3)*.15}});
  q('sonar_ping',at.job+.2,{gain:.4,duration:3});q('goose_honk',at.job+1.3,{gain:.45,duration:1.5});
  q('music_fanfare_short',at.salute-.1,{kind:'music',gain:.55,duration:2.2});for(let i=0;i<3;i++)q('goose_honk',at.salute+.3+i*.12,{gain:.35,duration:1.5,pan:i-1,params:{size:.8+i*.2}});
  q('hull_groan',at.north,{gain:.5,duration:3});q('oven_timer_beep',at.north+1,{gain:.3,duration:.65});q('paper_rustle',at.renew+.4,{gain:.5,duration:1.4});
  q('music_comedy_punctuation',at.scope-.9,{kind:'music',gain:.5,duration:.9});
  for(let t=at.scope;t<at.approach-.4;t+=2.5)q('sonar_ping',t,{gain:.45,duration:3});q('goose_honk',at.scope+3.4,{gain:.4,duration:1.5});
  q('music_suspense_stab',at.contact+.7,{kind:'music',gain:.5,duration:2.4});bed('music_suspense_pulse',at.contact+1,at.telex,.6,'music');q('sub_drop',at.approach+.8,{gain:.5,duration:1.8});
  bed('keyboard_typing',at.telex+.2,at.telex+3.2,.6,'sfx');
  q('microwave_ding',at.telex+3.3,{gain:.5,duration:1.6});
  return assemble({id:'substandard-103',brief:'A subscription, a migration and half a wish.',lines,scenes:list,looks,stance,canScenes,soundCues:cues,
    overlays:[
      {type:'lower-third',start:at.quarters+.3,duration:2.4,title:'Morning Briefing',detail:'Attended by most of the crew and one eye'},
      {type:'lower-third',start:at.cutaway+.3,duration:3.4,title:'Top of her class',detail:'Followed by fourteen geese'},
      {type:'lower-third',start:at.cutaway2+.3,duration:3.2,title:'Reports to: Gerald',detail:'Previously reported to: nobody competent'}
    ],
    transitions:[{sceneId:'title',type:'cut',duration:0}]});
}
export const timeline=()=>timing(acts).at;
