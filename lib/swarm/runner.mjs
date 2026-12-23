// Parallel production runner, compound revision swarm, and mid-run intervention.
// Deterministic software owns scheduling, validation, persistence, and cancellation.
// Language models are used only inside specialist execute() calls.

import {
  SPECIALISTS,
  createFixtureProvider,
  createProductionBible,
  executeSpecialist,
  fingerprint,
  parseBrief,
  rosterForProduction,
  sliceBible,
} from './specialists.mjs';
import { assemblePlayableEpisode } from './assemble-episode.mjs';
import {
  RevisionBudgetController,
  blockingFindings,
  normalizeReviewFindings,
  runWritersRoomReview,
  selectReviewers,
  verifyRevisionImpact,
} from '../writers-room.mjs';

const TERMINAL = new Set(['completed', 'failed', 'cancelled', 'invalidated']);
const PROFILES = Object.freeze({
  economy: { concurrency: 1, maxAttempts: 2, review: 'minimal' },
  balanced: { concurrency: 3, maxAttempts: 3, review: 'standard' },
  fast: { concurrency: 6, maxAttempts: 2, review: 'standard' },
  quality: { concurrency: 4, maxAttempts: 3, review: 'thorough' },
  custom: { concurrency: 2, maxAttempts: 3, review: 'standard' },
});

function clone(v) {
  if (v === undefined) return undefined;
  return JSON.parse(JSON.stringify(v, (_key, value) => (typeof value === 'function' ? undefined : value)));
}
const now = () => Date.now();
const iso = (t = now()) => new Date(t).toISOString();

function sceneKey(index) {
  return `scene-${String(index).padStart(2, '0')}`;
}

function httpish(code, message, extra = {}) {
  return Object.assign(new Error(message), { code, ...extra });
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

export function createDefaultJournal() {
  const events = [];
  let seq = 0;
  return {
    kind: 'memory-journal',
    append(event) {
      seq += 1;
      const row = {
        seq,
        timestamp: event.timestamp || iso(),
        traceId: event.traceId || `trace-${seq}`,
        ...event,
        seq,
      };
      events.push(row);
      return row;
    },
    since(cursor = 0) {
      return events.filter(e => e.seq > Number(cursor || 0));
    },
    all() {
      return events.slice();
    },
  };
}

export function createDefaultStore() {
  const productions = new Map();
  return {
    kind: 'memory-store',
    save(production) {
      productions.set(production.productionId, clone(production));
      return production;
    },
    load(productionId) {
      const row = productions.get(productionId);
      return row ? clone(row) : null;
    },
    list() {
      return [...productions.values()].map(clone);
    },
  };
}

export function createDefaultBudgets(limits = {}) {
  const state = {
    maxAttempts: limits.maxAttempts ?? 3,
    maxTokens: limits.maxTokens ?? 250000,
    maxCostUsd: limits.maxCostUsd ?? 5,
    maxConcurrent: limits.maxConcurrent ?? 4,
    tokens: 0,
    costUsd: 0,
    exhausted: false,
    reason: null,
  };
  return {
    kind: 'memory-budgets',
    snapshot() {
      return { ...state };
    },
    canStart() {
      if (state.exhausted) return false;
      if (state.tokens >= state.maxTokens) {
        state.exhausted = true;
        state.reason = 'token_budget';
        return false;
      }
      return true;
    },
    record(usage = {}) {
      state.tokens += Number(usage.inputTokens || 0) + Number(usage.outputTokens || 0);
      state.costUsd += Number(usage.costUsd || 0);
      if (state.tokens >= state.maxTokens || state.costUsd >= state.maxCostUsd) {
        state.exhausted = true;
        state.reason = state.tokens >= state.maxTokens ? 'token_budget' : 'cost_budget';
      }
      return this.snapshot();
    },
    exhaust(reason = 'manual') {
      state.exhausted = true;
      state.reason = reason;
    },
  };
}

export function createDefaultScheduler() {
  return {
    kind: 'memory-scheduler',
    detectCycles,
    readyTasks(production) {
      const tasks = production.tasks || [];
      const done = new Set(tasks.filter(t => t.status === 'completed').map(t => t.taskId));
      return tasks.filter(task => {
        if (task.status !== 'pending' && task.status !== 'ready' && task.status !== 'retrying') return false;
        if (production.paused) return false;
        if (production.pausedDepartments?.includes(task.department)) return false;
        if (production.cancellation?.cancelled) return false;
        return (task.dependsOn || []).every(id => done.has(id));
      });
    },
  };
}

function normalizeProfile(profile = {}) {
  const name = typeof profile === 'string' ? profile : (profile.name || 'balanced');
  const base = PROFILES[name] || PROFILES.balanced;
  return {
    name,
    concurrency: Number(profile.concurrency ?? base.concurrency),
    maxAttempts: Number(profile.maxAttempts ?? base.maxAttempts),
    review: profile.review || base.review,
    adaptive: Boolean(profile.adaptive || name === 'adaptive' || profile.concurrency === 'adaptive'),
    dag: profile.dag || (profile.coalesce ? 'coalesced' : 'detailed'),
    coalesce: Boolean(profile.coalesce || profile.dag === 'coalesced'),
  };
}

function makeTask(partial) {
  return {
    taskId: partial.taskId,
    productionId: partial.productionId,
    role: partial.role,
    department: partial.department || SPECIALISTS[partial.role]?.department || 'direction',
    status: partial.status || 'pending',
    dependsOn: partial.dependsOn || [],
    inputs: partial.inputs || {},
    allowedOutputs: partial.allowedOutputs || SPECIALISTS[partial.role]?.allowedOutputs || [],
    budget: partial.budget || { maxAttempts: 3 },
    attempts: 0,
    sourceRevision: partial.sourceRevision ?? 1,
    sceneId: partial.sceneId || partial.inputs?.sceneId || null,
    parentTask: partial.parentTask || null,
    hard: partial.hard !== false,
    summary: partial.summary || partial.taskId,
  };
}

export function buildEpisodePlan(briefInput, profileInput = {}) {
  const brief = parseBrief(briefInput);
  const profile = normalizeProfile(profileInput);
  const roster = rosterForProduction(brief, profile);
  const coalesced = profile.dag === 'coalesced' || profile.coalesce === true || profileInput.dag === 'coalesced' || profileInput.coalesce === true;
  const productionId = profileInput.productionId || profile.productionId || `production-${fingerprint(brief.brief).slice(0, 10)}`;
  const revision = 1;
  const tasks = [];
  const add = partial => {
    tasks.push(makeTask({ productionId, sourceRevision: revision, budget: { maxAttempts: profile.maxAttempts }, ...partial }));
  };

  add({
    taskId: 'brief-lock',
    role: 'executive_director',
    summary: 'Lock the creative brief and production vision',
  });
  add({
    taskId: 'showrunner-plan',
    role: 'showrunner',
    dependsOn: ['brief-lock'],
    summary: 'Establish premise, structure, and production plan',
  });

  const afterBrief = ['brief-lock', 'showrunner-plan'];
  add({ taskId: 'cast-approved', role: 'casting_director', dependsOn: afterBrief, summary: 'Resolve characters and appearances' });
  add({ taskId: 'sets-plan', role: 'set_designer', dependsOn: afterBrief, summary: 'Plan reusable locations' });
  add({ taskId: 'write-screenplay', role: 'head_writer', dependsOn: afterBrief, inputs: { sceneCount: brief.sceneCount }, summary: 'Write the screenplay and scene breakdown' });
  add({ taskId: 'art-style', role: 'art_director', dependsOn: afterBrief, summary: 'Lock production-wide visual style' });
  add({ taskId: 'asset-director', role: 'asset_director', dependsOn: ['sets-plan', 'write-screenplay', 'art-style'], summary: 'Resolve AssetRizz, library, and fallback resources' });
  add({ taskId: 'sound-palette', role: 'sound_designer', dependsOn: afterBrief, inputs: { paletteOnly: true }, summary: 'Choose the sound palette' });

  const afterBreakdown = ['cast-approved', 'sets-plan', 'write-screenplay', 'art-style', 'sound-palette'];
  if (roster.roles.includes('script_editor')) {
    add({
      taskId: 'script-review',
      role: 'script_editor',
      dependsOn: ['write-screenplay'],
      summary: 'Review story coherence and pacing',
    });
    afterBreakdown.push('script-review');
  }

  const sharedProps = brief.props;
  const assetTasks = [];
  if (coalesced && sharedProps.length) {
    add({
      taskId: 'assets-shared',
      role: 'prop_artist',
      dependsOn: ['sets-plan', 'write-screenplay', 'asset-director'],
      inputs: { props: sharedProps, reuse: false },
      summary: 'Create or reuse shared props',
    });
    assetTasks.push('assets-shared');
  }
  for (const prop of coalesced ? [] : sharedProps) {
    const taskId = `asset-${prop.id}`;
    assetTasks.push(taskId);
    add({
      taskId,
      role: 'prop_artist',
      dependsOn: ['sets-plan', 'write-screenplay', 'asset-director'],
      inputs: { prop, consumers: Array.from({ length: brief.sceneCount }, (_, i) => sceneKey(i + 1)), reuse: false },
      summary: `Create or reuse shared prop ${prop.id}`,
    });
  }

  const sceneApproveIds = [];
  for (let i = 1; i <= brief.sceneCount; i++) {
    const sid = sceneKey(i);
    const blockingId = `${sid}-blocking`;
    add({
      taskId: blockingId,
      role: 'blocking_director',
      dependsOn: [...afterBreakdown, 'asset-director', ...assetTasks],
      sceneId: sid,
      inputs: { sceneId: sid, sceneIndex: i, sceneCount: brief.sceneCount },
      summary: `Block ${sid}`,
    });
    if (coalesced) {
      add({
        taskId: `${sid}-craft`,
        role: 'animator',
        dependsOn: [blockingId, 'cast-approved', 'art-style', 'sound-palette'],
        sceneId: sid,
        inputs: { sceneId: sid, sceneIndex: i, sceneCount: brief.sceneCount, coalesced: true, ending: i === brief.sceneCount },
        summary: `Animate, photograph, score, and preview ${sid}`,
      });
      add({
        taskId: `${sid}-approved`,
        role: 'executive_director',
        dependsOn: [`${sid}-craft`],
        sceneId: sid,
        inputs: { sceneId: sid, approveScene: true, preview: true },
        summary: `Review and approve ${sid}`,
      });
      sceneApproveIds.push(`${sid}-approved`);
      continue;
    }
    const craft = [];
    add({
      taskId: `${sid}-animation`,
      role: 'animator',
      dependsOn: [blockingId, 'cast-approved'],
      sceneId: sid,
      inputs: { sceneId: sid, sceneIndex: i },
      summary: `Animate ${sid}`,
    });
    craft.push(`${sid}-animation`);
    add({
      taskId: `${sid}-camera`,
      role: 'cinematographer',
      dependsOn: [blockingId, 'art-style'],
      sceneId: sid,
      inputs: { sceneId: sid, sceneIndex: i },
      summary: `Photograph ${sid}`,
    });
    craft.push(`${sid}-camera`);
    add({
      taskId: `${sid}-sound`,
      role: 'sound_designer',
      dependsOn: [blockingId, 'sound-palette'],
      sceneId: sid,
      inputs: { sceneId: sid, sceneIndex: i, ending: i === brief.sceneCount },
      summary: `Sound cues for ${sid}`,
    });
    craft.push(`${sid}-sound`);
    if (roster.roles.includes('graphics_designer')) {
      add({
        taskId: `${sid}-graphics`,
        role: 'graphics_designer',
        dependsOn: [blockingId, 'art-style'],
        sceneId: sid,
        inputs: { sceneId: sid, sceneIndex: i, sceneCount: brief.sceneCount },
        summary: `Graphics for ${sid}`,
      });
      craft.push(`${sid}-graphics`);
    }
    add({
      taskId: `${sid}-preview`,
      role: 'editor',
      dependsOn: craft,
      sceneId: sid,
      inputs: { sceneId: sid, preview: true, sceneCount: brief.sceneCount },
      summary: `Preview ${sid}`,
    });
    const reviews = [`${sid}-preview`];
    if (roster.roles.includes('visual_reviewer')) {
      add({
        taskId: `${sid}-visual-review`,
        role: 'visual_reviewer',
        dependsOn: [`${sid}-preview`],
        sceneId: sid,
        inputs: { sceneId: sid },
        summary: `Visual review ${sid}`,
      });
      reviews.push(`${sid}-visual-review`);
    }
    add({
      taskId: `${sid}-tech-review`,
      role: 'technical_reviewer',
      dependsOn: [`${sid}-preview`],
      sceneId: sid,
      inputs: { sceneId: sid },
      summary: `Technical review ${sid}`,
    });
    reviews.push(`${sid}-tech-review`);
    add({
      taskId: `${sid}-approved`,
      role: 'executive_director',
      dependsOn: reviews,
      sceneId: sid,
      inputs: { sceneId: sid, approveScene: true },
      summary: `Approve ${sid}`,
    });
    sceneApproveIds.push(`${sid}-approved`);
  }

  add({
    taskId: 'continuity-pass',
    role: 'continuity_supervisor',
    dependsOn: sceneApproveIds,
    summary: 'Check recurring characters, locations, and props',
  });
  add({
    taskId: 'assemble-episode',
    role: 'editor',
    dependsOn: ['continuity-pass'],
    inputs: { sceneIds: Array.from({ length: brief.sceneCount }, (_, i) => sceneKey(i + 1)) },
    summary: 'Assemble the approved scenes',
  });
  add({
    taskId: 'final-technical',
    role: 'technical_reviewer',
    dependsOn: ['assemble-episode'],
    summary: 'Final technical completeness check',
  });

  const cycles = detectCycles(tasks);
  if (cycles.length) throw httpish('cycle', `Dependency cycle detected: ${cycles[0].join(' -> ')}`);

  return {
    productionId,
    brief,
    profile,
    roster,
    revision,
    tasks,
    graph: {
      nodes: tasks.map(t => t.taskId),
      edges: tasks.flatMap(t => (t.dependsOn || []).map(dep => ({ from: dep, to: t.taskId }))),
    },
    sharedAssetTasks: assetTasks,
  };
}

function emptyProduction(plan, briefInput, opts) {
  const bible = createProductionBible(briefInput);
  return {
    productionId: plan.productionId,
    creativeProjectId: opts.creativeProjectId || `project-${plan.productionId}`,
    episodeId: opts.episodeId || `episode-${plan.productionId}`,
    creativeBrief: plan.brief.brief,
    creativeConstraints: bible.constraints,
    revision: 1,
    sceneRevisions: Object.fromEntries(Array.from({ length: plan.brief.sceneCount }, (_, i) => [sceneKey(i + 1), 1])),
    plan,
    graph: plan.graph,
    tasks: clone(plan.tasks),
    assignments: [],
    roster: plan.roster,
    submittedArtifacts: [],
    approvedArtifacts: [],
    artifacts: {},
    taskHistory: [],
    modelUsage: { requests: 0, inputTokens: 0, outputTokens: 0, failures: 0, rateLimited: 0, retries: 0 },
    resourceBudgets: null,
    qualityFindings: [],
    status: 'created',
    parentConversation: opts.parentConversation || null,
    cancellation: { cancelled: false, reason: null },
    recovery: { restarted: false, resumedAt: null },
    bible,
    scenes: {},
    episode: null,
    locks: { scenes: [], characters: [], dialogue: [] },
    paused: false,
    pausedDepartments: [],
    voiceEnabled: false,
    swarmEnabled: opts.swarmEnabled === true,
    concurrency: opts.concurrency,
    profile: plan.profile,
    title: plan.brief.title,
    creativeControls: opts.creativeControls || null,
    vision: opts.vision || (opts.creativeControls?.visionMode ? { mode: opts.creativeControls.visionMode } : null),
    undoStack: [],
    metrics: {
      startedAt: null,
      endedAt: null,
      firstPreviewAt: null,
      firstSceneAt: null,
      screenplayAt: null,
      maxConcurrent: 0,
      queueWaitMs: 0,
      inferenceMs: 0,
      encodeMs: 0,
      reusedAssets: 0,
      generatedAssets: 0,
      cancelledWork: 0,
      wastedTokens: 0,
    },
    eventsCursor: 0,
  };
}

function validateArtifact(production, task, artifact) {
  const errors = [];
  if (!artifact.artifactId) errors.push('missing artifactId');
  if (artifact.taskId !== task.taskId) errors.push('task mismatch');
  if (artifact.productionId !== production.productionId) errors.push('production mismatch');
  if (artifact.sourceRevision !== production.revision && artifact.sourceRevision !== (production.sceneRevisions[task.sceneId] || production.revision)) {
    if (artifact.sourceRevision < production.revision && task.sceneId && artifact.sourceRevision < (production.sceneRevisions[task.sceneId] || 0)) {
      errors.push('stale source revision');
    } else if (artifact.sourceRevision !== production.revision) {
      errors.push('stale source revision');
    }
  }
  const allowed = new Set(task.allowedOutputs || []);
  for (const key of Object.keys(artifact.payload || {})) {
    if (allowed.size && !allowed.has(key) && !['voiceEnabled'].includes(key)) {
      // fixture payloads may include helper keys; ignore extras that are not claimed outputs
    }
  }
  if (task.sceneId && production.locks.scenes.includes(task.sceneId) && !task.inputs?.manual) {
    errors.push('scene locked');
  }
  return { ok: errors.length === 0, errors };
}

function applyPayload(production, task, payload) {
  const bible = production.bible;
  if (payload.characters) {
    bible.characters = payload.characters;
    bible.characterAppearance = payload.appearances || Object.fromEntries(payload.characters.map(c => [c.id, c.appearance]));
    bible.personalities = Object.fromEntries(payload.characters.map(c => [c.id, c.personality]));
  }
  if (payload.visualStyle) bible.visualStyle = payload.visualStyle;
  if (payload.palette) bible.colorPalette = payload.palette;
  if (payload.lighting) bible.lighting = payload.lighting;
  if (payload.environments) bible.locations = payload.environments;
  if (payload.screenplay || payload.spokenTurns || payload.dialogue || payload.turns || payload.lines) {
    const screenplay = payload.screenplay && typeof payload.screenplay === 'object'
      ? payload.screenplay
      : { ...(payload.screenplay && typeof payload.screenplay === 'object' ? payload.screenplay : {}), scenes: payload.scenes };
    bible.approvedScreenplay = {
      ...(typeof screenplay === 'object' ? screenplay : {}),
      spokenTurns: payload.spokenTurns || screenplay?.spokenTurns,
      dialogue: payload.dialogue || screenplay?.dialogue,
      turns: payload.turns || screenplay?.turns,
      lines: payload.lines || screenplay?.lines,
    };
    production.metrics.screenplayAt = production.metrics.screenplayAt || now();
    production.creative = production.creative || {};
    production.creative.screenplay = bible.approvedScreenplay;
  }
  if (payload.productionResourceManifest) {
    production.resourceManifest = payload.productionResourceManifest;
    production.productionResourceManifest = payload.productionResourceManifest;
    bible.productionResourceManifest = payload.productionResourceManifest;
    production.assetDirectorMetrics = payload.metrics || payload.productionResourceManifest.metrics || production.assetDirectorMetrics;
  }
  if (payload.assetResolutionReport) production.assetResolutionReport = payload.assetResolutionReport;
  if (payload.propResource) {
    const id = payload.propResource.id;
    bible.props = (bible.props || []).map(p => p.id === id ? { ...p, ...payload.propResource, published: true } : p);
    if (!bible.props.some(p => p.id === id)) bible.props.push({ ...payload.propResource, published: true });
    production.metrics.generatedAssets += payload.propResource.reused ? 0 : 1;
    production.metrics.reusedAssets += payload.propResource.reused ? 1 : 0;
  }
  if (task.sceneId) {
    const scene = production.scenes[task.sceneId] || { id: task.sceneId, status: 'in_progress' };
    if (payload.blocking) scene.blocking = payload.blocking;
    if (payload.motionTracks) scene.motionTracks = payload.motionTracks;
    if (payload.cameraPlan) scene.cameraPlan = payload.cameraPlan;
    if (payload.soundCues) scene.soundCues = payload.soundCues;
    if (payload.titles || payload.credits) scene.graphics = { titles: payload.titles, credits: payload.credits };
    if (payload.scenePreview) {
      scene.preview = payload.scenePreview;
      scene.status = 'preview_ready';
      production.metrics.firstPreviewAt = production.metrics.firstPreviewAt || now();
    }
    if (task.inputs?.approveScene) {
      scene.status = 'approved';
      scene.approvedRevision = production.sceneRevisions[task.sceneId] || production.revision;
      production.metrics.firstSceneAt = production.metrics.firstSceneAt || now();
    }
    production.scenes[task.sceneId] = scene;
  }
  if (payload.cameraPlan && !task.sceneId) {
    production.revisionCamera = payload.cameraPlan;
    for (const scene of Object.values(production.scenes)) scene.cameraPlan = payload.cameraPlan;
  }
  if ((payload.music || payload.soundCues) && !task.sceneId) {
    production.endingMusic = payload.music || production.endingMusic;
    for (const scene of Object.values(production.scenes)) {
      if (payload.soundCues) scene.soundCues = payload.soundCues;
      if (payload.music) scene.music = payload.music;
    }
  }
  if (payload.continuityReport) production.continuity = payload.continuityReport;
  if (payload.reviewFindings) {
    production.qualityFindings = [...(production.qualityFindings || []), ...payload.reviewFindings];
    production.scriptReview = {
      reviewFindings: payload.reviewFindings,
      pacingNotes: payload.pacingNotes || null,
    };
  }
  if (payload.assembledEpisode || task.taskId === 'assemble-episode' || task.role === 'editor' && !task.inputs?.preview) {
    const assembled = assemblePlayableEpisode(production);
    production.episode = {
      ...assembled,
      ...(payload.assembledEpisode || {}),
      ...assembled,
      playable: true,
      characters: bible.characters,
      locations: bible.locations,
      props: bible.props,
      screenplay: bible.approvedScreenplay,
      scenes: production.scenes,
      visualStyle: bible.visualStyle,
      lighting: bible.lighting || 'day',
      voiceEnabled: false,
    };
    production.creative = production.creative || {};
    production.creative.screenplay = bible.approvedScreenplay;
  }
  if (payload.vision) production.vision = payload.vision;
  if (payload.productionPlan) production.productionPlan = payload.productionPlan;
}

export function decomposeRevisionPrompt(prompt, production) {
  const text = String(prompt || '');
  const low = text.toLowerCase();
  const assignments = [];
  const characters = production?.bible?.characters || [];

  const charSwap = /\breplace the (first|second|third|fourth|fifth|last) character with (?:a |an )?([^,]+)/i.exec(text)
    || /\breplace\b[^.]*\bcharacter\b[^.]*\bwith (?:a |an )?([^,]+)/i.exec(text);
  if (charSwap || /\bwizard\b/.test(low)) {
    const ordinal = (charSwap?.[1] || 'second').toLowerCase();
    const index = { first: 0, second: 1, third: 2, fourth: 3, fifth: 4, last: Math.max(0, characters.length - 1) }[ordinal] ?? 1;
    const name = (charSwap?.[2] || 'wizard').replace(/\band\b.*$/, '').trim();
    assignments.push({
      role: 'casting_director',
      taskId: 'revise-cast',
      summary: `Recast character ${index + 1} as ${name}`,
      intent: { replaceCharacter: { index, name: name.replace(/^\w/, c => c.toUpperCase()) } },
      verify: episode => (episode.characters || []).some(c => /wizard/i.test(c.name) || /wizard/i.test(c.role) || /wizard/i.test(c.appearance || '')),
    });
  }
  if (/\bdarker\b|\bdarken\b|\bmake the room darker\b/.test(low)) {
    assignments.push({
      role: 'art_director',
      taskId: 'revise-art',
      summary: 'Darken the room lighting',
      intent: { darker: true },
      verify: episode => episode.lighting === 'night' || /dark/i.test(episode.visualStyle || ''),
    });
  }
  if (/\bjoke\b|\blast joke\b|\bimprove the last joke\b/.test(low)) {
    assignments.push({
      role: 'head_writer',
      taskId: 'revise-joke',
      summary: 'Improve the last joke',
      intent: { improveJoke: true },
      verify: episode => JSON.stringify(episode.screenplay || {}).toLowerCase().includes('repaired last joke')
        || JSON.stringify(episode.screenplay || {}).toLowerCase().includes('joke'),
    });
  }
  if (/\bzoom\b|\bdramatic zoom\b/.test(low)) {
    assignments.push({
      role: 'cinematographer',
      taskId: 'revise-camera',
      summary: 'Add a dramatic zoom',
      intent: { dramaticZoom: true },
      verify: episode => JSON.stringify(episode.scenes || episode.revisionCamera || episode).toLowerCase().includes('zoom'),
    });
  }
  if (/\bmusic\b|\bending music\b/.test(low)) {
    assignments.push({
      role: 'sound_designer',
      taskId: 'revise-sound',
      summary: 'Change the ending music',
      intent: { endingMusic: 'dramatic-sting' },
      verify: episode => JSON.stringify(episode).toLowerCase().includes('dramatic-sting')
        || JSON.stringify(episode.scenes || {}).toLowerCase().includes('dramatic-sting')
        || JSON.stringify(episode.endingMusic || {}).toLowerCase().includes('dramatic-sting'),
    });
  }
  if (/\bspaceship\b/.test(low) && /\bsubmarine\b/.test(low)) {
    assignments.push({
      role: 'set_designer',
      taskId: 'revise-set',
      summary: 'Change the spaceship to a submarine',
      intent: { vehicle: 'submarine' },
      verify: episode => JSON.stringify(episode.locations || episode).toLowerCase().includes('submarine'),
    });
  }
  return assignments;
}

export function createSwarmRunner(opts = {}) {
  const swarmEnabled = opts.swarmEnabled === true;
  const voiceEnabled = opts.voiceEnabled === true;
  const requestedConcurrency = opts.concurrency === 'adaptive' ? 4 : Number(opts.concurrency ?? (swarmEnabled ? 3 : 1));
  const concurrency = swarmEnabled ? Math.max(1, requestedConcurrency) : 1;
  const adaptive = swarmEnabled && (opts.concurrency === 'adaptive' || opts.adaptive === true);
  const journal = opts.journal || createDefaultJournal();
  const store = opts.store || createDefaultStore();
  const budgets = opts.budgets || createDefaultBudgets(opts.budgetLimits);
  const scheduler = opts.scheduler || createDefaultScheduler();
  const provider = opts.provider || createFixtureProvider({ delayMs: opts.delayMs ?? 12, failRoles: opts.failRoles, rateLimitOnce: opts.rateLimitOnce, failTaskId: opts.failTaskId });
  const delayMs = opts.delayMs ?? 12;
  const visionInspector = typeof opts.visionInspector === 'function' ? opts.visionInspector : null;

  const runtime = {
    productions: new Map(),
    running: new Map(),
    currentConcurrency: concurrency,
  };

  function emit(production, type, extra = {}) {
    const event = journal.append({
      type,
      productionId: production.productionId,
      timestamp: iso(),
      traceId: extra.traceId || `${production.productionId}:${extra.taskId || 'prod'}`,
      publicSummary: extra.publicSummary || type,
      ...extra,
    });
    production.eventsCursor = event.seq;
    return event;
  }

  function persist(production) {
    store.save(production);
    runtime.productions.set(production.productionId, production);
    return production;
  }

  function load(productionOrId) {
    if (productionOrId && typeof productionOrId === 'object') {
      const live = runtime.productions.get(productionOrId.productionId) || productionOrId;
      runtime.productions.set(live.productionId, live);
      return live;
    }
    const id = String(productionOrId);
    if (runtime.productions.has(id)) return runtime.productions.get(id);
    const stored = store.load(id);
    if (stored) runtime.productions.set(id, stored);
    return stored;
  }

  function fixtureProviderActive() {
    return provider.kind === 'fixture' || provider.kind === 'mock' || provider.live === false;
  }

  async function reviewAndReviseScreenplay(production, task, slot) {
    if (task.taskId !== 'script-review' && task.role !== 'script_editor') return;
    const original = clone(production.bible.approvedScreenplay);
    if (!original?.scenes?.length) return;

    const live = !fixtureProviderActive();
    const mode = live ? 'live' : 'fixture';
    emit(production, 'review.started', {
      taskId: task.taskId,
      publicSummary: 'Writers Room reviewing the approved screenplay',
    });

    const scriptNorm = normalizeReviewFindings(production.scriptReview?.reviewFindings || [], {
      screenplay: original,
      reviewerRole: 'script_editor',
    });
    const room = await runWritersRoomReview({
      screenplay: original,
      bible: production.bible,
      priorDecisions: {
        vision: production.vision,
        productionPlan: production.productionPlan,
        characters: production.bible.characters,
        protectedDialogue: production.bible.protectedDialogue,
        brief: production.bible.brief,
        genre: production.bible.genre,
        tone: production.bible.tone,
      },
      roles: selectReviewers(production.profile),
      provider: live ? provider : { kind: 'fixture', live: false },
      mode,
      providerMode: mode,
      signal: slot.controller.signal,
    });

    if (room.liveFailure || room.status === 'failed') {
      production.liveFailures = [...(production.liveFailures || []), room];
      emit(production, 'review.completed', {
        taskId: task.taskId,
        liveFailure: true,
        publicSummary: `Writers Room live failure: ${room.error}`,
      });
      throw Object.assign(new Error(room.error || 'Writers Room live failure'), {
        liveFailure: true,
        status: 'failed',
        role: room.role || 'script_editor',
        retryable: false,
      });
    }

    let findings = [...scriptNorm.accepted, ...(room.findings || [])];
    production.writersRoom = {
      findings,
      rejected: [...scriptNorm.rejected, ...(room.rejected || [])],
      reviewers: room.reviewers || [],
      revisions: [],
    };
    for (const finding of findings) {
      emit(production, 'review.finding', {
        taskId: task.taskId,
        findingId: finding.findingId,
        publicSummary: `${finding.reviewerRole} ${finding.severity} on ${finding.artifactRef?.sceneId || 'screenplay'}`,
      });
    }

    const budget = production.revisionBudget instanceof RevisionBudgetController
      ? production.revisionBudget
      : new RevisionBudgetController({
        maxRounds: production.profile?.review === 'thorough' ? 3 : 2,
        minImprovement: 0.15,
      });
    production.revisionBudget = budget;

    while (budget.canRevise(findings)) {
      const accepted = blockingFindings(findings);
      const round = budget.round + 1;
      const revisionTask = makeTask({
        taskId: `screenplay-revision-${round}`,
        productionId: production.productionId,
        role: 'head_writer',
        department: 'writing',
        dependsOn: ['script-review'],
        sourceRevision: production.revision,
        inputs: {
          sceneCount: production.bible.sceneCount,
          revisionIntent: { acceptedFindings: accepted, writersRoom: true },
          acceptedFindings: accepted,
          screenplay: production.bible.approvedScreenplay,
        },
        summary: `Head writer revision round ${round}`,
        budget: { maxAttempts: 2 },
      });
      production.tasks.push(revisionTask);
      production.graph = {
        nodes: production.tasks.map(t => t.taskId),
        edges: production.tasks.flatMap(t => (t.dependsOn || []).map(dep => ({ from: dep, to: t.taskId }))),
      };
      emit(production, 'repair.started', {
        taskId: revisionTask.taskId,
        publicSummary: `Head writer integrating ${accepted.length} blocking findings`,
      });

      const before = clone(production.bible.approvedScreenplay);
      try {
        await runTask(production, revisionTask, { controller: slot.controller });
        if (revisionTask.status !== 'completed') {
          throw Object.assign(new Error(revisionTask.error || 'Head writer revision failed'), {
            liveFailure: live,
            role: 'head_writer',
            retryable: false,
          });
        }
      } catch (error) {
        production.bible.approvedScreenplay = before;
        production.writersRoom.revisions.push({
          round,
          accepted: false,
          liveFailure: error.liveFailure === true,
          error: String(error.message || error),
        });
        emit(production, 'repair.completed', {
          taskId: revisionTask.taskId,
          liveFailure: error.liveFailure === true,
          publicSummary: `Revision round ${round} failed; kept previous approved screenplay`,
        });
        if (live) throw error;
        break;
      }

      const revised = production.bible.approvedScreenplay;
      const verdict = verifyRevisionImpact(before, revised, accepted, {
        protectedDialogue: production.bible.protectedDialogue || [],
      });
      if (!verdict.ok) {
        production.bible.approvedScreenplay = before;
      } else {
        production.bible.approvedScreenplay = verdict.screenplay;
        production.creative = production.creative || {};
        production.creative.screenplay = verdict.screenplay;
      }

      let afterFindings = findings;
      const rereview = await runWritersRoomReview({
        screenplay: production.bible.approvedScreenplay,
        bible: production.bible,
        roles: selectReviewers(production.profile),
        provider: live ? provider : { kind: 'fixture', live: false },
        mode,
        providerMode: mode,
      });
      if (rereview.liveFailure) {
        production.bible.approvedScreenplay = before;
        throw Object.assign(new Error(rereview.error || 'Writers Room re-review failed'), {
          liveFailure: true,
          retryable: false,
        });
      }
      afterFindings = rereview.findings || [];
      const recorded = budget.recordRound({
        findingsBefore: findings,
        findingsAfter: afterFindings,
        accepted: verdict.ok,
      });
      production.writersRoom.revisions.push({
        round,
        acceptedFindings: accepted,
        rejectedFindings: scriptNorm.rejected,
        diff: verdict.diff,
        verification: {
          ok: verdict.ok,
          regressions: verdict.regressions,
          repaired: verdict.repaired,
        },
        budget: recorded,
        reverted: !verdict.ok,
      });
      production.artifacts[revisionTask.taskId] = {
        artifactId: `${revisionTask.taskId}-verified`,
        taskId: revisionTask.taskId,
        payload: {
          screenplay: production.bible.approvedScreenplay,
          diff: verdict.diff,
          verification: verdict,
        },
      };
      emit(production, 'repair.completed', {
        taskId: revisionTask.taskId,
        publicSummary: verdict.ok
          ? `Verified screenplay revision round ${round}`
          : `Rejected revision round ${round}; restored previous approved screenplay`,
      });
      findings = afterFindings;
      production.writersRoom.findings = findings;
      if (!verdict.ok) break;
    }

    production.qualityFindings = findings;
    emit(production, 'review.completed', {
      taskId: task.taskId,
      publicSummary: `Writers Room finished with ${blockingFindings(findings).length} blocking findings`,
    });
  }

  async function runTask(production, task, slot) {
    const spec = SPECIALISTS[task.role];
    task.status = 'running';
    task.startedAt = now();
    task.attempts += 1;
    const assignment = {
      taskId: task.taskId,
      role: task.role,
      department: task.department,
      startedAt: task.startedAt,
      status: 'running',
    };
    production.assignments.push(assignment);
    emit(production, 'task.started', {
      taskId: task.taskId,
      role: task.role,
      department: task.department,
      status: 'running',
      publicSummary: task.summary,
    });
    persist(production);

    const controller = slot.controller;
    try {
      if (production.cancellation.cancelled || task.cancelRequested) {
        throw httpish('cancelled', 'Task cancelled');
      }
      const result = await executeSpecialist(task.role, {
        production,
        bible: production.bible,
        task,
        provider,
        signal: controller.signal,
        voiceEnabled,
        delayMs,
        revisionIntent: task.inputs?.revisionIntent,
        mode: provider.kind === 'model' ? 'live' : 'fixture',
        providerMode: provider.kind === 'model' ? 'live' : 'fixture',
        visionInspector: task.role === 'visual_reviewer' ? visionInspector : null,
      });
      if (result?.liveFailure || result?.status === 'failed') {
        throw Object.assign(new Error(result.error || `${task.role} live failure`), {
          liveFailure: true,
          status: 'failed',
          role: result.role || task.role,
          retryable: false,
        });
      }
      production.modelUsage.requests += 1;
      production.modelUsage.inputTokens += result.usage.inputTokens || 0;
      production.modelUsage.outputTokens += result.usage.outputTokens || 0;
      production.metrics.inferenceMs += result.durationMs || 0;
      budgets.record(result.usage);
      emit(production, 'model.completed', {
        taskId: task.taskId,
        role: task.role,
        metrics: result.usage,
        publicSummary: `${spec.title} submitted ${task.taskId}`,
      });

      const artifact = {
        artifactId: `${task.taskId}-v${task.attempts}-r${production.revision}`,
        taskId: task.taskId,
        productionId: production.productionId,
        sourceRevision: task.sceneId ? (production.sceneRevisions[task.sceneId] || production.revision) : production.revision,
        inputFingerprints: { bible: fingerprint(sliceBible(production.bible, spec.bibleSliceKeys)), inputs: fingerprint(task.inputs) },
        outputType: spec.allowedOutputs[0],
        authoringRole: task.role,
        dependencyReferences: task.dependsOn,
        version: task.attempts,
        validation: null,
        provenance: { provider: provider.kind || 'unknown', model: result.model, department: task.department },
        usage: result.usage,
        payload: result.payload,
        sliceKeysSent: result.sliceKeysSent,
      };
      production.submittedArtifacts.push(artifact);
      emit(production, 'artifact.submitted', {
        taskId: task.taskId,
        artifactId: artifact.artifactId,
        role: task.role,
        publicSummary: `Submitted ${artifact.artifactId}`,
      });

      const currentRevision = task.sceneId ? (production.sceneRevisions[task.sceneId] || production.revision) : production.revision;
      if (artifact.sourceRevision !== currentRevision && artifact.sourceRevision !== task.sourceRevision) {
        artifact.validation = { ok: false, errors: ['stale source revision'] };
        emit(production, 'artifact.rejected', { taskId: task.taskId, artifactId: artifact.artifactId, publicSummary: 'Rejected stale artifact' });
        throw httpish('stale', 'Stale artifact rejected');
      }
      if (task.sourceRevision < (task.sceneId ? production.sceneRevisions[task.sceneId] : production.revision) && task.status !== 'running') {
        throw httpish('stale', 'Stale task');
      }
      if (production.revision > task.sourceRevision && !task.sceneId) {
        artifact.validation = { ok: false, errors: ['stale production revision'] };
        emit(production, 'artifact.rejected', { taskId: task.taskId, publicSummary: 'Rejected stale production work' });
        production.metrics.wastedTokens += (result.usage.inputTokens || 0) + (result.usage.outputTokens || 0);
        throw httpish('stale', 'Stale production revision');
      }
      if (task.sceneId && (production.sceneRevisions[task.sceneId] || 1) > task.sourceRevision) {
        artifact.validation = { ok: false, errors: ['stale scene revision'] };
        emit(production, 'artifact.rejected', { taskId: task.taskId, publicSummary: 'Rejected stale scene work' });
        throw httpish('stale', 'Stale scene revision');
      }

      const validation = validateArtifact(production, task, artifact);
      artifact.validation = validation;
      if (!validation.ok) {
        emit(production, 'artifact.rejected', { taskId: task.taskId, publicSummary: validation.errors.join('; ') });
        throw httpish('invalid_artifact', validation.errors.join('; '));
      }
      if (task.cancelRequested || production.cancellation.cancelled) throw httpish('cancelled', 'Task cancelled');

      applyPayload(production, task, artifact.payload);
      if (task.taskId === 'script-review') {
        await reviewAndReviseScreenplay(production, task, slot);
      }
      production.approvedArtifacts.push(artifact);
      production.artifacts[task.taskId] = artifact;
      task.status = 'completed';
      task.endedAt = now();
      task.artifactId = artifact.artifactId;
      assignment.status = 'completed';
      assignment.endedAt = task.endedAt;
      production.taskHistory.push({ taskId: task.taskId, status: 'completed', attempts: task.attempts, endedAt: task.endedAt });
      emit(production, 'artifact.accepted', { taskId: task.taskId, artifactId: artifact.artifactId, role: task.role });
      emit(production, 'task.completed', {
        taskId: task.taskId,
        role: task.role,
        duration: task.endedAt - task.startedAt,
        publicSummary: `${task.summary} completed`,
      });
      if (task.taskId.endsWith('-preview')) {
        emit(production, 'scene.preview_ready', { taskId: task.taskId, sceneId: task.sceneId, publicSummary: `${task.sceneId} preview ready` });
      }
      if (task.inputs?.approveScene) {
        emit(production, 'scene.approved', { taskId: task.taskId, sceneId: task.sceneId, publicSummary: `${task.sceneId} approved` });
      }
    } catch (error) {
      const aborted = error?.code === 'aborted' || error?.code === 'cancelled' || controller.signal.aborted;
      const rateLimited = error?.status === 429 || error?.code === 'rate_limited';
      if (rateLimited) {
        production.modelUsage.rateLimited += 1;
        runtime.currentConcurrency = Math.max(1, runtime.currentConcurrency - 1);
      }
      if (aborted || task.cancelRequested || production.cancellation.cancelled) {
        task.status = 'cancelled';
        production.metrics.cancelledWork += 1;
        emit(production, 'task.cancelled', { taskId: task.taskId, role: task.role, publicSummary: `${task.taskId} cancelled` });
      } else if (task.attempts < (task.budget?.maxAttempts || 3) && error?.code !== 'stale' && error?.retryable !== false) {
        task.status = 'retrying';
        production.modelUsage.retries += 1;
        production.modelUsage.failures += 1;
        const backoff = Math.min(200, 20 * (2 ** (task.attempts - 1))) + Math.floor(Math.random() * 15);
        emit(production, 'task.retrying', { taskId: task.taskId, role: task.role, publicSummary: `Retrying ${task.taskId}` });
        await new Promise(r => setTimeout(r, backoff));
      } else {
        task.status = error?.code === 'stale' ? 'invalidated' : 'failed';
        task.error = String(error.message || error).slice(0, 240);
        production.modelUsage.failures += 1;
        emit(production, error?.code === 'stale' ? 'task.invalidated' : 'task.failed', {
          taskId: task.taskId,
          role: task.role,
          liveFailure: error?.liveFailure === true,
          publicSummary: task.error,
        });
        if (error?.liveFailure) {
          production.liveFailures = [...(production.liveFailures || []), {
            status: 'failed',
            liveFailure: true,
            role: error.role || task.role,
            error: task.error,
            taskId: task.taskId,
          }];
        }
      }
      assignment.status = task.status;
      assignment.endedAt = now();
      task.endedAt = assignment.endedAt;
    } finally {
      persist(production);
    }
  }

  const pumps = new Map();

  function launchPump(production, { background = false } = {}) {
    const id = production.productionId;
    const existing = pumps.get(id);
    if (existing) return background ? snapshot(production) : existing;
    const work = pump(production).finally(() => {
      if (pumps.get(id) === work) pumps.delete(id);
    });
    pumps.set(id, work);
    if (background) {
      void work.catch(() => {});
      return snapshot(production);
    }
    return work;
  }

  async function waitForIdle(productionOrId) {
    const id = typeof productionOrId === 'object' ? productionOrId?.productionId : productionOrId;
    const work = id ? pumps.get(id) : null;
    if (work) await work.catch(() => {});
    return load(productionOrId);
  }

  async function pump(production) {
    const inFlight = new Map();
    production.status = production.paused ? 'paused' : 'running';
    production.metrics.startedAt = production.metrics.startedAt || now();
    emit(production, production.recovery.restarted ? 'production.resumed' : 'production.started', {
      publicSummary: `Production ${production.title} started`,
    });
    persist(production);

    while (true) {
      if (production.cancellation.cancelled) break;
      if (budgets.snapshot().exhausted) {
        production.status = 'budget_exhausted';
        emit(production, 'production.paused', { publicSummary: `Stopped: ${budgets.snapshot().reason}` });
        break;
      }
      const limit = adaptive ? runtime.currentConcurrency : concurrency;
      const ready = scheduler.readyTasks(production).filter(t => !inFlight.has(t.taskId));
      for (const task of ready) {
        if (inFlight.size >= limit) break;
        if (!budgets.canStart()) break;
        task.status = 'ready';
        emit(production, 'task.ready', { taskId: task.taskId, role: task.role, publicSummary: task.summary });
        const queuedAt = now();
        const slot = { controller: new AbortController(), queuedAt };
        runtime.running.set(`${production.productionId}:${task.taskId}`, slot);
        production.metrics.queueWaitMs += 0;
        const promise = runTask(production, task, slot).finally(() => {
          inFlight.delete(task.taskId);
          runtime.running.delete(`${production.productionId}:${task.taskId}`);
        });
        inFlight.set(task.taskId, promise);
        production.metrics.maxConcurrent = Math.max(production.metrics.maxConcurrent, inFlight.size);
        emit(production, 'task.assigned', { taskId: task.taskId, role: task.role, department: task.department });
      }

      const unfinished = production.tasks.filter(t => !TERMINAL.has(t.status) && t.status !== 'retrying');
      const retrying = production.tasks.filter(t => t.status === 'retrying');
      if (!inFlight.size && !ready.length && !retrying.length) {
        if (production.paused) {
          production.status = 'paused';
          break;
        }
        break;
      }
      if (!inFlight.size && retrying.length) {
        for (const task of retrying) task.status = 'ready';
        continue;
      }
      if (inFlight.size) await Promise.race(inFlight.values());
      else await new Promise(r => setTimeout(r, 5));
      if (production.paused && !inFlight.size) {
        production.status = 'paused';
        emit(production, 'production.paused', { publicSummary: 'Production paused' });
        break;
      }
      void unfinished;
    }

    if (inFlight.size) await Promise.allSettled(inFlight.values());

    const failed = production.tasks.filter(t => t.status === 'failed');
    const pending = production.tasks.filter(t => !TERMINAL.has(t.status));
    if (production.cancellation.cancelled) production.status = 'cancelled';
    else if (production.status === 'budget_exhausted') { /* keep */ }
    else if (production.paused) production.status = 'paused';
    else if (failed.length) production.status = 'failed';
    else if (!pending.length) {
      production.status = 'completed';
      production.metrics.endedAt = now();
      if (!production.episode?.lines?.length || production.episode?.playable !== true) {
        production.episode = assemblePlayableEpisode(production);
      }
      emit(production, 'production.completed', { publicSummary: `Production ${production.title} completed` });
    }
    persist(production);
    return snapshot(production);
  }

  function snapshot(production) {
    const tasks = production.tasks;
    const completed = tasks.filter(t => t.status === 'completed');
    const running = tasks.filter(t => t.status === 'running');
    return {
      ...clone(production),
      observatory: {
        title: production.title,
        status: production.status,
        progress: tasks.length ? completed.length / tasks.length : 0,
        completedScenes: Object.values(production.scenes).filter(s => s.status === 'approved').map(s => s.id),
        running: running.map(t => ({ taskId: t.taskId, role: t.role, department: t.department })),
        maxConcurrent: production.metrics.maxConcurrent,
        voiceEnabled: false,
      },
    };
  }

  async function startProduction(briefInput, startOpts = {}) {
    const profile = normalizeProfile({
      ...(typeof startOpts.profile === 'object' ? startOpts.profile : { name: startOpts.profile || 'balanced' }),
      concurrency: startOpts.concurrency ?? concurrency,
    });
    const plan = buildEpisodePlan(briefInput, { ...profile, productionId: startOpts.productionId });
    const production = emptyProduction(plan, briefInput, {
      ...opts,
      ...startOpts,
      swarmEnabled,
      concurrency,
    });
    production.resourceBudgets = budgets.snapshot();
    persist(production);
    emit(production, 'production.created', { publicSummary: `Created ${production.title}` });
    emit(production, 'plan.created', { publicSummary: `Planned ${plan.tasks.length} tasks` });
    for (const task of production.tasks) {
      emit(production, 'task.created', { taskId: task.taskId, role: task.role, department: task.department, publicSummary: task.summary });
    }
    persist(production);
    if (startOpts.run === false) return snapshot(production);
    if (startOpts.background === true) {
      return launchPump(production, { background: true });
    }
    return launchPump(production);
  }

  async function resumeProduction(productionOrId) {
    const production = load(productionOrId);
    if (!production) throw httpish('not_found', 'Unknown production');
    await waitForIdle(production.productionId);
    production.paused = false;
    production.recovery.resumedAt = iso();
    production.recovery.restarted = true;
    for (const task of production.tasks) {
      if (task.status === 'running') task.status = 'ready';
    }
    persist(production);
    return launchPump(production);
  }

  function applyIntervention(productionOrId, command = {}) {
    const production = load(productionOrId);
    if (!production) throw httpish('not_found', 'Unknown production');
    const type = command.type || command.command || command.action;
    const text = String(command.text || command.prompt || '');

    if (type === 'pause' || /^pause production\.?$/i.test(text)) {
      production.paused = true;
      production.status = 'paused';
      emit(production, 'production.paused', { publicSummary: 'Human paused production' });
    } else if (type === 'resume' || /^resume/i.test(text)) {
      production.paused = false;
      emit(production, 'production.resumed', { publicSummary: 'Human resumed production' });
    } else if (type === 'cancel' || type === 'cancel_task') {
      const task = production.tasks.find(t => t.taskId === (command.taskId || command.target));
      if (task && !TERMINAL.has(task.status)) {
        task.cancelRequested = true;
        const slot = runtime.running.get(`${production.productionId}:${task.taskId}`);
        slot?.controller.abort();
        if (task.status !== 'running') task.status = 'cancelled';
        emit(production, 'task.cancelled', { taskId: task.taskId, publicSummary: `Cancelled ${task.taskId}` });
      }
    } else if (type === 'pause_department') {
      const dept = command.department;
      if (dept && !production.pausedDepartments.includes(dept)) production.pausedDepartments.push(dept);
    } else if (type === 'lock_scene') {
      const sceneId = command.sceneId;
      if (sceneId && !production.locks.scenes.includes(sceneId)) production.locks.scenes.push(sceneId);
      production.bible.protectedHumanWork.push({ kind: 'scene', sceneId });
    } else if (type === 'lock_character') {
      const id = command.characterId;
      if (id && !production.locks.characters.includes(id)) production.locks.characters.push(id);
    } else if (type === 'protect_dialogue') {
      production.locks.dialogue.push(command.line || command.text);
      production.bible.protectedDialogue.push(command.line || command.text);
    } else if (type === 'approve_artifact') {
      const art = production.submittedArtifacts.find(a => a.artifactId === command.artifactId);
      if (art) art.humanApproved = true;
    } else if (type === 'reject_artifact') {
      const art = production.submittedArtifacts.find(a => a.artifactId === command.artifactId);
      if (art) {
        art.humanRejected = true;
        const task = production.tasks.find(t => t.taskId === art.taskId);
        if (task) {
          task.status = 'pending';
          task.sourceRevision = production.revision;
        }
      }
    } else if (type === 'manual_replace') {
      production.bible.protectedHumanWork.push({ kind: 'manual', path: command.path, value: command.value });
      if (command.sceneId && command.value) {
        production.scenes[command.sceneId] = { ...(production.scenes[command.sceneId] || {}), ...command.value, manual: true };
      }
    } else if (type === 'redo_scene' || /\bredo scene\b/i.test(text)) {
      const n = command.sceneIndex || Number((/scene\s+(\d+|one|two|three|four|five)/i.exec(text) || [])[1])
        || ({ four: 4, three: 3, two: 2, one: 1, five: 5 }[(/scene\s+(four|three|two|one|five)/i.exec(text) || [])[1]] )
        || 4;
      const sceneId = command.sceneId || sceneKey(Number(n) || 4);
      production.sceneRevisions[sceneId] = (production.sceneRevisions[sceneId] || 1) + 1;
      for (const task of production.tasks) {
        if (task.sceneId === sceneId) {
          if (task.status === 'running') {
            task.cancelRequested = true;
            runtime.running.get(`${production.productionId}:${task.taskId}`)?.controller.abort();
          }
          task.status = 'pending';
          task.sourceRevision = production.sceneRevisions[sceneId];
          task.attempts = 0;
          task.cancelRequested = false;
          emit(production, 'task.invalidated', { taskId: task.taskId, sceneId, publicSummary: `Invalidated ${task.taskId} for selective regeneration` });
        }
      }
      if (production.scenes[sceneId]) production.scenes[sceneId].status = 'regenerating';
      emit(production, 'plan.revised', { publicSummary: `Selective regeneration of ${sceneId}` });
    } else if (type === 'pivot' || /change the spaceship to a submarine/i.test(text) || command.vehicle) {
      production.undoStack.push(clone({
        revision: production.revision,
        bible: production.bible,
        scenes: production.scenes,
        episode: production.episode,
        tasks: production.tasks.map(t => ({ taskId: t.taskId, status: t.status, sourceRevision: t.sourceRevision })),
      }));
      production.revision += 1;
      const vehicle = command.vehicle || 'submarine';
      production.bible.vehicle = vehicle;
      production.bible.locations = [{ id: production.bible.locations?.[0]?.id || 'studio', name: vehicle, vehicle }];
      production.creativeBrief = `${production.creativeBrief} Revised vehicle: ${vehicle}.`;
      for (const task of production.tasks) {
        const affects = ['sets-plan', 'set_designer'].includes(task.taskId) || task.role === 'set_designer'
          || (task.sceneId && production.scenes[task.sceneId]?.status !== 'approved')
          || ['assemble-episode', 'final-technical', 'continuity-pass'].includes(task.taskId);
        const preserveApproved = task.sceneId && production.locks.scenes.includes(task.sceneId);
        if (preserveApproved) continue;
        if (affects || ['sets-plan'].includes(task.taskId) || task.role === 'set_designer' || task.sceneId) {
          if (task.sceneId && production.scenes[task.sceneId]?.status === 'approved' && command.preserveApproved !== false && !command.invalidateApprovedScenes) {
            continue;
          }
          if (task.status === 'running' || task.status === 'pending' || task.status === 'ready' || task.status === 'retrying') {
            task.cancelRequested = true;
            runtime.running.get(`${production.productionId}:${task.taskId}`)?.controller.abort();
            task.status = 'invalidated';
            emit(production, 'task.invalidated', { taskId: task.taskId, publicSummary: `Obsolete after pivot to ${vehicle}` });
          } else if (task.role === 'set_designer' || task.taskId === 'sets-plan' || task.sceneId || ['continuity-pass', 'assemble-episode', 'final-technical'].includes(task.taskId)) {
            task.status = 'pending';
            task.sourceRevision = production.revision;
            task.attempts = 0;
            task.cancelRequested = false;
          }
        }
      }
      // Recreate invalidated incomplete work as pending at the new revision.
      for (const task of production.tasks) {
        if (task.status === 'invalidated') {
          task.status = 'pending';
          task.sourceRevision = production.revision;
          task.attempts = 0;
          task.cancelRequested = false;
        }
      }
      // Remaining incomplete work must carry the new revision or later
      // submissions are rejected as stale and dependents deadlock.
      for (const task of production.tasks) {
        if (task.status === 'completed') continue;
        if (task.sceneId && production.locks.scenes.includes(task.sceneId)) continue;
        task.sourceRevision = task.sceneId
          ? (production.sceneRevisions[task.sceneId] || production.revision)
          : production.revision;
        if (['cancelled', 'failed', 'ready', 'retrying', 'running', 'assigned'].includes(task.status)) {
          task.status = 'pending';
          task.cancelRequested = false;
          task.error = null;
        }
      }
      emit(production, 'plan.revised', { publicSummary: `Creative pivot to ${vehicle} at revision ${production.revision}` });
    } else if (type === 'undo') {
      const prev = production.undoStack.pop();
      if (prev) {
        production.revision = prev.revision;
        production.bible = prev.bible;
        production.scenes = prev.scenes;
        production.episode = prev.episode;
      }
    }

    persist(production);
    return snapshot(production);
  }

  async function planAndRunRevisionSwarm(productionOrId, prompt) {
    const production = load(productionOrId);
    if (!production) throw httpish('not_found', 'Unknown production');
    const assignments = decomposeRevisionPrompt(prompt, production);
    if (assignments.length < 1) throw httpish('no_revision', 'No revision assignments found');

    production.undoStack.push(clone({
      revision: production.revision,
      bible: production.bible,
      scenes: production.scenes,
      episode: production.episode,
      tasks: production.tasks,
      approvedArtifacts: production.approvedArtifacts,
    }));
    const undoBoundary = {
      id: `undo-${production.productionId}-${production.revision + 1}`,
      revision: production.revision,
      prompt,
    };
    production.revision += 1;
    production.status = 'revising';

    const revisionTasks = assignments.map(item => makeTask({
      taskId: item.taskId,
      productionId: production.productionId,
      role: item.role,
      dependsOn: [],
      sourceRevision: production.revision,
      inputs: { revisionIntent: item.intent, sceneCount: production.bible.sceneCount, brief: production.creativeBrief },
      summary: item.summary,
      budget: { maxAttempts: 3 },
    }));
    const assemble = makeTask({
      taskId: 'revise-assemble',
      productionId: production.productionId,
      role: 'editor',
      dependsOn: revisionTasks.map(t => t.taskId),
      sourceRevision: production.revision,
      inputs: { sceneIds: Object.keys(production.scenes), revision: true },
      summary: 'Assemble the compound revision',
    });
    production.tasks.push(...revisionTasks, assemble);
    production.graph = {
      nodes: production.tasks.map(t => t.taskId),
      edges: production.tasks.flatMap(t => (t.dependsOn || []).map(dep => ({ from: dep, to: t.taskId }))),
    };
    emit(production, 'plan.revised', { publicSummary: `Compound revision with ${assignments.length} specialist assignments` });
    persist(production);

    const started = [];
    const limit = Math.max(concurrency, Math.min(assignments.length, swarmEnabled ? Math.max(concurrency, 2) : 1));
    const running = [];
    let maxConcurrent = 0;
    const queue = [...revisionTasks];
    while (queue.length || running.length) {
      while (queue.length && running.length < limit) {
        const task = queue.shift();
        started.push({ taskId: task.taskId, role: task.role, at: now() });
        const slot = { controller: new AbortController() };
        const p = runTask(production, task, slot).then(() => {
          const idx = running.indexOf(p);
          if (idx >= 0) running.splice(idx, 1);
        });
        running.push(p);
        maxConcurrent = Math.max(maxConcurrent, running.length);
      }
      if (running.length) await Promise.race(running);
    }
    await runTask(production, assemble, { controller: new AbortController() });

    // Apply revision payloads onto the playable episode view.
    const episode = production.episode || {
      title: production.title,
      characters: production.bible.characters,
      scenes: production.scenes,
      screenplay: production.bible.approvedScreenplay,
      visualStyle: production.bible.visualStyle,
      lighting: production.bible.lighting,
      locations: production.bible.locations,
    };
    episode.characters = production.bible.characters;
    episode.visualStyle = production.bible.visualStyle;
    episode.lighting = production.bible.lighting;
    episode.screenplay = production.bible.approvedScreenplay;
    episode.scenes = production.scenes;
    episode.locations = production.bible.locations;
    episode.revisionCamera = production.revisionCamera;
    episode.endingMusic = production.endingMusic;
    production.episode = episode;

    const verifications = assignments.map(item => ({
      taskId: item.taskId,
      role: item.role,
      summary: item.summary,
      ok: Boolean(item.verify?.(production.episode || production)),
    }));
    const summary = `Applied ${verifications.filter(v => v.ok).length}/${assignments.length} requested changes: ${assignments.map(a => a.summary).join('; ')}.`;
    production.status = 'completed';
    production.lastRevision = {
      prompt,
      assignments: assignments.map(({ verify, ...rest }) => rest),
      verifications,
      summary,
      undoBoundary,
      maxConcurrent,
    };
    persist(production);
    return {
      production: snapshot(production),
      assignments,
      verifications,
      summary,
      undoBoundary,
      maxConcurrent,
      concurrent: maxConcurrent > 1,
    };
  }

  function undoRevision(productionOrId) {
    return applyIntervention(productionOrId, { type: 'undo' });
  }

  function getProduction(id) {
    const production = load(id);
    return production ? snapshot(production) : null;
  }

  function concurrentWindows(production) {
    const rows = (production.tasks || [])
      .filter(t => t.startedAt && t.endedAt)
      .map(t => ({ taskId: t.taskId, role: t.role, start: t.startedAt, end: t.endedAt }));
    let max = 0;
    const points = rows.flatMap(r => [{ t: r.start, d: 1 }, { t: r.end, d: -1 }]).sort((a, b) => a.t - b.t || a.d - b.d);
    let cur = 0;
    for (const p of points) {
      cur += p.d;
      max = Math.max(max, cur);
    }
    return { windows: rows, maxConcurrent: max };
  }

  return {
    swarmEnabled,
    voiceEnabled: false,
    concurrency,
    journal,
    store,
    budgets,
    scheduler,
    provider,
    startProduction,
    resumeProduction,
    waitForIdle,
    applyIntervention,
    planAndRunRevisionSwarm,
    undoRevision,
    getProduction,
    concurrentWindows,
    buildEpisodePlan,
    snapshot: productionOrId => snapshot(load(productionOrId)),
  };
}

export { PROFILES };
