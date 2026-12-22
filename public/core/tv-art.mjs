// All poses are functions of program time, including the practical lights.
const ink = '#191831', cream = '#fff9e9', gold = '#ffcc59'
const { sin, cos, PI } = Math

function paint(c) {
  c.lineJoin = c.lineCap = 'round'
  function finish(p, fill, width, stroke = ink) {
    if (fill) { c.fillStyle = fill; c.fill(p) }
    if (width) { c.lineWidth = width; c.strokeStyle = stroke; c.stroke(p) }
  }
  function path(d, fill, width = 0, stroke) {
    finish(new Path2D(d), fill, width, stroke)
  }
  function oval(x,y,w,h,...style) {
    const p = new Path2D()
    p.ellipse(x,y,w,h,0,0,2*PI)
    finish(p,...style)
  }
  function box(x,y,w,h,r,...style) {
    const p = new Path2D()
    p.roundRect(x,y,w,h,r)
    finish(p,...style)
  }
  function grad(y,h,...colors) {
    const g = c.createLinearGradient(0,y,0,y+h)
    colors.forEach((color,i) => g.addColorStop(i/(colors.length-1), color))
    return g
  }
  return {path,oval,box,grad}
}

export function drawSet(c, kind, t) {
  c.save()
  const {path,oval,box,grad} = paint(c)
  const talk = kind==='talk', doc = kind==='documentary'
  if (kind==='comedy') {
    box(0,0,1280,720,0,'#541438')
    for(let x=-40;x<1360;x+=86) {
      const fabric = c.createLinearGradient(x-50,0,x+36,0)
      ;['#511136','#a92048','#da4353','#731138'].forEach((v,i)=>fabric.addColorStop(i/3,v))
      box(x-50,0,87,650,0,fabric)
    }
    for(let i=0;i<=32;i++) {
      const x=i*40, y=45+60*Math.abs(sin(i*PI/16))
      if(i<32) path(`M${x} ${y}L${x+40} ${45+60*Math.abs(sin((i+1)*PI/16))}`,null,4)
      oval(x,y+6,16,16,'#ffc85a32'); oval(x,y+6,6,7,'#fff2b0')
    }
  } else if(kind==='game') {
    box(0,0,1280,720,0,grad(0,560,'#311258','#9540cd','#3440c6'))
    for(let i=0;i<32;i++) {
      c.save(); c.translate(640,420); c.rotate(i*PI/16+t*.025)
      path('M0 0L-52 -850H52Z','#ffaaff16'); c.restore()
    }
    for(let x of [350,930]) {
      box(x-269,54,538,764,269,null,48,'#30184d')
      box(x-269,54,538,764,269,null,37,'#e23686')
      for(let i=-5;i<=25;i++) {
        const a=i*PI/20, u=x-269*cos(a), y=323-269*sin(a)
        oval(u,y,12,12,'#821968'); oval(u,y-2,10,10,(i+6+Math.floor(t*5))%4?'#fff6ae':'#ff9f45')
      }
    }
  } else {
    const sky = doc?['#469ca7','#ffebac','#ff9f69']:talk?['#131944','#614596','#ff857c']:['#1147ae','#4baee8','#cefcff']
    box(0,0,1280,720,0,grad(0,450,...sky))
    if(talk) for(let i=1;i<96;i++) oval(i*227%1280,i*i*7%272,1.5,1.5,'#ffffff9a')
    const sun = talk?1010:205
    for(let r of [110,76,54]) oval(sun,156,r,r,r===54?'#fff5c4':'#fff8dc1f')
    for(let i=0;i<12;i++) box((i*337+t*3)%1550-200,92+i*19,80+i*9,7,4,'#fffffe24')
    if(doc) {
      for(let [j,color] of ['#729c99','#38767b','#1d485b'].entries()) {
        let d='M0 650'
        for(let x=0;x<=1300;x+=25) {
          const y=270+j*94+50*sin(x*.012+j)+32*cos(x*.022)
          d+=`L${x} ${y}`
          if(j) path(`M${x-25} ${y+25}l25 -${55+j*30+22*sin(x)}L${x+24} ${y+25}Z`,color)
        }
        path(d+'V650Z',color)
      }
      for(let i=0;i<6;i++) {
        c.save(); c.translate(595+32*i+t*2%400,130+23*sin(i)); c.scale(1,cos(i+t*3))
        path('M-9 -5Q-4 -6 0 0Q4 -6 9 -5',null,2,'#233d53'); c.restore()
      }
    } else {
      for(let j=0;j<2;j++) for(let i=0;i<21;i++) {
        const x=i*66-30*j, y=210+j*116+(i*97+j*45)%164
        const wall=talk?['#453574','#232451'][j]:['#518ccc','#2557a1'][j]
        box(x+12,y-12,31,24,0,wall); box(x,y,62,540-y,0,wall)
        box(x,y,12,540-y,0,'#ffffff12')
        for(let k=0;k<24;k++) if((k*i+k+j)%5 && y+15+15*Math.floor(k/3)<519)
          box(x+17+k%3*14,y+13+15*Math.floor(k/3),8,5,0,talk?'#ffda8975':'#aeeaff70')
      }
      for(let x of [110,640,1170]) {
        box(x-12,0,24,538,0,'#151f4b'); box(x-12,0,4,538,0,'#89cdff')
      }
      path('M0 50Q640 151 1280 50V0H0Z','#141735')
      path('M0 55Q640 156 1280 55',null,7,talk?'#ffaf78':'#83f5ff')
      box(0,462,1280,138,0,'#172243'); box(0,470,1280,7,0,talk?'#ffaf78':'#83f5ff')
    }
  }
  for(let x of [250,1030]) {
    c.save(); c.translate(x,0); c.rotate(.15*sin(.5*t+x))
    path('M-55 -10H55L255 560H-255Z',grad(0,560,'#fff9e428','#ffffff00')); c.restore()
  }
  c.restore()
}

// Seat only mirrors the rig. Casting is stable across shows and shot order.
const complexions = [ ['#bd674c','#8f4239'], ['#ffbd91','#e88066'],
  ['#904839','#672e30'], ['#e39765','#b95e43'], ['#ffd1aa','#e89676'] ]
const wardrobe = ['#254d97','#f4515d','#139f9b','#734abc','#df7030','#137ea6','#b6336b','#54746a']
function costume(name, seat) {
  const key = name?.trim().normalize('NFC').toLowerCase()
  if (!key) return {style:seat, tone:seat, trim:gold, glasses:!seat}
  let n=2166136261
  for (const ch of key) n=Math.imul(n ^ ch.codePointAt(0),16777619)
  n=(n ^ n>>>16)>>>0
  const style=n%6
  return {style, tone:(n>>>5)%complexions.length, coat:wardrobe[(n>>>9)%wardrobe.length],
    trim:[gold,'#79ffed','#ff8899','#fff3cf'][(n>>>13)%4],
    glasses:style===0 || ((n>>>16)%4===0 && style!==1),
    width:.94+(n>>>19)%7*.02, mark:(n>>>23)%3}
}

// Targets in actor-local space. Positive X always points toward the other seat.
// Keep this renderer standalone for hosts that load it as a single module.
const directions = {
  present:   {gaze:0, tilt:-.08, brow:6, arm:-.67, wrist:.38, lean:6},
  point:     {gaze:10, tilt:.10, brow:-3, slant:-.22, arm:-.88, wrist:.14, lean:12, finger:1},
  wave:      {gaze:0, tilt:-.14, brow:7, arm:-1.19, wrist:-.22, smile:1, elbow:113},
  nod:       {gaze:8, tilt:.06, lids:.8, smile:.6, lean:7, arm:.56},
  skeptical: {gaze:10, tilt:-.17, slant:-.16, arch:12, lids:.58, frown:.84, lean:-11, arm:.55},
  surprised: {gaze:6, tilt:-.09, brow:12, lids:1.16, round:1, lean:-14, arm:-1.27, wrist:-.28, elbow:118},
  laugh:     {gaze:4, tilt:-.18, lids:0, smile:1, lean:-8, arm:-1.98, fist:1},
  think:     {gaze:-5, up:6, tilt:.16, arch:7, frown:.63, arm:-2.05, finger:1},
  concerned: {gaze:7, up:-3, tilt:.09, slant:.32, brow:4, frown:1, lean:9, arm:-1.91, fist:1},
  cheer:     {gaze:1, up:3, brow:10, tilt:-.11, smile:1, arm:-1.39, fist:1},
  deadpan:   {gaze:0, lids:.46, frown:.53, arm:.56}
}

function ease(x) {
  x = Math.min(1,Math.max(0,x))
  return x*x*(3-2*x)
}

function cue(acting, active, progress, t) {
  const id = active ? acting?.action : acting?.reaction
  const target = directions[id]
  if (!target) return {mix:0}
  const delay = active ? 0 : .14
  const enter = ease((progress-delay)/.21)
  const exit = ease((1-progress)/.19)
  const mix = enter*exit*(acting.intensity ?? 1)
  const pose = {...target, mix, dy:0, dx:0, rise:0, turn:0, wrist:target.wrist ?? 0}
  // Line position places the beat; seconds keep tremors and waves at human speed.
  switch(id) {
    case 'wave':
      pose.wrist += .46*sin(t*10)
      pose.arm += .12*sin(t*10+.7)
      break
    case 'nod': {
      const dip = (1-cos((progress-delay)*6*PI))/2
      pose.dy = 20*dip-6
      pose.turn = .09*dip
      pose.up = 4*dip
      break
    }
    case 'surprised': pose.rise = -12; pose.dy = -6; break
    case 'cheer': pose.rise = -12+9*sin(t*9); pose.arm += .16*sin(t*9-.4); break
    case 'laugh': pose.rise = 7*sin(t*15); pose.dy = 5*sin(t*15-.7); break
    case 'skeptical': pose.dx = 6*sin(t*6); break
    case 'point': pose.arm += .08*sin(t*6); break
    case 'deadpan': pose.still = true; break
  }
  return pose
}

export function drawPresenter(c,kind,item,line,progress,t,delta) {
  const {seat,actor,selected,active,moving}=item
  const acting=selected==='auto'?line.acting:{action:selected,reaction:selected}
  const pose=cue(acting,active,progress,t)
  const walking=selected==='walk'||(selected==='auto'&&moving)
  const stride=walking?sin((selected==='auto'?t+seat*.37:progress*line.duration)*2*PI):0
  performer(c,seat,active&&!line.silent,t,kind,actor.name,pose,{stride,delta})
}

function performer(c, seat, active, t, kind, name, pose, standing) {
  c.save()
  const {path,oval,box,grad} = paint(c)
  const look = costume(name, seat%2)
  const {style, trim, glasses} = look
  const guest = style===1 || style===2 || style===4
  const {mix} = pose
  const blend = (base, target=base) => base+(target-base)*mix
  const beat = t+seat*1.73, energy = (active?(kind==='comedy'?1.28:1):.28)*(pose.still?1-mix:1)
  const bounce = energy*(4*sin(beat*5)+3*sin(beat*8.6))
  if(standing){
    c.scale(.6,.6)
    c.translate(0,-505)
    for(const side of [-1,1]) {
      const foot=standing.delta?.[side<0?'left_ankle':'right_ankle']
      const x=side*(62+standing.stride*38)+(foot?.[0]??0)*.32
      const y=487-Math.max(0,standing.stride*side)*32+(foot?.[1]??0)*.32
      path(`M${side*62} 272L${x} ${y-38}`,null,89,ink)
      path(`M${side*62} 272L${x} ${y-38}`,null,77,side<0?'#313153':'#40406b')
      box(x-46,y-21,108,37,17,ink,5)
      box(x-43,y+6,102,8,4,cream)
    }
    c.translate(0,bounce-7*Math.abs(standing.stride))
  }else{
    c.translate(seat?860:420,295+bounce)
    c.scale(seat?-1:1,1)
  }
  const [skin,shade] = complexions[look.tone]
  const coat = look.coat || ({news:['#254d97','#f4515d'],talk:['#514498','#139f9b'],comedy:['#e85442','#f5aa29'],game:['#128ba9','#fa506e'],documentary:['#54746a','#cc6c39']})[kind]?.[seat] || '#245ca6'
  const hair = ['#22203c','#882342','#38213e','#535572','#342065','#8f4224'][style]
  if(!standing){
    box(-146,100,276,268,54,'#252343',6)
    box(-135,110,254,248,48,null,3,'#57527c')
  }
  if (mix) c.translate(blend(0,pose.lean)*.4,blend(0,pose.rise))
  path('M-150 300Q-146 147 -96 129L-44 108H42L98 129Q148 145 160 300Z',grad(130,174,coat,ink),6)
  path('M-53 123L8 263L68 123Z',guest?ink:cream,4)
  path('M-41 68H40V123Q0 165 -41 123Z',shade,5)
  if(style===3) {
    path('M-40 117L6 136L50 116L30 180L6 150L-21 180Z',cream,4)
    path('M6 143Q-42 105 -32 167L6 151Q50 180 44 121Z',trim,5)
    box(-3,134,18,21,5,coat,3)
    for(let y of [177,198]) oval(8,y,4,4,ink)
  } else if(style===5 || style===2) {
    path('M-49 114Q0 161 54 113L42 202L9 260L-36 176Z',ink,4)
    for(let y of [155,174,193]) box(-34,y,84,7,3,trim)
    path('M-43 111Q0 153 50 111',null,9,trim)
  } else if(!guest) {
    path('M-13 145L9 135L29 145L17 164L33 236L6 274L-17 231L1 164Z','#ff6154',4)
    path('M-42 104L9 136L-24 166L-58 120ZM40 105L9 136L40 164L57 120Z',cream,4)
  } else {
    box(-46,118,94,48,12,ink)
    path('M-37 148Q7 215 49 146',null,3,trim); oval(7,181,7,9,trim)
  }
  path('M-44 106L9 267L-87 168L-65 153L-88 140ZM48 108L9 267L91 165L73 153L90 137Z',coat,5)
  path('M-95 149Q-124 162 -129 225M99 149Q115 156 122 174',null,6,'#ffffff50')
  path('M-87 206L-43 201L-41 213L-85 218Z',coat,3)
  oval(-60,143,7,7,trim,3)
  if(standing){
    const [dx,dy]=standing.delta?.left_wrist??[0,0]
    const x=-146+standing.stride*22+dx*.28,y=292+dy*.28
    path(`M-100 171L${x} ${y}`,null,68,ink)
    path(`M-100 171L${x} ${y}`,null,57,coat)
    oval(x,y+20,30,34,skin,5)
  }

  // Head pivot and delayed secondary motion.
  c.save(); c.translate(energy*5*sin(beat*3),bounce*.55)
  if(standing?.delta)c.rotate(standing.delta.head_angle*PI/180)
  if (mix) {
    c.translate(blend(0,pose.lean)+mix*pose.dx, mix*pose.dy)
    c.rotate(blend(0,pose.tilt)+mix*pose.turn)
  }
  c.rotate((guest?-.034:.018)+energy*.058*sin(beat*3.9-.4))
  c.scale(look.width ?? 1,1)
  if(style===1) path('M-124 73C-103 39 -157 -90 -52 -124C95 -161 119 -50 112 23Q108 69 131 86Q94 121 7 108Q-90 125 -134 92Z',hair,6)
  if(style===2) {
    path('M-92 61Q-141 69 -137 17Q-174 -5 -145 -45Q-171 -90 -129 -105Q-125 -153 -74 -137Q-44 -174 -5 -149Q41 -174 60 -140Q109 -151 114 -111Q157 -97 135 -58Q162 -19 131 3Q143 50 87 56Z',hair,6)
    for(let [x,y] of [[-134,-60],[-112,-96],[-64,-122],[2,-131],[68,-115],[109,-79]])
      path(`M${x} ${y}q5 -17 25 -10`,null,7,'#694065')
  }
  if(style===4) {
    path('M-124 88L-110 -43Q-92 -142 15 -125Q121 -119 116 -21L124 80L72 98L-83 102Z',hair,6)
    path('M-110 75L-103 22L-97 78Z','#8763dd')
  }
  path('M-88 -26Q-90 -107 13 -104Q101 -107 99 -21L102 24Q97 96 27 107Q-61 112 -81 38Z',skin,6)
  path('M-83 -22Q-64 109 58 92Q-44 132 -81 38Z',shade)
  oval(-82,18,24,27,skin,5)
  path('M-94 15Q-91 3 -78 17L-85 27',null,4,shade)
  if(style===2) {
    path('M-93 -7Q-119 -49 -90 -85Q-48 -126 4 -109Q69 -125 100 -72Q117 -28 77 -58Q52 -43 35 -72Q0 -49 -19 -73Q-39 -46 -65 -61L-69 -4Z',hair,5)
    path('M-105 -54Q-55 -147 83 -96',null,10,trim)
    path('M-83 37L-68 61L-83 78L-99 61Z',trim,4); oval(-83,42,6,6,cream,3)
  } else if(style===3) {
    path('M-88 0Q-116 -90 -55 -106Q-32 -135 21 -114Q89 -129 105 -66L108 -14L93 -36L82 -80Q53 -93 37 -82L11 -68Q-23 -96 -49 -73L-68 6Z','#a5acc9',5)
    path('M-77 -60Q-38 -120 13 -98M30 -100Q65 -114 84 -93',null,7,'#edf1ff')
    path('M-76 13Q-49 37 -27 42Q-34 76 19 79Q69 81 69 46L100 26Q93 119 26 119Q-61 118 -76 13Z','#8186a6',5)
    path('M-32 79L-21 90M-13 90L-3 98M65 85L55 95',null,5,'#cdd4e6')
  } else if(style===4) {
    path('M-92 -5L-104 -41Q-89 -132 13 -120Q111 -117 108 -41L75 -62L58 -86L59 -62L-45 -57L-64 34L-79 2Z','#5636a2',5)
    path('M-79 -66Q-58 -104 -1 -109L-28 -70L-55 -68L-40 -88L-64 -68Z','#a581fa')
    path('M-84 -60L-56 -36M-82 -35L-58 -58',null,6,trim)
    oval(-85,38,10,10,trim,4); oval(66,35,3,3,ink)
  } else if(style===5) {
    path('M-87 -7Q-107 -47 -79 -87L-39 -72L-64 5Z',hair,5)
    path('M-84 -42L-63 -57M-79 -25L-67 -33',null,5,trim)
    path('M-78 -73L-103 -123L-66 -112L-73 -146L-24 -121Q31 -150 97 -126L71 -111L124 -96Q109 -55 30 -59Z','#ffad32',6)
    path('M-34 -96L-49 -119L1 -99L-4 -113L76 -85Z','#fff5ab')
    oval(-87,39,7,7,trim,3)
    path('M3 87L30 88L18 103Z',hair,3)
  } else if(style===1) {
    path('M-86 1C-114 -31 -117 -103 -47 -122C32 -148 97 -111 106 -54Q58 -53 40 -88Q29 -48 -61 -37L-69 7Z','#c83744',5)
    path('M-96 -39Q-85 -121 12 -115Q-59 -100 -96 -39M-53 -56Q1 -76 16 -103Q14 -70 -53 -56','#ff7350')
    oval(-88+sin(beat*5)*2,53,12,20,null,9); oval(-88+sin(beat*5)*2,53,12,20,null,5,trim)
  } else {
    path('M-89 -7Q-119 -62 -89 -90L-109 -85Q-100 -121 -51 -116C-14 -156 47 -110 93 -146L87 -124Q137 -128 110 -80C88 -45 6 -56 -45 -72Q-62 -58 -64 10L-76 12Z',hair,6)
    path('M-81 -89Q-52 -122 15 -115T87 -123Q61 -92 -4 -100Q-58 -110 -81 -89M-91 -67Q-87 -78 -70 -80L-85 -35Z','#48446b')
    path('M-34 -87Q47 -70 83 -93',null,4,'#57527e')
  }
  const blink = Math.min(1,Math.abs((beat+1.29)%3.67-1.83)*11)*blend(1,pose.lids)
  const gaze = blend((active && kind==='news'?1:8)+2*sin(beat*2),pose.gaze)
  const up = blend(0,pose.up)
  for(let x of [-23,61]) {
    const side=x<0?-1:1
    oval(x+side*8,30,17,8,'#df444451')
    if(style===1 || look.mark===1) for(let i=0;i<3;i++) oval(x+side*(9*i+1),27+4*(i%2),2,2,'#773439a6')
    if(blink<.12) {
      path(`M${x-19} 1q18 -16 38 0`,null,6)
    } else {
      c.save(); c.translate(x,-3); c.scale(1,blink)
      oval(0,0,21,24,cream,4)
      oval(gaze,-up,10,15,ink); oval(gaze-3,-7-up,3.5,4,'white')
      c.restore()
      if(guest) path(`M${x-side*20} -4q${side*12} ${-38*blink} ${side*46} ${-14*blink}`,null,5)
    }
    if(glasses && style===0) oval(x,0,35,33,'#ffffff0f',6)
    else if(glasses) box(x-35,-30,70,60,16,'#ffffff10',6)
    const brow = blend(0,pose.brow)+side*blend(0,pose.arch)
    c.save(); c.translate(x,-41-energy*(4+5*sin(beat*6+side))-brow); c.scale(side,1)
    c.rotate(blend(0,pose.slant))
    path('M-19 0Q1 -15 22 0Q1 -6 -17 7Z',hair,3); c.restore()
  }
  if(glasses) path('M-83 -6L-58 -4M12 0Q19 -6 26 0',null,6)
  if(look.mark===2) oval(-31,43,3,3,ink)
  path('M19 4L31 21Q30 26 17 26',shade,3)
  const smile = blend(0,pose.smile), frown = blend(0,pose.frown), round = blend(0,pose.round)
  const voice = active?Math.max(0,.45+.38*sin(beat*18)+.25*sin(beat*29)):0
  c.save(); c.translate(19,48+4*frown); c.scale(1-.24*voice+.21*smile-.3*frown,1)
  if(round>.2) {
    oval(0,6,9+6*round,4+11*round+5*voice,'#4d1732',4)
    oval(0,9+6*round+4*voice,8,3,'#ff6975')
  } else if(frown>.3) {
    const depth = 15-33*frown
    path(`M-26 0Q0 ${depth} 26 0Q0 ${depth+34*voice} -26 0Z`,'#4d1732',5)
  } else if(voice>.08 || smile>.28) {
    c.scale(1,Math.max(.42+voice,smile*(1+.13*sin(beat*15))))
    path('M-31 -5Q-4 2 32 -6Q22 27 0 26Q-22 26 -31 -5Z','#4d1732',4)
    path('M-25 -2Q0 3 26 -3L21 5Q0 10 -20 5Z',cream)
    path('M-14 19Q1 8 15 18Q2 30 -14 19','#ff6975')
  } else path(`M-28 -3Q0 ${15-33*frown} 29 -6`,null,5)
  c.restore(); c.restore()

  // Pull the elbows inward as both hands enter the two-shot.
  c.save(); c.translate(blend(116,pose.elbow ?? 91),blend(228,pose.arm>0?230:196))
  if(standing?.delta){
    const [x,y]=standing.delta.right_wrist
    c.rotate(Math.atan2(y*.4,110+x*.25))
  }
  const lift = active?.55+.45*sin(beat*3.7):0
  c.rotate(blend(.45-lift*1.36,pose.arm))
  path('M-25 -18Q-35 25 5 33L65 18L62 -26L1 -23',coat,5)
  box(50,-26,19,47,4,cream,4)
  if (mix) {
    c.translate(68,0); c.rotate(mix*pose.wrist); c.translate(-68,0)
  }
  const finger = blend(0,pose.finger), curl = finger+blend(0,pose.fist)
  const tip = 137-22*curl+31*finger, palm = 139-28*curl
  path(`M68 -15Q79 -19 83 ${-39+12*curl}Q92 ${-53+14*curl} 98 ${-40+10*curl}L96 -23L${tip-11} -33Q${tip+4} -36 ${tip} ${-24+7*finger}L${palm-2} ${-24+12*finger}Q${palm+10} -10 ${palm} -4Q${palm+3} 5 ${palm-16} 12Q99 26 68 13Z`,skin,5)
  path(`M${palm-2} ${-24+12*finger}l-16 5M${palm} -4l-15 5M96 -23Q106 -19 105 -10`,null,3,shade)
  c.restore(); c.restore()
}

export function drawCast(c, kind, speaker, t, cast, line, progress=.5, drawSeat) {
  c.save()
  const {path,oval,box,grad} = paint(c)
  for(let seat=0; seat<2; seat++) {
    if(drawSeat?.(seat)) continue;
    const active = speaker===seat
    performer(c,seat,active,t,kind,cast?.[seat],cue(line?.acting,active,progress,t))
  }
  const wood = ['documentary','talk','comedy'].includes(kind)
  path('M0 527H1280V720H0Z',grad(527,193,wood?'#bc6247':'#4459a2',ink),6)
  box(0,583,1280,137,0,ink); box(0,588,1280,8,0,wood?gold:'#5be9ff')
  for(let x of [248,1032]) {
    c.save(); c.translate(x,551); c.scale(x<640?1:-1,1)
    oval(0,1,79,10,'#130f354d')
    if(kind==='game') {
      oval(0,-16,47,28,'#ff344e',5); oval(-12,-31,16,5,'#ffad97')
      box(-58,-9,116,16,6,gold,5)
    } else {
      oval(-38,-34,19,17,null,15); oval(-38,-34,19,17,null,8,cream)
      box(-33,-66,66,67,12,cream,5); box(13,-61,12,57,6,'#d7dae9')
      oval(0,-62,32,7,'#653638',4)
      c.translate(76,0)
      oval(0,0,38,7,ink); box(-6,-65,12,63,4,'#9da9d0',4)
      c.translate(0,-72); c.rotate(.34)
      path('M-30 -3V10C-30 48 30 48 30 10V-3',null,7)
      box(-22,-50,44,78,22,grad(-50,78,'#dcecff','#586285'),5)
      for(let i=0;i<5;i++) box(-15,-36+9*i,30,5,2,ink)
      oval(0,15,4,4,'#ff5856')
    }
    c.restore()
  }
  c.restore()
}
