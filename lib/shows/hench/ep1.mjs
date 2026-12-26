// HENCH, episode one: "Show of Hands". A shark tank fails inspection, the dental is
// cancelled, and a man who has never said no is elected to say it.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,shake,day,dusk,night,grip,reach} from '../kit.mjs';

const CU=cam(640,330,1.25,640,326,1.36);
const one=(x,z=1.7,y=384)=>cam(x,y,z);
const cold=[
  ['tank',null,2.6,'',cam(640,360,1,640,352,1.08),{label:'open'}],
  ['tank','b',3,'Behold, Inspector. The Tank of Consequences.',cam(640,372,1.12,640,372,1.2),{perf:{b:'present'}}],
  ['tank','i',1.6,'No ladder.',one(880)],
  ['tank','b',2.4,"It isn't for getting OUT.",one(640)],
  ['tank','i',2.6,'The trapdoor hinge is held on with string.',one(880),{label:'string'}],
  ['tank','b',2,'Artisanal string.',one(640,1.75)],
  ['tank','i',2.4,'The water is forty percent soup.',one(880)],
  ['tank','g',1.8,'He likes soup.',one(420,1.65)],
  ['tank','i',3,'And the shark has not had a day off in six years.',one(860,1.6)],
  ['failed',null,2.6,'',cam(640,360,1,640,356,1.08),{label:'failed'}],
  ['tank','i',3,"I'm draining it. He can wait in a paddling pool.",one(880),{label:'drain'}],
  ['tank','b',2.8,'Repairs cost money. Happily, I know where to find some.',cam(640,384,1.4),{dir:{b:{gaze:'r',emotion:'confident'}}}],
  ['tank','r',1.6,'...Where.',one(500,1.75)],
  ['tank','b',2,'Your dental.',one(640,1.75),{label:'dental'}],
  ['tank',null,2,'',cam(560,384,1.35),{dir:{d:{gaze:'camera'},r:{gaze:'b',emotion:'angry'},g:{gaze:'b',emotion:'nervous'}}}],
  ['closeR','r',2.4,"Right. That's it. We're forming a union.",CU],
  ['step','r',2.6,"Steward wanted. If you DON'T want it, step back.",cam(640,372,1.08),{label:'step'}],
  ['step',null,2.8,'',cam(640,372,1.08,640,376,1.14),{label:'back',dir:{d:{gaze:'camera'}}}],
  ['step','d',3,"I was going to. I didn't want to push in.",one(640,1.6),{dir:{d:{gaze:'r'}}}],
  ['step','r',1.8,'Congratulations.',one(420,1.7)],
  ['title',null,4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const kD=one(560,1.7),kR=one(380,1.7),kG=one(860,1.6),kW=cam(600,384,1.25);
const act1=[
  ['break',null,2.4,'',cam(640,360,1,620,366,1.1),{label:'break'}],
  ['break','d',3.2,"I can't be steward. I once apologised to a door.",kD],
  ['break','r',2,'Was it your door?',kR],
  ['break','d',1.8,"No. That's why.",kD],
  ['break','r',2.8,"Practise. I'm the Baron. 'Work Sunday, Dennis.'",kR,{perf:{r:'present'}}],
  ['break','d',2,'Of course, Your Darkness.',kD],
  ['break','r',1.4,'No.',kR],
  ['break','d',2,'Sorry. No problem.',kD],
  ['break','g',2.6,'Try it on me. Can I borrow your lunch?',kG,{dir:{d:{gaze:'g'}}}],
  ['break',null,2,'',cam(680,384,1.3),{label:'lunch',dir:{d:{gaze:'g'},g:{gaze:'d'}}}],
  ['break','d',2,'...Do you want the crisps too?',kD,{dir:{d:{gaze:'g'}}}],
  ['docG','g',3.6,"I look after Gerald. People think he's a weapon.",cam(640,376,1.15,640,376,1.25),{label:'docG'}],
  ['docG','g',3.4,"He's a fish with a very difficult job.",cam(640,376,1.25,640,376,1.32)],
  ['docG',null,2,'',cam(640,376,1.34)],
  ['demands',null,4,'',cam(640,360,1,640,354,1.06),{label:'demands'}],
  ['break','d',2.6,"Could we put 'please' on each one?",kD,{label:'please'}],
  ['break','r',2.6,'One please. For the whole list. Spend it wisely.',kR],
  ['docR','r',3.8,"Thirty-one years a henchman. Nine lairs. Six volcanoes.",cam(640,376,1.15,640,376,1.24),{label:'docR'}],
  ['docR','r',2.8,'First one with a kettle. Worth fighting for.',cam(640,376,1.26,640,376,1.3)],
  ['closeD','d',2,'No.',CU,{label:'mirror'}],
  ['closeD','d',2,"...No, if that's all right.",CU],
  ['break',null,1.6,'',shake(640,366,1.1,5),{label:'tannoy',dir:{d:{gaze:'camera',emotion:'nervous'},r:{gaze:'camera'},g:{gaze:'camera'}}}],
  ['break','b',3.6,'INTERCOM: Would the so-called STEWARD come to my office?',cam(640,366,1.1),{offscreen:true,dir:{d:{gaze:'camera',emotion:'nervous'}}}],
  ['break','b',2.4,'INTERCOM: I have made scones.',cam(560,384,1.55),{offscreen:true,label:'scones',dir:{d:{gaze:'camera',emotion:'nervous'}}}]
];
const oB=one(810,1.65),oD=one(440,1.65),oW=cam(640,384,1.2);
const act2=[
  ['office',null,2.8,'',cam(640,360,1,640,364,1.1),{label:'office'}],
  ['office','b',2.4,'A union. After the lanyards.',oB],
  ['lanyard',null,2.4,'',cam(640,360,1,640,356,1.12),{label:'lanyard'}],
  ['office','b',3,'I remembered your birthdays. ALL on one day.',oB,{perf:{b:'argue'}}],
  ['office','d',2.6,"It's not personal, Your Darkness.",oD],
  ['office','b',2.4,'I am a person! It is ALL personal!',oB,{label:'person'}],
  ['office','b',1.8,'Well? Read me your little list.',oW],
  ['office','d',2,'Number one. A lunch.',oD,{label:'one'}],
  ['office','b',2.4,'Is my company not lunch enough?',oB],
  ['office','d',2,'Number two. Dental.',oD],
  ['office','b',2.6,"What's wrong with MY teeth?",oB,{perf:{b:'present'}}],
  ['office','d',2,'Number three. A ladder.',oD],
  ['closeB',null,2,'',CU,{label:'hurt'}],
  ['closeB','b',2.4,'...So you can LEAVE me?',CU],
  ['office','d',2,'...Please?',oD,{label:'thePlease'}],
  ['office',null,2.4,'',cam(640,384,1.2,660,384,1.3),{dir:{b:{emotion:'warm',gaze:'d'}}}],
  ['office','b',3,"'Please.' The first kind word anyone's said all day.",oB,{dir:{b:{emotion:'warm'}}}],
  ['office','b',2.6,"You're not like the others, Dennis. Tea?",oB,{label:'tea',dir:{b:{emotion:'warm'}}}],
  ['office','d',1.6,'Yes, please.',oD],
  ['office','b',1.4,'Scone?',oB],
  ['office','d',1.4,'Yes.',oD],
  ['office','b',1.4,'A cape?',oB,{label:'capeQ'}],
  ['office','d',2,"Oh, I really shouldn't.",oD],
  ['office','b',2,'Is that a NO?',oB,{dir:{b:{emotion:'angry'}}}],
  ['office','d',1.6,'No! Yes! Sorry!',oD],
  ['office',null,2.8,'',cam(440,372,1.35,440,372,1.5),{label:'caped',dir:{d:{gaze:'camera',emotion:'shy'}}}],
  ['office','b',2.6,'Arise, Deputy Overlord Dennis. Sign here.',cam(640,384,1.25)],
  ['office','d',1.6,'What is it?',oD],
  ['office','b',2.6,"A friendship. It also ends the union.",oB],
  ['signed',null,3.4,'',cam(640,360,1,640,352,1.12),{label:'signed'}],
  ['office','b',3,'Splendid. First duty. Brenda has been unfriendly.',oB,{label:'duty'}],
  ['lever',null,3.6,'',cam(640,360,1,640,364,1.1),{label:'lever'}]
];
const lD=one(470,1.6),lR=one(820,1.55),lB=one(376,1.7),lW=cam(640,372,1.08);
const act3=[
  ['lever','r',2,'Nice cape.',lR,{label:'nice'}],
  ['lever','d',2.2,'He made me scones.',lD],
  ['lever','r',1.6,'Any good?',lR],
  ['lever','d',1.8,'Quite dry.',lD],
  ['lever','b',2.8,'Pull it, Dennis. For our friendship.',lB,{label:'pull',perf:{b:'point'}}],
  ['lever','d',2,'Could I possibly... not?',lD],
  ['lever','b',2,'Is that a no?',lB],
  ['lever','d',2.2,"It's more of a question.",lD],
  ['lever','r',3,"It's all right, love. Say yes if you need to.",lR,{label:'love',dir:{r:{emotion:'warm'}}}],
  ['lever','r',2,'I know how hard it is.',one(760,1.7),{dir:{r:{emotion:'warm'}}}],
  ['closeN',null,3.4,'',cam(640,330,1.2,640,326,1.4),{label:'brink'}],
  ['closeN','d',2.4,'...No.',CU,{label:'no'}],
  ['lever',null,2.4,'',lW,{label:'silence',dir:{b:{emotion:'nervous'},r:{emotion:'warm'},g:{gaze:'d'}}}],
  ['lever','b',1.4,'...What?',lB],
  ['lever','d',2.8,'No. No, thank you. NO.',lD,{label:'three',dir:{d:{emotion:'triumphant'}},perf:{d:'argue'}}],
  ['lever','g',1.8,"He's DOING it.",one(900,1.55)],
  ['lever','d',3,"And I'd like my signature back. Please.",lD,{label:'sigBack',dir:{d:{emotion:'confident'}}}],
  ['lever','b',2.8,'After EVERY scone I dried for you!',lB,{label:'every',perf:{b:'argue'}}],
  ['lever','b',2,"Fine. I'll pull it MYSELF.",lB,{label:'myself'}],
  ['pulled',null,2.8,'',shake(540,376,1.3,7),{label:'clunk'}],
  ['pulled','i',3,"Red tag. That lever's out of service.",one(904,1.5),{label:'redtag'}],
  ['stomp','d',2,'Brenda. Come off the door.',one(560,1.5),{label:'comeOff'}],
  ['stomp','b',3,'This is MY door, and it opens when I SAY.',cam(830,380,1.45),{label:'mine',perf:{b:'argue'}}],
  ['stomp','i',2,'Careful of the string.',cam(640,376,1.2)],
  ['fall',null,2.8,'',shake(700,360,1.04,10),{label:'fall'}],
  ['after',null,3,'',cam(640,366,1.06,700,372,1.2),{label:'after'}],
  ['after','g',2,"He's all right. Gerald's got him.",one(420,1.6)],
  ['after','d',3,"Right. Show of hands. Who wants a union?",one(600,1.55),{label:'vote',dir:{d:{gaze:'camera',emotion:'confident'}}}],
  ['after',null,3.2,'',cam(640,330,1.04,640,336,1.12),{label:'hands',perf:{r:'hands-up',g:'hands-up',d:'hands-up'}}],
  ['below','b',2.8,'...Do I get a vote?',cam(660,380,1.35,660,380,1.45),{label:'vote2'}]
];
const pitA=cam(660,380,1.4),pitB=cam(660,380,1.45);
const tag=[
  ['below',null,3.6,'',cam(660,370,1.15,660,380,1.4),{label:'tag'}],
  ['below','d',2.6,"You'd have to join.",pitA,{offscreen:true,label:'join'}],
  ['below','b',2.4,'Is there a dental plan?',pitB],
  ['below','d',2.6,"We're working on it.",pitA,{offscreen:true}],
  ['below','b',2.2,'Do I get a lanyard?',pitB,{label:'lan'}],
  ['rim',null,2,'',cam(640,376,1.3,640,372,1.45),{label:'rim'}],
  ['rim','d',1.6,'...No.',cam(640,372,1.5),{label:'button'}],
  ['rim','i',3.6,"Lovely. I'm back Thursday to inspect the volcano.",cam(750,376,1.25),{label:'thursday'}],
  ['rumble',null,3.4,'',shake(640,360,1.05,9),{label:'rumble'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,56],[act1,66],[act2,80],[act3,72],[tag,26]];

function scenes(at){
  const P=(id,x,o={})=>put(id,x,696,1.04,{z:500,...o});
  const G=(x,o={})=>put('g',x,704,1.1,{z:490,...o});
  const board=(o='i',x=84)=>prop('board',W.clipboard(),x,-150,830,{ownerId:o,scale:.95});
  const badge=prop('badge',W.badge(),0,-262,832,{ownerId:'d',scale:.9});
  const swim=(x,y,a,b)=>prop('gerald',W.shark(),x,y,60,{scale:.85,path:[{at:a+(b-a)*.5,x:x+260,y:y+20},{at:b,x:x+20,y}]});
  const capeOn=(z=480)=>[prop('cape',W.cape(),0,0,z,{ownerId:'d',start:at.caped}),prop('clasp',W.clasp(),0,-290,831,{ownerId:'d',start:at.caped})];
  const lev=(id,tagged,o={},z=520)=>prop(id,W.lever(false,tagged),650,700,z,{...o});
  const below=[prop('pool',W.pool(),820,540,520,{scale:1}),prop('gerald',W.shark({badge:true}),820,468,510,{scale:.9})];
  return [
    {id:'tank',name:'Inspection',...day,backdrop:W.tankRoom(),placements:[G(330),P('r',500),P('b',660),P('i',900),P('d',1080)],props:[swim(330,230,at.open,at.failed),board()]},
    {id:'failed',name:'Failed',...day,backdrop:W.card([['LAIR SAFETY INSPECTION',40],['Shark tank, one (1)',28,'#5b6a72'],['No ladder',32],['Hinge: string',32],['Water: soup, partly',32],['Shark: tired',32],['FAILED',96,'#c8281e']]),placements:[],props:[]},
    {id:'closeR',name:'Brenda, close',...dusk,backdrop:W.tankRoom(),placements:[put('r',640,1130,2.4,{z:500})],props:[]},
    {id:'step',name:'Step back',...day,backdrop:W.hall(),placements:[
      put('r',420,696,1.04,{z:500}),put('d',640,704,1.04,{z:520}),
      put('g',850,704,1.1,{z:490,path:[{at:at.back+.3,x:850,y:704,scale:1.1},{at:at.back+1.4,x:930,y:628,scale:.9}]}),
      put('i',1100,690,.9,{z:470})],props:[board()]},
    {id:'title',name:'Title card',...day,backdrop:W.title('Episode one: Show of Hands'),placements:[],props:[]},
    {id:'break',name:'Break room',...day,backdrop:W.breakRoom(),placements:[P('r',360),P('d',580),G(870)],props:[badge,
      prop('sandwich',W.sandwich(),0,-178,830,{ownerId:'d',scale:1.1,start:at.lunch,end:at.docG})]},
    {id:'docG',name:'Gus',...dusk,backdrop:W.tankRoom(),placements:[put('g',640,720,1.25,{z:500})],props:[swim(300,200,at.docG,at.demands)]},
    {id:'demands',name:'The demands',...day,backdrop:W.card([['OUR DEMANDS',60,'#8c2430'],['1.  A lunch',42],['2.  Dental (again)',42],['3.  A ladder',42],['4.  Less trapdoor',42],['(one please, unused)',26,'#5b6a72']],{paper:'#f6f2e6'}),placements:[],props:[]},
    {id:'docR',name:'Brenda',...dusk,backdrop:W.breakRoom(),placements:[put('r',640,710,1.2,{z:500})],props:[]},
    {id:'closeD',name:'Dennis, close',...dusk,backdrop:W.breakRoom(),placements:[put('d',640,1130,2.4,{z:500})],props:[]},
    {id:'closeN',name:'Dennis, deciding',...night,backdrop:W.hall(),placements:[put('d',640,1130,2.4,{z:500})],props:[]},
    {id:'office',name:'The study',...dusk,backdrop:W.office(),placements:[P('d',450),put('b',830,696,1.08,{z:500})],props:[badge,...capeOn(),
      prop('desk',W.desk(),650,704,700,{scale:.9}),prop('scones',W.scones(),640,536,710),prop('pot',W.teacup(),760,534,711),
      prop('cup',W.teacup(),86,-190,830,{ownerId:'d',start:at.tea+1.2,end:at.caped,scale:.85}),
      prop('list',W.clipboard(),-84,-150,830,{ownerId:'d',scale:.95,end:at.tea})]},
    {id:'lanyard',name:'The lanyard',...dusk,backdrop:W.card([['A GIFT, FOR YOU',44,'#8c2430'],[' ',140],['HAND LAMINATED',30],['Please do not unionise',26,'#5b6a72']]),placements:[],props:[prop('lan',W.lanyard(),640,278,40,{scale:1.7})]},
    {id:'closeB',name:'The Baron, close',...dusk,backdrop:W.office(),placements:[put('b',640,1130,2.4,{z:500})],props:[]},
    {id:'signed',name:'Signed',...day,backdrop:W.card([['CERTIFICATE OF FRIENDSHIP',42,'#8c2430'],['I, the undersigned, am his best friend.',30],['There is no union. There never was.',30],['Scones are payment in full.',30],[' ',30],['Dennis  :)',58,'#1f4f8c'],['(sorry)',24,'#1f4f8c']],{paper:'#f6f2e6'}),placements:[],props:[]},
    {id:'lever',name:'First duty',...night,backdrop:W.hall(),placements:[
      put('b',330,700,1.06,{z:500}),put('d',500,704,1.04,{z:510}),put('g',1150,690,.98,{z:470}),put('r',910,686,1,{z:480})],
      props:[lev('leverA',false),badge,prop('clasp',W.clasp(),0,-290,831,{ownerId:'d',end:at.three+1}),prop('cape',W.cape(),0,0,480,{ownerId:'d',end:at.three+1}),
        prop('capeDown',W.cape(),150,700,800,{scale:.55,rotation:-80,start:at.three+1})]},
    {id:'pulled',name:'Out of order',...night,backdrop:W.hall(),placements:[
      put('d',270,706,1.04,{z:510}),put('b',520,702,1.06,{z:515}),put('g',1150,690,.98,{z:470}),put('r',910,686,1,{z:480}),
      put('i',790,668,.9,{z:450,start:at.redtag})],props:[lev('leverT',true),badge]},
    {id:'stomp',name:'The open door',...night,backdrop:W.hall(),placements:[
      put('d',430,704,1.04,{z:510}),put('r',910,690,1,{z:500,path:[{at:at.comeOff+.4,x:910,y:690,scale:1},{at:at.comeOff+1.8,x:700,y:700,scale:1}]}),
      put('b',270,700,1.06,{z:505,path:[{at:at.comeOff+1,x:270,y:700,scale:1.06},{at:at.mine+.5,x:962,y:690,scale:1.06}]}),
      put('g',1180,690,.98,{z:470}),put('i',1070,656,.88,{z:450})],props:[lev('leverT',true,{},440),badge]},
    {id:'fall',name:'The door opens',...night,backdrop:W.hall({open:true}),placements:[
      put('d',430,704,1.04,{z:510}),put('r',700,700,1,{z:500}),
      put('b',962,690,1.06,{z:505,path:[{at:at.fall+.5,x:962,y:690,scale:1.06},{at:at.fall+1.3,x:968,y:1180,scale:.8}]}),
      put('g',1180,690,.98,{z:470}),put('i',1070,656,.88,{z:450})],props:[lev('leverT',true,{},440),badge]},
    {id:'after',name:'Show of hands',...day,backdrop:W.hall({open:true}),placements:[put('g',330,704,1.04,{z:490}),put('d',600,704,1.04,{z:510}),put('r',770,700,1,{z:500}),put('i',1150,690,.9,{z:450})],props:[badge,board('i',-84)]},
    {id:'below',name:'Below',...night,backdrop:W.pit(),placements:[put('b',500,660,1.2,{z:500})],props:below},
    {id:'rim',name:'The rim',...day,backdrop:W.hall({open:true}),placements:[put('d',640,704,1.06,{z:510}),put('i',880,696,1,{z:500})],props:[badge,board('i',84)]},
    {id:'rumble',name:'The volcano',...night,backdrop:W.title('Next: The Volcano Fails Too'),placements:[],props:[]},
    {id:'black',name:'Cut to black',...day,backdrop:black(),placements:[],props:[]}
  ];
}
const looks={
  tank:{b:{gaze:'i'},i:{gaze:'b'},g:{gaze:'b'},r:{gaze:'b',emotion:'deadpan'},d:{gaze:'b',emotion:'nervous'}},
  closeR:{r:{gaze:'camera',emotion:'angry'}},
  step:{r:{gaze:'d'},d:{gaze:'r',emotion:'nervous'},g:{gaze:'d'},i:{gaze:'d'}},
  break:{r:{gaze:'d'},d:{gaze:'r',emotion:'nervous'},g:{gaze:'d',emotion:'warm'}},
  docG:{g:{gaze:'camera',emotion:'warm'}},docR:{r:{gaze:'camera',emotion:'deadpan'}},
  closeD:{d:{gaze:'camera',emotion:'nervous'}},closeN:{d:{gaze:'camera',emotion:'nervous'}},closeB:{b:{gaze:'camera',emotion:'nervous'}},
  office:{d:{gaze:'b',emotion:'nervous'},b:{gaze:'d',emotion:'angry'}},
  lever:{d:{gaze:'b',emotion:'nervous',handTarget:grip('leverA','right',[-30,-166])},b:{gaze:'d',emotion:'confident'},r:{gaze:'d',emotion:'deadpan'},g:{gaze:'d',emotion:'nervous'},i:{gaze:'b'}},
  pulled:{d:{gaze:'b',emotion:'confident'},b:{gaze:'leverT',emotion:'angry',handTarget:grip('leverT','right',[-30,-166])},r:{gaze:'b'},g:{gaze:'b'},i:{gaze:'b'}},
  stomp:{d:{gaze:'r',emotion:'confident'},r:{gaze:'d'},b:{gaze:'camera',emotion:'angry'},g:{gaze:'b'},i:{gaze:'b'}},
  fall:{d:{gaze:'b'},r:{gaze:'b'},g:{gaze:'b'},i:{gaze:'b'},b:{gaze:'camera',emotion:'nervous'}},
  after:{d:{gaze:'r',emotion:'confident'},r:{gaze:'d',emotion:'warm'},g:{gaze:'d'},i:{gaze:'d'}},
  below:{b:{gaze:'camera',emotion:'shy'}},
  rim:{d:{gaze:'camera',emotion:'confident'},i:{gaze:'d'}}
};
function sound(at,{q,bed}){
  bed('amb_studio_room',0,at.black,.7);
  bed('water_slosh',0,at.title,.35);
  bed('music_mystery_pizzicato',.3,at.failed,.85,'music');
  bed('music_suspense_pulse',at.failed+2,at.dental,.8,'music');
  bed('music_news_bed',at.step,at.title,.75,'music');
  q('music_fanfare_short',at.title+.2,{gain:.6,kind:'music'});q('impact_boom',at.title,{gain:.4});
  q('gameshow_wrong',at.failed+1.4,{gain:.4});q('impact_thud',at.failed+1.2,{gain:.5});
  q('crowd_gasp',at.dental+1,{gain:.35});q('footstep_concrete',at.back+.4,{gain:.6});q('footstep_concrete',at.back+.9,{gain:.6});
  bed('amb_kitchen_room',at.break,at.office,.6);
  bed('music_mystery_pizzicato',at.break,at.docG,.85,'music');
  bed('music_warm_pad',at.docG,at.mirror,.8,'music');
  bed('water_slosh',at.docG,at.demands,.35);
  q('paper_rustle',at.demands+.2,{gain:.6});q('cup_set_down',at.please,{gain:.5});
  q('klaxon_alarm',at.tannoy,{gain:.3,duration:1.4});q('radio_squelch',at.tannoy+1.7,{gain:.5});q('radio_squelch',at.scones,{gain:.5});
  q('music_sad_trombone',at.scones+2,{gain:.4,kind:'music'});
  q('door_close',at.office+.2,{gain:.5});
  bed('music_suspense_pulse',at.office,at.hurt,.8,'music');
  q('paper_rustle',at.one-.3,{gain:.5});
  bed('music_warm_pad',at.thePlease,at.capeQ,.9,'music');
  q('pouring_water',at.tea+.6,{gain:.4,duration:2});q('glass_clink',at.tea+2.2,{gain:.4});
  bed('music_mystery_pizzicato',at.capeQ,at.signed,.85,'music');
  q('fabric_rustle',at.caped,{gain:.7});q('commercial_sparkle',at.caped+.3,{gain:.5});
  q('music_suspense_stab',at.signed+.2,{gain:.5,kind:'music'});
  bed('music_suspense_pulse',at.duty,at.brink,.9,'music');
  bed('sub_hull_hum',at.lever,at.fall,.5,'sfx');
  q('music_romantic_swell',at.love,{gain:.6,kind:'music'});
  q('riser_long',at.brink,{gain:.35});
  bed('music_warm_pad',at.silence,at.every,.9,'music');
  q('crowd_gasp',at.silence+.2,{gain:.4});q('fabric_rustle',at.three+1,{gain:.7});
  bed('music_suspense_pulse',at.every,at.clunk,.85,'music');
  q('footstep_concrete',at.myself+.8,{gain:.6});q('footstep_concrete',at.myself+1.4,{gain:.6});
  q('impact_metal_clang',at.clunk+.3,{gain:.45});q('door_locked_rattle',at.clunk+1.2,{gain:.6});
  bed('music_mystery_pizzicato',at.redtag,at.fall,.85,'music');
  q('footstep_metal',at.mine+.8,{gain:.6});q('impact_thud',at.mine+1.8,{gain:.5});
  q('door_open_creak',at.fall,{gain:.6,duration:.8});q('whoosh_slow',at.fall+.5,{gain:.6});q('water_splash',at.fall+1.7,{gain:.5});
  bed('music_warm_pad',at.after+1,at.tag,.9,'music');
  q('crowd_cheer',at.hands+.3,{gain:.4});
  bed('water_slosh',at.tag,at.rim,.3);
  bed('music_mystery_pizzicato',at.tag,at.button-1.4,.85,'music');
  q('music_comedy_punctuation',at.button+1,{gain:.5,kind:'music'});
  bed('music_news_bed',at.thursday,at.rumble,.7,'music');
  q('thunder_roll',at.rumble,{gain:.5,duration:3.2});q('impact_boom',at.rumble+.2,{gain:.4});
}
export default ()=>show.build({
  number:1,name:'Show of Hands',brief:'Henchmen elect a steward who has never said no.',acts,scenes,looks,
  stance:{lever:{b:'arms-folded'}},
  overlays:at=>[
    {type:'lower-third',start:at.open+.3,duration:2.4,title:'Mount Ashgrave',detail:'A mid-tier lair'},
    {type:'lower-third',start:at.break+.3,duration:2.6,title:'Dennis, Henchman #14',detail:'Shop steward (four minutes)'},
    {type:'lower-third',start:at.docG+.3,duration:3,title:'Gus',detail:'Shark welfare (self-appointed)'},
    {type:'lower-third',start:at.docR+.3,duration:3,title:'Brenda',detail:'Henchman since before the kettle'}
  ],
  sound
});
