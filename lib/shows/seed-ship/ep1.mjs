// THE LONG FURROW, episode one: "Wake With Them". A vault bay warms forty days short of landfall,
// and nine thousand seeds that cannot be refrozen need somewhere to grow.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {cam,shake,prop,put,day,dusk,night,grip} from '../kit.mjs';

const CU=cam(640,330,1.25,640,326,1.36),full=cam(640,360,1,640,360,1.07);
const one=x=>cam(x,384,1.7),push=x=>cam(x,384,1.6,x,380,1.76),two=x=>cam(x,384,1.45);
const cold=[
  ['ext',null,4,'',cam(640,360,1.14,620,352,1),{label:'ext'}],
  ['open','h',4.2,'Bay four. Nine thousand packets. All asleep.',two(520),{label:'hello'}],
  ['open','h',3.4,'Thirty years, and not one has stirred.',one(430)],
  ['open','t',2.6,'Keeper? What does an apple taste like?',one(690),{label:'apple'}],
  ['open','h',3.6,'Nobody aboard knows. Ask me after landfall.',one(430)],
  ['open','t',3.2,'Right. Only... I have a question first.',one(690)],
  ['open','t',2.8,'Is it supposed to do that?',push(690),{label:'show',perf:{t:'present'}}],
  ['cupShot',null,3.6,'',cam(640,360,1,640,340,1.25),{label:'cup'}],
  ['closeH','h',3,'Where did you get that?',CU],
  ['closeT','t',3.6,'It rolled out of a packet. In bay four.',CU],
  ['closeH','h',3.8,"Seeds don't sprout in a freezer, Teo.",CU,{label:'freezer'}],
  ['gaugeA',null,3.6,'',cam(640,360,1,640,350,1.12),{label:'gaugeA'}],
  ['closeH','h',2.8,'Then the vault is waking up.',CU,{label:'waking'}],
  ['title',null,4.2,'',cam(640,360,1,640,352,1.06),{label:'title'}]
];
const act1=[
  ['bay','j',3.6,"Coolant line's cracked. I can patch the line.",two(840),{label:'juno'}],
  ['bay','h',1.8,'And the pump?',one(330)],
  ['bay','j',3,'The pump is a very expensive paperweight.',one(800)],
  ['bay','t',2.6,'Can we freeze them again?',one(480)],
  ['bay','b',4.2,'No. A woken seed refrozen is a dead seed.',one(985),{label:'tallyNo'}],
  ['bay','b',4,'Time to plant them: nine days.',one(985),{label:'nine'}],
  ['bay','t',2.6,'And landfall is in forty.',one(480)],
  ['bay',null,2,'',cam(640,378,1.1),{label:'math'}],
  ['bridge','c',3.6,'There is a way to chill them. Say it, Juno.',two(520),{label:'bridge'}],
  ['bridge','j',4,'Run the spare chiller off the braking reserve.',one(880)],
  ['bridge','c',4.2,'The reserve is how we stop. I like stopping.',one(330),{label:'stop'}],
  ['bridge','h',3.6,"That's a ninth of everything we brought.",one(620)],
  ['bridge','c',4.6,"I can't spend a planet's worth of brakes on it. I'm sorry.",push(330),{label:'sorry'}],
  ['bridge','t',2.8,'Then we plant them. Now.',one(1040),{label:'plant',perf:{t:'argue'}}],
  ['bridge','h',2.2,'Charter, rule one.',one(620)],
  ['charter',null,4.2,'',cam(640,360,1,640,352,1.1),{label:'charter'}],
  ['bridge','c',4.2,'Water, air, light. All counted. No gardens.',one(330)],
  ['bridge','h',4,'Then protocol is clear. We seal bay four.',one(620),{label:'seal'}],
  ['bridge','h',3,'And we let them go.',push(620)],
  ['closeT',null,2.6,'',CU,{label:'hurt'}],
  ['tallyCut','b',4,'I have counted these seeds 74,000 times.',cam(640,360,1,640,360,1.06),{label:'tallyCut'}],
  ['tallyCut','b',3.6,'I would prefer not to count down.',cam(640,362,1.14)],
  ['tallyCut',null,2.2,'',cam(640,362,1.18)]
];
const act2=[
  ['cabin','o',3.4,'Sit. You both look like a long winter.',full,{label:'cabin'}],
  ['cabin','h',3.2,"Ofelia, we're losing bay four.",one(830)],
  ['cabin','o',2,'Losing it where?',one(420)],
  ['cabin','t',3.8,"Nowhere. They're awake and they can't grow.",one(640)],
  ['cabin','o',3,"Can't? Who told them that?",one(420),{label:'who'}],
  ['potShot',null,3.6,'',cam(640,360,1,640,340,1.22),{label:'pot'}],
  ['cabin','h',3.2,'Ofelia. Is that MINT?',one(830),{label:'mint',perf:{h:'surprised'}}],
  ['cabin','o',3,'Fifty-one years old next spring.',one(420)],
  ['cabin','h',2.6,"You've broken rule one.",one(830)],
  ['cabin','o',3,'Every single morning, dear.',one(420)],
  ['cabin','o',4.4,'Tell me, Keeper. Have you ever read the lid?',push(420),{label:'askLid'}],
  ['cabin','h',2.2,'What lid?',one(830)],
  ['lidOpen','t',4,"There's writing inside. Under the frost.",two(500),{label:'lidOpen'}],
  ['lid',null,6,'',cam(640,360,1,640,348,1.14),{label:'lid'}],
  ['lidOpen','h',4.2,'The first keeper wrote that. By hand.',one(390),{label:'hand'}],
  ['lidOpen','t',3.2,'So we wake with them. How?',one(620)],
  ['lidOpen','h',4.4,'Nine thousand seeds. One tray holds eight.',one(390)],
  ['lidOpen','b',4,'One thousand, one hundred and twenty-five trays.',one(940),{label:'trays'}],
  ['lidOpen','t',3.6,'How many cabins are on this ship?',one(620)],
  ['lidOpen','b',3.2,'One thousand, one hundred and forty.',one(940),{label:'cabins'}],
  ['lidOpen',null,2.6,'',cam(500,380,1.45,500,376,1.6),{label:'idea'}],
  ['lidOpen','h',3,'Get me the Captain.',one(390)]
];
const act3=[
  ['ask','h',4,"I'm not asking for your brakes, Captain.",two(520),{label:'ask'}],
  ['ask','h',3.6,"I'm asking for everyone's reading lamp.",one(620)],
  ['ask','c',3.2,'People love those lamps.',one(330)],
  ['ask','j',4.2,'Lamps off, grow lights on. Same watts. I checked.',one(880),{label:'watts'}],
  ['ask','c',2.6,'And the water?',one(330)],
  ['ask','o',4,'Goes in the leaf, comes out in the air. You catch it.',one(1040)],
  ['ask',null,3,'',cam(420,382,1.5,380,380,1.7),{label:'think'}],
  ['ask','c',3.4,'...Put the first tray in my cabin.',push(330),{label:'yes'}],
  ['give','h',3.4,'One tray. Eight seeds. They are yours to wake.',two(440),{label:'give'}],
  ['give','t',3,"Water at first bell. Don't drown them.",one(720),{dir:{t:{gaze:'c'}}}],
  ['give','o',2.8,'And talk to them. Kindly.',one(940)],
  ['give','c',3.2,'What on earth do I say to a bean?',one(330)],
  ['give','o',2.6,'Start with your name.',one(940)],
  ['racks',null,5,'',cam(640,360,1.12,640,360,1),{label:'racks'}],
  ['bare',null,3.4,'',cam(640,360,1,640,366,1.12),{label:'bare'}],
  ['wait','t',3.4,'Day six. Nothing. Not one.',two(520),{label:'wait'}],
  ['wait','h',4,'I kept them perfect for thirty years.',one(400)],
  ['wait','h',3.8,"And the first thing I did was guess.",push(400),{label:'guess'}],
  ['wait','o',4,"Dirt is quiet, dear. Quiet isn't empty.",one(900)],
  ['wait',null,2.4,'',cam(520,382,1.5),{label:'hush'}],
  ['wait','b',3,'Keeper. Cabin twelve reports green.',one(1060),{label:'green'}],
  ['wait','b',3.4,'Cabin ninety. Cabin 300. The Captain.',one(1060)],
  ['sprouts',null,4.4,'',cam(640,360,1,640,340,1.2),{label:'sprouts'}],
  ['joy','c',3.4,'Mine is taller than yours, Juno.',one(910),{label:'joy',perf:{c:'celebrate'}}],
  ['joy','j',2.8,'Mine has a better personality.',one(690)],
  ['joy','h',3.6,'Keys to the vault, apprentice. Both of them.',one(470),{label:'keys',perf:{h:'present'}}],
  ['joy','t',2.6,'...You mean it?',push(280)],
  ['joy','h',3.2,'You woke it up. You look after it.',one(470)],
  ['burn','c',4,'All decks, braking burn. Hold your gardens!',shake(640,372,1.12,9),{label:'burn',perf:{c:'argue'}}]
];
const tag=[
  ['orbit',null,4.6,'',cam(640,360,1.12,660,366,1),{label:'orbit'}],
  ['deck','t',2.8,"That's where they're going?",two(520),{label:'deck'}],
  ['deck','h',2.6,"That's where we're going.",one(440)],
  ['deck','b',3,'Keeper. One seedling is not in the catalogue.',one(880),{label:'odd'}],
  ['stranger',null,4.6,'',cam(640,360,1,640,320,1.28),{label:'stranger'}],
  ['closeO','o',2.8,"No. It wouldn't be.",CU,{label:'smile'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,55],[act1,77],[act2,75],[act3,71],[tag,22]];

function scenes(at){
  const scene=(id,name,backdrop,placements=[],props=[],o=dusk)=>({id,name,...o,backdrop,placements,props});
  const P=(a,x,o={})=>put(a,x,698,1.04,{z:500,...o});
  const teoCup=prop('cup',W.cup(),82,-210,830,{ownerId:'t',scale:1.1});
  const junoTool=prop('wrench',W.wrench(),88,-190,830,{ownerId:'j'});
  const pad=prop('pad',W.tablet(),-80,-200,830,{ownerId:'b'});
  const potAt=prop('pot',W.teapot(),262,428,400,{scale:1});
  const trayFor=(a,grown=false,o={})=>prop('tray-'+a,W.trayProp(grown),0,-215,830,{ownerId:a,...o});
  return [
    scene('ext','The Long Furrow',W.exterior(),[],[],night),
    scene('open','Bay four',W.vault(),[P('h',430),P('t',690)],[prop('cup',W.cup(),82,-210,830,{ownerId:'t',scale:1.1,start:at.show})],night),
    scene('cupShot','The cup',W.card([],{paper:'#1c3c58',back:'#24506e'}),[],[prop('cupBig',W.cup(),640,440,40,{scale:3.6})]),
    ...[['h','closeH'],['t','closeT']].map(([a,id])=>scene(id,'Close',W.vault(),[put(a,640,1130,2.4,{z:500})],[],night)),
    scene('gaugeA','Thermometer',W.gauge('-2°','should read -18°. rising',true)),
    scene('title','Title card',W.title('Episode one: Wake with them'),[],[],night),
    scene('bay','The damage',W.vault({warm:true}),[P('h',300),P('t',480),P('j',800),P('b',985)],[teoCup,junoTool,pad]),
    scene('bridge','The bridge',W.bridge(),[P('c',330),P('h',620),P('j',880),P('t',1050)],[teoCup,junoTool]),
    scene('charter','Rule one',W.card([['THE CHARTER OF THE LONG FURROW',30,'#7a5a20'],['RULE ONE',44],['Nothing grows',68,'#a3241d'],['until landfall.',68,'#a3241d']])),
    scene('tallyCut','Tally, to camera',W.vault(),[put('b',640,850,1.5,{z:500})],[],night),
    scene('cabin','Ofelia’s cabin',W.cabin(),[P('o',420),P('t',640),P('h',830)],[potAt,teoCup]),
    scene('potShot','The teapot',W.card([],{paper:'#8d5446',back:'#6a3a34'}),[],[prop('potBig',W.teapot(),630,430,40,{scale:3})]),
    scene('lidOpen','Under the frost',W.vault({warm:true}),[P('h',390),P('t',620),P('b',940)],[teoCup,pad]),
    scene('lid','Inside the lid',W.card([['KEEP THEM SLEEPING.',52],['IF THEY WAKE,',62,'#2f6a3a'],['WAKE WITH THEM.',62,'#2f6a3a'],['- I. Marr, first keeper',30,'#6a7a80']],{paper:'#dfeef0',back:'#24506e'})),
    scene('ask','Asking',W.bridge(),[P('c',330),P('h',620),P('j',880),P('o',1050)],[junoTool]),
    scene('give','Handing out',W.hall({grow:true}),[P('c',330),P('h',540),P('t',730),P('o',940)],[trayFor('h',false)]),
    scene('racks','Nine thousand seeds',W.hall({grow:true}),[],[]),
    scene('bare','Day six',W.soil({stage:0})),
    scene('wait','Waiting',W.hall({grow:true}),[P('h',400),P('t',640),P('o',900),P('b',1070)],[pad]),
    scene('sprouts','Green',W.soil({stage:1})),
    scene('joy','Gardens',W.hall({grow:true,grown:true}),[P('t',280),P('h',470),P('j',690),P('c',910)],[trayFor('j',true),trayFor('c',true),prop('keys',W.keys(),86,-195,830,{ownerId:'h',start:at.keys})]),
    scene('burn','Braking burn',W.hall({grow:true,grown:true}),[P('t',300),P('c',510),P('h',760),P('o',980)],[trayFor('t',true),trayFor('h',true),trayFor('o',true)]),
    scene('orbit','Arrival',W.exterior({near:true}),[],[],night),
    scene('deck','The window',W.bridge(),[P('h',440),P('t',640),P('b',880),P('o',1060)],[pad,prop('tray-t',W.trayProp(true),0,-215,830,{ownerId:'t'})]),
    scene('stranger','Unlisted',W.stranger(),[],[],night),
    scene('closeO','Ofelia',W.bridge(),[put('o',640,1130,2.4,{z:500})]),
    scene('black','Black',W.black(),[],[],night)
  ];
}
const cupHand={handTarget:grip('cup','right',[0,58])},tool={handTarget:grip('wrench','right',[0,50])},padHand={handTarget:grip('pad','left',[0,36])};
const tray=a=>({handTarget:grip('tray-'+a,'right',[42,30])});
const looks={
  open:{h:{gaze:'t',emotion:'warm'},t:{gaze:'h',emotion:'shy',...cupHand}},
  closeH:{h:{gaze:'camera',emotion:'nervous'}},closeT:{t:{gaze:'camera',emotion:'shy'}},
  bay:{h:{gaze:'j',emotion:'nervous'},t:{gaze:'h',...cupHand},j:{gaze:'h',emotion:'deadpan',...tool},b:{gaze:'h',...padHand}},
  bridge:{c:{gaze:'h',emotion:'neutral'},h:{gaze:'c',emotion:'nervous'},j:{gaze:'c',...tool},t:{gaze:'h',emotion:'nervous',...cupHand}},
  tallyCut:{b:{gaze:'camera'}},
  cabin:{o:{gaze:'h',emotion:'warm'},h:{gaze:'o',emotion:'exhausted'},t:{gaze:'o',...cupHand}},
  lidOpen:{h:{gaze:'t',emotion:'warm'},t:{gaze:'h',emotion:'excited',...cupHand},b:{gaze:'t',...padHand}},
  ask:{c:{gaze:'h',emotion:'suspicious'},h:{gaze:'c',emotion:'confident'},j:{gaze:'c',...tool},o:{gaze:'c',emotion:'warm'}},
  give:{h:{gaze:'c',emotion:'warm',...tray('h')},c:{gaze:'o',emotion:'nervous'},t:{gaze:'c',emotion:'confident'},o:{gaze:'c',emotion:'warm'}},
  wait:{h:{gaze:'o',emotion:'exhausted'},t:{gaze:'h',emotion:'nervous'},o:{gaze:'h',emotion:'warm'},b:{gaze:'h',...padHand}},
  joy:{t:{gaze:'h',emotion:'shy'},h:{gaze:'t',emotion:'warm',handTarget:grip('keys','right',[0,14])},j:{gaze:'c',emotion:'confident',...tray('j')},c:{gaze:'j',emotion:'triumphant',...tray('c')}},
  burn:{t:{gaze:'c',emotion:'excited',...tray('t')},c:{gaze:'camera',emotion:'excited'},h:{gaze:'c',emotion:'nervous',...tray('h')},o:{gaze:'c',emotion:'triumphant',...tray('o')}},
  deck:{h:{gaze:'t',emotion:'warm'},t:{gaze:'h',emotion:'excited',...tray('t')},b:{gaze:'h',...padHand},o:{gaze:'b',emotion:'warm'}},
  closeO:{o:{gaze:'camera',emotion:'warm'}}
};

const make=()=>show.build({
  number:1,name:'Wake With Them',brief:'A warming seed vault forces a ship to plant before landfall.',acts,scenes,looks,
  overlays:at=>[
    {type:'lower-third',start:at.ext+.6,duration:3,title:'Seed ship Long Furrow',detail:'Year 212. Forty days from landfall.'},
    {type:'lower-third',start:at.tallyCut+.3,duration:3,title:'Vault counting unit',detail:'Seeds lost so far: none'},
    {type:'lower-third',start:at.racks+.6,duration:3.2,title:'That night',detail:'1,125 trays. 1,125 cabins.'}
  ],
  sound(at,{q,bed}){
    bed('sub_hull_hum',0,at.title,.7);bed('sub_hull_hum',at.title,at.black+2,.55);
    bed('music_warm_pad',0,at.show,.85,'music',{fadeOut:.5});
    bed('music_mystery_pizzicato',at.apple,at.show,.5,'music',{fadeOut:.2});
    q('commercial_sparkle',at.cup+.4,{gain:.35});bed('music_suspense_pulse',at.cup,at.title,.6,'music',{fadeOut:.2});
    q('sonar_ping',at.gaugeA,{gain:.3});q('music_suspense_stab',at.waking+1.2,{kind:'music',gain:.35});
    q('music_romantic_swell',at.title,{kind:'music',gain:.7});
    bed('music_suspense_pulse',at.juno,at.tallyNo,.55,'music',{fadeOut:.2});q('hull_groan',at.juno+.2,{gain:.3});
    bed('music_warm_pad',at.tallyNo,at.bridge,.6,'music');q('impact_metal_clang',at.math,{gain:.2});
    bed('music_suspense_pulse',at.bridge,at.plant,.5,'music',{fadeOut:.15});bed('music_mystery_pizzicato',at.plant,at.seal,.6,'music',{fadeOut:.2});
    q('paper_rustle',at.charter,{gain:.4});bed('music_warm_pad',at.seal,at.cabin,.7,'music',{fadeOut:.3});
    q('door_open_creak',at.cabin,{gain:.35});q('kettle_whistle',at.cabin,{gain:.15,duration:2});
    bed('music_mystery_pizzicato',at.cabin+1,at.askLid,.7,'music',{fadeOut:.3});q('commercial_sparkle',at.pot+.3,{gain:.35});
    bed('music_warm_pad',at.askLid,at.lid,.6,'music',{fadeOut:.2});q('carton_thump',at.lidOpen,{gain:.45});
    q('music_romantic_swell',at.lid+.4,{kind:'music',gain:.6});bed('music_warm_pad',at.lid,at.trays,.7,'music',{fadeOut:.3});
    bed('music_mystery_pizzicato',at.trays,at.idea,.7,'music',{fadeOut:.2});q('riser_short',at.idea,{gain:.35});
    bed('music_warm_pad',at.idea+1,at.think,.65,'music',{fadeOut:.3});bed('music_suspense_pulse',at.think,at.yes,.4,'music',{fadeOut:.2});
    bed('music_news_bed',at.yes+1,at.bare,.55,'music',{fadeOut:.2});q('light_switch',at.racks+.2,{gain:.6});q('pouring_water',at.racks+1.5,{gain:.3});
    bed('music_suspense_pulse',at.wait,at.hush,.35,'music',{fadeOut:.2});q('sonar_ping',at.green-.4,{gain:.3});
    bed('music_warm_pad',at.green,at.burn,.85,'music',{fadeOut:.3});q('commercial_sparkle',at.sprouts+.4,{gain:.4});q('crowd_cheer',at.sprouts+1,{gain:.25});
    q('glass_clink',at.keys+.6,{gain:.35});
    q('klaxon_alarm',at.burn,{gain:.25,duration:1.6});q('impact_boom',at.burn+.8,{gain:.35});bed('wind_storm',at.burn,at.orbit,.5);
    q('music_romantic_swell',at.orbit,{kind:'music',gain:.75});bed('music_warm_pad',at.orbit+3,at.odd,.7,'music',{fadeOut:.2});
    bed('music_suspense_pulse',at.odd,at.smile,.45,'music',{fadeOut:.2});q('commercial_sparkle',at.stranger+1,{gain:.4});
    q('music_fanfare_short',at.smile+1.6,{kind:'music',gain:.45});
  }
});
export default make;
