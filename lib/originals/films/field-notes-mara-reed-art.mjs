const ink='#263b35', cream='#fbefd3', gold='#efbd62', mint='#b5ce8e';
const edge={stroke:ink,width:4};
const colors={
  field:['#91bdb9','#f5e1a7','#7f9560','#6b773d','#bb985e'],
  bench:['#97b8c4','#f2e3ba','#82926f','#7c804f','#bfa475'],
  barn:['#aac0b5','#f4dca2','#8d9462','#766d44','#b59971'],
  tractor:['#91b5bc','#f6e3af','#829a76','#667d55','#bc9e69'],
  silo:['#95aebd','#f8ddb0','#8e987a','#7b7956','#b89773'],
  fence:['#759ca9','#f3cc8b','#81855d','#6a6845','#b68154']
};

function sprig(k,x,y,s,phase,color){
  const sway=Math.sin(k.t*2+phase)*6;
  k.layer({x,y,scale:s},()=>{
    k.line([[0,0],[0,-29],[sway,-65]],color,4);
    for(const d of [-1,1]){
      k.poly([[0,-17],[d*17,-43],[d*28,-46],[d*19,-28]],color);
      k.poly([[sway*.4,-35],[d*13+sway,-57],[d*20+sway,-59],[d*10+sway,-42]],color);
    }
  });
}

function horizon(k,place,n){
  const [sky,light,hill,field,path]=colors[place];
  k.rect(-200,-100,1700,900,k.lin(0,30,0,508,sky,light));
  k.ellipse(178,166,84,84,k.rad(178,166,84,'#fff4c5','#fff0bb00'));
  k.circle(178,166,34,'#f9e6a7');
  for(let i=0;i<6;i++){
    const x=((i*239+102+k.t*(5+i%3))%1590)-130,y=95+(i%3)*47;
    k.ellipse(x,y,84,12,'#fff1ce',{alpha:.33});
    k.ellipse(x-35,y+4,63,10,'#fff8df',{alpha:.35});
  }
  for(let i=0;i<4;i++){
    const pts=Array.from({length:23},(_,j)=>[-180+j*76,286+i*25+Math.sin(j*.56+i+n*.3)*(48-i*8)+Math.sin(j*1.2+i)*10]);
    k.poly([...pts,[1492,535],[-180,535]],[hill,'#899566',field,'#747d49'][i]);
  }
  k.rect(-140,407,1560,430,k.lin(0,410,0,735,field,'#394b38'));
  for(let i=0;i<13;i++){
    const x=-470+i*174,tip=620+(x-620)*.29;
    k.poly([[tip,409],[tip+13,409],[x+80,756],[x,756]],i%2?'#d2b56838':'#b6b46738');
  }
  k.poly([[470,423],[881,422],[1450,520],[1450,720],[1240,720],[985,587],[719,510]],path);
  k.line([[472,425],[729,505],[998,581],[1240,720]],'#f1cb8377',4);
  for(let i=0;i<70;i++){
    const x=730+k.rnd(i,54)*660,y=444+k.rnd(i,22)*240;
    if(x>700+(y-500)*2)k.ellipse(x,y,1+k.rnd(i,29)*6,1,'#634b33',{alpha:.19});
  }
  for(let i=0;i<18;i++){
    const x=-35+i*47,y=517+k.rnd(i,3)*183;
    sprig(k,x,y,.4+(y-510)*.003,i,n===8?'#92ae59':'#a6aa5a');
  }
}

function barn(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.poly([[22,0],[257,0],[257,-113],[218,-153],[104,-153]],'#743e31',edge);
    k.rect(0,-133,197,133,'#a95a43',edge);
    for(let i=12;i<191;i+=15)k.line([[i,-132],[i,0]],'#7e4739',1.8);
    k.poly([[-11,-128],[27,-178],[97,-198],[166,-177],[208,-128],[197,-122],[165,-161],[97,-181],[36,-162],[1,-123]],'#354843',edge);
    k.rr(58,-90,78,90,2,'#6d4836',{stroke:cream,width:5});
    k.line([[60,-87],[134,-3],[134,-87],[60,-3]],'#e1c691',4);
    k.rect(80,-138,34,23,'#31433c',{stroke:cream,width:4});
  });
}
function silo(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(57,3,66,10,'#343b3547');
    k.rr(0,-190,111,192,13,k.lin(0,0,111,0,'#8d9990','#dce2c7','#9da493'),edge);
    k.poly([[-4,-185],[9,-210],[55,-238],[102,-210],[116,-185]],'#736653',edge);
    for(let y=-174;y<0;y+=14)k.line([[4,y],[107,y]],'#646e644a',2);
    k.line([[86,-177],[86,1]],'#4b5a51',3);
    k.line([[102,-177],[102,1]],'#4b5a51',3);
    for(let y=-170;y<0;y+=12)k.line([[86,y],[102,y]],'#4b5a51',2);
  });
}
function tractor(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(84,0,95,7,'#303c354d');
    k.rr(10,-111,68,91,7,'#5d7d61',edge);
    k.rect(20,-104,47,35,'#b8d0bf',edge);
    k.rr(69,-76,106,41,7,'#bd9d50',edge);
    k.line([[138,-75],[138,-112],[145,-116]],ink,6);
    k.line([[165,-67],[165,-48]],cream,3);
    for(const [cx,r] of [[46,38],[144,25]]){
      k.circle(cx,-r,r,'#2f3b33',edge);
      k.circle(cx,-r,r*.65,'#7b806b',{stroke:'#415349',width:3});
      k.circle(cx,-r,r*.39,'#be9d63',edge);
    }
  });
}
function fence(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    for(const dy of [-39,-21])k.rect(0,dy,207,10,'#ad8860',{stroke:'#4e5940',width:2});
    for(const dx of [0,67,135,203])k.rr(dx,-55,11,58,3,'#d2ac79',{stroke:'#585941',width:2});
  });
}
const sets={
  field:{x:916,y:460,scale:.76,prop:barn,extra:fence,label:'NORTH FIELD'},
  bench:{x:945,y:491,scale:.8,prop:fence,extra:silo,label:'SOIL TEST BENCH'},
  barn:{x:956,y:502,scale:.93,prop:barn,extra:tractor,label:'IMPLEMENT BARN'},
  tractor:{x:955,y:487,scale:.98,prop:tractor,extra:barn,label:'TRACTOR YARD'},
  silo:{x:992,y:492,scale:.79,prop:silo,extra:barn,label:'SILO LANE'},
  fence:{x:942,y:498,scale:1.05,prop:fence,extra:silo,label:'ROTATION STRIP'}
};

function streaker(k,x,y,elapsed,n){
  const u=(elapsed+n*1.23)%18;
  const pressed=u>=6&&u<10;
  const face=u>=10?-1:1,gait=elapsed*16;
  const px=pressed?x-8:u<6?k.mix(x-240,x-8,u/6):k.mix(x-8,x-240,(u-10)/8);
  const hip=pressed?3.2*Math.sin(gait):0;
  const bob=pressed?0:-Math.abs(Math.sin(gait))*4;
  const skin='#d99e77', shadow='#7b5547';
  k.ellipse(px,y+1,13,3,'#433f34',{alpha:.28});
  k.layer({x:px,y:y+bob,sx:face,sy:1,scale:1.04},()=>{
    const stride=Math.sin(gait);
    const limbs=pressed?[[[hip+1,-23],[-4,-12],[-11,0]],[[hip,-24],[4,-12],[2,0]],[[4,-40],[12,-33],[14,-47]],[[3,-39],[11,-41],[14,-53]]]
      :[[[0,-23],[stride*10,-13],[stride*15,0]],[[0,-23],[-stride*10,-13],[-stride*15,-2]],[[1,-42],[-stride*10,-35],[-stride*11+4,-31]],[[0,-42],[stride*11,-36],[stride*10+5,-30]]];
    for(const pts of limbs){k.line(pts,shadow,5.3);k.line(pts,skin,3.5);}
    k.line([[hip,-22],[pressed?4:1,-42]],shadow,12);
    k.line([[hip,-22],[pressed?4:1,-42]],skin,10);
    k.ellipse(pressed?5:2,-52,6.4,8,skin,{stroke:shadow,width:1.3});
    k.ellipse(pressed?4:1,-56,5.5,3.6,'#6a4b40');
    const mosaic=['#433d39','#806f63','#d6ae89','#696260','#a78d77','#4d514e'];
    for(let i=0;i<12;i++)k.rect(hip-8+i%4*4,-28+Math.floor(i/4)*4,4.1,4.1,mosaic[(i+Math.floor(gait/4))%mosaic.length]);
  });
}

/** A patterned farm landscape, including the distant yard action. */
export function farm(k,place,n,elapsed,shot){
  const set=sets[place];
  k.cam({x:642+(shot===2?11:0),y:360,zoom:1.04+(shot===2?.035:.012)*Math.sin(elapsed*.13)},()=>{
    horizon(k,place,n);
    set.extra(k,680,416,.35);
    set.prop(k,set.x,set.y,set.scale);
    streaker(k,set.x,set.y,elapsed,n);
  });
}

function face(k,talking){
  const sk='#c98b61',lit='#dfaa77';
  k.rr(-25,-245,50,81,12,sk,edge);
  k.ellipse(-44,-255,13,16,sk,edge);k.ellipse(44,-255,13,16,sk,edge);
  k.rr(-43,-315,86,101,[25,25,40,40],lit,edge);
  k.poly([[-41,-298],[-30,-303],[-29,-266],[-40,-249]],'#704a36');
  k.poly([[42,-298],[30,-303],[35,-264],[42,-249]],'#704a36');
  const blink=k.t%5.9>5.73;
  for(const d of [-1,1]){
    k.line([[d*11,-276],[d*24,-277]],'#563e31',3.5);
    if(blink)k.line([[d*13,-266],[d*23,-266]],ink,2.5);
    else k.ellipse(d*18,-266,3.4,4.5,ink);
    for(let i=0;i<3;i++)k.circle(d*(18+i*5),-253+(i%2)*2,1.2,'#a55e47');
  }
  k.line([[2,-264],[6,-253],[1,-251]],'#a46447',2.5);
  const mouth=talking?2+2.5*Math.abs(Math.sin(k.t*15)*Math.sin(k.t*7)):1.3;
  k.ellipse(0,-235,10,mouth,'#714635');
  k.ellipse(0,-311,78,15,'#89704a',edge);
  k.rr(-41,-353,82,49,[22,22,6,6],gold,edge);
  k.rect(-39,-319,78,12,'#825038');
  k.ellipse(0,-304,74,10,'#e0b267',edge);
}

/** Mara fronts the camera; her performance only responds to her own lesson. */
export function host(k,{talking,elapsed,shot,place}){
  const x=place==='bench'?365:[330,382,395][shot],y=[620,664,599][shot],s=[1.32,1.47,1.23][shot];
  const gesture=talking?Math.sin(elapsed*2.4)*.5+.5:.16;
  k.layer({x,y:y+Math.sin(elapsed*2.1)*1.4,scale:s},()=>{
    k.rr(-94,-184,188,306,[38,38,12,12],'#b9644e',edge);
    for(let i=-70;i<90;i+=28)k.line([[i,-161],[i,119]],'#eb998055',2);
    for(let i=-160;i<121;i+=19)k.line([[-92,i],[92,i]],'#763e3d5a',2);
    k.poly([[-30,-186],[0,-157],[-23,-143],[-49,-179]],cream,edge);
    k.poly([[30,-186],[0,-157],[23,-143],[49,-179]],cream,edge);
    k.poly([[-60,-166],[-45,-165],[-39,-112],[39,-112],[45,-165],[60,-166],[59,-108],[72,120],[-72,120],[-59,-108]],'#486964',edge);
    k.rr(-28,-93,56,37,4,'#5d8577',{stroke:'#344d46',width:2});
    k.line([[-19,-86],[19,-86]],'#b6c3a3',1.8,{dash:[3,4]});
    for(const d of [-1,1])k.circle(d*50,-118,4,gold);
    face(k,talking);
    for(const [dir,end] of [[-1,[-116,-48+gesture*16]],[1,[135+gesture*26,-54-gesture*69]]]){
      const elbow=[dir*109,-85],wrist=[end[0]-dir*5,end[1]+9],arm=[[dir*79,-151],elbow,wrist];
      k.line(arm,ink,36);k.line(arm,'#a65748',28);
      k.line([[elbow[0],elbow[1]],[wrist[0],wrist[1]]],'#d38264',18);
      k.ellipse(end[0],end[1],13,10,'#dc9c6c',edge);
      k.line([[end[0]+dir*3,end[1]-4],[end[0]+dir*9,end[1]-5]],'#9f6349',1.5);
    }
    k.rr(-7,-158,14,16,3,ink);k.circle(1,-154,2,'#a7b394');
  });
  if(place==='bench'){
    k.poly([[72,544],[571,544],[634,582],[35,582]],'#bd9966',edge);
    k.rect(35,582,599,43,'#99744f',edge);
    for(let i=0;i<3;i++){
      const x=146+i*84;
      k.rr(x,497,54,58,7,'#c4cfb6',edge);
      k.rr(x+5,520+i*4,44,30-i*4,5,['#6f503c','#9b7555','#785b43'][i]);
      k.rr(x-2,493,58,9,3,'#627d6f',edge);
    }
  }
}

function diagram(k,kind,active){
  const base='#6c8661',bright='#b46645';
  k.circle(390,125,49,'#dce2b9');
  switch(kind){
    case 'cycle':
      k.arc(390,125,28,0,360,{stroke:base,width:3});
      for(let i=0;i<3;i++){
        const a=(i/3-.25)*Math.PI*2;
        k.circle(390+28*Math.cos(a),125+28*Math.sin(a),i===active?9:6,i===active?bright:base);
      }
      break;
    case 'bag':
      k.poly([[373,99],[407,99],[402,112],[413,145],[403,153],[377,153],[367,145],[378,112]],base,{stroke:ink,width:2});
      k.circle(390,129,11,'#fbefd3');
      k.text('N',390,135,{size:16,fill:ink,small:true});
      break;
    case 'drop':
      k.poly([[390,93],[409,122],[412,138],[407,150],[390,156],[374,149],[368,138],[372,122]],base,{stroke:ink,width:2});
      k.arc(390,134,13,185,292,{stroke:cream,width:3});
      break;
    case 'sample':
      for(let i=0;i<3;i++){
        const x=366+i*19;
        k.rr(x,102,12,46,4,cream,{stroke:base,width:2});
        k.rr(x+2,120+i*4,8,25-i*4,2,i===active?bright:base);
      }
      break;
    case 'plan':
      for(let i=0;i<3;i++){
        const y=109+i*17;
        k.rr(364,y-7,13,13,3,null,{stroke:base,width:2});
        if(i<=active)k.line([[366,y],[370,y+4],[379,y-8]],bright,3);
        k.line([[385,y],[414-i*4,y]],base,3);
      }
      break;
    default:
      sprig(k,390,153,.83,2,base);
      k.line([[368,150],[412,150]],bright,2);
  }
}

/** Grower’s notebook graphic, kept above the action lane. */
export function notebook(k,rows,beat,elapsed,lesson){
  const x=757,y=97,w=462,h=204;
  k.layer({x,y:y+(1-k.clamp(elapsed*2))*-13,alpha:k.clamp(elapsed*3+.3)},()=>{
    k.rr(7,8,w,h,12,'#263b354a');
    k.rr(0,0,w,h,12,cream,edge);
    k.rr(11,11,w-22,47,6,ink);
    k.text(rows[0],31,43,{align:'left',size:23,fill:gold,tracking:2,max:w-62});
    const active=Math.floor(beat*3/7);
    for(let i=1;i<4;i++){
      const y=60+i*42,on=i===1+active;
      if(on)k.rr(20,y-26,295,34,5,'#e4d4a8');
      k.circle(38,y-7,5,on?'#b46645':'#78956c');
      k.text(rows[i],57,y,{align:'left',size:24,fill:ink,max:250});
    }
    diagram(k,['sprig','cycle','bag','drop','bag','sample','sample','plan','sprig','plan'][lesson],active);
  });
}

export function banner(k,topic,place){
  k.rr(41,52,625,79,10,ink);
  k.rect(41,52,8,79,gold);
  k.text(sets[place].label,70,81,{align:'left',size:18,tracking:3,fill:mint,small:true});
  k.text(topic,70,114,{align:'left',size:29,tracking:1,fill:cream,max:573});
}

export function printCard(k,{eyebrow,title,sub,footer,progress=1}){
  k.rr(138,123,1004,467,22,'#182e2bd9',{stroke:'#f1bd65',width:3});
  k.rr(151,136,978,441,17,null,{stroke:'#f1bd655c',width:2});
  k.text(eyebrow,640,234,{size:22,fill:mint,tracking:5,max:875});
  k.text(title,640,348,{size:95,font:'Bitter',fill:cream,max:875});
  k.text(sub,640,414,{size:28,fill:gold,max:850});
  k.line([[262,472],[1018,472]],'#a8b4896b',2);
  k.line([[262,472],[262+756*progress,472]],gold,3);
  k.text(footer,640,526,{size:19,fill:cream,tracking:1,max:850});
}
