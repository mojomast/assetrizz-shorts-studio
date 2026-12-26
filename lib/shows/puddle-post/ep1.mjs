// PUDDLE POST, episode one: "Three Letters". The wind takes the post on Pip's first day.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,shake,day,night,grip} from '../kit.mjs';

const wide=cam(640,360,1,640,362,1.06),still=cam(640,360,1);
const pC=cam(420,390,1.7),mC=cam(720,390,1.6),bC=cam(900,400,1.7),duo=cam(560,390,1.4);
const vL=cam(560,390,1.45),vR=cam(790,390,1.42),vD=cam(640,385,1.3);
const to={dir:{p:{gaze:'camera'}}};
const cold=[
  ['lane',null,3.2,'',cam(640,360,1.12,640,352,1),{label:'open'}],
  ['office','p',2.8,'Hello! I am Pip.',pC,{label:'hello',perf:{p:'big-wave'},...to}],
  ['office','p',3.2,'Today I carry the letters!',pC,to],
  ['office','m',3,'Good morning, Pip. Here is your bag.',mC,{label:'bag',perf:{m:'present'}}],
  ['office','p',2.4,'My very own bag!',pC,{perf:{p:'celebrate'}}],
  ['office','b',2.6,'Beep! Time to count.',bC,{label:'count'}],
  ['three',null,1.6,'',still,{label:'three'}],
  ['three','b',2,'One.',cam(440,380,1.3),{offscreen:true}],
  ['three','b',2,'Two.',still,{offscreen:true}],
  ['three','b',2.2,'Three! Three letters!',cam(840,380,1.3),{offscreen:true}],
  ['office','m',3.2,'Every letter has a shape.',mC],
  ['office','m',3.2,'Every door has a shape, too.',mC,{perf:{m:'point'}}],
  ['office','p',2.8,'I match the shapes!',pC,{label:'match',perf:{p:'nod'}}],
  ['gust','p',2.2,'Off I go!',duo,{label:'off',perf:{p:'big-wave'}}],
  ['gust',null,2,'',cam(560,390,1.2),{label:'wind'}],
  ['gust','b',2,'Beep! Wind!',shake(640,370,1.15,9),{label:'whoosh',perf:{b:'surprised'}}],
  ['gust','p',2.4,'The letters! All three!',pC,{label:'gone',perf:{p:'surprised'},dir:{p:{emotion:'nervous'}}}],
  ['title',null,4.4,'',cam(640,360,1,640,354,1.07),{label:'title'}]
];
const act1=[
  ['calm','p',2.8,'Oh no. Oh no, oh no.',pC,{label:'calm',perf:{p:'nervous'}}],
  ['calm','m',3.6,'Deep breath, Pip. Then we look.',mC,{perf:{m:'present'}}],
  ['calm',null,2.6,'',duo,{label:'breath'}],
  ['calm','p',2.4,'Okay. I am looking.',pC,{dir:{p:{emotion:'confident'}}}],
  ['calm','p',3.2,'Will you help me look, too?',pC,{perf:{p:'present'},...to}],
  ['find','p',3.4,'A letter is in the puddle. Where?',still,{label:'find',offscreen:true}],
  ['find',null,3.6,'',cam(640,360,1,640,360,1.08),{label:'think'}],
  ['find','p',3,'There! Next to the boot!',cam(760,360,1.25,780,360,1.3),{label:'found',offscreen:true}],
  ['found','p',3,'It has a red circle.',pC,{label:'hold1',...to}],
  ['found','p',4,'Letter, letter, where do you go?',duo,{label:'chant',perf:{p:'dance'}}],
  ['found','p',4,'Find the shape, and then you know!',pC,{perf:{p:'dance'}}],
  ['red','p',3,'A red door. A red circle!',cam(520,390,1.35),{label:'red'}],
  ['red','p',2,'Knock, knock!',vL,{label:'knock1',perf:{p:'point'}}],
  ['redOpen','t',3,'Tweet, tweet! Who is there?',vR,{label:'tweet',perf:{t:'surprised'}}],
  ['redOpen','p',3,'Hello! I have post.',vL,{perf:{p:'present'}}],
  ['redOpen','t',3,'Post? For me?',vR,{label:'give1'}],
  ['redOpen',null,2.4,'',vD],
  ['redOpen','t',3.6,'It is from my gran! She drew a worm.',vR,{label:'gran',perf:{t:'celebrate'}}],
  ['redOpen','p',2.4,'What a nice worm.',vL],
  ['redOpen','t',3,'Thank you, Pip! Tweeeet!',vR,{perf:{t:'dance'}}],
  ['redOpen','p',2.6,'One letter home. Two to find!',vL,{label:'onehome',...to}]
];
const act2=[
  ['park',null,3,'',cam(640,360,1,700,340,1.12),{label:'park'}],
  ['park','b',3,'Beep. I see a square.',cam(520,390,1.45),{label:'square',perf:{b:'point'}}],
  ['park','p',3,'Up in the tree!',cam(520,390,1.45),{perf:{p:'point'},dir:{p:{gaze:'treeletter'}}}],
  ['tree',null,3.2,'',cam(860,300,1.55,880,280,1.75),{label:'tree'}],
  ['park','p',2.6,'It is too high for me.',pC,{dir:{p:{emotion:'nervous'}}}],
  ['park','b',3,'I am small. But I can go boing.',cam(640,400,1.6),{label:'boingline'}],
  ['boing',null,3.6,'',cam(760,370,1.25),{label:'boing'}],
  ['boing','b',2.8,'Boing! Got it!',cam(760,370,1.25),{label:'gotit',perf:{b:'celebrate'}}],
  ['park','p',3,'You did it, Beep!',duo,{label:'did',perf:{p:'celebrate'}}],
  ['park','b',3,'Blue square. Blue door.',cam(640,400,1.6)],
  ['blue','p',3,'This door is very big.',cam(520,390,1.3),{label:'blue'}],
  ['blue','p',2,'Knock, knock!',vL,{label:'knock2',perf:{p:'point'}}],
  ['blue',null,2.6,'',cam(820,380,1.3,860,380,1.45),{label:'wait'}],
  ['blueOpen','w',3,'Um. Hello.',vR,{label:'bramble'}],
  ['blueOpen','p',3,'Hello, Bramble! I have post.',vL,{perf:{p:'present'}}],
  ['blueOpen','w',3.6,'Oh. I never get post.',vR,{dir:{w:{gaze:'none'}}}],
  ['blueOpen','p',3,'You do today. See? A square!',vL,{label:'give2'}],
  ['blueOpen',null,2.6,'',vD],
  ['invite',null,4.5,'',cam(640,360,1,640,350,1.1),{label:'invite'}],
  ['invite','w',3.4,'"Please come to tea. Love, Mo."',cam(640,350,1.1),{offscreen:true}],
  ['blueOpen','w',3.4,'Tea? With friends? With me?',vR,{label:'tea',perf:{w:'surprised'},dir:{w:{emotion:'warm'}}}],
  ['blueOpen','p',3,'Yes! With you!',vL,{perf:{p:'nod'}}],
  ['blueOpen','w',3.6,'I will brush my ears.',vR,{label:'ears',perf:{w:'celebrate'}}],
  ['blueOpen','p',3,'Two letters home. One to find!',vL,{label:'twohome',...to}]
];
const act3=[
  ['lane','b',3,'Beep. Yellow letter. Where?',cam(720,400,1.5),{label:'yellow'}],
  ['lane','p',3,'Not in the puddle.',pC,{label:'look1',perf:{p:'think'}}],
  ['lane','p',2.6,'Not in the flowers.',pC,{perf:{p:'think'}}],
  ['lane','p',3,'I lost it. I am a bad letter carrier.',cam(420,390,1.55,420,390,1.75),{label:'sad',dir:{p:{emotion:'nervous',gaze:'none'}}}],
  ['lane',null,2.4,'',cam(560,390,1.4)],
  ['lane','b',3.4,'You found two. That is good counting.',cam(720,400,1.5),{label:'comfort'}],
  ['lane','p',2.8,'Deep breath. Then we look.',pC,{label:'breath2',dir:{p:{emotion:'confident'}}}],
  ['lane',null,2.6,'',cam(560,390,1.4),{label:'breathe'}],
  ['lane','b',3,'Beep! Your hat!',cam(720,400,1.5),{label:'hat',perf:{b:'point'}}],
  ['hat',null,3.6,'',cam(640,360,1.25,640,350,1.4),{label:'hatshot'}],
  ['lane','p',3,'It was on my head!',pC,{label:'head',perf:{p:'surprised'}}],
  ['lane','b',2.4,'Ha. Ha. Ha. Beep.',cam(720,400,1.6),{perf:{b:'laugh'}}],
  ['star',null,3.2,'',cam(640,360,1,640,350,1.12),{label:'star'}],
  ['lane','p',3,'A yellow star. Who has a star?',pC,{label:'who',perf:{p:'think'}}],
  ['lane','b',3,'Look at your bag.',cam(720,400,1.5),{label:'lookbag',perf:{b:'point'}}],
  ['lane','p',3.2,'A star! It is for ME!',pC,{label:'forme',perf:{p:'celebrate'}}],
  ['pip',null,2.4,'',still,{label:'openIt'}],
  ['pip','m',5,'"Dear Pip. Happy first day. Come to tea!"',cam(640,360,1,640,350,1.08),{offscreen:true}],
  ['party','m',3,'You found every door, Pip.',cam(560,390,1.35),{label:'party'}],
  ['party','t',2.8,'Tweet! I brought cupcakes!',cam(400,400,1.6),{perf:{t:'present'}}],
  ['party','w',3.2,'I brushed my ears.',cam(900,385,1.55),{label:'brushed',perf:{w:'nod'}}],
  ['party','p',3,'They look very nice.',cam(640,390,1.5),{dir:{p:{gaze:'w'}}}],
  ['party','b',3,'Beep. Five friends. Five cupcakes.',cam(640,372,1.1),{label:'five'}],
  ['party','p',3.6,'Thank you for helping me look!',cam(640,370,1.2,640,372,1.3),{label:'thanks',perf:{p:'big-wave'},...to}]
];
const tag=[
  ['moon',null,4.5,'',cam(640,360,1,700,350,1.14),{label:'moon'}],
  ['moon','b',3.2,'I wrote a letter, too.',cam(480,400,1.55),{label:'wrote'}],
  ['moon','p',2.6,'Who is it for, Beep?',cam(480,400,1.55)],
  ['moonCard',null,4,'',cam(640,360,1,640,350,1.14),{label:'moonCard'}],
  ['moon','p',3,'...That is a very high door.',cam(480,400,1.6,500,390,1.7),{label:'high',dir:{p:{gaze:'camera',emotion:'nervous'}}}],
  ['moon',null,4.6,'',cam(640,360,1.15,780,300,1.5),{label:'lookup',perf:{p:'think'},dir:{p:{gaze:'camera'},b:{gaze:'camera'}}}],
  ['black',null,2,'',still,{label:'black'}]
];
const acts=[[cold,55],[act1,65],[act2,80],[act3,74],[tag,26]];

function scenes(at){
  const set=(id,name,backdrop,placements=[],props=[],o=day)=>({id,name,...o,backdrop,placements,props});
  const bagOn=()=>prop('bag',W.bag(),-52,-150,840,{ownerId:'p'});
  const held=(id,art,owner,o={})=>prop(id,art,66,-200,850,{ownerId:owner,...o});
  const P_=(x=420,o={})=>put('p',x,696,1.08,{z:520,...o});
  const M_=put('m',720,696,1.06,{z:510}),B_=put('b',900,694,.98,{z:515});
  const desk=prop('counter',W.counter(),900,718,516,{scale:.72});
  return [
    set('lane','Puddle Lane',W.lane(),[P_(420),put('b',720,694,.98,{z:515})],[bagOn(),
      prop('capletter',W.yellowLetter(),0,-392,860,{ownerId:'p',scale:.8,start:at.yellow,end:at.head+1}),
      held('yl',W.yellowLetter(),'p',{start:at.head+1})]),
    set('office','The post office',W.office(),[P_(),M_,B_],[desk,prop('bag',W.bag(),648,512,840,{end:at.bag+1.6}),prop('bagp',W.bag(),-52,-150,840,{ownerId:'p',start:at.bag+1.6})]),
    set('three','Three letters',W.three()),
    set('gust','A big wind',W.lane(),[P_(),put('b',820,694,.98,{z:515})],[bagOn(),
      ...[['fr','redLetter',-60],['fb','blueLetter',-150],['fy','yellowLetter',-240]].map(([id,k,dy],i)=>prop(id,W[k](),480+i*40,500,860,{start:at.wind+.2,path:[{at:at.wind+.4+i*.2,x:520+i*40,y:460},{at:at.whoosh+.8+i*.2,x:800+i*130,y:250-i*30},{at:at.gone+1.8+i*.2,x:1230,y:150+i*10}]})),
      prop('wind',W.gust(),200,420,870,{start:at.wind,end:at.gone+1.4,scale:1.3,path:[{at:at.wind+.1,x:200,y:420},{at:at.gone+1.4,x:1100,y:330}]})]),
    set('title','Title card',W.title('Three Letters')),
    set('calm','Deep breath',W.lane(),[P_(),put('m',720,696,1.06,{z:510})],[bagOn()]),
    set('find','Look and find',W.findIt(),[],[prop('ring',W.foundRing(),940,360,20,{start:at.found+.3})]),
    set('found','The first letter',W.park(),[P_()],[bagOn(),held('rl1',W.redLetter(),'p')]),
    set('red','The red door',W.redDoor(),[put('p',560,696,1.08,{z:520,path:[{at:at.red,x:220,y:696},{at:at.red+2.4,x:560,y:696}]})],[bagOn(),held('rl2',W.redLetter(),'p')]),
    set('redOpen','Tweet at home',W.redDoor({open:true}),[P_(500),put('t',880,660,1.02,{z:500})],[bagOn(),
      held('rl3',W.redLetter(),'p',{end:at.give1+2}),prop('rlT',W.redLetter(),-66,-200,850,{ownerId:'t',start:at.give1+2}),
      prop('love',W.hearts(),900,250,880,{start:at.gran})]),
    set('park','The big tree',W.park(),[P_(400),put('b',640,694,.98,{z:515})],[bagOn(),prop('treeletter',W.blueLetter(),880,250,300,{end:at.gotit}),held('bl1',W.blueLetter(),'b',{start:at.did})]),
    set('tree','Up in the tree',W.park(),[],[prop('treeletter',W.blueLetter(),880,280,300,{scale:1.3})]),
    set('boing','Boing!',W.park(),[put('p',480,696,1.08,{z:520}),put('b',800,694,.98,{z:515,path:[
        {at:at.boing+.8,x:800,y:694},{at:at.boing+1.3,x:830,y:600},{at:at.boing+1.8,x:840,y:694},{at:at.boing+2.4,x:860,y:550},{at:at.boing+2.9,x:870,y:694}]})],
      [bagOn(),prop('treeletter',W.blueLetter(),900,240,300,{end:at.boing+2.4}),held('bl2',W.blueLetter(),'b',{start:at.boing+2.4})]),
    set('blue','The blue door',W.blueDoor(),[P_(560)],[bagOn(),held('bl3',W.blueLetter(),'p')]),
    set('blueOpen','Bramble at home',W.blueDoor({open:true}),[P_(500),put('w',880,668,1.04,{z:500})],[bagOn(),
      held('bl4',W.blueLetter(),'p',{end:at.give2+2}),prop('blW',W.blueLetter(),-80,-200,850,{ownerId:'w',start:at.give2+2}),
      prop('love',W.hearts(),900,230,880,{start:at.tea+1})]),
    set('invite','The invitation',W.letterCard({seal:'square',lines:[['Dear Bramble,',52,310],['Please come to tea.',52,390],['Love, Mo',44,480]]})),
    set('hat','On the hat',W.lane(),[put('p',640,1085,2,{z:500})],[prop('capbig',W.yellowLetter(),640,285,860,{scale:2})]),
    set('star','A yellow star',W.letterCard({seal:'star',paper:'#fff9db',lines:[['To: ?',84,400]]})),
    set('pip','For Pip',W.letterCard({seal:'star',paper:'#fff9db',lines:[['Dear Pip,',54,320],['Happy first day!',54,400],['Come to tea. Love, Mo',42,490]]})),
    set('party','Tea at the post office',W.office(),[put('t',270,694,1,{z:505}),put('p',470,698,1.08,{z:520}),put('m',660,694,1.04,{z:506}),put('b',830,696,.96,{z:515}),put('w',1010,696,1.04,{z:507})],[
      prop('counter',W.counter(),640,724,530,{scale:1.1}),
      ...[360,500,640,780,920].map((x,i)=>prop('cake'+i,W.cupcake(),x,520,540+i,{scale:.8}))]),
    set('moon','That night',W.night(),[put('p',400,696,1.08,{z:520}),put('b',590,694,.98,{z:515})],[prop('box',W.postbox(),170,700,400),held('ml',W.moonLetter(),'b'),
      prop('snail',W.snail(),960,670,500,{path:[{at:at.moon,x:960,y:670},{at:at.blackEnd-2,x:860,y:670}]})],night),
    set('moonCard','For the Moon',W.letterCard({lines:[['To: THE MOON',76,290],['Up. Then up some more.',44,390],['From: Beep',44,480]]}),[],[prop('mlbig',W.moonLetter(),960,485,50,{scale:1.4})]),
    set('black','Cut to black',black(),[],[],night)
  ];
}
const hand=id=>({handTarget:grip(id,'right',[0,0])});
const looks={
  lane:{p:{gaze:'b'},b:{gaze:'p'}},
  office:{p:{gaze:'m'},m:{gaze:'p'},b:{gaze:'p'}},
  gust:{p:{gaze:'b'},b:{gaze:'p'}},
  calm:{p:{gaze:'m'},m:{gaze:'p',emotion:'warm'}},
  found:{p:{gaze:'camera',...hand('rl1')}},
  red:{p:{gaze:'camera',...hand('rl2')}},
  redOpen:{p:{gaze:'t',...hand('rl3')},t:{gaze:'p'}},
  park:{p:{gaze:'b'},b:{gaze:'p'}},
  boing:{p:{gaze:'b'},b:{gaze:'p'}},
  blue:{p:{gaze:'camera',...hand('bl3')}},
  blueOpen:{p:{gaze:'w',...hand('bl4')},w:{gaze:'p'}},
  hat:{p:{gaze:'camera',emotion:'neutral'}},
  party:{t:{gaze:'p'},p:{gaze:'m',emotion:'warm'},m:{gaze:'p'},b:{gaze:'p'},w:{gaze:'p',emotion:'warm'}},
  moon:{p:{gaze:'b',emotion:'warm'},b:{gaze:'p',...hand('ml')}}
};

const make=()=>show.build({
  number:1,name:'Three Letters',brief:'On her first day, Pip finds three letters the wind took and matches each shape to its door.',acts,scenes,looks,
  overlays:at=>[
    {type:'lower-third',start:at.open+.4,duration:2.6,title:'Puddle Lane',detail:'It has just stopped raining.'},
    {type:'lower-third',start:at.moon+.6,duration:3,title:'That night',detail:'One more letter'}
  ],
  sound(at,{q,bed}){
    bed('amb_outdoor_park',0,at.hello,.7);q('water_splash',at.open+1.5,{gain:.25});
    bed('music_warm_pad',0,at.wind,.8,'music',{fadeOut:.2});bed('amb_studio_room',at.hello,at.off,.6);
    q('commercial_pop',at.bag+1.6,{gain:.5});
    for(const [i,t] of [at.three+2,at.three+4.2,at.three+6.4].entries())q('commercial_pop',t-.3,{gain:.45+i*.05});
    bed('amb_outdoor_park',at.off,at.title,.6);q('riser_short',at.wind,{gain:.35});bed('wind_storm',at.wind,at.title,.6);q('paper_rustle',at.whoosh,{gain:.5});q('whoosh_fast',at.gone+1,{gain:.45});
    q('station_comedy_bumper',at.title+.2,{kind:'music',gain:.8});
    bed('amb_outdoor_park',at.title,at.red,.7);bed('music_warm_pad',at.calm,at.find,.75,'music');
    bed('music_mystery_pizzicato',at.find,at.found,.7,'music',{fadeOut:.2});q('water_splash',at.find,{gain:.35});q('gameshow_correct',at.found+.3,{gain:.4});
    bed('music_warm_pad',at.hold1,at.red,.8,'music');q('commercial_sparkle',at.chant,{gain:.35});
    bed('amb_outdoor_park',at.red,at.park,.6);bed('music_mystery_pizzicato',at.red,at.tweet,.7,'music',{fadeOut:.2});
    for(let i=0;i<4;i++)q('footstep_gravel',at.red+.2+i*.55,{gain:.35});
    q('door_knock',at.knock1+.3,{gain:.45});q('door_open_creak',at.tweet,{gain:.25});bed('music_warm_pad',at.tweet,at.park,.75,'music');
    q('paper_rustle',at.give1+1.6,{gain:.4});q('commercial_sparkle',at.gran,{gain:.35});q('gameshow_correct',at.onehome,{gain:.35});
    bed('amb_outdoor_park',at.park,at.blue,.7);bed('music_mystery_pizzicato',at.park,at.boing,.75,'music',{fadeOut:.2});
    q('commercial_pop',at.boing+.8,{gain:.5});q('commercial_pop',at.boing+1.9,{gain:.55});q('gameshow_correct',at.gotit+.1,{gain:.4});
    bed('music_warm_pad',at.gotit,at.blue,.8,'music');
    bed('amb_outdoor_park',at.blue,at.invite,.55);q('door_knock',at.knock2+.3,{gain:.5});q('door_open_creak',at.bramble-.2,{gain:.35});
    bed('music_mystery_pizzicato',at.blue,at.bramble,.6,'music',{fadeOut:.2});bed('music_warm_pad',at.bramble,at.yellow,.75,'music',{fadeOut:.4});
    bed('amb_outdoor_park',at.invite,at.party,.6);q('paper_tear',at.invite+.3,{gain:.3});q('commercial_sparkle',at.tea+1,{gain:.4});q('gameshow_correct',at.twohome,{gain:.35});
    bed('music_mystery_pizzicato',at.yellow,at.sad,.65,'music',{fadeOut:.2});bed('music_warm_pad',at.sad,at.hat,.7,'music',{fadeOut:.2});
    bed('music_mystery_pizzicato',at.hat,at.forme,.7,'music',{fadeOut:.1});q('commercial_pop',at.hatshot+.3,{gain:.5});
    q('music_fanfare_short',at.forme+.3,{kind:'music',gain:.55});bed('music_warm_pad',at.openIt,at.moon,.8,'music',{fadeOut:.5});q('paper_rustle',at.openIt+.2,{gain:.45});
    bed('amb_studio_room',at.party,at.moon,.7);q('cup_set_down',at.party+.4,{gain:.45});q('glass_clink',at.five,{gain:.35});q('crowd_cheer',at.thanks+1,{gain:.25});
    bed('amb_outdoor_park',at.moon,at.black,.45);bed('music_mystery_pizzicato',at.moon,at.high,.55,'music',{fadeOut:.2});
    bed('music_warm_pad',at.high,at.blackEnd,.75,'music',{fadeOut:.8});q('commercial_sparkle',at.lookup+1.5,{gain:.35});
  }
});
export default make;
