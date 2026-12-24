// Production Swarm contracts: persistent productions, versioned tasks,
// isolated artifacts, and the shared Production Bible. Pure and deterministic.
// Language models never own scheduling, validation, or artifact acceptance.
import { createHash, randomUUID } from 'node:crypto';

export const SWARM_VERSION = 1;

export const PRODUCTION_STATUSES = Object.freeze([
  'created', 'running', 'paused', 'cancelled', 'completed', 'failed',
]);

export const TASK_STATUSES = Object.freeze([
  'pending', 'ready', 'assigned', 'running', 'waiting',
  'completed', 'failed', 'retrying', 'cancelled', 'invalidated',
]);

export const TERMINAL_TASK_STATUSES = Object.freeze([
  'completed', 'failed', 'cancelled', 'invalidated',
]);

export const ROLES = Object.freeze([
  'executive_director', 'showrunner', 'head_writer', 'script_editor',
  'casting_director', 'art_director', 'asset_director', 'set_designer', 'prop_artist',
  'blocking_director', 'animator', 'cinematographer', 'graphics_designer',
  'sound_designer', 'continuity_supervisor', 'visual_reviewer', 'editor',
  'technical_reviewer',
]);

export const DEPARTMENTS = Object.freeze({
  executive_director: 'executive',
  showrunner: 'writing',
  head_writer: 'writing',
  script_editor: 'writing',
  casting_director: 'cast',
  art_director: 'art',
  asset_director: 'art',
  set_designer: 'art',
  prop_artist: 'art',
  blocking_director: 'animation',
  animator: 'animation',
  cinematographer: 'camera',
  graphics_designer: 'graphics',
  sound_designer: 'sound',
  continuity_supervisor: 'review',
  visual_reviewer: 'review',
  editor: 'editorial',
  technical_reviewer: 'review',
});

export const OUTPUT_TYPES = Object.freeze([
  'productionBible', 'premise', 'narrativeStructure', 'screenplay', 'scriptScene',
  'characterPackage', 'visualStyle', 'environmentLayout', 'propResource',
  'blockingPlan', 'motionTracks', 'performanceCues', 'cameraPlan',
  'soundCueSheet', 'graphicPackage', 'qualityReport', 'assembledScene',
  'assembledEpisode', 'storyboardPreview', 'continuityReport',
  'productionResourceManifest', 'assetResolutionReport',
]);

export const EVENT_TYPES = Object.freeze([
  'production.created', 'production.started', 'production.paused',
  'production.resumed', 'production.cancelled', 'production.completed', 'production.failed',
  'plan.created', 'plan.revised',
  'task.created', 'task.ready', 'task.assigned', 'task.started', 'task.progress',
  'task.waiting', 'task.completed', 'task.failed', 'task.retrying',
  'task.cancelled', 'task.invalidated',
  'model.requested', 'model.completed', 'model.failed',
  'asset.requested', 'asset.discovered', 'asset.generated',
  'asset.validated', 'asset.published',
  'artifact.submitted', 'artifact.accepted', 'artifact.rejected',
  'scene.preview_ready', 'scene.approved', 'scene.updated', 'episode.updated',
  'edit.queued', 'edit.applied', 'edit.failed',
  'review.started', 'review.finding', 'review.completed',
  'repair.started', 'repair.completed',
  'render.started', 'render.progress', 'render.completed',
]);

export const DEFAULT_CONSTRAINTS = Object.freeze({
  speechSynthesis: false,
  voice: 'disabled',
  reuseExistingAssets: true,
  allowNewAssets: true,
});

const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
const SECRET_KEY_RE = /(api[_-]?key|authorization|password|secret|token|credential|private[_-]?key)/i;

function isObj(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function clone(value) {
  return value === undefined ? undefined : structuredClone(value);
}

function nowIso() {
  return new Date().toISOString();
}

export function makeId(prefix = 'id') {
  return `${prefix}-${randomUUID().slice(0, 12)}`;
}

export function canonicalJson(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  const keys = Object.keys(value).sort();
  return `{${keys.map(key => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`;
}

export function fingerprint(value) {
  return createHash('sha256').update(canonicalJson(value ?? null)).digest('hex');
}

export function slugKey(value) {
  return String(value || 'item').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 64) || 'item';
}

function requireId(value, label) {
  if (typeof value !== 'string' || !ID_RE.test(value)) {
    throw Object.assign(new Error(`Invalid ${label}`), { code: 'invalid_id' });
  }
  return value;
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function asObject(value) {
  return isObj(value) ? value : {};
}

export function emptyBible(brief = '') {
  return {
    version: 1,
    revision: 1,
    originalBrief: String(brief || ''),
    explicitRequirements: [],
    genre: '',
    tone: '',
    visualStyle: '',
    runtime: { targetSeconds: 60 },
    characters: [],
    narrativeStructure: { scenes: [] },
    approvedScreenplay: null,
    locations: [],
    props: [],
    cameraStyle: '',
    colorPalette: [],
    graphicPackage: {},
    soundDirection: { voice: 'disabled' },
    continuity: { facts: [] },
    protectedHumanWork: { scenes: [], characters: [], dialogue: [] },
    locks: { scenes: [], characters: [], dialogue: [] },
  };
}

export function normalizeBible(raw, brief = '') {
  const src = asObject(raw);
  const base = emptyBible(brief || src.originalBrief || '');
  const locks = asObject(src.locks);
  const protectedWork = asObject(src.protectedHumanWork);
  return {
    ...base,
    ...src,
    version: Number.isInteger(src.version) ? src.version : 1,
    revision: Number.isInteger(src.revision) && src.revision >= 1 ? src.revision : 1,
    originalBrief: String(src.originalBrief ?? brief ?? ''),
    explicitRequirements: asArray(src.explicitRequirements).map(String),
    characters: asArray(src.characters).map(normalizeCharacter),
    locations: asArray(src.locations).map(normalizeNamedRef),
    props: asArray(src.props).map(normalizeNamedRef),
    colorPalette: asArray(src.colorPalette),
    runtime: { ...base.runtime, ...asObject(src.runtime) },
    narrativeStructure: { scenes: [], ...asObject(src.narrativeStructure) },
    graphicPackage: asObject(src.graphicPackage),
    soundDirection: { voice: 'disabled', ...asObject(src.soundDirection) },
    continuity: { facts: [], ...asObject(src.continuity) },
    protectedHumanWork: {
      scenes: uniqueStrings(protectedWork.scenes),
      characters: uniqueStrings(protectedWork.characters),
      dialogue: uniqueStrings(protectedWork.dialogue),
    },
    locks: {
      scenes: uniqueStrings(locks.scenes),
      characters: uniqueStrings(locks.characters),
      dialogue: uniqueStrings(locks.dialogue),
    },
  };
}

function uniqueStrings(value) {
  return [...new Set(asArray(value).filter(item => item !== undefined && item !== null && item !== '').map(String).filter(Boolean))];
}

function normalizeCharacter(raw) {
  const src = asObject(raw);
  const id = String(src.id || slugKey(src.name || 'character'));
  return {
    id,
    name: String(src.name || id),
    appearance: String(src.appearance || ''),
    personality: String(src.personality || ''),
    relationships: asArray(src.relationships),
    locked: Boolean(src.locked),
  };
}

function normalizeNamedRef(raw) {
  if (typeof raw === 'string') return { id: slugKey(raw), name: raw };
  const src = asObject(raw);
  const id = String(src.id || slugKey(src.name || src.key || 'ref'));
  return { id, name: String(src.name || src.key || id), ...src, id };
}

const ROLE_SLICES = Object.freeze({
  executive_director: ['originalBrief', 'explicitRequirements', 'genre', 'tone', 'runtime', 'narrativeStructure', 'locks', 'protectedHumanWork'],
  showrunner: ['originalBrief', 'explicitRequirements', 'genre', 'tone', 'runtime', 'characters', 'narrativeStructure', 'locations'],
  head_writer: ['originalBrief', 'genre', 'tone', 'runtime', 'characters', 'narrativeStructure', 'approvedScreenplay', 'continuity', 'locks'],
  script_editor: ['genre', 'tone', 'runtime', 'characters', 'narrativeStructure', 'approvedScreenplay', 'continuity', 'locks'],
  casting_director: ['originalBrief', 'genre', 'tone', 'characters', 'visualStyle', 'locks'],
  art_director: ['genre', 'tone', 'visualStyle', 'colorPalette', 'locations', 'cameraStyle', 'graphicPackage'],
  set_designer: ['visualStyle', 'colorPalette', 'locations', 'props', 'narrativeStructure'],
  prop_artist: ['visualStyle', 'props', 'locations', 'characters'],
  blocking_director: ['characters', 'locations', 'props', 'narrativeStructure', 'approvedScreenplay'],
  animator: ['characters', 'visualStyle', 'approvedScreenplay', 'continuity'],
  cinematographer: ['cameraStyle', 'visualStyle', 'colorPalette', 'narrativeStructure', 'characters'],
  graphics_designer: ['graphicPackage', 'visualStyle', 'colorPalette', 'originalBrief'],
  sound_designer: ['soundDirection', 'tone', 'genre', 'narrativeStructure'],
  continuity_supervisor: ['characters', 'locations', 'props', 'continuity', 'approvedScreenplay', 'locks'],
  visual_reviewer: ['visualStyle', 'characters', 'locations', 'cameraStyle', 'colorPalette'],
  editor: ['runtime', 'narrativeStructure', 'approvedScreenplay', 'soundDirection', 'graphicPackage'],
  technical_reviewer: ['runtime', 'props', 'locations', 'characters', 'soundDirection'],
});

function pickCharacterFocus(character) {
  return {
    id: character.id,
    name: character.name,
    appearance: character.appearance,
    personality: character.personality,
    relationships: character.relationships,
    locked: character.locked,
  };
}

export function createProductionBibleSlice(bible, role, scope = {}) {
  const source = normalizeBible(bible);
  const fields = ROLE_SLICES[role] || ['originalBrief', 'genre', 'tone', 'runtime'];
  const slice = {
    bibleRevision: source.revision,
    role,
    scope: {
      sceneId: scope.sceneId || null,
      characterId: scope.characterId || null,
      assetKey: scope.assetKey || null,
    },
  };
  for (const field of fields) slice[field] = clone(source[field]);

  if (Array.isArray(slice.characters)) {
    slice.characters = slice.characters.map(pickCharacterFocus);
    if (scope.characterId) slice.characters = slice.characters.filter(c => c.id === scope.characterId);
  }

  const sceneId = scope.sceneId;
  if (sceneId && slice.narrativeStructure) {
    const scenes = asArray(slice.narrativeStructure.scenes).filter(scene => (scene.id || scene.sceneId) === sceneId);
    slice.narrativeStructure = { ...slice.narrativeStructure, scenes };
  }
  if (sceneId && slice.approvedScreenplay && Array.isArray(slice.approvedScreenplay.scenes)) {
    slice.approvedScreenplay = {
      ...slice.approvedScreenplay,
      scenes: slice.approvedScreenplay.scenes.filter(scene => (scene.id || scene.sceneId) === sceneId),
    };
  }
  if (scope.assetKey && Array.isArray(slice.props)) {
    slice.props = slice.props.filter(prop => prop.id === scope.assetKey || prop.key === scope.assetKey || slugKey(prop.name) === slugKey(scope.assetKey));
  }

  slice.locks = clone(source.locks);
  return slice;
}

export function createTask(input = {}) {
  const role = ROLES.includes(input.role) ? input.role : 'showrunner';
  const taskId = requireId(String(input.taskId || makeId('task')), 'taskId');
  const productionId = requireId(String(input.productionId || 'production'), 'productionId');
  const sourceRevision = Number.isInteger(input.inputs?.sourceRevision)
    ? input.inputs.sourceRevision
    : (Number.isInteger(input.sourceRevision) ? input.sourceRevision : 1);
  const inputs = {
    ...asObject(input.inputs),
    sourceRevision,
    inputFingerprints: input.inputs?.inputFingerprints || input.inputFingerprints || fingerprint({
      taskId, sourceRevision, sceneId: input.inputs?.sceneId || null, assetKey: input.inputs?.assetKey || null,
    }),
    keyRevisions: { ...asObject(input.inputs?.keyRevisions) },
    appliesTo: uniqueStrings(input.inputs?.appliesTo || input.appliesTo),
  };
  return {
    taskId,
    productionId,
    parentTaskId: input.parentTaskId || null,
    role,
    department: input.department || DEPARTMENTS[role] || 'executive',
    status: TASK_STATUSES.includes(input.status) ? input.status : 'pending',
    dependsOn: uniqueStrings(input.dependsOn),
    provisionalInputs: uniqueStrings(input.provisionalInputs),
    inputs,
    allowedOutputs: uniqueStrings(input.allowedOutputs).filter(type => OUTPUT_TYPES.includes(type) || type.length > 0),
    budget: {
      maxAttempts: clampInt(input.budget?.maxAttempts, 1, 8, 3),
      maxTokens: clampInt(input.budget?.maxTokens, 0, 2_000_000, 8000),
      timeoutMs: clampInt(input.budget?.timeoutMs, 50, 600_000, 60_000),
    },
    attempts: Number.isInteger(input.attempts) ? input.attempts : 0,
    lockedByHuman: Boolean(input.lockedByHuman),
    timings: {
      createdAt: input.timings?.createdAt || nowIso(),
      readyAt: input.timings?.readyAt || null,
      assignedAt: input.timings?.assignedAt || null,
      startedAt: input.timings?.startedAt || null,
      finishedAt: input.timings?.finishedAt || null,
      waitMs: input.timings?.waitMs || 0,
      runMs: input.timings?.runMs || 0,
    },
    assignee: input.assignee || null,
    error: input.error || null,
    resultArtifactId: input.resultArtifactId || null,
  };
}

function clampInt(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

export function createArtifact(input = {}) {
  return {
    artifactId: requireId(String(input.artifactId || makeId('art')), 'artifactId'),
    taskId: requireId(String(input.taskId || 'task'), 'taskId'),
    productionId: requireId(String(input.productionId || 'production'), 'productionId'),
    sourceRevision: Number.isInteger(input.sourceRevision) ? input.sourceRevision : 1,
    inputFingerprints: input.inputFingerprints || '',
    outputType: String(input.outputType || ''),
    authoringRole: String(input.authoringRole || ''),
    dependencyRefs: uniqueStrings(input.dependencyRefs),
    version: Number.isInteger(input.version) && input.version >= 1 ? input.version : 1,
    validation: asObject(input.validation),
    provenance: {
      role: input.provenance?.role || input.authoringRole || '',
      at: input.provenance?.at || nowIso(),
      ...asObject(input.provenance),
    },
    usage: {
      inputTokens: Number(input.usage?.inputTokens) || 0,
      outputTokens: Number(input.usage?.outputTokens) || 0,
      costUsd: Number(input.usage?.costUsd) || 0,
      durationMs: Number(input.usage?.durationMs) || 0,
    },
    payload: input.payload === undefined ? {} : clone(input.payload),
  };
}

export function createProduction(input = {}) {
  const productionId = requireId(String(input.productionId || makeId('prod')), 'productionId');
  const brief = typeof input.brief === 'string' ? input.brief : String(input.brief?.raw || input.brief?.text || '');
  const bible = normalizeBible(input.bible, brief);
  const constraints = { ...DEFAULT_CONSTRAINTS, ...asObject(input.constraints) };
  constraints.speechSynthesis = false;
  constraints.voice = 'disabled';
  return {
    version: SWARM_VERSION,
    productionId,
    projectId: String(input.projectId || productionId),
    episodeId: String(input.episodeId || `${productionId}-ep`),
    brief,
    constraints,
    revision: Number.isInteger(input.revision) && input.revision >= 1 ? input.revision : 1,
    keyRevisions: { brief: 1, bible: 1, ...asObject(input.keyRevisions) },
    bible,
    plan: asObject(input.plan),
    graph: { nodes: [], edges: [], ...asObject(input.graph) },
    tasks: asObject(input.tasks),
    roster: asArray(input.roster),
    submittedArtifacts: asArray(input.submittedArtifacts),
    approvedArtifacts: asArray(input.approvedArtifacts),
    rejectedArtifacts: asArray(input.rejectedArtifacts),
    taskHistory: asArray(input.taskHistory),
    modelUsage: {
      calls: 0, inputTokens: 0, outputTokens: 0, costUsd: 0, retries: 0, rateLimits: 0,
      ...asObject(input.modelUsage),
    },
    budgets: asObject(input.budgets),
    qualityFindings: asArray(input.qualityFindings),
    status: PRODUCTION_STATUSES.includes(input.status) ? input.status : 'created',
    parentConversationId: input.parentConversationId || null,
    cancellation: {
      requested: false, at: null, reason: null, cancelledTaskIds: [],
      ...asObject(input.cancellation),
    },
    recovery: {
      resumable: false, interruptedAt: null, resumableTaskIds: [], previousStatus: null,
      ...asObject(input.recovery),
    },
    assetDemands: asObject(input.assetDemands),
    publishedAssets: asObject(input.publishedAssets),
    assembled: input.assembled || null,
    speechSynthesis: false,
    createdAt: input.createdAt || nowIso(),
    updatedAt: input.updatedAt || nowIso(),
    title: String(input.title || brief.slice(0, 80) || 'Untitled production'),
    profile: input.profile || 'balanced',
    featureFlags: { productionSwarm: true, sequentialFallback: false, ...asObject(input.featureFlags) },
  };
}

function collectIds(list, key = 'id') {
  return new Set(asArray(list).map(item => (typeof item === 'string' ? item : item?.[key])).filter(Boolean));
}

function payloadRefs(payload) {
  const src = asObject(payload);
  const characters = uniqueStrings([
    ...asArray(src.characterIds),
    ...asArray(src.characters).map(c => (typeof c === 'string' ? c : c?.id)),
    src.characterId,
  ].filter(Boolean));
  const props = uniqueStrings([
    ...asArray(src.propIds),
    ...asArray(src.props).map(p => (typeof p === 'string' ? p : p?.id || p?.key)),
    src.propId, src.assetKey, src.propKey,
  ].filter(Boolean));
  const scenes = uniqueStrings([
    ...asArray(src.sceneIds),
    src.sceneId,
  ].filter(Boolean));
  const dialogue = uniqueStrings([
    ...asArray(src.dialogueIds),
    src.dialogueId,
    src.lineId,
  ].filter(Boolean));
  return { characters, props, scenes, dialogue };
}

function lockedSet(production, kind) {
  const bible = production.bible || emptyBible();
  return new Set([
    ...asArray(bible.locks?.[kind]),
    ...asArray(bible.protectedHumanWork?.[kind]),
  ]);
}

function exclusiveSlot(artifact) {
  const payload = asObject(artifact.payload);
  const sceneId = payload.sceneId || '';
  const characterId = payload.characterId || '';
  const assetKey = payload.assetKey || payload.propKey || '';
  const role = artifact.authoringRole || '';
  return `${artifact.outputType}::${sceneId}::${characterId}::${assetKey}::${role}`;
}

export function validateArtifact(production, task, artifact) {
  const errors = [];
  const fail = (code, message) => errors.push({ code, message });

  if (!isObj(production) || !production.productionId) fail('schema', 'production is required');
  if (!isObj(task) || !task.taskId) fail('schema', 'task is required');
  if (!isObj(artifact)) {
    return { ok: false, code: 'schema', errors: [{ code: 'schema', message: 'artifact must be an object' }] };
  }

  const required = [
    'artifactId', 'taskId', 'productionId', 'sourceRevision', 'inputFingerprints',
    'outputType', 'authoringRole', 'dependencyRefs', 'version', 'validation',
    'provenance', 'usage', 'payload',
  ];
  for (const key of required) {
    if (!Object.hasOwn(artifact, key)) fail('schema', `missing required property "${key}"`);
  }
  if (typeof artifact.artifactId !== 'string' || !ID_RE.test(artifact.artifactId)) fail('schema', 'invalid artifactId');
  if (artifact.productionId !== production.productionId) fail('schema', 'artifact productionId mismatch');
  if (artifact.taskId !== task.taskId) fail('schema', 'artifact taskId mismatch');
  if (artifact.productionId !== task.productionId) fail('schema', 'task productionId mismatch');
  if (!Number.isInteger(artifact.sourceRevision) || artifact.sourceRevision < 1) fail('schema', 'sourceRevision must be a positive integer');
  if (!Number.isInteger(artifact.version) || artifact.version < 1) fail('schema', 'version must be a positive integer');
  if (!Array.isArray(artifact.dependencyRefs)) fail('schema', 'dependencyRefs must be an array');
  if (!isObj(artifact.payload) && artifact.payload !== null) fail('schema', 'payload must be an object');

  if (['cancelled', 'invalidated'].includes(task.status)) {
    fail('stale', `task ${task.taskId} is ${task.status}; late submission rejected`);
  }
  if (production.status === 'cancelled') fail('stale', 'production is cancelled');

  const expectedRevision = task.inputs?.sourceRevision;
  if (Number.isInteger(expectedRevision) && artifact.sourceRevision !== expectedRevision) {
    fail('stale', `stale sourceRevision ${artifact.sourceRevision}; task expects ${expectedRevision}`);
  }

  const expectedFp = task.inputs?.inputFingerprints;
  if (expectedFp && artifact.inputFingerprints && artifact.inputFingerprints !== expectedFp) {
    fail('stale', 'input fingerprints do not match the assigned task');
  }

  const keyRevisions = asObject(task.inputs?.keyRevisions);
  for (const [key, rev] of Object.entries(keyRevisions)) {
    const current = production.keyRevisions?.[key];
    if (Number.isInteger(current) && current !== rev) {
      fail('stale', `key ${key} moved from revision ${rev} to ${current}`);
    }
  }

  const appliesTo = asArray(task.inputs?.appliesTo);
  for (const key of appliesTo) {
    const current = production.keyRevisions?.[key];
    const assigned = keyRevisions[key];
    if (Number.isInteger(current) && Number.isInteger(assigned) && current !== assigned) {
      fail('stale', `assignment for ${key} is no longer applicable`);
    }
  }

  if (task.allowedOutputs?.length && !task.allowedOutputs.includes(artifact.outputType)) {
    fail('scope', `outputType ${artifact.outputType} is outside allowedOutputs`);
  }
  if (artifact.authoringRole && task.role && artifact.authoringRole !== task.role) {
    fail('scope', `authoringRole ${artifact.authoringRole} does not match task role ${task.role}`);
  }

  if (production.constraints?.speechSynthesis === false || production.speechSynthesis === false) {
    const payload = asObject(artifact.payload);
    if (artifact.outputType === 'voice' || payload.kind === 'voice' || payload.voice === true) {
      fail('scope', 'speech synthesis is disabled');
    }
  }

  const refs = payloadRefs(artifact.payload);
  const knownCharacters = collectIds(production.bible?.characters);
  const knownProps = collectIds(production.bible?.props);
  for (const published of Object.keys(production.publishedAssets || {})) knownProps.add(published);
  for (const demand of Object.values(production.assetDemands || {})) {
    if (demand?.assetKey) knownProps.add(demand.assetKey);
  }
  for (const id of refs.characters) {
    if (knownCharacters.size && !knownCharacters.has(id)) fail('reference', `unknown character reference "${id}"`);
  }
  for (const id of refs.props) {
    const allowedMissing = artifact.outputType === 'propResource';
    if (!allowedMissing && knownProps.size && !knownProps.has(id) && !knownProps.has(slugKey(id))) {
      fail('reference', `unknown prop reference "${id}"`);
    }
  }

  const lockedScenes = lockedSet(production, 'scenes');
  const lockedCharacters = lockedSet(production, 'characters');
  const lockedDialogue = lockedSet(production, 'dialogue');
  if (task.lockedByHuman) fail('locked', `task ${task.taskId} is locked by a human`);
  for (const sceneId of refs.scenes) {
    if (lockedScenes.has(sceneId) && artifact.authoringRole !== 'human') {
      fail('locked', `scene ${sceneId} is locked; human work cannot be overwritten`);
    }
  }
  for (const characterId of refs.characters) {
    const character = asArray(production.bible?.characters).find(c => c.id === characterId);
    if ((lockedCharacters.has(characterId) || character?.locked) && artifact.outputType === 'characterPackage' && artifact.authoringRole !== 'human') {
      fail('locked', `character ${characterId} is locked; human work cannot be overwritten`);
    }
  }
  for (const lineId of refs.dialogue) {
    if (lockedDialogue.has(lineId) && artifact.authoringRole !== 'human') {
      fail('locked', `dialogue ${lineId} is protected`);
    }
  }
  if (artifact.payload?.overwriteLocked) fail('locked', 'artifact requested overwrite of locked work');

  const slot = exclusiveSlot(artifact);
  for (const approved of asArray(production.approvedArtifacts)) {
    if (approved.artifactId === artifact.artifactId) continue;
    if (approved.taskId === artifact.taskId) continue;
    if (exclusiveSlot(approved) === slot && slot !== `${artifact.outputType}::::`) {
      if (approved.version >= artifact.version) {
        fail('conflict', `conflicts with approved artifact ${approved.artifactId} on ${slot}`);
      }
    }
  }

  const ok = errors.length === 0;
  return {
    ok,
    code: ok ? 'ok' : (errors[0]?.code || 'invalid'),
    errors,
  };
}

export function bumpRevision(production, changedKeys = []) {
  production.revision += 1;
  production.bible.revision = production.revision;
  production.keyRevisions.bible = production.revision;
  for (const key of uniqueStrings(changedKeys)) {
    production.keyRevisions[key] = (production.keyRevisions[key] || 1) + 1;
  }
  production.updatedAt = nowIso();
  return production.revision;
}

export function publicProductionView(production) {
  const copy = clone(production);
  return sanitizeValue(copy);
}

export function sanitizeValue(value, depth = 0) {
  if (depth > 12) return '[truncated]';
  if (Array.isArray(value)) return value.map(item => sanitizeValue(item, depth + 1));
  if (!isObj(value)) {
    if (typeof value === 'string' && value.length > 4000) return `${value.slice(0, 4000)}…`;
    return value;
  }
  const out = {};
  for (const [key, entry] of Object.entries(value)) {
    if (SECRET_KEY_RE.test(key)) {
      out[key] = '[redacted]';
      continue;
    }
    if (/^(systemPrompt|system_prompt|rawProvider|raw_provider|reasoning|privateReasoning|chainOfThought)$/i.test(key)) {
      continue;
    }
    out[key] = sanitizeValue(entry, depth + 1);
  }
  return out;
}

export function taskList(production) {
  // The runner keeps an ordered list; the scheduler core keeps a map.
  return Array.isArray(production.tasks) ? production.tasks : Object.values(asObject(production.tasks));
}

export function getTask(production, taskId) {
  return production.tasks?.[taskId] || null;
}
