import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createShowrunner } from '../server/showrunner-engine.mjs';
import { episode as validateEpisode } from '../lib/network.mjs';
import { STAGE_IDS, SHOWRUNNER_VERSION } from '../lib/showrunner.mjs';

const BRIEF = 'A warm comedy at the Lantern Bay diner where Mara and Jo argue over a lost pie before the ferry leaves.';

function fixture(t) {
  const dir = mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'showrunner-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  let network = { revision: 1, episodes: [], stations: [
    { id: 'ch9', name: 'Test Nine', number: '9', logo: 'T9', accent: '#56efdb', enabled: true, start: 0, playlist: [] },
  ], branches: [] };
  const change = request => {
    const saved = request.operations.filter(op => op.type === 'episode.save').map(op => op.episode);
    const stations = request.operations.filter(op => op.type === 'station.save').map(op => op.station);
    network = { ...network, revision: network.revision + 1,
      episodes: [...network.episodes, ...saved.filter(ep => !network.episodes.some(e => e.id === ep.id))],
      stations: stations.length ? stations : network.stations };
    return network;
  };
  const sr = createShowrunner(dir, () => network, change);
  return { dir, sr, getNetwork: () => network };
}

async function callHandler(handler, method, path, body, authorized = true) {
  const result = {};
  const res = {
    writeHead(code, headers) { result.code = code; result.headers = headers; },
    end(data) { result.data = JSON.parse(data); },
  };
  await handler({ method, headers: {} }, res, new URL(path, 'http://localhost'), body, authorized);
  return result;
}

test('mock showrunner runs the full staged pipeline, validates and schedules a real episode', async t => {
  const { sr, getNetwork } = fixture(t);
  const prod = await sr.run({ brief: BRIEF, policy: { stationId: 'ch9', format: { lineCount: 8 } } });
  assert.equal(prod.version, SHOWRUNNER_VERSION);
  assert.equal(prod.status, 'succeeded');
  assert.deepEqual(prod.stages.map(stage => stage.id), [...STAGE_IDS]);
  assert.equal(prod.stages.every(stage => stage.status === 'succeeded'), true);
  assert.ok(prod.episode && prod.episode.id && prod.episode.title);
  assert.equal(prod.episode.lines.length, 8);
  assert.doesNotThrow(() => validateEpisode(prod.episode));
  assert.equal(prod.artifacts['script.review'].revisions >= 1, true, 'first draft is genuinely critiqued and revised');
  assert.equal(prod.artifacts['qa.review'].verdict, 'pass');
  assert.equal(prod.artifacts['publish.schedule'].episode.saved, true);
  assert.equal(getNetwork().episodes.some(ep => ep.id === prod.episode.id), true);
  assert.equal(getNetwork().stations[0].playlist.includes(prod.episode.id), true);
  assert.ok(prod.usage.calls >= 10);
  assert.equal(prod.usage.costUsd, 0, 'mock provider never bills');
  assert.equal(sr.get(prod.id).status, 'succeeded');
  assert.equal(sr.list().some(row => row.id === prod.id), true);
});

test('checkpoints survive a fresh engine instance and completed productions are terminal', async t => {
  const { dir, sr } = fixture(t);
  const prod = await sr.run({ brief: BRIEF, policy: { schedule: false, continuity: 'none', harvest: false } });
  const restarted = createShowrunner(dir, () => ({ revision: 1, episodes: [], stations: [], branches: [] }), null);
  const loaded = restarted.get(prod.id);
  assert.equal(loaded.status, 'succeeded');
  assert.equal(loaded.episode.id, prod.episode.id);
  assert.equal(loaded.artifacts.premise.title, prod.artifacts.premise.title);
  assert.equal(restarted.cancel(prod.id).status, 'succeeded');
  assert.throws(() => restarted.cancel('missing-production'), /not found/);
});

test('invalid JSON is retried within budget and fails honestly when attempts are exhausted', async t => {
  const { sr } = fixture(t);
  const recovered = await sr.run({ brief: BRIEF, policy: { schedule: false, continuity: 'none', harvest: false,
    mock: { faults: [{ task: 'premise', mode: 'invalid-json', times: 1 }] }, budgets: { maxStageAttempts: 2 } } });
  assert.equal(recovered.status, 'succeeded');
  assert.equal(recovered.stages.find(stage => stage.id === 'premise').attempts, 2);
  await assert.rejects(() => sr.run({ brief: BRIEF, policy: { schedule: false, continuity: 'none', harvest: false,
    mock: { faults: [{ task: 'premise', mode: 'invalid-json', times: 2 }] }, budgets: { maxStageAttempts: 1 } } }),
  error => error.code === 'invalid_json' && error.stage === 'premise');
  const failed = sr.list().find(row => row.status === 'failed');
  assert.ok(failed);
  assert.equal(sr.get(failed.id).stages.find(stage => stage.id === 'premise').status, 'failed');
});

test('provider-call budgets and real-provider authorization are enforced', async t => {
  const { sr } = fixture(t);
  await assert.rejects(() => sr.run({ brief: BRIEF, policy: { schedule: false, continuity: 'none', harvest: false,
    budgets: { maxProviderCalls: 2 } } }), error => error.code === 'budget_exhausted');
  await assert.rejects(() => sr.run({ brief: BRIEF, policy: { provider: { kind: 'model' }, schedule: false } }),
    error => error.status === 403 && /authorization/i.test(error.message));
  await assert.rejects(() => sr.run({ brief: '', policy: {} }), /brief must be/);
  await assert.rejects(() => sr.run({ brief: BRIEF, policy: { bogus: true } }), /Unknown policy field/);
});

test('factual editorial mode stops for human approval instead of publishing', async t => {
  const { sr, getNetwork } = fixture(t);
  await assert.rejects(() => sr.run({ brief: 'A factual news report from the Lantern Bay council chamber about the harbor budget.',
    policy: { format: { kind: 'news', editorialMode: 'factual' }, schedule: true, continuity: 'none', harvest: false } }),
  error => error.status === 409 && error.code === 'approval_required');
  assert.equal(getNetwork().episodes.length, 0);
  const awaiting = sr.list().find(row => row.status === 'awaiting_approval');
  assert.ok(awaiting);
});

test('HTTP handler exposes contracts, runs productions, lists/gets them and enforces authorization', async t => {
  const { sr } = fixture(t);
  const contracts = await callHandler(sr, 'GET', '/api/showrunner/contracts');
  assert.equal(contracts.code, 200);
  assert.equal(contracts.data.version, SHOWRUNNER_VERSION);
  assert.equal(contracts.data.stages.length, STAGE_IDS.length);
  assert.equal((await callHandler(sr, 'GET', '/api/showrunner/contracts', null, false)).code, 403);
  const created = await callHandler(sr, 'POST', '/api/showrunner/productions', { brief: BRIEF,
    policy: { schedule: false, continuity: 'none', harvest: false } });
  assert.equal(created.code, 201);
  assert.equal(created.data.status, 'succeeded');
  const list = await callHandler(sr, 'GET', '/api/showrunner/productions');
  assert.equal(list.data.productions.some(row => row.id === created.data.id), true);
  const got = await callHandler(sr, 'GET', `/api/showrunner/productions/${created.data.id}`);
  assert.equal(got.data.episode.id, created.data.episode.id);
  assert.equal((await callHandler(sr, 'GET', '/api/showrunner/productions/missing')).code, 404);
  const bad = await callHandler(sr, 'POST', '/api/showrunner/productions', { brief: '' });
  assert.equal(bad.code, 400);
});
