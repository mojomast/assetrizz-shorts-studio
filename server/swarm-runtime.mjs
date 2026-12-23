// Durable Production Swarm runtime for the live HTTP server.
// Wires the SQLite/JSON store, event journal, specialist runner and observatory
// API onto DATA_DIR/swarm. Speech synthesis stays disabled. Live inference is
// opt-in; ordinary runs and tests use the deterministic fixture provider.
import { randomUUID } from 'node:crypto';
import { createSwarmStore } from '../lib/swarm/store.mjs';
import { createSwarmApiHandler } from '../lib/swarm/api.mjs';
import { createSwarmRunner, decomposeRevisionPrompt } from '../lib/swarm/runner.mjs';
import { createFixtureProvider, createLiveProvider } from '../lib/swarm/specialists.mjs';
import { createDefaultBudgets } from '../lib/swarm/runner.mjs';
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

function lineageView(production) {
  if (!production) return null;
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

export function publicizeProduction(production) {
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
  if (ensured.episode && !(ensured.creative?.visionFindings || []).length) {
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
    lineage: production.lineage || lineageView(production),
    assetDirector: {
      metrics: assetDirectorMetrics(production),
      manifest: production.productionResourceManifest || production.resourceManifest || production.episode?.productionResourceManifest || null,
      report: production.assetResolutionReport || null,
    },
  });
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
        metrics: sanitizeObservatoryPayload({
          ...(event.metrics && typeof event.metrics === 'object' ? event.metrics : {}),
          observatory: sanitizeObservatoryPayload({
            ...(event.metrics?.observatory && typeof event.metrics.observatory === 'object' ? event.metrics.observatory : {}),
            activeWriter: event.activeWriter || event.metrics?.observatory?.activeWriter || null,
            activeScene: event.activeScene || event.metrics?.observatory?.activeScene || null,
            screenplayDiff: event.screenplayDiff || event.metrics?.observatory?.screenplayDiff || null,
            reviewFinding: event.reviewFinding || event.metrics?.observatory?.reviewFinding || null,
            previewThumbnailUrl: event.previewThumbnailUrl || event.metrics?.observatory?.previewThumbnailUrl || event.metrics?.thumbnailUrl || null,
            beforeThumbnailUrl: event.beforeThumbnailUrl || event.metrics?.observatory?.beforeThumbnailUrl || null,
            afterThumbnailUrl: event.afterThumbnailUrl || event.metrics?.observatory?.afterThumbnailUrl || null,
            visionStatus: event.visionStatus || event.metrics?.observatory?.visionStatus || null,
            usage: event.usage || event.metrics?.observatory?.usage || event.metrics?.usage || null,
            repairDecision: event.repairDecision || event.metrics?.observatory?.repairDecision || null,
            unresolvedProblems: event.unresolvedProblems || event.metrics?.observatory?.unresolvedProblems || [],
          }),
        }),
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

function wrapStore(store) {
  function preserveCreativeControls(production) {
    if (!production?.productionId && !production?.id) return production;
    const existing = store.loadProduction(production.productionId || production.id);
    if (!existing) return production;
    const next = { ...production };
    if (existing.creativeControls) next.creativeControls = existing.creativeControls;
    if (existing.creative && !production.creative) next.creative = existing.creative;
    const controls = normalizeCreativeControls(next.creativeControls || {});
    next.creativeControls = controls;
    next.vision = resolveVisionConfig({
      project: next,
      visionConfig: next.vision || existing.vision || { mode: controls.visionMode },
    });
    next.voiceEnabled = false;
    return next;
  }
  return {
    kind: 'sqlite-store',
    save(production) {
      return store.saveProduction(preserveCreativeControls(production));
    },
    saveProduction(production) {
      return store.saveProduction(preserveCreativeControls(production));
    },
    load(productionId) {
      return store.loadProduction(productionId);
    },
    loadProduction(productionId) {
      return store.loadProduction(productionId);
    },
    get(productionId) {
      return publicizeProduction(store.loadProduction(productionId));
    },
    getProduction(productionId) {
      return publicizeProduction(store.loadProduction(productionId));
    },
    list() {
      return store.listProductions().map(publicizeProduction);
    },
    listProductions() {
      return store.listProductions().map(publicizeProduction);
    },
    create(input) {
      return store.createAndSave(input);
    },
    createAndSave(input) {
      return store.createAndSave(input);
    },
  };
}

function fixtureFromBody(body = {}) {
  const inner = createFixtureProvider({
    delayMs: Number.isFinite(Number(body.delayMs)) ? Number(body.delayMs) : DEFAULT_DELAY_MS,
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
  const store = wrapStore(durable);
  const runners = new Map();
  const inflight = new Map();

  async function settingsNow() {
    try { return await getSettings(); } catch { return {}; }
  }

  async function enabled() {
    if (env.PRODUCTION_SWARM === '0' || env.PRODUCTION_SWARM === 'false') return false;
    const settings = await settingsNow();
    return settings.productionSwarmEnabled !== false;
  }

  async function resolveProvider(body = {}) {
    const settings = await settingsNow();
    const wantLive = body.live === true
      || body.provider === 'live'
      || settings.productionSwarmLive === true
      || env.TV_SWARM_ALLOW_REAL === '1';
    if (wantLive && body.fixture !== true && env.TV_SWARM_FIXTURE !== '1') {
      try {
        const catalog = await getCatalog(settings);
        return await createLiveProvider({
          allowReal: true,
          settings,
          catalog,
          env,
          model: body.model || settings.model,
        });
      } catch (error) {
        const fixture = fixtureFromBody(body);
        fixture.fallbackReason = String(error.message || error).slice(0, 180);
        return fixture;
      }
    }
    return fixtureFromBody(body);
  }

  function concurrencyFrom(body, settings) {
    if (body.concurrency === 1 || body.concurrency === '1' || body.sequential === true) return 1;
    if (body.concurrency === 'adaptive' || settings.productionSwarmConcurrency === 'adaptive') return 'adaptive';
    const n = Number(body.concurrency ?? settings.productionSwarmConcurrency);
    if (Number.isFinite(n) && n >= 1) return Math.min(8, Math.round(n));
    if (body.profile === 'economy') return 1;
    if (body.profile === 'fast') return 4;
    return 3;
  }

  async function makeRunner(productionId, body = {}) {
    const settings = await settingsNow();
    const concurrency = concurrencyFrom(body, settings);
    const swarmEnabled = concurrency !== 1;
    const provider = await resolveProvider(body);
    const budgets = createDefaultBudgets({
      maxAttempts: body.maxAttempts,
      maxTokens: body.maxTokens ?? body.budgetLimits?.maxTokens,
      maxCostUsd: body.maxCostUsd ?? body.budgetLimits?.maxCostUsd,
      maxConcurrent: concurrency === 'adaptive' ? 4 : concurrency,
      ...(body.budgetLimits || {}),
    });
    const runner = createSwarmRunner({
      swarmEnabled: swarmEnabled || concurrency === 'adaptive',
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

  async function ensureRunner(productionId, body = {}) {
    const existing = runners.get(productionId);
    if (existing) return existing;
    return makeRunner(productionId, body);
  }

  const apiStore = {
    async listProductions() {
      return durable.listProductions().map(publicizeProduction);
    },
    async getProduction(id) {
      return publicizeProduction(durable.loadProduction(id));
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
    async saveProduction(production) {
      return durable.saveProduction(production);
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

  const apiRunner = {
    async startProduction(created, body = {}) {
      const productionId = created.productionId || created.id;
      const runner = await makeRunner(productionId, body);
      const brief = body.brief || created.brief || created.creativeBrief;
      const concurrency = runner.concurrency;
      const snap = await runner.startProduction(brief, {
        productionId,
        profile: {
          name: body.profile || created.profile || 'balanced',
          dag: body.dag || ((body.live === true || body.provider === 'live' || env.TV_SWARM_ALLOW_REAL === '1') && body.fixture !== true ? 'coalesced' : 'detailed'),
        },
        concurrency,
        background: body.wait !== true,
        run: body.run === false ? false : undefined,
        creativeProjectId: body.projectId,
        parentConversation: body.conversationId,
        creativeControls: body.creativeControls || created.creativeControls,
        preset: body.preset || created.preset,
      });
      const live = durable.loadProduction(productionId);
      if (live) {
        ensureCreativeState(live);
        if (body.preset || created.preset) live.creativeControls = applyCreativePreset(body.preset || created.preset, body.creativeControls || created.creativeControls || {});
        else if (body.creativeControls || created.creativeControls) live.creativeControls = normalizeCreativeControls(body.creativeControls || created.creativeControls);
        live.vision = resolveVisionConfig({
          project: live,
          visionConfig: { mode: live.creativeControls?.visionMode },
        });
        live.observatory = buildObservatoryProgress(live);
        live.voiceEnabled = false;
        durable.saveProduction(live);
      }
      if (body.wait !== true && body.run !== false) {
        inflight.set(productionId, true);
      }
      return publicizeProduction(snap);
    },
    async controlProduction(productionId, command = {}) {
      const runner = await ensureRunner(productionId, command);
      const action = command.action || command.type;
      if (action === 'resume') {
        const snap = await runner.resumeProduction(productionId);
        return publicizeProduction(snap);
      }
      if (action === 'retry_task') {
        const live = durable.loadProduction(productionId);
        const task = (live?.tasks || []).find(item => item.taskId === command.taskId);
        if (task) {
          task.status = 'retrying';
          task.cancelRequested = false;
          task.error = null;
          durable.saveProduction(live);
        }
        const snap = await runner.resumeProduction(productionId);
        return publicizeProduction(snap);
      }
      if (action === 'regenerate_scene') {
        runner.applyIntervention(productionId, {
          type: 'redo_scene',
          sceneId: command.sceneId,
          sceneIndex: command.sceneIndex,
        });
        const snap = await runner.resumeProduction(productionId);
        return publicizeProduction(snap);
      }
      if (action === 'cancel' && !command.taskId) {
        const live = durable.loadProduction(productionId);
        if (live) {
          live.cancellation = { cancelled: true, reason: command.reason || 'cancelled', at: new Date().toISOString() };
          live.status = 'cancelled';
          live.paused = false;
          durable.saveProduction(live);
          journal.append({
            type: 'production.cancelled',
            productionId,
            status: 'cancelled',
            summary: 'Human cancelled production',
          });
        }
        return publicizeProduction(durable.loadProduction(productionId));
      }
      if (action === 'intervene') {
        const instruction = String(command.instruction || command.text || command.prompt || '');
        const live = durable.loadProduction(productionId);
        const assignments = decomposeRevisionPrompt(instruction, live || {});
        if (assignments.length >= 2 && live?.status === 'completed') {
          const revision = await runner.planAndRunRevisionSwarm(productionId, instruction);
          return publicizeProduction(revision.production || durable.loadProduction(productionId));
        }
        runner.applyIntervention(productionId, { type: 'pause' });
        if (typeof runner.waitForIdle === 'function') await runner.waitForIdle(productionId);
        const pauseDeadline = Date.now() + 4000;
        while (Date.now() < pauseDeadline) {
          const snap = durable.loadProduction(productionId);
          const busy = (snap?.tasks || []).some(task => task.status === 'running' || task.status === 'assigned');
          if (!busy) break;
          await new Promise(resolve => setTimeout(resolve, 25));
        }
        runner.applyIntervention(productionId, {
          type: command.vehicle || /submarine/i.test(instruction) ? 'pivot' : (command.type || 'pivot'),
          text: instruction,
          vehicle: command.vehicle,
          instruction,
        });
        const current = durable.loadProduction(productionId);
        for (const task of current.tasks || []) {
          if (task.status === 'completed') continue;
          if ((current.locks?.scenes || []).includes(task.sceneId)) continue;
          task.status = 'pending';
          task.cancelRequested = false;
          task.error = null;
          task.sourceRevision = task.sceneId ? (current.sceneRevisions?.[task.sceneId] || current.revision) : current.revision;
        }
        current.paused = false;
        current.status = 'running';
        durable.saveProduction(current);
        await runner.resumeProduction(productionId);
        return publicizeProduction(durable.loadProduction(productionId) || current);
      }
      const mapped = {
        pause: 'pause',
        lock_scene: 'lock_scene',
        lock_character: 'lock_character',
        cancel_task: 'cancel_task',
        approve_artifact: 'approve_artifact',
        reject_artifact: 'reject_artifact',
        pause_department: 'pause_department',
      }[action] || action;
      const snap = runner.applyIntervention(productionId, { ...command, type: mapped, action: mapped });
      return publicizeProduction(snap);
    },
  };

  const innerHandler = createSwarmApiHandler({
    store: apiStore,
    journal: apiJournal,
    runner: apiRunner,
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
    return apiRunner.startProduction(created, { brief, ...options, wait: options.wait === true });
  }

  async function runCompoundRevision(productionId, prompt) {
    const runner = await ensureRunner(productionId, { concurrency: 5 });
    return runner.planAndRunRevisionSwarm(productionId, prompt);
  }

  function close() {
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
