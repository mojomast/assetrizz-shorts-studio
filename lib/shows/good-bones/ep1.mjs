// GOOD BONES, episode one: "Open Concept". One wall, 48 hours, and the woman who tried it first.
import {show} from './world.mjs';
import * as W from './world.mjs';
import * as S from './ep1-art.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,shake,day,dusk,night,grip,drift} from '../kit.mjs';

const CU=cam(640,330,1.25,640,326,1.36);
const two=cam(350,390,1.45),sJ=cam(270,386,1.7),sB=cam(440,386,1.7),sG=cam(940,370,1.55),sO=cam(660,386,1.65);
const wide=cam(640,372,1.02,640,374,1.08),duo=cam(380,388,1.3,390,388,1.36);

const cold=[
  ['ext',null,2.6,'',cam(640,360,1,640,372,1.12),{label:'ext'}],
  ['hello','j',2.2,"Hi! I'm Bree!",two,{label:'hello',perf:{j:'big-wave'}}],
  ['hello','b',1.8,"I'm Tate!",two,{perf:{b:'big-wave'}}],
  ['hello','j',3.2,'We have forty-eight hours to open up this house!',cam(640,372,1.08,640,374,1.14),{perf:{j:'present'}}],
  ['hello','b',2.8,'And can I just say? This house has GOOD BONES.',sB,{perf:{b:'point'}}],
  ['closeG','g',2.4,'Thank you.',CU,{label:'thanks'}],
  ['ghost',null,2.6,'',wide,{label:'see',dir:{j:{gaze:'g',emotion:'neutral'},b:{gaze:'g',emotion:'neutral'}}}],
  ['ghost','j',1.8,'Love that for us.',sJ],
  ['ghost','b',2.4,'Is she original to the house?',sB],
  ['ghost','g',2.2,'I am more original than the stairs.',sG],
  ['ghost','j',3,"Well, you're going to LOVE what we do with that wall!",cam(470,384,1.3),{perf:{j:'present'}}],
  ['ghost','g',2,'What do you do with it.',sG],
  ['ghost','b',1.7,'We smash it!',sB,{perf:{b:'celebrate'}}],
  ['ghost','j',2.8,'Kitchen, dining, lounge. All one big happy room!',duo],
  ['ghost',null,2.2,'',sG,{label:'beat1'}],
  ['closeG','g',3.6,'You want the sofa to smell of kippers.',CU,{label:'kippers'}],
  ['title',null,4,'',cam(640,360,1,640,350,1.06),{label:'title'}]
];
const act1=[
  ['meet','j',3,'Meet Owen! Owen bought this house with every penny!',cam(470,384,1.3),{label:'owen',perf:{j:'present'}}],
  ['meet','o',2.6,'I just wanted somewhere nice to sit.',sO],
  ['meet','b',2.6,"And you'll be able to sit... EVERYWHERE!",sB,{perf:{b:'celebrate'}}],
  ['plan',null,2.6,'',cam(640,360,1,640,350,1.06),{label:'plan'}],
  ['plan','j',3.2,"Here's our vision. The wall goes. The joy comes in.",cam(640,350,1.06,640,346,1.1),{offscreen:true}],
  ['meet','g',3.2,'Mrs. Adelaide Crane. I kept this house from 1871.',sG,{label:'crane'}],
  ['meet','o',1.8,'Until when?',sO],
  ['meet','g',2,'I am still keeping it.',sG],
  ['meet','g',3.2,'A kitchen is where one goes to be wretched in private.',cam(940,366,1.55,940,362,1.7),{label:'rule',perf:{g:'present'}}],
  ['meet','j',3.4,'But open plan means you can chat with guests while you cook!',sJ],
  ['meet','g',2.4,'Why would one wish to do that.',sG],
  ['meet',null,2,'',sO,{dir:{o:{gaze:'none'}}}],
  ['meet','o',2,"...That's a really good point.",sO],
  ['meet','j',2,'Owen. No. Stay with us.',sJ,{dir:{j:{gaze:'o'}}}],
  ['meet','g',3.4,'Nobody on a sofa wishes to watch you scrub a pan.',sG],
  ['meet','o',2,'I do hate being watched.',sO],
  ['meet','b',3,'Owen. Buddy. Walls are just doors that gave up.',sB,{dir:{b:{gaze:'o',emotion:'warm'}}}],
  ['meet','g',3,'That one is holding up your upstairs.',sG,{label:'holding',perf:{g:'point-left'}}],
  ['meet','j',2.6,"It's holding up the VIBE.",sJ,{perf:{j:'argue'}}],
  ['dot','d',3.4,"I've plastered fifty old houses. Nine had one of these.",cam(640,360,1.1,640,356,1.18),{label:'dot'}],
  ['dot','d',2.4,"It's always about the kitchen.",cam(640,356,1.18)],
  ['dot',null,2.2,'',cam(640,356,1.18,640,354,1.24),{label:'dotStare'}]
];
const act2=[
  ['clock36',null,2.6,'',cam(640,360,1,640,354,1.06),{label:'h36'}],
  ['pitch','j',2.8,'Okay! Compromise! What about a half wall?',sJ,{label:'pitch',perf:{j:'present'}}],
  ['pitch','g',3,'A half wall is a wall that has been insulted.',sG],
  ['pitch','b',2,'A kitchen island!',sB,{perf:{b:'celebrate'}}],
  ['pitch','g',3,'An island. Indoors. Are you expecting a flood?',sG],
  ['pitch','j',2,'A sliding barn door!',sJ,{perf:{j:'present'}}],
  ['pitch','g',2.2,'Are you keeping a horse?',sG],
  ['pitch','b',1.6,'...Shiplap?',sB,{dir:{b:{emotion:'shy'}}}],
  ['pitch','g',1.6,'Is it a ship?',sG],
  ['pitch',null,2.2,'',duo,{dir:{j:{gaze:'b',emotion:'nervous'},b:{gaze:'j',emotion:'nervous'}}}],
  ['pitch','j',2.6,"She's so passionate. I love her. Smash it.",cam(350,386,1.55),{dir:{j:{gaze:'b',emotion:'excited'}}}],
  ['guard','g',2.4,'You will have to go through me.',cam(640,370,1.25,640,368,1.3),{label:'guard',perf:{g:'arms-folded'}}],
  ['guard','b',2.2,"Honestly? Super easy. You're mist.",cam(640,372,1.3)],
  ['guard','g',2,'It was a figure of speech.',cam(790,368,1.6)],
  ['peel',null,2.8,'',cam(760,330,1.1,860,300,1.5),{label:'peel'}],
  ['peel','b',2.4,'Hang on. Something is under the wallpaper.',cam(760,340,1.3),{dir:{b:{gaze:'none'}}}],
  ['note',null,3.8,'',cam(640,360,1,640,344,1.1),{label:'note'}],
  ['note','j',3,'"Opening up the space! Big reveal Sunday!"',cam(640,344,1.1),{offscreen:true}],
  ['note','b',2,'"Signed, A. Crane."',cam(640,344,1.1,640,342,1.14),{offscreen:true}],
  ['found',null,2.4,'',cam(640,378,1.1,660,378,1.16),{label:'found',dir:{j:{gaze:'g'},b:{gaze:'g'}}}],
  ['found','j',2.4,'Mrs. Crane. Did you go open plan?',sJ],
  ['closeG','g',2,'I was the first.',CU,{label:'first'}],
  ['closeG','g',3.4,'I had a little hammer and a great deal of belief.',CU],
  ['found','b',2.2,'What happened on Sunday?',sB],
  ['closeG','g',2.6,'The upstairs revealed itself.',CU,{label:'sunday'}],
  ['closeG','g',2.4,'The bathtub arrived first.',CU],
  ['found',null,2.6,'',duo,{dir:{j:{gaze:'none',emotion:'shy'},b:{gaze:'none',emotion:'shy'}}}],
  ['closeG','g',4,'Nobody told me no. So I am telling you. No.',CU,{label:'no'}],
  ['found','j',3,'Mrs. Crane... we hear you. We really do.',sJ,{dir:{j:{emotion:'warm'}}}],
  ['found','o',2,"Then why's Tate over there?",sO,{dir:{o:{gaze:'j'}}}]
];
const act3=[
  ['swing','b',1.8,'OPEN CONCEPT!',cam(760,372,1.3),{label:'swing',perf:{b:'celebrate'}}],
  ['swing',null,2,'',shake(720,360,1.08,12),{label:'smash'}],
  ['gone',null,3,'',cam(640,360,1.12,640,360,1),{label:'gone'}],
  ['gone','b',2.6,'Look at those SIGHTLINES!',sB,{perf:{b:'present'}}],
  ['gone','o',2.2,'I can see the sink from here.',sO],
  ['gone',null,2.6,'',shake(640,350,1.02,6),{label:'creak',dir:{j:{gaze:'none'},b:{gaze:'none'},o:{gaze:'none'},g:{gaze:'none'}}}],
  ['gone','g',2.2,'That is how it began.',sG],
  ['gone','j',2.6,"Great news! The ceiling's coming to say hi!",sJ],
  ['prop','d',2.6,"That's a mop. It's doing its best.",cam(760,376,1.25),{label:'mop',dir:{d:{gaze:'camera'}}}],
  ['plead','o',2,'Can you put it back?',sO,{label:'plead'}],
  ['plead','j',2.6,"We've never put anything back.",sJ,{dir:{j:{emotion:'nervous'}}}],
  ['plead','b',2.2,"We're more of a taking-out family.",sB,{dir:{b:{emotion:'nervous'}}}],
  ['plead','g',2.8,'Then you will listen. For once. Both of you.',sG,{perf:{g:'point-left'}}],
  ['plead','j',3,'Relentlessly positive listening! GO!',duo,{perf:{j:'celebrate',b:'celebrate'}}],
  ['build','g',2.6,'Studs. Sixteen inches apart.',sG,{label:'build',perf:{g:'point-left'}}],
  ['build','b',1.6,'LOVE sixteen!',sB],
  ['build','g',2,'Do not love it. Measure it.',sG],
  ['build',null,3.4,'',wide,{label:'hammer'}],
  ['build','j',2.4,"Can the door be a feature?",sJ],
  ['build','g',2,'The door may be a door.',sG],
  ['clock0',null,2.2,'',cam(640,360,1,640,354,1.06),{label:'h0'}],
  ['reveal','j',3,'Owen! Three, two, one... open your eyes!',cam(640,372,1.08,640,374,1.14),{label:'reveal',perf:{j:'present'}}],
  ['reveal',null,3,'',sO,{label:'look'}],
  ['reveal','o',2.4,"I can't see the sink.",sO],
  ['reveal','o',2.8,"I can't see the sink from ANYWHERE.",cam(660,384,1.65,660,380,1.78),{dir:{o:{emotion:'excited'}}}],
  ['reveal','o',3,"It's the nicest thing anyone's ever done for me.",cam(660,380,1.78),{dir:{o:{emotion:'warm'}}}],
  ['reveal','b',3,'We opened up... a whole new closed space!',sB,{perf:{b:'celebrate'}}],
  ['closeG','g',2.4,'It is adequate.',CU,{label:'adequate'}],
  ['reveal','g',3,'I find I may rest at last. Goodbye.',sG,{dir:{g:{emotion:'warm'}}}],
  ['rise',null,3.4,'',cam(820,350,1.1,860,320,1.25),{label:'rise'}],
  ['rise','g',2.2,'...What colour is that door.',cam(900,300,1.45),{label:'colour'}],
  ['rise','b',2,"Sage Whisper!",cam(440,386,1.6),{perf:{b:'present'}}],
  ['closeG','g',2.6,'Then I am not going anywhere.',CU]
];
const tag=[
  ['night',null,4,'',cam(640,372,1.02,640,376,1.1),{label:'night'}],
  ['night','o',2.2,'...Peace.',cam(460,390,1.5),{dir:{o:{gaze:'none',emotion:'warm'}}}],
  ['night',null,2.4,'',cam(640,372,1.05),{label:'door'}],
  ['pop','j',2,'Owen! Quick thought!',cam(640,372,1.1),{label:'pop',perf:{j:'big-wave'}}],
  ['pop','b',3,'Open. Plan. BATHROOM.',cam(880,386,1.55),{label:'bath',perf:{b:'present'}}],
  ['pop',null,2.6,'',cam(640,372,1.08),{label:'freeze',dir:{j:{gaze:'g'},b:{gaze:'g'},o:{gaze:'g'}}}],
  ['closeG',null,3.4,'',cam(640,330,1.25,640,322,1.45),{label:'stare'}],
  ['extNight',null,3.4,'',cam(640,372,1.12,640,360,1),{label:'extN'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,52],[act1,70],[act2,78],[act3,74],[tag,26]];

// Mrs. Crane hovers: a slow float a little above the boards, with her own light.
function hover(x,y,from,to,scale=1.05,o={}){return {...put('g',x,y,scale,{z:o.z??503}),...drift(x,y,from,to,{amp:8,period:4.5})}}
const glow=()=>prop('glow',W.aura(),0,-200,300,{ownerId:'g'});
const cup=()=>prop('cup',W.teacup(),-86,-190,830,{ownerId:'g'});
const hammer=(o={})=>prop('sledge',W.sledge(),92,-200,830,{ownerId:'b',scale:.8,...o});
const pad=()=>prop('tab',W.tablet(),-70,-200,830,{ownerId:'j'});

function scenes(at){
  const span={ghost:[at.see,at.beat1End],meet:[at.owen,at.dot],pitch:[at.pitch,at.guard],found:[at.found,at.swing]};
  const J=(x=240,s=1.05)=>put('j',x,700,s,{z:501}),B=(x=430)=>put('b',x,698,1.05,{z:500}),Oo=(x=660)=>put('o',x,696,1.03,{z:499});
  const room=(id,name,state,placements,props=[],light=day)=>({id,name,...light,backdrop:W.parlour(state),placements,props});
  const clock=(id,hours,sub)=>({id,name:'Countdown',...day,backdrop:W.card([['HOURS TO REVEAL',40],[hours,150,'#a8432c'],[sub,30]]),placements:[],props:[]});
  return [
    {id:'ext',name:'14 Larkspur Lane',...day,backdrop:W.exterior(),placements:[],props:[]},
    room('hello','The wall','whole',[J(),B()],[hammer(),pad()]),
    room('ghost','Company','whole',[J(),B(),hover(940,670,...span.ghost)],[hammer(),pad(),glow(),cup()]),
    {id:'closeG',name:'Mrs. Crane, close',...dusk,backdrop:W.parlour('whole'),placements:[put('g',640,1110,2.3,{z:500})],props:[prop('glow',W.aura(),0,-200,300,{ownerId:'g'})]},
    {id:'title',name:'Title card',...day,backdrop:W.title('Episode one: Open Concept'),placements:[],props:[]},
    room('meet','Meet Owen','whole',[J(),B(),Oo(),hover(940,670,...span.meet)],[pad(),glow(),cup()]),
    {id:'plan',name:'The vision',...day,backdrop:S.plan(),placements:[],props:[prop('poof',W.dust(),640,330,20,{scale:.9,start:at.planEnd+1.2,end:at.planEnd+1.9}),prop('wallLine',S.planWall(),640,590,10,{end:at.planEnd+1.5})]},
    {id:'dot',name:'Documentary corner',...dusk,backdrop:S.corner(),placements:[put('d',640,850,1.5,{z:500})],props:[]},
    clock('clock36','36','walls removed: 0'),
    room('pitch','Compromise','whole',[J(),B(),hover(940,670,...span.pitch)],[pad(),hammer(),glow(),cup()]),
    room('guard','The last defence','whole',[J(470),B(630),hover(810,668,at.guard,at.peel)],[hammer(),glow()]),
    room('peel','Under the paper','peeled',[put('b',680,698,1.05,{z:500})],[prop('strip',S.strip(),86,-190,830,{ownerId:'b'})]),
    {id:'note',name:'1889',...dusk,backdrop:S.note(),placements:[],props:[]},
    room('found','The first one','peeled',[J(),B(),Oo(),hover(960,670,...span.found)],[pad(),glow(),cup()],dusk),
    room('swing','Too late','whole',[put('b',760,698,1.1,{z:500})],[hammer({end:at.smash+.5}),
      prop('sledge2',W.sledge(),860,470,830,{start:at.smash+.5,rotation:50,end:at.smashEnd}),
      ...[[640,330,1.6,.5],[860,300,1.3,.8],[760,520,1.8,1]].map(([x,y,s,t],i)=>prop('dust'+i,W.dust(),x,y,840+i,{scale:s,start:at.smash+t}))]),
    room('gone','So open','gone',[J(),B(),Oo(),hover(960,670,at.gone,at.mop)],[glow(),
      prop('dustA',W.dust(),260,520,700,{scale:1.6,end:at.gone+1.4}),prop('dustB',W.dust(),900,480,701,{scale:2,end:at.gone+1.8}),prop('dustC',W.dust(),600,380,702,{scale:1.8,end:at.gone+1.1}),
      ...[[150,690,20],[560,704,-30],[800,696,60],[1100,702,10]].map(([x,y,r],i)=>prop('bit'+i,W.chunk(),x,y,520,{rotation:r}))]),
    room('prop','Temporary support','gone',[put('d',880,698,1.08,{z:500})],[prop('post',W.prop_up(),660,590,480,{scale:1.05})]),
    room('plead','A request','gone',[J(),B(),Oo(),hover(960,670,at.plead,at.build)],[glow(),prop('post',W.prop_up(),810,590,300,{scale:1.05})]),
    room('build','Sixteen inches','gone',[J(),B(),hover(960,670,at.build,at.h0)],[glow(),hammer(),
      prop('frame',S.studs(2),640,522,200,{end:at.hammer+1}),prop('frame2',S.studs(5),640,522,200,{start:at.hammer+1,end:at.hammer+2.2}),prop('frame3',S.studs(9),640,522,200,{start:at.hammer+2.2})]),
    clock('clock0','0','walls removed: 1. walls added: 1.'),
    room('reveal','The big reveal','rebuilt',[J(),B(),Oo(),hover(960,670,at.reveal,at.rise)],[pad(),glow()]),
    room('rise','At rest, briefly','rebuilt',[J(),B(),{...put('g',960,670,1.05,{z:503}),path:[{at:at.rise+.4,x:960,y:670},{at:at.riseEnd,x:956,y:570},{at:at.colourEnd+2,x:956,y:570}]}],[glow(),prop('beam',S.lightShaft(),960,704,200)]),
    room('night','Evening','rebuilt',[put('o',460,696,1.05,{z:500})],[prop('mug',S.mug(),80,-190,830,{ownerId:'o'}),prop('lamp',S.lamp(),230,660,480)],night),
    room('pop','A quick thought','rebuilt',[put('j',660,700,1.05,{z:501}),put('b',850,698,1.05,{z:500}),put('o',400,696,1.05,{z:499}),hover(1090,670,at.pop,at.stare,1)],[glow(),cup(),hammer(),prop('mug',S.mug(),80,-190,830,{ownerId:'o'}),prop('lamp',S.lamp(),150,660,480)],night),
    {id:'extNight',name:'Lights out',...night,backdrop:W.exterior({night:true,bunting:true}),placements:[],props:[]},
    {id:'black',name:'Cut to black',...day,backdrop:black(),placements:[],props:[]}
  ];
}
const G={gaze:'j',footPlant:false};
const looks={
  hello:{j:{gaze:'camera'},b:{gaze:'camera'}},
  ghost:{j:{gaze:'g'},b:{gaze:'g'},g:G},
  closeG:{g:{gaze:'camera',emotion:'deadpan'}},
  meet:{j:{gaze:'g'},b:{gaze:'g'},o:{gaze:'g'},g:G},
  dot:{d:{gaze:'camera',emotion:'deadpan'}},
  pitch:{j:{gaze:'g'},b:{gaze:'g'},g:G},
  guard:{j:{gaze:'g'},b:{gaze:'g'},g:{gaze:'b',footPlant:false}},
  found:{j:{gaze:'g',emotion:'neutral'},b:{gaze:'g',emotion:'neutral'},o:{gaze:'g'},g:G},
  swing:{b:{gaze:'camera'}},
  gone:{j:{gaze:'camera'},b:{gaze:'camera'},o:{gaze:'b'},g:G},
  plead:{j:{gaze:'o'},b:{gaze:'o'},o:{gaze:'j'},g:{gaze:'b',footPlant:false}},
  build:{j:{gaze:'g'},b:{gaze:'g'},g:G},
  reveal:{j:{gaze:'o'},b:{gaze:'o'},o:{gaze:'camera'},g:G},
  rise:{j:{gaze:'g',emotion:'warm'},b:{gaze:'g',emotion:'warm'},g:{gaze:'b',footPlant:false}},
  night:{o:{gaze:'none'}},
  pop:{j:{gaze:'o'},b:{gaze:'o'},o:{gaze:'j'},g:{gaze:'b',footPlant:false}}
};
const stance={
  hello:{j:'warm'},meet:{g:'rest'},dot:{d:'rest'},closeG:{g:'rest'},ghost:{g:'rest'},pitch:{g:'rest'},found:{g:'rest'},
  gone:{g:'rest'},plead:{g:'rest'},build:{g:'rest'},reveal:{g:'rest'},rise:{g:'rest'},pop:{g:'rest'}
};
// Hands go to whatever each scene gives them to hold.
for(const [ids,actor,h] of [[['hello','ghost','pitch','guard','build','pop'],'b',grip('sledge','right',[-12,44])],[['swing'],'b',grip('sledge','right',[-12,44])],
  [['hello','ghost','meet','pitch','found','reveal'],'j',grip('tab','left',[0,44])],[['ghost','meet','pitch','found','pop'],'g',grip('cup','left',[0,36])],[['night','pop'],'o',grip('mug','right',[0,34])]])
  for(const id of ids)(looks[id]??={})[actor]={...looks[id]?.[actor],handTarget:h};
const overlays=at=>[
  {type:'lower-third',start:at.ext+.3,duration:2.2,title:'14 Larkspur Lane',detail:'Built 1871. Untouched. Until now.'},
  {type:'lower-third',start:at.owen+3.4,duration:2.6,title:'Owen',detail:'Homeowner. Sitter.'},
  {type:'lower-third',start:at.dot+.3,duration:3,title:'Dot',detail:'Plasterer. Has seen things.'},
  {type:'lower-third',start:at.peel+.2,duration:2.4,title:'Hour 33',detail:'Demolition prep'}
];
function sound(at,{q,bed}){
  bed('amb_studio_room',0,at.black+1,.7);
  bed('music_news_bed',0,at.thanks-.1,.8,'music');q('door_open_creak',at.thanks-.1,{gain:.5});
  bed('music_mystery_pizzicato',at.see,at.kippers,.85,'music');q('music_comedy_punctuation',at.kippersEnd-.1,{gain:.5});
  q('station_game_show_stinger',at.title+.1,{gain:.5});q('commercial_whoosh_in',at.title,{gain:.4});
  bed('music_news_bed',at.owen,at.crane,.8,'music');q('commercial_pop',at.plan+1.3,{gain:.4});
  bed('music_mystery_pizzicato',at.crane,at.dot,.85,'music');q('cup_set_down',at.rule,{gain:.5});q('hull_groan',at.holding+2.4,{gain:.35});
  bed('amb_kitchen_room',at.dot,at.h36,.8);bed('music_warm_pad',at.dot,at.h36,.55,'music');
  q('gameshow_timer',at.h36+.2,{gain:.5});bed('music_news_bed',at.h36,at.guard,.75,'music');
  [at.pitch+2.8,at.pitch+10,at.pitch+17].forEach(t=>q('gameshow_wrong',t,{gain:.3}));
  bed('music_suspense_pulse',at.guard,at.peel,.75,'music');q('paper_tear',at.peel+.6,{gain:.6});q('paper_rustle',at.peel+1.6,{gain:.4});
  bed('music_mystery_pizzicato',at.peel,at.first,.8,'music');q('music_suspense_stab',at.note+.2,{gain:.4});
  bed('music_warm_pad',at.first,at.swing,.8,'music');q('impact_thud',at.sundayEnd-.2,{gain:.4});
  q('whoosh_fast',at.smash+.1,{gain:.5});q('impact_crash',at.smash+.5,{gain:.5});q('kitchen_crash',at.smash+1.1,{gain:.35});
  bed('music_news_bed',at.gone,at.creak,.75,'music');q('hull_groan',at.creak,{gain:.5});q('door_open_creak',at.creak+1.2,{gain:.4});
  bed('music_suspense_pulse',at.creak,at.build,.8,'music');q('pot_clatter',at.mop+1.8,{gain:.3});
  bed('music_news_bed',at.build,at.h0,.85,'music');[0,.45,.9,1.35,1.8,2.25,2.7].forEach(t=>q('impact_metal_clang',at.hammer+t,{gain:.18,duration:.3}));
  q('gameshow_time_up',at.h0+.2,{gain:.4});q('gameshow_reveal',at.reveal+2,{gain:.45});
  bed('music_warm_pad',at.reveal,at.colour,.85,'music');q('reverse_swell',at.rise,{gain:.4});q('commercial_sparkle',at.rise+1,{gain:.4});
  bed('music_news_bed',at.colourEnd,at.night,.75,'music');
  bed('music_warm_pad',at.night,at.pop,.7,'music');q('cup_set_down',at.night+3,{gain:.5});q('door_slam',at.pop-.2,{gain:.45});
  bed('music_news_bed',at.pop,at.bath,.8,'music');q('music_sad_trombone',at.stare+.3,{gain:.35});
  bed('music_mystery_pizzicato',at.extN,at.black,.85,'music');q('impact_crash',at.extN+2.4,{gain:.25});
}
const make=()=>show.build({number:1,name:'Open Concept',brief:'Two upbeat renovators have 48 hours to knock down a wall; the Victorian ghost who tried it first says no.',acts,scenes,looks,stance,overlays,sound,extraMotions:[{id:'rest',name:'Still',duration:4,loop:true,keys:[0,1].map(t=>({at:t,left_wrist:[0,0],right_wrist:[0,0],head_angle:0}))}]});
export default make;
