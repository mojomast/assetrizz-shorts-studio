// FOG HARBOR BLUES, episode one: "Two Blasts". Somebody has been sounding a dead man's
// foghorn for four winters. Last night they stopped one short.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,night,dusk,grip,draw} from '../kit.mjs';

const wide=cam(640,360,1,640,364,1.06),two=cam(515,384,1.55),iC=cam(300,384,1.75),oC=cam(735,384,1.75);
const CU=cam(640,330,1.25,640,326,1.36);
const off={offscreen:true};
const cold=[
  ['harbor',null,4,'',cam(640,360,1,700,350,1.18),{label:'harbor'}],
  ['harbor','i',4,'Fog Harbor. It rains here out of habit.',cam(700,350,1.18,720,350,1.25),{...off,label:'vo'}],
  ['harbor','i',4.4,'At eleven forty, the horn on Pier Nine sounds three times.',cam(760,340,1.3,780,335,1.45),off],
  ['harbor',null,3.6,'',cam(780,335,1.45),{label:'blasts'}],
  ['harbor','i',3,'Last night, it sounded twice.',cam(780,335,1.45,780,330,1.6),{...off,label:'twice'}],
  ['office',null,2.6,'',wide,{label:'office'}],
  ['office','o',3,'You are the one who finds things?',two],
  ['office','i',3.4,'Things, people. Once, a parrot. He did not want finding.',iC],
  ['office','o',3.4,'My husband Augustin kept that horn.',oC,{label:'augustin'}],
  ['office','o',3.8,"Three blasts meant: I'm coming home.",two],
  ['office','i',2,'And where is Augustin now?',iC],
  ['closeO','o',3.6,'Four winters under the hill.',CU,{label:'hill'}],
  ['closeO','o',4,'The horn never missed a night.',CU,{label:'never'}],
  ['closeI','i',3,'...Who has been blowing it, Mrs. Bell?',CU],
  ['office','o',3.2,'I never asked. I was afraid it would stop.',oC,{label:'afraid'}],
  ['title',null,4.4,'',cam(640,360,1,640,352,1.06),{label:'title'}]
];
const act1=[
  ['pier',null,3.4,'',cam(640,360,1,700,366,1.12),{label:'pier'}],
  ['pier','i',4,'Pier Nine. Forty feet of bad planks and one good horn.',cam(850,384,1.45),{label:'planks'}],
  ['lock',null,3.6,'',cam(640,360,1,640,356,1.14),{label:'lock'}],
  ['lock','i',3.6,'A new padlock. Put on in a hurry, in the rain.',cam(640,356,1.14,720,400,1.3),off],
  ['lock','i',3,'Condemned. By order of the new owner.',cam(720,400,1.3,800,440,1.5),off],
  ['ticketFind','i',3.4,'And under the window, somebody left me a present.',cam(800,384,1.5),{label:'find'}],
  ['ticket',null,3.6,'',cam(640,360,1,640,350,1.16),{label:'ticket'}],
  ['ticket','i',3,'A coat check stub. The Pearl Room. Number fourteen.',cam(640,350,1.16),off],
  ['shop',null,2.4,'',wide,{label:'shop'}],
  ['shop','d',2.6,"We're closed, Vale.",oC],
  ['shop','i',2.4,"Your door's open, Desmond.",iC],
  ['shop','d',3,"It's a lock shop. It's advertising.",oC],
  ['shop','i',3.2,'Pier Nine. Your padlock?',two,{label:'your'}],
  ['shop','d',3.2,'Fitted it last night. Paid in advance.',oC,{label:'fitted'}],
  ['shop','i',1.6,'By who?',iC],
  ['shop','d',3.4,'A locksmith never tells.',oC],
  ['shop','i',3.6,'You still owe me for the business with the safe.',iC,{label:'safe'}],
  ['shop','d',2.4,'...Vivian Marlowe.',oC,{label:'viv'}],
  ['shop','d',3.2,'Funny thing. I heard two blasts while I worked.',two],
  ['shop','d',3.2,'Then I snapped the lock shut, and no third.',oC,{label:'snap'}],
  ['shop','i',3,'Did you look inside first?',iC],
  ['closeD','d',3.4,'...Why would anyone be inside?',CU,{label:'inside'}]
];
const act2=[
  ['club',null,3.4,'',cam(640,360,1.12,600,372,1.2),{label:'club'}],
  ['club','v',3.4,'Miss Vale. You drip on a very expensive floor.',oC,{label:'drip'}],
  ['club','i',3.4,'I hear you bought yourself a pier, Mrs. Marlowe.',iC],
  ['club','v',3.6,'I bought a view. The horn came with it.',oC],
  ['club','v',4,'My guests pay for music. Not for that animal at midnight.',two,{perf:{v:'present'}}],
  ['club','i',2.6,'Eleven forty.',iC],
  ['club','v',2.8,'Whatever it is, it is finished.',oC,{label:'finished'}],
  ['deed',null,4,'',cam(640,360,1,640,350,1.14),{label:'deed'}],
  ['deed','i',4.6,'Her deed had a catch. Old harbor charter, clause six.',cam(640,350,1.14),off],
  ['deed','i',5,'A signal station sounded every night may not be pulled down.',cam(640,350,1.14,640,345,1.2),off],
  ['club','v',4,'And last night it fell silent halfway. So down it comes.',cam(700,384,1.65,700,382,1.75),{label:'down'}],
  ['club','v',2.2,'Do get your coat.',oC],
  ['club','i',2.2,"I didn't check one.",iC],
  ['coat',null,2.6,'',wide,{label:'coat'}],
  ['coat','i',2.4,'Lose a ticket?',two,{label:'lose'}],
  ['coat','p',2.4,"Never seen it.",oC],
  ['coat','i',3,"It's yours. It was at the horn house.",iC],
  ['coat','p',3,'Lots of people go to the horn house.',oC],
  ['coat','i',2.6,'Name two.',iC],
  ['coat',null,3,'',two,{label:'pause'}],
  ['coat','p',3.6,'Is Mrs. Bell angry?',cam(700,384,1.7,700,382,1.8),{label:'angry'}],
  ['coat','i',3.6,"She's worried. Come and tell her why she shouldn't be.",two,{label:'worried'}]
];
const act3=[
  ['night',null,3.6,'',cam(640,360,1,640,366,1.06),{label:'night'}],
  ['night','p',3.4,'I slept in that horn house the winter I was seventeen.',cam(550,384,1.6)],
  ['night','p',3.8,'Mr. Bell found me. He brought soup and asked nothing.',cam(550,384,1.65,550,382,1.75)],
  ['night','p',3.6,'He taught me the horn. Three means somebody is home.',cam(550,384,1.75),{label:'taught'}],
  ['night','p',3.8,"He said: don't ever let her hear two.",cam(550,384,1.75),{label:'hearTwo'}],
  ['night','o',3,'Child. That was you? All this time?',cam(330,384,1.75),{label:'child'}],
  ['night','p',3.6,'One thousand four hundred and sixty nights.',cam(550,384,1.75)],
  ['night','i',3.2,'And last night, the lock went on.',cam(770,384,1.7)],
  ['night','p',3.8,'With me inside. The air line froze. I went out the window.',cam(550,384,1.65),{label:'window'}],
  ['night','v',3.6,'Very touching. Two blasts is still a broken record.',cam(990,384,1.65),{label:'record'}],
  ['night',null,2.6,'',cam(770,384,1.5),{label:'think'}],
  ['night','i',3.2,'Mrs. Marlowe, do you know the harbor code?',cam(770,384,1.75),{label:'code'}],
  ['rules',null,3.6,'',cam(640,360,1,640,350,1.14),{label:'rules'}],
  ['rules','i',3.8,'Two short blasts. "I am altering my course to port."',cam(640,350,1.14),off],
  ['night','i',4,"Two isn't a broken signal. It's a different one.",cam(770,384,1.75),{label:'different',perf:{i:'point'}}],
  ['night','i',3.6,'The station was sounded. Every night. No gaps.',cam(770,384,1.65)],
  ['night','v',3.6,'...You are an extremely tiresome woman.',cam(990,384,1.75),{label:'tiresome'}],
  ['night','i',2.2,'I bill by the day.',cam(770,384,1.75)],
  ['night','o',3.4,'Pip. You will come to supper. Sunday.',cam(330,384,1.75),{label:'supper'}],
  ['night','p',2.4,'Is that an order?',cam(550,384,1.75)],
  ['night','o',2.4,'It is soup.',cam(330,384,1.75)],
  ['key',null,3,'',cam(640,360,1.05,640,350,1.15),{label:'key'}],
  ['night','d',3.2,"Spare key. No charge. Don't tell anybody.",cam(190,384,1.7),{label:'spare'}],
  ['harbor',null,6,'',cam(780,335,1.5,660,355,1.1),{label:'home'}]
];
const tag=[
  ['late','i',4,'Case closed. Eleven forty, the next night.',cam(470,384,1.4,470,384,1.55),{label:'late'}],
  ['late',null,3,'',cam(330,384,1.7),{label:'three'}],
  ['late',null,3.4,'',cam(330,384,1.75),{label:'five',dir:{i:{emotion:'suspicious',gaze:'camera'}}}],
  ['late','i',3.2,'...That was five.',cam(330,384,1.75),{label:'was5'}],
  ['rules5',null,4,'',cam(640,360,1,640,350,1.14),{label:'rules5'}],
  ['closeI','i',2.8,'Somebody out there is in trouble.',CU,{label:'trouble'}],
  ['black',null,2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,57],[act1,70],[act2,73],[act3,78],[tag,22]];

function scenes(at){
  const G_=(blinds=false)=>prop('grade',W.grade(blinds),640,360,990);
  const sc=(id,name,backdrop,placements=[],props=[],o={})=>({id,name,...(o.time??night),backdrop,placements,props:[...props,...(o.clean?[]:[G_(o.blinds)])]});
  const insert=(id,name,backdrop)=>sc(id,name,backdrop,[],[],{clean:true});
  const I=(x=300,o={})=>put('i',x,700,1.04,{z:500,...o});
  const deskSet=[prop('desk',W.desk(),440,704,800),prop('lamp',W.deskLamp(),200,532,820),prop('phone',W.phone(),640,534,815)];
  const counterSet=(label)=>[prop('counter',W.counter(label),640,704,800)];
  const close=(id,a,set,blinds)=>sc(id,'Close',set,[put(a,640,1130,2.4,{z:500})],[],{blinds});
  return [
    insert('harbor','The harbor',W.harbor()),
    sc('office','The office',W.office(),[I(300),put('o',700,704,1.04,{z:501})],deskSet,{blinds:true}),
    close('closeO','o',W.office(),true),
    close('closeI','i',W.office(),true),
    insert('title','Title card',W.title('Episode one: Two blasts')),
    sc('pier','Pier Nine',W.pier(),[put('i',850,698,1.04,{z:500,path:[{at:at.pier,x:420,y:698},{at:at.pier+3.2,x:850,y:698}]})]),
    insert('lock','The padlock',W.lockCard()),
    sc('ticketFind','Under the window',W.pier(),[I(800)],[prop('ticket',W.ticket(),92,-250,830,{ownerId:'i',start:at.find+1.2,scale:.8})]),
    insert('ticket','The stub',W.card([['THE PEARL ROOM',40],['COAT CHECK',30,'#55595f'],['No. 14',120,'#1d1f23'],['Not responsible for items left in fog',24,'#55595f']],{w:620,h:460})),
    sc('shop','Crail\'s',W.shop(),[I(300),put('d',700,700,1.04,{z:501})],counterSet('KEYS CUT'),{time:dusk}),
    close('closeD','d',W.shop()),
    sc('club','The Pearl Room',W.club(),[I(300),put('v',700,700,1.04,{z:501})],[],{time:dusk}),
    insert('deed','Clause six',W.card([['HARBOR CHARTER, CLAUSE SIX',34,'#55595f'],['No signal station sounded',44],['each and every night',44],['shall be pulled down.',44]])),
    sc('coat','Coat check',W.coatRoom(),[I(300),put('p',700,700,1.04,{z:501})],[...counterSet('COAT CHECK'),prop('ticket',W.ticket(),92,-250,830,{ownerId:'i',scale:.8})],{time:dusk}),
    sc('night','Pier Nine, 11:30',W.pier(),[put('d',-140,700,1,{z:504,path:[{at:at.spare-4,x:-140,y:700},{at:at.spare-2,x:190,y:700}]}),put('o',330,706,1.04,{z:503}),put('p',550,698,1.04,{z:502}),put('i',770,700,1.04,{z:501}),put('v',990,700,1.04,{z:500})],
      [prop('log',W.logbook(),-84,-185,830,{ownerId:'p',scale:.9}),prop('spare',W.keyProp(),86,-195,840,{ownerId:'d'})]),
    insert('rules','The code',W.card([['HARBOR SIGNAL CODE',34,'#55595f'],['ONE short:  turning to starboard',36,'#55595f'],['TWO short:  turning to port',52],['THREE short:  going astern',36,'#55595f']])),
    insert('key','The spare',W.card([['SPARE KEY',44],['PIER NINE HORN HOUSE',34,'#55595f'],['-',80,'#e9e6dd'],['for P.',44]],{w:560,h:420,under:[draw.C(586,285,30,'none',{stroke:'#d99a1f',strokeWidth:14}),draw.R(612,276,110,18,'#d99a1f'),draw.R(684,290,14,30,'#d99a1f'),draw.R(708,290,14,22,'#d99a1f')]})),
    sc('late','The office, late',W.office(),[I(300)],deskSet,{blinds:true}),
    insert('rules5','Five',W.card([['HARBOR SIGNAL CODE',34,'#55595f'],['FIVE short blasts:',52],['"DANGER.',56],['I DOUBT YOUR INTENTIONS."',48]])),
    sc('black','Cut to black',black(),[],[],{clean:true})
  ];
}
const tk={handTarget:grip('ticket','right',[0,28])};
const looks={
  office:{i:{gaze:'o'},o:{gaze:'i',emotion:'nervous'}},
  closeO:{o:{gaze:'camera',emotion:'warm'}},closeI:{i:{gaze:'camera',emotion:'suspicious'}},
  pier:{i:{gaze:'none'}},ticketFind:{i:{gaze:'ticket',emotion:'suspicious',...tk}},
  shop:{i:{gaze:'d',emotion:'suspicious'},d:{gaze:'i',emotion:'deadpan'}},closeD:{d:{gaze:'camera',emotion:'nervous'}},
  club:{i:{gaze:'v',emotion:'deadpan'},v:{gaze:'i',emotion:'confident'}},
  coat:{i:{gaze:'p',emotion:'neutral',...tk},p:{gaze:'i',emotion:'nervous'}},
  night:{d:{gaze:'p',handTarget:grip('spare','right',[0,0])},o:{gaze:'p',emotion:'warm'},p:{gaze:'o',emotion:'shy',handTarget:grip('log','left',[0,0])},i:{gaze:'p'},v:{gaze:'i',emotion:'impatient'}},
  late:{i:{gaze:'none',emotion:'warm'}}
};

const make=()=>show.build({
  number:1,name:'Two Blasts',brief:'A private investigator finds out who has been sounding a dead man\'s foghorn.',acts,scenes,looks,
  overlays:at=>[
    {type:'lower-third',start:at.harbor+.4,duration:3,title:'Fog Harbor',detail:'11:40 p.m. Raining.'},
    {type:'lower-third',start:at.shop+.2,duration:2.2,title:'Crail Locks and Keys',detail:'Open when it suits him'},
    {type:'lower-third',start:at.night+.3,duration:3,title:'Pier Nine',detail:'The next night, 11:30'}
  ],
  sound(at,{q,bed}){
    const horn=(t,n,gap=.85,len=.65,gain=.55)=>{for(let k=0;k<n;k++)q('sub_hull_hum',t+k*gap,{duration:len,gain,fadeIn:.08,fadeOut:.18})};
    bed('rain_light',0,at.office,.75);bed('wind_breeze',0,at.office,.4);
    horn(at.blasts+.2,2,1.4,1);
    bed('music_warm_pad',at.vo,at.office,.6,'music',{fadeOut:.4});
    bed('rain_light',at.office,at.title,.55);q('door_open_creak',at.office,{gain:.35});
    bed('music_mystery_pizzicato',at.office,at.augustin,.65,'music',{fadeOut:.3});bed('music_warm_pad',at.augustin,at.title,.7,'music',{fadeOut:.3});
    q('music_jazz_sting',at.title+.2,{kind:'music',gain:.75});bed('rain_light',at.title,at.pier,.5);
    bed('rain_light',at.pier,at.shop,.75);for(let k=0;k<5;k++)q('footstep_wood',at.pier+.3+k*.6,{gain:.4});
    bed('music_suspense_pulse',at.pier,at.shop,.55,'music',{fadeOut:.2});q('impact_metal_clang',at.lock+.2,{gain:.25});q('paper_rustle',at.ticket,{gain:.4});
    bed('amb_studio_room',at.shop,at.club,.75);q('door_open_creak',at.shop,{gain:.35});bed('music_mystery_pizzicato',at.shop,at.viv,.7,'music',{fadeOut:.2});
    q('music_suspense_stab',at.viv+.4,{kind:'music',gain:.35});bed('music_suspense_pulse',at.viv+2,at.inside,.5,'music',{fadeOut:.15});q('music_suspense_stab',at.inside+1.6,{kind:'music',gain:.35});
    bed('amb_banquet_hall',at.club,at.coat,.55);bed('music_warm_pad',at.club,at.deed,.7,'music',{fadeOut:.3});
    q('paper_rustle',at.deed,{gain:.4});bed('music_suspense_pulse',at.deed,at.down,.5,'music',{fadeOut:.3});bed('music_mystery_pizzicato',at.down,at.coat,.6,'music',{fadeOut:.2});
    bed('amb_studio_room',at.coat,at.night,.8);bed('music_suspense_pulse',at.coat,at.pause,.45,'music',{fadeOut:.2});bed('music_warm_pad',at.angry,at.night,.6,'music',{fadeOut:.3});
    bed('rain_light',at.night,at.late,.65);bed('music_warm_pad',at.night,at.record,.65,'music',{fadeOut:.2});
    bed('music_suspense_pulse',at.record,at.different,.45,'music',{fadeOut:.2});q('paper_rustle',at.rules,{gain:.4});q('riser_short',at.different-1.4,{gain:.3});
    bed('music_warm_pad',at.different,at.home,.75,'music',{fadeOut:.3});q('glass_clink',at.key+.3,{gain:.35});
    horn(at.home+1,3,1.3,.95,.6);q('music_romantic_swell',at.home+.4,{kind:'music',gain:.55});bed('wind_breeze',at.home,at.late,.6);
    bed('rain_light',at.late,at.black+2,.6);bed('music_mystery_pizzicato',at.late,at.three,.6,'music',{fadeOut:.2});
    horn(at.three+.2,3,.9,.6,.55);horn(at.three+2.9,5,.6,.4,.55);
    q('paper_rustle',at.rules5,{gain:.4});bed('music_suspense_pulse',at.rules5,at.black,.55,'music',{fadeOut:.1});q('music_jazz_sting',at.black,{kind:'music',gain:.6,duration:2});
  }
});
export default make;
