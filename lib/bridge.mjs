import { episode as validateEpisode } from './network.mjs';
import { repairProject } from './schema.mjs';
import { stripMarkup } from './visemes.mjs';
import { cameraKeys } from '../public/core/tv-camera.mjs';

const sides = ['left','right'];
const seconds = n => Math.round(n * 1000) / 1000;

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
  diagnostics.push('TV uses fixed seats and its own set. Art, props, audio, effects and blocking are omitted. Camera moves become simple shots; only wave gestures transfer.');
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
      const gesture = index => actions.some(a => a.type === 'motion' && a.target === actors[index].id && a.clip === 'wave' &&
        a.start < d.start+d.duration && a.start+(a.duration || beat.duration) > d.start) ? 'wave' : 'auto';
      const line = {speaker,text,duration,shot};
      const action = gesture(speaker), reaction = gesture(1-speaker);
      if (action !== 'auto' || reaction !== 'auto') line.acting = {action,reaction};
      lines.push(line);
    }
    camera = cameras.at(-1) || camera;
    clock += beat.duration;
  }
  if (!lines.length) throw new Error('No spoken text from the selected actors in this scene.');
  if (seconds(clock-end)>0) diagnostics.push(`Removed ${seconds(clock-end)}s trailing hold.`);
  const episode = validateEpisode({id,title:title ?? project.title,kind,cast,lines});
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
  const diagnostics = ['TV seats become movable stand-in rigs. Set, graphics, editorial metadata and audio are omitted. Camera cuts and easing are approximations.'];
  if (!shots && episode.lines.some(l => l.shot === 'auto' && !l.camera)) diagnostics.push('Automatic shots default to the speaker.');
  const bases = ['rigchar_001_average_workwear','rigchar_002_athletic_tailored'];
  const cast = Object.fromEntries(sides.map((side,i) => [side,{
    kind:'rig',source:'assetrizz-rigs',base:bases[i],label:episode.cast[i],accessories:{}
  }]));
  const actors = sides.map((side,i) => ({id:`actor_${side}`,cast:side,x:i?860:420,y:665,scale:.255,flip:!!i}));
  const beats = episode.lines.map((line,i) => {
    const prefix = `beat_${i+1}`;
    const shot = shots?.[i] ?? (line.shot === 'auto' ? sides[line.speaker] : line.shot);
    const actions = [{id:`${prefix}_text`,type:'dialogue',speaker:actors[line.speaker].id,
      text:line.text,start:0,duration:line.duration},...cameraActions(line,shot,prefix)];
    if (line.acting) {
      const {action,reaction,intensity} = line.acting;
      if (intensity !== 1) diagnostics.push(`Line ${i+1}: gesture intensity is on/off in Studio.`);
      for (const [index,pose] of [[line.speaker,action],[1-line.speaker,reaction]]) {
        if (pose === 'wave' && intensity) actions.push({id:`${prefix}_wave${index}`,type:'motion',
          target:actors[index].id,clip:'wave',start:0,duration:line.duration});
        else if (!['auto','wave'].includes(pose)) diagnostics.push(`Line ${i+1}: no Studio clip for ${pose}.`);
      }
    }
    return {id:prefix,duration:line.duration,durationLocked:true,actions};
  });
  const {project,warnings} = repairProject({id,title:title ?? episode.title,cast,
    stage:{aspect:'16:9',width:1280,height:720},scenes:[{id:'scene_tv',name:episode.title,actors,beats}]});
  return {project,diagnostics:[...diagnostics,...warnings]};
}
