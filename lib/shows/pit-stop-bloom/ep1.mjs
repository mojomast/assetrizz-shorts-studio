// PIT STOP BLOOM, episode one: "Due Back". A bookmobile has to start once, and the
// one man who can wire it has a reason not to.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,day,dusk,night,grip} from '../kit.mjs';

const CU=cam(640,330,1.25,640,326,1.36);
const one=x=>cam(x,384,1.72),two=(x,z=1.5)=>cam(x,384,z),wide=cam(640,360,1,640,366,1.06);
const A=one(400),Ta=one(220),I=one(580),H=one(730),vanIn=cam(1010,470,1.45,1020,465,1.65);
const cold=[
  ['ext',null,3.4,'',cam(640,360,1.1,560,350,1.02),{label:'ext'}],
  ['ext','j',3,'Delivery. One van. It did not come quietly.',one(780),{label:'hello'}],
  ['ext','a',2,"It doesn't run, Junie.",one(420)],
  ['ext','j',3,'It ran downhill. Once. Toward the bakery.',one(780)],
  ['ext','t',2.6,"Oh, she's HORRIBLE. Can we keep her?",one(240)],
  ['ext','a',2.4,'We never keep them, Tali.',two(330,1.6)],
  ['ext','h',2.6,'She is mine. Her name is Clementine.',one(600),{label:'halina'}],
  ['ext','a',2.6,'And what do you need Clementine to do?',one(420)],
  ['ext','h',2.4,'Start. One time. On Saturday.',one(600)],
  ['ext','t',1.8,'And after Saturday?',one(240)],
  ['ext','h',2.2,'After Saturday, the scrap man.',one(600),{label:'scrap'}],
  ['closeA','a',2.8,"...We don't fix things for one morning.",CU],
  ['closeH','h',2.8,'Then fix it for one morning, badly.',CU],
  ['bay','a',2.8,'Sit. Tea first. Money is an afterwards thing.',wide,{label:'inbay'}],
  ['bay','i',2.6,'Who left a bread truck in my bay?',I,{label:'idris'}],
  ['bay','h',2.2,'Not bread. Books.',H],
  ['side',null,3,'',cam(640,360,1,640,350,1.14),{label:'side'}],
  ['closeI','i',2.8,'...Stop number nine.',CU,{label:'nine'}],
  ['bay','t',2,"What's stop number nine?",Ta],
  ['bay','i',2.8,'Nothing. I am not touching that van.',I,{label:'refuse'}],
  ['title',null,4.2,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['bay','a',3,'House rule. Before the engine, we learn the car.',A,{label:'rule'}],
  ['bay','t',2.4,"I've learned it. It's rust with opinions.",Ta],
  ['bay','a',1.8,'What was she for?',cam(720,400,1.25,780,410,1.3)],
  ['bay','h',3.4,'Thirty-one years. Nineteen farm stops.',cam(860,420,1.4,880,420,1.5)],
  ['bay','h',3,'When the road flooded, I walked the books in.',H,{label:'walked'}],
  ['bay','t',2.4,'You WALKED? With encyclopedias?',Ta],
  ['bay','h',2.8,'Only A through F. The rest could wait.',H],
  ['bay','a',1.8,'And why Saturday?',A],
  ['bay','h',3,'I move to my daughter. Nine hundred miles.',H],
  ['closeH','h',3.2,'I arrived here driving. I want to leave driving.',CU],
  ['bay','t',2.4,"You'll DRIVE her nine hundred miles?",Ta],
  ['bay','h',3,'To the end of the street. Then I am sensible.',H],
  ['engine',null,3.8,'',cam(640,360,1,760,400,1.3),{label:'engine'}],
  ['sheet',null,4.4,'',cam(640,360,1,640,352,1.1),{label:'sheet'}],
  ['bay','a',2.8,'Fuel is mine. Tali, floor and panels.',wide,{label:'jobs'}],
  ['bay','t',2.8,'Welding! Something on fire ON PURPOSE.',Ta,{perf:{t:'celebrate'}}],
  ['bay','a',1.8,'Electrics is Idris.',two(490,1.4)],
  ['bay','i',1.8,'Idris is busy.',I,{label:'busy'}],
  ['bay','t',2.8,"You're holding one wrench and looking at it.",two(400,1.5)],
  ['bay','i',1.8,"It's a busy wrench.",I],
  ['bay','a',2.8,'You have never refused a wiring job.',two(490,1.65)],
  ['bay','i',1.8,"Then I'm due.",I,{label:'due'}],
  ['tCut','t',3.6,'That man once rewired a hearse for disco lights.',cam(640,360,1,640,360,1.06),{label:'tCut'}],
  ['tCut','t',3,"So something's up. I'll be very subtle.",cam(640,362,1.1)],
  ['tCut',null,1.6,'',cam(640,362,1.14)],
  ['bay','t',2.4,'DID YOU CRASH THIS VAN?',two(400,1.5),{label:'subtle',perf:{t:'argue'}}],
  ['bay','i',1.4,'No.',I],
  ['bay','t',2,'Did you LOVE this van?',Ta],
  ['closeI','i',2.6,'...Go and weld something.',CU]
];
const act2=[
  ['weld',null,3.6,'',cam(640,370,1.12,700,380,1.3),{label:'weld'}],
  ['weld','a',2.4,'Tuesday. Floor is in.',one(420)],
  ['weld','t',3.6,"I welded my bootlace to it. She has part of me now.",one(660),{label:'lace'}],
  ['weld','a',2.6,'Wednesday. Fuel runs clean.',one(420),{label:'wed'}],
  ['weld','h',2.4,'Is there anything I can do?',one(260)],
  ['weld','a',2.6,'Tell us what colour she was.',one(420)],
  ['closeH','h',3,'The colour of the first week of spring.',CU,{label:'spring'}],
  ['weld','t',2.4,'Is that a code? I need a code.',one(660)],
  ['weld','h',1.8,'Butter.',one(260)],
  ['weld','t',2,'Butter I can DO.',one(660),{label:'butter',perf:{t:'celebrate'}}],
  ['late',null,3.6,'',cam(640,360,1,700,390,1.3),{label:'late'}],
  ['late','a',2.4,'Busy wrench all finished?',one(440),{label:'caught'}],
  ['late','i',3,'Somebody was going to wire her wrong.',one(660)],
  ['late','a',1.8,'Somebody was me.',one(440)],
  ['late','i',1.6,'Exactly.',one(660)],
  ['late','a',2.4,'Who was at stop nine, Idris?',two(550,1.55),{label:'ask'}],
  ['late',null,2,'',two(550,1.6)],
  ['late','i',3,'A boy. Ten. Six weeks in the country.',one(660),{label:'boy'}],
  ['late','i',3.2,"He had about forty words. Most of them were 'no'.",one(660)],
  ['late','i',2.8,'Friday, a yellow van stops at his gate.',cam(660,384,1.6,660,382,1.75)],
  ['closeIn','i',3.4,"She didn't ask if he could read. She asked what he liked.",CU,{label:'liked'}],
  ['late','a',1.8,'What did he like?',one(440)],
  ['late','i',2.4,'He pointed at her engine.',one(660)],
  ['bookIn',null,3.4,'',cam(640,360,1,640,350,1.14),{label:'bookIn'}],
  ['late','i',3,'She gave him this. "Due in two weeks."',one(660),{label:'gave'}],
  ['late','a',1.6,'And?',one(440)],
  ['late','i',2.8,'His family moved on the twelfth day.',one(660)],
  ['closeIn','i',3.2,'That was forty-five years ago. I still have it.',CU],
  ['late','a',1.8,'So tell her.',one(440)],
  ['late','i',2.2,"Tell her I'm a thief?",one(660)],
  ['late','a',2.8,'Tell her what it was for.',two(550,1.55),{label:'for'}],
  ['late',null,2,'',two(550,1.65)]
];
const act3=[
  ['done',null,3.6,'',cam(900,420,1.35,640,362,1),{label:'reveal'}],
  ['closeH','h',2.8,'...Oh. There you are.',CU,{label:'there'}],
  ['done','t',3,"I'm fine. Is that varnish? My eyes. It's varnish.",Ta],
  ['done','a',2,'Your key, Mrs. Sobczak.',wide,{label:'keygive'}],
  ['done',null,2.2,'',vanIn,{label:'turn'}],
  ['done',null,2,'',H,{label:'nothing'}],
  ['done','h',2.8,'Ah. Well. Thank you for trying.',H],
  ['done','t',3.4,'NO thank you for trying! We have all Saturday!',Ta,{perf:{t:'argue'}}],
  ['done','a',2.4,"Fuel's good. Spark's good. Idris?",A],
  ['done','i',2.2,'I left one wire off.',I,{label:'wire'}],
  ['done','a',1.8,'You LEFT a wire?',A,{dir:{a:{emotion:'angry'}}}],
  ['done','i',3.2,"If she starts, she leaves. And I hadn't said it.",I],
  ['closeI','i',3.2,'Stop nine. The red gate. The boy who pointed.',CU,{label:'confess'}],
  ['done',null,2.2,'',H],
  ['done','h',2.6,'...The boy with forty words.',H,{label:'knows'}],
  ['done','i',2.6,"I'm a little late with this.",two(670,1.6),{label:'return'}],
  ['done','h',3,'Sixteen thousand days late, young man.',H],
  ['done','i',1.8,'What do I owe?',I],
  ['done','h',1.8,'Did you read it?',H],
  ['done','i',2.8,'Until the cover came off. Twice.',I],
  ['closeH','h',3.2,'Then it was never late. It was working.',CU,{label:'working'}],
  ['due',null,3.4,'',cam(640,360,1,640,350,1.12),{label:'dueCard'}],
  ['done','i',2,"I'll connect the wire.",I,{label:'connect'}],
  ['done',null,2.8,'',vanIn,{label:'vroom'}],
  ['done','t',2,'SHE LIVES!',Ta,{label:'lives',perf:{t:'celebrate'}}],
  ['done','h',3.2,'Get in, all of you. Stop number nine.',two(670,1.45),{label:'getin'}],
  ['drive',null,4.2,'',cam(640,360,1.02,600,366,1.1),{label:'drive'}]
];
const tag=[
  ['night',null,3.8,'',cam(640,362,1,620,370,1.15),{label:'night'}],
  ['night','j',2.4,'Delivery.',one(650),{label:'deliv'}],
  ['night',null,3,'',cam(960,480,1.3,1000,490,1.55),{label:'tarp'}],
  ['night',null,3.2,'',cam(990,480,1.5),{label:'off'}],
  ['tagCard',null,3.4,'',cam(640,360,1,640,350,1.12),{label:'tagCard'}],
  ['closeAn',null,2.2,'',CU,{label:'stare'}],
  ['closeAn','a',2,'...Take it back.',CU],
  ['night','j',2.8,"Can't. It only rolls downhill.",one(650)],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,60],[act1,74],[act2,82],[act3,62],[tag,22]];

function scenes(at){
  const a=(x=400,o={})=>put('a',x,700,1.04,{z:503,...o}),t=(x=220,o={})=>put('t',x,704,1.04,{z:502,...o}),
    i=(x=580,o={})=>put('i',x,698,1.04,{z:501,...o}),h=(x=730,o={})=>put('h',x,702,1.04,{z:504,...o});
  const van=(state,o={},x=1020,extra={})=>prop('van',W.van(state,o),x,668,300,extra);
  const chest=prop('chest',W.toolchest(),90,672,320);
  const wrench=prop('wrench',W.wrench(),82,-200,830,{ownerId:'i',scale:.75});
  const insert=(id,name,backdrop,props=[])=>({id,name,...day,backdrop,placements:[],props});
  const close=(id,actor,opts={})=>({id,name:'Close',...dusk,backdrop:W.bay(opts),placements:[put(actor,640,1130,2.4,{z:500})],props:[]});
  return [
    {id:'ext',name:'The shopfront',...day,backdrop:W.street(),placements:[t(240),a(420),h(600),put('j',780,700,1.04,{z:500})],
      props:[prop('tow',W.towTruck(),1150,640,290),prop('van',W.van('rust'),930,650,300,{scale:.85,path:[{at:at.ext,x:1150,y:650},{at:at.ext+2.8,x:930,y:650}]})]},
    close('closeA','a'),close('closeH','h'),close('closeI','i'),close('closeAn','a',{evening:true}),close('closeIn','i',{evening:true}),
    {id:'bay',name:'The bay',...day,backdrop:W.bay(),placements:[t(),a(),i(),h()],props:[van('rust'),chest,wrench,prop('mug',W.mug(),76,-195,830,{ownerId:'h'})]},
    insert('side','Under the grime',W.card([['on her side, under the grime:',28,'#7b8790'],['COUNTY BOOKMOBILE',58,'#2f4a3c'],['RURAL ROUTE',34],['STOPS 1 - 19',44,'#a3241d']],{paper:'#cdb98c'})),
    insert('title','Title card',W.title('Episode one: Due back')),
    insert('engine','The engine',W.engine()),
    insert('sheet','The job sheet',W.card([['JOB SHEET:  CLEMENTINE',36,'#2f4a3c'],['Battery ........ deceased',34],['Fuel ........ now varnish',34],['Wiring ........ eaten',34],['Mouse ........ one, comfortable',34],['DUE:  SATURDAY',48,'#a3241d']])),
    {id:'tCut',name:'Tali, to camera',...dusk,backdrop:W.paintCorner(),placements:[put('t',640,850,1.5,{z:500})],props:[]},
    {id:'weld',name:'Restoration week',...day,backdrop:W.bay(),placements:[h(260),a(420),t(660)],
      props:[van('primer',{},1020,{end:at.butter+1}),prop('vanB',W.van('done'),1020,668,300,{start:at.butter+1}),chest,
        prop('torch',W.torch(),82,-200,830,{ownerId:'t',end:at.wed}),prop('mug',W.mug(),76,-195,830,{ownerId:'h'})]},
    {id:'late',name:'After closing',...night,backdrop:W.bay({evening:true}),placements:[a(440,{path:[{at:at.late,x:60,y:700},{at:at.caught,x:440,y:700}]}),i(660)],
      props:[van('done'),chest,prop('book',W.book(),84,-200,830,{ownerId:'i',start:at.bookIn}),prop('wrench',W.wrench(),82,-200,830,{ownerId:'i',end:at.bookIn})]},
    insert('bookIn','The book',W.card([['HOW ENGINES WORK',54,'#2f6a7a'],['for curious people',28,'#7b8790'],['COUNTY BOOKMOBILE',30],['Borrower:  I. BENALI, age 10',34],['DUE BACK:  in two weeks',44,'#a3241d']])),
    {id:'done',name:'Saturday',...day,backdrop:W.bay(),placements:[t(),a(),i(),h()],
      props:[van('done',{},1020,{end:at.getin}),prop('vanO',W.van('done',{open:true,lamps:true}),1020,668,300,{start:at.getin}),chest,
        prop('key',W.key(),76,-200,830,{ownerId:'h',start:at.keygive+1,end:at.getin}),
        prop('wire',W.wire(),82,-200,830,{ownerId:'i',start:at.wire,end:at.return}),
        prop('book',W.book(),84,-200,830,{ownerId:'i',start:at.return,end:at.working}),
        prop('bookH',W.book(),76,-195,830,{ownerId:'h',start:at.working})]},
    insert('due','The card',W.card([['COUNTY BOOKMOBILE',30,'#2f4a3c'],['I. BENALI',44],['DAYS LATE:  16,425',40,'#7b8790'],['FINE:  WAIVED',60,'#a3241d'],['RENEWED. Keep it.  H.S.',36]])),
    {id:'drive',name:'Stop nine',...day,backdrop:W.street(),placements:[],
      props:[prop('van',W.van('done',{open:false,lamps:true}),400,690,300,{scale:1.15,path:[{at:at.drive,x:420,y:690},{at:at.drive+4,x:1100,y:690}]})]},
    {id:'night',name:'Saturday night',...night,backdrop:W.bay({evening:true}),placements:[a(400),put('j',650,700,1.04,{z:501,path:[{at:at.night+1,x:1300,y:700},{at:at.deliv,x:650,y:700}],start:at.night+1})],
      props:[prop('broom',W.broom(),84,-190,830,{ownerId:'a'}),prop('tarp',W.tarpCar(),1010,668,300,{start:at.night+1.2,end:at.off+.8}),prop('racer',W.racer(),1010,668,300,{start:at.off+.8})]},
    insert('tagCard','The tag',W.card([['tied to the bumper:',28,'#7b8790'],['AMRIT.',70,'#2f4a3c'],['YOU SAID NEVER AGAIN.',52,'#a3241d']],{w:720,h:400})),
    insert('black','Black',black())
  ];
}

const hold=p=>({handTarget:grip(p,'right',[0,0])});
const looks={
  ext:{a:{gaze:'j'},t:{gaze:'van',emotion:'excited'},j:{gaze:'a'},h:{gaze:'a',emotion:'warm'}},
  closeA:{a:{gaze:'camera',emotion:'neutral'}},closeH:{h:{gaze:'camera',emotion:'warm'}},closeI:{i:{gaze:'none',emotion:'shy'}},closeIn:{i:{gaze:'none',emotion:'shy'}},closeAn:{a:{gaze:'camera',emotion:'suspicious'}},
  bay:{a:{gaze:'h'},t:{gaze:'i'},i:{gaze:'t',emotion:'deadpan',...hold('wrench')},h:{gaze:'a',...hold('mug')}},
  tCut:{t:{gaze:'camera',emotion:'confident'}},
  weld:{a:{gaze:'t',emotion:'warm'},t:{gaze:'a',...hold('torch')},h:{gaze:'a',...hold('mug')}},
  late:{a:{gaze:'i',emotion:'warm'},i:{gaze:'a',emotion:'shy',...hold('wrench')}},
  done:{a:{gaze:'h',emotion:'warm'},t:{gaze:'h',emotion:'excited'},i:{gaze:'h',emotion:'nervous'},h:{gaze:'a'}},
  night:{a:{gaze:'j',...hold('broom')},j:{gaze:'a'}}
};
const held={...hold('book')};
const tweak=(rows,from,to,dir)=>{let on=false;for(const r of rows){if(r[5]?.label===from)on=true;if(r[5]?.label===to)on=false;if(on&&r[0]!=='closeI'&&r[0]!=='closeIn'&&r[0]!=='closeH'&&r[0]!=='bookIn'&&r[0]!=='due'){const o=r[5]??={};o.dir={...o.dir};for(const [k,v] of Object.entries(dir))o.dir[k]={...v,...o.dir[k]};}}};
tweak(act2,'gave','__',{i:held});
tweak(act3,'keygive','getin',{h:hold('key')});
tweak(act3,'wire','return',{i:hold('wire')});
tweak(act3,'return','working',{i:held,a:{gaze:'i'},t:{gaze:'i'},h:{gaze:'i'}});
tweak(act3,'working','connect',{h:hold('bookH')});

const make=()=>show.build({
  number:1,name:'Due Back',brief:'A retired librarian needs her bookmobile to start once, and the garage electrician will not touch it.',acts,scenes,looks,
  overlays:at=>[
    {type:'lower-third',start:at.ext+.3,duration:2.8,title:'Pit Stop Bloom',detail:'One car at a time'},
    {type:'lower-third',start:at.tCut+.3,duration:3,title:'Welder, second year',detail:'Subtlety: untested'},
    {type:'lower-third',start:at.reveal+.3,duration:2.8,title:'Saturday',detail:'9:00 a.m.'}
  ],
  sound(at,{q,bed}){
    bed('amb_outdoor_street',0,at.inbay,.6);bed('music_warm_pad',0,at.scrap,.7,'music',{fadeOut:.4});
    q('truck_rev',.2,{gain:.3,duration:2.4});bed('amb_studio_room',at.inbay,at.title,.7);
    bed('music_mystery_pizzicato',at.inbay,at.side,.65,'music',{fadeOut:.3});q('cup_set_down',at.inbay+.6,{gain:.35});
    bed('music_suspense_pulse',at.side,at.refuse,.45,'music',{fadeOut:.15});
    q('music_jazz_sting',at.title+.2,{kind:'music',gain:.7});bed('amb_studio_room',at.title,at.weld,.7);
    bed('music_mystery_pizzicato',at.rule,at.walked,.55,'music',{fadeOut:.3});bed('music_warm_pad',at.walked,at.engine,.65,'music',{fadeOut:.3});
    bed('music_mystery_pizzicato',at.engine,at.due,.75,'music',{fadeOut:.15});q('drawer_metal',at.engine,{gain:.35});q('paper_rustle',at.sheet,{gain:.4});
    bed('music_mystery_pizzicato',at.tCut,at.subtle,.6,'music',{fadeOut:.15});q('music_comedy_punctuation',at.subtle+4,{kind:'music',gain:.45});
    bed('amb_studio_room',at.weld,at.late,.65);bed('music_rock_1994_theme',at.weld,at.spring,.45,'music',{fadeOut:.3});
    q('sparkler_fizzle',at.weld+.2,{gain:.3});q('impact_metal_clang',at.wed-.3,{gain:.25});bed('music_warm_pad',at.spring,at.late,.6,'music',{fadeOut:.3});
    bed('wind_breeze',at.late,at.reveal,.6);q('footsteps_walk',at.late+.4,{gain:.3});bed('music_warm_pad',at.boy,at.reveal,.75,'music',{fadeIn:1,fadeOut:.5});
    q('paper_rustle',at.bookIn,{gain:.4});
    bed('amb_studio_room',at.reveal,at.drive,.65);q('music_romantic_swell',at.reveal+.1,{kind:'music',gain:.7});
    q('light_switch',at.turn+.7,{gain:.5});q('light_switch',at.turn+1.4,{gain:.4});
    bed('music_suspense_pulse',at.wire,at.confess,.4,'music',{fadeOut:.2});bed('music_warm_pad',at.confess,at.vroom,.7,'music',{fadeOut:.2});
    q('truck_rev',at.vroom+.3,{gain:.45});q('crowd_cheer',at.lives,{gain:.25,duration:2});
    bed('music_rock_1994_theme',at.lives+1,at.night,.55,'music',{fadeOut:.6});bed('amb_outdoor_street',at.drive,at.night,.6);q('truck_rev',at.drive,{gain:.35});
    bed('wind_breeze',at.night,at.black,.65);bed('music_mystery_pizzicato',at.night,at.off,.6,'music',{fadeOut:.2});
    q('truck_rev',at.night+.6,{gain:.25,duration:1.8});q('fabric_rustle',at.off+.3,{gain:.5});q('music_suspense_stab',at.tagCard+.6,{kind:'music',gain:.4});
    q('music_comedy_punctuation',at.blackEnd-2.4,{kind:'music',gain:.55});
  }
});
export default make;
