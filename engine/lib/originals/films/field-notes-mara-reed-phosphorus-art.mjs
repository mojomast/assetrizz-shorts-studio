const ink='#263b35', cream='#fbefd3', gold='#efbd62', mint='#b5ce8e';
const edge={stroke:ink,width:4};
const colors={
  planter:['#8fb9ba','#f4dfa6','#7c9362','#68763f','#ba975d'],
  lab:['#95b6c3','#f1e2b8','#80916d','#787d4d','#bda273'],
  shed:['#a5bdb3','#f3daa0','#8a9260','#746b43','#b3966e'],
  tank:['#8eb2bc','#f5e1ad','#7f9874','#647a53','#b99b66'],
  greenhouse:['#94b9b4','#f6e4b4','#7e9867','#637c4d','#b79a68'],
  buffer:['#7a9fad','#f2cd8d','#7c8d5e','#647549','#b48657']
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
  k.ellipse(196,158,84,84,k.rad(196,158,84,'#fff4c5','#fff0bb00'));
  k.circle(196,158,34,'#f9e6a7');
  for(let i=0;i<6;i++){
    const x=((i*243+88+k.t*(5+i%3))%1590)-130,y=90+(i%3)*46;
    k.ellipse(x,y,84,12,'#fff1ce',{alpha:.33});
    k.ellipse(x-35,y+4,63,10,'#fff8df',{alpha:.35});
  }
  for(let i=0;i<4;i++){
    const pts=Array.from({length:23},(_,j)=>[-180+j*76,286+i*25+Math.sin(j*.54+i+n*.37)*(46-i*8)+Math.cos(j*1.15+i)*9]);
    k.poly([...pts,[1492,535],[-180,535]],[hill,'#889566',field,'#727b48'][i]);
  }
  k.rect(-140,407,1560,430,k.lin(0,410,0,735,field,'#394b38'));
  for(let i=0;i<13;i++){
    const x=-470+i*174,tip=620+(x-620)*.29;
    k.poly([[tip,409],[tip+13,409],[x+80,756],[x,756]],i%2?'#d2b56838':'#b6b46738');
  }
  if(place==='buffer'){
    k.poly([[390,420],[660,428],[1440,472],[1440,518],[650,456],[390,438]],'#6695a3');
    for(let i=0;i<8;i++){
      const rx=520+i*105+Math.sin(k.t*1.8+i)*8,ry=440+i*5.5;
      k.line([[rx,ry],[rx+34,ry+2]],'#d8eef077',2.2);
    }
  }
  k.poly([[470,423],[881,422],[1450,520],[1450,720],[1240,720],[985,587],[719,510]],path);
  k.line([[472,425],[729,505],[998,581],[1240,720]],'#f1cb8377',4);
  for(let i=0;i<70;i++){
    const x=730+k.rnd(i,61)*660,y=444+k.rnd(i,31)*240;
    if(x>700+(y-500)*2)k.ellipse(x,y,1+k.rnd(i,37)*6,1,'#634b33',{alpha:.19});
  }
  for(let i=0;i<18;i++){
    const x=-35+i*47,y=517+k.rnd(i,7)*183;
    sprig(k,x,y,.4+(y-510)*.003,i,place==='buffer'?'#89aa5c':'#a2a858');
  }
}

/** Row-crop planter toolbar with fertilizer hoppers and coulter wheels. */
export function planter(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(98,2,108,8,'#303c3547');
    k.rect(0,-58,192,14,'#4d6b57',edge);
    for(let i=0;i<3;i++){
      const bx=10+i*62;
      k.poly([[bx,-58],[bx+48,-58],[bx+42,-108],[bx+6,-108]],'#c79a48',edge);
      k.rect(bx+4,-116,40,10,'#a75641',edge);
      k.circle(bx+24,-18,17,'#2f3b33',edge);
      k.circle(bx+24,-18,7,'#be9d63',edge);
    }
    k.line([[190,-51],[218,-30]],ink,6);
    k.circle(96,-30,28,'#2f3b33',edge);
    k.circle(96,-30,15,'#878e78',{stroke:'#415349',width:3});
  });
}

/** Wooden bulk-blend fertilizer shed with sliding double doors. */
export function shed(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(112,3,124,10,'#343b3545');
    k.rect(0,-124,206,124,'#9d6b47',edge);
    for(let i=16;i<200;i+=18)k.line([[i,-122],[i,0]],'#754c33',1.8);
    k.poly([[-14,-118],[220,-138],[224,-122],[-14,-104]],'#4e625b',edge);
    k.rr(48,-92,98,92,3,'#6b4834',{stroke:cream,width:4});
    k.line([[97,-90],[97,0]],cream,3);
    k.rect(162,-78,28,28,'#31433c',{stroke:cream,width:3});
    k.rr(160,-28,36,28,4,'#d7c598',edge);
    k.line([[160,-14],[196,-14]],ink,2.5);
  });
}

/** Cylindrical liquid polyphosphate nurse tank on a wheeled trailer. */
export function tank(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(98,2,108,8,'#303c3547');
    k.rect(4,-42,188,12,'#4f6e59',edge);
    k.rr(6,-116,184,78,34,k.lin(0,-116,0,-38,'#f7f0d9','#cbd3bc'),edge);
    for(const sx of [46,98,150])k.rect(sx,-115,8,76,'#4d6157');
    k.rr(84,-130,28,16,4,'#60756b',edge);
    k.line([[188,-76],[206,-76],[206,-54]],ink,5);
    for(const wx of [34,158]){
      k.circle(wx,-20,20,'#2f3b33',edge);
      k.circle(wx,-20,9,'#c29f61',edge);
    }
  });
}

/** Classic steel-lattice farm windmill tower with spinning wheel and tank. */
export function windmill(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(52,3,68,9,'#343b3545');
    k.rr(0,-42,84,42,6,'#8d988d',edge);
    k.line([[4,-28],[80,-28]],'#58665c',2.5);
    k.line([[4,-14],[80,-14]],'#58665c',2.5);
    k.line([[18,-42],[44,-172],[68,-42]],'#526259',5);
    for(let yy=-148;yy<-52;yy+=24){
      const w=9+(yy+172)*.16;
      k.line([[44-w,yy],[44+w,yy]],'#526259',3);
    }
    k.layer({x:44,y:-174,rot:k.t*42},()=>{
      k.circle(0,0,28,'#d8dec6',{stroke:ink,width:3});
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        k.line([[0,0],[Math.cos(a)*26,Math.sin(a)*26]],ink,2.2);
      }
      k.circle(0,0,7,'#a75641',edge);
    });
    k.poly([[52,-174],[88,-184],[88,-166]],'#a75641',edge);
  });
}

/** Peaked glass-and-timber farm greenhouse for root and mycorrhizae studies. */
export function greenhouse(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(106,3,118,9,'#343b3545');
    k.poly([[0,0],[0,-96],[104,-154],[208,-96],[208,0]],'#b9d3cb',edge);
    k.rect(0,-34,208,34,'#8f6747',edge);
    for(let gx=34;gx<200;gx+=34)k.line([[gx,-104],[gx,-34]],'#526f67',2.5);
    k.line([[0,-66],[208,-66]],'#526f67',2.5);
    k.poly([[0,-96],[104,-154],[208,-96]],null,{stroke:cream,width:4});
    k.rr(82,-90,44,90,3,'#6a4936',{stroke:cream,width:3});
    k.ellipse(38,-48,18,12,'#6b8e57');
    k.ellipse(166,-48,20,12,'#6b8e57');
  });
}

/** Dry broadcast fertilizer spreader wagon with V-hopper and spinner disk. */
export function spreader(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(98,2,106,8,'#303c3547');
    k.poly([[0,-110],[176,-110],[144,-46],[28,-46]],'#c89c4a',edge);
    k.rect(0,-118,176,10,'#a65540',edge);
    k.rect(4,-46,164,12,'#496654',edge);
    k.line([[168,-40],[204,-26]],ink,5);
    k.rect(144,-38,24,10,'#3a4a42',edge);
    for(const wx of [44,124]){
      k.circle(wx,-24,24,'#2f3b33',edge);
      k.circle(wx,-24,11,'#848a75',{stroke:'#415349',width:3});
    }
  });
}

const sets={
  planter:{x:932,y:490,scale:.92,prop:planter,extra:shed,label:'PLANTER HEADLAND'},
  lab:{x:972,y:495,scale:.82,prop:windmill,extra:greenhouse,label:'SOIL SAMPLE BENCH'},
  shed:{x:946,y:498,scale:.86,prop:shed,extra:tank,label:'FERTILIZER SHED'},
  tank:{x:935,y:494,scale:.92,prop:tank,extra:shed,label:'LIQUID NURSE TANK'},
  greenhouse:{x:938,y:496,scale:.86,prop:greenhouse,extra:windmill,label:'ROOT HOUSE'},
  buffer:{x:938,y:492,scale:.94,prop:spreader,extra:greenhouse,label:'CREEK BUFFER STRIP'}
};

function streaker(k,x,y,elapsed,n){
  const u=(elapsed+n*1.37)%18;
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

/** A patterned farm landscape for the phosphorus episode, with distant yard action. */
export function farm(k,place,n,elapsed,shot){
  const set=sets[place];
  k.cam({x:642+(shot===2?11:0),y:360,zoom:1.04+(shot===2?.035:.012)*Math.sin(elapsed*.13)},()=>{
    horizon(k,place,n);
    set.extra(k,678,416,.34);
    set.prop(k,set.x,set.y,set.scale);
    streaker(k,set.x,set.y,elapsed,n);
  });
}

function diagram(k,kind,active){
  const base='#6c8661',bright='#b46645';
  k.circle(390,125,49,'#dce2b9');
  switch(kind){
    case 'root':
      sprig(k,390,126,.55,1,base);
      k.line([[356,126],[424,126]],'#8f6a46',2.5);
      for(const dx of [-14,0,14])k.line([[390,126],[390+dx,152]],active===0?bright:base,2.5);
      for(const [px,py] of [[374,142],[406,144],[390,154]])k.circle(px,py,3.5,active===2?bright:gold);
      break;
    case 'ph':
      k.rr(354,119,72,14,5,cream,{stroke:ink,width:2});
      k.rect(356,121,20,10,active===1?bright:'#c78a6a');
      k.rect(376,121,28,10,active===0?bright:base);
      k.rect(404,121,20,10,active===2?bright:'#7c9ab0');
      k.text('pH',390,111,{size:15,fill:ink,small:true});
      k.text('6-7',390,149,{size:14,fill:ink,small:true});
      break;
    case 'bag':
      k.poly([[373,99],[407,99],[402,112],[413,145],[403,153],[377,153],[367,145],[378,112]],active===1?bright:base,{stroke:ink,width:2});
      k.circle(390,129,11,cream);
      k.text('P',390,135,{size:16,fill:ink,small:true});
      break;
    case 'liquid':
      k.poly([[390,93],[409,122],[412,138],[407,150],[390,156],[374,149],[368,138],[372,122]],base,{stroke:ink,width:2});
      for(let i=0;i<3;i++)k.circle(380+i*10,134,3.5,i===active?gold:cream);
      k.line([[380,134],[400,134]],cream,2);
      break;
    case 'band':
      k.line([[354,112],[426,112]],'#8f6a46',2.5);
      k.circle(380,126,6,cream,{stroke:ink,width:2});
      k.circle(404,142,8,active===1?bright:base,{stroke:ink,width:2});
      k.line([[380,126],[404,142]],gold,2,{dash:[3,3]});
      break;
    case 'test':
      for(let i=0;i<3;i++){
        const tx=366+i*19;
        k.rr(tx,102,12,46,4,cream,{stroke:base,width:2});
        k.rr(tx+2,118+i*4,8,27-i*4,2,i===active?bright:base);
      }
      break;
    case 'fungi':
      k.line([[390,98],[390,152]],ink,3);
      for(const [x1,y1,x2,y2] of [[390,116,364,108],[390,124,418,116],[390,132,362,144],[390,138,416,148]]){
        k.line([[x1,y1],[x2,y2]],active===0?bright:base,2);
        k.circle(x2,y2,3,gold);
      }
      break;
    case 'buffer':
      k.poly([[352,116],[392,134],[392,150],[352,150]],'#9a7a54');
      k.poly([[386,134],[408,136],[408,150],[386,150]],active===2?bright:base);
      k.rect(408,136,22,14,'#5e8fa1');
      break;
    default:
      for(let i=0;i<3;i++){
        const py=109+i*17;
        k.rr(364,py-7,13,13,3,null,{stroke:base,width:2});
        if(i<=active)k.line([[366,py],[370,py+4],[379,py-8]],bright,3);
        k.line([[385,py],[414-i*4,py]],base,3);
      }
  }
}

/** Grower’s phosphorus notebook graphic, kept above the action lane. */
export function notebook(k,rows,focus,elapsed,lesson){
  const x=757,y=97,w=462,h=204;
  k.layer({x,y:y+(1-k.clamp(elapsed*2))*-13,alpha:k.clamp(elapsed*3+.3)},()=>{
    k.rr(7,8,w,h,12,'#263b354a');
    k.rr(0,0,w,h,12,cream,edge);
    k.rr(11,11,w-22,47,6,ink);
    k.text(rows[0],31,43,{align:'left',size:23,fill:gold,tracking:2,max:w-62});
    const active=focus??-1;
    for(let i=1;i<4;i++){
      const ry=60+i*42,on=i===1+active;
      if(on)k.rr(20,ry-26,295,34,5,'#e4d4a8');
      k.circle(38,ry-7,5,on?'#b46645':'#78956c');
      k.text(rows[i],57,ry,{align:'left',size:24,fill:ink,max:250});
    }
    diagram(k,['root','ph','bag','bag','liquid','band','test','fungi','buffer','plan'][lesson],active);
  });
}

/** Location and lesson banner in the upper-left safe zone. */
export function banner(k,topic,place){
  k.rr(41,52,625,79,10,ink);
  k.rect(41,52,8,79,gold);
  k.text(sets[place].label,70,81,{align:'left',size:18,tracking:3,fill:mint,small:true});
  k.text(topic,70,114,{align:'left',size:29,tracking:1,fill:cream,max:573});
}
