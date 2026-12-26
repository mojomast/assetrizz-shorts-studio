// LIFEBOAT NINE, episode one: "Count With Me". A trainee's first night, and an old man who will not leave his boat.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,shake,dusk,night,day,grip,art,draw} from '../kit.mjs';

const CU=cam(640,330,1.25,640,326,1.36);
const wide=cam(640,362,1,640,366,1.06),mid=cam(640,375,1.25);
// Singles and two-shots by screen x of the person standing there.
const on=(x,z=1.7)=>cam(x,384,z),pair=(x,z=1.45)=>cam(x,384,z);
// Lower framing for the boats, so the rail and the Pearl's side clear the caption.
const low=(x,z=1.6)=>cam(x,428,z);

const cold=[
  ['ext',null,3.4,'',cam(640,360,1.12,500,360,1.25),{label:'ext'}],
  ['shed','j',2.6,"I'm early. Is early all right?",on(300,1.6),{label:'early'}],
  ['shed','r',2.2,'Training is Tuesday.',on(520)],
  ['shed','j',2.6,"It's Saturday. I couldn't wait.",on(300)],
  ['shed','r',3,"Tonight you're shore crew. You make the tea.",pair(410),{label:'tea'}],
  ['shed','t',3,'He makes good tea. I had two.',on(960,1.6),{label:'timur'}],
  ['shed','d',2.6,'You had two of my teas.',on(750,1.6)],
  ['shed',null,2.4,'',wide,{label:'page'}],
  ['radio','v',3.4,'Nine, this is a shout. Small boat off the Teeth.',on(640,1.5),{label:'shout'}],
  ['radio','v',3,'One aboard. Engine dead. Wind rising.',on(640,1.75)],
  ['shed','d',1.8,'Who is it, Tavo?',on(750),{label:'who'}],
  ['radio','v',3,'Lucian Shen. Eighty-seven years old.',on(640,1.6)],
  ['shed','t',2.8,"We're one short. Pete's down with flu.",on(960)],
  ['shed',null,2.2,'',pair(410,1.35),{label:'look'}],
  ['shed','r',3,'Get a jacket. You touch nothing.',on(520),{label:'jacket'}],
  ['shed','j',1.8,'Nothing. Got it.',on(300)],
  ['title',null,4.2,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['launch',null,5,'',cam(640,360,1,640,366,1.1),{label:'launch'}],
  ['out',null,3.6,'',cam(640,360,1.05,660,366,1.18),{label:'out'}],
  ['wheel','r',2.6,'Sit low. Hold the rail. Breathe.',on(430,1.55),{label:'wheel'}],
  ['wheel','d',2.8,'Radar has him. Two miles, drifting east.',on(850)],
  ['wheel','r',2,'East is the Teeth.',on(430)],
  ['wheel','d',1.8,'Nobody likes the Teeth.',on(850)],
  ['wheel','j',2.8,'...Five. Six. Seven.',on(1080,1.75),{label:'count1',dir:{j:{gaze:'none'}}}],
  ['wheel','d',2,'What are you counting?',on(850)],
  ['wheel','j',2,'Nothing. Waves.',on(1080)],
  ['wheel',null,2.4,'',on(430,1.75),{label:'hear',dir:{r:{gaze:'j',emotion:'suspicious'}}}],
  ['wheel','r',2.6,'Tavo. Raise him on sixteen.',on(430)],
  ['wheel','s',3.2,'This is the Pearl. Go home. I am busy.',mid,{label:'busy',offscreen:true}],
  ['wheel','r',3,'Mr. Shen, you are drifting onto rocks.',on(430),{label:'drift'}],
  ['wheel','s',2.6,'I know where the rocks are. Goodbye.',mid,{offscreen:true}],
  ['wheel','d',1.8,'He hung up on the sea.',on(850)],
  ['engine',null,3,'',shake(640,366,1.05,9),{label:'alarm'}],
  ['engine','t',3.2,'Port engine is choking! Weed in the intake!',on(640,1.5),{label:'weed'}],
  ['wheel','r',2.2,'How long, Timur?',on(430),{label:'howlong'}],
  ['engine','t',3,'Ten minutes. Eight if nobody asks me.',on(640,1.7)],
  ['wheel','d',2,'He has six.',on(850)],
  ['wheel','j',3.2,'I can hold his torch. Or anything.',on(1080,1.6),{label:'torch'}],
  ['wheel','r',2.4,'Go. Hand him what he asks for.',on(430)],
  ['engine','t',3.4,'My girl was born in June. I plan to see July.',pair(520,1.35),{label:'june',dir:{t:{gaze:'j',emotion:'warm'}}}],
  ['engine','j',2.6,"It's November.",on(380,1.7)],
  ['engine','t',2.8,'Next July. Big wrench, please.',on(720,1.7)],
  ['engine','t',2,'There she goes.',on(720,1.6),{label:'fixed'}],
  ['out',null,3,'',cam(660,366,1.18,640,360,1.05),{label:'onward'}]
];
const act2=[
  ['teeth',null,4.2,'',cam(640,360,1,800,380,1.3),{label:'teeth'}],
  ['deck','d',2.6,'Light! Off the starboard bow!',low(560,1.55),{label:'light',perf:{d:'point'}}],
  ['pearl','s',2.6,'You people are very persistent.',low(640,1.6),{label:'found'}],
  ['deck','r',2.8,'Take the line, Mr. Shen. Step across.',low(330,1.6),{perf:{r:'present'}}],
  ['pearl','s',1.4,'No.',low(640,1.75)],
  ['pearl','s',3.6,'My wife painted every board of this boat.',cam(640,428,1.6,640,426,1.75),{label:'wife'}],
  ['deck','r',3,'We save people. We do not save boats.',low(330,1.75)],
  ['pearl','s',2.8,'Then tonight you save nobody.',low(640,1.75),{label:'nobody'}],
  ['across',null,3.4,'',shake(640,366,1.04,8),{label:'surge'}],
  ['deck','d',2.6,"Ah! My wrist. It's gone.",low(560,1.7),{label:'wrist',perf:{d:'hold-low'}}],
  ['deck','r',3.2,"Dana can't cross. Timur's too heavy for that deck.",low(440,1.4)],
  ['deck','t',2,'Hurtful. True.',low(1010,1.7)],
  ['deck','j',2,'Send me.',low(770,1.75),{label:'sendme'}],
  ['deck','r',2.2,"You've had one night.",low(330,1.7)],
  ['deck','j',2.4,"I've had one before.",low(770,1.7)],
  ['deck',null,2.6,'',low(330,1.75),{label:'before',dir:{r:{gaze:'j',emotion:'suspicious'},j:{gaze:'r'}}}],
  ['pearl','s',3,'Whoever you are sending, send him dry.',low(640,1.5)],
  ['deck','r',3,'Three minutes. Then I pull you both.',low(330,1.6),{label:'three'}],
  ['deck','r',2.8,'Look at me. You come back.',low(550,1.6),{label:'comeback',dir:{r:{gaze:'j',emotion:'warm'},j:{gaze:'r'}}}],
  ['deck','j',1.8,'Yes, Coxswain.',low(770,1.7)],
  ['across',null,4.6,'',cam(640,360,1.05,700,380,1.22),{label:'cross'}]
];
const act3=[
  ['two','s',2.4,'You are shaking.',low(470,1.7),{label:'aboard'}],
  ['two','j',2,'Completely.',low(800,1.7)],
  ['two','s',3,'Then why did you come?',low(470,1.7)],
  ['two','j',3.4,"Because somebody did it for me.",low(800,1.75),{label:'because'}],
  ['two','s',3.4,'I came to take her out one last time.',low(640,1.45),{label:'last'}],
  ['two','s',3,'I did not plan the way back.',low(470,1.75),{dir:{s:{gaze:'none',emotion:'shy'}}}],
  ['across',null,2.8,'',shake(700,380,1.18,10),{label:'hit'}],
  ['two','s',2,'I cannot. My legs will not.',low(470,1.7),{dir:{s:{emotion:'nervous'}}}],
  ['two','j',3,'Okay. Look at me. Count with me.',low(800,1.75),{label:'countwith'}],
  ['two','j',4,'Nobody sinks while they are counting.',cam(800,428,1.65,800,426,1.75),{label:'nobodysinks'}],
  ['closeR',null,4,'',cam(640,330,1.25,640,324,1.45),{label:'ruth'}],
  ['log',null,5,'',cam(640,360,1,640,348,1.14),{label:'log'}],
  ['two','s',1.6,'...One.',low(470,1.75)],
  ['two','j',1.6,'Two.',low(800,1.75)],
  ['two','s',1.6,'Three.',low(470,1.75)],
  ['deck','r',3,'...Four. Haul! All of you, haul!',low(330,1.75),{label:'haul',perf:{r:'argue'}}],
  ['deck','t',2.2,'Hauling! With my whole July!',low(1010,1.6)],
  ['across',null,4,'',cam(700,380,1.22,560,370,1.1),{label:'haulback'}],
  ['home',null,3.4,'',cam(640,375,1.15,640,378,1.3),{label:'safe'}],
  ['home','s',3,'Her name. You saved her name.',on(540,1.65)],
  ['home','j',2.8,'It was loose. I only touched one thing.',on(760,1.7)],
  ['home','r',2,'...Sit down, Mr. Shen.',on(330,1.65)]
];
const tag=[
  ['dawn',null,3.4,'',cam(640,362,1.02,620,380,1.2),{label:'dawn'}],
  ['dawn','r',2.6,'Yellow pyjamas. You were nine.',on(440,1.65),{label:'yellow'}],
  ['dawn','j',2.6,"You didn't stop counting till I did.",on(620,1.7)],
  ['dawn','r',2.6,'Tuesday. Seven. Do not be early.',pair(530,1.6),{label:'tuesday'}],
  ['dawn','s',3,'And your other boat? Did she get in?',on(900,1.6),{label:'other'}],
  ['dawn','r',2,'What other boat?',on(440,1.75)],
  ['dawn','s',3.6,'The girl with the green lamp. Counting.',on(900,1.75),{label:'girl'}],
  ['closeR',null,2.4,'',CU,{label:'stare'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,55],[act1,75],[act2,70],[act3,75],[tag,25]];

function scenes(at){
  const vest=(o,extra={})=>prop('vest'+o,W.jacket(),0,-246,700,{ownerId:o,scale:o==='t'?1.05:.9,...extra});
  const insert=(id,name,backdrop,props=[],o=night)=>({id,name,...o,backdrop,placements:[],props});
  const close=(id,who,backdrop,o=night)=>({id,name:'Close',...o,backdrop,placements:[put(who,640,1130,2.4,{z:500})],props:[vest(who)]});
  // The boat riding the swell between two times.
  const ride=(x0,x1,y,from,to,amp=16)=>Array.from({length:13},(_,i)=>({at:from+(to-from)*i/12+(i?0:.001),x:Math.round(x0+(x1-x0)*i/12),y:y+Math.round(amp*Math.sin(i*1.7))}));
  const swell=prop('swell',W.swell(),640,704,900);
  const boat=(x0,x1,y,from,to,o={})=>prop('nine',W.lifeboat(),x0,y,300,{path:ride(x0,x1,y,from,to),...o});
  const rail=prop('rail',W.rail(),640,704,800);
  return [
    insert('ext','Cold Harbour',W.harbour()),
    {id:'shed',name:'The boathouse',...dusk,backdrop:W.shed(),placements:[
      put('j',300,704,1.04,{z:503}),put('r',520,700,1.04,{z:502}),put('d',750,698,1.02,{z:501}),put('t',960,702,1.05,{z:500})],
      props:[prop('pagerR',W.pager(),86,-190,750,{ownerId:'r',start:at.page}),prop('flask',W.flask(),84,-188,750,{ownerId:'j',end:at.page}),vest('j',{start:at.jacket+1.2}),vest('r',{start:at.page}),vest('d',{start:at.page}),vest('t',{start:at.page})]},
    {id:'radio',name:'The radio room',...dusk,backdrop:W.radioRoom(),placements:[put('v',640,720,1.15,{z:500})],props:[prop('set',W.radioSet(),640,610,700,{scale:1.15})]},
    insert('title','Title card',W.title()),
    insert('launch','Launch',W.harbour(),[prop('nine',W.lifeboat(),330,500,300,{scale:.42,path:[{at:at.launch+.2,x:330,y:480,scale:.42},{at:at.launch+2.6,x:340,y:640,scale:.7},{at:at.launch+5,x:760,y:630,scale:.8}]})]),
    insert('out','Open water',W.sea({lamp:true}),[boat(420,760,566,at.out,at.onward+3),swell]),
    {id:'wheel',name:'The wheelhouse',...dusk,backdrop:W.wheelhouse(),placements:[put('r',430,712,1.06,{z:500}),put('d',850,708,1.04,{z:501}),put('j',1080,712,1.02,{z:502})],
      props:[prop('wheel',W.wheel(),430,620,700),prop('radar',W.radar(),690,590,450),vest('r'),vest('d'),vest('j')]},
    {id:'engine',name:'Engine room',...dusk,backdrop:W.engineRoom(),placements:[put('t',720,712,1.08,{z:500}),put('j',380,716,1.04,{z:501,start:at.june})],props:[vest('t'),vest('j',{start:at.june})]},
    insert('teeth','The Teeth',W.sea(),[prop('rocks',W.rocks(),1040,640,200,{scale:1.25}),prop('pearl',W.pearlSmall(),760,540,300,{path:ride(720,790,540,at.teeth,at.teeth+4.2,10)}),swell]),
    {id:'deck',name:'On deck',...night,backdrop:W.sea({lamp:true}),placements:[put('r',330,690,1.05,{z:502}),put('d',560,686,1.02,{z:501}),put('j',770,690,1.04,{z:503}),put('t',1010,688,1.05,{z:500})],
      props:[rail,vest('r'),vest('d'),vest('j'),vest('t')]},
    {id:'pearl',name:'The Pearl',...night,backdrop:W.sea(),placements:[put('s',640,704,1.06,{z:500})],props:[prop('hull',W.pearlHull(),640,704,800),prop('lantern',W.lantern(),880,500,820)]},
    insert('across','The line',W.sea({lamp:true}),[
      prop('rocks',W.rocks(),1160,600,150,{scale:.9}),
      prop('nine',W.lifeboat(),340,560,300,{scale:.72}),prop('pearl',W.pearlSmall(),960,540,310,{scale:.9}),
      prop('line',W.towline(520,410,930,472),640,704,320),
      prop('flare',W.flare(),330,300,600,{start:at.surge,end:at.cross+4.6}),
      prop('flare2',W.flare(),620,470,610,{scale:.35,start:at.cross,end:at.cross+4.6,path:[{at:at.cross+.2,x:540,y:460},{at:at.cross+4.4,x:910,y:520}]}),
      prop('flare3',W.flare(),900,520,610,{scale:.35,start:at.haulback,path:[{at:at.haulback+.2,x:910,y:520},{at:at.haulback+3.8,x:530,y:460}]}),
      swell]),
    {id:'two',name:'Aboard the Pearl',...night,backdrop:W.sea(),placements:[put('s',480,704,1.06,{z:500}),put('j',800,704,1.04,{z:501})],
      props:[prop('hull',W.pearlHull(),640,704,800,{scale:1.05}),prop('lantern',W.lantern(),1030,500,820),vest('j')]},
    close('closeR','r',W.sea({lamp:true})),
    insert('log','Ten years ago',W.card([['SERVICE LOG   LAUNCH 271',32,'#8f2f22'],['Ten years ago. November.',34],['One boy, age 9, off the Teeth.',40],['Yellow pyjamas. Very cold.',40],['Kept him counting.',40,'#163c43'],['Cox: R.',34]])),
    {id:'home',name:'Aboard Nine',...dusk,backdrop:W.wheelhouse(),placements:[put('r',330,712,1.05,{z:500}),put('s',540,716,1.04,{z:501}),put('j',760,712,1.04,{z:502}),put('t',990,708,1.05,{z:503})],
      props:[vest('r'),vest('s'),vest('j'),vest('t'),prop('name',W.nameboard(),0,-196,750,{ownerId:'j'})]},
    {id:'dawn',name:'The jetty at dawn',...day,backdrop:W.jetty(),placements:[put('r',440,700,1.04,{z:500}),put('j',620,704,1.04,{z:501}),put('s',900,700,1.04,{z:502})],
      props:[vest('r'),vest('j'),prop('name',W.nameboard(),0,-200,750,{ownerId:'s'}),prop('flask',W.flask(),84,-188,750,{ownerId:'j'})]},
    insert('black','Black',black())
  ];
}
const make=()=>show.build({
  number:1,name:'Count With Me',brief:'A trainee lifeboat volunteer crosses to a drifting boat to bring home an old man who does not want to leave it.',acts,scenes,
  looks:{
    shed:{j:{gaze:'r',emotion:'nervous'},r:{gaze:'j',emotion:'deadpan'},d:{gaze:'t'},t:{gaze:'j',emotion:'warm'}},
    radio:{v:{gaze:'camera',emotion:'neutral'}},
    wheel:{r:{gaze:'none',emotion:'deadpan',handTarget:grip('wheel','right',[0,20])},d:{gaze:'r'},j:{gaze:'r',emotion:'nervous'}},
    engine:{t:{gaze:'none',emotion:'impatient'},j:{gaze:'t',emotion:'nervous'}},
    deck:{r:{gaze:'j',emotion:'impatient'},d:{gaze:'r',emotion:'nervous'},j:{gaze:'r',emotion:'nervous'},t:{gaze:'r'}},
    pearl:{s:{gaze:'camera',emotion:'deadpan'}},
    two:{s:{gaze:'j',emotion:'shy'},j:{gaze:'s',emotion:'warm'}},
    closeR:{r:{gaze:'camera',emotion:'shy'}},
    home:{r:{gaze:'j',emotion:'warm'},s:{gaze:'j',emotion:'warm'},j:{gaze:'s',emotion:'shy'},t:{gaze:'s',emotion:'warm'}},
    dawn:{r:{gaze:'j',emotion:'warm'},j:{gaze:'r',emotion:'warm'},s:{gaze:'r'}}
  },
  stance:{engine:{t:'hold-low'},wheel:{}},
  overlays:at=>[
    {type:'lower-third',start:at.shout+.3,duration:3,title:'Station radio',detail:'Cold Harbour, 11:40 p.m.'},
    {type:'lower-third',start:at.out+.2,duration:3.2,title:'Lifeboat Nine',detail:'Volunteer crew. Launch 413.'},
    {type:'lower-third',start:at.teeth+.6,duration:3.2,title:'The Teeth',detail:'Nine wrecks on record'}
  ],
  sound:(at,{q,bed})=>{
    bed('rain_light',0,at.title,.7);bed('wind_storm',at.title,at.teeth,.6);bed('wind_storm',at.teeth,at.safe,.75);bed('wind_breeze',at.safe,at.black,.7);
    bed('water_slosh',at.launch,at.safe,.45,'sfx');bed('sub_hull_hum',at.wheel,at.teeth,.5,'sfx');
    bed('music_warm_pad',0,at.page,.8,'music');bed('music_suspense_pulse',at.shout,at.title,.8,'music');
    bed('music_suspense_pulse',at.title,at.june,.8,'music');bed('music_warm_pad',at.june,at.onward,.8,'music');
    bed('music_suspense_pulse',at.onward,at.wife,.85,'music');bed('music_warm_pad',at.wife,at.surge,.85,'music');
    bed('music_suspense_pulse',at.surge,at.aboard,.85,'music');bed('music_warm_pad',at.aboard,at.hit,.85,'music');
    bed('music_suspense_pulse',at.hit,at.countwith,.85,'music');bed('music_suspense_pulse',at.haul,at.safe,.9,'music');
    bed('music_warm_pad',at.safe,at.other,.9,'music');bed('music_mystery_pizzicato',at.girl,at.black,.85,'music');
    q('door_open_creak',at.early-.6,{gain:.4});q('phone_mobile_buzz',at.page+.2,{gain:.6});q('klaxon_alarm',at.page+.9,{gain:.4,duration:1.6,loop:false});
    q('radio_squelch',at.shout-.2,{gain:.45});q('radio_squelch',at.busy-.3,{gain:.45});q('radio_squelch',at.drift+2.8,{gain:.45});
    q('fabric_rustle',at.jacket+1,{gain:.5});q('station_ident',at.title,{gain:.45});
    q('water_splash',at.launch+2.3,{gain:.5});q('water_blast',at.launch+2.6,{gain:.35});q('truck_rev',at.launch,{gain:.35});
    q('sonar_ping',at.wheel+2.6,{gain:.35});q('klaxon_alarm',at.alarm,{gain:.4,duration:2.6});q('impact_metal_clang',at.june+8,{gain:.35});q('truck_rev',at.fixed,{gain:.4});
    q('thunder_roll',at.teeth,{gain:.45});q('whoosh_fast',at.surge,{gain:.5});q('impact_crash',at.surge+.4,{gain:.4});
    q('riser_long',at.cross,{gain:.4});q('hull_groan',at.hit,{gain:.5});q('impact_thud',at.hit+.3,{gain:.45});
    q('reverse_swell',at.ruth-.2,{gain:.4});q('paper_rustle',at.log,{gain:.4});q('water_blast',at.haulback+1,{gain:.3});
    q('carton_thump',at.safe+.4,{gain:.4});q('sub_drop',at.girl+3.4,{gain:.4});
  }
});
export default make;
