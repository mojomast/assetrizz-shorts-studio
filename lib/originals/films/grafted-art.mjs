const ink='#241f1a', cream='#faf0dc', amber='#e3a84f', green='#93b874', russet='#9e4f38';
const bark='#604635', leaf='#606841', dark='#303429';
const edge={stroke:ink,width:3.5};
const fine={stroke:bark,width:2};

function orchardTree(k,x,y,s,seed,leaves){
  k.layer({x,y,scale:s,sx:seed%2?-1:1},()=>{
    k.ellipse(4,1,32,6,'#383a2e48');
    k.poly([[-8,1],[-4,-39],[-11,-87],[-4,-108],[5,-74],[10,-43],[8,1]],bark);
    const limbs=[
      [[1,-41],[-24,-65],[-40,-94],[-50,-106]],
      [[-13,-57],[-38,-67],[-53,-84]],
      [[3,-61],[24,-84],[37,-118]],
      [[18,-78],[44,-82],[59,-100]],
      [[-5,-82],[9,-113],[5,-138]],
      [[-8,-89],[-23,-108],[-30,-123]]
    ];
    limbs.forEach((p,i)=>{
      k.line(p,bark,i%2?3.7:5.8);
      const [a,b]=p.at(-1);
      k.line([[a,b],[a+7,b-13]],bark,2);
      if(leaves){
        k.ellipse(a,b,14+8*k.rnd(seed,i),9+7*k.rnd(seed,i+8),['#9c633e','#b98249','#9c8754'][i%3],{alpha:.75});
        if(i%2===0)k.circle(a+6,b+8,3.6,russet);
      }
    });
    k.line([[-4,-2],[1,-48],[0,-69]],'#aa8262',1.6);
  });
}

function hillside(k,n){
  k.rect(-250,-150,1780,920,k.lin(0,32,0,448,'#85a9bf','#c7d6d6','#f7e4bb'));
  k.circle(617,185,43,k.rad(617,185,43,'#fff3c8','#fff1c400'));
  k.circle(617,185,22,'#fff1c8');
  for(let i=0;i<5;i++){
    const x=((68+i*289+k.t*(3+(i%2)))%1590)-110,y=150+(i%3)*43;
    k.ellipse(x,y,103,8,'#fff5dc',{alpha:.45});
    k.ellipse(x+13,y-7,71,9,'#fff1d9',{alpha:.35});
  }
  for(let ridge=0;ridge<3;ridge++){
    const p=Array.from({length:27},(_,i)=>[-210+i*68,305+ridge*32+28*Math.sin(i*.38+ridge+n*.22)+8*Math.sin(i*.89-ridge)]);
    k.poly([...p,[1558,485],[-210,485]],['#a0aea3','#969d87','#747d60'][ridge]);
  }
  k.rect(-220,401,1750,390,k.lin(0,402,0,732,'#8d885c','#59583d'));
  k.poly([[630,407],[865,408],[1540,480],[1540,775],[1050,775],[878,578],[725,478]],'#b7a077');
  k.line([[632,410],[730,478],[883,583],[1050,774]],'#d5bc8e',3);
  for(let row=0;row<4;row++){
    const y=408+row*29;
    for(let i=0;i<8-row;i++){
      const x=100+i*(62+row*26)-row*82;
      orchardTree(k,x,y+3*Math.sin(i*1.1),.28+row*.16,i+row,n<5||n===9);
    }
  }
  for(let i=0;i<60;i++){
    const x=-70+k.rnd(i,14)*1460,y=475+k.rnd(i,9)*240;
    k.ellipse(x,y,2+k.rnd(i,10)*5,1+k.rnd(i,13)*2,i%2?'#ead3a955':'#44392339');
  }
}

function ladder(k){
  k.poly([[-98,0],[-58,-163],[-43,-173],[-61,0],[-72,0],[-54,-148],[-88,0]],'#a67f53',edge);
  k.line([[-46,-171],[2,0]],ink,11);
  k.line([[-46,-171],[2,0]],'#c79862',6);
  for(let i=0;i<6;i++){
    const y=-143+i*22,x=-55-i*6;
    k.line([[x,y],[x+23+i*3,y]],bark,8);
    k.line([[x,y-2],[x+23+i*3,y-2]],'#d1a673',2);
  }
  k.line([[-36,-114],[-10,-77],[-72,-77]],'#807463',3);
  k.circle(-44,-168,3,ink);
}

function crate(k,x,y,w=64,h=35){
  k.rect(x,y-h,w,h,'#b98a55',fine);
  for(let j=1;j<3;j++)k.line([[x,y-j*h/3],[x+w,y-j*h/3]],bark,1.7);
  k.rect(x+3,y-h+1,5,h-2,'#d5a972');k.rect(x+w-8,y-h+1,5,h-2,'#d5a972');
}

function shed(k){
  k.rect(-204,-124,204,124,'#a37e5c',edge);
  for(let x=-196;x<0;x+=13)k.line([[x,-121],[x,0]],'#67463192',1.5);
  k.poly([[-218,-119],[-181,-158],[-30,-158],[11,-119]],'#43514e',edge);
  k.line([[-203,-123],[-173,-151],[-32,-151]],'#7a8981',2);
  k.rr(-152,-94,89,94,4,'#4c4231',edge);
  k.rect(-145,-88,30,88,'#c69b6a',fine);
  k.line([[-144,-83],[-116,-4]],bark,2);
  k.text('SORT & PACK',-95,-103,{size:11,tracking:2,fill:cream,small:true});
  crate(k,-104,0);crate(k,-87,-35,46,24);crate(k,-42,0,39,29);
  for(let i=0;i<5;i++)k.circle(-82+i*8,-59+(i%2),4,i%2?russet:'#c69b59');
}

function wheel(k,x,y,r,hub){
  k.circle(x,y,r,'#34342e',edge);
  k.circle(x,y,r*.71,'#66665a',fine);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,c=Math.cos(a),s=Math.sin(a);
    k.line([[x+c*r*.78,y+s*r*.78],[x+c*r*.93,y+s*r*.93]],'#92907d',2.5);
  }
  k.circle(x,y,r*.41,hub,edge);
  k.circle(x,y,r*.12,ink);
}

function barn(k){
  k.rect(-210,-133,210,133,russet,edge);
  for(let x=-200;x<0;x+=15)k.line([[x,-129],[x,0]],'#723f32',1.3);
  k.poly([[-222,-131],[-187,-174],[-111,-209],[-37,-177],[10,-131]],'#555045',edge);
  k.line([[-212,-136],[-111,-195],[-8,-138]],'#c7aa83',3);
  k.rr(-162,-118,89,118,24,'#47372e',{stroke:'#dbb786',width:4});
  k.text('CIDER PRESS',-117,-139,{size:13,tracking:2,fill:cream,small:true});
  k.line([[-129,-94],[-129,-7],[-85,-7],[-85,-94],[-129,-94]],'#aa7850',5);
  k.circle(-108,-58,20,null,{stroke:'#cba873',width:4});
  for(let i=0;i<4;i++)k.layer({x:-108,y:-58,rot:i*45},()=>k.line([[-17,0],[17,0]],'#cba873',2));
  k.rr(-62,-54,39,54,10,'#bb8652',edge);
  for(const y of [-42,-14])k.line([[-61,y],[-24,y]],'#4b4d44',5);
}

function sprayer(k){
  k.line([[-221,-18],[-153,-23],[-11,-22]],'#53564c',9);
  k.rr(-167,-93,107,68,22,k.lin(-170,-60,-60,-60,'#7f8c72','#c2c5a1','#85957a'),edge);
  k.rect(-138,-99,33,8,'#565f4d',fine);
  k.rr(-71,-108,69,86,14,'#847951',edge);
  k.circle(-38,-65,30,'#565f55',edge);
  for(let i=0;i<7;i++)k.layer({x:-38,y:-65,rot:i*360/7},()=>k.poly([[0,-5],[10,-15],[4,-24],[-3,-20]],'#a9a88b'));
  for(const r of [13,25])k.circle(-38,-65,r,null,{stroke:'#c7baa0',width:2});
  k.circle(-38,-65,5,bark);
  wheel(k,-90,-21,21,'#b0ad80');
  k.line([[-75,-22],[-50,-39]],'#79734b',4);
}

function tractor(k){
  k.rect(-232,-44,100,12,'#584e3b',edge);
  crate(k,-230,-44,73,37);crate(k,-224,-81,67,34);
  wheel(k,-197,-20,20,'#9b7a50');
  k.rr(-145,-118,71,91,7,'#626d49',edge);
  k.rect(-134,-107,48,39,'#abc3bb',edge);
  k.line([[-118,-104],[-104,-70]],'#deece06e',2);
  k.rr(-81,-81,80,50,8,'#b18a46',edge);
  k.line([[-48,-82],[-48,-113],[-42,-117]],ink,5);
  for(let y=-72;y<-45;y+=6)k.line([[-14,y],[-6,y]],'#5d542f',1.8);
  k.circle(-5,-72,4,'#f6dc93');
  wheel(k,-110,-35,35,'#9b793d');wheel(k,-24,-23,23,'#9b793d');
}

function benchStation(k){
  k.rect(-146,-71,144,12,'#9e7751',edge);
  for(const x of [-134,-16])k.rect(x,-59,10,59,'#745638',fine);
  k.line([[-135,-23],[-9,-23]],bark,6);
  crate(k,-121,-71,48,24);
  k.rr(-48,-101,30,30,5,'#7d8a71',fine);
  k.line([[-41,-100],[-35,-111],[-22,-111]],bark,3);
}

const sets={
  orchard:{label:'THE NORTH ROW',x:1033,y:486,scale:.95,paint:ladder},
  bench:{label:'SCION BENCH',x:1028,y:491,scale:.97,paint:benchStation},
  shed:{label:'PACKING SHED',x:1050,y:490,scale:1,paint:shed},
  barn:{label:'CIDER PRESS BARN',x:1048,y:507,scale:1,paint:barn},
  sprayer:{label:'EQUIPMENT LANE',x:1040,y:486,scale:.95,paint:sprayer},
  tractor:{label:'HARVEST YARD',x:1047,y:501,scale:1,paint:tractor}
};

function streaker(k,x,y,elapsed,n){
  const u=(elapsed+n*1.81)%19;
  if(u>=15)return;
  const pressed=u>=5&&u<9;
  const facing=u<9?-1:1,phase=u*17;
  const target=x+7;
  const px=pressed?target:k.mix(target,1335,u<5?1-u/5:(u-9)/6);
  const bounce=pressed?0:-Math.abs(Math.sin(phase))*4;
  const tilt=pressed?Math.sin(phase*.64):0, hip=pressed?4*tilt:0, stride=Math.sin(phase);
  const skin='#e4ae86',shade='#865f49';
  k.ellipse(px,y+2,12,3,'#473a2c52');
  k.layer({x:px,y:y+bounce,sx:facing,sy:1,scale:.93},()=>{
    const limbs=pressed?[[[hip,-23],[-1,-11],[-7,0]],[[hip,-22],[4,-12],[7,0]],
      [[3,-38],[9,-34],[14,-46]],[[3,-38],[12,-40],[14,-50]]]
      :[[[0,-22],[stride*9,-12],[stride*13,0]],[[0,-22],[-stride*9,-12],[-stride*13,-2]],
      [[1,-39],[-stride*8,-34],[-stride*8+4,-31]],[[1,-39],[stride*8,-33],[stride*8+4,-29]]];
    for(const limb of limbs){k.line(limb,shade,5.2);k.line(limb,skin,3.4);}
    k.line([[hip,-22],[pressed?4:0,-39]],shade,11);
    k.line([[hip,-22],[pressed?4:0,-39]],skin,9);
    k.ellipse(pressed?5:1,-48,6.8,8,skin,{stroke:shade,width:1.2});
    k.ellipse(pressed?4:-1,-52,6,3.4,'#674b3d');
    const pixels=['#40342e','#a79382','#d8c1aa','#726760','#b08769','#5a4f4b'];
    for(let i=0;i<12;i++)k.rect(hip-8+i%4*4,-27+Math.floor(i/4)*4,4.15,4.15,pixels[(i+Math.floor(u*4))%6]);
  });
}

/** Orchard landscape with changing equipment and a distant action lane. */
export function orchard(k,place,n,elapsed,shot){
  const set=sets[place];
  k.cam({x:640+[0,-5,13][shot],y:360,zoom:[1.025,1.06,1.015][shot]+.008*Math.sin(elapsed*.2)},()=>{
    hillside(k,n);
    if(place==='orchard')orchardTree(k,921,479,1.26,4,n<5);
    k.ellipse(set.x-70,set.y+1,122,8,'#413c302d');
    k.layer({x:set.x,y:set.y,scale:set.scale},()=>set.paint(k));
    streaker(k,set.x,set.y,elapsed,n);
    orchardTree(k,1220,622,1.18,15,n<5||n===9);
    orchardTree(k,-8,659,1.57,12,n<5);
  });
}

function face(k,talking,elapsed){
  const skin='#cf9771',light='#dfaf87',hair='#8d8577';
  k.rr(-25,-250,50,76,13,skin,edge);
  for(const d of [-1,1])k.ellipse(d*44,-255,11,15,skin,edge);
  k.rr(-44,-320,88,107,[26,26,40,40],light,edge);
  k.poly([[-45,-283],[-37,-272],[-32,-248],[-16,-242],[0,-245],[17,-242],[33,-249],[42,-276],
    [46,-254],[37,-228],[22,-214],[2,-209],[-22,-215],[-38,-228]],hair,edge);
  for(let i=0;i<10;i++){
    const x=-35+i*7.8,y=-236+10*Math.cos(x*.075);
    k.line([[x,y],[x+2,y+7]],i%3?'#c9c1b2':'#564f47',1.8);
  }
  const blink=elapsed%5.7>5.53;
  for(const d of [-1,1]){
    k.line([[d*11,-279],[d*19,-281],[d*28,-280]],'#5f5145',3.4);
    k.line([[d*27,-266],[d*33,-265]],'#b17b60',1.6);
    if(blink)k.line([[d*14,-268],[d*23,-268]],ink,2.5);
    else k.ellipse(d*18,-268,3.2,4,ink);
  }
  k.line([[1,-267],[5,-254],[0,-252]],'#aa7055',2.3);
  k.ellipse(0,-236,9,talking?1.7+3*Math.abs(Math.sin(k.t*13)*Math.cos(k.t*8)):1.4,'#604034');
  k.line([[-15,-241],[-8,-246],[0,-243],[8,-246],[15,-241]],'#d0c6b5',5.3);
  k.poly([[-58,-306],[-47,-328],[-22,-343],[20,-340],[42,-329],[51,-311],[34,-301],
    [-32,-300]],'#776e56',edge);
  for(let i=0;i<7;i++)k.line([[-36+i*11,-327],[-28+i*11,-312]],'#d7c6a34a',1.6);
  k.line([[-45,-307],[2,-309],[45,-309]],'#a39573',2);
  k.ellipse(8,-305,51,7,'#67604a',edge);
}

function workbench(k){
  k.poly([[72,526],[610,526],[666,568],[36,568]],'#bd9260',edge);
  for(let i=0;i<4;i++)k.line([[78-i*7,533+i*8],[602+i*10,533+i*8]],'#805a3f76',2);
  k.rect(36,568,630,52,'#875c3e',edge);
  k.line([[54,578],[650,578]],'#b98956',2);
  for(let i=0;i<6;i++){
    k.line([[153,542+i*3],[215,533+i*3],[283,532+i*3]],i%2?bark:'#776548',4);
    k.circle(242+i*4,532+i*3,2.8,green);
  }
  k.line([[211,533],[212,553],[223,553],[224,532]],'#dfb680',3);
  k.rr(348,505,65,43,11,'#65756b',edge);
  k.ellipse(380,509,31,9,'#c9af76',edge);
  k.line([[412,517],[427,520],[427,535],[411,540]],ink,3);
  k.ellipse(463,545,23,11,'#d0af69',edge);
  k.ellipse(463,545,11,5,'#795d42',fine);
  k.layer({x:532,y:541,rot:-12},()=>{
    k.line([[0,0],[27,-2],[46,-10]],'#67736d',6);
    k.line([[27,-2],[49,4]],'#c3c4ab',4);
    k.ellipse(7,-5,10,5,russet,edge);k.ellipse(7,5,10,5,russet,edge);
    k.circle(27,-2,3,amber);
  });
}

/** Silas performs to the camera, with no reaction to the lane behind him. */
export function host(k,{talking,elapsed,shot,place}){
  const gesture=talking?.5+.5*Math.sin(elapsed*2.5):.09;
  const x=place==='bench'?[338,365,385][shot]:[317,372,296][shot];
  k.layer({x,y:[617,657,599][shot]+1.4*Math.sin(elapsed*2),scale:[1.29,1.43,1.18][shot]},()=>{
    k.rr(-93,-186,186,295,[29,29,9,9],russet,edge);
    for(let i=-79;i<88;i+=25)k.line([[i,-172],[i,108]],'#e8b28953',2);
    for(let i=-172;i<102;i+=20)k.line([[-91,i],[91,i]],'#502c2e6c',2);
    k.poly([[-61,-172],[-36,-186],[-25,-145],[25,-145],[36,-186],[61,-172],
      [60,-129],[74,114],[-74,114],[-60,-129]],leaf,edge);
    k.line([[-37,-176],[-44,-119],[-33,81]],'#b3b48575',2);
    k.line([[37,-176],[44,-119],[33,81]],'#b3b48575',2);
    k.poly([[-35,-185],[-7,-160],[-24,-147],[-48,-173]],'#d7c5a4',edge);
    k.poly([[35,-185],[7,-160],[24,-147],[48,-173]],'#d7c5a4',edge);
    k.line([[-58,-102],[-38,-145],[-19,-114],[26,-114],[39,-145],[54,-104]],'#a0754d',7);
    k.rr(-52,-113,104,213,[8,8,5,5],'#936747',edge);
    k.rr(-39,-83,78,48,5,'#ad7e55',{stroke:'#694834',width:2});
    k.line([[-32,-74],[32,-74]],'#dab488',1.6,{dash:[3,4]});
    k.layer({x:24,y:-76,rot:22},()=>{
      k.line([[0,0],[0,-23],[7,-32]],'#c8c5aa',4.5);
      k.ellipse(-6,-4,5,12,russet,edge);k.ellipse(5,-4,5,12,russet,edge);
      k.circle(0,-17,2,amber);
    });
    face(k,talking,elapsed);
    for(const [d,end] of [[-1,[-112,-59+17*gesture]],[1,[120+45*gesture,-57-71*gesture]]]){
      const elbow=[d*103,-90],wrist=[end[0]-d*5,end[1]+8];
      const arm=[[d*74,-152],elbow,wrist];
      k.line(arm,ink,35);k.line(arm,russet,29);
      k.line([elbow,wrist],'#ba785a',17);
      k.ellipse(end[0],end[1],13,10,'#dba07a',edge);
      k.line([[end[0],end[1]-3],[end[0]+d*8,end[1]-4]],'#a56e50',1.5);
    }
  });
  if(place==='bench')workbench(k);
}

function diagram(k,index,focus){
  const cut='#a14c36', wood='#8b6849', cambium='#527747';
  const stroke={stroke:wood,width:2.2};
  k.circle(0,0,52,'#e9dfbd');
  k.circle(0,0,47,null,{stroke:'#b8a881',width:1.4});
  const mark=(x,y)=>k.circle(x,y,4,cut);
  const stick=(p,w=7)=>{k.line(p,wood,w);k.line(p,'#ceb388',w*.41);};
  switch(index){
    case 0:
      for(const [x,r] of [[-7,28],[6,15]]){
        k.circle(x,0,r,r===28?wood:'#bb9861');
        k.circle(x,0,r-4,cambium);
        k.circle(x,0,r-7,'#dac497');
        k.circle(x,0,2.5,'#ac8960');
      }
      k.line([[28,17],[34,11],[34,0],[17,0]],cut,2);
      mark(17,0);
      break;
    case 1:
      k.poly([[-17,31],[-17,-5],[13,-22],[0,-7],[6,-5],[-4,3],[-4,31]],'#a38057',stroke);
      k.poly([[17,-31],[17,5],[-13,22],[0,7],[-6,5],[4,-3],[4,-31]],'#c09d6a',stroke);
      k.line([[-14,30],[-14,-4],[11,-20]],cambium,2.4);
      k.line([[14,-30],[14,4],[-11,20]],cambium,2.4);
      break;
    case 2:
      k.rect(-23,-4,46,36,'#b69a6d',stroke);
      k.ellipse(0,-4,23,6,'#dcc599',stroke);
      k.line([[-20,-4],[20,-4]],cut,2.5);
      for(const d of [-1,1]){
        k.poly([[d*18,5],[d*24,-29],[d*16,-30],[d*13,-12]],wood);
        k.line([[d*18,-24],[d*16,-12],[d*17,0]],cambium,2.5);
      }
      break;
    case 3:
      k.rr(-14,-32,28,64,7,'#ba996b',stroke);
      k.line([[-11,-15],[11,-15]],cut,2);
      k.line([[0,-15],[0,21]],cut,2);
      k.poly([[-9,-10],[9,-10],[7,6],[0,23],[-7,6]],cambium);
      k.ellipse(1,-1,5,7,'#dfc08f',stroke);
      break;
    case 4:
      k.line([[-34,14],[29,14]],wood,2);
      stick([[0,16],[0,-30],[11,-39]],7.5);
      k.line([[0,16],[-23,32]],wood,3);k.line([[0,16],[23,31]],wood,3);
      k.line([[-20,14],[-20,-34]],'#8b7659',3);
      k.line([[-19,-13],[0,-13]],cambium,3);
      k.line([[-7,7],[7,3]],cut,3);
      break;
    case 5:
      for(let i=0;i<4;i++){
        const x=-25+i*10;
        stick([[x,26],[x+13,-28]],4.7);
        k.circle(x+7,-5,3,cambium);
      }
      k.poly([[6,3],[35,7],[32,28],[2,23]],'#f7edcf',stroke);
      k.line([[9,13],[27,17]],cut,2);
      k.line([[8,18],[23,21]],wood,1.8);
      break;
    case 6:
      stick([[-17,31],[-14,-3],[-18,-31]],9);
      stick([[-14,3],[9,-12],[24,-31]],7);
      stick([[-14,-2],[-3,-18]],4);
      k.line([[-6,-9],[4,4]],cut,3.2,{dash:[3,2]});
      k.line([[12,-27],[23,-17]],cut,2.3,{dash:[3,2]});
      break;
    case 7:
      k.line([[-25,29],[-25,-32]],wood,3);
      for(const d of [-1,1]){
        k.line([[-25,-2],[-25+d*15,-13]],cambium,2.7);
        k.line([[-25,14],[-25+d*19,0]],cambium,2.7);
        k.line([[21,29],[21,8],[21+d*12,-16],[21+d*20,-24]],wood,3.4);
        k.line([[21+d*11,-14],[21+d*14,-30]],cambium,2.7);
      }
      mark(focus===1?21:-25,31);
      break;
    case 8:
      stick([[-12,31],[-6,1],[3,-18],[17,-27],[28,-21],[29,-10]],6.7);
      k.line([[3,-18],[17,-27],[28,-21],[29,-10]],cut,3.8);
      k.line([[-7,16],[-21,4],[-27,4]],cambium,3.1);
      k.line([[-16,13],[4,17]],cut,2.8,{dash:[3,2]});
      break;
    case 9:
      stick([[-10,31],[-11,1],[-3,-22],[4,-32]],7);
      k.line([[16,32],[16,-29]],wood,4.5);
      k.line([[16,-12],[1,-14],[-7,-10],[16,-7]],cambium,3);
      k.line([[-19,5],[-4,2]],cut,3);
      k.poly([[10,7],[34,3],[39,22],[13,27]],cream,stroke);
      k.line([[17,14],[31,12]],wood,1.6);
      break;
  }
}

/** Lesson plate with three caption-synced notebook rows and an orchard diagram. */
export function notebook(k,rows,focus,elapsed,index){
  const enter=k.clamp(elapsed*3);
  k.layer({x:752,y:86-12*(1-enter),alpha:.35+.65*enter},()=>{
    k.rr(7,7,475,204,12,'#33271842');
    k.rr(0,0,475,204,12,cream,edge);
    k.rect(5,12,8,180,amber);
    k.rr(22,11,438,42,6,dark);
    k.text(rows[0],39,39,{align:'left',size:21,fill:amber,tracking:2,max:402});
    for(let i=0;i<3;i++){
      const y=87+i*41,on=focus===i;
      if(on)k.rr(22,y-25,302,34,5,'#e6d3a8');
      k.circle(41,y-7,4.7,on?russet:cambiumDot);
      k.text(rows[i+1],58,y,{align:'left',size:22,fill:ink,max:254});
      if(i<2)k.line([[36,y+14],[308,y+14]],'#b7a78164',1);
    }
    k.layer({x:394,y:126},()=>diagram(k,index,focus));
  });
}

const cambiumDot='#788858';

/** Top-left place and lesson strip. */
export function banner(k,topic,place){
  k.rr(40,53,610,80,8,dark);
  k.rect(40,53,7,80,amber);
  k.text(sets[place].label,65,82,{align:'left',size:19,tracking:3,fill:green});
  k.text(topic,65,115,{align:'left',size:29,tracking:.6,fill:cream,max:556});
}

/** Show and closing cards laid out like a printed orchard field guide. */
export function printCard(k,{eyebrow,title,sub,footer,progress=1,closing=false}){
  k.rr(130,123,1019,464,17,'#292820ed',{stroke:amber,width:3});
  k.rr(145,138,989,434,12,null,{stroke:'#e3a84f65',width:1.5});
  k.text(eyebrow,193,226,{align:'left',size:22,fill:green,tracking:3,max:650});
  k.text(title,187,345,{align:'left',size:closing?73:112,font:'Bitter',fill:cream,max:720});
  k.text(sub,194,411,{align:'left',size:26,fill:amber,max:730});
  k.line([[194,467],[1079,467]],'#c3ac7955',2);
  k.line([[194,467],[194+885*progress,467]],amber,3);
  k.text(footer,194,522,{align:'left',size:21,fill:cream,tracking:1,max:876});
  k.layer({x:989,y:316,scale:1.68,rot:-13},()=>diagram(k,closing?9:0,null));
}

/** Credits leave the harvest lane visible for one last pass. */
export function credits(k){
  k.rr(59,186,638,337,13,'#292820f3',{stroke:amber,width:2.5});
  k.text('GRAFTED',90,260,{align:'left',size:64,font:'Bitter',fill:cream});
  k.text('WITH SILAS VANCE',93,297,{align:'left',size:21,tracking:3,fill:amber});
  k.line([[92,321],[662,321]],'#bc9c63',1.7);
  k.text('An illustrated RizzTV orchard special',93,368,{align:'left',size:24,fill:cream});
  k.text('Original score  /  Captioned dialogue',93,410,{align:'left',size:22,fill:cream});
  k.text('FICTION · SYNTHETIC',93,475,{align:'left',size:20,tracking:2.6,fill:green});
}
