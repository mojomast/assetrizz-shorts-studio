// DEAD WEIGHT, episode one: "Orientation". Two cleaners, one spill, and a key that
// was sticking out a bit.
import {show} from './world.mjs';
import * as W from './world.mjs';
import * as S from './ep1-art.mjs';
import {black} from '../../substandard-art.mjs';
import {sparkle} from '../../substandard-art2.mjs';
import {cam,prop,put,rig,shake,day,dusk,night,grip,reach,drift} from '../kit.mjs';

const CU=cam(640,330,1.25,640,326,1.36);          // for the one-actor close-up scenes
const oM=cam(430,384,1.7),oK=cam(650,384,1.7),oMK=cam(530,388,1.42),oU=cam(880,390,1.6);
const wMK=cam(640,392,1.3,640,388,1.42);
const cold=[
  ['open',null,2.6,'',cam(640,360,1,630,364,1.08),{label:'open'}],
  ['open','m',2.5,'Day one at the National Space Museum.',oMK],
  ['open','k',1.9,'It is SO hands-on.',oK],
  ['open','m',2.8,'We answered an advert for cleaners. There was a form.',oM],
  ['open','k',1.8,'I read the whole form.',oK],
  ['open','m',1.8,'Nobody reads the whole form.',oM,{dir:{m:{gaze:'k'}}}],
  ['closeK','k',1.7,'...No.',CU],
  ['open','m',3.3,"Then there was a medical. For a MOP. That's a quality museum.",oMK,{perf:{m:'present'}}],
  ['open','m',2.6,'Then the ride in. Nine minutes. No queue.',oM],
  ['open','k',1.8,'I cried backwards.',oK],
  ['open','m',2.4,'And you float! I think it\'s magnets.',oMK],
  ['open','m',2.9,'And the staff! Nobody has broken character once.',oM],
  ['open','u',2.6,'Please stop licking the walls, cargo.',oU],
  ['open','k',1.7,'She calls us CARGO.',oK],
  ['cup','m',2.6,'But this is the best bit. The WINDOW.',cam(640,372,1.04,640,376,1.12),{label:'cup',perf:{m:'present'}}],
  ['cup','m',2.2,"You can't even see the pixels.",wMK],
  ['cup','k',2.8,"There's the motorway. There's the museum.",cam(760,388,1.6),{perf:{k:'point-left'}}],
  ['fly',null,3.2,'',cam(640,360,1),{label:'fly'}],
  ['cup',null,1.6,'',cam(560,388,1.5),{dir:{m:{gaze:'k',emotion:'suspicious'}}}],
  ['cup','m',1.6,'...Which museum?',cam(520,388,1.6),{dir:{m:{gaze:'k',emotion:'suspicious'}}}],
  ['cup','k',2.4,'Ours. With the rocket outside.',cam(760,388,1.6),{dir:{k:{gaze:'m'}}}],
  ['cup',null,2,'',cam(640,392,1.3,640,390,1.36),{dir:{m:{gaze:'camera',emotion:'nervous'},k:{gaze:'camera',emotion:'shy'}}}],
  ['closeM','m',2.4,'Kyle. What are WE in?',CU,{label:'closeM'}],
  ['title',null,4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const mMK=cam(430,390,1.5),mC=cam(735,384,1.72),mCC=cam(735,382,1.78),mM=cam(378,384,1.7),mK=cam(480,384,1.7),mU=cam(878,390,1.6);
const act1=[
  ['ext',null,2.6,'',cam(640,360,1.02,660,366,1.1),{label:'ext'}],
  ['meet','c',2.8,'There you are. I have waited eight months for you two.',cam(640,372,1.05,660,376,1.16),{label:'meet'}],
  ['meet','c',2.2,'You must be my structural engineer.',mC,{dir:{c:{gaze:'m'}}}],
  ['meet','m',1.3,'...Must I?',mM],
  ['meet','c',1.6,"And you're the doctor.",mC,{dir:{c:{gaze:'k'}}}],
  ['meet','k',2.6,"That's the nicest thing anyone's ever called me.",mK,{dir:{k:{emotion:'warm'}}}],
  ['meet','c',2.4,'The hull has made a noise since March.',mC],
  ['meet',null,2.4,'',shake(640,366,1.12,3),{label:'groan',dir:{m:{gaze:'none'},k:{gaze:'none'},c:{gaze:'none',emotion:'nervous'},u:{gaze:'none'}}}],
  ['meet','m',1.6,"That's just settling.",mM],
  ['meet','c',1.7,'Settling on WHAT?',mC],
  ['meet','c',1.6,'What IS your field?',mCC],
  ['meet','m',1.9,"Floors. Kyle's windows.",mMK,{label:'floors'}],
  ['meet','u',3.4,'A form went to the wrong desk, Commander. These are the cleaners.',mU],
  ['meet','c',1.7,'Then who has my DOCTOR?',mC,{perf:{c:'argue'}}],
  ['museum',null,3,'',cam(640,360,1.02,680,366,1.18),{label:'museum'}],
  ['meet','u',2.5,'The next crew rotation is in six months.',mU,{label:'months'}],
  ['meet','m',2.4,"It's fine. I've done the simulator.",mM,{dir:{m:{emotion:'confident'}}}],
  ['meet','c',1.4,'WHICH simulator?',mC],
  ['meet','m',2.4,'Outside the shoe shop. It takes coins.',mMK],
  ['meet','c',1.7,'You are dead weight.',mCC],
  ['meet','k',2.1,'Nothing weighs anything up here.',mK],
  ['meet','c',1.4,'And yet.',mCC],
  ['up','k',1.7,'Which way IS up?',cam(640,360,1),{label:'up'}],
  ['up','c',2.8,'There is nothing above us, and nothing below us.',cam(850,384,1.6)],
  ['up','k',1.9,"So it's a middle flat.",cam(640,360,1)],
  ['lind','d',3.8,'The cheerful one waved at me. I waved back, as a control.',cam(590,378,1.1,548,376,1.2),{label:'lind'}],
  ['lind',null,2.8,'',cam(548,376,1.2),{label:'lindStare',perf:{k:'tread'}}]
];
const rMK=cam(430,390,1.5),rC=cam(720,384,1.7),gMK=cam(450,384,1.45),gU=cam(860,386,1.55),gM=cam(400,384,1.7),gK=cam(560,376,1.62);
const act2=[
  ['rules','c',2.8,'You will touch nothing. ESPECIALLY not that key.',cam(700,378,1.22,720,378,1.34),{label:'rules',perf:{c:'point'}}],
  ['keyIn',null,2.4,'',cam(640,360,1,640,350,1.12),{label:'keyIn'}],
  ['rules','c',2.8,'While it is in, the supply capsule stays on.',rC],
  ['rules','m',1.7,'Who designed THAT?',cam(388,386,1.65)],
  ['rules','c',2.6,'I was going to ask the structural engineer.',cam(700,382,1.78)],
  ['rules','k',1.8,"What's in the capsule?",cam(470,386,1.65)],
  ['rules','c',2.2,'Dinner. Six months of it.',rC],
  ['rules','c',2,'One job. There is one spill.',cam(620,384,1.2)],
  ['rules','m',2.4,'One spill, Kyle. We were BORN for this.',rMK,{dir:{m:{gaze:'k',emotion:'triumphant'},k:{gaze:'m'}}}],
  ['spill',null,2.8,'',cam(660,360,1.1,630,340,1.3),{label:'spill'}],
  ['spill','k',1.7,"It's not ON anything.",gK],
  ['spill','m',2,'Rule one. Put the sign out.',gM,{label:'rule1',dir:{m:{handTarget:grip('wetsign','right',[0,30])}}}],
  ['spill',null,3,'',cam(620,366,1.12,700,362,1.2),{label:'sign',dir:{m:{gaze:'wetsign2',handTarget:reach(470,430)},k:{gaze:'wetsign2'},u:{gaze:'wetsign2'}}}],
  ['spill','m',1.7,'...Rule two. Mop.',gMK],
  ['spill',null,1.4,'',shake(600,340,1.25,6),{label:'swing',dir:{k:{handTarget:reach(588,376)}}}],
  ['spill','u',1.8,'There are now two spills.',gU,{label:'two'}],
  ['spill','m',1.3,'Hit it BACK.',gM,{perf:{m:'point'}}],
  ['spill',null,2.4,'',shake(640,366,1.12,10),{label:'more',perf:{m:'argue'},dir:{k:{handTarget:reach(596,390)}}}],
  ['forty','u',2.8,'There are now forty. I have stopped naming them.',cam(860,384,1.4),{label:'forty'}],
  ['forty','c',1.5,'I said ONE spill.',cam(760,384,1.72),{perf:{c:'akimbo'}}],
  ['forty','m',2.2,'It IS one spill. In instalments.',cam(400,386,1.6)],
  ['museum','g',3.4,'There was a spill this morning. I have stabilised it.',cam(700,380,1.2,690,380,1.28),{label:'museum2'}],
  ['museum',null,2.2,'',cam(640,360,1.04,630,372,1.1),{label:'stare2'}],
  ['forty','k',1.8,'Have you got a vacuum?',cam(520,386,1.6),{label:'ask'}],
  ['forty','u',1.7,'There is one outside.',cam(900,386,1.6)],
  ['forty','u',1.8,'There is also SUCKY.',cam(900,384,1.68)],
  ['forty','c',1.8,'Do NOT give them SUCKY.',cam(760,384,1.75)],
  ['suck',null,3.4,'',cam(640,360,1.02,640,360,1.08),{label:'suck'}],
  ['suck','k',1.4,'It STEERS!',cam(640,360,1)],
  ['ruth',null,2.6,'',cam(640,366,1.1,600,366,1.2),{label:'ruth'}],
  ['ruth','d',2,'You have vacuumed Ruth.',cam(860,384,1.7),{label:'ruth2'}],
  ['ruth','m',1.7,'...Was Ruth soup?',cam(430,386,1.6)],
  ['ruth','d',1.6,'Not until now.',cam(860,382,1.78)],
  ['keySuck',null,3.2,'',cam(640,350,1.08,640,354,1),{label:'keySuck'}]
];
const pC=cam(740,384,1.72);
const act3=[
  ['clean',null,2.4,'',cam(640,360,1,640,364,1.08),{label:'clean'}],
  ['clean','m',1.7,'One spill. Cleaned.',cam(430,386,1.55)],
  ['clean','c',2.5,'It has not been this clean since launch.',cam(780,384,1.7),{dir:{c:{gaze:'none',emotion:'warm'}}}],
  ['clean','k',3,'There was a little key sticking out. SUCKY got it.',cam(480,386,1.5),{label:'gotit'}],
  ['closeC',null,1.8,'',CU,{label:'closeC'}],
  ['closeC','c',1.5,'...Which key.',cam(640,326,1.36,640,326,1.4)],
  ['keyOut',null,2.2,'',cam(640,350,1.08),{label:'keyOut'}],
  ['panic','u',3.2,'The supply capsule has asked me to say goodbye.',cam(860,380,1.3,850,378,1.4),{label:'panic'}],
  ['panic','c',1.6,'Get it OUT of there.',pC,{perf:{c:'argue'}}],
  ['panic','k',2.6,"SUCKY has a reverse. But it's ALL or nothing.",cam(520,386,1.6)],
  ['panic','m',2,'Everyone close your mouths.',cam(400,386,1.6)],
  ['blast',null,3.6,'',shake(640,362,1.04,12),{label:'blast'}],
  ['keyBack',null,2.2,'',cam(640,340,1.1,640,352,1.02),{label:'keyBack'}],
  ['after','u',1.8,'The clamp is holding.',cam(870,386,1.5),{label:'after'}],
  ['after','u',1.8,'It is holding nothing.',cam(898,384,1.64)],
  ['after','m',2,"So... what's for dinner?",cam(400,386,1.6)],
  ['after',null,2.8,'',cam(640,366,1.1,640,362,1.22),{label:'look',dir:Object.fromEntries(['m','k','c','d','u'].map(a=>[a,{gaze:'hero'}])),perf:{m:'limp',k:'limp'}}],
  ['after','c',2,'...Nobody CLEAN that.',cam(560,380,1.7),{dir:{c:{gaze:'hero'}}}],
  ['dinner','c',2.2,'Right. Mouths OPEN.',cam(620,372,1.08,620,374,1.14),{label:'dinner'}],
  ['dinner',null,3,'',cam(500,372,1.2,520,376,1.3),{label:'eat'}],
  ['dinner','u',1.7,'Thirty-nine spills.',cam(870,384,1.55),{label:'count'}],
  ['dinner','d',2.1,'This one is mostly Ruth.',cam(720,384,1.7),{label:'mostly'}],
  ['dinner','c',1.5,'It needs salt.',cam(560,384,1.7)],
  ['dinner','u',2,'The salt is leaving.',cam(880,372,1.45),{label:'salt'}],
  ['dinner','c',2.2,'Your shift starts at sunrise.',cam(460,386,1.4),{label:'shift',perf:{c:'akimbo'}}],
  ['dinner','m',1.2,'Which one?',cam(380,386,1.66)],
  ['dinner','c',2.5,'There are sixteen a day. ALL of them.',cam(545,384,1.75)],
  ['last','k',2.4,'Are you cross? About the form?',cam(640,376,1.1,640,380,1.2),{label:'last'}],
  ['last','m',2.2,'Somebody should have read it.',cam(520,388,1.6)],
  ['closeK2','k',1.9,'...Yeah.',CU],
  ['last','m',2.8,"You really can't see the pixels, though.",cam(520,388,1.6),{label:'pixels'}],
  ['last',null,2.2,'',cam(640,386,1.28),{label:'groan2',dir:{m:{gaze:'none'},k:{gaze:'none',emotion:'nervous'}}}],
  ['last','m',2.6,'...Settling.',cam(640,386,1.28,640,372,1.06),{label:'home',dir:{m:{gaze:'k'},k:{gaze:'m',emotion:'warm'}}}]
];
const tag=[
  ['pass',null,3.4,'',cam(640,360,1.02,630,361,1.06),{label:'pass'}],
  ['pass',null,3.4,'',cam(520,372,1.28,500,372,1.42),{label:'salute',perf:{c:'rest'},dir:{c:{handTarget:reach(372,338)}}}],
  ['capWin',null,5.4,'',cam(640,340,1.06,640,334,1.2),{label:'capWin'}],
  ['zero',null,3.8,'',cam(640,360,1,640,358,1.05),{label:'zero'}],
  ['zero',null,1.9,'',cam(640,358,1.05),{label:'flip',perf:{k:'hands-up'}}],
  ['zero','u',2,'I have logged that.',cam(850,346,1.2),{label:'logged'}],
  ['loo',null,3.6,'',cam(640,360,1.04,640,362,1.14),{label:'loo'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,58],[act1,62],[act2,77],[act3,77],[tag,26]];

const vac=(owner,x=88,y=-196,o={})=>prop('sucky',W.vacuum(),x,y,820,{ownerId:owner,scale:.92,...o});
// Soup on its way somewhere: starts at x,y, holds until `go`, then is drawn into (tx,ty).
const sucked=(id,art,x,y,go,tx,ty,z=520,s=1)=>prop(id,art,x,y,z,{scale:s,end:go+.42,path:[{at:go,x,y,scale:s},{at:go+.42,x:tx,y:ty,scale:.12}]});
const blown=(id,art,from,x,y,at,o={})=>prop(id,art,from[0],from[1],o.z??840,{scale:.1,start:at,path:[{at:at+.55,x,y,scale:o.s??1},{at:at+4,x:x+(x-from[0])*.14,y:y+(y-from[1])*.14,scale:o.s??1}]});

// Floats in from (x0,y0), then bobs gently at (x,y) until `to`.
const arrive=(x0,y0,s0,x,y,s,from,to)=>({x:x0,y:y0,scale:s0,path:[{at:from+1.5,x,y,scale:s},...Array.from({length:Math.ceil((to-from-1.5)/1.3)},(_,i)=>({at:from+2.8+i*1.3,x:x+(i%4<2?3:-3),y:y+(i%2?0:-9),scale:s}))]});
function scenes(at){
  const visitors=[put('m',390,696,1.05,{z:500}),put('k',650,690,1.05,{z:501,rotation:9})];
  const cupMK=[put('m',500,712,1.06,{z:500}),put('k',770,706,1.06,{z:501,rotation:-6})];
  const hello=[put('m',290,694,1.05,{z:500}),put('k',452,700,1.05,{z:501}),put('c',720,692,1.05,{z:502})];
  const maude=put('u',912,652,.95,{z:480});
  const mopped=(id,x,y,rotation,start,end)=>prop(id,S.mop(),x,y,820,{ownerId:'k',rotation,start,...(end?{end}:{})});
  const swing=at.swing+.55,hit2=at.more+.5,hit3=at.more+1.3;
  const cloud=(id,n,w,h,seed,x,y,z=460,s=1)=>prop(id,S.soups(n,w,h,seed),x,y,z,{scale:s});
  return [
    {id:'open',name:'Hands-on exhibit',...day,backdrop:W.module(),placements:[...visitors,put('u',895,640,.94,{z:480})],props:[]},
    {id:'cup',name:'The window',...day,backdrop:W.cupola(),placements:cupMK,props:[]},
    {id:'fly',name:'The museum',...day,backdrop:S.groundBelow(),placements:[],props:[
      prop('land',S.landPass(),1040,350,20,{path:[{at:at.flyEnd+.1,x:240,y:350}]}),prop('wisps',S.wisps(),1256,330,30,{path:[{at:at.flyEnd-.4,x:24,y:330}]}),prop('ring',S.porthole(),640,360,60)]},
    ...[['closeK',day,W.module()],['closeK2',dusk,W.cupola()]].map(([id,light,backdrop])=>({id,name:'Kyle, close',...light,backdrop,placements:[put('k',640,1130,2.4,{z:500})],props:[]})),
    {id:'closeM',name:'Matthew, close',...day,backdrop:W.cupola(),placements:[put('m',640,1130,2.4,{z:500})],props:[]},
    {id:'title',name:'Title card',...day,backdrop:W.title('Episode one: Orientation'),placements:[],props:[]},
    {id:'ext',name:'Halcyon',...day,backdrop:W.exterior(),placements:[],props:[prop('capsule',W.capsule(),690,436,40,{scale:1.1})]},
    {id:'meet',name:'The arrivals',...day,backdrop:W.module(),placements:[hello[0],hello[1],{...hello[2],...arrive(646,520,.5,720,692,1.05,at.meet,at.up)},maude],props:[prop('board',W.clipboard(),84,-150,830,{ownerId:'c',scale:.95})]},
    {id:'museum',name:'The other appointment',...day,weightless:false,backdrop:S.museum(),placements:[put('g',760,692,1.12,{z:500})],
      props:[prop('mop',S.mop(),-88,-196,820,{ownerId:'g',rotation:184,scale:.84}),prop('drip',S.drip(),500,628,400,{start:at.months}),prop('patient',S.patient(),352,650,402,{start:at.months})]},
    {id:'up',name:'A middle flat',...day,backdrop:W.module(),placements:[put('k',420,-14,1.02,{z:500,rotation:180}),put('c',830,692,1.05,{z:502})],props:[prop('board',W.clipboard(),84,-150,830,{ownerId:'c',scale:.95})]},
    {id:'lind',name:'Documentary corner',...dusk,backdrop:W.module({plants:true}),placements:[put('d',418,770,1.3,{z:600}),put('k',612,506,.72,{z:200,start:at.lindStare})],props:[prop('ruth',S.ruth(),222,232,700,{...drift(222,232,at.lind,at.lindStareEnd,{amp:12}),scale:1.1})]},
    {id:'rules',name:'One rule',...day,backdrop:W.module(),placements:hello,props:[prop('clamp',S.keyBox(),884,300,300,{scale:1.15}),prop('board',W.clipboard(),-84,-150,830,{ownerId:'c',scale:.95})]},
    {id:'keyIn',name:'The key',...day,backdrop:S.keyPanel(),placements:[],props:[prop('key',S.key(),640,322,40,{scale:1})]},
    {id:'spill',name:'One spill',...day,backdrop:S.galley(),placements:[put('m',330,696,1.05,{z:500}),put('k',520,700,1.05,{z:501}),put('u',1130,668,.96,{z:480})],props:[
      prop('blob',S.soup(38),668,214,620,{end:swing,...drift(668,214,at.spill,swing,{amp:12,period:4})}),
      prop('wetsign',S.wetSign(),92,-210,820,{ownerId:'m',scale:.95,start:at.rule1,end:at.sign+.35}),
      prop('wetsign2',S.wetSign(),427,476,560,{start:at.sign+.35,end:at.signEnd,scale:1,path:[{at:at.sign+1.1,x:600,y:440,scale:.95},{at:at.signEnd-.1,x:880,y:322,scale:.32}]}),
      mopped('mop',94,-196,8,at.signEnd,swing-.12),mopped('mopUp',62,-306,14,swing-.12,at.two),mopped('mopB',94,-196,14,at.two,hit2-.14),
      mopped('mopUp2',62,-306,12,hit2-.14,hit2+.36),mopped('mopC',94,-240,30,hit2+.36,hit3-.14),mopped('mopUp3',96,-276,48,hit3-.14,hit3+.4),mopped('mopD',94,-196,16,hit3+.4),
      prop('splat',S.splat(),668,214,832,{scale:.4,start:swing,end:swing+.3,path:[{at:swing+.3,x:668,y:214,scale:1.1}]}),
      ...[[650,206,-1],[790,280,1]].map(([x,y,s],i)=>prop('half'+i,S.soup(28),668,214,620,{scale:.7,start:swing,end:i?hit3:hit2,path:[{at:swing+.5,x,y,scale:1},{at:at.more,x:x+s*8,y:y+s*10,scale:1},{at:at.moreEnd,x,y,scale:1}]})),
      prop('splat2',S.splat(),650,206,832,{scale:.4,start:hit2,end:hit2+.3,path:[{at:hit2+.3,x:650,y:206,scale:1.2}]}),prop('splat3',S.splat(),790,280,832,{scale:.4,start:hit3,end:hit3+.3,path:[{at:hit3+.3,x:790,y:280,scale:1.3}]}),
      prop('bits0',S.soups(9,300,200,1),650,206,620,{scale:.2,start:hit2,path:[{at:hit2+.6,x:560,y:230,scale:1},{at:at.moreEnd+1,x:540,y:225,scale:1.1}]}),prop('bits1',S.soups(12,360,260,4),790,280,840,{scale:.2,start:hit3,path:[{at:hit3+.6,x:820,y:360,scale:1.1},{at:at.moreEnd+1,x:830,y:355,scale:1.2}]})]},
    {id:'forty',name:'Forty spills',...day,backdrop:S.galley(),placements:[put('m',300,696,1.05,{z:500}),put('k',480,700,1.05,{z:501,rotation:-8}),put('c',760,694,1.05,{z:502}),put('u',1080,668,.98,{z:480})],props:[
      cloud('soupA',10,330,240,1,210,300,470),cloud('soupB',8,260,300,3,630,300,470),cloud('soupC',10,320,240,5,920,250,470),cloud('soupD',5,300,170,7,620,520,820),cloud('soupE',4,240,120,9,960,500,820),prop('mop',S.mop(),94,-196,820,{ownerId:'k',rotation:14})]},
    {id:'suck',name:'SUCKY',...day,backdrop:S.galley(),placements:[put('k',160,470,1,{z:700,rotation:66,path:[{at:at.suck+1.1,x:330,y:380},{at:at.suck+2.2,x:470,y:520},{at:at.suckEnd,x:430,y:400},{at:at.ruth+.1,x:330,y:420}]}),put('m',250,712,.98,{z:480}),put('u',1130,668,.96,{z:470})],props:[
      vac('k',10,-470,{rotation:-66}),
      sucked('soupA',S.soups(9,220,200,1),560,250,at.suck+.75,700,250),sucked('soupB',S.soups(8,220,180,3),760,480,at.suck+1.5,850,330),sucked('soupC',S.soups(10,240,200,5),960,290,at.suck+2.35,940,330),sucked('soupD',S.soups(6,200,140,8),1010,470,at.suck+3,950,360)]},
    {id:'ruth',name:'Ruth',...day,backdrop:W.module({plants:true}),placements:[put('m',330,700,1.05,{z:500}),put('k',520,700,1.05,{z:501}),put('d',900,692,1.08,{z:500})],props:[vac('k'),
      prop('ruthie',S.ruth(),820,300,700,{scale:1.1,end:at.ruth+1.75,path:[{at:at.ruth+1.1,x:815,y:290,scale:1.1},{at:at.ruth+1.72,x:722,y:432,scale:.2}]}),
      prop('biro',S.pen(),760,250,690,{scale:1.2,rotation:30,end:at.ruth+.9,path:[{at:at.ruth+.4,x:760,y:255},{at:at.ruth+.88,x:722,y:432,scale:.3}]})]},
    {id:'keySuck',name:'A little key',...day,backdrop:S.keyPanel(),placements:[],props:[
      prop('key',S.key(),640,322,40,{end:at.keySuck+2.02,path:[{at:at.keySuck+1.35,x:640,y:322,scale:1},{at:at.keySuck+1.6,x:670,y:318,scale:1.02},{at:at.keySuck+2,x:846,y:330,scale:.25}]}),
      prop('nozzle',S.nozzle(),1256,470,60,{path:[{at:at.keySuck+.9,x:900,y:350},{at:at.keySuck+2.15,x:884,y:336},{at:at.keySuckEnd,x:1256,y:500}]})]},
    {id:'clean',name:'Cleaned',...day,backdrop:S.galley(),placements:[put('m',330,696,1.05,{z:500}),put('k',500,700,1.05,{z:501}),put('c',800,694,1.05,{z:502}),put('u',1100,668,.98,{z:480})],props:[vac('k'),prop('shine',sparkle(),640,250,300,{scale:1.9,end:at.clean+3.6})]},
    {id:'closeC',name:'The Commander, close',...day,backdrop:S.galley(),placements:[put('c',640,1130,2.4,{z:500})],props:[]},
    {id:'keyOut',name:'No key',...day,backdrop:S.keyPanel('RELEASING...',false),placements:[],props:[]},
    {id:'panic',name:'Goodbye',...dusk,backdrop:S.galley({hatch:'closed'}),placements:[put('m',330,696,1.05,{z:500}),put('k',500,700,1.05,{z:501}),put('c',740,694,1.05,{z:502}),put('u',1080,668,.98,{z:480})],props:[vac('k'),
      prop('capsule',W.capsule(),880,336,300,{scale:.62,path:[{at:at.blast,x:884,y:322,scale:.3}]})]},
    {id:'blast',name:'Reverse',...day,backdrop:S.galley({hatch:'closed'}),placements:[put('m',200,700,1.03,{z:500,rotation:-16}),put('k',470,690,1.05,{z:501,rotation:-12}),put('c',860,694,1.05,{z:502}),put('u',1120,672,.97,{z:480})],props:[vac('k',92,-196),
      ...[[10,320,250,1,760,230,.5],[9,300,220,3,980,430,.8],[8,260,240,5,640,200,1.05],[10,340,220,7,1080,210,1.3],[6,240,200,9,300,240,1.55],[6,280,180,2,820,520,1.8]].map(([n,w,h,s,x,y,t],i)=>blown('soup'+i,S.soups(n,w,h,s),[640,410],x,y,at.blast+t,{z:i%2?840:470})),
      blown('ruthie',S.ruth(),[640,410],560,190,at.blast+1.2,{s:1.2}),blown('biro',S.pen(),[640,410],1010,320,at.blast+.95,{s:1.4}),
      prop('key',S.key(),640,410,860,{scale:.1,start:at.blast+1.9,path:[{at:at.blast+2.6,x:968,y:400,scale:.42},{at:at.blastEnd,x:972,y:404,scale:.42}]})]},
    {id:'keyBack',name:'Too late',...day,backdrop:S.keyPanel('HOLDING',true),placements:[],props:[prop('key',S.key(),900,520,40,{scale:1.1,path:[{at:at.keyBack+.7,x:640,y:322,scale:1},{at:at.keyBackEnd,x:640,y:322,scale:1}]}),cloud('soupA',4,260,200,2,240,170,60,1.6),cloud('soupB',3,220,160,6,1040,470,60,1.7)]},
    {id:'after',name:'What is left',...day,backdrop:S.galley({hatch:'closed'}),placements:[put('m',200,698,1.04,{z:500}),put('k',356,702,1.04,{z:501}),put('c',546,694,1.05,{z:502}),put('d',716,694,1.05,{z:501}),put('u',1112,668,.96,{z:480})],props:[
      prop('hero',S.soup(32),632,196,830,{...drift(632,196,at.after,at.dinner,{amp:12,period:4})}),cloud('soupA',9,320,200,1,190,250,470),cloud('soupB',8,300,200,3,760,230,470),cloud('soupC',10,340,240,5,1010,260,470),cloud('soupD',5,300,140,7,500,530,820)]},
    {id:'dinner',name:'Dinner',...dusk,backdrop:S.galley({hatch:'closed',menu:'soup'}),placements:[put('m',200,698,1.04,{z:500}),put('k',356,702,1.04,{z:501}),put('c',546,694,1.05,{z:502}),put('d',716,694,1.05,{z:501}),put('u',1112,668,.96,{z:480})],props:[
      ...['m','k','c','d'].map((o,i)=>prop('spoon'+o,S.spoon(),86,-212,830,{ownerId:o,scale:1.15,rotation:[10,-8,6,-4][i]})),
      ...[['m',200,356,150,190,1],['k',356,358,440,196,1.75],['c',546,348,600,180,2.4],['d',716,348,770,190,at.mostly-at.eat-.1]].map(([who,x,y,x0,y0,t],i)=>prop('bite'+who,S.soup(18),x0,y0,835,{end:at.eat+t+.1,path:[{at:at.eat+t-.9-i*.02,x:x0+6,y:y0+8},{at:at.eat+t-.1,x,y:y-6,scale:.8},{at:at.eat+t+.08,x,y,scale:.2}]})),
      prop('capsule',W.capsule(),884,322,300,{scale:.26,path:[{at:at.last,x:896,y:312,scale:.13}]}),
      cloud('soupA',8,300,170,1,170,230,470),cloud('soupB',7,280,160,3,760,210,470),cloud('soupC',9,300,200,5,1050,240,470),cloud('soupD',4,280,120,7,520,540,820)]},
    {id:'last',name:'A very good window',...dusk,backdrop:W.cupola(),placements:cupMK,props:[prop('oneleft',S.soup(16),640,280,700,{...drift(640,280,at.last,at.homeEnd,{amp:14,period:5})})]},
    {id:'pass',name:'Goodbye, dinner',...night,backdrop:W.cupola(),placements:[put('c',330,716,1.02,{z:500})],props:[
      prop('capsule',W.capsule(),1000,330,30,{scale:1.25,rotation:-14,path:[{at:at.passEnd,x:470,y:400,scale:.7}]}),prop('light',S.lampGlow(),1000,306,31,{scale:1.2,path:[{at:at.passEnd,x:470,y:386,scale:.8}]}),prop('struts',S.struts(),640,360,60),
      prop('spoon',S.spoon(),86,-212,830,{ownerId:'c',scale:1.15,rotation:6,end:at.salute})]},
    {id:'capWin',name:'Aboard the capsule',...day,backdrop:S.hullPlain(),placements:[],props:[prop('larder',S.larder(),640,360,10),prop('wetsign',S.wetSign(),760,470,20,{scale:1.35,rotation:-14,path:[{at:at.capWin+2.6,x:660,y:300,scale:1.7},{at:at.capWinEnd,x:590,y:270,scale:1.75}]}),prop('ring',S.hullRing(),640,360,60)]},
    {id:'zero',name:'Days since last incident',...day,backdrop:S.incidentWall(),placements:[put('m',104,712,.98,{z:500}),put('k',276,716,.98,{z:501}),put('c',1010,712,1,{z:500}),put('u',1165,690,.96,{z:499})],props:[
      prop('clockA',S.clock('23:59'),640,186,30,{end:at.zero+2.4}),prop('clockB',S.clock('00:00'),640,186,30,{start:at.zero+2.4}),
      prop('flapA',S.flap('0'),640,396,40,{end:at.flip}),prop('flapEdge',S.flapEdge(),640,396,41,{start:at.flip,end:at.flip+.16}),prop('flapB',S.flap('0'),640,396,40,{start:at.flip+.16})]},
    {id:'loo',name:'One of one',...day,backdrop:S.toiletDoor('FINE'),placements:[],props:[prop('doubt',S.doubt(),640,385,30,{start:at.loo+2})]},
    {id:'black',name:'Cut to black',...day,backdrop:black(),placements:[],props:[]}
  ];
}
const held=grip('sucky','right',[-6,30]);
const looks={
  open:{m:{gaze:'camera'},k:{gaze:'camera'},u:{gaze:'k'}},
  cup:{m:{gaze:'camera',emotion:'confident'},k:{gaze:'camera',emotion:'excited'}},
  closeM:{m:{gaze:'camera',emotion:'nervous'}},closeK:{k:{gaze:'none',emotion:'shy'}},closeK2:{k:{gaze:'none',emotion:'shy'}},
  meet:{m:{gaze:'c',emotion:'nervous'},k:{gaze:'c'},c:{gaze:'m',emotion:'impatient',handTarget:grip('board','right',[0,0])},u:{gaze:'c'}},
  museum:{g:{gaze:'camera',emotion:'deadpan',handTarget:grip('mop','left',[0,30])}},
  up:{k:{gaze:'c'},c:{gaze:'k',emotion:'exhausted',handTarget:grip('board','right',[0,0])}},
  lind:{d:{gaze:'camera'},k:{gaze:'d',emotion:'warm'}},
  rules:{m:{gaze:'c'},k:{gaze:'c'},c:{gaze:'m',emotion:'impatient',handTarget:grip('board','left',[0,0])}},
  spill:{m:{gaze:'blob'},k:{gaze:'blob'},u:{gaze:'m'}},
  forty:{m:{gaze:'c',emotion:'nervous'},k:{gaze:'u',emotion:'nervous',handTarget:grip('mop','right',[0,30])},c:{gaze:'m'},u:{gaze:'c'}},
  suck:{k:{gaze:'camera',emotion:'excited',handTarget:held},m:{gaze:'k',emotion:'triumphant'},u:{gaze:'k'}},
  ruth:{m:{gaze:'d',emotion:'nervous'},k:{gaze:'d',emotion:'nervous',handTarget:held},d:{gaze:'k'}},
  clean:{m:{gaze:'c',emotion:'triumphant'},k:{gaze:'c',handTarget:held},c:{gaze:'m',emotion:'warm'},u:{gaze:'camera'}},
  closeC:{c:{gaze:'camera',emotion:'suspicious'}},
  panic:{m:{gaze:'c',emotion:'nervous'},k:{gaze:'c',emotion:'nervous',handTarget:held},c:{gaze:'k'},u:{gaze:'c'}},
  blast:{m:{gaze:'k',emotion:'nervous'},k:{gaze:'camera',emotion:'nervous',handTarget:held},c:{gaze:'key',handTarget:reach(962,416)},u:{gaze:'camera'}},
  after:{m:{gaze:'c',emotion:'nervous'},k:{gaze:'c',emotion:'nervous'},c:{gaze:'m',emotion:'exhausted'},d:{gaze:'u'},u:{gaze:'c'}},
  dinner:{m:{gaze:'c',emotion:'warm',handTarget:grip('spoonm','right',[0,44])},k:{gaze:'c',emotion:'warm',handTarget:grip('spoonk','right',[0,44])},c:{gaze:'m',emotion:'exhausted',handTarget:grip('spoonc','right',[0,44])},d:{gaze:'camera',handTarget:grip('spoond','right',[0,44])},u:{gaze:'k'}},
  last:{m:{gaze:'camera',emotion:'warm'},k:{gaze:'m',emotion:'shy'}},
  pass:{c:{gaze:'capsule',emotion:'exhausted'}},
  zero:{m:{gaze:'flapA',emotion:'confident'},k:{gaze:'flapA'},c:{gaze:'flapA',emotion:'suspicious'},u:{gaze:'camera'}}
};
const stance={blast:{m:'float-flail',c:'float-flail',k:'limp'},museum:{g:'rest'},clean:{m:'celebrate'},closeC:{c:'akimbo'},rules:{c:'akimbo'},up:{c:'akimbo'}};
// Anyone who is not enjoying themselves lets their arms hang; the men only spread theirs when pleased.
const glum=new Set(['nervous','shy','suspicious','exhausted','deadpan','impatient']);
for(const [id,cast] of Object.entries(looks))for(const [a,l] of Object.entries(cast))if(!stance[id]?.[a]&&a!=='u'&&(a==='c'||a==='d'||glum.has(l.emotion)))(stance[id]??={})[a]=a==='d'?'rest':'limp';
for(const [rows] of acts)for(const row of rows)for(const [a,l] of Object.entries(row[5]?.dir??{}))if(glum.has(l.emotion)&&!row[5].perf?.[a])(row[5].perf??={})[a]='limp';
const hang=(id,a,b)=>({id,name:id,duration:5,loop:true,keys:[0,.5,1].map(at=>({at,left_wrist:at===.5?[-b,-b*.8]:[-a,-a*.8],right_wrist:at===.5?[b,-b*.6]:[a,-a*.6],head_angle:at===.5?2:-2}))});
const extraMotions=[{id:'akimbo',name:'Hands on hips',duration:4,loop:true,keys:[0,.5,1].map(at=>({at,left_wrist:at===.5?[104,-116]:[98,-108],right_wrist:at===.5?[-104,-116]:[-98,-108],head_angle:at===.5?1:-1}))},hang('rest',1,6),hang('limp',20,30)];

const make=()=>show.build({
  number:1,name:'Orientation',brief:'Two cleaners, one spill, and the key that was holding dinner on.',acts,scenes,looks,stance,extraMotions,
  guests:{g:{name:'Dr. Varga',emotion:'deadpan',rig:rig('1638_tall_medical')}},
  overlays:at=>[
    {type:'lower-third',start:at.open+.4,duration:3.4,title:'National Space Museum',detail:'New cleaning staff, day one'},
    {type:'lower-third',start:at.ext+.2,duration:2.2,title:'Space Station Halcyon',detail:'400 km up. Not a museum.'},
    {type:'lower-third',start:at.museum+.2,duration:2.7,title:'National Space Museum',detail:'New trauma surgeon, day one'},
    {type:'lower-third',start:at.lindStare-3,duration:2.8,title:'Botanist',detail:'Speaks to the tomatoes. They are thriving.'}
  ],
  sound(at,{q,bed}){
    bed('sub_hull_hum',0,at.title,.7);bed('music_mystery_pizzicato',.3,at.fly,.85,'music',{fadeOut:.3});
    q('whoosh_slow',at.fly+.2,{gain:.5,duration:1.5});q('whoosh_slow',at.fly+1.6,{gain:.4,duration:1.5});
    q('music_suspense_stab',at.closeM+1.3,{kind:'music',gain:.4,duration:2.4});q('music_jazz_sting',at.title+.1,{kind:'music',gain:.6,duration:2.6});bed('music_warm_pad',at.title+1.4,at.ext+.6,.5,'music');
    bed('sub_hull_hum',at.ext,at.museum,.65);bed('music_mystery_pizzicato',at.meet,at.groan,.7,'music',{fadeOut:.15});
    q('hull_groan',at.groan+.1,{gain:.45,duration:3.2,fadeOut:.4});bed('music_mystery_pizzicato',at.groanEnd+.6,at.museum,.7,'music',{fadeOut:.1});
    bed('amb_banquet_hall',at.museum,at.months,.7,'ambience',{fadeIn:.1,fadeOut:.1});q('hold_music',at.museum,{kind:'music',gain:.5,duration:3,fadeOut:.1});
    bed('sub_hull_hum',at.months,at.museum2,.65);bed('music_mystery_pizzicato',at.months,at.up,.7,'music');bed('music_mystery_pizzicato',at.up+.4,at.lindStare,.55,'music',{fadeOut:.15});
    bed('music_suspense_pulse',at.rules,at.keyIn+5,.4,'music',{fadeOut:.8});q('sonar_ping',at.keyIn+.2,{gain:.3,duration:3});
    bed('music_mystery_pizzicato',at.spill,at.more,.8,'music',{fadeOut:.2});
    q('fabric_rustle',at.sign+.2,{gain:.3,duration:.9});q('whoosh_slow',at.sign+.9,{gain:.3,duration:1.5});
    q('whoosh_fast',at.swing+.35,{gain:.3,duration:.6});q('water_splash',at.swing+.52,{gain:.32,duration:1.6});
    q('whoosh_fast',at.more+.3,{gain:.3,duration:.6});q('water_splash',at.more+.48,{gain:.3,duration:1.6});q('water_splash',at.more+1.28,{gain:.32,duration:1.6,pan:.4});q('pot_clatter',at.more+1.4,{gain:.3,duration:1.8});
    bed('music_mystery_pizzicato',at.forty,at.museum2,.6,'music',{fadeOut:.1});
    bed('amb_banquet_hall',at.museum2,at.ask,.7,'ambience',{fadeIn:.1,fadeOut:.1});for(let i=0;i<5;i++)q('oven_timer_beep',at.museum2+.4+i*1.1,{gain:.13,duration:.3});
    bed('sub_hull_hum',at.ask,at.last,.65);bed('music_mystery_pizzicato',at.ask,at.suck,.6,'music',{fadeOut:.1});
    bed('dishwasher_hum',at.suck,at.ruth2,.36,'sfx',{fadeIn:.1,fadeOut:.15});bed('music_rock_1994_theme',at.suck+.05,at.ruth2,.55,'music',{fadeIn:.05,fadeOut:.1});q('riser_short',at.suck-.2,{gain:.2,duration:1.6});
    for(const t of [1.1,1.85,2.7,3.35])q('cork_pop',at.suck+t,{gain:.3,duration:.45});q('cork_pop',at.ruth+.88,{gain:.28,duration:.45});q('cork_pop',at.ruth+1.72,{gain:.34,duration:.45});
    bed('dishwasher_hum',at.keySuck,at.keySuckEnd,.42,'sfx',{fadeIn:.3,fadeOut:.4});q('glass_clink',at.keySuck+1.4,{gain:.3,duration:.8});q('cork_pop',at.keySuck+2,{gain:.35,duration:.45});q('drawer_metal',at.keySuck+2.3,{gain:.25,duration:.8});
    q('commercial_sparkle',at.clean+.2,{gain:.5,duration:1});bed('music_warm_pad',at.clean,at.gotitEnd-1,.85,'music',{fadeOut:.1});
    q('music_suspense_stab',at.keyOut,{kind:'music',gain:.45,duration:2.4});q('klaxon_alarm',at.keyOut+.1,{gain:.18,duration:2.1,fadeOut:.2});
    q('impact_metal_clang',at.panic-.1,{gain:.4,duration:1.8});bed('music_suspense_pulse',at.panic,at.blast,.6,'music',{fadeOut:.1});
    q('riser_short',at.blast-1.2,{gain:.2,duration:1.6});q('water_blast',at.blast+.4,{gain:.17,duration:3.2,fadeOut:.5});bed('dishwasher_hum',at.blast,at.blastEnd,.36,'sfx',{fadeIn:.1,fadeOut:.2});
    for(let i=0;i<6;i++)q('cork_pop',at.blast+.6+i*.26,{gain:.25,duration:.45,pan:(i%3-1)*.5});q('glass_clink',at.blast+2.65,{gain:.3,duration:.8});
    q('clipboard_clack',at.keyBack+.7,{gain:.42,duration:.5});q('gameshow_wrong',at.keyBack+1.1,{gain:.2,duration:.9});
    bed('music_warm_pad',at.look+.8,at.last,.8,'music',{fadeIn:.8});for(const t of [1,1.75,2.4])q('commercial_pop',at.eat+t,{gain:.35,duration:.35});q('commercial_pop',at.mostly,{gain:.3,duration:.35});
    bed('sub_hull_hum',at.last,at.capWin,.6);bed('music_warm_pad',at.last,at.pass,.9,'music');
    q('hull_groan',at.groan2+.05,{gain:.32,duration:3.2,fadeOut:.6});q('music_romantic_swell',at.pass+.3,{kind:'music',gain:.7,duration:5});bed('sub_hull_hum',at.capWin,at.black,.55,'ambience',{fadeOut:.05});q('hold_music',at.capWin,{kind:'music',gain:.5,duration:5.3,fadeIn:.1,fadeOut:.1});
    q('fabric_rustle',at.capWin+1.2,{gain:.25,duration:.9});
    q('riser_long',at.zero+.1,{gain:.35,duration:3.3,fadeOut:.1});q('oven_timer_beep',at.zero+2.4,{gain:.3,duration:.65});q('clipboard_clack',at.flip,{gain:.42,duration:.5});q('gameshow_correct',at.flip+.5,{gain:.35,duration:1.4});
    q('water_slosh',at.loo+1.1,{gain:.5,duration:1.6,fadeOut:.2});q('hull_groan',at.loo+1.3,{gain:.4,duration:2.1,fadeOut:.3});
  }
});
export default make;
