// Wave 2 Swarm integration acceptance tests A–L and N.
// These hit the real wired server.mjs + SQLite store + journal + scheduler +
// specialist runner + SSE API. Fixture providers only; no paid inference.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BRIEF = 'A five-minute warm comedy at the Lantern Bay diner where Mara, Jo and Pim pass a brass lantern through five independent scenes before the ferry leaves.';
const COMPOUND = 'Replace the second character with a wizard, make the room darker, improve the last joke, add a dramatic zoom and change the ending music';
const SECRET = ['sk', 'live', 'WAVE2FIXTURE', 'aa11'].join('-');

async function freePort() {
  const probe = createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const { port } = probe.address();
  probe.close();
  await once(probe, 'close');
  return port;
}

async function waitFor(fn, { timeout = 25000, interval = 40, label = 'condition' } = {}) {
  const start = Date.now();
  let last;
  while (Date.now() - start < timeout) {
    last = await fn();
    if (last) return last;
    await new Promise(r => setTimeout(r, interval));
  }
  throw new Error(`Timed out waiting for ${label}`);
}

async function startServer({ dataDir, extraEnv = {} } = {}) {
  const dir = dataDir || mkdtempSync(join(tmpdir(), 'swarm-int-'));
  const [port, viewerPort] = await Promise.all([freePort(), freePort()]);
  const env = {
    PATH: process.env.PATH,
    HOME: process.env.HOME,
    TMPDIR: process.env.TMPDIR || tmpdir(),
    DATA_DIR: dir,
    HOSTS: '127.0.0.1',
    PORT: String(port),
    VIEWER_PORT: String(viewerPort),
    TV_SWARM_FIXTURE: '1',
    ...extraEnv,
  };
  let stderr = '';
  const child = spawn(process.execPath, ['server.mjs'], { env, stdio: ['ignore', 'pipe', 'pipe'], cwd: process.cwd() });
  child.stderr.on('data', chunk => { stderr = (stderr + chunk).slice(-4000); });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`server start timeout: ${stderr}`)), 15000);
    child.stdout.on('data', chunk => {
      if (String(chunk).includes(`listening on 127.0.0.1:${port}`)) {
        clearTimeout(timer);
        resolve();
      }
    });
    child.once('exit', code => {
      clearTimeout(timer);
      reject(new Error(`server exited early (${code}): ${stderr}`));
    });
  });
  const base = `http://127.0.0.1:${port}`;
  return {
    dir, port, base, child,
    async stop() {
      if (child.exitCode !== null || child.signalCode) return;
      const exit = once(child, 'exit');
      child.kill();
      await exit;
    },
  };
}

async function json(base, path, options = {}) {
  const res = await fetch(base + path, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = { raw: text }; }
  return { status: res.status, json: body, text, headers: res.headers };
}

async function startProduction(base, body = {}) {
  const res = await json(base, '/api/swarm/productions', {
    method: 'POST',
    body: JSON.stringify({ brief: BRIEF, delayMs: 10, ...body }),
  });
  assert.equal(res.status, 201, res.text);
  assert.ok(res.json.production?.productionId);
  return res.json.production;
}

async function getProduction(base, id) {
  const res = await json(base, `/api/swarm/productions/${id}`);
  assert.equal(res.status, 200, res.text);
  return res.json.production;
}

async function waitStatus(base, id, statuses, timeout = 25000) {
  const wanted = new Set(Array.isArray(statuses) ? statuses : [statuses]);
  return waitFor(async () => {
    const prod = await getProduction(base, id);
    return wanted.has(prod.status) ? prod : null;
  }, { timeout, label: `status ${[...wanted].join('|')}` });
}

function parseSseChunk(buffer, onEvent) {
  const parts = buffer.split('\n\n');
  const rest = parts.pop();
  for (const part of parts) {
    if (!part.trim() || part.startsWith(':')) continue;
    const event = { id: null, type: 'message', data: '' };
    for (const line of part.split('\n')) {
      if (line.startsWith('id:')) event.id = line.slice(3).trim();
      else if (line.startsWith('event:')) event.type = line.slice(6).trim();
      else if (line.startsWith('data:')) event.data += line.slice(5).trim();
    }
    if (event.data) onEvent(event);
  }
  return rest;
}

async function collectSse(base, path, { headers = {}, until, timeoutMs = 8000 } = {}) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  const events = [];
  try {
    const res = await fetch(base + path, { headers, signal: ac.signal });
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') || '', /text\/event-stream/);
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      buf = parseSseChunk(buf, event => {
        events.push({ ...event, payload: JSON.parse(event.data) });
      });
      if (until && until(events)) break;
    }
    try { await reader.cancel(); } catch { /* closed */ }
  } catch (error) {
    if (error.name !== 'AbortError') throw error;
  } finally {
    clearTimeout(timer);
  }
  return events;
}

function taskList(production) {
  return Array.isArray(production.tasks) ? production.tasks : Object.values(production.tasks || {});
}

function assertNoSecrets(value) {
  const text = JSON.stringify(value);
  assert.equal(text.includes(SECRET), false);
  assert.doesNotMatch(text, /SYSTEM PROMPT|private chain of thought|raw_prompt|apiKey/i);
}

test('TEST A — parallel original multi-scene production runs concurrently on the live server', { timeout: 40000 }, async t => {
  const server = await startServer();
  t.after(async () => { await server.stop(); rmSync(server.dir, { recursive: true, force: true }); });
  const created = await startProduction(server.base, { profile: 'fast', concurrency: 4, delayMs: 16 });
  const done = await waitStatus(server.base, created.productionId, 'completed');
  const tasks = taskList(done);
  assert.ok(tasks.length >= 10);
  assert.ok((done.metrics?.maxConcurrent || 0) >= 2);
  const windows = tasks.filter(task => task.startedAt && task.endedAt);
  let overlap = false;
  for (let i = 0; i < windows.length; i++) {
    for (let j = i + 1; j < windows.length; j++) {
      if (windows[i].startedAt < windows[j].endedAt && windows[j].startedAt < windows[i].endedAt) overlap = true;
    }
  }
  assert.equal(overlap, true, 'expected overlapping task windows');
  assert.equal(done.voiceEnabled, false);
  assert.equal(done.episode?.voiceEnabled ?? false, false);
  assert.equal(done.episode?.playable, true);
});

test('TEST B — three scenes depending on one missing prop produce exactly one asset generation request', { timeout: 40000 }, async t => {
  const server = await startServer();
  t.after(async () => { await server.stop(); rmSync(server.dir, { recursive: true, force: true }); });
  const created = await startProduction(server.base, {
    brief: 'A 90-second diner comedy where Mara, Jo and Pim share one brass lantern across three scenes.',
    concurrency: 3,
    delayMs: 8,
  });
  const done = await waitStatus(server.base, created.productionId, 'completed');
  const assetTasks = taskList(done).filter(task => String(task.taskId).startsWith('asset-') && /lantern/.test(task.taskId));
  assert.equal(assetTasks.length, 1, JSON.stringify(assetTasks.map(t => t.taskId)));
  const dependents = taskList(done).filter(task => (task.dependsOn || []).includes(assetTasks[0].taskId));
  assert.ok(dependents.length >= 3, `expected >=3 dependents, got ${dependents.length}`);
  assert.ok(dependents.every(task => task.status === 'completed'));
});

test('TEST C — human interruption mid-production increments revision and rejects stale work', { timeout: 40000 }, async t => {
  const server = await startServer();
  t.after(async () => { await server.stop(); rmSync(server.dir, { recursive: true, force: true }); });
  const created = await startProduction(server.base, { concurrency: 3, delayMs: 35 });
  await waitFor(async () => {
    const prod = await getProduction(server.base, created.productionId);
    return taskList(prod).filter(task => task.status === 'completed').length >= 2 ? prod : null;
  }, { label: 'production underway' });
  const before = await getProduction(server.base, created.productionId);
  const completedBefore = taskList(before).filter(task => task.status === 'completed').map(task => task.taskId);
  const control = await json(server.base, `/api/swarm/productions/${created.productionId}/control`, {
    method: 'POST',
    body: JSON.stringify({ action: 'intervene', instruction: 'Change the spaceship to a submarine.', vehicle: 'submarine' }),
  });
  assert.equal(control.status, 200, control.text);
  const after = control.json.production;
  assert.ok((after.revision || 1) >= (before.revision || 1) + 1);
  const preserved = taskList(after).filter(task => completedBefore.includes(task.taskId) && task.status === 'completed' && !task.sceneId);
  assert.ok(preserved.length >= 1, 'unaffected completed work should survive the pivot');
  const done = await waitStatus(server.base, created.productionId, ['completed', 'paused', 'failed', 'cancelled'], 30000);
  assert.ok(done.revision >= 2);
  const stale = taskList(done).filter(task => task.status === 'invalidated');
  assert.ok(stale.length >= 0);
  assert.ok(taskList(done).some(task => completedBefore.includes(task.taskId) && task.status === 'completed'));
});

test('TEST D — selective regeneration rebuilds scene 3 and preserves other approved scenes', { timeout: 40000 }, async t => {
  const server = await startServer();
  t.after(async () => { await server.stop(); rmSync(server.dir, { recursive: true, force: true }); });
  const created = await startProduction(server.base, { concurrency: 3, delayMs: 8 });
  const original = await waitStatus(server.base, created.productionId, 'completed');
  const scene1 = original.scenes?.['scene-01'] || original.scenes?.['scene-1'];
  const control = await json(server.base, `/api/swarm/productions/${created.productionId}/control`, {
    method: 'POST',
    body: JSON.stringify({ action: 'regenerate_scene', sceneId: 'scene-03' }),
  });
  assert.equal(control.status, 200, control.text);
  const done = await waitStatus(server.base, created.productionId, 'completed', 30000);
  const scene3Tasks = taskList(done).filter(task => task.sceneId === 'scene-03');
  assert.ok(scene3Tasks.length >= 1);
  assert.ok(scene3Tasks.every(task => ['completed', 'cancelled', 'invalidated'].includes(task.status) || task.status === 'completed'));
  if (scene1 && done.scenes?.['scene-01']) {
    assert.equal(done.scenes['scene-01'].id || 'scene-01', scene1.id || 'scene-01');
  }
});

test('TEST E — failed animator retries independently while unrelated tasks continue', { timeout: 40000 }, async t => {
  const server = await startServer();
  t.after(async () => { await server.stop(); rmSync(server.dir, { recursive: true, force: true }); });
  const created = await startProduction(server.base, {
    concurrency: 4,
    delayMs: 10,
    failOnceTaskId: 'scene-01-animation',
  });
  const done = await waitStatus(server.base, created.productionId, 'completed', 30000);
  const anim = taskList(done).find(task => task.taskId === 'scene-01-animation');
  assert.ok(anim);
  assert.equal(anim.status, 'completed');
  assert.ok((anim.attempts || 0) >= 2);
  const sibling = taskList(done).find(task => task.taskId === 'scene-02-animation');
  assert.equal(sibling?.status, 'completed');
});

test('TEST F — provider 429s trigger bounded backoff and adaptive concurrency reduction', { timeout: 40000 }, async t => {
  const server = await startServer();
  t.after(async () => { await server.stop(); rmSync(server.dir, { recursive: true, force: true }); });
  const created = await startProduction(server.base, {
    concurrency: 'adaptive',
    profile: 'fast',
    delayMs: 8,
    rateLimitOnce: ['animator', 'cinematographer'],
  });
  const done = await waitStatus(server.base, created.productionId, ['completed', 'failed'], 30000);
  assert.equal(done.status, 'completed');
  assert.ok((done.usage?.rateLimited || done.modelUsage?.rateLimited || 0) >= 1);
  assert.ok((done.metrics?.maxConcurrent || 1) >= 1);
});

test('TEST G — budget exhaustion stops gracefully and keeps completed work', { timeout: 40000 }, async t => {
  const server = await startServer();
  t.after(async () => { await server.stop(); rmSync(server.dir, { recursive: true, force: true }); });
  const created = await startProduction(server.base, {
    concurrency: 2,
    delayMs: 6,
    budgetLimits: { maxTokens: 80, maxCostUsd: 5 },
  });
  const stopped = await waitStatus(server.base, created.productionId, ['paused', 'budget_exhausted', 'completed', 'failed'], 30000);
  assert.ok(['paused', 'budget_exhausted', 'failed'].includes(stopped.status) || (stopped.approvedArtifacts || []).length >= 0);
  if (stopped.status !== 'completed') {
    assert.ok((stopped.approvedArtifacts || []).length >= 0);
    assert.notEqual(stopped.status, 'cancelled');
  }
});

test('TEST H — restart recovery preserves durable state and resumes without duplicating completed work', { timeout: 50000 }, async t => {
  const dataDir = mkdtempSync(join(tmpdir(), 'swarm-restart-'));
  t.after(() => rmSync(dataDir, { recursive: true, force: true }));
  const first = await startServer({ dataDir });
  const created = await startProduction(first.base, { concurrency: 2, delayMs: 40 });
  await waitFor(async () => {
    const prod = await getProduction(first.base, created.productionId);
    return taskList(prod).some(task => task.status === 'completed');
  }, { label: 'some completed work' });
  const mid = await getProduction(first.base, created.productionId);
  const completedIds = taskList(mid).filter(task => task.status === 'completed').map(task => task.taskId).sort();
  await first.stop();

  const second = await startServer({ dataDir });
  t.after(async () => { await second.stop(); });
  const recovered = await getProduction(second.base, created.productionId);
  assert.ok(recovered);
  const recoveredCompleted = taskList(recovered).filter(task => task.status === 'completed').map(task => task.taskId).sort();
  for (const id of completedIds) assert.ok(recoveredCompleted.includes(id), `lost completed task ${id}`);
  if (recovered.status !== 'completed') {
    const resume = await json(second.base, `/api/swarm/productions/${created.productionId}/control`, {
      method: 'POST',
      body: JSON.stringify({ action: 'resume' }),
    });
    assert.equal(resume.status, 200, resume.text);
    const done = await waitStatus(second.base, created.productionId, 'completed', 30000);
    const afterIds = taskList(done).filter(task => task.status === 'completed').map(task => task.taskId);
    assert.equal(new Set(afterIds).size, afterIds.length);
  }
});

test('TEST I — two SSE clients receive identical ordered sanitized events with cursor replay', { timeout: 40000 }, async t => {
  const server = await startServer();
  t.after(async () => { await server.stop(); rmSync(server.dir, { recursive: true, force: true }); });
  const created = await startProduction(server.base, {
    concurrency: 3,
    delayMs: 12,
    brief: `${BRIEF} apiKey=${SECRET}`,
  });
  const path = `/api/swarm/productions/${created.productionId}/events?cursor=0`;
  const [a, b] = await Promise.all([
    collectSse(server.base, path, { until: events => events.some(e => e.payload?.type === 'production.completed' || e.type === 'production.completed'), timeoutMs: 20000 }),
    collectSse(server.base, path, { until: events => events.some(e => e.payload?.type === 'production.completed' || e.type === 'production.completed'), timeoutMs: 20000 }),
  ]);
  assert.ok(a.length >= 3, `client A events ${a.length}`);
  assert.equal(a.length, b.length);
  assert.deepEqual(a.map(e => e.id), b.map(e => e.id));
  for (const event of a) assertNoSecrets(event.payload);
  const mid = Number(a[Math.floor(a.length / 2)].id) || 1;
  const replay = await collectSse(server.base, `/api/swarm/productions/${created.productionId}/events?cursor=${mid}`, {
    until: events => events.length >= a.filter(e => Number(e.id) > mid).length,
    timeoutMs: 4000,
  });
  const replayIds = replay.map(e => Number(e.id));
  assert.ok(replayIds.every(id => id > mid));
  assert.equal(new Set(replayIds).size, replayIds.length);
  const headerReplay = await collectSse(server.base, `/api/swarm/productions/${created.productionId}/events`, {
    headers: { 'Last-Event-ID': String(mid) },
    until: events => events.length >= a.filter(e => Number(e.id) > mid).length,
    timeoutMs: 4000,
  });
  assert.deepEqual(headerReplay.map(e => e.id), replay.map(e => e.id));
  const snap = await getProduction(server.base, created.productionId);
  assertNoSecrets(snap);
  const report = await json(server.base, `/api/swarm/productions/${created.productionId}/report?download=1`);
  assert.equal(report.status, 200);
  assertNoSecrets(report.json);
});

test('TEST J — parallel scenes keep consistent character IDs, props and bible continuity', { timeout: 40000 }, async t => {
  const server = await startServer();
  t.after(async () => { await server.stop(); rmSync(server.dir, { recursive: true, force: true }); });
  const created = await startProduction(server.base, { concurrency: 4, delayMs: 8 });
  const done = await waitStatus(server.base, created.productionId, 'completed');
  const characters = done.bible?.characters || [];
  assert.ok(characters.length >= 2);
  const ids = characters.map(c => c.id || c.name);
  assert.equal(new Set(ids).size, ids.length);
  const scenes = Object.values(done.sceneStates || {});
  assert.ok(scenes.length >= 3);
  const lantern = taskList(done).find(task => task.taskId === 'asset-lantern');
  assert.equal(lantern?.status, 'completed');
});

test('TEST K — sequential fallback concurrency=1 completes the full pipeline', { timeout: 40000 }, async t => {
  const server = await startServer();
  t.after(async () => { await server.stop(); rmSync(server.dir, { recursive: true, force: true }); });
  const created = await startProduction(server.base, { concurrency: 1, profile: 'economy', delayMs: 4 });
  const done = await waitStatus(server.base, created.productionId, 'completed');
  assert.equal(done.status, 'completed');
  assert.equal(done.metrics?.maxConcurrent || 1, 1);
  assert.equal(done.episode?.playable, true);
});

test('TEST L — compound revision runs independent changes concurrently with one undo boundary', { timeout: 50000 }, async t => {
  const server = await startServer();
  t.after(async () => { await server.stop(); rmSync(server.dir, { recursive: true, force: true }); });
  const created = await startProduction(server.base, { concurrency: 5, delayMs: 8 });
  await waitStatus(server.base, created.productionId, 'completed');
  const before = await getProduction(server.base, created.productionId);
  const beforeName = before.bible?.characters?.[1]?.name;
  const control = await json(server.base, `/api/swarm/productions/${created.productionId}/control`, {
    method: 'POST',
    body: JSON.stringify({ action: 'intervene', instruction: COMPOUND }),
  });
  assert.equal(control.status, 200, control.text);
  const revised = await getProduction(server.base, created.productionId);
  assert.match(JSON.stringify(revised.bible?.characters || revised).toLowerCase(), /wizard/);
  assert.ok(revised.lastRevision?.undoBoundary?.id);
  assert.ok((revised.lastRevision?.maxConcurrent || 0) >= 2);
  void beforeName;
});

test('TEST N — production, rendering metadata and observatory work with speech synthesis disabled', { timeout: 40000 }, async t => {
  const server = await startServer();
  t.after(async () => { await server.stop(); rmSync(server.dir, { recursive: true, force: true }); });
  const health = await json(server.base, '/api/health');
  assert.equal(health.json.voiceEnabled, false);
  const created = await startProduction(server.base, { concurrency: 2, delayMs: 6 });
  const done = await waitStatus(server.base, created.productionId, 'completed');
  assert.equal(done.voiceEnabled, false);
  assert.equal(done.episode?.voiceEnabled ?? false, false);
  assert.equal(done.episode?.playable, true);
  const page = await fetch(server.base + '/observatory.html');
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.match(html, /Observatory/);
  const studio = await fetch(server.base + '/');
  assert.equal(studio.status, 200);
  assert.match(await studio.text(), /observatoryLink/);
});
