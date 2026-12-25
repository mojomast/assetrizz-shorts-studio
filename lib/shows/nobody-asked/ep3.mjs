// NOBODY ASKED, episode three: "The Guest". The wrong Gordon turns out to be the right one.
import {show} from './world.mjs';
import * as W from './world.mjs';
import * as X from './ep3-art.mjs';
import * as A from '../../substandard-art.mjs';
import {cam,prop,put,shake,day,dusk,night,grip,reach} from '../kit.mjs';

// Left to right: Bex, Kyle, Matthew by the door; a guest sits between Matthew and the door.
// Scenes named after one person and a number (m1, g2, ...) are medium shots of them.
const WIDE=cam(640,360,1),INS=cam(640,344,1.04,640,340,1.12);
const MID=cam(640,358,1.04),MIN=cam(640,360,1.01,640,348,1.16),CU=cam(640,330,1.25,640,326,1.36);
const pKM=cam(640,384,1.5),pK=cam(560,384,1.75),pB=cam(366,384,1.7);   // no guest
const KM=cam(486,384,1.5),K=cam(410,384,1.75),M=cam(566,384,1.75),R=cam(860,384,1.75); // with a guest
const cold=[
  ['plan','m',2.2,'A real show has guests.',cam(640,360,1,620,364,1.1),{label:'open'}],
  ['plan','k',1.6,"We've had gravel.",pKM],
  ['plan','m',2.1,'Gravel is not a guest, Kyle.',pKM],
  ['plan','k',1.9,'It stayed for nine days.',pK],
  ['m0','m',3.4,"I want an expert. On loneliness. It's very popular.",MIN],
  ['book',null,3.2,'',INS,{label:'book'}],
  ['k0','k',3.2,'Dr. Gordon Pell. He once made an entire train cry.',MID],
  ['plan','m',2.3,"Invite him, Bex. Tell him it's urgent.",pKM,{dir:{m:{gaze:'b'},k:{gaze:'b'}}}],
  ['plan','b',1.2,'Is it?',pB],
  ['plan','k',2,'We have one listener.',pKM,{dir:{k:{gaze:'b'},m:{gaze:'b'}}}],
  ['mailA',null,3,'',INS,{label:'mailA'}],
  ['mailB',null,3,'',INS,{label:'mailB'}],
  ['plan','b',3.4,"He says: 'Tuesday's fine. Don't touch anything.'",pB,{label:'reply',dir:{b:{gaze:'laptop'},k:{gaze:'b'},m:{gaze:'b'}}}],
  ['m0','m',2.8,"'Don't touch anything.' ...He KNOWS us.",MID],
  ['arrive',null,3,'',cam(640,360,1,700,366,1.12),{label:'arrive'}],
  ['arrive','g',2.8,"Evening. I'm told there's a blockage.",cam(890,384,1.7)],
  ['arrive',null,1.5,'',pKM,{dir:{m:{gaze:'k',emotion:'shy'},k:{gaze:'m',emotion:'shy'}}}],
  ['arrive','m',2.2,"...Isn't there always.",cam(720,384,1.75),{label:'always',dir:{m:{emotion:'warm'}}}],
  ['title',null,4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['int',null,2.6,'',cam(640,360,1,640,366,1.08),{label:'int'}],
  ['int','k',1.6,'He brought TOOLS.',KM,{dir:{k:{gaze:'toolbox'},m:{gaze:'k'}}}],
  ['int','m',1.8,'COPING tools, Kyle.',KM,{dir:{m:{gaze:'k'},k:{gaze:'m'}}}],
  ['m1','m',4.2,'Good evening. Tonight: loneliness, with the man who wrote the book.',MIN,{dir:{m:{gaze:'camera'}}}],
  ['k1','k',1.6,'NINE MILLION copies!',MID,{perf:{k:'celebrate'}}],
  ['g1','g',3,'I only do the two. One for you, one for me.',MID],
  ['int','m',2.4,'One for you... one for me.',cam(486,384,1.5,530,384,1.7),{dir:{m:{emotion:'shy'},k:{emotion:'shy'}}}],
  ['int','m',1.7,'How are you, Doctor?',M],
  ['g1','g',1.4,"Gord's fine.",MID],
  ['m1','m',1.7,'Is he, though?',MIN],
  ['int','k',2.2,'Where does it all come from, Gord?',WIDE],
  ['g1','g',2.2,'Upstairs, nine times out of ten.',MID],
  ['g1','g',3,'Nobody notices, and it works its way down.',MIN],
  ['k1','k',1.9,"Mine's got to here.",MID,{label:'chest',dir:{k:{emotion:'shy',handTarget:reach(652,452)}}}],
  ['int','m',2,'When do people come to you?',KM],
  ['int','g',2.3,"When it's coming through the ceiling.",R],
  ['g1','g',2.1,'Nobody calls about a drip.',MIN],
  ['van','g',4.4,'They kept bringing up the loneliness. I took it to be the make.',cam(640,360,1,656,364,1.08),{label:'van'}],
  ['van',null,1.7,'',cam(850,366,1.5)],
  ['m1','m',3.9,"And what's at the bottom of it? When you get right down there?",MIN,{label:'bottom'}],
  ['g1',null,1.7,'',MID,{perf:{g:'think'}}],
  ['g1','g',1.8,'Wet wipes.',MID,{label:'wipes'}],
  ['int','g',3.1,"The packet says they're fine. They are not fine.",R],
  ['closeK','k',3.2,"...I always say I'm fine.",CU,{label:'closeK'}]
];
const NERVES={m:{gaze:'k',emotion:'nervous'},k:{gaze:'m',emotion:'nervous'}};
const act2=[
  ['int2','m',3,"What do you tell someone who's facing it alone?",KM,{label:'int2'}],
  ['g1','g',2.8,'Turn everything off, and ring somebody.',MIN],
  ['live',null,3,'',INS,{label:'live'}],
  ['booth','b',1.5,'...Oh.',cam(430,384,1.75),{label:'oh',dir:{b:{gaze:'phone',handTarget:grip('phone','right',[0,30])}}}],
  ['int2','k',2.4,'And now: IS IT DAMP?  (jingle)',KM,{label:'damp',perf:{k:'dance'},dir:{m:{gaze:'k',emotion:'exhausted'},k:{gaze:'camera'}}}],
  ['k1','k',1.2,'Childhood.',MID],
  ['g1','g',2.9,"That's rising damp. Comes up years later.",MID,{label:'ans1'}],
  ['int2','k',1.1,'Love.',KM],
  ['g1','g',3.6,'Not if you do it right. Hand tight, then a quarter turn.',MIN,{label:'ans2'}],
  ['g1','g',2.2,'People go too hard and it cracks.',MID],
  ['m1','m',2.1,"...I've cracked so many, Gord.",MID,{dir:{m:{emotion:'shy'}}}],
  ['booth',null,1.9,'',cam(430,384,1.65),{label:'card1'}],
  ['m1','m',2.8,'And you are, of course... a plumber.',MID,{label:'read1',dir:{m:{gaze:'offL'}}}],
  ['int2','g',1.5,'Thirty-one years.',R],
  ['int2','m',2,'A plumber of the SOUL.',KM,{perf:{m:'present'},dir:{k:{emotion:'warm'}}}],
  ['booth',null,1.8,'',cam(430,384,1.65),{label:'card2'}],
  ['int2',null,2,'',KM,{label:'penny',dir:{m:{gaze:'toolbox',emotion:'nervous'},k:{gaze:'toolbox',emotion:'nervous'}}}],
  ['int2','k',1.8,"'Turn everything off...'",KM,{dir:NERVES}],
  ['int2','m',1.6,'He meant the WATER.',KM,{dir:NERVES}],
  ['int2','m',1.8,'We should stop the tape.',M,{dir:NERVES}],
  ['k1','k',2,"I don't WANT him to stop.",MID,{dir:{k:{emotion:'shy'}}}]
];
const act2b=[
  ['spin',null,2.2,'',shake(640,360,1.06,9),{label:'spin'}],
  ['spin','m',1.4,'NOT NOW!',shake(486,384,1.5,8)],
  ['spin','g',1.4,"'Scuse me.",shake(860,384,1.7,5)],
  ['level',null,1.7,'',cam(640,360,1.05),{label:'level'}],
  ['level',null,2.2,'',cam(640,366,1.2,660,372,1.3),{label:'fix',perf:{g:'bow'},dir:{g:{handTarget:grip('wrenchLow','right',[0,46])}}}],
  ['level','g',4.2,"Nothing wrong with Number Four. One foot's off the floor, that's all.",cam(600,384,1.55),{dir:{g:{gaze:'camera',handTarget:grip('wrenchUp','right',[0,46])}}}],
  ['conf',null,2.6,'',cam(640,360,1.04,640,360,1),{label:'conf'}],
  ['conf','k',1.3,'What IS that?',KM,{dir:{m:{gaze:'camera'},k:{gaze:'camera'}}}],
  ['conf','m',1.7,'...Quiet.',KM,{dir:{m:{gaze:'camera'},k:{gaze:'m'}}}],
  ['conf','m',2.2,'Who fixes YOURS, Gord?',M,{label:'ask'}],
  ['g2','g',4,"Nobody does their own. My kitchen tap's dripped eleven years.",MID],
  ['conf','k',1.5,'Is it a big job?',KM],
  ['g2','g',1.7,'Five minutes.',MID],
  ['closeG','g',3.6,"I leave it. It's a bit of company.",CU,{label:'company'}],
  ['conf',null,2,'',KM,{dir:{m:{emotion:'shy'},k:{emotion:'shy'}}}],
  ['g2','g',4.4,"It says 'and Son' on the van. There's no son. It just looked quiet.",MIN,{label:'son'}],
  ['m1','m',2.3,"It's never quiet in here, Gord.",MID,{dir:{m:{emotion:'warm'}}}],
  ['k1','k',2,'Tuesdays are UNBEARABLE.',MID,{dir:{k:{emotion:'warm'}}}],
  ['conf','g',2,'...I can do Tuesdays.',R],
  ['conf','m',1.9,'Well. Nobody asked.',cam(486,384,1.5,486,384,1.6),{label:'signoff',dir:{m:{gaze:'camera'}}}],
  ['conf','k',1.6,'We told you anyway.',KM,{dir:{k:{gaze:'camera'}}}],
  ['closeG','g',2.8,'You asked.',CU,{label:'asked'}],
  ['invoice',null,3.4,'',INS,{label:'invoice'}]
];
const VO=cam(850,384,1.7),vKM=cam(470,384,1.5),cKM=cam(580,384,1.5);
const act3=[
  ['cutB','b',3.8,"I emailed the wrong Gordon. I'm putting it on my CV.",cam(740,380,1.05,770,374,1.4),{label:'cutB'}],
  ['cutB',null,1.5,'',cam(770,372,1.65)],
  ['stat','k',2.4,'Still one. But it feels like a BIGGER one.',INS,{label:'stat',offscreen:true}],
  ['voss',null,2.4,'',cam(640,360,1,660,364,1.1),{label:'voss'}],
  ['voss','v',2.4,'Gentlemen. How are you? Marvellous.',VO],
  ['v1','v',3.8,'I had Dr. Pell. An hour on loneliness. I thought about my boat.',MIN],
  ['voss','v',3.8,"Then my plumber wouldn't stop talking about you. I nearly asked why.",VO],
  ['v1','v',2.1,'I want one of you on my show.',MID],
  ['voss','k',1.1,'ONE of us?',vKM],
  ['v1','v',1.8,"There's only the one chair.",MID],
  ['voss','m',1,'Which one?',vKM,{label:'which'}],
  ['v1','v',1.5,'The leather one.',MID],
  ['voss','k',1.4,'Which one of US?',vKM],
  ['v1','v',1.9,"Oh. I don't mind.",MIN,{label:'mind'}],
  ['contract',null,3.6,'',INS,{label:'contract'}],
  ['choose',null,1.8,'',cam(580,370,1.25,580,378,1.42),{label:'choose'}],
  ['choose','m',1.5,'Well. Obviously not.',cKM],
  ['choose','k',1.2,'Obviously.',cKM],
  ['k0','k',1.7,"It's got a window.",MID,{dir:{k:{gaze:'offD',emotion:'shy'}}}],
  ['m0','m',1.6,'I saw the window.',MID,{dir:{m:{gaze:'offD',emotion:'shy'}}}],
  ['choose','k',2.4,"You should do it. You've got the voice.",cKM,{dir:{k:{gaze:'m'},m:{gaze:'k'}}}],
  ['choose','m',2.6,'No, you. People like you, Kyle. ...Person.',cKM,{dir:{k:{gaze:'m'},m:{gaze:'k'}}}],
  ['choose','p',1.9,'What is the matter with you two?',cam(830,370,1.42),{label:'pet',dir:{m:{gaze:'p'},k:{gaze:'p'},b:{gaze:'p'}}}],
  ['choose','k',1.4,"Nothing. We're fine.",cKM,{dir:{m:{gaze:'p'},k:{gaze:'p',emotion:'nervous'}}}],
  ['p0','p',2.6,'Mm. That is what it says on the packet.',MIN,{label:'packet'}],
  ['choose',null,2.6,'',cam(640,360,1,630,364,1.1),{label:'huh',dir:{b:{gaze:'p',emotion:'suspicious'}}}],
  ['choose','m',1.7,"We'll decide in the morning.",cKM,{label:'morning',dir:{m:{gaze:'k'},k:{gaze:'m'}}}],
  ['choose','k',1.1,'Together.',cKM,{label:'together',dir:{m:{gaze:'k'},k:{gaze:'m'}}}]
];
const MUGS=cam(645,452,2.1,645,456,2.35),SM=cam(720,376,1.5),SK=cam(580,376,1.5);
const tag=[
  ['mugs',null,2.2,'',MUGS,{label:'mugs'}],
  ['sneakM',null,2,'',cam(690,366,1.12),{label:'sneakM'}],
  ['sneakM',null,1.6,'',SM,{label:'penM',dir:{m:{handTarget:grip('penH','left',[0,0])}}}],
  ['sneakM',null,2.2,'',SM,{label:'lookM',dir:{m:{gaze:'mugK',emotion:'shy'}}}],
  ['sneakK',null,1.9,'',cam(590,366,1.12),{label:'sneakK'}],
  ['sneakK',null,1.4,'',SK,{label:'penK',dir:{k:{handTarget:grip('penH','right',[0,0])}}}],
  ['sneakK',null,2.1,'',SK,{label:'lookK',dir:{k:{gaze:'mugM',emotion:'shy'}}}],
  ['tidy',null,3.8,'',cam(690,366,1.12,690,372,1.3),{label:'tidy'}],
  ['mugs2',null,2.4,'',cam(645,452,2.1,730,456,2.35),{label:'mugs2'}],
  ['drum',null,6,'',cam(640,372,1.06,640,384,1.16),{label:'drum'}],
  ['black',null,2,'',WIDE,{label:'black'}]
];
const acts=[[cold,49],[act1,58],[act2,45],[act2b,53],[act3,67],[tag,28]];
// At the desk people look at whoever is talking, unless a row says otherwise.
for(const rows of [act1,act2,act2b])for(const r of rows){
  if(!['int','int2','conf','spin'].includes(r[0])||!'mk'.includes(r[1]??'x'))continue;
  const o=r[5]??(r[5]={}),d=o.dir={...o.dir},mate=r[1]==='m'?'k':'m';
  d.g={gaze:r[1],...d.g};d[mate]={gaze:r[0]==='spin'?r[1]:'g',...d[mate]};
}

const jitter=(from,to,x,y,n=4,step=.09)=>Array.from({length:Math.floor((to-from)/step)},(_,i)=>({at:Math.round((from+i*step)*1000)/1000,x:x+(i%2?n:-n),y:y-(i%3?n*.8:0)}));
const make=()=>show.build({
  number:3,name:'The Guest',brief:'They book a famous expert on loneliness. A plumber comes instead, and is better.',acts,
  scenes:at=>{
    const desk=prop('desk',W.desk(),640,704,800),mic=(id,x)=>prop(id,W.mic(),x,532,820),phones=(who,c)=>prop('phones'+who,W.headphones(c),0,-345,700,{ownerId:who,scale:.82});
    const pm=phones('m','#ff7ab8'),pk=phones('k','#ffd76a'),pg=phones('g','#4aa3ea');
    const mugs=(k,m)=>[prop('mugK',W.mug('ALSO'),k,534,822),prop('mugM',W.mug('HOST'),m,534,822)];
    const pair=(k,m)=>[put('k',k,702,1.03,{z:501}),put('m',m,700,1.03,{z:500})],gord=put('g',860,700,1.03,{z:502}),bex=put('b',130,694,1,{z:480});
    const early=[desk,...mugs(470,850),mic('micK',622),mic('micM',788)],kit=[desk,...mugs(318,650),mic('micK',470),mic('micM',626),mic('micG',780),pm,pk,pg],box=prop('toolbox',X.toolbox(),985,440,821);
    const cue=(o)=>[prop('cardA',X.cue([["HE'S A",44,66],['PLUMBER',50,122]]),0,-150,830,{ownerId:'b',start:at.card1-.2,end:at.card2-.3,...o}),prop('cardB',X.cue([['OF',50,68],['SINKS.',58,128]]),0,-150,830,{ownerId:'b',start:at.card2-.3,...o})];
    // Medium shots: one person, larger, against the same set brought closer.
    const marks=[prop('offR',X.mark(),1240,280,1,{scale:.05}),prop('offL',X.mark(),40,280,1,{scale:.05}),prop('offD',X.mark(),1000,560,1,{scale:.05})],set=W.studio(),dark=W.studio({air:false}),shop=W.laundromat({night:false});
    const mid=(id,who,name,backdrop,micX,extra=[],scale=2.15)=>({id,name,...dusk,backdrop,placements:[put(who,640,1012,scale,{z:500})],props:[...marks,...(micX?[prop('mic',W.mic(),micX,704,820,{scale:2.2})]:[]),...extra]});
    const late={...night,backdrop:dark},glow=prop('glow',X.lampOnly(),640,704,2000);
    const flat=(o={})=>prop('pen',X.penFlat(),712,536,823,o),still=[desk,...mugs(500,790)],sheet=prop('sheet',X.sheet(),640,532,821);
    const held=(who,x,from,to)=>prop('penH',X.pen(),x,-222,830,{ownerId:who,start:from,end:to});
    const sway=(p,i)=>({...p,path:jitter(at.spin,at.level,p.x,p.y,4+i%2)}),loose=p=>/^(mug|mic|toolbox)/.test(p.id);
    return [
      {id:'plan',name:'Planning meeting',...dusk,backdrop:dark,placements:[...pair(560,720),put('b',290,700,1,{z:502})],props:[...early,prop('laptop',W.laptop(),290,520,822)]},
      mid('m0','m','Matthew',X.near(dark,720),0),mid('k0','k','Kyle',X.near(dark,560),0),
      mid('m1','m','Matthew, on air',X.near(set,566),850,[pm]),mid('k1','k','Kyle, on air',X.near(set,410),850,[pk]),mid('g1','g','Gord, on air',X.near(set,860),430,[pg]),mid('g2','g','Gord, after',X.near(set,860),430),
      {id:'book',name:'By Yourself',...day,backdrop:X.book(),placements:[],props:[]},
      {id:'mailA',name:'Autocomplete',...day,backdrop:X.mailPick(),placements:[],props:[prop('cursor',X.cursor(),900,480,30,{path:[{at:at.mailA+.7,x:900,y:480},{at:at.mailA+1.9,x:640,y:262}]})]},
      {id:'mailB',name:'Sent',...day,backdrop:X.mailSent(),placements:[],props:[prop('cursor',X.cursor(),700,330,30,{path:[{at:at.mailB+.4,x:700,y:330},{at:at.mailB+1.4,x:976,y:494}]})]},
      {id:'arrive',name:'The guest',...dusk,backdrop:set,placements:[...pair(560,720),put('b',290,700,1,{z:502}),put('g',1340,702,1.03,{z:810,path:[{at:at.arrive+.3,x:1340,y:702},{at:at.arrive+2.2,x:960,y:702}]})],props:[...early,pm,pk,prop('laptop',W.laptop(),290,520,822),prop('toolbox',X.toolbox(),88,-168,830,{ownerId:'g'})]},
      {id:'title',name:'Title card',...day,backdrop:W.title('Episode three: The Guest'),placements:[],props:[]},
      {id:'int',name:'The interview',...dusk,backdrop:set,placements:[...pair(410,566),gord,bex],props:[...kit,box]},
      {id:'int2',name:'The interview, continued',...dusk,backdrop:set,placements:[...pair(410,566),gord,bex],props:[...kit,box,...cue({y:-206,scale:.62})]},
      {id:'van',name:'Not Dr. Gordon Pell',...night,backdrop:W.street(),placements:[put('g',880,830,1.42,{z:500})],props:[prop('van',X.van(),400,612,100,{scale:1.14})]},
      {id:'closeK',name:'Kyle, not fine',...dusk,backdrop:X.near(set,410),placements:[put('k',640,1130,2.4,{z:500})],props:[pk]},
      {id:'live',name:'Meanwhile, on the number one show',...day,backdrop:X.live(),placements:[],props:[]},
      {id:'booth',name:'Bex',...dusk,backdrop:set,placements:[put('b',430,700,1.05,{z:500})],props:[prop('phone',W.phone(),40,-228,830,{ownerId:'b',end:at.card1-.2}),...cue()]},
      {id:'spin',name:'Spin cycle',...dusk,backdrop:set,placements:[...pair(410,566),gord,bex],props:[...kit.filter(p=>!loose(p)),...[...kit,box].filter(loose).map(sway)]},
      {id:'level',name:'One foot off the floor',...night,backdrop:W.laundromat(),placements:[put('g',-80,704,1.06,{z:500,path:[{at:at.level+.05,x:-80,y:704},{at:at.fix-.1,x:560,y:704}]})],
        props:[...[['washer',W.washerProp(),770,1.55,480],['four',X.sticker(),846,1.2,481]].map(([id,art,x,scale,z])=>prop(id,art,x,id==='four'?552:700,z,{scale,path:[...jitter(at.level,at.fix+1,x,id==='four'?552:700,7),{at:at.fix+1.05,x,y:id==='four'?556:704}]})),
          prop('wrench',X.wrench(),86,-208,520,{ownerId:'g',end:at.fix}),prop('wrenchLow',X.wrench(),104,-172,520,{ownerId:'g',start:at.fix,end:at.fixEnd}),prop('wrenchUp',X.wrench(),86,-208,520,{ownerId:'g',start:at.fixEnd})]},
      {id:'conf',name:'Quiet',...dusk,backdrop:set,placements:[...pair(410,566),{...gord,x:1340,path:[{at:at.conf+2,x:1340,y:700},{at:at.ask-.2,x:860,y:700}]},bex],props:[...kit.filter(p=>p.id!=='phonesg'),box]},
      {id:'closeG',name:'Gord',...dusk,backdrop:X.near(set,860),placements:[put('g',640,1130,2.4,{z:500})],props:[]},
      {id:'invoice',name:'One for you, one for me',...day,backdrop:X.invoice(),placements:[],props:[]},
      {id:'cutB',name:'Documentary corner',...day,backdrop:shop,placements:[put('b',780,830,1.42,{z:500})],props:[]},
      {id:'stat',name:'The counter',...day,backdrop:W.stats(1,'listener'),placements:[],props:[]},
      {id:'voss',name:'Sterling Voss',...day,backdrop:shop,placements:[...pair(390,550),put('v',1340,702,1.06,{z:502,path:[{at:at.voss+.2,x:1340,y:702},{at:at.voss+1.9,x:850,y:702}]})],props:[prop('basketK',W.basket(),0,-178,520,{ownerId:'k',scale:.9}),prop('sheetV',X.sheet(),92,-170,530,{ownerId:'v',scale:.8})]},
      {...mid('v1','v','Sterling Voss, closer',X.near(shop,850,330,1.6),0,[prop('sheetV',X.sheet(),92,-196,530,{ownerId:'v',scale:.8})]),...day},
      {id:'contract',name:'One co-host',...day,backdrop:X.contract(),placements:[],props:[]},
      {id:'choose',name:'Obviously not',...dusk,backdrop:dark,placements:[...pair(500,660),put('b',290,698,1,{z:499}),put('p',1340,702,1.03,{z:810,path:[{at:at.pet-1,x:1340,y:702},{at:at.pet+.3,x:980,y:702},{at:at.huh+.4,x:980,y:702},{at:at.huh+2.4,x:1340,y:702}]})],props:[desk,...mugs(415,748),prop('sheet',X.sheet(),580,532,821),prop('laptop',W.laptop(),290,520,822)]},
      mid('p0','p','Mrs. Petrakis',X.near(dark,853,200,1.5),0),
      {id:'mugs',name:'Two mugs',...late,placements:[],props:[...still,sheet,flat(),glow]},
      {id:'sneakM',name:'Matthew cannot sleep',...late,placements:[put('m',1360,700,1.03,{z:500,path:[{at:at.sneakM+.1,x:1360,y:700},{at:at.sneakM+1.7,x:716,y:700},{at:at.lookM+1.1,x:716,y:700},{at:at.sneakK,x:1180,y:700}]})],props:[...still,sheet,flat({end:at.penM+.35}),held('m',-66,at.penM+.35,at.lookM+.1),prop('pen2',X.penFlat(),712,536,823,{start:at.lookM+.1}),glow]},
      {id:'sneakK',name:'Kyle cannot sleep',...late,placements:[put('k',-80,700,1.03,{z:500,path:[{at:at.sneakK+.1,x:-80,y:700},{at:at.sneakK+1.6,x:580,y:700},{at:at.lookK+1,x:580,y:700},{at:at.tidy,x:120,y:700}]})],props:[...still,sheet,flat({end:at.penK+.3}),held('k',72,at.penK+.3,at.lookK+.1),prop('pen2',X.penFlat(),712,536,823,{start:at.lookK+.1}),glow]},
      {id:'tidy',name:'Mrs. Petrakis tidies',...late,placements:[put('p',1360,702,1.03,{z:500,path:[{at:at.tidy,x:1360,y:702},{at:at.tidy+1.5,x:712,y:702}]})],props:[...still,flat({end:at.tidy+2.3}),prop('basketP',W.basket(),0,-222,520,{ownerId:'p',scale:.95}),
        {...sheet,z:510,end:at.tidy+2.95,path:[{at:at.tidy+2,x:640,y:532},{at:at.tidy+2.4,x:690,y:440},{at:at.tidy+2.65,x:712,y:430},{at:at.tidy+2.95,x:712,y:500,scale:.9}]},glow]},
      {id:'mugs2',name:'Two mugs, tidied',...late,placements:[],props:[desk,prop('mugK',W.mug('ALSO'),500,534,822,{path:[{at:at.mugs2+.5,x:500,y:534},{at:at.mugs2+1.4,x:727,y:534}]}),prop('mugM',W.mug('HOST'),790,534,822),glow]},
      {id:'drum',name:'Spin cycle',...night,backdrop:X.drumRoom(),placements:[],props:[prop('load',X.drumLoad(),640,392,20,{end:at.drum+2.4}),prop('spinning',X.drumSpin(),640,392,20,{start:at.drum+2.4}),
        ...[[-.3,0,1.02],[.12,1.02,1.14],[.45,1.14,1.26],[.75,1.26,1.38]].map(([k,a,b],i)=>prop('door'+i,X.drumDoor(k),640,704,30,{start:at.drum+a,end:at.drum+b})),prop('door5',X.drumDoor(1),640,704,30,{start:at.drum+1.38})]},
      {id:'black',name:'Cut to black',...day,backdrop:A.black(),placements:[],props:[]}
    ];
  },
  looks:{
    plan:{m:{gaze:'k'},k:{gaze:'m'},b:{gaze:'k'}},m0:{m:{gaze:'offL'}},k0:{k:{gaze:'offR'}},arrive:{m:{gaze:'g'},k:{gaze:'g'},b:{gaze:'g'},g:{gaze:'m',handTarget:grip('toolbox','right',[0,28])}},
    m1:{m:{gaze:'offR'}},k1:{k:{gaze:'offR'}},g1:{g:{gaze:'offL',emotion:'neutral'}},g2:{g:{gaze:'offL',emotion:'neutral'}},
    int:{m:{gaze:'g'},k:{gaze:'g'},g:{gaze:'m',emotion:'neutral'},b:{gaze:'g'}},int2:{m:{gaze:'g'},k:{gaze:'g'},g:{gaze:'m',emotion:'neutral'},b:{gaze:'m'}},
    van:{g:{gaze:'camera',emotion:'deadpan'}},closeK:{k:{gaze:'camera',emotion:'shy'}},booth:{b:{gaze:'camera'}},
    spin:{m:{gaze:'k',emotion:'angry'},k:{gaze:'m',emotion:'nervous'},g:{gaze:'m',emotion:'neutral'},b:{gaze:'camera',emotion:'exhausted'}},
    level:{g:{gaze:'washer',emotion:'neutral',handTarget:grip('wrench','right',[0,46])}},conf:{m:{gaze:'g',emotion:'neutral'},k:{gaze:'g',emotion:'neutral'},g:{gaze:'m',emotion:'neutral'},b:{gaze:'g',emotion:'neutral'}},
    closeG:{g:{gaze:'camera',emotion:'warm'}},cutB:{b:{gaze:'camera'}},voss:{m:{gaze:'v',emotion:'shy'},k:{gaze:'v',emotion:'excited'},v:{gaze:'camera',handTarget:grip('sheetV','right',[0,20])}},v1:{v:{gaze:'camera',handTarget:grip('sheetV','right',[0,20])}},
    choose:{m:{gaze:'sheet',emotion:'neutral'},k:{gaze:'sheet',emotion:'neutral'},b:{gaze:'laptop'},p:{gaze:'k'}},p0:{p:{gaze:'offL'}},
    sneakM:{m:{gaze:'sheet',emotion:'nervous'}},sneakK:{k:{gaze:'sheet',emotion:'nervous'}},tidy:{p:{gaze:'sheet',emotion:'neutral'}}
  },
  stance:{int:{b:'arms-folded'},booth:{b:'carry'},voss:{k:'carry'},tidy:{p:'carry'}},
  overlays:at=>[
    {type:'lower-third',start:at.van+.4,duration:3.4,title:'Not Dr. Gordon Pell',detail:'Thirty-one years in washers'},
    {type:'lower-third',start:at.cutB+.4,duration:3.2,title:'Producer',detail:'Paid in dryer tokens'},
    {type:'lower-third',start:at.voss+.4,duration:1.9,title:'Host of the number one show',detail:'Four thousand interviews. Remembers none.'}
  ],
  sound:(at,{q,bed})=>{
    const steps=(recipe,from,n,gap,gain,pan=0)=>{for(let i=0;i<n;i++)q(recipe,from+i*gap,{gain,duration:.42,pan})};
    const quietAt=at.fix+1.1;
    // The washers hum under everything until Gord fixes them; after that the room is simply quiet.
    bed('amb_studio_room',0,at.title,.8);bed('dishwasher_hum',0,at.title,.3);
    bed('music_mystery_pizzicato',.2,at.arrive+.2,.8,'music',{fadeOut:.3});
    q('commercial_sparkle',at.book+.1,{gain:.35,duration:1});q('keyboard_typing',at.mailA,{gain:.45,duration:1});q('camera_click',at.mailA+2.1,{gain:.28,duration:.25});q('whoosh_fast',at.mailB+1.6,{gain:.22,duration:.6});q('phone_mobile_buzz',at.reply,{gain:.25,duration:1});
    q('door_open_creak',at.arrive+.05,{gain:.32,duration:1.4,pan:.6});steps('footstep_carpet',at.arrive+.5,5,.36,.22,.4);bed('music_warm_pad',at.always-1.4,at.title,.8,'music',{fadeIn:.8,fadeOut:.1});
    q('music_jazz_sting',at.title,{kind:'music',gain:.7,duration:2.6});bed('amb_studio_room',at.title,at.int,.5);
    bed('amb_studio_room',at.int,at.van,.75);bed('dishwasher_hum',at.int,at.van,.35);q('impact_metal_clang',at.int+.5,{gain:.2,duration:1.2});
    bed('music_mystery_pizzicato',at.int+1.2,at.van,.75,'music',{fadeOut:.1});
    bed('amb_outdoor_street',at.van,at.bottom,.9);
    bed('amb_studio_room',at.bottom,at.spin,.75);bed('dishwasher_hum',at.bottom,at.spin,.38);bed('music_warm_pad',at.bottom,at.wipes-.6,.8,'music',{fadeOut:.1});
    bed('music_warm_pad',at.closeK,at.live,.8,'music',{fadeOut:.2});q('phone_mobile_buzz',at.live+.05,{gain:.25,duration:1.5});q('music_suspense_stab',at.oh,{kind:'music',gain:.42,duration:1.6,fadeOut:.3});
    q('gameshow_round_intro',at.damp,{gain:.42,duration:2.6,fadeOut:.4});q('gameshow_correct',at.ans1+2.1,{gain:.32,duration:1.2});q('gameshow_correct',at.ans2+2.6,{gain:.32,duration:1.2});
    bed('music_mystery_pizzicato',at.damp+2.2,at.card1,.65,'music',{fadeOut:.1});q('paper_rustle',at.card1+.1,{gain:.28,duration:1});q('paper_rustle',at.card2+.05,{gain:.28,duration:.8});q('music_comedy_punctuation',at.card2+.5,{kind:'music',gain:.34,duration:1.2});
    q('riser_short',at.spin-1.4,{gain:.3,duration:1.5});bed('dishwasher_hum',at.spin,quietAt,.85,'ambience',{fadeIn:.1,fadeOut:.05});bed('amb_studio_room',at.spin,quietAt,.6);
    for(let i=0;i<7;i++)q('impact_thud',at.spin+.1+i*.72,{gain:.24,duration:.6});q('hull_groan',at.spin+.2,{gain:.22,duration:3.2});q('plate_clink',at.spin+.8,{gain:.24,duration:.7});q('plate_clink',at.spin+2.2,{gain:.2,duration:.7});
    q('impact_metal_clang',at.fix+.45,{gain:.24,duration:.7});q('impact_metal_clang',quietAt,{gain:.3,duration:1.8});
    bed('amb_studio_room',quietAt,at.invoice,.55);
    bed('music_warm_pad',at.ask+.6,at.company,.55,'music',{fadeIn:1.5});bed('music_warm_pad',at.company,at.signoff,.9,'music',{fadeIn:.8,fadeOut:.4});q('music_romantic_swell',at.asked+1,{kind:'music',gain:.6,duration:5});
    bed('amb_studio_room',at.invoice,at.cutB,.6);q('paper_rustle',at.invoice+.1,{gain:.45,duration:1.4});
    bed('amb_kitchen_room',at.cutB,at.stat,.8);bed('dishwasher_hum',at.cutB,at.contract,.4);bed('amb_studio_room',at.stat,at.voss,.6);q('commercial_pop',at.stat+.1,{gain:.5,duration:.35});
    bed('amb_kitchen_room',at.voss,at.contract,.8);bed('music_romantic_swell',at.voss,at.which,.5,'music',{fadeOut:.1});steps('footstep_tile',at.voss+.3,4,.42,.24,.4);
    q('music_comedy_punctuation',at.mind+1.2,{kind:'music',gain:.32,duration:1.2});q('paper_rustle',at.contract+.05,{gain:.5,duration:1.4});
    bed('amb_studio_room',at.contract,at.mugs,.75);bed('music_suspense_pulse',at.contract,at.pet,.4,'music',{fadeOut:.4});steps('footstep_carpet',at.pet-.8,3,.4,.2,.5);
    bed('music_warm_pad',at.packet+1.6,at.mugs,.75,'music',{fadeIn:.8,fadeOut:.1});steps('footstep_carpet',at.huh+.6,3,.45,.18,.5);
    q('light_switch',at.mugs-.12,{gain:.32,duration:.25});bed('amb_studio_room',at.mugs,at.drum,.7);bed('music_mystery_pizzicato',at.mugs+.4,at.tidy,.8,'music',{fadeOut:.6});
    steps('footstep_wood',at.sneakM+.3,3,.46,.3,.4);q('cup_set_down',at.lookM+.1,{gain:.35,duration:.6});steps('footstep_wood',at.sneakK+.3,3,.44,.3,-.4);q('cup_set_down',at.lookK+.1,{gain:.35,duration:.6});
    steps('footstep_stairs',at.tidy-.3,4,.42,.22,.3);q('paper_rustle',at.tidy+2.1,{gain:.45,duration:1.2});bed('music_warm_pad',at.tidy+1.6,at.drum+1.3,.8,'music',{fadeIn:.8,fadeOut:.1});q('cup_set_down',at.mugs2+1.35,{gain:.4,duration:.6});
    bed('amb_kitchen_room',at.drum,at.black,.7,'ambience',{fadeOut:.05});q('door_close',at.drum+1.25,{gain:.32,duration:.8});q('light_switch',at.drum+2.2,{gain:.28,duration:.25});bed('dishwasher_hum',at.drum+2.4,at.black,.9,'ambience',{fadeIn:.8,fadeOut:.05});bed('water_slosh',at.drum+2.4,at.black,.7,'ambience',{fadeOut:.05});
  }
});
export default make;
