// DEAD WEIGHT, episode three: "Extravehicular". The station will not stop turning, the only
// clean suits do not fit anyone, and two cleaners clip on to the strongest thing they can see.
import {show} from './world.mjs';
import * as W from './world.mjs';
import * as Q from './ep3-art.mjs';
import * as A from '../../substandard-art.mjs';
import * as X from '../../substandard-art3.mjs';
import {cam,prop,put,rig,shake,day,dusk,night,grip,drift} from '../kit.mjs';

const wide=cam(640,360,1),push=(z=1.07,x=640,y=360)=>cam(640,360,1,x,y,z);
const CU=cam(640,330,1.25,640,326,1.36),CUh=cam(640,330,1.32);
const off={offscreen:true};

// ---- cold open ----
const wK=cam(400,384,1.6),wM=cam(620,384,1.65),wC=cam(900,384,1.7),wMK=cam(510,384,1.45);
const U1=cam(160,384,1.6),C1=cam(505,384,1.75),M1=cam(745,384,1.75),K1=cam(950,384,1.7),MK1=cam(850,384,1.55);
const cold=[
  ['win','k',2,'Ooh. Sunrise.',push(),{label:'open'}],
  ['win','k',1.8,'Ooh. Sunset.',cam(430,384,1.4),{label:'dusk1'}],
  ['win','k',1.8,'Ooh. Sunrise.',cam(400,382,1.75),{label:'dawn2'}],
  ['win','m',3.4,"Eleven since breakfast. You don't get that at home.",wMK,{label:'eleven'}],
  ['win','c',2.1,'Why is the Earth going ROUND?',wC,{label:'round',perf:{c:'argue'}}],
  ['win','m',2.5,'The Earth always goes round, Commander.',wMK],
  ['win','c',1.8,'Not every TWENTY SECONDS.',wC],
  ['mod','d',3,'We are rotating. Like a supermarket chicken.',cam(640,360,1,560,362,1.14),{label:'mod'}],
  ['mod','u',2.6,'It began when they repaired the toilet.',U1],
  ['mod','k',1.8,'It does flush beautifully.',K1],
  ['mod','u',3.2,'The panels are losing the sun. Power fails at six.',cam(240,384,1.45)],
  ['mod','c',3.2,"The brake is outside. I'll go. MAUDE, my spacesuit.",C1],
  ['mod','u',1.9,'They washed it, Commander.',U1],
  ['mod',null,2.2,'',cam(850,390,1.5),{label:'tiny',dir:{k:{handTarget:grip('tiny','right',[0,30])},c:{gaze:'tiny'},m:{gaze:'tiny',emotion:'warm'}}}],
  ['mod','k',1.5,'It came up lovely.',K1],
  ['mod','c',1.7,'What did the LABEL say?',C1],
  ['care',null,1.8,'',cam(640,360,1.04,640,350,1.16),{label:'care'}],
  ['mod','m',1.8,'Nobody reads the label.',M1],
  ['nearK','k',2,'...I read the label.',CU,{label:'nearK'}],
  ['mod','m',1.5,'You READ it?',MK1,{dir:{m:{gaze:'k',emotion:'nervous'},k:{gaze:'m',emotion:'shy'}}}],
  ['nearK','k',2.3,'You were enjoying the bubbles.',CUh,{dir:{k:{emotion:'warm'}}}],
  ['nearC','c',4,'NOTHING weighs anything up here. And you two are STILL dead weight.',CU,{label:'nearC'}],
  ['mod','u',2.6,'Two suits were never washed. Theirs.',cam(240,384,1.45)],
  ['mod','m',1.9,"I've done the simulator.",M1,{perf:{m:'triumphant'},dir:{m:{gaze:'c',emotion:'triumphant'}}}],
  ['title',null,4,'',cam(640,360,1,640,352,1.05),{label:'title'}]
];

// ---- act one: out of the door ----
const lC=cam(880,384,1.75),lK=cam(600,384,1.7),lMK=cam(480,384,1.5);
const act1=[
  ['cutL','d',2.6,'There was a small spacesuit left over.',cam(850,362,1.62),{label:'cutL'}],
  ['cutL','d',3.1,'Barbara passed the medical. The men did not.',cam(640,360,1,620,360,1.06),{label:'barbara'}],
  ['cutL',null,1.5,'',cam(620,360,1.06)],
  ['lock','c',3.2,'One lever. It says PULL. You pull it, and you come back.',cam(640,360,1,690,366,1.18),{label:'lock'}],
  ['lock','kx',1.9,'Which way is up, out there?',lK],
  ['lock','c',1.5,'There is no up.',lC],
  ['lock','kx',2.6,"Then how will we know if we've fallen?",lK],
  ['lock',null,1.5,'',lC,{dir:{c:{gaze:'camera',emotion:'exhausted'}}}],
  ['lock','c',2.8,'Why is there a vacuum cleaner in my airlock?',cam(770,384,1.4),{dir:{c:{gaze:'sucky'}}}],
  ['lock','kx',2.8,"Have you SEEN the outside, Commander? It's filthy.",lK],
  ['lock','c',2,'When did you last empty that?',lC,{dir:{c:{gaze:'sucky',emotion:'suspicious'}}}],
  ['lock','mx',1.4,'EMPTY it?',lMK],
  ['lock','c',4.2,'Clip your tether to the strongest thing you can see. Then check it.',cam(880,384,1.6,880,382,1.8)],
  ['panel','u',2.9,'Red means open. I did not choose the colours.',cam(640,360,1.06,640,356,1),{...off,label:'panel'}],
  ['wow',null,3.4,'',cam(640,360,1.3,640,360,1),{label:'wow'}],
  ['wow','kx',2.4,"It's a lot bigger than the museum.",cam(420,390,1.75)],
  ['ext','c',1.8,'Are you both clipped on?',cam(640,360,1,620,366,1.08),{...off,label:'ext'}],
  ['clips',null,2.4,'',cam(640,360,1,640,350,1.1),{label:'clips'}],
  ['ext','mx',2,'Clipped on. Checked it twice.',cam(560,326,1.6),{perf:{mx:'salute'}}],
  ['ext','mx',2.4,"There's the lever. We push off on three.",cam(700,356,1.08),{dir:{mx:{gaze:'brake'},kx:{gaze:'brake'}}}],
  ['sail',null,3.6,'',wide,{label:'sail'}],
  ['past','kx',1.7,'That was the lever.',cam(600,362,1.05),{label:'past'}],
  ['past','mx',2,"We'll get it on the way back.",cam(600,376,1.4)],
  ['watch','c',2.3,'What do you mean, on the way BACK?',cam(480,384,1.7),{label:'watch',perf:{c:'argue'}}],
  ['gone','mx',2.2,'Kyle. What did you clip on to?',cam(610,376,1.4),{label:'gone'}],
  ['gone','kx',1.2,'You.',cam(730,384,1.75)],
  ['gone','kx',1.8,'What did YOU clip on to?',cam(730,384,1.75)],
  ['gone','mx',1.8,'...You.',cam(490,384,1.75),{dir:{mx:{gaze:'camera',emotion:'nervous'}}}],
  ['far',null,3.2,'',push(1.08),{label:'far'}],
  ['watch','u',1.8,'I have logged that.',cam(890,384,1.6)]
];

// ---- act two: the most honest talk of their lives ----
const T2=cam(640,360,1.0,640,356,1.12),TK=cam(720,350,1.45),TM=cam(560,350,1.45);
const act2=[
  ['watch','c',1.9,'How much air do they have?',cam(590,384,1.4),{label:'air'}],
  ['watch','d',2.5,'Six hours. Four, if they talk.',cam(690,384,1.75)],
  ['watch','c',1.7,'...So, four.',cam(480,384,1.75),{dir:{c:{gaze:'camera',emotion:'exhausted'}}}],
  ['watch','c',2.8,'Gentlemen. Do not talk. Save your air.',cam(480,384,1.75)],
  ['gone2','kx',1.2,'Okay!',cam(720,384,1.7),{label:'gone2'}],
  ['gone2','c',1.5,'That was talking.',cam(620,370,1.3),off],
  ['gone2','kx',1.1,'Sorry!',cam(720,384,1.7)],
  ['gone2','c',1.4,'THAT was talk-',cam(620,370,1.3),{...off,label:'cutoff'}],
  ['gone2',null,3.4,'',cam(620,366,1.1,620,366,1.22),{label:'mute',perf:{mx:'argue',kx:'float-flail'}}],
  ['touch','kx',3.1,'THERE we go. Sound needs something to go through.',cam(640,360,1.12),{label:'touch',dir:{kx:{emotion:'triumphant'}}}],
  ['touch','kx',1.6,"It's in the manual.",TK],
  ['touch','mx',1.7,'You read the MANUAL?',TM,{dir:{mx:{emotion:'nervous'}}}],
  ['touch','kx',1.7,'Only the words.',TK],
  ['cutU','u',3.7,'They have been gone two hours. Nothing has been spilled.',cam(790,362,1.35),{label:'cutU'}],
  ['cutU',null,1.5,'',cam(790,362,1.45)],
  ['cutU','u',2,'I keep checking.',cam(795,360,1.7)],
  ['touch','mx',2.4,'Kyle. I never did the simulator.',T2,{label:'heart',dir:{mx:{emotion:'shy'}}}],
  ['touch','kx',1.3,'I know.',TK],
  ['touch','mx',2.1,'It was a ride. At a mall.',TM,{dir:{mx:{emotion:'shy'}}}],
  ['touch','kx',2.6,'I know, Matt. I held your pretzel.',TK],
  ['touch','mx',4,'And I should have read that form. I really thought it was the museum.',cam(560,350,1.3,560,346,1.48),{dir:{mx:{emotion:'exhausted'}}}],
  ['closeK','kx',2.4,'...I read the form.',CU,{label:'closeK'}],
  ['closeM',null,1.9,'',CU,{label:'closeM'}],
  ['closeM','mx',1.5,'You READ it?',CUh,{dir:{mx:{emotion:'nervous'}}}],
  ['form','kx',4.2,"It said, 'Commute: 400 kilometres. Up.'",cam(640,360,1.02,640,350,1.12),{...off,label:'form'}],
  ['touch','mx',3.1,'You KNEW it was space? And you got in the ROCKET?',TM,{perf:{mx:'argue'},dir:{mx:{emotion:'nervous'}}}],
  ['closeK','kx',2.2,'I was going to say something.',CUh,{dir:{kx:{gaze:'none',emotion:'shy'}}}],
  ['mem','kx',4.2,"But you'd bought a lunchbox, Matt. With a little rocket on it.",cam(640,360,1,600,362,1.12),{...off,label:'mem'}],
  ['mem2',null,3,'',cam(640,366,1.12,640,370,1.3),{label:'mem2'}],
  ['closeK','kx',2.7,"I'd never seen you that happy.",CU,{dir:{kx:{emotion:'warm'}}}],
  ['closeM','mx',2.8,"...You're scared of ESCALATORS.",CU,{dir:{mx:{emotion:'warm'}}}],
  ['closeK','kx',1.6,'Terrified.',CUh,{dir:{kx:{emotion:'warm'}}}],
  ['touch','mx',3.6,"She said, clip on to the strongest thing you can see.",T2,{dir:{mx:{gaze:'kx',emotion:'warm'}}}],
  ['touch','mx',2.8,'There was a whole space station, Kyle.',TM,{dir:{mx:{emotion:'warm'}}}],
  ['closeK','kx',2.5,"I didn't even look at it.",CU,{dir:{kx:{emotion:'warm'}}}],
  ['closeM','mx',2.4,'...Me neither.',CU,{dir:{mx:{emotion:'warm'}}}],
  ['far2',null,3.4,'',push(1.1,600,340),{label:'far2'}]
];

// ---- act three: SUCKY, reversed ----
const Cz=cam(480,384,1.75);
const act3=[
  ['dark','c',1.9,"It's very quiet.",cam(640,360,1.04,600,364,1.2),{label:'dark'}],
  ['dark','d',2.4,'You asked for quiet. Every day.',cam(700,384,1.7)],
  ['dark','c',1.9,'I KNOW what I asked for.',Cz],
  ['dark','d',3.6,'The spin can be stopped. Something must hit that end panel.',cam(610,384,1.4)],
  ['dark','d',3.2,'160 kilos, at walking pace. A dead weight.',cam(700,384,1.75)],
  ['closeC',null,1.8,'',CU,{label:'idea',dir:{c:{gaze:'camera',emotion:'nervous'}}}],
  ['adrift','kx',4.2,'The manual says, throw something THAT way and we go THIS way.',cam(640,360,1.12),{label:'adrift',perf:{kx:'point'}}],
  ['adrift','mx',2,"Throw WHAT? We've got nothing.",TM],
  ['adrift','kx',1.9,"SUCKY's bag is full.",cam(760,366,1.35),{dir:{kx:{gaze:'sucky'},mx:{gaze:'kx'}}}],
  ['adrift','kx',2,"We've NEVER emptied it.",TK,{dir:{mx:{gaze:'sucky',emotion:'triumphant'}}}],
  ['sw','kx',1.8,'What does OUT do?',cam(640,360,1.12),{...off,label:'sw'}],
  ['sw','mx',2,"It's never come up.",cam(640,350,1.12,660,344,1.3),{...off,label:'flip'}],
  ['blast',null,2.7,'',shake(640,360,1.06,9),{label:'blast'}],
  ['fly','mx',2,'That was the docking KEY!',cam(560,366,1.15),{label:'fly'}],
  ['fly','kx',1.5,'Shall we go back?',cam(800,378,1.5)],
  ['fly','mx',1,'NO!',cam(480,372,1.5)],
  ['radio','c',3.2,"They're coming back. They're... riding the vacuum.",cam(560,384,1.45),{label:'radio'}],
  ['fly','mx',2.2,'Commander! How do we STOP?',cam(560,366,1.2),{label:'fly2'}],
  ['closeC','c',1.5,"You don't.",CUh,{label:'closeC'}],
  ['closeC','c',3.4,'Gentlemen. I need you to be dead weight.',CU],
  ['fly','mx',3,"...We've trained our whole LIVES for this.",cam(560,366,1.1,560,366,1.35),{dir:{mx:{gaze:'camera',emotion:'triumphant'},kx:{gaze:'mx',emotion:'triumphant'}}}],
  ['hit',null,2.8,'',cam(640,360,1),{label:'hit'}],
  ['still',null,2,'',cam(640,360,1.1,640,360,1),{label:'still'}],
  ['still','d',2,'The chicken has stopped.',cam(740,384,1.7)],
  ['stuck','kx',2,'Matt? Have we fallen?',cam(640,360,1),{label:'stuck'}],
  ['stuck','mx',2.2,"...I think we've landed.",cam(560,372,1.3)],
  ['after','k',1.7,'You said pull it.',cam(760,384,1.35),{label:'after',perf:{k:'present'}}],
  ['after',null,1.6,'',cam(470,384,1.7),{dir:{c:{gaze:'leverOff',emotion:'exhausted'}}}],
  ['after','c',2.7,'Next time, clip on to the STATION.',cam(470,384,1.6)],
  ['after',null,1.6,'',cam(850,384,1.55),{dir:{m:{gaze:'k',emotion:'warm'},k:{gaze:'m',emotion:'warm'}}}],
  ['after','m',2.2,"We'll think about it.",cam(850,384,1.6)]
];

const tag=[
  ['tagwin',null,3.4,'',push(1.12,640,366),{label:'tagwin'}],
  ['tagwin','k',2.2,'Ooh. Sunset.',cam(640,376,1.3),{label:'sunset'}],
  ['park',null,7.8,'',cam(640,360,1),{label:'park'}],
  ['door',null,1.9,'',cam(640,366,1.12),{label:'door'}],
  ['door','k',1.9,'Did somebody knock?',cam(560,376,1.3)],
  ['door','m',2,"It's space, Kyle.",cam(720,376,1.3)],
  ['door',null,3,'',cam(640,366,1.12,640,362,1.0),{label:'knock2',dir:{m:{gaze:'camera',emotion:'nervous'},k:{gaze:'camera',emotion:'excited'}}}],
  ['black',null,2,'',wide,{label:'black'}]
];
const acts=[[cold,60],[act1,68],[act2,82],[act3,64],[tag,26]];

// ---- staging helpers ----
const hat=a=>prop('hat_'+a,W.helmet(),0,-345,900,{ownerId:a});
// A point on a man (in his own units from the feet), wherever he is and however he is tilted.
const on=(p,lx,ly)=>{const a=(p.rotation??0)*Math.PI/180,s=p.scale??1;return [p.x+s*(lx*Math.cos(a)-ly*Math.sin(a)),p.y+s*(lx*Math.sin(a)+ly*Math.cos(a))]};
// Two men on one pair of tethers. They bob together, so the lines stay attached.
function pair(a,b,from,to,{amp=9,period=6,dx=0,dy=0,sag=46,z=890}={}){
  const move=p=>({...p,...drift(p.x,p.y,from,to,{amp,period,dx,dy})}),[x1,y1]=on(a,26,-196),[x2,y2]=on(b,-26,-196);
  return {men:[move(a),move(b)],line:prop('ties',Q.ties(Math.round(x2-x1),Math.round(y2-y1),sag),Math.round(x1),Math.round(y1),z,drift(Math.round(x1),Math.round(y1),from,to,{amp,period,dx,dy}))};
}
const sucky=(o={})=>prop('sucky',W.vacuum(),108,-150,905,{ownerId:'kx',scale:.95,...o});
const floating=(id,art,x,y,z,from,to,o={},s={})=>prop(id,art,x,y,z,{...drift(x,y,from,to,o),...s});
const home={m:{name:'Matthew',emotion:'warm',rig:rig('0743_average_knitwear','0564_athletic_mechanic')},k:{name:'Kyle',emotion:'warm',rig:rig('026_plussize_knitwear','068_plussize_bohemian')}};
// Things SUCKY swallowed, going past to the left.
const junk=(from,to,seed=0)=>{const make=[()=>W.blob('#e8863a'),Q.sock,()=>W.blob('#e8863a'),Q.spoon,W.crumbs,()=>W.blob('#5fa36a')];
  return Array.from({length:Math.floor((to-from)/.55)},(_,i)=>{const t=from+i*.55,y=300+((i*7+seed)%6)*42;return prop('junk'+seed+'_'+i,make[(i+seed)%6](),330,y,870-i%2*400,{scale:.8+(i%3)*.25,rotation:(i*70)%360,start:t,end:t+1.15,path:[{at:t+.01,x:330,y:400},{at:t+1.14,x:26,y}]})});};

const make=()=>show.build({
  number:3,name:'Extravehicular',brief:'The spin has to be stopped by hand, outside, by the only two people whose suits still fit.',acts,
  guests:{mo:home.m,ko:home.k},
  scenes:at=>{
    const headset=prop('headset',X.headset(),0,-338,900,{ownerId:'c'});
    const past=pair(put('mx',560,676,1,{z:500,rotation:-10}),put('kx',800,640,1,{z:501,rotation:13}),at.past,at.pastEnd+3,{dx:40,dy:-14});
    const gone=pair(put('mx',490,680,1,{z:500,rotation:-8}),put('kx',730,676,1,{z:501,rotation:9}),at.gone,at.far,{});
    const gone2=pair(put('mx',470,688,1,{z:500,rotation:8}),put('kx',780,676,1,{z:501,rotation:-12}),at.gone2,at.touch,{sag:60});
    const lean=(from,to)=>pair(put('mx',419,846,1.45,{z:500,rotation:19}),put('kx',861,846,1.45,{z:501,rotation:-19}),from,to,{amp:7,period:8,sag:70});
    const touch=lean(at.touch,at.far2),adrift=lean(at.adrift,at.sw);
    const flyM=put('mx',400,690,1,{z:510,rotation:17}),flyK=put('kx',660,640,1,{z:500,rotation:27}),flying=pair(flyM,flyK,at.fly,at.hit,{amp:14,period:2.6,sag:20});
    const beach=(id,x,y,s,o={})=>prop(id,Q.halcyon(),x,y,20,{scale:s,...o});
    const S=at.hit+1.15,hitAngle=Q.angleAt(S);            // the moment of contact, and where the sky stops
    const comeIn=(p,ex,ey)=>({...p,path:[{at:at.hit+.001,x:p.x,y:p.y},{at:S,x:p.x+ex,y:p.y+ey},{at:S+.18,x:p.x+ex-26,y:p.y+ey+6},{at:at.hitEnd,x:p.x+ex-30,y:p.y+ey+8}]});
    const K14=1.4,seen={k:K14,at:[920,255],to:[760,300]};
    const saucerPath=[{at:at.park+.01,x:300,y:170,scale:.08},{at:at.park+1.7,x:900,y:300,scale:1.15},{at:at.park+2.5,x:960,y:310,scale:1.15},{at:at.park+3.1,x:960,y:310,scale:1.15},{at:at.park+4.7,x:560,y:395,scale:1.15},{at:at.park+5.1,x:560,y:395,scale:1.15},{at:at.park+5.7,x:590,y:418,scale:1.15}];
    const eat={k:prop('snackK',Q.sandwich(),82,-196,900,{ownerId:'k',start:at.tagwin+1.9}),m:prop('snackM',Q.sandwich(),-82,-196,900,{ownerId:'m'})};
    const table=[prop('lunch',Q.lunchbox(),640,470,880,{...drift(640,500,at.tagwin,at.park,{amp:7,period:6}),scale:1.1})];
    return [
      {id:'win',name:'The window, turning',...day,backdrop:Q.rollCupola(),
        placements:[put('k',400,690,1,{z:501,rotation:-7}),put('m',620,694,1,{z:500,rotation:6,start:at.eleven}),put('c',900,694,1.03,{z:502,rotation:-5,start:at.round})],
        props:[prop('pouch',Q.pouch(),88,-196,900,{ownerId:'k'}),prop('dusk',Q.tint('#ff7a2e42'),640,700,3000,{start:at.dusk1,end:at.dawn2}),prop('dawn',Q.tint('#ffd98a26'),640,700,3000,{start:at.dawn2,end:at.eleven})]},
      {id:'mod',name:'Main module',...day,backdrop:W.module(),
        placements:[put('u',150,694,.98,{z:499}),put('d',320,696,1,{z:500}),put('c',505,698,1.02,{z:503}),put('m',740,694,1,{z:501,rotation:-4}),put('k',955,692,1,{z:502,rotation:6})],
        props:[prop('porthole',Q.porthole(),1094,300,5),prop('tiny',Q.tinySuit(),92,-262,900,{ownerId:'k',scale:1.15,start:at.tiny}),floating('crumb',W.crumbs(),660,300,20,at.mod,at.title,{amp:20,period:9,dx:-60})]},
      {id:'care',name:'The care label',...day,backdrop:Q.careLabel(),placements:[],props:[]},
      {id:'nearK',name:'Kyle, close, in the module',...day,backdrop:W.module(),placements:[put('k',640,1130,2.4,{z:500})],props:[prop('porthole',Q.porthole(),1094,300,5)]},
      {id:'nearC',name:'Reyes, close, in the module',...day,backdrop:W.module(),placements:[put('c',640,1130,2.4,{z:500})],props:[prop('porthole',Q.porthole(),1094,300,5)]},
      {id:'title',name:'Title card',...day,backdrop:W.title('Episode three: Extravehicular'),placements:[],props:[]},
      {id:'cutL',name:'Greenhouse, to camera',...day,backdrop:W.module({plants:true}),placements:[put('d',850,836,1.42,{z:500})],
        props:[prop('porthole',Q.porthole(),1094,300,5),floating('barbara',Q.barbara(),372,372,600,at.cutL,at.lock,{amp:12,period:5},{scale:1.7,rotation:-7})]},
      {id:'lock',name:'Airlock',...dusk,backdrop:W.airlock(),placements:[put('mx',370,700,1,{z:500,rotation:-4}),put('kx',585,702,1,{z:501,rotation:5}),put('c',890,700,1.03,{z:502})],
        props:[hat('mx'),hat('kx'),sucky({x:128,y:-222})]},
      {id:'panel',name:'The button',...dusk,backdrop:Q.panel(),placements:[],props:[]},
      {id:'wow',name:'Outside',...day,backdrop:Q.hull({roll:true}),placements:[put('mx',330,506,.5,{z:500,still:true}),put('kx',420,506,.5,{z:501,still:true})],props:[hat('mx'),hat('kx'),sucky(),prop('brake',Q.lever(),700,502,400,{scale:.5})]},
      {id:'ext',name:'On the hull',...day,backdrop:Q.hull({roll:true,k:2,at:[330,500],to:[460,566]}),placements:[put('mx',540,592,1,{z:500,rotation:-4}),put('kx',750,590,1,{z:501,rotation:6})],props:[hat('mx'),hat('kx'),sucky(),prop('brake',Q.lever(),1130,568,400,{scale:1.05})]},
      {id:'clips',name:'Two clips',...day,backdrop:Q.belts(),placements:[],
        props:[prop('hookA',Q.hook(1),620,480,60,{path:[{at:at.clips+.35,x:560,y:470},{at:at.clips+.6,x:330,y:352},{at:at.clips+.7,x:330,y:360}]}),prop('hookB',Q.hook(-1),760,560,61,{path:[{at:at.clips+1.25,x:800,y:500},{at:at.clips+1.5,x:950,y:352},{at:at.clips+1.6,x:950,y:360}]})]},
      {id:'sail',name:'Past the lever',...day,backdrop:Q.hull({roll:true,k:1.4,at:[760,500],to:[640,650]}),
        ...(()=>{const a=put('mx',150,690,.86,{z:500,rotation:38}),b=put('kx',330,650,.86,{z:501,rotation:52}),go=p=>({...p,path:[{at:at.sail+.001,x:p.x,y:p.y},{at:at.sail+.5,x:p.x+30,y:p.y+14},{at:at.sail+1.9,x:p.x+330,y:p.y-60},{at:at.sailEnd,x:p.x+800,y:p.y-150}]}),[x1,y1]=on(a,26,-196),[x2,y2]=on(b,-26,-196);
          return {placements:[go(a),go(b)],props:[hat('mx'),hat('kx'),sucky({x:70,y:-120}),go(prop('ties',Q.ties(Math.round(x2-x1),Math.round(y2-y1),40),Math.round(x1),Math.round(y1),890)),prop('brake',Q.lever(),640,652,400,{scale:1.1})]}})()},
      {id:'past',name:'On the way back',...day,backdrop:Q.hull({roll:true,k:1.4,at:[760,500],to:[230,560]}),placements:past.men,props:[hat('mx'),hat('kx'),sucky(),past.line,prop('brake',Q.lever(),230,562,400,{scale:1.1})]},
      {id:'watch',name:'At the window',...day,backdrop:Q.rollCupola(),placements:[put('c',480,696,1.03,{z:502}),put('d',690,696,1,{z:500}),put('u',890,694,.98,{z:499})],props:[headset]},
      {id:'gone',name:'Clipped on to you',...day,backdrop:Q.deep({angle:8}),placements:gone.men,props:[hat('mx'),hat('kx'),sucky(),gone.line,beach('away',1080,220,.42,{path:[{at:at.gone+.001,x:1080,y:220,scale:.42},{at:at.far,x:1120,y:200,scale:.32}]})]},
      {id:'far',name:'Leaving',...day,backdrop:Q.deep({angle:0}),placements:[],props:[beach('ship',930,300,1),prop('two',Q.tinyMen(),610,350,60,{scale:1,path:[{at:at.far+.001,x:610,y:350,scale:1},{at:at.farEnd,x:330,y:250,scale:.62}]})]},
      {id:'gone2',name:'Out of range',...day,backdrop:Q.deep({angle:14}),placements:gone2.men,props:[hat('mx'),hat('kx'),sucky(),gone2.line,beach('away',1090,190,.26)]},
      {id:'touch',name:'Helmets together',...day,backdrop:Q.deep({angle:-10,ey:760}),placements:touch.men,props:[hat('mx'),hat('kx'),touch.line,beach('away',1120,180,.13),floating('sucky',W.vacuum(),1110,470,480,at.touch,at.far2,{amp:10,period:7},{flip:true,rotation:12})]},
      {id:'cutU',name:'MAUDE, to camera',...day,backdrop:W.module(),placements:[put('u',800,836,1.42,{z:500})],props:[prop('porthole',Q.porthole(),1094,300,5)]},
      {id:'closeK',name:'Kyle, close',...day,backdrop:Q.deep({angle:-10,ey:760}),placements:[put('kx',640,1130,2.4,{z:500})],props:[hat('kx')]},
      {id:'closeM',name:'Matthew, close',...day,backdrop:Q.deep({angle:24,ey:760}),placements:[put('mx',640,1130,2.4,{z:500})],props:[hat('mx')]},
      {id:'form',name:'The form',...day,backdrop:Q.form(),placements:[],props:[]},
      {id:'mem',name:'The front hall, that morning',...day,weightless:false,backdrop:Q.hallway(),placements:[put('mo',470,690,1.06,{z:500}),put('ko',830,694,1.06,{z:501})],
        props:[prop('lunch',Q.lunchbox(),4,-196,900,{ownerId:'mo'}),prop('sheet',Q.sheet(),-62,-214,900,{ownerId:'ko'})]},
      {id:'mem2',name:'The front hall, folded',...day,weightless:false,backdrop:Q.hallway(),placements:[put('mo',470,690,1.06,{z:500}),put('ko',830,694,1.06,{z:501})],
        props:[prop('lunch',Q.lunchbox(),92,-398,900,{ownerId:'mo',rotation:-6}),prop('sheet',Q.sheet(),-66,-150,400,{ownerId:'ko',scale:.6})]},
      {id:'far2',name:'Two very small men',...day,backdrop:Q.deep({angle:0,ey:760,n:192}),placements:[],props:[floating('two',Q.tinyMen(),600,300,60,at.far2,at.dark,{amp:10,period:7},{scale:.8}),beach('ship',1130,170,.1)]},
      {id:'dark',name:'Low power',...night,backdrop:W.module({alarm:true}),placements:[put('c',480,696,1.03,{z:502}),put('d',700,696,1,{z:500}),put('u',930,694,.98,{z:499})],props:[headset,prop('porthole',Q.porthole(),1094,300,5)]},
      {id:'adrift',name:'Something to throw',...day,backdrop:Q.deep({angle:-10,ey:760}),placements:adrift.men,props:[hat('mx'),hat('kx'),adrift.line,beach('away',160,190,.13),floating('sucky',W.vacuum(),1060,470,905,at.adrift,at.sw,{amp:10,period:7},{flip:true,rotation:8})]},
      {id:'sw',name:'IN and OUT',...day,backdrop:Q.setting(),placements:[],props:[prop('knob',Q.knob(),415,325,60,{path:[{at:at.flip+1.15,x:415,y:325},{at:at.flip+1.4,x:863,y:325}]})]},
      {id:'blast',name:'OUT',...day,backdrop:Q.deep({angle:-10,ey:760}),
        ...(()=>{const a=put('mx',420,690,1,{z:510,rotation:17}),b=put('kx',680,650,1,{z:500,rotation:27}),go=p=>({...p,path:[{at:at.blast+.35,x:p.x,y:p.y},{at:at.blast+1.1,x:p.x+110,y:p.y-20},{at:at.blastEnd,x:p.x+1000,y:p.y-150}]}),[x1,y1]=on(a,26,-196),[x2,y2]=on(b,-26,-196);
          return {placements:[go(a),go(b)],props:[hat('mx'),hat('kx'),go(prop('ties',Q.ties(Math.round(x2-x1),Math.round(y2-y1),20),Math.round(x1),Math.round(y1),890)),prop('sucky',W.vacuum(),-28,-178,905,{ownerId:'mx',flip:true}),prop('jet',Q.jet(),-150,-240,870,{ownerId:'mx',start:at.blast+.35}),...junk(at.blast+.5,at.blastEnd+.4,1)]}})()},
      {id:'fly',name:'Under power',...day,backdrop:Q.deep({angle:-16,ey:820}),placements:flying.men,
        props:[hat('mx'),hat('kx'),flying.line,prop('sucky',W.vacuum(),-28,-178,905,{ownerId:'mx',flip:true}),prop('jet',Q.jet(),-150,-240,870,{ownerId:'mx'}),prop('streaks',Q.streaks(),1000,330,30),
          prop('dock',Q.dockKey(),420,330,880,{scale:1.25,start:at.fly+.1,end:at.fly+2.1,path:[{at:at.fly+.12,x:330,y:380},{at:at.fly+2.09,x:26,y:250}]}),
          beach('ship',1130,240,.3,{path:[{at:at.fly,x:1130,y:240,scale:.3},{at:at.hit,x:1080,y:260,scale:.8}]}),...junk(at.fly+.4,at.hit,2)]},
      {id:'radio',name:'Seen from the window',...night,backdrop:Q.rollCupola(),placements:[put('c',470,696,1.03,{z:502}),put('d',760,696,1,{z:500}),put('u',930,694,.98,{z:499})],props:[headset,prop('two',Q.tinyMen(),600,330,30,{scale:.34,path:[{at:at.radio+.001,x:600,y:340,scale:.34},{at:at.radioEnd,x:628,y:300,scale:.72}]})]},
      {id:'closeC',name:'Reyes, close',...night,backdrop:W.module({alarm:true}),placements:[put('c',640,1130,2.4,{z:500})],props:[headset,prop('porthole',Q.porthole(),1094,300,5)]},
      {id:'hit',name:'Dead weight',...day,backdrop:Q.hull({angle:hitAngle,...seen}),
        placements:[comeIn(put('mx',24,620,.8,{z:510,rotation:30}),420,-110),comeIn(put('kx',190,560,.8,{z:500,rotation:44}),420,-110)],
        props:[prop('rolling',Q.rollSky(),640,700,2,{end:S}),prop('hullfront',Q.hullOnly(seen),640,700,3,{end:S}),hat('mx'),hat('kx'),prop('sucky',W.vacuum(),-28,-178,905,{ownerId:'mx',flip:true}),prop('jet',Q.jet(),-150,-240,870,{ownerId:'mx',end:S}),
          prop('bang',A.sparks(),758,300,950,{scale:2.2,start:S,end:S+.55}),...[[640,230,'a'],[700,430,'b'],[820,180,'c'],[610,360,'d']].map(([x,y,n],i)=>prop('star'+n,A.sparks(),758,300,949,{scale:.35,start:S,end:S+1,path:[{at:S+.02,x:758,y:300},{at:S+.95,x,y}]}))]},
      {id:'still',name:'Stopped',...day,backdrop:W.cupola(),placements:[put('c',500,696,1.03,{z:502}),put('d',740,696,1,{z:500})],props:[headset]},
      {id:'stuck',name:'Landed',...day,backdrop:Q.hull({angle:hitAngle,k:3.2,at:[1060,255],to:[640,330]}),
        placements:[put('mx',470,700,1,{z:500,rotation:-13,still:true}),put('kx',800,96,1,{z:501,rotation:172,still:true})],
        props:[hat('mx'),hat('kx'),prop('leverOff',Q.leverOff(),92,-196,905,{ownerId:'mx',rotation:18}),floating('sucky',W.vacuum(),1090,330,480,at.stuck,at.after,{amp:8,period:4},{rotation:30})]},
      {id:'after',name:'Main module, after',...day,backdrop:W.module(),placements:[put('u',200,694,.98,{z:499}),put('c',470,698,1.03,{z:503}),put('m',930,694,1,{z:501,rotation:-4}),put('k',765,692,1,{z:502,rotation:5})],
        props:[prop('leverOff',Q.leverOff(),92,-206,905,{ownerId:'c'}),prop('ties',Q.ties(118,6,40),789,496,890,{})]},
      {id:'tagwin',name:'The window, still',...dusk,backdrop:W.cupola(),placements:[put('k',470,694,1,{z:501,rotation:5}),put('m',810,694,1,{z:500,rotation:-5})],
        props:[...table,eat.k,eat.m,prop('half',Q.sandwich(),728,498,905,{start:at.tagwin+.7,end:at.tagwin+1.9,path:[{at:at.tagwin+.71,x:728,y:498},{at:at.tagwin+1.3,x:640,y:400},{at:at.tagwin+1.89,x:552,y:498}]}),prop('ties',Q.ties(290,0,110),494,496,870),prop('glow',Q.tint('#ff7a2e3c'),640,700,3000,{start:at.sunset})]},
      {id:'park',name:'A space outside',...day,backdrop:Q.hull({angle:-34}),placements:[],
        props:[prop('visitor',W.saucer(),300,170,60,{scale:.08,path:saucerPath}),prop('backlight',Q.reversing(),802,328,61,{start:at.park+3,end:at.park+4.75,path:[{at:at.park+3.1,x:802,y:328},{at:at.park+4.7,x:402,y:413}]}),
          ...[6.35,6.75].map((t,i)=>prop('flash'+i,Q.flash(),590,418,62,{scale:1.15,start:at.park+t,end:at.park+t+.2}))]},
      {id:'door',name:'Somebody outside',...dusk,backdrop:W.cupola(),placements:[put('k',400,694,1,{z:501,rotation:4}),put('m',880,694,1,{z:500,rotation:-4})],
        props:[prop('visitor',W.saucer(),640,330,40,{scale:.98}),prop('frame',Q.frameOnly(),640,700,60),prop('snackK',Q.sandwich(),82,-196,900,{ownerId:'k'}),prop('snackM',Q.sandwich(),-82,-196,900,{ownerId:'m'}),prop('ties',Q.ties(430,0,120),424,496,870),prop('glow',Q.tint('#8a5cff2c'),640,700,3000)]},
      {id:'black',name:'Cut to black',...day,backdrop:A.black(),placements:[],props:[]}
    ];
  },
  looks:{
    win:{k:{gaze:'none',emotion:'excited',handTarget:grip('pouch','right',[0,40])},m:{gaze:'c',emotion:'confident'},c:{gaze:'m',emotion:'angry'}},
    mod:{u:{gaze:'c'},d:{gaze:'c'},c:{gaze:'m',emotion:'angry'},m:{gaze:'c',emotion:'confident'},k:{gaze:'c',emotion:'warm'}},
    nearK:{k:{gaze:'camera',emotion:'shy'}},nearC:{c:{gaze:'camera',emotion:'angry'}},
    cutL:{d:{gaze:'camera',emotion:'deadpan'}},cutU:{u:{gaze:'camera',emotion:'deadpan'}},
    lock:{mx:{gaze:'c',emotion:'confident'},kx:{gaze:'c',emotion:'excited',handTarget:grip('sucky','right',[-10,40])},c:{gaze:'kx',emotion:'impatient'}},
    wow:{mx:{gaze:'none',emotion:'nervous'},kx:{gaze:'none',emotion:'nervous'}},
    ext:{mx:{gaze:'kx',emotion:'confident'},kx:{gaze:'mx',emotion:'excited'}},
    sail:{mx:{gaze:'brake',emotion:'nervous',handTarget:{prop:'brake',hand:'right',offset:[0,90]}},kx:{gaze:'brake',emotion:'excited'}},
    past:{mx:{gaze:'kx',emotion:'confident'},kx:{gaze:'brake',emotion:'warm'}},
    watch:{c:{gaze:'d',emotion:'angry'},d:{gaze:'c'},u:{gaze:'c'}},radio:{c:{gaze:'two',emotion:'nervous'},d:{gaze:'two'},u:{gaze:'c'}},
    gone:{mx:{gaze:'kx',emotion:'nervous'},kx:{gaze:'mx',emotion:'warm'}},gone2:{mx:{gaze:'kx',emotion:'nervous'},kx:{gaze:'mx',emotion:'excited'}},
    touch:{mx:{gaze:'kx',emotion:'neutral'},kx:{gaze:'mx',emotion:'warm'}},adrift:{mx:{gaze:'kx',emotion:'nervous'},kx:{gaze:'mx',emotion:'excited'}},
    closeK:{kx:{gaze:'camera',emotion:'shy'}},closeM:{mx:{gaze:'camera',emotion:'nervous'}},
    mem:{mo:{gaze:'camera',emotion:'triumphant',handTarget:grip('lunch','right',[34,20])},ko:{gaze:'sheet',emotion:'nervous',handTarget:grip('sheet','left',[-8,40])}},
    mem2:{mo:{gaze:'lunch',emotion:'triumphant',handTarget:grip('lunch','right',[0,-26])},ko:{gaze:'mo',emotion:'warm',handTarget:grip('sheet','left',[-6,30])}},
    dark:{c:{gaze:'none',emotion:'nervous'},d:{gaze:'c'},u:{gaze:'c'}},
    blast:{mx:{gaze:'kx',emotion:'nervous',handTarget:grip('sucky','left',[0,40])},kx:{gaze:'mx',emotion:'excited'}},
    fly:{mx:{gaze:'kx',emotion:'nervous',handTarget:grip('sucky','left',[0,40])},kx:{gaze:'mx',emotion:'excited'}},
    closeC:{c:{gaze:'camera',emotion:'warm'}},
    hit:{mx:{gaze:'none',emotion:'nervous',handTarget:grip('sucky','left',[0,40])},kx:{gaze:'none',emotion:'excited'}},
    still:{c:{gaze:'none',emotion:'nervous'},d:{gaze:'c',emotion:'deadpan'}},
    stuck:{mx:{gaze:'kx',emotion:'exhausted',handTarget:grip('leverOff','right',[0,40])},kx:{gaze:'mx',emotion:'excited'}},
    after:{u:{gaze:'c'},c:{gaze:'k',emotion:'exhausted',handTarget:grip('leverOff','right',[0,40])},m:{gaze:'c',emotion:'confident'},k:{gaze:'c',emotion:'excited'}},
    tagwin:{k:{gaze:'m',emotion:'warm',handTarget:grip('snackK','right',[0,40])},m:{gaze:'k',emotion:'warm',handTarget:grip('snackM','left',[0,40])}},
    door:{k:{gaze:'m',emotion:'nervous',handTarget:grip('snackK','right',[0,40])},m:{gaze:'k',emotion:'warm',handTarget:grip('snackM','left',[0,40])}}
  },
  stance:{sail:{mx:'point',kx:'breaststroke'},touch:{mx:'float',kx:'float'},blast:{mx:'carry',kx:'float-flail'},fly:{mx:'carry',kx:'breaststroke'},hit:{mx:'carry',kx:'float-flail'},stuck:{mx:'hands-up',kx:'hands-up'},mem:{mo:'carry'},mem2:{mo:'warm'},ext:{},lock:{c:'float'}},
  overlays:at=>[
    {type:'lower-third',start:at.open+.4,duration:3.2,title:'Halcyon, 400 km up',detail:'Now with a slow spin'},
    {type:'lower-third',start:at.barbara+.3,duration:2.7,title:'Barbara',detail:'Payload specialist. Tomato.'},
    {type:'lower-third',start:at.mute+.3,duration:2.8,title:'Out of radio range',detail:'They have not noticed yet'},
    {type:'lower-third',start:at.cutU+.4,duration:3.2,title:'Maintenance unit',detail:'No feelings about the vacuum cleaner'}
  ],
  sound:(at,{q,bed})=>{
    // Rooms
    bed('sub_hull_hum',0,at.title,.75);bed('sub_hull_hum',at.cutL,at.wow+.1,.75,'ambience',{fadeOut:.15});bed('station_offair_hum',at.wow,at.watch,.22);bed('sub_hull_hum',at.watch,at.gone,.7);
    bed('station_offair_hum',at.gone,at.air,.22);bed('sub_hull_hum',at.air,at.gone2,.7);bed('station_offair_hum',at.gone2,at.cutU,.22);bed('sub_hull_hum',at.cutU,at.heart,.75);bed('station_offair_hum',at.heart,at.dark,.16);
    bed('sub_hull_hum',at.dark,at.adrift,.7);bed('station_offair_hum',at.adrift,at.blast,.22);bed('sub_hull_hum',at.still,at.black,.6,'ambience',{fadeOut:.05});
    // Music
    bed('music_mystery_pizzicato',.3,at.tiny,.85,'music',{fadeOut:.1});bed('music_mystery_pizzicato',at.tinyEnd,at.title-1.9,.8,'music',{fadeOut:.1});
    q('music_jazz_sting',at.title,{kind:'music',gain:.65,duration:2.6});bed('music_mystery_pizzicato',at.cutL+.2,at.panel,.8,'music',{fadeOut:.3});
    bed('music_warm_pad',at.wow+.2,at.sail,.95,'music');bed('music_warm_pad',at.sail,at.far,.6,'music');bed('music_warm_pad',at.far,at.air+3,.8,'music');
    bed('music_warm_pad',at.touch,at.cutU,.7,'music');bed('music_mystery_pizzicato',at.cutU,at.heart-1.2,.6,'music');bed('music_warm_pad',at.heart,at.closeK,.95,'music',{fadeIn:1.2,fadeOut:.3});bed('music_warm_pad',at.form+3.4,at.mem+.4,.6,'music',{fadeIn:1.5});
    bed('music_warm_pad',at.mem2End-.3,at.dark,1,'music',{fadeIn:1});q('music_romantic_swell',at.mem,{kind:'music',gain:.75,duration:5});bed('music_warm_pad',at.mem+3.6,at.mem2End,1,'music',{fadeIn:.6});
    bed('music_suspense_pulse',at.dark,at.blast,.55,'music');bed('music_rock_1994_theme',at.blast+.4,at.closeC,.85,'music',{fadeOut:.2,fadeIn:.1});bed('music_suspense_pulse',at.closeC,at.closeCEnd,.4,'music');
    bed('music_warm_pad',at.closeC,at.fly2+7.8,.8,'music',{fadeOut:.2});bed('music_warm_pad',at.stuck,at.sunset,.85,'music');
    bed('music_mystery_pizzicato',at.park+.2,at.door-.1,.75,'music',{fadeOut:.2});bed('music_warm_pad',at.door+2,at.knock2,.45,'music',{fadeOut:.1});
    // Cold open
    for(const t of [at.open,at.dusk1,at.dawn2])q('commercial_sparkle',t+.1,{gain:.28,duration:1});q('hull_groan',at.round-.2,{gain:.22,duration:3.4});q('music_comedy_punctuation',at.tiny+.2,{kind:'music',gain:.5,duration:1.2});q('fabric_rustle',at.tiny,{gain:.35,duration:.9});
    q('impact_thud',at.care+.05,{gain:.22,duration:.7});q('fabric_rustle',at.care,{gain:.3,duration:.9});
    // Airlock and hull
    q('music_comedy_punctuation',at.barbara+.1,{kind:'music',gain:.5,duration:1.2});q('impact_metal_clang',at.lock,{gain:.16,duration:1.8});
    q('light_switch',at.panelEnd-.75,{gain:.7});q('dishwasher_steam',at.panelEnd-.6,{gain:.5,duration:1,fadeOut:.3});q('sub_drop',at.wow+.05,{gain:.14,duration:1.8});
    q('radio_squelch',at.ext,{gain:.25,duration:.9});q('clipboard_clack',at.clips+.6,{gain:.34,duration:.5});q('clipboard_clack',at.clips+1.5,{gain:.34,duration:.5,pan:.3});
    q('whoosh_slow',at.sail+.6,{gain:.45,duration:1.5});q('whoosh_slow',at.sail+1.9,{gain:.25,duration:1.5,pan:.5});q('radio_squelch',at.watch,{gain:.3,duration:.9});q('sonar_ping',at.far+.2,{gain:.3,duration:3});
    // Out of range
    q('radio_squelch',at.gone2,{gain:.25,duration:.9});q('radio_squelch',at.cutoffEnd-.4,{gain:.5,duration:.9});q('glass_clink',at.touch-.05,{gain:.45,duration:.8});
    q('paper_rustle',at.form,{gain:.5,duration:1.4});bed('amb_outdoor_park',at.mem,at.mem2End,.6,'ambience',{fadeIn:.5,fadeOut:.5});q('paper_rustle',at.mem2+.1,{gain:.3,duration:1.4});q('sonar_ping',at.far2+.2,{gain:.22,duration:3});
    // SUCKY
    q('fridge_groan',at.dark,{gain:.3,duration:3.2});q('klaxon_alarm',at.dark+.2,{gain:.08,duration:2.4});q('hull_groan',at.dark+8,{gain:.22,duration:3.4});
    q('riser_short',at.flip+.1,{gain:.35,duration:1.6});q('drawer_metal',at.flip+1.1,{gain:.55,duration:.8});q('water_blast',at.blast+.3,{gain:.14,duration:2.6});q('impact_boom',at.blast+.3,{gain:.2,duration:2.4});q('whoosh_fast',at.blast+1.1,{gain:.2,duration:.6,pan:.4});
    bed('sizzle_pan',at.blast+.4,at.radio,.35,'sfx',{fadeOut:.1});bed('sizzle_pan',at.fly2,at.closeC,.35,'sfx',{fadeOut:.1});bed('sizzle_pan',at.closeCEnd+3.4,at.hit+1.1,.4,'sfx',{fadeOut:.05});
    q('impact_metal_clang',at.fly+.1,{gain:.18,duration:1.8,pan:-.5});q('radio_squelch',at.radio,{gain:.3,duration:.9});
    bed('sub_hull_hum',at.radio,at.fly2,.6);bed('sub_hull_hum',at.closeC,at.closeC+5.2,.6);
    q('riser_short',at.hit-.4,{gain:.4,duration:1.6});q('impact_metal_clang',at.hit+1.15,{gain:.27,duration:1.8});q('impact_boom',at.hit+1.15,{gain:.2,duration:2.4});q('hull_groan',at.hit+1.5,{gain:.35,duration:3.4});
    q('impact_metal_clang',at.after+.1,{gain:.14,duration:1.8});q('music_comedy_punctuation',at.tagwin-.5,{kind:'music',gain:.4,duration:1.2});
    // Outside
    q('clipboard_clack',at.tagwin+.5,{gain:.35,duration:.5});q('fabric_rustle',at.tagwin+1.7,{gain:.3,duration:.9});q('commercial_sparkle',at.sunset+.1,{gain:.28,duration:1});
    q('reverse_swell',at.park+.1,{gain:.4,duration:1.5});q('whoosh_slow',at.park+1.2,{gain:.35,duration:1.5,pan:.4});for(let i=0;i<4;i++)q('oven_timer_beep',at.park+3.1+i*.45,{gain:.3,duration:.4});q('impact_thud',at.park+5.65,{gain:.25,duration:.7});
    for(const t of [6.35,6.75])q('commercial_pop',at.park+t,{gain:.35,duration:.35});
    q('door_knock',at.door+.15,{gain:.4,duration:1.19});q('door_knock',at.knock2+.5,{gain:.45,duration:1.19});q('music_suspense_stab',at.knock2+1.7,{kind:'music',gain:.35,duration:1.6,fadeOut:.3});
  }
});
export default make;
