export const palette={ink:'#173844',deep:'#102d39',paper:'#f4e8ce',gold:'#f2bc70',mist:'#b8e5e0'};
const {ink,deep,paper,gold,mist}=palette;
const edge={stroke:ink,width:3};
const tau=Math.PI*2;
const shoots=['#486a5c','#607d59','#85945d','#a4a96e'];
const skin='#c88d69',lightSkin='#e1ac84',beard='#594943';

function reeds(k,x,y,s,phase){
  k.layer({x,y,scale:s},()=>{
    for(let j=0;j<7;j++){
      const tip=(j-3)*10+Math.sin(k.t*1.4+phase+j*.7)*4,h=20+k.rnd(j,phase)*44;
      k.poly([[j*4-12,0],[tip*.66,-h*.55],[tip,-h],[tip*.7+7,-h*.49],[j*4-8,0]],shoots[j%4]);
      if(j%3===1){
        k.line([[j*4-12,0],[tip,-h]],'#617556',2.2);
        k.ellipse(tip,-h,3.6,9,'#775749');
      }
    }
  });
}

function dock(k,x,y){
  k.layer({x,y},()=>{
    for(const [px,py] of [[-47,-15],[52,-14],[134,2],[43,4]]){
      k.rr(px,py-29,9,67,3,'#7e6550',edge);
      k.ellipse(px+4,py+38,14,2,'#7bb7b0',{alpha:.8});
    }
    k.poly([[-50,0],[44,0],[148,23],[51,26]],'#a37e5e',edge);
    k.poly([[51,26],[148,23],[148,31],[51,34],[-50,8],[-50,0]],'#5d5549',edge);
    for(let i=0;i<7;i++)k.line([[-50+14*i,1],[51+14*i,25]],'#614f40',1.5);
    k.line([[55,27],[137,25]],'#d1a07a',2);
    k.rr(51,-38,12,67,2,'#835f48',edge);
    k.rect(53,-35,8,4,gold);
    k.line([[56,-37],[74,-54],[93,-51]],ink,3);
    k.circle(94,-51,4,gold,edge);
  });
}

function hut(k,x,y,large){
  const w=large?208:149,h=large?103:80;
  k.layer({x,y},()=>{
    k.poly([[0,-h],[w-36,-h],[w,8],[0,9]],'#524c47',edge);
    k.poly([[0,-h],[w-42,-h],[w-42,0],[0,0]],large?'#a76c51':'#9f795d',edge);
    k.poly([[w-42,-h],[w,-h+10],[w,8],[w-42,0]],'#795744',edge);
    for(let i=0;i<h;i+=9)k.line([[2,-i],[w-44,-i]],'#5c4a41',1.25);
    k.poly([[-13,-h+1],[w*.29,-h-43],[w*.72,-h-44],[w+8,-h+7],[w-42,-h+1],[w*.29,-h-31],[2,-h+8]],'#314b55',edge);
    k.line([[w*.29,-h-43],[w*.72,-h-44],[w+8,-h+7]],'#78918f',3);
    k.rr(large?40:51,large?-82:-60,large?86:42,large?82:60,3,'#263d43',{stroke:'#e4c292',width:3});
    if(large){
      k.poly([[52,-68],[114,-68],[124,-2],[44,-2]],'#567674',edge);
      k.line([[48,-51],[118,-51]],'#8ba099',2);
      k.line([[55,-8],[108,-69]],'#314c51',3);
      k.circle(11,-31,11,'#ebd6a1',edge);
      k.circle(11,-31,6,'#9d654d');
    }else{
      k.rr(14,-54,26,35,3,'#536a6b',edge);
      for(let i=0;i<3;i++)k.line([[19,-45+i*8],[35,-45+i*8]],'#cbd6c9',1.5);
      k.circle(84,-24,2,gold);
      k.line([[106,-8],[118,-8],[118,12],[148,23],[179,27]],'#3f5260',6);
      for(let j=0;j<4;j++){
        const age=(k.t*.72+j*.25)%1;
        k.ellipse(182,31,4+age*25,1+age*6,null,{stroke:'#d8eee1',width:2,alpha:.72*(1-age)});
      }
    }
    if(large)k.line([[0,9],[w,14]],'#c98c69',4);
  });
}

function paddle(k,x,y){
  k.layer({x,y},()=>{
    k.poly([[-45,-1],[2,-7],[4,10],[-43,16]],'#a78665',edge);
    k.rr(-12,-32,8,58,3,'#83634f',edge);
  });
  const bob=Math.sin(k.t*1.8)*2;
  k.layer({x,y:y+bob},()=>{
    k.ellipse(92,19,94,6,'#487b80',{alpha:.47});
    k.poly([[0,-11],[33,-23],[152,-23],[178,-11],[162,11],[24,12]],'#d7a158',edge);
    k.poly([[1,-9],[176,-9],[158,13],[29,14]],'#bf7950',edge);
    k.line([[13,-4],[166,-4]],'#f5d18f',3);
    k.rr(46,-38,69,29,[7,7,3,3],'#ead6ac',edge);
    k.line([[79,-36],[79,-11]],ink,2);
    k.line([[46,-30],[31,-58]],'#344e55',3);
    k.circle(30,-61,5,gold,edge);
    k.rr(117,-42,35,29,[7,7,4,4],'#608a8a',edge);
    k.line([[-8,-20],[16,-7]],'#e3c5a0',2.5);
  });
}

function windmill(k,x,y){
  k.layer({x,y},()=>{
    k.ellipse(45,4,57,9,'#38595255');
    k.poly([[0,4],[34,-132],[57,-132],[90,4],[82,4],[51,-125],[40,-125],[8,4]],'#607c78',edge);
    for(const [j,h] of [0,1,2,3].map(i=>[i,-i*31])){
      const inset=j*7;
      k.line([[inset+5,h],[86-inset,h],[inset+13,h-31],[78-inset,h-31],[inset+5,h]],'#567371',2.7);
    }
    k.poly([[47,-132],[103,-166],[125,-162],[118,-143],[58,-125]],'#7d9490',edge);
    k.layer({x:45,y:-139,rot:k.t*34},()=>{
      k.circle(0,0,59,null,{stroke:'#597775',width:3});
      for(let j=0;j<12;j++)k.layer({rot:j*30},()=>{
        k.poly([[2,-14],[5,-59],[17,-55],[11,-19]],j%3===0?'#8aa3a2':'#bac7b6',{stroke:'#4b6a6b',width:1.2});
      });
    });
    k.circle(45,-139,9,gold,edge);
    k.circle(45,-139,3,ink);
  });
}

function sampleHutch(k,x,y){
  k.layer({x,y},()=>{
    k.rect(0,-57,161,59,'#74624f',edge);
    k.poly([[-9,-54],[12,-101],[141,-101],[168,-54]],'#345664',edge);
    k.line([[2,-56],[158,-56]],'#7c9d97',3);
    k.rr(24,-49,108,38,3,'#b6ac84',edge);
    k.text('SAMPLING',78,-25,{size:14,tracking:2,fill:ink,small:true});
    for(const p of [17,145])k.rr(p,-54,8,59,2,'#a48462',edge);
  });
}

const sets={
  dock:{label:'TIMBER DOCK',x:1000,y:467,target:53,prop:dock,sky:'#70a9be',far:'#4d777c'},
  pumphouse:{label:'AERATOR PUMP HOUSE',x:1002,y:455,target:0,prop:(k,x,y)=>hut(k,x,y,false),sky:'#76a1b6',far:'#587779'},
  windmill:{label:'WINDMILL AERATOR',x:1001,y:485,target:6,prop:windmill,sky:'#90adbc',far:'#577a74'},
  bench:{label:'WATER TEST BENCH',x:1019,y:456,target:0,prop:sampleHutch,sky:'#81aebd',far:'#60847b'},
  boathouse:{label:'CEDAR BOATHOUSE',x:984,y:482,target:0,prop:(k,x,y)=>hut(k,x,y,true),sky:'#77a0b4',far:'#4f7479'},
  paddleboat:{label:'PADDLE BOAT BERTH',x:1000,y:478,target:8,prop:paddle,sky:'#81adbe',far:'#5b7c80'}
};

function landscape(k,set,lesson){
  k.rect(-140,-90,1590,890,k.lin(0,0,0,360,set.sky,'#d0dfcd','#f0d5a9'));
  const sun=lesson===3?320:185;
  k.circle(sun,173,84,k.rad(sun,173,84,'#fff4bd9e','#fff4bd00'));
  k.circle(sun,173,24,'#fff2c3');
  for(let i=0;i<7;i++){
    const x=((i*209+k.t*(4+i%2))%1500)-110,y=95+(i%4)*50;
    k.ellipse(x,y,76+i*5,4+i%3*2,'#f2ead1',{alpha:.35});
    k.ellipse(x-33,y-5,49,5,'#f2ead1',{alpha:.27});
  }
  for(let row=0;row<3;row++){
    const pts=Array.from({length:43},(_,j)=>{
      const x=j*39-155;
      return [x,267+row*27+Math.sin(j*.31+row*.77+lesson*.26)*22+Math.sin(j*.78+row)*10];
    });
    k.poly([...pts,[1490,383],[-155,383]],['#76999b',set.far,'#466966'][row]);
  }
  k.rect(-140,341,1590,480,k.lin(0,341,0,720,'#93b7ae','#5b9ba2','#2c677e'));
  k.line([[-130,341],[1440,341]],'#c9d4b3',3);
  for(let i=0;i<129;i++){
    const y=347+k.rnd(i,6)*405,d=(y-347)/405,x=((k.rnd(i,9)*1610+k.t*(3+d*9))%1610)-155;
    const w=5+k.rnd(i,8)*78*d;
    k.line([[x,y],[x+w*.58,y+.7],[x+w,y]],i%4===0?'#3f7889':i%5===0?'#f2dcaa':'#c6dfd3',1+d*1.3,{alpha:.19+Math.sin(k.t*1.5+i)*.12});
  }
  for(let i=0;i<12;i++){
    const y=352+i*9,x=sun+Math.sin(k.t*.8+i)*15;
    k.ellipse(x,y,22+i*2.2,1.3,'#fce5ad',{alpha:.42-i*.025});
  }
  k.poly([[1480,370],[1222,389],[1118,399],[1037,418],[946,429],[847,440],[745,463],[706,475],[770,497],[1017,516],[1257,591],[1480,640]],
    k.lin(0,390,0,620,'#739071','#697a57','#413f36'),edge);
  k.line([[706,475],[770,497],[1017,516],[1257,591],[1440,628]],'#b5a880',3);
  k.poly([[714,473],[781,455],[894,449],[1113,423],[1450,417],[1450,496],[1238,479],[1014,476],[796,482]],'#a58f6f');
  k.line([[724,474],[796,482],[1014,476],[1238,479],[1440,496]],'#d0b98d77',2);
  for(let i=0;i<39;i++){
    const x=773+k.rnd(i,10)*662,y=477+(x-770)*.072+k.rnd(i,11)*12;
    k.ellipse(x,y,1+k.rnd(i,12)*4,1,'#665c4c',{alpha:.5});
  }
  for(let i=0;i<15;i++){
    const x=731+i*47;
    reeds(k,x,457-(x-731)*.073,.32+k.rnd(i,16)*.36,i);
  }
}

function streaker(k,x,y,elapsed,lesson){
  const phase=(elapsed+lesson*.87)%17;
  if(phase>=13.2)return;
  const at=phase>=4.6&&phase<8.6,leaving=phase>=8.6;
  const aim=at?1:leaving?1-k.clamp((phase-8.6)/4.6):k.clamp(phase/4.6);
  const xNow=k.mix(x-265,x-15,aim),step=elapsed*18;
  const stride=Math.sin(step),hip=at?3.1*Math.sin(step*.83):0;
  const bob=at?0:Math.abs(stride)*3.5;
  k.ellipse(xNow,y+1,13,2.8,'#3f4444',{alpha:.27});
  k.layer({x:xNow,y:y-bob,sx:leaving?-1:1},()=>{
    const legs=at?[[[hip,-21],[-4,-10],[-10,0]],[[hip,-21],[6,-11],[1,0]]]
      :[[[0,-21],[stride*10,-11],[stride*14,0]],[[0,-21],[-stride*10,-12],[-stride*14,-2]]];
    const arms=at?[[[5,-38],[12,-32],[16,-45]],[[4,-38],[12,-44],[16,-50]]]
      :[[[1,-38],[-stride*11,-31],[-stride*10+4,-27]],[[1,-38],[stride*11,-31],[stride*14+4,-34]]];
    for(const pts of [...legs,...arms]){
      k.line(pts,'#645044',6);
      k.line(pts,'#d9a382',4);
    }
    k.line([[hip,-21],[at?5:1,-38]],'#645044',12);
    k.line([[hip,-21],[at?5:1,-38]],'#d9a382',9);
    k.ellipse(at?7:3,-47,6.5,7.5,'#d9a382',{stroke:'#645044',width:1.2});
    k.ellipse(at?5:1,-51,5.8,3.2,'#594744');
    const pixel=['#344747','#7c7772','#c99573','#555e60','#baa58b','#665449'];
    for(let j=0;j<12;j++)k.rect(hip-9+j%4*4.5,-26+Math.floor(j/4)*4,4.6,4.1,pixel[(j+Math.floor(elapsed*4))%pixel.length]);
  });
}

export function pond(k,place,lesson,elapsed,shot){
  const set=sets[place];
  k.cam({x:[640,628,655][shot],y:360,zoom:[1.01,1.045,1.075][shot]+Math.sin(elapsed*.16)*.009},()=>{
    landscape(k,set,lesson);
    for(let i=0;i<5;i++){
      const reflectY=set.y+18+i*9;
      k.ellipse(set.x+68+Math.sin(k.t+i)*8,reflectY,58-i*9,2.8,i%2?'#b99672':'#364d52',{alpha:.19-i*.02});
    }
    set.prop(k,set.x,set.y);
    streaker(k,set.x+set.target,set.y,elapsed,lesson);
    for(let i=0;i<7;i++){
      const x=set.x+set.target-288+i*7;
      reeds(k,x,set.y+5-i%3*3,.95+k.rnd(i,47)*.44,40+i);
    }
    k.poly([[-150,623],[-20,612],[108,622],[248,656],[321,706],[340,790],[-150,790]],
      k.lin(0,613,0,780,'#778464','#4b6354'));
    k.poly([[915,787],[1009,670],[1096,642],[1269,610],[1460,591],[1460,790]],
      k.lin(0,614,0,780,'#748363','#415a52'));
    for(let i=0;i<18;i++){
      const x=i<7?-25+i*55:835+(i-7)*47;
      const shore=i<7?622+Math.max(0,x-105)*.42:615+Math.max(0,1250-x)*.28;
      const y=shore+8+k.rnd(i,21)*54;
      reeds(k,x,y,.75+k.rnd(i,22)*.95,i);
    }
  });
}

function head(k,talking){
  k.rr(-23,-247,46,72,10,skin,edge);
  k.ellipse(-47,-261,11,16,skin,edge);
  k.ellipse(47,-261,11,16,skin,edge);
  k.rr(-46,-322,92,111,[30,30,36,36],lightSkin,edge);
  k.poly([[-46,-274],[-34,-264],[-27,-245],[-18,-251],[17,-251],[29,-243],[38,-267],[47,-274],
    [46,-246],[34,-218],[13,-207],[-11,-206],[-36,-222],[-46,-244]],beard,edge);
  for(const d of [-1,1]){
    k.line([[d*34,-235],[d*28,-224],[d*15,-219]],'#977d6a',1.8,{alpha:.75});
    k.line([[d*12,-288],[d*27,-291]],beard,3.2);
    k.circle(d*21,-270,14,'#f5deb933',{stroke:'#394b4d',width:3.4});
    if(k.t%5.3>5.14)k.line([[d*17,-269],[d*26,-269]],ink,2.6);
    else k.ellipse(d*21,-269,3.8,4.8,ink);
    k.line([[d*14,-278],[d*20,-282]],'#fff4de',1.6,{alpha:.65});
    k.line([[d*35,-273],[d*47,-278]],ink,2.5);
    k.line([[d*34,-258],[d*38,-255]],'#ac775a',1.7);
  }
  k.line([[-7,-271],[-3,-273],[3,-273],[7,-271]],ink,2.6);
  k.line([[0,-269],[6,-255],[-2,-253]],'#a97158',2.3);
  const mouth=talking?2+2.8*Math.abs(Math.sin(k.t*12)*Math.sin(k.t*8)):1.6;
  k.ellipse(0,-236,9,mouth,'#372f30');
  k.line([[-4,-229],[4,-230]],'#9f806c',1.3);
  k.ellipse(0,-313,80,15,'#88765b',edge);
  k.rr(-43,-351,87,43,[23,23,6,6],'#baa47a',edge);
  k.line([[-26,-342],[-29,-327],[-28,-312]],'#988765',1.5);
  k.line([[25,-341],[30,-326],[30,-312]],'#988765',1.5);
  k.rect(-42,-319,85,10,'#59696a');
  k.ellipse(0,-307,77,8,'#ad976f',edge);
}

function testBench(k,lesson){
  k.poly([[63,550],[542,550],[604,581],[31,581]],'#bc8f68',edge);
  k.rect(31,581,573,36,'#86634e',edge);
  for(let i=0;i<4;i++)k.line([[56+i*22,557],[577-i*18,578]],'#644d413e',1.4);
  for(let i=0;i<3;i++){
    const x=126+i*52;
    k.rr(x,504-i*4,35,58+i*4,6,'#d9e5d6',edge);
    k.rr(x+4,530+i*3,27,27-i*3,3,['#a6ad83','#d4a76f','#99b7aa'][i]);
    k.rr(x-1,503-i*4,37,10,3,'#476575',edge);
    k.line([[x+9,518],[x+9,553]],'#fffbdd',1.8);
  }
  k.rr(344,514,88,48,9,'#395563',edge);
  k.rr(353,521,59,24,3,'#a7c4b3',edge);
  k.text(lesson===5?'pH':'DO',382,539,{size:17,weight:800,fill:ink,small:true});
  k.circle(416,551,4,gold);
  k.line([[428,530],[457,535],[477,559],[495,559]],ink,3);
  k.rr(493,553,29,9,4,'#6e8784',edge);
  if(lesson===8){
    k.ellipse(464,571,28,9,paper,edge);
    k.poly([[464,571],[441,566],[450,563],[464,562]],ink);
    k.poly([[464,571],[487,575],[480,578],[464,579]],ink);
    k.line([[464,571],[469,561],[479,566]],'#705741',2);
  }
}

export function host(k,{talking,elapsed,shot,place,lesson}){
  const [x,y,s]=[[362,697,1.34],[336,733,1.51],[397,650,1.27]][shot];
  const g=talking?.5+.5*Math.sin(elapsed*2.1):.11;
  k.layer({x,y:y+Math.sin(elapsed*2)*1.5,scale:s},()=>{
    for(const dir of [-1,1]){
      const rise=dir>0?g:1-g*.36,hand=[dir*(128+rise*24),-116-rise*39],elbow=[dir*112,-144+rise*21];
      const arm=[[dir*74,-184],elbow,[hand[0]-dir*7,hand[1]+2]];
      k.line(arm,ink,36);
      k.line(arm,'#dccca9',29);
      k.line([[elbow[0],elbow[1]],[hand[0]-dir*9,hand[1]+2]],'#efe0c1',21);
      k.ellipse(hand[0],hand[1],14,10,lightSkin,edge);
      k.line([[hand[0]-dir*2,hand[1]-3],[hand[0]+dir*7,hand[1]-3]],'#a36f52',1.6);
    }
    k.rr(-92,-199,184,282,[26,26,12,12],'#e5d4b6',edge);
    head(k,talking);
    k.poly([[-44,-202],[-28,-216],[-23,-194],[0,-175],[24,-194],[30,-215],[47,-202],
      [27,-162],[1,-169],[-27,-162]],'#ede0c4',edge);
    k.rr(-7,-177,14,55,3,'#cbbb9c',{stroke:'#a2957c',width:1.4});
    for(let j=0;j<3;j++)k.circle(0,-169+j*13,2.4,'#6b746b');
    for(const d of [-1,1])k.layer({sx:d},()=>{
      k.poly([[42,-216],[69,-206],[92,-189],[89,-153],[79,-123],[94,83],[14,83],[10,-149]],'#506f81',edge);
      k.line([[44,-209],[18,-148],[23,74]],'#8ba0a4',2);
      k.rr(30,-114,48,34,5,'#658596',{stroke:'#344f5c',width:2});
      k.line([[34,-108],[74,-108]],'#adc2bc',1.7,{dash:[3,3]});
      k.rr(33,-55,48,30,5,'#5f7f92',{stroke:'#344f5c',width:2});
      k.circle(54,-107,2.7,gold);
    });
    k.rr(45,-168,21,13,2,'#be9b66',edge);
    k.line([[50,-162],[61,-162]],'#675846',1.4);
  });
  if(place==='bench')testBench(k,lesson);
}

function diagram(k,lesson,active){
  const x=379,y=115,light='#dbe6d5',blue='#56858b',accent='#a45b3b';
  k.circle(x,y,43,light);
  const dot=(dx,dy,j)=>k.circle(dx,dy,j===active?6:4,j===active?accent:blue);
  k.layer({x,y},()=>{
    if(lesson===2||lesson===3){
      for(let i=0;i<3;i++){
        const dy=i*17-17,c=i===active?accent:blue;
        k.line([[-27,dy],[-12,dy-3],[3,dy],[15,dy+2],[27,dy]],c,i===active?4:2);
      }
    }else if(lesson===4){
      k.arc(0,0,24,0,360,{stroke:blue,width:2});
      dot(0,-24,0);dot(21,12,1);dot(-21,12,2);
    }else if(lesson>=7){
      for(let i=0;i<3;i++){
        const dy=i*16-16;
        k.rr(-25,dy-5,10,10,2,null,{stroke:blue,width:1.8});
        if(i===active)k.line([[-25,dy],[-21,dy+4],[-13,dy-7]],accent,2.7);
        k.line([[-7,dy],[24-i*4,dy]],blue,2);
      }
    }else{
      const sway=Math.sin(k.t*1.4)*2;
      k.poly([[0,-27],[13,-11],[22,5],[20,16],[11,24],[-11,24],[-20,16],[-22,5],[-13,-11]],blue,edge);
      k.arc(0,9,12,90,175,{stroke:paper,width:2});
      for(let i=0;i<3;i++)k.circle(8-i*8+sway,9-i*8,i===active?4:2.4,i===active?gold:mist);
    }
  });
}

export function logbook(k,rows,focus,elapsed,lesson){
  k.layer({x:764,y:86-(1-k.clamp(elapsed*2.6))*8},()=>{
    k.rr(7,7,447,197,12,'#1835414d');
    k.rr(0,0,447,197,12,paper,edge);
    k.rr(11,10,425,43,6,ink);
    k.text(rows[0],32,39,{align:'left',size:22,fill:mist,tracking:2,max:370});
    for(let i=0;i<3;i++){
      const y=89+i*41,on=i===focus;
      k.line([[23,y+10],[324,y+10]],'#d0c3a6',1);
      if(on)k.rr(21,y-24,305,33,4,'#eacb95');
      k.circle(36,y-7,4.4,on?'#a45b3b':'#668788');
      k.text(rows[i+1],52,y,{align:'left',size:23,fill:ink,max:257});
    }
    diagram(k,lesson,focus);
  });
}

export function banner(k,topic,place){
  k.rr(44,56,577,76,9,deep);
  k.rect(45,56,6,76,gold);
  k.text(sets[place].label,69,84,{align:'left',size:19,tracking:3,fill:mist});
  k.text(topic,68,114,{align:'left',size:27,tracking:.7,fill:paper,max:530});
}

export function card(k,{eyebrow,title,sub,footer,progress}){
  k.rr(145,132,990,448,22,'#102d39ec',{stroke:gold,width:2.6});
  k.rr(161,148,958,416,14,null,{stroke:'#b8e5e045',width:1.4});
  for(let i=0;i<3;i++)k.ellipse(640,192,24+i*18,3+i*5,null,{stroke:mist,width:1.4,alpha:.66-i*.14});
  k.text(eyebrow,640,249,{size:19,fill:mist,tracking:5,max:860});
  k.text(title,640,364,{font:'Lora',size:93,fill:paper,max:875});
  k.text(sub,640,426,{size:25,fill:gold,max:848});
  k.line([[259,476],[1021,476]],'#b8e5e04a',2);
  k.line([[259,476],[259+762*progress,476]],gold,2.8);
  k.text(footer,640,525,{size:19,fill:paper,tracking:1,max:854});
}

export function credits(k){
  k.rr(52,179,590,344,17,'#102d39ef',{stroke:gold,width:2.5});
  k.text('STILL WATERS',82,249,{align:'left',size:57,font:'Lora',fill:paper});
  k.text('WITH OWEN HALVORSEN',85,292,{align:'left',size:20,tracking:3,fill:gold});
  k.line([[84,321],[603,321]],'#b8e5e06b',2);
  k.text('An illustrated RizzTV pond special',85,367,{align:'left',size:23,fill:paper});
  k.text('Original score / Captioned dialogue',85,408,{align:'left',size:21,fill:paper});
  k.text('FICTION · SYNTHETIC',85,476,{align:'left',size:19,tracking:3,fill:mist});
}
