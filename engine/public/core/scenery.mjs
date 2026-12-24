// Lantern Bay. Coordinates stay in stage space; the caller owns the camera.
import {drawVectorArt, DEFAULT_VECTOR_ART} from '../../lib/vector-art.mjs'
import {resolveSetId} from '../../lib/sets.mjs'
import {createPropArt} from '../../lib/conv-art.mjs'
import {artKindFromText, isGenericHeroArt} from '../../lib/hero-props.mjs'
import {drawBackground, drawParallax, drawProp as drawAssetRizzProp} from './assetrizz-renderer.mjs'
import {getAssetImage} from './assetrizz-images.mjs'
import {planParallaxComposition} from '../../lib/assetrizz/parallax.mjs'
const {sin, cos, PI} = Math
const ink='#243147', cream='#fff3cc', gold='#ffbe55', red='#e85243', sea='#17646b', shade='#25194044'
// Procedural fallback set for a garage / workshop: concrete floor, pegboard of
// tools and a roll-up garage door, distinct from the apartment living room.
function garage(b){
  const {rect,path,grad}=b
  rect(0,0,1280,520,grad(0,510,'#8d939c','#c9c3b4'))
  rect(0,520,1280,200,'#6f7278')
  for(let x=0;x<1280;x+=160) rect(x,520,4,200,'#5b5e64')
  rect(700,90,470,430,'#b9bec6',6,ink)
  for(let y=110;y<520;y+=40) rect(700,y,470,6,'#8b9099')
  rect(690,80,490,16,'#555a62',4,ink)
  rect(80,110,480,300,'#a9784f',6,ink)
  for(let i=0;i<6;i++){ const x=120+i*75; rect(x,150,8,120,'#3b3f46',3); rect(x-10,150,28,14,'#d9a441',3,ink) }
  rect(110,320,420,18,'#7a5234',3,ink)
  rect(120,338,400,120,'#8a5f3c',4,ink)
}

const sets={street,restaurant,studio,cafe,park,apartment,kitchen,banquet,classroom,library,
  'dining-room':diningRoom,railway,'mining-town':miningTown,archive,'town-hall':townHall,spacecraft,orbit,'detective-office':detectiveOffice,submarine,garage}
const objects={cup,table,chair,sign,mic,plant,counter,box,bench,lamp,
  cake,dishwasher,fridge,carton,tray,bouquet,balloons,podium,clipboard,pot,ladle,bowl,phone,
  clock,map,notebook,plate,book,console:spacecraftConsole,viewport,planet,espresso,pothole,vector:null}
export const locations=Object.freeze(Object.keys(sets))
export const propKinds=Object.freeze(Object.keys(objects))

// Each location is a static leading vector scene followed by time-dependent
// drawing. The static prefix is cached per location, lighting, and device size
// as an opaque layer; frames blit that layer 1:1 and execute only the remainder
// live. Clipping or alpha-compositing partial layers was measured to shift
// antialiased pixels by 1-30 levels, so no partial-layer compositing is used.
// Budget holds all ten 720p location layers (36.9 MB) or four 1080p layers.
const LAYER_BUDGET_BYTES=40*1024*1024
const PATH_LIMIT=512, GRADIENT_LIMIT=256
const layers=new Map(), paths=new Map()
let gradientCaches=new WeakMap()
const stats={hits:0,misses:0,evictions:0,bypass:0}
let cacheEnabled=true
const STOP=Symbol('scenery-prefix-end')

function cachedPath(d){
  let p=paths.get(d)
  if(p)return p
  p=new Path2D(d)
  if(paths.size>=PATH_LIMIT)paths.delete(paths.keys().next().value)
  paths.set(d,p)
  return p
}
function cachedGradient(c,key,make){
  let map=gradientCaches.get(c)
  if(!map)gradientCaches.set(c,map=new Map())
  let g=map.get(key)
  if(g)return g
  g=make()
  if(map.size>=GRADIENT_LIMIT)map.delete(map.keys().next().value)
  map.set(key,g)
  return g
}
function offscreen(ctx,w,h){
  try {
    if(typeof OffscreenCanvas==='function')return new OffscreenCanvas(w,h)
    const Canvas=ctx.canvas?.constructor
    if(typeof Canvas==='function')return new Canvas(w,h)
  } catch {}
  if(typeof document!=='undefined'){ const c=document.createElement('canvas'); c.width=w; c.height=h; return c }
  return null
}
// The cache is only valid when the current transform maps the 1280x720 stage
// one-to-one onto the whole backing store. Camera zooms fall back to live vectors.
function cacheTransform(ctx){
  const canvas=ctx.canvas
  if(!canvas?.width||!canvas?.height||typeof ctx.getTransform!=='function')return null
  const m=ctx.getTransform(), sx=canvas.width/1280, sy=canvas.height/720
  const tol=1e-9*Math.max(1,sx,sy)
  // Skia-backed canvases keep matrices as float32, so accept the float32
  // rounding of the canonical scale as well as the exact double value.
  const same=(got,want)=>Math.abs(got-want)<=tol||got===Math.fround(want)
  if(!same(m.a,sx)||!same(m.d,sy)||Math.abs(m.b)>tol||Math.abs(m.c)>tol||
    Math.abs(m.e)>tol||Math.abs(m.f)>tol)return null
  return {W:canvas.width,H:canvas.height,sx,sy}
}
function runLocation(ctx,b,set){
  b.at(0,0,()=>{
    ctx.lineJoin=ctx.lineCap='round'
    b.clip('M0 0H1280V720H0Z',()=>{
      set(b)
      if(b.phase) b.rect(0,0,1280,720,b.phase===1?'#ec55251a':set===street||set===park?'#17155659':'#24155d30')
    })
  })
}
function acquireLayer(ctx,set,lighting,phase,W,H,sx,sy){
  const key=`${set.name}|${phase}|${W}x${H}`
  const hit=layers.get(key)
  if(hit){ layers.delete(key); layers.set(key,hit); stats.hits++; return hit }
  stats.misses++
  const bytes=W*H*4
  if(bytes>LAYER_BUDGET_BYTES)return null
  const canvas=offscreen(ctx,W,H)
  const lctx=canvas?.getContext('2d')
  if(!lctx)return null
  lctx.setTransform(sx,0,0,sy,0,0)
  try {
    runLocation(lctx,brushes(lctx,0,lighting,'prefix'),set)
  } catch (error) {
    if(error!==STOP)throw error
  }
  const layer={canvas,bytes}
  layers.set(key,layer)
  let total=0
  for(const value of layers.values())total+=value.bytes
  while(total>LAYER_BUDGET_BYTES&&layers.size>1){
    const oldest=layers.keys().next().value
    total-=layers.get(oldest).bytes
    layers.delete(oldest); stats.evictions++
  }
  return layer
}

const DOMAIN_SETS=new Set(['railway','mining-town','town-hall','spacecraft','submarine','archive','orbit','detective-office'])
function resolveLocationName(location){
  const resolved=resolveSetId(location)
  if(Object.hasOwn(sets,resolved))return resolved
  if(Object.hasOwn(sets,location))return location
  return DOMAIN_SETS.has(String(location||''))?'town-hall':'street'
}

export function drawAssetRizzSceneBackground(ctx, scene, episode, lighting='day', camera=null) {
  const binding = episode?.studio?.assetrizz?.scenes?.[scene?.id];
  if (!binding) return false;
  if (binding.parallax?.layers?.length) {
    const images = {};
    for (const layer of binding.parallax.layers) {
      const image = getAssetImage(layer.path);
      if (image) images[layer.layer || layer.slug || layer.path] = image;
    }
    if (Object.keys(images).length) {
      const group = binding.parallax.plan?.group || binding.parallax.group || null;
      const live = group
        ? planParallaxComposition({ group, camera: camera || binding.parallax.plan?.camera || { x: 640, y: 360, zoom: 1 } })
        : (binding.parallax.plan || binding.parallax);
      drawParallax(ctx, images, live, { lighting, camera });
      return true;
    }
  }
  const path = binding.background?.path;
  const image = path ? getAssetImage(path) : null;
  if (image && (binding.background.source === 'assetrizz' || binding.background.source === 'human_pinned' || binding.background.path)) {
    drawBackground(ctx, image, binding.background.entry || binding.background, { lighting });
    return true;
  }
  return false;
}

export function drawAssetRizzBoundProp(ctx, prop, episode, scene, t=0) {
  const bound = episode?.studio?.assetrizz?.scenes?.[scene?.id]?.props?.[prop?.id];
  const image = bound?.path ? getAssetImage(bound.path) : null;
  if (!image) return false;
  drawAssetRizzProp(ctx, image, bound.entry || bound, { ...prop, x: 0, y: 0 }, t);
  return true;
}

export function drawLocation(ctx,location,lighting='day',t=0) {
  const name=resolveLocationName(location), set=sets[name]
  const phase=lighting==='night'?2:lighting==='dusk'?1:0
  const fit=cacheEnabled?cacheTransform(ctx):null
  const layer=fit&&acquireLayer(ctx,set,lighting,phase,fit.W,fit.H,fit.sx,fit.sy)
  if(!layer){
    runLocation(ctx,brushes(ctx,t,lighting),set)
    if(cacheEnabled)stats.bypass++
    return
  }
  ctx.save()
  ctx.setTransform(1,0,0,1,0,0)
  ctx.drawImage(layer.canvas,0,0)
  ctx.restore()
  runLocation(ctx,brushes(ctx,t,lighting,'rest'),set)
}

export function drawLocationReference(ctx,location,lighting='day',t=0) {
  const set=sets[resolveLocationName(location)]||street
  runLocation(ctx,brushes(ctx,t,lighting),set)
}

export function sceneryCacheStats(){
  let bytes=0
  for(const layer of layers.values())bytes+=layer.bytes
  return {enabled:cacheEnabled,entries:layers.size,bytes,maxBytes:LAYER_BUDGET_BYTES,
    hits:stats.hits,misses:stats.misses,evictions:stats.evictions,bypass:stats.bypass,
    paths:paths.size,pathLimit:PATH_LIMIT}
}
export function clearSceneryCache(){
  layers.clear(); paths.clear(); gradientCaches=new WeakMap()
  stats.hits=stats.misses=stats.evictions=stats.bypass=0
}
export function setSceneryCacheEnabled(enabled){
  cacheEnabled=!!enabled
}

function proceduralArtFor(prop){
  const label=[prop.artKind,prop.label,prop.name,prop.kind].filter(Boolean).join(' ')
  const kind=artKindFromText(label)
  try { return createPropArt(kind==='generic-hero'?(prop.label||prop.artKind||'prop'):kind,{label:prop.label||prop.name||''}) }
  catch { return DEFAULT_VECTOR_ART }
}

export function drawProp(ctx,prop,t=0) {
  const x=prop.x??0, y=prop.y??0
  if(prop.kind==='vector'){
    // Original vector artwork (lib/vector-art.mjs): bottom-center anchored,
    // with optional ground shadow. Generic cream cards are replaced with
    // procedural silhouettes derived from the prop label.
    const art=(!prop.art||isGenericHeroArt(prop.art))?proceduralArtFor(prop):(prop.art??DEFAULT_VECTOR_ART)
    ctx.save()
    try {
      ctx.translate(x,y)
      if(prop.rotation)ctx.rotate(prop.rotation*PI/180)
      const scale=prop.scale??1
      ctx.scale(prop.flip?-scale:scale,scale)
      drawVectorArt(ctx,art,t,{anchor:'bottom',shadow:prop.shadow!==false})
    } finally { ctx.restore() }
    return
  }
  if(!Object.hasOwn(objects,prop.kind)) return
  const b=brushes(ctx,t)
  b.at(x,y,()=>{
    ctx.lineJoin=ctx.lineCap='round'
    objects[prop.kind](b,prop.color||undefined,prop.label)
  },prop.scale??1)
}

// Modes: 'live' draws the whole scene, 'prefix' draws only the static prefix and
// aborts at the first dyn(), 'rest' replays transforms/clips and draws from the
// first dyn() onward so the cached prefix plus the rest equals the live frame.
function brushes(c,t,lighting,mode='live') {
  const phase=lighting==='night'?2:lighting==='dusk'?1:0
  let on=mode!=='rest'
  let dynamic=0
  function paint(p,f,s,w=4) {
    if(f){ c.fillStyle=f; c.fill(p) }
    if(s){ c.strokeStyle=s; c.lineWidth=w; c.stroke(p) }
  }
  function path(d,...args){ if(!on)return; paint(dynamic?new Path2D(d):cachedPath(d),...args) }
  function rect(x,y,w,h,f,r=0,s,l) {
    if(!on)return
    if(!r&&!s){ c.fillStyle=f; c.fillRect(x,y,w,h); return }
    const p=new Path2D(); p.roundRect(x,y,w,h,r); paint(p,f,s,l)
  }
  function oval(x,y,w,h,...args){ if(!on)return; const p=new Path2D(); p.ellipse(x,y,w,h,0,0,2*PI); paint(p,...args) }
  function linear(y,h,colors){
    const g=c.createLinearGradient(0,y,0,y+h)
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v)); return g
  }
  function radial(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,color); g.addColorStop(1,color.slice(0,7)+'00'); return g
  }
  function grad(y,h,...colors){
    if(!on)return ''
    return dynamic?linear(y,h,colors):cachedGradient(c,`L|${y}|${h}|${colors.join(',')}`,()=>linear(y,h,colors))
  }
  function glow(x,y,r,color){
    if(!on)return
    const g=dynamic?radial(x,y,r,color):cachedGradient(c,`R|${x}|${y}|${r}|${color}`,()=>radial(x,y,r,color))
    rect(x-r,y-r,r*2,r*2,g)
  }
  function text(str,x,y,size,color,width,font='sans-serif'){
    if(!on)return
    c.font=`bold ${size}px ${font}`; c.textAlign='center'; c.textBaseline='middle'; c.fillStyle=color
    c.fillText(str,x,y,width)
  }
  function at(x,y,fn,scale=1,angle=0){
    c.save()
    try { c.translate(x,y); c.rotate(angle); c.scale(scale,scale); fn() } finally { c.restore() }
  }
  // Clips stay live in every mode: a clip opened before the first dyn() still
  // bounds the drawing that follows it.
  function clip(d,fn){ at(0,0,()=>{ c.clip(cachedPath(d)); fn() }) }
  function dyn(fn){
    if(mode==='prefix')throw STOP
    if(!on)on=true
    dynamic++
    try { fn() } finally { dynamic-- }
  }
  return {t,phase,rect,path,oval,grad,glow,text,at,clip,dyn}
}

// The same headland, beacon and skiff can be seen from either side of the pier.
function harbor({rect,grad,path,oval,at,phase,t,glow,dyn},beacon=1100) {
  const skies=[['#50bcdb','#fffbcd'],['#79579e','#fd987a','#ffe38d'],['#10234d','#446898']]
  rect(0,0,1280,720,grad(0,355,...skies[phase]))
  if(phase===2) for(let i=1;i<73;i++){
    const x=i*331%1280, y=i*i*37%308
    dyn(()=>oval(x,y,1.7+sin(i+t),2,cream))
  }
  const y=[98,260,120][phase]
  glow(984,y,145,'#fffaaa96'); oval(984,y,42,42,cream)
  for(let i=0;i<6;i++) at((i*967+t*5)%1680-200,61+i*39,()=>{
    dyn(()=>path('M-134 0Q-120 -18 -64 -13Q-58 -48 -17 -36C2 -100 73 -62 72 -25Q115 -29 134 0Z',phase===2?'#7195cb36':'#fff9ed9a'))
  },.65+i%3*.25)
  path('M0 296Q181 197 322 303Q617 219 787 328Q949 278 1045 311L1280 243V388H0Z',phase?'#575989':'#79b7ba')
  rect(0,338,1280,382,grad(338,265,...[['#57cacc','#197586'],['#d98788','#4e5690'],['#285182','#0c2748']][phase]))
  for(let i=1;i<84;i++){
    const x=i*149%1280+sin(t+i)*9, w=10+i%5*15
    dyn(()=>rect(x,340+i*i*7%227,w,3,'#fffdde77',2))
  }
  at(beacon,336,()=>{
    path('M-116 8L-58 -13L-18 -8L4 -25L52 -20L128 8Z','#34556a')
    path('M-25 -12L-14 -124H14L25 -12Z',cream,ink,3)
    path('M-20 -66L17 -95L20 -66L-23 -36Z',red)
    rect(-16,-152,32,31,gold,3,ink); rect(-24,-128,48,9,ink,3)
    path('M-24 -153L0 -174L24 -153Z',red,ink)
    if(phase){
      const dx=sin(t)*366
      dyn(()=>{ path(`M0 -140l${dx} -45v70Z`,'#fffab945'); glow(0,-140,60,'#ffe38a') })
    }
  })
  at(176+sin(.1*t)*46,355+sin(t*2)*3,()=>{
    dyn(()=>{
      path('M-56 0H58L34 20H-30Z',red,ink,3); path('M0 -100V-6H-47ZM8 -71L48 -6H8Z',cream)
    })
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
  const {rect,path,oval,at,text,grad,clip,t,dyn}=b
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
    for(const x of [-26,12,32]) dyn(()=>path(`M${x} -92q${22*sin(x+t*2)} -20 0 -38t0 -36`,null,'#fff9e998',8))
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

function studio({rect,path,oval,grad,at,text,glow,t,phase,dyn}){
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
      dyn(()=>{ glow(x,y,48,cyan); oval(x,y,7,7,cream) })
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
    b.dyn(()=>path(`M-26 ${y}Q-6 -16 0 0Q8 -17 26 ${y}`,null,ink,4))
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
      b.dyn(()=>path(`M0 -129Q${x} ${y-48} ${x} -130`,null,'#eaffffbb',7))
      b.dyn(()=>oval(x,y,4,5,'white'))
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

// Working commercial kitchen: tiled wall, pass window, range, hood and steel counters.
function kitchen(b){
  const {rect,path,oval,at,grad,t,glow,text,phase}=b
  rect(0,0,1280,720,grad(0,470,phase===2?'#494354':'#f3c58d',phase===2?'#242a45':'#fff2d1'))
  for(let row=0;row<7;row++)for(let col=-1;col<15;col++){
    const x=col*94+(row%2?47:0), y=82+row*54
    rect(x,y,90,50,phase===2?'#ffffff0b':'#ffffff42',5,'#8c5f4a33',2)
  }
  // Pass-through window with plates and a warm lamp.
  rect(430,96,420,264,'#17394a',14,ink,9); rect(445,111,390,234,grad(111,234,phase===2?'#1f2b57':'#ffd994',phase===2?'#181c3c':'#fff7d8'),8)
  rect(422,340,436,26,'#b96a46',8,ink,7); rect(440,359,400,11,'#ffdf9c',4)
  glow(640,158,150,'#fff0a455')
  for(const [x,y,color] of [[508,315,cream],[558,315,'#ffd27a'],[806,315,cream],[772,315,'#ffb16e']]) oval(x,y,38,12,color,ink,3)
  oval(640,148,60,60,'#fff2a8',ink,5); rect(636,96,8,30,'#7e4b3c',4)
  // Hanging steel rack and utensils.
  rect(54,82,330,14,'#7d8792',5,ink,5)
  // Range with stockpot, steel prep counters and tiled floor.
  rect(0,458,1280,262,grad(458,262,phase===2?'#3a3c52':'#b95349',phase===2?'#171b31':'#7d3337'))
  for(let x=-80;x<1280;x+=116)for(const y of [494,570,646]) rect(x+(y===570?58:0),y,108,68,phase===2?'#ffffff0b':'#ffffff19',5)
  rect(44,400,360,217,'#8c9aa3',8,ink,8); rect(58,414,332,78,'#c9d3d8',8,ink,5)
  for(let i=0;i<5;i++) rect(80+i*62,428,42,50,'#394955',5,ink,4)
  for(const x of [154,294]){ oval(x,470,48,48,'#2d363d',ink,5); oval(x,470,30,30,'#4d5a63') }
  rect(56,500,336,104,'#6c7d87',5,ink,5); rect(74,514,300,32,'#8fa2ac',5,ink,3); rect(74,558,300,32,'#8fa2ac',5,ink,3)
  for(const y of [530,574]) rect(318,y-7,20,14,ink,4) 
  at(215,397,()=>pot(b,'#e35643'),1)
  // Back counter with fridge and knife block.
  rect(1026,284,160,334,'#b8c7cf',12,ink,8); rect(1042,304,58,304,'#d7e2e7',8,ink,5); rect(1112,304,58,304,'#c6d4db',8,ink,5)
  rect(1104,410,8,88,'#53616b',4); rect(1082,410,8,88,'#53616b',4); oval(1108,294,10,10,red,ink,3)
  rect(876,398,250,16,'#92a0aa',5,ink,5)
  for(let i=0;i<4;i++){ rect(900+i*28,328,22,70,'#dee7eb',5,ink,4); rect(902+i*28,324,18,18,'#42515b',4,ink,3) }
  rect(0,414,1280,40,grad(414,40,'#1a1f3b55','#1a1f3b00'))
  text('KITCHEN',640,58,22,cream,190)
  // Time-dependent kitchen details do not intersect the scene drawn above, so
  // they are deferred to the end and the whole static scene can be cached.
  // The two steam clouds stay at the origin, matching the historical artwork.
  b.dyn(()=>{ for(const x of [-12,24]) path(`M${x} 0q${10*sin(t*2+x)} -14 0 -28t0 -24`,null,'#ffffff9c',5) })
  b.dyn(()=>{ for(const [x,tool] of [[90,'ladle'],[158,'whisk'],[228,'spatula'],[302,'pan']]) at(x,96,()=>{
    rect(-4,0,8,58,'#b8c2c9',3,ink,3)
    if(tool==='pan'){ oval(0,90,48,40,'#394955',ink,6); oval(0,88,30,24,'#556773') }
    if(tool==='ladle'){ path('M-17 76A18 18 0 1 0 17 76Z','#c9d3d8',ink,4) }
    if(tool==='whisk'){ for(const u of [-11,0,11]) path(`M${u} 58Q${u*1.7} 88 0 96Q${-u*0.7} 78 ${u} 58`,null,ink,3) }
    if(tool==='spatula') rect(-15,56,30,36,'#cfd8dd',5,ink,4)
  },1,.03*sin(t+x)) })
  b.dyn(()=>{ for(const x of [-36,30]) path(`M${x} 0C${x-24} -36 ${x+28} -56 ${x} -95`,null,'#ffffff9a',8) })
}

// Wedding banquet hall: dusk windows, drapery, chandeliers and a checkered dance floor.
function banquet(b){
  const {rect,path,oval,at,grad,t,glow,text,phase}=b
  rect(0,0,1280,720,grad(0,500,phase===2?'#1f2448':'#57304a',phase===2?'#14182f':'#2b1e38'))
  for(const x of [104,1004]){ // tall arched windows
    rect(x,74,172,330,grad(74,330,phase===2?'#0d1e46':'#ef8d7d',phase===2?'#294c83':'#ffdca3'),86,ink,8)
    for(const y of [180,286]) rect(x+6,y,160,10,cream,3,ink,4); rect(x+80,80,9,320,cream,3,ink,4)
    if(phase===2) for(let i=0;i<5;i++) oval(x+28+i*30,120+i*17,2,2,cream)
    rect(x-24,60,30,356,'#b24b61',12,ink,6); rect(x+166,60,30,356,'#b24b61',12,ink,6)
    rect(x-30,60,222,24,'#f0bc68',8,ink,5)
  }
  // String lights and two chandeliers.
  path('M-20 120Q320 210 640 122T1300 120',null,'#3a253a',5)
  for(let i=0;i<19;i++){ const x=18+i*69, y=139+56*Math.abs(Math.sin(i*1.05)); glow(x,y,42,'#ffe08c50'); b.dyn(()=>oval(x,y,10+2*Math.sin(t*2+i),13,gold,ink,3)) }
  for(const x of [380,860]) b.dyn(()=>at(x,210+3*Math.sin(t*1.4+x),()=>{
    path('M0 -112V0',null,gold,5); glow(0,36,138,'#ffe28a55')
    for(let i=0;i<5;i++){ const u=(i-2)*38; oval(u,16+Math.abs(i-2)*10,19,25,cream,ink,3); path(`M${u} 2Q${u*1.4} 44 ${u} 54`,null,gold,3) }
    oval(0,80,17,26,gold,ink,4)
  }))
  // Wainscot and parquet dance floor.
  rect(0,382,1280,78,'#7e3b52',5,ink,5); rect(0,376,1280,17,gold,5,ink,4)
  rect(0,460,1280,260,'#4e2e44'); 
  at(640,610,()=>{
    for(let row=-2;row<=2;row++)for(let col=-4;col<=4;col++) rect(col*104-52,row*52-26,102,50,(row+col)%2?'#f2dfb8':'#9a5468',5,ink,3)
  },1,0)
  rect(0,460,1280,260,grad(460,260,'#16132d66','#16132d00'))
  text('THE GILDED SPOON',640,54,28,gold,470,'serif')
}

// Classroom with chalkboard, clock and rows of desks.
function classroom(b){
  const {rect,path,oval,at,grad,t,glow,text,phase}=b
  rect(0,0,1280,720,grad(0,480,phase===2?'#3c4462':'#ffd49a',phase===2?'#1c2038':'#e79e63'))
  rect(196,72,888,320,'#805042',13,'#57332d',12); rect(216,92,848,278,grad(92,278,'#174a4b','#2a6b60'),7,'#ffcf8c',6)
  text('x = 12',650,178,48,'#fff4d2',260,'serif'); text('a² + b² = c²',650,255,36,'#fff4d2',300,'serif')
  path('M310 300L430 300L370 196Z',null,'#fff4d2',5); path('M310 300L430 300',null,'#ffd166',5)
  text('12',368,326,25,'#ffd166',80); text('?',452,242,28,'#ffd166',40)
  rect(1104,64,74,74,cream,37,ink,7); for(let i=0;i<12;i++) at(1141,101,()=>rect(-2,-30,4,8,ink),1,i*PI/6)
  // Windows with daylight.
  for(const x of [36,1152]){ rect(x,136,92,212,grad(136,212,phase===2?'#162957':'#8ed8f0','#fff3c4'),10,ink,6); rect(x+43,140,6,204,cream,2,ink,3); rect(x+4,238,84,6,cream,2,ink,3) }
  rect(0,416,1280,304,grad(416,304,'#9c5a46','#6c3b37'))
  for(let i=0;i<3;i++){ // perspective rows of desks
    const y=474+i*62, scale=1+i*.14
    for(let x=190;x<1100;x+=305){
      at(x,y,()=>{
        rect(-100,0,200,18,'#e1a35f',7,ink,6); rect(-86,18,16,86,'#3e5066',5,ink,4); rect(70,18,16,86,'#3e5066',5,ink,4)
        rect(-72,-42,78,42,'#fff3d0',8,ink,4); path('M-62 -32H-6M-62 -19H-14',null,'#8c6d8b',3)
      },scale)
    }
  }
  // The second hand and hub stay inside the clock face, clear of the windows
  // and desks drawn above, so they can be deferred and the rest cached.
  b.dyn(()=>{
    path(`M1141 101L${1141+17*Math.sin(t*.6)} ${101-17*Math.cos(t*.6)}`,null,red,4)
    oval(1141,101,9,9,ink)
  })
}

// Reading room: arched sunset window, bookcases, gallery rail and brass lamps.
function library(b){
  const {rect,path,oval,at,grad,t,glow,text,phase}=b
  rect(0,0,1280,720,grad(0,470,phase===2?'#221d3c':'#5c3144',phase===2?'#11132b':'#2e2038'))
  rect(432,52,416,350,26,'#2a1d33',26,ink,10)
  path('M452 376V212A188 188 0 0 1 828 212V376Z',grad(70,320,...(phase===2?['#142451','#4d4d82']:['#ffb96e','#ff8f8f','#ffe2ab'])),ink,9)
  for(const x of [566,714]) path(`M${x} 78V376`,null,'#42253688',7); path('M452 236H828M452 306H828',null,'#42253688',6)
  if(phase===2) for(let i=0;i<14;i++) oval(486+i*25,106+(i*i*13)%110,2,2,cream)
  rect(410,386,460,22,'#b26b43',8,ink,6)
  for(const base of [0,922]){ // bookcases
    rect(base,34,358,432,'#3a2132',8,ink,8); rect(base+12,48,334,402,'#5a3041',5,ink,5)
    const colors=['#c85a59','#5a81ac','#d49d55','#538879','#925f9d','#bb7350','#d4b566']
    for(let shelf=0;shelf<5;shelf++){
      const y=106+shelf*80
      rect(base+12,y,334,12,'#965a3e',4,ink,4)
      let x=base+24
      for(let i=0;x<base+326;i++){ const w=14+(i*7+shelf*5)%12, h=42+(i*11+shelf*7)%21; rect(x,y-h,w,h,colors[(i+shelf*2)%colors.length],3,ink,3); rect(x+3,y-h+8,3,h-17,'#ffffff33',1); x+=w+4 }
    }
  }
  // Gallery rail and floor.
  rect(0,392,1280,16,gold,5,ink,5); for(let x=68;x<1280;x+=152) rect(x,404,8,66,gold,3,ink,4)
  rect(0,462,1280,258,grad(462,258,phase===2?'#2d213a':'#7c463b',phase===2?'#12122a':'#40242f'))
  for(let i=0;i<6;i++) rect(-80+i*260,470,236,240,phase===2?'#ffffff08':'#ffffff11',6)
  for(const x of [320,960]) at(x,560,()=>{
    rect(-122,-16,244,18,'#b9734a',8,ink,6); rect(-100,2,15,88,'#5a3540',5,ink,4); rect(85,2,15,88,'#5a3540',5,ink,4)
    rect(-42,-104,84,88,'#f5d27a',22,ink,6); path('M-42 -62H42',null,'#b9813f',5); rect(-2,-74,4,50,'#8f5a37',3)
    glow(0,-88,120,'#ffe28a33')
  })
  for(let i=0;i<26;i++){
    const x=i*83%1280, y=(i*47+t*9)%420
    b.dyn(()=>oval(x,y,2,2,'#ffe2a077'))
  }
}

// Portable objects share the same feet convention as cast placements.
function cup({rect,oval,path,t,text,dyn},color=cream,label){
  oval(2,-2,33,5,shade); rect(11,-44,30,30,null,10,ink,10); rect(12,-44,29,30,null,10,color,5)
  rect(-28,-51,56,50,color,13,ink); oval(0,-48,28,7,'#72382b',ink,3)
  path('M-19 -36v19',null,'#ffffff88',5)
  for(const x of [-9,10]) dyn(()=>path(`M${x} -61q${11*sin(t*3+x)} -9 0 -16t0 -14`,null,'#fffaf0ba',4))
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

// Celebration cake: three tiers, piped icing and an optional plaque label.
function cake({oval,rect,path,text,glow},color='#fff1dc',label){
  oval(0,-4,172,12,shade); oval(0,-9,158,16,'#d7b37b',ink,5); rect(-10,-35,20,26,'#b88a52',5,ink,4)
  rect(-112,-94,224,62,color,18,ink,6); rect(-82,-152,164,60,color,16,ink,6); rect(-53,-202,106,52,color,14,ink,6)
  for(const [y,w] of [[-94,224],[-152,164],[-202,106]]){
    path(`M${-w/2} ${y}q${w/8} 20 ${w/4} 0t${w/4} 0t${w/4} 0t${w/4} 0`,null,'#e36f86',8)
    rect(-w/2+4,y-8,w-8,5,'#ffffff88',2)
  }
  glow(0,-222,92,'#fff2a733')
  rect(-9,-254,18,30,'#e36f86',7,ink,4); oval(0,-264,22,14,'#ffd166',ink,4)
  rect(-36,-74,72,24,'#7c3a52',8,ink,4); if(label) text(label,0,-61,13,cream,62)
}

// Commercial dishwasher with a porthole door, status lamp and animated steam.
function dishwasher({oval,rect,path,glow,text,t,dyn},color='#c6d3db',label){
  oval(0,-5,130,12,shade); rect(-107,-242,214,238,color,15,ink,7)
  rect(-96,-230,192,72,'#8da0ac',9,ink,5); rect(-80,-218,96,22,'#1d3040',6,ink,3)
  for(const [x,c] of [[20,'#5be3a1'],[48,'#ffd166'],[76,'#ff7a6b']]){ oval(x,-207,13,13,c,ink,3) }
  rect(53,-190,10,10,ink,3)
  rect(-88,-146,176,128,'#aebec8',13,ink,6)
  oval(0,-82,112,106,'#2c4a5b',ink,6); oval(0,-82,86,80,'#4f7f93',ink,4); oval(0,-82,63,58,null,'#a9dce9',4)
  rect(-30,-106,60,7,'#ffffff66',3)
  path('M-64 -128V-42Q0 -18 64 -42V-128',null,'#738794',6)
  if(label) text(label,0,-12,17,ink,156)
  for(const x of [-34,30]) dyn(()=>path(`M${x} -252q${13*sin(t*2.4+x)} -15 0 -30t0 -24`,null,'#ffffff9c',6))
}

// Tall refrigerator with twin doors, handles and a few magnets.
function fridge({oval,rect,path,text},color='#d6e0e5',label){
  oval(0,-4,126,12,shade); rect(-98,-314,196,310,color,16,ink,7)
  rect(-88,-302,176,132,'#edf3f5',10,ink,5); rect(-88,-162,176,148,'#e1eaee',10,ink,5)
  rect(58,-266,10,68,'#7c8e99',5,ink,4); rect(58,-134,10,86,'#7c8e99',5,ink,4)
  oval(74,-235,10,10,red,ink,3); oval(-42,-262,22,18,gold,ink,3); oval(-16,-238,18,18,'#e36f86',ink,3); oval(-48,-220,15,15,'#70b7e4',ink,3)
  if(label){ rect(-72,-128,112,30,cream,6,ink,3); text(label,0,-113,16,ink,98) }
}

// Gable-top carton for milk, juice or any fictional pantry staple.
function carton({oval,rect,path,text},color='#f7f2e5',label='MILK'){
  oval(0,-3,68,9,shade); path('M-44 -84H44V-14Q0 0 -44 -14Z',color,ink,6)
  path('M-44 -84L-24 -126H24L44 -84Z',color,ink,6); path('M-24 -126L0 -104L24 -126Z','#c9d9e7',ink,5)
  rect(-35,-68,70,42,'#3d7fb2',7,ink,4); text(label,0,-47,17,cream,63)
  rect(-44,-22,88,12,'#e4c36f',3,ink,4)
}

// Serving tray with a cloche and two coupe glasses.
function tray({oval,rect,path,glow,t},color='#d9b56f'){
  oval(0,-6,138,12,shade); oval(0,-15,133,22,color,ink,6); oval(0,-19,116,13,'#f4d995',ink,3)
  oval(-30,-45,76,58,'#e9f0f2',ink,6); path('M-72 -38Q-30 -108 12 -38Z','#f7fbfc',ink,5); oval(-30,-81,15,12,gold,ink,4)
  for(const x of [52,80]){ path(`M${x-14} -32Q${x} -70 ${x+14} -32Z`,'#bfe9f2',ink,4); rect(x-2,-50,4,22,'#e7f4f6',2,ink,2); oval(x,-24,33,7,'#f4d995',ink,3) }
  glow(-30,-58,55,'#ffffff33')
}

// Vase of flowers for reception tables, dressing rooms and apologies.
function bouquet({oval,rect,path,at,glow,t,dyn},color='#8b5bb1'){
  oval(0,-4,70,9,shade); path('M-44 -86H44L33 -8H-33Z',color,ink,6); oval(0,-88,90,13,'#a471c6',ink,5)
  oval(0,-60,54,10,'#ffffff33',2)
  const blooms=[[-46,-126,'#f27d8f'],[-14,-152,'#ffd166'],[32,-132,'#f7a6c1'],[56,-102,'#fff3d6'],[0,-110,'#d88ae0']]
  blooms.forEach(([x,y,c],i)=>dyn(()=>at(x,y,()=>{
    for(let p=0;p<5;p++) at(0,0,()=>oval(0,-15,15,22,c,ink,4),1,p*2*PI/5+i*.3)
    oval(0,0,13,13,gold,ink,3)
  },1,.05*sin(t*1.5+i))))
  for(const [x,y] of [[-26,-96],[-5,-100],[22,-92]]){ rect(x-3,y-12,6,24,'#4e955b',5,ink,3); oval(x+10,y-9,20,10,'#65ab68',ink,3) }
}

// Balloon bundle for parties, openings and election-night watch parties.
function balloons({path,oval,rect,at,t,glow,dyn},color=red){
  oval(0,-3,82,10,shade)
  const colors=[color,gold,'#63c7d6','#f08ab0',color]
  colors.forEach((c,i)=>{
    const x=(i-2)*43+9*sin(t*1.1+i), y=-150-i%2*35+8*sin(t*1.7+i*.8)
    dyn(()=>{
      path(`M${(i-2)*13} 0Q${x*.5} ${y*.45} ${x} ${y+52}`,null,'#fff4d288',3)
      at(x,y,()=>{ oval(0,0,39,48,c,ink,5); oval(-10,-13,12,17,'#ffffff4d'); path('M-8 47L0 57L8 47Z',c,ink,4) },1,.04*sin(t+i))
    })
  })
  glow(0,-166,118,'#ffffff18')
}

// Speaking podium with a gooseneck microphone.
function podium({oval,rect,path,text},color='#b86048',label){
  oval(0,-4,126,13,shade); path('M-88 -168H88L73 -8H-73Z',color,ink,7); path('M-100 -184H100L85 -150H-85Z','#dc8758',ink,7)
  rect(-60,-122,120,56,'#7c3a52',8,ink,4); if(label) text(label,0,-93,22,cream,104)
  path('M54 -184Q72 -242 30 -258',null,'#40505e',8); oval(30,-260,22,15,'#6e8190',ink,4)
}

// Inspector's clipboard with a visible checklist.
function clipboard({rect,path,oval,text},color='#a56d45',label){
  rect(-52,-126,104,124,color,10,ink,6); rect(-42,-112,84,96,cream,5,ink,4)
  rect(-26,-137,52,24,'#8a98a4',8,ink,5); oval(0,-125,12,7,ink,3)
  for(let i=0;i<4;i++){ rect(-31,-93+i*19,11,11,'#6ab18a',3,ink,3); rect(-12,-89+i*19,42,5,'#8c9aa3',2) }
  if(label) text(label,0,-10,15,ink,84)
}

// Enamel stockpot; used both on set and as a portable prop.
function pot({oval,rect,path,text},color='#e35643',label='SOUP'){
  oval(0,-4,142,12,shade); rect(-98,-130,196,126,'#2f404d',22,ink,7); rect(-92,-130,184,118,color,20,ink,6)
  rect(-116,-104,26,24,'#2f404d',10,ink,6); rect(90,-104,26,24,'#2f404d',10,ink,6)
  oval(0,-134,200,19,'#2f404d',ink,7); oval(0,-139,176,13,'#7e4b36',ink,4); oval(-14,-144,28,8,'#ffd166')
  rect(-18,-160,36,17,'#2f404d',6,ink,4); rect(-36,-88,72,36,'#8f2f34',9,ink,4); if(label) text(label,0,-69,15,cream,62)
}

function ladle({oval,rect,path},color='#c9d4da'){
  oval(0,-5,48,8,shade); path('M0 -8V-158Q0 -196 34 -188',null,ink,13); path('M0 -8V-158Q0 -196 34 -188',null,color,7)
  path('M-25 -42A25 25 0 1 0 25 -42Z',color,ink,6); oval(0,-42,34,14,'#7f929e',ink,3)
}

// Wide serving bowl with steam for soup, punch or a suspicious chowder.
function bowl({oval,rect,path,t,text,dyn},color='#f2e4c2',label){
  oval(0,-5,126,11,shade); path('M-88 -78H88Q74 -10 0 -9Q-74 -10 -88 -78Z',color,ink,7)
  oval(0,-78,176,26,'#ead2a2',ink,6); oval(0,-78,154,17,color==='#f2e4c2'?'#cf6a43':color,ink,3)
  for(const x of [-34,0,34]) dyn(()=>path(`M${x} -104q${11*sin(t*2.5+x)} -16 0 -30t0 -22`,null,'#ffffff99',5))
  if(label) text(label,0,-46,17,ink,110)
}

// Retro desk phone with a coiled cord for newsroom tips and late-night call-ins.
function phone({oval,rect,path,text,t},color='#5f7f8f',label){
  oval(0,-5,72,9,shade); path('M-46 -22H37L52 -55H-42Z',color,ink,6); rect(-51,-38,98,19,color,8,ink,5)
  path('M-36 -78Q-5 -96 30 -78L35 -59Q-4 -70 -40 -58Z',color,ink,6)
  oval(-37,-69,15,20,color,ink,5); oval(32,-69,15,20,color,ink,5)
  if(label){ rect(-37,-37,74,15,cream,4,ink,2); text(label,0,-29,10,ink,64) }
  else for(const [x,c] of [[-25,'#ffd166'],[0,'#ff8a7a'],[25,'#7fe0c0']]) oval(x,-31,15,8,c,ink,3)
  path('M-46 -25Q-74 -4 -46 8Q-92 25 -66 42Q-98 58 -72 69',null,ink,5)
}

function parseClockLabel(label){
  const match=/^(\d{1,2}):(\d{2})$/.exec(String(label??'').trim())
  if(!match)return {h:11,m:47}
  return {h:Number(match[1])%12,m:Math.min(59,Number(match[2]))}
}

function clock({oval,rect,path,text,t,dyn},color='#f4efe0',label){
  const time=parseClockLabel(label||'11:47')
  oval(0,-5,78,10,shade); rect(-8,-168,16,164,'#6b4a32',5,ink,4)
  oval(0,-214,78,78,color,ink,6); oval(0,-214,68,68,'#fffaf0',ink,3)
  for(let i=0;i<12;i++){
    const a=i*PI/6, x=Math.sin(a)*54, y=-214-Math.cos(a)*54
    oval(x,y,3,3,ink)
  }
  const hour=(time.h+time.m/60)*PI/6, minute=time.m*PI/30
  path(`M0 -214L${Math.sin(hour)*32} ${-214-Math.cos(hour)*32}`,null,ink,5)
  path(`M0 -214L${Math.sin(minute)*48} ${-214-Math.cos(minute)*48}`,null,'#b42318',4)
  dyn(()=>path(`M0 -214L${Math.sin(t)*58} ${-214-Math.cos(t)*58}`,null,'#d97706',2))
  oval(0,-214,5,5,ink)
  text(label||'11:47',0,-128,16,ink,70)
}

function map({oval,rect,path,text},color='#e8d7a8',label){
  oval(0,-5,110,10,shade); rect(-118,-168,236,160,color,8,ink,6)
  path('M-90 -140Q-20 -150 10 -110T90 -128',null,'#3f6f8f',4)
  path('M-80 -70Q-10 -40 40 -78T100 -50',null,'#8a5a32',4)
  oval(-20,-100,10,10,'#b42318')
  if(label) text(label,0,-28,14,ink,180)
}

function notebook({oval,rect,text},color='#3d4f6f',label){
  oval(0,-4,54,8,shade); rect(-48,-118,96,114,color,6,ink,5)
  rect(-40,-110,80,98,'#f4efe0',4,ink,3)
  for(const y of [-92,-76,-60,-44]) rect(-32,y,64,3,'#c9b48a')
  if(label) text(label,0,-28,11,ink,70)
}

function plate({oval,text},color='#f7f2e5',label){
  oval(0,-6,92,12,shade); oval(0,-18,88,22,color,ink,5); oval(0,-18,62,14,'#efe4cc',ink,3)
  if(label) text(label,0,-18,12,ink,70)
}

function book({oval,rect,text},color='#7a3040',label){
  oval(0,-4,62,8,shade); rect(-52,-96,104,90,color,5,ink,5)
  rect(-46,-90,10,78,'#f4efe0'); rect(-30,-78,68,8,'#f4efe0')
  if(label) text(label,8,-48,12,cream,64)
}

function spacecraftConsole({oval,rect,text,glow,t,dyn},color='#1b2c47',label){
  oval(0,-5,120,10,shade); rect(-118,-128,236,120,color,12,ink,6)
  rect(-100,-112,200,62,'#061320',8,ink,4)
  text(label||'NAV',0,-80,18,'#8ef7e8',160)
  glow(0,-80,70,'#37d6e055')
  for(const [x,c] of [[-60,'#ffd166'],[-20,'#ff6b5e'],[20,'#5be3a1'],[60,'#37d6e0']]) oval(x,-32,10,10,c,ink,3)
  dyn(()=>rect(-96,-108,18+8*Math.abs(Math.sin(t)),6,'#7df3ff',2))
}

function viewport({oval,rect,glow,t,dyn},color='#8fb2d4'){
  oval(0,-5,100,10,shade); oval(0,-110,92,78,color,ink,7); oval(0,-110,78,64,'#071226',ink,4)
  glow(0,-110,70,'#4fb3d955')
  dyn(()=>oval(18*Math.sin(t),-118,10,10,'#ffe9b0'))
}

function planet({oval,glow,t,dyn},color='#4fb3d9'){
  oval(0,-5,70,9,shade); oval(0,-78,64,64,color,ink,5)
  oval(-18,-92,18,12,'#2a6f97'); oval(22,-64,14,10,'#6dbf67')
  glow(0,-78,80,'#7df3ff33')
  dyn(()=>oval(40*Math.cos(t*.4),-78,8,70,null,'#ffd79b',3))
}

function espresso({oval,rect,path,text,t,dyn},color='#c8d3da',label){
  oval(0,-5,88,10,shade); rect(-78,-168,156,160,color,16,ink,6)
  rect(-60,-152,120,36,'#eef3f6',8,ink,4)
  for(const [x,c] of [[-28,'#5be3a1'],[0,'#ffd166'],[28,'#ff6b5e']]) oval(x,-134,8,8,c,ink,2)
  rect(-36,-104,72,24,'#10231f',6,ink,3); text(label||'BREW',0,-91,12,'#8ef0c0',64)
  path('M-40 -70H40L32 -18H-32Z','#5b3a2a',ink,4)
  dyn(()=>path(`M-8 -78q${6*Math.sin(t*2)} -16 0 -28`,null,'#ffffffaa',4))
}

function pothole({oval,rect,text},color='#d9a441',label){
  oval(0,-5,70,9,shade); rect(-8,-150,16,146,'#5b3a2e',4,ink,4)
  rect(-78,-198,156,70,color,8,ink,5)
  text(label||'POTHOLE',0,-162,16,ink,130)
}

function floorBand(rect,grad,phase,day,dusk,night){
  const colors=phase===2?night:phase===1?dusk:day
  rect(0,438,1280,282,grad(438,282,...colors))
}

function diningRoom({rect,oval,path,grad,phase,t,dyn,glow}){
  rect(0,0,1280,720,grad(0,438,...(phase===2?['#2a1830','#6a3040']:phase===1?['#c46a4a','#f0c48a']:['#f0c9a0','#ffe8c8'])))
  for(let x=40;x<1280;x+=160) rect(x,80,120,220,'#7a3040',10,'#3a1820',5)
  rect(0,300,1280,40,'#5a2430')
  floorBand(rect,grad,phase,['#8a4a38','#5a2e24'],['#6a382c','#3e2018'],['#3a201c','#1c1010'])
  for(const x of [280,640,1000]){
    oval(x,560,150,18,'#00000033'); rect(x-90,500,180,18,'#d8b48a',6,'#3a2018',4)
    rect(x-70,518,16,70,'#5a3020'); rect(x+54,518,16,70,'#5a3020')
  }
  glow(640,90,120,'#ffe6a855')
  dyn(()=>oval(640,96+Math.sin(t)*3,18,18,'#fff3cc'))
}

function railway({rect,oval,path,grad,phase,t,dyn,text}){
  rect(0,0,1280,720,grad(0,360,...(phase===2?['#10182c','#2a3a58']:phase===1?['#6a4a78','#f0a070']:['#7eb6d8','#e8f4ff'])))
  path('M0 250Q160 70 340 210T680 150T1040 200T1280 160V280H0Z',null,'#4a5560',18)
  path('M40 250Q180 90 340 230M360 230Q520 80 680 220M700 220Q860 90 1040 230M1060 230Q1180 110 1260 200',null,'#2a3138',8)
  rect(0,250,1280,190,'#6a7380')
  path('M0 430H1280',null,'#2a3138',10)
  path('M0 458H1280',null,'#2a3138',10)
  for(let x=0;x<1280;x+=48) rect(x,424,28,40,'#8a6238')
  floorBand(rect,grad,phase,['#c8b89a','#8a7a62'],['#a89078','#6a5848'],['#5a5460','#2e2a34'])
  rect(80,120,280,250,'#8a4038',8,'#2a1814',6)
  text('PLATFORM 2',220,250,28,'#f4efe0',220)
  rect(980,120,240,160,'#1b2430',8,'#0b1218',6)
  text('DEPARTURES',1100,150,18,'#f2c14e',180)
  text('11:47  NORTH',1100,186,16,'#8ef7e8',180)
  oval(640,168,78,78,'#f4efe0','#243147',6)
  text('11:47',640,176,28,'#243147',90)
  dyn(()=>path(`M640 168L${640+Math.sin(t)*40} ${168-Math.cos(t)*40}`,null,'#b42318',3))
  rect(200,500,180,18,'#6b4a32',6); rect(900,500,180,18,'#6b4a32',6)
}

function miningTown({rect,oval,path,grad,phase,t,dyn}){
  rect(0,0,1280,720,grad(0,380,...(phase===2?['#1a1420','#3a2a28']:phase===1?['#c46a48','#f0c090']:['#d8a070','#f4e0b8'])))
  path('M0 300L180 240L360 290L560 210L780 280L1020 220L1280 270V438H0Z','#8a5a40')
  floorBand(rect,grad,phase,['#c4a070','#8a6a48'],['#a07850','#6a4a30'],['#5a4030','#2e2018'])
  for(const [x,h,c] of [[80,220,'#6a4030'],[280,180,'#7a4a34'],[900,200,'#5a3828'],[1100,170,'#6e4632']]){
    rect(x,438-h,160,h,c,4,'#2a1810',5)
    rect(x+30,438-h+30,36,40,'#d8c090'); rect(x+90,438-h+30,36,40,'#d8c090')
  }
  path('M620 438V180H700V438','#3a3030','#1a1410',6)
  path('M600 180H720L660 120Z','#4a4038','#1a1410',5)
  dyn(()=>oval(200+((t*30)%900),520,18,8,'#c4a07088'))
}

function archive({rect,oval,grad,phase,t,dyn,glow}){
  rect(0,0,1280,720,grad(0,438,...(phase===2?['#1c1814','#3a3028']:['#6a5340','#c4a882'])))
  for(const base of [0,980]){
    rect(base,40,300,400,'#3a281c')
    for(let y=70;y<420;y+=50) for(let x=base+16;x<base+280;x+=28) rect(x,y,22,40,['#8a3040','#2e5a70','#c4a050'][(x+y)%3],3)
  }
  floorBand(rect,grad,phase,['#6a4a32','#3e2a1c'],['#5a3c28','#322016'],['#2e2218','#18120e'])
  rect(430,470,420,24,'#8a6238',6,'#2a1810',4)
  glow(640,200,90,'#ffe6a844')
  dyn(()=>oval(500+(t*20)%280,180,3,3,'#fff3cc88'))
}

function townHall({rect,oval,path,grad,phase,t,dyn,glow,text}){
  rect(0,0,1280,720,grad(0,400,...(phase===2?['#1a2038','#3a3050']:['#3a4a78','#d8c8a0'])))
  for(let x=40;x<1280;x+=90) rect(x,40,70,360,'#5a3a28',4,'#2a1810',3)
  rect(80,48,1120,70,'#2a3458',8,'#12182c',6)
  text('MUNICIPAL HALL',640,92,28,'#f4efe0',420)
  oval(640,160,54,54,'#d9a441','#12182c',5)
  floorBand(rect,grad,phase,['#6a4a38','#3e2a20'],['#5a3c2c','#322018'],['#2e2430','#18141c'])
  rect(540,400,200,110,'#5a3a28',8,'#2a1810',5)
  rect(220,430,160,90,'#5a3a28',8,'#2a1810',5)
  rect(900,430,160,90,'#5a3a28',8,'#2a1810',5)
  for(const x of [180,320,960,1100]) rect(x,500,90,36,'#3a2a40',6)
  for(let i=0;i<8;i++) oval(160+i*140,640,28,18,'#1a1420')
  glow(640,80,100,'#ffe6a833')
  dyn(()=>oval(640,160,10+4*Math.sin(t*2),10,'#fff3cc'))
}

function spacecraft({rect,oval,path,grad,phase,t,dyn,glow,text}){
  rect(0,0,1280,720,grad(0,360,...['#050b1c','#12305a']))
  path('M0 300Q640 10 1280 300V0H0Z','#0a1830')
  for(let i=1;i<70;i++) dyn(()=>oval(i*197%1280,i*i*43%260,1.6,1.6,'#eaf6ff'))
  oval(980,150,110,110,'#07101f','#8fd4f0',6)
  path('M900 210L1040 120',null,'#c9d6e8',10)
  oval(1048,112,16,16,'#d9a441')
  rect(0,300,1280,40,'#1b2c47')
  floorBand(rect,grad,phase,['#0d1729','#060d18'],['#0d1729','#060d18'],['#08101c','#04080f'])
  rect(180,400,280,90,'#1b2c47',10,'#5d7ea3',4)
  rect(820,400,280,90,'#1b2c47',10,'#5d7ea3',4)
  text('OBSERVATORY',640,360,22,'#8ef7e8',220)
  glow(640,200,140,'#37d6e033')
  dyn(()=>rect(200,420,40+10*Math.abs(Math.sin(t)),8,'#7df3ff',2))
}

function submarine({rect,oval,path,grad,phase,t,dyn,glow,text}){
  rect(0,0,1280,720,'#1a2428')
  rect(0,0,1280,430,'#243238')
  for(let y=36;y<420;y+=46) rect(0,y,1280,8,'#3a4a50')
  for(let x=40;x<1280;x+=70) oval(x,58,6,6,'#8a9aa0')
  path('M80 40H1200',null,'#6a7a80',10)
  path('M120 40V120M400 40V110M860 40V130M1120 40V100',null,'#6a7a80',8)
  oval(280,220,92,92,'#0d2a22','#5be3a1',8)
  oval(280,220,48,48,null,'#7dffb0',3)
  dyn(()=>path(`M280 220L${280+Math.cos(t)*40} ${220+Math.sin(t)*40}`,null,'#b8ffd4',3))
  oval(980,176,48,48,'#d9dde4','#1b2430',5)
  oval(1100,176,48,48,'#d9dde4','#1b2430',5)
  path('M980 176L1004 154',null,'#b42318',3)
  path('M1100 176L1122 158',null,'#b42318',3)
  floorBand(rect,grad,phase,['#2a3338','#1a2226'],['#2a3338','#1a2226'],['#161c20','#0c1012'])
  text('SONAR',280,330,18,'#7dffb0',120)
  glow(280,220,120,'#5be3a133')
}

function orbit({rect,oval,path,grad,phase,t,dyn,glow}){
  rect(0,0,1280,720,grad(0,720,...['#040817','#12203f']))
  for(let i=1;i<90;i++) dyn(()=>oval(i*331%1280,i*i*37%500,1.7,1.7,'#eaf6ff'))
  oval(780,280,210,210,'#3d8ec4','#9ad8f0',6)
  oval(720,230,50,34,'#2a6f97'); oval(860,330,40,28,'#6dbf67')
  path('M0 520Q320 470 640 530T1280 500V720H0Z','#1a2438')
  glow(780,280,260,'#6ee4ff33')
  dyn(()=>oval(780+Math.cos(t*.3)*240,280+Math.sin(t*.3)*80,10,10,'#ffe9b0'))
}

function detectiveOffice({rect,oval,path,grad,phase,t,dyn,glow}){
  rect(0,0,1280,720,grad(0,438,...(phase===2?['#12141a','#2a2c34']:['#4a4038','#c4b49a'])))
  rect(80,70,420,280,'#2a2420')
  for(let y=80;y<340;y+=18) rect(90,y,400,8,'#1a1612')
  rect(760,90,420,240,'#d8c8a0',6,'#2a2018',5)
  path('M800 140H1120M820 190H1080M840 240H1100',null,'#8a3040',3)
  floorBand(rect,grad,phase,['#5a4030','#322018'],['#4a3428','#281810'],['#241c18','#120e0c'])
  rect(430,490,420,28,'#6a4a32',6,'#2a1810',4)
  glow(520,200,80,'#ffe6a855')
  dyn(()=>oval(520,210,8+2*Math.sin(t*3),8,'#fff3cc'))
}

export const propCatalog=Object.freeze([
  ['cup','Warm drink'],['table','Table'],['chair','Chair'],['sign','Sign board'],['mic','Microphone'],
  ['plant','Potted plant'],['counter','Counter'],['box','Delivery box'],['bench','Park bench'],['lamp','Floor lamp'],
  ['cake','Celebration cake'],['dishwasher','Dishwasher'],['fridge','Refrigerator'],['carton','Carton'],
  ['tray','Serving tray'],['bouquet','Flower bouquet'],['balloons','Balloon bundle'],['podium','Podium'],
  ['clipboard','Clipboard'],['pot','Stockpot'],['ladle','Ladle'],['bowl','Serving bowl'],['phone','Desk phone'],
  ['clock','Station clock'],['map','Historical map'],['notebook','Detective notebook'],['plate','Serving plate'],
  ['book','Bound book'],['console','Spacecraft console'],['viewport','Viewport'],['planet','Planet'],
  ['espresso','Espresso machine'],['pothole','Pothole marker'],
  ['vector','Original vector artwork']
])
