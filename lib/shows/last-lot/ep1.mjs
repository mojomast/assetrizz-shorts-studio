// THE LAST LOT, episode one: "Pity About the Clock". A genuine picture is made to look fake.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,dusk,night,grip,draw} from '../kit.mjs';

const CU=cam(640,330,1.25,640,326,1.36);
const wide=cam(640,360,1,640,364,1.06),jg=cam(315,384,1.6),oneG=cam(215,384,1.72),oneJ=cam(420,384,1.75),
  oneA=cam(900,384,1.72),oneT=cam(1080,384,1.72),at_=cam(990,384,1.6),oneD=cam(900,384,1.7),mid=cam(640,372,1.12,650,372,1.18),
  wT=cam(380,384,1.75),wG=cam(180,384,1.72),wJ=cam(1100,384,1.72),wA=cam(900,384,1.72),wTA=cam(640,378,1.2),wJA=cam(1000,384,1.55);

const cold=[
  ['eve',null,2.8,'',cam(640,360,1.08,640,362,1),{label:'eve'}],
  ['eve','g',3,'Tomorrow, Lot Forty buys this house a new roof.',jg,{label:'roof'}],
  ['eve','j',2.8,"It's hung in our hall for a hundred years.",oneJ],
  ['eve','j',1.6,'Is that the town clock?',jg,{dir:{j:{gaze:'none'}}}],
  ['eve','g',3,'Eighteen eighty-nine. Never once on time.',oneG,{label:'clock'}],
  ['cat',null,4.4,'',cam(640,360,1,640,350,1.12),{label:'cat'}],
  ['eve','a',3.4,'If it is a Teck, my museum will go to ninety thousand.',oneA,{label:'museum'}],
  ['eve','d',3,'Lovely harbour. Pity about the clock.',cam(980,384,1.55,990,384,1.65),{label:'pity'}],
  ['eve','g',2,'We open at ten, Mr. Dray.',jg,{dir:{g:{gaze:'d'}}}],
  ['eve','d',2,"Then I'll come at nine.",oneT],
  ['unveil',null,2.6,'',mid,{label:'unveil'}],
  ['unveil','g',2,"Teo. Let's have her face.",wide],
  ['shown',null,3,'',mid,{label:'shown'}],
  ['shown','t',2.8,'Mrs. Pennyfold? Is paint meant to be sticky?',oneT,{label:'sticky'}],
  ['pic',null,3,'',cam(640,360,1,700,330,1.18),{label:'pic'}],
  ['shown','a',2.4,"That's a clock tower.",oneA],
  ['plaque',null,3,'',cam(640,360,1.05,640,372,1.15),{label:'plaque'}],
  ['shown','a',3,'Teck died in 1874. He never saw it.',oneA],
  ['shown','j',1.8,'Meaning what?',oneJ],
  ['shown','g',2.4,'Meaning it is a fake.',cam(215,384,1.7,215,382,1.8),{label:'fake'}],
  ['title',null,4.2,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['shown','g',3,'House rule. A fake gets a chalk cross and goes home.',jg,{label:'rule'}],
  ['shown','j',2.4,'Home has a bucket in every room.',oneJ],
  ['shown','a',3.2,'A museum cannot bid on a doubt. Not once. Not ever.',oneA],
  ['offer','d',2.6,'I buy decorative things.',oneD,{label:'offer'}],
  ['offer','d',2.2,'Three hundred. Cash. Tonight.',cam(900,384,1.8)],
  ['offer','j',2.4,"Three hundred won't buy a gutter.",oneJ],
  ['offer','d',2.2,'It buys some of a gutter.',oneD],
  ['offer','j',2,'...Can I think about it?',jg,{dir:{j:{gaze:'g'}}}],
  ['offer','d',2.4,'Until the hammer. Not after.',oneD],
  ['offer','t',2,"Don't sell it.",oneT,{label:'dont'}],
  ['offer','g',2.2,'Porters carry, Teo.',oneG],
  ['offer','t',2.8,"I'm carrying a concern.",oneT],
  ['gCut','g',3,'Four thousand sales. I have been fooled twice.',cam(640,360,1,640,360,1.06),{label:'gCut'}],
  ['gCut','g',2.6,'Once by a vase. Once by a husband.',cam(640,362,1.14)],
  ['gCut',null,1.8,'',cam(640,362,1.16)],
  ['ask','j',2.6,'Why do you care? You met me at four.',jg,{label:'why'}],
  ['ask','t',3.4,'I got thrown out of print college for doing it too well.',oneT],
  ['ask','j',1.8,'Doing what?',oneJ],
  ['ask','t',1.8,'...Other people.',oneT,{dir:{t:{gaze:'none'}}}],
  ['ask','g',3,'The sale is at ten. Prove something, or it gets chalked.',oneG,{label:'deadline'}],
  ['tCut','t',3,'Day nine. So far I have mostly moved chairs.',cam(640,360,1,640,360,1.06),{label:'tCut'}],
  ['tCut','t',2.6,'I was very good at the chairs.',cam(640,362,1.14)]
];
const act2=[
  ['work','t',3,'Okay. Forget the clock. Look at the sky.',wT,{label:'work'}],
  ['work','a',2,'What about the sky?',wA],
  ['work','t',3,'Every stroke falls the same way. Left-handed.',wT],
  ['strokes',null,4.6,'',cam(640,360,1,640,356,1.08),{label:'strokes'}],
  ['strokes','t',3.4,"Sky, sea, boats: him. The tower leans the other way.",cam(640,356,1.08),{offscreen:true,label:'lean'}],
  ['work','a',3,'A right-handed person painted that tower.',wA],
  ['work','j',2.4,'So somebody faked part of it?',wJ],
  ['work','t',3,'Somebody faked it being a fake.',wT,{label:'faked'}],
  ['work','g',2,'Say that slower.',wG],
  ['work','t',3.4,"It's real. Someone painted it to look wrong.",cam(380,384,1.6,380,382,1.75),{label:'real'}],
  ['work','j',2.8,"So I'd sell it for three hundred.",cam(1100,384,1.6,1100,382,1.75),{label:'sell'}],
  ['work',null,2.2,'',wide,{label:'beat'}],
  ['visitors',null,4.6,'',cam(640,360,1,640,350,1.1),{label:'visitors'}],
  ['work','g',2.6,'Three visitors. One of them had a brush.',wG],
  ['work','j',2,'Dr. Abara was first.',wJA],
  ['work','a',3.2,'I want it for a public wall, not a cheap one.',wA,{dir:{a:{emotion:'angry'}}}],
  ['work','g',2.6,'Then Mrs. Sabbagh. She only ever watches.',wG],
  ['work','t',2.2,'And Mr. Dray said something.',wT,{label:'said'}],
  ['flash',null,1.6,'',cam(560,384,1.3,640,378,1.45),{label:'flash'}],
  ['flash','d',3,'Lovely harbour. Pity about the clock.',cam(820,384,1.55,820,384,1.68)],
  ['flash',null,2.4,'',cam(470,400,1.6,470,390,1.75),{label:'under'}],
  ['work','t',2.8,'It was still under the sheet.',cam(380,384,1.65,380,382,1.8),{label:'sheet'}],
  ['work','j',2,'...He never saw it.',wJ],
  ['work','g',3,"He didn't need to. He knew what was on it.",wG],
  ['work','a',2.8,'That is a story. A buyer needs to see it.',wA],
  ['work','t',3,"Then they'll see it. I need a swab. A small one.",wT,{label:'swab',perf:{t:'present'}}],
  ['work','g',3.2,'If you take off one hair of Teck, I take off yours.',wG]
];
const act3=[
  ['sale','g',2.8,'Ladies and gentlemen. Lot Forty.',oneG,{label:'sale',perf:{g:'present'}}],
  ['sale','d',2.4,'Surely withdrawn?',oneD],
  ['sale','g',2.8,'Surely not. What clock, Mr. Dray?',oneG,{label:'what'}],
  ['sale','d',2.2,"The one in the window, obviously.",oneD],
  ['sale','t',2.4,"You were looking at the sheet.",oneT],
  ['sale','g',3,'"Lovely harbour," you said. Pity about the clock.',oneG],
  ['sale','d',3,'Figure of speech. Harbours have clocks.',cam(900,384,1.6,900,382,1.75),{dir:{d:{emotion:'nervous'}}}],
  ['sale','t',2.4,'Not in 1861.',oneT],
  ['clean',null,3,'',cam(640,360,1.05,700,340,1.2),{label:'clean'}],
  ['half',null,2.6,'',cam(700,340,1.2,720,330,1.3),{label:'half'}],
  ['gone',null,3.4,'',cam(720,330,1.3,640,360,1),{label:'gone'}],
  ['sold','a',2.2,'Sixty thousand.',oneA,{label:'bid'}],
  ['sold','g',2,'Sixty, from the museum.',oneG],
  ['sold','s',1.8,'Eighty.',cam(660,384,1.75),{label:'eighty'}],
  ['sold','j',2,'Who is THAT?',oneJ],
  ['sold','a',2.8,"...Ninety-four. There goes the museum's roof.",oneA],
  ['sold','s',1.6,'Hm. No.',cam(660,384,1.75)],
  ['sold','g',2.8,'Going once. Going twice.',oneG],
  ['hammer',null,2.6,'',cam(640,360,1.15,640,358,1),{label:'hammer'}],
  ['sold','g',2.4,'Sold. Ninety-four thousand.',oneG],
  ['sold','j',2.6,"That's a roof. That's a whole roof!",oneJ,{perf:{j:'celebrate'}}],
  ['exit','d',3,'For the record, I cannot paint.',oneD,{label:'exit'}],
  ['exit','g',2.6,'For the record, we believe you.',oneG],
  ['exit','t',2.6,'Then who painted the tower?',oneT,{label:'who'}],
  ['exit',null,2.4,'',cam(900,384,1.5,900,384,1.7),{label:'silent'}]
];
const tag=[
  ['empty',null,4.4,'',cam(640,364,1.05,660,380,1.3),{label:'empty'}],
  ['nails',null,4,'',cam(640,360,1,640,366,1.14),{label:'nails'}],
  ['empty','s',2.6,'Good eyes, the boy.',cam(660,384,1.75),{label:'eyes'}],
  ['empty',null,2.4,'',cam(660,384,1.65,660,390,1.8),{label:'leave'}],
  ['message',null,5,'',cam(640,360,1,640,350,1.16),{label:'message'}],
  ['forty1',null,3.6,'',cam(640,360,1,640,340,1.16),{label:'forty1'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,58],[act1,68],[act2,81],[act3,68],[tag,25]];

function scenes(at){
  const G_=put('g',215,700,1.02,{z:500}),J_=put('j',420,702,1.02,{z:501}),A_=put('a',900,700,1.02,{z:502}),T_=put('t',1090,702,1.02,{z:503});
  const D_=put('d',900,704,1.02,{z:504});
  const easel=(art,o={})=>prop('easel',art,660,690,400,o);
  const room=(id,name,placements,props=[],o={})=>({id,name,...dusk,backdrop:W.saleroom(),placements,props,...o});
  const insert=(id,name,art,props=[])=>({id,name,...dusk,backdrop:art,placements:[],props});
  const bk=prop('book',W.book(),84,-188,830,{ownerId:'g'});
  const work=[put('g',180,704,1.02,{z:500}),put('t',380,702,1.02,{z:501}),put('a',900,700,1.02,{z:502}),put('j',1100,702,1.02,{z:503})];
  const saleCast=(extra)=>[put('g',215,690,1.02,{z:500}),put('j',420,702,1.02,{z:501}),extra,put('t',1090,702,1.02,{z:503})];
  const rost=prop('rostrum',W.rostrum(),215,704,700);
  return [
    room('eve','The night before',[G_,J_,put('a',900,700,1.02,{z:502}),put('d',1090,704,1.02,{z:504,path:[{at:at.pity-1.4,x:1240,y:704},{at:at.pity,x:1090,y:704}]})],[easel(W.sheeted()),bk]),
    insert('cat','The catalogue',W.catalogue()),
    room('unveil','The sheet comes off',[G_,J_,A_,T_],[easel(W.sheeted(),{end:at.unveil+1.4}),prop('easelB',W.painting(true),660,690,400,{start:at.unveil+1.4}),bk]),
    room('shown','Lot Forty',[G_,J_,A_,T_],[easel(W.painting(true)),bk]),
    insert('pic','Saltmere Harbour',W.closeup({ring:true})),
    insert('plaque','The town clock',W.plaque()),
    insert('title','Title card',W.title('Episode one: Pity about the clock')),
    room('offer','The offer',[G_,J_,D_,T_],[easel(W.painting(true)),bk]),
    {id:'gCut',name:'Magda, to camera',...dusk,backdrop:W.cloakroom(),placements:[put('g',640,850,1.5,{z:500})],props:[]},
    room('ask','After hours',[G_,J_,put('t',880,702,1.02,{z:503})],[easel(W.painting(true)),bk]),
    {id:'tCut',name:'Teo, to camera',...dusk,backdrop:W.cloakroom(),placements:[put('t',640,850,1.5,{z:500})],props:[]},
    {id:'work',name:'The workroom',...night,backdrop:W.workroom(),placements:work,props:[prop('easel',W.painting(true),640,690,400)]},
    insert('strokes','Brushwork',W.strokes()),
    insert('visitors','Visitors',W.card([['PREVIEW VISITORS, TODAY',34,'#7c2333'],['4:10    Dr. Abara',40],['4:30    Mr. Dray',40],['4:50    Mrs. Sabbagh',40],['6:00    sheet removed',32,'#6a6a78']])),
    room('flash','Half past four',[put('g',215,700,1.02,{z:500}),put('d',820,704,1.02,{z:504})],[prop('easel',W.sheeted(),470,690,400),bk]),
    room('sale','Ten o clock',saleCast(put('d',900,704,1.02,{z:502})),[rost,easel(W.painting(true))]),
    insert('clean','The swab',W.closeup({label:'BEFORE'}),[prop('bigswab',W.swab(),900,330,40,{scale:2.6,rotation:-40,path:[{at:at.clean,x:980,y:420},{at:at.clean+.9,x:830,y:240},{at:at.clean+1.7,x:900,y:320},{at:at.clean+2.6,x:830,y:230}]})]),
    insert('half','Coming away',W.closeup({ring:true}),[prop('bigswab',W.swab(),830,250,40,{scale:2.6,rotation:-40,path:[{at:at.half,x:830,y:250},{at:at.half+1,x:900,y:350},{at:at.half+2,x:840,y:260}]})]),
    insert('gone','Sky',W.closeup({tower:false,label:'AFTER'})),
    room('sold','The bidding',[put('g',215,690,1.02,{z:500}),put('j',420,702,1.02,{z:501}),put('s',660,706,1.02,{z:505}),put('a',900,700,1.02,{z:502}),put('t',1090,702,1.02,{z:503})],[rost,
      prop('pa',W.paddle(12),-68,-238,830,{ownerId:'s',start:at.eighty}),prop('pb',W.paddle(7),-68,-238,830,{ownerId:'a',start:at.bid})]),
    insert('hammer','Sold',W.card([['LOT 40',40,'#7c2333'],['SOLD',120,'#7c2333'],['94,000',60]],{h:420}),[prop('bang',W.gavel(),990,330,40,{scale:2.4,rotation:-35,path:[{at:at.hammer,x:1000,y:170},{at:at.hammer+.5,x:930,y:380},{at:at.hammer+.8,x:950,y:330}]})]),
    room('exit','Mr. Dray leaves',saleCast(put('d',900,704,1.02,{z:502})),[rost,easel(W.painting(false))]),
    {id:'empty',name:'The empty room',...night,backdrop:W.saleroom(),placements:[put('s',660,706,1.02,{z:505,path:[{at:at.leave+.4,x:660,y:706},{at:at.message,x:1000,y:706}]})],props:[]},
    insert('nails','Under the nails',W.card([['SHE TAKES OFF HER GLOVE',30,'#6a6a78']],{h:440,extra:[
      draw.D('M520 540 L520 330 C520 290 560 290 562 330 L566 250 C566 208 614 208 616 250 L620 230 C622 190 672 190 672 232 L678 256 C684 220 730 224 728 266 L722 390 C770 340 812 362 784 402 L720 500 L712 540Z',{fill:'#c99373',...draw.line('#20121a',6)}),
      ...[[541,318],[591,244],[647,228],[704,262]].map(([x,y])=>draw.E(x,y,14,20,'#a8452f',draw.line('#20121a',3)))]})),
    insert('message','A note on seat twelve',W.card([['Dear Magda,',44],['Your boy missed nothing on Forty.',36],['I wonder about Forty-One.',44,'#7c2333'],['- Seat Twelve',34]])),
    insert('forty1','Lot Forty-One',W.card([['LOT 41',52,'#7c2333'],['Portrait of a Young Auctioneer',40],['consigned by:',30,'#6a6a78'],['M. PENNYFOLD',56]])),
    {id:'black',name:'Cut to black',...night,backdrop:black(),placements:[],props:[]}
  ];
}
const hold=(id,h='right')=>({handTarget:grip(id,h,[0,30])});
const looks={
  eve:{g:{gaze:'j',...hold('book')},j:{gaze:'g'},a:{gaze:'easel'},d:{gaze:'easel'}},
  unveil:{g:{gaze:'t',...hold('book')},j:{gaze:'easel'},a:{gaze:'easel'},t:{gaze:'easel'}},
  shown:{g:{gaze:'t',...hold('book')},j:{gaze:'g'},a:{gaze:'easel',emotion:'suspicious'},t:{gaze:'g',emotion:'nervous'}},
  offer:{g:{gaze:'d',emotion:'suspicious',...hold('book')},j:{gaze:'d'},d:{gaze:'j'},t:{gaze:'j',emotion:'nervous'}},
  gCut:{g:{gaze:'camera'}},tCut:{t:{gaze:'camera'}},
  ask:{g:{gaze:'t',...hold('book')},j:{gaze:'t',emotion:'suspicious'},t:{gaze:'j'}},
  work:{g:{gaze:'t'},t:{gaze:'a',emotion:'confident'},a:{gaze:'t'},j:{gaze:'t'}},
  flash:{g:{gaze:'d',...hold('book')},d:{gaze:'easel',emotion:'confident'}},
  sale:{g:{gaze:'d',emotion:'confident'},j:{gaze:'d'},d:{gaze:'g'},t:{gaze:'d',emotion:'confident'}},
  sold:{g:{gaze:'a'},j:{gaze:'s',emotion:'nervous'},s:{gaze:'g',emotion:'deadpan'},a:{gaze:'g',emotion:'impatient'},t:{gaze:'s'}},
  exit:{g:{gaze:'d'},j:{gaze:'d',emotion:'warm'},d:{gaze:'g',emotion:'deadpan'},t:{gaze:'g',emotion:'suspicious'}},
  empty:{s:{gaze:'none',emotion:'warm'}}
};

const make=()=>show.build({
  number:1,name:'Pity About the Clock',brief:'A genuine harbour painting is made to look like a fake the night before its sale.',acts,scenes,looks,
  overlays:at=>[
    {type:'lower-third',start:at.eve+.3,duration:2.4,title:'Pennyfold Auction Rooms',detail:'The evening before the sale'},
    {type:'lower-third',start:at.gCut+.3,duration:3,title:'Auctioneer, 39 years',detail:'Times fooled: two'},
    {type:'lower-third',start:at.tCut+.3,duration:3,title:'Porter, nine days',detail:'Chairs moved: 612'},
    {type:'lower-third',start:at.sale+.2,duration:2.4,title:'Sale day',detail:'10:00 a.m.'}
  ],
  sound(at,{q,bed}){
    bed('amb_studio_room',0,at.title,.7);bed('music_warm_pad',0,at.pity,.65,'music',{fadeOut:.3});
    q('paper_rustle',at.cat,{gain:.4});q('door_open_creak',at.pity-1.6,{gain:.35});
    bed('music_mystery_pizzicato',at.pity+3,at.sticky,.7,'music',{fadeOut:.2});q('fabric_rustle',at.unveil+1,{gain:.5});q('reverse_swell',at.unveil+.2,{gain:.3});
    bed('music_suspense_pulse',at.sticky,at.fake,.5,'music',{fadeOut:.15});q('music_suspense_stab',at.fake+1.4,{kind:'music',gain:.35});
    q('music_jazz_sting',at.title+.2,{kind:'music',gain:.7});bed('amb_studio_room',at.title,at.work,.7);
    bed('music_mystery_pizzicato',at.title+3,at.offer,.6,'music',{fadeOut:.2});bed('music_suspense_pulse',at.offer,at.dont,.4,'music',{fadeOut:.1});
    bed('music_mystery_pizzicato',at.dont+2,at.gCut,.7,'music',{fadeOut:.2});bed('music_warm_pad',at.gCut,at.work,.6,'music',{fadeOut:.4});
    bed('amb_studio_room',at.work,at.sale,.65);bed('rain_light',at.work,at.sale,.35);
    bed('music_mystery_pizzicato',at.work,at.faked,.7,'music',{fadeOut:.2});bed('music_warm_pad',at.real,at.visitors,.6,'music',{fadeOut:.2});
    q('paper_rustle',at.visitors,{gain:.45});bed('music_suspense_pulse',at.visitors,at.sheet,.5,'music',{fadeOut:.15});q('reverse_swell',at.flash,{gain:.35});q('music_suspense_stab',at.sheet+1.6,{kind:'music',gain:.35});
    bed('music_mystery_pizzicato',at.sheet+2,at.sale,.65,'music',{fadeOut:.2});
    bed('amb_banquet_hall',at.sale,at.hammer,.45);bed('amb_studio_room',at.hammer,at.black,.7);
    q('impact_thud',at.sale+.3,{gain:.35});bed('music_suspense_pulse',at.sale,at.clean,.45,'music',{fadeOut:.15});
    q('fabric_rustle',at.clean+.3,{gain:.45});q('fabric_rustle',at.half+.3,{gain:.4});q('crowd_gasp',at.gone+.4,{gain:.4});
    bed('music_news_bed',at.gone+1,at.eighty,.45,'music',{fadeOut:.1});bed('music_suspense_pulse',at.eighty+1.8,at.hammer,.45,'music',{fadeOut:.1});
    q('impact_thud',at.hammer+.5,{gain:.5});q('crowd_applause_small',at.hammer+1,{gain:.45});
    bed('music_warm_pad',at.hammer+2,at.who,.65,'music',{fadeOut:.2});bed('music_suspense_pulse',at.who,at.empty,.5,'music',{fadeOut:.3});
    bed('music_mystery_pizzicato',at.empty,at.message,.6,'music',{fadeOut:.2});bed('music_suspense_pulse',at.message,at.black,.5,'music',{fadeOut:.2});
    for(let i=0;i<4;i++)q('footstep_wood',at.leave+.5+i*.55,{gain:.35});
    q('paper_rustle',at.message,{gain:.4});q('music_suspense_stab',at.forty1+2,{kind:'music',gain:.35});
  }
});
export default make;
