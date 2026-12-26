import {defineFilm} from '../cine.mjs';
import * as W from '../../shows/dead-weight/world.mjs';
import {bay,cartouche,grain,hanko,ink,pillowcase,sheet,shrine,sock,warrior,wash,washer,washi,wave} from './wave-of-laundry-art.mjs';

const title='THE GREAT WAVE OF LAUNDRY';
const tagline='One sock went in. One sock came out. One sock is missing.';
const {paper,mist,sumi,navy,red,gold}=ink;
const type={font:'GFS Baskerville',weight:700,fill:sumi};
const stormHold=51;

function coast(k){
  washi(k);
  bay(k,{drift:k.t*4});
  wave(k,{x:k.t*5,y:55-k.t*6,scale:.99});
  wash(k,{y:586});
  hanko(k,1136,315);
}

function titlePrint(k){
  washi(k);
  bay(k,{sun:1050});
  wave(k,{x:-125-k.p(6,13)*25,y:43,scale:1.02});
  wash(k,{y:577});
  cartouche(k,858,151,635,279,'A RIZZTV ORIGINAL',['THE GREAT WAVE','OF LAUNDRY'],{size:69});
  k.rect(480,450,745,56,paper,{stroke:sumi,width:2});
  k.text(tagline,852,486,{...type,size:26,max:710});
  hanko(k,1127,520,.84);
}

function arrival(k){
  shrine(k);
  washer(k,640,548,{open:k.p(14.25,16)});
  const step=k.p(14,16.4,'inOut'),bob=5*Math.sin(step*Math.PI*4);
  warrior(k,'m',324+74*step,566-bob,{scale:.89,pose:'reach'});
  warrior(k,'k',984-82*step,565+bob,{scale:.91,flip:true,pose:'reach'});
  sock(k,414+74*step,409-bob,{scale:.52,rot:26});
  sock(k,895-82*step,407+bob,{scale:.49,rot:-18,left:false});
  hanko(k,1120,544,.8);
}

function load(k){
  shrine(k);
  const u=k.p(22,24,'inOut'),shut=k.p(27.4,28.3,'inOut');
  const given=k.t>=23.65;
  washer(k,640,565,{scale:1.05,open:1-shut,load:given?2:0,spin:k.t>=30?90:0});
  warrior(k,'m',389,559,{pose:given?'rest':'reach',scale:.93});
  warrior(k,'k',928,568,{flip:true,pose:given?'rest':'reach',scale:.94});
  if(!given){
    sheet(k,812-172*u,429+19*u,{scale:.63-.27*u,fold:1,rot:-19+28*u});
    sock(k,474+145*u,405+27*u,{scale:.5-.16*u,rot:26+20*u});
    sock(k,830-174*u,400+25*u,{scale:.5-.16*u,rot:-19+20*u,left:false});
  }
  if(k.t>=29.8){
    k.layer({x:767,y:278,rot:k.t<30?0:15},()=>{
      k.line([[-11,0],[-21,-13]],red,3);k.line([[0,-10],[0,-26]],red,3);
    });
  }
}

function porthole(k){
  washi(k);
  const x=k.t-32;
  washer(k,640,767,{scale:1.86,spin:x*(42+12*x),water:k.p(32,37),load:2});
  const y=566-k.p(35.5,38)*75;
  k.layer({clip:[26,95,1228,599]},()=>wash(k,{y,phase:k.t*1.8}));
  hanko(k,1084,268);
}

function breach(k){
  shrine(k);
  const rise=k.p(38,43,'inOut');
  washer(k,636,542,{spin:(k.t-34)*176,water:1,load:2});
  k.layer({clip:[26,26,1228,668]},()=>{
    wave(k,{x:103-278*rise,y:382-340*rise,scale:.72+.45*rise,phase:k.t*1.5});
    warrior(k,'m',346-132*rise,553,{scale:.84,pose:'brace',rot:-8*rise});
    warrior(k,'k',930+128*rise,552,{flip:true,scale:.86,pose:'brace',rot:9*rise});
    wash(k,{y:590-78*rise});
  });
}

function crest(k){
  washi(k);
  const lift=k.p(44,stormHold,'inOut');
  bay(k,{drift:-45*lift});
  wave(k,{x:-164,y:23-18*lift,scale:1.23});
  sock(k,527+151*lift,477-230*lift,{scale:.65+.32*lift,rot:-135+157*lift});
  wash(k,{y:558});
  hanko(k,1097,336);
}

function suspended(k){
  const u=k.p(stormHold,62,'inOut'),turn=Math.sin((u-.5)*Math.PI);
  washi(k);
  k.atTime(stormHold,()=>k.stage3d({x:640+76*turn,y:329,z:110+55*u,roll:-5+9*u},[
    {z:1230,draw:()=>bay(k,{drift:22})},
    {z:1000,draw:()=>wave(k,{x:-169-35*turn,y:18,scale:1.23})},
    {z:865,draw:()=>sock(k,662,289,{scale:1.26,rot:8+29*turn})},
    {z:795,draw:()=>wash(k,{y:580})}
  ]));
  hanko(k,1112,387,.84);
}

function aftermath(k){
  shrine(k);
  washer(k,627,552,{open:1,load:0});
  warrior(k,'m',383,570,{scale:.93,pose:'reach'});
  warrior(k,'k',916,570,{scale:.93,flip:true,pose:'reach'});
  sock(k,479,412,{scale:.67,rot:24,left:false});
  sheet(k,810,414,{scale:.69,fold:1,rot:-18});
}

function reveal(k){
  washi(k);
  bay(k,{sun:1012});
  const unfold=k.p(68,72,'inOut'),caught=k.p(74.5,76.1,'inOut');
  warrior(k,'m',321,567,{scale:.94,pose:'reach'});
  warrior(k,'k',907,568,{scale:.94,flip:true,pose:'reach'});
  const lift=17*Math.sin(unfold*Math.PI);
  sock(k,413,409,{scale:.58,rot:25,left:false});
  sheet(k,726-121*unfold,418-lift,{scale:.8+.39*unfold,fold:1-unfold,rot:-22+21*unfold});
  if(unfold>.55){
    const peek=k.p(70.1,72.8,'inOut');
    k.layer({clip:[430,350,495,97+65*peek]},()=>sock(k,624+192*caught,465-36*peek-37*caught,{scale:.71,rot:155-144*caught}));
  }
  hanko(k,1110,293,.91);
}

function peace(k){
  washi(k);bay(k,{sun:1013});
  wave(k,{x:-135,y:306,scale:.68});
  cartouche(k,706,120,594,170,'THE RECORD OF THE WASH',['The pair was restored.'],{size:45});
  sock(k,595,426,{scale:.94,rot:-9,left:false});
  sock(k,808,431,{scale:1.08,rot:4});
  k.line([[469,367],[940,367]],navy,3);
  for(const x of [598,810])k.rect(x,350,12,28,gold,{stroke:sumi,width:2});
  hanko(k,1101,378);
}

function credits(k){
  washi(k);bay(k,{sun:1016});wave(k,{x:-167,y:50,scale:.86});wash(k,{y:582});
  cartouche(k,790,133,666,308,'A RIZZTV ORIGINAL',['Matthew & Kyle','Prints, cuts & score by RizzTV'],{size:45});
  k.rect(618,456,344,42,paper,{stroke:navy,width:1.5});
  k.text('FICTION · SYNTHETIC',790,484,{...type,size:22,tracking:3,fill:navy});
  hanko(k,1083,468);
}

function stinger(k){
  shrine(k);
  washer(k,640,560,{open:1});
  warrior(k,'m',346,568,{scale:.91,pose:'reach'});
  warrior(k,'k',938,568,{scale:.91,flip:true,pose:'reach'});
  pillowcase(k,460,420,{scale:.79,rot:14});
  const u=k.p(91,93.85,'inOut'),lift=k.p(93.85,94.7,'inOut'),fall=k.p(94.7,95.7,'in');
  sheet(k,840-82*u,421-18*u,{scale:.68+.23*lift,fold:1-u*.7,rot:-18+29*lift});
  if(lift>0)pillowcase(k,708+82*lift,419-171*lift+88*fall,{scale:.8,rot:-26+40*lift});
}

const shots=[
  [0,coast],[6,titlePrint],[14,arrival],[20,load],[32,porthole],[38,breach],
  [44,crest],[stormHold,suspended],[62,aftermath],[68,reveal],[77,peace],[81,credits],[91,stinger]
];

const lines=[
  [0.35,3.4,null,'The sea was calm. This was a clerical error.'],
  [3.5,5.9,null,'Inland, someone selected Spin.'],
  [14.1,17.6,null,'At the Tide Washhouse, two warriors kept the old ways.'],
  [17.65,20,'m','Left, right. I counted twice.'],
  [20.1,23.4,'k','A fitted sheet. It folds into a problem.'],
  [24.1,27.2,null,'They laid their offerings in the iron drum.'],
  [28.4,31.7,'m','I have chosen the cycle marked Spin.'],
  [32.1,35.7,null,'The drum took this as a personal challenge.'],
  [38.2,41.7,'k','Is it supposed to have a horizon?'],
  [41.9,44,null,'It developed one.'],
  [45.1,48.35,'m','The left sock! Look for the gold patch.'],
  [48.55,51,null,'Then the sea held its breath.'],
  [56.5,60.7,null,'The sock, for its part, had no thoughts at all.'],
  [62.2,64.8,null,'The drum gave back the right sock.'],
  [65,67.9,'m','The left is lost. We must tell its family.'],
  [68.2,71,'k','Hold this corner. No, the other corner.'],
  [72.9,75.8,null,'It had been inside the fitted sheet.'],
  [76,78.8,'m','Let the record show I subdued the sea.'],
  [79,81,'k','You held a corner.'],
  [91.1,93.6,'m','At least we found the pillowcase.'],
  [94,96,'k','A second pillowcase.']
].map(([from,to,who,text])=>({from,to,who,text}));

const motif='D4:6 F4:2 G4:4 A4:6 G4:2 F4:4 C4:4 D4:4';
const theme={
  bpm:92,chords:'D5 D5 C5 D5',
  drums:{boom:'X.......x.......',tom:'....x.........x.',wood:'......-...x.....'},
  drumGain:.32,
  parts:[{voice:'pluck',mode:'fifth',octave:3,pattern:'x.....x.x.......',gain:.37}],
  melody:[{voice:'pluck',notes:motif,loop:true,gain:.7,pan:-.24},
    {voice:'whistle',notes:'D5:8 A4:8 G4:6 F4:2 D4:8',at:4,loop:true,gain:.16,pan:.24}]
};
const storm={
  bpm:126,chords:'D5 D5 C5 D5',
  drums:{boom:'X.....x.X...x...',tom:'..x.-..x..x.x.xx',wood:'....x.....-...x.'},
  drumGain:.7,
  parts:[{voice:'pluck',mode:'fifth',octave:2,pattern:'x...x.x.x...xx..',gain:.67}],
  melody:[{voice:'pluck',notes:'D4:3 F4:1 G4:4 D4:3 C4:1 D4:4 A4:4 G4:4 F4:4 D4:4',loop:true,gain:.56}]
};

export default defineFilm({
  id:'wave-of-laundry',title,tagline,seconds:96,
  editorial:{mode:'fiction'},cast:{m:W.cast.m,k:W.cast.k},lines,
  draw(k){
    const [,shot]=shots.findLast(([from])=>k.t>=from);
    shot(k);
    grain(k);
    if(shot===suspended)k.letterbox(2.39);
    k.captionStyle={y:shot===suspended?674:655,size:29,fill:paper,accent:'#f5c675',bg:navy};
  },
  sound(s){
    s.bed('wind_breeze',0,96,.34,{fadeIn:.025,fadeOut:.14});
    s.bed('water_slosh',0,6,.45);
    s.bed('dishwasher_hum',30,38,.49);
    s.bed('wind_storm',37.3,51,.51,{fadeIn:.6,fadeOut:.06});
    s.bed('water_slosh',39,51,.54,{fadeOut:.07});
    s.bed('wind_breeze',51,62,.24,{fadeIn:.03});
    s.bed('amb_kitchen_room',62,96,.31);
    s.music(theme,{to:29.8,gain:.71,fadeOut:.2});
    s.music(storm,{from:32,to:51,gain:.84,fadeOut:.04});
    s.music({bpm:68,melody:[{voice:'bell',notes:'D5:16 A4:16 F4:8 D5:8',gain:.44}]},{from:51,to:61.9,gain:.52});
    s.music(theme,{from:76,to:91,gain:.54,fadeOut:.48});
    s.music({bpm:82,melody:[{voice:'pluck',notes:'D4:2 F4:2 A4:3 D5:7',gain:.7},
      {voice:'bell',notes:'D4:14',gain:.24}]},{from:94.7,to:96,gain:.52,fadeOut:.12});
    for(const [name,at,gain,rate] of [
      ['water_splash',.08,.52,.76],['paper_rustle',6,.46,.95],
      ['door_open_creak',14.25,.32,1.3],['fabric_rustle',20.5,.43,.93],
      ['carton_thump',23.65,.35,.73],['door_close',27.55,.64,.83],
      ['clipboard_clack',29.8,.45,1.15],['impact_metal_clang',32,.64,.85],
      ['water_blast',36,.52,.8],['thunder_roll',38,.49,.88],
      ['water_splash',44,.57,.77],['impact_thud',51,.32,.6],
      ['door_open_creak',62,.37,1.4],['fabric_rustle',68.1,.48,.86],
      ['fabric_rustle',72,.56,1.1],['paper_rustle',81,.42,1.04],
      ['fabric_rustle',91,.42,1],['fabric_rustle',93.85,.53,1.2]
    ])s.q(name,at,{gain,rate});
  }
});
