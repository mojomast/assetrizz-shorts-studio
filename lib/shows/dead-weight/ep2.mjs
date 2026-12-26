// DEAD WEIGHT, episode two: "Number Two". The only toilet on Halcyon stops, and
// for one hour the most qualified person aboard is Kyle.
import {show} from './world.mjs';
import * as W from './world.mjs';
import * as A from '../../substandard-art.mjs';
import * as X from './ep2-art.mjs';
import {cam,prop,put,rig,shake,day,dusk,grip,reach,drift} from '../kit.mjs';

const guests={
  p:{name:'Director Pell',emotion:'warm',rig:rig('1866_stocky_tailored')},
  g1:{name:'Controller Finch',emotion:'nervous',rig:rig('0464_athletic_academic')},
  g2:{name:'Controller Tamm',emotion:'deadpan',rig:rig('1702_tall_tailored')}
};
const WIDE=cam(640,360,1),CU=cam(640,330,1.25,640,326,1.36);

// ---- cold open ----
const MK=cam(402,384,1.6),RC=cam(690,384,1.75),MU=cam(880,384,1.7);
const cold=[
  ['mod',null,3,'',cam(640,360,1,640,364,1.06),{label:'open'}],
  ['mod','k',2,'What are you writing, Commander?',MK],
  ['mod','c',1.4,'A letter.',RC],
  ['mod','m',1.6,'Is it about us?',MK],
  ['mod','c',2,'It is about weight.',cam(690,384,1.8)],
  ['mod','u',3.2,'That is your ninth letter. I have logged the sighs.',MU],
  ['mod','u',2,'I also read the bin.',cam(880,384,1.8)],
  ['mod',null,1.9,'',cam(770,384,1.5),{label:'hide',dir:{c:{gaze:'u',emotion:'nervous'}}}],
  ['mod','c',3.5,'The capsule is gone. Dinner is gone. What is left to go wrong?',cam(560,376,1.25)],
  ['mod','m',2.6,"Nothing, Commander. We've had all of it.",MK],
  ['mod',null,2.6,'',cam(640,360,1.02,640,362,1.1),{label:'gurgle',perf:{k:'surprised',c:'concerned'},dir:{m:{gaze:'none'},k:{gaze:'none'},c:{gaze:'none',emotion:'nervous'},u:{gaze:'none'}}}],
  ['mod','k',1.8,'...Found a bit more.',MK,{dir:{k:{gaze:'camera'},m:{gaze:'k'}}}],
  ['mod2','d',2.8,'Commander. The facility has stopped.',cam(690,376,1.25),{label:'lind'}],
  ['mod2','c',1.5,'Which facility?',cam(562,384,1.75)],
  ['mod2','d',2.4,'THE facility. I was next.',cam(765,384,1.75)],
  ['alarm','u',3.2,'Attention. We have one toilet. We now have none.',cam(640,360,1,640,368,1.12),{label:'alarm'}],
  ['alarm','d',2.8,'There are four of us. And there was soup.',cam(860,384,1.75)],
  ['alarm','c',2,'Somebody find me a plumber.',cam(420,384,1.75)],
  ['alarm','u',2.9,'The nearest plumber is two metres away, Commander.',cam(640,384,1.75)],
  ['men',null,3,'',cam(640,372,1.2,640,384,1.5),{label:'men',perf:{k:'big-wave'}}],
  ['alarmC','c',1.8,'...No.',cam(640,328,1.3)],
  ['title',null,4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];

// ---- act one: the test ----
const lMK=cam(400,384,1.6),lK=cam(440,384,1.75),lC=cam(850,384,1.75),lD=cam(914,384,1.75),lU=cam(880,384,1.45),PP=cam(640,368,1.36),PC=cam(640,384,1.75);
const act1=[
  ['loo',null,2.7,'',cam(640,360,1,630,364,1.07),{label:'loo'}],
  ['loo','k',3.3,"First, the sign. Now nobody's waiting on her. She can rest.",lMK],
  ['ground','p',3.5,'Halcyon, this is Ground. We read your message out loud. Twice.',cam(640,360,1.02,640,366,1.12),{label:'ground'}],
  ['loo','c',1.9,'Just tell us how to fix it.',lC,{dir:{c:{gaze:'none'}}}],
  ['ground','p',3.2,'There is a manual. It was written by a committee of forty.',PP],
  ['cover',null,3,'',cam(640,360,1.05,640,356,1.14),{label:'cover'}],
  ['ground','p',3,'Page one is an apology. Page two is a reply to it.',PP],
  ['ground','p',4.2,'Article nine. In a sanitary emergency, the most qualified person takes command.',cam(640,368,1.3,640,372,1.42)],
  ['loo','u',2.5,'There is a test. It has one question.',lU,{label:'test',dir:{m:{gaze:'u'},k:{gaze:'u'},c:{gaze:'u'},d:{gaze:'u'}}}],
  ['loo','u',2.7,'A toilet has broken. What do you do first?',cam(880,384,1.45,900,384,1.6),{dir:{u:{gaze:'camera'}}}],
  ['loo','c',1.5,'Isolate the pump.',lC,{label:'q1',dir:{c:{gaze:'camera'}}}],
  ['loo','d',1.4,'Take a sample.',lD,{dir:{d:{gaze:'camera'}}}],
  ['loo','m',1.3,'Take charge.',cam(380,384,1.75),{dir:{m:{gaze:'camera'}}}],
  ['loo','k',2.6,"Tell everybody it's nobody's fault.",lK,{label:'answer',dir:{k:{gaze:'toilet',emotion:'warm'}}}],
  ['loo',null,2.1,'',cam(850,384,1.75),{label:'beat',dir:{c:{gaze:'k',emotion:'nervous'},d:{gaze:'k'},u:{gaze:'k'}}}],
  ['loo','u',1.9,'...That is correct.',cam(890,384,1.6),{label:'correct',dir:{u:{gaze:'k'}}}],
  ['ground','p',3.6,"Then Kyle commands Halcyon for one hour. You will call him 'sir'.",PP,{label:'command'}],
  ['loo','c',1.4,'I will not.',lC,{label:'badge',dir:{c:{gaze:'none'}}}],
  ['ground','p',2.4,'It passed, twenty-one to nineteen.',PC],
  ['closeC','c',3.2,'Yes... sir.',CU,{label:'sir'}],
  ['closeK','k',2.1,'I felt that in my knees.',CU,{label:'knees',dir:{k:{emotion:'shy'}}}],
  ['loo','m',1.9,'So what does that make me?',cam(366,384,1.75),{dir:{m:{gaze:'k'},k:{gaze:'m'}}}],
  ['loo','k',2,"You're my Number Two.",lMK,{label:'two',dir:{m:{gaze:'k'},k:{gaze:'m',emotion:'warm'}}}],
  ['closeM',null,2.2,'',CU,{label:'stare'}],
  ['corner','d',4.6,"I asked everyone to rate the urgency, one to ten. The Commander said 'classified'.",cam(560,384,1.14,600,384,1.3),{label:'corner'}],
  ['corner',null,1.7,'',cam(640,380,1.42)]
];

// ---- act two: the repair ----
const act2=[
  ['listen','k',2.2,'Everybody quiet. Let her talk.',cam(640,384,1.45),{label:'listen'}],
  ['listen',null,2.8,'',cam(640,376,1.25,640,384,1.6),{label:'gurgle2',dir:{m:{gaze:'none'},k:{gaze:'none'}}}],
  ['listen','m',2.9,'Paper. Two metres in. Left at the bend.',cam(720,384,1.6)],
  ['listen','k',1.9,'Folded, not scrunched.',cam(540,384,1.7),{label:'folded'}],
  ['work','c',1.9,'You can hear FOLDED?',lC,{label:'work',dir:{c:{emotion:'nervous'}}}],
  ['respect','m',3.6,'He did eleven winters at a bus station.',cam(645,380,1.4,645,384,1.55),{label:'respect',offscreen:true,perf:{c:'nod',d:'nod',u:'nod'}}],
  ['ground2','p',2.3,'Step one. Remain dignified.',cam(640,364,1.12),{label:'steps'}],
  ['ground2','p',3.3,'Step two. The committee could not agree on step two.',PP],
  ['ground2','p',2.4,'Step three. Undo step two.',PC],
  ['work2','k',2.2,"We'll do ours. Seat up, please.",cam(500,380,1.35),{label:'work2'}],
  ['work2','c',2.8,"There is no 'up' in space. Sir.",cam(786,366,1.28),{label:'noup'}],
  ['work2','k',2.4,'There is on a toilet, Commander.',lK],
  ['work2','c',2.6,'You brought a plunger. To SPACE.',cam(640,360,1.03),{label:'plunger',dir:{c:{gaze:'m'},k:{gaze:'plunger'}}}],
  ['work2','m',1.9,'You brought a flag.',cam(370,384,1.7),{dir:{m:{gaze:'c',emotion:'deadpan'}}}],
  ['flag',null,2.4,'',cam(640,340,1.1,640,340,1.24),{label:'flag'}],
  ['push',null,1.5,'',cam(540,374,1.3),{label:'push'}],
  ['push',null,2.7,'',cam(560,360,1.12,640,360,1),{label:'fly',perf:{m:'float-flail',k:'surprised'}}],
  ['law','d',3.3,'Every push pushes back. It is the only law up here.',cam(640,370,1.2,660,374,1.3),{label:'law'}],
  ['work3','k',2.5,'Then somebody hold his ankles. ...Commander?',cam(400,384,1.5),{label:'ankles',dir:{k:{gaze:'c'}}}],
  ['work3','c',1.8,'...Yes, sir.',lC,{dir:{c:{gaze:'k',emotion:'exhausted'}}}],
  ['chain',null,3.6,'',cam(640,360,1,640,364,1.08),{label:'chain'}],
  ['chain',null,2.5,'',cam(640,364,1.08,640,360,1),{label:'pop',perf:{m:'float-flail',k:'celebrate'}}],
  ['letter',null,4.4,'',cam(640,350,1.04,640,340,1.2),{label:'letter'}],
  ['after','u',2.2,'What was the blockage, sir?',cam(788,376,1.3),{label:'after'}],
  ['closeC2',null,2.4,'',CU,{label:'fear'}],
  ['closeK','k',3,'...Paper. Just paper.',CU,{label:'paper'}]
];

// ---- act three: the biggest vacuum there is ----
const cK=cam(760,384,1.75),cC=cam(520,384,1.75),cTwo=cam(640,384,1.5);
const act3=[
  ['work4','m',2,"Pipe's clear. Hit it.",lMK,{label:'hit'}],
  ['work4',null,2.1,'',cam(700,360,1.3),{label:'clunk',perf:{m:'concerned',k:'concerned'},dir:{m:{gaze:'toilet'},k:{gaze:'toilet'}}}],
  ['work4','u',2.9,'The pump has burned out. We do have a spare.',lU],
  ['drifting','u',3.2,'It is on the supply capsule.',cam(500,336,1.2,470,320,1.36),{label:'drifting',offscreen:true}],
  ['work4','k',2.7,"Could that one be nobody's fault as well?",lK,{dir:{k:{gaze:'c',emotion:'nervous'}}}],
  ['window','c',2.7,'They were my letters. In the pipe.',cam(640,360,1.05,640,370,1.25),{label:'window'}],
  ['window','k',2.1,'I know. You signed them.',cTwo],
  ['closeC3','c',1.9,'MAUDE reads the bin.',CU,{label:'bin',dir:{c:{emotion:'shy'}}}],
  ['window','k',2.9,'First rule of the job. You never ask who.',cK,{dir:{k:{emotion:'warm'}}}],
  ['window','c',3.9,"All that perfect vacuum out there, and I can't run one toilet.",cC,{label:'vacuum',dir:{c:{gaze:'camera',emotion:'exhausted'}}}],
  ['closeK2','k',2.6,'...A vacuum. How BIG?',CU,{label:'big'}],
  ['window','c',1.5,'Infinite.',cC],
  ['closeK2','k',2.5,'And is anybody USING it?',cam(640,326,1.4),{label:'using'}],
  ['closeC3',null,2.2,'',CU,{label:'dawn'}],
  ['green','d',3.5,'You may have their hose. I told them it was for science.',cam(500,372,1.25),{label:'green'}],
  ['ground3','p',4,'That is not in the manual. The committee would have to vote. In spring.',cam(640,376,1.35),{label:'vote'}],
  ['plumb','c',3.1,'Ground, that is an order from my commanding officer.',cam(903,384,1.7),{label:'order',dir:{c:{gaze:'none',emotion:'confident'}}}],
  ['plumb','k',1.5,'...Knees.',cam(420,384,1.75),{dir:{k:{gaze:'c',emotion:'shy'}}}],
  ['plumb','m',2.6,"That's us plumbed into outer space.",cam(640,360,1.05),{label:'plumbed'}],
  ['plumb','c',1.8,'On your order, sir.',cam(890,384,1.6),{dir:{c:{gaze:'k'}}}],
  ['closeK3','k',2,'...Flush.',CU,{label:'word'}],
  ['flush',null,3.1,'',shake(640,362,1.08,9),{label:'flush'}],
  ['ground4','p',3.4,'Halcyon... we have dignity.',cam(640,370,1.3,640,360,1),{label:'dignity',perf:{g1:'celebrate',g2:'celebrate'}}],
  ['leaning','d',2.6,'My tomatoes are leaning.',cam(500,370,1.28,480,372,1.4),{label:'leaning'}],
  ['plumb2','k',3.4,'Commander, after you. Everybody else, eyes front and hum.',cam(600,372,1.2),{label:'manners'}],
  ['hum','k',3.6,'Hmm hm hmm, hm-hm hmmm...',cam(640,360,1.12,640,360,1),{label:'hum'}],
  ['ground5','p',3,'Hmm hm hmm, hm-hm hmmm...',cam(640,360,1.05,640,364,1.12),{label:'hum2'}],
  ['mod3','c',2,'Thank you, sir.',cam(560,380,1.35),{label:'thanks'}],
  ['mod3','u',2.9,'His hour ended six minutes ago, Commander.',MU],
  ['closeC4','c',3,'I know what time it is, MAUDE.',CU,{label:'smile'}],
  ['mod3','k',1.8,'Was that a SMILE?',MK,{dir:{k:{gaze:'m'},m:{gaze:'k'}}}],
  ['mod3','u',2.8,'I have logged it as an incident.',cam(914,410,1.55,914,412,1.75),{label:'incident',dir:{u:{gaze:'camera'}}}]
];

// ---- tag: every push pushes back ----
const tag=[
  ['tagA',null,3,'',cam(640,360,1,640,364,1.06),{label:'tag'}],
  ['letter2',null,3.7,'',cam(640,360,1.02,640,346,1.16),{label:'letter2'}],
  ['tagA','k',2.4,"We're WEIGHT, Matt.",cam(500,384,1.5),{label:'weight'}],
  ['tagB',null,3.6,'',WIDE,{label:'roll',perf:{k:'big-wave'}}],
  ['tagB','k',3,'...Is that the same one?',cam(640,360,1.05),{label:'same'}],
  ['spin','u',5.4,'I have logged that.',cam(640,340,1.12,640,360,1),{label:'spin',offscreen:true}],
  ['black',null,2,'',WIDE,{label:'black'}]
];
const acts=[[cold,56],[act1,67],[act2,67],[act3,85],[tag,25]];

const own=(id,art,actor,x,y,z,o={})=>prop(id,art,x,y,z,{ownerId:actor,...o});
const sir=(x=34,y=-268,s=.8)=>own('rank',X.badge('SIR'),'k',x,y,620,{scale:s}),two=(x=34,y=-268,s=.8)=>own('second',X.badge('NO. 2','#c9d3d8'),'m',x,y,620,{scale:s});
const ranks=()=>[sir(),two()],big=[36,-290,.72];
const toilet=prop('toilet',W.toilet(),640,524,100,{scale:1.9});
const sign=prop('notice',X.notice(),640,214,140,{scale:1.15});
// Everybody's usual place in the compartment, none of them quite upright.
const crew=(skip=[])=>[put('m',286,690,1,{z:500,rotation:-6}),put('k',436,704,1,{z:510,rotation:4}),put('c',850,686,1,{z:500,rotation:-3}),put('d',990,664,1,{z:490,rotation:7}),put('u',1128,704,1,{z:505,rotation:-2})].filter(p=>!skip.includes(p.actorId));
const console3=[put('p',640,706,1.04,{z:500}),put('g1',318,694,.96,{z:400}),put('g2',962,696,.96,{z:400})];
const board=(text,color)=>prop('goboard',X.goBoard('TOILET',text,color),640,184,20,{scale:.96});
const manual=own('manual',X.book(),'p',0,-196,560);
const loose=(from,to)=>[[250,300,.8],[520,240,.7],[760,330,.9],[930,250,.7],[1080,320,.8],[380,420,.7]].map(([x,y,s],i)=>prop('sheet'+i,X.note(),x,y,130+i,{scale:s,rotation:(i*47)%70-35,...drift(x,y,from,to,{amp:12,period:4+i%3,phase:i})}));

// An invisible marker that keeps pace with the Earth in the rolling window, for eyelines.
const earthPath=(top,from,to)=>Array.from({length:Math.floor((to-from)/.2)},(_,i)=>{const at=from+.05+i*.2,a=(at-top)*.2*Math.PI*2;return {at,x:Math.round(Math.max(24,Math.min(1256,640-720*Math.sin(a)))),y:Math.round(Math.max(140,Math.min(704,1000-720*Math.cos(a))))}});

const make=()=>show.build({
  number:2,name:'Number Two',brief:'The only toilet on Halcyon stops, and for one hour Kyle is in command.',acts,guests,
  scenes:at=>[
    {id:'mod',name:'Node 2, morning',...day,backdrop:W.module(),placements:[put('m',326,684,1,{z:500,rotation:-7}),put('k',470,702,1,{z:501,rotation:5}),put('c',690,694,1,{z:502}),put('u',880,706,1,{z:500,rotation:-3})],
      props:[own('clip',W.clipboard(),'c',62,-172,560,{end:at.hide+.6}),own('tucked',W.clipboard(),'c',62,-172,490,{start:at.hide+.6,end:at.hide+1,path:[{at:at.hide+.98,x:-6,y:-182,scale:.8}]})]},
    {id:'mod2',name:'Dr. Lind arrives',...day,backdrop:W.module(),placements:[put('m',262,684,1,{z:500,rotation:-7}),put('k',404,702,1,{z:501,rotation:5}),put('c',562,694,1,{z:502}),put('d',650,450,.42,{z:480,rotation:-9,path:[{at:at.lind+1.5,x:782,y:678,scale:1}]}),put('u',958,706,1,{z:500})],props:[]},
    {id:'alarm',name:'We now have none',...dusk,backdrop:W.module({alarm:true}),placements:[put('c',420,692,1,{z:500,rotation:-4}),put('u',640,706,1,{z:501}),put('d',860,672,1,{z:500,rotation:8})],props:[]},
    {id:'men',name:'The nearest plumber',...dusk,backdrop:W.module({alarm:true}),placements:[put('m',570,702,1,{z:500,rotation:-5}),put('k',716,706,1,{z:501,rotation:5})],props:[own('plunger',X.plunger(),'m',-92,-300,560,{rotation:-8,scale:.9})]},
    {id:'alarmC',name:'No',...dusk,backdrop:W.module({alarm:true}),placements:[put('c',640,1130,2.4,{z:500})],props:[]},
    {id:'title',name:'Title card',...day,backdrop:W.title('Episode two: Number Two'),placements:[],props:[]},

    {id:'loo',name:'The Dignity Assembly',...day,backdrop:X.loo(),placements:crew(),props:[toilet,sign,{...sir(),start:at.badge},{...two(),start:at.two+.8}]},
    {id:'ground',name:'Halcyon Ground Control',...dusk,weightless:false,backdrop:W.ground(),placements:console3,props:[board('NO GO','#ff6a55'),manual]},
    {id:'cover',name:'The manual',...day,backdrop:W.card([['USER MANUAL',36,'#a3241d'],['Waste Collection and',60],['Dignity Assembly',60],['Volume 1 of 9',34],['The committee is sorry about volume 2.',30,'#5b6a72']],{h:400,w:760}),placements:[],props:[]},
    {id:'closeC',name:'Reyes, close',...day,backdrop:X.loo(),placements:[put('c',640,1130,2.4,{z:500})],props:[]},
    {id:'closeM',name:'Number Two',...day,backdrop:X.loo(),placements:[put('m',640,1130,2.4,{z:500})],props:[two(...big)]},
    {id:'corner',name:'Documentary corner',...day,backdrop:W.module({plants:true}),placements:[put('d',640,820,1.36,{z:500,rotation:-4})],props:[]},

    {id:'listen',name:'Listening',...day,backdrop:X.loo(),placements:[put('k',474,700,1,{z:510,rotation:9}),put('m',812,692,1,{z:500,rotation:-9})],props:[toilet,...ranks()]},
    {id:'work',name:'Folded',...day,backdrop:X.loo(),placements:crew(),props:[toilet,...ranks()]},
    {id:'respect',name:'Eleven winters',...day,backdrop:X.loo(),placements:[put('c',460,694,1,{z:510}),put('d',640,676,1,{z:500,rotation:4}),put('u',824,704,1,{z:505})],props:[]},
    {id:'ground2',name:'Steps one to three',...dusk,weightless:false,backdrop:W.ground(),placements:console3,props:[board('NO GO','#ff6a55'),manual]},
    {id:'work2',name:'The plunger',...day,backdrop:X.loo(),placements:[...crew(['d','u']),put('d',990,56,.95,{z:480,rotation:176}),put('u',1172,700,1,{z:470,rotation:7})],props:[toilet,...ranks(),own('plunger',X.plunger(),'m',-92,-300,560,{rotation:-8,scale:.85,start:at.plunger})]},
    {id:'flag',name:'The flag',...day,backdrop:X.flagCase(),placements:[],props:[]},
    {id:'push',name:'Every push, he leaves',...day,backdrop:X.loo(),placements:[put('m',330,690,1,{z:520,rotation:18,path:[{at:at.push+.5,x:322,y:694},{at:at.pushEnd,x:366,y:682},{at:at.fly+.12,x:372,y:682},{at:at.fly+1.2,x:-220,y:500}]}),put('k',170,704,1,{z:480,rotation:-4}),...crew(['m','k'])],props:[toilet,...ranks(),own('plunger',X.plunger(),'m',104,-262,560,{rotation:70,scale:.78,end:at.fly+.75})]},
    {id:'law',name:'The only law',...day,backdrop:X.loo(),placements:[put('d',720,696,1,{z:500}),put('m',-120,80,.9,{z:300,rotation:158,path:[{at:at.lawEnd,x:520,y:120}]})],props:[toilet]},
    {id:'work3',name:'Ankles',...day,backdrop:X.loo(),placements:crew(),props:[toilet,...ranks()]},
    {id:'chain',name:'A chain of command',...day,backdrop:X.loo(),placements:[put('m',112,470,.95,{z:480,rotation:82}),put('c',206,706,1,{z:520}),put('k',884,704,1,{z:510,rotation:5}),put('d',1030,670,1,{z:490,rotation:7})],
      props:[toilet,sir(),own('plunger',X.plunger(),'m',84,-372,560,{scale:.8}),
        ...[[300,250],[430,190],[790,220],[905,290],[1060,220],[560,300],[985,440],[700,260]].map(([x,y],i)=>prop('sheet'+i,X.note(),640,360,700+i,{scale:.5,start:at.pop+.1,rotation:(i*47)%70-35,path:[{at:at.pop+.7+i*.09,x,y,scale:.9},{at:at.popEnd,x:x+(i%2?18:-18),y:y+14,scale:.9}]}))]},
    {id:'letter',name:'Draft one',...day,backdrop:X.letter(),placements:[],props:[]},
    {id:'after',name:'What was it',...day,backdrop:X.loo(),placements:crew(),props:[toilet,...ranks(),own('page',X.note(),'k',88,-205,640,{scale:.85}),...loose(at.after,at.afterEnd)]},
    {id:'closeC2',name:'Reyes, found out',...day,backdrop:X.loo(),placements:[put('c',640,1130,2.4,{z:500})],props:[]},
    {id:'closeK',name:'Just paper',...day,backdrop:X.loo(),placements:[put('k',640,1140,2.4,{z:500})],props:[sir(...big)]},

    {id:'work4',name:'Hit it',...day,backdrop:X.loo(),placements:crew(),props:[toilet,...ranks(),prop('fizz',A.smoke(),922,150,460,{scale:.9,start:at.clunk+.5}),prop('spark',A.sparks(),922,190,461,{scale:.6,start:at.clunk+.3,end:at.clunk+1.2})]},
    {id:'drifting',name:'The spare pump',...day,backdrop:W.exterior(),placements:[],props:[prop('capsule',W.capsule(),470,280,40,{scale:1,rotation:24,path:[{at:at.driftingEnd,x:424,y:246,scale:.86}]}),prop('beacon',X.beacon(),494,226,41,{scale:1,path:[{at:at.driftingEnd,x:445,y:200,scale:.9}]})]},
    {id:'window',name:'The window',...dusk,backdrop:W.cupola(),placements:[put('c',520,692,1,{z:500,rotation:-4}),put('k',772,702,1,{z:510,rotation:6})],props:[sir()]},
    {id:'closeK2',name:'Kyle has a thought',...dusk,backdrop:W.cupola(),placements:[put('k',640,1140,2.4,{z:500})],props:[sir(...big)]},
    {id:'closeC3',name:'Reyes follows it',...dusk,backdrop:W.cupola(),placements:[put('c',640,1130,2.4,{z:500})],props:[]},
    {id:'green',name:'The greenhouse',...day,backdrop:W.module({plants:true}),placements:[put('d',450,680,1,{z:500,rotation:-5}),put('k',664,704,1,{z:510,rotation:5})],props:[sir(),own('hose',X.hoseCoil(),'d',90,-190,560,{scale:.9})]},
    {id:'ground3',name:'In spring',...dusk,weightless:false,backdrop:W.ground(),placements:console3,props:[board('NO GO','#ff6a55'),manual]},
    {id:'plumb',name:'Plumbed in',...day,backdrop:X.loo({hose:true}),placements:[put('u',240,704,1,{z:500}),put('k',420,700,1,{z:510,rotation:4}),put('m',860,690,1,{z:500,rotation:-5}),put('c',1020,696,1,{z:505,rotation:3})],props:[toilet,...ranks()]},
    {id:'closeK3',name:'The order',...day,backdrop:X.loo({hose:true}),placements:[put('k',640,1140,2.4,{z:500})],props:[sir(...big)]},
    {id:'flush',name:'Flush',...day,backdrop:X.loo({hose:true}),placements:crew().map((p,i)=>({...p,still:true,rotation:[24,17,-16,-21,-13][i],x:[240,424,862,1010,1170][i],path:[{at:at.flush+.6,x:[226,410,874,1022,1180][i],y:p.y},{at:at.flush+1.7,x:[262,446,840,990,1156][i],y:p.y-22},{at:at.flush+2.2,x:[232,420,866,1016,1176][i],y:p.y}]})),
      props:[toilet,...ranks(),prop('gust',X.gust(),640,360,130,{scale:1.5,path:[{at:at.flush+1.2,x:640,y:360,scale:.9},{at:at.flushEnd,x:640,y:360,scale:1.3}],end:at.flush+2.2}),
        prop('golamp',X.goLamp(),356,196,135,{start:at.flush+2}),prop('glint',X.glint(),640,400,600,{scale:1.3,start:at.flush+2.1}),
        ...loose(at.flush,at.flush+.4).slice(0,4).map((p,i)=>({...p,path:[{at:at.flush+.3+i*.12,x:p.x,y:p.y,scale:.7},{at:at.flush+1+i*.2,x:640,y:372,scale:.12}],end:at.flush+1+i*.2}))]},
    {id:'ground4',name:'We have dignity',...dusk,weightless:false,backdrop:W.ground(),placements:console3,props:[board('GO','#67d391'),manual]},
    {id:'leaning',name:'A small observation',...day,backdrop:W.module({plants:true}),placements:[put('d',520,690,1,{z:500,rotation:9})],props:[prop('leaners',X.leaners(),176,440,20)]},
    {id:'plumb2',name:'Manners',...day,backdrop:X.loo({hose:true,go:true}),placements:crew(),props:[toilet,...ranks()]},
    {id:'hum',name:'Eyes front',...day,backdrop:X.loo({hose:true,go:true,shut:true}),placements:[put('m',230,690,1,{z:500,rotation:-5}),put('k',392,702,1,{z:510,rotation:3}),put('d',890,676,1,{z:500,rotation:5}),put('u',1050,704,1,{z:505,rotation:-3})],
      props:[...ranks(),...[[150,290],[318,270],[486,290],[810,280],[972,270],[1150,290]].map(([x,y],i)=>prop('tune'+i,X.tune(i*.37%1),x,y+20,640+i,{scale:1.3}))]},
    {id:'ground5',name:'Ground hums too',...dusk,weightless:false,backdrop:W.ground(),placements:console3,props:[board('OCCUPIED','#e8b63f'),...[[196,300],[424,336],[528,344],[752,344],[856,336],[1084,300]].map(([x,y],i)=>prop('tune'+i,X.tune(i*.37%1),x,y+20,640+i,{scale:1.3}))]},
    {id:'mod3',name:'Six minutes over',...day,backdrop:W.module(),placements:[put('m',318,686,1,{z:500,rotation:-6}),put('k',460,702,1,{z:510,rotation:4}),put('c',668,692,1,{z:502}),put('u',876,706,1,{z:500,rotation:-3})],props:ranks()},
    {id:'closeC4',name:'A facial event',...day,backdrop:W.module(),placements:[put('c',640,1130,2.4,{z:500})],props:[]},

    {id:'tagA',name:'Draft ten',...dusk,backdrop:X.rollingWindow(((1-(at.tag+1.1)*.2)%1+1)%1,.2),placements:[put('m',396,696,1,{z:500,rotation:5}),put('k',546,702,1,{z:510,rotation:-5})],props:[...ranks(),own('page',X.note(),'k',-74,-215,640,{scale:.95})]},
    {id:'letter2',name:'Amended',...day,backdrop:X.letter(true),placements:[],props:[]},
    {id:'tagB',name:'Again and again',...dusk,backdrop:X.rollingWindow(((1-(at.roll+1.6)*.2)%1+1)%1,.2),placements:[put('m',350,690,1,{z:500,rotation:8}),put('k',930,700,1,{z:510,rotation:-8})],props:[...ranks(),prop('planet',X.speck(),1256,500,1,{path:earthPath(at.roll+1.6,at.roll,at.sameEnd)})]},
    {id:'spin',name:'Every push pushes back',...day,backdrop:W.exterior({station:false}),placements:[],props:[prop('halcyon',X.spinner(.92,.15),640,310,40,{scale:1.15})]},
    {id:'black',name:'Cut to black',...day,backdrop:A.black(),placements:[],props:[]}
  ],
  looks:{
    mod:{m:{gaze:'c'},k:{gaze:'c',emotion:'warm'},c:{gaze:'k',emotion:'impatient',handTarget:grip('clip','right',[0,-14])},u:{gaze:'c'}},
    mod2:{m:{gaze:'d'},k:{gaze:'d'},c:{gaze:'d',emotion:'impatient'},d:{gaze:'c'},u:{gaze:'d'}},
    alarm:{c:{gaze:'u',emotion:'nervous'},u:{gaze:'camera'},d:{gaze:'camera'}},
    men:{m:{gaze:'camera',emotion:'confident',handTarget:grip('plunger','left',[0,30])},k:{gaze:'camera'}},
    alarmC:{c:{gaze:'camera',emotion:'nervous'}},
    loo:{m:{gaze:'k'},k:{gaze:'toilet',emotion:'warm'},c:{gaze:'k',emotion:'impatient'},d:{gaze:'toilet'},u:{gaze:'c'}},
    ground:{p:{gaze:'camera'},g1:{gaze:'p'},g2:{gaze:'camera'}},ground2:{p:{gaze:'camera'},g1:{gaze:'p'},g2:{gaze:'camera'}},ground3:{p:{gaze:'camera',emotion:'nervous'},g1:{gaze:'p'},g2:{gaze:'p'}},
    ground4:{p:{gaze:'camera',emotion:'warm'},g1:{gaze:'camera',emotion:'excited'},g2:{gaze:'camera',emotion:'excited'}},ground5:{p:{gaze:'none'},g1:{gaze:'none'},g2:{gaze:'none'}},
    closeC:{c:{gaze:'camera',emotion:'angry'}},closeM:{m:{gaze:'camera',emotion:'deadpan'}},corner:{d:{gaze:'camera'}},
    listen:{m:{gaze:'toilet',emotion:'confident'},k:{gaze:'toilet',emotion:'warm'}},respect:{c:{gaze:'none',emotion:'exhausted'},d:{gaze:'none'},u:{gaze:'none'}},
    work:{m:{gaze:'k'},k:{gaze:'toilet',emotion:'warm'},c:{gaze:'k',emotion:'suspicious'},d:{gaze:'k'},u:{gaze:'k'}},
    work2:{m:{gaze:'k'},k:{gaze:'c',emotion:'warm'},c:{gaze:'k',emotion:'impatient'},d:{gaze:'toilet'},u:{gaze:'c'}},
    push:{m:{gaze:'toilet',handTarget:grip('plunger','right',[-22,4])},k:{gaze:'m'},c:{gaze:'m'},d:{gaze:'m'},u:{gaze:'m'}},law:{d:{gaze:'camera'},m:{gaze:'none',emotion:'nervous'}},
    work3:{m:{gaze:'k',emotion:'nervous'},k:{gaze:'c',emotion:'warm'},c:{gaze:'k'},d:{gaze:'k'},u:{gaze:'c'}},
    chain:{m:{gaze:'toilet',emotion:'nervous',handTarget:grip('plunger','right',[-22,4])},c:{gaze:'m',emotion:'exhausted'},k:{gaze:'m'},d:{gaze:'m'}},
    after:{m:{gaze:'k'},k:{gaze:'page',emotion:'neutral',handTarget:grip('page','right',[0,34])},c:{gaze:'k',emotion:'nervous'},d:{gaze:'k'},u:{gaze:'k'}},
    closeC2:{c:{gaze:'camera',emotion:'nervous'}},closeK:{k:{gaze:'camera',emotion:'warm'}},
    work4:{m:{gaze:'k'},k:{gaze:'toilet'},c:{gaze:'toilet',emotion:'nervous'},d:{gaze:'toilet'},u:{gaze:'c'}},
    window:{c:{gaze:'none',emotion:'exhausted'},k:{gaze:'c',emotion:'warm'}},closeK2:{k:{gaze:'camera',emotion:'excited'}},closeC3:{c:{gaze:'camera',emotion:'suspicious'}},
    green:{d:{gaze:'k',handTarget:grip('hose','right',[0,20])},k:{gaze:'hose',emotion:'warm'}},
    plumb:{m:{gaze:'k',handTarget:reach(930,250)},k:{gaze:'toilet'},c:{gaze:'k',emotion:'confident'},d:{gaze:'k'},u:{gaze:'c'}},closeK3:{k:{gaze:'camera',emotion:'confident'}},
    flush:{m:{gaze:'toilet'},k:{gaze:'toilet'},c:{gaze:'toilet',emotion:'nervous'},d:{gaze:'toilet'},u:{gaze:'toilet'}},
    leaning:{d:{gaze:'camera'}},plumb2:{m:{gaze:'k'},k:{gaze:'c',emotion:'warm'},c:{gaze:'k',emotion:'shy'},d:{gaze:'k'},u:{gaze:'k'}},
    hum:{m:{gaze:'none'},k:{gaze:'none',emotion:'warm'},d:{gaze:'none'},u:{gaze:'none'}},
    closeC4:{c:{gaze:'camera',emotion:'shy'}},
    mod3:{m:{gaze:'c',emotion:'warm'},k:{gaze:'c',emotion:'warm'},c:{gaze:'k',emotion:'neutral'},u:{gaze:'c'}},
    tagA:{m:{gaze:'page',emotion:'warm'},k:{gaze:'page',emotion:'warm',handTarget:grip('page','left',[0,34])}},tagB:{m:{gaze:'planet'},k:{gaze:'planet'}}
  },
  stance:{alarm:{u:'hands-up'},loo:{c:'arms-folded',d:'hold-low'},work:{c:'arms-folded',d:'hold-low'},respect:{},work2:{c:'arms-folded'},work3:{c:'arms-folded',d:'hold-low'},after:{d:'hold-low'},work4:{c:'hold-low',d:'hold-low'},plumb:{c:'arms-folded'},plumb2:{c:'hold-low',d:'hold-low'},hum:{m:'hold-low',k:'hold-low',d:'hold-low'},ground:{p:'carry'},ground2:{p:'carry'},ground3:{p:'carry'},ground4:{p:'carry'},push:{m:'carry'},chain:{c:'carry'},law:{m:'float-flail'},flush:{m:'float-flail',k:'float-flail',c:'float-flail',d:'float'}},
  overlays:at=>[
    {type:'lower-third',start:at.open+.5,duration:2.4,title:'Halcyon, day nine',detail:'Crew: four. Toilets: one.'},
    {type:'lower-third',start:at.loo+.3,duration:2.3,title:'The Dignity Assembly',detail:'It is a toilet. It took a committee.'},
    {type:'lower-third',start:at.ground+.4,duration:2.8,title:'Halcyon Ground Control',detail:'400 km below, and very supportive'},
    {type:'lower-third',start:at.gurgle2+.2,duration:2.4,title:'Acting Commander Kyle',detail:'51 minutes remaining'},
    {type:'lower-third',start:at.corner+.4,duration:3.6,title:'Station botanist',detail:'Made a chart. Has been asked to take it down.'}
  ],
  sound:(at,{q,bed})=>{
    const M=(r,a,b,g,o={})=>bed(r,a,b,g*1.15,'music',{fadeOut:.12,...o}),hit=(r,t,g,d,o={})=>q(r,t,{gain:g,duration:d,...o}),sting=(r,t,g,d)=>q(r,t,{kind:'music',gain:g,duration:d});
    // Room tone: the hull all the way through, Ground's consoles whenever we are down there.
    bed('sub_hull_hum',0,at.title+.2,.75);bed('sub_hull_hum',at.titleEnd-.2,at.spinEnd,.65,'ambience',{fadeOut:.1});
    for(const k of ['ground','cover','command','steps','vote','dignity','hum2'])bed('amb_office',at[k],{cover:at.test,command:at.badge,steps:at.work2}[k]??at[k+'End'],.6,'ambience',{fadeIn:.05,fadeOut:.1});
    // Cold open
    M('music_mystery_pizzicato',.3,at.hide,.85);M('music_mystery_pizzicato',at.hideEnd,at.gurgle,.85);
    hit('clipboard_clack',at.open+.6,.35,.5);hit('fabric_rustle',at.hide+.6,.5,.9);
    hit('fridge_groan',at.gurgle+.2,.42,2.4,{fadeOut:.3});hit('hull_groan',at.gurgle+.9,.25,1.8,{fadeOut:.3});hit('whoosh_slow',at.lind,.3,1.5);
    hit('klaxon_alarm',at.alarm,.32,2.4,{fadeOut:.4});M('music_suspense_pulse',at.alarm+.4,at.men,.6);
    sting('music_fanfare_short',at.men+.35,.5,2.2);hit('whoosh_fast',at.men+.2,.3,.6);sting('music_jazz_sting',at.title,.65,2.6);
    // Act one
    hit('clipboard_clack',at.loo+.5,.45,.5);M('music_mystery_pizzicato',at.loo+1,at.ground,.7);
    hit('radio_squelch',at.ground,.3,.9);hit('book_drop',at.cover+.05,.5,.8);hit('paper_rustle',at.coverEnd,.4,1.4);
    M('music_suspense_pulse',at.test,at.q1,.5);for(const t of [1,2.4,3.75])hit('gameshow_buzzer',at.q1+t,.2,.45,{fadeOut:.1});
    hit('gameshow_correct',at.correct+.1,.4,1.4);hit('radio_squelch',at.command,.25,.9);sting('music_fanfare_short',at.command+.9,.35,2.2);
    hit('commercial_pop',at.badge+.05,.5,.35);hit('clipboard_clack',at.badgeEnd+.3,.4,.5);
    M('music_warm_pad',at.sir+1.4,at.two+.8,.85);hit('commercial_pop',at.two+.85,.55,.35);sting('music_comedy_punctuation',at.stare+.9,.45,1.2);
    M('music_mystery_pizzicato',at.corner,at.cornerEnd-.4,.6);hit('hull_groan',at.cornerEnd+.2,.25,1.4,{fadeOut:.4});
    // Act two
    hit('fridge_groan',at.gurgle2+.2,.5,2.4,{fadeOut:.3});hit('water_slosh',at.gurgle2,.35,2.6,{fadeOut:.4});M('music_mystery_pizzicato',at.gurgle2End,at.respect,.6);
    sting('music_romantic_swell',at.respect+.3,.45,3.4);
    hit('radio_squelch',at.steps,.25,.9);for(const t of [1.7,5.1])hit('paper_rustle',at.steps+t,.45,1.4);
    M('music_mystery_pizzicato',at.work2,at.plunger,.75);hit('whoosh_fast',at.plunger+.05,.4,.6);hit('commercial_pop',at.plunger+.1,.5,.35);
    sting('music_fanfare_short',at.flag+.1,.4,2.2);
    hit('fabric_rustle',at.push+.2,.4,.9);hit('cork_pop',at.pushEnd,.45,.45);hit('whoosh_fast',at.fly+.15,.38,.6);hit('impact_crash',at.fly+1.35,.4,1.8);hit('pot_clatter',at.fly+1.8,.3,1.3,{fadeOut:.3});
    M('music_mystery_pizzicato',at.law,at.ankles,.6);M('music_suspense_pulse',at.chain,at.pop,.75);hit('fabric_rustle',at.chain+.8,.4,.9);hit('riser_short',at.pop-1.55,.35,1.6);
    hit('cork_pop',at.pop+.08,.55,.45);hit('water_splash',at.pop+.1,.25,1.2);hit('paper_rustle',at.pop+.4,.5,1.4);hit('paper_rustle',at.letter,.4,1.4);
    M('music_warm_pad',at.letter+.8,at.fearEnd,.8,{fadeOut:.3});M('music_warm_pad',at.paper+.9,at.hit,.8,{fadeOut:.4});
    // Act three
    hit('light_switch',at.clunk+.15,.6,.25);hit('impact_metal_clang',at.clunk+.3,.35,1.4,{fadeOut:.4});hit('sparkler_fizzle',at.clunk+.4,.35,1.7,{fadeOut:.4});
    hit('sonar_ping',at.drifting+.3,.35,3);M('music_warm_pad',at.drifting,at.driftingEnd,.55);
    M('music_warm_pad',at.window,at.big,.9);hit('sub_drop',at.big+.1,.3,1.8);hit('riser_long',at.using-.2,.35,4);
    M('music_news_bed',at.green,at.vote,.7);M('music_suspense_pulse',at.order,at.word,.85);hit('light_switch',at.word+1.6,.5,.25);
    hit('whoosh_slow',at.flush,.42,1.5);hit('wind_storm',at.flush,.3,2.1,{fadeOut:.2});hit('impact_boom',at.flush+.5,.13,2);hit('water_blast',at.flush+.2,.16,1.9,{fadeOut:.3});hit('microwave_ding',at.flush+2.05,.6,1);
    hit('crowd_applause_large',at.dignity+1.1,.4,2.6,{fadeOut:.4});hit('crowd_cheer',at.dignity+1.1,.35,2.4,{fadeOut:.3});sting('music_fanfare_short',at.dignity+1,.5,2.2);
    hit('hull_groan',at.leaning+.9,.5,2.2,{fadeOut:.4});M('music_mystery_pizzicato',at.manners,at.hum,.7);
    hit('hold_music',at.hum,.8,at.hum2End-at.hum,{kind:'music',fadeOut:.1});
    M('music_warm_pad',at.thanks,at.incident+1.8,.85);sting('music_comedy_punctuation',at.incident+2,.4,1);
    // Tag
    M('music_warm_pad',at.tag,at.letter2,.8);sting('music_romantic_swell',at.letter2+.2,.6,5);
    for(const t of [at.tag+.4,at.roll+.9,at.roll+5.9])hit('whoosh_slow',t,.45,1.5);
    M('music_mystery_pizzicato',at.roll+1.4,at.spin+4.2,.8);hit('dishwasher_steam',at.spin,.3,2.6);hit('hull_groan',at.spin+2.6,.45,2.8,{fadeOut:.5});
  }
});
export default make;
