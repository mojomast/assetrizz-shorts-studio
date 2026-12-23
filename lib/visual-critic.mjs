// Deterministic scene-geometry and frame visual critic for conversational
// episodes. No vision model is required or claimed. Optional frame statistics
// (luma / hashes) are labelled separately from geometry checks.
//
// Public contract:
//   inspectVisual(episode, project, options) -> critic report
//   repairVisual(project, episode, report, options) -> surgical patches
//   runVisualRepairLoop(...) -> bounded 1–2 pass loop

import { position } from './stage.mjs';
import {
  CUE_LANES, SAFE_AREAS, CUE_TEXT_BOXES, checkCueLayout, cueTheme, resolveArtDirection, contrastRatio,
} from './art-direction.mjs';

const ACTOR_BOX_WIDTH = 180;
const ACTOR_BOX_HEIGHT = 300;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function actorBox(p) {
  const s = clamp(Number.isFinite(p?.scale) ? p.scale : 1, 0.05, 5);
  const w = ACTOR_BOX_WIDTH * s, h = ACTOR_BOX_HEIGHT * s;
  return { x: p.x - w / 2, y: p.y - h, width: w, height: h, scale: s, groundX: p.x, groundY: p.y };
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
  propScaleMax: 2.8,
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
  };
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

export function inspectVisual(episodeInput, project = {}, options = {}) {
  const episode = isObj(episodeInput) ? episodeInput : {};
  const findings = [];
  const push = (...args) => findings.push(finding(...args));
  const lines = Array.isArray(episode.lines) ? episode.lines : [];
  const timeline = lineTimeline(lines);
  const scenes = Array.isArray(episode.stage?.scenes) ? episode.stage.scenes : [];
  const windows = sceneWindows(episode, timeline);
  const visionUsed = options.visionModel === true && options.visionInspected === true;

  // Invalid transforms / off-screen actors / implausible scale / joints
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
          { sceneId: scene.id, actorId: p.actorId, scale, time: win.start });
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
        const off = box.x + box.width < 0 || box.x > 1280 || box.y + box.height < 0 || box.y > 720;
        const wing = Array.isArray(p.path) && p.path.length && (pos.x <= 0 || pos.x >= 1280);
        if (off && !wing) {
          push(`visual.offscreen.${scene.id}.${p.actorId}.${phase}`, 'error',
            `Actor "${p.actorId}" is off-screen at ${phase} of scene "${scene.id}" (${round3(t)}s)`,
            { sceneId: scene.id, actorId: p.actorId, phase, time: round3(t), x: pos.x, y: pos.y });
        }
      }
    }
    for (const prop of scene.props ?? []) {
      const scale = Number.isFinite(prop.scale) ? prop.scale : 1;
      if (scale > VISUAL_LIMITS.propScaleMax || scale < 0.15) {
        push(`visual.propscale.${scene.id}.${prop.id}`, 'warning',
          `Prop "${prop.id}" scale ${scale} looks implausible in scene "${scene.id}"`,
          { sceneId: scene.id, propId: prop.id, scale, time: win.start });
      }
      if (!finitePoint(prop)) {
        push(`visual.transform.prop.${scene.id}.${prop.id}`, 'error',
          `Prop "${prop.id}" has an invalid transform in scene "${scene.id}"`,
          { sceneId: scene.id, propId: prop.id, time: win.start });
      }
    }
  }

  // Severe overlap with timestamps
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
            { sceneId: scene.id, actors: [a, b], ratio: round3(ratio), time: round3(t), phase });
        }
      }
    }
  }

  // Captions / graphics vs faces and key props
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
          { line: i, sceneId: scene.id, actorId: p.actorId, time: round3(t), face, caption });
      }
    }
    for (const cue of episode.cues ?? []) {
      if (!Number.isFinite(cue?.start) || t < cue.start || t >= cue.start + cue.duration) continue;
      const lane = CUE_LANES[cue.type];
      if (!lane) continue;
      for (const p of scene.placements ?? []) {
        const pos = position(p, t);
        if (!pos) continue;
        if (rectsOverlap(faceBox(actorBox(pos)), lane)) {
          push(`visual.graphic.face.${i}.${cue.type}.${p.actorId}`, 'warning',
            `Graphic "${cue.type}" overlaps "${p.actorId}" face at ${round3(t)}s`,
            { line: i, sceneId: scene.id, actorId: p.actorId, cue: cue.type, time: round3(t) });
        }
      }
      for (const prop of scene.props ?? []) {
        const important = NAMED_PROP.test(String(prop.label ?? prop.kind ?? prop.id ?? ''));
        if (!important) continue;
        const box = { x: (prop.x ?? 0) - 40, y: (prop.y ?? 0) - 50, width: 80, height: 70 };
        if (rectsOverlap(box, lane) || rectsOverlap(box, caption)) {
          push(`visual.graphic.prop.${scene.id}.${prop.id}.${cue.type}`, 'warning',
            `Graphic/caption obscures key prop "${prop.id}" at ${round3(t)}s`,
            { sceneId: scene.id, propId: prop.id, cue: cue.type, time: round3(t), line: i });
        }
      }
    }
    const cps = spoken ? String(line.text).trim().length / Math.max(0.1, line.duration) : 0;
    if (cps > 22) {
      push(`visual.caption.readability.${i}`, cps > 28 ? 'error' : 'warning',
        `Caption for line ${i + 1} reads at ${cps.toFixed(1)} chars/s`,
        { line: i, time: round3(timeline.starts[i] ?? 0), cps: round3(cps) });
    }
  });

  // Text overflow / contrast on graphics. Deterministic token checks only.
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
          { cue: i, field: box.field, time: cue.start, text: text.slice(0, 80) });
      } else if (estimated > (box.width ?? 700) * 1.08) {
        push(`visual.textoverflow.${i}.${box.field}`, 'warning',
          `Graphic cue ${i + 1} ${box.field} is likely to overflow its text box`,
          { cue: i, field: box.field, time: cue.start, estimated: Math.round(estimated), width: box.width });
      }
    }
    try {
      for (const hit of checkCueLayout(cue, theme)) {
        if (/contrast/i.test(hit.issue)) {
          push(`visual.contrast.${i}.${cue.type}`, 'warning',
            `Graphic cue ${i + 1} (${cue.type}) has low text contrast: ${hit.issue}`,
            { cue: i, type: cue.type, time: cue.start, issue: hit.issue });
        } else if (/overflow|condensed/i.test(hit.issue)) {
          push(`visual.textoverflow.${i}.layout`, 'warning',
            `Graphic cue ${i + 1} (${cue.type}) layout issue: ${hit.issue}`,
            { cue: i, type: cue.type, time: cue.start, issue: hit.issue });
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
        { time: 0, captionContrast: round3(captionContrast) });
    }
  } catch { /* skip unparsable caption colours */ }

  // Missing / fallback assets for requested named props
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
          { prop: name, fallbackId: fallback?.id ?? null, sceneId: fallback?.sceneId ?? scenes[0]?.id ?? null, time: 0 });
      }
    }
  }

  // Frozen movement: scripted locomotion with no path and no position change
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
        { line: i, sceneId: line.sceneId, actorId: line.actorId, time: round3(timeline.starts[i] ?? 0), duration: line.duration });
    }
  });

  // Camera discontinuities
  for (let i = 1; i < lines.length; i++) {
    const prev = lines[i - 1], line = lines[i];
    const z0 = Number.isFinite(prev.zoom) ? prev.zoom : (prev.shot === 'wide' ? 1 : 1);
    const z1 = Number.isFinite(line.zoom) ? line.zoom : z0;
    const jump = Math.abs(z1 - z0);
    const motivated = /\b(zoom|push|close|reveal|dramatic)\b/i.test(`${line.text ?? ''} ${line.acting?.action ?? ''}`);
    if (jump >= VISUAL_LIMITS.cameraJump && !motivated) {
      push(`visual.camera.jump.${i}`, 'warning',
        `Camera zoom jumps from ${z0} to ${z1} at line ${i + 1} without a motivated beat`,
        { line: i, time: round3(timeline.starts[i] ?? 0), from: z0, to: z1, jump: round3(jump) });
    }
    const keys = line.camera?.keyframes;
    if (Array.isArray(keys) && keys.length >= 2) {
      for (let k = 1; k < keys.length; k++) {
        const dz = Math.abs((keys[k].zoom ?? 1) - (keys[k - 1].zoom ?? 1));
        if (dz >= 2 && (keys[k].at - keys[k - 1].at) < 0.08) {
          push(`visual.camera.keyjump.${i}.${k}`, 'warning',
            `Camera keyframes jump ${dz.toFixed(2)}× over a very short interval on line ${i + 1}`,
            { line: i, time: round3(timeline.starts[i] ?? 0), dz: round3(dz) });
        }
      }
    }
  }

  // Optional decoded-frame statistics. These are pixel checks, still not a vision model.
  const frames = Array.isArray(options.frames) ? options.frames : Array.isArray(options.rendererFrames) ? options.rendererFrames : [];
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
        { toFrame: frozenAt, reviewKind: 'deterministic-frame' });
    }
  }

  const errors = findings.filter(f => f.severity === 'error');
  const warnings = findings.filter(f => f.severity === 'warning');
  return {
    ok: errors.length === 0,
    reviewKind: visionUsed ? 'vision-model' : (frames.length ? 'deterministic-geometry+frame' : 'deterministic-geometry'),
    visionModelUsed: visionUsed,
    subjectiveReview: false,
    findings,
    issues: findings,
    summary: errors.length
      ? `Visual critic found ${errors.length} error(s) and ${warnings.length} warning(s) using ${visionUsed ? 'a vision model' : 'deterministic geometry/frame checks'}.`
      : `Visual critic passed${warnings.length ? ` with ${warnings.length} warning(s)` : ''} using deterministic checks; no vision-model review was claimed.`,
    stats: { findings: findings.length, errors: errors.length, warnings: warnings.length, frames: frames.length, scenes: scenes.length },
  };
}

function syncPlacement(creative, sceneId, actorId, patch) {
  const dir = creative?.sceneDirections?.[sceneId];
  if (!dir) return;
  for (const key of ['placements', 'actors']) {
    if (!Array.isArray(dir[key])) continue;
    for (const p of dir[key]) if (p && (p.actorId === actorId || p.actor === actorId)) Object.assign(p, patch);
  }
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
      if (!p) continue;
      p.x = Number.isFinite(p.x) ? p.x : 640;
      p.y = Number.isFinite(p.y) ? p.y : 560;
      p.scale = Number.isFinite(p.scale) ? p.scale : 1;
      syncPlacement(creative, scene.id, actorId, { x: p.x, y: p.y, scale: p.scale });
      repairs.push({ issueId: id, action: `reset invalid transform for "${actorId}"` });
    } else if (id.startsWith('visual.offscreen.') || id.startsWith('visual.scale.')) {
      const actorId = issue.evidence?.actorId;
      const scene = scenes.find(s => s.id === issue.evidence?.sceneId);
      const p = scene?.placements?.find(x => x.actorId === actorId);
      if (!p) continue;
      p.x = clamp(Number.isFinite(p.x) ? p.x : 640, 70, 1210);
      p.y = clamp(Number.isFinite(p.y) ? p.y : 560, 330, 700);
      p.scale = clamp(Number.isFinite(p.scale) ? p.scale : 1, VISUAL_LIMITS.scaleMin, VISUAL_LIMITS.scaleMax);
      syncPlacement(creative, scene.id, actorId, { x: p.x, y: p.y, scale: p.scale });
      repairs.push({ issueId: id, action: `reframe "${actorId}" to x=${p.x}, y=${p.y}, scale=${p.scale}` });
    } else if (id.startsWith('visual.overlap.')) {
      const [a, b] = issue.evidence?.actors ?? [];
      const scene = scenes.find(s => s.id === issue.evidence?.sceneId);
      const pb = scene?.placements?.find(x => x.actorId === b);
      if (!pb) continue;
      pb.x = clamp((pb.x ?? 640) + 180, 70, 1210);
      syncPlacement(creative, scene.id, b, { x: pb.x });
      repairs.push({ issueId: id, action: `nudge "${b}" away from "${a}" to x=${pb.x}` });
    } else if (id.startsWith('visual.caption.face.') || id.startsWith('visual.graphic.face.')) {
      const actorId = issue.evidence?.actorId;
      const scene = scenes.find(s => s.id === issue.evidence?.sceneId);
      const p = scene?.placements?.find(x => x.actorId === actorId);
      if (!p) continue;
      // Drop the actor slightly so the face clears the caption/graphic band
      // without rewriting dialogue.
      p.y = clamp((p.y ?? 560) + 36, 330, 700);
      if ((p.scale ?? 1) > 1.15) p.scale = 1.1;
      syncPlacement(creative, scene.id, actorId, { y: p.y, scale: p.scale ?? 1 });
      repairs.push({ issueId: id, action: `nudge "${actorId}" to y=${p.y} so captions/graphics clear the face` });
    } else if (id.startsWith('visual.graphic.prop.')) {
      const scene = scenes.find(s => s.id === issue.evidence?.sceneId);
      const prop = scene?.props?.find(x => x.id === issue.evidence?.propId);
      if (!prop) continue;
      prop.y = clamp((prop.y ?? 560) - 40, 140, 704);
      repairs.push({ issueId: id, action: `move prop "${prop.id}" clear of graphics/captions` });
    } else if (id.startsWith('visual.propscale.')) {
      const scene = scenes.find(s => s.id === issue.evidence?.sceneId);
      const prop = scene?.props?.find(x => x.id === issue.evidence?.propId);
      if (!prop) continue;
      prop.scale = clamp(prop.scale ?? 1, 0.2, 2.2);
      repairs.push({ issueId: id, action: `clamp prop "${prop.id}" scale to ${prop.scale}` });
    } else if (id.startsWith('visual.joints.')) {
      const actorId = issue.evidence?.actorId;
      const scene = scenes.find(s => s.id === issue.evidence?.sceneId);
      const p = scene?.placements?.find(x => x.actorId === actorId);
      if (!p) continue;
      if (p.pose?.joints) p.pose.joints = {};
      if (p.joints) p.joints = {};
      repairs.push({ issueId: id, action: `clear impossible joints on "${actorId}"` });
    } else if (id.startsWith('visual.camera.jump.') || id.startsWith('visual.camera.keyjump.')) {
      const i = issue.evidence?.line;
      const line = episode.lines?.[i];
      if (!line) continue;
      if (Number.isFinite(line.zoom) && line.zoom > 2.4) line.zoom = 1.6;
      repairs.push({ issueId: id, action: `ease camera discontinuity on line ${i + 1}` });
    } else if (id.startsWith('visual.textoverflow.')) {
      const cue = episode.cues?.[issue.evidence?.cue];
      if (!cue) continue;
      const field = issue.evidence?.field ?? 'title';
      if (typeof cue[field] === 'string' && cue[field].length > 42) cue[field] = `${cue[field].slice(0, 40).trim()}…`;
      repairs.push({ issueId: id, action: `trim overflowing ${field} on graphic cue ${issue.evidence.cue + 1}` });
    }
  }

  const dialogueAfter = (episode.lines ?? []).map(l => l?.text ?? '');
  const dialoguePreserved = dialogueBefore.length === dialogueAfter.length && dialogueBefore.every((t, i) => t === dialogueAfter[i]);
  const next = inspectVisual(episode, { ...project, creative }, options);
  return {
    creative, episode, repairs, remaining: next.findings, critic: next,
    dialoguePreserved, reviewKind: next.reviewKind, visionModelUsed: false,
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
    unresolved: critic.findings, reviewKind: critic.reviewKind, visionModelUsed: false,
    summary: critic.ok
      ? `Visual repair finished in ${passes.length} pass(es).`
      : `Visual repair stopped after ${passes.length} pass(es) with ${critic.findings.filter(f => f.severity === 'error').length} unresolved error(s).`,
  };
}
