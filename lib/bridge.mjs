import { episode as validateEpisode } from './network.mjs';
import { repairProject } from './schema.mjs';
import { normalizeRig, stockClips } from './motions.mjs';
import { stripMarkup } from './visemes.mjs';
import { cameraKeys } from '../public/core/tv-camera.mjs';

const sides = ['left','right'];
const seatScale = .255;
const standIns = ['rigchar_001_average_workwear','rigchar_002_athletic_tailored'];
const seconds = n => Math.round(n * 1000) / 1000;

function rigForSeat(actor, cast, diagnostics) {
  if (!cast?.base || cast.kind === 'sprite') {
    diagnostics.push(`${actor.id}: no AssetRizz rig; using a TV presenter.`);
    return null;
  }
  const rig = {base:cast.base,flip:!!(actor.flip || cast.flip)};
  if(cast.fullBody)rig.fullBody=true;
  if (actor.tvSeat && actor.scale !== seatScale) rig.scale = Math.max(.5,Math.min(1.5,actor.scale / seatScale));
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
  if (target >= 0) return sides[target];
  const {x,zoom} = camera.to || {};
  if (!Number.isFinite(x)) return 'auto';
  if (zoom <= 1 || Math.abs(x - width / 2) < width * .03) return 'wide';
  return Math.abs(x - actors[0].x) <= Math.abs(x - actors[1].x) ? 'left' : 'right';
}

export function studioToEpisode(input, {sceneId, actorIds, id, title, kind='talk'} = {}) {
  const {project,warnings:diagnostics} = repairProject(input);
  const scene = project.scenes.find(s => s.id === sceneId);
  if (!scene) throw new Error('Choose a saved scene.');
  const actors = actorIds?.map(key => scene.actors.find(a => a.id === key));
  if (actors?.length !== 2 || !actors.every(Boolean) || actors[0] === actors[1])
    throw new Error('Choose two different actors in this scene.');
  const cast = actors.map(a => project.cast[a.cast]?.label || a.cast || a.id);
  const rigs = actors.map(a => rigForSeat(a,project.cast[a.cast],diagnostics));
  const motions = scene.motions;
  const clipIds = new Set([...stockClips,...(motions || []).map(m => m.id)]);
  diagnostics.push('TV uses fixed seats and its own set. Props, audio, effects and blocking are omitted. Camera moves become simple shots; clips restart at each line.');
  const lines = [];
  let clock = 0, end = 0, camera;
  for (const beat of scene.beats) {
    const actions = [...beat.actions].sort((a,b) => a.start - b.start);
    const cameras = actions.filter(a => a.type === 'camera');
    for (const d of actions.filter(a => a.type === 'dialogue')) {
      const speaker = actors.findIndex(a => a.id === d.speaker);
      if (speaker < 0) {
        diagnostics.push(`${d.id}: skipped unselected speaker ${d.speaker || '(none)'}.`);
        continue;
      }
      const text = stripMarkup(d.text).trim();
      if (!text) { diagnostics.push(`${d.id}: skipped empty dialogue.`); continue; }
      if (text.length > 240) throw new Error(`${d.id}: split dialogue longer than 240 characters in Studio.`);
      if (text !== d.text) diagnostics.push(`${d.id}: removed markup or outer whitespace.`);
      const duration = Math.max(1,Math.min(30,d.duration));
      if (duration !== d.duration) diagnostics.push(`${d.id}: adjusted ${d.duration}s to ${duration}s.`);
      const start = clock + d.start;
      if (seconds(start-end)) diagnostics.push(`${d.id}: ${seconds(Math.abs(start-end))}s ${start>end?'gap removed':'overlap serialized'}.`);
      end = start + d.duration;
      const shot = framing(cameras.filter(c => c.start <= d.start).at(-1) || camera, actors, project.stage.width);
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
      if (clips.some(c => c !== 'auto')) line.clips = clips;
      const gesture = index => clips[index] === 'wave' ? 'wave' : 'auto';
      const action = gesture(speaker), reaction = gesture(1-speaker);
      if (action !== 'auto' || reaction !== 'auto') line.acting = {action,reaction};
      lines.push(line);
    }
    camera = cameras.at(-1) || camera;
    clock += beat.duration;
  }
  if (!lines.length) throw new Error('No spoken text from the selected actors in this scene.');
  if (seconds(clock-end)>0) diagnostics.push(`Removed ${seconds(clock-end)}s trailing hold.`);
  const episode = validateEpisode({id,title:title ?? project.title,kind,cast,lines,motions,rigs:rigs.some(Boolean)?rigs:undefined});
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

export function episodeToStudio(input, {id='short_tv',title,shotPlan} = {}) {
  if (!/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(id)) throw new Error('Invalid project ID.');
  const episode = validateEpisode(input);
  const shots = shotPlan?.(episode);
  const diagnostics = ['TV seats become movable rigs. Set, graphics, editorial metadata and audio are omitted. Camera cuts and easing are approximations.'];
  if (!shots && episode.lines.some(l => l.shot === 'auto' && !l.camera)) diagnostics.push('Automatic shots default to the speaker.');
  const cast = {};
  const actors = sides.map((side,i) => {
    const rig = episode.rigs?.[i];
    const {flip=false,scale=1,...appearance} = rig || {base:standIns[i],tvStandIn:standIns[i],flip:!!i};
    cast[side] = {kind:'rig',source:'assetrizz-rigs',label:episode.cast[i],accessories:{},...appearance};
    return {id:`actor_${side}`,cast:side,x:i?860:420,y:665,scale:seatScale*scale,flip,tvSeat:true};
  });
  const beats = episode.lines.map((line,i) => {
    const prefix = `beat_${i+1}`;
    const shot = shots?.[i] ?? (line.shot === 'auto' ? sides[line.speaker] : line.shot);
    const actions = [{id:`${prefix}_text`,type:'dialogue',speaker:actors[line.speaker].id,
      text:line.text,start:0,duration:line.duration},...cameraActions(line,shot,prefix)];
    const {action='auto',reaction='auto',intensity=1} = line.acting || {};
    if (intensity !== 1) diagnostics.push(`Line ${i+1}: gesture intensity is on/off in Studio.`);
    for (const [index,pose] of [[line.speaker,action],[1-line.speaker,reaction]]) {
      let clip = line.clips?.[index] || 'auto';
      if (clip === 'auto' && pose === 'wave' && intensity) clip = 'wave';
      if (clip !== 'auto') actions.push({id:`${prefix}_clip${index}`,type:'motion',
        target:actors[index].id,clip,localClip:true,start:0,duration:line.duration});
      else if (!['auto','wave'].includes(pose)) diagnostics.push(`Line ${i+1}: no Studio clip for ${pose}.`);
    }
    return {id:prefix,duration:line.duration,durationLocked:true,actions};
  });
  const {project,warnings} = repairProject({id,title:title ?? episode.title,cast,
    stage:{aspect:'16:9',width:1280,height:720},scenes:[{id:'scene_tv',name:episode.title,actors,beats,motions:episode.motions}]});
  return {project,diagnostics:[...diagnostics,...warnings]};
}
