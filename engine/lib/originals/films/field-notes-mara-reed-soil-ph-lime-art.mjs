export {host,printCard} from './field-notes-mara-reed-art.mjs';

const ink='#263b35',cream='#fbefd3',gold='#efbd62',mint='#b5ce8e';
const edge={stroke:ink,width:3};

function sprig(k,x,y,scale,i){
  k.layer({x,y,scale},()=>{
    const sway=Math.sin(k.t*2+i)*5;
    k.line([[0,0],[3,-34],[sway,-59]],'#b2b477',3);
    k.poly([[3,-24],[-25,-46],[-11,-43],[4,-33],[25,-52],[21,-39]],'#8b9a61');
  });
}

function horizon(k,elapsed,n,{sky,hill,field,track}){
  k.rect(-200,-100,1700,900,k.lin(0,30,0,493,sky,'#f5e2ba'));
  k.ellipse(185,166,85,85,k.rad(185,166,85,'#fff1b5','#fff0bb00'));
  k.circle(185,166,34,'#fce9ad');
  for(let i=0;i<6;i++){
    const x=((i*241+102+k.t*(5+i%3))%1590)-130,y=96+(i%3)*43;
    k.ellipse(x,y,83,12,'#fff5db',{alpha:.43});
    k.ellipse(x-34,y+3,62,10,'#fff7df',{alpha:.38});
  }
  for(let i=0;i<4;i++){
    const pts=Array.from({length:23},(_,j)=>[-180+j*76,282+i*31+
      Math.sin(j*.56+i+n*.28)*(41-i*7)+Math.sin(j*1.2+i)*10]);
    k.poly([...pts,[1492,535],[-180,535]],[hill,'#9a9e71',field,'#78845d'][i]);
  }
  k.rect(-140,408,1560,430,k.lin(0,411,0,739,field,'#394b38'));
  for(let i=0;i<13;i++){
    const x=-480+i*175,tip=620+(x-620)*.29;
    k.poly([[tip,410],[tip+11,410],[x+76,756],[x,756]],i%2?'#d2b56838':'#b6b46738');
  }
  k.poly([[624,430],[890,417],[1450,475],[1450,720],[1300,720],[980,588],[729,512]],track);
  k.line([[642,442],[739,506],[989,575],[1300,705]],'#f1cb8377',4);
  for(let i=0;i<54;i++){
    const x=735+k.rnd(i,34)*670,y=436+k.rnd(i,18)*290;
    if(x>740+(y-500)*1.8)k.ellipse(x,y,1+k.rnd(i,29)*5,1,'#634b33',{alpha:.19});
  }
  for(let i=0;i<17;i++){
    const x=i*51-34,y=533+k.rnd(i,3)*177;
    sprig(k,x,y,.46+(y-527)*.003,i+elapsed*.15);
  }
}

/** A two-wheeled lime spreader with a sloping steel box and drawbar. */
export function spreader(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(111,2,125,11,'#333f3650');
    k.line([[139,-46],[216,-34],[241,-54]],ink,9);
    k.line([[135,-48],[214,-35],[241,-54]],'#a4926c',5);
    for(const [cx,r] of [[132,28],[29,31]]){
      k.circle(cx,-r,r,'#35413b',edge);
      k.circle(cx,-r,r*.58,'#7a8a78');
      k.circle(cx,-r,r*.29,'#d3a467',edge);
    }
    k.poly([[-8,-109],[164,-109],[147,-45],[21,-45]],'#bc8054',edge);
    k.poly([[-8,-109],[19,-124],[175,-124],[164,-109]],'#eedbb1',edge);
    k.line([[6,-91],[155,-91]],'#f6cd80',4);
    k.line([[37,-76],[138,-76],[126,-58],[44,-58]],'#81583f',3);
  });
}

/** A glazed hoop house with a wooden kickboard and a green end door. */
export function greenhouse(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(112,3,126,10,'#333f3646');
    k.rr(48,-163,192,163,[77,74,8,0],k.lin(70,-160,230,0,'#d0e1cb','#7eae9d'),edge);
    for(const dx of [93,144,194])k.line([[dx+24,-156],[dx+49,-112],[dx+46,-1]],'#577f74',2);
    k.rr(0,-151,145,151,[72,72,0,0],k.lin(0,-151,141,0,'#e1edce','#99c2ae'),edge);
    k.rr(49,-99,48,99,[5,5,0,0],'#668c77',edge);
    k.rect(56,-91,34,48,'#bad2b9',edge);
    k.line([[0,-12],[143,-12],[240,-28]],'#f0de9c',6);
    k.line([[108,-95],[122,-106]],'#f5f2d5',3);
  });
}

/** A stationary lime hopper with braced legs and a gated chute. */
export function hopper(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(73,2,83,10,'#333f364e');
    k.line([[5,0],[22,-91],[127,-91],[146,0]],ink,9);
    k.line([[6,-14],[132,-54],[20,-54],[143,-13]],'#877757',4);
    k.poly([[0,-163],[152,-163],[145,-93],[94,-62],[57,-62],[9,-93]],'#879386',edge);
    k.poly([[0,-163],[23,-173],[165,-173],[152,-163]],'#d7d2b3',edge);
    k.poly([[14,-104],[139,-104],[91,-73],[62,-73]],'#627365');
    k.rect(55,-144,47,29,'#dcd1a2',edge);
    k.line([[61,-105],[79,-105],[85,-95]],'#f1c778',3);
    k.rr(60,-64,34,14,2,'#b99256',edge);
  });
}

/** A ribbed steel cistern with a low access valve. */
export function waterTank(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(89,4,100,12,'#333f364c');
    k.rr(0,-143,176,145,[28,28,11,11],k.lin(0,0,175,0,'#658e88','#aac0a5','#577a75'),edge);
    k.ellipse(88,-140,83,18,'#afc6b2',edge);
    for(let y=-113;y<-5;y+=18)k.line([[2,y],[174,y]],'#405d584c',3);
    k.rr(100,-165,46,13,3,'#526e64',edge);
    k.line([[152,-34],[164,-34],[171,-24],[185,-24]],'#304741',9);
    k.line([[168,-34],[178,-34]],'#cf9f58',5);
  });
}

/** A timber equipment shed with a recessed sliding bay. */
export function shed(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(103,3,110,10,'#333f364c');
    k.poly([[157,-124],[221,-143],[221,-12],[157,0]],'#88654e',edge);
    k.rect(0,-118,160,118,'#ba8e64',edge);
    for(let i=12;i<158;i+=14)k.line([[i,-117],[i,-2]],'#936b50',2);
    k.poly([[-13,-116],[62,-166],[148,-176],[231,-143],[176,-117],[74,-145]],'#526c65',edge);
    k.rect(40,-91,85,91,'#45564b',{stroke:'#e1c79a',width:5});
    k.rect(87,-89,35,86,'#946e50');
    k.line([[90,-18],[118,-45],[90,-67]],'#c5a77c',3);
    k.line([[20,-106],[145,-106]],'#604e42',3);
  });
}

/** An old farm windmill with turning vanes above a braced frame. */
export function windmill(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(47,1,53,7,'#333f364c');
    k.poly([[0,0],[29,-157],[72,-157],[100,0]],null,{stroke:'#526760',width:6});
    k.line([[9,-40],[89,-40],[18,-86],[80,-86],[27,-131],[74,-131]],'#60756c',3);
    k.poly([[62,-160],[139,-192],[151,-173],[144,-145],[62,-150]],'#ac8660',edge);
    k.layer({x:48,y:-166,rot:k.t*32},()=>{
      k.circle(0,0,51,null,{stroke:'#78887c',width:2});
      for(let i=0;i<10;i++)k.layer({rot:i*36},()=>{
        k.poly([[0,-12],[4,-49],[23,-47],[16,-30]],'#b9c3aa',{stroke:'#536b61',width:1.5});
      });
      k.circle(0,0,9,'#cb9e5e',edge);
    });
  });
}

const sets={
  spreader:{label:'LIME SPREADER LANE',x:954,y:494,s:.97,contact:21,prop:spreader,extra:shed,sky:'#99c0c1',hill:'#738f72',field:'#6e8056',track:'#c39f73'},
  bench:{label:'SOIL TEST BENCH',x:1015,y:498,s:.82,contact:14,prop:windmill,extra:greenhouse,sky:'#a1bdcd',hill:'#808f7a',field:'#7a8057',track:'#bba57f'},
  hopper:{label:'LIME LOADING BAY',x:982,y:482,s:.92,contact:8,prop:hopper,extra:spreader,sky:'#a9b9a8',hill:'#879878',field:'#79764c',track:'#c6a175'},
  greenhouse:{label:'HOOP HOUSE ROW',x:922,y:489,s:1,prop:greenhouse,extra:waterTank,sky:'#88b6b8',hill:'#7a996e',field:'#64815b',track:'#bb9b6a'},
  tank:{label:'CISTERN CROSSING',x:994,y:501,s:.97,prop:waterTank,extra:windmill,sky:'#93b0c5',hill:'#7e9a87',field:'#687957',track:'#b79c79'},
  shed:{label:'EQUIPMENT SHED',x:965,y:505,s:1,prop:shed,extra:hopper,sky:'#b7b5ac',hill:'#968e6e',field:'#827849',track:'#c8a37b'}
};

function streaker(k,x,y,elapsed,n){
  const u=(elapsed+n*1.23)%18;
  const pressed=u>=6&&u<10;
  const face=u>=10?-1:1,gait=elapsed*16;
  const px=pressed?x-8:u<6?k.mix(x-240,x-8,u/6):k.mix(x-8,x-240,(u-10)/8);
  const hip=pressed?3.2*Math.sin(gait):0;
  const bob=pressed?0:-Math.abs(Math.sin(gait))*4;
  const skin='#d99e77',shadow='#7b5547';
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

/** A farm lane staged with Mara’s distant, pixel-censored background runner. */
export function farm(k,place,n,elapsed,shot){
  const set=sets[place];
  k.cam({x:642+(shot===2?11:0),y:360,zoom:1.04+(shot===2?.035:.012)*Math.sin(elapsed*.13)},()=>{
    horizon(k,elapsed,n,set);
    set.extra(k,654,422,.34);
    set.prop(k,set.x,set.y,set.s);
    streaker(k,set.x+(set.contact??0),set.y,elapsed,n);
  });
}

function diagram(k,kind,active){
  const base='#6c8661',bright='#b46645',pick=i=>i===active?bright:base;
  k.circle(390,125,49,'#dce2b9');
  switch(kind){
    case 'phScale':
      for(let i=0;i<3;i++){
        const x=357+22*i;
        k.rr(x,117,21,15,3,['#b46645','#d2ae66','#6c8661'][i]);
        k.text(String(i+5),x+10,149,{size:13,fill:ink,small:true});
      }
      if(active===0)k.line([[365,114],[365,107],[389,107],[389,114]],ink,2);
      if(active===1)k.poly([[367,114],[361,106],[373,106]],ink);
      break;
    case 'exchange':
      k.poly([[355,138],[372,129],[387,132],[405,124],[422,133],[427,153],[355,153]],base);
      for(const [label,x,y,row] of [['H⁺',368,111,0],['H⁺',384,135,1],['Al³⁺',410,123,1]]){
        k.circle(x,y,12,pick(row),{stroke:cream,width:1});
        k.text(label,x,y+4,{size:12,fill:cream,small:true});
      }
      break;
    case 'nitrification':
      k.rr(352,102,31,21,6,pick(0));
      k.rr(397,102,31,21,6,pick(0));
      k.text('NH₄⁺',368,117,{size:12,fill:cream,small:true});
      k.text('NO₃⁻',413,117,{size:12,fill:cream,small:true});
      k.line([[385,112],[394,112]],pick(0),2);
      k.poly([[395,112],[390,108],[390,116]],pick(0));
      k.circle(390,140,13,pick(1));
      k.text('H⁺',390,145,{size:13,fill:cream,small:true});
      break;
    case 'bars':
      for(let i=0;i<3;i++){
        const y=103+i*19;
        k.rr(359,y,62,9,4,'#bac99e');
        k.rr(359+6*i,y,43-i*4,9,4,pick(i));
      }
      break;
    case 'sieve':
      k.line([[359,108],[366,122],[414,122],[421,108]],pick(1),4);
      k.line([[365,114],[415,114]],base,2,{dash:[3,4]});
      for(const [i,x,y,r] of [[0,368,101,6],[0,388,105,4],[0,410,98,6],[2,375,135,3],[2,393,145,2],[2,407,136,2],[2,386,154,2]])
        k.circle(x,y,r,pick(i));
      break;
    case 'bag':
      k.poly([[373,99],[407,99],[402,112],[413,145],[403,153],[377,153],[367,145],[378,112]],active<0?base:bright,{stroke:ink,width:2});
      k.circle(390,129,12,cream);
      k.text('Ca',390,134,{size:14,fill:ink,small:true});
      break;
    case 'plan':
      for(let i=0;i<3;i++){
        const y=109+i*17;
        k.rr(364,y-7,13,13,3,null,{stroke:base,width:2});
        if(i<=active)k.line([[366,y],[370,y+4],[379,y-8]],bright,3);
        k.line([[385,y],[414-i*4,y]],base,3);
      }
      break;
  }
}

/** Grower’s notebook with caption-synchronized highlighting. */
export function notebook(k,rows,focus,elapsed,kind){
  const x=757,y=97,w=462,h=204;
  k.layer({x,y:y+(1-k.clamp(elapsed*2))*-13,alpha:k.clamp(elapsed*3+.3)},()=>{
    k.rr(7,8,w,h,12,'#263b354a');
    k.rr(0,0,w,h,12,cream,{stroke:ink,width:4});
    k.rr(11,11,w-22,47,6,ink);
    k.text(rows[0],31,43,{align:'left',size:23,fill:gold,tracking:2,max:w-62});
    const active=focus??-1;
    for(let i=1;i<4;i++){
      const y=60+i*42,on=i===1+active;
      if(on)k.rr(20,y-26,295,34,5,'#e4d4a8');
      k.circle(38,y-7,5,on?'#b46645':'#78956c');
      k.text(rows[i],57,y,{align:'left',size:24,fill:ink,max:250});
    }
    diagram(k,kind,active);
  });
}

export function banner(k,topic,place){
  k.rr(41,52,625,79,10,ink);
  k.rect(41,52,8,79,gold);
  k.text(sets[place].label,70,81,{align:'left',size:18,tracking:3,fill:mint,small:true});
  k.text(topic,70,114,{align:'left',size:29,tracking:1,fill:cream,max:573});
}
