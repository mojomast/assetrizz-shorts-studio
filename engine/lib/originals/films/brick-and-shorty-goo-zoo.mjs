import {defineFilm,mix,TAU} from '../cine.mjs';
import * as B from './brick-and-shorty-art.mjs';

const lines=[
  [0.2,3.3,'brick','Today’s lesson: keep liquids out of electronics.'],
  [6.05,9.05,'dana','Dad, why does it smell like a fruit battery?'],
  [9.25,11.45,'shorty','Can I lick the voltmeter?'],
  [18.45,21.25,'brick','That is not the school parking lot.'],
  [21.65,24.75,'troll','Zeeb! An orange one with its own propeller.'],
  [25,28.35,'cyclops','The guide says they’ll follow anything marked FREE.'],
  [29.15,32,'shorty','Grandpa! This arrow says FREE ARROW!'],
  [33.15,36.35,'troll','Step right up. Your first pellet is complimentary.'],
  [39.15,42.05,'shorty','Do prisoners get a second pellet?'],
  [44.1,47.5,'brick','Stand back. I’m firing a shortcut home.'],
  [48.15,51.45,'cyclops','That’s the staff entrance to Candy. You coming?'],
  [54.55,57.55,'shorty','Even the trees have a stick you can hold!'],
  [58.15,61.3,'troll','Excuse us. Rare exhibit coming through.'],
  [62.15,65.4,'cyclops','Please don’t tap the glass. He taps back.'],
  [66.25,69.15,'shorty','What happens if I press my nose here?'],
  [70.15,73.5,'brick','Watch my gas. Now THAT’S a controlled experiment.'],
  [74.25,77.45,'cyclops','Transfer him to the bridge. He’s fogging up.'],
  [78.2,81.3,'shorty','Hey! It sucks the fog up through this hole.'],
  [82.15,85.3,'brick','Follow the bubble. They’ve got my saucer!'],
  [86.15,88.9,'troll','Sir, it’s ours until you pay for parking.'],
  [90.55,93.65,'cyclops','Pilot’s logged as one senior. Tow fee waived.'],
  [94.2,97.5,'troll','We’ll still need the boy for the petting hour.'],
  [98.15,101.2,'shorty','Grandpa, my hole goes into that air thing.'],
  [102.25,105.5,'brick','An air-quality sensor. It pops all cages on red.'],
  [106.15,109.2,'shorty','Can you give it the whole science lesson?'],
  [110.1,114.3,'brick','Class, today we’re going to discuss the expansion of gas.'],
  [117.15,120.25,'troll','Zeeb, that man’s atmosphere is unlicensed.'],
  [120.5,123.2,'cyclops','Log the boy as returned to the wild.'],
  [124.2,127.4,'shorty','Can we come back as regular customers?'],
  [132.15,135.25,'dana','Why was Shorty on a zoo’s adoption page?'],
  [136.15,139.25,'gil','I sponsored him. Do we get a tote bag?'],
  [140.2,143.25,'mags','I got one. You have to feed it, too.'],
].map(([from,to,who,text])=>({from,to,who,text}));

const ink='#141126', cream='#fbf5d7', lime='#dfff83', lilac='#eeceff';
const talk=(k,who)=>B.talking(k,lines,who);
const brick=(k,x,y,scale,o={})=>{
  B.brick(k,x,y,{scale,talk:talk(k,'brick'),...o});
  B.gas(k,lines,x+(o.flip?49:-49)*scale,y-106*scale,{scale:scale*.72,dir:o.flip?1:-1});
};
const shorty=(k,x,y,scale,o={})=>B.shorty(k,x,y,{scale,talk:talk(k,'shorty'),...o});
const rig=(k,who,x,y,scale,motion='idle',flip=false)=>{
  const actor=B.familyCast[who]?B.family:B.alien;
  actor(k,who,x,y,scale,{motion,flip,gaze:flip?'left':'right'});
};
const panel=(k,x,y,w,h,fill='#19122e')=>k.rr(x-w/2,y-h/2,w,h,12,fill,{stroke:'#c492eb',width:3});
function placard(k,x,y,w,label,note){
  panel(k,x,y,w,note?80:56);
  k.text(label,x,y+(note?-4:9),{size:29,fill:lime,max:w-22});
  if(note)k.text(note,x,y+26,{size:21,fill:cream,max:w-22});
}
function location(k,label,x=212){
  panel(k,x,77,324,40,'#211336');
  k.text(label,x,85,{size:22,fill:lilac,tracking:2,max:298});
}
function drop(k,x,y,s,color){
  k.layer({x,y,scale:s},()=>{
    k.poly([[0,-18],[-10,0],[-8,7],[0,11],[8,7],[10,0]],color,{stroke:ink,width:2});
    k.circle(-3,2,2,'#fff9');
  });
}
function bubble(k,x,y,s,{open=0,vent=false,nose=false}={}){
  k.layer({x,y,scale:s},()=>{
    if(open>0){
      for(let i=0;i<16;i++){
        const a=i/16*TAU, d=125+open*(60+120*k.rnd(i,44));
        k.circle(Math.cos(a)*d,-121+Math.sin(a)*d,8*(1-open),'#b4efff',{alpha:1-open});
      }
      return;
    }
    const rx=127+2*Math.sin(k.t*5), ry=140+2*Math.sin(k.t*5);
    k.ellipse(0,-121,rx,ry,k.rad(0,-121,145,'#caedff0b','#74dfff6b'));
    shorty(k,nose?87:0,-12,.73,{pose:nose?'stand':'shrug',face:nose?'smug':undefined});
    if(nose)k.ellipse(118,-145,18,14,'#ffe0b95c',{stroke:'#fff7',width:2});
    k.ellipse(0,-121,rx,ry,null,{stroke:'#b7f1ff',width:5});
    k.arc(0,-121,116,3.5,4.15,{stroke:'#fff9',width:9});
    k.arc(0,-121,119,.36,.86,{stroke:'#79d8ff9c',width:5});
    k.rr(-26,-273,52,20,8,'#583172',{stroke:lilac,width:3});
    if(vent)for(let i=0;i<7;i++){
      const u=(k.t*.72+i/7)%1;
      k.circle(Math.sin(u*8+i)*45*(1-u),-60-u*207,4+(1-u)*8,'#ccef9c',{alpha:.52});
    }
  });
}
function label(k,x,y,caption='EXHIBIT 04',note='ORANGE EARTHLING'){
  placard(k,x,y,278,caption,note);
}
function route(k,world){
  return q=>B.world(q,world);
}
function garage(k,t){
  B.garage(k);
  if(t<3.4){
    k.cam({x:685,y:359,zoom:1.09+t*.023},()=>{
      brick(k,560,635,1.16,{hold:'flask',face:'smug'});
      B.portalGun(k,772,373,{scale:1.35,charge:.1});
    });
  }else if(t<6){
    panel(k,640,340,700,400,'#312443');
    k.text('PORTAL GUN  /  DRY BENCH',640,212,{size:29,fill:lilac});
    k.layer({x:626,y:286,rot:68},()=>B.flask(k,0,0,{scale:2.15}));
    B.portalGun(k,718,471,{scale:2.15,charge:k.p(3.6,5.8)});
    for(const at of [3.6,4.28,4.96]){
      if(k.on(at,at+.55))drop(k,735,mix(291,403,k.p(at,at+.55,'in')),1.08,'#ffae53');
    }
    if(t>=4.15)k.ellipse(737,410,35+k.p(4.15,5.9)*39,6,'#ffad6b');
    if(t>=4.9)k.circle(737,406,90,k.rad(737,406,90,'#ec66ffaa','#ec66ff00'));
  }else if(t<11.55){
    brick(k,452,637,1,{hold:'gun',face:'dazed'});
    shorty(k,730,640,1.13,{pose:t<9.25?'stand':'point'});
    rig(k,'dana',1112,631,1.12,t<9.15?'arms-folded':'concerned',true);
  }else{
    const out=k.p(12.4,13.8,'in');
    B.portalShot(k,11.7,14,{x:520,y:407,tx:920,ty:392,r:215,inside:route(k,'goo')});
    brick(k,mix(350,917,out),640-out*220,1-.77*out,{pose:out?'panic':'shoot',rot:out*160});
    shorty(k,mix(670,915,out),640-out*224,1-.81*out,{pose:'panic',rot:-155*out});
  }
}
function goo(k,t){
  B.world(k,'goo');
  if(t<21.55){
    const u=k.p(18,18.62,'out');
    B.portal(k,158,368,{r:150,open:1-k.p(18.55,20)});
    brick(k,390,640-(1-u)*148,.98,{pose:t<19.15?'slump':'shrug'});
    shorty(k,663,641-(1-u)*173,1,{pose:t<19.15?'panic':'stand'});
    location(k,'THE GOO DIMENSION');
  }else if(t<28.85){
    const zeeb=t>=24.9;
    k.cam({x:zeeb?843:622,y:380,zoom:1.14},()=>{
      shorty(k,409,640,.88,{pose:'stand'});
      rig(k,'troll',634,643,1.18,zeeb?'idle':'point',true);
      rig(k,'cyclops',883,635,1.17,zeeb?'present':'think',true);
    });
  }else if(t<33){
    const x=mix(365,722,k.p(29,32.9,'inOut'));
    shorty(k,x,632,1.22,{pose:'run'});
    k.line([[925,626],[925,424]],ink,15);
    k.poly([[823,353],[1016,353],[1092,401],[1016,449],[823,449]],lime,{stroke:ink,width:6});
    k.text('FREE ARROW',941,412,{size:29,fill:ink});
  }else if(t<38.9){
    rig(k,'troll',344,635,1.14,'present');
    rig(k,'cyclops',1030,635,1.04,'think',true);
    if(t<36.6){
      shorty(k,mix(510,656,k.p(34,36.4)),631,1,{pose:t<35.7?'walk':'point'});
      k.ellipse(789,543,63,19,'#30194a',{stroke:lilac,width:4});
      k.circle(789,526,8,'#ffb667');
    }else{
      const u=k.p(36.6,37.25,'back');
      bubble(k,690,630,Math.max(.18,u));
      label(k,690,174);
    }
  }else if(t<43.85){
    k.cam({x:640,y:390,zoom:1.17+k.p(39,43.5)*.16},()=>bubble(k,640,619,1.28));
    label(k,1008,187);
  }else{
    const u=k.p(51.55,54,'in');
    B.portalShot(k,47.6,54,{x:443,y:412,tx:1003,ty:344,r:178,inside:route(k,'candy')});
    brick(k,mix(267,990,u),638-265*u,1-u*.8,{pose:t<48?'shoot':u?'run':'shrug'});
    bubble(k,mix(610,1007,u),636-u*219,1-u*.87);
    rig(k,'cyclops',mix(780,1000,u),641-u*249,1.03-u*.83,t<51.55?'point':'walk');
  }
}
function candy(k,t){
  const move=t<62||t>82;
  B.world(k,'candy',{scroll:move?(t-54)*115:920});
  if(t<62){
    const travel=k.p(54,61.7,'linear');
    location(k,'THE CANDY DIMENSION');
    rig(k,'troll',mix(323,473,travel),631,1.17,'walk');
    bubble(k,mix(665,818,travel),600+Math.sin(t*4)*8,1.07);
    rig(k,'cyclops',1071,635,1.05,'walk',true);
  }else if(t<70){
    k.cam({x:686,y:371,zoom:1.12+k.p(66,69.7)*.16},()=>{
      bubble(k,673,638,1.39,{nose:t>66.2});
      rig(k,'cyclops',973,642,1.14,'point',true);
    });
    if(t<65.6)placard(k,215,172,308,'PLEASE DO NOT TAP');
    for(const at of [63.2,63.53,66.9,67.23])if(k.on(at,at+.3)){
      const u=k.p(at,at+.3,'linear');
      k.circle(t<66?857:842,425,10+u*45,null,{stroke:'#ffffeb',width:4,alpha:1-u});
    }
  }else if(t<77.85){
    brick(k,431,647,1.08,{pose:'point',flip:true});
    bubble(k,753,631,1.11,{vent:t>71.25});
    rig(k,'cyclops',1024,635,1.03,'concerned',true);
    if(t>71.25)k.ellipse(753,487,117,103,'#d3ebc32e');
  }else if(t<82){
    const zoom=1.35+k.p(78,81.4)*.19;
    k.cam({x:659,y:363,zoom},()=>bubble(k,659,681,1.65,{vent:true}));
    placard(k,1015,243,338,'EXHIBIT AIR INTAKE');
    k.line([[846,244],[792,244],[682,360+(681-263*1.65-363)*zoom]],ink,5);
  }else{
    const u=k.p(87,90,'in'), x=mix(631,1035,u);
    B.portal(k,1042,331,{r:182,open:k.p(85.2,86.15,'back'),inside:route(k,'bridge')});
    B.saucer(k,1071,247,{scale:.39,crew:false,smoke:.2,beam:.65});
    rig(k,'troll',mix(805,1030,u),640-u*252,1.12-u*.91,'walk');
    bubble(k,x,627-u*245,1-u*.84,{vent:true});
    brick(k,mix(294,1037,u),640-u*268,1-u*.84,{pose:'run'});
  }
}
function sensor(k,x,y,w,h,t){
  const red=t>=113.3, level=t<110.25?(t>=103.1?.31:.16):mix(.28,1,k.p(110.25,113.3,'in'));
  panel(k,x,y,w,h,red?'#4e1833':'#152b37');
  k.text('EXHIBIT AIR',x,y-h*.26,{size:Math.min(32,w*.1),fill:cream});
  for(let i=0;i<10;i++)k.rr(x-w*.42+i*w*.086,y-h*.1,w*.067,h*.27,3,i/10<level?(red?'#ff635e':lime):'#ffffff26');
  k.text(red?'EVACUATE':t>=110.25?'SAMPLING':'GREEN',x,y+h*.36,{size:Math.min(30,w*.093),fill:red?'#ffacab':lime});
}
function bridge(k,t){
  B.world(k,'bridge');
  if(t<98){
    location(k,'SAUCER BRIDGE');
    rig(k,'cyclops',309,634,1.13,t<94?'typing':'think');
    rig(k,'troll',1030,633,1.17,'present',true);
    bubble(k,720,626,1.19,{vent:true});
    brick(k,482,644,.95,{pose:'shrug'});
  }else if(t<102){
    bubble(k,400,628,1.42,{vent:true});
    k.line([[400,251],[400,192],[884,192],[884,290]],'#624480',29);
    k.line([[400,251],[400,192],[884,192],[884,290]],'#bde8df',15);
    k.circle(mix(415,879,(t*.85)%1),192,8,lime);
    sensor(k,884,362,345,167,t);
  }else if(t<106){
    sensor(k,353,294,379,204,t);
    placard(k,353,451,395,'RED = RELEASE ANIMALS');
    brick(k,846,704,1.64,{pose:'point',flip:true,face:'smug'});
  }else if(t<115.15){
    const u=k.p(110.25,114.95,'linear');
    bubble(k,224,649,1.08,{vent:true});
    sensor(k,1006,239,332,158,t);
    k.line([[224,354],[224,138],[926,138],[926,159]],'#61427b',27);
    k.line([[224,354],[224,138],[926,138],[926,159]],'#adc8de',11);
    if(u>0)for(let i=0;i<11;i++){
      const p=u*1.68-i*.075;
      if(p>0&&p<1)k.circle(p<.22?224:mix(224,926,(p-.22)/.78),p<.22?mix(350,138,p/.22):138,5+k.rnd(i,8)*4,lime);
    }
    brick(k,590,645,1.19,{pose:t<110.1?'stand':'shrug'});
    for(let i=0;i<8;i++){
      const p=u*2.15-i*.071;
      if(p>0&&p<1)k.circle(mix(514,225,p),mix(516,352,p)+Math.sin(p*TAU+i)*10,4+5*Math.sin(p*Math.PI),lime,{alpha:.77});
    }
  }else{
    const u=k.p(115.15,116.05,'linear');
    if(u<1)bubble(k,466,630,1.2,{open:Math.max(.01,u)});
    shorty(k,mix(466,602,k.p(116,117.1)),630-(1-u)*60,1.09,{pose:u<1?'panic':'cheer'});
    brick(k,262,638,1.02,{pose:'point',face:'smug'});
    const exit=k.p(121.25,123.4,'in');
    if(t>=120.65)B.portal(k,1105,367,{r:129,open:k.p(120.65,121.32,'back'),inside:route(k,'goo')});
    rig(k,'troll',mix(817,1105,exit),640-exit*239,1.07-exit*.87,'walk');
    rig(k,'cyclops',mix(980,1118,exit),638-exit*256,1.03-exit*.84,'walk');
  }
}
function flight(k,t){
  B.world(k,'orbit');
  const u=k.p(123.4,130,'inOut');
  B.ufo(k,1115-(t-123.4)*141,244,{scale:.43});
  B.portal(k,1082,380,{r:155,open:k.p(127.8,128.45,'back'),inside:q=>B.house(q)});
  const x=mix(325,1117,u), y=mix(478,381,u);
  B.saucer(k,x,y,{scale:1.04-.75*u,rot:Math.sin(u*TAU)*11,talk:talk(k,'shorty')?'shorty':undefined});
}
function home(k,t){
  B.house(k);
  if(t<132){
    const u=k.p(130,131.9,'out');
    B.saucer(k,mix(692,350,u),mix(302,490,u),{scale:mix(.77,.59,u),smoke:.78,hover:1-u});
    return;
  }
  const x=t<139.9?705:936;
  k.cam({x,y:380,zoom:t<139.9?1.03:1.22+k.p(141,144)*.1},()=>{
    if(t<139.9){
      brick(k,305,634,.96,{pose:t>137.15?'drink':'slump',hold:'flask'});
      shorty(k,471,637,1,{pose:'shrug'});
    }
    rig(k,'dana',655,635,1.11,t<135.3?'arms-folded':'skeptical',true);
    rig(k,'gil',839,637,1.08,t>136?'present':'think',true);
    rig(k,'mags',1057,635,1.1,t>140?'hold-low':'idle',true);
    if(t>=139.9){
      const lift=Math.sin(t*4)*3-k.inOut(143.72,144.6,.12,.45)*14;
      k.arc(1036,445+lift,30,Math.PI,TAU,{stroke:'#8f493c',width:9});
      k.rr(974,442+lift,125,107,12,'#debf81',{stroke:ink,width:5});
      k.ellipse(1036,480+lift,26,21,lime,{stroke:ink,width:3});
      k.circle(1039,478+lift,10,ink);
      k.poly([[1004,506+lift],[1068,506+lift],[1056,526+lift],[1016,526+lift]],'#632844',{stroke:ink,width:3});
      const u=k.p(143.25,143.72,'in');
      if(u<1)k.circle(mix(1110,1036,u),mix(441,514,u)-Math.sin(u*Math.PI)*38,8,'#ffac51',{stroke:ink,width:2});
      B.fart(k,144.25,1062,513+lift,{scale:.43,dir:1});
    }
  });
}

const cuts=[
  [14,k=>B.titleCard(k,14,18,{number:4,title:'The Goo Zoo'})],
  [18,goo],[54,candy],[90,bridge],[123.4,flight],[130,home],
  [145,k=>B.endCard(k,145,{next:'The tote bag is not housebroken.'})]
];

export default defineFilm({
  id:'brick-and-shorty-goo-zoo',
  title:'Episode 4 — The Goo Zoo',
  tagline:'Please don’t feed the grandson.',
  seconds:150,
  editorial:{mode:'fiction'},
  cast:{brick:{name:'Brick'},shorty:{name:'Shorty'},...B.familyCast,...B.alienCast('troll','cyclops')},
  lines,
  draw(k){
    k.captionStyle={accent:lime,bg:'#161027eb'};
    const scene=cuts.findLast(([from])=>k.t>=from)?.[1]??garage;
    scene(k,k.t);
    if(k.t<14||(k.t>=18&&k.t<145))B.disclaimer(k);
    for(const at of [18,54,90,130])B.portalWipe(k,at,{dur:.92});
  },
  sound(s){
    s.bed('amb_studio_room',0,150,.09,{fadeIn:.08,fadeOut:.22});
    const score=[
      ['garage',0,14],['wonder',18,38],['sneak',38,48],['wonder',48,62],
      ['garage',62,82],['chase',82,90],['sneak',90,110],['danger',110,114.85],
      ['triumph',115.15,130],['garage',130,144.7]
    ];
    for(const [mood,from,to] of score)B.music(s,mood,from,to,{gain:.29});
    B.theme(s,14,18,{gain:.47});
    B.theme(s,145,149.1,{gain:.37});
    s.music({bpm:100,chords:'Em',parts:[{voice:'strings',pattern:'x.......'}],
      melody:[{voice:'whistle',notes:'B5:2 G5:2 E5:8'}]},{from:148.4,to:150,gain:.23});
    B.gasSounds(s,lines,{gain:.43});
    for(const at of [11.7,18,47.6,54,85.2,90,120.65,128,130])B.portalSound(s,at,{gain:.34});
    B.saucerSound(s,85.4,90,{gain:.1});
    B.saucerSound(s,123.4,131.9);
    B.gulp(s,137.2);
    B.burp(s,144.25,{gain:.32});
    for(const at of [4.15,4.83,5.51])s.q('water_slosh',at,{gain:.35,rate:2,to:at+.19});
    s.q('sparkler_fizzle',5.1,{gain:.31,to:6.25});
    s.q('water_splash',18.58,{gain:.34});
    for(const at of [36.6,115.15,143.72])s.q('commercial_pop',at,{gain:.47,rate:at>140?.77:1});
    for(const at of [63.2,63.53,66.9,67.23])s.q('carton_thump',at,{gain:.35,rate:1.35,to:at+.22});
    for(const at of [103.1,110.3,111.8,112.78,113.3,114.1])s.q('sonar_ping',at,{gain:.21,rate:at>=113.3?.82:1.8,to:at+.43});
    s.q('whoosh_fast',115.15,{gain:.35});
    s.q('carton_thump',131.56,{gain:.31});
  }
});
