// CASA MARIGOLD, episode one: "In Three". A will divides the farm three ways among two children.
import {show} from './world.mjs';
import * as W from './world.mjs';
import {black} from '../../substandard-art.mjs';
import {cam,prop,put,shake,day,dusk,night,grip} from '../kit.mjs';

// Sala marks: notary 270, Beatriz 450, Valentina 640, Rafael 820, the door 1030.
const S=cam(640,368,1.1),P_=cam(380,384,1.7),B_=cam(450,384,1.75),V_=cam(640,384,1.75),R_=cam(820,384,1.75),I_=cam(914,384,1.72),VR=cam(730,384,1.55),BV=cam(545,384,1.55);
const CU=cam(640,330,1.25,640,326,1.36),ZOOM=cam(640,336,1.05,640,326,1.42),WIDE=cam(640,360,1,640,364,1.07);
const cold=[
  ['dawn',null,3.4,'',cam(640,360,1.12,600,350,1.2),{label:'dawn'}],
  ['sala','p',3,'"I, Aurelio Montoya, grower of marigolds..."',P_,{label:'will'}],
  ['sala','b',2.4,'Slower. I want to feel it.',B_],
  ['sala','p',3.2,'"...leave my farm to my children. In three equal parts."',P_,{label:'three'}],
  ['cuB','b',1.8,'In THREE?',ZOOM,{label:'gasp1'}],
  ['sala','r',2.6,'Mama. There are two of us. I counted.',R_],
  ['sala','v',2.4,'Read it again, Licenciado.',V_],
  ['sala','p',2,'Three. He underlined it.',P_],
  ['door',null,2.6,'',cam(914,384,1.55,914,384,1.7),{label:'doors'}],
  ['door','i',2.2,'Sorry. The gate was open.',I_,{label:'sorry'}],
  ['door','i',3,'My name is Inés. I think I might be the three.',I_],
  ['cuB','b',2.6,'...Somebody bring me a chair.',CU,{label:'chair'}],
  ['cuV','v',2.4,"You're standing next to one.",CU],
  ['cuB','b',2.6,'A BETTER chair.',ZOOM,{label:'better'}],
  ['title',null,4.4,'',cam(640,360,1,640,352,1.06),{label:'title'}]
];
const act1=[
  ['porch','b',2.8,'Who sent you? The Ortegas? The bank?',cam(450,384,1.7),{label:'porch'}],
  ['porch','i',2.4,'The mail. Every year, on my birthday.',cam(750,384,1.7)],
  ['packet',null,3.6,'',cam(640,360,1,640,352,1.12),{label:'packet'}],
  ['porch','i',3.4,'Twenty-six packets of seed. No name. Just this farm.',cam(750,384,1.65)],
  ['porch','v',3,'Papa never remembered a birthday in his life.',cam(610,384,1.7)],
  ['porch','b',2.6,'He gave me a hoe for our anniversary.',cam(450,384,1.75),{label:'hoe'}],
  ['porch','i',2,'Was it a good hoe?',cam(750,384,1.75)],
  ['porch','b',2.2,'...It was an excellent hoe.',cam(450,384,1.75),{dir:{b:{gaze:'none',emotion:'shy'}}}],
  ['porch','v',3.4,"Harvest is in nine days. I don't have time for a sister.",cam(610,384,1.65)],
  ['porch','i',2.8,"I don't take much time. I brought my own shears.",cam(750,384,1.65),{label:'own'}],
  ['rafa','r',2.6,'Great news, everyone! Good for all of us!',cam(820,384,1.6),{label:'rafa'}],
  ['rafa','r',3.2,'On the drive up, I sold my third to a golf course.',cam(820,384,1.7),{label:'sold'}],
  ['cuV','v',1.8,'You did WHAT?',ZOOM],
  ['rafa','r',2.4,"It's a very tasteful golf course.",cam(820,384,1.7)],
  ['slap','b',2.2,'Rafael. Come closer to your mother.',cam(540,384,1.6),{label:'closer'}],
  ['slap',null,2.4,'',shake(640,384,1.6,11),{label:'slap'}],
  ['slap','r',2.4,'You hit me with a bouquet.',cam(730,384,1.7),{label:'hit'}],
  ['slap','b',2.6,'A small one. I still love you.',cam(540,384,1.7)],
  ['porch','p',3,'Ah. Then I must open the blue envelope.',cam(280,384,1.7),{label:'blue'}],
  ['porch','b',2,'How many envelopes are there?',cam(450,384,1.75)],
  ['porch','p',2.4,'I am not permitted to count them.',cam(280,384,1.75)],
  ['clause',null,5,'',cam(640,360,1,640,350,1.12),{label:'clause'}],
  ['cuR','r',2.8,"I've never cut a flower. I've barely met one.",CU,{label:'never'}]
];
const act2=[
  ['rows','c',3,'Cut low. One stem, one bloom. No crying on them.',cam(380,384,1.6),{label:'rows'}],
  ['rows','r',2.2,'Is there a machine for this?',cam(914,384,1.65)],
  ['rows','c',1.8,'There is. You.',cam(380,384,1.7)],
  ['work',null,4.2,'',cam(640,368,1.12,640,376,1.3),{label:'work'}],
  ['work','v',2.4,'Who taught you the thumb trick?',cam(500,384,1.65)],
  ['work','i',3,'Nobody. A note came with packet number twelve.',cam(780,384,1.65)],
  ['work','v',3,'"Thumb under the head, so she doesn\'t bruise."',cam(500,384,1.7),{label:'thumb'}],
  ['work','i',1.8,'How did you know?',cam(780,384,1.7),{dir:{i:{emotion:'nervous'}}}],
  ['work','v',2.8,'Somebody used to say that to me.',cam(500,384,1.75),{dir:{v:{gaze:'none',emotion:'shy'}}}],
  ['work',null,2.2,'',cam(640,384,1.45),{label:'look'}],
  ['chela','c',3.4,'Forty-one years I cut these flowers.',cam(640,360,1,640,360,1.06),{label:'chela'}],
  ['chela','c',2.6,'Not one envelope.',cam(640,362,1.1)],
  ['chela',null,2.2,'',cam(640,362,1.16)],
  ['rows','r',2.8,'Chela! Mine keep coming off at the neck!',cam(914,384,1.7),{label:'neck',perf:{r:'argue'}}],
  ['rows','c',2.4,'Then you are picking buttons.',cam(380,384,1.7)],
  ['shade','b',3,'Look at her. Stealing my children\'s flowers.',cam(470,384,1.65),{label:'shade'}],
  ['shade','p',2.4,'She is very fast, señora.',cam(780,384,1.65)],
  ['shade','b',2.8,'She has his patience. I hate it.',cam(470,384,1.75)],
  ['shade','p',2.6,'She also left you lemonade.',cam(780,384,1.7),{label:'lemon'}],
  ['shade','b',2.4,'...With or without mint?',cam(470,384,1.75)],
  ['shade','p',1.4,'With.',cam(780,384,1.75)],
  ['cuBp','b',2.6,'That little manipulator.',ZOOM,{label:'manip'}],
  ['rafCut','r',3.4,'I came here to sell dirt and leave.',cam(640,360,1,640,360,1.06),{label:'rafCut'}],
  ['rafCut','r',3.2,'But number sixty-one was really beautiful.',cam(640,362,1.1),{dir:{r:{emotion:'shy'}}}],
  ['rafCut','r',2,'I named him Gustavo.',cam(640,362,1.16)]
];
const act3=[
  ['tally',null,4,'',cam(640,360,1,640,350,1.12),{label:'tally'}],
  ['count','c',2.6,'Sundown. Shears down, everybody.',cam(366,384,1.6),{label:'count'}],
  ['count','c',3,'Rafael. Sixty-one. And some buttons.',cam(366,384,1.6)],
  ['count','r',2,"Gustavo's in there. Be gentle.",cam(914,384,1.65),{label:'gentle'}],
  ['count','c',3.4,'Valentina, four hundred. Inés... four hundred.',cam(366,384,1.55),{label:'tie'}],
  ['count','b',2,'Count again.',cam(490,384,1.75)],
  ['count','c',2.2,'I counted three times. I enjoyed none.',cam(366,384,1.7)],
  ['count','p',3.2,'A tie. That would be the red envelope.',cam(914,384,1.65),{label:'red',perf:{p:'present'}}],
  ['count','i',3.4,"Keep the third. I only want to know who sent the seeds.",cam(700,384,1.6),{label:'who'}],
  ['count','v',2.4,'Let me see that packet.',cam(640,384,1.7)],
  ['lists',null,5,'',cam(640,360,1,640,350,1.14),{label:'lists'}],
  ['count','v',2.6,"That's not Papa's handwriting.",cam(640,384,1.7),{label:'hand'}],
  ['count','v',2.4,"Mama. That's how you make your sevens.",cam(590,384,1.6),{dir:{v:{gaze:'b'}}}],
  ['cuBd','b',3,'Lots of women... cross their sevens... like a tiny hat.',CU,{label:'hat',dir:{b:{emotion:'nervous'}}}],
  ['count','p',3.6,'"In case of a tie, the third goes to Beatriz\'s daughter."',cam(914,384,1.65),{label:'ruling'}],
  ['cuVd','v',2,"Well. That's me.",CU,{dir:{v:{emotion:'confident'}}}],
  ['count','p',2.6,'He has written, "Which one?"',cam(914,384,1.75),{label:'which'}],
  ['count',null,2.8,'',cam(640,372,1.12,640,380,1.25),{label:'silence'}],
  ['cuI','i',2.2,'...Which one?',CU,{dir:{i:{emotion:'nervous'}}}],
  ['night','b',3.2,'You promised me, Aurelio. You promised.',cam(440,384,1.55,440,380,1.7),{label:'promise'}],
  ['nightV','v',2.4,'Mama. Is she your daughter?',cam(770,384,1.65),{label:'ask'}],
  ['nightV',null,2.6,'',cam(440,384,1.6,440,382,1.75),{label:'breath'}],
  ['cuBn','b',2,'...Yes.',ZOOM,{label:'yes',dir:{b:{emotion:'shy'}}}]
];
const tag=[
  ['hold',null,4.4,'',cam(640,366,1.05,640,378,1.35),{label:'hold'}],
  ['third','p',3.2,'Forgive me. There is also a black one.',cam(914,384,1.65),{label:'black1'}],
  ['third','r',2.8,"Relax, Mama. This one can't be worse.",cam(730,384,1.6)],
  ['third','r',2,"I'm the easy child.",cam(730,384,1.7),{dir:{r:{gaze:'camera',emotion:'triumphant'}}}],
  ['envelope',null,4.8,'',cam(640,360,1,640,350,1.16),{label:'envelope'}],
  ['cuRn','r',2.6,'...What does that mean? Mama?',CU,{label:'mean',dir:{r:{emotion:'nervous'}}}],
  ['cuBn',null,2.6,'',ZOOM,{label:'stare'}],
  ['black',null,2.2,'',cam(640,360,1),{label:'black'}]
];
const acts=[[cold,55],[act1,80],[act2,72],[act3,69],[tag,24]];

function scenes(at){
  const sb=W.sala(),front=()=>prop('flowers',W.frontRow(),640,704,900);
  const P1=put('p',270,700,1.02,{z:500}),B1=put('b',450,704,1.05,{z:505}),V1=put('v',640,700,1.02,{z:503}),R1=put('r',820,700,1.04,{z:502});
  const env=(id='env')=>prop(id,W.envelope(),86,-215,830,{ownerId:'p'});
  const ins=(id,name,art,o=dusk)=>({id,name,...o,backdrop:art,placements:[],props:[]});
  const close=(id,a,back,o=dusk)=>({id,name:'Close-up',...o,backdrop:back,placements:[put(a,640,1130,2.4,{z:500})],props:[]});
  return [
    {id:'dawn',name:'The fields at dawn',...day,backdrop:W.field('dawn'),placements:[],props:[front()]},
    {id:'sala',name:'The reading',...dusk,backdrop:sb,placements:[P1,B1,V1,R1],props:[env(),prop('fan',W.fan(),-88,-205,830,{ownerId:'b',scale:.7})]},
    {id:'door',name:'The door',...dusk,backdrop:W.sala({door:true}),placements:[B1,V1,R1,put('i',1030,698,1.02,{z:501,path:[{at:at.doors,x:1190,y:698},{at:at.doors+2.2,x:1030,y:698}]})],props:[prop('pk',W.packet(),70,-178,830,{ownerId:'i',scale:.85}),prop('fan',W.fan(),-88,-205,830,{ownerId:'b',scale:.7})]},
    close('cuB','b',sb),close('cuBp','b',W.veranda(),day),close('cuBd','b',W.field('dusk')),close('cuVd','v',W.field('dusk')),close('cuRn','r',W.altar(),night),close('cuV','v',sb),close('cuR','r',sb),close('cuI','i',W.field('dusk')),close('cuBn','b',W.altar(),night),
    ins('title','Title card',W.title('Episode one: In Three'),day),
    {id:'porch',name:'The veranda',...day,backdrop:W.veranda(),placements:[put('p',280,700,1.02,{z:499}),put('b',450,704,1.05,{z:505}),put('v',610,700,1.02,{z:503}),put('i',750,698,1.02,{z:502})],props:[env('blue'),prop('pk',W.packet(),70,-178,830,{ownerId:'i',scale:.85}),prop('fan',W.fan(),-88,-205,830,{ownerId:'b',scale:.7})]},
    ins('packet','A seed packet',W.paper([['SEED PACKET No. 7',34,'#1f7a78'],['For Inés, who is seven today.',46],['Plant them where they can see the sun.',34],['CASA MARIGOLD, Route 7',32,'#7a5a3a']],{seal:false,sheet:'#f3d9a0',back:'#1f5a58'}),day),
    {id:'rafa',name:'Rafael has news',...day,backdrop:W.veranda(),placements:[put('v',520,700,1.02,{z:503}),put('r',820,700,1.04,{z:502,path:[{at:at.rafa,x:1100,y:700},{at:at.rafa+2,x:820,y:700}]})],props:[prop('mob',W.phone(),86,-212,830,{ownerId:'r'})]},
    {id:'slap',name:'A mother corrects',...day,backdrop:W.veranda(),placements:[put('b',520,704,1.05,{z:505,path:[{at:at.slap,x:520,y:704},{at:at.slap+.45,x:600,y:704},{at:at.slap+1.4,x:540,y:704}]}),put('r',730,700,1.04,{z:502})],
      props:[prop('boq',W.bouquet(),86,-210,830,{ownerId:'b',scale:.85}),prop('burst',W.petals(),735,350,860,{start:at.slap+.45,end:at.hit+2.4,path:[{at:at.slap+.45,x:735,y:345},{at:at.hit+2.4,x:745,y:640}]})]},
    ins('clause','The blue envelope',W.paper([['THE BLUE ENVELOPE',34,'#1f4a8a'],['Whoever sells before the harvest',40],['forfeits their third to whoever',40],['cuts the most flowers by sundown.',40],['(This means you, Rafael.)',34,'#a3121f']],{back:'#1f3a6a'}),day),
    {id:'rows',name:'The cutting',...day,backdrop:W.field(),placements:[put('c',300,696,1.02,{z:500}),put('v',530,690,1,{z:498}),put('i',720,690,1,{z:497}),put('r',930,696,1.04,{z:501})],props:[front(),prop('sh',W.shears(),86,-212,930,{ownerId:'r'}),prop('shc',W.shears(),86,-212,930,{ownerId:'c'})]},
    {id:'work',name:'Side by side',...day,backdrop:W.field(),placements:[put('v',500,698,1.04,{z:500}),put('i',780,698,1.04,{z:501})],props:[front(),prop('av',W.armful(),-55,-225,930,{ownerId:'v',scale:.8}),prop('ai',W.armful(),55,-225,930,{ownerId:'i',scale:.8})]},
    {id:'chela',name:'Chela, to camera',...day,backdrop:W.field(),placements:[put('c',640,850,1.5,{z:500})],props:[prop('shc',W.shears(),86,-212,930,{ownerId:'c',scale:1.4})]},
    {id:'shade',name:'The shade',...day,backdrop:W.veranda(),placements:[put('b',470,704,1.05,{z:505}),put('p',780,700,1.02,{z:502})],props:[prop('fan',W.fan(),-88,-205,830,{ownerId:'b',scale:.7}),env()]},
    {id:'rafCut',name:'Rafael, to camera',...dusk,backdrop:W.field('dusk'),placements:[put('r',640,850,1.5,{z:500})],props:[prop('gus',W.bouquet(),0,-190,930,{ownerId:'r',scale:1.1})]},
    ins('tally','The tally board',W.paper([['SUNDOWN TALLY',40,'#f3d27a'],['Valentina   ||||  ||||  ||||',42,'#fbeed3'],['Inés        ||||  ||||  ||||',42,'#fbeed3'],['Rafael      |  (and buttons)',42,'#ffb000']],{seal:false,sheet:'#2a4a44',back:'#6a2a1a'})),
    {id:'count',name:'The count',...dusk,backdrop:W.field('dusk'),placements:[put('c',220,696,1.02,{z:500}),put('b',420,704,1.04,{z:505}),put('v',590,698,1,{z:503}),put('i',750,698,1,{z:502}),put('p',910,700,1.02,{z:501}),put('r',1070,698,1.02,{z:500})],
      props:[front(),env('red'),prop('pk',W.packet(),84,-200,930,{ownerId:'i',end:at.hand-5}),prop('pkv',W.packet(),84,-200,930,{ownerId:'v',start:at.hand-5}),prop('fan',W.fan(),-84,-200,930,{ownerId:'b',scale:.7})]},
    ins('lists','Two sevens',W.sevens()),
    {id:'night',name:'The altar',...night,backdrop:W.altar(),placements:[put('b',440,704,1.05,{z:500})],props:[prop('boq',W.bouquet(),86,-210,830,{ownerId:'b',scale:.85})]},
    {id:'nightV',name:'The altar, not alone',...night,backdrop:W.altar(),placements:[put('b',440,704,1.05,{z:500}),put('v',770,700,1.02,{z:501})],props:[prop('boq',W.bouquet(),86,-210,830,{ownerId:'b',scale:.85})]},
    {id:'hold',name:'Everyone heard',...night,backdrop:W.altar(),placements:[put('b',400,704,1.04,{z:505}),put('v',580,700,1,{z:503}),put('i',760,698,1,{z:502,path:[{at:at.hold,x:1180,y:698},{at:at.hold+3,x:760,y:698}]})],props:[prop('pk',W.packet(),70,-178,830,{ownerId:'i',scale:.85})]},
    {id:'third',name:'The black envelope',...night,backdrop:W.altar(),placements:[put('b',400,704,1.04,{z:505}),put('v',565,700,1,{z:503}),put('r',730,700,1.02,{z:502}),put('p',920,700,1.02,{z:501})],props:[env('black')]},
    ins('envelope','The black envelope',W.paper([['THE BLACK ENVELOPE',34,'#f3d27a'],['Good. Now that you are',44,'#fbeed3'],['being honest, Beatriz...',44,'#fbeed3'],['tell them about RAFAEL.',58,'#ffb000']],{sheet:'#1b1420',back:'#3a0f33'}),night),
    {id:'black',name:'Cut to black',...night,backdrop:black(),placements:[],props:[]}
  ];
}
const hold=(p,o=[0,0])=>({handTarget:grip(p,'right',o)});
const fanB={handTarget:grip('fan','left',[0,10])};
const looks={
  sala:{p:{gaze:'b',...hold('env')},b:{gaze:'p',...fanB},v:{gaze:'p'},r:{gaze:'p'}},
  door:{b:{gaze:'i',emotion:'suspicious',...fanB},v:{gaze:'i',emotion:'suspicious'},r:{gaze:'i'},i:{gaze:'b',...hold('pk')}},
  cuB:{b:{gaze:'camera',emotion:'excited'}},cuBp:{b:{gaze:'camera',emotion:'angry'}},cuBd:{b:{gaze:'camera',emotion:'nervous'}},cuVd:{v:{gaze:'camera',emotion:'confident'}},cuRn:{r:{gaze:'camera',emotion:'nervous'}},cuV:{v:{gaze:'camera',emotion:'deadpan'}},cuR:{r:{gaze:'camera',emotion:'nervous'}},cuI:{i:{gaze:'camera'}},cuBn:{b:{gaze:'camera'}},
  porch:{p:{gaze:'b',...hold('blue')},b:{gaze:'i',emotion:'suspicious',...fanB},v:{gaze:'i'},i:{gaze:'b',...hold('pk')}},
  rafa:{v:{gaze:'r',emotion:'angry'},r:{gaze:'v',emotion:'triumphant',...hold('mob')}},
  slap:{b:{gaze:'r',emotion:'angry',...hold('boq',[0,20])},r:{gaze:'b',emotion:'nervous'}},
  rows:{c:{gaze:'r',...hold('shc',[0,10])},v:{gaze:'c'},i:{gaze:'c'},r:{gaze:'c',emotion:'nervous',...hold('sh',[0,10])}},
  work:{v:{gaze:'i',emotion:'suspicious',handTarget:grip('av','left',[0,30])},i:{gaze:'v',handTarget:grip('ai','right',[0,30])}},
  chela:{c:{gaze:'camera',...hold('shc',[0,10])}},
  shade:{b:{gaze:'p',emotion:'impatient',...fanB},p:{gaze:'b',...hold('env')}},
  rafCut:{r:{gaze:'camera',emotion:'neutral',handTarget:grip('gus','right',[0,20])}},
  count:{c:{gaze:'b'},b:{gaze:'c',emotion:'impatient',handTarget:grip('fan','left',[0,10])},v:{gaze:'c'},i:{gaze:'c',handTarget:grip('pk','right',[0,0])},p:{gaze:'c',...hold('red')},r:{gaze:'c'}},
  night:{b:{gaze:'none',emotion:'shy',...hold('boq',[0,20])}},
  nightV:{b:{gaze:'v',emotion:'shy',...hold('boq',[0,20])},v:{gaze:'b',emotion:'nervous'}},
  hold:{b:{gaze:'i',emotion:'shy'},v:{gaze:'b'},i:{gaze:'b',emotion:'nervous',...hold('pk')}},
  third:{b:{gaze:'p',emotion:'nervous'},v:{gaze:'p'},r:{gaze:'b',emotion:'confident'},p:{gaze:'b',...hold('black')}}
};
// Once the packet changes hands, so do the eyelines and grips.
const late=row=>{const o=row[5]??={};o.dir={...o.dir,v:{gaze:'b',handTarget:grip('pkv','right',[0,0]),...o.dir?.v},i:{gaze:'v',handTarget:null,...o.dir?.i},b:{gaze:'v',emotion:'nervous',...o.dir?.b},c:{gaze:'b',...o.dir?.c},r:{gaze:'b',...o.dir?.r},p:{gaze:'b',handTarget:grip('red','right',[0,0]),...o.dir?.p}}};
const from=act3.findIndex(r=>r[3]==='Let me see that packet.');
for(const row of act3.slice(from))if(row[0]==='count'){late(row);if(!row[5].dir.i.handTarget)delete row[5].dir.i.handTarget;}

const make=()=>show.build({
  number:1,name:'In Three',brief:'A late flower grower leaves his marigold farm in three shares to a widow who can account for two children.',acts,scenes,looks,
  overlays:at=>[
    {type:'lower-third',start:at.dawn+.4,duration:2.8,title:'Casa Marigold',detail:'Nine days to harvest'},
    {type:'lower-third',start:at.chela+.3,duration:3,title:'Forewoman, 41 years',detail:'Envelopes received: zero'},
    {type:'lower-third',start:at.rafCut+.3,duration:3,title:'Heir, one afternoon',detail:'Flowers named: one'}
  ],
  sound(at,{q,bed}){
    bed('wind_breeze',0,at.will,.7);bed('music_romantic_swell',0,at.will+2,.75,'music',{fadeOut:.6});
    bed('amb_studio_room',at.will,at.title,.7);bed('music_warm_pad',at.will,at.three+2,.6,'music',{fadeOut:.2});
    q('music_suspense_stab',at.gasp1,{kind:'music',gain:.45});bed('music_mystery_pizzicato',at.gasp1+1.8,at.doors,.7,'music',{fadeOut:.2});
    q('door_slam',at.doors,{gain:.4});bed('music_suspense_pulse',at.doors,at.chair,.55,'music',{fadeOut:.2});
    bed('music_mystery_pizzicato',at.chair,at.title,.6,'music',{fadeOut:.2});q('music_suspense_stab',at.better,{kind:'music',gain:.4});
    bed('music_romantic_swell',at.title,at.porch,.85,'music',{fadeOut:.4});
    bed('amb_outdoor_park',at.porch,at.tally,.6);bed('music_warm_pad',at.porch,at.rafa,.6,'music',{fadeOut:.2});
    q('paper_rustle',at.packet,{gain:.4});
    bed('music_mystery_pizzicato',at.rafa,at.closer,.7,'music',{fadeOut:.15});q('music_suspense_stab',at.sold+2.6,{kind:'music',gain:.4});
    bed('music_suspense_pulse',at.closer,at.slap,.5,'music',{fadeOut:.1});q('whoosh_fast',at.slap+.2,{gain:.35});q('impact_slap',at.slap+.45,{gain:.5});q('crowd_gasp',at.slap+.7,{gain:.25});
    bed('music_mystery_pizzicato',at.hit,at.clause,.7,'music',{fadeOut:.2});q('paper_tear',at.blue,{gain:.35});
    bed('music_news_bed',at.clause,at.rows,.5,'music',{fadeOut:.2});q('music_sad_trombone',at.never+2.4,{kind:'music',gain:.3});
    bed('music_mystery_pizzicato',at.rows,at.work,.7,'music',{fadeOut:.2});
    bed('music_warm_pad',at.work,at.chela,.8,'music',{fadeOut:.4});for(let i=0;i<4;i++)q('paper_tear',at.work+.5+i*.8,{gain:.18,duration:.25});
    bed('music_mystery_pizzicato',at.neck,at.rafCut,.65,'music',{fadeOut:.2});q('glass_clink',at.lemon+1,{gain:.35});q('music_suspense_stab',at.manip,{kind:'music',gain:.35});
    bed('music_romantic_swell',at.rafCut,at.tally,.6,'music',{fadeOut:.3});
    bed('wind_breeze',at.tally,at.black,.65);bed('music_suspense_pulse',at.tally,at.who,.5,'music',{fadeOut:.2});q('whistle_blow',at.count,{gain:.25,duration:.9});
    bed('music_warm_pad',at.who,at.lists,.7,'music',{fadeOut:.2});q('paper_rustle',at.lists,{gain:.4});
    bed('music_suspense_pulse',at.lists,at.ruling,.55,'music',{fadeOut:.15});q('music_suspense_stab',at.hand+2.6,{kind:'music',gain:.35});
    q('paper_tear',at.ruling-.4,{gain:.35});q('riser_long',at.ruling,{gain:.25});bed('music_mystery_pizzicato',at.ruling,at.silence,.45,'music',{fadeOut:.1});
    q('music_suspense_stab',at.which+2,{kind:'music',gain:.45});
    bed('music_warm_pad',at.promise-2,at.yes,.75,'music',{fadeOut:.1});q('impact_boom',at.yes+1,{gain:.4});
    bed('music_romantic_swell',at.hold,at.black1,.65,'music',{fadeOut:.2});bed('music_mystery_pizzicato',at.black1,at.envelope,.65,'music',{fadeOut:.1});
    q('music_suspense_stab',at.envelope+.4,{kind:'music',gain:.45});bed('music_suspense_pulse',at.envelope,at.black,.55,'music',{fadeOut:.2});q('impact_boom',at.black,{gain:.45});
  }
});
export default make;
