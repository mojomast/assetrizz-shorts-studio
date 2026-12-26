import {defineFilm,mix} from '../cine.mjs';
import {asset,place} from '../../assets/index.mjs';
import {lunarShed,lawnFlamingo,orbitingLetters,hoaNotice,craterMeasure,boardVoteOverlay,lunarGavel} from './space-hoa-art.mjs';

const dark='#090e23', ice='#a3efff', ivory='#fff1ce', gold='#dfb575', rose='#fc8da9';
const cast=Object.fromEntries(Object.entries({
  matthew:'matthew-spacesuit',kyle:'kyle-spacesuit',matthewIn:'matthew-station',kyleIn:'kyle-station',
  reyes:'commander-reyes',lind:'dr-lind',maude:'maude'
}).map(([key,id])=>[key,asset('character.'+id)]));
const lines=[
  [1,4.2,'matthew','New world. Nobody can tell us how to live.'],
  [15,17.6,'kyle','I got us the last corner crater.'],
  [18,20.4,'matthew','And the shed came with the lot.'],
  [23,26,'maude','Your crater is fourteen centimeters over depth.'],
  [27,29.8,'kyle','It was here when we got here.'],
  [32,35.2,'maude','The meteor has already paid its fine.'],
  [37,40.3,'maude','Your mailbox is pulling point one nine g.'],
  [41,44.4,'matthew','Can we at least get our mail?'],
  [45,48.4,'kyle','I can catch the gas bill every third pass.'],
  [51,54.8,'maude','Your lawn flamingo faces Earth. It must face Mare Crisium.'],
  [55,57.6,'kyle','He has family on Earth.'],
  [60.5,64.8,'reyes','The Tranquility Estates board will now hear Lot Twelve.'],
  [65,67.5,'maude','This meeting is being recorded.'],
  [68.5,72.3,'lind','Exhibit C. Please note where the beak is pointing.'],
  [75,78,'reyes','Zoom in on the intent.'],
  [79,82.5,'matthewIn','It faces Earth because that is where we bought it.'],
  [84,87.5,'lind','We know. We subpoenaed the receipt.'],
  [88.5,92.5,'matthewIn','All right. Put the flamingo in the shed. Problem solved.'],
  [93,96.6,'kyleIn','I can even turn it around inside the shed.'],
  [98,101.9,'maude','Concealment makes the shed an accessory.'],
  [103,106.3,'kyleIn','Can we get a warning this time?'],
  [107,110.9,'reyes','Certainly. Doctor Lind, issue a launch warning.'],
  [112.2,116,'reyes','All in favor of Orbital Remediation, say aye.'],
  [116.6,117.7,'reyes','Aye.'],
  [117.8,118.9,'lind','Aye.'],
  [119,120.1,'maude','Aye.'],
  [125,128,'kyle','My rake is in there.'],
  [135,138.3,'matthew','At least they cannot fine an object in orbit.'],
  [139,142.4,'maude','Article nine. Undeclared orbital debris.'],
  [143,145.5,'kyle','Ask if the rake counts separately.']
].map(([from,to,who,text])=>({from,to,who,text}));

const seal=(k,x,y,size)=>k.layer({x,y,scale:size/64},()=>{
  k.circle(0,0,30,null,{stroke:gold,width:2});
  k.circle(0,0,24,null,{stroke:gold,width:1});
  k.ellipse(0,0,21,7,null,{stroke:ice,width:2});
  k.circle(13,5,4,gold);k.star(-5,-8,11,ivory,{points:4});
});
const tag=(k,heading,value,x=72,y=122,{right=false}={})=>{
  const w=334, left=right?x-w:x;
  k.rr(left,y-28,w,74,6,'#0d1c34ed',{stroke:'#5d97b7',width:1.5});
  k.rect(left+2,y-22,4,61,gold);
  k.text(heading,left+18,y,{align:'left',size:17,tracking:2,fill:ice,max:w-34,small:true});
  k.text(value,left+18,y+32,{align:'left',size:26,fill:ivory,max:w-34});
};
const planet=(k,x,y,s)=>place(k,'prop.planet-earth',x,y,{scale:s});
const sky={z:2250,draw:k=>place(k,'set.nebula-space',640,890,{scale:3.5,tint:'#192c58'})};
const earthPlane={z:1650,draw:k=>planet(k,1100,400,1.8)};

function hills(k){
  k.poly([[-1100,548],[-300,430],[120,446],[405,390],[675,422],[990,363],[1340,423],[2140,372],[2140,960],[-1100,960]],
    k.lin(0,365,0,750,'#303953','#141c38'));
  k.poly([[-800,550],[-186,458],[198,496],[598,438],[950,484],[1400,458],[2000,522],[2000,960],[-800,960]],
    k.lin(0,436,0,800,'#645b7b','#384467'));
}
function lawn(k){
  k.poly([[-800,750],[-245,557],[224,493],[646,470],[1390,499],[2100,605],[2100,1060],[-800,1060]],
    k.lin(0,465,0,900,'#7c7c9c','#283758'));
  for(let i=0;i<46;i++){
    const x=-160+k.rnd(i,61)*1670,y=517+k.rnd(i,63)*318;
    k.ellipse(x,y,2+(y-480)*k.rnd(i,64)*.035,1+(y-480)*.011,i%4?'#344e67aa':'#b6b7c49c');
  }
  k.poly([[635,485],[710,484],[1000,787],[622,787]],'#7f8998');
  k.line([[635,485],[622,787]],'#adb6bd',2);k.line([[710,484],[1000,787]],'#adb6bd',2);
}
function dome(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(0,0,208,22,'#1c253c');
    k.layer({clip:[-208,-166,416,166,0]},()=>{
      k.ellipse(0,0,203,157,k.rad(-67,-117,310,'#8cf7ff85','#306da991','#152b4cc0'),{stroke:'#9cdae3',width:3});
      place(k,'prop.suburban-house',0,-15,{scale:.66});
      for(const rx of [70,145,203])k.ellipse(0,0,rx,157,null,{stroke:'#b2f5fa72',width:2});
      for(const y of [-119,-77,-39])k.line([[-201,y],[201,y]],'#b2f5fa46',1.6);
    });
    k.line([[-202,0],[202,0]],'#b3edf1',4);
    for(let i=0;i<6;i++)k.circle(-176+70*i,5,3,'#ffcf8c');
  });
}
function crater(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(0,0,208,82,'#8e8da5');
    k.ellipse(0,5,194,70,k.lin(0,-60,0,60,'#222941','#434962','#83758f'));
    k.ellipse(0,26,116,26,'#323853');
    for(let j=0;j<11;j++){
      const a=j*2.39;
      k.ellipse(Math.cos(a)*(192+j%4),Math.sin(a)*74,9+j%5,4+j%3,j%2?'#b3a4ae':'#56556e');
    }
  });
}
function couple(k,{x=380,y=570,scale=1.09,inside=false,solo,from=0}={}){
  const m=inside?'matthewIn':'matthew',c=inside?'kyleIn':'kyle';
  if(!solo||solo===m)k.actor(m,x,y,scale,{motion:'present',from,shadow:!inside,emotion:'confident'});
  if(!solo||solo===c)k.actor(c,solo?x:x+216*scale,y+12,scale,{motion:'think',from,flip:true,shadow:!inside,emotion:'excited'});
}
function colony(k,{from=0,to=8,title=false}={}){
  const u=k.p(from,to,'inOut');
  k.stage3d({x:mix(555,715,u),y:mix(292,442,u),z:mix(-140,100,u),lens:1030},[
    sky,earthPlane,{z:1300,draw:hills},{z:1040,draw:lawn},
    {z:1020,draw:k=>{dome(k,155,454,.54);dome(k,640,492,.82);dome(k,1030,445,.47);lunarShed(k,860,539,.34);}},
    {z:890,draw:k=>couple(k,{x:296,y:594,scale:.64,from})},
    {z:680,draw:k=>{for(const x of [75,1160]){k.line([[x,720],[x,507]],'#233c56',7);k.circle(x,505,7,'#f8d5a2');}}}
  ]);
  if(title){
    k.rect(0,130,1280,402,k.lin(0,130,0,528,'#071023b5','#0b122bc0','#06112200'));
    k.slate('SPACE HOA','The rules apply in a vacuum.',{at:7,dur:7,font:'Anton',color:ivory,bg:null});
    seal(k,640,192,69);
    k.line([[302,193],[574,193]],gold,1);k.line([[706,193],[978,193]],gold,1);
    k.text('TRANQUILITY ESTATES',640,250,{size:22,tracking:7,fill:ice});
  }else tag(k,'SEA OF TRANQUILITY','TRANQUILITY ESTATES');
}
function lot(k,{from,to,close=false,facingEarth=true,launched=false}){
  const u=k.p(from,to,'inOut');
  k.stage3d({x:mix(close?590:570,close?672:634,u),y:mix(350,384,u),z:mix(close?134:-25,close?204:25,u)},[
    sky,earthPlane,{z:1310,draw:hills},{z:1080,draw:k=>{lawn(k);dome(k,850,480,1.1);dome(k,1260,431,.55);}},
    {z:1020,draw:k=>{
      crater(k,290,532,.52);
      if(!launched)lunarShed(k,1030,532,.67);
      else k.ellipse(1030,530,98,20,'#444661',{stroke:'#917a86',width:2});
      place(k,'prop.mailbox',758,527,{scale:.75});
      lawnFlamingo(k,850,541,.54,{facingEarth,bob:k.wave(.55)});
    }},
    {z:950,draw:k=>couple(k,{x:420,y:585,scale:close?1.03:.85,from})}
  ]);
}
const notices=[
  {code:'01  /  GRADE CONTROL',title:'UNAPPROVED CRATER DEPTH',detail:'Survey confirms 14 cm over the approved depth.',fine:'FINE: 14 LUNAR CREDITS'},
  {code:'02  /  POSTAL ACCESS',title:'EXCESS MAILBOX GRAVITY',detail:'Measured at 0.19g. Limit: 0.17g.',fine:'FINE: PLUS POSTAGE'},
  {code:'03  /  YARD ORIENTATION',title:'IMPROPER FLAMINGO BEARING',detail:'Facing Earth. Required bearing: Mare Crisium.',fine:'FINE: FORM 32-C'}
];
function citation(k,n,at){
  k.stage3d({x:mix(637,657,k.p(at,at+4)),z:110},[sky,earthPlane]);
  k.rect(0,0,1280,720,'#0d153c8c');
  const u=k.p(at,at+.5,'expoOut');
  hoaNotice(k,mix(370,303,u),117,675,399,{...notices[n],stampProgress:k.p(at+.72,at+.91,'out')});
}
function survey(k){
  k.stage3d({x:mix(594,655,k.p(21,30,'inOut')),y:402,z:65},[sky,earthPlane,{z:1300,draw:hills},
    {z:1010,draw:k=>{
      k.poly([[-400,470],[-50,332],[362,273],[823,269],[1340,322],[1690,475],[1690,1010],[-400,1010]],
        k.lin(0,270,0,760,'#5c6285','#908296','#465171'));
      for(let i=0;i<42;i++){
        const x=k.rnd(i,42)*1390,y=340+k.rnd(i,43)*390;
        k.ellipse(x,y,3+k.rnd(i,44)*9,3,i%3?'#343e586e':'#d0c0b582');
      }
      crater(k,565,411,1.44);craterMeasure(k,565,411,442,168,{depthCm:64,limitCm:50});
    }}
  ]);
  tag(k,'SURVEY LASER / LOT 12','14 cm over bylaw');
}
function mailbox(k){
  const u=k.p(40,49,'inOut');
  k.stage3d({x:mix(610,656,u),y:392,z:mix(0,85,u)},[
    sky,earthPlane,{z:1300,draw:hills},{z:1060,draw:lawn},
    {z:990,draw:k=>{place(k,'prop.mailbox',640,578,{scale:2.92});orbitingLetters(k,647,319,k.t);}}
  ]);
  tag(k,'LOCAL GRAVIMETRY','0.19g / LIMIT 0.17g');
}
function flamingoLawn(k){
  k.stage3d({x:k.tween(48,55,610,665,'inOut'),y:385,z:72},[sky,earthPlane,{z:1300,draw:hills},{z:1050,draw:lawn},
    {z:1000,draw:k=>lawnFlamingo(k,635,551,2.42,{facingEarth:true,bob:k.wave(.38)*.3})}
  ]);
  tag(k,'LOT 12 / EXHIBIT C','BEARING: EARTH');
  k.line([[813,277],[953,231]],ice,2,{dash:[5,7]});
  k.poly([[953,231],[936,227],[942,241]],ice);
}

const deskPeople=[['lind',349,'DR. LIND'],['reyes',640,'CHAIR REYES'],['maude',930,'MAUDE']];
function chairBackdrop(k,id='set.station-cupola'){
  place(k,id,640,841,{scale:1.53});
  k.rect(-250,-140,1780,920,k.lin(0,0,0,720,'#16163244','#110b3380'));
}
function board(k,{from,to,speaker,vote}){
  const u=k.p(from,to,'inOut'),person=deskPeople.find(p=>p[0]===speaker);
  const x=mix(640,person?.[1]??640,speaker==='maude'?.6:1);
  k.stage3d({x:mix(x-25,x+10,u),y:mix(person?327:278,person?334:363,u),z:mix(person?433:-78,person?487:27,u)},[
    sky,{z:1400,draw:k=>chairBackdrop(k)},{z:1000,draw:k=>{
      for(const [id,px] of deskPeople)k.actor(id,px,625,1.06,{motion:id===speaker?'present':'idle',from,shadow:false,emotion:'deadpan'});
      k.rr(65,456,1150,248,7,k.lin(0,456,0,646,'#534655','#27283f'),{stroke:'#1b2034',width:3});
      k.line([[71,520],[1209,520]],'#af8a66',2);
      k.line([[71,535],[1209,535]],'#20273b',4);
      place(k,'prop.meeting-table',640,607,{scale:.94});
      for(const [id,px,label] of deskPeople){
        place(k,'prop.studio-mic',px+77,467,{scale:.48,flip:id==='maude'});
        place(k,'prop.brass-nameplate',px,511,{scale:1/3,h:118});
        k.text(label,px,486,{size:15,fill:'#352421',small:true});
      }
      place(k,'prop.clipboard',423,455,{scale:.57,rot:-11});
      place(k,'prop.stamped-form',859,451,{scale:.7,rot:9});
      lunarGavel(k,774,448,.36,.23);
    }}
  ]);
  if(vote)boardVoteOverlay(k,640,101,k.t<117.2?0:k.t<118.3?1:k.t<119.5?2:3,0);
  else if(!person)tag(k,'BOARD OF DIRECTORS','PUBLIC HEARING / LOT 12');
}
function testimony(k,{from,to,speaker}){
  const u=k.p(from,to,'inOut');
  k.stage3d({x:mix(620,653,u),y:365,z:mix(5,75,u)},[sky,{z:1450,draw:k=>chairBackdrop(k,'set.courtroom')},
    {z:1000,draw:k=>{
      k.rect(-260,-150,1800,960,'#203c64a8');
      couple(k,{x:speaker?640:421,y:speaker?885:688,scale:speaker?1.68:1.19,solo:speaker,inside:true,from});
      k.poly([[277,574],[1000,574],[1150,830],[145,830]],'#282b46',{stroke:'#c09c72',width:3});
      place(k,'prop.studio-mic',speaker?820:640,581,{scale:.65});
      place(k,'prop.stamped-form',speaker?505:484,584,{scale:.73,rot:-14});
    }}
  ]);
}
function exhibit(k){
  const u=k.p(72.5,78.5,'inOut');
  k.stage3d({x:640,y:354,...k.vertigo(u,{from:1260,to:350}),aperture:15},[
    sky,{z:1850,draw:k=>place(k,'set.station-cupola',640,1450,{scale:3.25})},
    {z:1430,draw:k=>{k.ellipse(640,430,344,112,null,{stroke:'#89dbea87',width:4});k.line([[640,302],[640,549]],'#89dbea87',2,{dash:[7,8]});}},
    {z:1000,draw:k=>{k.ellipse(640,541,143,24,'#14283d',{stroke:'#68aec4',width:3});lawnFlamingo(k,640,528,2.45,{facingEarth:true,bob:.13});}}
  ]);
  tag(k,'OFFICIAL EVIDENCE / EXHIBIT C','UNAUTHORIZED BEAK ANGLE');
}
function gavelInsert(k){
  k.bg(k.lin(0,0,0,720,'#151a32','#786275','#1c253f'));
  k.cam({zoom:k.tween(120.1,122,1,1.09),shake:k.on(120.36,120.58)?9:0},()=>{
    k.ellipse(640,520,500,127,'#33314b',{stroke:'#c0976f',width:4});
    lunarGavel(k,569,427,1.27,k.p(120.15,120.36,'in'));
  });
  boardVoteOverlay(k,640,114,3,0);
}
function liftOff(k){
  const u=k.p(123.85,130,'in'),fire=k.p(122.75,123.4,'out'),y=536-u*640;
  k.stage3d({x:mix(690,740,u),y:mix(398,10,u),z:mix(82,-110,u),shake:fire*(1-u)*4},[
    sky,earthPlane,{z:1320,draw:hills},{z:1070,draw:k=>{lawn(k);dome(k,267,493,.93);}},
    {z:1000,draw:k=>{
      k.ellipse(755,557,219*fire,50*fire,'#7bebff33');
      for(let i=0;i<22;i++){
        const a=k.rnd(i,6)*Math.PI,y=549+Math.sin(a)*(8+56*fire),x=751+Math.cos(a)*(20+fire*(i*8+26));
        k.circle(x,y,fire*(6+k.rnd(i,13)*20),'#adc7e8',{alpha:fire*.18*(1-u)});
      }
      lunarShed(k,755+u*120,y,1.34,{thrusters:true,flame:fire,rot:u*12});
    }},
    {z:945,draw:k=>couple(k,{x:232,y:631,scale:.7,from:122})}
  ]);
  if(k.t<126)tag(k,'HOA TELEMETRY','REMOVAL IN PROGRESS');
}
function orbit(k){
  const u=k.p(130,139,'out'),a=mix(2.94,6.05,u),powered=k.t<134;
  const x=728+402*Math.cos(a),y=398+146*Math.sin(a);
  k.stage3d({x:mix(612,680,u),y:mix(359,322,u),z:mix(-75,60,u),roll:-4},[
    sky,{z:1420,draw:k=>place(k,'set.planet-orbit',640,720,{scale:1.5,cx:691,cy:643,r:450})},
    {z:1000,draw:k=>{
      k.layer({x:728,y:398,rot:-9},()=>k.ellipse(0,0,417,143,null,{stroke:'#b2f4fc95',width:1.6,dash:[7,9]}));
      lunarShed(k,x,y,mix(.76,.58,u),{thrusters:true,flame:1-k.p(132,134,'inOut'),rot:mix(-13,70,u)});
    }}
  ]);
  tag(k,'COLONY TRACKING STATION',powered?'ORBITAL INSERTION':'OBJECT 012-S / SHED');
}
function radio(k){
  lot(k,{from:138,to:146,close:true,launched:true});
  if(!k.on(139,142.4))return;
  k.rr(918,120,288,133,8,'#0a2039ee',{stroke:'#72c1d7',width:2});
  k.layer({clip:[932,134,77,104,3]},()=>{
    k.rect(932,134,77,104,'#28526c');
    k.actor('maude',969,363,.59,{motion:'idle',shadow:false});
  });
  k.text('MAUDE',1025,164,{align:'left',size:24,fill:ivory});
  k.text('HOA CHANNEL',1025,188,{align:'left',size:13,fill:ice,tracking:1,small:true});
  for(let i=0;i<15;i++){
    const h=4+18*Math.abs(k.wave(2.8,i*.19));
    k.rect(1027+i*10,220-h/2,5,h,'#75dbe1b3');
  }
}
function end(k){
  k.stage3d({x:k.tween(146,150,630,666),y:355,z:-70},[sky,{z:1500,draw:k=>planet(k,935,562,2.8)},
    {z:1000,draw:k=>lunarShed(k,k.tween(146,150,320,650,'linear'),268,.37,{thrusters:true,rot:32})}
  ]);
  k.rect(0,0,1280,720,'#060a1c59');
  k.layer({clip:[210,101,860,497,0]},()=>k.credits(['A RIZZTV ORIGINAL','SPACE HOA','FICTION · SYNTHETIC','No rake was declared.'],145.6,150,{size:23}));
}

const shots=[
  [0,k=>colony(k)],[7,k=>colony(k,{from:7,to:14,title:true})],
  [14,k=>lot(k,{from:14,to:21,close:true})],[21,survey],[30,k=>citation(k,0,30)],
  [36,k=>citation(k,1,36)],[40,mailbox],[48.5,flamingoLawn],[55,k=>citation(k,2,55)],
  [60,k=>board(k,{from:60,to:65})],[65,k=>board(k,{from:65,to:68,speaker:'maude'})],
  [68,k=>board(k,{from:68,to:72.5,speaker:'lind'})],[72.5,exhibit],
  [79,k=>testimony(k,{from:79,to:84,speaker:'matthewIn'})],[84,k=>board(k,{from:84,to:88,speaker:'lind'})],
  [88,k=>testimony(k,{from:88,to:93,speaker:'matthewIn'})],[93,k=>testimony(k,{from:93,to:98,speaker:'kyleIn'})],
  [98,k=>board(k,{from:98,to:103,speaker:'maude'})],[103,k=>testimony(k,{from:103,to:107})],
  [107,k=>board(k,{from:107,to:112,speaker:'reyes'})],[112,k=>board(k,{from:112,to:120.1,vote:true})],
  [120.1,gavelInsert],[122,liftOff],[130,k=>orbit(k)],
  [138,radio],[146,end]
];

export default defineFilm({
  id:'space-hoa',title:'SPACE HOA',tagline:'The rules apply in a vacuum.',seconds:150,
  editorial:{mode:'fiction'},cast,lines,
  draw(k){
    k.bg(dark);
    const shot=shots.findLast(([from])=>k.t>=from);
    shot?.[1](k);
    k.grade('technicolor',.72);
    k.letterbox(2.39);
    k.captionStyle={y:594,size:29,fill:'#fff5df',accent:ice,bg:'#090d20eb'};
  },
  sound(s){
    const music=(id,from,to,gain,fadeIn=.6,fadeOut=.9)=>s.music(asset('music.'+id).tune,{from,to,gain,fadeIn,fadeOut});
    const cue=(id,at,gain)=>asset('sound.'+id).cue(s,at,{gain});
    s.bed('amb_office',0,150,.18,{fadeIn:0,fadeOut:.18});
    music('epic-awakening',0,15,.58,0,1.5);
    music('epic-quest',14,59,.39);
    music('epic-memory',59,110.7,.42);
    music('epic-battle',111.6,120,.4,.35,.42);
    music('epic-triumph',122.7,137,.66,.25,1.4);
    music('epic-memory',136,146,.26);
    music('epic-triumph',145.6,150,.44,.35,.4);
    for(const at of [30,36,55])cue('stamp-approval',at,.77);
    cue('suspense-build',72.5,.51);
    cue('alarm-red-alert',109.5,.42);
    s.q('impact_thud',120.36,{gain:.75,rate:.78});
    s.q('reverse_swell',122.06,{gain:.47,to:122.75,fadeOut:.14});
    cue('explosion-thud',122.75,.58);
    s.q('whoosh_slow',128.8,{gain:.58,pan:.5,rate:.65,to:130.9,fadeOut:.3});
    s.q('clipboard_clack',141.8,{gain:.36,pan:.25});
  }
});
