import { episode as validateEpisode } from './network.mjs';
import { repairProject } from './schema.mjs';
import { normalizeRig, stockClips } from './motions.mjs';
import { stripMarkup } from './visemes.mjs';
import { transitionTypes } from './tv-timeline.mjs';
import { cameraKeys } from '../public/core/tv-camera.mjs';

const sides = ['left','right'];
const seatScale = .255;
const stageScale = 390 / 1774;
const standIns = ['rigchar_001_average_workwear','rigchar_002_athletic_tailored'];
const seconds = n => Math.round(n * 1000) / 1000;
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const track = (beat,type) => beat.actions.filter(a => a.type === type);

// Studio supplies defaults for these optional TV fields. Don't materialize
// them (or round a high precision scale) unless the editor changed them.
function restoreDefaults(value,original,defaults) {
  if (original) for (const [key,fallback] of Object.entries(defaults)) {
    if (value[key] !== fallback) continue;
    if (original[key] === undefined) delete value[key];
    else value[key] = original[key];
  }
  return value;
}

function rigForActor(actor, cast, diagnostics, staged) {
  if (!cast?.base || cast.kind === 'sprite') {
    diagnostics.push(`${actor.id}: no AssetRizz rig; using a TV presenter.`);
    return null;
  }
  const rig = {base:cast.base};
  if (!staged) rig.flip = !!(actor.flip || cast.flip);
  else {
    if (cast.tvFlip !== undefined) rig.flip = cast.tvFlip;
    if (cast.tvScale !== undefined) rig.scale = cast.tvScale;
  }
  if(cast.fullBody !== undefined) rig.fullBody=cast.fullBody;
  if (!staged && actor.tvSeat && actor.scale !== seatScale) rig.scale = Math.max(.5,Math.min(1.5,actor.scale / seatScale));
  if (!staged && actor.tvSeat && cast.tvSeatDefaults) {
    const {flip,scale,right} = cast.tvSeatDefaults;
    if (flip === undefined && rig.flip === right) delete rig.flip;
    if (scale !== undefined && actor.scale === seatScale*scale) rig.scale = scale;
  }
  for (const field of ['parts','accessories','clothing']) {
    if (!cast[field]) continue;
    const entries = Object.entries(cast[field]).filter(([,item]) => item);
    if (entries.length) rig[field] = Object.fromEntries(entries);
  }
  if (cast.tvStandIn === cast.base && !rig.parts && !rig.accessories && !rig.clothing) return null;
  try { return normalizeRig(rig); }
  catch (error) {
    diagnostics.push(`${actor.id}: ${error.message}; using a TV presenter.`);
    return null;
  }
}

function framing(camera, actors, width) {
  if (!camera) return 'auto';
  if (camera.shot === 'wide') return 'wide';
  const target = actors.findIndex(a => a.id === camera.target);
  if (target >= 0) return sides[target] || 'auto';
  const {x,zoom} = camera.to || {};
  if (!Number.isFinite(x)) return 'auto';
  if (actors.length !== 2 || zoom <= 1 || Math.abs(x - width / 2) < width * .03) return 'wide';
  return Math.abs(x - actors[0].x) <= Math.abs(x - actors[1].x) ? 'left' : 'right';
}

function stageFromScene(scene, project, actors, cast, rigs, diagnostics) {
  const size = project.stage;
  const ids = new Set();
  const members = actors.map((a,i) => {
    let id = a.tvActorId || a.id;
    if (ids.has(id)) {
      id = a.id;
      while (ids.has(id)) id += '_copy';
      diagnostics.push(`${a.id}: duplicate TV identity; assigned ${id}.`);
    }
    ids.add(id);
    const member = {id,name:cast[i],rig:rigs[i]};
    for (const key of ['role','characterId','hidden','emotion']) if (a[key] !== undefined) member[key] = a[key];
    if (!member.rig && a.tvNoRig) delete member.rig;
    return member;
  });
  const placements = actors.flatMap((a,i) => {
    if (a.tvOffstage && a.y < 0) return [];
    const actorId = members[i].id;
    const scale = a.scale * 720 / size.height / stageScale / (rigs[i]?.scale ?? 1);
    const y = a.y === -2000 ? a.tvHiddenY ?? a.y : a.y;
    const p = a.tvPlacement;
    const placement = {actorId,x:a.x*(1280/size.width),y:y*(720/size.height),z:a.z,
      scale:Math.round(scale*1e6)/1e6,flip:!!(a.flip || project.cast[a.cast]?.flip),rotation:a.rotation ?? 0,
      path:a.tvPath,start:a.tvStart,end:a.tvEnd};
    return [restoreDefaults(placement,p,{z:p?.y,rotation:0,flip:rigs[i]?.flip ?? false,
      scale:Math.round((p?.scale ?? 1)*1e6)/1e6})];
  });
  const props = scene.props.filter(p => p.tvKind).map(p => {
    const prop = {...p,id:p.tvPropId ?? p.id,kind:p.tvKind};
    if (prop.ownerId && !ids.has(prop.ownerId)) {
      diagnostics.push(`${prop.id}: detached unselected owner ${prop.ownerId}.`);
      delete prop.ownerId;
    }
    return restoreDefaults(prop,p.tvDefaults,{z:5,scale:1,rotation:0});
  });
  diagnostics.push(`Stage: ${actors.length} actors, ${placements.length} placements, ${props.length} TV props. Studio sprite props, audio and effects are not played on TV.`);
  return {version:1,actors:members,scenes:[{id:scene.tvSceneId || scene.id,name:scene.name,
    location:scene.tvLocation || 'studio',lighting:scene.tvLighting,backdrop:scene.tvBackdrop,placements,props}]};
}

function convertScene(project,scene,{actorIds,stage:useStage},diagnostics) {
  const actors = actorIds?.map(key => scene.actors.find(a => a.id === key)) ?? scene.actors;
  const staged = useStage ?? (actors.length !== 2 || !!scene.tvSceneId || (!actorIds && !actors.every(a=>a.tvSeat)));
  if ((!staged && actors.length !== 2) || !actors.every(Boolean) || new Set(actors).size !== actors.length)
    throw new Error('Choose different actors in this scene. Legacy seats require two.');
  const cast = actors.map(a => project.cast[a.cast]?.label || a.cast || a.id);
  const rigs = actors.map(a => rigForActor(a,project.cast[a.cast],diagnostics,staged));
  const stage = staged ? stageFromScene(scene,project,actors,cast,rigs,diagnostics) : undefined;
  if (stage && scene.tvPlacementOrder && same(scene.actors,actors)) {
    sortById(stage.scenes[0].placements,scene.tvPlacementOrder,'actorId');
  }
  const motions = scene.motions;
  const clipIds = new Set([...stockClips,...(motions || []).map(m => m.id)]);
  if (!stage) diagnostics.push('TV uses fixed seats and its own set. Props, audio, effects and blocking are omitted. Camera moves become simple shots; clips restart at each line.');
  const lines = [], links = [];
  let clock = 0, end = 0, camera;
  for (const beat of scene.beats) {
    const actions = [...beat.actions].sort((a,b) => a.start - b.start);
    const cameras = actions.filter(a => a.type === 'camera');
    const dialogue = actions.filter(a => {
      if (a.type !== 'dialogue') return false;
      if (!stage || !a.speaker || actors.some(actor => actor.id === a.speaker)) return true;
      diagnostics.push(`${a.id}: skipped unselected speaker ${a.speaker}.`);
      return false;
    });
    if ((stage || beat.tvSilent) && !dialogue.length) {
      diagnostics.push(`${beat.id}: silent hold.`);
      dialogue.push({id:beat.id,start:0,duration:beat.duration,silent:true,text:beat.tvSilent?.text || '',
        speaker:beat.tvSilent?.speaker});
    }
    let anchor;
    for (const d of dialogue) {
      const speaker = actors.findIndex(a => a.id === d.speaker);
      if (speaker < 0 && !stage && !(beat.tvLine && !d.speaker)) {
        diagnostics.push(`${d.id}: skipped unselected speaker ${d.speaker || '(none)'}.`);
        continue;
      }
      const original = beat.tvLine && (d.id === beat.tvLine.actionId) ? beat.tvLine : null;
      const text = original?.line.text === d.text ? d.text : stripMarkup(d.text).trim();
      if (!text && !d.silent) { diagnostics.push(`${d.id}: skipped empty dialogue.`); continue; }
      if (text.length > 240) throw new Error(`${d.id}: split dialogue longer than 240 characters in Studio.`);
      if (text !== d.text) diagnostics.push(`${d.id}: removed markup or outer whitespace.`);
      const duration = Math.max(1,Math.min(30,d.duration));
      if (duration !== d.duration) diagnostics.push(`${d.id}: adjusted ${d.duration}s to ${duration}s.`);
      const start = clock + d.start;
      const overlap = stage && !original && anchor && start < anchor.end;
      if (overlap) diagnostics.push(`${d.id}: retained overlap as parallel dialogue.`);
      else {
        if (seconds(start-end)) diagnostics.push(`${d.id}: ${seconds(Math.abs(start-end))}s ${start>end?'gap removed':'overlap serialized'}.`);
        end = start + d.duration;
        if (!original?.line.parallel) anchor = {start,end,actionId:d.id};
      }
      const current = cameras.filter(c => c.start <= d.start).at(-1) || camera;
      const shot = framing(current, actors, project.stage.width);
      const clips = actors.map(actor => {
        let clip = 'auto';
        for (const a of actions) {
          if (a.type !== 'motion' || a.target !== actor.id || !a.clip || a.start >= d.start+d.duration ||
            a.start+(a.duration || beat.duration) <= d.start) continue;
          if (!clipIds.has(a.clip)) diagnostics.push(`${a.id}: skipped unknown clip ${a.clip}.`);
          else clip = a.clip;
        }
        return clip;
      });
      const line = {speaker,text,duration,shot};
      if (d.silent) line.silent = true;
      if (stage) {
        line.actorId = stage.actors[speaker]?.id ?? null;
        line.sceneId = stage.scenes[0].id;
        const target = actors.findIndex(a => a.id === current?.target);
        if (target >= 0 && shot !== 'wide') line.focus = [stage.actors[target].id];
        if (clips.some(c => c !== 'auto')) line.performances = Object.fromEntries(stage.actors
          .map((a,i) => [a.id,clips[i]]).filter(([,clip]) => clip !== 'auto'));
      }
      if (clips.some(c => c !== 'auto')) line.clips = clips;
      const gesture = index => clips[index] === 'wave' ? 'wave' : 'auto';
      const action = gesture(speaker), reaction = gesture(1-speaker);
      if (!stage && (action !== 'auto' || reaction !== 'auto')) line.acting = {action,reaction};
      if (original && staged === !!original.line.sceneId) {
        const old = original.line;
        const unchangedCast = same(actors.map(a=>a.id),original.actors);
        if (old.audio && old.text === text && old.speaker === speaker && unchangedCast) line.audio = old.audio;
        else if (old.audio) diagnostics.push(`${d.id}: discarded stale voice audio after dialogue or cast edit.`);
        if (old.silent === false) line.silent = false;
        if (stage && old.direction) line.direction = Object.fromEntries(Object.entries(old.direction)
          .filter(([key]) => stage.actors.some(a=>a.id===key)));
        if (unchangedCast && same(cameras,original.cameras)) {
          const targets = new Set([...(stage?.actors || []),...(stage?.scenes[0].props || [])].map(a=>a.id));
          Object.assign(line,{shot:old.shot,camera:old.camera,focus:old.focus?.filter(k=>targets.has(k)),zoom:old.zoom});
        }
        if (unchangedCast && same(track(beat,'motion'),original.motion)) {
          Object.assign(line,{acting:old.acting,clips:old.clips,performances:old.performances});
        }
      }
      links.push({actionId:d.id,index:original?.index,parallel:original?.line.parallel,
        overlap:overlap ? {actionId:anchor.actionId,at:seconds(start-anchor.start)} : undefined});
      lines.push(line);
    }
    camera = cameras.at(-1) || camera;
    clock += beat.duration;
  }
  if (!lines.length) throw new Error('No spoken text from the selected actors in this scene.');
  if (seconds(clock-end)>0) diagnostics.push(`Removed ${seconds(clock-end)}s trailing hold.`);
  return {cast,stage,lines,motions,rigs:rigs.some(Boolean) || project.tv?.bridge?.hasRigs ? rigs : undefined,links};
}

function sortById(items,order,key='id') {
  const indexes = new Map(order.map((id,i)=>[id,i]));
  items.sort((a,b)=>(indexes.get(a[key]) ?? order.length) - (indexes.get(b[key]) ?? order.length));
}

// An explicit scene selection stays a single-scene export. Omit sceneId to
// reassemble all runs of an imported TV stage, including A -> B -> A cuts.
export function studioToEpisode(input, options = {}) {
  const {project,warnings:diagnostics} = repairProject(input);
  const tv = project.tv?.bridge;
  const {sceneId,id,title,kind=tv?.kind ?? 'talk'} = options;
  const scenes = project.scenes.filter(s => sceneId === undefined || s.id === sceneId);
  if (!scenes.length) throw new Error('Choose a saved scene.');
  const parts = scenes.map(s => convertScene(project,s,options,diagnostics));
  const {cast,stage,motions,rigs} = parts[0];
  for (const part of parts.slice(1)) {
    if (!stage || !same(stage.actors,part.stage?.actors) || !same(motions,part.motions))
      throw Error('Scenes have different casts or motions. Choose a single saved scene.');
    const set = part.stage.scenes[0];
    const previous = stage.scenes.find(s=>s.id===set.id);
    if (!previous) stage.scenes.push(set);
    else if (!same(previous,set)) throw Error(`Conflicting edits to repeated scene ${set.id}. Choose one scene.`);
  }
  const lines = parts.flatMap(p=>p.lines), links = parts.flatMap(p=>p.links);
  const anchors = new Map();
  const actionIndexes = new Map(links.map((link,i)=>[link.actionId,i]));
  links.forEach(({index,parallel,overlap},i)=>{
    if (overlap) lines[i].parallel = {after:actionIndexes.get(overlap.actionId),at:overlap.at};
    else if (stage && parallel) {
      const after = anchors.get(parallel.after);
      if (after !== undefined) lines[i].parallel = {...parallel,after};
      else diagnostics.push(`Line ${i+1}: missing parallel anchor; serialized.`);
    } else if (index !== undefined) anchors.set(index,i);
  });
  const carry = {...tv?.metadata};
  if (tv && (links.length !== tv.count || links.some((link,i)=>link.index!==i))) {
    for (const field of ['decisions','soundCues','markers','cues']) if (carry[field]) {
      diagnostics.push(`Changed timeline: omitted episode-wide ${field}.`);
      delete carry[field];
    }
  }
  if (stage) {
    const transitions = new Map();
    for (const s of scenes) {
      if (!s.transitionIn) continue;
      const {type,duration} = s.transitionIn, sceneId = s.tvSceneId ?? s.id;
      if (!transitionTypes.includes(type) || duration > 30) {
        diagnostics.push(`${s.id}: unsupported Studio transition omitted from TV.`);
        continue;
      }
      const transition = {sceneId,type,duration};
      if (transitions.has(sceneId) && !same(transitions.get(sceneId),transition))
        throw Error(`Conflicting transitions for repeated scene ${sceneId}. Choose one scene.`);
      transitions.set(sceneId,transition);
    }
    if (tv?.sceneOrder && sceneId === undefined && !options.actorIds) {
      stage.scenes.push(...tv.unusedScenes);
      sortById(stage.scenes,tv.sceneOrder);
      for (const t of tv.unusedTransitions) transitions.set(t.sceneId,t);
    }
    if (transitions.size || tv?.transitionOrder) {
      carry.transitions = [...transitions.values()];
      if (tv?.transitionOrder) sortById(carry.transitions,tv.transitionOrder,'sceneId');
    }
  }
  const episode = validateEpisode({...carry,id,title:title ?? project.title,kind,cast,stage,lines,motions,rigs});
  // A selection must never smuggle other scenes or excluded actors into a copy.
  if (!tv && scenes.length === 1 && (!options.actorIds || options.actorIds.length === scenes[0].actors.length)) {
    const scene = scenes[0];
    const subset = {...project,scenes,cast:Object.fromEntries(scene.actors.map(a=>[a.cast,project.cast[a.cast]])),
      audio:project.scenes.length === 1 ? project.audio : []};
    episode.studio = {version:1,bridge:{project:subset,actorIds:options.actorIds,actions:links.map(l=>l.actionId)}};
    diagnostics.push('Studio-only tracks retained for return to Studio. TV plays the converted lines.');
  }
  return {episode,diagnostics};
}

function cameraActions(line, shot, prefix) {
  const keys = line.camera ? cameraKeys(line) : cameraKeys({...line,camera:{framing:shot}}).slice(0,1);
  return keys.map(({at,x,y,zoom},i) => {
    const hold = line.camera?.easing === 'hold';
    const start = i ? (hold ? at : keys[i-1].at)*line.duration : 0;
    // Studio treats zero duration as the whole beat. Approximate a cut in 1ms.
    return {type:'camera',id:`${prefix}_cam${i}`,move:i?'pan':'static',start,
      duration:i && !hold ? at*line.duration-start : .001,
      ease:line.camera?.easing === 'linear' ? 'linear' : 'easeInOutCubic',to:{x,y,zoom}};
  });
}

function studioScene(episode, set, sequence, cast, used, diagnostics) {
  const scene = {id:sequence ? `scene_tv_${sequence+1}` : 'scene_tv',name:set?.name ?? episode.title,
    beats:[],motions:episode.motions};
  if (set) {
    Object.assign(scene,{tvSceneId:set.id,tvLocation:set.location,tvLighting:set.lighting,tvBackdrop:set.backdrop,
      tvPlacementOrder:set.placements.map(p=>p.actorId)});
    const transition = episode.transitions?.find(t=>t.sceneId===set.id);
    if (transition) scene.transitionIn = {...transition};
    scene.props = set.props.map((p,i)=>{
      let id = `prop_tv_${sequence}_${i}`;
      while (used.has(id)) id += '_';
      used.add(id);
      return {...p,id,tvPropId:p.id,tvKind:p.kind,tvDefaults:{z:p.z,scale:p.scale,rotation:p.rotation}};
    });
    if (set.placements.some(p => p.path?.length || p.start || p.end != null || p.rotation))
      diagnostics.push(`${set.name}: Studio renders static initial positions without rotation or appearance timing.`);
  }
  scene.actors = episode.cast.map((label,i) => {
    const member = episode.stage?.actors[i];
    const key = member ? `performer_${i+1}` : sides[i];
    const fallback = standIns[i % standIns.length];
    const {flip,scale,...appearance} = episode.rigs?.[i] || {base:fallback,tvStandIn:fallback};
    cast[key] = {kind:'rig',source:'assetrizz-rigs',label,accessories:{},...appearance};
    if (!member) {
      cast[key].tvSeatDefaults = {flip,scale,right:!!i};
      return {id:`actor_${key}`,cast:key,x:i?860:420,y:665,scale:seatScale*(scale ?? 1),flip:flip ?? !!i,tvSeat:true};
    }
    if (flip !== undefined) cast[key].tvFlip = flip;
    if (scale !== undefined) cast[key].tvScale = scale;
    const p = set.placements.find(p => p.actorId === member.id);
    let id = member.id;
    if (used.has(id) || /^(beat_|scene_tv)/.test(id)) {
      id = `actor_${sequence+1}_${i+1}`;
      while (used.has(id)) id += '_';
    }
    used.add(id);
    const {role,characterId,hidden,emotion} = member;
    const actor = {id,cast:key,tvActorId:member.id,role,characterId,hidden,emotion,tvNoRig:member.rig===undefined,
      tvPath:p?.path,tvStart:p?.start,tvEnd:p?.end,tvPlacement:p && {y:p.y,z:p.z,flip:p.flip,scale:p.scale,rotation:p.rotation},
      x:p?.x ?? 640,y:p?.y ?? -2000,z:p?.z ?? p?.y,rotation:p?.rotation,
      scale:stageScale*(p?.scale ?? 1)*(scale ?? 1),flip:p?.flip ?? flip ?? false};
    if (!p) actor.tvOffstage = true;
    if (hidden && p) {
      actor.tvHiddenY = actor.y;
      actor.y = -2000;
    }
    return actor;
  });
  return scene;
}

// Re-project before restoring Studio-only tracks: TV edits must never be
// overwritten by an old snapshot. Dialogue text can be merged by action ID.
function restoreStudio(episode,id,title) {
  const saved = episode.studio.bridge;
  const {project} = repairProject(saved.project);
  const {episode:baseline} = studioToEpisode(project,{id:episode.id,title:episode.title,kind:episode.kind,
    actorIds:saved.actorIds,stage:!!episode.stage});
  const compare = ({studio,lines,...rest})=>({...rest,lines:lines.map(({text,...line})=>line)});
  if (!same(compare(baseline),compare(episode))) return;
  const actions = new Map(project.scenes.flatMap(s=>s.beats.flatMap(b=>b.actions.map(a=>[a.id,a]))));
  for (const [i,line] of episode.lines.entries()) {
    if (line.text === baseline.lines[i].text) continue;
    const action = actions.get(baseline.studio.bridge.actions[i]);
    if (action?.type !== 'dialogue') return;
    action.text = line.text;
  }
  const result = repairProject({...project,id,title:title ?? episode.title});
  return {project:result.project,diagnostics:['Restored Studio tracks with current TV dialogue.',...result.warnings]};
}

export function episodeToStudio(input, {id='short_tv',title,shotPlan} = {}) {
  if (!/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(id)) throw new Error('Invalid project ID.');
  const episode = validateEpisode(input);
  const shots = shotPlan?.(episode);
  const diagnostics = [];
  if (episode.studio?.bridge?.project) {
    try {
      const restored = restoreStudio(episode,id,title);
      if (restored) return restored;
    } catch (error) { diagnostics.push(`Invalid Studio snapshot: ${error.message}`); }
    diagnostics.push('TV tracks changed; rebuilt from TV instead of restoring stale Studio tracks.');
    delete episode.studio;
  }
  diagnostics.push('TV artwork, props, graphics, editorial metadata and audio are retained as data. Camera cuts, focus and easing are approximations.');
  if (episode.lines.some(l=>l.parallel)) diagnostics.push('Parallel timing retained for TV; Studio previews the beats sequentially.');
  if (!shots && episode.lines.some(l => l.shot === 'auto' && !l.camera)) diagnostics.push('Automatic shots default to the speaker.');
  const cast = {}, scenes = [], used = new Set([id]);
  episode.lines.forEach((line,i) => {
    const set = episode.stage?.scenes.find(s => s.id === line.sceneId) ?? episode.stage?.scenes[0];
    if (!scenes.length || scenes.at(-1).tvSceneId !== set?.id)
      scenes.push(studioScene(episode,set,scenes.length,cast,used,diagnostics));
    const {actors,beats} = scenes.at(-1);
    const prefix = `beat_${i+1}`;
    const shot = shots?.[i] ?? (line.shot === 'auto' && !set ? sides[line.speaker] ?? 'wide' : line.shot);
    const actions = cameraActions(line,shot,prefix);
    const focus = actors.find(a => line.focus?.includes(a.tvActorId)) ?? actors[line.speaker];
    if (set && !line.camera && focus && focus.y >= 0 && (line.focus?.length || shot !== 'wide')) {
      actions[0].to = {x:focus.x,y:focus.y-focus.scale*1200,zoom:line.zoom ?? 1.6};
      actions[0].target = focus.id;
    }
    const dialogue = {speaker:actors[line.speaker]?.id ?? null,text:line.text};
    if (!line.silent) actions.unshift({id:`${prefix}_text`,type:'dialogue',...dialogue,start:0,duration:line.duration});
    const {action='auto',reaction='auto',intensity=1} = line.acting || {};
    if (intensity !== 1) diagnostics.push(`Line ${i+1}: gesture intensity is on/off in Studio.`);
    for (const index of actors.keys()) {
      const pose = index === line.speaker ? action : reaction;
      let clip = line.clips?.[index] || 'auto';
      if (clip === 'auto' && pose === 'wave' && intensity) clip = 'wave';
      if (clip !== 'auto') actions.push({id:`${prefix}_clip${index}`,type:'motion',
        target:actors[index].id,clip,localClip:true,start:0,duration:line.duration});
      else if (!['auto','wave'].includes(pose)) diagnostics.push(`Line ${i+1}: no Studio clip for ${pose}.`);
    }
    const tvLine = {index:i,line,actionId:line.silent ? prefix : `${prefix}_text`,actors:actors.map(a=>a.id),
      cameras:structuredClone(actions.filter(a=>a.type==='camera')),motion:structuredClone(actions.filter(a=>a.type==='motion'))};
    beats.push({id:prefix,duration:line.duration,durationLocked:true,actions,tvLine,...(line.silent ? {tvSilent:dialogue} : {})});
  });
  const standInCount = Object.values(cast).filter(a => a.tvStandIn).length;
  diagnostics.unshift(`${episode.cast.length} actors (${standInCount} stand-ins), ${scenes.length} Studio scenes. Hidden and absent actors are parked above the frame.`);
  const {id:sourceId,title:sourceTitle,kind,lines,stage,cast:labels,rigs,motions,transitions,...metadata} = episode;
  const active = new Set(scenes.map(s=>s.tvSceneId));
  const tv = {version:1,bridge:{kind,count:lines.length,metadata,hasRigs:!!rigs,
    sceneOrder:stage?.scenes.map(s=>s.id),unusedScenes:stage?.scenes.filter(s=>!active.has(s.id)),
    transitionOrder:transitions?.map(t=>t.sceneId),unusedTransitions:(transitions || []).filter(t=>!active.has(t.sceneId))}};
  const {project,warnings} = repairProject({id,title:title ?? episode.title,cast,tv,
    stage:{aspect:'16:9',width:1280,height:720},scenes});
  return {project,diagnostics:[...diagnostics,...warnings]};
}
