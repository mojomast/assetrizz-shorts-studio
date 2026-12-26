// AFTER THE BELL, tale one: "Last Return". A closed library is still taking returns,
// and it cannot shut until the one book still out comes home.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,dusk,night,grip} from '../kit.mjs';

const wide=cam(640,360,1,640,364,1.06),CU=cam(640,330,1.25,640,326,1.36),ins=cam(640,360,1,640,352,1.1);
const jC=cam(540,384,1.72),vC=cam(770,384,1.72),two=cam(655,384,1.45),mC=cam(898,384,1.72),pC=cam(385,384,1.7);
const cold=[
  ['study',null,2.6,'',cam(640,360,1,640,372,1.12),{label:'open'}],
  ['study','h',3,"Oh, good. You're still up.",cam(640,384,1.45,640,384,1.6),{label:'hello'}],
  ['study','h',4,'I collect things that are still out. Keys. Promises. Books.',cam(640,384,1.6)],
  ['hClose','h',4,'The Alder Street Library closed in March. It was very thorough.',CU],
  ['hClose','h',3,'Only, nobody told the return slot.',CU,{label:'told'}],
  ['ext',null,2.6,'',cam(640,360,1.12,640,350,1.22),{label:'ext'}],
  ['foyer','v',3.6,'Chains on the doors. Power off. One signature and we go home.',two,{label:'chains'}],
  ['foyer','j',3.4,'"I certify the building is empty of all council stock."',jC,{label:'certify'}],
  ['drop',null,3,'',cam(640,360,1,640,366,1.14),{label:'thunk'}],
  ['foyer','j',1.8,'...Dev.',jC,{label:'dev'}],
  ['foyer','v',2.4,'Pigeon.',vC],
  ['foyer','j',2.4,'A pigeon with a library card?',jC],
  ['drop',null,2.6,'',cam(640,366,1.14,640,372,1.24),{label:'thunk2'}],
  ['foyer','v',2.8,'Two pigeons. Sharing one card.',vC],
  ['due',null,4,'',ins,{label:'due'}],
  ['title',null,5,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['stacks',null,3,'',wide,{label:'stacks'}],
  ['stacks','j',3.6,'Every shelf is bare. I counted them on Monday. Zero books.',jC],
  ['stacks','v',3,'Then somebody is posting them in from outside.',vC],
  ['stacks','j',3.2,'The stamp inside says today. Who stamped it?',jC,{label:'stampQ'}],
  ['stacks',null,2.4,'',cam(640,360,1,640,356,1.06),{label:'lamp1'}],
  ['stacks','v',2.4,'Did you just turn a lamp on?',vC],
  ['stacks','j',2,'You said the power was off.',jC],
  ['stacks','v',2.2,'It is VERY off.',vC,{label:'veryoff'}],
  ['stacks',null,2.4,'',cam(640,360,1.06),{label:'lamp2'}],
  ['harrow','m',2.4,'Quiet, please.',mC,{label:'harrow'}],
  ['harrow','v',2,'Yes. Sorry.',cam(610,384,1.7)],
  ['harrow','v',2.6,'...Why did I say sorry? Who is that?',cam(610,384,1.7),{label:'who'}],
  ['harrow','m',3,'Miss Harrow. Head librarian. We are closing shortly.',mC],
  ['harrow','j',3,'You closed in March. I have the paperwork.',cam(430,384,1.7),{perf:{j:'present'}}],
  ['harrow','m',3,'You have a form. I have not rung the bell.',mC],
  ['harrow','j',1.8,'Then ring it.',cam(430,384,1.7)],
  ['harrow','m',3.6,'Not while a book is out. That is the whole of the rule.',mC,{label:'rule'}],
  ['harrow','v',2.6,"Or what? You'll fine us?",cam(610,384,1.7)],
  ['harrow','m',3.6,'Or nobody leaves until closing. And closing waits for the bell.',cam(895,384,1.66,895,382,1.78),{label:'orwhat'}],
  ['doors',null,3,'',cam(640,360,1,640,350,1.14),{label:'doors'}],
  ['doors','v',3,"My key's in the lock. The lock won't admit it.",cam(720,384,1.5),{label:'key'}],
  ['hClose','h',3.4,'Some doors are locked. These ones are merely open later.',CU,{label:'h1'}]
];
const act2=[
  ['page',null,3.4,'',cam(640,366,1.04,540,376,1.3),{label:'page'}],
  ['page','v',2.4,"June. There's a see-through boy.",vC],
  ['page','m',3,"That is Page. He's my page.",mC],
  ['page','p',3,'I bring them home. From under beds. From attics.',pC,{label:'bring'}],
  ['page','p',3,'One was in a canoe. That took a while.',pC],
  ['page','j',2.6,'So bring the last one, and we can all go.',jC],
  ['page','p',3.6,"I can't. I don't take a book from someone who's still reading it.",pC,{label:'cant'}],
  ['page','v',2.6,'Still reading? How long has it been out?',vC],
  ['ledger',null,4.6,'',ins,{label:'ledger'}],
  ['jClose','j',3,"...That's my name.",CU,{label:'mine'}],
  ['jClose','j',2.6,'I was eight.',CU],
  ['page','v',3,"Great! Mystery solved. Where'd you lose it?",vC],
  ['bag','j',3,"I didn't.",cam(540,384,1.72,540,382,1.82),{label:'bag'}],
  ['bag',null,3.4,'',cam(590,390,1.45),{label:'reveal'}],
  ['bag','v',2.6,'You carry that around?',vC],
  ['bag','j',2.8,"It's been in every bag I've ever had.",jC],
  ['bag','m',3,'Eight thousand days overdue. Nicely kept.',mC,{label:'kept'}],
  ['bag','v',2.6,"Then hand it over. She's right there.",vC],
  ['bag','j',2,'No.',jC,{label:'no',perf:{j:'argue'}}],
  ['lampsOut',null,3,'',wide,{label:'dim'}],
  ['nook','j',3.4,'My dad read it to me here. A chapter every Saturday.',cam(520,384,1.62),{label:'dad'}],
  ['nook','j',3.4,'He took a job up north before the last one.',cam(520,384,1.66,520,382,1.76)],
  ['nook','j',3.6,'He said, "Keep our place. We\'ll finish it next time."',cam(520,384,1.76)],
  ['nook','v',2,'...Was there a next time?',cam(770,384,1.72),{label:'next'}],
  ['nook','j',3,'There were phone calls. Never a Saturday.',cam(520,384,1.76)],
  ['jNook','j',3.4,"If I finish it without him, then that's finished too.",CU,{label:'finished'}]
];
const act3=[
  ['nook',null,2.4,'',cam(640,372,1.12),{label:'quiet'}],
  ['nook','m',3,'I can wait, you know. I am extremely good at it.',mC,{label:'wait'}],
  ['nook','m',3,"He can't. He has been carrying books for years.",mC],
  ['nook','p',2.6,"It's all right. I like the heavy ones.",pC],
  ['nook','v',2.4,"Budge up. I'm staying.",cam(770,384,1.65),{label:'budge'}],
  ['nook','j',2,'You hate this.',cam(520,384,1.7)],
  ['nook','v',3.6,"I hate it a lot. I also want to know what's in the lighthouse.",cam(770,384,1.65)],
  ['read','j',3.6,'"Chapter twelve. The lamp had been dark for a year."',jC,{label:'read'}],
  ['read','j',3.6,'"Still the keeper\'s girl climbed the stairs each night."',cam(540,382,1.78)],
  ['study',null,2.4,'',cam(640,384,1.45),{label:'hush'}],
  ['study','h',3.4,"I won't repeat the middle. It isn't mine.",cam(640,384,1.6),{label:'h2'}],
  ['read','j',3.6,'"\'You\'re late,\' said the keeper. \'I kept the place.\'"',jC,{label:'late'}],
  ['read',null,3,'',cam(770,384,1.72),{label:'devcry'}],
  ['read','v',2.4,"It's dust. Shut up. It's dust.",vC],
  ['read','j',2.6,'"And that is the end."',cam(540,382,1.72,540,380,1.82),{label:'end'}],
  ['stampIt',null,3.4,'',cam(640,360,1.12,640,356,1),{label:'stamp'}],
  ['bell',null,3.6,'',cam(640,366,1,640,376,1.18),{label:'ring'}],
  ['bell','m',3.4,'The library is now closed. Thank you for using it.',mC,{label:'closed'}],
  ['bell','p',2.4,'Night, June. Good book?',pC],
  ['bell','j',2,'Really good.',jC],
  ['gone',null,3.8,'',wide,{label:'gone'}]
];
const tag=[
  ['outside','v',2.8,'Sign it. Empty. Nobody would believe the rest.',two,{label:'outside'}],
  ['outside','j',2.6,"I'm going to ring my dad.",jC,{label:'ring2'}],
  ['slip',null,3.4,'',ins,{label:'slip'}],
  ['outside','v',2.4,'...June? Which one is the slot?',vC,{label:'slot'}],
  ['hClose','h',3.6,'Now then. Have a look under your bed.',CU,{label:'you'}],
  ['study',null,3,'',cam(640,372,1.12,640,360,1),{label:'snuff'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,57],[act1,72],[act2,87],[act3,63],[tag,21]];

function scenes(at){
  const sc=(id,name,backdrop,placements=[],props=[])=>({id,name,...dusk,backdrop,placements,props});
  const J=(x=540,o={})=>put('j',x,700,1.04,{z:501,...o}),V_=(x=770,o={})=>put('v',x,702,1.04,{z:502,...o});
  const M=(x=895,o={})=>put('m',x,694,1.03,{z:503,...o}),Pg=(x=385,o={})=>put('p',x,686,.94,{z:499,...o});
  const clip=prop('clip',W.clipboard(),-66,-196,830,{ownerId:'j'});
  const torch=prop('torch',W.torch(),86,-188,830,{ownerId:'v'});
  const tale=prop('tale',W.heldBook(),70,-240,840,{ownerId:'j',scale:.8});
  const pile=[prop('bk1',W.book(),362,690,400),prop('bk2',W.book('#1f4a3f'),398,668,401,{rotation:-9})];
  const lamps=(a,b)=>[
    prop('lampL0',W.lamp(false),150,610,300,{end:a}),prop('lampL1',W.lamp(true),150,610,301,{start:a}),
    prop('lampR0',W.lamp(false),1130,610,300,{end:b}),prop('lampR1',W.lamp(true),1130,610,301,{start:b})];
  const nookLamp=prop('nlamp',W.lamp(true),200,640,300);
  return [
    sc('study','Mrs. Vellum',W.study(),[put('h',640,700,1.04,{z:500})]),
    sc('hClose','Mrs. Vellum, close',W.study(),[put('h',640,1130,2.4,{z:500})]),
    {id:'ext',name:'Alder Street',...night,backdrop:W.street(),placements:[],props:[]},
    sc('foyer','The foyer',W.foyer(),[J(),V_()],[clip,torch,...pile.map((p,i)=>({...p,start:i?at.thunk2+.5:at.thunk+.6}))]),
    sc('drop','The return slot',W.slot(),[],[
      prop('fall1',W.book(),640,230,40,{scale:2.6,start:at.thunk+.5,end:at.thunk2,path:[{at:at.thunk+.5,x:640,y:235},{at:at.thunk+1.2,x:640,y:640}]}),
      prop('rest1',W.book(),590,640,39,{scale:2.6,start:at.thunk2,rotation:6}),
      prop('fall2',W.book('#1f4a3f'),650,230,41,{scale:2.6,start:at.thunk2+.5,path:[{at:at.thunk2+.5,x:650,y:235},{at:at.thunk2+1.2,x:690,y:580}]})]),
    sc('due','Date due',W.card([['ALDER STREET LIBRARY',30,'#1f4a3f'],['DATE DUE',56],['14 APR 1997',30,'#7b7460'],['2 SEP 2011',30,'#7b7460'],['TONIGHT',70,'#a3241d']])),
    sc('title','Title card',W.title('Tale one: Last Return')),
    sc('stacks','The stacks',W.stacks(),[J(),V_()],[clip,torch,...lamps(at.lamp1+.6,at.lamp2+.5),prop('found',W.book(),640,690,420)]),
    sc('harrow','Miss Harrow',W.stacks(),[J(420),V_(625),M()],[torch,clip,...lamps(at.stacks,at.stacks),prop('issue',W.desk(),960,704,800,{scale:.85})]),
    sc('doors','The doors',W.foyer(),[V_(720)],[prop('key',W.torch(),86,-188,830,{ownerId:'v'}),...pile,prop('bk3',W.book('#8a6a2f'),360,644,402,{rotation:7})]),
    sc('page','The page',W.stacks(),[Pg(385,{path:[{at:at.page,x:150,y:686},{at:at.page+2.8,x:385,y:686}]}),J(),V_(),M()],[
      torch,clip,...lamps(at.stacks,at.stacks),prop('carry1',W.book('#8a6a2f'),10,-200,830,{ownerId:'p'}),prop('carry2',W.book('#1f4a3f'),14,-224,831,{ownerId:'p',rotation:5})]),
    sc('ledger','The register',W.card([['STILL OUT:  1',34,'#1f4a3f'],['The Lighthouse at Low Water',44],['Borrowed: a Saturday in June',30],['Borrower:  J. ADAIR',50,'#a3241d'],['Age at issue:  8',30]])),
    sc('jClose','June, close',W.stacks(),[put('j',640,1130,2.4,{z:500})]),
    sc('bag','The book',W.stacks(),[J(),V_(),M()],[...lamps(at.stacks,at.stacks),torch,tale]),
    sc('lampsOut','The lamps go down',W.stacks(),[J(),V_(),M(),Pg()],[...lamps(at.stacks,at.stacks),tale]),
    sc('nook','Story corner',W.nook(),[Pg(385),J(520),V_(770),M()],[tale,nookLamp]),
    sc('jNook','June, by the lighthouse',W.nook(),[put('j',640,1130,2.4,{z:500})]),
    sc('read','Chapter twelve',W.nook(),[J(),V_()],[prop('open',W.openBook(),10,-222,840,{ownerId:'j'}),nookLamp,prop('w1',W.wisp(),300,300,200,{path:[{at:at.read,x:300,y:330},{at:at.end+2,x:390,y:220}]}),prop('w2',W.wisp(),960,250,200,{scale:.7,path:[{at:at.read,x:960,y:290},{at:at.end+2,x:900,y:180}]})]),
    sc('stampIt','Returned',W.card([['ALDER STREET LIBRARY',30,'#1f4a3f'],['The Lighthouse at Low Water',40],['J. ADAIR',36],['Read to the end.',30,'#7b7460']]),[],[
      prop('mark',W.stampMark(),640,452,40,{start:at.stamp+.9}),
      prop('stamper',W.stamper(),640,190,60,{scale:2.6,end:at.stamp+1.5,path:[{at:at.stamp+.8,x:640,y:425},{at:at.stamp+1.1,x:640,y:425},{at:at.stamp+1.5,x:980,y:180}]})]),
    sc('bell','The closing bell',W.nook(),[Pg(385),J(540),M()],[prop('hbell',W.handbell(),84,-190,830,{ownerId:'m'}),nookLamp]),
    sc('gone','Closed',W.nook(),[J(),V_()],[torch,prop('open2',W.openBook(),640,688,400),prop('nlampOff',W.lamp(false),200,640,300),prop('w3',W.wisp(),640,400,200,{scale:1.4,path:[{at:at.gone+.6,x:640,y:420},{at:at.gone+3.4,x:640,y:140}]})]),
    {id:'outside',name:'Outside',...night,backdrop:W.street(),placements:[J(),V_()],props:[clip,prop('slipP',W.clipboard(),86,-190,830,{ownerId:'v',start:at.slip})]},
    sc('slip','An old slip',W.card([['OVERDUE NOTICE  (found in coat)',30,'#1f4a3f'],['D. OKORO, age 6',44],['1 x BIG BOOK OF DIGGERS',44],['DUE:  TONIGHT',62,'#a3241d']])),
    {id:'black',name:'Black',...night,backdrop:black(),placements:[],props:[]}
  ];
}

const hand=(p,side='right',o=[0,0])=>({handTarget:grip(p,side,o)});
const clipH=hand('clip','left',[0,10]),torchH=hand('torch','right',[-8,0]),taleH=hand('tale','right',[0,10]);
const looks={
  study:{h:{gaze:'camera',emotion:'warm'}},hClose:{h:{gaze:'camera',emotion:'warm'}},
  foyer:{j:{gaze:'v',...clipH},v:{gaze:'j',...torchH}},
  stacks:{j:{gaze:'v',emotion:'suspicious',...clipH},v:{gaze:'j',emotion:'nervous',...torchH}},
  harrow:{j:{gaze:'m',emotion:'confident',...clipH},v:{gaze:'m',emotion:'nervous',...torchH},m:{gaze:'j',emotion:'deadpan'}},
  doors:{v:{gaze:'camera',emotion:'nervous',...hand('key','right',[-8,0])}},
  page:{p:{gaze:'j',...hand('carry1','right',[0,30])},j:{gaze:'p',...clipH},v:{gaze:'p',emotion:'nervous',...torchH},m:{gaze:'j'}},
  jClose:{j:{gaze:'camera',emotion:'shy'}},jNook:{j:{gaze:'none',emotion:'shy'}},
  bag:{j:{gaze:'v',emotion:'shy',...taleH},v:{gaze:'tale',...torchH},m:{gaze:'tale'}},
  lampsOut:{j:{gaze:'none',emotion:'nervous',...taleH},v:{gaze:'j'},m:{gaze:'j'},p:{gaze:'j'}},
  nook:{j:{gaze:'v',emotion:'shy',...taleH},v:{gaze:'j',emotion:'warm'},m:{gaze:'j',emotion:'warm'},p:{gaze:'j'}},
  read:{j:{gaze:'open',emotion:'warm',handTarget:grip('open','right',[36,58])},v:{gaze:'j',emotion:'warm'}},
  bell:{p:{gaze:'j',emotion:'warm'},j:{gaze:'p',emotion:'warm'},m:{gaze:'j',emotion:'warm',...hand('hbell','right',[0,0])}},
  gone:{j:{gaze:'none',emotion:'warm'},v:{gaze:'j',emotion:'shy',...torchH}},
  outside:{j:{gaze:'v',emotion:'warm',...clipH},v:{gaze:'j',emotion:'warm'}}
};

const make=()=>show.build({
  number:1,name:'Last Return',brief:'A closed library will not shut until its last book comes home.',acts,looks,scenes,
  overlays:at=>[
    {type:'lower-third',start:at.open+.5,duration:3.6,title:'Mrs. Vellum',detail:'Collector of things still out'},
    {type:'lower-third',start:at.ext+.2,duration:2.4,title:'Alder Street Library',detail:'Closed since March'}
  ],
  sound(at,{q,bed}){
    bed('wind_breeze',0,at.chains,.6);bed('music_mystery_pizzicato',0,at.ext,.75,'music',{fadeOut:.4});
    bed('amb_studio_room',at.chains,at.title,.75);bed('music_warm_pad',at.chains,at.thunk,.5,'music',{fadeOut:.1});
    q('book_drop',at.thunk+1.1,{gain:.55});bed('music_suspense_pulse',at.dev,at.thunk2,.45,'music',{fadeOut:.1});
    q('book_drop',at.thunk2+1.1,{gain:.55});q('paper_rustle',at.due,{gain:.4});bed('music_suspense_pulse',at.due,at.title,.55,'music',{fadeOut:.1});
    q('music_suspense_stab',at.due+2.4,{kind:'music',gain:.35});
    q('music_jazz_sting',at.title+.2,{kind:'music',gain:.6});q('impact_metal_clang',at.title+2.4,{gain:.18});
    bed('amb_studio_room',at.title,at.hush,.7);bed('music_mystery_pizzicato',at.stacks,at.lamp1,.7,'music',{fadeOut:.1});
    q('light_switch',at.lamp1+.6,{gain:.55});q('light_switch',at.lamp2+.5,{gain:.55});
    bed('music_suspense_pulse',at.lamp1,at.harrow,.5,'music',{fadeOut:.1});
    bed('music_mystery_pizzicato',at.who,at.orwhat,.65,'music',{fadeOut:.2});bed('music_suspense_pulse',at.orwhat,at.h1,.5,'music',{fadeOut:.2});
    q('door_locked_rattle',at.doors+.6,{gain:.5});q('door_locked_rattle',at.key+.4,{gain:.3});
    bed('music_mystery_pizzicato',at.h1,at.page,.7,'music',{fadeOut:.2});q('reverse_swell',at.page,{gain:.3});
    bed('music_warm_pad',at.page,at.ledger,.6,'music',{fadeOut:.2});q('paper_rustle',at.ledger,{gain:.45});
    bed('music_suspense_pulse',at.ledger,at.bag,.45,'music',{fadeOut:.2});q('fabric_rustle',at.bag+1,{gain:.45});
    bed('music_warm_pad',at.reveal,at.dim,.7,'music',{fadeOut:.2});bed('wind_storm',at.dim,at.dad,.35);q('light_switch',at.dim+.8,{gain:.5});
    bed('music_warm_pad',at.dad,at.hush,.8,'music',{fadeOut:.5});q('fabric_rustle',at.budge,{gain:.4});q('paper_rustle',at.read,{gain:.4});
    bed('wind_breeze',at.hush,at.late,.65);bed('music_romantic_swell',at.hush,at.late,.5,'music',{fadeOut:.4});
    bed('amb_studio_room',at.late,at.gone,.7);bed('music_warm_pad',at.late,at.stamp,.8,'music',{fadeOut:.2});
    q('impact_thud',at.stamp+.82,{gain:.45});bed('music_warm_pad',at.stamp+1,at.gone,.55,'music',{fadeOut:.4});
    for(let i=0;i<3;i++)q('glass_clink',at.ring+.4+i*.9,{gain:.55});
    bed('wind_breeze',at.gone,at.you,.7);q('commercial_sparkle',at.gone+.8,{gain:.25});
    bed('music_mystery_pizzicato',at.outside,at.slip,.6,'music',{fadeOut:.2});bed('music_suspense_pulse',at.slip,at.you,.5,'music',{fadeOut:.1});
    q('paper_rustle',at.slip,{gain:.4});q('book_drop',at.slot+2,{gain:.45});
    bed('amb_studio_room',at.you,at.black,.7);bed('music_mystery_pizzicato',at.you,at.black,.75,'music',{fadeOut:.4});
    q('music_suspense_stab',at.snuff+.8,{kind:'music',gain:.25});bed('wind_breeze',at.black,at.end,.4);
  }
});
export default make;
