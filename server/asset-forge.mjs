// Asset Forge: durable request -> deterministic generation -> validation ->
// review draft -> publication -> fulfilled request pin, built on the existing
// creative library request queue. The forge never bypasses library validation
// or revision checks: every write goes through the library API.
import {randomUUID} from 'node:crypto';
import {
  FORGE_VERSION, FORGE_TYPES, FORGE_LICENSE, normalizeSpec, specHashOf,
  contentHash, normalizeCandidateData, generateAsset, candidateIdForSpecHash, findReusable,
  forgeKeyTag, canonicalJson, sha256Hex, listPresets
} from '../lib/asset-forge.mjs';

export {FORGE_VERSION, FORGE_TYPES, listPresets, forgeKeyTag};

const MAX_REQUEST_BYTES = 16000; // library hard limit is 16384 for the serialized request
const MAX_DIAGNOSTICS = 6;
const MAX_DIAGNOSTIC_CHARS = 240;
const DEFAULT_MAX_ATTEMPTS = 3;
const CLOSED = new Set(['fulfilled', 'failed', 'cancelled']);
const ACTIVE = new Set(['open', 'generating', 'review']);
const FORGE_STATUSES = ['open', 'generating', 'review', 'fulfilled', 'failed', 'cancelled'];
const POLICIES = ['review', 'autoPublish'];
const SUBMIT_FIELDS = ['id', 'type', 'description', 'spec', 'preset', 'priority', 'requestedBy', 'reviewPolicy', 'idempotencyKey', 'autoRun'];
const REQUEST_ID = /^[\w-][\w.-]{0,127}$/;
const UNSAFE_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
const STAGES = ['generate', 'validate', 'save', 'publish', 'recover'];

function httpError(status, message) {
  return Object.assign(new Error(message), {status});
}
function isRecord(value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}
function textValue(value, label, max) {
  if (typeof value !== 'string') throw httpError(400, `${label} must be text`);
  if (/[\u0000-\u001f\u007f]/.test(value)) throw httpError(400, `${label} contains control characters`);
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > max) throw httpError(400, `${label} must be 1–${max} characters`);
  return trimmed;
}
function requestId(value, label = 'request id') {
  if (typeof value !== 'string' || !REQUEST_ID.test(value) || value.includes('..') || UNSAFE_KEYS.has(value)) {
    throw httpError(400, `Invalid ${label}`);
  }
  return value;
}
function foldDescription(value) {
  return String(value).normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ');
}
function headerValue(headers, name) {
  if (!headers) return undefined;
  if (typeof headers.get === 'function') {
    const value = headers.get(name);
    return value === null ? undefined : value;
  }
  const key = Object.keys(headers).find(entry => entry.toLowerCase() === name);
  if (key === undefined) return undefined;
  const value = headers[key];
  return Array.isArray(value) ? value[0] : value;
}

export function createForge(librarySource, options = {}) {
  if (!options || typeof options !== 'object') throw new TypeError('Forge options must be an object');
  const nowFn = typeof options.now === 'function' ? options.now : () => Date.now();
  const maxAttempts = options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 10) {
    throw new RangeError('Forge maxAttempts must be an integer from 1 to 10');
  }
  const defaultReviewPolicy = options.defaultReviewPolicy ?? 'review';
  if (!POLICIES.includes(defaultReviewPolicy)) throw new RangeError(`Forge defaultReviewPolicy must be one of ${POLICIES.join(', ')}`);
  const defaultActor = options.actor !== undefined ? textValue(options.actor, 'actor', 64) : 'studio';
  const injectedGenerate = options.generate;
  if (injectedGenerate !== undefined && typeof injectedGenerate !== 'function') {
    throw new TypeError('Forge generate option must be a function');
  }

  let openedLibrary = null;
  function lib() {
    if (openedLibrary) return openedLibrary;
    if (typeof librarySource === 'function' && typeof librarySource.close === 'function') openedLibrary = librarySource;
    else if (typeof librarySource === 'function') openedLibrary = librarySource();
    else if (typeof librarySource?.library === 'function') openedLibrary = librarySource.library;
    else if (typeof librarySource === 'function') openedLibrary = librarySource;
    if (typeof openedLibrary !== 'function') throw new TypeError('createForge requires a library function or a function returning one');
    return openedLibrary;
  }

  // -------------------------------------------------------------------------
  // Library access helpers (all synchronous; every write re-reads revision)
  // -------------------------------------------------------------------------
  function libraryState() {
    return lib()(new URLSearchParams({status: 'all', limit: 1}));
  }
  function currentRevision() {
    return libraryState().revision;
  }
  function readItems(params) {
    return lib()(new URLSearchParams({status: 'all', ...params})).items;
  }
  function readItem(ref) {
    if (!isRecord(ref) || typeof ref.id !== 'string' || typeof ref.version !== 'string' || !REQUEST_ID.test(ref.id)) return null;
    const page = lib()(new URLSearchParams({status: 'all', id: ref.id, version: ref.version, limit: 5}));
    return page.items.find(item => item.id === ref.id && item.version === ref.version) ?? null;
  }
  function writeLibrary(action, fields) {
    const api = lib();
    const revision = api(new URLSearchParams({status: 'all', limit: 1})).revision;
    return api(new URLSearchParams('status=all'), {revision, action, ...fields}, ['edit']);
  }
  function requireEdit(scopes) {
    if (!Array.isArray(scopes) || !scopes.includes('edit')) throw httpError(403, 'Requires edit permission');
  }
  function assertRevision(expected) {
    if (expected === undefined || expected === null) return;
    if (!Number.isInteger(expected) || expected < 0) throw httpError(400, 'revision must be a non-negative integer');
    const current = currentRevision();
    if (expected !== current) throw httpError(409, `Stale library revision; current revision is ${current}`);
  }
  function resolveActor(value) {
    if (value === undefined || value === null || value === '') return defaultActor;
    return textValue(value, 'actor', 64);
  }
  function requestView(id) {
    const requested = requestId(id);
    const page = libraryState();
    const request = page.requests.find(entry => entry.id === requested);
    if (!request) throw httpError(404, `Unknown request "${requested}"`);
    return {revision: page.revision, request};
  }
  function view(id) {
    const {revision, request} = requestView(id);
    const ref = request.candidate ?? request.resource ?? null;
    return {
      revision, request, item: ref ? readItem(ref) : null,
      candidate: request.candidate ?? null, resource: request.resource ?? null,
      evidence: request.evidence ?? null,
      diagnostics: Array.isArray(request.diagnostics) ? request.diagnostics : [],
      reused: request.resolution === 'reused',
      ...(request.resolution ? {resolution: request.resolution} : {})
    };
  }
  function list() {
    const page = libraryState();
    const requests = page.requests.filter(isForgeRequest);
    const counts = Object.fromEntries(FORGE_STATUSES.map(status => [status, 0]));
    for (const request of requests) counts[request.status] = (counts[request.status] ?? 0) + 1;
    return {revision: page.revision, total: requests.length, counts, requests};
  }
  function isForgeRequest(request) {
    return isRecord(request) && (typeof request.forge === 'string' || request.specHash !== undefined || request.generatorVersion !== undefined);
  }

  // -------------------------------------------------------------------------
  // Request entry helpers
  // -------------------------------------------------------------------------
  function cleanDiagnostic(attempt, stage, message) {
    const text = String(message ?? 'Generation failed').replace(/[\u0000-\u001f\u007f]+/g, ' ')
      .replace(/\s+/g, ' ').trim().slice(0, MAX_DIAGNOSTIC_CHARS) || 'Generation failed';
    return {
      attempt: Number.isInteger(attempt) ? attempt : 0,
      at: nowFn(),
      stage: STAGES.includes(stage) ? stage : 'generate',
      message: text
    };
  }
  function normalizeDiagnostics(listValue, maxEntries = MAX_DIAGNOSTICS, maxChars = MAX_DIAGNOSTIC_CHARS) {
    if (!Array.isArray(listValue)) return [];
    return listValue.slice(-maxEntries).map(entry => ({
      attempt: Number.isInteger(entry?.attempt) ? entry.attempt : 0,
      at: Number.isFinite(entry?.at) ? entry.at : 0,
      stage: STAGES.includes(entry?.stage) ? entry.stage : 'generate',
      message: String(entry?.message ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').slice(0, maxChars)
    }));
  }
  function appendDiagnostic(existing, entry) {
    return [...normalizeDiagnostics(existing), entry].slice(-MAX_DIAGNOSTICS);
  }
  function checkRequestSize(request) {
    const bytes = Buffer.byteLength(JSON.stringify({...request, created: 1, updated: 1}));
    if (bytes > MAX_REQUEST_BYTES) throw httpError(413, `Request is ${bytes} bytes; the limit is 16 KiB`);
  }
  function fitPatch(request, patch) {
    const fitted = {...patch};
    const size = () => Buffer.byteLength(JSON.stringify({...request, ...fitted, created: 1, updated: 1}));
    if (size() <= MAX_REQUEST_BYTES) return fitted;
    const source = Array.isArray(fitted.diagnostics) ? fitted.diagnostics : (Array.isArray(request.diagnostics) ? request.diagnostics : []);
    for (const [entries, chars] of [[4, MAX_DIAGNOSTIC_CHARS], [2, 160], [1, 80], [0, 0]]) {
      if (Array.isArray(fitted.diagnostics) || entries !== MAX_DIAGNOSTICS) {
        fitted.diagnostics = normalizeDiagnostics(source, entries, chars);
        if (size() <= MAX_REQUEST_BYTES) return fitted;
      }
    }
    if (fitted.evidence !== undefined) {
      const evidence = isRecord(fitted.evidence) ? fitted.evidence : {};
      const minimal = {};
      for (const key of ['generator', 'generatorVersion', 'specHash', 'type', 'hash', 'candidate', 'reuse']) {
        if (evidence[key] !== undefined) minimal[key] = evidence[key];
      }
      if (Array.isArray(evidence.validated)) minimal.validated = evidence.validated.slice(0, 6);
      if (isRecord(evidence.reuse)) minimal.reuse = {matchedBy: evidence.reuse.matchedBy, resource: evidence.reuse.resource};
      fitted.evidence = minimal;
      if (size() <= MAX_REQUEST_BYTES) return fitted;
      fitted.evidence = null;
      if (size() <= MAX_REQUEST_BYTES) return fitted;
    }
    if (fitted.lastError !== undefined) {
      delete fitted.lastError;
      if (size() <= MAX_REQUEST_BYTES) return fitted;
    }
    if (fitted.approvedBy !== undefined) {
      delete fitted.approvedBy;
      if (size() <= MAX_REQUEST_BYTES) return fitted;
    }
    throw httpError(413, 'Request exceeds 16 KiB');
  }
  function updateRequest(current, patch) {
    const fitted = fitPatch(current, patch);
    const result = writeLibrary('update', {request: {id: current.id, ...fitted}});
    const stored = result.requests.find(entry => entry.id === current.id);
    if (!stored) throw httpError(500, 'Request update did not persist');
    return stored;
  }
  function createRequest(entry) {
    const result = writeLibrary('request', {request: entry});
    let stored = result.requests.find(candidate => candidate.id === entry.id);
    if (!stored) {
      // The library deduplicates active requests by normalized type + description.
      stored = result.requests.find(candidate => !CLOSED.has(candidate.status) &&
        candidate.type === entry.type && foldDescription(candidate.description) === foldDescription(entry.description));
    }
    return {stored, result};
  }
  function findOwnedRows(request) {
    const rows = new Map();
    const collect = listValue => {
      for (const row of listValue) {
        if (row?.provenance?.requestId === request.id && row.provenance?.generator === 'asset-forge') {
          rows.set(`${row.id}@${row.version}`, row);
        }
      }
    };
    if (request.specHash && FORGE_TYPES.includes(request.type)) {
      const expectedId = candidateIdForSpecHash(request.specHash, request.type, request.generatorVersion ?? FORGE_VERSION);
      try { collect(readItems({id: expectedId, limit: 500})); } catch {}
    }
    try { collect(readItems({q: request.id, limit: 500})); } catch {}
    return [...rows.values()].sort((a, b) =>
      a.id.localeCompare(b.id) || compareVersions(a.version, b.version));
  }
  function compareVersions(a, b) {
    const left = String(a).split('.').map(Number), right = String(b).split('.').map(Number);
    for (let i = 0; i < 3; i++) if ((left[i] ?? 0) !== (right[i] ?? 0)) return (left[i] ?? 0) - (right[i] ?? 0);
    return 0;
  }
  function deleteRows(rows) {
    const removed = [];
    for (const row of rows) {
      if (row.status !== 'review' && row.status !== 'draft') continue;
      try {
        writeLibrary('delete', {id: row.id, version: row.version});
        removed.push({id: row.id, version: row.version});
      } catch {}
    }
    return removed;
  }
  function cleanupOwnedDrafts(request) {
    return deleteRows(findOwnedRows(request));
  }

  // -------------------------------------------------------------------------
  // Restart recovery: rehydrate forge requests from request entries, owned
  // candidate rows and published rows; clean up drafts of closed requests.
  // -------------------------------------------------------------------------
  function reconcile(request) {
    if (!isForgeRequest(request) || request.status === 'fulfilled') return;
    const rows = findOwnedRows(request);
    const mutable = rows.filter(row => row.status === 'review' || row.status === 'draft');
    if (request.status === 'failed' || request.status === 'cancelled') {
      deleteRows(mutable);
      return;
    }
    if (request.status !== 'generating' && request.status !== 'review') return;
    const candidates = rows.filter(row => ['published', 'deprecated'].includes(row.status));
    const pinOf = row => ({id: row.id, version: row.version});
    const preferred = listValue => {
      const wanted = request.candidate;
      return (wanted && listValue.find(row => row.id === wanted.id && row.version === wanted.version)) ||
        listValue.slice().sort((a, b) => compareVersions(a.version, b.version) || a.id.localeCompare(b.id))[0];
    };
    if (candidates.length) {
      const row = preferred(candidates);
      if (!row) return;
      const pin = pinOf(row);
      const at = nowFn();
      const validated = [...new Set([...(Array.isArray(request.evidence?.validated) ? request.evidence.validated : []), 'library:published'])];
      const evidence = {
        ...(isRecord(request.evidence) ? request.evidence : {}),
        generator: 'asset-forge', generatorVersion: request.generatorVersion ?? FORGE_VERSION,
        specHash: request.specHash, type: request.type, hash: row.hash, candidate: pin,
        validated, published: pin
      };
      updateRequest(request, {
        status: 'fulfilled', resource: pin, candidate: pin, resolution: 'generated', reused: false,
        evidence, publishedAt: request.publishedAt ?? at, resolvedAt: request.resolvedAt ?? at,
        recoveredAt: at, updatedAt: at
      });
      return;
    }
    if (mutable.length) {
      const row = preferred(mutable);
      if (!row) return;
      const pin = pinOf(row);
      const at = nowFn();
      if (request.reviewPolicy === 'autoPublish') {
        try { writeLibrary('publish', pin); } catch { return; }
        const publishedRow = readItem(pin);
        if (!publishedRow) return;
        const evidence = {
          ...(isRecord(request.evidence) ? request.evidence : {}),
          generator: 'asset-forge', generatorVersion: request.generatorVersion ?? FORGE_VERSION,
          specHash: request.specHash, type: request.type, hash: publishedRow.hash, candidate: pin,
          validated: [...new Set([...(Array.isArray(request.evidence?.validated) ? request.evidence.validated : []),
            'library:preview', 'library:review-draft', 'library:published'])],
          published: pin
        };
        updateRequest(request, {
          status: 'fulfilled', resource: pin, candidate: pin, resolution: 'generated', reused: false,
          evidence, generatedAt: request.generatedAt ?? at, publishedAt: at, resolvedAt: at,
          approvedBy: 'policy:autoPublish', recoveredAt: at, updatedAt: at
        });
        return;
      }
      if (request.status === 'review' && request.candidate?.id === row.id && request.candidate?.version === row.version && row.status === 'review') return;
      const evidence = isRecord(request.evidence) ? request.evidence : {
        generator: 'asset-forge', generatorVersion: request.generatorVersion ?? FORGE_VERSION,
        specHash: request.specHash, type: request.type, hash: row.hash, candidate: pin,
        validated: ['library:preview', 'library:review-draft', 'recovered:draft'],
        checks: ['recover:existing-draft'], license: FORGE_LICENSE.name
      };
      updateRequest(request, {
        status: 'review', candidate: pin, evidence, generatedAt: request.generatedAt ?? at,
        recoveredAt: at, updatedAt: at
      });
      return;
    }
    const attempts = Number.isInteger(request.attempts) && request.attempts >= 0 ? request.attempts : 0;
    const at = nowFn();
    if (request.status === 'review') {
      if (attempts < maxAttempts) {
        const diagnostic = cleanDiagnostic(attempts, 'recover', 'Review draft was missing during recovery; request reopened');
        updateRequest(request, {
          status: 'open', diagnostics: appendDiagnostic(request.diagnostics, diagnostic),
          recoveredAt: at, updatedAt: at
        });
      } else {
        const diagnostic = cleanDiagnostic(attempts, 'recover', 'Review draft was missing and the attempt budget is spent');
        updateRequest(request, {
          status: 'failed', diagnostics: appendDiagnostic(request.diagnostics, diagnostic),
          failedAt: at, lastError: diagnostic.message, recoveredAt: at, updatedAt: at
        });
      }
      return;
    }
    // status === 'generating' without a candidate row: interrupted attempt.
    if (attempts >= maxAttempts) {
      const diagnostic = cleanDiagnostic(attempts, 'recover', 'Interrupted generation used the full attempt budget without a saved candidate');
      updateRequest(request, {
        status: 'failed', diagnostics: appendDiagnostic(request.diagnostics, diagnostic),
        failedAt: at, lastError: diagnostic.message, recoveredAt: at, updatedAt: at
      });
    }
  }
  function recover() {
    const summary = {repaired: [], errors: []};
    const page = libraryState();
    for (const request of page.requests) {
      if (!isForgeRequest(request)) continue;
      try {
        const before = JSON.stringify(request);
        reconcile(request);
        const after = libraryState().requests.find(entry => entry.id === request.id);
        if (after && JSON.stringify(after) !== before) summary.repaired.push(request.id);
      } catch (error) {
        summary.errors.push({id: request.id, message: error?.message ?? String(error)});
      }
    }
    return summary;
  }
  let recovered = false;
  function ensureReady() {
    if (recovered) return;
    recover();
    recovered = true;
  }

  // -------------------------------------------------------------------------
  // Submit
  // -------------------------------------------------------------------------
  function parseSubmit(input, opts = {}) {
    if (!isRecord(input)) throw httpError(400, 'Expected request object');
    for (const key of Object.keys(input)) {
      if (!SUBMIT_FIELDS.includes(key)) throw httpError(400, `Unexpected request field "${key}"`);
    }
    const type = input.type;
    if (typeof type !== 'string' || !FORGE_TYPES.includes(type)) {
      throw httpError(400, `Forge supports ${FORGE_TYPES.join(', ')} requests`);
    }
    if (typeof input.description !== 'string') throw httpError(400, 'Request description must be 1–4000 characters');
    if (input.description.length > 4000 || !input.description.trim()) throw httpError(400, 'Request description must be 1–4000 characters');
    if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(input.description)) throw httpError(400, 'Request description contains control characters');
    const description = input.description.trim();
    if (input.spec !== undefined && !isRecord(input.spec)) throw httpError(400, 'Spec must be an object');
    if (input.preset !== undefined && typeof input.preset !== 'string') throw httpError(400, 'preset must be text');
    const specInput = {...(isRecord(input.spec) ? input.spec : {})};
    if (input.preset !== undefined) {
      if (specInput.preset !== undefined && specInput.preset !== input.preset) throw httpError(400, 'Conflicting preset values');
      specInput.preset = input.preset;
    }
    if (specInput.type === undefined) specInput.type = type;
    let spec;
    try {
      spec = normalizeSpec(specInput, {brief: description, type});
    } catch (error) {
      throw httpError(Number.isInteger(error?.status) ? error.status : 400, error?.message ?? 'Invalid spec');
    }
    const specHash = specHashOf(spec);
    const reviewPolicy = input.reviewPolicy ?? opts.defaultReviewPolicy ?? defaultReviewPolicy;
    if (!POLICIES.includes(reviewPolicy)) throw httpError(400, "reviewPolicy must be 'review' or 'autoPublish'");
    let priority = input.priority ?? 'normal';
    if (typeof priority === 'string') {
      priority = priority.trim();
      if (!priority || priority.length > 32 || /[\u0000-\u001f\u007f]/.test(priority)) throw httpError(400, 'priority must be 1–32 characters');
    } else if (typeof priority !== 'number' || !Number.isFinite(priority)) {
      throw httpError(400, 'Invalid priority');
    }
    const requestedBy = input.requestedBy !== undefined
      ? textValue(input.requestedBy, 'requestedBy', 64)
      : resolveActor(opts.actor);
    let idempotencyKey;
    if (input.idempotencyKey !== undefined) {
      if (typeof input.idempotencyKey !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(input.idempotencyKey) || input.idempotencyKey.includes('..')) {
        throw httpError(400, 'Invalid idempotencyKey');
      }
      idempotencyKey = input.idempotencyKey;
    }
    let id;
    if (input.id !== undefined) id = requestId(input.id);
    else if (idempotencyKey) id = `forge-${sha256Hex(`idempotency\n${idempotencyKey}`).slice(0, 24)}`;
    else id = `forge-${randomUUID()}`;
    if (input.autoRun !== undefined && typeof input.autoRun !== 'boolean') throw httpError(400, 'autoRun must be true or false');
    return {
      id, type, description, spec, specHash, reviewPolicy, priority, requestedBy,
      idempotencyKey, autoRun: input.autoRun === true
    };
  }
  function findDuplicate(requests, parsed) {
    if (parsed.idempotencyKey) {
      const hit = requests.find(entry => entry.idempotencyKey === parsed.idempotencyKey);
      if (hit) {
        if (hit.specHash !== undefined && hit.specHash !== parsed.specHash) {
          throw httpError(409, `Idempotency key "${parsed.idempotencyKey}" was already used with a different spec`);
        }
        return {kind: 'idempotency', request: hit};
      }
    }
    const byId = requests.find(entry => entry.id === parsed.id);
    if (byId) {
      if (byId.specHash === undefined) throw httpError(409, `Request ID "${parsed.id}" is already in use`);
      if (byId.specHash !== parsed.specHash) throw httpError(409, `Request ID "${parsed.id}" already exists with a different spec`);
      if (byId.idempotencyKey !== undefined && parsed.idempotencyKey !== undefined && byId.idempotencyKey !== parsed.idempotencyKey) {
        throw httpError(409, `Request ID "${parsed.id}" already exists with a different idempotency key`);
      }
      return {kind: 'id', request: byId};
    }
    const briefKey = `${parsed.type} ${foldDescription(parsed.description)}`;
    for (const hit of requests) {
      if (CLOSED.has(hit.status)) continue;
      if (hit.type !== parsed.type || foldDescription(hit.description) !== foldDescription(parsed.description)) continue;
      if (hit.specHash !== undefined && hit.specHash !== parsed.specHash) {
        throw httpError(409, `An active request with the same brief already exists (${hit.id}) with a different spec`);
      }
      return {kind: hit.forge !== undefined ? 'brief' : 'legacy', request: hit};
    }
    const sameSpec = requests.find(entry => ACTIVE.has(entry.status) && isForgeRequest(entry) && entry.specHash === parsed.specHash);
    if (sameSpec) return {kind: 'spec', request: sameSpec};
    return null;
  }
  function submit(input, opts = {}) {
    ensureReady();
    const scopes = opts.scopes ?? ['edit'];
    requireEdit(scopes);
    const actor = resolveActor(opts.actor);
    const parsed = parseSubmit(input, {actor});
    if (opts.revision !== undefined) assertRevision(opts.revision);
    const autoRun = opts.autoRun !== undefined ? opts.autoRun === true : parsed.autoRun;
    const page = libraryState();
    const duplicate = findDuplicate(page.requests, parsed);
    if (duplicate) {
      const base = {...view(duplicate.request.id), created: false, duplicate: true, matchedBy: duplicate.kind};
      // Replaying an execute against a terminal failure/cancellation returns the
      // durable state instead of trying to generate it again.
      if (autoRun && !['failed', 'cancelled'].includes(duplicate.request.status)) {
        return {...run(duplicate.request.id, {scopes, actor}, {skipRevision: true}), created: false, duplicate: true, matchedBy: duplicate.kind};
      }
      return base;
    }
    const submittedAt = nowFn();
    const entry = {
      id: parsed.id, type: parsed.type, description: parsed.description, status: 'open',
      priority: parsed.priority, requestedBy: parsed.requestedBy, reviewPolicy: parsed.reviewPolicy,
      spec: parsed.spec, specHash: parsed.specHash, generatorVersion: FORGE_VERSION, forge: FORGE_VERSION,
      attempts: 0, diagnostics: [], submittedAt, updatedAt: submittedAt,
      ...(parsed.idempotencyKey ? {idempotencyKey: parsed.idempotencyKey} : {})
    };
    checkRequestSize(entry);
    const {stored} = createRequest(entry);
    if (!stored) throw httpError(500, 'Request was not persisted');
    if (stored.id !== parsed.id) {
      const base = {...view(stored.id), created: false, duplicate: true, matchedBy: 'library'};
      if (autoRun) return {...run(stored.id, {scopes, actor}, {skipRevision: true}), created: false, duplicate: true, matchedBy: 'library'};
      return base;
    }
    const base = {...view(parsed.id), created: true};
    if (autoRun) return {...run(parsed.id, {scopes, actor}, {skipRevision: true}), created: true};
    return base;
  }

  // -------------------------------------------------------------------------
  // Generation attempt
  // -------------------------------------------------------------------------
  function stageFail(stage, error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    failure.stage = stage;
    throw failure;
  }
  function reusePool(candidate, specHash) {
    const queries = [
      {status: 'published', type: candidate.type, q: candidate.hash, limit: 50},
      {status: 'published', type: candidate.type, q: forgeKeyTag(specHash), limit: 50},
      {status: 'published', type: candidate.type, q: candidate.name, limit: 50}
    ];
    const found = new Map();
    for (const query of queries) {
      if (!query.q || String(query.q).length > 500) continue;
      try {
        for (const item of readItems(query)) found.set(`${item.id}@${item.version}`, item);
      } catch {}
    }
    return [...found.values()];
  }
  function pickSlot(rows, {requestId: owner, hash}) {
    const owned = rows.filter(row => row.provenance?.requestId === owner &&
      row.provenance?.generator === 'asset-forge' && ['draft', 'review'].includes(row.status))
      .sort((a, b) => compareVersions(a.version, b.version) || a.id.localeCompare(b.id));
    if (owned.length) return {version: owned[0].version, existing: owned[0]};
    const used = new Set(rows.map(row => row.version));
    for (let patch = 0; patch < 100; patch++) {
      const version = `1.0.${patch}`;
      if (!used.has(version)) return {version, existing: null};
    }
    throw new Error('No free candidate version');
  }
  function stripRow(row) {
    const copy = {...row};
    delete copy.status;
    delete copy.favorite;
    delete copy.uses;
    delete copy.lastUsed;
    return copy;
  }
  function sameContent(left, right) {
    try {
      return JSON.stringify(canonicalJson(stripRow(left))) === JSON.stringify(canonicalJson(stripRow(right)));
    } catch {
      return false;
    }
  }
  function defaultDescription(spec) {
    return `Deterministic studio ${spec.type} generated by Asset Forge ${FORGE_VERSION}` +
      `${spec.preset ? ` from the ${spec.preset} preset` : ''} using a declarative specification.`;
  }
  function attempt(request, spec, specHash, {autoPublish}) {
    let stage = 'generate';
    try {
      const type = spec.type;
      const defaults = generateAsset(spec, {requestId: request.id, brief: request.description});
      let raw;
      if (injectedGenerate) {
        try {
          raw = injectedGenerate(spec, {requestId: request.id, brief: request.description, candidateId: defaults.id});
        } catch (error) {
          stageFail('generate', error);
        }
      } else raw = defaults;
      stage = 'validate';
      if (!isRecord(raw)) stageFail('validate', new Error('Generator did not return an item object'));
      let data;
      try {
        data = normalizeCandidateData(type, raw.data === undefined ? defaults.data : raw.data);
      } catch (error) {
        stageFail('validate', error);
      }
      const hash = contentHash(type, data);
      const id = raw.id !== undefined ? raw.id : defaults.id;
      if (typeof id !== 'string' || !REQUEST_ID.test(id) || id.includes('..') || UNSAFE_KEYS.has(id)) {
        stageFail('validate', new Error('Candidate has an invalid ID'));
      }
      const name = raw.name !== undefined ? raw.name : defaults.name;
      if (typeof name !== 'string' || !name.trim() || name.length > 160) stageFail('validate', new Error('Candidate name must be 1–160 characters'));
      const rawTags = raw.tags !== undefined ? raw.tags : defaults.tags;
      const tags = [...new Set([
        ...(Array.isArray(rawTags) ? rawTags.filter(tag => typeof tag === 'string' && tag.trim()).map(tag => tag.trim().slice(0, 64)) : []),
        'forge', `forge:${type}`, forgeKeyTag(specHash)
      ])].slice(0, 50);
      const description = typeof raw.description === 'string' && raw.description.trim()
        ? raw.description.trim().slice(0, 4000)
        : (defaults.description ?? defaultDescription(spec));
      const rawProvenance = isRecord(raw.provenance) ? raw.provenance : {};
      const provenance = {
        source: typeof rawProvenance.source === 'string' && rawProvenance.source.trim() ? rawProvenance.source.trim().slice(0, 120) : 'Studio original',
        generator: 'asset-forge', generatorVersion: FORGE_VERSION,
        requestId: request.id, specHash,
        ...(spec.preset ? {preset: spec.preset} : {}),
        brief: (typeof rawProvenance.brief === 'string' ? rawProvenance.brief : request.description).slice(0, 200)
      };
      const license = (isRecord(raw.license) || typeof raw.license === 'string') ? raw.license : {...FORGE_LICENSE};
      const review = {source: 'asset-forge', policy: request.reviewPolicy, requestId: request.id, specHash, generatorVersion: FORGE_VERSION};
      const candidate = {id, type, name: name.trim(), tags, data, hash};

      // Reuse before generating any new row: hash, forge spec tag, then name+tags.
      const publishedPool = reusePool(candidate, specHash);
      const reuse = findReusable(publishedPool, candidate, specHash, {reuse: spec.reuse !== false});
      if (reuse) {
        const pin = {id: reuse.item.id, version: reuse.item.version};
        const at = nowFn();
        const owned = reuse.item.provenance?.requestId === request.id && reuse.item.provenance?.generator === 'asset-forge';
        const evidence = {
          generator: 'asset-forge', generatorVersion: FORGE_VERSION, specHash, type,
          hash: reuse.item.hash, candidate: pin, preset: spec.preset ?? null,
          validated: ['library:published'],
          checks: [owned ? 'recover:published-candidate' : `reuse:${reuse.matchedBy}`],
          reuse: {matchedBy: owned ? 'own-candidate' : reuse.matchedBy, resource: pin, hash: reuse.item.hash, name: reuse.item.name},
          license: typeof reuse.item.license === 'string' ? reuse.item.license : (reuse.item.license?.name ?? FORGE_LICENSE.name)
        };
        if (owned) {
          updateRequest(request, {
            status: 'fulfilled', resource: pin, candidate: pin, resolution: 'generated', reused: false,
            evidence, generatedAt: request.generatedAt ?? at, publishedAt: request.publishedAt ?? at,
            resolvedAt: request.resolvedAt ?? at, updatedAt: at
          });
          return {reused: false, recoveredPublication: true};
        }
        updateRequest(request, {
          status: 'fulfilled', resource: pin, candidate: pin, resolution: 'reused', reused: true,
          evidence, resolvedAt: at, updatedAt: at
        });
        return {reused: true, matchedBy: reuse.matchedBy};
      }

      stage = 'validate';
      const draftBase = {
        id, version: '1.0.0', type, name: candidate.name, description, tags, data,
        dependencies: [], provenance, license, review
      };
      let slot;
      try {
        const rows = readItems({id, limit: 500});
        slot = pickSlot(rows, {requestId: request.id, hash});
      } catch (error) {
        stageFail('save', error);
      }
      let preview;
      try {
        const revision = currentRevision();
        preview = lib()(new URLSearchParams('status=all'),
          {revision, action: 'save', item: {...draftBase, version: slot.version, status: 'review'}, preview: true}, ['edit']);
      } catch (error) {
        stageFail('validate', error);
      }
      const previewItem = preview.items.find(item => item.id === id && item.version === slot.version);
      if (!previewItem) stageFail('validate', new Error('Library preview did not return the candidate'));
      if (previewItem.hash !== hash) stageFail('validate', new Error('Candidate content hash changed during library validation'));
      const clean = stripRow(previewItem);
      const adopted = Boolean(slot.existing && slot.existing.status === 'review' && slot.existing.hash === hash && sameContent(slot.existing, clean));
      if (!adopted) {
        stage = 'save';
        try {
          writeLibrary('save', {item: {...clean, status: 'review'}});
        } catch (error) {
          stageFail('save', error);
        }
      }
      const generatedAt = nowFn();
      const pin = {id, version: slot.version};
      const evidence = {
        generator: 'asset-forge', generatorVersion: FORGE_VERSION, specHash, type, hash,
        candidate: pin, preset: spec.preset ?? null,
        validated: adopted ? ['library:preview', 'recovered:draft'] : ['library:preview', 'library:review-draft'],
        checks: ['spec:schema', 'spec:types', 'library:normalize', 'library:preview'],
        provenance: {
          source: provenance.source, generator: provenance.generator,
          generatorVersion: provenance.generatorVersion, requestId: provenance.requestId, specHash: provenance.specHash
        },
        license: isRecord(license) ? (license.name ?? FORGE_LICENSE.name) : license,
        reviewPolicy: request.reviewPolicy
      };
      if (autoPublish) {
        stage = 'publish';
        try {
          writeLibrary('publish', pin);
        } catch (error) {
          stageFail('publish', error);
        }
        evidence.validated = [...new Set([...evidence.validated, 'library:published'])];
        const publishedAt = nowFn();
        updateRequest(request, {
          status: 'fulfilled', candidate: pin, resource: pin, resolution: 'generated', reused: false,
          evidence, generatedAt, publishedAt, resolvedAt: publishedAt, approvedBy: 'policy:autoPublish',
          updatedAt: publishedAt
        });
        return {reused: false};
      }
      stage = 'save';
      updateRequest(request, {
        status: 'review', candidate: pin, evidence, generatedAt, updatedAt: generatedAt
      });
      return {reused: false};
    } catch (error) {
      if (!error.stage) error.stage = stage;
      throw error;
    }
  }

  // -------------------------------------------------------------------------
  // Run: drive an open (or interrupted) request through bounded attempts
  // -------------------------------------------------------------------------
  function run(id, opts = {}, internal = {}) {
    ensureReady();
    const scopes = opts.scopes ?? ['edit'];
    requireEdit(scopes);
    const actor = resolveActor(opts.actor);
    if (opts.autoPublish !== undefined && typeof opts.autoPublish !== 'boolean') throw httpError(400, 'autoPublish must be true or false');
    if (!internal.skipRevision) assertRevision(opts.revision);
    let {request} = requestView(id);
    if (request.status === 'fulfilled') return {...view(id), ran: false, actor};
    if (request.status === 'cancelled' || request.status === 'failed') {
      throw httpError(409, `Request is ${request.status} and cannot be generated`);
    }
    if (request.status === 'review') {
      const row = request.candidate ? readItem(request.candidate) : null;
      if (row) return {...view(id), ran: false, actor};
      reconcile(request);
      request = requestView(id).request;
      if (request.status === 'review') return {...view(id), ran: false, actor};
      if (request.status !== 'open') throw httpError(409, `Request is ${request.status} and cannot be generated`);
    }
    if (request.status !== 'open' && request.status !== 'generating') {
      throw httpError(409, `Request status "${request.status}" cannot be generated`);
    }
    const policy = POLICIES.includes(request.reviewPolicy) ? request.reviewPolicy : defaultReviewPolicy;
    if (opts.autoPublish === true && policy !== 'autoPublish') {
      throw httpError(403, 'Review policy requires explicit approval; autoPublish is not allowed for this request');
    }
    // Revalidate the stored declarative spec (or derive one for a legacy manual request).
    let spec, specHash;
    if (request.spec !== undefined) {
      try {
        spec = normalizeSpec(request.spec, {brief: request.description, type: request.type});
      } catch (error) {
        throw httpError(Number.isInteger(error?.status) ? error.status : 400, error?.message ?? 'Invalid stored spec');
      }
      const computed = specHashOf(spec);
      if (request.specHash !== undefined && computed !== request.specHash) {
        throw httpError(400, 'Stored spec does not match its recorded hash');
      }
      specHash = request.specHash ?? computed;
    } else {
      try {
        spec = normalizeSpec({type: request.type}, {brief: request.description, type: request.type});
      } catch (error) {
        throw httpError(Number.isInteger(error?.status) ? error.status : 400, error?.message ?? 'Cannot derive a spec from this request');
      }
      specHash = specHashOf(spec);
    }
    let current = request;
    let attempts = Number.isInteger(current.attempts) && current.attempts >= 0 ? current.attempts : 0;
    if (attempts >= maxAttempts) {
      const at = nowFn();
      const diagnostic = cleanDiagnostic(attempts, 'recover', 'Attempt budget is already spent');
      current = updateRequest(current, {
        status: 'failed', diagnostics: appendDiagnostic(current.diagnostics, diagnostic),
        failedAt: at, lastError: diagnostic.message, updatedAt: at
      });
      return {...view(current.id), ran: true, actor};
    }
    while (attempts < maxAttempts) {
      attempts += 1;
      const claimedAt = nowFn();
      current = updateRequest(current, {
        status: 'generating', attempts, lastAttemptAt: claimedAt, updatedAt: claimedAt,
        spec, specHash, generatorVersion: FORGE_VERSION, forge: FORGE_VERSION,
        reviewPolicy: policy,
        ...(current.requestedBy === undefined ? {requestedBy: actor} : {})
      });
      try {
        const outcome = attempt(current, spec, specHash, {autoPublish: current.reviewPolicy === 'autoPublish'});
        return {...view(current.id), ran: true, actor, ...outcome};
      } catch (error) {
        const diagnostic = cleanDiagnostic(attempts, error?.stage ?? 'generate', error?.message ?? 'Generation failed');
        const exhausted = attempts >= maxAttempts;
        const at = nowFn();
        const patch = {
          status: exhausted ? 'failed' : 'generating',
          diagnostics: appendDiagnostic(current.diagnostics, diagnostic),
          updatedAt: at,
          ...(exhausted ? {failedAt: at, lastError: diagnostic.message} : {})
        };
        current = updateRequest(current, patch);
        if (exhausted) {
          cleanupOwnedDrafts(current);
          return {...view(current.id), ran: true, actor};
        }
      }
    }
    return {...view(current.id), ran: true, actor};
  }

  // -------------------------------------------------------------------------
  // Approve / publish, cancel, reads
  // -------------------------------------------------------------------------
  function approve(id, opts = {}) {
    ensureReady();
    const scopes = opts.scopes ?? ['edit'];
    requireEdit(scopes);
    const actor = resolveActor(opts.actor);
    if (opts.autoPublish !== undefined && typeof opts.autoPublish !== 'boolean') throw httpError(400, 'autoPublish must be true or false');
    assertRevision(opts.revision);
    const {request} = requestView(id);
    if (opts.autoPublish === true && request.reviewPolicy !== 'autoPublish') {
      throw httpError(403, 'Review policy requires manual approval; autoPublish is only allowed on autoPublish requests');
    }
    if (request.status === 'fulfilled') return {...view(request.id), approved: false, actor};
    if (request.status === 'cancelled' || request.status === 'failed') {
      throw httpError(409, `Request is ${request.status} and cannot be approved`);
    }
    if (request.status === 'open' || request.status === 'generating') {
      throw httpError(409, 'Request has no review draft to approve; run generation first');
    }
    if (request.status !== 'review') throw httpError(409, `Request status "${request.status}" cannot be approved`);
    if (!request.candidate) throw httpError(409, 'Request has no candidate to approve');
    let row = readItem(request.candidate);
    if (!row) throw httpError(409, `Candidate ${request.candidate.id}@${request.candidate.version} is missing`);
    if (row.type !== request.type) throw httpError(409, 'Candidate type does not match the request type');
    if (row.provenance?.generator === 'asset-forge' && row.provenance?.requestId && row.provenance.requestId !== request.id) {
      throw httpError(409, 'Candidate belongs to another request');
    }
    if (row.status === 'review' || row.status === 'draft') {
      writeLibrary('publish', {id: row.id, version: row.version});
      row = readItem(request.candidate);
      if (!row) throw httpError(409, 'Published candidate is missing');
    } else if (row.status !== 'published') {
      throw httpError(409, `Candidate ${row.id}@${row.version} is ${row.status} and cannot be published`);
    }
    const at = nowFn();
    const pin = {id: row.id, version: row.version};
    const previousEvidence = isRecord(request.evidence) ? request.evidence : {};
    const evidence = {
      ...previousEvidence,
      generator: 'asset-forge', generatorVersion: previousEvidence.generatorVersion ?? FORGE_VERSION,
      specHash: request.specHash, type: request.type, hash: row.hash, candidate: pin,
      validated: [...new Set([...(Array.isArray(previousEvidence.validated) ? previousEvidence.validated : []), 'library:published'])],
      published: pin, approvedBy: actor
    };
    updateRequest(request, {
      status: 'fulfilled', resource: pin, candidate: pin, resolution: 'generated', reused: false,
      evidence, publishedAt: at, resolvedAt: at, reviewedAt: at, approvedBy: actor, updatedAt: at
    });
    return {...view(request.id), approved: true, actor};
  }

  function cancel(id, opts = {}) {
    ensureReady();
    const scopes = opts.scopes ?? ['edit'];
    requireEdit(scopes);
    resolveActor(opts.actor);
    assertRevision(opts.revision);
    const {request} = requestView(id);
    if (request.status === 'cancelled') return {...view(request.id), cancelled: false};
    if (request.status === 'fulfilled') throw httpError(409, 'Request is already fulfilled');
    if (request.status === 'failed') throw httpError(409, 'Request has failed and cannot be cancelled');
    if (!ACTIVE.has(request.status)) throw httpError(409, `Request status "${request.status}" cannot be cancelled`);
    const removed = cleanupOwnedDrafts(request);
    const at = nowFn();
    updateRequest(request, {
      status: 'cancelled', cancelledAt: at, updatedAt: at,
      ...(removed.length ? {cancelledDraft: removed[0]} : {})
    });
    return {...view(request.id), cancelled: true, removedDrafts: removed};
  }

  function get(id) {
    ensureReady();
    return view(id);
  }
  function status(id) {
    ensureReady();
    return id === undefined || id === null || id === '' ? list() : view(id);
  }
  function execute(input, opts = {}) {
    if (!isRecord(input)) throw httpError(400, 'Expected request object');
    const autoRun = opts.autoRun !== undefined ? opts.autoRun === true : true;
    return submit({...input, autoRun}, {...opts, autoRun});
  }
  function presets() {
    return {version: FORGE_VERSION, types: [...FORGE_TYPES], presets: listPresets()};
  }

  // -------------------------------------------------------------------------
  // HTTP handler: handle({method,url,body,scopes,headers}) and
  // route(req,res,url,body,scopes,reply)
  // -------------------------------------------------------------------------
  function dispatch({method = 'GET', url, body = null, scopes = [], headers = {}} = {}) {
    const verb = String(method || 'GET').toUpperCase();
    if (verb !== 'GET' && verb !== 'POST') throw httpError(405, 'Method not allowed');
    let parsedUrl;
    try {
      parsedUrl = url instanceof URL ? url : new URL(String(url ?? '/api/tv/forge'), 'http://forge.local');
    } catch {
      throw httpError(400, 'Invalid URL');
    }
    const path = parsedUrl.pathname.replace(/\/+$/, '') || '/';
    if (path !== '/api/tv/forge' && !path.startsWith('/api/tv/forge/')) throw httpError(404, 'Unknown forge route');
    let action = path.slice('/api/tv/forge'.length).replace(/^\//, '');
    if (action.includes('/')) throw httpError(404, 'Unknown forge route');
    const post = verb === 'POST';
    const payload = post ? (body ?? {}) : {};
    if (post && !isRecord(payload)) throw httpError(400, 'Expected JSON object');
    if (!action && payload.action !== undefined) {
      if (typeof payload.action !== 'string') throw httpError(400, 'Invalid action');
      action = payload.action;
    }
    if (!action) action = post ? 'submit' : (parsedUrl.searchParams.has('id') ? 'get' : 'list');
    const alias = {
      generate: 'run', publish: 'approve', review: 'approve', submit: 'submit', request: 'get',
      requests: 'list', list: 'list'
    };
    action = alias[action] ?? action;
    if (!['submit', 'run', 'approve', 'cancel', 'get', 'status', 'list', 'presets'].includes(action)) {
      throw httpError(404, `Unknown forge action "${action}"`);
    }
    const id = payload.id ?? parsedUrl.searchParams.get('id') ?? undefined;
    const callerScopes = Array.isArray(scopes) ? scopes : (typeof scopes === 'string' ? scopes.split(',').map(scope => scope.trim()).filter(Boolean) : []);
    const actor = resolveActor(payload.actor ?? headerValue(headers, 'x-forge-actor'));
    if (action === 'submit') {
      if (!post) throw httpError(405, 'Use POST to submit a request');
      let base;
      if (payload.request !== undefined) {
        if (!isRecord(payload.request)) throw httpError(400, 'Expected request object');
        for (const key of Object.keys(payload.request)) {
          if (!SUBMIT_FIELDS.includes(key)) throw httpError(400, `Unexpected request field "${key}"`);
        }
        base = payload.request;
      } else base = payload;
      const input = {};
      for (const key of SUBMIT_FIELDS) if (base[key] !== undefined) input[key] = base[key];
      if (payload.autoRun !== undefined) {
        if (typeof payload.autoRun !== 'boolean') throw httpError(400, 'autoRun must be true or false');
        input.autoRun = payload.autoRun;
      }
      const headerKey = headerValue(headers, 'idempotency-key');
      if (input.idempotencyKey === undefined && headerKey !== undefined) input.idempotencyKey = headerKey;
      return {
        body: submit(input, {
          scopes: callerScopes, actor, revision: payload.revision,
          autoRun: payload.autoRun === true
        })
      };
    }
    if (action === 'presets') return {body: presets()};
    if (action === 'list') return {body: list()};
    if (action === 'get' || action === 'status') {
      if (id === undefined || id === null || id === '') return {body: list()};
      return {body: view(String(id))};
    }
    if (!post) throw httpError(405, `Use POST for forge action "${action}"`);
    if (id === undefined || id === null || id === '') throw httpError(400, 'Request id is required');
    if (action === 'run') {
      return {
        body: run(String(id), {
          scopes: callerScopes, actor, revision: payload.revision,
          ...(payload.autoPublish !== undefined ? {autoPublish: payload.autoPublish} : {})
        })
      };
    }
    if (action === 'approve') {
      return {
        body: approve(String(id), {
          scopes: callerScopes, actor, revision: payload.revision,
          ...(payload.autoPublish !== undefined ? {autoPublish: payload.autoPublish} : {})
        })
      };
    }
    return {body: cancel(String(id), {scopes: callerScopes, actor, revision: payload.revision})};
  }

  async function handle(request = {}) {
    try {
      const result = dispatch({
        method: request.method ?? 'GET', url: request.url ?? '/api/tv/forge',
        body: request.body ?? null, scopes: request.scopes ?? [], headers: request.headers ?? {}
      });
      return {status: 200, body: result.body};
    } catch (error) {
      const status = Number.isInteger(error?.status) ? error.status : 400;
      let revision;
      try { revision = currentRevision(); } catch {}
      return {
        status,
        body: {error: error?.message ?? 'Forge request failed', ...(revision !== undefined ? {revision} : {})}
      };
    }
  }

  async function route(req, res, url, body, scopes = [], reply) {
    const result = await handle({
      method: req?.method ?? 'GET', url, body, scopes, headers: req?.headers ?? {}
    });
    if (typeof reply === 'function') return reply(result.body, result.status);
    if (res && typeof res.writeHead === 'function') {
      res.writeHead(result.status, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'});
      res.end(JSON.stringify(result.body));
    }
    return result;
  }

  async function forge(req, res, url, body, scopes = [], reply) {
    return route(req, res, url, body, scopes, reply);
  }
  Object.assign(forge, {
    handle, route, submit, run, approve, cancel, get, status, list, execute, forgeRequest: execute,
    presets,
    recover: () => ({...recover(), ...list()}),
    libraryRevision: currentRevision,
    version: FORGE_VERSION, maxAttempts, statuses: [...FORGE_STATUSES], policies: [...POLICIES],
    submitFields: [...SUBMIT_FIELDS]
  });
  return forge;
}

export function forgeRequest(forge, input, options = {}) {
  if (!forge || typeof forge.execute !== 'function') throw new TypeError('forgeRequest expects a forge instance from createForge');
  return forge.execute(input, options);
}
