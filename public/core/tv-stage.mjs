import { position } from '../../lib/stage.mjs';
import { sampleMotion } from '../../lib/motions.mjs';
import { cameraAt } from './tv-camera.mjs';
import { drawPresenter } from './tv-art.mjs';
import { drawRigSeat, rigGeometry } from './tv-rigs.mjs';
import { drawLocation, drawProp, drawAssetRizzSceneBackground, drawAssetRizzBoundProp } from './scenery.mjs';
import { ensureEpisodeAssetImages } from './assetrizz-images.mjs';
import { drawVectorBackdrop } from '../../lib/vector-art.mjs';
import { constrainCameraToHeads } from '../../lib/camera-safety.mjs';
import { resolveSetId } from '../../lib/sets.mjs';

const radians = Math.PI / 180;
const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));

function world(item,x,y) {
  const a=item.rotation*radians;
  if(item.flip)x=-x;
  return {
    x:item.x+item.scale*(x*Math.cos(a)-y*Math.sin(a)),
    y:item.y+item.scale*(x*Math.sin(a)+y*Math.cos(a))
  };
}

function moving(p,t) {
  if(!p.path?.length)return false;
  const next=p.path.find(k=>k.at>t);
  return !!next&&(next.x!==p.x||next.y!==p.y);
}

function seatedPerformance(selected, episode) {
  const token=String(selected||'');
  if(/^(sit|sit-down|seated)(?:$|[-_])/i.test(token) || /\bsit\b/i.test(token)) return true;
  const motion=episode?.motions?.find(m=>m.id===selected);
  return !!(motion && /\bsit/i.test(`${motion.id} ${motion.name||''}`));
}

function chairLike(prop) {
  return /\b(chair|armchair|seat|stool|bench)\b/i.test(`${prop?.kind||''} ${prop?.label||''} ${prop?.id||''}`);
}

// Evaluate in program time before sorting: crossings change both occlusion and framing.
export function stageAt(episode,line,t) {
  const {actors,scenes}=episode.stage;
  const scene=scenes.find(s=>s.id===line.sceneId)??scenes[0];
  const seats=new Map(actors.map((actor,i)=>[actor.id,i]));
  const speaker=line.actorId===undefined?actors[line.speaker]:actors[seats.get(line.actorId)];
  const visible=new Map();
  const sceneCastSet=Array.isArray(scene.cast)?new Set(scene.cast):null;
  for(const placement of scene.placements){
    if(sceneCastSet&&!sceneCastSet.has(placement.actorId))continue;
    const seat=seats.get(placement.actorId),actor=actors[seat];
    if(!actor||actor.hidden)continue;
    const p=position(placement,t);
    if(!p)continue;
    const selected=line.performances?.[actor.id]??line.clips?.[seat]??'auto';
    visible.set(actor.id,{
      id:actor.id,actor,seat,active:actor===speaker,selected,moving:moving(p,t),
      geometry:actor.rig?rigGeometry(episode,seat):null,
      x:p.x,y:p.y,z:p.z??p.y,rotation:p.rotation??0,
      flip:p.flip??actor.rig?.flip??false,scale:(p.scale??1)*(actor.rig?.scale??1),
      place:placement, seated:seatedPerformance(selected, episode)
    });
  }
  const actorItems=[...visible.values()];
  const speakerItem=speaker?visible.get(speaker.id):null;
  if(episode.studio?.autoFlip && actorItems.length>=2){
    for(const it of actorItems){
      if(it.moving||it.place?.flip!==undefined)continue;
      let target=null;
      if(speakerItem&&speakerItem.id!==it.id)target=speakerItem;
      else{
        const others=actorItems.filter(o=>o.id!==it.id).sort((a,b)=>Math.abs(a.x-it.x)-Math.abs(b.x-it.x));
        target=others[0]??null;
      }
      if(target&&Math.abs(target.x-it.x)>35)it.flip=target.x<it.x;
    }
  }
  const items=[...actorItems];
  const propItems=[];
  for(const prop of scene.props??[]){
    const owner=visible.get(prop.ownerId);
    if(prop.ownerId&&!owner)continue;
    const p=position(prop,t);
    if(!p)continue;
    const placed=owner?world(owner,p.x,p.y):p;
    const x=owner?placed.x:Math.max(24,Math.min(1256,placed.x));
    const y=owner?Math.max(0,placed.y):Math.max(140,Math.min(704,placed.y<0?560:placed.y));
    const tabletop=/\b(cup|mug|glass|plate|pie|bowl|phone|mic|lantern|tray)\b/i.test(`${p.kind||''} ${p.label||''} ${p.id||''}`)||p.held||p.ownerId;
    const furnitureZ=Math.max(0,...(scene.props??[]).filter(item=>/\b(counter|table|desk|bench|chair)\b/i.test(`${item.kind||''} ${item.label||''} ${item.id||''}`)).map(item=>Number(item.z??item.y)||0));
    const baseZ=p.z??owner?.z??y;
    const item={id:p.id,prop:p,x,y,z:tabletop&&furnitureZ?Math.max(Number(baseZ)||0,furnitureZ+12):baseZ,
      scale:(p.scale??1)*(owner?.scale??1),flip:!!p.flip!==!!owner?.flip,
      rotation:(owner?.rotation??0)+(owner?.flip?-1:1)*(p.rotation??0)};
    propItems.push(item);
    items.push(item);
  }
  for (const actor of actorItems) {
    if (!actor.seated) continue;
    const chair = propItems
      .filter(item => chairLike(item.prop))
      .sort((a,b) => Math.hypot(a.x-actor.x, a.y-actor.y) - Math.hypot(b.x-actor.x, b.y-actor.y))[0];
    if (!chair || Math.hypot(chair.x-actor.x, chair.y-actor.y) > 220) continue;
    actor.x = chair.x;
    actor.y = chair.y - 8 * (chair.scale || 1);
    actor.scale *= 0.92;
    actor.z = (chair.z ?? chair.y) + 1;
    actor.seatPropId = chair.id;
    chair.z = Math.min(chair.z ?? chair.y, actor.z - 1);
    chair.occludesSeat = false;
  }
  // `world` is additive context for the performance layer (gaze/contact
  // targets). Items, ordering and camera silhouettes are unchanged.
  const stageWorld={actors:actorItems,props:propItems,speakerId:speaker?.id??null};
  return {scene,speaker,items:items.sort((a,b)=>a.z-b.z),world:stageWorld};
}

// Approximate silhouettes for blocking; no camera feedback from blinking or gestures.
const sizes=new Map(Object.entries({cup:[80,90],mic:[86,142],chair:[185,242],
  bench:[414,209],counter:[482,178],box:[156,154],table:[340,176],
  sign:[248,242],plant:[240,255],lamp:[180,332]}));

export function stageCamera(items,line,progress=0) {
  if(line.camera)return cameraAt(line,progress);
  let targets=[];
  if(line.focus?.length){
    const ids=new Set(line.focus);
    targets=items.filter(i=>ids.has(i.id));
  }else if(line.shot==='left'||line.shot==='right'){
    const actors=items.filter(i=>i.actor).sort((a,b)=>a.x-b.x);
    if(actors.length)targets=[line.shot==='left'?actors[0]:actors.at(-1)];
  }else if(line.shot!=='wide')targets=items.filter(i=>i.active);
  if(!targets.length)return {x:640,y:360,zoom:line.zoom??1};

  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(const item of targets){
    const [width,height]=item.actor?[226,390]:(item.prop.kind==='vector'&&item.prop.art?[item.prop.art.width,item.prop.art.height]:(sizes.get(item.prop.kind)??[180,180]));
    const low=item.actor?(item.geometry?.faceY??-303)+112:0;
    for(const x of [-width/2,width/2])for(const y of [-height,low]){
      const p=world(item,x,y);
      left=Math.min(left,p.x);right=Math.max(right,p.x);
      top=Math.min(top,p.y);bottom=Math.max(bottom,p.y);
    }
  }
  const zoom=line.zoom??clamp(Math.min(1080/(right-left),420/(bottom-top)),1,2.2);
  let x=(left+right)/2,y=(top+bottom)/2+22/zoom;
  if(targets.length===1&&targets[0].actor){
    const item=targets[0];
    const face=world(item,0,item.geometry?.faceY??-303);
    const close=clamp((zoom*item.scale-2.5)/1.5,0,1);
    x+=(face.x-x)*close;
    y+=(face.y+24/zoom-y)*close;
  }
  // Outside the artwork at sub-unity zoom, leave the frame's intentional matte visible.
  if(zoom<1)return {x:640,y:360,zoom};
  const framed=targets.filter(item=>item.actor);
  return constrainCameraToHeads({x,y,zoom},framed.length?framed:targets.filter(item=>item.actor));
}

export function drawStage(ctx,episode,{line={duration:1,silent:true},progress=0,t}) {
  const {scene,items,speaker,world}=stageAt(episode,line,t);
  const focused=items.filter(item=>item.actor&&(item.active||line.focus?.includes(item.id)));
  const camera=constrainCameraToHeads(stageCamera(items,line,progress),focused.length?focused:items.filter(item=>item.actor));
  const {x,y,zoom}=camera;
  const parallaxLive=!!episode?.studio?.assetrizz?.scenes?.[scene.id]?.parallax?.layers?.length;
  ctx.save();
  if(parallaxLive){
    ctx.save();
    ctx.translate(640,360);
    ctx.scale(zoom,zoom);
    ctx.translate(-640,-360);
    if(!drawAssetRizzSceneBackground(ctx,scene,episode,scene.lighting??'day',camera)){
      drawLocation(ctx,scene.location,scene.lighting??'day',t);
    }
    ctx.restore();
    ctx.translate(640,360);
    ctx.scale(zoom,zoom);
    ctx.translate(-x,-y);
  }else{
    ctx.translate(640,360);
    ctx.scale(zoom,zoom);
    ctx.translate(-x,-y);
    ctx.save();
    if(!drawAssetRizzSceneBackground(ctx,scene,episode,scene.lighting??'day',camera)){
      drawLocation(ctx,scene.location,scene.lighting??'day',t);
    }
    ctx.restore();
  }
  const domain=new Set(['railway','mining-town','town-hall','spacecraft','submarine','archive']);
  if(scene.backdrop&&!domain.has(resolveSetId(scene.location))&&!episode?.studio?.assetrizz?.scenes?.[scene.id]?.background?.path)drawVectorBackdrop(ctx,scene.backdrop,t);
  for(const item of items){
    const radius=(item.actor?550:850)*item.scale;
    if(Math.abs(item.x-x)>640/zoom+radius||Math.abs(item.y-y)>360/zoom+radius)continue;
    ctx.save();
    ctx.translate(item.x,item.y);
    // Weightless or underwater episodes can switch floor shadows off, and things
    // that are worn or carried never cast one on their owner.
    const grounded=episode.studio?.groundShadows!==false;
    if(item.actor&&grounded){
      ctx.fillStyle='#15132d40';
      ctx.beginPath();
      ctx.ellipse(0,0,101*item.scale,14*item.scale,0,0,2*Math.PI);
      ctx.fill();
    }
    ctx.rotate(item.rotation*radians);
    ctx.scale(item.flip?-item.scale:item.scale,item.scale);
    if(item.prop){
      if(!drawAssetRizzBoundProp(ctx,item.prop,episode,scene,t)){
        drawProp(ctx,{...item.prop,x:0,y:0,scale:1,rotation:0,flip:false,...(grounded&&!item.prop.ownerId?{}:{shadow:false})},t);
      }
    }else if(!drawRigSeat(ctx,episode,item.seat,line,progress,t,item,world)){
      const motion=episode.motions?.find(m=>m.id===item.selected);
      drawPresenter(ctx,episode.kind,item,line,progress,t,motion&&sampleMotion(motion,line.duration*progress));
    }
    ctx.restore();
  }
  ctx.restore();
  return speaker;
}
