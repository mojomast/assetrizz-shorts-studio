// Reproducible sequential vs parallel Production Swarm benchmarks.
// Fixture/mock timings measure scheduler overlap only. Live provider runs are
// opt-in and never inferred from mock delays.

import { createShowrunner } from '../../server/showrunner-engine.mjs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createFixtureProvider, createLiveProvider } from './specialists.mjs';
import { createSwarmRunner } from './runner.mjs';
import {
  BENCHMARK_BRIEFS,
  computeCreativeDiagnostics,
  createBlindComparisonBundle,
  saveBenchmarkArtifacts,
  unblindComparisonResults,
  validateRubricEvaluation,
} from '../creative-benchmark.mjs';

export {
  BENCHMARK_BRIEFS,
  computeCreativeDiagnostics,
  createBlindComparisonBundle,
  saveBenchmarkArtifacts,
  unblindComparisonResults,
  validateRubricEvaluation,
};

export const DEFAULT_BENCHMARK_BRIEF = 'A five-minute warm comedy at the Lantern Bay diner where Mara, Jo and Pim pass a brass lantern through five independent scenes before the ferry leaves.';

export const CONCURRENCY_MODES = Object.freeze([1, 2, 4, 8, 'adaptive']);

function cpuMem() {
  const mem = process.memoryUsage();
  const cpu = process.cpuUsage();
  return {
    rssBytes: mem.rss,
    heapUsedBytes: mem.heapUsed,
    cpuUserMicros: cpu.user,
    cpuSystemMicros: cpu.system,
  };
}

function criticalPathMs(production) {
  const byId = new Map((production.tasks || []).map(t => [t.taskId, t]));
  const memo = new Map();
  function walk(id) {
    if (memo.has(id)) return memo.get(id);
    const task = byId.get(id);
    if (!task) return 0;
    const self = task.startedAt && task.endedAt ? (task.endedAt - task.startedAt) : 0;
    const pred = Math.max(0, ...(task.dependsOn || []).map(walk));
    const total = pred + self;
    memo.set(id, total);
    return total;
  }
  return Math.max(0, ...(production.tasks || []).map(t => walk(t.taskId)));
}

function utilization(production, wallMs) {
  const busy = (production.tasks || []).reduce((sum, t) => sum + ((t.startedAt && t.endedAt) ? (t.endedAt - t.startedAt) : 0), 0);
  const workers = Math.max(1, production.metrics?.maxConcurrent || 1);
  if (!wallMs) return 0;
  return Math.min(1, busy / (wallMs * workers));
}

function collectRunMetrics(production, wallMs, extras = {}) {
  const started = production.metrics?.startedAt || extras.startedAt;
  const ended = production.metrics?.endedAt || Date.now();
  const firstPreview = production.metrics?.firstPreviewAt;
  const firstScene = production.metrics?.firstSceneAt;
  const screenplay = production.metrics?.screenplayAt;
  return {
    status: production.status,
    wallTimeMs: wallMs,
    timeToFirstUsefulPreviewMs: firstPreview && started ? firstPreview - started : null,
    timeToFirstFinishedSceneMs: firstScene && started ? firstScene - started : null,
    timeToCompletedScreenplayMs: screenplay && started ? screenplay - started : null,
    timeToFinalPlayableEpisodeMs: production.episode ? (ended - started) : null,
    aggregateInferenceTimeMs: production.metrics?.inferenceMs || 0,
    encodeTimeMs: production.metrics?.encodeMs || 0,
    generationTimeMs: production.metrics?.inferenceMs || 0,
    inputTokens: production.modelUsage?.inputTokens || 0,
    outputTokens: production.modelUsage?.outputTokens || 0,
    measuredCostUsd: extras.live ? null : 0,
    queueWaitTimeMs: production.metrics?.queueWaitMs || 0,
    successfulModelRequests: production.modelUsage?.requests || 0,
    providerRateLimits: production.modelUsage?.rateLimited || 0,
    failedRequests: production.modelUsage?.failures || 0,
    retryCount: production.modelUsage?.retries || 0,
    cancelledWork: production.metrics?.cancelledWork || 0,
    wastedTokens: production.metrics?.wastedTokens || 0,
    reusedAssets: production.metrics?.reusedAssets || 0,
    generatedAssets: production.metrics?.generatedAssets || 0,
    cpu: extras.cpu || cpuMem(),
    memory: extras.memory || cpuMem(),
    criticalPathMs: criticalPathMs(production),
    parallelWorkerUtilization: utilization(production, wallMs),
    maxConcurrent: production.metrics?.maxConcurrent || 1,
    sceneCount: Object.keys(production.scenes || {}).length,
    playable: Boolean(production.episode?.playable),
    voiceEnabled: false,
  };
}

async function runShowrunnerBaseline(brief) {
  const dir = mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'swarm-baseline-'));
  try {
    let network = {
      revision: 1,
      episodes: [],
      stations: [{ id: 'ch9', name: 'Test Nine', number: '9', logo: 'T9', accent: '#56efdb', enabled: true, start: 0, playlist: [] }],
      branches: [],
    };
    const change = request => {
      const saved = request.operations.filter(op => op.type === 'episode.save').map(op => op.episode);
      network = {
        ...network,
        revision: network.revision + 1,
        episodes: [...network.episodes, ...saved.filter(ep => !network.episodes.some(e => e.id === ep.id))],
      };
      return network;
    };
    const sr = createShowrunner(dir, () => network, change);
    const t0 = Date.now();
    const prod = await sr.run({ brief, policy: { stationId: 'ch9', format: { lineCount: 8 } } });
    const wall = Date.now() - t0;
    return {
      kind: 'existing-sequential-showrunner',
      provider: 'mock',
      live: false,
      wallTimeMs: wall,
      status: prod.status,
      playable: Boolean(prod.episode),
      note: 'Baseline of the existing 17-stage sequential showrunner mock pipeline. Not a live-model measurement.',
    };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function runSwarmMode(brief, mode, opts) {
  const concurrency = mode === 'adaptive' ? 'adaptive' : Number(mode);
  const live = opts.live === true;
  const provider = live
    ? await createLiveProvider({ allowReal: true, model: opts.model })
    : createFixtureProvider({ delayMs: opts.delayMs ?? 10 });
  const runner = createSwarmRunner({
    swarmEnabled: true,
    concurrency,
    adaptive: mode === 'adaptive',
    voiceEnabled: false,
    provider,
    delayMs: opts.delayMs ?? 10,
  });
  const before = cpuMem();
  const t0 = Date.now();
  const production = await runner.startProduction(brief, {
    productionId: `bench-${mode}-${t0}`,
    profile: mode === 'adaptive' ? { name: 'fast', adaptive: true, concurrency: 4 } : { name: 'balanced', concurrency: Number(mode) || 1 },
  });
  const wall = Date.now() - t0;
  const after = cpuMem();
  return {
    mode: String(mode),
    concurrency: mode === 'adaptive' ? 'adaptive' : Number(mode),
    provider: live ? 'live' : 'fixture',
    live,
    claimRealModelSpeedup: false,
    metrics: collectRunMetrics(production, wall, {
      live,
      cpu: { before, after },
      memory: { rssBytes: after.rssBytes, heapUsedBytes: after.heapUsedBytes },
    }),
  };
}

export async function runSwarmBenchmark(opts = {}) {
  const brief = opts.brief || DEFAULT_BENCHMARK_BRIEF;
  const modes = opts.modes || CONCURRENCY_MODES;
  const live = opts.live === true;
  if (live && process.env.TV_SWARM_ALLOW_REAL !== '1' && process.env.TV_SHOWRUNNER_ALLOW_REAL !== '1' && opts.allowReal !== true) {
    throw new Error('Live benchmark requires explicit authorization (TV_SWARM_ALLOW_REAL=1)');
  }

  const baseline = opts.skipShowrunnerBaseline ? null : await runShowrunnerBaseline(brief);
  const runs = [];
  for (const mode of modes) {
    runs.push(await runSwarmMode(brief, mode, opts));
  }

  const sequential = runs.find(r => r.concurrency === 1);
  const parallel = runs.filter(r => r.concurrency !== 1);
  const fixtureOnly = !live;
  const comparison = sequential
    ? parallel.map(run => ({
        mode: run.mode,
        wallTimeMs: run.metrics.wallTimeMs,
        sequentialWallTimeMs: sequential.metrics.wallTimeMs,
        wallTimeRatio: sequential.metrics.wallTimeMs ? run.metrics.wallTimeMs / sequential.metrics.wallTimeMs : null,
        maxConcurrent: run.metrics.maxConcurrent,
        note: fixtureOnly
          ? 'Fixture comparison measures scheduler overlap, not live-model speedup.'
          : 'Live comparison uses authorized provider timings.',
      }))
    : [];

  return {
    brief,
    generatedAt: new Date().toISOString(),
    provider: live ? 'live' : 'fixture',
    live,
    claimRealModelSpeedup: false,
    disclaimer: live
      ? 'Live provider measurements. Compare quality and timings only against matched live runs.'
      : 'Deterministic fixture benchmark. Do not claim real-model speed improvements from these mock delays.',
    baseline,
    runs,
    comparison,
    separation: {
      generation: 'aggregateInferenceTimeMs / generationTimeMs',
      encoding: 'encodeTimeMs (zero in fixture runs; encoding is measured separately from generation)',
    },
  };
}

export function validateBenchmarkReport(report) {
  const errors = [];
  if (!report || typeof report !== 'object') errors.push('missing report');
  if (!Array.isArray(report?.runs) || report.runs.length < 1) errors.push('missing runs');
  if (report?.claimRealModelSpeedup) errors.push('must not claim real-model speedup');
  if (report?.live === false && !/fixture|mock/i.test(report.disclaimer || '')) {
    errors.push('fixture reports must disclose mock/fixture measurement');
  }
  for (const run of report?.runs || []) {
    const m = run.metrics || {};
    for (const key of [
      'wallTimeMs', 'aggregateInferenceTimeMs', 'inputTokens', 'outputTokens',
      'queueWaitTimeMs', 'successfulModelRequests', 'failedRequests', 'retryCount',
      'cancelledWork', 'wastedTokens', 'reusedAssets', 'criticalPathMs', 'parallelWorkerUtilization',
    ]) {
      if (typeof m[key] !== 'number') errors.push(`run ${run.mode} missing ${key}`);
    }
    if (m.encodeTimeMs === undefined) errors.push(`run ${run.mode} missing encodeTimeMs`);
    if (m.generationTimeMs === undefined) errors.push(`run ${run.mode} missing generationTimeMs`);
  }
  return { ok: errors.length === 0, errors };
}

export function diagnoseSwarmProduction(production, extras = {}) {
  return computeCreativeDiagnostics({
    brief: extras.brief || production?.brief || production?.creativeBrief,
    outline: extras.outline || production?.bible?.narrative || production?.productionPlan,
    screenplay: extras.screenplay || production?.episode?.screenplay || production?.bible?.approvedScreenplay,
    episode: extras.episode || production?.episode,
    characters: extras.characters || production?.bible?.characters || production?.episode?.characters,
    visionEvidence: extras.visionEvidence || production?.vision || null,
    repairs: extras.repairs || production?.repairs || [],
    repairSummary: extras.repairSummary,
  });
}

export function retainSwarmCreativeArtifacts(outDir, production, extras = {}) {
  const diagnostics = extras.diagnostics || diagnoseSwarmProduction(production, extras);
  const live = extras.live === true && production?.live === true;
  return saveBenchmarkArtifacts(outDir, {
    brief: extras.brief || { brief: production?.brief || production?.creativeBrief || '' },
    outline: production?.bible?.narrative || production?.productionPlan || null,
    rawScreenplay: production?.bible?.approvedScreenplay || production?.episode?.screenplay || null,
    revisedScreenplay: production?.episode?.screenplay || production?.bible?.approvedScreenplay || null,
    compiledScreenplay: production?.episode || null,
    previewFrames: extras.previewFrames || [],
    episodeMp4: extras.episodeMp4 || null,
    visionEvidence: production?.vision || extras.visionEvidence || {
      present: false,
      visionModelUsed: false,
      claimedVisionReview: false,
      reason: 'No vision review was supplied with this swarm production.',
    },
    appliedRepairs: { repairs: extras.repairs || production?.repairs || [] },
    diagnostics,
    costsAndTiming: {
      metrics: production?.metrics || null,
      modelUsage: production?.modelUsage || null,
      voiceEnabled: false,
    },
    provenance: {
      live,
      fixture: !live,
      kind: live ? 'live' : 'fixture',
      providerKind: live ? 'model' : 'fixture',
      source: 'swarm-benchmark',
      voiceEnabled: false,
      claimedLiveProduction: live,
      disclaimer: live
        ? 'Live swarm production. Compare only against matched live runs.'
        : 'Fixture swarm production. This is not a successful live production.',
    },
  });
}
