// TEASEL HALL, part the first: "One Spoon". A rich guest expects the family silver.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,day,dusk,night,grip} from '../kit.mjs';

const wide=cam(640,360,1,640,364,1.06),CU=cam(640,330,1.25,640,326,1.36);
const one=x=>cam(x,384,1.75),pair=x=>cam(x,384,1.5);
// kitchen: Bunce 330, Pardew 610, Alfie 900
const kW=cam(640,372,1.1),kB=one(380),kP=one(610),kA=one(890),kBP=pair(470),kPA=pair(750);
// drawing room: Lady 400, Cecily 670, Alfie 930
const dH=one(420),dC=one(670),dA=one(880),dHC=pair(535),dW=cam(640,372,1.1);
// dining: Lady 250, Cecily 480, Gorringe 800, Pardew 1060
const nW=cam(640,364,1.03,640,366,1.08),nH=one(370),nC=one(480),nG=one(800),nP=one(910),nHC=pair(430),nCG=pair(640),nGP=pair(900);

const cold=[
  ['ext',null,3.4,'',cam(640,360,1.14,640,350,1),{label:'ext'}],
  ['drawer',null,3.6,'',cam(640,360,1,700,300,1.3),{label:'drawer'}],
  ['kitchen','p',2.4,'One spoon, Mrs. Bunce.',kP,{label:'one'}],
  ['kitchen','b',2.6,"Out of thirty-six? Where's the rest?",kB],
  ['kitchen','p',2,'Being polished.',kP],
  ['kitchen','b',2.2,'Since Easter?',kB],
  ['kitchen','p',2.8,'They are being polished very thoroughly.',kBP],
  ['closeP','p',2.6,'Upstairs must not know.',CU,{label:'must1'}],
  ['closeH','h',2.6,'Downstairs must not know, Cecily.',CU,{label:'must2'}],
  ['parlour','c',2.2,'Know what, Mama?',dC],
  ['parlour','h',3,'That we are poor. It would upset them dreadfully.',dHC],
  ['parlour','c',3,"Mama, there's a bucket in the drawing room.",dC,{perf:{c:'point'}}],
  ['parlour','h',2,'It is a very good bucket.',dH],
  ['parlour','a',2.6,'Telegram, my lady.',dA,{label:'gram'}],
  ['telegram',null,4.4,'',cam(640,360,1,640,350,1.14),{label:'telegram'}],
  ['closeH','h',2.4,'Tonight. Off the silver.',CU,{label:'tonight',dir:{h:{emotion:'nervous'}}}],
  ['title',null,4.2,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['parlour','h',3,'Mr. Gorringe has sixty thousand a year. From peas.',dH,{label:'peas'}],
  ['parlour','c',1.8,'Peas?',dC],
  ['parlour','h',2.2,'Tinned. You will be enchanting.',dHC,{perf:{h:'present'}}],
  ['parlour','c',2.8,'I would rather be shown the accounts.',dC],
  ['parlour','h',3,'A lady does not read accounts. She marries them.',dH],
  ['closeC','c',2.4,'...I have already read them.',CU],
  ['plan','p',2.8,'Dinner is four courses. We have one spoon.',kP,{label:'plan'}],
  ['plan','a',2,'Could they share?',kA],
  ['plan','p',2.2,'Alfred. This is a great house.',kPA],
  ['plan','p',3.6,'You will take the spoon down, wash it, and bring it back up.',kP,{perf:{p:'present'}}],
  ['plan','a',2,'Between every course?',kA],
  ['plan','p',2,'Between every mouthful.',kPA],
  ['plan','a',2.6,"I haven't been paid since Easter, Mr. Pardew.",kA,{label:'unpaid'}],
  ['plan','p',2.6,'Then you are used to hardship.',kP],
  ['cook','b',2.6,'What can you eat with one spoon?',kB,{label:'menu'}],
  ['cook','p',1.4,'Soup.',kP],
  ['cook','b',2.2,'And after the soup?',kB],
  ['cook','p',2,'A thinner soup.',kP],
  ['cook','b',2.4,"I'm not made of bones, Mr. Pardew.",kBP],
  ['cook','b',3.2,'I bought that stock. Same as I bought the coal.',kB,{label:'coal',perf:{b:'concerned'}}],
  ['cook','p',2,'You bought the coal?',kP,{dir:{p:{emotion:'nervous'}}}],
  ['cook','b',2.2,'Two winters. Upstairs must not know.',kB],
  ['cook','p',3,"Could his late lordship's estate not repay you?",kBP],
  ['cook','b',3.4,"His lordship owed me enough. That's why I gave up whist.",kB,{label:'whist',dir:{b:{gaze:'none',emotion:'shy'}}}]
];
const act2=[
  ['dinner',null,3,'',nW,{label:'dinner'}],
  ['dinner','g',2.8,'What a room. What a... single candle.',nG,{label:'candle'}],
  ['dinner','h',2.6,'We find electricity so very loud.',nH],
  ['dinner','p',2.2,'The soup, sir.',nGP,{label:'soup1'}],
  ['dinner','g',2.4,'Handsome spoon.',nG,{label:'spoon1',dir:{g:{gaze:'spoonG'}}}],
  ['dinner','h',2.4,'One of very many.',nH],
  ['run',null,4.4,'',cam(640,360,1),{label:'run1'}],
  ['sink','b',2.8,"Give it here. Don't drop it, it's the family.",kB,{label:'sink'}],
  ['dinner2','h',2.4,'Cecily plays the harp.',nH,{label:'harp'}],
  ['dinner2','c',2,'We sold the harp.',nC],
  ['dinner2','h',2.6,'She plays it from memory.',nHC,{dir:{h:{gaze:'g'}}}],
  ['dinner2','g',2.6,'Is that the same spoon, Lady Teasel?',nG,{label:'same'}],
  ['dinner2','h',2.6,'Its twin. They are devoted.',nH],
  ['dinner2','p',2.2,'The second soup, sir.',nGP],
  ['dinner2','g',2.2,"It's mostly water.",nG],
  ['dinner2','p',1.8,'It is a consommé, sir.',nP],
  ['run',null,3.4,'',cam(640,360,1.12),{label:'run2'}],
  ['alfieCut','a',3.6,'Fifty-two stairs. Twelve trips. No wages.',cam(640,360,1,640,360,1.06),{label:'alfieCut'}],
  ['alfieCut','a',2.6,'I love this house. I cannot think why.',cam(640,362,1.14)],
  ['dinner3','g',3,'Forgive me. I collect silver with this crest.',nG,{label:'collect',perf:{g:'present'}}],
  ['dinner3','g',3.2,'A pawnbroker in town sells me one every Friday.',nG],
  ['dinner3','g',2.6,"I've thirty-five at home.",nCG,{label:'thirtyfive'}],
  ['dinner3',null,2.2,'',nW,{label:'freeze'}],
  ['dinner3','h',2,'Pardew?',nH,{label:'pardewQ'}],
  ['dinner3','p',1.8,'Being polished, my lady.',nP],
  ['ticket',null,4,'',cam(640,360,1,640,350,1.14),{label:'ticket'}]
];
const act3=[
  ['dinner3','h',2.4,'You pawned my spoons?',nH,{label:'pawned',dir:{h:{emotion:'angry'}}}],
  ['dinner3','p',3.2,'To pay your staff, my lady. You had stopped.',nP],
  ['dinner3','h',3.4,'I had not! I gave you my pearls for their wages.',nH,{perf:{h:'argue'}}],
  ['dinner3','p',2.8,'The pearls were paste, my lady.',nP],
  ['dinner3','h',2.4,'...Were they? How long?',nH,{dir:{h:{emotion:'shy'}}}],
  ['dinner3','p',2.6,'Since his late lordship, and the whist.',nP],
  ['all','b',3,'And the coal was me, my lady. While we’re at it.',one(440),{label:'all'}],
  ['all','a',2.6,"And I've been doing it for nothing.",one(640)],
  ['all','h',3,'You knew? All of you? All this time?',pair(300),{dir:{h:{emotion:'nervous'}}}],
  ['all','b',2.8,'There’s a bucket in the drawing room, ma’am.',one(440)],
  ['look','g',2.8,'Mrs. Bunce? Cook Bunce?',one(820),{label:'look'}],
  ['look',null,2,'',one(440),{dir:{b:{gaze:'g',emotion:'suspicious'}}}],
  ['look','b',3,'...Little Herbie? Who licked the jam spoons?',one(440),{label:'herbie'}],
  ['look','g',3.6,'I was born in your scullery. I only wanted to eat upstairs once.',cam(820,384,1.65,820,382,1.75),{label:'born',dir:{g:{emotion:'shy'}}}],
  ['look','b',2.6,"And they've given you water.",pair(630)],
  ['offer','g',3.4,'Lady Teasel, I came to ask for your daughter.',one(800),{label:'offer'}],
  ['offer','c',2,'No, thank you.',one(520)],
  ['offer','c',3.4,'But the east wing is to let. Ninety pounds a quarter.',one(520),{label:'let',perf:{c:'present'}}],
  ['offer','g',2,'Has it a ceiling?',one(800)],
  ['offer','c',1.8,'Most of one.',one(520)],
  ['offer','g',2.2,'Done. Spoons included.',pair(660),{label:'done',perf:{g:'celebrate'}}],
  ['offer','h',2.4,'A lodger. In this family.',one(280),{dir:{h:{emotion:'nervous'}}}],
  ['offer','c',2.6,'A tenant, Mama. They pay.',one(520)],
  ['offer','h',3,'...Show me these accounts, Cecily.',pair(400),{label:'show',dir:{h:{emotion:'warm'}}}]
];
const tag=[
  ['late',null,3.4,'',cam(640,366,1.05,610,376,1.25),{label:'late'}],
  ['late','p',2.8,'A paper, Miss Cecily. From the back of the ledger.',pair(470),{label:'paper'}],
  ['iou',null,5.4,'',cam(640,360,1,640,350,1.16),{label:'iou'}],
  ['late','c',2.6,'Mrs. Bunce... do you own the east wing?',one(330)],
  ['closeB',null,2.6,'',CU,{label:'stare'}],
  ['closeB','b',3,"I didn't like to mention it.",cam(640,326,1.36,640,324,1.4),{label:'mention'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,58],[act1,68],[act2,77],[act3,73],[tag,24]];

function scenes(at){
  const K=()=>[put('b',330,700,1.02,{z:500}),put('p',610,700,1.04,{z:501}),put('a',900,700,.98,{z:502})];
  const bench=prop('worktable',W.workTable(),420,704,800,{scale:.9});
  const potP=prop('pot',W.pot(),230,548,820);
  const one_=prop('spoonP',W.spoon(),74,-196,830,{ownerId:'p'});
  const kitchen=(id,name,extra=[])=>({id,name,...dusk,backdrop:W.kitchen(),placements:K(),props:[bench,potP,...extra]});
  const parlour={id:'parlour',name:'The drawing room',...day,backdrop:W.drawing(),placements:[put('h',400,702,1.05,{z:500}),put('c',670,704,1.02,{z:501}),put('a',930,704,.98,{z:502,path:[{at:at.gram-1.6,x:1420,y:704},{at:at.gram,x:930,y:704}]})],
    props:[prop('tray',W.tray(),-84,-190,830,{ownerId:'a'})]};
  const diners=()=>[put('h',260,700,1.03,{z:500}),put('c',490,702,1,{z:501}),put('g',800,698,1.03,{z:502}),put('p',1080,700,1.02,{z:503})];
  const spread=()=>[prop('longtable',W.longTable(),620,704,800),prop('candle',W.candle(),645,520,820),prop('bowlH',W.bowl(),300,522,830),prop('bowlC',W.bowl(),500,522,831),prop('bowlG',W.bowl(),790,522,832)];
  const spoonG=(o={})=>prop('spoonG',W.spoon(),70,-200,840,{ownerId:'g',...o});
  const dinner=(id,name,extra=[])=>({id,name,...night,backdrop:W.dining(),placements:diners(),props:[...spread(),...extra]});
  const insert=(id,name,back)=>({id,name,...dusk,backdrop:back,placements:[],props:[]});
  return [
    {id:'ext',name:'Teasel Hall',...dusk,backdrop:W.front(),placements:[],props:[]},
    insert('drawer','The silver drawer',W.canteen()),
    kitchen('kitchen','Below stairs',[one_]),
    parlour,
    insert('telegram','The telegram',W.card([['TELEGRAM',34,'#6e2430'],['ARRIVING TONIGHT FOR DINNER  STOP',36],['SO LOOKING FORWARD TO THE',36],['FAMOUS TEASEL SILVER  STOP',36,'#6e2430'],['GORRINGE',36]])),
    insert('title','Title card',W.title()),
    ...[['P','p',W.kitchen()],['H','h',W.drawing()],['C','c',W.drawing()],['B','b',W.kitchen()]].map(([k,a,back])=>({id:'close'+k,name:'Close',...dusk,backdrop:back,placements:[put(a,640,1130,2.4,{z:500})],props:[]})),
    kitchen('plan','The plan',[one_]),
    kitchen('cook','The menu',[one_]),
    dinner('dinner','Dinner is served',[spoonG({start:at.soup1}),prop('tureen',W.tureen(),960,522,845,{start:at.soup1})]),
    {id:'run',name:'The back stairs',...night,backdrop:W.stairs(),placements:[put('a',260,672,.98,{z:500,path:[
      {at:at.run1,x:980,y:516},{at:at.run1+4,x:240,y:672},{at:at.run2,x:240,y:672},{at:at.run2+3,x:980,y:516}]})],props:[prop('spoonR',W.spoon(),74,-196,830,{ownerId:'a'})]},
    {id:'sink',name:'The sink',...dusk,backdrop:W.kitchen(),placements:[put('b',380,700,1.04,{z:500}),put('a',640,704,.98,{z:501})],props:[bench,potP,prop('spoonB',W.spoon(),74,-196,830,{ownerId:'b'})]},
    dinner('dinner2','The second soup',[spoonG(),prop('tureen',W.tureen(),960,522,845)]),
    {id:'alfieCut',name:'Alfie, on the stairs',...dusk,backdrop:W.stairs(),placements:[put('a',640,850,1.5,{z:500})],props:[]},
    dinner('dinner3','The crest',[spoonG()]),
    insert('ticket','The tickets',W.card([['A. NIBLETT, PAWNBROKER',32,'#6e2430'],['One silver spoon, crest of Teasel',34],['Lent: 12 shillings',34],['For: hall boy, one week (part)',34],['Signed: PARDEW   (ticket 35 of 35)',30,'#6e2430']])),
    {id:'all',name:'Everyone comes up',...night,backdrop:W.dining(),placements:[put('h',230,700,1.03,{z:500}),put('b',440,702,1.02,{z:501}),put('a',640,704,.98,{z:502}),put('p',900,700,1.02,{z:503})],props:[]},
    {id:'look',name:'The scullery boy',...night,backdrop:W.dining(),placements:[put('b',440,702,1.02,{z:501}),put('g',820,698,1.03,{z:502})],props:[prop('candle',W.candle(),630,520,820),prop('longtable',W.longTable(),620,704,800)]},
    {id:'offer',name:'The offer',...night,backdrop:W.dining(),placements:[put('h',280,700,1.03,{z:500}),put('c',520,702,1,{z:501}),put('g',800,698,1.03,{z:502}),put('p',1080,700,1.02,{z:503})],props:[prop('book',W.accounts(),-68,-178,830,{ownerId:'c',start:at.let})]},
    {id:'late',name:'The kitchen, late',...night,backdrop:W.kitchen(),placements:[put('c',330,702,1,{z:500}),put('p',610,700,1.04,{z:501}),put('b',880,700,1.02,{z:502})],
      props:[prop('book',W.accounts(),-68,-178,830,{ownerId:'c'}),prop('paper',W.note(),-84,-205,830,{ownerId:'p',start:at.paper})]},
    insert('iou','The note of hand',W.card([['I.O.U.',60,'#6e2430'],['Lost at whist to my cook, Mrs. Bunce:',36],['THE EAST WING.',54],['(best of five)',30],['Teasel,  4th May 1911',32]])),
    {id:'black',name:'Cut to black',...night,backdrop:black(),placements:[],props:[]}
  ];
}
const sp=id=>({handTarget:grip(id,'right',[0,30])});
const book={handTarget:grip('book','left',[0,20])};
const looks={
  closeP:{p:{gaze:'camera'}},closeH:{h:{gaze:'camera'}},closeC:{c:{gaze:'camera',emotion:'confident'}},closeB:{b:{gaze:'camera',emotion:'shy'}},
  kitchen:{p:{gaze:'b',...sp('spoonP')},b:{gaze:'p',emotion:'suspicious'},a:{gaze:'p'}},
  parlour:{h:{gaze:'c'},c:{gaze:'h'},a:{gaze:'h',handTarget:grip('tray','left',[0,0])}},
  plan:{p:{gaze:'a',emotion:'confident',...sp('spoonP')},a:{gaze:'p'},b:{gaze:'p'}},
  cook:{p:{gaze:'b',...sp('spoonP')},b:{gaze:'p',emotion:'impatient'},a:{gaze:'b'}},
  dinner:{h:{gaze:'g'},c:{gaze:'g',emotion:'deadpan'},g:{gaze:'h',...sp('spoonG')},p:{gaze:'g'}},
  dinner2:{h:{gaze:'c',emotion:'nervous'},c:{gaze:'h',emotion:'deadpan'},g:{gaze:'h',emotion:'suspicious',...sp('spoonG')},p:{gaze:'g'}},
  run:{a:{gaze:'none',emotion:'exhausted',...sp('spoonR')}},
  sink:{b:{gaze:'a',...sp('spoonB')},a:{gaze:'b',emotion:'exhausted'}},
  alfieCut:{a:{gaze:'camera',emotion:'exhausted'}},
  dinner3:{h:{gaze:'p',emotion:'nervous'},c:{gaze:'g'},g:{gaze:'h',emotion:'warm',...sp('spoonG')},p:{gaze:'h'}},
  all:{h:{gaze:'b'},b:{gaze:'h',emotion:'warm'},a:{gaze:'h'},p:{gaze:'h'}},
  look:{b:{gaze:'g'},g:{gaze:'b'}},
  offer:{h:{gaze:'c'},c:{gaze:'g',emotion:'confident',...book},g:{gaze:'c'},p:{gaze:'c'}},
  late:{c:{gaze:'p',...book},p:{gaze:'c',handTarget:grip('paper','left',[0,10])},b:{gaze:'c',emotion:'shy'}}
};

const make=()=>show.build({
  number:1,name:'One Spoon',brief:'A rich guest expects the family silver. There is one spoon.',acts,scenes,looks,
  overlays:at=>[
    {type:'lower-third',start:at.ext+.3,duration:2.9,title:'Teasel Hall',detail:'Autumn, 1913'},
    {type:'lower-third',start:at.run1+.4,duration:3,title:'The back stairs',detail:'Fifty-two of them'},
    {type:'lower-third',start:at.late+.3,duration:2.8,title:'Midnight',detail:'Below stairs'}
  ],
  sound(at,{q,bed}){
    bed('wind_breeze',0,at.one,.7);bed('amb_studio_room',at.one,at.title,.7);
    bed('music_warm_pad',0,at.one+3,.8,'music',{fadeOut:.5});q('drawer_open',at.drawer,{gain:.4});
    bed('music_mystery_pizzicato',at.one+3,at.telegram,.8,'music',{fadeOut:.2});
    q('door_open_creak',at.gram-1.4,{gain:.35});q('paper_rustle',at.telegram,{gain:.45});q('music_suspense_stab',at.tonight+1.4,{kind:'music',gain:.35});
    q('music_fanfare_short',at.title+.2,{kind:'music',gain:.55});bed('amb_studio_room',at.title,at.dinner,.7);
    bed('music_mystery_pizzicato',at.title+3,at.whist,.75,'music',{fadeOut:.2});
    bed('amb_kitchen_room',at.plan,at.dinner,.5);q('pot_clatter',at.menu,{gain:.35});bed('music_warm_pad',at.whist,at.dinner,.55,'music',{fadeOut:.3});
    bed('amb_banquet_hall',at.dinner,at.run1,.35);bed('music_warm_pad',at.dinner,at.spoon1,.7,'music',{fadeOut:.2});
    q('plate_clink',at.soup1+.3,{gain:.5});bed('music_mystery_pizzicato',at.spoon1,at.run1,.55,'music',{fadeOut:.1});
    bed('music_suspense_pulse',at.run1,at.sink,.85,'music');for(let i=0;i<9;i++)q('footstep_stairs',at.run1+.2+i*.4,{gain:.4});
    q('water_splash',at.sink+.2,{gain:.3});bed('amb_studio_room',at.sink,at.black,.7);
    bed('music_mystery_pizzicato',at.sink,at.run2,.75,'music',{fadeOut:.2});
    bed('music_suspense_pulse',at.run2,at.alfieCut,.85,'music',{fadeOut:.2});for(let i=0;i<7;i++)q('footstep_stairs',at.run2+.2+i*.4,{gain:.4});
    bed('music_warm_pad',at.alfieCut,at.collect,.6,'music',{fadeOut:.3});
    bed('music_suspense_pulse',at.collect,at.freeze,.55,'music',{fadeOut:.1});q('music_suspense_stab',at.thirtyfive+1.6,{kind:'music',gain:.4});
    q('cup_set_down',at.pardewQ,{gain:.35});q('paper_rustle',at.ticket,{gain:.45});bed('music_mystery_pizzicato',at.ticket,at.look,.6,'music',{fadeOut:.2});
    bed('music_warm_pad',at.look,at.offer,.8,'music',{fadeOut:.3});bed('music_mystery_pizzicato',at.offer,at.done,.65,'music',{fadeOut:.1});
    q('glass_clink',at.done+.2,{gain:.45});bed('music_warm_pad',at.done,at.iou,.7,'music',{fadeOut:.2});
    q('paper_rustle',at.paper,{gain:.4});bed('music_suspense_pulse',at.iou,at.stare,.55,'music',{fadeOut:.1});
    q('music_comedy_punctuation',at.blackEnd-2.6,{kind:'music',gain:.6});
  }
});
export default make;
