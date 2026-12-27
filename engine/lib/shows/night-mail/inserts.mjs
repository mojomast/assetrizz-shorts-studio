import {art,fx,draw} from '../kit.mjs';
const {R,RR,C,E,D,P,G,T,V,O,line}=draw;
const ink='#0b142c',paper='#fff2bf',teal='#64ffe0',gold='#ffbf58',rust='#c22837';
const plate=(...items)=>art(1280,720,[R(0,0,1280,720,V(0,0,0,720,'#111830','#264353','#13162b')),...items]);
const s=(x,y,r,fill)=>G([D('M0 -30Q3 -3 21 0Q3 3 0 30Q-3 3 -21 0Q-3 -3 0 -30Z',{fill})],{transform:{x,y,scale:r/30},anim:{type:'pulse',speed:.32,amplitude:15,phase:Math.abs(x%5)/5}});
const label=(t,x,y,h,f=paper,w=730)=>T(t,x,y,h,f,{maxWidth:w,font:'serif'});
export function chute(){
  return plate(...Array.from({length:12},(_,i)=>R(0,60*i,1280,5,'#040c2670')),
    RR(130,132,1020,485,88,V(0,132,0,617,'#f5b54a','#733d24','#feaf5d'),line(ink,11)),
    RR(162,159,956,423,70,'#1c3043',line('#ffe093',5)),
    ...[214,1066].flatMap(x=>[207,538].flatMap(y=>[C(x,y,14,gold),R(x-8,y-2,16,4,ink)])),
    T('U N D E L I V E R A B L E',640,224,32,gold,{font:'mono'}),
    RR(248,265,784,214,42,ink,line('#c08251',8)),
    ...Array.from({length:17},(_,i)=>P([[271+43*i,275],[311+43*i,275],[291+43*i,325]],'#9bb8be')),
    ...Array.from({length:17},(_,i)=>P([[271+43*i,465],[311+43*i,465],[291+43*i,415]],'#658496')),
    RR(378,508,524,31,16,'#0a1621'),...Array.from({length:12},(_,i)=>C(402+i*43,523,8,'#ff6b45',{anim:{type:'pulse',phase:i/12}})));
}
export function stationery(kind){
  const stamp=kind==='stamp',addr=kind==='address';
  return plate(...Array.from({length:7},(_,i)=>R(0,i*108,1280,5,'#19232f')),
    G([RR(-433,-195,870,411,10,'#090e1f91'),RR(-441,-212,868,411,10,V(0,-212,0,200,'#fffae1','#f5d799'),line(gold,4)),
      ...Array.from({length:22},(_,i)=>[0,1].map(n=>P([[-426+i*38,-205+381*n],[-402+i*38,-205+381*n],[-413+i*38,-189+381*n],[-437+i*38,-189+381*n]],i%2?'#23617b':rust))).flat(),
      RR(280,-155,102,103,6,'#1c4c64',line('#f8b842',4)),s(331,-104,43,paper),C(275,-90,53,'#ffffff00',line('#15244199',4)),
      ...Array.from({length:3},(_,i)=>D(`M130 ${-100+i*13}q38 -20 85 0q41 20 78 0`,{stroke:'#15244199',strokeWidth:3})),
      ...(stamp?[label('ELLIS',-115,-50,70,ink),T('NEEDLE ISLAND  /  OUTBOUND',-90,16,24,ink,{font:'mono'})]:addr?
      [label('To the one',-90,-19,64,ink),label('who waves back.',0,79,76,ink)]:
      [label('Dear blue sleeves,',-65,-37,55,ink),label('Thank you for my first night.',0,55,42,ink),label('Ellis',196,126,42,ink)])
    ],{transform:{x:640,y:346,rotate:-4}}));
}
export const seal=()=>fx([G([RR(-262,-62,524,124,15,'#bc28351c',line(rust,10)),RR(-248,-49,496,98,9,nullPaint(),line(rust,3)),T('F R A G I L E',0,23,64,rust,{font:'mono'})],{transform:{rotate:-11}})]);
function nullPaint(){return '#ffffff00'}
export function chart(fork=false){
  return plate(...Array.from({length:16},(_,i)=>R(42+i*80,0,1,720,'#70c7d535')),...Array.from({length:9},(_,i)=>R(0,40+i*80,1280,1,'#70c7d535')),
    ...[1,2,3].map(j=>C(640,383,132*j,nullPaint(),line('#64ffe028',2))),
    ...[1,2,3,4,5].map(i=>P([[i*211-89,321],[i*211-34,292],[i*211+41,326],[i*211+91,372],[i*211+21,403],[i*211-75,381]],'#366071',line('#65889a',3))),
    ...[1,-1].flatMap(k=>Array.from({length:26},(_,i)=>C(220+i*33,379+k*133*Math.sin(i*Math.PI/25),6,k===1?teal:gold,{anim:{type:'pulse',speed:.4,amplitude:20,phase:i/26}}))),
    ...[199,1070].flatMap(x=>[C(x,379,31,ink,line(teal,5)),s(x,379,22,paper)]),
    T(fork?'OVER  /  LIGHTNING':'NIGHT MAIL    •    ROUTE 07',640,212,32,gold,{font:'mono'}),
    T(fork?'UNDER  /  ISLANDS':'NEEDLE ISLAND',fork?640:974,fork?560:476,32,teal,{font:'mono'}));
}
export function whale(){
  return fx([G([
    D('M-215 -8Q-308 -140 -363 -58Q-321 -9 -268 0Q-341 49 -325 96Q-252 80 -212 18Z',{fill:'#71e5e4',...line(ink,6)}),
    D('M-270 0C-100 54 -200 -144 124 -124C272 -114 295 42 160 97Q-12 160 -270 0Z',{fill:V(0,-120,0,122,'#4873bb','#132957','#00b3bd'),...line(ink,7)}),
    D('M-220 22Q-5 99 243 25Q212 115 65 112Q-38 115 -220 22Z',{fill:'#acf8ec'}),
    D('M5 52Q-20 159 -150 163Q-84 106 -77 22',{fill:'#286799',...line('#8bf4e5',5)}),
    C(183,-18,15,ink,line(teal,3)),C(188,-23,5,paper),
    ...Array.from({length:21},(_,i)=>s(-94+i*11,-28+Math.cos(i*2.3)*30,4+i%5,teal)),
    D('M106 -122Q97 -217 33 -188 M108 -122Q138 -221 187 -204',{stroke:teal,strokeWidth:6}),s(25,-188,18,paper),s(195,-204,21,paper)
  ],{anim:{type:'sway',speed:.18,amplitude:3}})]);
}
export function meteor(){return fx([C(0,0,127,O(0,0,127,'#fff29bcb','#ffb44500')),s(0,0,62,paper),...Array.from({length:12},(_,i)=>s(-i*11,i*2,13-i,gold))])}
export function lightning(){return fx([D('M-117 -384L1 -167L-57 -141L83 -8L29 8L182 335L89 59L167 53L14 -123L77 -154Z',{fill:'#fffcde',...line('#b487ff',6)})])}
export function finish(){return plate(...Array.from({length:52},(_,i)=>s(36+i*139%1192,52+i*67%606,4+i%12,paper)),C(640,321,262,O(640,321,262,'#054d59','#10203900')),s(640,173,46,gold),label('NIGHT MAIL',640,324,99,paper),T('T H E    L A S T    A D D R E S S',640,393,25,teal),T('An AssetRizz Shorts Studio original',640,481,25,gold));}
export const black=()=>art(1280,720,[R(0,0,1280,720,'#040815')]);
