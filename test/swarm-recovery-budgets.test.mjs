import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createProduction } from '../lib/swarm/schema.mjs';
import {
  planSceneProduction, startProduction, completeTask, startTask,
} from '../lib/swarm/scheduler.mjs';
import {
  createBudgetController, checkBudget, backoffMs, resolveProfile, sequentialFallbackProfile,
} from '../lib/swarm/budgets.mjs';
import { createSwarmStore } from '../lib/swarm/store.mjs';
import { createJournal } from '../lib/swarm/journal.mjs';
import { EVENT_TYPES } from '../lib/swarm/schema.mjs';

function tempDir(t, prefix) {
  const dir = mkdtempSync(join(process.env.TMPDIR || tmpdir(), prefix));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function completeReady(production, taskId, payload = {}) {
  const task = production.tasks[taskId];
  if (task.status !== 'running') startTask(production, taskId);
  const result = completeTask(production, taskId, payload);
  assert.equal(result.accepted, true, JSON.stringify(result.validation));
}

test('TEST F: provider throttling uses bounded backoff and reduces concurrency', () => {
  const controller = createBudgetController('fast');
  assert.equal(controller.limits.maxConcurrentInference, 6);
  const first = controller.acquireInference({ provider: 'deepseek', model: 'deepseek-v4.1-flash' });
  const second = controller.acquireInference({ provider: 'deepseek', model: 'deepseek-v4.1-flash' });
  assert.equal(first.ok, true);
  assert.equal(second.ok, true);

  const signal = controller.onProviderSignal({ status: 429, code: 'rate_limited' });
  assert.equal(signal.bounded, true);
  assert.equal(signal.reduced, true);
  assert.ok(controller.limits.maxConcurrentInference < 6);
  assert.ok(controller.limits.maxConcurrentInference >= 1);
  assert.ok(signal.waitMs >= 0);
  assert.ok(signal.waitMs <= 8000);

  const waits = [1, 2, 3, 4, 5, 8].map(attempt => backoffMs(attempt, { random: () => 0.5 }));
  for (let i = 1; i < waits.length; i++) assert.ok(waits[i] >= waits[i - 1] || waits[i] === 8000);
  assert.ok(Math.max(...waits) <= 8000);

  let last = signal;
  for (let i = 0; i < 12; i++) last = controller.onProviderSignal({ status: 429 });
  assert.equal(controller.limits.maxConcurrentInference, 1);
  assert.equal(last.bounded, true);
  assert.ok(controller.snapshot().overloadCount >= 12);

  const blocked = controller.canStartInference({ provider: 'deepseek', model: 'deepseek-v4.1-flash' });
  assert.equal(blocked.ok, false);
});

test('TEST G: budget exhaustion stops gracefully and retains approved work', () => {
  const production = createProduction({
    productionId: 'prod-budget',
    brief: 'A short dock comedy.',
    profile: 'economy',
    budgets: { tokenBudget: 100, costBudget: 0.01, deadlineMs: 900000 },
  });
  planSceneProduction(production, { sceneIds: ['s1'] });
  startProduction(production);
  completeReady(production, 'brief-interpret', { title: 'Dock' });
  assert.equal(production.approvedArtifacts.length, 1);

  production.modelUsage.inputTokens = 80;
  production.modelUsage.outputTokens = 40;
  production.modelUsage.costUsd = 0.02;
  const verdict = checkBudget(production);
  assert.equal(verdict.exhausted, true);
  assert.equal(verdict.retainApproved, true);
  assert.equal(verdict.stop, true);
  assert.ok(verdict.reasons.includes('tokenBudget') || verdict.reasons.includes('costBudget'));
  assert.equal(production.approvedArtifacts.length, 1);
  assert.equal(production.tasks['brief-interpret'].status, 'completed');
  assert.equal(production.status, 'paused');
  assert.equal(production.recovery.budgetExhausted, true);
});

test('TEST H: restart recovery preserves durable state and resumes safely', t => {
  const dir = tempDir(t, 'swarm-recover-');
  const store = createSwarmStore(dir);
  const production = store.createAndSave({
    productionId: 'prod-restart',
    brief: 'Restart the harbour crew mid-scene.',
    title: 'Restart docks',
  });
  planSceneProduction(production, { sceneIds: ['s1', 's2'] });
  startProduction(production);
  completeReady(production, 'brief-interpret');
  startTask(production, 'cast-characters');
  startTask(production, 'art-direction');
  store.saveProduction(production);
  store.journal.append({
    type: 'task.started', productionId: production.productionId, taskId: 'cast-characters',
    role: 'casting_director', status: 'running', summary: 'Casting began',
  });
  const approvedBefore = production.approvedArtifacts.map(item => item.artifactId);
  store.close();

  const restarted = createSwarmStore(dir);
  const loaded = restarted.loadProduction('prod-restart');
  assert.ok(loaded);
  assert.equal(loaded.status, 'paused');
  assert.equal(loaded.recovery.resumable, true);
  assert.deepEqual(loaded.approvedArtifacts.map(item => item.artifactId), approvedBefore);
  assert.equal(loaded.tasks['brief-interpret'].status, 'completed');
  assert.equal(loaded.tasks['cast-characters'].status, 'retrying');
  assert.equal(loaded.tasks['art-direction'].status, 'retrying');
  const events = restarted.readEventsSince('prod-restart', 0);
  assert.ok(events.some(event => event.type === 'production.created'));
  assert.ok(events.some(event => event.type === 'production.paused'));
  assert.ok(events.some(event => event.seq === 1));

  loaded.status = 'running';
  loaded.tasks['cast-characters'].status = 'ready';
  completeReady(loaded, 'cast-characters', { characterId: 'mara' });
  restarted.saveProduction(loaded);
  const again = restarted.loadProduction('prod-restart');
  assert.equal(again.tasks['cast-characters'].status, 'completed');
  restarted.close();
});

test('journal cursor replay, live fan-out, sanitised reports and required event types', t => {
  const dir = tempDir(t, 'swarm-journal-');
  const journal = createJournal({ dir });
  const seen = [];
  const stop = journal.subscribe('prod-journal', event => seen.push(event.seq));

  for (const type of EVENT_TYPES) {
    journal.append({
      type,
      productionId: 'prod-journal',
      taskId: 's1-animation',
      role: 'animator',
      status: 'running',
      summary: `Public summary for ${type}`,
      metrics: { tokens: 3 },
      traceId: 'trace-prod-journal',
      apiKey: 'should-not-be-required',
    });
  }
  const all = journal.readEventsSince('prod-journal', 0);
  assert.equal(all.length, EVENT_TYPES.length);
  assert.equal(all[0].seq, 1);
  assert.equal(all[all.length - 1].seq, EVENT_TYPES.length);
  const mid = journal.readEventsSince('prod-journal', 10);
  assert.equal(mid[0].seq, 11);
  assert.equal(seen.length, EVENT_TYPES.length);

  const report = journal.exportReport('prod-journal', {
    productionId: 'prod-journal',
    status: 'running',
    revision: 1,
    title: 'Journal',
    brief: 'brief',
    approvedArtifacts: [],
    tasks: {},
    modelUsage: { calls: 1 },
    systemPrompt: 'secret system prompt',
    apiKey: 'sk-secret',
  });
  const encoded = JSON.stringify(report);
  assert.equal(encoded.includes('sk-secret'), false);
  assert.equal(encoded.includes('secret system prompt'), false);
  const spans = journal.toOtelSpans('prod-journal');
  assert.ok(Array.isArray(spans));
  stop();
  journal.close();
});

test('sequential fallback profile and concurrency of one remain fully functional', () => {
  const profile = sequentialFallbackProfile();
  assert.equal(profile.maxConcurrentInference, 1);
  assert.equal(profile.sequentialFallback, true);
  const custom = resolveProfile('custom', {
    maxConcurrentInference: 1,
    perProviderConcurrency: 1,
    tokenBudget: 12,
  });
  assert.equal(custom.maxConcurrentInference, 1);
  assert.equal(custom.tokenBudget, 12);
  const controller = createBudgetController(profile);
  const a = controller.acquireInference();
  const b = controller.acquireInference();
  assert.equal(a.ok, true);
  assert.equal(b.ok, false);
  controller.releaseInference(a.ticket);
  assert.equal(controller.acquireInference().ok, true);
});

test('store atomic persistence round-trips a production without enabling voice', t => {
  const dir = tempDir(t, 'swarm-store-');
  const store = createSwarmStore(dir);
  const production = store.createAndSave({ productionId: 'prod-store', brief: 'Silent harbour.' });
  assert.equal(production.constraints.voice, 'disabled');
  production.status = 'running';
  store.saveProduction(production);
  const raw = JSON.parse(readFileSync(join(dir, 'swarm', 'productions', 'prod-store.json'), 'utf8'));
  assert.equal(raw.productionId, 'prod-store');
  store.close();
});
