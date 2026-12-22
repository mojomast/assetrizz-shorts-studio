// Additive tests for broadcast ops hardening: inventory/retention, XMLTV
// validation and 7-day programming, HLS health/validator, ops API and soak
// summary/resume helpers. Existing HLS/schedule/factory tests remain untouched.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { createServer as createNetServer } from 'node:net';
import {
  mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync, appendFileSync, utimesSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { DatabaseSync } from 'node:sqlite';
import { seed } from '../lib/network.mjs';
import { pilots } from '../lib/pilots.mjs';
import { normalizeProgramming, schedule, xmltv } from '../lib/schedule.mjs';
import { validateXmltv, parseXmltvDate } from '../lib/xmltv.mjs';
import { generateWeeklyProgramming } from '../lib/programming-plan.mjs';
import { playlist, validatePlaylist, parsePlaylist, createHls } from '../server/hls.mjs';
import {
  DEFAULT_INVENTORY_TARGETS, normalizeInventoryTargets, computeInventory, verifyRenders,
  planRenderRetention, applyRenderRetention, normalizeRetentionPolicy, libraryUsage,
  applyLibraryCleanup, listRenderTempFiles,
} from '../lib/inventory.mjs';
import { createOps, OPS_COMMANDS } from '../server/inventory.mjs';
import {
  summarizeRunLog, summaryMarkdown, parseFaults, parseDuration, dirUsage,
} from '../scripts/soak-long.mjs';

const DAY = 86400000;
const UUID_A = '11111111-1111-1111-1111-111111111111';
const UUID_B = '22222222-2222-2222-2222-222222222222';
const UUID_C = '33333333-3333-3333-3333-333333333333';
const hlsMediaAvailable = spawnSync('ffmpeg', ['-version'], { timeout: 3000 }).status === 0 &&
  await import('@napi-rs/canvas').then(() => true, () => false);

async function freePort() {
  const probe = createNetServer();
  probe.listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const port = probe.address().port;
  probe.close();
  await once(probe, 'close');
  return port;
}

function tempDir(t, prefix = 'ops-') {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  if (t) t.after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }));
  return dir;
}

function tinyNetwork() {
  const episodes = [
    { id: 'alpha', title: 'Alpha', kind: 'talk', cast: ['A'], lines: [{ duration: 4, speaker: 0, text: 'a' }] },
    { id: 'beta', title: 'Beta', kind: 'news', cast: ['B'], lines: [{ duration: 6, speaker: 0, text: 'b' }] },
    { id: 'gamma', title: 'Gamma', kind: 'comedy', cast: ['C'], lines: [{ duration: 2, speaker: 0, text: 'c' }] },
    { id: 'unused', title: 'Unused', kind: 'talk', cast: ['D'], lines: [{ duration: 3, speaker: 0, text: 'd' }] },
  ];
  const programming = normalizeProgramming({
    timeZone: 'UTC',
    slots: [{ day: 1, start: '10:00', minutes: 30, episodeId: 'beta', locked: true },
      { day: 1, start: '10:30', minutes: 30, episodeId: 'gamma' }],
    overrides: [{ start: Date.parse('2026-02-02T12:00:00Z'), minutes: 10, episodeId: 'alpha' }],
  });
  const stations = [
    { id: 'one', name: 'One', number: '01', logo: 'O', accent: '#56efdb', enabled: true,
      start: Date.parse('2026-02-02T00:00:00Z'), playlist: ['alpha', 'beta'], programming },
    { id: 'two', name: 'Two', number: '02', logo: 'T', accent: '#ff5548', enabled: true,
      start: Date.parse('2026-02-02T00:00:00Z'), playlist: ['gamma'] },
    { id: 'off', name: 'Off', number: '03', logo: 'X', accent: '#ffffff', enabled: false,
      start: Date.parse('2026-02-02T00:00:00Z'), playlist: [] },
  ];
  return { version: 1, revision: 4, episodes, stations, branches: [] };
}

function renderFile(dir, { id, station, episode, status = 'done', size = 4, updatedAt, mtimeMs, createdAt, fileOk = true }) {
  mkdirSync(join(dir, 'renders'), { recursive: true });
  if (status === 'done') {
    writeFileSync(join(dir, 'renders', `${id}.mp4`), 'x'.repeat(size));
    writeFileSync(join(dir, 'renders', `${id}.json`), JSON.stringify({
      id, episodeId: episode.id, stationId: station.id, status: 'done', episode, station, size, mtimeMs,
    }));
  }
  return { id, episodeId: episode.id, stationId: station.id, status, size, updatedAt: updatedAt ?? Date.now(),
    mtimeMs: mtimeMs ?? Date.now(), createdAt: createdAt ?? updatedAt ?? Date.now(), fileOk };
}

test('inventory targets compute coverage, gaps and schedule health from network/factory/render state', () => {
  const network = tinyNetwork();
  const [alpha, beta, gamma, unused] = network.episodes;
  const [one, two, off] = network.stations;
  const now = Date.parse('2026-02-02T09:00:00Z');
  // Rendering finished for alpha on station one (verified) and stale/unverified for beta.
  const dir = tempDir(null, 'inv-verify-');
  try {
    const renders = [
      renderFile(dir, { id: UUID_A, station: one, episode: alpha, updatedAt: now - 1000 }),
      renderFile(dir, { id: UUID_B, station: one, episode: beta, updatedAt: now - 2000 }),
    ];
    // Beta snapshot is from a different station branding, so it is not verified.
    writeFileSync(join(dir, 'renders', `${UUID_B}.json`), JSON.stringify({
      id: UUID_B, episodeId: beta.id, stationId: one.id, episode: beta, station: { ...one, name: 'Renamed' },
    }));
    const verified = verifyRenders(dir, network, renders, () => true);
    assert.deepEqual([...verified], [UUID_A]);
    const factoryJobs = [
      { id: 'job-1', stationId: 'one', episodeId: 'gamma', status: 'rendering' },
      { id: 'job-2', stationId: 'two', episodeId: 'unused', status: 'done' },
    ];
    const inventory = computeInventory({
      network, renders, factoryJobs, verified, now, horizonMs: 7 * DAY,
      targets: { default: { readyToAir: 2, lockedUpcoming: 1, inProduction: 1, planned: 3, evergreenFallback: 2 },
        stations: { two: { readyToAir: 1, planned: 2 } } },
    });
    const rowOne = inventory.stations.find(station => station.stationId === 'one');
    assert.equal(rowOne.actual.planned, 3, 'distinct episodes from playlist (alpha, beta), weekly slots (beta, gamma) and override (alpha)');
    assert.equal(rowOne.actual.readyToAir, 1);
    assert.equal(rowOne.actual.lockedUpcoming, 1);
    assert.equal(rowOne.actual.inProduction, 1);
    assert.equal(rowOne.actual.evergreenFallback, 2, 'station card plus verified playlist render');
    assert.equal(rowOne.categories.readyToAir.gap, 1);
    assert.equal(rowOne.categories.planned.ok, true);
    assert.equal(rowOne.categories.evergreenFallback.ok, true);
    assert.deepEqual(rowOne.missingEpisodes.sort(), ['beta', 'gamma']);
    assert.equal(rowOne.references.lockedSlots, 1);
    assert.ok(rowOne.gaps.some(gap => gap.category === 'readyToAir'));
    assert.ok(rowOne.scheduleHealth.score >= 0 && rowOne.scheduleHealth.score <= 100);
    assert.equal(rowOne.scheduleHealth.grade, rowOne.scheduleHealth.score >= 85 ? 'healthy' : rowOne.scheduleHealth.score >= 60 ? 'watch' : 'at-risk');
    assert.ok(rowOne.scheduleHealth.airtime.scheduledMs > 0);
    const rowTwo = inventory.stations.find(station => station.stationId === 'two');
    assert.equal(rowTwo.targets.readyToAir, 1);
    assert.equal(rowTwo.targets.planned, 2);
    assert.equal(rowTwo.actual.evergreenFallback, 1, 'station card only when no verified playlist render');
    const rowOff = inventory.stations.find(station => station.stationId === 'off');
    assert.equal(rowOff.scheduleHealth.grade, 'disabled');
    assert.equal(inventory.totals.enabledStations, 2);
    assert.equal(inventory.totals.grades.disabled, 1);
    assert.equal(inventory.totals.verifiedRenders, 1);
    assert.equal(inventory.totals.categories.readyToAir.target, 3);
    assert.equal(inventory.totals.categories.readyToAir.actual, 1);

    const noCard = computeInventory({ network, renders, factoryJobs, verified, now, fallbackCard: false,
      targets: { readyToAir: 3, lockedUpcoming: 1, inProduction: 1, planned: 3, evergreenFallback: 1 } });
    const noCardOne = noCard.stations.find(station => station.stationId === 'one');
    assert.equal(noCardOne.actual.evergreenFallback, 1, 'verified playlist renders remain fallback without card');
    const noCardTwo = noCard.stations.find(station => station.stationId === 'two');
    assert.equal(noCardTwo.actual.evergreenFallback, 0);
    assert.equal(noCardTwo.fallback.cardAvailable, false);
    assert.equal(noCardTwo.categories.evergreenFallback.gap, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  assert.equal(DEFAULT_INVENTORY_TARGETS.readyToAir, 3);
  assert.equal(normalizeInventoryTargets(undefined).default.readyToAir, 3);
  assert.throws(() => normalizeInventoryTargets({ readyToAir: -1 }));
  assert.throws(() => normalizeInventoryTargets({ bogus: 1 }));
});

test('inventory readiness requires matching snapshot, broadcastability and existing file', () => {
  const dir = tempDir(null, 'inv-snap-');
  try {
    const network = tinyNetwork();
    const [alpha] = network.episodes;
    const [one] = network.stations;
    const good = renderFile(dir, { id: UUID_A, station: one, episode: alpha });
    const missing = renderFile(dir, { id: UUID_B, station: one, episode: alpha, fileOk: false });
    const renamed = renderFile(dir, { id: UUID_C, station: { ...one, name: 'Changed' }, episode: alpha });
    const renders = [good, missing, renamed];
    const verified = verifyRenders(dir, network, renders, id => id !== UUID_B);
    assert.deepEqual([...verified], [UUID_A]);
    // Unreviewed factual episode is not inventory even with a matching render.
    const factual = { ...alpha, id: 'facts', kind: 'news', editorial: { mode: 'factual', title: 'Facts', claims: [] } };
    const factualNetwork = { ...network, episodes: [...network.episodes, factual] };
    const factualRender = renderFile(dir, { id: '44444444-4444-4444-4444-444444444444', station: one, episode: factual });
    assert.equal(verifyRenders(dir, factualNetwork, [factualRender], () => true).size, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('render retention protects active, referenced, pinned and latest renders; dry-run and apply are safe and idempotent', () => {
  const dir = tempDir(null, 'retention-');
  const now = Date.parse('2026-02-10T00:00:00Z');
  const network = tinyNetwork();
  const [alpha, beta, gamma, unused] = network.episodes;
  const [one, two] = network.stations;
  // 8 renders on station one and two; dates spread out.
  const mk = (id, episode, station, ageDays, extra = {}) => renderFile(dir, {
    id, episode, station, updatedAt: now - ageDays * DAY, createdAt: now - ageDays * DAY, size: 100, ...extra,
  });
  const renders = [
    mk(UUID_A, alpha, one, 1), // referenced by playlist, latest alpha
    mk(UUID_B, beta, one, 2), // referenced via locked slot + playlist
    mk(UUID_C, gamma, two, 3), // referenced by station two playlist
    mk('44444444-4444-4444-4444-444444444444', unused, one, 20), // unreferenced, expired
    mk('55555555-5555-5555-5555-555555555555', unused, one, 10), // unreferenced, pinned
    mk('66666666-6666-6666-6666-666666666666', unused, two, 9), // unreferenced, within latest station/episode?
    mk('77777777-7777-7777-7777-777777777777', unused, two, 8), // older version unreferenced
    mk('88888888-8888-8888-8888-888888888888', unused, one, 0), // newest unused active factory target
  ];
  const factoryJobs = [{ id: 'job-active', stationId: 'one', episodeId: unused.id, status: 'publishing' }];
  const policy = {
    maxAgeDays: 30, maxRenders: 100, maxBytes: 100000, keepLatestPerEpisode: 1, keepLatestPerStation: 1,
    pins: { renders: ['55555555-5555-5555-5555-555555555555'], episodes: [], stations: [] },
  };
  // With active episode protection, all unused renders are active (same episode).
  let plan = planRenderRetention({ renders, network, factoryJobs, policy, now });
  assert.equal(plan.dryRun, true);
  assert.equal(plan.actions.length, 0, 'unused episode is protected while a factory job is active');
  // Remove active job; now age-expired unreferenced (UUID 4444) is eligible even though latest.
  plan = planRenderRetention({ renders, network, factoryJobs: [], policy, now });
  const actionIds = plan.actions.map(action => action.id);
  assert.ok(actionIds.includes('44444444-4444-4444-4444-444444444444'));
  assert.ok(!actionIds.includes(UUID_A) && !actionIds.includes(UUID_B) && !actionIds.includes(UUID_C));
  assert.ok(!actionIds.includes('55555555-5555-5555-5555-555555555555'), 'pinned render kept');
  assert.ok(!actionIds.includes('88888888-8888-8888-8888-888888888888'), 'latest unused render kept');
  assert.ok(!actionIds.includes('77777777-7777-7777-7777-777777777777'), 'newest for station two kept by latest-N');
  const pinnedKept = plan.kept.find(item => item.id === '55555555-5555-5555-5555-555555555555');
  assert.ok(pinnedKept.reasons.includes('pinned'));
  const refKept = plan.kept.find(item => item.id === UUID_A);
  assert.ok(refKept.reasons.includes('referenced'));

  // Count cap evicts the oldest eligible renders; bytes cap evicts until under budget.
  const countPlan = planRenderRetention({ renders, network, factoryJobs: [], policy: { ...policy, maxAgeDays: 30,
    keepLatestPerEpisode: 10, keepLatestPerStation: 10, maxRenders: 6 }, now });
  assert.deepEqual(countPlan.actions.map(action => [action.id, action.reasons]), [
    ['44444444-4444-4444-4444-444444444444', ['over-count']],
    ['66666666-6666-6666-6666-666666666666', ['over-count']],
  ]);
  const bytesPlan = planRenderRetention({ renders, network, factoryJobs: [], policy: { ...policy, maxAgeDays: 30,
    keepLatestPerEpisode: 10, keepLatestPerStation: 10, maxBytes: 750 }, now });
  assert.deepEqual(bytesPlan.actions.map(action => [action.id, action.reasons]), [
    ['44444444-4444-4444-4444-444444444444', ['over-bytes']],
  ]);
  // Pin an episode and stations; all matching renders are kept.
  const episodePin = planRenderRetention({ renders, network, factoryJobs: [], policy: { ...policy, maxAgeDays: 0,
    pins: { episodes: ['unused'] } }, now });
  assert.equal(episodePin.actions.length, 0);
  const stationPin = planRenderRetention({ renders, network, factoryJobs: [], policy: { ...policy, maxAgeDays: 0,
    pins: { stations: ['one', 'two'] } }, now });
  assert.equal(stationPin.actions.length, 0);
  // Explicit configuration may prune referenced renders; active still defaults protected.
  const configured = planRenderRetention({ renders, network, factoryJobs: [], now,
    policy: { maxAgeDays: 0, keepReferenced: false, keepLatestPerEpisode: 0, keepLatestPerStation: 0 } });
  assert.ok(configured.actions.some(action => action.id === UUID_A));

  // Apply: dry-run plan must not touch files; apply deletes only eligible unreferenced expired render.
  const tempName = `${UUID_A}.json.tmp`;
  writeFileSync(join(dir, 'renders', tempName), 'tmp');
  const tempOld = new Date(now - 5 * 3600000);
  utimesSync(join(dir, 'renders', tempName), tempOld, tempOld);
  const applyPolicy = { ...policy, maxAgeDays: 15, maxRenders: 100, keepLatestPerEpisode: 1, keepLatestPerStation: 1 };
  const fileCheck = id => existsSync(join(dir, 'renders', `${id}.mp4`));
  const applied = applyRenderRetention({ dataDir: dir, renders, network, factoryJobs: [], policy: applyPolicy, now, fileCheck });
  assert.equal(applied.dryRun, false);
  assert.ok(applied.deleted.some(action => action.id === '44444444-4444-4444-4444-444444444444'));
  assert.equal(existsSync(join(dir, 'renders', '44444444-4444-4444-4444-444444444444.mp4')), false);
  assert.equal(existsSync(join(dir, 'renders', '44444444-4444-4444-4444-444444444444.json')), false);
  assert.equal(existsSync(join(dir, 'renders', `${UUID_A}.mp4`)), true, 'referenced render stays');
  assert.equal(existsSync(join(dir, 'renders', `${UUID_B}.mp4`)), true);
  assert.equal(existsSync(join(dir, 'renders', tempName)), false, 'expired temp file removed');
  assert.equal(applied.failures.length, 0);
  // Second apply with fresh file existence check is idempotent.
  const again = applyRenderRetention({ dataDir: dir, renders, network, factoryJobs: [], policy: applyPolicy, now, fileCheck });
  assert.ok(!again.deleted.some(action => action.id === '44444444-4444-4444-4444-444444444444'));
  assert.equal(existsSync(join(dir, 'renders', tempName + '.missing')), false);
  assert.equal(listRenderTempFiles(dir).length, 0);
  assert.throws(() => normalizeRetentionPolicy({ maxAgeDays: -1 }));
  assert.throws(() => normalizeRetentionPolicy({ unknownField: true }));
});
function makeLibraryDb(dir) {
  mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(join(dir, 'library.sqlite'));
  db.exec(`CREATE TABLE library_meta(revision INTEGER NOT NULL);
    CREATE TABLE resources(id TEXT, version TEXT, type TEXT NOT NULL, status TEXT NOT NULL,
      content TEXT NOT NULL, search TEXT NOT NULL, favorite INTEGER NOT NULL DEFAULT 0,
      uses INTEGER NOT NULL DEFAULT 0, lastUsed INTEGER, updated INTEGER NOT NULL, PRIMARY KEY(id,version)) STRICT;
    CREATE TABLE requests(id TEXT PRIMARY KEY, content TEXT NOT NULL, dedup TEXT UNIQUE) STRICT;
    CREATE TABLE library_packs(name TEXT PRIMARY KEY, digest TEXT NOT NULL) STRICT;
    INSERT INTO library_meta VALUES(7);
    INSERT INTO resources(id,version,type,status,content,search,uses,updated) VALUES
      ('pub','1.0.0','episode','published','{}','pub',0,1),
      ('old','1.0.0','episode','deprecated','{}','old',3,2),
      ('draft-a','0.1.0','motion','draft','{}','a',0,3),
      ('draft-b','0.2.0','motion','draft','{}','b',0,4);
    INSERT INTO requests VALUES('r1','{}','dedup');`);
  db.close();
}

test('library usage and draft cleanup helpers never delete immutable rows and are idempotent', (t) => {
  const dir = tempDir(t, 'ops-library-');
  assert.equal(libraryUsage(dir).exists, false);
  makeLibraryDb(dir);
  let usage = libraryUsage(dir);
  assert.equal(usage.exists, true);
  assert.ok(usage.bytes > 0);
  assert.equal(usage.revision, 7);
  assert.equal(usage.total, 4);
  assert.deepEqual(usage.byStatus, { published: 1, deprecated: 1, draft: 2 });
  assert.equal(usage.drafts, 2);
  assert.equal(usage.requests, 1);
  assert.equal(usage.unusedPublished, 1);
  const preview = applyLibraryCleanup(dir, { ids: ['draft-a@0.1.0'] }, { dryRun: true });
  assert.equal(preview.dryRun, true);
  assert.equal(preview.deletedCount, 0);
  assert.equal(preview.candidates.length, 1);
  assert.equal(libraryUsage(dir).drafts, 2, 'dry-run leaves drafts intact');
  assert.throws(() => applyLibraryCleanup(dir, { ids: ['pub@1.0.0'] }, { dryRun: false }), /Immutable publication|Only drafts/);
  assert.throws(() => applyLibraryCleanup(dir, { ids: ['old@1.0.0'] }, { dryRun: false }), /Only drafts|Immutable publication/);
  assert.throws(() => applyLibraryCleanup(dir, { ids: ['draft-a@0.1.0', 'pub@1.0.0'] }, { dryRun: false }), /Immutable publication/);
  assert.throws(() => applyLibraryCleanup(dir, { ids: [] }, { dryRun: true }), /Provide up to 500/);
  const applied = applyLibraryCleanup(dir, { ids: ['draft-a@0.1.0'] }, { dryRun: false });
  assert.equal(applied.deletedCount, 1);
  assert.equal(applied.revision, 8);
  assert.equal(libraryUsage(dir).drafts, 1);
  const again = applyLibraryCleanup(dir, { ids: ['draft-a@0.1.0'] }, { dryRun: false });
  assert.equal(again.deletedCount, 0, 'already deleted draft is idempotent');
  const all = applyLibraryCleanup(dir, { allDrafts: true }, { dryRun: false });
  assert.equal(all.deletedCount, 1);
  assert.equal(libraryUsage(dir).drafts, 0);
  assert.equal(libraryUsage(dir).byStatus.published, 1);
  assert.equal(libraryUsage(dir).byStatus.deprecated, 1);
  assert.equal(applyLibraryCleanup(dir, { allDrafts: true }, { dryRun: false }).deletedCount, 0);
  const missing = tempDir(t, 'ops-library-missing-');
  assert.equal(applyLibraryCleanup(missing, { allDrafts: true }, { dryRun: false }).exists, false);
});

async function callOps(handler, path, { method = 'GET', body = null, operator = true, remote = '127.0.0.1', headers = {} } = {}) {
  const result = {};
  const res = {
    writeHead(code, responseHeaders) { Object.assign(result, { code, headers: responseHeaders }); },
    end(data) { result.data = JSON.parse(data); },
  };
  const handled = await handler({ socket: { remoteAddress: remote }, method, headers }, res, new URL(path, 'http://localhost'), body, operator);
  return handled === false ? { handled: false } : result;
}

test('ops API exposes inventory, safe prune, library usage/cleanup and guide validation with operator guards', async (t) => {
  const dir = tempDir(t, 'ops-api-');
  const network = tinyNetwork();
  const [alpha, , , unused] = network.episodes;
  const [one] = network.stations;
  const now = Date.now();
  const renders = [
    renderFile(dir, { id: UUID_A, station: one, episode: alpha, updatedAt: now - 10 * DAY }),
    renderFile(dir, { id: UUID_B, station: one, episode: unused, updatedAt: now - 10 * DAY }),
  ];
  let fileIds = new Set([UUID_A, UUID_B]);
  const renderer = {
    list: () => renders,
    file: id => fileIds.has(id) ? join(dir, 'renders', `${id}.mp4`) : null,
  };
  const factory = { status: () => [] };
  const handler = createOps(dir, () => network, renderer, factory);
  assert.equal(handler.commands, OPS_COMMANDS);
  assert.equal(typeof OPS_COMMANDS.inventory, 'string');
  assert.equal((await callOps(handler, '/api/whatever')).handled, false, 'non-ops path returns false');

  assert.equal((await callOps(handler, '/api/ops/inventory', { remote: '192.0.2.2' })).code, 403);
  assert.equal((await callOps(handler, '/api/ops/inventory', { headers: { forwarded: 'for=1.2.3.4' } })).code, 403);
  assert.equal((await callOps(handler, '/api/ops/inventory', { headers: { 'x-forwarded-for': '1.2.3.4' } })).code, 403);
  assert.equal((await callOps(handler, '/api/ops/inventory', { operator: false })).code, 403);
  assert.equal((await callOps(handler, '/api/ops/commands')).data.commands.pruneRenders.includes('prune'), true);
  const status = await callOps(handler, '/api/ops/inventory');
  assert.equal(status.code, 200);
  assert.equal(status.data.inventory.stations[0].actual.readyToAir, 1);
  assert.equal(status.data.retention.dryRun, true);
  assert.equal(status.data.retention.actions.length, 0, 'default retention (14d) keeps 10-day-old renders');
  assert.equal(status.data.library.exists, false);

  // Retention policy file pins an otherwise eligible render; body policy overrides.
  writeFileSync(join(dir, 'ops-retention.json'), JSON.stringify({ maxAgeDays: 0, keepReferenced: false,
    keepLatestPerEpisode: 1, keepLatestPerStation: 1, pins: { renders: [UUID_B] } }));
  const pinned = await callOps(handler, '/api/ops/inventory');
  assert.equal(pinned.data.retention.actions.length, 0, 'file policy pins UUID_B and keeps latest render for the episode/station');
  writeFileSync(join(dir, 'ops-retention.json'), JSON.stringify({ maxAgeDays: 0, keepReferenced: true }));
  const dryRun = await callOps(handler, '/api/ops/inventory/prune', { method: 'POST', body: { policy: { maxAgeDays: 0,
    keepLatestPerEpisode: 0, keepLatestPerStation: 0 } } });
  assert.equal(dryRun.data.dryRun, true);
  assert.deepEqual(dryRun.data.retention.actions.map(action => action.id), [UUID_B]);
  assert.ok(existsSync(join(dir, 'renders', `${UUID_B}.mp4`)));
  assert.equal((await callOps(handler, '/api/ops/inventory/prune', { method: 'POST', body: { bogus: true } })).code, 400);
  const applied = await callOps(handler, '/api/ops/inventory/prune', { method: 'POST', body: { dryRun: false,
    policy: { maxAgeDays: 0, keepLatestPerEpisode: 0, keepLatestPerStation: 0 } } });
  assert.equal(applied.data.dryRun, false);
  assert.deepEqual(applied.data.retention.deleted.map(action => action.id), [UUID_B]);
  assert.equal(existsSync(join(dir, 'renders', `${UUID_B}.mp4`)), false);
  assert.equal(existsSync(join(dir, 'renders', `${UUID_A}.mp4`)), true);
  fileIds = new Set([UUID_A]);
  const repeat = await callOps(handler, '/api/ops/inventory/prune', { method: 'POST', body: { dryRun: false,
    policy: { maxAgeDays: 0, keepLatestPerEpisode: 0, keepLatestPerStation: 0 } } });
  assert.equal(repeat.data.retention.deleted.length, 0);
  assert.equal(repeat.data.retention.actions.length, 0);
  rmSync(join(dir, 'ops-retention.json'));
  const guide = await callOps(handler, '/api/ops/guide/validate?from=' + now + '&to=' + (now + 600000));
  assert.equal(guide.code, 200);
  assert.equal(guide.data.ok, true);
  assert.ok(guide.data.programmes > 0);
  assert.equal((await callOps(handler, '/api/ops/guide/validate?from=10&to=5')).code, 400);
  assert.equal((await callOps(handler, '/api/ops/guide/validate?from=0&to=99999999999')).code, 400);

  makeLibraryDb(dir);
  const library = await callOps(handler, '/api/ops/library');
  assert.equal(library.data.library.total, 4);
  const cleanupPreview = await callOps(handler, '/api/ops/library/cleanup', { method: 'POST', body: { allDrafts: true } });
  assert.equal(cleanupPreview.data.dryRun, true);
  assert.equal(cleanupPreview.data.deletedCount, 0);
  const cleanupApply = await callOps(handler, '/api/ops/library/cleanup', { method: 'POST', body: { dryRun: false, allDrafts: true } });
  assert.equal(cleanupApply.data.deletedCount, 2);
  assert.equal(libraryUsage(dir).byStatus.published, 1);
  assert.equal((await callOps(handler, '/api/ops/library/cleanup', { method: 'POST', body: { dryRun: false, ids: ['pub@1.0.0'] } })).code, 409);
  assert.equal((await callOps(handler, '/api/ops/library/cleanup', { method: 'PUT' })).code, 405);
  assert.equal((await callOps(handler, '/api/ops/unknown')).code, 404);
});
test('XMLTV validator accepts generated guides and rejects structural DTD violations', () => {
  const network = tinyNetwork();
  const from = Date.parse('2026-02-02T00:00:00Z');
  const valid = xmltv(network, from, from + 3600000);
  const result = validateXmltv(valid);
  assert.equal(result.ok, true, result.errors.join('; '));
  assert.equal(result.channels, 2);
  assert.ok(result.programmes > 0);
  assert.match(valid, /start="20260202000000 \+0000"/);
  // Offset parsing converts local time with offset to UTC.
  assert.equal(parseXmltvDate('20260101120000 +0530').ms, Date.UTC(2026, 0, 1, 6, 30, 0));
  assert.equal(parseXmltvDate('20260101120000 -0400').ms, Date.UTC(2026, 0, 1, 16, 0, 0));
  assert.equal(parseXmltvDate('20260230120000 +0000'), null);
  assert.equal(parseXmltvDate('20260101120000 +1500'), null);
  assert.equal(parseXmltvDate('20260101120000 +0060'), null);
  assert.equal(parseXmltvDate('20260101120000'), null);
  const channel = '<channel id="c"><display-name>C</display-name></channel>';
  const wrap = inner => `<?xml version="1.0" encoding="UTF-8"?><tv generator-info-name="test">${inner}</tv>`;
  const programme = (start = '20260101120000 +0000', stop = '20260101130000 +0000', channelId = 'c', title = '<title>Show</title>') =>
    `<programme start="${start}" stop="${stop}" channel="${channelId}">${title}</programme>`;
  const expectError = (xml, pattern, label) => {
    const check = validateXmltv(xml);
    assert.equal(check.ok, false, `${label}: expected failure`);
    assert.ok(check.errors.some(error => pattern.test(error)), `${label}: ${check.errors.join('; ')}`);
  };
  expectError('<foo/>', /Root element/, 'wrong root');
  expectError(wrap(channel + channel), /duplicate channel/, 'duplicate channel');
  expectError(wrap('<channel id="c"></channel>'), /display-name/, 'missing display-name');
  expectError(wrap('<channel id="c"><display-name>  </display-name></channel>'), /display-name.*empty|non-empty/, 'empty display-name');
  expectError(wrap(channel + programme(undefined, undefined, 'missing')), /undeclared channel/, 'undeclared channel');
  expectError(wrap(channel + programme(undefined, undefined, 'c', '')), /<title>/, 'missing title');
  expectError(wrap(channel + programme(undefined, undefined, 'c', '<title></title>')), /empty/, 'empty title');
  expectError(wrap(channel + programme('20260230120000 +0000', '20260230130000 +0000')), /invalid start date/, 'invalid calendar date');
  expectError(wrap(channel + programme('20260101120000 +1500', '20260101130000 +0000')), /invalid start date/, 'offset out of range');
  expectError(wrap(channel + programme('20260101120000 +0060', '20260101130000 +0000')), /invalid start date/, 'offset minute');
  expectError(wrap(channel + programme('20260101120000', '20260101130000 +0000')), /invalid start date/, 'missing offset');
  expectError(wrap(channel + programme('20260101130000 +0000', '20260101120000 +0000')), /before stop/, 'start after stop');
  expectError(wrap(channel + programme('20260101120000 +0000', '20260101130000 +0000') +
    programme('20260101123000 +0000', '20260101133000 +0000')), /overlaps/, 'overlap');
  expectError(wrap(channel + programme('20260101130000 +0000', '20260101140000 +0000') +
    programme('20260101120000 +0000', '20260101130000 +0000')), /out of order/, 'out of order');
  expectError(wrap(channel + programme(undefined, undefined, 'c', '<title>Show</title><bogus/>')), /unexpected <bogus>/, 'unknown child');
  expectError(wrap(channel + programme(undefined, undefined, 'c', '<title>A & B</title>')), /unescaped/, 'unescaped ampersand');
  expectError(wrap(channel + '<programme start="20260101120000 +0000"><title>X</title></programme>'), /malformed|requires/, 'malformed programme');
  expectError(wrap(channel + programme(undefined, undefined, 'c', '<title>One</title>') + '<programme start="20260101120000 +0000" stop="20260101130000 +0000" channel="c"></programme>'), /<title>/, 'missing second title');
  expectError(`<tv>${channel}</tv><tv/>`, /unexpected content after root/, 'trailing root');
  expectError(`<tv>${channel}<programme start="20260101120000 +0000" stop="20260101130000 +0000" channel="c"><title>X</title></programme>`, /Unclosed|closing/, 'malformed closing');
  // Per-channel ordering is independent across channels; mixed offsets are valid.
  const validMixed = wrap(channel + '<channel id="d"><display-name>D</display-name></channel>' +
    programme('20260101120000 +0530', '20260101130000 +0530', 'c') +
    programme('20260101110000 +0000', '20260101120000 +0000', 'd') +
    programme('20260101130000 +0530', '20260101140000 +0530', 'c'));
  assert.equal(validateXmltv(validMixed).ok, true, validateXmltv(validMixed).errors.join('; '));
});

test('weekly programming helper expands 7-day dayparts, rerun rotation, bumpers and DST safely', () => {
  const episodes = ['loop', 'news', 'morning', 'night', 'bumper', 'special'].map(id =>
    ({ id, title: id, kind: 'talk', lines: [{ duration: 30 }] }));
  const programming = generateWeeklyProgramming({
    timeZone: 'America/New_York',
    dayparts: [
      { start: '06:00', minutes: 60, episodes: ['morning', 'news'], locked: true },
      { start: '18:00', minutes: 120, episodeId: 'special' },
    ],
    bumpers: [{ start: '05:59', minutes: 1, episodeId: 'bumper' }],
    overrides: [{ start: Date.parse('2026-03-02T12:00:00Z'), minutes: 30, episodeId: 'special' }],
  });
  const normalized = normalizeProgramming(programming);
  assert.deepEqual(programming, normalized);
  assert.equal(programming.slots.length, 7 * 2 + 7);
  assert.equal(programming.slots.filter(slot => slot.start === '06:00' && slot.locked).length, 7);
  const rotation = programming.slots.filter(slot => slot.start === '06:00').sort((a, b) => a.day - b.day).map(slot => slot.episodeId);
  assert.deepEqual(rotation, ['morning', 'news', 'morning', 'news', 'morning', 'news', 'morning']);
  const bumper = programming.slots.filter(slot => slot.start === '05:59');
  assert.equal(bumper.length, 7);
  assert.ok(bumper.every(slot => slot.minutes === 1 && slot.locked === false));
  assert.equal(programming.overrides.length, 1);
  assert.throws(() => generateWeeklyProgramming({ timeZone: 'UTC', dayparts: [{ start: '10:00', minutes: 60, episodeId: 'a', bogus: true }] }), /Unknown daypart field/);
  assert.throws(() => generateWeeklyProgramming({ timeZone: 'UTC', dayparts: [{ start: '25:00', minutes: 60, episodeId: 'a' }] }), /HH:MM/);
  assert.throws(() => generateWeeklyProgramming({ timeZone: 'UTC', days: [], dayparts: [] }), /weekdays/);
  assert.throws(() => generateWeeklyProgramming({ timeZone: 'UTC', dayparts: [
    { start: '10:00', minutes: 60, episodeId: 'a' }, { start: '10:30', minutes: 60, episodeId: 'b' }] }), /overlap/);
  assert.throws(() => generateWeeklyProgramming({ timeZone: 'UTC', dayparts: Array.from({ length: 30 }, (_, i) =>
    ({ start: `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`, minutes: 30, episodeId: 'a' })) }), /exceeds 200/);

  // New York DST week: spring-forward missing 02:10 slot skips; 01:15 still airs; XMLTV validates.
  const dst = generateWeeklyProgramming({ timeZone: 'America/New_York', dayparts: [
    { start: '01:15', minutes: 10, episodeId: 'night' },
    { start: '02:10', minutes: 10, episodeId: 'morning' },
  ] });
  const start = Date.parse('2026-03-01T00:00:00Z');
  const station = { id: 'dst', name: 'DST', number: '9', logo: 'D', accent: '#56efdb', enabled: true,
    start, playlist: ['loop'], programming: dst };
  const dstNetwork = { episodes, stations: [station], branches: [] };
  const at = schedule(dstNetwork, station);
  assert.equal(at(Date.parse('2026-03-01T06:15:00Z')).episode.id, 'night');
  assert.equal(at(Date.parse('2026-03-01T07:10:00Z')).episode.id, 'morning');
  assert.equal(at(Date.parse('2026-03-08T06:15:00Z')).episode.id, 'night');
  assert.equal(at(Date.parse('2026-03-08T07:10:00Z')).episode.id, 'loop', '02:10 does not exist on spring-forward day');
  assert.equal(at(Date.parse('2026-03-15T06:10:00Z')).episode.id, 'morning');
  const fall = at(Date.parse('2026-11-01T05:15:00Z'));
  const fallAgain = at(Date.parse('2026-11-01T06:15:00Z'));
  assert.equal(fall.episode.id, 'night');
  assert.equal(fallAgain.episode.id, 'night');
  assert.notEqual(fall.start, fallAgain.start, 'repeated fall-back minute airs twice');
  const springXml = xmltv(dstNetwork, Date.parse('2026-03-07T00:00:00Z'), Date.parse('2026-03-16T00:00:00Z'));
  const springCheck = validateXmltv(springXml);
  assert.equal(springCheck.ok, true, springCheck.errors.join('; '));
  assert.ok(springCheck.programmes > 10);
  const fallXml = xmltv(dstNetwork, Date.parse('2026-10-31T00:00:00Z'), Date.parse('2026-11-03T00:00:00Z'));
  const fallCheck = validateXmltv(fallXml);
  assert.equal(fallCheck.ok, true, fallCheck.errors.join('; '));
  assert.match(fallXml, / \+0000"/);

  // A continuous 3-hour block across the spring offset change keeps playing in both pieces.
  const block = generateWeeklyProgramming({ timeZone: 'America/New_York',
    dayparts: [{ start: '00:30', minutes: 180, episodeId: 'special', days: [0] }] });
  const blockStation = { ...station, id: 'block', programming: block };
  const blockAt = schedule({ episodes, stations: [blockStation], branches: [] }, blockStation);
  assert.equal(blockAt(Date.parse('2026-03-08T05:29:00Z')).episode.id, 'loop');
  assert.equal(blockAt(Date.parse('2026-03-08T05:30:00Z')).episode.id, 'special');
  assert.equal(blockAt(Date.parse('2026-03-08T06:59:00Z')).episode.id, 'special');
  assert.equal(blockAt(Date.parse('2026-03-08T07:00:00Z')).episode.id, 'special');
  assert.equal(blockAt(Date.parse('2026-03-08T07:29:00Z')).episode.id, 'special');
  assert.equal(blockAt(Date.parse('2026-03-08T07:30:00Z')).episode.id, 'loop');
  const blockXml = xmltv({ episodes, stations: [blockStation], branches: [] }, Date.parse('2026-03-08T00:00:00Z'), Date.parse('2026-03-09T00:00:00Z'));
  assert.equal(validateXmltv(blockXml).ok, true, validateXmltv(blockXml).errors.join('; '));
});
function rawPlaylist({ media = 100, disco = 100, target = 2, entries }) {
  return ['#EXTM3U', '#EXT-X-VERSION:3', `#EXT-X-TARGETDURATION:${target}`, `#EXT-X-MEDIA-SEQUENCE:${media}`,
    `#EXT-X-DISCONTINUITY-SEQUENCE:${disco}`, '#EXT-X-INDEPENDENT-SEGMENTS',
    entries.join('\n#EXT-X-DISCONTINUITY\n'), ''].join('\n');
}

test('HLS playlist validator checks sequence, discontinuity, target duration, window and timestamp continuity', () => {
  const segments = Array.from({ length: 10 }, (_, i) => ({ seq: 500 + i, at: Date.UTC(2026, 0, 1) + i * 2000, seconds: 2 }));
  const text = playlist(segments);
  assert.equal(parsePlaylist(text).segments.length, 8);
  const check = validatePlaylist(text);
  assert.equal(check.ok, true, check.errors.join('; '));
  assert.equal(check.mediaSequence, 502);
  assert.equal(check.lastSequence, 509);
  assert.equal(check.totalDuration, 16);
  assert.equal(check.windowOk, true);
  let shortAt = Date.UTC(2026, 0, 1);
  const shortText = playlist(Array.from({ length: 14 }, (_, i) => {
    const seconds = i < 4 ? 2 : 0.125;
    const segment = { seq: 10 + i, at: shortAt, seconds };
    shortAt += seconds * 1000;
    return segment;
  }));
  const shortCheck = validatePlaylist(shortText);
  assert.equal(shortCheck.ok, true, shortCheck.errors.join('; '));
  assert.ok(shortCheck.totalDuration >= 6);
  const nextCheck = validatePlaylist(playlist([...segments, { seq: 510, at: Date.UTC(2026, 0, 1) + 20000, seconds: 2 }]), check);
  assert.equal(nextCheck.ok, true, nextCheck.errors.join('; '));

  const entry = (seq, pdt, duration = 2, uri = `${seq}.ts`) =>
    `#EXT-X-PROGRAM-DATE-TIME:${pdt}\n#EXTINF:${duration}.000,\n${uri}`;
  const good = rawPlaylist({ entries: [entry(100, '2026-01-01T00:00:00.000Z'), entry(101, '2026-01-01T00:00:02.000Z'), entry(102, '2026-01-01T00:00:04.000Z')] });
  assert.equal(validatePlaylist(good).ok, true, validatePlaylist(good).errors.join('; '));
  const expectHlsError = (playlistText, pattern, label, previous = null, options = {}) => {
    const result = validatePlaylist(playlistText, previous, options);
    assert.equal(result.ok, false, `${label}: expected failure`);
    assert.ok(result.errors.some(error => pattern.test(error)), `${label}: ${result.errors.join('; ')}`);
  };
  expectHlsError(good.replace('#EXT-X-TARGETDURATION:2', '#EXT-X-TARGETDURATION:1'), /exceeds target duration/, 'target duration too small');
  expectHlsError(good.replace('#EXT-X-TARGETDURATION:2\n', ''), /Missing EXT-X-TARGETDURATION/, 'missing target duration');
  const two = rawPlaylist({ entries: [entry(100, '2026-01-01T00:00:00.000Z'), entry(101, '2026-01-01T00:00:02.000Z')] });
  expectHlsError(two, /Live window/, 'window shorter than 3x target');
  assert.equal(validatePlaylist(two, null, { ignoreWindow: true }).ok, true, 'ignoreWindow skips startup window check');
  expectHlsError(good.replace('\n#EXT-X-DISCONTINUITY\n', '\n'), /missing EXT-X-DISCONTINUITY/, 'missing discontinuity');
  expectHlsError(good.replace('\n101.ts', '\n102.ts'), /breaks sequence continuity/, 'segment URI sequence mismatch');
  expectHlsError(good.replace('\n101.ts', '\nnot-numeric.ts'), /Unexpected segment URI/, 'non numeric segment URI');
  expectHlsError(rawPlaylist({ entries: [entry(100, '2026-01-01T00:00:00.000Z'), entry(101, '2026-01-01T00:00:00.000Z'), entry(102, '2026-01-01T00:00:04.000Z')] }),
    /not increasing/, 'program date time must increase');
  expectHlsError(rawPlaylist({ entries: [entry(100, '2026-01-01T00:00:00.000Z'), entry(101, '2026-01-01T00:00:01.000Z'), entry(102, '2026-01-01T00:00:04.000Z')] }),
    /overlaps previous segment/, 'program date time overlap');
  expectHlsError(good.replace('#EXT-X-PROGRAM-DATE-TIME:2026-01-01T00:00:02.000Z', '#EXT-X-PROGRAM-DATE-TIME:not-a-date'),
    /no valid EXT-X-PROGRAM-DATE-TIME|Invalid EXT-X-PROGRAM-DATE-TIME/, 'invalid program date time');
  expectHlsError(good.replace('#EXTINF:2.000,', '#EXTINF:-1,'), /Invalid EXTINF/, 'negative extinf');
  expectHlsError(good.replace('100.ts', '100.ts.extra'), /Unexpected segment URI/, 'bad URI suffix');
  // Transition rules against the previous playlist.
  const old = validatePlaylist(good);
  const regressed = rawPlaylist({ media: 50, disco: 50, entries: [entry(50, '2026-01-01T00:00:00.000Z'), entry(51, '2026-01-01T00:00:02.000Z'), entry(52, '2026-01-01T00:00:04.000Z')] });
  expectHlsError(regressed, /Media sequence regressed/, 'media sequence regression', old);
  const badDisco = rawPlaylist({ media: 101, disco: 102, entries: [entry(101, '2026-01-01T00:00:02.000Z'), entry(102, '2026-01-01T00:00:04.000Z'), entry(103, '2026-01-01T00:00:06.000Z')] });
  expectHlsError(badDisco, /Discontinuity sequence advanced by 2 for 1 removed/, 'discontinuity sequence delta', old);
  const badTarget = validatePlaylist(good, { ...old, targetDuration: 3 });
  assert.ok(badTarget.errors.some(error => /Target duration changed/.test(error)));
  const shortLast = rawPlaylist({ media: 100, disco: 100, entries: [entry(100, '2026-01-01T00:00:00.000Z'), entry(101, '2026-01-01T00:00:02.000Z')] });
  const regressedLast = validatePlaylist(shortLast, old, { ignoreWindow: true });
  assert.ok(regressedLast.errors.some(error => /Last media sequence regressed/.test(error)));
  const badMedia = rawPlaylist({ media: 100, disco: 101, entries: [entry(100, '2026-01-01T00:00:00.000Z'), entry(101, '2026-01-01T00:00:02.000Z'), entry(102, '2026-01-01T00:00:04.000Z')] });
  assert.ok(validatePlaylist(badMedia).errors.some(error => /ahead of media sequence/.test(error)));
});

function hlsClient(handler) {
  return async (path, body, operator = false, remoteAddress = '127.0.0.1') => {
    const result = {};
    await handler({ socket: { remoteAddress }, method: body ? 'POST' : 'GET', headers: {} }, {
      writeHead(code, headers) { Object.assign(result, { code, headers }); },
      end(data) { result.data = result.headers['Content-Type'] === 'application/json' ? JSON.parse(data) : data; },
    }, new URL('/api/hls/' + path, 'http://localhost'), body, operator);
    return result;
  };
}

async function until(check, timeout = 8000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const value = await check();
    if (value) return value;
    await sleep(60);
  }
  assert.fail('Timed out waiting for condition');
}

test('HLS status reports multi-station health, disabled stations and preserves auto-resume intent', { timeout: 20000 }, async (t) => {
  const dir = tempDir(t, 'hls-ops-');
  const network = seed(pilots);
  const call = hlsClient(createHls(dir, () => network, { list: () => [] }));
  t.after(async () => { try { await call('stop', { stationId: 'ch2' }, true); } catch { /* ignore */ } });
  const initial = await call('status');
  assert.equal(initial.code, 200);
  assert.equal(initial.data.stations.length, network.stations.length);
  assert.equal(initial.data.stations[0].running, false);
  assert.equal(initial.data.stations[0].continuityOk, null);
  assert.deepEqual(initial.data.disabledStations, []);
  assert.equal(initial.data.summary.maxEncoders, 2);
  assert.equal(initial.data.summary.runningStations, 0);
  assert.equal(initial.data.limits.targetDuration, 2);
  assert.equal(initial.data.limits.retainSegments >= 3, true);
  assert.equal((await call('health')).data.ok, true);
  assert.equal((await call('status', null, false, '192.0.2.2')).code, 403);
  assert.equal((await call('status')).code, 200);

  network.stations[0].enabled = false;
  const afterDisable = await call('status');
  assert.equal(afterDisable.data.stations.some(row => row.stationId === network.stations[0].id), false);
  assert.equal(afterDisable.data.disabledStations.find(row => row.stationId === network.stations[0].id).enabled, false);
  assert.equal((await call('start', { stationId: network.stations[0].id }, true)).code, 404);

  const previousPath = process.env.PATH;
  process.env.PATH = '/nonexistent';
  try {
    const started = await call('start', { stationId: 'ch2' }, true);
    assert.equal(started.code, 200);
    assert.equal(started.data.stations.find(row => row.stationId === 'ch2').running, true);
    await until(async () => {
      const row = (await call('status')).data.stations.find(item => item.stationId === 'ch2');
      return row?.running && row.restarts >= 1 && row.error ? row : null;
    });
    network.stations[1].enabled = false;
    const stopped = await until(async () => {
      const data = (await call('status')).data;
      return !data.stations.some(row => row.stationId === 'ch2') &&
        data.disabledStations.find(row => row.stationId === 'ch2')?.autoStart === true &&
        data.summary.activeEncoders === 0 ? data : null;
    });
    assert.equal(stopped.summary.runningStations, 0);
    assert.deepEqual(JSON.parse(readFileSync(join(dir, 'hls.json'), 'utf8')), { version: 1, stations: ['ch2'] });
    network.stations[1].enabled = true;
    const resumed = await until(async () => {
      const row = (await call('status')).data.stations.find(item => item.stationId === 'ch2');
      return row?.running && row.autoStart === true ? row : null;
    });
    assert.equal(resumed.supervisor, true);
  } finally {
    process.env.PATH = previousPath;
  }
  const stopped = await call('stop', { stationId: 'ch2' }, true);
  const row = stopped.data.stations.find(item => item.stationId === 'ch2');
  assert.equal(row.running, false);
  assert.equal(row.autoStart, false);
  assert.deepEqual(JSON.parse(readFileSync(join(dir, 'hls.json'), 'utf8')), { version: 1, stations: [] });
});
function syntheticViewer(overrides = {}) {
  return { index: 0, samples: 2, liveSamples: 2, pixelChanges: 2, dialogueChanges: 1, progressWraps: 0,
    stationSwitches: 1, programTransitions: 0, maxStaticMs: 500, liveOk: true, draws: 10, maxDrawGapMs: 40,
    maxRafGapMs: 20, hidden: 0, contextLosses: 0, station: '01 · One', stationName: '01 · One',
    title: 'Show', dialogue: 'hi', ...overrides };
}

function syntheticCheckpoint(runId, seq, elapsedMs, options = {}) {
  return {
    type: 'checkpoint', runId, seq, ts: 1_000_000 + elapsedMs, elapsedMs,
    viewers: options.viewers ?? [syntheticViewer({ draws: seq * 10 + 10 })],
    errors: { unexpectedDelta: options.unexpected ?? 0, duringFaultDelta: options.fault ?? 0, samples: options.samples ?? [] },
    sampling: { maxGapMs: options.gap ?? 500, maxPageGapMs: options.pageGap ?? 520, maxReadbackMs: 5 },
    process: { cpuPercent: 10 + seq, rssBytes: 1000 * (seq + 1) },
    disk: { dataDirBytes: 1000 + seq * 10, assetCacheBytes: seq * 2, assetCacheFiles: seq, rendersBytes: 5, diskFreeBytes: 99999 },
    hls: options.hls ?? { enabled: false }, faults: options.faults ?? [],
  };
}

test('soak summary computes honest measured duration, resume totals, interruptions and fault classification', () => {
  const run1 = 'run-one';
  const start1 = { type: 'run_start', runId: run1, startedAt: 1_000_000, requestedSeconds: 12, options: { maxGapMs: 2000 }, faults: [] };
  const run1Records = [
    start1,
    syntheticCheckpoint(run1, 0, 2500, { viewers: [syntheticViewer({ draws: 10 })] }),
    syntheticCheckpoint(run1, 1, 12000, { viewers: [syntheticViewer({ draws: 20 })] }),
    { type: 'run_end', runId: run1, endedAt: 1_012_500, elapsedMs: 12500, completed: true, reason: 'completed',
      viewers: [syntheticViewer({ draws: 30 })] },
  ];
  const summary = summarizeRunLog(run1Records, { generatedAt: 42 });
  assert.equal(summary.generatedAt, 42);
  assert.equal(summary.runs.length, 1);
  assert.equal(summary.requestedSeconds, 12);
  assert.equal(summary.measuredSeconds, 12.5);
  assert.equal(summary.totalMeasuredSeconds, 12.5);
  assert.equal(summary.completed, true);
  assert.equal(summary.interrupted, false);
  assert.equal(summary.verdict.ok, true, summary.verdict.failures.join('; '));
  assert.equal(summary.drawing.draws, 30);
  assert.equal(summary.drawing.maxDrawGapMs, 40);
  assert.equal(summary.playback.stationSwitches, 1);
  assert.equal(summary.sampling.maxGapMs, 500);
  assert.equal(summary.process.maxCpuPercent, 11);
  assert.equal(summary.disk.dataDirGrowthBytes, 10);
  assert.equal(summary.disk.assetCacheGrowthBytes, 2);
  assert.equal(summary.hls.enabled, false);
  const markdown = summaryMarkdown(summary);
  assert.match(markdown, /Verdict: \*\*PASS\*\*/);
  assert.match(markdown, /measured 12\.5 s/);
  assert.match(markdown, /HLS: not monitored/);

  // Missing run_end represents an interrupted run; measured duration is a lower bound from checkpoints.
  const interrupted = summarizeRunLog([start1, syntheticCheckpoint(run1, 0, 3000)]);
  assert.equal(interrupted.interrupted, true);
  assert.equal(interrupted.completed, false);
  assert.equal(interrupted.measuredSeconds, 3);
  assert.equal(interrupted.verdict.ok, false);
  assert.ok(interrupted.verdict.failures.some(failure => /no run_end record/.test(failure)));

  // Resume appends a second run: totals include both, wall span keeps the gap between runs honest.
  const run2 = 'run-two';
  const resumed = summarizeRunLog([
    ...run1Records,
    { type: 'run_start', runId: run2, startedAt: 2_000_000, requestedSeconds: 6, options: { maxGapMs: 2000 }, faults: [] },
    syntheticCheckpoint(run2, 0, 1000, { fault: 1, samples: [{ at: 2_001_000, inFault: true, message: 'offline fetch' }] }),
    syntheticCheckpoint(run2, 1, 6000),
    { type: 'run_end', runId: run2, endedAt: 2_006_000, elapsedMs: 6500, completed: true, reason: 'completed',
      viewers: [syntheticViewer({ draws: 30 })] },
  ]);
  assert.equal(resumed.runs.length, 2);
  assert.equal(resumed.measuredSeconds, 6.5);
  assert.equal(resumed.totalMeasuredSeconds, 19);
  assert.equal(resumed.longestContinuousSeconds, 12.5);
  assert.equal(resumed.wallSpanSeconds, 1006);
  assert.equal(resumed.errors.unexpected, 0);
  assert.equal(resumed.errors.duringFault, 1);
  assert.equal(resumed.verdict.ok, true, resumed.verdict.failures.join('; '));
  assert.equal(resumed.interrupted, false);

  // A completed run with real playback errors, gaps, frozen draws and unhealthy HLS fails clearly.
  const badRun = 'run-bad';
  const badCheckpoint = syntheticCheckpoint(badRun, 0, 5000, {
    viewers: [syntheticViewer({ pixelChanges: 0, dialogueChanges: 0, maxDrawGapMs: 2500, liveOk: false })],
    unexpected: 2, gap: 3000, pageGap: 3100,
    hls: { enabled: true, continuityOk: false, httpErrors: 1, finalStale: true, errorSamples: 2, continuityFailures: 1, polls: 1 },
  });
  const bad = summarizeRunLog([
    { type: 'run_start', runId: badRun, startedAt: 1_000_000, requestedSeconds: 4, options: { maxGapMs: 2000 }, faults: [] },
    badCheckpoint,
    { type: 'run_end', runId: badRun, endedAt: 1_005_000, elapsedMs: 5000, completed: true, reason: 'completed',
      viewers: badCheckpoint.viewers },
  ]);
  assert.equal(bad.verdict.ok, false);
  const joined = bad.verdict.failures.join(' | ');
  assert.match(joined, /sampling gap exceeds/);
  assert.match(joined, /canvas draw continuity failed/);
  assert.match(joined, /2 unexpected page\/HTTP error/);
  assert.match(joined, /playback content continuity failed/);
  assert.match(joined, /no dialogue changes/);
  assert.match(joined, /HLS health\/continuity check failed/);
  assert.match(summaryMarkdown(bad), /Verdict: \*\*FAIL\*\*/);

  // Fault helpers and small utilities.
  const faults = parseFaults({ faults: JSON.stringify([{ at: 5, action: 'reload', viewer: 1 }, { atSeconds: 10, action: 'offline', seconds: 2 }]) });
  assert.deepEqual(faults.map(fault => [fault.atSeconds, fault.action, fault.seconds, fault.viewer]), [[5, 'reload', 0, 1], [10, 'offline', 2, 0]]);
  assert.throws(() => parseFaults({ faults: JSON.stringify([{ at: 1, action: 'explode' }]) }));
  assert.throws(() => parseFaults({ faults: JSON.stringify([{ at: 1, action: 'offline', seconds: 0 }]) }));
  assert.equal(parseDuration('120'), 120);
  assert.equal(parseDuration('2h'), 7200);
  assert.equal(parseDuration('1.5m'), 90);
  assert.throws(() => parseDuration('soon'));

  // `--summarize` command works without a browser and writes summary files.
  const dir = tempDir(null, 'soak-summary-');
  try {
    writeFileSync(join(dir, 'checkpoints.jsonl'), run1Records.map(row => JSON.stringify(row)).join('\n') + '\n');
    const run = spawnSync(process.execPath, ['scripts/soak-long.mjs', '--summarize', dir], { cwd: process.cwd(), encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr || run.stdout);
    assert.match(run.stdout, /Verdict: \*\*PASS\*\*/);
    assert.equal(JSON.parse(readFileSync(join(dir, 'summary.json'), 'utf8')).measuredSeconds, 12.5);
    assert.match(readFileSync(join(dir, 'summary.md'), 'utf8'), /measured 12\.5 s/);
    writeFileSync(join(dir, 'checkpoints.jsonl'), [start1, syntheticCheckpoint(run1, 0, 3000)].map(row => JSON.stringify(row)).join('\n') + '\n');
    const failedRun = spawnSync(process.execPath, ['scripts/soak-long.mjs', '--summarize', dir], { cwd: process.cwd(), encoding: 'utf8' });
    assert.equal(failedRun.status, 1);
    assert.match(failedRun.stdout, /Verdict: \*\*FAIL\*\*/);

    const usageDir = tempDir(null, 'soak-dir-');
    try {
      mkdirSync(join(usageDir, 'sub'));
      writeFileSync(join(usageDir, 'a.bin'), 'abc');
      writeFileSync(join(usageDir, 'sub', 'b.bin'), 'hello');
      assert.deepEqual(dirUsage(usageDir), { bytes: 8, files: 2, dirs: 1 });
      assert.deepEqual(dirUsage(join(usageDir, 'missing')), { bytes: 0, files: 0, dirs: 0 });
    } finally { rmSync(usageDir, { recursive: true, force: true }); }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('live disposable server serves viewer modules and guarded ops HTTP routes', { timeout: 60000 }, async (t) => {
  // Own the cleanup order: kill the server before removing DATA_DIR so an
  // assertion failure cannot leave a live child holding the test process open.
  const dir = tempDir(null, 'ops-http-live-');
  const port = await freePort();
  let viewerPort = await freePort();
  while (viewerPort === port) viewerPort = await freePort();
  const child = spawn(process.execPath, ['server.mjs'], {
    cwd: process.cwd(),
    env: {
      ...process.env, DATA_DIR: dir, PORT: String(port), VIEWER_PORT: String(viewerPort),
      HOSTS: '127.0.0.1', TV_AGENT_PORT: '', TV_AGENT_TOKEN: '', ASSETRIZZ_SHA: '',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stdout = '', stderr = '';
  child.stdout.on('data', chunk => { stdout += chunk; });
  child.stderr.on('data', chunk => { stderr += chunk; });
  t.after(async () => {
    if (child.exitCode === null && !child.signalCode) {
      const exited = once(child, 'exit');
      child.kill();
      await Promise.race([exited, sleep(3000).then(() => { if (child.exitCode === null) child.kill('SIGKILL'); })]);
      await sleep(100);
    }
    rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  });
  const deadline = Date.now() + 30000;
  while (!stdout.includes(`listening on 127.0.0.1:${port}`) && child.exitCode === null && Date.now() < deadline) await sleep(100);
  assert.ok(stdout.includes(`listening on 127.0.0.1:${port}`), `server boot failed: ${stderr || stdout}`);
  const base = `http://127.0.0.1:${port}`, viewerBase = `http://127.0.0.1:${viewerPort}`;
  const call = async (url, { body, headers = {} } = {}) => {
    const res = await fetch(url, {
      method: body !== undefined ? 'POST' : 'GET',
      headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(15000),
    });
    const text = await res.text();
    let data = text;
    try { data = JSON.parse(text); } catch { /* keep raw text */ }
    return { status: res.status, data, text };
  };

  // Viewer allowlist: browser playout modules imported by the watch page must be served.
  for (const path of ['/lib/performance.mjs', '/lib/vector-art.mjs', '/core/rig-animation.mjs']) {
    const res = await call(viewerBase + path);
    assert.equal(res.status, 200, `viewer module ${path}`);
  }
  // Operator/loopback guards on real sockets.
  assert.equal((await call(viewerBase + '/api/ops/commands')).status, 403);
  assert.equal((await call(viewerBase + '/api/ops/inventory')).status, 403);
  assert.equal((await call(viewerBase + '/api/ops/inventory/prune', { body: { dryRun: true } })).status, 403);
  assert.equal((await call(base + '/api/ops/inventory', { headers: { 'x-forwarded-for': '203.0.113.1' } })).status, 403);
  assert.equal((await call(base + '/api/ops/inventory', { headers: { forwarded: 'for=203.0.113.1' } })).status, 403);
  assert.equal((await call(base + '/api/ops/inventory', { headers: { authorization: 'Bearer invalid' } })).status, 403);

  const commands = await call(base + '/api/ops/commands');
  assert.equal(commands.status, 200);
  assert.ok(commands.data.commands.pruneRenders.includes('/api/ops/inventory/prune'));
  assert.ok(commands.data.commands.cleanupLibrary.includes('/api/ops/library/cleanup'));
  // The library is created lazily on first use (seeding starter resources).
  const lib = await call(base + '/api/tv/library?status=all&limit=1');
  assert.equal(lib.status, 200);
  const inventory = await call(base + '/api/ops/inventory');
  assert.equal(inventory.status, 200);
  assert.equal(inventory.data.retention.dryRun, true);
  assert.equal(inventory.data.library.exists, true);
  assert.ok(inventory.data.library.total > 0);
  assert.equal((await call(base + '/api/ops/inventory/prune', { body: { bogus: true } })).status, 400);
  const dry = await call(base + '/api/ops/inventory/prune', { body: { dryRun: true, policy: {
    maxAgeDays: 0, keepLatestPerEpisode: 0, keepLatestPerStation: 0, keepReferenced: true } } });
  assert.equal(dry.status, 200);
  assert.equal(dry.data.dryRun, true);

  // Draft cleanup via real HTTP; published rows remain immutable (409).
  const draft = { id: 'test-draft', version: '0.1.0', type: 'other', name: 'Test draft', data: { note: 'temp' } };
  const saved = await call(base + '/api/tv/library', { body: { revision: lib.data.revision, action: 'save', item: draft } });
  assert.equal(saved.status, 200, saved.text.slice(0, 200));
  const preview = await call(base + '/api/ops/library/cleanup', { body: { dryRun: true, ids: ['test-draft@0.1.0'] } });
  assert.equal(preview.status, 200);
  assert.equal(preview.data.deletedCount, 0);
  assert.equal(preview.data.candidates.length, 1);
  assert.equal(preview.data.usage.drafts, 1);
  const applied = await call(base + '/api/ops/library/cleanup', { body: { dryRun: false, ids: ['test-draft@0.1.0'] } });
  assert.equal(applied.status, 200);
  assert.equal(applied.data.deletedCount, 1);
  assert.equal(applied.data.usage.drafts, 0);
  const repeat = await call(base + '/api/ops/library/cleanup', { body: { dryRun: false, ids: ['test-draft@0.1.0'] } });
  assert.equal(repeat.status, 200);
  assert.equal(repeat.data.deletedCount, 0);
  const published = lib.data.items.find(item => item.status === 'published');
  assert.ok(published);
  const immutable = await call(base + '/api/ops/library/cleanup', { body: { dryRun: false, ids: [`${published.id}@${published.version}`] } });
  assert.equal(immutable.status, 409);

  const now = Date.now();
  const guide = await call(`${base}/api/ops/guide/validate?from=${now}&to=${now + 3600000}`);
  assert.equal(guide.status, 200);
  assert.equal(guide.data.ok, true);
  assert.ok(guide.data.programmes > 0);
  assert.equal((await call(`${base}/api/ops/guide/validate?from=${now + 1}&to=${now}`)).status, 400);
  const xml = await call(base + '/api/tv/guide.xml');
  assert.equal(xml.status, 200);
  const xmlCheck = validateXmltv(xml.text);
  assert.equal(xmlCheck.ok, true, xmlCheck.errors.join('; '));
  assert.ok(xmlCheck.programmes > 0);
});

test('HLS does not report a live-window continuity error before 3x target duration is published', { timeout: 30000, skip: !hlsMediaAvailable }, async (t) => {
  const dir = tempDir(t, 'hls-window-');
  const network = seed(pilots);
  const call = hlsClient(createHls(dir, () => network, { list: () => [] }));
  const previousPath = process.env.PATH;
  t.after(async () => {
    process.env.PATH = previousPath;
    try { await call('stop', { stationId: 'ch1' }, true); } catch { /* ignore */ }
  });
  process.env.PATH = '/nonexistent';
  const started = await call('start', { stationId: 'ch1' }, true);
  assert.equal(started.code, 200);
  // Wait past the old fixed 8 s startup grace while no encoder can run.
  await sleep(8500);
  let row = (await call('status')).data.stations.find(item => item.stationId === 'ch1');
  assert.equal(row.running, true);
  assert.equal(row.continuityErrors, 0, `unexpected continuity error while stalled: ${row.continuityError}`);
  process.env.PATH = previousPath;
  row = await until(async () => {
    const next = (await call('status')).data.stations.find(item => item.stationId === 'ch1');
    return next?.playlist && next.error === null && next.continuityOk !== null ? next : null;
  });
  assert.equal(row.continuityErrors, 0, `unexpected continuity error after recovery: ${row.continuityError}`);
  assert.equal(row.continuityOk, true);
  assert.ok(row.windowSeconds > 0 && row.windowSeconds < 6, `only one short-window segment published (${row.windowSeconds}s)`);
});
