import { position, toStage } from './stage.mjs';

export const strategies = ['balanced', 'dialogue', 'ensemble', 'reaction'];
// Minimum hold, seconds before returning to the master, single magnification.
const styles = {
  news: [3, 18, 1.85], talk: [2, 13, 2.15], comedy: [1.5, 9, 2.2],
  game: [1, 7, 1.8], documentary: [4, 15, 1.65]
};
const wide = { shot: 'wide', focus: [], zoom: 1 };

function blocking(scene, actors, start, end) {
  const cast = [];
  let action = false;
  for (const p of scene.placements) {
    const actor = actors.get(p.actorId);
    if (!actor || actor.hidden || p.start >= end || p.end <= start) continue;
    // Keep entrances, exits, and crossings in the master. Include interior
    // path keys so an out-and-back move can't vanish between samples.
    if (p.start > start || p.end < end) { action = true; continue; }
    const a = position(p, start), b = position(p, end - 1e-6);
    const moved = point => Math.hypot(point.x - a.x, point.y - a.y) > 115;
    if (moved(b) || p.path?.some(k => k.at > start && k.at < end && moved(k))) action = true;
    if ([a,b].some(q => q.x < 0 || q.x > 1280 || q.y < 0 || q.y > 720)) continue;
    cast.push({ id: actor.id, x: a.x, scale: (actor.rig?.scale ?? 1) * (a.scale ?? 1) });
  }
  return { cast, action };
}

function override(value, scene, actors) {
  const { shot = 'auto', focus = [], zoom } = value ?? {};
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).some(k => !['shot','focus','zoom'].includes(k)) ||
      !['auto','wide','left','right'].includes(shot) ||
      !Array.isArray(focus) || focus.length > 4096 ||
      !focus.every(id => actors.has(id) || scene.props.some(p => p.id === id)) ||
      (zoom !== undefined && !(Number.isFinite(zoom) && zoom >= .5 && zoom <= 5))) {
    throw Error('Invalid coverage override');
  }
  return { shot, focus: [...focus], zoom };
}

export function planCoverage(episode, options = {}) {
  const result = toStage(episode);
  const { strategy = 'balanced', overrides = {}, preserve = false } = options;
  const [hold, reset, size] = styles[result.kind];
  const { minHold = hold, masterInterval = reset, zoom = size } = options;
  if (!strategies.includes(strategy) || typeof preserve !== 'boolean' ||
      ![minHold, masterInterval, zoom].every(Number.isFinite) || minHold < 0 || minHold > 30 ||
      masterInterval < 1 || masterInterval > 120 || zoom < 1 || zoom > 4 ||
      !overrides || typeof overrides !== 'object' ||
      Object.keys(overrides).some(k => !/^(0|[1-9]\d*)$/.test(k) || +k >= result.lines.length)) {
    throw Error('Invalid coverage options');
  }
  const actors = new Map(result.stage.actors.map(a => [a.id,a]));
  const scenes = new Map(result.stage.scenes.map(s => [s.id,s]));
  let start = 0, held = 0, away = 0, previous, lastVoice;
  for (const [i,line] of result.lines.entries()) {
    const scene = scenes.get(line.sceneId), end = start + line.duration;
    const opening = previous?.sceneId !== scene.id;
    if (opening) { lastVoice = null; away = held = 0; }
    const { cast, action } = blocking(scene, actors, start, end);
    const speaker = !line.silent && cast.find(a => a.id === line.actorId);
    const listener = speaker && (cast.find(a => a.id === lastVoice && a !== speaker) ??
      cast.filter(a => a !== speaker).sort((a,b) => Math.abs(a.x-speaker.x)-Math.abs(b.x-speaker.x))[0]);
    const single = actor => ({ shot: 'auto', focus: [actor.id],
      zoom: Math.max(1, Math.min(4, Math.round(zoom / actor.scale * 100) / 100)) });
    function choose() {
      if (Object.hasOwn(overrides,i)) return override(overrides[i], scene, actors);
      if (line.camera || (preserve && (line.focus?.length || line.zoom != null || (line.shot && line.shot !== 'auto')))) return null;
      if (action || !speaker || away >= masterInterval) return wide;
      if (opening && strategy !== 'dialogue' && cast.length > 1) return wide;
      if (strategy === 'ensemble' && listener) return { shot: 'auto', focus: [speaker.id,listener.id].sort() };
      if (!opening && !previous.camera && (held < minHold || line.duration < minHold * .6) &&
          previous.focus?.every(id => cast.some(a => a.id === id))) return previous;
      if (listener && strategy === 'reaction' && lastVoice !== speaker.id) return single(listener);
      if (listener && strategy === 'balanced' && result.kind === 'comedy' && i === result.lines.length-1) return wide;
      return single(speaker);
    }
    const frame = choose();
    if (frame) {
      delete line.camera;
      line.shot = frame.shot;
      line.focus = [...frame.focus];
      if (frame.zoom == null) delete line.zoom;
      else line.zoom = frame.zoom;
    }
    const same = !opening && !line.camera && !previous.camera && previous.shot === line.shot &&
      previous.zoom === line.zoom && JSON.stringify(previous.focus) === JSON.stringify(line.focus);
    held = (same ? held : 0) + line.duration;
    away = !line.camera && line.shot === 'wide' && !line.focus?.length ? 0 : away + line.duration;
    if (speaker) lastVoice = speaker.id;
    previous = line;
    start = end;
  }
  return result;
}
