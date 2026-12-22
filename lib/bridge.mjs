import { episode as validateEpisode } from './network.mjs';
import { repairProject } from './schema.mjs';
import { normalizeRig, stockClips } from './motions.mjs';
import { stripMarkup } from './visemes.mjs';
import { cameraKeys } from '../public/core/tv-camera.mjs';

const sides = ['left','right'];
const seatScale = .255;
const stageScale = 390 / 1774;
const standIns = ['rigchar_001_average_workwear','rigchar_002_athletic_tailored'];
const seconds = n => Math.round(n * 1000) / 1000;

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
  if(cast.fullBody)rig.fullBody=true;
  if (!staged && actor.tvSeat && actor.scale !== seatScale) rig.scale = Math.max(.5,Math.min(1.5,actor.scale / seatScale));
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
    for (const key of ['role','characterId','hidden']) if (a[key] !== undefined) member[key] = a[key];
    return member;
  });
  const placements = actors.flatMap((a,i) => {
    if (a.tvOffstage && a.y < 0) return [];
    const actorId = members[i].id;
    const scale = a.scale * 720 / size.height / stageScale / (rigs[i]?.scale ?? 1);
    const y = a.y === -2000 ? a.tvHiddenY ?? a.y : a.y;
    return [{actorId,x:a.x*1280/size.width,y:y*720/size.height,z:a.z,
      scale:Math.round(scale*1e6)/1e6,flip:!!(a.flip || project.cast[a.cast]?.flip),rotation:a.rotation ?? 0}];
  });
  diagnostics.push(`Stage: ${actors.length} actors, ${placements.length} placements. Static blocking only. Props, audio and effects omitted. Camera moves become simple shots; clips restart at each line.`);
  return {version:1,actors:members,scenes:[{id:scene.tvSceneId || scene.id,name:scene.name,
    location:scene.tvLocation || 'studio',lighting:scene.tvLighting || 'day',placements,props:[]}]};
}

export function studioToEpisode(input, {sceneId, actorIds, id, title, kind='talk', stage:useStage} = {}) {
  const {project,warnings:diagnostics} = repairProject(input);
  const scene = project.scenes.find(s => s.id === sceneId);
  if (!scene) throw new Error('Choose a saved scene.');
  const actors = actorIds?.map(key => scene.actors.find(a => a.id === key)) ?? scene.actors;
  const staged = useStage ?? (!actorIds || actors.length !== 2 || !!scene.tvSceneId);
  if ((!staged && actors.length !== 2) || !actors.every(Boolean) || new Set(actors).size !== actors.length)
    throw new Error('Choose different actors in this scene. Legacy seats require two.');
  const cast = actors.map(a => project.cast[a.cast]?.label || a.cast || a.id);
  const rigs = actors.map(a => rigForActor(a,project.cast[a.cast],diagnostics,staged));
  const stage = staged ? stageFromScene(scene,project,actors,cast,rigs,diagnostics) : undefined;
  const motions = scene.motions;
  const clipIds = new Set([...stockClips,...(motions || []).map(m => m.id)]);
  if (!stage) diagnostics.push('TV uses fixed seats and its own set. Props, audio, effects and blocking are omitted. Camera moves become simple shots; clips restart at each line.');
  const lines = [];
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
    if (stage && !dialogue.length) {
      diagnostics.push(`${beat.id}: silent hold.`);
      dialogue.push({id:beat.id,start:0,duration:beat.duration,silent:true,text:beat.tvSilent?.text || '',
        speaker:beat.tvSilent?.speaker});
    }
    for (const d of dialogue) {
      const speaker = actors.findIndex(a => a.id === d.speaker);
      if (speaker < 0 && !stage) {
        diagnostics.push(`${d.id}: skipped unselected speaker ${d.speaker || '(none)'}.`);
        continue;
      }
      const text = stripMarkup(d.text).trim();
      if (!text && !d.silent) { diagnostics.push(`${d.id}: skipped empty dialogue.`); continue; }
      if (text.length > 240) throw new Error(`${d.id}: split dialogue longer than 240 characters in Studio.`);
      if (text !== d.text) diagnostics.push(`${d.id}: removed markup or outer whitespace.`);
      const duration = Math.max(1,Math.min(30,d.duration));
      if (duration !== d.duration) diagnostics.push(`${d.id}: adjusted ${d.duration}s to ${duration}s.`);
      const start = clock + d.start;
      if (seconds(start-end)) diagnostics.push(`${d.id}: ${seconds(Math.abs(start-end))}s ${start>end?'gap removed':'overlap serialized'}.`);
      end = start + d.duration;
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
      if (stage) {
        line.actorId = stage.actors[speaker]?.id ?? null;
        if (d.silent) line.silent = true;
        const target = actors.findIndex(a => a.id === current?.target);
        if (target >= 0 && shot !== 'wide') line.focus = [stage.actors[target].id];
        if (clips.some(c => c !== 'auto')) line.performances = Object.fromEntries(stage.actors
          .map((a,i) => [a.id,clips[i]]).filter(([,clip]) => clip !== 'auto'));
      }
      if (clips.some(c => c !== 'auto')) line.clips = clips;
      const gesture = index => clips[index] === 'wave' ? 'wave' : 'auto';
      const action = gesture(speaker), reaction = gesture(1-speaker);
      if (!stage && (action !== 'auto' || reaction !== 'auto')) line.acting = {action,reaction};
      lines.push(line);
    }
    camera = cameras.at(-1) || camera;
    clock += beat.duration;
  }
  if (!lines.length) throw new Error('No spoken text from the selected actors in this scene.');
  if (seconds(clock-end)>0) diagnostics.push(`Removed ${seconds(clock-end)}s trailing hold.`);
  const episode = validateEpisode({id,title:title ?? project.title,kind,cast,stage,lines,motions,rigs:rigs.some(Boolean)?rigs:undefined});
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
    Object.assign(scene,{tvSceneId:set.id,tvLocation:set.location,tvLighting:set.lighting});
    if (set.placements.some(p => p.path?.length || p.start || p.end != null || p.rotation))
      diagnostics.push(`${set.name}: Studio renders static initial positions without rotation or appearance timing.`);
  }
  scene.actors = episode.cast.map((label,i) => {
    const member = episode.stage?.actors[i];
    const key = member ? `performer_${i+1}` : sides[i];
    const fallback = standIns[i % standIns.length];
    const {flip,scale,...appearance} = episode.rigs?.[i] || {base:fallback,tvStandIn:fallback};
    cast[key] = {kind:'rig',source:'assetrizz-rigs',label,accessories:{},...appearance};
    if (!member) return {id:`actor_${key}`,cast:key,x:i?860:420,y:665,scale:seatScale*(scale ?? 1),flip:flip ?? !!i,tvSeat:true};
    if (flip !== undefined) cast[key].tvFlip = flip;
    if (scale !== undefined) cast[key].tvScale = scale;
    const p = set.placements.find(p => p.actorId === member.id);
    let id = member.id;
    if (used.has(id) || /^(beat_|scene_tv)/.test(id)) {
      id = `actor_${sequence+1}_${i+1}`;
      while (used.has(id)) id += '_';
    }
    used.add(id);
    const {role,characterId,hidden} = member;
    const actor = {id,cast:key,tvActorId:member.id,role,characterId,hidden,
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

export function episodeToStudio(input, {id='short_tv',title,shotPlan} = {}) {
  if (!/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(id)) throw new Error('Invalid project ID.');
  const episode = validateEpisode(input);
  const shots = shotPlan?.(episode);
  const diagnostics = ['Set artwork, props, graphics, editorial metadata and audio are omitted. Camera cuts, focus and easing are approximations.'];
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
    beats.push({id:prefix,duration:line.duration,durationLocked:true,actions,...(line.silent ? {tvSilent:dialogue} : {})});
  });
  const standInCount = Object.values(cast).filter(a => a.tvStandIn).length;
  diagnostics.unshift(`${episode.cast.length} actors (${standInCount} stand-ins), ${scenes.length} Studio scenes. Hidden and absent actors are parked above the frame.`);
  const {project,warnings} = repairProject({id,title:title ?? episode.title,cast,
    stage:{aspect:'16:9',width:1280,height:720},scenes});
  return {project,diagnostics:[...diagnostics,...warnings]};
}
