import { normalizeCues } from './graphics.mjs';

// Episode time is in seconds. Lines are contiguous; overlays have absolute times.
export function normalizeMarkers(value) {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.length > 200) throw Error('Expected up to 200 markers');
  return Array.from(value, item => {
    const {time, label} = item ?? {};
    if (!Number.isFinite(time) || time < 0 || time > 15000 || typeof label !== 'string' ||
        !label.trim() || label.length > 80) throw Error('Markers need a time (0–15000 s) and label (1–80 characters)');
    return {time, label:label.trim().replace(/\s+/g,' ')};
  });
}

export const round = t => Math.round(t * 1000) / 1000;
export const clamp = (t, min, max) => Math.max(min, Math.min(max, t));
export function cuts(episode) {
  const times = [0];
  for (const line of episode.lines) times.push(times.at(-1) + line.duration);
  return times;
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
export function addCues(episode, cues, {locked = {}} = {}) {
  if (locked.cues) throw Error('Track locked or unavailable');
  const incoming = (Array.isArray(cues) ? cues : [cues]).filter(Boolean);
  if (!incoming.length) throw Error('Add at least one graphic');
  const existing = episode.cues ?? [];
  if (existing.length + incoming.length > 100) throw Error('Graphic track is full');
  return {...episode, cues: normalizeCues([...existing, ...incoming])};
}

// Copy only changed tracks, so history can share WAVs and compare track identities for locks.
export function editTimeline(episode, {track, index, type, value}, {locked = {}, ripple = true} = {}) {
  if (!['lines','markers','cues'].includes(track) || locked[track]) throw Error('Track locked or unavailable');
  const items = [...(episode[track] ?? [])];
  const next = {...episode, [track]:items};
  const item = items[index];
  if (type === 'add' && track === 'markers') {
    next.markers = normalizeMarkers([...items, value]);
    return next;
  }
  if (!item || !Number.isInteger(index)) throw Error('Select a clip');
  const line = track === 'lines', marker = track === 'markers';
  const times = cuts(episode);
  const start = line ? times[index] : marker ? item.time : item.start;
  const end = start + (item.duration ?? 0);
  const field = marker ? 'time' : 'start';
  const latest = marker ? 15000 : 14999.999;
  let delta = 0;
  if (type === 'duplicate') {
    if (items.length >= (line ? 500 : marker ? 200 : 100)) throw Error('Track is full');
    const copy = {...item};
    if (!line) copy[field] = Math.min(latest, round(end + (marker ? 1 : 0)));
    items.splice(index + 1, 0, copy);
    if (line) delta = item.duration;
  } else if (type === 'delete') {
    if (line && items.length === 1) throw Error('Keep at least one line');
    items.splice(index, 1);
    if (line) delta = -item.duration;
  } else if (type === 'label' && marker) {
    items[index] = normalizeMarkers([{...item, label:value}])[0];
  } else if ((type === 'title' || type === 'detail') && track === 'cues') {
    const edited = normalizeCues([{...item, [type]:value}])[0];
    items[index] = edited;
  } else {
    if (!Number.isFinite(value)) throw Error('Enter a number');
    if (type === 'move' && line) {
      if (!Number.isInteger(value) || !items[value]) throw Error('Invalid line position');
      items.splice(index, 1);
      items.splice(value, 0, item);
    } else if (type === 'move') {
      items[index] = {...item,[field]:clamp(round(value),0,latest)};
    } else if (type === 'end' && !marker) {
      const duration = clamp(round(value - start), line ? 1 : .1, line ? 30 : 15000);
      items[index] = {...item,duration};
      if (line) delta = duration - item.duration;
    } else if (type === 'start' && !line && !marker) {
      const position = clamp(round(value),Math.max(0,end-15000),Math.min(latest,end-.1));
      items[index] = {...item,start:position,duration:clamp(round(end-position),.1,15000)};
    } else throw Error('Unsupported edit');
  }
  if (ripple && delta) {
    for (const key of ['markers','cues']) {
      if (locked[key] || !episode[key]) continue;
      const prop = key === 'markers' ? 'time' : 'start';
      if (!episode[key].some(entry => entry[prop] >= end - 1e-8)) continue;
      next[key] = episode[key].map(entry => {
        if (entry[prop] < end - 1e-8) return entry;
        const time = round(entry[prop] + delta);
        if (time > 15000 || (key === 'cues' && time === 15000)) throw Error('Ripple exceeds timeline limit');
        return {...entry,[prop]:time};
      });
    }
  }
  return next;
}
