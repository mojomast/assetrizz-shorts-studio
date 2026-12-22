#!/usr/bin/env node
// Owner-only; see docs/create-live.md. No inference on import without both gates.
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { BUILTIN_PROVIDERS } from '../lib/providers.mjs';
import { episode } from '../lib/network.mjs';

const brief = 'Create an original 12-second comedy with two scenes and two characters. At a seaside laundromat, two rival kite makers discover their socks predict the wind. End with a visual reversal and short dialogue.';
const revision = 'Make it funnier. Rewrite the dialogue so the final joke is about a missing left sock.';
const key = process.env.CREATE_OWNER_KEY?.trim();
delete process.env.CREATE_OWNER_KEY;
const model = process.env.CREATE_OWNER_MODEL;
const provider = BUILTIN_PROVIDERS.find(p => p.keyRequired && p.models.some(m => `${p.id}:${m.id}` === model));
if (process.argv.length !== 3 || process.argv[2] !== '--allow-paid-inference' ||
    process.env.CREATE_OWNER_CONFIRM !== 'ONE_LIVE_RUN' || !key || !provider) {
  console.error('Refused: requires explicit owner consent, built-in hosted model and dedicated key. See docs/create-live.md.');
  process.exit(2);
}

const start = Date.now();
const report = { startedAt: new Date(start).toISOString(), model, brief, revision, ms: {}, pageErrors: 0, ok: false };
let phase = 'preflight', since = start, child, browser, scratch;
function step(name) {
  report.ms[phase] = Date.now() - since;
  phase = name;
  since = Date.now();
}
function check(ok, reason) {
  if (!ok) { report.failure = reason; throw new Error(); }
}
async function freePort() {
  const probe = createServer().listen(0, '127.0.0.1');
  await once(probe, 'listening');
  const { port } = probe.address();
  probe.close();
  await once(probe, 'close');
  check(![8795, 18960, 18961].includes(port), 'reserved port');
  return port;
}

// Allow-list telemetry: never serialize settings, errors, prompts from the app or provider replies.
const num = x => Number.isFinite(x) ? x : null;
function snapshot(p) {
  const u = p.usage || {}, c = p.creative || {}, r = c.resources || {};
  const err = p.job?.error || p.lastError;
  const codes = ['provider_error', 'invalid_output', 'qa_failed', 'budget_exceeded', 'validation_error'];
  return {
    calls: num(u.calls), attempts: num(u.attempts), inputTokens: num(u.inputTokens), outputTokens: num(u.outputTokens),
    estimatedCalls: num(u.estimatedCalls), unknownCostCalls: num(u.unknownCostCalls), costUsd: u.costKnown ? num(u.costUsd) : null,
    repairs: { model: num(u.repairs), writing: num(c.review?.repairs), qaCycles: num(c.qa?.repairs) },
    assets: {
      items: r.items?.length ?? null, created: num(r.created), reused: num(r.reused), failed: num(r.failed) ?? r.failed?.length ?? null,
      fallback: r.items?.filter(i => i.fallback).length ?? null, applied: r.applied?.length ?? null, warnings: r.warnings?.length ?? null,
    },
    versions: p.versions.length, cast: p.episode?.cast?.length, lines: p.episode?.lines?.length, scenes: c.screenplay?.scenes?.length,
    failedStage: p.stages.find(s => s.status === 'failed')?.id ?? null,
    error: err ? { code: codes.includes(err.code) ? err.code : 'other', retryable: err.retryable === true } : null,
    stageRetries: p.stages.filter(s => s.attempts > 1).map(s => ({ stage: s.id, attempts: num(s.attempts) })),
  };
}

async function run() {
  const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
  scratch = await mkdtemp(join(tmpdir(), 'create-owner-'));
  const env = { PATH: process.env.PATH, HOME: scratch, TMPDIR: scratch };
  check(spawnSync('ffmpeg', ['-version'], { env, stdio: 'ignore' }).status === 0, 'ffmpeg unavailable');
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, env });
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 }, serviceWorkers: 'block' });
  page.on('pageerror', () => report.pageErrors++);
  const port = await freePort(), viewer = await freePort();
  check(port !== viewer, 'duplicate port');
  const base = `http://127.0.0.1:${port}`;
  child = spawn(process.execPath, ['server.mjs'], {
    cwd: new URL('../', import.meta.url), stdio: ['ignore', 'pipe', 'ignore'],
    env: { ...env, HOSTS: '127.0.0.1', PORT: port, VIEWER_PORT: viewer, DATA_DIR: join(scratch, 'data'), [provider.envKeys[0]]: key },
  });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(reject, 20000);
    child.once('error', reject);
    child.once('exit', () => { clearTimeout(timer); reject(); });
    child.stdout.on('data', data => {
      if (String(data).includes(`listening on 127.0.0.1:${port}`)) { clearTimeout(timer); resolve(); }
    });
  });
  async function api(path, init) {
    const res = await fetch(base + path, { ...init, signal: AbortSignal.timeout(15000), redirect: 'error' });
    check(res.ok, `local HTTP ${res.status}`);
    return res.json();
  }
  await api('/api/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model }) });
  const catalog = await api('/api/creative/providers');
  check(catalog.selected === model && catalog.models.some(m => m.id === model && m.configured), 'model unavailable');
  const projects = '/api/creative/projects';
  let projectPath, permittedText, exported = false;
  // Restrict browser mutations to one draft, two specific messages and one export.
  await page.route('**/*', route => {
    const req = route.request(), url = new URL(req.url());
    if (url.origin !== base) return route.abort();
    if (req.method() === 'GET') return route.continue();
    if (req.method() !== 'POST') return route.abort();
    const body = req.postDataJSON();
    if (url.pathname === projects && !projectPath && body.provider?.kind === 'model' && body.provider.model === model && body.mode === 'quick') {
      projectPath = 'pending';
    } else if (permittedText && body.text === permittedText && url.pathname.match(/^\/api\/creative\/projects\/[\w-]+\/messages$/)) {
      const path = url.pathname.slice(0, -'/messages'.length);
      if (projectPath !== 'pending' && projectPath !== path) return route.abort();
      projectPath = path;
      permittedText = null;
    } else if (phase === 'export' && !exported && url.pathname === projectPath + '/render') exported = true;
    else return route.abort();
    return route.continue();
  });
  await page.goto(base + '/create.html');
  await page.locator('#modelSummary').filter({ hasText: /^Model:/ }).waitFor();

  async function send(text, kind) {
    step(kind);
    permittedText = text;
    await page.fill('#composerInput', text);
    const [res] = await Promise.all([
      page.waitForResponse(r => r.request().method() === 'POST' && r.url() === base + projectPath + '/messages'),
      page.click('#sendBtn'),
    ]);
    check(res.status() === 202, `message HTTP ${res.status()}`);
    const { job } = await res.json();
    check(job?.id && job.kind === kind, 'unexpected job');
    while (Date.now() - since < 600000) {
      const p = await api(projectPath);
      report[kind] = snapshot(p);
      check(p.job?.id === job.id && p.provider.kind === 'model' && p.provider.model === model, 'job/model mismatch');
      check(!['cancelled', 'failed'].includes(p.job.status), 'job failed or cancelled');
      if (p.job.status === 'completed') {
        check(p.status === 'completed' && p.usage.calls > 0 && p.usage.model === model, 'missing model evidence');
        episode(p.episode);
        return p;
      }
      await sleep(600);
    }
    check(false, 'job timeout');
  }
  const first = await send(brief, 'produce');
  step('preview');
  await page.locator('#projectStatus').filter({ hasText: /completed/i }).waitFor();
  await page.reload();
  await page.locator('#storyboardStrip .sceneCard').first().waitFor();
  await page.click('#playBtn');
  await page.waitForFunction(() => parseFloat(document.querySelector('#timelinePlayhead').style.left) > 2);
  await page.click('#playBtn');
  report.preview = await page.locator('#previewCanvas').evaluate(canvas => {
    const { width, height } = canvas;
    const pixels = canvas.getContext('2d').getImageData(0, 0, width, height).data;
    const colors = new Set();
    for (let i = 0; i < pixels.length; i += 400) colors.add(pixels[i] * 65536 + pixels[i+1] * 256 + pixels[i+2]);
    return { width, height, sampledColors: colors.size };
  });
  check(report.preview.sampledColors > 1, 'blank preview');
  const revised = await send(revision, 'revise');
  const dialogue = p => JSON.stringify(p.episode.lines.map(l => l.text));
  check(revised.versions.length > first.versions.length && revised.usage.calls > first.usage.calls && dialogue(first) !== dialogue(revised), 'revision not demonstrated');
  await page.locator('#versionList li').nth(revised.versions.length - 1).waitFor({ state: 'attached' });
  step('export');
  await page.selectOption('#exportPreset', '720p');
  await page.selectOption('#exportFps', '12');
  await page.click('#renderFinalBtn');
  while (Date.now() - since < 240000) {
    const render = (await api(projectPath)).renders.find(r => r.kind === 'export');
    check(!['failed', 'cancelled'].includes(render?.status), 'render failed or cancelled');
    if (render?.status === 'done') {
      const link = page.locator(`#renderList .renderItem[data-status="done"] a[download][href*="/media/${render.id}"]`);
      const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
      const bytes = await readFile(await download.path());
      report.export = { bytes: bytes.length, frames: num(render.manifest?.frames), seconds: num(render.manifest?.duration) };
      check(exported && render.options.preset === '720p' && Number(render.options.fps) === 12 && bytes.length > 20000 && bytes.toString('ascii', 4, 8) === 'ftyp', 'invalid export');
      check(!report.pageErrors, 'browser exception');
      return;
    }
    await sleep(700);
  }
  check(false, 'export timeout');
}

// Stop the credential-bearing server even on an interrupted owner run.
function stopServer() {
  if (child?.pid && child.exitCode === null && !child.signalCode) child.kill('SIGKILL');
}
process.on('exit', stopServer);
process.once('SIGINT', () => process.exit(130));
process.once('SIGTERM', () => process.exit(143));
try {
  await run();
  report.ok = true;
} catch (e) {
  report.failedPhase = phase;
  report.failure ??= e?.name === 'TimeoutError' ? 'timeout' : 'unexpected error';
} finally {
  step('cleanup');
  if (child?.pid && child.exitCode === null && !child.signalCode) {
    const exited = once(child, 'exit');
    stopServer();
    await exited;
  }
  await browser?.close();
  if (scratch) await rm(scratch, { recursive: true, force: true, maxRetries: 3 });
  report.ms.total = Date.now() - start;
  console.log(JSON.stringify(report, null, 2));
  if (!report.ok) process.exitCode = 1;
}
