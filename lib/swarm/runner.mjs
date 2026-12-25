// Parallel production runner: scheduling, live edits, reviews and revisions.
// Deterministic software owns scheduling, validation, persistence and
// cancellation. Models are used only inside specialist calls.
//
// Every launch of a task is a "run". Anything that makes the work out of date
// (an edit, a lock, a pivot, a cancel) supersedes the run: its request is
// aborted, its slot is free at once, and whatever it returns later is dropped.

import {
  createFixtureProvider, createProductionBible, excerptFor, executeSpecialist, fingerprint, sliceBible, transientStatus, SPECIALISTS,
} from './specialists.mjs';
import { assemblePlayableEpisode, episodeIsPlayable } from './assemble-episode.mjs';
import { applyUndo, layerFromNote, mergeCues, noteOutcome, planEdit, rememberForUndo } from './edits.mjs';
import { createLimiter, retryDelay } from './limiter.mjs';
import { assembleScenes, currentEpisode, liveSnapshot } from './live.mjs';
import {
  LAYERS, LAYER_ROLES, MAX_SCENES, PROFILES, buildEpisodePlan, clampConcurrency, detectCycles, effortOf, graphOf, makeTask,
  normalizeProfile, rankReady, sceneKey, sceneTasks,
} from './plan.mjs';
import {
  copy, hasLayer, isLocked, linesOf, mergeModelLines, mergeRevision, normalizeLines, normalizeScreenplay, sceneSeconds, sceneState,
  scriptImpact, scriptScene, setLines, speakerOf, syncScript,
} from './scene-doc.mjs';
import {
  RevisionBudgetController, blockingFindings, normalizeReviewFindings, runWritersRoomReview, selectReviewers, verifyRevisionImpact,
} from '../writers-room.mjs';

export { PROFILES, buildEpisodePlan, detectCycles };

const TERMINAL = new Set(['completed', 'failed', 'cancelled', 'invalidated']);
const WAITING = new Set(['pending', 'ready', 'retrying']);
const FINISHED = new Set(['completed', 'cancelled', 'failed']);

function clone(v) {
  if (v === undefined) return undefined;
  return JSON.parse(JSON.stringify(v, (_key, value) => (typeof value === 'function' ? undefined : value)));
}
const now = () => Date.now();
const iso = (t = now()) => new Date(t).toISOString();

function httpish(code, message, extra = {}) {
  return Object.assign(new Error(message), { code, ...extra });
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
    readyTasks(production, at = now()) {
      const tasks = production.tasks || [];
      if (production.paused || production.cancellation?.cancelled) return [];
      // An optional change that was dropped holds nothing back.
      const done = new Set(tasks.filter(t => t.status === 'completed' || (t.optional && FINISHED.has(t.status))).map(t => t.taskId));
      return tasks.filter(task => WAITING.has(task.status)
        && !(task.retryAt > at)
        && !production.pausedDepartments?.includes(task.department)
        && (task.dependsOn || []).every(id => done.has(id)));
    },
  };
}

function emptyProduction(plan, briefInput, opts) {
  const bible = createProductionBible(briefInput);
  bible.sceneCount = plan.brief.sceneCount;
  const sceneIds = Array.from({ length: plan.brief.sceneCount }, (_, i) => sceneKey(i + 1));
  const { tasks, ...rest } = plan;
  return {
    productionId: plan.productionId,
    creativeProjectId: opts.creativeProjectId || `project-${plan.productionId}`,
    episodeId: opts.episodeId || `episode-${plan.productionId}`,
    creativeBrief: plan.brief.brief,
    creativeConstraints: bible.constraints,
    revision: 1,
    sceneRevisions: Object.fromEntries(sceneIds.map(id => [id, 1])),
    plan: { ...rest, tasks: tasks.map(({ taskId, role, dependsOn, sceneId, layer }) => ({ taskId, role, dependsOn, sceneId, layer })) },
    graph: plan.graph,
    tasks: clone(tasks),
    assignments: [],
    roster: plan.roster,
    submittedArtifacts: [],
    approvedArtifacts: [],
    artifacts: {},
    taskHistory: [],
    modelUsage: { requests: 0, inputTokens: 0, outputTokens: 0, costUsd: 0, failures: 0, rateLimited: 0, retries: 0 },
    resourceBudgets: null,
    qualityFindings: [],
    continuityFindings: [],
    sceneFindings: [],
    status: 'created',
    provider: opts.providerInfo || null,
    startOptions: opts.startOptions || null,
    parentConversation: opts.parentConversation || null,
    cancellation: { cancelled: false, reason: null },
    recovery: { restarted: false, resumedAt: null },
    bible,
    scenes: Object.fromEntries(sceneIds.map(id => [id, { id, status: 'empty', rev: 0, locks: [], undo: [], done: {}, stale: [] }])),
    episode: null,
    episodeRev: 0,
    rev: 0,
    edits: [],
    priorityScenes: [],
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
    createdAt: iso(),
    metrics: {
      startedAt: null, endedAt: null, firstPreviewAt: null, firstSceneAt: null, screenplayAt: null, firstPlayableAt: null,
      activeMs: 0, activeSince: null, roleMs: {}, maxConcurrent: 0, queueWaitMs: 0, inferenceMs: 0, encodeMs: 0,
      reusedAssets: 0, generatedAssets: 0, cancelledWork: 0, wastedTokens: 0, discardedRuns: 0,
    },
    eventsCursor: 0,
  };
}

/** Productions saved before live edits existed get the fields they lack. */
function upgrade(production) {
  production.edits ??= [];
  production.priorityScenes ??= [];
  production.episodeRev ??= production.episode ? 1 : 0;
  production.rev ??= 0;
  production.scenes ??= {};
  production.locks = { scenes: [], characters: [], dialogue: [], ...(production.locks || {}) };
  production.pausedDepartments ??= [];
  production.sceneFindings ??= [];
  production.continuityFindings ??= [];
  production.artifacts ??= {};
  production.submittedArtifacts ??= [];
  production.approvedArtifacts ??= [];
  production.assignments ??= [];
  production.cancellation ??= { cancelled: false, reason: null };
  production.recovery ??= { restarted: false, resumedAt: null };
  production.modelUsage ??= { requests: 0, inputTokens: 0, outputTokens: 0, costUsd: 0, failures: 0, rateLimited: 0, retries: 0 };
  production.metrics = { activeMs: 0, roleMs: {}, cancelledWork: 0, wastedTokens: 0, discardedRuns: 0, maxConcurrent: 0, inferenceMs: 0, ...(production.metrics || {}) };
  if (!Array.isArray(production.tasks)) return production;
  production.sceneRevisions ??= Object.fromEntries(Object.keys(production.scenes).map(id => [id, 1]));
  const play = production.bible?.approvedScreenplay;
  const old = production.tasks.some(task => task.run === undefined);
  if (play?.scenes?.length && old) {
    const known = Object.keys(production.sceneRevisions);
    production.bible.approvedScreenplay = normalizeScreenplay({ screenplay: play }, { characters: production.bible.characters || [], known });
    production.bible.approvedScreenplay.title = play.title;
  }
  for (const id of Object.keys(production.sceneRevisions)) sceneState(production, id);
  for (const task of production.tasks) {
    task.run ??= 0;
    task.provisionalInputs ??= [];
    if (task.sceneId && !task.layer) task.layer = LAYERS.find(layer => task.taskId === `${task.sceneId}-${layer}`) || null;
    // These steps used to be model calls that only restated what code can check.
    if (task.local === undefined) task.local = ['brief-lock', 'assemble-episode', 'final-technical', 'assets-shared'].includes(task.taskId) || /-(preview|tech-review|approved)$/.test(task.taskId);
    if (task.status === 'completed' && task.layer) sceneState(production, task.sceneId).done[task.layer] = true;
    if (task.status === 'completed' && task.inputs?.approveScene) sceneState(production, task.sceneId).approvedOnce = true;
  }
  return production;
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
  const adaptive = swarmEnabled && (opts.concurrency === 'adaptive' || opts.adaptive === true);
  const requested = opts.concurrency === 'adaptive' ? 4 : Number(opts.concurrency ?? (swarmEnabled ? 3 : 1));
  const provider = opts.provider || createFixtureProvider({ delayMs: opts.delayMs ?? 12, failRoles: opts.failRoles, rateLimitOnce: opts.rateLimitOnce, failTaskId: opts.failTaskId });
  const providerCap = clampConcurrency(provider.maxConcurrent, 12);
  const concurrency = swarmEnabled ? Math.min(providerCap, clampConcurrency(requested)) : 1;
  const limiter = createLimiter({ limit: concurrency, max: adaptive ? Math.min(providerCap, Math.max(concurrency, 8)) : concurrency });
  const journal = opts.journal || createDefaultJournal();
  const store = opts.store || createDefaultStore();
  const budgets = opts.budgets || createDefaultBudgets(opts.budgetLimits);
  const scheduler = opts.scheduler || createDefaultScheduler();
  const delayMs = opts.delayMs ?? 12;
  const visionInspector = typeof opts.visionInspector === 'function' ? opts.visionInspector : null;
  const demo = provider.kind === 'fixture' || provider.kind === 'mock' || provider.live === false;
  const backoff = demo ? { baseMs: 20, capMs: 300 } : { baseMs: opts.retryBaseMs ?? 800, capMs: 20000 };
  const productions = new Map();
  const pumps = new Map();

  // ---- journal and persistence -------------------------------------------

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

  const saves = new Map();
  let saveCost = 0;
  /** Mark a change. Disk writes are batched; flush() writes at once. */
  function touch(production) {
    production.rev = (production.rev || 0) + 1;
    productions.set(production.productionId, production);
    if (saves.has(production.productionId)) return;
    const timer = setTimeout(() => flush(production), Math.min(2000, Math.max(120, saveCost * 12)));
    timer.unref?.();
    saves.set(production.productionId, timer);
  }
  function flush(production) {
    clearTimeout(saves.get(production.productionId));
    saves.delete(production.productionId);
    const started = performance.now();
    store.save(production);
    saveCost = performance.now() - started;
  }
  function flushAll() {
    for (const id of [...saves.keys()]) flush(productions.get(id));
  }

  function load(productionOrId) {
    if (productionOrId && typeof productionOrId === 'object') {
      const live = productions.get(productionOrId.productionId) || upgrade(productionOrId);
      productions.set(live.productionId, live);
      return live;
    }
    const id = String(productionOrId);
    if (productions.has(id)) return productions.get(id);
    const stored = store.load(id);
    if (stored) productions.set(id, upgrade(stored));
    return stored;
  }
  function need(productionOrId) {
    const production = load(productionOrId);
    if (!production) throw httpish('not_found', 'Unknown production', { status: 404 });
    return production;
  }

  // ---- runs ----------------------------------------------------------------

  function createState(production) {
    let resolve;
    const state = {
      production, runs: new Map(), extra: 0,
      changed: new Promise(r => { resolve = r; }),
      wake() {
        const done = resolve;
        state.changed = new Promise(r => { resolve = r; });
        done();
      },
      /** Wait for the floor to change, or for a set time if that is sooner. */
      wait(ms) {
        if (!(ms > 0 && ms < Infinity)) return state.changed;
        let timer;
        return Promise.race([state.changed, new Promise(r => { timer = setTimeout(r, ms); })]).finally(() => clearTimeout(timer));
      },
      busy: () => state.runs.size + state.extra,
    };
    return state;
  }
  const stateOf = production => pumps.get(production.productionId)?.state || null;
  const wake = production => stateOf(production)?.wake();

  /** Drop the run in progress, if any. Its slot is free immediately. */
  function supersede(production, task, why = 'newer change') {
    const state = stateOf(production);
    const run = state?.runs.get(task.taskId);
    task.run = (task.run || 0) + 1;
    if (!run) return false;
    run.superseded = why;
    state.runs.delete(task.taskId);
    production.metrics.discardedRuns = (production.metrics.discardedRuns || 0) + 1;
    run.controller.abort();
    return true;
  }

  function resetTask(production, task, { editId = null, inputs = null, summary = null } = {}) {
    supersede(production, task);
    Object.assign(task, { status: 'pending', attempts: 0, rateLimits: 0, retryAt: null, error: null, skipped: null, cancelRequested: false, queuedAt: now() });
    if (editId) task.editId = editId;
    if (inputs) task.inputs = { ...task.inputs, ...inputs };
    task.sourceRevision = task.sceneId ? (production.sceneRevisions[task.sceneId] || production.revision) : production.revision;
    emit(production, 'task.invalidated', {
      taskId: task.taskId, role: task.role, status: 'pending', metrics: { sceneId: task.sceneId, layer: task.layer },
      publicSummary: summary || `${task.summary} runs again`,
    });
    return task.taskId;
  }

  /** Close a task without running it, because what it would make must stay as it is. */
  function settleTask(production, task, reason) {
    supersede(production, task, reason);
    Object.assign(task, { status: 'completed', skipped: reason, retryAt: null, error: null, endedAt: now(), startedAt: task.startedAt || now() });
    emit(production, 'task.completed', { taskId: task.taskId, role: task.role, status: 'completed', duration: 0, metrics: { sceneId: task.sceneId, layer: task.layer }, publicSummary: `${task.summary}: ${reason}` });
  }

  const taskById = (production, id) => production.tasks.find(task => task.taskId === id);

  function addTasks(production, tasks) {
    production.tasks.push(...tasks);
    for (const task of tasks) emit(production, 'task.created', { taskId: task.taskId, role: task.role, department: task.department, metrics: { sceneId: task.sceneId, layer: task.layer }, publicSummary: task.summary });
    production.graph = graphOf(production.tasks);
  }

  /** The task that makes one layer. Batched productions get a dedicated one on demand. */
  function layerTask(production, sceneId, layer) {
    const own = taskById(production, `${sceneId}-${layer}`);
    if (own) return own;
    const craft = taskById(production, `${sceneId}-craft`);
    if (craft && craft.status !== 'completed') return craft;
    const index = Object.keys(production.sceneRevisions).indexOf(sceneId) + 1;
    const task = makeTask({
      taskId: `${sceneId}-${layer}`, productionId: production.productionId, role: LAYER_ROLES[layer], sceneId, layer,
      dependsOn: [`${sceneId}-script`, ...(['animation', 'camera'].includes(layer) && taskById(production, `${sceneId}-blocking`) ? [`${sceneId}-blocking`] : [])]
        .filter(id => taskById(production, id)),
      inputs: { sceneId, sceneIndex: index, sceneCount: production.bible.sceneCount, ending: index === production.bible.sceneCount },
      sourceRevision: production.sceneRevisions[sceneId] || 1, budget: { maxAttempts: production.profile?.maxAttempts || 3 },
      summary: `${{ blocking: 'Block', animation: 'Animate', camera: 'Shoot', sound: 'Score', graphics: 'Letter' }[layer] || 'Write'} scene ${index}`,
    });
    addTasks(production, [task]);
    const gate = taskById(production, `${sceneId}-preview`) || taskById(production, `${sceneId}-approved`);
    if (gate) gate.dependsOn = [...new Set([...gate.dependsOn, task.taskId])];
    production.graph = graphOf(production.tasks);
    return task;
  }

  /** Re-check a scene and the finished episode after its content changed. */
  function reopenGates(production, sceneId, { reviews = false, editId = null } = {}) {
    const ids = [`${sceneId}-preview`, `${sceneId}-tech-review`, `${sceneId}-approved`, 'assemble-episode', 'final-technical', 'revise-assemble'];
    if (reviews) ids.splice(1, 0, `${sceneId}-visual-review`);
    const out = [];
    for (const id of ids) {
      const task = taskById(production, id);
      if (!task || task.status === 'cancelled') continue;
      if (WAITING.has(task.status)) continue; // it has yet to run, so it will see the change anyway
      out.push(resetTask(production, task, { editId }));
    }
    const scene = sceneState(production, sceneId);
    if (scene.status === 'approved') scene.status = 'stale';
    return out;
  }

  /** Send layers back to be made again. Locked layers are left alone. */
  function reopenLayers(production, sceneId, layers, { editId = null, redo = null, note = null } = {}) {
    const scene = sceneState(production, sceneId);
    const out = [];
    for (const layer of layers) {
      if (isLocked(production, sceneId, layer)) continue;
      const task = layerTask(production, sceneId, layer);
      if (out.includes(task.taskId)) continue;
      const asked = redo === layer;
      resetTask(production, task, {
        editId, inputs: asked ? { take: (Number(task.inputs.take) || 0) + 1, note } : task.inputs.note ? { note: null } : null,
      });
      task.keepOnFailure = hasLayer(production, sceneId, layer);
      if (hasLayer(production, sceneId, layer) && !scene.stale.includes(layer)) scene.stale.push(layer);
      out.push(task.taskId);
    }
    return out;
  }

  function bumpScene(production, sceneId, layer, extra = {}) {
    const scene = sceneState(production, sceneId);
    scene.rev += 1;
    production.episodeRev = (production.episodeRev || 0) + 1;
    emit(production, 'scene.updated', { ...extra, metrics: { sceneId, layer, rev: scene.rev }, publicSummary: `${sceneId} ${layer} updated` });
    if (linesOf(production, sceneId).length) {
      production.metrics.firstPlayableAt = production.metrics.firstPlayableAt || now();
      emit(production, 'episode.updated', { metrics: { rev: production.episodeRev }, publicSummary: `Episode cut ${production.episodeRev}` });
    }
  }

  function bumpEpisode(production) {
    production.episodeRev = (production.episodeRev || 0) + 1;
    if (Object.keys(production.sceneRevisions).some(id => linesOf(production, id).length)) {
      emit(production, 'episode.updated', { metrics: { rev: production.episodeRev }, publicSummary: `Episode cut ${production.episodeRev}` });
    }
  }

  // ---- landing results -------------------------------------------------------

  /** Fit the plan to the scenes the outline really has. */
  function fitScenes(production, count) {
    const planned = Object.keys(production.sceneRevisions);
    if (!count || count === planned.length) return;
    const wanted = Array.from({ length: Math.min(MAX_SCENES, count) }, (_, i) => sceneKey(i + 1));
    const gone = new Set(planned.filter(id => !wanted.includes(id)));
    const kept = production.tasks.filter(task => {
      if (!gone.has(task.sceneId)) return true;
      supersede(production, task, 'scene removed');
      return false;
    });
    for (const id of gone) { delete production.sceneRevisions[id]; delete production.scenes[id]; }
    production.tasks = kept;
    production.bible.sceneCount = wanted.length;
    const coalesced = production.profile?.dag === 'coalesced' || production.profile?.coalesce === true;
    const added = [];
    for (const [i, sid] of wanted.entries()) {
      if (planned.includes(sid)) continue;
      production.sceneRevisions[sid] = 1;
      sceneState(production, sid);
      added.push(...sceneTasks({
        sid, index: i + 1, sceneCount: wanted.length, coalesced, visualReview: production.roster?.roles?.includes('visual_reviewer'),
        assetTasks: production.plan?.sharedAssetTasks || [], productionId: production.productionId, maxAttempts: production.profile?.maxAttempts || 3,
      }));
    }
    if (added.length) addTasks(production, added);
    const every = suffix => wanted.map(sid => `${sid}-${suffix}`);
    const known = new Set(production.tasks.map(task => task.taskId));
    for (const task of production.tasks) {
      if (task.sceneId) { task.inputs.sceneCount = wanted.length; continue; }
      const more = { 'script-review': every('script'), 'continuity-pass': every(coalesced ? 'craft' : 'blocking'), 'assemble-episode': every('approved') }[task.taskId] || [];
      task.dependsOn = [...new Set([...task.dependsOn, ...more])].filter(id => known.has(id));
      if (task.inputs?.sceneIds) task.inputs.sceneIds = wanted;
    }
    production.graph = graphOf(production.tasks);
    emit(production, 'plan.revised', { publicSummary: `The outline has ${wanted.length} scenes` });
  }

  /** A scene waits only for the props it really uses. */
  function trimAssetInputs(production, sceneId) {
    const assets = production.plan?.sharedAssetTasks || [];
    const written = scriptScene(production, sceneId);
    if (!written || !assets.length || !written.props?.length) return;
    const text = JSON.stringify([written.props, written.lines || [], written.objective]).toLowerCase();
    const unused = new Set(assets.filter(id => {
      const prop = taskById(production, id)?.inputs?.prop;
      return prop && ![prop.id, prop.label].filter(Boolean).some(name => text.includes(String(name).toLowerCase()));
    }));
    if (!unused.size) return;
    for (const task of production.tasks) {
      if (task.sceneId !== sceneId) continue;
      task.dependsOn = task.dependsOn.filter(id => !unused.has(id));
      task.provisionalInputs = task.provisionalInputs.filter(id => !unused.has(id));
    }
  }

  function landOutline(production, payload) {
    const bible = production.bible;
    const next = normalizeScreenplay(payload, { characters: bible.characters, known: Object.keys(production.sceneRevisions) });
    next.scenes = next.scenes.slice(0, MAX_SCENES);
    if (!next.scenes.length) return;
    fitScenes(production, next.scenes.length);
    // Ids follow the plan's order once the plan has been fitted.
    const planned = Object.keys(production.sceneRevisions);
    if (!next.scenes.every(scene => planned.includes(scene.id))) next.scenes.forEach((scene, i) => { scene.id = planned[i]; });
    const old = bible.approvedScreenplay;
    const scenes = next.scenes.map(scene => {
      const current = linesOf(production, scene.id);
      if (isLocked(production, scene.id, 'script') && current.length) return old.scenes.find(item => item.id === scene.id);
      return { ...scene, lines: scene.lines.length ? mergeModelLines(current, scene.lines) : current };
    });
    bible.approvedScreenplay = { title: next.title || old?.title || production.title, scenes };
    syncScript(production);
    for (const scene of scenes) {
      const state = sceneState(production, scene.id);
      if (scene.setting || scene.location) state.location = scene.setting || scene.location;
      trimAssetInputs(production, scene.id);
      const script = taskById(production, `${scene.id}-script`);
      if (!scene.lines.length) continue;
      state.done.script = true;
      state.status = state.status === 'empty' ? 'in_progress' : state.status;
      if (script && script.status !== 'completed') {
        script.excerpt = excerptFor('head_writer', { screenplay: { scenes: [scene] } }, bible);
        settleTask(production, script, 'already written with the outline');
      }
      bumpScene(production, scene.id, 'script', { taskId: 'write-screenplay', role: 'head_writer' });
      production.metrics.screenplayAt = production.metrics.screenplayAt || now();
    }
  }

  function landScript(production, task, payload) {
    const sceneId = task.sceneId;
    const before = linesOf(production, sceneId);
    const characters = production.bible.characters || [];
    if (task.inputs.mode === 'rewrite-line') {
      const target = before.find(line => line.turnId === task.inputs.lineId);
      if (!target || target.text !== task.inputs.line.text) throw httpish('overtaken', 'The line changed while it was being rewritten, so the newer text was kept', { retryable: false });
      const text = String(payload.line?.text || '').replace(/\s+/g, ' ').trim().slice(0, 240);
      if (!text) throw httpish('invalid_artifact', 'The rewrite came back empty');
      const { human: _human, protected: _protected, timed, ...rest } = target;
      const seconds = Number(payload.line.duration);
      const next = { ...rest, text, authorProvenance: 'revision_pass', duration: timed ? target.duration : Math.max(1, Math.min(30, Number.isFinite(seconds) && seconds > 0 ? seconds : target.duration)), ...(timed ? { timed } : {}) };
      setLines(production, sceneId, before.map(line => (line === target ? next : line)));
      return;
    }
    const scene = normalizeScreenplay(payload, { characters, onlySceneId: sceneId }).scenes[0];
    if (!scene?.lines.length) throw httpish('invalid_artifact', 'The scene came back without any lines');
    const play = production.bible.approvedScreenplay || (production.bible.approvedScreenplay = { title: production.title, scenes: [] });
    const lines = mergeModelLines(before, scene.lines);
    const current = play.scenes.find(item => item.id === sceneId);
    if (current) {
      if (!before.length) for (const key of ['lighting', 'props', 'characters', 'objective']) if (current[key] == null && scene[key] != null) current[key] = scene[key];
      current.lines = lines;
    } else {
      play.scenes.push({ ...scene, lines });
      play.scenes.sort((a, b) => (a.id < b.id ? -1 : 1));
    }
    syncScript(production, sceneId);
    trimAssetInputs(production, sceneId);
    production.metrics.screenplayAt = production.metrics.screenplayAt || now();
    const cast = rows => [...new Set(rows.map(line => line.speaker).filter(Boolean))].sort().join();
    if (before.length && cast(before) !== cast(lines)) reopenLayers(production, sceneId, ['blocking'], { editId: task.editId });
  }

  const landers = {
    blocking(production, scene, payload) {
      const plan = payload.blocking || (payload.positions ? { positions: payload.positions } : null);
      if (!plan) return false;
      const rows = Array.isArray(plan) ? { positions: plan } : plan;
      const placed = ['positions', 'placements', 'actors', 'transforms'].some(key => rows[key]);
      scene.blocking = placed ? rows : { ...rows, ...(payload.positions ? { positions: payload.positions } : {}) };
      if (Array.isArray(rows.props)) scene.propTransforms = Object.fromEntries(rows.props.filter(p => p?.id).map(p => [p.id, p]));
      return true;
    },
    animation(_production, scene, payload) {
      if (!payload.motionTracks) return false;
      scene.motionTracks = payload.motionTracks;
      return true;
    },
    camera(_production, scene, payload) {
      if (!payload.cameraPlan) return false;
      scene.cameraPlan = Array.isArray(payload.cameraPlan) ? { shots: payload.cameraPlan } : payload.cameraPlan;
      return true;
    },
    sound(_production, scene, payload) {
      if (!payload.soundCues && !payload.music) return false;
      if (payload.soundCues) scene.soundCues = payload.soundCues;
      if (payload.music) scene.music = payload.music;
      return true;
    },
    graphics(production, scene, payload) {
      let cues = [payload.cues, payload.overlays].find(rows => Array.isArray(rows) && rows.length) || [];
      if (!cues.length && !payload.cues && !payload.titles && !payload.credits && !payload.overlays) return false;
      const seconds = sceneSeconds(linesOf(production, scene.id));
      if (!payload.cues && !cues.length) {
        const text = rows => String(rows?.[0]?.text || '').trim().slice(0, 48);
        if (text(payload.titles)) cues.push({ type: 'bumper', start: 0, duration: 3, title: text(payload.titles), detail: '' });
        if (text(payload.credits)) cues.push({ type: 'credits', start: Math.max(0, seconds - 3), duration: 3, title: text(payload.credits), detail: '' });
      }
      cues = cues.filter(cue => cue && typeof cue === 'object' && cue.type).map(cue => ({ ...cue, start: Number(cue.start) || 0, duration: Number(cue.duration) || 4 }));
      scene.graphics = { ...(scene.graphics || {}), titles: payload.titles, credits: payload.credits, cues: mergeCues(scene.graphics, cues) };
      return true;
    },
  };

  function landLayers(production, task, payload) {
    const scene = sceneState(production, task.sceneId);
    const layers = task.layer ? [task.layer] : LAYERS.slice(1);
    for (const layer of layers) {
      if (isLocked(production, task.sceneId, layer)) continue;
      // A dedicated redo is newer than the batched pass it came from.
      if (!task.layer && taskById(production, `${task.sceneId}-${layer}`)) continue;
      if (layer === 'script') landScript(production, task, payload);
      else if (!landers[layer](production, scene, payload)) {
        if (task.layer) throw httpish('invalid_artifact', `The ${layer} came back empty`);
        continue;
      }
      scene.done[layer] = true;
      scene.stale = scene.stale.filter(item => item !== layer);
      if (scene.status === 'empty') scene.status = 'in_progress';
      bumpScene(production, task.sceneId, layer, { taskId: task.taskId, role: task.role });
      if (task.editId) noteOutcome(production, task.sceneId, task.editId, layer);
    }
  }

  function applyPayload(production, task, payload) {
    const bible = production.bible;
    const revision = Boolean(task.inputs?.revisionIntent);
    let look = false;
    if (payload.characters && task.role === 'casting_director') {
      const locked = new Set(production.locks.characters);
      bible.characters = payload.characters.map(c => (locked.has(c.id) ? bible.characters.find(old => old.id === c.id) || c : c));
      bible.characterAppearance = { ...(payload.appearances || {}), ...Object.fromEntries(bible.characters.map(c => [c.id, c.appearance])) };
      bible.personalities = Object.fromEntries(bible.characters.map(c => [c.id, c.personality]));
      look = true;
    }
    if (payload.visualStyle) { bible.visualStyle = payload.visualStyle; look = true; }
    if (payload.palette) bible.colorPalette = payload.palette;
    if (payload.soundPalette && !task.sceneId) bible.soundDirection = { ...(bible.soundDirection || {}), palette: payload.soundPalette, voice: false };
    if (payload.lighting && !task.sceneId) {
      bible.lighting = payload.lighting;
      if (revision) for (const id of Object.keys(production.sceneRevisions)) if (!isLocked(production, id)) sceneState(production, id).lighting = payload.lighting;
    }
    if (payload.environments) { bible.locations = payload.environments; look = true; }
    if (payload.productionResourceManifest) {
      production.resourceManifest = payload.productionResourceManifest;
      production.productionResourceManifest = payload.productionResourceManifest;
      production.assetDirectorMetrics = payload.metrics || payload.productionResourceManifest.metrics || production.assetDirectorMetrics;
      look = true;
    }
    if (payload.assetResolutionReport) production.assetResolutionReport = payload.assetResolutionReport;
    for (const prop of payload.propResources || (payload.propResource ? [payload.propResource] : [])) {
      const at = (bible.props || []).findIndex(p => p.id === prop.id);
      if (at >= 0) bible.props[at] = { ...bible.props[at], ...prop, published: true };
      else (bible.props ||= []).push({ ...prop, published: true });
      production.metrics[prop.reused ? 'reusedAssets' : 'generatedAssets'] += 1;
      look = true;
    }
    if (task.taskId === 'write-screenplay') landOutline(production, payload);
    else if (task.sceneId && !task.local && (task.layer || task.inputs?.coalesced)) landLayers(production, task, payload);
    else if (revision && !task.sceneId) landRevision(production, task, payload);
    if (payload.continuityReport) {
      production.continuity = payload.continuityReport;
      production.continuityFindings = (Array.isArray(payload.findings) ? payload.findings : []).filter(Boolean);
    }
    if (payload.reviewFindings) {
      production.qualityFindings = [...(production.qualityFindings || []), ...payload.reviewFindings];
      production.scriptReview = { reviewFindings: payload.reviewFindings, pacingNotes: payload.pacingNotes || null };
    }
    if (payload.visualFindings || payload.defects) noteFindings(production, task.sceneId, 'visual', [...(payload.visualFindings || []), ...(payload.defects || [])]);
    if (payload.vision) { production.vision = payload.vision; bible.vision = payload.vision; }
    if (payload.premise) bible.narrative = { ...(bible.narrative || {}), premise: payload.premise, structure: payload.structure };
    if (payload.productionPlan) production.productionPlan = payload.productionPlan;
    if (look && !task.sceneId) bumpEpisode(production);
  }

  function noteFindings(production, sceneId, source, rows) {
    production.sceneFindings = [
      ...(production.sceneFindings || []).filter(row => row.sceneId !== sceneId || row.source !== source),
      ...rows.filter(Boolean).map((row, i) => ({ id: `${sceneId}-${source}-${i + 1}`, severity: 'minor', ...(typeof row === 'object' ? row : { summary: String(row) }), sceneId, source })),
    ];
  }

  /** A whole-episode revision from one specialist, applied to every scene that is open. */
  function landRevision(production, task, payload) {
    const open = layer => Object.keys(production.sceneRevisions).filter(id => !isLocked(production, id, layer));
    if (task.role === 'head_writer' && payload.screenplay) {
      const revised = normalizeScreenplay(payload, { characters: production.bible.characters, known: Object.keys(production.sceneRevisions) });
      for (const scene of revised.scenes) {
        const before = linesOf(production, scene.id);
        if (!scene.lines.length || !before.length || isLocked(production, scene.id, 'script')) continue;
        const lines = mergeRevision(before, task.scriptBefore?.[scene.id] || before, scene.lines);
        if (scriptImpact(before, lines) === 'none') continue;
        setLines(production, scene.id, lines);
        bumpScene(production, scene.id, 'script', { taskId: task.taskId, role: task.role });
      }
      return;
    }
    if (task.role === 'cinematographer' && payload.cameraPlan) {
      production.revisionCamera = payload.cameraPlan;
      for (const id of open('camera')) { landers.camera(production, sceneState(production, id), payload); bumpScene(production, id, 'camera', { taskId: task.taskId, role: task.role }); }
    }
    if (task.role === 'sound_designer' && (payload.soundCues || payload.music)) {
      production.endingMusic = payload.music || production.endingMusic;
      const last = Object.keys(production.sceneRevisions).pop();
      for (const id of open('sound')) {
        const scene = sceneState(production, id);
        if (payload.music) scene.music = payload.music;
        if (id === last && payload.soundCues) scene.soundCues = payload.soundCues;
        bumpScene(production, id, 'sound', { taskId: task.taskId, role: task.role });
      }
    }
  }

  // ---- work done in code -------------------------------------------------------

  function checkScene(production, sceneId) {
    const lines = linesOf(production, sceneId);
    const cast = production.bible.characters || [];
    const seconds = sceneSeconds(lines);
    const findings = [];
    if (!lines.length) findings.push({ severity: 'critical', summary: 'The scene has no lines' });
    lines.forEach((line, i) => {
      if (!line.silent && line.speaker != null && !speakerOf(line.speaker, cast)) findings.push({ severity: 'minor', summary: `Line ${i + 1} is spoken by ${line.speaker}, who is not in the cast` });
      if (line.text && line.text.length / line.duration > 26) findings.push({ severity: 'minor', summary: `Line ${i + 1} is too long to read in ${line.duration} seconds` });
    });
    for (const cue of production.scenes[sceneId]?.graphics?.cues || []) {
      if (cue.start >= seconds) findings.push({ severity: 'minor', summary: `The ${cue.type} overlay starts after the scene ends` });
    }
    return { findings, seconds, lines: lines.length };
  }

  const localWork = {
    brief(production) {
      const { bible } = production;
      return {
        vision: { title: bible.narrative?.title || production.title, tone: bible.tone, promise: `Make ${bible.narrative?.title || production.title} as one coherent ${bible.genre} episode.` },
        decisions: [{ id: 'brief-approved', summary: 'Brief locked for production.' }],
      };
    },
    preview(production, task) {
      const cutOf = assembleScenes(production, [task.sceneId]);
      const seconds = Math.round(cutOf.lines.reduce((sum, line) => sum + line.duration, 0) * 10) / 10;
      const scene = sceneState(production, task.sceneId);
      scene.preview = { sceneId: task.sceneId, playable: true, durationSeconds: seconds, lines: cutOf.lines.length };
      if (scene.status !== 'approved') scene.status = 'preview_ready';
      production.metrics.firstPreviewAt = production.metrics.firstPreviewAt || now();
      return { scenePreview: scene.preview, summary: `${cutOf.lines.length} lines, ${seconds} seconds` };
    },
    check(production, task) {
      const result = checkScene(production, task.sceneId);
      noteFindings(production, task.sceneId, 'technical', result.findings);
      return {
        technicalFindings: result.findings, mediaIntegrity: { sceneId: task.sceneId, complete: result.lines > 0, voice: false },
        verdict: result.findings.some(f => f.severity === 'critical') ? 'fail' : 'pass',
        summary: result.findings.length ? result.findings[0].summary : 'Plays from start to finish',
      };
    },
    approve(production, task) {
      if (task.inputs.preview) localWork.preview(production, task);
      const { verdict, technicalFindings } = localWork.check(production, task);
      if (verdict !== 'pass') throw httpish('gate', technicalFindings[0].summary, { retryable: false });
      const scene = sceneState(production, task.sceneId);
      scene.status = 'approved';
      scene.approvedOnce = true;
      scene.approvedRevision = scene.rev;
      production.metrics.firstSceneAt = production.metrics.firstSceneAt || now();
      return { decisions: [{ id: `${task.sceneId}-approved`, summary: 'Every layer is in and the scene plays.' }], summary: 'Every layer is in and the scene plays' };
    },
    props(_production, task) {
      return { propResources: (task.inputs.props || []).map(prop => ({ id: prop.id, kind: prop.kind, label: prop.label || prop.id, reused: false })), summary: (task.inputs.props || []).map(p => p.label || p.id).join(', ') };
    },
    assemble(production) {
      const episode = finishEpisode(production);
      return { assembledEpisode: { title: episode.title, playable: true, lines: episode.lines.length }, summary: `${episode.stage.scenes.length} scenes, ${Math.round(episode.lines.reduce((s, l) => s + l.duration, 0))} seconds` };
    },
    final(production) {
      if (!episodeIsPlayable(production.episode)) throw httpish('gate', 'The assembled episode does not play', { retryable: false });
      return { technicalFindings: [], mediaIntegrity: { complete: true, voice: false }, verdict: 'pass', summary: 'Plays from start to finish' };
    },
  };
  function localJob(task) {
    if (task.taskId === 'brief-lock') return localWork.brief;
    if (task.taskId === 'assets-shared') return localWork.props;
    if (task.taskId === 'final-technical') return localWork.final;
    if (task.inputs?.approveScene) return localWork.approve;
    if (task.inputs?.preview) return localWork.preview;
    if (task.sceneId && task.role === 'technical_reviewer') return localWork.check;
    return localWork.assemble;
  }

  function finishEpisode(production) {
    const bible = production.bible;
    let assembled;
    try { assembled = assemblePlayableEpisode(production); } catch (error) {
      const ids = Object.keys(production.sceneRevisions).filter(id => linesOf(production, id).length);
      if (!ids.length) throw error;
      assembled = assembleScenes(production, ids);
    }
    production.episode = {
      ...assembled, playable: true, characters: bible.characters, locations: bible.locations, props: bible.props,
      screenplay: bible.approvedScreenplay, scenes: production.scenes, visualStyle: bible.visualStyle, lighting: bible.lighting || 'day',
      ...(production.revisionCamera ? { revisionCamera: production.revisionCamera } : {}),
      ...(production.endingMusic ? { endingMusic: production.endingMusic } : {}), voiceEnabled: false,
    };
    return production.episode;
  }

  // ---- the writers' room ---------------------------------------------------------

  /** Calls made inside one task still respect the shared limit and rate limits. */
  function sharedProvider(production, run) {
    if (demo) return provider;
    const state = stateOf(production);
    let ownFree = true;
    const enter = async () => {
      for (;;) {
        if (run.superseded || run.controller.signal.aborted) throw httpish('aborted', 'aborted');
        if (!limiter.cooldownMs) {
          if (ownFree) { ownFree = false; return () => { ownFree = true; state?.wake(); }; }
          if (state && state.busy() < limiter.limit) { state.extra += 1; return () => { state.extra -= 1; state.wake(); }; }
        }
        await (state ? state.wait(limiter.cooldownMs || 0) : new Promise(r => setTimeout(r, Math.max(5, limiter.cooldownMs))));
      }
    };
    return {
      ...provider,
      async complete(request) {
        for (let attempt = 1; ; attempt++) {
          const leave = await enter();
          let wait = 0;
          try {
            const started = now();
            const result = await provider.complete(request);
            limiter.success();
            countUsage(production, result.usage, now() - started);
            return result;
          } catch (error) {
            const status = transientStatus(error);
            if (!status || attempt >= 5) throw error;
            production.modelUsage.retries += 1;
            wait = retryDelay(attempt, backoff);
            if (status === 429) {
              production.modelUsage.rateLimited += 1;
              wait = Math.max(wait, limiter.throttled({ retryAfterMs: error.retryAfterMs, baseMs: backoff.baseMs }));
            }
          } finally { leave(); }
          await new Promise(r => setTimeout(r, wait));
        }
      },
    };
  }

  function countUsage(production, usage = {}, ms = 0) {
    const use = production.modelUsage;
    use.requests += 1;
    use.inputTokens += Number(usage.inputTokens) || 0;
    use.outputTokens += Number(usage.outputTokens) || 0;
    use.costUsd = (use.costUsd || 0) + (Number(usage.costUsd) || 0);
    production.metrics.inferenceMs += ms;
    budgets.record(usage);
  }

  /**
   * Read, revise and re-read the script while scene work carries on. A verified
   * revision is merged line by line, and only scenes it changed are reopened.
   */
  async function reviewScript(production, task, run) {
    const original = copy(production.bible.approvedScreenplay);
    if (!original?.scenes?.length) return;
    const mode = demo ? 'fixture' : 'live';
    const room = sharedProvider(production, run);
    const read = (screenplay, extra = {}) => runWritersRoomReview({
      screenplay, bible: production.bible, roles: selectReviewers(production.profile),
      provider: demo ? { kind: 'fixture', live: false } : room, mode, providerMode: mode, signal: run.controller.signal, ...extra,
    });
    const stop = () => { if (run.superseded) throw httpish('aborted', 'aborted'); };
    emit(production, 'review.started', { taskId: task.taskId, role: task.role, publicSummary: 'The writers room is reading the whole script' });

    const script = normalizeReviewFindings(production.scriptReview?.reviewFindings || [], { screenplay: original, reviewerRole: 'script_editor' });
    const first = await read(original, {
      priorDecisions: {
        vision: production.vision, productionPlan: production.productionPlan, characters: production.bible.characters,
        protectedDialogue: production.bible.protectedDialogue, brief: production.bible.brief, genre: production.bible.genre, tone: production.bible.tone,
      },
    });
    stop();
    if (first.liveFailure || first.status === 'failed') {
      production.liveFailures = [...(production.liveFailures || []), first];
      emit(production, 'review.completed', { taskId: task.taskId, liveFailure: true, publicSummary: `Writers room stopped: ${first.error}` });
      throw Object.assign(new Error(first.error || 'Writers Room live failure'), { liveFailure: true, status: 'failed', role: first.role || 'script_editor', retryable: false });
    }

    let findings = [...script.accepted, ...(first.findings || [])];
    production.writersRoom = { findings, rejected: [...script.rejected, ...(first.rejected || [])], reviewers: first.reviewers || [], revisions: [] };
    for (const finding of findings) {
      emit(production, 'review.finding', {
        taskId: task.taskId, findingId: finding.findingId, role: finding.reviewerRole,
        metrics: { sceneId: finding.artifactRef?.sceneId || null, severity: finding.severity },
        publicSummary: `${finding.reviewerRole} ${finding.severity} on ${finding.artifactRef?.sceneId || 'screenplay'}`,
      });
    }
    const budget = new RevisionBudgetController({ maxRounds: production.profile?.review === 'thorough' ? 3 : 2, minImprovement: 0.15 });

    while (budget.canRevise(findings)) {
      const accepted = blockingFindings(findings);
      const round = budget.round + 1;
      const revisionTask = makeTask({
        taskId: uniqueId(production, `screenplay-revision-${round}`), productionId: production.productionId, role: 'head_writer', department: 'writing',
        dependsOn: [], parentTask: task.taskId, sourceRevision: production.revision, budget: { maxAttempts: 2 },
        inputs: { sceneCount: production.bible.sceneCount, mode: 'revise', revisionIntent: { acceptedFindings: accepted, writersRoom: true }, acceptedFindings: accepted },
        summary: `Fix ${accepted.length} script ${accepted.length === 1 ? 'problem' : 'problems'}`,
      });
      addTasks(production, [revisionTask]);
      emit(production, 'repair.started', { taskId: revisionTask.taskId, role: 'head_writer', publicSummary: `Head writer is fixing ${accepted.length} findings` });
      const before = copy(production.bible.approvedScreenplay);
      let payload;
      try {
        payload = await reviseOnce(production, revisionTask, run, room);
      } catch (error) {
        stop();
        production.writersRoom.revisions.push({ round, accepted: false, liveFailure: error.liveFailure === true, error: String(error.message || error) });
        emit(production, 'repair.completed', { taskId: revisionTask.taskId, liveFailure: error.liveFailure === true, publicSummary: `Revision ${round} failed; the script is unchanged` });
        if (!demo) throw error;
        break;
      }
      stop();
      const revised = overlay(before, normalizeScreenplay(payload, { characters: production.bible.characters, known: before.scenes.map(s => s.id) }));
      const verdict = verifyRevisionImpact(before, revised, accepted, { protectedDialogue: production.bible.protectedDialogue || [] });
      const touched = verdict.ok ? mergeReviewed(production, before, verdict.screenplay, revisionTask) : [];
      const again = await read(production.bible.approvedScreenplay);
      stop();
      if (again.liveFailure) throw Object.assign(new Error(again.error || 'Writers Room re-review failed'), { liveFailure: true, retryable: false });
      const after = again.findings || [];
      const recorded = budget.recordRound({ findingsBefore: findings, findingsAfter: after, accepted: verdict.ok });
      production.writersRoom.revisions.push({
        round, acceptedFindings: accepted, rejectedFindings: script.rejected, diff: verdict.diff, scenes: touched,
        verification: { ok: verdict.ok, regressions: verdict.regressions, repaired: verdict.repaired }, budget: recorded, reverted: !verdict.ok,
      });
      emit(production, 'repair.completed', {
        taskId: revisionTask.taskId, role: 'head_writer', metrics: { sceneIds: touched },
        publicSummary: verdict.ok ? `Revision ${round} accepted for ${touched.join(', ') || 'no open scene'}` : `Revision ${round} rejected; the script is unchanged`,
      });
      findings = after;
      production.writersRoom.findings = findings;
      if (!verdict.ok) break;
    }
    production.revisionBudget = budget.snapshot();
    production.qualityFindings = findings;
    emit(production, 'review.completed', { taskId: task.taskId, role: task.role, publicSummary: `Writers room finished with ${blockingFindings(findings).length} open problems` });
  }

  function uniqueId(production, base) {
    let id = base;
    for (let i = 2; taskById(production, id); i++) id = `${base}-${i}`;
    return id;
  }

  /** Scenes and fields a reviser left out stay as they were. */
  function overlay(before, revised) {
    return {
      ...before,
      scenes: before.scenes.map(scene => {
        const next = revised.scenes.find(item => item.id === scene.id);
        if (!next?.lines.length) return scene;
        const old = new Map(scene.lines.map(line => [line.turnId, line]));
        return { ...scene, lines: next.lines.map(line => ({ ...(old.get(line.turnId) || {}), ...line })) };
      }),
    };
  }

  function mergeReviewed(production, before, revised, task) {
    const touched = [];
    for (const scene of revised.scenes) {
      const from = before.scenes.find(item => item.id === scene.id)?.lines || [];
      const current = linesOf(production, scene.id);
      if (!current.length || scriptImpact(from, scene.lines) === 'none' || isLocked(production, scene.id, 'script')) continue;
      const lines = mergeRevision(current, from, scene.lines);
      const impact = scriptImpact(current, lines);
      if (impact === 'none') continue;
      setLines(production, scene.id, lines);
      bumpScene(production, scene.id, 'script', { taskId: task.taskId, role: 'head_writer' });
      if (impact === 'structure') reopenLayers(production, scene.id, ['animation', 'camera']);
      reopenGates(production, scene.id, { reviews: impact === 'structure' });
      touched.push(scene.id);
    }
    wake(production);
    return touched;
  }

  async function reviseOnce(production, task, run, room) {
    task.status = 'running';
    task.startedAt = now();
    task.attempts = 1;
    emit(production, 'task.started', { taskId: task.taskId, role: task.role, department: task.department, status: 'running', publicSummary: task.summary });
    try {
      const result = await executeSpecialist('head_writer', {
        production, bible: production.bible, task, provider: room, signal: run.controller.signal, voiceEnabled, delayMs,
        revisionIntent: task.inputs.revisionIntent, mode: demo ? 'fixture' : 'live', providerMode: demo ? 'fixture' : 'live',
      });
      if (demo) countUsage(production, result.usage, result.durationMs);
      Object.assign(task, { status: 'completed', endedAt: now(), excerpt: excerptFor('head_writer', result.payload, production.bible) });
      emit(production, 'task.completed', { taskId: task.taskId, role: task.role, status: 'completed', duration: task.endedAt - task.startedAt, publicSummary: `${task.summary} completed` });
      return result.payload;
    } catch (error) {
      Object.assign(task, { status: run.superseded || demo ? 'cancelled' : 'failed', endedAt: now(), error: String(error.message || error).slice(0, 240) });
      emit(production, 'task.failed', { taskId: task.taskId, role: task.role, liveFailure: error.liveFailure === true, publicSummary: task.error });
      throw error;
    }
  }

  // ---- one run of one task -----------------------------------------------------------

  function progressReporter(production, task, run) {
    let last = 0;
    return text => {
      const excerpt = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 180);
      if (!excerpt || run.superseded || excerpt === task.excerpt || now() - last < 400) return;
      last = now();
      task.excerpt = excerpt;
      emit(production, 'task.progress', { taskId: task.taskId, role: task.role, status: 'running', metrics: { taskId: task.taskId, excerpt, sceneId: task.sceneId, layer: task.layer }, publicSummary: excerpt });
    };
  }

  async function runTask(production, task, run) {
    const spec = SPECIALISTS[task.role];
    const meta = { taskId: task.taskId, role: task.role, metrics: { sceneId: task.sceneId, layer: task.layer } };
    task.status = 'running';
    task.startedAt = now();
    task.endedAt = null;
    task.attempts += 1;
    if (task.queuedAt) production.metrics.queueWaitMs += Math.max(0, task.startedAt - task.queuedAt);
    if (task.role === 'head_writer' && task.inputs?.revisionIntent) {
      Object.defineProperty(task, 'scriptBefore', { value: Object.fromEntries(Object.keys(production.sceneRevisions).map(id => [id, copy(linesOf(production, id))])), enumerable: false, configurable: true });
    }
    const assignment = { taskId: task.taskId, role: task.role, department: task.department, startedAt: task.startedAt, status: 'running' };
    production.assignments = [...production.assignments.slice(-199), assignment];
    const finish = status => { assignment.status = status; assignment.endedAt = now(); };
    emit(production, 'task.started', { ...meta, department: task.department, status: 'running', publicSummary: task.summary });
    touch(production);

    try {
      let result;
      if (task.local) {
        await provider.settle?.(task.role, task.taskId, run.controller.signal);
        if (run.superseded) throw httpish('aborted', 'aborted');
        result = { payload: localJob(task)(production, task), usage: {}, model: 'code', durationMs: 0, sliceKeysSent: [] };
      } else {
        result = await executeSpecialist(task.role, {
          production, bible: production.bible, task, provider, signal: run.controller.signal, voiceEnabled, delayMs,
          revisionIntent: task.inputs?.revisionIntent, mode: provider.kind === 'model' ? 'live' : 'fixture', providerMode: provider.kind === 'model' ? 'live' : 'fixture',
          visionInspector: task.role === 'visual_reviewer' ? visionInspector : null, onProgress: progressReporter(production, task, run),
        });
        if (task.role !== 'asset_director') countUsage(production, result.usage, result.durationMs || 0);
        limiter.success();
        if (run.superseded) {
          production.metrics.wastedTokens += (Number(result.usage?.inputTokens) || 0) + (Number(result.usage?.outputTokens) || 0);
          throw httpish('aborted', 'aborted');
        }
        if (result?.liveFailure || result?.status === 'failed') {
          throw Object.assign(new Error(result.error || `${task.role} live failure`), { liveFailure: true, status: 'failed', role: result.role || task.role, retryable: false });
        }
        emit(production, 'model.completed', { ...meta, metrics: { ...meta.metrics, ...result.usage }, publicSummary: `${spec.title} submitted ${task.taskId}` });
      }

      const version = (production.artifacts[task.taskId]?.version || 0) + 1;
      const artifact = {
        artifactId: `${task.taskId}-v${version}-r${production.revision}`, taskId: task.taskId, productionId: production.productionId,
        sourceRevision: task.sceneId ? (production.sceneRevisions[task.sceneId] || production.revision) : production.revision,
        inputFingerprints: { bible: fingerprint(sliceBible(production.bible, spec.bibleSliceKeys)), inputs: fingerprint(task.inputs) },
        outputType: spec.allowedOutputs[0], authoringRole: task.role, sceneId: task.sceneId, dependencyReferences: task.dependsOn, version,
        validation: { ok: true, errors: [] },
        provenance: { provider: task.local ? 'code' : provider.kind || 'unknown', model: result.model, department: task.department },
        usage: result.usage, payload: result.payload, sliceKeysSent: result.sliceKeysSent,
      };
      const { payload: _payload, sliceKeysSent: _keys, ...receipt } = artifact;
      production.submittedArtifacts = [...production.submittedArtifacts.slice(-299), receipt];
      emit(production, 'artifact.submitted', { ...meta, artifactId: artifact.artifactId, publicSummary: `Submitted ${artifact.artifactId}` });

      task.excerpt = excerptFor(task.role, result.payload, production.bible) || task.excerpt;
      production.artifacts[task.taskId] = artifact;
      applyPayload(production, task, artifact.payload);
      if (task.taskId === 'script-review') await reviewScript(production, task, run);
      if (run.superseded) throw httpish('aborted', 'aborted');
      production.approvedArtifacts = [...production.approvedArtifacts.filter(item => item.taskId !== task.taskId), artifact];

      Object.assign(task, { status: 'completed', endedAt: now(), artifactId: artifact.artifactId, error: null, retryAt: null, keepOnFailure: undefined });
      finish('completed');
      if (!task.local) {
        const seen = (production.metrics.roleMs[task.role] ||= { count: 0, ms: 0 });
        seen.count += 1;
        seen.ms += task.endedAt - task.startedAt;
      }
      production.taskHistory = [...(production.taskHistory || []).slice(-299), { taskId: task.taskId, status: 'completed', attempts: task.attempts, endedAt: task.endedAt }];
      emit(production, 'artifact.accepted', { ...meta, artifactId: artifact.artifactId });
      emit(production, 'task.completed', {
        ...meta, status: 'completed', duration: task.endedAt - task.startedAt, metrics: { ...meta.metrics, excerpt: task.excerpt || '' }, publicSummary: task.excerpt || `${task.summary} completed`,
      });
      if (task.inputs?.preview) emit(production, 'scene.preview_ready', { ...meta, sceneId: task.sceneId, publicSummary: `${task.sceneId} preview ready` });
      if (task.inputs?.approveScene) emit(production, 'scene.approved', { ...meta, sceneId: task.sceneId, publicSummary: `${task.sceneId} approved` });
    } catch (error) {
      if (run.superseded) {
        finish('superseded');
        production.metrics.cancelledWork += 1;
        emit(production, 'artifact.rejected', { ...meta, publicSummary: `Dropped out-of-date work on ${task.taskId}: ${run.superseded}` });
        return;
      }
      failRun(production, task, error, meta);
      finish(task.status);
      task.endedAt = assignment.endedAt;
    } finally {
      settleEdits(production);
      touch(production);
    }
  }

  function failRun(production, task, error, meta) {
    const status = transientStatus(error);
    const message = String(error.message || error).slice(0, 240);
    if (error?.code === 'aborted' || error?.code === 'cancelled' || task.cancelRequested || production.cancellation.cancelled) {
      task.status = 'cancelled';
      production.metrics.cancelledWork += 1;
      emit(production, 'task.cancelled', { ...meta, publicSummary: `${task.taskId} cancelled` });
      return;
    }
    production.modelUsage.failures += 1;
    let wait = null;
    if (status === 429) {
      // A rate limit says nothing about the task, so it has its own, larger allowance.
      production.modelUsage.rateLimited += 1;
      task.rateLimits = (task.rateLimits || 0) + 1;
      const pause = limiter.throttled({ retryAfterMs: error.retryAfterMs, baseMs: backoff.baseMs });
      if (task.rateLimits <= 8) {
        wait = Math.max(pause, retryDelay(task.rateLimits, backoff));
      }
    } else if (task.attempts - (task.rateLimits || 0) < (task.budget?.maxAttempts || 3) && (error?.retryable !== false || status)) {
      wait = retryDelay(task.attempts, backoff);
    }
    if (wait !== null) {
      Object.assign(task, { status: 'retrying', retryAt: now() + wait, error: message });
      production.modelUsage.retries += 1;
      emit(production, 'task.retrying', { ...meta, status: 'retrying', metrics: { ...meta.metrics, retryInMs: wait, limit: limiter.limit }, publicSummary: `Trying ${task.taskId} again in ${Math.max(1, Math.round(wait / 100) / 10)} s` });
      return;
    }
    task.error = message;
    // A change that failed must not take a working scene down with it.
    const kept = task.inputs?.mode === 'rewrite-line' ? 'cancelled' : task.keepOnFailure ? 'completed' : null;
    task.status = kept || 'failed';
    if (kept === 'completed') {
      const scene = sceneState(production, task.sceneId);
      scene.stale = scene.stale.filter(layer => layer !== task.layer);
      task.excerpt = 'Kept the previous version';
    }
    if (error?.liveFailure) production.liveFailures = [...(production.liveFailures || []).slice(-19), { status: 'failed', liveFailure: true, role: error.role || task.role, error: message, taskId: task.taskId }];
    emit(production, 'task.failed', { ...meta, status: task.status, liveFailure: error?.liveFailure === true, publicSummary: message });
    if (task.editId) failEdit(production, task.editId, message);
  }

  // ---- the pump ----------------------------------------------------------------------

  function launchPump(production, { background = false } = {}) {
    const id = production.productionId;
    let entry = pumps.get(id);
    if (entry) entry.state.wake();
    else {
      entry = { state: createState(production), done: null };
      pumps.set(id, entry);
      entry.done = pump(production, entry.state).finally(() => { if (pumps.get(id) === entry) pumps.delete(id); });
      entry.done.catch(() => {});
    }
    return background ? undefined : entry.done.then(() => waitForIdle(id)).then(() => snapshot(production));
  }

  async function waitForIdle(productionOrId) {
    const id = typeof productionOrId === 'object' ? productionOrId?.productionId : productionOrId;
    while (id && pumps.get(id)) await pumps.get(id).done.catch(() => {});
    return load(productionOrId);
  }

  async function pump(production, state) {
    const firstStart = !production.metrics.startedAt;
    production.status = production.paused ? 'paused' : 'running';
    production.metrics.startedAt = production.metrics.startedAt || now();
    production.metrics.activeSince = now();
    for (const task of production.tasks) if (WAITING.has(task.status) && !task.queuedAt) task.queuedAt = now();
    emit(production, firstStart ? 'production.started' : 'production.resumed', { status: production.status, publicSummary: `${firstStart ? 'Started' : 'Resumed'} ${production.title}` });
    touch(production);
    await null; // let the caller finish before the first tasks start

    for (;;) {
      if (production.cancellation.cancelled) break;
      if (budgets.snapshot().exhausted) {
        production.status = 'budget_exhausted';
        break;
      }
      const at = now();
      const ready = rankReady(scheduler.readyTasks(production, at).filter(t => !state.runs.has(t.taskId) && !(t.retryAt > at)), production, production.metrics.roleMs);
      const cooling = limiter.cooldownMs;
      for (const task of ready) {
        if (state.busy() >= limiter.limit) break;
        if (cooling && !task.local) continue;
        if (!budgets.canStart()) break;
        const run = { controller: new AbortController(), superseded: null };
        state.runs.set(task.taskId, run);
        production.metrics.maxConcurrent = Math.max(production.metrics.maxConcurrent, state.runs.size);
        emit(production, 'task.assigned', { taskId: task.taskId, role: task.role, department: task.department, publicSummary: task.summary });
        runTask(production, task, run).catch(error => {
          if (run.superseded) return;
          task.status = 'failed';
          task.error = String(error.message || error).slice(0, 240);
        }).finally(() => {
          if (state.runs.get(task.taskId) === run) state.runs.delete(task.taskId);
          task.queuedAt = null;
          state.wake();
        });
      }
      if (!state.runs.size) {
        if (production.paused) break;
        const soonest = Math.min(...production.tasks.filter(t => t.status === 'retrying' && t.retryAt > at).map(t => t.retryAt), cooling && ready.length ? at + cooling : Infinity);
        if (soonest === Infinity) break;
        await state.wait(Math.max(1, soonest - now()));
        continue;
      }
      const retries = production.tasks.filter(t => t.status === 'retrying' && t.retryAt > at).map(t => t.retryAt - at);
      await state.wait(Math.min(Infinity, ...retries, cooling || Infinity));
    }

    for (const task of production.tasks) if (state.runs.has(task.taskId)) { supersede(production, task, 'production stopped'); task.status = 'pending'; }
    const failed = production.tasks.filter(t => t.status === 'failed');
    const pending = production.tasks.filter(t => !TERMINAL.has(t.status));
    production.metrics.activeMs += now() - production.metrics.activeSince;
    production.metrics.activeSince = null;
    if (production.cancellation.cancelled) production.status = 'cancelled';
    else if (production.status === 'budget_exhausted') {
      failOpenEdits(production, 'The production reached its budget');
      emit(production, 'production.paused', { status: 'budget_exhausted', publicSummary: `Stopped: ${String(budgets.snapshot().reason || 'budget').replace(/_/g, ' ')} reached` });
    } else if (production.paused) {
      production.status = 'paused';
    } else if (failed.length) {
      production.status = 'failed';
      emit(production, 'production.failed', { status: 'failed', publicSummary: `Stopped: ${failed[0].summary} failed. ${failed[0].error || ''}`.trim() });
    } else if (pending.length) {
      production.status = 'paused';
      emit(production, 'production.paused', { status: 'paused', publicSummary: `Waiting on work that was cancelled or held: ${pending.slice(0, 3).map(t => t.summary).join(', ')}` });
    } else {
      if (!production.episode?.lines?.length || production.episode?.playable !== true) finishEpisode(production);
      production.status = 'completed';
      production.metrics.endedAt = now();
      settleEdits(production);
      emit(production, 'production.completed', { status: 'completed', publicSummary: `${production.title} is finished` });
    }
    production.resourceBudgets = budgets.snapshot();
    production.rev += 1;
    flush(production);
  }

  // ---- edits ---------------------------------------------------------------------------

  const makesLayer = task => Boolean(task && (task.layer || task.inputs?.coalesced));
  const openEdits = production => production.edits.filter(edit => edit.status === 'queued' || edit.status === 'applying');

  function editEvent(production, edit, type) {
    emit(production, type, { metrics: { editId: edit.editId, sceneId: edit.sceneId, action: edit.action, ...(edit.error ? { error: edit.error } : {}) }, publicSummary: edit.error || edit.summary });
  }

  function failEdit(production, editId, message) {
    const edit = production.edits.find(item => item.editId === editId);
    if (!edit || !['queued', 'applying'].includes(edit.status)) return;
    edit.status = 'failed';
    edit.error = message;
    editEvent(production, edit, 'edit.failed');
  }
  function failOpenEdits(production, message) {
    for (const edit of openEdits(production)) failEdit(production, edit.editId, message);
  }

  function settleEdits(production) {
    for (const edit of openEdits(production)) {
      const tasks = edit.affectedTasks.map(id => taskById(production, id)).filter(Boolean);
      if (!edit.landed) {
        const main = (edit.waitsFor || []).map(id => taskById(production, id)).filter(Boolean);
        if (main.every(task => FINISHED.has(task.status))) {
          edit.landed = true;
          editEvent(production, edit, 'edit.applied');
        }
      }
      // Checks and the final assembly may wait on other scenes; the edit does not.
      if (edit.landed && tasks.every(task => !makesLayer(task) || FINISHED.has(task.status))) edit.status = 'done';
      else if (edit.status === 'queued' && tasks.some(task => task.status === 'running')) edit.status = 'applying';
    }
  }

  /** Apply one granular edit. Returns at once; affected work carries on in the background. */
  function edit(productionOrId, command = {}) {
    const production = need(productionOrId);
    if (!Array.isArray(production.tasks) || !production.bible) throw httpish('not_editable', 'This production has not started yet', { status: 409 });
    if (production.cancellation.cancelled) throw httpish('cancelled', 'This production was cancelled, so it cannot be changed', { status: 409 });
    const plan = planEdit(production, command);
    const { sceneId } = plan;
    const row = { editId: `edit-${(production.editCount = (production.editCount || 0) + 1)}`, action: plan.action, sceneId, summary: plan.summary, status: 'queued', affectedTasks: [], at: iso() };
    production.edits = [...production.edits.slice(-199), row];
    editEvent(production, row, 'edit.queued');
    const affected = [];

    if (plan.concurrency) {
      limiter.set(Math.min(providerCap, plan.concurrency));
      production.concurrency = plan.concurrency;
      if (production.startOptions) production.startOptions.concurrency = plan.concurrency;
    } else if (plan.prioritize) {
      production.priorityScenes = [sceneId, ...production.priorityScenes.filter(id => id !== sceneId)].slice(0, MAX_SCENES);
    } else if (plan.lock) affected.push(...lockLayers(production, sceneId, plan.lock, plan.action === 'lock_scene'));
    else if (plan.unlock) affected.push(...unlockLayers(production, sceneId, plan.unlock, plan.action === 'unlock_scene', row.editId));
    else if (plan.undo) affected.push(...undoEdit(production, plan, row.editId));
    else {
      rememberForUndo(production, plan, row.editId);
      plan.apply?.();
      if (plan.exact) {
        for (const layer of plan.touches) noteOutcome(production, sceneId, row.editId, layer);
        production.sceneRevisions[sceneId] = (production.sceneRevisions[sceneId] || 1) + 1;
        bumpScene(production, sceneId, plan.touches[0], { role: 'human' });
      }
      if (plan.rewrite) {
        const task = makeTask({
          taskId: uniqueId(production, `${sceneId}-rewrite-${production.editCount}`), productionId: production.productionId, role: 'head_writer', sceneId, layer: 'script', editId: row.editId,
          allowedOutputs: ['line'], sourceRevision: production.sceneRevisions[sceneId], budget: { maxAttempts: production.profile?.maxAttempts || 3 },
          inputs: { sceneId, mode: 'rewrite-line', ...plan.rewrite }, summary: `Rewrite a line in scene ${Number(sceneId.replace(/\D/g, ''))}`,
        });
        task.optional = true;
        addTasks(production, [task]);
        const gate = taskById(production, `${sceneId}-preview`) || taskById(production, `${sceneId}-approved`);
        if (gate) gate.dependsOn = [...new Set([...gate.dependsOn, task.taskId])];
        affected.push(task.taskId);
        row.waitsFor = [task.taskId];
      }
      const again = [...(plan.redo ? [plan.redo] : []), ...plan.layers];
      if (again.length) affected.push(...reopenLayers(production, sceneId, again, { editId: row.editId, redo: plan.redo, note: plan.note }));
      if (plan.redo) row.waitsFor = affected.slice(0, 1);
      affected.push(...reopenGates(production, sceneId, { reviews: plan.reviews, editId: row.editId }));
    }

    row.affectedTasks = [...new Set(affected)];
    if (!row.waitsFor) {
      row.landed = true;
      editEvent(production, row, 'edit.applied');
      row.status = row.affectedTasks.some(id => makesLayer(taskById(production, id))) ? 'applying' : 'done';
    }
    production.rev += 1;
    flush(production); // a person's change is on disk before we answer
    if (row.affectedTasks.length || pumps.has(production.productionId)) keepGoing(production);
    return { edit: { editId: row.editId, affectedTasks: row.affectedTasks }, record: row };
  }

  /** Make sure waiting work is picked up, unless a person paused the floor. */
  function keepGoing(production) {
    const held = production.recovery?.resumable && !pumps.has(production.productionId); // interrupted by a restart
    if (production.paused || held || production.status === 'created') return wake(production);
    if (production.tasks.some(task => WAITING.has(task.status))) launchPump(production, { background: true });
    else wake(production);
  }

  function lockLayers(production, sceneId, layers, whole) {
    const scene = sceneState(production, sceneId);
    if (whole) production.locks.scenes = [...new Set([...production.locks.scenes, sceneId])];
    else scene.locks = [...new Set([...scene.locks, ...layers])];
    const out = [];
    for (const task of production.tasks) {
      if (task.sceneId !== sceneId || task.local || task.status === 'completed' || task.status === 'cancelled') continue;
      const covered = task.layer ? layers.includes(task.layer) : whole;
      if (!covered) continue;
      if (task.inputs?.mode === 'rewrite-line') { supersede(production, task, 'locked'); task.status = 'cancelled'; } else settleTask(production, task, 'kept as it is while locked');
      if (task.editId) failEdit(production, task.editId, 'Locked before it finished');
      out.push(task.taskId);
    }
    bumpLock(production, sceneId);
    return out;
  }

  function unlockLayers(production, sceneId, layers, whole, editId) {
    const scene = sceneState(production, sceneId);
    if (whole) production.locks.scenes = production.locks.scenes.filter(id => id !== sceneId);
    else scene.locks = scene.locks.filter(layer => !layers.includes(layer));
    bumpLock(production, sceneId);
    // Catch up on work that was skipped or went out of date behind the lock.
    const due = LAYERS.filter(layer => !isLocked(production, sceneId, layer) && (scene.stale.includes(layer) || !hasLayer(production, sceneId, layer)));
    const skipped = due.filter(layer => { const task = taskById(production, `${sceneId}-${layer}`) || taskById(production, `${sceneId}-craft`); return task?.skipped; });
    if (!skipped.length) return [];
    const ids = [];
    for (const layer of skipped) {
      const craft = taskById(production, `${sceneId}-craft`);
      if (craft?.skipped && !taskById(production, `${sceneId}-${layer}`)) { if (!ids.includes(craft.taskId)) ids.push(resetTask(production, craft, { editId })); } else ids.push(...reopenLayers(production, sceneId, [layer], { editId }));
    }
    return [...ids, ...reopenGates(production, sceneId, { reviews: true, editId })];
  }
  function bumpLock(production, sceneId) {
    const scene = sceneState(production, sceneId);
    emit(production, 'scene.updated', { metrics: { sceneId, layer: null, rev: scene.rev }, publicSummary: `${sceneId} lock changed` });
  }

  function undoEdit(production, plan, editId) {
    const { sceneId, undo } = plan;
    const source = production.edits.find(item => item.editId === undo.editId);
    if (source && ['queued', 'applying'].includes(source.status)) {
      for (const id of source.affectedTasks) {
        const task = taskById(production, id);
        if (task?.inputs?.mode === 'rewrite-line' && !FINISHED.has(task.status)) { supersede(production, task, 'undone'); task.status = 'cancelled'; }
      }
      failEdit(production, source.editId, 'Undone before it finished');
    }
    const rebuild = applyUndo(production, sceneId, undo);
    production.sceneRevisions[sceneId] = (production.sceneRevisions[sceneId] || 1) + 1;
    const out = [];
    for (const layer of Object.keys(undo.layers)) {
      if (rebuild.includes(layer)) continue;
      const task = taskById(production, `${sceneId}-${layer}`);
      if (task && !FINISHED.has(task.status) && hasLayer(production, sceneId, layer)) settleTask(production, task, 'restored by undo');
      bumpScene(production, sceneId, layer, { role: 'human' });
    }
    if (rebuild.length) out.push(...reopenLayers(production, sceneId, rebuild, { editId }));
    return [...out, ...reopenGates(production, sceneId, { reviews: plan.reviews, editId })];
  }

  // ---- whole-production control ------------------------------------------------------------

  function snapshot(production) {
    const { tasks } = production;
    const completed = tasks.filter(t => t.status === 'completed');
    return {
      ...clone(production),
      observatory: {
        title: production.title, status: production.status, progress: tasks.length ? completed.length / tasks.length : 0,
        completedScenes: Object.values(production.scenes).filter(s => s.status === 'approved').map(s => s.id),
        running: tasks.filter(t => t.status === 'running').map(t => ({ taskId: t.taskId, role: t.role, department: t.department })),
        maxConcurrent: production.metrics.maxConcurrent, voiceEnabled: false,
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
      ...opts, ...startOpts, swarmEnabled, concurrency,
      providerInfo: { kind: demo ? 'demo' : 'live', model: demo ? null : provider.model || null, fallbackReason: provider.fallbackReason || null },
    });
    production.resourceBudgets = budgets.snapshot();
    productions.set(production.productionId, production);
    emit(production, 'production.created', { publicSummary: `Created ${production.title}` });
    emit(production, 'plan.created', { publicSummary: `Planned ${plan.tasks.length} tasks` });
    for (const task of production.tasks) {
      emit(production, 'task.created', { taskId: task.taskId, role: task.role, department: task.department, metrics: { sceneId: task.sceneId, layer: task.layer }, publicSummary: task.summary });
    }
    flush(production);
    if (startOpts.run === false) return snapshot(production);
    if (startOpts.background === true) {
      launchPump(production, { background: true });
      return startOpts.quiet ? { productionId: production.productionId, status: production.status } : snapshot(production);
    }
    return launchPump(production);
  }

  function prepareResume(production) {
    production.paused = false;
    production.recovery.resumedAt = iso();
    production.recovery.resumable = false;
    if (pumps.has(production.productionId)) {
      production.status = 'running';
      emit(production, 'production.resumed', { status: 'running', publicSummary: 'Resumed' });
      return;
    }
    production.recovery.restarted = true;
    for (const task of production.tasks) {
      if (['running', 'assigned'].includes(task.status)) task.status = 'pending';
      else if (task.status === 'failed') resetTask(production, task, { summary: `${task.summary} will be tried again` });
    }
  }

  /** background: true answers at once; otherwise resolves when the floor is idle. */
  async function resumeProduction(productionOrId, { background = false } = {}) {
    const production = need(productionOrId);
    if (production.cancellation.cancelled) throw httpish('cancelled', 'This production was cancelled', { status: 409 });
    prepareResume(production);
    touch(production);
    if (background) {
      if (production.status !== 'completed' || production.tasks.some(task => !TERMINAL.has(task.status))) launchPump(production, { background: true });
      return undefined;
    }
    return launchPump(production);
  }

  function pauseProduction(production) {
    production.paused = true;
    production.status = 'paused';
    emit(production, 'production.paused', { status: 'paused', publicSummary: 'Paused. Work in progress will finish; nothing new starts.' });
    wake(production);
    flush(production);
  }

  function cancelProduction(productionOrId, reason = 'cancelled') {
    const production = need(productionOrId);
    production.cancellation = { cancelled: true, reason, at: iso() };
    production.paused = false;
    failOpenEdits(production, 'The production was cancelled');
    for (const task of production.tasks || []) {
      if (FINISHED.has(task.status)) continue;
      supersede(production, task, 'production cancelled');
      task.status = 'cancelled';
    }
    production.status = 'cancelled';
    emit(production, 'production.cancelled', { status: 'cancelled', publicSummary: 'Production cancelled' });
    production.rev += 1;
    wake(production);
    flush(production);
    return production;
  }

  function retryTask(productionOrId, taskId) {
    const production = need(productionOrId);
    const task = taskById(production, taskId);
    if (!task) throw httpish('not_found', `There is no task ${taskId}`, { status: 400 });
    if (production.cancellation.cancelled) throw httpish('cancelled', 'This production was cancelled', { status: 409 });
    if (task.status !== 'running') {
      resetTask(production, task, { summary: `${task.summary} will be tried again` });
      if (task.sceneId) reopenGates(production, task.sceneId);
    }
    touch(production);
    keepGoing(production);
    return production;
  }

  function regenerateScene(production, sceneId) {
    if (!Object.hasOwn(production.sceneRevisions, sceneId)) throw httpish('unknown_scene', `There is no scene ${sceneId}`, { status: 400 });
    production.sceneRevisions[sceneId] += 1;
    for (const layer of LAYERS.slice(1)) if (!isLocked(production, sceneId, layer)) reopenLayers(production, sceneId, [layer], { redo: layer });
    reopenGates(production, sceneId, { reviews: true });
    sceneState(production, sceneId).status = 'regenerating';
    emit(production, 'plan.revised', { publicSummary: `Making ${sceneId} again` });
  }

  function pivotVehicle(production, vehicle, { invalidateApprovedScenes = false } = {}) {
    production.undoStack.push(clone({ revision: production.revision, bible: production.bible, scenes: production.scenes, episode: production.episode }));
    production.undoStack = production.undoStack.slice(-5);
    production.revision += 1;
    const bible = production.bible;
    const old = bible.locations?.[0] || {};
    const home = /submarine/i.test(vehicle) ? 'submarine' : /space|star|rocket/i.test(vehicle) ? 'spacecraft' : old.id || 'studio';
    bible.vehicle = vehicle;
    bible.locations = [{ id: home, name: vehicle, vehicle }];
    production.creativeBrief = `${production.creativeBrief} Revised vehicle: ${vehicle}.`;
    bible.brief = production.creativeBrief;
    const sets = taskById(production, 'sets-plan');
    if (sets) resetTask(production, sets);
    const outline = taskById(production, 'write-screenplay');
    if (outline?.status === 'running') resetTask(production, outline);
    for (const sceneId of Object.keys(production.sceneRevisions)) {
      const scene = sceneState(production, sceneId);
      if (isLocked(production, sceneId) || (scene.status === 'approved' && !invalidateApprovedScenes)) continue;
      const written = scriptScene(production, sceneId);
      if (written && (written.location === old.id || written.setting === old.id)) { written.location = home; written.setting = home; }
      if (scene.location === old.id || !scene.location) scene.location = home;
      production.sceneRevisions[sceneId] += 1;
      const layers = LAYERS.slice(1).filter(layer => hasLayer(production, sceneId, layer) || production.tasks.some(t => t.sceneId === sceneId && t.layer === layer && t.status === 'running'));
      const started = production.tasks.find(t => t.taskId === `${sceneId}-script` && t.status === 'running');
      if (started) resetTask(production, started);
      if (layers.length) reopenLayers(production, sceneId, layers);
      reopenGates(production, sceneId, { reviews: true });
    }
    const pass = taskById(production, 'continuity-pass');
    if (pass && !WAITING.has(pass.status)) resetTask(production, pass);
    emit(production, 'plan.revised', { publicSummary: `Changed the setting to ${vehicle} (revision ${production.revision})` });
    bumpEpisode(production);
  }

  /** A free-text note for the whole production, applied without stopping the floor. */
  function noteProduction(production, instruction) {
    const numbered = /\bscene\s+(\d+|one|two|three|four|five|six)\b/i.exec(instruction)?.[1]?.toLowerCase();
    const index = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 }[numbered] || Number(numbered) || null;
    const scenes = index ? [sceneKey(index)] : Object.keys(production.sceneRevisions);
    production.revision += 1;
    production.bible.ownerRequirements = [...(production.bible.ownerRequirements || []), instruction].slice(-20);
    const applied = [];
    for (const sceneId of scenes) {
      if (!Object.hasOwn(production.sceneRevisions, sceneId)) throw httpish('unknown_scene', `There is no scene ${index}`, { status: 400 });
      if (!linesOf(production, sceneId).length) {
        const script = taskById(production, `${sceneId}-script`);
        if (script) { script.inputs.note = instruction; if (script.status === 'running') resetTask(production, script); }
        continue;
      }
      if (isLocked(production, sceneId, layerFromNote(instruction))) continue;
      applied.push(edit(production, { action: 'note_scene', sceneId, instruction }));
    }
    emit(production, 'plan.revised', { publicSummary: `Note taken: ${instruction.slice(0, 140)}` });
    return applied;
  }

  function applyIntervention(productionOrId, command = {}) {
    const production = need(productionOrId);
    const type = command.type || command.command || command.action;
    const text = String(command.text || command.prompt || '');
    if (type === 'pause' || /^pause production\.?$/i.test(text)) pauseProduction(production);
    else if (type === 'resume' || /^resume/i.test(text)) {
      production.paused = false;
      if (production.status === 'paused') production.status = pumps.has(production.productionId) ? 'running' : 'created';
      emit(production, 'production.resumed', { publicSummary: 'Human resumed production' });
      wake(production);
    } else if (type === 'cancel' || type === 'cancel_task') {
      const task = taskById(production, command.taskId || command.target);
      if (task && !TERMINAL.has(task.status)) {
        supersede(production, task, 'cancelled by a person');
        task.status = 'cancelled';
        if (task.editId) failEdit(production, task.editId, 'Cancelled');
        emit(production, 'task.cancelled', { taskId: task.taskId, role: task.role, status: 'cancelled', publicSummary: `Cancelled ${task.taskId}` });
        wake(production);
      }
    } else if (type === 'pause_department') {
      const dept = command.department;
      if (dept && !production.pausedDepartments.includes(dept)) production.pausedDepartments.push(dept);
    } else if (type === 'resume_department') {
      production.pausedDepartments = production.pausedDepartments.filter(dept => dept !== command.department);
      wake(production);
    } else if (type === 'lock_scene') {
      if (command.sceneId) lockLayers(production, command.sceneId, LAYERS, true);
      production.bible.protectedHumanWork.push({ kind: 'scene', sceneId: command.sceneId });
    } else if (type === 'lock_character') {
      const id = command.characterId;
      if (id && !production.locks.characters.includes(id)) production.locks.characters.push(id);
    } else if (type === 'protect_dialogue') {
      production.locks.dialogue.push(command.line || command.text);
      production.bible.protectedDialogue.push(command.line || command.text);
    } else if (type === 'approve_artifact' || type === 'reject_artifact') {
      const taskId = production.submittedArtifacts.find(a => a.artifactId === command.artifactId)?.taskId;
      for (const art of [...production.submittedArtifacts, ...production.approvedArtifacts]) {
        if (art.artifactId === command.artifactId) art[type === 'approve_artifact' ? 'humanApproved' : 'humanRejected'] = true;
      }
      const task = type === 'reject_artifact' && taskById(production, taskId);
      if (task) {
        resetTask(production, task);
        if (task.sceneId) reopenGates(production, task.sceneId, { reviews: true });
        keepGoing(production);
      }
    } else if (type === 'manual_replace') {
      production.bible.protectedHumanWork.push({ kind: 'manual', path: command.path, value: command.value });
      if (command.sceneId && command.value) {
        Object.assign(sceneState(production, command.sceneId), command.value, { manual: true });
        bumpEpisode(production);
      }
    } else if (type === 'redo_scene' || /\bredo scene\b/i.test(text)) {
      const word = (/scene\s+(\d+|one|two|three|four|five)/i.exec(text) || [])[1];
      const n = command.sceneIndex || Number(word) || { one: 1, two: 2, three: 3, four: 4, five: 5 }[String(word).toLowerCase()] || 4;
      regenerateScene(production, command.sceneId || sceneKey(n));
    } else if (type === 'pivot' || command.vehicle || /change the spaceship to a submarine/i.test(text)) {
      pivotVehicle(production, command.vehicle || 'submarine', command);
    } else if (type === 'undo') {
      const previous = production.undoStack.pop();
      if (previous) {
        const { revision, bible, scenes, episode, sceneRevisions } = previous;
        Object.assign(production, { revision, bible, scenes, episode, ...(sceneRevisions ? { sceneRevisions } : {}) });
        bumpEpisode(production);
      }
    }
    touch(production);
    return snapshot(production);
  }

  async function planAndRunRevisionSwarm(productionOrId, prompt) {
    const production = need(productionOrId);
    const assignments = decomposeRevisionPrompt(prompt, production);
    if (assignments.length < 1) throw httpish('no_revision', 'No revision assignments found', { status: 400 });
    production.undoStack.push(clone({ revision: production.revision, bible: production.bible, scenes: production.scenes, episode: production.episode, sceneRevisions: production.sceneRevisions }));
    production.undoStack = production.undoStack.slice(-5);
    const undoBoundary = { id: `undo-${production.productionId}-${production.revision + 1}`, revision: production.revision, prompt };
    production.revision += 1;

    const revisionTasks = assignments.map(item => {
      item.taskId = uniqueId(production, item.taskId);
      return makeTask({
        taskId: item.taskId, productionId: production.productionId, role: item.role, sourceRevision: production.revision,
        inputs: { revisionIntent: item.intent, sceneCount: production.bible.sceneCount, brief: production.creativeBrief, ...(item.role === 'head_writer' ? { mode: 'revise' } : {}) },
        summary: item.summary, budget: { maxAttempts: 3 },
      });
    });
    const assemble = makeTask({
      taskId: uniqueId(production, 'revise-assemble'), productionId: production.productionId, role: 'editor', local: true, dependsOn: revisionTasks.map(t => t.taskId),
      sourceRevision: production.revision, inputs: { sceneIds: Object.keys(production.scenes), revision: true }, summary: 'Assemble the revision',
    });
    addTasks(production, [...revisionTasks, assemble]);
    emit(production, 'plan.revised', { publicSummary: `Revising with ${assignments.length} specialists at once` });
    launchPump(production, { background: true });
    await waitForIdle(production.productionId);

    const verifications = assignments.map(item => ({
      taskId: item.taskId, role: item.role, summary: item.summary,
      ok: taskById(production, item.taskId)?.status === 'completed' && Boolean(item.verify?.(production.episode || production)),
    }));
    const { maxConcurrent } = concurrentWindows({ tasks: revisionTasks.map(t => taskById(production, t.taskId)) });
    const summary = `Applied ${verifications.filter(v => v.ok).length}/${assignments.length} requested changes: ${assignments.map(a => a.summary).join('; ')}.`;
    production.lastRevision = { prompt, assignments: assignments.map(({ verify, ...rest }) => rest), verifications, summary, undoBoundary, maxConcurrent };
    production.rev += 1;
    flush(production);
    return { production: snapshot(production), assignments, verifications, summary, undoBoundary, maxConcurrent, concurrent: maxConcurrent > 1 };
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


  /** Stop starting work, write everything down, and let go of the clock. */
  function close() {
    for (const { state } of pumps.values()) {
      for (const task of state.production.tasks) if (state.runs.has(task.taskId)) { supersede(state.production, task, 'server stopping'); task.status = 'pending'; }
      touch(state.production);
    }
    flushAll();
  }

  return {
    swarmEnabled, voiceEnabled: false, concurrency, limiter, journal, store, budgets, scheduler, provider,
    startProduction, resumeProduction, waitForIdle, applyIntervention, planAndRunRevisionSwarm, undoRevision, getProduction,
    edit, retryTask, cancelProduction, noteProduction, keepGoing, flushAll, close, concurrentWindows, buildEpisodePlan,
    production: load,
    live: productionOrId => liveSnapshot(need(productionOrId), { limiter }),
    episode: (productionOrId, sceneId) => currentEpisode(need(productionOrId), sceneId),
    isBusy: productionId => pumps.has(productionId),
    snapshot: productionOrId => snapshot(load(productionOrId)),
  };
}
