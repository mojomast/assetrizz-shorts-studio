// RING OF PLUTO, episode one: "Turn It". A retired ice hauler has six hours before the scrapyard.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,shake,night,dusk,grip} from '../kit.mjs';

const CU=cam(640,330,1.25,640,326,1.36),V={offscreen:true};
const two=cam(640,384,1.3),jc=cam(420,384,1.75),ac=cam(860,384,1.75),wide=cam(640,360,1,640,364,1.05);
const cp=cam(640,360,1.05,640,356,1.14),cpT=cam(640,350,1.32),ext=cam(640,360,1,640,356,1.08);
const pc=cam(420,384,1.7),cc=cam(880,384,1.7),ops=cam(640,372,1.15);
const cold=[
  ['orbit',null,3.6,'',cam(640,360,1.16,640,356,1),{label:'open'}],
  ['bay',null,2.8,'',cam(640,330,1.3,640,370,1.05),{label:'bayIn'}],
  ['bay','j',2.6,'Come on, big girl. One more try.',jc,{label:'try',perf:{j:'hold-low'}}],
  ['bay','a',2.4,'That machine is being scrapped at noon.',ac,{label:'scrap'}],
  ['bay','j',2,"Then she's got six hours.",jc],
  ['order',null,3.6,'',cam(640,360,1,640,350,1.12),{label:'order'}],
  ['bay','a',2.6,'She is not a she. It is a hauling frame.',ac],
  ['bay','j',2.4,"You named her. It's on the hatch.",two,{perf:{j:'point'}}],
  ['bay','a',2.2,'...I was young.',ac,{dir:{a:{gaze:'none',emotion:'shy'}}}],
  ['bay','j',2,'Try the switch with me.',jc],
  ['bay','a',2,'No.',ac,{perf:{a:'arms-folded'}}],
  ['wake',null,3.4,'',cam(640,340,1.05,640,250,1.6),{label:'wake'}],
  ['wake','j',2,'HA! Good morning!',cam(640,300,1.3),{offscreen:true}],
  ['wake','a',2.6,'Sixty years, and she wakes up for YOU?',cam(640,300,1.3,640,290,1.4),V],
  ['bayP','p',3,'Um. Sorry. Something big just came loose.',cam(380,384,1.7),{label:'loose'}],
  ['bayP','a',1.8,'How big?',ac],
  ['bayP','p',2.6,'You know the mess hall? Forty of those.',cam(380,384,1.7)],
  ['title',null,4.2,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['drift',null,3.6,'',ext,{label:'drift'}],
  ['ops','c',3,'Talk to me, Pim. Where is it going?',cc,{label:'ops'}],
  ['ops','p',3.2,'Here. Sort of exactly here. Fifty minutes.',pc],
  ['ops','c',2.2,'Where are my tugs?',cc],
  ['ops','p',3,'Far side. Three hours out. They say sorry.',pc],
  ['ops','c',3.4,'Two hundred people asleep on this ring. Wake them. Gently.',cc],
  ['ops','p',2.8,'How do you gently say "mountain"?',pc],
  ['bayC','j',2.6,'Chief! Marigold can haul it.',cam(400,384,1.6),{label:'pitch',perf:{j:'present'}}],
  ['bayC','c',3,'Marigold is nine tonnes of spare parts.',cc],
  ['bayC','j',2.6,'Nine tonnes of spare parts that WORKS.',cam(400,384,1.6),{perf:{j:'argue'}}],
  ['bayC','c',3,"You are a trainee. You've flown a simulator.",cc],
  ['bayC','j',2.2,"I've flown it very well.",cam(400,384,1.6)],
  ['bayC','a',2.4,'She crashed it on Tuesday.',cam(500,384,1.75),{dir:{a:{gaze:'c'}}}],
  ['bayC','j',2,'Creatively.',cam(350,384,1.75),{dir:{j:{gaze:'a'}}}],
  ['bayC','c',3.2,'Anselm. You flew that frame. Take her out.',cc,{label:'ask'}],
  ['bayC',null,2.6,'',cam(500,384,1.6,500,380,1.75),{label:'hands',dir:{a:{gaze:'none',emotion:'nervous'}}}],
  ['closeA','a',3.2,'My hands shake, Adaeze. They have for years.',CU,{label:'shake'}],
  ['closeA','a',3,'I will not hold two hundred people with these.',CU],
  ['bayC','j',2.8,'Then hold the radio. I\'ll be the hands.',cam(400,384,1.6),{label:'hold'}],
  ['bayC','c',2.6,'And if I say no?',cc],
  ['bayC','j',2.8,'Then we wait three hours for the tugs.',cam(350,384,1.7)],
  ['bayC',null,2.4,'',cam(640,384,1.3),{label:'weigh',dir:{c:{gaze:'j'},a:{gaze:'c'}}}],
  ['bayC','c',2.8,'...Bring her back in one piece. Both of you.',cc,{label:'yes'}],
  ['pimCut','p',3.2,"I've been here five weeks.",cam(640,360,1,640,360,1.06),{label:'pimCut'}],
  ['pimCut','p',3.4,'I was told Pluto was the quiet posting.',cam(640,362,1.14)]
];
const act2=[
  ['cockDark','j',2.8,'Okay. Which one is the big switch?',cp,{label:'cock'}],
  ['cockDark','a',2.6,'Left knee. Kick it.',cpT,V],
  ['cockpit',null,2.4,'',cam(640,356,1.14,640,360,1.02),{label:'lights'}],
  ['launch',null,4.4,'',cam(640,360,1,640,356,1.08),{label:'launch'}],
  ['fly','j',2.6,"WOOOO! She's FAST!",ext,{offscreen:true,label:'fly'}],
  ['fly','a',2.8,'She is not fast. You left the brake off.',cam(640,360,1.1),V],
  ['opsA','a',3,'Listen. She pulls left when she is cold.',cam(640,384,1.6),{label:'coach'}],
  ['opsA','p',2.4,'Twenty-nine minutes.',cam(400,384,1.7)],
  ['cockpit','j',2.8,'I see it. Oh. That is a LOT of ice.',cp,{label:'see'}],
  ['meet',null,3.6,'',cam(640,360,1.12,640,356,1),{label:'meet'}],
  ['cockBerg','j',3,"Arms out. I'm going to stop it.",cp,{label:'stop',dir:{j:{emotion:'confident'}}}],
  ['opsA','a',2,'No. Juno, do NOT stop it.',cam(640,384,1.75),{label:'no',perf:{a:'argue'}}],
  ['push',null,2.8,'',shake(640,360,1.08,7),{label:'push'}],
  ['cockRed','j',2.6,"It's not stopping! It's pushing ME!",cp,{label:'slip'}],
  ['push','p',2.4,'Left elbow is gone quiet.',cam(640,360,1.15),V],
  ['push',null,2.6,'',shake(640,360,1.12,10),{label:'snap'}],
  ['opsA','c',2.6,'Juno. Let go and get clear. Now.',cam(880,384,1.7),{label:'order2'}],
  ['cockRed','j',2.8,'If I let go, it hits the sleeping deck.',cp],
  ['cockRed','j',2,'I can hold it!',cpT,{dir:{j:{emotion:'angry'}}}],
  ['closeA','a',3,'That is what I said.',CU,{label:'said'}],
  ['log',null,4.8,'',cam(640,360,1,640,350,1.12),{label:'log'}],
  ['closeA','a',3.4,'I held on until I broke the ring we were building.',CU],
  ['closeA','a',3.2,'Nobody was hurt. I never flew again.',cam(640,330,1.3,640,326,1.4)],
  ['cockRed','j',2.4,'...So what should you have done?',cp,{label:'ask2',dir:{j:{emotion:'nervous'}}}],
  ['opsA','a',3,'Stop fighting it. Turn it.',cam(640,384,1.75),{label:'turn'}]
];
const act3=[
  ['gap',null,3.6,'',cam(640,360,1,700,380,1.25),{label:'gap'}],
  ['opsA','p',3.2,"There's a hole in the ring. Section twelve.",cam(400,384,1.7),{perf:{p:'point'}}],
  ['opsA','c',3,'Unbuilt. Nothing there but empty scaffold.',cam(880,384,1.7)],
  ['opsA','a',3.4,'Then it goes through the gap. Like a door.',cam(640,384,1.7),{label:'door'}],
  ['cockRed','j',2.8,'How do I turn a mountain with one elbow?',cp],
  ['opsA','a',2.8,'Tether. Far corner. Then swing wide.',cam(640,384,1.75)],
  ['opsA','a',2.8,'And Juno... let her do the last part.',cam(640,384,1.65,640,382,1.78),{label:'trust'}],
  ['closeJ','j',2.8,'Okay, Marigold. Together.',CU,{label:'together'}],
  ['swing',null,3.6,'',cam(640,360,1.1,640,356,1),{label:'swing'}],
  ['swing','p',2.4,'Two degrees. Four.',cam(640,360,1.05),V],
  ['swing','c',2.2,'Is that enough?',cam(640,360,1.1),V],
  ['swing','p',2,'Need nine.',cam(640,360,1.14),V],
  ['cockRed','j',2.4,"Come on. Come on, come on...",cpT,{label:'pull'}],
  ['swing2',null,3,'',shake(640,360,1.06,6),{label:'heave'}],
  ['swing2','p',2,'Seven. Eight...',cam(640,360,1.1),V],
  ['cockpit','a',2.4,'Now, child. Let go.',cpT,{offscreen:true,label:'letgo'}],
  ['closeJ','j',2,'Letting go.',CU,{label:'release'}],
  ['pass',null,6,'',cam(640,360,1,640,356,1.1),{label:'pass'}],
  ['opsA','p',2.8,"It's through. It's THROUGH!",cam(400,384,1.6),{label:'through',perf:{p:'celebrate'},dir:{p:{emotion:'excited'}}}],
  ['opsA','c',2.6,'Nobody even woke up.',cam(880,384,1.7),{dir:{c:{emotion:'warm'}}}],
  ['closeA','a',3,'...Good girl.',CU,{label:'good'}],
  ['cockpit','j',2.6,'Me or her?',cp],
  ['cockpit','a',2.4,'Do not push it.',cp,V],
  ['home','c',3,'Scrap order. I seem to have dropped it.',cam(880,384,1.6),{label:'home'}],
  ['home','j',2.6,'You tore it in half.',cam(420,384,1.75)],
  ['home','c',2.4,'I dropped it very hard.',cam(880,384,1.75)],
  ['home','a',3,'Lessons start at six. Bring your own gloves.',cam(640,384,1.6),{label:'lessons'}]
];
const tag=[
  ['night',null,4,'',cam(640,360,1.02,640,330,1.2),{label:'nightBay'}],
  ['nightP','p',2.8,'Juno? Is Marigold meant to be knocking?',cam(420,384,1.6),{label:'knock'}],
  ['nightP','j',2.4,"That's not her. She's off.",cam(860,384,1.75)],
  ['lamp',null,3,'',cam(640,340,1.1,640,250,1.6),{label:'eye'}],
  ['signal',null,4.6,'',cam(640,360,1,640,350,1.14),{label:'signal'}],
  ['closeA2','a',3.4,'...There were two of them.',CU,{label:'two'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,56],[act1,72],[act2,78],[act3,72],[tag,22]];

function scenes(at){
  const insert=(id,name,backdrop,props=[])=>({id,name,...night,backdrop,placements:[],props});
  const room=(id,name,backdrop,placements,props=[])=>({id,name,...dusk,backdrop,placements,props});
  const close=(id,who,backdrop)=>room(id,'Close',backdrop,[put(who,640,1130,2.4,{z:500})]);
  const J=(x=420,o={})=>put('j',x,700,1.04,{z:501,...o}),A=(x=860,o={})=>put('a',x,698,1.04,{z:500,...o});
  const pit=(id,o)=>({...room(id,'Cockpit',W.cockpit(o),[put('j',640,1000,1.9,{z:500})],[prop('console',W.console_(o),640,704,800)]),weightless:true});
  const robot=(x,y,s,o={},extra={})=>prop('frame',W.marigold(o),x,y,300,{scale:s,...extra});
  const ice=(x,y,s,extra={})=>prop('berg',W.berg(),x,y,250,{scale:s,...extra});
  const move=(t0,x0,y0,t1,x1,y1)=>({path:[{at:t0,x:x0,y:y0},{at:t1,x:x1,y:y1}]});
  return [
    insert('orbit','The ring',W.orbit()),
    room('bay','Bay nine',W.bay(),[J(),A()]),
    insert('order','Work order',W.card([['STATION WORK ORDER 4471',34,'#1d5c66'],['HAULING FRAME 2  ("MARIGOLD")',38],['Status:  RETIRED',34],['Action:  CUT FOR PLATING',42,'#c2382c'],['12:00 today.  Signed: A. ODUYA',30]])),
    insert('wake','She wakes',W.bay({eye:true})),
    room('bayP','Bad news',W.bay({eye:true}),[put('p',240,702,1.02,{z:502,path:[{at:at.loose,x:40,y:702},{at:at.loose+1.6,x:240,y:702}]}),J(480),A()]),
    insert('title','Title card',W.title('Episode one: Turn it')),
    insert('drift','Loose ice',W.orbit(),[ice(120,330,.4,move(at.drift,110,250,at.ops,330,340))]),
    room('ops','Ring control',W.ops({alarm:true}),[put('p',400,702,1.02,{z:500}),put('c',880,700,1.05,{z:501})]),
    room('bayC','Ask the Chief',W.bay({eye:true}),[J(330),A(500),put('c',900,700,1.05,{z:502,path:[{at:at.pitch,x:1160,y:700},{at:at.pitch+2,x:900,y:700}]})]),
    close('closeA','a',W.ops({alarm:true})),
    room('pimCut','Pim, to camera',W.locker(),[put('p',640,850,1.5,{z:500})]),
    pit('cockDark',{lit:false}),
    pit('cockpit',{lit:true}),
    insert('launch','Launch',W.orbit(),[
      robot(250,704,.55,{},move(at.launch,250,704,at.launch+4,700,420)),
      prop('jet',W.flame(),250,704,299,{scale:.55,...move(at.launch,250,704,at.launch+4,700,460)})]),
    insert('fly','Full burn',W.streaks(),[robot(560,620,.85,{pose:'reach'},move(at.fly,340,640,at.fly+6,760,600)),prop('jet',W.flame(),560,690,299,{scale:.9,...move(at.fly,340,704,at.fly+6,760,668)})]),
    room('opsA','Ring control',W.ops({alarm:true}),[put('p',400,702,1.02,{z:500}),put('a',640,698,1.04,{z:502}),put('c',880,700,1.05,{z:501})]),
    insert('meet','First look',W.orbit({ring:false}),[robot(220,640,.45,{pose:'reach'},move(at.meet,180,660,at.meet+4,400,580)),ice(900,600,1.35,move(at.meet,1050,590,at.meet+4,860,590))]),
    pit('cockBerg',{danger:true}),
    insert('push','Head on',W.orbit({ring:false}),[ice(800,590,1.3,move(at.push,820,590,at.push+9,660,590)),robot(400,660,.7,{pose:'reach'},move(at.push,430,660,at.push+9,270,660))]),
    pit('cockRed',{danger:true}),
    insert('log','Flight log',W.card([['FRAME 2  FLIGHT LOG',34,'#1d5c66'],['Pilot: A. BRACK, age 26',36],['Load too heavy. Ordered to release.',34],['REFUSED.',52,'#c2382c'],['Section 3 destroyed.',34],['Pilot grounded at own request.',34]])),
    insert('gap','Section twelve',W.orbit(),[ice(250,330,.3)]),
    close('closeJ','j',W.burst()),
    insert('swing','The swing',W.orbit({ring:false}),[ice(880,500,.85,move(at.swing,900,440,at.pull,870,540)),robot(340,640,.6,{pose:'reach'},move(at.swing,400,520,at.pull,320,660)),
      prop('rope',W.tether(420,40),506,235,320,move(at.swing,506,235,at.pull,435,362))]),
    insert('swing2','Heave',W.orbit({ring:false}),[ice(880,580,.85,move(at.heave,870,540,at.letgo,760,660)),robot(330,660,.6,{pose:'reach'}),prop('rope',W.tether(380,90),436,370,320)]),
    insert('pass','Through the door',W.orbit(),[ice(500,330,.32,{path:[{at:at.pass,x:360,y:300},{at:at.pass+3,x:920,y:480},{at:at.pass+6,x:1180,y:640}]}),robot(240,620,.26,{pose:'reach'})]),
    room('home','Bay nine, later',W.bay({eye:true}),[J(420),A(640),put('c',880,700,1.05,{z:502})],[prop('half1',W.cardHalf(),84,-188,830,{ownerId:'c'})]),
    insert('night','Lights out',W.bay()),
    room('nightP','A knock',W.bay(),[put('p',420,702,1.02,{z:500}),J(860)]),
    insert('lamp','The lamp',W.bay({eye:true})),
    insert('signal','Signal',W.card([['INCOMING.  SOURCE: 40,000 km OUT',32,'#1d5c66'],['FRAME 1',84,'#c2382c'],['Last contact: 61 years ago',36],['Message:  "STILL HOLDING."',46]])),
    close('closeA2','a',W.bay({eye:true,frame:false,label:false})),
    insert('black','Cut to black',black())
  ];
}
const looks={
  bay:{j:{gaze:'a'},a:{gaze:'j'}},
  bayP:{p:{gaze:'a',emotion:'nervous'},j:{gaze:'p',emotion:'impatient'},a:{gaze:'p',emotion:'suspicious'}},
  ops:{c:{gaze:'p',emotion:'neutral'},p:{gaze:'c',emotion:'nervous'}},
  bayC:{j:{gaze:'c',emotion:'confident'},a:{gaze:'j'},c:{gaze:'j',emotion:'suspicious'}},
  closeA:{a:{gaze:'camera',emotion:'nervous'}},pimCut:{p:{gaze:'camera',emotion:'exhausted'}},
  cockDark:{j:{gaze:'none',emotion:'confident'}},cockpit:{j:{gaze:'camera',emotion:'excited'}},
  cockBerg:{j:{gaze:'camera',emotion:'confident'}},cockRed:{j:{gaze:'camera',emotion:'nervous'}},
  opsA:{p:{gaze:'a',emotion:'nervous'},a:{gaze:'camera',emotion:'confident'},c:{gaze:'a',emotion:'nervous'}},
  closeJ:{j:{gaze:'camera',emotion:'confident'}},
  home:{c:{gaze:'j',emotion:'deadpan',handTarget:grip('half1','right',[0,0])},j:{gaze:'c',emotion:'warm'},a:{gaze:'j',emotion:'warm'}},
  nightP:{p:{gaze:'j',emotion:'nervous'},j:{gaze:'p',emotion:'suspicious'}},
  closeA2:{a:{gaze:'camera',emotion:'shy'}}
};

const make=()=>show.build({
  number:1,name:'Turn It',brief:'A trainee wakes a retired ice-hauling frame to save the ring.',acts,scenes,looks,
  overlays:at=>[
    {type:'lower-third',start:at.open+.4,duration:2.9,title:'The Ring, Pluto orbit',detail:'Population 200. Still under construction.'},
    {type:'lower-third',start:at.pimCut+.3,duration:3,title:'Sensor watch',detail:'Week five of the quiet posting'}
  ],
  sound(at,{q,bed}){
    const hum=(a,b,g=.7)=>bed('sub_hull_hum',a,b,g);
    hum(0,at.title);bed('music_warm_pad',0,at.scrap,.8,'music',{fadeOut:.4});
    q('keyboard_typing',at.try,{gain:.35});q('paper_rustle',at.order,{gain:.4});bed('music_mystery_pizzicato',at.order,at.wake,.7,'music',{fadeOut:.2});
    q('light_switch',at.wake,{gain:.6});q('riser_short',at.wake,{gain:.35});bed('music_romantic_swell',at.wake+.6,at.loose,.6,'music',{fadeOut:.3});
    q('sonar_ping',at.loose,{gain:.4});bed('music_suspense_pulse',at.loose,at.title,.7,'music',{fadeOut:.2});
    q('music_fanfare_short',at.title+.2,{kind:'music',gain:.65});hum(at.title,at.cock,.65);
    bed('music_suspense_pulse',at.drift,at.pitch,.6,'music',{fadeOut:.2});q('klaxon_alarm',at.ops,{gain:.3,duration:2.4});
    bed('music_mystery_pizzicato',at.pitch,at.hands,.7,'music',{fadeOut:.2});bed('music_warm_pad',at.hands,at.pimCut,.75,'music',{fadeOut:.3});
    bed('music_mystery_pizzicato',at.pimCut,at.cock,.5,'music',{fadeOut:.2});
    hum(at.cock,at.gap,.8);q('impact_metal_clang',at.lights-.6,{gain:.35});q('riser_long',at.lights,{gain:.35});
    q('truck_rev',at.launch,{gain:.35});q('whoosh_slow',at.launch+1.6,{gain:.5});bed('music_rock_1994_theme',at.launch+.5,at.see,.65,'music',{fadeOut:.3});
    q('radio_squelch',at.coach,{gain:.35});bed('music_suspense_pulse',at.see,at.push,.65,'music',{fadeOut:.2});q('music_suspense_stab',at.meet+1,{kind:'music',gain:.35});
    q('hull_groan',at.push,{gain:.45});bed('klaxon_alarm',at.slip,at.order2,.22,'sfx');bed('music_suspense_pulse',at.push,at.said,.75,'music',{fadeOut:.1});
    q('impact_metal_clang',at.snap+.8,{gain:.45});q('radio_squelch',at.order2,{gain:.35});
    bed('music_warm_pad',at.said+1.4,at.gap,.8,'music',{fadeOut:.3});q('paper_rustle',at.log,{gain:.3});
    hum(at.gap,at.nightBay,.7);bed('music_mystery_pizzicato',at.gap,at.together,.65,'music',{fadeOut:.2});
    q('riser_long',at.together,{gain:.4});bed('music_suspense_pulse',at.swing,at.letgo,.75,'music',{fadeOut:.1});
    q('sonar_ping',at.swing+4,{gain:.3});q('hull_groan',at.heave,{gain:.4});
    q('whoosh_slow',at.pass+1,{gain:.5});bed('music_romantic_swell',at.pass,at.home,.75,'music',{fadeOut:.5});q('crowd_cheer',at.through,{gain:.3,duration:2});
    bed('music_warm_pad',at.home,at.nightBay,.75,'music',{fadeOut:.4});q('paper_tear',at.home,{gain:.4});
    hum(at.nightBay,at.black+1.9,.75);for(let i=0;i<3;i++)q('door_knock',at.nightBay+1.2+i*3.4,{gain:.35});
    bed('music_suspense_pulse',at.knock,at.two,.5,'music',{fadeOut:.2});q('sonar_ping',at.signal,{gain:.45});q('music_suspense_stab',at.two+2,{kind:'music',gain:.35});
  }
});
export default make;
