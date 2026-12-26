import { RigInstance } from './rig.mjs';
import { buildVisemeTrack,visemeAt,idleBlinkAt } from '../../lib/visemes.mjs';
import { sampleMotion,generateMotion,normalizeRig } from '../../lib/motions.mjs';
import {
  performanceLayers,composeLayers,gestureScale,emotionPreset,expandMask,
  seedOf,smoothstep,clamp as pclamp,restProfile,
} from '../../lib/performance.mjs';
import {
  skeletonOf,basePose,blendPoses,resolvePose,drawActor,dist,
  rigToWorld,itemToWorld,worldToRig,propGripWorld,itemScaleToRig,walkFootOffsets,
} from './rig-animation.mjs';

const prepared=new WeakMap(),visemes=new WeakMap();
const browserRigs=new Map();
const castSpecs=episode=>episode.stage?.actors.map(a=>a.rig??null)??episode.rigs;
let catalog;
let quality=true;
// Visual-regression switch: false reproduces the pre-performance renderer
// (legacy pose + RigInstance.draw) so before/after frames use the same data.
export function setAnimationQuality(enabled){quality=!!enabled;}
export function animationQuality(){return quality;}
function loadBrowserRig(spec, textures){
  const key=JSON.stringify(spec);
  const previous=browserRigs.get(key);
  if(previous) return previous;
  if(browserRigs.size>=12)browserRigs.delete(browserRigs.keys().next().value);
  const promise=(async()=>{
    const url=rel=>new URL('assets/rizz/'+rel,document.baseURI).href;
    const io={
      createCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;},
      async loadJson(rel){
        if(textures && Object.hasOwn(textures,rel))return textures[rel];
        const res=await fetch(url(rel),{signal:AbortSignal.timeout(15000)});return res.ok?res.json():null;
      },
      async loadImage(rel){
        const img=new Image();
        const packed=textures?.[rel];
        img.src=typeof packed==='string' && packed.startsWith('data:image/webp;base64,') ? packed : url(rel);
        try{await img.decode();return img;}catch{return null;}
      }
    };
    if(spec.accessories||spec.clothing) catalog??=fetch(new URL('api/tv/catalog.json',document.baseURI)).then(r=>{
      if(!r.ok) throw new Error('Catalog unavailable');return r.json();
    }).catch(e=>{catalog=null;throw e});
    return load(spec,io,await catalog);
  })().catch(error=>{browserRigs.delete(key);throw error});
  browserRigs.set(key,promise);return promise;
}
async function load(spec,io,catalog){
  const actor=new RigInstance(spec,catalog,io);
  await actor.load();
  const head=actor.headFrame();
  if(!actor.resources?.slotImgs?.body||!actor.resources.slotImgs.head||!(head?.height>0))throw new Error('Missing body, head or skeleton');
  for(const [field,imgs] of [['clothing','clImgs'],['accessories','accImgs']]){
    for(const slot of Object.keys(spec[field]||{})) if(!actor.resources[imgs]?.[slot])throw new Error(`Missing ${field}: ${slot}`);
  }
  return {actor,head,geometry:stageGeometry(actor,head)};
}

// The episode JSON never holds image objects. Exports inject a private loader;
// browsers share decoded casts across previews of the same character.
export function prepareCast(episode,io){
  const rigs=castSpecs(episode);
  if(!rigs?.some(Boolean))return Promise.resolve({errors:[]});
  const key=JSON.stringify(rigs),existing=prepared.get(episode);
  if(existing?.key===key&&existing.io===io&&(!existing.retry||Date.now()<existing.retry))return existing.promise;
  const record={key,io,seats:[],errors:[]};
  prepared.set(episode,record);
  const loads=new Map();
  record.promise=Promise.all(rigs.map(async(spec,i)=>{
    if(!spec)return;
    try{
      const clean=normalizeRig(spec);
      // Placement transforms do not affect the decoded textures or skeleton.
      const {scale,flip,fullBody,...assets}=clean;
      const id=JSON.stringify(assets);
      if(!loads.has(id))loads.set(id,io?load(assets,io,io.catalog):loadBrowserRig(assets,episode.pilotTextures));
      record.seats[i]=await loads.get(id);
    }catch(error){record.errors.push(`${spec.base}: ${error.message}`);record.retry=Date.now()+30000;}
  })).then(()=>{record.done=true;return {errors:record.errors};});
  return record.promise;
}

const pending=new WeakMap();
export function ensureCast(ctx,episode,redraw){
  if(typeof document==='undefined')return;
  const canvas=ctx.canvas;
  const rigs=castSpecs(episode);
  if(!rigs?.some(Boolean)){pending.delete(canvas);return;}
  const current=prepared.get(episode);
  if(current?.key===JSON.stringify(rigs)&&current.done&&(!current.retry||Date.now()<current.retry)){
    pending.delete(canvas);return;
  }
  const promise=prepareCast(episode);
  const token=pending.get(canvas);
  if(token?.promise===promise){token.redraw=redraw;return;}
  const next={promise,redraw};pending.set(canvas,next);
  promise.then(({errors})=>{
    if(pending.get(canvas)!==next)return;
    pending.delete(canvas);
    if(errors.length)canvas.dispatchEvent(new CustomEvent('rigerror',{detail:errors}));
    if(!errors.length||prepared.get(episode)?.seats.some(Boolean))next.redraw();
  });
}

const gestures={present:'present',point:'point',wave:'wave',nod:'nod',skeptical:'skeptical',surprised:'surprised',laugh:'laugh',think:'think',concerned:'concerned',cheer:'celebrate',deadpan:'deadpan'};
const gesturesByLine=new WeakMap();
function automatic(line,action,seat,seconds){
  const gesture=gestures[action];if(!gesture)return;
  const intensity=(line.acting?.intensity??1)*(action==='present'?.6:1);
  const key=[gesture,intensity,seat,line.duration].join(':');
  let cache=gesturesByLine.get(line);
  if(!cache)gesturesByLine.set(line,cache=new Map());
  if(!cache.has(key))cache.set(key,generateMotion({id:'acting',name:action,gesture,intensity,side:seat?'left':'right',duration:Math.min(3,line.duration)}));
  return sampleMotion(cache.get(key),seconds);
}
function stageGeometry(actor,head){
  // The sprite canvas includes padding below the soles. Match the foot parts
  // to the aligned ankle joints just as RigInstance.draw does in the rest pose.
  const {aligned:{J,torsoRig,rigH},rigs}=actor.resources;
  let bottom=-Infinity;
  for(const side of ['left','right']){
    const slot=side+'_foot';
    const foot=(rigs.get(actor.parts[slot])??torsoRig).parts[slot];
    if(foot?.bounds&&foot.pivot)bottom=Math.max(bottom,J[side+'_ankle'][1]+foot.bounds[3]-foot.pivot[1]-rigH);
  }
  if(!Number.isFinite(bottom))bottom=0;
  const height=bottom-head.y+head.height/2;
  if(!(height>0))return null;
  const scale=390/height;
  return {x:-head.x*scale,y:-bottom*scale,scale,faceY:(head.y-bottom)*scale};
}

export function rigGeometry(episode,seat){
  return prepared.get(episode)?.seats[seat]?.geometry??null;
}

// ---- directed performance helpers -----------------------------------------

const GAZE_KEYWORDS=new Set(['auto','audience','camera','speaker','listener','partner','none']);

// Merge optional metadata: clip < actor emotion < line.acting < line.direction.
function mergeDirection(actor,line,clipMeta){
  const acting=line.acting??{},dir=line.direction?.[actor.id]??{},clip=clipMeta??{};
  const first=(...values)=>values.find(v=>v!==undefined);
  return {
    emotion:first(dir.emotion,acting.emotion,actor.emotion,clip.emotion)??'neutral',
    gaze:first(dir.gaze,acting.gaze,clip.gaze)??'auto',
    listening:first(dir.listening,acting.listening,clip.listening)??'auto',
    footPlant:first(dir.footPlant,acting.footPlant,clip.footPlant),
    handTarget:first(dir.handTarget,acting.handTarget,clip.handTarget),
    blend:first(dir.blend,acting.blend,clip.blend),
    mask:first(dir.mask,acting.mask,clip.mask),
    amplitude:first(dir.amplitude,acting.amplitude,clip.amplitude)??1,
    tempo:first(dir.tempo,acting.tempo,clip.tempo)??1,
  };
}

function scaleDelta(delta,k){
  const out={head_angle:(delta.head_angle??0)*k};
  for(const key of ['left_wrist','right_wrist','left_ankle','right_ankle']){
    const v=delta[key]??[0,0];
    out[key]=[v[0]*k,v[1]*k];
  }
  return out;
}

// Per-limb mask for the authored gesture layer: channels not named by the
// mask are left to the procedural layers untouched.
function applyMaskToDelta(delta,mask){
  if(!mask)return delta;
  const allowed=new Set(expandMask(mask));
  const out={head_angle:allowed.has('head_angle')?(delta.head_angle??0):0};
  for(const key of ['left_wrist','right_wrist','left_ankle','right_ankle']){
    const v=delta[key]??[0,0];
    out[key]=allowed.has(key)?[v[0],v[1]]:[0,0];
  }
  return out;
}

function actorFace(item){
  return itemToWorld(item,0,item.geometry?.faceY??-303);
}
function propPoint(item){
  return propGripWorld(item);
}

// Raw gaze target at a given local line time. `env.world` is the additive
// stage world (actors/props/speakerId); desk-mode callers get peer fallbacks.
function rawGaze(env,at){
  const {item,world,dir,em,talking,speakerActive,progress,seed,text,deskPeer}=env;
  const others=world?world.actors.filter(a=>a.id!==item.id).sort((a,b)=>Math.abs(a.x-item.x)-Math.abs(b.x-item.x)):[];
  const aud=world?{x:640,y:250,id:'audience'}:{x:640,y:205,id:'audience'};
  if(dir.gaze==='none')return null;
  if(dir.gaze==='audience'||dir.gaze==='camera')return aud;
  if(dir.gaze==='speaker'||dir.gaze==='listener'||dir.gaze==='partner'){
    if((dir.gaze==='speaker'||dir.gaze==='listener')&&world?.speakerId&&world.speakerId!==item.id){
      const sp=others.find(a=>a.id===world.speakerId); if(sp)return {...actorFace(sp),id:sp.id};
    }
    if(others.length)return {...actorFace(others[0]),id:others[0].id};
    if(deskPeer)return deskPeer;
    return aud;
  }
  if(GAZE_KEYWORDS.has(dir.gaze)){
    // 'auto'
    if(em.signature==='deadpan'&&!talking)return aud;
    if(talking){
      if(!others.length)return deskPeer??aud;
      // Speakers address the partner after a short audience beat, then return.
      if(progress<.08||progress>.92)return others.length?{...actorFace(others[0]),id:others[0].id}:aud;
      if(/\?\s*$/.test(text??'')){const p=actorFace(others[0]);return {...p,id:others[0].id};}
      const pool=others.slice(0,Math.min(2,others.length));
      const pick=Math.floor(at/2.3+seed*3+progress*.5)%pool.length;
      const p=actorFace(pool[pick]);return {...p,id:pool[pick].id};
    }
    if(speakerActive){
      const rest=restProfile(dir.emotion);
      const glance=rest.glanceAway>0.2 && ((Math.sin(at*2.1+seed*13)+1)/2)<rest.glanceAway;
      if(glance){
        const away=others.find(a=>a.id!==world?.speakerId)??aud;
        return away.id?{...actorFace(away),id:away.id}:away;
      }
      const sp=world?.speakerId?others.find(a=>a.id===world.speakerId):null;
      if(sp)return {...actorFace(sp),id:sp.id};
      if(deskPeer)return deskPeer;
    }
    if(others.length){const p=actorFace(others[0]);return {...p,id:others[0].id};}
    return deskPeer??aud;
  }
  // Explicit actor or prop ID.
  const a=others.find(x=>x.id===dir.gaze),p=world?.props?.find(x=>x.id===dir.gaze);
  if(a)return {...actorFace(a),id:a.id};
  if(p)return {...propPoint(p),id:p.id};
  // Split handoff props change ID at the beat: fall back to the active prop of the scene.
  if(world?.props?.length){ const any=world.props[0]; return {...propPoint(any),id:any.id}; }
  if(deskPeer)return deskPeer;
  return aud;
}

function angleAt(env,at){
  const target=rawGaze(env,at);
  const self=actorFace(env.item);
  let angle=0,down=0,dx=0,dy=0,id=null,worldPos=null;
  if(target){
    dx=target.x-self.x;dy=target.y-self.y;id=target.id;worldPos={x:target.x,y:target.y};
    const rot=((env.item.rotation??0)*Math.PI)/180;
    let lx=dx*Math.cos(rot)+dy*Math.sin(rot),ly=-dx*Math.sin(rot)+dy*Math.cos(rot);
    if(env.item.flip)lx=-lx;
    angle=pclamp(Math.atan2(lx,Math.max(160,Math.abs(ly)*1.3+430))*180/Math.PI*1.3,-24,24);
    down=pclamp(ly/Math.max(160,Math.hypot(lx,ly)),-1,1);
    if(id==='audience'){
      angle+=1.6*Math.sin(at*2*Math.PI*0.17+env.seed*7)+0.7*Math.sin(at*2*Math.PI*0.41+env.seed*3);
      down+=0.08*Math.sin(at*2*Math.PI*0.23+env.seed*5);
    }
  }
  if(env.em.signature==='nervous')angle+=2.4*Math.sin(at*2*Math.PI*0.9+env.seed*11);
  return {angle,down,targetId:id,dx,dy,world:worldPos};
}

// Closed-form smoothed gaze: a 3-tap window blurs target switches without
// any state, and focus eases in over the first third of a second of a line.
function gazeAt(env,seconds){
  const d=env.duration,at=seconds;
  const a=angleAt(env,pclamp(at-.12,0,d)),b=angleAt(env,at),c=angleAt(env,pclamp(at+.12,0,d));
  const ease=smoothstep(-0.02,.32,seconds)*(1-smoothstep(d-.25,d+.05,seconds)*0.85);
  const blend=(key)=>0.25*a[key]+0.5*b[key]+0.25*c[key];
  return {angle:blend('angle')*ease,down:blend('down')*ease,targetId:b.targetId,dx:b.dx,dy:b.dy,world:b.world};
}

function handWindow(cue,progress){
  if(!cue.window)return 1;
  const [a,b]=cue.window,f=Math.min(.08,(b-a)*.35);
  return smoothstep(a,a+f,progress)*(1-smoothstep(b-f,b,progress));
}

function handPoint(actorItem,world,cue){
  const offset=cue.offset??[0,0];
  if(cue.prop!==undefined){
    const p=world?.props?.find(x=>x.id===cue.prop);
    if(!p)return null;
    const g=propGripWorld(p);return {x:g.x+offset[0],y:g.y+offset[1],id:p.id};
  }
  if(cue.actor!==undefined){
    const peer=world?.actors?.find(a=>a.id===cue.actor&&a.id!==actorItem.id);
    if(!peer)return null;
    const anchor=cue.anchor??[120,-200];
    // Anchor on the side facing the partner: placements encode approach
    // direction without mirroring the rig, so facing is derived from relative x.
    const facing=(peer.x>=actorItem.x?1:-1);
    const local=(item,sign)=>itemToWorld(item,(item.flip?-sign:sign)*anchor[0],anchor[1]);
    if(cue.mutual){
      const a=local(actorItem,facing),b=local(peer,-facing);
      return {x:(a.x+b.x)/2+offset[0],y:(a.y+b.y)/2+offset[1],id:peer.id};
    }
    const b=local(peer,-facing);
    return {x:b.x+offset[0],y:b.y+offset[1],id:peer.id};
  }
  if(cue.x!==undefined)return {x:cue.x+offset[0],y:cue.y+offset[1],id:'point'};
  return null;
}

function applyHandTarget(actorItem,world,sk,cue,progress,pose){
  const weight=handWindow(cue,progress);
  if(weight<=0)return null;
  const point=handPoint(actorItem,world,cue);
  if(!point)return null;
  const rigTarget=worldToRig(actorItem,actorItem.geometry,sk.rigW,sk.rigH,point);
  const both=cue.hand==='both',hands=both?['left','right']:[cue.hand??'right'];
  const applied={};
  for(const hand of hands){
    const target=[rigTarget[0]+(both&&hand==='left'?-26*sk.unit:0),rigTarget[1]+(both&&hand==='left'?9*sk.unit:0)];
    pose[hand+'_wrist']=[pose[hand+'_wrist'][0]+(target[0]-pose[hand+'_wrist'][0])*weight,
      pose[hand+'_wrist'][1]+(target[1]-pose[hand+'_wrist'][1])*weight];
    applied[hand]={target,weight};
  }
  return {id:point.id,point,weight,rigTarget,applied};
}

function finishHandInfo(hand,resolved){
  if(!hand)return null;
  const reached={};let error=0;
  for(const [side,info] of Object.entries(hand.applied)){
    const p=resolved.pose[side+'_wrist'];reached[side]=p;
    error=Math.max(error,dist(p,info.target));
  }
  return {...hand,reached,error,clamped:resolved.clamped>0&&error>0.75};
}

// Full performance evaluation for one actor on one line. Returns every layer
// (authored gesture, procedural, gaze, grounding, contacts) plus the clamped
// pose and solved joints so tests can inspect it without a canvas.
function evaluateSeatRaw(episode,seat,line,progress,t,stage,world){
  const spec=stage?stage.actor.rig:episode?.rigs?.[seat];
  if(!spec||!line)return null;
  if(stage&&!stage.geometry)return null;
  const ready=prepared.get(episode)?.seats[seat];
  if(!ready)return null;
  const {actor,head,geometry}=ready;
  // `actor` is the decoded RigInstance; direction/emotion live on the stage actor record.
  const actorDef=stage?.actor??episode.stage?.actors?.[seat]??{id:'actor-'+seat,rig:spec};
  const actorId=actorDef.id??('actor-'+seat);
  const sk=skeletonOf(actor);if(!sk)return null;
  const seconds=progress*line.duration;
  const talking=stage?stage.active&&!line.silent:seat===line.speaker;
  const selected=stage?.selected??(line.clips?.[seat]||'auto');
  const custom=episode.motions?.find(m=>m.id===selected);
  const action=(stage?.active??talking)?line.acting?.action:line.acting?.reaction;
  const seated=/^(sit|sit-down|seated)(?:$|[-_])/i.test(String(selected||'')) || !!(custom && /\bsit/i.test(`${custom.id} ${custom.name||''}`));
  const clip=seated?'sit':custom?'apose':selected!=='auto'?selected:stage?.moving?'walk':talking?'speaking':'idle';
  const dir=mergeDirection(actorDef,line,custom);
  if (clip === 'sit') dir.footPlant = false;
  const em=emotionPreset(dir.emotion);
  const scale=gestureScale(dir.emotion,dir);
  const intensity=(line.acting?.intensity??1)*(action==='present'?.6:1);
  const seed=seedOf(actorId,spec.base,seat,episode.id);
  // 1. Authored gesture layer: personality tempo/amplitude scaling + per-limb mask.
  let delta=null;
  if(custom) delta=sampleMotion(custom,seconds*scale.tempo);
  else if(selected==='auto'){ const g=automatic(line,action,stage?0:seat,seconds*scale.tempo); if(g) delta=g; }
  if(delta) delta=applyMaskToDelta(scaleDelta(delta,scale.amplitude),dir.mask);
  // 2. Draw placement (stage geometry or legacy desk framing).
  let placement;
  if(stage) placement={x:geometry.x,y:geometry.y,scale:geometry.scale,flip:false,time:selected==='auto'?t+seat*.37:seconds};
  else{
    const standing=spec.fullBody;
    const sc=(standing?385/(head.height/2-head.y):Math.min(1,218/head.height))*(spec.scale??1),flip=!!spec.flip;
    placement={x:(seat?860:420)-(flip?-1:1)*head.x*sc,y:standing?525:295-head.y*sc,scale:sc,flip,time:selected==='auto'?t+seat*.37:seconds};
  }
  // Synthetic item frame for desk mode matches actor.draw's translate/flip/scale chain.
  const item=stage??{x:placement.x,y:placement.y,scale:1,rotation:0,flip:placement.flip,geometry:{x:0,y:0,scale:placement.scale},id:'desk-'+seat};
  // 3. Lip sync + deterministic blink schedule.
  let viseme='neutral';
  if(talking){
    let cached=visemes.get(line);
    if(!cached||cached.seat!==seat||cached.text!==line.text||cached.duration!==line.duration){
      cached={seat,text:line.text,duration:line.duration,track:buildVisemeTrack(line.text,line.duration,episode.id+':'+seat)};
      visemes.set(line,cached);
    }
    viseme=visemeAt(cached.track,seconds);
  }
  const speakerActive=stage?!!(world?.speakerId&&world.speakerId!==actorId&&!line.silent):(line.speaker>=0&&line.speaker!==seat);
  const perf=performanceLayers({t,duration:line.duration,text:line.text??'',seed,emotion:dir.emotion,listening:dir.listening,
    talking,speakerActive,unit:sk.unit,ampScale:dir.amplitude,intensity:line.acting?.intensity??1});
  if(perf.blink){
    if(talking){ if(viseme==='neutral') viseme='blink'; else if(viseme!=='talk_blink'&&viseme.startsWith('talk_')) viseme='talk_blink'; }
    else viseme='blink';
  }
  const visPass=talking?viseme:(perf.blink?'blink':'neutral');
  const pose=basePose(actor,{clip,time:placement.time,custom:!!custom,poseDelta:delta??undefined,viseme:visPass,talking});
  if(!pose)return null;
  if (clip === 'sit') pose.torso = [0, 42 * (sk.unit || 1)];
  // 4. Procedural layers + gaze tracking.
  const deskPeer=stage?null:(seat?{x:420,y:250,id:'desk-peer'}:{x:860,y:250,id:'desk-peer'});
  const gaze=gazeAt({item,world:stage?world:null,dir,em,talking,speakerActive,progress,seed,text:line.text??'',deskPeer,duration:line.duration},seconds);
  const layers=perf.layers.slice();
  if(gaze.targetId) layers.push({name:'gaze',mask:['head_angle','head','torso'],offsets:{
    head_angle:gaze.angle*1.35,head:[gaze.angle*0.28,gaze.down*8*sk.unit],torso:[gaze.angle*0.08,0]}});
  // Optional episode-wide restraint for how far heads lean into a look.
  const turn=episode.studio?.headTurn;
  if(Number.isFinite(turn)&&layers.at(-1)?.name==='gaze'){
    const k=pclamp(turn,0,1),o=layers.at(-1).offsets;
    layers[layers.length-1]={...layers.at(-1),offsets:{...o,head_angle:o.head_angle*k,torso:[o.torso[0]*k,o.torso[1]]}};
  }
  const proc=composeLayers(layers);
  for(const key of ['left_wrist','right_wrist','left_ankle','right_ankle']) pose[key]=[pose[key][0]+proc[key][0],pose[key][1]+proc[key][1]];
  pose.torso=[(pose.torso?.[0]??0)+proc.torso[0],(pose.torso?.[1]??0)+proc.torso[1]];
  pose.head=[(pose.head?.[0]??0)+proc.head[0],(pose.head?.[1]??0)+proc.head[1]];
  pose.head_angle=(pose.head_angle??0)+proc.head_angle;
  // 5. Grounding layer: planted feet for stationary gestures; step cycle
  // synchronized to the placement path while walking. Independent of upper body.
  let walk=null,grounded=false;
  if(dir.footPlant!==false){
    grounded=true;
    if(stage?.moving&&stage.place&&geometry) walk=walkFootOffsets(stage.place,stage,geometry,sk,t);
    if(walk?.moving){
      for(const side of ['left','right']){ const rest=sk.J[side+'_ankle']; pose[side+'_ankle']=[rest[0]+walk[side][0],rest[1]+walk[side][1]]; }
      // Anticipation crouch at walk start and follow-through settle at the stop.
      const u=walk.total>0?walk.cumulative/walk.total:0;
      const crouch=(u<0.12?(1-u/0.12)*7:0)+(u>0.88?((u-0.88)/0.12)*5:0);
      pose.torso=[pose.torso[0], (pose.torso[1]??0)+crouch*sk.unit];
    }else{
      const restOff=perf.rest??{};
      for(const side of ['left','right']){
        const rest=sk.J[side+'_ankle'],lift=pclamp(rest[1]-pose[side+'_ankle'][1],0,sk.legLength*0.085);
        const shift=(restOff[side+'_ankle']?.[0]??0);
        pose[side+'_ankle']=[rest[0]+shift,rest[1]-lift];
        const wrist=restOff[side+'_wrist'];
        if(Array.isArray(wrist)&&!talking){
          pose[side+'_wrist']=[pose[side+'_wrist'][0]+wrist[0]*0.55,pose[side+'_wrist'][1]+wrist[1]*0.35];
        }
      }
    }
  }
  // 6. Hand contact targets (prop grip, partner contact, or stage point).
  const progressRaw=pclamp(seconds/line.duration,0,1);
  const hand=dir.handTarget&&stage&&world?applyHandTarget(item,world,sk,dir.handTarget,progressRaw,pose):null;
  const resolved=resolvePose(sk,pose);
  return {ready,actor,actorDef,actorId,head,geometry,sk,item,placement,clip,talking,selected,action,delta,viseme,perf,direction:dir,
    layerNames:layers.map(l=>l.name),emotion:em,gaze,proc,walk:walk?.moving?walk:null,grounded,hand:finishHandInfo(hand,resolved),pose:resolved.pose,resolved,line,seat,seconds};
}

// Crossfade wrapper: the first `blend` seconds of a line ease from the previous
// line's final pose into the new action (0 disables; stage default 0.28 s).
function evaluateSeat(episode,seat,line,progress,t,stage,world){
  const cur=evaluateSeatRaw(episode,seat,line,progress,t,stage,world);
  if(!cur)return null;
  const blendDur=cur.direction.blend??(stage?.28:0);
  const lineT=progress*line.duration;
  const idx=episode.lines?.indexOf(line)??-1;
  if(blendDur>0&&idx>0&&lineT<blendDur&&!stage?.noBlend&&episode.lines.length>1){
    const prevLine=episode.lines[idx-1];
    const lineStart=t-lineT;
    let prevWorld=null,prevStage;
    if(stage&&world){
      const speakerId=prevLine.silent?null:(prevLine.actorId!==undefined?prevLine.actorId:(prevLine.speaker>=0?episode.stage?.actors?.[prevLine.speaker]?.id??null:null));
      prevWorld={...world,speakerId:speakerId&&world.actors.some(a=>a.id===speakerId)?speakerId:null};
      prevStage={...stage,active:prevWorld.speakerId===cur.actorId,
        selected:prevLine.performances?.[cur.actorId]??prevLine.clips?.[seat]??'auto',moving:false,noBlend:true};
    }
    const prev=evaluateSeatRaw(episode,seat,prevLine,1,Math.max(0,lineStart-1e-4),prevStage,prevWorld);
    if(prev){
      const u=smoothstep(0,blendDur,lineT);
      const blended=blendPoses(prev.pose,cur.pose,u);
      blended.head_variant=cur.pose.head_variant;
      const resolved=resolvePose(cur.sk,blended);
      const out={...cur,pose:resolved.pose,resolved,blended:{from:idx-1,u}};
      if(cur.hand)out.hand=finishHandInfo(cur.hand,resolved);
      return out;
    }
  }
  return cur;
}

function drawRigSeatLegacy(ctx,episode,seat,line,progress,t,stage){
  const spec=stage?stage.actor.rig:episode?.rigs?.[seat];
  if(!spec||!line)return false;
  const ready=prepared.get(episode)?.seats[seat];
  if(!ready)return false;
  const {actor,head}=ready;
  const talking=stage?stage.active&&!line.silent:seat===line.speaker,seconds=progress*line.duration;
  const selected=stage?.selected??(line.clips?.[seat]||'auto');
  const custom=episode.motions?.find(m=>m.id===selected);
  const action=(stage?.active??talking)?line.acting?.action:line.acting?.reaction;
  const seated=/^(sit|sit-down|seated)(?:$|[-_])/i.test(String(selected||'')) || !!(custom && /\bsit/i.test(`${custom.id} ${custom.name||''}`));
  const clip=seated?'sit':custom?'apose':selected!=='auto'?selected:stage?.moving?'walk':talking?'speaking':'idle';
  const poseDelta=custom?sampleMotion(custom,seconds):selected==='auto'?automatic(line,action,stage?0:seat,seconds):undefined;
  let viseme;
  if(talking){
    let cached=visemes.get(line);
    if(!cached||cached.seat!==seat||cached.text!==line.text||cached.duration!==line.duration){
      cached={seat,text:line.text,duration:line.duration,track:buildVisemeTrack(line.text,line.duration,episode.id+':'+seat)};
      visemes.set(line,cached);
    }
    viseme=visemeAt(cached.track,seconds);
  }else if(idleBlinkAt(t,spec.base+seat)==='blink')viseme='blink';
  if(stage){
    if(!stage.geometry)return false;
    const {x,y,scale}=stage.geometry;
    actor.draw(ctx,{x,y,scale,time:selected==='auto'?t+seat*.37:seconds,clip,poseDelta,viseme,talking});
    return true;
  }
  const standing=spec.fullBody;
  const scale=(standing?385/(head.height/2-head.y):Math.min(1,218/head.height))*(spec.scale??1),flip=!!spec.flip;
  actor.draw(ctx,{x:(seat?860:420)-(flip?-1:1)*head.x*scale,y:standing?525:295-head.y*scale,scale,flip,
    time:selected==='auto'?t+seat*.37:seconds,clip,poseDelta,viseme,talking});
  return true;
}

export function drawRigSeat(ctx,episode,seat,line,progress,t,stage,world){
  if(!quality)return drawRigSeatLegacy(ctx,episode,seat,line,progress,t,stage);
  const spec=stage?stage.actor.rig:episode?.rigs?.[seat];
  if(!spec||!line)return false;
  const ev=evaluateSeat(episode,seat,line,progress,t,stage,world??stage?.world);
  if(!ev)return false;
  const {actor,placement,pose,resolved,clip}=ev;
  drawActor(ctx,actor,{x:placement.x,y:placement.y,scale:placement.scale,flip:placement.flip,time:placement.time,clip,pose,resolved});
  return true;
}

// Introspection entry used by tests and acceptance scripts: runs the exact
// same evaluation as drawRigSeat without touching a canvas.
export function rigPerformance(episode,seat,line,progress,t,stage,world){
  return evaluateSeat(episode,seat,line,progress,t,stage,world??stage?.world);
}
