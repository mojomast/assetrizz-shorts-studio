// Lantern Bay. Coordinates stay in stage space; the caller owns the camera.
const {sin, cos, PI} = Math
const ink='#243147', cream='#fff3cc', gold='#ffbe55', red='#e85243', sea='#17646b', shade='#25194044'
const sets={street,restaurant,studio,cafe,park,apartment}
const objects={cup,table,chair,sign,mic,plant,counter,box,bench,lamp}
export const locations=Object.freeze(Object.keys(sets))
export const propKinds=Object.freeze(Object.keys(objects))

export function drawLocation(ctx,location,lighting='day',t=0) {
  const b=brushes(ctx,t,lighting)
  b.at(0,0,()=>{
    ctx.lineJoin=ctx.lineCap='round'
    b.clip('M0 0H1280V720H0Z',()=>{
      const set=Object.hasOwn(sets,location)?sets[location]:street
      set(b)
      if(b.phase) b.rect(0,0,1280,720,b.phase===1?'#ec55251a':set===street||set===park?'#17155659':'#24155d30')
    })
  })
}

export function drawProp(ctx,prop,t=0) {
  if(!Object.hasOwn(objects,prop.kind)) return
  const b=brushes(ctx,t)
  b.at(prop.x,prop.y,()=>{
    ctx.lineJoin=ctx.lineCap='round'
    objects[prop.kind](b,prop.color||undefined,prop.label)
  },prop.scale??1)
}

function brushes(c,t,lighting) {
  const phase=lighting==='night'?2:lighting==='dusk'?1:0
  function paint(p,f,s,w=4) {
    if(f){ c.fillStyle=f; c.fill(p) }
    if(s){ c.strokeStyle=s; c.lineWidth=w; c.stroke(p) }
  }
  function path(d,...args){ paint(new Path2D(d),...args) }
  function rect(x,y,w,h,f,r=0,s,l) {
    if(!r&&!s){ c.fillStyle=f; c.fillRect(x,y,w,h); return }
    const p=new Path2D(); p.roundRect(x,y,w,h,r); paint(p,f,s,l)
  }
  function oval(x,y,w,h,...args){ const p=new Path2D(); p.ellipse(x,y,w,h,0,0,2*PI); paint(p,...args) }
  function grad(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h)
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v)); return g
  }
  function glow(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,color); g.addColorStop(1,color.slice(0,7)+'00')
    rect(x-r,y-r,r*2,r*2,g)
  }
  function text(str,x,y,size,color,width,font='sans-serif'){
    c.font=`bold ${size}px ${font}`; c.textAlign='center'; c.textBaseline='middle'; c.fillStyle=color
    c.fillText(str,x,y,width)
  }
  function at(x,y,fn,scale=1,angle=0){
    c.save()
    try { c.translate(x,y); c.rotate(angle); c.scale(scale,scale); fn() } finally { c.restore() }
  }
  function clip(d,fn){ at(0,0,()=>{ c.clip(new Path2D(d)); fn() }) }
  return {t,phase,rect,path,oval,grad,glow,text,at,clip}
}

// The same headland, beacon and skiff can be seen from either side of the pier.
function harbor({rect,grad,path,oval,at,phase,t,glow},beacon=1100) {
  const skies=[['#50bcdb','#fffbcd'],['#79579e','#fd987a','#ffe38d'],['#10234d','#446898']]
  rect(0,0,1280,720,grad(0,355,...skies[phase]))
  if(phase===2) for(let i=1;i<73;i++) oval(i*331%1280,i*i*37%308,1.7+sin(i+t),2,cream)
  const y=[98,260,120][phase]
  glow(984,y,145,'#fffaaa96'); oval(984,y,42,42,cream)
  for(let i=0;i<6;i++) at((i*967+t*5)%1680-200,61+i*39,()=>{
    path('M-134 0Q-120 -18 -64 -13Q-58 -48 -17 -36C2 -100 73 -62 72 -25Q115 -29 134 0Z',phase===2?'#7195cb36':'#fff9ed9a')
  },.65+i%3*.25)
  path('M0 296Q181 197 322 303Q617 219 787 328Q949 278 1045 311L1280 243V388H0Z',phase?'#575989':'#79b7ba')
  rect(0,338,1280,382,grad(338,265,...[['#57cacc','#197586'],['#d98788','#4e5690'],['#285182','#0c2748']][phase]))
  for(let i=1;i<84;i++) rect(i*149%1280+sin(t+i)*9,340+i*i*7%227,10+i%5*15,3,'#fffdde77',2)
  at(beacon,336,()=>{
    path('M-116 8L-58 -13L-18 -8L4 -25L52 -20L128 8Z','#34556a')
    path('M-25 -12L-14 -124H14L25 -12Z',cream,ink,3)
    path('M-20 -66L17 -95L20 -66L-23 -36Z',red)
    rect(-16,-152,32,31,gold,3,ink); rect(-24,-128,48,9,ink,3)
    path('M-24 -153L0 -174L24 -153Z',red,ink)
    if(phase){ path(`M0 -140l${sin(t)*366} -45v70Z`,'#fffab945'); glow(0,-140,60,'#ffe38a') }
  })
  at(176+sin(.1*t)*46,355+sin(t*2)*3,()=>{
    path('M-56 0H58L34 20H-30Z',red,ink,3); path('M0 -100V-6H-47ZM8 -71L48 -6H8Z',cream)
  })
}

function logo({rect,oval,path,at,text,grad}) {
  rect(-278,-49,556,104,grad(-49,105,sea,'#12374a'),44,ink,7)
  rect(-269,-40,538,85,null,36,gold,3)
  text('THE DIZZY CLAM',53,-6,43,cream,368,'serif')
  text('P I E R   9     /     E S T.   1 9 6 2',46,26,15,gold,320)
  at(-205,0,()=>{
    oval(0,0,62,62,red,ink,5); oval(0,0,54,54,null,cream,2)
    path('M-18 34Q-63 -7 -37 -16Q-34 -37 -15 -31Q0 -51 15 -31Q36 -38 37 -16Q63 -7 18 34Z','#ffce89',ink,3)
    path('M-37 -16L-15 21M-15 -31L-6 22M15 -31L6 22M37 -16L15 21',null,'#eb8247',4)
    for(const x of [-15,15]) at(x,0,()=>{
      oval(0,0,12,12,cream,ink,2); path('M0 0q0 -4 4 -2q5 7 -4 8q-11 0 -8 -12',null,ink,2)
    })
    path('M-7 15Q0 24 7 14',null,ink,3)
  },1,-.16)
}

function street(b){
  const {rect,path,oval,at,grad,text,phase,glow}=b
  harbor(b,1160)
  // Rope rail and pilings behind the storefront.
  path('M846 413Q976 503 1106 413Q1236 503 1366 413',null,'#a86a49',10)
  for(const x of [846,1106]){
    rect(x-19,388,38,166,'#925347',7,ink); oval(x,390,20,7,'#edb065',ink)
    for(let i=0;i<3;i++) rect(x-24,406+9*i,48,9,'#e8bb78',4,ink,2)
  }
  rect(0,514,1280,206,grad(514,206,'#ffc388','#ce7659'))
  for(const [i,y] of [518,548,588,642,711].entries()){
    rect(0,y,1280,4,'#8b4745'); rect(0,y+4,1280,2,'#ffdfa0')
    for(let x=i%2*250+38;x<1280;x+=535) {
      rect(x,y-(i*10+19),4,i*10+20,'#975044'); oval(x-13,y-10,3,3,'#975044')
    }
  }
  path('M0 514H885L994 579H0Z',shade)
  rect(0,0,880,523,'#2a8789',0,ink,8)
  for(let y=0;y<520;y+=25){ rect(0,y,880,3,sea); rect(0,y+3,880,2,'#80c6ae') }
  for(const x of [12,369,844]) rect(x,0,26,523,cream,3,ink,4)
  rect(49,190,300,334,red,6,ink,8)
  for(const [x,w,h] of [[74,250,199],[417,397,227]]){
    rect(x-9,210,w+18,h+18,cream,4,ink)
    rect(x,219,w,h,grad(219,h,...(phase?['#ad5449','#ffdd79']:['#184660','#65a1a0'])),0,ink)
    path(`M${x+109} 220h72l-107 ${h}h-72Z`,'#fffbec29')
    if(x===417){
      for(const u of [510,719]) at(u,307,()=>pendant(b),.67)
      rect(x,383,w,62,'#572f43'); rect(x,384,w,11,'#a0534c')
      rect(x+w/2,216,10,h+2,cream); rect(x,325,w,10,cream)
    }
  }
  at(199,314,()=>{ rect(-76,-28,152,56,ink,12,cream,3); text(phase===2?'CLOSED':'OPEN',0,2,36,gold,128) },1,-.11)
  rect(294,434,19,63,gold,8,ink)
  rect(0,0,900,125,'#1a4655',2,ink,8)
  rect(0,133,879,92,shade)
  for(let i=0;i<15;i++) at(i*62,118,()=>{
    path('M0 0H62L65 65Q31 108 -2 65Z',i%2?cream:red,ink,3)
    path('M0 0H62V24H0Z',shade)
  })
  at(462,73,()=>logo(b),1.07)
  for(const x of [32,813]) for(let i=0;i<3;i++) {
    oval(x+i*25,65,7,7,cream); if(phase) glow(x+i*25,65,24,gold)
  }
  at(855,544,()=>plant(b,'#f59c46'),.84)
}

function floorboards({rect,path,grad},color='#cc7961'){
  rect(0,489,1280,231,grad(489,231,'#84444b',color,'#edaa73'))
  for(let i=-8;i<=8;i++) path(`M${640+i*88} 489l${i*100} 231`,null,'#762e3a55',3)
  for(const y of [526,581,667]){rect(0,y,1280,3,'#65263e66'); rect(0,y+3,1280,2,'#ffe29866')}
}

function pendant({rect,path,oval,glow,grad}){
  rect(-3,-210,6,183,ink); rect(-12,-49,24,24,gold,6,ink)
  path('M-50 0Q-42 -40 0 -38Q42 -40 50 0Z',red,ink)
  path('M-40 0L-104 214H104L40 0Z',grad(0,214,'#ffe89366','#ffca4f00'))
  oval(0,0,51,10,cream,ink); glow(0,6,90,'#ffdb7299')
}

function restaurant(b){
  const {rect,path,oval,at,text,grad,clip,t}=b
  rect(0,0,1280,511,grad(0,510,'#265168','#479996'))
  for(let x=0;x<1280;x+=42) rect(x,0,4,475,'#15334c55')
  floorboards(b)
  rect(0,0,1280,62,'#904344',2,ink,7); rect(0,45,1280,12,'#dc8150')
  // Kitchen pass with enamel tiles and Old Bessie.
  rect(360,99,560,399,'#783940',18,ink,7)
  rect(386,130,508,227,grad(130,220,'#884442','#f9b261'),12,ink,6)
  for(let y=152;y<348;y+=33){
    rect(388,y,503,3,'#fff7bc44')
    for(let x=414+y%2*35;x<884;x+=70) rect(x,y,3,33,'#fff7bc44')
  }
  for(let x of [445,512,761,834]){
    rect(x-4,134,8,80,ink,4); oval(x,216,23,26,sea,ink); oval(x,216,13,16,null,'#559392',3)
    for(let i=0;i<4;i++) rect(x-36,338-i*10,72,11,cream,6,ink,2)
  }
  at(640,336,()=>{
    for(const x of [-26,12,32]) path(`M${x} -92q${22*sin(x+t*2)} -20 0 -38t0 -36`,null,'#fff9e998',8)
    rect(-95,-65,190,29,null,ink,10)
    rect(-72,-81,144,94,grad(-81,94,'#bb5031','#ffac5c','#aa432f'),22,ink,5)
    oval(0,-97,15,10,ink); path('M-79 -75Q-74 -97 0 -96Q74 -97 79 -75Z','#f48345',ink)
    rect(-78,-80,156,11,gold,4,ink); rect(-55,-57,11,44,'#ffdf95',5)
    rect(-29,-48,58,33,gold,7,ink,3); text('B',0,-30,26,ink,42,'serif')
  })
  rect(372,366,536,112,sea)
  for(let x=389;x<905;x+=32) rect(x,378,3,100,'#13364977')
  rect(381,455,518,7,'#51a29a',3)
  rect(328,348,624,32,'#ef9651',9,ink,6); rect(335,353,610,7,'#ffdb85',4)
  at(640,87,()=>logo(b),1.17)
  for(const x of [162,1118]){
    oval(x,239,128,128,ink); oval(x,239,119,119,'#de9346'); oval(x,239,101,101,ink)
    clip(`M${x-95} 239a95 95 0 1 1 190 0a95 95 0 1 1 -190 0`,()=>at(x-((x===162?176:1100)*.6),66,()=>harbor(b),.6))
    for(let i=0;i<10;i++) oval(x+110*sin(i*PI/5),239+110*cos(i*PI/5),5,5,cream,ink,2)
    at(x,528,()=>{
      oval(0,-1,213,17,shade); rect(-181,-199,362,189,'#982f40',25,ink,6)
      for(let i=-3;i<=3;i++) rect(i*49-24,-191,48,122,grad(-191,122,'#ff8460','#ad3340'),19,'#95263e',3)
      rect(-190,-74,380,43,red,19,ink,5)
      at(0,24,()=>table(b,'#ffd28a'),.91)
      for(const i of [-1,1]) at(i*31,-117,()=>{
        rect(-12,-35,24,35,i===1?red:cream,7,ink,3); rect(-8,-42,16,9,ink,4)
      })
    },.93)
  }
  for(const x of [300,980]) at(x,111,()=>pendant(b))
  if(b.phase) for(const x of [300,980,640]) b.glow(x,135,224,b.phase===2?'#ffac5455':'#ffd07433')
}

function studio({rect,path,oval,grad,at,text,glow,t,phase}){
  const cyan='#74f6ff', navy='#101832'
  rect(0,0,1280,720,navy)
  rect(0,68,1280,383,grad(68,380,'#10164e',['#0a90c8','#7a5cba','#0f4898'][phase],'#21356e'))
  for(let i=0;i<60;i++){
    const x=i*22,h=40+Math.floor(50*cos(i*52)+58)
    rect(x,446-h,23,h,'#08184c77')
    for(let j=1;j<h/15;j++) rect(x+6,446-15*j,10,5,'#67dada44')
  }
  at(640,242,()=>{
    glow(0,0,289,'#1ad9ffbb'); oval(0,0,171,171,'#07368988',cyan,2)
    for(let i=1;i<=4;i++){
      const a=i*.36
      oval(0,0,171*sin(a),171,null,'#96ffff77',2)
      oval(0,0,171,171*sin(a),null,'#96ffff77',2)
    }
    at(0,0,()=>{
      oval(0,0,396,75,null,'#fff6ee77',4)
      const x=cos(t*.67)*396,y=sin(t*.67)*75
      glow(x,y,48,cyan); oval(x,y,7,7,cream)
    },1,-.26)
  })
  for(let x=48;x<1280;x+=148) rect(x,68,3,382,'#08104055')
  for(let y=154;y<445;y+=95) rect(0,y,1280,3,'#08104055')
  at(640,231,()=>{
    path('M-184 -70H208L184 42H-208Z',navy)
    path('M-154 42H142L130 81H-166Z',red)
    text('NEWS',0,-10,100,'#ffffff',352)
    text('L A N T E R N   B A Y',-10,62,21,'white',261)
  })
  for(const x of [88,1192]){
    rect(x-41,0,82,495,navy); rect(x-27,0,54,489,grad(0,490,'#596390','#202858','#818bb0'))
    rect(x-6,0,12,480,cyan); glow(x,186,91,'#43dbff88')
  }
  path('M0 0H1280V97Q640 15 0 97Z',navy)
  path('M0 83Q640 1 1280 83M0 441Q640 486 1280 441',null,cyan,8)
  for(let i=0;i<8;i++){
    const x=150+i*140,y=23+(i-3.5)**2*2
    oval(x,y,31,7,'white'); glow(x,y,61,cyan)
  }
  rect(0,492,1280,228,grad(492,230,'#4466a2','#16234d','#28367c'))
  oval(640,637,710,136,'#171c47',red,11); oval(640,630,715,132,grad(498,255,'#4475ad','#152155'),cyan,5)
  oval(640,630,550,104,null,'#7fddff88',2)
}

function cafe(b){
  const {rect,path,oval,grad,at,text,clip}=b
  rect(0,0,1280,518,'#e69569')
  for(let i=0;i<16;i++){
    rect(0,i*32,1280,4,'#ffcf8d')
    for(let x=i%2*49;x<1280;x+=98) rect(x,i*32,4,32,'#ffcf8d')
  }
  floorboards(b,'#ac5652')
  const arch='M37 457V251A242 222 0 0 1 521 251V457Z'
  clip(arch,()=>harbor(b,421)); path(arch,null,ink,27); path(arch,null,'#643c40',18)
  for(const x of [160,396]) rect(x,52,13,402,ink)
  rect(34,205,488,14,ink)
  rect(0,0,1280,33,'#633743',0,ink,5)
  rect(579,57,644,167,'#603948',9,ink); rect(591,68,620,144,'#183e40',7,cream,3)
  text('Ferry House Coffee',900,115,48,cream,552,'serif')
  text('ESPRESSO   •   TEA   •   BUNS',900,171,21,gold,516)
  for(const x of [102,452,553,1244]) at(x,111,()=>pendant(b),.82)
  at(886,505,()=>counter(b,'#398076'),1.24,0)
  // Espresso bar, gauge and stacked cups.
  at(874,275,()=>{
    rect(-114,-17,228,112,ink,15); rect(-97,6,194,75,'#69505a',10)
    for(const x of [-66,66]){
      rect(x-14,11,28,32,gold,7,ink); rect(x-6,24,47,10,ink,4)
      at(x,79,()=>cup(b),.6)
    }
    rect(-121,-25,242,48,'#90cabb',14,ink); oval(0,-2,20,20,cream,ink)
    path('M0 -2l8 -10',null,red,4)
  },.79)
  for(const x of [647,692,1050,1095]) at(x,343,()=>{
    rect(-18,-74,36,74,'#ab5b3c',7,ink); rect(-21,-76,42,11,gold,3,ink); oval(0,-37,13,15,cream)
  })
  at(246,553,()=>table(b,'#bc6243'),1.05)
  at(211,389,()=>cup(b,'#96eac6'))
  at(1237,538,()=>plant(b),1.35)
}

function park(b){
  const {rect,path,oval,grad,at,t}=b
  harbor(b,967)
  path('M0 326Q179 299 460 408Q761 471 1280 344V720H0Z',grad(360,360,'#6cba68','#c0d85a'))
  path('M0 519Q659 440 1280 511V699Q652 626 0 720Z','#ffdda0')
  for(let i=0;i<18;i++) oval(i*163%1280,543+i*17%94,7+i%6*6,4,'#cc87543d')
  for(let i=0;i<4;i++) at(493+i*69+sin(t*.5+i)*9,103+31*sin(i*2),()=>{
    const y=-12+sin(4*t+i)*9
    path(`M-26 ${y}Q-6 -16 0 0Q8 -17 26 ${y}`,null,ink,4)
  },.8-i*.09)
  for(const x of [79,1199]) at(x,427,()=>{
    oval(0,4,178,24,'#32683e88')
    path('M-66 0Q-22 -51 -37 -168L-151 -310L-120 -318L-14 -236L19 -409L56 -392L32 -196L145 -304L162 -281L23 -115Q21 -14 70 0Z','#874543',ink,6)
    path('M-17 -201Q-8 -56 -27 -19M5 -174L25 -314',null,'#b96943',11)
    for(let i=0;i<13;i++){
      const u=169*cos(i*2.35),v=-344+95*sin(i*2.35)
      oval(u,v,104,96,'#186352'); oval(u,v-28,99,92,i%2?'#3c9c59':'#6cbc4b')
      oval(u-22,v-77,55,29,'#b6d85e')
    }
  })
  for(let i=0;i<14;i++){
    const x=i<7?i*43:1280-(i-7)*43,y=410+21*sin(i*2)
    oval(x,y,51,48,'#216e55'); oval(x,y-19,46,37,'#489848'); oval(x-8,y-44,14,6,'#95c855')
  }
  at(640,447,()=>{
    oval(0,18,176,22,shade)
    rect(-142,-40,284,57,'#639296',22,ink)
    oval(0,-35,152,31,'#75d9e0',ink,6); oval(0,-36,143,25,null,cream,8)
    path('M-34 -32L-14 -115H14L34 -32Z','#94c2bb',ink)
    path('M-72 -129Q-56 -57 0 -82Q56 -57 72 -129Z','#7fafa8',ink)
    oval(0,-129,72,12,'#72d7f5',ink)
    for(let i=-2;i<=2;i++){
      const x=24*i,y=-190+11*Math.abs(i)+5*sin(t*3+i)
      path(`M0 -129Q${x} ${y-48} ${x} -130`,null,'#eaffffbb',7)
      oval(x,y,4,5,'white')
    }
    for(const x of [-69,69]) path(`M${x} -126q${x/2} 9 ${x/2} 88`,null,'#c2fcff',8)
  })
  at(248,481,()=>bench(b),.81)
  for(let i=1;i<27;i++){
    const x=i*457%1280,y=677+i*91%52
    path(`M${x-11} ${y-12}l12 21 9 -25`,null,'#53994b',5); oval(x,y-12,6,6,i%2?cream:red)
  }
}

function apartment(b){
  const {rect,oval,path,grad,at,clip}=b
  rect(0,0,1280,518,grad(0,503,'#edab7e','#ffe6a0'))
  rect(0,456,1280,53,'#854148'); floorboards(b)
  rect(653,26,555,328,cream,14,ink)
  clip('M672 44H1190V335H672Z',()=>at(302,18,()=>harbor(b,945),.77))
  rect(918,39,15,301,cream); rect(663,163,533,15,cream)
  for(const x of [664,1192]) at(x,28,()=>{
    path('M-75 0H75L40 203L66 385Q0 407 -66 385L-40 203Z',sea,ink)
    path('M-35 0L-17 206L-32 380M30 0L14 206L24 380',null,'#479692',14); rect(-46,201,92,20,gold,8,ink)
  })
  rect(552,12,734,16,'#713e42',8,ink)
  for(let i=0;i<3;i++){
    const y=121+i*146
    rect(0,y,291,24,'#944b45',4,ink)
    for(let j=0;j<7;j++){
      const h=52+(j*71+i*37)%59,x=22+j*31
      rect(x,y-h,30,h,[sea,red,gold,cream,'#856093'][(j+i)%5],3,ink,3)
      rect(x+5,y-22,20,7,ink)
    }
  }
  at(446,143,()=>{
    rect(-102,-109,204,218,cream,3,ink,7); rect(-83,-92,166,184,'#669c96')
    oval(0,-22,57,57,gold); path('M-83 15Q-49 0 0 20T83 13V92H-83Z',sea)
    path('M-52 47Q-22 28 6 48T59 45',null,cream,6)
  },1,-.045)
  oval(690,601,532,102,'#9b3852'); oval(690,601,492,87,null,'#ff9862',7)
  oval(694,516,393,30,shade)
  for(const x of [430,954]) rect(x,458,27,63,ink,4)
  for(const x of [538,846]) rect(x-154,303,308,177,'#507793',44,ink,6)
  rect(365,410,648,85,'#355078',33,ink,6)
  for(const x of [369,1015]){
    rect(x-46,369,92,128,'#5d85a0',34,ink,6)
    at(x+(x<600?118:-118),376,()=>{
      rect(-53,-54,106,108,red,22,ink); path('M-40 0L0 -41L40 0L0 41Z',gold)
    },1,x<600?-.22:.22)
  }
  at(1130,538,()=>lamp(b),1.16)
  at(168,539,()=>plant(b),1.14)
}

// Portable objects share the same feet convention as cast placements.
function cup({rect,oval,path,t,text},color=cream,label){
  oval(2,-2,33,5,shade); rect(11,-44,30,30,null,10,ink,10); rect(12,-44,29,30,null,10,color,5)
  rect(-28,-51,56,50,color,13,ink); oval(0,-48,28,7,'#72382b',ink,3)
  path('M-19 -36v19',null,'#ffffff88',5)
  for(const x of [-9,10]) path(`M${x} -61q${11*sin(t*3+x)} -9 0 -16t0 -14`,null,'#fffaf0ba',4)
  if(label) text(label,0,-24,13,ink,45)
}

function table({oval,rect},color='#df8851'){
  oval(0,-5,137,10,shade); oval(0,-12,81,10,sea,ink,6)
  rect(-16,-136,32,123,sea,9,ink,6); rect(-10,-125,6,100,'#69ada3')
  rect(-167,-155,334,32,color,15,ink,6); oval(0,-155,165,17,color,ink,5)
  oval(0,-155,154,12,'#ffebaf55')
}

function chair({rect,oval,path},color='#ea6147'){
  oval(0,-4,91,9,shade)
  for(const x of [-1,1]){
    path(`M${x*58} -215L${x*52} -102L${x*68} -9`,null,ink,17)
    path(`M${x*58} -215L${x*52} -102L${x*68} -9`,null,'#c17a4d',8)
  }
  rect(-73,-239,146,77,color,19,ink,6); rect(-78,-118,156,31,color,13,ink,6)
  rect(-57,-228,114,6,'#ffffff66',3)
}

function sign({rect,text,oval},color=sea,label='PIER 9'){
  oval(0,-5,59,8,shade); rect(-11,-169,22,167,'#b76843',5,ink,5)
  rect(-121,-239,242,112,color,12,ink,6); rect(-113,-231,226,96,null,9,cream,3)
  text(label,0,-179,37,cream,203)
}

function mic({oval,rect,path},color=red){
  oval(0,-7,41,8,ink); rect(-6,-74,12,64,'#889ab0',6,ink)
  path('M-34 -104V-87A34 34 0 0 0 34 -87V-104',null,ink,8)
  rect(-23,-139,46,74,color,21,ink,5)
  for(let i=0;i<4;i++) rect(-14,-124+i*11,28,5,ink,2)
}

function plant({oval,rect,path,at},color='#d96542'){
  oval(0,-4,71,8,shade)
  for(let i=-3;i<=3;i++) at(0,-71,()=>{
    path('M0 7Q-67 -51 0 -139Q56 -78 0 7Z',i%2?'#409158':'#76b947',ink)
    path('M0 9V-93',null,'#196453',5)
  },1.3-Math.abs(i)*.17,i*.38)
  path('M-54 -82H54L38 -3H-38Z',color,ink,5); rect(-61,-93,122,26,color,7,ink,5)
  path('M-45 -63H45L43 -48H-43Z',shade)
}

function counter({rect,oval,text},color=sea,label){
  oval(0,-4,241,12,shade); rect(-210,-154,420,151,color,7,ink,6)
  for(let x=-189;x<210;x+=27) rect(x,-130,5,117,shade)
  rect(-226,-174,452,36,'#d7884c',11,ink,6); rect(-215,-168,430,7,'#ffdf8c',4)
  if(label){ rect(-139,-113,278,79,ink,32); text(label,0,-72,34,cream,249) }
}

function box({rect,path,text},color='#d78a42',label){
  rect(-74,-130,148,127,color,4,ink,6); path('M-74 -130L-57 -150H57L74 -130Z',color,ink,5)
  path('M-14 -147H14L20 -128V-83L10 -88L0 -83L-16 -88Z','#fff2b594')
  rect(-57,-71,114,52,cream,4); text(label||'↑ ↑',0,-41,29,ink,101)
}

function bench({oval,rect},color='#ce7040'){
  oval(0,-5,204,13,shade)
  for(const x of [-149,149]) rect(x-11,-190,22,189,sea,9,ink,6)
  for(const y of [-205,-161,-109]){
    rect(-201,y,402,39,color,7,ink,5); rect(-193,y+5,386,5,'#ffffff55',2)
    for(const x of [-149,149]) oval(x,y+20,5,5,ink)
  }
}

function lamp({oval,path,rect,glow,grad},color=gold){
  oval(0,-9,62,10,sea,ink,5); rect(-8,-269,16,259,gold,5,ink)
  glow(0,-264,164,'#ffec9077')
  path('M-38 -329H38L86 -223H-86Z',color,ink,5)
  path('M-66 -223L-153 -40H153L66 -223Z',grad(-223,183,'#fff6c933','#fff6c900'))
  oval(0,-223,86,11,cream,ink); rect(52,-218,4,47,ink); oval(54,-171,5,8,gold,ink,2)
}
