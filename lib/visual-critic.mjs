// Deterministic scene-geometry and frame visual critic for conversational
// episodes. Geometry inspection never claims a vision model. A multimodal
// review is reported only when backed by verifiable VisionReviewEvidence.
//
// Public contract:
//   inspectGeometry(episode, project, options) -> geometry-only critic report
//   inspectMultimodal(episode, project, options) -> geometry + verified vision
//   inspectVisual(episode, project, options) -> honest critic report (compat)
//   repairVisual(project, episode, report, options) -> surgical patches
//   runVisualRepairLoop(...) -> bounded 1–2 pass loop

import { createHash } from 'node:crypto';
import { position } from './stage.mjs';
import {
  CUE_LANES, SAFE_AREAS, CUE_TEXT_BOXES, checkCueLayout, cueTheme, resolveArtDirection, contrastRatio,
} from './art-direction.mjs';
import { actorHeadTop, STAGE_WIDTH, STAGE_HEIGHT } from './camera-safety.mjs';

const ACTOR_BOX_WIDTH = 180;
const ACTOR_BOX_HEIGHT = 300;
const SHA256_HEX = /^[a-f0-9]{64}$/i;
const WALL_PROP = /clock|sign|map|viewport|lamp|picture|poster/i;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export const VISUAL_DEFECT_TAXONOMY = Object.freeze([
  'floating_object',
  'object_penetrating_actor',
  'incorrect_relative_scale',
  'missing_prop',
  'reversed_orientation',
  'unintended_occlusion',
  'incorrect_layering',
  'head_clipping',
  'character_outside_frame',
  'implausible_sitting_or_holding',
  'incorrect_gaze',
  'unreadable_text',
  'conflicting_background_object',
  'broken_visual_continuity',
  'important_action_hidden',
  'missing_or_frozen_actor',
  'visually_nonsensical_composition',
]);

function actorBox(p) {
  const s = clamp(Number.isFinite(p?.scale) ? p.scale : 1, 0.05, 5);
  const w = ACTOR_BOX_WIDTH * s, h = ACTOR_BOX_HEIGHT * s;
  return { x: p.x - w / 2, y: p.y - h, width: w, height: h, scale: s, groundX: p.x, groundY: p.y };
}

function propBox(prop) {
  const s = clamp(Number.isFinite(prop?.scale) ? prop.scale : 1, 0.05, 8);
  const w = 80 * s, h = 70 * s;
  return { x: (prop.x ?? 0) - w / 2, y: (prop.y ?? 0) - h, width: w, height: h, scale: s };
}

function boxIntersectionRatio(a, b) {
  const ix = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
  const iy = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
  const area = ix * iy;
  if (area <= 0) return 0;
  const minArea = Math.min(a.width * a.height, b.width * b.height);
  return minArea > 0 ? area / minArea : 0;
}

function lineTimeline(lines) {
  const starts = [];
  let t = 0;
  for (const line of lines ?? []) {
    starts.push(t);
    if (!line?.parallel) t += Math.max(0, Number(line?.duration) || 0);
  }
  return { starts, duration: t };
}

function sceneWindows(episode, timeline = lineTimeline(episode?.lines)) {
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

function sceneSampleTimes(win) {
  const span = Math.max(0, win.end - win.start);
  return [
    { phase: 'start', t: win.start + Math.min(1e-3, span / 8) },
    { phase: 'mid', t: win.start + span / 2 },
    { phase: 'end', t: Math.max(win.start, win.end - Math.min(1e-3, span / 8)) },
  ];
}

export const VISUAL_LIMITS = Object.freeze({
  maxPasses: 2,
  overlapSevere: 0.5,
  frozenSpan: 2.4,
  cameraJump: 1.35,
  scaleMin: 0.35,
  scaleMax: 2.5,
  propScaleMax: 2.0,
  jointMin: -3.2,
  jointMax: 3.2,
});

const isObj = v => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const round3 = v => Math.round(v * 1000) / 1000;
const NAMED_PROP = /\b(espresso(?: machine)?|coffee machine|wedding cake|cake|clock|dishwasher|telephone|phone|map|clue|lantern|spaceship|console|pothole|ticket|watch|key|casebook|notebook)\b/i;

function faceBox(box) {
  return { x: box.x + box.width * 0.18, y: box.y, width: box.width * 0.64, height: box.height * 0.38 };
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

function finitePoint(pt) {
  return Number.isFinite(pt?.x) && Number.isFinite(pt?.y) && (pt.scale === undefined || Number.isFinite(pt.scale));
}

function finding(id, severity, message, evidence = {}) {
  return {
    id, ok: false, severity, message, evidence: {
      ...evidence,
      time: evidence.time ?? evidence.t ?? null,
      sceneId: evidence.sceneId ?? null,
      line: evidence.line ?? null,
    },
    reviewKind: evidence.reviewKind ?? 'deterministic-geometry',
    defectType: evidence.defectType ?? inferDefectType(id),
  };
}

function inferDefectType(id) {
  const key = String(id ?? '');
  if (key.includes('floating') || key.includes('propscale') && key.includes('float')) return 'floating_object';
  if (key.startsWith('visual.overlap.') || key.includes('penetrat')) return 'object_penetrating_actor';
  if (key.startsWith('visual.scale.') || key.startsWith('visual.propscale.')) return 'incorrect_relative_scale';
  if (key.startsWith('visual.asset.missing.')) return 'missing_prop';
  if (key.includes('orientation') || key.includes('reversed')) return 'reversed_orientation';
  if (key.includes('caption.face') || key.includes('graphic.face') || key.includes('occlu')) return 'unintended_occlusion';
  if (key.includes('layer')) return 'incorrect_layering';
  if (key.includes('head') || key.includes('clip')) return 'head_clipping';
  if (key.startsWith('visual.offscreen.')) return 'character_outside_frame';
  if (key.includes('sitting') || key.includes('holding')) return 'implausible_sitting_or_holding';
  if (key.includes('gaze')) return 'incorrect_gaze';
  if (key.includes('textoverflow') || key.includes('contrast') || key.includes('readability')) return 'unreadable_text';
  if (key.includes('background') || key.includes('duplicate')) return 'conflicting_background_object';
  if (key.includes('camera.jump') || key.includes('continuity')) return 'broken_visual_continuity';
  if (key.includes('graphic.prop') || key.includes('hidden')) return 'important_action_hidden';
  if (key.includes('frozen') || key.includes('missing.actor')) return 'missing_or_frozen_actor';
  if (key.includes('nonsensical') || key.includes('composition')) return 'visually_nonsensical_composition';
  return null;
}

function requestedProps(project) {
  const text = [
    project?.brief?.raw, project?.creative?.brief?.raw, project?.creative?.concept?.logline,
    ...(project?.creative?.brief?.structured?.constraints ?? []),
  ].filter(v => typeof v === 'string').join(' ');
  const hits = [];
  for (const match of text.matchAll(new RegExp(NAMED_PROP, 'gi'))) hits.push(match[0].toLowerCase());
  return [...new Set(hits)];
}

function propLooksLikeFallback(prop) {
  const kind = String(prop?.kind ?? '').toLowerCase();
  const label = String(prop?.label ?? prop?.id ?? '').toLowerCase();
  return kind === 'box' || /\bbox\b/.test(label);
}

function jointProblems(placement) {
  const joints = placement?.pose?.joints ?? placement?.joints ?? placement?.rig?.joints;
  if (!joints || typeof joints !== 'object') return [];
  const bad = [];
  for (const [name, value] of Object.entries(joints)) {
    const angle = typeof value === 'number' ? value : value?.angle ?? value?.rotation;
    if (!Number.isFinite(angle)) { bad.push(`${name}=invalid`); continue; }
    if (angle < VISUAL_LIMITS.jointMin || angle > VISUAL_LIMITS.jointMax) bad.push(`${name}=${angle}`);
  }
  return bad;
}

export function sha256Hex(data) {
  const buf = Buffer.isBuffer(data) ? data
    : data instanceof Uint8Array ? Buffer.from(data)
    : typeof data === 'string' ? Buffer.from(data)
    : Buffer.from(JSON.stringify(data ?? ''));
  return createHash('sha256').update(buf).digest('hex');
}

export function frameImageBytes(frame) {
  if (!frame || typeof frame !== 'object') return null;
  if (Buffer.isBuffer(frame.image)) return frame.image;
  if (Buffer.isBuffer(frame.bytes)) return frame.bytes;
  if (Buffer.isBuffer(frame.png)) return frame.png;
  if (Buffer.isBuffer(frame.buffer)) return frame.buffer;
  if (frame.image instanceof Uint8Array) return Buffer.from(frame.image);
  if (frame.bytes instanceof Uint8Array) return Buffer.from(frame.bytes);
  if (typeof frame.base64 === 'string' && frame.base64.trim()) {
    try { return Buffer.from(frame.base64, 'base64'); } catch { return null; }
  }
  if (typeof frame.data === 'string' && frame.data.startsWith('data:image')) {
    const comma = frame.data.indexOf(',');
    if (comma > 0) {
      try { return Buffer.from(frame.data.slice(comma + 1), 'base64'); } catch { return null; }
    }
  }
  if (typeof frame.image === 'string' && frame.image.length > 32) {
    try { return Buffer.from(frame.image, 'base64'); } catch { return null; }
  }
  return null;
}

export function hashRenderedFrame(frame) {
  const bytes = frameImageBytes(frame);
  if (bytes?.length) return sha256Hex(bytes);
  const declared = String(frame?.imageHash ?? frame?.sha256 ?? '').toLowerCase();
  return SHA256_HEX.test(declared) ? declared : null;
}

function collectFrames(options = {}) {
  if (Array.isArray(options.frames)) return options.frames;
  if (Array.isArray(options.rendererFrames)) return options.rendererFrames;
  if (Array.isArray(options.renderedFrames)) return options.renderedFrames;
  return [];
}

function collectEvidence(options = {}) {
  const raw = options.visionEvidence ?? options.visionReviewEvidence ?? options.evidence ?? [];
  return Array.isArray(raw) ? raw : [];
}

function structuredPayload(item) {
  return item?.structuredFindings ?? item?.structuredResponse ?? item?.response ?? item?.findings ?? null;
}

export function validateVisionReviewEvidence(item, frames = []) {
  if (!isObj(item)) return { ok: false, reason: 'VisionReviewEvidence item is not an object' };
  const imageHash = String(item.imageHash ?? '').trim().toLowerCase();
  if (!SHA256_HEX.test(imageHash)) {
    return { ok: false, reason: 'imageHash must be a 64-character SHA-256 hex digest' };
  }
  const model = String(item.model ?? '').trim();
  const provider = String(item.provider ?? '').trim();
  const reviewPurpose = String(item.reviewPurpose ?? '').trim();
  if (!model) return { ok: false, reason: 'model is required' };
  if (!provider) return { ok: false, reason: 'provider is required' };
  if (!reviewPurpose) return { ok: false, reason: 'reviewPurpose is required' };
  const frameTimestamp = Number(item.frameTimestamp ?? item.timestamp ?? item.t);
  if (!Number.isFinite(frameTimestamp)) return { ok: false, reason: 'frameTimestamp must be a finite number' };
  const structured = structuredPayload(item);
  if (structured == null || typeof structured !== 'object') {
    return { ok: false, reason: 'structuredFindings (or structured response) is required' };
  }

  if (frames.length) {
    const hashedFrames = frames.map(frame => ({ frame, hash: hashRenderedFrame(frame) })).filter(x => x.hash);
    if (!hashedFrames.length) {
      return { ok: false, reason: 'rendered frames lack verifiable image bytes or SHA-256 hashes' };
    }
    const match = hashedFrames.find(x => x.hash === imageHash);
    if (!match) return { ok: false, reason: 'imageHash does not match any provided rendered frame' };
    const bytes = frameImageBytes(match.frame);
    if (bytes?.length && sha256Hex(bytes) !== imageHash) {
      return { ok: false, reason: 'imageHash does not match SHA-256 of the rendered frame bytes' };
    }
  }

  return {
    ok: true,
    evidence: {
      imageHash,
      model,
      provider,
      reviewPurpose,
      frameTimestamp,
      structuredFindings: structured,
      latencyMs: Number.isFinite(Number(item.latencyMs)) ? Number(item.latencyMs) : 0,
      evidenceId: item.evidenceId || null,
      sceneId: item.sceneId || null,
      wire: item.wire || null,
      requestHadImage: item.requestHadImage === true || frames.length > 0,
      structuredResponse: item.structuredResponse === true || (Array.isArray(structured) ? structured.length > 0 : true),
    },
  };
}

function visionFindingsFromEvidence(evidenceItems) {
  const out = [];
  for (const item of evidenceItems) {
    const structured = item.structuredFindings;
    const list = Array.isArray(structured) ? structured
      : Array.isArray(structured?.findings) ? structured.findings
      : Array.isArray(structured?.defects) ? structured.defects
      : [];
    for (const raw of list) {
      if (!raw || typeof raw !== 'object') continue;
      const defectType = VISUAL_DEFECT_TAXONOMY.includes(raw.defectType) ? raw.defectType
        : VISUAL_DEFECT_TAXONOMY.includes(raw.type) ? raw.type
        : null;
      const id = String(raw.id ?? `visual.vision.${defectType ?? 'finding'}.${out.length}`);
      out.push(finding(id, raw.severity === 'warning' ? 'warning' : 'error',
        String(raw.message ?? raw.summary ?? `Vision model reported ${defectType ?? 'a visual defect'}`),
        {
          ...raw.evidence,
          defectType,
          reviewKind: 'vision-model',
          imageHash: item.imageHash,
          model: item.model,
          provider: item.provider,
          time: raw.time ?? item.frameTimestamp,
          sceneId: raw.sceneId ?? raw.evidence?.sceneId ?? null,
          propId: raw.propId ?? raw.evidence?.propId ?? null,
          actorId: raw.actorId ?? raw.evidence?.actorId ?? null,
          bounds: raw.bounds ?? raw.evidence?.bounds ?? null,
          severity: raw.severity ?? null,
        }));
    }
  }
  return out;
}

function geometryReviewKind(frames) {
  return frames.length ? 'deterministic-geometry+frame' : 'deterministic-geometry';
}

function summarize(findings, { visionUsed, frames, scenes }) {
  const errors = findings.filter(f => f.severity === 'error');
  const warnings = findings.filter(f => f.severity === 'warning');
  return {
    ok: errors.length === 0,
    findings,
    issues: findings,
    summary: errors.length
      ? `Visual critic found ${errors.length} error(s) and ${warnings.length} warning(s) using ${visionUsed ? 'a verified vision model' : 'deterministic geometry/frame checks'}.`
      : `Visual critic passed${warnings.length ? ` with ${warnings.length} warning(s)` : ''} using ${visionUsed ? 'verified multimodal evidence' : 'deterministic checks'}; ${visionUsed ? 'vision-model review was evidence-backed.' : 'no vision-model review was claimed.'}`,
    stats: { findings: findings.length, errors: errors.length, warnings: warnings.length, frames: frames.length, scenes },
  };
}

function appendTaxonomyFindings(episode, project, options, findings, push) {
  const lines = Array.isArray(episode.lines) ? episode.lines : [];
  const timeline = lineTimeline(lines);
  const scenes = Array.isArray(episode.stage?.scenes) ? episode.stage.scenes : [];
  const windows = sceneWindows(episode, timeline);
  const actorsById = new Map((episode.stage?.actors ?? []).map(a => [a.id, a]));

  for (const scene of scenes) {
    const win = windows.get(scene.id) ?? { start: 0, end: 0 };
    const placements = scene.placements ?? [];
    const props = scene.props ?? [];

    for (const p of placements) {
      for (const { phase, t } of sceneSampleTimes(win.start === win.end ? { start: 0, end: 0.1 } : win)) {
        const pos = position(p, t);
        if (!pos) continue;
        const headTop = actorHeadTop(pos);
        const box = actorBox(pos);
        if (headTop < 0 || box.y < 0) {
          push(`visual.headclip.${scene.id}.${p.actorId}.${phase}`, 'error',
            `Actor "${p.actorId}" head is clipped at ${phase} of scene "${scene.id}" (${round3(t)}s)`,
            { sceneId: scene.id, actorId: p.actorId, phase, time: round3(t), headTop: round3(headTop), defectType: 'head_clipping' });
        }
        const zoom = Number(lines.find(l => l.sceneId === scene.id)?.zoom);
        if (Number.isFinite(zoom) && zoom >= 2.35 && headTop < (STAGE_HEIGHT / zoom) * 0.02) {
          push(`visual.headclip.camera.${scene.id}.${p.actorId}`, 'warning',
            `Camera zoom ${zoom} clips "${p.actorId}" headroom in scene "${scene.id}"`,
            { sceneId: scene.id, actorId: p.actorId, zoom, defectType: 'head_clipping', time: win.start });
        }
      }
    }

    for (const prop of props) {
      const wallMounted = WALL_PROP.test(String(prop.kind ?? '')) || WALL_PROP.test(String(prop.label ?? ''));
      const owner = prop.ownerId ? placements.find(p => p.actorId === prop.ownerId) : null;
      const heldNearOwner = owner && Math.hypot((prop.x ?? 0) - (owner.x ?? 0), (prop.y ?? 0) - (owner.y ?? 0)) < 160;
      if (!wallMounted && !heldNearOwner && Number.isFinite(prop.y) && prop.y < 470) {
        push(`visual.floating.${scene.id}.${prop.id}`, prop.y < 280 || (prop.scale ?? 1) > 2.2 ? 'error' : 'warning',
          `Prop "${prop.id}" floats above the floor/surface (y=${round3(prop.y)})`,
          { sceneId: scene.id, propId: prop.id, y: round3(prop.y), time: win.start, defectType: 'floating_object' });
      }
      if (prop.ownerId) {
        const owner = placements.find(p => p.actorId === prop.ownerId);
        if (owner && Number.isFinite(prop.x) && Number.isFinite(owner.x)) {
          const dx = Math.abs(prop.x - owner.x), dy = Math.abs((prop.y ?? 0) - (owner.y ?? 0));
          if (dx > 150 * (owner.scale ?? 1) + 60 || dy > 140) {
            push(`visual.floating.owner.${scene.id}.${prop.id}`, 'warning',
              `Prop "${prop.id}" floats away from owner "${prop.ownerId}"`,
              { sceneId: scene.id, propId: prop.id, ownerId: prop.ownerId, dx: round3(dx), dy: round3(dy), defectType: 'floating_object', time: win.start });
          }
        }
      }
      const pBox = propBox(prop);
      for (const p of placements) {
        const aBox = actorBox(p);
        const ratio = boxIntersectionRatio(pBox, aBox);
        const propCenterInside = (prop.x ?? 0) > aBox.x && (prop.x ?? 0) < aBox.x + aBox.width
          && (prop.y ?? 0) > aBox.y && (prop.y ?? 0) < aBox.y + aBox.height;
        const held = prop.ownerId === p.actorId || (prop.ownerId && Math.hypot((prop.x ?? 0) - (p.x ?? 0), (prop.y ?? 0) - (p.y ?? 0)) < 160);
        if (!held && (ratio >= 0.55 || (propCenterInside && ratio >= 0.35 && !prop.ownerId))) {
          push(`visual.penetrate.${scene.id}.${prop.id}.${p.actorId}`, 'error',
            `Prop "${prop.id}" penetrates actor "${p.actorId}" in scene "${scene.id}"`,
            { sceneId: scene.id, propId: prop.id, actorId: p.actorId, ratio: round3(ratio), defectType: 'object_penetrating_actor', time: win.start });
        }
        if (ratio >= 0.2 && (prop.z ?? 0) > (p.z ?? 0) + 0.01 && prop.ownerId !== p.actorId) {
          push(`visual.occlude.${scene.id}.${prop.id}.${p.actorId}`, 'warning',
            `Prop "${prop.id}" occludes actor "${p.actorId}"`,
            { sceneId: scene.id, propId: prop.id, actorId: p.actorId, defectType: 'unintended_occlusion', time: win.start });
        }
      }
      const actorScale = placements[0]?.scale ?? 1;
      const propScale = Number.isFinite(prop.scale) ? prop.scale : 1;
      if (propScale >= VISUAL_LIMITS.propScaleMax) {
        push(`visual.relscale.${scene.id}.${prop.id}`, 'warning',
          `Prop "${prop.id}" scale ${propScale} is implausible relative to the cast`,
          { sceneId: scene.id, propId: prop.id, scale: propScale, actorScale, defectType: 'incorrect_relative_scale', time: win.start });
      }
    }

    if (placements.length >= 2) {
      const ordered = [...placements].sort((a, b) => (a.x ?? 0) - (b.x ?? 0));
      const left = ordered[0], right = ordered[ordered.length - 1];
      const leftActor = actorsById.get(left.actorId);
      const rightActor = actorsById.get(right.actorId);
      const leftFlip = Boolean(left.flip ?? leftActor?.rig?.flip);
      const rightFlip = Boolean(right.flip ?? rightActor?.rig?.flip);
      if (leftFlip === false && rightFlip === true && (right.x - left.x) > 80) {
        // left facing right (default) and right facing left (flipped) is conversation-normal
      } else if (leftFlip === true && rightFlip === false && (right.x - left.x) > 80) {
        push(`visual.orientation.${scene.id}`, 'warning',
          `Actors in scene "${scene.id}" face away from each other`,
          { sceneId: scene.id, left: left.actorId, right: right.actorId, defectType: 'reversed_orientation', time: win.start });
      }
    }

    const byKind = new Map();
    for (const prop of props) {
      const key = `${prop.kind ?? ''}|${String(prop.label ?? '').toLowerCase()}`;
      if (!byKind.has(key)) byKind.set(key, []);
      byKind.get(key).push(prop);
    }
    for (const group of byKind.values()) {
      if (group.length < 2) continue;
      for (let i = 0; i < group.length; i++) for (let j = i + 1; j < group.length; j++) {
        if (boxIntersectionRatio(propBox(group[i]), propBox(group[j])) >= 0.4) {
          push(`visual.duplicate.${scene.id}.${group[i].id}|${group[j].id}`, 'warning',
            `Duplicate/conflicting props "${group[i].id}" and "${group[j].id}" overlap in scene "${scene.id}"`,
            { sceneId: scene.id, props: [group[i].id, group[j].id], defectType: 'conflicting_background_object', time: win.start });
        }
      }
    }

    for (const prop of props) {
      if (!Number.isFinite(prop.z)) continue;
      for (const p of placements) {
        if ((prop.z ?? 0) > (p.z ?? 0) && boxIntersectionRatio(propBox(prop), faceBox(actorBox(p))) >= 0.3) {
          push(`visual.layer.${scene.id}.${prop.id}.${p.actorId}`, 'warning',
            `Prop "${prop.id}" is layered in front of "${p.actorId}" face`,
            { sceneId: scene.id, propId: prop.id, actorId: p.actorId, defectType: 'incorrect_layering', time: win.start });
        }
      }
    }
  }

  lines.forEach((line, i) => {
    const action = `${line.acting?.action ?? ''} ${line.acting?.motion ?? ''} ${line.action ?? ''} ${line.text ?? ''}`;
    const scene = scenes.find(s => s.id === line.sceneId);
    const placement = scene?.placements?.find(p => p.actorId === line.actorId);
    const t = timeline.starts[i] ?? 0;
    if (/\b(sits|sitting|sit down|seated)\b/i.test(action) && placement && Number.isFinite(placement.y) && placement.y < 500) {
      push(`visual.sitting.${i}`, 'warning',
        `Line ${i + 1} describes sitting but "${line.actorId}" is not grounded on a seat`,
        { line: i, sceneId: line.sceneId, actorId: line.actorId, y: placement.y, defectType: 'implausible_sitting_or_holding', time: round3(t) });
    }
    if (/\b(holds|holding|picks up|grabs)\b/i.test(action) && scene) {
      const held = (scene.props ?? []).some(prop => prop.ownerId === line.actorId
        || (placement && Math.hypot((prop.x ?? 0) - placement.x, (prop.y ?? 0) - placement.y) < 160));
      if (!held) {
        push(`visual.holding.${i}`, 'warning',
          `Line ${i + 1} describes holding but "${line.actorId}" has no nearby prop`,
          { line: i, sceneId: line.sceneId, actorId: line.actorId, defectType: 'implausible_sitting_or_holding', time: round3(t) });
      }
    }
    const gaze = line.acting?.gaze ?? line.performance?.gaze ?? placement?.gaze;
    if (gaze && placement && scene) {
      const others = (scene.placements ?? []).filter(p => p.actorId !== line.actorId);
      if (others.length && (gaze === 'none' || gaze === 'away')) {
        push(`visual.gaze.${i}.${line.actorId}`, 'warning',
          `Speaker "${line.actorId}" gaze "${gaze}" misses the other actor(s) on line ${i + 1}`,
          { line: i, sceneId: scene.id, actorId: line.actorId, gaze, defectType: 'incorrect_gaze', time: round3(t) });
      }
    }
    if (placement && scene) {
      const face = faceBox(actorBox(position(placement, t) ?? placement));
      for (const cue of episode.cues ?? []) {
        if (!Number.isFinite(cue?.start) || t < cue.start || t >= cue.start + cue.duration) continue;
        const lane = CUE_LANES[cue.type];
        if (lane && !lane.bleed && rectsOverlap(face, lane) && /\b(reveal|punchline|look|watch|see)\b/i.test(action)) {
          push(`visual.hidden.${i}.${cue.type}`, 'warning',
            `Important action on line ${i + 1} is hidden by graphic "${cue.type}"`,
            { line: i, sceneId: scene.id, actorId: line.actorId, cue: cue.type, defectType: 'important_action_hidden', time: round3(t) });
        }
      }
    }
    if (line.actorId && scene && !(scene.placements ?? []).some(p => p.actorId === line.actorId)) {
      push(`visual.missing.actor.${i}`, 'error',
        `Speaker "${line.actorId}" is missing from scene "${line.sceneId}" on line ${i + 1}`,
        { line: i, sceneId: line.sceneId, actorId: line.actorId, defectType: 'missing_or_frozen_actor', time: round3(t) });
    }
  });

  for (let i = 1; i < scenes.length; i++) {
    const prev = scenes[i - 1], scene = scenes[i];
    for (const p of scene.placements ?? []) {
      const before = prev.placements?.find(x => x.actorId === p.actorId);
      if (!before) continue;
      const jump = Math.hypot((p.x ?? 0) - (before.x ?? 0), (p.y ?? 0) - (before.y ?? 0));
      if (jump > 520) {
        push(`visual.continuity.${scene.id}.${p.actorId}`, 'warning',
          `Actor "${p.actorId}" jumps ${round3(jump)}px between scenes "${prev.id}" and "${scene.id}"`,
          { sceneId: scene.id, actorId: p.actorId, jump: round3(jump), defectType: 'broken_visual_continuity', time: 0 });
      }
    }
  }

  const taxonomyHits = findings.filter(f => f.defectType);
  const distinct = new Set(taxonomyHits.map(f => f.defectType));
  if (distinct.size >= 4) {
    push('visual.composition.nonsensical', 'warning',
      `Scene composition has ${distinct.size} distinct visual defect types`,
      { defectTypes: [...distinct], defectType: 'visually_nonsensical_composition', time: 0 });
  }
}

function runGeometryInspection(episodeInput, project = {}, options = {}) {
  const includeTaxonomy = options.includeTaxonomy === true;
  const episode = isObj(episodeInput) ? episodeInput : {};
  const findings = [];
  const push = (...args) => findings.push(finding(...args));
  const lines = Array.isArray(episode.lines) ? episode.lines : [];
  const timeline = lineTimeline(lines);
  const scenes = Array.isArray(episode.stage?.scenes) ? episode.stage.scenes : [];
  const windows = sceneWindows(episode, timeline);

  for (const scene of scenes) {
    const win = windows.get(scene.id) ?? { start: 0, end: 0 };
    for (const p of scene.placements ?? []) {
      const pts = [{ x: p.x, y: p.y, scale: p.scale ?? 1, at: win.start }, ...(p.path ?? [])];
      for (const pt of pts) {
        if (!finitePoint(pt)) {
          push(`visual.transform.${scene.id}.${p.actorId}`, 'error',
            `Actor "${p.actorId}" has an invalid transform in scene "${scene.id}"`,
            { sceneId: scene.id, actorId: p.actorId, time: win.start, x: pt.x, y: pt.y, scale: pt.scale });
          break;
        }
      }
      const scale = Number.isFinite(p.scale) ? p.scale : 1;
      if (scale < VISUAL_LIMITS.scaleMin || scale > VISUAL_LIMITS.scaleMax) {
        push(`visual.scale.${scene.id}.${p.actorId}`, 'error',
          `Actor "${p.actorId}" scale ${scale} is outside ${VISUAL_LIMITS.scaleMin}–${VISUAL_LIMITS.scaleMax}`,
          { sceneId: scene.id, actorId: p.actorId, scale, time: win.start, defectType: 'incorrect_relative_scale' });
      }
      const joints = jointProblems(p);
      if (joints.length) {
        push(`visual.joints.${scene.id}.${p.actorId}`, 'error',
          `Actor "${p.actorId}" has impossible joint positions (${joints.slice(0, 4).join(', ')})`,
          { sceneId: scene.id, actorId: p.actorId, joints, time: win.start });
      }
      for (const { phase, t } of sceneSampleTimes(win.start === win.end ? { start: 0, end: 0.1 } : win)) {
        const pos = position(p, t);
        if (!pos) continue;
        const box = actorBox(pos);
        const off = box.x + box.width < 0 || box.x > STAGE_WIDTH || box.y + box.height < 0 || box.y > STAGE_HEIGHT;
        const wing = Array.isArray(p.path) && p.path.length && (pos.x <= 0 || pos.x >= STAGE_WIDTH);
        if (off && !wing) {
          push(`visual.offscreen.${scene.id}.${p.actorId}.${phase}`, 'error',
            `Actor "${p.actorId}" is off-screen at ${phase} of scene "${scene.id}" (${round3(t)}s)`,
            { sceneId: scene.id, actorId: p.actorId, phase, time: round3(t), x: pos.x, y: pos.y, defectType: 'character_outside_frame' });
        }
      }
    }
    for (const prop of scene.props ?? []) {
      const scale = Number.isFinite(prop.scale) ? prop.scale : 1;
      if (scale >= VISUAL_LIMITS.propScaleMax || scale < 0.15) {
        push(`visual.propscale.${scene.id}.${prop.id}`, 'warning',
          `Prop "${prop.id}" scale ${scale} looks implausible in scene "${scene.id}"`,
          { sceneId: scene.id, propId: prop.id, scale, time: win.start, defectType: 'incorrect_relative_scale' });
      }
      if (!finitePoint(prop)) {
        push(`visual.transform.prop.${scene.id}.${prop.id}`, 'error',
          `Prop "${prop.id}" has an invalid transform in scene "${scene.id}"`,
          { sceneId: scene.id, propId: prop.id, time: win.start });
      }
    }
  }

  for (const scene of scenes) {
    const win = windows.get(scene.id);
    if (!win) continue;
    for (const { phase, t } of sceneSampleTimes(win)) {
      const present = [];
      for (const p of scene.placements ?? []) {
        const pos = position(p, t);
        if (pos) present.push({ actorId: p.actorId, box: actorBox(pos) });
      }
      for (let i = 0; i < present.length; i++) for (let j = i + 1; j < present.length; j++) {
        const ratio = boxIntersectionRatio(present[i].box, present[j].box);
        if (ratio >= VISUAL_LIMITS.overlapSevere) {
          const [a, b] = [present[i].actorId, present[j].actorId].sort();
          push(`visual.overlap.${scene.id}.${phase}.${a}|${b}`, 'error',
            `Actors "${a}" and "${b}" severely overlap at ${round3(t)}s in scene "${scene.id}"`,
            { sceneId: scene.id, actors: [a, b], ratio: round3(ratio), time: round3(t), phase, defectType: 'object_penetrating_actor' });
        }
      }
    }
  }

  const caption = SAFE_AREAS.caption;
  lines.forEach((line, i) => {
    const t = (timeline.starts[i] ?? 0) + Math.min(0.4, (Number(line.duration) || 0) / 2);
    const scene = scenes.find(s => s.id === line.sceneId);
    if (!scene) return;
    const spoken = !line.silent && String(line.text ?? '').trim();
    for (const p of scene.placements ?? []) {
      const pos = position(p, t);
      if (!pos) continue;
      const face = faceBox(actorBox(pos));
      if (spoken && rectsOverlap(face, caption)) {
        push(`visual.caption.face.${i}.${p.actorId}`, 'error',
          `Caption band covers "${p.actorId}" face at ${round3(t)}s (line ${i + 1})`,
          { line: i, sceneId: scene.id, actorId: p.actorId, time: round3(t), face, caption, defectType: 'unintended_occlusion' });
      }
    }
    for (const cue of episode.cues ?? []) {
      if (!Number.isFinite(cue?.start) || t < cue.start || t >= cue.start + cue.duration) continue;
      const lane = CUE_LANES[cue.type];
      // A full-screen card is meant to replace the picture for a moment.
      if (!lane || lane.bleed) continue;
      for (const p of scene.placements ?? []) {
        const pos = position(p, t);
        if (!pos) continue;
        if (rectsOverlap(faceBox(actorBox(pos)), lane)) {
          push(`visual.graphic.face.${i}.${cue.type}.${p.actorId}`, 'warning',
            `Graphic "${cue.type}" overlaps "${p.actorId}" face at ${round3(t)}s`,
            { line: i, sceneId: scene.id, actorId: p.actorId, cue: cue.type, time: round3(t), defectType: 'unintended_occlusion' });
        }
      }
      for (const prop of scene.props ?? []) {
        const important = NAMED_PROP.test(String(prop.label ?? prop.kind ?? prop.id ?? ''));
        if (!important) continue;
        const box = { x: (prop.x ?? 0) - 40, y: (prop.y ?? 0) - 50, width: 80, height: 70 };
        if (rectsOverlap(box, lane) || rectsOverlap(box, caption)) {
          push(`visual.graphic.prop.${scene.id}.${prop.id}.${cue.type}`, 'warning',
            `Graphic/caption obscures key prop "${prop.id}" at ${round3(t)}s`,
            { sceneId: scene.id, propId: prop.id, cue: cue.type, time: round3(t), line: i, defectType: 'important_action_hidden' });
        }
      }
    }
    const cps = spoken ? String(line.text).trim().length / Math.max(0.1, line.duration) : 0;
    if (cps > 22) {
      push(`visual.caption.readability.${i}`, cps > 28 ? 'error' : 'warning',
        `Caption for line ${i + 1} reads at ${cps.toFixed(1)} chars/s`,
        { line: i, time: round3(timeline.starts[i] ?? 0), cps: round3(cps), defectType: 'unreadable_text' });
    }
  });

  const look = resolveArtDirection(options.artDirection, episode.artDirection, project?.creative?.visual?.artDirection, project?.station?.artDirection);
  const theme = options.theme ?? cueTheme(look, options.station ?? project?.station ?? {});
  (episode.cues ?? []).forEach((cue, i) => {
    const boxes = CUE_TEXT_BOXES[cue?.type] ?? [];
    for (const box of boxes) {
      const text = String(cue?.[box.field] ?? '');
      if (!text) continue;
      const estimated = text.length * (box.size ?? 28) * 0.56;
      if (box.max && text.length > box.max) {
        push(`visual.textoverflow.${i}.${box.field}`, 'warning',
          `Graphic cue ${i + 1} ${box.field} exceeds ${box.max} characters`,
          { cue: i, field: box.field, time: cue.start, text: text.slice(0, 80), defectType: 'unreadable_text' });
      } else if (estimated > (box.width ?? 700) * 1.08) {
        push(`visual.textoverflow.${i}.${box.field}`, 'warning',
          `Graphic cue ${i + 1} ${box.field} is likely to overflow its text box`,
          { cue: i, field: box.field, time: cue.start, estimated: Math.round(estimated), width: box.width, defectType: 'unreadable_text' });
      }
    }
    try {
      for (const hit of checkCueLayout(cue, theme)) {
        if (/contrast/i.test(hit.issue)) {
          push(`visual.contrast.${i}.${cue.type}`, 'warning',
            `Graphic cue ${i + 1} (${cue.type}) has low text contrast: ${hit.issue}`,
            { cue: i, type: cue.type, time: cue.start, issue: hit.issue, defectType: 'unreadable_text' });
        } else if (/overflow|condensed/i.test(hit.issue)) {
          push(`visual.textoverflow.${i}.layout`, 'warning',
            `Graphic cue ${i + 1} (${cue.type}) layout issue: ${hit.issue}`,
            { cue: i, type: cue.type, time: cue.start, issue: hit.issue, defectType: 'unreadable_text' });
        }
      }
    } catch { /* invalid cue colours stay a layout concern, not a crash */ }
  });
  const captionInk = options.captionInk ?? '#ffffff';
  const captionBand = options.captionBand ?? '#091427';
  try {
    const captionContrast = contrastRatio(captionInk, captionBand);
    if (captionContrast < 4.5) {
      push('visual.contrast.caption', 'warning',
        `Caption ink ${captionInk} on ${captionBand} is ${captionContrast.toFixed(2)}:1, below 4.5:1`,
        { time: 0, captionContrast: round3(captionContrast), defectType: 'unreadable_text' });
    }
  } catch { /* skip unparsable caption colours */ }

  const wanted = requestedProps(project);
  if (wanted.length) {
    const props = scenes.flatMap(s => (s.props ?? []).map(p => ({ ...p, sceneId: s.id })));
    for (const name of wanted) {
      const token = name.replace(/[^a-z0-9]+/g, '');
      const match = props.find(p => {
        const hay = `${p.kind ?? ''} ${p.label ?? ''} ${p.id ?? ''}`.toLowerCase().replace(/[^a-z0-9]+/g, '');
        const visible = !Number.isFinite(p.y) || (p.ownerId ? p.y > -380 : p.y >= 140 && p.y <= 704);
        return visible && (hay.includes(token.slice(0, 6)) || hay.includes(token) || String(p.label ?? '').toLowerCase().includes(name));
      });
      if (!match) {
        const fallback = props.find(propLooksLikeFallback);
        push(`visual.asset.missing.${token || 'prop'}`, fallback ? 'warning' : 'error',
          fallback
            ? `Requested prop "${name}" is unresolved; a fallback box "${fallback.id}" is standing in`
            : `Requested prop "${name}" is missing from the staged scenes`,
          { prop: name, fallbackId: fallback?.id ?? null, sceneId: fallback?.sceneId ?? scenes[0]?.id ?? null, time: 0, defectType: 'missing_prop' });
      }
    }
  }

  lines.forEach((line, i) => {
    const action = `${line.acting?.action ?? ''} ${line.acting?.motion ?? ''} ${line.action ?? ''}`;
    if (!/\b(walks|walking|enters|entering|exits|exiting|paces|pacing|runs across|crosses the)\b/i.test(action)) return;
    if ((Number(line.duration) || 0) < VISUAL_LIMITS.frozenSpan) return;
    const scene = scenes.find(s => s.id === line.sceneId);
    const placement = scene?.placements?.find(p => p.actorId === line.actorId);
    if (!placement) return;
    const moved = Array.isArray(placement.path) && placement.path.some(k => Math.hypot((k.x ?? placement.x) - placement.x, (k.y ?? placement.y) - placement.y) > 8);
    if (!moved) {
      push(`visual.frozen.${i}`, 'warning',
        `Line ${i + 1} describes movement but "${line.actorId}" stays frozen for ${line.duration}s`,
        { line: i, sceneId: line.sceneId, actorId: line.actorId, time: round3(timeline.starts[i] ?? 0), duration: line.duration, defectType: 'missing_or_frozen_actor' });
    }
  });

  for (let i = 1; i < lines.length; i++) {
    const prev = lines[i - 1], line = lines[i];
    const z0 = Number.isFinite(prev.zoom) ? prev.zoom : (prev.shot === 'wide' ? 1 : 1);
    const z1 = Number.isFinite(line.zoom) ? line.zoom : z0;
    const jump = Math.abs(z1 - z0);
    const motivated = /\b(zoom|push|close|reveal|dramatic)\b/i.test(`${line.text ?? ''} ${line.acting?.action ?? ''}`);
    if (jump >= VISUAL_LIMITS.cameraJump && !motivated) {
      push(`visual.camera.jump.${i}`, 'warning',
        `Camera zoom jumps from ${z0} to ${z1} at line ${i + 1} without a motivated beat`,
        { line: i, time: round3(timeline.starts[i] ?? 0), from: z0, to: z1, jump: round3(jump), defectType: 'broken_visual_continuity' });
    }
    const keys = line.camera?.keyframes;
    if (Array.isArray(keys) && keys.length >= 2) {
      for (let k = 1; k < keys.length; k++) {
        const dz = Math.abs((keys[k].zoom ?? 1) - (keys[k - 1].zoom ?? 1));
        if (dz >= 2 && (keys[k].at - keys[k - 1].at) < 0.08) {
          push(`visual.camera.keyjump.${i}.${k}`, 'warning',
            `Camera keyframes jump ${dz.toFixed(2)}× over a very short interval on line ${i + 1}`,
            { line: i, time: round3(timeline.starts[i] ?? 0), dz: round3(dz), defectType: 'broken_visual_continuity' });
        }
      }
    }
  }

  const frames = collectFrames(options);
  if (frames.length) {
    const blanks = frames.filter(f => (Number.isFinite(f?.lumaVariance) && f.lumaVariance < 0.0015)
      || (Number.isFinite(f?.meanLuma) && (f.meanLuma < 0.015 || f.meanLuma > 0.985) && !(f.lumaVariance > 0.01)));
    if (blanks.length) {
      push('visual.frames.blank', blanks.length === frames.length ? 'error' : 'warning',
        `${blanks.length} of ${frames.length} sampled frames are blank`,
        { blankFrames: blanks.map((_, i) => i), total: frames.length, reviewKind: 'deterministic-frame' });
    }
    let run = 1, frozenAt = null;
    for (let i = 1; i < frames.length; i++) {
      if (frames[i]?.hash && frames[i].hash === frames[i - 1]?.hash) {
        run++;
        if (run >= 3) frozenAt = i;
      } else run = 1;
    }
    if (frozenAt !== null) {
      push('visual.frames.frozen', 'warning',
        `Sampled frames appear frozen across ${run} identical hashes`,
        { toFrame: frozenAt, reviewKind: 'deterministic-frame', defectType: 'missing_or_frozen_actor' });
    }
  }

  if (includeTaxonomy) appendTaxonomyFindings(episode, project, options, findings, push);
  return { findings, frames, scenes, episode };
}

function geometryReport(episodeInput, project, options, extras = {}) {
  const { findings, frames, scenes } = runGeometryInspection(episodeInput, project, { ...options, includeTaxonomy: extras.includeTaxonomy === true });
  const base = summarize(findings, { visionUsed: false, frames, scenes: scenes.length });
  return {
    ...base,
    reviewKind: extras.reviewKind ?? 'geometry-only',
    inspectionKind: 'geometry-only',
    visionModelUsed: false,
    subjectiveReview: false,
    status: 'geometry_only_reviewed',
    visionRejectionReason: extras.visionRejectionReason ?? null,
    evidence: [],
    defectTaxonomy: VISUAL_DEFECT_TAXONOMY,
  };
}

export function inspectGeometry(episodeInput, project = {}, options = {}) {
  return geometryReport(episodeInput, project, options, { reviewKind: 'geometry-only', includeTaxonomy: true });
}

function rejectVision(geometry, reason, frames) {
  return {
    ...geometry,
    reviewKind: geometryReviewKind(frames),
    inspectionKind: 'geometry-only',
    visionModelUsed: false,
    status: 'geometry_only_reviewed',
    visionRejectionReason: reason,
    evidence: [],
  };
}

function acceptVision(geometry, evidence, extraFindings, frames) {
  const findings = [...geometry.findings, ...extraFindings];
  const base = summarize(findings, { visionUsed: true, frames, scenes: geometry.stats.scenes });
  return {
    ...geometry,
    ...base,
    reviewKind: 'vision-model',
    inspectionKind: 'vision-model',
    visionModelUsed: true,
    subjectiveReview: true,
    status: 'vision_model_reviewed',
    visionRejectionReason: null,
    evidence,
  };
}

function validateEvidenceList(items, frames) {
  if (!items.length) return { ok: false, reason: 'VisionReviewEvidence is missing' };
  if (!frames.length) return { ok: false, reason: 'multimodal review requires real rendered frames' };
  const verified = [];
  for (const item of items) {
    const result = validateVisionReviewEvidence(item, frames);
    if (!result.ok) return result;
    verified.push(result.evidence);
  }
  return { ok: true, evidence: verified };
}

function framesAreImageBearing(frames) {
  return frames.some(frame => frameImageBytes(frame)?.length || SHA256_HEX.test(String(frame?.imageHash ?? '')));
}

export async function inspectMultimodal(episodeInput, project = {}, options = {}) {
  const geometry = inspectGeometry(episodeInput, project, options);
  const frames = collectFrames(options);
  const flagsClaimed = options.visionModel === true || options.visionInspected === true;
  let evidence = collectEvidence(options);

  if (typeof options.visionInspector === 'function') {
    if (!frames.length || !framesAreImageBearing(frames)) {
      return rejectVision({
        ...geometry,
        reviewKind: geometryReviewKind(frames),
      }, 'visionInspector requires real image-bearing rendered frames', frames);
    }
    try {
      const inspected = await options.visionInspector({
        episode: episodeInput, project, frames, purpose: options.reviewPurpose ?? 'multimodal-visual-review',
      });
      const returned = Array.isArray(inspected) ? inspected
        : Array.isArray(inspected?.evidence) ? inspected.evidence
        : Array.isArray(inspected?.visionEvidence) ? inspected.visionEvidence
        : [];
      evidence = returned;
      if (Array.isArray(inspected?.findings) && returned.length) {
        evidence = returned.map((item, i) => i === 0 && !structuredPayload(item)
          ? { ...item, structuredFindings: inspected.findings }
          : item);
      }
    } catch (err) {
      return rejectVision({ ...geometry, reviewKind: geometryReviewKind(frames) },
        `visionInspector failed: ${err?.message ?? err}`, frames);
    }
  }

  if (!evidence.length) {
    const reason = flagsClaimed
      ? 'boolean vision flags cannot substantiate a vision-model review; VisionReviewEvidence is required'
      : (typeof options.visionInspector === 'function'
        ? 'visionInspector returned no VisionReviewEvidence'
        : 'no multimodal provider or VisionReviewEvidence available');
    return rejectVision({ ...geometry, reviewKind: geometryReviewKind(frames) }, reason, frames);
  }

  const verified = validateEvidenceList(evidence, frames);
  if (!verified.ok) {
    return rejectVision({ ...geometry, reviewKind: geometryReviewKind(frames) }, verified.reason, frames);
  }
  return acceptVision(geometry, verified.evidence, visionFindingsFromEvidence(verified.evidence), frames);
}

export function inspectVisual(episodeInput, project = {}, options = {}) {
  const frames = collectFrames(options);
  const geometryCore = geometryReport(episodeInput, project, options, { reviewKind: 'geometry-only', includeTaxonomy: options.includeTaxonomy === true });
  const flagsClaimed = options.visionModel === true || options.visionInspected === true;
  const evidence = collectEvidence(options);

  // Boolean flags alone never substantiate a vision-model review.
  if (!evidence.length) {
    const report = {
      ...geometryCore,
      reviewKind: geometryReviewKind(frames),
      inspectionKind: 'geometry-only',
      visionModelUsed: false,
      status: 'geometry_only_reviewed',
      visionRejectionReason: flagsClaimed
        ? 'boolean vision flags cannot substantiate a vision-model review; VisionReviewEvidence is required'
        : (typeof options.visionInspector === 'function'
          ? 'live visionInspector requires inspectMultimodal(); inspectVisual stays geometry-only without verified evidence'
          : null),
    };
    return report;
  }

  const verified = validateEvidenceList(evidence, frames);
  if (!verified.ok) {
    return {
      ...geometryCore,
      reviewKind: geometryReviewKind(frames),
      inspectionKind: 'geometry-only',
      visionModelUsed: false,
      status: 'geometry_only_reviewed',
      visionRejectionReason: verified.reason,
      evidence: [],
    };
  }
  return acceptVision(geometryCore, verified.evidence, visionFindingsFromEvidence(verified.evidence), frames);
}

function syncPlacement(creative, sceneId, actorId, patch) {
  const dir = creative?.sceneDirections?.[sceneId];
  if (!dir) return;
  for (const key of ['placements', 'actors']) {
    if (!Array.isArray(dir[key])) continue;
    for (const p of dir[key]) if (p && (p.actorId === actorId || p.actor === actorId)) Object.assign(p, patch);
  }
}

function isLocked(entity) {
  return entity?.locked === true;
}

export function repairVisual(project = {}, episodeInput = {}, report = null, options = {}) {
  const critic = report ?? inspectVisual(episodeInput, project, options);
  const creative = isObj(project.creative) ? structuredClone(project.creative) : { screenplay: { scenes: [] } };
  const episode = structuredClone(episodeInput ?? {});
  const repairs = [];
  const dialogueBefore = (episode.lines ?? []).map(l => l?.text ?? '');
  const scenes = episode.stage?.scenes ?? [];

  for (const issue of critic.findings ?? critic.issues ?? []) {
    const id = String(issue.id ?? '');
    if (id.startsWith('visual.transform.') && !id.includes('.prop.')) {
      const actorId = issue.evidence?.actorId;
      const scene = scenes.find(s => s.id === issue.evidence?.sceneId);
      const p = scene?.placements?.find(x => x.actorId === actorId);
      if (!p || isLocked(p)) continue;
      p.x = Number.isFinite(p.x) ? p.x : 640;
      p.y = Number.isFinite(p.y) ? p.y : 560;
      p.scale = Number.isFinite(p.scale) ? p.scale : 1;
      syncPlacement(creative, scene.id, actorId, { x: p.x, y: p.y, scale: p.scale });
      repairs.push({ issueId: id, action: `reset invalid transform for "${actorId}"` });
    } else if (id.startsWith('visual.offscreen.') || id.startsWith('visual.scale.') || id.startsWith('visual.headclip.')) {
      const actorId = issue.evidence?.actorId;
      const scene = scenes.find(s => s.id === issue.evidence?.sceneId);
      const p = scene?.placements?.find(x => x.actorId === actorId);
      if (!p || isLocked(p)) continue;
      p.x = clamp(Number.isFinite(p.x) ? p.x : 640, 70, 1210);
      p.y = clamp(Number.isFinite(p.y) ? p.y : 560, 330, 700);
      p.scale = clamp(Number.isFinite(p.scale) ? p.scale : 1, VISUAL_LIMITS.scaleMin, VISUAL_LIMITS.scaleMax);
      if (id.startsWith('visual.headclip.') && actorHeadTop(p) < 8) {
        p.scale = clamp(Math.min(p.scale, 1), VISUAL_LIMITS.scaleMin, 1.15);
        p.y = clamp(Math.max(p.y, 520), 330, 700);
      }
      syncPlacement(creative, scene.id, actorId, { x: p.x, y: p.y, scale: p.scale });
      repairs.push({ issueId: id, action: `reframe "${actorId}" to x=${p.x}, y=${p.y}, scale=${p.scale}` });
    } else if (id.startsWith('visual.overlap.')) {
      const [a, b] = issue.evidence?.actors ?? [];
      const scene = scenes.find(s => s.id === issue.evidence?.sceneId);
      const pb = scene?.placements?.find(x => x.actorId === b);
      const pa = scene?.placements?.find(x => x.actorId === a);
      const target = pb && !isLocked(pb) ? pb : (pa && !isLocked(pa) ? pa : null);
      if (!target) continue;
      target.x = clamp((target.x ?? 640) + 180, 70, 1210);
      syncPlacement(creative, scene.id, target.actorId, { x: target.x });
      repairs.push({ issueId: id, action: `nudge "${target.actorId}" away from overlap to x=${target.x}` });
    } else if (id.startsWith('visual.caption.face.') || id.startsWith('visual.graphic.face.')) {
      const actorId = issue.evidence?.actorId;
      const scene = scenes.find(s => s.id === issue.evidence?.sceneId);
      const p = scene?.placements?.find(x => x.actorId === actorId);
      if (!p || isLocked(p)) continue;
      p.y = clamp((p.y ?? 560) + 36, 330, 700);
      if ((p.scale ?? 1) > 1.15) p.scale = 1.1;
      syncPlacement(creative, scene.id, actorId, { y: p.y, scale: p.scale ?? 1 });
      repairs.push({ issueId: id, action: `nudge "${actorId}" to y=${p.y} so captions/graphics clear the face` });
    } else if (id.startsWith('visual.graphic.prop.')) {
      const scene = scenes.find(s => s.id === issue.evidence?.sceneId);
      const prop = scene?.props?.find(x => x.id === issue.evidence?.propId);
      if (!prop || isLocked(prop)) continue;
      prop.y = clamp((prop.y ?? 560) - 40, 140, 704);
      repairs.push({ issueId: id, action: `move prop "${prop.id}" clear of graphics/captions` });
    } else if (id.startsWith('visual.propscale.') || id.startsWith('visual.relscale.') || id.startsWith('visual.floating.') || id.startsWith('visual.penetrate.')) {
      const scene = scenes.find(s => s.id === issue.evidence?.sceneId);
      const prop = scene?.props?.find(x => x.id === issue.evidence?.propId);
      if (!prop || isLocked(prop)) continue;
      prop.scale = clamp(prop.scale ?? 1, 0.2, 2.2);
      if (id.startsWith('visual.floating.') && prop.ownerId == null) prop.y = clamp(Math.max(prop.y ?? 560, 560), 470, 680);
      if (id.startsWith('visual.floating.') && prop.ownerId) {
        const owner = scene?.placements?.find(p => p.actorId === prop.ownerId);
        if (owner && !isLocked(prop)) {
          prop.x = clamp(owner.x + ((prop.x ?? owner.x) >= owner.x ? 70 : -70), 80, 1200);
          prop.y = clamp(owner.y ?? 560, 470, 680);
        }
      }
      if (id.startsWith('visual.penetrate.')) prop.x = clamp((prop.x ?? 640) + 140, 80, 1200);
      repairs.push({ issueId: id, action: `retarget prop "${prop.id}" to scale=${prop.scale}, y=${prop.y}` });
    } else if (id.startsWith('visual.joints.')) {
      const actorId = issue.evidence?.actorId;
      const scene = scenes.find(s => s.id === issue.evidence?.sceneId);
      const p = scene?.placements?.find(x => x.actorId === actorId);
      if (!p || isLocked(p)) continue;
      if (p.pose?.joints) p.pose.joints = {};
      if (p.joints) p.joints = {};
      repairs.push({ issueId: id, action: `clear impossible joints on "${actorId}"` });
    } else if (id.startsWith('visual.camera.jump.') || id.startsWith('visual.camera.keyjump.')) {
      const i = issue.evidence?.line;
      const line = episode.lines?.[i];
      if (!line || isLocked(line)) continue;
      if (Number.isFinite(line.zoom) && line.zoom > 2.4) line.zoom = 1.6;
      repairs.push({ issueId: id, action: `ease camera discontinuity on line ${i + 1}` });
    } else if (id.startsWith('visual.textoverflow.')) {
      const cue = episode.cues?.[issue.evidence?.cue];
      if (!cue || isLocked(cue)) continue;
      const field = issue.evidence?.field ?? 'title';
      if (typeof cue[field] === 'string' && cue[field].length > 42) cue[field] = `${cue[field].slice(0, 40).trim()}…`;
      repairs.push({ issueId: id, action: `trim overflowing ${field} on graphic cue ${issue.evidence.cue + 1}` });
    } else if (id.startsWith('visual.orientation.')) {
      const scene = scenes.find(s => s.id === issue.evidence?.sceneId);
      const left = scene?.placements?.find(x => x.actorId === issue.evidence?.left);
      if (!left || isLocked(left)) continue;
      left.flip = false;
      repairs.push({ issueId: id, action: `face "${left.actorId}" toward the partner` });
    } else if (id.startsWith('visual.gaze.')) {
      const actorId = issue.evidence?.actorId;
      const scene = scenes.find(s => s.id === issue.evidence?.sceneId);
      const p = scene?.placements?.find(x => x.actorId === actorId);
      if (!p || isLocked(p)) continue;
      p.gaze = 'partner';
      repairs.push({ issueId: id, action: `retarget "${actorId}" gaze toward partner` });
    } else if (id.startsWith('visual.duplicate.')) {
      const scene = scenes.find(s => s.id === issue.evidence?.sceneId);
      const dropId = issue.evidence?.props?.[1];
      const prop = scene?.props?.find(x => x.id === dropId);
      if (!scene || !prop || isLocked(prop)) continue;
      scene.props = scene.props.filter(x => x.id !== dropId);
      repairs.push({ issueId: id, action: `remove duplicate prop "${dropId}"` });
    }
  }

  const dialogueAfter = (episode.lines ?? []).map(l => l?.text ?? '');
  const dialoguePreserved = dialogueBefore.length === dialogueAfter.length && dialogueBefore.every((t, i) => t === dialogueAfter[i]);
  const next = inspectVisual(episode, { ...project, creative }, options);
  return {
    creative, episode, repairs, remaining: next.findings, critic: next,
    dialoguePreserved, reviewKind: next.reviewKind, visionModelUsed: next.visionModelUsed === true,
  };
}

export function runVisualRepairLoop(project = {}, episode = {}, options = {}) {
  const maxPasses = Math.max(1, Math.min(VISUAL_LIMITS.maxPasses, Number(options.maxPasses) || VISUAL_LIMITS.maxPasses));
  let currentProject = project;
  let currentEpisode = episode;
  const passes = [];
  let critic = inspectVisual(currentEpisode, currentProject, options);
  for (let pass = 1; pass <= maxPasses; pass++) {
    const blocking = (critic.findings ?? []).filter(f => f.severity === 'error' || String(f.id).startsWith('visual.caption.face.') || String(f.id).startsWith('visual.overlap.'));
    if (!blocking.length) break;
    const repaired = repairVisual(currentProject, currentEpisode, critic, options);
    passes.push({ pass, repairs: repaired.repairs, remaining: repaired.remaining.length, dialoguePreserved: repaired.dialoguePreserved });
    currentProject = { ...currentProject, creative: repaired.creative };
    currentEpisode = repaired.episode;
    critic = repaired.critic;
    if (!repaired.repairs.length) break;
  }
  return {
    project: currentProject, episode: currentEpisode, critic, passes,
    unresolved: critic.findings, reviewKind: critic.reviewKind, visionModelUsed: critic.visionModelUsed === true,
    summary: critic.ok
      ? `Visual repair finished in ${passes.length} pass(es).`
      : `Visual repair stopped after ${passes.length} pass(es) with ${critic.findings.filter(f => f.severity === 'error').length} unresolved error(s).`,
  };
}
