// HIGH WATER, episode one: "Good Time?" A keeper, a neighbour, ten words a day,
// and one flash that is not in the official pattern.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,shake,timing,day,dusk,night,grip,reach} from '../kit.mjs';

// Camera positions. Ida stands near x 330 on the jetty; Gordon fills the right.
const wide=cam(640,360,1),push=cam(640,360,1,650,356,1.1),two=cam(590,340,1.2),oI=cam(420,318,1.65),oP=cam(400,320,1.7),oC=cam(420,320,1.6);
const trio=cam(470,330,1.4),CU=cam(640,330,1.25,640,326,1.36),gc=cam(640,360,1,640,350,1.1),gcIn=cam(640,340,1.15,640,330,1.3);
// Gordon's lines: mood drives his drawn face, and his mouth moves while he has the caption.
const G=(scene,s,text,camera,mood,o={})=>[scene,'g',s,text,camera,{...o,g:mood,offscreen:true}];
const q=(scene,s,camera,o={})=>[scene,null,s,'',camera,o];

const cold=[
  q('dawn',4,cam(640,360,1.02,660,350,1.14),{label:'open'}),
  ['dawn','i',2.6,'Six a.m. No wind. No post. No people.',oI],
  ['dawn','i',1.8,'Listen to that.',oI],
  q('dawn',2.6,wide,{label:'hush'}),
  ['log','i',3.2,'Log. Weather: fine. Events: none.',cam(640,360,1,640,350,1.08),{label:'log1',offscreen:true}],
  ['dawn','i',3,'Thirty-one years of "none". My personal best.',oI],
  ['kit','i',2.4,'Tea. Chair. Nothing.',cam(640,360,1,610,360,1.1),{label:'kit'}],
  q('kit',2.2,cam(560,360,1.2),{label:'slosh'}),
  q('kitE',3.4,cam(720,340,1.1,760,330,1.25),{label:'eye'}),
  ['kitE','i',2,'...That was a window.',cam(560,340,1.3)],
  ['kitE','i',2.6,'It still is. There is something IN it.',cam(640,340,1.15)],
  q('reveal',4,cam(640,360,1.3,640,360,1),{label:'reveal',g:'happy'}),
  G('reveal',2,'Hi.',wide,'happy',{label:'hi'}),
  G('gcDay',3,'Is this a good time?',gc,'happy'),
  ['reveal','i',1.5,'No.',cam(640,330,1.4),{label:'no'}],
  q('reveal',2.2,cam(640,350,1.1),{g:'sad'}),
  G('gcDay',3.6,'Is there a bad time that would work better?',gcIn,'wide',{label:'worse'}),
  ['title',null,4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  G('quay',3,"I'm Gordon. I've moved in.",wide,'happy',{label:'quay'}),
  ['quay','i',1.6,'Move out.',oI],
  G('quay',3.6,'I came a very long way. Mostly sideways.',two,'happy'),
  ['quay','i',2.6,'What do you want? Fish?',oI],
  G('gcDay',2,'To talk.',gc,'wide',{label:'talk'}),
  ['quay','i',2,'About what?',oI],
  G('gcDay',3,"About how I've been feeling.",gcIn,'sad'),
  ['cuI','i',2.4,'I have a lighthouse to run.',CU,{label:'cuI'}],
  G('quay',2.4,'Does it run now?',two,'happy'),
  ['cuI','i',2.8,'It comes on at dusk. By itself. Perfectly.',CU],
  G('quay',2.8,"So you're free until dusk!",two,'happy'),
  q('quay',2.4,cam(330,318,1.7),{label:'stare',dir:{i:{gaze:'camera'}}}),
  q('council',2.8,wide,{label:'council',g:'happy'}),
  ['council','p',2.8,'Miss Thole. There is a... that.',oP],
  ['council','c',3.4,'The regatta is Saturday. He is in lanes one to six!',oC,{perf:{c:'argue'}}],
  G('council',2.6,"Hi! I'm in lane feelings.",two,'happy'),
  ['bylaw','p',4,'Bylaw nine. No creature may moor here without a permit.',cam(640,360,1,640,350,1.1),{label:'bylaw',offscreen:true}],
  ['council','p',3.2,'He goes before the regatta. Or we act.',oP],
  ['council','i',2.2,'Act how?',oI],
  ['council','p',2.6,'We will form a subcommittee.',oP],
  ['council','c',1.8,'A SMALL one!',oC],
  ['council','i',3,'I want him gone more than you do.',oI,{label:'want'}],
  G('gcDay',3,'...More than THEY do?',gcIn,'sad'),
  ['council','i',2,'By miles.',oI],
  ['post','w',3.6,"I deliver here Fridays. She's never had a visitor.",cam(640,330,1.4),{label:'post'}],
  ['post','w',3.4,'I brought her a birthday card once. She returned it.',cam(640,330,1.55)],
  q('post',2.4,cam(640,330,1.55,640,326,1.65),{label:'postStare'})
];
const act2=[
  ['rules','i',3,'House rules. You get ten words a day.',oI,{label:'rules',g:'happy'}],
  G('rules',2.2,'Ten! For me?',two,'wide'),
  ['rules','i',1.6,"That's three.",oI,{dir:{i:{emotion:'deadpan'}}}],
  G('gcDay',3,'My mother',gcIn,'sad',{label:'mother'}),
  ['rules','i',3,'Tomorrow. You can finish tomorrow.',oI],
  ['log','i',3,'Day two. Plan: find him somewhere else.',wide,{label:'log2',offscreen:true}],
  ['rules','i',3.8,'There is a lovely bay up the coast. Very roomy.',oI,{label:'bay',g:'happy'}],
  G('rules',2.4,'Would you visit?',two,'wide'),
  ['rules','i',1.6,'Never.',oI],
  G('gcDay',3,"I'm going to need a moment.",gcIn,'shut'),
  q('tide',3.6,cam(640,360,1.05,640,360,1),{label:'tide',g:'sad'}),
  ['tide','i',2.8,'Are you crying the tide in?',oI],
  G('tide',3,"I'm a very physical person.",two,'sad'),
  ['tide','i',2.2,'These were DRY socks.',oI],
  ['horn','i',4,'Day three. The foghorn. Nothing likes the foghorn.',oI,{label:'horn',g:'happy'}],
  q('horn',2.6,shake(640,360,1.1,7),{label:'blare',g:'wide'}),
  G('horn',2.8,'You SING?',two,'wide'),
  q('gcDay',3,shake(640,360,1.1,9),{label:'duet',g:'shut'}),
  G('gcDay',3.4,'I never had anyone to duet with!',gc,'happy'),
  ['horn','i',3.6,'STOP. Ten minutes of feelings. Then you LEAVE.',oI,{perf:{i:'argue'}}],
  G('gcNight',3.6,'Okay. So. The sea is very big.',gc,'happy',{label:'sunset'}),
  G('gcNight',3.6,"And I'm the only one in it who's this size.",gcIn,'sad'),
  ['night','i',2.4,'Nine minutes.',oI,{label:'night',g:'sad'}],
  G('night',3.6,'For years I just floated. In the dark.',two,'shut'),
  G('gcNight',3,'Then I saw a light.',gcIn,'wide',{label:'saw'}),
  ['night','i',2.8,'It is a lighthouse. That is the job.',oI],
  G('gcNight',3.6,'Two short. One long. And then a little one.',gcIn,'shut',{label:'code'}),
  q('cuN',3,CU,{label:'freeze'}),
  ['cuN','i',2.2,'...The lamp sticks.',CU],
  G('gcNight',3,'Every night? For thirty-one years?',gc,'happy'),
  ['pattern',null,4.4,'',cam(640,360,1,640,350,1.1),{label:'pattern'}],
  G('gcNight',3.4,'I thought the little one was for me.',gcIn,'happy',{label:'forme'}),
  ['cuN','i',2.6,"It isn't for anyone.",CU,{dir:{i:{gaze:'none',emotion:'shy'}}}],
  ['night','i',2,'Go home, Gordon.',oI,{label:'go',g:'sad'}]
];
const act3=[
  q('gcNight',2,gcIn,{g:'flat',label:'hurt'}),
  G('gcNight',2.2,'...Okay.',gcIn,'flat'),
  q('sink',4,cam(640,360,1.1,640,360,1),{label:'sink'}),
  q('empty',3,wide,{label:'empty'}),
  ['empty','i',2.6,'There. Lovely.',oI],
  ['kit2','i',2.4,'Tea. Chair. Nothing.',cam(640,360,1.1),{label:'kit2'}],
  q('kit2',2.4,cam(760,330,1.3,780,320,1.45),{label:'window'}),
  q('log4',3,cam(640,360,1.05,640,350,1.12),{label:'log4'}),
  ['fogq','p',3.4,'Regatta day. I cannot see the regatta.',oP,{label:'fog'}],
  ['fogq','c',3.8,'Twelve boats out there! I have lost twelve boats!',oC,{perf:{c:'argue'}}],
  ['fogq','p',2.4,'Miss Thole. The lamp!',oP],
  ['lampS','i',2.8,"It's on. In this, it's a candle.",cam(700,340,1.3),{label:'lampS'}],
  ['lampS','i',2.8,'Unless someone is looking for it.',cam(640,350,1.15)],
  q('crank',5.4,cam(600,360,1.05,560,360,1.12),{label:'crank'}),
  q('lampS',2.6,cam(820,330,1.5),{label:'hesitate',dir:{i:{gaze:'lamp',emotion:'shy'}}}),
  q('crank',2.6,cam(560,360,1.15),{label:'little'}),
  q('glowS',3.2,cam(640,360,1,700,350,1.2),{label:'glow'}),
  q('rise',3.6,wide,{label:'rise'}),
  G('rise',3,'You did the little one.',wide,'happy'),
  ['rise','i',2,'The lamp sticks.',oI],
  G('gcFog',1.8,'Mm.',gcIn,'happy'),
  ['rise','i',3,'There are twelve boats lost in this.',oI],
  G('gcFog',4.2,"Boats! Follow my voice. You're doing really well.",gc,'happy',{label:'guide'}),
  q('boats',2.6,wide,{label:'boats',g:'happy'}),
  G('boats',4,'Left a bit. How are we all feeling about left?',wide,'happy'),
  ['boats','c',2.4,'...Honestly? Seen.',oC,{dir:{c:{emotion:'warm'}}}],
  ['verdict','p',2.8,'Lovely. He still has to go.',oP,{label:'verdict',g:'sad'}],
  ['verdict','i',4.2,'Bylaw nine says creatures. It does not say buoys.',oI],
  ['verdict','p',3,'A buoy holds still and does not talk.',oP],
  G('gcDay2',2.4,'Not at ALL?',gcIn,'wide'),
  ['verdict','i',2.8,'Can you be a buoy?',oI,{g:'happy'}],
  G('gcDay2',3,'For you? I can be a buoy.',gc,'happy',{label:'canbe'})
];
const tag=[
  q('buoy',4.2,cam(640,360,1.1,640,360,1),{label:'buoy'}),
  q('buoy',3.6,cam(560,340,1.2),{label:'peace'}),
  q('buoy',2.6,oI,{dir:{i:{gaze:'gordon'}}}),
  ['buoy','i',2.6,'...So.',oI,{label:'so',dir:{i:{gaze:'gordon'}}}],
  ['buoy','i',2.6,'How was your day?',oI,{dir:{i:{gaze:'gordon',emotion:'warm'}}}],
  G('gcBuoy',3,'WELL.',gcIn,'wide',{label:'well'}),
  ['log5','i',3.4,'Log. Events: some.',cam(640,360,1,640,350,1.1),{label:'log5',offscreen:true}],
  q('black',2,wide,{label:'black'})
];
const acts=[[cold,50],[act1,69],[act2,88],[act3,71],[tag,22]];

// Singles of the people are played on a copy of the set with Gordon out of it, so he is never half a face at the edge.
const solo=new Set(['quay','rules','tide','horn','night','buoy','council','verdict','fogq','rise','boats']);
for(const [rows] of acts)for(const r of rows)if(solo.has(r[0])&&[oI,oP,oC].includes(r[4]))r[0]+='Solo';
function solos(list,looks,stance){
  const used=new Set(acts.flatMap(([rows])=>rows.map(r=>r[0])));
  for(const id of solo)if(used.has(id+'Solo')){
    const scene=list.find(x=>x.id===id);
    list.push({...scene,id:id+'Solo',placements:scene.placements.map(x=>({...x})),props:scene.props.filter(x=>!/^g\d+$/.test(x.id)).map(x=>({...x,...(x.path?{path:x.path.map(k=>({...k}))}:{})}))});
    looks[id+'Solo']=looks[id];stance[id+'Solo']=stance[id];
  }
  return list.filter(x=>used.has(x.id));
}
// Gordon's face for one scene: one drawing per run of lines with the same mood.
function faces(id,{x=890,y=704,scale=1,z=100,lamp=false,first='happy'}={}){
  const {lines}=timing(acts),mine=lines.filter(l=>l.row[0]===id),runs=[];let mood=first;
  for(const l of mine){
    const o=l.row[5]??{},talk=l.row[1]==='g';mood=o.g??mood;
    const last=runs.at(-1),end=Math.round((l.start+l.duration)*100)/100;
    if(last&&last.mood===mood&&last.talk===talk&&Math.abs(last.end-l.start)<.03)last.end=end;
    else runs.push({mood,talk,start:l.start,end});
  }
  return [...runs.map((r,n)=>prop('g'+n,W.gordon(r.mood,r.talk,{lamp}),x,y,z,{scale,start:r.start,end:r.end})),
    prop('gordon',W.invisible(),Math.round(x),Math.round(y-330*scale),z+1)];
}

const IDA=(x=330,y=628,s=1.04,o={})=>put('i',x,y,s,{z:500,...o});
const quayProps=(time,extra={})=>[prop('jetty',W.jetty(),262,704,300),prop('swell',W.swell(time),640,704,200,extra)];
function scenes(at){
  const mug=prop('mug',W.mug(),82,-178,830,{ownerId:'i'});
  const sea=(id,name,time,light,placements,{g,extra=[],water}={})=>({id,name,...light,backdrop:W.harbour(time),placements,props:[...quayProps(time),...(g?faces(id,g):[]),...extra,...(water??[])]});
  const close=(id,time,light,o={})=>({id,name:'Gordon, close',...light,backdrop:W.harbour(time),placements:[],props:[...faces(id,{x:640,scale:1.2,...o}),prop('swell',W.swell(time),640,704,200),...(time==='fog'?[prop('fog',W.fog('1c'),640,704,260,{scale:1.06})]:[])]});
  const logCard=(id,rows,o)=>({id,name:'The log',...day,backdrop:W.card(rows,o),placements:[],props:[]});
  const council=[IDA(385),put('p',118,628,1.02,{z:500}),put('c',252,618,.98,{z:490})];
  const clip=prop('board',W.clipboard(),82,-160,830,{ownerId:'p',scale:.9});
  return solos([
    sea('dawn','Silent morning','day',day,[IDA()],{extra:[mug]}),
    logCard('log',[["KEEPER'S LOG",30,'#a3241d'],['Weather: fine.',54],['Events: none.',54],['(31 years running)',28,'#5b6a72']]),
    {id:'kit',name:'Kitchen',...day,backdrop:W.kitchen(),placements:[put('i',470,690,1.08,{z:500})],props:[prop('table',W.table(),600,704,600),mug]},
    {id:'kitE',name:'Kitchen, occupied',...day,backdrop:W.kitchen({eyeAt:true}),placements:[put('i',470,690,1.08,{z:500})],props:[prop('table',W.table(),600,704,600),mug]},
    {id:'reveal',name:'The neighbour',...day,backdrop:W.harbour('day'),placements:[IDA(545)],props:[prop('jetty',W.jetty(),400,704,300),prop('swell',W.swell('day'),640,704,200),...faces('reveal',{x:780,scale:1.08}),mug]},
    close('gcDay','day',day),close('gcDay2','regatta',day),close('gcNight','night',night),close('gcFog','fog',day),close('gcBuoy','night',night,{lamp:true,scale:1.12}),
    {id:'title',name:'Title card',...day,backdrop:W.title('Episode one: Good Time?'),placements:[],props:[]},
    sea('quay','Introductions','day',day,[IDA()],{g:{}}),
    {id:'cuI',name:'Ida, close',...day,backdrop:W.harbour('day'),placements:[put('i',640,1130,2.4,{z:500})],props:[]},
    sea('council','The council','day',day,council,{g:{},extra:[clip]}),
    {id:'bylaw',name:'Bylaw nine',...day,backdrop:W.card([['HARBOUR BYLAWS',30,'#a3241d'],['9. No creature may moor',48],['without a permit.',48],['9a. Ducks are fine.',30,'#5b6a72']]),placements:[],props:[]},
    {id:'post',name:'Documentary corner',...dusk,backdrop:W.harbour('dusk'),placements:[put('w',640,700,1.15,{z:500})],props:[]},
    sea('rules','House rules','day',day,[IDA()],{g:{},extra:[mug]}),
    sea('tide','Rising water','day',day,[IDA(330,650)],{g:{y:690,first:'sad'},water:[prop('flood',W.swell('day'),640,704,700,{scale:1.04,path:[{at:at.tide,x:640,y:704,scale:1.04},{at:at.tide+3,x:640,y:655,scale:1.04}]})]}),
    sea('horn','The foghorn','day',day,[IDA(250)],{g:{},extra:[prop('horn',W.foghorn(),430,632,520,{scale:1.05})]}),
    sea('night','Ten minutes','night',night,[IDA()],{g:{first:'sad'},extra:[mug]}),
    {id:'cuN',name:'Ida, close, at night',...night,backdrop:W.harbour('night'),placements:[put('i',640,1130,2.4,{z:500})],props:[]},
    {id:'pattern',name:'The pattern',...night,backdrop:W.card([['OFFICIAL LIGHT PATTERN',34,'#a3241d'],['SHORT  SHORT  LONG',60],['(there is no fourth one)',36,'#5b6a72']],{ruled:false}),placements:[],props:[]},
    {id:'sink',name:'Going',...night,backdrop:W.harbour('night'),placements:[],props:[
      prop('sinking',W.gordon('flat'),760,704,100,{end:at.sink+4.2,path:[{at:at.sink+.8,x:760,y:704,scale:1},{at:at.sink+4.2,x:900,y:704,scale:.2}]}),prop('swell',W.swell('night'),640,704,200)]},
    sea('empty','Peace and quiet','day',day,[IDA()],{extra:[mug]}),
    {id:'kit2',name:'Kitchen, unoccupied',...dusk,backdrop:W.kitchen(),placements:[put('i',470,690,1.08,{z:500})],props:[prop('table',W.table(),600,704,600),mug]},
    logCard('log4',[["KEEPER'S LOG",30,'#a3241d'],['Events: none.',50],['None at all.',50],['Not one. Very quiet.',50],['Is he eating?',40,'#2f4a6c']]),
    sea('fogq','Regatta day','fog',day,council,{extra:[prop('fog',W.fog('99'),640,704,250,{scale:1.06}),clip]}),
    {id:'lampS',name:'Lamp room',...day,backdrop:W.lampRoom('fog'),placements:[put('i',850,700,1.08,{z:500})],props:[
      prop('fog',W.fog('77'),640,704,60,{scale:1.06}),prop('frame',W.lampFrame(),640,704,100),prop('lamp',W.lamp(true),640,590,300,{scale:1.15})]},
    {id:'crank',name:'The pattern, by hand',...night,backdrop:W.lampRoom('fog'),placements:[put('i',850,700,1.08,{z:500})],props:[
      // Two short, one long; the little one comes in its own shot.
      ...[['b1',at.crank+.6,.5],['b2',at.crank+1.7,.5],['b3',at.crank+3,1.7],['b4',at.little+.9,.3]].map(([id,start,d])=>prop(id,W.beam(),640,350,70,{start,end:start+d})),
      prop('fog',W.fog('77'),640,704,60,{scale:1.06}),prop('frame',W.lampFrame(),640,704,100),
      prop('lamp',W.lamp(false),640,590,300,{scale:1.15}),...[['l1',at.crank+.6,.5],['l2',at.crank+1.7,.5],['l3',at.crank+3,1.7],['l4',at.little+.9,.3]].map(([id,start,d])=>prop(id,W.lamp(true),640,590,301,{scale:1.15,start,end:start+d}))]},
    {id:'glowS',name:'Something answers',...day,backdrop:W.harbour('fog'),placements:[],props:[prop('fog',W.fog('aa'),640,704,100,{scale:1.06}),
      prop('glow',W.glow(),760,380,300,{start:at.glow+1.2,scale:1,path:[{at:at.glow+1.2,x:760,y:400,scale:1},{at:at.glowEnd,x:760,y:370,scale:2.2}]})]},
    sea('rise','He comes back','fog',day,[IDA()],{extra:[prop('fog',W.fog('55'),640,704,150,{scale:1.06}),
      prop('rising',W.gordon('happy'),890,704,160,{scale:.2,end:at.rise+3,path:[{at:at.rise+.3,x:890,y:704,scale:.2},{at:at.rise+2.8,x:890,y:704,scale:1}]}),
      ...faces('rise',{z:160}).map(p=>p.id==='gordon'?p:{...p,start:Math.max(p.start,at.rise+3)}).filter(p=>p.id==='gordon'||p.end>p.start)]}),
    sea('boats','Twelve boats','fog',day,[put('p',118,628,1.02,{z:500}),put('c',300,625,1,{z:500}),IDA(455,628,1)],{g:{},extra:[
      prop('fog',W.fog('22'),640,704,150,{scale:1.06}),
      ...[[600,540,'#e8543f',0],[710,528,'#f0c44c',.3],[830,545,'#4aa3ea',.6],[950,530,'#67b36a',.9],[1070,542,'#e8543f',1.2],[1180,532,'#f0c44c',1.5]].map(([x,y,c,d],i)=>prop('boat'+i,W.boat(c),1250,y,250+i,{scale:.72,path:[{at:at.boats+d*.6,x:1256,y,scale:.72},{at:at.boats+2.2+d,x,y,scale:.72}]}))]}),
    sea('verdict','Bylaw nine, again','regatta',day,council,{g:{},extra:[clip]}),
    sea('buoy','One buoy','night',night,[IDA()],{g:{lamp:true,first:'still'},extra:[mug]}),
    logCard('log5',[["KEEPER'S LOG",30,'#a3241d'],['Weather: fine.',54],['Events: some.',54,'#2f4a6c'],['Buoy says hello.',30,'#5b6a72']]),
    {id:'black',name:'Cut to black',...day,backdrop:black(),placements:[],props:[]}
  ],looks,stance);
}
const holding={gaze:'gordon',handTarget:grip('mug')};
const atLamp={gaze:'lamp',handTarget:{x:730,y:512,hand:'left'}};
const looks={
  dawn:{i:{gaze:'camera',emotion:'warm',handTarget:grip('mug')}},
  kit:{i:{gaze:'camera',handTarget:grip('mug')}},kit2:{i:{gaze:'none',emotion:'exhausted',handTarget:grip('mug')}},
  kitE:{i:{gaze:'camera',emotion:'suspicious',handTarget:grip('mug')}},
  reveal:{i:{...holding,emotion:'deadpan'}},
  quay:{i:{gaze:'gordon',emotion:'impatient'}},cuI:{i:{gaze:'none',emotion:'deadpan'}},
  council:{i:{gaze:'p',emotion:'impatient'},p:{gaze:'i',emotion:'impatient',handTarget:grip('board','right',[0,0])},c:{gaze:'gordon',emotion:'nervous'}},
  post:{w:{gaze:'camera',emotion:'deadpan'}},
  rules:{i:{...holding,emotion:'impatient'}},tide:{i:{gaze:'gordon',emotion:'angry'}},horn:{i:{gaze:'gordon',emotion:'angry'}},
  night:{i:{...holding,emotion:'deadpan'}},cuN:{i:{gaze:'none',emotion:'nervous'}},
  empty:{i:{gaze:'camera',emotion:'warm',handTarget:grip('mug')}},
  fogq:{i:{gaze:'p'},p:{gaze:'i',emotion:'nervous',handTarget:grip('board','right',[0,0])},c:{gaze:'p',emotion:'nervous'}},
  lampS:{i:{...atLamp,emotion:'nervous'}},crank:{i:{...atLamp,emotion:'neutral'}},
  rise:{i:{gaze:'gordon',emotion:'shy'}},
  boats:{i:{gaze:'gordon',emotion:'warm'},p:{gaze:'gordon'},c:{gaze:'gordon',emotion:'nervous'}},
  verdict:{i:{gaze:'p',emotion:'confident'},p:{gaze:'i',emotion:'impatient',handTarget:grip('board','right',[0,0])},c:{gaze:'gordon',emotion:'warm'}},
  buoy:{i:{gaze:'camera',emotion:'warm',handTarget:grip('mug')}}
};
const rest={id:'rest',name:'Arms at rest',duration:5,loop:true,keys:[0,.5,1].map(a=>({at:a,left_wrist:a===.5?[-7,-6]:[-2,-2],right_wrist:a===.5?[7,-4]:[2,-1],head_angle:a===.5?1.5:-1.5}))};
const stance={quay:{i:'rest'},council:{i:'rest',p:'rest',c:'rest'},post:{w:'rest'},rules:{i:'rest'},cuI:{i:'rest'},cuN:{i:'rest'},tide:{i:'rest'},horn:{i:'rest'},fogq:{i:'rest',p:'rest',c:'rest'},
  dawn:{i:'rest'},kit:{i:'rest'},kit2:{i:'rest'},kitE:{i:'rest'},reveal:{i:'rest'},night:{i:'rest'},empty:{i:'rest'},lampS:{i:'rest'},crank:{i:'rest'},rise:{i:'rest'},boats:{i:'rest',p:'rest',c:'rest'},verdict:{i:'rest',p:'rest',c:'rest'},buoy:{i:'rest'}};

const make=()=>show.build({
  number:1,name:'Good Time?',brief:'A keeper who likes silence, a neighbour who wants to talk, and one flash that is not in the pattern.',acts,scenes,looks,stance,extraMotions:[rest],
  overlays:at=>[
    {type:'lower-third',start:at.open+.5,duration:3.2,title:'Ida Thole',detail:'Lighthouse keeper. Prefers it quiet.'},
    {type:'lower-third',start:at.council+.3,duration:2.4,title:'Harbour Council',detail:'Meets quarterly. This is an emergency.'},
    {type:'lower-third',start:at.post+.2,duration:3.2,title:'Wendell',detail:'Post. Fridays.'}
  ],
  sound(at,{q,bed}){
    bed('wind_breeze',0,at.title,.55);bed('water_slosh',0,at.title,.35);
    q('cup_set_down',at.kit+.4,{gain:.4});q('water_slosh',at.slosh,{gain:.6,duration:2});q('music_suspense_stab',at.eye+.2,{kind:'music',gain:.35,duration:2.4});
    q('water_splash',at.reveal+.1,{gain:.35});bed('music_mystery_pizzicato',at.reveal+1.5,at.no,.75,'music',{fadeOut:.1});
    q('music_sad_trombone',at.no+1.2,{kind:'music',gain:.35,duration:2.4});q('music_jazz_sting',at.title+.1,{kind:'music',gain:.6,duration:2.6});bed('music_warm_pad',at.title+1.5,at.quay+.5,.6,'music');
    bed('water_slosh',at.title,at.post,.4);bed('wind_breeze',at.title,at.post,.45);
    bed('music_mystery_pizzicato',at.quay,at.stare,.8,'music',{fadeOut:.15});
    q('footstep_wood',at.council+.2,{gain:.5});q('footstep_wood',at.council+.6,{gain:.4});q('clipboard_clack',at.bylaw,{gain:.5});
    bed('music_suspense_pulse',at.council,at.want,.35,'music',{fadeOut:.3});bed('music_mystery_pizzicato',at.want,at.post,.6,'music',{fadeOut:.2});
    bed('amb_studio_room',at.post,at.rules,.8);
    bed('water_slosh',at.rules,at.sunset,.4);bed('wind_breeze',at.rules,at.sunset,.45);
    bed('music_mystery_pizzicato',at.rules,at.mother,.8,'music',{fadeOut:.1});bed('music_mystery_pizzicato',at.log2,at.tide,.75,'music',{fadeOut:.2});
    q('water_blast',at.tide+.2,{gain:.25,duration:3});bed('music_comedy_punctuation',at.tide+3,at.tide+4.4,.5,'music');bed('music_mystery_pizzicato',at.tide+4,at.horn,.6,'music');
    q('hull_groan',at.blare,{gain:.5,duration:2.4,fadeOut:.4});q('hull_groan',at.duet,{gain:.45,duration:2.8,fadeOut:.5});bed('music_fanfare_short',at.duet+2.8,at.duet+5,.4,'music');
    bed('music_mystery_pizzicato',at.duet+5,at.sunset,.55,'music',{fadeOut:.3});
    bed('wind_breeze',at.sunset,at.fog,.45);bed('water_slosh',at.sunset,at.fog,.35);
    bed('music_warm_pad',at.sunset,at.freeze,.85,'music',{fadeOut:.2});q('sonar_ping',at.saw,{gain:.25,duration:3});
    q('sonar_ping',at.pattern+.3,{gain:.3,duration:3});bed('music_warm_pad',at.forme,at.go,.6,'music',{fadeOut:.2});
    q('water_slosh',at.sink+.6,{gain:.5,duration:3.6,fadeOut:.6});q('sub_drop',at.sink+1.5,{gain:.25,duration:1.8});
    q('cup_set_down',at.kit2+.4,{gain:.4});bed('music_warm_pad',at.window,at.fog,.45,'music',{fadeOut:.3});
    bed('wind_storm',at.fog,at.lampS,.3);bed('water_slosh',at.fog,at.buoy,.35);bed('music_suspense_pulse',at.fog,at.lampS,.45,'music',{fadeOut:.4});
    bed('wind_breeze',at.lampS,at.buoy,.6);bed('music_warm_pad',at.lampS,at.crank,.5,'music');
    for(const [t,d] of [[at.crank+.6,.3],[at.crank+1.7,.3],[at.crank+3,1],[at.little+.9,.25]])q('light_switch',t,{gain:.6,duration:d});
    q('sonar_ping',at.glow+1.2,{gain:.4,duration:3});bed('music_warm_pad',at.glow+1,at.rise+3,.7,'music');
    q('water_splash',at.rise+.5,{gain:.35});bed('music_romantic_swell',at.rise+1,at.rise+6,.5,'music');bed('music_warm_pad',at.rise+6,at.guide,.6,'music');
    bed('music_mystery_pizzicato',at.guide,at.verdict,.8,'music',{fadeOut:.2});q('crowd_applause_small',at.boats+3,{gain:.3,duration:3});
    bed('music_mystery_pizzicato',at.verdict,at.canbe,.55,'music',{fadeOut:.3});bed('music_warm_pad',at.canbe,at.buoy+1,.7,'music');
    bed('wind_breeze',at.buoy,at.black+1,.6);bed('water_slosh',at.buoy,at.black,.4);
    q('music_jazz_sting',at.well+1.2,{kind:'music',gain:.5,duration:2.6});bed('music_warm_pad',at.log5,at.black,.6,'music');
  }
});
export default make;
