// ONE BAG, episode one: "Kettle Notch". Perry climbs to 2,900 metres with a snorkel and no coat.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,day,dusk,night,grip} from '../kit.mjs';

const wide=cam(640,360,1,640,364,1.06),L=cam(400,384,1.7),M=cam(640,384,1.7),Rt=cam(890,384,1.7),
  LM=cam(490,382,1.45),MR=cam(780,382,1.45),all=cam(640,372,1.12),CU=cam(640,330,1.25,640,326,1.36),still=cam(640,360,1,640,350,1.12);
const cold=[
  ['land',null,2.6,'',cam(640,360,1.14,560,356,1.04),{label:'land'}],
  ['host','p',3.4,"Welcome to One Bag. I'm Perry Quill.",cam(640,384,1.5),{label:'hello',perf:{p:'big-wave'}}],
  ['host','p',3.2,'One town. One week. One bag.',cam(640,384,1.7)],
  ['meet','b',2.4,'Where is your coat?',L,{label:'where'}],
  ['meet','p',2.8,'I packed very efficiently.',Rt,{dir:{p:{gaze:'b'}}}],
  ['meet','b',2.4,'That is a ball gown.',L],
  ['meet','p',2.6,"It's floor length. Very practical.",Rt],
  ['meet','b',2.2,'It is minus eight.',L],
  ['meet','p',3,"And I've never felt more alive.",MR,{dir:{p:{gaze:'camera'}}}],
  ['meet','b',2,'Open the bag.',L,{label:'open'}],
  ['bagview',null,4,'',still,{label:'bag'}],
  ['bagview','p',2.8,'Snorkel. Waffle iron. A trophy.',cam(640,350,1.12,640,340,1.2),{offscreen:true}],
  ['meet','b',2.2,'A trophy for what?',L,{label:'trophy'}],
  ['meet','p',2.6,'Second place. Polite Driving.',Rt,{perf:{p:'present'}}],
  ['meet','b',2,'And the coat?',LM],
  ['hanger','p',3.2,'...I brought the hanger.',cam(640,384,1.6,640,380,1.75),{label:'hanger'}],
  ['title',null,4.4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['street','p',3.2,'Kettle Notch. Population: ninety.',cam(640,360,1.04),{label:'town',dir:{p:{gaze:'camera'}}}],
  ['street','b',2.6,'Eighty-nine. Gerald moved.',L],
  ['street','p',3,'A town with one street, and it goes up.',M,{dir:{p:{gaze:'camera'}}}],
  ['street','b',3,'You sleep at Mrs. Hodge. Top of the up.',LM],
  ['street','p',2.4,'Is there a taxi?',M],
  ['street','b',2,'There is a goat.',L,{label:'goat'}],
  ['street',null,2.6,'',cam(890,500,1.7),{label:'goatlook'}],
  ['inn','h',3,'Come in, you poor blue thing.',Rt,{label:'inn'}],
  ['inn','p',3,'I run warm. Ask anyone.',M,{label:'warm'}],
  ['inn','h',3.4,'House rule. You give one thing, you take one thing.',cam(640,360,1.02),{perf:{h:'present'}}],
  ['inn','p',2.4,'Anything I like?',M],
  ['inn','h',2.6,'Anything somebody left.',MR],
  ['inn','p',3,'Then I offer you this magnificent trophy.',M,{label:'offer',perf:{p:'present'}}],
  ['inn','h',2,'No.',Rt],
  ['inn','p',2.2,'It says Polite.',M],
  ['inn','h',2.6,"I've got four. I'll take the hanger.",Rt,{label:'take'}],
  ['inn','p',2.6,'And for that, one coat, please.',M,{label:'please'}],
  ['inn','h',3.2,'For a hanger? You get a mitten.',Rt,{label:'mitten'}],
  ['inn',null,2.4,'',cam(640,384,1.75),{label:'mittenBeat'}],
  ['inn','p',2.4,'...Just the one?',M],
  ['inn','h',2.4,'You just gave one thing.',MR],
  ['juno','j',3.6,'I told her to pack a coat.',cam(640,360,1,640,360,1.06),{label:'juno'}],
  ['juno','j',3.4,'She said a coat is just a big shirt.',cam(640,362,1.1)],
  ['juno',null,2.4,'',cam(640,362,1.14)]
];
const act2=[
  ['ledge','p',3.4,'Every travel show needs a local delicacy.',cam(640,362,1.08),{label:'ledge',dir:{p:{gaze:'camera'}}}],
  ['ledge','a',2.4,'Cliff cheese.',Rt,{label:'cc'}],
  ['ledge','a',3.2,'Six years on the ledge. Then pressed, hot.',Rt,{perf:{a:'present'}}],
  ['ledge','p',2.4,'Marvellous. Press me one.',M],
  ['ledge','a',2.6,'Press broke in April.',Rt],
  ['ledge','p',2.8,'So nobody has eaten it since April?',M],
  ['ledge','a',2.6,'We have eaten it. We have not enjoyed it.',MR],
  ['ledge','b',2.6,'She has a waffle iron.',L,{label:'snitch',perf:{b:'point-left'},dir:{b:{gaze:'a'}}}],
  ['ledge','p',1.8,'Bettina!',M,{dir:{p:{gaze:'b',emotion:'nervous'}}}],
  ['ledge','a',2.4,'Stove kind? No plug?',Rt],
  ['ledge','p',2.2,'...Stove kind.',M],
  ['ledge','a',3.2,'For that iron, I give you my coat.',Rt,{label:'deal'}],
  ['coatCard',null,4,'',still,{label:'coatCard'}],
  ['ledge','b',2.2,'Take it. Take it now.',L,{dir:{b:{gaze:'p'}}}],
  ['ledge','p',2.6,'No. Not the iron.',M,{label:'no',perf:{p:'arms-folded'}}],
  ['ledge','b',3,'You will lose a toe for breakfast food?',LM,{dir:{b:{gaze:'p'},p:{gaze:'b'}}}],
  ['ledge','p',3,'I have nine others.',M],
  ['ledge',null,2.4,'',LM,{dir:{p:{gaze:'none',emotion:'shy'},b:{gaze:'p'},a:{gaze:'p'}}}],
  ['quiet','p',3.6,"I'm on the road two hundred nights a year.",cam(640,384,1.5,640,382,1.62),{label:'quiet'}],
  ['quiet','p',3.6,'Every hotel room smells of somebody else.',cam(640,382,1.62,640,382,1.7)],
  ['quiet','p',4,'I make one waffle, and it smells like my kitchen.',cam(640,382,1.7,640,380,1.75)],
  ['quiet',null,2.6,'',cam(640,380,1.75)],
  ['ledge','a',2.4,'Hm. That is a good reason.',Rt,{dir:{a:{gaze:'p',emotion:'warm'}}}],
  ['ledge','a',2.6,'Keep it. Keep your cold, too.',Rt],
  ['ledge',null,2,'',cam(640,372,1.12),{label:'goatsteal'}],
  ['ledge','p',2.4,'The goat has my tie.',cam(760,453,1.35),{label:'tiegone',dir:{p:{gaze:'goat',emotion:'nervous'}}}],
  ['ledge','a',2.4,"House rule. She'll owe you one.",MR]
];
const act3=[
  ['climb','p',3.6,'Four a.m. We climb the Knuckle for sunrise.',cam(640,362,1.08),{label:'climb',dir:{p:{gaze:'camera'}}}],
  ['climb','b',2.6,'Stay close. Wind is coming.',L],
  ['climb',null,3,'',all,{label:'gust'}],
  ['climb','b',2.4,'The lantern is out. We turn back.',L,{label:'out'}],
  ['climb','j',3,"Perry, I can't feel the record button.",Rt,{label:'junocold'}],
  ['climb','p',2.4,'Nobody turns back. Hold this.',M,{label:'hold',dir:{p:{gaze:'j'}}}],
  ['camp',null,3.8,'',cam(640,360,1.12,640,366,1.02),{label:'camp'}],
  ['camp','b',2.6,'You packed a beach umbrella?',L],
  ['camp','p',3,'It was a very optimistic morning.',M],
  ['camp','j',2.8,"It's stopping the wind.",Rt],
  ['camp','p',2.6,'Now. Who wants a cliff cheese waffle?',M,{label:'who',perf:{p:'present'}}],
  ['camp',null,3,'',cam(640,420,1.5,640,420,1.6),{label:'cook'}],
  ['camp','b',2.6,'...Oh. That is very good.',L,{label:'good',dir:{b:{emotion:'warm'}}}],
  ['camp','j',2.4,'It smells like a kitchen.',Rt],
  ['camp','p',2.2,'Yeah. It does.',M,{dir:{p:{emotion:'shy'}}}],
  ['crowd','a',2.8,'We smelled it from the town.',Rt,{label:'crowd'}],
  ['crowd','h',2.8,'Eighty-nine people are on their way.',L],
  ['crowd','p',2.8,"Then you'd better have the iron.",M,{label:'give',dir:{p:{gaze:'a'}}}],
  ['crowd','a',2.2,'You said no.',Rt],
  ['crowd','p',3.4,'I said not for a coat. For a kitchen, yes.',M],
  ['crowd',null,2.4,'',cam(760,382,1.45),{label:'weigh'}],
  ['crowd','a',2.8,'Give one. Take one.',Rt,{label:'rule',dir:{a:{emotion:'warm'}}}],
  ['dawn',null,4.2,'',cam(640,370,1.2,640,360,1),{label:'dawn'}],
  ['dawn','pc',3.4,'Kettle Notch. Come for the view.',cam(640,384,1.5,640,382,1.62),{label:'view'}],
  ['dawn','b',2,'Bring a coat.',L,{label:'bring'}]
];
const tag=[
  ['bye','h',2.6,'Where to next week?',L,{label:'bye'}],
  ['bye','pc',2.8,'A desert. And this time I learned.',M],
  ['bye',null,2.4,'',cam(640,384,1.6),{label:'unzip'}],
  ['woolCard',null,4.4,'',still,{label:'wool'}],
  ['juno2','j',3,'I told her to pack a hat.',cam(640,360,1,640,360,1.08),{label:'juno2'}],
  ['juno2',null,3.2,'',cam(640,362,1.14)],
  ['goatEnd',null,3.6,'',cam(640,360,1,640,372,1.16),{label:'goatEnd'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,56],[act1,70],[act2,79],[act3,71],[tag,24]];

function scenes(at){
  const sc=(id,name,light,backdrop,placements,props=[])=>({id,name,...light,backdrop,placements,props});
  const B=(x=380,o={})=>put('b',x,698,1.04,{z:501,...o}),P_=(x=640,o={})=>put('p',x,700,1.04,{z:500,...o});
  const held=(id,art,owner,x,y,o={})=>prop(id,art,x,y,830,{ownerId:owner,...o});
  const bagAt=(x,o={})=>prop('bag',W.bag(),x,704,560,o);
  const goat=(x,o={})=>prop('goat',W.goat(),x,620,520,o);
  return [
    sc('land','The landing',day,W.landing(),[put('p',560,690,.9,{z:500,path:[{at:at.land,x:980,y:660},{at:at.land+2.4,x:600,y:690}]})],[bagAt(330)]),
    sc('host','To camera',day,W.landing(),[P_(640)],[bagAt(780),held('tie',W.tie(),'p',0,-262)]),
    sc('meet','Bettina',day,W.landing(),[B(400),P_(880)],[bagAt(640),held('tie',W.tie(),'p',0,-262),held('trophy',W.trophy(),'p',92,-214,{start:at.trophy})]),
    sc('bagview','In the bag',day,W.bagview(),[]),
    sc('hanger','The hanger',day,W.landing(),[P_(640)],[held('hanger',W.hanger(),'p',90,-240),held('tie',W.tie(),'p',0,-262)]),
    sc('title','Title card',day,W.title(),[]),
    sc('street','The street',day,W.street(),[B(400),P_(640)],[bagAt(760),goat(940),held('tie',W.tie(),'p',0,-262)]),
    sc('inn','Mrs. Hodge',dusk,W.inn(),[B(330),P_(640),put('h',950,700,1.04,{z:502})],[held('tie',W.tie(),'p',0,-262),
      held('trophy',W.trophy(),'p',92,-214,{start:at.warm,end:at.take+1}),held('hanger',W.hanger(),'h',-88,-222,{start:at.take+1}),
      held('mitten',W.mitten(),'p',92,-206,{start:at.mitten+1.4})]),
    sc('juno','Camera operator, to camera',dusk,W.inn(),[put('j',640,850,1.5,{z:500})]),
    sc('ledge','The cheese ledge',day,W.ledge(),[B(400),P_(640),put('a',900,700,1.04,{z:502})],[
      held('cheese',W.cheese(),'a',-88,-200),held('iron',W.iron(),'p',92,-225,{start:at.snitch+1}),held('mitten',W.mitten(),'p',-88,-190),
      held('tie',W.tie(),'p',0,-262,{end:at.goatsteal+1}),goat(1150,{end:at.goatsteal}),
      prop('goatS',W.goat(),1150,610,600,{start:at.goatsteal,path:[{at:at.goatsteal+.9,x:760,y:610},{at:at.goatsteal+1.9,x:1150,y:610}]}),
      prop('tieRun',W.tie(),760,510,610,{start:at.goatsteal+1,path:[{at:at.goatsteal+1.9,x:1180,y:510}]})]),
    sc('coatCard','The offer',day,W.card([['THE COAT OF ANSELM',44,'#c4472f'],['goat wool, four layers',34],['two inside pockets',34],['has been warm since 1998',34],['PRICE: one waffle iron',44,'#2f6b57']]),[]),
    sc('quiet','Perry, quietly',dusk,W.ledge(),[P_(640)],[held('iron',W.iron(),'p',92,-225)]),
    sc('climb','The path',night,W.summit(),[B(400),P_(640),put('j',890,700,1.04,{z:502})],[held('lit',W.lantern(),'b',92,-200,{end:at.out}),held('dark',W.iron(),'b',92,-200,{start:at.out,scale:.01}),bagAt(770,{end:at.hold+.6}),held('umb',W.hanger(),'j',0,0,{scale:.01})]),
    sc('camp','Under the umbrella',night,W.summit(),[B(400),P_(640),put('j',890,700,1.04,{z:502})],[
      prop('umbrella',W.umbrella(),640,704,200,{scale:1.8}),prop('stove',W.stove(),765,704,600),prop('lit',W.lantern(),250,650,610),
      held('ironC',W.iron(),'p',92,-225),held('wf',W.waffle(),'b',80,-240,{start:at.good-.2}),held('wfj',W.waffle(),'j',-80,-240,{start:at.good+1})]),
    sc('crowd','Company',night,W.summit(),[put('h',430,698,1.04,{z:501}),P_(640),put('a',900,700,1.04,{z:502})],[
      prop('stove',W.stove(),770,704,600),held('lant',W.lantern(),'h',-90,-200),
      held('ironG',W.iron(),'p',92,-225,{end:at.rule+1.2}),held('ironA',W.iron(),'a',-92,-225,{start:at.rule+1.2})]),
    sc('dawn','Sunrise on the Knuckle',day,W.summit(true),[B(400),put('pc',640,700,1.04,{z:500}),put('a',900,700,1.04,{z:499})],[held('wf',W.waffle(),'b',80,-240),held('ironA',W.iron(),'a',-92,-225)]),
    sc('bye','Going down',day,W.landing(),[put('h',400,698,1.04,{z:501}),put('pc',640,700,1.04,{z:500})],[bagAt(830)]),
    sc('woolCard','Packed for next week',day,W.card([['PACKED FOR: THE DESERT',40,'#c4472f'],['wool jumpers ........ 16',36],['mittens ............. 1',36],['umbrella ............ 0',36],['water ............... 0',36,'#c4472f']]),[]),
    sc('juno2','Camera operator, again',day,W.landing(),[put('j',640,850,1.5,{z:500})]),
    sc('goatEnd','Elsewhere',day,W.street(),[],[prop('goat',W.goat({tie:true}),640,660,520,{scale:2})]),
    sc('black','Cut to black',night,black(),[])
  ];
}
const g=(id,hand='right')=>({handTarget:grip(id,hand,[0,30])});
const iron=id=>({handTarget:grip(id,'right',[0,66])});
const looks={
  land:{p:{gaze:'camera'}},host:{p:{gaze:'camera'}},
  meet:{b:{gaze:'p'},p:{gaze:'b'}},hanger:{p:{gaze:'camera',emotion:'shy',...g('hanger')}},
  street:{b:{gaze:'p'},p:{gaze:'b'}},
  inn:{b:{gaze:'p'},p:{gaze:'h'},h:{gaze:'p',...g('hanger','left')}},juno:{j:{gaze:'camera'}},juno2:{j:{gaze:'camera',emotion:'deadpan'}},
  ledge:{b:{gaze:'p'},p:{gaze:'a',...iron('iron')},a:{gaze:'p',...g('cheese','left')}},
  quiet:{p:{gaze:'camera',emotion:'shy',...iron('iron')}},
  climb:{b:{gaze:'p'},p:{gaze:'b'},j:{gaze:'p'}},
  camp:{b:{gaze:'p',emotion:'suspicious',...g('wf')},p:{gaze:'b',emotion:'confident',...iron('ironC')},j:{gaze:'p',...g('wfj','left')}},
  crowd:{h:{gaze:'p',...g('lant','left')},p:{gaze:'h',emotion:'warm'},a:{gaze:'p'}},
  dawn:{b:{gaze:'pc',emotion:'warm',...g('wf')},pc:{gaze:'camera'},a:{gaze:'pc',emotion:'warm',handTarget:grip('ironA','left',[0,66])}},
  bye:{h:{gaze:'pc'},pc:{gaze:'h'}}
};

const make=()=>show.build({
  number:1,name:'Kettle Notch',brief:'A travel presenter brings one bag to a mountain town, and no coat.',acts,scenes,looks,
  overlays:at=>[
    {type:'lower-third',start:at.land+.2,duration:2.3,title:'Kettle Notch',detail:'Elevation 2,900 m. Minus 8.'},
    {type:'lower-third',start:at.where+.2,duration:2.6,title:'Local guide',detail:'Owns three coats'},
    {type:'lower-third',start:at.juno+.3,duration:3,title:'Camera operator',detail:'Coats packed: two'},
    {type:'lower-third',start:at.cc+2.6,duration:2.6,title:'Keeper of the ledge',detail:'Cheese turned daily'},
    {type:'lower-third',start:at.juno2+.3,duration:2.6,title:'Camera operator',detail:'Still cold'}
  ],
  sound(at,{q,bed}){
    bed('wind_breeze',0,at.title,.7);bed('music_warm_pad',0,at.where,.8,'music',{fadeOut:.3});
    bed('music_mystery_pizzicato',at.where,at.hanger,.75,'music',{fadeOut:.2});
    q('fabric_rustle',at.bag,{gain:.45});q('music_sad_trombone',at.hanger+2,{kind:'music',gain:.35});
    q('station_comedy_bumper',at.title,{kind:'music',gain:.6});bed('music_warm_pad',at.title+2.2,at.town,.8,'music');
    bed('amb_outdoor_park',at.town,at.inn,.7);bed('music_mystery_pizzicato',at.town,at.inn,.8,'music',{fadeOut:.3});
    q('goose_honk',at.goatlook+.5,{gain:.25});
    bed('amb_studio_room',at.inn,at.ledge,.75);q('door_open_creak',at.inn,{gain:.35});
    bed('music_warm_pad',at.inn,at.juno,.6,'music',{fadeOut:.3});q('fabric_rustle',at.mitten+1.4,{gain:.4});
    bed('music_mystery_pizzicato',at.juno+6,at.ledge,.6,'music');
    bed('wind_breeze',at.ledge,at.climb,.6);bed('music_mystery_pizzicato',at.ledge,at.no,.7,'music',{fadeOut:.2});
    q('clipboard_clack',at.coatCard,{gain:.4});q('music_suspense_stab',at.no,{kind:'music',gain:.3});
    bed('music_warm_pad',at.quiet,at.goatsteal,.85,'music',{fadeOut:.3});
    q('whoosh_fast',at.goatsteal+.4,{gain:.45});q('goose_honk',at.goatsteal+1.1,{gain:.25});bed('music_mystery_pizzicato',at.goatsteal,at.climb,.7,'music');
    bed('wind_storm',at.climb,at.camp,.55);bed('wind_breeze',at.camp,at.dawn,.6);
    bed('music_suspense_pulse',at.climb,at.hold+1.5,.55,'music',{fadeOut:.2});q('whoosh_slow',at.gust,{gain:.5});q('impact_thud',at.camp+.1,{gain:.35});
    bed('music_mystery_pizzicato',at.camp,at.cook,.6,'music',{fadeOut:.2});bed('sizzle_pan',at.cook,at.good+2,.45,'sfx',{fadeOut:.5});
    bed('music_warm_pad',at.cook,at.dawn,.8,'music',{fadeOut:.3});q('crowd_applause_small',at.rule+1.2,{gain:.3});
    q('music_romantic_swell',at.dawn,{kind:'music',gain:.75});bed('music_warm_pad',at.dawn,at.bye,.75,'music',{fadeOut:.3});bed('wind_breeze',at.dawn,at.black,.55);
    bed('music_mystery_pizzicato',at.bye,at.black,.65,'music',{fadeOut:.2});q('fabric_rustle',at.unzip,{gain:.45});
    q('music_comedy_punctuation',at.goatEnd+1.5,{kind:'music',gain:.55});
  }
});
export default make;
