// PAPER CROWN, episode one: "The Blank Card". A villain nobody can boo and a newcomer
// who would rather lie down are sent into the main event with no ending written.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,dusk,night,grip} from '../kit.mjs';

const CU=cam(640,330,1.25,640,326,1.36),cut=cam(640,362,1,640,362,1.08);
const rw=cam(640,370,1,640,372,1.08),nP=cam(530,384,1.5),nS=cam(530,384,1.72),pS=cam(720,384,1.55);
const bw=cam(640,370,1.02,640,372,1.08),bl=cam(290,384,1.72),bn=cam(510,384,1.72),bd=cam(750,384,1.72),ba=cam(980,384,1.72),bln=cam(420,384,1.5),bnd=cam(630,384,1.5),bda=cam(860,384,1.5);
const two=cam(640,384,1.45),tL=cam(540,384,1.6),tR=cam(740,384,1.6);
const mw=cam(640,370,1.02),mn=cam(400,384,1.65),md=cam(690,384,1.65),ma=cam(1010,384,1.65),mnd=cam(545,384,1.45),top=cam(640,360,1,640,360,1.08);

const cold=[
  ['hall',null,3,'',cam(640,350,1.15,640,370,1),{label:'hall'}],
  ['entrance','p',3,'Larkspur Hall! Are you ready to be frightened?',pS,{label:'ready'}],
  ['entrance','p',3,'Down from the mountain... THE AVALANCHE!',pS,{perf:{p:'present'}}],
  ['entrance','n',2.4,'I HATE this town!',nS,{label:'hate',perf:{n:'argue'}}],
  ['entrance',null,2,'',rw,{label:'cheer1'}],
  ['entrance','n',2.6,'I hate your PARKING!',nS,{label:'parking',perf:{n:'point'}}],
  ['entrance',null,2,'',rw,{label:'cheer2'}],
  ['entrance','n',3,'Your library is only FINE!',nP,{label:'library',perf:{n:'argue'}}],
  ['entrance','p',2.2,'They love you.',pS,{dir:{p:{gaze:'n',emotion:'warm'}}}],
  ['entrance','n',2.8,"I know. I'm trying so hard.",nS,{dir:{n:{gaze:'p',emotion:'nervous'}}}],
  ['cards','l',3,'Endings. Read yours, then eat it.',bl,{label:'endings',perf:{l:'present'}}],
  ['cards','a',2.4,'We do not eat them.',ba],
  ['cards','l',2.4,'Then recycle it with shame.',bln],
  ['cards','d',2.8,"It's my first night. Do I get one?",bd],
  ['cards','l',3,'You get the main event. Against her.',bln,{dir:{l:{gaze:'d'}}}],
  ['cards','d',2.2,'For the crown?',bd,{dir:{d:{emotion:'nervous'}}}],
  ['cards','n',3,'I folded this one from the sports page.',bn,{dir:{n:{gaze:'d',emotion:'confident'}}}],
  ['blank',null,3.4,'',cut,{label:'blank'}],
  ['cards','n',1.8,'Mine is blank.',bn,{dir:{n:{gaze:'l',emotion:'nervous'}}}],
  ['cards','d',1.8,'Mine too.',bd],
  ['cards','a',3,'I am the referee. I need a number.',ba,{dir:{a:{gaze:'l'}}}],
  ['cards','l',2.6,"You'll know.",bl,{label:'know'}],
  ['title',null,4,'',cam(640,360,1,640,352,1.06),{label:'title'}]
];
const act1=[
  ['abelCut','a',3.6,'Thirty-one years I have counted to three.',cut,{label:'abelCut'}],
  ['abelCut','a',3.4,'Not once was it a surprise.',cam(640,364,1.1)],
  ['abelCut',null,2,'',cam(640,364,1.16)],
  ['plan','n',3,"She wants you to win. She's just shy.",tL,{label:'plan'}],
  ['plan','d',2.2,'She is not shy.',tR],
  ['plan','n',2.6,'New face, big cape. You take it.',two],
  ['plan','d',3.4,'You are the champion. You keep it.',tR,{perf:{d:'present'}}],
  ['plan','n',2.8,"That's so kind. Take it back.",tL],
  ['plan','d',3.6,'By day I study stars. I can wait to see one fall.',tR],
  ['plan','n',2.4,'Can you fall?',tL],
  ['plan','d',2.2,'I can calculate it.',tR,{dir:{d:{emotion:'confident'}}}],
  ['plan','n',3.2,'Chin in. Slap the mat. Look sorry.',two,{label:'teach',perf:{n:'present'}}],
  ['fall',null,3.6,'',top,{label:'fall'}],
  ['fall','d',2.4,'Was that sorry enough?',cam(640,360,1.15),{label:'sorry'}],
  ['plan','n',3.4,'Gorgeous. Fall like that and I might win by accident.',tL,{dir:{n:{emotion:'nervous'}}}],
  ['boo','n',3,'Pip. Tell them something awful about me.',tL,{label:'boo'}],
  ['boo','p',2.8,'She returned a library book early.',tR],
  ['boo','n',1.8,'Worse.',tL,{dir:{n:{emotion:'impatient'}}}],
  ['boo','p',2.8,'She labels the shared milk.',tR,{perf:{p:'point'}}],
  ['boo','n',2.6,'So people know whose it is!',tL,{perf:{n:'argue'}}],
  ['boo','p',3,"I'm sorry. You're wonderful. It's a problem.",tR,{dir:{p:{emotion:'shy'}}}]
];
const act2=[
  ['lo','n',3,'Why is my card blank?',tL,{label:'why'}],
  ['lo','l',1.8,'Is it?',tR],
  ['lo','n',2.2,"It's extremely blank.",tL],
  ['lo','l',3.4,'I have written nine hundred endings.',tR],
  ['lo',null,1.8,'',two],
  ['lo','l',3,'My hand is tired, Nita.',cam(740,384,1.6,740,382,1.7),{label:'tired',dir:{l:{emotion:'exhausted'}}}],
  ['lo','n',2,"You're stopping?",tL,{dir:{n:{emotion:'nervous'}}}],
  ['lo','l',3.4,'Somebody else has to hold the pencil.',two,{label:'pencilShow'}],
  ['pencil',null,3.6,'',cam(640,360,1,640,350,1.14),{label:'stub'}],
  ['lo','n',2.6,'Me? Dawit has a doctorate.',tL],
  ['lo','l',3,'In waiting for things to happen.',tR],
  ['lo','l',3.6,'You are the worst villain I ever had.',tR],
  ['lo','n',1.8,'Ouch.',tL,{dir:{n:{emotion:'shy'}}}],
  ['lo','l',4,'Everyone you wrestle goes home taller.',cam(740,384,1.6,740,382,1.7),{label:'taller',dir:{l:{emotion:'warm'}}}],
  ['lo',null,2.4,'',tL,{dir:{n:{emotion:'warm'}}}],
  ['lo','l',2.8,'That is the whole job. Do not tell them.',two],
  ['rules','d',2.8,'Abel. How does a person win?',tL,{label:'rules'}],
  ['rules','a',3,'Shoulders down. Count of three.',tR,{perf:{a:'present'}}],
  ['rules','d',2.6,'And if two sets of shoulders are down?',tL],
  ['rules',null,2,'',tR,{dir:{a:{emotion:'suspicious'}}}],
  ['rules','a',2.6,'Why would you ask me that.',tR,{dir:{a:{emotion:'nervous'}}}],
  ['dawitCut','d',3,'I have a plan.',cut,{label:'dawitCut'}],
  ['dawitCut','d',3,'It is mostly lying down.',cam(640,364,1.1)],
  ['nitaCut','n',3.6,"I'm going to lose so beautifully.",cut,{label:'nitaCut'}],
  ['nitaCut','n',3,'People will cry. Some will boo me.',cam(640,364,1.1),{dir:{n:{emotion:'triumphant'}}}]
];
const act3=[
  ['bellIn',null,2.4,'',cam(640,360,1,640,350,1.12),{label:'bell'}],
  ['match','p',3.6,'In this corner, weighing a perfectly fine amount...',mw,{label:'corner'}],
  ['match','p',2.2,'CAPTAIN COMET!',mw,{perf:{d:'celebrate'}}],
  ['match','n',2.4,'Tremble, little comet!',mn,{label:'tremble',perf:{n:'argue'}}],
  ['match','d',2.4,'I am. I really am.',md,{dir:{d:{emotion:'nervous'}}}],
  ['match','n',2.4,'Now strike me with your worst!',mnd],
  ['match','d',2.4,'...Excuse me.',md,{label:'tap',perf:{d:'point-left'}}],
  ['match','n',2.6,'OH! THE POWER! I am undone!',mn,{label:'undone',perf:{n:'flail'}}],
  ['down1',null,2.8,'',top,{label:'down1'}],
  ['over','d',2.4,'What are you doing?',md,{dir:{d:{gaze:'none'}}}],
  ['down1','n',2.2,'Being destroyed. Pin me.',cam(640,340,1.2)],
  ['over','d',2,'I barely touched you.',md],
  ['over','d',2,'Very well. The plan.',md,{label:'theplan',dir:{d:{emotion:'confident'}}}],
  ['pin',null,3.4,'',top,{label:'down2'}],
  ['count','a',2.6,'...Both sets of shoulders.',ma,{label:'both'}],
  ['count','a',2,'ONE.',ma,{label:'one',perf:{a:'point-left'}}],
  ['count','a',2,'TWO.',ma,{label:'two',perf:{a:'point-left'}}],
  ['pin',null,3,'',cam(640,360,1.15,640,360,1.25),{label:'hang'}],
  ['count','a',3,"I don't know what comes next.",ma,{dir:{a:{emotion:'nervous'}}}],
  ['pin','n',2.8,'You do, Abel. Just say it.',cam(640,340,1.2),{label:'say'}],
  ['count','a',2,'THREE!',cam(1010,384,1.75),{label:'three',perf:{a:'celebrate'}}],
  ['finale','p',3,'The winner is... both? Is that a thing?',cam(1030,384,1.6),{label:'both2'}],
  ['finale','l',3.2,'It is if somebody writes it down.',cam(250,384,1.65),{label:'writes',perf:{l:'present'}}],
  ['finale',null,2.6,'',cam(375,384,1.5),{label:'give'}],
  ['written',null,3.6,'',cam(640,360,1,640,350,1.12),{label:'written'}],
  ['halves',null,3,'',cam(640,370,1.1,640,372,1.25),{label:'tear'}],
  ['halves','d',2.6,'Mine is the left one. Scientifically.',cam(750,384,1.6)],
  ['halves','n',2.4,"It's yours. Wear it taller.",cam(540,384,1.65),{dir:{n:{emotion:'warm'}}}],
  ['abelCut','a',3.6,'That was a four. For the record.',cut,{label:'four'}]
];
const tag=[
  ['after',null,3.6,'',cam(640,366,1.05,640,372,1.2),{label:'after'}],
  ['after','n',2.8,'Your card for next Saturday.',tL,{perf:{n:'present'}}],
  ['after','l',2,'I am retired.',tR],
  ['nextCard',null,4.2,'',cam(640,360,1,640,350,1.14),{label:'next'}],
  ['after','n',2.4,"It's blank. You'll know.",tL,{label:'youll',dir:{n:{emotion:'confident'}}}],
  ['after',null,2.6,'',cam(740,384,1.6,740,382,1.7),{label:'think',dir:{l:{emotion:'suspicious'}}}],
  ['after','l',2.6,'...Where is my cape.',tR,{label:'cape',dir:{l:{emotion:'triumphant'}}}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,62],[act1,66],[act2,78],[act3,72],[tag,22]];

const CROWN=-372;
function scenes(at){
  const who=(id,x,o={})=>put(id,x,698,1.04,{z:500,...o});
  const set=(id,name,backdrop,placements=[],props=[],o={})=>({id,name,...dusk,backdrop,placements,props,...o});
  const solo=(id,actor,props=[])=>set(id,'To camera',W.corner(),[put(actor,640,850,1.5,{z:500})],props);
  const worn=(id,art,owner,y=0,z=400,o={})=>prop(id,art,0,y,z,{ownerId:owner,...o});
  const crown=(o={})=>worn('crown',W.crown(),'n',CROWN,700,o);
  const capeN=worn('capeN',W.capeAv(),'n'),capeD=worn('capeD',W.capeComet(),'d');
  const mic=prop('mic',W.mic(),76,-226,710,{ownerId:'p'});
  const held=(id,o,x=80)=>prop(id,W.indexCard(),x,-246,710,{ownerId:o});
  // Lying flat, seen from above: rotated about the feet.
  const flatN=put('n',850,300,1.1,{z:500,rotation:-90,still:true}),flatD=put('d',430,490,1.1,{z:505,rotation:90,still:true});
  const loose=prop('flatCrown',W.crown(),330,300,520,{rotation:-90});
  return [
    set('hall','Larkspur Hall',W.ring(),[],[prop('sign1',W.sign('GO NITA'),300,400,90,{rotation:-6}),prop('sign2',W.sign('BOO (nicely)'),960,390,90,{rotation:7})]),
    set('entrance','The entrance',W.ring(),[who('n',530),who('p',850)],[capeN,crown(),mic,
      prop('love',W.sign('WE LOVE YOU'),180,420,90,{rotation:-7,start:at.cheer1}),prop('love2',W.sign('PARK HERE'),1110,400,90,{rotation:8,start:at.cheer2})]),
    set('cards','Ending cards',W.backstage(),[who('l',290),who('n',510),who('d',750),who('a',980)],[capeN,crown(),capeD,held('cardN','n'),held('cardA','a'),held('cardL','l')]),
    set('blank','A blank card',W.card([['PAPER CROWN  -  MAIN EVENT',34,'#d94f3d'],['AVALANCHE  vs.  COMET',44],['ENDING:',40]])),
    set('title','Title card',W.title()),
    solo('abelCut','a'),
    set('plan','Working it out',W.backstage(),[who('n',470),who('d',810)],[crown(),capeD]),
    set('fall','Falling practice',W.above('#2f8f83'),[put('d',430,370,1.3,{z:505,rotation:90,still:true})]),
    set('boo','Something awful',W.backstage(),[who('n',470),who('p',810)],[crown(),mic]),
    set('lo','The booker',W.office(),[who('n',470),who('l',810)],[crown(),held('loCard','n'),prop('stubL',W.pencil(),-86,-222,710,{ownerId:'l',start:at.pencilShow})]),
    set('pencil','The pencil',W.card([['THE PENCIL',48,'#d94f3d'],['(do not sharpen)',30,'#5d6fb0']]),[],[prop('bigPencil',W.pencil(),640,390,60,{scale:3.4,rotation:62})]),
    set('rules','The rules',W.backstage(),[who('d',470),who('a',810)],[capeD]),
    solo('dawitCut','d',[capeD]),
    solo('nitaCut','n',[capeN,prop('crownBig',W.crown(),0,CROWN,700,{ownerId:'n'})]),
    set('bellIn','The bell',W.ring(),[],[prop('bigBell',W.bell(),640,590,100,{scale:1.8})]),
    set('match','Main event',W.ring(),[who('p',160),who('n',400),who('d',690),who('a',1010)],[capeN,crown(),capeD,mic]),
    set('down1','Nita is undone',W.above('#d94f3d'),[flatN],[loose]),
    set('over','Standing over her',W.ring(),[who('d',690),who('a',1010)],[capeD]),
    set('pin','Both sets',W.above('#d94f3d'),[flatN,flatD],[loose]),
    set('count','The count',W.ring(),[who('a',1010)]),
    set('finale','A ruling',W.ring(),[who('l',250),who('n',500),who('d',760),who('p',1030),who('a',1170,{z:499})],[crown(),mic,prop('give',W.pencil(),84,-222,710,{ownerId:'l',end:at.give+1.2}),prop('got',W.pencil(),-84,-222,710,{ownerId:'n',start:at.give+1.2})]),
    set('written','The first card',W.card([['ENDING:',40,'#d94f3d'],['Both of them win.',50],['Tear the crown in half.',50],['(Sorry, Abel.)',34,'#5d6fb0']])),
    set('halves','Two crowns',W.ring(),[who('n',540),who('d',750)],[capeN,capeD,worn('halfN',W.halfCrown(),'n',CROWN,700),prop('halfD',W.halfCrown(),0,CROWN,700,{ownerId:'d',flip:true})]),
    set('after','After the show',W.office(),[who('n',470),who('l',810)],[prop('halfN2',W.halfCrown(),0,CROWN,700,{ownerId:'n'}),held('newCard','n'),prop('stubN',W.pencil(),-86,-222,710,{ownerId:'n'})]),
    set('nextCard','Next Saturday',W.card([['NEXT SATURDAY',40,'#d94f3d'],['THE AVALANCHE',48],['vs.  MADAME LO',48],['ENDING:  ______________',38,'#5d6fb0']])),
    set('black','Cut to black',black())
  ];
}
const micHand={handTarget:grip('mic','right',[0,10])};
const hold=(id,h='right')=>({handTarget:grip(id,h,[0,10])});
const looks={
  entrance:{n:{gaze:'camera',emotion:'angry'},p:{gaze:'camera',emotion:'excited',...micHand}},
  cards:{l:{gaze:'n',...hold('cardL')},n:{gaze:'l',...hold('cardN')},d:{gaze:'l',},a:{gaze:'l',emotion:'neutral',...hold('cardA')}},
  abelCut:{a:{gaze:'camera',emotion:'deadpan'}},dawitCut:{d:{gaze:'camera',emotion:'confident'}},nitaCut:{n:{gaze:'camera',emotion:'warm'}},
  plan:{n:{gaze:'d',emotion:'warm'},d:{gaze:'n',emotion:'shy'}},
  fall:{d:{gaze:'camera',emotion:'nervous'}},
  boo:{n:{gaze:'p'},p:{gaze:'n',emotion:'excited',...micHand}},
  lo:{n:{gaze:'l',...hold('loCard')},l:{gaze:'n',emotion:'deadpan'}},
  rules:{d:{gaze:'a',emotion:'shy'},a:{gaze:'d'}},
  match:{p:{gaze:'camera',emotion:'excited',...micHand},n:{gaze:'d',emotion:'angry'},d:{gaze:'n',emotion:'nervous'},a:{gaze:'n'}},
  down1:{n:{gaze:'camera',emotion:'deadpan'}},over:{d:{gaze:'none',emotion:'nervous'},a:{gaze:'d',emotion:'suspicious'}},
  pin:{n:{gaze:'camera',emotion:'warm'},d:{gaze:'camera',emotion:'confident'}},count:{a:{gaze:'camera'}},
  finale:{l:{gaze:'n',emotion:'warm'},n:{gaze:'l'},d:{gaze:'l'},p:{gaze:'l',...micHand},a:{gaze:'l'}},
  halves:{n:{gaze:'d',emotion:'warm'},d:{gaze:'n',emotion:'triumphant'}},
  after:{n:{gaze:'l',...hold('newCard')},l:{gaze:'n',emotion:'deadpan'}}
};
const make=()=>{
  const episode=show.build({
    number:1,name:'The Blank Card',brief:'A villain nobody can boo gets a main event with no ending written.',acts,scenes,looks,
    overlays:at=>[
      {type:'lower-third',start:at.hall+.2,duration:2.7,title:'Paper Crown Wrestling',detail:'Saturday. 41 seats. 38 taken.'},
      {type:'lower-third',start:at.abelCut+.3,duration:3,title:'Referee, 31 years',detail:'Surprises: none'},
      {type:'lower-third',start:at.dawitCut+.3,duration:2.6,title:'"Captain Comet"',detail:'Astrophysicist. First night.'},
      {type:'lower-third',start:at.nitaCut+.3,duration:3,title:'"The Avalanche"',detail:'Villain. Allegedly.'}
    ],
    sound(at,{q,bed}){
      bed('amb_arena_crowd',0,at.endings,.6);bed('music_rock_1994_theme',0,at.hate,.8,'music',{fadeOut:.2});
      q('crowd_cheer',at.ready+2,{gain:.3});q('crowd_cheer',at.cheer1,{gain:.45});q('crowd_cheer',at.cheer2,{gain:.45});q('crowd_applause_small',at.library+2.4,{gain:.45});
      bed('amb_studio_room',at.endings,at.title,.8);bed('music_mystery_pizzicato',at.endings,at.blank,.8,'music',{fadeOut:.2});
      q('paper_rustle',at.blank,{gain:.45});bed('music_suspense_pulse',at.blank,at.title,.5,'music',{fadeOut:.2});q('music_suspense_stab',at.know+1,{kind:'music',gain:.35});
      q('music_fanfare_short',at.title+.2,{kind:'music',gain:.7});bed('amb_studio_room',at.title,at.bell,.7);
      bed('music_mystery_pizzicato',at.plan,at.fall,.65,'music',{fadeOut:.2});q('fabric_rustle',at.fall+.5,{gain:.4});q('impact_thud',at.fall+1.6,{gain:.45});
      bed('music_mystery_pizzicato',at.sorry,at.why,.6,'music',{fadeOut:.2});
      bed('music_warm_pad',at.why,at.rules,.7,'music',{fadeOut:.3});q('drawer_open',at.pencilShow,{gain:.4});
      bed('music_mystery_pizzicato',at.rules,at.bell,.65,'music',{fadeOut:.2});
      q('impact_metal_clang',at.bell+.3,{gain:.35});bed('amb_arena_crowd',at.bell,at.after,.65);
      bed('music_rock_1994_theme',at.bell+.5,at.tap,.7,'music',{fadeOut:.2});
      q('impact_slap',at.tap+1.4,{gain:.35});q('crowd_gasp',at.undone+1,{gain:.4});q('impact_thud',at.down1+.1,{gain:.5});
      bed('music_suspense_pulse',at.down1,at.both,.4,'music',{fadeOut:.2});q('impact_thud',at.down2+.1,{gain:.45});
      q('impact_slap',at.one,{gain:.45});q('impact_slap',at.two,{gain:.45});q('crowd_oooh',at.hang,{gain:.4});bed('music_suspense_pulse',at.hang,at.three,.55,'music',{fadeOut:.1});
      q('impact_slap',at.three,{gain:.5});q('crowd_cheer',at.three+.2,{gain:.45});
      bed('music_warm_pad',at.both2,at.after,.7,'music',{fadeOut:.3});q('paper_rustle',at.written,{gain:.45});q('paper_tear',at.tear+.4,{gain:.5});q('crowd_applause_large',at.tear+.8,{gain:.4});
      bed('amb_studio_room',at.after,at.black,.8);bed('music_mystery_pizzicato',at.after,at.think,.6,'music',{fadeOut:.1});
      q('paper_rustle',at.next,{gain:.4});bed('music_suspense_pulse',at.think,at.cape,.45,'music',{fadeOut:.1});q('music_fanfare_short',at.cape+1.6,{kind:'music',gain:.6});
    }
  });
  return episode;
};
export default make;
