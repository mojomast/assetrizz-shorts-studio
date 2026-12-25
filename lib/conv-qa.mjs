// Deterministic visual/technical QA + bounded repair for conversational
// episodes. No network, no renderer, no vision model required.
//
// Public contract (see docs/conversation-revision.md):
//   runQA(episode, project, options) -> {ok, checks, issues, summary, stats}
//   repairCreative(project, episode, qa, options) ->
//     {creative, episode, repairs, remaining, changed, qa}
//
// `repairCreative` returns BOTH a patched `creative` (for buildEpisode) and a
// patched, re-validated `episode` so the core can either rebuild or continue
// with the repaired episode directly.

import { episode as validateEpisode } from './network.mjs';
import { position } from './stage.mjs';
import { getRecipe, resolveRecipeParams } from './sound-library.mjs';
import {
  normalizeSoundSettings, normalizeMixerCues, isTimelineSoundCue, timelineKindRecipe, soundKinds,
} from './sound-episode.mjs';
import { normalizeCues, cueTypes } from './graphics.mjs';
import { laneOf } from './graphics-director.mjs';
import { normalizeArtDirection, artDirectionIds, CUE_LANES, SAFE_AREAS } from './art-direction.mjs';
import { normalizeVectorArt } from './vector-art.mjs';
import { inspectVisual, runVisualRepairLoop } from './visual-critic.mjs';
import { HEAD_CROP_ZOOM, reframeSpeakerLine, snapPropToSurface, headClearance, constrainCameraToHeads, clampPropToStage } from './camera-safety.mjs';
import { spreadCastPlacements } from './cast-looks.mjs';
import { createPropArt } from './conv-art.mjs';
import { resolveHeroProp } from './hero-props.mjs';

export const STAGE_WIDTH = 1280;
export const STAGE_HEIGHT = 720;
export const ACTOR_BOX_WIDTH = 180;
export const ACTOR_BOX_HEIGHT = 300;
export const LIMITS = Object.freeze({
  maxRepairs: 60,
  overlapError: 0.5,
  overlapWarn: 0.18,
  boundsX: [70, 1210],
  boundsGroundY: [330, 700],
  boundsScale: [0.35, 2.5],
  propBoundsX: [24, 1256],
  propBoundsY: [140, 704],
  cpsWarn: 20,
  cpsError: 28,
  pacingTargetCps: 18,
});

const isObj = v => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round1 = v => Math.round(v * 10) / 10;
const round3 = v => Math.round(v * 1000) / 1000;

// ---------------------------------------------------------------------------
// Shared geometry helpers (exported: also useful to revision + scene builder)
// ---------------------------------------------------------------------------

export function actorBox(p) {
  const s = clamp(Number.isFinite(p?.scale) ? p.scale : 1, 0.05, 5);
  const w = ACTOR_BOX_WIDTH * s, h = ACTOR_BOX_HEIGHT * s;
  return { x: p.x - w / 2, y: p.y - h, width: w, height: h, scale: s, groundX: p.x, groundY: p.y };
}

// Conv-scene owner props use small rig-local offsets from the owner's feet; legacy
// absolute-coordinate props owned by an actor still undergo normal checks.
export function isLocalOwnerProp(scene, prop) {
  if (prop?.ownerId == null) return false;
  const owner = (scene?.placements ?? []).find(p => p.actorId === prop.ownerId);
  if (!owner) return false;
  const s = Number.isFinite(owner.scale) ? owner.scale : 1;
  return (prop.path == null || !Array.isArray(prop.path) || !prop.path.length)
    && Math.abs(prop.x) * s <= 300 && Math.abs(prop.y) * s <= 400;
}

export function boxIntersectionRatio(a, b) {
  const ix = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
  const iy = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
  const area = ix * iy;
  if (area <= 0) return 0;
  const minArea = Math.min(a.width * a.height, b.width * b.height);
  return minArea > 0 ? area / minArea : 0;
}

export function lineTimeline(lines) {
  const starts = [];
  let t = 0;
  for (const line of lines ?? []) {
    starts.push(t);
    if (!line?.parallel) t += Math.max(0, Number(line?.duration) || 0);
  }
  return { starts, duration: t };
}

export function sceneWindows(episode, timeline = lineTimeline(episode?.lines)) {
  const windows = new Map();
  for (const scene of episode?.stage?.scenes ?? []) windows.set(scene.id, { start: Infinity, end: -Infinity, lines: 0 });
  (episode?.lines ?? []).forEach((line, i) => {
    const w = windows.get(line.sceneId);
    if (!w) return;
    const start = timeline.starts[i] ?? 0;
    w.start = Math.min(w.start, start);
    w.end = Math.max(w.end, start + (Number(line.duration) || 0));
    w.lines++;
  });
  for (const [id, w] of windows) {
    if (!Number.isFinite(w.start)) { w.start = 0; w.end = 0; }
    w.id = id;
  }
  return windows;
}

export function sceneSampleTimes(win) {
  const span = Math.max(0, win.end - win.start);
  return [
    { phase: 'start', t: win.start + Math.min(1e-3, span / 8) },
    { phase: 'mid', t: win.start + span / 2 },
    { phase: 'end', t: Math.max(win.start, win.end - Math.min(1e-3, span / 8)) },
  ];
}

export function episodeDuration(episode) {
  return lineTimeline(episode?.lines).duration;
}

export function hashText(text) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h.toString(16).padStart(8, '0');
}

export function linesHash(lines) {
  const norm = (lines ?? []).map(l => `${l?.actorId ?? l?.speaker ?? ''}\u0001${String(l?.text ?? '').trim().toLowerCase()}\u0001${Math.round((Number(l?.duration) || 0) * 100)}`);
  let h = 2166136261 >>> 0;
  for (const part of norm) {
    for (let i = 0; i < part.length; i++) { h ^= part.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    h ^= 0x1f; h = Math.imul(h, 16777619) >>> 0;
  }
  return { count: norm.length, hash: h.toString(16).padStart(8, '0') };
}

// ---------------------------------------------------------------------------
// QA
// ---------------------------------------------------------------------------

function targetDurationOf(project, options) {
  const t = options?.targetDuration
    ?? project?.creative?.brief?.structured?.durationSeconds
    ?? project?.brief?.structured?.durationSeconds;
  return Number.isFinite(t) && t > 0 ? t : null;
}

function soundCueProblems(cue, i, total, lineCount) {
  const problems = [];
  const label = `soundCue[${i}]`;
  if (!isObj(cue)) return [{ id: `sound.cue.${i}`, severity: 'error', code: 'invalid', message: `${label} is not an object` }];
  if (isTimelineSoundCue(cue)) {
    const kind = cue.kind ?? 'sfx';
    if (kind === 'voice') problems.push({ id: `sound.voice.${i}`, severity: 'error', code: 'voice', message: `${label}: voice cues are disabled (no speech synthesis)` });
    else if (!soundKinds.includes(kind)) problems.push({ id: `sound.cue.${i}`, severity: 'error', code: 'kind', message: `${label}: unknown kind "${kind}"` });
    if (typeof cue.start !== 'number' || !Number.isFinite(cue.start) || cue.start < 0 || cue.start >= 15000) {
      problems.push({ id: `sound.cue.${i}`, severity: 'error', code: 'timing', message: `${label}: invalid start time` });
    } else if (total > 0 && cue.start >= total) {
      problems.push({ id: `sound.timing.${i}`, severity: 'warning', code: 'timing', message: `${label}: starts after the episode ends (${cue.start}s >= ${round3(total)}s)` });
    }
    if (cue.duration !== undefined && !(Number.isFinite(cue.duration) && cue.duration >= 0.1 && cue.duration <= 15000)) {
      problems.push({ id: `sound.cue.${i}`, severity: 'error', code: 'duration', message: `${label}: duration must be 0.1–15000 seconds` });
    }
    if (cue.gain !== undefined && !(Number.isFinite(cue.gain) && cue.gain >= 0 && cue.gain <= 2)) {
      problems.push({ id: `sound.cue.${i}`, severity: 'error', code: 'gain', message: `${label}: gain must be 0–2 (linear)` });
    }
    if (kind !== 'voice') {
      const recipeId = cue.recipe ?? timelineKindRecipe[kind];
      let recipe = null;
      try { recipe = getRecipe(recipeId); } catch { /* handled below */ }
      if (!recipe) problems.push({ id: `sound.recipe.${i}`, severity: 'error', code: 'recipe', message: `${label}: unknown sound recipe "${recipeId}"` });
      else {
        try { resolveRecipeParams(recipe.id, cue.params ?? {}); } catch (err) {
          problems.push({ id: `sound.cue.${i}`, severity: 'error', code: 'params', message: `${label}: ${err.message}` });
        }
      }
    }
  } else {
    // Library-shaped cue sheet {recipe, at|line, ...}; normalize with the real validator.
    let recipe = null;
    try { recipe = getRecipe(cue.recipe); } catch { /* handled below */ }
    if (!recipe) {
      problems.push({ id: `sound.recipe.${i}`, severity: 'error', code: 'recipe', message: `${label}: unknown sound recipe "${cue.recipe}"` });
    } else {
      try {
        normalizeSoundSettings({}, 'probe');
        // minimal shape check via sound-cues normalizer
        const line = cue.line;
        if (line !== undefined && (!Number.isInteger(line) || line < 0 || line >= Math.max(1, lineCount))) {
          problems.push({ id: `sound.cue.${i}`, severity: 'error', code: 'line', message: `${label}: line ${line} out of range` });
        }
        if (cue.at !== undefined && !(Number.isFinite(cue.at) && cue.at >= 0 && cue.at <= 15000)) {
          problems.push({ id: `sound.cue.${i}`, severity: 'error', code: 'timing', message: `${label}: at must be 0–15000 seconds` });
        }
        if (Number.isFinite(cue.at) && total > 0 && cue.at >= total) {
          problems.push({ id: `sound.timing.${i}`, severity: 'warning', code: 'timing', message: `${label}: starts after the episode ends` });
        }
        try { resolveRecipeParams(recipe.id, cue.params ?? {}); } catch (err) {
          problems.push({ id: `sound.cue.${i}`, severity: 'error', code: 'params', message: `${label}: ${err.message}` });
        }
      } catch (err) {
        problems.push({ id: `sound.cue.${i}`, severity: 'error', code: 'invalid', message: `${label}: ${err.message}` });
      }
    }
  }
  return problems;
}

export function runQA(episodeInput, project = {}, options = {}) {
  const checks = [];
  const push = (id, ok, severity, message, evidence = {}) => {
    checks.push({ id, ok: Boolean(ok), severity: ok ? 'info' : severity, message, evidence });
  };
  // Adds a category-level ok check only when the category produced no failures.
  const category = (id, fn) => {
    const before = checks.length;
    let failed = false;
    const fail = (cid, severity, message, evidence) => { failed = true; push(cid, false, severity, message, evidence); };
    try { fn(fail); } catch (err) { fail(`${id}.error`, 'error', `QA check crashed: ${err?.message ?? err}`, { error: String(err?.message ?? err) }); }
    if (!failed && checks.length === before) push(id, true, 'info', `${id}: ok`, {});
  };

  const raw = isObj(episodeInput) ? episodeInput : {};
  let ep = raw;
  let schemaError = null;
  category('episode.schema', (fail) => {
    try { ep = validateEpisode(structuredClone(raw)); }
    catch (err) {
      schemaError = String(err?.message ?? err);
      fail('episode.schema', 'error', `Episode failed network validation: ${schemaError}`, { error: schemaError });
    }
  });

  const lines = Array.isArray(ep.lines) ? ep.lines : [];
  const timeline = lineTimeline(lines);
  const total = timeline.duration;
  const target = targetDurationOf(project, options);
  const tolerance = target !== null ? Math.max(5, target * 0.1) : null;

  // --- duration -----------------------------------------------------------
  category('duration.target', (fail) => {
    if (target === null) return;
    if (Math.abs(total - target) > tolerance) {
      fail('duration.target', 'error', `Episode is ${round3(total)}s but target is ${target}s (±${round3(tolerance)}s)`, { duration: round3(total), target, tolerance: round3(tolerance) });
    }
  });

  // --- lines: empty / duplicates / pacing ----------------------------------
  category('lines', (fail) => {
    const seen = new Map();
    lines.forEach((line, i) => {
      const text = String(line?.text ?? '').trim();
      const cps = line?.duration > 0 ? text.length / line.duration : 0;
      if (!line?.silent && !text) {
        fail(`lines.empty.${i}`, 'error', `Line ${i + 1} has no dialogue text`, { line: i });
      }
      if (text) {
        const key = text.toLowerCase().replace(/\s+/g, ' ');
        if (seen.has(key)) fail(`lines.duplicate.${i}`, 'warning', `Line ${i + 1} repeats line ${seen.get(key) + 1}`, { line: i, duplicateOf: seen.get(key), text: text.slice(0, 80) });
        else seen.set(key, i);
      }
      if (!line?.silent && text && cps > LIMITS.cpsWarn) {
        const severity = cps > LIMITS.cpsError ? 'error' : 'warning';
        fail(`lines.pacing.${i}`, severity, `Line ${i + 1} reads at ${cps.toFixed(1)} chars/s (${severity === 'error' ? '>' : '>'} ${LIMITS.cpsWarn} cps)`, { line: i, cps: round3(cps), textLength: text.length, duration: line.duration });
      }
    });
  });

  // --- stage geometry -------------------------------------------------------
  const stage = isObj(ep.stage) ? ep.stage : null;
  const scenes = Array.isArray(stage?.scenes) ? stage.scenes : [];
  const actors = Array.isArray(stage?.actors) ? stage.actors : [];
  const actorById = new Map(actors.map(a => [a.id, a]));
  const windows = sceneWindows(ep, timeline);

  // --- scene / cast consistency --------------------------------------------
  category('scenes.cast', (fail) => {
    if (!stage) return;
    const placementsByScene = new Map(scenes.map(s => [s.id, new Map((s.placements ?? []).map(p => [p.actorId, p]))]));
    const usedActors = new Set();
    const sceneLines = new Map(scenes.map(s => [s.id, []]));
    lines.forEach((line, i) => {
      if (line.actorId && !line.silent) usedActors.add(line.actorId);
      if (sceneLines.has(line.sceneId)) sceneLines.get(line.sceneId).push({ line, i });
    });
    for (const scene of scenes) {
      const list = sceneLines.get(scene.id) ?? [];
      if (!list.length) fail(`scenes.empty.${scene.id}`, 'warning', `Scene "${scene.name ?? scene.id}" has no lines`, { sceneId: scene.id });
      const map = placementsByScene.get(scene.id);
      for (const { line, i } of list) {
        if (line.silent || !line.actorId) continue;
        if (!map.has(line.actorId)) {
          fail(`scenes.cast.${scene.id}.${line.actorId}`, 'error', `Line ${i + 1}: speaker "${line.actorId}" has no placement in scene "${scene.id}"`, { sceneId: scene.id, actorId: line.actorId, line: i });
        }
      }
    }
    for (const actor of actors) {
      if (!usedActors.has(actor.id)) fail(`cast.unused.${actor.id}`, 'warning', `Actor "${actor.name ?? actor.id}" has no speaking lines`, { actorId: actor.id });
    }
  });

  // --- actor overlap --------------------------------------------------------
  const overlapPositions = (scene, win, phase, t) => {
    const out = [];
    for (const p of scene.placements ?? []) {
      const pos = position(p, t);
      if (pos) out.push({ actorId: p.actorId, ...pos, box: actorBox(pos) });
    }
    return out;
  };
  category('overlap.actors', (fail) => {
    if (!stage) return;
    for (const scene of scenes) {
      const win = windows.get(scene.id);
      if (!win) continue;
      for (const { phase, t } of sceneSampleTimes(win)) {
        const present = overlapPositions(scene, win, phase, t);
        for (let i = 0; i < present.length; i++) for (let j = i + 1; j < present.length; j++) {
          const a = present[i], b = present[j];
          const ratio = boxIntersectionRatio(a.box, b.box);
          if (ratio >= LIMITS.overlapWarn) {
            const severity = ratio >= LIMITS.overlapError ? 'error' : 'warning';
            const [x, y] = [a.actorId, b.actorId].sort();
            fail(`overlap.actors.${scene.id}.${phase}.${x}|${y}`, severity,
              `Actors "${x}" and "${y}" overlap ${(ratio * 100).toFixed(0)}% at ${phase} of scene "${scene.id}"`,
              { sceneId: scene.id, phase, time: round3(t), actors: [x, y], ratio: round3(ratio) });
          }
        }
      }
    }
  });

  // --- bounds (actors + props) ---------------------------------------------
  category('bounds.actors', (fail) => {
    if (!stage) return;
    for (const scene of scenes) {
      for (const p of scene.placements ?? []) {
        const hasPath = Array.isArray(p.path) && p.path.length > 0;
        const pts = [{ x: p.x, y: p.y, scale: p.scale ?? 1 }, ...(p.path ?? []).map(k => ({ x: k.x, y: k.y, scale: k.scale ?? p.scale ?? 1 }))];
        for (const pt of pts) {
          // Entrance/exit wings (x<=0 or x>=1280 on a path) are intentional off-stage
          // travel; their mark points inside the stage are still checked.
          const wing = hasPath && (pt.x <= 0 || pt.x >= STAGE_WIDTH);
          const bad = [];
          if (!wing && (pt.x < LIMITS.boundsX[0] || pt.x > LIMITS.boundsX[1])) bad.push(`x=${round3(pt.x)}`);
          if (!wing && (pt.y < LIMITS.boundsGroundY[0] || pt.y > LIMITS.boundsGroundY[1])) bad.push(`groundY=${round3(pt.y)}`);
          if (pt.scale < LIMITS.boundsScale[0] || pt.scale > LIMITS.boundsScale[1]) bad.push(`scale=${round3(pt.scale)}`);
          if (bad.length) {
            fail(`bounds.actors.${scene.id}.${p.actorId}`, 'error', `Actor "${p.actorId}" is out of bounds in scene "${scene.id}" (${bad.join(', ')})`,
              { sceneId: scene.id, actorId: p.actorId, violations: bad, x: pt.x, y: pt.y, scale: pt.scale });
            break;
          }
        }
      }
    }
  });
  category('bounds.props', (fail) => {
    if (!stage) return;
    for (const scene of scenes) for (const prop of scene.props ?? []) {
      // Owner-attached props using rig-local offsets follow the owner (which is
      // bounds-checked above); legacy absolute-coordinate props are still checked.
      if (isLocalOwnerProp(scene, prop)) continue;
      const pts = [{ x: prop.x, y: prop.y }, ...(prop.path ?? []).map(k => ({ x: k.x, y: k.y }))];
      const pt = pts.find(q => q.x < LIMITS.propBoundsX[0] || q.x > LIMITS.propBoundsX[1] || q.y < LIMITS.propBoundsY[0] || q.y > LIMITS.propBoundsY[1]);
      if (pt) {
        fail(`bounds.props.${scene.id}.${prop.id}`, 'error', `Prop "${prop.id}" is out of bounds in scene "${scene.id}"`,
          { sceneId: scene.id, propId: prop.id, x: pt.x, y: pt.y });
      }
    }
  });

  // --- floating props / owner mismatch ------------------------------------
  category('props.floating', (fail) => {
    if (!stage) return;
    for (const scene of scenes) {
      const placements = new Map((scene.placements ?? []).map(p => [p.actorId, p]));
      for (const prop of scene.props ?? []) {
        if (prop.ownerId == null) {
          const wallMounted = /clock|sign|map|viewport|lamp/.test(String(prop.kind ?? ''));
          if (!wallMounted && Number.isFinite(prop.y) && prop.y < 470) {
            fail(`props.floating.${scene.id}.${prop.id}`, 'warning', `Prop "${prop.id}" floats above the floor/surface (y=${round3(prop.y)})`,
              { sceneId: scene.id, propId: prop.id, y: round3(prop.y), reason: 'off-surface' });
          }
          continue;
        }
        const owner = placements.get(prop.ownerId);
        if (!owner) {
          fail(`props.floating.${scene.id}.${prop.id}`, 'error', `Prop "${prop.id}" is owned by "${prop.ownerId}" who is not placed in scene "${scene.id}"`,
            { sceneId: scene.id, propId: prop.id, ownerId: prop.ownerId, reason: 'owner-not-placed' });
          continue;
        }
        // Rig-local owner props follow the owner; only the owner's placement
        // needs to stay in bounds. Legacy absolute-coordinate owned props are
        // still checked for floating distance below.
        if (isLocalOwnerProp(scene, prop)) continue;
        const os = owner.scale ?? 1;
        const dx = Math.abs(prop.x - owner.x), dy = Math.abs(prop.y - owner.y);
        if (dx > 150 * os + 60 || dy > 140) {
          fail(`props.floating.${scene.id}.${prop.id}`, 'warning', `Prop "${prop.id}" floats away from owner "${prop.ownerId}" (dx=${round3(dx)}, dy=${round3(dy)})`,
            { sceneId: scene.id, propId: prop.id, ownerId: prop.ownerId, dx: round3(dx), dy: round3(dy), reason: 'too-far' });
        }
      }
    }
  });

  // --- camera framing / speaker visibility ---------------------------------
  category('camera', (fail) => {
    if (!stage) return;
    const placementsByScene = new Map(scenes.map(s => [s.id, new Map((s.placements ?? []).map(p => [p.actorId, p]))]));
    lines.forEach((line, i) => {
      if (line.silent || !line.actorId) return;
      const scene = scenes.find(s => s.id === line.sceneId);
      const map = scene ? placementsByScene.get(scene.id) : null;
      const speaker = map?.get(line.actorId);
      if (!speaker) {
        fail(`camera.speaker.${i}`, 'error', `Line ${i + 1}: speaker "${line.actorId}" is not placed in scene "${line.sceneId}"`, { line: i, sceneId: line.sceneId, actorId: line.actorId });
        return;
      }
      const win = windows.get(scene.id);
      const winMid = win ? (win.start + win.end) / 2 : 0;
      const t = timeline.starts[i] + Math.min(1e-3, (line.duration || 0) / 4);
      const sp = position(speaker, Number.isFinite(t) ? t : winMid) ?? speaker;
      const zoom = Number.isFinite(line.zoom) ? line.zoom : 1;
      if (zoom < 0.5 || zoom > 5) {
        fail(`camera.zoom.${i}`, 'error', `Line ${i + 1}: zoom ${zoom} is outside 0.5–5`, { line: i, zoom });
      }
      const focus = Array.isArray(line.focus) ? line.focus.filter(id => map.has(id)) : [];
      if (focus.length && (zoom > 1.05 || line.shot !== 'wide')) {
        const xs = focus.map(id => (position(map.get(id), Number.isFinite(t) ? t : winMid) ?? map.get(id)).x);
        const center = (Math.min(...xs) + Math.max(...xs)) / 2;
        const halfW = (STAGE_WIDTH / 2) / zoom;
        const margin = 30 * (sp.scale ?? 1);
        if (Math.abs(sp.x - center) > halfW - margin) {
          fail(`camera.framing.${i}`, 'warning', `Line ${i + 1}: speaker "${line.actorId}" falls outside the ${zoom}x frame focused on ${focus.join(', ')}`,
            { line: i, sceneId: line.sceneId, actorId: line.actorId, zoom, focus, speakerX: round3(sp.x), center: round3(center), halfWidth: round3(halfW) });
        } else if (zoom > HEAD_CROP_ZOOM && line.actorId && focus.includes(line.actorId)) {
          fail(`camera.framing.${i}`, 'warning', `Line ${i + 1}: zoom ${zoom}x crops speaker "${line.actorId}" headroom`,
            { line: i, sceneId: line.sceneId, actorId: line.actorId, zoom, focus, reason: 'head-crop' });
        }
      }
      const framed = (focus.length ? focus : [line.actorId]).map(id => {
        const placement = map.get(id);
        if (!placement) return null;
        const pos = position(placement, Number.isFinite(t) ? t : winMid) ?? placement;
        return { ...pos, actorId: id, scale: pos.scale ?? placement.scale ?? 1 };
      }).filter(Boolean);
      const camera = line.camera?.keyframes?.[0] ?? { x: sp.x, y: 360, zoom };
      const clearance = headClearance(constrainCameraToHeads(camera, framed), framed);
      const rawClearance = headClearance(camera, framed);
      if (framed.length && !rawClearance.ok) {
        fail(`camera.framing.${i}`, 'warning', `Line ${i + 1}: speaker "${line.actorId}" headroom is ${(rawClearance.headroom * 100).toFixed(1)}% (need 8%)`,
          { line: i, sceneId: line.sceneId, actorId: line.actorId, zoom, focus, reason: 'head-clearance', headroom: rawClearance.headroom, repairedZoom: clearance.zoom });
      }
    });
  });

  // --- graphics / captions ------------------------------------------------
  const rawCues = Array.isArray(ep.cues) ? ep.cues : [];
  category('graphics', (fail) => {
    let validCues = null;
    try { validCues = normalizeCues(rawCues); } catch (err) {
      fail('graphics.invalid', 'error', `Graphics cues failed validation: ${err.message}`, { error: String(err.message) });
    }
    // Keep original cue indices so QA ids line up with repair actions.
    const cues = [];
    rawCues.forEach((cue, i) => {
      if (!isObj(cue) || !cueTypes.includes(cue.type)) return;
      try { normalizeCues([cue]); } catch { return; }
      cues.push({ cue, i });
    });
    for (const { cue, i } of cues) {
      if (!Number.isFinite(cue.start) || cue.start < 0 || !Number.isFinite(cue.duration) || cue.duration <= 0) {
        fail(`graphics.cue.${i}`, 'error', `Graphic cue ${i + 1} has invalid timing`, { cue: i, type: cue.type });
        continue;
      }
      if (total > 0 && cue.start >= total) {
        fail(`graphics.timing.${i}`, 'warning', `Graphic cue ${i + 1} (${cue.type}) starts after the episode ends`, { cue: i, type: cue.type, start: cue.start, duration: round3(total) });
      } else if (total > 0 && cue.start + cue.duration > total + 1) {
        fail(`graphics.overrun.${i}`, 'warning', `Graphic cue ${i + 1} (${cue.type}) runs past the end of the episode`, { cue: i, type: cue.type, end: round3(cue.start + cue.duration), duration: round3(total) });
      }
    }
    for (let x = 0; x < cues.length; x++) for (let y = x + 1; y < cues.length; y++) {
      const { cue: a, i } = cues[x], { cue: b, i: j } = cues[y];
      const overlap = Math.min(a.start + a.duration, b.start + b.duration) - Math.max(a.start, b.start);
      if (overlap <= 0.05) continue;
      if (sameLane(a.type, b.type)) {
        fail(`graphics.overlap.${i}.${j}`, 'warning', `Graphic cues ${i + 1} (${a.type}) and ${j + 1} (${b.type}) overlap for ${overlap.toFixed(2)}s on the same keyer`,
          { cues: [i, j], types: [a.type, b.type], overlap: round3(overlap) });
      }
    }
    // Graphics somebody asked to leave out are not missing.
    const waived = waivedGraphics(project);
    const openLimit = total > 0 ? Math.min(8, total * 0.2) : 8;
    const hasOpening = cues.some(({ cue: c }) => OPENING_TYPES.includes(c.type) && Number.isFinite(c.start) && c.start <= openLimit);
    if (!hasOpening && !waived.opening) fail('graphics.missingOpening', 'error', 'Missing opening cue (bumper/explainer near the start)', { cues: cues.map(c => c.cue.type) });
    const hasCredits = cues.some(({ cue: c }) => c.type === 'credits' && Number.isFinite(c.start) && (total <= 0 || c.start >= total * 0.5));
    if (!hasCredits && !waived.credits) fail('graphics.missingCredits', 'error', 'Missing closing credits cue', { cues: cues.map(c => c.cue.type) });
    // Caption zone protection: cue lanes must not collide with the caption band.
    for (const { cue } of cues) {
      const lane = CUE_LANES[cue.type];
      if (!lane || laneOf(cue.type) === 'full') continue; // full-screen cards replace the picture on purpose
      const cap = SAFE_AREAS.caption;
      const hit = lane.x < cap.x + cap.width && cap.x < lane.x + lane.width && lane.y < cap.y + cap.height && cap.y < lane.y + lane.height;
      if (hit) fail(`graphics.captionOverlap.${cue.type}`, 'error', `Graphic lane for ${cue.type} overlaps the caption safe area`, { type: cue.type, lane });
    }
  });

  // --- sound ----------------------------------------------------------------
  category('sound', (fail) => {
    if (ep.sound !== undefined) {
      try { normalizeSoundSettings(ep.sound, 'episode.sound'); } catch (err) {
        fail('sound.settings', 'error', `episode.sound is invalid: ${err.message}`, { error: String(err.message) });
      }
    }
    if (ep.sound?.recipe != null) {
      try { getRecipe(ep.sound.recipe); } catch { fail('sound.recipeSettings', 'error', `episode.sound.recipe "${ep.sound.recipe}" does not exist`, { recipe: ep.sound.recipe }); }
    }
    const cues = Array.isArray(ep.soundCues) ? ep.soundCues : [];
    cues.forEach((cue, i) => {
      for (const p of soundCueProblems(cue, i, total, lines.length)) fail(p.id, p.severity, p.message, { cue: i, recipe: cue?.recipe, kind: cue?.kind, start: cue?.start ?? cue?.at, line: cue?.line });
    });
  });

  // --- art direction + backdrops -------------------------------------------
  category('artDirection', (fail) => {
    if (ep.artDirection !== undefined) {
      try { normalizeArtDirection(ep.artDirection); } catch (err) {
        fail('artDirection.invalid', 'error', `episode.artDirection is invalid: ${err.message}`, { artDirection: ep.artDirection, allowed: artDirectionIds });
      }
    }
    const cv = project?.creative?.visual?.artDirection;
    if (cv !== undefined && cv !== null && cv !== '') {
      try { normalizeArtDirection(cv); } catch (err) {
        fail('artDirection.creative', 'error', `creative.visual.artDirection is invalid: ${err.message}`, { artDirection: cv, allowed: artDirectionIds });
      }
    }
  });
  category('backdrop', (fail) => {
    for (const scene of scenes) {
      if (scene.backdrop === undefined) continue;
      try { normalizeVectorArt(scene.backdrop); } catch (err) {
        fail(`backdrop.invalid.${scene.id}`, 'error', `Backdrop of scene "${scene.id}" is invalid: ${err.message}`, { sceneId: scene.id, error: String(err.message) });
      }
    }
  });

  // --- deterministic visual critic (geometry / optional frames; never claims a vision model) ---
  category('visual.critic', (fail) => {
    const critic = inspectVisual(ep, project, options);
    for (const issue of critic.findings ?? []) {
      fail(issue.id, issue.severity, issue.message, { ...(issue.evidence ?? {}), reviewKind: issue.reviewKind ?? critic.reviewKind, visionModelUsed: false });
    }
  });

  // --- optional frame statistics (blank / frozen) ---------------------------
  const frames = Array.isArray(options?.frames) ? options.frames : Array.isArray(options?.rendererFrames) ? options.rendererFrames : null;
  if (frames && frames.length) {
    category('frames', (fail) => {
      const stats = frames.map((f, i) => isObj(f) ? { i, t: f.t, lumaVariance: f.lumaVariance ?? f.variance, meanLuma: f.meanLuma ?? f.luma ?? f.mean, hash: f.hash } : { i });
      const blanks = stats.filter(f => (Number.isFinite(f.lumaVariance) && f.lumaVariance < 0.0015) || (Number.isFinite(f.meanLuma) && (f.meanLuma < 0.015 || f.meanLuma > 0.985) && !(f.lumaVariance > 0.01)));
      if (blanks.length) {
        const all = blanks.length === stats.length;
        if (all) fail('frames.blank', 'error', `All ${stats.length} sampled frames are blank (near-zero luma variance)`, { blankFrames: blanks.map(f => f.i), total: stats.length });
        else fail('frames.blank', 'warning', `${blanks.length} of ${stats.length} sampled frames are blank`, { blankFrames: blanks.map(f => f.i), total: stats.length });
      }
      const hashed = stats.filter(f => typeof f.hash === 'string' && f.hash);
      if (hashed.length >= 3) {
        let run = 1;
        for (let k = 1; k < hashed.length; k++) {
          if (hashed[k].hash === hashed[k - 1].hash) run++; else run = 1;
          if (run >= 3) {
            fail('frames.frozen', 'warning', `Frames appear frozen: ${run} consecutive identical frame hashes`, { fromFrame: hashed[k].i, toFrame: hashed[k - run + 1].i, hash: hashed[k].hash });
            break;
          }
        }
      }
    });
  }

  const issues = checks.filter(c => !c.ok);
  const errors = issues.filter(c => c.severity === 'error');
  const warnings = issues.filter(c => c.severity === 'warning');
  const ok = errors.length === 0;
  const cpsValues = lines.filter(l => !l.silent && l.duration > 0 && String(l.text ?? '').trim()).map(l => String(l.text).trim().length / l.duration);
  const stats = {
    duration: round3(total),
    targetDuration: target,
    lineCount: lines.length,
    sceneCount: scenes.length,
    actorCount: actors.length,
    propCount: scenes.reduce((n, s) => n + (s.props?.length ?? 0), 0),
    cueCount: rawCues.length,
    soundCueCount: Array.isArray(ep.soundCues) ? ep.soundCues.length : 0,
    avgCps: cpsValues.length ? round3(cpsValues.reduce((a, b) => a + b, 0) / cpsValues.length) : 0,
    maxCps: cpsValues.length ? round3(Math.max(...cpsValues)) : 0,
    errors: errors.length,
    warnings: warnings.length,
    frames: frames?.length ?? 0,
    reviewKind: frames?.length ? 'deterministic-geometry+frame' : 'deterministic-geometry',
    visionModelUsed: false,
  };
  const summary = ok
    ? `QA passed${warnings.length ? ` with ${warnings.length} warning(s)` : ''}: ${stats.lineCount} lines, ${round3(total)}s, ${stats.sceneCount} scene(s). Deterministic checks only; no vision-model review was claimed.`
    : `QA failed with ${errors.length} error(s) and ${warnings.length} warning(s). Deterministic checks only; no vision-model review was claimed.`;
  return { ok, checks, issues, summary, stats };
}

// ---------------------------------------------------------------------------
// Bounded deterministic repair
// ---------------------------------------------------------------------------

function flattenCreativeLines(creative) {
  const scenes = creative?.screenplay?.scenes;
  if (!Array.isArray(scenes)) return null;
  const out = [];
  for (const scene of scenes) for (const line of scene.lines ?? []) out.push({ scene, line });
  return out;
}

function syncCreativePlacement(creative, sceneId, actorId, patch) {
  const dir = creative?.sceneDirections?.[sceneId];
  if (!dir) return;
  for (const key of ['placements', 'actors']) {
    if (!Array.isArray(dir[key])) continue;
    for (const p of dir[key]) {
      if (p && (p.actorId === actorId || p.actor === actorId)) Object.assign(p, patch);
    }
  }
  if (isObj(creative.blocking?.[sceneId])) {
    const b = creative.blocking[sceneId];
    if (Array.isArray(b.placements)) for (const p of b.placements) if (p.actorId === actorId) Object.assign(p, patch);
  }
}

function syncCreativeProp(creative, sceneId, propId, patch) {
  const dir = creative?.sceneDirections?.[sceneId];
  if (!dir) return;
  for (const key of ['props']) {
    if (!Array.isArray(dir[key])) continue;
    for (const p of dir[key]) if (p && (p.id === propId || p.propId === propId)) Object.assign(p, patch);
    for (const p of dir[key]) if (p && p.ownerId === propId) Object.assign(p, patch);
  }
}

function syncCreativeLineIndexed(creative, index, patch) {
  const flat = flattenCreativeLines(creative);
  if (!flat || index < 0 || index >= flat.length) return;
  Object.assign(flat[index].line, patch);
}

const OPENING_TYPES = ['title-card', 'bumper', 'explainer'];

function sameLane(a, b) {
  const la = laneOf(a), lb = laneOf(b);
  return Boolean(la && lb) && (la === lb || la === 'full' || lb === 'full');
}

// The last request about a graphic wins: "remove the credits" is a choice, not a defect.
function waivedGraphics(project) {
  const g = isObj(project?.creative?.graphics) ? project.creative.graphics : {};
  const off = types => { let gone = false; for (const e of Array.isArray(g.edits) ? g.edits : []) if (!e?.sceneId && (types.includes(e?.cueType) || (e?.cueType === 'all' && e.action === 'remove'))) gone = e.action === 'remove'; return gone; };
  return {
    opening: g.enabled === false || g.opening === false || g.bumper === false || off(['title-card', 'bumper']),
    credits: g.enabled === false || g.credits === false || g.closing === false || off(['credits']),
  };
}

function validCue(cue) {
  try { normalizeCues([cue]); return true; } catch { return false; }
}

function sanitizeSoundCue(cue) {
  if (!isObj(cue)) return null;
  if (isTimelineSoundCue(cue)) {
    const kind = cue.kind ?? 'sfx';
    if (kind === 'voice' || !soundKinds.includes(kind)) return null;
    if (!Number.isFinite(cue.start) || cue.start < 0 || cue.start >= 15000) return null;
    const recipeId = cue.recipe ?? timelineKindRecipe[kind];
    try { getRecipe(recipeId); } catch { return null; }
    const out = { ...cue };
    if (out.kind === undefined) out.kind = kind;
    if (!Array.isArray(out.id) && typeof out.id !== 'string') out.id = `cue-${kind}-${Math.round(out.start * 1000)}`;
    try { resolveRecipeParams(recipeId, out.params ?? {}); } catch { delete out.params; }
    if (out.recipe !== undefined) { try { resolveRecipeParams(out.recipe, out.params ?? {}); } catch { delete out.recipe; } }
    if (out.duration !== undefined) out.duration = clamp(Number(out.duration) || 1, 0.1, 300);
    if (out.gain !== undefined) out.gain = Number.isFinite(out.gain) ? clamp(out.gain, 0, 2) : 1;
    return out;
  }
  // library-shaped cue
  if (typeof cue.recipe !== 'string') return null;
  try { getRecipe(cue.recipe); } catch { return null; }
  const out = { ...cue };
  try { resolveRecipeParams(out.recipe, out.params ?? {}); } catch { delete out.params; }
  if (out.line !== undefined && (!Number.isInteger(out.line) || out.line < 0)) delete out.line;
  if (out.at !== undefined) out.at = Number.isFinite(out.at) ? clamp(out.at, 0, 15000) : 0;
  if (out.gain !== undefined) out.gain = Number.isFinite(out.gain) ? clamp(out.gain, -48, 12) : 0;
  if (out.duration !== undefined) out.duration = clamp(Number(out.duration) || 1, 0.05, 300);
  try {
    // final proof via the real normalizer on a single-cue sheet
    normalizeMixerCues([out], { lineCount: Math.max(1, cue.line !== undefined ? cue.line + 1 : 1) });
    return out;
  } catch { return null; }
}

function sanitizeSoundSettings(settings) {
  if (!isObj(settings)) return undefined;
  const drop = new Set();
  const candidate = () => {
    const out = {};
    for (const [k, v] of Object.entries(settings)) if (!drop.has(k) && v !== undefined) out[k] = v;
    return out;
  };
  for (const key of Object.keys(settings)) {
    if (key === 'recipe' && settings.recipe != null) {
      try { getRecipe(settings.recipe); } catch { drop.add(key); }
    }
  }
  for (let i = 0; i < 12; i++) {
    const c = candidate();
    try { normalizeSoundSettings(c, 'episode.sound'); return Object.keys(c).length ? c : undefined; } catch (err) {
      const msg = String(err?.message ?? '');
      const field = Object.keys(c).find(k => msg.includes(k));
      if (field) drop.add(field);
      else {
        // Drop whichever remaining key fails on its own; otherwise give up on invalid extras.
        const bad = Object.keys(c).find(k => {
          try { normalizeSoundSettings({ [k]: c[k] }, 'episode.sound'); return false; } catch { return true; }
        });
        if (bad) drop.add(bad); else return undefined;
      }
    }
  }
  return undefined;
}

export function repairCreative(project = {}, episodeInput = {}, qa = null, options = {}) {
  const baseQa = qa ?? runQA(episodeInput, project, options);
  const maxRepairs = Math.max(1, Math.min(400, Number.isFinite(options.maxRepairs) ? options.maxRepairs : LIMITS.maxRepairs));
  const creative = isObj(project.creative) ? structuredClone(project.creative) : { characters: [], screenplay: { scenes: [] }, outline: { scenes: [] } };
  if (!isObj(creative.screenplay)) creative.screenplay = { scenes: [] };
  if (!Array.isArray(creative.screenplay.scenes)) creative.screenplay.scenes = [];

  let ep = isObj(episodeInput) ? structuredClone(episodeInput) : {};
  // Never mutate the caller's episode: work on a validated clone when possible.
  try { ep = validateEpisode(structuredClone(ep)); } catch { /* raw clone below is repaired best-effort */ }
  if (!isObj(ep.stage) || !Array.isArray(ep.lines)) ep = isObj(episodeInput) ? structuredClone(episodeInput) : ep;

  const repairs = [];
  const skipped = [];
  let budgetHit = false;
  const canRepair = () => {
    if (repairs.length >= maxRepairs) { budgetHit = true; return false; }
    return true;
  };
  const repair = (issueId, action) => {
    if (!canRepair()) return false;
    repairs.push({ issueId, action });
    return true;
  };
  const issueList = (baseQa?.issues ?? []).filter(i => i && typeof i.id === 'string');
  const ids = new Set(issueList.map(i => i.id));
  const has = (prefix) => issueList.some(i => i.id === prefix || i.id.startsWith(prefix));
  const getTotal = () => Math.max(0, episodeDuration(ep));
  let total = getTotal();

  const stage = isObj(ep.stage) ? ep.stage : null;
  const sceneById = new Map((stage?.scenes ?? []).map(s => [s.id, s]));
  const originalLineCount = Array.isArray(ep.lines) ? ep.lines.length : 0;
  const creativeFlat = flattenCreativeLines(creative);
  const creativeAligned = creativeFlat && creativeFlat.length === originalLineCount;
  const syncLine = (index, patch) => { if (creativeAligned) Object.assign(creativeFlat[index].line, patch); };
  const lineSyncOk = (index) => creativeAligned && String(creativeFlat[index].line.text ?? '').trim() === String(lineTextBefore[index] ?? '').trim();
  const lineTextBefore = (ep.lines ?? []).map(l => l?.text ?? '');

  // --- 1. line-level repairs (descending index so removals never shift lower indices) ---
  if (Array.isArray(ep.lines)) {
    const emptyIdx = new Set(), dupIdx = new Set(), pace = new Map();
    for (const issue of issueList) {
      let m;
      if ((m = /^lines\.empty\.(\d+)$/.exec(issue.id))) emptyIdx.add(Number(m[1]));
      else if ((m = /^lines\.duplicate\.(\d+)$/.exec(issue.id))) dupIdx.add(Number(m[1]));
      else if ((m = /^lines\.pacing\.(\d+)$/.exec(issue.id))) pace.set(Number(m[1]), issue);
    }
    const drop = new Set([...emptyIdx, ...dupIdx]);
    // Pacing first: it only changes durations, so original indices stay valid.
    for (const [i, issue] of [...pace.entries()].sort((a, b) => b[0] - a[0])) {
      if (!canRepair()) break;
      const line = ep.lines[i];
      if (!line || drop.has(i)) continue;
      const len = String(line.text ?? '').trim().length;
      const want = clamp(round1(len / LIMITS.pacingTargetCps + 0.05), 1, 30);
      if (want > line.duration) {
        const old = line.duration;
        line.duration = want;
        if (lineSyncOk(i)) syncLine(i, { duration: want });
        repair(issue.id, `extend line ${i + 1} from ${round1(old)}s to ${want}s (≤${LIMITS.pacingTargetCps} cps)`);
      } else if (line.duration < 1) { line.duration = 1; repair(issue.id, `clamp line ${i + 1} duration to 1s`); }
    }
    // Removals (descending so lower indices remain stable).
    for (const i of [...drop].sort((a, b) => b - a)) {
      if (!canRepair()) break;
      if (i < 0 || i >= ep.lines.length) continue;
      const isLastLine = ep.lines.length === 1;
      if (isLastLine) {
        if (emptyIdx.has(i)) {
          const patch = { text: '(Pause.)', silent: false, duration: Math.max(1, ep.lines[i].duration || 1) };
          Object.assign(ep.lines[i], patch); if (lineSyncOk(i)) syncLine(i, patch);
          repair(ids.has(`lines.empty.${i}`) ? `lines.empty.${i}` : `lines.duplicate.${i}`, 'replace last empty line with a neutral placeholder instead of deleting the only line');
        }
        continue;
      }
      const issueId = emptyIdx.has(i) ? `lines.empty.${i}` : `lines.duplicate.${i}`;
      ep.lines.splice(i, 1);
      if (lineSyncOk(i)) creativeFlat[i].scene.lines.splice(creativeFlat[i].scene.lines.indexOf(creativeFlat[i].line), 1);
      repair(issueId, emptyIdx.has(i) ? 'remove empty line' : 'remove duplicate line');
    }
    // Duration vs target: one bounded multiplicative pass over all non-parallel lines.
    if (ids.has('duration.target') && ep.lines.length && canRepair()) {
      const target = targetDurationOf(project, options);
      const cur = getTotal();
      if (target && cur > 0) {
        const factor = target / cur;
        let adjusted = 0;
        ep.lines.forEach((line, i) => {
          if (!line || line.parallel) return;
          const before = Number.isFinite(line.duration) ? line.duration : 1;
          const len = line.silent ? 0 : String(line.text ?? '').trim().length;
          const minRead = len ? len / LIMITS.cpsWarn : 1;
          const next = clamp(round1(Math.max(before * factor, minRead)), 1, 30);
          if (next !== before) { line.duration = next; adjusted++; if (lineSyncOk(i)) syncLine(i, { duration: next }); }
        });
        repair('duration.target', `scale ${adjusted} line duration(s) by ${Math.round(factor * 1000) / 1000}× toward the ${target}s target`);
      }
    }
    total = getTotal();
  }

  // --- 2. scene placements: bounds then overlap ---
  if (stage) {
    for (const scene of stage.scenes ?? []) {
      for (const p of scene.placements ?? []) {
        if (!canRepair()) break;
        const issueId = `bounds.actors.${scene.id}.${p.actorId}`;
        const hasPath = Array.isArray(p.path) && p.path.length > 0;
        const clampPoint = pt => {
          const wing = hasPath && (pt.x <= 0 || pt.x >= STAGE_WIDTH);
          return {
            ...pt,
            x: wing ? pt.x : round1(clamp(pt.x, ...LIMITS.boundsX)),
            y: wing ? pt.y : round1(clamp(pt.y, ...LIMITS.boundsGroundY)),
            ...(pt.scale !== undefined ? { scale: round3(clamp(pt.scale, ...LIMITS.boundsScale)) } : {}),
          };
        };
        const next = clampPoint(p);
        const clamped = next.x !== p.x || next.y !== p.y || (p.scale !== undefined && next.scale !== p.scale);
        let pathChanged = false;
        const path = Array.isArray(p.path) ? p.path.map(k => { const c = clampPoint({ x: k.x, y: k.y, ...(k.scale !== undefined ? { scale: k.scale } : {}) }); if (c.x !== k.x || c.y !== k.y || c.scale !== k.scale) pathChanged = true; return { ...k, x: c.x, y: c.y, ...(k.scale !== undefined ? { scale: c.scale } : {}) }; }) : p.path;
        if (!clamped && !pathChanged) continue;
        const patch = { x: next.x, y: next.y, ...(p.scale !== undefined ? { scale: next.scale } : {}) };
        if (pathChanged) patch.path = path;
        Object.assign(p, patch);
        syncCreativePlacement(creative, scene.id, p.actorId, patch);
        repair(issueId, `clamp actor "${p.actorId}" in scene "${scene.id}" to x=${next.x}, y=${next.y}${next.scale !== undefined ? `, scale=${next.scale}` : ''}`);
      }
    }

    // Overlap: deterministic collision-free x reassignment at all sample times.
    if (has('overlap.actors.')) {
      const candidates = [120, 220, 320, 420, 520, 640, 760, 860, 960, 1060, 1160];
      const presentAt = (p, t) => position(p, t);
      const conflicts = (scene, p, x, others, samples) => {
        const moved = { ...p, x, path: Array.isArray(p.path) ? p.path.map(k => ({ ...k, x: k.x + (x - p.x) })) : undefined };
        for (const t of samples) {
          const a = presentAt(moved, t);
          if (!a) continue;
          for (const o of others) {
            const b = presentAt(o, t);
            if (!b) continue;
            const ratio = boxIntersectionRatio(actorBox(a), actorBox(b));
            if (ratio >= 0.12) return true;
          }
        }
        return false;
      };
      for (let pass = 0; pass < 3; pass++) {
        let movedAny = false;
        for (const scene of stage.scenes ?? []) {
          const win = windowsForScene(ep, scene.id);
          const samples = sceneSampleTimes(win).map(s => s.t);
          const placements = scene.placements ?? [];
          if (placements.length >= 5) {
            const spread = spreadCastPlacements(placements.map(p => p.actorId));
            for (const p of placements) {
              const slot = spread.find(s => s.actorId === p.actorId);
              if (!slot || Math.abs((p.x ?? 0) - slot.x) < 8) continue;
              if (!canRepair()) break;
              const oldX = p.x;
              p.x = slot.x;
              p.scale = Math.min(p.scale ?? 1, slot.scale ?? 0.74);
              if (Array.isArray(p.path)) for (const k of p.path) k.x = slot.x;
              syncCreativePlacement(creative, scene.id, p.actorId, { x: p.x, scale: p.scale });
              repair(`overlap.actors.${scene.id}.${p.actorId}`, `spread actor "${p.actorId}" in scene "${scene.id}" from x=${round1(oldX)} to x=${p.x}`);
            }
          }
          const fixed = [];
          for (const p of placements) {
            if (!canRepair()) break;
            // Does p conflict with an already-fixed actor at any sample time?
            if (conflicts(scene, p, p.x, fixed, samples)) {
              const issue = issueList.find(it => it.id.startsWith(`overlap.actors.${scene.id}.`) && it.evidence?.actors?.includes(p.actorId));
              // Skip actors that are only in a mild warning: still fix (bounded, improves QA).
              const oldX = p.x;
              const offsets = candidates.map(c => Math.abs(c - oldX)).sort((a, b) => a - b);
              const ordered = offsets.map(d => (candidates.find(c => Math.abs(c - oldX) === d && !conflicts(scene, p, c, fixed, samples)))).filter(v => v !== undefined);
              let chosen = ordered[0];
              if (chosen === undefined) {
                // Last resort: spread by slot index ignoring current x.
                chosen = candidates[Math.min(candidates.length - 1, fixed.length + 1) % candidates.length];
              }
              const dx = round1(chosen - p.x);
              p.x = round1(chosen);
              if (Array.isArray(p.path)) for (const k of p.path) k.x = round1(k.x + dx);
              syncCreativePlacement(creative, scene.id, p.actorId, { x: p.x, ...(Array.isArray(p.path) ? { path: structuredClone(p.path) } : {}) });
              repair(issue?.id ?? `overlap.actors.${scene.id}.${p.actorId}`, `move actor "${p.actorId}" in scene "${scene.id}" from x=${round1(oldX)} to x=${p.x}`);
              movedAny = true;
            }
            fixed.push(p);
          }
        }
        if (!movedAny || budgetHit) break;
      }
    }

    // --- 3. props: bounds, floating / owner mismatch ---
    for (const scene of stage.scenes ?? []) {
      const placements = new Map((scene.placements ?? []).map(p => [p.actorId, p]));
      for (const prop of scene.props ?? []) {
        if (!canRepair()) break;
        const owner = prop.ownerId == null ? null : placements.get(prop.ownerId);
        if (owner && isLocalOwnerProp(scene, prop)) continue; // rig-local owner prop follows owner
        if (prop.ownerId != null && !owner) {
          const old = prop.ownerId;
          delete prop.ownerId;
          syncCreativeProp(creative, scene.id, prop.id, { ownerId: null });
          repair(ids.has(`props.floating.${scene.id}.${prop.id}`) ? `props.floating.${scene.id}.${prop.id}` : `bounds.props.${scene.id}.${prop.id}`, `clear ownerId "${old}" on prop "${prop.id}" (owner is not placed in scene "${scene.id}")`);
        }
        const bId = `bounds.props.${scene.id}.${prop.id}`;
        const nextX = round1(clamp(prop.x, ...LIMITS.propBoundsX));
        const nextY = round1(clamp(prop.y, ...LIMITS.propBoundsY));
        if (nextX !== prop.x || nextY !== prop.y) {
          const old = { x: prop.x, y: prop.y };
          prop.x = nextX; prop.y = nextY;
          if (Array.isArray(prop.path)) for (const k of prop.path) { k.x = round1(clamp(k.x, ...LIMITS.propBoundsX)); k.y = round1(clamp(k.y, ...LIMITS.propBoundsY)); }
          syncCreativeProp(creative, scene.id, prop.id, { x: nextX, y: nextY });
          repair(ids.has(bId) ? bId : `bounds.props.${scene.id}.${prop.id}`, `clamp prop "${prop.id}" in scene "${scene.id}" from (${old.x},${old.y}) to (${nextX},${nextY})`);
        }
        clampPropToStage(prop);
        if (!owner && ids.has(`props.floating.${scene.id}.${prop.id}`)) {
          snapPropToSurface(prop, 600);
          syncCreativeProp(creative, scene.id, prop.id, { y: prop.y });
          repair(`props.floating.${scene.id}.${prop.id}`, `snap prop "${prop.id}" to the floor/surface at y=${prop.y}`);
        }
        if (owner) {
          const fId = `props.floating.${scene.id}.${prop.id}`;
          const os = owner.scale ?? 1;
          if (Math.abs(prop.x - owner.x) > 150 * os + 60 || Math.abs(prop.y - owner.y) > 140) {
            const tx = round1(clamp(owner.x + 90 * os, ...LIMITS.propBoundsX));
            const ty = round1(clamp(owner.y, ...LIMITS.propBoundsY));
            prop.x = tx; prop.y = ty;
            if (Array.isArray(prop.path)) prop.path = prop.path.map(k => ({ ...k, x: round1(clamp(k.x + (tx - (k.x ?? tx)), ...LIMITS.propBoundsX)) }));
            syncCreativeProp(creative, scene.id, prop.id, { x: tx, y: ty, ...(Array.isArray(prop.path) ? { path: structuredClone(prop.path) } : {}) });
            repair(ids.has(fId) ? fId : `props.floating.${scene.id}.${prop.id}`, `move prop "${prop.id}" beside owner "${prop.ownerId}" at (${tx},${ty})`);
          }
        }
      }
    }
  }

  // --- 4. camera issues: set affected lines to a safe wide shot ---
  if (Array.isArray(ep.lines) && stage) {
    for (const issue of issueList) {
      if (!canRepair()) break;
      let m;
      if (!(m = /^camera\.(?:speaker|framing|zoom)\.(\d+)$/.exec(issue.id))) continue;
      const i = Number(m[1]);
      const line = ep.lines[i];
      if (!line) continue;
      const scene = sceneById.get(line.sceneId);
      let action = 'set wide shot and clear focus/zoom';
      if (issue.id.startsWith('camera.speaker.') && scene && line.actorId) {
        const hasPlacement = (scene.placements ?? []).some(p => p.actorId === line.actorId);
        if (!hasPlacement) {
          const used = new Set((scene.placements ?? []).map(p => p.actorId));
          const xs = [640, 320, 960, 160, 480, 800, 1120, 140, 1140];
          const x = xs.find(c => !(scene.placements ?? []).some(p => Math.abs(p.x - c) < 150)) ?? 640;
          scene.placements = scene.placements ?? [];
          const placement = { actorId: line.actorId, x, y: 560, scale: 1 };
          scene.placements.push(placement);
          syncCreativePlacement(creative, scene.id, line.actorId, { x, y: 560, scale: 1 });
          action = `place missing speaker "${line.actorId}" at x=${x}, y=560 and set wide shot`;
          void used;
        }
      }
      if (issue.id.startsWith('camera.framing.') && line.actorId) {
        reframeSpeakerLine(line, line.actorId);
        const placement = (scene?.placements ?? []).find(p => p.actorId === line.actorId);
        if (placement) {
          const framed = [{ ...placement, scale: placement.scale ?? 1 }];
          const safe = constrainCameraToHeads({ x: placement.x, y: 340, zoom: line.zoom ?? 1.7 }, framed);
          line.zoom = safe.zoom;
          line.camera = { keyframes: [{ at: 0, ...safe }, { at: 1, ...safe }] };
        }
        action = `reframe line ${i + 1} around speaker "${line.actorId}" head and torso`;
      } else {
        delete line.focus;
        delete line.zoom;
        line.shot = 'wide';
      }
      if (creativeAligned && creativeFlat[i]) {
        if (issue.id.startsWith('camera.framing.') && line.actorId) {
          creativeFlat[i].line.shot = line.shot; creativeFlat[i].line.focus = [...(line.focus ?? [])]; creativeFlat[i].line.zoom = line.zoom;
        } else {
          delete creativeFlat[i].line.focus; delete creativeFlat[i].line.zoom; creativeFlat[i].line.shot = 'wide';
        }
      }
      repair(issue.id, `line ${i + 1}: ${action}`);
    }
  }

  // --- 4b. missing clue / named props: place a visible procedural prop ---
  if (stage) {
    for (const issue of issueList) {
      if (!canRepair()) break;
      if (!String(issue.id).startsWith('visual.asset.missing.')) continue;
      const name = issue.evidence?.prop || String(issue.id).slice('visual.asset.missing.'.length);
      const scene = (stage.scenes ?? []).find(s => s.id === issue.evidence?.sceneId) ?? stage.scenes?.[0];
      if (!scene) continue;
      const hero = resolveHeroProp(name);
      const kind = hero.kind && hero.kind !== 'vector' ? hero.kind : 'vector';
      const prop = {
        id: `clue-${String(name).replace(/[^a-z0-9]+/gi, '').slice(0, 18) || 'prop'}`,
        kind,
        label: String(name).slice(0, 40).toUpperCase(),
        x: 1040,
        y: 560,
        scale: 0.72,
      };
      if (kind === 'vector') prop.art = createPropArt(hero.art || name, { label: name });
      scene.props = scene.props ?? [];
      if (!scene.props.some(p => p.id === prop.id)) scene.props.push(prop);
      const written = creative.screenplay.scenes.find(s => s?.id === scene.id);
      if (written) {
        written.props = Array.isArray(written.props) ? written.props : [];
        if (!written.props.some(p => p?.id === prop.id)) written.props.push(structuredClone(prop));
      }
      repair(issue.id, `place visible clue "${name}" on stage at (${prop.x},${prop.y})`);
    }
  }

  // --- 5. graphics cues ---
  const cueList = Array.isArray(ep.cues) ? ep.cues : [];
  const cueFix = [];
  const keptCues = [];
  cueList.forEach((cue, i) => {
    if (!validCue(cue)) {
      if (!canRepair()) { keptCues.push(cue); return; }
      cueFix.push({ issueId: `graphics.cue.${i}`, action: `remove invalid ${cue?.type ?? 'unknown'} graphic cue ${i + 1}` });
      return;
    }
    keptCues.push(structuredClone(cue));
  });
  if (cueFix.length) { ep.cues = keptCues; cueFix.forEach(f => repair(ids.has(f.issueId) ? f.issueId : 'graphics.invalid', f.action)); }
  let cues = Array.isArray(ep.cues) ? ep.cues : [];
  const cuesDirty = { value: cueFix.length > 0 };
  // Clamp timing of cues that start after / run past the end.
  cues.forEach((cue, i) => {
    if (!canRepair()) return;
    if (!Number.isFinite(cue.start) || !Number.isFinite(cue.duration) || total <= 0) return;
    if (cue.start >= total) {
      const d = Math.min(cue.duration, Math.max(0.1, total));
      cue.duration = Math.max(0.1, Math.min(d, total));
      cue.start = Math.max(0, round3(total - cue.duration));
      cuesDirty.value = true;
      repair(ids.has(`graphics.timing.${i}`) ? `graphics.timing.${i}` : `graphics.overrun.${i}`, `move ${cue.type} cue ${i + 1} inside the episode (start ${round3(cue.start)}s, duration ${round3(cue.duration)}s)`);
    } else if (cue.start + cue.duration > total + 1) {
      cue.duration = Math.max(0.1, round3(total - cue.start));
      cuesDirty.value = true;
      repair(ids.has(`graphics.overrun.${i}`) ? `graphics.overrun.${i}` : `graphics.timing.${i}`, `trim ${cue.type} cue ${i + 1} to end with the episode (duration ${round3(cue.duration)}s)`);
    }
  });
  // Resolve same-keyer overlaps by delaying the later cue.
  {
    const order = cues.map((c, i) => ({ c, i })).sort((a, b) => a.c.start - b.c.start || a.i - b.i);
    const busyUntil = new Map(); // lane -> end of the last cue in it
    for (const { c, i } of order) {
      if (!canRepair()) break;
      const lane = laneOf(c.type);
      if (!lane) continue;
      const clear = Math.max(0, ...[...busyUntil].filter(([other]) => other === lane || other === 'full' || lane === 'full').map(([, end]) => end));
      if (c.start < clear - 0.05) {
        const newStart = round3(clear);
        if (total <= 0 || newStart + Math.min(c.duration, 0.5) <= total) {
          const old = c.start;
          c.start = newStart;
          if (total > 0 && c.start + c.duration > total) c.duration = Math.max(0.1, round3(total - c.start));
          cuesDirty.value = true;
          repair(`graphics.overlap`, `delay ${c.type} cue ${i + 1} from ${round3(old)}s to ${newStart}s to clear the overlapping cue`);
        } else {
          c.duration = Math.max(0.1, round3(Math.max(0.1, round3(total - c.start))));
          cuesDirty.value = true;
          repair(`graphics.overlap`, `trim overlapping ${c.type} cue ${i + 1}`);
        }
      }
      busyUntil.set(lane, Math.max(busyUntil.get(lane) ?? 0, c.start + c.duration));
    }
  }
  // Ensure opening + credits.
  const openLimit = total > 0 ? Math.min(8, total * 0.2) : 8;
  const waived = waivedGraphics({ creative });
  if (!budgetHit && !waived.opening && !cues.some(c => OPENING_TYPES.includes(c.type) && c.start <= openLimit)) {
    const title = String(ep.title || 'Tonight').trim().slice(0, 48) || 'Tonight';
    const dur = clamp(round3(Math.min(4, total > 0 ? total * 0.15 : 4)), 0.1, 4);
    const bumper = { type: 'bumper', start: 0, duration: Math.max(0.1, dur), title, detail: String(creative?.concept?.tagline ?? '').trim().length <= 80 ? String(creative?.concept?.tagline ?? '').trim() : '' };
    if (validCue(bumper)) { cues.unshift(bumper); cuesDirty.value = true; repair('graphics.missingOpening', `add opening bumper "${title}" at 0s`); }
  }
  if (!budgetHit && !waived.credits && !cues.some(c => c.type === 'credits')) {
    const title = String(ep.title || 'The End').trim().slice(0, 48) || 'The End';
    const detail = (Array.isArray(ep.cast) ? ep.cast : []).filter(Boolean).slice(0, 3).join(' • ').slice(0, 80);
    const dur = clamp(round3(Math.min(4, total > 0 ? total : 4)), 0.1, 4);
    const start = round3(Math.max(0, total - dur));
    const credits = { type: 'credits', start, duration: Math.max(0.1, dur), title, detail };
    if (validCue(credits)) { cues.push(credits); cuesDirty.value = true; repair('graphics.missingCredits', `add closing credits cue at ${start}s`); }
    else repair('graphics.missingCredits', 'credits title/detail could not be normalized');
  }
  if (cuesDirty.value) {
    try { ep.cues = normalizeCues(cues); } catch { /* keep prior valid list */ }
    // Keep a mirrored copy on the creative state when the engine stored cues there.
    if (isObj(creative.graphics) && Array.isArray(creative.graphics.cues)) creative.graphics.cues = structuredClone(ep.cues ?? []);
  }

  // --- 6. sound: drop invalid cues / voice, clamp timing, sanitize settings ---
  if (Array.isArray(ep.soundCues)) {
    const next = [];
    ep.soundCues.forEach((cue, i) => {
      if (!canRepair()) { next.push(cue); return; }
      const cleaned = sanitizeSoundCue(cue);
      if (!cleaned) {
        const idHit = [...ids].find(id => id === `sound.voice.${i}` || id === `sound.recipe.${i}` || id === `sound.cue.${i}`) ?? (cue?.kind === 'voice' ? 'sound.voice' : 'sound.cue');
        const why = cue?.kind === 'voice' ? 'remove voice cue (voice synthesis is disabled)' : !cue?.recipe ? 'remove invalid sound cue' : `remove sound cue ${i + 1} (invalid recipe/params/timing)`;
        repair(idHit, why);
        return;
      }
      if (cleaned.start !== cue.start && Number.isFinite(cleaned.start)) {
        if (cleaned.start >= total && total > 0) {
          const old = cleaned.start;
          cleaned.start = round3(Math.max(0, total - Math.min(cleaned.duration ?? 1, total)));
          repair(ids.has(`sound.timing.${i}`) ? `sound.timing.${i}` : 'sound.timing', `move sound cue ${i + 1} from ${old}s to ${cleaned.start}s so it starts inside the episode`);
        }
      }
      if (cue && cleaned.start === cue.start && JSON.stringify(cleaned) !== JSON.stringify(cue)) repair(ids.has(`sound.cue.${i}`) ? `sound.cue.${i}` : 'sound.cue', `clamp fields of sound cue ${i + 1}`);
      next.push(cleaned);
    });
    if (next.length !== ep.soundCues.length || JSON.stringify(next) !== JSON.stringify(ep.soundCues)) ep.soundCues = next;
  }
  if (ep.sound !== undefined && canRepair()) {
    const cleanSound = sanitizeSoundSettings(ep.sound);
    if (JSON.stringify(cleanSound) !== JSON.stringify(ep.sound)) {
      repair('sound.settings', cleanSound ? 'remove invalid fields from episode.sound' : 'remove invalid episode.sound');
      if (cleanSound) ep.sound = cleanSound; else delete ep.sound;
    }
  }
  const cs = creative.sound;
  if (isObj(cs) && canRepair()) {
    const cleanSound = sanitizeSoundSettings(cs);
    if (JSON.stringify(cleanSound) !== JSON.stringify(cs)) {
      if (cleanSound) creative.sound = { ...cs, ...cleanSound };
      else if (cs.recipe != null) { delete cs.recipe; repair('sound.recipeSettings', 'remove unknown creative.sound.recipe'); }
    }
    if (cs.recipe != null) { try { getRecipe(cs.recipe); } catch { delete cs.recipe; repair('sound.recipeSettings', 'remove unknown creative.sound.recipe'); } }
    for (const key of ['cues', 'soundCues']) {
      if (!Array.isArray(cs[key])) continue;
      const clean = cs[key].map(sanitizeSoundCue).filter(Boolean);
      if (clean.length !== cs[key].length) { cs[key] = clean; repair('sound.creativeCues', `remove ${cs[key].length} invalid cue(s) from creative.sound.${key}`); }
    }
  }

  // --- 7. art direction + backdrops ---
  if (ep.artDirection !== undefined && canRepair()) {
    try { normalizeArtDirection(ep.artDirection); } catch {
      const old = ep.artDirection; delete ep.artDirection;
      repair('artDirection.invalid', `remove invalid artDirection "${old}"`);
    }
  }
  if (creative.visual && creative.visual.artDirection !== undefined && canRepair()) {
    try { normalizeArtDirection(creative.visual.artDirection); } catch {
      const old = creative.visual.artDirection; delete creative.visual.artDirection;
      repair('artDirection.creative', `remove invalid creative.visual.artDirection "${old}"`);
    }
  }
  for (const scene of stage?.scenes ?? []) {
    if (!canRepair()) break;
    if (scene.backdrop === undefined) continue;
    try { normalizeVectorArt(scene.backdrop); } catch {
      delete scene.backdrop;
      const dir = creative.sceneDirections?.[scene.id];
      if (isObj(dir)) { delete dir.backdrop; delete dir.vectorArt; }
      repair(`backdrop.invalid.${scene.id}`, `remove invalid backdrop vector art from scene "${scene.id}"`);
    }
  }

  // --- 7b. bounded visual repair (max 2 surgical passes; dialogue is preserved) ---
  if (canRepair()) {
    const visual = runVisualRepairLoop({ ...project, creative }, ep, { ...options, maxPasses: 2 });
    if (visual.passes.some(p => p.repairs.length)) {
      ep = visual.episode;
      if (isObj(visual.project?.creative)) Object.assign(creative, visual.project.creative);
      for (const pass of visual.passes) {
        for (const item of pass.repairs) repair(item.issueId, item.action);
      }
    }
    if ((visual.unresolved ?? []).some(i => i.severity === 'error')) {
      for (const item of visual.unresolved.filter(i => i.severity === 'error')) {
        skipped.push({ id: item.id, message: item.message });
      }
    }
  }

  // --- 8. final validation + authoritative remaining list ---
  let finalEpisode = ep;
  let schemaOk = true;
  try {
    finalEpisode = validateEpisode(structuredClone(ep));
  } catch (err) {
    schemaOk = false;
    skipped.push({ id: 'episode.schema', message: `Repaired episode still fails validation: ${err.message}` });
  }
  const qa2 = runQA(finalEpisode, { ...project, creative }, { ...options, frames: options.frames ?? options.rendererFrames });
  const remaining = qa2.issues.map(i => ({ id: i.id, severity: i.severity, message: i.message, evidence: i.evidence }));
  if (budgetHit) remaining.push({ id: 'repair.budget', severity: 'warning', message: `Repair budget of ${maxRepairs} actions was exhausted`, evidence: { maxRepairs } });
  const changed = repairs.map(r => ({ type: 'repair', issueId: r.issueId, detail: r.action }));
  const dialoguePreserved = (finalEpisode.lines ?? []).every((line, i) => {
    if (i >= lineTextBefore.length) return true;
    return String(line?.text ?? '') === String(lineTextBefore[i] ?? '') || repairs.some(r => /remove empty line|remove duplicate line|placeholder/.test(r.action));
  });
  return {
    creative,
    episode: finalEpisode,
    repairs,
    remaining,
    changed,
    skipped,
    schemaOk,
    exhausted: budgetHit,
    qa: qa2,
    dialoguePreserved,
    reviewKind: qa2.stats?.reviewKind ?? 'deterministic-geometry',
    visionModelUsed: false,
  };
}

function windowsForScene(episode, sceneId) {
  const timeline = lineTimeline(episode.lines);
  return sceneWindows(episode, timeline).get(sceneId) ?? { id: sceneId, start: 0, end: 0, lines: 0 };
}
