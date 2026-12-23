// Durable AI showrunner: bounded staged orchestration, provider adapters,
// real product integration (network, library, Asset Forge, renderer, universe),
// worker loop and HTTP handler. One process owns a data directory, like the
// rest of the network.
import {createHash, randomUUID} from 'node:crypto';
import {existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {
  buildCatalog, resolveModel, defaultModelId, providerReady, collectSecrets, redactSecrets,
} from '../lib/providers.mjs';
import {streamModel} from './llm.mjs';
import {plan as planExport} from './render.mjs';
import {episode as episodeValidator} from '../lib/network.mjs';
import {locations} from '../lib/scenery-vocabulary.mjs';
import {normalizeCues} from '../lib/graphics.mjs';
import {harvest} from '../lib/harvest.mjs';
import {broadcastable} from '../lib/editorial.mjs';
import {applyItem} from '../lib/apply-item.mjs';
import {assignDistinctLooks, spreadCastPlacements} from '../lib/cast-looks.mjs';
import {applyPerformance} from '../lib/conv-performance.mjs';
import {applyCinematography} from '../lib/camera-director.mjs';
import {clampEpisodeCamera, clampPropToStage} from '../lib/camera-safety.mjs';
import {genreTagFor} from '../lib/conversation-contract.mjs';
import {createPropArt} from '../lib/conv-art.mjs';
import {resolveHeroProp, upgradeHeroProp} from '../lib/hero-props.mjs';
import {resolveSetId} from '../lib/sets.mjs';
import {runQA, repairCreative} from '../lib/conv-qa.mjs';
import {
  STAGE_DEFS, STAGE_IDS, STAGE_BY_ID, SCHEMAS, SHOWRUNNER_VERSION, DEFAULT_BUDGETS, BUDGET_LIMITS,
  TASK_ROLES, KINDS, EDITORIAL_MODES, TONES, AUDIENCES, EVIDENCE_MODES, MOCK_TASKS,
  ROLE_SYSTEM, TASK_INSTRUCTIONS, normalizePolicy, validateSchema, checkContract,
  mockCreative, critiqueScreenplay, errorIssues, readingSpeed, hashString, analyzeBrief,
} from '../lib/showrunner.mjs';

const TERMINAL = new Set(['succeeded', 'failed', 'cancelled']);
const MODES = ['job', 'mp4', 'none'];
const realProviderError = message => Object.assign(new Error(message), {status: 403});
const slugOf = text => {
  const slug = String(text).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 28);
  return /^[a-z]/.test(slug) ? slug : `x-${slug || 'id'}`.slice(0, 32);
};

// ---------------------------------------------------------------------------
// Errors, JSON extraction, usage/cost helpers
// ---------------------------------------------------------------------------
export function stageError(code, message, extra = {}) {
  const error = new Error(message);
  error.code = code;
  Object.assign(error, extra);
  return error;
}
function httpError(status, message, extra = {}) {
  return Object.assign(new Error(message), {status, ...extra});
}
function describeThrown(error) {
  if (error?.code && typeof error.code === 'string' && !/^E[A-Z]+$/.test(error.code) && error.status === undefined) return error;
  if (Number.isInteger(error?.status)) {
    const code = error.status === 403 ? 'forbidden' : error.status === 409 ? 'conflict' : error.status === 404 ? 'not_found' : 'validation_error';
    return stageError(code, String(error.message || 'Rejected'), {status: error.status, nonRetryable: true});
  }
  return error instanceof Error ? error : new Error(String(error));
}

export function extractJson(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return {ok: false, error: 'Empty response'};
  const trimmed = raw.trim();
  const attempts = [trimmed];
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) attempts.push(fenced[1].trim());
  const start = trimmed.indexOf('{');
  if (start >= 0) {
    let depth = 0, inStr = false, esc = false, end = -1;
    for (let i = start; i < trimmed.length; i++) {
      const ch = trimmed[i];
      if (inStr) {
        if (esc) esc = false;
        else if (ch === '\\') esc = true;
        else if (ch === '"') inStr = false;
        continue;
      }
      if (ch === '"') inStr = true;
      else if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) { end = i; break; }
      }
    }
    if (end > start) attempts.push(trimmed.slice(start, end + 1));
  }
  let firstError = 'Not valid JSON';
  const seen = new Set();
  for (const candidate of attempts) {
    if (seen.has(candidate)) continue;
    seen.add(candidate);
    try {
      const value = JSON.parse(candidate);
      if (value !== null && typeof value === 'object' && !Array.isArray(value)) return {ok: true, value};
      firstError = 'Expected a JSON object';
    } catch (error) { firstError = error.message; }
  }
  return {ok: false, error: firstError};
}

export function parsePrice(price) {
  const text = String(price || '').trim();
  if (!text) return null;
  if (/^\$0(?:\b|\s|·)/.test(text)) return {inputPerM: 0, outputPerM: 0, known: true};
  const match = text.match(/\$([0-9]*\.?[0-9]+)\s*in\s*\/\s*\$([0-9]*\.?[0-9]+)\s*out/i);
  if (!match) return {inputPerM: 0, outputPerM: 0, known: false};
  return {inputPerM: Number(match[1]), outputPerM: Number(match[2]), known: true};
}
export function estimateCostUsd(model, inputTokens, outputTokens) {
  const price = parsePrice(model?.price);
  if (!price || !price.known) return null;
  return (inputTokens * price.inputPerM + outputTokens * price.outputPerM) / 1e6;
}
export function normalizeUsage(usage) {
  if (!usage || typeof usage !== 'object') return {inputTokens: 0, outputTokens: 0, reported: false};
  const input = Number(usage.input_tokens ?? usage.prompt_tokens ?? usage.inputTokens ?? usage.promptTokens ?? 0) || 0;
  const output = Number(usage.output_tokens ?? usage.completion_tokens ?? usage.outputTokens ?? usage.completionTokens ?? 0) || 0;
  return {inputTokens: input, outputTokens: output, reported: true};
}
function abortableDelay(ms, signal) {
  return new Promise((resolvePromise, reject) => {
    if (signal?.aborted) return reject(signal.reason instanceof Error ? signal.reason : stageError('aborted', 'Aborted'));
    const timer = setTimeout(() => { cleanup(); resolvePromise(); }, ms);
    const onAbort = () => { cleanup(); reject(signal.reason instanceof Error ? signal.reason : stageError('aborted', 'Aborted')); };
    function cleanup() { clearTimeout(timer); signal?.removeEventListener('abort', onAbort); }
    signal?.addEventListener('abort', onAbort, {once: true});
  });
}
function readSettings(dataDir) {
  try { return JSON.parse(readFileSync(join(dataDir, 'settings.json'), 'utf8')); } catch { return {}; }
}
function sha256(data) { return createHash('sha256').update(data).digest('hex'); }
function nowIso() { return new Date().toISOString(); }
function round(n, digits = 3) { const f = 10 ** digits; return Math.round(n * f) / f; }

function emptyUsage() {
  return {
    calls: 0, inputTokens: 0, outputTokens: 0, costUsd: 0, unpricedCalls: 0,
    byRole: {}, byModel: {}, byStage: {}, repairs: [], failovers: [],
  };
}
function emptyStage(def) {
  return {
    id: def.id, title: def.title, kind: def.kind, role: def.role, task: def.task,
    status: 'pending', attempts: 0, revisions: 0, repairs: 0,
    startedAt: null, finishedAt: null, durationMs: null, error: null, gate: null,
    artifact: null, artifactSeq: 0, resuming: false, lastError: null,
  };
}

// ---------------------------------------------------------------------------
// Provider adapters
// ---------------------------------------------------------------------------
function roleCandidates(policy, role, settings, catalog) {
  const provider = policy.provider || {kind: 'mock'};
  const roles = provider.roles || {};
  const list = roles[role] || roles.default || provider.models || (provider.model ? [provider.model] : null);
  if (list && list.length) return list;
  const fallback = defaultModelId(catalog || {models: []}, settings || {});
  return fallback ? [fallback] : [];
}

export function createMockAdapter(prod, deps, rt) {
  const policy = prod.policy;
  const faults = (policy.mock?.faults || []).map(fault => ({...fault, remaining: fault.times}));
  const delayMs = policy.mock?.delayMs || 0;
  const overrides = deps.mockOverrides || {};
  return {
    kind: 'mock',
    label: 'MOCK deterministic creative provider (no network or paid calls; not a language model)',
    async text({task, role, prompt, input, repair, signal}) {
      if (delayMs) await abortableDelay(delayMs, signal);
      let fault = null;
      for (const entry of faults) {
        if (entry.remaining <= 0) continue;
        if (entry.task && entry.task !== task) continue;
        if (entry.onRepair === false && repair) continue;
        if (entry.onRepair === true && !repair) continue;
        entry.remaining -= 1;
        fault = entry;
        break;
      }
      const estimatedInput = Math.ceil((prompt.length + 200) / 4);
      if (fault?.mode === 'error') {
        rt.finishCall({model: 'mock', role, task, status: 'error', inputTokens: 0, outputTokens: 0, costUsd: 0});
        throw stageError('provider_error', `Mock provider injected error for ${task}`, {retryable: true});
      }
      if (fault?.mode === 'hang') {
        try {
          await abortableDelay(900000, signal);
        } finally {
          rt.finishCall({model: 'mock', role, task, status: 'aborted', inputTokens: 0, outputTokens: 0, costUsd: 0});
        }
        throw stageError('timeout', `Mock provider hang for ${task} was not interrupted`);
      }
      if (fault?.mode === 'invalid-json') {
        const text = `Sure, here is the ${task} result: { "unterminated": [`;
        rt.finishCall({model: 'mock', role, task, status: 'ok', inputTokens: estimatedInput, outputTokens: 12, costUsd: 0});
        return {text, model: 'mock'};
      }
      if (fault?.mode === 'invalid-schema') {
        const text = JSON.stringify({unexpected: true, task, note: 'injected schema mismatch'});
        rt.finishCall({model: 'mock', role, task, status: 'ok', inputTokens: estimatedInput, outputTokens: 16, costUsd: 0});
        return {text, model: 'mock'};
      }
      let value;
      if (overrides[task]) {
        value = await overrides[task]({task, role, input, repair, policy: prod.policy, production: prod, signal});
        if (value === undefined || value === null) value = mockCreative(task, input, {repair, productionId: prod.id});
      } else value = mockCreative(task, input, {repair, productionId: prod.id});
      const text = typeof value === 'string' ? value : JSON.stringify(value);
      const outputTokens = Math.ceil(text.length / 4);
      rt.finishCall({model: 'mock', role, task, status: 'ok', inputTokens: estimatedInput, outputTokens, costUsd: 0});
      return {text, model: 'mock'};
    },
  };
}

export function createModelAdapter(prod, deps, rt) {
  const env = deps.env || process.env;
  const authorized = deps.allowReal === true || env.TV_SHOWRUNNER_ALLOW_REAL === '1';
  if (!authorized) {
    throw realProviderError('Real provider use requires explicit authorization: set TV_SHOWRUNNER_ALLOW_REAL=1 on the server and choose provider.kind "model"');
  }
  const settings = deps.settings ?? readSettings(deps.dataDir);
  const catalog = deps.catalog ?? buildCatalog({env, settings});
  const stream = deps.streamModel ?? streamModel;
  const policy = prod.policy;
  return {
    kind: 'model',
    label: 'Model provider adapter (lib/providers.mjs catalog + server/llm.mjs streaming; real calls are billed by the provider)',
    async text({task, role, system, prompt, signal}) {
      const candidates = roleCandidates(policy, role, settings, catalog);
      if (!candidates.length) throw stageError('provider_error', `No model is configured for role ${role}`, {retryable: true});
      const errors = [];
      for (const wanted of candidates) {
        if (signal?.aborted) throw signal.reason instanceof Error ? signal.reason : stageError('aborted', 'Aborted');
        const model = resolveModel(catalog, wanted, '');
        if (!model) {
          rt.noteFailover({role, task, model: wanted, reason: 'Unknown model ID'});
          errors.push(`${wanted}: unknown model ID`);
          continue;
        }
        if (!providerReady(catalog, model)) {
          rt.noteFailover({role, task, model: wanted, reason: 'Provider not configured'});
          errors.push(`${wanted}: provider not configured`);
          continue;
        }
        rt.beginCall({model: model.id, role, task});
        const deltas = [];
        let result;
        try {
          const opts = {
            temperature: settings.temperature, maxTokens: settings.maxTokens || 32000, sessionId: prod.id,
          };
          result = await stream({
            catalog, model, system, messages: [{role: 'user', content: prompt}], opts, settings, env,
            onDelta: delta => deltas.push(delta), signal,
          });
        } catch (error) {
          if (signal?.aborted) {
            rt.finishCall({model: model.id, role, task, status: 'aborted', inputTokens: 0, outputTokens: 0, costUsd: 0});
            throw signal.reason instanceof Error ? signal.reason : error;
          }
          const secrets = collectSecrets(catalog, settings, env);
          const message = redactSecrets(String(error?.message || error), secrets).slice(0, 300);
          rt.finishCall({model: model.id, role, task, status: 'error', inputTokens: 0, outputTokens: 0, costUsd: 0, error: message});
          rt.noteFailover({role, task, model: model.id, reason: message});
          errors.push(`${model.id}: ${message}`);
          continue;
        }
        const text = deltas.join('');
        const usage = normalizeUsage(result?.usage);
        const costUsd = estimateCostUsd(model, usage.inputTokens, usage.outputTokens);
        rt.finishCall({
          model: model.id, role, task, status: text.trim() ? 'ok' : 'error', inputTokens: usage.inputTokens,
          outputTokens: usage.outputTokens, costUsd, priced: costUsd !== null, reported: usage.reported,
        });
        if (!text.trim()) {
          rt.noteFailover({role, task, model: model.id, reason: 'Empty completion'});
          errors.push(`${model.id}: empty completion`);
          continue;
        }
        return {text, model: model.id};
      }
      throw stageError('provider_error', `All models failed for role ${role}: ${errors.join(' | ').slice(0, 500)}`, {retryable: true});
    },
  };
}

// ---------------------------------------------------------------------------
// Episode assembly helpers (pure, used by stages and QA)
// ---------------------------------------------------------------------------
function buildStageLines(breakdown, screenplay, staging, cinematography) {
  const actorIndex = new Map(staging.actors.map((actor, index) => [actor.id, index]));
  const actorById = new Map(staging.actors.map(actor => [actor.id, actor]));
  const stageLine = new Map(staging.lines.map(line => [line.index, line]));
  const coverage = new Map((cinematography.coverage || []).map(entry => [entry.line, entry]));
  const stock = new Set(['auto', 'idle', 'speaking', 'typing', 'walk', 'wave', 'apose']);
  return screenplay.lines.map((source, index) => {
    const direction = stageLine.get(index);
    const camera = coverage.get(index);
    const actorId = direction.actorId;
    const silent = actorId === null;
    const speaker = silent ? -1 : actorIndex.get(actorId);
    if (speaker === undefined) throw new Error(`Staging actor missing for line ${index + 1}`);
    const line = {
      speaker, actorId, sceneId: direction.sceneId,
      text: silent ? '' : String(source.text).trim(),
      duration: source.duration,
      shot: camera?.shot ?? direction.shot ?? 'auto',
      ...(silent ? {silent: true} : {}),
    };
    const focus = camera?.focus ?? direction.focus;
    if (Array.isArray(focus) && focus.length) line.focus = [...new Set(focus)].filter(id => actorById.has(id));
    const zoom = camera?.zoom ?? direction.zoom;
    if (zoom !== undefined) line.zoom = zoom;
    if (direction.acting) line.acting = {...direction.acting};
    if (direction.performances) {
      const clean = {};
      for (const [id, clip] of Object.entries(direction.performances)) {
        if (actorById.has(id) && stock.has(clip)) clean[id] = clip;
      }
      if (Object.keys(clean).length) line.performances = clean;
    }
    return line;
  });
}

export function assembleEpisode({productionId, policy, briefArtifact, premise, screenplay, breakdown, assets, staging, cinematography, brief = ''}) {
  const format = briefArtifact.format;
  const briefText = String(brief || briefArtifact.brief || briefArtifact.text || premise?.logline || '');
  if (/\b(thriller|mystery|suspense|detective|whodunit|submarine)\b/i.test(briefText) && format.kind === 'comedy') format.kind = 'documentary';
  const byName = new Map(staging.actors.map(actor => [actor.name, actor.id]));
  const sceneById = new Map(staging.scenes.map(scene => [scene.id, scene]));
  const breakdownScenes = new Map(breakdown.scenes.map(scene => [scene.id, scene]));
  const looked = assignDistinctLooks(staging.actors.map(actor => ({
    id: actor.id, name: actor.name, role: actor.role, description: actor.role,
  })), {seed: productionId});
  const lookById = new Map(looked.map(character => [character.id, character]));
  const actors = staging.actors.map(actor => ({
    id: actor.id, name: actor.name,
    ...(actor.role ? {role: actor.role.slice(0, 100)} : {}),
    ...(lookById.get(actor.id)?.rig ? {rig: lookById.get(actor.id).rig} : {}),
  }));
  const scenes = staging.scenes.map(scene => {
    const info = breakdownScenes.get(scene.id) || {};
    const location = resolveSetId(info.location || 'studio');
    const placements = scene.placements.length
      ? scene.placements.map(placement => ({
        actorId: placement.actorId, x: placement.x, y: placement.y,
        ...(placement.scale !== undefined ? {scale: placement.scale} : {}),
        ...(placement.flip !== undefined ? {flip: placement.flip} : {}),
      }))
      : spreadCastPlacements(actors.map(actor => actor.id));
    return {
      id: scene.id,
      name: info.title || scene.id,
      location: locations.includes(location) ? location : 'studio',
      lighting: info.lighting || 'day',
      placements,
      props: [],
    };
  });
  const editorialMode = format.editorialMode || 'fiction';
  const id = policy?.episodeId || `sr-${String(productionId).replace(/[^a-zA-Z0-9]/g, '').slice(0, 12)}`;
  if (!/^[a-zA-Z0-9_-]{1,96}$/.test(id)) throw new Error('Generated episode id is invalid');
  let episode = {
    id,
    title: String(premise.title || briefArtifact.title).trim().slice(0, 120),
    kind: format.kind,
    cast: actors.map(actor => actor.name),
    rigs: actors.map(actor => actor.rig ?? null),
    stage: {version: 1, actors, scenes},
    lines: buildStageLines(breakdown, screenplay, staging, cinematography),
    ...(cinematography.cues?.length ? {cues: cinematography.cues} : {}),
    ...(cinematography.markers?.length ? {markers: cinematography.markers} : {}),
    studio: {version: 1, genreTag: genreTagFor(format.genre || format.kind, briefText), brief: briefText.slice(0, 240)},
    editorial: editorialMode === 'factual'
      ? {
        mode: 'factual', title: String(premise.title || briefArtifact.title).trim().slice(0, 120),
        claims: buildStageLines(breakdown, screenplay, staging, cinematography).map(line => ({
          speaker: line.speaker >= 0 ? actors[line.speaker].name : '', text: line.text, source: '', reviewed: false,
        })),
      }
      : {mode: editorialMode},
  };
  // Apply published Asset Forge items (adds prop data to the scene and pins the resource).
  const applied = [];
  for (const need of assets?.needs || []) {
    if (!need.item) continue;
    const item = {...need.item, status: 'published'};
    episode = applyItem(item, episode, {sceneId: need.sceneId});
    applied.push({key: need.key, sceneId: need.sceneId, resource: need.resource});
  }
  // Stage ids/order may have been normalised by applyItem's syncStage; keep actor refs consistent.
  episode.cast = episode.stage.actors.map(actor => actor.name);
  episode.rigs = episode.stage.actors.map(actor => actor.rig ?? null);
  for (const scene of episode.stage.scenes) {
    scene.location = locations.includes(resolveSetId(scene.location)) ? resolveSetId(scene.location) : scene.location;
    scene.props = (scene.props || []).map(prop => {
      const upgraded = upgradeHeroProp(prop);
      if (upgraded.kind === 'vector' && !upgraded.art) {
        const hero = resolveHeroProp([prop.kind, prop.label, prop.name].filter(Boolean).join(' '));
        upgraded.art = createPropArt(hero.art || upgraded.artKind || 'generic-hero', {label: prop.label || prop.name || ''});
      }
      delete upgraded.artKind;
      return clampPropToStage(upgraded);
    });
  }
  try {
    episode = applyPerformance(episode, {creative: {characters: staging.actors, screenplay, sceneDirections: {}}}, {});
  } catch { /* keep assembled performances if direction helpers reject a partial stage */ }
  try {
    episode = applyCinematography(episode, {format: format.kind === 'documentary' ? 'documentary' : format.kind === 'talk' ? 'interview' : undefined}).episode ?? episode;
  } catch { /* keep authored coverage if the camera director cannot plan this stage */ }
  clampEpisodeCamera(episode);
  // Verify speaker mapping by actorId (applyItem does not reorder actors, but be explicit).
  for (const line of episode.lines) {
    if (line.actorId === null) continue;
    const index = episode.stage.actors.findIndex(actor => actor.id === line.actorId);
    if (index < 0) throw new Error(`Episode line references unknown actor ${line.actorId}`);
    line.speaker = index;
  }
  let clean = episodeValidator(episode);
  try {
    let qa = runQA(clean, {creative: {characters: staging.actors}}, {});
    let passes = 0;
    while (passes < 2 && (qa.issues || []).some(issue => /^(camera\.framing|props\.floating|overlap\.actors|visual\.asset\.missing)/.test(issue.id || ''))) {
      const repaired = repairCreative({creative: {}}, clean, qa, {});
      clean = episodeValidator(repaired.episode || clean);
      qa = runQA(clean, {creative: {characters: staging.actors}}, {});
      passes++;
    }
  } catch { /* visual repair is bounded and must not block a valid episode */ }
  return {episode: clean, applied};
}
