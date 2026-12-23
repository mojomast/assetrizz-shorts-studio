// Compose for a two-shot: faces at (420,295) and (860,295), tabletop at y=527.
const { PI, sin, cos } = Math
const cream = '#fff5d7', ink = '#242042', brass = '#efb860'
const scenes = { kitchen, classroom, laboratory, park, library, courtroom, retro, aquarium, orbital, beach, canyon, music,
  'dining-room': diningRoom, railway, 'mining-town': miningTown, archive, 'town-hall': townHall, spacecraft, orbit: orbitExterior, 'detective-office': detectiveOffice, submarine }

function submarine({box,oval,path,t}) {
  box(0,0,1280,720,'#1a2428'); box(0,0,1280,430,'#243238')
  for(let y=36;y<420;y+=46) box(0,y,1280,8,'#3a4a50')
  oval(280,220,92,92,'#0d2a22','#5be3a1'); oval(980,176,48,48,'#d9dde4','#1b2430'); oval(1100,176,48,48,'#d9dde4','#1b2430')
  box(0,430,1280,290,'#2a3338'); path(`M280 220L${280+40*Math.cos(t)} ${220+40*Math.sin(t)}`,null,'#b8ffd4',3)
}

export function drawBackdrop(ctx,id,t=0) {
  const aliases={town_hall:'town-hall',debate_stage:'town-hall',train_station:'railway',railway_platform:'railway',mining_town:'mining-town',observatory:'spacecraft',retro_scifi_lab:'spacecraft',submarine_interior:'submarine'}
  id=aliases[id]||id
  if (!Object.hasOwn(scenes,id)) return false
  ctx.save()
  ctx.lineJoin=ctx.lineCap='round'
  scenes[id](brushes(ctx,t))
  ctx.restore()
  return true
}

function brushes(c,t) {
  function paint(p,fill,stroke,width) {
    if (fill) { c.fillStyle=fill; c.fill(p) }
    if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(p) }
  }
  function path(d,fill,stroke,width=4) { paint(new Path2D(d),fill,stroke,width) }
  function box(x,y,w,h,fill,r=0,stroke,width=4) {
    if (!r && !stroke) { c.fillStyle=fill; c.fillRect(x,y,w,h); return }
    const p=new Path2D(); p.roundRect(x,y,w,h,r); paint(p,fill,stroke,width)
  }
  function oval(x,y,w,h,fill,stroke,width=4) {
    const p=new Path2D(); p.ellipse(x,y,w,h,0,0,2*PI); paint(p,fill,stroke,width)
  }
  function grad(y,h,...colors) {
    const g=c.createLinearGradient(0,y,0,y+h)
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
    return g
  }
  function at(x,y,angle,draw,scale=1) {
    c.save(); c.translate(x,y); c.rotate(angle); c.scale(scale,Math.abs(scale)); draw(); c.restore()
  }
  function sky(...colors) { box(0,0,1280,720,grad(0,510,...colors)) }
  function stars() {
    for(let i=1;i<90;i++) {
      const r=1.5+.8*sin(t+i)
      oval(i*197%1280,i*i*43%348,r,r,'#fffaffcc')
    }
  }
  function clouds() {
    for(let i=0;i<6;i++) at((i*347+t*6)%1630-200,100+i*34,0,()=>{
      path('M-86 0Q-80 -28 -47 -21C-45 -76 35 -74 38 -30Q68 -40 76 -11Q108 -12 111 0Z','#fffced99')
    },.6+.35*cos(i))
  }
  function sun(x,y,r) {
    for(const s of [1.65,1.28,1]) oval(x,y,r*s,r*s,s===1?cream:'#fff2b838')
  }
  return {t,path,box,oval,grad,at,sky,stars,clouds,sun}
}

function park({sky,clouds,sun,oval,box,path,at,t}) {
  sky('#46b2e5','#caf7ed'); sun(786,132,65); clouds()
  path('M0 343Q332 181 637 313Q975 192 1280 303V720H0Z','#74b987')
  path('M0 322Q318 404 785 324T1280 349V720H0Z','#b6d960')
  path('M630 333Q864 376 633 423T714 720H1240Q373 505 720 446T630 333','#ffe4a3')
  for(const x of [105,1175]) at(x,414,0,()=>{
    oval(0,0,148,16,'#58994980')
    path('M-45 0L-28 -165L-126 -272L-112 -284L-19 -216L0 -356L24 -158L119 -245L134 -220L34 -100L50 0Z','#77443f')
    for(let i=0;i<9;i++) {
      const u=146*sin(i*2.4), v=-301+79*cos(i*2.4)
      oval(u,v,104,109,'#287955'); oval(u,v-32,99,102,i%2?'#54a957':'#88ca57')
    }
    for(let i=0;i<6;i++) oval(65*sin(i*4),-21+i%2*10,49,40,'#4d9c45')
  })
  for(let x=80;x<1280;x+=914) {
    for(let i=0;i<3;i++) box(x,338+i*29,201,23,'#bd693e',5,'#804236')
    for(let u of [x+22,x+162]) box(u,413,14,61,'#2c4650')
    box(x-7,416,215,19,'#f69c53',5,'#804236')
  }
  for(let i=0;i<19;i++) oval(i*189%1280+13*sin(t+i),(i*117+32*t)%570,8,4,'#fff7a9')
}

function library({sky,box,oval,path,grad,stars,t}) {
  sky('#343268','#ed9290'); stars()
  path('M0 440V0H1280V440H840V240A200 200 0 0 0 440 240V440Z','#562f39')
  path('M440 440V240A200 200 0 0 1 840 240V440M440 240H840M640 40V440M495 100L640 240L785 100',null,'#703c39',16)
  oval(727,175,30,30,cream)
  box(0,440,1280,280,'#693543')
  for(const base of [0,864]) {
    box(base,0,416,544,'#311e31')
    const colors=['#ad4451','#6a5293','#c07649','#31797a','#415080','#bd8044']
    for(let j=0;j<5;j++) {
      const y=j*112+86
      for(let i=0;i<14;i++) {
        const h=62+(i*13+j*17)%36, x=base+13+i*28
        box(x,y-h,26,h,colors[(i*i+j*5+i*2)%6],4)
        box(x+2,y-h+8,22,4,brass); box(x+2,y-12,22,3,brass)
        box(x+4,y-h+17,4,h-33,'#ffffff23')
      }
      box(base,y,416,15,'#945039'); box(base,y,416,4,'#da9052')
    }
    for(let x=base;x<=base+416;x+=208) box(x-10,0,20,545,'#754039',0,'#422432')
  }
  for(const x of [186,1094]) {
    box(x-4,0,8,124,brass); oval(x,168,41,34,cream)
    path(`M${x-93} 168q6 -64 93 -64t93 64Z`,'#218779',brass,6)
    path(`M${x-93} 170h186l100 301h-386Z`,grad(170,301,'#ffdb764d','#ffdb7600'))
  }
  for(let i=0;i<32;i++) oval(i*43%1280,300+100*sin(t*.35+i*3),2,2,'#ffdb7680')
}

function courtroom({sky,box,path,oval,at,t,grad}) {
  sky('#4f2132','#ad5340')
  for(let x=0;x<1280;x+=80) box(x,0,73,500,'#ff975421')
  for(let y of [37,65,396,452]) box(0,y,1280,19,'#813a32',0,'#481e2c',5)
  for(const x of [139,1141]) {
    box(x-77,0,154,449,grad(0,430,'#b78e77','#ffdea0','#d49b6e'))
    for(let u=-52;u<=52;u+=26) box(x+u-6,112,13,270,'#a353454a',6)
    for(let y of [68,392]) {
      box(x-106,y,212,33,'#d89653',5,'#703137'); box(x-113,y,226,12,cream,5)
    }
  }
  at(640,220,0,()=>{
    oval(0,0,141,141,'#753739',brass,9); oval(0,0,125,125,'#382743',brass)
    path('M-41 69H41M0 68V-68M-76 -35H76',null,brass,11)
    for(const x of [-65,65]) {
      path(`M${x-34} 22l34 -58l34 58`,null,cream,4)
      path(`M${x-40} 21h80q-40 57 -80 0Z`,brass)
    }
    oval(0,-68,10,10,cream)
  })
  box(0,451,1280,269,'#512733'); box(0,448,1280,13,brass)
  for(let x=22;x<1280;x+=210) box(x,483,183,131,'#753738',6,'#b5734a')
  for(const x of [139,1141]) oval(x,214,122+6*sin(t),175,'#ffd99716')
}

function retro({sky,box,path,oval,grad,stars,t}) {
  sky('#140f42','#751b92','#ff538b'); stars()
  oval(640,204,189,189,'#ff697223'); oval(640,204,155,155,grad(49,310,'#fff583','#ff704d','#fc2086'))
  for(let i=1;i<=8;i++) box(475,140+i*24,330,i*2,'#a12b87')
  for(const [d,color] of [
    ['M-4 205L131 96L267 268L389 211L641 362L871 239L944 261L1148 132L1285 272','#54209a'],
    ['M-4 300L145 222L335 305L446 279L641 362L956 291L1056 314L1182 234L1285 284','#201452']
  ]) path(d+'V400H-4Z',color,'#f554fa',4)
  box(0,362,1280,358,grad(362,230,'#451377','#120d3e'))
  for(let i=-16;i<=16;i++) path(`M640 362L${640+i*205} 720`,null,'#ff38c8',3)
  for(let i=0;i<12;i++) box(0,362+358*((i+t*.9)%12/12)**3,1280,3,'#ff4ac3')
  path('M0 362H1280M594 362L10 720H1270L686 362Z','#181139','#54f9ff',6)
  for(let i=0;i<7;i++) {
    const p=((i+t*.9)%7/7)**3
    box(640-17*p,362+358*p,34*p,131*p,cream)
  }
}

function aquarium({sky,path,oval,at,t,grad}) {
  sky('#53e5e1','#057cab','#102752')
  for(let i=0;i<9;i++) at(186*i,0,.42+.06*sin(t+i),()=>{
    path('M-14 -80H14L92 594H-92Z',grad(0,500,'#eafffc50','#ffffff00'))
  })
  for(let i=0;i<14;i++) at((i*241+t*34)%1500-110,112+(i*91)%251+12*sin(i+t),0,()=>{
    path('M-18 0L-54 -22L-50 22Z','#eb6952')
    oval(0,0,37,23,i%3?'#ff9350':'#fbd25c')
    path('M-12 -19Q-19 -2 -11 19M7 -21Q0 0 7 21',null,cream,8)
    oval(22,-5,4,4,ink)
  },.65+.37*cos(i))
  path('M0 387Q479 583 1280 389V720H0Z','#103357')
  for(let i=0;i<28;i++) at(i*52,520+46*sin(i*3),sin(i+t*.6)*.27,()=>{
    path('M0 44Q46 -14 10 -74Q-5 -104 17 -152Q-30 -115 -12 -64Q-3 -11 -21 38Z',i%2?'#107782':'#229b96')
  },.5+.44*cos(i))
  for(const x of [118,1180]) at(x,515,0,()=>{
    path('M0 0V-201M0 -66Q-80 -66 -80 -145M0 -94Q69 -94 69 -183M-16 -68Q-41 -76 -41 -117M0 -138Q-39 -138 -39 -177',null,'#f1767b',18)
    for(let i=0;i<10;i++) oval(41*sin(i+t),-145-(t*24+i*37)%380,7,7,'#bbffff23','#b8fffca1',2)
  })
}

function orbital({sky,stars,oval,path,box,grad,at,t}) {
  sky('#080d30','#372663'); stars()
  at(640,185,.27,()=>{
    oval(0,0,114,114,grad(-114,228,'#ffe398','#e9656d','#60267e'))
    path('M-108 -34Q-30 -21 110 -25L113 -9Q-41 0 -113 -16Z','#ffdfa572')
    path('M-117 -23C-354 6 -94 64 133 26Q293 -5 114 -24',null,'#ffd79b',15)
    path('M-198 15Q-33 100 200 8',null,'#ffc7b5',3)
  })
  oval(60,784,474,474,grad(310,220,'#6ee4ff','#2977c6','#161849'),'#a4f6ff',7)
  for(let i=0;i<8;i++) oval(170+i*25+32*sin(t*.1+i),382+19*i,83,6,'#dfffff50')
  path('M0 225L182 30H1098L1280 225V0H0ZM0 336L168 461H1112L1280 336V720H0Z','#353a64','#99bcd4',12)
  for(const x of [234,1046]) {
    box(x-14,27,28,433,'#4d5881',5,'#8b97be')
    box(x-6,44,8,123,'#b2fbff',4)
  }
  for(let i=0;i<24;i++) box(55+i*50,484,34,12,i%5?'#7689bc':'#7afff1',4)
}

function beach({sky,clouds,sun,box,path,grad,at,t}) {
  sky('#2387d5','#8ee8ff','#ffeeb9'); sun(668,162,77); clouds()
  box(0,267,1280,224,grad(267,190,'#0984b5','#25dbce','#caffed'))
  for(let i=0;i<48;i++) box(i*229%1270+14*sin(t+i),275+i*71%140,26+i%7*9,5,'#ffffff80',3)
  path('M0 382Q450 507 1280 393V720H0Z','#ffda94',cream,14)
  at(627,307+4*sin(t),.04*sin(t),()=>{
    path('M-54 0H64L44 23H-40Z','#d8484d',ink)
    path('M0 -105V-9H-48Z',cream); path('M8 -87L58 -9H8Z','#ff9b4d')
  })
  for(const x of [157,1123]) at(x,124,0,()=>{
    const s=x<640?1:-1
    path(`M0 0Q${-54*s} 201 ${-140*s} 410`,null,'#854636',43)
    for(let i=0;i<7;i++) at(0,0,i*.89+.06*sin(i+t),()=>{
      path('M0 0Q74 -83 212 30Q161 13 124 13L102 -8L110 14L70 9L57 -7L60 6Z',i%2?'#157459':'#219558')
    })
  })
}

function canyon({sky,sun,clouds,path,oval,at,t}) {
  sky('#c5627c','#ffbd67','#fff2b3'); sun(635,194,98); clouds()
  path('M0 230L110 250L225 187L399 204L433 282L645 368L824 317L873 221H980L1020 276L1280 209V720H0Z','#d7684a')
  for(const x of [0,1280]) at(x,0,0,()=>{
    path('M0 90H235L254 155L280 163L306 348L506 448H0Z','#9d3e43')
    path('M0 98H235L254 155L280 163L306 348L259 330L228 184L197 180L201 143H0Z','#fb8552')
    path('M0 221H241L248 256H0ZM0 303H257L260 316H0Z','#ca5041')
  },x?-1:1)
  path('M0 418Q303 361 684 427T1280 389V720H0Z','#ef9158')
  for(const x of [104,1188]) at(x,503,0,()=>{
    oval(0,0,90,11,'#963849')
    path('M0 0V-208M0 -67H-49Q-68 -67 -68 -93V-136M0 -105H54Q68 -105 68 -119V-165',null,'#244c48',33)
    path('M-8 -9V-208M-74 -102V-136M62 -118V-165',null,'#57905e',6)
  })
  for(let i=0;i<4;i++) at(474+i*42+30*sin(t*.4),121-19*sin(i),0,()=>{
    path(`M-16 ${-8*sin(i+t*2)}Q-3 -6 0 3Q3 -6 16 ${-8*sin(i+t*2)}`,null,ink,4)
  })
}

function music({sky,box,path,oval,at,t}) {
  sky('#472141','#c34d45','#5c244e')
  for(let i=0;i<27;i++) box(i*49,0,23,530,'#2b173d44')
  for(const x of [149,1131]) {
    box(x-110,87,220,450,'#8d4938',12,ink,9); box(x-97,102,194,422,ink,9)
    for(const [y,r] of [[201,66],[399,90]]) {
      oval(x,y,r,r,'#15102e','#f69852',6); oval(x,y,r*.78,r*.78,'#373050')
      const pulse=r*(.34+.05*sin(t*6))
      oval(x,y,pulse,pulse,ink,'#9b77a4')
    }
  }
  at(640,227,t*.52,()=>{
    oval(0,0,156,156,'#151326',brass,8)
    for(let r=80;r<150;r+=11) oval(0,0,r,r,null,'#39334b',3)
    path('M0 0L-142 -49Q-128 -91 -98 -112ZM0 0L142 49Q128 91 98 112Z','#ffffff23')
    oval(0,0,59,59,'#ec635a',cream); oval(0,0,8,8,ink)
  })
  for(let i=0;i<32;i++) {
    const h=33+25*sin(i*2+t*4)
    box(276+i*23,458-h,16,h,cream,5)
  }
}

function kitchen({sky,box,path,oval,grad,at,t}) {
  sky('#e99575','#ffedc3')
  for(let i=0;i<7;i++) for(let x=-60*(i%2);x<1280;x+=120)
    box(x,142+i*50,116,46,'#fffce379',5)
  for(let x=-30;x<1280;x+=192) {
    box(x,-44,190,212,'#30636a',7)
    box(x+5,-44,180,205,'#73bcb0',6)
    box(x+20,-44,150,174,'#579c97',7,'#9edac1')
    box(x+72,139,46,10,cream,5)
  }
  box(0,167,1280,56,grad(167,56,'#70384350','#70384300'))
  box(421,-70,438,422,grad(0,350,'#55c6e3','#fff4bd'),9,cream,16)
  oval(735,126,51,51,cream)
  path('M430 310Q530 187 650 299Q742 239 850 225V350H430Z','#7cb988')
  box(632,0,16,350,cream); box(425,160,430,12,cream); box(394,348,492,17,cream,6)
  box(0,437,1280,283,'#377578'); box(0,417,1280,24,'#99574a'); box(0,413,1280,10,cream)
  for(let x=0;x<1280;x+=216) box(x+7,454,202,93,'#69aea4',8)
  // Enamel stockpot and two wisps of steam.
  at(138,411,0,()=>{
    for(const x of [-17,18]) at(x,-120,.1*sin(t+x),()=>{
      path('M0 0C-30 -30 30 -46 0 -79',null,'#ffffffaa',9)
    })
    box(-106,-81,212,17,ink,8); box(-79,-92,158,94,'#df5346',24,'#813845')
    box(-61,-69,12,47,'#ff9971',6); box(-19,-122,38,22,ink,8)
    path('M-87 -89Q-64 -127 64 -109L87 -89Z','#fc7850','#813845')
  })
  box(946,204,334,9,'#80524a',4)
  for(const x of [1024,1120,1216]) at(x,210,.04*sin(t+x),()=>{
    box(-6,-5,12,79,ink,6); oval(0,84,19,27,'#42616b',ink)
    if(x===1120) box(-26,57,52,58,'#42616b',9,ink)
  })
  for(let i=0;i<7;i++) oval(1075+i*22,374-30*sin(i*.52),27,26,i%2?'#e35640':'#ffb62c')
  path('M1034 364H1246Q1232 418 1168 412H1112Q1058 416 1034 364Z',cream,'#b36345')
}

function classroom({sky,box,oval,path,at,t,grad}) {
  sky('#ffd490','#fcaf65')
  box(52,85,1176,365,'#a86042',10,'#774437',7)
  box(71,104,1138,325,grad(103,330,'#164449','#31746a'),4,'#ffcc80')
  box(38,430,1204,17,'#f1aa60',5); box(1025,404,82,25,'#a86f56',5)
  box(1127,420,48,9,cream,3)
  path('M108 311H268L108 176ZM108 290H129V311M176 176Q284 176 268 277',null,cream,5)
  path('M255 263L268 278L281 259M113 337H262M91 183V310',null,'#fdca66',4)
  at(1101,249,0,()=>{
    for(let i=0;i<3;i++) at(0,0,i*PI/3,()=>oval(0,0,84,30,null,cream,4))
    oval(0,0,12,12,'#ffe480'); oval(42,-72,8,8,'#ffae84')
  })
  for(let i=0;i<7;i++) at(640,273,i*.9,()=>oval(0,-53,31,31,null,'#c3efd790',3))
  oval(640,105,64,64,cream,'#713f3b',8)
  for(let i=0;i<12;i++) at(640,105,i*PI/6,()=>box(-2,-55,4,10,ink))
  path('M614 88L640 105L673 79',null,ink,7)
  at(640,105,t*PI/30,()=>box(-1,-45,3,54,'#ef6242'))
  box(0,480,1280,240,'#985648')
  for(let x=9;x<1280;x+=160) box(x,491,145,190,'#c48158',8)
}

function laboratory({sky,box,path,oval,at,grad,t}) {
  sky('#152249','#287e99','#163357')
  for(let x=20;x<1280;x+=180) box(x,16,163,394,'#13255341',14,'#83f3fc40')
  for(const y of [59,89]) path(`M-10 ${y}H300L350 ${y+50}H930L980 ${y}H1290`,null,'#789fc2',14)
  for(const x of [180,640,1100]) {
    box(x-94,45,188,24,'#acffff',12)
    box(x-105,33,210,49,'#71fbff32',24)
  }
  at(640,238,0,()=>{
    oval(0,0,100,100,'#123359','#66e7f3',5)
    for(let i=0;i<3;i++) at(0,0,t*.18+i*PI/3,()=>{
      oval(0,0,80,27,null,'#78e5fe',3); oval(80,0,7,7,cream)
    })
    oval(0,0,18,18,'#7cffba')
  })
  box(0,434,1280,286,'#112141'); box(0,435,1280,10,'#7df3ff')
  for(const [x,color] of [[148,'#62ff98'],[1132,'#ff72d7']]) at(x,430,0,()=>{
    path('M-34 -237V-154L-105 -31Q-118 0 -87 0H87Q118 0 105 -31L34 -154V-237Z','#a1fbff40','#c2f8ff',7)
    path('M-55 -99Q-23 -115 0 -99T55 -99L95 -27Q102 -10 82 -10H-82Q-102 -10 -95 -27Z',grad(-108,95,color,'#4584c4'))
    box(-49,-254,98,21,'#a3effa',8,cream)
    path('M-18 -226V-147L-51 -91',null,'#ffffff99',8)
    for(let i=0;i<11;i++) {
      const y=(i*79+t*28)%310, r=4+i%6
      oval(17*sin(i*2+t),-26-y,r,r,'#ffffff37',color,2)
    }
    for(let i=0;i<4;i++) box(23,-196+i*15,11,4,cream)
  })
}

function diningRoom({sky,box,oval,path,grad,t}) {
  sky('#f0c9a0','#ffe8c8'); box(0,0,1280,438,'#c46a55')
  for(let x=40;x<1240;x+=160) box(x,70,124,230,'#7a3040',12,'#3a1820')
  box(0,300,1280,48,'#5a2430'); box(0,438,1280,282,grad(438,282,'#8a4a38','#5a2e24'))
  for(const x of [280,640,1000]) { oval(x,560,150,18,'#00000033'); box(x-90,500,180,18,'#d8b48a',6,'#3a2018') }
  oval(640,96+4*sin(t),22,22,cream)
}

function railway({sky,box,oval,path,t}) {
  sky('#7eb6d8','#e8f4ff'); box(0,250,1280,190,'#6a7380')
  path('M0 430H1280M0 458H1280',null,'#2a3138',10)
  for(let x=0;x<1280;x+=48) box(x,424,28,40,'#8a6238')
  box(0,478,1280,242,'#c8b89a'); box(80,120,280,250,'#8a4038',8,'#2a1814')
  oval(640,168,78,78,'#f4efe0','#243147'); path(`M640 168L${640+40*sin(t)} ${168-40*cos(t)}`,null,'#b42318',4)
  box(200,500,180,18,'#6b4a32',6); box(900,500,180,18,'#6b4a32',6)
}

function miningTown({sky,box,path,oval,t}) {
  sky('#d8a070','#f4e0b8'); path('M0 300L180 240L360 290L560 210L780 280L1020 220L1280 270V438H0Z','#8a5a40')
  box(0,438,1280,282,'#c4a070')
  for(const [x,h,c] of [[80,220,'#6a4030'],[280,180,'#7a4a34'],[900,200,'#5a3828'],[1100,170,'#6e4632']]) box(x,438-h,160,h,c,4,'#2a1810')
  path('M620 438V180H700V438',null,'#3a3030',10); oval(200+(t*30)%900,520,18,8,'#c4a07088')
}

function archive({sky,box,oval,t}) {
  sky('#6a5340','#c4a882'); box(0,438,1280,282,'#6a4a32')
  for(const base of [0,980]) { box(base,40,300,400,'#3a281c'); for(let y=70;y<420;y+=50) for(let x=base+16;x<base+280;x+=28) box(x,y,22,40,'#8a3040',3) }
  box(430,470,420,24,'#8a6238',6); oval(500+(t*20)%280,180,4,4,cream)
}

function townHall({sky,box,oval,t}) {
  sky('#3a4a78','#d8c8a0'); box(80,60,1120,300,'#2a3458',8); oval(640,160,70,70,'#d9a441')
  box(0,438,1280,282,'#6a4a38'); box(540,430,200,90,'#5a3a28',8)
  for(let i=0;i<8;i++) oval(160+i*140,640,28,18,'#1a1420')
  oval(640,160,10+4*sin(t*2),10,cream)
}

function spacecraft({sky,box,oval,stars,t}) {
  sky('#050b1c','#12305a'); stars(); oval(860,180,120,120,'#4fb3d9','#8fd4f0')
  box(0,300,1280,40,'#1b2c47'); box(0,438,1280,282,'#0d1729')
  box(180,400,280,90,'#1b2c47',10,'#5d7ea3'); box(820,400,280,90,'#1b2c47',10,'#5d7ea3')
  box(200,420,40+10*Math.abs(sin(t)),8,'#7df3ff',2)
}

function orbitExterior({sky,oval,path,stars,t}) {
  sky('#040817','#12203f'); stars(); oval(780,280,210,210,'#3d8ec4','#9ad8f0')
  path('M0 520Q320 470 640 530T1280 500V720H0Z','#1a2438')
  oval(780+240*cos(t*.3),280+80*sin(t*.3),10,10,'#ffe9b0')
}

function detectiveOffice({sky,box,path,t}) {
  sky('#4a4038','#c4b49a'); box(80,70,420,280,'#2a2420')
  for(let y=80;y<340;y+=18) box(90,y,400,8,'#1a1612')
  box(760,90,420,240,'#d8c8a0',6); path('M800 140H1120M820 190H1080',null,'#8a3040',3)
  box(0,438,1280,282,'#5a4030'); box(430,490,420,28,'#6a4a32',6)
  box(500,200,16+4*sin(t*3),16,'#fff3cc',8)
}
