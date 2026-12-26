// THE NIGHT MUSEUM, episode one: "Grandma's Rounds".
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,dusk,night,grip,shake} from '../kit.mjs';

const CU=cam(640,330,1.25,640,326,1.36);
const two=cam(385,384,1.55),tC=cam(300,384,1.75),gC=cam(462,384,1.75),xC=cam(940,384,1.8),all=cam(640,372,1.1,640,372,1.16);
const cold=[
  ['ext',null,3.4,'',cam(640,360,1,640,330,1.16),{label:'ext'}],
  ['hall','t',3,"Grandpa, it's closed. We're trespassing.",two,{label:'hello'}],
  ['hall','g',3.4,"Your grandmother's key. She never gave it back.",gC],
  ['hall','t',2.4,'So, stealing and trespassing.',tC],
  ['hall','g',3.6,'Twenty-two years she cleaned this place at night.',gC],
  ['hall','g',3.4,'On Monday they gut the old wing. Tonight or never.',two],
  ['letterIn',null,6,'',cam(640,360,1,640,350,1.1),{label:'letter'}],
  ['hall','t',2.6,'"Ask them"? Ask who?',tC],
  ['hall',null,2.2,'',all,{label:'horn'}],
  ['hallS','s',3,'WHO WALKS ON MY CLEAN FLOOR?',xC,{label:'boom'}],
  ['hallS','t',2,"That's a mannequin. Talking.",tC],
  ['hallS','s',3.4,"Her floor. She cleaned it. I only guard it.",xC],
  ['closeG','g',3,'...She told me. I said, "Yes, dear."',CU,{label:'yesdear'}],
  ['title',null,5,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['norse','s',3.6,'I am Sten. I come from the Viking Age.',xC,{label:'sten'}],
  ['norse','s',3.2,'Roughly the years 800 to 1050, by your counting.',all,{perf:{s:'present'}}],
  ['norse','t',2.4,"Where's your helmet with the horns?",tC],
  ['norse','s',3,'THERE ARE NO HORNS.',shake(940,384,1.8,5),{label:'horns',perf:{s:'argue'}}],
  ['norse','s',3.8,'Nobody has ever dug up a Viking helmet with horns.',xC],
  ['norse','g',2.4,'I had it on a lunch box.',gC],
  ['norse','s',2.2,'Your lunch box lied.',xC],
  ['norse','s',4,'Most of us were farmers. Some traded. Some, yes, raided.',all],
  ['norse','s',4.2,'Our ships sat shallow. We rowed up rivers, landed on beaches.',xC,{perf:{s:'point-left'}}],
  ['norse','t',2.6,'Did you know my grandma? Nour?',tC,{label:'nour'}],
  ['norse','s',3.6,'She read my sign aloud. Every night. Slowly.',xC,{dir:{s:{emotion:'warm'}}}],
  ['norse','s',3.6,'The first month, four words. By spring, all of it.',all],
  ['norse','g',3.6,'She learned her English here? She said television.',gC,{label:'english',dir:{g:{emotion:'shy'}}}],
  ['norse','s',2.8,'She was being modest. Also, take this.',xC],
  ['combIn',null,4.4,'',cam(640,360,1,640,350,1.14),{label:'comb'}],
  ['norse','s',4,'We carried combs. Diggers find them again and again.',xC],
  ['norse','s',3.4,'Hers. She lent it to me. My beard was a disgrace.',all],
  ['norse','s',3,'Now go to the woman who flies.',xC,{label:'goflight',perf:{s:'point'}}]
];
const act2=[
  ['flight','i',3,"Careful of the wing, sweetheart. She's old.",xC,{label:'ida'}],
  ['flight','i',3.6,"I'm Ida. I fly the mail, nineteen twenties.",all,{perf:{i:'present'}}],
  ['flight','t',2,'In a jacket like that?',tC],
  ['flight','i',3.6,'Open cockpit. The sky is freezing and it has no roof.',xC],
  ['flight','i',3.8,'1903: first controlled airplane flight. Twelve seconds.',all],
  ['flight','i',3.8,'Twenty years on, we were hauling letters across countries.',xC],
  ['flight','g',2.4,'And how did you find your way?',gC],
  ['flight','i',3.8,'Look down. Follow the river. Follow the railway.',xC,{perf:{i:'point-left'}}],
  ['flight','t',2.6,'Did Grandma ever follow anything?',tC],
  ['flight','i',3.8,'She sat under this wing and was afraid of airplanes.',xC,{label:'afraid',dir:{i:{emotion:'shy'}}}],
  ['closeG','g',3.8,'She flew once. To come here. To marry me.',CU,{label:'flew'}],
  ['closeG','g',3.4,'Held the armrest so hard her hand hurt for a week.',CU],
  ['flight','i',4,'She said so. She asked me how a thing that heavy stays up.',xC],
  ['flight','i',3.6,'Wings push air down. The air pushes the wing up.',all,{perf:{i:'present'}}],
  ['flight','i',3.4,'She said, "Good. Then I can do it again."',xC],
  ['flight','t',2,'Again? Where?',tC],
  ['ticket',null,4.6,'',cam(640,360,1,640,350,1.12),{label:'ticket'}],
  ['flight','g',3,'Two seats. She never told me.',gC,{dir:{g:{emotion:'exhausted'}}}],
  ['flight','g',3.4,'She was saving to take me home to see the sea.',two],
  ['flight','i',3.6,"Take my goggles. Tomorrow's lady likes a visitor.",xC,{label:'gotomorrow'}]
];
const act3=[
  ['space','v',3.6,'Welcome, travellers, to the World of Tomorrow!',xC,{label:'vera',perf:{v:'present'}}],
  ['space','t',2.4,"Tomorrow's in a history museum.",tC],
  ['space','v',2.6,"Yes. We don't discuss it.",xC,{dir:{v:{emotion:'deadpan'}}}],
  ['space','v',3.8,'1957: the first satellite. A beeping ball. Very exciting.',all],
  ['space','v',3,'1961: the first person in space.',xC],
  ['space','v',4,'1969: people walk on the Moon, and millions watch on TV.',all,{perf:{v:'point-left'}}],
  ['space','g',3,'I was seven. I fell asleep.',gC,{label:'seven'}],
  ['space','v',3.4,'She did not. She was ten, at a window.',xC],
  ['space','v',4,"A neighbour's television. A whole street looking in.",all],
  ['space','v',4,'She told me, "If they can go there, I can go anywhere."',xC,{label:'anywhere',dir:{v:{emotion:'warm'}}}],
  ['space','t',3,"I didn't know any of this about her.",tC,{dir:{t:{emotion:'shy'}}}],
  ['space','g',3,"Neither did I. I was married to her.",gC],
  ['space','v',3.4,'Did you ask?',xC],
  ['space',null,3,'',two,{label:'ask'}],
  ['closeG','g',3,'...I told her about my day.',CU,{dir:{g:{emotion:'shy'}}}],
  ['space','v',3.4,'She liked your day. She repeated it to us.',xC],
  ['space','v',3.2,'Under the television, young man.',all,{label:'under',perf:{v:'point-left'}}],
  ['tinIn',null,3.4,'',cam(640,360,1,640,350,1.16),{label:'tin'}],
  ['tree',null,6.5,'',cam(640,360,1,640,348,1.1),{label:'tree'}],
  ['found','g',3.8,'"Rafi. Cooks well. Burns the rice. Married him anyway."',gC,{label:'rice'}],
  ['found','t',3.2,'"Teo. Asks good questions when he bothers."',tC],
  ['found','t',2.6,'Grandpa. Where were you born?',two,{label:'born'}],
  ['found','g',4,'A blue house. By the sea. Sit down, this takes a while.',gC,{dir:{g:{emotion:'warm'}}}]
];
const tag=[
  ['treeTwo',null,5,'',cam(640,360,1,640,350,1.12),{label:'treeTwo'}],
  ['egypt',null,4,'',cam(640,360,1,640,350,1.18),{label:'egypt'}],
  ['egyptIn',null,4,'',cam(640,340,1.15,640,340,1.35),{label:'slide'}],
  ['egypt2','t',3,'Grandpa. On the back of her note. A number four.',all,{label:'four'}],
  ['egypt2','g',2.4,'...Do we knock?',all],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,53],[act1,73],[act2,77],[act3,76],[tag,21]];

function scenes(at){
  const T_=put('t',300,704,1.02,{z:501}),G_=put('g',462,698,1.04,{z:500}),X=id=>put(id,990,700,1.04,{z:502});
  const torch=prop('torch',W.torch(),84,-236,830,{ownerId:'t'}),note=prop('letter',W.letter(),84,-200,831,{ownerId:'g',scale:.65});
  const room=(id,name,art,placements,props=[])=>({id,name,...dusk,backdrop:art,placements,props});
  const insert=(id,name,art,props=[])=>room(id,name,art,[],props);
  return [
    {id:'ext',name:'City Museum',...night,backdrop:W.facade(),placements:[],props:[]},
    room('hall','The great hall',W.hall(),[T_,G_],[torch,note]),
    room('hallS','Company',W.hall(),[T_,G_,X('s')],[torch,note]),
    insert('letterIn',"Grandma's note",W.card([['For whoever finally asks.',46,'#2a4f8a'],['Walk my rounds, in order.',34],['1. The man with the boat.',34],['2. The woman with the wings.',34],['3. Tomorrow.',34],['Ask them. They remember.  - Nour',32,'#8c2f39']])),
    room('closeG','Rafi',W.hall(),[put('g',640,1130,2.4,{z:500})]),
    insert('title','Title card',W.title()),
    room('norse','The Viking Age',W.norse(),[T_,G_,X('s')],[torch,note,prop('comb',W.comb(),-84,-255,832,{ownerId:'s',start:at.comb-.1})]),
    insert('combIn','The comb',W.card([['ONE COMB, CARVED',34,'#8a6237'],['',200],['Lent by Nour. Return when tidy.',34]]),[prop('bigcomb',W.comb(),640,300,40,{scale:4.2})]),
    room('flight','Early flight',W.flight(),[T_,G_,X('i')],[torch,note,prop('goggles',W.goggles(),-84,-255,832,{ownerId:'i',start:at.gotomorrow})]),
    insert('ticket','A booklet',W.card([["NOUR'S SAVINGS BOOK",34,'#2a4f8a'],['Friday ............ 5',34],['Friday ............ 5',34],['Friday ............ 8  (good week)',34],['FOR: TWO SEATS. THE SEA.',46,'#8c2f39'],['Surprise him.',34]])),
    room('space','The Space Age',W.space(),[T_,G_,X('v')],[torch,note]),
    insert('tinIn','Under the television',W.card([['TAPED UNDER THE SET SINCE SPRING',30,'#8a6237'],['',190],['one biscuit tin',34]]),[prop('bigtin',W.tin(),640,310,40,{scale:3.2})]),
    insert('tree','The family tree',W.card([['OUR PEOPLE (so far)',42,'#2a4f8a'],['Her mother: sang flat, on purpose.',32],['Her father: mended nets.',32],['Nour: went anywhere.',32],['Rafi: ______    Teo: ______',32],['Fill in the rest. Ask each other.',34,'#8c2f39']])),
    room('found','The tin',W.space(),[T_,G_],[prop('tin',W.tin(),86,-245,830,{ownerId:'t'}),prop('letter',W.letter(),84,-200,831,{ownerId:'g',scale:.65})]),
    insert('treeTwo','A new line',W.card([['OUR PEOPLE (so far)',42,'#2a4f8a'],['Rafi: born in a blue house by the sea.',34],['Two boats. One goat. Terrible goat.',34],['Teo: asked.',44,'#8c2f39'],['(more on the back)',28,'#8a6237']])),
    insert('egypt','The next room',W.egypt(),[prop('lid',W.lid(),640,390,20)]),
    insert('egyptIn','The lid',W.egypt(),[prop('eyes',{...W.lid()},640,390,20,{path:[{at:at.slide,x:640,y:390},{at:at.slide+1,x:640,y:390},{at:at.slide+3.4,x:735,y:390}]})]),
    room('egypt2','Do not knock',W.egypt(),[T_,G_],[prop('lid',W.lid(),735,390,20),torch,note]),
    {id:'black',name:'Cut to black',...night,backdrop:black(),placements:[],props:[]}
  ];
}
const lit={handTarget:grip('torch','right',[0,30])},held={handTarget:grip('letter','right',[0,28])};
const pair=(x,te='neutral',ge='neutral')=>({t:{gaze:x,emotion:te,...lit},g:{gaze:x,emotion:ge,...held}});
const looks={
  hall:{t:{gaze:'g',emotion:'nervous',...lit},g:{gaze:'t',...held}},
  hallS:pair('s','nervous','nervous'),
  closeG:{g:{gaze:'camera',emotion:'shy'}},
  norse:{...pair('s'),s:{gaze:'t',emotion:'confident',handTarget:grip('comb','left',[0,30])}},
  flight:{...pair('i'),i:{gaze:'t',emotion:'warm',handTarget:grip('goggles','left',[0,30])}},
  space:{...pair('v'),v:{gaze:'t',emotion:'warm'}},
  found:{t:{gaze:'g',emotion:'warm',handTarget:grip('tin','right',[0,40])},g:{gaze:'t',emotion:'warm',...held}},
  egypt2:{t:{gaze:'g',emotion:'nervous',...lit},g:{gaze:'t',emotion:'suspicious',...held}}
};

export default ()=>show.build({
  number:1,name:"Grandma's Rounds",brief:"A boy and his grandfather follow Grandma's clues through a museum after closing.",acts,scenes,looks,
  overlays:at=>[
    {type:'lower-third',start:at.ext+.4,duration:2.8,title:'City Museum',detail:'Four hours after closing'},
    {type:'lower-third',start:at.sten+.2,duration:3,title:'Exhibit 1',detail:'Viking Age traveller'},
    {type:'lower-third',start:at.ida+.2,duration:2.8,title:'Exhibit 2',detail:'Airmail pilot, 1920s'},
    {type:'lower-third',start:at.vera+.2,duration:3,title:'Exhibit 3',detail:'Space Age tour guide'}
  ],
  sound(at,{q,bed}){
    bed('wind_breeze',0,at.hello,.6);bed('music_mystery_pizzicato',0,at.letter,.8,'music',{fadeOut:.3});
    bed('amb_studio_room',at.hello,at.title,.7);bed('music_warm_pad',at.letter,at.horn,.7,'music',{fadeOut:.2});
    q('paper_rustle',at.letter,{gain:.4});for(let i=0;i<3;i++)q('footstep_tile',at.horn+i*.6,{gain:.4});q('impact_thud',at.boom,{gain:.45});
    bed('music_suspense_pulse',at.boom,at.yesdear,.5,'music',{fadeOut:.2});bed('music_warm_pad',at.yesdear,at.title,.75,'music',{fadeOut:.3});
    q('music_fanfare_short',at.title+.2,{kind:'music',gain:.7});bed('amb_studio_room',at.title,at.egypt,.7);
    bed('music_mystery_pizzicato',at.title+2.5,at.horns,.8,'music',{fadeOut:.2});q('music_comedy_punctuation',at.horns+1,{kind:'music',gain:.45});
    bed('music_mystery_pizzicato',at.horns+2.2,at.nour,.7,'music',{fadeOut:.3});bed('music_warm_pad',at.nour,at.ida,.75,'music',{fadeOut:.3});
    q('commercial_sparkle',at.comb,{gain:.35});q('footstep_wood',at.goflight,{gain:.4});
    bed('wind_breeze',at.ida,at.vera,.45);bed('music_mystery_pizzicato',at.ida,at.afraid,.75,'music',{fadeOut:.2});bed('music_warm_pad',at.afraid,at.vera,.75,'music',{fadeOut:.3});
    q('paper_rustle',at.ticket,{gain:.45});q('fabric_rustle',at.gotomorrow,{gain:.4});
    q('commercial_sparkle',at.vera,{gain:.4});bed('music_news_bed',at.vera,at.seven,.65,'music',{fadeOut:.3});q('sonar_ping',at.vera+10,{gain:.3,duration:2});
    bed('music_warm_pad',at.seven,at.under,.65,'music',{fadeOut:.3});q('drawer_open',at.tin,{gain:.45});q('paper_rustle',at.tree,{gain:.45});
    q('music_romantic_swell',at.tree+.3,{kind:'music',gain:.6});bed('music_warm_pad',at.tree+4,at.egypt,.75,'music',{fadeOut:.3});
    bed('wind_breeze',at.egypt,at.black,.4);bed('music_suspense_pulse',at.egypt,at.black,.65,'music',{fadeOut:.3});
    q('door_open_creak',at.slide+1,{gain:.5,duration:2.4});q('door_knock',at.four+3.2,{gain:.45});q('music_suspense_stab',at.black,{kind:'music',gain:.35,duration:1.8});
  }
});
