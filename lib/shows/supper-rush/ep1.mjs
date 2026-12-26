// SUPPER RUSH, episode one: "One Stick of Butter". Three cooks owe somebody a dish.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,day,dusk,night,grip,shake} from '../kit.mjs';

const booth=cam(640,360,1,640,358,1.08),booth2=cam(640,356,1.1,640,354,1.18);
const wide=cam(640,362,1,640,366,1.07),at1=x=>cam(x,418,1.7),two=x=>cam(x,414,1.45);
const T_=at1(300),N_=at1(640),B_=at1(980);
const cold=[
  ['open','h',2.6,'Welcome to Supper Rush!',cam(640,372,1.12,640,380,1.35),{label:'open',perf:{h:'big-wave'}}],
  ['open','h',3.4,'Three cooks. One hour. Two judges.',cam(640,384,1.5)],
  ['judges','h',3,'Chef Barnaby has never finished a compliment.',two(481),{offscreen:true,label:'judges'}],
  ['judges','j',1.8,'That is very...',at1(481)],
  ['judges',null,1.8,'',at1(481)],
  ['judges','o',2.6,'And I am Ottoline. I finish them.',at1(759),{label:'ott'}],
  ['judges','j',1.6,'...Wrongly.',two(640)],
  ['line','h',3.4,"Tonight's brief: cook the dish you owe somebody.",wide,{label:'brief',offscreen:true}],
  ['line','t',2.6,'Tobi. I captain the six o\'clock ferry.',T_,{label:'tobi'}],
  ['line','n',2.6,'Nico. I mostly do pastry.',N_,{label:'nico'}],
  ['line','n',1.6,'Did. Did pastry.',N_,{dir:{n:{gaze:'none',emotion:'shy'}}}],
  ['line','b',2.4,'Bev. Welder.',B_,{label:'bev'}],
  ['line',null,1.8,'',B_],
  ['open','h',3.2,'Everything you need is waiting in the pantry.',cam(640,384,1.55),{perf:{h:'present'}}],
  ['shelf',null,3.6,'',cam(640,360,1,640,330,1.3),{label:'shelf'}],
  ['pantry','n',2,'There were twelve.',at1(470),{label:'twelve'}],
  ['pantry','b',1.8,'There is one.',at1(830)],
  ['pantry','h',2.6,'Ooh. Exciting.',at1(640),{dir:{h:{gaze:'camera',emotion:'nervous'}}}],
  ['title',null,4.4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];
const act1=[
  ['cN','n',3.6,"I'm nineteen. I did eleven weeks of pastry school.",booth,{label:'cN'}],
  ['cN','n',3,'I need that butter. All of it. All one.',booth2],
  ['cT','t',3,'My boat leaves at six. It is quarter past four.',booth,{label:'cT'}],
  ['cT','t',3.6,'This should be quick. I have never cooked before.',booth2],
  ['cB','b',3.4,'Butter melts at ninety. I work at three thousand.',booth,{label:'cB'}],
  ['line','h',2.4,'One hour. Starting... now!',wide,{label:'go',offscreen:true}],
  ['line',null,2.6,'',shake(640,370,1.05,5),{label:'rush'}],
  ['grab',null,3,'',two(640),{label:'reach'}],
  ['grab','n',1.4,'Mine!',at1(640),{label:'mine',perf:{n:'argue'}}],
  ['grab','b',2,'Kid. I had a corner of that.',at1(940)],
  ['grab','h',3.6,'Rule nine. Whoever touches the butter first, holds it.',at1(340),{perf:{h:'present'}}],
  ['grab','b',2.2,'I touched it at noon.',at1(940),{label:'noon'}],
  ['grab','h',1.8,'...Rule ten.',at1(340),{dir:{h:{emotion:'nervous'}}}],
  ['half','b',2.6,'Fine. Half.',two(790),{label:'half'}],
  ['half',null,3,'',cam(790,420,1.6),{label:'cut'}],
  ['half','n',1.8,'You cut it with a torch.',at1(640)],
  ['half','b',1.8,'I cut everything with a torch.',at1(940)],
  ['visitT','h',2.4,'Captain! Who do you owe?',at1(480),{label:'visit'}],
  ['visitT','t',3.2,'My deckhand, Ferris. A fish stew.',at1(800)],
  ['visitT','t',3.2,'I left him on the dock. In the rain.',at1(800),{dir:{t:{gaze:'none',emotion:'shy'}}}],
  ['visitT','h',1.8,'Recently?',at1(480)],
  ['visitT','t',2,"He's still there.",at1(800)],
  ['visitB','h',2,'And you, Bev?',at1(480),{label:'visitB'}],
  ['visitB','b',3,'My neighbour. I welded his gate shut.',at1(800)],
  ['visitB','h',2,'By accident?',at1(480)],
  ['visitB','b',2.6,'The first weld was.',at1(800),{label:'weld'}],
  ['visitB',null,2,'',two(640)]
];
const act2=[
  ['tasteT','j',2,'Salt.',at1(400),{label:'salt'}],
  ['tasteT','o',2,'He means more.',at1(640)],
  ['tasteT','j',2,'He means less.',at1(400),{dir:{j:{gaze:'o'}}}],
  ['tasteT','t',1.6,'Which?',at1(930),{dir:{t:{emotion:'nervous'}}}],
  ['tasteT','j',1.8,'Yes.',at1(400)],
  ['boil','t',2.4,"We're taking on water!",shake(300,414,1.55,7),{label:'boil',perf:{t:'flail'}}],
  ['boil','t',2.2,'All hands! Any hands!',cam(300,414,1.5),{perf:{t:'flail'}}],
  ['boil','b',2.4,'Turn it down, Admiral.',two(830)],
  ['boil','t',1.8,"There's a DOWN?",T_,{dir:{t:{gaze:'b'}}}],
  ['torchS',null,3.6,'',cam(940,410,1.4,940,420,1.55),{label:'torch'}],
  ['torchS','h',2.6,'Bev, what are you making?',at1(660),{perf:{h:'concerned'}}],
  ['torchS','b',2.6,'Cheese on toast.',B_,{label:'cheese'}],
  ['torchS','h',3,'For an hour-long competition?',at1(660)],
  ['torchS','b',2.6,'The man likes cheese on toast.',B_,{dir:{b:{gaze:'none',emotion:'warm'}}}],
  ['split',null,3,'',two(640),{label:'split'}],
  ['split','n',2,'No. No no no.',at1(640),{perf:{n:'nervous'}}],
  ['cN','n',2.6,'It split.',booth2,{label:'split2',dir:{n:{emotion:'exhausted'}}}],
  ['cN','n',3.8,'You fix it with cold butter. I used mine.',booth],
  ['rescue','n',2.6,"I'm done. I'll just go.",at1(640),{label:'go2',dir:{n:{gaze:'none',emotion:'exhausted'}}}],
  ['rescue','b',2,"Don't be daft.",at1(940)],
  ['rescue',null,3.2,'',two(790),{label:'give'}],
  ['rescue','n',2.6,"That's your half. You need it.",at1(640)],
  ['rescue','b',2.8,"It's toast. Toast will live.",at1(940),{label:'live'}],
  ['rescue','n',2,"You'll lose.",at1(640)],
  ['rescue','b',3.2,"I'm seventy-three. I've lost better things.",cam(940,410,1.65,940,416,1.75)],
  ['rescue',null,2.4,'',two(790),{dir:{n:{emotion:'warm'}}}],
  ['cB','b',2.8,"I don't like him.",booth,{label:'cB2'}],
  ['cB',null,2,'',booth2],
  ['cB','b',3,'He whisks like my late husband. Badly.',booth2,{dir:{b:{emotion:'warm'}}}],
  ['early','t',3,'Done! Plated! Goodbye!',T_,{label:'early',perf:{t:'celebrate'}}],
  ['early','h',3,'Tobi, there are nineteen minutes left.',at1(470)],
  ['early','t',2.6,'Then taste it fast.',T_],
  ['cT','t',3,'If I lose early, I make the boat.',booth,{label:'cT2',dir:{t:{emotion:'triumphant'}}}],
  ['cT','t',2.4,'I have never wanted anything more.',booth2],
  ['time','h',3,'Five! Four! Spatulas down!',wide,{label:'time',offscreen:true}],
  ['time',null,2,'',cam(640,370,1.1),{label:'still'}]
];
const act3=[
  ['jT','t',2,'Ferry stew.',at1(1040),{label:'jT'}],
  ['jT','j',1.6,'Wet.',at1(341)],
  ['jT','o',2.2,"It's stew, Barnaby.",at1(619)],
  ['jT','j',2,'VERY wet.',at1(341)],
  ['jT','j',3,"And excellent. I'm furious.",cam(341,410,1.75),{label:'furious'}],
  ['jT','t',1.6,'Oh no.',at1(1040),{dir:{t:{emotion:'nervous'}}}],
  ['jB','b',2,'Cheese on toast.',at1(1040),{label:'jB'}],
  ['jB',null,2.8,'',two(480),{label:'chew'}],
  ['jB','o',2.4,'Barnaby. Are you crying?',at1(619)],
  ['jB','j',2,'Smoke.',at1(341),{dir:{j:{emotion:'shy'}}}],
  ['jN','n',2.4,'Brown butter custard tart.',at1(1040),{label:'jN'}],
  ['jN',null,3.4,'',cam(360,400,1.6,341,410,1.75),{label:'bite'}],
  ['jN','j',3.2,'Who taught you to brown it that far?',at1(341),{label:'who'}],
  ['jN','n',1.8,'You did.',at1(1040),{label:'did'}],
  ['jN',null,2.6,'',two(480),{label:'silence'}],
  ['jN','n',3.4,'I left in week eleven. Week twelve was tasting.',at1(1040),{dir:{n:{emotion:'shy'}}}],
  ['jN','n',2.6,"I didn't think it'd be good enough.",cam(1040,414,1.75)],
  ['jN','j',3.4,'Week twelve is where I tell you that.',cam(341,400,1.65,341,408,1.75),{label:'week',dir:{j:{emotion:'warm'}}}],
  ['jN','j',2.4,'...It is good enough.',cam(341,408,1.75),{dir:{j:{emotion:'warm'}}}],
  ['jN','o',3,'He finished one. Write down the date.',at1(619),{label:'finished'}],
  ['jN','o',3.6,'The tart is better. The toast is why there is a tart.',at1(619),{label:'verdict'}],
  ['verdict','h',2.4,"Tonight's winner... Bev!",at1(480),{label:'winner',perf:{h:'celebrate'}}],
  ['verdict','b',2,'Hm.',B_],
  ['verdict','h',2.8,"Tobi, I'm afraid you're going home.",at1(480)],
  ['verdict','t',2.6,'YES! What time is it?',T_,{label:'yes',perf:{t:'celebrate'}}],
  ['verdict','h',2,'Six oh five.',at1(480),{dir:{h:{gaze:'t'}}}],
  ['verdict',null,3,'',at1(300),{label:'missed',dir:{t:{emotion:'exhausted',gaze:'camera'}}}]
];
const tag=[
  ['late',null,4,'',cam(640,370,1.05,600,384,1.35),{label:'late'}],
  ['late','o',2.6,'Eleven sticks, Barnaby.',at1(850),{label:'eleven'}],
  ['late','j',2.6,'I owe somebody a lesson.',at1(500)],
  ['late','j',2.6,"Don't tell the boy.",cam(500,410,1.7,500,414,1.76)],
  ['door','n',2.6,'Chef? Is that all butter?',cam(800,384,1.3),{label:'door'}],
  ['door',null,2.6,'',at1(500),{label:'caught',dir:{j:{gaze:'camera',emotion:'nervous'}}}],
  ['next',null,4,'',cam(640,360,1,640,354,1.1),{label:'next'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,52],[act1,70],[act2,84],[act3,69],[tag,25]];

function scenes(at){
  const Y=700;
  const h=(x,o={})=>put('h',x,Y,1.04,{z:500,...o});
  const t=(x=300)=>put('t',x,Y,1.0,{z:501}),n=(x=640)=>put('n',x,Y,1.02,{z:502}),b=(x=980)=>put('b',x,Y,1.04,{z:503});
  const jj=x=>put('j',x,Y,1.04,{z:504}),oo=x=>put('o',x,Y,1.06,{z:505});
  const st=(id,color,name,x)=>prop(id,W.station(color,name),x,704,800);
  const stations=()=>[st('stT','#3a6ea5','TOBI',300),st('stN','#ff6b57','NICO',640),st('stB','#4fae8f','BEV',980)];
  const set=(id,name,backdrop,placements,props=[],o={})=>({id,name,...dusk,backdrop,placements,props,...o});
  const kitchen=(id,name,placements,props=[],o={})=>set(id,name,W.arena(o),placements,[...(o.own??stations()),...props]);
  const potT=(x=300)=>prop('pot',W.pot(),x-70,528,820);
  const bowlN=(id='bowl',art=W.bowl(),o={})=>prop(id,art,640,505,830,o);
  const toastB=(o={})=>prop('toast',W.toast(),900,490,830,o);
  const torchB=prop('torch',W.torch(),84,-236,840,{ownerId:'b'});
  const table=(x=640)=>prop('jtable',W.judgeTable(),x,704,800);
  const tasting=(id,name,cook,dish)=>set(id,name,W.dais(),[jj(341),oo(619),put(cook,1040,Y,1.04,{z:510})],[table(500),dish]);
  const confess=(id,name,a,c1,c2)=>set(id,name,W.booth(c1,c2,name),[put(a,640,1000,1.9,{z:500})]);
  return [
    set('open','Supper Rush',W.arena(),[h(640)]),
    set('judges','The judges',W.dais(),[jj(481),oo(759)],[table(),prop('bell',W.bell(),620,502,830)]),
    kitchen('line','Three cooks',[t(),n(),b()],[],{sign:true}),
    set('shelf','The butter shelf',W.pantry(),[],[prop('big',W.bigButter(),640,300,100)]),
    set('pantry','The pantry',W.pantry(),[n(470),h(640,{z:490}),b(830)],[prop('one',W.butter(),640,210,100)]),
    set('title','Title card',W.title('Episode one: One stick of butter'),[]),
    confess('cN','NICO','n','#ff6b57','#b8324a'),
    confess('cT','TOBI','t','#3a6ea5','#1f3b62'),
    confess('cB','BEV','b','#4fae8f','#225c4c'),
    kitchen('grab','The butter',[h(340),n(640),b(940)],[
      prop('loose',W.butter(),790,515,850,{end:at.mine}),prop('held',W.butter(),84,-236,850,{ownerId:'n',start:at.mine}),torchB]),
    kitchen('half','Half each',[h(340),n(640),b(940)],[
      prop('loose',W.butter(),790,515,850,{end:at.cut+1.4}),prop('flame',W.flame(),790,505,860,{start:at.cut+.2,end:at.cut+1.8,scale:.8}),
      prop('halfN',W.halfButter(),720,515,850,{start:at.cut+1.4}),prop('halfB',W.halfButter(),860,515,850,{start:at.cut+1.4}),torchB]),
    kitchen('visitT','The captain',[h(480,{z:499}),t(800)],[potT(800)],{own:[st('stT','#3a6ea5','TOBI',800),st('stN','#ff6b57','NICO',180)]}),
    kitchen('visitB','The welder',[h(480,{z:499}),b(800)],[torchB,prop('toast',W.toast(),720,490,830)],{own:[st('stB','#4fae8f','BEV',800),st('stN','#ff6b57','NICO',180)]}),
    kitchen('tasteT','A taste',[jj(400),oo(640),t(930)],[potT(930),prop('spoon',W.spoon(),84,-240,840,{ownerId:'j'})],{own:[st('stT','#3a6ea5','TOBI',930),st('stN','#ff6b57','NICO',400)]}),
    kitchen('boil','Taking on water',[t(),b()],[potT(),prop('boil',W.boil(),230,470,830),torchB,toastB()]),
    kitchen('torchS','Cheese on toast',[h(660),b()],[torchB,toastB(),
      prop('flame',W.flame(),900,478,860,{start:at.torch+.4,end:at.cheese}),prop('smoke',W.smoke(),900,400,855,{start:at.torch+1.6})]),
    kitchen('split','It split',[n()],[bowlN('bowl',W.bowl(),{end:at.split+1.4}),bowlN('bad',W.splitBowl(),{start:at.split+1.4}),prop('whisk',W.whisk(),84,-230,840,{ownerId:'n'})]),
    kitchen('rescue','Her half',[n(),b(940)],[bowlN('bad',W.splitBowl()),
      prop('gift',W.halfButter(),860,515,850,{path:[{at:at.give+.5,x:860,y:515},{at:at.give+2.4,x:720,y:505}]})]),
    kitchen('early','Plated',[h(470),t()],[prop('stew',W.stew(),360,500,830)]),
    kitchen('time','Time',[t(),n(),b()],[prop('stew',W.stew(),360,500,830),prop('tart',W.tart(),640,505,830),prop('toast',W.toast(),980,490,830),
      prop('clock',W.hourCard('TIME!'),640,205,900,{start:at.still-1})]),
    tasting('jT','Ferry stew','t',prop('stew',W.stew(),480,505,830)),
    tasting('jB','Toast','b',prop('toast',W.toast(),480,495,830)),
    tasting('jN','The tart','n',prop('tart',W.tart(),480,505,830)),
    kitchen('verdict','The verdict',[h(480,{z:499}),t(300),b(980)],[],{sign:true}),
    set('late','After hours',W.arena({sign:false,dim:true}),[jj(500),oo(850)],[prop('glow',W.lamp(),640,330,10),st('stN','#ff6b57','NICO',640),prop('pile',W.butterPile(),640,530,830,{scale:.8})],night),
    set('door','Caught',W.arena({sign:false,dim:true}),[jj(500),oo(850),put('n',1080,Y,1.02,{z:502})],[prop('glow',W.lamp(),640,330,10),st('stN','#ff6b57','NICO',640),prop('pile',W.butterPile(),640,530,830,{scale:.8})],night),
    set('next','Next week',W.card([['NEXT WEEK ON SUPPER RUSH',34,'#b8324a'],['FOOD YOU HATE',76],['Make it anyway. Make it good.',34],['Butter: to be confirmed.',30,'#7b8790']]),[]),
    set('black','Cut to black',black(),[],[],night)
  ];
}
const hold=(p,hand='right',o=[0,0])=>({handTarget:grip(p,hand,o)});
const looks={
  open:{h:{gaze:'camera',emotion:'triumphant'}},
  judges:{j:{gaze:'camera',emotion:'deadpan'},o:{gaze:'camera',emotion:'warm'}},
  line:{t:{gaze:'camera'},n:{gaze:'camera',emotion:'nervous'},b:{gaze:'camera',emotion:'deadpan'}},
  pantry:{n:{gaze:'one',emotion:'nervous'},b:{gaze:'one',emotion:'suspicious'},h:{gaze:'camera'}},
  cN:{n:{gaze:'camera',emotion:'nervous'}},cT:{t:{gaze:'camera',emotion:'confident'}},cB:{b:{gaze:'camera',emotion:'deadpan'}},
  grab:{h:{gaze:'b',emotion:'confident'},n:{gaze:'b',emotion:'nervous',...hold('held','right',[0,28])},b:{gaze:'n',emotion:'suspicious',...hold('torch','right',[0,46])}},
  half:{h:{gaze:'b'},n:{gaze:'b',emotion:'nervous'},b:{gaze:'n',...hold('torch','right',[0,46])}},
  visitT:{h:{gaze:'t',emotion:'warm'},t:{gaze:'h'}},
  visitB:{h:{gaze:'b',emotion:'nervous'},b:{gaze:'h',...hold('torch','right',[0,46])}},
  tasteT:{j:{gaze:'t',...hold('spoon','right',[0,50])},o:{gaze:'t'},t:{gaze:'j'}},
  boil:{t:{gaze:'camera',emotion:'excited'},b:{gaze:'t',...hold('torch','right',[0,46])}},
  torchS:{h:{gaze:'b',emotion:'nervous'},b:{gaze:'h',emotion:'confident',...hold('torch','right',[0,46])}},
  split:{n:{gaze:'bad',emotion:'nervous',...hold('whisk','right',[0,50])}},
  rescue:{n:{gaze:'b',emotion:'nervous'},b:{gaze:'n',emotion:'deadpan'}},
  early:{h:{gaze:'t',emotion:'nervous'},t:{gaze:'h',emotion:'excited'}},
  time:{t:{gaze:'camera'},n:{gaze:'camera',emotion:'nervous'},b:{gaze:'camera'}},
  jT:{j:{gaze:'t',emotion:'angry'},o:{gaze:'j'},t:{gaze:'j'}},
  jB:{j:{gaze:'b'},o:{gaze:'j',emotion:'suspicious'},b:{gaze:'j'}},
  jN:{j:{gaze:'n'},o:{gaze:'j'},n:{gaze:'j',emotion:'nervous'}},
  verdict:{h:{gaze:'camera',emotion:'excited'},t:{gaze:'h'},b:{gaze:'h',emotion:'deadpan'}},
  late:{j:{gaze:'o',emotion:'shy'},o:{gaze:'j',emotion:'warm'}},
  door:{j:{gaze:'n',emotion:'nervous'},o:{gaze:'j'},n:{gaze:'j',emotion:'suspicious'}}
};

const make=()=>show.build({
  number:1,name:'One Stick of Butter',brief:'Three cooks, one hour, and a single stick of butter.',acts,scenes,looks,
  overlays:at=>[
    {type:'lower-third',start:at.judges+.3,duration:2.6,title:'The judges',detail:'Never pleased'},
    {type:'lower-third',start:at.cN+.3,duration:3,title:'Nico, 19',detail:'Left school, week eleven'},
    {type:'lower-third',start:at.cT+.3,duration:3,title:'Captain Tobi',detail:'Sails at six'},
    {type:'lower-third',start:at.cB+.3,duration:3,title:'Bev, 73',detail:'Welder'},
    {type:'lower-third',start:at.late+.6,duration:3,title:'The kitchen',detail:'11:40 p.m.'}
  ],
  sound(at,{q,bed}){
    bed('amb_kitchen_room',0,at.title,.7);q('gameshow_round_intro',0,{gain:.5});
    q('crowd_applause_small',.4,{gain:.35});bed('music_news_bed',3,at.judges,.7,'music',{fadeOut:.2});
    bed('music_mystery_pizzicato',at.judges,at.brief,.8,'music',{fadeOut:.2});q('gameshow_reveal',at.brief,{gain:.4});
    bed('music_warm_pad',at.brief,at.shelf,.65,'music',{fadeOut:.2});q('door_open_creak',at.shelf,{gain:.35});
    q('music_suspense_stab',at.shelf+1,{kind:'music',gain:.4});bed('music_suspense_pulse',at.twelve,at.title,.5,'music',{fadeOut:.1});
    q('music_jazz_sting',at.title+.2,{kind:'music',gain:.75});q('crowd_applause_small',at.title+.4,{gain:.3});
    bed('amb_kitchen_room',at.title,at.late,.7);
    bed('music_mystery_pizzicato',at.cN,at.go,.7,'music',{fadeOut:.2});
    q('whistle_blow',at.go+1.2,{gain:.4});q('pot_clatter',at.rush,{gain:.45});bed('music_suspense_pulse',at.rush,at.noon,.55,'music',{fadeOut:.15});
    q('impact_slap',at.mine,{gain:.45});q('fuse_burn',at.cut+.2,{gain:.35,duration:1.6});q('gameshow_correct',at.cut+1.8,{gain:.3});
    bed('music_mystery_pizzicato',at.half,at.weld,.7,'music',{fadeOut:.15});q('music_comedy_punctuation',at.weld+1.6,{kind:'music',gain:.5});
    bed('music_warm_pad',at.weld+3,at.boil,.55,'music',{fadeOut:.2});q('cup_set_down',at.salt,{gain:.4});
    q('water_splash',at.boil,{gain:.4});q('klaxon_alarm',at.boil+.2,{gain:.3,duration:2.4});bed('water_slosh',at.boil,at.torch,.4,'sfx');
    bed('music_suspense_pulse',at.boil,at.torch,.5,'music',{fadeOut:.1});
    bed('sizzle_pan',at.torch,at.split,.4,'sfx',{fadeOut:.3});q('fuse_burn',at.torch+.4,{gain:.3});bed('music_mystery_pizzicato',at.torch+1,at.split,.65,'music',{fadeOut:.1});
    q('music_sad_trombone',at.split+1.4,{kind:'music',gain:.35});bed('music_warm_pad',at.split2,at.early,.75,'music',{fadeOut:.3});
    q('paper_rustle',at.give+.5,{gain:.35});
    q('plate_clink',at.early,{gain:.45});bed('music_news_bed',at.early,at.time,.6,'music',{fadeOut:.2});
    for(let i=0;i<4;i++)q('gameshow_timer',at.time+i*.7,{gain:.35});q('gameshow_time_up',at.still,{gain:.4});
    bed('music_mystery_pizzicato',at.jT,at.jN,.7,'music',{fadeOut:.2});q('plate_clink',at.jT,{gain:.4});q('plate_clink',at.jB,{gain:.4});q('plate_clink',at.jN,{gain:.4});
    bed('music_suspense_pulse',at.jN,at.did,.45,'music',{fadeOut:.1});bed('music_warm_pad',at.silence,at.verdict,.8,'music',{fadeOut:.3});
    bed('music_suspense_pulse',at.verdict,at.winner+1.4,.5,'music',{fadeOut:.1});q('gameshow_jackpot',at.winner+1.3,{gain:.4});q('crowd_cheer',at.winner+1.4,{gain:.35});
    bed('music_news_bed',at.winner+2,at.missed,.55,'music',{fadeOut:.1});q('music_sad_trombone',at.missed,{kind:'music',gain:.45});
    bed('amb_studio_room',at.late,at.black,.7);bed('music_warm_pad',at.late,at.door,.65,'music',{fadeOut:.2});
    q('door_open_creak',at.door,{gain:.45});bed('music_suspense_pulse',at.caught,at.next,.45,'music',{fadeOut:.1});
    q('music_jazz_sting',at.next+.2,{kind:'music',gain:.65});
  }
});
export default make;
