// GATE FOURTEEN, episode one: "Boarding Will Begin Shortly".
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,dusk,night,day,grip} from '../kit.mjs';

const CU=cam(640,330,1.25,640,326,1.36);
const wide=cam(640,362,1,640,366,1.07),push=cam(640,372,1.1,640,380,1.2);
const at1=x=>cam(x,384,1.72),two=(x,z=1.5)=>cam(x,384,z);
const pod=at1(390),kS=at1(560),sS=at1(740),jS=at1(900),aS=at1(850);
const cold=[
  ['ext',null,3.2,'',cam(640,360,1,600,350,1.14),{label:'ext'}],
  ['gate','i',4.4,'Larkspur 214 to Port Ellery is delayed forty minutes.',pod,{label:'first'}],
  ['gate','k',3,"Forty's fine. I'm getting married at ten.",kS],
  ['gate','a',1.8,'Oh, lovely.',aS0()],
  ['gate','s',3.4,'The first forty is never the forty.',sS],
  ['gate','k',2.2,'What does that mean?',kS],
  ['gate','s',3.6,'I have been delayed two hundred and six times.',sS],
  ['gate','j',2.6,"That's why I wore slippers.",jS,{label:'slippers'}],
  ['gate',null,2,'',wide],
  ['board',null,4,'',cam(640,360,1,640,340,1.14),{label:'flip'}],
  ['gate6','k',2.2,'...What time does that land?',kS,{label:'land'}],
  ['gate6','i',2.4,'Nine fifty-five.',pod],
  ['gate6','k',3.4,"The wedding's an hour from the airport.",kS],
  ['closeK','k',3.4,"She's going to think it's on purpose.",CU,{label:'purpose'}],
  ['title',null,4.2,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['desk','s',3.2,'Right. Everyone takes a number.',two(560),{label:'numbers',perf:{s:'present'}}],
  ['desk','i',3,"Sir, I'm the one who does that.",pod],
  ['desk','s',2.4,'Do you have numbers?',at1(640)],
  ['desk',null,1.6,'',two(520)],
  ['desk','i',2,"...I'll take the two.",pod,{label:'two'}],
  ['desk','i',3.6,'What I do have is a seven-dollar meal voucher.',two(520),{label:'voucher'}],
  ['shut',null,3.2,'',cam(640,360,1,600,370,1.18),{label:'shut'}],
  ['food','j',3.6,'The machine takes vouchers if you lie it flat.',cam(760,384,1.6),{label:'flat'}],
  ['food','k',2.4,'How do you know that?',cam(560,384,1.7)],
  ['food','j',2.8,'I read the reviews. Of the airport.',cam(760,384,1.72)],
  ['seats','a',2.8,'What are you writing, dear?',at1(760),{label:'writing'}],
  ['seats','k',2,'My vows.',at1(520)],
  ['vows1',null,4,'',cam(640,360,1,640,350,1.14),{label:'vows1'}],
  ['seats','a',2.6,'"Always" what?',at1(760)],
  ['seats','k',3.2,"That's where I am. I've been there since March.",at1(520)],
  ['seats','a',3,'Some things take a while to say.',at1(760)],
  ['seats','k',2.8,"Who's waiting for you in Port Ellery?",at1(520)],
  ['seats','a',3.2,'My sister. She can wait. She has practice.',at1(760),{label:'sister'}],
  ['cutI','i',4.2,'My script says, "We appreciate your patience."',cam(640,400,1.32,640,400,1.38),{label:'cutI'}],
  ['cutI','i',3.4,'We checked. There is none.',cam(640,400,1.42)],
  ['cutI',null,1.8,'',cam(640,400,1.48)],
  ['cutS','s',4,'You learn to love the carpet. You have to.',cam(640,400,1.32,640,400,1.38),{label:'cutS'}],
  ['cutS','s',4,"My daughter's recital was Tuesday. I was on a carpet.",cam(640,400,1.48)]
];
const act2=[
  ['late','i',2.4,'Ma\'am. Agnes Vale?',pod,{label:'late'}],
  ['late','a',2,'Yes, dear.',at1(760)],
  ['late','i',3.2,'You were booked on Saturday\'s 214.',pod],
  ['late','i',2.2,"And Monday's.",pod],
  ['late','a',2.2,'I like this one.',at1(760)],
  ['late','i',3,"You didn't board either of the others.",pod],
  ['late',null,2.2,'',two(575,1.45),{label:'caught'}],
  ['late','a',3.4,'On Saturday I needed a magazine.',at1(760)],
  ['late','a',3.2,'On Monday I needed to think about the magazine.',at1(760)],
  ['closeA','a',3.6,"Nell and I haven't spoken in nineteen years.",CU,{label:'nell'}],
  ['closeA','a',3.2,'She got the piano. I got the last word.',CU],
  ['letter',null,5,'',cam(640,360,1,640,350,1.14),{label:'letter'}],
  ['pair','k',3,"Maybe the fog's a sign. Maybe I shouldn't go.",at1(470),{label:'sign'}],
  ['pair','s',2.6,"Fog is water. It isn't about you.",at1(660),{perf:{s:'skeptical'}}],
  ['pair','a',3,"You're not stuck on your vows. You're scared.",at1(850),{label:'scared',perf:{a:'point-left'}}],
  ['pair','k',3.4,"And you're not missing flights. You're hiding.",at1(470),{label:'hiding',perf:{k:'argue'}}],
  ['pair',null,3.2,'',two(660,1.4),{label:'silence'}],
  ['pair','a',2.4,"Well. That's rude.",at1(850)],
  ['pair','k',1.6,'You started it.',at1(470)],
  ['pair','a',2.2,"I'm eighty-seven. I'm allowed.",at1(850)],
  ['napping','j',3.2,"You're both right. Some of us are sleeping.",at1(640),{label:'nap'}],
  ['night',null,3.4,'',cam(640,366,1.02,640,380,1.16),{label:'late3'}]
];
const act3=[
  ['council','s',3.6,'3 a.m. The Gate Council has voted.',two(640,1.45),{label:'council'}],
  ['council','i',2,'There is no council.',pod],
  ['council','s',3.4,'Two to nothing. Juno abstained by snoring.',at1(720)],
  ['council','s',2.6,'We are having a rehearsal.',at1(720),{perf:{s:'present'}}],
  ['rehearse','a',3,'I am the bride. Look at me, not the paper.',at1(760),{label:'bride'}],
  ['rehearse','k',3,'Priya. I have always...',at1(520),{label:'priya'}],
  ['rehearse',null,2.8,'',two(640,1.45),{label:'stuck'}],
  ['closeK','k',4,"No. I started a list in March. It doesn't end.",CU,{label:'list'}],
  ['closeK','k',3.6,"You correct my grammar. You save me the crusts.",CU],
  ['closeK','k',4,"I can't finish it because I'm not finished finding out.",CU,{label:'found'}],
  ['rehearse',null,3,'',two(640,1.5,),{label:'hush'}],
  ['rehearse','a',2.4,'...Give me your telephone.',at1(760),{label:'give'}],
  ['call','a',2.8,"Nell? It's me.",at1(700),{label:'call'}],
  ['call','a',2.8,"No. I'm still at the airport.",at1(700)],
  ['call',null,3,'',cam(700,384,1.65,700,382,1.78),{label:'listen'}],
  ['closeA','a',4.6,'...She says so is she. On her end. Since Saturday.',CU,{label:'sheis'}],
  ['pass','i',3.6,'Boarding at six-forty. By number.',pod,{label:'boarding'}],
  ['pass','s',3.4,'Take this. A car, waiting at arrivals.',two(640,1.5),{label:'car',dir:{s:{gaze:'k'}}}],
  ['pass','k',2,"You're not using it?",at1(520)],
  ['pass','s',3.2,'Never have. Nobody was waiting.',at1(720),{dir:{s:{emotion:'shy',gaze:'none'}}}],
  ['nine','i',4,'Gate nine. Seven-oh-five. Aldmoor. One seat.',two(520),{label:'nine'}],
  ['nine','s',2.8,"That's where my daughter lives.",at1(720),{dir:{s:{emotion:'shy'}}}],
  ['nine','i',2.6,'You mentioned. Four times.',pod],
  ['nine',null,2.4,'',at1(720),{label:'takes'}],
  ['nine','s',2.4,'...Do I need a number?',at1(720)],
  ['nine','i',1.8,"You're number one.",pod,{label:'one'}]
];
const tag=[
  ['dawn',null,3.4,'',cam(640,360,1.02,640,372,1.14),{label:'dawn'}],
  ['found',null,2.6,'',at1(560),{label:'find'}],
  ['vows2',null,4,'',cam(640,360,1,640,350,1.14),{label:'vows2'}],
  ['found','j',2,'Did we board?',at1(760),{label:'did'}],
  ['found','i',2.8,'They did. Twenty minutes ago.',at1(560)],
  ['found','j',2.4,'Is that important?',at1(760)],
  ['closeI','i',3.4,"How fast are you in slippers?",CU,{label:'fast'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
function aS0(){return cam(850,384,1.72);}
const acts=[[cold,55],[act1,75],[act2,70],[act3,77],[tag,23]];

function scenes(at){
  const I=put('i',330,704,1.03,{z:500}),K=put('k',560,698,1.03,{z:501}),S=put('s',730,696,1.02,{z:502}),A=put('a',850,700,1.0,{z:503}),J=put('j',990,696,1.0,{z:504});
  const podium=(x=330)=>[prop('podium',W.podium(),x,704,800,{scale:.92})];
  const sc=(id,name,backdrop,placements=[],props=[],o=dusk)=>({id,name,...o,backdrop,placements,props});
  const insert=(id,name,a)=>sc(id,name,a);
  const g=W.gate({time:'12:20'}),g6=W.gate({time:'6:40'}),g3=W.gate({time:'6:40'});
  const gateCast=[I,K,put('s',740,696,1.02,{z:502}),put('a',850,700,1,{z:501}),put('j',990,696,1,{z:500})];
  const tix=(who,n,extra={})=>prop('tix'+who,W.ticket(n),84,-190,830,{ownerId:who,...extra});
  const vow=(o={})=>prop('vow',W.vowCard(),84,-232,830,{ownerId:'k',...o});
  return [
    insert('ext','Gate 14, outside',W.outside()),
    sc('gate','Gate 14, 11:40 p.m.',g,gateCast,podium()),
    insert('board','The board',W.bigBoard([['LK 214','PORT ELLERY','DELAYED 6:40','#ffb347'],['LK 88','ALDMOOR','DELAYED 7:05','#ffb347'],['LK 301','FENWICK','CANCELLED','#ff7a6a']])),
    sc('gate6','The new time',g6,gateCast,podium()),
    ...['k','a','i'].map(a=>sc('close'+a.toUpperCase(),'Close',W.closeBg(),[put(a,640,1130,2.4,{z:500})])),
    insert('title','Title card',W.title('Episode one: Boarding will begin shortly')),
    sc('desk','The podium',g6,[I,put('s',660,696,1.02,{z:502})],[...podium(),
      prop('tixs',W.ticket('1'),84,-190,830,{ownerId:'s'}),prop('tixi',W.ticket('2'),80,-190,830,{ownerId:'i',start:at.two,end:at.voucher}),prop('vouch',W.voucher(),82,-190,831,{ownerId:'i',start:at.voucher})]),
    sc('shut','Pretzels, closed',W.vending()),
    sc('food','The vending machine',W.vending(),[put('k',560,698,1.03,{z:500}),put('j',760,696,1,{z:501})],[prop('vouch',W.voucher(),84,-200,830,{ownerId:'j'}),prop('snack',W.sandwich(),-82,-190,830,{ownerId:'j'})]),
    sc('seats','Vows',g6,[put('k',520,698,1.03,{z:500}),put('a',760,700,1,{z:501})],[vow()]),
    insert('vows1','Vows so far',W.card([['VOWS  (draft 31)',34,'#e2607a'],['Priya,',48],['I have always',48],['__________________________',40,'#7b8790']])),
    sc('cutI','Imani, to camera',W.vending(),[put('i',640,850,1.5,{z:500})]),
    sc('cutS','Mr. Santos, to camera',g6,[put('s',640,850,1.5,{z:500})]),
    sc('late','A familiar name',g6,[I,put('a',760,700,1,{z:501})],[...podium(),prop('bag',W.roller(),900,704,490)]),
    insert('letter','The letter',W.card([['Aggie.',44],['I am eighty-nine.',40],['Come before one of us cannot.',40],['I will meet the plane.',40],['Nell',44,'#2f5fa0']],{paper:'#fdf6e3'})),
    sc('pair','Two stallers',g6,[put('k',470,698,1.03,{z:500}),put('s',660,696,1.02,{z:480}),put('a',850,700,1,{z:501})],[vow()]),
    sc('napping','Juno',g6,[put('j',640,696,1,{z:500})],[prop('blanket',W.blanket(),0,-205,830,{ownerId:'j'})]),
    sc('night','Later',W.gate({time:'6:40'}),[put('k',430,698,1,{z:500}),put('a',560,700,.98,{z:501}),put('s',760,696,1,{z:502}),put('j',900,696,.98,{z:503})],[],night),
    sc('council','The Gate Council',g3,[I,put('k',540,698,1.03,{z:501}),put('s',720,696,1.02,{z:502}),put('a',880,700,1,{z:503})],podium(),night),
    sc('rehearse','The rehearsal',g3,[put('k',520,698,1.03,{z:500}),put('a',760,700,1,{z:501})],[],night),
    sc('call','Four a.m.',g3,[put('a',700,700,1,{z:501}),put('k',480,698,1.03,{z:500})],[prop('tel',W.phone(),62,-318,830,{ownerId:'a'})],night),
    sc('pass','A car',W.jetbridge(),[I,put('k',520,698,1.03,{z:501}),put('s',720,696,1.02,{z:502})],[...podium(),
      prop('carp',W.carPass(),-82,-236,830,{ownerId:'s',end:at.car+1.8}),prop('carpk',W.carPass(),84,-236,830,{ownerId:'k',start:at.car+1.8})],day),
    sc('nine','Gate nine',W.jetbridge(),[I,put('s',720,696,1.02,{z:502})],[...podium(),
      prop('npass',W.pass(),84,-236,830,{ownerId:'i',end:at.takes+.8}),prop('npassS',W.pass(),-84,-236,830,{ownerId:'s',start:at.takes+.8})],day),
    sc('dawn','Seven a.m.',W.gate({dawn:true,gone:true,time:'7:00',status:'DEPARTED'}),[put('i',470,704,1.02,{z:500}),put('j',830,696,1,{z:501})],[prop('lost',W.vowCard(),1022,488,300)],day),
    sc('found','Left behind',W.gate({dawn:true,gone:true,time:'7:00',status:'DEPARTED'}),[put('i',560,704,1.02,{z:500}),put('j',760,696,1,{z:501})],[prop('vow',W.vowCard(),84,-232,830,{ownerId:'i'}),prop('blanket',W.blanket(),0,-205,830,{ownerId:'j'})],day),
    insert('vows2','The vows',W.card([['VOWS  (final. do NOT lose)',34,'#e2607a'],['Priya,',46],['I have always been finding out.',42],['You correct my grammar.',34],['You save me the crusts.',34],['(turn over, there is more)',28,'#7b8790']])),
    sc('black','Cut to black',black(),[],[],night)
  ];
}
const hold=(p,h='right')=>({handTarget:grip(p,h,[0,10])});
const looks={
  gate:{i:{gaze:'k'},k:{gaze:'i'},s:{gaze:'k'},a:{gaze:'k'},j:{gaze:'camera'}},
  gate6:{i:{gaze:'k'},k:{gaze:'i',emotion:'nervous'},s:{gaze:'k',emotion:'deadpan'},a:{gaze:'k',emotion:'nervous'},j:{gaze:'k'}},
  closeK:{k:{gaze:'camera',emotion:'nervous'}},closeA:{a:{gaze:'camera',emotion:'shy'}},closeI:{i:{gaze:'camera',emotion:'suspicious'}},
  desk:{i:{gaze:'s',emotion:'deadpan'},s:{gaze:'i',emotion:'confident',...hold('tixs')}},
  food:{k:{gaze:'j'},j:{gaze:'k',...hold('vouch')}},
  seats:{k:{gaze:'a',...hold('vow')},a:{gaze:'k',emotion:'warm'}},
  cutI:{i:{gaze:'camera',emotion:'deadpan'}},cutS:{s:{gaze:'camera',emotion:'neutral'}},
  late:{i:{gaze:'a',emotion:'suspicious'},a:{gaze:'i',emotion:'shy'}},
  pair:{k:{gaze:'a',...hold('vow')},a:{gaze:'k',emotion:'suspicious'},s:{gaze:'k',emotion:'deadpan'}},
  napping:{j:{gaze:'camera',emotion:'exhausted'}},
  night:{k:{gaze:'none',emotion:'exhausted'},a:{gaze:'none',emotion:'exhausted'},s:{gaze:'none',emotion:'exhausted'},j:{gaze:'none',emotion:'exhausted'}},
  council:{i:{gaze:'s',emotion:'exhausted'},k:{gaze:'s'},s:{gaze:'i',emotion:'confident'},a:{gaze:'s'}},
  rehearse:{k:{gaze:'a'},a:{gaze:'k',emotion:'warm'}},
  call:{a:{gaze:'none',emotion:'nervous',handTarget:grip('tel','right',[0,10])},k:{gaze:'a',emotion:'warm'}},
  pass:{i:{gaze:'k',emotion:'warm'},k:{gaze:'s',emotion:'warm'},s:{gaze:'k',emotion:'warm'}},
  nine:{i:{gaze:'s',emotion:'warm'},s:{gaze:'i'}},
  dawn:{i:{gaze:'lost'},j:{gaze:'none',emotion:'exhausted'}},
  found:{i:{gaze:'j',emotion:'nervous',...hold('vow')},j:{gaze:'i',emotion:'deadpan'}}
};
const make=()=>show.build({
  number:1,name:'Boarding Will Begin Shortly',brief:'Fog strands a groom, a reluctant sister and a gate agent overnight at Gate 14.',acts,scenes,looks,
  stance:{napping:{j:'arms-folded'}},
  overlays:at=>[
    {type:'lower-third',start:at.ext+.3,duration:2.7,title:'Gate 14',detail:'11:40 p.m. Visibility: none'},
    {type:'lower-third',start:at.cutI+.3,duration:3.2,title:'Gate agent, hour fifteen',detail:'Vouchers remaining: 1'},
    {type:'lower-third',start:at.cutS+.3,duration:3.2,title:'Platinum Heron member',detail:'Delays survived: 206'},
    {type:'lower-third',start:at.late3+.2,duration:3,title:'2:51 a.m.',detail:'Nobody is okay'},
    {type:'lower-third',start:at.dawn+.3,duration:3,title:'7:00 a.m.',detail:'Fog: lifted'}
  ],
  sound(at,{q,bed}){
    bed('wind_breeze',0,at.first,.7);bed('amb_office',at.first,at.title,.7);
    bed('music_warm_pad',0,at.first+4,.75,'music',{fadeOut:.6});q('microwave_ding',at.first-.2,{gain:.3});
    bed('music_mystery_pizzicato',at.first+4,at.flip,.7,'music',{fadeOut:.2});
    q('gameshow_wheel_tick',at.flip+.6,{gain:.35});bed('music_suspense_pulse',at.flip,at.title,.55,'music',{fadeOut:.2});
    q('music_jazz_sting',at.title+.2,{kind:'music',gain:.7});bed('amb_office',at.title,at.shut,.7);
    bed('music_mystery_pizzicato',at.numbers,at.writing,.7,'music',{fadeOut:.2});q('paper_tear',at.numbers+.6,{gain:.35});
    bed('amb_studio_room',at.shut,at.writing,.75);q('paper_rustle',at.flat,{gain:.35});q('impact_thud',at.flat+3,{gain:.3});
    bed('amb_office',at.writing,at.late,.65);bed('music_warm_pad',at.writing,at.cutI,.65,'music',{fadeOut:.3});q('paper_rustle',at.vows1,{gain:.35});
    bed('music_mystery_pizzicato',at.cutI,at.late,.6,'music',{fadeOut:.2});
    bed('amb_studio_room',at.late,at.council,.75);bed('music_suspense_pulse',at.late,at.nell,.45,'music',{fadeOut:.2});
    bed('music_warm_pad',at.nell,at.sign,.7,'music',{fadeOut:.3});q('paper_rustle',at.letter,{gain:.45});
    bed('music_mystery_pizzicato',at.sign,at.silence,.55,'music',{fadeOut:.1});q('fabric_rustle',at.nap,{gain:.4});
    bed('music_warm_pad',at.silence+1.5,at.council,.6,'music',{fadeOut:.3});
    bed('music_mystery_pizzicato',at.council,at.bride,.7,'music',{fadeOut:.2});bed('amb_studio_room',at.council,at.boarding,.75);
    bed('music_warm_pad',at.list,at.boarding,.75,'music',{fadeOut:.4});q('phone_dial_tone',at.call-.6,{gain:.25,duration:.7});q('music_romantic_swell',at.sheis+2,{kind:'music',gain:.5});
    q('microwave_ding',at.boarding,{gain:.35});bed('amb_office',at.boarding,at.black,.75);
    bed('music_news_bed',at.boarding,at.nine,.45,'music',{fadeOut:.2});bed('music_warm_pad',at.nine,at.dawn,.75,'music',{fadeOut:.3});q('paper_rustle',at.takes+.8,{gain:.4});
    bed('music_warm_pad',at.dawn,at.vows2,.65,'music',{fadeOut:.2});bed('music_suspense_pulse',at.vows2,at.black,.55,'music',{fadeOut:.2});q('paper_rustle',at.find+1,{gain:.4});
    q('music_comedy_punctuation',at.black,{kind:'music',gain:.55});
  }
});
export default make;
