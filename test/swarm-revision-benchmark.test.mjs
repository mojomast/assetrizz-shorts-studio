// Acceptance test L and benchmark report validation for Production Swarm.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createFixtureProvider } from '../lib/swarm/specialists.mjs';
import { createSwarmRunner, decomposeRevisionPrompt } from '../lib/swarm/runner.mjs';
import { runSwarmBenchmark, validateBenchmarkReport } from '../lib/swarm/benchmark.mjs';

const BRIEF = 'A five-minute warm comedy at the Lantern Bay diner where Mara, Jo and Pim pass a brass lantern through five independent scenes before the ferry leaves.';
const COMPOUND = 'Replace the second character with a wizard, make the room darker, improve the last joke, add a dramatic zoom and change the ending music';

test('compound revision prompt decomposes into five specialist assignments', () => {
  const assignments = decomposeRevisionPrompt(COMPOUND, { bible: { characters: [{ name: 'Mara' }, { name: 'Jo' }, { name: 'Pim' }] } });
  const roles = assignments.map(a => a.role).sort();
  assert.deepEqual(roles, ['art_director', 'casting_director', 'cinematographer', 'head_writer', 'sound_designer']);
});

test('TEST L — five-way compound revision runs concurrently with one undo boundary', async () => {
  const runner = createSwarmRunner({
    swarmEnabled: true,
    concurrency: 5,
    delayMs: 16,
    provider: createFixtureProvider({ delayMs: 16 }),
  });
  const original = await runner.startProduction(BRIEF, { productionId: 'prod-test-l' });
  assert.equal(original.status, 'completed');
  const beforeJo = original.bible.characters[1].name;
  const beforeStyle = original.bible.visualStyle;
  const revision = await runner.planAndRunRevisionSwarm(original.productionId, COMPOUND);
  assert.equal(revision.assignments.length, 5);
  assert.ok(revision.concurrent, `expected concurrent revision work, max=${revision.maxConcurrent}`);
  assert.ok(revision.maxConcurrent >= 2);
  assert.equal(revision.verifications.length, 5);
  assert.ok(revision.verifications.every(v => v.ok), JSON.stringify(revision.verifications));
  assert.match(revision.summary, /Applied 5\/5/);
  assert.ok(revision.undoBoundary?.id);
  const revised = runner.getProduction(original.productionId);
  assert.match(JSON.stringify(revised.bible.characters).toLowerCase(), /wizard/);
  assert.ok(revised.bible.lighting === 'night' || /dark/i.test(revised.bible.visualStyle));
  const undone = runner.undoRevision(original.productionId);
  assert.equal(undone.bible.characters[1].name, beforeJo);
  assert.equal(undone.bible.visualStyle, beforeStyle);
  assert.equal(undone.undoStack.length, 0);
});

test('benchmark runner reports sequential vs parallel fixture metrics without claiming live speedups', async () => {
  const report = await runSwarmBenchmark({
    brief: BRIEF,
    modes: [1, 2, 4, 'adaptive'],
    delayMs: 6,
    skipShowrunnerBaseline: false,
  });
  const check = validateBenchmarkReport(report);
  assert.equal(check.ok, true, check.errors.join('; '));
  assert.equal(report.live, false);
  assert.equal(report.claimRealModelSpeedup, false);
  assert.match(report.disclaimer, /fixture|mock/i);
  assert.ok(report.baseline?.kind === 'existing-sequential-showrunner');
  assert.equal(report.runs.length, 4);
  const sequential = report.runs.find(r => r.concurrency === 1);
  const parallel = report.runs.find(r => r.concurrency === 4);
  assert.equal(sequential.metrics.maxConcurrent, 1);
  assert.ok(parallel.metrics.maxConcurrent >= 2);
  assert.ok(sequential.metrics.playable && parallel.metrics.playable);
  for (const run of report.runs) {
    assert.equal(run.live, false);
    assert.equal(run.claimRealModelSpeedup, false);
    assert.equal(typeof run.metrics.generationTimeMs, 'number');
    assert.equal(typeof run.metrics.encodeTimeMs, 'number');
    assert.equal(run.metrics.voiceEnabled, false);
  }
});

test('human pivot intervention bumps revision and preserves the runner contract', async () => {
  const runner = createSwarmRunner({
    swarmEnabled: true,
    concurrency: 2,
    delayMs: 4,
    provider: createFixtureProvider({ delayMs: 4 }),
  });
  const production = await runner.startProduction(BRIEF, { productionId: 'prod-pivot', run: false });
  const paused = runner.applyIntervention(production.productionId, { type: 'pause' });
  assert.equal(paused.paused, true);
  runner.applyIntervention(production.productionId, { type: 'resume' });
  const pivoted = runner.applyIntervention(production.productionId, {
    type: 'pivot',
    text: 'Change the spaceship to a submarine.',
    vehicle: 'submarine',
  });
  assert.equal(pivoted.revision, 2);
  assert.equal(pivoted.bible.vehicle, 'submarine');
});
