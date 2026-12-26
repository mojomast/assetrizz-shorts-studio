// IRON SPROUT, episode one: "Not By Saturday". Nell needs a sunflower in six days.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,day,dusk,night,timing,round} from '../kit.mjs';

const wide=cam(640,360,1,640,364,1.05),two=cam(645,462,1.5),push=cam(645,462,1.4,645,466,1.6);
const N=cam(440,488,2.15),S=cam(850,502,2.15),NA=cam(600,488,2.15),G=cam(360,384,1.75),GN=cam(425,420,1.6),O=cam(1045,384,1.72),OS=cam(910,430,1.55),P=cam(645,480,2.3,645,476,2.45);
const shedN=cam(430,488,2.15),shedS=cam(860,502,2.15);
const ins=cam(640,360,1,640,350,1.12);

const cold=[
  ['arrive',null,3,'',cam(640,360,1.14,640,364,1),{label:'open'}],
  ['arrive','g',3,'Saturday, I turn eighty-eight.',G],
  ['arriveN','n',3,'Is that the most you can be?',NA,{n:'wow'}],
  ['arrive','g',2.6,'So far.',G],
  ['arrive','n',3.4,"I'm getting you a present. A giant sunflower!",two,{n:'wow',label:'giant'}],
  ['arrive','g',3,'Giant. By Saturday.',G],
  ['arriveN','n',2.4,'Taller than the fence!',NA,{n:'happy'}],
  ['arrive','g',3.6,"You'll want Sprout, then. He's in the shed.",GN],
  ['arriveN','n',2,"Who's Sprout?",NA,{n:'think'}],
  ['wake',null,3.6,'',cam(640,400,1.15,700,450,1.5),{label:'shed'}],
  ['wake','n',2.6,'Hello? Are you a bucket?',shedN,{n:'think'}],
  ['wake',null,2,'',shedS,{s:'sleep'}],
  ['wake','n',3,'Wake up! I need a sunflower!',shedN,{n:'wow',label:'shout1'}],
  ['wake','s',3,'Good... morning. Is it spring?',shedS,{s:'think',label:'woke'}],
  ['wake','n',2.4,"It's summer!",shedN,{n:'wow'}],
  ['wake','s',2.6,'Oh. I have overslept.',shedS,{s:'wow'}],
  ['title',null,4.4,'',cam(640,360,1,640,352,1.06),{label:'title'}]
];
const act1=[
  ['meet',null,2.4,'',wide,{label:'meet',n:'happy',s:'happy'}],
  ['meet','s',3,'I am Sprout. I help things grow.',S],
  ['meet','n',3,'Great. Help this grow. Really fast.',N],
  ['meet','s',2.4,'May I see the seed?',S,{s:'think'}],
  ['packet',null,4,'',ins,{label:'packet'}],
  ['meet','s',3,'A sunflower takes about eighty days.',S,{s:'happy'}],
  ['meet','n',3,'Eighty! Saturday is in six!',N,{n:'wow'}],
  ['meet','s',2.8,'Then it will not be Saturday.',S,{s:'think'}],
  ['meet','n',2.6,'Did you even TRY saying yes?',N,{n:'cross'}],
  ['meet','s',2.8,'Yes, we can plant it. Today.',S,{s:'happy'}],
  ['meet','n',2,'...Okay.',N,{n:'happy'}],
  ['plant','s',3,'One hole. As deep as your thumb.',S,{s:'happy',n:'happy',label:'plant'}],
  ['plant','n',2.8,'My thumb or your thumb?',N,{n:'think'}],
  ['plant','s',2.4,'I do not have a thumb.',S,{s:'think'}],
  ['plant',null,3,'',P,{label:'seedIn'}],
  ['plant','s',2.8,'Now we pat the blanket on.',two,{s:'happy',n:'happy'}],
  ['plant','n',2.4,'Goodnight, seed. Hurry up.',N],
  ['bolt',null,2.6,'',cam(870,500,1.9),{label:'bolt',s:'wow',n:'wow'}],
  ['bolt','n',2.6,'Something fell off you!',N,{n:'wow'}],
  ['bolt','s',3.2,'A small bolt. I have others.',S,{s:'happy'}],
  ['bolt','n',2.6,"It's in the dirt. I planted it!",two,{n:'happy'}],
  ['bolt','s',3,'Then we will see what it does.',S,{label:'seeBolt'}]
];
const act2=[
  ['wait',null,3,'',cam(640,360,1.02,645,440,1.4),{label:'wait',n:'happy',s:'happy'}],
  ['wait','n',2,'Is it up?',N],
  ['wait','s',2,'It has been one minute.',S],
  ['wait','n',2,'Is it up NOW?',N,{n:'wow'}],
  ['wait','s',2.4,'One minute and five seconds.',S,{s:'think'}],
  ['wait','n',3,'Maybe it is thirsty. VERY thirsty.',N,{n:'think',label:'thirsty'}],
  ['wait','s',3,'One small cup. Seeds sip.',S,{s:'happy'}],
  ['pour',null,4.6,'',cam(645,440,1.7,645,455,2),{label:'pour',n:'wow',s:'wow'}],
  ['pour','s',2.6,'That is a great many cups.',S,{s:'wow'}],
  ['soaked','n',2.8,'Why is it a little pond?',N,{n:'sad',s:'sad',label:'soaked'}],
  ['soaked','s',3.2,'Seeds need to breathe, like you.',S,{s:'think'}],
  ['soaked','n',2.4,'Did I drown it?',N],
  ['soaked','s',3.4,'I do not think so. We can let it drain.',two,{s:'happy'}],
  ['shout','n',2.8,'GROW! GROW, PLEASE! GROW!',N,{n:'wow',s:'happy',label:'shouting'}],
  ['shout','s',2.6,'It does not have ears.',S,{s:'think'}],
  ['shout','n',2.8,'Then I will have to go and look.',N,{n:'cross'}],
  ['shout','s',2,'Nell, wait...',S,{s:'wow'}],
  ['dug',null,3.4,'',P,{label:'dug',n:'wow',s:'wow'}],
  ['dug','n',3,'It has a tiny white tail!',N,{n:'wow'}],
  ['dug','s',3,'That is its very first root.',S,{s:'sad'}],
  ['dug','n',2.4,'It was already working?',N,{n:'sad'}],
  ['dug','s',3,'Where you could not see.',S,{s:'happy'}],
  ['dug','n',3,'I wrecked it. I wreck everything.',N,{n:'sad',label:'wreck'}],
  ['dug','s',3.4,'You were curious. Roots are tough.',two,{s:'happy'}],
  ['dug','s',3.2,'Tuck it back. Root side down. Gently.',S],
  ['dug','n',3,"Sorry, seed. Take your time. I mean it.",N,{n:'sad',label:'sorry'}],
  ['dug',null,2.6,'',push,{n:'happy'}]
];
const act3=[
  ['count',null,3.6,'',ins,{label:'count'}],
  ['friday','n',2.6,"It's Friday. It's only dirt.",N,{n:'sad',s:'happy',label:'friday'}],
  ['friday','s',3,'Busy dirt.',S],
  ['friday','n',3.2,'But I have nothing to give Nani.',N,{n:'sad'}],
  ['friday','s',3,'I know someone who makes big things.',S,{s:'think'}],
  ['porch','o',3,'A sunflower taller than a fence?',O,{n:'happy',s:'happy',label:'porch'}],
  ['porchN','n',2.6,'By tomorrow. Is that silly?',N,{n:'think'}],
  ['porch','o',3.2,'Not for a kite, sweetheart. Grab the glue.',OS],
  ['porchN','s',2.8,'I cannot grab glue. I have spouts.',S,{s:'think'}],
  ['porch','o',2.6,'Then you sit on the corners.',OS],
  ['made',null,3.6,'',cam(640,360,1.12,640,356,1),{label:'made',n:'wow',s:'wow'}],
  ['party',null,2.8,'',wide,{label:'party',n:'happy',s:'happy'}],
  ['partyN','n',3,'Happy birthday! This one is for today.',N,{n:'wow'}],
  ['party','g',3,'Oh, my. Look at the size of him.',G],
  ['potGiftN','n',3.2,'And this one is for later.',N,{n:'happy',s:'happy',label:'later'}],
  ['potGiftN',null,3.4,'',P,{label:'up'}],
  ['potGiftN','n',2.6,'IT CAME UP!',N,{n:'wow'}],
  ['potGiftN','s',2.6,'This morning. Right on time.',S,{s:'wow'}],
  ['potGift','g',3.4,"I don't get many presents that keep going.",G],
  ['potGiftN','n',3,"It'll be giant in eighty days.",N,{n:'happy'}],
  ['potGift','g',3,'Then you had better come back and see.',GN],
  ['potGiftN','n',2.4,"I can wait.",N,{n:'happy',label:'canwait'}],
  ['potGift',null,3,'',push,{s:'happy'}]
];
const tag=[
  ['night',null,3.6,'',cam(640,360,1,600,440,1.3),{label:'night',s:'happy'}],
  ['night','s',3,'Day seven. Two leaves. Very good.',cam(540,490,1.9)],
  ['night',null,3,'',cam(870,500,1.6,900,515,2.2),{label:'shoot',s:'wow'}],
  ['night','s',3,'Oh.',cam(430,502,2.15),{s:'wow'}],
  ['night','s',3.4,'Nani? How tall does a bolt grow?',cam(665,490,1.55),{s:'think',label:'howTall'}],
  ['night',null,3,'',cam(903,520,2.2,903,515,2.5),{label:'blinkHold'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,55],[act1,72],[act2,81],[act3,70],[tag,22]];
for(const [rows] of acts)for(const r of rows)if(r[1]==='n'||r[1]==='s')r[5]={...r[5],offscreen:true};
const {lines}=timing(acts);

// Nell and Sprout are art: swap the drawing whenever a row changes their mood, and move a mouth when they speak.
const KINDS={n:{art:m=>W.nell(m),talk:m=>W.nellTalk(m),head:188,z:600},s:{art:m=>W.sprout(m),talk:()=>W.sproutTalk(),head:148,z:590}};
function actorsArt(id,who){
  const rows=lines.filter(l=>l.row[0]===id),out=[];
  for(const [k,[x,y,scale=1.25]] of Object.entries(who)){
    const K=KINDS[k];let mood=k==='s'&&id==='wake'?'sleep':'happy',spans=[];
    for(const l of rows){
      mood=l.row[5]?.[k]??mood;
      const last=spans.at(-1),end=round(l.start+l.duration);
      if(last?.mood===mood)last.end=end;else spans.push({mood,start:l.start,end});
      if(l.row[1]===k)out.push(prop(`${k}Mouth${out.length}`,K.talk(mood),x,y,K.z+1,{scale,start:round(l.start+.05),end:round(end-.25)}));
    }
    spans.forEach((s,i)=>out.push(prop(`${k}Body${i}`,K.art(s.mood),x,y,K.z,{scale,start:s.start,end:s.end})));
    out.push(prop(k+'h',W.dot(),x,Math.round(y-K.head*scale),1,{}));
  }
  return out;
}

function scenes(at){
  const gran=(x=250)=>put('g',x,692,1.02,{z:500}),odette=put('o',1045,692,1.02,{z:500});
  const scene=(id,name,light,backdrop,who,placements=[],props=[])=>({id,name,...light,backdrop,placements,props:[...actorsArt(id,who),...props]});
  const bed=(id,name,who,props=[],placements=[],light=day)=>scene(id,name,light,W.garden(),who,placements,props);
  const both={n:[440,690],s:[850,690]};
  const pot=(stage,o={})=>prop('pot-'+stage,W.pot(stage),645,566,300,{scale:1.2,...o});
  const boltSoil=(o={})=>prop('bolt',W.bolt(),903,562,310,{scale:1.3,...o});
  const insert=(id,name,art,props=[])=>({id,name,...day,backdrop:art,placements:[],props});
  return [
    bed('arrive','The garden gate',{n:[600,690]},[],[gran()]),
    scene('wake','The potting shed',dusk,W.shed(),{n:[430,690],s:[860,690]}),
    bed('arriveN','Nell at the gate',{n:[600,690]}),
    insert('title','Title card',W.title('Episode one: Not by Saturday')),
    bed('meet','Meeting Sprout',both,[prop('seed',W.seed(),524,606,610,{scale:1.3})]),
    insert('packet','The packet',W.card([['GIANT SUNFLOWER',56,'#a9653f'],['one very good seed',30],['Sow as deep as a thumb.',34],['Flowers in about 80 DAYS.',44,'#c0392b'],['Please be patient.',28,'#4c7268']])),
    bed('plant','Planting',both,[pot('soil'),prop('seed',W.seed(),645,330,620,{scale:1.8,start:at.seedIn,end:at.seedIn+2.4,path:[{at:at.seedIn+.4,x:645,y:340},{at:at.seedIn+2.2,x:645,y:470}]})]),
    bed('bolt','A loose bolt',both,[pot('soil'),boltSoil({start:at.bolt,path:[{at:at.bolt+.2,x:850,y:500},{at:at.bolt+.9,x:903,y:562}]})]),
    bed('wait','Waiting',both,[pot('soil'),boltSoil()]),
    bed('pour','Too much water',{n:[440,690],s:[880,690]},[pot('soil',{end:at.pour+2.6}),pot('soaked',{start:at.pour+2.6}),prop('can',W.can(),565,450,610,{scale:1.2,rotation:22}),prop('water',W.water(),662,420,620,{start:at.pour+.4}),boltSoil()]),
    bed('soaked','A little pond',both,[pot('soaked'),prop('can',W.can(),328,600,610,{scale:1.1}),boltSoil()]),
    bed('shout','Shouting at seeds',both,[pot('soil'),boltSoil()]),
    bed('dug','The root',both,[pot('soil'),boltSoil(),prop('root',W.dugSeed(),645,458,620,{end:at.sorryEnd})]),
    insert('count','Counting the days',W.card([["SPROUT'S GARDEN LOG",40,'#4c7268'],['Sunday: dirt.',34],['Monday: dirt. Nell sang.',34],['Tuesday: dirt. Nell did not dig.',34],['Wednesday: dirt. Very proud of her.',34],['Thursday: dirt.',34]],{h:500})),
    bed('friday','Friday',both,[pot('soil'),boltSoil()]),
    scene('porch','Mrs. Odette',day,W.porch(),{n:[440,690],s:[850,690]},[odette],[]),
    scene('porchN','Nell and Sprout on the porch',day,W.porch(),{n:[440,690],s:[850,690]}),
    scene('made','The big flower',day,W.porch(),{n:[470,690],s:[850,690]},[],[prop('kite',W.kite(1.5),660,600,400)]),
    bed('party','Saturday',{n:[470,690],s:[820,690]},[prop('kite',W.kite(1.35),960,570,320),boltSoil()],[gran()]),
    bed('potGift','The other present',both,[pot('sprout'),prop('kite',W.kite(1.35),1080,570,320),boltSoil()],[gran()]),
    bed('partyN','Nell, Saturday',{n:[470,690],s:[820,690]},[prop('kite',W.kite(1.35),960,570,320),boltSoil()]),
    bed('potGiftN','The pot up close',both,[pot('sprout'),prop('kite',W.kite(1.35),1080,570,320),boltSoil()]),
    scene('night','Night in the garden',night,W.garden({dark:true}),{s:[430,690]},[],[pot('two'),prop('shoot',W.ironShoot(),903,564,330,{scale:1.3})]),
    {id:'black',name:'Cut to black',...night,backdrop:black(),placements:[],props:[]}
  ];
}
const at_=g=>({gaze:g});
const looks={
  arrive:{g:at_('nh')},porch:{o:at_('nh')},party:{g:at_('nh')},potGift:{g:at_('nh')}
};

const make=()=>show.build({
  number:1,name:'Not By Saturday',brief:'A girl with six days and a garden robot with all the time in the world plant one sunflower seed.',acts,scenes,looks,
  overlays:at=>[{type:'lower-third',start:at.meet+.2,duration:2.2,title:'Sprout',detail:'Garden helper. Recently asleep.'}],
  sound:(at,{q,bed})=>{
    bed('amb_outdoor_park',0,at.shed,.7);bed('music_warm_pad',.2,at.shed,.85,'music');
    bed('amb_studio_room',at.shed,at.title,.7);bed('music_mystery_pizzicato',at.shed,at.woke,.85,'music');
    q('door_open_creak',at.shed+.3,{gain:.5,duration:1.4});q('impact_metal_clang',at.woke-.1,{gain:.25,duration:1.6});
    bed('music_warm_pad',at.woke+3,at.title,.8,'music');
    q('music_fanfare_short',at.title+.2,{gain:.6,duration:2.2});
    bed('amb_outdoor_park',at.title,at.night,.75);
    bed('music_mystery_pizzicato',at.meet,at.bolt,.8,'music');q('commercial_pop',at.seedIn+2.1,{gain:.5,duration:.35});q('paper_rustle',at.packet,{gain:.4,duration:1.4});
    q('impact_metal_clang',at.bolt+.8,{gain:.2,duration:1.2});bed('music_warm_pad',at.bolt+2,at.wait,.8,'music');
    bed('music_mystery_pizzicato',at.wait,at.pour,.85,'music');
    q('pouring_water',at.pour+.3,{gain:.6,duration:3});q('water_splash',at.pour+2.6,{gain:.4,duration:1.6});
    bed('music_warm_pad',at.soaked,at.shouting,.75,'music');bed('music_mystery_pizzicato',at.shouting,at.dug,.85,'music');
    q('sub_drop',at.dug,{gain:.25,duration:1.6});bed('music_warm_pad',at.dug+2,at.friday,.85,'music');
    q('paper_rustle',at.count,{gain:.4,duration:1.4});
    bed('music_warm_pad',at.friday,at.porch,.7,'music');bed('music_mystery_pizzicato',at.porch,at.party,.9,'music');
    q('paper_rustle',at.made,{gain:.45,duration:1.4});q('commercial_sparkle',at.made+.8,{gain:.5,duration:1});
    q('crowd_applause_small',at.party+.3,{gain:.35,duration:3.8});
    bed('music_warm_pad',at.party,at.night,.9,'music');q('commercial_sparkle',at.up+.5,{gain:.6,duration:1});
    bed('amb_outdoor_park',at.night,at.black,.5);bed('music_mystery_pizzicato',at.night,at.shoot,.7,'music');
    q('commercial_sparkle',at.shoot+.5,{gain:.55,duration:1});bed('music_warm_pad',at.shoot,at.black,.75,'music');
    q('station_comedy_bumper',at.blinkHold+.2,{gain:.35,duration:2.4});
    for(const t of [at.woke-1,at.meet+.3,at.porch+.2])q('footstep_grass',t,{gain:.4,duration:.42});
  }
});
export default make;
