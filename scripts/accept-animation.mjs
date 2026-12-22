// Visual + numerical acceptance harness for the directed rig performance layer.
// Renders before/after stage contact sheets from the pinned real-rig snapshot,
// computes pixel/motion metrics and checks IK, grounding, gaze and contacts.
//
//   $env:ASSETRIZZ_ROOT='...\data\real-rigs'; $env:TMPDIR='...\data\tmp'
//   node scripts/accept-animation.mjs --mode both --out docs/evidence/animation
//   node scripts/accept-animation.mjs --scenario walk-stop --mode after
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createCanvas, loadImage, Path2D } from '@napi-rs/canvas';
import { episode } from '../lib/network.mjs';
import { syncStage } from '../lib/stage.mjs';
import { choreograph } from '../lib/choreography.mjs';
import { generateMotion, sampleMotion } from '../lib/motions.mjs';
import { emotions } from '../lib/performance.mjs';
import { drawFrame } from '../public/core/tv-frame.mjs';
import { drawStage, stageAt } from '../public/core/tv-stage.mjs';
import { prepareCast, rigPerformance, setAnimationQuality } from '../public/core/tv-rigs.mjs';
import { basePose, resolvePose, skeletonOf, rigToWorld, propGripWorld, grounding } from '../public/core/rig-animation.mjs';

globalThis.Path2D ??= Path2D;
const root = process.env.ASSETRIZZ_ROOT;
assert(root, 'Set ASSETRIZZ_ROOT to the pinned real-rig snapshot');
const argv = process.argv.slice(2);
const arg = (name, fallback) => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] ?? fallback : fallback; };
const modeArg = arg('mode', 'both');
const modes = modeArg === 'both' ? ['before', 'after'] : [modeArg];
assert(modes.every(m => m === 'before' || m === 'after'), 'mode must be before, after or both');
const outDir = resolve(arg('out', join(process.env.TMPDIR || tmpdir(), 'animation-accept')));
const only = arg('scenario', null);
const station = { name: 'Stage', logo: 'TV', number: 15, accent: '#56efdb' };
const bases = JSON.parse(await readFile(join(root, 'selection.json'), 'utf8'));
const io = {
  createCanvas: (w, h) => createCanvas(w, h),
  async loadJson(rel) { try { return JSON.parse(await readFile(join(root, rel), 'utf8')); } catch { return null; } },
  async loadImage(rel) { try { return await loadImage(await readFile(join(root, rel))); } catch { return null; } },
};

const TILE_W = 640, TILE_H = 360, FRAME_W = 1280, FRAME_H = 720;

function cueAt(ep, t) {
  let start = 0;
  for (let i = 0; i < ep.lines.length; i++) {
    const line = ep.lines[i], end = start + line.duration;
    if (t < end || i === ep.lines.length - 1) {
      const tt = Math.min(t, end);
      return { line, index: i, progress: Math.min(1, Math.max(0, (tt - start) / line.duration)), t: tt };
    }
    start = end;
  }
}
function renderStage(ep, t) {
  const canvas = createCanvas(FRAME_W, FRAME_H), ctx = canvas.getContext('2d');
  drawStage(ctx, ep, cueAt(ep, t));
  return canvas;
}
function renderBroadcast(ep, t) {
  const canvas = createCanvas(FRAME_W, FRAME_H), ctx = canvas.getContext('2d');
  drawFrame(ctx, ep, station, t);
  return canvas;
}
function rgba(canvas) {
  const ctx = canvas.getContext('2d');
  return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
}
function sha(buf) { return createHash('sha256').update(buf).digest('hex'); }
const round = (n, d = 3) => Number(n.toFixed(d));

// Mean absolute per-channel difference (0..255) and fraction of visibly changed pixels.
function diffMetrics(a, b, region) {
  const [x0, y0, x1, y1] = region ?? [0, 0, FRAME_W, FRAME_H];
  let sum = 0, count = 0, changed = 0, n = 0;
  for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) {
    const i = (y * FRAME_W + x) * 4;
    const d = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
    sum += d; n++;
    if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) > 12) changed++;
    count++;
  }
  return { meanAbs: round(sum / (n * 3), 4), changedFraction: round(changed / count, 4) };
}
function diffCanvas(a, b, gain = 3) {
  const canvas = createCanvas(FRAME_W, FRAME_H), ctx = canvas.getContext('2d');
  const img = ctx.createImageData(FRAME_W, FRAME_H);
  for (let i = 0; i < a.length; i += 4) {
    img.data[i] = Math.min(255, Math.abs(a[i] - b[i]) * gain);
    img.data[i + 1] = Math.min(255, Math.abs(a[i + 1] - b[i + 1]) * gain);
    img.data[i + 2] = Math.min(255, Math.abs(a[i + 2] - b[i + 2]) * gain);
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}
function labelTile(ctx, text, x, y) {
  ctx.save();
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.textBaseline = 'top';
  const w = ctx.measureText(text).width + 14;
  ctx.fillStyle = '#060d1dcc'; ctx.fillRect(x, y, w, 24);
  ctx.fillStyle = '#fff'; ctx.fillText(text, x + 7, y + 4);
  ctx.restore();
}
function gridSheet(items, cols) {
  // items: [{canvas, label}]
  const rows = Math.ceil(items.length / cols);
  const sheet = createCanvas(cols * TILE_W, rows * TILE_H), ctx = sheet.getContext('2d');
  ctx.fillStyle = '#0b1020'; ctx.fillRect(0, 0, sheet.width, sheet.height);
  items.forEach((it, i) => {
    const x = (i % cols) * TILE_W, y = Math.floor(i / cols) * TILE_H;
    ctx.drawImage(it.canvas, x, y, TILE_W, TILE_H);
    labelTile(ctx, it.label, x + 8, y + 8);
  });
  return sheet;
}
function compareSheet(frames, before, after) {
  const cols = frames.length;
  const sheet = createCanvas(cols * TILE_W, 3 * TILE_H), ctx = sheet.getContext('2d');
  ctx.fillStyle = '#0b1020'; ctx.fillRect(0, 0, sheet.width, sheet.height);
  for (let i = 0; i < cols; i++) {
    const x = i * TILE_W;
    ctx.drawImage(before[i], x, 0, TILE_W, TILE_H);
    labelTile(ctx, `before · t=${frames[i].t}s`, x + 8, 8);
    ctx.drawImage(after[i], x, TILE_H, TILE_W, TILE_H);
    labelTile(ctx, `after · t=${frames[i].t}s`, x + 8, TILE_H + 8);
    const a = rgba(before[i]), b = rgba(after[i]);
    const d = diffMetrics(a, b);
    ctx.drawImage(diffCanvas(a, b), x, 2 * TILE_H, TILE_W, TILE_H);
    labelTile(ctx, `diff (x3) · meanAbs=${d.meanAbs} changed=${(d.changedFraction * 100).toFixed(1)}%`, x + 8, 2 * TILE_H + 8);
  }
  return sheet;
}

// Evaluate the directed performance layer for one actor at absolute time t.
function perfAt(ep, t, actorId) {
  const cue = cueAt(ep, t), state = stageAt(ep, cue.line, t);
  const item = state.world.actors.find(a => a.id === actorId);
  if (!item) return null;
  const ev = rigPerformance(ep, item.seat, cue.line, cue.progress, t, item, state.world);
  return { ev, item, cue, state, line: cue.line };
}
const seatOf = (ep, id) => ep.stage.actors.findIndex(a => a.id === id);
const restAnkle = (sk, side) => sk.J[side + '_ankle'];

// ---- scenarios ------------------------------------------------------------

function stageEp(id, title, actors, placements, lines, extra = {}) {
  return episode({
    id, kind: 'talk', title,
    stage: { version: 1, actors, scenes: [{ id: 'main', name: 'Studio', location: 'studio', placements, props: [] }] },
    lines, ...extra,
  });
}

const scenarioDefs = [];
const scenario = def => scenarioDefs.push(def);

scenario({
  name: 'rest-listen',
  description: 'Two rigs: Ada (impatient) presents while Bo (warm) listens, nods and tracks her; breathing, sway, blinks and speech beats.',
  broadcast: 1.8,
  frames: [{ t: 0.6, label: 'speech + listening' }, { t: 1.8, label: 'nod / wrist-check' }, { t: 3.1, label: 'settle' }],
  build() {
    return stageEp('rest-listen', 'Rest and listen', [
      { id: 'ada', name: 'Ada', rig: { base: bases[0] }, emotion: 'impatient' },
      { id: 'bo', name: 'Bo', rig: { base: bases[2] }, emotion: 'warm' },
    ], [{ actorId: 'ada', x: 430, y: 612, scale: 0.95 }, { actorId: 'bo', x: 860, y: 612, scale: 0.95 }],
    [{ duration: 4.5, text: 'Did you see the new plan? It changes everything.', actorId: 'ada', speaker: 0, shot: 'wide',
      acting: { action: 'present', intensity: 0.75 },
      direction: { ada: { gaze: 'auto', footPlant: true }, bo: { listening: 'nod', gaze: 'speaker', footPlant: true, blend: 0.35 } } }]);
  },
});

scenario({
  name: 'talk-gesture',
  description: 'Triumphant speaker (cheer gesture) with overlapping speech beats and a warm smiling listener.',
  frames: [{ t: 0.55, label: 'anticipation' }, { t: 0.95, label: 'gesture hit' }, { t: 1.55, label: 'follow-through' }],
  build() {
    return stageEp('talk-gesture', 'Big announcement', [
      { id: 'ada', name: 'Ada', rig: { base: bases[1] } },
      { id: 'bo', name: 'Bo', rig: { base: bases[3] } },
    ], [{ actorId: 'ada', x: 450, y: 614, scale: 0.98 }, { actorId: 'bo', x: 850, y: 610, scale: 0.95 }],
    [{ duration: 3.2, text: 'We did it! This is the big one!', actorId: 'ada', speaker: 0, shot: 'wide',
      acting: { action: 'cheer', emotion: 'triumphant', intensity: 1 },
      direction: { ada: { gaze: 'audience' }, bo: { emotion: 'warm', listening: 'smile', gaze: 'speaker' } } }]);
  },
});

scenario({
  name: 'walk-stop',
  description: 'Ada walks 560 px along her placement path while waving, closes her final step without sliding and settles to stance; Bo watches skeptically.',
  frames: [{ t: 0.55, label: 'mid walk' }, { t: 1.25, label: 'mid walk' }, { t: 2.05, label: 'closing step' }, { t: 2.75, label: 'stopped' }],
  broadcast: 2.75,
  build() {
    return stageEp('walk-stop', 'Coming through', [
      { id: 'ada', name: 'Ada', rig: { base: bases[0] }, emotion: 'warm' },
      { id: 'bo', name: 'Bo', rig: { base: bases[4] }, emotion: 'suspicious' },
    ], [{ actorId: 'ada', x: 300, y: 614, scale: 0.95, path: [{ at: 2.2, x: 860, y: 614 }] },
      { actorId: 'bo', x: 1010, y: 604, scale: 0.9 }],
    [{ duration: 4.6, text: 'Coming through — watch this!', actorId: 'ada', speaker: 0, shot: 'wide',
      acting: { action: 'wave', intensity: 0.85 },
      direction: { ada: { footPlant: true, gaze: 'listener', blend: 0.2 }, bo: { listening: 'skeptical', gaze: 'speaker', footPlant: true } } }]);
  },
});

scenario({
  name: 'handoff-contact',
  description: 'Choreographed pass-cup: handTarget keeps the receiver\'s hand on the cup handle through and after the ownership switch.',
  frames: [{ t: 1.0, label: 'approach' }, { t: 2.0, label: 'handoff beat' }, { t: 2.6, label: 'received' }],
  build() {
    const base = syncStage({
      id: 'handoff-contact', kind: 'talk', title: 'Handoff',
      stage: { version: 1, actors: [
        { id: 'ada', name: 'Ada', rig: { base: bases[0] } },
        { id: 'bo', name: 'Bo', rig: { base: bases[2] } },
      ], scenes: [{ id: 'main', name: 'Studio', location: 'studio', placements: [
        { actorId: 'ada', x: 380, y: 612, scale: 0.9 }, { actorId: 'bo', x: 900, y: 612, scale: 0.9 },
      ], props: [] }] },
      lines: [{ duration: 4, text: 'Here, take the cup.', actorId: 'ada', speaker: 0, shot: 'wide' }],
    });
    return episode(choreograph(base, { recipe: 'pass-cup', lineIndex: 0, beat: 0.5 }));
  },
});

scenario({
  name: 'handshake-contact',
  description: 'Choreographed handshake: mutual handTarget meets both hands at one shared contact point on the beat.',
  frames: [{ t: 1.25, label: 'approach' }, { t: 2.0, label: 'contact beat' }, { t: 2.7, label: 'pump' }],
  build() {
    const base = syncStage({
      id: 'handshake-contact', kind: 'talk', title: 'Handshake',
      stage: { version: 1, actors: [
        { id: 'ada', name: 'Ada', rig: { base: bases[1] } },
        { id: 'bo', name: 'Bo', rig: { base: bases[5] } },
      ], scenes: [{ id: 'main', name: 'Studio', location: 'studio', placements: [
        { actorId: 'ada', x: 360, y: 612, scale: 0.92 }, { actorId: 'bo', x: 920, y: 612, scale: 0.92 },
      ], props: [] }] },
      lines: [{ duration: 4, text: 'Good to meet you!', actorId: 'ada', speaker: 0, shot: 'wide' }],
    });
    return episode(choreograph(base, { recipe: 'handshake', lineIndex: 0, beat: 0.5 }));
  },
});

const ENSEMBLE_EMOTIONS = ['warm', 'impatient', 'nervous', 'deadpan', 'triumphant', 'suspicious', 'shy', 'neutral'];
function ensembleActors() {
  return ENSEMBLE_EMOTIONS.map((emotion, i) => ({
    id: 'a' + i, name: 'Actor ' + i, rig: { base: bases[i % bases.length] }, emotion,
  }));
}
function ensemblePlacements() {
  return ENSEMBLE_EMOTIONS.map((_, i) => ({ actorId: 'a' + i, x: 92 + i * 156.5, y: 612, scale: 0.72 }));
}

scenario({
  name: 'ensemble-8',
  description: 'Eight real rigs with eight personas: speaker 0 presents, speaker 2 points and asks; listeners nod, tilt, sweep or stay deadpan while tracking the speaker.',
  frames: [{ t: 1.2, label: 'line 1 · a0 presents' }, { t: 3.0, label: 'line 1 · late' }, { t: 5.1, label: 'line 2 · a2 asks' }, { t: 6.0, label: 'line 2 · mid' }],
  broadcast: 1.2,
  build() {
    return stageEp('ensemble-8', 'Eight voices', ensembleActors(), ensemblePlacements(), [
      { duration: 4, text: 'Listen up — we have big news!', actorId: 'a0', speaker: 0, shot: 'wide', acting: { action: 'present', reaction: 'auto', intensity: 0.8 } },
      { duration: 4, text: 'What do you think?', actorId: 'a2', speaker: 2, shot: 'wide', acting: { action: 'point', reaction: 'auto', intensity: 0.85 } },
    ]);
  },
});

scenario({
  name: 'personas',
  description: 'The same authored "surprised" clip on eight actors: amplitude/tempo multipliers and posture make every persona visibly different.',
  frames: [{ t: 0.55, label: 'anticipation' }, { t: 0.78, label: 'peak' }, { t: 1.35, label: 'recovery' }],
  build() {
    const clip = generateMotion({ id: 'persona-g', name: 'Persona showcase', gesture: 'surprised', duration: 2.4, side: 'right', intensity: 0.9 });
    const names = ENSEMBLE_EMOTIONS.map((_, i) => 'a' + i);
    return stageEp('personas', 'Personas', ensembleActors(), ensemblePlacements(), [
      { duration: 2.4, silent: true, text: '', actorId: 'a0', speaker: 0, shot: 'wide',
        performances: Object.fromEntries(names.map(id => [id, 'persona-g'])) },
    ], { motions: [clip] });
  },
});

scenario({
  name: 'sleeves',
  description: 'Wide gestures (new celebrate, surprised and triumphant clips) on three real rigs: articulated two-bone sleeves replace the stretched arc.',
  frames: [{ t: 0.5, label: 'wind-up' }, { t: 0.74, label: 'wide gesture' }, { t: 1.15, label: 'settle' }],
  build() {
    const motions = [
      generateMotion({ id: 's-celebrate', name: 'Celebrate', gesture: 'celebrate', duration: 2, side: 'right' }),
      generateMotion({ id: 's-surprised', name: 'Surprised', gesture: 'surprised', duration: 2, side: 'left' }),
      generateMotion({ id: 's-triumphant', name: 'Triumphant', gesture: 'triumphant', duration: 2, side: 'right' }),
    ];
    return stageEp('sleeves', 'Sleeve check',
      ['a0', 'a1', 'a2'].map((id, i) => ({ id, name: 'Actor ' + i, rig: { base: bases[[0, 1, 4][i]] } })),
      [{ actorId: 'a0', x: 250, y: 616, scale: 0.98 }, { actorId: 'a1', x: 640, y: 616, scale: 0.98 }, { actorId: 'a2', x: 1040, y: 616, scale: 0.98 }],
      [{ duration: 2, silent: true, text: '', actorId: 'a0', speaker: 0, shot: 'wide', performances: { a0: 's-celebrate', a1: 's-surprised', a2: 's-triumphant' } }],
      { motions });
  },
});

//<<SCENARIOS-END>>

// ---- analyses -------------------------------------------------------------

function pushCheck(checks, name, value, pass, limit) { checks.push({ name, value, pass: !!pass, limit }); }
function mean(arr) { return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0; }

// Maximum arm reach ratio (shoulder->wrist / arm length) across sampled poses.
function reachAudit(ep, times, actorIds) {
  let worstArm = 0, worstLeg = 0, clampedSamples = 0, samples = 0, penetration = 0;
  for (const t of times) for (const id of actorIds) {
    const p = perfAt(ep, t, id); if (!p) continue;
    const { ev } = p; samples++;
    if (ev.resolved.clamped) clampedSamples++;
    for (const side of ['left', 'right']) {
      const ratio = ev.resolved.arms[side].reach ?? 0;
      worstArm = Math.max(worstArm, ratio);
      const leg = ev.resolved.legs[side];
      worstLeg = Math.max(worstLeg, leg.reach);
      penetration = Math.max(penetration, ev.pose[side + '_ankle'][1] - ev.sk.J[side + '_ankle'][1]);
    }
  }
  return { worstArm: round(worstArm, 4), worstLeg: round(worstLeg, 4), clampedSamples, samples, maxAnkleBelowRest: round(penetration, 3) };
}
const ARM_LIMIT = 0.982, LEG_LIMIT = 1.012, GROUND_TOL = 0.5;

const analyses = {};

analyses['rest-listen'] = (ep, api) => {
  const checks = [], metrics = {};
  const region = [480, 90, 1120, 700];
  const act = mode => { const a = api.extra(mode, 1.0), b = api.extra(mode, 1.25); return diffMetrics(rgba(a), rgba(b), region).meanAbs; };
  const actBefore = api.before ? act('before') : null, actAfter = act('after');
  metrics.listenerActivity025s = { before: actBefore, after: round(actAfter, 4) };
  pushCheck(checks, 'performance activity over 0.25 s (actor crop)', `${actBefore ?? 'n/a'} -> ${round(actAfter, 4)}`,
    actBefore == null || actAfter > actBefore * 1.15, 'after > before * 1.15');
  let maxNod = 0, listenSamples = 0, blinks = 0, adaTorsoSway = [], adaBreath = [], boGaze = null, boGazeTargets = new Set();
  const grounded = { ada: true, bo: true };
  for (let t = 0.1; t < 4.4; t += 0.05) {
    const bo = perfAt(ep, t, 'bo'), ada = perfAt(ep, t, 'ada');
    if (!bo || !ada) continue;
    if (bo.ev.perf.listen) maxNod = Math.max(maxNod, bo.ev.perf.listen.nod);
    if (bo.ev.layerNames.includes('listen')) listenSamples++;
    if (bo.ev.viseme === 'blink') blinks++;
    if (t >= 1.0 && t <= 3.6) {
      adaTorsoSway.push(ada.ev.pose.torso[0]); adaBreath.push(ada.ev.pose.torso[1]);
      boGazeTargets.add(bo.ev.gaze.targetId);
      if (t >= 1.1 && t <= 1.8) for (const [id, p] of [['ada', ada], ['bo', bo]]) {
        for (const side of ['left', 'right']) {
          const rest = restAnkle(p.ev.sk, side), a = p.ev.pose[side + '_ankle'];
          if (Math.abs(a[0] - rest[0]) > 0.05 || a[1] - rest[1] > GROUND_TOL + 1e-6) grounded[id] = false;
        }
      }
    }
    if (t >= 1.7 && t <= 1.9) boGaze = bo.ev.gaze;
  }
  metrics.listener = { maxNodPulse: round(maxNod, 3), listenLayerSamples: listenSamples, blinks, gazeTargets: [...boGazeTargets] };
  metrics.speakerSwayRigPx = { range: round(Math.max(...adaTorsoSway) - Math.min(...adaTorsoSway), 3), breathRange: round(Math.max(...adaBreath) - Math.min(...adaBreath), 3) };
  pushCheck(checks, 'listener gaze tracks speaker (bo -> ada)', boGaze && `${boGaze.targetId} angle=${round(boGaze.angle, 1)}`, boGaze && boGaze.targetId === 'ada' && boGaze.angle < -3, 'target ada, angle < -3');
  pushCheck(checks, 'listener nod reaction', round(maxNod, 3), maxNod > 0.4, '> 0.4');
  pushCheck(checks, 'listening layer active while speaker holds floor', listenSamples, listenSamples > 40, '> 40 samples');
  pushCheck(checks, 'deterministic blinks while listening', blinks, blinks >= 1, '>= 1 sample');
  pushCheck(checks, 'speaker breathing/sway varies', metrics.speakerSwayRigPx, metrics.speakerSwayRigPx.range > 0.4 && metrics.speakerSwayRigPx.breathRange > 0.3, 'range > 0.4 / breath > 0.3 rig px');
  pushCheck(checks, 'feet planted (no slide, no ground penetration)', grounded, grounded.ada && grounded.bo, 'ankle x == rest, y <= rest + 0.5');
  const audit = reachAudit(ep, [0.6, 1.8, 3.1], ['ada', 'bo']);
  metrics.reach = audit;
  pushCheck(checks, 'IK reach envelopes respected', audit, audit.worstArm <= ARM_LIMIT + 1e-3 && audit.worstLeg <= LEG_LIMIT + 1e-3 && audit.maxAnkleBelowRest <= GROUND_TOL + 1e-6, `arm<=${ARM_LIMIT} leg<=${LEG_LIMIT}`);
  return { metrics, checks };
};

analyses['talk-gesture'] = (ep, api) => {
  const checks = [], metrics = {};
  let peakGesture = 0, overlap = false, speechLayer = false, clamps = 0, samples = 0;
  const layersSeen = new Set();
  for (let t = 0.05; t <= 3.15; t += 0.05) {
    const p = perfAt(ep, t, 'ada'); if (!p) continue; const ev = p.ev; samples++;
    if (ev.resolved.clamped) clamps++;
    ev.layerNames.forEach(n => layersSeen.add(n));
    if (ev.layerNames.includes('speech')) speechLayer = true;
    const g = Math.abs(ev.delta?.right_wrist?.[1] ?? 0) + Math.abs(ev.delta?.left_wrist?.[1] ?? 0);
    peakGesture = Math.max(peakGesture, g);
    const layerHand = Math.abs(ev.proc.left_wrist[1]) + Math.abs(ev.proc.right_wrist[1]) + Math.abs(ev.proc.head_angle);
    if (g > 120 && layerHand > 0.5) overlap = true;
  }
  metrics.gesture = { peakAuthoredLiftRigPx: round(peakGesture, 1), overlapWithLayers: overlap, speechLayer, layersSeen: [...layersSeen], clampedSamples: clamps, samples };
  pushCheck(checks, 'authored gesture layer active', round(peakGesture, 1), peakGesture > 250, '> 250 rig px combined lift');
  pushCheck(checks, 'speech + procedural layers overlap the gesture', overlap, overlap && speechLayer, 'gesture > 120 and layer offset > 0.5');
  pushCheck(checks, 'procedural layer stack present', [...layersSeen].join(','), ['breath', 'sway', 'posture', 'speech', 'signature', 'gaze'].every(n => layersSeen.has(n)), 'breath,sway,posture,speech,signature,gaze');
  const audit = reachAudit(ep, Array.from({ length: 32 }, (_, i) => 0.05 + i * 0.1), ['ada', 'bo']);
  metrics.reach = audit;
  pushCheck(checks, 'IK reach envelopes respected', audit, audit.worstArm <= ARM_LIMIT + 1e-3 && audit.worstLeg <= LEG_LIMIT + 1e-3, `arm<=${ARM_LIMIT} leg<=${LEG_LIMIT}`);
  const bo = perfAt(ep, 1.4, 'bo');
  pushCheck(checks, 'listener gaze toward speaker', bo?.ev.gaze.targetId, bo?.ev.gaze.targetId === 'ada' && bo.ev.gaze.angle < -3, 'ada');
  return { metrics, checks };
};

analyses['walk-stop'] = (ep, api) => {
  const checks = [], metrics = {};
  const dt = 1 / 60, stopT = 2.2;
  // After: planted-foot world drift while the placement path is moving.
  let slideAfter = 0, steps = new Set(), maxLift = 0, prev = null, maxLate = 0, settleAfter = 0, pen = 0, audit;
  for (let t = 0.01; t < 4.5; t += dt) {
    const p = perfAt(ep, t, 'ada'); if (!p) continue; const ev = p.ev, item = p.item, geo = ev.geometry, sk = ev.sk;
    const cur = {
      left: rigToWorld(item, geo, sk.rigW, sk.rigH, ev.pose.left_ankle),
      right: rigToWorld(item, geo, sk.rigW, sk.rigH, ev.pose.right_ankle),
      liftL: restAnkle(sk, 'left')[1] - ev.pose.left_ankle[1], liftR: restAnkle(sk, 'right')[1] - ev.pose.right_ankle[1],
    };
    if (t < stopT) {
      if (prev) for (const [side, lift] of [['left', cur.liftL], ['right', cur.liftR]]) {
        const prevLift = side === 'left' ? prev.liftL : prev.liftR;
        if (lift < 1.2 && prevLift < 1.2) slideAfter += Math.hypot(cur[side].x - prev[side].x, cur[side].y - prev[side].y);
      }
      if (ev.walk) { steps.add(ev.walk.step.step); }
      maxLift = Math.max(maxLift, cur.liftL, cur.liftR);
    } else {
      for (const side of ['left', 'right']) {
        const rest = restAnkle(sk, side), a = ev.pose[side + '_ankle'];
        settleAfter = Math.max(settleAfter, Math.abs(a[0] - rest[0]), Math.abs(a[1] - rest[1]));
      }
    }
    pen = Math.max(pen, grounding(sk, ev.pose).penetration);
    prev = cur;
  }
  // Before: legacy baked walk clip with the same placement path; planted foot is dragged with the body.
  let slideBefore = 0, prevLegacy = null, popBefore = 0, popAfter = 0;
  for (let t = 0.01; t < 2.2; t += dt) {
    const p = perfAt(ep, t, 'ada'); const ev = p.ev, sk = ev.sk, item = p.item, geo = ev.geometry;
    const res = resolvePose(sk, basePose(ev.actor, { clip: 'walk', time: t }));
    const cur = { left: rigToWorld(item, geo, sk.rigW, sk.rigH, res.pose.left_ankle), right: rigToWorld(item, geo, sk.rigW, sk.rigH, res.pose.right_ankle),
      liftL: restAnkle(sk, 'left')[1] - res.pose.left_ankle[1], liftR: restAnkle(sk, 'right')[1] - res.pose.right_ankle[1] };
    if (prevLegacy) for (const [side, lift] of [['left', cur.liftL], ['right', cur.liftR]]) {
      const prevLift = side === 'left' ? prevLegacy.liftL : prevLegacy.liftR;
      if (lift < 1.2 && prevLift < 1.2) slideBefore += Math.hypot(cur[side].x - prevLegacy[side].x, cur[side].y - prevLegacy[side].y);
    }
    prevLegacy = cur;
  }
  {
    const p1 = perfAt(ep, 2.15, 'ada'), p2 = perfAt(ep, 2.25, 'ada');
    const sk = p1.ev.sk, item = p1.item, geo = p1.ev.geometry;
    const leg = (p, t, mode) => {
      if (mode === 'after') return rigToWorld(item, geo, sk.rigW, sk.rigH, p.ev.pose.left_ankle);
      const res = resolvePose(sk, mode === 'walk' ? basePose(p.ev.actor, { clip: 'walk', time: t }) : basePose(p.ev.actor, { clip: 'speaking', time: t }));
      return rigToWorld(item, geo, sk.rigW, sk.rigH, res.pose.left_ankle);
    };
    popAfter = Math.hypot(leg(p2, 2.25, 'after').x - leg(p1, 2.15, 'after').x, leg(p2, 2.25, 'after').y - leg(p1, 2.15, 'after').y);
    popBefore = Math.hypot(leg(p2, 2.25, 'speaking').x - leg(p1, 2.15, 'walk').x, leg(p2, 2.25, 'speaking').y - leg(p1, 2.15, 'walk').y);
  }
  metrics.grounding = {
    plantedSlidePx: { before: round(slideBefore, 2), after: round(slideAfter, 4) },
    stopAnklePopPx: { before: round(popBefore, 2), after: round(popAfter, 3) },
    steps: steps.size, maxLiftRigPx: round(maxLift, 1), maxLiftStagePx: round(maxLift * 0.95 * 0.2579, 1), settleAfterStopRigPx: round(settleAfter, 4), maxPenetrationRigPx: round(pen, 3),
  };
  pushCheck(checks, 'planted foot does not slide while walking', `${round(slideBefore, 1)} -> ${round(slideAfter, 3)} px`, slideAfter < 0.5 && slideBefore > 50, 'after < 0.5 px, before > 50 px');
  pushCheck(checks, 'feet settle to rest stance at stop', round(settleAfter, 4), settleAfter < 0.01, '< 0.01 rig px after stop');
  pushCheck(checks, 'no ankle pop at walk stop', `${round(popBefore, 2)} -> ${round(popAfter, 2)} px`, popAfter < 1.0 && popAfter < popBefore, 'after < 1 px and < before');
  pushCheck(checks, 'synchronized stepping during travel', `${steps.size} steps, lift ${round(maxLift, 1)} rig px`, steps.size >= 3 && maxLift > 10 && maxLift < 70, '>= 3 steps, lift 10..70 rig px');
  pushCheck(checks, 'ground penetration bounded', round(pen, 3), pen <= 0.51, '<= 0.5 rig px');
  const bo = perfAt(ep, 1.3, 'bo');
  pushCheck(checks, 'stationary listener watches the walker', bo?.ev.gaze.targetId, bo?.ev.gaze.targetId === 'ada' && bo.ev.gaze.angle < -3, 'ada');
  metrics.reach = reachAudit(ep, [0.55, 1.25, 2.05, 2.75], ['ada', 'bo']);
  return { metrics, checks };
};

const wristWorldOf = (p, side) => rigToWorld(p.item, p.ev.geometry, p.ev.sk.rigW, p.ev.sk.rigH, p.ev.pose[side + '_wrist']);
const firstHand = hand => hand ? Object.keys(hand.applied)[0] : null;

analyses['handoff-contact'] = (ep, api) => {
  const checks = [], metrics = {};
  const gripFor = (p, hand) => propGripWorld(p.state.world.props.find(pr => pr.id === hand.id));
  const errFor = (p, at) => {
    const hand = p.ev.hand; if (!hand) return null;
    const side = firstHand(hand), w = wristWorldOf(p, side), g = gripFor(p, hand);
    return Math.hypot(w.x - g.x, w.y - g.y);
  };
  const recBeat = perfAt(ep, 2.0, 'bo'), recAfter = perfAt(ep, 2.6, 'bo'), giver = perfAt(ep, 1.0, 'ada');
  const recDist = errFor(recBeat), recAfterDist = errFor(recAfter), giverDist = errFor(giver);
  // Legacy before: same choreographed clip and placement, but no handTarget / personality layer.
  const legacyErr = (actorId, t, cupId) => {
    const p = perfAt(ep, t, actorId), custom = ep.motions.find(m => m.id === p.line.performances?.[actorId]);
    const res = resolvePose(p.ev.sk, basePose(p.ev.actor, { clip: 'apose', custom: true, poseDelta: sampleMotion(custom, t) }));
    const prop = p.state.world.props.find(pr => pr.id === cupId); if (!prop) return null;
    const g = propGripWorld(prop), side = p.ev.direction.handTarget.hand;
    const w = rigToWorld(p.item, p.ev.geometry, p.ev.sk.rigW, p.ev.sk.rigH, res.pose[side + '_wrist']);
    return Math.hypot(w.x - g.x, w.y - g.y);
  };
  const recBefore = legacyErr('bo', 2.0, 'dance-take');
  metrics.handToCupHandlePx = { receiverBefore: round(recBefore, 2), receiverAfter: round(recDist, 3), receiverAfterHold: round(recAfterDist, 3), giverAfter: round(giverDist, 2) };
  metrics.hand = { receiverErrorRigPx: round(recBeat.ev.hand?.error ?? NaN, 3), receiverWeight: recBeat.ev.hand?.weight, giverErrorRigPx: round(giver.ev.hand?.error ?? NaN, 2), giverClamped: giver.ev.hand?.clamped };
  pushCheck(checks, 'receiver hand lands on cup handle at handoff', `${round(recBefore, 1)} -> ${round(recDist, 2)} px`, recDist != null && recDist < 2 && recBefore > recDist + 4, '< 2 px and better than legacy');
  pushCheck(checks, 'receiver hand keeps holding cup after beat', round(recAfterDist, 3), recAfterDist != null && recAfterDist < 2, '< 2 px');
  pushCheck(checks, 'giver hand reaches clamp-bounded toward cup', `${round(giverDist, 1)} px (err ${round(giver.ev.hand?.error ?? NaN, 1)} rig px)`, giverDist != null && giverDist < 22 && giver.ev.hand.weight > 0.99, '< 22 px (reach clamp)');
  const c1 = stageAt(ep, ep.lines[0], 1.9999).world.props[0], c2 = stageAt(ep, ep.lines[0], 2.0).world.props[0];
  const jump = Math.hypot(c1.x - c2.x, c1.y - c2.y);
  metrics.cupContinuityPx = round(jump, 5);
  pushCheck(checks, 'cup ownership switch stays continuous', round(jump, 4), jump < 0.01, '< 0.01 px');
  const bo = perfAt(ep, 1.2, 'bo');
  pushCheck(checks, 'receiver gazes at cup during approach', bo?.ev.gaze.targetId, typeof bo?.ev.gaze.targetId === 'string' && bo.ev.gaze.targetId.startsWith('dance-'), 'active cup segment');
  metrics.reach = reachAudit(ep, [1.0, 1.5, 2.0, 2.6, 3.2], ['ada', 'bo']);
  pushCheck(checks, 'IK reach envelopes respected', metrics.reach, metrics.reach.worstArm <= ARM_LIMIT + 1e-3, `arm<=${ARM_LIMIT}`);
  return { metrics, checks };
};

analyses['handshake-contact'] = (ep, api) => {
  const checks = [], metrics = {};
  const a = perfAt(ep, 2.0, 'ada'), b = perfAt(ep, 2.0, 'bo');
  const handA = a.ev.direction.handTarget.hand, handB = b.ev.direction.handTarget.hand;
  const wa = wristWorldOf(a, handA), wb = wristWorldOf(b, handB);
  const after = Math.hypot(wa.x - wb.x, wa.y - wb.y);
  // Legacy before: same choreography without mutual handTarget.
  const legacyWrist = p => {
    const custom = ep.motions.find(m => m.id === p.line.performances?.[p.item.id]);
    const res = resolvePose(p.ev.sk, basePose(p.ev.actor, { clip: 'apose', custom: true, poseDelta: sampleMotion(custom, 2.0) }));
    return rigToWorld(p.item, p.ev.geometry, p.ev.sk.rigW, p.ev.sk.rigH, res.pose[p.ev.direction.handTarget.hand + '_wrist']);
  };
  const la = legacyWrist(a), lb = legacyWrist(b);
  const before = Math.hypot(la.x - lb.x, la.y - lb.y);
  metrics.handGapPx = { before: round(before, 2), after: round(after, 3) };
  metrics.hand = { adaErrorRigPx: round(a.ev.hand?.error ?? NaN, 3), boErrorRigPx: round(b.ev.hand?.error ?? NaN, 3), weight: a.ev.hand?.weight };
  pushCheck(checks, 'mutual handTarget meets on the beat', `${round(before, 1)} -> ${round(after, 2)} px`, after < 2 && before > after + 8, '< 2 px and closer than legacy');
  pushCheck(checks, 'both hand targets fully engaged at beat', a.ev.hand?.weight, a.ev.hand && b.ev.hand && a.ev.hand.weight > 0.99 && b.ev.hand.weight > 0.99, 'weight 1');
  const shared = Math.hypot(a.ev.hand.point.x - b.ev.hand.point.x, a.ev.hand.point.y - b.ev.hand.point.y);
  pushCheck(checks, 'shared contact point agrees between performers', round(shared, 4), shared < 0.01, '< 0.01 px');
  metrics.reach = reachAudit(ep, [1.0, 1.5, 2.0, 2.4, 2.8, 3.4], ['ada', 'bo']);
  pushCheck(checks, 'IK reach envelopes respected', metrics.reach, metrics.reach.worstArm <= ARM_LIMIT + 1e-3, `arm<=${ARM_LIMIT}`);
  return { metrics, checks };
};

analyses['ensemble-8'] = (ep, api) => {
  const checks = [], metrics = {};
  const ids = ep.stage.actors.map(a => a.id);
  const at = t => ids.map(id => ({ id, ...perfAt(ep, t, id) }));
  const line1 = at(1.2), line2 = at(5.1), later = at(2.2);
  const emos = new Set(line1.map(p => p.ev.emotion));
  const signatures = new Set(line1.map(p => p.ev.perf.signature));
  const listeners1 = line1.filter(p => p.id !== 'a0'), listeners2 = line2.filter(p => p.id !== 'a2');
  const gaze1 = listeners1.filter(p => p.ev.gaze.targetId === 'a0').length;
  const gaze2 = listeners2.filter(p => p.ev.gaze.targetId === 'a2').length;
  const deadpan = line1.find(p => p.id === 'a3');
  let moved = 0, groundedBad = 0;
  line1.forEach((p, i) => {
    const q = later[i];
    const dHead = Math.abs(p.ev.pose.head_angle - q.ev.pose.head_angle);
    const dTorso = Math.abs(p.ev.pose.torso[0] - q.ev.pose.torso[0]);
    const dWrist = Math.max(Math.abs(p.ev.pose.left_wrist[1] - q.ev.pose.left_wrist[1]), Math.abs(p.ev.pose.right_wrist[1] - q.ev.pose.right_wrist[1]));
    if (dHead > 0.25 || dTorso > 0.25 || dWrist > 1.5) moved++;
  });
  for (const p of [...line1, ...line2]) for (const side of ['left', 'right']) {
    const rest = restAnkle(p.ev.sk, side), a = p.ev.pose[side + '_ankle'];
    if (Math.abs(a[0] - rest[0]) > 0.05 || a[1] - rest[1] > GROUND_TOL + 1e-6) groundedBad++;
  }
  metrics.ensemble = { emotions: line1.map(p => p.ev.emotion), signatures: line1.map(p => p.ev.perf.signature),
    listenersGazingAtSpeaker: { line1: gaze1, line2: gaze2, of: 7 }, deadpanGaze: deadpan?.ev.gaze.targetId,
    movedOver1s: moved, ungroundedFeet: groundedBad };
  pushCheck(checks, 'eight personas resolved', emos.size, emos.size === 8, '8 distinct emotions');
  pushCheck(checks, 'eight signature motifs', signatures.size, signatures.size === 8, '8 distinct motifs');
  pushCheck(checks, 'listeners track speaker 0 (line 1)', `${gaze1}/7`, gaze1 >= 5, '>= 5 of 7 listeners');
  pushCheck(checks, 'listeners track speaker 2 (line 2)', `${gaze2}/7`, gaze2 >= 5, '>= 5 of 7 listeners');
  pushCheck(checks, 'deadpan avoids eye contact', deadpan?.ev.gaze.targetId, deadpan?.ev.gaze.targetId === 'audience', 'audience');
  pushCheck(checks, 'every ensemble member moves over 1 s', moved, moved === 8, '8 of 8');
  pushCheck(checks, 'all feet grounded while standing', groundedBad, groundedBad === 0, '0 violations');
  metrics.reach = reachAudit(ep, [1.2, 3.0, 5.1, 6.0], ids);
  pushCheck(checks, 'IK reach envelopes respected', metrics.reach, metrics.reach.worstArm <= ARM_LIMIT + 1e-3 && metrics.reach.worstLeg <= LEG_LIMIT + 1e-3, `arm<=${ARM_LIMIT}`);
  return { metrics, checks };
};

analyses['personas'] = (ep, api) => {
  const checks = [], metrics = {};
  const ids = ep.stage.actors.map(a => a.id), t = 0.78, clip = ep.motions[0];
  const mag = ev => Math.abs(ev.delta?.right_wrist?.[0] ?? 0) + Math.abs(ev.delta?.right_wrist?.[1] ?? 0) +
    Math.abs(ev.delta?.left_wrist?.[0] ?? 0) + Math.abs(ev.delta?.left_wrist?.[1] ?? 0);
  const rows = ids.map(id => { const p = perfAt(ep, t, id); return { id, emotion: p.ev.emotion, gestureMagnitude: round(mag(p.ev), 1), headAngle: round(p.ev.pose.head_angle, 1) }; });
  const sorted = rows.slice().sort((a, b) => a.gestureMagnitude - b.gestureMagnitude);
  const ratio = sorted.at(-1).gestureMagnitude / Math.max(1e-6, sorted[0].gestureMagnitude);
  const legacy = sampleMotion(clip, t);
  const legacyMag = Math.abs(legacy.right_wrist[0]) + Math.abs(legacy.right_wrist[1]) + Math.abs(legacy.left_wrist[0]) + Math.abs(legacy.left_wrist[1]);
  metrics.personas = { gestureMagnitude: Object.fromEntries(rows.map(r => [r.emotion, r.gestureMagnitude])), maxMinRatio: round(ratio, 2),
    legacySameClipMagnitude: round(legacyMag, 1), legacyRatio: 1 };
  pushCheck(checks, 'personality amplitude/tempo separates one clip', `${sorted[0].gestureMagnitude} .. ${sorted.at(-1).gestureMagnitude} (x${round(ratio, 1)})`, ratio >= 2.5, 'max/min >= 2.5');
  pushCheck(checks, 'all eight personas distinct', new Set(rows.map(r => r.emotion)).size, new Set(rows.map(r => r.emotion)).size === 8, '8');
  metrics.reach = reachAudit(ep, [0.55, 0.78, 1.35], ids);
  pushCheck(checks, 'IK reach envelopes respected', metrics.reach, metrics.reach.worstArm <= ARM_LIMIT + 1e-3, `arm<=${ARM_LIMIT}`);
  return { metrics, checks };
};

analyses['sleeves'] = (ep, api) => {
  const checks = [], metrics = {};
  const ids = ['a0', 'a1', 'a2'];
  metrics.reach = reachAudit(ep, [0.45, 0.5, 0.74, 1.15, 1.3], ids);
  pushCheck(checks, 'wide gestures stay inside IK reach envelopes', metrics.reach, metrics.reach.worstArm <= ARM_LIMIT + 1e-3 && metrics.reach.worstLeg <= LEG_LIMIT + 1e-3, `arm<=${ARM_LIMIT}`);
  if (api.before && api.after) {
    const per = api.frames.map((f, i) => diffMetrics(rgba(api.before[i]), rgba(api.after[i])));
    metrics.sleeveFrameDiff = per.map(d => d.changedFraction);
    pushCheck(checks, 'arm/sleeve pixels change on every wide-gesture frame', per.map(d => d.changedFraction), per.every(d => d.changedFraction > 0.02), '> 2% pixels changed');
  }
  return { metrics, checks };
};

// ---- main -----------------------------------------------------------------

const requested = scenarioDefs.filter(sc => !only || sc.name === only);
assert(requested.length, 'no matching scenario');
await mkdir(outDir, { recursive: true });
for (const mode of modes) await mkdir(join(outDir, mode), { recursive: true });
const report = { generatedWith: { mode: modeArg, scenarios: requested.map(s => s.name) }, scenarios: {} };
const failures = [], allChecks = [];
for (const sc of requested) {
  const ep = sc.build();
  const { errors } = await prepareCast(ep, io);
  assert.deepEqual(errors, [], `${sc.name}: cast errors`);
  const images = {}, hashes = {};
  for (const mode of modes) {
    setAnimationQuality(mode === 'after');
    images[mode] = sc.frames.map(f => renderStage(ep, f.t));
    hashes[mode] = images[mode].map((c, i) => ({ t: sc.frames[i].t, sha256: sha(rgba(c)) }));
    const cols = Math.min(3, Math.ceil(Math.sqrt(sc.frames.length)));
    const grid = gridSheet(sc.frames.map((f, i) => ({ canvas: images[mode][i], label: `${mode} · t=${f.t}s · ${f.label}` })), cols);
    await writeFile(join(outDir, mode, `${sc.name}.png`), grid.toBuffer('image/png'));
    if (sc.broadcast !== undefined) {
      const b = renderBroadcast(ep, sc.broadcast);
      await writeFile(join(outDir, mode, `${sc.name}-broadcast.png`), b.toBuffer('image/png'));
    }
    setAnimationQuality(true);
  }
  const api = {
    before: images.before ?? null, after: images.after ?? null, frames: sc.frames,
    extra: (mode, t) => { setAnimationQuality(mode === 'after'); const c = renderStage(ep, t); setAnimationQuality(true); return c; },
  };
  const entry = { description: sc.description, frames: sc.frames.map(f => f.t), hashes };
  if (images.before && images.after) {
    const perFrame = sc.frames.map((f, i) => diffMetrics(rgba(images.before[i]), rgba(images.after[i])));
    const sheet = compareSheet(sc.frames, images.before, images.after);
    await writeFile(join(outDir, `${sc.name}-compare.png`), sheet.toBuffer('image/png'));
    entry.pixelDiff = { perFrame, meanAbs: round(mean(perFrame.map(d => d.meanAbs)), 4), changedFraction: round(mean(perFrame.map(d => d.changedFraction)), 4) };
  }
  if (analyses[sc.name]) {
    const { metrics, checks } = analyses[sc.name](ep, api);
    entry.metrics = metrics; entry.checks = checks;
    for (const c of checks) { c.scenario = sc.name; allChecks.push(c); if (!c.pass) failures.push(`${sc.name}: ${c.name} (${JSON.stringify(c.value)})`); }
  }
  report.scenarios[sc.name] = entry;
  if (entry.pixelDiff) console.log(`${sc.name}: diff meanAbs=${entry.pixelDiff.meanAbs} changed=${(entry.pixelDiff.changedFraction * 100).toFixed(1)}%`);
  for (const c of entry.checks ?? []) console.log(`   ${c.pass ? 'PASS' : 'FAIL'} ${c.name} -> ${JSON.stringify(c.value)}`);
}
report.checks = { total: allChecks.length, passed: allChecks.filter(c => c.pass).length, failed: allChecks.filter(c => !c.pass).length };
const metricsFile = modes.length === 2 ? 'metrics.json' : `metrics-${modes[0]}.json`;
await writeFile(join(outDir, metricsFile), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.checks), outDir);
if (failures.length) { console.error('FAILED CHECKS:\n' + failures.join('\n')); process.exitCode = 1; }
