import { position, toStage } from './stage.mjs';
import {
  directEpisode, directCoverage, previewDirection, applyDirection, formats, formatProfiles,
  formatsForKind, coverageTemplates, coveragePack, searchCoverageLibrary, shotTypes, unsupportedShotTypes,
  applyCinematography, buildShotPlan, planDebateCoverage, planDocumentaryCoverage, preserveRequestedCamera,
  extendedShotTypes, wantsDramaticEndingPush,
  planSceneCinematography, shotIntentions, cinematicShotTypes, cinematicMovements,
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
  planSceneCinematography, shotIntentions, cinematicShotTypes, cinematicMovements,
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

const NEUTRAL_SHOTS = new Set(['wide', 'group_shot', 'group', 'establishing', 'insert']);
const MOTIVATED_CROSS_MOVES = new Set(['reveal_pan', 'tracking', 'slow_push']);
const MOTIVATED_MOVE_INTENTIONS = new Set(['reveal_information', 'increase_tension', 'establish_geography']);

function continuityActors(blocking = {}) {
  const rows = blocking.actors ?? blocking.cast ?? blocking.positions ?? blocking.placements ?? [];
  return (Array.isArray(rows) ? rows : []).map((row, i) => {
    const id = String(row.id ?? row.actorId ?? row.characterId ?? `actor-${i + 1}`);
    let x = Number(row.x);
    if (!Number.isFinite(x) && Number.isFinite(row.xNorm)) x = row.xNorm * 1280;
    if (!Number.isFinite(x)) {
      const mark = String(row.mark ?? row.side ?? '').toLowerCase();
      x = mark === 'right' ? 940 : mark === 'left' ? 340 : 280 + i * 360;
    }
    if (x > 0 && x <= 1) x *= 1280;
    return { id, x, look: row.look ?? row.eyeline ?? null };
  }).sort((a, b) => a.x - b.x || a.id.localeCompare(b.id));
}

function shotList(cameraPlan) {
  if (Array.isArray(cameraPlan)) return cameraPlan;
  if (Array.isArray(cameraPlan?.shots)) return cameraPlan.shots;
  return [];
}

function shotDuration(shot) {
  if (Number.isFinite(shot.duration) && shot.duration > 0) return shot.duration;
  if (Number.isFinite(shot.endSec) && Number.isFinite(shot.startSec)) return Math.max(0.001, shot.endSec - shot.startSec);
  return 2;
}

function zoomEnds(shot) {
  const keys = shot.camera?.keyframes;
  const z0 = Number.isFinite(keys?.[0]?.zoom) ? keys[0].zoom : (Number.isFinite(shot.zoomStart) ? shot.zoomStart : shot.zoom);
  const z1 = Number.isFinite(keys?.at(-1)?.zoom) ? keys.at(-1).zoom : (Number.isFinite(shot.zoomEnd) ? shot.zoomEnd : shot.zoom);
  return { z0: Number.isFinite(z0) ? z0 : 1, z1: Number.isFinite(z1) ? z1 : 1 };
}

function eyelineMap(shot) {
  if (shot?.eyeline && typeof shot.eyeline === 'object' && !Array.isArray(shot.eyeline)) return shot.eyeline;
  const map = {};
  for (const subject of shot?.subjects ?? []) {
    if (subject?.id && subject.look) map[subject.id] = subject.look;
  }
  if (typeof shot?.eyeline === 'string' && shot.focus?.[0]) map[shot.focus[0]] = shot.eyeline;
  if (typeof shot?.expectedEyeline === 'string' && shot.focus?.length === 1 && !map[shot.focus[0]]) {
    map[shot.focus[0]] = shot.expectedEyeline;
  }
  return map;
}

function screenOrder(shot) {
  if (shot?.screenLeft || shot?.screenRight) return { left: shot.screenLeft ?? null, right: shot.screenRight ?? null };
  const subjects = [...(shot?.subjects ?? [])].filter(s => s.kind !== 'prop');
  if (subjects.length >= 2) {
    const ordered = subjects.slice().sort((a, b) => (a.screenX ?? a.x ?? 0) - (b.screenX ?? b.x ?? 0));
    return { left: ordered[0].id, right: ordered.at(-1).id };
  }
  if (shot?.screenDirection === 'right-to-left' && shot.focus?.length >= 2) {
    return { left: shot.focus[1], right: shot.focus[0] };
  }
  if (shot?.focus?.length >= 2) return { left: shot.focus[0], right: shot.focus[1] };
  return { left: shot?.focus?.[0] ?? null, right: null };
}

function isNeutralShot(shot) {
  return NEUTRAL_SHOTS.has(shot?.shotType) || shot?.screenDirection === 'neutral' || shot?.axisSide === 'neutral'
    || shot?.intention === 'establish_geography' || shot?.intention === 'provide_breathing_room';
}

function motivatedAxisCross(shot) {
  if (isNeutralShot(shot)) return true;
  if (shot?.motivatedAxisCross) return true;
  return MOTIVATED_CROSS_MOVES.has(shot?.movement) && shot?.movement !== 'static_hold' && shot?.crossesAxis === true;
}

export function validateShotContinuity(cameraPlan, blocking = {}) {
  const shots = shotList(cameraPlan);
  const actors = continuityActors(blocking);
  const issues = [];
  const flag = (code, shotIndex, message) => issues.push({ code, shotIndex, message });
  let axis = null;

  if (actors.length >= 2) {
    axis = { left: actors[0].id, right: actors.at(-1).id, screenDirection: 'left-to-right' };
  }

  for (const [i, shot] of shots.entries()) {
    const index = Number.isInteger(shot.shotIndex) ? shot.shotIndex : i;
    const order = screenOrder(shot);
    const looks = eyelineMap(shot);
    const duration = shotDuration(shot);
    const { z0, z1 } = zoomEnds(shot);

    if (!isNeutralShot(shot) && order.left && order.right && order.left !== order.right) {
      if (!axis) axis = { left: order.left, right: order.right, screenDirection: shot.screenDirection ?? 'left-to-right' };
      const flipped = axis.left && order.left && axis.left !== order.left && axis.right === order.left;
      const directionFlip = axis.screenDirection && shot.screenDirection
        && shot.screenDirection !== 'neutral' && axis.screenDirection !== shot.screenDirection;
      if ((flipped || directionFlip) && !motivatedAxisCross(shot)) {
        flag('axis-180', index, '180-degree line of action crossed without a neutral establishing shot or motivated camera move');
      } else if (!flipped && !directionFlip) {
        axis = { left: order.left ?? axis.left, right: order.right ?? axis.right, screenDirection: shot.screenDirection ?? axis.screenDirection };
      }
    } else if (isNeutralShot(shot) && order.left && order.right) {
      axis = { left: order.left, right: order.right, screenDirection: 'left-to-right' };
    }

    const focusIds = shot.focus?.length ? shot.focus : Object.keys(looks);
    if (focusIds.length === 1) {
      const id = focusIds[0];
      const look = looks[id];
      const partner = actors.find(a => a.id !== id);
      const self = actors.find(a => a.id === id);
      if (look && partner && self && look !== 'camera' && look !== 'neutral' && look !== 'matched') {
        const expected = partner.x > self.x ? 'right' : 'left';
        if (look !== expected) {
          flag('eyeline-mismatch', index, `reversed eyeline: ${id} looks ${look} but should look ${expected} toward ${partner.id}`);
        }
      }
    }

    if (i > 0) {
      const prev = shots[i - 1];
      const prevLooks = eyelineMap(prev);
      const prevFocus = prev.focus?.length === 1 ? prev.focus[0] : null;
      const curFocus = shot.focus?.length === 1 ? shot.focus[0] : null;
      if (prevFocus && curFocus && prevFocus !== curFocus) {
        const aLook = prevLooks[prevFocus];
        const bLook = looks[curFocus];
        if (aLook && bLook && aLook !== 'neutral' && bLook !== 'neutral' && aLook === bLook && aLook !== 'camera') {
          flag('eyeline-mismatch', index, `eyeline match failed: ${prevFocus} looks ${aLook} and reverse ${curFocus} also looks ${bLook}`);
        }
      }
    }

    for (const subject of shot.subjects ?? []) {
      const headTop = subject.headTop;
      const headroom = subject.headroom;
      if (subject.clipped || subject.inFrame === false || (Number.isFinite(headTop) && headTop < 0)
        || (Number.isFinite(subject.headHeight) && Number.isFinite(headTop) && headTop + subject.headHeight > 720)
        || (Number.isFinite(subject.screenX) && (subject.screenX < 24 || subject.screenX > 1256))) {
        flag('head-clipping', index, `head clipping or subject pushed out of frame (${subject.id ?? 'subject'})`);
      }
      if ((Number.isFinite(headroom) && headroom < 0.05) || (Number.isFinite(headTop) && headTop < 28 && subject.kind !== 'prop')) {
        flag('headroom', index, `insufficient headroom on ${subject.id ?? 'subject'}`);
      }
      if (subject.kind !== 'prop' && subject.look && subject.look !== 'camera' && subject.look !== 'neutral'
        && Number.isFinite(subject.lookRoom) && subject.lookRoom < 0.08) {
        flag('look-room', index, `insufficient look room in the direction of gaze for ${subject.id ?? 'subject'}`);
      }
    }

    const zoomVelocity = Math.abs(z1 - z0) / duration;
    if (zoomVelocity > 0.85 || Math.max(z0, z1) > 3.4 || (shot.zoomVelocity != null && shot.zoomVelocity > 0.85)) {
      flag('excessive-zoom', index, `excessive zoom velocity (${zoomVelocity.toFixed(2)} /s)`);
    }

    const movement = shot.movement ?? (Math.abs(z1 - z0) > 0.08 ? 'slow_push' : 'static_hold');
    if (movement !== 'static_hold' && movement !== 'static' && !MOTIVATED_MOVE_INTENTIONS.has(shot.intention)
      && shot.movementMotivated !== true) {
      flag('gratuitous-motion', index, `gratuitous continuous camera motion (${movement}) without story motivation`);
    }
  }

  return {
    ok: issues.length === 0,
    issues,
    axis,
    shots: shots.length,
  };
}

export function buildAdjacentShotContactSheetSpec(cameraPlan) {
  const shots = shotList(cameraPlan);
  const frames = [];
  for (const [i, shot] of shots.entries()) {
    const shotIndex = Number.isInteger(shot.shotIndex) ? shot.shotIndex : i;
    const startSec = Number.isFinite(shot.startSec) ? shot.startSec : 0;
    const endSec = Number.isFinite(shot.endSec) ? shot.endSec : startSec + shotDuration(shot);
    const midSec = Number.isFinite(shot.midSec) ? shot.midSec : (startSec + endSec) / 2;
    const intention = shot.intention ?? null;
    const expectedEyeline = shot.expectedEyeline ?? (typeof shot.eyeline === 'string' ? shot.eyeline : expectedFromShot(shot));
    const base = { shotIndex, startSec, midSec, endSec, intention, expectedEyeline };
    frames.push({ ...base, sample: 'start', atSec: startSec });
    frames.push({ ...base, sample: 'mid', atSec: midSec });
    frames.push({ ...base, sample: 'end', atSec: endSec });
    if (i < shots.length - 1) {
      const next = shots[i + 1];
      const cut = Number.isFinite(next.startSec) ? next.startSec : endSec;
      frames.push({
        ...base,
        sample: 'transition',
        atSec: cut,
        nextShotIndex: Number.isInteger(next.shotIndex) ? next.shotIndex : i + 1,
        nextIntention: next.intention ?? null,
      });
    }
  }
  frames.sort((a, b) => a.atSec - b.atSec || a.shotIndex - b.shotIndex || String(a.sample).localeCompare(String(b.sample)));
  return {
    kind: 'adjacent-shot-contact-sheet',
    sceneId: cameraPlan?.sceneId ?? null,
    frames,
    shots: shots.length,
  };
}

function expectedFromShot(shot) {
  if (shot?.shotType === 'wide' || shot?.shotType === 'group_shot' || shot?.shotType === 'insert') return 'neutral';
  if (shot?.shotType === 'two_shot') return 'matched';
  const looks = eyelineMap(shot);
  const id = shot?.focus?.[0];
  return (id && looks[id]) || 'neutral';
}
