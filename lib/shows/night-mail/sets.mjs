// NIGHT MAIL • The flying post. Shared brasswork, enamel and a winged wax seal.
import {draw,art,fx} from '../kit.mjs';

const {R,RR,C,E,D,G,V,O,line}=draw;
const ink='#17192d', coal='#2d2030', brass='#ce8344', gilt='#ffd685', cream='#fff3c4';
const red='#b73534', jade='#25646a', mint='#98f4dc';
const scene=items=>art(1280,720,items);
const n=(count,f)=>Array.from({length:count},(_,i)=>f(i));
const repeat=(count,f)=>n(count,f).join(' ');
const round=Math.round;
// Keep compound paths in the renderer's canonical absolute, space-delimited form.
const path=(d,fill,o={})=>D(d.replace(/([MLHVQCZ])/g,' $1 ').trim().replace(/\s+/g,' '),{fill,...o});
const pen=(d,c,w=2,o={})=>path(d,'none',{...line(c,w),...o});
const at=(x,y,scale=1)=>({transform:{x,y,scaleX:scale,scaleY:scale}});
const anim=(type,speed,amplitude=0,phase=0)=>({anim:{type,speed,amplitude,phase}});
const sides=f=>[0,1].map(i=>G(f(i),{transform:{x:i*1280,scaleX:i?-1:1}}));
const box=(x,y,w,h)=>`M${x} ${y}H${x+w}V${y+h}H${x}Z`;
const dot=(x,y)=>`M${x} ${y}H${x+.1}`;
const glint=(x,y,r)=>`M${x} ${y-r*2}Q${x+1} ${y-1} ${x+r} ${y}Q${x+1} ${y+1} ${x} ${y+2*r}Q${x-1} ${y+1} ${x-r} ${y}Q${x-1} ${y-1} ${x} ${y-r*2}Z`;
const gold=(y,h)=>V(0,y,0,y+h,'#793d2d',brass,gilt,'#de984e','#80402d');
const bronze=(x,w)=>V(x,0,x+w,0,'#6c342e',brass,gilt,brass,'#753930','#482331','#ce8344');
const halo=(x,y,r,o={})=>C(x,y,r,O(x,y,r,'#ffea94bd','#ffac473c','#ff922e00'),o);
const vignette=()=>R(0,0,1280,720,O(640,317,755,'#11112600','#11112600','#100d238c'));
const studs=(pts,r=4)=>{
  const row=pts.map(([x,y])=>dot(x,y)).join(' ');
  return [pen(row,ink,2*r+2),pen(row,brass,r*2),pen(row,gilt,r,{...at(-1,-1.5)})];
};

function seal(x,y,s=1){
  return G([
    path('M-12 -9Q-38 -22 -79 -20L-72 -11H-43L-68 -8L-62 -1H-38L-56 2L-49 8L-18 12Z M12 -9Q38 -22 79 -20L72 -11H43L68 -8L62 -1H38L56 2L49 8L18 12Z',gold(-20,32),line(ink,2.5)),
    C(0,0,27,jade,line(ink,4)),C(0,0,25,'none',line(gilt,2)),
    RR(-18,-11,36,23,2,cream,line(coal,2)),
    pen('M-17 10L-5 0M17 10L5 0M-17 -10L0 3L17 -10','#9e4a35',1.8),
    C(0,3,4,red,line(coal,1))
  ],at(x,y,s));
}

// The sky moves independently of the cabin. Counter-rotate the child so its
// vertical float is lateral parallax, with no change in the cloud's opacity.
const drift=(items,speed,amp,phase)=>G([G(items,{transform:{rotate:-90},...anim('float',speed,amp,phase)})],{transform:{rotate:90}});
function stars(dawn=false){
  const dust=n(5,k=>pen(repeat(41,i=>{
    const x=12+(i*789+k*193+31*i*i)%1258;
    const y=39+(k*139+i*37+7*i*i)%300;
    return dot(x,y);
  }),k===1?cream:'#bccfff',1.45+k*.43,{opacity:dawn?.32:.86,...anim('flicker',.13+.078*k,0,.2*k)}));
  return [...dust,...[
    [[104,216,4],[350,157,7],[562,265,4],[721,110,4],[874,214,6],[1162,150,5]],
    [[49,299,5],[236,101,3],[472,235,5],[636,181,6],[779,250,4],[1036,305,3],[1206,277,7]]
  ].map((pts,i)=>path(pts.map(p=>glint(...p)).join(' '),i?mint:cream,{opacity:dawn?.44:.98,...anim('flicker',.33+i*.2,0,i*.37)}))];
}

function aurora(){
  const ribbon='M-64 262C186 117 258 289 466 195C641 115 495 56 822 -21';
  const fan='M445 254C665 120 787 355 977 177Q1084 72 1360 149';
  return [
    path('M-40 35C328 230 765 -186 1350 51V-80H-40Z',V(0,0,0,166,'#ffb09000','#ff9e9b80',cream),anim('float',.08,13)),
    G([
      path(ribbon+'V-185H-64Z',V(0,69,24,228,'#49ebb400','#44cba070','#75f7c8dc','#ceffe9')),
      path(ribbon+'C511 42 619 110 456 176C265 254 111 126 -64 262Z',mint,{opacity:.36}),
      pen(ribbon,mint,2,{opacity:.68}),
      path(repeat(18,i=>{
        const x=i*19+168,y=191+round(32*Math.sin((x-175)/96));
        return `M${x} ${y}L${x-18} ${y-76-i%5*23}L${x+4+i%3*5} ${y-4}Z`;
      }),mint,{opacity:.12,...anim('shine',.105,17)})
    ],anim('float',.087,12,.44)),
    G([
      path(fan+'V-72H853Q605 39 445 254Z',V(0,62,0,250,'#ffb09000','#ff9e9b80','#ff9e9bcb','#ffc796'),{opacity:.88}),
      path(fan+'Q1101 42 963 159C782 324 687 98 445 254Z','#ffd5ab',{opacity:.52}),
      path('M653 175Q755 146 857 74Q1006 -12 1380 115V-90H1143C815 -110 747 141 653 175Z',V(0,7,0,156,'#49ebb400','#64ffccaf',mint),{opacity:.84}),
      path(repeat(17,i=>{
        const x=613+20*i, y=209+round(29*Math.sin((x-642)/93));
        return `M${x} ${y}L${x+76} ${y-80-i%4*24}L${x+6+i%4*4} ${y-3}Z`;
      }),cream,{opacity:.1,...anim('shine',.12,14)}),
      pen(fan,cream,2,{opacity:.6})
    ],anim('float',.067,13,.88))
  ];
}

function weather(){
  return [
    drift([
      path('M-120 280Q-47 183 10 211Q23 139 128 167C150 114 222 132 232 145Q261 124 283 136C313 33 451 51 481 98Q518 82 548 119Q598 67 664 90C686 46 757 36 809 86Q893 67 904 133C962 100 1028 136 1030 172Q1087 107 1155 158Q1241 121 1276 215Q1362 178 1400 242V-25H-120Z',V(0,26,0,254,'#17162f','#3f285b','#9968ad')),
      path('M-120 245Q11 130 124 150Q148 92 248 98Q315 13 394 56Q524 30 537 94C590 30 700 18 769 40Q806 38 828 69Q955 27 989 99Q1080 72 1108 108C1201 79 1292 70 1400 142V-70H-120Z','#1d193e',{opacity:.66})
    ],.079,65,.15),
    C(760,180,240,O(760,180,240,'#cda1fc98','#cda1fc00'),anim('flicker',.46)),
    path('M801 80L734 146L737 153L702 185L734 172L726 192L728 197L676 263L722 195L721 193L726 181L690 192L731 151L725 142L760 111Z M700 181L674 169L640 191L673 166L705 177Z','#d9bbff',{opacity:.67,...anim('flicker',.56)})
  ];
}

function rain(){
  // Stagger each row and slope the entire sheet, including its direction of travel.
  return [G(n(7,k=>pen(repeat(46,i=>{
    const x=(k*153+i*269)%1540-765,y=(k*173+i*71+11*i*i)%920-552;
    return `M${x} ${y}V${y+10+(i%7)*5+k*4}`;
  }),'#dfccff',1.1+k*.16,{opacity:.24+k*.039,...anim('snow',1.4+.09*k,154,.14*k)})),{transform:{x:640,y:258,rotate:25}})];
}

function sky(mode){
  const storm=mode==='storm', dawn=mode==='dawn', northern=mode==='aurora';
  const hue=storm?['#1d153d','#533378','#8353a3','#cf9ab4']:
    dawn?['#545693','#c48cbc','#ffb797','#ffe8a8']:
    northern?['#11163d','#233760','#296280','#faaf9c']:['#0d1138','#272563','#35558e','#9a86bc'];
  return [
    R(0,0,1280,720,V(0,0,0,452,...hue)),
    ...(storm?weather():[
      ...(northern?aurora():[]),
      ...stars(dawn),
      ...(dawn?[
        C(973,298,295,O(973,298,295,'#fff2bcee','#ffd37800')),
        C(973,298,47,cream)
      ]:northern?[]:[
        C(939,177,170,O(939,177,170,'#ffdf9147','#efb6ee00')),
        path('M951 141C894 138 901 224 954 211Q977 205 983 184C949 212 913 164 951 141Z',cream),
        path(glint(957,166,6),gilt,anim('flicker',.31)),
        path('M463 195Q539 156 632 138Q521 166 463 195Z',V(460,195,632,138,cream,'#98f4dc00'),{opacity:.72,...anim('shine',.08,19)})
      ])
    ]),
    drift([
      path('M-120 400Q-26 330 82 376Q123 337 215 353Q265 310 378 360Q469 335 504 383C516 336 566 321 595 334Q625 320 645 338Q689 287 745 346Q835 307 931 367Q1051 327 1102 341Q1214 291 1277 348Q1340 325 1410 334V520H-120Z',dawn?cream:storm?'#765596':'#bca5e9',{opacity:dawn?.48:.27}),
      path('M57 319Q152 302 270 321Q181 314 57 319Z M402 306Q498 290 572 304Z M809 273Q923 252 1067 261Q991 262 809 273Z M838 279L946 268L891 277Z M1052 214Q1130 208 1204 218Z',cream,{opacity:storm?.09:.23})
    ],.052,65,.47)
  ];
}

function cloudbank(mode){
  const storm=mode==='storm', dawn=mode==='dawn';
  const front=storm?'#282044':dawn?'#c27ba2':'#303773';
  const lip=storm?'#9f74bd':dawn?'#ffefb4':'#bbcbff';
  return [drift([
    path('M-140 347Q-57 301 -14 322Q4 296 64 314C70 272 162 266 201 331Q247 323 273 379Q325 365 359 395Q404 367 490 399C506 362 573 356 598 387Q673 348 712 395Q730 378 761 390C786 353 827 357 849 372Q902 342 954 373Q963 340 1008 353C1023 310 1091 317 1109 346Q1168 290 1217 322Q1279 244 1356 332L1420 351V557H-140Z',V(0,295,0,459,lip,storm?'#614786':dawn?'#ffa689':'#6d79c1',front)),
    path('M37 327Q131 304 210 356Q278 355 276 396Q238 367 202 384Q152 335 37 327Z M524 397Q568 363 599 396Q569 387 524 397Z M964 374Q1032 328 1102 360L1145 331Q1120 358 1113 373Q1043 342 964 374Z',lip,{opacity:.56}),
    path('M-135 386Q16 319 61 359C108 305 188 362 193 390Q217 370 255 398C316 376 363 406 370 419Q429 414 473 432Q520 385 562 416Q664 386 726 424Q746 398 801 403Q877 365 915 422Q942 398 996 416Q1067 367 1102 391C1104 361 1166 336 1218 372Q1286 311 1410 365V552H-135Z',front,{opacity:.75}),
    path('M-100 374Q-3 359 41 372L-34 373Z M128 408Q265 391 357 423Q256 409 128 408Z M760 418Q840 399 902 414Z M1009 395Q1141 381 1202 393Q1150 389 1009 395Z',lip,{opacity:.34})
  ],.061,95,.23)];
}

// A pair of caged incandescent lights, fitted to the car's two windscreen ribs.
function carriageLight(x,phase){
  return G([
    path('M-27 18V-28Q0 -59 27 -28V18L0 54Z',coal,line(ink,3)),
    C(0,0,33,brass,line(ink,3)),C(0,0,29,ink),
    E(0,4,21,31,V(0,-26,0,33,'#fb8f34',cream,'#ffb338'),line(gilt,2)),
    path('M-25 -21L-18 -31H18L25 -21Z M-20 29H20L14 36H-14Z',brass,line(coal,3)),
    pen('M-11 -21Q-19 2 -10 29M11 -21Q19 2 10 29M-21 11H21',coal,2.4),
    pen('M-19 -26H15M-12 32H5',gilt,2),
    halo(0,4,157,anim('flicker',.29,0,phase)),
    E(0,4,52,53,O(0,4,53,'#fff8bcdb','#ff922e00')),
    path(glint(-4,-5,6),cream,{opacity:.8})
  ],at(x,131));
}

function dial(x,y,s,tilt=20,phase=0){
  return G([
    C(0,4,44,ink),C(0,0,42,gold(-43,87),line(ink,3)),C(0,0,34,cream,line(coal,4)),
    pen('M20 -18Q28 -11 28 2',red,5),
    pen(repeat(15,i=>{
      const a=(i-7)*.32, p=r=>`${round(Math.sin(a)*r)} ${-round(Math.cos(a)*r)}`;
      return `M${p(i%2?25:22)}L${p(29)}`;
    }),ink,2.2),
    RR(-11,13,22,6,2,coal),
    path('M-2 7L0 -28L2 7Z',red,{...line('#96282e',1),transform:{rotate:tilt},...anim('sway',.2+.14*phase,9,phase)}),
    C(0,0,4.5,ink),
    path('M-30 -6Q-19 -34 8 -29L-6 3L-28 10Z',cream,{opacity:.29})
  ],at(x,y,s));
}

function locomotive(){
  return [
    // Wisps duck out of sight behind the stack as they start their cycle.
    ...[0,.5].map(phase=>G([
      path('M-17 -2C-12 -20 13 -23 18 -6Q38 0 27 19Q10 30 -8 20C-28 23 -37 2 -17 -2Z','#e8efff',{opacity:.32})
    ],{...at(640,339),...anim('steam',.28,116,phase)})),
    path('M480 460L582 386Q640 343 698 386L800 460Z',V(523,0,757,0,'#522338',red,'#fa7951',red,'#522338'),line(ink,4)),
    pen('M509 440Q640 335 771 440M547 411Q640 339 733 411',coal,9),
    pen('M509 438Q640 333 771 438M547 409Q640 337 733 409',brass,5),
    pen('M580 395Q640 367 701 395M597 381Q640 365 683 381',gilt,2),
    path('M608 381L616 368V347L603 327V313H677V327L664 347V368L672 381Q640 386 608 381Z',bronze(604,72),line(ink,3)),
    path('M604 324H676L663 348H617Z M617 351H663V367H617Z',coal,line(ink,2)),
    pen('M608 317H670M623 372H653',gilt,3),
    pen('M557 377H514L455 439M723 377H766L825 439',ink,8),
    pen('M557 375H514L455 437M723 375H766L825 437',brass,3)
  ];
}

export function cockpit(mode='night'){
  const arch='M219 389L237 220C252 82 474 57 640 57C806 57 1028 82 1043 220L1061 389Q1064 437 1020 437H260Q216 437 219 389Z';
  const ports='M5 226Q11 148 152 133Q183 129 178 182L152 385Q148 412 112 403L28 383Q5 377 5 346Z M1275 226V346Q1275 377 1252 383L1168 403Q1132 412 1128 385L1102 182Q1097 129 1128 133Q1269 148 1275 226Z';
  const frames=arch+ports;
  const rivets=[[27,135],[94,106],[159,95],[263,106],[334,72],[434,46],[531,35],[202,209],[196,270],[189,328],[182,393],[98,423],[39,410]];
  const sill='M-10 395L155 432Q190 438 230 440L1050 440Q1090 438 1125 432L1290 395';
  return scene([
    ...sky(mode),...cloudbank(mode),...locomotive(),
    path('M114 112L148 100L-8 351V283Z M181 116L-8 409V391Z M327 59L463 27L195 331L203 223Z M470 20L505 16L204 375V351Z M946 26L1041 124L820 399Z M865 421L1049 148L1056 177Z M1280 156L1109 363L1098 272L1249 138Z',mode==='storm'?'#dfccff':mint,{opacity:.07}),
    ...(mode==='storm'?rain():[]),
    // The outside silhouette winds counter to all three apertures.
    path('M-20 -20V740H1300V-20Z'+frames,V(0,0,0,450,'#50152a',red,'#90273a','#581f33',red)),
    pen(frames,ink,39),pen(frames,brass,30),pen(frames,gilt,23),pen(frames,'#702e29',18),pen(frames,ink,10),
    path('M218 290Q224 190 254 162L226 214Z M1024 150Q1057 177 1063 283L1040 205Z M258 406Q407 424 636 414Q851 409 1004 403L1041 418H241Z',ink,{opacity:.24}),
    pen('M219 383L235 222Q244 149 333 109M490 65Q626 50 761 62M847 72Q1022 100 1040 208M1105 203L1102 178Q1097 129 1128 133Q1214 142 1245 171M21 183Q46 149 135 136',gilt,3),
    path('M-10 95Q87 38 220 66Q407 -31 640 11Q873 -31 1060 66Q1193 38 1290 95V-20H-10Z',coal,line(ink,5)),
    pen('M-10 105Q87 48 220 76Q341 15 478 12M802 12Q939 15 1060 76Q1193 48 1290 105',brass,3),
    pen('M0 34Q118 3 202 31L268 0M1280 34Q1162 3 1078 31L1012 0',ink,15),
    pen('M0 32Q118 1 202 29L268 -2M1280 32Q1162 1 1078 29L1012 -2','#702e29',8),
    pen('M220 0L210 96M1060 0L1070 96M209 160L179 430M1071 160L1101 430',ink,22),
    pen('M220 0L210 96M1060 0L1070 96M209 160L179 430M1071 160L1101 430',red,15),
    ...studs([...rivets,...rivets.map(([x,y])=>[1280-x,y])],4.7),
    seal(640,38,1.22),carriageLight(210,0),carriageLight(1070,.45),
    // Air lines, pressure gauges and the cast red boiler door under the glass.
    path(sill+'V720H-10Z',V(0,440,0,653,'#96282e','#521f33',coal),line(ink,4)),
    pen(sill,ink,24),pen(sill,brass,16),pen(sill,gilt,4,{...at(0,-4)}),
    R(0,644,1280,76,ink),
    pen('M0 686H1280M195 647L104 720M425 647L361 720M855 647L919 720M1085 647L1176 720',coal,4),
    path('M-12 438L230 476L289 648H-12Z M1292 438L1050 476L991 648H1292Z',ink,line(brass,3)),
    pen('M392 640V511Q392 480 426 480H594M888 640V511Q888 480 854 480H686M488 640V550Q488 520 511 520H767Q792 520 792 550V640',ink,24),
    pen('M392 640V511Q392 480 426 480H594M888 640V511Q888 480 854 480H686M488 640V550Q488 520 511 520H767Q792 520 792 550V640',brass,15),
    pen('M388 640V511Q388 476 426 476H594M884 640V511Q884 476 854 476H686M484 640V550Q484 517 511 517H767Q788 517 788 550V640',gilt,3),
    RR(519,457,242,199,62,red,line(ink,5)),RR(534,471,212,170,48,coal,line(brass,4)),
    path(repeat(6,i=>box(558+i*29,568,18,45)),V(0,568,0,613,'#96282e','#ff9d40',gilt),{...anim('flicker',.35),...line(ink,4)}),
    ...studs([[569,483],[711,483],[569,626],[711,626],[120,573],[1160,573],[454,598],[826,598]],5),
    dial(640,479,1.03,mode==='storm'?52:-24),dial(99,487,1.01,-47,.62),dial(1181,487,1.01,29,.38),
    ...sides(i=>[
      RR(157,489,68,33,13,coal,line(ink,3)),
      C(175,505,8,i?mint:gilt,anim('flicker',.45,0,i*.4)),C(203,505,8,i?red:mint),
      pen(repeat(3,j=>`M23 ${560+j*22}H85M154 ${560+j*22}H230`),coal,10),
      pen(repeat(3,j=>`M23 ${558+j*22}H85M154 ${558+j*22}H230`),brass,2)
    ]),
    vignette()
  ]);
}

// Islands seen through the lantern glass. Windmill on the near crag, a cluster
// of houses with chimneys and cypresses on the other. All the land floats.
function islet(x,y,s,mill){
  return G([
    path('M-98 -1L-59 -8L-18 -12L39 -7L93 -3L71 19L54 24L45 54L28 42L7 87L-8 73L-19 54L-31 63L-44 25L-62 37L-74 18Z M-67 49L-55 43L-58 60Z M34 61L45 66L34 86Z M-20 81L-7 90L-14 108Z','#1c2651'),
    path('M-98 -1L-62 14L-62 37L-74 18Z M-54 10L-36 19L-31 63Z M-19 54L1 13L7 87L-8 73Z M34 33L65 9L45 54Z M71 19L90 0L72 4Z','#3c578a'),
    path('M-98 -1Q-85 -10 -71 -6Q-44 -21 -21 -15Q-6 -21 22 -14Q43 -9 54 -10Q73 -16 93 -3Q64 6 40 3Q-3 18 -41 5Q-78 9 -98 -1Z',jade),
    path('M-92 -3Q-59 -13 -20 -12Q27 -16 88 -4Q31 -6 5 0Q-25 -7 -92 -3Z',mint,{opacity:.8}),
    path('M-72 -7Q-82 -30 -69 -46Q-56 -27 -66 -8L-60 -8Q-68 -38 -52 -69Q-37 -40 -53 -6Z M46 -6Q36 -19 47 -47Q61 -33 53 -7L59 -6Q55 -21 65 -32Q75 -17 64 -5Z M-43 -9V-36L-24 -51L-5 -36V-7Z M4 -8V-34L22 -50L39 -32V-6Z M26 -40V-57H33V-35Z','#1c2651'),
    path('M-49 -35L-25 -56L-1 -35L-26 -44Z M-3 -32L22 -55L44 -31L22 -44Z','#e97452'),
    path('M-35 -30H-29V-21H-35Z M-21 -30H-15V-21H-21Z M10 -28H17V-20H10Z M26 -28H32V-20H26Z M-53 0H-48V3H-53Z M36 2H41V5H36Z',gilt,anim('flicker',.17)),
    ...(mill?[
      path('M-24 -6L-15 -84L1 -99L17 -84L23 -5Z',brass,line(ink,3)),
      path('M-23 -77L1 -108L23 -77Z M-4 -8V-29Q0 -36 5 -29V-8Z',coal),
      path('M-3 -48H3V-38H-3Z',cream),
      path('M0 1V-56H12L8 -17L0 -7Z M-1 0H56V12L17 8L7 0Z M0 -1V56H-12L-8 17L0 7Z M1 0H-56V-12L-17 -8L-7 0Z','#ffd1a6',{...line(ink,2),...at(0,-73),...anim('spin',.05,0,.12)}),
      C(0,-73,5,ink)
    ]:[]),
    path('M-111 27Q-68 20 -27 27L-71 29Z M-9 49Q51 37 103 41Q57 50 -9 49Z',mint,{opacity:.4,...anim('shine',.08,11)})
  ],{...at(x,y,s),...anim('float',.087,5,mill?0:.31)});
}

function lampRoom(){
  const railing='M-25 404Q640 497 1305 404';
  const skirting='M-25 457Q640 550 1305 457';
  const plinth='M-25 511Q640 604 1305 511';
  const crown='M-25 120Q640 -12 1305 120';
  return [
    path('M107 32H152L20 397V250Z M258 26H333L43 484H34Z M1050 6H1071L798 413Z M1194 53H1267L1060 423H998Z',cream,{opacity:.08}),
    pen('M35 410V470M117 422V481M222 437V494M339 443V504M465 450V507M815 450V507M941 443V504M1058 437V494M1163 422V481M1245 410V470',ink,9),
    pen(railing,ink,15),pen(railing,brass,8),pen(railing,gilt,2,at(0,-3)),
    path(skirting+'V730H-25Z',V(0,444,0,588,'#5c2e34','#91503a',coal),line(ink,6)),
    pen(repeat(21,i=>`M${40+i*60} 504V555`),ink,3,{opacity:.65}),
    pen(skirting,brass,9),pen(skirting,gilt,2,at(0,-4)),
    // Broad, worn boards fan out from the foot of the lens.
    path(plinth+'V730H-25Z',V(0,526,0,720,'#53303a','#a45539','#552735'),line(ink,6)),
    pen('M0 572H1280M0 603H1280M0 647H1280M0 703H1280M79 525L8 572M56 647L240 538M411 551L214 720M565 556L521 647M719 645L740 720M851 555L1038 720M1053 536L1147 603M1199 529L1277 572M1133 647L1219 720',coal,4),
    pen('M73 576H174M275 576H354M521 652H846M39 608H205M235 608H411M1023 609H1266M813 708H994M156 708H223M31 651H204M1073 651H1209',brass,3,{opacity:.68}),
    path('M23 632Q146 623 227 630Q121 629 23 632Z M113 634L205 633L178 636Z M34 689Q233 676 293 688L193 686Z M446 662L677 665L511 666Z M749 679Q881 674 921 678L844 677Z M1141 628L990 634L1113 632Z M979 561L1055 565L1078 560Z M39 551L124 548L100 552Z M978 689Q1143 670 1223 694Q1158 678 978 689Z',ink,{opacity:.57}),
    path('M40 520L248 537L24 692L-30 701V636Z M323 540L495 557L340 720H102Z M950 537L1066 537L1265 720H1098Z M810 550L870 546L989 720H921Z',gilt,{opacity:.11}),
    path(crown+'V-25H-25Z',V(0,0,0,120,ink,'#6d3631','#a45539'),line(ink,6)),
    pen(crown,brass,7,at(0,-8)),pen(crown,coal,9,at(0,-20)),pen(crown,'#d68a51',2,at(0,-27)),
    pen('M0 20L101 79M154 0L210 63M331 0L354 40M949 0L926 40M1126 0L1070 63M1280 20L1179 79',ink,5),
    ...sides(()=>[
      path('M-10 -9H53L65 499L81 551H-10Z M263 67L276 65L269 481L251 482Z',coal,line(ink,5)),
      pen('M38 -9L49 504M266 82L258 467',brass,4),
      path('M53 165V91Q59 82 150 71Q64 105 53 165Z M264 132Q249 85 191 71L259 53Z M256 130Q279 50 357 49L269 58Z M252 424H272V491H250Z M-10 429H61L69 466H-10Z',brass,line(ink,3)),
      pen('M-10 442H56M-10 460H61M256 436H268M256 475H268M46 127V172M49 315V392',gilt,3)
    ])
  ];
}

function pendantPrism(x,length,phase){
  return G([
    pen(`M0 0V${length}`,ink,4),pen(`M0 0V${length}`,brass,1.5),
    G([
      path('M-14 17L0 -1L14 17L11 49L0 64L-11 49Z',V(-14,0,14,0,'#6690be',mint,'#ffe59d','#ed9772'),line(ink,2)),
      path('M-14 17L-3 22L0 64L-11 49Z M0 -1L2 21L14 17Z',jade,{opacity:.55}),
      pen('M-13 17L-3 22L13 17M-11 49L1 44L11 49M-3 22L1 44L0 64',cream,1.5),
      RR(-6,-4,12,9,3,brass,line(ink,2)),
      path(glint(7,18,7),cream,anim('flicker',.36,0,phase)),
      C(0,29,48,O(0,29,48,'#97ffea55','#97ffea00'),anim('shine',.21,5,phase))
    ],at(0,length))
  ],{...at(x,77),...anim('sway',.13,3,phase)});
}

function fresnel(mode){
  const light=mode==='aurora'?mint:cream;
  return [
    E(640,610,226,39,ink,{opacity:.54}),
    path('M508 612V588Q574 544 567 428L525 400L512 363H768L755 400L713 428Q706 544 772 588V612Q640 635 508 612Z',bronze(508,264),line(ink,5)),
    path('M574 458H706L720 556Q639 566 560 556Z',jade,line(coal,6)),
    pen('M598 465L592 548M619 465L617 551M640 465V552M661 465L663 551M682 465L688 548',coal,8),
    path('M544 421Q640 436 736 421V446Q640 457 544 446Z M540 557Q640 571 740 557V575Q640 586 540 575Z M503 586Q640 604 777 586V614Q640 633 503 614Z',coal,line(ink,4)),
    pen('M552 432Q640 445 729 432M550 566Q640 577 731 566M509 596Q640 613 771 596',brass,5),
    ...studs([[525,606],[568,610],[612,614],[668,614],[712,610],[755,606],[567,401],[713,401]],4),
    path('M590 -6H690V61Q750 85 768 138H512Q530 85 590 61Z',bronze(511,258),line(ink,5)),
    path('M581 44H699V63H581Z M542 96H738L749 111H531Z',coal,line(ink,3)),
    pen('M586 52H694M548 102H731',gilt,3),
    // Prism annuli, hand-cut facets and the moving bull's-eye.
    RR(515,128,250,252,19,V(515,0,765,0,'#205072','#78bac1',light,'#78bac1','#205072'),line(ink,6)),
    path(repeat(11,i=>`M523 ${151+i*20}H757L753 ${164+i*20}H527Z`),mint,{opacity:.38,...line(jade,2)}),
    path('M524 148H553L541 219L554 286L526 362Z M755 145H727L745 215L726 266L748 344Z',cream,{opacity:.52}),
    pen('M541 144L553 177L538 212L546 253L533 286L549 327L535 365M739 144L726 177L742 212L734 253L747 286L731 327L745 365',jade,3),
    G([
      path('M0 -45L-750 -158V108L0 47L750 129V-164Z',V(-720,0,720,0,'#ffdf9100',light,'#ffdf9100'),{opacity:.33}),
      path('M0 -25L-720 -91L-720 -75L0 -17L700 47L700 34Z M0 19L-720 78L-720 112L0 29L725 -77L725 -117Z',light,{opacity:.1})
    ],{...at(640,246),...anim('sway',.065,5)}),
    path('M508 150H524V362H508Z M756 150H772V362H756Z',brass,line(ink,4)),
    path('M496 124H784V149H496Z M496 359H784V385H496Z',gold(120,276),line(ink,5)),
    pen('M505 132H775M505 367H775M512 154V352M761 154V352',gilt,4),
    C(640,254,102,coal,line(ink,5)),
    C(640,254,97,O(640,254,96,cream,gilt,light,'#5d9eae'),line(brass,5)),
    ...[88,76,64,52,40].flatMap(r=>[
      C(640,254,r,'none',{...line(jade,4),opacity:.6}),
      C(640,253,r-4,'none',{...line(cream,2),opacity:.87})
    ]),
    halo(640,254,236,anim('shine',.12,0)),
    C(640,254,32,light,anim('pulse',.21,7)),
    path('M0 -60Q1 -1 50 0Q1 2 0 60Q-1 2 -50 0Q-1 -1 0 -60Z','#ffffff',{...at(640,254),...anim('pulse',.19,9)}),
    path('M554 233Q570 165 647 167L589 222Z M678 329L730 260Q720 309 678 329Z',cream,{opacity:.32,...anim('shine',.17,5)}),
    path(glint(542,199,7)+glint(714,306,4)+glint(753,220,3)+glint(561,301,3),cream,anim('flicker',.42)),
    halo(640,534,305,{opacity:.31})
  ];
}

export function lantern(mode='night'){
  return scene([
    ...sky(mode),
    path('M282 240L296 235L311 216L315 231L343 231L350 214L353 232L373 238L352 246L344 267L333 258L324 282L302 257L299 263Z M1128 157L1147 150L1152 128L1158 150L1183 153L1190 142L1194 153L1208 157L1190 170L1172 196L1161 182L1155 188Z',ink,{opacity:.45,...anim('float',.08,6)}),
    ...cloudbank(mode),
    islet(166,265,.84,true),islet(1117,271,.96,false),
    ...lampRoom(),...fresnel(mode),
    pendantPrism(91,64,0),pendantPrism(1189,91,.28),
    ...studs([[28,221],[30,318],[260,250],[1020,250],[1252,221],[1250,318],[115,450],[1165,450]],4),
    vignette()
  ]);
}

// Alphabetical pigeonholes. The envelopes and the edge-on stacks are printed
// in small runs, so a whole bank fits into a handful of compound paths.
function mailbank(i){
  const slots=n(18,j=>[9+80*(j%3),181+61*Math.floor(j/3)]);
  const mail=slots.filter((_,j)=>[0,2,4,6,7,10,14,15,17].includes((j+4*i)%18));
  const stacks=slots.filter((v,j)=>!mail.includes(v)&&(j+i)%6!==1);
  const each=(where,f)=>where.map(([x,y],j)=>f(x,y,j)).join(' ');
  return [
    R(-6,132,262,474,V(0,133,0,606,'#713735','#b3603b','#623236'),line(ink,5)),
    path(each(slots,(x,y)=>box(x,y,68,46)),coal,line(ink,3)),
    path(each(slots,(x,y)=>`M${x} ${y+1}H${x+67}L${x+60} ${y+10}H${x+6}V${y+36}L${x} ${y+45}Z`),ink,{opacity:.7}),
    path(each(slots,(x,y)=>box(x+19,y+47,30,11)),brass,line(coal,1.5)),
    pen(each(slots,(x,y)=>`M${x+26} ${y+52}H${x+42}`),cream,3),
    path(each(stacks,(x,y,j)=>box(x+5,y+25-j%3*4,56,20+j%3*4)), '#d29265',line(ink,2)),
    pen(each(stacks,(x,y,j)=>`M${x+7} ${y+39}H${x+60}M${x+4} ${y+31}H${x+59}M${x+11} ${y+23-j%3*4}H${x+58}`),cream,4),
    pen(each(stacks.slice(1,5),(x,y,j)=>`M${x+25+j*6} ${y+22-j%3*4}V${y+44}`),red,5),
    path(each(mail,(x,y,j)=>{
      const lean=j%2?6:-6;
      return `M${x+7} ${y+13+lean}L${x+59} ${y+13-lean}L${x+59+lean} ${y+45}H${x+7+lean}Z`;
    }),cream,line(coal,2)),
    pen(each(mail,(x,y,j)=>{
      const lean=j%2?6:-6;
      return `M${x+7} ${y+13+lean}L${x+34+lean/2} ${y+32}L${x+59} ${y+13-lean}M${x+7+lean} ${y+45}L${x+21} ${y+27}`;
    }),'#af613e',1.7),
    pen(each(mail,(x,y,j)=>dot(x+34+(j%2?3:-3),y+32)),red,8),
    pen('M3 172H241M1 544H246M4 552H244M4 595H244M246 164V542M2 165V539',gilt,2),
    path('M-8 138H263L249 161V171H-8Z M-8 552H250L263 566V582H-8Z','#6b3631',line(ink,4)),
    pen('M0 148H251M0 160H247M0 562H250M0 571H255',brass,5)
  ];
}

function sortingClock(){
  return G([
    C(0,7,92,ink),C(0,0,89,gold(-89,178),line(ink,4)),C(0,0,78,jade,line(coal,4)),
    C(0,0,69,O(0,-5,72,cream,cream,'#e1a35b'),line(ink,3)),
    pen(repeat(12,i=>{
      const a=i*Math.PI/6, p=r=>`${round(r*Math.sin(a))} ${round(-r*Math.cos(a))}`;
      return `M${p(53)}L${p(62)}`;
    }),coal,5),
    pen(repeat(24,i=>dot(round(Math.sin(i*Math.PI/12)*62),round(Math.cos(i*Math.PI/12)*62))),coal,2),
    path('M-28 -25L-19 -26L5 -3L3 3L-26 -17Z M-4 -1L21 -48L21 -36L3 5Z',ink),
    pen('M-10 7L39 -29',red,2),C(0,0,7,brass,line(coal,3)),
    path('M-60 -15Q-41 -58 7 -61L-31 15L-61 17Z',cream,{opacity:.19}),
    seal(0,85,1.06)
  ],at(640,122));
}

function tube(i){
  const route='M-24 39H489Q593 39 593 147V411';
  return [
    pen(route,ink,43),pen(route,brass,36),pen(route,'#83412b',27),pen(route,gilt,9,at(-6,-6)),
    R(574,152,38,272,V(574,0,612,0,'#19445a',jade,'#83ceb6','#19445a'),line(ink,3)),
    G([
      RR(-15,-39,30,78,12,red,line(coal,3)),
      R(-14,-25,28,50,cream,line(coal,2)),
      pen('M-12 -16H12M-12 16H12',brass,4),
      pen('M-7 -6L5 0L-7 6',red,3)
    ],{...at(593,310),...anim('float',.18,40,i?.58:.13)}),
    path('M577 157H586V396H577Z M601 155H605V399H601Z',mint,{opacity:.53}),
    path('M69 16H98V62H69Z M278 16H307V62H278Z M463 16H492V62H463Z M552 228H624V250H552Z M562 378H624V402H562Z',brass,line(ink,4)),
    pen('M76 21V56M285 21V56M470 21V56M557 235H618M569 385H616',gilt,4),
    path('M553 460V416Q553 395 573 395H613L628 413V460Z',red,line(ink,4)),
    C(592,451,45,gold(406,90),line(ink,4)),C(592,451,35,ink,line(coal,4)),
    path('M561 460Q592 437 623 460L617 473H567Z','#8b4431',line(ink,2)),
    pen('M566 460Q592 445 618 460',gilt,3),
    C(592,423,5,i?mint:gilt,anim('flicker',.53,0,i*.45))
  ];
}

function pendant(i){
  return G([
    pen('M0 -25V119',ink,8),pen('M0 -25V119',brass,3),
    path('M-50 152L-174 477H120L50 152Z',V(0,153,0,477,'#ffca7554','#ff922e00')),
    E(0,157,49,17,gilt,line(coal,3)),C(0,164,16,cream),
    path('M-12 111H12L17 129Q40 131 56 155H-56Q-40 131 -17 129Z',jade,line(ink,4)),
    pen('M-56 154H56M-14 125H14',brass,7),
    pen('M-51 152H51M-10 123H10M-34 142L-20 135',gilt,2),
    halo(0,170,170,anim('flicker',.18,0,i*.5)),
    pen('M-23 208H-22M-8 254H-7M32 224H33M54 297H55M-64 364H-63M-44 273H-43M57 385H58M-25 326H-24',gilt,3,{opacity:.56,...anim('float',.12,14,i*.49)})
  ],at(i?1051:229,0));
}

export function depot(){
  const arch=x=>`M${x-120} 462V240C${x-120} 86 ${x+120} 86 ${x+120} 240V462Z`;
  const windows=arch(404)+arch(876);
  const fan=x=>`M${x-120} 237H${x+120}M${x} 237L${x-86} 154M${x} 237V122M${x} 237L${x+86} 154M${x-53} 237C${x-53} 162 ${x+53} 162 ${x+53} 237`;
  const lattice=fan(404)+fan(876);
  return scene([
    R(0,0,1280,720,V(0,104,0,457,'#18183f','#263473','#33779a','#6fb3b5')),...stars(),
    path('M929 147C879 160 898 220 934 209Q956 204 958 183C932 199 911 163 929 147Z',cream),
    path('M252 391Q334 366 400 390Q507 367 580 388V478H252Z M726 385Q789 354 846 380Q903 362 1011 380V490H726Z',mint,{opacity:.16}),
    path('M251 459V396H296V374L310 347L326 374V405H347V396H389V425H413V398L436 379L457 398V410H482V362L499 329L516 362V381H538V472H251Z M732 464V379H772L789 361L804 379V407H844V422H878V408L898 389L919 408V396H945V370L961 348L979 370V438H1010V481Z','#202648'),
    path(repeat(26,i=>box((i<13?300:771)+16*(i%13),429+i%2*8,5,7)),gilt,{opacity:.92,...anim('flicker',.14)}),
    path('M303 383H307V392H303Z M314 383H318V392H314Z M491 368H497V375H491Z M491 388H497V396H491Z M429 402H434V411H429Z M440 402H445V411H440Z M782 384H789V393H782Z M782 399H789V408H782Z M895 411H902V418H895Z M949 381H955V389H949Z',gilt,{opacity:.61}),
    path('M310 151H374L254 396V297Z M425 122L331 388L408 120Z M794 116H866L750 396L720 298Z M1002 198L921 356L971 213Z',mint,{opacity:.11}),
    path('M-10 -10V730H1290V-10Z'+windows,V(0,0,0,565,'#122c3c',jade,'#194750','#1d313c')),
    pen(windows,ink,36),pen(windows,brass,28),pen(windows,gilt,22),pen(windows,coal,17),pen(windows,jade,8),
    pen(lattice,ink,9),pen(lattice,brass,4),
    path(glint(404,229,10)+glint(876,229,10),gilt,line(coal,2)),
    path('M0 476H1280V600H0Z',ink,line(brass,4)),
    path(repeat(11,i=>box(246+i*72,492,62,94)),jade,line(coal,4)),
    pen(repeat(10,i=>`M${312+i*72} 502V575`),brass,3),
    R(0,473,1280,13,gold(473,13),line(ink,3)),
    R(0,591,1280,129,V(0,591,0,720,ink,jade,'#143547')),
    pen('M0 636H1280M0 693H1280M97 594L0 673M261 594L142 720M422 594L347 720M567 594L534 720M713 594L746 720M858 594L933 720M1019 594L1138 720M1183 594L1280 673',ink,3),
    path('M286 593H522L450 720H117Z M758 593H994L1163 720H830Z',mint,{opacity:.13}),
    R(0,0,1280,90,coal,line(ink,5)),
    pen('M0 82H1280M0 7H1280',brass,4),
    path('M0 104H267L231 135Q106 150 0 139Z M1280 104H1013L1049 135Q1174 150 1280 139Z',jade,line(ink,4)),
    pen('M0 113H193M0 129H193M1280 113H1087M1280 129H1087',brass,2),
    path(repeat(7,i=>`M${i*25+21} 115L${i*25+31} 121L${i*25+21} 127L${i*25+11} 121Z M${1259-i*25} 115L${1249-i*25} 121L${1259-i*25} 127L${1269-i*25} 121Z`),gilt,{opacity:.72}),
    ...sides(mailbank),
    ...sides(tube),
    ...studs([[81,40],[293,40],[477,40],[803,40],[987,40],[1199,40],[557,239],[723,239],[613,239],[667,239]],4),
    halo(640,90,235,{opacity:.19}),
    sortingClock(),pendant(0),pendant(1),vignette()
  ]);
}

// Foreground pieces use local feet space. At (640,704) the back of each
// worktop falls at stage y=529 and there's a narrow floor reveal at the foot.
export function counter(){
  const panels=[-607,-337,-105,131,363],width=[244,206,210,206,244];
  return fx([
    R(-652,-165,1304,165,V(0,-154,0,0,'#371f2b','#723a32','#442431',ink)),
    R(-652,-175,1304,4,ink),
    R(-652,-171,1304,33,V(0,-171,0,-138,'#a55639','#e19751','#be6b40')),
    path('M-516 -170L-309 -170L-343 -139H-555Z M-293 -170H-264L-289 -140H-319Z M253 -170H482L531 -139H278Z',gilt,{opacity:.32}),
    pen('M-650 -161H-387M-647 -155H-423M312 -162H468M-102 -146H125M354 -145H586M493 -160H644',coal,2,{opacity:.36}),
    path('M-530 -148Q-312 -157 -186 -151Q-309 -153 -530 -148Z M-69 -166Q20 -169 140 -165Z M99 -160L401 -156L284 -155Z',cream,{opacity:.61}),
    R(-652,-141,1304,24,gold(-141,24),line(ink,3)),
    R(-652,-121,1304,12,'#552831',line(coal,3)),
    path(repeat(5,i=>box(panels[i],-99,width[i],78)),V(0,-99,0,-21,'#132f3c',jade,'#173544'),line(ink,6)),
    pen(repeat(5,i=>box(panels[i]+7,-92,width[i]-14,64)),brass,2.4),
    path(repeat(5,i=>{
      const x=panels[i]+8,x2=panels[i]+width[i]-8;
      return `M${x} -91H${x+34}Q${x+4} -86 ${x} -62Z M${x2} -91H${x2-34}Q${x2-4} -86 ${x2} -62Z M${x} -29H${x+34}Q${x+4} -34 ${x} -58Z M${x2} -29H${x2-34}Q${x2-4} -34 ${x2} -58Z`;
    }),brass),
    ...[-620,-350,-118,118,350,620].map(x=>RR(x-8,-103,16,87,5,bronze(x-8,16),line(coal,2))),
    pen('M-652 -12H652',brass,4),
    ...studs([-620,-350,-118,118,350,620].map(x=>[x,-113]),3.5),
    ...[-485,-234,234,485].map(x=>path(glint(x,-60,10),gilt)),
    seal(0,-60,1.11),
    R(-652,-175,1304,175,V(-652,0,652,0,'#180c267c','#180c2600','#180c2600','#180c267c'))
  ]);
}

function levers(x){
  return G([
    RR(-63,-60,126,107,12,coal,line(ink,4)),
    RR(-53,-50,106,88,8,'#34404a',line(brass,2)),
    pen('M-26 -36V25M26 -36V25',ink,17),
    pen(repeat(6,j=>`M-5 ${-34+j*11}H5`),cream,2.5),
    ...[-26,26].flatMap((dx,i)=>[
      RR(dx-6,-25+i*17,12,50-i*17,4,bronze(dx-6,12),line(ink,2)),
      RR(dx-19,-39+i*17,38,24,9,V(0,-39+i*17,0,-15+i*17,'#fd8858',red,'#751d32'),line(ink,3)),
      pen(`M${dx-10} ${-33+i*17}H${dx+3}`,gilt,3)
    ])
  ],at(x,-95));
}

export function consoleDesk(){
  const fascia='M-660 -170H-186L-152 -150H152L186 -170H660';
  return fx([
    R(-652,-175,1304,175,ink),
    path(fascia+'V-19H-660Z',V(0,-170,0,-19,'#e86145',red,'#7b2234','#4b2234'),line(ink,5)),
    pen(fascia,gilt,3,at(0,3)),
    R(-652,-31,1304,14,gold(-31,14),line(ink,3)),
    RR(-154,-135,308,97,29,coal,line(brass,4)),
    RR(-146,-127,292,81,24,ink,line('#63343a',3)),
    dial(-86,-87,.82,34,.23),dial(86,-87,.82,-48,.56),
    C(0,-86,40,brass,line(coal,3)),C(0,-86,35,jade,line(ink,3)),
    path('M0 -29L6 -6L28 0L6 6L0 29L-6 6L-28 0L-6 -6Z',cream,{...line(ink,2),...at(0,-86),...anim('sway',.11,12,.1)}),
    C(0,-86,6,red,line(ink,2)),
    ...[-1,1].flatMap((dir,j)=>[
      levers(dir*532),
      G([
        RR(-99,-49,198,97,18,coal,line(ink,4)),
        RR(-90,-40,180,43,12,ink,line(brass,2)),
        ...n(5,i=>C(i*33-66,-19,10,[mint,gilt,red,gilt,mint][i],anim('shine',.23+i*.056,0,.1*i+.3*j))),
        ...n(5,i=>RR(i*33-78,14,24,22,3,brass,line(ink,2))),
        pen(repeat(5,i=>`M${i*33-74} 19H${i*33-58}`),cream,3),
        pen(repeat(5,i=>`M${i*33-74} 30H${i*33-58}`),coal,3)
      ],at(dir*329,-101)),
      pen(`M${dir*190} -137V-59`,ink,13),
      pen(`M${dir*190} -137V-59`,brass,6),
      RR(dir*190-13,j?-104:-125,26,24,6,'#2f737b',line(ink,3)),
      pen(`M${dir*190-8} ${j?-98:-119}H${dir*190+8}`,mint,2)
    ]),
    ...studs([-616,-449,-204,204,449,616].flatMap(x=>[[x,-151],[x,-47]]),4),
    R(-652,-175,1304,175,V(-652,0,652,0,'#180c267c','#180c2600','#180c2600','#180c267c'))
  ]);
}
