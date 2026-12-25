// The production plan: which specialist does what, what each task really needs,
// and how urgent it is. Hard inputs live in dependsOn. provisionalInputs are
// used when they are there and never hold a task back.
import { SPECIALISTS, fingerprint, parseBrief, rosterForProduction } from './specialists.mjs';

export const LAYERS = Object.freeze(['script', 'blocking', 'animation', 'camera', 'sound', 'graphics']);
export const LAYER_ROLES = Object.freeze({
  script: 'head_writer', blocking: 'blocking_director', animation: 'animator', camera: 'cinematographer',
  sound: 'sound_designer', graphics: 'graphics_designer',
});
export const MAX_CONCURRENCY = 12;
export const MAX_SCENES = 12;

export const PROFILES = Object.freeze({
  economy: { concurrency: 1, maxAttempts: 2, review: 'minimal' },
  balanced: { concurrency: 4, maxAttempts: 3, review: 'standard' },
  fast: { concurrency: 6, maxAttempts: 2, review: 'standard' },
  quality: { concurrency: 5, maxAttempts: 3, review: 'thorough' },
  custom: { concurrency: 3, maxAttempts: 3, review: 'standard' },
});

// Relative effort, in seconds, used only to rank work and estimate time left.
// Measured durations replace these as a production runs.
export const ROLE_EFFORT = Object.freeze({
  executive_director: 1, showrunner: 9, head_writer: 14, script_editor: 14, casting_director: 9, art_director: 6,
  asset_director: 4, set_designer: 7, prop_artist: 5, blocking_director: 7, animator: 9, cinematographer: 8,
  sound_designer: 6, graphics_designer: 5, continuity_supervisor: 8, visual_reviewer: 5, editor: 1, technical_reviewer: 1,
});

export function sceneKey(index) {
  return `scene-${String(index).padStart(2, '0')}`;
}

export function clampConcurrency(value, fallback = 1) {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.max(1, Math.min(MAX_CONCURRENCY, n)) : fallback;
}

export function normalizeProfile(profile = {}) {
  const name = typeof profile === 'string' ? profile : (profile.name || 'balanced');
  const base = PROFILES[name] || PROFILES.balanced;
  const adaptive = Boolean(profile.adaptive || name === 'adaptive' || profile.concurrency === 'adaptive');
  return {
    name,
    concurrency: clampConcurrency(profile.concurrency, base.concurrency),
    maxAttempts: Number(profile.maxAttempts ?? base.maxAttempts),
    review: profile.review || base.review,
    adaptive,
    dag: profile.dag || (profile.coalesce ? 'coalesced' : 'detailed'),
    coalesce: Boolean(profile.coalesce || profile.dag === 'coalesced'),
  };
}

export function detectCycles(tasks) {
  const byId = new Map(tasks.map(t => [t.taskId, t]));
  const visiting = new Set();
  const visited = new Set();
  const cycles = [];
  function walk(id, stack) {
    if (visiting.has(id)) {
      cycles.push([...stack, id]);
      return;
    }
    if (visited.has(id)) return;
    visiting.add(id);
    const task = byId.get(id);
    for (const dep of task?.dependsOn || []) walk(dep, [...stack, id]);
    visiting.delete(id);
    visited.add(id);
  }
  for (const task of tasks) walk(task.taskId, []);
  return cycles;
}

export function graphOf(tasks) {
  return {
    nodes: tasks.map(t => t.taskId),
    edges: tasks.flatMap(t => (t.dependsOn || []).map(dep => ({ from: dep, to: t.taskId }))),
  };
}

export function makeTask(partial) {
  return {
    taskId: partial.taskId,
    productionId: partial.productionId,
    role: partial.role,
    department: partial.department || SPECIALISTS[partial.role]?.department || 'direction',
    status: partial.status || 'pending',
    dependsOn: partial.dependsOn || [],
    provisionalInputs: partial.provisionalInputs || [],
    inputs: partial.inputs || {},
    allowedOutputs: partial.allowedOutputs || SPECIALISTS[partial.role]?.allowedOutputs || [],
    budget: partial.budget || { maxAttempts: 3 },
    attempts: 0,
    run: 0,
    sourceRevision: partial.sourceRevision ?? 1,
    sceneId: partial.sceneId || partial.inputs?.sceneId || null,
    layer: partial.layer || null,
    // Done in code, with no model call.
    local: partial.local === true,
    editId: partial.editId || null,
    parentTask: partial.parentTask || null,
    hard: partial.hard !== false,
    summary: partial.summary || partial.taskId,
  };
}

const CRAFT_OUTPUTS = Object.freeze(['blocking', 'positions', 'interactions', 'motionTracks', 'performanceCues', 'cameraPlan', 'soundCues', 'cues']);

/** Tasks that build one scene, from its script to its approval. */
export function sceneTasks({ sid, index, sceneCount, coalesced, visualReview, assetTasks = [], revision = 1, productionId, maxAttempts = 3 }) {
  const tasks = [];
  const number = index;
  const add = partial => tasks.push(makeTask({
    productionId, sourceRevision: revision, budget: { maxAttempts }, sceneId: sid, ...partial,
    inputs: { sceneId: sid, sceneIndex: index, sceneCount, ...(partial.inputs || {}) },
  }));
  const script = `${sid}-script`;
  add({ taskId: script, role: 'head_writer', layer: 'script', dependsOn: ['write-screenplay', 'cast-approved'], inputs: { mode: 'scene-script' }, summary: `Write scene ${number}` });
  if (coalesced) {
    add({
      taskId: `${sid}-craft`, role: 'animator', dependsOn: [script], provisionalInputs: ['art-style', 'sets-plan', ...assetTasks],
      allowedOutputs: CRAFT_OUTPUTS, inputs: { mode: 'scene-craft', coalesced: true, ending: index === sceneCount },
      summary: `Stage, animate, shoot and score scene ${number}`,
    });
    add({
      taskId: `${sid}-approved`, role: 'executive_director', dependsOn: [`${sid}-craft`, ...assetTasks], local: true,
      inputs: { approveScene: true, preview: true }, summary: `Check and approve scene ${number}`,
    });
    return tasks;
  }
  const blocking = `${sid}-blocking`;
  add({ taskId: blocking, role: 'blocking_director', layer: 'blocking', dependsOn: [script], provisionalInputs: ['sets-plan', ...assetTasks], summary: `Block scene ${number}` });
  add({ taskId: `${sid}-animation`, role: 'animator', layer: 'animation', dependsOn: [blocking], summary: `Animate scene ${number}` });
  add({ taskId: `${sid}-camera`, role: 'cinematographer', layer: 'camera', dependsOn: [blocking], provisionalInputs: ['art-style'], summary: `Shoot scene ${number}` });
  add({ taskId: `${sid}-sound`, role: 'sound_designer', layer: 'sound', dependsOn: [script], provisionalInputs: ['sound-palette'], inputs: { ending: index === sceneCount }, summary: `Score scene ${number}` });
  add({ taskId: `${sid}-graphics`, role: 'graphics_designer', layer: 'graphics', dependsOn: [script], provisionalInputs: ['art-style'], summary: `Letter scene ${number}` });
  add({
    taskId: `${sid}-preview`, role: 'editor', local: true, inputs: { preview: true },
    dependsOn: [`${sid}-animation`, `${sid}-camera`, `${sid}-sound`, `${sid}-graphics`, ...assetTasks], summary: `Cut scene ${number}`,
  });
  const reviews = [`${sid}-tech-review`];
  if (visualReview) {
    add({ taskId: `${sid}-visual-review`, role: 'visual_reviewer', dependsOn: [`${sid}-preview`], summary: `Look over scene ${number}` });
    reviews.push(`${sid}-visual-review`);
  }
  add({ taskId: `${sid}-tech-review`, role: 'technical_reviewer', local: true, dependsOn: [`${sid}-preview`], summary: `Check scene ${number} plays` });
  add({ taskId: `${sid}-approved`, role: 'executive_director', local: true, dependsOn: [`${sid}-preview`, ...reviews], inputs: { approveScene: true }, summary: `Approve scene ${number}` });
  return tasks;
}

export function buildEpisodePlan(briefInput, profileInput = {}) {
  const brief = parseBrief(briefInput);
  brief.sceneCount = Math.max(1, Math.min(MAX_SCENES, Math.round(brief.sceneCount) || 1));
  const profile = normalizeProfile(profileInput);
  const roster = rosterForProduction(brief, profile);
  const coalesced = profile.dag === 'coalesced' || profile.coalesce === true;
  const productionId = profileInput.productionId || `production-${fingerprint(brief.brief).slice(0, 10)}`;
  const revision = 1;
  const tasks = [];
  const add = partial => tasks.push(makeTask({ productionId, sourceRevision: revision, budget: { maxAttempts: profile.maxAttempts }, ...partial }));
  const sceneIds = Array.from({ length: brief.sceneCount }, (_, i) => sceneKey(i + 1));

  add({ taskId: 'brief-lock', role: 'executive_director', local: true, summary: 'Lock the brief' });
  add({ taskId: 'showrunner-plan', role: 'showrunner', dependsOn: ['brief-lock'], summary: 'Plan the episode' });
  // Casting, sets, look and sound need the brief, not the showrunner's notes.
  add({ taskId: 'cast-approved', role: 'casting_director', dependsOn: ['brief-lock'], provisionalInputs: ['showrunner-plan'], summary: 'Cast the parts' });
  add({ taskId: 'sets-plan', role: 'set_designer', dependsOn: ['brief-lock'], provisionalInputs: ['showrunner-plan'], summary: 'Plan the sets' });
  add({
    taskId: 'art-style', role: 'art_director', dependsOn: ['brief-lock'], provisionalInputs: ['showrunner-plan'],
    ...(coalesced ? { allowedOutputs: ['visualStyle', 'palette', 'aestheticGuidance', 'lighting', 'soundPalette'] } : {}),
    summary: coalesced ? 'Set the look and sound' : 'Set the look',
  });
  if (!coalesced) add({ taskId: 'sound-palette', role: 'sound_designer', dependsOn: ['brief-lock'], provisionalInputs: ['showrunner-plan'], inputs: { paletteOnly: true }, summary: 'Choose the sound palette' });
  add({ taskId: 'write-screenplay', role: 'head_writer', dependsOn: ['showrunner-plan'], inputs: { sceneCount: brief.sceneCount, mode: 'outline' }, summary: 'Outline the scenes' });
  add({ taskId: 'asset-director', role: 'asset_director', dependsOn: ['write-screenplay'], provisionalInputs: ['sets-plan', 'art-style'], summary: 'Find artwork for sets and props' });

  const assetTasks = [];
  if (coalesced && brief.props.length) {
    add({ taskId: 'assets-shared', role: 'prop_artist', local: true, dependsOn: ['asset-director'], inputs: { props: brief.props, reuse: false }, summary: 'Publish the shared props' });
    assetTasks.push('assets-shared');
  }
  for (const prop of coalesced ? [] : brief.props) {
    const taskId = `asset-${prop.id}`;
    assetTasks.push(taskId);
    add({ taskId, role: 'prop_artist', dependsOn: ['asset-director'], inputs: { prop, consumers: sceneIds, reuse: false }, summary: `Make the ${prop.label || prop.id}` });
  }

  sceneIds.forEach((sid, i) => tasks.push(...sceneTasks({
    sid, index: i + 1, sceneCount: brief.sceneCount, coalesced, visualReview: roster.roles.includes('visual_reviewer'),
    assetTasks, revision, productionId, maxAttempts: profile.maxAttempts,
  })));

  const every = suffix => sceneIds.map(sid => `${sid}-${suffix}`);
  // Whole-script gates run beside scene work. A finding reopens only the scene
  // it changes; the episode is not released until both gates and every scene pass.
  if (roster.roles.includes('script_editor')) {
    add({ taskId: 'script-review', role: 'script_editor', dependsOn: every('script'), summary: 'Writers room reads the whole script' });
  }
  add({ taskId: 'continuity-pass', role: 'continuity_supervisor', dependsOn: ['cast-approved', ...every(coalesced ? 'craft' : 'blocking')], provisionalInputs: ['sets-plan'], summary: 'Check cast, props and places agree' });
  add({
    taskId: 'assemble-episode', role: 'editor', local: true, inputs: { sceneIds },
    dependsOn: [...every('approved'), 'continuity-pass', ...(roster.roles.includes('script_editor') ? ['script-review'] : []),
      'asset-director', 'sets-plan', 'art-style', ...(coalesced ? [] : ['sound-palette'])],
    summary: 'Assemble the episode',
  });
  add({ taskId: 'final-technical', role: 'technical_reviewer', local: true, dependsOn: ['assemble-episode'], summary: 'Final technical check' });

  const cycles = detectCycles(tasks);
  if (cycles.length) throw Object.assign(new Error(`Dependency cycle detected: ${cycles[0].join(' -> ')}`), { code: 'cycle' });
  return { productionId, brief, profile, roster, revision, tasks, graph: graphOf(tasks), sharedAssetTasks: assetTasks };
}

export function effortOf(task, measured = {}) {
  if (task.local) return 0.3;
  const seen = measured[task.role];
  const base = seen?.count ? seen.ms / seen.count / 1000 : (ROLE_EFFORT[task.role] || 6);
  return task.inputs?.coalesced ? base * 1.4 : base;
}

/** Longest remaining path from each unfinished task to the end, in seconds. */
export function remainingPaths(tasks, measured = {}) {
  const open = tasks.filter(t => !['completed', 'cancelled', 'failed'].includes(t.status));
  const byId = new Map(open.map(t => [t.taskId, t]));
  const next = new Map(open.map(t => [t.taskId, []]));
  for (const task of open) for (const dep of task.dependsOn || []) next.get(dep)?.push(task.taskId);
  const memo = new Map();
  const walk = id => {
    if (memo.has(id)) return memo.get(id);
    memo.set(id, 0); // cycles are rejected when the plan is made
    let tail = 0;
    for (const child of next.get(id)) tail = Math.max(tail, walk(child));
    const total = effortOf(byId.get(id), measured) + tail;
    memo.set(id, total);
    return total;
  };
  for (const task of open) walk(task.taskId);
  return memo;
}

/** Task ids on the longest remaining chain. */
export function criticalChain(tasks, measured = {}) {
  const paths = remainingPaths(tasks, measured);
  const chain = new Set();
  const done = new Set(tasks.filter(t => t.status === 'completed').map(t => t.taskId));
  let candidates = tasks.filter(t => paths.has(t.taskId) && (t.dependsOn || []).every(d => done.has(d) || !paths.has(d)));
  while (candidates.length) {
    const best = candidates.reduce((a, b) => (paths.get(b.taskId) > paths.get(a.taskId) ? b : a));
    if (chain.has(best.taskId)) break;
    chain.add(best.taskId);
    candidates = tasks.filter(t => paths.has(t.taskId) && (t.dependsOn || []).includes(best.taskId));
  }
  return { chain, seconds: Math.max(0, ...paths.values()) };
}

/**
 * Ready tasks, most useful first: longest remaining path, then work a person is
 * waiting for, then the earliest unfinished scene so something is playable soon.
 */
export function rankReady(ready, production, measured = {}) {
  if (ready.length < 2) return ready;
  const paths = remainingPaths(production.tasks, measured);
  const boosted = production.priorityScenes || [];
  const score = task => {
    let value = paths.get(task.taskId) || 0;
    if (task.local || task.role === 'asset_director') value += 500; // quick work in code that others wait for
    if (task.editId) value += 200;
    if (task.role === 'visual_reviewer') value += 8; // closes a scene that is otherwise finished
    const boost = task.sceneId ? boosted.indexOf(task.sceneId) : -1;
    if (boost >= 0) value += 100 - boost;
    if (task.sceneId) {
      const index = Number(task.sceneId.replace(/\D/g, '')) || 0;
      value += Math.max(0, 3 - index * 0.5);
      // See one scene through first: the sooner something is finished, the
      // sooner a person can react to it.
      if (!production.metrics?.firstSceneAt && index === 1) value += 40;
    } else if (task.role === 'prop_artist' && !production.metrics?.firstSceneAt) value += 40;
    return value;
  };
  const scores = new Map(ready.map(task => [task.taskId, score(task)]));
  return [...ready].sort((a, b) => scores.get(b.taskId) - scores.get(a.taskId));
}
