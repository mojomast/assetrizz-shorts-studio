export {host,printCard} from './field-notes-mara-reed-art.mjs';

const ink='#263b35', cream='#fbefd3', gold='#efbd62', mint='#b5ce8e';
const edge={stroke:ink,width:4};

function landscape(k,colors,n){
  const [sky,light,hill,field,path]=colors;
  k.rect(-200,-100,1700,920,k.lin(0,30,0,510,sky,light));
  k.circle(176,171,77,k.rad(176,171,77,'#fff4c5','#fff0bb00'));
  k.circle(176,171,31,'#f9e6a7');
  for(let i=0;i<6;i++){
    const x=(96+i*229+k.t*(4+i%3))%1530-130,y=103+i%3*52;
    k.ellipse(x,y,81,10,'#fff1ce',{alpha:.43});
    k.ellipse(x-38,y+6,62,9,'#fff8df',{alpha:.3});
  }
  for(let i=0;i<4;i++){
    const pts=Array.from({length:23},(_,j)=>[-180+j*76,277+i*28+Math.sin(j*.57+i+n*.3)*(45-i*7)+Math.sin(j*1.2+i)*9]);
    k.poly([...pts,[1492,510],[-180,510]],[hill,'#899566',field,'#747d49'][i]);
  }
  k.rect(-140,413,1560,430,k.lin(0,413,0,735,field,'#3c503c'));
  for(let i=0;i<15;i++){
    const x=-520+i*167,tip=565+(x-565)*.28;
    k.poly([[tip,411],[tip+14,411],[x+82,762],[x,762]],i%2?'#e5c37b49':'#a5b66952');
  }
  k.poly([[599,447],[1141,413],[1440,470],[1440,779],[1270,779],[1010,600],[836,530]],path);
  k.line([[616,452],[838,532],[1010,601],[1240,756]],'#f1cb8377',3);
  for(let i=0;i<45;i++){
    const y=460+k.rnd(i,22)*240,x=674+(y-460)*2+k.rnd(i,54)*550;
    k.ellipse(x,y,1+k.rnd(i,29)*5,1,'#634b33',{alpha:.22});
  }
  for(let i=0;i<22;i++){
    const x=-33+i*43,y=520+k.rnd(i,3)*181,h=27+(y-520)*.24,sway=Math.sin(k.t*1.7+i)*5;
    k.line([[x,y],[x+sway,y-h]],'#a2aa69',3);
    for(const d of [-1,1])k.poly([[x,y-11],[x+d*13,y-h*.67],[x+d*23,y-h*.72],[x+d*16,y-h*.42]],'#a2aa69');
  }
}

/** Timber compost bay, with an aerating windrow and steam. */
export function compostBay(k){
  k.ellipse(101,-1,108,9,'#443c3542');
  k.poly([[0,-79],[22,-113],[204,-113],[204,-3],[0,-3]],'#8d6c50',edge);
  k.rect(21,-98,182,82,'#6e5643',edge);
  for(const y of [-82,-62,-42])k.line([[24,y],[202,y]],'#b4926a',3);
  k.poly([[18,-5],[31,-34],[63,-60],[96,-64],[126,-79],[153,-61],[187,-56],[209,-5]],'#584836',edge);
  for(let i=0;i<33;i++){
    const x=40+k.rnd(i,17)*150,y=-8-k.rnd(i,20)*26;
    k.ellipse(x,y,2+k.rnd(i,28)*5,2,i%2?'#a1845f':'#846347');
  }
  k.line([[5,-78],[5,-2]],'#b4926a',8);
  k.line([[208,-104],[208,-3]],'#b4926a',9);
  for(let i=0;i<5;i++){
    const u=(k.t*.35+i*.21)%1,x=50+i*29+Math.sin(k.t*1.5+i)*7;
    k.ellipse(x,-68-u*66,9+u*11,4+u*6,'#fff6df',{alpha:.42*Math.sin(u*Math.PI)});
  }
}

function tire(k,x,r){
  k.circle(x,-r,r,'#333d34',edge);
  k.circle(x,-r,r*.65,'#75806f',{stroke:'#4c5a4d',width:3});
  k.circle(x,-r,r*.32,'#cfab6f',edge);
}

/** Towed box spreader with a steel floor and a rear beater. */
export function manureSpreader(k){
  k.ellipse(116,1,123,8,'#443c3542');
  k.line([[7,-28],[31,-28],[58,-43],[212,-43],[240,-26]],ink,8);
  k.poly([[13,-84],[209,-93],[208,-48],[30,-48]],'#ab694e',edge);
  k.poly([[13,-84],[44,-111],[197,-114],[209,-93]],'#5e4d3b',edge);
  for(const x of [41,72,103,134,165,196])k.line([[x,-85],[x+2,-51]],'#d78964',4);
  k.circle(22,-57,16,'#9e9b75',edge);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    k.line([[22+12*Math.cos(a),-57+12*Math.sin(a)],[22+21*Math.cos(a),-57+21*Math.sin(a)]],ink,3);
  }
  tire(k,79,28);tire(k,174,28);
}

/** Chevron-bladed roller-crimper on a three-point hitch. */
export function rollerCrimper(k){
  k.ellipse(103,0,107,8,'#443c3542');
  k.rr(3,-65,189,63,26,k.lin(0,-66,0,1,'#9a9b7c','#6f806e','#4f6256'),edge);
  k.ellipse(18,-34,15,29,'#aeb098',edge);
  for(const y of [-59,-44,-27,-11]){
    k.line([[30,y],[69,y+6],[107,y],[145,y+6],[182,y]],'#334e43',4);
    k.line([[31,y-2],[69,y+4],[107,y-2],[145,y+4],[180,y-2]],'#c1b38d',2);
  }
  k.poly([[46,-69],[103,-117],[168,-69],[151,-69],[103,-103],[64,-69]],'#b77851',edge);
  k.rr(96,-123,16,17,5,gold,edge);
  k.line([[19,-35],[48,-70],[170,-70]],ink,6);
}

/** No-till seed drill with seed box, drawbar and disk openers. */
export function noTillDrill(k){
  k.ellipse(108,0,117,7,'#443c3542');
  k.line([[4,-61],[4,-36],[177,-39],[226,-26]],ink,9);
  for(let i=0;i<6;i++)k.ellipse(31+i*27,-13,13,12,'#667768',{stroke:ink,width:3});
  for(let i=0;i<6;i++)k.line([[31+i*27,-55],[45+i*27,-21]],ink,4);
  k.poly([[4,-88],[181,-88],[173,-53],[20,-53]],'#668e73',edge);
  k.rr(2,-98,183,13,4,'#d8ad5a',edge);
  for(const x of [32,63,94,125,156])k.line([[x,-82],[x+5,-57]],'#a1af7e',3);
  tire(k,50,21);tire(k,178,24);
}

/** Hoop house with a shaded frame and beds in silhouette. */
export function hoopHouse(k){
  k.ellipse(112,-1,118,8,'#443c3542');
  k.poly([[0,0],[0,-62],[14,-95],[49,-123],[89,-133],[183,-131],[217,-103],[228,-74],[228,0]],'#c0ceb0',edge);
  k.poly([[0,0],[0,-62],[14,-95],[49,-123],[89,-133],[121,-119],[139,-93],[145,-57],[145,0]],'#dde1b6',edge);
  k.line([[92,-132],[121,-119],[139,-93],[145,-57],[145,0]],'#687d68',3);
  k.line([[145,-61],[228,-78]],'#687d68',3);
  k.line([[178,0],[178,-63],[169,-97],[151,-121]],'#839982',2);
  k.rr(52,-76,46,76,4,'#587465',{stroke:ink,width:3});
  k.poly([[58,-9],[93,-9],[85,-22],[68,-22]],'#a2ad77');
  k.line([[74,-22],[74,-68]],'#c3cfae',2);
  k.line([[11,-40],[44,-40]],'#a1b090',3);
}

function bale(k,x,y,r){
  k.rr(x,y-r*2,r*1.7,r*2,r*.9,'#b08c4d',edge);
  k.ellipse(x+r*.43,y-r,r*.76,r,'#d0af63',edge);
  for(let i=0;i<4;i++)k.ellipse(x+r*.43,y-r,r*(.15+i*.15),r*(.19+i*.18),null,{stroke:'#8e733f',width:2});
  k.line([[x+r*1.09,y-r*1.92],[x+r*1.2,y-r*1.38],[x+r*1.2,y-r*.56],[x+r*1.06,y-r*.13]],'#e8cc83',2);
}

/** Round straw bales with visible wrap and rolled ends. */
export function strawStack(k){
  k.ellipse(100,-1,111,8,'#443c3542');
  bale(k,80,-68,31);
  bale(k,124,-4,36);
  bale(k,10,-3,39);
  bale(k,72,0,38);
}

const sets={
  hoop:{label:'COVER TRIAL PLOT',x:972,y:481,s:1,prop:hoopHouse,colors:['#9cbfbb','#f7e2aa','#8b9e67','#6f8554','#b7a175']},
  bales:{label:'STRAW & HAY YARD',x:1008,y:487,s:1,prop:strawStack,colors:['#9daeb8','#f6d593','#979c6b','#7c8050','#c1a171']},
  drill:{label:'NO-TILL DRILL',x:962,y:500,s:1,prop:noTillDrill,colors:['#89b4b8','#efe7ba','#829d73','#637b50','#ac9976']},
  roller:{label:'ROLLER-CRIMPER',x:997,y:470,s:1.02,prop:rollerCrimper,colors:['#9ab5c0','#f2e0ab','#809674','#6d814c','#b5a66f']},
  compost:{label:'COMPOST PAD',x:970,y:496,s:1.03,prop:compostBay,colors:['#a7bbc1','#eed8ab','#8d9878','#717d58','#aa9379']},
  spreader:{label:'MANURE SPREADER',x:957,y:478,s:.97,prop:manureSpreader,colors:['#8eafb7','#f2d3a2','#8b9b7e','#6a7b59','#ba966b']}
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

/** Farmyard coverage with the action held behind Mara’s notebook. */
export function farm(k,place,n,elapsed,shot){
  const {x,y,s,prop,colors}=sets[place];
  k.cam({x:[642,636,653][shot],y:360,zoom:1.04+(shot===2?.035:.012)*Math.sin(elapsed*.13)},()=>{
    landscape(k,colors,n);
    k.layer({x:681,y:428,scale:.27},place==='hoop'?()=>strawStack(k):()=>hoopHouse(k));
    if(place==='compost'){
      k.poly([[778,469],[1144,454],[1272,505],[1272,554],[935,554]],'#b3a68c');
      k.line([[935,554],[1272,554]],'#746953',3);
      k.line([[872,514],[1239,494]],'#887e68',2);
    }
    k.layer({x,y,scale:s},()=>prop(k));
    streaker(k,x,y,elapsed,n);
  });
}

function diagram(k,kind,active){
  const greens=['#6b8866','#92a365','#547566'];
  const color=i=>i===active?'#b46645':greens[i];
  k.layer({x:389,y:131},()=>{
    switch(kind){
      case 'roots':
        k.line([[-33,1],[33,1]],'#a18c62',2);
        k.line([[0,24],[2,0],[0,-34]],color(0),3);
        for(const d of [-1,1]){
          k.ellipse(d*13,-21,13,5,color(0),{rot:d*25});
          k.line([[1,7],[d*12,15],[d*20,30]],color(1),2.5);
          k.circle(d*12,15,4,color(2));
        }
        break;
      case 'ratio':
        k.line([[-27,23],[27,23]],'#a18c62',2);
        for(let i=0;i<3;i++)k.rr(-27+i*19,22-[30,49,17][i],13,[30,49,17][i],2,color(i));
        break;
      case 'grass':
      case 'mix':
        k.line([[-34,23],[33,23]],'#a18c62',2);
        k.line([[-20,22],[-24,-7],[-22,-26]],color(0),3);
        for(let i=0;i<4;i++)k.ellipse(-22+(i%2?-4:4),-23-i*5,6,3,color(0),{rot:i%2?24:-24});
        k.line([[1,23],[3,-17],[9,-28]],color(1),3);
        k.poly([[-7,12],[4,-3],[16,-7],[10,6]],color(1));
        k.line([[21,23],[21,-9]],color(2),3);
        k.ellipse(24,-14,7,5,color(2));
        if(kind==='mix')k.ellipse(21,22,7,14,color(2));
        break;
      case 'pile':
        k.poly([[-32,20],[-19,-3],[0,-12],[16,-5],[32,20]],color(1));
        k.line([[-31,23],[31,23]],color(2),3);
        for(let i=-1;i<=1;i++)k.line([[i*14,-16],[i*14+3,-24],[i*14,-32]],color(0),2.5);
        break;
      case 'sample':
        k.rr(-23,-30,46,55,5,cream,{stroke:color(0),width:3});
        k.rect(-24,-33,48,9,color(0));
        k.rr(-19,-2,38,23,3,color(1));
        for(let i=0;i<3;i++)k.line([[8,-13+i*10],[16,-13+i*10]],color(2),2);
        break;
      case 'crumb':
        for(const [x,y,rx,ry,i] of [[-19,0,13,9,0],[14,-8,14,10,1],[-1,20,17,9,1],[23,18,8,6,1]])
          k.ellipse(x,y,rx,ry,color(i));
        k.line([[0,-33],[0,-13],[-4,-17],[0,-12],[4,-17]],color(2),2.5);
        break;
      case 'trial':
        for(let i=0;i<3;i++)k.poly([[-25+i*19,-24],[-13+i*19,-24],[-16+i*22,24],[-31+i*22,24]],color(i));
        break;
    }
  });
}

/** Series notebook with lesson-specific diagrams and a caption-driven highlight. */
export function notebook(k,rows,focus,elapsed,kind){
  const x=757,y=97,w=462,h=204;
  k.layer({x,y:y+(1-k.clamp(elapsed*2))*-13,alpha:k.clamp(elapsed*3+.3)},()=>{
    k.rr(7,8,w,h,12,'#263b354a');
    k.rr(0,0,w,h,12,cream,edge);
    k.rr(11,11,w-22,47,6,ink);
    k.text(rows[0],31,43,{align:'left',size:23,fill:gold,tracking:2,max:w-62});
    for(let i=1;i<4;i++){
      const y=60+i*42,on=i===1+focus&&focus!==null;
      if(on)k.rr(20,y-26,295,34,5,'#e4d4a8');
      k.circle(38,y-7,5,on?'#b46645':'#78956c');
      k.text(rows[i],57,y,{align:'left',size:24,fill:ink,max:250});
    }
    diagram(k,kind,focus);
  });
}

export function banner(k,topic,place){
  k.rr(41,52,625,79,10,ink);
  k.rect(41,52,8,79,gold);
  k.text(sets[place].label,70,81,{align:'left',size:18,tracking:3,fill:mint,small:true});
  k.text(topic,70,114,{align:'left',size:29,tracking:1,fill:cream,max:573});
}
