// Durable Production Swarm runtime for the live HTTP server.
// Wires the SQLite/JSON store, event journal, specialist runner and observatory
// API onto DATA_DIR/swarm. Speech synthesis stays disabled. Live inference is
// opt-in; ordinary runs and tests use the deterministic fixture provider.
import { randomUUID } from 'node:crypto';
import { createSwarmStore } from '../lib/swarm/store.mjs';
import { createSwarmApiHandler } from '../lib/swarm/api.mjs';
import { createDefaultBudgets, createSwarmRunner, decomposeRevisionPrompt } from '../lib/swarm/runner.mjs';
import { createFixtureProvider, createLiveProvider } from '../lib/swarm/specialists.mjs';
import { EDIT_ACTIONS } from '../lib/swarm/edits.mjs';
import { currentEpisode, liveSnapshot } from '../lib/swarm/live.mjs';
import { PROFILES, clampConcurrency } from '../lib/swarm/plan.mjs';
import {
  ProductionLineageTracker,
  verifySwarmLineage,
  exportManifestFromProject,
} from '../lib/swarm/lineage.mjs';
import { assemblePlayableEpisode } from '../lib/swarm/assemble-episode.mjs';
import {
  applyCreativePreset,
  buildObservatoryProgress,
  ensureCreativeState,
  normalizeCreativeControls,
  sanitizeObservatoryPayload,
} from '../lib/creative-controls.mjs';
import { inspectVisual } from '../lib/visual-critic.mjs';
import { resolveVisionConfig } from '../lib/creative-runtime.mjs';

const DEFAULT_DELAY_MS = 8;

function makeProductionId() {
  return `prod-${randomUUID().replace(/-/g, '').slice(0, 16)}`;
}

function asArray(value) {
  if (Array.isArray(value)) return value;
  if (value && typeof value === 'object') return Object.values(value);
  return [];
}

const lineageMemo = new WeakMap();

// Lineage hashes every artifact, so it is worked out again only when an
// artifact or the episode changed, and at most every two seconds mid-run.
function lineageView(production) {
  if (!production) return null;
  const key = `${production.rev ?? ''}:${production.status}:${production.revision}:${production.episodeRev ?? ''}:${asArray(production.approvedArtifacts).length}:${asArray(production.submittedArtifacts).length}`;
  const seen = lineageMemo.get(production);
  if (seen && (seen.key === key || (production.status === 'running' && Date.now() - seen.at < 2000))) return seen.value;
  const value = computeLineage(production);
  lineageMemo.set(production, { key, at: Date.now(), value });
  return value;
}

function computeLineage(production) {
  try {
    const assembled = production.episode?.playable ? production.episode : assemblePlayableEpisode(production);
    const exported = exportManifestFromProject(assembled, production);
    const verification = verifySwarmLineage(production, assembled, exported);
    const tracker = new ProductionLineageTracker(production.productionId);
    for (const artifact of production.submittedArtifacts || []) tracker.recordSubmission(artifact);
    for (const artifact of production.approvedArtifacts || []) tracker.recordAcceptance(artifact);
    tracker.recordAssembly(assembled);
    tracker.recordExport(exported);
    return {
      ok: verification.ok,
      checks: verification.checks,
      failed: verification.failed,
      overwrite: verification.overwrite,
      lineage: verification.lineage,
      tracker: tracker.snapshot(),
    };
  } catch (error) {
    return { ok: false, error: String(error.message || error) };
  }
}

function assetDirectorMetrics(production) {
  const metrics = production?.assetDirectorMetrics
    || production?.resourceManifest?.metrics
    || production?.productionResourceManifest?.metrics
    || production?.episode?.studio?.assetrizz?.metrics
    || {};
  return {
    assetrizzHits: metrics.assetrizzHits || 0,
    creativeLibraryHits: metrics.creativeLibraryHits || metrics.libraryHits || 0,
    compositions: metrics.compositions || 0,
    generatedSvgs: metrics.generatedSvgs || 0,
    duplicatesAvoided: metrics.duplicatesAvoided || metrics.dedupAvoided || 0,
    crossSceneReuses: metrics.crossSceneReuses || 0,
    cacheHitRate: metrics.cacheHitRate || 0,
    missingLocalFiles: metrics.missingLocalFiles || 0,
    unavailableCatalogs: metrics.unavailableCatalogs || 0,
    failedSearches: metrics.failedSearches || 0,
  };
}

export function publicizeProduction(production, { summary = false } = {}) {
  if (!production) return null;
  const tasks = asArray(production.tasks);
  const artifacts = Array.isArray(production.artifacts)
    ? production.artifacts
    : asArray(production.artifacts).length
      ? asArray(production.artifacts)
      : asArray(production.approvedArtifacts);
  const ensured = ensureCreativeState({
    ...production,
    tasks,
    artifacts,
  });
  const controls = normalizeCreativeControls(ensured.creativeControls || {});
  ensured.creativeControls = controls;
  ensured.vision = resolveVisionConfig({
    project: ensured,
    visionConfig: ensured.vision || { mode: controls.visionMode },
  });
  if (!summary && ensured.episode && !(ensured.creative?.visionFindings || []).length) {
    const visual = inspectVisual(ensured.episode, ensured, { visionModel: true, visionInspected: true });
    ensured.creative = ensured.creative || {};
    ensured.creative.visionFindings = [{
      findingId: 'swarm-visual',
      status: 'geometry_only_reviewed',
      summary: 'Geometry and continuity checks completed. Image model not used.',
      publicReason: 'Awaiting multimodal image review.',
      evidence: {
        visionModelUsed: false,
        imageInspected: false,
        geometryReviewed: visual.ok !== false,
        multimodalVerified: false,
      },
    }];
  }
  const observatory = buildObservatoryProgress(ensured);
  return sanitizeObservatoryPayload({
    ...ensured,
    productionId: production.productionId || production.id,
    brief: production.brief || production.creativeBrief || '',
    projectId: production.projectId || production.creativeProjectId || null,
    constraints: production.constraints || production.creativeConstraints || { speechSynthesis: false, voice: 'disabled' },
    tasks,
    artifacts,
    voiceEnabled: false,
    creativeControls: normalizeCreativeControls(ensured.creativeControls || {}),
    creative: ensured.creative,
    observatory,
    activeWriter: observatory.activeWriter,
    activeScene: observatory.activeScene,
    visionStatus: observatory.visionStatus,
    unresolvedProblems: observatory.unresolvedProblems,
    lineage: production.lineage || (summary ? null : lineageView(production)),
    assetDirector: {
      metrics: assetDirectorMetrics(production),
      manifest: summary ? null : production.productionResourceManifest || production.resourceManifest || production.episode?.productionResourceManifest || null,
      report: summary ? null : production.assetResolutionReport || null,
    },
  });
}

const OBSERVATORY_FIELDS = ['activeWriter', 'activeScene', 'screenplayDiff', 'reviewFinding', 'previewThumbnailUrl', 'beforeThumbnailUrl', 'afterThumbnailUrl', 'visionStatus', 'usage', 'repairDecision', 'unresolvedProblems'];

function eventMetrics(event) {
  const metrics = event.metrics && typeof event.metrics === 'object' ? { ...event.metrics } : {};
  const nested = metrics.observatory && typeof metrics.observatory === 'object' ? { ...metrics.observatory } : {};
  for (const field of OBSERVATORY_FIELDS) {
    const value = event[field] ?? nested[field];
    if (value != null) nested[field] = value;
  }
  if (Object.keys(nested).length) metrics.observatory = nested;
  else delete metrics.observatory;
  if (event.sceneId && metrics.sceneId === undefined) metrics.sceneId = event.sceneId;
  return sanitizeObservatoryPayload(metrics);
}

function wrapJournal(journal) {
  return {
    kind: 'sqlite-journal',
    append(event = {}) {
      return journal.append({
        type: event.type,
        productionId: event.productionId,
        taskId: event.taskId || null,
        parentTaskId: event.parentTaskId || event.parentTask || null,
        role: event.role || null,
        status: event.status || null,
        durationMs: Number.isFinite(event.durationMs) ? event.durationMs : (Number.isFinite(event.duration) ? event.duration : null),
        summary: String(event.summary || event.publicSummary || event.type || 'event').slice(0, 500),
        artifactRefs: Array.isArray(event.artifactRefs)
          ? event.artifactRefs
          : (event.artifactId ? [event.artifactId] : []),
        metrics: eventMetrics(event),
        traceId: event.traceId,
        timestamp: event.timestamp,
      });
    },
    readEventsSince(productionId, cursor = 0) {
      return journal.readEventsSince(productionId, cursor);
    },
    listEvents(productionId, cursor = 0) {
      return journal.readEventsSince(productionId, cursor);
    },
    list(productionId, cursor = 0) {
      return journal.readEventsSince(productionId, cursor);
    },
    subscribe(productionId, listener) {
      return journal.subscribe(productionId, listener);
    },
    exportReport(productionId, production) {
      return journal.exportReport(productionId, production);
    },
    close() {
      journal.close?.();
    },
  };
}

function fixtureFromBody(body = {}) {
  const inner = createFixtureProvider({
    delayMs: Number.isFinite(Number(body.delayMs)) ? Number(body.delayMs) : DEFAULT_DELAY_MS,
    pace: body.pace,
    paceScale: body.paceScale,
    failRoles: body.failRoles,
    rateLimitOnce: body.rateLimitOnce,
    failTaskId: body.failTaskId,
  });
  const failOnce = new Set();
  return {
    ...inner,
    async complete(request) {
      const onceKey = body.failOnceTaskId && request.taskId === body.failOnceTaskId
        ? `task:${body.failOnceTaskId}`
        : (body.failOnceRole && request.role === body.failOnceRole ? `role:${body.failOnceRole}` : null);
      if (onceKey && !failOnce.has(onceKey)) {
        failOnce.add(onceKey);
        throw Object.assign(new Error(`fixture failure in ${request.role}`), { code: 'specialist_failed', retryable: true });
      }
      return inner.complete(request);
    },
  };
}

export function createSwarmRuntime({
  dataDir,
  getSettings = async () => ({}),
  getCatalog = async () => ({ models: [], providers: [] }),
  env = process.env,
} = {}) {
  if (!dataDir) throw new Error('swarm runtime requires dataDir');
  const durable = createSwarmStore(dataDir);
  const journal = wrapJournal(durable.journal);
  // The runner, the store and the API share one object per production, so a
  // read never sees a copy that lags behind the floor.
  const store = {
    kind: 'sqlite-store',
    save(production) {
      production.voiceEnabled = false;
      return durable.saveProduction(production);
    },
    load: productionId => durable.loadProduction(productionId),
    list: () => durable.listProductions(),
  };
  const runners = new Map();

  async function settingsNow() {
    try { return await getSettings(); } catch { return {}; }
  }

  async function enabled() {
    if (env.PRODUCTION_SWARM === '0' || env.PRODUCTION_SWARM === 'false') return false;
    const settings = await settingsNow();
    return settings.productionSwarmEnabled !== false;
  }

  /** Demo unless a live model was asked for; a fallback always says why. */
  async function resolveProvider(body = {}, settings = {}) {
    const wantLive = body.live !== false && (body.live === true
      || body.provider === 'live'
      || settings.productionSwarmLive === true
      || env.TV_SWARM_ALLOW_REAL === '1');
    const fallback = reason => Object.assign(fixtureFromBody(body), { fallbackReason: reason });
    if (!wantLive || body.fixture === true) return fixtureFromBody(body);
    if (env.TV_SWARM_FIXTURE === '1') return fallback('This server runs demo specialists only (TV_SWARM_FIXTURE=1), so no live model was used.');
    try {
      const catalog = await getCatalog(settings);
      return await createLiveProvider({ allowReal: true, settings, catalog, env, model: body.model || settings.model });
    } catch (error) {
      return fallback(`${String(error.message || error).slice(0, 180).replace(/[.\s]+$/, '')}. Demo specialists were used instead.`);
    }
  }

  // The saved setting protects a real provider, so it does not hold back a demo
  // that is meant to be watched.
  function concurrencyFrom(body, settings, demo) {
    if (body.sequential === true) return 1;
    const profile = typeof body.profile === 'object' ? body.profile?.name : body.profile;
    const base = (PROFILES[profile] || PROFILES.balanced).concurrency;
    const watching = demo && body.pace === 'watch' && base > 1;
    const wanted = body.concurrency ?? (watching ? Math.max(6, base) : settings.productionSwarmConcurrency);
    return wanted === 'adaptive' ? 'adaptive' : clampConcurrency(wanted, base);
  }

  async function makeRunner(productionId, body = {}) {
    const settings = await settingsNow();
    const provider = await resolveProvider(body, settings);
    const demo = provider.live !== true;
    const concurrency = concurrencyFrom(body, settings, demo);
    const budgets = createDefaultBudgets({
      maxAttempts: body.maxAttempts,
      // Scripted work costs nothing, so only an explicit limit stops a demo.
      maxTokens: body.maxTokens ?? (demo ? Number.MAX_SAFE_INTEGER : undefined),
      maxCostUsd: body.maxCostUsd,
      maxConcurrent: concurrency === 'adaptive' ? 4 : concurrency,
      ...(body.budgetLimits || {}),
    });
    const runner = createSwarmRunner({
      swarmEnabled: concurrency !== 1 || body.resumed === true,
      concurrency: concurrency === 'adaptive' ? 4 : concurrency,
      adaptive: concurrency === 'adaptive',
      voiceEnabled: false,
      journal,
      store,
      budgets,
      provider,
      delayMs: Number.isFinite(Number(body.delayMs)) ? Number(body.delayMs) : DEFAULT_DELAY_MS,
    });
    runners.set(productionId, runner);
    return runner;
  }

  function runnerFor(productionId) {
    return runners.get(productionId) || null;
  }

  const starting = new Map();
  /** After a restart, a production goes on with the options it was started with. */
  async function ensureRunner(productionId, body = {}) {
    if (runners.has(productionId)) return runners.get(productionId);
    if (!starting.has(productionId)) {
      starting.set(productionId, (async () => {
        const saved = durable.loadProduction(productionId);
        const runner = await makeRunner(productionId, saved?.startOptions || (saved?.profile?.name ? { profile: saved.profile.name, concurrency: saved.concurrency } : { concurrency: body.concurrency }));
        if (saved && Array.isArray(saved.tasks)) {
          const live = runner.provider.live === true;
          saved.provider = { kind: live ? 'live' : 'demo', model: live ? runner.provider.model || null : null, fallbackReason: runner.provider.fallbackReason || null };
          const used = saved.modelUsage || {};
          if (live) runner.budgets.record({ inputTokens: used.inputTokens, outputTokens: used.outputTokens, costUsd: used.costUsd });
        }
        return runner;
      })().finally(() => starting.delete(productionId)));
    }
    return starting.get(productionId);
  }

  const views = new WeakMap();
  /** One public view per production revision. Callers must not change it. */
  function viewOf(production, options = {}) {
    if (!production) return null;
    const slot = options.summary ? 'summary' : 'full';
    const memo = views.get(production) || {};
    const rev = `${production.rev ?? ''}:${production.updatedAt}:${production.status}`;
    if (memo[slot]?.rev !== rev) {
      memo[slot] = { rev, value: publicizeProduction(production, options) };
      views.set(production, memo);
    }
    return memo[slot].value;
  }
  const withoutPayload = list => asArray(list).map(({ payload: _payload, ...rest }) => rest);
  const listed = new WeakMap();

  const apiStore = {
    async listProductions() {
      return durable.listProductions().map(production => {
        const view = viewOf(production, { summary: true });
        if (!listed.has(view)) {
          listed.set(view, {
            ...view, artifacts: withoutPayload(view.artifacts), approvedArtifacts: withoutPayload(view.approvedArtifacts), submittedArtifacts: undefined,
            undoStack: undefined, plan: view.plan ? { title: view.plan.title, taskCount: view.tasks.length } : null, scenes: undefined, resourceManifest: undefined, productionResourceManifest: undefined,
          });
        }
        return listed.get(view);
      });
    },
    async hasProduction(id) {
      return Boolean(durable.loadProduction(id));
    },
    async viewProduction(id) {
      return viewOf(durable.loadProduction(id));
    },
    async getProduction(id) {
      const view = viewOf(durable.loadProduction(id));
      return view && { ...view, creative: structuredClone(view.creative), creativeControls: structuredClone(view.creativeControls) };
    },
    async createProduction(input = {}) {
      const productionId = input.productionId || makeProductionId();
      const stub = {
        productionId,
        brief: String(input.brief || ''),
        creativeBrief: String(input.brief || ''),
        title: input.title || 'Untitled production',
        status: 'created',
        revision: 1,
        tasks: [],
        artifacts: [],
        approvedArtifacts: [],
        constraints: { speechSynthesis: false, voice: 'disabled' },
        voiceEnabled: false,
        profile: input.profile || 'balanced',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      ensureCreativeState(stub);
      if (input.preset) stub.creativeControls = applyCreativePreset(input.preset, input.creativeControls || {});
      else if (input.creativeControls) stub.creativeControls = normalizeCreativeControls(input.creativeControls);
      stub.observatory = buildObservatoryProgress(stub);
      durable.saveProduction(stub);
      return publicizeProduction(stub);
    },
    /** Creative routes edit a public copy; only what they own goes back. */
    async saveProduction(production) {
      const live = durable.loadProduction(production.productionId);
      if (!live) return durable.saveProduction(production);
      live.creative = production.creative;
      live.creativeControls = normalizeCreativeControls(production.creativeControls || {});
      live.vision = resolveVisionConfig({ project: live, visionConfig: { mode: live.creativeControls.visionMode } });
      live.rev = (live.rev || 0) + 1;
      durable.saveProduction(live);
      return production;
    },
  };

  const apiJournal = {
    listEvents(productionId, cursor = 0) {
      return journal.readEventsSince(productionId, cursor);
    },
    append(event) {
      return journal.append(event);
    },
    subscribe(productionId, listener) {
      return journal.subscribe(productionId, listener);
    },
  };

  const START_KEYS = ['live', 'provider', 'model', 'fixture', 'pace', 'paceScale', 'delayMs', 'profile', 'concurrency', 'sequential', 'maxAttempts', 'maxTokens', 'maxCostUsd', 'budgetLimits',
    'failRoles', 'failTaskId', 'failOnceTaskId', 'failOnceRole', 'rateLimitOnce'];

  const apiRunner = {
    async startProduction(created, body = {}) {
      const productionId = created.productionId || created.id;
      const options = Object.fromEntries(START_KEYS.filter(key => body[key] !== undefined).map(key => [key, body[key]]));
      const runner = await makeRunner(productionId, options);
      const live = runner.provider.live === true;
      const preset = body.preset || created.preset;
      const creativeControls = preset
        ? applyCreativePreset(preset, body.creativeControls || created.creativeControls || {})
        : normalizeCreativeControls(body.creativeControls || created.creativeControls || {});
      const text = body.brief || created.brief || created.creativeBrief;
      const extra = Object.fromEntries(['title', 'sceneCount', 'durationSeconds', 'characters', 'location', 'genre', 'tone'].filter(key => body[key] !== undefined && body[key] !== null && body[key] !== '').map(key => [key, body[key]]));
      const result = await runner.startProduction(Object.keys(extra).length ? { brief: text, ...extra } : text, {
        productionId,
        // Live models batch each scene into one call; the demo shows every craft.
        profile: { name: body.profile || created.profile || 'balanced', dag: body.dag || (live ? 'coalesced' : 'detailed') },
        concurrency: runner.concurrency,
        background: body.wait !== true,
        quiet: true,
        run: body.run === false ? false : undefined,
        creativeProjectId: body.projectId,
        parentConversation: body.conversationId,
        creativeControls,
        startOptions: options,
      });
      return { productionId, id: productionId, status: result.status };
    },
    async controlProduction(productionId, command = {}) {
      const runner = await ensureRunner(productionId, command);
      const action = command.action || command.type;
      if (EDIT_ACTIONS.includes(action)) {
        const { edit } = runner.edit(productionId, command);
        return { productionId, edit };
      }
      if (action === 'resume') await runner.resumeProduction(productionId, { background: true });
      else if (action === 'retry_task') runner.retryTask(productionId, command.taskId);
      else if (action === 'regenerate_scene') {
        runner.applyIntervention(productionId, { type: 'redo_scene', sceneId: command.sceneId, sceneIndex: command.sceneIndex });
        runner.keepGoing(runner.production(productionId));
      } else if (action === 'cancel' && !command.taskId) runner.cancelProduction(productionId, command.reason);
      else if (action === 'intervene') return { productionId, edit: await intervene(runner, productionId, command) };
      else runner.applyIntervention(productionId, { ...command, type: action, action });
      return { productionId, edit: null };
    },
  };

  /** A plain-language note. Nothing pauses; only what the note touches runs again. */
  async function intervene(runner, productionId, command) {
    const instruction = String(command.instruction || command.text || command.prompt || '').trim();
    if (!instruction && !command.vehicle) throw Object.assign(new Error('instruction is required'), { status: 400 });
    const production = runner.production(productionId);
    if (!Array.isArray(production.tasks) || !production.tasks.length) throw Object.assign(new Error('This production has not started yet'), { status: 409 });
    if (production.cancellation?.cancelled) throw Object.assign(new Error('This production was cancelled'), { status: 409 });
    const vehicle = command.vehicle || /\b(?:to|into) an? (submarine|spaceship|starship)\b/i.exec(instruction)?.[1]?.toLowerCase();
    if (vehicle) {
      runner.applyIntervention(productionId, { type: 'pivot', text: instruction, vehicle });
      runner.keepGoing(production);
      return null;
    }
    const assignments = decomposeRevisionPrompt(instruction, production);
    const wide = assignments.length >= 2 || assignments.some(item => ['casting_director', 'art_director', 'set_designer'].includes(item.role));
    if (wide && production.bible?.approvedScreenplay?.scenes?.some(scene => scene.lines?.length)) {
      const work = runner.planAndRunRevisionSwarm(productionId, instruction);
      work.catch(() => {});
      // A quick revision is in the reply; a long one carries on and reports by event.
      let timer;
      await Promise.race([work, new Promise(resolve => { timer = setTimeout(resolve, 2500); })]).finally(() => clearTimeout(timer));
      return null;
    }
    const applied = runner.noteProduction(production, instruction);
    if (!applied.length) return null;
    return { editId: applied[0].edit.editId, affectedTasks: [...new Set(applied.flatMap(item => item.edit.affectedTasks))] };
  }

  const reader = {
    live(productionId) {
      const production = durable.loadProduction(productionId);
      return production ? liveSnapshot(production, { limiter: runners.get(productionId)?.limiter || null }) : null;
    },
    episode(productionId, sceneId) {
      const production = durable.loadProduction(productionId);
      return production && Array.isArray(production.tasks) && production.bible ? currentEpisode(production, sceneId) : null;
    },
  };

  const innerHandler = createSwarmApiHandler({
    store: apiStore,
    journal: apiJournal,
    runner: apiRunner,
    reader,
  });

  async function handle(req, res, pathname, url) {
    const path = pathname || url?.pathname || '';
    if (!path.startsWith('/api/swarm/')) return false;
    if (!(await enabled())) {
      res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ error: 'Production Swarm is disabled', productionSwarmEnabled: false }));
      return true;
    }
    return innerHandler(req, res, pathname, url);
  }

  async function startFromConversation(brief, options = {}) {
    const created = await apiStore.createProduction({ brief, profile: options.profile || 'balanced' });
    await apiRunner.startProduction(created, { brief, ...options, wait: options.wait === true });
    return apiStore.getProduction(created.productionId);
  }

  async function runCompoundRevision(productionId, prompt) {
    const runner = await ensureRunner(productionId, { concurrency: 5 });
    return runner.planAndRunRevisionSwarm(productionId, prompt);
  }

  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    for (const runner of runners.values()) runner.close();
    durable.close();
  }

  return {
    store: durable,
    journal: durable.journal,
    apiStore,
    apiJournal,
    apiRunner,
    handle,
    enabled,
    startFromConversation,
    runCompoundRevision,
    decomposeRevisionPrompt,
    runnerFor,
    close,
    voiceEnabled: false,
  };
}
