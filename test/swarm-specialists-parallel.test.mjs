// Acceptance tests A, J, N for Production Swarm specialists and parallel runner.
// Fixture workers only: no paid calls, no speech synthesis.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SPECIALIST_ROLES,
  DEPARTMENTS,
  getSpecialist,
  listSpecialists,
  rosterForProduction,
  sliceBible,
  createProductionBible,
  createFixtureProvider,
  executeSpecialist,
} from '../lib/swarm/specialists.mjs';
import { buildEpisodePlan, createSwarmRunner, detectCycles } from '../lib/swarm/runner.mjs';

const FIVE_MINUTE_BRIEF = 'A five-minute warm comedy at the Lantern Bay diner where Mara, Jo and Pim pass a brass lantern through five independent scenes before the ferry leaves.';

test('specialist roster covers every logical role with focused bible slices', () => {
  assert.equal(SPECIALIST_ROLES.length, 18);
  const listed = listSpecialists();
  assert.equal(listed.length, 18);
  assert.ok(SPECIALIST_ROLES.includes('asset_director'));
  for (const role of SPECIALIST_ROLES) {
    const spec = getSpecialist(role);
    assert.equal(spec.role, role);
    assert.ok(spec.department);
    assert.ok(spec.allowedOutputs.length >= 1);
    assert.ok(spec.bibleSliceKeys.length >= 1);
    assert.ok(spec.bibleSliceKeys.length < 20, `${role} must not receive the entire bible`);
    assert.equal(typeof spec.execute, 'function');
  }
  for (const dept of ['direction', 'writing', 'art', 'animation', 'camera', 'audio', 'review', 'assembly']) {
    assert.ok(DEPARTMENTS[dept], dept);
  }
  const bible = createProductionBible(FIVE_MINUTE_BRIEF);
  const slice = sliceBible(bible, getSpecialist('casting_director').bibleSliceKeys);
  assert.ok(slice.characters);
  assert.equal(slice.approvedScreenplay, undefined);
  assert.equal(slice.soundDirection, undefined);
});

test('short productions scale the roster down and keep voice disabled', async () => {
  const compact = rosterForProduction({ durationSeconds: 60, sceneCount: 2 });
  const full = rosterForProduction({ durationSeconds: 300, sceneCount: 5 });
  assert.equal(compact.scale, 'compact');
  assert.equal(full.scale, 'full');
  assert.ok(compact.roles.length < full.roles.length);
  const runner = createSwarmRunner();
  assert.equal(runner.swarmEnabled, false);
  assert.equal(runner.voiceEnabled, false);
  assert.equal(runner.concurrency, 1);
});

test('TEST A — parallel original five-minute episode demonstrates concurrent assignments', async () => {
  const plan = buildEpisodePlan(FIVE_MINUTE_BRIEF, { name: 'balanced', concurrency: 4 });
  assert.equal(detectCycles(plan.tasks).length, 0);
  assert.ok(plan.brief.sceneCount >= 5);
  assert.ok(plan.brief.durationSeconds >= 300);
  const afterBrief = ['cast-approved', 'sets-plan', 'write-screenplay', 'art-style', 'sound-palette'];
  for (const id of afterBrief) {
    const task = plan.tasks.find(t => t.taskId === id);
    assert.ok(task, id);
    assert.deepEqual(task.dependsOn.filter(d => afterBrief.includes(d)), []);
  }
  const lantern = plan.tasks.filter(t => t.taskId === 'asset-lantern');
  assert.equal(lantern.length, 1, 'shared lantern is requested once');

  const runner = createSwarmRunner({
    swarmEnabled: true,
    concurrency: 4,
    voiceEnabled: false,
    delayMs: 18,
    provider: createFixtureProvider({ delayMs: 18 }),
  });
  const production = await runner.startProduction(FIVE_MINUTE_BRIEF, {
    productionId: 'prod-test-a',
    profile: { name: 'fast', concurrency: 4 },
  });
  assert.equal(production.status, 'completed');
  assert.equal(production.voiceEnabled, false);
  assert.ok(production.episode?.playable);
  assert.ok(Object.keys(production.scenes).length >= 5);
  const windows = runner.concurrentWindows(production);
  assert.ok(windows.maxConcurrent >= 2, `expected concurrent assignments, got ${windows.maxConcurrent}`);
  assert.ok(production.metrics.maxConcurrent >= 2);
  const overlapping = windows.windows.filter(a => windows.windows.some(b => a.taskId !== b.taskId && a.start < b.end && b.start < a.end));
  assert.ok(overlapping.length >= 2, 'at least two assignments overlapped in time');
  const firstPreview = production.tasks.find(t => t.taskId === 'scene-01-preview');
  const lastSceneStart = production.tasks.find(t => t.taskId === 'scene-05-blocking');
  assert.ok(firstPreview?.endedAt);
  assert.ok(production.tasks.find(t => t.taskId === 'scene-01-visual-review' || t.taskId === 'scene-01-tech-review'));
  if (lastSceneStart?.startedAt && firstPreview?.endedAt) {
    assert.ok(firstPreview.endedAt <= (production.tasks.find(t => t.taskId === 'scene-05-approved')?.endedAt || Infinity));
  }
});

test('TEST J — parallel scenes keep recurring character, location, prop and story continuity', async () => {
  const runner = createSwarmRunner({
    swarmEnabled: true,
    concurrency: 4,
    delayMs: 8,
    provider: createFixtureProvider({ delayMs: 8 }),
  });
  const production = await runner.startProduction(FIVE_MINUTE_BRIEF, { productionId: 'prod-test-j' });
  assert.equal(production.status, 'completed');
  const names = production.bible.characters.map(c => c.name);
  assert.ok(names.includes('Mara') && names.includes('Jo'));
  const appearances = production.bible.characterAppearance;
  const screenplay = production.bible.approvedScreenplay;
  assert.ok(screenplay?.scenes?.length >= 5);
  for (const scene of screenplay.scenes) {
    for (const id of scene.characters) {
      assert.ok(appearances[id], `missing appearance for ${id} in ${scene.id}`);
    }
    assert.ok(scene.props.includes('lantern'));
    assert.equal(scene.location, production.bible.locations[0].id);
  }
  const assetTasks = production.tasks.filter(t => t.role === 'prop_artist' && t.taskId === 'asset-lantern');
  assert.equal(assetTasks.length, 1);
  assert.equal(assetTasks[0].status, 'completed');
  assert.equal(production.continuity?.consistent, true);
  const sceneIds = Object.keys(production.scenes);
  const blockingLooks = sceneIds.map(id => production.artifacts[`${id}-blocking`]?.payload?.blocking?.positions?.map(p => p.characterId).sort().join(','));
  assert.ok(blockingLooks.every(row => row === blockingLooks[0]));
});

test('TEST N — production and observability work with speech synthesis disabled', async () => {
  const runner = createSwarmRunner({
    swarmEnabled: true,
    concurrency: 3,
    voiceEnabled: false,
    delayMs: 6,
    provider: createFixtureProvider({ delayMs: 6 }),
  });
  const production = await runner.startProduction(FIVE_MINUTE_BRIEF, { productionId: 'prod-test-n' });
  assert.equal(production.status, 'completed');
  assert.equal(production.voiceEnabled, false);
  assert.equal(production.episode.voiceEnabled, false);
  const sound = production.approvedArtifacts.filter(a => a.authoringRole === 'sound_designer');
  assert.ok(sound.length >= 1);
  for (const artifact of sound) {
    assert.equal(artifact.payload.voiceEnabled, false);
    for (const cue of artifact.payload.soundCues || []) {
      assert.notEqual(cue.kind, 'voice');
      assert.notEqual(cue.voice, true);
    }
  }
  const events = runner.journal.all().filter(e => e.productionId === 'prod-test-n');
  assert.ok(events.some(e => e.type === 'production.created'));
  assert.ok(events.some(e => e.type === 'task.started'));
  assert.ok(events.some(e => e.type === 'production.completed'));
  assert.ok(events.every(e => e.seq && e.traceId && e.productionId));
  const soundExec = await executeSpecialist('sound_designer', {
    bible: production.bible,
    provider: createFixtureProvider({ delayMs: 0 }),
    voiceEnabled: false,
    task: { taskId: 'sound-check', inputs: { sceneId: 'scene-01' } },
  });
  assert.equal(soundExec.payload.voiceEnabled, false);
  assert.ok(soundExec.sliceKeysSent.every(key => getSpecialist('sound_designer').bibleSliceKeys.includes(key)));
});

test('sequential fallback remains functional at concurrency 1', async () => {
  const runner = createSwarmRunner({
    swarmEnabled: true,
    concurrency: 1,
    delayMs: 4,
    provider: createFixtureProvider({ delayMs: 4 }),
  });
  const production = await runner.startProduction(FIVE_MINUTE_BRIEF, { productionId: 'prod-seq' });
  assert.equal(production.status, 'completed');
  assert.equal(production.metrics.maxConcurrent, 1);
  assert.ok(production.episode?.playable);
});
