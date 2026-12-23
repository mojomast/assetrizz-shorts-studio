import { position, toStage } from './stage.mjs';
import {
  directEpisode, directCoverage, previewDirection, applyDirection, formats, formatProfiles,
  formatsForKind, coverageTemplates, coveragePack, searchCoverageLibrary, shotTypes, unsupportedShotTypes,
  applyCinematography, buildShotPlan, planDebateCoverage, planDocumentaryCoverage, preserveRequestedCamera,
  extendedShotTypes, wantsDramaticEndingPush,
} from './camera-director.mjs';

// Classic editorial strategies keep their original planner (and exact legacy
// output); the format strategies are served by the automatic camera director.
export const classicStrategies = ['balanced', 'dialogue', 'ensemble', 'reaction'];
export const strategies = [...classicStrategies, ...formats];
export {
  directEpisode, directCoverage, previewDirection, applyDirection, formats, formatProfiles,
  formatsForKind, coverageTemplates, coveragePack, searchCoverageLibrary, shotTypes, unsupportedShotTypes,
  applyCinematography, buildShotPlan, planDebateCoverage, planDocumentaryCoverage, preserveRequestedCamera,
  extendedShotTypes, wantsDramaticEndingPush,
};

// Eight reusable directing strategy presets layered on the four base strategies.
// Each record is declarative JSON so it can also be published as an `other`
// library item (kind: "coverage-strategy") and previewed through planCoverage.
export const directingPresets = Object.freeze([
  Object.freeze({
    id: 'sitcom', kind: 'coverage-strategy', format: 'sitcom', name: 'Sitcom multi-cam', base: 'ensemble',
    description: 'Open on the room, hold generous two-shots through banter, and button the scene on a wide.',
    pacing: Object.freeze({ minHold: 2.2, masterInterval: 11, zoom: 1.72 }),
    rules: Object.freeze({ openingMaster: true, partnerShots: true, closingButton: true, singleZoomScale: 1.08 })
  }),
  Object.freeze({
    id: 'documentary', kind: 'coverage-strategy', format: 'documentary', name: 'Documentary slow reveal', base: 'balanced',
    description: 'Open on the object or wide master, let singles breathe for four seconds, and close on a wide.',
    pacing: Object.freeze({ minHold: 4.2, masterInterval: 20, zoom: 1.55, insertZoom: 2.3 }),
    rules: Object.freeze({ openingMaster: true, propOpening: true, closingButton: true })
  }),
  Object.freeze({
    id: 'debate', kind: 'coverage-strategy', format: 'debate', name: 'Debate alternating singles', base: 'dialogue',
    description: 'Establish both sides wide, then cut strictly on every speaker change and close on a wide.',
    pacing: Object.freeze({ minHold: 1.2, masterInterval: 16, zoom: 2.1 }),
    rules: Object.freeze({ openingMaster: true, cutOnSpeakerChange: true, closingButton: true })
  }),
  Object.freeze({
    id: 'news', kind: 'coverage-strategy', format: 'news', name: 'News desk anchor coverage', base: 'balanced',
    description: 'Anchor-led singles at a crisp news zoom with regular wide returns for graphics and tosses.',
    pacing: Object.freeze({ minHold: 2.6, masterInterval: 14, zoom: 1.9 }),
    rules: Object.freeze({ openingMaster: true, singleZoomScale: 1.08 })
  }),
  Object.freeze({
    id: 'mystery', kind: 'coverage-strategy', format: 'mystery', name: 'Mystery clue and reaction', base: 'reaction',
    description: 'Open on the clue prop, then favor tight listener reactions and close the reveal on a wide.',
    pacing: Object.freeze({ minHold: 2.8, masterInterval: 18, zoom: 2.35, insertZoom: 3.1 }),
    rules: Object.freeze({ openingMaster: true, propOpening: true, closingButton: true })
  }),
  Object.freeze({
    id: 'game-show', kind: 'coverage-strategy', format: 'game-show', name: 'Game-show quick cuts', base: 'ensemble',
    description: 'Fast partner two-shots with a wide reset every six seconds and a tight closer on the final answer.',
    pacing: Object.freeze({ minHold: 0.7, masterInterval: 6, zoom: 1.45, insertZoom: 2 }),
    rules: Object.freeze({ openingMaster: true, partnerShots: true, lastLineClose: 1.85 })
  }),
  Object.freeze({
    id: 'educational', kind: 'coverage-strategy', format: 'educational', name: 'Educational demo first', base: 'dialogue',
    description: 'Show the demonstration prop first, hold on each explanation, and return wide for the recap.',
    pacing: Object.freeze({ minHold: 3.2, masterInterval: 22, zoom: 1.75, insertZoom: 2.45 }),
    rules: Object.freeze({ openingMaster: true, propOpening: true, partnerShots: true, cutOnSpeakerChange: false, closingButton: true })
  }),
  Object.freeze({
    id: 'action', kind: 'coverage-strategy', format: 'action', name: 'Action punch-in', base: 'balanced',
    description: 'Skip the establishing master, punch in tight, cut on every speaker change and reset wide every five seconds.',
    pacing: Object.freeze({ minHold: 0.5, masterInterval: 5, zoom: 2.3 }),
    rules: Object.freeze({ openingMaster: false, cutOnSpeakerChange: true, singleZoomScale: 1.12 })
  })
]);

const presetsByName = new Map(directingPresets.map(preset => [preset.id, preset]));
export function coveragePreset(id) { return presetsByName.get(id) ?? null; }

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
  if (options === null || typeof options !== 'object' || Array.isArray(options)) throw Error('Invalid coverage options');
  const requested = options.strategy ?? options.format;
  if (typeof requested === 'string' && formats.includes(requested)) return directEpisode(episode, options).episode;
  const result = toStage(episode);
  const { strategy = 'balanced', overrides = {}, preserve = false } = options;
  const preset = typeof strategy === 'string' ? coveragePreset(strategy) : null;
  const base = preset ? preset.base : strategy;
  const rule = preset?.rules ?? {};
  const [hold, reset, size] = preset
    ? [preset.pacing.minHold, preset.pacing.masterInterval, preset.pacing.zoom]
    : styles[result.kind];
  const { minHold = hold, masterInterval = reset, zoom = size } = options;
  if (!(strategies.includes(strategy) || preset) || typeof preserve !== 'boolean' ||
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
    const single = (actor, factor = 1) => ({ shot: 'auto', focus: [actor.id],
      zoom: Math.max(1, Math.min(4, Math.round(zoom * factor / actor.scale * 100) / 100)) });
    const propOpening = (rule.propOpening && opening && speaker && scene.props.length)
      ? { shot: 'auto', focus: [scene.props[0].id],
          zoom: Math.max(1, Math.min(4, Math.round((preset.pacing.insertZoom ?? zoom) * 100) / 100)) }
      : null;
    const openingWide = base !== 'dialogue' ? rule.openingMaster !== false : rule.openingMaster === true;
    function choose() {
      if (Object.hasOwn(overrides,i)) return override(overrides[i], scene, actors);
      if (line.camera || (preserve && (line.focus?.length || line.zoom != null || (line.shot && line.shot !== 'auto')))) return null;
      if (propOpening) return propOpening;
      if (action || !speaker || away >= masterInterval) return wide;
      if (opening && openingWide && cast.length > 1) return wide;
      if (listener && (base === 'ensemble' || rule.partnerShots) && !rule.noPartnerShots) return { shot: 'auto', focus: [speaker.id,listener.id].sort() };
      if (rule.closingButton && i === result.lines.length-1 && cast.length > 1) return wide;
      const changedSpeaker = lastVoice !== undefined && lastVoice !== speaker.id;
      const holdAllowed = !(rule.cutOnSpeakerChange && changedSpeaker);
      if (!opening && !previous.camera && holdAllowed && (held < minHold || line.duration < minHold * .6) &&
          previous.focus?.every(id => cast.some(a => a.id === id))) return previous;
      if (listener && base === 'reaction' && lastVoice !== speaker.id) return single(listener);
      if (listener && base === 'balanced' && result.kind === 'comedy' && i === result.lines.length-1) return wide;
      if (rule.lastLineClose && i === result.lines.length-1) return single(speaker, rule.lastLineClose);
      return single(speaker, rule.singleZoomScale ?? 1);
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
