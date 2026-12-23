// Bounded visual review and targeted repair loop.
// Combines deterministic geometry, optional pixel evidence, and multimodal
// findings only when VisionReviewEvidence is verifiable.

import {
  inspectGeometry, inspectMultimodal, inspectVisual, hashRenderedFrame, sha256Hex,
  VISUAL_DEFECT_TAXONOMY, VISUAL_LIMITS,
} from './visual-critic.mjs';
import { STAGE_WIDTH, STAGE_HEIGHT } from './camera-safety.mjs';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const isObj = v => Boolean(v) && typeof v === 'object' && !Array.isArray(v);

export const VISUAL_REVIEW_STAGES = Object.freeze([
  'background_and_asset_inspection',
  'rough_scene_composite',
  'camera_framing',
  'animation_keyframe_sequence',
  'cross_shot_continuity',
  'decoded_final_export',
]);

export const TARGETED_REPAIR_OPS = Object.freeze([
  'adjust_prop_transform',
  'adjust_actor_transform',
  'adjust_camera_framing',
  'fix_layer_order',
  'adjust_gaze_facing',
  'remove_duplicate_prop',
]);

function lineTimeline(lines) {
  const starts = [];
  let t = 0;
  for (const line of lines ?? []) {
    starts.push(t);
    if (!line?.parallel) t += Math.max(0, Number(line?.duration) || 0);
  }
  return { starts, duration: t };
}

function deriveSceneTimeline(episode, sceneTimeline) {
  if (Array.isArray(sceneTimeline) && sceneTimeline.length) return sceneTimeline;
  if (sceneTimeline && typeof sceneTimeline === 'object' && Array.isArray(sceneTimeline.scenes)) {
    return sceneTimeline.scenes;
  }
  const timeline = lineTimeline(episode?.lines);
  const windows = new Map();
  for (const scene of episode?.stage?.scenes ?? []) {
    windows.set(scene.id, { sceneId: scene.id, start: Infinity, end: -Infinity });
  }
  (episode?.lines ?? []).forEach((line, i) => {
    const w = windows.get(line.sceneId);
    if (!w) return;
    const start = timeline.starts[i] ?? 0;
    w.start = Math.min(w.start, start);
    w.end = Math.max(w.end, start + (Number(line.duration) || 0));
  });
  return [...windows.values()].map(w => ({
    ...w,
    start: Number.isFinite(w.start) ? w.start : 0,
    end: Number.isFinite(w.end) ? w.end : 0,
  }));
}

function cropSpec(reason, x, y, width, height) {
  return {
    reason,
    x: Math.round(clamp(x, 0, STAGE_WIDTH - 8)),
    y: Math.round(clamp(y, 0, STAGE_HEIGHT - 8)),
    width: Math.round(clamp(width, 16, STAGE_WIDTH)),
    height: Math.round(clamp(height, 16, STAGE_HEIGHT)),
    fullResolution: true,
  };
}

function addSample(samples, seen, sample) {
  const t = Math.max(0, Number(sample.t) || 0);
  const key = `${sample.reason}|${t.toFixed(3)}|${sample.sceneId ?? ''}`;
  if (seen.has(key)) return;
  seen.add(key);
  samples.push({
    t: Math.round(t * 1000) / 1000,
    reason: sample.reason,
    sceneId: sample.sceneId ?? null,
    stage: sample.stage ?? 'rough_scene_composite',
    preview: { maxWidth: 640, maxHeight: 360, kind: 'resized-preview' },
    crops: sample.crops ?? [],
  });
}

export function selectInspectionFrames(episode = {}, sceneTimeline = null) {
  const scenes = Array.isArray(episode?.stage?.scenes) ? episode.stage.scenes : [];
  const lines = Array.isArray(episode?.lines) ? episode.lines : [];
  const windows = deriveSceneTimeline(episode, sceneTimeline);
  const timeline = lineTimeline(lines);
  const samples = [];
  const seen = new Set();

  for (const win of windows) {
    const scene = scenes.find(s => s.id === win.sceneId) ?? scenes[0];
    addSample(samples, seen, {
      t: win.start, reason: 'scene_boundary_start', sceneId: win.sceneId,
      stage: 'background_and_asset_inspection',
    });
    addSample(samples, seen, {
      t: Math.max(win.start, win.end - 0.04), reason: 'scene_boundary_end', sceneId: win.sceneId,
      stage: 'cross_shot_continuity',
    });
    addSample(samples, seen, {
      t: win.start + Math.max(0, win.end - win.start) / 2, reason: 'scene_midpoint', sceneId: win.sceneId,
      stage: 'rough_scene_composite',
    });

    for (const placement of scene?.placements ?? []) {
      const path = Array.isArray(placement.path) ? placement.path : [];
      if (path.length) {
        addSample(samples, seen, {
          t: win.start, reason: 'character_entrance', sceneId: win.sceneId,
          stage: 'animation_keyframe_sequence',
          crops: [cropSpec('actor', (placement.x ?? 640) - 90, (placement.y ?? 560) - 300, 180, 300)],
        });
        for (const key of path) {
          addSample(samples, seen, {
            t: key.at ?? win.start, reason: 'animation_keyframe', sceneId: win.sceneId,
            stage: 'animation_keyframe_sequence',
          });
        }
      } else {
        addSample(samples, seen, {
          t: win.start + 0.05, reason: 'character_entrance', sceneId: win.sceneId,
          stage: 'animation_keyframe_sequence',
          crops: [cropSpec('actor', (placement.x ?? 640) - 90, (placement.y ?? 560) - 300, 180, 300)],
        });
      }
    }

    for (const prop of scene?.props ?? []) {
      const small = (prop.scale ?? 1) <= 0.85;
      addSample(samples, seen, {
        t: win.start + Math.max(0.1, (win.end - win.start) * 0.35),
        reason: prop.ownerId ? 'prop_interaction' : 'prop_presence',
        sceneId: win.sceneId,
        stage: 'rough_scene_composite',
        crops: [cropSpec(small ? 'small_prop' : 'prop', (prop.x ?? 640) - 50, (prop.y ?? 560) - 60, 100, 90)],
      });
    }
  }

  lines.forEach((line, i) => {
    const t = timeline.starts[i] ?? 0;
    const mid = t + Math.min(0.4, (Number(line.duration) || 0) / 2);
    const action = `${line.acting?.action ?? ''} ${line.acting?.motion ?? ''} ${line.action ?? ''} ${line.text ?? ''}`;
    if (/\b(enters|entering|walks in|arrives)\b/i.test(action)) {
      addSample(samples, seen, {
        t, reason: 'character_entrance', sceneId: line.sceneId, stage: 'animation_keyframe_sequence',
      });
    }
    if (/\b(holds|holding|picks up|grabs|hands|gives|cake|prop)\b/i.test(action)) {
      addSample(samples, seen, {
        t: mid, reason: 'prop_interaction', sceneId: line.sceneId, stage: 'rough_scene_composite',
      });
    }
    if (line.acting?.emotion || /\b(surpris|shock|laugh|cry|angry|smile|gasp)\b/i.test(action)) {
      addSample(samples, seen, {
        t: mid, reason: 'important_expression', sceneId: line.sceneId, stage: 'camera_framing',
      });
    }
    if (/\b(reveal|reveals|uncover|opens|shows)\b/i.test(action) || /\b(zoom|push|close)\b/i.test(action)) {
      addSample(samples, seen, {
        t: mid, reason: 'visual_reveal', sceneId: line.sceneId, stage: 'camera_framing',
      });
    }
    if (/[!?]$/.test(String(line.text ?? '').trim()) || /\b(punchline|joke|finally|twist)\b/i.test(action)) {
      addSample(samples, seen, {
        t: mid, reason: 'punchline', sceneId: line.sceneId, stage: 'camera_framing',
      });
    }
    if (!line.silent && String(line.text ?? '').trim()) {
      addSample(samples, seen, {
        t: mid, reason: 'subtitle_overlay', sceneId: line.sceneId, stage: 'decoded_final_export',
        crops: [cropSpec('subtitle', 64, 546, 1152, 138)],
      });
    }
    const zoom = Number.isFinite(line.zoom) ? line.zoom : null;
    if (zoom !== null) {
      addSample(samples, seen, {
        t: mid, reason: zoom >= 1.6 || zoom <= 0.85 ? 'camera_extreme' : 'camera_framing',
        sceneId: line.sceneId, stage: 'camera_framing',
      });
    }
    const keys = line.camera?.keyframes;
    if (Array.isArray(keys)) {
      for (const kf of keys) {
        addSample(samples, seen, {
          t: kf.at ?? mid, reason: 'camera_extreme', sceneId: line.sceneId, stage: 'camera_framing',
        });
      }
    }
  });

  for (const cue of episode.cues ?? []) {
    if (!Number.isFinite(cue?.start)) continue;
    addSample(samples, seen, {
      t: cue.start + Math.min(0.2, (Number(cue.duration) || 0) / 2),
      reason: cue.type === 'bumper' || cue.type === 'credits' ? 'title_overlay' : 'subtitle_overlay',
      sceneId: null,
      stage: 'decoded_final_export',
      crops: [cropSpec('title_or_graphic', 64, 36, 1152, 200)],
    });
  }

  samples.sort((a, b) => a.t - b.t || String(a.reason).localeCompare(String(b.reason)));
  return {
    stages: VISUAL_REVIEW_STAGES,
    samples,
    timestamps: samples.map(s => s.t),
    preview: { kind: 'resized-preview', maxWidth: 640, maxHeight: 360 },
    contactSheet: {
      kind: 'contact-sheet',
      columns: Math.min(4, Math.max(1, samples.length)),
      frames: samples.map(s => ({ t: s.t, reason: s.reason, preview: s.preview })),
    },
    fullResolutionCrops: samples.flatMap(s => (s.crops ?? []).map(crop => ({ ...crop, t: s.t, sampleReason: s.reason }))),
  };
}

function defectScore(report) {
  const findings = report?.findings ?? [];
  return findings.reduce((n, f) => n + (f.severity === 'error' ? 10 : f.severity === 'warning' ? 3 : 1), 0);
}

function isLocked(entity) {
  return entity?.locked === true;
}

function protectedDecision(project, episode, key) {
  const locks = [
    ...(project?.lockedTracks ?? []),
    ...(project?.creative?.lockedTracks ?? []),
    ...(episode?.lockedTracks ?? []),
    ...(project?.protectedCreativeDecisions ?? []),
  ].map(String);
  return locks.includes('all') || locks.includes(key);
}

function findScene(episode, sceneId) {
  return episode?.stage?.scenes?.find(s => s.id === sceneId) ?? episode?.stage?.scenes?.[0] ?? null;
}

export function planTargetedRepairs(episode, report, project = {}) {
  const ops = [];
  const seen = new Set();
  const push = (op) => {
    const key = `${op.op}|${op.sceneId ?? ''}|${op.actorId ?? ''}|${op.propId ?? ''}|${op.issueId ?? ''}`;
    if (seen.has(key)) return;
    seen.add(key);
    ops.push(op);
  };

  for (const issue of report?.findings ?? []) {
    const id = String(issue.id ?? '');
    const ev = issue.evidence ?? {};
    const scene = findScene(episode, ev.sceneId);
    if (!scene) continue;

    if (id.startsWith('visual.floating.') || id.startsWith('visual.propscale.') || id.startsWith('visual.relscale.') || id.startsWith('visual.penetrate.') || ev.defectType === 'floating_object' || ev.defectType === 'incorrect_relative_scale') {
      const prop = scene.props?.find(p => p.id === ev.propId);
      if (!prop || isLocked(prop) || protectedDecision(project, episode, 'props')) continue;
      const next = {};
      if (id.startsWith('visual.floating.') || ev.defectType === 'floating_object') {
        next.y = clamp(Math.max(Number(prop.y) || 0, 560), 470, 680);
        if (prop.ownerId) {
          const owner = scene.placements?.find(p => p.actorId === prop.ownerId);
          if (owner && Number.isFinite(owner.x)) {
            next.x = clamp(owner.x + ((prop.x ?? owner.x) >= owner.x ? 70 : -70), 80, 1200);
            next.y = clamp(owner.y ?? next.y, 470, 680);
          }
        }
      }
      if ((prop.scale ?? 1) >= 2.0 || id.startsWith('visual.propscale.') || id.startsWith('visual.relscale.') || ev.defectType === 'incorrect_relative_scale') {
        const handheld = /\b(cup|mug|glass|phone|mic|lantern)\b/i.test(`${prop.kind || ''} ${prop.label || ''} ${prop.id || ''}`) || prop.held || prop.ownerId;
        next.scale = clamp(prop.scale ?? 1, 0.25, handheld ? 1.35 : 1.4);
      }
      if (id.startsWith('visual.penetrate.')) {
        const actor = scene.placements?.find(p => p.actorId === ev.actorId);
        if (actor) next.x = clamp((actor.x ?? 640) + ((prop.x ?? 640) >= (actor.x ?? 640) ? 180 : -180), 80, 1200);
      }
      if (!Object.keys(next).length) continue;
      push({
        op: 'adjust_prop_transform', issueId: id, sceneId: scene.id, propId: prop.id,
        patch: next, reason: issue.message,
      });
    } else if (id.startsWith('visual.headclip.') || id.startsWith('visual.offscreen.') || id.startsWith('visual.scale.') || id.startsWith('visual.caption.face.') || ev.defectType === 'head_clipping' || ev.defectType === 'character_outside_frame') {
      const actor = scene.placements?.find(p => p.actorId === ev.actorId);
      if (!actor || isLocked(actor) || protectedDecision(project, episode, 'placements')) continue;
      const patch = {
        x: clamp(Number.isFinite(actor.x) ? actor.x : 640, 90, 1190),
        y: clamp(Number.isFinite(actor.y) ? actor.y : 560, 500, 680),
        scale: clamp(Number.isFinite(actor.scale) ? actor.scale : 1, VISUAL_LIMITS.scaleMin, 1.2),
      };
      if (id.startsWith('visual.headclip.') || ev.defectType === 'head_clipping') {
        patch.scale = clamp(Math.min(patch.scale, 1), VISUAL_LIMITS.scaleMin, 1.05);
        patch.y = clamp(Math.max(patch.y, 540), 500, 680);
      }
      push({
        op: 'adjust_actor_transform', issueId: id, sceneId: scene.id, actorId: actor.actorId,
        patch, reason: issue.message,
      });
    } else if (id.startsWith('visual.camera.') || ev.defectType === 'broken_visual_continuity') {
      if (protectedDecision(project, episode, 'camera')) continue;
      const lineIndex = ev.line;
      const line = Number.isInteger(lineIndex) ? episode.lines?.[lineIndex] : null;
      if (line && isLocked(line)) continue;
      push({
        op: 'adjust_camera_framing', issueId: id, sceneId: scene.id, line: lineIndex,
        patch: { zoom: 1.2 }, reason: issue.message,
      });
    } else if (id.startsWith('visual.layer.') || ev.defectType === 'incorrect_layering') {
      const prop = scene.props?.find(p => p.id === ev.propId);
      if (!prop || isLocked(prop) || protectedDecision(project, episode, 'props')) continue;
      push({
        op: 'fix_layer_order', issueId: id, sceneId: scene.id, propId: prop.id,
        patch: { z: (scene.placements?.find(p => p.actorId === ev.actorId)?.z ?? 0) - 1 },
        reason: issue.message,
      });
    } else if (id.startsWith('visual.orientation.') || id.startsWith('visual.gaze.') || ev.defectType === 'reversed_orientation' || ev.defectType === 'incorrect_gaze') {
      const actorId = ev.actorId ?? ev.left;
      const actor = scene.placements?.find(p => p.actorId === actorId);
      if (!actor || isLocked(actor) || protectedDecision(project, episode, 'placements')) continue;
      push({
        op: 'adjust_gaze_facing', issueId: id, sceneId: scene.id, actorId,
        patch: { flip: id.startsWith('visual.orientation.') ? false : actor.flip, gaze: 'partner' },
        reason: issue.message,
      });
    } else if (id.startsWith('visual.duplicate.') || ev.defectType === 'conflicting_background_object') {
      const dropId = ev.props?.[1] ?? ev.propId;
      const prop = scene.props?.find(p => p.id === dropId);
      if (!prop || isLocked(prop) || protectedDecision(project, episode, 'props')) continue;
      push({
        op: 'remove_duplicate_prop', issueId: id, sceneId: scene.id, propId: dropId,
        reason: issue.message,
      });
    }
  }
  return ops;
}

export function applyTargetedRepairs(episodeInput, ops, project = {}) {
  const episode = structuredClone(episodeInput ?? {});
  const applied = [];
  const skipped = [];
  for (const op of ops ?? []) {
    const scene = findScene(episode, op.sceneId);
    if (!scene) { skipped.push({ ...op, reason: 'scene missing' }); continue; }
    if (op.op === 'adjust_prop_transform') {
      const prop = scene.props?.find(p => p.id === op.propId);
      if (!prop || isLocked(prop) || protectedDecision(project, episode, 'props')) {
        skipped.push({ ...op, reason: 'locked or missing prop' });
        continue;
      }
      Object.assign(prop, op.patch ?? {});
      applied.push(op);
    } else if (op.op === 'adjust_actor_transform' || op.op === 'adjust_gaze_facing') {
      const actor = scene.placements?.find(p => p.actorId === op.actorId);
      if (!actor || isLocked(actor) || protectedDecision(project, episode, 'placements')) {
        skipped.push({ ...op, reason: 'locked or missing actor' });
        continue;
      }
      Object.assign(actor, op.patch ?? {});
      applied.push(op);
    } else if (op.op === 'adjust_camera_framing') {
      if (protectedDecision(project, episode, 'camera')) {
        skipped.push({ ...op, reason: 'protected camera decision' });
        continue;
      }
      const line = Number.isInteger(op.line) ? episode.lines?.[op.line] : episode.lines?.[0];
      if (!line || isLocked(line)) {
        skipped.push({ ...op, reason: 'locked or missing camera line' });
        continue;
      }
      if (Number.isFinite(op.patch?.zoom)) line.zoom = op.patch.zoom;
      applied.push(op);
    } else if (op.op === 'fix_layer_order') {
      const prop = scene.props?.find(p => p.id === op.propId);
      if (!prop || isLocked(prop)) {
        skipped.push({ ...op, reason: 'locked or missing prop' });
        continue;
      }
      if (Number.isFinite(op.patch?.z)) prop.z = op.patch.z;
      applied.push(op);
    } else if (op.op === 'remove_duplicate_prop') {
      const prop = scene.props?.find(p => p.id === op.propId);
      if (!prop || isLocked(prop)) {
        skipped.push({ ...op, reason: 'locked or missing prop' });
        continue;
      }
      scene.props = scene.props.filter(p => p.id !== op.propId);
      applied.push(op);
    } else {
      skipped.push({ ...op, reason: 'unknown op' });
    }
  }
  return { episode, applied, skipped };
}

async function renderAndInspect({ episode, project, renderFrames, visionInspector, options }) {
  let frames = [];
  if (typeof renderFrames === 'function') {
    frames = await renderFrames(episode, project);
    if (!Array.isArray(frames)) frames = [];
  } else if (Array.isArray(options.frames)) {
    frames = options.frames;
  }
  const geometry = inspectGeometry(episode, project, { ...options, frames });
  let report = geometry;
  if (typeof visionInspector === 'function' || (options.visionEvidence ?? options.evidence)?.length) {
    report = await inspectMultimodal(episode, project, {
      ...options, frames, visionInspector, visionEvidence: options.visionEvidence ?? options.evidence,
    });
  } else if (frames.length) {
    report = { ...geometry, reviewKind: 'deterministic-geometry+frame' };
  }
  const frameEvidence = (frames ?? []).map((frame, i) => ({
    index: i,
    t: frame?.t ?? frame?.time ?? null,
    imageHash: hashRenderedFrame(frame) ?? (typeof frame?.hash === 'string' ? frame.hash : null),
    meanLuma: frame?.meanLuma ?? null,
    lumaVariance: frame?.lumaVariance ?? null,
  }));
  const visionEvidence = Array.isArray(report?.evidence) ? report.evidence.filter(item => item && item.imageHash && item.model && item.provider) : [];
  return { frames, geometry, report, evidence: [...frameEvidence, ...visionEvidence] };
}

export async function runVisualRepairLoop(input = {}) {
  const {
    episode: episodeInput,
    project = {},
    renderFrames,
    visionInspector,
    maxIterations = 3,
    mode = 'review_and_repair',
    ...rest
  } = input ?? {};

  let episode = structuredClone(episodeInput ?? {});
  const iterations = [];
  const appliedRepairs = [];
  const rejectedRepairs = [];
  const evidence = [];
  const limit = Math.max(1, Math.min(6, Number(maxIterations) || 3));
  const reviewOnly = mode === 'review_only' || mode === 'review';

  let current = await renderAndInspect({ episode, project, renderFrames, visionInspector, options: rest });
  evidence.push(...current.evidence);
  let bestEpisode = structuredClone(episode);
  let bestReport = current.report;
  let bestScore = defectScore(current.report);

  iterations.push({
    iteration: 0,
    stage: 'decoded_final_export',
    score: bestScore,
    reviewKind: current.report.reviewKind,
    visionModelUsed: current.report.visionModelUsed === true,
    findings: current.report.findings.length,
    repairs: [],
  });

  if (!reviewOnly) {
    for (let i = 1; i <= limit; i++) {
      const blocking = (current.report.findings ?? []).filter(f => f.severity === 'error' || f.severity === 'warning');
      if (!blocking.length) break;
      const planned = planTargetedRepairs(episode, current.report, project);
      if (!planned.length) break;
      const snapshot = structuredClone(episode);
      const applied = applyTargetedRepairs(episode, planned, project);
      if (!applied.applied.length) {
        rejectedRepairs.push(...applied.skipped.map(op => ({ ...op, iteration: i, reason: op.reason ?? 'no applicable targeted repair' })));
        break;
      }
      episode = applied.episode;
      const next = await renderAndInspect({ episode, project, renderFrames, visionInspector, options: rest });
      evidence.push(...next.evidence);
      const nextScore = defectScore(next.report);
      const record = {
        iteration: i,
        stage: VISUAL_REVIEW_STAGES[Math.min(i, VISUAL_REVIEW_STAGES.length - 1)],
        scoreBefore: defectScore(current.report),
        scoreAfter: nextScore,
        reviewKind: next.report.reviewKind,
        visionModelUsed: next.report.visionModelUsed === true,
        planned,
        applied: applied.applied,
        skipped: applied.skipped,
      };
      if (nextScore > bestScore) {
        episode = snapshot;
        rejectedRepairs.push(...applied.applied.map(op => ({
          ...op, iteration: i, reason: 'repair worsened visual defects; rolled back',
          scoreBefore: bestScore, scoreAfter: nextScore,
        })));
        record.rolledBack = true;
        iterations.push(record);
        current = await renderAndInspect({ episode, project, renderFrames, visionInspector, options: rest });
        break;
      }
      appliedRepairs.push(...applied.applied.map(op => ({ ...op, iteration: i })));
      if (applied.skipped.length) rejectedRepairs.push(...applied.skipped.map(op => ({ ...op, iteration: i })));
      iterations.push(record);
      current = next;
      if (nextScore <= bestScore) {
        bestScore = nextScore;
        bestEpisode = structuredClone(episode);
        bestReport = next.report;
      }
      if (nextScore === 0) break;
    }
  }

  episode = bestEpisode;
  const unresolvedDefects = (bestReport.findings ?? []).filter(f => f.severity === 'error' || f.severity === 'warning');
  return {
    episode,
    iterations,
    appliedRepairs,
    rejectedRepairs,
    unresolvedDefects,
    evidence,
    reviewKind: bestReport.reviewKind,
    visionModelUsed: bestReport.visionModelUsed === true,
    status: bestReport.status,
    inspectionKind: bestReport.inspectionKind ?? (bestReport.visionModelUsed ? 'vision-model' : 'geometry-only'),
    visionRejectionReason: bestReport.visionRejectionReason ?? null,
    stages: VISUAL_REVIEW_STAGES,
    defectTaxonomy: VISUAL_DEFECT_TAXONOMY,
    frames: selectInspectionFrames(episode),
    summary: unresolvedDefects.length
      ? `Visual repair stopped with ${unresolvedDefects.length} unresolved defect(s).`
      : `Visual repair resolved sampled defects in ${Math.max(0, iterations.length - 1)} iteration(s).`,
  };
}

export { inspectGeometry, inspectMultimodal, inspectVisual, sha256Hex };
