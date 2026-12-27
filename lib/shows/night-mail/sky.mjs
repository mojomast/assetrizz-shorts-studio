// Night Mail • the sea above the sea. The clear pass through the mountains
// of cloud is also the action area (250..940, 220..430) on the wide shot.
import {draw,art,fx} from '../kit.mjs';
import {normalizePathData} from '../../vector-art.mjs';

const {R,RR,C,E,D,G,V,O,line}=draw;
const shape=(d,fill,opts)=>D(normalizePathData(d),{fill,...opts});
const pen=(d,color,width,opacity=1)=>shape(d,'none',{...line(color,width),opacity});
const wash=(y1,y2,...colors)=>V(0,y1,0,y2,...colors);
const at=(x,y,scaleX=1,scaleY=scaleX)=>({x,y,scaleX,scaleY});
const motion=(type,speed,amplitude,phase=0)=>({type,speed,amplitude,phase});
const drift=(speed,amplitude,phase)=>motion('float',speed,amplitude,phase);
const pearl='#fff8dc', honey='#ffc774', ice='#acffef';

// Each bank gets cooler and darker as it comes towards the camera.
const weather={
  night:{
    sky:['#090f32','#132054','#1c3573','#205589','#418eaf','#91dbdb','#ffcda1'],
    banks:['#afe6df','#77bace','#5097bd','#3775aa','#29548f','#213670','#131f50','#0c1438'],
    ridge:'#ffdfae',air:'#8cd9e0',far:'#38759c',cliff:'#182c60',facet:'#2d5590',base:'#101943'
  },
  aurora:{
    sky:['#0b0d33','#181947','#172758','#174166','#237289','#57cfb9','#ffcfad'],
    banks:['#baffde','#67cacc','#439dae','#337798','#305387','#243669','#171e4b','#0a1234'],
    ridge:'#ffc8ae',air:'#82fbe3',far:'#287590',cliff:'#172558',facet:'#305882',base:'#101438'
  },
  storm:{
    sky:['#171335','#322a65','#494884','#536397','#716ca8','#ba8fb8','#ecb2b9'],
    banks:['#b194c7','#8377ae','#5c5896','#424581','#353069','#29204f','#1d183f','#100f2c'],
    ridge:'#edc4f2',air:'#9aa7e7',far:'#5e5890',cliff:'#261e51',facet:'#433a78',base:'#191538'
  },
  dawn:{
    sky:['#457caa','#82b3cd','#f2b2ae','#ff9879','#ffb45e','#ffdb7d','#fff7c7'],
    banks:['#fff1ad','#ffbd78','#f68f68','#d86b68','#ae5974','#734977','#4c3e70','#253663'],
    ridge:'#fff4be',air:'#ffcd89',far:'#d57270',cliff:'#77436a',facet:'#bc5b69',base:'#432e61'
  }
};

const diamond='M0 -12 Q1 -2 9 0 Q1 2 0 12 Q-1 2 -9 0 Q-1 -2 0 -12 Z';
function stars(){
  // Distant lights are printed in little runs of round-ended pen strokes.
  // A local seed keeps the constellations fixed between scenes and seeks.
  let seed=9347;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const dust=Array.from({length:8},(_,i)=>{
    const points=[];
    while(points.length<27){
      const x=Math.floor(1280*random()),y=Math.floor(390*random()**1.45);
      if((y>206&&x>230&&x<960)||Math.hypot(x-1080,y-156)<124)continue;
      points.push(`M${x} ${y}v.1`);
    }
    return shape(points.join(' '),'none',{...line(i%3?pearl:ice,1+i%4*.62),opacity:.42+i*.065,
      anim:motion('shine',.13+i*.023,0,i/8)});
  });
  const guides=[[41,84,.77],[169,155,1.2],[212,49,.52],[318,89,.43],[392,32,.79],
    [490,177,.7],[588,72,1.24],[690,43,.39],[752,156,.65],[849,90,.42],[937,56,.8],
    [901,184,.46],[1224,71,.45],[1256,262,.85],[108,275,.53],[89,183,.36]];
  return [...dust,...guides.map(([x,y,s],i)=>shape(diamond,i%3?pearl:honey,{
    transform:at(x,y,s),anim:motion('pulse',.21+i%5*.04,22,i/guides.length)})),
    pen('M133 154 H151 M187 154 H205 M169 124 V133 M169 178 V183 M560 72 H570 M605 72 H612',ice,1.4,.7),
    C(169,155,21,'none',{...line(ice,1),opacity:.29}),C(588,72,7,pearl,{opacity:.24})];
}

function moon(){
  return G([
    C(0,0,375,O(0,0,375,'#fff9cc92','#74e2ec44','#74e2ec00')),
    C(0,0,198,O(0,0,198,'#8ddae000','#eaffdb49','#eaffdb00')),
    C(0,0,153,'none',{...line(ice,1.2),opacity:.25}),
    C(0,0,133,'none',{...line(pearl,1),opacity:.34}),
    C(0,0,123,'#163966',{opacity:.45,...line(pearl,1.2)}),
    // The small arc of earthshine at the horns remains visible in close-up.
    shape(`M14 -122 C76 -115 123 -62 123 0 C123 68 68 123 0 123
      C-60 123 -112 79 -121 23 C-89 64 -29 75 16 42 C70 3 68 -75 14 -122 Z`,
      V(24,-75,-23,120,'#fffdeb','#fff9c7','#ffda99'),line(pearl,2)),
    shape(`M14 -122 C72 -85 74 -3 22 42 C-21 78 -90 70 -121 23
      C-89 64 -29 75 16 42 C70 3 68 -75 14 -122 Z`,pearl),
    shape('M112 -51 C159 77 8 180 -95 76 C25 149 134 46 112 -51 Z',honey,{opacity:.42}),
    E(63,62,11,7,honey,{opacity:.45}),C(44,72,5,honey,{opacity:.46}),C(90,-27,6,honey,{opacity:.33}),
    shape(diamond,pearl,{transform:at(-34,-27,1.8),anim:motion('pulse',.27,18)}),
    shape(diamond,ice,{transform:at(-72,3,.55)}),C(-5,-48,2.6,pearl),C(-65,-69,1.6,pearl),
    shape(diamond,honey,{transform:at(-151,-24,.55)}),C(83,-128,3,pearl),C(-113,103,2.5,pearl)
  ],{transform:at(1080,156)});
}

// Long, flat-bottomed strands of cirrus crossing the disc, well above the towns.
function feathers(day){
  const light=day?'#fff3bc':'#a5f4fa',shade=day?'#ff9579':'#609bc4';
  return [
    shape(`M-30 252 C51 251 24 233 108 233 C145 233 144 216 219 219
      Q157 220 171 232 Q191 239 389 240 Q224 255 -30 260 Z
      M-28 275 Q68 260 247 258 Q154 269 -28 275 Z`,shade,{opacity:.36,anim:drift(.06,4,.13)}),
    shape(`M-20 251 Q26 250 64 239 C120 227 126 236 166 223 C199 213 262 223 302 203
      Q282 219 220 221 Q161 222 142 234 Q67 232 -20 260 Z M236 231 Q282 227 348 227 Q276 232 236 231 Z`,light,{opacity:.42}),
    G([
      shape(`M-366 17 C-276 11 -251 22 -197 7 C-155 -6 -148 4 -109 -6
        C-91 -14 -59 -16 -18 -15 C18 -14 75 -28 118 -18 Q154 -14 216 -26 V8
        C156 10 141 -3 68 7 Q18 15 -145 13 L-61 16 Q-155 22 -366 17 Z`,
        V(-343,0,146,0,shade+'00',shade,light,shade),{opacity:.86}),
      shape(`M-284 13 C-165 16 -219 -7 -103 -7 C-91 -17 -53 -19 -12 -16 Q33 -14 58 -24
        C41 -10 5 -8 -56 -11 Q-94 -12 -114 -2 Q-141 -4 -195 10 Z
        M-23 24 Q29 19 199 17 V20 Q123 23 -23 24 Z`,light,{opacity:.83})
    ],{transform:at(1080,day?314:233),anim:motion('shine',.057,19,.2)})
  ];
}

function sunlight(){
  return [
    C(1080,365,624,O(1080,365,624,'#fff999','#ffbc704d','#ffc35500')),
    shape(`M1080 365 L-20 116 V10 Z M1080 365 L197 -10 H363 Z M1080 365 L618 -10 H675 Z
      M1080 365 L893 -10 H977 Z M1080 365 L1166 -10 H1191 Z M1080 365 L1310 28 V142 Z
      M1080 365 L-15 326 V280 Z`,V(1065,380,323,10,'#fffad1','#fffad100'),{opacity:.27}),
    C(1080,365,199,pearl,{opacity:.08}),C(1080,365,153,pearl,{opacity:.16}),
    C(1080,365,128,'none',{...line(pearl,1.5),opacity:.67}),
    C(1080,365,109,wash(273,426,'#fffef0','#fff8be')),
    C(1080,365,266,O(1080,365,266,'#ffffe5cc','#fff5a960','#fff5a900')),
    shape(`M735 377 Q996 359 1176 372 Q936 370 735 377 Z
      M861 387 Q989 378 1320 373 V382 Q1134 378 861 387 Z`,honey,{opacity:.6}),
    shape(`M-50 114 Q169 95 262 57 C213 91 120 92 93 107 Q243 88 482 106
      Q347 102 170 110 Q110 119 -50 126 Z M426 82 Q500 78 603 85 L449 85 Z`,pearl,{opacity:.43})
  ];
}

// Every curtain runs right through both edges of the frame. The thread tips
// follow the same cubic segments as the luminous hem, even when drifting.
function silk(start,folds,mint,phase){
  const [glow,mid,hot]=mint?['#60ffbf','#19c4c9','#ceffdf']:['#ffa275','#f16794','#fff5c9'];
  let x=-80,y=start,edge=`M${x} ${y}`;
  const back=[],threads=['','','',''];
  for(const [end,b,c,level] of folds){
    const step=(end-x)/3;
    edge+=` C${x+step} ${b} ${end-step} ${c} ${end} ${level}`;
    back.unshift([end-step,c,x+step,b,x,y]);
    for(let px=x+5;px<end;px+=15){
      const u=(px-x)/(end-x),v=1-u;
      const py=Math.round(y*v**3+3*b*v*v*u+3*c*v*u*u+level*u**3);
      if(py<0)continue;
      const len=Math.round(132+69*Math.sin(px*.223)+42*Math.sin(px*.044));
      const shift=Math.round(len*(.23-px/3000));
      threads[Math.floor((px+80)/15)%4]+=`M${px} ${py} l${shift} ${-len} L${px+4+len%9} ${py-3} Z `;
    }
    x=end;y=level;
  }
  const band=h=>`${edge} V${y-h} `+back.map(([a,b,c,d,e,f])=>`C${a} ${b-h} ${c} ${d-h} ${e} ${f-h}`).join(' ')+' Z';
  return G([
    shape(`${edge} V-300 H-80 Z`,wash(-69,260,mid+'00',mid+'44',glow+'b0',mid),{opacity:.68}),
    shape(band(-46),mid,{opacity:.06}),shape(band(-16),glow,{opacity:.08}),
    ...[152,105,74,45,26].map((h,i)=>shape(band(h),i<2?mid:glow,{opacity:.046+.04*i})),
    ...threads.map((d,i)=>shape(d,hot,{opacity:[.065,.145,.07,.12][i],anim:motion('shine',.1,1,(phase+i*.17)%1)})),
    shape(band(12),V(0,0,1280,0,hot,glow,mid,hot,glow),{opacity:.58}),
    shape(band(3),hot,{opacity:.78})
  ],{anim:drift(.073,8,phase)});
}

function aurora(){
  return [
    C(685,103,375,O(685,103,375,'#19c4c98c','#19c4c900')),
    C(1192,196,332,O(1192,196,332,'#f1679499','#f1679400')),
    silk(144,[[238,31,-80,-80],[979,-80,107,107],[1360,107,42,-126]],true,.21),
    silk(13,[[241,118,165,165],[856,165,3,3],[1360,3,268,286]],false,.52),
    silk(325,[[451,325,38,38],[754,38,156,156],[1360,156,-61,-165]],true,.09)
  ];
}

function squall(){
  const rim='#c6c3ff';
  return [
    C(993,286,447,O(993,286,447,'#efc5fb96','#efc5fb00')),
    shape(`M-60 -60 H1350 V373 Q1288 360 1262 309 C1207 320 1145 268 1140 227
      Q1038 237 957 142 Q927 174 870 158 C837 205 703 209 646 158
      Q570 170 510 139 Q439 176 336 155 Q315 223 213 211 Q148 307 -60 300 Z`,
      wash(54,308,'#493d79','#6662a1','#ada4e4')),
    // Slanted rain curtains catch the violet light under the distant anvil.
    shape(`M195 101 L-99 590 H47 L337 101 Z M369 101 L47 620 H82 L408 101 Z
      M1100 116 L845 607 H1004 L1246 116 Z M1270 114 L992 652 H1040 L1320 114 Z`,
      wash(227,548,'#9a8ec2','#9a8ec200'),{opacity:.38}),
    G([
      shape(`M-55 -48 H1344 V265 C1271 248 1237 227 1210 177 Q1193 201 1132 183
        C1082 195 997 154 979 105 Q936 127 892 117 C843 181 708 201 626 140
        Q590 136 552 100 Q508 146 449 125 C412 179 280 173 242 125 Q244 194 189 212
        C154 271 54 283 -55 253 Z`,wash(36,252,'#2d2259','#64529c','#ae92cf')),
      shape(`M22 266 C156 269 178 220 189 212 Q267 168 224 87 Q270 86 295 120
        C410 169 432 114 435 93 Q452 134 524 101 Q616 66 610 -8 H-50 V241 Z
        M550 35 Q555 120 626 140 C756 232 930 127 878 51 Q818 3 730 41 Z`,
        wash(53,253,'#30225e','#493781','#644e97')),
      shape(`M717 167 Q842 177 890 99 Q883 138 844 151 Q778 189 717 167 Z
        M1024 145 Q1090 182 1133 176 Q1181 193 1215 165 Q1235 210 1276 224
        Q1239 216 1210 177 Q1193 201 1132 183 Q1075 192 1024 145 Z
        M239 149 Q226 232 98 261 Q209 242 232 190 Z`,rim,{opacity:.72})
    ],{anim:drift(.061,10,.12)}),
    G([
      shape(`M-80 -71 H1350 V410 C1276 400 1249 357 1222 298 Q1135 292 1112 215
        C997 187 984 81 1069 52 C1121 34 1162 73 1148 100 Q1108 64 1087 99
        Q1081 183 1206 149 Q1153 145 1124 118 C1049 9 959 116 861 75
        Q809 134 746 105 C668 143 571 81 577 48 Q492 104 406 77 C300 151 183 89 169 35
        C244 171 133 225 79 191 Q79 253 -80 310 Z`,wash(-30,371,'#151435','#262054','#473274','#8c68aa')),
      shape(`M-66 -63 H1310 V298 Q1253 319 1219 267 Q1121 266 1112 215 Q1226 268 1288 168
        Q1269 207 1199 206 C1030 195 1040 65 1148 100 Q1060 34 1024 141 Q977 103 1019 58
        Q909 23 877 50 Q779 88 710 27 Q685 85 613 42 Q587 10 503 36
        Q431 95 341 62 Q182 121 175 -27 C192 144 52 205 -66 186 Z`,
        V(109,2,1229,116,'#10112e','#262054','#161235')),
      shape(`M1084 204 C1158 251 1266 222 1288 168 C1256 228 1166 255 1084 204 Z
        M1107 203 C1119 244 1164 289 1228 288 Q1258 370 1326 398 Q1261 391 1222 298
        Q1130 292 1107 203 Z M-19 276 Q68 231 79 191 C147 223 220 146 182 66
        Q245 189 84 203 Q49 258 -19 276 Z`,rim,{opacity:.6})
    ],{anim:drift(.082,8,.64)}),
    G([
      shape(`M-50 91 C128 47 232 289 83 316 Q134 284 83 246 C17 209 -7 307 43 284
        Q22 368 -50 364 Z M1361 193 C1173 138 1122 317 1208 328 Q1162 254 1262 270
        Q1239 290 1266 326 Q1324 367 1361 351 Z`,wash(77,354,'#171335','#322a65','#65589a','#aa97df')),
      shape(`M-37 162 C81 40 209 254 111 304 Q152 254 79 222 Q126 243 74 301
        Q87 263 44 267 Q72 295 7 309 L-46 297 Z M1327 195 Q1250 135 1174 269
        C1246 180 1322 260 1261 277 Q1272 243 1226 307 Q1271 282 1275 334 L1340 349 Z`,
        wash(115,334,'#151435','#282155','#57468a')),
      shape(`M79 317 Q148 291 148 211 Q160 283 98 318 Z M-23 355 Q92 259 120 316
        Q81 288 -23 376 Z M1209 328 Q1151 275 1193 234 Q1167 293 1209 328 Z`,rim,{opacity:.63})
    ],{anim:drift(.078,10,.82)}),
    shape(`M-9 344 Q58 224 189 242 Q88 243 -9 367 Z M902 198 Q1079 85 1300 290
      Q1070 102 902 198 Z M359 203 Q387 190 551 176 Q425 196 359 203 Z`,rim,{opacity:.27}),
    shape(`M35 406 L173 177 L105 318 Z M200 347 L258 236 L230 301 Z M1019 420 L1111 228 L1049 376 Z
      M1075 358 L1140 231 L1122 275 Z M1198 404 L1239 313 L1229 349 Z`,rim,
      {opacity:.42,anim:motion('shine',.096,10,.31)})
  ];
}

// The little clock port and the rose observatory face each other across the pass.
function port(p,x,y,s,observatory=false){
  const {cliff,facet,base,air,ridge}=p;
  const lights='M-76 -10 v1 M-68 -11 v1 M-50 -16 v1 M-44 -16 v1 M-32 -22 v1 M-12 -27 v1 M0 -11 v1 M9 -11 v1 M16 -18 v1 M21 -18 v1 M40 -21 v1 M47 -21 v1 M59 -10 v1 M66 -10 v1 M79 -5 v1';
  return G([
    shape(`M-101 -2 Q-79 -11 -62 -6 L-55 -29 L-49 -13 L-28 -42 H5 L19 -63 L25 -32
      L37 -31 L46 -52 L53 -22 Q74 -29 80 -6 L86 -17 L90 -7 L108 0 Z`,facet),
    shape(`M-110 -3 L-82 -5 V-16 L-73 -23 L-64 -17 V-8 H-57 V-21 L-43 -33 L-34 -22
      V-36 H-12 V-13 H9 V-24 L20 -33 L31 -24 V-17 H35 V-26 L46 -37 L56 -26 V-15
      H66 L73 -22 L78 -9 L101 -1 L96 10 L83 14 L69 40 L48 46 L40 76 L29 72 L11 106
      L-5 110 L-22 83 L-40 71 L-43 54 L-64 53 L-81 28 L-101 17 Z`,wash(-24,107,cliff,base,facet)),
    shape(`M102 -1 L67 2 L44 28 L58 25 L40 76 L48 46 L69 40 L83 14 L96 10 Z
      M13 13 L36 9 L20 31 L12 78 L4 82 Z M-103 4 L-87 3 L-57 34 L-65 48 L-79 26 Z
      M-72 57 L-60 63 L-64 75 L-73 70 Z M68 65 L76 61 L79 68 L72 73 Z`,facet),
    shape(`M-93 10 Q-49 4 -42 16 L-32 36 L-24 38 L-12 83 L-27 68 L-35 41 L-60 36 Z
      M33 11 L63 -1 L47 18 L37 20 L26 55 Z`,base),
    shape('M-51 -4 L-43 -4 L-39 122 H-57 Z M-39 -4 H-36 L-33 91 H-36 Z',wash(0,108,air,air+'00')),
    shape(`M93 9 L78 18 L64 36 L76 12 L99 1 Z M29 72 L43 41 L35 70 Z
      M-55 -25 L-72 -10 L-61 -13 Z M-14 -41 L-5 -16 L-6 -36 Z M46 -37 L62 -24 H56 Z`,ridge,{opacity:.81}),
    observatory?G([
      shape(`M-41 -14 V-48 H-46 Q-45 -70 -23 -76 L-21 -95 L-18 -76 Q4 -70 6 -48 H1 V-14 Z`,cliff),
      shape(`M-43 -51 Q-39 -66 -22 -73 Q-7 -71 3 -51 Z`,facet),
      pen('M-36 -40 V-34 M-26 -40 V-34 M-16 -40 V-34 M-6 -40 V-34 M-21 -88 v.5',honey,4),
      shape('M-22 -73 Q-6 -67 -7 -51 H4 Q-1 -69 -22 -73 Z',ridge)
    ]):G([
      shape(`M-33 -25 V-62 H-38 L-30 -77 L-24 -99 L-19 -77 L-10 -62 H-15 V-25 Z`,cliff),
      shape('M-25 -98 L-23 -70 L-14 -62 L-18 -62 V-29 H-13 V-61 H-9 L-18 -79 Z',facet),
      pen('M-24 -96 V-112 M-34 -62 H-12 M-38 -29 H-11',cliff,2),
      C(-24,-50,5.6,pearl),C(-24,-50,11,honey,{opacity:.23,anim:motion('shine',.17,0)})
    ]),
    shape(lights,'none',{...line(honey,7.5),opacity:.21}),
    shape(lights,'none',line(honey,3.2)),
    pen('M-91 -3 L-68 -5 M-42 -8 H-22 M-11 -7 H-9 M23 -5 H45 M52 -4 H54 M62 1 L89 2',ridge,1.8),
    pen('M-81 -9 V-8 M-23 -15 V-14 M34 -13 V-12 M72 -9 V-8 M42 5 V6',pearl,3)
  ],{transform:at(x,y,s,Math.abs(s)),anim:drift(.066,3,observatory?.77:.26)});
}

function distance(p){
  const {banks:b,far,ridge,air}=p;
  return [
    shape(`M-20 364 C47 368 40 400 81 398 Q144 383 160 427 Q264 410 286 452
      Q331 444 359 473 C380 471 401 481 422 479 C449 438 488 458 495 463 Q550 445 566 482
      Q599 475 628 489 C677 484 711 462 763 470 Q789 451 842 462 Q855 423 914 447
      Q935 429 968 434 Q1005 393 1051 423 Q1080 380 1160 387 C1210 312 1258 361 1310 293
      V740 H-20 Z`,wash(360,516,ridge,b[0],b[1])),
    shape(`M214 427 Q257 411 288 449 Q341 442 359 473 Q321 451 282 457 Q259 422 214 427 Z
      M619 491 Q717 461 763 470 Q789 448 840 459 Q862 420 914 447 Q868 430 844 465 Q793 457 772 474 Z
      M960 439 Q1015 382 1043 424 C997 407 993 430 960 439 Z`,ridge,{opacity:.74}),
    shape(`M238 455 Q269 437 305 442 L316 434 L337 436 L341 428 L347 442 L364 446 L382 458 L362 472 L344 481 L341 496 L313 510 L297 493 L277 491 L262 470 Z
      M415 444 L426 441 L431 446 L421 454 Z M619 473 L652 468 L659 454 L666 466 L684 467 L689 477 L670 496 L646 493 Z
      M820 457 L843 448 L853 450 L873 438 L905 443 L918 437 L927 442 L954 448 L973 444 L982 451 L956 471 L931 474 L924 493 L906 510 L885 512 L866 482 L838 478 Z
      M996 407 L1019 400 L1026 406 L1047 404 L1041 414 L1028 418 L1024 426 L1014 431 Z`,far,{opacity:.88}),
    shape(`M260 458 V446 L264 442 L271 445 V438 H277 V448 H281 L291 431 L300 447 H322 V442
      L331 436 L343 450 Z M873 447 V438 L879 431 L883 438 V442 L902 439 V437 L908 431 L914 437 V438
      L927 442 V431 H935 V443 Z`,far),
    pen('M268 450 H279 M289 441 V442 M306 447 H313 M326 445 H328 M858 450 H861 M880 438 V439 M906 438 H908 M928 439 H930 M938 445 H941',ridge,2.4),
    shape(`M-30 449 Q99 462 152 439 C218 397 259 496 359 480 Q383 471 402 487
      C452 488 459 508 553 500 Q563 478 624 490 Q677 471 715 495 C803 494 762 466 851 480
      Q890 499 960 482 C1024 435 1093 484 1148 434 Q1209 384 1320 398 V751 H-30 Z`,wash(429,578,b[0],b[1],b[2])),
    shape(`M189 436 Q240 435 248 451 C310 496 388 455 402 487 Q373 469 326 492 Q272 495 238 455 Z
      M409 490 Q525 503 553 500 Q564 476 624 490 Q684 468 711 493 Q669 487 639 498 L623 493 Q578 489 560 507 Z
      M719 498 Q766 490 817 465 Q833 463 866 480 Q835 470 814 474 Q799 495 719 498 Z`,b[0]),
    shape(`M490 515 L690 509 L651 515 Z M342 501 Q428 496 457 507 Q416 501 342 501 Z
      M245 422 Q309 418 414 422 L290 424 Z M913 466 Q989 455 1109 454 Q985 469 913 466 Z`,air,{anim:motion('shine',.062,19,.07)})
  ];
}

function banks(p){
  const {banks:b,ridge,air}=p;
  return [
    // Shallow pools and long wind-swept rims out on the horizon.
    shape(`M-40 421 C27 401 75 446 73 493 Q115 496 134 537 Q148 504 212 511
      Q234 475 275 498 C321 467 367 522 424 521 Q492 522 529 548 L780 547 Q825 506 939 522
      Q958 487 994 503 C1026 474 1059 467 1124 502 Q1146 458 1175 470 Q1206 414 1310 440 V740 H-40 Z`,
      wash(446,591,b[0],b[2],b[3])),
    shape(`M136 541 Q147 501 212 511 Q241 470 275 498 C294 483 331 489 353 505 Q297 488 274 504
      Q224 492 215 519 Q167 511 136 541 Z M312 494 C349 491 357 519 444 520 Q516 523 529 548
      Q506 527 413 527 Q376 527 312 494 Z M785 547 Q830 509 939 522 Q951 484 994 503
      C1035 467 1080 475 1108 493 Q1040 477 996 510 Q963 500 942 529 Q842 518 785 547 Z`,b[0]),
    shape(`M34 478 Q109 467 187 478 L144 479 Q251 481 307 470 Q272 485 113 484 Z
      M418 546 Q482 536 614 533 L566 537 L825 532 Q717 543 418 546 Z
      M751 516 L831 510 L930 511 Q892 516 751 516 Z M1003 454 Q1066 444 1221 453 Q1110 460 1003 454 Z`,
      air,{opacity:.78,anim:motion('shine',.066,20,.06)}),
    shape(`M-40 470 C34 450 81 521 67 564 C138 513 198 586 277 547 Q326 521 363 545 Q413 531 486 573
      Q537 560 577 592 Q612 586 659 595 C694 569 743 580 769 579 Q803 539 907 550
      C978 559 1010 500 1084 528 Q1134 493 1191 517 C1204 467 1225 432 1320 433 V742 H-40 Z`,
      wash(469,656,b[0],b[2],b[3],b[4])),
    // Little waves curling back against the wind.
    shape(`M142 562 Q248 567 277 547 Q320 515 364 542 Q409 524 484 571 Q522 558 574 590
      Q521 568 482 579 Q419 544 385 552 C407 586 356 583 315 570 C295 563 334 550 351 569
      Q303 549 318 566 C359 584 415 564 352 546 Q320 532 281 552 Q222 579 142 562 Z
      M671 595 Q692 571 769 579 C825 509 956 594 1001 533 Q966 575 903 562 Q809 546 772 585 Z`,b[1]),
    shape(`M213 561 Q259 554 280 541 Q325 517 364 542 Q415 529 458 561 Q402 534 364 547
      Q317 532 288 545 Q252 560 213 561 Z M747 583 Q773 573 783 565 C840 531 912 562 956 543
      Q946 561 857 552 Q801 549 777 577 Z M1045 527 Q1109 520 1154 515 Q1119 509 1083 530 Z`,air),
    shape(`M69 590 Q131 562 251 573 Q197 576 147 586 L361 582 Q264 592 69 590 Z
      M429 604 Q571 581 769 602 Q703 596 622 606 L702 608 Q538 619 429 604 Z
      M813 585 Q921 584 903 573 Q923 580 978 567 L1030 571 Q956 586 813 585 Z`,b[2]),
    G([
      shape(`M-24 430 C101 411 145 542 50 540 Q111 517 50 492 Q-6 534 70 561 Q131 532 171 604
        C241 567 303 651 397 604 Q469 565 531 632 Q573 614 642 643 Q740 602 810 621
        Q866 580 962 594 C975 569 1019 546 1057 555 Q1057 489 1151 494 Q1199 431 1324 417 V769 H-24 Z`,
        wash(437,677,b[1],b[3],b[4],b[5])),
      shape(`M-46 443 C76 401 140 523 52 540 C121 494 57 419 -46 461 Z M57 541 Q49 518 68 515
        C85 478 3 483 17 531 Q4 495 48 484 Q142 488 57 541 Z
        M64 563 Q125 522 171 604 Q250 565 327 622 Q218 589 168 613 Q135 556 64 563 Z
        M364 618 Q448 562 497 604 C454 590 407 602 383 618 Z`,b[2]),
      shape(`M981 576 Q1023 516 1090 580 Q1066 553 1057 555 C1055 492 1142 478 1167 508 Q1134 501 1120 525
        Q1100 558 1146 551 Q1105 551 1120 532 C1153 477 1240 494 1312 538 V628 L1124 595 Q1030 550 981 576 Z`,b[4]),
      shape(`M1046 556 C1052 491 1126 482 1151 494 Q1202 422 1306 422 V445 Q1200 447 1161 505
        C1104 480 1059 523 1062 559 Z M1113 546 Q1107 506 1169 499 Q1116 513 1113 546 Z`,b[2]),
      shape(`M-20 431 C54 425 100 479 93 509 Q94 437 -20 442 Z M76 558 Q139 528 171 604
        Q213 580 263 599 Q211 588 169 608 Q131 541 76 558 Z M1063 517 Q1097 483 1151 494 Q1195 429 1287 422
        Q1187 448 1154 499 Q1102 488 1063 517 Z`,ridge,{opacity:.73}),
      shape(`M-10 556 C45 554 48 570 44 597 Q130 553 163 641 Q217 602 302 632 C393 674 449 602 551 655
        Q597 634 659 672 Q747 655 804 674 Q840 635 917 650 C1013 598 1060 598 1144 646 Q1250 546 1300 591
        V760 H-10 Z`,wash(557,716,b[3],b[5],b[6])),
      shape(`M84 588 Q159 591 163 641 Q225 591 293 630 Q216 608 159 651 Q135 592 84 588 Z
        M399 639 Q501 617 551 655 Q634 636 685 677 Q589 646 545 662 Q501 638 399 639 Z
        M828 662 C877 620 906 672 982 609 Q959 650 858 654 Z`,b[4]),
      shape(`M-24 532 Q30 554 58 612 C162 560 228 737 363 675 Q429 645 471 689 Q532 680 584 727
        L780 741 Q839 675 920 696 Q1035 632 1081 658 C1112 555 1203 574 1238 591 Q1231 529 1310 491
        V770 H-24 Z`,wash(539,719,b[4],b[6],b[7])),
      shape(`M-18 532 Q45 550 60 609 Q123 573 181 654 Q104 581 53 627 Q44 570 -18 539 Z
        M951 681 Q1001 637 1081 658 C1111 561 1202 572 1238 591 Q1230 537 1302 490
        Q1243 552 1248 613 C1173 564 1110 600 1087 671 Z`,b[4]),
      shape(`M1085 670 Q1112 594 1186 585 C1135 587 1098 628 1085 670 Z
        M941 691 Q1047 630 1113 677 Q1051 642 941 691 Z M-9 539 Q45 555 57 613 Q84 592 118 605
        Q71 597 54 623 Q32 553 -9 539 Z`,b[2])
    ],{anim:drift(.054,4,.44)})
  ];
}

export function sky(mode='night'){
  const p=weather[mode]??weather.night;
  const storm=mode==='storm';
  return art(1280,720,[
    R(0,0,1280,720,wash(0,532,...p.sky)),
    ...(storm?squall():mode==='dawn'?[...sunlight(),...feathers(true)]
      :mode==='aurora'?[...aurora(),...stars()]:[...stars(),moon(),...feathers(false)]),
    ...distance(p),
    ...(storm?[]:[port(p,127,401,.97),port(p,1147,393,-.82,true)]),
    ...(mode==='dawn'?[C(1072,357,202,O(1072,357,202,'#fff99e8c','#ffcc7300'))]:[]),
    ...banks(p)
  ]);
}

// Keeper's island. In prop space the lamp sits at (-40,-147) and the little
// box at the head of the footpath is at (-130,5). Both can be shot in insert.
const ink='#141837',tide='#184157',pool='#268379',leaf='#69d19e',
  scarlet='#ee4939',brick='#9b293e',brass='#efa457',snow='#fff0c4';

function basalt(){
  return [
    shape(`M-188 22 L-157 17 L-119 1 L-82 4 L-53 -10 L87 -16 L158 1 L188 14
      L181 43 L168 47 L154 72 L134 76 L106 104 L100 122 L82 124 L62 157 L48 153
      L23 191 L2 195 L-17 184 L-31 159 L-55 153 L-68 127 L-94 124 L-105 92
      L-131 91 L-147 69 L-169 64 L-178 45 L-190 42 Z`,
      wash(22,192,'#3c476b','#242240',ink,'#364272'),line(ink,3)),
    // Sheared columns in the lava, and bounce light from the water.
    shape(`M-149 52 L-132 62 L-102 63 L-91 93 L-58 87 L-18 147 L-18 175 L-32 154
      L-51 147 L-72 121 L-88 117 L-97 81 L-131 91 Z
      M-39 54 L11 43 L25 60 L21 102 L-4 137 L-12 180 L-20 121 L-39 97 Z
      M49 68 L148 38 L125 65 L83 81 L63 123 L15 181 L37 113 Z`,ink),
    shape(`M187 14 L181 43 L168 47 L154 72 L134 76 L106 104 L100 122 L82 124 L62 157
      L48 153 L23 191 L2 195 L28 160 L44 124 L72 111 L120 53 L147 23 Z`,
      V(32,168,144,29,'#34396d',tide,'#528f99')),
    shape(`M151 39 L166 32 L150 54 L135 60 L127 71 L143 66 L153 72 L132 76 L112 96 L89 96
      L117 76 L123 58 Z M88 118 L51 153 L62 127 Z M-34 53 L-14 65 L-3 113 L-30 93 Z
      M15 128 L36 58 L51 52 L49 88 Z M-114 33 L-88 42 L-80 78 L-103 62 Z`, '#384670'),
    shape(`M-188 28 L-181 42 L-172 46 L-165 61 L-144 68 L-126 86 L-133 67 L-157 51 L-163 33 Z
      M-127 42 L-122 68 L-105 71 L-110 58 Z M-99 68 L-90 118 L-79 120 L-88 88 Z
      M-83 52 L-60 61 L-41 110 L-63 89 Z M-58 126 L-49 146 L-31 149 L-37 139 Z`,
      V(-142,26,-67,137,'#bc6862','#593856','#37335a')),
    shape(`M-177 31 L-156 55 L-162 40 Z M-109 48 L-98 66 L-94 61 Z M-62 70 L-52 94 L-57 73 Z
      M-20 79 L-11 98 L-16 81 Z M-181 42 L-168 62 L-154 65 L-164 60 Z`,brass),
    shape(`M180 40 L164 45 L176 32 Z M160 54 L148 71 L139 70 Z M118 87 L105 103 L94 106 Z
      M50 152 L61 151 L70 139 Z M21 188 L4 192 L35 170 Z`,leaf),
    // Small outliers break the silhouette, in two different currents.
    G([
      shape(`M-151 88 L-138 87 L-128 96 L-133 108 L-145 106 Z M-109 138 L-99 144 L-105 151 L-112 145 Z
        M-169 78 L-163 76 L-160 82 L-166 86 Z`, '#384670',line(ink,2)),
      shape('M-150 89 L-138 88 L-143 101 Z M-111 143 L-106 141 L-105 149 Z',brass)
    ],{anim:drift(.125,5,.31)}),
    G([
      shape('M135 97 L156 87 L168 97 L155 122 L143 116 Z M115 135 L125 128 L130 136 L121 146 Z M173 71 L183 63 L181 77 Z',tide,line(ink,2)),
      shape('M136 97 L156 88 L164 95 L145 101 Z M116 135 L124 130 L128 135 Z M174 71 L182 66 L180 73 Z',leaf)
    ],{anim:drift(.11,4,.78)}),
    shape(`M-190 24 L-166 13 L-99 5 L76 -10 L188 14 L165 45 L146 41 L125 54 Q120 68 110 60
      Q104 54 93 72 Q80 79 70 61 Q39 80 32 62 Q20 54 1 72 Q-12 60 -27 69 Q-39 57 -55 65
      L-76 55 Q-115 68 -117 48 Q-136 58 -143 44 Q-160 52 -190 24 Z`,tide,line(ink,2.5)),
    shape(`M-188 20 Q-149 9 -117 12 Q-72 -28 -11 -10 Q30 3 78 -16 Q123 -37 159 0
      Q187 0 189 17 Q168 23 164 36 L121 40 Q111 56 83 52 Q62 63 37 52 Q-8 64 -48 51 Q-76 55 -92 42
      Q-132 53 -158 33 Q-174 37 -188 20 Z`,V(-7,-22,5,48,leaf,pool,'#175560'),line(ink,2.5)),
    shape(`M-188 21 Q-108 13 -76 0 Q-58 -11 -15 -6 Q-53 -20 -91 -3 L-109 4 Q-133 2 -141 10 Z
      M12 -3 Q66 -2 91 -24 Q140 -30 158 0 Q134 -12 117 -14 Q88 -16 67 1 Z
      M125 36 Q167 34 186 13 Q164 45 125 36 Z M-168 32 L-115 38 L-131 41 Z`,leaf),
    shape(`M-63 3 Q-42 -4 4 2 L53 4 Q40 18 72 19 L120 9 L161 24 L106 33 L-29 26 L-103 24 Z`,tide),
    shape(`M-46 4 C-40 19 34 6 45 11 L55 14 C28 28 -31 14 -68 20 Q-82 21 -101 29 L-147 24
      C-117 14 -69 18 -59 12 Q-51 10 -57 6 Z`,V(-133,4,33,17,brass,'#ffdf8b',brass)),
    shape(`M-95 27 C-62 26 -38 22 -27 39 Q-23 52 43 42 Q8 53 -29 47 C-40 41 -31 31 -95 27 Z
      M-41 31 Q-24 34 -11 31 Q-4 19 -41 31 Z M90 28 Q138 22 149 17 Q137 28 90 28 Z`,pool)
  ];
}

function fir(x,y,size,wind){
  return G([
    shape(`M-3 1 V-21 L-24 -17 L-12 -38 L-18 -36 L-6 -58 L-13 -56 L0 -92 L11 -57 L6 -59
      L17 -35 L10 -37 L24 -18 L3 -21 V1 Z`,tide,line(ink,2.5)),
    shape(`M-21 -20 L-4 -44 L-15 -39 L-3 -59 L-10 -58 L0 -88 L4 -62 L-1 -55 L6 -55
      L0 -40 L9 -41 L-4 -25 Z`,pool),
    shape('M0 -92 L-13 -56 L-5 -60 L-5 -64 L-8 -63 Z M-8 -53 L-18 -36 L-10 -40 Z M-13 -37 L-24 -17 L-16 -23 Z',leaf)
  ],{transform:at(x,y,size),anim:motion('sway',.14,1.6,wind)});
}

function keeper(){
  return G([
    // Smoke unspools from the flue. It stays attached even at the turn.
    shape(`M7 0 C-12 -15 49 -27 38 -41 C21 -56 39 -72 70 -69 Q57 -62 64 -57 C87 -28 23 -29 26 -16
      Q29 -1 7 0 Z`,wash(-70,3,ice+'00',ice),{opacity:.52,transform:at(50,-69),anim:motion('sway',.115,7,.28)}),
    shape('M57 -42 V-72 H70 V-38 Z',brick,line(ink,2.4)),RR(55,-75,17,6,1.5,scarlet,line(ink,2)),
    shape('M5 0 V-35 L26 -63 H67 L89 -34 V-5 L44 1 Z',V(5,0,87,0,snow,brass,brick),line(ink,2.8)),
    shape('M44 -34 H89 V-8 L44 -5 Z','#72405a'),
    shape('M27 -65 L70 -62 L96 -31 L46 -30 Z',wash(-65,-31,scarlet,brick),line(ink,3)),
    pen('M41 -58 L52 -39 M54 -57 L67 -39 M66 -56 L81 -40',scarlet,2),
    shape('M-4 -32 L24 -67 H30 L54 -30 H44 L26 -54 L4 -29 Z',scarlet,line(ink,3)),
    pen('M0 -35 L25 -65 L69 -62 M56 -37 H91',brass,2),
    C(25,-36,6,ink),C(25,-36,3.5,honey),
    shape('M11 -3 V-24 H24 V-2 Z',brick,line(ink,2.5)),R(15,-20,5,8,honey),
    shape('M30 -22 H40 V-9 H30 Z M53 -24 H65 V-11 H53 Z M73 -24 H83 V-12 H73 Z',honey,line(ink,2)),
    pen('M35 -21 V-10 M59 -23 V-12 M78 -24 V-13 M54 -18 H64 M74 -18 H82',brick,1.6),
    C(55,-16,38,O(55,-16,38,'#ffe783b3','#ffe78300'),{anim:motion('shine',.14,0,.3)}),
    pen('M10 -30 H16 M16 -33 H20 M41 -36 H43 M52 -8 H60 M67 -12 H71',brick,1.8,.67),
    pen('M6 0 L44 1 L89 -5 M11 2 H27 M7 5 H32',ink,3),pen('M7 5 H32',brass,1.6)
  ],{transform:at(29,9)});
}

function lighthouse(lit){
  const bevel=line(ink,3);
  return G([
    shape('M-34 0 L-19 -127 H19 L34 0 Q0 12 -34 0 Z',V(-32,0,32,0,'#ffd584',snow,'#ddc9ae','#8183a2'),bevel),
    shape(`M-22 -103 Q-3 -98 22 -103 L25 -78 Q0 -72 -25 -78 Z
      M-28 -53 Q-1 -46 28 -53 L31 -28 Q1 -20 -31 -28 Z`,
      V(-26,0,28,0,'#ff8655',scarlet,'#d3343a',brick,'#652843')),
    shape(`M-30 -2 L-18 -124 H-12 L-22 -1 Z`,pearl,{opacity:.43}),
    shape(`M14 -122 L27 2 L15 4 L8 -117 Z M-18 -125 H19 L20 -108 L-20 -114 Z`,tide,{opacity:.22}),
    pen('M-17 -111 L-32 -5 M19 -118 L32 -6',snow,2),
    shape('M-38 -5 Q-5 2 37 -5 L38 2 Q0 11 -38 2 Z',brick,bevel),
    shape('M-17 4 V-14 Q-10 -25 -3 -14 V5 Z',tide,bevel),
    RR(-13,-14,6,9,2,honey),C(-6,-3,1.5,honey),
    shape('M-14 -82 V-90 Q-9 -98 -4 -91 V-82 Z M-17 -33 V-42 Q-12 -50 -7 -42 V-33 Z M-1 -59 V-68 Q4 -75 9 -68 V-59 Z',honey,line(ink,2.5)),
    pen('M-10 -90 V-86 M-13 -42 V-38 M3 -67 V-63',pearl,2.6),
    pen('M6 -96 H14 M13 -91 H18 M-18 -69 H-12 M-15 -65 H-10 M0 -44 H9 M7 -40 H14 M9 -10 H14 M16 -14 H22',brick,1.7,.43),
    C(-10,-10,23,O(-10,-10,23,'#ffbc5066','#ffbc5000')),
    // Gallery, struts, window bars and the little copper roof.
    shape('M-36 -130 H36 L26 -119 L17 -117 L15 -111 H-16 L-18 -117 L-28 -120 Z',tide,bevel),
    pen('M-26 -122 H22 M-16 -115 H9',brass,2.3),
    shape('M-22 -131 V-169 H22 V-131 Z',V(-22,-152,22,-152,honey,pearl,brass),bevel),
    pen('M-20 -133 V-168 M-11 -134 V-168 M10 -134 V-168 M20 -134 V-168',brick,2.5),
    E(0,-151,10,13,pearl),
    shape('M-29 -168 Q-14 -175 -5 -186 H5 Q14 -175 29 -168 V-165 H-29 Z',V(-17,0,21,0,scarlet,brick,tide),bevel),
    pen('M0 -184 V-201',ink,3),C(0,-197,4,brass,line(ink,2)),
    pen('M-26 -169 Q-9 -178 -5 -184 M-26 -167 H26',brass,2),
    pen('M-34 -131 V-144 Q0 -141 34 -144 V-131 M-25 -144 V-130 M-13 -143 V-130 M0 -143 V-130 M13 -143 V-130 M25 -144 V-131',ink,2.3),
    RR(-37,-132,74,6,2,brass,line(ink,2.5)),
    // The beam hinges on the lens; its falloff reaches zero before the edge.
    ...(lit?[G([
      shape('M-2 6 L-214 60 V-54 L-2 -5 Z',V(-214,0,0,0,'#ffe89200','#ffe89261','#ffdf88bd')),
      shape('M-2 4 L-196 27 V-35 L-2 -5 Z',V(-196,0,0,0,'#fff9cf00','#fff9cf99')),
      shape('M-2 0 L-161 2 L-2 -2 Z',pearl,{opacity:.72})
    ],{transform:at(-1,-154),anim:motion('sway',.105,4.7,.52)}),
    C(0,0,66,O(0,0,66,'#fffbcdea','#ffbc5066','#ffbc5000'),{
      transform:at(-2,-154),anim:motion('pulse',.25,12)}),
    shape('M-6 -168 Q-5 -155 30 -154 Q-6 -153 -6 -141 Q-7 -153 -50 -154 Q-7 -155 -6 -168 Z',pearl),
    C(-6,-154,6.5,pearl)]:[RR(-21,-166,42,32,3,'#21223d'),pen('M-10 -165V-135 M9 -165V-135',tide,3)])
  ],{transform:at(-34,7)});
}

function postbox(){
  return G([
    shape('M-2 18 V1 H3 V18 Z',brass,line(ink,2)),
    shape('M-14 5 V-5 Q-14 -13 -6 -13 H7 Q15 -13 15 -5 V5 Z',scarlet,line(ink,2.8)),
    shape('M-14 5 V-5 Q-14 -12 -7 -12 Q0 -12 0 -5 V5 Z',brick,line(ink,2)),
    pen('M-10 -6 H-4 M-11 1 H-4 M-11 -10 Q-9 -13 -5 -12 H9',honey,1.6),
    shape('M6 -4 V-22 H18 V-16 H9 V-4 Z',scarlet,line(ink,2)),C(7,-3,2,honey)
  ],{transform:at(-130,5)});
}

function garden(){
  return [
    // A looping string of glass bulbs follows the old fence.
    pen(`M-86 25 V-8 M-60 35 V5 M-10 41 V14 M29 40 V9 M73 35 V2 M110 28 V-1`,ink,3.5),
    pen(`M-86 -7 Q-72 16 -60 6 Q-28 26 -10 14 Q14 24 29 10 Q56 23 73 2 Q89 14 110 -1`,ink,1.9),
    ...[9,4].map(w=>shape('M-86 -7 v.1 M-72 8 v.1 M-60 6 v.1 M-31 17 v.1 M-10 14 v.1 M10 18 v.1 M29 10 v.1 M52 15 v.1 M73 2 v.1 M92 7 v.1 M110 -1 v.1','none',{
      ...line(w===4?pearl:brass,w),opacity:w===4?1:.56})),
    shape(`M-187 19 Q-179 2 -168 12 Q-160 0 -146 21 Q-136 25 -122 23 L-114 18 L-112 25 Q-101 18 -96 33
      Q-76 24 -70 37 Q-50 21 -39 44 Q-27 32 -18 47 Q-12 37 -6 50 Q-20 61 -60 52 Q-86 54 -104 42
      Q-171 50 -187 19 Z M44 51 Q46 28 65 40 Q82 16 99 29 Q102 6 120 20 Q129 4 148 13 Q166 -2 182 16
      Q169 39 134 36 Q111 51 83 46 Z`,wash(9,54,pool,tide),line(ink,2)),
    shape(`M-186 20 Q-183 3 -169 11 Q-155 2 -146 18 Q-159 8 -166 15 L-160 22 Q-176 10 -186 20 Z
      M-142 23 L-121 27 Q-100 20 -98 36 Q-110 28 -116 39 Q-138 31 -142 23 Z M-70 38 Q-51 15 -38 45 Q-51 30 -70 38 Z
      M56 36 Q68 36 76 27 Q92 20 96 29 Q115 8 121 18 Q138 -1 150 17 Q163 -4 181 13 Q166 9 155 22
      Q137 10 126 30 L121 25 L108 30 L109 23 Z`,leaf),
    pen(`M-114 25 v1 M-106 28 v1 M-98 24 v1 M-49 36 v1 M-38 41 v1 M88 32 v1 M97 30 v1 M114 23 v1 M137 15 v1 M145 22 v1`,scarlet,4),
    pen(`M-155 25 v1 M-90 35 v1 M-82 35 v1 M-25 47 v1 M-5 44 v1 M32 40 v1 M64 36 v1 M111 29 v1 M125 20 v1 M159 18 v1`,honey,3.3),
    // Runoff disappears into vapour before reaching the bottom of the island.
    shape('M35 44 Q20 28 55 28 Q86 27 72 42 Q59 51 35 44 Z',pool),
    shape('M36 41 Q26 32 58 34 Q75 31 69 43 Q51 51 36 41 Z','#5fc8d8'),
    pen('M33 36 H54 M55 39 H71',ice,1.7),
    shape(`M36 43 Q48 33 64 43 Q60 85 82 169 L30 183 Q49 109 36 43 Z
      M66 45 L72 42 L83 133 L77 124 Z`,wash(42,176,ice,'#5fc8d8','#5fc8d800')),
    shape(`M39 43 L44 41 Q50 114 39 148 Q44 76 39 43 Z M55 45 Q57 69 60 98 Q52 79 55 45 Z
      M61 101 L67 127 L68 118 Z M71 64 L78 114 L77 91 Z`,pearl,{opacity:.78}),
    shape('M48 67 V75 M54 88 V97 M44 119 V128 M59 137 V140 M37 118 V120 M66 78 V92','none',{
      ...line(ice,2),anim:motion('snow',.34,15,.28)})
  ];
}

export function island(lit=true){
  return fx([
    ...basalt(),
    fir(-149,17,.65,.3),fir(-109,13,1.02,.1),fir(-83,12,.58,.2),
    fir(137,11,1.27,.47),fir(109,2,.88,.65),fir(162,17,.72,.72),
    keeper(),lighthouse(lit),...garden(),postbox()
  ]);
}

// A long, horizontal shoe of cloud to slide past the lens. It has no built-in
// lateral travel: shots can choose the parallax speed and direction themselves.
export function cloud(){
  return fx([
    shape(`M-281 18 Q-268 11 -203 11 Q-191 -14 -140 -6 C-132 -36 -84 -54 -38 -32
      C12 -84 96 -51 111 -13 Q144 -22 162 9 Q203 2 219 19 L274 26 Q258 33 190 32
      Q155 51 81 40 Q52 64 14 50 Q-30 70 -96 41 Q-153 46 -191 28 Q-268 26 -281 18 Z`,
      wash(-55,58,'#c8eff0','#8eb7db','#637ab2','#373f77')),
    shape(`M-197 25 Q-161 29 -144 22 Q-110 25 -87 0 Q-49 -24 -25 11 Q-41 2 -68 14 Q-88 36 -18 24
      Q7 21 29 10 C54 -12 83 -15 95 3 Q137 -5 161 22 Q192 29 230 23 Q187 35 152 31 Q130 51 84 38
      Q24 39 -9 46 Q-78 64 -109 38 Q-171 43 -197 25 Z`,wash(-9,45,'#869bd0','#474f8f')),
    shape(`M-201 10 Q-193 -17 -140 -6 Q-124 -56 -38 -32 C-11 -62 63 -68 99 -29
      C46 -62 0 -45 -25 -21 Q-87 -47 -113 -13 Q-156 -10 -165 0 Z
      M-109 8 C-92 -18 -34 -35 -23 8 C-48 -19 -81 -5 -109 8 Z
      M12 18 Q57 -30 95 3 Q135 -7 160 21 Q127 0 95 9 Q68 -5 12 18 Z`, '#c4e8ed'),
    shape(`M-182 -4 Q-162 -12 -140 -6 Q-122 -58 -38 -32 Q9 -81 81 -43 Q20 -66 -33 -26
      Q-102 -52 -136 -1 Q-159 -5 -182 -4 Z M117 -14 Q149 -17 162 9 Q146 -11 117 -14 Z`,'#ffe5bc'),
    shape(`M-216 16 Q-164 10 -128 17 L-180 20 Z M-92 40 Q-27 30 43 36 L-69 42 Z
      M54 22 Q141 19 215 26 Q92 27 54 22 Z M145 46 Q216 34 262 41 Q204 40 145 46 Z`,
      '#99b1dc',{anim:motion('shine',.085,11,.05)})
  ]);
}
