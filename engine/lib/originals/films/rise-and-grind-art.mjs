const ink='#25343b', cream='#fff0cf', brass='#f2b870', orange='#b6573b', teal='#4d7776';
const edge={stroke:ink,width:3};
const dark='#182c33';

function bricks(k,x,y,w,h,fill,mortar){
  k.rect(x,y,w,h,fill);
  k.layer({clip:[x,y,w,h]},()=>{
    for(let r=0;r<h/25;r++){
      const yy=y+r*25;
      k.line([[x,yy],[x+w,yy]],mortar,2);
      for(let xx=x-35+(r%2)*35;xx<x+w;xx+=70)k.line([[xx,yy],[xx,yy+25]],mortar,2);
    }
  });
}

function sack(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.poly([[-24,0],[-30,-9],[-23,-48],[-17,-59],[21,-58],[25,-47],[29,-8],[22,0]],'#c6a67a',edge);
    k.line([[-17,-50],[20,-50]],'#8e6753',2);
    k.line([[-17,-21],[16,-21]],'#ae5c48',6);
  });
}

function crate(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.rr(-39,-39,78,39,3,'#967455',edge);
    for(const z of [-28,-15])k.line([[-34,z],[34,z]],'#6a534a',3);
    k.rr(-11,-34,22,7,3,ink);
  });
}

function oven(k,x,y){
  k.rr(x,y,249,216,9,'#5a6668',edge);
  k.rect(x+8,y+9,233,18,'#9ba6a1');
  for(let i=0;i<3;i++){
    const yy=y+36+i*55;
    k.rr(x+11,yy,207,48,5,'#30393c',edge);
    k.rr(x+21,yy+7,156,31,6,k.lin(x,yy,x,yy+38,'#451d20','#a94326','#e68941'));
    k.line([[x+42,yy+30],[x+151,yy+30]],'#f6ac59',2);
    k.line([[x+73,yy+13],[x+147,yy+13]],'#a7afaa',5);
    k.circle(x+228,yy+19,4,i===1?'#ffe196':'#ba6954');
  }
  for(const xx of [x+24,x+221])k.rect(xx,y+216,11,20,ink);
}

function mixer(k,x,y){
  k.rr(x+96,y-220,65,196,17,teal,edge);
  k.rr(x+9,y-225,164,63,19,'#789693',edge);
  k.rr(x+22,y-212,55,26,5,ink);k.circle(x+34,y-199,5,'#ed956a');
  k.line([[x+49,y-165],[x+49,y-142],[x+76,y-130],[x+45,y-113],[x+72,y-101]],'#a3b3b1',8);
  k.ellipse(x+64,y-114,64,15,'#d9d7b9',edge);
  k.poly([[x,y-114],[x+128,y-114],[x+113,y-60],[x+93,y-48],[x+29,y-48],[x+11,y-65]],
    k.lin(x,y,x+128,y,'#9fa9a4','#e4ddc6','#839998'),edge);
  k.line([[x+7,y-105],[x+121,y-105]],'#f2ede1',3);
  k.rr(x-5,y-38,179,35,9,'#47706f',edge);
}

function silo(k,x,y){
  k.poly([[x-7,y-21],[x+9,y-99],[x+199,y-99],[x+214,y-21]],'#a5afa6',edge);
  for(const xx of [x+26,x+180])k.line([[xx,y-73],[xx,y+5]],'#6c7b78',10);
  k.poly([[x+5,y-286],[x+96,y-334],[x+203,y-286]],'#a4b2a7',edge);
  k.rr(x,y-288,209,193,12,k.lin(x,y,x+209,y,'#8a9a93','#dbd9bd','#9fab9f'),edge);
  for(let i=0;i<8;i++)k.line([[x+6,y-276+19*i],[x+202,y-276+19*i]],'#879891',2);
  k.line([[x+12,y-123],[x-42,y-123],[x-91,y-214],[x-181,y-214]],'#728887',13);
  k.line([[x+12,y-126],[x-40,y-126],[x-89,y-217],[x-181,y-217]],'#b6bfaa',4);
}

function van(k,x,y){
  k.poly([[x,y-45],[x+9,y-129],[x+35,y-155],[x+210,y-155],[x+258,y-112],[x+284,y-102],
    [x+293,y-63],[x+286,y-28],[x+8,y-28]],'#d6b984',edge);
  k.poly([[x+189,y-139],[x+205,y-139],[x+240,y-105],[x+189,y-105]],'#50706c',edge);
  k.rect(x+12,y-76,274,15,'#ae553d');
  k.rect(x+279,y-86,11,11,'#fff0b7');
  for(const xx of [x+56,x+236]){
    k.circle(xx,y-28,23,ink);k.circle(xx,y-28,10,'#a9aa99');
  }
  loaf(k,x+106,y-108,.48);
  k.line([[x+172,y-143],[x+172,y-39]],'#9a8064',2);
}

function rack(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.rr(0,-187,128,175,4,'#899499',edge);
    k.rect(8,-178,112,153,'#344751');
    for(let i=0;i<5;i++){
      const yy=-146+i*27;
      k.rect(8,yy,112,5,'#b8bbb0');
      for(const xx of [33,64,95])k.ellipse(xx,yy-4,11,6,i%2?'#b67851':'#dda86b',edge);
    }
    for(const xx of [14,113])k.circle(xx,-9,8,ink);
  });
}

function loaf(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(0,5,52,11,'#402e2b',{alpha:.22});
    k.rr(-46,-29,92,34,[17,17,12,12],'#ad5d36',edge);
    k.ellipse(0,-23,43,19,'#d9954d',edge);
    for(const xx of [-20,0,20])k.line([[xx-6,-17],[xx-1,-27],[xx+7,-31]],'#ffe0a1',4);
  });
}

function jar(k,x,y,s,level=.55){
  k.layer({x,y,scale:s},()=>{
    k.rr(-23,-77,46,76,8,'#aad0c4',edge);
    k.rr(-19,-4-64*level,38,64*level,5,'#d5a778');
    k.line([[-14,-66],[-14,-13]],'#f7eee2',3);
    for(const [xx,yy,r] of [[-4,-13,2],[10,-18,3],[1,-32,3],[10,-46,2]]){
      if(yy>-4-64*level)k.circle(xx,yy,r,'#f5d59c');
    }
    k.rr(-26,-83,52,11,3,teal,edge);
    k.line([[-22,-27],[22,-27]],'#a95343',3);
  });
}

const sets={
  oven:{label:'DECK OVEN BAY',target:944,floor:501,wall:'#8d7169',ground:'#77676b'},
  mixer:{label:'SPIRAL MIXER FLOOR',target:962,floor:501,wall:'#8c9790',ground:'#687f7e'},
  silo:{label:'EXTERIOR FLOUR SILO',target:1000,floor:492,wall:'#986a57',ground:'#7f7770'},
  yard:{label:'DELIVERY VAN YARD',target:987,floor:511,wall:'#8d716e',ground:'#716c75'},
  dock:{label:'LOADING DOCK',target:965,floor:476,wall:'#9b8274',ground:'#7c7572'},
  courtyard:{label:'PROOFING COURTYARD',target:993,floor:507,wall:'#9b7564',ground:'#77817e'}
};

function backlot(k,place,set){
  const indoors=place==='mixer'||place==='oven';
  const wallY=indoors?-80:145;
  k.bg(k.lin(0,0,0,500,'#8eafb2','#ebc2a3'));
  if(!indoors){
    k.circle(645,100,58,'#e4b68e');
    k.poly([[-80,257],[15,186],[96,225],[165,135],[247,189],[370,205],[473,303],[-80,316]],'#788488');
  }
  bricks(k,indoors?-80:208,wallY,indoors?1440:1152,428-wallY,set.wall,'#554f5266');
  k.rect(208,144,1152,10,'#53565d');
  k.rect(-80,413,1440,11,'#3b4d5266');
  k.rect(-80,424,1440,400,k.lin(0,424,0,720,set.ground,'#424f58'));
  for(const xx of [75,340,605,870,1135,1400])k.line([[628+(xx-628)*.37,424],[xx,790]],'#4b505952',2);
  for(const yy of [452,495,556,641])k.line([[-80,yy],[1360,yy]],'#c4b6a740',2);
  k.rect(590,218,121,116,'#414f53',edge);
  k.rect(597,225,107,102,indoors?'#a8a789':'#779092');
  k.line([[653,225],[653,328]],'#4c5a58',5);
  k.line([[598,276],[704,276]],'#4c5a58',5);
  const x=set.target, y=set.floor;
  if(place==='oven'){
    oven(k,x+6,y-236);
    oven(k,410,251);
    for(const [xx,rot] of [[900,-16],[921,-9]])k.layer({x:xx,y:479,rot},()=>{
      k.line([[0,0],[0,-132]],'#ba8b66',6);k.rr(-12,-147,24,27,4,'#cba37a',edge);
    });
  }else if(place==='mixer'){
    mixer(k,x+2,y);
    k.line([[735,405],[912,405]],'#a3acab',8);
    for(const xx of [743,900])k.line([[xx,407],[xx,470]],'#596868',7);
    for(const xx of [770,830])k.rr(xx,374,52,28,6,'#a7b3b0',edge);
    sack(k,1177,485,1);sack(k,1219,492,.8);
  }else if(place==='silo'){
    k.rr(725,322,137,25,5,dark);
    k.text('FLOUR INTAKE',793,340,{size:15,fill:cream,small:true});
    silo(k,x+6,y);
    for(const xx of [823,862])sack(k,xx,444,.55);
  }else if(place==='yard'){
    van(k,x+6,y);
    crate(k,785,475,.72);crate(k,830,478,.8);
    k.line([[959,553],[1216,553]],'#e8af68',4,{dash:[23,14]});
  }else if(place==='dock'){
    k.rect(x+4,267,246,186,'#4e5b60',edge);
    for(let yy=277;yy<448;yy+=14)k.line([[x+9,yy],[x+245,yy]],'#889899',3);
    k.poly([[863,450],[1280,450],[1344,473],[832,473]],'#c3aa92',edge);
    k.rect(832,472,518,18,'#727676',edge);
    k.line([[847,478],[1330,478]],'#deac59',3,{dash:[18,10]});
    k.rect(1088,448,119,12,'#745943',edge);
    sack(k,1115,449,.92);sack(k,1171,449,.92);
    k.line([[1072,496],[1159,496],[1167,461],[1159,449]],'#ad6548',6);
    for(const xx of [1080,1155])k.circle(xx,499,5,ink);
  }else{
    rack(k,x+4,y,1.05);rack(k,824,474,.78);
    k.rr(1132,311,128,46,5,'#697b7c',edge);
    for(let i=0;i<5;i++)k.line([[1142,318+7*i],[1248,318+7*i]],'#a5aaa0',2);
    k.line([[1153,469],[1256,469]],'#bec1b4',7);
    for(const xx of [1156,1252]){
      k.line([[xx,470],[xx,520]],'#647978',5);k.circle(xx,521,6,ink);
    }
    loaf(k,1201,468,.55);
  }
}

function streaker(k,target,floor){
  const cycle=k.t%19;
  const contact=cycle>=6&&cycle<11;
  const direction=cycle>=11?-1:1;
  const stride=9*Math.sin(k.t*17);
  const sway=contact?3.1*Math.sin(k.t*17):0;
  const x=contact?target-13:cycle<6?k.mix(target-259,target-13,cycle/6):k.mix(target-13,target-259,(cycle-11)/8);
  const lift=contact?0:Math.abs(stride)*.4;
  const skin='#d99d7d', shade='#7f5046';
  k.ellipse(x,floor+1,14,3,'#3a3436',{alpha:.45});
  k.layer({x,y:floor-lift,sx:direction},()=>{
    const hips=[sway,-21], shoulder=[contact?4:0,-37];
    const limbs=contact?[[hips,[-4,-11],[-10,0]],[hips,[3,-11],[1,0]],
      [shoulder,[12,-33],[18,-37]],[shoulder,[13,-44],[18,-47]]]:
      [[hips,[stride,-10],[stride*1.5,0]],[hips,[-stride,-12],[-stride*1.5,-2]],
        [shoulder,[-stride,-29],[-stride+5,-26]],[shoulder,[stride,-29],[stride+5,-31]]];
    for(const points of limbs){k.line(points,shade,5);k.line(points,skin,3);}
    k.line([hips,shoulder],shade,12);k.line([hips,shoulder],skin,9);
    k.ellipse(contact?6:1,-47,6,7,skin,{stroke:shade,width:1.5});
    k.ellipse(contact?5:0,-51,5.5,3,'#514347');
    const pixels=['#4c4950','#817478','#bba79a','#6a6466','#a78a7e'];
    for(let i=0;i<12;i++)k.rect(sway-8+4*(i%4),-26+4*Math.floor(i/4),4.05,4.05,pixels[(i+Math.floor(k.t*8))%pixels.length]);
  });
}

/** Six bakery locations with independent background action. */
export function bakery(k,place,elapsed,shot){
  const set=sets[place];
  k.cam({x:[640,655,623][shot]+Math.sin(elapsed*.22)*4,y:[360,346,370][shot],
    zoom:[1.04,1.095,1.025][shot]+.008*Math.sin(elapsed*.33)},()=>{
    backlot(k,place,set);
    streaker(k,set.target,set.floor);
  });
}

function thermometer(k,x,y,s){
  k.layer({x,y,scale:s,rot:19},()=>{
    k.line([[0,2],[0,-39]],'#a5aeab',4);
    k.rr(-9,-80,18,43,5,orange,edge);
    k.rr(-5,-72,10,11,2,'#e0deaa');
  });
}

function scraper(k,x,y,s){
  k.layer({x,y,scale:s,rot:-16},()=>{
    k.rr(-24,-41,48,41,4,'#c3c8bd',edge);
    k.rr(-27,-48,54,13,5,teal,edge);
    k.line([[-18,-8],[17,-8]],'#f1ebd9',2);
  });
}

function face(k,talking,t){
  const skin='#b97655';
  k.rr(-19,-220,38,65,12,skin,edge);
  for(const d of [-1,1])k.ellipse(d*53,-250,10,17,skin,edge);
  k.rr(-52,-310,104,119,[34,34,41,41],skin,edge);
  k.poly([[-51,-251],[-51,-291],[-38,-314],[13,-325],[46,-314],[55,-296],[49,-256],[38,-277],
    [30,-298],[0,-287],[-32,-285],[-44,-258]],'#302b2a',edge);
  k.line([[-43,-299],[-29,-310],[8,-316],[27,-313]],'#5c463c',3);
  for(const d of [-1,1]){
    k.line([[d*14,-263],[d*26,-266],[d*34,-263]],'#382d2b',4);
    if(Math.sin(t*1.77)>.997)k.line([[d*16,-251],[d*30,-251]],ink,2);
    else{k.ellipse(d*22,-251,8,5,'#ffe9cf');k.circle(d*22,-251,3.4,ink);}
  }
  k.line([[1,-253],[-3,-238],[4,-236]],'#8e503c',2.4);
  k.line([[-15,-215],[-8,-219],[8,-219],[16,-215]],'#714236',4);
  const mouth=talking?2+4*Math.abs(Math.sin(t*13)):1.4;
  k.ellipse(0,-217,11,mouth,'#512e2c');
  if(mouth>3)k.line([[-6,-218],[6,-218]],'#f8dcbc',2);
  k.line([[-10,-205],[9,-205]],'#8a553f',3);
}

/** Tomas at his workbench, in chambray and a flour-dusted apron. */
export function host(k,{talking,elapsed,shot,prop}){
  const gesture=talking?.5+.5*Math.sin(elapsed*2.1):.25;
  const x=[331,360,314][shot],y=[559,607,537][shot],s=[1.20,1.35,1.12][shot];
  const bob=y+Math.sin(elapsed*1.7)*1.6;
  k.layer({x,y:bob,scale:s,clip:[-205,-350,410,350+(554-bob)/s]},()=>{
    k.rr(-101,-175,202,244,[38,38,12,12],'#688eae',edge);
    for(let i=-75;i<=75;i+=15)k.line([[i,-162],[i,50]],'#b3d0dd33',1);
    k.poly([[-44,-178],[-8,-153],[-27,-135],[-62,-162]],'#a5c0ca',edge);
    k.poly([[44,-178],[8,-153],[27,-135],[62,-162]],'#a5c0ca',edge);
    k.poly([[-68,-160],[-55,-164],[-42,-110],[42,-110],[55,-164],[68,-160],
      [59,-100],[79,69],[-79,69],[-59,-100]],'#cea16f',edge);
    k.rr(-36,-66,72,52,7,'#b68a62',edge);
    k.line([[-29,-56],[29,-56]],'#f3c997',2,{dash:[2,4]});
    for(let i=0;i<33;i++){
      const xx=(i*73)%141-70, yy=(i*41)%145-85;
      if(Math.abs(xx)<53+(yy+85)*.12)k.circle(xx,yy,1+(i%4)*.55,'#f8dfb1',{alpha:.51});
    }
    for(const d of [-1,1]){
      const handX=d*(131+gesture*(d===1?17:4)), handY=d===1?-48-gesture*45:-45+gesture*11;
      const shoulder=[d*86,-148],elbow=[d*112,-83],cuff=[d*119,-70];
      k.line([shoulder,elbow,cuff],ink,37);k.line([shoulder,elbow,cuff],'#668dae',30);
      k.line([elbow,cuff],'#9cb7c2',24);
      k.line([cuff,[handX,handY]],'#845640',20);k.line([cuff,[handX,handY]],'#bd815c',16);
      if(d===1){
        if(prop==='jar')jar(k,handX+7,handY+13,.59,.6);
        if(prop==='scraper')scraper(k,handX+6,handY+7,.66);
        if(prop==='thermometer')thermometer(k,handX+3,handY+22,.66);
      }
      k.ellipse(handX-1,handY,10,9,'#bc7b56',edge);
    }
    face(k,talking,elapsed);
  });
  k.poly([[47,528],[569,528],[635,570],[12,570]],'#c39c72',edge);
  k.rect(13,570,621,57,'#886449',edge);
  for(const yy of [582,613])k.line([[23,yy],[618,yy]],'#b88a63',2);
  k.poly([[84,540],[199,540],[211,560],[71,560]],'#b3c6bb',edge);
  k.line([[87,548],[199,548]],'#d9e1c8',2);
  jar(k,117,540,.72,.63);
  loaf(k,506,548,1.08);
}

function diagram(k,lesson,focus,elapsed){
  const u=.5+.5*Math.sin(elapsed*1.7), active=[orange,teal,'#966738'][focus]??'#837465';
  k.rr(330,64,127,110,8,'#ead9b5');
  k.layer({x:393,y:121},()=>{
    if([0,2,6].includes(lesson)){
      jar(k,0,40,1.05,(lesson===6?.56:.49)+u*.15);
      for(let i=0;i<3;i++)k.circle(31+i*7,-11-i*10,2.4,active);
    }else if(lesson===1){
      k.line([[-44,15],[44,15]],ink,3);
      for(let i=0;i<5;i++){
        k.rr(-40+i*18,-21+5*(i%2),13,35-5*(i%2),3,i<3?'#bb8763':teal);
      }
      k.line([[-25,29],[25,29]],active,3);
    }else if(lesson===3||lesson===7){
      k.ellipse(0,3,44,28,'#c59764',edge);
      for(let i=1;i<=3;i++)k.ellipse(0,2,12+i*7,7+i*5,null,{stroke:i===2?active:'#996d51',width:2});
      k.ellipse(0,0,23,13,'#f6d99f',{stroke:active,width:2});
    }else if(lesson===4){
      for(let r=-2;r<=2;r++){
        k.line([[-42,r*13],[-19,r*13+5*u],[4,r*13-8*u],[22,r*13+6*u],[42,r*13]],r%2?teal:active,3);
      }
    }else if(lesson===5){
      thermometer(k,-16,24,.96);
      for(let i=0;i<5;i++)k.line([[8,-26+i*13],[i%2?25:36,-26+i*13]],active,2);
    }else{
      loaf(k,0,10,.87);
      for(let i=-1;i<=1;i++)k.line([[i*22+3,-22],[i*22,-30-u*6],[i*22+5,-39-u*6]],active,2.5);
    }
  });
}

/** The lesson’s three notebook rows and the working illustration. */
export function notebook(k,rows,focus,elapsed,lesson){
  const y=82-8*(1-k.clamp(elapsed*3));
  k.layer({x:738,y,alpha:k.clamp(.45+elapsed*3)},()=>{
    k.rr(6,7,474,190,10,'#222e384f');
    k.rr(0,0,474,190,10,cream,edge);
    k.rr(11,11,452,43,6,dark);
    k.text(rows[0],24,40,{size:23,tracking:1.9,align:'left',fill:brass,max:427});
    for(let i=0;i<3;i++){
      const yy=66+i*37,on=focus===i;
      if(on)k.rr(16,yy,300,31,5,'#edc78e');
      k.circle(30,yy+15,4,on?orange:teal);
      k.text(rows[i+1],44,yy+22,{size:23,align:'left',fill:ink,max:260});
    }
    diagram(k,lesson,focus,elapsed);
  });
}

export function banner(k,topic,place){
  k.rr(42,51,635,77,8,dark);
  k.rect(42,51,7,77,orange);
  k.text(sets[place].label,67,81,{size:19,tracking:2.2,align:'left',fill:brass});
  k.text(topic,67,113,{size:28,tracking:.6,align:'left',fill:cream,max:588});
}

export function printCard(k,{eyebrow,title,sub,footer,progress}){
  k.rr(134,106,1012,468,24,dark,{stroke:brass,width:3});
  k.rr(147,119,986,442,17,null,{stroke:'#bb946986',width:1.5});
  loaf(k,640,185,.94);
  k.text(eyebrow,640,242,{size:22,tracking:4,fill:brass,max:840});
  k.text(title,640,350,{size:91,font:'Bitter',fill:cream,max:874});
  k.text(sub,640,416,{size:27,tracking:.7,fill:brass,max:850});
  k.line([[267,465],[1013,465]],'#9f8066',2);
  k.line([[267,465],[267+746*progress,465]],brass,3);
  k.text(footer,640,514,{size:20,tracking:1.4,fill:cream,max:850});
}
