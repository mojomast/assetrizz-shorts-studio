// Targeted, fast tests for the conversational Director core engine.
// No paid model calls, no long renders: mock provider + tiny episodes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { mkdtempSync, mkdtemp, readFileSync, writeFileSync, rmSync, existsSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { createCreativeDirector, builtinMockTask } from '../server/conversation-engine.mjs';
import { createConversationStore } from '../server/conversation-store.mjs';
import { createRenderer } from '../server/render.mjs';
import { normalizeProject, appendActivity, emptyCreative, normalizeStages } from '../lib/conversation-contract.mjs';
import { episode as validateEpisode } from '../lib/network.mjs';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function freePort() {
  const probe = createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const { port } = probe.address();
  probe.close();
  await once(probe, 'close');
  return port;
}

async function waitFor(fn, { timeout = 20000, interval = 40, label = 'condition' } = {}) {
  const start = Date.now();
  let last;
  while (Date.now() - start < timeout) {
    last = await fn();
    if (last) return last;
    await sleep(interval);
  }
  throw new Error(`Timed out waiting for ${label} (${timeout}ms)`);
}

const TINY_PNG = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000000020001e221bc330000000049454e44ae426082', 'hex');

function stubRenderer() {
  const jobs = new Map();
  return {
    jobs,
    submit(episode, station, options) {
      const id = randomUUID();
      const job = { id, episodeId: episode.id, stationId: station.id, status: 'done', progress: 1, options, manifest: { episodeId: episode.id, stationId: station.id, ...options }, createdAt: Date.now(), updatedAt: Date.now(), size: 1024, mtimeMs: Date.now() };
      jobs.set(id, job);
      return { ...job };
    },
    list() { return [...jobs.values()].map(j => ({ ...j })); },
    file() { return null; },
    manifest(id) { return jobs.get(id)?.manifest || null; },
    cancel(id) { const j = jobs.get(id); if (!j || !['queued', 'running'].includes(j.status)) return false; j.status = 'cancelled'; return true; },
    async storyboard() { return TINY_PNG; },
    async frame() { return TINY_PNG; },
    subtitles() { return ''; },
  };
}

function emptyCatalogDeps(extra = {}) {
  return {
    getSettings: async () => ({}),
    getCatalog: async () => ({ models: [], providers: [] }),
    ...extra,
  };
}

async function startHttpServer() {
  const dataDir = mkdtempSync(join(tmpdir(), 'conv-core-http-'));
  const [port, viewerPort] = await Promise.all([freePort(), freePort()]);
  const env = {
    PATH: process.env.PATH, HOME: process.env.HOME, USERPROFILE: process.env.USERPROFILE,
    TMPDIR: process.env.TMPDIR || tmpdir(), TEMP: process.env.TEMP || tmpdir(), TMP: process.env.TMP || tmpdir(),
    DATA_DIR: dataDir, HOSTS: '127.0.0.1', PORT: String(port), VIEWER_PORT: String(viewerPort),
  };
  let child = null; let stderr = '';
  async function start() {
    stderr = '';
    child = spawn(process.execPath, ['server.mjs'], { env, stdio: ['ignore', 'pipe', 'pipe'], cwd: process.cwd() });
    child.stderr.on('data', chunk => { stderr = (stderr + chunk).slice(-2000); });
    const ready = new Promise((resolve, reject) => {
      child.stdout.on('data', chunk => { if (String(chunk).includes(`listening on 127.0.0.1:${port}`)) resolve(); });
      child.once('exit', code => reject(new Error(`server exited early (${code}): ${stderr}`)));
    });
    await ready;
  }
  async function stop() {
    if (!child || child.exitCode !== null || child.signalCode) return;
    const exit = once(child, 'exit'); child.kill(); await exit;
  }
  async function request(path, { method = 'GET', body, host = port, expect, raw = false, headers = {} } = {}) {
    const res = await fetch(`http://127.0.0.1:${host}${path}`, {
      method, headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), Connection: 'close', ...headers },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (expect !== undefined && res.status !== expect) {
      assert.fail(`${method} ${path}: expected ${expect}, got ${res.status}: ${(await res.text()).slice(0, 400)}`);
    }
    if (raw) return res;
    const type = res.headers.get('content-type') || '';
    return type.includes('application/json') ? res.json() : res.text();
  }
  return {
    dataDir, port, viewerPort, request, start, stop,
    get stderr() { return stderr; },
    async cleanup() { await stop(); rmSync(dataDir, { recursive: true, force: true, maxRetries: 6, retryDelay: 120 }); },
  };
}

test('HTTP vertical slice: mock production, preview, frames, captions, render, revision, undo/redo, lock protection, library, schedule, restart and resume', { timeout: 60000 }, async t => {
  const srv = await startHttpServer();
  t.after(() => srv.cleanup());
  await srv.start();

  // Viewer port is denied; status never leaks secrets.
  await srv.request('/api/creative/status', { host: srv.viewerPort, expect: 403 });
  const status = await srv.request('/api/creative/status', { expect: 200 });
  assert.equal(status.ok, true); assert.equal(status.voice, 'disabled'); assert.equal(status.provider.configured, false);
  assert.equal(status.provider.kind, 'none'); assert.ok(status.endpoints.projects);
  assert.ok(!JSON.stringify(status).toLowerCase().includes('apikey'));

  const providers = await srv.request('/api/creative/providers', { expect: 200 });
  assert.ok(Array.isArray(providers.models) && providers.models.length > 0);
  assert.ok(providers.models.every(m => m.features && typeof m.features.structured === 'boolean' && typeof m.features.vision === 'boolean'));
  assert.ok(!JSON.stringify(providers).toLowerCase().includes('providerkeys'));

  // No configured model: creating a model project is refused with clear guidance, never silently mocked.
  const refused = await srv.request('/api/creative/projects', { method: 'POST', body: { brief: 'A short comedy' }, expect: 400 });
  assert.equal(refused.code, 'provider_not_configured');
  assert.match(refused.error, /mock|Settings/i);
  assert.equal((await srv.request('/api/creative/projects', { expect: 200 })).projects.length, 0);

  // Invalid provider kind is rejected.
  const badKind = await srv.request('/api/creative/projects', { method: 'POST', body: { provider: { kind: 'whatever' }, brief: 'x' }, expect: 400 });
  assert.equal(badKind.code, 'invalid_provider');

  // Explicit built-in demo writer + arbitrary brief.
  const brief = 'A 10-second mystery with two scenes and two characters at a library.';
  const created = await srv.request('/api/creative/projects', { method: 'POST', body: { mode: 'quick', title: '', provider: { kind: 'mock' }, brief }, expect: 201 });
  assert.match(created.id, /^cp-/); assert.equal(created.status, 'running'); assert.equal(created.provider.kind, 'mock');
  assert.equal(created.messages.length, 1); assert.equal(created.messages[0].role, 'user');
  const id = created.id;

  // Poll with sinceActivity (monotonic seq, reduced payload).
  let since = 0; let events = []; let project = created; let lastSeq = 0;
  const startPoll = Date.now();
  while (Date.now() - startPoll < 30000) {
    const page = await srv.request(`/api/creative/projects/${id}?sinceActivity=${since}`, { expect: 200 });
    assert.ok(page.project && Array.isArray(page.activity));
    for (const ev of page.activity) { assert.ok(ev.seq > lastSeq, 'activity seq must be monotonic'); lastSeq = ev.seq; events.push(ev); }
    since = lastSeq; project = page.project;
    if (['completed', 'failed', 'cancelled'].includes(project.status)) break;
    await sleep(40);
  }
  assert.equal(project.status, 'completed', `production failed: ${JSON.stringify(project.lastError)}`);
  assert.equal(project.stages.every(s => ['succeeded', 'skipped'].includes(s.status)), true);

  // Meaningful creative progress events.
  const messages = events.map(e => e.message || '').join('\n');
  assert.match(messages, /Understanding your brief/);
  assert.match(messages, /Created 2 characters/);
  assert.match(messages, /Writing scene 2 of 2/);
  assert.match(messages, /Outlined 2 scenes/);
  assert.match(messages, /Quality checks passed/);

  // Valid, editable episode saved to the network through episode.save.
  const episodeId = project.episodeId;
  assert.ok(episodeId); assert.equal(project.episode.id, episodeId);
  assert.doesNotThrow(() => validateEpisode(project.episode));
  const total = project.episode.lines.reduce((s, l) => s + l.duration, 0);
  assert.ok(total >= 8 && total <= 12, `duration ${total} should track the 10s brief`);
  assert.equal(project.episode.stage.scenes.length, 2);
  assert.equal(project.episode.cast.length, 2);
  const network = await srv.request('/api/tv', { expect: 200 });
  assert.deepEqual(network.episodes.find(e => e.id === episodeId), project.episode);
  assert.equal(project.versions.length, 1); assert.equal(project.versions[0].label, 'Original draft');
  assert.equal(project.usage.calls > 0, true); assert.equal(project.usage.byStage.concept.calls, 1);

  const full = await srv.request(`/api/creative/projects/${id}`, { expect: 200 });
  assert.equal(full.id, id); assert.ok(Array.isArray(full.activity) && full.activity.length > 10);
  const listing = await srv.request('/api/creative/projects', { expect: 200 });
  assert.ok(listing.projects.some(p => p.id === id && p.episodeId === episodeId));

  // Preview render finishes; media streams as MP4.
  project = await waitFor(async () => {
    const p = await srv.request(`/api/creative/projects/${id}`, { expect: 200 });
    return p.preview?.status === 'done' ? p : null;
  }, { timeout: 25000, label: 'preview render' });
  const previewRender = project.renders.find(r => r.id === project.preview.renderId);
  assert.equal(previewRender.kind, 'preview'); assert.equal(previewRender.options.preset, '720p'); assert.equal(previewRender.options.fps, 12);
  assert.ok(previewRender.options.end - previewRender.options.start <= 15.01);
  const media = await srv.request(project.preview.url, { raw: true, expect: 200 });
  assert.equal(media.headers.get('content-type'), 'video/mp4');
  const mp4 = Buffer.from(await media.arrayBuffer());
  assert.equal(mp4.subarray(4, 8).toString('latin1'), 'ftyp');
  assert.ok(mp4.length > 2000);
  // Range request support for browser seeking.
  const ranged = await srv.request(project.preview.url, { raw: true, expect: 206, headers: { Range: 'bytes=0-99' } });
  assert.equal((await ranged.arrayBuffer()).byteLength, 100);

  // Captions, frame, storyboard, package.
  const srt = await srv.request(`/api/creative/projects/${id}/captions.srt`, { raw: true, expect: 200 });
  assert.match(srt.headers.get('content-type'), /application\/x-subrip/);
  const srtText = await srt.text();
  assert.match(srtText, /--> 00:00:/); assert.match(srtText, /1\n/);
  const frame = await srv.request(`/api/creative/projects/${id}/frame.png?t=1`, { raw: true, expect: 200 });
  assert.equal(frame.headers.get('content-type'), 'image/png'); assert.equal(frame.headers.get('cache-control'), 'no-store');
  const frameBytes = Buffer.from(await frame.arrayBuffer());
  assert.equal(frameBytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  const sceneFrame = await srv.request(`/api/creative/projects/${id}/frame.png?sceneId=${project.episode.stage.scenes[1].id}`, { raw: true, expect: 200 });
  assert.equal(sceneFrame.headers.get('content-type'), 'image/png');
  await srv.request(`/api/creative/projects/${id}/frame.png`, { expect: 400 });
  const storyboard = await srv.request(`/api/creative/projects/${id}/storyboard.png`, { raw: true, expect: 200 });
  assert.equal(Buffer.from(await storyboard.arrayBuffer()).subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.ok(project.storyboard.frames.length >= 2);
  const pack = await srv.request(`/api/creative/projects/${id}/package`, { expect: 200 });
  assert.equal(pack.version, 1); assert.equal(pack.project.id, id); assert.equal(pack.episode.id, episodeId);
  assert.ok(pack.brief && pack.concept && pack.outline && Array.isArray(pack.characters) && pack.screenplay && pack.usage && Array.isArray(pack.renders));
  assert.equal(pack.renders.some(r => r.manifest), true);

  // Explicit short render (1.5 s, 12 fps) through the render queue + streaming.
  const requested = await srv.request(`/api/creative/projects/${id}/render`, { method: 'POST', body: { kind: 'preview', preset: '720p', fps: 12, start: 0, end: 1.5 }, expect: 202 });
  const renderId = requested.render.id;
  assert.equal(requested.render.status, 'queued');
  const shortDone = await waitFor(async () => {
    const p = await srv.request(`/api/creative/projects/${id}`, { expect: 200 });
    const r = p.renders.find(x => x.id === renderId);
    return r?.status === 'done' ? { p, r } : (r?.status === 'failed' ? (() => { throw new Error('short render failed: ' + r.error); })() : null);
  }, { timeout: 20000, label: 'short render' });
  assert.equal(shortDone.r.options.fps, 12); assert.equal(shortDone.r.options.end, 1.5); assert.ok(shortDone.r.manifest?.sha256);
  const shortMedia = await srv.request(shortDone.r.url, { raw: true, expect: 200 });
  assert.equal(shortMedia.headers.get('content-type'), 'video/mp4');
  assert.ok(Buffer.from(await shortMedia.arrayBuffer()).subarray(4, 8).toString('latin1') === 'ftyp');
  await srv.request(`/api/creative/projects/${id}/render`, { method: 'POST', body: { kind: 'preview', fps: 15 }, expect: 400 });

  // Named version snapshot.
  const snap = await srv.request(`/api/creative/projects/${id}/versions`, { method: 'POST', body: { label: 'Favourite cut' }, expect: 201 });
  assert.equal(snap.version.label, 'Favourite cut'); assert.equal(snap.project.versions.length, 2);
  const versionsList = await srv.request(`/api/creative/projects/${id}/versions`, { expect: 200 });
  assert.equal(versionsList.versionIndex, 1);

  // Chat revision: targeted change + new version + network save.
  const beforeTexts = project.episode.lines.map(l => l.text);
  const revMsg = await srv.request(`/api/creative/projects/${id}/messages`, { method: 'POST', body: { text: 'make it funnier', requestId: 'req-1' }, expect: 202 });
  assert.equal(revMsg.job.kind, 'revise');
  // Idempotent on requestId.
  const dupMsg = await srv.request(`/api/creative/projects/${id}/messages`, { method: 'POST', body: { text: 'make it funnier', requestId: 'req-1' }, expect: 202 });
  assert.equal(dupMsg.duplicate, true); assert.equal(dupMsg.message.id, revMsg.message.id);
  const revised = await waitFor(async () => {
    const p = await srv.request(`/api/creative/projects/${id}`, { expect: 200 });
    return p.job?.kind === 'revise' && p.job.status === 'completed' && p.messages.some(m => m.role === 'assistant' && m.meta?.kind === 'revision') ? p : (p.job?.status === 'failed' ? (() => { throw new Error('revision failed: ' + JSON.stringify(p.lastError)); })() : null);
  }, { timeout: 15000, label: 'revision completion' });
  const revisedTexts = revised.episode.lines.map(l => l.text);
  assert.notDeepEqual(revisedTexts, beforeTexts, 'revision should change dialogue');
  assert.equal(revised.versions.length, 3); assert.equal(revised.versions.at(-1).reason, 'revision');
  assert.equal(revised.episodeId, episodeId);
  const netAfterRev = await srv.request('/api/tv', { expect: 200 });
  assert.deepEqual(netAfterRev.episodes.find(e => e.id === episodeId), revised.episode);
  const assist = revised.messages.at(-1);
  assert.match(assist.text, /Revision applied/);
  assert.ok(revised.activity.some(a => /Incorporated instruction|Planning revision/.test(a.message || '')));

  // Undo restores previous version (network too); redo re-applies.
  const undone = await srv.request(`/api/creative/projects/${id}/undo`, { method: 'POST', expect: 200 });
  assert.equal(undone.restored.id, revised.versions[1].id);
  assert.deepEqual(undone.project.episode.lines.map(l => l.text), beforeTexts);
  let netNow = await srv.request('/api/tv', { expect: 200 });
  assert.deepEqual(netNow.episodes.find(e => e.id === episodeId), undone.project.episode);
  const redone = await srv.request(`/api/creative/projects/${id}/redo`, { method: 'POST', expect: 200 });
  assert.deepEqual(redone.project.episode.lines.map(l => l.text), revisedTexts);
  netNow = await srv.request('/api/tv', { expect: 200 });
  assert.deepEqual(netNow.episodes.find(e => e.id === episodeId), redone.project.episode);
  // Undo at the first version is a 409.
  const undoneTwice = await srv.request(`/api/creative/projects/${id}/undo`, { method: 'POST', expect: 200 });
  await srv.request(`/api/creative/projects/${id}/undo`, { method: 'POST', expect: 200 });
  await srv.request(`/api/creative/projects/${id}/undo`, { method: 'POST', expect: 409 });
  await srv.request(`/api/creative/projects/${id}/redo`, { method: 'POST', expect: 200 });
  await srv.request(`/api/creative/projects/${id}/redo`, { method: 'POST', expect: 200 });
  await srv.request(`/api/creative/projects/${id}/redo`, { method: 'POST', expect: 409 });

  // Locked track (dialogue) is preserved and reported instead of overwritten.
  const netForLock = await srv.request('/api/tv', { expect: 200 });
  await srv.request('/api/tv/revisions', { method: 'POST', body: { kind: 'episode', id: episodeId, action: 'lock', track: 'dialogue', revision: netForLock.revision }, expect: 200 });
  const lockedBefore = (await srv.request(`/api/creative/projects/${id}`, { expect: 200 })).episode.lines.map(l => l.text);
  await srv.request(`/api/creative/projects/${id}/messages`, { method: 'POST', body: { text: 'make it funnier again' }, expect: 202 });
  const lockedResult = await waitFor(async () => {
    const p = await srv.request(`/api/creative/projects/${id}`, { expect: 200 });
    return p.job?.kind === 'revise' && p.job.status === 'completed' && p.messages.some(m => m.role === 'assistant' && /locked/i.test(m.text)) ? p : (p.job?.status === 'failed' ? (() => { throw new Error('locked revision failed: ' + JSON.stringify(p.lastError)); })() : null);
  }, { timeout: 15000, label: 'locked revision' });
  assert.deepEqual(lockedResult.episode.lines.map(l => l.text), lockedBefore, 'locked dialogue must not change');
  assert.ok(lockedResult.protectedReport?.tracks?.includes('dialogue'));
  const netLocked = await srv.request('/api/tv', { expect: 200 });
  const lockedEpisode = netLocked.episodes.find(e => e.id === episodeId);
  assert.deepEqual(lockedEpisode.lines.map(l => l.text), lockedBefore);
  await srv.request('/api/tv/revisions', { method: 'POST', body: { kind: 'episode', id: episodeId, action: 'unlock', track: 'dialogue', revision: netLocked.revision }, expect: 200 });

  // Library save (draft) through the checked creative library API.
  const saved = await srv.request(`/api/creative/projects/${id}/library/save`, { method: 'POST', body: { kind: 'character' }, expect: 200 });
  assert.ok(saved.saved?.id && saved.saved.version === '1.0.0');
  const lib = await srv.request(`/api/tv/library?status=all&id=${encodeURIComponent(saved.saved.id)}&version=1.0.0`, { expect: 200 });
  assert.equal(lib.items.length, 1); assert.equal(lib.items[0].status, 'draft'); assert.equal(lib.items[0].type, 'character');

  // Optional schedule: adds to station playlist via checked station.save, then removes.
  const sched = await srv.request(`/api/creative/projects/${id}/schedule`, { method: 'POST', body: { stationId: 'ch1', action: 'add' }, expect: 200 });
  assert.equal(sched.station.scheduled, true); assert.ok(sched.station.playlist.includes(episodeId));
  let netSched = await srv.request('/api/tv', { expect: 200 });
  assert.ok(netSched.stations.find(s => s.id === 'ch1').playlist.includes(episodeId));
  const unsched = await srv.request(`/api/creative/projects/${id}/schedule`, { method: 'POST', body: { stationId: 'ch1', action: 'remove' }, expect: 200 });
  assert.equal(unsched.station.playlist.includes(episodeId), false);

  // Duplicate (plain copy) keeps the episode under a new id.
  const copied = await srv.request(`/api/creative/projects/${id}/duplicate`, { method: 'POST', body: {}, expect: 201 });
  assert.notEqual(copied.project.id, id); assert.notEqual(copied.project.episodeId, episodeId);
  assert.equal(copied.project.episode.title, lockedResult.episode.title);
  assert.equal((await srv.request(`/api/creative/projects/${copied.project.id}`, { expect: 200 })).episodeId, copied.project.episodeId);

  // ---- restart persistence ----
  await srv.stop(); await srv.start();
  const reloaded = await srv.request(`/api/creative/projects/${id}`, { expect: 200 });
  assert.equal(reloaded.status, 'completed'); assert.equal(reloaded.episodeId, episodeId);
  assert.equal(reloaded.versions.length, lockedResult.versions.length);
  assert.deepEqual(reloaded.episode, lockedResult.episode);
  const status2 = await srv.request('/api/creative/status', { expect: 200 });
  assert.ok(status2.projects >= 2);

  // ---- simulate a crash mid-production, then resume from the last completed stage ----
  const file = join(srv.dataDir, 'creative', 'projects', `${id}.json`);
  const rawProject = JSON.parse(readFileSync(file, 'utf8'));
  const cutFrom = 'screenplay.write';
  let cutting = false;
  for (const stage of rawProject.stages) {
    if (stage.id === cutFrom) cutting = true;
    if (cutting) { stage.status = stage.id === cutFrom ? 'running' : 'pending'; stage.error = null; stage.finishedAt = null; if (stage.id === cutFrom) stage.attempts = 1; }
  }
  rawProject.status = 'running';
  rawProject.job = { id: 'job-sim', kind: 'produce', runId: 'run-sim', status: 'running', stage: cutFrom, controlSeq: rawProject.controlSeq || 0, startedAt: Date.now(), updatedAt: Date.now(), error: null };
  rawProject.creative.screenplay = { scenes: [] };
  rawProject.creative.sceneDirections = {};
  rawProject.episode = null; rawProject.episodeId = null;
  rawProject.versions = []; rawProject.versionIndex = 0; rawProject.undoStack = []; rawProject.redoStack = [];
  writeFileSync(file, JSON.stringify(rawProject));
  await srv.stop(); await srv.start();
  const interrupted = await srv.request(`/api/creative/projects/${id}`, { expect: 200 });
  assert.equal(interrupted.status, 'interrupted');
  assert.equal(interrupted.job.status, 'interrupted');
  assert.equal(interrupted.stages.find(s => s.id === 'screenplay.write').status, 'pending');
  assert.equal(interrupted.stages.find(s => s.id === 'concept').status, 'succeeded');
  assert.match(interrupted.activity.at(-1).message, /interrupted/i);
  // Focused retry of a single stage.
  const retried = await srv.request(`/api/creative/projects/${id}/resume`, { method: 'POST', body: { stage: 'screenplay.write' }, expect: 202 });
  assert.equal(retried.status, 'running');
  const resumed = await waitFor(async () => {
    const p = await srv.request(`/api/creative/projects/${id}`, { expect: 200 });
    if (['completed', 'failed'].includes(p.status)) return p;
    return null;
  }, { timeout: 25000, label: 'resume completion' });
  assert.equal(resumed.status, 'completed', JSON.stringify(resumed.lastError));
  assert.doesNotThrow(() => validateEpisode(resumed.episode));
  assert.equal(resumed.episodeId, episodeId);
  assert.ok(resumed.versions.length >= 1);
  const netResumed = await srv.request('/api/tv', { expect: 200 });
  assert.deepEqual(netResumed.episodes.find(e => e.id === episodeId), resumed.episode);
  // Resume skips completed stages: brief.interpret was not attempted again.
  assert.equal(resumed.usage.byStage['script.review'], undefined);

  // Delete project.
  await srv.request(`/api/creative/projects/${copied.project.id}`, { method: 'DELETE', expect: 200 });
  await srv.request(`/api/creative/projects/${copied.project.id}`, { expect: 404 });
});

test('collaborative checkpoints, chat steering, mode switch and variation with an injected slow mock provider', { timeout: 30000 }, async t => {
  const dataDir = mkdtempSync(join(tmpdir(), 'conv-core-inproc-'));
  t.after(() => rmSync(dataDir, { recursive: true, force: true, maxRetries: 6, retryDelay: 120 }));
  const renderer = stubRenderer();
  let slow = 25;
  const dir = createCreativeDirector({
    dataDir, renderer,
    ...emptyCatalogDeps(),
    mockComplete: async args => { await sleep(slow); return builtinMockTask(args.task, args.input, args.project); },
  });
  // --- collaborative checkpoints + steering + feedback ---
  const p = await dir.createProject({ mode: 'collaborative', provider: { kind: 'mock' }, brief: 'A 16-second comedy with two scenes and two characters at a cafe.' });
  assert.deepEqual(p.checkpoints.enabled, ['concept', 'characters', 'screenplay', 'storyboard']);
  const state = id => p.checkpoints.state[id];
  await waitFor(() => dir.getProject(p.id).status === 'awaiting_checkpoint' && dir.getProject(p.id).job.stage === 'checkpoint:concept', { label: 'concept checkpoint' });
  const approval = await dir.handleMessage(p, { text: 'looks good' });
  assert.equal(approval.checkpoint, 'concept'); assert.equal(p.checkpoints.state.concept, 'approved');
  await waitFor(() => dir.getProject(p.id).status === 'awaiting_checkpoint' && dir.getProject(p.id).job.stage === 'checkpoint:characters', { label: 'characters checkpoint' });
  await dir.handleMessage(p, { text: 'skip' });
  assert.equal(p.checkpoints.state.characters, 'skipped');
  // Steering while producing (not paused): applied at the next scene/stage boundary.
  await waitFor(() => { const x = dir.getProject(p.id); return x.status === 'running' || x.job.status === 'awaiting_checkpoint'; }, { label: 'running after skip' });
  if (dir.getProject(p.id).status === 'running') {
    const steered = await dir.handleMessage(p, { text: 'make it funnier' });
    assert.equal(steered.steering, true);
  } else {
    // Already reached the next checkpoint; still record steering for later stages.
    await dir.handleMessage(p, { text: 'make it funnier' });
  }
  await waitFor(() => dir.getProject(p.id).job.stage === 'checkpoint:screenplay', { label: 'screenplay checkpoint' });
  await waitFor(() => dir.getProject(p.id).status === 'awaiting_checkpoint', { label: 'screenplay paused' });
  // Feedback change at a checkpoint continues production.
  await dir.handleMessage(p, { text: 'change the ending to be warmer' });
  assert.equal(p.checkpoints.state.screenplay, 'changes');
  await waitFor(() => dir.getProject(p.id).status === 'awaiting_checkpoint' && dir.getProject(p.id).job.stage === 'checkpoint:storyboard', { label: 'storyboard checkpoint' });
  await dir.handleMessage(p, { text: 'approve' });
  const done = await dir.whenIdle(p.id, 15000);
  assert.equal(done.status, 'completed', JSON.stringify(done.lastError));
  assert.equal(done.episode.lines.length > 0, true);
  const activityText = done.activity.map(a => a.message || '').join('\n');
  assert.match(activityText, /Incorporated instruction: make it funnier/);
  assert.match(activityText, /Incorporated instruction: change the ending to be warmer/);
  assert.ok(done.brief.structured.constraints.includes('make it funnier'));
  assert.equal(done.creative.concept.tone, 'playful');

  // --- mode switch to Quick Create approves pending checkpoints and continues ---
  const q = await dir.createProject({ mode: 'collaborative', provider: { kind: 'mock' }, brief: 'An 8-second mystery with one scene and two characters.' });
  await waitFor(() => dir.getProject(q.id).status === 'awaiting_checkpoint', { label: 'concept checkpoint 2' });
  const patched = await dir.patch(q, { mode: 'quick' });
  assert.equal(patched.mode, 'quick'); assert.deepEqual(patched.checkpoints.enabled, []);
  assert.equal(Object.values(patched.checkpoints.state).includes('pending'), false);
  await waitFor(() => dir.getProject(q.id).job.status === 'running' || dir.getProject(q.id).status === 'completed', { label: 'quick switch continues' });
  const qDone = await dir.whenIdle(q.id, 15000);
  assert.equal(qDone.status, 'completed', JSON.stringify(qDone.lastError));
  assert.ok(!qDone.activity.some(a => a.type === 'checkpoint' && a.status === 'pending' && a.seq > patched.activity.at(-1).seq));

  // --- variation duplicate uses the same characters and produces a new episode ---
  const beforeChars = qDone.creative.characters.map(c => c.name);
  const variationCopy = await dir.duplicate(qDone, { variation: true });
  const vp = variationCopy.project;
  assert.match(vp.title, /variation/i); assert.notEqual(vp.id, q.id); assert.equal(vp.status, 'running');
  assert.ok(variationCopy.job); assert.equal(variationCopy.job.kind, 'produce');
  const vDone = await dir.whenIdle(vp.id, 15000);
  assert.equal(vDone.status, 'completed', JSON.stringify(vDone.lastError));
  assert.deepEqual(vDone.creative.characters.map(c => c.name), beforeChars);
  assert.notEqual(vDone.episodeId, qDone.episodeId);
  assert.equal(vDone.versions.length, 1);
});

test('handles 8–300 s, 1–8 scenes and 1–8 cast; timing revisions retarget cleanly', { timeout: 30000 }, async t => {
  const dataDir = mkdtempSync(join(tmpdir(), 'conv-core-extremes-'));
  t.after(() => rmSync(dataDir, { recursive: true, force: true, maxRetries: 6, retryDelay: 120 }));
  const dir = createCreativeDirector({ dataDir, renderer: stubRenderer(), ...emptyCatalogDeps(), mockComplete: async args => builtinMockTask(args.task, args.input, args.project) });

  const big = await dir.createProject({ provider: { kind: 'mock' }, brief: 'A 300-second sci-fi drama with eight scenes and eight characters aboard a station.' });
  const bigDone = await dir.whenIdle(big.id, 15000);
  assert.equal(bigDone.status, 'completed', JSON.stringify(bigDone.lastError));
  const bigDuration = bigDone.episode.lines.reduce((s, l) => s + l.duration, 0);
  assert.ok(Math.abs(bigDuration - 300) <= 30, `duration ${bigDuration}`);
  assert.equal(bigDone.episode.stage.scenes.length, 8);
  assert.equal(bigDone.episode.cast.length, 8);
  assert.ok(bigDone.episode.lines.length > 20 && bigDone.episode.lines.length <= 500);
  assert.doesNotThrow(() => validateEpisode(bigDone.episode));
  assert.ok(bigDone.usage.calls <= bigDone.provider.budgets.maxProviderCalls);
  assert.equal(bigDone.creative.characters.length, 8);
  assert.equal(bigDone.creative.screenplay.scenes.length, 8);

  const tiny = await dir.createProject({ provider: { kind: 'mock' }, brief: 'An 8-second monologue with one scene and one character about a very patient cat.' });
  const tinyDone = await dir.whenIdle(tiny.id, 10000);
  assert.equal(tinyDone.status, 'completed', JSON.stringify(tinyDone.lastError));
  const tinyDuration = tinyDone.episode.lines.reduce((s, l) => s + l.duration, 0);
  assert.ok(Math.abs(tinyDuration - 8) <= 4, `duration ${tinyDuration}`);
  assert.equal(tinyDone.episode.stage.scenes.length, 1);
  assert.equal(tinyDone.episode.cast.length, 1);
  assert.doesNotThrow(() => validateEpisode(tinyDone.episode));

  // Timing revision: "make it shorter" tightens the cut and retargets duration, passing QA.
  const mid = await dir.createProject({ provider: { kind: 'mock' }, brief: 'A 40-second comedy with three scenes and two characters at a cafe.' });
  const midDone = await dir.whenIdle(mid.id, 10000);
  assert.equal(midDone.status, 'completed', JSON.stringify(midDone.lastError));
  const beforeDur = midDone.episode.lines.reduce((s, l) => s + l.duration, 0);
  await dir.handleMessage(midDone, { text: 'make it shorter' });
  const shortDone = await dir.whenIdle(mid.id, 10000);
  assert.equal(shortDone.status, 'completed', JSON.stringify(shortDone.lastError));
  const afterDur = shortDone.episode.lines.reduce((s, l) => s + l.duration, 0);
  assert.ok(afterDur < beforeDur, `expected shorter: ${beforeDur} -> ${afterDur}`);
  assert.equal(shortDone.versions.length, 2);
  assert.doesNotThrow(() => validateEpisode(shortDone.episode));

  // Protected scenes/characters are not mutated by a revision that would touch them.
  const target = shortDone.creative.screenplay.scenes[0];
  await dir.patch(shortDone, { protected: { scenes: [target.id] } });
  const beforeFirstLine = shortDone.episode.lines.find(l => l.sceneId === shortDone.episode.stage.scenes[0].id)?.text;
  await dir.handleMessage(shortDone, { text: 'make it funnier' });
  const protDone = await dir.whenIdle(mid.id, 10000);
  assert.equal(protDone.status, 'completed', JSON.stringify(protDone.lastError));
  const afterFirstLine = protDone.episode.lines.find(l => l.sceneId === protDone.episode.stage.scenes[0].id)?.text;
  assert.equal(afterFirstLine, beforeFirstLine, 'protected scene dialogue is preserved');
  assert.ok(protDone.messages.at(-1).text.length > 0);
});

test('cancel, resume, budgets, provider guidance, storage reconcile and locked tracks in-process', { timeout: 30000 }, async t => {
  const dataDir = mkdtempSync(join(tmpdir(), 'conv-core-core-'));
  t.after(() => rmSync(dataDir, { recursive: true, force: true, maxRetries: 6, retryDelay: 120 }));
  const renderer = stubRenderer();
  const dir = createCreativeDirector({
    dataDir, renderer,
    ...emptyCatalogDeps(),
    mockComplete: async args => { await sleep(15); return builtinMockTask(args.task, args.input, args.project); },
  });

  // No configured model: never silently mocked.
  await assert.rejects(() => dir.createProject({ brief: 'A tiny comedy' }), error => error.code === 'provider_not_configured' && error.status === 400);
  await assert.rejects(() => dir.createProject({ provider: { kind: 'model' }, brief: 'x' }), error => error.code === 'provider_not_configured');
  await assert.rejects(() => dir.createProject({ provider: { kind: 'nonsense' }, brief: 'x' }), error => error.code === 'invalid_provider');

  // Budgets: maxProviderCalls stops cleanly with guidance, keeping completed work.
  const budget = await dir.createProject({ provider: { kind: 'mock', budgets: { maxProviderCalls: 2 } }, brief: 'A 12-second comedy with two scenes.' });
  const budgetDone = await dir.whenIdle(budget.id, 10000);
  assert.equal(budgetDone.status, 'failed'); assert.equal(budgetDone.lastError.code, 'budget_exhausted');
  const succeededStage = budgetDone.stages.find(s => s.status === 'succeeded');
  assert.ok(succeededStage, 'completed stages are kept');
  assert.match(budgetDone.messages.at(-1).text, /budget/i);

  // Steering during an active production is applied at the next boundary, not restarted.
  const steer = await dir.createProject({ provider: { kind: 'mock' }, brief: 'A 24-second comedy with four scenes and two characters.' });
  await waitFor(() => { const x = dir.getProject(steer.id); return x.job?.stage === 'screenplay.write' && (x.creative.screenplay?.scenes?.length || 0) >= 1; }, { label: 'screenplay in progress' });
  const steeredResp = await dir.handleMessage(steer, { text: 'make it funnier' });
  assert.equal(steeredResp.steering, true);
  const steered = await dir.whenIdle(steer.id, 15000);
  assert.equal(steered.status, 'completed', JSON.stringify(steered.lastError));
  assert.ok(steered.activity.some(a => /Incorporated instruction: make it funnier/.test(a.message || '')));
  assert.ok(steered.brief.structured.constraints.includes('make it funnier'));

  // Cancel aborts in-flight work, keeps completed stages; resume finishes from the last successful stage.
  const cancelP = await dir.createProject({ provider: { kind: 'mock' }, brief: 'A 40-second mystery with four scenes and two characters.' });
  await waitFor(() => { const x = dir.getProject(cancelP.id); return x.job?.stage === 'screenplay.write' && (x.creative.screenplay?.scenes?.length || 0) >= 1; }, { label: 'cancel target running' });
  const cancelled = await dir.cancel(cancelP);
  assert.equal(cancelled.status, 'cancelled'); assert.equal(cancelled.job.status, 'cancelled');
  assert.ok(cancelled.stages.find(s => s.id === 'concept').status === 'succeeded');
  assert.ok(cancelled.creative.screenplay.scenes.length >= 1, 'completed scenes survive cancel');
  const midSceneCount = cancelled.creative.screenplay.scenes.length;
  const resumed = await dir.resume(cancelled, {});
  assert.equal(resumed.started, true);
  const cancelDone = await dir.whenIdle(cancelP.id, 15000);
  assert.equal(cancelDone.status, 'completed', JSON.stringify(cancelDone.lastError));
  assert.ok(cancelDone.creative.screenplay.scenes.length >= midSceneCount);
  assert.doesNotThrow(() => validateEpisode(cancelDone.episode));

  // Question routing answers without writing, and undo phrases work through chat.
  const q = await dir.handleMessage(cancelDone, { text: 'What happens in the ending?' });
  assert.equal(q.kind, 'chat');
  const qDone = await dir.whenIdle(cancelP.id, 8000);
  assert.equal(qDone.messages.at(-1).meta.kind, 'chat');
  assert.match(qDone.messages.at(-1).text, /final scene|scene/i);
  assert.equal(qDone.episodeId, cancelDone.episodeId);

  // Storage reconcile + engine restart on the same data dir.
  const rawFile = join(dataDir, 'creative', 'projects', `${cancelP.id}.json`);
  const raw = JSON.parse(readFileSync(rawFile, 'utf8'));
  raw.status = 'running'; raw.job = { id: 'job-x', kind: 'produce', runId: 'run-x', status: 'running', stage: 'cast', controlSeq: raw.controlSeq || 0, startedAt: Date.now(), updatedAt: Date.now(), error: null };
  const castStage = raw.stages.find(s => s.id === 'cast'); castStage.status = 'running';
  writeFileSync(rawFile, JSON.stringify(raw));
  const store2 = createConversationStore(dataDir);
  const reconciled = store2.get(cancelP.id);
  assert.equal(reconciled.status, 'interrupted'); assert.equal(reconciled.job.status, 'interrupted');
  assert.equal(reconciled.stages.find(s => s.id === 'cast').status, 'pending');
  const lastSeq = reconciled.activity.at(-1).seq;
  assert.ok(lastSeq > Math.max(...raw.activity.map(a => a.seq)));
  assert.match(reconciled.activity.at(-1).message, /interrupted/i);
  const dir2 = createCreativeDirector({ dataDir, renderer, ...emptyCatalogDeps(), mockComplete: async args => builtinMockTask(args.task, args.input, args.project) });
  const reloaded = dir2.getProject(cancelP.id);
  assert.equal(reloaded.status, 'interrupted'); assert.equal(reloaded.episodeId, cancelDone.episodeId);
  const res2 = await dir2.resume(reloaded, {});
  assert.equal(res2.started, true);
  const final2 = await dir2.whenIdle(cancelP.id, 15000);
  assert.ok(['completed', 'failed'].includes(final2.status), `status=${final2.status} job=${JSON.stringify(final2.job)} err=${JSON.stringify(final2.lastError)}`);
  // Cast was pending, everything after it already succeeded -> re-running only the missing stage finishes quickly.
  assert.equal(final2.status, 'completed', JSON.stringify(final2.lastError));

  // Missing project / invalid routes.
  assert.equal(dir2.getProject('cp-missing'), null);
});

test('regression: real mock writer completes a 300 s production with silent action beats and role-aware cast', { timeout: 20000 }, async t => {
  const dataDir = mkdtempSync(join(tmpdir(), 'conv-core-longwriter-'));
  t.after(() => rmSync(dataDir, { recursive: true, force: true, maxRetries: 6, retryDelay: 120 }));
  const dir = createCreativeDirector({ dataDir, renderer: stubRenderer(), ...emptyCatalogDeps() });
  const p = await dir.createProject({
    provider: { kind: 'mock' },
    brief: 'Make a five-minute animated comedy about two incompetent astronauts who accidentally sell Earth\'s moon to an intergalactic real estate agent. Give it a retro science-fiction aesthetic and dry humor.',
  });
  const done = await dir.whenIdle(p.id, 15000);
  assert.equal(done.status, 'completed', JSON.stringify(done.lastError));
  const duration = done.episode.lines.reduce((sum, line) => sum + line.duration, 0);
  assert.ok(duration >= 270 && duration <= 330, `duration ${duration}`);
  assert.ok(done.episode.lines.some(line => line.silent || !line.text), 'silent/action beat preserved');
  assert.ok(done.episode.cast.length >= 3, `expected role-aware cast >= 3, got ${done.episode.cast.join(', ')}`);
  assert.ok(done.episode.stage.scenes.length >= 5);
  assert.doesNotThrow(() => validateEpisode(done.episode));
  assert.equal(done.creative.qa.review.ok, true);
});

test('regression: stale or array-shaped UI selection hints never block a deterministic revision', { timeout: 20000 }, async t => {
  const dataDir = mkdtempSync(join(tmpdir(), 'conv-core-selection-'));
  t.after(() => rmSync(dataDir, { recursive: true, force: true, maxRetries: 6, retryDelay: 120 }));
  const dir = createCreativeDirector({ dataDir, renderer: stubRenderer(), ...emptyCatalogDeps() });
  const p = await dir.createProject({ provider: { kind: 'mock' }, brief: 'Make a 30-second animated comedy about a nervous trapeze artist who becomes a baker.' });
  const done = await dir.whenIdle(p.id, 15000);
  assert.equal(done.status, 'completed', JSON.stringify(done.lastError));
  const before = done.episode.lines.map(l => l.text);
  const versionsBefore = done.versions.length;
  await dir.handleMessage(done, {
    text: 'Make the opening line funnier',
    selection: { characterId: 'not-a-real-character', characters: ['not-a-real-character'] },
  });
  const revised = await dir.whenIdle(p.id, 15000);
  assert.equal(revised.status, 'completed', JSON.stringify(revised.lastError));
  assert.equal(revised.versions.length, versionsBefore + 1);
  assert.ok(revised.versions.at(-1).reason === 'revision');
  assert.notDeepEqual(revised.episode.lines.map(l => l.text), before, 'opening line tone revision changes dialogue');
});
