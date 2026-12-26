const ink='#3b2d24', cream='#fff6dc', honey='#f2ae30', leaf='#7f9a4b', rust='#b5533c';
const edge={stroke:ink,width:4};
const fine={stroke:ink,width:2.5};

const skies={
  apiary:['#8cc3d8','#fbe6ae','#97a95a','#7d9347'],
  inspect:['#9ccbd2','#f9ecc0','#8ea65c','#728c46'],
  mites:['#a9bfd6','#f7dfb5','#94a262','#77884c'],
  truck:['#86b3cf','#f8d49a','#a39a57','#878244'],
  shed:['#a5b7c9','#f5d3a6','#909459','#747a45'],
  forage:['#83c4e0','#fff0bd','#8fae55','#6f9443'],
  honeyhouse:['#9fbad0','#ffdc9a','#9c9b52','#807f3f']
};
export const labels={apiary:'HOME APIARY',inspect:'INSPECTION STAND',mites:'MITE TABLE',truck:'BEE YARD ROAD',
  shed:'EXTRACTOR SHED',forage:'FORAGE MEADOW',honeyhouse:'HONEY HOUSE'};

/** A hexagon with a pointed top. */
export function hex(k,x,y,r,fill,opts){
  k.poly(Array.from({length:6},(_,i)=>{const a=(i/6-.25)*Math.PI*2;return [x+r*Math.cos(a),y+r*Math.sin(a)]}),fill,opts);
}

/** A stack of Langstroth hive boxes on a stand; feet at x,y, about 70 by 130 at scale 1. */
export function hiveStack(k,x,y,s,{boxes=3,paint=0}={}){
  const colors=['#f7ecd0','#b9d3c4','#f3c96b','#d9a48b','#b7c5df'];
  k.layer({x,y,scale:s},()=>{
    k.ellipse(0,2,46,7,'#2c2a1a44');
    for(const dx of [-31,23])k.rect(dx,-12,8,13,'#6d513a',fine);
    k.rect(-39,-20,78,9,'#9a7650',fine);
    for(let i=0;i<boxes;i++){
      const top=-20-(i+1)*32;
      k.rect(-34,top,68,32,colors[(paint+i)%colors.length],fine);
      k.rr(-11,top+9,22,6,3,'#735b42');
    }
    const lid=-20-boxes*32;
    k.rect(-40,lid-13,80,13,'#aeb8b2',fine);
    k.rect(-18,-26,36,5,'#2d231b');
  });
}

/** A hand smoker on a stump, puffing; feet at x,y. */
export function smoker(k,x,y,s,{stump=true}={}){
  k.layer({x,y,scale:s},()=>{
    if(stump){k.rr(-25,-42,50,43,6,'#8a6342',fine);k.ellipse(0,-42,25,7,'#c49a67',fine)}
    k.rr(-17,-92,30,48,7,'#b9c3c4',fine);
    k.poly([[-18,-92],[13,-92],[17,-105],[30,-114],[22,-121],[4,-106],[-11,-104]],'#8e999b',fine);
    k.poly([[13,-84],[31,-90],[31,-48],[13,-54]],'#8b4f38',fine);
    for(let i=-84;i<-46;i+=12)k.line([[-20,i],[12,i]],'#66706f',2.5);
    for(let i=0;i<4;i++){
      const u=(k.t*.45+i/4)%1;
      k.circle(28+u*30+Math.sin(u*9+i)*5,-122-u*60,5+u*11,'#f4f1e6',{alpha:.6*(1-u)});
    }
  });
}

/** A small clapboard honey house with a sign; feet at x,y (centre), about 190 wide. */
export function honeyHouse(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(0,3,116,9,'#2c2a1a44');
    k.rect(-92,-105,184,106,'#f0c25a',edge);
    for(let i=-90;i<0;i+=15)k.line([[-90,i],[90,i]],'#c8902f',1.8);
    k.poly([[-108,-101],[0,-170],[108,-101]],'#8f4334',edge);
    k.rect(-70,-69,36,32,'#bfe0e2',{stroke:cream,width:5});
    k.line([[-52,-69],[-52,-37]],cream,3);
    k.rr(20,-74,42,74,3,'#6f8b63',{stroke:cream,width:4});
    k.circle(54,-36,3,honey);
    k.rr(-55,-106,110,22,4,cream,fine);
    k.text('HONEY',0,-89,{size:17,fill:ink,small:true,quiet:true});
    hex(k,0,-128,15,honey,fine);
  });
}

/** A hand-crank drum extractor on legs; feet at x,y. */
export function extractor(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(0,2,48,7,'#2c2a1a44');
    for(const dx of [-29,23])k.rect(dx,-27,7,28,'#69747a',fine);
    k.rr(-39,-108,78,84,10,k.lin(-39,0,39,0,'#8e9da4','#e8eef0','#93a0a6'),edge);
    for(const dy of [-88,-44])k.line([[-37,dy],[37,dy]],'#6e7c82',3);
    k.ellipse(0,-108,39,8,'#cdd7da',fine);
    k.line([[0,-108],[0,-128],[25,-128]],ink,5);
    k.circle(27,-128,5,rust,fine);
    k.rr(34,-43,17,9,2,'#c9a24d',fine);
  });
}

/** An open-sided extractor shed; feet at x,y (centre), about 220 wide. */
export function shed(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.rect(-102,-128,204,128,'#6c5139',edge);
    for(let i=-86;i<100;i+=18)k.line([[i,-126],[i,-2]],'#54402f',2);
    k.rect(-102,-7,204,8,'#b99563',fine);
    for(const dy of [-91,-57]){
      k.rect(29,dy,62,6,'#c59b62');
      for(let i=0;i<3;i++)k.rr(33+i*20,dy-19,14,19,3,honey,fine);
    }
    for(const dx of [-105,95])k.rect(dx,-132,10,133,'#b28455',fine);
    k.poly([[-126,-119],[-104,-162],[112,-146],[126,-119]],'#758b8a',edge);
    for(let i=-90;i<100;i+=26)k.line([[i,-157+(i+90)*.08],[i-4,-121]],'#5b706f',2);
  });
}

/** A flatbed bee truck with strapped hives; wheels at x,y (centre), about 260 wide, cab to the right. */
export function beeTruck(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(0,3,145,9,'#2c2a1a44');
    for(const [i,dx] of [-105,-52,1].entries())hiveStack(k,dx+4,-33,.62,{boxes:i===1?3:2,paint:i*2});
    for(const dx of [-117,-22])k.line([[dx,-48],[dx+40,-116],[dx+68,-48]],rust,3);
    k.rect(-135,-48,178,17,'#8a6642',edge);
    k.rr(43,-112,58,82,[20,8,3,3],'#4f8c8a',edge);
    k.rr(56,-101,34,30,[12,3,3,3],'#c9e6e6',fine);
    k.rr(98,-72,40,42,[4,16,4,3],'#4f8c8a',edge);
    k.rect(-130,-33,260,10,'#4a4038',fine);
    k.circle(134,-48,5,'#ffe699',fine);
    hex(k,69,-52,11,honey,fine);
    for(const dx of [-92,93]){k.circle(dx,-22,23,'#332b26',edge);k.circle(dx,-22,9,'#b8bcb4',fine)}
  });
}

/** A galvanized water trough with landing corks; feet at x,y. */
export function trough(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(0,2,62,7,'#2c2a1a44');
    k.poly([[-55,-52],[55,-52],[44,0],[-44,0]],'#a9b8b8',edge);
    k.ellipse(0,-52,55,10,'#78bcd0',edge);
    for(let i=0;i<5;i++)k.rr(-38+i*17,-58+Math.sin(k.t*2+i)*1.5,11,7,3,'#c99b68',fine);
  });
}

/** A sample table with mesh-lidded mite jars; feet at x,y. */
export function miteTable(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(0,2,72,7,'#2c2a1a44');
    for(const dx of [-55,47])k.rect(dx,-57,8,58,'#7c5a3d',fine);
    k.rect(-68,-70,136,15,'#c59a66',edge);
    for(const [i,dx] of [-45,-7,31].entries()){
      k.rr(dx,-107,27,37,5,'#e6f1ee',fine);
      k.rr(dx+3,-90+i*3,21,17-i*3,3,['#d9e7b8','#f7f3e8','#c49545'][i]);
      k.rr(dx-1,-112,29,8,2,'#778480',fine);
    }
  });
}

function bees(k,x,y,n,spread){
  for(let i=0;i<n;i++){
    const a=k.t*(1.1+k.rnd(i,2))+i*2.4;
    const bx=x+Math.cos(a)*spread*(.35+k.rnd(i,3))+Math.sin(a*2.7)*12;
    const by=y+Math.sin(a*1.4)*spread*.35*k.rnd(i,4)+Math.cos(a*3.1)*7;
    k.ellipse(bx-1,by-3,3,2,'#ffffffcc');
    k.ellipse(bx,by,3.8,2.6,honey,{stroke:ink,width:1});
  }
}

function horizon(k,place){
  const [sky,light,hill,field]=skies[place];
  k.rect(-200,-100,1700,900,k.lin(0,20,0,430,sky,light));
  k.circle(625,150,31,'#ffedae');
  for(let i=0;i<5;i++){
    const x=((i*331+60+k.t*(4+i%3))%1600)-140,y=88+(i%3)*55;
    for(const [dx,dy,r] of [[0,0,20],[27,-9,27],[56,0,19]])k.circle(x+dx,y+dy,r,'#fffaea',{alpha:.55});
  }
  k.poly([[-180,370],[90,292],[330,357],[600,285],[880,364],[1100,300],[1460,368],[1460,460],[-180,460]],hill);
  for(let i=0;i<34;i++){
    const x=-60+i*42,r=15+k.rnd(i,5)*15;
    k.circle(x,383-k.rnd(i,6)*9,r,'#536f42');
  }
  k.rect(-200,388,1700,440,k.lin(0,388,0,720,field,'#4c5b30'));
  for(let i=0;i<170;i++){
    const x=-40+k.rnd(i,7)*1370,y=400+k.rnd(i,8)*300;
    k.line([[x-3,y-7],[x,y],[x+4,y-9]],'#c3c96f66',2);
  }
  const blooms=place==='forage'?150:28;
  for(let i=0;i<blooms;i++){
    const x=-20+k.rnd(i,11)*1330,y=398+k.rnd(i,12)*285,r=1.5+(y-390)*.012;
    k.circle(x+Math.sin(k.t*1.6+i),y,r,['#fff7df','#e8a2c0','#ffd74f','#9d8fd8'][i%4]);
  }
}

// Each yard lists its props and the two spots the distant visitor attends to.
// A spot is [contact x, feet y, facing, prop index].
const yards={
  apiary:{props:[['hive',700,470,.95,{paint:0}],['hive',790,462,.86,{boxes:2,paint:1}],['house',1105,472,.82],['hive',920,505,1.05,{paint:2}]],
    spots:[[885,505,1,3],[1031,474,1,2]],bees:[[800,370,14,110]]},
  inspect:{props:[['hive',720,495,1.05,{boxes:2,paint:3}],['smoker',915,500,.95],['hive',1110,478,.95,{paint:4}],['hive',1190,468,.85,{boxes:2}]],
    spots:[[891,502,1,1],[1077,480,1,2]],bees:[[725,385,16,75]]},
  mites:{props:[['hive',690,468,.8,{paint:1}],['table',885,495,1],['hive',1125,495,1.1,{paint:0}]],
    spots:[[817,496,1,1],[1165,497,-1,2]],bees:[[1125,330,9,60]]},
  truck:{props:[['hive',1190,480,.9,{boxes:2,paint:2}],['truck',900,500,1.05],['hive',650,478,.85,{paint:4}]],
    spots:[[755,501,1,1],[1041,501,-1,1]],bees:[[860,370,10,120]]},
  shed:{props:[['shed',1090,475,.95],['extractor',815,505,1.1],['hive',680,470,.75,{boxes:2,paint:2}]],
    spots:[[771,506,1,1],[989,478,1,0]],bees:[[700,390,7,55]]},
  forage:{props:[['hive',705,462,.78,{paint:3}],['trough',900,500,1.1],['hive',1135,490,1.05,{boxes:2,paint:0}]],
    spots:[[838,501,1,1],[1098,492,1,2]],bees:[[830,425,18,170],[1100,390,8,90]]},
  honeyhouse:{props:[['house',1070,485,1.05],['extractor',760,505,1],['hive',635,455,.6,{boxes:2}]],
    spots:[[720,506,1,1],[973,487,1,0]],bees:[[800,370,6,75]]}
};
const kinds={hive:hiveStack,smoker,house:honeyHouse,extractor,shed,truck:beeTruck,trough,table:miteTable};

export const visitPeriod=16;
/** Where the distant visitor is at time t: walking between the yard's two spots, or attached to one. */
export function visitor(place,t){
  const [a,b]=yards[place].spots,u=(t+3)%visitPeriod;
  const at=([x,y,face,prop])=>({pressed:true,x:x-face*11,y,face,prop});
  if(u<6)return at(a);
  if(u>=8&&u<14)return at(b);
  const from=at(u<8?a:b),to=at(u<8?b:a),v=((u-6)%8)/2;
  return {pressed:false,x:from.x+(to.x-from.x)*v,y:from.y+(to.y-from.y)*v+Math.sin(v*Math.PI)*24,face:Math.sign(to.x-from.x)||1,prop:null};
}

function streaker(k,{pressed,x,y,face}){
  const gait=k.t*15,stride=Math.sin(gait);
  const thrust=pressed?Math.max(0,Math.sin(k.t*11))*6-3:0;
  const bob=pressed?0:-Math.abs(stride)*5;
  const skin='#eeb08a',shadow='#6d4234';
  k.ellipse(x,y+1,14,3,'#2c2a1a55');
  k.layer({x,y:y+bob,sx:face,scale:1.08},()=>{
    const limbs=pressed
      ?[[[thrust,-23],[-7,-13],[-10,0]],[[thrust,-23],[5,-12],[0,0]],[[3,-41],[9,-34],[13,-43]],[[2,-40],[8,-46],[13,-54]]]
      :[[[0,-23],[stride*10,-13],[stride*15,0]],[[0,-23],[-stride*10,-13],[-stride*15,-2]],[[1,-42],[-stride*10,-35],[-stride*11+4,-31]],[[0,-42],[stride*11,-36],[stride*10+5,-30]]];
    for(const pts of limbs){k.line(pts,shadow,6);k.line(pts,skin,4);}
    const chest=pressed?[3+thrust*.25,-42]:[1,-42];
    k.line([[thrust,-23],chest],shadow,12);
    k.line([[thrust,-23],chest],skin,10);
    k.ellipse(chest[0]+1,-53,6.6,8,skin,{stroke:shadow,width:1.4});
    k.ellipse(chest[0],-58,6,3.6,'#7a4a2c');
    const mosaic=['#4a4039','#8c7b6e','#ddb491','#6d6763','#b09882','#53524e'];
    for(let i=0;i<12;i++)k.rect(thrust-8+i%4*4,-29+Math.floor(i/4)*4,4.1,4.1,mosaic[(i+Math.floor(k.t*6))%mosaic.length]);
  });
  if(pressed&&thrust>0)for(const dy of [-58,-28,-8])k.line([[x+face*22,y+dy],[x+face*31,y+dy-(dy+28)*.2]],cream,2.5);
}

/** The bee yard for one location, its distant visitor included. */
export function yard(k,place,elapsed,shot){
  const {props,spots,bees:swarms}=yards[place],man=visitor(place,k.t);
  k.cam({x:640+(shot===2?10:0),y:360,zoom:1.035+(shot===2?.025:.01)*Math.sin(elapsed*.12)},()=>{
    horizon(k,place);
    k.ellipse(910,500,390,34,'#c9a66b88');
    props.forEach(([kind,x,y,s,opts],i)=>{
      const shove=man.pressed&&man.prop===i?Math.max(0,Math.sin(k.t*11))*3*man.face:0;
      kinds[kind](k,x+shove,y,s,opts);
    });
    streaker(k,man);
    for(const [x,y,n,spread] of swarms)bees(k,x,y,n,spread);
  });
}

function face(k,talking){
  const skin='#8d5a3d',lit='#a96f4b',hair='#e4e1d8';
  k.rr(-22,-222,44,48,10,skin,edge);
  k.ellipse(-52,-257,13,17,skin,edge);k.ellipse(52,-257,13,17,skin,edge);
  k.rr(-52,-322,104,116,[44,44,50,50],lit,edge);
  for(const d of [-1,1]){
    for(const [dx,dy,r] of [[49,-285,13],[50,-268,11],[46,-253,9]])k.circle(d*dx,dy,r,hair);
    const blink=k.t%5.3>5.15;
    k.line([[d*11,-283],[d*22,-288],[d*33,-282]],hair,6);
    if(blink)k.line([[d*15,-266],[d*28,-266]],ink,3);
    else k.ellipse(d*21,-267,3.8,4.6,ink);
    k.circle(d*21,-267,16,'#dff1f422',{stroke:'#5a4632',width:3.5});
  }
  k.line([[-5,-269],[5,-269]],'#5a4632',3.5);
  k.ellipse(0,-249,11,9,skin);
  const mouth=talking?3+7*Math.abs(Math.sin(k.t*13)*Math.sin(k.t*6.3)):1.5;
  k.ellipse(0,-224,13,mouth,'#4b241d');
  for(const d of [-1,1])k.poly([[0,-242],[d*18,-243],[d*38,-227],[d*19,-232],[d*3,-233]],hair,{stroke:'#8d887c',width:1.5});
  k.rr(-55,-355,110,50,[40,40,8,8],'#d99a24',edge);
  k.rr(-57,-318,114,17,6,'#b97c18',edge);
  for(let i=-42;i<50;i+=14)k.line([[i,-316],[i,-304]],'#8d5c10',2.5);
  hex(k,0,-336,11,cream,fine);
}

function frame(k,x,y){
  k.rect(x-48,y-34,96,66,'#c99758',edge);
  k.rect(x-57,y-42,114,10,'#d9ad70',fine);
  k.rect(x-39,y-25,78,48,'#e5a52c');
  for(let row=0;row<4;row++)for(let col=0;col<8;col++){
    const hx=x-33+col*9.6+(row%2)*4.8,hy=y-18+row*11;
    const capped=(row-1.5)**2+(col-3.5)**2/3<2.6;
    hex(k,hx,hy,6,capped?'#b9793a':'#f6c14b',{stroke:'#8d5c18',width:1});
  }
  for(let i=0;i<7;i++){
    const bx=x-30+k.rnd(i,31)*60+Math.sin(k.t*2+i)*3,by=y-20+k.rnd(i,32)*38;
    k.ellipse(bx,by,5,3.5,'#3b2d24');k.line([[bx-1,by-3],[bx-1,by+3]],honey,2);
  }
}

function held(k,item,x,y){
  switch(item){
    case 'frame':return frame(k,x+15,y+4);
    case 'jar':case 'honey':{
      k.rr(x-22,y-43,44,54,9,item==='honey'?'#eda62d':'#e6f1ee',edge);
      k.rr(x-25,y-52,50,12,3,'#7d8884',fine);
      if(item==='jar')for(let i=0;i<16;i++)k.circle(x-14+k.rnd(i,41)*28,y-27+k.rnd(i,42)*30,3,'#c99335',{stroke:ink,width:1});
      else hex(k,x,y-14,12,cream,fine);
      return;
    }
    case 'smoker':return smoker(k,x+5,y+58,.82,{stump:false});
    case 'tool':
      k.line([[x-4,y+10],[x+20,y-55]],'#69757a',11);
      k.line([[x+19,y-54],[x+34,y-58]],'#69757a',9);
      k.line([[x-4,y+10],[x+5,y-15]],rust,13);
  }
}
const props={apiary:'smoker',inspect:'frame',mites:'jar',truck:'tool',shed:'tool',forage:'smoker',honeyhouse:'honey'};

/** Augie Penrose, up front in a bee jacket with the veil thrown back. */
export function host(k,{talking,elapsed,shot,place}){
  const x=[322,372,392][shot],y=[622,656,600][shot],s=[1.3,1.42,1.22][shot];
  const gesture=talking?Math.sin(elapsed*2.2)*.5+.5:.15;
  k.layer({x,y:y+Math.sin(elapsed*1.9)*1.4,scale:s},()=>{
    k.poly([[-92,-166],[-112,-238],[-74,-262],[74,-262],[112,-238],[92,-166]],'#56624fcc',{stroke:'#d8d2bc',width:8});
    for(let i=-80;i<90;i+=16)k.line([[i,-258],[i*.9,-172]],'#20281f77',1.2);
    for(let y=-248;y<-170;y+=14)k.line([[-101,y],[101,y]],'#20281f66',1.2);
    k.rr(-105,-190,210,320,[62,62,12,12],'#f4ecd6',edge);
    k.line([[0,-168],[0,110]],'#a99f83',4);
    for(let i=-160;i<100;i+=11)k.line([[-5,i],[5,i]],'#8a8168',2);
    for(const d of [-1,1]){
      k.poly([[d*24,-190],[d*2,-164],[d*40,-149],[d*66,-182]],'#e4d9b9',edge);
      k.rr(d*55-27,-103,54,44,7,'#e8dfc2',{stroke:'#9b9277',width:2.5});
    }
    hex(k,-55,-125,15,honey,fine);
    face(k,talking);
    const hands=[[-1,[-154,-108+gesture*10]],[1,[134+gesture*24,-62-gesture*62]]];
    for(const [dir,end] of hands){
      const elbow=[dir*120,dir<0?-58:-82],wrist=[end[0]-dir*5,end[1]+9],arm=[[dir*84,-152],elbow,wrist];
      k.line(arm,ink,42);k.line(arm,'#f4ecd6',34);
      if(dir<0)held(k,props[place],end[0],end[1]);
      k.ellipse(end[0],end[1],15,13,'#e0b35b',edge);
      k.line([[wrist[0]-13,wrist[1]+2],[wrist[0]+13,wrist[1]+2]],'#8c6a2c',8);
    }
  });
}

function icon(k,lesson,row){
  const x=396,y=131,c='#8b6420';
  hex(k,x,y,44,'#f9dc8c',{stroke:c,width:3});
  switch(lesson){
    case 0:case 5:
      k.ellipse(x,y+7,13,lesson?18:24,honey,fine);
      for(const d of [-1,1])k.ellipse(x+d*15,y-7,11,7,'#fff',fine);
      for(const dy of [2,13])k.line([[x-11,y+dy],[x+11,y+dy]],ink,3.5);
      k.circle(x,y-18,8,ink);
      break;
    case 1:
      k.rect(x-23,y-18,46,36,'#c99758',fine);
      k.line([[x-29,y-18],[x+29,y-18]],ink,4);
      for(let i=0;i<3;i++)hex(k,x-12+i*12,y+(i%2)*7-2,7,i===row?rust:honey,{stroke:ink,width:1});
      break;
    case 2:case 3:case 4:
      k.ellipse(x,y+2,21,15,rust,fine);
      for(const d of [-1,1])for(let i=-1;i<2;i++)k.line([[x+d*16,y+2+i*8],[x+d*30,y+2+i*13]],ink,3);
      if(lesson===3)k.line([[x-25,y+28],[x+28,y-27]],ink,4);
      if(lesson===4){k.circle(x,y+2,27,null,{stroke:leaf,width:4});k.line([[x-19,y-17],[x+19,y+21]],leaf,4)}
      break;
    case 6:
      for(let i=0;i<6;i++){const a=i*Math.PI/3+k.t*.15;k.circle(x+Math.cos(a)*16,y+Math.sin(a)*16,10,'#e58db3',fine)}
      k.circle(x,y,10,honey,fine);
      break;
    case 7:
      k.poly([[x,y-30],[x+17,y-2],[x+19,y+13],[x,y+27],[x-19,y+13],[x-17,y-2]],honey,fine);
      k.arc(x,y+8,12,100,165,{stroke:cream,width:4});
      break;
    case 8:
      extractor(k,x-3,y+28,.4);
      break;
    default:
      for(let i=0;i<3;i++){
        k.rr(x-23,y-24+i*17,12,12,2,cream,fine);
        k.line([[x-4,y-18+i*17],[x+24,y-18+i*17]],c,3);
        if(i<=row)k.line([[x-21,y-19+i*17],[x-17,y-15+i*17],[x-9,y-26+i*17]],rust,3);
      }
  }
}

/** Honeycomb lesson card; the highlighted row follows the current caption. */
export function card(k,rows,row,elapsed,lesson){
  k.layer({x:745,y:92+(1-k.clamp(elapsed*2))*-12,alpha:k.clamp(elapsed*3+.3)},()=>{
    k.rr(7,8,478,208,20,'#3b2d244a');
    k.rr(0,0,478,208,20,cream,edge);
    k.rr(11,11,456,48,[13,13,4,4],ink);
    k.text(rows[0],31,44,{align:'left',size:23,fill:'#ffd36b',tracking:1,max:420});
    for(let i=1;i<4;i++){
      const y=60+i*42,on=i-1===row;
      if(on)k.rr(20,y-26,320,35,7,'#ffd978');
      hex(k,39,y-8,8,on?rust:honey,{stroke:ink,width:1.5});
      k.text(rows[i],57,y,{align:'left',size:24,fill:ink,max:275});
    }
    icon(k,lesson,row??-1);
  });
}

export function banner(k,topic,place){
  k.rr(61,52,604,79,12,ink);
  hex(k,61,91,35,honey,edge);
  hex(k,61,91,18,'#ffd978');
  k.text(labels[place],112,81,{align:'left',size:19,tracking:3,fill:'#ffd36b'});
  k.text(topic,112,115,{align:'left',size:29,fill:cream,max:532});
}

/** A comb of hexagons drifting behind title and summary type. */
export function comb(k,x,y,cols,rows,r=22){
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const glow=.12+.18*Math.max(0,Math.sin(k.t*1.4+i*.8+j));
    hex(k,x+i*r*1.75+(j%2)*r*.875,y+j*r*1.52,r,null,{stroke:'#f2ae30',width:2,alpha:glow});
  }
}
