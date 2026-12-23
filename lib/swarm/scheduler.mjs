// Deterministic DAG scheduler for Production Swarm.
// Readiness, ownership, invalidation, asset deduplication and assembly are
// software decisions. This module never calls a language model.
import {
  createTask, createArtifact, fingerprint, slugKey, taskList, getTask,
  validateArtifact, bumpRevision,
} from './schema.mjs';

function clone(value) {
  return structuredClone(value);
}

function nowIso() {
  return new Date().toISOString();
}

function tasksOf(production) {
  return taskList(production);
}

export function rebuildGraph(production) {
  const nodes = tasksOf(production).map(task => task.taskId).sort();
  const edges = [];
  for (const task of tasksOf(production)) {
    for (const dep of task.dependsOn || []) edges.push({ from: dep, to: task.taskId, kind: 'hard' });
    for (const dep of task.provisionalInputs || []) edges.push({ from: dep, to: task.taskId, kind: 'provisional' });
  }
  production.graph = { nodes, edges };
  return production.graph;
}

export function detectCycles(production) {
  const graph = production.graph?.nodes ? production.graph : rebuildGraph(production);
  const adj = new Map(graph.nodes.map(id => [id, []]));
  for (const edge of graph.edges || []) {
    if (edge.kind === 'provisional') continue;
    if (!adj.has(edge.from)) adj.set(edge.from, []);
    if (!adj.has(edge.to)) adj.set(edge.to, []);
    adj.get(edge.from).push(edge.to);
  }
  const WHITE = 0, GRAY = 1, BLACK = 2;
  const color = new Map([...adj.keys()].map(id => [id, WHITE]));
  const stack = [];
  const cycles = [];

  function dfs(node) {
    color.set(node, GRAY);
    stack.push(node);
    for (const next of adj.get(node) || []) {
      const state = color.get(next) ?? WHITE;
      if (state === GRAY) {
        const start = stack.indexOf(next);
        cycles.push(stack.slice(start).concat(next));
      } else if (state === WHITE) {
        dfs(next);
      }
    }
    stack.pop();
    color.set(node, BLACK);
  }

  for (const node of adj.keys()) {
    if ((color.get(node) ?? WHITE) === WHITE) dfs(node);
  }
  return { cyclic: cycles.length > 0, cycles };
}

function hardDepsSatisfied(production, task) {
  return (task.dependsOn || []).every(depId => {
    const dep = getTask(production, depId);
    return dep && dep.status === 'completed';
  });
}

function recordHistory(production, task, event) {
  production.taskHistory.push({
    at: nowIso(),
    taskId: task.taskId,
    status: task.status,
    event,
    revision: production.revision,
  });
}

export function addTask(production, input) {
  const task = createTask({
    ...input,
    productionId: production.productionId,
    inputs: {
      sourceRevision: production.revision,
      ...(input.inputs || {}),
    },
  });
  if (!task.inputs.inputFingerprints) {
    task.inputs.inputFingerprints = fingerprint({
      productionId: production.productionId,
      taskId: task.taskId,
      sourceRevision: task.inputs.sourceRevision,
      sceneId: task.inputs.sceneId || null,
      assetKey: task.inputs.assetKey || null,
      appliesTo: task.inputs.appliesTo || [],
    });
  }
  if (!task.inputs.keyRevisions || !Object.keys(task.inputs.keyRevisions).length) {
    const keys = task.inputs.appliesTo?.length ? task.inputs.appliesTo : ['brief'];
    task.inputs.keyRevisions = Object.fromEntries(keys.map(key => [key, production.keyRevisions[key] || 1]));
  }
  production.tasks[task.taskId] = task;
  recordHistory(production, task, 'task.created');
  rebuildGraph(production);
  return task;
}

export function refreshReadiness(production) {
  const cycles = detectCycles(production);
  if (cycles.cyclic) {
    const error = new Error(`Dependency cycle detected: ${cycles.cycles[0].join(' -> ')}`);
    error.code = 'cycle';
    error.cycles = cycles.cycles;
    throw error;
  }
  const ready = [];
  for (const task of tasksOf(production)) {
    if (task.lockedByHuman) continue;
    if (['completed', 'failed', 'cancelled', 'invalidated', 'running', 'assigned'].includes(task.status)) continue;
    if (hardDepsSatisfied(production, task)) {
      if (task.status !== 'ready') {
        task.status = 'ready';
        task.timings.readyAt = task.timings.readyAt || nowIso();
        recordHistory(production, task, 'task.ready');
      }
      ready.push(task);
    } else if (['pending', 'ready', 'retrying'].includes(task.status)) {
      if (task.status !== 'waiting' && task.status !== 'pending') task.status = 'waiting';
      else if (task.status === 'ready') task.status = 'waiting';
      else if (task.status === 'pending' && (task.dependsOn || []).length) task.status = 'waiting';
    }
  }
  production.updatedAt = nowIso();
  return ready.sort((a, b) => a.taskId.localeCompare(b.taskId));
}

export function getReadyTasks(production) {
  if (production.status === 'paused' || production.status === 'cancelled' || production.status === 'completed') {
    return [];
  }
  return refreshReadiness(production).filter(task => task.status === 'ready');
}

export function assignTask(production, taskId, assignee = 'worker') {
  const task = getTask(production, taskId);
  if (!task) throw Object.assign(new Error(`Unknown task ${taskId}`), { code: 'not_found' });
  if (task.status !== 'ready' && task.status !== 'retrying') {
    throw Object.assign(new Error(`Task ${taskId} is not ready`), { code: 'not_ready' });
  }
  task.status = 'assigned';
  task.assignee = assignee;
  task.attempts += 1;
  task.timings.assignedAt = nowIso();
  recordHistory(production, task, 'task.assigned');
  return task;
}

export function startTask(production, taskId) {
  const task = getTask(production, taskId);
  if (!task) throw Object.assign(new Error(`Unknown task ${taskId}`), { code: 'not_found' });
  if (!['assigned', 'ready', 'retrying'].includes(task.status)) {
    throw Object.assign(new Error(`Task ${taskId} cannot start from ${task.status}`), { code: 'bad_state' });
  }
  if (task.status !== 'assigned') {
    task.attempts += 1;
    task.timings.assignedAt = nowIso();
  }
  task.status = 'running';
  task.timings.startedAt = nowIso();
  recordHistory(production, task, 'task.started');
  return task;
}

export function submitArtifact(production, artifactInput) {
  const artifact = artifactInput.artifactId ? artifactInput : createArtifact(artifactInput);
  const task = getTask(production, artifact.taskId);
  production.submittedArtifacts.push(artifact);
  if (!task) {
    const rejection = { artifactId: artifact.artifactId, reason: 'unknown_task', at: nowIso() };
    production.rejectedArtifacts.push(rejection);
    return { accepted: false, artifact, validation: { ok: false, code: 'schema', errors: [{ code: 'schema', message: 'unknown task' }] } };
  }
  const validation = validateArtifact(production, task, artifact);
  artifact.validation = validation;
  if (!validation.ok) {
    production.rejectedArtifacts.push({
      artifactId: artifact.artifactId, taskId: task.taskId, reason: validation.code,
      errors: validation.errors, at: nowIso(), sourceRevision: artifact.sourceRevision,
    });
    return { accepted: false, artifact, validation };
  }
  return { accepted: true, artifact, validation, task };
}

export function acceptArtifact(production, artifact) {
  const task = getTask(production, artifact.taskId);
  if (!task) throw Object.assign(new Error('Unknown task'), { code: 'not_found' });
  const validation = validateArtifact(production, task, artifact);
  if (!validation.ok) {
    production.rejectedArtifacts.push({
      artifactId: artifact.artifactId, taskId: task.taskId, reason: validation.code,
      errors: validation.errors, at: nowIso(),
    });
    return { accepted: false, validation };
  }
  production.approvedArtifacts = production.approvedArtifacts.filter(item => item.artifactId !== artifact.artifactId);
  production.approvedArtifacts.push(artifact);
  task.status = 'completed';
  task.resultArtifactId = artifact.artifactId;
  task.error = null;
  task.timings.finishedAt = nowIso();
  if (task.timings.startedAt) {
    task.timings.runMs = Math.max(0, Date.parse(task.timings.finishedAt) - Date.parse(task.timings.startedAt));
  }
  recordHistory(production, task, 'task.completed');

  if (artifact.outputType === 'propResource') {
    const assetKey = artifact.payload?.assetKey || artifact.payload?.propKey || task.inputs.assetKey;
    if (assetKey) publishAsset(production, assetKey, artifact);
  }

  refreshReadiness(production);
  return { accepted: true, validation, task, released: getReadyTasksSafe(production) };
}

function getReadyTasksSafe(production) {
  try { return getReadyTasks(production); }
  catch { return []; }
}

export function completeTask(production, taskId, payload = {}, extra = {}) {
  const task = getTask(production, taskId);
  if (!task) throw Object.assign(new Error(`Unknown task ${taskId}`), { code: 'not_found' });
  if (task.status !== 'running' && task.status !== 'assigned') startTask(production, taskId);
  const artifact = createArtifact({
    artifactId: extra.artifactId || `art-${task.taskId}-v${task.attempts || 1}`,
    taskId: task.taskId,
    productionId: production.productionId,
    sourceRevision: extra.sourceRevision ?? task.inputs.sourceRevision,
    inputFingerprints: extra.inputFingerprints ?? task.inputs.inputFingerprints,
    outputType: extra.outputType || task.allowedOutputs[0],
    authoringRole: extra.authoringRole || task.role,
    dependencyRefs: extra.dependencyRefs || task.dependsOn,
    version: extra.version || 1,
    payload: { sceneId: task.inputs.sceneId, assetKey: task.inputs.assetKey, ...payload },
    usage: extra.usage,
  });
  const submitted = submitArtifact(production, artifact);
  if (!submitted.accepted) return submitted;
  return acceptArtifact(production, artifact);
}

export function failTask(production, taskId, error = 'task failed') {
  const task = getTask(production, taskId);
  if (!task) throw Object.assign(new Error(`Unknown task ${taskId}`), { code: 'not_found' });
  task.status = 'failed';
  task.error = String(error).slice(0, 500);
  task.timings.finishedAt = nowIso();
  recordHistory(production, task, 'task.failed');
  production.updatedAt = nowIso();
  return task;
}

export function retryTask(production, taskId) {
  const task = getTask(production, taskId);
  if (!task) throw Object.assign(new Error(`Unknown task ${taskId}`), { code: 'not_found' });
  if (task.lockedByHuman) throw Object.assign(new Error('Task is locked by a human'), { code: 'locked' });
  if (task.attempts >= task.budget.maxAttempts) {
    task.status = 'failed';
    task.error = `Retry budget exhausted (${task.budget.maxAttempts})`;
    recordHistory(production, task, 'task.failed');
    return task;
  }
  task.status = 'retrying';
  task.error = null;
  recordHistory(production, task, 'task.retrying');
  refreshReadiness(production);
  return task;
}

export function cancelTask(production, taskId, reason = 'cancelled') {
  const task = getTask(production, taskId);
  if (!task) return null;
  if (task.status === 'completed') return task;
  task.status = 'cancelled';
  task.error = reason;
  task.timings.finishedAt = nowIso();
  recordHistory(production, task, 'task.cancelled');
  return task;
}

export function registerAssetDemand(production, assetKey, consumerTaskId) {
  const key = slugKey(assetKey);
  const consumer = getTask(production, consumerTaskId);
  if (!consumer) throw Object.assign(new Error(`Unknown consumer ${consumerTaskId}`), { code: 'not_found' });
  production.assetDemands ??= {};
  production.publishedAssets ??= {};

  if (production.publishedAssets[key]) {
    return {
      created: false,
      alreadyPublished: true,
      assetTaskId: production.assetDemands[key]?.taskId || null,
      consumers: production.assetDemands[key]?.consumers || [consumerTaskId],
      generationRequests: production.assetDemands[key]?.generationRequests || 0,
    };
  }

  let demand = production.assetDemands[key];
  let created = false;
  if (!demand) {
    const taskId = `asset-${key}`;
    const briefTask = getTask(production, 'brief-interpret');
    addTask(production, {
      taskId,
      role: 'prop_artist',
      department: 'art',
      dependsOn: briefTask ? ['brief-interpret'] : [],
      inputs: {
        assetKey: key,
        appliesTo: [`prop:${key}`, 'brief'],
        sourceRevision: production.revision,
      },
      allowedOutputs: ['propResource'],
      budget: { maxAttempts: 3 },
    });
    demand = {
      assetKey: key,
      taskId,
      consumers: [],
      published: false,
      generationRequests: 1,
      createdAt: nowIso(),
    };
    production.assetDemands[key] = demand;
    created = true;
  }

  if (!demand.consumers.includes(consumerTaskId)) demand.consumers.push(consumerTaskId);
  if (!consumer.dependsOn.includes(demand.taskId)) consumer.dependsOn.push(demand.taskId);
  if (consumer.status === 'ready') consumer.status = 'waiting';
  rebuildGraph(production);
  refreshReadiness(production);
  return {
    created,
    alreadyPublished: false,
    assetTaskId: demand.taskId,
    consumers: [...demand.consumers],
    generationRequests: demand.generationRequests,
  };
}

export function publishAsset(production, assetKey, artifact) {
  const key = slugKey(assetKey);
  production.publishedAssets ??= {};
  production.publishedAssets[key] = {
    artifactId: artifact?.artifactId || null,
    publishedAt: nowIso(),
    assetKey: key,
  };
  const demand = production.assetDemands?.[key];
  if (demand) demand.published = true;
  if (production.bible && Array.isArray(production.bible.props)) {
    if (!production.bible.props.some(prop => prop.id === key)) {
      production.bible.props.push({ id: key, name: artifact?.payload?.name || key });
    }
  }
  refreshReadiness(production);
  return production.publishedAssets[key];
}

function keyMatches(pattern, changed) {
  if (pattern === changed) return true;
  if (pattern.endsWith(':*')) {
    const prefix = pattern.slice(0, -1);
    return changed.startsWith(prefix);
  }
  return false;
}

function taskTouchesKeys(task, changedKeys) {
  const keys = new Set(changedKeys);
  if (keys.has('brief') || keys.has('bible') || keys.has('*')) return true;
  const applies = task.inputs?.appliesTo || [];
  if (applies.some(pattern => [...keys].some(changed => keyMatches(pattern, changed)))) return true;
  if (task.inputs?.sceneId && keys.has(`scene:${task.inputs.sceneId}`)) return true;
  if (task.inputs?.characterId && keys.has(`character:${task.inputs.characterId}`)) return true;
  if (task.inputs?.assetKey && (keys.has(`prop:${task.inputs.assetKey}`) || keys.has(task.inputs.assetKey))) return true;
  if ([...keys].some(key => key.startsWith('character:')) && ['animator', 'casting_director', 'blocking_director', 'continuity_supervisor'].includes(task.role)) {
    return true;
  }
  return false;
}

function artifactTouchesKeys(artifact, changedKeys) {
  const keys = new Set(changedKeys);
  if (keys.has('brief') || keys.has('bible') || keys.has('*')) return true;
  const payload = artifact.payload || {};
  if (payload.sceneId && keys.has(`scene:${payload.sceneId}`)) return true;
  if (payload.characterId && keys.has(`character:${payload.characterId}`)) return true;
  if (payload.assetKey && (keys.has(`prop:${payload.assetKey}`) || keys.has(payload.assetKey))) return true;
  return false;
}

export function invalidateAffectedTasks(production, changedKeys = []) {
  const keys = [...new Set(changedKeys.map(String))];
  const invalidated = [];
  const preserved = [];
  const cancelled = [];

  for (const task of tasksOf(production)) {
    if (!taskTouchesKeys(task, keys)) continue;
    if (task.lockedByHuman) {
      preserved.push(task.taskId);
      continue;
    }
    if (['pending', 'ready', 'assigned', 'running', 'waiting', 'retrying', 'failed', 'completed'].includes(task.status)) {
      const previous = task.status;
      task.status = previous === 'running' || previous === 'assigned' ? 'cancelled' : 'invalidated';
      if (task.status === 'cancelled') {
        task.status = 'invalidated';
      }
      task.error = `Invalidated by revision ${production.revision}: ${keys.join(', ')}`;
      task.timings.finishedAt = nowIso();
      recordHistory(production, task, 'task.invalidated');
      invalidated.push(task.taskId);
      cancelled.push(task.taskId);
    }
  }

  const keptArtifacts = [];
  const droppedArtifacts = [];
  for (const artifact of production.approvedArtifacts) {
    if (artifactTouchesKeys(artifact, keys)) droppedArtifacts.push(artifact);
    else keptArtifacts.push(artifact);
  }
  production.approvedArtifacts = keptArtifacts;
  for (const artifact of droppedArtifacts) {
    production.rejectedArtifacts.push({
      artifactId: artifact.artifactId,
      taskId: artifact.taskId,
      reason: 'stale',
      at: nowIso(),
      changedKeys: keys,
    });
  }

  const replanned = [];
  for (const taskId of invalidated) {
    const old = getTask(production, taskId);
    if (!old) continue;
    const nextId = `${old.taskId}-r${production.revision}`;
    if (production.tasks[nextId]) continue;
    const next = addTask(production, {
      taskId: nextId,
      parentTaskId: old.taskId,
      role: old.role,
      department: old.department,
      dependsOn: (old.dependsOn || []).map(depId => {
        const replacement = `${depId}-r${production.revision}`;
        return production.tasks[replacement] ? replacement : depId;
      }).filter(depId => {
        const dep = getTask(production, depId);
        return dep && dep.status !== 'invalidated' && dep.status !== 'cancelled';
      }),
      provisionalInputs: old.provisionalInputs,
      inputs: {
        ...clone(old.inputs),
        sourceRevision: production.revision,
        appliesTo: old.inputs.appliesTo,
        sceneId: old.inputs.sceneId,
        characterId: old.inputs.characterId,
        assetKey: old.inputs.assetKey,
        inputFingerprints: fingerprint({
          taskId: nextId,
          sourceRevision: production.revision,
          keys,
          sceneId: old.inputs.sceneId || null,
        }),
        keyRevisions: Object.fromEntries((old.inputs.appliesTo || ['brief']).map(key => [key, production.keyRevisions[key] || production.revision])),
      },
      allowedOutputs: old.allowedOutputs,
      budget: old.budget,
    });
    replanned.push(next.taskId);
  }

  for (const taskId of replanned) {
    const task = getTask(production, taskId);
    task.dependsOn = (task.dependsOn || []).map(depId => {
      const replacement = `${depId}-r${production.revision}`;
      return production.tasks[replacement] ? replacement : depId;
    });
  }

  rebuildGraph(production);
  refreshReadiness(production);
  production.plan = { ...production.plan, revisedAt: nowIso(), revision: production.revision, changedKeys: keys };
  return {
    revision: production.revision,
    changedKeys: keys,
    invalidated,
    cancelled,
    preservedArtifacts: keptArtifacts.map(item => item.artifactId),
    droppedArtifacts: droppedArtifacts.map(item => item.artifactId),
    preservedTasks: preserved,
    replanned,
  };
}

export function applyCreativeChange(production, { brief, biblePatch, changedKeys, locks } = {}) {
  if (typeof brief === 'string' && brief.trim()) {
    production.brief = brief.trim();
    production.bible.originalBrief = production.brief;
  }
  if (biblePatch && typeof biblePatch === 'object') {
    production.bible = { ...production.bible, ...biblePatch, revision: production.bible.revision };
  }
  if (locks) {
    production.bible.locks = {
      scenes: [...new Set([...(production.bible.locks.scenes || []), ...(locks.scenes || [])])],
      characters: [...new Set([...(production.bible.locks.characters || []), ...(locks.characters || [])])],
      dialogue: [...new Set([...(production.bible.locks.dialogue || []), ...(locks.dialogue || [])])],
    };
  }
  const keys = changedKeys?.length ? changedKeys : ['brief'];
  bumpRevision(production, keys);
  return invalidateAffectedTasks(production, keys);
}

export function mergeApprovedArtifacts(production) {
  const artifacts = [...(production.approvedArtifacts || [])].sort((a, b) => {
    const type = String(a.outputType).localeCompare(String(b.outputType));
    if (type) return type;
    const scene = String(a.payload?.sceneId || '').localeCompare(String(b.payload?.sceneId || ''));
    if (scene) return scene;
    return String(a.artifactId).localeCompare(String(b.artifactId));
  });

  const assembled = {
    productionId: production.productionId,
    revision: production.revision,
    characters: {},
    scenes: {},
    props: {},
    environments: {},
    blocking: {},
    motion: {},
    camera: {},
    sound: {},
    graphics: {},
    reviews: [],
    screenplay: { scenes: [] },
  };

  const occupied = new Map();
  for (const artifact of artifacts) {
    const slot = `${artifact.outputType}::${artifact.payload?.sceneId || ''}::${artifact.payload?.characterId || ''}::${artifact.payload?.assetKey || ''}::${artifact.authoringRole || ''}`;
    if (occupied.has(slot) && occupied.get(slot) !== artifact.artifactId) {
      const error = new Error(`Conflicting artifacts for ${slot}`);
      error.code = 'conflict';
      throw error;
    }
    occupied.set(slot, artifact.artifactId);
    const payload = artifact.payload || {};
    switch (artifact.outputType) {
      case 'characterPackage':
        assembled.characters[payload.characterId || artifact.artifactId] = payload;
        break;
      case 'screenplay':
        assembled.screenplay = { scenes: [], ...payload, scenes: Array.isArray(payload.scenes) ? payload.scenes : assembled.screenplay.scenes };
        break;
      case 'scriptScene':
        assembled.scenes[payload.sceneId || artifact.artifactId] = {
          ...(assembled.scenes[payload.sceneId] || {}),
          screenplay: payload,
        };
        assembled.screenplay.scenes = assembled.screenplay.scenes || [];
        assembled.screenplay.scenes.push(payload);
        break;
      case 'propResource':
        assembled.props[payload.assetKey || payload.propKey || artifact.artifactId] = payload;
        break;
      case 'environmentLayout':
        assembled.environments[payload.locationId || payload.sceneId || artifact.artifactId] = payload;
        break;
      case 'blockingPlan':
        assembled.blocking[payload.sceneId || artifact.artifactId] = payload;
        break;
      case 'motionTracks':
      case 'performanceCues':
        assembled.motion[payload.sceneId || artifact.artifactId] = payload;
        break;
      case 'cameraPlan':
        assembled.camera[payload.sceneId || artifact.artifactId] = payload;
        break;
      case 'soundCueSheet':
        assembled.sound[payload.sceneId || 'episode'] = payload;
        break;
      case 'graphicPackage':
        assembled.graphics[payload.sceneId || 'episode'] = payload;
        break;
      case 'qualityReport':
      case 'continuityReport':
        assembled.reviews.push(payload);
        break;
      case 'assembledScene':
        assembled.scenes[payload.sceneId || artifact.artifactId] = {
          ...(assembled.scenes[payload.sceneId] || {}),
          assembled: payload,
        };
        break;
      default:
        assembled[artifact.outputType] = payload;
    }
  }

  assembled.screenplay.scenes.sort((a, b) => String(a.sceneId || '').localeCompare(String(b.sceneId || '')));
  production.assembled = assembled;
  production.updatedAt = nowIso();
  return assembled;
}

export function planSceneProduction(production, { sceneIds = [], missingAssets = {}, compact = false } = {}) {
  const scenes = sceneIds.length ? sceneIds : ['scene-01', 'scene-02', 'scene-03'];
  production.plan = {
    kind: compact || scenes.length <= 1 ? 'compact' : 'parallel-scenes',
    sceneIds: scenes,
    createdAt: nowIso(),
    revision: production.revision,
  };

  addTask(production, {
    taskId: 'brief-interpret',
    role: 'executive_director',
    allowedOutputs: ['productionBible'],
    inputs: { appliesTo: ['brief'] },
  });
  addTask(production, {
    taskId: 'showrunner-plan',
    role: 'showrunner',
    dependsOn: ['brief-interpret'],
    allowedOutputs: ['narrativeStructure'],
    inputs: { appliesTo: ['brief'] },
  });

  if (!compact) {
    addTask(production, {
      taskId: 'cast-characters',
      role: 'casting_director',
      dependsOn: ['brief-interpret'],
      allowedOutputs: ['characterPackage'],
      inputs: { appliesTo: ['brief', 'character:*'] },
    });
    addTask(production, {
      taskId: 'art-direction',
      role: 'art_director',
      dependsOn: ['brief-interpret'],
      allowedOutputs: ['visualStyle'],
      inputs: { appliesTo: ['brief'] },
    });
    addTask(production, {
      taskId: 'sound-palette',
      role: 'sound_designer',
      dependsOn: ['brief-interpret'],
      allowedOutputs: ['soundCueSheet'],
      inputs: { appliesTo: ['brief'] },
    });
  }

  addTask(production, {
    taskId: 'write-screenplay',
    role: 'head_writer',
    dependsOn: compact ? ['showrunner-plan'] : ['showrunner-plan', 'cast-characters'],
    allowedOutputs: ['screenplay'],
    inputs: { appliesTo: ['brief'] },
  });

  for (const sceneId of scenes) {
    const writeId = `${sceneId}-write`;
    addTask(production, {
      taskId: writeId,
      role: 'head_writer',
      dependsOn: ['write-screenplay'],
      allowedOutputs: ['scriptScene'],
      inputs: { sceneId, appliesTo: [`scene:${sceneId}`, 'brief'] },
    });
    addTask(production, {
      taskId: `${sceneId}-blocking`,
      role: 'blocking_director',
      dependsOn: compact ? [writeId] : [writeId, 'cast-characters', 'art-direction'],
      allowedOutputs: ['blockingPlan'],
      inputs: { sceneId, appliesTo: [`scene:${sceneId}`] },
    });
    addTask(production, {
      taskId: `${sceneId}-animation`,
      role: 'animator',
      dependsOn: [`${sceneId}-blocking`],
      allowedOutputs: ['motionTracks', 'performanceCues'],
      inputs: { sceneId, appliesTo: [`scene:${sceneId}`] },
    });
    addTask(production, {
      taskId: `${sceneId}-camera`,
      role: 'cinematographer',
      dependsOn: [`${sceneId}-blocking`],
      allowedOutputs: ['cameraPlan'],
      inputs: { sceneId, appliesTo: [`scene:${sceneId}`] },
    });
    addTask(production, {
      taskId: `${sceneId}-assemble`,
      role: 'editor',
      dependsOn: [`${sceneId}-animation`, `${sceneId}-camera`],
      allowedOutputs: ['assembledScene'],
      inputs: { sceneId, appliesTo: [`scene:${sceneId}`] },
    });
    addTask(production, {
      taskId: `${sceneId}-preview`,
      role: 'editor',
      dependsOn: [`${sceneId}-assemble`],
      allowedOutputs: ['storyboardPreview'],
      inputs: { sceneId, appliesTo: [`scene:${sceneId}`] },
    });
    addTask(production, {
      taskId: `${sceneId}-visual-review`,
      role: 'visual_reviewer',
      dependsOn: [`${sceneId}-preview`],
      allowedOutputs: ['qualityReport'],
      inputs: { sceneId, appliesTo: [`scene:${sceneId}`] },
    });
    addTask(production, {
      taskId: `${sceneId}-technical-review`,
      role: 'technical_reviewer',
      dependsOn: [`${sceneId}-assemble`],
      allowedOutputs: ['qualityReport'],
      inputs: { sceneId, appliesTo: [`scene:${sceneId}`] },
    });
  }

  addTask(production, {
    taskId: 'continuity-review',
    role: 'continuity_supervisor',
    dependsOn: scenes.map(sceneId => `${sceneId}-write`),
    allowedOutputs: ['continuityReport'],
    inputs: { appliesTo: ['brief'] },
  });
  addTask(production, {
    taskId: 'edit-episode',
    role: 'editor',
    dependsOn: scenes.map(sceneId => `${sceneId}-assemble`),
    allowedOutputs: ['assembledEpisode'],
    inputs: { appliesTo: ['brief'] },
  });

  for (const [sceneId, keys] of Object.entries(missingAssets)) {
    for (const assetKey of keys) {
      const consumer = `${sceneId}-blocking`;
      if (getTask(production, consumer)) registerAssetDemand(production, assetKey, consumer);
    }
  }

  rebuildGraph(production);
  const cycles = detectCycles(production);
  if (cycles.cyclic) {
    const error = new Error('Planned graph contains a cycle');
    error.code = 'cycle';
    throw error;
  }
  refreshReadiness(production);
  return production.plan;
}

export function scenePreviewReadyWithoutGlobalBarrier(production, finishedSceneId, unfinishedSceneId) {
  const preview = getTask(production, `${finishedSceneId}-preview`);
  const otherAssemble = getTask(production, `${unfinishedSceneId}-assemble`);
  return Boolean(preview && otherAssemble && preview.status === 'completed' && otherAssemble.status !== 'completed');
}

export function pauseProduction(production, reason = 'paused') {
  production.status = 'paused';
  production.recovery = { ...production.recovery, reason };
  production.updatedAt = nowIso();
  return production;
}

export function resumeProduction(production) {
  if (production.status === 'cancelled' || production.status === 'completed') return production;
  production.status = 'running';
  production.recovery = { ...production.recovery, resumable: false, resumedAt: nowIso() };
  for (const task of tasksOf(production)) {
    if (task.status === 'retrying' || (task.status === 'waiting' && hardDepsSatisfied(production, task))) {
      task.status = 'pending';
    }
  }
  refreshReadiness(production);
  production.updatedAt = nowIso();
  return production;
}

export function cancelProduction(production, reason = 'cancelled') {
  production.status = 'cancelled';
  production.cancellation = {
    requested: true, at: nowIso(), reason,
    cancelledTaskIds: [],
  };
  for (const task of tasksOf(production)) {
    if (!['completed', 'cancelled', 'invalidated'].includes(task.status)) {
      cancelTask(production, task.taskId, reason);
      production.cancellation.cancelledTaskIds.push(task.taskId);
    }
  }
  production.updatedAt = nowIso();
  return production;
}

export function startProduction(production) {
  production.status = 'running';
  production.updatedAt = nowIso();
  refreshReadiness(production);
  return production;
}

export function snapshotConcurrency(production) {
  const running = tasksOf(production).filter(task => task.status === 'running' || task.status === 'assigned');
  return {
    running: running.map(task => task.taskId),
    count: running.length,
    ready: tasksOf(production).filter(task => task.status === 'ready').map(task => task.taskId),
  };
}
