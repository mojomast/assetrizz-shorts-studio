// Wave 2 flagship profile: art-direction looks, camera-director coverage and
// layered performance direction applied on top of the legacy flagship documents.
// Pure data transformation: no I/O, clock or randomness. Callers opt in with
// flagships(ids, {profile: 'wave2'}); the legacy default is unchanged.
import { episode } from './network.mjs';
import { directEpisode } from './camera-director.mjs';
import { cameraAt } from '../public/core/tv-camera.mjs';
import { stageAt, stageCamera } from '../public/core/tv-stage.mjs';
import { normalizeVectorArt } from './vector-art.mjs';
import { findVectorPropRecipe, resolveRecipeParams, buildRecipeArt } from './vector-recipes.mjs';

export const WAVE2_PROFILE = 'wave2';

// Per-production look and camera format. Art-direction ids are validated by
// episode(); camera formats by directEpisode().
export const WAVE2_PROFILES = Object.freeze({
  'flagships-dishwasher-incident': Object.freeze({ artDirection: 'illustrated-sitcom', cameraFormat: 'sitcom', vector: 'none' }),
  'flagships-behind-kitchen-door': Object.freeze({ artDirection: 'documentary', cameraFormat: 'documentary', vector: 'none' }),
  'flagships-after-hours': Object.freeze({ artDirection: 'stylized-sitcom', cameraFormat: 'late-night', vector: 'none' }),
  'flagships-signal-news': Object.freeze({ artDirection: 'minimal-vector', cameraFormat: 'news', vector: 'none' }),
  'flagships-interactive': Object.freeze({ artDirection: 'illustrated-sitcom', cameraFormat: 'sitcom', vector: 'cake', sharedWindows: [[108, 120]] }),
  'flagships-interactive-open': Object.freeze({ artDirection: 'illustrated-sitcom', cameraFormat: 'sitcom', vector: 'cake', sharedWindows: [[108, 120]] }),
  'flagships-interactive-nana': Object.freeze({ artDirection: 'illustrated-sitcom', cameraFormat: 'sitcom', vector: 'cake', sharedWindows: [[108, 120]] }),
  'flagships-interactive-ending-gideon': Object.freeze({ artDirection: 'illustrated-sitcom', cameraFormat: 'sitcom', vector: 'cake' }),
  'flagships-interactive-stinger-nana': Object.freeze({ artDirection: 'illustrated-sitcom', cameraFormat: 'sitcom', vector: 'cake' })
});

// Character baselines for the layered performance engine (listening/breathing/
// sway/blink personality). Legacy documents leave actor.emotion unset.
export const WAVE2_ACTOR_EMOTIONS = Object.freeze({
  marnie: 'warm', milo: 'warm', verity: 'neutral', nana: 'warm',
  gull: 'shy', crumb: 'suspicious', priya: 'warm', theo: 'nervous'
});

const SPEAKER_CLIP_EMOTION = [
  [/^(skeptic|g-shrug|slow-burn|face-palm)$/, 'suspicious'],
  [/^(g-celebrate|g-bow|big-relief|suds-shake|pocket-groove|dance-)/, 'triumphant'],
  [/^(not-me|startle-guard|missed-sneeze|sneak|gasp|carton-catch|double-take)$/, 'nervous'],
  [/^(wave|hand-on-heart|g-nod|pass-baton|offer-seat|shared-laugh|tip-hat|hug-open|hug-pat|seated-laugh|seated-wave)$/, 'warm']
];

const LISTENER_CLIP = [
  [/^(skeptic|g-shrug|slow-burn|face-palm|not-me)$/, { listening: 'skeptical', emotion: 'suspicious' }],
  [/^(g-celebrate|wave|shared-laugh|seated-laugh|seated-wave|tip-hat|hug-open|hug-pat|big-relief|suds-shake|pocket-groove|dance-)/, { listening: 'smile', emotion: 'warm' }],
  [/^(hand-on-heart|g-nod|offer-seat|pass-baton)$/, { listening: 'nod', emotion: 'warm' }],
  [/^(startle-guard|missed-sneeze|gasp|carton-catch|sneak)$/, { listening: 'concern', emotion: 'nervous' }]
];

function clipMatch(table, clip) {
  if (typeof clip !== 'string' || clip === 'auto' || clip === 'idle') return null;
  for (const [pattern, value] of table) if (pattern.test(clip)) return value;
  return null;
}

// Deterministic per-line direction cues derived from authored clips. Existing
// cues (for example choreography contact anchors) always win.
function wave2Direction(line) {
  const direction = {};
  const existing = line.direction ?? {};
  const merge = (actorId, cue) => {
    if (!cue || !Object.keys(cue).length) return;
    direction[actorId] = { ...(existing[actorId] ?? {}), ...cue, ...(existing[actorId] ?? {}) };
    // Keep the authored cue exactly when it already specifies the field.
    for (const key of Object.keys(existing[actorId] ?? {})) direction[actorId][key] = existing[actorId][key];
  };
  const speakerId = line.silent ? null : line.actorId;
  const wide = !(line.focus?.length);
  if (speakerId) {
    const clip = line.performances?.[speakerId];
    const emotion = clipMatch(SPEAKER_CLIP_EMOTION, clip);
    const cue = {};
    if (emotion) cue.emotion = emotion;
    if (wide) cue.gaze = 'audience';
    merge(speakerId, cue);
  }
  const performances = line.performances ?? {};
  for (const [actorId, clip] of Object.entries(performances)) {
    if (actorId === speakerId) continue;
    const listen = clipMatch(LISTENER_CLIP, clip);
    if (listen) merge(actorId, listen);
  }
  for (const [actorId, cue] of Object.entries(existing)) if (!direction[actorId]) direction[actorId] = cue;
  return Object.keys(direction).length ? direction : null;
}

function applyDirection(base) {
  const out = structuredClone(base);
  for (const actor of out.stage.actors) {
    if (WAVE2_ACTOR_EMOTIONS[actor.id]) actor.emotion = WAVE2_ACTOR_EMOTIONS[actor.id];
  }
  for (const line of out.lines) {
    const direction = wave2Direction(line);
    if (direction) line.direction = direction;
  }
  return out;
}

// Curated vector prop replacement. Episode-local props only: pinned starter
// props stay untouched so resource provenance remains truthful.
function vectorCake(prop) {
  const recipe = findVectorPropRecipe('wedding-cake');
  const params = resolveRecipeParams(recipe, { label: prop.label || '1 YEAR' });
  const art = normalizeVectorArt(buildRecipeArt(recipe, params));
  const scale = Math.round((prop.scale ?? 1) * 0.66 * 1000) / 1000;
  const next = { ...prop, kind: 'vector', art, scale };
  delete next.color;
  delete next.label;
  return next;
}

function applyVectorProps(ep, profile) {
  if (profile.vector !== 'cake') return;
  for (const scene of ep.stage.scenes) {
    scene.props = scene.props.map(prop => (prop.kind === 'cake' ? vectorCake(prop) : prop));
  }
}

// Locked shots longer than 1.5 s get a gentle 4% push-in (or forward drift for
// wide framing) so prop inserts, establishing shots and news reads do not sit
// frozen. Existing moving cameras and the shared interactive bridge window are
// left untouched.
const PUSH_FACTOR = 1.04;
const PUSH_MIN_DURATION = 1.5;
function applyGentleMotion(ep, profile) {
  const r2 = value => Math.round(value * 100) / 100;
  let start = 0;
  for (const [index, line] of ep.lines.entries()) {
    const span = {start, end: start + line.duration};
    start = span.end;
    if (line.duration < PUSH_MIN_DURATION) continue;
    if ((profile.sharedWindows ?? []).some(([from, to]) => span.start >= from - 1e-6 && span.end <= to + 1e-6)) continue;
    if (line.camera) {
      const a = cameraAt({camera: line.camera}, 0);
      const b = cameraAt({camera: line.camera}, 1);
      if (!a || !b) continue;
      if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) + Math.abs(a.zoom - b.zoom) > 0.05) continue; // already moving
      const zoom = Math.min(4, a.zoom * PUSH_FACTOR);
      if (zoom - a.zoom < 0.005) continue;
      line.camera = {easing: 'smooth', keyframes: [
        {at: 0, x: r2(a.x), y: r2(a.y), zoom: r2(a.zoom)},
        {at: 1, x: r2(a.x), y: r2(a.y), zoom: r2(zoom)}
      ]};
    } else {
      const scene = ep.stage.scenes.find(item => item.id === line.sceneId) ?? ep.stage.scenes[0];
      const mid = (span.start + span.end) / 2;
      const view = stageCamera(stageAt(ep, line, mid).items, line, 0.5);
      if (!view || !Number.isFinite(view.zoom)) continue;
      const zoom = Math.min(4, view.zoom * (view.zoom <= 1.03 ? 1.03 : PUSH_FACTOR));
      if (zoom - view.zoom < 0.005) continue;
      line.camera = {easing: 'smooth', keyframes: [
        {at: 0, x: r2(view.x), y: r2(view.y), zoom: r2(view.zoom)},
        {at: 1, x: r2(view.x), y: r2(view.y), zoom: r2(zoom)}
      ]};
    }
  }
}

function authoredOverride(line) {
  return {
    shot: line.shot ?? 'auto',
    focus: [...(line.focus ?? [])],
    ...(line.zoom !== undefined ? { zoom: line.zoom } : {})
  };
}

function authoredIsWide(line) {
  return line.shot === 'wide' || !(line.focus?.length);
}

const MASTER_SHOTS = new Set(['establishing', 'wide']);

// Decide whether the director's pick beats the authored framing for a line.
// Returns null to keep the director plan, or a short reason to override it with
// the authored framing.
function overrideReason(line, plan, sceneProps) {
  const authoredFocus = line.focus ?? [];
  const propFramed = authoredFocus.some(id => sceneProps.has(id));
  if (propFramed && line.silent) return 'authored prop framing';
  const wide = authoredIsWide(line);
  if (line.silent) {
    if (!wide) return 'authored silent beat';
    return MASTER_SHOTS.has(plan.shotType) ? null : 'silent wide needs master';
  }
  if (MASTER_SHOTS.has(plan.shotType)) return wide ? null : 'authored single over master';
  if (plan.shotType === 'insert') return null;
  if (plan.shotType === 'group') return wide ? null : 'authored framing over group';
  if ((plan.focus ?? []).includes(line.actorId)) return null;
  return 'director shot omits speaker';
}

// Run the camera director with iterative authored-framing overrides. The plan
// is recomputed whenever overrides change because overridden lines reset pacing
// state for the lines that follow.
export function planWave2Camera(base, profile, maxPasses = 6) {
  const propsByScene = new Map(base.stage.scenes.map(scene => [scene.id, new Set((scene.props ?? []).map(prop => prop.id))]));
  const overrides = {};
  const reasons = {};
  // Shared interactive windows stay byte-identical across branch variants, so
  // their framing uses the authored scene-relative override in every variant.
  let cursor = 0;
  const spans = base.lines.map(line => {
    const span = {start: cursor, end: cursor + line.duration};
    cursor = span.end;
    return span;
  });
  for (const [i, span] of spans.entries()) {
    if ((profile.sharedWindows ?? []).some(([from, to]) => span.start >= from - 1e-6 && span.end <= to + 1e-6)) {
      overrides[i] = authoredOverride(base.lines[i]);
      reasons[i] = 'shared interactive window';
    }
  }
  let result = null;
  for (let pass = 0; pass < maxPasses; pass++) {
    result = directEpisode(structuredClone(base), { format: profile.cameraFormat, overrides });
    let changed = false;
    for (const [i, line] of base.lines.entries()) {
      if (Object.hasOwn(overrides, i)) continue;
      const reason = overrideReason(line, result.plan[i], propsByScene.get(line.sceneId) ?? new Set());
      if (reason) {
        overrides[i] = authoredOverride(line);
        reasons[i] = reason;
        changed = true;
      }
    }
    for (const issue of result.diagnostics.issues) {
      const i = issue.line - 1;
      if (i < 0 || i >= base.lines.length || Object.hasOwn(overrides, i)) continue;
      overrides[i] = authoredOverride(base.lines[i]);
      reasons[i] = `director diagnostic: ${issue.issue}`;
      changed = true;
    }
    if (!changed) break;
  }
  return { ...result, overrides, reasons };
}

// Apply the Wave 2 profile to one legacy flagship episode. Returns the
// validated episode plus camera diagnostics; options.artDirection/cameraFormat
// can override the profile defaults.
export function applyFlagshipWave2(input, options = {}) {
  const profile = WAVE2_PROFILES[input?.id];
  if (!profile) throw new Error(`No Wave 2 flagship profile for ${input?.id}`);
  const config = {
    ...profile,
    ...(options.artDirection !== undefined ? { artDirection: options.artDirection } : {}),
    ...(options.cameraFormat !== undefined ? { cameraFormat: options.cameraFormat } : {}),
    ...(options.vector !== undefined ? { vector: options.vector } : {})
  };
  const base = episode(structuredClone(input));
  const directed = applyDirection(base);
  const camera = planWave2Camera(directed, config);
  const next = structuredClone(camera.episode);
  applyVectorProps(next, config);
  next.artDirection = config.artDirection;
  applyGentleMotion(next, config);
  const out = episode(next);
  return {
    episode: out,
    camera: {
      format: camera.diagnostics.format,
      lines: camera.diagnostics.lines,
      plannedLines: camera.diagnostics.plannedLines,
      overriddenLines: camera.diagnostics.overriddenLines,
      preservedLines: camera.diagnostics.preservedLines,
      cuts: camera.diagnostics.cuts,
      averageShotLength: camera.diagnostics.averageShotLength,
      coverage: camera.diagnostics.coverage,
      composition: camera.diagnostics.composition,
      repetition: camera.diagnostics.repetition,
      issues: camera.diagnostics.issues,
      warnings: camera.diagnostics.warnings,
      overrides: camera.overrides,
      overrideReasons: camera.reasons,
      templates: camera.diagnostics.templates,
      storyboard: camera.storyboard
    }
  };
}
