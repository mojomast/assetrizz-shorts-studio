// NIGHT MAIL — the guiding star and the last letter.
import {art,draw} from '../kit.mjs';
import {normalizeVectorArt} from '../../vector-art.mjs';

const {R,D,C,G,V,O,T,line}=draw;
const paper='#fffad9', foil='#ffd77a', copper='#e68c45', ink='#091034', mint='#87f9dc';
const path=(d,fill,o={})=>D(d,{fill,...o});
const at=(x,y,opts={})=>({transform:{x,y},...opts});
const pulse=(speed,amplitude,phase=0)=>({type:'pulse',speed,amplitude,phase});

// Hand-cut display capitals, including the pinstripe on the heavy stem.
// Each word has a 150-unit cap height. Split the two words so the flourishes
// and the narrow spacing can be preserved in the upright poster composition.
const night='M0 150V0H34L80 93V0H104V150H73L24 53V150Z '+
  'M121 0H157V150H121Z '+
  'M284 59H250V46Q250 25 229 25Q208 25 208 49V103Q208 128 230 128Q242 128 250 123V96H229V73H284V138Q262 153 229 153Q173 153 173 104V49Q173 -3 229 -3Q284 -3 284 47Z '+
  'M301 0H336V83H370V0H405V150H370V108H336V150H301Z '+
  'M418 0H526L518 28H486V150H451V28H418Z';
const mail='M0 150V0H41L66 75L91 0H130V150H96V53L65 140L33 53V150Z '+
  'M139 150L182 0H221L264 150H226L220 124H177L170 150Z M182 101H214L198 35Z '+
  'M274 0H310V150H274Z M328 0H364V122H424L416 150H328Z';
const nightRule='M15 8L81 139M139 9V141M190 114V40M318 9V141M468 37V141';
const mailRule='M16 9V141M113 9V141M206 9L240 141M292 9V141M346 9V130H407';

function capitals(d,rule,x){
  return G([
    path(d,ink,{...at(0,13),...line(ink,13)}),
    path(d,'#972639',{...at(0,11),...line('#972639',4)}),
    path(d,'#ee5031',{...at(0,7),...line('#ee5031',3)}),
    path(d,copper,{...at(0,4),...line(foil,1)}),
    path(d,V(0,0,0,150,paper,paper,'#ffe6a2',foil),line(paper,1.8)),
    D(rule,{...line(copper,1.65),opacity:.84}),
  ],at(x,246));
}

function starlight(){
  // A seeded, immutable star chart: seeking in the episode never moves a star.
  let seed=431;
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
  const items=[];
  for(let n=0;n<20;n++){
    let d='';
    for(let j=0;j<21;j++){
      const x=Math.floor(rnd()*1280),y=Math.floor(rnd()*680),s=rnd()<.08?2:1;
      d+=`M${x} ${y-s}L${x+s} ${y}L${x} ${y+s}L${x-s} ${y}Z `;
    }
    items.push(path(d,n%2?mint:paper,{opacity:.66+rnd()*.34,anim:{type:'flicker',speed:.18+rnd()*.22,phase:rnd()}}));
  }
  return items;
}

function guidingStar(){
  const rays=[];
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16,r=i%2?23:105;
    rays.push(`${Math.round(r*Math.cos(a))} ${Math.round(r*Math.sin(a))}`);
  }
  const needle='M0 -84L10 -13L42 -41L17 -9L76 0L17 9L42 41L10 13L0 84L-10 13L-42 41L-17 9L-76 0L-17 -9L-42 -41L-10 -13Z';
  return G([
    C(0,0,219,O(0,0,219,'#fff6a1ce','#31dec76e','#28c6bf24','#28c6bf00'),{anim:pulse(.33,10)}),
    C(0,0,72,'none',line('#ffd77a91',1.4)),C(0,0,66,'none',line('#ffd77a91',.8)),
    path('M'+rays.join('L')+'Z','#ffd77a56',{anim:{type:'spin',speed:.05}}),
    G([
      path(needle,foil,line(paper,1.4)),
      path('M0 -82V0L10 -13Z M74 0H0L17 9Z M0 82V0L-10 13Z M-74 0H0L-17 -9Z',copper),
      path('M0 -40L8 -8L36 0L8 8L0 40L-8 8L-36 0L-8 -8Z',paper),
    ],{anim:pulse(.43,6)}),
    C(0,0,57,O(0,0,57,paper,'#fffad980','#fffad900'),{anim:pulse(.5,35)}),
  ],at(640,143));
}

function horizon(side){
  // Reflection symmetry gives the clouds the silhouette of a pair of wings.
  return G([
    D('M0 425Q139 608 478 573Q221 583 0 448',line('#ffd77a91',1.3)),
    path('M60 535L175 487L66 540Z M34 93L276 21L40 97Z M369 116L486 51L376 119Z','#fffad980',{anim:{type:'shine',speed:.29,amplitude:8,phase:side>0?0:.5}}),
    path('M-20 402Q21 431 42 504Q85 507 107 565Q150 556 174 609Q208 596 249 639Q317 620 359 671L640 705V730H-20Z',V(0,429,0,728,'#ff9a73','#854976','#233563')),
    path('M-20 439Q23 456 38 531Q81 522 112 589Q145 575 179 626Q204 614 247 648Q307 630 351 682Q447 715 640 712V740H-20Z',V(0,460,0,728,'#684e7f','#29386e',ink)),
    path('M-20 532Q42 539 75 622Q136 602 165 657Q230 645 275 698Q335 683 415 730H-20Z',ink),
    path('M272 607Q379 615 421 602Q399 615 272 607Z M335 656Q397 650 418 657Q429 633 453 643Q468 637 474 650L532 656Z M47 389L147 397L82 398Z','#ffe6a2',{opacity:.6,anim:{type:'shine',speed:.08,amplitude:16}}),
    path('M34 121Q252 194 556 144Q310 213 74 143Z M75 159Q287 202 450 172Q305 216 104 178Z M124 192Q258 211 378 194Q282 218 154 207Z',V(48,0,514,0,copper,foil,paper)),
    D('M65 117Q254 177 497 146M174 218Q279 229 318 216',line(foil,1.3)),
    path('M0 392Q92 520 310 470Q94 528 0 407Z M148 492Q203 497 315 480Q203 505 148 492Z',foil),
    path('M286 476L305 471L321 476L305 481Z',foil),
  ],{transform:{x:side>0?0:1280,scaleX:side}});
}

function letter(){
  return G([
    C(0,0,110,O(0,0,110,'#ff9a7399','#ff9a7300')),
    ...[-1,1].map(side=>path('M38 -18Q111 -20 167 -30L151 -17L38 -10Z M38 -6L135 -10L120 0L38 3Z M38 7H106L90 17L38 15Z',foil,{transform:{scaleX:side}})),
    R(-43,-26,86,52,paper,line(ink,4)),
    path('M-43 26L0 -8L43 26Z','#ffe6a2',line(copper,1.4)),
    path('M-43 -26L0 7L43 -26Z',paper,line(copper,2.5)),
    C(0,4,13,'#972639'),C(0,2,12,'#ee5031'),
    path('M0 -6L2 0L8 0L3 4L5 10L0 6L-5 10L-3 4L-8 0L-2 0Z',foil),
  ],at(640,575,{anim:{type:'float',speed:.29,amplitude:5}}));
}

export function title(){
  const items=[
    R(0,0,1280,720,V(0,0,0,720,ink,'#153771',ink,'#123566','#21a3ac','#ff9a73')),
    C(640,910,452,O(640,910,452,'#ff9a73','#ff9a73','#ffe6a2','#28c6bf00')),
    path('M-50 88C226 159 289 6 694 93Q883 147 1024 -45H0Z',V(0,0,0,132,'#28c6bf00','#28c6bf24','#28c6bfba'),{anim:{type:'float',speed:.12,amplitude:9}}),
    path('M740 -20Q1228 25 1310 324V-20Z',V(1273,0,1147,114,'#28c6bf00','#28c6bf24','#28c6bfba'),{anim:{type:'float',speed:.16,amplitude:13}}),
    D('M0 5Q165 128 531 36Q839 -40 1100 0M774 -13Q1142 0 1280 259',line('#87f9dc80',1.3)),
    ...starlight(),horizon(1),horizon(-1),guidingStar(),letter(),
    capitals(night,nightRule,134),capitals(mail,mailRule,722),
    path('M296 435Q640 420 984 435L967 472L984 511Q640 526 296 511L313 472Z',ink,{...line(foil,1.8),opacity:.93}),
    T('The Last Address',640,493,63,paper,{font:'serif',maxWidth:578}),
  ];
  for(const [i,[x,y,r]] of [[128,69,13],[341,103,7],[455,68,9],[770,117,6],[900,53,12],[1111,94,6],[1207,180,12],[224,246,14],[641,247,10],[799,392,8],[1109,368,15],[78,353,14],[231,546,7],[398,626,13],[569,670,9],[677,318,9],[903,606,8],[1069,553,10],[1175,435,7]].entries()){
    items.push(path('M0 -15Q1 -1 11 0Q1 1 0 15Q-1 1 -11 0Q-1 -1 0 -15Z',i%3?paper:mint,{transform:{x,y,scale:r/11},anim:pulse(.27+(i%5)*.08,58,i/20)}));
  }
  return normalizeVectorArt(art(1280,720,items));
}
