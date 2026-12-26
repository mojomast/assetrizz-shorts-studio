const ink='#263b35', cream='#fbefd3', gold='#efbd62', mint='#b5ce8e';
const edge={stroke:ink,width:4};

function ground(k,place,n){
  const [sky,light,hill,field,lane]=place.colors;
  k.rect(-150,-100,1580,920,k.lin(0,30,0,490,sky,light));
  k.circle(178,168,83,k.rad(178,168,83,'#fff4c5','#fff0bb00'));
  k.circle(178,168,32,'#f9e6a7');
  for(let i=0;i<6;i++){
    const x=(i*239+102+k.t*(5+i%3))%1590-130,y=155+(i%3)*27;
    k.ellipse(x,y,86,12,'#fff7d5',{alpha:.36});
    k.ellipse(x-34,y+5,63,9,'#fff8df',{alpha:.32});
  }
  for(let i=0;i<3;i++){
    const ridge=Array.from({length:22},(_,j)=>[-145+j*76,290+42*i+Math.sin(j*.51+n*.28+i)*(43-8*i)+Math.sin(j*1.23+i)*9]);
    k.poly([...ridge,[1460,554],[-145,554]],[hill,'#8f9d73',field][i]);
  }
  k.rect(-140,407,1560,430,k.lin(0,410,0,735,field,'#394b38'));
  for(let i=0;i<12;i++){
    const x=-480+i*175,tip=635+(x-635)*.27;
    k.poly([[tip,410],[tip+13,410],[x+86,756],[x,756]],i%2?'#ddc17e48':'#b6b46738');
  }
  k.poly([[460,423],[849,422],[1435,484],[1450,749],[1205,749],[975,572],[715,500]],lane);
  k.line([[479,428],[718,501],[979,574],[1205,749]],'#f1cb8377',3);
  for(let i=0;i<78;i++){
    const x=719+k.rnd(i,54)*680,y=438+k.rnd(i,22)*270;
    if(x>692+(y-500)*1.9)k.ellipse(x,y,1+k.rnd(i,29)*5,1,'#634b33',{alpha:.19});
  }
  for(let i=0;i<21;i++){
    const x=-33+i*43,y=531+k.rnd(i,3)*186,s=.47+(y-531)*.004;
    k.layer({x,y,scale:s},()=>{
      const sway=Math.sin(k.t*1.7+i)*6;
      k.line([[0,0],[1,-28],[sway,-60]],'#a6ad67',3);
      k.poly([[0,-13],[-20,-38],[-25,-43],[-5,-34]],'#abb46e');
      k.poly([[2,-27],[24,-52],[26,-54],[9,-46]],'#a6ad67');
      k.ellipse(sway,-61,3,9,light,{alpha:.65});
    });
  }
}

function bale(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(41,2,49,8,'#343b3547');
    k.rr(0,-69,91,69,25,'#bd934d',edge);
    for(let i=0;i<7;i++)k.line([[28,-61+8*i],[77,-61+8*i]],'#f2ce79',2);
    k.ellipse(19,-34,23,34,'#deb865',edge);
    for(let i=1;i<4;i++)k.ellipse(19,-34,5*i,8*i,null,{stroke:'#ae803d',width:2});
  });
}

function wheel(k,x,y,r){
  k.circle(x,y,r,'#35413a',edge);
  k.circle(x,y,r*.64,'#737d70',{stroke:'#202f2a',width:2});
  k.circle(x,y,r*.33,'#ddc182',{stroke:ink,width:2});
}

function baler(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(106,1,124,11,'#343b3547');
    k.line([[-4,-30],[41,-51],[117,-51]],ink,8);
    k.rr(0,-62,35,43,8,'#927343',edge);
    k.rr(19,-112,158,90,18,'#b57b41',edge);
    k.rr(25,-107,120,59,10,'#d9a94f',edge);
    k.line([[32,-94],[139,-94]],'#f3cf83',4);
    k.arc(110,-73,25,-130,68,{stroke:'#855e3c',width:3});
    k.line([[157,-99],[157,-42],[176,-42]],'#73593b',4);
    wheel(k,55,-20,20);
    wheel(k,133,-27,27);
    bale(k,188,0,.78);
  });
}

function hopper(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(112,1,117,10,'#343b3547');
    k.line([[-2,-37],[55,-54],[186,-56]],ink,8);
    k.poly([[2,-46],[26,-72],[42,-67],[20,-48]],'#876648',edge);
    k.line([[59,-54],[67,-71],[154,-71],[162,-56]],ink,6);
    k.poly([[0,-118],[196,-118],[172,-65],[33,-65]],'#8f5b40',edge);
    k.poly([[0,-118],[36,-132],[215,-132],[196,-118]],'#e0b773',edge);
    k.poly([[39,-126],[202,-126],[193,-120],[21,-120]],'#79664b');
    k.poly([[196,-118],[215,-132],[194,-72],[172,-65]],'#724935',edge);
    k.line([[26,-106],[189,-106]],'#edc286',3);
    for(let i=0;i<17;i++)k.circle(31+10*i,-124+i%2*2,1.7,'#bd856e');
    k.text('POTASH',100,-80,{size:16,tracking:2,fill:cream,small:true});
    k.ellipse(173,-43,27,5,'#c0c3aa',edge);
    wheel(k,69,-24,24);
    wheel(k,143,-23,23);
  });
}

function greenhouse(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(99,0,111,9,'#343b3547');
    k.poly([[1,0],[1,-65],[19,-106],[58,-132],[101,-113],[117,-83],[222,-83],[222,0]],'#91b9b2',edge);
    k.poly([[59,-133],[161,-133],[200,-112],[222,-83],[117,-83],[101,-113]],'#d2ddbb',edge);
    k.rect(119,-81,103,81,'#a1c0b0',edge);
    for(let i=0;i<5;i++){
      const dx=24*i;
      k.line([[60+dx,-132],[102+dx,-112],[118+dx,-82],[118+dx,0]],'#456b61',2);
      if(i<4)k.poly([[126+dx,-63],[133+dx,-68],[136+dx,-39],[132+dx,-36]],'#e4eaca88');
    }
    k.rr(34,-71,48,71,3,'#81a99d',edge);
    k.line([[58,-70],[58,-1]],'#506f65',2);
    for(let i=0;i<4;i++)k.ellipse(128+i*23,-22,9,9,'#6f9064',{alpha:.75});
  });
}

function corncrib(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(101,1,111,10,'#343b3547');
    for(const dx of [4,83,163])k.rect(dx,-29,11,29,'#a17649',edge);
    k.rect(0,-115,174,91,'#967047',edge);
    k.poly([[174,-115],[208,-94],[208,-27],[174,-24]],'#74543e',edge);
    k.rect(9,-106,152,72,'#423f31');
    for(let i=0;i<15;i++){
      const dx=11+10*i;
      k.ellipse(dx+3,-75+i%4*6,3.5,11,'#d9b55e');
      k.line([[dx,-107],[dx,-33]],'#c7a171',3);
    }
    k.line([[2,-34],[173,-112]],'#a77f56',6);
    k.poly([[-8,-114],[64,-160],[169,-151],[218,-94],[207,-90],[160,-138],[66,-147],[0,-106]],'#52695f',edge);
  });
}

function windmill(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(89,1,95,10,'#343b3547');
    k.rr(0,-53,100,54,9,'#96a19a',edge);
    k.ellipse(50,-49,49,10,'#c9cfb8',{stroke:ink,width:3});
    k.ellipse(50,-49,40,6,'#749d99');
    for(let dx=14;dx<92;dx+=12)k.line([[dx,-37],[dx,-2]],'#657a70',1.7);
    k.line([[97,0],[130,-146],[160,0]],ink,5);
    for(let i=0;i<4;i++){
      const dy=-28*i,left=97+i*6,right=160-i*6;
      k.line([[left,dy],[right-6,dy-28],[left+6,dy-28],[right,dy]],'#52695f',2.5);
    }
    k.line([[127,-145],[180,-162],[181,-148],[131,-140]],'#59736d',4);
    k.layer({x:130,y:-146,rot:k.t*12},()=>{
      for(let i=0;i<8;i++)k.layer({rot:i*45},()=>{
        k.line([[0,0],[0,-36]],ink,2);
        k.poly([[-3,-16],[-10,-36],[8,-35],[4,-19]],'#c8cdb4',{stroke:ink,width:1.5});
      });
      k.circle(0,0,6,'#c59f61',{stroke:ink,width:2});
    });
  });
}

function shed(k,x,y,s){
  k.layer({x,y,scale:s},()=>{
    k.ellipse(123,1,129,10,'#343b3547');
    k.rect(0,-117,164,117,'#b68b63',edge);
    k.poly([[163,-117],[213,-92],[213,0],[163,0]],'#80634c',edge);
    for(let i=10;i<163;i+=13)k.line([[i,-114],[i,-2]],'#87624d',1.8);
    k.poly([[-10,-113],[77,-157],[167,-133],[221,-91],[210,-89],[162,-117],[78,-144],[0,-108]],'#5c6d61',edge);
    k.rr(14,-76,61,76,2,'#544d3e',{stroke:'#ebce9f',width:4});
    k.line([[17,-71],[69,-3],[69,-71],[17,-3]],'#b38b62',3);
    k.rr(92,-82,58,27,3,cream,{stroke:ink,width:2});
    k.text('K STORE',121,-64,{size:12,tracking:1,fill:ink,small:true});
    k.rr(98,-31,45,19,5,'#d8b36f',{stroke:ink,width:2});
    k.rr(104,-15,48,14,4,'#c39f68',{stroke:ink,width:2});
  });
}

const sets={
  hayfield:{x:938,y:484,scale:.98,prop:baler,extra:bale,label:'SOUTH HAYFIELD',
    colors:['#96bdba','#f5e1a7','#879b64','#83914d','#bea174']},
  greenhouse:{x:972,y:501,scale:1.04,prop:greenhouse,extra:shed,label:'GREENHOUSE LANE',
    colors:['#95bac7','#e2e8c4','#7e9e81','#688a64','#b7a381']},
  windmill:{x:980,y:510,scale:1.00,prop:windmill,extra:corncrib,label:'WINDMILL PADDOCK',
    colors:['#8caabd','#e7dfc5','#779780','#6f8465','#c0ad84']},
  spreader:{x:959,y:484,scale:1.08,prop:hopper,extra:bale,label:'SPREADER YARD',
    colors:['#9fb6c3','#f6dfb0','#9aa57c','#82794d','#ba9772']},
  shed:{x:965,y:500,scale:.99,prop:shed,extra:hopper,label:'POTASH SHED',
    colors:['#7c9ab1','#e9c996','#7f8a72','#696e50','#ac8865']},
  corncrib:{x:965,y:510,scale:1.03,prop:corncrib,extra:bale,label:'CORN CRIB',
    colors:['#a6b9ad','#fadca2','#989463','#867549','#c3a779']}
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

/** A farm panorama across six locations with an unobstructed distant yard lane. */
export function farm(k,place,n,elapsed,shot){
  const set=sets[place];
  k.cam({x:642+(shot===2?11:0),y:360,zoom:1.04+(shot===2?.035:.012)*Math.sin(elapsed*.13)},()=>{
    ground(k,set,n);
    set.extra(k,632,416,.36);
    set.prop(k,set.x,set.y,set.scale);
    streaker(k,set.x,set.y,elapsed,n);
  });
}

function diagram(k,lesson,active){
  const base='#6c8661',bright='#b46645';
  const color=row=>row===active?bright:base;
  k.layer({x:390,y:125},()=>{
    k.circle(0,0,49,'#dce2b9');
    switch(lesson){
      case 0:
        k.ellipse(-11,-2,11,25,color(0),{stroke:ink,width:1.5});
        k.ellipse(11,-2,11,25,color(0),{stroke:ink,width:1.5});
        k.ellipse(0,-2,3.5,16,ink);
        k.line([[0,-30],[0,-40]],color(0),3);
        k.poly([[-5,-35],[0,-42],[5,-35]],color(0));
        k.line([[0,25],[0,34]],color(0),3);
        break;
      case 1:
      case 2:
        for(const y of [-22,6]){
          k.poly([[-34,y+4],[-23,y-5],[34,y-5],[24,y+4]],'#91a176',{stroke:ink,width:1.4});
          for(const x of [-19,0,19])k.line([[x-3,y],[x+3,y]],ink,1.8);
        }
        if(lesson===1){
          for(const [x,y,row] of [[-12,-10,0],[9,-10,0],[17,13,1],[-17,30,2]]){
            k.circle(x,y,8,color(row),{stroke:cream,width:1});
            k.text('K',x,y+4,{fill:cream,size:10,small:true});
          }
        }else{
          for(const [x,y,label] of [[-22,25,'K⁺'],[0,25,'Ca²⁺'],[24,25,'Mg²⁺']]){
            k.circle(x,y,11,color(0),{stroke:cream,width:1});
            k.text(label,x,y+4,{fill:cream,size:9,small:true});
          }
        }
        break;
      case 3:
      case 4:{
        const bag=(x,y,s,label,row)=>k.layer({x,y,scale:s},()=>{
          k.poly([[-17,-25],[17,-25],[12,-15],[23,20],[14,28],[-14,28],[-23,20],[-12,-15]],
            color(row),{stroke:ink,width:2});
          k.rr(-16,-5,32,18,3,cream);
          k.text(label,0,8,{size:12,fill:ink,small:true});
        });
        if(lesson===3)bag(0,0,1.13,'KCl',0);
        else{bag(-18,-5,.82,'SOP',0);bag(18,7,.82,'K–Mg',1);}
        break;
      }
      case 5:
      case 7:
        k.poly([[-33,17],[-25,-8],[-2,-26],[20,-28],[35,-35],[28,-10],[9,10],[-15,21]],
          lesson===7?'#a07c4b':color(0),{stroke:ink,width:2});
        k.poly([[-29,15],[-18,-5],[0,-19],[23,-24],[27,-24],[22,-11],[4,6],[-12,14]],base);
        k.line([[-36,24],[-11,5],[10,-11],[33,-33]],'#e5e4b1',2);
        if(lesson===5){
          k.ellipse(20,16,17,11,'#c79b61',{stroke:ink,width:1.7});
          for(const [x,y] of [[12,19],[27,14],[21,22]])k.circle(x,y,1.8,ink);
        }
        break;
      case 6:
      case 9:
        bale(k,-25,20,.60);
        break;
      case 8:
        for(let i=0;i<3;i++){
          const x=-24+i*18;
          k.rr(x,-23,13,46,3,cream,{stroke:base,width:2});
          k.rr(x+2,-8+i*5,9,29-i*5,2,color(0));
          k.line([[x-1,-15],[x+13,-15]],base,1.5);
        }
        break;
    }
  });
}

/** Episode-specific grower’s notebook with a caption-synchronized highlighted row. */
export function notebook(k,rows,focus,elapsed,lesson){
  const x=757,y=97,w=462,h=204;
  k.layer({x,y:y+(1-k.clamp(elapsed*2))*-13,alpha:k.clamp(elapsed*3+.3)},()=>{
    k.rr(7,8,w,h,12,'#263b354a');
    k.rr(0,0,w,h,12,cream,edge);
    k.rr(11,11,w-22,47,6,ink);
    k.text(rows[0],31,43,{align:'left',size:23,fill:gold,tracking:2,max:w-62});
    for(let i=1;i<4;i++){
      const y=60+i*42,on=i-1===focus;
      if(on)k.rr(20,y-26,306,34,5,'#e4d4a8');
      k.circle(38,y-7,5,on?'#b46645':'#78956c');
      k.text(rows[i],57,y,{align:'left',size:24,fill:ink,max:263});
    }
    diagram(k,lesson,focus);
  });
}

export function banner(k,topic,place){
  k.rr(41,52,625,79,10,ink);
  k.rect(41,52,8,79,gold);
  k.text(sets[place].label,70,81,{align:'left',size:18,tracking:3,fill:mint,small:true});
  k.text(topic,70,114,{align:'left',size:29,tracking:1,fill:cream,max:573});
}
