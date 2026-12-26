import {defineFilm} from '../cine.mjs';
import * as W from '../../shows/dead-weight/world.mjs';
import {
  bookGutter, colors, letter, pageTurn, paperBg, pencilCircle, pencilLine, pencilRect,
  wcBloom, wcBookCover, wcCalendar, wcCharacter, wcFood, wcFridge, wcLabel
} from './hungry-roommate-art.mjs';

const title='THE VERY HUNGRY ROOMMATE', tagline='On Monday he ate one of your yogurts.';
const {paper,rose,night}=colors;
const week=[
  {at:26,day:'Monday',n:1,food:'yogurt',text:tagline,wash:'#c88ba5'},
  {at:31,day:'Tuesday',n:2,food:'pickle',text:'On Tuesday he ate two pickles.',wash:'#9aa66e'},
  {at:36,day:'Wednesday',n:3,food:'dumpling',text:'On Wednesday he ate three dumplings.',wash:'#d5ab78'},
  {at:41,day:'Thursday',n:4,food:'strawberry',text:'On Thursday he ate four strawberries.',wash:'#ca8490'},
  {at:45,day:'Friday',n:5,food:'cheese',text:'On Friday he ate five cheese cubes.',wash:'#ddbb68'},
  {at:49,day:'Saturday',n:6,food:'grape',text:'On Saturday he ate six grapes.',wash:'#a596b5'},
  {at:53,day:'Sunday',n:1,food:'cake',text:'On Sunday: one whole cake.',wash:'#dfb67f'}
];
const narration=(from,to,text)=>({from,to,who:null,text});
const lines=[
  narration(.7,5.5,'Once upon a time, there was a fridge.'),
  narration(14.7,18.3,'Kyle put his name on everything.'),
  {from:19,to:21.9,who:'k',text:'Now there can be no confusion.'},
  narration(22.3,25.5,'What a lovely, optimistic label.'),
  ...week.map(({at,text})=>narration(at+.42,Math.min(55.85,at+3.72),text)),
  narration(56.65,60.3,'At three in the morning, Kyle opened one eye.'),
  narration(61.2,64.3,'Some crumbs were still in the air.'),
  {from:66.08,to:67.42,who:'k',text:'Matthew.'},
  {from:67.53,to:69.79,who:'m',text:'I was saving you a bite.'},
  narration(70.7,74.3,'So Matthew baked Kyle a replacement cake.'),
  narration(75.3,78.6,'He even put flour in the cake.'),
  {from:79.25,to:81.13,who:'m',text:'I made it for us.'},
  {from:81.23,to:83.58,who:'k',text:'Then write both our names.'},
  narration(91.45,94.25,'By morning, it had one tiny bite.')
];
const speaking=(k,who)=>lines.some(l=>l.who===who&&k.on(l.from,l.to));
const figure=(k,who,x,y,scale,opts)=>wcCharacter(k,who,x,y,scale,{say:speaking(k,who),...opts});
const scenery={small:true,quiet:true};

function vignette(k,x,y,seed){
  for(const d of [-1,1]){
    pencilLine(k,[[x+d*8,y+24],[x+d*48,y+12],[x+d*86,y-21],[x+d*120,y-29]],
      {color:'#71816a',width:2,alpha:.57,seed});
    for(let i=0;i<5;i++)wcBloom(k,x+d*(41+i*18),y+12-i*10,15,6,i%2?'#a4a673':'#879d7f',.72,seed+i);
    wcBloom(k,x+d*121,y-30,10,8,'#af6867',.78,seed+10);
  }
}

function titlePage(k){
  paperBg(k,{gutter:true});
  wcBloom(k,320,350,224,250,'#c3b590',.42,34);
  wcBloom(k,321,432,184,113,'#b18c83',.27,35);
  wcFridge(k,237,198,168,263);
  wcFood(k,'yogurt',191,478,.93);
  wcFood(k,'pickle',412,472,1.10);
  vignette(k,318,507,43);
  letter(k,'a RizzTV Original',923,158,{size:28,fill:rose});
  letter(k,'The Very Hungry',923,290,{size:67,max:519,hand:true});
  letter(k,'Roommate',923,383,{size:96,fill:rose,hand:true});
  pencilLine(k,[[739,410],[834,414],[984,413],[1107,402]],{width:2.2,color:'#b67a75'});
  letter(k,tagline,923,478,{size:31,max:503});
  letter(k,'FICTION · SYNTHETIC',923,544,{size:20,fill:'#746353',italic:false,tracking:1});
}

function kitchen(k,{dark=false}={}){
  paperBg(k,{tint:dark?night:'#eee1c8'});
  wcBloom(k,635,385,635,319,dark?'#69749b':'#d3aa8d',.43,15);
  wcBloom(k,196,271,254,265,dark?'#756e8e':'#b1b18b',.40,16);
  const wall=dark?'#b39eac':'#b49b75';
  for(let i=0;i<7;i++)pencilLine(k,[[88+i*131,360],[93+i*131,415],[90+i*131,478]],{color:wall,alpha:.29});
  for(let i=0;i<3;i++)pencilLine(k,[[61,357+i*63],[421,354+i*63],[1041,362+i*63],[1264,358+i*63]],{color:wall,alpha:.31});
  k.rect(0,540,1280,180,k.lin(0,540,0,720,dark?'#676080':'#caa386',dark?'#303247':'#a27567'));
  for(let i=0;i<7;i++)pencilLine(k,[[562+i*49,540],[322+i*121,662],[220+i*163,721]],{color:wall,alpha:.36});
  pencilLine(k,[[0,540],[442,543],[918,541],[1280,537]],{color:wall,width:3});
  k.rr(109,119,219,204,95,dark?'#585d78':'#e2d9a5');
  wcBloom(k,207,219,97,103,dark?'#9999b7':'#fff1c4',.84,78);
  if(dark){
    k.circle(184,178,23,'#ede0b4');k.circle(194,169,21,'#777b99');
    for(let i=0;i<6;i++)k.circle(145+k.rnd(i,4)*149,173+k.rnd(i,5)*100,1.4,'#e7d5b5');
  }else{
    for(let i=0;i<4;i++)wcBloom(k,153+i*33,275-i*7,36,38,'#a4ab84',.6,58+i);
  }
  pencilLine(k,[[218,126],[219,224],[216,322]],{color:wall,width:5});
  pencilLine(k,[[112,235],[233,236],[327,235]],{color:wall,width:5});
  pencilRect(k,94,319,251,14,{color:wall,width:4});
}

function labels(k){
  kitchen(k);
  const progress=k.p(14,22,'inOut');
  k.cam({x:641,y:357,zoom:1+progress*.12},()=>{
    wcFridge(k,690,112,282,463,{labels:false});
    const onFridge=k.t>=17.2;
    if(onFridge)wcLabel(k,723,349,1.02);
    figure(k,'k',569+45*progress,559,1.27,{pose:!onFridge?'reach':'idle',
      prop:!onFridge?(f,x,y)=>wcLabel(f,x+11,y-6,.79):undefined});
  });
}

function shelfInsert(k){
  paperBg(k);
  k.cam({x:641,y:349,zoom:1+k.p(22,26,'inOut')*.09},()=>{
    wcFridge(k,314,-88,643,807,{open:true,door:false,contents(f,{x,w,shelves}){
      wcFood(f,'yogurt',x+w*.25,shelves[0]-3,1.48);
      wcFood(f,'pickle',x+w*.59,shelves[0]-3,1.45);
      wcFood(f,'strawberry',x+w*.31,shelves[1]-4,1.44);
      wcFood(f,'cheese',x+w*.62,shelves[1]-4,1.52);
      wcFood(f,'cake',x+w*.52,shelves[2]-5,1.35);
    }});
  });
}

function weekPage(k,day){
  const sunday=day.day==='Sunday',saturday=day.day==='Saturday';
  const u=k.p(day.at,day.at+4,'inOut');
  if(sunday){
    kitchen(k,{dark:true});
    wcBloom(k,827,348,325,211,'#d8ac76',.58,116);
    wcFridge(k,676,101,289,471,{open:true,contents(f,{x,w,shelves}){
      wcFood(f,'cake',x+w*.53,shelves[1]-2,1.32+u*.14,{label:true});
    }});
    wcCalendar(k,day.day,day.n,414,326,1.26);
    return;
  }
  paperBg(k,{gutter:true});
  wcBloom(k,306,330,240,218,day.wash,.43,121);
  wcBloom(k,949,346,250,182,day.wash,.42,122);
  if(saturday)figure(k,'k',475,535,.78,{expression:'suspicious'});
  wcCalendar(k,day.day,day.n,saturday?253:321,313,saturday?1.46:1.7);
  vignette(k,saturday?249:321,498,120);
  const x=938,y=372;
  wcBloom(k,x,y+57,243,71,'#a39186',.49,126);
  k.ellipse(x,y+31,235,70,'#e8dfc8');
  k.ellipse(x,y+24,222,62,'#f6edd7');
  pencilLine(k,[[716,403],[757,439],[872,463],[1003,461],[1137,426]],{color:'#958c78',width:2});
  const gone=k.p(day.at+(saturday?1.55:2.45),day.at+(saturday?2.33:3.1),'inOut');
  for(let i=0;i<day.n;i++){
    const xx=x+(i-(day.n-1)/2)*(day.n>4?65:89), yy=y+12+(i%2)*24;
    wcBloom(k,xx,yy,31,9,'#bcaa93',.31,130+i);
    const remove=k.clamp(gone*1.33-i*.065);
    k.layer({alpha:1-remove,y:-22*remove},()=>wcFood(k,day.food,xx,yy+Math.sin(u*2+i)*2,day.n>4?1.07:1.57,{seed:135+i}));
  }
  wcLabel(k,1042,439,1.1);
  if(saturday&&gone>.30){
    const a=k.clamp((gone-.3)*2);
    k.layer({alpha:a},()=>letter(k,'Not even a stem.',937,526,{size:41,fill:rose}));
  }
}

function clock(k){
  k.rr(267,179,142,67,9,'#45465e');
  wcBloom(k,334,215,94,63,'#a7868c',.34,184);
  pencilRect(k,271,183,134,59,{color:'#d0a099',alpha:.47});
  letter(k,'3:00 AM',338,221,{size:30,fill:'#ffda9f',italic:false,...scenery});
}

function midnight(k){
  const u=k.p(56,66,'inOut'), lit=k.t>=66, freeze=k.on(59,66);
  const aspect=k.p(56,57.35,'inOut')*(1-k.p(68,70,'inOut'));
  const warm=k.p(66,66.56,'out');
  const poseX=695,poseY=609;
  const beam=()=>{
    k.poly([[891,166],[1304,313],[1304,632],[464,585],[818,202]],
      k.lin(629,434,1137,409,'#fcb56500','#f0b96c60','#ffe3a572'));
    wcBloom(k,855,364,431,221,'#f3bd76',.52,191);
  };
  kitchen(k,{dark:!lit});
  const tableau=()=>{
    k.stage3d({x:641+91*Math.sin(u*Math.PI*.81),y:358-17*u,
      z:18+143*u,lens:1000,roll:-4+8*u,focus:990},[
      {z:1330,draw(){clock(k)}},
      {z:1170,draw(){beam();wcFridge(k,887,124,293,469,{open:true,labels:false,contents(f,{x,w,shelves}){
        wcFood(f,'crumbs',x+w*.51,shelves[1]-2,1.2,{seed:214});
      }})}},
      {z:1000,draw(){
        const taking=k.p(56,59,'inOut');
        figure(k,'m',poseX,poseY,1.38,{expression:lit?'guilty':'hungry',pose:lit?'hold':'bite',
          prop(f,x,y){wcFood(f,'cake',x-17+(1-taking)*22,y+23+(1-taking)*35,.58,{slice:true})}});
      }},
      {z:885,draw(){
        if(!lit){
          for(let i=0;i<5;i++)wcFood(k,'crumbs',713+k.rnd(i,27)*151,273+k.rnd(i,28)*73,.40+k.rnd(i,29)*.33,{seed:220+i});
          k.layer({x:849,y:332,rot:17},()=>wcLabel(k,0,0,.95));
        }
      }}
    ]);
  };
  if(freeze)k.atTime(59.0,tableau);else tableau();
  if(k.t>=64.8){
    k.rr(374,358,26,42,4,lit?'#e3d4b6':'#9a8b9a');
    k.rr(382,366+(lit?10:0),9,14,2,'#fbecce');
    figure(k,'k',241,591,1.24,{pose:'switch',expression:lit?'suspicious':'proud'});
  }
  if(lit)wcBloom(k,314,302,492,362,'#ffe5aa',.31*warm,232);
  if(aspect>0)k.letterbox(k.mix(16/9,2.39,aspect),'#27263b');
}

function bake(k){
  kitchen(k);
  wcBloom(k,686,411,440,260,'#e4b480',.42,239);
  if(k.t<76){
    figure(k,'m',615,647,1.58,{apron:true,expression:'proud',pose:'whisk',prop(f,x,y){
      pencilLine(f,[[x-5,y-3],[x+14,y+33],[x+22,y+50]],{width:4,alpha:.85,color:'#867468'});
      for(let j=0;j<3;j++)pencilLine(f,[[x+13,y+31],[x+13+j*5,y+45],[x+22,y+51]],{width:1,alpha:.64});
    }});
  }else{
    figure(k,'m',627,617,1.41,{apron:true,expression:'proud',pose:'hold'});
  }
  wcBloom(k,662,551,524,49,'#966f63',.62,240);
  k.poly([[248,500],[1035,497],[1106,565],[199,565]],'#ce9b79');
  k.poly([[199,565],[1106,565],[1091,591],[212,593]],'#a77765');
  wcBloom(k,606,533,388,42,'#f2c992',.70,241);
  if(k.t<76){
    k.ellipse(746,540,103,15,'#a77968');
    k.poly([[643,488],[848,488],[805,544],[694,544]],'#a2a996');
    k.ellipse(746,489,103,22,'#797f78');
    k.ellipse(746,491,90,13,'#f6e2b6');
    for(let i=0;i<13;i++){
      const x=715+k.rnd(i,8)*111+Math.sin(k.t*2+i)*7,y=483-k.rnd(i,9)*81;
      k.circle(x,y,1.5+k.rnd(i,10)*2.6,'#fff6de');
    }
    k.rr(343,424,95,103,7,'#e2c38f');
    wcBloom(k,371,473,28,48,'#fff1cd',.81,245);
    letter(k,'FLOUR',389,483,{size:20,...scenery});
  }else{
    wcFood(k,'cake',691,535,1.43,{label:true});
    for(let i=0;i<3;i++){
      const a=3+i*4,x=656+i*30+Math.sin(k.t*3+i)*8;
      pencilLine(k,[[x,406],[x+a,388],[x-3,369]],{color:'#aa816f',alpha:.30,width:2});
    }
  }
}

function sharing(k){
  paperBg(k);
  wcBloom(k,640,339,475,277,'#d5ad8d',.59,255);
  wcBloom(k,1013,348,227,203,'#a3ae8f',.43,260);
  figure(k,'m',408,575,1.19,{pose:'hold',expression:'proud',apron:true});
  figure(k,'k',868,575,1.19,{pose:'hold',expression:'forgiving',flip:true});
  wcBloom(k,644,554,443,54,'#a47164',.66,259);
  k.ellipse(646,517,397,66,'#ddb48e');
  wcBloom(k,626,512,369,60,'#f5d4a9',.67,267);
  for(const x of [454,834]){
    k.ellipse(x,524,81,21,'#eae3cd');
    wcFood(k,'cake',x,521,.93,{slice:true});
  }
  if(k.t>=82){
    k.rr(567,472,154,47,3,'#edd19b');
    letter(k,'Kyle & Matthew',644,503,{size:23,...scenery});
  }else wcLabel(k,644,503,1);
}

function credits(k){
  paperBg(k,{gutter:true});
  wcBloom(k,319,339,226,220,'#bd9b85',.44,275);
  wcBloom(k,952,350,217,203,'#b5ad83',.43,277);
  letter(k,'In this story',322,196,{size:47,fill:rose});
  letter(k,'Matthew · the roommate',322,282,{size:36});
  letter(k,'Kyle · the label maker',322,339,{size:36});
  vignette(k,322,477,285);
  letter(k,'A RizzTV Original',951,209,{size:49});
  letter(k,'Written and painted for the screen',951,271,{size:28});
  const foods=['yogurt','pickle','dumpling','strawberry','cheese','grape'];
  foods.forEach((food,i)=>{
    const a=i*Math.PI/3;
    wcFood(k,food,951+Math.cos(a)*149,431+Math.sin(a)*87+Math.sin(k.t*1.7+i)*3,.81,{seed:291+i});
  });
  wcFood(k,'cake',953,442,1.08);
}

function stinger(k){
  if(k.t>=94.7){
    wcBookCover(k,k.p(94.7,96,'out')*.18);
    return;
  }
  paperBg(k);
  wcBloom(k,640,385,490,230,'#e7bf86',.58,298);
  letter(k,'The next morning…',640,186,{size:52,fill:rose});
  k.cam({x:640,y:365,zoom:1+.09*k.p(91,94.7,'inOut')},()=>{
    wcFood(k,'cake',641,464,2.55,{bite:true});
    wcFood(k,'crumbs',806,449,.61,{seed:315});
    pencilCircle(k,789,332,43,{color:'#b66969',alpha:.47,width:1.6});
    k.rr(567,503,154,43,4,'#edd19b');
    letter(k,'Kyle & Matthew',644,531,{size:23,...scenery});
  });
}

const turns=[6,14,...week.map(d=>d.at),70,84,91,94.7];
const lullaby={bpm:90,beatsPerChord:3,chords:'C Am F G',
  parts:[{voice:'piano',pattern:'x...........',mode:'root',octave:3,length:6,gain:.31},
    {voice:'marimba',pattern:'....x...x...',mode:'arp',octave:4,length:3,gain:.20}],
  melody:[{voice:'bell',notes:'E5:4 G5:4 E5:4 C5:8 -:4 F5:4 E5:4 D5:4 G4:8 -:4',loop:true,gain:.26}]
};

export default defineFilm({
  id:'hungry-roommate',title,tagline,seconds:96,
  cast:{m:W.cast.m,k:W.cast.k},ads:[],editorial:{mode:'fiction'},lines,
  draw(k){
    k.captionStyle={y:652,size:30,fill:'#3b3026',accent:'#9e4747',bg:'#f7f1e3eb'};
    if(k.t<6)wcBookCover(k,k.p(0,6,'inOut'));
    else if(k.t<14)titlePage(k);
    else if(k.t<22)labels(k);
    else if(k.t<26)shelfInsert(k);
    else if(k.t<56)weekPage(k,week.findLast(d=>k.t>=d.at));
    else if(k.t<70)midnight(k);
    else if(k.t<79)bake(k);
    else if(k.t<84)sharing(k);
    else if(k.t<91)credits(k);
    else stinger(k);
    for(const at of turns)pageTurn(k,at,at===94.7?.64:.84);
  },
  sound(s){
    s.music(lullaby,{from:0,to:26,gain:.43,fadeOut:.8});
    s.music({bpm:108,beatsPerChord:3,chords:'Am Dm F E',
      parts:[{voice:'pluck',pattern:'x...x...x...',mode:'arp',octave:3,gain:.37,length:3}],
      melody:[{voice:'marimba',notes:'A4:3 -:1 C5:4 B4:4 F4:4 -:4 E5:4',loop:true,gain:.26}]
    },{from:25.6,to:56,gain:.36,fadeIn:.55,fadeOut:.4});
    s.bed('amb_kitchen_room',53,70,.17);
    s.music({bpm:60,beatsPerChord:3,chords:'Am Dm Am G',
      parts:[{voice:'strings',pattern:'x...........',mode:'chord',octave:3,gain:.47,length:12},
        {voice:'bell',pattern:'x...x...x...',mode:'root',octave:5,gain:.14}],
      drums:{wood:'x...'},drumGain:.18
    },{from:55.75,to:66.4,gain:.36,fadeIn:.5,fadeOut:.4});
    s.music({...lullaby,chords:'F C G C',
      melody:[{voice:'piano',notes:'A4:4 C5:4 F5:4 E5:8 C5:4 D5:4 G5:4 D5:4 C5+E5:12',gain:.40,loop:true}]
    },{from:68.7,to:91.7,gain:.44,fadeIn:1,fadeOut:.8});
    s.music({bpm:90,chords:'C',melody:[
      {voice:'marimba',notes:'G5:3 -:1 E5:4 D5:2 C5:6 -:4 G4+C5:10',gain:.61},
      {voice:'strings',notes:'C4+E4:30',gain:.22}
    ]},{from:91,to:96,gain:.34,fadeOut:.28});
    for(const at of turns)s.q('paper_rustle',at-.31,{gain:.14,rate:1.12,to:at+.42});
    s.q('paper_rustle',17.2,{gain:.15,to:17.5});
    s.q('fridge_door',22,{gain:.23});
    s.q('fridge_door',56,{gain:.28,rate:.85});
    s.q('light_switch',66,{gain:.27});
    s.q('cup_set_down',72.5,{gain:.17});
    s.q('microwave_ding',76,{gain:.12,rate:1.25});
    s.q('plate_clink',79.05,{gain:.17});
    s.q('book_drop',94.75,{gain:.15,rate:1.18});
  }
});
