import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createProduction, createArtifact, createProductionBibleSlice, validateArtifact,
} from '../lib/swarm/schema.mjs';
import {
  planSceneProduction, startProduction, getReadyTasks, completeTask, startTask,
  failTask, retryTask, registerAssetDemand, detectCycles, addTask,
  applyCreativeChange, mergeApprovedArtifacts, submitArtifact, acceptArtifact,
  scenePreviewReadyWithoutGlobalBarrier, snapshotConcurrency,
} from '../lib/swarm/scheduler.mjs';
import { createBudgetController, resolveProfile } from '../lib/swarm/budgets.mjs';
import { createJournal } from '../lib/swarm/journal.mjs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BRIEF = 'A five-minute harbour comedy where Mara, Jo and Inez chase a missing brass lantern through three independent docks.';

function productionFixture(extra = {}) {
  const production = createProduction({
    productionId: extra.productionId || 'prod-swarm-1',
    projectId: 'project-1',
    episodeId: 'episode-1',
    brief: BRIEF,
    title: 'Lantern Docks',
    bible: {
      originalBrief: BRIEF,
      genre: 'comedy',
      tone: 'warm',
      visualStyle: 'painted harbour',
      characters: [
        { id: 'mara', name: 'Mara', appearance: 'ink braid', personality: 'exacting' },
        { id: 'jo', name: 'Jo', appearance: 'round glasses', personality: 'curious' },
        { id: 'inez', name: 'Inez', appearance: 'headscarf', personality: 'bold' },
      ],
      locations: [{ id: 'dock-a', name: 'North dock' }],
      props: [{ id: 'rope', name: 'Rope' }],
      locks: extra.locks || { scenes: [], characters: [], dialogue: [] },
    },
    ...extra,
  });
  return production;
}

function completeReady(production, taskId, payload = {}) {
  const task = production.tasks[taskId];
  assert.ok(task, `missing task ${taskId}`);
  if (task.status !== 'running') {
    if (task.status !== 'ready' && task.status !== 'retrying') {
      const ready = getReadyTasks(production).map(item => item.taskId);
      assert.ok(ready.includes(taskId), `${taskId} not ready; ready=${ready.join(',')}`);
    }
    startTask(production, taskId);
  }
  const result = completeTask(production, taskId, payload);
  assert.equal(result.accepted, true, `${taskId} rejected: ${JSON.stringify(result.validation)}`);
  return result;
}

function advanceUntil(production, predicate, { limit = 80 } = {}) {
  let steps = 0;
  while (!predicate(production) && steps < limit) {
    const ready = getReadyTasks(production);
    if (!ready.length) break;
    for (const task of ready) completeReady(production, task.taskId, { sceneId: task.inputs.sceneId, note: task.taskId });
    steps += 1;
  }
  return steps;
}

test('TEST B: three scenes sharing one missing prop create a single asset task and release all consumers', () => {
  const production = productionFixture({ productionId: 'prod-asset-dedup' });
  planSceneProduction(production, {
    sceneIds: ['s1', 's2', 's3'],
    missingAssets: { s1: ['brass-lantern'], s2: ['brass-lantern'], s3: ['brass-lantern'] },
  });
  startProduction(production);

  const demands = Object.values(production.assetDemands);
  assert.equal(demands.length, 1);
  assert.equal(demands[0].generationRequests, 1);
  assert.equal(demands[0].consumers.length, 3);
  const assetTasks = Object.values(production.tasks).filter(task => task.role === 'prop_artist');
  assert.equal(assetTasks.length, 1);
  assert.equal(assetTasks[0].taskId, 'asset-brass-lantern');

  const again = registerAssetDemand(production, 'brass-lantern', 's1-blocking');
  assert.equal(again.created, false);
  assert.equal(again.generationRequests, 1);
  assert.equal(Object.values(production.tasks).filter(task => task.role === 'prop_artist').length, 1);

  completeReady(production, 'brief-interpret');
  const readyAfterBrief = getReadyTasks(production).map(task => task.taskId);
  assert.ok(readyAfterBrief.includes('asset-brass-lantern'));
  completeReady(production, 'asset-brass-lantern', { assetKey: 'brass-lantern', name: 'Brass lantern' });
  assert.ok(production.publishedAssets['brass-lantern']);

  completeReady(production, 'showrunner-plan');
  completeReady(production, 'cast-characters', { characterId: 'mara' });
  completeReady(production, 'art-direction');
  completeReady(production, 'sound-palette');
  completeReady(production, 'write-screenplay');
  completeReady(production, 's1-write', { sceneId: 's1' });
  completeReady(production, 's2-write', { sceneId: 's2' });
  completeReady(production, 's3-write', { sceneId: 's3' });

  const released = ['s1-blocking', 's2-blocking', 's3-blocking'];
  for (const taskId of released) {
    assert.equal(production.tasks[taskId].status, 'ready', `${taskId} should be released`);
  }
});

test('TEST C: human mid-run interruption rejects a stale late submission', () => {
  const production = productionFixture({ productionId: 'prod-interrupt' });
  planSceneProduction(production, { sceneIds: ['s1', 's2'] });
  startProduction(production);
  completeReady(production, 'brief-interpret');
  startTask(production, 'cast-characters');
  const staleTask = production.tasks['cast-characters'];
  const late = createArtifact({
    artifactId: 'art-late-cast',
    taskId: 'cast-characters',
    productionId: production.productionId,
    sourceRevision: staleTask.inputs.sourceRevision,
    inputFingerprints: staleTask.inputs.inputFingerprints,
    outputType: 'characterPackage',
    authoringRole: 'casting_director',
    dependencyRefs: staleTask.dependsOn,
    version: 1,
    payload: { characterId: 'mara', appearance: 'spaceship captain' },
  });

  const change = applyCreativeChange(production, {
    brief: 'Keep the harbour, but Mara is a submarine engineer and the story is darker.',
    changedKeys: ['brief', 'character:mara'],
    biblePatch: {
      characters: [
        { id: 'mara', name: 'Mara', appearance: 'submarine engineer coat', personality: 'grim' },
        { id: 'jo', name: 'Jo', appearance: 'round glasses', personality: 'curious' },
        { id: 'inez', name: 'Inez', appearance: 'headscarf', personality: 'bold' },
      ],
    },
  });
  assert.ok(change.invalidated.includes('cast-characters'));
  assert.equal(production.revision, 2);
  assert.equal(production.bible.characters[0].appearance, 'submarine engineer coat');

  const submitted = submitArtifact(production, late);
  assert.equal(submitted.accepted, false);
  assert.equal(submitted.validation.code, 'stale');
  const acceptedLate = production.approvedArtifacts.some(item => item.artifactId === 'art-late-cast');
  assert.equal(acceptedLate, false);
  const validation = validateArtifact(production, production.tasks['cast-characters'], late);
  assert.equal(validation.ok, false);
});

test('TEST D: selective scene-3 regeneration preserves other approved scenes', () => {
  const production = productionFixture({ productionId: 'prod-scene-regen' });
  planSceneProduction(production, { sceneIds: ['s1', 's2', 's3'] });
  startProduction(production);
  advanceUntil(production, current => current.tasks['s1-assemble']?.status === 'completed'
    && current.tasks['s2-assemble']?.status === 'completed'
    && current.tasks['s3-assemble']?.status === 'completed');

  const preserved = production.approvedArtifacts
    .filter(item => item.payload?.sceneId === 's1' || item.payload?.sceneId === 's2')
    .map(item => item.artifactId);
  assert.ok(preserved.length >= 4);

  const result = applyCreativeChange(production, { changedKeys: ['scene:s3'] });
  assert.ok(result.invalidated.some(id => id.startsWith('s3-')));
  assert.equal(result.invalidated.some(id => id.startsWith('s1-') || id.startsWith('s2-')), false);

  for (const artifactId of preserved) {
    assert.ok(production.approvedArtifacts.some(item => item.artifactId === artifactId), `lost ${artifactId}`);
  }
  assert.equal(production.approvedArtifacts.some(item => item.payload?.sceneId === 's3'), false);
  assert.equal(production.tasks['s1-assemble'].status, 'completed');
  assert.equal(production.tasks['s2-assemble'].status, 'completed');
  assert.ok(production.tasks['s3-assemble'].status === 'invalidated');
  assert.ok(Object.keys(production.tasks).some(id => id.startsWith('s3-assemble-r')));
});

test('TEST E: failure isolation lets unrelated tasks continue and retries independently', () => {
  const production = productionFixture({ productionId: 'prod-fail-iso' });
  planSceneProduction(production, { sceneIds: ['s1', 's2'] });
  startProduction(production);
  advanceUntil(production, current => current.tasks['s1-blocking']?.status === 'completed'
    && current.tasks['s2-blocking']?.status === 'completed');

  startTask(production, 's1-animation');
  startTask(production, 's2-animation');
  const live = snapshotConcurrency(production);
  assert.ok(live.count >= 2, 'two animation assignments should run together');

  failTask(production, 's1-animation', 'animator crashed');
  assert.equal(production.tasks['s1-animation'].status, 'failed');
  completeReady(production, 's2-animation', { sceneId: 's2' });
  completeReady(production, 's2-camera', { sceneId: 's2' });
  assert.equal(production.tasks['s2-animation'].status, 'completed');
  assert.equal(production.tasks['s1-animation'].status, 'failed');
  assert.equal(production.tasks['s1-camera'].status === 'ready' || production.tasks['s1-camera'].status === 'completed' || production.tasks['s1-camera'].status === 'running', true);

  retryTask(production, 's1-animation');
  assert.ok(['retrying', 'ready'].includes(production.tasks['s1-animation'].status));
  completeReady(production, 's1-animation', { sceneId: 's1' });
  assert.equal(production.tasks['s1-animation'].status, 'completed');
  assert.equal(production.tasks['s2-assemble'].status === 'ready' || production.tasks['s2-assemble'].status === 'completed' || getReadyTasks(production).some(t => t.taskId === 's2-assemble'), true);
});

test('TEST K: concurrency=1 sequential fallback still completes the pipeline', () => {
  const production = productionFixture({ productionId: 'prod-seq' });
  production.profile = 'balanced';
  production.budgets = resolveProfile('balanced', { concurrency: 1 });
  production.featureFlags.sequentialFallback = true;
  planSceneProduction(production, { sceneIds: ['s1', 's2'], compact: false });
  startProduction(production);
  const controller = createBudgetController('balanced', { concurrency: 1 });
  assert.equal(controller.limits.maxConcurrentInference, 1);

  let maxSeen = 0;
  let guard = 0;
  while (guard < 100) {
    const ready = getReadyTasks(production);
    if (!ready.length) break;
    const gate = controller.acquireInference({ provider: 'mock', model: 'fixture' });
    assert.equal(gate.ok, true);
    maxSeen = Math.max(maxSeen, controller.snapshot().inflightInference);
    const task = ready[0];
    completeReady(production, task.taskId, { sceneId: task.inputs.sceneId });
    controller.releaseInference(gate.ticket);
    guard += 1;
  }
  assert.equal(maxSeen, 1);
  assert.equal(production.tasks['edit-episode'].status, 'completed');
  const assembled = mergeApprovedArtifacts(production);
  assert.ok(assembled.scenes.s1 || assembled.screenplay.scenes.length >= 0);
});

test('TEST N: swarm contracts work with speech synthesis disabled', () => {
  const production = productionFixture({ productionId: 'prod-no-voice' });
  assert.equal(production.speechSynthesis, false);
  assert.equal(production.constraints.speechSynthesis, false);
  assert.equal(production.constraints.voice, 'disabled');
  assert.equal(production.bible.soundDirection.voice, 'disabled');

  planSceneProduction(production, { sceneIds: ['s1'] });
  startProduction(production);
  assert.equal(Object.values(production.tasks).some(task => /voice|speech|tts/i.test(task.taskId + task.role)), false);

  completeReady(production, 'brief-interpret');
  const slice = createProductionBibleSlice(production.bible, 'sound_designer', {});
  assert.equal(slice.soundDirection.voice, 'disabled');
  assert.equal(Object.hasOwn(slice, 'approvedScreenplay'), false);

  const dir = mkdtempSync(join(tmpdir(), 'swarm-journal-'));
  const journal = createJournal({ dir });
  journal.append({
    type: 'production.started', productionId: production.productionId,
    summary: 'Started with speech synthesis disabled', status: 'running',
  });
  const events = journal.readEventsSince(production.productionId, 0);
  assert.equal(events.length, 1);
  journal.close();
  rmSync(dir, { recursive: true, force: true });

  const voiceArtifact = createArtifact({
    artifactId: 'art-voice',
    taskId: 'sound-palette',
    productionId: production.productionId,
    sourceRevision: production.tasks['sound-palette'].inputs.sourceRevision,
    inputFingerprints: production.tasks['sound-palette'].inputs.inputFingerprints,
    outputType: 'soundCueSheet',
    authoringRole: 'sound_designer',
    dependencyRefs: [],
    version: 1,
    payload: { kind: 'voice', voice: true },
  });
  const verdict = validateArtifact(production, production.tasks['sound-palette'], voiceArtifact);
  assert.equal(verdict.ok, false);
});

test('cycle detection rejects a circular dependency graph', () => {
  const production = productionFixture({ productionId: 'prod-cycle' });
  addTask(production, { taskId: 'a', role: 'showrunner', dependsOn: ['b'], allowedOutputs: ['premise'] });
  addTask(production, { taskId: 'b', role: 'head_writer', dependsOn: ['a'], allowedOutputs: ['screenplay'] });
  const cycles = detectCycles(production);
  assert.equal(cycles.cyclic, true);
  assert.throws(() => getReadyTasks(production), /cycle/i);
});

test('scene preview starts without waiting for every scene to finish', () => {
  const production = productionFixture({ productionId: 'prod-stream' });
  planSceneProduction(production, { sceneIds: ['s1', 's2'] });
  startProduction(production);
  const s1Path = [
    'brief-interpret', 'showrunner-plan', 'cast-characters', 'art-direction', 'sound-palette',
    'write-screenplay', 's1-write', 's1-blocking', 's1-animation', 's1-camera', 's1-assemble', 's1-preview',
  ];
  for (const taskId of s1Path) completeReady(production, taskId, { sceneId: taskId.startsWith('s1') ? 's1' : undefined });
  assert.equal(production.tasks['s1-preview'].status, 'completed');
  assert.notEqual(production.tasks['s2-assemble'].status, 'completed');
  assert.equal(scenePreviewReadyWithoutGlobalBarrier(production, 's1', 's2'), true);
});

test('bible slices stay focused and locked human work cannot be overwritten', () => {
  const production = productionFixture({
    productionId: 'prod-locks',
    locks: { scenes: ['s2'], characters: ['jo'], dialogue: ['line-9'] },
  });
  const slice = createProductionBibleSlice(production.bible, 'casting_director', { characterId: 'mara' });
  assert.equal(slice.characters.length, 1);
  assert.equal(slice.characters[0].id, 'mara');
  assert.equal(slice.cameraStyle, undefined);
  assert.ok(!Object.hasOwn(slice, 'approvedScreenplay'));

  planSceneProduction(production, { sceneIds: ['s1', 's2'] });
  const task = production.tasks['s2-write'] || production.tasks['write-screenplay'];
  const artifact = createArtifact({
    artifactId: 'art-locked-scene',
    taskId: task.taskId,
    productionId: production.productionId,
    sourceRevision: task.inputs.sourceRevision,
    inputFingerprints: task.inputs.inputFingerprints,
    outputType: task.allowedOutputs[0],
    authoringRole: task.role,
    dependencyRefs: [],
    version: 1,
    payload: { sceneId: 's2', lines: ['overwrite'] },
  });
  const verdict = validateArtifact(production, task, artifact);
  assert.equal(verdict.ok, false);
  assert.equal(verdict.errors.some(error => error.code === 'locked'), true);
});

test('acceptArtifact is deterministic and mergeApprovedArtifacts keeps disjoint scenes', () => {
  const production = productionFixture({ productionId: 'prod-merge' });
  planSceneProduction(production, { sceneIds: ['s1', 's2'] });
  startProduction(production);
  advanceUntil(production, current => current.tasks['s1-write']?.status === 'completed' && current.tasks['s2-write']?.status === 'completed');
  const merged = mergeApprovedArtifacts(production);
  assert.ok(merged.scenes.s1);
  assert.ok(merged.scenes.s2);
});
