/** Pigments and paper for the laundry prints. */
export const ink={paper:'#f2e6cf',mist:'#e2cda6',sumi:'#1a1815',navy:'#1b365d',blue:'#284b7a',red:'#c93b2b',gold:'#d49b38'};

const {paper,mist,sumi,navy,blue,red,gold}=ink;
const edge={stroke:sumi,width:4};
const type={font:'GFS Baskerville',weight:700,fill:sumi};
const tiny={small:true,quiet:true};
const paths=new Map();
function cut(k,d,fill,stroke,width=3){
  if(!paths.has(d))paths.set(d,new Path2D(d));
  const c=k.ctx,p=paths.get(d);
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(stroke){
    c.save();c.strokeStyle=stroke;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke(p);c.restore();
  }
}

/** Lay down a warm washi print ground with a double keyline. */
export function washi(k){
  k.bg(paper);
  k.rect(19,19,1242,682,null,{stroke:'#94765b',width:2});
  k.rect(26,26,1228,668,null,{stroke:'#94765b66',width:1});
}

/** Overprint fine paper fibres and curving woodgrain without filtering the frame. */
export function grain(k){
  const c=k.ctx;
  c.save();
  c.lineWidth=1;
  for(const [n,color] of [[0,'#63462618'],[1,'#fff7df43']]){
    c.strokeStyle=color;
    c.beginPath();
    for(let i=n;i<670;i+=2){
      const x=(i*821+137)%1279,y=(i*389+17)%719,l=2+i%13;
      c.moveTo(x,y);c.quadraticCurveTo(x+l/2,y+i%5-2,x+l,y+1);
    }
    for(let i=n;i<28;i+=2){
      const y=i*27+3;
      c.moveTo(28,y);c.bezierCurveTo(334,y+10,650,y-8,934,y-2);c.quadraticCurveTo(1102,y+4,1250,y);
    }
    c.stroke();
  }
  c.restore();
}

/** Print a vermilion vertical seal cut with an abstract laundry monogram. */
export function hanko(k,x,y,scale=1){
  k.layer({x,y,scale,rot:-2},()=>{
    k.poly([[0,1],[47,0],[51,77],[2,81]],red);
    k.rect(6,6,38,67,null,{stroke:paper,width:2});
    cut(k,'M14 15 H35 M24 13 V37 M13 26 H36 M16 34 L24 41 L35 33 M13 51 H36 L32 65 H18 Z M18 56 Q22 52 25 56 T33 56',null,paper,2.5);
    k.line([[3,12],[4,34]],paper,1);
    k.line([[37,76],[47,75]],paper,1);
  });
}

/** Set English lettering into a ruled, ochre-registered print cartouche. */
export function cartouche(k,x,y,w,h,heading,rows,{size=56}={}){
  k.layer({x,y},()=>{
    k.rect(-w/2+8,7,w,h,gold);
    k.rect(-w/2,0,w,h,paper,edge);
    k.rect(-w/2+9,9,w-18,h-18,null,{stroke:red,width:1.5});
    k.text(heading,0,37,{...type,size:19,fill:navy,tracking:3,max:w-48});
    k.line([[-w/2+28,50],[w/2-28,50]],red,1.5);
    rows.forEach((row,i)=>k.text(row,0,58+(h-59)*(i+1)/(rows.length+1)+size*.33,{...type,size,max:w-56}));
  });
}

/** Backdrop of a vermilion sun, distant peak, ploughed sea and long mist bands. */
export function bay(k,{sun=1010,drift=0}={}){
  k.circle(sun,190,94,red);
  cut(k,'M667 531 Q807 470 905 326 Q947 380 1002 399 Q1054 446 1185 514 Z',blue,navy,3);
  cut(k,'M845 406 Q879 369 905 326 Q934 368 965 381 L949 380 L956 400 L929 386 L922 402 L913 375 L889 399 L886 387 Z',paper);
  cut(k,'M25 493 Q370 452 602 502 T1255 478 V694 H25 Z',mist);
  for(let i=0;i<7;i++){
    k.layer({x:drift*(i%2?.6:1),y:i*13},()=>{
      cut(k,'M-80 511 Q172 477 383 510 T794 517 Q1022 497 1360 514',null,i%2?navy:blue,i%2?1.4:2.4);
    });
  }
  for(const [x,y,sx] of [[132,395,1.3],[823,281,1],[815,454,1.5]]){
    k.layer({x:x+drift,y,sx},()=>cut(k,'M-65 0 H134 Q158 0 164 9 H286 Q306 9 316 17 H38 Q14 17 0 9 H-91 Z',paper,'#93785b88',1.2));
  }
}

const crest='M-90 640 C63 659 119 557 151 438 C189 300 212 151 343 79 C467 10 602 28 686 119 C728 163 749 218 725 266 C726 210 682 175 625 175 C550 174 505 226 522 303 C546 410 664 491 783 531 C883 565 965 551 1101 592 L1110 727 H-90 Z';
const foam='M154 428 C180 301 212 152 340 79 C463 9 595 27 684 114 C731 157 756 221 725 266 C736 202 682 181 651 180 C685 198 702 221 692 248 C677 218 651 210 623 211 C647 224 658 250 642 271 C635 242 612 239 590 242 C603 254 604 279 585 296 C589 270 564 258 555 273 C542 290 563 317 551 331 C536 325 513 312 507 286 C487 210 533 145 603 143 C583 122 548 117 520 123 C487 135 484 169 458 165 C462 142 473 117 489 108 C444 109 417 137 399 166 C382 189 360 187 354 182 C374 162 375 146 386 129 C346 139 307 178 283 227 C256 277 240 315 218 342 C232 301 240 270 241 252 C204 307 197 383 154 428 Z';
const channels=[
  'M-69 667 C122 695 180 558 211 416 C244 264 287 185 364 138',
  'M-46 689 C133 729 222 620 253 449 C285 279 336 203 424 157',
  'M113 716 C247 694 287 591 311 463 C335 341 359 240 457 183',
  'M226 728 C325 681 355 609 373 495 C395 347 421 236 524 166',
  'M338 735 C423 667 433 574 446 486 C453 404 441 340 465 269',
  'M452 733 C511 660 529 568 493 464 C471 402 471 346 480 310',
  'M608 736 C638 628 585 486 532 441 C643 558 731 594 929 609',
  'M723 739 C759 651 684 571 650 554 C780 631 941 610 1060 650'
];

/** Pull a curling indigo wave with hand-carved foam claws and flying spray. */
export function wave(k,{x=0,y=0,scale=1,sx=1,rot=0,phase=k.t}={}){
  k.layer({x,y,scale,sx,rot},()=>{
    cut(k,crest,navy,sumi,6);
    cut(k,'M-90 686 C113 722 202 567 222 404 C253 238 320 133 422 99 C332 210 308 329 293 463 C277 603 212 693 158 727 H-90 Z',blue);
    cut(k,'M441 143 C381 248 377 336 362 466 C349 588 312 685 255 727 H394 C472 629 486 528 457 446 C419 338 434 226 507 132 Z',blue);
    cut(k,'M512 327 C556 460 718 537 815 566 C874 585 963 580 1052 610 L1095 687 C947 641 872 676 777 645 C626 601 525 487 512 327 Z',blue);
    channels.forEach((d,i)=>cut(k,d,null,i%3===0?mist:'#899ab0',i%3===0?4:2));
    cut(k,foam,paper,sumi,4);
    cut(k,'M248 244 C331 88 479 48 593 83 Q651 107 687 155 M311 171 Q387 99 454 99 M543 133 Q605 104 640 154 M534 285 Q519 239 566 202',null,blue,2.4);
    for(let i=0;i<46;i++){
      const a=i*.084-.95,reach=24+(i*47)%110;
      const px=504+Math.cos(a)*(174+reach),py=243+Math.sin(a)*(73+reach)+Math.sin(phase*2+i)*4;
      k.ellipse(px,py,2+i%6,1.2+i%4,i%6===0?mist:paper,{stroke:navy,width:1.25});
    }
  });
}

/** Carry curling foreground wash across a horizontal block-print panel. */
export function wash(k,{y=574,phase=k.t}={}){
  k.layer({y},()=>{
    cut(k,'M-60 50 C92 71 152 -1 270 6 C351 11 387 61 460 42 C533 23 583 -33 688 -21 C816 -7 802 68 934 41 C1071 13 1131 -8 1340 27 V220 H-60 Z',navy,sumi,5);
    for(let i=0;i<5;i++){
      k.layer({x:Math.sin(i+phase)*16,y:i*15},()=>cut(k,'M-90 66 C111 81 163 10 277 19 C380 27 392 76 482 54 C579 30 612 -18 699 -7 C818 8 837 77 961 49 C1098 18 1161 14 1360 49',null,i%3?mist:paper,i%3?1.5:4));
    }
  });
}

/** Print the washhouse as a lacquered timber shrine opening onto the hills. */
export function shrine(k){
  washi(k);
  bay(k,{sun:1036});
  k.poly([[26,508],[1254,508],[1254,694],[26,694]],mist,edge);
  for(let i=0;i<7;i++){
    const y=514+i*i*4;
    k.line([[26,y],[1254,y]],'#8d7057',2);
    k.line([[38,y+3],[1238,y+3]],paper,1.5);
  }
  for(const x of [102,1178]){
    k.rect(x-21,132,42,403,red,edge);k.rect(x-11,155,8,348,gold);
    k.rect(x-34,513,68,27,navy,edge);
  }
  cut(k,'M25 79 Q115 108 174 85 Q515 101 625 56 Q764 103 1102 83 Q1190 104 1255 73 L1255 132 Q1113 155 985 138 H289 Q132 154 25 134 Z',navy,sumi,5);
  k.rect(62,143,1156,22,red,edge);
  k.rect(524,92,232,66,paper,edge);
  k.text('TIDE WASHHOUSE',640,133,{...type,size:21,tracking:1.4,max:204});
}

/** Draw the enamel washer and its opening door or churning porthole. */
export function washer(k,x,y,{scale=1,open=0,spin=0,water=0,load=0}={}){
  k.layer({x,y,scale},()=>{
    k.poly([[-187,-318],[-137,-355],[176,-355],[190,-318]],mist,edge);
    k.rect(-188,-318,376,328,paper,edge);
    k.rect(-175,-305,350,60,navy,edge);
    k.rect(-151,-292,112,34,mist,edge);
    k.text('SPIN',-95,-270,{...type,...tiny,size:18,tracking:3});
    k.circle(119,-275,21,gold,edge);
    k.layer({x:119,y:-275,rot:spin},()=>k.line([[0,-16],[0,-6]],sumi,3));
    k.circle(64,-275,6,water>0?red:mist,edge);
    k.circle(0,-119,112,mist,edge);
    k.circle(0,-119,92,navy,edge);
    k.layer({clip:[-88,-207,176,176,88]},()=>{
      k.layer({x:0,y:-119,rot:spin},()=>{
        for(let i=0;i<20;i++)k.layer({rot:i*18},()=>k.ellipse(0,-73,4,9,mist));
        if(load>0){
          sheet(k,5,32,{scale:.35,fold:1,rot:20});
          sock(k,-27,6,{scale:.33,rot:32});
          if(load>1)sock(k,23,-29,{scale:.28,rot:185,left:false});
        }
      });
      if(water>0)wash(k,{y:-119-40*water,phase:k.t});
    });
    if(open>0){
      k.ellipse(-94-73*open,-119,108-49*open,108,mist,edge);
      k.ellipse(-94-73*open,-119,84-38*open,84,blue,edge);
      k.ellipse(-94-73*open,-119,71-31*open,72,navy);
    }else{
      k.arc(0,-119,102,227,323,{stroke:paper,width:5});
      k.rect(94,-130,15,28,red,edge);
    }
    for(const px of [-138,104])k.rect(px,9,35,18,sumi);
  });
}

/** Cut a crimson sock; an ochre darn distinguishes the lost left one. */
export function sock(k,x,y,{scale=1,rot=0,left=true}={}){
  k.layer({x,y,scale,rot,sx:left?1:-1},()=>{
    cut(k,'M-31 -64 L29 -61 L25 4 Q29 22 13 32 L-31 52 Q-60 59 -68 43 Q-77 26 -54 15 L-30 2 Z',red,sumi,5);
    cut(k,'M-30 -59 L26 -56 L26 -39 L-30 -41 Z',navy,sumi,2);
    cut(k,'M-28 -51 L24 -47 M-28 -44 L24 -40 M-49 14 Q-38 26 -36 46 M9 4 Q17 10 22 8',null,paper,2.5);
    if(left){
      k.poly([[-14,11],[4,13],[2,29],[-17,27]],gold,{stroke:sumi,width:2});
      k.line([[-12,14],[-2,26]],sumi,1.5);k.line([[0,16],[-13,24]],sumi,1.5);
    }
  });
}

/** Spread a fitted sheet with gathered corners, or fold it into a billowy bundle. */
export function sheet(k,x,y,{scale=1,rot=0,fold=0}={}){
  k.layer({x,y,scale,rot,sx:1-fold*.48,sy:1+fold*.39},()=>{
    cut(k,'M-173 -65 Q-155 -105 -88 -79 Q-20 -100 40 -80 Q116 -103 172 -72 Q142 -42 172 57 Q179 92 126 87 Q43 63 -25 86 Q-107 110 -169 75 Q-180 57 -156 21 Q-148 -11 -173 -65 Z',paper,sumi,5);
    cut(k,'M-147 -56 Q-102 -33 -73 -5 Q-23 38 40 14 Q101 -10 152 52 Q102 34 55 54 Q-1 78 -56 47 Q-94 21 -151 67 Q-132 27 -147 -56 Z',mist);
    cut(k,'M-161 -65 Q-104 -83 -65 -59 Q-26 -43 12 -61 Q92 -93 157 -67 M-156 75 Q-105 89 -54 74 M131 80 Q162 82 164 57 M-116 -59 Q-93 -71 -81 -52 M110 -59 Q144 -75 152 -58 M-112 71 Q-56 37 -17 54 Q38 77 92 39',null,blue,3);
    if(fold>.5)cut(k,'M-86 41 Q-46 13 -4 34 Q38 58 90 29 Q52 61 5 61 Q-45 53 -86 41 Z',navy,sumi,3);
  });
}

/** Print a loose pillowcase with an indigo cuff and an open hem. */
export function pillowcase(k,x,y,{scale=1,rot=0}={}){
  k.layer({x,y,scale,rot},()=>{
    cut(k,'M-64 -45 Q-19 -37 54 -47 Q66 -27 67 -7 L66 39 Q25 31 -58 49 Q-70 35 -66 11 Z',paper,sumi,4);
    cut(k,'M-63 -44 L-39 -41 Q-43 -1 -32 42 L-58 49 Q-69 32 -66 11 Z',blue,sumi,2.5);
    cut(k,'M-59 -35 Q-64 6 -54 39 M-49 -35 Q-53 9 -43 36',null,paper,2);
    cut(k,'M-22 -28 Q11 -18 42 -30 M-15 24 Q15 13 53 20 M-9 28 Q18 20 30 23',null,mist,3);
  });
}

/** Carve Matthew or Kyle in profile, with distinct hair, robe and pose. */
export function warrior(k,id,x,y,{scale=1,flip=false,pose='rest',rot=0}={}){
  const m=id==='m',robe=m?navy:red,lining=m?blue:'#a92f28',face=m?'#dfb27a':'#d7a16a';
  k.layer({x,y,scale,sx:flip?-1:1,rot},()=>{
    k.ellipse(-5,-4,95,14,'#664c372d');
    cut(k,'M-53 -40 L-57 -11 Q-70 4 -53 6 H-10 Q-4 -4 -20 -13 L-23 -42 Z M35 -49 L41 -12 Q26 2 39 5 H83 Q92 -5 61 -16 L59 -53 Z',sumi,sumi,4);
    cut(k,'M-73 -190 L65 -197 Q68 -130 84 -40 Q42 -18 -2 -31 Q-52 -19 -91 -37 Q-67 -103 -73 -190 Z',robe,sumi,5);
    cut(k,'M-65 -164 Q-44 -125 -75 -41 M-30 -152 Q-23 -82 -41 -37 M15 -157 Q-4 -99 -9 -39 M47 -159 Q52 -96 66 -39',null,mist,2.4);
    cut(k,'M-39 -274 L25 -281 Q45 -250 74 -231 L61 -149 Q-4 -127 -77 -151 L-86 -225 Z',robe,sumi,5);
    cut(k,'M-41 -275 L16 -290 L34 -266 L-22 -192 L-49 -260 Z',paper,sumi,3);
    cut(k,'M-35 -274 L-18 -226 L21 -279 L39 -265 L-9 -205 L-65 -254 Z',lining,sumi,3);
    cut(k,'M-78 -162 Q-11 -147 63 -167 L60 -143 Q-5 -125 -76 -141 Z',gold,sumi,4);
    cut(k,'M-66 -151 Q1 -136 52 -155',null,sumi,1.5);
    cut(k,'M-52 -362 Q-78 -374 -69 -394 Q-63 -408 -46 -404 Q-21 -401 -27 -382 Q-21 -380 -12 -370 Z',sumi,sumi,4);
    cut(k,m?'M-40 -371 Q1 -385 30 -353 L37 -333 L54 -316 L38 -307 L39 -291 Q33 -276 11 -276 L7 -262 L-28 -263 L-25 -286 Q-64 -301 -64 -327 Q-62 -353 -40 -371 Z':'M-41 -367 Q-3 -389 26 -354 Q36 -342 38 -329 Q39 -322 54 -313 L42 -304 Q46 -281 27 -271 Q14 -264 4 -267 L4 -255 L-29 -266 L-25 -283 Q-58 -291 -65 -325 Q-65 -351 -41 -367 Z',face,sumi,4.5);
    cut(k,'M-54 -311 Q-79 -324 -58 -355 Q-38 -385 3 -373 Q24 -371 30 -351 Q6 -365 -10 -349 Q-13 -323 -23 -316 Q-39 -339 -43 -313 L-29 -293 Q-44 -291 -54 -311 Z',sumi);
    cut(k,'M-44 -354 Q-20 -370 4 -365 M-52 -344 Q-34 -358 -17 -357',null,mist,1.2);
    cut(k,m?'M-56 -342 Q-18 -353 36 -344 L37 -333 Q-9 -341 -59 -327 Z':'M-59 -333 Q-23 -347 35 -337 L39 -328 Q-8 -334 -58 -321 Z',m?red:navy,sumi,2);
    cut(k,'M7 -330 L29 -327 M16 -319 Q23 -323 30 -319 M15 -293 Q24 -289 35 -295 M-23 -317 Q-33 -332 -37 -319 Q-39 -312 -30 -309',null,sumi,2.7);
    if(m)cut(k,'M-2 -326 L28 -327 L32 -311 L8 -309 Z M32 -322 L39 -323',null,sumi,2.8);
    else cut(k,'M7 -289 Q23 -280 39 -296 Q38 -280 27 -274 Q13 -268 6 -279 Z',sumi);
    const arm=pose==='reach'?-45:pose==='brace'?-74:pose==='lift'?-105:6;
    k.layer({x:24,y:-225,rot:arm},()=>{
      cut(k,'M-22 -20 Q4 -26 25 -6 Q46 26 57 68 Q23 95 -12 82 Q-28 33 -22 -20 Z',lining,sumi,4);
      cut(k,'M-12 3 Q1 38 3 70 M3 0 Q23 39 23 73 M25 20 Q38 44 44 68',null,mist,2);
      cut(k,'M19 76 Q37 68 50 69 L59 82 Q62 95 51 96 L44 90 Q38 103 28 99 Q22 94 19 76 Z',face,sumi,3);
    });
    const c=k.ctx;c.save();
    c.globalAlpha=.84;
    for(let i=0;i<3;i++){
      const a=-54+16*i,b=-198+9*i;
      if(m)k.arc(a,b,11,234,486,{stroke:mist,width:1.7});
      else k.poly([[a,b-7],[a+7,b],[a,b+7],[a-7,b]],null,{stroke:mist,width:1.6});
    }
    c.restore();
  });
}
