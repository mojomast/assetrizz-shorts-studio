// BLACK FLAG BAKERY, episode one: "One Hundred Honest Coins". The crew takes a pardon,
// and Old Fitch takes the harbormaster's strongbox.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,day,dusk,night,grip} from '../kit.mjs';

const CU=cam(640,330,1.25,640,326,1.36);
// Positions behind the counter: Pip 210, Mags 420, Knuckles 620. Visitors stand at 900.
const wide=cam(640,360,1,640,364,1.06),crew=cam(440,384,1.5),pc=cam(366,384,1.75),mc=cam(430,384,1.75),kc=cam(610,384,1.72),gc=cam(900,384,1.72),mg=cam(660,382,1.4),pm=cam(427,384,1.62),mk=cam(520,384,1.6),room=cam(640,372,1.12);
const cold=[
  ['front',null,3,'',cam(640,360,1.02,760,330,1.3),{label:'front'}],
  ['open','m',3,'Crew. As of this morning, we are honest.',mc,{label:'honest',perf:{m:'present'}}],
  ['open','p',2,'All of us?',pc],
  ['open','m',2.6,'All of us. No cutlasses. No plank.',mc],
  ['open','k',2.4,"...I've made buns.",kc,{label:'buns'}],
  ['open',null,1.6,'',kc],
  ['open','m',2,'Good man, Knuckles.',mk],
  ['visit','t',2.8,'Good morning. I have your pardon here.',gc,{label:'pardon'}],
  ['visit','t',3.6,'It stands if you take one hundred coins by sundown. Honestly.',mg],
  ['visit','m',2,'And if we do not?',mc],
  ['visit','t',2.4,'Twenty years in the brig. Each.',gc],
  ['visit','t',2.8,'Also, someone has taken my strongbox. Terrible day.',gc,{label:'box'}],
  ['visit','m',2.2,'Shocking. What sort of person...',mc],
  ['loot','f',3,"Captain! Good news! I've brought the money!",cam(850,384,1.45),{label:'loot'}],
  ['loot',null,3.4,'',cam(720,420,1.4,690,440,1.75),{label:'see'}],
  ['loot','p',2.2,'It says TAXES, Fitch.',pc],
  ['loot','f',2.6,'Then nobody will miss it. Nobody likes them.',cam(900,384,1.72)],
  ['closeM','m',2.4,'...She is coming back at sundown.',CU,{label:'vow'}],
  ['title',null,4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['plan','m',3,'New plan. We sell bread, and we put that back.',mk,{label:'plan'}],
  ['plan','f',2.4,'Put it back? Like a reverse robbery?',gc],
  ['plan','m',2,'Exactly like that.',mc],
  ['plan','f',2.2,'...Never trained for that.',gc],
  ['sell','p',2.6,'Customer! Leave him to me.',pc,{label:'sell'}],
  ['sell','d',2,'Hello. Do you sell...',gc],
  ['sell','p',2.8,'STAND AND DELIVER!',pm,{label:'stand',perf:{p:'argue'}}],
  ['sell','d',2.6,'Take it! Take all of it! Not my knees!',gc,{label:'take',perf:{d:'hands-up'}}],
  ['sell','p',2.6,'Forty-one coins! Captain, I am a natural.',pc],
  ['sell','m',2.8,'That is not a sale. Give him his purse.',mc,{label:'give'}],
  ['sell','p',2.6,'But he gave it to me. With feeling.',pm],
  ['nice','m',2,'Watch and learn.',mc,{label:'nice'}],
  ['nice',null,2.6,'',cam(430,384,1.7,430,380,1.8)],
  ['nice','m',3.2,'Would you... care... for a little bun?',mc],
  ['nice','d',2.2,"That's so much worse.",gc,{dir:{d:{gaze:'m'}}}],
  ['nice','d',2.4,"I'll come back when she stops.",gc,{label:'leave'}],
  ['cannon','f',2.8,'What this shop needs is MY loaf.',gc,{label:'cannon'}],
  ['cannon','m',2,'Fitch, what is in that?',mc],
  ['cannon','f',2.6,"Flour. Water. Forty years as a gunner.",gc],
  ['cannon',null,2.2,'',cam(720,384,1.3),{label:'drop'}],
  ['cannon','p',2.4,'It went through the floor.',pc],
  ['cannon','f',2,'So it travels well.',gc],
  ['fitchCut','f',3.4,'I have been going straight since Tuesday.',cam(640,360,1,640,360,1.06),{label:'fitchCut'}],
  ['fitchCut','f',3,"Personal best. I'm not enjoying it.",cam(640,362,1.14)],
  ['fitchCut',null,1.8,'',cam(640,362,1.18)]
];
const act2=[
  ['bake','k',2.8,'Captain. Could we try... mine?',kc,{label:'bake'}],
  ['bake','m',2.6,'Yours? You were my enforcer.',mc],
  ['bake','k',3.2,'I enforced at night. I proofed dough by day.',kc],
  ['bake','k',3,"Cinnamon. Orange peel. I've been shy about it.",kc,{label:'peel',perf:{k:'present'}}],
  ['knuckCut','k',3.4,'Nine years I asked for a bigger oven.',cam(640,360,1,640,360,1.06),{label:'knuckCut'}],
  ['knuckCut','k',3.4,'They kept giving me bigger swords.',cam(640,362,1.14)],
  ['taste','d',2.4,'I only came back for my hat.',gc,{label:'taste'}],
  ['taste','k',2,'Here. Careful, it is warm.',kc,{dir:{k:{gaze:'d'}}}],
  ['taste',null,3,'',cam(900,384,1.6,900,380,1.8),{label:'chew'}],
  ['taste','d',3,"Oh. Oh, that's my grandmother's kitchen.",gc,{dir:{d:{emotion:'warm'}}}],
  ['taste','d',2.2,"I'll take six!",gc,{label:'six',perf:{d:'celebrate'}}],
  ['queue',null,3,'',cam(640,360,1,640,366,1.1),{label:'queue'}],
  ['tally',null,3.6,'',cam(640,360,1,640,350,1.12),{label:'tally'}],
  ['heist','p',3,'Reverse heist. We break in and leave money.',cam(480,384,1.55),{label:'heist'}],
  ['heist','f',2.6,"I'll pick the lock. Keep watch.",cam(760,384,1.6)],
  ['heist',null,2.6,'',cam(620,384,1.4),{label:'pick'}],
  ['heist','f',2.8,"It's a very honest lock. I can't do it.",cam(760,384,1.7)],
  ['caught','t',2.2,'Can I help you?',gc,{label:'caught'}],
  ['caught','p',3,'No! We are just... delivering... nothing.',cam(400,384,1.65)],
  ['caught','t',2.6,'In a tax box?',gc],
  ['caught','f',2.6,"It's a bread box. For rich bread.",cam(600,384,1.7)],
  ['hide','f',2.6,"Quick. Somewhere she'll never look.",cam(900,384,1.55),{label:'hide'}],
  ['oven',null,4,'',cam(640,360,1.12,640,366,1),{label:'oven'}]
];
const act3=[
  ['dusk','m',2.8,'Sundown. Ninety-nine coins.',mc,{label:'sundown'}],
  ['dusk','p',2.4,'One short! I could just... borrow one.',pc],
  ['dusk','f',2.8,"There's a whole box of them in the oven.",gc],
  ['dusk',null,2.8,'',cam(430,384,1.6,430,380,1.8),{label:'tempt'}],
  ['dusk','m',2,'Not one of those.',mc,{label:'not'}],
  ['dusk','p',2.4,"She'd never know, Captain.",pc],
  ['dusk','m',3,"I would. I'm honest now. It's dreadful.",mc,{dir:{m:{gaze:'p',emotion:'exhausted'}}}],
  ['verdict','t',2.8,'Time. Also, I smell scorched money.',gc,{label:'time'}],
  ['verdict','m',2.6,'...We have your box, Harbormaster.',mc],
  ['verdict','p',2.2,'CAPTAIN!',pc,{perf:{p:'surprised'}}],
  ['verdict','m',3.4,'My man took it. I hid it. We baked it.',mc],
  ['verdict','m',3,"Take me. Leave them the shop. He's got a gift.",mc,{label:'gift',perf:{m:'present'}}],
  ['closeK','k',2,'...Captain.',CU,{label:'kclose'}],
  ['verdict','t',2.8,'Ninety-nine honest coins and one confession.',gc],
  ['verdict','t',2.2,'Rules say one hundred.',gc,{label:'rules'}],
  ['last','d',2.8,'Wait! Is it too late for one more bun?',gc,{label:'last'}],
  ['last',null,3,'',cam(660,382,1.4,760,384,1.55),{label:'pay'}],
  ['last','d',2.6,'Here. Nobody even shouted.',gc,{dir:{d:{emotion:'warm'}}}],
  ['closeM','m',2.6,'He just... gave it to us.',CU,{label:'moved'}],
  ['verdict','t',2.6,'One hundred. The pardon stands.',gc,{label:'stands'}],
  ['cheer','p',2.2,'WE DID IT! We are free!',crew,{label:'cheer',perf:{p:'celebrate'}}],
  ['verdict','t',2.6,'Until tomorrow. Then, another hundred.',gc,{label:'tomorrow'}],
  ['verdict','m',2,'And the day after?',mc],
  ['verdict','t',2,'Forever.',gc],
  ['verdict',null,2,'',cam(640,372,1.12),{label:'sink'}],
  ['verdict','f',3,"Captain. I think they've tricked us into jobs.",cam(880,378,1.45)]
];
const tag=[
  ['late',null,4,'',cam(640,366,1.04,480,380,1.4),{label:'late'}],
  ['late',null,3.4,'',cam(520,384,1.62),{label:'give2'}],
  ['late','m',2.6,"...Don't tell the others I liked today.",mk],
  ['late',null,2.4,'',cam(520,384,1.6,520,382,1.72)],
  ['late',null,2.4,'',cam(640,372,1.12,760,380,1.35),{label:'thunk'}],
  ['note',null,4.4,'',cam(640,360,1,640,352,1.16),{label:'note'}],
  ['closeM','m',3,'...Knuckles. Bake more.',CU,{label:'more'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,58],[act1,72],[act2,74],[act3,71],[tag,25]];

function scenes(at){
  const M=put('m',420,704,1.02,{z:501}),P_=put('p',210,706,1,{z:502}),K=put('k',620,702,1.08,{z:500});
  const who=(id,x=900,o={})=>put(id,x,698,id==='t'?.96:1.02,{z:503,...o});
  const counter=()=>prop('counter',W.counter(),400,704,800);
  const parrot=prop('parrot',W.parrot(),-54,-298,830,{ownerId:'m',scale:.9});
  const shop=(id,name,placements,props=[],time='day')=>({id,name,...(time==='day'?day:time==='dusk'?dusk:night),backdrop:W.shop(time),placements,props:[counter(),...(placements.some(p=>p.actorId==='m')?[parrot]:[]),...props]});
  const insert=(id,name,art,props=[])=>({id,name,...dusk,backdrop:art,placements:[],props});
  const close=(id,a)=>({id,name:'Close',...dusk,backdrop:W.shop('dusk'),placements:[put(a,640,1130,2.4,{z:500})],props:[]});
  const box=(x=1090,y=704,o={})=>prop('chest',W.chest(),x,y,850,o);
  const held=(ownerId,o={})=>prop('chest',W.chest(),0,-160,850,{ownerId,scale:.75,...o});
  return [
    {id:'front',name:'The quay',...day,backdrop:W.quay(),placements:[put('m',480,704,1,{z:500,path:[{at:at.front,x:250,y:704},{at:at.front+2.6,x:480,y:704}]})],props:[]},
    shop('open','Opening day',[P_,M,K],[prop('tray',W.tray(),0,-175,830,{ownerId:'k',start:at.buns})]),
    shop('visit','The harbormaster',[P_,M,K,who('t')],[prop('pardon',W.scroll(),84,-185,830,{ownerId:'t'})]),
    shop('loot','The money',[P_,M,who('f',900)],[box(690,534,{path:[{at:at.loot,x:780,y:534},{at:at.loot+2,x:690,y:534}]})]),
    close('closeM','m'),
    insert('title','Title card',W.title('Episode one: One hundred honest coins')),
    shop('plan','The new plan',[P_,M,who('f')],[box(690,534)]),
    shop('sell','Customer service',[P_,M,who('d')],[prop('purse',W.purse(),84,-185,830,{ownerId:'d',end:at.take+1}),prop('purseP',W.purse(),84,-185,830,{ownerId:'p',start:at.take+1,end:at.give+1.4}),prop('purseD',W.purse(),84,-185,831,{ownerId:'d',start:at.give+1.4})]),
    shop('nice','The soft sell',[P_,M,who('d',900,{path:[{at:at.leave+1,x:900,y:698},{at:at.leave+2.2,x:1180,y:698}]})],[prop('bunM',W.bun(),84,-190,830,{ownerId:'m'})]),
    shop('cannon','The gunner loaf',[P_,M,who('f')],[prop('ball',W.cannonLoaf(),84,-190,830,{ownerId:'f',end:at.drop+.3}),prop('falling',W.cannonLoaf(),984,510,840,{start:at.drop+.3,end:at.drop+1.1,path:[{at:at.drop+.3,x:984,y:510},{at:at.drop+1,x:984,y:690}]}),prop('dust',W.smokePuff(),984,680,845,{start:at.drop+1})]),
    {id:'fitchCut',name:'Fitch, to camera',...dusk,backdrop:W.pantry(),placements:[put('f',640,850,1.5,{z:500})],props:[]},
    shop('bake','Knuckles asks',[P_,M,K],[prop('tray',W.tray(),0,-175,830,{ownerId:'k'})]),
    {id:'knuckCut',name:'Knuckles, to camera',...dusk,backdrop:W.pantry(),placements:[put('k',640,850,1.5,{z:500})],props:[]},
    shop('taste','First taste',[P_,K,who('d')],[prop('bunK',W.bun(),84,-190,830,{ownerId:'k',end:at.chew}),prop('bunD',W.bun(),70,-240,830,{ownerId:'d',start:at.chew}),prop('tray',W.tray(),400,520,820)]),
    {id:'queue',name:'A queue',...day,backdrop:W.quay(),placements:[put('k',1070,690,.98,{z:490}),put('d',900,704,1,{z:500}),put('t',740,704,.94,{z:501}),put('p',300,704,1,{z:502,path:[{at:at.queue,x:140,y:704},{at:at.queue+3,x:420,y:704}]})],props:[prop('trayQ',W.tray(),0,-190,830,{ownerId:'p'})]},
    insert('tally','The tally',W.card([["TODAY'S TAKE",40,'#ffc94d'],['Buns ........ 61',44,'#fff1d2'],['Loaves ...... 23',44,'#fff1d2'],['Gunner loaf .. 0',44,'#fff1d2'],['84 of 100',68,'#ff8a72']],{paper:'#26303a'})),
    {id:'heist',name:'The harbor office',...day,backdrop:W.office(),placements:[put('p',360,700,1,{z:501}),put('f',780,700,1.02,{z:500})],props:[held('p')]},
    {id:'caught',name:'Caught',...day,backdrop:W.office(),placements:[put('p',350,700,1,{z:501}),put('f',600,700,1.02,{z:500}),who('t',920)],props:[held('p')]},
    shop('hide','Hide it',[put('f',900,704,1.02,{z:500}),put('p',660,704,1,{z:501})],[held('f',{end:at.hide+1.2}),prop('flyingBox',W.chest(),900,538,850,{scale:.75,start:at.hide+1.2,path:[{at:at.hide+1.2,x:900,y:538},{at:at.hide+2.4,x:1080,y:478}]})]),
    insert('oven','Gas mark gold',W.ovenInside()),
    shop('dusk','Sundown',[P_,M,who('f')],[prop('jar',W.jar(),580,534,820)],'dusk'),
    shop('verdict','The count',[P_,M,K,who('t'),who('f',1100)],[prop('jar',W.jar(),300,534,820),box(740,534),prop('smoke',W.smokePuff(),740,420,860),prop('pardon',W.scroll(),84,-185,830,{ownerId:'t'})],'dusk'),
    close('closeK','k'),
    shop('last','One more',[P_,M,who('d')],[prop('jar',W.jar(),580,534,820),prop('coin',W.coin(),84,-190,830,{ownerId:'d',end:at.pay+.8}),prop('flying',W.coin(),984,508,860,{start:at.pay+.8,end:at.pay+2,path:[{at:at.pay+.8,x:984,y:508},{at:at.pay+1.4,x:780,y:380},{at:at.pay+2,x:580,y:470}]})],'dusk'),
    shop('cheer','Free',[P_,M,K],[],'dusk'),
    shop('late','After closing',[M,put('k',650,702,1.08,{z:500,path:[{at:at.late+1,x:980,y:702},{at:at.late+3.6,x:650,y:702}]})],[
      prop('jar',W.jar(),300,534,820),prop('bunL',W.bun(),84,-190,830,{ownerId:'k',end:at.give2+1.2}),prop('bunM2',W.bun(),84,-190,830,{ownerId:'m',start:at.give2+1.2}),
      prop('dagger',W.daggerNote(),930,330,700,{start:at.thunk+.6})],'night'),
    insert('note','Pinned to the door',W.card([['HEARD YOU HAVE A TILL NOW.',46],['COMING TUESDAY.',68,'#b3261e'],['We want our share.',38],['- The rest of the crew',34],['(all forty of us)',30,'#7b6a50']],{bg:'#0c1030'})),
    {id:'black',name:'Cut to black',...night,backdrop:black(),placements:[],props:[]}
  ];
}
const purseHand={handTarget:grip('purse','right',[0,0])};
const trayHands={handTarget:grip('tray','right',[60,0])};
const boxHands={handTarget:grip('chest','right',[40,0])};
const pardonHand={handTarget:grip('pardon','right',[0,0])};
const looks={
  front:{m:{gaze:'none'}},
  open:{m:{gaze:'k'},p:{gaze:'m'},k:{gaze:'m'}},
  visit:{m:{gaze:'t',emotion:'nervous'},p:{gaze:'t',emotion:'suspicious'},k:{gaze:'t'},t:{gaze:'m',...pardonHand}},
  loot:{m:{gaze:'f',emotion:'nervous'},p:{gaze:'f',emotion:'suspicious'},f:{gaze:'m'}},
  closeM:{m:{gaze:'camera',emotion:'nervous'}},closeK:{k:{gaze:'camera',emotion:'warm'}},
  plan:{m:{gaze:'f'},p:{gaze:'m'},f:{gaze:'m',emotion:'confident'}},
  sell:{p:{gaze:'d'},m:{gaze:'p',emotion:'impatient'},d:{gaze:'p'}},
  nice:{m:{gaze:'d',emotion:'triumphant',handTarget:grip('bunM','right',[0,0])},p:{gaze:'m'},d:{gaze:'m'}},
  cannon:{m:{gaze:'f',emotion:'suspicious'},p:{gaze:'f'},f:{gaze:'m'}},
  fitchCut:{f:{gaze:'camera',emotion:'deadpan'}},knuckCut:{k:{gaze:'camera',emotion:'deadpan'}},
  bake:{m:{gaze:'k',emotion:'neutral'},p:{gaze:'k'},k:{gaze:'m'}},
  taste:{p:{gaze:'d'},k:{gaze:'d'},d:{gaze:'k'}},
  queue:{k:{gaze:'d',emotion:'warm'},d:{gaze:'k',emotion:'warm'},t:{gaze:'d'},p:{gaze:'t'}},
  heist:{p:{gaze:'f',emotion:'excited',...boxHands},f:{gaze:'p',emotion:'confident'}},
  caught:{p:{gaze:'t',emotion:'nervous',...boxHands},f:{gaze:'t',emotion:'nervous'},t:{gaze:'f',emotion:'suspicious'}},
  hide:{f:{gaze:'p',emotion:'excited'},p:{gaze:'f',emotion:'nervous'}},
  dusk:{m:{gaze:'jar',emotion:'nervous'},p:{gaze:'m'},f:{gaze:'m'}},
  verdict:{m:{gaze:'t',emotion:'neutral'},p:{gaze:'m',emotion:'nervous'},k:{gaze:'m',emotion:'shy'},f:{gaze:'m',emotion:'nervous'},t:{gaze:'m',...pardonHand}},
  last:{m:{gaze:'d',emotion:'warm'},p:{gaze:'d'},d:{gaze:'m'}},
  cheer:{m:{gaze:'p',emotion:'warm'},p:{gaze:'camera',emotion:'triumphant'},k:{gaze:'p',emotion:'warm'}},
  late:{m:{gaze:'k',emotion:'warm'},k:{gaze:'m',emotion:'warm'}}
};
const stance={bake:{k:'carry'},queue:{p:'carry'}};

const make=()=>show.build({
  number:1,name:'One Hundred Honest Coins',brief:'A pardoned pirate crew must earn a hundred honest coins selling bread.',acts,scenes,looks,stance,
  overlays:at=>[
    {type:'lower-third',start:at.front+.3,duration:2.6,title:'Porthaven Quay',detail:'Opening day'},
    {type:'lower-third',start:at.fitchCut+.3,duration:3,title:'Former master gunner',detail:'Days honest: 4'},
    {type:'lower-third',start:at.knuckCut+.3,duration:3,title:'Former enforcer',detail:'Buns baked in secret: 11,000'}
  ],
  sound(at,{q,bed}){
    bed('water_slosh',0,at.honest,.55);bed('wind_breeze',0,at.honest,.4);bed('amb_kitchen_room',at.honest,at.title,.6);
    bed('music_warm_pad',0,at.pardon,.6,'music',{fadeOut:.5});q('door_open_creak',at.pardon-.4,{gain:.35});
    bed('music_mystery_pizzicato',at.pardon,at.loot,.7,'music',{fadeOut:.2});q('door_slam',at.loot,{gain:.35});q('carton_thump',at.loot+2,{gain:.5});
    bed('music_suspense_pulse',at.see,at.vow,.5,'music',{fadeOut:.2});q('music_suspense_stab',at.vow+1.4,{kind:'music',gain:.35});
    q('music_fanfare_short',at.title+.2,{kind:'music',gain:.6});bed('water_slosh',at.title,at.plan,.45);
    bed('amb_kitchen_room',at.plan,at.queue,.65);bed('music_mystery_pizzicato',at.plan,at.stand,.75,'music',{fadeOut:.1});
    q('impact_slap',at.stand,{gain:.4});bed('music_suspense_pulse',at.stand,at.nice,.45,'music',{fadeOut:.2});q('glass_clink',at.take+1,{gain:.4});
    bed('music_mystery_pizzicato',at.nice,at.drop,.65,'music',{fadeOut:.1});q('door_close',at.leave+1.4,{gain:.4});
    q('impact_boom',at.drop+1,{gain:.4});bed('music_mystery_pizzicato',at.drop+2,at.bake,.6,'music',{fadeOut:.2});
    bed('music_warm_pad',at.bake,at.queue,.75,'music',{fadeOut:.3});q('commercial_sparkle',at.chew+1,{gain:.35});q('crowd_cheer',at.six+.5,{gain:.25});
    bed('water_slosh',at.queue,at.tally,.5);bed('music_rock_1994_theme',at.queue,at.heist,.45,'music',{fadeOut:.3});bed('amb_kitchen_room',at.tally,at.heist,.6);
    bed('wind_breeze',at.heist,at.hide,.6);bed('music_mystery_pizzicato',at.heist,at.caught,.75,'music',{fadeOut:.1});q('door_locked_rattle',at.pick+.3,{gain:.4});q('door_open_creak',at.caught-.3,{gain:.4});
    bed('music_suspense_pulse',at.caught,at.oven,.5,'music',{fadeOut:.1});
    bed('amb_kitchen_room',at.hide,at.black,.65);bed('sizzle_pan',at.oven,at.sundown,.35,'sfx');q('drawer_metal',at.oven,{gain:.4});q('music_comedy_punctuation',at.oven+1.6,{kind:'music',gain:.5});
    bed('music_suspense_pulse',at.sundown,at.not,.5,'music',{fadeOut:.2});bed('music_warm_pad',at.not,at.time,.55,'music',{fadeOut:.2});
    q('door_open_creak',at.time,{gain:.35});bed('music_suspense_pulse',at.time,at.kclose,.45,'music',{fadeOut:.2});bed('music_warm_pad',at.kclose,at.rules,.6,'music',{fadeOut:.2});
    bed('music_mystery_pizzicato',at.last,at.moved,.55,'music',{fadeOut:.2});q('glass_clink',at.pay+2,{gain:.5});
    q('music_romantic_swell',at.moved,{kind:'music',gain:.55});q('crowd_cheer',at.cheer,{gain:.35});bed('music_warm_pad',at.stands,at.tomorrow,.6,'music',{fadeOut:.1});
    bed('music_mystery_pizzicato',at.sink,at.late,.6,'music',{fadeOut:.3});q('music_sad_trombone',at.sink+2.2,{kind:'music',gain:.35});
    bed('water_slosh',at.late,at.black,.3);bed('music_warm_pad',at.late,at.thunk,.7,'music',{fadeOut:.2});q('impact_thud',at.thunk+.6,{gain:.5});
    bed('music_suspense_pulse',at.thunk+.6,at.black,.55,'music',{fadeOut:.3});q('music_comedy_punctuation',at.moreEnd,{kind:'music',gain:.55});
  }
});
export default make;
