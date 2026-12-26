// CARRY ON, episode four: "Handover". Everybody in the warehouse is wearing a wire.
import {show,cast as crew} from './world.mjs';
import * as W from './world.mjs';
import * as A from './ep4-art.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,day,dusk,night,reach,grip,timing} from '../kit.mjs';

// The same two men, once Dougie has knitted for them.
const hatted=(a,id)=>({...a,rig:{...a.rig,accessories:{head_top:id}}});
const guests={mh:hatted(crew.m,'mustard_beanie_head_top'),kh:hatted(crew.k,'forest_pom_beanie_head_top')};
const everyone=['m','k','mh','kh','l','g','b','a','o'];

// A row in which everybody looks at whoever is talking, who looks at `to`.
// In a silent row everybody looks at `look`, who looks at `to`.
const say=(scene,who,seconds,text,camera,{to='camera',look,dir={},...rest}={})=>[scene,who,seconds,text,camera,{...rest,
  dir:Object.fromEntries(everyone.map(a=>[a,{gaze:a===who||a===look?to:who??look??'camera',...(dir[a]??{})}]))}];
const hold=(scene,seconds,camera,o)=>say(scene,null,seconds,'',camera,o);

// Everybody's place in the warehouse, and hands aimed at fixed points in it.
const P={g:[92,706,1.12],l:[248,702,1],mh:[430,700,1],kh:[560,702,1],b:[740,700,1.02],a:[885,700,1],o:[1180,700,1]};
const aim=(who,x,y,hand='right',dy=8)=>({handTarget:reach(Math.round(P[who][0]+x*P[who][2]),Math.round(P[who][1]+(y+dy)*P[who][2]),hand)});

const CL=cam(640,330,1.25,640,326,1.36),TIGHT=cam(640,328,1.36);
const oMK=cam(430,384,1.5),oL=cam(914,384,1.75),oG=cam(600,376,1.65);
const cold=[
  hold('depot',2.8,cam(640,360,1,700,366,1.12),{label:'open',look:'case'}),
  say('depot','l',2.6,'The airline has returned your suitcase.',oL,{to:'k'}),
  say('depot','k',1.6,'KEITH!',oMK,{to:'case',perf:{k:'big-wave'}}),
  say('depot','l',2.6,'He has seen more of the world than I have.',oL,{to:'case'}),
  say('depot','m',2.4,'So tonight we do the actual CRIME.',oMK,{to:'l',perf:{m:'celebrate'}}),
  say('depot','l',2.8,'We say "the Handover", Matthew. There is a form.',oL,{to:'m'}),
  say('depot','g',3.4,'I knitted you both balaclavas. So nobody can identify you.',oG,{to:'k'}),
  hold('knit',2.6,cam(640,360,1,640,350,1.1),{label:'knit'}),
  say('depot','g',2,"So they don't get mixed up.",oG,{to:'m'}),
  say('depot','l',3.2,"Ten o'clock. Dock Nine. Take the bus. Keep the ticket.",cam(760,380,1.35),{to:'m'}),
  say('closeL','l',3.6,'Agent Marsh to Control. Tonight we finally get Big Dougie.',CL,{label:'wireL'}),
  say('closeG','g',3.6,'Detective Pell to Control. Tonight we finally get Linda.',CL,{label:'wireG',to:'none'}),
  ['alone',null,2.8,'',cam(640,360,1,800,376,1.25),{label:'alone'}],
  say('alone','g',1.6,'Night, Linda.',cam(800,380,1.4),{to:'l',label:'nightG'}),
  say('alone','l',1.6,'Night, Douglas.',cam(800,380,1.4),{to:'g'}),
  say('cB','b',3.8,'This is Boone. Tonight I arrest absolutely everyone. Copy that.',CL,{label:'wireB'}),
  say('stop','mh',2.8,'Real criminals, Kyle. Every single one of them.',cam(700,370,1.3,700,374,1.4),{label:'stop',to:'kh'}),
  say('stop','kh',2.2,"And they're all so NICE.",cam(700,382,1.6),{to:'mh',perf:{kh:'warm'}}),
  ['title',null,4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];

const men=cam(495,384,1.65),B=cam(740,384,1.75),L=cam(366,384,1.75),wide=cam(640,360,1),O=cam(914,384,1.7);
// Three microphones, all politely offered to Matthew. Dougie goes over the top.
const out={l:aim('l',116,-318),g:aim('g',92,-404),b:aim('b',-104,-306,'left')};
const act1=[
  hold('dock',3.2,cam(640,360,1.12,640,360,1),{label:'dock',look:'b',to:'none'}),
  say('dock','mh',1.8,'Evening. Crime?',men,{to:'b'}),
  say('dock','b',1.8,'Possibly. Names?',B,{to:'mh'}),
  hold('dock',2.4,wide,{label:'glance',look:'mh',to:'none'}),
  say('dock','mh',1.8,'...Dock Nine.',men,{to:'b'}),
  say('dock','mh',2.2,'And this is Fragile Gravy.',men,{to:'b',perf:{mh:'present'}}),
  say('dock','b',1.8,'His hat says KYLE.',B,{to:'kh'}),
  say('cK','kh',2,"It's a family hat.",TIGHT,{to:'off'}),
  say('meet','l',3,'Good evening, all. The time is ten-oh-two p.m.',cam(512,372,1.25),{label:'meet',to:'b'}),
  say('meet','b',1.8,'I have ten-oh-three.',B,{to:'l'}),
  say('meet','kh',2.2,'Why does everyone keep saying the time?',men,{to:'mh'}),
  say('meet','mh',1.6,'MANNERS, Kyle.',men,{to:'kh'}),
  say('cutL','l',4.6,'Nine undercover operations. This is the first with a rota.',cam(788,384,1.05,788,384,1.3),{label:'cutL'}),
  hold('cutL',1.8,cam(788,380,1.34),{to:'camera',look:'l'}),
  say('cB','b',2.8,'In your own words, then. What are you selling me?',TIGHT,{to:'off',label:'words'}),
  say('cL','l',2.2,"What would YOU say you're buying?",TIGHT,{to:'off'}),
  say('cG','g',2.2,'Bit nearer the knitting, please.',TIGHT,{to:'off'}),
  say('cL','l',2.2,'Would you call this a crime, Mr. Boone?',TIGHT,{to:'off'}),
  say('cB','b',2,'I would if you would.',TIGHT,{to:'off'}),
  say('meet','g',2.2,"I'm happy to go with the group.",cam(512,372,1.25),{to:'l'}),
  say('meet','mh',2.6,"It's CRIME. We're all doing CRIME.",men,{to:'b',label:'crime',perf:{mh:'argue'}}),
  hold('meet',2.4,cam(512,372,1.25),{label:'swing',look:'mh',dir:out}),
  say('meet','l',2.8,'...And once more, towards the stapler?',L,{to:'mh',dir:out})
];

const act2=[
  say('meet','b',2,'Enough. The package, please.',B,{to:'l',label:'deal'}),
  ['packIn',null,2.6,'',cam(640,360,1.05,640,356,1.2),{label:'packIn'}],
  say('meet','b',1.6,'And the gnome?',B,{to:'kh',label:'money'}),
  say('meet','kh',1.8,'Alan is not for sale.',men,{to:'b'}),
  ['cashIn',null,2.6,'',cam(640,360,1.05,640,330,1.2),{label:'cashIn'}],
  say('meet','kh',2,'It says EVIDENCE on it.',men,{to:'mh'}),
  say('meet','b',1.6,"That's the bank.",B,{to:'kh'}),
  say('meet','g',1.8,"Oh, I'm with them.",L,{to:'l'}),
  say('cutB','b',4.6,'This is the most organised crime I have ever attended.',cam(800,384,1.05,788,384,1.3),{label:'cutB'}),
  hold('cutB',2,cam(800,372,1.5),{to:'camera',look:'b'}),
  say('meet','l',2.2,"Lovely. I'll just need a signature.",L,{to:'b',label:'receipt'}),
  hold('deal',2.4,cam(640,360,1.02),{label:'forms',look:'l',to:'b'}),
  say('deal','kh',2,"You've all got the SAME FORM.",men,{to:'b'}),
  say('deal','mh',2.2,"It's an industry standard, Kyle.",men,{to:'kh'}),
  say('deal','l',1.8,'On three, then?',L,{to:'b'}),
  say('cB','b',1.6,'Copy that.',TIGHT,{to:'off',label:'copy'}),
  hold('deal',2.8,cam(640,360,1,640,366,1.1),{label:'freeze',look:'b',to:'none'}),
  say('cL2','l',1.8,'What did you just say?',TIGHT,{to:'off'}),
  say('cB','b',1.8,'...Coffee hat.',TIGHT,{to:'off'}),
  say('deal','g',2,"That's radio talk, that.",L,{to:'b'}),
  say('cB','b',1.6,'How would YOU know?',TIGHT,{to:'off'}),
  say('cG2','g',1.5,'...Roger.',TIGHT,{to:'off'}),
  say('deal','mh',1.7,"Who's ROGER?",men,{to:'kh'}),
  say('deal','l',3.4,'Regional Crime. You are all under arrest. Thank you.',L,{to:'b',label:'badgeL'}),
  say('deal','g',3.4,'Office of Serious Matters. So are you, Linda. Sorry.',L,{to:'l',label:'badgeG'}),
  say('deal','b',2.8,'Fairly Secret Service. So is everybody.',B,{to:'g',label:'badgeB'}),
  hold('deal',1.5,cam(740,384,1.4),{label:'popA',look:'a',to:'camera',dir:{a:aim('a',-6,-140,'left')}}),
  say('deal','a',3.2,'Hi there! Aviation Standards. Thank you for holding.',cam(885,384,1.7),{to:'b'}),
  hold('deal',1.6,cam(860,384,1.4),{label:'popO',look:'o',to:'camera',dir:{o:aim('o',-6,-140,'left')}}),
  say('deal','o',3.2,"Customs. I'm not undercover. I'm just Customs.",O,{to:'a'}),
  ['k9',null,2.4,'',cam(640,360,1.05,600,352,1.25),{label:'k9'}],
  say('deal','o',2.4,'Separate agency. He outranks us all.',O,{to:'dog'}),
  hold('ring',3.2,cam(640,360,1.1,640,360,1),{label:'ring',look:'b',to:'l',dir:{mh:{gaze:'kh'},kh:{gaze:'mh'}}}),
  say('ring','kh',1.8,'Are WE undercover?',men,{to:'mh'}),
  say('ring','mh',2.4,'So deep that nobody told us.',men,{to:'camera'})
];

const act3=[
  say('ring','l',3.1,'I built this entire depot to catch you, Douglas.',L,{to:'g'}),
  say('ring','g',2.4,'I only joined to catch YOU, Linda.',L,{to:'l'}),
  say('ring','b',2.5,'I only bought to catch the supplier.',B,{to:'l'}),
  say('ring','a',1.8,'We were the supplier!',cam(885,384,1.7),{to:'b'}),
  say('cK','kh',1.8,'So who was Crime?',TIGHT,{to:'off'}),
  ['chartIn',null,3.7,'',cam(640,360,1,640,352,1.08),{label:'chart'}],
  say('ring','l',3,'Eleven months. Six agencies. Not one criminal.',L,{to:'b'}),
  hold('ring',3,cam(640,360,1,500,380,1.45),{label:'turn',look:'mh',to:'camera',dir:{kh:{gaze:'camera'}}}),
  say('ring','l',2.7,'Please tell me you two are from somewhere.',L,{to:'kh'}),
  say('cM','mh',2.4,'...We answered the advert.',TIGHT,{to:'off'}),
  say('ring','o',2.2,'Can anybody prove they did anything?',O,{to:'b'}),
  say('ring','kh',1.6,'Oh! I can!',men,{to:'l',label:'can'}),
  ['indexIn',null,3,'',cam(560,360,1.05,700,356,1.15),{label:'index'}],
  say('ring','mh',1.4,'KYLE.',men,{to:'kh'}),
  say('cL2','l',2.8,"...It's INDEXED.",CL,{label:'indexed'}),
  say('ring','o',2,'Then we just need the package.',O,{to:'parcel'}),
  ['openIn',null,3.2,'',cam(640,360,1.02,640,390,1.2),{label:'opened'}],
  say('ring','o',2.9,"That's Biscuit's training dummy. It's gravy.",O,{to:'b'}),
  say('cB','b',2.2,'I have bought gravy.',TIGHT,{label:'gravy'}),
  say('cO','o',3.6,'He found it at customs. He sat on it. I told him to get off.',CL,{to:'off'}),
  say('cK','kh',3.2,'Dougie? Were the wellbeing check-ins pretend?',CL,{to:'off',label:'closeK'}),
  say('cG2','g',3.8,'...Nobody ever told me to do the check-ins.',CL,{label:'closeG'}),
  say('ring','o',2.8,'There is still the matter of one stolen gnome.',O,{to:'mh',label:'matter'}),
  say('cA','kh',1.8,"He's called Alan.",TIGHT,{to:'off'}),
  say('ring','mh',2,"...We'll come quietly.",men,{to:'o'}),
  hold('lost',3,cam(640,360,1,640,366,1.06),{label:'lost',look:'l',to:'mh'}),
  say('lost','l',2.4,"I've lost a suitcase. It's blue.",cam(900,384,1.6),{to:'mh',label:'lostL'}),
  ['blues',null,2.6,'',cam(560,380,1.15,720,380,1.15),{label:'blues'}],
  say('lost','mh',1.8,'Third from the left.',cam(545,384,1.6),{to:'l'}),
  say('lost','l',1.4,'...How?',cam(900,384,1.7),{to:'mh'}),
  say('lost','mh',2.8,'You told us never to lose sight of it.',cam(480,384,1.7),{to:'l',label:'sight'}),
  say('alans','kh',3.3,'Also, there are two Alans now. I only brought one.',cam(640,360,1.04,640,360,1.12),{label:'alans',offscreen:true}),
  say('lost','l',2.2,'You two are extremely good at this.',cam(900,384,1.7),{to:'mh'}),
  say('lost','mh',2,'I know. I feel sick.',cam(545,384,1.6),{to:'kh'}),
  say('lost','kh',2.2,'Sign here, here and here.',cam(720,376,1.35),{to:'l',label:'sign'}),
  say('closeL3','l',2.6,'...In triplicate.',CL,{label:'trip'})
];
const tag=[
  ['nap',null,5.4,'',cam(640,360,1.05,600,356,1.2),{label:'nap'}],
  ['spy',null,3.2,'',cam(640,360,1.1,640,356,1.18),{label:'blip'}],
  ['nap',null,2.8,'',cam(700,356,1.3),{label:'ears'}],
  ['spy',null,5.4,'',cam(740,356,1.18,760,332,1.24),{label:'spy'}],
  ['notice',null,7.2,'',cam(640,360,1.05,640,372,1.18),{label:'notice'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,54],[act1,56],[act2,76],[act3,88],[tag,26]];

// The name on each hat is a separate patch, so it follows the head: one patch for
// every stretch in which its owner keeps looking the same way.
const brim={mh:{left:[-5,-377,-7],ahead:[9,-380,0],right:[11,-380,6]},kh:{left:[-13,-374,-8],ahead:[-8,-374,-2],right:[6,-375,5]}};
const {lines}=timing(acts);
function names(scene,xs){
  return ['mh','kh'].filter(who=>who in xs).flatMap(who=>{
    const runs=[];
    for(const {row,start} of lines.filter(l=>l.row[0]===scene)){
      const x=xs[row[5]?.dir?.[who]?.gaze],way=x===undefined?'ahead':x<xs[who]?'left':'right';
      if(runs.at(-1)?.way!==way)runs.push({way,start});
    }
    return runs.map(({way,start},i)=>{const [x,y,rotation]=brim[who][way];
      return prop(`name-${who}${i}`,A.patch(who==='mh'?'MATTHEW':'KYLE'),x,y,950,{ownerId:who,rotation,start:i?start:0,...(runs[i+1]?{end:runs[i+1].start}:{})})});
  });
}
const floor={...Object.fromEntries(Object.entries(P).map(([id,[x]])=>[id,x])),dog:1045,parcel:622};
const stand=(id,z,o)=>put(id,P[id][0],P[id][1],P[id][2],{z,...o});
const held=(id,art,who,x,y,z,o={})=>prop(id,art,x,y,z,{ownerId:who,...o});
const bud=()=>held('bud',A.carnation(),'b',22,-282,902);

const scenes=at=>{
  const crates=(open=9999)=>[prop('crateA',A.bigCrate(150,210,'GRAVY'),885,704,640),prop('crateB',A.bigCrate(270,210,'ALSO GRAVY'),1110,704,641),prop('peep',A.eyes(),1110,528,642,{end:open})];
  const goods=[prop('box',A.box(),650,704,700),prop('money',W.suitcase('#3b4550'),805,704,701,{scale:.6})],haul=[prop('parcel',W.parcel(),622,548,703),prop('alan',W.gnome(),692,576,703,{scale:.75})];
  const badge=(id,who,x,y,start)=>held(id,W.badge(),who,x,y,905,{scale:1.3,start});
  const ham=()=>held('ham',W.sandwich(),'kh',62,-218,900,{scale:.9});
  // One face, very large. `off` is where the other person is standing.
  const face=(id,name,who,setX,off,props=[],{set=W.warehouse(),light=night,scale=2.4}={})=>({id,name,...light,backdrop:A.near(set,setX,300,1.6),placements:[put(who,640,1130,scale,{z:500})],
    props:[...props,...(off?[prop('off',A.nothing(),off,420,10)]:[]),...names(id,{[who]:640,off})]});
  return [
    {id:'depot',name:'Head office',...day,backdrop:W.office(),placements:[put('m',220,704,1,{z:500}),put('k',360,706,1,{z:501}),put('g',600,706,1.12,{z:499}),put('l',1000,694,1,{z:600})],
      props:[prop('desk',W.desk(),960,704,800),prop('case',A.hatCase(),800,556,812),held('knitG',A.knitting(),'g',58,-232,850)]},
    {id:'knit',name:'Balaclavas',...day,backdrop:A.hats(),placements:[],props:[]},
    face('closeL','The stapler','l',930,0,[held('stap',A.stapler(),'l',62,-306,600)],{set:W.office(),light:dusk}),
    face('closeG','The knitting','g',420,0,[held('knit2',A.knitting(),'g',66,-302,600,{scale:.85})],{set:W.office(),light:dusk}),
    {id:'alone',name:'Head office, after hours',...dusk,backdrop:W.office(),placements:[put('g',690,706,1.12,{z:499}),put('l',1000,694,1,{z:600})],
      props:[prop('desk',W.desk(),960,704,800),held('knit3',A.knitting(),'g',-62,-296,850),held('stap3',A.stapler(),'l',62,-300,850)]},
    {id:'stop',name:'The night bus',...night,backdrop:A.busStop(),placements:[put('mh',640,702,1,{z:500}),put('kh',790,704,1,{z:501})],props:[...names('stop',{mh:640,kh:790}),prop('case',A.hatCase(),500,704,520),held('ham',W.sandwich(),'kh',62,-222,900,{scale:.9})]},
    {id:'title',name:'Title card',...day,backdrop:W.title('Episode four: Handover'),placements:[],props:[]},
    {id:'dock',name:'Dock Nine',...night,backdrop:W.warehouse(),placements:[{...stand('mh',500),x:150,path:[{at:at.dock+2.4,x:430,y:700}]},{...stand('kh',501),x:10,path:[{at:at.dock+2.6,x:560,y:702}]},stand('b',502)],
      props:[...names('dock',floor),...crates(),...goods,bud(),prop('case',A.hatCase(),650,576,702,{start:at.dockEnd}),held('case0',A.hatCase(),'kh',108,-112,702,{end:at.dockEnd,scale:.9})]},
    {id:'meet',name:'The handover',...night,backdrop:W.warehouse(),
      placements:[{...stand('g',498),x:-70,path:[{at:at.meet+1.7,x:P.g[0],y:P.g[1]}]},{...stand('l',499),x:75,path:[{at:at.meet+1.5,x:P.l[0],y:P.l[1]}]},stand('mh',500),stand('kh',501),stand('b',502)],
      props:[...names('meet',floor),...crates(),...goods,prop('case',A.hatCase(),650,576,702,{end:at.money}),...haul.map(p=>({...p,start:at.money})),
        ...[[0,at.swing],[at.deal,9999]].flatMap(([start,end],i)=>[held('knitA'+i,A.knitting(),'g',62,-250,900,{start,end}),held('stapA'+i,A.stapler(),'l',78,-262,901,{start,end}),{...bud(),id:'budA'+i,start,end}]),
        held('knitB',A.knitting(),'g',92,-408,900,{start:at.swing,end:at.deal}),held('stapB',A.stapler(),'l',116,-318,901,{start:at.swing,end:at.deal}),held('budB',A.carnation([126,32]),'b',-104,-314,902,{start:at.swing,end:at.deal})]},
    {id:'deal',name:'The same form',...night,backdrop:W.warehouse(),
      placements:[...['g','l','mh','kh','b'].map((a,i)=>stand(a,498+i)),stand('a',503,{start:at.popA,y:960,path:[{at:at.popA+.4,x:P.a[0],y:P.a[1]}]}),stand('o',504,{start:at.popO,y:960,path:[{at:at.popO+.4,x:P.o[0],y:P.o[1]}]})],
      props:[...names('deal',floor),...crates(at.popO),...goods,...haul,ham(),bud(),
        ...[['g',74,-250,at.badgeG],['l',84,-256,at.badgeL],['b',-84,-256,at.badgeB]].map(([who,x,y,end])=>held('form'+who,W.form(),who,x,y,903,{start:at.forms,end,scale:.95})),
        badge('badgeL','l',84,-262,at.badgeL),badge('badgeG','g',74,-256,at.badgeG),badge('badgeB','b',-84,-262,at.badgeB),badge('badgeA','a',-80,-262,at.popAEnd),badge('badgeO','o',-74,-262,at.popOEnd),
        prop('dog',W.dog(),1045,610,505,{start:at.popO+.8,path:[{at:at.popO+1.2,x:1045,y:478}]})]},
    {id:'cutL',name:'Documentary corner',...day,backdrop:A.kitchenette(),placements:[put('l',800,830,1.42)],props:[]},
    {id:'cutB',name:'Documentary corner, darker',...night,backdrop:A.near(W.warehouse(),760,330,1.35),placements:[put('b',800,830,1.42)],props:[bud()]},
    face('cB','Mr. Boone','b',760,30,[bud()]),
    face('cL','Linda and the stapler','l',420,1250,[held('stap',A.stapler(),'l',62,-306,600)]),
    face('cL2','Linda','l',420,1250),
    face('cG','Dougie and the knitting','g',400,1250,[held('knit2',A.knitting(),'g',66,-302,600,{scale:.85})]),
    face('cG2','Dougie','g',400,1250),
    face('cK','Kyle','kh',640,30,[],{scale:2.35}),
    face('cM','Matthew','mh',560,30,[],{scale:2.35}),
    face('cA','Kyle and Alan','kh',640,1250,[held('alan',W.gnome(),'kh',70,-266,600,{scale:.62})],{scale:2.35}),
    face('cO','Officer Marchetti','o',860,30),
    {id:'packIn',name:'The package',...night,backdrop:A.openCase(),placements:[],props:[prop('pack',W.parcel(),620,360,20,{scale:3.4}),prop('alan',W.gnome(),880,500,19,{scale:2.1})]},
    {id:'cashIn',name:'The money',...night,backdrop:A.cash(),placements:[],props:[]},
    {id:'k9',name:'The sixth agency',...night,backdrop:A.near(W.warehouse(),1000,380,1.5),placements:[],props:[prop('dog',W.dog(),700,390,20,{scale:3.2}),prop('collar',W.badge(),566,400,21,{scale:2.2})]},
    {id:'ring',name:'Six badges',...night,backdrop:W.warehouse(),placements:['g','l','mh','kh','b','a','o'].map((a,i)=>stand(a,498+i)),
      props:[...names('ring',floor),...crates(.01),...goods,...haul,bud(),badge('badgeL','l',72,-262),badge('badgeG','g',74,-256),badge('badgeB','b',-84,-262),badge('badgeA','a',-80,-262),badge('badgeO','o',-74,-262),
        held('lanM',A.lanyard('COURIER',1,.55),'mh',-38,-250,906,{start:at.ring+.7,end:at.turnEnd}),held('lanK',A.lanyard('COURIER',1,.55),'kh',38,-250,906,{start:at.ring+1.1,end:at.turnEnd}),held('book',A.binder(),'kh',34,-232,906,{start:at.can}),
        prop('dog',W.dog(),1045,478,505)]},
    {id:'chartIn',name:'Who was Crime?',...day,backdrop:A.chart(),placements:[],props:[['POLICE',700,190,.5],['POLICE',360,348,1],['ALSO POLICE',700,348,1.5],['JUST GEOFF',1030,348,2.3]].map(([t,x,y,s],i)=>prop('st'+i,A.stamp(t,i===3?'#2f9a50':'#1d4f86',31,200,i%2?5:-6),x,y,20+i,{start:at.chart+s,scale:1.9,path:[{at:at.chart+s+.14,x,y,scale:1}]}))},
    {id:'indexIn',name:'Receipts',...night,backdrop:A.receipts(),placements:[],props:[]},
    {id:'openIn',name:'Gravy',...night,backdrop:A.opened(),placements:[],props:[prop('puff',A.steam(),640,290,20)]},
    {id:'lost',name:'Lost property',...day,backdrop:A.lostProperty(),placements:[put('mh',470,700,1,{z:500}),put('kh',620,702,1,{z:501}),put('l',1360,700,1,{z:900,path:[{at:at.lostEnd-.3,x:900,y:700}]})],
      props:[...names('lost',{mh:470,kh:620,l:900}),prop('counter',A.counterFront(),545,704,800),prop('stamps',W.form(),640,556,812,{scale:.9,start:at.sign}),prop('ham',W.sandwich(),560,558,812),prop('gnomeA',W.gnome(),338,572,812,{scale:.8}),prop('gnomeB',W.gnome(),396,572,813,{scale:.8}),prop('found',A.blueHat(),725,570,812,{scale:.95,start:at.sight})]},
    {id:'blues',name:'Eleven blue suitcases',...day,backdrop:A.shelf(),placements:[],props:Array.from({length:11},(_,i)=>prop('blue'+i,A.blueHat(),94+i*109,474,20,{scale:.8}))},
    {id:'alans',name:'Two Alans',...day,backdrop:A.gnomeShelf(false),placements:[],props:[prop('gnA',W.gnome(),450,520,30,{scale:3}),prop('gnB',W.gnome(),830,520,31,{scale:3}),prop('blip',A.recorder(),830,462,32,{scale:.8}),prop('cardA',A.nameCard('ALAN'),580,528,33),prop('cardB',A.nameCard('ALAN?'),960,528,33)]},
    {id:'closeL3',name:'Linda, proud',...day,backdrop:A.near(A.lostProperty(),900,280,1.5),placements:[put('l',640,1130,2.4,{z:500})],props:[]},
    {id:'nap',name:'Retirement',...night,backdrop:A.lostProperty(true),placements:[],props:[prop('counter',A.counterFront(),640,704,20,{scale:1.65}),prop('cush',A.cushion(),570,474,21,{scale:1.35}),prop('dogA',W.dog(),570,370,22,{scale:1.45,end:at.ears+.5}),prop('dogB',W.dog(),570,370,22,{scale:1.45,flip:true,start:at.ears+.5}),
      prop('tagA',A.lanyard('BISCUIT'),512,388,23,{scale:.95,end:at.ears+.5}),prop('tagB',A.lanyard('BISCUIT'),628,388,23,{scale:.95,start:at.ears+.5}),prop('ham',W.sandwich(),370,458,24,{scale:1.2}),prop('alanA',W.gnome(),850,484,24,{scale:1.25}),prop('alanB',W.gnome(),960,484,24,{scale:1.25}),prop('blip',A.recorder(),960,460,25,{scale:.5})]},
    {id:'spy',name:'The second Alan',...night,backdrop:A.gnomeShelf(),placements:[],props:[prop('gnA',W.gnome(),450,520,30,{scale:3}),prop('gnB',W.gnome(),830,520,31,{scale:3}),prop('blip',A.recorder(),830,462,32,{scale:.8}),prop('cardA',A.nameCard('ALAN'),580,528,33),prop('cardB',A.nameCard('ALAN?'),960,528,33),
      prop('aerial',A.antenna(),830,300,29,{scale:1.3,start:at.spy+.5,path:[{at:at.spy+1.3,x:830,y:184}]}),prop('says',A.bubble(),1040,190,40,{scale:.95,start:at.spy+2.6})]},
    {id:'notice',name:'Days since we were noticed',...night,backdrop:A.posterWall(),placements:[],props:['412','411','398','260','97','12','0'].map((n,i,all)=>prop('n'+i,A.flap(n,n==='0'?'#a3241d':'#2f9a50'),640,465,20,{...(i?{start:at.notice+2.2+i*.26}:{}),...(i<all.length-1?{end:at.notice+2.2+(i+1)*.26}:{})}))},
    {id:'black',name:'Cut to black',...day,backdrop:black(),placements:[],props:[]}
  ];
};

const looks={
  depot:{l:{emotion:'impatient'},g:{handTarget:grip('knitG','right',[0,40]),emotion:'warm'},k:{emotion:'warm'},m:{emotion:'triumphant'}},
  closeL:{l:{emotion:'suspicious',handTarget:reach(800,424)}},cL:{l:{emotion:'suspicious',handTarget:reach(800,424)}},
  closeG:{g:{emotion:'suspicious',handTarget:grip('knit2','right',[0,44])}},cG:{g:{emotion:'warm',handTarget:grip('knit2','right',[0,44])}},
  alone:{l:{gaze:'camera',emotion:'suspicious',handTarget:grip('stap3','right',[0,42])},g:{gaze:'none',emotion:'suspicious',handTarget:grip('knit3','left',[0,42])}},
  stop:{mh:{emotion:'confident'},kh:{emotion:'warm',handTarget:grip('ham','right',[0,40])}},
  dock:{b:{emotion:'deadpan'},mh:{emotion:'confident'},kh:{emotion:'warm'}},
  meet:{l:aim('l',78,-262),g:{...aim('g',62,-250),emotion:'warm'},b:{emotion:'deadpan'}},
  deal:{l:aim('l',84,-256,'right',32),g:{...aim('g',74,-250,'right',32),emotion:'warm'},b:{...aim('b',-84,-256,'left',32),emotion:'deadpan'},kh:aim('kh',62,-218),a:{...aim('a',-80,-262,'left',32),emotion:'warm'},o:{...aim('o',-74,-262,'left',32),emotion:'suspicious'}},
  cutL:{l:{gaze:'camera',emotion:'deadpan'}},cutB:{b:{gaze:'camera',emotion:'deadpan'}},cB:{b:{emotion:'deadpan'}},cL2:{l:{emotion:'warm'}},cG2:{g:{emotion:'warm'}},cK:{kh:{emotion:'shy'}},cM:{mh:{emotion:'nervous'}},cO:{o:{emotion:'exhausted'}},
  cA:{kh:{emotion:'warm',handTarget:reach(806,518)}},closeL3:{l:{gaze:'camera',emotion:'warm'}},lost:{l:{emotion:'neutral'},mh:{emotion:'confident'},kh:{emotion:'warm'}}
};
looks.ring={...looks.deal,l:aim('l',72,-262,'right',32),mh:{emotion:'nervous'},kh:{emotion:'warm'}};
// Lanyards up while everybody else is showing a badge; later, the binder.
{let from=act2.findIndex(r=>r[5]?.label==='ring'),up=[...act2.slice(from),...act3.slice(0,act3.findIndex(r=>r[5]?.label==='turn')+1)],can=act3.findIndex(r=>r[5]?.label==='can');
  for(const r of up)if(r[0]==='ring'){Object.assign(r[5].dir.mh,aim('mh',-46,-232,'left'));Object.assign(r[5].dir.kh,aim('kh',46,-232))}
  for(const r of act3.slice(can))if(r[0]==='ring')Object.assign(r[5].dir.kh,aim('kh',62,-206))}

const make=()=>show.build({
  number:4,name:'Handover',brief:'The package, the money, and six agencies who would all like somebody else to say the word first.',acts,guests,scenes,looks,
  overlays:at=>[
    {type:'lower-third',start:at.open+.4,duration:2.4,title:'The Organisation',detail:'Regional head office. Bins go out on Thursdays.'},
    {type:'lower-third',start:at.dock+.3,duration:2.6,title:'Dock Nine, 10:00 p.m.',detail:'Everyone has arrived early to be suspicious'},
    {type:'lower-third',start:at.cutL+.4,duration:3.4,title:'Regional Manager',detail:'Also a police officer. Please do not tell Dougie.'},
    {type:'lower-third',start:at.cutB+.4,duration:3.6,title:'The Buyer',detail:'This is his excited face'},
    {type:'lower-third',start:at.lost+.3,duration:2.6,title:'Airport Lost Property',detail:'Community service: hour four of sixty'},
    {type:'lower-third',start:at.nap+1.2,duration:3,title:'Biscuit (retired)',detail:'Head of Wellbeing'}
  ],
  sound:(at,{q,bed})=>{
    // Cold open
    bed('amb_office',0,at.wireB,.8);bed('music_mystery_pizzicato',.3,at.wireL,.85,'music');bed('music_suspense_pulse',at.wireL,at.alone+.8,.6,'music',{fadeOut:.2});
    bed('amb_studio_room',at.wireB,at.stop,.8);bed('amb_outdoor_street',at.stop,at.title,.8);q('music_jazz_sting',at.title,{kind:'music',gain:.65,duration:2.6});bed('amb_outdoor_street',at.title,at.dock,.45);
    q('fabric_rustle',at.knit+.1,{gain:.4,duration:.9});q('commercial_sparkle',at.knit+.3,{gain:.3,duration:1});q('door_close',at.wireL-.35,{gain:.45,duration:.8});
    for(const t of [at.wireL+.05,at.wireG+.05,at.wireB+.05])q('radio_squelch',t,{gain:.35,duration:.9});q('light_switch',at.nightG-.1,{gain:.4,duration:.25});
    // The warehouse
    bed('amb_studio_room',at.dock,at.cutL,.85);bed('music_suspense_pulse',at.dock,at.glance,.7,'music',{fadeOut:.2});bed('music_mystery_pizzicato',at.glance+2,at.cutL,.75,'music');
    bed('amb_kitchen_room',at.cutL,at.words,.7);bed('amb_studio_room',at.words,at.cutB,.85);bed('music_suspense_pulse',at.words,at.crime,.85,'music',{fadeOut:.1});
    bed('amb_studio_room',at.cutB,at.lost,.8);bed('music_mystery_pizzicato',at.deal,at.cutB,.75,'music');bed('music_mystery_pizzicato',at.receipt,at.copy,.8,'music',{fadeOut:.1});
    q('footsteps_walk',at.dock+.1,{gain:.4,duration:2.6,fadeOut:.3});q('carton_thump',at.dockEnd,{gain:.45,duration:.55});q('footstep_concrete',at.meet+.2,{gain:.4,duration:.42});q('footstep_concrete',at.meet+.8,{gain:.4,duration:.42});
    q('cup_set_down',at.cutLEnd,{gain:.35,duration:.6});q('radio_squelch',at.swing+.1,{gain:.4,duration:.9});q('fabric_rustle',at.swing,{gain:.4,duration:.9});q('clipboard_clack',at.swing+.9,{gain:.4,duration:.5});
    q('drawer_metal',at.packIn,{gain:.4,duration:.8});q('drawer_metal',at.cashIn,{gain:.4,duration:.8});q('music_comedy_punctuation',at.cashIn+1,{kind:'music',gain:.45,duration:1.2});
    for(const s of [.1,.5,.9])q('paper_rustle',at.forms+s,{gain:.45,duration:1.4});q('hull_groan',at.freeze+.6,{gain:.25,duration:2,fadeOut:.4});
    // Badges
    bed('music_suspense_pulse',at.badgeL,at.ring,.75,'music');bed('music_mystery_pizzicato',at.ring+1.2,at.turn,.7,'music',{fadeOut:.1});
    for(const t of [at.badgeL,at.badgeG,at.badgeB])q('clipboard_clack',t+.15,{gain:.6,duration:.5});for(const t of [at.popA,at.popO]){q('carton_thump',t,{gain:.6,duration:.55});q('whoosh_fast',t+.05,{gain:.35,duration:.6})}
    q('gameshow_reveal',at.k9+.1,{gain:.4,duration:1.8});q('fabric_rustle',at.ring+.7,{gain:.4,duration:.9});for(const s of [.5,1,1.5,2.3])q('impact_thud',at.chart+s+.12,{gain:.55,duration:.7});q('gameshow_correct',at.chart+2.5,{gain:.3,duration:1.4});
    q('fabric_rustle',at.turn+.5,{gain:.35,duration:.9});q('music_comedy_punctuation',at.turn+2,{kind:'music',gain:.45,duration:1.2});q('book_drop',at.index+.05,{gain:.55,duration:.8});q('paper_rustle',at.index+.7,{gain:.45,duration:1.4});
    q('music_romantic_swell',at.indexed,{kind:'music',gain:.6,duration:3.6,fadeOut:.8});q('paper_tear',at.opened-.1,{gain:.5,duration:.7});q('music_suspense_stab',at.opened+.2,{kind:'music',gain:.4,duration:2.4});q('music_sad_trombone',at.gravy+.8,{kind:'music',gain:.35,duration:2.2,fadeOut:.4});
    bed('music_warm_pad',at.closeK,at.lost,.8,'music');
    // Lost property, and afterwards
    bed('amb_newsroom',at.lost,at.nap,.5);bed('music_warm_pad',at.lost,at.trip,.65,'music');q('footsteps_walk',at.lost+.1,{gain:.3,duration:2.4,fadeOut:.3});q('music_comedy_punctuation',at.blues+1.3,{kind:'music',gain:.4,duration:1.2});q('carton_thump',at.sight-.1,{gain:.45,duration:.55});
    q('radio_squelch',at.alans+1.6,{gain:.2,duration:.9});q('clipboard_clack',at.sign+.4,{gain:.45,duration:.5});q('music_fanfare_short',at.trip+.7,{kind:'music',gain:.4,duration:2.2});
    bed('amb_studio_room',at.nap,at.black,.75);bed('music_warm_pad',at.nap,at.blip+.2,.8,'music');bed('music_mystery_pizzicato',at.ears,at.notice+2,.75,'music',{fadeOut:.2});
    q('radio_squelch',at.blip+.7,{gain:.35,duration:.9});q('fabric_rustle',at.ears+.4,{gain:.35,duration:.9});q('drawer_open',at.spy+.5,{gain:.3,duration:.7});q('radio_squelch',at.spy+2.5,{gain:.45,duration:.9});
    q('gameshow_wheel_tick',at.notice+2.3,{gain:.45,duration:1.2});q('impact_thud',at.notice+3.76,{gain:.7,duration:.7});q('music_suspense_stab',at.notice+4.2,{kind:'music',gain:.45,duration:2.4});
  }
});
export default make;
