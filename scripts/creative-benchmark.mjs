#!/usr/bin/env node
// Creative evaluation runner. Live model runs are opt-in. Mock/fixture output
// is labelled fixture and is never reported as a successful live production.
// Automated diagnostics are not quality scores. voiceEnabled stays false.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  BENCHMARK_BRIEFS,
  PRODUCTION_PATHS,
  buildProvenance,
  computeCreativeDiagnostics,
  createBlindComparisonBundle,
  diagnoseArtifactDir,
  expandBriefMatrix,
  formatBriefForProduction,
  getBenchmarkBrief,
  loadBenchmarkArtifactDir,
  loadHoldoutBriefs,
  resolveDuration,
  saveBenchmarkArtifacts,
} from '../lib/creative-benchmark.mjs';

function usage(exitCode = 1) {
  const text = `Usage:
  node scripts/creative-benchmark.mjs --server <url> --briefs A,B,I --mode sequential|swarm --out <dir>
  node scripts/creative-benchmark.mjs --from <artifact-dir> --out <dir>
  node scripts/creative-benchmark.mjs --briefs A,B --out <dir> --offline

Options:
  --server <url>         Studio origin for live or mock production
  --briefs A,B,I         Canonical brief ids, or holdout ids when --holdout is set
  --holdout <file.json>  Load unseen holdout briefs from outside the core suite
  --mode sequential|swarm
  --duration short_20_40s|standard_60_90s|multi_scene_120_180s
  --out <dir>            Artifact directory
  --from <dir>           Offline diagnostics from a retained artifact directory
  --baseline <dir>       Build a blind A/B bundle against this baseline directory
  --seed <value>         Deterministic blind-assignment seed
  --provider mock|model  mock is fixture; model requires --live
  --live                 Authorize a live model production
  --previous <dir>       Previous production artifacts for brief J
  --render               Request a final MP4 when the server can render
  --offline              Emit briefs and empty diagnostic shells without a server
`;
  console.error(text);
  process.exit(exitCode);
}

function parseArgs(argv) {
  const opts = {
    server: null,
    briefs: [],
    holdout: null,
    mode: 'sequential',
    duration: null,
    out: null,
    from: null,
    baseline: null,
    seed: null,
    provider: 'mock',
    live: false,
    previous: null,
    render: false,
    offline: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = () => {
      const value = argv[++i];
      if (value == null) usage();
      return value;
    };
    if (arg === '--help' || arg === '-h') usage(0);
    else if (arg === '--server') opts.server = next();
    else if (arg === '--briefs') opts.briefs = next().split(',').map(s => s.trim()).filter(Boolean);
    else if (arg === '--holdout') opts.holdout = next();
    else if (arg === '--mode') opts.mode = next();
    else if (arg === '--duration') opts.duration = next();
    else if (arg === '--out') opts.out = next();
    else if (arg === '--from') opts.from = next();
    else if (arg === '--baseline') opts.baseline = next();
    else if (arg === '--seed') opts.seed = next();
    else if (arg === '--provider') opts.provider = next();
    else if (arg === '--live') opts.live = true;
    else if (arg === '--previous') opts.previous = next();
    else if (arg === '--render') opts.render = true;
    else if (arg === '--offline') opts.offline = true;
    else usage();
  }
  return opts;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function fetchJson(url, options = {}) {
  const res = await fetch(url, options);
  const text = await res.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = { raw: text }; }
  if (!res.ok) {
    const err = new Error(`${options.method || 'GET'} ${url} failed (${res.status}): ${body?.error || text.slice(0, 200)}`);
    err.status = res.status;
    err.body = body;
    throw err;
  }
  return body;
}

async function fetchBuffer(url) {
  const res = await fetch(url);
  if (!res.ok) return null;
  return Buffer.from(await res.arrayBuffer());
}

function resolveBriefs(opts) {
  const holdout = opts.holdout ? loadHoldoutBriefs(opts.holdout) : null;
  const catalog = holdout ? holdout.briefs : BENCHMARK_BRIEFS;
  const ids = opts.briefs.length ? opts.briefs : catalog.map(brief => brief.id);
  return ids.map(id => {
    const found = catalog.find(brief => String(brief.id) === String(id)) || getBenchmarkBrief(id);
    if (!found) throw new Error(`Unknown brief "${id}"`);
    return found;
  });
}

function previousProductionFromDir(dir) {
  if (!dir) return null;
  const loaded = loadBenchmarkArtifactDir(dir);
  return {
    title: loaded.brief?.title || loaded.compiledScreenplay?.title || 'previous production',
    characters: loaded.compiledScreenplay?.characters
      || loaded.compiledScreenplay?.cast
      || loaded.revisedScreenplay?.characters
      || [],
    episode: loaded.episode,
  };
}

async function waitForProject(server, projectId, { timeoutMs = 15 * 60 * 1000 } = {}) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const project = await fetchJson(`${server}/api/creative/projects/${projectId}`);
    if (['completed', 'failed', 'cancelled'].includes(project.status)) return project;
    await sleep(750);
  }
  throw new Error(`Timed out waiting for project ${projectId}`);
}

async function waitForSwarm(server, productionId, { timeoutMs = 15 * 60 * 1000 } = {}) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const body = await fetchJson(`${server}/api/swarm/productions/${productionId}`);
    const production = body.production || body;
    if (['completed', 'failed', 'cancelled'].includes(production.status)) return production;
    await sleep(750);
  }
  throw new Error(`Timed out waiting for swarm production ${productionId}`);
}

async function collectPreviewFrames(server, project) {
  const frames = [];
  const episode = project.episode;
  if (!episode?.lines?.length) return frames;
  let t = 0;
  for (let i = 0; i < episode.lines.length; i++) {
    const mid = t + (Number(episode.lines[i].duration) || 0) / 2;
    const png = await fetchBuffer(`${server}/api/creative/projects/${project.id}/frame.png?t=${Math.max(0, mid).toFixed(2)}`);
    if (png) frames.push({ name: `shot-${String(i + 1).padStart(3, '0')}.png`, bytes: png });
    t += Number(episode.lines[i].duration) || 0;
  }
  return frames;
}

async function maybeRenderEpisode(server, project) {
  if (!project?.id) return null;
  try {
    const queued = await fetchJson(`${server}/api/creative/projects/${project.id}/render`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'final', preset: '720p', fps: 12 }),
    });
    const renderId = queued.render?.id || queued.project?.renders?.at(-1)?.id;
    if (!renderId) return null;
    const start = Date.now();
    while (Date.now() - start < 10 * 60 * 1000) {
      const latest = await fetchJson(`${server}/api/creative/projects/${project.id}`);
      const record = (latest.renders || []).find(item => item.id === renderId);
      if (record?.status === 'done') {
        const mp4 = await fetchBuffer(`${server}/api/creative/projects/${project.id}/media/${renderId}`);
        return mp4;
      }
      if (record?.status === 'failed' || record?.status === 'cancelled') return null;
      await sleep(1000);
    }
  } catch {
    return null;
  }
  return null;
}

function artifactsFromProject(project, extras = {}) {
  const creative = project.creative || {};
  const versions = Array.isArray(project.versions) ? project.versions : [];
  const firstScreenplay = versions.find(version => version?.creative?.screenplay?.scenes?.length)?.creative?.screenplay
    || creative.screenplay
    || null;
  return {
    brief: extras.briefRecord || project.brief,
    outline: creative.outline || null,
    rawScreenplay: firstScreenplay,
    revisedScreenplay: creative.screenplay || null,
    compiledScreenplay: project.episode || null,
    episode: project.episode || null,
    screenplay: creative.screenplay || null,
    visionEvidence: creative.qa?.review?.visual || project.visual || null,
    appliedRepairs: {
      repairs: creative.qa?.review?.repairs || creative.writingQuality?.repairs || [],
      cycles: creative.qa?.repairs ?? null,
    },
    costsAndTiming: {
      usage: project.usage || null,
      stages: project.stages || null,
      voiceEnabled: false,
    },
    previewFrames: extras.previewFrames || [],
    episodeMp4: extras.episodeMp4 || null,
  };
}

function artifactsFromSwarm(production, extras = {}) {
  const screenplay = production.episode?.screenplay || production.bible?.approvedScreenplay || null;
  return {
    brief: extras.briefRecord || { brief: production.brief || production.creativeBrief },
    outline: production.bible?.narrative || production.productionPlan || null,
    rawScreenplay: screenplay,
    revisedScreenplay: screenplay,
    compiledScreenplay: production.episode || null,
    episode: production.episode || null,
    screenplay,
    visionEvidence: production.vision || null,
    appliedRepairs: { repairs: production.repairs || [] },
    costsAndTiming: {
      metrics: production.metrics || null,
      modelUsage: production.modelUsage || null,
      voiceEnabled: false,
    },
    previewFrames: extras.previewFrames || [],
    episodeMp4: extras.episodeMp4 || null,
  };
}

async function runSequential(server, brief, opts, previousProduction) {
  const status = await fetchJson(`${server}/api/creative/status`);
  const configured = status?.provider?.configured === true;
  const wantLive = opts.live === true && opts.provider === 'model';
  if (wantLive && !configured) {
    throw new Error('Live model production requested, but the server has no configured provider');
  }
  const providerKind = wantLive ? 'model' : 'mock';
  const durationId = opts.duration || brief.defaultDuration;
  const productionBrief = formatBriefForProduction(brief, {
    durationId,
    path: 'sequential',
    previousProduction,
  });
  const created = await fetchJson(`${server}/api/creative/projects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mode: 'quick',
      title: `Benchmark ${brief.id}`,
      brief: productionBrief,
      provider: { kind: providerKind },
    }),
  });
  const project = await waitForProject(server, created.id);
  if (project.status !== 'completed') {
    throw new Error(`Sequential production ${brief.id} ended with status ${project.status}`);
  }
  const previewFrames = await collectPreviewFrames(server, project);
  let episodeMp4 = null;
  if (opts.render) {
    const bytes = await maybeRenderEpisode(server, project);
    if (bytes) {
      episodeMp4 = join(opts.out, `.tmp-${brief.id}.mp4`);
      writeFileSync(episodeMp4, bytes);
    }
  }
  return {
    artifacts: artifactsFromProject(project, {
      briefRecord: { ...brief, productionBrief, durationId, path: 'sequential' },
      previewFrames,
      episodeMp4,
    }),
    provenance: buildProvenance({
      live: providerKind === 'model',
      fixture: providerKind !== 'model',
      providerKind,
      source: 'sequential-server',
      server,
      briefId: brief.id,
      path: 'sequential',
      durationId,
    }),
    projectStatus: project.status,
    providerKind,
  };
}

async function runSwarm(server, brief, opts, previousProduction) {
  const durationId = opts.duration || brief.defaultDuration;
  const productionBrief = formatBriefForProduction(brief, {
    durationId,
    path: 'swarm',
    previousProduction,
  });
  const created = await fetchJson(`${server}/api/swarm/productions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      brief: productionBrief,
      profile: 'balanced',
      live: opts.live === true && opts.provider === 'model',
    }),
  });
  const production = await waitForSwarm(server, created.production?.productionId || created.production?.id || created.productionId);
  if (production.status !== 'completed') {
    throw new Error(`Swarm production ${brief.id} ended with status ${production.status}`);
  }
  const live = production.live === true || production.provider === 'live';
  return {
    artifacts: artifactsFromSwarm(production, {
      briefRecord: { ...brief, productionBrief, durationId, path: 'swarm' },
    }),
    provenance: buildProvenance({
      live,
      fixture: !live,
      providerKind: live ? 'model' : 'fixture',
      source: 'swarm-server',
      server,
      briefId: brief.id,
      path: 'swarm',
      durationId,
    }),
    projectStatus: production.status,
    providerKind: live ? 'model' : 'fixture',
  };
}

async function runOfflineBrief(brief, opts, previousProduction) {
  const durationId = opts.duration || brief.defaultDuration;
  const productionBrief = formatBriefForProduction(brief, {
    durationId,
    path: opts.mode,
    previousProduction,
  });
  return {
    artifacts: {
      brief: { ...brief, productionBrief, durationId, path: opts.mode },
      outline: null,
      rawScreenplay: null,
      revisedScreenplay: null,
      compiledScreenplay: null,
      diagnostics: computeCreativeDiagnostics({}),
      visionEvidence: {
        present: false,
        visionModelUsed: false,
        claimedVisionReview: false,
        reason: 'Offline brief shell. No production or vision review was run.',
      },
      appliedRepairs: { present: false, repairs: [] },
      costsAndTiming: { present: false, voiceEnabled: false },
    },
    provenance: buildProvenance({
      live: false,
      fixture: true,
      providerKind: 'none',
      source: 'offline-diagnostic',
      briefId: brief.id,
      path: opts.mode,
      durationId,
    }),
  };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.out) usage();
  if (!PRODUCTION_PATHS.includes(opts.mode)) throw new Error(`--mode must be sequential or swarm`);
  if (opts.duration) resolveDuration(opts.duration);
  if (opts.live && opts.provider !== 'model') {
    throw new Error('--live requires --provider model');
  }
  mkdirSync(opts.out, { recursive: true });

  const previousProduction = previousProductionFromDir(opts.previous);
  const summary = {
    voiceEnabled: false,
    mode: opts.mode,
    live: false,
    fixture: true,
    runs: [],
  };

  if (opts.from) {
    const loaded = loadBenchmarkArtifactDir(opts.from);
    const diagnostics = diagnoseArtifactDir(opts.from);
    const provenance = loaded.provenance || buildProvenance({
      live: false,
      fixture: true,
      source: 'offline-diagnostic',
    });
    if (provenance.fixture && provenance.claimedLiveProduction) {
      throw new Error('Refusing to treat fixture artifacts as a live production');
    }
    const dest = resolve(opts.out);
    saveBenchmarkArtifacts(dest, {
      ...loaded,
      diagnostics,
      provenance: {
        ...provenance,
        source: provenance.source || 'offline-diagnostic',
        voiceEnabled: false,
      },
    });
    summary.runs.push({ briefId: loaded.brief?.id || null, diagnostics, provenance });
  } else {
    const briefs = resolveBriefs(opts);
    if (!opts.server && !opts.offline) {
      throw new Error('Provide --server for production runs, --from for offline diagnostics, or --offline to emit brief shells');
    }
    for (const brief of briefs) {
      if (brief.requiresPreviousProduction && !previousProduction && opts.server) {
        throw new Error(`Brief ${brief.id} requires --previous <artifact-dir>`);
      }
      const runDir = join(opts.out, `${brief.id}-${opts.mode}-${opts.duration || brief.defaultDuration}`);
      mkdirSync(runDir, { recursive: true });
      let result;
      if (opts.server) {
        result = opts.mode === 'swarm'
          ? await runSwarm(opts.server.replace(/\/$/, ''), brief, { ...opts, out: runDir }, previousProduction)
          : await runSequential(opts.server.replace(/\/$/, ''), brief, { ...opts, out: runDir }, previousProduction);
      } else {
        result = await runOfflineBrief(brief, opts, previousProduction);
      }
      const diagnostics = computeCreativeDiagnostics({
        ...result.artifacts,
        repairs: result.artifacts.appliedRepairs?.repairs,
      });
      saveBenchmarkArtifacts(runDir, {
        ...result.artifacts,
        diagnostics,
        provenance: result.provenance,
      });
      summary.runs.push({
        briefId: brief.id,
        dir: runDir,
        live: result.provenance.live,
        fixture: result.provenance.fixture,
        disclaimer: result.provenance.disclaimer,
        spokenLineCount: diagnostics.spokenLineCount,
      });
      if (result.provenance.live) summary.live = true;
      if (!result.provenance.fixture) summary.fixture = false;
    }
  }

  if (opts.baseline) {
    const candidateDir = opts.from ? opts.out : (summary.runs[0]?.dir || opts.out);
    const baseline = loadBenchmarkArtifactDir(opts.baseline);
    const candidate = loadBenchmarkArtifactDir(candidateDir);
    const bundle = createBlindComparisonBundle({
      baseline: {
        briefId: baseline.brief?.id,
        episode: baseline.episode,
        screenplay: baseline.screenplay,
        outline: baseline.outline,
        diagnostics: baseline.diagnostics,
        productionId: 'baseline',
        createdAt: baseline.provenance?.generatedAt,
        branch: baseline.provenance?.branch,
      },
      candidate: {
        briefId: candidate.brief?.id,
        episode: candidate.episode,
        screenplay: candidate.screenplay,
        outline: candidate.outline,
        diagnostics: candidate.diagnostics,
        productionId: 'candidate',
        createdAt: candidate.provenance?.generatedAt,
        branch: candidate.provenance?.branch,
      },
      briefId: candidate.brief?.id || baseline.brief?.id,
      seed: opts.seed,
      outDir: join(opts.out, 'blind-ab'),
    });
    summary.blindComparison = {
      pack: join(opts.out, 'blind-ab', 'blind-pack', 'comparison.json'),
      key: join(opts.out, 'blind-ab', 'blind-key.json'),
      seedStoredSeparately: true,
      labels: bundle.pack.labels,
    };
  }

  writeFileSync(join(opts.out, 'summary.json'), `${JSON.stringify({
    ...summary,
    matrix: expandBriefMatrix(resolveBriefsSafe(opts), {
      durations: opts.duration ? [opts.duration] : undefined,
      paths: [opts.mode],
    }),
    disclaimer: summary.live
      ? 'At least one live run is present. Fixture runs remain labelled fixture.'
      : 'No live production is claimed. Fixture, mock, or offline diagnostics only.',
  }, null, 2)}\n`);

  console.log(JSON.stringify({
    out: opts.out,
    live: summary.live,
    fixture: summary.fixture,
    voiceEnabled: false,
    runs: summary.runs.map(run => ({
      briefId: run.briefId,
      live: run.live ?? run.provenance?.live ?? false,
      fixture: run.fixture ?? run.provenance?.fixture ?? true,
      dir: run.dir || opts.out,
    })),
    blindComparison: summary.blindComparison || null,
  }, null, 2));
}

function resolveBriefsSafe(opts) {
  try { return resolveBriefs(opts); } catch { return BENCHMARK_BRIEFS; }
}

main().catch(error => {
  console.error(error.message || error);
  process.exit(1);
});
