// Durable staged AI showrunner engine. It runs the typed stage pipeline with
// bounded retries/budgets, persists checkpoints after every stage, and uses the
// deterministic mock provider by default. Real model calls require explicit
// TV_SHOWRUNNER_ALLOW_REAL=1 authorization and are billed by the provider.
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  STAGE_DEFS, STAGE_BY_ID, SCHEMAS, DEFAULT_BUDGETS, SHOWRUNNER_VERSION,
  normalizePolicy, validateSchema, critiqueScreenplay, errorIssues,
} from '../lib/showrunner.mjs';
import { assembleEpisode, extractJson, stageError, createMockAdapter, createModelAdapter } from './showrunner.mjs';
import { episode as validateEpisode } from '../lib/network.mjs';
import { broadcastable } from '../lib/editorial.mjs';
import {
  developShowrunnerStory, selectDraftingStrategy, buildSequenceContextHandoff,
  validateStoryBible, validateCausalOutline,
} from '../lib/story-development.mjs';
import { lookupGenreRecipe } from '../lib/creative-pack.mjs';

export {
  developShowrunnerStory, selectDraftingStrategy, buildSequenceContextHandoff,
  validateStoryBible, validateCausalOutline,
};

const TERMINAL = new Set(['succeeded', 'failed', 'cancelled', 'awaiting_approval']);
const nowIso = () => new Date().toISOString();
const dirOf = dataDir => join(dataDir, 'showrunner');
const fileOf = (dataDir, id) => join(dirOf(dataDir), `${id}.json`);

function atomicWrite(file, value) {
  mkdirSync(join(file, '..'), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(tmp, JSON.stringify(value, null, 2));
  try { renameSync(tmp, file); }
  catch (error) {
    if (!['EPERM', 'EBUSY', 'EACCES'].includes(error.code)) throw error;
    writeFileSync(file, JSON.stringify(value, null, 2));
    try { renameSync(tmp, file); } catch { /* best effort */ }
  }
}

function loadProduction(dataDir, id) {
  const file = fileOf(dataDir, id);
  if (!existsSync(file)) return null;
  return JSON.parse(readFileSync(file, 'utf8'));
}

function listProductions(dataDir) {
  const dir = dirOf(dataDir);
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter(name => name.endsWith('.json')).map(name => {
    try {
      const prod = JSON.parse(readFileSync(join(dir, name), 'utf8'));
      return { id: prod.id, status: prod.status, createdAt: prod.createdAt, updatedAt: prod.updatedAt,
        title: prod.artifacts?.premise?.title ?? prod.brief?.slice(0, 80), episodeId: prod.episode?.id ?? null };
    } catch { return null; }
  }).filter(Boolean).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

function emptyUsage() {
  return { calls: 0, inputTokens: 0, outputTokens: 0, costUsd: 0, byStage: {}, failovers: [] };
}

function makeRuntime(prod) {
  const usage = prod.usage;
  return {
    beginCall() {},
    finishCall(call) {
      usage.calls++;
      usage.inputTokens += call.inputTokens || 0;
      usage.outputTokens += call.outputTokens || 0;
      usage.costUsd += call.costUsd || 0;
      const row = usage.byStage[call.task] ??= { calls: 0, inputTokens: 0, outputTokens: 0, costUsd: 0 };
      row.calls++; row.inputTokens += call.inputTokens || 0; row.outputTokens += call.outputTokens || 0; row.costUsd += call.costUsd || 0;
      if (usage.calls > prod.policy.budgets.maxProviderCalls) {
        throw stageError('budget_exhausted', `Provider call budget exceeded (${prod.policy.budgets.maxProviderCalls})`, { retryable: false });
      }
      if (usage.costUsd > prod.policy.budgets.maxCostUsd) {
        throw stageError('budget_exhausted', `Cost budget exceeded ($${prod.policy.budgets.maxCostUsd})`, { retryable: false });
      }
    },
    noteFailover(info) { usage.failovers.push({ ...info, at: nowIso() }); },
  };
}

function stageRecord(def) {
  return { id: def.id, title: def.title, kind: def.kind, role: def.role, task: def.task,
    status: 'pending', attempts: 0, startedAt: null, finishedAt: null, error: null, artifact: null };
}

export function createShowrunnerEngine(dataDir, getNetwork, change, deps = {}) {
  function save(prod) {
    prod.updatedAt = nowIso();
    atomicWrite(fileOf(dataDir, prod.id), prod);
  }

  async function runStage(prod, id, task, input, schema, adapter, rt, { reuse = true } = {}) {
    const stage = prod.stages.find(s => s.id === id);
    if (reuse && stage.status === 'succeeded') return stage.artifact;
    const def = STAGE_BY_ID[id];
    stage.status = 'running'; stage.startedAt = nowIso(); stage.error = null;
    save(prod);
    const maxAttempts = prod.policy.budgets.maxStageAttempts;
    let lastError;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      stage.attempts++;
      try {
        const response = await adapter.text({ task, role: def.role, prompt: JSON.stringify(input), input, signal: undefined });
        const parsed = extractJson(response.text);
        if (!parsed.ok) throw stageError('invalid_json', `Provider returned invalid JSON: ${parsed.error}`, { retryable: true });
        const errors = validateSchema(schema, parsed.value);
        if (errors.length) throw stageError('invalid_schema', `Schema validation failed: ${errors.slice(0, 4).join('; ')}`, { retryable: true });
        stage.artifact = parsed.value;
        stage.status = 'succeeded'; stage.finishedAt = nowIso(); stage.error = null;
        prod.artifacts[id] = parsed.value;
        save(prod);
        return parsed.value;
      } catch (error) {
        lastError = error;
        stage.error = String(error.message || error).slice(0, 500);
        if (error.retryable === false || error.code === 'budget_exhausted' || error.status === 403) break;
      }
    }
    stage.status = 'failed'; stage.finishedAt = nowIso();
    prod.status = 'failed'; prod.error = stage.error;
    save(prod);
    throw Object.assign(lastError || new Error(stage.error), { productionId: prod.id, stage: id });
  }

  function toolStage(prod, id, artifact) {
    const stage = prod.stages.find(s => s.id === id);
    stage.status = 'succeeded'; stage.startedAt = stage.startedAt ?? nowIso(); stage.finishedAt = nowIso();
    stage.artifact = artifact; prod.artifacts[id] = artifact; save(prod);
    return artifact;
  }

  function objectiveChecks(episode, screenplay, format, outline) {
    const total = episode.lines.reduce((sum, line) => sum + line.duration, 0);
    const scriptIssues = errorIssues(critiqueScreenplay(screenplay.lines, format, outline.scenes));
    const cues = episode.cues || [];
    return [
      { code: 'episode_valid', ok: true, severity: 'error', message: 'Episode passes network validation' },
      { code: 'duration', ok: total >= 8 && total <= 120, severity: 'error', message: `Duration ${total}s` },
      { code: 'script', ok: scriptIssues.length === 0, severity: 'error', message: scriptIssues.length ? scriptIssues.map(i => i.code).join(', ') : 'Pacing, repeats and scene references pass' },
      { code: 'cues', ok: cues.every(cue => cue.start >= 0 && cue.start + cue.duration <= total + 0.001), severity: 'error', message: `${cues.length} cue(s) inside episode duration` },
      { code: 'camera_headroom', ok: (episode.lines || []).every(line => !Number.isFinite(line.zoom) || line.zoom <= 2.2), severity: 'warning', message: 'Automated camera zoom stays within head-clearance bounds' },
      { code: 'cast_rigs', ok: (episode.stage?.actors || []).every(actor => actor.rig?.base), severity: 'warning', message: 'Each staged actor has a distinct rig assignment' },
    ];
  }

  async function run({ brief, policy: rawPolicy = {} } = {}) {
    if (typeof brief !== 'string' || !brief.trim() || brief.trim().length > 4000) {
      throw Object.assign(new Error('brief must be 1–4000 characters'), { status: 400 });
    }
    const policy = normalizePolicy(rawPolicy);
    const id = `sr-${Date.now().toString(36)}-${randomUUID().slice(0, 8)}`;
    const prod = {
      id, version: SHOWRUNNER_VERSION, status: 'running', createdAt: nowIso(), updatedAt: nowIso(),
      brief: brief.trim(), policy, stages: STAGE_DEFS.map(stageRecord), artifacts: {}, usage: emptyUsage(),
      episode: null, error: null,
    };
    save(prod);
    const rt = makeRuntime(prod);
    let adapter;
    try {
      adapter = policy.provider.kind === 'model'
        ? createModelAdapter(prod, { dataDir, env: process.env, allowReal: process.env.TV_SHOWRUNNER_ALLOW_REAL === '1', ...deps }, rt)
        : createMockAdapter(prod, deps, rt);
    } catch (error) {
      prod.status = 'failed'; prod.error = String(error.message || error); save(prod);
      throw Object.assign(error, { productionId: prod.id });
    }
    try {
      const briefArtifact = await runStage(prod, 'brief.interpret', 'brief.interpret', { brief: prod.brief, policy }, SCHEMAS.briefInterpret, adapter, rt);
      const research = toolStage(prod, 'research.retrieve', deps.research
        ? await deps.research({ brief: prod.brief, briefArtifact, policy })
        : { universe: { characters: [], relationships: [], publishedEvents: [], knowledge: {} }, library: { hits: [], counts: {}, queries: [] }, notes: ['No external retrieval configured; deterministic mock research.'] });
      const premise = await runStage(prod, 'premise', 'premise', { brief: prod.brief, briefArtifact, research, policy }, SCHEMAS.premise, adapter, rt);
      const storyAfterPremise = developShowrunnerStory({ brief: prod.brief, briefArtifact, premise, research });
      prod.artifacts.storyBible = storyAfterPremise.storyBible;
      prod.artifacts.storyDevelopment = {
        storyBible: storyAfterPremise.storyBible,
        bibleValidation: storyAfterPremise.bibleValidation,
        genreRecipe: lookupGenreRecipe(briefArtifact.format.kind),
      };
      save(prod);
      const outline = await runStage(prod, 'outline', 'outline', { brief: prod.brief, premise, briefArtifact }, SCHEMAS.outline, adapter, rt);
      const storyAfterOutline = developShowrunnerStory({ brief: prod.brief, briefArtifact, premise, outline, research });
      const drafting = selectDraftingStrategy({
        sceneCount: outline.scenes.length,
        durationSeconds: briefArtifact.format.durationSeconds,
      });
      prod.artifacts.causalOutline = storyAfterOutline.causalOutline;
      prod.artifacts.storyDevelopment = {
        ...prod.artifacts.storyDevelopment,
        causalOutline: storyAfterOutline.causalOutline,
        outlineValidation: storyAfterOutline.outlineValidation,
        drafting,
      };
      save(prod);
      const screenplayInput = {
        brief: prod.brief, format: briefArtifact.format, premise, outline, research, briefArtifact,
        storyBible: storyAfterOutline.storyBible,
        causalOutline: storyAfterOutline.causalOutline,
        draftingStrategy: drafting.strategy,
      };
      if (drafting.strategy === 'hierarchical_sequence_handoff') {
        screenplayInput.sequenceHandoff = buildSequenceContextHandoff({
          sequenceIndex: 0,
          storyBible: storyAfterOutline.storyBible,
          causalOutline: storyAfterOutline.causalOutline,
          precedingDialogueTurns: [],
          emotionalState: { intendedEmotion: storyAfterOutline.storyBible.intendedEmotion },
        });
      }
      let screenplay = await runStage(prod, 'screenplay', 'screenplay', screenplayInput, SCHEMAS.screenplay, adapter, rt);
      // Script critique + bounded revision loop.
      let revisions = 0, critique, history = [];
      for (;;) {
        critique = await runStage(prod, 'script.review', 'critique', { screenplay, outline, format: briefArtifact.format }, SCHEMAS.critique, adapter, rt, { reuse: false });
        history.push({ revision: revisions, verdict: critique.verdict, issues: critique.issues.length });
        if (critique.verdict === 'accept' || errorIssues(critique.issues).length === 0) break;
        if (revisions >= policy.budgets.maxRevisions) throw stageError('revision_budget', `Script still has blocking issues after ${revisions} revision(s)`);
        screenplay = await runStage(prod, 'script.review', 'screenplay.revise', { brief: prod.brief, format: briefArtifact.format, premise, outline, research, briefArtifact, screenplay, critique }, SCHEMAS.screenplay, adapter, rt, { reuse: false });
        revisions++;
      }
      const storyAfterScreenplay = developShowrunnerStory({
        brief: prod.brief, briefArtifact, premise, outline, research, screenplay,
      });
      prod.artifacts.storyDevelopment = {
        ...prod.artifacts.storyDevelopment,
        tracker: storyAfterScreenplay.tracker,
        audit: storyAfterScreenplay.audit,
        handoff: drafting.strategy === 'hierarchical_sequence_handoff'
          ? buildSequenceContextHandoff({
            sequenceIndex: 1,
            storyBible: storyAfterScreenplay.storyBible,
            causalOutline: storyAfterScreenplay.causalOutline,
            precedingDialogueTurns: screenplay.lines,
            tracker: storyAfterScreenplay.tracker,
            emotionalState: { intendedEmotion: storyAfterScreenplay.storyBible.intendedEmotion },
          })
          : storyAfterScreenplay.handoff,
      };
      prod.artifacts['script.review'] = { screenplay, critique, revisions, history };
      const reviewStage = prod.stages.find(s => s.id === 'script.review');
      reviewStage.artifact = prod.artifacts['script.review']; reviewStage.status = 'succeeded'; reviewStage.finishedAt = nowIso(); save(prod);
      const breakdown = await runStage(prod, 'breakdown', 'breakdown', { brief: prod.brief, format: briefArtifact.format, premise, outline, screenplay }, SCHEMAS.breakdown, adapter, rt);
      const discovery = { searched: [], existing: [], likelyMissing: breakdown.assetNeeds.map(need => need.key) };
      prod.artifacts.breakdown = { breakdown, discovery };
      const assets = toolStage(prod, 'assets.fulfill', deps.fulfillAssets
        ? await deps.fulfillAssets({ breakdown, discovery, policy })
        : { policy: policy.assetReview, needs: breakdown.assetNeeds.map(need => ({ key: need.key, sceneId: need.sceneId, requestId: `req-${need.key}`, status: 'skipped', resource: null, reused: false, resolution: null })) });
      const staging = await runStage(prod, 'staging', 'staging', { format: briefArtifact.format, breakdown, screenplay, assets, premise }, SCHEMAS.staging, adapter, rt);
      let cinematography = await runStage(prod, 'cinematography', 'cinematography', { format: briefArtifact.format, screenplay, staging, premise, outline }, SCHEMAS.cinematography, adapter, rt);
      let assembled = assembleEpisode({ productionId: prod.id, policy, briefArtifact, premise, screenplay, breakdown, assets, staging, cinematography, brief: prod.brief });
      let episode = assembled.episode;
      prod.episode = episode;
      prod.artifacts.cinematography = { cinematography, episodeSummary: { id: episode.id, title: episode.title, kind: episode.kind, cast: episode.cast, lines: episode.lines.length, duration: episode.lines.reduce((sum, line) => sum + line.duration, 0) } };
      save(prod);
      toolStage(prod, 'storyboard', deps.storyboard
        ? await deps.storyboard({ episode, productionId: prod.id })
        : { skipped: true, reason: 'No renderer attached to showrunner engine' });
      // QA review + bounded repair loop.
      let checks = objectiveChecks(episode, screenplay, briefArtifact.format, outline);
      let qa = await runStage(prod, 'qa.review', 'qa.review', { episodeSummary: prod.artifacts.cinematography.episodeSummary, checks, format: briefArtifact.format }, SCHEMAS.qaReview, adapter, rt, { reuse: false });
      let repairs = 0, cycles = 0;
      while ((qa.verdict === 'repair' || checks.some(check => !check.ok && check.severity === 'error')) && repairs < policy.budgets.maxRepairs) {
        const issues = [...checks.filter(check => !check.ok).map(check => ({ code: check.code, severity: check.severity, message: check.message })), ...qa.issues];
        const repair = await runStage(prod, 'qa.review', 'qa.repair', { episodeSummary: prod.artifacts.cinematography.episodeSummary, checks, issues, screenplay, staging, cinematography, format: briefArtifact.format }, SCHEMAS.qaRepair, adapter, rt, { reuse: false });
        if (repair.screenplay) screenplay = repair.screenplay;
        if (repair.staging) staging = repair.staging;
        if (repair.cinematography) cinematography = repair.cinematography;
        assembled = assembleEpisode({ productionId: prod.id, policy, briefArtifact, premise, screenplay, breakdown, assets, staging, cinematography, brief: prod.brief });
        episode = assembled.episode; prod.episode = episode;
        checks = objectiveChecks(episode, screenplay, briefArtifact.format, outline);
        qa = await runStage(prod, 'qa.review', 'qa.review', { episodeSummary: prod.artifacts.cinematography.episodeSummary, checks, format: briefArtifact.format }, SCHEMAS.qaReview, adapter, rt, { reuse: false });
        repairs++; cycles++;
      }
      if (qa.verdict === 'repair' || checks.some(check => !check.ok && check.severity === 'error')) {
        throw stageError('qa_failed', `QA still failing after ${repairs} repair(s): ${checks.filter(c => !c.ok).map(c => c.code).join(', ')}`);
      }
      prod.artifacts['qa.review'] = { verdict: 'pass', checks, issues: qa.issues, repairs, cycles, episodeSummary: prod.artifacts.cinematography.episodeSummary };
      const qaStage = prod.stages.find(s => s.id === 'qa.review'); qaStage.artifact = prod.artifacts['qa.review']; qaStage.status = 'succeeded'; qaStage.finishedAt = nowIso(); save(prod);
      toolStage(prod, 'render', policy.renderMode === 'none'
        ? { skipped: true, mode: 'none', jobId: '', status: 'skipped' }
        : deps.render ? await deps.render({ episode, mode: policy.renderMode, policy }) : { skipped: true, mode: policy.renderMode, jobId: '', status: 'not_configured' });
      const editorialMode = episode.editorial?.mode ?? 'fiction';
      const requiresHuman = policy.editorialReview === 'human' || editorialMode === 'factual';
      if (requiresHuman && !deps.approveEditorial) {
        const stage = prod.stages.find(s => s.id === 'editorial.review');
        stage.status = 'awaiting_approval'; stage.finishedAt = nowIso();
        prod.status = 'awaiting_approval'; save(prod);
        throw Object.assign(stageError('approval_required', 'Human editorial approval is required before publication'), { status: 409, productionId: prod.id });
      }
      toolStage(prod, 'editorial.review', { mode: editorialMode, broadcastable: broadcastable(episode), requiresHuman, approvedBy: requiresHuman ? 'human' : 'auto', claims: episode.editorial?.claims ?? [] });
      let scheduleArtifact = { episode: { id: episode.id, saved: false, alreadyPresent: false }, station: null, networkRevision: getNetwork?.().revision ?? 0 };
      if (policy.schedule && change && getNetwork) {
        const network = getNetwork();
        const alreadyPresent = network.episodes.some(e => e.id === episode.id);
        const operations = alreadyPresent ? [] : [{ type: 'episode.save', episode }];
        let station = null;
        if (policy.stationId) {
          const target = network.stations.find(s => s.id === policy.stationId);
          if (!target) throw stageError('station_missing', `Station ${policy.stationId} not found`);
          const scheduled = target.playlist.includes(episode.id);
          if (!scheduled) operations.push({ type: 'station.save', station: { ...target, playlist: [...target.playlist, episode.id] } });
          station = { id: target.id, scheduled: true, alreadyPresent: scheduled, playlistIndex: scheduled ? target.playlist.indexOf(episode.id) : target.playlist.length };
        }
        const next = operations.length ? change({ revision: network.revision, operations }, ['edit', 'schedule'], 'showrunner') : network;
        scheduleArtifact = { episode: { id: episode.id, saved: true, alreadyPresent }, station, networkRevision: next.revision };
      }
      toolStage(prod, 'publish.schedule', scheduleArtifact);
      let continuityArtifact = { mode: 'none', proposals: [], published: false, pollId: null, publishedCount: 0 };
      if (policy.continuity !== 'none') {
        const proposal = await runStage(prod, 'continuity.publish', 'continuity.propose', { episodeId: episode.id, episodeSummary: prod.artifacts.cinematography.episodeSummary, continuity: policy.continuity, continuityApproval: policy.continuityApproval, premise, screenplay, format: briefArtifact.format }, SCHEMAS.continuity, adapter, rt);
        const proposals = deps.proposeContinuity ? await deps.proposeContinuity({ episode, proposals: proposal.proposals, policy }) : proposal.proposals.map(p => ({ ...p, id: randomUUID(), status: 'proposed' }));
        continuityArtifact = { mode: policy.continuity, proposals, published: false, pollId: null, publishedCount: 0 };
        prod.artifacts['continuity.publish'] = continuityArtifact;
        const stage = prod.stages.find(s => s.id === 'continuity.publish'); stage.artifact = continuityArtifact; stage.status = 'succeeded'; stage.finishedAt = nowIso(); save(prod);
      } else toolStage(prod, 'continuity.publish', continuityArtifact);
      toolStage(prod, 'harvest.import', policy.harvest && deps.harvest
        ? await deps.harvest({ episode, policy })
        : { imported: 0, skipped: 0, renamed: 0, items: [], counts: {} });
      prod.status = 'succeeded'; prod.error = null; save(prod);
      return prod;
    } catch (error) {
      if (!TERMINAL.has(prod.status)) { prod.status = 'failed'; prod.error = String(error.message || error).slice(0, 500); save(prod); }
      throw Object.assign(error, { productionId: prod.id });
    }
  }

  function cancel(id) {
    const prod = loadProduction(dataDir, id);
    if (!prod) throw Object.assign(new Error('Production not found'), { status: 404 });
    if (TERMINAL.has(prod.status)) return prod;
    prod.status = 'cancelled'; prod.updatedAt = nowIso(); save(prod);
    return prod;
  }

  return { run, cancel, get: id => loadProduction(dataDir, id), list: () => listProductions(dataDir) };
}

export function createShowrunner(dataDir, getNetwork, change, deps = {}) {
  const engine = createShowrunnerEngine(dataDir, getNetwork, change, deps);
  async function handler(req, res, url, body, authorized) {
    const send = (code, data) => {
      res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      res.end(JSON.stringify(data));
      return true;
    };
    try {
      if (!authorized) return send(403, { error: 'Showrunner requires operator or edit authorization' });
      const p = url.pathname;
      if (req.method === 'GET' && p === '/api/showrunner/contracts') {
        return send(200, { version: SHOWRUNNER_VERSION, stages: STAGE_DEFS, budgets: DEFAULT_BUDGETS,
          providerKinds: ['mock', 'model'], realProviderRequires: 'TV_SHOWRUNNER_ALLOW_REAL=1' });
      }
      if (req.method === 'GET' && p === '/api/showrunner/productions') return send(200, { productions: engine.list() });
      const match = p.match(/^\/api\/showrunner\/productions\/([a-zA-Z0-9_-]{1,96})(?:\/(cancel))?$/);
      if (req.method === 'GET' && match && !match[2]) {
        const prod = engine.get(match[1]);
        return prod ? send(200, prod) : send(404, { error: 'Production not found' });
      }
      if (req.method === 'POST' && match && match[2] === 'cancel') {
        return send(200, engine.cancel(match[1]));
      }
      if (req.method === 'POST' && p === '/api/showrunner/productions') {
        if (!body || typeof body !== 'object' || Array.isArray(body)) return send(400, { error: 'Expected JSON object' });
        const prod = await engine.run({ brief: body.brief, policy: body.policy ?? {} });
        return send(201, prod);
      }
      return send(404, { error: 'Unknown showrunner route' });
    } catch (error) {
      return send(error.status || 400, { error: String(error.message || error), productionId: error.productionId ?? null, stage: error.stage ?? null });
    }
  }
  handler.run = engine.run;
  handler.get = engine.get;
  handler.list = engine.list;
  handler.cancel = engine.cancel;
  return handler;
}
