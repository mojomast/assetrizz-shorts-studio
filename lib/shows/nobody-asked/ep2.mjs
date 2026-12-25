// NOBODY ASKED, episode two: "The Sponsor". Rent is due, and only one company in
// the city wants to reach a single listener.
import {show} from './world.mjs';
import * as W from './world.mjs';
import * as X from './ep2-art.mjs';
import {cam,prop,put,shake,day,dusk,night,grip,rig} from '../kit.mjs';

const WIDE=cam(640,360,1),TWO=cam(640,384,1.5),K=cam(500,384,1.75),M=cam(780,384,1.75),B=cam(366,384,1.75),DN=cam(914,384,1.75),CT=cam(640,330,1.25,640,326,1.36);
const holding=id=>grip(id,'left',[0,34]);
const cold=[
  ['studio','m',2.2,"And we're back.",cam(640,360,1,640,362,1.08),{label:'open',dir:{m:{gaze:'camera'}}}],
  ['studio','b',2,"You didn't go anywhere.",B,{dir:{m:{gaze:'b'}}}],
  ['studio','k',2.8,"It's time for 'Is It Damp?' (jingle)",K,{label:'jingle',perf:{k:'dance'},dir:{k:{gaze:'camera',handTarget:undefined}}}],
  ['studio','k',1.9,'This week: a towel.',K,{label:'towel'}],
  ['studio',null,1.9,'',TWO,{label:'feel',dir:{m:{gaze:'flannel'},k:{gaze:'flannel'}}}],
  ['studio','k',1.4,'Damp.',K,{dir:{k:{gaze:'camera',emotion:'confident'}}}],
  ['studio','m',1.6,'Powerful.',M,{dir:{m:{gaze:'camera',emotion:'warm'}}}],
  ['bill','m',2.4,'And we have a surprise guest!',cam(660,360,1.03),{label:'bill',perf:{m:'present'}}],
  ['bill','p',1.7,'You have a bill.',DN,{label:'bill2'}],
  ['bill','k',2,'Tell us about your journey.',K],
  ['bill','p',2,'I came down the stairs.',DN],
  ['bill','m',2.3,'And what did the stairs teach you?',M,{perf:{m:'think'}}],
  ['bill','p',1.7,'Rent is Friday.',cam(914,382,1.8)],
  ['rent',null,2.6,'',cam(640,360,1.05,640,356,1.18),{label:'rent'}],
  ['broke','m',1.6,'What have we got?',TWO,{label:'broke'}],
  ['broke','k',2.6,'Nineteen dryer tokens and a button.',cam(500,432,1.7)],
  ['broke','b',1.7,'Those are my wages.',B],
  ['broke','k',1.6,"The button's ours.",K],
  ['broke','m',3.2,'We need a sponsor. I wrote to forty companies.',M],
  ['broke','b',1.8,'Thirty-eight said no.',B],
  ['broke','b',2.4,"A funeral home said 'not yet'.",cam(366,382,1.8)],
  ['broke','m',1.6,'And the last one?',TWO,{dir:{m:{gaze:'b'},k:{gaze:'b'}}}],
  ['cue',null,2.8,'',cam(640,360,1,640,366,1.12),{label:'cue'}],
  ['title',null,4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const sMK=cam(450,384,1.6),sD=cam(880,384,1.7);
const act1=[
  ['shop',null,2,'',cam(640,360,1,660,364,1.1),{label:'shop'}],
  ['shop','d',2.8,"Consolidated Gravel. We're under everything.",sD],
  ['shop','k',1.4,'Everything?',sMK],
  ['shop','d',2.6,'Roads. Railways. You.',sD],
  ['shop',null,1.9,'',cam(640,414,1.16),{label:'floor',dir:{m:{gaze:'sock'},k:{gaze:'sock'}},perf:{m:'suspicious',k:'suspicious'}}],
  ['shop','d',3.4,"We're trying to reach people who are standing on something.",cam(860,384,1.5,870,384,1.7)],
  ['shop','k',1.7,"That's our listener!",sMK,{perf:{k:'celebrate'}}],
  ['shop','d',1.7,'How many listeners?',sD],
  ['shop','m',2,"We don't discuss figures.",sMK,{perf:{m:'arms-folded'}}],
  ['shop','k',1.2,'One.',sMK,{label:'one',perf:{m:'arms-folded'}}],
  ['shop','d',2.6,'One more than our last podcast.',sD],
  ['shop','d',4.2,'Four hundred a week. You mention gravel once. Tastefully.',cam(660,380,1.25,680,382,1.35)],
  ['onair','m',3.4,'This episode is brought to you by Consolidated Gravel.',cam(640,360,1,600,370,1.25),{label:'onair',dir:{m:{gaze:'camera'}}}],
  ['onair','k',1.8,"It's under everything.",K,{dir:{k:{gaze:'camera'}}}],
  ['onair','m',3.2,'Do you own a driveway? Is it too quiet?',M,{dir:{m:{gaze:'camera',emotion:'suspicious'}}}],
  ['onair','k',3,"Gravel. It's a boulder that learned to share.",K,{dir:{k:{gaze:'camera',emotion:'warm'}}}],
  ['onair',null,1.8,'',DN,{label:'moved',perf:{d:'shy'},dir:{d:{emotion:'warm',gaze:'k'}}}],
  ['onair','d',1.7,'We have a note.',DN],
  ['memo1',null,2.4,'',cam(640,360,1.02,640,372,1.16),{label:'memo1'}],
  ['cutB','b',3.8,"I'm paid in dryer tokens. I have never been so dry.",cam(760,380,1.05,790,374,1.3),{label:'cutB'}],
  ['cutB',null,1.8,'',cam(800,362,1.6)]
];
const cMK=cam(640,384,1.45),pMK=cam(412,384,1.7),pD=cam(560,384,1.7),pB=cam(865,384,1.72);
const act2=[
  ['take','m',3.2,"Welcome back to 'Gravel Presents: Nobody Asked'.",cam(640,360,1,640,362,1.1),{label:'take',dir:{m:{gaze:'camera'}}}],
  ['take','k',2.4,"'Is It Damp?' (jingle)",K,{perf:{k:'dance'},dir:{k:{gaze:'camera',handTarget:undefined}}}],
  ['take','k',2.3,"It's gravel. It's never damp.",K,{label:'gravel1',dir:{k:{gaze:'camera',handTarget:holding('stone')}}}],
  ['memo9',null,2.2,'',cam(640,360,1.02,640,372,1.12),{label:'memo9'}],
  ['take','k',2.8,'Traffic is moving well. On gravel.',TWO,{label:'traffic',dir:{k:{gaze:'camera'},m:{gaze:'k'}}}],
  ['take','m',2.2,"Folks, it's basically rocks.",M,{dir:{m:{gaze:'camera',emotion:'warm'}}}],
  ['take','d',2.4,'Rocks is a different company.',cam(914,382,1.8),{label:'rocks'}],
  ['take',null,1.7,'',TWO,{dir:{m:{gaze:'d',emotion:'nervous'},k:{gaze:'d',emotion:'nervous'}}}],
  ['memo23',null,2.8,'',cam(640,360,1.02,640,372,1.12),{label:'memo23'}],
  ['take','d',2.4,'Smaller words. More of them.',DN,{label:'smaller'}],
  ['take','k',3.6,'Hi. It is I. I am he. He is me. Kyle.',K,{dir:{k:{gaze:'camera',emotion:'nervous'}}}],
  ['take','d',1.5,'Beautiful.',DN,{perf:{d:'shy'},dir:{d:{emotion:'warm',gaze:'k'}}}],
  ['crunch',null,3.4,'',cam(640,360,1,640,376,1.1),{label:'crunch'}],
  ['crunch','k',2,'How long do we do this for?',cMK,{label:'how'}],
  ['crunch','d',1.6,'Until it settles.',cam(914,384,1.7)],
  ['crunch',null,2.4,'',shake(640,372,1.08,11),{label:'shake',perf:{m:'flail',k:'flail',d:'arms-folded',b:'nervous'},dir:{m:{gaze:'k',emotion:'nervous'},k:{gaze:'m',emotion:'nervous'}}}],
  ['crunch','d',1.7,'There we are.',cam(914,384,1.7),{label:'settled',perf:{m:'concerned',k:'concerned'}}],
  ['cutD','d',2.2,'My husband is in sand.',cam(760,380,1.05,790,374,1.25),{label:'cutD'}],
  ['cutD',null,1.6,'',cam(800,364,1.5)],
  ['cutD','d',2,"We don't discuss it.",cam(800,362,1.65)],
  ['take','d',3.2,"That'll be your free sample. Four tonnes.",cam(700,364,1.1,800,376,1.35),{label:'horn',dir:{m:{gaze:'d'},k:{gaze:'d'}}}],
  ['truck',null,4.4,'',cam(640,360,1,680,366,1.08),{label:'truck'}],
  ['street','m',2,"It's blocking the door.",cam(600,370,1.18),{label:'street'}],
  ['street','d',3.4,"We're under everything. Occasionally we're in front.",pD],
  ['street','k',2.3,'What does the FULL size look like?',pMK],
  ['street','d',2.2,'Have you been to Belgium?',cam(560,382,1.78)],
  ['street','b',2.4,"There's a message from the listener.",pB,{label:'msg',dir:{m:{gaze:'b'},k:{gaze:'b'},d:{gaze:'b'}}}],
  ['street','m',1.8,'The listener WROTE?',pMK,{perf:{m:'surprised'},dir:{m:{gaze:'b'},k:{gaze:'b'}}}],
  ['street','b',1.6,'Three words.',pB],
  ['street','k',1.6,"'I love you.'",pMK,{dir:{m:{gaze:'k'},k:{gaze:'b',emotion:'warm'}}}],
  ['street','m',2,"'Never stop talking.'",pMK,{dir:{m:{gaze:'b',emotion:'warm'},k:{gaze:'m'}}}],
  ['note',null,3.4,'',cam(640,360,1.02,640,352,1.2),{label:'note'}],
  ['street',null,2.1,'',pMK,{label:'ouch',perf:{m:'deadpan',k:'deadpan'},dir:{m:{gaze:'pile',emotion:'shy'},k:{gaze:'pile',emotion:'shy'}}}]
];
const act3=[
  ['choice','d',2.8,'One complaint. Out of how many?',cam(700,364,1.08,820,376,1.35),{label:'choice'}],
  ['choice','k',1.4,'One.',K],
  ['choice','d',3.2,"We're prepared to double it. Eight hundred a week.",DN],
  ['choice','d',2.1,"We'd only change the name.",cam(914,382,1.8)],
  ['poster',null,3,'',cam(640,360,1,640,396,1.12),{label:'poster'}],
  ['choice','k',1.8,'And where would WE be?',TWO,{label:'where'}],
  ['choice','d',1.6,'Under it.',DN],
  ['choice','m',3.4,"It's the rent, Kyle. And Bex would get real money.",cam(700,384,1.5),{dir:{m:{gaze:'k'},k:{gaze:'m'}}}],
  ['choice','b',2.4,"I've heard good things about money.",B],
  ['closeK','k',5.2,'Somebody picked us, Matt. Out of everything there is. And we read them a brochure.',CT,{label:'closeK'}],
  ['closeM','m',3.8,'They could have just switched off. They wrote us a note.',CT,{label:'closeM'}],
  ['choice',null,1.8,'',TWO,{label:'look',dir:{m:{gaze:'k',emotion:'warm'},k:{gaze:'m',emotion:'warm'}},perf:{m:'nod',k:'nod'}}],
  ['clean','m',3,'This episode is brought to you by...',cam(640,360,1,620,366,1.18),{label:'clean',dir:{m:{gaze:'camera'}}}],
  ['clean',null,1.8,'',DN,{label:'wait'}],
  ['clean','m',1.7,'...nobody.',M,{label:'nobody',dir:{m:{gaze:'camera',emotion:'warm'}}}],
  ['clean','k',1.8,'For somebody.',K,{dir:{k:{gaze:'camera',emotion:'warm'}}}],
  ['clean','k',2.7,"And now, by request: 'Is It Damp?'",TWO,{label:'request',dir:{k:{gaze:'camera'}}}],
  ['clean','k',2,"...It's damp.",K,{label:'damp'}],
  ['clean','m',2,'...Powerful.',M,{perf:{m:'shy'},dir:{m:{gaze:'damp-sock',emotion:'shy'}}}],
  ['clean','d',2.2,"That's a breach of contract.",DN,{label:'breach'}],
  ['clean','d',3,'It was also nice to hear about a sock.',cam(914,382,1.8),{dir:{d:{emotion:'warm',gaze:'k'}}}],
  ['clean','k',2,'Do you want your gravel back?',K,{dir:{k:{gaze:'d'}}}],
  ['clean','d',1.6,'I have gravel.',DN],
  ['clean','k',1.4,'Nobody asked.',TWO,{label:'signoff',dir:{m:{gaze:'k'},k:{gaze:'camera'}}}],
  ['clean','m',1.7,'We told you anyway.',TWO,{dir:{m:{gaze:'camera'},k:{gaze:'m'}}}],
  ['count',null,2.2,'',cam(640,360,1.02,640,350,1.14),{label:'count'}],
  ['friday','p',1.6,"It's Friday.",cam(600,370,1.12),{label:'friday'}],
  ['friday','m',2.5,'We have nineteen tokens, a button...',cam(410,384,1.56)],
  ['friday','k',2,'...and four tonnes of gravel.',cam(410,384,1.56),{perf:{k:'present'}}],
  ['friday',null,2,'',cam(740,376,1.3,770,376,1.4),{label:'looks',dir:{p:{gaze:'pile'},m:{gaze:'p'},k:{gaze:'p'}}}],
  ['friday','p',2.1,'That is too much gravel.',cam(640,384,1.72),{dir:{p:{gaze:'pile'}}}],
  ['friday','m',2.2,"That's what our listener said.",cam(410,384,1.56)],
  ['friday','p',1.6,'Smart person.',cam(640,384,1.72)],
  ['friday','p',1.8,'...What kind?',cam(640,382,1.78),{label:'kind',dir:{p:{gaze:'pile'}}}]
];
const tag=[
  ['yard',null,3.8,'',cam(640,360,1),{label:'yard'}],
  ['yard',null,5.4,'',cam(700,372,1.2,820,384,1.35),{label:'walk'}],
  ['paid',null,3,'',cam(640,360,1.05,640,356,1.16),{label:'paid'}],
  ['drum',null,3.4,'',cam(640,360,1,640,360,1.12),{label:'drum'}],
  ['leak',null,3.4,'',cam(640,360,1.02,672,368,1.08),{label:'leak'}],
  ['gord',null,3.4,'',cam(640,360,1.02,650,384,1.16),{label:'gord'}],
  ['black',null,2,'',WIDE,{label:'black'}]
];
const acts=[[cold,53],[act1,57],[act2,84],[act3,80],[tag,26]];

const marching=[[0,[30,-130],[30,-50],-2,[0,0],[6,-72]],[.5,[-30,-50],[-30,-130],2,[-6,-72],[0,0]],[1,[30,-130],[30,-50],-2,[0,0],[6,-72]]];
const extraMotions=[{id:'march',name:'Marching in gravel',duration:.92,loop:true,keys:marching.map(([at,l,r,h,la,ra])=>({at,left_wrist:l,right_wrist:r,head_angle:h,left_ankle:la,right_ankle:ra}))}];

const cans=['m','k'].map(id=>prop('cans-'+id,X.lowered(W.headphones(id==='m'?'#ff7ab8':'#8fe0ff'),38),0,-376,id==='m'?502:503,{ownerId:id,scale:.82}));
const hats=['m','k'].map(id=>prop('hat-'+id,X.hat(),0,-372,id==='m'?504:505,{ownerId:id,scale:.9}));
const set=[prop('desk',W.desk(),640,704,800),prop('mic1',W.mic(),592,530,820),prop('mic2',W.mic(),688,530,821)];
const hosts=[put('k',500,702,1.02,{z:501}),put('m',780,700,1.02,{z:500})];
const bex=put('b',130,704,1,{z:900}),denise=put('d',1150,704,1.02,{z:900});
const card=(rows,o={})=>prop('cuecard',X.cueCard(rows),0,-258,930,{ownerId:'b',scale:.84,...o});
const dHat=prop('hat-d',X.hat(),0,-372,935,{ownerId:'d',scale:.9}),dClip=prop('clip',X.clip(),-46,-262,936,{ownerId:'d',scale:.86});

function scenes(at){
  const gravelled=[prop('banner',X.banner(),640,150,20),prop('sackA',X.sack(),300,704,860,{scale:.82}),prop('sackB',X.sack(),1010,704,861,{scale:.78,flip:false}),prop('bowl',X.bowl(),640,532,822,{scale:.95})];
  const t=at.truck,q=at.shake,w=at.walk,rattle=(x,y)=>Array.from({length:26},(_,i)=>({at:at.leak+.05+i*.1,x:x+(i%2?7:-7),y:y-(i%3)*3}));
  return [
    {id:'studio',name:'Back room',...dusk,backdrop:W.studio(),placements:[...hosts,bex],props:[...set,...cans,card([['SOUND',30],['ALIVE',30]]),prop('flannel',X.flannel(),-96,-236,830,{ownerId:'k',start:at.towel})]},
    {id:'bill',name:'A surprise guest',...dusk,backdrop:W.studio(),placements:[...hosts,bex,put('p',1256,704,1,{z:900,path:[{at:at.bill+1.3,x:1140,y:704}]})],props:[...set,...cans,card([['GUEST?',34]])]},
    {id:'rent',name:'The rent',...day,backdrop:X.pad([['RENT.',88],['FRIDAY.',88],['ALL OF IT.',64]]),placements:[],props:[]},
    {id:'broke',name:'Accounts',...dusk,backdrop:W.studio(),placements:[...hosts,bex],props:[...set,...cans,card([['BUDGET',32]]),prop('coins',X.tokens(),500,532,822,{scale:1.1})]},
    {id:'cue',name:'The last one',...dusk,backdrop:W.studio(),placements:[put('b',640,812,1.7,{z:500})],props:[prop('blank',X.cueCard([],300,140),0,-206,520,{ownerId:'b',end:at.cue+.85}),prop('reveal',X.cueCard([['GRAVEL.',66]],300,140),0,-206,521,{ownerId:'b',start:at.cue+.85})]},
    {id:'title',name:'Title card',...day,backdrop:W.title('Episode two: The Sponsor'),placements:[],props:[]},
    {id:'shop',name:'The shop floor',...day,backdrop:W.laundromat({night:false}),placements:[put('m',370,700,1.02,{z:700}),put('k',520,704,1.02,{z:701}),put('d',880,702,1.03,{z:700})],props:[{...dHat,z:735},{...dClip,z:736},prop('sock',X.sock(),690,694,600),prop('basket',W.basket(),180,700,690,{scale:1.1})]},
    {id:'onair',name:'Tastefully',...dusk,backdrop:W.studio(),placements:[...hosts,bex,denise],props:[...set,...cans,dHat,dClip,card([['ONCE.',38]]),prop('dish',X.dish(),640,532,822,{scale:1.3})]},
    {id:'memo1',name:'Note 1',...day,backdrop:X.memo(1,[['Twice.',96]]),placements:[],props:[]},
    {id:'cutB',name:'Documentary corner: Bex',...day,backdrop:X.corner(),placements:[put('b',800,830,1.42)],props:[]},
    {id:'take',name:'Gravel Presents',...dusk,backdrop:W.studio(),placements:[...hosts,bex,denise],props:[...set,...cans,...hats,...gravelled,dHat,dClip,card([['MORE',32],['GRAVEL',32]]),prop('stone',X.rockInHand(),-96,-236,830,{ownerId:'k',start:at.gravel1,end:at.gravel1End})]},
    {id:'memo9',name:'Note 9',...day,backdrop:X.memo(9,[['Less damp.',84]]),placements:[],props:[]},
    {id:'memo23',name:'Note 23',...day,backdrop:X.memo(23,[['Could Kyle be',58],['more granular?',58]]),placements:[],props:[]},
    {id:'crunch',name:'The crunch',...dusk,backdrop:W.studio(),placements:[put('k',440,664,1.02,{z:501}),put('m',830,664,1.02,{z:500}),bex,denise],
      props:[prop('banner',X.banner(),640,150,20),...cans,...hats,dHat,dClip,card([['WALK.',38]]),prop('bedA',X.bed(),440,674,700),prop('bedB',X.bed(),830,674,701),prop('floormic',X.floorMic(),620,678,702,{scale:1.25}),prop('floormic2',X.floorMic(),652,678,703,{scale:1.25,flip:true}),
        prop('sackA',X.sack(),276,640,450,{scale:.86,end:q+.7}),prop('sackA2',X.sack(),232,598,450,{scale:.86,rotation:84,start:q+.7}),prop('sackB',X.sack(),986,640,451,{scale:.86,end:q+1.1}),prop('sackB2',X.sack(),1036,598,451,{scale:.86,rotation:-84,start:q+1.1}),prop('spill',X.scatter(26,760),640,692,720,{start:q+.8})]},
    {id:'cutD',name:'Documentary corner: Denise',...day,backdrop:X.corner(),placements:[put('d',800,830,1.42)],props:[{...dHat,z:900}]},
    {id:'truck',name:'One free sample',...night,backdrop:W.street(),placements:[],props:[prop('lorry',X.truck(),440,692,300),prop('pour',X.pour(),704,696,310,{end:t+3.7}),prop('pile',X.pile(),850,700,320,{scale:.12,path:[{at:t+.4,x:850,y:700,scale:.12},{at:t+3.7,x:865,y:700,scale:1.25}]}),prop('dust',X.dust(),850,690,330,{scale:1.2,start:t+.7})]},
    {id:'street',name:'In front of everything',...night,backdrop:W.street(),placements:[put('m',330,700,1,{z:700}),put('k',470,704,1,{z:701}),put('d',610,702,1.01,{z:702}),put('b',865,700,1,{z:400})],props:[{...dHat,z:735},{...dClip,z:736},...hats.map((h,i)=>({...h,z:710+i})),prop('pile',X.pile(),865,704,600,{scale:1.25}),prop('spill',X.scatter(14,560),800,700,640)]},
    {id:'note',name:'The message',...day,backdrop:X.pad([['TOO',88],['MUCH',88],['GRAVEL.',88]],{pin:false,sock:true}),placements:[],props:[]},
    {id:'choice',name:'One hundred per cent',...dusk,backdrop:W.studio(),placements:[...hosts,bex,denise],props:[...set,...cans,...hats,...gravelled,dHat,dClip,card([['1 LISTENER',30]])]},
    {id:'poster',name:'The new name',...day,backdrop:X.poster(),placements:[],props:[]},
    {id:'closeK',name:'Kyle, close',...dusk,backdrop:W.studio(),placements:[put('k',640,1130,2.4,{z:700})],props:[prop('banner',X.banner(),640,150,20),{...cans[1],z:702},{...hats[1],z:704}]},
    {id:'closeM',name:'Matthew, close',...dusk,backdrop:W.studio(),placements:[put('m',640,1130,2.4,{z:700})],props:[prop('banner',X.banner(),640,150,20),{...cans[0],z:702},{...hats[0],z:704}]},
    {id:'clean',name:'Brought to you by',...dusk,backdrop:W.studio(),placements:[...hosts,bex,denise],props:[...set,...cans,dHat,dClip,card([['ON AIR',32]]),prop('hatA',X.hat(),640,528,823,{scale:.95}),prop('hatB',X.hat(),930,528,824,{scale:.95}),prop('damp-sock',X.dampSock(),-96,-236,830,{ownerId:'k',start:at.request})]},
    {id:'count',name:'Still there',...day,backdrop:W.stats(1,'listener','still here'),placements:[],props:[]},
    {id:'friday',name:'Friday',...night,backdrop:W.street(),placements:[put('m',330,700,1,{z:700}),put('k',470,704,1,{z:701}),put('p',640,702,1,{z:702})],props:[prop('pile',X.pile(),880,704,600,{scale:1.25}),prop('spill',X.scatter(14,560),820,700,640)]},
    {id:'yard',name:'The path',...day,backdrop:X.yard(),placements:[put('m',120,650,.98,{z:600}),put('k',262,654,.98,{z:601}),put('p',480,694,1,{z:900,path:[{at:at.yard+.5,x:480,y:694},{at:w+1.7,x:1000,y:694},{at:w+2.5,x:1000,y:694},{at:at.walkEnd,x:700,y:694}]})],props:[prop('shovelA',X.shovel(),84,-4,620,{ownerId:'m'}),prop('shovelB',X.shovel(),84,-4,621,{ownerId:'k'}),prop('rake',X.rake(),760,560,100,{rotation:9})]},
    {id:'paid',name:'Receipt',...day,backdrop:X.pad([['RENT.',88],['PAID.',88],['KEEP THE BUTTON.',56]]),placements:[],props:[]},
    {id:'drum',name:'Pockets',...day,backdrop:X.drum(),placements:[],props:[]},
    {id:'leak',name:'Number Four',...dusk,backdrop:W.laundromat({night:true}),placements:[put('p',430,684,1,{z:700})],props:[prop('machine',W.washerProp(),800,652,600,{scale:1.75,path:rattle(800,652)}),prop('four',X.four(),884,476,640,{path:rattle(884,476)}),prop('puddle',X.puddle(),800,656,590,{scale:.3,path:[{at:at.leak+.5,x:800,y:656,scale:.5},{at:at.leakEnd,x:780,y:664,scale:1.9}]}),prop('drip',X.lowered(X.drip(),-70),800,650,630)]},
    {id:'gord',name:"A plumber's card",...day,backdrop:X.plumber(),placements:[],props:[]},
    {id:'black',name:'Cut to black',...day,backdrop:X.black(),placements:[],props:[]}
  ];
}
const clipped={handTarget:grip('clip','left',[-10,112])};
const looks={
  studio:{m:{gaze:'k'},k:{gaze:'m',handTarget:holding('flannel')},b:{gaze:'m'}},
  bill:{m:{gaze:'p'},k:{gaze:'p'},b:{gaze:'p'},p:{gaze:'k'}},
  broke:{m:{gaze:'k'},k:{gaze:'m'},b:{gaze:'m'}},cue:{b:{gaze:'camera'}},
  shop:{m:{gaze:'d'},k:{gaze:'d'},d:{gaze:'k',...clipped}},
  onair:{m:{gaze:'k'},k:{gaze:'m'},b:{gaze:'m'},d:{gaze:'m',...clipped}},cutB:{b:{gaze:'camera'}},
  take:{m:{gaze:'k'},k:{gaze:'m'},b:{gaze:'m'},d:{gaze:'k',...clipped}},
  crunch:{m:{gaze:'k'},k:{gaze:'d',emotion:'nervous'},b:{gaze:'k'},d:{gaze:'k',...clipped}},cutD:{d:{gaze:'camera',emotion:'deadpan'}},
  street:{m:{gaze:'pile'},k:{gaze:'d'},d:{gaze:'k',...clipped},b:{gaze:'k'}},
  choice:{m:{gaze:'d'},k:{gaze:'d'},b:{gaze:'m'},d:{gaze:'k',...clipped}},closeK:{k:{gaze:'camera',emotion:'shy'}},closeM:{m:{gaze:'camera',emotion:'warm'}},
  clean:{m:{gaze:'k'},k:{gaze:'m',handTarget:holding('damp-sock')},b:{gaze:'m'},d:{gaze:'m',...clipped}},
  friday:{m:{gaze:'p',emotion:'nervous'},k:{gaze:'p',emotion:'nervous'},p:{gaze:'k'}},
  yard:{m:{gaze:'p',emotion:'exhausted',handTarget:grip('shovelA','right',[0,-118])},k:{gaze:'p',emotion:'exhausted',handTarget:grip('shovelB','right',[0,-118])},p:{gaze:'none',emotion:'warm'}},
  leak:{p:{gaze:'machine',emotion:'suspicious'}}
};
const LM={m:'lean-mic',k:'lean-mic'},BC={b:'carry'};
const stance={studio:{...BC,m:'lean-mic'},bill:{...LM,...BC},broke:{...LM,...BC},cue:BC,onair:{...LM,...BC},take:{...LM,...BC},crunch:{m:'march',k:'march',...BC},choice:{...LM,...BC},clean:{...BC,m:'lean-mic'}};

const make=()=>show.build({
  number:2,name:'The Sponsor',brief:'Rent is due, one company says yes, and the show slowly fills up with gravel.',acts,scenes,looks,stance,extraMotions,
  guests:{d:{name:'Denise',emotion:'deadpan',rig:rig('0260_tall_tailored')}},
  overlays:at=>[
    {type:'lower-third',start:at.open+.3,duration:1.8,title:'Nobody Asked',detail:'Audience: one (we checked)'},
    {type:'lower-third',start:at.shop+.2,duration:1.8,title:'Consolidated Gravel',detail:'Brand Partnerships'},
    {type:'lower-third',start:at.cutB+.3,duration:3.2,title:'Producer',detail:'Five weeks, nineteen tokens, no dryer'},
    {type:'lower-third',start:at.cutD+.3,duration:3,title:'Head of Brand',detail:'Nineteen years in aggregate'}
  ],
  sound:(at,{q,bed})=>{
    // Cold open
    bed('amb_studio_room',0,at.title,.8);bed('music_mystery_pizzicato',.2,at.towel,.85,'music',{fadeOut:.1});
    q('music_comedy_punctuation',at.jingle+1.6,{kind:'music',gain:.45,duration:1.2});q('fabric_rustle',at.towel+.1,{gain:.4,duration:.9});
    q('door_open_creak',at.bill+.05,{gain:.5,duration:1.4,pan:.5});bed('music_mystery_pizzicato',at.bill2,at.rent,.75,'music',{fadeOut:.1});
    q('paper_rustle',at.rent,{gain:.55,duration:1.4});q('impact_thud',at.rent+.1,{gain:.4,duration:.7});
    bed('music_mystery_pizzicato',at.broke,at.cue-.15,.75,'music',{fadeOut:.1});q('cup_set_down',at.broke+1.9,{gain:.4,duration:.6});
    q('riser_short',at.cue-1.1,{gain:.25,duration:1.6});q('clipboard_clack',at.cue+.8,{gain:.6,duration:.5});q('music_jazz_sting',at.title,{kind:'music',gain:.65,duration:2.6});
    // The sponsor arrives
    bed('dishwasher_hum',at.titleEnd-.6,at.onair,.5);bed('music_mystery_pizzicato',at.shop+.2,at.one,.75,'music',{fadeOut:.1});q('footstep_tile',at.floor+.5,{gain:.35,duration:.42});q('footstep_tile',at.floor+1.1,{gain:.35,duration:.42});
    q('light_switch',at.one+1.4,{gain:.4,duration:.25});bed('music_mystery_pizzicato',at.one+2.5,at.onair,.7,'music');
    bed('amb_studio_room',at.onair,at.memo1,.8);bed('music_news_bed',at.onair,at.moved,.6,'music',{fadeOut:.2});q('music_romantic_swell',at.moved,{kind:'music',gain:.4,duration:3.4,fadeOut:.6});
    for(const [m,g] of [[at.memo1,.6],[at.memo9,.6],[at.memo23,.6]]){q('paper_rustle',m,{gain:.45,duration:1.4});q('clipboard_clack',m+.3,{gain:g,duration:.5})}
    bed('amb_kitchen_room',at.memo1,at.take,.8);q('microwave_ding',at.cutBEnd+.5,{gain:.25,duration:1.8});
    // Gravel Presents
    bed('amb_studio_room',at.take,at.truck,.8);bed('music_news_bed',at.take,at.gravel1,.75,'music',{fadeOut:.1});q('footstep_gravel',at.gravel1+.2,{gain:.5,duration:.42});
    bed('music_news_bed',at.traffic,at.rocks,.7,'music',{fadeOut:.1});bed('music_news_bed',at.smaller,at.crunch,.55,'music');
    bed('footstep_gravel',at.crunch+.05,at.shake,.5,'sfx',{fadeIn:.05,fadeOut:.05});
    q('truck_rev',at.shake-.1,{gain:.22,duration:2.4,fadeOut:.4});q('pot_clatter',at.shake+.3,{gain:.28,duration:1.8});q('impact_thud',at.shake+.7,{gain:.3,duration:.7,pan:-.5});q('impact_thud',at.shake+1.1,{gain:.3,duration:.7,pan:.5});q('footsteps_walk',at.shake+.9,{gain:.3,duration:1.4,fadeOut:.4});
    bed('wind_breeze',at.cutD,at.horn,.35);
    for(let i=0;i<3;i++)q('oven_timer_beep',at.horn+.2+i*.75,{gain:.3,duration:.6,pan:.6});q('truck_rev',at.horn+1.4,{gain:.2,duration:3,pan:.4});
    bed('amb_outdoor_street',at.truck,at.note,.8);q('thunder_roll',at.truck+.5,{gain:.32,duration:3.6,fadeOut:.8});q('kitchen_crash',at.truck+.8,{gain:.25,duration:2.4});bed('footstep_gravel',at.truck+.6,at.truck+3.9,.42,'sfx',{fadeOut:.4});q('impact_boom',at.truck+3.5,{gain:.25,duration:1.6,fadeOut:.5});
    bed('music_mystery_pizzicato',at.street,at.msg,.7,'music',{fadeOut:.1});bed('music_warm_pad',at.msg+1.8,at.note,.7,'music',{fadeOut:.05});
    q('paper_rustle',at.note+.05,{gain:.55,duration:1.4});bed('wind_breeze',at.note,at.choice,.7);
    // The choice
    bed('amb_studio_room',at.choice,at.count,.8);bed('music_suspense_pulse',at.choice,at.where,.4,'music',{fadeOut:.2});q('music_fanfare_short',at.poster,{kind:'music',gain:.35,duration:2.2});
    bed('music_warm_pad',at.closeK,at.wait,.8,'music');q('paper_tear',at.clean+.05,{gain:.6,duration:.7});bed('music_warm_pad',at.nobody+.6,at.breach,.75,'music',{fadeOut:.2});q('fabric_rustle',at.request+.1,{gain:.4,duration:.9});
    q('clipboard_clack',at.breach+.1,{gain:.5,duration:.5});bed('music_warm_pad',at.breach+2.2,at.friday,.8,'music');q('microwave_ding',at.count+.3,{gain:.3,duration:1.8});
    bed('amb_outdoor_street',at.friday-.3,at.yard,.8);bed('music_mystery_pizzicato',at.friday,at.looks,.7,'music',{fadeOut:.2});q('footstep_gravel',at.looks+.9,{gain:.5,duration:.42});q('music_comedy_punctuation',at.kind+1.2,{kind:'music',gain:.45,duration:1.2});
    // Tag
    bed('amb_outdoor_park',at.yard,at.drum,.85);bed('music_warm_pad',at.yard,at.drum,.75,'music',{fadeOut:.1});bed('footstep_gravel',at.yard+.5,at.walk+1.7,.38,'sfx',{fadeIn:.05,fadeOut:.05});bed('footstep_gravel',at.walk+2.5,at.walkEnd,.42,'sfx',{fadeIn:.05,fadeOut:.05});
    q('paper_rustle',at.paid,{gain:.5,duration:1.4});
    bed('dishwasher_hum',at.drum,at.gord,.9);bed('footstep_gravel',at.drum+.1,at.leak+2.6,.5,'sfx',{fadeOut:.2});for(let i=0;i<4;i++)q('impact_metal_clang',at.drum+.5+i*.95,{gain:.16,duration:.8,fadeOut:.4});
    q('hull_groan',at.leak+.6,{gain:.35,duration:2.2,fadeOut:.5});q('water_blast',at.leak+1.4,{gain:.2,duration:2,fadeOut:.3});q('impact_thud',at.leak+2.6,{gain:.5,duration:.7});
    bed('amb_kitchen_room',at.gord-.3,at.black,.6,'ambience',{fadeOut:.05});q('phone_ring_classic',at.gord+.3,{gain:.35,duration:3});q('phone_hangup',at.black+.15,{gain:.3,duration:.8});
  }
});
export default make;
