// The script and per-scene layers as editable data. Every line has a stable id;
// lines a person touched are marked human and protected, and no merge here ever
// lets model text replace them.
import { sceneTurnRows } from '../canonical-screenplay.mjs';
import { lineSeconds } from './demo-content.mjs';
import { LAYERS, sceneKey } from './plan.mjs';

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
export const copy = v => (v === undefined ? undefined : structuredClone(v));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const MAX_LINE_CHARS = 240;

export function sceneState(production, sceneId) {
  const scene = production.scenes[sceneId] || (production.scenes[sceneId] = { id: sceneId, status: 'empty' });
  scene.rev ??= 0;
  scene.locks ??= [];
  scene.undo ??= [];
  scene.done ??= {};
  scene.stale ??= [];
  return scene;
}

export function scriptScene(production, sceneId) {
  return production.bible?.approvedScreenplay?.scenes?.find(scene => scene.id === sceneId) || null;
}

export function linesOf(production, sceneId) {
  return scriptScene(production, sceneId)?.lines || [];
}

export function isLocked(production, sceneId, layer = null) {
  if (!sceneId) return false;
  if (production.locks?.scenes?.includes(sceneId)) return true;
  return Boolean(layer && production.scenes?.[sceneId]?.locks?.includes(layer));
}

export function speakerOf(value, characters = []) {
  if (value == null || value === '' || value === -1) return null;
  const key = String(isObj(value) ? value.id || value.name || '' : value).trim().toLowerCase();
  if (!key) return null;
  const first = key.split(/[^a-z0-9]+/).filter(Boolean)[0] || key;
  return characters.find(c => String(c.id).toLowerCase() === key || String(c.name).toLowerCase() === key)
    || characters.find(c => String(c.id).toLowerCase() === first || String(c.name).toLowerCase().split(/[^a-z0-9]+/)[0] === first)
    || (/^\d+$/.test(key) ? characters[Number(key)] : null) || null;
}

function freshId(sceneId, used, start = 1) {
  for (let i = start; ; i++) {
    const id = `${sceneId}:turn-${String(i).padStart(2, '0')}`;
    if (!used.has(id)) return id;
  }
}

export function newLineId(lines, sceneId) {
  return freshId(sceneId, new Set(lines.map(line => line.turnId)), 101);
}

/** Bring whatever a writer returned into one shape: { turnId, speaker, text, duration, … }. */
export function normalizeLines(rows, sceneId, characters = []) {
  const used = new Set();
  return (Array.isArray(rows) ? rows : []).slice(0, 80).map((raw, index) => {
    const src = isObj(raw) ? raw : { text: raw };
    const speaker = src.speaker ?? src.characterId ?? src.actorId ?? src.speakerId ?? src.characterName ?? src.character ?? null;
    const text = String(src.text ?? src.line ?? src.dialogue ?? '').replace(/\s+/g, ' ').trim();
    const line = { ...src, text, speaker: speakerOf(speaker, characters)?.id ?? (isObj(speaker) ? speaker.id || speaker.name || null : speaker) };
    for (const key of ['line', 'dialogue', 'characterId', 'actorId', 'speakerId', 'characterName', 'character']) delete line[key];
    let id = String(src.turnId || src.id || '');
    if (!/^[A-Za-z0-9][A-Za-z0-9._:-]{0,95}$/.test(id) || used.has(id)) id = '';
    line.turnId = id || freshId(sceneId, used, index + 1);
    delete line.id;
    used.add(line.turnId);
    if (!text) line.silent = true;
    const seconds = Number(src.duration ?? src.durationSeconds);
    line.duration = Number.isFinite(seconds) && seconds > 0 ? Math.max(1, Math.min(30, seconds)) : (text ? lineSeconds(text) : 2);
    return line;
  }).filter(line => line.text || line.action || line.silent);
}

/** One scene of a screenplay, minus the duplicate spellings models return. */
export function normalizeScene(raw, sceneId, index, characters) {
  const { turns: _t, spokenTurns: _s, dialogue: _d, lines: _l, sceneId: _i, ...rest } = isObj(raw) ? raw : {};
  return { ...rest, id: sceneId, title: String(rest.title || rest.name || `Scene ${index + 1}`).slice(0, 80), lines: normalizeLines(sceneTurnRows(raw), sceneId, characters) };
}

/** Match returned scenes to planned ids, first by id, then by position. */
export function normalizeScreenplay(payload, { characters = [], onlySceneId = null, known = [] } = {}) {
  const play = isObj(payload?.screenplay) ? payload.screenplay : {};
  let scenes = Array.isArray(play.scenes) ? play.scenes : Array.isArray(payload?.scenes) ? payload.scenes : [];
  const loose = sceneTurnRows({ turns: payload?.turns || play.turns, spokenTurns: payload?.spokenTurns || play.spokenTurns, lines: payload?.lines || play.lines, dialogue: payload?.dialogue || play.dialogue });
  if (loose.length && !scenes.some(scene => sceneTurnRows(scene).length)) {
    if (onlySceneId) scenes = [{ ...(scenes[0] || {}), id: onlySceneId, lines: loose }];
    else if (!scenes.length) scenes = [{ id: sceneKey(1), title: play.title, lines: loose }];
    else if (loose.some(line => line?.sceneId)) scenes = scenes.map(scene => ({ ...scene, lines: loose.filter(line => line?.sceneId === (scene.id || scene.sceneId)) }));
    else scenes = scenes.map((scene, i) => (i ? scene : { ...scene, lines: loose }));
  }
  if (onlySceneId) {
    const hit = scenes.find(scene => (scene.id || scene.sceneId) === onlySceneId) || scenes[0];
    return { title: play.title, scenes: hit ? [normalizeScene(hit, onlySceneId, 0, characters)] : [] };
  }
  const number = scene => Number(/(\d+)\s*$/.exec(String(scene?.id || scene?.sceneId || ''))?.[1]) || null;
  const taken = new Set();
  return {
    title: play.title,
    scenes: scenes.map((scene, index) => {
      let id = String(scene?.id || scene?.sceneId || '');
      if (!known.includes(id)) id = number(scene) ? sceneKey(number(scene)) : sceneKey(index + 1);
      if (taken.has(id)) id = sceneKey(index + 1);
      taken.add(id);
      return normalizeScene(scene, id, index, characters);
    }),
  };
}

/** Put model lines in place while keeping every human line where it stood. */
export function mergeModelLines(current, incoming) {
  const human = current.filter(line => line.human);
  if (!human.length) return incoming;
  const byId = new Map(human.map(line => [line.turnId, line]));
  const out = incoming.map(line => {
    const kept = byId.get(line.turnId);
    if (kept) byId.delete(line.turnId);
    return kept || line;
  }).filter(line => line.human || !human.some(mine => mine.text && mine.text === line.text));
  for (const line of human) {
    if (!byId.has(line.turnId)) continue;
    const at = current.indexOf(line);
    out.splice(Math.min(at, out.length), 0, line);
  }
  return out;
}

/**
 * Three-way merge for a reviser that worked from `before`: take only the lines
 * it changed, and only where nobody has touched them since.
 */
export function mergeRevision(current, before, revised) {
  const now = new Map(current.map(line => [line.turnId, line]));
  const old = new Map(before.map(line => [line.turnId, line]));
  if (same(current.map(l => l.turnId), before.map(l => l.turnId)) && !current.some(line => line.human)
    && current.every(line => line.text === old.get(line.turnId).text && line.speaker === old.get(line.turnId).speaker)) return revised;
  const next = current.map(line => {
    const from = old.get(line.turnId);
    const to = revised.find(item => item.turnId === line.turnId);
    if (!from || !to || line.human || line.text !== from.text || line.speaker !== from.speaker) return line;
    return to;
  });
  // New lines follow the line they were written after.
  revised.forEach((line, index) => {
    if (old.has(line.turnId) || now.has(line.turnId)) return;
    const anchor = revised.slice(0, index).reverse().find(item => next.some(row => row.turnId === item.turnId));
    next.splice(anchor ? next.findIndex(row => row.turnId === anchor.turnId) + 1 : 0, 0, line);
  });
  return next;
}

/** Undo one edit without disturbing whatever changed around it. */
export function revertLines(current, before, after) {
  const old = new Map(before.map(line => [line.turnId, line]));
  const mine = new Map(after.map(line => [line.turnId, line]));
  if (same(current, after)) return copy(before);
  let next = current.filter(line => old.has(line.turnId) || !mine.has(line.turnId)).map(line => {
    const was = old.get(line.turnId);
    return was && mine.has(line.turnId) && !same(was, mine.get(line.turnId)) && same(line, mine.get(line.turnId)) ? copy(was) : line;
  });
  before.forEach((line, index) => {
    if (mine.has(line.turnId) || next.some(row => row.turnId === line.turnId)) return;
    const anchor = before.slice(0, index).reverse().find(item => next.some(row => row.turnId === item.turnId));
    next.splice(anchor ? next.findIndex(row => row.turnId === anchor.turnId) + 1 : 0, 0, copy(line));
  });
  const order = before.map(line => line.turnId);
  if (!same(order, after.map(line => line.turnId)) && next.length === order.length && next.every(line => order.includes(line.turnId))) {
    next = order.map(id => next.find(line => line.turnId === id));
  }
  return next.length ? next : copy(before);
}

/** How much a script change disturbs the staging built on it. */
export function scriptImpact(before, after) {
  const shape = lines => lines.map(line => `${line.turnId}|${line.speaker}|${Boolean(line.silent)}`).join('\n');
  if (shape(before) !== shape(after)) return 'structure';
  return same(before, after) ? 'none' : 'text';
}

export function setLines(production, sceneId, lines) {
  const scene = scriptScene(production, sceneId);
  if (!scene) return false;
  scene.lines = lines;
  syncScript(production, sceneId);
  return true;
}

/** Keep the workspace copy and the accepted script artifacts equal to the script. */
export function syncScript(production, sceneId = null) {
  const play = production.bible.approvedScreenplay;
  production.creative = production.creative || {};
  production.creative.screenplay = play;
  const whole = production.artifacts['write-screenplay'];
  if (whole?.payload) whole.payload = { ...whole.payload, dialogue: undefined, screenplay: play };
  const part = sceneId && production.artifacts[`${sceneId}-script`];
  if (part?.payload) part.payload = { ...part.payload, dialogue: undefined, screenplay: { title: play.title, scenes: play.scenes.filter(scene => scene.id === sceneId) } };
}

/** Tie index-based shots to line ids so inserting or moving a line keeps its shot. */
export function pinShots(production, sceneId) {
  const plan = production.scenes[sceneId]?.cameraPlan;
  const lines = linesOf(production, sceneId);
  if (!Array.isArray(plan?.shots) || !plan.shots.length || plan.shots.some(shot => shot.lineId || shot.turnId)) return;
  if (plan.shots.length < 2) return;
  plan.shots = lines.map((line, index) => ({ ...plan.shots[index % plan.shots.length], lineId: line.turnId }));
}

export const LAYER_FIELDS = Object.freeze({
  blocking: ['blocking', 'propTransforms'],
  animation: ['motionTracks', 'performance'],
  camera: ['cameraPlan'],
  sound: ['soundCues', 'music'],
  graphics: ['graphics'],
});

export function readLayer(production, sceneId, layer) {
  if (layer === 'script') return copy(linesOf(production, sceneId));
  const scene = production.scenes[sceneId] || {};
  return Object.fromEntries(LAYER_FIELDS[layer].map(key => [key, copy(scene[key])]));
}

export function writeLayer(production, sceneId, layer, value) {
  if (layer === 'script') return setLines(production, sceneId, value);
  const scene = sceneState(production, sceneId);
  for (const key of LAYER_FIELDS[layer]) {
    if (value?.[key] === undefined) delete scene[key];
    else scene[key] = copy(value[key]);
  }
  return true;
}

export function hasLayer(production, sceneId, layer) {
  if (layer === 'script') return linesOf(production, sceneId).length > 0;
  const scene = production.scenes[sceneId] || {};
  return Boolean(scene.done?.[layer]) || LAYER_FIELDS[layer].some(key => scene[key] !== undefined);
}

export function sceneSeconds(lines) {
  return Math.round(lines.reduce((sum, line) => sum + (Number(line.duration) || 3), 0) * 10) / 10;
}

export { LAYERS };
