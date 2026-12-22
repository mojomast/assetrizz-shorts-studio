import { normalizeCues } from './graphics.mjs';
import { validateEpisodeAudio } from './audio.mjs';
import { normalizeCamera } from './camera.mjs';
import { normalizeDecisions } from './branching.mjs';
import { stockClips } from './motions.mjs';
import { propKinds } from './scenery-vocabulary.mjs';

// Episode time is in seconds. Lines are contiguous unless a line carries an
// optional parallel:{after,at} overlap. Overlays and sound cues use absolute times.
export const TRACKS = ['markers', 'cues', 'decisions', 'lines', 'audio', 'performances', 'camera', 'transitions', 'placements', 'props'];
export const transitionTypes = ['cut', 'fade', 'fade_from_black', 'fade_from_white', 'iris', 'wipe', 'wipe_left', 'crossfade', 'whip', 'whip_pan'];
export const soundKinds = ['music', 'sfx', 'ambience', 'voice'];
const idPattern = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;

export function normalizeMarkers(value) {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.length > 200) throw Error('Expected up to 200 markers');
  return Array.from(value, item => {
    const { time, label } = item ?? {};
    if (!Number.isFinite(time) || time < 0 || time > 15000 || typeof label !== 'string' ||
        !label.trim() || label.length > 80) throw Error('Markers need a time (0–15000 s) and label (1–80 characters)');
    return { time, label: label.trim().replace(/\s+/g, ' ') };
  });
}

// Independent audio lanes. They may overlap dialogue and each other. Each cue
// carries {id, kind, label, start, duration, gain (linear)} and may optionally
// reference a procedural sound-library `recipe` (plus mixer fields validated
// by lib/sound-episode.mjs). Without a recipe, cues map to a default recipe for
// their kind when mixed/rendered; voice cues stay disabled unless a recipe is
// given explicitly.
export function normalizeSoundCues(value) {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.length > 100) throw Error('Expected up to 100 sound cues');
  const ids = new Set();
  const buses = ['dialogue', 'ambience', 'sfx', 'music'];
  const extra = ['recipe', 'params', 'seed', 'loop', 'bus', 'pan', 'fadeIn', 'fadeOut', 'priority', 'region'];
  const cues = Array.from(value, (item, index) => {
    const where = `Sound cue ${index + 1}`;
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw Error(`${where}: expected an object`);
    const { id, kind = 'sfx', label, start, duration, gain = 1, audio } = item;
    if (Object.keys(item).some(key => !['id', 'kind', 'label', 'start', 'duration', 'gain', 'audio', ...extra].includes(key)))
      throw Error(`${where}: unknown field`);
    if (typeof id !== 'string' || !idPattern.test(id) || ids.has(id)) throw Error(`${where}: invalid or duplicate id`);
    ids.add(id);
    if (!soundKinds.includes(kind)) throw Error(`${where}: unknown kind`);
    if (typeof label !== 'string' || !label.trim() || label.length > 80) throw Error(`${where}: label must be 1–80 characters`);
    if (!Number.isFinite(start) || start < 0 || start >= 15000) throw Error(`${where}: invalid start time`);
    if (!Number.isFinite(duration) || duration < .1 || duration > 15000) throw Error(`${where}: duration must be 0.1–15000 seconds`);
    if (!Number.isFinite(gain) || gain < 0 || gain > 2) throw Error(`${where}: gain must be 0–2`);
    const out = { id, kind, label: label.trim().replace(/\s+/g, ' '), start, duration, gain };
    if (audio !== undefined) out.audio = audio;
    if (item.recipe !== undefined) {
      if (typeof item.recipe !== 'string' || !/^[a-z][a-z0-9_]{0,63}$/.test(item.recipe)) throw Error(`${where}: invalid recipe`);
      out.recipe = item.recipe;
    }
    if (item.params !== undefined) {
      if (!item.params || typeof item.params !== 'object' || Array.isArray(item.params) || Object.keys(item.params).length > 16)
        throw Error(`${where}: params must be an object with at most 16 keys`);
      out.params = { ...item.params };
    }
    if (item.seed !== undefined) {
      if (!Number.isInteger(item.seed) || item.seed < 0 || item.seed > 0x7fffffff) throw Error(`${where}: invalid seed`);
      out.seed = item.seed;
    }
    if (item.loop !== undefined) {
      if (typeof item.loop !== 'boolean') throw Error(`${where}: loop must be true or false`);
      out.loop = item.loop;
    }
    if (item.bus !== undefined) {
      if (!buses.includes(item.bus)) throw Error(`${where}: bus must be one of ${buses.join(', ')}`);
      out.bus = item.bus;
    }
    if (item.pan !== undefined) {
      if (!Number.isFinite(item.pan) || item.pan < -1 || item.pan > 1) throw Error(`${where}: pan must be -1–1`);
      out.pan = item.pan;
    }
    for (const key of ['fadeIn', 'fadeOut']) if (item[key] !== undefined) {
      if (!Number.isFinite(item[key]) || item[key] < 0 || item[key] > 30) throw Error(`${where}: ${key} must be 0–30 seconds`);
      out[key] = item[key];
    }
    if (item.priority !== undefined) {
      if (!Number.isInteger(item.priority) || item.priority < 0 || item.priority > 10) throw Error(`${where}: priority must be an integer 0–10`);
      out.priority = item.priority;
    }
    if (item.region !== undefined) {
      const r = item.region;
      if (!r || typeof r !== 'object' || Array.isArray(r) || Object.keys(r).some(k => !['start', 'end'].includes(k)) ||
          !Number.isFinite(r.start) || !Number.isFinite(r.end) || r.start < 0 || r.end > 600 || r.end - r.start < .05)
        throw Error(`${where}: region must be {start,end} with 0 <= start < end <= 600`);
      out.region = { start: r.start, end: r.end };
    }
    return out;
  });
  validateEpisodeAudio(cues);
  return cues;
}

export function normalizeTransitions(value, scenes) {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.length > 100) throw Error('Expected up to 100 transitions');
  const known = new Set((scenes || []).map(scene => scene.id));
  const seen = new Set();
  return Array.from(value, (item, index) => {
    const where = `Transition ${index + 1}`;
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw Error(`${where}: expected an object`);
    if (Object.keys(item).some(key => !['sceneId', 'type', 'duration'].includes(key))) throw Error(`${where}: unknown field`);
    if (typeof item.sceneId !== 'string' || !known.has(item.sceneId)) throw Error(`${where}: unknown stage scene`);
    if (seen.has(item.sceneId)) throw Error(`${where}: duplicate scene transition`);
    seen.add(item.sceneId);
    if (!transitionTypes.includes(item.type)) throw Error(`${where}: unknown type`);
    if (!Number.isFinite(item.duration) || item.duration < 0 || item.duration > 30) throw Error(`${where}: duration must be 0–30 seconds`);
    return { sceneId: item.sceneId, type: item.type, duration: item.duration };
  });
}

export const round = t => Math.round(t * 1000) / 1000;
export const clamp = (t, min, max) => Math.max(min, Math.min(max, t));

// Legacy contiguous cuts (parallel lines do not advance program time).
export function cuts(episode) {
  const times = [0];
  for (const line of episode.lines) if (!line.parallel) times.push(round(times.at(-1) + line.duration));
  return times;
}

// Program-time span per line, including parallel overlaps anchored to an earlier line.
export function spans(episode) {
  const out = [];
  let clock = 0;
  for (let i = 0; i < episode.lines.length; i++) {
    const line = episode.lines[i];
    if (line.parallel) {
      const anchor = out[line.parallel.after];
      const start = round(anchor.start + line.parallel.at);
      out.push({ start, end: round(start + line.duration), anchor: line.parallel.after, parallel: true });
    } else {
      out.push({ start: round(clock), end: round(clock + line.duration), parallel: false });
      clock += line.duration;
    }
  }
  return out;
}

export function snap(time, points, scale) {
  let result = time, distance = 8 / scale;
  for (const point of points) {
    if (Math.abs(time - point) <= distance) {
      result = point;
      distance = Math.abs(time - point);
    }
  }
  return round(result);
}

// Append validated graphic cues without touching dialogue or markers.
export function addCues(episode, cues, { locked = {} } = {}) {
  if (locked.cues) throw Error('Track locked or unavailable');
  const incoming = (Array.isArray(cues) ? cues : [cues]).filter(Boolean);
  if (!incoming.length) throw Error('Add at least one graphic');
  const existing = episode.cues ?? [];
  if (existing.length + incoming.length > 100) throw Error('Graphic track is full');
  return { ...episode, cues: normalizeCues([...existing, ...incoming]) };
}

function uniqueId(base, used) {
  let id = base.slice(0, 56) + '_copy';
  if (!used.has(id)) return id;
  for (let n = 2; ; n++) {
    id = base.slice(0, 56) + '_copy' + n;
    if (!used.has(id)) return id;
  }
}

function sceneRanges(episode) {
  const list = spans(episode);
  const ranges = new Map();
  for (const scene of episode.stage?.scenes || []) {
    const indexes = [];
    episode.lines.forEach((line, i) => {
      if ((line.sceneId ?? episode.stage.scenes[0].id) === scene.id) indexes.push(i);
    });
    ranges.set(scene.id, indexes.length
      ? { start: list[indexes[0]].start, end: Math.max(...indexes.map(i => list[i].end)) }
      : { start: 0, end: cuts(episode).at(-1), empty: true });
  }
  return ranges;
}

// Flatten stage placements or props with absolute clip windows for the timeline.
export function stageTrack(episode, track) {
  const out = [];
  if (!episode.stage) return out;
  const ranges = sceneRanges(episode);
  const key = track === 'placements' ? 'placements' : 'props';
  (episode.stage.scenes || []).forEach((scene, sceneIndex) => {
    const range = ranges.get(scene.id);
    (scene[key] || []).forEach((item, itemIndex) => {
      const start = Math.max(range.start, item.start ?? range.start);
      let end = Math.min(range.end, item.end ?? range.end);
      if (item.start !== undefined && item.start >= range.end) {
        const startClamped = Math.min(range.end - .1, item.start);
        out.push({ index: out.length, sceneId: scene.id, sceneIndex, itemIndex, item, sceneStart: range.start, sceneEnd: range.end, start: Math.max(range.start, startClamped), end: Math.max(Math.max(range.start, startClamped) + .1, startClamped + .1), inactive: true });
        return;
      }
      if (item.end !== undefined && item.end <= range.start) {
        const s = Math.max(range.start, range.start);
        out.push({ index: out.length, sceneId: scene.id, sceneIndex, itemIndex, item, sceneStart: range.start, sceneEnd: range.end, start: s, end: s + .1, inactive: true });
        return;
      }
      if (end <= start) end = Math.min(range.end, start + .1);
      out.push({ index: out.length, sceneId: scene.id, sceneIndex, itemIndex, item, sceneStart: range.start, sceneEnd: range.end, start, end });
    });
  });
  return out;
}

export function sceneStartTimes(episode) {
  return sceneRanges(episode);
}

function splitStageItem(episode, track, index) {
  if (!episode.stage) throw Error('No stage in this episode');
  const items = stageTrack(episode, track);
  if (!Number.isInteger(index) || !items[index]) throw Error('Select a clip');
  return items[index];
}

function updateStageItem(episode, track, info, update) {
  const key = track === 'placements' ? 'placements' : 'props';
  const scenes = episode.stage.scenes.map((scene, sceneIndex) => {
    if (sceneIndex !== info.sceneIndex) return scene;
    return { ...scene, [key]: scene[key].map((item, i) => i === info.itemIndex ? update(item) : item) };
  });
  return { ...episode, stage: { ...episode.stage, scenes } };
}

function validPath(path) {
  if (!Array.isArray(path) || path.length > 256) throw Error('Path must be an array of up to 256 keys');
  let last = -1;
  return path.map((key, i) => {
    if (!key || typeof key !== 'object' || Array.isArray(key)) throw Error(`Path key ${i + 1}: expected an object`);
    if (Object.keys(key).some(k => !['at', 'x', 'y', 'scale'].includes(k))) throw Error(`Path key ${i + 1}: unknown field`);
    const at = Number(key.at);
    if (!Number.isFinite(at) || at < 0 || at > 15000 || at <= last) throw Error(`Path key ${i + 1}: times must increase within 0–15000`);
    if (!Number.isFinite(key.x) || !Number.isFinite(key.y)) throw Error(`Path key ${i + 1}: expected x and y`);
    last = at;
    const out = { at, x: key.x, y: key.y };
    if (key.scale !== undefined) {
      if (!Number.isFinite(key.scale) || key.scale < .01 || key.scale > 20) throw Error(`Path key ${i + 1}: scale must be 0.01–20`);
      out.scale = key.scale;
    }
    return out;
  });
}

// Apply key operations on a placement/prop item. value carries at/x/y/scale/keyIndex.
function keyOp(item, type, value) {
  const path = [...(item.path || [])];
  if (type === 'key-add') {
    if (path.length >= 256) throw Error('Path is full');
    if (!value || typeof value !== 'object') throw Error('Expected a key {at,x,y,scale?}');
    const at = round(Number(value.at));
    if (!Number.isFinite(at) || at < 0 || at > 15000) throw Error('Key time must be 0–15000 s');
    if (path.some(k => Math.abs(k.at - at) < 1e-9)) throw Error('A key already exists at this time');
    const key = { at, x: Number.isFinite(value.x) ? value.x : item.x, y: Number.isFinite(value.y) ? value.y : item.y };
    if (value.scale !== undefined) {
      if (!Number.isFinite(value.scale) || value.scale < .01 || value.scale > 20) throw Error('Scale must be 0.01–20');
      key.scale = value.scale;
    }
    path.push(key);
    path.sort((a, b) => a.at - b.at);
    return { ...item, path };
  }
  if (!path.length) throw Error('This clip has no path keys');
  const find = () => {
    let i = Number.isInteger(value?.keyIndex) ? value.keyIndex : path.findIndex(k => Math.abs(k.at - round(Number(value?.at))) < 1e-9);
    if (!Number.isInteger(i) || !path[i]) throw Error('Select a path key');
    return i;
  };
  if (type === 'key-delete') {
    const i = find();
    path.splice(i, 1);
    if (path.length) return { ...item, path };
    const { path: _drop, ...rest } = item;
    return rest;
  }
  if (type === 'key-move') {
    const i = find();
    const at = round(Number(value.at));
    if (!Number.isFinite(at) || at < 0 || at > 15000) throw Error('Key time must be 0–15000 s');
    if (path.some((k, j) => j !== i && Math.abs(k.at - at) < 1e-9)) throw Error('A key already exists at this time');
    path[i] = { ...path[i], at };
    path.sort((a, b) => a.at - b.at);
    return { ...item, path };
  }
  if (type === 'key-set') {
    const i = find();
    const next = { ...path[i] };
    if (value.x !== undefined) { if (!Number.isFinite(value.x)) throw Error('Enter a number'); next.x = value.x; }
    if (value.y !== undefined) { if (!Number.isFinite(value.y)) throw Error('Enter a number'); next.y = value.y; }
    if (value.scale !== undefined) {
      if (!Number.isFinite(value.scale) || value.scale < .01 || value.scale > 20) throw Error('Scale must be 0.01–20');
      next.scale = value.scale;
    }
    path[i] = next;
    return { ...item, path };
  }
  throw Error('Unsupported key edit');
}

function transformPatch(item, value, kind) {
  const next = { ...item };
  for (const key of ['x', 'y', 'z', 'rotation', 'start', 'end']) {
    if (value[key] === undefined) continue;
    if (!Number.isFinite(value[key])) throw Error(`Enter a number for ${key}`);
    next[key] = value[key];
  }
  if (value.scale !== undefined) {
    if (!Number.isFinite(value.scale) || value.scale < .01 || value.scale > 20) throw Error('Scale must be 0.01–20');
    next.scale = value.scale;
  }
  if (value.flip !== undefined) next.flip = !!value.flip;
  if (next.start !== undefined) {
    if (next.start < 0 || next.start > 15000) throw Error('Start must be 0–15000 s');
    if (next.start === 0) delete next.start;
  }
  if (next.end !== undefined) {
    if (!(next.end > 0) || next.end > 15000) throw Error('End must be 0–15000 s');
    if (!(next.end > (next.start ?? 0))) throw Error('End must follow start');
  }
  if (kind === 'props') {
    if (value.kind !== undefined) { if (!propKinds.includes(value.kind)) throw Error('Unknown prop kind'); next.kind = value.kind; }
    if (value.color !== undefined) {
      if (value.color !== '' && !/^#[\da-f]{6}$/i.test(value.color)) throw Error('Color must be #rrggbb');
      if (value.color === '') delete next.color; else next.color = value.color;
    }
    if (value.label !== undefined) {
      if (typeof value.label !== 'string' || value.label.length > 100) throw Error('Label must be up to 100 characters');
      if (value.label === '') next.label = ''; else if (value.label.trim()) next.label = value.label.trim(); else delete next.label;
    }
    if (value.ownerId !== undefined) { if (value.ownerId === null || value.ownerId === '') delete next.ownerId; else next.ownerId = value.ownerId; }
  }
  if (value.path !== undefined) next.path = validPath(value.path);
  return next;
}

function clipWindow(episode, track, info, desiredStart, desiredEnd) {
  const duration = Math.max(.1, info.end - info.start);
  let start, end;
  if (track === 'placements') {
    // Trim/move within the scene window; explicit bounds are removed when they match untouched defaults.
    const sceneCap = info.sceneEnd;
    const unscopedStart = info.item.start === undefined || info.item.start <= info.sceneStart;
    const maxStart = Math.max(info.sceneStart, sceneCap - duration);
    start = clamp(round(desiredStart), unscopedStart ? info.sceneStart : info.sceneStart, maxStart);
    end = clamp(round(desiredEnd), start + .1, sceneCap);
    return { start, end, duration: end - start };
  }
  const sceneCap = info.sceneEnd;
  const maxStart = Math.max(info.sceneStart, sceneCap - duration);
  start = clamp(round(desiredStart), info.sceneStart, maxStart);
  end = clamp(round(desiredEnd), start + .1, sceneCap);
  return { start, end, duration: end - start };
}

function editStageClip(episode, track, index, type, value) {
  const info = splitStageItem(episode, track, index);
  const item = info.item;
  if (type.startsWith('key-')) return updateStageItem(episode, track, info, current => keyOp(current, type, value));
  if (type === 'delete') {
    if (info.sceneIndex !== undefined) {
      const key = track === 'placements' ? 'placements' : 'props';
      const scenes = episode.stage.scenes.map((scene, si) => si !== info.sceneIndex ? scene : { ...scene, [key]: scene[key].filter((_, i) => i !== info.itemIndex) });
      return { ...episode, stage: { ...episode.stage, scenes } };
    }
  }
  if (!Number.isFinite(value) && ['move', 'start', 'end'].includes(type)) throw Error('Enter a number');
  if (type === 'move') {
    const duration = info.end - info.start;
    const target = clamp(round(value), info.sceneStart, Math.max(info.sceneStart, info.sceneEnd - duration));
    return updateStageItem(episode, track, info, current => {
      const next = { ...current };
      const shift = target - info.start;
      const start = round((current.start ?? info.start) + shift);
      const end = round((current.end ?? info.end) + shift);
      if (start <= 0) delete next.start; else next.start = start;
      if (Math.abs(end - info.sceneEnd) < 1e-9 && current.end === undefined) delete next.end; else next.end = end;
      if (next.end !== undefined && !(next.end > (next.start ?? 0))) throw Error('End must follow start');
      return next;
    });
  }
  if (type === 'start' || type === 'end') {
    return updateStageItem(episode, track, info, current => {
      const next = { ...current };
      if (type === 'start') {
        const start = clamp(round(value), info.sceneStart, info.end - .1);
        if (start <= 0) delete next.start; else next.start = start;
      } else {
        const end = clamp(round(value), info.start + .1, info.sceneEnd);
        if (Math.abs(end - info.sceneEnd) < 1e-9 && current.end === undefined) delete next.end; else next.end = end;
      }
      if (next.end !== undefined && !(next.end > (next.start ?? 0))) throw Error('End must follow start');
      return next;
    });
  }
  if (type === 'set') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Expected an object');
    const allowed = track === 'placements'
      ? ['x', 'y', 'z', 'scale', 'rotation', 'flip', 'start', 'end', 'path']
      : ['x', 'y', 'z', 'scale', 'rotation', 'flip', 'start', 'end', 'path', 'kind', 'color', 'label', 'ownerId'];
    if (Object.keys(value).some(k => !allowed.includes(k))) throw Error('Unsupported field for ' + track);
    return updateStageItem(episode, track, info, current => transformPatch(current, value, track));
  }
  if (type === 'path-clear') return updateStageItem(episode, track, info, current => { const { path: _drop, ...rest } = current; return rest; });
  if (type === 'add') {
    if (!value || typeof value !== 'object') throw Error('Expected a new clip object');
    const scene = episode.stage.scenes.find(s => s.id === value.sceneId);
    if (!scene) throw Error('Unknown scene');
    if (track === 'placements') {
      if (!episode.stage.actors.some(a => a.id === value.actorId)) throw Error('Unknown actor');
      if (scene.placements.some(p => p.actorId === value.actorId)) throw Error('Actor already placed in this scene');
      const placement = { actorId: value.actorId, x: Number.isFinite(value.x) ? value.x : 640, y: Number.isFinite(value.y) ? value.y : 590 };
      for (const k of ['z', 'rotation', 'scale', 'flip', 'start', 'end']) if (value[k] !== undefined) placement[k] = value[k];
      if (value.path !== undefined) placement.path = validPath(value.path);
      const scenes = episode.stage.scenes.map(s => s.id !== scene.id ? s : { ...s, placements: [...s.placements, placement] });
      return { ...episode, stage: { ...episode.stage, scenes } };
    }
    const used = new Set(episode.stage.actors.map(a => a.id));
    for (const s of episode.stage.scenes) for (const p of s.props) used.add(p.id);
    let id = typeof value.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(value.id) ? value.id : 'prop-' + (used.size + 1);
    if (used.has(id)) throw Error('Prop and actor IDs must be unique');
    if (!propKinds.includes(value.kind)) throw Error('Unknown prop kind');
    const prop = { id, kind: value.kind, x: Number.isFinite(value.x) ? value.x : 640, y: Number.isFinite(value.y) ? value.y : 620 };
    for (const k of ['z', 'rotation', 'scale', 'flip', 'start', 'end']) if (value[k] !== undefined) prop[k] = value[k];
    if (value.color !== undefined) prop.color = value.color;
    if (value.label !== undefined) prop.label = value.label;
    if (value.ownerId !== undefined) prop.ownerId = value.ownerId;
    if (value.path !== undefined) prop.path = validPath(value.path);
    if (prop.ownerId !== undefined && !episode.stage.actors.some(a => a.id === prop.ownerId)) throw Error('Unknown prop owner');
    if (prop.color !== undefined && !/^#[\da-f]{6}$/i.test(prop.color)) throw Error('Color must be #rrggbb');
    const scenes = episode.stage.scenes.map(s => s.id !== scene.id ? s : { ...s, props: [...s.props, prop] });
    return { ...episode, stage: { ...episode.stage, scenes } };
  }
  throw Error('Unsupported edit');
}

function remapParallelAfter(lines, map) {
  return lines.map(line => line.parallel ? { ...line, parallel: { ...line.parallel, after: map(line.parallel.after) } } : line);
}

function remapDecisionLines(decisions, map) {
  if (!decisions?.length) return decisions;
  return decisions.map(decision => {
    const line = map(decision.at.line);
    return line === decision.at.line ? decision : { ...decision, at: { ...decision.at, line } };
  });
}

function fixDecisionOffsets(decisions, lines) {
  if (!decisions?.length) return decisions;
  return decisions.map(decision => {
    const line = lines[decision.at.line];
    if (!line) return decision;
    if (decision.at.offset !== undefined && decision.at.offset >= line.duration) {
      const { offset: _drop, ...at } = decision.at;
      return { ...decision, at };
    }
    return decision;
  });
}

// Ripple overlays, sound cues and absolute stage path keys at/after the old out point.
function applyRipple(episode, next, oldEnd, delta, { locked = {}, ripple = true, rippleTracks } = {}) {
  if (!ripple || !delta) return;
  const allow = key => !locked[key] && (!rippleTracks || rippleTracks.includes(key));
  for (const key of ['markers', 'cues', 'audio']) {
    if (!allow(key)) continue;
    const arrayKey = key === 'audio' ? 'soundCues' : key;
    const source = episode[arrayKey];
    if (!source?.length) continue;
    const prop = key === 'markers' ? 'time' : 'start';
    if (!source.some(entry => entry[prop] >= oldEnd - 1e-8)) continue;
    next[arrayKey] = source.map(entry => {
      if (entry[prop] < oldEnd - 1e-8) return entry;
      const time = round(entry[prop] + delta);
      if (time < 0 || time > 15000 || (key !== 'markers' && time === 15000)) throw Error('Ripple exceeds timeline limit');
      return { ...entry, [prop]: time };
    });
  }
  for (const kind of ['placements', 'props']) {
    if (!allow(kind) || !episode.stage) continue;
    const listKey = kind === 'placements' ? 'placements' : 'props';
    let changed = false;
    const scenes = episode.stage.scenes.map(scene => {
      const items = scene[listKey];
      if (!items.some(item => item.path?.some(key => key.at >= oldEnd - 1e-8))) return scene;
      changed = true;
      return {
        ...scene,
        [listKey]: items.map(item => item.path?.some(key => key.at >= oldEnd - 1e-8)
          ? { ...item, path: item.path.map(key => key.at >= oldEnd - 1e-8 ? { ...key, at: round(key.at + delta) } : key) }
          : item),
      };
    });
    if (changed) next.stage = { ...episode.stage, scenes };
  }
}

function lineClipAllowed(episode, clip) {
  return [...stockClips, ...(episode.motions || []).map(m => m.id)].includes(clip);
}

function setLineClip(line, episode, actorId, actorIndex, clip) {
  if (episode.stage) {
    const idx = episode.stage.actors.findIndex(a => a.id === actorId);
    if (idx < 0) throw Error('Unknown performer');
    const performances = { ...(line.performances || {}) };
    if (clip === 'auto') delete performances[actorId]; else performances[actorId] = clip;
    const next = { ...line };
    if (Object.keys(performances).length) {
      next.performances = performances;
      next.clips = episode.stage.actors.map(a => performances[a.id] ?? 'auto');
    } else {
      delete next.performances;
      delete next.clips;
    }
    return next;
  }
  const count = episode.cast.length;
  if (!Number.isInteger(actorIndex) || actorIndex < 0 || actorIndex >= count) throw Error('Unknown performer');
  const clips = [...(line.clips || Array(count).fill('auto'))];
  if (clips.length !== count) throw Error('Clip count must match cast');
  clips[actorIndex] = clip;
  const next = { ...line };
  if (clips.some(c => c !== 'auto')) next.clips = clips; else delete next.clips;
  return next;
}

function performanceItems(episode) {
  const out = [];
  const list = spans(episode);
  episode.lines.forEach((line, lineIndex) => {
    if (episode.stage) {
      const entries = line.performances !== undefined
        ? Object.entries(line.performances)
        : (line.clips || []).map((clip, i) => [episode.stage.actors[i]?.id, clip]).filter(([id]) => id !== undefined);
      for (const [actorId, clip] of entries) {
        if (clip === 'auto') continue;
        const actorIndex = episode.stage.actors.findIndex(a => a.id === actorId);
        if (actorIndex < 0 || !lineClipAllowed(episode, clip)) continue;
        out.push({ index: out.length, lineIndex, actorId, actorIndex, clip, start: list[lineIndex].start, end: list[lineIndex].end });
      }
    } else {
      (line.clips || []).forEach((clip, actorIndex) => {
        if (clip === 'auto' || !lineClipAllowed(episode, clip)) return;
        out.push({ index: out.length, lineIndex, actorId: null, actorIndex, clip, start: list[lineIndex].start, end: list[lineIndex].end });
      });
    }
  });
  return out;
}

function coverageOf(line) {
  return line.shot !== undefined || line.focus !== undefined || line.zoom !== undefined || line.camera !== undefined;
}

function editCameraLine(episode, index, type, value) {
  if (!Number.isInteger(index) || !episode.lines[index]) throw Error('Select a clip');
  const line = episode.lines[index];
  const next = { ...line };
  const apply = (key, v) => {
    if (key === 'shot') {
      if (!['auto', 'wide', 'left', 'right'].includes(v)) throw Error('Shot must be auto, wide, left or right');
      next.shot = v;
    } else if (key === 'focus') {
      if (!episode.stage) throw Error('Focus requires a stage episode');
      if (v === null || v === undefined || (Array.isArray(v) && v.length === 0)) {
        delete next.focus;
      } else {
        if (!Array.isArray(v) || v.length > 256 || !v.every(x => typeof x === 'string')) throw Error('Focus must be a list of target IDs');
        const scene = episode.stage.scenes.find(s => s.id === (line.sceneId ?? episode.stage.scenes[0].id));
        const valid = new Set([...episode.stage.actors.map(a => a.id), ...(scene?.props || []).map(p => p.id)]);
        const seen = new Set();
        for (const target of v) {
          if (!valid.has(target)) throw Error(`Unknown camera target ${target}`);
          if (seen.has(target)) throw Error(`Duplicate camera target ${target}`);
          seen.add(target);
        }
        next.focus = [...v];
      }
    } else if (key === 'zoom') {
      if (!episode.stage) throw Error('Zoom requires a stage episode');
      if (v === null || v === undefined) delete next.zoom;
      else {
        if (!Number.isFinite(v) || v < .5 || v > 5) throw Error('Zoom must be 0.5–5');
        next.zoom = v;
      }
    } else if (key === 'camera') {
      if (v === null || v === undefined) delete next.camera;
      else next.camera = normalizeCamera(v);
    } else throw Error('Unsupported camera field');
  };
  if (type === 'set') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Expected a camera object');
    if (Object.keys(value).some(k => !['shot', 'focus', 'zoom', 'camera'].includes(k))) throw Error('Unsupported camera field');
    for (const key of Object.keys(value)) apply(key, value[key]);
  } else if (type === 'clear') {
    delete next.focus; delete next.zoom; delete next.camera; next.shot = 'auto';
  } else if (['shot', 'focus', 'zoom', 'camera'].includes(type)) apply(type, value);
  else throw Error('Unsupported edit');
  return { ...episode, lines: episode.lines.map((l, i) => i === index ? next : l) };
}

function decisionTime(spansList, decision) {
  const span = spansList[decision.at.line];
  return span ? round(span.start + (decision.at.offset || 0)) : 0;
}

function editDecisions(episode, index, type, value) {
  const items = [...(episode.decisions ?? [])];
  const list = spans(episode);
  if (type === 'add') {
    const normalized = normalizeDecisions([...items, value], episode.lines, episode.id);
    return { ...episode, decisions: normalized };
  }
  if (!Number.isInteger(index) || !items[index]) throw Error('Select a clip');
  if (type === 'delete') {
    items.splice(index, 1);
    if (!items.length) { const { decisions: _drop, ...rest } = episode; return rest; }
    return { ...episode, decisions: items };
  }
  const current = items[index];
  if (type === 'move') {
    if (!Number.isFinite(value)) throw Error('Enter a number');
    const t = round(value);
    if (t < 0 || t > 15000) throw Error('Time must be 0–15000 s');
    const candidates = list.map((span, i) => ({ span, i })).filter(({ span }) => span.start <= t + 1e-9 && t < span.end + 1e-9);
    const pick = candidates.find(({ span }) => !span.parallel) || candidates.at(-1) || { i: episode.lines.length - 1, span: list.at(-1) };
    const line = episode.lines[pick.i];
    const offset = round(clamp(t - pick.span.start, 0, line.duration - .001));
    items[index] = { ...current, at: { line: pick.i, ...(offset > 0 ? { offset } : {}) } };
    return { ...episode, decisions: normalizeDecisions(items, episode.lines, episode.id) };
  }
  if (type === 'set') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Expected an object');
    const merged = { ...current, ...value, at: current.at, id: current.id };
    items[index] = merged;
    return { ...episode, decisions: normalizeDecisions(items, episode.lines, episode.id) };
  }
  if (['title', 'detail', 'openSeconds', 'default', 'options'].includes(type)) {
    items[index] = { ...current, [type]: value };
    return { ...episode, decisions: normalizeDecisions(items, episode.lines, episode.id) };
  }
  throw Error('Unsupported edit');
}

// Edit a single clip or structured item. Tracks: lines, cues, markers, audio,
// transitions, placements, props, performances, camera, decisions.
export function editTimeline(episode, { track, index, type, value }, { locked = {}, ripple = true, rippleTracks } = {}) {
  if (!TRACKS.includes(track) || locked[track]) throw Error('Track locked or unavailable');
  const opts = { locked, ripple, rippleTracks };
  switch (track) {
    case 'lines': return editLines(episode, index, type, value, opts);
    case 'cues': return editCues(episode, index, type, value, opts);
    case 'markers': return editMarkers(episode, index, type, value, opts);
    case 'audio': return editAudio(episode, index, type, value, opts);
    case 'transitions': return editTransitions(episode, index, type, value, opts);
    case 'placements':
    case 'props': return editStageClip(episode, track, index, type, value);
    case 'performances': return editPerformances(episode, index, type, value, opts);
    case 'camera': return editCameraLine(episode, index, type, value);
    case 'decisions': return editDecisions(episode, index, type, value);
    default: throw Error('Track locked or unavailable');
  }
}

function editLines(episode, index, type, value, opts) {
  const { locked, ripple } = opts;
  const items = [...episode.lines];
  const next = { ...episode, lines: items };
  const list = spans(episode);
  const times = cuts(episode);
  const line = items[index];
  if (type === 'add') {
    if (items.length >= 500) throw Error('Track is full');
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Expected a line object');
    const at = Number.isInteger(index) ? Math.max(0, Math.min(items.length, index)) : items.length;
    const duration = clamp(round(Number.isFinite(value.duration) ? value.duration : 2), 1, 30);
    const speaker = Number.isInteger(value.speaker) ? value.speaker : -1;
    if (speaker < -1 || speaker >= episode.cast.length) throw Error('Check speaker');
    const text = typeof value.text === 'string' ? value.text : '';
    if (!text.trim() && !value.silent) throw Error('Expected 1–240 characters');
    if (text.length > 240) throw Error('Expected 1–240 characters');
    const shot = value.shot ?? 'auto';
    if (!['auto', 'wide', 'left', 'right'].includes(shot)) throw Error('Check shot');
    const added = { speaker, text: value.silent && !text ? '' : text.trim(), duration, shot };
    if (value.silent) added.silent = true;
    if (value.audio) added.audio = value.audio;
    if (episode.stage) {
      added.actorId = episode.stage.actors[speaker]?.id ?? null;
      added.sceneId = value.sceneId ?? episode.stage.scenes[0].id;
      if (!episode.stage.scenes.some(s => s.id === added.sceneId)) throw Error('Unknown scene');
    }
    validateEpisodeAudio([added]);
    items.splice(at, 0, added);
    for (let i = 0; i < items.length; i++) {
      if (i === at || !items[i].parallel) continue;
      if (items[i].parallel.after >= at) items[i] = { ...items[i], parallel: { ...items[i].parallel, after: items[i].parallel.after + 1 } };
    }
    const shiftedDecisions = remapDecisionLines(episode.decisions, i => i >= at ? i + 1 : i);
    if (shiftedDecisions !== undefined) next.decisions = shiftedDecisions; else delete next.decisions;
    const atTime = times[at] ?? times.at(-1);
    applyRipple(episode, next, atTime, duration, opts);
    return next;
  }
  if (!line || !Number.isInteger(index)) throw Error('Select a clip');
  const span = list[index];
  const lineStart = span.start;
  const lineEnd = span.end;
  let delta = 0;
  if (type === 'duplicate') {
    if (items.length >= 500) throw Error('Track is full');
    const copy = structuredClone(line);
    items.splice(index + 1, 0, copy);
    for (let i = 0; i < items.length; i++) {
      if (!items[i].parallel) continue;
      if (items[i].parallel.after > index) items[i] = { ...items[i], parallel: { ...items[i].parallel, after: items[i].parallel.after + 1 } };
    }
    const duplicatedDecisions = remapDecisionLines(episode.decisions, i => i > index ? i + 1 : i);
    if (duplicatedDecisions !== undefined) next.decisions = duplicatedDecisions; else delete next.decisions;
    if (!line.parallel) delta = line.duration;
  } else if (type === 'delete') {
    if (items.length === 1) throw Error('Keep at least one line');
    if (items.some(other => other.parallel?.after === index)) throw Error('Delete overlapping lines before their anchor line');
    items.splice(index, 1);
    for (let i = 0; i < items.length; i++) {
      if (!items[i].parallel) continue;
      if (items[i].parallel.after > index) items[i] = { ...items[i], parallel: { ...items[i].parallel, after: items[i].parallel.after - 1 } };
    }
    const deletedDecisions = fixDecisionOffsets(remapDecisionLines(episode.decisions, i => i > index ? i - 1 : Math.min(i, items.length - 1)), items);
    if (deletedDecisions !== undefined) next.decisions = deletedDecisions; else delete next.decisions;
    if (!line.parallel) delta = -line.duration;
  } else if (type === 'move') {
    if (!Number.isInteger(value) || !items[value]) throw Error('Invalid line position');
    const order = items.map((_, i) => i);
    order.splice(index, 1);
    order.splice(value, 0, index);
    const newIndex = new Map(order.map((old, i) => [old, i]));
    items.splice(0, items.length, ...order.map(old => items[old]));
    for (const item of items) {
      if (!item.parallel) continue;
      item.parallel = { ...item.parallel, after: newIndex.get(item.parallel.after) };
    }
    for (let i = 0; i < items.length; i++) {
      const p = items[i].parallel;
      if (!p) continue;
      if (!(p.after < i) || items[p.after]?.parallel) throw Error('Keep overlapping lines after their anchor line');
    }
    const movedDecisions = remapDecisionLines(episode.decisions, i => newIndex.get(i));
    if (movedDecisions !== undefined) next.decisions = movedDecisions; else delete next.decisions;
  } else if (type === 'end') {
    if (!Number.isFinite(value)) throw Error('Enter a number');
    const duration = clamp(round(value - lineStart), 1, 30);
    items[index] = { ...line, duration };
    if (!line.parallel) delta = duration - line.duration;
  } else if (type === 'text') {
    if (typeof value !== 'string' || value.length > 240 || (!value.trim() && !line.silent)) throw Error('Dialogue must be 1–240 characters');
    items[index] = { ...line, text: line.silent && !value.trim() ? '' : value.trim() };
  } else if (type === 'parallel') {
    if (!episode.stage) throw Error('Parallel dialogue requires a stage episode');
    if (value === null || value === undefined) {
      const { parallel: _drop, ...rest } = line;
      items[index] = rest;
    } else {
      if (index === 0) throw Error('The first line cannot overlap an earlier line');
      const after = Number(value.after), at = round(Number(value.at ?? 0));
      if (!Number.isInteger(after) || after < 0 || after >= index || items[after].parallel) throw Error('Choose an earlier non-parallel anchor line');
      if (!Number.isFinite(at) || at < 0 || at > 15000) throw Error('Overlap offset must be 0–15000 s');
      items[index] = { ...line, parallel: { after, at } };
    }
  } else if (type === 'parallel-clear') {
    const { parallel: _drop, ...rest } = line;
    items[index] = rest;
  } else if (type === 'speaker') {
    if (!Number.isInteger(value) || value < -1 || value >= episode.cast.length) throw Error('Check speaker');
    const updated = { ...line, speaker: value };
    if (episode.stage) updated.actorId = episode.stage.actors[value]?.id ?? null;
    items[index] = updated;
  } else throw Error('Unsupported edit');
  if (ripple && delta) applyRipple(episode, next, lineEnd, delta, opts);
  return next;
}

function editCues(episode, index, type, value, opts) {
  const items = [...(episode.cues ?? [])];
  const next = { ...episode, cues: items };
  const item = items[index];
  if (type === 'add') {
    if (items.length >= 100) throw Error('Track is full');
    next.cues = normalizeCues([...items, value]);
    return next;
  }
  if (!item || !Number.isInteger(index)) throw Error('Select a clip');
  const start = item.start;
  const end = start + item.duration;
  const latest = 14999.999;
  if (type === 'duplicate') {
    if (items.length >= 100) throw Error('Track is full');
    const copy = { ...item };
    if (copy.start + copy.duration > 15000) copy.start = Math.max(0, 15000 - copy.duration);
    const candidate = copy.start;
    copy.start = Math.min(latest, round(end));
    if (copy.start < 0) copy.start = 0;
    items.splice(index + 1, 0, copy);
    if (copy.start + copy.duration > 15000) items[index + 1].start = Math.max(0, 15000 - copy.duration);
  } else if (type === 'delete') {
    items.splice(index, 1);
  } else if (type === 'title' || type === 'detail') {
    items[index] = normalizeCues([{ ...item, [type]: value }])[0];
  } else if (type === 'set') {
    if (!value || typeof value !== 'object') throw Error('Expected an object');
    items[index] = normalizeCues([{ ...item, ...value }])[0];
  } else {
    if (!Number.isFinite(value)) throw Error('Enter a number');
    if (type === 'move') items[index] = { ...item, start: clamp(round(value), 0, latest) };
    else if (type === 'end') items[index] = { ...item, duration: clamp(round(value - start), .1, 15000) };
    else if (type === 'start') {
      const position = clamp(round(value), Math.max(0, end - 15000), Math.min(latest, end - .1));
      items[index] = { ...item, start: position, duration: clamp(round(end - position), .1, 15000) };
    } else throw Error('Unsupported edit');
  }
  next.cues = ['title', 'detail', 'set'].includes(type) ? normalizeCues(items) : items;
  return next;
}

function editMarkers(episode, index, type, value, opts) {
  const items = [...(episode.markers ?? [])];
  const next = { ...episode, markers: items };
  if (type === 'add') {
    next.markers = normalizeMarkers([...items, value]);
    return next;
  }
  if (!Number.isInteger(index) || !items[index]) throw Error('Select a clip');
  const item = items[index];
  const latest = 15000;
  if (type === 'duplicate') {
    if (items.length >= 200) throw Error('Track is full');
    items.splice(index + 1, 0, { ...item, time: Math.min(latest, round(item.time + 1)) });
    next.markers = normalizeMarkers(items);
  } else if (type === 'delete') {
    items.splice(index, 1);
    next.markers = normalizeMarkers(items);
  } else if (type === 'label') {
    items[index] = normalizeMarkers([{ ...item, label: value }])[0];
    next.markers = normalizeMarkers(items);
  } else if (type === 'move') {
    if (!Number.isFinite(value)) throw Error('Enter a number');
    items[index] = { ...item, time: clamp(round(value), 0, latest) };
    next.markers = normalizeMarkers(items);
  } else throw Error('Unsupported edit');
  return next;
}

function editAudio(episode, index, type, value, opts) {
  const items = [...(episode.soundCues ?? [])];
  const next = { ...episode };
  const latest = 14999.9;
  if (type === 'add') {
    const id = value?.id ?? uniqueId('cue', new Set(items.map(c => c.id)));
    next.soundCues = normalizeSoundCues([...items, { kind: 'sfx', label: 'Sound cue', start: 0, duration: 2, gain: 1, ...value, id }]);
    return next;
  }
  const item = items[index];
  if (!item || !Number.isInteger(index)) throw Error('Select a clip');
  const start = item.start, end = start + item.duration;
  if (type === 'duplicate') {
    if (items.length >= 100) throw Error('Track is full');
    const copy = { ...item, id: uniqueId(item.id, new Set(items.map(c => c.id))) };
    copy.start = Math.min(latest, round(end));
    items.splice(index + 1, 0, copy);
  } else if (type === 'delete') {
    items.splice(index, 1);
  } else if (type === 'label') {
    items[index] = { ...item, label: value };
  } else if (type === 'kind') {
    items[index] = { ...item, kind: value };
  } else if (type === 'gain') {
    if (!Number.isFinite(value)) throw Error('Enter a number');
    items[index] = { ...item, gain: value };
  } else if (type === 'set') {
    if (!value || typeof value !== 'object') throw Error('Expected an object');
    items[index] = { ...item, ...value };
  } else if (type === 'move') {
    if (!Number.isFinite(value)) throw Error('Enter a number');
    items[index] = { ...item, start: clamp(round(value), 0, latest) };
  } else if (type === 'end') {
    if (!Number.isFinite(value)) throw Error('Enter a number');
    items[index] = { ...item, duration: clamp(round(value - start), .1, 15000) };
  } else if (type === 'start') {
    if (!Number.isFinite(value)) throw Error('Enter a number');
    const position = clamp(round(value), Math.max(0, end - 15000), Math.min(latest, end - .1));
    items[index] = { ...item, start: position, duration: clamp(round(end - position), .1, 15000) };
  } else throw Error('Unsupported edit');
  next.soundCues = normalizeSoundCues(items);
  return next;
}

function editTransitions(episode, index, type, value, opts) {
  const items = [...(episode.transitions ?? [])];
  const next = { ...episode };
  const ranges = sceneStartTimes(episode);
  if (type === 'add') {
    if (!episode.stage) throw Error('Transitions require a stage episode');
    const sceneId = value?.sceneId ?? episode.stage.scenes[0].id;
    if (!episode.stage.scenes.some(s => s.id === sceneId)) throw Error('Unknown stage scene');
    if (items.some(t => t.sceneId === sceneId)) throw Error('This scene already has a transition');
    if (items.length >= 100) throw Error('Track is full');
    next.transitions = normalizeTransitions([...items, { type: 'fade', duration: .6, ...value, sceneId }], episode.stage.scenes);
    return next;
  }
  const item = items[index];
  if (!item || !Number.isInteger(index)) throw Error('Select a clip');
  const range = ranges.get(item.sceneId) || { start: 0 };
  const start = range.start, end = start + item.duration;
  if (type === 'delete') items.splice(index, 1);
  else if (type === 'type') items[index] = { ...item, type: value };
  else if (type === 'end' || type === 'duration') {
    const raw = type === 'end' ? Number(value) - start : Number(value);
    if (!Number.isFinite(raw)) throw Error('Enter a number');
    items[index] = { ...item, duration: clamp(round(raw), 0, 30) };
  } else if (type === 'set') {
    if (!value || typeof value !== 'object') throw Error('Expected an object');
    items[index] = { ...item, ...value, sceneId: item.sceneId };
    if (items[index].duration !== undefined) items[index].duration = clamp(round(Number(items[index].duration)), 0, 30);
  } else if (type === 'move') throw Error('Transitions stay at the start of their scene');
  else throw Error('Unsupported edit');
  next.transitions = normalizeTransitions(items, episode.stage?.scenes);
  return next;
}

function editPerformances(episode, index, type, value, opts) {
  const items = performanceItems(episode);
  const next = { ...episode, lines: [...episode.lines] };
  const validClip = clip => {
    if (!lineClipAllowed(episode, clip)) throw Error(`Unknown animation ${clip}`);
  };
  if (type === 'add') {
    const lineIndex = value?.lineIndex;
    if (!Number.isInteger(lineIndex) || !episode.lines[lineIndex]) throw Error('Select a line');
    const clip = value.clip ?? 'idle';
    validateClip:
    validClip(clip);
    if (clip === 'auto') throw Error('Choose a performance clip');
    if (episode.stage) {
      const actorId = value.actorId ?? episode.lines[lineIndex].actorId;
      next.lines[lineIndex] = setLineClip(episode.lines[lineIndex], episode, actorId, undefined, clip);
    } else {
      const actorIndex = Number.isInteger(value.actorIndex) ? value.actorIndex : 0;
      next.lines[lineIndex] = setLineClip(episode.lines[lineIndex], episode, null, actorIndex, clip);
    }
    return next;
  }
  const item = items[index];
  if (!item || !Number.isInteger(index)) throw Error('Select a clip');
  if (type === 'delete') {
    next.lines[item.lineIndex] = setLineClip(episode.lines[item.lineIndex], episode, item.actorId, item.actorIndex, 'auto');
  } else if (type === 'set' || type === 'clip') {
    const clip = type === 'set' ? value?.clip : value;
    validateClip(clip);
    next.lines[item.lineIndex] = setLineClip(episode.lines[item.lineIndex], episode, item.actorId, item.actorIndex, clip);
  } else if (type === 'move' || type === 'duplicate') {
    let target = type === 'duplicate' ? item.lineIndex + 1 : Number(value?.lineIndex ?? value);
    if (!Number.isInteger(target) || !episode.lines[target]) throw Error('Select a target line');
    if (type === 'duplicate') {
      if (target >= episode.lines.length) throw Error('No following line');
      const existing = performanceItems(episode).some(p => p.lineIndex === target && p.actorId === item.actorId && p.actorIndex === item.actorIndex);
      if (existing) throw Error('Target line already has a performance for this actor');
    }
    next.lines[item.lineIndex] = setLineClip(episode.lines[item.lineIndex], episode, item.actorId, item.actorIndex, 'auto');
    next.lines[target] = setLineClip(episode.lines[target], episode, item.actorId, item.actorIndex, item.clip);
  } else throw Error('Unsupported edit');
  return next;
}

// Structured batch/selection operations. Each item is {track,index}.
function requireUnlocked(items, locked, extra = []) {
  for (const key of [...new Set([...items.map(i => i.track), ...extra])]) {
    if (!TRACKS.includes(key)) throw Error('Track locked or unavailable');
    if (locked[key]) throw Error('Track locked or unavailable');
  }
}

export function deleteSelection(episode, items, opts = {}) {
  const { locked = {} } = opts;
  let next = episode;
  const groups = new Map();
  for (const item of items) {
    if (!TRACKS.includes(item.track)) throw Error('Track locked or unavailable');
    if (!groups.has(item.track)) groups.set(item.track, []);
    groups.get(item.track).push(item);
  }
  requireUnlocked(items, locked);
  const touch = new Set(groups.keys());
  // lines last so index remapping does not disturb other tracks
  const order = [...groups.keys()].sort((a, b) => (a === 'lines') - (b === 'lines'));
  for (const track of order) {
    let list = groups.get(track);
    if (track === 'lines') list = list.filter(i => i.index !== undefined).sort((a, b) => b.index - a.index);
    else if (track === 'placements' || track === 'props') {
      // flatten index: delete descending, recompute after each removal
      list = [...list].sort((a, b) => b.index - a.index);
      for (const item of list) next = editTimeline(next, { track, index: item.index, type: 'delete' }, opts);
      continue;
    } else if (track === 'performances') {
      list = [...list].sort((a, b) => b.index - a.index);
      for (const item of list) {
        const current = performanceItems(next);
        if (!current[item.index]) continue;
        next = editTimeline(next, { track, index: item.index, type: 'delete' }, opts);
      }
      continue;
    } else if (track === 'camera') continue;
    else list = [...list].sort((a, b) => b.index - a.index);
    const seen = new Set();
    for (const item of list) {
      if (seen.has(item.index)) continue;
      seen.add(item.index);
      if (track === 'decisions' && item.key !== undefined) continue;
      next = editTimeline(next, { track, index: item.index, type: 'delete' }, opts);
    }
  }
  return next;
}

// Move several timed clips by delta seconds (snap/ripple options are applied per edited clip).
export function moveSelection(episode, items, delta, opts = {}) {
  const { locked = {} } = opts;
  if (!Number.isFinite(delta)) throw Error('Enter a number');
  requireUnlocked(items, locked);
  let next = episode;
  const list = spans(episode);
  const seen = new Set();
  for (const item of items) {
    const key = item.track + ':' + item.index + ':' + (item.key ?? '');
    if (seen.has(key)) continue;
    seen.add(key);
    if (item.track === 'markers' || item.track === 'cues' || item.track === 'audio') {
      const source = item.track === 'audio' ? next.soundCues : next[item.track];
      const entry = source?.[item.index];
      if (!entry) throw Error('Select a clip');
      const current = item.track === 'markers' ? entry.time : entry.start;
      next = editTimeline(next, { track: item.track, index: item.index, type: 'move', value: round(current + delta) }, opts);
    } else if (item.track === 'placements' || item.track === 'props') {
      const info = stageTrack(next, item.track)[item.index];
      if (!info) throw Error('Select a clip');
      if (item.key !== undefined && item.key !== null) {
        const p = info.item.path?.[item.key];
        if (!p) throw Error('Select a path key');
        next = editTimeline(next, { track: item.track, index: item.index, type: 'key-move', value: { keyIndex: item.key, at: round(p.at + delta) } }, opts);
      } else {
        next = editTimeline(next, { track: item.track, index: item.index, type: 'move', value: round(info.start + delta) }, opts);
      }
    } else if (item.track === 'decisions') {
      const entry = next.decisions?.[item.index];
      if (!entry) throw Error('Select a clip');
      next = editTimeline(next, { track: 'decisions', index: item.index, type: 'move', value: round(decisionTime(list, entry) + delta) }, opts);
    } else throw Error('This clip cannot move freely on the timeline');
  }
  return next;
}

// Apply structured operations atomically (pure: the input episode is never mutated).
export function applyTimeline(episode, operations, opts = {}) {
  if (!Array.isArray(operations)) throw Error('Expected an operations array');
  let next = structuredClone(episode);
  for (const op of operations) {
    if (!op || typeof op !== 'object') throw Error('Invalid operation');
    if (op.type === 'delete-selection') next = deleteSelection(next, op.items || [], opts);
    else if (op.type === 'move-selection') next = moveSelection(next, op.items || [], op.delta, opts);
    else if (op.type === 'paste') next = pasteItems(next, op.clipboard, op, opts);
    else next = editTimeline(next, op, opts);
  }
  return next;
}

// Copy selected clips into a serializable clipboard with offsets from the earliest start.
export function copyItems(episode, items) {
  const list = spans(episode);
  const stage = { placements: stageTrack(episode, 'placements'), props: stageTrack(episode, 'props') };
  const entries = [];
  for (const item of items) {
    if (['markers', 'cues', 'audio'].includes(item.track)) {
      const source = item.track === 'audio' ? episode.soundCues : episode[item.track];
      const entry = source?.[item.index];
      if (!entry) throw Error('Select a clip');
      entries.push({ kind: 'timed', track: item.track, time: item.track === 'markers' ? entry.time : entry.start, data: structuredClone(entry) });
    } else if (item.track === 'lines') {
      const line = episode.lines[item.index];
      if (!line) throw Error('Select a clip');
      entries.push({ kind: 'line', time: list[item.index].start, data: structuredClone(line) });
    } else if (item.track === 'camera') {
      const line = episode.lines[item.index];
      if (!line) throw Error('Select a clip');
      entries.push({ kind: 'camera', time: list[item.index].start, data: { shot: line.shot ?? 'auto', ...(line.focus !== undefined ? { focus: [...line.focus] } : {}), ...(line.zoom !== undefined ? { zoom: line.zoom } : {}), ...(line.camera !== undefined ? { camera: structuredClone(line.camera) } : {}) } });
    } else if (item.track === 'performances') {
      const current = performanceItems(episode)[item.index];
      if (!current) throw Error('Select a clip');
      entries.push({ kind: 'performance', time: current.start, data: { actorId: current.actorId, actorIndex: current.actorIndex, clip: current.clip } });
    } else if (item.track === 'placements' || item.track === 'props') {
      const info = stage[item.track][item.index];
      if (!info) throw Error('Select a clip');
      if (item.key !== undefined && item.key !== null) {
        const key = info.item.path?.[item.key];
        if (!key) throw Error('Select a path key');
        entries.push({ kind: 'pathkey', track: item.track, time: key.at, data: { actorId: item.track === 'placements' ? info.item.actorId : undefined, propId: item.track === 'props' ? info.item.id : undefined, key: structuredClone(key) } });
      } else throw Error('Copy a path key or a timed clip; whole stage clips are scene-bound');
    } else throw Error('This clip cannot be copied');
  }
  if (!entries.length) throw Error('Select a clip');
  const base = Math.min(...entries.map(e => e.time));
  return { version: 1, entries: entries.map(e => ({ ...e, offset: round(e.time - base) })) };
}

export function pasteItems(episode, clipboard, { at = 0, afterLine } = {}, { locked = {}, ripple = true, rippleTracks } = {}) {
  if (!clipboard || clipboard.version !== 1 || !Array.isArray(clipboard.entries) || !clipboard.entries.length) throw Error('Clipboard is empty');
  const opts = { locked, ripple, rippleTracks };
  let next = episode;
  const origin = Number.isFinite(at) ? at : 0;
  const order = [...clipboard.entries.keys()].sort((a, b) => clipboard.entries[a].offset - clipboard.entries[b].offset);
  // Insert lines first at one insertion point so they stay contiguous.
  const lineEntries = order.filter(i => clipboard.entries[i].kind === 'line');
  if (lineEntries.length) {
    if (locked.lines) throw Error('Track locked or unavailable');
    const base = Number.isInteger(afterLine) ? afterLine + 1 : next.lines.length;
    let step = 0;
    for (const i of lineEntries) {
      const entry = clipboard.entries[i];
      const data = structuredClone(entry.data);
      delete data.parallel;
      next = editTimeline(next, { track: 'lines', index: base + step, type: 'add', value: data }, opts);
      step++;
    }
  }
  for (const i of order) {
    const entry = clipboard.entries[i];
    const time = round(origin + entry.offset);
    if (entry.kind === 'timed') {
      const track = entry.track;
      if (locked[track]) throw Error('Track locked or unavailable');
      if (track === 'markers') {
        next = editTimeline(next, { track, type: 'add', value: { time: clamp(time, 0, 15000), label: entry.data.label } }, opts);
      } else if (track === 'cues') {
        next = editTimeline(next, { track, type: 'add', value: { ...structuredClone(entry.data), start: clamp(time, 0, 14999.9) } }, opts);
      } else {
        const used = new Set((next.soundCues || []).map(c => c.id));
        const data = { ...structuredClone(entry.data), id: uniqueId(entry.data.id, used), start: clamp(time, 0, 14999.9) };
        next = editTimeline(next, { track: 'audio', type: 'add', value: data }, opts);
      }
    } else if (entry.kind === 'camera') {
      if (locked.camera) throw Error('Track locked or unavailable');
      const target = Number.isInteger(afterLine) ? afterLine : 0;
      next = editTimeline(next, { track: 'camera', index: target, type: 'set', value: entry.data }, opts);
    } else if (entry.kind === 'performance') {
      if (locked.performances) throw Error('Track locked or unavailable');
      const target = Number.isInteger(afterLine) ? afterLine : 0;
      if (locked.lines) throw Error('Track locked or unavailable');
      next = editTimeline(next, { track: 'performances', type: 'add', value: { lineIndex: target, actorId: entry.data.actorId ?? undefined, actorIndex: entry.data.actorIndex, clip: entry.data.clip } }, opts);
    } else if (entry.kind === 'pathkey') {
      const track = entry.track;
      if (locked[track]) throw Error('Track locked or unavailable');
      const items = stageTrack(next, track);
      const index = items.findIndex(info => track === 'placements' ? info.item.actorId === entry.data.actorId : info.item.id === entry.data.propId);
      if (index < 0) throw Error('The target stage clip no longer exists');
      next = editTimeline(next, { track, index, type: 'key-add', value: { ...entry.data.key, at: clamp(time, 0, 15000) } }, opts);
    }
  }
  return next;
}

// Track slices support lock comparison and selective undo (restoring one track from history).
export function trackSlice(episode, track) {
  switch (track) {
    case 'lines': return structuredClone(episode.lines);
    case 'cues': return structuredClone(episode.cues);
    case 'markers': return structuredClone(episode.markers);
    case 'audio': return structuredClone(episode.soundCues);
    case 'transitions': return structuredClone(episode.transitions);
    case 'decisions': return structuredClone(episode.decisions);
    case 'camera': return episode.lines.map(l => [l.shot, l.focus, l.zoom, l.camera]);
    case 'performances': return episode.lines.map(l => [l.clips, l.performances]);
    case 'placements': return structuredClone((episode.stage?.scenes || []).map(s => s.placements));
    case 'props': return structuredClone((episode.stage?.scenes || []).map(s => s.props));
    default: return undefined;
  }
}

export function changedTracks(before, after) {
  const changed = [];
  for (const track of TRACKS) {
    if (JSON.stringify(trackSlice(before, track)) !== JSON.stringify(trackSlice(after, track))) changed.push(track);
  }
  return changed;
}

export function withTrackSlice(episode, track, slice) {
  const next = structuredClone(episode);
  switch (track) {
    case 'lines': next.lines = structuredClone(slice); break;
    case 'cues': if (slice === undefined) delete next.cues; else next.cues = structuredClone(slice); break;
    case 'markers': if (slice === undefined) delete next.markers; else next.markers = structuredClone(slice); break;
    case 'audio': if (slice === undefined) delete next.soundCues; else next.soundCues = structuredClone(slice); break;
    case 'transitions': if (slice === undefined) delete next.transitions; else next.transitions = structuredClone(slice); break;
    case 'decisions': if (!slice) delete next.decisions; else next.decisions = structuredClone(slice); break;
    case 'camera':
      next.lines = next.lines.map((line, i) => {
        const [shot, focus, zoom, camera] = slice[i] || [];
        const out = { ...line, shot: shot ?? 'auto' };
        for (const key of ['focus', 'zoom', 'camera']) {
          const v = { focus, zoom, camera }[key];
          if (v === undefined) delete out[key]; else out[key] = structuredClone(v);
        }
        return out;
      });
      break;
    case 'performances':
      next.lines = next.lines.map((line, i) => {
        const [clips, performances] = slice[i] || [];
        const out = { ...line };
        delete out.clips; delete out.performances;
        if (clips !== undefined) out.clips = structuredClone(clips);
        if (performances !== undefined) out.performances = structuredClone(performances);
        return out;
      });
      break;
    case 'placements':
    case 'props': {
      if (!next.stage) break;
      const key = track;
      next.stage.scenes = next.stage.scenes.map((scene, i) => ({ ...scene, [key]: structuredClone(slice[i] ?? []) }));
      break;
    }
    default: throw Error('Unknown track');
  }
  return next;
}

// Restore only one track from a historical snapshot, leaving all other tracks current.
export function restoreTrack(episode, snapshot, track) {
  if (!TRACKS.includes(track)) throw Error('Unknown track');
  return withTrackSlice(episode, track, trackSlice(snapshot, track));
}

// Structured capability list for agents and the timeline UI.
export const timelineCapabilities = {
  version: 1,
  tracks: TRACKS,
  lineOps: ['add', 'duplicate', 'delete', 'move', 'end', 'text', 'speaker', 'parallel', 'parallel-clear'],
  overlayOps: {
    cues: ['add', 'duplicate', 'delete', 'move', 'start', 'end', 'title', 'detail', 'set'],
    markers: ['add', 'duplicate', 'delete', 'move', 'label'],
    audio: ['add', 'duplicate', 'delete', 'move', 'start', 'end', 'label', 'kind', 'gain', 'set'],
    transitions: ['add', 'delete', 'type', 'end', 'duration', 'set'],
  },
  stageOps: ['move', 'start', 'end', 'set', 'delete', 'add', 'path-clear', 'key-add', 'key-move', 'key-set', 'key-delete'],
  performanceOps: ['add', 'delete', 'set', 'clip', 'move', 'duplicate'],
  cameraOps: ['set', 'clear', 'shot', 'focus', 'zoom', 'camera'],
  decisionOps: ['add', 'delete', 'move', 'set', 'title', 'detail', 'openSeconds', 'default', 'options'],
  batch: ['applyTimeline', 'deleteSelection', 'moveSelection', 'copyItems', 'pasteItems', 'restoreTrack', 'changedTracks'],
  existingEndpoints: { save: 'POST /api/tv {revision,operations:[{type:"episode.save",episode}]}', coverage: 'POST /api/tv/coverage {episode,options}', choreograph: 'POST /api/tv/choreograph {episode,options}', apply: 'POST /api/tv/apply {episode,selections}', revisions: '/api/tv/revisions (snapshot/lock/unlock)' }
};
