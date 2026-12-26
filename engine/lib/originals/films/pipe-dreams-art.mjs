const ink='#172e43', cream='#fff0d7', brass='#f4c466', copper='#bb653e', blue='#476c86';
const edge={stroke:ink,width:3};
const steel='#7f9cae';
const labels={
  yard:'FRONT LAWN',garage:'GARAGE BENCH',shed:'BACKYARD SHED',
  driveway:'CURBSIDE METER',closet:'UTILITY CLOSET WINDOW',van:'SERVICE VAN'
};

function pipe(k,points,color=copper,width=12){
  k.line(points,ink,width+4);
  k.line(points,color,width);
}

function landscape(k,place){
  const yard=place==='yard'||place==='shed';
  k.rect(-90,-80,1460,850,k.lin(0,40,0,510,'#78a5c3','#dfebdd'));
  k.circle(174,159,61,k.rad(174,159,61,'#fff2be','#fff2be00'));
  k.circle(174,159,27,'#ffedbe');
  for(let i=0;i<5;i++){
    const x=(100+i*272+k.t*3)%1500-100, y=110+i%3*55;
    k.ellipse(x,y,105-6*i,10,'#fff4de79');
    k.ellipse(x+40,y+7,74,7,'#fff4de55');
  }
  const trees=['#688f89','#5b837c','#75998b'];
  for(let i=0;i<27;i++){
    const x=-36+i*54,y=304+k.rnd(i,37)*47;
    k.rect(x-4,y+10,8,70,'#577970');
    k.ellipse(x,y,30+k.rnd(i,9)*19,48+k.rnd(i,12)*22,trees[i%3]);
  }
  k.rect(-90,398,1460,403,k.lin(0,399,0,720,'#9cae82','#536b5e'));
  for(let i=0;i<28;i++){
    const x=i*54-92,y=405+k.rnd(i,3)*45;
    k.rr(x,y-34,47,10,2,'#d6d2af');
    k.rr(x,y-46,8,43,2,'#f0e1c2');
  }
  if(yard){
    k.poly([[820,444],[1040,448],[649,756],[340,756]],'#b4b39a');
    for(let i=0;i<7;i++)k.line([[749-i*63,487+i*40],[985-i*50,487+i*40]],'#8d9383',2);
  }else{
    k.poly([[707,431],[1227,431],[1430,727],[335,727]],'#a5a9a1');
    k.poly([[463,612],[1350,600],[1400,740],[280,740]],'#596b78');
    k.line([[450,621],[1360,609]],'#dfd6ba',4);
    k.line([[696,450],[491,613]],'#7e8e8c',3);
  }
  for(let i=0;i<75;i++){
    const x=k.rnd(i,7)*1390-45,y=485+k.rnd(i,8)*241;
    k.line([[x,y],[x+2+(y-485)*.02,y-2]],'#eee5be36',2);
  }
}

function siding(k,x,y,w,h,color){
  k.rect(x,y,w,h,color,edge);
  for(let dy=17;dy<h;dy+=18)k.line([[x+2,y+dy],[x+w-2,y+dy]],'#18364a38',2);
}

function window(k,x,y,w,h,lit=false){
  k.rr(x,y,w,h,3,lit?'#ffdf9b':'#415d73',{stroke:cream,width:6});
  if(lit){
    pipe(k,[[x+w*.38,y+h*.2],[x+w*.38,y+h*.09],[x+w*.63,y+h*.09],[x+w*.63,y+h*.2]],copper,5);
    k.rr(x+w*.29,y+h*.19,w*.41,h*.69,8,k.lin(x+w*.29,0,x+w*.7,0,'#7c909f','#f4f0dc','#93a4a4'),edge);
    k.rr(x+w*.38,y+h*.51,w*.23,h*.18,3,'#eee2c4');
    pipe(k,[[x+w*.69,y+h*.33],[x+w*.79,y+h*.33],[x+w*.79,y+h*.86]],copper,4);
    k.circle(x+w*.71,y+h*.33,4,brass);
  }else{
    k.poly([[x+4,y+4],[x+w*.8,y+4],[x+w*.35,y+h-4],[x+4,y+h-4]],'#6f97ab');
    k.line([[x+7,y+h/2],[x+w-7,y+h/2]],cream,3);
  }
  k.line([[x+w/2,y+3],[x+w/2,y+h-3]],'#fff2d08a',3);
  k.rect(x-7,y+h-2,w+14,7,'#e3d2b2',edge);
}

function house(k,garage=false,lit=false){
  siding(k,685,251,585,239,garage?'#95adb3':'#a9bec2');
  k.poly([[641,255],[811,166],[1177,166],[1298,251],[1293,266],[640,266]],'#3b5264',edge);
  for(let y=193;y<250;y+=13)k.line([[819-(y-186)*1.65,y],[1191+(y-190)*1.14,y]],'#8ca4ab5e',2);
  k.rect(682,479,595,14,'#5c797f',edge);
  if(garage){
    k.rr(746,300,313,181,4,'#3a5060',{stroke:cream,width:6});
    for(let y=313;y<403;y+=18)k.line([[752,y],[1054,y]],'#798f96',3);
    k.rect(753,393,299,83,'#213b4f');
    k.rect(829,429,166,11,'#b58b61');
    for(let i=0;i<7;i++)k.rect(839+i*20,414-i%3*4,7,15+i%3*4,brass);
    window(k,1109,314,78,117);
  }else{
    window(k,747,306,114,112);
    window(k,1036,lit?320:308,lit?160:112,lit?139:103,lit);
    if(!lit){
      k.rr(908,318,84,163,4,'#3b6179',{stroke:cream,width:6});
      k.circle(976,404,4,brass);
      k.rr(904,477,95,14,3,'#c1b59e',edge);
    }
  }
}

function shed(k){
  siding(k,955,331,246,153,'#cf9675');
  k.poly([[934,342],[1069,249],[1222,337],[1217,352],[1069,276],[940,356]],'#405d70',edge);
  window(k,1078,361,93,57);
  k.rr(966,363,83,121,2,'#52788e',{stroke:cream,width:4});
  k.line([[972,370],[1042,476]],'#d8c8b3',3);
  k.circle(1037,421,4,brass);
  k.rr(900,439,30,41,6,'#506b58',edge);
  k.ellipse(915,439,16,6,'#829674',edge);
}

function van(k){
  k.ellipse(1052,495,181,16,'#2e435863');
  k.poly([[867,363],[1069,363],[1150,386],[1221,444],[1221,478],[867,478]],'#d3dfdc',edge);
  k.poly([[1084,376],[1147,392],[1192,426],[1084,426]],'#4a6d84',edge);
  k.poly([[1088,381],[1124,387],[1102,424],[1088,424]],'#91afb9');
  k.line([[869,454],[1219,454]],'#547f99',13);
  k.line([[1008,371],[1008,448]],steel,2);
  k.line([[1040,436],[1060,436]],ink,3);
  for(const x of [928,1166]){
    k.circle(x,478,25,ink);
    k.circle(x,478,13,steel,edge);
    k.circle(x,478,5,cream);
  }
  k.rr(877,377,119,59,5,'#f3e4c7',edge);
  k.text('DALE’S',938,401,{size:20,weight:800,fill:ink});
  k.text('PIPE SERVICE',938,421,{size:12,tracking:1,fill:ink,small:true});
  k.rr(1200,437,19,10,2,brass,edge);
}

function meter(k,x,y,{scale=1}={}){
  k.layer({x,y,scale},()=>{
    k.ellipse(0,0,59,16,'#2b454f55');
    k.rr(-48,-28,96,33,6,'#456875',edge);
    k.ellipse(0,-28,48,19,'#9a8263',edge);
    k.ellipse(-1,-28,34,13,'#d2ad70',edge);
    for(let i=0;i<5;i++)k.line([[-21+i*10,-32],[-17+i*10,-24]],'#576a6d',2);
  });
}

const targets={yard:905,garage:759,shed:967,driveway:1047,closet:1038,van:870};

function runner(k,target,y,t,lesson){
  const u=(t+lesson*.67)%16,hold=u>=5.6&&u<9.8;
  const run=Math.sin(t*18),reach=hold?2.7*Math.sin((u-5.6)*14):0;
  const dir=u<9.8?1:-1;
  const dx=hold?0:u<5.6?128*(1-u/5.6):128*(u-9.8)/6.2;
  const x=target-15-dx;
  k.ellipse(x,y,12,3,'#29394760');
  k.layer({x,y:y-(hold?0:3*Math.abs(run)),sx:.83*dir,sy:.83},()=>{
    const skin='#cd9271',shadow='#604742';
    const limbs=hold?
      [[[0,-22],[-3,-11],[-11,0]],[[0,-24],[5,-11],[3,0]],[[8,-39],[16,-35],[18,-45]],[[9,-37],[14,-28],[18,-35]]]:
      [[[0,-24],[run*10,-11],[run*18,0]],[[0,-24],[-run*10,-13],[-run*16,-2]],[[0,-40],[-run*10,-32],[-run*12+5,-36]],[[0,-40],[run*11,-33],[run*10+6,-38]]];
    for(const pts of limbs){k.line(pts,shadow,6);k.line(pts,skin,4);}
    const lean=hold?9:0;
    k.line([[reach,-24],[lean,-43]],shadow,13);
    k.line([[reach,-24],[lean,-43]],skin,10);
    k.ellipse(lean+2,-52,7,9,skin,{stroke:shadow,width:2});
    k.ellipse(lean,-58,6,4,'#665049');
    const pixels=['#273e50','#536d78','#b5aa96','#7d7066','#a58173','#364b54'];
    for(let i=0;i<12;i++)k.rect(reach-10+i%4*5,-31+Math.floor(i/4)*5,5.1,5.1,pixels[(i+Math.floor(t*5))%pixels.length]);
  });
}

/** Suburban exterior angles, with a distant action lane kept below the checklist. */
export function neighborhood(k,place,lesson,elapsed,shot){
  k.cam({x:640+[0,-12,17][shot],y:360,zoom:[1.01,1.045,1.08][shot]+.01*Math.sin(elapsed*.5)},()=>{
    landscape(k,place);
    if(place==='van')van(k);
    else if(place==='shed')shed(k);
    else house(k,place==='garage',place==='closet');
    if(place==='driveway')meter(k,1091,526);
    runner(k,targets[place],place==='driveway'?527:489,elapsed,lesson);
  });
}

function wrench(k,x,y,rot,scale=1){
  k.layer({x,y,rot,scale},()=>{
    k.rr(-5,-52,10,58,4,'#9eb3bc',edge);
    k.poly([[-5,-40],[-15,-49],[-13,-64],[-5,-70],[-5,-56],[4,-56],[9,-67],[14,-60],[12,-47],[5,-40]],'#bdced0',edge);
    k.circle(0,-1,2.6,ink);
  });
}

function face(k,talking){
  const warm='#b8785c', light='#d89875';
  k.rr(-18,-229,36,57,10,warm,edge);
  for(const d of [-1,1])k.ellipse(d*38,-245,10,13,warm,edge);
  k.rr(-39,-300,78,88,[25,25,30,30],light,edge);
  for(const d of [-1,1]){
    k.line([[d*8,-262],[d*24,-264]],'#4f4039',3.5);
    if(k.t%5.4<5.22)k.ellipse(d*16,-254,3.4,4.6,ink);
    else k.line([[d*11,-254],[d*21,-254]],ink,2);
  }
  k.poly([[-35,-233],[-25,-242],[-11,-242],[0,-238],[11,-242],[25,-242],[35,-233],[29,-216],[0,-209],[-28,-218]],'#5d4944');
  k.line([[0,-254],[4,-245],[-2,-243]],'#995f4c',2);
  k.ellipse(0,-227,10,talking?1.8+3.9*Math.abs(Math.sin(k.t*18)):1.6,'#412e33');
  k.rr(-44,-317,88,39,[23,22,5,5],'#426980',edge);
  k.poly([[-45,-284],[-17,-294],[46,-291],[61,-281],[36,-275],[-41,-277]],'#203b54',edge);
  k.rr(-14,-310,34,15,4,brass,edge);
  k.line([[-5,-303],[13,-303]],copper,3);
}

function bench(k){
  k.poly([[38,552],[575,552],[635,590],[9,590]],'#b98b67',edge);
  k.rect(10,590,624,42,'#7f604d',edge);
  pipe(k,[[51,570],[104,570],[128,555],[180,555]],'#487eab',13);
  pipe(k,[[249,564],[332,564],[332,531]],copper,15);
  pipe(k,[[454,535],[454,560],[468,571],[493,571],[508,560],[554,560]],cream,18);
  k.ellipse(554,560,6,9,steel,edge);
}

/** Dale delivers every lesson to camera, without reacting to the background. */
export function host(k,{talking,elapsed,shot,place}){
  const x=[300,348,389][shot], y=[616,641,596][shot], scale=[1.36,1.54,1.26][shot];
  const gesture=talking?(1+Math.sin(elapsed*2.2))*.5:.12;
  k.layer({x,y:y+Math.sin(elapsed*2.6)*1.3,scale},()=>{
    k.rr(-88,-185,176,300,[40,40,12,12],'#2d4c67',edge);
    k.poly([[-75,-177],[-45,-185],[-33,-149],[0,-128],[31,-149],[46,-185],[75,-176],[65,-118],[78,109],[-78,109],[-65,-118]],'#68889a',edge);
    k.line([[0,-128],[0,106]],'#395a72',3);
    for(const x of [-57,22]){
      k.rr(x,-111,41,36,3,'#557789',edge);
      k.line([[x+4,-103],[x+36,-103]],'#aec0c4',2);
    }
    k.rr(-54,-134,38,16,3,brass,edge);
    k.text('DALE',-35,-122,{size:9,weight:900,fill:ink,small:true});
    k.rr(-78,-25,155,18,4,ink);
    k.rr(-13,-26,25,18,3,brass,edge);
    k.rr(44,-21,32,45,5,'#976d51',edge);
    face(k,talking);
    const hand=place==='garage'?[105,-72-gesture*31]:[119+gesture*15,-67-gesture*59];
    for(const [d,end] of [[-1,[-121,-55+gesture*13]],[1,hand]]){
      const elbow=[d*105,-94],points=[[d*76,-155],elbow,[end[0],end[1]+5]];
      k.line(points,ink,34);
      k.line(points,'#335773',27);
      k.line([elbow,[end[0],end[1]+5]],'#426981',20);
      k.ellipse(end[0],end[1],13,11,'#d99873',edge);
    }
    wrench(k,-121,-62+gesture*13,-26+gesture*9,.88);
    k.ellipse(-121,-55+gesture*13,9,7,'#d99873',edge);
  });
  if(place==='garage')bench(k);
}

const labelsByLesson=['BALL VALVE','P-TRAP','FLAPPER','FLOAT','PIPE ENDS','METER','TANK','RELIEF','PLUNGER','SERVICE'];

function diagram(k,lesson,active){
  const highlight=active===null?steel:copper;
  k.rr(327,59,112,126,9,'#e0e8e3');
  k.layer({x:383,y:115},()=>{
    if(lesson===0){
      pipe(k,[[-39,8],[39,8]],brass,12);
      k.circle(0,8,11,copper,edge);
      k.layer({x:0,y:5,rot:active===0?0:-90},()=>k.rr(-4,-4,37,8,3,copper,edge));
    }else if(lesson===1){
      const bend=Array.from({length:13},(_,i)=>{
        const a=Math.PI*(1-i/12);
        return [-13+18*Math.cos(a),7+18*Math.sin(a)];
      });
      const trap=[[-31,-35],...bend,[5,-2],[32,-2]];
      const stack=[[32,-31],[32,34]];
      for(const [color,width] of [[ink,14],[steel,10]]){
        k.line(trap,color,width);
        k.line(stack,color,width);
      }
      k.line(bend,'#397fa0',8);
    }else if(lesson===2||lesson===3){
      k.rr(-33,-32,66,61,4,cream,edge);
      k.rect(-31,0,62,27,'#83b6c5');
      pipe(k,[[19,lesson===3?-7:-15],[19,28]],steel,7);
      if(lesson===2){
        k.line([[-17,-28],[-10,18]],ink,2,{dash:[3,3]});
        k.ellipse(0,21,13,5,highlight,edge);
      }else{
        pipe(k,[[-19,27],[-19,-30],[19,-30],[19,-26]],steel,5);
        k.rr(-26,-4,14,15,4,highlight,edge);
      }
    }else if(lesson===4){
      for(const [i,color] of ['#5689ab',copper,cream].entries()){
        k.rr(-34+i*25,-25,18,49,4,color,{stroke:ink,width:i===active?3:1.5});
        k.ellipse(-25+i*25,-24,8,4,'#879ca3',edge);
      }
    }else if(lesson===5){
      k.circle(0,0,31,cream,edge);
      k.rr(-21,-17,42,13,2,steel,edge);
      k.layer({rot:k.t*12},()=>k.poly([[0,-1],[8,13],[-8,13]],highlight,edge));
    }else if(lesson===6||lesson===7){
      k.rr(-21,-29,38,61,8,steel,edge);
      pipe(k,[[9,-29],[9,-38]],copper,5);
      if(lesson===6){
        k.line([[-9,-29],[-9,13]],brass,3,{dash:[3,3]});
        k.circle(-14,23,4,highlight,edge);
      }else{
        pipe(k,[[17,-17],[32,-17],[32,31]],copper,5);
        k.circle(22,-17,5,brass,edge);
      }
    }else if(lesson===8){
      pipe(k,[[0,-40],[0,4]],brass,7);
      k.poly([[-27,23],[-21,8],[-11,0],[11,0],[21,8],[27,23]],highlight,edge);
      if(active!==0)k.rr(-12,23,24,11,2,highlight,edge);
    }else{
      wrench(k,-10,20,-36,.8);
      k.rr(3,-15,28,41,4,cream,edge);
      for(let i=0;i<3;i++)k.line([[9,-7+i*10],[25,-7+i*10]],highlight,2);
    }
  });
  k.text(labelsByLesson[lesson],383,172,{size:13,tracking:1,fill:ink,small:true});
}

/** Three-row job card with a lesson-specific schematic. */
export function checklist(k,rows,active,lesson){
  k.layer({x:753,y:91},()=>{
    k.rr(6,8,458,207,12,'#172e4357');
    k.rr(0,0,458,207,12,cream,edge);
    k.rr(11,10,436,42,7,ink);
    k.text(rows[0],29,38,{align:'left',size:22,tracking:2,fill:brass,max:410});
    for(let i=0;i<3;i++){
      const y=89+i*42,on=i===active;
      if(on)k.rr(18,y-25,293,34,5,'#f3d299');
      k.rr(32,y-14,12,12,2,on?copper:blue);
      if(on)k.line([[34,y-8],[37,y-5],[43,y-12]],cream,1.8);
      k.text(rows[i+1],57,y,{align:'left',size:24,fill:ink,max:249});
    }
    diagram(k,lesson,active);
  });
}

export function banner(k,topic,place){
  k.rr(37,48,670,82,8,ink);
  k.rect(37,48,8,82,copper);
  k.text(labels[place],63,76,{align:'left',size:17,tracking:3,fill:'#b3d1df',small:true});
  k.text(topic,63,111,{align:'left',size:28,tracking:.8,fill:cream,max:608});
}

/** Enamel title board framing the live yard, not covering the background lane. */
export function titleBoard(k,{eyebrow,title,sub,footer,progress}){
  k.rr(48,144,669,395,19,ink,{stroke:brass,width:4});
  k.rr(63,158,639,367,11,null,{stroke:'#7b9aab',width:2});
  pipe(k,[[90,224],[90,185],[160,185]],copper,8);
  pipe(k,[[677,460],[677,497],[611,497]],copper,8);
  for(const [x,y] of [[90,185],[677,497]])k.circle(x,y,7,brass,edge);
  k.text(eyebrow,383,237,{size:20,tracking:4,fill:brass,max:545});
  k.text(title,383,335,{font:'Bitter',size:86,weight:800,fill:cream,max:558});
  k.text(sub,383,392,{size:23,fill:'#b7d3dd',max:553});
  k.line([[121,429],[645,429]],'#4b687e',2);
  k.line([[121,429],[121+524*progress,429]],brass,4);
  k.text(footer,383,475,{size:19,tracking:.7,fill:cream,max:535});
}
