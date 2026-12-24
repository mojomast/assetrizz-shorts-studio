import {normalizeRig} from './motions.mjs';
import {normalizeDirection,normalizeEmotion} from './performance.mjs';
import {locations,propKinds} from './scenery-vocabulary.mjs';
import {normalizeVectorArt} from './vector-art.mjs';

function check(ok,message){if(!ok)throw Error('Stage: '+message)}
function vectorArt(value,label){
  try{return normalizeVectorArt(value)}
  catch(error){check(false,`invalid ${label}: ${error?.message??error}`)}
}
function id(value){
  check(typeof value==='string'&&/^[\w-][\w.-]{0,127}$/.test(value)&&!Object.hasOwn(Object.prototype,value),'invalid identifier');
  return value;
}
function name(value,max=100){check(typeof value==='string'&&value.trim()&&value.length<=max,'invalid name');return value.trim()}
function number(value,min=-100000,max=100000){check(Number.isFinite(value)&&value>=min&&value<=max,`expected ${min} to ${max}`);return value}
function list(value,limit=4096){check(Array.isArray(value)&&value.length<=limit,`expected array within ${limit} item processing budget`);return value}
function unique(ids,key){check(!ids.has(id(key)),`duplicate ${key}`);ids.add(key);return key}
function flags(source,target,...keys){
  for(const key of keys)if(source[key]!==undefined){check(typeof source[key]==='boolean',`invalid ${key}`);target[key]=source[key]}
}
function xy(item){
  const result={x:number(item.x),y:number(item.y)};
  if(item.scale!==undefined)result.scale=number(item.scale,.01,20);
  return result;
}
function transform(item){
  const result=xy(item);
  for(const key of ['z','rotation'])if(item[key]!==undefined)result[key]=number(item[key]);
  if(item.start!==undefined)result.start=number(item.start,0);
  if(item.end!==undefined){result.end=number(item.end,0);check(result.end>(result.start??0),'empty active range')}
  if(item.path!==undefined){
    let last=-1;
    result.path=list(item.path).map(key=>{
      const at=number(key.at,0);
      check(at>last,'path times must increase');last=at;
      const out={at,...xy(key)};
      flags(key,out,'flip');
      return out;
    });
  }
  flags(item,result,'flip');
  return result;
}

export function position(item,t){
  if(t<(item.start??0)||t>=(item.end??Infinity))return null;
  if(!item.path?.length)return item;
  let {x,y,scale=1,start:at=0,flip=item.flip}=item;
  for(const key of item.path){
    if(t<key.at){
      const raw=Math.max(0,Math.min(1,(t-at)/Math.max(1e-6,key.at-at)));
      const u=raw*raw*(3-2*raw);
      const dx=key.x-x;
      const autoFlip=key.flip!==undefined?key.flip:(Math.abs(dx)>4?(dx<0):flip);
      return {...item,x:x+dx*u,y:y+(key.y-y)*u,scale:scale+((key.scale??scale)-scale)*u,flip:autoFlip};
    }
    if(key.flip!==undefined)flip=key.flip;
    else if(Math.abs(key.x-x)>4)flip=(key.x-x)<0;
    ({x,y,at,scale=scale}=key);
  }
  return {...item,x,y,scale,flip};
}

export function normalizeStage(stage){
  check(stage?.version===1,'unsupported version');
  const actorIds=new Set(),sceneIds=new Set();
  const actors=list(stage.actors).map(actor=>{
    const clean={id:unique(actorIds,actor.id),name:name(actor.name,48)};
    if(actor.rig!==undefined)clean.rig=normalizeRig(actor.rig);
    if(actor.characterId!==undefined)clean.characterId=id(actor.characterId);
    if(actor.role!==undefined)clean.role=name(actor.role);
    if(actor.emotion!==undefined)clean.emotion=normalizeEmotion(actor.emotion);
    flags(actor,clean,'hidden');
    return clean;
  });
  const scenes=list(stage.scenes).map(scene=>{
    const clean={id:unique(sceneIds,scene.id),name:name(scene.name),location:id(scene.location)};
    if(scene.cast!==undefined){clean.cast=list(scene.cast).map(a=>{check(actorIds.has(a),`unknown scene.cast actor ${a}`);return a;});}
    check(locations.includes(clean.location),`unknown location ${clean.location}`);
    if(scene.lighting!==undefined){check(['day','dusk','night'].includes(scene.lighting),'unknown lighting');clean.lighting=scene.lighting;}
    if(scene.backdrop!==undefined)clean.backdrop=vectorArt(scene.backdrop,'scene backdrop');
    const local=new Set();
    clean.placements=list(scene.placements??[]).map(p=>{
      check(actorIds.has(p.actorId),`unknown actor ${p.actorId}`);
      return {actorId:unique(local,p.actorId),...transform(p)};
    });
    clean.props=list(scene.props??[]).map(p=>{
      check(!actorIds.has(p.id),'prop and actor share an identifier');
      const prop={id:unique(local,p.id),kind:id(p.kind),...transform(p)};
      check(propKinds.includes(prop.kind),`unknown prop kind ${prop.kind}`);
      if(p.color!==undefined){check(/^#[\da-f]{6}$/i.test(p.color),'invalid color');prop.color=p.color}
      if(p.label!==undefined)prop.label=p.label===''?'':name(p.label);
      if(p.ownerId!=null){check(actorIds.has(p.ownerId),'missing prop owner');prop.ownerId=p.ownerId}
      if(prop.kind==='vector'){
        check(p.art!==undefined,'vector prop requires art');
        prop.art=vectorArt(p.art,`vector prop ${prop.id} art`);
      }
      return prop;
    });
    return clean;
  });
  check(scenes.length,'at least one scene is required');
  return {version:1,actors,scenes};
}

// Legacy editors can still address speakers by index. Once migrated, object
// identity travels with the actor even when an editor reorders the cast.
export function syncStage(ep){
  if(!ep.stage)return ep;
  const {actors,scenes}=ep.stage;
  const indexes=new Map(actors.map((a,i)=>[a.id,i]));
  ep.cast=actors.map(a=>a.name);
  ep.rigs=actors.map(a=>a.rig??null);
  for(const line of ep.lines){
    if(line.actorId===undefined){
      check(line.speaker==null||line.speaker===-1||Number.isInteger(line.speaker)&&actors[line.speaker],'invalid speaker');
      line.actorId=actors[line.speaker]?.id??null;
    }
    check(line.actorId===null||indexes.has(line.actorId),`unknown speaker ${line.actorId}`);
    line.speaker=indexes.get(line.actorId)??-1;
    line.sceneId??=scenes[0].id;
    if(line.performances===undefined&&line.clips!==undefined){
      check(Array.isArray(line.clips)&&line.clips.length===actors.length,'clip count must match cast');
      line.performances=Object.fromEntries(actors.map((a,i)=>[a.id,line.clips[i]]));
    }
    if(line.performances!==undefined){
      check(line.performances&&typeof line.performances==='object'&&!Array.isArray(line.performances),'invalid performances');
      for(const key of Object.keys(line.performances))check(indexes.has(key),`unknown performer ${key}`);
      line.clips=actors.map(a=>line.performances[a.id]??'auto');
    }
  }
  return ep;
}

export function absorbStage(ep){
  if(!ep.stage)return ep;
  const {actors}=ep.stage;
  check(actors.length===ep.cast.length,'add or remove actors in the stage editor');
  actors.forEach((a,i)=>{a.name=ep.cast[i];a.rig=ep.rigs?.[i]??null});
  for(const line of ep.lines){
    line.actorId=actors[line.speaker]?.id??null;
    if(line.clips)line.performances=Object.fromEntries(actors.flatMap((a,i)=>{
      const clip=line.clips[i]??'auto';
      return clip==='auto'&&!Object.hasOwn(line.performances??{},a.id)?[]:[[a.id,clip]];
    }));
    else delete line.performances;
  }
  return syncStage(ep);
}

export function toStage(input){
  const ep=structuredClone(input);
  if(!ep.stage){
    const actors=list(ep.cast).map((name,i)=>({id:`actor-${i+1}`,name,rig:ep.rigs?.[i]??null}));
    const cols=Math.max(1,Math.min(actors.length,Math.ceil(Math.sqrt(actors.length*2.5))));
    const rows=Math.ceil(actors.length/cols);
    const placements=actors.map(({id},i)=>({actorId:id,x:1280*((i%cols)+1)/(cols+1),
      y:570-260*(rows-1-Math.floor(i/cols))/Math.max(1,rows-1),scale:Math.min(1,5/cols)}));
    ep.stage={version:1,actors,scenes:[{id:'main',name:'Main stage',location:'studio',placements,props:[]}]};
  }
  return syncStage(ep);
}

export function stageFields(line,stage){
  const out={};
  flags(line,out,'silent');
  if(!stage)return out;
  const scene=stage.scenes.find(s=>s.id===line.sceneId);
  check(scene,'unknown scene');
  out.sceneId=scene.id;out.actorId=line.actorId;
  if(line.performances)out.performances={...line.performances};
  // Optional per-actor direction cues: {actorId: {emotion, gaze, listening,
  // footPlant, handTarget, blend, mask, amplitude, tempo}}. Unknown actors and
  // malformed cues are rejected before rendering.
  if(line.direction!==undefined){
    const actors=new Set(stage.actors.map(a=>a.id));
    check(line.direction&&typeof line.direction==='object'&&!Array.isArray(line.direction),'invalid direction');
    out.direction={};
    for(const [actorId,cue] of Object.entries(line.direction)){
      check(actors.has(actorId),`unknown direction actor ${actorId}`);
      out.direction[actorId]=normalizeDirection(cue);
    }
  }
  if(line.focus!==undefined){
    const targets=new Set([...stage.actors.map(a=>a.id),...scene.props.map(p=>p.id)]);
    out.focus=list(line.focus).map(key=>{check(targets.has(key),`unknown camera target ${key}`);return key});
  }
  if(line.zoom!==undefined)out.zoom=number(line.zoom,.5,5);
  return out;
}

export function resourcePins(items){
  const keys=new Set();
  return list(items).map(item=>{
    const key=id(item.id),version=id(item.version);
    check(/^\d+\.\d+\.\d+$/.test(version),'pin must specify an exact published version');
    check(!keys.has(`${key}@${version}`),'duplicate resource pin');keys.add(`${key}@${version}`);
    return {id:key,version};
  });
}
