import {defineFilm} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import {disclosure} from '../../editorial.mjs';
import {INK,PAPER,LIME,PINK,BLUE,display,mono,strap,counter,flight,mixBowl,bakeOven,teaTowel,timer} from './bake-off-99-art.mjs';

const MAT={id:'m',name:'MATTHEW',color:BLUE,cloth:'#468ba8',lane:'LANE A'};
const KYLE={id:'k',name:'KYLE',color:PINK,cloth:'#be597f',lane:'LANE B'};
const FINISH_A=128.42, FINISH_B=128.44;
const editorial={mode:'fiction'};
const theme={
  ...asset('music.jingle-energy-riff').tune,
  melody:[{voice:'saw',notes:'E4:2 E4:1 G4:1 A4:2 G4:2 E4:2 D4:2 E4:4',loop:true,gain:.29}]
};

function cable(k,feed='LIVE'){
  k.poly([[1030,45],[1234,45],[1222,95],[1018,95]],'#1b1335',{stroke:'#8373b1',width:2});
  k.text('OVERTIME 6',1130,77,{...display,fill:PAPER,size:24});
  k.rect(1030,99,188,25,feed==='LIVE'?PINK:LIME);
  k.text(feed,1124,118,{...mono,size:18,fill:INK,small:true});
}

function stripes(k){
  place(k,'set.hype-stripes',640,720,{base:'#130d29',tone:'#24183b',tone2:'#332254',acid:'#6f438e',speed:.55});
  k.vignette(.44);
}

function title(k){
  stripes(k);
  const u=k.p(4,4.7,'expoOut');
  k.layer({x:640,y:333,rot:-7,scale:.79+.21*u,alpha:u},()=>{
    k.poly([[-523,-159],[533,-159],[458,174],[-568,174]],'#67265b');
    k.poly([[-527,-174],[525,-174],[446,157],[-568,157]],INK,{stroke:BLUE,width:5});
    k.line([[-488,-129],[456,-129]],PINK,5);
    k.text('OVERTIME 6 SPORTS PRESENTS',0,-144,{...mono,size:23,fill:PAPER});
    k.text('EXTREME',-12,-16,{...display,size:116,fill:LIME,stroke:'#594987',width:12,max:900});
    k.text("BAKE-OFF ’99",-24,106,{...display,size:117,fill:PAPER,stroke:'#7d3468',width:11,max:900});
  });
  k.text('BRAMBLEWICK VILLAGE HALL  /  SPONGE FINAL',640,615,{...mono,size:24,fill:BLUE});
}

function kitchen(k){
  place(k,'set.seventies-kitchen',640,720);
  k.line([[0,111],[310,164],[641,176],[970,162],[1280,108]],'#8f5655',3);
  for(let i=0;i<16;i++){
    const x=12+i*80,y=112+61*Math.sin(x/1280*Math.PI);
    k.poly([[x,y],[x+56,y+4],[x+24,y+47]],['#be556b','#659b9d','#efc559'][i%3],{stroke:'#8d5b55',width:1});
  }
}

function baker(k,who,x,y,scale,motion='idle'){
  k.actor(who.id,x,y,scale,{motion,emotion:who===MAT?'confident':'warm'});
  place(k,'creature.apron',x,y,{scale});
}

function station(k,who,x,{motion='idle',finished=false}={}){
  baker(k,who,x,729,1.39,motion);
  counter(k,x,443,510,who.cloth);
  if(finished)flight(k,x+40,441,who.color,1,{scale:.86});
  else {
    place(k,'prop.cereal-bowl',x+90,444,{scale:.40,level:0});
    place(k,'prop.oven-mitt',x-137,439,{scale:.25,rot:-18,flip:who===KYLE});
  }
}

function wide(k,finished=false){
  k.cam({zoom:k.tween(9.5,14,1,1.04),y:350},()=>{
    kitchen(k);
    station(k,MAT,328,{motion:finished?'celebrate':'arms-folded',finished});
    station(k,KYLE,952,{motion:'wave',finished});
  });
  cable(k);
}

function booth(k,topic,who=null){
  const x1=409,x2=866;
  k.cam({zoom:who?1.25:1,x:who==='j'?455:who==='p'?825:640,y:who?328:360},()=>{
    place(k,'set.podcast-studio',640,720,{air:true});
    k.rr(466,66,348,104,13,'#211a35',{stroke:'#34274d',width:5});
    k.text('OVERTIME 6',640,130,{...display,fill:BLUE,size:37,max:311});
    k.rr(859,129,232,422,8,'#41334f',{stroke:'#30283d',width:4});
    for(let i=0;i<12;i++)k.line([[874,150+20*i],[1075,150+20*i]],'#5b486b',3);
    for(const [id,x] of [['j',x1],['p',x2]]){
      k.actor(id,x,822,1.59,{motion:'lean-mic',emotion:'deadpan'});
      place(k,'creature.headset',x,822,{scale:1.59});
    }
    counter(k,640,486,1170,'#41316d');
    place(k,'prop.studio-mic',x1+125,505,{scale:.9,rot:12});
    place(k,'prop.studio-mic',x2+112,505,{scale:.9,rot:12});
    place(k,'prop.teacup',625,511,{scale:.55});
  });
  strap(k,51,531,545,'COMMENTARY BOOTH',topic,BLUE);
  cable(k);
}

function rivals(k){
  const panels=[
    {pts:[[0,0],[702,0],[579,720],[0,720]],draw:()=>k.cam({x:645,zoom:1.13},()=>{kitchen(k);station(k,MAT,389,{motion:'arms-folded'});})},
    {pts:[[702,0],[1280,0],[1280,720],[579,720]],draw:()=>k.cam({x:635,zoom:1.13},()=>{kitchen(k);station(k,KYLE,894,{motion:'wave'});})}
  ];
  k.split(panels,{gap:9,color:LIME});
  strap(k,55,528,395,'LANE A  /  THE FOLD MAN',MAT.name,BLUE);
  strap(k,810,528,395,'LANE B  /  BOWL LOCAL',KYLE.name,PINK);
  cable(k);
}

function rules(k){
  stripes(k);
  k.text('TODAY’S TRICK',640,147,{...mono,fill:BLUE,size:26});
  k.text('TRIPLE-TIER',640,260,{...display,fill:LIME,size:92});
  k.text('KICKFLIP SPONGE',640,351,{...display,fill:PAPER,size:83,max:1090});
  for(const [i,[label,color]] of [['WHISK',BLUE],['FOLD',PINK],['FLIP',LIME]].entries()){
    const x=107+i*363,u=k.p(25+i*.25,25.55+i*.25,'expoOut');
    k.layer({x,y:413+(1-u)*45,alpha:u},()=>{
      k.poly([[16,0],[341,0],[315,97],[0,97]],color);
      k.text('0'+(i+1),38,35,{...mono,size:21,align:'left',fill:INK});
      k.text(label,164,74,{...display,size:45,fill:INK});
    });
  }
}

function mixing(k,who,start,{fold=false}={}){
  const u=k.p(start,start+5,'linear');
  k.bg(k.lin(0,0,1280,720,'#d39a7d','#8e4761'));
  k.layer({rot:-8,x:480,y:350},()=>{
    k.rect(-710,-490,1410,950,'#e8bb9c');
    for(let x=-700;x<700;x+=30)k.rect(x,-490,13,950,'#943e64',{alpha:.21});
    for(let y=-480;y<470;y+=30)k.rect(-710,y,1420,13,'#943e64',{alpha:.23});
  });
  place(k,'prop.dinner-plate',1071,460,{scale:.7,rot:14});
  place(k,'prop.teacup',226,190,{scale:1.05});
  const angle=fold?(-60+130*Math.sin(u*2*Math.PI)):u*(who===MAT?1100:1850);
  const travel=who===KYLE&&!fold?k.tween(start+.8,start+3.2,0,128,'inOut'):0;
  mixBowl(k,565+travel,327,1.11+.10*u,angle,who.cloth,fold);
  strap(k,52,534,477,who.name,fold?'FOLD CAM':'WHISK CAM',who.color);
  const number=fold?(who===MAT?'9.9':'9.8'):(who===MAT?'9.6':'9.8');
  const reading=fold?'FOLD SCORE':'WHISK SCORE';
  const result={x:1091,y:229,alpha:k.p(start+1.8,start+2.25)};
  k.layer(result,()=>{
    k.rr(-132,-74,264,152,8,INK,{stroke:who.color,width:4});
    k.text(number,0,21,{...display,size:73,fill:who.color});
    k.text(reading,0,57,{...mono,size:20,fill:PAPER});
  });
  cable(k);
}

function oven(k,phase,who){
  const focus=who===MAT?450:who===KYLE?830:640;
  k.cam({zoom:(who?1.37:1)+k.tween(phase,phase+5,0,.09),x:focus,y:who?332:360},()=>{
    place(k,'set.home-kitchen',640,780,{scale:1.16});
    k.rect(-120,-90,1520,910,'#452446',{alpha:.32});
    counter(k,640,492,1490,'#bb746e');
    for(const [i,x] of [390,890].entries()){
      bakeOven(k,x,526,i===0?MAT:KYLE,phase===0?1.26:k.tween(60,108,.6,1.25,'linear'));
      place(k,'prop.oven-mitt',x+174,503,{scale:.26,rot:-20,flip:i===1});
    }
  });
  if(who)strap(k,55,555,510,who.name,'OVEN CAM',who.color);
  cable(k,phase===0?'FINISH CAM':'LIVE');
}

function gallery(k){
  k.cam({zoom:k.tween(97,102,1,1.15),y:405},()=>{
    place(k,'set.village-hall-seating',640,720);
    const crowd=[['v',305,631,false],['l',925,651,false],['l',485,829,true],['v',783,829,true]];
    for(const [i,[id,x,y,seated]] of crowd.entries()){
      k.layer({clip:[x-115,200,230,seated?392:439]},()=>{
        k.actor(id,x,y,1.14,{motion:i===2?'wave':'idle',emotion:'warm',flip:i%2===0});
      });
      if(seated)k.rr(x-69,590,138,62,10,k.lin(0,590,0,652,'#834952','#512b37'),{stroke:'#38222d',width:3});
    }
  });
  strap(k,54,529,580,'ATTENDANCE: 4','CAPACITY CROWD',PINK);
  cable(k);
}

function flipFeed(k,who,u,replay=false){
  stripes(k);
  if(replay)k.grid({gap:56,color:'#9d7af637'});
  const runway=k.lin(0,425,0,720,'#472f64','#201533');
  k.poly([[310,427],[965,427],[1280,700],[0,700]],runway,{stroke:'#a989bd',width:3});
  k.line([[205,510],[1071,510]],who.color,3,{alpha:.7});
  const x=replay?535:588;
  if(replay){
    const from=[x-208,433],p1=[x-125,210],p2=[x,133],p3=[x+130,215],to=[x+205,433];
    k.line([from,p1,p2,p3,to],LIME,4,{alpha:.54,dash:[10,15]});
    k.line([[x-276,426],[x+270,426]],BLUE,3,{alpha:.5,dash:[5,12]});
  }
  k.ellipse(x,477,164,21,'#100c2880');
  flight(k,x,454,who.color,u,{scale:1.2});
  if(replay){
    const angle=k.clamp((u-.17)/.78)*360;
    k.text('TIER 3',994,272,{...mono,size:26,fill:PAPER});
    k.text(Math.round(angle/5)*5+'°',994,354,{...display,size:82,fill:LIME,quiet:true});
    k.text('ROTATION',994,397,{...mono,size:22,fill:BLUE});
  }
}

function flipLive(k,who,start){
  flipFeed(k,who,k.p(start+.65,start+2.45,'linear'));
  strap(k,53,532,550,who.name+'  /  '+who.lane,'TRIPLE-TIER KICKFLIP',who.color);
  cable(k);
}

function flipReplay(k){
  k.atTime(74.65+(k.t-78)*.25,()=>{
    flipFeed(k,KYLE,k.p(74.65,76.45,'linear'),true);
  });
  strap(k,52,529,587,'SLOW MOTION  /  ¼ SPEED','THE CRUMB CAM',LIME);
  cable(k,'REPLAY');
}

function board(k){
  stripes(k);
  k.text('JUDGES’ SCORECARD',640,144,{...display,size:59,fill:PAPER});
  for(const [x,label] of [[594,'WHISK'],[775,'FOLD'],[937,'FLIP'],[1108,'TOTAL']]){
    k.text(label,x,238,{...mono,size:25,fill:LIME});
  }
  for(const [i,[who,scores]] of [[MAT,['9.6','9.9','9.8','29.3']],[KYLE,['9.8','9.8','9.7','29.3']]].entries()){
    const y=264+i*118;
    k.poly([[66,y],[1214,y],[1192,y+96],[49,y+96]],'#382c57',{stroke:who.color,width:3});
    k.text(who.name,95,y+63,{...display,align:'left',size:42,fill:who.color});
    scores.forEach((score,j)=>k.text(score,[594,775,937,1108][j],y+63,{...mono,size:39,fill:j===3?LIME:PAPER}));
  }
  k.text('TIEBREAK  /  FIRST TIMER TO RING',640,555,{...mono,size:29,fill:PAPER});
}

function heat(k){
  oven(k,102);
  const rise=k.tween(102,107,70,98,'linear');
  k.rr(434,260,412,169,12,INK,{stroke:PINK,width:4});
  k.text('LIVE CAKE RISE',640,305,{...mono,size:24,fill:PAPER});
  k.rr(475,328,330,40,3,'#3e315e');
  k.rr(475,328,3.3*rise,40,3,LIME);
  k.text('VERY GRADUAL',640,401,{...mono,size:21,fill:BLUE});
}

function clock(t,end){
  const left=Math.max(0,Math.ceil((end-t)*100-1e-7));
  return '00:'+String(Math.floor(left/100)).padStart(2,'0')+'.'+String(left%100).padStart(2,'0');
}

function timerShot(k,mode){
  stripes(k);
  if(mode==='a'||mode==='b'){
    const who=mode==='a'?MAT:KYLE,end=mode==='a'?FINISH_A:FINISH_B;
    timer(k,654,359,k.tween(mode==='a'?118:123,mode==='a'?123:128,1.55,1.86),clock(k.t,end),who.lane,who.color,k.t>=end);
    strap(k,51,529,511,'OFFICIAL BAKE CLOCK',who.name,who.color);
  }else{
    const photo=mode==='photo',t=photo?FINISH_A+.005:k.t;
    k.text(photo?'PHOTO FINISH':'TIEBREAK CAM',640,169,{...display,size:62,fill:photo?LIME:PAPER});
    timer(k,357,373,1.13,clock(t,FINISH_A),MAT.lane,MAT.color,t>=FINISH_A);
    timer(k,923,373,1.13,clock(t,FINISH_B),KYLE.lane,KYLE.color,t>=FINISH_B);
    if(photo){
      k.rect(306,508,668,65,INK,{stroke:LIME,width:3});
      k.text('MATTHEW BY 0.02 SECONDS',640,551,{...display,size:32,fill:LIME});
    }
  }
  cable(k,mode==='photo'?'FREEZE FRAME':'LIVE');
}

function podium(k){
  wide(k,true);
  counter(k,640,486,142,'#e8a2ba');
  teaTowel(k,640,486);
  strap(k,54,530,666,'OFFICIAL RESULT','MATTHEW WINS THE TEA TOWEL',LIME);
}

function signoff(k){
  stripes(k);
  k.text('OVERTIME 6',640,228,{...display,size:108,fill:LIME,stroke:'#4d2e73',width:10});
  k.text('BRAMBLEWICK OUTSIDE BROADCAST',640,283,{...mono,size:25,fill:BLUE});
  k.line([[272,320],[1008,320]],PINK,4);
  k.text('UP NEXT: COMPETITIVE WASHING-UP',640,401,{...display,size:41,fill:PAPER});
  k.text('Replay available if somebody rewinds the tape.',640,461,{...mono,size:22,fill:PAPER});
  place(k,'prop.teacup',640,578,{scale:.9});
  if(k.t>=147)strap(k,865,552,364,'RESULT AMENDED','TOWEL SHARED',PINK);
}

const shots=[
  [0,k=>oven(k,0)], [4,title], [9.5,wide], [14.5,k=>booth(k,'DOT & LEN')],
  [20,rivals], [25,rules], [30,k=>mixing(k,MAT,30)], [35,k=>mixing(k,KYLE,35)],
  [40,k=>booth(k,'WHISK ANALYSIS','p')],
  [45,k=>mixing(k,MAT,45,{fold:true})], [50,k=>mixing(k,KYLE,50,{fold:true})],
  [55,k=>booth(k,'FOLD ANALYSIS','j')], [60,k=>oven(k,60,MAT)], [65,k=>oven(k,65,KYLE)],
  [70,k=>flipLive(k,MAT,70)], [74,k=>flipLive(k,KYLE,74)], [78,flipReplay],
  [86,board], [92,k=>booth(k,'TIEBREAK RULES')], [97,gallery], [102,heat],
  [108,k=>booth(k,'THE FINAL SECONDS','p')], [113,k=>timerShot(k,'both')],
  [118,k=>timerShot(k,'a')], [123,k=>timerShot(k,'b')], [128,k=>timerShot(k,'both')],
  [132,k=>timerShot(k,'photo')], [138,podium], [144,signoff]
];

export default defineFilm({
  id:'bake-off-99',title:"EXTREME BAKE-OFF '99",seconds:150,editorial,
  tagline:'Two bakers. Three tiers. One very decisive beep.',
  cast:{
    m:asset('character.matthew-hoodie'),k:asset('character.kyle-hoodie'),
    j:{...asset('character.mrs-petrakis'),name:'Dot'},p:{...asset('character.mr-boone'),name:'Len'},
    v:asset('character.gord'),l:asset('character.linda')
  },
  lines:[
    {from:.45,to:3.65,who:'j',text:'Nobody move. One of those sponges is nearly done.'},
    {from:10.3,to:13.6,who:'j',text:'Welcome to Bramblewick. Please mind the church chairs.'},
    {from:14.8,to:17.2,who:'j',text:'I’m Dot. I signed the hall out.'},
    {from:17.28,to:19.8,who:'p',text:'Len. I’ll need it back at six.'},
    {from:20.4,to:22.7,who:'m',text:'I’ve been training since breakfast.'},
    {from:22.85,to:24.8,who:'k',text:'This is my breakfast.'},
    {from:26.35,to:29.7,who:'j',text:'Three tiers, one full turn. No grit in the icing.'},
    {from:31,to:34,who:'p',text:'Nine point six. Very clean through the elbow.'},
    {from:36,to:39,who:'j',text:'Nine point eight. Kyle’s bowl has moved a yard.'},
    {from:40.5,to:44.4,who:'p',text:'The bowl is allowed to travel. The table is not.'},
    {from:46,to:49,who:'j',text:'Nine point nine. Barely woke the batter.'},
    {from:51,to:54,who:'p',text:'Nine point eight. A little too much tenderness.'},
    {from:55.5,to:59.3,who:'j',text:'We have a tenderness allowance. He’s used all of it.'},
    {from:61,to:64.3,who:'m',text:'I preheated it while Kyle was signing his apron.'},
    {from:66,to:69.2,who:'k',text:'I was putting my emergency number on it.'},
    {from:71.65,to:74,who:'p',text:'Clean landing. Nine point eight.'},
    {from:75.9,to:78,who:'j',text:'Nine point seven for Kyle.'},
    {from:80,to:83.2,who:'p',text:'Watch the top tier. That’s a very brave cherry.'},
    {from:83.35,to:85.8,who:'j',text:'The cherry goes on after, Len.'},
    {from:87.4,to:91.3,who:'j',text:'Twenty-nine point three each. It goes to the timers.'},
    {from:92.6,to:96.5,who:'p',text:'The first ring wins. They were set by the same aunt.'},
    {from:98.2,to:101.5,who:'j',text:'The crowd is on its feet, except where seated.'},
    {from:103.3,to:106.9,who:'p',text:'A tremendous rise. Hard to see with the naked eye.'},
    {from:108.5,to:111.9,who:'p',text:'If you’re recording this at home, now’s the time.'},
    {from:114.2,to:117.7,who:'j',text:'We ask the crowd to keep any loose crockery still.'},
    {from:119,to:121.6,who:'m',text:'I can hear mine thinking.'},
    {from:124.4,to:126.8,who:'k',text:'Mine sounds just like that.'},
    {from:133.25,to:137,who:'j',text:'Matthew by two hundredths. Too close for the aunt.'},
    {from:138.6,to:141,who:'m',text:'Do you want half the prize?'},
    {from:141.1,to:143.8,who:'k',text:'Only if I get the dry end.'}
  ],
  draw(k){
    k.captionStyle={y:677,size:31,bg:'#100c28f5',fill:PAPER,accent:LIME};
    let shot=shots[0][1];
    for(const [at,next] of shots){if(k.t<at)break;shot=next}
    shot(k);
    if(k.on(0,1.2)||k.on(77.78,78.5)||k.on(131.78,132.45)||k.on(148.8,150))k.vhs();
    else k.scanlines(.14);
    if(k.on(3.75,4.25)||k.on(77.78,78.24)||k.on(131.78,132.24)){
      const at=k.t<5?4:k.t<80?78:132;
      k.wipe(at,{type:'bars',dur:.44,colors:[INK,'#52307b']});
    }
    k.rr(24,42,304,38,4,INK,{stroke:'#8278aa',width:2});
    k.text(disclosure({editorial}),36,69,{...mono,size:24,fill:PAPER,align:'left'});
  },
  sound(s){
    const m=(id,from,to,gain)=>s.music(asset('music.'+id).tune,{from,to,gain});
    s.bed('amb_office',0,150,.18);
    s.bed('amb_arena_crowd',9.5,138,.14);
    s.music(theme,{from:4,to:14.5,gain:.65});
    m('jingle-acid-hype',14.5,30,.30);
    m('night-pulse',30,45,.33);
    m('gameshow-thinking',45,60,.39);
    m('horror-pulse',60,70,.37);
    s.music(theme,{from:70,to:78,gain:.57,fadeOut:.08});
    m('dreamy-float',78,86,.41);
    m('jingle-acid-hype',86,97,.32);
    m('horror-pulse',97,123,.38);
    m('gameshow-winner',132,138,.48);
    s.music(theme,{from:138,to:144,gain:.49});
    m('curtain-button',147,150,.52);
    const cues=[
      ['station_channel_switch',.08,.5],['commercial_whoosh_in',3.76,.39],
      ['crowd_applause_small',10,.46],['commercial_bumper',19.9,.31],
      ['impact_thud',25.12,.45],['gameshow_correct',32,.25],['gameshow_correct',37,.26],
      ['commercial_whoosh_in',44.85,.26],['cup_set_down',47,.46],['cup_set_down',52,.38],
      ['door_close',61.2,.5],['door_close',66.2,.47],['crowd_gasp',70.55,.55],
      ['whoosh_fast',70.99,.48],['impact_thud',72.33,.68],['crowd_oooh',74.48,.59],
      ['whoosh_fast',74.99,.46],['impact_thud',76.33,.63],['station_channel_switch',77.86,.53],
      ['whoosh_slow',79.02,.41],['impact_thud',84.84,.48],['commercial_bumper',86,.35],
      ['crowd_applause_small',97.25,.36],['commercial_sparkle',104.9,.28],
      ['commercial_whoosh_out',112.8,.3],['camera_click',128.47,.64],['camera_click',132.22,.39],
      ['crowd_applause_small',138,.68],['station_comedy_bumper',144,.38],['cup_set_down',147,.37]
    ];
    for(const [id,at,gain] of cues)s.q(id,at,{gain});
    for(const [from,to,rate,pan] of [[30.4,32.9,1.35,-.45],[35.4,37.9,1.78,.45],[45.35,47,.8,-.40],[50.35,52,.88,.40]]){
      for(let at=from;at<to;at+=.32)s.q('paper_rustle',at,{gain:.18,rate,pan,to:at+.26,fadeOut:.10});
    }
    for(let t=123;t<128;t+=.5)s.q('light_switch',t,{gain:.4,rate:.85});
    s.q('phone_ring_classic',FINISH_A,{rate:1.1,gain:.67,pan:-.72,to:129.5,fadeOut:.12});
    s.q('phone_ring_classic',FINISH_B,{rate:1.36,gain:.58,pan:.72,to:129.5,fadeOut:.12});
    s.q('station_signoff',144,{gain:.35,to:147,fadeOut:.35});
  }
});
