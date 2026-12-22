import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { seed, transact } from '../lib/network.mjs';
import { createAutopilot } from '../server/autopilot.mjs';

const draft = {templateId: 'pilot', stationId: 'ch1', revision: 0, plan: {
  prefix: 'night', seed: 73, shared: {title: '{{number}} {{topic}}', lines: {1: {text: '{{Next|Tonight}}: {{topic}}'}}},
  rows: [{vars: {topic: 'Rain'}}, {vars: {topic: 'Snow'}}]
}};

function setup(t) {
  const dir = mkdtempSync(join(tmpdir(), 'autopilot-'));
  t.after(() => rmSync(dir, {recursive: true}));
  const file = join(dir, 'autopilot.json');
  const jobs = [], snapshots = {};
  let network = seed([{id: 'pilot', title: 'Pilot', kind: 'talk', cast: ['A', 'B'],
    lines: [{speaker: 0, text: 'Welcome', duration: 3}]}]);
  const get = () => network;
  const change = request => {
    snapshots.saving = readFileSync(file);
    return network = transact(network, request, ['edit']);
  };
  const queue = (stationId, episodeId) => {
    snapshots.dispatching = readFileSync(file);
    const job = {id: String(jobs.length), stationId, episodeId, status: 'rendering'};
    jobs.push(job);
    return job;
  };
  let route;
  function restart(snapshot) {
    const now = Date.now();
    t.mock.timers.reset();
    t.mock.timers.enable({apis: ['Date', 'setTimeout'], now});
    if (snapshot) writeFileSync(file, snapshot);
    route = createAutopilot(dir, get, change, queue, () => jobs, id => { jobs[id].status = 'cancelled'; });
  }
  restart();
  async function call(action, body, expected = 200) {
    let code, data;
    await route({method: body ? 'POST' : 'GET'}, {writeHead: n => {code = n;}, end: s => {data = JSON.parse(s);}},
      {pathname: '/api/autopilot/' + action}, body);
    assert.equal(code, expected, data?.error);
    return data;
  }
  return {call, get, restart, jobs, snapshots, tick: () => t.mock.timers.tick(1000),
    start: overrides => call('start', {...draft, ...overrides}, 202), status: () => call('status')};
}

test('deterministic preview, atomic save and ordered releases survive both commit gaps', async t => {
  const f = setup(t);
  const preview = await f.call('preview', draft);
  assert.deepEqual(preview, await f.call('preview', draft));
  assert.equal(await f.status(), null);
  assert.equal(f.get().revision, 0);
  assert.equal((await f.start()).saved, 2);
  assert.deepEqual(f.get().episodes.slice(1), preview.episodes);
  await f.call('start', draft, 409);
  f.restart(f.snapshots.saving);
  f.tick();
  assert.equal(f.get().revision, 1);
  assert.equal(f.jobs.length, 1);
  f.restart(f.snapshots.dispatching);
  f.tick();
  assert.equal((await f.status()).items[0].jobId, '0');
  for (const id of ['night-001', 'night-002']) {
    assert.equal(f.jobs.at(-1).episodeId, id);
    f.get().stations[0].playlist.push(id);
    f.jobs.at(-1).status = 'done';
    f.restart();
    f.tick();
    f.tick();
  }
  assert.equal(f.jobs.length, 2);
  assert.equal((await f.status()).status, 'done');
  assert.equal((await f.status()).scheduled, 2);
  await f.call('start', {...draft, revision: 1}, 400);
});

test('reject unsafe plans and stale previews before writing the library', async t => {
  const f = setup(t);
  for (const patch of [{maxSeconds: 1}, {maxAttempts: 1}, {retries: 4}, {stationId: 'bad'}, {plan: {}}]) {
    await f.call('start', {...draft, ...patch}, 400);
  }
  await f.call('start', {...draft, revision: 1}, 409);
  f.get().episodes[0].editorial = {mode: 'factual'};
  assert.match((await f.call('start', draft, 400)).error, /editorial/);
  assert.equal(f.get().revision, 0);
  assert.equal(await f.status(), null);
});

test('failed attempts consume a durable shared budget, including interrupted submissions', async t => {
  const f = setup(t);
  await f.start({maxAttempts: 2, retries: 3});
  f.tick();
  f.jobs[0].status = 'failed';
  f.tick();
  assert.equal((await f.status()).items[0].status, 'retry');
  f.restart();
  f.tick();
  assert.equal(f.jobs[1].episodeId, 'night-001');
  f.jobs.pop();
  f.restart(f.snapshots.dispatching);
  f.tick();
  f.tick();
  const run = await f.status();
  assert.equal(run.used, 2);
  assert.equal(run.status, 'failed');
  assert.match(run.items[1].error, /budget/);
});

test('operator cancellation stops factory and future work after restart', async t => {
  const f = setup(t);
  const {id} = await f.start();
  f.tick();
  await f.call('cancel', {id: 'wrong'}, 409);
  await f.call('cancel', {id});
  assert.equal(f.jobs[0].status, 'cancelled');
  // Simulate a crash after saving the veto but before Factory persisted it.
  f.jobs[0].status = 'rendering';
  f.restart();
  f.tick();
  assert.equal(f.jobs.length, 1);
  assert.equal(f.jobs[0].status, 'cancelled');
  assert.equal((await f.status()).status, 'cancelled');
});

test('factory veto is final and later operator edits are never overwritten or submitted', async t => {
  const f = setup(t);
  await f.start();
  f.tick();
  f.jobs[0].status = 'cancelled';
  f.get().episodes.at(-1).title = 'Replacement';
  f.tick();
  f.tick();
  assert.equal(f.jobs.length, 1);
  assert.deepEqual((await f.status()).items.map(i => i.status), ['cancelled', 'failed']);
  assert.equal(f.get().episodes.at(-1).title, 'Replacement');
});
