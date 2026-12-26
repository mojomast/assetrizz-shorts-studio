import {defineFilm, mix} from '../cine.mjs';
import {asset, place} from '../../assets/index.mjs';

const ink = '#102e34';
const paper = '#fff1ce';
const coral = '#be4737';
const teal = '#176d69';
const hits = [4.45, 5.7, 6.95];
const shot = (k, id, options) => asset('shot.' + id).run(k, options);
const letter = (k, text, x, y, size = 34, fill = ink) =>
  k.text(text, x, y, {size, fill, font:'Liberation Sans', weight:800, max:980});

function cove(k) {
  place(k, 'set.watercolour-meadow');
  k.rect(-160, 475, 1600, 445, '#81aa64');
  k.ellipse(645, 660, 780, 167, paper);
  k.ellipse(645, 675, 775, 167, '#737979');
  k.ellipse(645, 718, 440, 128, '#759856');
  for (const [x, y, scale] of [[116,515,.8],[315,486,.7],[948,482,.7],[1169,522,.84]]) {
    place(k, 'prop.suburban-house', x, y, {scale});
    place(k, 'prop.picket-fence', x + 45, y + 12, {scale:scale*.52});
  }
}

function kelp(k, x, y, scale = 1, seed = 0) {
  k.layer({x,y,scale}, () => {
    for (let i = 0; i < 7; i++) {
      const h = 38 + k.rnd(i, seed)*95;
      const d = (i-3)*19 + k.wave(.32, i*.17)*11;
      k.poly([[(i-3)*8,0],[d*.7,-h*.63],[d,-h],[d+13,-h*.48],[(i-3)*8+8,0]],
        i%2 ? '#3a854f' : '#25705d', {stroke:'#194d43',width:2});
    }
  });
}

function brine(k, x, y, scale, {dip=0, look=-1, mouth=0} = {}) {
  k.layer({x,y,scale}, () => {
    const edge = {stroke:ink,width:6};
    const bob = k.wave(.38)*4;
    k.ellipse(12,-10,200,21,'#142a4040');
    const c = k.ctx;
    c.beginPath(); c.moveTo(30,-78); c.bezierCurveTo(160,-20,214,-100,254,-154);
    c.bezierCurveTo(252,-37,181,18,64,1); c.closePath();
    k.ink(teal,edge);
    for (let i = 0; i < 6; i++) {
      const px = 77+i*15, py = -280+i*33;
      k.poly([[px-8,py+32],[px+22,py-40],[px+42,py+37]],'#8db761',edge);
    }
    k.ellipse(13,-134,104,145,teal,edge);
    k.ellipse(-28,-127,62,109,'#85b69a');
    k.ellipse(-72,-19,67,21,'#267d72',edge);
    k.ellipse(64,-18,65,22,'#267d72',edge);
    k.ellipse(-105,-114,28,72,'#359383',edge);
    k.ellipse(103,-135,30,69,'#359383',edge);
    k.layer({x:-31,y:-283+dip+bob}, () => {
      for (const dir of [-1,1]) {
        k.poly([[dir*83,9],[dir*148,-34],[dir*125,7],[dir*151,28],[dir*78,39]],'#d07d62',edge);
      }
      k.ellipse(0,0,106,74,'#4f9c88',edge);
      k.ellipse(-21,30,72,35,'#a8cab0');
      const blink = Math.abs(k.wave(.23,.34))>.988 ? 3 : 18;
      for (const ex of [-48,30]) {
        k.ellipse(ex,-12,22,blink,paper,{stroke:ink,width:4});
        if (blink>3) k.ellipse(ex+look*7,-11,7,11,ink);
      }
      k.ellipse(-58,15,5,3,ink); k.ellipse(-42,17,5,3,ink);
      if (mouth>1) k.ellipse(-30,39,26,mouth,'#204b43');
      else {
        c.beginPath(); c.moveTo(-54,38); c.quadraticCurveTo(-25,60,0,38);
        k.ink(null,{stroke:ink,width:4});
      }
    });
  });
}

function sample(k, {tidy=false, aside=false, settle=1, sign} = {}) {
  place(k, 'set.cream-product-studio');
  k.rect(-100,492,1480,300,'#7d9a5a');
  k.rect(-100,508,1480,230,'#876a49');
  k.line([[0,504],[1280,504]],'#b8c987',12);
  const sky = 140 - settle*46;
  k.layer({x:aside?916:725,y:492,rot:aside?23:0}, () => {
    k.rr(-48,-405,96,411,8,paper,{stroke:ink,width:6});
    for (let i=0;i<16;i++) {
      const y=-24-i*23;
      k.line([[-48,y], [i%4===0?6:-21,y]],ink,3);
    }
    k.line([[-48,-sky],[48,-sky]],coral,6);
    letter(k,'3″',24,-sky+36,24);
  });
  if (tidy) {
    k.poly([[460,496],[450,403],[473,427],[484,495]],'#3f8147',{stroke:ink,width:3});
  } else {
    kelp(k,493,495,2.15,5);
    kelp(k,330,496,.77,3);
  }
  if (sign) {
    k.rr(94,101,432,65,5,ink);
    letter(k,sign,310,146,26,paper);
  }
}

function floodedSample(k) {
  sample(k,{tidy:true,aside:true,sign:'LOT 7  /  TUESDAY'});
  const level=mix(574,338,k.p(122.2,125.3,'inOut'));
  k.rect(0,level,1280,720-level,'#35a59a',{alpha:.72});
  k.line([[0,level],[350,level-3],[820,level+4],[1280,level]],paper,3,{alpha:.8});
}

function crew(k, mode='listen') {
  cove(k);
  kelp(k,780,541,.75,2); kelp(k,916,563,.9,3);
  place(k,'prop.hedge',1162,582,{scale:.8});
  k.actor('m',274,588,1.04,{motion:mode==='plan'?'present':'idle',from:27,gaze:'right'});
  k.actor('k',509,588,1.05,{motion:mode==='plan'?'think':'idle',from:32,gaze:'right'});
  place(k,'prop.garden-gnome',670,590,{scale:.73});
}

function president(k, {x=300,y=573,scale=.94,from=0,shadow=true} = {}) {
  k.actor('p',x,y,scale,{motion:'idle',from,gaze:'right',shadow});
  place(k,'prop.mini-clipboard',x+79*scale,y-146*scale,{scale:scale*1.14,rot:-10});
}

const presidentClose = (k, from) => president(k,{x:690,y:870,scale:1.77,from,shadow:false});

function hearing(k, size='wide') {
  place(k,'set.organisation-office');
  k.rect(102,61,1076,81,ink);
  letter(k,'SALT BUTTON COVE  /  EMERGENCY SESSION',640,112,32,paper);
  if (size==='brine') {
    k.rr(745,148,495,440,8,'#b2dfd4',{stroke:ink,width:9});
    k.layer({clip:[752,155,480,425]},()=>brine(k,1091,820,1.84,{dip:28,mouth:3+4*Math.abs(k.wave(1.9))}));
    president(k,{from:53});
  } else if (size==='president') {
    presidentClose(k,58);
  } else {
    k.actor('m',325,588,.93,{gaze:'right'});
    k.actor('k',560,588,.93,{gaze:'right'});
    k.actor('p',966,588,.97,{gaze:'left'});
    place(k,'prop.office-desk',733,592,{scale:1.35});
    place(k,'prop.stamped-form',778,425,{scale:.84});
    k.rr(647,446,173,71,3,ink);
    letter(k,'CHAIR',733,491,26,paper);
  }
}

function exhibit(k) {
  place(k,'set.cream-product-studio');
  const u = k.p(38,40,'inOut');
  k.layer({x:640,y:360,scale:mix(.94,1.03,u),rot:mix(-3,0,u)}, () => {
    k.rr(-358,-240,716,479,12,paper,{stroke:ink,width:6});
    k.rect(-326,-216,652,75,ink);
    letter(k,'SALT BUTTON COVE  /  COVENANTS',0,-168,26,paper);
    letter(k,'§ 3    LAWNS: THREE INCHES',0,-58,37);
    k.line([[-287,-29],[287,-29]],'#bbaf8c',2);
    letter(k,'§ 9    WATER FEATURES: NO HEIGHT LIMIT',0,115,29);
    k.line([[-310,137],[mix(-310,310,k.p(40,41)),137]],coral,5);
  });
}

function tide(k, detail=false) {
  const u = k.p(68.8,78.6,'inOut');
  const water = k.p(67.4,71.8,'inOut');
  place(k,'set.watercolour-meadow');
  k.rect(-20,0,1320,720,'#b9ab76');
  const lawn = {stroke:ink,width:6};
  k.rr(128,129,1008,449,56,'#68876a',lawn);
  for (const [x,y,s] of [[103,150,.64],[1152,162,.62],[112,617,.55],[1149,637,.58]]) {
    place(k,'prop.suburban-house',x,y,{scale:s});
  }
  k.layer({clip:[134,135,996,437,50]}, () => {
    k.rect(134,135,996,437,k.lin(0,135,0,570,'#397858','#91ac5f'));
    k.rect(134,135,996,442*water,k.lin(0,130,0,570,'#206365','#50b7a7'));
    for (let i=0;i<8;i++) {
      const y=143+i*52;
      if(y>135+442*water) continue;
      const x=134+k.wave(.22,i*.19)*100;
      k.line([[x-60,y],[x+360,y+4],[x+770,y-4],[x+1100,y]],'#b2e9ce75',4);
    }
    for (let i=0;i<9;i++) {
      const shift = k.p(68.8+i*.34,77.4+i*.16,'inOut');
      const x = 211+i*101+shift*(i-4)*12;
      const y = mix(476-(i%3)*82,345+k.wave(.22,i*.16)*22,shift);
      k.layer({x,y,rot:shift*(i-4)*4}, () => {
        k.ellipse(0,9,53,28,'#153f4388'); k.ellipse(0,0,49,26,'#698340',lawn);
        kelp(k,0,2,.54,i);
      });
    }
    for (let i=0;i<5;i++) {
      const x=440+i*81+218*u, y=270-47*u+i*9;
      k.line([[x,y+24],[x+31*u,y]],paper,3);
      k.poly([[x+31*u,y],[x+31*u+23,y+7],[x+31*u,y+14]],coral);
    }
    k.ellipse(639,500,74,39,'#bda983',lawn);
    k.poly([[638,508],[633,472],[646,482],[646,508]],'#468b4c');
  });
  if (detail) {
    k.ring(640,496,78.4,{color:paper,r:91,dur:1.1,width:8});
    k.line([[678,486],[762,432],[844,432]],paper,5);
    k.rr(827,401,273,58,6,ink);
    letter(k,'ONE BLADE OF GRASS',963,441,22,paper);
  } else {
    k.rr(361,60,558,61,5,ink);
    letter(k,u<.31?'LOT 7  /  TIDE COMING IN':'LOT 7  /  LANDSCAPING UNDER WAY',640,103,29,paper);
  }
}

function pond(k, sunset=false) {
  cove(k);
  k.ellipse(742,535,374,67,'#d5bc83',{stroke:ink,width:5});
  k.ellipse(743,532,349,53,'#53b4a3');
  for(const [x,y,s] of [[490,534,.8],[620,524,.52],[740,535,.71],[877,531,.57],[972,538,.66]]) {
    k.ellipse(x,y+3,57*s,12*s,'#2e7773');
    kelp(k,x,y,s,x);
  }
  brine(k,861,490,1.05,{dip:12});
  k.actor('m',177,570,.73,{gaze:'right'});
  k.actor('k',335,568,.79,{gaze:'right'});
  if (sunset) k.grade('golden',.6);
}

const shots = [
  [0,k=>{ sample(k,{settle:k.p(.25,1.1),sign:'LOT 7  /  FIRST INSPECTION'}); }],
  [4,k=>shot(k,'stomp-quake',{hits,floor:561,amp:12,scene:()=>{
    cove(k); brine(k,mix(1560,881,k.p(4,7.9,'inOut')),580,1.35);
    president(k,{x:296,y:558,scale:.37}); place(k,'prop.garden-gnome',593,557,{scale:.34});
  }})],
  [8,k=>shot(k,'monster-title',{start:8,words:['KAIJU','HOA'],x:430,face:['#fff1ce','#dbab60'],side:teal,
    back:()=>{ cove(k); brine(k,1058,552,1.42,{dip:7}); k.rect(-80,-80,1440,880,'#12344055'); }})],
  [12,k=>{
    k.bg('#a6cdbc');
    k.stage3d({x:mix(656,704,k.p(12,17)),y:360,z:mix(-100,50,k.p(12,17)),focus:1000,aperture:12},[
      {z:1800,draw:()=>k.layer({x:-870,y:-470,scale:2.5},()=>cove(k))},
      {z:1000,draw:()=>brine(k,760,585,1.45,{dip:17,mouth:3+4*Math.abs(k.wave(2))})},
      {z:935,draw:()=>place(k,'prop.wooden-crate',536,573,{scale:1.45})},
      {z:760,draw:()=>place(k,'prop.picket-fence',244,586,{scale:1.03})}
    ]);
    k.rr(788,102,410,50,4,ink); letter(k,'BRINE  /  90 FT  /  NEW RESIDENT',993,137,24,paper);
  }],
  [17,k=>{ cove(k); presidentClose(k,17); kelp(k,265,572,1.65,3); }],
  [22,k=>shot(k,'triple-standoff',{start:22,push:0,color:paper,panels:[
    ()=>{ cove(k); presidentClose(k,22); },
    ()=>sample(k,{sign:null}),
    ()=>{ cove(k); brine(k,672,980,2.27,{dip:10}); }
  ]})],
  [27,k=>crew(k,'plan')],
  [32,k=>{
    k.bg('#174173');
    k.layer({y:22},()=>shot(k,'blueprint-plan',{start:32,title:'PLAN A: MOW',rooms:[['GARAGE',320,231],['LOT 7',657,231],['MOWER',963,231]],
      routes:[[[[320,492],[555,492],[555,350],[950,350]],'M',paper,1.3,1.8]]}));
  }],
  [37,exhibit],
  [42,k=>{
    crew(k); const u=k.p(42.3,44.6,'inOut'), snag=k.p(44.55,45.65,'inOut');
    const x=mix(1180,784,u)-49*snag;
    k.layer({x,y:520-17*snag,rot:mix(0,-22,u)-16*snag},()=>{
      k.rr(-54,-30,108,43,8,coral,{stroke:ink,width:5});
      k.line([[20,-20],[83,-105],[107,-105]],ink,7);
      for(const x of [-36,36]) k.circle(x,12,12,ink);
    });
    if(snag>0) {
      k.line([[x,496],[x-25,450],[700,441]],paper,5);
      kelp(k,704,528,1.11,5);
    }
    if(k.t>=44.55) k.burst(798,520,44.55,{color:paper,r1:67});
  }],
  [47,k=>{
    place(k,'set.underwater-ocean');
    k.layer({x:384,y:555,scale:.9},()=>kelp(k,0,0,1.63,6));
    brine(k,882,622,1.38,{dip:9,mouth:4+4*Math.abs(k.wave(2))});
    for(let i=0;i<8;i++) k.circle(610+i*52,554-((k.t*31+i*127)%450),5+i%3*2,'#c2f2dc77');
  }],
  [52,k=>hearing(k)],
  [57,k=>hearing(k,'president')],
  [62,k=>hearing(k,'brine')],
  [67,k=>tide(k)],
  [72,k=>{ k.cam({x:784,y:373,zoom:mix(1.1,1.42,k.p(72,77,'inOut'))},()=>tide(k)); }],
  [77,k=>tide(k,true)],
  [82,k=>sample(k,{tidy:true,sign:'LOT 7  /  SECOND INSPECTION'})],
  [87,k=>{
    cove(k); presidentClose(k,87);
    k.layer({x:310,y:539,scale:mix(.9,1,k.p(88.9,89.22,'back')),rot:-13},()=>{
      place(k,'prop.stamped-form',0,0,{scale:2.35});
      if(k.t>=88.9) {
        k.rr(-113,-100,226,54,5,paper,{stroke:coral,width:5});
        letter(k,'APPROVED',0,-63,29,coral);
      }
    });
  }],
  [92,k=>pond(k)],
  [97,k=>{
    pond(k); const u=k.p(97,99,'inOut');
    k.layer({x:327,y:mix(592,547,u)},()=>{
      k.rr(-182,-102,364,79,6,paper,{stroke:ink,width:5});
      k.line([[-144,-23],[-144,20]],ink,9); k.line([[144,-23],[144,20]],ink,9);
      letter(k,'COMMUNITY TIDE POOL',0,-55,25);
    });
  }],
  [102,k=>{ pond(k,true); president(k,{x:474,y:565,scale:.73,from:102}); place(k,'prop.garden-chair',1120,584,{scale:.9}); }],
  [107,k=>{
    cove(k);
    brine(k,877,905,1.95,{dip:10,mouth:3+4*Math.abs(k.wave(2))});
    k.rr(114,224,410,210,9,paper,{stroke:ink,width:6});
    letter(k,'COMMUNITY TIDE POOL',319,278,26);
    letter(k,'MAXIMUM OCCUPANCY',319,327,23);
    letter(k,'1',319,406,72,teal);
  }],
  [112,k=>{
    pond(k,true);
    k.layer({x:-156,scale:.8},()=>shot(k,'card-credits',{start:112,hold:2.5,y:151,rows:['KAIJU HOA','A RizzTV Original']}));
  }],
  [117,k=>{
    pond(k,true);
    k.layer({x:-156,scale:.8},()=>shot(k,'card-credits',{start:117,hold:2.5,y:151,rows:['Brine • the new resident','President Tern • the HOA']}));
  }],
  [122,floodedSample],
  [127,k=>shot(k,'end-iris',{start:127,scene:floodedSample,x:467,y:443,
    close:1.1,title:'THE END',sub:'Next meeting: at low tide.'})],
];

export default defineFilm({
  id:'suburban-kaiju-hoa',
  title:'Kaiju HOA',
  tagline:'Ninety feet tall. Three inches over.',
  seconds:132,
  editorial:{mode:'fiction'},
  voiceEnabled:false,
  cast:{
    m:asset('character.matthew-podcast'),
    k:asset('character.kyle-podcast'),
    p:{...asset('character.linda'),name:'President Tern'},
    b:{name:'Brine'},
  },
  lines:[
    [0.15,3.9,'p','Welcome to Salt Button Cove. Your lawn is in violation.'],
    [4.6,7.8,'b','Oh! I tried to step only on the stepping stones.'],
    [12.6,16.7,'b','May I put down my moving box? It has my ocean in it.'],
    [17.4,21.4,'p','You may. The lawn still needs to be three inches.'],
    [23.4,26.7,'p','I measured from the soil, not from sea level.'],
    [27.4,31.4,'m','We mow it. I have a residential mower.'],
    [32.8,36.5,'k','I drew it to scale. That dot is the mower.'],
    [42.6,46.5,'k','The lawn is eating the pull cord.'],
    [47.4,51.4,'b','Please don’t cut it. Some of those fronds are my cousins.'],
    [52.4,56.5,'m','I move to classify the lawn as a water feature.'],
    [57.4,61.6,'p','It has to feature water. I’m not counting damp.'],
    [62.4,66.6,'b','Understood. Has everyone moved their garden gnomes?'],
    [72.8,76.6,'k','There goes the string of property flags.'],
    [77.6,81.7,'b','I left one blade for your records.'],
    [82.6,86.5,'p','Exactly three inches. I don’t like how exact it is.'],
    [87.5,91.5,'p','Water feature approved. It’s open to the whole cul-de-sac.'],
    [92.5,96.3,'b','Thank you. My cousins have asked for a bench.'],
    [97.5,101.5,'k','I made a sign. Should it say no swimming?'],
    [102.5,106.6,'p','No. But could you add something about capacity?'],
    [107.6,111.4,'b','Of course. Maximum occupancy: one of me.'],
    [122.7,126.7,'p','The lawn passes. We need to talk about the tide.'],
  ].map(([from,to,who,text])=>({from,to,who,text})),
  draw(k) {
    const [, paint] = shots.findLast(([from])=>from<=k.t) ?? shots[0];
    paint(k);
    k.vignette(.24,'16,46,52');
    k.letterbox(1.98,ink);
    k.rr(948,14,302,34,4,ink);
    letter(k,'FICTION · SYNTHETIC',1099,38,20,paper);
    k.captionStyle = {y:646,size:32,fill:paper,accent:'#ace0ca',bg:'#102e34ed'};
  },
  sound(s) {
    const music = (id,from,to,gain) => s.music(asset('music.'+id).tune,{from,to,gain,fadeOut:.48});
    const cue = (id,at,options) => asset('sound.'+id).cue(s,at,options);
    s.bed('amb_outdoor_park',0,132,.21,{fadeIn:0,fadeOut:.35});
    music('kaiju-march',0,8,.35);
    music('kaiju-title',8,12,.56);
    music('kaiju-awe',12,22,.25);
    music('western-standoff',22,27,.27);
    music('jingle-suburb-uke',27,44.6,.26);
    music('muzak-office',49,66.3,.23);
    music('kaiju-march',68,77.5,.32);
    music('warm-resolution',88,112,.33);
    music('jingle-suburb-uke',112,121.5,.26);
    music('whistle-button',127.4,132,.32);
    cue('giant-stomps',hits[0],{count:hits.length,every:1.25,gain:.44});
    cue('standoff-hits',22,{gain:.32});
    cue('record-scratch-stop',44.55,{gain:.26});
    cue('splash-down',68.4,{gain:.49});
    cue('stamp-approval',88.2,{gain:.4});
    cue('splash-down',123.5,{gain:.25});
  },
});
