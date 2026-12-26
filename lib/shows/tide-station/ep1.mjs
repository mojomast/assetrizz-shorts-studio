// LANTERN DEEP, episode one: "Three Twelve". Something on the sea floor starts giving everything back.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,dusk,night,grip} from '../kit.mjs';

const CU=cam(640,330,1.25,640,326,1.36);
// Night watch: Teo left of the window, Mrs. Reyes right.
const nw=cam(640,372,1.08,640,366,1.14),nT=cam(300,384,1.7),nR=cam(980,384,1.7);
// Day crew: Adaeze 180, Teo 370, Bo 900, Nilu 1090.
const all=cam(640,372,1.05),dA=cam(230,384,1.72),dT=cam(390,384,1.75),dB=cam(880,384,1.75),dN=cam(1060,384,1.72),dL=cam(290,384,1.55),dRt=cam(990,384,1.55);
// Galley: Mrs. Reyes 430, Teo 800.
const g2=cam(615,384,1.45),gR=cam(430,384,1.75),gT=cam(800,384,1.75);
const cold=[
  ['ext',null,3.4,'',cam(640,360,1,650,385,1.25),{label:'ext'}],
  ['watch','r',2.8,"First night, Teo? Sit up. It's nearly three.",nw,{label:'first'}],
  ['watch','t',2.2,'Nearly three what?',nT],
  ['watch','r',3,'Three twelve. Something is going to knock.',nR],
  ['watch','t',2.4,'We are three kilometres underwater.',nT],
  ['watch','r',2.4,"So don't be rude. Say hello.",nR],
  ['watch',null,3.6,'',cam(640,330,1.15,640,300,1.3),{label:'knock',dir:{t:{gaze:'none',emotion:'nervous'},r:{gaze:'none'}}}],
  ['watch','t',1.8,'...Who is that?',nT,{dir:{t:{emotion:'nervous'}}}],
  ['watch','r',2,'Go and look.',nR],
  ['gift',null,4,'',cam(640,360,1,640,390,1.35),{label:'gift'}],
  ['watch','t',2.6,"It's a spoon. A very clean spoon.",nT],
  ['watch','r',3.2,'Galley spoon. Lost down the drain in 1989.',nR],
  ['watch','t',2.2,'Who polished it?',nT],
  ['watch','r',2.6,"Now you're asking the good one.",nR],
  ['title',null,4.2,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['brief','a',3.2,'Head office closes this station on Friday.',dA,{label:'brief'}],
  ['brief','a',3,'We pack, we label, we go up. Questions?',dA],
  ['brief','t',2.6,'Something gave us a spoon.',dT],
  ['brief','b',2.4,'Thermal contraction.',dB,{label:'thermal'}],
  ['brief','t',2.2,'It KNOCKED.',dT],
  ['brief','b',2.4,'Thermal contraction knocks.',dB],
  ['brief','n',3.4,'Last night it also returned a sock. My left one!',dN,{label:'sock'}],
  ['sockIn',null,2.8,'',cam(640,360,1.05,640,390,1.3),{label:'sockIn'}],
  ['brief','a',2.8,'It is not my department. It is nobody\'s.',dA],
  ['brief','a',2.8,'Teo. You record things. Record it.',dL],
  ['bo','b',3.4,'I have run these pumps for twenty years.',cam(640,362,1.05),{label:'boCut'}],
  ['bo','b',3.6,'Thermal contraction has never surprised me.',cam(640,362,1.12)],
  ['bo','b',3.4,'It has returned my reading glasses. Twice.',cam(640,362,1.18)],
  ['bo',null,2,'',cam(640,362,1.22)],
  ['mugs','t',2.6,'Your mug says forty years.',gT,{label:'mugs'}],
  ['mugs','r',2.2,'Thirty-nine. And some.',gR],
  ['mugs','t',2.4,'So why does it say forty?',gT],
  ['mugs','r',3,'Printing error. I got it very early.',gR],
  ['mugs','t',2.6,'How long has the knocking gone on?',gT],
  ['mugs','r',3.2,'Since 1986. One thing a month. Polite.',gR],
  ['mugs','t',2.6,'And this week?',gT],
  ['mugs','r',3,'Eleven things. In four nights.',gR,{label:'eleven',dir:{r:{emotion:'nervous'}}}],
  ['mugs',null,2,'',g2]
];
const act2=[
  ['drone','n',3.2,'Meet Pip Two. Pip One is... missing.',cam(640,362,1.05),{label:'droneCut'}],
  ['drone','n',3,"I'm not worried. I expect him back polished.",cam(640,362,1.14)],
  ['logs','t',3.4,'I mapped every return in her notebooks.',dT,{label:'logs'}],
  ['spiral',null,4,'',cam(640,360,1,640,340,1.15),{label:'spiral'}],
  ['spiral','t',3.4,"It's a spiral. It started far out.",cam(640,340,1.15,640,335,1.2),{offscreen:true}],
  ['spiral','t',3,'Every night, it gets closer to us.',cam(640,335,1.2,640,325,1.35),{offscreen:true}],
  ['logs','b',2.2,'Thermal... spiral.',dB,{dir:{b:{emotion:'nervous'}}}],
  ['logs','a',3.4,'Is it dangerous? Answer like a scientist.',dA],
  ['logs','t',3,'It gave Bo his glasses. Cleaned them.',dT],
  ['logs','b',2.6,'Better than I ever have.',dB,{label:'better'}],
  ['pip',null,3.6,'',cam(640,360,1,640,390,1.3),{label:'pip'}],
  ['logs','n',2.4,'PIP! Look at him shine!',dN,{label:'pipBack'}],
  ['logs','n',3.2,'He filmed something. Forty seconds of light.',dN],
  ['logs','t',3,'Play the sound. Not the picture.',dT],
  ['logs',null,3.4,'',all,{label:'play',dir:{a:{gaze:'t'},b:{gaze:'t'},n:{gaze:'t'}}}],
  ['logs','t',3.2,"That's a voice. It's copying ours.",dT],
  ['logs','t',3,'Listen. "We pack. We go up. Friday."',dT,{label:'copy'}],
  ['logs','a',2.2,'...That\'s me.',dA,{dir:{a:{emotion:'nervous'}}}],
  ['logs','n',2.8,'It heard we\'re leaving.',dN,{dir:{n:{emotion:'shy'}}}],
  ['galley2','r',3,'Ah. So that\'s what this is.',gR,{label:'ah'}],
  ['galley2','t',2.4,'What what is?',gT],
  ['galley2','r',3.4,'When somebody moves out, you return their things.',gR,{label:'moves'}],
  ['galley2',null,2.4,'',g2],
  ['closeA','a',2.8,'It\'s giving us our things back.',CU,{label:'giving'}]
];
const act3=[
  ['thu','a',2.8,'Thursday. Three oh nine. Everything is packed.',cam(640,372,1.05),{label:'thu'}],
  ['thu','t',3.2,"Turn off the lights. All of them.",dT],
  ['thu','b',2.4,"That's against procedure.",dB],
  ['thu','t',3.2,"It can't come close. We're too bright.",dT],
  ['thu','a',2.6,'Forty years of floodlights.',dA],
  ['thu',null,2.4,'',cam(880,384,1.6),{label:'decide',dir:{b:{gaze:'none'}}}],
  ['thu','b',2.6,'...I know where the breaker is.',dB,{label:'breaker'}],
  ['dark',null,3.6,'',cam(640,360,1,640,350,1.06),{label:'dark'}],
  ['dark','r',2.8,'Now knock, Teo. Three. Gently.',cam(640,372,1.1),{label:'now'}],
  ['dark',null,4,'',cam(640,340,1.15,640,300,1.35),{label:'tap'}],
  ['dark',null,5.5,'',cam(640,330,1.35,640,285,1.6),{label:'rise'}],
  ['dark','n',2.2,'Oh. Oh, LOOK at you.',cam(1040,384,1.5),{label:'look'}],
  ['dark','b',2.6,"That's not thermal.",cam(880,384,1.6),{label:'notthermal'}],
  ['deep',null,4.5,'',cam(640,360,1,700,400,1.2),{label:'deep'}],
  ['deep','t',3.4,'It kept everything. It keeps them lit.',cam(700,400,1.2,720,420,1.3),{offscreen:true}],
  ['dark','r',3.4,'Thirty-nine years. Never saw its face.',cam(210,384,1.6),{label:'face'}],
  ['dark','a',3,'It thinks this is goodbye.',cam(370,384,1.65),{label:'bye'}],
  ['dark','t',2.4,'Is it?',cam(540,384,1.7)],
  ['dark',null,2.8,'',cam(370,384,1.6),{label:'weigh',dir:{a:{gaze:'keeper'}}}],
  ['closeL','a',3.4,'Head office can have my resignation. Or a lease.',CU,{label:'lease'}],
  ['dark','t',3,'"We are staying." How do I knock that?',cam(540,384,1.6),{label:'howknock'}],
  ['dark','r',3,'Same as hello, dear. Just keep doing it.',cam(210,384,1.65)],
  ['dark',null,4,'',cam(640,320,1.2,640,300,1.4),{label:'answer'}]
];
const tag=[
  ['morn',null,3,'',cam(640,360,1.12,640,366,1.04),{label:'morn'}],
  ['morn','a',3.2,'Head office said one more year. Unpack.',cam(300,384,1.6),{label:'year'}],
  ['last',null,3.6,'',cam(640,360,1,640,390,1.35),{label:'last'}],
  ['lastT','t',2.6,"It's a mug. It has my name on it.",gT,{label:'mymug'}],
  ['lastT','t',2.4,'It says forty years.',gT],
  ['lastT','r',3,"Printing error. You'll grow into it.",gR,{label:'grow'}],
  ['closeT',null,3.2,'',CU,{label:'stare'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,55],[act1,70],[act2,76],[act3,75],[tag,24]];

function scenes(at){
  const stage=(id,name,backdrop,placements,props=[],o=dusk)=>({id,name,...o,backdrop,placements,props});
  const insert=(id,name,backdrop,props=[])=>stage(id,name,backdrop,[],props);
  const crew=()=>[put('a',180,700,1.04,{z:500}),put('t',370,704,1.04,{z:501}),put('b',900,700,1.04,{z:502}),put('n',1090,702,1.04,{z:503})];
  const tools=()=>[prop('tab',W.tablet(),-78,-232,830,{ownerId:'a'}),prop('rec',W.recorder(),78,-232,830,{ownerId:'t'})];
  const glow=(id,x,y,o={})=>prop(id,W.shine(),x,y,90,o);
  const ledge=(id,name,item,scale=1.6)=>insert(id,name,W.ledge(),[glow(id+'G',640,370),prop(id+'I',item,640,370,100,{scale})]);
  const mugR=prop('mugR',W.mug('REYES'),78,-232,830,{ownerId:'r',scale:.8});
  return [
    stage('ext','Tide Station',W.exterior(),[],[],night),
    stage('watch','Night watch',W.lab(),[put('t',300,704,1.04,{z:501}),put('r',980,700,1.04,{z:500})],[mugR,prop('rec',W.recorder(),78,-232,830,{ownerId:'t'}),
      prop('sp',W.spoon(),640,410,120,{start:at.gift,scale:.9})],night),
    ledge('gift','On the ledge',W.spoon(),2),
    insert('title','Title card',W.title('Episode one: Three twelve')),
    stage('brief','Morning briefing',W.lab(),crew(),tools()),
    ledge('sockIn','A sock',W.sock(),2.2),
    stage('bo','Bo, to camera',W.bay(),[put('b',640,850,1.5,{z:500})],[prop('gl',W.glasses(),80,-236,830,{ownerId:'b',scale:.65})]),
    stage('mugs','The galley',W.galley(),[put('r',430,700,1.04,{z:500}),put('t',800,704,1.04,{z:501})],[mugR]),
    stage('drone','Nilu, to camera',W.droneNook(),[put('n',640,850,1.5,{z:500})],[]),
    stage('logs','The map',W.lab(),crew(),[...tools(),prop('pipG',W.glasses(),84,-260,830,{ownerId:'b',scale:.6,start:at.better})]),
    insert('spiral','The returns',W.spiral()),
    ledge('pip','Pip comes home',W.pip(),1.4),
    stage('galley2','Moving out',W.galley(),[put('r',430,700,1.04,{z:500}),put('t',800,704,1.04,{z:501})],[mugR]),
    ...[['closeA','a'],['closeT','t']].map(([id,a])=>stage(id,'Close',W.lab(),[put(a,640,1130,2.4,{z:500})],a==='t'?[prop('mugT',W.mug('TEO'),95,-175,830,{ownerId:'t',scale:.6})]:[])),
    stage('closeL','Close, lights out',W.lab({lights:false}),[put('a',640,1130,2.4,{z:500})],[],night),
    stage('thu','Packed',W.lab(),crew(),tools()),
    stage('dark','Lights out',W.lab({lights:false}),[put('r',160,700,1.04,{z:500}),put('a',350,702,1.02,{z:501}),put('t',540,712,1.02,{z:503}),put('b',880,702,1.04,{z:502}),put('n',1080,704,1.04,{z:504})],
      [prop('keeper',W.keeper(),640,300,100,{scale:.95,start:at.rise,path:[{at:at.rise,x:640,y:300,scale:.12},{at:at.rise+4.5,x:640,y:265,scale:.95},{at:at.answer,x:640,y:265,scale:.95},{at:at.answer+3.5,x:640,y:250,scale:1}]})],night),
    stage('deep','The garden',W.garden(),[],[prop('keeperFar',W.keeper(),900,250,100,{scale:.9,path:[{at:at.deep,x:980,y:270},{at:at.deep+8,x:800,y:240}]})],night),
    stage('morn','Friday',W.lab(),crew(),tools()),
    ledge('last','One more thing',W.mug('TEO'),2.2),
    stage('lastT','The galley',W.galley(),[put('r',430,700,1.04,{z:500}),put('t',800,704,1.04,{z:501})],[mugR,prop('mugT',W.mug('TEO'),78,-232,830,{ownerId:'t',scale:.8})]),
    stage('black','Cut to black',black(),[],[],night)
  ];
}
const rec={handTarget:grip('rec','right',[0,52])},mugHand={handTarget:grip('mugR','right',[0,52])},tab={handTarget:grip('tab','left',[0,28])};
const day={a:{gaze:'t',emotion:'neutral',...tab},t:{gaze:'a',emotion:'nervous',...rec},b:{gaze:'t',emotion:'deadpan'},n:{gaze:'t',emotion:'excited'}};
const looks={
  watch:{t:{gaze:'r',emotion:'shy',...rec},r:{gaze:'t',emotion:'warm',...mugHand}},
  brief:day,
  logs:{a:{gaze:'t',emotion:'suspicious',...tab},t:{gaze:'a',emotion:'confident',...rec},b:{gaze:'t',emotion:'deadpan'},n:{gaze:'t',emotion:'excited'}},
  bo:{b:{gaze:'camera',emotion:'deadpan',handTarget:grip('gl','right',[0,28])}},
  drone:{n:{gaze:'camera',emotion:'excited'}},
  mugs:{r:{gaze:'t',emotion:'warm',...mugHand},t:{gaze:'r',emotion:'suspicious'}},
  galley2:{r:{gaze:'t',emotion:'warm',...mugHand},t:{gaze:'r',emotion:'nervous'}},
  closeA:{a:{gaze:'camera',emotion:'warm'}},closeL:{a:{gaze:'camera',emotion:'warm'}},
  closeT:{t:{gaze:'camera',emotion:'nervous'}},
  thu:{a:{gaze:'t',emotion:'neutral',...tab},t:{gaze:'b',emotion:'confident',...rec},b:{gaze:'t',emotion:'suspicious'},n:{gaze:'t',emotion:'nervous'}},
  dark:{r:{gaze:'keeper',emotion:'warm'},a:{gaze:'keeper',emotion:'shy'},t:{gaze:'keeper',emotion:'warm'},b:{gaze:'keeper',emotion:'shy'},n:{gaze:'keeper',emotion:'excited'}},
  morn:{a:{gaze:'t',emotion:'warm',...tab},t:{gaze:'a',emotion:'warm',...rec},b:{gaze:'a',emotion:'warm'},n:{gaze:'a',emotion:'excited'}},
  lastT:{r:{gaze:'t',emotion:'warm',...mugHand},t:{gaze:'r',emotion:'shy',handTarget:grip('mugT','right',[0,52])}}
};

const make=()=>show.build({
  number:1,name:'Three Twelve',brief:'A deep-sea station about to close finds something is returning everything it ever lost.',acts,scenes,looks,

  overlays:at=>[
    {type:'lower-third',start:at.ext+.3,duration:2.8,title:'Tide Station',detail:'3,000 metres down. 3:09 a.m.'},
    {type:'lower-third',start:at.boCut+.3,duration:3,title:'Station engineer',detail:'Believes in: pumps'},
    {type:'lower-third',start:at.droneCut+.3,duration:3,title:'Drone pilot',detail:'Drones lost: one, so far'},
    {type:'lower-third',start:at.morn+.2,duration:2.6,title:'Friday',detail:'Nobody has gone up.'}
  ],
  sound(at,{q,bed}){
    bed('sub_hull_hum',0,at.title,.75);bed('music_warm_pad',0,at.knock-1,.6,'music',{fadeOut:.5});
    q('sonar_ping',at.ext+.4,{gain:.35});
    for(const t of [at.knock+.4,at.knock+1.2,at.knock+2])q('door_knock',t,{gain:.4,duration:.5});
    bed('music_suspense_pulse',at.knock,at.gift,.45,'music',{fadeOut:.2});q('commercial_sparkle',at.gift+.6,{gain:.4});
    bed('music_mystery_pizzicato',at.gift,at.title,.75,'music',{fadeOut:.2});
    q('music_jazz_sting',at.title+.2,{kind:'music',gain:.7});q('sonar_ping',at.title+2,{gain:.3});
    bed('sub_hull_hum',at.title,at.dark,.65);bed('music_mystery_pizzicato',at.brief,at.sock,.75,'music',{fadeOut:.2});
    q('commercial_sparkle',at.sockIn+.3,{gain:.35});bed('music_mystery_pizzicato',at.sockIn,at.mugs,.7,'music',{fadeOut:.2});
    bed('music_warm_pad',at.mugs,at.eleven,.65,'music',{fadeOut:.2});q('cup_set_down',at.mugs+.3,{gain:.35});
    q('music_suspense_stab',at.eleven+1.6,{kind:'music',gain:.35});
    bed('music_mystery_pizzicato',at.droneCut,at.spiral,.75,'music',{fadeOut:.2});q('sonar_ping',at.spiral+.2,{gain:.35});
    bed('music_suspense_pulse',at.spiral,at.better,.55,'music',{fadeOut:.2});q('commercial_sparkle',at.pip+.4,{gain:.4});
    bed('music_mystery_pizzicato',at.pip,at.play,.7,'music',{fadeOut:.2});q('radio_squelch',at.play,{gain:.35});q('sonar_ping',at.play+1,{gain:.4});
    bed('music_suspense_pulse',at.play,at.ah,.45,'music',{fadeOut:.2});bed('music_warm_pad',at.ah,at.thu,.75,'music',{fadeOut:.3});
    bed('music_suspense_pulse',at.thu,at.breaker,.55,'music',{fadeOut:.2});q('light_switch',at.dark-.1,{gain:.6});
    bed('water_slosh',at.dark,at.morn,.35);bed('sub_hull_hum',at.dark,at.morn,.5);q('hull_groan',at.dark+.4,{gain:.35});
    for(const t of [at.tap+.4,at.tap+1.3,at.tap+2.2])q('door_knock',t,{gain:.45,duration:.5});
    q('reverse_swell',at.rise-.6,{gain:.35});q('music_romantic_swell',at.rise+.2,{kind:'music',gain:.8});
    bed('music_warm_pad',at.rise+4,at.answer,.75,'music',{fadeOut:.3});
    for(const t of [at.answer+.4,at.answer+1.3,at.answer+2.2])q('door_knock',t,{gain:.45,duration:.5});
    q('music_romantic_swell',at.answer+2.4,{kind:'music',gain:.6,duration:3});
    bed('sub_hull_hum',at.morn,at.blackEnd,.6);bed('music_mystery_pizzicato',at.morn,at.last,.7,'music',{fadeOut:.2});
    q('commercial_sparkle',at.last+.5,{gain:.4});bed('music_warm_pad',at.last,at.stare,.7,'music',{fadeOut:.2});
    q('music_comedy_punctuation',at.stare+1.6,{kind:'music',gain:.6});
  }
});
export default make;
