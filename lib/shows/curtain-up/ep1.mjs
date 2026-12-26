// PLACES, PLEASE, episode one: "Opening Night". The leading man learned the wrong play.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,shake,dusk,night,day,grip} from '../kit.mjs';

const s=(x,z=1.72)=>cam(Math.max(375,Math.min(905,x)),384,z);
const wide=cam(640,360,1,640,364,1.06),mid=cam(640,378,1.22,640,378,1.28);
const CU=cam(640,330,1.25,640,326,1.36);
// backstage: Augustin 380, Bea 640, third person 900
const A=s(380),B=s(640),C3=s(900),AB=cam(510,384,1.5),BC=cam(770,384,1.5);
// on stage: Honora 340, Gil 700, third 900
const H=s(350),Gi=s(690),R3=s(880);
const H_={handTarget:grip('nanaB','right',[0,30])};
const cold=[
  ['wings',null,3,'',cam(640,360,1.1,640,364,1),{label:'open'}],
  ['wings','b',2.6,'Thirty minutes to curtain.',B,{label:'half'}],
  ['wings','a',3,'My first opening night. Tell me it is perfect.',A,{perf:{a:'present'}}],
  ['wings','b',2.6,'The door sticks.',B],
  ['wings','a',1.6,'Fine.',A],
  ['wings','b',2.8,'The revolver is missing. We have a banana.',AB,{label:'banana',dir:{b:H_}}],
  ['wings','a',2.4,'A banana can be menacing.',A,{dir:{b:H_}}],
  ['wings','b',2.6,'And Gil learned his lines.',B,{dir:{b:H_}}],
  ['wings','a',2,'Wonderful!',A,{perf:{a:'celebrate'},dir:{b:H_}}],
  ['wings','b',2.4,'From a different play.',B,{label:'different',dir:{b:H_}}],
  ['gil','g',3,'Ahoy! The sea is in a filthy mood tonight!',mid,{label:'ahoy',perf:{g:'present'}}],
  ['gil','a',2.8,'Gil. This is a country house mystery.',s(440),{dir:{a:{gaze:'g'}}}],
  ['gil','g',2.6,'Is it near the sea?',s(820),{dir:{g:{emotion:'nervous'}}}],
  ['gil','a',2,'It is near NOTHING.',s(440),{perf:{a:'argue'}}],
  ['walter','w',3.2,"I've written myself a few dying words.",s(640),{label:'walter'}],
  ['walter','a',2.8,'Walter. You are dead when the curtain rises.',s(380)],
  ['walter','w',2.4,"Then I'll be quick. Six pages.",s(640)],
  ['house',null,3.4,'',cam(640,360,1,640,372,1.3),{label:'house'}],
  ['wings','b',2.8,'We sold one ticket. Row A. She has a notepad.',B,{dir:{b:H_}}],
  ['wings','a',2.4,'The Gazette sent the critic.',cam(380,384,1.75),{label:'critic',dir:{b:H_,a:{emotion:'nervous',gaze:'camera'}}}],
  ['title',null,4.4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['prep','h',3.2,'Darling, I cannot enter from the left.',C3,{label:'prep',perf:{h:'present'}}],
  ['prep','a',2,'Why not, Honora?',A],
  ['prep','h',3.2,'My left is for tragedy. This is a mystery.',C3],
  ['prep','a',1.8,'Then enter right.',A],
  ['prep','h',2.2,'My right is resting.',C3,{dir:{h:{emotion:'deadpan'}}}],
  ['prep','b',2.6,"There's one door. It's in the middle.",B],
  ['prep','h',2,'Then I shall suffer.',C3,{perf:{h:'triumphant'}}],
  ['lines','b',3,"Gil. I've hidden your lines all over the set.",s(440),{label:'lines'}],
  ['lines','b',2.6,'Line four is on the teacup.',s(440),{perf:{b:'point'}}],
  ['lines','g',2.4,"And if somebody drinks the teacup?",s(820)],
  ['lines','b',2.2,"Then you've lost line four.",s(440)],
  ['cup',null,3.4,'',cam(640,360,1,640,350,1.15),{label:'cup'}],
  ['lines','g',3,"I only auditioned to hold someone's coat.",s(820),{dir:{g:{gaze:'none'}}}],
  ['lines','b',3,'And you held it beautifully. Then he left.',s(440),{dir:{b:{emotion:'warm'}}}],
  ['bCut','b',3.6,"I'm a dental hygienist. I came from work.",cam(640,360,1,640,360,1.08),{label:'bCut'}],
  ['bCut','b',3.2,"I do this for the calm.",cam(640,362,1.12)],
  ['bCut',null,2.2,'',cam(640,362,1.16)],
  ['luck','g',2.2,'Well. Good luck, everyone!',s(900),{label:'luck'}],
  ['luck','a',1.6,'NO!',shake(380,384,1.72,9),{perf:{a:'flail'},label:'no'}],
  ['luck','h',2.8,'Now you must go outside and turn three times.',s(640)],
  ['luck','g',2.4,"It's raining.",s(900),{dir:{g:{emotion:'exhausted'}}}],
  ['luck','h',2.2,'Then turn quickly.',s(640)],
  ['aCut','a',3.4,'Theatre is not about ticket sales.',cam(640,360,1,640,360,1.08),{label:'aCut'}],
  ['aCut','a',3.2,'It is about one ticket sale. Hers.',cam(640,362,1.14)],
  ['places','b',2,'Places, please.',B,{label:'places'}],
  ['places','a',3,'Everyone remember: whatever happens, do not stop.',A],
  ['places','w',2.6,"That's exactly what my speech says.",C3],
  ['curtain',null,3,'',cam(640,360,1,640,360,1.1),{label:'up'}]
];
const act2=[
  ['play','h',3.2,'"Lord Marmalade is dead! Someone fetch the Inspector!"',H,{label:'play',perf:{h:'present'}}],
  ['play',null,2.6,'',mid,{label:'stuck'}],
  ['play','h',2.6,'"I said... the INSPECTOR."',H],
  ['off','g',2.6,"It's stuck!",s(640),{label:'off'}],
  ['off','b',2.2,'Shoulder. Like you mean it.',s(380)],
  ['fall',null,3,'',shake(640,360,1.04,7),{label:'fall'}],
  ['after','g',2.4,'"Ahoy."',Gi,{label:'after'}],
  ['after','h',3,'"Inspector. You have been... at sea?"',H],
  ['after','g',3,'"Forty days! And the biscuits gone soft!"',Gi,{perf:{g:'present'}}],
  ['after','h',2.6,'"How dreadful. Do have some tea."',H,{label:'tea',perf:{h:'present'}}],
  ['after',null,2.6,'',mid,{label:'drink'}],
  ['after','g',2.6,'She drank line four.',cam(700,384,1.75),{label:'drank',dir:{g:{gaze:'camera',emotion:'nervous'}}}],
  ['door','b',2.8,"We need a door. You're the door.",s(520),{label:'door'}],
  ['door','a',2.4,'I am the DIRECTOR.',s(820),{dir:{a:{emotion:'angry'}}}],
  ['door','b',2.4,'Then direct yourself to stand there.',s(520)],
  ['human',null,3,'',mid,{label:'human'}],
  ['human','h',2.8,'"Look! The revolver that did it!"',H,{label:'gun',perf:{h:'point'}}],
  ['human','g',3,'"A banana. Fresh. We must be near port."',Gi],
  ['risen','w',3,'"Wait. I am not... entirely gone."',s(720,1.55),{label:'rise'}],
  ['corpse','h',2.6,'"Yes you are, dear."',s(360),{dir:{h:{emotion:'angry'}}}],
  ['risen','w',3.4,'"Page one. I was born in a very small hat shop."',s(720,1.6)],
  ['corpse','h',2.6,'"Die, Reginald."',s(360),{perf:{h:'argue'}}],
  ['risen','w',2.4,'"In a moment."',s(750)],
  ['ask','t',2.8,'Excuse me. Who did it?',s(640),{label:'ask'}],
  ['frozen',null,3,'',mid,{label:'frozen'}],
  ['frozen','g',2,"I've only got the sea.",Gi],
  ['frozen','h',2.4,"I've never read to the end.",H,{dir:{h:{emotion:'shy'}}}],
  ['frozen','a',2.6,'The DOOR knows. The door cannot say.',cam(905,384,1.65)],
  ['medic','b',2.4,'"Make way. I\'m the doctor."',s(520),{label:'medic',perf:{b:'present'}}],
  ['medic','b',3.2,'"Open wide. When did you last floss?"',s(520)],
  ['medic','w',2,'"...Tuesday."',s(350),{dir:{w:{emotion:'shy'}}}],
  ['medic','b',2.8,'"Then he died of shame. Case closed."',s(520),{label:'shame'}]
];
const act3=[
  ['gap','a',2.8,"She's not writing. Why isn't she writing?",s(440),{label:'gap'}],
  ['gap','b',2.6,"She's waiting for an ending.",s(820)],
  ['gap','a',2.4,"We haven't got one.",s(440),{dir:{a:{emotion:'exhausted'}}}],
  ['gap','g',2.8,'The sea one has a lovely ending.',s(640)],
  ['gap','h',3,'Then give it to me, Gil. I will keep up.',cam(510,384,1.5),{label:'keepup'}],
  ['gap','g',2,"You'd do that?",s(640)],
  ['gap','h',3.4,'Thirty years ago somebody did it for me.',s(375),{dir:{h:{emotion:'warm'}}}],
  ['finale','g',3.4,'"I went to sea because nobody asked me to stay."',Gi,{label:'finale'}],
  ['finale',null,2.2,'',mid,{label:'hush'}],
  ['finale','h',3,'"I am asking now, Inspector."',H,{perf:{h:'warm'}}],
  ['finale','g',3.2,'"Then drop the anchor. I\'m home."',Gi],
  ['finale',null,2.6,'',cam(520,384,1.45,520,384,1.6),{label:'rose'}],
  ['tear',null,3.6,'',cam(640,380,1.3,640,390,1.5),{label:'tear'}],
  ['finale','a',2.8,"I'm crying and I'm a door.",cam(905,384,1.65),{label:'cry'}],
  ['risen','w',2.6,'"And so... farewell."',s(750),{label:'fare'}],
  ['bow',null,4,'',cam(640,360,1,640,366,1.12),{label:'bow'}],
  ['tear','t',2.4,'Bravo!',s(640),{label:'bravo'}],
  ['meet','a',2.8,'So. What will the Gazette say?',s(380),{label:'meet'}],
  ['meet','t',2.6,'I wouldn\'t know. I read the gas meter.',s(820)],
  ['pad',null,3.8,'',cam(640,360,1,640,350,1.14),{label:'pad'}],
  ['meet','t',3.2,'It was open. I stayed to see who did it.',s(820)],
  ['meet','a',2,'And?',s(380),{dir:{a:{emotion:'nervous'}}}],
  ['meet','t',3,'Best thing I have seen on a Tuesday.',s(820),{dir:{t:{emotion:'warm'}}}],
  ['meet','t',2.4,"I'll bring my sister.",s(820)],
  ['meet','a',2.6,'TWO tickets!',shake(380,384,1.72,6),{label:'two',perf:{a:'celebrate'}}]
];
const tag=[
  ['late',null,3.2,'',cam(640,360,1.04,640,370,1.16),{label:'late'}],
  ['late','b',3.2,'Text from the Gazette. Their critic missed it.',s(530),{label:'text'}],
  ['late','b',2.4,"She's coming tomorrow.",s(530)],
  ['late','a',3,'Then we do it again. Exactly like that.',s(360)],
  ['late','g',2.8,"Good news. I've learned the right play.",s(730),{label:'right',perf:{g:'triumphant'}}],
  ['late',null,2.4,'',mid,{label:'stare'}],
  ['late','a',2,'...Unlearn it.',s(380,1.78),{dir:{a:{emotion:'deadpan'}}}],
  ['late','w',2.8,"I've added four pages.",s(900),{label:'four',dir:{w:{emotion:'triumphant'}}}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,58],[act1,77],[act2,84],[act3,58],[tag,23]];

function scenes(at){
  const P=(id,x,o={})=>put(id,x,694,1.04,{z:500,...o});
  const back=(id,name,placements,props=[])=>({id,name,...dusk,backdrop:W.wings(),placements,props});
  const stage=(id,name,placements,props=[])=>({id,name,...day,backdrop:W.parlour(),placements,props});
  const shut=prop('door',W.door(),1020,612,300);
  const down=prop('doorDown',W.doorDown(),930,650,310);
  const couch=prop('chaise',W.chaise(),640,660,400,{scale:.95});
  const clip=prop('clip',W.clipboard(),84,-252,830,{ownerId:'b',end:at.banana});
  const clip2=prop('clip',W.clipboard(),84,-252,830,{ownerId:'b'});
  const nana=id=>prop('nana',W.banana(),86,-255,830,{ownerId:id});
  const cup=(id,o={})=>prop('teacup',W.teacup(),86,-252,830,{ownerId:id,...o});
  const held=prop('held',W.door(),900,700,520,{scale:.98});
  const seats=prop('seats',W.seatRow(),640,704,900);
  const audience=(id,name,p=[])=>({id,name,...night,backdrop:W.house(),placements:[put('t',640,745,1.15,{z:500}),...p],props:[seats,prop('pad',W.notepad(),62,-220,950,{ownerId:'t'})]});
  const corpse=(id,name,extra=[])=>stage(id,name,[put('h',330,694,1.04,{z:500}),put('w',850,480,.95,{z:450,rotation:-90})],[shut,couch,...extra]);
  const solo=(id,who,name)=>({id,name,...dusk,backdrop:W.dressing(),placements:[put(who,640,850,1.5,{z:500})],props:[]});
  return [
    back('wings','The wings',[P('a',380),P('b',640)],[clip,prop('nanaB',W.banana(),84,-258,830,{ownerId:'b',start:at.banana,scale:1.2})]),
    back('gil','Rehearsal',[P('a',440),P('g',820)]),
    back('walter','The corpse',[P('a',380),P('w',640)],[prop('pages',W.notepad(),84,-255,830,{ownerId:'w'})]),
    audience('house','Row A'),
    {id:'title',name:'Title card',...day,backdrop:W.title('Opening night'),placements:[],props:[]},
    back('prep','Entrances',[P('a',380),P('b',640),P('h',900)],[clip2]),
    back('lines','Line four',[P('b',440),P('g',820)],[cup('b')]),
    {id:'cup',name:'The teacup',...dusk,backdrop:W.card([['LINE 4, ON THE CUP:',34,'#7a2f36'],['"The butler was',56],['with me all evening."',56],['(DO NOT DRINK)',34,'#c43350']]),placements:[],props:[]},
    solo('bCut','b','Bea, to camera'),
    back('luck','The curse',[P('a',380),P('h',640),P('g',900)]),
    solo('aCut','a','Augustin, to camera'),
    back('places','Places',[P('a',380),P('b',640),P('w',900)],[clip2]),
    {id:'curtain',name:'Curtain',...night,backdrop:W.curtain(),placements:[],props:[]},
    stage('play','Act one of the play',[P('h',350)],[shut,couch]),
    back('off','Behind the door',[P('b',380),P('g',640)],[prop('door',W.door(),900,650,300)]),
    stage('fall','The door',[P('h',350),P('g',930,{path:[{at:at.fall,x:1000,y:694},{at:at.fall+1,x:760,y:694}]})],[down,couch]),
    stage('after','The Inspector',[P('h',350),P('g',700)],[down,couch,cup('h',{start:at.tea})]),
    back('door','A new door',[P('b',520),P('a',820)]),
    stage('human','The human door',[P('h',340),P('g',690),P('a',1010,{z:540})],[held,couch,nana('h')]),
    corpse('corpse','Reginald rises'),
    stage('risen','Sitting up',[P('h',350),put('w',760,650,1.04,{z:390})],[shut,couch]),
    audience('ask','A question'),
    stage('frozen','Nobody knows',[P('h',340),P('g',690),P('a',1010,{z:540})],[held,couch]),
    stage('medic','The doctor',[put('w',330,694,1.04,{z:500}),P('b',520),put('h',760,694,1.04,{z:490})],[shut,couch]),
    back('gap','A quick huddle',[P('h',300),P('g',640),P('a',440,{z:520}),P('b',860)]),
    stage('finale','The ending',[P('h',350),P('g',680),P('a',1010,{z:540})],[held,couch,prop('rose',W.rose(),84,-255,830,{ownerId:'g',start:at.rose+.4})]),
    audience('tear','Row A, moved'),
    stage('bow','Curtain call',[P('h',250),P('g',430),P('b',610),P('w',790),P('a',990)],[prop('rose',W.rose(),84,-255,830,{ownerId:'h'})]),
    back('meet','After the show',[P('a',380),P('t',820)],[prop('pad',W.notepad(),62,-230,830,{ownerId:'t'})]),
    {id:'pad',name:'The notepad',...dusk,backdrop:W.card([['NOTEPAD',30,'#2f5fa0'],['Meter:  04471',54],['Biscuits gone soft??',42],['Door is a man.',42],['WHO DID IT',56,'#c43350']]),placements:[],props:[]},
    stage('late','Very late',[P('a',360),P('b',530),P('g',730),P('w',920)],[couch,prop('phone',W.phone(),84,-255,830,{ownerId:'b'})]),
    {id:'black',name:'Cut to black',...night,backdrop:black(),placements:[],props:[]}
  ];
}
const clipH={handTarget:grip('clip','right',[0,30])};
const nanaH={handTarget:grip('nana','right',[0,30])};
const looks={
  wings:{a:{gaze:'b'},b:{gaze:'a',...clipH}},
  gil:{a:{gaze:'g',emotion:'impatient'},g:{gaze:'a',emotion:'confident'}},
  walter:{a:{gaze:'w',emotion:'impatient'},w:{gaze:'a',handTarget:grip('pages','right',[0,30])}},
  house:{t:{gaze:'camera'}},
  prep:{a:{gaze:'h'},b:{gaze:'h',...clipH},h:{gaze:'a'}},
  lines:{b:{gaze:'g',handTarget:grip('teacup','right',[0,30])},g:{gaze:'b',emotion:'nervous'}},
  bCut:{b:{gaze:'camera'}},aCut:{a:{gaze:'camera',emotion:'confident'}},
  luck:{a:{gaze:'g',emotion:'angry'},h:{gaze:'g',emotion:'suspicious'},g:{gaze:'h'}},
  places:{a:{gaze:'b',emotion:'nervous'},b:{gaze:'a',...clipH},w:{gaze:'a'}},
  play:{h:{gaze:'camera',emotion:'excited'}},
  off:{b:{gaze:'g'},g:{gaze:'door',emotion:'nervous'}},
  fall:{h:{gaze:'g',emotion:'nervous'},g:{gaze:'h',emotion:'nervous'}},
  after:{h:{gaze:'g'},g:{gaze:'h',emotion:'confident'}},
  door:{b:{gaze:'a'},a:{gaze:'b'}},
  human:{h:{gaze:'g',emotion:'excited',...nanaH},g:{gaze:'h',emotion:'confident'},a:{gaze:'camera',emotion:'exhausted'}},
  corpse:{h:{gaze:'w',emotion:'impatient'},w:{gaze:'camera'}},
  ask:{t:{gaze:'camera',emotion:'suspicious'}},
  frozen:{h:{gaze:'g',emotion:'nervous'},g:{gaze:'h',emotion:'nervous'},a:{gaze:'h',emotion:'nervous'}},
  medic:{w:{gaze:'b'},b:{gaze:'w'},h:{gaze:'b',emotion:'impatient'}},
  gap:{h:{gaze:'g'},g:{gaze:'h'},a:{gaze:'b',emotion:'nervous'},b:{gaze:'a'}},
  finale:{h:{gaze:'g',emotion:'warm'},g:{gaze:'h',emotion:'warm',handTarget:grip('rose','right',[0,30])},a:{gaze:'g',emotion:'warm'}},
  tear:{t:{gaze:'camera',emotion:'warm'}},
  risen:{h:{gaze:'w',emotion:'impatient'},w:{gaze:'camera'}},
  bow:{h:{gaze:'camera',emotion:'triumphant',handTarget:grip('rose','right',[0,30])},g:{gaze:'camera',emotion:'warm'},b:{gaze:'camera'},w:{gaze:'camera'},a:{gaze:'camera',emotion:'triumphant'}},
  meet:{a:{gaze:'t'},t:{gaze:'a',handTarget:grip('pad','right',[0,30])}},
  late:{a:{gaze:'b',emotion:'confident'},b:{gaze:'phone',handTarget:grip('phone','right',[0,30])},g:{gaze:'a',emotion:'confident'},w:{gaze:'a'}}
};
const stance={
  human:{a:'hands-up'},frozen:{a:'hands-up'},finale:{a:'hands-up'},
  house:{t:'sit-perch'},ask:{t:'sit-perch'},tear:{t:'sit-perch'}
};
const make=()=>show.build({
  number:1,name:'Opening Night',brief:'Opening night: the leading man learned the wrong play and the only ticket holder has a notepad.',acts,scenes,looks,stance,
  overlays:at=>[
    {type:'lower-third',start:at.open+.3,duration:2.6,title:'The Pocket Playhouse',detail:'31 seats. 7:30 p.m.'},
    {type:'lower-third',start:at.bCut+.3,duration:3,title:'Stage manager',detail:'Also: Tuesdays, molars'},
    {type:'lower-third',start:at.aCut+.3,duration:3,title:'Director',detail:'Productions to date: nearly one'},
    {type:'lower-third',start:at.late+.3,duration:2.6,title:'10:48 p.m.',detail:'Audience: gone home'}
  ],
  sound(at,{q,bed}){
    bed('amb_banquet_hall',0,at.title,.45);bed('music_mystery_pizzicato',0,at.different+1,.8,'music',{fadeOut:.2});
    q('impact_thud',at.open+.8,{gain:.35});q('music_sad_trombone',at.different+1.8,{kind:'music',gain:.45,duration:1.2});
    bed('music_mystery_pizzicato',at.ahoy+3,at.house,.7,'music',{fadeOut:.2});q('water_splash',at.ahoy,{gain:.3});
    bed('music_suspense_pulse',at.house,at.title,.6,'music',{fadeOut:.2});q('music_suspense_stab',at.critic+1,{kind:'music',gain:.35});
    q('music_fanfare_short',at.title+.2,{kind:'music',gain:.65});
    bed('amb_studio_room',at.title,at.up,.75);bed('music_mystery_pizzicato',at.prep,at.lines,.75,'music',{fadeOut:.2});
    bed('music_news_bed',at.lines,at.bCut,.45,'music',{fadeOut:.2});q('plate_clink',at.cup+.3,{gain:.4});
    bed('music_warm_pad',at.bCut,at.luck,.6,'music',{fadeOut:.2});q('crowd_gasp',at.no,{gain:.35});
    bed('music_mystery_pizzicato',at.no+1,at.aCut,.7,'music',{fadeOut:.2});bed('music_warm_pad',at.aCut,at.places,.6,'music',{fadeOut:.2});
    bed('music_suspense_pulse',at.places,at.up,.6,'music',{fadeOut:.2});q('whistle_blow',at.up,{gain:.2,duration:.8});q('fabric_rustle',at.up+1,{gain:.5});
    bed('amb_banquet_hall',at.up,at.late,.55);q('music_jazz_sting',at.up+.4,{kind:'music',gain:.6});
    bed('music_mystery_pizzicato',at.play,at.off,.6,'music',{fadeOut:.2});q('door_locked_rattle',at.stuck+.5,{gain:.45});q('door_locked_rattle',at.off,{gain:.4});
    bed('music_suspense_pulse',at.off,at.fall,.6,'music',{fadeOut:.1});q('impact_crash',at.fall+.6,{gain:.4});q('crowd_gasp',at.fall+1.4,{gain:.3});
    bed('music_mystery_pizzicato',at.after,at.drank,.65,'music',{fadeOut:.15});q('glass_clink',at.drink+.6,{gain:.4});
    bed('music_news_bed',at.door,at.human,.4,'music',{fadeOut:.2});bed('music_mystery_pizzicato',at.human,at.ask,.65,'music',{fadeOut:.15});
    q('music_suspense_stab',at.ask+2,{kind:'music',gain:.35});bed('music_suspense_pulse',at.frozen,at.medic,.55,'music',{fadeOut:.2});
    bed('music_mystery_pizzicato',at.medic,at.shame,.7,'music',{fadeOut:.1});q('music_comedy_punctuation',at.shame+2,{kind:'music',gain:.55});
    bed('music_suspense_pulse',at.gap,at.keepup,.5,'music',{fadeOut:.2});bed('music_warm_pad',at.keepup,at.finale,.7,'music',{fadeOut:.2});
    bed('music_warm_pad',at.finale,at.bow,.8,'music',{fadeOut:.3});q('music_romantic_swell',at.rose,{kind:'music',gain:.6});
    q('crowd_applause_small',at.bow,{gain:.45});q('music_fanfare_short',at.bow+.3,{kind:'music',gain:.55});
    bed('amb_studio_room',at.bow,at.black,.75);bed('music_mystery_pizzicato',at.meet,at.two,.65,'music',{fadeOut:.1});q('paper_rustle',at.pad,{gain:.45});
    q('music_fanfare_short',at.two+.3,{kind:'music',gain:.5});bed('music_warm_pad',at.late,at.stare,.65,'music',{fadeOut:.1});
    q('phone_mobile_buzz',at.text-.8,{gain:.4});bed('music_mystery_pizzicato',at.four,at.black,.7,'music');q('music_comedy_punctuation',at.four+2,{kind:'music',gain:.55});
  }
});
export default make;
